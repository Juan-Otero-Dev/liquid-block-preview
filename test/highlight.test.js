import { test } from 'node:test';
import assert from 'node:assert/strict';
import { byLine, highlight, highlightJson } from '../src/highlight.js';
import { SAMPLES } from '../src/samples.js';

const plain = (html) => html.replace(/<[^>]*>/g, '').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
const all = Object.values(SAMPLES).flatMap(Object.values).map((s) => s.template);

test('colouring never adds, drops or moves a character', () => {
  for (const text of [...all, '', '\n', '<', '{{', '{% if', '<a href="', 'a & b < c > d', '&lt;b&gt;', "<p class='{{ x | default: \"y\" }}'>"]) assert.equal(plain(highlight(text)), text);
});

test('each language gets its own colours', () => {
  assert.match(highlight('<p class="a">'), /class="tag">&lt;p<.*class="name">class<.*class="string">"a"/);
  assert.match(highlight('{{ a | money }}'), /class="liquid">.*class="pipe">\| money</);
  assert.match(highlight('{% style %}.a { color: red; }{% endstyle %}'), /class="name">color</);
  assert.match(highlight('{% schema %}{ "name": 3 }{% endschema %}'), /class="name">"name"<.*class="number">3</);
  assert.match(highlightJson('{ "a": true }'), /class="word">true</);
});

test('code can never become markup', () => {
  assert.doesNotMatch(highlight('<img src=x onerror=alert(1)>'), /<img/);
});

test('every line closes the spans it opens', () => {
  for (const text of all) {
    const rows = byLine(highlight(text));
    assert.equal(rows.length, text.split('\n').length);
    for (const row of rows) assert.equal((row.match(/<span/g) ?? []).length, (row.match(/<\/span>/g) ?? []).length);
  }
});
