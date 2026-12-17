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

test('whitespace control trims next to {{- and -}}', () => {
  assert.equal(render('a   {{- x -}}   b', { x: 1 }), 'a1b');
});

test('mistakes name themselves', () => {
  assert.throws(() => render('{{ x | shout }}'), /Unknown filter "shout"/);
  assert.throws(() => render('{% if x %}'), LiquidError);
});

test('a template cannot reach outside its data', () => {
  assert.equal(render('{{ constructor }}{{ x.__proto__ }}', { x: {} }), '');
});
