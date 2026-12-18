// The Liquid subset, checked against what Shopify's own Liquid prints for the same template.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { render, LiquidError } from '../src/liquid.js';

const product = { title: 'Canvas Tote', price: 4500, tags: ['bags', 'sale'], images: [{ alt: 'Front' }, { alt: 'Back' }], available: true };

test('prints values and dotted paths', () => {
  assert.equal(render('{{ product.title }} has {{ product.images.size }} photos', { product }), 'Canvas Tote has 2 photos');
});

test('chains filters with arguments', () => {
  assert.equal(render("{{ product.title | upcase | append: '!' }}", { product }), 'CANVAS TOTE!');
  assert.equal(render('{{ product.price | money }}', { product }), '$45.00');
  assert.equal(render("{{ missing | default: 'none' }}", {}), 'none');
  assert.equal(render("{{ product.tags | join: ', ' }}", { product }), 'bags, sale');
});

test('escapes what a merchant typed', () => {
  assert.equal(render('{{ t | escape }}', { t: '<b>"Hi"</b>' }), '&lt;b&gt;&quot;Hi&quot;&lt;/b&gt;');
});

test('a pipe inside quotes is text, not a filter', () => {
  assert.equal(render("{{ 'a | b' | upcase }}", {}), 'A | B');
});

test('if, elsif, else and unless', () => {
  const t = '{% if p.price > 5000 %}big{% elsif p.price > 1000 %}mid{% else %}small{% endif %}';
  assert.equal(render(t, { p: { price: 4500 } }), 'mid');
  assert.equal(render(t, { p: { price: 10 } }), 'small');
  assert.equal(render('{% unless p.available %}sold out{% endunless %}', { p: { available: false } }), 'sold out');
  assert.equal(render("{% if p.tags contains 'sale' and p.available %}on sale{% endif %}", { p: product }), 'on sale');
});

test('for loops with forloop, limit and an empty branch', () => {
  assert.equal(render('{% for i in p.images %}{{ forloop.index }}:{{ i.alt }}{% unless forloop.last %}, {% endunless %}{% endfor %}', { p: product }), '1:Front, 2:Back');
  assert.equal(render('{% for i in p.images limit: 1 %}{{ i.alt }}{% endfor %}', { p: product }), 'Front');
  assert.equal(render('{% for i in none %}x{% else %}empty{% endfor %}', {}), 'empty');
});

test('assign and comment', () => {
  assert.equal(render("{% assign label = p.title | downcase %}{% comment %}hidden{% endcomment %}{{ label }}", { p: product }), 'canvas tote');
});

test('whitespace control trims next to {{- and -}}', () => {
  assert.equal(render('a   {{- x -}}   b', { x: 1 }), 'a1b');
});

test('mistakes name themselves', () => {
  assert.throws(() => render('{% if x %}open'), /Missing \{% endif %\}/);
  assert.throws(() => render('{% render "card" %}'), /Unknown tag "render"/);
  assert.throws(() => render('{{ x | shout }}'), /Unknown filter "shout"/);
  assert.throws(() => render('{% for x %}{% endfor %}'), LiquidError);
});

test('a template cannot reach outside its data', () => {
  assert.equal(render('{{ constructor }}{{ x.__proto__ }}', { x: {} }), '');
});
