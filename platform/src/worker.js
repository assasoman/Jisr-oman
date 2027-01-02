// Jisr platform Worker
// - Stores live at <slug>.<ROOT_DOMAIN> and at /s/<slug>/ (store admin: /admin).
// - The platform owner manages stores, plans and subscriptions at /owner/.
// - All data is in Cloudflare D1 (binding DB). Secret MASTER_KEY = the owner's password.

import Core from './core.js';
import SCHEMA from '../schema.sql';
import { PRESETS, presetLayout, presetList } from './presets.js';

// ---------------- plan ----------------
// One plan for every store: all features, yearly renewal, on a jisroman.com subdomain.
const ALL_FEATURES = ['coupons', 'offers', 'shippers', 'banners', 'assistant', 'sections', 'uv', 'booking', 'staff'];
export const PLANS = {
  jisr: { label: 'جسر', maxProducts: 0, features: ALL_FEATURES },
};
const TRIAL_DAYS = 14;
const FEATURE_NAMES = { coupons: 'الكوبونات', offers: 'العروض', shippers: 'شركات التوصيل', banners: 'البنرات المتحركة', assistant: 'المساعد', sections: 'أقسام إضافية للواجهة (عروض، آراء، معرض، أسئلة)', uv: 'طلبات برفع صور (طباعة)', booking: 'الحجوزات والمواعيد', staff: 'حسابات للموظفين', domain: 'دومين خاص' };

const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,28}[a-z0-9])?$/;
const RESERVED = new Set(['www', 'app', 'api', 'owner', 'admin', 's', 'f', 'mail', 'jisr']);
const TABLE_KEY = {
  settings: (r) => r.key, categories: (r) => r.id, products: (r) => r.id, coupons: (r) => String(r.code).toUpperCase(),
  customers: (r) => r.phone, orders: (r) => r.id, signups: (r) => r.phone + '|' + r.created,
};
const TABLES = Object.keys(TABLE_KEY);
// tables each public action needs (everything else loads all tables)
const NEED = {
  catalog: ['settings', 'categories', 'products'], coupon: ['settings', 'coupons'], track: ['orders', 'products'],
  register: ['settings', 'customers', 'signups'], verify: ['customers', 'signups'], slots: ['settings', 'products', 'orders'], bookings: ['orders'],
  settings: ['settings'], products: ['settings', 'categories', 'products'], coupons: ['coupons'],
  signups: ['signups'], signupReject: ['signups'], categorySave: ['categories'], categoryDelete: ['categories'],
  couponSave: ['coupons'], couponDelete: ['coupons'], productSave: ['products'], productDelete: ['products'],
  settingsSave: ['settings'], orders: ['orders'], newCount: ['orders'], prep: ['orders'], customers: ['orders'],
};
// admin actions that only read (allowed after a subscription ends)
const READ_ONLY = new Set(['newCount', 'stats', 'orders', 'prep', 'signups', 'customers', 'products', 'coupons', 'settings', 'presets', 'bookings']);
// settings that belong to a feature
const FEATURE_SETTINGS = { offers: 'offers', shippers: 'shippers', banners: 'banners', assistant: 'assistant', uvSizes: 'uv', booking: 'booking' };

// homepage sections (see public/app/sections.js)
const SECTION_TYPES = new Set(['hero', 'cats', 'featured', 'products', 'offer', 'about', 'reviews', 'gallery', 'faq', 'contact', 'custom']);
const PRO_SECTIONS = new Set(['offer', 'reviews', 'gallery', 'faq']);
const FONTS = new Set(['auto', 'plex', 'tajawal', 'cairo', 'almarai', 'readex', 'noto']);
const THEMES = new Set(['marsa', 'anaqa', 'souq', 'fakhama', 'dukhoon', 'marah', 'ard']);
const SHAPES = new Set(['round', 'soft', 'sharp']);
function cleanLayout(raw, has) {
  let L; try { L = typeof raw === 'string' ? JSON.parse(raw || '[]') : raw; } catch (e) { return '[]'; }
  if (!Array.isArray(L)) return '[]';
  L = L.slice(0, 30).filter((x) => x && SECTION_TYPES.has(x.t) && (!PRO_SECTIONS.has(x.t) || has('sections')))
    .map((x) => ({ id: String(x.id || '').slice(0, 24), t: x.t, on: x.on !== false, v: x.v && typeof x.v === 'object' ? x.v : {} }));
  if (!has('banners')) L.forEach((x) => { if (x.t === 'hero' && x.v.style === 'slides') x.v.style = 'photo'; });
  const s = JSON.stringify(L);
  if (s.length > 19000) throw new UserError('تصميم الصفحة كبير، قلل النصوص أو عدد الأقسام');
  return s;
}

// ---------------- small helpers ----------------
const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const rid = (n = 20) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map((b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join(''); };
function muscat(offsetDays = 0) {
  const d = new Date(Date.now() + 4 * 3600e3 + offsetDays * 864e5);
  return d.toISOString();
}
const today = (o = 0) => muscat(o).slice(0, 10);
const nowStr = () => muscat().slice(0, 16).replace('T', ' ');
function addMonths(dateStr, months) {
  const base = dateStr && dateStr >= today() ? dateStr : today();
  const d = new Date(base + 'T00:00:00Z');
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}
function json(obj, status = 200, extra = {}) {
  return new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
}
function htmlEsc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
function jsStr(s) { return JSON.stringify(String(s)).replace(/</g, '\\u003c'); }
class UserError extends Error { constructor(m, extra) { super(m); Object.assign(this, extra || {}); } }

async function hmac(key, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
}
function safeEq(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function hashPass(pass, salt) {
  salt = salt || rid(16);
  const k = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 60000, hash: 'SHA-256' }, k, 256);
  return salt + ':' + hex(bits);
}
async function checkPass(pass, stored) {
  if (!stored || stored.indexOf(':') < 0) return false;
  return safeEq(await hashPass(String(pass || ''), stored.split(':')[0]), stored);
}
const storeToken = (env, st) => hmac(env.MASTER_KEY, 'store:' + st.slug + ':' + st.pass);
const staffToken = async (env, st, m) => 's.' + m.id + '.' + await hmac(env.MASTER_KEY, 'staff:' + st.slug + ':' + m.id + ':' + m.pass);
// what a staff member may do in the dashboard
const STAFF_OK = new Set(['newCount', 'stats', 'orders', 'orderUpdate', 'prep', 'bookings', 'settings', 'products']);
// who is calling: 'owner', a staff row, or null
async function whoIs(env, st, token) {
  token = String(token || '');
  if (token && safeEq(token, await storeToken(env, st))) return { role: 'owner' };
  const m = token.match(/^s\.([a-z0-9]{6,30})\.([a-f0-9]{64})$/);
  if (!m || !planOf(st).features.includes('staff')) return null;
  const row = await env.DB.prepare('SELECT * FROM staff WHERE id = ? AND store = ?').bind(m[1], st.slug).first();
  if (row && safeEq(token, await staffToken(env, st, row))) return { role: 'staff', name: row.name, id: row.id };
  return null;
}
const ownerToken = (env) => hmac(env.MASTER_KEY, 'owner:' + env.MASTER_KEY);

// ---------------- database ----------------
let schemaReady = false;
async function ensureSchema(env) {
  if (schemaReady) return;
  const stmts = SCHEMA.split(';').map((s) => s.replace(/--[^\n]*/g, '').trim()).filter(Boolean);
  await env.DB.batch(stmts.map((s) => env.DB.prepare(s)));
  schemaReady = true;
}
async function getStore(env, slug) {
  if (!SLUG_RE.test(slug || '')) return null;
  return env.DB.prepare('SELECT * FROM stores WHERE slug = ?').bind(slug).first();
}
function planOf(st) { return PLANS[st.plan] || PLANS.jisr; }
function isActive(st) { return st.status === 'active' && (!st.expires || st.expires >= today()); }
function planInfo(st) {
  const p = planOf(st);
  const days = st.expires ? Math.round((new Date(st.expires + 'T00:00:00Z') - new Date(today() + 'T00:00:00Z')) / 864e5) : null;
  return { key: st.plan, label: p.label, features: p.features, maxProducts: p.maxProducts, expires: st.expires, daysLeft: days, active: isActive(st), status: st.status };
}

// A synchronous view of one store's tables, loaded up front, written back after the action.
async function openDb(env, slug, tables) {
  const data = {}, orig = {}, dirty = new Set();
  tables.forEach((t) => { data[t] = []; orig[t] = new Map(); });
  const marks = tables.map(() => '?').join(',');
  const res = await env.DB.prepare(`SELECT tbl, k, pos, data FROM rows WHERE store = ? AND tbl IN (${marks}) ORDER BY tbl, pos`).bind(slug, ...tables).all();
  for (const r of res.results || []) {
    data[r.tbl].push(JSON.parse(r.data));
    orig[r.tbl].set(r.k, { pos: r.pos, data: r.data });
  }
  const db = {
    all(t) {
      if (!(t in data)) throw new Error('internal: table not loaded ' + t);
      return JSON.parse(JSON.stringify(data[t]));
    },
    save(t, rows) {
      if (!(t in data)) throw new Error('internal: table not loaded ' + t);
      data[t] = JSON.parse(JSON.stringify(rows)); dirty.add(t);
    },
  };
  db.commit = async () => {
    const stmts = [];
    for (const t of dirty) {
      const keyOf = TABLE_KEY[t], seen = new Set(), o = orig[t];
      data[t].forEach((row, i) => {
        let k = String(keyOf(row) ?? '');
        if (!k || seen.has(k)) k = k + '#' + i;
        seen.add(k);
        const s = JSON.stringify(row), was = o.get(k);
        if (!was || was.data !== s || was.pos !== i) {
          stmts.push(env.DB.prepare('INSERT OR REPLACE INTO rows (store, tbl, k, pos, data) VALUES (?, ?, ?, ?, ?)').bind(slug, t, k, i, s));
        }
      });
      for (const k of o.keys()) if (!seen.has(k)) stmts.push(env.DB.prepare('DELETE FROM rows WHERE store = ? AND tbl = ? AND k = ?').bind(slug, t, k));
    }
    for (let i = 0; i < stmts.length; i += 80) await env.DB.batch(stmts.slice(i, i + 80));
    return dirty.size > 0;
  };
  return db;
}

// ---------------- presets ----------------
// Fill a store with a ready-made layout, wording and (optionally) colors and starter categories.
async function applyPreset(env, slug, kind, { name, look = true, cats = true } = {}) {
  const P = PRESETS[kind] || PRESETS.shop;
  const db = await openDb(env, slug, ['settings', 'categories']);
  Core.seedIfEmpty(db);
  const set = { layout: JSON.stringify(presetLayout(kind)), kind: PRESETS[kind] ? kind : 'shop', menuLabel: P.settings.menuLabel };
  if (name) set.name = name;
  if (look) Object.assign(set, { primary: P.settings.primary, accent: P.settings.accent, theme: P.settings.theme, font: 'auto', shape: P.settings.shape });
  Core.ADM.settingsSave(db, { settings: set });
  if (cats && !db.all('categories').length) P.categories.forEach((c) => Core.ADM.categorySave(db, { category: { name: c } }));
  await db.commit();
}

// ---------------- files (images, UV designs) ----------------
const PART = 1_500_000;
function b64ToBytes(b64) {
  const bin = atob(String(b64).replace(/\s/g, ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function fileStatements(env, store, id, mime, name, bytes) {
  const parts = Math.max(1, Math.ceil(bytes.length / PART));
  const stmts = [env.DB.prepare('INSERT INTO files (id, store, mime, name, size, parts, created) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, store, mime, name, bytes.length, parts, nowStr())];
  for (let n = 0; n < parts; n++) stmts.push(env.DB.prepare('INSERT INTO file_parts (id, n, data) VALUES (?, ?, ?)').bind(id, n, bytes.slice(n * PART, (n + 1) * PART)));
  return stmts;
}
async function saveImage(env, store, dataUrl) {
  const m = String(dataUrl || '').match(/^data:(image\/(?:png|jpeg|webp|gif));base64,(.+)$/);
  if (!m) throw new UserError('صيغة الصورة غير مدعومة');
  const bytes = b64ToBytes(m[2]);
  if (bytes.length > 4_000_000) throw new UserError('الصورة كبيرة، اختر صورة أصغر');
  const id = rid(22);
  await env.DB.batch(fileStatements(env, store, id, m[1], 'image', bytes));
  return '/f/' + id;
}
// files a merchant sells (PDF, ZIP, images...). Anything that could run in the browser is served as a plain download.
const SAFE_MIME = new Set(['application/pdf', 'application/zip', 'application/x-zip-compressed', 'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'audio/mpeg', 'video/mp4', 'text/plain',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/epub+zip']);
const INLINE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
function safeMime(m) { m = String(m || '').toLowerCase().split(';')[0].trim(); return SAFE_MIME.has(m) ? m : 'application/octet-stream'; }
async function saveDigital(env, store, name, dataUrl) {
  const m = String(dataUrl || '').match(/^data:([^;,]*)(?:;[^,]*)?;base64,(.+)$/);
  if (!m) throw new UserError('تعذّر قراءة الملف');
  const bytes = b64ToBytes(m[2]);
  if (bytes.length > 15_000_000) throw new UserError('الملف أكبر من 15 ميجا. ارفعه على Google Drive وحط الرابط بدله.');
  const id = rid(24), fname = String(name || 'file').replace(/[\u0000-\u001f"\\/]/g, ' ').trim().slice(0, 120) || 'file';
  await env.DB.batch(fileStatements(env, store, id, safeMime(m[1]), fname, bytes));
  return { name: fname, url: '/f/' + id };
}
async function serveFile(env, id, request) {
  if (!/^[a-z0-9]{10,40}$/.test(id)) return new Response('Not found', { status: 404 });
  const f = await env.DB.prepare('SELECT * FROM files WHERE id = ?').bind(id).first();
  if (!f) return new Response('Not found', { status: 404 });
  const parts = await env.DB.prepare('SELECT data FROM file_parts WHERE id = ? ORDER BY n').bind(id).all();
  const chunks = (parts.results || []).map((p) => new Uint8Array(p.data));
  const body = new Uint8Array(chunks.reduce((m, c) => m + c.length, 0));
  let off = 0; for (const c of chunks) { body.set(c, off); off += c.length; }
  const url = new URL(request.url);
  const headers = { 'content-type': f.mime, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox" };
  if (url.searchParams.has('dl') || !INLINE_MIME.has(f.mime)) headers['content-disposition'] = "attachment; filename*=UTF-8''" + encodeURIComponent(f.name || 'file');
  return new Response(body, { headers });
}

// ---------------- catalog cache ----------------
const cacheKey = (slug) => new Request('https://jisr-cache.internal/catalog/' + slug);
async function cacheGet(slug) { try { const r = await caches.default.match(cacheKey(slug)); return r ? r.text() : null; } catch (e) { return null; } }
async function cachePut(slug, text) { try { await caches.default.put(cacheKey(slug), new Response(text, { headers: { 'cache-control': 'max-age=300' } })); } catch (e) { } }
async function cacheDrop(slug) { try { await caches.default.delete(cacheKey(slug)); } catch (e) { } }

// ---------------- login throttle ----------------
async function throttleCheck(env, k) {
  const r = await env.DB.prepare('SELECT until FROM logins WHERE k = ?').bind(k).first();
  if (r && r.until > Date.now()) throw new UserError('محاولات كثيرة، حاول بعد ' + Math.ceil((r.until - Date.now()) / 60000) + ' دقيقة');
}
async function throttleFail(env, k) {
  await env.DB.prepare(`INSERT INTO logins (k, fails, until) VALUES (?, 1, 0)
    ON CONFLICT(k) DO UPDATE SET fails = fails + 1, until = CASE WHEN fails + 1 >= 5 THEN ? ELSE until END`).bind(k, Date.now() + 15 * 60000).run();
}
async function throttleClear(env, k) { await env.DB.prepare('DELETE FROM logins WHERE k = ?').bind(k).run(); }

// ---------------- store API ----------------
// ---------- new-order email (sent through the owner's Google Apps Script relay) ----------
function storeLink(env, st) {
  const root = String(env.ROOT_DOMAIN || '');
  return root ? 'https://' + st.slug + '.' + root : 'https://jisr-platform.assasoman7.workers.dev/s/' + st.slug;
}
function hEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
function optText(o) {
  if (!o) return '';
  if (Array.isArray(o)) return o.join('، ');
  if (typeof o === 'object') return Object.keys(o).map((k) => k + ': ' + (Array.isArray(o[k]) ? o[k].join('، ') : o[k])).filter((x) => !/: $/.test(x)).join(' · ');
  return String(o);
}
function orderMail(env, st, s, o) {
  const cur = s.currency || 'ر.ع', f = (n) => Number(n || 0).toFixed(3).replace(/\.?0+$/, '');
  const rows = (o.items || []).map((it) => '<tr><td style="padding:6px 0">' + hEsc(it.name) + (optText(it.opts) ? '<br><small style="color:#777">' + hEsc(optText(it.opts)) + '</small>' : '') + '</td><td style="padding:6px 8px;text-align:center">×' + hEsc(it.qty) + '</td><td style="padding:6px 0;text-align:left">' + f(it.total != null ? it.total : (it.price || 0) * (it.qty || 1)) + '</td></tr>').join('');
  const admin = storeLink(env, st) + '/admin#orders';
  const html = '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:520px;margin:auto;color:#1c2a2e">' +
    '<h2 style="margin:0 0 6px">طلب جديد #' + hEsc(o.no) + '</h2><p style="margin:0 0 14px;color:#666">' + hEsc(s.name || st.name) + ' · ' + hEsc(o.date) + '</p>' +
    '<p style="margin:0"><b>' + hEsc(o.name) + '</b> · <span dir="ltr">' + hEsc(o.phone) + '</span></p>' +
    (o.region || o.address ? '<p style="margin:4px 0 0;color:#555">' + hEsc([o.region, o.address].filter(Boolean).join(' - ')) + '</p>' : '') +
    '<table style="width:100%;border-collapse:collapse;margin:14px 0;border-top:1px solid #eee;border-bottom:1px solid #eee">' + rows + '</table>' +
    (o.discount ? '<p style="margin:2px 0">الخصم: ' + f(o.discount) + ' ' + cur + '</p>' : '') +
    (o.delivery ? '<p style="margin:2px 0">التوصيل: ' + f(o.delivery) + ' ' + cur + '</p>' : '') +
    '<p style="margin:6px 0;font-size:18px"><b>الإجمالي: ' + f(o.total) + ' ' + cur + '</b></p>' +
    '<p style="margin:2px 0;color:#555">الدفع: ' + hEsc(o.pay) + '</p>' +
    (o.note ? '<p style="margin:8px 0;background:#f6f3ec;padding:8px;border-radius:6px">ملاحظة: ' + hEsc(o.note) + '</p>' : '') +
    '<p style="margin:18px 0"><a href="' + admin + '" style="background:#1c2a2e;color:#fff;padding:11px 20px;border-radius:8px;text-decoration:none">افتح الطلب في لوحة التحكم</a></p>' +
    '<p style="color:#999;font-size:12px">جسر عُمان · jisroman.com</p></div>';
  return { to: String(s.email).trim(), subject: 'طلب جديد #' + o.no + ' - ' + (s.name || st.name) + ' (' + f(o.total) + ' ' + cur + ')', html };
}
async function sendMail(env, m) {
  try {
    await fetch(env.MAIL_HOOK, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ secret: env.MAIL_SECRET || '', to: m.to, subject: m.subject, html: m.html, name: 'جسر عُمان' }), redirect: 'follow' });
  } catch (e) { }
}

async function storeApi(env, p, ctx) {
  const a = String(p.a || '');
  const st = await getStore(env, String(p.store || ''));
  if (!st) throw new UserError('المتجر غير موجود');
  const plan = planOf(st), active = isActive(st);
  const has = (f) => plan.features.includes(f);

  if (a === 'login') {
    const tk = 'store:' + st.slug;
    await throttleCheck(env, tk);
    if (await checkPass(p.pass, st.pass)) { await throttleClear(env, tk); return { token: await storeToken(env, st) }; }
    if (planOf(st).features.includes('staff')) {
      const rows = (await env.DB.prepare('SELECT * FROM staff WHERE store = ?').bind(st.slug).all()).results || [];
      for (const m of rows) if (await checkPass(p.pass, m.pass)) { await throttleClear(env, tk); return { token: await staffToken(env, st, m) }; }
    }
    await throttleFail(env, tk); throw new UserError('كلمة المرور غير صحيحة');
  }

  const isPub = !!Core.PUB[a], isAdm = !!Core.ADM[a] || ['upload', 'uploadFile', 'passChange', 'presets', 'applyPreset', 'staffList', 'staffSave', 'staffDelete'].includes(a);
  if (!isPub && !isAdm) throw new UserError('طلب غير معروف');

  if (isPub && !active) throw new UserError('المتجر متوقف مؤقتًا');
  let who = null;
  if (isAdm) {
    who = await whoIs(env, st, p.token);
    if (!who) throw new UserError('سجّل الدخول', { auth: true });
    if (who.role === 'staff' && !STAFF_OK.has(a)) throw new UserError('هذي الصفحة لصاحب المتجر فقط');
    if (!active && !READ_ONLY.has(a)) throw new UserError('انتهى اشتراك المتجر، تواصل مع جسر عُمان للتجديد');
  }

  if (a === 'catalog') {
    const hit = await cacheGet(st.slug);
    if (hit) return JSON.parse(hit);
  }
  if (a === 'passChange') {
    if (String(p.pass || '').length < 6) throw new UserError('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
    const pass = await hashPass(String(p.pass));
    await env.DB.prepare('UPDATE stores SET pass = ? WHERE slug = ?').bind(pass, st.slug).run();
    return { token: await storeToken(env, { ...st, pass }) };
  }
  if (a === 'upload') return saveImage(env, st.slug, p.data);
  if (a === 'presets') return presetList();
  if (a === 'staffList') return ((await env.DB.prepare('SELECT id, name, created FROM staff WHERE store = ? ORDER BY created').bind(st.slug).all()).results || []);
  if (a === 'staffSave') {
    if (!has('staff')) throw new UserError('حسابات الموظفين متاحة في الباقة المتقدمة');
    const name = cleanStr(p.name, 40), pass = String(p.pass || '');
    if (!name) throw new UserError('اكتب اسم الموظف');
    if (pass.length < 6) throw new UserError('كلمة المرور 6 أحرف على الأقل');
    if (await checkPass(pass, st.pass)) throw new UserError('استخدم كلمة مرور غير كلمة مرورك');
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM staff WHERE store = ?').bind(st.slug).first();
    if (n && n.n >= 10) throw new UserError('الحد الأعلى 10 موظفين');
    await env.DB.prepare('INSERT INTO staff (id, store, name, pass, created) VALUES (?, ?, ?, ?, ?)').bind(rid(12), st.slug, name, await hashPass(pass), nowStr()).run();
    return true;
  }
  if (a === 'staffDelete') { await env.DB.prepare('DELETE FROM staff WHERE id = ? AND store = ?').bind(String(p.id || ''), st.slug).run(); return true; }
  if (a === 'uploadFile') return saveDigital(env, st.slug, p.name, p.data);
  if (a === 'applyPreset') {
    if (!PRESETS[p.kind]) throw new UserError('اختر نوع المشروع');
    await applyPreset(env, st.slug, p.kind, { look: !!p.look, cats: false });
    ctx.waitUntil(cacheDrop(st.slug));
    return true;
  }

  // feature checks
  if ((a === 'couponSave' || a === 'couponDelete') && !has('coupons')) throw new UserError('الكوبونات متاحة في الباقة الاحترافية');

  const db = await openDb(env, st.slug, NEED[a] || TABLES);
  if ((NEED[a] || TABLES).includes('settings')) {
    if (!db.all('settings').length) {
      Core.seedIfEmpty(db);
      Core.ADM.settingsSave(db, { settings: { name: st.name } });
    }
  }
  if (a === 'productSave' && plan.maxProducts && !(p.product && p.product.id) && db.all('products').length >= plan.maxProducts) {
    throw new UserError('وصلت للحد الأعلى (' + plan.maxProducts + ' منتج) في باقتك. رقّ الباقة لإضافة المزيد.');
  }
  if (a === 'settingsSave' && p.settings) {
    for (const k of Object.keys(p.settings)) if (FEATURE_SETTINGS[k] && !has(FEATURE_SETTINGS[k])) delete p.settings[k];
    if ('layout' in p.settings) p.settings.layout = cleanLayout(p.settings.layout, has);
    if ('font' in p.settings && !FONTS.has(p.settings.font)) delete p.settings.font;
    if ('theme' in p.settings && !THEMES.has(p.settings.theme)) delete p.settings.theme;
    if ('shape' in p.settings && !SHAPES.has(p.settings.shape)) delete p.settings.shape;
  }

  const pending = [], mails = [];
  const coreEnv = {
    notify(s, o) { if (s && s.email && env.MAIL_HOOK) mails.push(orderMail(env, st, s, o)); },
    now: nowStr, today: () => today(), dayOffset: (n) => today(n), has,
    saveFile(name, mime, b64) {
      const id = rid(24);
      pending.push(...fileStatements(env, st.slug, id, safeMime(mime), String(name || 'file').slice(0, 120), b64ToBytes(b64)));
      return { name, url: '/f/' + id };
    },
    saveUV(no, files) {
      return files.map((f) => {
        const id = rid(24);
        pending.push(...fileStatements(env, st.slug, id, f.mime || 'image/png', f.name, b64ToBytes(f.data)));
        return { name: f.name, url: '/f/' + id };
      });
    },
  };
  const fn = Core.PUB[a] || Core.ADM[a];
  let out = fn(db, p, coreEnv);

  for (let i = 0; i < pending.length; i += 40) await env.DB.batch(pending.slice(i, i + 40));
  const changed = await db.commit();
  if (changed && a !== 'catalog') ctx.waitUntil(cacheDrop(st.slug));
  for (const m of mails) ctx.waitUntil(sendMail(env, m));

  if (a === 'catalog') {
    out.features = plan.features;
    ctx.waitUntil(cachePut(st.slug, JSON.stringify(out)));
  }
  if (a === 'settings' || a === 'settingsSave') out = { ...out, _plan: planInfo(st), _slug: st.slug, _role: who ? who.role : 'owner', _who: who && who.name ? who.name : '' };
  return out;
}

// ---------------- owner (platform) API ----------------
function cleanStr(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n); }
async function ownerApi(env, p) {
  const a = String(p.a || '');
  if (a === 'ownerLogin') {
    await throttleCheck(env, 'owner');
    if (!env.MASTER_KEY || !safeEq(String(p.pass || ''), env.MASTER_KEY)) { await throttleFail(env, 'owner'); throw new UserError('كلمة المرور غير صحيحة'); }
    await throttleClear(env, 'owner');
    return { token: await ownerToken(env) };
  }
  if (!p.token || !safeEq(p.token, await ownerToken(env))) throw new UserError('سجّلي الدخول', { auth: true });

  if (a === 'ownerList') {
    const stores = (await env.DB.prepare('SELECT slug, name, plan, status, expires, owner, phone, domain, note, created FROM stores ORDER BY created DESC').all()).results || [];
    const counts = (await env.DB.prepare("SELECT store, tbl, COUNT(*) AS n FROM rows WHERE tbl IN ('orders','products') GROUP BY store, tbl").all()).results || [];
    const pays = (await env.DB.prepare('SELECT store, SUM(amount) AS total FROM payments GROUP BY store').all()).results || [];
    const c = {}; counts.forEach((r) => { (c[r.store] = c[r.store] || {})[r.tbl] = r.n; });
    const pm = {}; pays.forEach((r) => { pm[r.store] = r.total; });
    const month = today().slice(0, 7);
    const monthPaid = (await env.DB.prepare('SELECT SUM(amount) AS t FROM payments WHERE substr(date,1,7) = ?').bind(month).first()) || {};
    return {
      plans: Object.fromEntries(Object.entries(PLANS).map(([k, v]) => [k, { label: v.label, maxProducts: v.maxProducts, features: v.features.map((f) => FEATURE_NAMES[f] || f) }])),
      today: today(), monthPaid: monthPaid.t || 0, root: String(env.ROOT_DOMAIN || ''), presets: presetList(),
      stores: stores.map((s) => ({ ...s, active: isActive(s), info: planInfo(s), orders: (c[s.slug] || {}).orders || 0, products: (c[s.slug] || {}).products || 0, paid: pm[s.slug] || 0 })),
    };
  }
  if (a === 'ownerCreate') {
    const slug = cleanStr(p.slug, 30).toLowerCase(), name = cleanStr(p.name, 60);
    if (!SLUG_RE.test(slug) || RESERVED.has(slug)) throw new UserError('رابط المتجر: حروف إنجليزية صغيرة وأرقام وشرطة فقط');
    if (!name) throw new UserError('اكتبي اسم المتجر');
    if (String(p.pass || '').length < 6) throw new UserError('كلمة مرور المتجر 6 أحرف على الأقل');
    if (await getStore(env, slug)) throw new UserError('هذا الرابط مستخدم، اختاري غيره');
    // a free trial runs for two weeks; otherwise the store is paid by the year
    const trial = p.months === 'trial';
    const months = trial ? 0 : Math.max(0, Math.min(36, parseInt(p.months, 10) || 0));
    const expires = trial ? today(TRIAL_DAYS) : months ? addMonths('', months) : cleanStr(p.expires, 10);
    await env.DB.prepare('INSERT INTO stores (slug, name, plan, status, expires, pass, owner, phone, note, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(slug, name, 'jisr', 'active', expires, await hashPass(String(p.pass)), cleanStr(p.owner, 60), cleanStr(p.phone, 20), cleanStr(p.note, 300), nowStr()).run();
    if (Number(p.amount) > 0) await env.DB.prepare('INSERT INTO payments (id, store, amount, months, date, note) VALUES (?, ?, ?, ?, ?, ?)').bind(rid(12), slug, Number(p.amount), months, today(), 'اشتراك أول').run();
    await applyPreset(env, slug, PRESETS[p.kind] ? p.kind : 'shop', { name });
    return { slug };
  }
  const st = await getStore(env, String(p.slug || ''));
  if (!st) throw new UserError('المتجر غير موجود');
  if (a === 'ownerUpdate') {
    const f = p.store || {};
    const plan = 'jisr';
    const status = f.status === 'suspended' ? 'suspended' : 'active';
    const expires = /^\d{4}-\d{2}-\d{2}$/.test(f.expires || '') || f.expires === '' ? f.expires : st.expires;
    const domain = cleanStr(f.domain, 100).toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    await env.DB.prepare('UPDATE stores SET name = ?, plan = ?, status = ?, expires = ?, owner = ?, phone = ?, domain = ?, note = ? WHERE slug = ?')
      .bind(cleanStr(f.name, 60) || st.name, plan, status, expires, cleanStr(f.owner, 60), cleanStr(f.phone, 20), domain, cleanStr(f.note, 300), st.slug).run();
    await cacheDrop(st.slug);
    return true;
  }
  if (a === 'ownerRenew') {
    const months = Math.max(1, Math.min(36, parseInt(p.months, 10) || 12));
    const expires = addMonths(st.expires, months);
    await env.DB.prepare("UPDATE stores SET expires = ?, status = 'active' WHERE slug = ?").bind(expires, st.slug).run();
    await env.DB.prepare('INSERT INTO payments (id, store, amount, months, date, note) VALUES (?, ?, ?, ?, ?, ?)').bind(rid(12), st.slug, Number(p.amount) || 0, months, today(), cleanStr(p.note, 200) || 'تجديد').run();
    await cacheDrop(st.slug);
    return { expires };
  }
  if (a === 'ownerPass') {
    if (String(p.pass || '').length < 6) throw new UserError('كلمة المرور 6 أحرف على الأقل');
    await env.DB.prepare('UPDATE stores SET pass = ? WHERE slug = ?').bind(await hashPass(String(p.pass)), st.slug).run();
    return true;
  }
  if (a === 'ownerPayments') {
    return (await env.DB.prepare('SELECT * FROM payments WHERE store = ? ORDER BY date DESC').bind(st.slug).all()).results || [];
  }
  throw new UserError('طلب غير معروف');
}

// ---------------- installable admin (PWA) ----------------
function adminManifest(st, base) {
  const m = { name: 'لوحة ' + st.name, short_name: String(st.name).slice(0, 12), description: 'لوحة تحكم متجر ' + st.name + ' على جسر عُمان',
    lang: 'ar', dir: 'rtl', start_url: base + 'admin', scope: base + 'admin', display: 'standalone', orientation: 'portrait',
    background_color: '#F6F7F7', theme_color: '#12344D',
    icons: [{ src: '/app/icons/jisr-192.png', sizes: '192x192', type: 'image/png' }, { src: '/app/icons/jisr-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/app/icons/jisr-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] };
  return new Response(JSON.stringify(m), { headers: { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'no-cache' } });
}
const ADMIN_SW = `const OFF='<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>لا يوجد اتصال</title><body style="font-family:system-ui;display:grid;place-items:center;min-height:100vh;margin:0;background:#F6F7F7;color:#12344D;text-align:center"><div><h2>ما فيه اتصال بالإنترنت</h2><p>تأكد من الاتصال وحاول مرة ثانية.</p><button onclick="location.reload()" style="font:inherit;padding:10px 22px;border:0;border-radius:12px;background:#12344D;color:#fff">إعادة المحاولة</button></div></body></html>';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.mode!=='navigate')return;e.respondWith(fetch(e.request).catch(()=>new Response(OFF,{headers:{'content-type':'text/html; charset=utf-8'}})));});`;
function adminSw(base) {
  return new Response(ADMIN_SW, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache', 'service-worker-allowed': base + 'admin' } });
}

// ---------------- pages ----------------
async function storePage(env, request, st, isAdmin, base) {
  const url = new URL(request.url);
  const tpl = await env.ASSETS.fetch(new Request(new URL(isAdmin ? '/tpl/admin.html' : '/tpl/store.html', url)));
  if (!tpl.ok) return new Response('Template missing', { status: 500 });
  let html = await tpl.text();
  if (!isAdmin && !isActive(st)) {
    html = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + htmlEsc(st.name) + '</title>' +
      '<body style="font-family:system-ui;display:grid;place-items:center;min-height:100vh;margin:0;background:#f6f7f7;color:#222;text-align:center"><div><h1 style="font-size:26px">' + htmlEsc(st.name) + '</h1><p>المتجر متوقف مؤقتًا، نرجع قريب.</p></div></body></html>';
    return new Response(html, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
  }
  const cfg = '{store:' + jsStr(st.slug) + ',name:' + jsStr(st.name) + ',home:' + jsStr(base) + ',admin:' + jsStr(base + 'admin') + '}';
  html = html.split('{{NAME}}').join(htmlEsc(st.name)).split('{{CFG}}').join(cfg).split('{{BASE}}').join(htmlEsc(base));
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

const CORE_JS = 'window.JisrCore=' + JSON.stringify({ STATUSES: Core.STATUSES, REGIONS: Core.REGIONS }) + ';';

async function handleApi(request, env, ctx) {
  if (request.method !== 'POST') return json({ ok: false, error: 'POST only' }, 405);
  const len = Number(request.headers.get('content-length') || 0);
  if (len > 25_000_000) return json({ ok: false, error: 'حجم الطلب كبير' }, 413);
  let p;
  try { p = await request.json(); } catch (e) { return json({ ok: false, error: 'طلب غير صالح' }, 400); }
  try {
    const data = String(p.a || '').startsWith('owner') ? await ownerApi(env, p) : await storeApi(env, p, ctx);
    return json({ ok: true, data });
  } catch (e) {
    // store-engine messages are written in Arabic for the customer; anything else is a bug
    if (e instanceof UserError || /[\u0600-\u06FF]/.test(String((e && e.message) || ''))) {
      return json({ ok: false, error: e.message || 'حدث خطأ', auth: !!e.auth });
    }
    console.error(e);
    return json({ ok: false, error: 'حدث خطأ في الخادم' }, 500);
  }
}

export default {
  async fetch(request, env, ctx) {
    await ensureSchema(env);
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();
    const path = url.pathname;
    const root = String(env.ROOT_DOMAIN || '').toLowerCase();

    if (path === '/api') return handleApi(request, env, ctx);
    if (path === '/app/core.js') return new Response(CORE_JS, { headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'public, max-age=300' } });
    let m = path.match(/^\/f\/([a-z0-9]+)$/);
    if (m) return serveFile(env, m[1], request);
    if (path.startsWith('/tpl/')) return new Response('Not found', { status: 404 });
    if (/^\/(app|owner)\//.test(path)) return env.ASSETS.fetch(request);

    // 1) store on a subdomain of the platform domain, or on its own domain
    let st = null;
    if (root && host.endsWith('.' + root)) {
      const sub = host.slice(0, -(root.length + 1));
      if (sub !== 'www') {
        st = await getStore(env, sub);
        if (!st) return new Response('المتجر غير موجود', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
      }
    } else if (root && host !== root && !host.endsWith('.workers.dev') && host !== 'localhost' && host !== '127.0.0.1') {
      st = await env.DB.prepare('SELECT * FROM stores WHERE domain = ?').bind(host.replace(/^www\./, '')).first();
      st = null; // stores live only on jisroman.com subdomains
    }
    if (st) {
      if (path === '/admin' || path === '/admin/') return storePage(env, request, st, true, '/');
      if (path === '/admin.webmanifest') return adminManifest(st, '/');
      if (path === '/admin-sw.js') return adminSw('/');
      if (path === '/' || path === '') return storePage(env, request, st, false, '/');
      return env.ASSETS.fetch(request);
    }

    // 2) store by path: /s/<slug>/ and /s/<slug>/admin
    m = path.match(/^\/s\/([a-z0-9-]{1,30})\/(admin\.webmanifest|admin-sw\.js)$/);
    if (m) {
      const s3 = await getStore(env, m[1]);
      if (!s3) return new Response('Not found', { status: 404 });
      return m[2] === 'admin-sw.js' ? adminSw('/s/' + m[1] + '/') : adminManifest(s3, '/s/' + m[1] + '/');
    }
    m = path.match(/^\/s\/([a-z0-9-]{1,30})(\/admin)?\/?$/);
    if (m) {
      const s2 = await getStore(env, m[1]);
      if (!s2) return new Response('المتجر غير موجود', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
      if (!m[2] && !path.endsWith('/')) return Response.redirect(url.origin + '/s/' + m[1] + '/', 301);
      return storePage(env, request, s2, !!m[2], '/s/' + m[1] + '/');
    }

    // 3) platform pages
    if (path === '/owner') return Response.redirect(url.origin + '/owner/', 301);
    return env.ASSETS.fetch(request);
  },
};
