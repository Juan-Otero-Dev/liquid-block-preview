// Wire the editor to the preview. Every keystroke renders the section again, after a short pause.
import { render } from './liquid.js';
import { boxes, describe, rulerMarks } from './inspect.js';

const SAMPLE_TEMPLATE = `<section class="card">
  <img src="{{ product.image }}" alt="{{ product.image_alt | escape }}">
  <h2>{{ product.title | escape }}</h2>
  <p class="price">{{ product.price | money }}</p>
  {% if product.available %}
    <button>Add to cart</button>
  {% else %}
    <p>Sold out</p>
  {% endif %}
</section>
<style>
  .card { max-width: 320px; margin: 24px auto; font-family: system-ui; text-align: center; }
  .card img { width: 100%; border-radius: 8px; }
  .price { color: #555; }
  button { padding: 10px 20px; border: 0; border-radius: 6px; background: #111; color: #fff; }
</style>`;

const SAMPLE_DATA = {
  product: {
    title: 'Canvas Tote',
    price: 4500,
    available: true,
    image: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="100%" height="100%" fill="#d9cbb3"/></svg>'),
    image_alt: 'A natural canvas tote bag',
  },
};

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

template.value = SAMPLE_TEMPLATE;
data.value = JSON.stringify(SAMPLE_DATA, null, 2);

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
  }
}

let timer;
for (const box of [template, data]) {
  box.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(update, 150); });
}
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
