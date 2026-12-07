const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { updatedContent } = require('../lib/store');

const source = fs.readFileSync(path.join(__dirname, '../public/admin/admin.js'), 'utf8');
const dashboard = source.slice(source.indexOf('  async function viewDashboard('), source.indexOf('  function viewSearch('));
async function build(draft) {
  const nodes = [];
  const root = { append: (...children) => nodes.push(...children) };
  const context = {
    draft,
    api: async () => ({ unread: 2, products: 999, subscribers: 4, uploads: 5, storage: 'fixture' }),
    imageUrl: vm.runInNewContext(source.match(/const imageUrl = ([^\n]+);/)[1]),
    h: (tag, attrs, ...children) => ({ tag, attrs: attrs || {}, children: children.flat().filter((c) => c != null) }),
    ico: (name) => ({ tag: 'icon', attrs: { name }, children: [] }),
    go: () => {},
  };
  await vm.runInNewContext(`${dashboard}; viewDashboard`, context)(root);
  function flatten(node) { return node == null ? [] : typeof node === 'object' ? [node, ...(node.children || []).flatMap(flatten)] : [node]; }
  return nodes.flatMap(flatten);
}
const text = (node) => typeof node === 'object' ? (node.children || []).map(text).join(' ') : String(node);

test('overview shows current draft counts, supplied artwork, accurate editors and previews', async () => {
  const c = updatedContent(null), nodes = await build(c);
  const stats = nodes.filter((node) => node.attrs?.class === 'stat').map(text);
  for (const label of ['25 Products', '22 Gallery pictures', '12 Service cards', '10 Solution guides', '2 New messages']) assert.ok(stats.includes(label), label);
  const pillars = nodes.filter((node) => node.attrs?.class === 'dashboard-pillar');
  assert.equal(pillars.length, 3);
  assert.ok(text(pillars[0]).includes('9 catalogue products'));
  assert.ok(text(pillars[0]).includes('6 services · 3 solutions'));
  assert.ok(text(pillars[1]).includes('3 services · 4 solutions'));
  for (const image of Object.values(c.navigationImages).concat(c.slideshow.logoImage)) assert.ok(nodes.some((n) => n.attrs?.src === image), image);
  for (const id of ['gallery', 'hero', 'products', 'services', 'solutions', 'brand']) assert.ok(nodes.some((n) => n.attrs?.href === '#' + id));
  for (const href of ['/', '/gallery', '/products']) assert.ok(nodes.some((n) => n.attrs?.href === href && n.attrs.target === '_blank' && n.attrs.rel === 'noopener'));
  assert.ok(nodes.some((n) => typeof n === 'string' && n.includes('archived for reference only')));
});

test('dashboard updates from edited content, excludes invalid gallery images and does not modify the draft', async () => {
  const c = updatedContent(null);
  c.products.pop();
  c.gallery = [{ category: 'cctv', image: '/media/abc' }, { category: 'solar', image: 'javascript:alert(1)' }];
  c.navigationImages.internet = 'javascript:alert(1)';
  c.services.find((s) => s.id === 'solar').items = [];
  c.solutions.find((s) => s.id === 'internet').items.pop();
  const before = JSON.stringify(c), nodes = await build(c);
  const stats = nodes.filter((node) => node.attrs?.class === 'stat').map(text);
  for (const label of ['24 Products', '1 Gallery pictures', '9 Service cards', '9 Solution guides']) assert.ok(stats.includes(label), label);
  assert.ok(!nodes.some((n) => n.attrs?.src?.startsWith('javascript:')));
  assert.equal(JSON.stringify(c), before);
});
