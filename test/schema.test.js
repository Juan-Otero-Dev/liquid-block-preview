import { test } from 'node:test';
import assert from 'node:assert/strict';
import { carryOver, firstChoice, splitSchema } from '../src/schema.js';

const wrap = (schema) => splitSchema(`Hi{% schema %}${JSON.stringify(schema)}{% endschema %}`).schema;
const TEXT = { type: 'text', id: 'title', default: 'Hello' };

test('a setting starts at the preset, then its default, then empty', () => {
  const schema = wrap({ settings: [TEXT, { type: 'text', id: 'a' }, { type: 'checkbox', id: 'b' }, { type: 'header', content: 'x' }], presets: [{ settings: { a: 'from preset' } }] });
  assert.deepEqual(firstChoice(schema).settings, { title: 'Hello', a: 'from preset', b: false });
});

test('preset blocks start with their own defaults filled in', () => {
  const schema = wrap({ blocks: [{ type: 'row', settings: [TEXT] }], presets: [{ blocks: [{ type: 'row' }, { type: 'row', settings: { title: 'Two' } }] }] });
  assert.deepEqual(firstChoice(schema).blocks.map((b) => [b.id, b.settings.title]), [['block-1', 'Hello'], ['block-2', 'Two']]);
});

test('editing the schema keeps what was chosen, drops what is gone and fills what is new', () => {
  const schema = wrap({ settings: [TEXT, { type: 'number', id: 'fresh', default: 3 }], blocks: [{ type: 'row', settings: [TEXT] }] });
  const chosen = { settings: { title: '', old: 1 }, blocks: [{ id: 'block-1', type: 'row', settings: { title: 'Mine' } }, { id: 'block-2', type: 'gone', settings: {} }] };
  assert.deepEqual(carryOver(schema, chosen), { settings: { title: '', fresh: 3 }, blocks: [{ id: 'block-1', type: 'row', settings: { title: 'Mine' } }] });
});

test('a section without a schema has no settings', () => {
  assert.deepEqual(firstChoice(splitSchema('<p>Hi</p>').schema), { settings: {}, blocks: [] });
});

test('a broken schema says so', () => {
  assert.throws(() => splitSchema('{% schema %}{ "name": }{% endschema %}'), /not valid JSON/);
  assert.throws(() => wrap({ tag: 'script' }), /tag can't be "script"/);
  assert.throws(() => wrap({ settings: {} }), /must be a list/);
  assert.throws(() => firstChoice(wrap({ presets: [{ blocks: [{ type: 'nope' }] }] })), /no block called "nope"/);
});
