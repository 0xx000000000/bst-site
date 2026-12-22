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

export const SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

// Letter sizes first, smallest to largest, then the rest ("W30", "EU 42") in natural order.
export function compareSizes(a, b) {
  const rank = (s) => (SIZES.includes(s) ? SIZES.indexOf(s) : SIZES.length);
  return rank(a) - rank(b) || a.localeCompare(b, 'en', { numeric: true });
}

export const matches = (item, type, size) =>
  (!type || item.type === type) && (!size || item.size === size);

// Accepts an email address or an https link; anything else gives ''.
export function contactHref(contact, subject) {
  const text = (contact || '').trim();
  if (/^[^\s@/:?]+@[^\s@/:?]+\.[^\s@/:?]+$/.test(text)) {
    return `mailto:${text}` + (subject ? `?subject=${encodeURIComponent(subject)}` : '');
  }
  return /^https:\/\/\S+$/i.test(text) ? text : '';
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
