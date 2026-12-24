// Read a section's {% schema %}: the settings and blocks a merchant can change in Shopify's theme editor.
const SCHEMA = /\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/;

export class SchemaError extends Error {}

// Split the Liquid from the schema. The schema's lines are kept as blanks, so error line numbers stay right.
export function splitSchema(template) {
  const match = SCHEMA.exec(template);
  let raw = {};
  if (match) {
    try {
      raw = JSON.parse(match[1]);
    } catch (error) {
      throw new SchemaError(`The schema is not valid JSON: ${error.message}`);
    }
  }
  const schema = { name: raw.name ?? 'Section', tag: raw.tag ?? 'div', class: raw.class ?? '', settings: raw.settings ?? [], blocks: raw.blocks ?? [], max_blocks: raw.max_blocks ?? 50, preset: raw.presets?.[0] ?? {} };
  if (!/^(article|aside|div|footer|header|section)$/.test(schema.tag)) throw new SchemaError(`The schema's tag can't be "${schema.tag}".`);
  for (const [where, list] of [['settings', schema.settings], ['blocks', schema.blocks]]) {
    if (!Array.isArray(list)) throw new SchemaError(`The schema's ${where} must be a list.`);
  }
  return { liquid: match ? template.replace(SCHEMA, (found) => '\n'.repeat(found.split('\n').length - 1)) : template, schema };
}

const EMPTY = { checkbox: false, range: 0, number: null, product: null, collection: null, image_picker: null };

// A setting starts at the preset's value, then its own default, then empty.
export function defaults(settings, preset = {}) {
  return Object.fromEntries(settings.filter((s) => s.id).map((s) => [s.id, preset[s.id] ?? s.default ?? (s.type in EMPTY ? EMPTY[s.type] : '')]));
}

export function newBlock(schema, type, id, preset = {}) {
  const kind = schema.blocks.find((b) => b.type === type);
  if (!kind) throw new SchemaError(`The schema has no block called "${type}".`);
  return { id, type, settings: defaults(kind.settings ?? [], preset) };
}

// What a merchant sees right after adding the section to a page.
export function firstChoice(schema) {
  return {
    settings: defaults(schema.settings, schema.preset.settings),
    blocks: (schema.preset.blocks ?? []).map((b, i) => newBlock(schema, b.type, `block-${i + 1}`, b.settings)),
  };
}

// After the schema is edited, keep every value that still has a setting and start the new ones at their default.
export function carryOver(schema, chosen) {
  const keep = (settings, values) => Object.fromEntries(Object.entries(defaults(settings)).map(([id, start]) => [id, id in values ? values[id] : start]));
  const kinds = new Map(schema.blocks.map((b) => [b.type, b.settings ?? []]));
  return {
    settings: keep(schema.settings, chosen.settings),
    blocks: chosen.blocks.filter((b) => kinds.has(b.type)).map((b) => ({ ...b, settings: keep(kinds.get(b.type), b.settings) })),
  };
}
