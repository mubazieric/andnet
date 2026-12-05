const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { seed, updatedContent } = require('../lib/store');
const render = require('../lib/render');

test('existing saved content gains editable slideshow defaults', () => {
  const old = structuredClone(seed);
  delete old.slideshow;
  const migrated = updatedContent(old);
  assert.equal(migrated.slideshow.interval, '6');
  assert.equal(migrated.slideshow.autoplay, true);
  assert.equal(migrated.slideshow.solarImage, '/images/solar-system-diagram.webp');
});

test('saved slideshow settings change public images, captions and rotation without changing order', () => {
  const c = structuredClone(seed);
  c.slideshow.autoplay = false;
  c.slideshow.interval = '10';
  c.slideshow.cctvImage = '/images/products/tapo-c460.webp';
  c.slideshow.cctvCaption = 'Our custom CCTV image';
  let html = render.home(c);
  assert.ok(html.includes('data-slider-autoplay="false" data-slider-interval="10"'));
  assert.ok(html.includes('Our custom CCTV image'));
  assert.deepEqual([...html.matchAll(/data-slide="([^"]+)"/g)].map((m) => m[1]), ['logo', 'cctv', 'internet', 'solar']);
  c.slideshow.cctvImage = 'javascript:alert(1)';
  c.slideshow.cctvCaption = '<script>bad</script>';
  c.slideshow.interval = '-100';
  html = render.home(c);
  assert.ok(html.includes('/images/cctv-remote-access-diagram.webp'));
  assert.ok(!html.includes('javascript:'));
  assert.ok(html.includes('&lt;script&gt;bad&lt;/script&gt;'));
  assert.ok(html.includes('data-slider-interval="3"'));
});

test('product availability and reference-model links use saved settings', () => {
  const c = structuredClone(seed);
  c.products[0].availability = 'out-of-stock';
  assert.ok(render.products(c).includes('currently unavailable'));
  c.products[0].availability = 'in-stock';
  assert.ok(render.products(c).includes('availability confirmed by Andnet'));
});

test('admin has separate overview, slideshow, stock and search controls without obsolete hints', () => {
  const js = fs.readFileSync(path.join(__dirname, '../public/admin/admin.js'), 'utf8');
  for (const phrase of ["id: 'offerings'", "id: 'search'", 'slideshow.autoplay', 'slideshow.interval', "key: 'reference'", "key: 'availability'", "key: 'source'", 'Filter products by category']) assert.ok(js.includes(phrase), phrase);
  assert.ok(!js.includes('hero.nodes'));
  assert.ok(!js.includes('The first number appears in the top menu'));
  assert.ok(!js.includes('Show newsletter sign-up in the footer'));
});
