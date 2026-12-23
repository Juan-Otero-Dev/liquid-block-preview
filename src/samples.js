// Sample sections to start from. Each one is a common Shopify section with made-up data.

const swatch = (color) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="100%" height="100%" fill="${color}"/></svg>`);

const CARD = `<section class="card">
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

const CARD_DATA = {
  product: {
    title: 'Canvas Tote',
    price: 4500,
    available: true,
    image: swatch('#d9cbb3'),
    image_alt: 'A natural canvas tote bag',
  },
};

const ANNOUNCEMENT = `<div class="bar" role="region" aria-label="Announcement">
  {% if announcement.link %}
    <a href="{{ announcement.link }}">{{ announcement.text | escape }}</a>
  {% else %}
    <p>{{ announcement.text | escape }}</p>
  {% endif %}
</div>
<style>
  .bar { padding: 10px 16px; background: {{ announcement.color | default: '#1d1d1f' }}; text-align: center; font-family: system-ui; }
  .bar a, .bar p { margin: 0; color: #fff; }
</style>`;

const GRID = `<section class="grid-section">
  <h2>{{ collection.title | escape }}</h2>
  <ul class="grid">
    {% for product in collection.products limit: 4 %}
      <li>
        <img src="{{ product.image }}" alt="{{ product.title | escape }}">
        <h3>{{ product.title | escape }}</h3>
        <p>{% if product.available %}{{ product.price | money }}{% else %}Sold out{% endif %}</p>
      </li>
    {% else %}
      <li>This collection is empty.</li>
    {% endfor %}
  </ul>
</section>
<style>
  .grid-section { padding: 24px; font-family: system-ui; }
  .grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 16px; }
  .grid img { width: 100%; border-radius: 6px; }
  .grid h3 { margin: 8px 0 0; font-size: 15px; }
  .grid p { margin: 2px 0 0; color: #555; }
</style>`;

export const SAMPLES = {
  card: { label: 'Product card', template: CARD, data: CARD_DATA },
  announcement: {
    label: 'Announcement bar',
    template: ANNOUNCEMENT,
    data: { announcement: { text: 'Free shipping on orders over $50', link: '/collections/all', color: '#2f5d50' } },
  },
  grid: {
    label: 'Collection grid',
    template: GRID,
    data: {
      collection: {
        title: 'New arrivals',
        products: [
          { title: 'Canvas Tote', price: 4500, available: true, image: swatch('#d9cbb3') },
          { title: 'Wool Beanie', price: 2800, available: true, image: swatch('#9fb4c7') },
          { title: 'Linen Apron', price: 3900, available: false, image: swatch('#c7a49f') },
          { title: 'Field Notebook', price: 1200, available: true, image: swatch('#b8c79f') },
        ],
      },
    },
  },
};
