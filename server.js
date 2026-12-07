const path = require('path');
const fs = require('fs');
const express = require('express');
const compression = require('compression');
const multer = require('multer');
const { createStore } = require('./lib/store');
const createAuth = require('./lib/auth');
const render = require('./lib/render');
const { iconDir } = require('./lib/icons');

const PORT = process.env.PORT || 3000;
const store = createStore();
const auth = createAuth(store);
const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(compression());
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// ---------- Simple in-memory rate limiter ----------
function limiter(max, windowMs) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip;
    const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (list.length >= max) return res.status(429).json({ error: 'Too many attempts. Wait a few minutes and try again.' });
    list.push(now);
    hits.set(key, list);
    if (hits.size > 5000) hits.clear();
    next();
  };
}

const asyncH = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);

// ---------- Static files ----------
const pub = path.join(__dirname, 'public');
app.use('/css', express.static(path.join(pub, 'css'), { maxAge: '7d' }));
app.use('/js', express.static(path.join(pub, 'js'), { maxAge: '7d' }));
app.use('/images', express.static(path.join(pub, 'images'), { maxAge: '7d' }));
app.use('/admin/assets', express.static(path.join(pub, 'admin'), { maxAge: '1h' }));
app.get('/favicon.svg', (req, res) => res.sendFile(path.join(pub, 'favicon.svg'), { maxAge: '7d' }));
app.get('/robots.txt', (req, res) => res.type('text/plain').send('User-agent: *\nDisallow: /admin\nDisallow: /api/\n'));
app.get('/healthz', (req, res) => res.json({ ok: true, storage: store.kind }));

// Icons for the admin icon picker
const iconNames = fs.readdirSync(iconDir).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4));
app.get('/icons/:name.svg', (req, res) => {
  const n = String(req.params.name).replace(/[^a-z0-9-]/g, '');
  if (!iconNames.includes(n)) return res.status(404).end();
  res.sendFile(path.join(iconDir, n + '.svg'), { maxAge: '30d' });
});

// Uploaded images
app.get('/media/:id', asyncH(async (req, res) => {
  const id = String(req.params.id).replace(/[^a-f0-9]/g, '');
  const file = id && (await store.getUpload(id));
  if (!file) return res.status(404).end();
  res.setHeader('Content-Type', file.mime);
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.send(file.buffer);
}));

// ---------- Public pages ----------
app.get('/', asyncH(async (req, res) => res.send(render.home(await store.getContent()))));
app.get('/products', asyncH(async (req, res) => res.send(render.products(await store.getContent()))));
app.get('/gallery', asyncH(async (req, res) => res.send(render.gallery(await store.getContent()))));
app.get('/search', asyncH(async (req, res) => res.send(render.searchResults(await store.getContent(), req.query.q))));
app.get('/sitemap.xml', (req, res) => {
  const base = `${req.protocol}://${req.get('host')}`;
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${base}/</loc></url><url><loc>${base}/products</loc></url><url><loc>${base}/gallery</loc></url></urlset>`);
});

// ---------- Public API ----------
app.post('/api/contact', express.json({ limit: '20kb' }), express.urlencoded({ extended: false, limit: '20kb' }), limiter(6, 10 * 60 * 1000), asyncH(async (req, res) => {
  const b = req.body || {};
  if (b.company) return res.json({ ok: true }); // spam trap
  const m = { name: clean(b.name, 120), email: clean(b.email, 160), phone: clean(b.phone, 40), topic: clean(b.topic, 80), body: clean(b.body, 4000) };
  if (!m.name || !m.body || (!m.phone && !m.email)) return res.status(400).json({ error: 'Add your name, a phone number or email, and a message.' });
  if (m.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email)) return res.status(400).json({ error: 'That email address doesn\u2019t look right.' });
  await store.addMessage(m);
  if (req.is('json')) return res.json({ ok: true });
  res.redirect(303, '/#contact');
}));

app.post('/api/subscribe', express.json({ limit: '2kb' }), limiter(5, 10 * 60 * 1000), asyncH(async (req, res) => {
  const email = clean(req.body?.email, 160).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  await store.addSubscriber(email);
  res.json({ ok: true });
}));

// ---------- Admin portal ----------
app.get(['/admin', '/admin/'], (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.sendFile(path.join(pub, 'admin', 'index.html'));
});

const admin = express.Router();
admin.use(express.json({ limit: '2mb' }));

admin.post('/login', limiter(10, 15 * 60 * 1000), asyncH(async (req, res) => {
  const ok = await auth.checkPassword(req.body?.username, req.body?.password);
  if (!ok) return res.status(401).json({ error: 'Wrong username or password.' });
  auth.issue(res, req);
  res.json({ ok: true });
}));
admin.post('/logout', (req, res) => { auth.clear(res); res.json({ ok: true }); });
admin.get('/session', (req, res) => res.json({ authed: auth.isAuthed(req), username: auth.username }));

admin.use(auth.requireAdmin);

admin.get('/content', asyncH(async (req, res) => res.json(await store.getContent())));
admin.put('/content', asyncH(async (req, res) => {
  const c = req.body;
  if (!c || typeof c !== 'object' || Array.isArray(c) || !c.brand || !c.contact) return res.status(400).json({ error: 'Content is incomplete. Reload the page and try again.' });
  res.json(await store.setContent(c));
}));
admin.post('/content/reset', asyncH(async (req, res) => res.json(await store.resetContent())));

admin.get('/stats', asyncH(async (req, res) => {
  const [msgs, subs, ups, content] = await Promise.all([store.listMessages(), store.listSubscribers(), store.listUploads(), store.getContent()]);
  res.json({ messages: msgs.length, unread: msgs.filter((m) => !m.read).length, subscribers: subs.length, uploads: ups.length, products: content.products.length, storage: store.kind });
}));

admin.get('/messages', asyncH(async (req, res) => res.json(await store.listMessages())));
admin.patch('/messages/:id', asyncH(async (req, res) => { await store.updateMessage(Number(req.params.id), !!req.body?.read); res.json({ ok: true }); }));
admin.delete('/messages/:id', asyncH(async (req, res) => { await store.deleteMessage(Number(req.params.id)); res.json({ ok: true }); }));

admin.get('/subscribers', asyncH(async (req, res) => res.json(await store.listSubscribers())));
admin.delete('/subscribers/:email', asyncH(async (req, res) => { await store.deleteSubscriber(String(req.params.email)); res.json({ ok: true }); }));
admin.get('/subscribers.csv', asyncH(async (req, res) => {
  const rows = await store.listSubscribers();
  res.setHeader('Content-Disposition', 'attachment; filename="subscribers.csv"');
  res.type('text/csv').send('email,signed_up\n' + rows.map((r) => `${r.email},${new Date(r.createdAt).toISOString()}`).join('\n'));
}));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, /^image\/(png|jpe?g|webp|gif|svg\+xml)$/.test(file.mimetype)),
});
admin.post('/uploads', upload.single('file'), asyncH(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Choose a PNG, JPG, WebP, GIF or SVG image under 5 MB.' });
  let mime = req.file.mimetype;
  // SVGs can carry scripts; serve them as images only.
  if (mime === 'image/svg+xml' && /<script|on\w+=/i.test(req.file.buffer.toString('utf8'))) return res.status(400).json({ error: 'That SVG contains scripts. Upload a PNG or JPG instead.' });
  const id = await store.saveUpload({ name: clean(req.file.originalname, 200), mime, buffer: req.file.buffer });
  res.json({ id, url: `/media/${id}` });
}));
admin.get('/uploads', asyncH(async (req, res) => res.json(await store.listUploads())));
admin.delete('/uploads/:id', asyncH(async (req, res) => { await store.deleteUpload(String(req.params.id).replace(/[^a-f0-9]/g, '')); res.json({ ok: true }); }));

admin.get('/icons', (req, res) => res.json(iconNames));

admin.post('/password', asyncH(async (req, res) => {
  const { current, next: nextPw } = req.body || {};
  if (!(await auth.checkPassword(auth.username, current))) return res.status(400).json({ error: 'Current password is wrong.' });
  if (!nextPw || String(nextPw).length < 10) return res.status(400).json({ error: 'Use at least 10 characters for the new password.' });
  await auth.setPassword(nextPw);
  res.json({ ok: true });
}));

app.use('/api/admin', admin);

// ---------- Errors ----------
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
app.use(asyncH(async (req, res) => res.status(404).send(render.notFound(await store.getContent()))));
app.use((err, req, res, next) => {
  console.error(err);
  if (err instanceof multer.MulterError) return res.status(400).json({ error: 'Image is too large. Use one under 5 MB.' });
  res.status(500).json({ error: 'Something went wrong on the server. Try again.' });
});

store.init().then(() => {
  app.listen(PORT, () => console.log(`Andnet Solutions running on http://localhost:${PORT} (storage: ${store.kind})`));
}).catch((err) => {
  console.error('Could not start storage:', err);
  process.exit(1);
});
