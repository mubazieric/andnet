const test = require('node:test');
const assert = require('node:assert/strict');
const { seed, updatedContent } = require('../lib/store');
const render = require('../lib/render');
const fs = require('node:fs');
const path = require('node:path');

test('admin login and dashboard use the same supplied logo and favicon as the public site', () => {
  const html = fs.readFileSync(path.join(__dirname, '../public/admin/index.html'), 'utf8');
  assert.equal((html.match(/src="\/images\/andnet-symbol\.webp\?v=16"/g) || []).length, 2);
  assert.ok(html.includes('/images/andnet-icon.png?v=16'));
  assert.ok(!html.includes('/favicon.svg'));
});

test('homepage includes solar and the client logo; all WhatsApp links use the new number', () => {
  for (const html of [render.home(seed), render.products(seed)]) {
    const whatsapp = [...html.matchAll(/https:\/\/wa\.me\/(\d+)/g)].map((match) => match[1]);
    assert.ok(whatsapp.length > 0);
    assert.ok(whatsapp.every((number) => number === '256705196159'));
    assert.equal((html.match(/src="\/images\/andnet-symbol\.webp/g) || []).length, html.includes('page-home') ? 3 : 2);
    assert.ok(html.includes('andnet-icon.png'));
    assert.ok(!/<header[\s\S]*?tel:[\s\S]*?<\/header>/.test(html));
  }
  const home = render.home(seed);
  assert.equal((home.match(/id="solar"/g) || []).length, 1);
  assert.ok(home.includes('/images/solar-system-diagram.webp'));
  assert.ok(home.includes('<option>Solar installation</option>'));
  assert.equal((home.match(/data-contact/g) || []).length, 1);
  assert.ok(!render.products(seed).includes('data-contact'));
});

test('client diagrams are uncropped and supported by accurate service explanations', () => {
  const home = render.home(seed);
  for (const name of ['solar-system', 'internet-connections', 'cctv-remote-access']) {
    assert.ok(home.includes(`/images/${name}-diagram.webp`));
  }
  assert.deepEqual([...home.matchAll(/data-slide="([^"]+)"/g)].map((m) => m[1]), ['logo', 'cctv', 'internet', 'solar']);
  assert.ok(home.includes('Fiber internet'));
  assert.ok(home.includes('without drawing on the batteries when solar output covers demand'));
  assert.ok(home.includes('At night or when sunlight is insufficient'));
  assert.ok(home.includes('backup capacity is not unlimited'));
  assert.ok(home.includes('Remote viewing and audio features depend on compatible equipment'));
  assert.ok(home.includes('data-slider'));
});

test('existing saved content receives the update without losing custom content', () => {
  const saved = JSON.parse(JSON.stringify(seed));
  saved._dec6ServicesSolutionsUpdate = true; // Exercise the earlier brand migration separately.
  saved.brand.logo = '/media/oldlogo';
  saved.contact.whatsapp = '256777607141';
  saved.services = saved.services.filter((service) => service.id !== 'solar');
  saved.services[0].summary = 'Custom internet description';
  const migrated = updatedContent(saved);
  assert.equal(migrated.contact.whatsapp, '256705196159');
  assert.equal(migrated.brand.logo, seed.brand.logo);
  assert.equal(migrated.services.filter((service) => service.id === 'solar').length, 1);
  assert.equal(migrated.services[0].summary, 'Custom internet description');
  assert.deepEqual(migrated.archivedProducts, saved.products);
  assert.equal(migrated.products.length, 25);

  migrated.contact.whatsapp = '256700000000';
  migrated.brand.logo = '/media/newlogo';
  const next = updatedContent(migrated);
  assert.equal(next.contact.whatsapp, '256700000000');
  assert.equal(next.brand.logo, '/media/newlogo');
  assert.equal(next.services.filter((service) => service.id === 'solar').length, 1);
});
