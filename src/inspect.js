// Work out where an element's margin, padding and content sit, and how to describe it in one line.
// No DOM in here, so the tests can feed it plain numbers.

const SIDES = ['top', 'right', 'bottom', 'left'];

// Read the four sides of a box property ("margin", "padding", "border-*-width") as numbers.
export function sides(style, name) {
  const read = (side) => parseFloat(style.getPropertyValue(name.replace('*', side))) || 0;
  return Object.fromEntries(SIDES.map((side) => [side, read(side)]));
}

// rect is the border box from getBoundingClientRect. Grow it by the margin, shrink it by border and padding.
export function boxes(rect, style) {
  const margin = sides(style, 'margin-*');
  const border = sides(style, 'border-*-width');
  const padding = sides(style, 'padding-*');
  const grow = (box, by) => ({
    left: box.left - by.left,
    top: box.top - by.top,
    width: box.width + by.left + by.right,
    height: box.height + by.top + by.bottom,
  });
  const shrink = (box, by) => grow(box, Object.fromEntries(SIDES.map((side) => [side, -by[side]])));
  const border_box = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
  const padding_box = shrink(border_box, border);
  return {
    margin: grow(border_box, margin),
    border: border_box,
    padding: padding_box,
    content: shrink(padding_box, padding),
    values: { margin, padding },
  };
}

// The same short form CSS uses: one number when all four match, two when the pairs match.
export function shorthand(values) {
  const [top, right, bottom, left] = SIDES.map((side) => Math.round(values[side]));
  if (top === right && right === bottom && bottom === left) return `${top}`;
  if (top === bottom && left === right) return `${top} ${right}`;
  return `${top} ${right} ${bottom} ${left}`;
}

// "section.card · 320 × 389 · margin 24 0 · padding 0"
export function describe(tag, classes, measured) {
  const name = [tag.toLowerCase(), ...classes].join('.');
  const { width, height } = measured.border;
  return `${name} · ${Math.round(width)} × ${Math.round(height)} · margin ${shorthand(measured.values.margin)} · padding ${shorthand(measured.values.padding)}`;
}

// Where the numbered marks go on a ruler of the given length.
export function rulerMarks(length, step = 100) {
  const marks = [];
  for (let at = 0; at <= length; at += step) marks.push(at);
  return marks;
}
