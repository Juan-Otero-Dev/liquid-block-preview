// A made-up store, shaped the way Shopify hands its objects to Liquid. Prices are in cents.
const svg = (width, height, body) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${body}</svg>`);

// Product pictures share one studio: a soft backdrop, a floor shadow, and light from the top left.
const studio = (from, to, shadow, drawing) => svg(800, 800, `<defs>
<radialGradient id="b" cx=".38" cy=".3" r=".95"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></radialGradient>
<linearGradient id="l" x1="0" x2="1" y2=".35"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
<filter id="s" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="20"/></filter></defs>
<rect width="800" height="800" fill="url(#b)"/><ellipse cx="415" cy="${shadow}" rx="235" ry="22" fill="#1b1a17" opacity=".38" filter="url(#s)"/>${drawing}`);
// Draw a shape in its colour, then again with the light over it.
const lit = (shape, colour) => shape.replace('/>', ` fill="${colour}"/>`) + shape.replace('/>', ' fill="url(#l)"/>');

const TOTE = studio('#f7f3ec', '#ddd3c2', 668, `<path d="M300 300 C300 90 500 90 500 300" fill="none" stroke="#5e4a30" stroke-width="20"/>${lit('<path d="M190 292 Q400 312 610 292 L640 640 Q642 664 618 666 Q400 680 182 666 Q158 664 160 640 z"/>', '#c7a877')}<path d="M190 292 Q400 312 610 292 L612 322 Q400 342 188 322 z" fill="#8f7247" opacity=".5"/><path d="M176 640 Q400 654 624 640" fill="none" stroke="#7b6139" stroke-width="3" stroke-dasharray="9 7"/><rect x="345" y="440" width="110" height="62" rx="4" fill="#f4ecdc"/><path d="M366 462 h68 M366 480 h44" stroke="#5e4a30" stroke-width="5"/>`);
const BEANIE = studio('#eef1f3', '#c5cfd6', 640, `${lit('<circle cx="400" cy="196" r="58"/>', '#e9e4da')}${lit('<path d="M196 520 C180 160 620 160 604 520 z"/>', '#2f5a56')}<g fill="none" stroke="#1d3f3c" stroke-width="5" opacity=".45"><path d="M262 520 C258 330 320 262 392 246"/><path d="M332 520 C330 380 362 290 398 246"/><path d="M400 520 V246"/><path d="M468 520 C470 380 438 290 402 246"/><path d="M538 520 C542 330 480 262 408 246"/></g>${lit('<path d="M172 506 Q400 534 628 506 Q648 508 648 530 L640 620 Q638 640 616 642 Q400 664 184 642 Q162 640 160 620 L152 530 Q152 508 172 506 z"/>', '#24484a')}<g stroke="#16302f" stroke-width="6" opacity=".5"><path d="M220 520 v122 M280 526 v124 M340 530 v124 M400 532 v124 M460 530 v124 M520 526 v124 M580 520 v122"/></g>`);
const MUG = studio('#f6efe9', '#dbc9bb', 640, `<path d="M548 350 C680 330 680 540 540 540" fill="none" stroke="#a4492d" stroke-width="36"/>${lit('<path d="M210 270 H570 L552 600 Q548 640 506 642 H274 Q232 640 228 600 z"/>', '#c05c3b')}<ellipse cx="390" cy="272" rx="180" ry="34" fill="#8a3b23"/><ellipse cx="390" cy="280" rx="160" ry="25" fill="#3c2013"/><path d="M221 470 H562 L552 600 Q548 640 506 642 H274 Q232 640 228 600 z" fill="#f3e6d8" opacity=".92"/><path d="M221 470 H562 L552 600 Q548 640 506 642 H274 Q232 640 228 600 z" fill="url(#l)"/>`);
const NOTEBOOK = studio('#eff1ea', '#cdd3c2', 676, `<g transform="rotate(-7 400 410)"><path d="M262 170 H582 V668 H262 z" fill="#f6f2e8"/><path d="M582 182 l10 6 V676 H272 l-10 -8" fill="#d8d2c2"/>${lit('<path d="M240 156 H560 Q572 156 572 168 V642 Q572 654 560 654 H240 Q228 654 228 642 V168 Q228 156 240 156 z"/>', '#3e5637')}<path d="M228 168 Q228 156 240 156 H284 V654 H240 Q228 654 228 642 z" fill="#1e2e1a" opacity=".4"/><rect x="342" y="250" width="172" height="86" rx="3" fill="#efe8d6"/><path d="M366 280 h124 M366 304 h78" stroke="#3e5637" stroke-width="6"/><path d="M536 156 V654" stroke="#d6a94a" stroke-width="13"/></g>`);
const CANDLE = studio('#f3f0f2', '#cfc7cf', 640, `<path d="M400 236 C436 180 408 150 400 112 C384 156 364 184 400 236" fill="#f2a93b"/><path d="M400 232 C416 204 404 186 400 166 C392 188 384 206 400 232" fill="#fff0c2"/><path d="M400 226 v44" stroke="#2c2622" stroke-width="7"/>${lit('<path d="M240 270 H560 V604 Q560 640 524 642 H276 Q240 640 240 604 z"/>', '#6d5266')}<ellipse cx="400" cy="272" rx="160" ry="28" fill="#efe3d4"/><rect x="292" y="380" width="216" height="150" rx="3" fill="#f5efe6"/><path d="M328 424 h144 M352 456 h96 M366 486 h68" stroke="#6d5266" stroke-width="7"/>`);
const BLANKET = studio('#f4efe8', '#d6cbbb', 656, `${lit('<path d="M170 520 Q170 470 220 468 H590 Q640 470 640 520 V600 Q640 648 590 650 H220 Q170 648 170 600 z"/>', '#8b9a86')}${lit('<path d="M182 384 Q182 336 230 334 H580 Q628 336 628 384 V424 Q628 470 580 472 H230 Q182 470 182 424 z"/>', '#d9c4a0')}${lit('<path d="M194 262 Q194 216 240 214 H570 Q616 216 616 262 V296 Q616 336 570 338 H240 Q194 336 194 296 z"/>', '#b56a4c')}<g stroke="#fff" opacity=".45" stroke-width="7"><path d="M206 506 H604 M206 528 H604 M218 376 H592"/></g>`);

// The banner: long folds of cloth, each one lit from the left and falling into shade.
const FOLDS = [[-60, 210, .9], [120, 170, .7], [260, 260, 1], [480, 150, .8], [600, 240, .95], [810, 190, .75], [970, 280, 1], [1210, 180, .8], [1360, 280, .95]];
const BANNER = svg(1600, 700, `<defs><linearGradient id="f"><stop offset="0" stop-color="#16302f"/><stop offset=".28" stop-color="#5c8580"/><stop offset=".55" stop-color="#3a625e"/><stop offset="1" stop-color="#122725"/></linearGradient><filter id="g"><feGaussianBlur stdDeviation="7"/></filter></defs><rect width="1600" height="700" fill="#1c3a38"/><g filter="url(#g)">${FOLDS.map(([x, w, o]) => `<path d="M${x} -40 C${x + 60} 220 ${x - 50} 460 ${x + 30} 760 H${x + w + 40} C${x + w - 40} 470 ${x + w + 70} 220 ${x + w} -40 z" fill="url(#f)" opacity="${o}"/>`).join('')}</g><rect width="1600" height="700" fill="#0b1a19" opacity=".22"/>`);

const image = (src, alt, width = 800, height = 800) => ({ src, alt, width, height, aspect_ratio: width / height });

function product(id, title, type, vendor, price, compare, available, src, description) {
  const handle = title.toLowerCase().replaceAll(' ', '-');
  const featured_image = image(src, title);
  const variant = { id: id * 10, title: 'Default Title', price, compare_at_price: compare, available, sku: handle.toUpperCase() };
  return {
    id, title, handle, type, vendor, description, price, price_min: price, price_max: price, price_varies: false, compare_at_price: compare, available,
    url: `/products/${handle}`, featured_image, images: [featured_image], tags: compare ? ['sale'] : [], variants: [variant], selected_or_first_available_variant: variant, has_only_default_variant: true,
  };
}

const products = [
  product(1, 'Canvas Tote', 'Bags', 'Harbor Goods', 4500, null, true, TOTE, '<p>Heavy cotton canvas that softens with use. Carries a week of groceries and still folds flat.</p>'),
  product(2, 'Wool Beanie', 'Accessories', 'Northfold', 2800, 3600, true, BEANIE, '<p>Ribbed merino with a turned cuff. Warm without the itch.</p>'),
  product(3, 'Two Tone Mug', 'Kitchen', 'Kiln Street', 3200, null, true, MUG, '<p>Thrown by hand, dipped twice. No two glaze lines match.</p>'),
  product(4, 'Field Notebook', 'Paper', 'Paper & Pine', 1200, null, true, NOTEBOOK, '<p>Dot grid pages that lie flat, in a cloth cover.</p>'),
  product(5, 'Fig Candle', 'Home', 'Harbor Goods', 3400, null, false, CANDLE, '<p>Green fig and cedar in soy wax. Burns for fifty hours.</p>'),
  product(6, 'Camp Blanket', 'Home', 'Northfold', 12800, 16000, true, BLANKET, '<p>Recycled wool in three colours. Made for porches and back seats.</p>'),
];

export const STORE = {
  shop: { name: 'Harbor & Pine', url: 'https://example.com', currency: 'USD', money_format: '${{amount}}' },
  product: products[0],
  collection: { title: 'Everyday goods', handle: 'everyday-goods', url: '/collections/everyday-goods', description: 'Made slowly, by small workshops, to be used daily.', image: image(BANNER, 'Folds of green cloth', 1600, 700), products_count: products.length, products },
  cart: { item_count: 2, total_price: 7300, items: [] },
  customer: null,
  routes: { root_url: '/', cart_url: '/cart', all_products_collection_url: '/collections/all', cart_add_url: '/cart/add' },
  request: { locale: { iso_code: 'en' }, design_mode: true, page_type: 'index' },
};
