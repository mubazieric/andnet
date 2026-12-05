const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { seed, updatedContent } = require('../lib/store');
const { models } = require('../data/offerings');
const render = require('../lib/render');

test('visible horizontal navigation keeps CCTV, Internet and Solar first, with search and secondary links available', () => {
  const html = render.home(seed);
  const nav = html.match(/<nav class="offering-nav"[\s\S]*?<\/nav>/)[0];
  assert.deepEqual([...nav.matchAll(/data-offering-link="([^"]+)"/g)].map((m) => m[1]), ['cctv', 'internet', 'solar']);
  for (const text of ['Products', 'Services', 'Solutions', 'Online marketing', 'Contact us']) assert.ok(html.includes(`>${text}</a>`));
  assert.ok(html.includes('action="/search"'));
  assert.ok(html.includes('--signal:#008746'));
  assert.ok(html.includes('brand-lockup'));
  assert.ok(html.includes('id="services"'));
  assert.ok(html.includes('id="solutions"'));
  assert.equal((html.match(/class="solution-picture"/g) || []).length, 3);
  assert.ok(!html.includes('class="pillar-list"'));
});

test('site search matches all three pillars, reference models, spelling variants and empty states safely', () => {
  for (const q of ['solar batteries', 'CCTV', 'fiber', 'fibre', 'Wi-Fi', 'Archer BE230', 'remote monitoring', 'battery replacement']) {
    const html = render.searchResults(seed, q);
    assert.ok(!html.includes('No matches.'), q);
    assert.ok(html.includes('result'));
  }
  assert.ok(render.searchResults(seed, 'zxqv-no-match').includes('No matches.'));
  assert.ok(render.searchResults(seed, '').includes('Use the search bar above'));
  const attack = '<script>alert("x")</script>';
  const escaped = render.searchResults(seed, attack);
  assert.ok(!escaped.includes(attack));
  assert.ok(escaped.includes('&lt;script&gt;'));
  assert.ok(render.searchResults(seed, '$&').includes('name="q" value="$&amp;"'));
  assert.ok(render.searchResults(seed, '$`').includes('name="q" value="$`"'));
  assert.ok(!render.searchResults(seed, ['bad']).includes('Results for'));
});

test('all genuine manufacturer model images exist, are distinct and do not imply confirmed stock', () => {
  const paths = new Set();
  const hashes = new Set();
  for (const p of models) {
    const bytes = fs.readFileSync(path.join(__dirname, '../public', p.image));
    paths.add(p.image);
    hashes.add(require('node:crypto').createHash('sha256').update(bytes).digest('hex'));
    assert.ok(p.source.startsWith('https://'));
  }
  assert.equal(paths.size, models.length);
  assert.equal(hashes.size, models.length);
  assert.ok(render.products(seed).includes('stock &amp; pricing on request'));
});

test('one-time CIS migration retains admin edits, adds solar and models once, and preserves future colour edits', () => {
  const saved = structuredClone(seed);
  saved._solarBrandUpdate = true;
  saved._clientRevisionUpdate = true; // Exercise the earlier migration independently.
  saved.products = saved.products.filter((p) => !p.reference);
  saved.products[0].description = 'My custom catalogue copy';
  saved.productCategories = saved.productCategories.filter((p) => p.id !== 'solar');
  saved.brand.colors.signal = '#EF694C';
  const migrated = updatedContent(saved);
  assert.equal(migrated.products.filter((p) => p.reference).length, models.length);
  assert.equal(migrated.products[0].description, 'My custom catalogue copy');
  assert.equal(migrated.brand.colors.signal, '#008746');
  assert.equal(migrated.productCategories.filter((p) => p.id === 'solar').length, 1);
  migrated.brand.colors.signal = '#123456';
  const next = updatedContent(migrated);
  assert.equal(next.brand.colors.signal, '#123456');
  assert.equal(next.products.length, migrated.products.length);
});
