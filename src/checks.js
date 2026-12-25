// Accessibility checks on the rendered section. The page turns each element into a plain record
// ({ tag, attrs, text, labelled, line }) first, so these rules never touch the DOM and the tests stay simple.

const NAMED_BY_VALUE = new Set(['submit', 'reset', 'button', 'image']);

const name = (node) => (node.text || node.attrs['aria-label'] || node.attrs.title || '').trim();

const RULES = [
  {
    // a screen reader has nothing to say for an image without alt; alt="" is fine for decoration
    test: (node) => node.tag === 'img' && !('alt' in node.attrs),
    message: () => 'An image has no alt text. Describe it, or use alt="" if it is decoration.',
  },
  {
    test: (node) => node.tag === 'button' && !name(node),
    message: () => 'A button has no name. Give it text or an aria-label.',
  },
  {
    test: (node) => node.tag === 'a' && !name(node),
    message: () => 'A link has no text, so nobody can tell where it goes.',
  },
  {
    test: (node) => node.tag === 'a' && /^(click here|here|read more|more)$/i.test(name(node)),
    message: (node) => `The link "${name(node)}" does not say where it goes.`,
  },
  {
    // buttons made from inputs are named by their value, and hidden fields are never seen
    test: (node) => ['input', 'select', 'textarea'].includes(node.tag)
      && !NAMED_BY_VALUE.has(node.attrs.type) && node.attrs.type !== 'hidden'
      && !node.labelled && !node.attrs['aria-label'] && !node.attrs['aria-labelledby'],
    message: (node) => `A form field (${node.tag}) has no label.`,
  },
];

export function findProblems(nodes) {
  const problems = [];
  for (const node of nodes) {
    for (const rule of RULES) if (rule.test(node)) problems.push({ message: rule.message(node), line: node.line });
  }
  // headings should step down one level at a time: h2 then h3, never h2 then h4
  let last = 0;
  for (const node of nodes) {
    const level = /^h([1-6])$/.exec(node.tag)?.[1];
    if (!level) continue;
    if (last && Number(level) > last + 1) problems.push({ message: `Heading h${level} comes after h${last}; a level is skipped.`, line: node.line });
    last = Number(level);
  }
  return problems;
}
