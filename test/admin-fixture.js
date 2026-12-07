// Local-only UI test fixture. Never imported by the production server.
const express = require('express');
const path = require('node:path');
const { seed, updatedContent } = require('../lib/store');
const render = require('../lib/render');
const { iconDir } = require('../lib/icons');

function createFixture() {
  const app = express();
  let content = updatedContent(structuredClone(seed));
  const pub = path.join(__dirname, '../public');
  app.use(express.json({ limit: '2mb' }));
  app.get('/api/admin/session', (req, res) => res.json({ authed: true }));
  app.get('/api/admin/content', (req, res) => res.json(content));
  app.put('/api/admin/content', (req, res) => { content = req.body; res.json(content); });
  app.get('/api/admin/stats', (req, res) => res.json({ unread: 0, products: content.products.length, subscribers: 0, uploads: 0, storage: 'fixture' }));
  app.get('/api/admin/messages', (req, res) => res.json([]));
  app.get('/api/admin/subscribers', (req, res) => res.json([]));
  app.get('/icons/:name.svg', (req, res) => {
    if (!/^[a-z0-9-]+$/.test(req.params.name)) return res.sendStatus(400);
    res.sendFile(path.join(iconDir, `${req.params.name}.svg`));
  });
  app.use('/admin/assets', express.static(path.join(pub, 'admin'), { maxAge: 0 }));
  app.get('/admin', (req, res) => res.sendFile(path.join(pub, 'admin/index.html')));
  app.use('/images', express.static(path.join(pub, 'images')));
  app.use('/css', express.static(path.join(pub, 'css')));
  app.use('/js', express.static(path.join(pub, 'js')));
  app.get('/', (req, res) => res.send(render.home(content)));
  app.get('/products', (req, res) => res.send(render.products(content)));
  app.get('/gallery', (req, res) => res.send(render.gallery(content)));
  app.get('/search', (req, res) => res.send(render.searchResults(content, req.query.q)));
  return app;
}

if (require.main === module) {
  createFixture().listen(3185, '127.0.0.1', () => console.log('Local admin UI fixture: http://localhost:3185/admin (in-memory test data only)'));
}
module.exports = { createFixture };
