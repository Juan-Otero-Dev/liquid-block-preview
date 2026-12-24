import { test } from 'node:test';
import assert from 'node:assert/strict';
import { markLines } from '../src/lines.js';

test('each tag is marked with the line it was written on', () => {
  assert.equal(markLines('<ul>\n  <li class="a">x</li>\n</ul>\n\n<br/>'), '<ul data-line="1">\n  <li data-line="2" class="a">x</li>\n</ul>\n\n<br data-line="5"/>');
});

test('text inside Liquid, styles, scripts and comments is left alone', () => {
  for (const text of ["{% assign a = '<b>' %}", "{{ '<b>' | append: '<i>' }}", '<!-- <b> -->', '<style>a<b {}</style>', '{% style %}\n<b>{% endstyle %}', '{% comment %}<b>{% endcomment %}', '1 < 2']) assert.equal(markLines(text), text);
});

test('lines after a skipped block still count right', () => {
  assert.equal(markLines('{% style %}\n\n{% endstyle %}\n<p>'), '{% style %}\n\n{% endstyle %}\n<p data-line="4">');
});
