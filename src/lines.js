// Mark every HTML tag in the section with the line it was written on, so the page can go from
// something on screen back to the code that made it. Line breaks are never added or removed.
const SKIP = /\{%-?\s*(schema|style|stylesheet|javascript|comment|raw)\b[\s\S]*?\{%-?\s*end\1\s*-?%\}|<(style|script)\b[\s\S]*?<\/\2>|<!--[\s\S]*?-->|\{%[\s\S]*?%\}|\{\{[\s\S]*?\}\}/;
const EVERY = new RegExp(`${SKIP.source}|<([a-zA-Z][\\w-]*)(?=[\\s/>])`, 'g');

export function markLines(template) {
  let line = 1;
  let last = 0;
  return template.replace(EVERY, (found, a, b, name, at) => {
    line += template.slice(last, at).split('\n').length - 1;
    last = at;
    return name ? `<${name} data-line="${line}"` : found;
  });
}
