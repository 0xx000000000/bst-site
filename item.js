import { contactHref, el, loadShop } from './shop.js';

const $ = (id) => document.getElementById(id);

try {
  const shop = await loadShop();
  $('name').textContent = shop.name;
  const id = new URLSearchParams(location.search).get('id');
  const item = shop.items.find((i) => i.id === id);
  if (item) {
    document.title = `${item.title}, ${item.size} | ${shop.name}`;
    show(item, contactHref(shop.contact, `${item.title}, ${item.size}`));
    $('message').textContent = '';
  } else {
    $('message').textContent = 'This item is no longer listed.';
  }
} catch (error) {
  console.error(error);
  $('message').textContent = 'The item did not load. Refresh the page to try again.';
}

function show(item, contact) {
  const measures = Object.entries(item.measurements);
  const info = el('div', { className: 'info' },
    el('p', { className: 'big-size', textContent: item.size }),
    el('h1', { textContent: item.title }),
    el('p', { className: 'price', textContent: item.sold ? 'Sold' : item.price }));
  if (item.description) info.append(el('p', { className: 'description', textContent: item.description }));
  if (measures.length) {
    info.append(el('table', {},
      el('caption', { textContent: 'Measurements, laid flat' }),
      el('tbody', {}, ...measures.map(([label, cm]) =>
        el('tr', {}, el('th', { scope: 'row', textContent: label }), el('td', { textContent: `${cm} cm` }))))));
  }
  if (contact && !item.sold) info.append(el('a', { className: 'button', href: contact, textContent: 'Contact to buy' }));

  $('item').append(
    el('div', { className: 'photos' }, ...item.photos.map((src, i) =>
      el('img', { src, alt: `${item.title}, photo ${i + 1} of ${item.photos.length}` }))),
    info);
  $('item').hidden = false;
}
