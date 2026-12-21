/* Jisr Oman — client API. Uses the Apps Script backend when JISR_API is set,
   otherwise a local preview backend (data kept in this browser only). */
(function () {
  var cfg = window.JISR || {}, store = cfg.store || 'demo', API = cfg.preview ? '' : (window.JISR_API || '');
  var TK = 'jisr:' + store + ':token';
  function token() { try { return localStorage.getItem(TK) || ''; } catch (e) { return ''; } }
  function setToken(t) { try { t ? localStorage.setItem(TK, t) : localStorage.removeItem(TK); } catch (e) { } }

  // ---------- local preview backend ----------
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(d, time) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + (time ? ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) : ''); }
  var env = { now: function () { return fmt(new Date(), 1); }, today: function () { return fmt(new Date()); }, dayOffset: function (n) { return fmt(new Date(Date.now() + n * 864e5)); },
    // emails go out through the live Apps Script (apps-script/mail.gs); preview only logs them in this browser
    sendMail: function (to, subject, body, attachments) { try { var box = JSON.parse(localStorage.getItem('jisr:outbox') || '[]'); box.push({ to: to, subject: subject, files: (attachments || []).map(function (f) { return f.name + ' (' + Math.round(f.data.length * .75 / 1024) + ' KB)'; }), at: new Date().toISOString() }); localStorage.setItem('jisr:outbox', JSON.stringify(box.slice(-20))); } catch (e) { } } };
  var mem = {};
  var db = {
    all: function (t) { var k = 'jisr:' + store + ':' + t; if (!(k in mem)) { try { mem[k] = JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { mem[k] = []; } } return JSON.parse(JSON.stringify(mem[k])); },
    save: function (t, rows) { var k = 'jisr:' + store + ':' + t; mem[k] = JSON.parse(JSON.stringify(rows)); try { localStorage.setItem(k, JSON.stringify(rows)); } catch (e) { } }
  };
  function svg(c1, c2, shape) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="' + c1 + '"/>' + shape.replace(/C2/g, c2) + '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  }
  function seedDemo() {
    if (db.all('settings').length) return;
    JisrCore.seedIfEmpty(db);
    JisrCore.ADM.settingsSave(db, { settings: { name: cfg.demoName || 'متجر تجريبي', tagline: 'هذه معاينة للمتجر ولوحة التحكم', whatsapp: '96892079057', bannerTitle: 'هدايا تُفرح من تحب', bannerText: 'معاينة تجريبية لمتجر من جسر عُمان', payTransfer: 'true', transferInfo: 'بنك مسقط — الحساب: 0000 0000 0000' } });
    var cats = [['c1', 'الأكثر طلبًا'], ['c2', 'بوكسات'], ['c3', 'إضافات']];
    db.save('categories', cats.map(function (c, i) { return { id: c[0], name: c[1], sort: i + 1, hidden: false }; }));
    var box = '<rect x="90" y="150" width="220" height="170" rx="18" fill="C2"/><rect x="80" y="120" width="240" height="50" rx="14" fill="C2" opacity=".85"/><rect x="185" y="120" width="30" height="200" fill="#fff" opacity=".6"/>';
    var cup = '<path d="M120 140h160l-20 180h-120z" fill="C2"/><ellipse cx="200" cy="140" rx="80" ry="18" fill="C2" opacity=".7"/>';
    var P = [['بوكس الورد', 'c2', 12, 9.5, box, '#FBE3EA', '#E86A8E', 'بوكس هدية بتغليف أنيق مع بطاقة إهداء.', [{ name: 'اللون', values: ['وردي', 'أبيض'] }], 8],
      ['بوكس المناسبات', 'c2', 15, '', box, '#E3F3F0', '#0F9D8A', 'مناسب للأعياد والتخرج والمواليد.', [], ''],
      ['كوب مطبوع', 'c1', 3.5, '', cup, '#FCF1DC', '#E8A93A', 'كوب سيراميك مع طباعة الاسم.', [{ name: 'الحجم', values: ['صغير', 'كبير'] }], 20],
      ['بطاقة إهداء', 'c3', 0.5, '', '<rect x="100" y="130" width="200" height="140" rx="12" fill="C2"/>', '#EEF2F6', '#12344D', 'بطاقة بخط يدوي.', [], ''],
      ['بوكس صغير', 'c1', 6, 5, box, '#F1ECF8', '#7B6FD0', 'بوكس صغير للتوزيعات.', [], 2]];
    db.save('products', P.map(function (p, i) { return { id: 'p' + (i + 1), name: p[0], cat: p[1], price: p[2], sale: p[3], desc: p[7], images: svg(p[5], p[6], p[4]), options: JSON.stringify(p[8]), stock: p[9], hidden: false, featured: i < 2, sold: 0, created: env.now() }; }));
    db.save('coupons', [{ code: 'JISR10', type: 'percent', value: 10, min: 5, expires: '', maxUses: 0, uses: 0, active: true }]);
    var names = [['مريم', '91234567', 'مسقط'], ['أحمد', '92345678', 'شمال الباطنة'], ['سارة', '93456789', 'الداخلية'], ['خالد', '94567890', 'ظفار']];
    var sts = ['تم التسليم', 'تم الشحن', 'مؤكد', 'جديد'];
    for (var i = 0; i < 4; i++) {
      try { JisrCore.PUB.order(db, { name: names[i][0], phone: names[i][1], region: names[i][2], address: 'الحي، الشارع', items: [{ id: 'p' + (i % 3 + 1), qty: i + 1, opts: {} }, { id: 'p4', qty: 1 }], pay: 'cod' }, env); } catch (e) { }
    }
    var os = db.all('orders'); os.forEach(function (o, i) { o.status = sts[i]; o.date = env.dayOffset(-(3 - i) * 2) + ' 1' + i + ':30'; }); db.save('orders', os);
    try { localStorage.setItem('jisr:' + store + ':pass', '123456'); } catch (e) { }
  }
  function local(a, p) {
    seedDemo();
    if (a === 'login') { var pw = localStorage.getItem('jisr:' + store + ':pass') || '123456'; if (p.pass !== pw) throw new Error('كلمة المرور غير صحيحة'); return { token: 'local' }; }
    if (a === 'passChange') { if (String(p.pass || '').length < 6) throw new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل'); localStorage.setItem('jisr:' + store + ':pass', p.pass); return true; }
    if (a === 'upload') return p.data;
    if (JisrCore.PUB[a]) return JisrCore.PUB[a](db, p, env);
    if (JisrCore.ADM[a]) { if (!token()) { var e = new Error('سجّل الدخول'); e.auth = true; throw e; } return JisrCore.ADM[a](db, p, env); }
    throw new Error('طلب غير معروف');
  }

  function call(a, p) {
    p = p || {};
    if (!API) return new Promise(function (res, rej) { setTimeout(function () { try { res(local(a, p)); } catch (e) { rej(e); } }, 120); });
    var body = {}; for (var k in p) body[k] = p[k]; body.a = a; body.store = store; body.token = token();
    var small = { catalog: 1, track: 1, login: 1, coupon: 1, stats: 1, orders: 1, prep: 1, customers: 1, products: 1, coupons: 1, settings: 1, productDelete: 1, categoryDelete: 1, couponDelete: 1, orderUpdate: 1, categorySave: 1, couponSave: 1, passChange: 1 }[a];
    function done(j) { if (!j || !j.ok) { var e = new Error((j && j.error) || 'حدث خطأ'); e.auth = !!(j && j.auth); if (e.auth) setToken(''); throw e; } return j.data; }
    if (small) { var qs = enc(body); if (qs.length < 6000) return jsonp(qs).then(done); }
    // larger writes (orders, products with images, settings, uploads): POST with a request id, then read the result back
    var rid = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); body.rid = rid;
    var payload = JSON.stringify(body);
    return fetch(API, { method: 'POST', body: payload, headers: { 'Content-Type': 'text/plain;charset=utf-8' } })
      .then(function (r) { return r.json(); }, function () {
        return fetch(API, { method: 'POST', mode: 'no-cors', body: payload, headers: { 'Content-Type': 'text/plain;charset=utf-8' } }).catch(function () { })
          .then(function () { return poll(rid, 0); });
      }).then(done);
  }
  function enc(o) { return Object.keys(o).map(function (k) { var v = o[k]; if (v == null) v = ''; return encodeURIComponent(k) + '=' + encodeURIComponent(typeof v === 'object' ? JSON.stringify(v) : v); }).join('&'); }
  var seq = 0;
  function jsonp(qs) {
    return new Promise(function (res, rej) {
      var cb = '__jisr' + (++seq) + Date.now().toString(36), s = document.createElement('script'), t;
      function clean() { clearTimeout(t); try { delete window[cb]; } catch (e) { window[cb] = undefined; } if (s.parentNode) s.parentNode.removeChild(s); }
      window[cb] = function (j) { clean(); res(j); };
      s.onerror = function () { clean(); rej(new Error('تعذّر الاتصال، تحقق من الإنترنت وحاول مجددًا')); };
      s.onload = function () { setTimeout(function () { if (window[cb]) { clean(); rej(new Error('السكربت يحتاج تحديثًا إلى آخر نسخة')); } }, 60); };
      t = setTimeout(function () { clean(); rej(new Error('انتهت مهلة الاتصال، حاول مجددًا')); }, 45000);
      s.src = API + '?' + qs + '&callback=' + cb + '&_=' + Date.now(); document.head.appendChild(s);
    });
  }
  function poll(rid, n) {
    return new Promise(function (r) { setTimeout(r, n ? 1500 : 800); }).then(function () { return jsonp('a=result&rid=' + rid); })
      .then(function (j) { if (j && j.pending) { if (n > 25) throw new Error('تعذّر التأكد من الحفظ، حدّث الصفحة وتحقق'); return poll(rid, n + 1); } return j; });
  }
  window.Jisr = { call: call, token: token, setToken: setToken, store: store, preview: !API };
})();
