const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { updatedContent } = require('../lib/store');
const render = require('../lib/render');

test('three visible category cards lead with accurate counts and catalogue destinations', () => {
  const c = updatedContent(null);
  const html = render.home(c);
  for (const [id, count] of [['cctv', 9], ['wireless', 9], ['solar', 7]]) {
    const card = html.match(new RegExp(`<a class="category-offer" href="/products#${id}"[\\s\\S]*?<\\/a>`))[0];
    assert.ok(card.includes(`class="category-offer-count">${count} products`));
    assert.ok(card.includes('class="category-offer-arrow"'));
  }
  assert.ok(html.indexOf('class="category-offer"') < html.indexOf('id="services"'));
  assert.equal(c.products.length, 25);
  assert.ok(html.includes('data-slider-interval="6"'));
  c.products = c.products.filter((p) => p.id === 'range-hd-cameras');
  const one = render.home(c);
  assert.ok(one.includes('class="category-offer-count">1 product<'));
  assert.ok(one.includes('class="category-offer-count">0 products<'));
});

test('all marked solar-field and laptop photos are absent from public rendering', () => {
  const c = updatedContent(null);
  for (const html of [render.home(c), render.products(c), render.searchResults(c, 'solar')]) {
    for (const old of ['/images/solar.webp', '/images/about.webp', '/images/laptop.webp', '/images/marketing.webp']) {
      assert.ok(!html.includes(old), old);
    }
  }
  const home = render.home(c);
  assert.ok(!home.includes('class="about-visual"'));
  const solar = home.match(/<section class="service[^>]*id="solar"[^>]*>[\s\S]*?<\/section>/)[0];
  assert.ok(!solar.includes('class="service-showcase"'));
  assert.ok(home.includes('/images/products/client-solar-panels.webp'));
});

test('online marketing uses the supplied graphic without inventing social accounts', () => {
  const c = updatedContent(null);
  const html = render.home(c);
  const section = html.match(/<section class="service[^>]*id="marketing"[^>]*>[\s\S]*?<\/section>/)[0];
  assert.ok(section.includes('src="/images/social-media-platforms.webp"'));
  assert.ok(section.includes('class="service-photo service-photo-client"'));
  assert.ok(fs.statSync(path.join(__dirname, '../public/images/social-media-platforms.webp')).size > 0);
  assert.deepEqual(c.social, { facebook: '', instagram: '', x: '', tiktok: '', linkedin: '', youtube: '' });
});

test('About us renders the client-supplied description, specialisms, motto and countrywide coverage', () => {
  const html = render.home(updatedContent(null));
  const about = html.match(/<section class="about"[\s\S]*?<\/section>/)[0];
  for (const text of ['trusted supply and installation company', 'Rukiidi III Street, Fort Portal, Uganda', 'Commercial and domestic solar systems', 'CCTV cameras and security systems', 'Internet solutions', 'Solving Problems, Satisfying Needs', 'countrywide']) {
    assert.ok(about.includes(text), text);
  }
  assert.ok(!about.includes('<img'));
});

test('saved copy and old marketing images receive this update once; later edits and other data survive', () => {
  const old = updatedContent(null);
  delete old._midnightFeedbackUpdate;
  old.about.intro = 'Previous introduction';
  old.services.find((s) => s.id === 'marketing').image = '/images/marketing.webp';
  old.products[0].price = 'UGX 400,000';
  const c = updatedContent(old);
  assert.ok(c.about.intro.includes('countrywide'));
  assert.equal(c.services.find((s) => s.id === 'marketing').image, '/images/social-media-platforms.webp');
  assert.equal(c.products[0].price, 'UGX 400,000');
  c.about.intro = 'Newer administrator edit';
  c.services.find((s) => s.id === 'marketing').image = '/media/newphoto';
  assert.deepEqual(updatedContent(c), c);
});
