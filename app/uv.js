/* طباعة UV: ترتيب التصاميم على صفحة A4/A3 بدقة 300 DPI (محرك مشترك للمتجر والأدمن).
   مأخوذ من صفحة مطبعة القيصر في أساس عُمان، بدون اعتماد على مكتبات خارجية. */
(function () {
  var MARGIN = 6, GAP = 3, DPI = 300, MM = DPI / 25.4;

  function canvas(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function loadImg(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); }
  function hasAlpha(c) { var d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (var i = 3; i < d.length; i += 16) if (d[i] < 250) return true; return false; }

  // يشيل الخلفية البيضا اللي تطوّق التصميم (إذا ما فيه شفافية أصلاً)
  function removeWhite(c) {
    var w = c.width, h = c.height, x = c.getContext('2d'), im = x.getImageData(0, 0, w, h), d = im.data, seen = new Uint8Array(w * h), st = [];
    function white(p) { var i = p * 4; return d[i + 3] > 0 && d[i] > 232 && d[i + 1] > 232 && d[i + 2] > 232; }
    for (var i = 0; i < w; i++) { st.push(i, (h - 1) * w + i); }
    for (var j = 0; j < h; j++) { st.push(j * w, j * w + w - 1); }
    while (st.length) {
      var p = st.pop(); if (seen[p]) continue; seen[p] = 1; if (!white(p)) continue; d[p * 4 + 3] = 0;
      var px = p % w, py = (p / w) | 0;
      if (px > 0) st.push(p - 1); if (px < w - 1) st.push(p + 1); if (py > 0) st.push(p - w); if (py < h - 1) st.push(p + w);
    }
    x.putImageData(im, 0, 0);
  }
  function trim(c) {
    var w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, a = w, b = h, e = -1, f = -1;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 12) { if (x < a) a = x; if (x > e) e = x; if (y < b) b = y; if (y > f) f = y; }
    if (e < 0) return c;
    var o = canvas(e - a + 1, f - b + 1); o.getContext('2d').drawImage(c, a, b, o.width, o.height, 0, 0, o.width, o.height); return o;
  }

  // فحص الحدة: هل الصورة مكبّرة من صورة أصغر (مبكسلة)؟ يرجع 1 أو 1/2 أو 1/3 أو 1/4
  function sharpness(c) {
    var W = c.width, H = c.height, cw = Math.min(W, 400), ch = Math.min(H, 400), X0 = (W - cw) >> 1, Y0 = (H - ch) >> 1;
    if (cw < 24 || ch < 24) return 1;
    var g = c.getContext('2d').getImageData(X0, Y0, cw, ch).data, N = cw * ch, L = new Float32Array(N), A = new Uint8Array(N);
    for (var i = 0; i < N; i++) { L[i] = .3 * g[i * 4] + .59 * g[i * 4 + 1] + .11 * g[i * 4 + 2]; A[i] = g[i * 4 + 3] > 200 ? 1 : 0; }
    var E = 0, n = 0;
    for (var y = 0; y < ch - 1; y++) for (var x = 0; x < cw - 1; x++) { var k = y * cw + x; if (A[k] && A[k + 1] && A[k + cw]) { E += Math.abs(L[k] - L[k + 1]) + Math.abs(L[k] - L[k + cw]); n++; } }
    if (n < 500 || E / n < 1.5) return 1;
    E /= n; var TH = { 2: .29, 3: .36, 4: .42 }, f = 1;
    [2, 3, 4].forEach(function (kk) {
      var t = canvas(Math.max(1, Math.round(cw / kk)), Math.max(1, Math.round(ch / kk))), tx = t.getContext('2d');
      tx.imageSmoothingQuality = 'high'; tx.drawImage(c, X0, Y0, cw, ch, 0, 0, t.width, t.height);
      var u = canvas(cw, ch), ux = u.getContext('2d'); ux.imageSmoothingQuality = 'high'; ux.drawImage(t, 0, 0, cw, ch);
      var q = ux.getImageData(0, 0, cw, ch).data, dd0 = 0, m0 = 0;
      for (var i2 = 0; i2 < N; i2++) if (A[i2]) { dd0 += Math.abs(L[i2] - (.3 * q[i2 * 4] + .59 * q[i2 * 4 + 1] + .11 * q[i2 * 4 + 2])); m0++; }
      var best = dd0 / m0;
      for (var oy = 0; oy < kk; oy++) for (var ox = 0; ox < kk; ox++) {
        var dd = 0, mm = 0;
        for (var yy = 0; yy < ch; yy++) { var sy = Math.max(0, Math.floor((yy - oy) / kk) * kk + oy); for (var xx = 0; xx < cw; xx++) { var idx = yy * cw + xx; if (!A[idx]) continue; var sx = Math.max(0, Math.floor((xx - ox) / kk) * kk + ox); dd += Math.abs(L[idx] - L[sy * cw + sx]); mm++; } }
        if (mm) best = Math.min(best, dd / mm);
      }
      if (best / E < TH[kk]) f = 1 / kk;
    });
    return f;
  }

  // ضغط JPEG قوي (مربعات 8×8 واضحة)
  function blockiness(c) {
    var W = c.width, H = c.height, cw = Math.min(W, 400), ch = Math.min(H, 400), X0 = (W - cw) >> 1, Y0 = (H - ch) >> 1;
    if (cw < 64 || ch < 64) return 1;
    var g = c.getContext('2d').getImageData(X0, Y0, cw, ch).data;
    function L(x, y) { var i = (y * cw + x) * 4; return g[i + 3] > 200 ? .3 * g[i] + .59 * g[i + 1] + .11 * g[i + 2] : -1; }
    var col = new Float64Array(8), cn = new Float64Array(8);
    for (var y = 0; y < ch; y++) for (var x = 0; x < cw - 1; x++) { var a = L(x, y), b = L(x + 1, y); if (a < 0 || b < 0) continue; var d = Math.abs(a - b); if (d > 40) continue; col[x % 8] += d; cn[x % 8]++; }
    var v = [], i3; for (i3 = 0; i3 < 8; i3++) v.push(cn[i3] ? col[i3] / cn[i3] : 0);
    var mx = Math.max.apply(null, v), rest = (v.reduce(function (p, q) { return p + q; }, 0) - mx) / 7;
    return rest > 0 ? mx / rest : 1;
  }

  // تحسين تلقائي: تباين وتشبّع وحدّة خفيفة
  function boxBlur(src, w, h, r) {
    var tmp = new Float32Array(w * h), out = new Float32Array(w * h), n = 2 * r + 1, x, y, s, o;
    for (y = 0; y < h; y++) { s = 0; o = y * w; for (x = -r; x <= r; x++) s += src[o + Math.min(w - 1, Math.max(0, x))]; for (x = 0; x < w; x++) { tmp[o + x] = s / n; s += src[o + Math.min(w - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; } }
    for (x = 0; x < w; x++) { s = 0; for (y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x]; for (y = 0; y < h; y++) { out[y * w + x] = s / n; s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
    return out;
  }
  function enhance(c, o) {
    var w = c.width, h = c.height; if (w * h > 16e6) return c;
    var x = c.getContext('2d'), im = x.getImageData(0, 0, w, h), d = im.data, N = w * h;
    var con = o.con || 1, sat = o.sat || 1, amt = o.amt || 0, r = o.r || 1, Lb = null;
    if (amt > 0) { var L = new Float32Array(N); for (var i = 0; i < N; i++) L[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; Lb = [L, boxBlur(L, w, h, r)]; }
    for (i = 0; i < N; i++) {
      var j = i * 4; if (d[j + 3] < 8) continue;
      var R = d[j], G = d[j + 1], B = d[j + 2];
      if (Lb) { var k = amt * (Lb[0][i] - Lb[1][i]); R += k; G += k; B += k; }
      var Y = .299 * R + .587 * G + .114 * B; R = Y + (R - Y) * sat; G = Y + (G - Y) * sat; B = Y + (B - Y) * sat;
      d[j] = (R - 128) * con + 128; d[j + 1] = (G - 128) * con + 128; d[j + 2] = (B - 128) * con + 128;
    }
    x.putImageData(im, 0, 0); return c;
  }

  // تكبير على مراحل (أفضل من تكبير مرة وحدة) + حدّة خفيفة
  function upscale(d, hpx) {
    var c = d.c; if (!c || c.height >= hpx * .95) return c;
    hpx = Math.min(hpx, Math.max(c.height, 6000));
    if (d._hi && d._hi.k === hpx) return d._hi.c;
    var cur = c;
    while (cur.height < hpx) {
      var nh = Math.min(hpx, cur.height * 2), nw = Math.round(c.width * nh / c.height), t = canvas(nw, nh), tx = t.getContext('2d');
      tx.imageSmoothingEnabled = true; tx.imageSmoothingQuality = 'high'; tx.drawImage(cur, 0, 0, nw, nh); cur = t;
    }
    var sc = hpx / c.height;
    if (d.enh !== false) enhance(cur, { amt: .8, r: Math.max(1, Math.min(4, Math.round(sc / 1.5))) });
    d._hi = { k: hpx, c: cur }; return cur;
  }

  // تحضير تصميم: يشيل الخلفية (إذا لازم)، يقص الفراغ، يحسّن، ويحسب الجودة
  function prepare(src, heightCm, name) {
    return loadImg(src).then(function (img) {
      var MAX = 2000, s = Math.min(1, MAX / Math.max(img.width, img.height));
      var c = canvas(img.width * s, img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      var auto = !hasAlpha(c); if (auto) removeWhite(c);
      var t = trim(c), ce = canvas(t.width, t.height); ce.getContext('2d').drawImage(t, 0, 0);
      try { enhance(ce, { con: 1.08, sat: 1.15, amt: .35, r: 1 }); } catch (e) { }
      var sf = sharpness(t), jb = sf < 1 ? 1 : blockiness(t);
      return { name: name || 'تصميم', h: heightCm || 3.5, n: 0, c: ce, raw: t, ce: ce, enh: true, sk: s, sf: sf, jb: jb, _hi: null };
    });
  }

  // جودة التصميم بالارتفاع المطلوب: DPI فعلي ومستوى التنبيه
  function quality(d) {
    if (!d.c || !(d.h > 0)) return null;
    var px = d.sf < 1 ? d.c.height * d.sf : d.c.height / (d.sk || 1), dpi = px / (d.h / 2.54), maxH = Math.floor(px / 150 * 2.54 * 10) / 10;
    var lvl = dpi >= 150 ? 'ok' : dpi >= 100 ? 'mid' : 'bad', jpg = (d.jb || 1) >= 1.5;
    if ((d.jb || 1) >= 1.6) lvl = 'bad'; else if (jpg && lvl === 'ok') lvl = 'mid';
    return { dpi: dpi, lvl: lvl, maxH: maxH, jpg: jpg };
  }

  // ترتيب: كل صف تصميم، والفراغ يتعبى بالتصاميم
  function pack(items, PW, PH) {
    var inner = PW - 2 * MARGIN, out = [], E = 0.01, miss = {};
    function dims(d) { var h = d.h * 10; return { h: h, w: h * d.c.width / d.c.height }; }
    function put(d, x, y, w, h) { out.push({ d: d, x: x, y: y, w: w, h: h }); }
    var rects = [], y = MARGIN;
    items.filter(function (d) { return d.n > 0; }).forEach(function (d) {
      var dm = dims(d), h = dm.h, w = dm.w, left = d.n;
      if (w > inner + E) { miss[d.name] = left; return; }
      while (left > 0 && y + h <= PH - MARGIN + E) {
        var cols = Math.max(1, Math.floor((inner + GAP + E) / (w + GAP))), m = Math.min(cols, left), rw = m * w + (m - 1) * GAP, x0 = MARGIN + inner - rw;
        for (var i = 0; i < m; i++) put(d, x0 + i * (w + GAP), y, w, h);
        left -= m; if (inner - rw - GAP > E) rects.push({ x: MARGIN, y: y, w: inner - rw - GAP, h: h }); y += h + GAP;
      }
      if (left > 0) miss[d.name] = left;
    });
    rects.push({ x: MARGIN, y: y, w: inner, h: PH - MARGIN - y });
    var auto = items.filter(function (d) { return !(d.n > 0); }), ac = 0;
    function fill(r) {
      if (r.w <= E || r.h <= E || !auto.length) return;
      var yy = r.y;
      function fits(d, w, h) { var s = dims(d); return s.w <= w + E && s.h <= h + E; }
      while (true) {
        var pick = null;
        for (var k = 0; k < auto.length; k++) { var d = auto[(ac + k) % auto.length]; if (fits(d, r.w, r.y + r.h - yy)) { pick = d; ac = (ac + k + 1) % auto.length; break; } }
        if (!pick) break;
        var dm2 = dims(pick), rowH = dm2.h, w2 = dm2.w, cols2 = Math.max(1, Math.floor((r.w + GAP + E) / (w2 + GAP)));
        var x = r.x + r.w;
        for (var i2 = 0; i2 < cols2; i2++) { x -= w2; put(pick, x, yy, w2, rowH); x -= GAP; }
        var guard = 0;
        while (guard++ < 200) {
          var got = false;
          for (var k2 = 0; k2 < auto.length; k2++) {
            var d2 = auto[k2], s2 = dims(d2);
            if (s2.w <= x - r.x + E && s2.h <= rowH + E) { var st = Math.max(1, Math.floor((rowH + GAP + E) / (s2.h + GAP))); x -= s2.w; for (var j = 0; j < st; j++) put(d2, x, yy + j * (s2.h + GAP), s2.w, s2.h); x -= GAP; got = true; break; }
          }
          if (!got) break;
        }
        yy += rowH + GAP;
      }
    }
    rects.forEach(fill);
    var bottom = out.reduce(function (a, p) { return Math.max(a, p.y + p.h); }, MARGIN);
    return { out: out, miss: miss, used: out.length ? Math.min(1, (bottom - MARGIN) / (PH - 2 * MARGIN)) : 0, PW: PW, PH: PH };
  }

  // صورة الصفحة بدقة الطباعة (300 DPI): PW/PH بالملّي
  function render(layout, pxPerMm) {
    var M = pxPerMm || MM;
    var cv = canvas(Math.round(layout.PW * M), Math.round(layout.PH * M)), ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.imageSmoothingQuality = 'high';
    layout.out.forEach(function (p) {
      var src = M >= MM * .9 ? upscale(p.d, Math.round(p.h * MM)) : p.d.c;
      ctx.drawImage(src, p.x * M, p.y * M, p.w * M, p.h * M);
    });
    return cv;
  }

  // ملف الصورة من base64 (للأدمن)
  function fromBase64(mime, data) { return loadImg('data:' + mime + ';base64,' + data); }

  window.UV = { SIZE_MM: { A4: [210, 297], A3: [297, 420] }, prepare: prepare, quality: quality, pack: pack, render: render, fromBase64: fromBase64, DPI: DPI };
})();
