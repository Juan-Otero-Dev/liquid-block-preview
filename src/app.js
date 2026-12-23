// Wire the editor to the preview. Every keystroke renders the section again, after a short pause.
import { render } from './liquid.js';
import { boxes, describe, rulerMarks } from './inspect.js';
import { findProblems } from './checks.js';
import { SAMPLES } from './samples.js';

const template = document.getElementById('template');
const data = document.getElementById('data');
const status = document.getElementById('status');
const preview = document.getElementById('preview');
const stage = document.querySelector('.stage');
const overlay = document.getElementById('overlay');
const measure = document.getElementById('measure');
const spacing = document.getElementById('spacing');
const rulerTop = document.getElementById('ruler-top');
const rulerLeft = document.getElementById('ruler-left');

const sample = document.getElementById('sample');
const problems = document.getElementById('problems');

// Load one of the sample sections into both boxes.
function load(key) {
  template.value = SAMPLES[key].template;
  data.value = JSON.stringify(SAMPLES[key].data, null, 2);
}
sample.innerHTML = Object.entries(SAMPLES).map(([key, { label }]) => `<option value="${key}">${label}</option>`).join('');
sample.addEventListener('change', () => { load(sample.value); update(); });
load(sample.value);

function update() {
  try {
    const html = render(template.value, JSON.parse(data.value));
    // the iframe is sandboxed with no permissions, so the preview can show markup but never run a script
    preview.srcdoc = html;
    status.textContent = 'Rendered.';
    status.className = '';
  } catch (error) {
    status.textContent = error instanceof SyntaxError ? `Sample data is not valid JSON: ${error.message}` : error.message;
    status.className = 'error';
    // the old results describe a render that is no longer on screen as written, so clear them
    problems.innerHTML = '';
    problems.className = '';
  }
}

let timer;
for (const box of [template, data]) {
  box.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(update, 150); });
}
// After each render, read the preview's elements into plain records and run the accessibility rules on them.
preview.addEventListener('load', () => {
  const page = preview.contentDocument;
  const labelled = new Set([...page.querySelectorAll('label')].flatMap((label) => [label.control, ...label.querySelectorAll('input, select, textarea')]));
  const nodes = [...page.body.querySelectorAll('*')].map((element) => ({
    tag: element.tagName.toLowerCase(),
    attrs: Object.fromEntries([...element.attributes].map((attr) => [attr.name, attr.value])),
    // a link or button wrapped around an image is named by the image's alt text
    text: [element.textContent, ...[...element.querySelectorAll('img[alt]')].map((image) => image.alt)].join(' '),
    labelled: labelled.has(element),
  }));
  const found = findProblems(nodes);
  problems.innerHTML = '';
  for (const message of found.length ? found : ['No problems found.']) {
    const item = document.createElement('li');
    item.textContent = message;
    problems.append(item);
  }
  problems.className = found.length ? 'has-problems' : '';
  drawRulers();
});

// Rulers: a number every 100px, measured in the preview's own pixels.
function drawRulers() {
  const label = (at, side) => `<span style="${side}:${at + 2}px">${at}</span>`;
  rulerTop.innerHTML = rulerMarks(preview.clientWidth).map((at) => label(at, 'left')).join('');
  rulerLeft.innerHTML = rulerMarks(preview.clientHeight).map((at) => label(at, 'top')).join('');
}

// Phone, tablet or full width. The stage shrinks with the preview so the rulers stay lined up.
for (const button of document.querySelectorAll('[data-width]')) {
  button.addEventListener('click', () => {
    for (const other of document.querySelectorAll('[data-width]')) other.setAttribute('aria-pressed', String(other === button));
    stage.style.width = button.dataset.width ? `${Number(button.dataset.width) + 24}px` : '';
    drawRulers();
  });
}
new ResizeObserver(drawRulers).observe(preview);

// Spacing: hover an element in the preview to see its margin (orange), padding (green) and content (blue).
// The overlay sits on top of the preview and asks the preview which element is under the pointer.
const [marginBox, paddingBox, contentBox] = overlay.querySelectorAll('.box');
function place(box, area) {
  Object.assign(box.style, { display: 'block', left: `${area.left}px`, top: `${area.top}px`, width: `${area.width}px`, height: `${area.height}px` });
}
function hideBoxes() {
  for (const box of [marginBox, paddingBox, contentBox]) box.style.display = 'none';
  measure.textContent = '';
}
overlay.addEventListener('mousemove', (event) => {
  const page = preview.contentDocument;
  const spot = overlay.getBoundingClientRect();
  const element = page?.elementFromPoint(event.clientX - spot.left, event.clientY - spot.top);
  if (!element || element === page.documentElement || element === page.body) return hideBoxes();
  const measured = boxes(element.getBoundingClientRect(), preview.contentWindow.getComputedStyle(element));
  place(marginBox, measured.margin);
  place(paddingBox, measured.padding);
  place(contentBox, measured.content);
  measure.textContent = describe(element.tagName, [...element.classList], measured);
});
overlay.addEventListener('mouseleave', hideBoxes);
// the overlay covers the preview, so pass the scroll wheel through to it
overlay.addEventListener('wheel', (event) => { preview.contentWindow.scrollBy(event.deltaX, event.deltaY); hideBoxes(); }, { passive: true });
spacing.addEventListener('change', () => { overlay.hidden = !spacing.checked; hideBoxes(); });

update();
drawRulers();
