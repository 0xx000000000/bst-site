// Run with: node test.mjs
import assert from 'node:assert/strict';
import { publish } from './github.js';
import { compareSizes, contactHref, matches } from './shop.js';

assert.deepEqual(['W32', 'XL', 'EU 42', 'S', 'W30', 'M'].sort(compareSizes), ['S', 'M', 'XL', 'EU 42', 'W30', 'W32']);
assert.equal(matches({ type: 'Pants', size: 'M' }, 'Pants', ''), true);
assert.equal(matches({ type: 'Pants', size: 'M' }, 'Pants', 'L'), false);
assert.equal(contactHref('me@example.com', 'A & B'), 'mailto:me@example.com?subject=A%20%26%20B');
assert.equal(contactHref('javascript:alert(1)'), '');
assert.equal(contactHref('javascript:a@b.c'), '');

// Replacing a photo uploads the new one, deletes the old one, and never force-pushes.
const sent = {};
globalThis.fetch = async (url, { method, body }) => {
  const path = url.split('/bst-site/')[1];
  if (body) sent[`${method} ${path}`] = JSON.parse(body);
  const reply = {
    'git/ref/heads/main': { object: { sha: 'head' } },
    'contents/items.json?ref=head': { items: [{ id: '1', photos: ['photos/a.jpg', 'photos/gone.jpg'] }] },
    'git/commits/head': { tree: { sha: 'base' } },
    'git/trees/base?recursive=1': { tree: [{ path: 'photos/a.jpg' }, { path: 'index.html' }] },
  }[path] || { sha: 'new' };
  return { ok: true, json: async () => structuredClone(reply) };
};
await publish('token', 'Edit', (shop) => { shop.items[0].photos = ['photos/b.jpg']; }, [{ path: 'photos/b.jpg', base64: 'AA==' }]);
const { tree } = sent['POST git/trees'];
assert.deepEqual(tree.map((entry) => entry.path), ['photos/a.jpg', 'photos/b.jpg', 'items.json']);
assert.equal(tree[0].sha, null);
assert.deepEqual(sent['POST git/commits'].parents, ['head']);
assert.equal(sent['PATCH git/refs/heads/main'].force, false);

console.log('ok');
