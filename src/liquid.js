// A small subset of Shopify's Liquid, enough to preview a theme section without a store.
// Output ({{ value | filter }}), the common filters, and the tags if, unless, for, assign and comment.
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

// Turn the flat token list into a tree. Block tags collect their children until their end tag.
const BLOCKS = { if: 'endif', unless: 'endunless', for: 'endfor', comment: 'endcomment' };
const BRANCHES = new Set(['elsif', 'else']);

function parse(tokens) {
  let i = 0;
  function nodes(until) {
    const out = [];
    while (i < tokens.length) {
      const t = tokens[i];
      if (t.type === 'text') { out.push(t); i++; continue; }
      if (t.type === 'out') { out.push(t); i++; continue; }
      const [name] = t.value.split(/\s+/, 1);
      if (until.has(name)) return out;
      i++;
      if (name === 'assign') { out.push({ type: 'assign', value: t.value.slice(6).trim() }); continue; }
      if (!BLOCKS[name]) throw new LiquidError(`Unknown tag "${name}"`);
      out.push(block(name, t.value.slice(name.length).trim()));
    }
    if (until.size) throw new LiquidError(`Missing {% ${[...until].find((u) => u.startsWith('end'))} %}`);
    return out;
  }
  function block(name, args) {
    const end = BLOCKS[name];
    if (name === 'comment') { nodes(new Set([end])); i++; return { type: 'text', value: '' }; }
    const branches = [{ args, body: nodes(new Set([end, ...BRANCHES])) }];
    while (tokens[i] && !tokens[i].value.startsWith(end)) {
      const [branch] = tokens[i].value.split(/\s+/, 1);
      i++;
      branches.push({ branch, args: tokens[i - 1].value.slice(branch.length).trim(), body: nodes(new Set([end, ...BRANCHES])) });
    }
    i++;
    return { type: name, branches };
  }
  return nodes(new Set());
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

function truthy(v) { return v !== null && v !== undefined && v !== false; }

function condition(expr, scope) {
  // Liquid has no brackets; "or" and "and" are read from the right
  const ors = splitOutside(expr, ' or ');
  if (ors.length > 1) return ors.some((part) => condition(part, scope));
  const ands = splitOutside(expr, ' and ');
  if (ands.length > 1) return ands.every((part) => condition(part, scope));
  const m = expr.match(/^(.+?)\s*(==|!=|>=|<=|>|<|\bcontains\b)\s*(.+)$/);
  if (!m) return truthy(value(expr, scope));
  const [a, b] = [value(m[1], scope), value(m[3], scope)];
  switch (m[2]) {
    case '==': return a === b;
    case '!=': return a !== b;
    case '>': return a > b;
    case '<': return a < b;
    case '>=': return a >= b;
    case '<=': return a <= b;
    default: return a != null && (Array.isArray(a) || typeof a === 'string') && a.includes(b);
  }
}

function show(v) {
  if (v == null) return '';
  if (Array.isArray(v)) return v.join('');
  return String(v);
}

function run(nodes, scope) {
  let out = '';
  for (const n of nodes) {
    if (n.type === 'text') out += n.value;
    else if (n.type === 'out') out += show(evaluate(n.value, scope));
    else if (n.type === 'assign') {
      const [name, ...rest] = n.value.split('=');
      scope[name.trim()] = evaluate(rest.join('='), scope);
    } else if (n.type === 'if' || n.type === 'unless') {
      const flip = n.type === 'unless';
      const hit = n.branches.find((b) => b.branch === 'else' || condition(b.args, scope) !== flip);
      if (hit) out += run(hit.body, scope);
    } else if (n.type === 'for') out += loop(n, scope);
  }
  return out;
}

function loop(node, scope) {
  const [main, otherwise] = node.branches;
  const m = main.args.match(/^(\w+)\s+in\s+(\S+)(?:\s+limit:\s*(\d+))?$/);
  if (!m) throw new LiquidError(`Cannot read "for ${main.args}"`);
  const items = (value(m[2], scope) ?? []).slice(0, m[3] ? Number(m[3]) : undefined);
  if (!items.length) return otherwise ? run(otherwise.body, scope) : '';
  return items.map((item, index) => run(main.body, {
    ...scope, [m[1]]: item,
    forloop: { index: index + 1, index0: index, first: index === 0, last: index === items.length - 1, length: items.length },
  })).join('');
}

export function render(template, data = {}) {
  return run(parse(tokenize(template)), { ...data });
}
