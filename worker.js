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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();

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
