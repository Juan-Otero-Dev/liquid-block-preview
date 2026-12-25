import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findProblems } from '../src/checks.js';

const node = (tag, attrs = {}, text = '', labelled = false) => ({ tag, attrs, text, labelled });

test('a clean section has no problems', () => {
  assert.deepEqual(findProblems([node('h2', {}, 'Tote'), node('img', { alt: '' }), node('button', {}, 'Add to cart')]), []);
});

test('an image with no alt is flagged, but alt="" is not', () => {
  assert.equal(findProblems([node('img')]).length, 1);
  assert.equal(findProblems([node('img', { alt: '' })]).length, 0);
});

test('buttons and links need a name', () => {
  assert.equal(findProblems([node('button')]).length, 1);
  assert.equal(findProblems([node('button', { 'aria-label': 'Close' })]).length, 0);
  assert.equal(findProblems([node('a', { href: '/' })]).length, 1);
});

test('vague link text is flagged', () => {
  assert.match(findProblems([node('a', { href: '/' }, 'Click here')])[0].message, /does not say where it goes/);
});

test('form fields need a label, hidden ones do not', () => {
  assert.equal(findProblems([node('input', { type: 'email' })]).length, 1);
  assert.equal(findProblems([node('input', { type: 'email' }, '', true)]).length, 0);
  assert.equal(findProblems([node('input', { type: 'hidden' })]).length, 0);
  assert.equal(findProblems([node('input', { type: 'email', 'aria-labelledby': 'signup-heading' })]).length, 0);
});

test('input buttons are named by their value, so they need no label', () => {
  assert.equal(findProblems([node('input', { type: 'submit', value: 'Sign up' })]).length, 0);
  assert.match(findProblems([node('input', { type: 'email' })])[0].message, /A form field \(input\) has no label/);
});

test('a link around an image with alt text has a name', () => {
  assert.equal(findProblems([node('a', { href: '/' }, ' Shop logo')]).length, 0);
});

test('a skipped heading level is flagged once', () => {
  assert.deepEqual(findProblems([node('h2', {}, 'A'), node('h4', {}, 'B'), node('h3', {}, 'C')]).map((p) => p.message), ['Heading h4 comes after h2; a level is skipped.']);
});
