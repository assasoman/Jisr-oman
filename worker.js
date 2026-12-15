// Jisr Oman router: serves each store at <slug>.jisroman.com and at jisroman.com/<slug>/
// Every other request goes to the static site (ASSETS).
// To add a store: add one line to STORES below (slug -> display name), then deploy.

const ROOT = 'jisroman.com';
const RESERVED = new Set(['app', 'img', 'media', 'demo', 'jisr-admin', 'www']);

const STORES = {
  'alqaisar-print': 'مطبعة القيصر',
};

// Optional per-store layout (file in app/tpl/<name>.html). Stores not listed use the default layout.
const TPL = {
  'alqaisar-print': 'alqaisar',
};

const SLUG_RE = /^[a-z0-9-]{2,30}$/;

function htmlEsc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function jsEsc(s) {
  return String(s).replace(/[\\'"<>&]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
}

async function serveStore(slug, isAdmin, url, env) {
  const tplPath = isAdmin ? '/app/tpl/admin.html' : '/app/tpl/' + (TPL[slug] || 'index') + '.html';
  const tpl = await env.ASSETS.fetch(new Request(new URL(tplPath, url)));
  if (!tpl.ok) return new Response('Template missing', { status: 500 });
  const name = STORES[slug];
  let html = await tpl.text();
  html = html
    .split("demoName:'{{NAME}}'").join("demoName:'" + jsEsc(name) + "'")
    .split('{{NAME}}').join(htmlEsc(name))
    .split('{{SLUG}}').join(jsEsc(slug));
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
  });
}

// Backend proxy: the site calls /api, the Worker forwards to the Apps Script backend.
// Store catalog reads are cached for 60 seconds at Cloudflare's edge, so repeat visits load fast.
const APPS_SCRIPT = 'https://script.google.com/macros/s/AKfycbyWwptD9GuptU_EcIraBViXxzO0DXYcmmO6l5MEsZEPqtDXlqgA3uzdqMZMvIL4_K_q/exec';
const CB_RE = /^__jisr\d+[a-z0-9]+$/;

async function apiProxy(request, url) {
  const cb = url.searchParams.get('callback') || '';
  const a = url.searchParams.get('a') || '';
  const store = url.searchParams.get('store') || '';
  const jsonp = request.method === 'GET' && CB_RE.test(cb);

  if (jsonp && a === 'catalog' && SLUG_RE.test(store)) {
    const cache = typeof caches !== 'undefined' ? caches.default : null;
    const key = new Request('https://cache.jisroman.internal/catalog/' + store);
    let text = null;
    if (cache) { const hit = await cache.match(key); if (hit) text = await hit.text(); }
    if (!text) {
      const qs = new URLSearchParams(url.search);
      qs.delete('callback'); qs.delete('_');
      const r = await fetch(APPS_SCRIPT + '?' + qs.toString());
      text = await r.text();
      let ok = false; try { ok = !!JSON.parse(text).ok; } catch (e) { }
      if (ok && cache) await cache.put(key, new Response(text, { headers: { 'cache-control': 'max-age=60' } }));
      if (!ok) return new Response(cb + '(' + JSON.stringify({ ok: false, error: 'تعذّر تحميل المتجر، حاول بعد قليل' }) + ');', { headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'no-store' } });
    }
    return new Response(cb + '(' + text + ');', { headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'no-store' } });
  }

  // Everything else goes straight through to the backend, unchanged.
  const target = APPS_SCRIPT + url.search;
  const init = { method: request.method, headers: { 'content-type': request.headers.get('content-type') || 'text/plain;charset=utf-8' } };
  if (request.method === 'POST') init.body = await request.text();
  const r = await fetch(target, init);
  return new Response(r.body, { status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'application/json', 'cache-control': 'no-store' } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();

    // 0) Backend API (cached catalog reads)
    if (url.pathname === '/api') return apiProxy(request, url);

    // 1) Subdomain: <slug>.jisroman.com
    if (host.endsWith('.' + ROOT)) {
      const sub = host.slice(0, -(ROOT.length + 1));
      if (sub !== 'www' && SLUG_RE.test(sub) && STORES[sub]) {
        // Scripts, styles and images are real files: serve them as-is, not the store page.
        if (/^\/(app|img|media)\//.test(url.pathname)) return env.ASSETS.fetch(request);
        const isAdmin = url.pathname === '/admin' || url.pathname === '/admin/';
        return serveStore(sub, isAdmin, url, env);
      }
      if (sub !== 'www' && sub) {
        return new Response('Not found', { status: 404 });
      }
    }

    // 2) Path: jisroman.com/<slug>/ and jisroman.com/<slug>/admin
    const m = url.pathname.match(/^\/([a-z0-9-]{2,30})(\/admin)?\/?$/);
    if (m && !RESERVED.has(m[1]) && STORES[m[1]]) {
      return serveStore(m[1], !!m[2], url, env);
    }

    // 3) Everything else: static site
    return env.ASSETS.fetch(request);
  },
};
