// Reads and writes the shop through the GitHub API. Each change is one commit.

export const REPO = '0xx000000000/bst-site';
const BRANCH = 'main';
// Without this, GitHub writes the account's real email into the public history.
const AUTHOR = { name: '0xx000000000', email: '170966515+0xx000000000@users.noreply.github.com' };

async function api(token, path, { method = 'GET', body, raw } = {}) {
  const response = await fetch(`https://api.github.com/repos/${REPO}/${path}`, {
    method,
    cache: 'no-store',
    headers: { Authorization: `Bearer ${token}`, Accept: `application/vnd.github${raw ? '.raw' : ''}+json` },
    body: body && JSON.stringify(body),
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    throw Object.assign(new Error(detail.message || response.statusText), { status: response.status });
  }
  return response.json();
}

// Returns the current shop and the commit it was read from.
export async function read(token) {
  const head = (await api(token, `git/ref/heads/${BRANCH}`)).object.sha;
  return { head, shop: await api(token, `contents/items.json?ref=${head}`, { raw: true }) };
}

const photosIn = (shop) => new Set(shop.items.flatMap((item) => item.photos));

// Applies `edit` to the latest shop, adds `uploads` ([{ path, base64 }]) and deletes
// photos no item uses any more. Fails, changing nothing, if someone else commits meanwhile.
export async function publish(token, message, edit, uploads = []) {
  const { head, shop } = await read(token);
  const before = photosIn(shop);
  edit(shop);
  const after = photosIn(shop);

  const base = (await api(token, `git/commits/${head}`)).tree.sha;
  const existing = (await api(token, `git/trees/${base}?recursive=1`)).tree.map((entry) => entry.path);
  const file = { mode: '100644', type: 'blob' };
  const tree = existing
    .filter((path) => before.has(path) && !after.has(path))
    .map((path) => ({ ...file, path, sha: null }));
  for (const { path, base64 } of uploads) {
    const blob = await api(token, 'git/blobs', { method: 'POST', body: { content: base64, encoding: 'base64' } });
    tree.push({ ...file, path, sha: blob.sha });
  }
  tree.push({ ...file, path: 'items.json', content: JSON.stringify(shop, null, 2) + '\n' });

  const newTree = await api(token, 'git/trees', { method: 'POST', body: { base_tree: base, tree } });
  const commit = await api(token, 'git/commits', { method: 'POST', body: { message, tree: newTree.sha, parents: [head], author: AUTHOR, committer: AUTHOR } });
  await api(token, `git/refs/heads/${BRANCH}`, { method: 'PATCH', body: { sha: commit.sha, force: false } });
  return { head: commit.sha, shop };
}
