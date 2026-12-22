import { TYPES, compareSizes, discordHref, el, loadShop, matches, sizeLine } from './shop.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
let type = params.get('type') || '';
let maker = params.get('maker') || '';
let size = params.get('size') || '';
let items = [];

function choices(box, all, values, selected, choose) {
  box.replaceChildren(...['', ...values].map((value) => {
    const button = el('button', { type: 'button', textContent: value || all });
    button.setAttribute('aria-pressed', value === selected);
    button.onclick = () => {
      choose(value);
      render();
      [...box.children].find((b) => b.textContent === (value || all))?.focus();
    };
    return button;
  }));
}

function card(item) {
  const li = el('li', { className: item.sold ? 'sold' : '' },
    el('a', { href: `item.html?id=${encodeURIComponent(item.id)}` },
      el('img', { loading: 'lazy', src: item.photos[0], alt: '' }),
      el('span', { className: 'size', textContent: item.size }),
      el('span', { className: 'title', textContent: item.title }),
      el('span', { className: 'state', textContent: item.sold ? 'Sold' : '' }),
      el('span', { className: 'condition', textContent: item.condition })));
  li.dataset.line = sizeLine(item.size, items);
  return li;
}

function render() {
  const types = Object.keys(TYPES).filter((t) => items.some((i) => i.type === t));
  if (!types.includes(type)) type = '';
  const makers = [...new Set(items.filter((i) => matches(i, type)).map((i) => i.maker))].filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'en'));
  if (!makers.includes(maker)) maker = '';
  const sizes = [...new Set(items.filter((i) => matches(i, type, maker)).map((i) => i.size))].sort(compareSizes);
  if (!sizes.includes(size)) size = '';

  $('sizes').classList.toggle('chosen', !!size);
  choices($('sizes'), 'All', sizes, size, (value) => { size = value; });
  for (const button of [...$('sizes').children].slice(1)) button.dataset.line = sizeLine(button.textContent, items);
  choices($('types'), 'All types', types, type, (value) => { type = value; });
  $('makers').hidden = !makers.length;
  choices($('makers'), 'All makers', makers, maker, (value) => { maker = value; });
  $('grid').replaceChildren(...items.filter((i) => matches(i, type, maker, size)).map(card));

  const query = new URLSearchParams(Object.entries({ type, maker, size }).filter(([, v]) => v)).toString();
  history.replaceState(null, '', query ? `?${query}` : location.pathname);
}

try {
  const shop = await loadShop();
  document.title = $('name').textContent = shop.name;
  const href = discordHref(shop.contact);
  if (href) Object.assign($('contact'), { href, hidden: false });
  items = shop.items.sort((a, b) => !!a.sold - !!b.sold); // stable: newest first, sold last
  $('message').textContent = items.length ? '' : 'Nothing listed right now. Check back soon.';
  if (items.length) render();
} catch (error) {
  console.error(error);
  $('message').textContent = 'The listings did not load. Refresh the page to try again.';
}
