// The Shopify layer on top of LiquidJS. LiquidJS has its own tests for the language itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { render } from '../src/shopify.js';
import { firstChoice, splitSchema } from '../src/schema.js';
import { STORE } from '../src/store.js';
import { SAMPLES } from '../src/samples.js';

// the line marks have their own tests, so leave them out here
const show = (template, store = STORE) => render(template, store, firstChoice(splitSchema(template).schema)).replace(/ data-line="\d+"/g, '').replace(/^<div id="shopify-section-preview" class="shopify-section">|<\/div>$/g, '');

test('Liquid the old small renderer never had now works', () => {
  assert.equal(show("{% liquid\n  assign a = 'x,y' | split: ','\n  echo a | reverse | join: '-'\n%}"), 'y-x');
  assert.equal(show("{% capture c %}{% case 2 %}{% when 1 %}one{% when 2 %}two{% endcase %}{% endcapture %}{{ c }}"), 'two');
  assert.equal(show("{{ collection.products | where: 'available' | map: 'title' | join: ', ' }}"), 'Canvas Tote, Wool Beanie, Two Tone Mug, Field Notebook, Camp Blanket');
});

test('prices are whole cents', () => {
  assert.equal(show('{{ 4500 | money }} {{ 123456 | money }} {{ 4500 | money_without_trailing_zeros }} {{ 4550 | money_without_trailing_zeros }}'), '$45.00 $1,234.56 $45 $45.50');
  assert.equal(show('[{{ product.compare_at_price | money }}]'), '[]');
});

test('an image keeps its alt text from image_url to image_tag', () => {
  const store = { product: { featured_image: { src: 'a.jpg', alt: 'A "red" hat' } } };
  assert.equal(show("{{ product.featured_image | image_url: width: 300 | image_tag: class: 'big' }}", store), '<img src="a.jpg" alt="A &quot;red&quot; hat" loading="lazy" class="big">');
  assert.equal(show('{{ product | image_url }}', store), 'a.jpg');
});

test("Shopify's own tags render", () => {
  assert.equal(show('{% style %}a { color: {{ "red" }} }{% endstyle %}'), '<style data-shopify>a { color: red }</style>');
  assert.equal(show("{% form 'product', product, class: 'buy' %}<b>{{ product.title }}</b>{% endform %}"), '<form method="post" data-type="product" class="buy"><b>Canvas Tote</b></form>');
  assert.equal(show('{% paginate collection.products by 2 %}{{ paginate.page_size }}{% endpaginate %}'), '2');
  assert.equal(show('a{% javascript %}alert(1){% endjavascript %}b'), 'ab');
});

test('the section wrapper uses the tag and class from the schema', () => {
  const html = render('Hi{% schema %}{ "tag": "section", "class": "wide" }{% endschema %}', STORE, { settings: {}, blocks: [] });
  assert.equal(html, '<section id="shopify-section-preview" class="shopify-section wide">Hi</section>');
});

test('a product setting gives Liquid the whole product, and an empty one gives nothing', () => {
  const template = '{{ section.settings.pick.title }}|{% if section.settings.pick == blank %}none{% endif %}{% schema %}{ "settings": [{ "type": "product", "id": "pick" }] }{% endschema %}';
  assert.match(render(template, STORE, { settings: { pick: 'fig-candle' }, blocks: [] }), />Fig Candle\|</);
  assert.match(render(template, STORE, { settings: { pick: null }, blocks: [] }), />\|none</);
});

test('mistakes say what went wrong and where', () => {
  assert.throws(() => show('one\n{{ product.title | shout }}'), /[Uu]ndefined filter: shout, line:2/);
  assert.throws(() => show('{% if x %}open'), /not closed/);
  assert.throws(() => show('{% wobble %}'), /"wobble" not found/);
  assert.throws(() => show("{% render 'price', product: product %}"), /snippet "price"/);
  assert.throws(() => show('{% style %}a'), /Missing \{% endstyle %\}/);
  // the schema is cut out before rendering, and lines after it must still count right
  assert.throws(() => show('{% schema %}\n{\n}\n{% endschema %}\n{{ 1 | shout }}'), /line:5/);
});

test('a template only sees its data, and cannot loop forever', () => {
  assert.equal(show('[{{ constructor }}{{ product.__proto__ }}{{ product.constructor }}]'), '[]');
  assert.throws(() => show('{% for i in (1..99999999) %}{% for j in (1..99999999) %}x{% endfor %}{% endfor %}'), /limit/i);
});

test('every sample renders with nothing left unfilled', () => {
  for (const [key, { template }] of Object.values(SAMPLES).flatMap(Object.entries)) {
    const html = show(template);
    assert.doesNotMatch(html, /\{\{|\{%|undefined|\[object/, key);
    assert.match(html, /<h[12]>[^<]+<\/h[12]>/, key);
  }
});
