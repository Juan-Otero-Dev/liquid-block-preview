// Render a Shopify section with LiquidJS, plus the tags, filters and objects Shopify adds on top of Liquid.
import { Liquid, Tag, TokenKind } from 'liquidjs';
import { splitSchema } from './schema.js';
import { markLines } from './lines.js';

export class PreviewError extends Error {}

const engine = new Liquid({
  strictFilters: true,   // an unknown filter stops with its name, so a preview never looks right by accident
  ownPropertyOnly: true, // a template only sees its data, never the page's own objects
  templates: {},         // there is no theme folder here, so nothing is ever fetched
  renderLimit: 1000,
  memoryLimit: 5e7,
});

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const attributes = (named) => Object.entries(named).filter(([, value]) => value !== null && value !== undefined && value !== false)
  .map(([key, value]) => ` ${escape(key)}="${escape(value)}"`).join('');

// Named arguments reach a filter as [name, value] pairs, after any plain ones.
const named = (args) => Object.fromEntries(args.filter(Array.isArray));

// ---- Filters ----
// Shopify keeps prices in whole cents.
const amount = (cents) => (Number(cents) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (cents) => (cents === null || cents === undefined || cents === '' ? '' : `$${amount(cents)}`);

// An image address that remembers its alt text, so image_tag can use it the way Shopify's does.
class ImageUrl {
  constructor(image) { this.src = image.src; this.alt = image.alt ?? ''; }
  toString() { return this.src; }
}
function imageUrl(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  const image = value.featured_image ?? value.image ?? value;
  if (!image.src) throw new PreviewError('image_url needs an image, or something with one, like product.featured_image.');
  return new ImageUrl(image);
}

const FILTERS = {
  money,
  money_with_currency: (cents) => (money(cents) ? `${money(cents)} USD` : ''),
  money_without_currency: (cents) => money(cents).slice(1),
  money_without_trailing_zeros: (cents) => money(cents).replace(/\.00$/, ''),
  image_url: imageUrl,
  img_url: imageUrl,
  image_tag: (value, ...args) => {
    const url = value instanceof ImageUrl || typeof value === 'string' ? value : imageUrl(value);
    if (!String(url)) return '';
    const { preload, widths, ...rest } = named(args);
    return `<img${attributes({ src: url, alt: url.alt ?? '', loading: 'lazy', ...rest })}>`;
  },
  placeholder_svg_tag: (name, css) => `<svg${attributes({ class: css, viewBox: '0 0 400 300', role: 'img', 'aria-label': `Placeholder: ${name}` })}><rect width="400" height="300" fill="#e4e4e7"/><path d="M60 240l90-110 60 70 50-55 80 95z" fill="#b9b9c0"/><circle cx="290" cy="85" r="26" fill="#b9b9c0"/></svg>`,
  handleize: (value) => String(value ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, ''),
  pluralize: (n, one, many) => (Number(n) === 1 ? one : many),
  link_to: (label, url, title) => `<a${attributes({ href: url, title })}>${label}</a>`,
  // A theme's translations live in its locale files. Without them, show the last part of the key as words.
  t: (key, ...args) => {
    const words = String(key).split('.').at(-1).replaceAll('_', ' ');
    const { count } = named(args);
    return `${count === undefined ? '' : `${count} `}${words[0]?.toUpperCase() ?? ''}${words.slice(1)}`;
  },
  // A theme's own files are not here, so these point nowhere instead of at a made-up address.
  asset_url: (name) => `#asset-${name}`,
  stylesheet_tag: () => '',
  script_tag: () => '',
};
FILTERS.handle = FILTERS.handleize;
FILTERS.translate = FILTERS.t;
for (const [name, filter] of Object.entries(FILTERS)) engine.registerFilter(name, filter);

// ---- Tags ----
// Collect everything up to the matching end tag.
function body(tag, token, remaining, liquid) {
  const inside = [];
  while (remaining.length) {
    const next = remaining.shift();
    if (next.kind === TokenKind.Tag && next.name === `end${token.name}`) return liquid.parser.parseTokens(inside);
    inside.push(next);
  }
  throw new PreviewError(`Missing {% end${token.name} %}.`);
}

// A tag that wraps its content. `wrap` gets the rendered content and returns what to print.
function block(name, wrap) {
  engine.registerTag(name, class extends Tag {
    constructor(token, remaining, liquid) {
      super(token, remaining, liquid);
      this.args = token.args.trim();
      this.children = body(this, token, remaining, liquid);
    }
    * render(ctx, emitter) {
      emitter.write(wrap(yield this.liquid.renderer.renderTemplates(this.children, ctx), this.args));
    }
  });
}
block('style', (css) => `<style data-shopify>${css}</style>`);
block('stylesheet', (css) => `<style>${css}</style>`);
// nothing in the preview may run, so scripts are left out
block('javascript', () => '');
block('form', (html, args) => {
  const type = /^['"]([^'"]+)['"]/.exec(args)?.[1];
  if (!type) throw new PreviewError("The form tag needs a type, like {% form 'product', product %}.");
  const css = /\bclass:\s*['"]([^'"]*)['"]/.exec(args)?.[1];
  return `<form${attributes({ method: 'post', 'data-type': type, class: css })}>${html}</form>`;
});
// Everything fits on one page here, so paginate shows its content once.
engine.registerTag('paginate', class extends Tag {
  constructor(token, remaining, liquid) {
    super(token, remaining, liquid);
    this.size = Number(/\bby\s+(\d+)/.exec(token.args)?.[1] ?? 50);
    this.children = body(this, token, remaining, liquid);
  }
  * render(ctx, emitter) {
    ctx.push({ paginate: { current_page: 1, pages: 1, page_size: this.size, parts: [], previous: null, next: null } });
    emitter.write(yield this.liquid.renderer.renderTemplates(this.children, ctx));
    ctx.pop();
  }
});

// ---- Rendering ----
// Settings that point at a product or a collection hold its handle, and Liquid sees the real thing.
function lookUp(values, settings, store) {
  const products = store.collection?.products ?? [];
  const found = { ...values };
  for (const setting of settings) {
    const value = values[setting.id];
    if (setting.type === 'product') found[setting.id] = products.find((p) => p.handle === value) ?? null;
    if (setting.type === 'collection') found[setting.id] = value && store.collection?.handle === value ? store.collection : null;
    if (setting.type === 'image_picker') found[setting.id] = products.find((p) => p.handle === value)?.featured_image ?? null;
  }
  return found;
}

// `chosen` is what the settings panel holds: { settings, blocks: [{ id, type, settings }] }.
export function render(template, store, chosen) {
  const { liquid, schema } = splitSchema(template);
  const kinds = new Map(schema.blocks.map((b) => [b.type, b]));
  const section = {
    id: 'preview',
    settings: lookUp(chosen.settings, schema.settings, store),
    blocks: chosen.blocks.map((b) => ({ ...b, settings: lookUp(b.settings, kinds.get(b.type)?.settings ?? [], store), shopify_attributes: `data-block-id="${escape(b.id)}"` })),
  };
  try {
    const html = engine.parseAndRenderSync(markLines(liquid), { ...store, section });
    const css = ['shopify-section', schema.class].filter(Boolean).join(' ');
    return `<${schema.tag} id="shopify-section-preview" class="${escape(css)}">${html}</${schema.tag}>`;
  } catch (error) {
    throw new PreviewError(explain(error));
  }
}

// LiquidJS prints the code around a mistake. Keep the first line, which says what went wrong and where.
function explain(error) {
  const [first] = String(error.message).split('\n');
  const missing = /ENOENT[^"]*"([^"]+?)(?:\.liquid)?"/.exec(first);
  if (missing) return `This section uses the snippet "${missing[1]}", and the preview only has the section itself. Paste the snippet's code in its place.`;
  // the column counts the line marks too, so only the line number is worth showing
  return first[0].toUpperCase() + first.slice(1).replace(/, col:\d+/, '');
}
