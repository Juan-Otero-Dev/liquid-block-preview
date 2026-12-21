import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boxes, describe, rulerMarks, shorthand } from '../src/inspect.js';

// A stand-in for getComputedStyle: anything not listed is 0px.
const style = (values) => ({ getPropertyValue: (name) => values[name] ?? '0px' });

test('margin grows the box and padding shrinks it', () => {
  const measured = boxes({ left: 100, top: 50, width: 200, height: 100 }, style({
    'margin-top': '10px', 'margin-bottom': '10px', 'margin-left': '20px', 'margin-right': '20px',
    'padding-top': '5px', 'padding-right': '5px', 'padding-bottom': '5px', 'padding-left': '5px',
  }));
  assert.deepEqual(measured.margin, { left: 80, top: 40, width: 240, height: 120 });
  assert.deepEqual(measured.content, { left: 105, top: 55, width: 190, height: 90 });
});

test('the border sits between the border box and the padding', () => {
  const measured = boxes({ left: 0, top: 0, width: 100, height: 100 }, style({
    'border-top-width': '2px', 'border-right-width': '2px', 'border-bottom-width': '2px', 'border-left-width': '2px',
  }));
  assert.deepEqual(measured.padding, { left: 2, top: 2, width: 96, height: 96 });
});

test('shorthand uses the shortest form CSS would', () => {
  assert.equal(shorthand({ top: 8, right: 8, bottom: 8, left: 8 }), '8');
  assert.equal(shorthand({ top: 24, right: 0, bottom: 24, left: 0 }), '24 0');
  assert.equal(shorthand({ top: 1, right: 2, bottom: 3, left: 4 }), '1 2 3 4');
});

test('describe names the element and its sizes in one line', () => {
  const measured = boxes({ left: 0, top: 0, width: 320.4, height: 388.6 }, style({ 'margin-top': '24px', 'margin-bottom': '24px' }));
  assert.equal(describe('SECTION', ['card'], measured), 'section.card · 320 × 389 · margin 24 0 · padding 0');
});

test('ruler marks land every 100 pixels, including both ends', () => {
  assert.deepEqual(rulerMarks(375), [0, 100, 200, 300]);
  assert.deepEqual(rulerMarks(200), [0, 100, 200]);
});
