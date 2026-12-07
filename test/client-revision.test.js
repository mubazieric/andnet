const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { seed, updatedContent } = require('../lib/store');
const render = require('../lib/render');
const ranges = require('../data/client-catalogue');

test('client catalogue replaces known records once and archives edits without losing custom products', () => {
  const old = structuredClone(seed);
  old.products[0].description = 'An admin edit to preserve';
  old.products.push({ id: 'custom-item', name: 'Custom', category: 'solar', description: 'Keep me' });
  const c = updatedContent(old);
  assert.equal(c.products.length, 26);
  assert.equal(c.products.filter((p) => p.clientPhoto).length, 25);
  assert.equal(c.archivedProducts[0].description, 'An admin edit to preserve');
  assert.ok(c.products.some((p) => p.id === 'custom-item'));
  assert.ok(!c.productCategories.some((p) => p.id === 'security'));
  c.products[0].description = 'A newer edit';
  c.brand.logo = '/media/custom';
  assert.deepEqual(updatedContent(c), c);
});

test('all 22 supplied photos exist across the 25 explicitly assigned product ranges', () => {
  const hashes = new Set(ranges.map((p) => {
    const bytes = fs.readFileSync(path.join(__dirname, '../public', p.image));
    return require('node:crypto').createHash('sha256').update(bytes).digest('hex');
  }));
  assert.equal(hashes.size, 22);
  assert.deepEqual([...new Set(ranges.map((p) => p.category))], ['cctv', 'wireless', 'solar']);
  const c = updatedContent(null);
  const html = render.products(c);
  for (const p of ranges) assert.ok(html.includes(p.image));
  assert.ok(!html.includes('Emergency communication systems'));
  assert.ok(html.includes('Explore CCTV, Internet and Solar products'));
});

test('hero moves copy with its image, duplicate checklists and marked sections are absent', () => {
  const c = updatedContent(null);
  const html = render.home(c);
  assert.equal((html.match(/class="slide-copy"/g) || []).length, 4);
  assert.equal((html.match(/<h1>/g) || []).length, 1);
  assert.ok(!html.includes('class="service-steps"'));
  assert.ok(!html.includes('class="intro-strip"'));
  assert.ok(!html.includes('class="promises"'));
  assert.ok(!html.includes('secondary-bar'));
  assert.ok(html.includes('Remote viewing and audio features depend on compatible equipment'));
  for (const q of ['HD CCTV', '4G', 'MiFi', 'portable power', 'solar accessories']) {
    assert.ok(!render.searchResults(c, q).includes('No matches.'), q);
  }
});
