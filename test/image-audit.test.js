const test = require('node:test');
const assert = require('node:assert/strict');
const { updatedContent } = require('../lib/store');
const render = require('../lib/render');

const quoted = {
  'range-dvr-systems': '/images/products/client-hd-cameras.webp',
  'range-nvr-systems': '/images/products/client-ip-cameras.webp',
  'range-solar-cameras': '/images/products/client-4g-cameras.webp',
};

test('quoted WhatsApp requests assign the same HD, IP and 4G photos to DVR, NVR and solar cameras', () => {
  const c = updatedContent(null);
  for (const [id, image] of Object.entries(quoted)) {
    assert.equal(c.products.find((p) => p.id === id).image, image);
    assert.equal(c.products.filter((p) => p.id === id).length, 1);
  }
  assert.equal(c.products.length, 25);
});

test('old CCTV wall and category images are gone from all homepage placements', () => {
  const c = updatedContent(null);
  const html = render.home(c);
  assert.ok(!html.includes('/images/security.webp'));
  assert.ok(!html.includes('/images/camera.webp'));
  const service = html.match(/<section class="service[^>]* id="cctv"[^>]*>[\s\S]*?<\/section>/)[0];
  assert.ok(service.includes('class="supplied-service-icon"'));
  assert.equal((service.match(/class="supplied-service-icon"/g) || []).length, 6);
  assert.ok(html.includes('/images/products/client-hd-cameras.webp'));
  const slide = html.slice(html.indexOf('data-slide="cctv"'), html.indexOf('data-slide="internet"'));
  assert.ok(slide.includes('class="slide-backdrop" src="/images/products/client-hd-cameras.webp"'));
  assert.ok(slide.includes('/images/cctv-remote-access-diagram.webp'));
  assert.ok(html.includes('data-slider-interval="6"'));
});

test('image audit migration repairs old saved content once while keeping other admin edits', () => {
  const old = updatedContent(null);
  delete old._clientImageAuditUpdate;
  old.products = old.products.filter((p) => !quoted[p.id]);
  old.products[0].description = 'My custom description';
  old.products[0].price = 'UGX 120,000';
  old.services.find((s) => s.id === 'cctv').image = '/images/security.webp';
  const c = updatedContent(old);
  assert.equal(c.products.length, 25);
  assert.equal(c.products[0].description, 'My custom description');
  assert.equal(c.products[0].price, 'UGX 120,000');
  assert.equal(c.services.find((s) => s.id === 'cctv').image, '/images/products/client-hd-cameras.webp');
  c.products.find((p) => p.id === 'range-dvr-systems').image = '/media/customphoto';
  c.services.find((s) => s.id === 'cctv').image = '/media/customservice';
  assert.deepEqual(updatedContent(c), c);
});

test('custom uploaded service photos and already-created range records are not overwritten', () => {
  const old = updatedContent(null);
  delete old._clientImageAuditUpdate;
  old.services.find((s) => s.id === 'cctv').image = '/media/customservice';
  old.products.find((p) => p.id === 'range-dvr-systems').description = 'Admin DVR description';
  const c = updatedContent(old);
  assert.equal(c.services.find((s) => s.id === 'cctv').image, '/media/customservice');
  assert.equal(c.products.find((p) => p.id === 'range-dvr-systems').description, 'Admin DVR description');
  assert.equal(c.products.filter((p) => p.id === 'range-dvr-systems').length, 1);
});

test('DVR, NVR and solar cameras have direct searchable catalogue results', () => {
  const c = updatedContent(null);
  for (const [query, id] of [['DVR systems', 'range-dvr-systems'], ['NVR systems', 'range-nvr-systems'], ['Solar CCTV cameras', 'range-solar-cameras']]) {
    const html = render.searchResults(c, query);
    assert.ok(html.includes(`/products#product-${id}`), query);
  }
});
