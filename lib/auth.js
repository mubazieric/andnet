// Admin login: signed, HTTP-only session cookie. Password comes from the
// ADMIN_PASSWORD environment variable, or from a password changed in the portal
// (stored as a scrypt hash).
const crypto = require('crypto');

const COOKIE = 'andnet_admin';
const MAX_AGE_MS = 1000 * 60 * 60 * 12; // 12 hours

module.exports = function createAuth(store) {
  const username = (process.env.ADMIN_USERNAME || 'admin').trim();
  let envPassword = process.env.ADMIN_PASSWORD;
  if (!envPassword) {
    envPassword = crypto.randomBytes(9).toString('base64url');
    console.warn('\n⚠  ADMIN_PASSWORD is not set. Temporary admin password for this run: ' + envPassword + '\n');
  }
  const secret = process.env.SESSION_SECRET || crypto.createHash('sha256').update('andnet:' + envPassword).digest('hex');

  const sign = (v) => crypto.createHmac('sha256', secret).update(v).digest('base64url');
  const safeEqual = (a, b) => {
    const A = Buffer.from(String(a)), B = Buffer.from(String(b));
    return A.length === B.length && crypto.timingSafeEqual(A, B);
  };

  async function checkPassword(user, pass) {
    if (!safeEqual(String(user || '').trim().toLowerCase(), username.toLowerCase())) return false;
    const stored = await store.getKV('admin_password');
    if (stored && stored.hash) {
      const hash = crypto.scryptSync(String(pass), Buffer.from(stored.salt, 'hex'), 64).toString('hex');
      return safeEqual(hash, stored.hash);
    }
    return safeEqual(pass, envPassword);
  }

  async function setPassword(pass) {
    const salt = crypto.randomBytes(16);
    const hash = crypto.scryptSync(String(pass), salt, 64).toString('hex');
    await store.setKV('admin_password', { salt: salt.toString('hex'), hash, changedAt: new Date().toISOString() });
  }

  function parseCookies(req) {
    const out = {};
    (req.headers.cookie || '').split(';').forEach((c) => {
      const i = c.indexOf('=');
      if (i > 0) out[c.slice(0, i).trim()] = decodeURIComponent(c.slice(i + 1).trim());
    });
    return out;
  }

  function issue(res, req) {
    const exp = String(Date.now() + MAX_AGE_MS);
    const secure = req.secure || req.headers['x-forwarded-proto'] === 'https';
    res.setHeader('Set-Cookie', `${COOKIE}=${exp}.${sign(exp)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${MAX_AGE_MS / 1000}${secure ? '; Secure' : ''}`);
  }
  function clear(res) {
    res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
  }
  function isAuthed(req) {
    const v = parseCookies(req)[COOKIE];
    if (!v) return false;
    const [exp, sig] = v.split('.');
    return !!exp && !!sig && safeEqual(sign(exp), sig) && Number(exp) > Date.now();
  }
  function requireAdmin(req, res, next) {
    if (!isAuthed(req)) return res.status(401).json({ error: 'Your session has ended. Sign in again.' });
    // Basic CSRF guard: admin API calls must come from our own fetch() with this header.
    if (req.method !== 'GET' && req.headers['x-admin-request'] !== '1') return res.status(403).json({ error: 'Request blocked.' });
    next();
  }

  return { username, checkPassword, setPassword, issue, clear, isAuthed, requireAdmin };
};
