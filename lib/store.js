// Storage: uses PostgreSQL when DATABASE_URL is set (Railway), otherwise
// falls back to JSON files in ./storage (handy for local development).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const seed = require('../data/seed');

const clone = (o) => JSON.parse(JSON.stringify(o));

// Fill in any keys missing from saved content (e.g. after an update adds new sections).
function withDefaults(saved, defaults = seed) {
  if (Array.isArray(defaults)) return Array.isArray(saved) ? saved : clone(defaults);
  if (defaults && typeof defaults === 'object') {
    const out = saved && typeof saved === 'object' && !Array.isArray(saved) ? { ...saved } : {};
    for (const k of Object.keys(defaults)) out[k] = withDefaults(out[k], defaults[k]);
    return out;
  }
  return saved === undefined || saved === null ? defaults : saved;
}

// Apply this requested brand/service update once to existing admin content.
// Subsequent admin changes remain editable and are not overwritten on restart.
function updatedContent(saved) {
  const content = withDefaults(saved);
  if (!saved || !saved._solarBrandUpdate) {
    content.brand.logo = seed.brand.logo;
    content.contact.whatsapp = seed.contact.whatsapp;
    if (!content.services.some((service) => service.id === 'solar')) {
      const solar = clone(seed.services.find((service) => service.id === 'solar'));
      const marketing = content.services.findIndex((service) => service.id === 'marketing');
      content.services.splice(marketing < 0 ? content.services.length : marketing, 0, solar);
    }
    const oldHero = [
      'Reliable internet, CCTV and security systems for homes and businesses. We survey your site for free, install everything, and stay on call afterwards.',
      'Reliable internet, CCTV and security systems for homes and businesses in Fort Portal and across Western Uganda. We survey your site for free, install everything, and stay on call afterwards.',
    ];
    if (oldHero.includes(content.hero.subheading)) content.hero.subheading = seed.hero.subheading;
    if (content.seo.title === 'Andnet Solutions | Internet, CCTV & Security in Fort Portal') {
      content.seo.title = seed.seo.title;
    }
    if (content.seo.description === 'Andnet Solutions connects homes and businesses in Fort Portal and Western Uganda: internet installation, CCTV cameras, security systems, wireless equipment and websites. Free site survey.') {
      content.seo.description = seed.seo.description;
    }
    if (content.about.intro === 'Andnet Solutions installs, configures and looks after the networks and camera systems that keep homes and businesses connected and safe.') {
      content.about.intro = seed.about.intro;
    }
    content._solarBrandUpdate = true;
  }
  if (!saved || !saved._cisUpdate) {
    const { models } = require('../data/offerings');
    for (const product of models) {
      if (!content.products.some((p) => p.id === product.id)) content.products.push(clone(product));
    }
    if (!content.productCategories.some((category) => category.id === 'solar')) {
      content.productCategories.push(clone(seed.productCategories.find((category) => category.id === 'solar')));
    }
    const previous = {
      navy: ['#14586B', '#1B2C3C'], slate: ['#247588', '#2B4359'],
      signal: ['#EF694C', '#6083A3'], mist: ['#D7E8E5', '#B8C0CA'],
      ink: ['#183641', '#1B1B1B'], paper: ['#F7FAF3', '#F7F7F7'],
    };
    for (const [key, values] of Object.entries(previous)) {
      if (values.some((v) => v.toLowerCase() === String(content.brand.colors[key]).toLowerCase())) {
        content.brand.colors[key] = seed.brand.colors[key];
      }
    }
    content._cisUpdate = true;
  }
  if (!saved || !saved._clientRevisionUpdate) {
    const ranges = require('../data/client-catalogue');
    // Retain previous catalogue records for recovery, including admin edits.
    const legacyIds = new Set(seed.products.map((p) => p.id));
    const replaced = content.products.filter((p) => legacyIds.has(p.id));
    content.archivedProducts = [...(content.archivedProducts || []), ...clone(replaced)];
    content.products = [...content.products.filter((p) => !legacyIds.has(p.id)), ...clone(ranges)];
    content.productCategories = content.productCategories.filter((p) => p.id !== 'security');
    content.brand.logo = '/images/andnet-symbol.webp';
    content._clientRevisionUpdate = true;
  }
  if (!saved || !saved._mtnSlideshowUpdate) {
    // Upgrade the old shipped default; preserve deliberately customised timings.
    if (String(content.slideshow.interval) === '7') content.slideshow.interval = '6';
    content._mtnSlideshowUpdate = true;
  }
  if (!saved || !saved._threeSecondSlideshowUpdate) {
    content.slideshow.interval = '3';
    content._threeSecondSlideshowUpdate = true;
  }
  if (!saved || !saved._sixSecondSlideshowRestore) {
    content.slideshow.interval = '6';
    content._sixSecondSlideshowRestore = true;
  }
  if (!saved || !saved._clientImageAuditUpdate) {
    const ranges = require('../data/client-catalogue');
    for (const id of ['range-dvr-systems', 'range-nvr-systems', 'range-solar-cameras']) {
      if (!content.products.some((p) => p.id === id)) {
        content.products.push(clone(ranges.find((p) => p.id === id)));
      }
    }
    const cctv = content.services.find((s) => s.id === 'cctv');
    if (cctv && ['', '/images/security.webp', '/images/camera.webp'].includes(cctv.image || '')) {
      cctv.image = seed.services.find((s) => s.id === 'cctv').image;
    }
    content._clientImageAuditUpdate = true;
  }
  if (!saved || !saved._midnightFeedbackUpdate) {
    content.about.heading = seed.about.heading;
    content.about.intro = seed.about.intro;
    const marketing = content.services.find((s) => s.id === 'marketing');
    if (marketing && ['', '/images/marketing.webp'].includes(marketing.image || '')) {
      marketing.image = seed.services.find((s) => s.id === 'marketing').image;
    }
    content._midnightFeedbackUpdate = true;
  }
  if (!saved || !saved._dec6ServicesSolutionsUpdate) {
    const update = require('../data/dec6-content');
    content.hero.heading = seed.hero.heading;
    content.hero.subheading = seed.hero.subheading;
    for (const [id, fields] of Object.entries(update.services)) {
      const service = content.services.find((s) => s.id === id);
      if (service) Object.assign(service, clone(fields));
      content.slideshow[`${id}Caption`] = fields.title;
    }
    content.solutions = clone(update.solutions);
    const internet = content.productCategories.find((c) => c.id === 'wireless');
    if (internet) {
      internet.name = 'Internet';
      internet.intro = update.services.internet.summary.replace(/\n+/g, ' ');
    }
    for (const [id, fields] of Object.entries(update.productBenefits)) {
      const product = content.products.find((p) => p.id === id);
      if (product) { product.description = ''; Object.assign(product, clone(fields)); }
    }
    content._dec6ServicesSolutionsUpdate = true;
  }
  if (!saved || !saved._dec7AdditionsUpdate) {
    const update = require('../data/dec7-content');
    if (!content.hero.subheading.includes(update.introAddition)) {
      content.hero.subheading = content.hero.subheading.replace(/Uganda\.?/, `Uganda, ${update.introAddition}.`);
    }
    content.slideshow.logoImage = update.logoImage;
    content._dec7AdditionsUpdate = true;
  }
  if (!saved || !saved._editorialCopyCleanup) {
    for (const picture of content.gallery || []) {
      if (picture.caption === 'Client-supplied product photograph. Confirm exact models and availability with Andnet.') picture.caption = '';
    }
    content._editorialCopyCleanup = true;
  }
  return content;
}

class PgStore {
  constructor(url) {
    const { Pool } = require('pg');
    const ssl = /sslmode=require/.test(url) || process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : false;
    this.pool = new Pool({ connectionString: url, ssl, max: 5 });
  }
  async init() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value JSONB NOT NULL, updated_at TIMESTAMPTZ DEFAULT now());
      CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY, name TEXT, email TEXT, phone TEXT, topic TEXT, body TEXT,
        is_read BOOLEAN DEFAULT false, created_at TIMESTAMPTZ DEFAULT now());
      CREATE TABLE IF NOT EXISTS subscribers (email TEXT PRIMARY KEY, created_at TIMESTAMPTZ DEFAULT now());
      CREATE TABLE IF NOT EXISTS uploads (id TEXT PRIMARY KEY, name TEXT, mime TEXT, size INT, data BYTEA, created_at TIMESTAMPTZ DEFAULT now());
    `);
  }
  async getKV(key) {
    const r = await this.pool.query('SELECT value FROM kv WHERE key=$1', [key]);
    return r.rows[0] ? r.rows[0].value : null;
  }
  async setKV(key, value) {
    await this.pool.query(
      `INSERT INTO kv(key, value, updated_at) VALUES($1,$2,now())
       ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()`,
      [key, JSON.stringify(value)]
    );
  }
  async addMessage(m) {
    await this.pool.query('INSERT INTO messages(name,email,phone,topic,body) VALUES($1,$2,$3,$4,$5)', [m.name, m.email, m.phone, m.topic, m.body]);
  }
  async listMessages() {
    const r = await this.pool.query('SELECT id,name,email,phone,topic,body,is_read AS "read",created_at AS "createdAt" FROM messages ORDER BY created_at DESC LIMIT 500');
    return r.rows;
  }
  async updateMessage(id, read) { await this.pool.query('UPDATE messages SET is_read=$2 WHERE id=$1', [id, read]); }
  async deleteMessage(id) { await this.pool.query('DELETE FROM messages WHERE id=$1', [id]); }
  async addSubscriber(email) { await this.pool.query('INSERT INTO subscribers(email) VALUES($1) ON CONFLICT DO NOTHING', [email]); }
  async listSubscribers() {
    const r = await this.pool.query('SELECT email, created_at AS "createdAt" FROM subscribers ORDER BY created_at DESC');
    return r.rows;
  }
  async deleteSubscriber(email) { await this.pool.query('DELETE FROM subscribers WHERE email=$1', [email]); }
  async saveUpload({ name, mime, buffer }) {
    const id = crypto.randomBytes(10).toString('hex');
    await this.pool.query('INSERT INTO uploads(id,name,mime,size,data) VALUES($1,$2,$3,$4,$5)', [id, name, mime, buffer.length, buffer]);
    return id;
  }
  async getUpload(id) {
    const r = await this.pool.query('SELECT mime, data FROM uploads WHERE id=$1', [id]);
    return r.rows[0] ? { mime: r.rows[0].mime, buffer: r.rows[0].data } : null;
  }
  async listUploads() {
    const r = await this.pool.query('SELECT id,name,mime,size,created_at AS "createdAt" FROM uploads ORDER BY created_at DESC');
    return r.rows;
  }
  async deleteUpload(id) { await this.pool.query('DELETE FROM uploads WHERE id=$1', [id]); }
}

class FileStore {
  constructor(dir) {
    this.dir = dir;
    this.up = path.join(dir, 'uploads');
  }
  async init() { fs.mkdirSync(this.up, { recursive: true }); }
  _read(name, fallback) {
    try { return JSON.parse(fs.readFileSync(path.join(this.dir, name), 'utf8')); } catch { return fallback; }
  }
  _write(name, data) {
    const f = path.join(this.dir, name);
    fs.writeFileSync(f + '.tmp', JSON.stringify(data, null, 2));
    fs.renameSync(f + '.tmp', f);
  }
  async getKV(key) { return this._read(`kv-${key}.json`, null); }
  async setKV(key, value) { this._write(`kv-${key}.json`, value); }
  async addMessage(m) {
    const list = this._read('messages.json', []);
    const id = list.reduce((a, x) => Math.max(a, x.id), 0) + 1;
    list.unshift({ id, ...m, read: false, createdAt: new Date().toISOString() });
    this._write('messages.json', list.slice(0, 500));
  }
  async listMessages() { return this._read('messages.json', []); }
  async updateMessage(id, read) {
    const list = this._read('messages.json', []);
    list.forEach((m) => { if (m.id === Number(id)) m.read = read; });
    this._write('messages.json', list);
  }
  async deleteMessage(id) { this._write('messages.json', this._read('messages.json', []).filter((m) => m.id !== Number(id))); }
  async addSubscriber(email) {
    const list = this._read('subscribers.json', []);
    if (!list.find((s) => s.email === email)) list.unshift({ email, createdAt: new Date().toISOString() });
    this._write('subscribers.json', list);
  }
  async listSubscribers() { return this._read('subscribers.json', []); }
  async deleteSubscriber(email) { this._write('subscribers.json', this._read('subscribers.json', []).filter((s) => s.email !== email)); }
  async saveUpload({ name, mime, buffer }) {
    const id = crypto.randomBytes(10).toString('hex');
    fs.writeFileSync(path.join(this.up, id), buffer);
    const idx = this._read('uploads.json', []);
    idx.unshift({ id, name, mime, size: buffer.length, createdAt: new Date().toISOString() });
    this._write('uploads.json', idx);
    return id;
  }
  async getUpload(id) {
    const meta = this._read('uploads.json', []).find((u) => u.id === id);
    if (!meta) return null;
    return { mime: meta.mime, buffer: fs.readFileSync(path.join(this.up, id)) };
  }
  async listUploads() { return this._read('uploads.json', []); }
  async deleteUpload(id) {
    this._write('uploads.json', this._read('uploads.json', []).filter((u) => u.id !== id));
    try { fs.unlinkSync(path.join(this.up, id)); } catch {}
  }
}

function createStore() {
  const url = process.env.DATABASE_URL;
  const store = url ? new PgStore(url) : new FileStore(process.env.DATA_DIR || path.join(__dirname, '..', 'storage'));
  store.kind = url ? 'postgres' : 'files';

  let cache = null;
  store.getContent = async () => {
    if (!cache) {
      const saved = await store.getKV('content');
      cache = updatedContent(saved);
      if (saved && (!saved._solarBrandUpdate || !saved._cisUpdate || !saved._clientRevisionUpdate || !saved._mtnSlideshowUpdate || !saved._threeSecondSlideshowUpdate || !saved._sixSecondSlideshowRestore || !saved._clientImageAuditUpdate || !saved._midnightFeedbackUpdate || !saved._dec6ServicesSolutionsUpdate || !saved._dec7AdditionsUpdate || !saved._editorialCopyCleanup)) await store.setKV('content', cache);
    }
    return cache;
  };
  store.setContent = async (content) => {
    const merged = withDefaults(content);
    await store.setKV('content', merged);
    cache = merged;
    return merged;
  };
  store.resetContent = async () => store.setContent(updatedContent(clone(seed)));
  return store;
}

module.exports = { createStore, seed, updatedContent };
