// A code editor made of a plain textarea with coloured text drawn behind it. The textarea stays real, so
// typing, undo, selection and screen readers all work the way the browser already does them.
import { byLine } from './highlight.js';

export function createEditor(root, colour, changed) {
  const area = Object.assign(document.createElement('textarea'), { spellcheck: false, ariaLabel: root.dataset.label, wrap: 'off', autocapitalize: 'off' });
  const code = document.createElement('div');
  code.className = 'code';
  code.setAttribute('aria-hidden', 'true');
  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.append(code, area);
  root.append(sheet);

  // Each line is its own row, which numbers itself and can be lit up. A line's indent draws as faint guides.
  function draw() {
    const rows = byLine(colour(area.value));
    code.innerHTML = rows.map((row) => {
      const indent = /^ */.exec(row)[0].length;
      return `<div class="line"><span class="indent">${' '.repeat(indent)}</span>${row.slice(indent)}</div>`;
    }).join('');
  }
  // Fade the right edge while there is more code past it, so a long line never looks like it just stops.
  const edge = () => root.parentElement.classList.toggle('more', root.scrollLeft + root.clientWidth < root.scrollWidth - 2);
  root.addEventListener('scroll', edge, { passive: true });
  new ResizeObserver(edge).observe(root);
  new ResizeObserver(edge).observe(sheet);
  area.addEventListener('input', () => { draw(); changed(); });

  return {
    get value() { return area.value; },
    set value(text) { area.value = text; draw(); root.scrollTo(0, 0); },
    // Light up one line, and bring it into view when asked.
    light(number, kind, scroll) {
      for (const row of code.querySelectorAll(`.${kind}`)) row.classList.remove(kind);
      const row = code.children[number - 1];
      if (!row) return;
      row.classList.add(kind);
      if (scroll) root.scrollTo({ top: row.offsetTop - root.clientHeight / 3, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    },
    // Put the cursor at the start of a line, ready to type.
    goTo(number) {
      const at = area.value.split('\n').slice(0, number - 1).join('\n').length + (number > 1 ? 1 : 0);
      area.focus({ preventScroll: true });
      area.setSelectionRange(at, at);
      this.light(number, 'lit', true);
    },
  };
}
