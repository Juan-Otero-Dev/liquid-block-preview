// Sections to start from, written the way they would sit in a theme's sections folder.

const HERO = `{% liquid
  assign shown = section.settings.product
  assign on_sale = false
  if shown.compare_at_price > shown.price
    assign on_sale = true
  endif
%}
<div class="hero hero--{{ section.settings.side }}">
  <div class="hero__text">
    {%- if on_sale -%}<p class="hero__sale">Now {{ shown.price | money }}, was {{ shown.compare_at_price | money }}</p>{%- endif -%}
    <h2>{{ section.settings.heading | escape }}</h2>
    {{ section.settings.text }}
    {%- if section.settings.button_label != blank -%}
      <a class="hero__button" href="{{ shown.url | default: routes.all_products_collection_url }}">{{ section.settings.button_label | escape }}</a>
    {%- endif -%}
  </div>
  {%- if shown.featured_image -%}
    {{ shown.featured_image | image_url: width: 900 | image_tag: class: 'hero__image' }}
  {%- else -%}
    {{ 'lifestyle-1' | placeholder_svg_tag: 'hero__image' }}
  {%- endif -%}
</div>

{% style %}
  .hero { display: flex; flex-wrap: wrap; align-items: center; gap: 32px; padding: {{ section.settings.padding }}px 32px; background: {{ section.settings.background }}; color: {{ section.settings.ink }}; }
  .hero--right { flex-direction: row-reverse; }
  .hero__text { flex: 1 1 240px; }
  .hero h2 { margin: 0 0 12px; font-size: clamp(28px, 6vw, 44px); line-height: 1.1; }
  .hero__sale { margin: 0 0 8px; font-weight: 600; }
  .hero__button { display: inline-block; margin-top: 12px; padding: 12px 22px; border-radius: 6px; background: {{ section.settings.ink }}; color: {{ section.settings.background }}; text-decoration: none; font-weight: 600; }
  .hero__image { flex: 1 1 240px; min-width: 0; width: 100%; max-width: 380px; height: auto; border-radius: 10px; }
{% endstyle %}

{% schema %}
{
  "name": "Hero",
  "tag": "section",
  "settings": [
    { "type": "text", "id": "heading", "label": "Heading", "default": "Made to be carried" },
    { "type": "richtext", "id": "text", "label": "Text", "default": "<p>Everyday goods from small workshops.</p>" },
    { "type": "text", "id": "button_label", "label": "Button label", "default": "Shop now" },
    { "type": "product", "id": "product", "label": "Product" },
    { "type": "select", "id": "side", "label": "Image side", "default": "left", "options": [
      { "value": "left", "label": "After the text" },
      { "value": "right", "label": "Before the text" }
    ] },
    { "type": "header", "content": "Look" },
    { "type": "range", "id": "padding", "label": "Padding", "min": 0, "max": 120, "step": 4, "unit": "px", "default": 48 },
    { "type": "color", "id": "background", "label": "Background", "default": "#f3efe7" },
    { "type": "color", "id": "ink", "label": "Text and button", "default": "#23331f" }
  ],
  "presets": [{ "name": "Hero", "settings": { "product": "wool-beanie" } }]
}
{% endschema %}`;

const GRID = `<div class="grid">
  <h2>{{ section.settings.heading | default: section.settings.collection.title | escape }}</h2>
  <ul>
    {% for product in section.settings.collection.products limit: section.settings.limit %}
      <li>
        <a href="{{ product.url }}">
          {{ product.featured_image | image_url: width: 500 | image_tag }}
          <h3>{{ product.title | escape }}</h3>
        </a>
        {% if section.settings.show_vendor %}<p>{{ product.vendor | escape }}</p>{% endif %}
        <p>
          {% if product.available %}
            {{ product.price | money }}
            {% if product.compare_at_price > product.price %}<s>{{ product.compare_at_price | money }}</s>{% endif %}
          {% else %}
            Sold out
          {% endif %}
        </p>
      </li>
    {% else %}
      <li>Pick a collection to fill this grid.</li>
    {% endfor %}
  </ul>
</div>

{% style %}
  .grid { padding: 32px; }
  .grid h2 { margin: 0 0 16px; font-size: 26px; }
  .grid ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 20px; grid-template-columns: repeat({{ section.settings.columns }}, minmax(0, 1fr)); }
  .grid img { display: block; width: 100%; height: auto; border-radius: 8px; }
  .grid a { color: inherit; text-decoration: none; }
  .grid h3 { margin: 10px 0 2px; font-size: 16px; }
  .grid p { margin: 0; color: #55555c; }
  @media (max-width: 500px) { .grid ul { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
{% endstyle %}

{% schema %}
{
  "name": "Collection grid",
  "tag": "section",
  "settings": [
    { "type": "text", "id": "heading", "label": "Heading", "info": "Leave empty to use the collection's name." },
    { "type": "collection", "id": "collection", "label": "Collection" },
    { "type": "range", "id": "columns", "label": "Columns", "min": 2, "max": 4, "step": 1, "default": 3 },
    { "type": "range", "id": "limit", "label": "Products to show", "min": 1, "max": 6, "step": 1, "default": 6 },
    { "type": "checkbox", "id": "show_vendor", "label": "Show the maker", "default": true }
  ],
  "presets": [{ "name": "Collection grid", "settings": { "collection": "everyday-goods" } }]
}
{% endschema %}`;

const QUESTIONS = `<div class="questions">
  <h2>{{ section.settings.heading | escape }}</h2>
  {% for block in section.blocks %}
    {% case block.type %}
      {% when 'question' %}
        <details {{ block.shopify_attributes }}{% if forloop.first and section.settings.open_first %} open{% endif %}>
          <summary>{{ block.settings.question | escape }}</summary>
          {{ block.settings.answer }}
        </details>
      {% when 'note' %}
        <p class="questions__note" {{ block.shopify_attributes }}>{{ block.settings.text | escape }}</p>
    {% endcase %}
  {% else %}
    <p>No questions yet. Add a block to write the first one.</p>
  {% endfor %}
</div>

{% style %}
  .questions { max-width: 640px; margin: 0 auto; padding: 32px; }
  .questions h2 { margin: 0 0 12px; font-size: 26px; }
  .questions details { border-top: 1px solid #d5d5da; padding: 14px 0; }
  .questions summary { font-weight: 600; cursor: pointer; }
  .questions__note { padding: 12px 16px; background: #fff4d6; border-radius: 6px; }
{% endstyle %}

{% schema %}
{
  "name": "Questions",
  "tag": "section",
  "max_blocks": 8,
  "settings": [
    { "type": "text", "id": "heading", "label": "Heading", "default": "Good to know" },
    { "type": "checkbox", "id": "open_first", "label": "Open the first question", "default": true }
  ],
  "blocks": [
    { "type": "question", "name": "Question", "settings": [
      { "type": "text", "id": "question", "label": "Question", "default": "A new question" },
      { "type": "richtext", "id": "answer", "label": "Answer", "default": "<p>Write the answer here.</p>" }
    ] },
    { "type": "note", "name": "Note", "settings": [
      { "type": "text", "id": "text", "label": "Text", "default": "Orders placed before noon ship the same day." }
    ] }
  ],
  "presets": [{ "name": "Questions", "blocks": [
    { "type": "question", "settings": { "question": "How long does shipping take?", "answer": "<p>Two to four days in the US.</p>" } },
    { "type": "question", "settings": { "question": "Can I return an order?", "answer": "<p>Yes, within 30 days, unused.</p>" } },
    { "type": "note" }
  ] }]
}
{% endschema %}`;

const NAV = `<!-- Navigation -->
<header class="nav">
  <a class="nav__name" href="{{ routes.root_url }}">{{ shop.name | escape }}</a>
  <a class="nav__cart" href="{{ routes.cart_url }}">Cart <span>{{ cart.item_count }}</span></a>
</header>
`;
const NAV_CSS = `  .nav { display: flex; justify-content: space-between; align-items: center; padding: 18px 28px; }
  .nav a { color: inherit; text-decoration: none; }
  .nav__name { font: 600 20px/1 "Iowan Old Style", Palatino, Georgia, serif; }
  .nav__cart span { display: inline-block; min-width: 22px; margin-left: 4px; padding: 2px 6px; border-radius: 11px; background: {{ section.settings.accent }}; color: #fff; font-size: 12px; text-align: center; }
`;

const COLLECTION_PAGE = `{% assign collection = section.settings.collection %}
${NAV}
<!-- Collection banner -->
<div class="banner">
  {{ collection.image | image_url: width: 1600 | image_tag: class: 'banner__image' }}
  <div class="banner__text">
    <h1>{{ collection.title | escape }}</h1>
    <p>{{ collection.description | escape }}</p>
  </div>
</div>

<!-- Products -->
<ul class="cards">
  {% for product in collection.products %}
    <li class="card">
      <button class="card__photo" popovertarget="view-{{ product.id }}" aria-label="Quick look at {{ product.title | escape }}">
        {{ product.featured_image | image_url: width: 600 | image_tag }}
        {% if product.compare_at_price > product.price %}<span class="card__flag">Sale</span>{% endif %}
      </button>
      <div class="card__text">
        <p class="card__type">{{ product.type | escape }}</p>
        <h2>{{ product.title | escape }}</h2>
        <p class="card__price">
          {%- if product.available -%}
            {{ product.price | money }}
            {%- if product.compare_at_price > product.price %} <s>{{ product.compare_at_price | money }}</s>{% endif -%}
          {%- else -%}
            Sold out
          {%- endif -%}
        </p>
      </div>

      <!-- Quick look, opened by the button above. It needs no JavaScript. -->
      <div class="look" id="view-{{ product.id }}" popover>
        {{ product.featured_image | image_url: width: 800 | image_tag }}
        <div>
          <h2>{{ product.title | escape }}</h2>
          <p>{{ product.price | money }}</p>
          {{ product.description }}
          <button class="look__close" popovertarget="view-{{ product.id }}" popovertargetaction="hide">Close</button>
        </div>
      </div>
    </li>
  {% endfor %}
</ul>

{% style %}
${NAV_CSS}
  .banner { position: relative; display: grid; place-items: center; min-height: {{ section.settings.banner_height }}px; color: #fff; text-align: center; overflow: hidden; }
  .banner__image { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .banner__text { position: relative; padding: 24px; }
  .banner h1 { margin: 0; font: 500 clamp(34px, 6vw, 56px)/1.1 "Iowan Old Style", Palatino, Georgia, serif; }
  .banner p { margin: 10px 0 0; }

  .cards { list-style: none; margin: 0; padding: 28px; display: grid; gap: 20px; grid-template-columns: repeat(auto-fill, minmax({{ section.settings.card_width }}px, 1fr)); background: {{ section.settings.background }}; }
  .card { background: #fff; border-radius: 12px; overflow: hidden; }
  .card__photo { position: relative; display: block; width: 100%; padding: 0; border: 0; background: none; cursor: pointer; overflow: hidden; }
  .card__photo img { display: block; width: 100%; height: auto; transition: transform 0.5s ease; }
  .card__photo:hover img { transform: scale(1.05); }
  .card__flag { position: absolute; top: 12px; left: 12px; padding: 3px 10px; border-radius: 4px; background: {{ section.settings.accent }}; color: #fff; font-size: 13px; }
  .card__text { display: grid; grid-template-columns: 1fr auto; gap: 2px 12px; padding: 14px 16px 18px; }
  .card__text p, .card__text h2 { margin: 0; }
  .card__type { grid-column: 1 / -1; color: #66666d; font-size: 13px; }
  .card h2 { font-size: 16px; font-weight: 600; }
  .card__price { text-align: right; }
  .card s { display: block; color: #66666d; font-size: 14px; }

  .look { max-width: 640px; padding: 0; border: 0; border-radius: 14px; box-shadow: 0 30px 80px rgb(0 0 0 / 0.35); }
  .look:popover-open { display: grid; grid-template-columns: 1fr 1fr; }
  .look::backdrop { background: rgb(12 22 20 / 0.55); }
  .look img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .look > div { padding: 28px; }
  @media (max-width: 560px) { .look:popover-open { grid-template-columns: 1fr; width: calc(100% - 32px); } }
  .look h2 { font: 500 26px/1.2 "Iowan Old Style", Palatino, Georgia, serif; }
  .look__close { padding: 10px 20px; border: 0; border-radius: 6px; background: {{ section.settings.accent }}; color: #fff; font: inherit; cursor: pointer; }
{% endstyle %}

{% schema %}
{
  "name": "Collection page",
  "settings": [
    { "type": "collection", "id": "collection", "label": "Collection" },
    { "type": "range", "id": "banner_height", "label": "Banner height", "min": 160, "max": 480, "step": 20, "unit": "px", "default": 280 },
    { "type": "range", "id": "card_width", "label": "Smallest card", "min": 140, "max": 340, "step": 20, "unit": "px", "default": 220 },
    { "type": "color", "id": "accent", "label": "Accent", "default": "#a8452a" },
    { "type": "color", "id": "background", "label": "Behind the cards", "default": "#ecebe6" }
  ],
  "presets": [{ "name": "Collection page", "settings": { "collection": "everyday-goods" } }]
}
{% endschema %}`;

const PRODUCT_PAGE = `{% liquid
  assign product = section.settings.product
  assign saving = product.compare_at_price | minus: product.price
%}
${NAV}
<!-- Product -->
<div class="product">
  {{ product.featured_image | image_url: width: 1000 | image_tag: class: 'product__photo' }}
  <div class="product__text">
    <p class="product__maker">{{ product.vendor | escape }}</p>
    <h1>{{ product.title | escape }}</h1>
    <p class="product__price">
      {{ product.price | money }}
      {% if saving > 0 %}<s>{{ product.compare_at_price | money }}</s> <strong>Save {{ saving | money_without_trailing_zeros }}</strong>{% endif %}
    </p>
    {{ product.description }}

    {% form 'product', product, class: 'product__form' %}
      <label for="quantity">Quantity</label>
      <input id="quantity" type="number" name="quantity" value="1" min="1">
      <button type="submit"{% unless product.available %} disabled{% endunless %}>
        {% if product.available %}{{ section.settings.button_label | escape }}{% else %}Sold out{% endif %}
      </button>
    {% endform %}

    {% for block in section.blocks %}
      <details {{ block.shopify_attributes }}>
        <summary>{{ block.settings.title | escape }}</summary>
        {{ block.settings.text }}
      </details>
    {% endfor %}
  </div>
</div>

{% style %}
${NAV_CSS}
  .product { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 44px; align-items: start; padding: 12px 28px 48px; }
  .product__photo { display: block; width: 100%; height: auto; border-radius: 14px; }
  .product__maker { margin: 12px 0 4px; color: #66666d; }
  .product h1 { margin: 0; font: 500 clamp(32px, 5vw, 46px)/1.1 "Iowan Old Style", Palatino, Georgia, serif; }
  .product__price { font-size: 20px; }
  .product__price s { color: #66666d; }
  .product__price strong { color: {{ section.settings.accent }}; font-size: 15px; }
  .product__form { display: grid; grid-template-columns: 84px 1fr; gap: 6px 12px; margin: 24px 0; }
  .product__form label { grid-column: 1 / -1; font-size: 14px; }
  .product__form input { font: inherit; padding: 12px; border: 1px solid #b9b9c0; border-radius: 8px; }
  .product__form button { font: inherit; font-weight: 600; border: 0; border-radius: 8px; background: {{ section.settings.accent }}; color: #fff; cursor: pointer; }
  .product__form button:disabled { background: #66666d; cursor: not-allowed; }
  .product details { padding: 14px 0; border-top: 1px solid #dcdce0; }
  .product summary { font-weight: 600; cursor: pointer; }
{% endstyle %}

{% schema %}
{
  "name": "Product page",
  "settings": [
    { "type": "product", "id": "product", "label": "Product" },
    { "type": "text", "id": "button_label", "label": "Button label", "default": "Add to cart" },
    { "type": "color", "id": "accent", "label": "Accent", "default": "#2f5a56" }
  ],
  "blocks": [
    { "type": "fold", "name": "Fold-out", "settings": [
      { "type": "text", "id": "title", "label": "Title", "default": "Details" },
      { "type": "richtext", "id": "text", "label": "Text", "default": "<p>Write the details here.</p>" }
    ] }
  ],
  "presets": [{ "name": "Product page", "settings": { "product": "camp-blanket" }, "blocks": [
    { "type": "fold", "settings": { "title": "Shipping", "text": "<p>Leaves the workshop in two days. Free over $50.</p>" } },
    { "type": "fold", "settings": { "title": "Care", "text": "<p>Air it out often and wash it rarely.</p>" } }
  ] }]
}
{% endschema %}`;

export const SAMPLES = {
  'Full page': {
    collection: { label: 'Collection', about: 'A collection page with a banner and product cards. Click a card for a quick look.', template: COLLECTION_PAGE },
    product: { label: 'Product', about: 'A product page with a sale price, a buy form and fold-outs you can add in Settings.', template: PRODUCT_PAGE },
  },
  Sections: {
    hero: { label: 'Hero', about: 'Text beside one product. The sale line appears only when that product is on sale.', template: HERO },
    grid: { label: 'Collection grid', about: 'A plain grid. Settings choose the columns and how many products to show.', template: GRID },
    questions: { label: 'Questions', about: 'Built from blocks, so a merchant can add, move and remove each question.', template: QUESTIONS },
  },
};
