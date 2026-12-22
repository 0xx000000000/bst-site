import { TYPES, compareSizes, discordHref, el, loadShop, matches } from './shop.js';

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
  return el('li', { className: item.sold ? 'sold' : '' },
    el('a', { href: `item.html?id=${encodeURIComponent(item.id)}` },
      el('img', { loading: 'lazy', src: item.photos[0], alt: '' }),
      el('span', { className: 'maker', textContent: item.maker }),
      el('span', { className: 'title', textContent: item.title }),
      el('span', {}, el('b', { textContent: item.size }), ` ${item.condition}`),
      el('span', { className: 'badge', textContent: item.sold ? 'Sold' : '' })));
}

function render() {
  const types = Object.keys(TYPES).filter((t) => items.some((i) => i.type === t));
  if (!types.includes(type)) type = '';
  const makers = [...new Set(items.filter((i) => matches(i, type)).map((i) => i.maker))].filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'en'));
  if (!makers.includes(maker)) maker = '';
  const sizes = [...new Set(items.filter((i) => matches(i, type, maker)).map((i) => i.size))].sort(compareSizes);
  if (!sizes.includes(size)) size = '';

  choices($('sizes'), 'All sizes', sizes, size, (value) => { size = value; });
  choices($('types'), 'All types', types, type, (value) => { type = value; });
  $('makers').hidden = !makers.length;
  choices($('makers'), 'All makers', makers, maker, (value) => { maker = value; });
  const found = items.filter((i) => matches(i, type, maker, size));
  $('grid').replaceChildren(...found.map(card));
  $('heading').textContent = type || 'All clothes';
  $('message').textContent = found.length === 1 ? '1 item' : `${found.length} items`;

  const query = new URLSearchParams(Object.entries({ type, maker, size }).filter(([, v]) => v)).toString();
  history.replaceState(null, '', query ? `?${query}` : location.pathname);
}

try {
  const shop = await loadShop();
  document.title = $('name').textContent = shop.name;
  const href = discordHref(shop.contact);
  if (href) Object.assign($('contact'), { href, hidden: false });
  items = shop.items.sort((a, b) => !!a.sold - !!b.sold); // stable: newest first, sold last
  if (items.length) {
    render();
    // On phones the rows scroll sideways: bring filters set by the link into view.
    for (const button of document.querySelectorAll('[aria-pressed=true]')) button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  } else {
    $('message').textContent = 'Nothing listed right now. Check back soon.';
  }
} catch (error) {
  console.error(error);
  $('message').textContent = 'The listings did not load. Refresh the page to try again.';
}
