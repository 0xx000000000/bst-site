import { discordHref, el, loadShop } from './shop.js';

const $ = (id) => document.getElementById(id);

try {
  const shop = await loadShop();
  $('name').textContent = shop.name;
  const id = new URLSearchParams(location.search).get('id');
  const item = shop.items.find((i) => i.id === id);
  if (item) {
    document.title = `${item.title}, ${item.size} | ${shop.name}`;
    show(item, discordHref(shop.contact));
    $('message').textContent = '';
  } else {
    $('message').textContent = 'This item is no longer listed.';
  }
} catch (error) {
  console.error(error);
  $('message').textContent = 'The item did not load. Refresh the page to try again.';
}

function facts(caption, rows) {
  return el('table', {},
    el('caption', { textContent: caption }),
    el('tbody', {}, ...rows.map(([label, value]) =>
      el('tr', {}, el('th', { scope: 'row', textContent: label }), el('td', { textContent: value })))));
}

// Full-screen viewer: swipe, arrow keys or buttons. Returns a function that opens it at one photo.
function viewer(item) {
  const strip = el('div', { className: 'strip' }, ...item.photos.map((src, i) =>
    el('img', { src, loading: 'lazy', alt: `${item.title}, photo ${i + 1} of ${item.photos.length}` })));
  const current = () => Math.round(strip.scrollLeft / strip.clientWidth);
  const go = (i) => strip.scrollTo({ left: i * strip.clientWidth });
  const count = el('span', {});
  const button = (textContent, onclick) => el('button', { type: 'button', textContent, onclick });
  const previous = button('Previous', () => go(current() - 1));
  const next = button('Next', () => go(current() + 1));
  const update = () => {
    count.textContent = `${current() + 1} of ${item.photos.length}`;
    previous.disabled = current() === 0;
    next.disabled = current() === item.photos.length - 1;
  };
  const dialog = el('dialog', { className: 'viewer' }, strip,
    el('div', { className: 'controls' }, previous, count, next, button('Close', () => dialog.close())));
  dialog.setAttribute('aria-label', 'Photos');
  strip.onscroll = update;
  dialog.onkeydown = (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    go(current() + step);
  };
  document.body.append(dialog);
  return (i) => { dialog.showModal(); go(i); update(); };
}

function show(item, contact) {
  const measures = Object.entries(item.measurements).map(([label, cm]) => [label, `${cm} cm`]);
  const open = viewer(item);
  const details = el('div', { className: 'details' },
    facts('Details', [['Condition', item.condition], ['Batch', item.batch]].filter(([, value]) => value)));
  if (measures.length) details.append(facts('Measurements, laid flat', measures));
  if (item.description) details.append(el('p', { className: 'description', textContent: item.description }));

  const info = el('div', { className: 'info' },
    el('p', { className: 'maker', textContent: item.maker }),
    el('h1', { textContent: item.title }),
    el('p', { className: 'state', textContent: item.sold ? 'Sold' : 'Price to discuss on Discord' }),
    el('p', { className: 'size-box' }, 'Size ', el('b', { textContent: item.size })));
  if (contact && !item.sold) info.append(el('a', { className: 'button', href: contact, textContent: 'Message me on Discord' }));
  info.append(details);

  $('item').append(
    el('div', { className: 'photos' }, ...item.photos.map((src, i) =>
      el('button', { type: 'button', onclick: () => open(i) },
        el('img', { src, alt: `Enlarge photo ${i + 1} of ${item.photos.length}` })))),
    info);
  $('item').hidden = false;
}
