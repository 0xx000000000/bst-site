import { REPO, publish, read } from './github.js';
import { CONDITIONS, SIZES, TYPES, discordHref, el } from './shop.js';

const $ = (id) => document.getElementById(id);
const form = $('item-form');
const fields = form.elements;
const KEY = 'bst-token';

let token = localStorage.getItem(KEY);
let shop, head;
let editing = null; // the item being edited, or null for a new one
let id; // set when the form opens, so publishing again after a lost reply cannot add a duplicate
let photos = []; // { path } once published, { path, base64, url } before
let dirty = false;
let busy = false;

// Photos come from the commit itself, so new ones show before the site has rebuilt.
const photoUrl = (photo) => photo.url || `https://raw.githubusercontent.com/${REPO}/${head}/${photo.path}`;

function say(text, isError = false) {
  $('status').textContent = text;
  $('status').classList.toggle('error', isError);
}

function explain(error) {
  if (error.status === 401) return 'GitHub rejected the token. It is wrong or has expired. Sign in again with a new one.';
  if (error.status === 403 || error.status === 404) return `The token cannot do this. It needs "Contents: Read and write" on ${REPO}. (${error.message})`;
  if (error.status === 409 || error.status === 422) return `Nothing was changed: the shop was updated elsewhere at the same time. Try again. (${error.message})`;
  if (error instanceof TypeError) return 'GitHub could not be reached. Check your connection and try again.';
  return error.message;
}

// Runs one task at a time with the buttons locked. Returns whether it worked.
async function run(text, task, done) {
  if (busy) return false;
  busy = true;
  const buttons = [...document.querySelectorAll('button, #files')];
  buttons.forEach((b) => { b.disabled = true; });
  say(text);
  try {
    await task();
    say(done);
    return true;
  } catch (error) {
    console.error(error);
    say(explain(error), true);
    return false;
  } finally {
    busy = false;
    buttons.forEach((b) => { b.disabled = false; });
    $('status').scrollIntoView({ block: 'nearest' });
  }
}

const save = (text, message, edit, uploads) => run(text, async () => {
  ({ shop, head } = await publish(token, message, edit, uploads));
}, 'Saved. The site updates in a minute or two.');

function view(name) {
  $('login').hidden = name !== 'login';
  $('desk').hidden = name !== 'desk';
  form.hidden = name !== 'form';
  $('sign-out').hidden = name === 'login';
}

function showDesk() {
  $('settings').elements.name.value = shop.name;
  $('settings').elements.contact.value = shop.contact;
  $('list').replaceChildren(...shop.items.map(row));
  if (!shop.items.length) $('list').append('No items yet.');
  view('desk');
}

function row(item) {
  const action = (textContent, onclick) => el('button', { type: 'button', className: 'plain', textContent, onclick });
  const change = async (text, message, edit) => { if (await save(text, message, edit)) showDesk(); };
  return el('li', {},
    el('img', { src: photoUrl({ path: item.photos[0] }), alt: '', loading: 'lazy' }),
    el('div', {},
      el('strong', { textContent: item.title }),
      el('p', { textContent: `${item.type}, ${item.size}, ${item.condition}${item.sold ? ' (sold)' : ''}` }),
      el('div', { className: 'actions' },
        action('Edit', () => openForm(item)),
        action(item.sold ? 'Mark as available' : 'Mark as sold', () => change('Saving…',
          `${item.sold ? 'Relist' : 'Sold'}: ${item.title}`,
          (latest) => { const found = latest.items.find((i) => i.id === item.id); if (found) found.sold = !item.sold; })),
        action('Delete', () => {
          if (!confirm(`Delete "${item.title}" and its photos?`)) return;
          change('Deleting…', `Delete: ${item.title}`,
            (latest) => { latest.items = latest.items.filter((i) => i.id !== item.id); });
        }))));
}

function openForm(item) {
  editing = item;
  id = item?.id || crypto.randomUUID().slice(0, 8);
  form.reset();
  photos = item ? item.photos.map((path) => ({ path })) : [];
  $('form-title').textContent = item ? 'Edit item' : 'New item';
  for (const name of ['title', 'type', 'size', 'condition', 'maker', 'batch', 'description']) if (item) fields[name].value = item[name];
  $('maker-list').replaceChildren(...[...new Set(shop.items.map((i) => i.maker))].map((value) => el('option', { value })));
  showMeasures(item?.measurements);
  showPhotos();
  dirty = false;
  say('');
  view('form');
  scrollTo(0, 0);
}

const readMeasures = () => Object.fromEntries(
  [...$('measures').querySelectorAll('input')].filter((i) => i.value).map((i) => [i.dataset.label, Number(i.value)]));

function showMeasures(values = {}) {
  $('measures').replaceChildren(...TYPES[fields.type.value].map((label) => {
    const input = el('input', { type: 'number', min: 0, max: 300, step: 0.5, inputMode: 'decimal', value: values[label] ?? '' });
    input.dataset.label = label;
    return el('label', {}, label, input);
  }));
}

function showPhotos() {
  $('previews').replaceChildren(...photos.map((photo, i) => {
    const button = (textContent, onclick) => el('button', { type: 'button', className: 'plain', textContent, onclick });
    const update = (next) => () => { photos = next; dirty = true; showPhotos(); };
    const others = photos.filter((p) => p !== photo);
    return el('div', {},
      el('img', { src: photoUrl(photo), alt: `Photo ${i + 1}` }),
      el('div', { className: 'actions' },
        i ? button('Make cover', update([photo, ...others])) : 'Cover',
        button('Remove', update(others))));
  }));
}

// Redrawing on a canvas shrinks the photo and strips its metadata, including GPS position.
async function prepare(file) {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error(`"${file.name}" cannot be read as a photo. Convert it to JPEG and add it again.`);
  });
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = el('canvas', { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff'; // JPEG has no transparency
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/jpeg', 0.82); });
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = Object.assign(new FileReader(), { onload: () => resolve(reader.result), onerror: () => reject(reader.error) });
    reader.readAsDataURL(blob);
  });
  return { path: `photos/${crypto.randomUUID()}.jpg`, base64: dataUrl.split(',')[1], url: URL.createObjectURL(blob) };
}

$('files').onchange = async () => {
  const files = [...$('files').files];
  $('files').value = '';
  await run('Preparing photos…', async () => {
    for (const file of files) {
      photos.push(await prepare(file));
      dirty = true;
    }
  }, '');
  showPhotos();
};

fields.condition.append(...CONDITIONS.map((name) => el('option', { textContent: name })));
fields.type.append(...Object.keys(TYPES).map((name) => el('option', { textContent: name })));
$('size-list').append(...SIZES.map((value) => el('option', { value })));
fields.type.onchange = () => showMeasures(readMeasures());
form.oninput = () => { dirty = true; };

form.onsubmit = async (event) => {
  event.preventDefault();
  if (!photos.length) return say('Add at least one photo.', true);
  const text = (name) => fields[name].value.trim();
  const item = {
    id,
    title: text('title'),
    type: text('type'),
    size: text('size').toUpperCase().replace(/\s+/g, ' '),
    condition: text('condition'),
    maker: text('maker'),
    batch: text('batch'),
    description: text('description'),
    measurements: readMeasures(),
    photos: photos.map((photo) => photo.path),
    sold: editing?.sold || false,
  };
  if (!item.title || !item.size) return say('Title and size cannot be blank.', true);
  const saved = await save('Publishing…', `${editing ? 'Edit' : 'Add'}: ${item.title}`, (latest) => {
    const index = latest.items.findIndex((i) => i.id === item.id);
    if (index < 0) latest.items.unshift(item);
    else latest.items[index] = item;
  }, photos.filter((photo) => photo.base64));
  if (!saved) return;
  dirty = false;
  showDesk();
};

$('settings').onsubmit = async (event) => {
  event.preventDefault();
  const name = $('settings').elements.name.value.trim();
  const contact = $('settings').elements.contact.value.trim();
  if (!name) return say('The shop name cannot be blank.', true);
  if (contact && !discordHref(contact)) return say('The Discord link must start with https://discord.gg/ or https://discord.com/', true);
  if (await save('Saving…', 'Update shop settings', (latest) => Object.assign(latest, { name, contact }))) showDesk();
};

async function open() {
  if (await run('Loading…', async () => { ({ shop, head } = await read(token)); }, '')) {
    localStorage.setItem(KEY, token);
    showDesk();
    if (!shop.contact) say('Buyers cannot reach you yet. Add your Discord link in Shop settings below.');
  } else {
    view('login');
  }
}

$('login').onsubmit = (event) => {
  event.preventDefault();
  token = $('login').elements.token.value.trim();
  $('login').reset();
  open();
};
$('sign-out').onclick = () => {
  if (dirty && !confirm('Discard your changes?')) return;
  dirty = false;
  localStorage.removeItem(KEY);
  location.reload();
};
$('new').onclick = () => openForm(null);
$('cancel').onclick = () => {
  if (dirty && !confirm('Discard your changes?')) return;
  dirty = false;
  say('');
  showDesk();
};
addEventListener('beforeunload', (event) => { if (dirty || busy) event.preventDefault(); });

if (token) open();
else view('login');
