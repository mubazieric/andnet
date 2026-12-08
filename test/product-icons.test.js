const test = require('node:test');
const assert = require('node:assert/strict');
const { updatedContent } = require('../lib/store');
const render = require('../lib/render');

test('homepage product cards reuse each offering image from the navigation editor', () => {
  const c = updatedContent(null), html = render.home(c);
  assert.equal((html.match(/class="category-client-icon"/g) || []).length, 3);
  for (const [id, category] of [['cctv', 'cctv'], ['internet', 'wireless'], ['solar', 'solar']]) {
    const card = html.slice(html.indexOf(`id="${id}-products"`)).split('</div>')[0];
    assert.ok(card.includes(`class="category-client-icon" src="${c.navigationImages[id]}"`));
    assert.ok(card.includes(`/products#${category}`));
  }
  assert.ok(html.includes('9 products'));
  assert.ok(html.includes('7 products'));
});

test('catalogue filter chips and headings use the same three editable offering icons', () => {
  const c = updatedContent(null), html = render.products(c);
  assert.equal((html.match(/class="filter-client-icon"/g) || []).length, 3);
  assert.equal((html.match(/class="catalogue-client-icon"/g) || []).length, 3);
  for (const src of Object.values(c.navigationImages)) {
    assert.ok(html.includes(`class="filter-client-icon" src="${src}"`));
    assert.ok(html.includes(`class="catalogue-client-icon" src="${src}"`));
  }
  assert.ok(html.includes('data-cat="wireless"'));
});

test('admin icon changes propagate without migrations; missing or invalid artwork falls back safely', () => {
  const c = updatedContent(null);
  c.navigationImages.internet = '/media/customicon';
  for (const html of [render.home(c), render.products(c)]) assert.ok(html.includes('/media/customicon'));
  c.navigationImages.cctv = 'javascript:alert(1)';
  c.navigationImages.solar = '';
  for (const html of [render.home(c), render.products(c)]) {
    assert.ok(!html.includes('javascript:'));
    assert.ok(html.includes('solar'));
  }
});
