// A small subset of Shopify's Liquid, enough to preview a theme section without a store.
// Output ({{ value | filter }}) and the common filters. Tags come next.
// It never runs JavaScript from the template, so a pasted section cannot do anything but print text.

export class LiquidError extends Error {}

const TOKEN = /\{\{(-?)([\s\S]*?)(-?)\}\}|\{%(-?)([\s\S]*?)(-?)%\}/g;

function tokenize(source) {
  const tokens = [];
  let last = 0;
  for (const m of source.matchAll(TOKEN)) {
    tokens.push({ type: 'text', value: source.slice(last, m.index) });
    const [trimLeft, body, trimRight] = m[2] !== undefined ? [m[1], m[2], m[3]] : [m[4], m[5], m[6]];
    tokens.push({ type: m[2] !== undefined ? 'out' : 'tag', value: body.trim(), trimLeft, trimRight });
    last = m.index + m[0].length;
  }
  tokens.push({ type: 'text', value: source.slice(last) });
  // {{- and -}} trim the whitespace next to them, the way Liquid does
  tokens.forEach((t, i) => {
    if (t.type !== 'text') return;
    if (tokens[i - 1]?.trimRight) t.value = t.value.replace(/^\s+/, '');
    if (tokens[i + 1]?.trimLeft) t.value = t.value.replace(/\s+$/, '');
  });
  return tokens;
}

function parse(tokens) {
  for (const t of tokens) {
    if (t.type === 'tag') throw new LiquidError(`Tags are not supported yet: "${t.value.split(/\s+/, 1)[0]}"`);
  }
  return tokens;
}

// Values: literals, and dotted paths into the data ("product.title", "product.images.size")
function value(expr, scope) {
  const e = expr.trim();
  if (/^(['"]).*\1$/.test(e)) return e.slice(1, -1);
  if (/^-?\d+(\.\d+)?$/.test(e)) return Number(e);
  if (e === 'true') return true;
  if (e === 'false') return false;
  if (e === 'nil' || e === 'null' || e === '') return null;
  let current = scope;
  for (const part of e.split('.')) {
    if (current == null) return null;
    if (part === 'size' && (Array.isArray(current) || typeof current === 'string')) return current.length;
    if (part === 'first' && Array.isArray(current)) { current = current[0]; continue; }
    if (part === 'last' && Array.isArray(current)) { current = current.at(-1); continue; }
    current = Object.prototype.hasOwnProperty.call(current, part) ? current[part] : null;
  }
  return current ?? null;
}

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const FILTERS = {
  upcase: (v) => String(v ?? '').toUpperCase(),
  downcase: (v) => String(v ?? '').toLowerCase(),
  capitalize: (v) => { const s = String(v ?? ''); return s.charAt(0).toUpperCase() + s.slice(1); },
  strip: (v) => String(v ?? '').trim(),
  escape: (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]),
  append: (v, a) => String(v ?? '') + String(a ?? ''),
  prepend: (v, a) => String(a ?? '') + String(v ?? ''),
  default: (v, a) => (v == null || v === '' || v === false ? a : v),
  size: (v) => (v == null ? 0 : v.length ?? 0),
  first: (v) => (Array.isArray(v) ? v[0] : v),
  last: (v) => (Array.isArray(v) ? v.at(-1) : v),
  join: (v, a = ' ') => (Array.isArray(v) ? v.join(a) : v),
  plus: (v, a) => Number(v) + Number(a),
  minus: (v, a) => Number(v) - Number(a),
  times: (v, a) => Number(v) * Number(a),
  truncate: (v, n = 50) => { const s = String(v ?? ''); return s.length > n ? s.slice(0, Math.max(0, n - 3)) + '...' : s; },
  // Shopify stores prices in cents
  money: (v) => `$${(Number(v ?? 0) / 100).toFixed(2)}`,
};

function splitOutside(text, separator) {
  // split on a separator that is not inside quotes
  const parts = [];
  let quote = null, current = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) { if (c === quote) quote = null; current += c; continue; }
    if (c === '"' || c === "'") { quote = c; current += c; continue; }
    if (text.startsWith(separator, i)) { parts.push(current); current = ''; i += separator.length - 1; continue; }
    current += c;
  }
  parts.push(current);
  return parts;
}

function evaluate(expr, scope) {
  const [head, ...filters] = splitOutside(expr, '|');
  let result = value(head, scope);
  for (const f of filters) {
    const [name, argText] = splitOutside(f, ':');
    const filter = FILTERS[name.trim()];
    if (!filter) throw new LiquidError(`Unknown filter "${name.trim()}"`);
    const args = argText === undefined ? [] : splitOutside(argText, ',').map((a) => value(a, scope));
    result = filter(result, ...args);
  }
  return result;
}

function show(v) {
  if (v == null) return '';
  if (Array.isArray(v)) return v.join('');
  return String(v);
}

function run(nodes, scope) {
  return nodes.map((n) => (n.type === 'text' ? n.value : show(evaluate(n.value, scope)))).join('');
}

export function render(template, data = {}) {
  return run(parse(tokenize(template)), { ...data });
}
