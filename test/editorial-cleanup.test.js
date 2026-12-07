const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { updatedContent } = require('../lib/store');
const render = require('../lib/render');

test('public pages have no photograph-provenance or editorial disclaimers, including metadata and alt text', () => {
  const c = updatedContent(null);
  for (const html of [render.home(c), render.products(c), render.gallery(c), render.searchResults(c, 'solar')]) {
    // Inspect text/attributes, not internal CSS class names or image filenames.
    assert.ok(!/client-supplied|supplied photo|supplied equipment|illustrative|not completed installation projects|guarantee of stock|product examples/i.test(html));
  }
  assert.ok(!render.products(c).includes('product-photo-note'));
});

test('saved boilerplate captions are removed once while genuine captions and later edits survive', () => {
  const old = updatedContent(null);
  delete old._editorialCopyCleanup;
  old.gallery[0].caption = 'Client-supplied product photograph. Confirm exact models and availability with Andnet.';
  old.gallery[1].caption = 'Our IP camera range';
  const before = structuredClone(old);
  const c = updatedContent(old);
  assert.equal(c.gallery[0].caption, '');
  assert.equal(c.gallery[1].caption, 'Our IP camera range');
  assert.deepEqual(c.products, before.products);
  assert.deepEqual(c.hero, before.hero);
  assert.deepEqual(c.contact, before.contact);
  c.gallery[0].caption = 'Updated camera range';
  assert.deepEqual(updatedContent(c), c);
});

test('admin instructions use straightforward business language without image-provenance disclaimers', () => {
  const admin = fs.readFileSync(path.join(__dirname, '../public/admin/admin.js'), 'utf8');
  assert.ok(!/client-supplied|supplied photo|supplied icons|supplied product|not installation-project photographs|fallback illustration/i.test(admin));
});
