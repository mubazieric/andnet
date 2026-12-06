const test = require('node:test');
const assert = require('node:assert/strict');
const { updatedContent } = require('../lib/store');
const render = require('../lib/render');

test('primary offering links are outside the hamburger and below search', () => {
  const html = render.home(updatedContent(null));
  const header = html.match(/<header class="site-header"[\s\S]*?<\/header>/)[0];
  const menu = header.match(/<nav class="nav"[\s\S]*?<\/nav>/)[0];
  assert.ok(!menu.includes('>CCTV<'));
  assert.ok(!menu.includes('>Products<'));
  assert.ok(header.indexOf('class="offering-nav"') > header.indexOf('class="site-search"'));
  for (const id of ['cctv', 'internet', 'solar']) {
    assert.ok(header.includes(`href="#${id}-products" data-offering-link="${id}"`));
    assert.ok(html.includes(`id="${id}-products"`));
  }
});

test('Products/Services/Solutions follow the hero and pictured products come before detailed services', () => {
  const html = render.home(updatedContent(null));
  const hero = html.indexOf('class="hero"');
  const nav = html.indexOf('class="section-nav"');
  const products = html.indexOf('id="products"');
  const services = html.indexOf('id="services"');
  const solutions = html.indexOf('id="solutions"');
  assert.ok(hero < nav && nav < products && products < services && services < solutions);
  assert.equal((html.match(/class="offering-highlight"/g) || []).length, 3);
  assert.equal((html.match(/class="category-offer"/g) || []).length, 3);
});

test('duplicate offering lists and the generic Internet cable picture are no longer rendered', () => {
  const html = render.home(updatedContent(null));
  for (const old of ['class="pillar-overview"', 'class="pillar-list"', 'Three essentials. One trusted team.', '/images/internet.webp']) {
    assert.ok(!html.includes(old), old);
  }
  const internet = html.match(/<section class="service[^>]*id="internet"[^>]*>[\s\S]*?<\/section>/)[0];
  assert.ok(!internet.includes('class="service-showcase"'));
  assert.ok(internet.includes('Internet Site Assessment'));
  assert.ok(html.includes('src="/images/products/client-wifi-routers.webp"'));
});

test('offering labels stay below their titles and solution guides replace repeated diagrams', () => {
  const html = render.home(updatedContent(null));
  for (const [title, promise] of [['CCTV', 'Security'], ['Internet', 'Connectivity'], ['Solar', 'Reliable power']]) {
    assert.ok(html.includes(`<h2>${title}</h2><p>${promise}</p>`));
  }
  assert.equal((html.match(/class="solution-group"/g) || []).length, 3);
  assert.ok(!html.includes('class="solution-diagram"'));
  for (const id of ['cctv', 'internet', 'solar']) assert.ok(html.includes(`id="pillar-${id}"`));
  assert.ok(html.includes('data-slider-interval="6"'));
});

test('admin edits and the original search index survive removal of public list cards', () => {
  const c = updatedContent(null);
  c.pillars[0].promise = 'Custom security label';
  c.pillars[0].services.push('Custom aftercare');
  const before = structuredClone(c);
  assert.ok(render.home(c).includes('<h2>CCTV</h2><p>Custom security label</p>'));
  assert.ok(render.searchResults(c, 'Custom aftercare').includes('CCTV: Custom aftercare'));
  assert.deepEqual(c, before);
  assert.ok(render.products(c).includes('href="/products#wireless" data-offering-link="internet"'));
});
