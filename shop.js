// Shared by the public pages and the admin page.

const TOP = ['Chest', 'Length', 'Shoulders', 'Sleeve'];
const BOTTOM = ['Waist', 'Rise', 'Inseam', 'Leg opening'];

// Item types, and the measurements (in cm) the admin form asks for.
export const TYPES = {
  'Jackets': TOP,
  'Coats': TOP,
  'Sweatshirts': TOP,
  'Knitwear': TOP,
  'Shirts': TOP,
  'T-shirts': TOP,
  'Pants': BOTTOM,
  'Shorts': BOTTOM,
  'Skirts': ['Waist', 'Length'],
  'Dresses': ['Chest', 'Waist', 'Length'],
  'Shoes': ['Insole'],
  'Accessories': ['Length', 'Width'],
};

export const CONDITIONS = ['New with tags', 'New without tags', 'Very good', 'Good', 'Worn'];

export const SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

// Letter sizes first, smallest to largest, then the rest ("W30", "EU 42") in natural order.
export function compareSizes(a, b) {
  const rank = (s) => (SIZES.includes(s) ? SIZES.indexOf(s) : SIZES.length);
  return rank(a) - rank(b) || a.localeCompare(b, 'en', { numeric: true });
}

// Each size keeps one of the four pattern-sheet lines (see data-line in style.css) on every page.
export const sizeLine = (size, items) =>
  [...new Set(items.map((item) => item.size))].sort(compareSizes).indexOf(size) % 4;

export const matches = (item, type, maker, size) =>
  (!type || item.type === type) && (!maker || item.maker === maker) && (!size || item.size === size);

// Returns the link if it points to Discord, otherwise ''.
export function discordHref(contact) {
  const text = (contact || '').trim();
  return /^https:\/\/(www\.)?discord\.(gg|com)\/\S+$/i.test(text) ? text : '';
}

export async function loadShop() {
  const response = await fetch('items.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error(`items.json: ${response.status}`);
  return response.json();
}

export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}
