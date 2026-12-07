const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { updatedContent } = require('../lib/store');
const render = require('../lib/render');

test('December 7 intro and first-slide logo update once without changing the header logo or later edits', () => {
  const old = updatedContent(null);
  delete old._dec7AdditionsUpdate;
  old.hero.subheading = 'Custom intro in Uganda. Keep my other copy.';
  old.brand.logo = '/media/custom';
  old.slideshow.interval = '10';
  const c = updatedContent(old);
  assert.equal(c.hero.subheading, 'Custom intro in Uganda, that delivers products, services and solutions countrywide. Keep my other copy.');
  assert.equal(c.brand.logo, '/media/custom');
  assert.equal(c.slideshow.interval, '10');
  assert.equal(c.slideshow.logoImage, '/images/navigation/hero-logo.png');
  c.hero.subheading = 'Later intro edit';
  c.slideshow.logoImage = '/media/newlogo';
  c.gallery = [];
  assert.deepEqual(updatedContent(c), c);
});

test('supplied navigation images and circular hero logo appear without replacing the header branding', () => {
  const c = updatedContent(null), html = render.home(c);
  for (const asset of Object.values(c.navigationImages).concat(c.slideshow.logoImage)) {
    assert.ok(fs.existsSync(path.join(__dirname, '../public', asset)));
    assert.ok(html.includes(asset));
  }
  assert.equal((html.match(/class="offering-client-icon"/g) || []).length, 3);
  assert.ok(html.includes('class="hero-circle-logo"'));
  assert.ok(html.includes('class="logo-img"'));
});

test('Gallery is linked, grouped and honest about its supplied product pictures', () => {
  const c = updatedContent(null), html = render.gallery(c);
  assert.equal(c.gallery.length, 22);
  assert.equal((html.match(/class="gallery-card"/g) || []).length, 22);
  for (const id of ['cctv', 'wireless', 'solar']) assert.ok(html.includes(`id="gallery-${id}"`));
  assert.ok(!html.includes('not completed installation projects'));
  assert.ok(c.gallery.every((item) => item.caption === ''));
  assert.ok(html.includes('href="/images/products/client-hd-cameras.jpg"'));
  assert.ok(render.home(c).includes('href="/images/cctv-remote-access-diagram.jpg"'));
  assert.ok(render.home(c).includes('href="/gallery"'));
  assert.ok(render.products(c).includes('href="/gallery"'));
  c.gallery[0].title = '<script>unsafe()</script>';
  c.gallery[0].caption = '<b>caption</b>';
  c.gallery[1].image = 'javascript:alert(1)';
  const escaped = render.gallery(c);
  assert.ok(escaped.includes('&lt;script&gt;unsafe()&lt;/script&gt;'));
  assert.ok(!escaped.includes('javascript:'));
  c.gallery = [];
  assert.ok(render.gallery(c).includes('More photographs will be added soon.'));
});

test('every bundled WebP has a JPEG fallback, loaded before body images', () => {
  const root = path.join(__dirname, '../public/images');
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (p.endsWith('.webp')) {
        const fallback = p.replace(/\.webp$/, '.jpg');
        assert.ok(fs.existsSync(fallback), p);
        assert.equal(fs.readFileSync(fallback).subarray(0, 2).toString('hex'), 'ffd8');
      }
    }
  }
  walk(root);
  const html = render.home(updatedContent(null));
  assert.ok(html.indexOf('/js/image-fallback.js') < html.indexOf('<body'));
});

test('image fallback retries local WebP once, preserves queries and never retries external/other images', () => {
  let listener;
  const context = {
    window: { location: { host: 'andnet.it.com' } },
    document: {
      addEventListener: (name, fn, capture) => { assert.equal(name, 'error'); assert.equal(capture, true); listener = fn; },
      createElement: () => ({ set href(value) { this.url = new URL(value, 'https://andnet.it.com'); }, get href() { return this.url.href; }, get host() { return this.url.host; }, get pathname() { return this.url.pathname; } }),
    },
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../public/js/image-fallback.js'), 'utf8'), context);
  const image = (src) => ({ tagName: 'IMG', src, attrs: {}, getAttribute(k) { return this.attrs[k]; }, setAttribute(k, v) { this.attrs[k] = v; } });
  const local = image('https://andnet.it.com/images/service-icons/site-assessment.webp?v=2');
  listener({ target: local });
  assert.equal(local.src, 'https://andnet.it.com/images/service-icons/site-assessment.jpg?v=2');
  listener({ target: local });
  assert.equal(local.src, 'https://andnet.it.com/images/service-icons/site-assessment.jpg?v=2');
  for (const url of ['https://other.example/images/pic.webp', 'https://andnet.it.com/images/pic.png', 'https://andnet.it.com/media/abc']) {
    const other = image(url);
    listener({ target: other });
    assert.equal(other.src, url);
  }
});
