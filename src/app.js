// Wire the editor to the preview. Every keystroke renders the section again, after a short pause.
import { render } from './liquid.js';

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
update();
