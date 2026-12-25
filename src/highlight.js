// Colour the code for the editor. One pass over the text, returning HTML with a span per piece.
// It knows just enough Liquid, HTML, CSS and JSON to colour them; it never has to understand them.
const escape = (text) => text.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const paint = (kind, text) => (text ? `<span class="${kind}">${escape(text)}</span>` : '');

// Try each rule in turn at every position. Anything no rule matches is left plain.
function scan(text, rules) {
  const all = new RegExp(rules.map(([, pattern]) => `(${pattern.source})`).join('|'), 'g');
  let out = '';
  let last = 0;
  for (const match of text.matchAll(all)) {
    const rule = rules[match.slice(1).findIndex((part) => part !== undefined)];
    out += escape(text.slice(last, match.index)) + (typeof rule[0] === 'function' ? rule[0](match[0]) : paint(rule[0], match[0]));
    last = match.index + match[0].length;
  }
  return out + escape(text.slice(last));
}

const STRING = /"[^"]*"|'[^']*'/;
const LIQUID_INSIDE = [
  ['string', STRING],
  ['pipe', /\|\s*\w+/],
  ['number', /\b\d+(?:\.\d+)?\b/],
  ['word', /\b(?:liquid|if|elsif|else|endif|unless|endunless|for|endfor|in|limit|assign|capture|endcapture|case|when|endcase|echo|render|form|endform|paginate|endpaginate|by|and|or|contains|blank|true|false|style|endstyle|schema|endschema|break|continue)\b/],
];
const liquid = (text) => `<span class="liquid">${scan(text, LIQUID_INSIDE)}</span>`;
const LIQUID = [liquid, /\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}/];

const quoted = (text) => `<span class="string">${scan(text, [LIQUID])}</span>`;
const tag = (text) => scan(text, [LIQUID, ['tag', /^<\/?[\w-]+|\/?>$/], [quoted, /"(?:\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}|[^"])*"|'(?:\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}|[^'])*'/], ['name', /[\w:@-]+(?=\s*=)|\b[\w-]+\b/]]);
const css = (text) => scan(text, [LIQUID, ['comment', /\/\*[\s\S]*?\*\//], ['name', /[\w-]+(?=\s*:[^{}]*[;}])/], ['string', /#[0-9a-fA-F]{3,8}\b/], ['number', /-?\b\d*\.?\d+(?:px|em|rem|vw|vh|fr|s|ms|deg|%)?/], ['tag', /[.#@][\w-]+/]]);
const json = (text) => scan(text, [['name', /"[^"]*"(?=\s*:)/], ['string', /"[^"]*"/], ['number', /-?\b\d+(?:\.\d+)?\b/], ['word', /\b(?:true|false|null)\b/]]);

// Whole blocks first, because the text inside them is another language.
function wrapped(inner, open, close) {
  return (text) => {
    const [start] = open.exec(text);
    const [end] = close.exec(text) ?? [''];
    return highlight(start) + inner(text.slice(start.length, text.length - end.length)) + highlight(end);
  };
}
const RULES = [
  [wrapped(json, /^\{%-?\s*schema\s*-?%\}/, /\{%-?\s*endschema\s*-?%\}$/), /\{%-?\s*schema\s*-?%\}[\s\S]*?\{%-?\s*endschema\s*-?%\}/],
  [wrapped(css, /^\{%-?\s*style(?:sheet)?\s*-?%\}/, /\{%-?\s*endstyle(?:sheet)?\s*-?%\}$/), /\{%-?\s*style(?:sheet)?\s*-?%\}[\s\S]*?\{%-?\s*endstyle(?:sheet)?\s*-?%\}/],
  [wrapped(css, /^<style[^>]*>/, /<\/style>$/), /<style[^>]*>[\s\S]*?<\/style>/],
  ['comment', /<!--[\s\S]*?-->|\{%-?\s*comment\s*-?%\}[\s\S]*?\{%-?\s*endcomment\s*-?%\}/],
  LIQUID,
  [tag, /<\/?[a-zA-Z](?:\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}|"[^"]*"|'[^']*'|[^<>"'])*>/],
];

export function highlight(text) {
  return text ? scan(text, RULES) : '';
}
export const highlightJson = json;

// Split highlighted code into one string per line, closing and reopening any span that crosses a line break.
export function byLine(html) {
  const open = [];
  return html.split('\n').map((line) => {
    const start = open.join('');
    for (const [piece] of line.matchAll(/<span[^>]*>|<\/span>/g)) piece === '</span>' ? open.pop() : open.push(piece);
    return start + line + '</span>'.repeat(open.length);
  });
}
