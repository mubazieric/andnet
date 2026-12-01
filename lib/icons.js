// Inline Lucide icons (ISC licence), read once from the lucide-static package.
const fs = require('fs');
const path = require('path');

const dir = path.dirname(require.resolve('lucide-static/package.json')) + '/icons';
const cache = new Map();

function icon(name, cls = 'icon') {
  const safe = String(name || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
  if (!cache.has(safe)) {
    let svg = '';
    try { svg = fs.readFileSync(path.join(dir, safe + '.svg'), 'utf8'); } catch { svg = safe === 'circle' ? '' : null; }
    if (svg === null) return icon('circle', cls);
    svg = svg.replace(/<!--.*?-->/s, '').replace(/\s+/g, ' ').replace(/class="[^"]*"/, '').replace(/ width="24" height="24"/, '').trim();
    cache.set(safe, svg);
  }
  return cache.get(safe).replace('<svg', `<svg class="${cls}" aria-hidden="true" focusable="false"`);
}

const iconExists = (name) => fs.existsSync(path.join(dir, String(name).replace(/[^a-z0-9-]/g, '') + '.svg'));

module.exports = { icon, iconExists, iconDir: dir };
