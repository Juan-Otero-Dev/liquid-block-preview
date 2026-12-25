// Wire the editor and the settings to the preview. Every change renders the section again.
import { render } from './shopify.js';
import { carryOver, firstChoice, splitSchema } from './schema.js';
import { createEditor } from './editor.js';
import { highlight, highlightJson } from './highlight.js';
import { drawPanel } from './panel.js';
import { STORE } from './store.js';
import { boxes, describe, rulerMarks } from './inspect.js';
import { findProblems } from './checks.js';
import { SAMPLES } from './samples.js';

const get = (id) => document.getElementById(id);
const [status, panel, preview, stage, overlay, measure, problems, checks] = ['status', 'panel', 'preview', 'stage', 'overlay', 'measure', 'problems', 'checks'].map(get);

let chosen;    // what the settings hold right now
let drawnFrom; // the schema and store the settings were last drawn from

let timer;
const soon = () => { clearTimeout(timer); timer = setTimeout(update, 120); };
const code = createEditor(get('view-code').firstElementChild, highlight, soon);
const data = createEditor(get('view-data').firstElementChild, highlightJson, soon);

// ---- Rendering ----
function readStore() {
  try {
    return JSON.parse(data.value);
  } catch (error) {
    throw new Error(`The store data is not valid JSON: ${error.message}`);
  }
}

function update() {
  const started = performance.now();
  try {
    const store = readStore();
    const { schema } = splitSchema(code.value);
    // redraw the settings only when the schema or the store changed, so typing in them never loses your place
    const source = JSON.stringify([schema, data.value]);
    if (!chosen || source !== drawnFrom) {
      chosen = chosen ? carryOver(schema, chosen) : firstChoice(schema);
      drawPanel(panel, schema, chosen, store, update);
      drawnFrom = source;
    }
    show(render(code.value, store, chosen));
    status.textContent = `Rendered in ${Math.max(1, Math.round(performance.now() - started))} ms`;
    status.className = '';
    code.light(0, 'wrong');
  } catch (error) {
    status.textContent = error.message;
    status.className = 'error';
    code.light(Number(/line:(\d+)/.exec(error.message)?.[1] ?? 0), 'wrong');
    // the old results describe a render that no longer matches the text, so clear them
    listProblems(null);
  }
}

// Swap the body of the page inside the frame instead of loading a new one, so it never flashes or loses its scroll.
// The frame is sandboxed without scripts, so a section can show markup but never run anything.
function show(html) {
  const page = preview.contentDocument;
  page.body.innerHTML = html;
  // there is only one page here, so a link stays on it; a bare "#" would load this whole tool inside the frame
  for (const link of page.querySelectorAll('a[href]')) link.setAttribute('href', 'about:srcdoc#');
  check(page);
}

// Read the preview's elements into plain records and run the accessibility rules on them.
function check(page) {
  const labelled = new Set([...page.querySelectorAll('label')].flatMap((label) => [label.control, ...label.querySelectorAll('input, select, textarea')]));
  listProblems(findProblems([...page.body.querySelectorAll('*')].map((element) => ({
    tag: element.tagName.toLowerCase(),
    attrs: Object.fromEntries([...element.attributes].map((attr) => [attr.name, attr.value])),
    // a link or button wrapped around an image is named by the image's alt text
    text: [element.textContent, ...[...element.querySelectorAll('img[alt]')].map((image) => image.alt)].join(' '),
    labelled: labelled.has(element),
    line: lineOf(element),
  }))));
}

function listProblems(found) {
  checks.hidden = !found;
  if (!found) return;
  checks.className = found.length ? 'has-problems' : '';
  checks.firstElementChild.textContent = found.length ? `${found.length} accessibility ${found.length === 1 ? 'problem' : 'problems'}` : 'No accessibility problems';
  problems.replaceChildren(...found.map(({ message, line }) => {
    const item = document.createElement('li');
    item.append(message);
    if (line) item.append(' ', Object.assign(document.createElement('button'), { type: 'button', textContent: `Go to line ${line}`, onclick: () => { openTab(tabs[0]); code.goTo(line); } }));
    return item;
  }));
}

// The renderer marks each tag with the line that wrote it. Tags made by a filter use the nearest one around them.
const lineOf = (element) => Number(element.closest('[data-line]')?.dataset.line ?? 0);

// ---- Examples ----
function load(button, { label, about, template }) {
  for (const other of get('samples').querySelectorAll('button')) other.removeAttribute('aria-current');
  button.setAttribute('aria-current', 'true');
  get('title').textContent = label;
  get('about').textContent = about;
  code.value = template;
  chosen = null;
  update();
  preview.contentWindow.scrollTo(0, 0);
}
for (const [group, samples] of Object.entries(SAMPLES)) {
  const heading = Object.assign(document.createElement('h2'), { textContent: group });
  const list = document.createElement('ul');
  for (const sample of Object.values(samples)) {
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: sample.label });
    button.addEventListener('click', () => load(button, sample));
    const item = document.createElement('li');
    item.append(button);
    list.append(item);
  }
  get('samples').append(heading, list);
}

// ---- Tabs: arrow keys move between them ----
const tabs = [...document.querySelectorAll('[role="tab"]')];
function openTab(tab) {
  for (const other of tabs) {
    other.setAttribute('aria-selected', String(other === tab));
    other.tabIndex = other === tab ? 0 : -1;
    get(other.getAttribute('aria-controls')).hidden = other !== tab;
  }
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => openTab(tab));
  tab.addEventListener('keydown', (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const next = tabs[(i + step + tabs.length) % tabs.length];
    openTab(next);
    next.focus();
  });
});

// ---- Copy and download ----
get('copy').addEventListener('click', async ({ currentTarget: button }) => {
  await navigator.clipboard.writeText(code.value);
  button.textContent = 'Copied';
  setTimeout(() => { button.textContent = 'Copy'; }, 1500);
});
get('download').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([code.value], { type: 'text/plain' }));
  Object.assign(document.createElement('a'), { href: url, download: `${splitSchema(code.value).schema.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')}.liquid` }).click();
  // some browsers start the download after click() returns, so free the file a moment later
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// ---- Resizing: drag the divider, or use the arrow keys on it ----
const split = get('split');
function resize(percent) {
  const width = Math.min(70, Math.max(25, percent));
  get('work').style.setProperty('--editor', `${width}%`);
  split.setAttribute('aria-valuenow', String(Math.round(width)));
}
split.addEventListener('pointerdown', (event) => { split.setPointerCapture(event.pointerId); document.body.classList.add('resizing'); });
split.addEventListener('pointermove', (event) => {
  if (!split.hasPointerCapture(event.pointerId)) return;
  const area = get('work').getBoundingClientRect();
  resize(((event.clientX - area.left) / area.width) * 100);
});
split.addEventListener('lostpointercapture', () => document.body.classList.remove('resizing'));
split.addEventListener('keydown', (event) => {
  const step = { ArrowRight: 3, ArrowLeft: -3 }[event.key];
  if (step) resize(Number(split.getAttribute('aria-valuenow')) + step);
});
resize(44);

// ---- Preview tools ----
function drawRulers() {
  const label = (at, side) => `<span style="${side}:${at + 2}px">${at}</span>`;
  get('ruler-top').innerHTML = rulerMarks(preview.clientWidth).map((at) => label(at, 'left')).join('');
  get('ruler-left').innerHTML = rulerMarks(preview.clientHeight).map((at) => label(at, 'top')).join('');
}
new ResizeObserver(drawRulers).observe(preview);

const widths = [...document.querySelectorAll('[data-width]')];
for (const button of widths) {
  button.addEventListener('click', () => {
    for (const other of widths) other.setAttribute('aria-pressed', String(other === button));
    stage.style.setProperty('--width', button.dataset.width ? `${button.dataset.width}px` : '100%');
    stage.classList.toggle('narrow', Boolean(button.dataset.width));
  });
}
function toggle(id, act) {
  const button = get(id);
  button.addEventListener('click', () => {
    const on = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(on));
    act(on);
  });
}
toggle('rulers', (on) => stage.classList.toggle('ruled', on));
toggle('expand', (on) => document.body.classList.toggle('expanded', on));
toggle('inspect', (on) => { overlay.hidden = !on; measure.hidden = !on; clearInspect(); });

// Inspect: point at anything in the preview to see its outline, margin (orange) and padding (green), and to
// light up the line that wrote it. Click to go there. The overlay sits on top and asks the preview what is under it.
const tip = get('tip');
const [marginBox, paddingBox, elementBox] = overlay.querySelectorAll('.box');
function place(box, area, frame) {
  Object.assign(box.style, { display: 'block', left: `${area.left}px`, top: `${area.top}px`, width: `${area.width}px`, height: `${area.height}px` });
  // a negative margin pulls neighbours in and has no width to draw
  if (frame) box.style.borderWidth = [frame.top, frame.right, frame.bottom, frame.left].map((side) => `${Math.max(0, side)}px`).join(' ');
}
// The label sits above the element, or just inside its top when there is no room.
function label(text, { left, top }) {
  tip.textContent = text;
  tip.style.display = 'block';
  tip.style.left = `${Math.max(4, Math.min(left, overlay.clientWidth - tip.offsetWidth - 4))}px`;
  tip.style.top = `${top > 32 ? top - 30 : top + 6}px`;
}
function clearInspect() {
  for (const box of [marginBox, paddingBox, elementBox, tip]) box.style.display = 'none';
  measure.textContent = 'Point at anything in the preview.';
  code.light(0, 'lit');
}
function under(event) {
  const page = preview.contentDocument;
  const spot = overlay.getBoundingClientRect();
  const element = page.elementFromPoint(event.clientX - spot.left, event.clientY - spot.top);
  return !element || element === page.documentElement || element === page.body ? null : element;
}
overlay.addEventListener('mousemove', (event) => {
  const element = under(event);
  if (!element) return clearInspect();
  const measured = boxes(element.getBoundingClientRect(), preview.contentWindow.getComputedStyle(element));
  place(marginBox, measured.margin, measured.values.margin);
  place(paddingBox, measured.padding, measured.values.padding);
  place(elementBox, measured.border);
  label(`${element.tagName.toLowerCase()} ${Math.round(measured.border.width)} × ${Math.round(measured.border.height)}`, measured.border);
  const line = lineOf(element);
  measure.textContent = `${describe(element.tagName, [...element.classList], measured)}${line ? ` · line ${line}` : ''}`;
  code.light(line, 'lit', true);
});
overlay.addEventListener('click', (event) => {
  const line = lineOf(under(event) ?? preview.contentDocument.body);
  if (line) { openTab(tabs[0]); code.goTo(line); }
});
overlay.addEventListener('mouseleave', clearInspect);
// the overlay covers the preview, so pass the scroll wheel through to it
overlay.addEventListener('wheel', (event) => { preview.contentWindow.scrollBy(event.deltaX, event.deltaY); clearInspect(); }, { passive: true });

// ---- Start: wait for the empty frame, then load the first example ----
data.value = JSON.stringify(STORE, null, 2);
preview.addEventListener('load', () => get('samples').querySelector('button').click(), { once: true });
preview.srcdoc = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Preview</title><style>*, ::before, ::after { box-sizing: border-box; } body { margin: 0; font: 16px/1.5 system-ui, sans-serif; color: #1d1d1f; }</style></head><body></body></html>';
