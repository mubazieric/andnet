const test = require('node:test');
const assert = require('node:assert/strict');
const render = require('../lib/render');
const { updatedContent } = require('../lib/store');

test('all catalogue cards use image-overlay offer tiles with a labelled round enquiry arrow', () => {
  const c = updatedContent(null);
  const html = render.products(c);
  for (const name of ['product product-offer', 'product-heading', 'product-offer-details', 'product-arrow', 'product-price']) {
    assert.equal(html.split(`class="${name}"`).length - 1, c.products.length, name);
  }
  assert.ok(html.includes('/css/offers.css?v=18'));
  for (const p of c.products) {
    assert.ok(html.includes(`id="product-${p.id}"`));
    assert.ok(html.includes(p.image));
    assert.ok(html.includes(`href="/?product=${encodeURIComponent(p.name)}#contact"`));
    assert.ok(html.includes(`Send an enquiry about ${render.e(p.name)}`));
  }
  assert.ok(!html.includes('Starting from'));
  assert.equal((html.match(/class="price">Price on request/g) || []).length, c.products.length);
});

test('featured homepage products share the same offer-tile layout and retain enquiry links', () => {
  const html = render.home(updatedContent(null));
  assert.equal((html.match(/class="product product-offer"/g) || []).length, 3);
  assert.equal((html.match(/class="product-arrow"/g) || []).length, 3);
  assert.ok(html.includes('Ask about HD CCTV cameras on WhatsApp'));
});

test('saved prices, availability and manufacturer links still render safely in overlay cards', () => {
  const c = updatedContent(null);
  const p = c.products[0];
  p.name = '<Special & "safe">';
  p.description = '<script>bad</script>';
  p.price = 'UGX 250,000 <quoted>';
  p.availability = 'out-of-stock';
  p.reference = true;
  p.source = 'https://example.com/model';
  let html = render.products(c);
  assert.ok(html.includes('UGX 250,000 &lt;quoted&gt;'));
  assert.ok(html.includes('&lt;script&gt;bad&lt;/script&gt;'));
  assert.ok(!html.includes('<script>bad</script>'));
  assert.ok(html.includes('currently unavailable'));
  assert.ok(html.includes('href="https://example.com/model"'));
  assert.ok(html.includes('Send an enquiry about &lt;Special &amp; &quot;safe&quot;&gt;'));
  p.source = 'javascript:alert(1)';
  html = render.products(c);
  assert.ok(!html.includes('javascript:alert'));
});

test('offer tiles retain the product class, category and searchable data used by existing filters', () => {
  const c = updatedContent(null);
  const html = render.products(c);
  for (const category of ['cctv', 'wireless', 'solar']) {
    assert.ok(html.includes(`data-cat="${category}"`));
  }
  assert.equal((html.match(/data-name="/g) || []).length, c.products.length);
  assert.ok(html.includes('class="product product-offer"'));
  assert.ok(html.includes('data-filters'));
});
