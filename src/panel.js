// The settings panel: one control per setting in the schema, and a list of blocks to add, move and remove.
import { newBlock } from './schema.js';

const make = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children); return node; };
const LONG = new Set(['textarea', 'richtext', 'inline_richtext', 'html', 'liquid']);

export function drawPanel(root, schema, chosen, store, changed) {
  const redraw = () => { drawPanel(root, schema, chosen, store, changed); changed(); };
  const controls = (settings, values, prefix) => settings.map((s) => control(s, values, `${prefix}-${s.id}`, store, changed)).filter(Boolean);

  root.replaceChildren(...controls(schema.settings, chosen.settings, 'section'));
  if (!schema.settings.length && !schema.blocks.length) {
    root.append(make('p', { className: 'hint', textContent: 'This section has no settings. Add a {% schema %} to give it some.' }));
  }
  if (!schema.blocks.length) return;

  root.append(make('h3', { textContent: 'Blocks' }));
  chosen.blocks.forEach((block, i) => {
    const kind = schema.blocks.find((b) => b.type === block.type);
    const title = `${kind.name ?? kind.type} ${i + 1}`;
    const button = (text, label, disabled, act) => make('button', { type: 'button', textContent: text, ariaLabel: `${label} ${title}`, disabled, onclick: () => { act(); redraw(); } });
    const swap = (to) => () => { [chosen.blocks[i], chosen.blocks[to]] = [chosen.blocks[to], chosen.blocks[i]]; };
    root.append(make('fieldset', {}, make('legend', { textContent: title }),
      make('div', { className: 'row' },
        button('↑', 'Move up', i === 0, swap(i - 1)),
        button('↓', 'Move down', i === chosen.blocks.length - 1, swap(i + 1)),
        button('Remove', 'Remove', false, () => chosen.blocks.splice(i, 1))),
      ...controls(kind.settings ?? [], block.settings, block.id)));
  });
  for (const kind of schema.blocks) {
    root.append(make('button', {
      type: 'button', className: 'add', textContent: `Add ${(kind.name ?? kind.type).toLowerCase()}`, disabled: chosen.blocks.length >= schema.max_blocks,
      onclick: () => {
        const next = 1 + Math.max(0, ...chosen.blocks.map((b) => Number(b.id.split('-')[1])));
        chosen.blocks.push(newBlock(schema, kind.type, `block-${next}`));
        redraw();
      },
    }));
  }
}

function control(setting, values, id, store, changed) {
  if (setting.type === 'header') return make('h3', { textContent: setting.content });
  if (setting.type === 'paragraph') return make('p', { className: 'hint', textContent: setting.content });
  if (!setting.id) return null;
  const set = (value) => { values[setting.id] = value; changed(); };
  const value = values[setting.id];
  const label = make('label', { htmlFor: id, textContent: setting.label ?? setting.id });
  const wrap = (...nodes) => make('div', { className: 'field' }, label, ...nodes, ...(setting.info ? [make('p', { className: 'hint', textContent: setting.info })] : []));
  const menu = (options, empty) => {
    const select = make('select', { id, onchange: () => set(select.value || null) });
    if (empty) select.add(new Option(empty, ''));
    for (const [key, title] of options) select.add(new Option(title, key));
    select.value = value ?? '';
    return wrap(select);
  };
  const products = store.collection?.products ?? [];

  switch (setting.type) {
    case 'checkbox': {
      const box = make('input', { type: 'checkbox', id, checked: Boolean(value), onchange: () => set(box.checked) });
      return make('div', { className: 'field check' }, box, label);
    }
    case 'range': {
      const shown = make('output', { htmlFor: id, textContent: `${value}${setting.unit ?? ''}` });
      const slider = make('input', { type: 'range', id, min: setting.min ?? 0, max: setting.max ?? 100, step: setting.step ?? 1 });
      slider.value = value;
      slider.oninput = () => { shown.textContent = `${slider.value}${setting.unit ?? ''}`; set(Number(slider.value)); };
      return wrap(make('div', { className: 'row' }, slider, shown));
    }
    case 'number': {
      const box = make('input', { type: 'number', id, value: value ?? '', oninput: () => set(box.value === '' ? null : Number(box.value)) });
      return wrap(box);
    }
    case 'color': {
      const box = make('input', { type: 'color', id, value: value || '#000000', oninput: () => set(box.value) });
      return wrap(box);
    }
    case 'select':
    case 'radio': return menu((setting.options ?? []).map((o) => [o.value, o.label]));
    case 'product': return menu(products.map((p) => [p.handle, p.title]), 'No product');
    case 'image_picker': return menu(products.map((p) => [p.handle, `Photo of ${p.title}`]), 'No image');
    case 'collection': return menu(store.collection ? [[store.collection.handle, store.collection.title]] : [], 'No collection');
    default: {
      const box = make(LONG.has(setting.type) ? 'textarea' : 'input', { id, value: value ?? '', oninput: () => set(box.value) });
      return wrap(box);
    }
  }
}
