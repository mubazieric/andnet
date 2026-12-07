const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { updatedContent } = require('../lib/store');
const render = require('../lib/render');
const update = require('../data/dec6-content');

test('hero uses the supplied company introduction and short CCTV / Internet / Solar headings', () => {
  const c = updatedContent(null), html = render.home(c);
  assert.equal(c.hero.subheading, require('../data/seed').hero.subheading);
  assert.equal(c.hero.heading, 'ANDNET SOLUTIONS');
  assert.equal((html.match(/class="lede hero-intro"/g) || []).length, 4);
  for (const [id, title] of [['cctv', 'CCTV'], ['internet', 'Internet'], ['solar', 'Solar']]) {
    const slide = html.match(new RegExp(`data-slide="${id}"[\\s\\S]*?<div class="slide-image">`))[0];
    assert.ok(slide.includes(`<h2>${title}</h2>`));
    assert.ok(!slide.includes('class="eyebrow"'));
  }
  for (const phrase of ['Protecting People, Projects, and Property.', 'Work, Study &amp; Stream Without Buffering.', 'Say Goodbye to Blackouts.']) assert.ok(html.includes(phrase), phrase);
  assert.ok(html.includes('data-slider-interval="6"'));
});

test('Internet category renaming preserves its existing URLs and all 25 product records', () => {
  const c = updatedContent(null), html = render.products(c);
  assert.equal(c.productCategories.find((p) => p.id === 'wireless').name, 'Internet');
  assert.ok(html.includes('id="wireless"'));
  assert.ok(html.includes('data-cat="wireless"'));
  assert.ok(!html.includes('Wireless networking'));
  assert.ok(html.includes('Fast Internet That Never Lets You Down.'));
  assert.equal(c.products.length, 25);
});

test('six supplied CCTV icons accompany the six requested services; Internet and Solar have three each', () => {
  const c = updatedContent(null), html = render.home(c), hashes = new Set();
  assert.deepEqual(c.services.find((s) => s.id === 'cctv').items.map((i) => i.title), [
    'Site Assessment', 'Installation', 'Connectivity', 'Live Monitoring', 'Maintenance and Support', 'Reporting and Access',
  ]);
  for (const id of ['cctv', 'internet', 'solar']) {
    const service = c.services.find((s) => s.id === id);
    assert.equal(service.items.length, id === 'cctv' ? 6 : 3);
  }
  for (const item of c.services.find((s) => s.id === 'cctv').items) {
    const bytes = fs.readFileSync(path.join(__dirname, '../public', item.image));
    hashes.add(require('node:crypto').createHash('sha256').update(bytes).digest('hex'));
    assert.ok(html.includes(item.image));
    assert.ok(html.includes(`${item.image}?v=2`), 'green icon revision bypasses cached red artwork');
  }
  assert.equal(hashes.size, 6);
  assert.equal((html.match(/class="service-item-card"/g) || []).length, 12);
  assert.ok(html.includes('aria-label="Service categories"'));
});

test('solution guides replace the duplicate picture block and include CCTV viewing and four Internet choices', () => {
  const c = updatedContent(null), html = render.home(c);
  const solutions = html.match(/<section class="solution-details"[\s\S]*?(?=<section class="testimonials"|<section class="contact")/)[0];
  assert.ok(!solutions.includes('<img'));
  assert.ok(!html.includes('class="solution-diagram"'));
  for (const title of ['Desktop &amp; remote access', 'Mobile viewing', 'Monitor or TV Display', 'Broadband internet', 'Microwave', 'Fiber internet', 'Starlink']) assert.ok(solutions.includes(title), title);
  for (const image of ['cctv-remote-access', 'internet-connections', 'solar-system']) {
    assert.equal((html.match(new RegExp(`src="/images/${image}-diagram.webp"`, 'g')) || []).length, 1);
  }
  assert.ok(solutions.includes('subject to service availability'));
  assert.ok(solutions.includes('clear view of the sky'));
});

test('Wi-Fi/IP benefits are visible and searchable, with model and recording limitations', () => {
  const c = updatedContent(null), html = render.products(c);
  for (const id of ['range-wifi-cameras', 'range-ip-cameras']) {
    const product = c.products.find((p) => p.id === id);
    assert.equal(product.features.length, 4);
    assert.ok(product.featureNote);
    for (const feature of product.features) assert.ok(html.includes(render.e(feature)));
  }
  assert.ok(html.includes('uninterrupted recording cannot be guaranteed'));
  assert.ok(!html.includes('<li>No video loss</li>'));
  for (const q of ['Starlink', 'VMS', 'HDMI', '5G', 'reporting', 'two-way audio']) {
    assert.ok(!render.searchResults(c, q).includes('No matches.'), q);
  }
});

test('requested copy migrates once without resetting prices, photos, playback or later admin changes', () => {
  const old = updatedContent(null);
  delete old._dec6ServicesSolutionsUpdate;
  old.hero.subheading = 'Old intro';
  old.services.find((s) => s.id === 'cctv').items = [];
  old.products.find((p) => p.id === 'range-wifi-cameras').price = 'UGX 320,000';
  old.products.find((p) => p.id === 'range-ip-cameras').image = '/media/approved';
  old.slideshow.autoplay = false;
  const c = updatedContent(old);
  assert.equal(c.hero.subheading, require('../data/seed').hero.subheading);
  assert.equal(c.products.find((p) => p.id === 'range-wifi-cameras').price, 'UGX 320,000');
  assert.equal(c.products.find((p) => p.id === 'range-ip-cameras').image, '/media/approved');
  assert.equal(c.slideshow.autoplay, false);
  c.services.find((s) => s.id === 'cctv').items[0].description = 'New admin edit';
  c.solutions[1].items[3].description = 'New Starlink description';
  assert.deepEqual(updatedContent(c), c);
});

test('new service, solution and feature text is escaped before rendering', () => {
  const c = updatedContent(null);
  c.services[0].items[0].description = '<script>unsafe()</script>';
  c.solutions[0].items[0].title = '<img src=x onerror=alert(1)>';
  c.products[0].features = ['<script>unsafe()</script>'];
  for (const html of [render.home(c), render.products(c)]) {
    assert.ok(!html.includes('<script>unsafe()</script>'));
    assert.ok(html.includes('&lt;script&gt;unsafe()&lt;/script&gt;'));
  }
});
