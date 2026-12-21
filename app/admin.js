(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fm = function (n) { return String(Math.round((+n || 0) * 1000) / 1000); };
  var STATUSES = JisrCore.STATUSES, S = {}, view = 'home', cache = {};
  var IC = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    orders: '<path d="M6 3h12l1 4H5zM5 7h14v13H5zM9 11h6"/>',
    prep: '<path d="M9 4h6v3H9zM6 5H5v16h14V5h-1M9 12l2 2 4-4"/>',
    products: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>',
    categories: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
    customers: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2 .6 3.5 2.6 3.5 6"/>',
    coupons: '<path d="M3 8a2 2 0 0 0 0 4v0a2 2 0 0 1 0 4v2h18v-2a2 2 0 0 1 0-4 2 2 0 0 0 0-4V6H3zM10 7v1M10 11v2M10 16v1"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    store: '<path d="M4 9l1.5-5h13L20 9M4 9h16v11H4zM9 20v-6h6v6"/>',
    out: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>'
  };
  var svg = function (k) { return '<svg viewBox="0 0 24 24">' + IC[k] + '</svg>'; };
  var NAV = [['home', 'الرئيسية'], ['orders', 'الطلبات'], ['prep', 'التجهيز'], ['products', 'المنتجات'], ['categories', 'الأقسام'], ['customers', 'العملاء'], ['coupons', 'الكوبونات'], ['settings', 'الإعدادات']];
  var TITLES = {}; NAV.forEach(function (n) { TITLES[n[0]] = n[1]; }); TITLES.more = 'المزيد';
  function stCls(s) { return 'st st-' + String(s).split(' ')[0]; }
  function cur() { return S.currency || 'ر.ع'; }
  function toast(t) { var e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove('on'); }, 2300); }
  function sheet(title, body, foot) { $('#sh-t').textContent = title; $('#sh-b').innerHTML = body; $('#sh-f').innerHTML = foot || ''; $('#sh-f').style.display = foot ? '' : 'none'; $('#sh-b').scrollTop = 0; $('#ov').classList.add('on'); $('#sh').classList.add('on'); }
  function closeSheet() { $('#ov').classList.remove('on'); $('#sh').classList.remove('on'); }
  function fail(e) { if (e.auth) { Jisr.setToken(''); login(); } toast(e.message); throw e; }
  // instant views: show the last saved copy at once, then refresh quietly from the server
  var RC = { stats: 1, orders: 1, prep: 1, customers: 1, products: 1, coupons: 1, settings: 1 }, quiet = false;
  function ck(a) { return 'jisr:' + Jisr.store + ':c:' + a; }
  function cget(a) { try { return localStorage.getItem(ck(a)); } catch (e) { return null; } }
  function cset(a, v) { try { localStorage.setItem(ck(a), v); } catch (e) { } }
  function call(a, p) {
    if (!RC[a] || p) { return Jisr.call(a, p).then(function (r) { if (!RC[a]) stale(); return r; }, fail); }
    var c = cget(a);
    if (quiet && c) return Promise.resolve(JSON.parse(c));
    var v0 = view, fresh = Jisr.call(a).then(function (d) {
      var s2 = JSON.stringify(d); cset(a, s2);
      if (c && s2 !== c && view === v0 && !$('#sh').classList.contains('on')) { quiet = true; try { V[view](); } finally { setTimeout(function () { quiet = false; }, 0); } }
      return d;
    });
    if (c) { fresh.catch(function () { }); return Promise.resolve(JSON.parse(c)); }
    return fresh.catch(fail);
  }
  function stale() { Object.keys(RC).forEach(function (a) { try { localStorage.removeItem(ck(a)); } catch (e) { } if (a !== view && a !== 'settings') prefetch(a); }); }
  var pf = {};
  function prefetch(a) { clearTimeout(pf[a]); pf[a] = setTimeout(function () { Jisr.call(a).then(function (d) { cset(a, JSON.stringify(d)); }).catch(function () { }); }, 300); }
  function busy(btn, on, txt) { if (!btn) return; btn.disabled = on; if (on) { btn.dataset.t = btn.innerHTML; btn.textContent = txt || 'جارٍ الحفظ…'; } else if (btn.dataset.t) btn.innerHTML = btn.dataset.t; }
  function waLink(phone, text) { var p = String(phone).replace(/\D/g, ''); if (p.length === 8) p = '968' + p; return 'https://wa.me/' + p + (text ? '?text=' + encodeURIComponent(text) : ''); }

  // ---------- auth ----------
  function login() {
    document.body.innerHTML = '<div class="login"><form class="box f" id="lf" onsubmit="return false"><div class="lg-ic" id="lgi">⌂</div><h1>لوحة التحكم</h1><p id="lgn">سجّل الدخول لإدارة متجرك</p>' +
      '<label>كلمة المرور<input type="password" name="pass" required autocomplete="current-password" dir="ltr"></label><button class="btn" id="lb">دخول</button>' + (Jisr.preview ? '<p style="margin:14px 0 0;font-size:12.5px">معاينة: كلمة المرور <b dir="ltr">123456</b></p>' : '') + '</form></div><div class="toast" id="toast"></div>';
    Jisr.call('catalog').then(function (d) { var s = ov(d.settings); theme(s); $('#lgn').textContent = s.name; if (s.logo) $('#lgi').outerHTML = '<img class="lg-ic" src="' + esc(s.logo) + '" alt="">'; }).catch(function () { });
    $('#lb').onclick = function () {
      var f = $('#lf'); if (!f.reportValidity()) return; var b = $('#lb'); busy(b, true, 'جارٍ الدخول…');
      Jisr.call('login', { pass: f.pass.value }).then(function (r) { Jisr.setToken(r.token); boot(); }).catch(function (e) { busy(b, false); toast(e.message); });
    };
  }
  function ov(s) { var t = (window.JISR || {}).theme || {}; for (var k in t) s[k] = t[k]; return s; }
  function theme(s) { var r = document.documentElement.style; if (s.primary) r.setProperty('--p', s.primary); if (s.accent) r.setProperty('--a', s.accent); }

  // ---------- shell ----------
  function shell() {
    document.body.innerHTML = '<div class="app"><aside class="side"><div class="me" id="me"></div>' + NAV.map(function (n) { return '<button class="nav" data-v="' + n[0] + '">' + svg(n[0]) + n[1] + (n[0] === 'orders' ? '<i id="nb" style="display:none"></i>' : '') + '</button>'; }).join('') +
      '<div class="sp"></div><a class="nav" href="./" target="_blank">' + svg('store') + 'عرض المتجر</a><button class="nav" id="lo">' + svg('out') + 'تسجيل الخروج</button></aside>' +
      '<main class="main"><div class="top"><h1 id="vt"></h1><div class="acts" id="va"></div></div><div id="vb"></div></main></div>' +
      '<nav class="tabbar">' + [['home', 'الرئيسية'], ['orders', 'الطلبات'], ['prep', 'التجهيز'], ['products', 'المنتجات'], ['more', 'المزيد']].map(function (n) { return '<button data-v="' + n[0] + '">' + svg(n[0]) + n[1] + (n[0] === 'orders' ? '<i id="nb2" style="display:none"></i>' : '') + '</button>'; }).join('') + '</nav>' +
      '<div class="ov" id="ov"></div><div class="sheet" id="sh"><div class="sh-h"><b id="sh-t"></b><button class="x" id="shx">×</button></div><div class="sh-b" id="sh-b"></div><div class="sh-f" id="sh-f"></div></div><div class="toast" id="toast"></div><div id="inv"></div>';
    $('#ov').onclick = closeSheet; $('#shx').onclick = closeSheet;
    $('#lo').onclick = function () { Jisr.setToken(''); login(); };
    if (!shell.bound) { shell.bound = 1; document.addEventListener('click', function (e) { var t = e.target.closest('[data-v]'); if (t) { go(t.dataset.v); if ($('#sh') && $('#sh').classList.contains('on') && t.closest('.sh-b')) closeSheet(); } }); }
  }
  function me() { $('#me').innerHTML = (S.logo ? '<img src="' + esc(S.logo) + '" alt="">' : '<span class="ph">' + esc((S.name || 'م').charAt(0)) + '</span>') + '<div><b>' + esc(S.name) + '</b><small>لوحة التحكم</small></div>'; theme(S); }
  function badge(n) { ['#nb', '#nb2'].forEach(function (s) { var e = $(s); if (e) { e.textContent = n; e.style.display = n ? '' : 'none'; } }); }
  function go(v) {
    view = v; $$('[data-v]').forEach(function (b) { b.classList.toggle('on', b.dataset.v === v || (v !== 'home' && v !== 'orders' && v !== 'prep' && v !== 'products' && b.dataset.v === 'more' && b.closest('.tabbar'))); });
    $('#vt').textContent = TITLES[v]; $('#va').innerHTML = ''; $('#vb').innerHTML = '<div class="card" style="color:var(--mu)">جارٍ التحميل…</div>';
    try { history.replaceState(null, '', '#' + v); } catch (e) { }
    window.scrollTo(0, 0); (V[v] || V.home)();
  }

  var V = {};
  // ---------- home ----------
  V.home = function () {
    call('stats').then(function (d) {
      badge(d.counts['جديد'] || 0);
      var max = Math.max.apply(null, d.chart.map(function (c) { return c.total; }).concat([1]));
      $('#va').innerHTML = '<a class="sbtn alt" href="./" target="_blank">' + svg('store') + 'عرض المتجر</a>';
      $('#vb').innerHTML = '<div class="cards">' +
        [['مبيعات اليوم', fm(d.today), cur()], ['مبيعات الشهر', fm(d.month), cur()], ['طلبات الشهر', d.ordersMonth, 'طلب'], ['طلبات مفتوحة', d.open, 'طلب']].map(function (c) { return '<div class="card stat"><small>' + c[0] + '</small><b>' + c[1] + ' <span>' + c[2] + '</span></b></div>'; }).join('') + '</div>' +
        '<div class="g2"><div class="card"><h3>المبيعات آخر 14 يومًا</h3><div class="chart">' + d.chart.map(function (c) { return '<div title="' + c.day + ': ' + fm(c.total) + '"><span style="height:' + Math.max(2, c.total / max * 100) + '%"></span><small>' + (+c.day.slice(8)) + '</small></div>'; }).join('') + '</div></div>' +
        '<div class="card"><h3>حالة الطلبات</h3>' + STATUSES.map(function (s) { return '<div class="li" style="padding:8px 0"><span class="' + stCls(s) + '">' + s + '</span><span class="t"></span><b class="v">' + (d.counts[s] || 0) + '</b></div>'; }).join('') + '</div></div>' +
        '<div class="g2"><div class="card"><h3>أحدث الطلبات <button data-v="orders">عرض الكل</button></h3>' + (d.recent.length ? d.recent.map(function (o) { return '<button class="li" style="width:100%;text-align:right" data-o="' + esc(o.id) + '"><div class="t"><b>#' + o.no + ' · ' + esc(o.name) + '</b><small>' + esc(o.date) + ' · ' + esc(o.region) + '</small></div><span class="' + stCls(o.status) + '">' + esc(o.status) + '</span><span class="v">' + fm(o.total) + '</span></button>'; }).join('') : '<p style="color:var(--mu)">لا توجد طلبات بعد</p>') + '</div>' +
        '<div class="card"><h3>الأكثر مبيعًا</h3>' + (d.best.length ? d.best.map(function (b, i) { return '<div class="li"><b style="color:var(--a);font-size:16px;width:20px">' + (i + 1) + '</b><div class="t"><b>' + esc(b.name) + '</b></div><span class="v">' + b.qty + '</span></div>'; }).join('') : '<p style="color:var(--mu)">لا توجد مبيعات بعد</p>') +
        (d.lowStock.length ? '<h3 style="margin-top:16px">كمية قليلة</h3>' + d.lowStock.map(function (p) { return '<div class="li"><div class="t"><b>' + esc(p.name) + '</b></div><span class="st st-ملغي">متبقٍ ' + p.stock + '</span></div>'; }).join('') : '') + '</div></div>';
      $$('[data-o]', $('#vb')).forEach(function (b) { b.onclick = function () { call('orders').then(function (os) { cache.orders = os; orderSheet(os.filter(function (o) { return o.id === b.dataset.o; })[0]); }); }; });
    });
  };
  // ---------- orders ----------
  var oFilter = 'open', oQ = '';
  V.orders = function () {
    call('orders').then(function (os) {
      cache.orders = os; badge(os.filter(function (o) { return o.status === 'جديد'; }).length);
      var cnt = { all: os.length, open: 0 }; os.forEach(function (o) { cnt[o.status] = (cnt[o.status] || 0) + 1; if ({ 'جديد': 1, 'مؤكد': 1, 'قيد التجهيز': 1 }[o.status]) cnt.open++; });
      $('#va').innerHTML = '<div class="search"><input id="oq" placeholder="بحث بالاسم أو الهاتف أو الرقم" value="' + esc(oQ) + '"></div>';
      function draw() {
        var L = os.filter(function (o) { return (oFilter === 'all' || (oFilter === 'open' ? { 'جديد': 1, 'مؤكد': 1, 'قيد التجهيز': 1 }[o.status] : o.status === oFilter)) && (!oQ || (o.name + ' ' + o.phone + ' ' + o.no).indexOf(oQ) >= 0); });
        $('#vb').innerHTML = '<div class="filters">' + [['open', 'المفتوحة'], ['all', 'الكل']].concat(STATUSES.map(function (s) { return [s, s]; })).map(function (f) { return '<button class="chip' + (oFilter === f[0] ? ' on' : '') + '" data-f="' + f[0] + '">' + f[1] + '<i>' + (cnt[f[0]] || 0) + '</i></button>'; }).join('') + '</div>' +
          '<div class="tbl"><div class="tr h"><span>الطلب</span><span>العميل</span><span class="c3">المنطقة</span><span>الإجمالي</span><span>الحالة</span></div>' +
          (L.length ? L.map(function (o) { return '<button class="tr" data-o="' + esc(o.id) + '"><span class="c1"><b>#' + o.no + '</b><br><span class="mu">' + esc(o.date.slice(5)) + '</span></span><span class="c2">' + esc(o.name) + '<br><span class="mu" dir="ltr">' + esc(o.phone) + '</span></span><span class="c3 mu">' + esc(o.region) + '</span><span class="c4"><b>' + fm(o.total) + '</b> <span class="mu">' + esc(cur()) + '</span></span><span class="c5"><span class="' + stCls(o.status) + '">' + esc(o.status) + '</span></span></button>'; }).join('') : '<div style="padding:30px;text-align:center;color:var(--mu)">لا توجد طلبات</div>') + '</div>';
        $$('[data-f]').forEach(function (b) { b.onclick = function () { oFilter = b.dataset.f; draw(); }; });
        $$('[data-o]', $('#vb')).forEach(function (b) { b.onclick = function () { orderSheet(os.filter(function (o) { return o.id === b.dataset.o; })[0]); }; });
      }
      draw(); $('#oq').oninput = function () { oQ = this.value.trim(); draw(); };
    });
  };
  function orderSheet(o) {
    if (!o) return; var st = o.status;
    var items = o.items.map(function (it) { var op = Object.keys(it.opts || {}).map(function (k) { return it.opts[k]; }).join('، '); return '<div class="it"><span>' + esc(it.name) + (op ? ' <small style="color:var(--mu)">(' + esc(op) + ')</small>' : '') + ' × ' + it.qty + '</span><b>' + fm(it.price * it.qty) + '</b></div>'; }).join('');
    var msg = 'مرحبًا ' + o.name + '، بخصوص طلبك #' + o.no + ' من ' + S.name + ': ';
    sheet('طلب #' + o.no, '<div class="kv"><b style="font-size:16px">' + esc(o.name) + '</b><span dir="ltr" style="text-align:right">' + esc(o.phone) + '</span><span>' + esc(o.region) + (o.address ? ' — ' + esc(o.address) : '') + '</span><span>' + esc(o.date) + ' · ' + esc(o.pay) + '</span>' +
      '<span><a href="' + waLink(o.phone, msg) + '" target="_blank" rel="noopener">مراسلة عبر واتساب</a> · <a href="tel:' + esc(o.phone) + '">اتصال</a></span></div>' +
      (o.note ? '<p class="info" style="margin-top:10px">ملاحظة العميل: ' + esc(o.note) + '</p>' : '') +
      '<div style="margin-top:14px">' + items + '<div class="tot"><div><span>المنتجات</span><span>' + fm(o.subtotal) + '</span></div>' + (o.discount ? '<div><span>الخصم ' + esc(o.coupon) + '</span><span>−' + fm(o.discount) + '</span></div>' : '') + '<div><span>التوصيل</span><span>' + fm(o.delivery) + '</span></div><div class="g"><span>الإجمالي</span><span>' + fm(o.total) + ' ' + esc(cur()) + '</span></div></div></div>' +
      '<div class="f" style="margin-top:18px"><label>حالة الطلب</label><div class="stbtns">' + STATUSES.map(function (s) { return '<button class="chip' + (s === st ? ' on' : '') + '" data-s="' + s + '">' + s + '</button>'; }).join('') + '</div>' +
      '<label>رقم الشحنة / التتبع<input id="otk" value="' + esc(o.track) + '" dir="ltr" style="text-align:right"></label><label>ملاحظة داخلية (لا تظهر للعميل)<textarea id="oin">' + esc(o.internal) + '</textarea></label></div>',
      '<div class="two"><button class="btn" id="osv">حفظ</button><button class="btn alt" id="opr">' + svg('print').replace('<svg', '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"') + 'فاتورة</button></div>');
    $$('[data-s]').forEach(function (b) { b.onclick = function () { st = b.dataset.s; $$('[data-s]').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
    $('#opr').onclick = function () { invoice(o); };
    $('#osv').onclick = function () {
      var b = this; busy(b, true);
      call('orderUpdate', { id: o.id, status: st, track: $('#otk').value, internal: $('#oin').value }).then(function (u) {
        busy(b, false); toast('تم الحفظ'); closeSheet();
        if (st !== o.status && u.phone) { var t = { 'مؤكد': 'تم تأكيد طلبك ✅', 'قيد التجهيز': 'طلبك قيد التجهيز', 'تم الشحن': 'تم شحن طلبك 🚚' + (u.track ? ' — رقم الشحنة: ' + u.track : ''), 'تم التسليم': 'تم تسليم طلبك، شكرًا لك 🌷', 'ملغي': 'تم إلغاء طلبك' }[st];
          if (t) sheet('إبلاغ العميل', '<p>تم تغيير الحالة إلى «' + esc(st) + '». هل تريد إبلاغ العميل عبر واتساب؟</p>', '<a class="btn wa" target="_blank" rel="noopener" href="' + waLink(u.phone, 'مرحبًا ' + u.name + '، ' + t + '\nرقم الطلب: #' + u.no + '\n' + S.name) + '">إرسال رسالة واتساب</a>'); }
        if (view === 'orders' || view === 'home') go(view);
      }).catch(function () { busy(b, false); });
    };
  }
  function invoice(o) {
    $('#inv').innerHTML = '<div dir="rtl" style="max-width:700px;margin:auto;color:#111"><div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #111;padding-bottom:12px"><div>' + (S.logo ? '<img src="' + esc(S.logo) + '" style="width:60px;height:60px;border-radius:12px;object-fit:cover">' : '') + '<h2 style="margin-top:6px">' + esc(S.name) + '</h2></div><div style="text-align:left"><h2>فاتورة</h2><div>#' + o.no + '</div><div>' + esc(o.date) + '</div></div></div>' +
      '<p style="margin:14px 0"><b>' + esc(o.name) + '</b> · ' + esc(o.phone) + '<br>' + esc(o.region) + (o.address ? ' — ' + esc(o.address) : '') + '<br>' + esc(o.pay) + '</p>' +
      '<table style="width:100%;border-collapse:collapse;font-size:14px"><tr style="background:#f2f2f2"><th style="padding:8px;text-align:right">المنتج</th><th>الكمية</th><th>السعر</th><th style="text-align:left">المجموع</th></tr>' + o.items.map(function (it) { var op = Object.keys(it.opts || {}).map(function (k) { return it.opts[k]; }).join('، '); return '<tr style="border-bottom:1px solid #ddd"><td style="padding:8px">' + esc(it.name) + (op ? ' (' + esc(op) + ')' : '') + '</td><td style="text-align:center">' + it.qty + '</td><td style="text-align:center">' + fm(it.price) + '</td><td style="text-align:left">' + fm(it.price * it.qty) + '</td></tr>'; }).join('') + '</table>' +
      '<div style="margin-top:14px;width:260px;margin-right:auto;font-size:14px"><div style="display:flex;justify-content:space-between"><span>المنتجات</span><span>' + fm(o.subtotal) + '</span></div>' + (o.discount ? '<div style="display:flex;justify-content:space-between"><span>الخصم</span><span>−' + fm(o.discount) + '</span></div>' : '') + '<div style="display:flex;justify-content:space-between"><span>التوصيل</span><span>' + fm(o.delivery) + '</span></div><div style="display:flex;justify-content:space-between;font-weight:700;font-size:17px;border-top:2px solid #111;margin-top:6px;padding-top:6px"><span>الإجمالي</span><span>' + fm(o.total) + ' ' + esc(cur()) + '</span></div></div><p style="margin-top:30px;text-align:center;color:#666">شكرًا لتسوقكم من ' + esc(S.name) + '</p></div>';
    setTimeout(function () { window.print(); }, 200);
  }
  // ---------- prep ----------
  V.prep = function () {
    call('prep').then(function (d) {
      $('#va').innerHTML = '<span style="color:var(--mu);font-size:14px">من ' + d.orders + ' طلب مفتوح</span>';
      $('#vb').innerHTML = '<div class="card prep"><p style="color:var(--mu);font-size:13.5px;margin-bottom:6px">كل منتج مطلوب في الطلبات المفتوحة (جديد، مؤكد، قيد التجهيز) مجموعًا مرة واحدة.</p>' + (d.items.length ? d.items.map(function (x) { return '<div class="li"><span class="v">' + x.qty + '</span><div class="t"><b>' + esc(x.name) + '</b><small>الطلبات: ' + x.orders.map(function (n) { return '#' + n; }).join('، ') + '</small></div></div>'; }).join('') : '<p style="color:var(--mu);padding:20px 0">لا يوجد شيء للتجهيز حاليًا 🎉</p>') + '</div>';
    });
  };
  // ---------- products ----------
  var pQ = '';
  V.products = function () {
    call('products').then(function (d) {
      cache.products = d.products; cache.cats = d.categories;
      var cn = {}; d.categories.forEach(function (c) { cn[c.id] = c.name; });
      $('#va').innerHTML = '<div class="search"><input id="pq" placeholder="بحث عن منتج" value="' + esc(pQ) + '"></div><button class="sbtn" id="pa">' + svg('plus') + 'منتج جديد</button>';
      function draw() {
        var L = d.products.filter(function (p) { return !pQ || p.name.indexOf(pQ) >= 0; }).reverse();
        $('#vb').innerHTML = '<div class="tbl">' + (L.length ? L.map(function (p) { return '<button class="pr-row" data-p="' + esc(p.id) + '"><img src="' + esc(p.images[0] || '') + '" alt=""><span><b>' + esc(p.name) + '</b><br><span class="mu" style="color:var(--mu);font-size:13px">' + esc(cn[p.cat] || 'بدون قسم') + (p.hidden ? ' · <span style="color:#C0392B">مخفي</span>' : '') + '</span></span><span><b>' + fm(p.sale != null && p.sale > 0 ? p.sale : p.price) + '</b> <small style="color:var(--mu)">' + esc(cur()) + '</small></span><span class="hm" style="color:' + (p.stock === 0 ? '#C0392B' : 'var(--mu)') + ';font-size:13px">' + (p.stock == null ? 'غير محدود' : 'المخزون ' + p.stock) + '</span><span class="hm" style="color:var(--mu);font-size:13px">بيع ' + p.sold + '</span></button>'; }).join('') : '<div style="padding:30px;text-align:center;color:var(--mu)">لا توجد منتجات. أضف أول منتج.</div>') + '</div>';
        $$('[data-p]').forEach(function (b) { b.onclick = function () { productSheet(d.products.filter(function (p) { return p.id === b.dataset.p; })[0]); }; });
      }
      draw(); $('#pq').oninput = function () { pQ = this.value.trim(); draw(); }; $('#pa').onclick = function () { productSheet(null); };
    });
  };
  function compress(file, max) {
    return new Promise(function (res, rej) {
      var r = new FileReader(); r.onerror = rej; r.onload = function () { var im = new Image(); im.onerror = rej; im.onload = function () {
        var k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); var u = c.toDataURL('image/webp', .82); if (u.indexOf('data:image/webp') !== 0) u = c.toDataURL('image/jpeg', .85); res(u); }; im.src = r.result; }; r.readAsDataURL(file);
    });
  }
  function uploader(listEl, imgs, max) {
    function draw() {
      listEl.innerHTML = imgs.map(function (u, i) { return '<div><img src="' + esc(u) + '" alt=""><button type="button" class="rmi" data-i="' + i + '">×</button></div>'; }).join('') + (imgs.length < max ? '<label class="up">+<input type="file" accept="image/*" ' + (max > 1 ? 'multiple' : '') + ' hidden></label>' : '');
      $$('.rmi', listEl).forEach(function (b) { b.onclick = function () { imgs.splice(+b.dataset.i, 1); draw(); }; });
      var inp = $('input', listEl); if (inp) inp.onchange = function () {
        var files = [].slice.call(inp.files, 0, max - imgs.length); if (!files.length) return; toast('جارٍ رفع الصور…');
        files.reduce(function (pr, f) { return pr.then(function () { return compress(f, 1200).then(function (d) { return call('upload', { data: d }); }).then(function (url) { imgs.push(url); }); }); }, Promise.resolve())
          .then(function () { draw(); toast('تم رفع الصور'); }).catch(function () { draw(); });
      };
    }
    draw();
  }
  function productSheet(p) {
    p = p || { name: '', cat: '', price: '', sale: null, desc: '', images: [], options: [], stock: null, hidden: false, featured: false };
    var imgs = p.images.slice(), opts = (p.options || []).map(function (o) { return { name: o.name, values: o.values.join('، ') }; });
    var cats = cache.cats || [];
    sheet(p.id ? 'تعديل منتج' : 'منتج جديد', '<form class="f" id="pf" onsubmit="return false"><label>الصور</label><div class="imgs" id="pim"></div>' +
      '<label>اسم المنتج<input name="name" required value="' + esc(p.name) + '"></label>' +
      '<label>القسم<select name="cat"><option value="">بدون قسم</option>' + cats.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === p.cat ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></label>' +
      '<div class="two"><label>السعر (' + esc(cur()) + ')<input name="price" type="number" step="0.001" min="0" required value="' + esc(p.price) + '"></label><label>سعر الخصم (اختياري)<input name="sale" type="number" step="0.001" min="0" value="' + esc(p.sale == null ? '' : p.sale) + '"></label></div>' +
      '<label>المخزون (اتركه فارغًا إن كان غير محدود)<input name="stock" type="number" min="0" value="' + esc(p.stock == null ? '' : p.stock) + '"></label>' +
      '<label>الوصف<textarea name="desc">' + esc(p.desc) + '</textarea></label>' +
      '<label>الملفات الرقمية (اختياري)<textarea name="files" dir="ltr" style="text-align:right" placeholder="اسم الملف | رابط https://...&#10;مثال: قص الكاميو | https://drive.google.com/...">' + esc((p.files || []).map(function (x) { return x.name + ' | ' + x.url; }).join('\n')) + '</textarea></label><small style="color:var(--mu)">يحمّلها الزبون من صفحة تتبع الطلب بعد ما تؤكد الطلب. استخدم روابط https.</small>' +
      '<label>الخيارات (مثل: اللون، الحجم)</label><div id="pop" style="display:grid;gap:8px"></div><button type="button" class="sbtn alt" id="poa" style="width:max-content">+ إضافة خيار</button>' +
      '<div class="tg">منتج مميز<small>يظهر أولًا في المتجر</small><label class="sw"><input type="checkbox" name="featured"' + (p.featured ? ' checked' : '') + '><span></span></label></div>' +
      '<div class="tg">إخفاء المنتج<small>لا يظهر للعملاء</small><label class="sw"><input type="checkbox" name="hidden"' + (p.hidden ? ' checked' : '') + '><span></span></label></div></form>',
      '<div class="' + (p.id ? 'two' : '') + '"><button class="btn" id="psv">حفظ المنتج</button>' + (p.id ? '<button class="btn alt" id="pdl" style="color:#C0392B">حذف</button>' : '') + '</div>');
    uploader($('#pim'), imgs, 8);
    function dOpts() {
      $('#pop').innerHTML = opts.map(function (o, i) { return '<div class="optrow"><input placeholder="اسم الخيار" data-i="' + i + '" data-k="name" value="' + esc(o.name) + '"><input placeholder="القيم مفصولة بفاصلة: أحمر، أزرق" data-i="' + i + '" data-k="values" value="' + esc(o.values) + '"><button type="button" data-r="' + i + '">×</button></div>'; }).join('');
      $$('#pop input').forEach(function (inp) { inp.oninput = function () { opts[+inp.dataset.i][inp.dataset.k] = inp.value; }; });
      $$('#pop [data-r]').forEach(function (b) { b.onclick = function () { opts.splice(+b.dataset.r, 1); dOpts(); }; });
      $('#poa').style.display = opts.length >= 4 ? 'none' : '';
    }
    dOpts(); $('#poa').onclick = function () { opts.push({ name: '', values: '' }); dOpts(); };
    $('#psv').onclick = function () {
      var f = $('#pf'); if (!f.reportValidity()) return; var b = this; busy(b, true);
      call('productSave', { product: { id: p.id, name: f.name.value, cat: f.cat.value, price: f.price.value, sale: f.sale.value, stock: f.stock.value, desc: f.desc.value, images: imgs, featured: f.featured.checked, hidden: f.hidden.checked,
        files: f.files.value.split(/\n/).map(function (ln) { var i = ln.indexOf('|'); return i < 0 ? null : { name: ln.slice(0, i).trim(), url: ln.slice(i + 1).trim() }; }).filter(function (x) { return x && x.url; }),
        options: opts.map(function (o) { return { name: o.name.trim(), values: o.values.split(/[,،]/).map(function (v) { return v.trim(); }).filter(Boolean) }; }) } })
        .then(function () { toast('تم حفظ المنتج'); closeSheet(); go('products'); }).catch(function () { busy(b, false); });
    };
    if (p.id) $('#pdl').onclick = function () { if (!confirm('حذف «' + p.name + '» نهائيًا؟')) return; call('productDelete', { id: p.id }).then(function () { toast('تم الحذف'); closeSheet(); go('products'); }); };
  }
  // ---------- categories ----------
  V.categories = function () {
    call('products').then(function (d) {
      cache.cats = d.categories; var cnt = {}; d.products.forEach(function (p) { cnt[p.cat] = (cnt[p.cat] || 0) + 1; });
      $('#va').innerHTML = '<button class="sbtn" id="ca">' + svg('plus') + 'قسم جديد</button>';
      $('#vb').innerHTML = '<div class="card">' + (d.categories.length ? d.categories.map(function (c) { return '<button class="li" style="width:100%;text-align:right" data-c="' + esc(c.id) + '"><div class="t"><b>' + esc(c.name) + '</b><small>' + (cnt[c.id] || 0) + ' منتج' + (c.hidden === true || c.hidden === 'true' ? ' · مخفي' : '') + '</small></div><span class="v" style="color:var(--mu)">ترتيب ' + c.sort + '</span></button>'; }).join('') : '<p style="color:var(--mu)">لا توجد أقسام بعد</p>') + '</div>';
      function cs(c) {
        c = c || { name: '', sort: d.categories.length + 1, hidden: false };
        sheet(c.id ? 'تعديل قسم' : 'قسم جديد', '<form class="f" id="cf" onsubmit="return false"><label>اسم القسم<input name="name" required value="' + esc(c.name) + '"></label><label>الترتيب<input name="sort" type="number" value="' + esc(c.sort) + '"></label><div class="tg">إخفاء القسم<label class="sw"><input type="checkbox" name="hidden"' + (c.hidden === true || c.hidden === 'true' ? ' checked' : '') + '><span></span></label></div></form>',
          '<div class="' + (c.id ? 'two' : '') + '"><button class="btn" id="csv">حفظ</button>' + (c.id ? '<button class="btn alt" id="cdl" style="color:#C0392B">حذف</button>' : '') + '</div>');
        $('#csv').onclick = function () { var f = $('#cf'); if (!f.reportValidity()) return; call('categorySave', { category: { id: c.id, name: f.name.value, sort: f.sort.value, hidden: f.hidden.checked } }).then(function () { toast('تم الحفظ'); closeSheet(); go('categories'); }); };
        if (c.id) $('#cdl').onclick = function () { if (!confirm('حذف القسم؟ المنتجات تبقى بدون قسم.')) return; call('categoryDelete', { id: c.id }).then(function () { closeSheet(); go('categories'); }); };
      }
      $('#ca').onclick = function () { cs(null); };
      $$('[data-c]').forEach(function (b) { b.onclick = function () { cs(d.categories.filter(function (c) { return c.id === b.dataset.c; })[0]); }; });
    });
  };
  // ---------- customers ----------
  V.customers = function () {
    call('customers').then(function (L) {
      $('#va').innerHTML = '<span style="color:var(--mu);font-size:14px">' + L.length + ' عميل</span>';
      $('#vb').innerHTML = '<div class="tbl"><div class="tr h" style="grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) 90px 110px 110px"><span>العميل</span><span class="c3">المنطقة</span><span>الطلبات</span><span>المشتريات</span><span></span></div>' +
        (L.length ? L.map(function (c) { return '<div class="tr" style="grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) 90px 110px 110px"><span class="c1"><b>' + esc(c.name) + '</b><br><span class="mu" dir="ltr">' + esc(c.phone) + '</span></span><span class="c3 mu">' + esc(c.region) + '</span><span class="c4">' + c.orders + '</span><span class="c2"><b>' + fm(c.spent) + '</b> <span class="mu">' + esc(cur()) + '</span></span><span class="c5"><a class="sbtn alt" style="height:36px" target="_blank" rel="noopener" href="' + waLink(c.phone, 'مرحبًا ' + c.name + '، ') + '">واتساب</a></span></div>'; }).join('') : '<div style="padding:30px;text-align:center;color:var(--mu)">لا يوجد عملاء بعد</div>') + '</div>';
    });
  };
  // ---------- coupons ----------
  V.coupons = function () {
    call('coupons').then(function (L) {
      $('#va').innerHTML = '<button class="sbtn" id="cpa">' + svg('plus') + 'كوبون جديد</button>';
      $('#vb').innerHTML = '<div class="card">' + (L.length ? L.map(function (c, i) { var on = c.active === true || c.active === 'true'; return '<button class="li" style="width:100%;text-align:right" data-i="' + i + '"><div class="t"><b dir="ltr" style="text-align:right">' + esc(c.code) + '</b><small>' + (c.type === 'percent' ? c.value + '%' : fm(c.value) + ' ' + esc(cur())) + (+c.min ? ' · حد أدنى ' + c.min : '') + (c.expires ? ' · حتى ' + esc(c.expires) : '') + ' · استُخدم ' + (+c.uses || 0) + (+c.maxUses ? '/' + c.maxUses : '') + '</small></div><span class="st ' + (on ? 'st-تم' : 'st-ملغي') + '">' + (on ? 'فعّال' : 'متوقف') + '</span></button>'; }).join('') : '<p style="color:var(--mu)">لا توجد كوبونات. أنشئ كوبونًا لعروضك.</p>') + '</div>';
      function cs(c) {
        c = c || { code: '', type: 'percent', value: 10, min: 0, expires: '', maxUses: 0, active: true };
        var on = c.active === true || c.active === 'true';
        sheet(c.code ? 'تعديل كوبون' : 'كوبون جديد', '<form class="f" id="kf" onsubmit="return false"><label>رمز الكوبون<input name="code" required dir="ltr" style="text-align:right;text-transform:uppercase" value="' + esc(c.code) + '"></label>' +
          '<div class="two"><label>نوع الخصم<select name="type"><option value="percent"' + (c.type === 'percent' ? ' selected' : '') + '>نسبة %</option><option value="fixed"' + (c.type === 'fixed' ? ' selected' : '') + '>مبلغ ثابت</option></select></label><label>القيمة<input name="value" type="number" step="0.001" min="0" required value="' + esc(c.value) + '"></label></div>' +
          '<div class="two"><label>الحد الأدنى للطلب<input name="min" type="number" step="0.001" min="0" value="' + esc(c.min) + '"></label><label>أقصى عدد استخدامات<input name="maxUses" type="number" min="0" value="' + esc(c.maxUses) + '" placeholder="0 = بلا حد"></label></div>' +
          '<label>ينتهي في (اختياري)<input name="expires" type="date" value="' + esc(String(c.expires || '').slice(0, 10)) + '"></label><div class="tg">الكوبون فعّال<label class="sw"><input type="checkbox" name="active"' + (on ? ' checked' : '') + '><span></span></label></div></form>',
          '<div class="' + (c.code ? 'two' : '') + '"><button class="btn" id="ksv">حفظ</button>' + (c.code ? '<button class="btn alt" id="kdl" style="color:#C0392B">حذف</button>' : '') + '</div>');
        $('#ksv').onclick = function () { var f = $('#kf'); if (!f.reportValidity()) return; call('couponSave', { coupon: { orig: c.code, code: f.code.value, type: f.type.value, value: f.value.value, min: f.min.value, maxUses: f.maxUses.value, expires: f.expires.value, active: f.active.checked } }).then(function () { toast('تم الحفظ'); closeSheet(); go('coupons'); }); };
        if (c.code) $('#kdl').onclick = function () { if (!confirm('حذف الكوبون؟')) return; call('couponDelete', { code: c.code }).then(function () { closeSheet(); go('coupons'); }); };
      }
      $('#cpa').onclick = function () { cs(null); };
      $$('[data-i]', $('#vb')).forEach(function (b) { b.onclick = function () { cs(L[+b.dataset.i]); }; });
    });
  };
  // ---------- settings ----------
  V.settings = function () {
    Promise.all([call('settings'), call('products')]).then(function (res) {
      var s = res[0], pl = res[1], del = [];
      try { del = JSON.parse(s.delivery || '[]'); } catch (e) { }
      var sh = jsonList(s.shippers), of = jsonList(s.offers), uvz = jsonList(s.uvSizes);
      var T = function (n, l, h) { return '<div class="tg">' + l + (h ? '<small>' + h + '</small>' : '') + '<label class="sw"><input type="checkbox" name="' + n + '"' + (String(s[n]) === 'true' ? ' checked' : '') + '><span></span></label></div>'; };
      var I2 = function (n, l, extra) { return '<label>' + l + '<input name="' + n + '" value="' + esc(s[n]) + '"' + (extra || '') + '></label>'; };
      $('#va').innerHTML = '<button class="sbtn" id="ssv">حفظ الإعدادات</button>';
      $('#vb').innerHTML = '<form class="setg f" id="sf" onsubmit="return false">' +
        '<div class="card"><h3>معلومات التواصل</h3><p style="color:var(--mu);font-size:13px">تصميم المتجر (الشعار والألوان والواجهة) يتم من قِبل جسر عُمان. لطلب أي تعديل في التصميم تواصل معنا.</p>' +
        '<div class="two">' + I2('whatsapp', 'رقم واتساب الطلبات', ' dir="ltr" style="text-align:right" placeholder="968XXXXXXXX"') + I2('email', 'بريد إشعارات الطلبات', ' type="email" dir="ltr" style="text-align:right"') + '</div>' + I2('instagram', 'حساب إنستقرام', ' dir="ltr" style="text-align:right" placeholder="username"') + I2('notice', 'شريط تنبيه أعلى المتجر (اختياري)', ' placeholder="مثال: التوصيل مجاني للطلبات فوق 20 ر.ع"') + '</div>' +
        '<div class="card"><h3>التوصيل</h3><p style="color:var(--mu);font-size:13px">فعّل المناطق التي توصل إليها وحدد الرسوم.</p>' + del.map(function (d, i) { return '<div class="reg"><b style="font-size:14.5px">' + esc(d.region) + '</b><input type="number" step="0.001" min="0" data-fee="' + i + '" value="' + esc(d.fee) + '"><label class="sw"><input type="checkbox" data-on="' + i + '"' + (d.on !== false ? ' checked' : '') + '><span></span></label></div>'; }).join('') + '</div>' +
        '<div class="card"><h3>الدفع والطلبات</h3>' + T('payCOD', 'الدفع عند الاستلام') + T('payTransfer', 'التحويل البنكي') + '<label>بيانات التحويل البنكي<textarea name="transferInfo" placeholder="اسم البنك، اسم الحساب، رقم الحساب">' + esc(s.transferInfo) + '</textarea></label>' +
        '<div class="tg" style="opacity:.55">Apple Pay<small>قريبًا، ما يظهر للزبائن حاليًا</small><label class="sw"><input type="checkbox" disabled><span></span></label></div>' +
        I2('minOrder', 'الحد الأدنى للطلب (0 = بلا حد)', ' type="number" step="0.001" min="0"') + T('open', 'المتجر يستقبل الطلبات', 'أوقفه مؤقتًا في الإجازات') + '</div>' +
        '<div class="card"><h3>شركات التوصيل</h3><p style="color:var(--mu);font-size:13px">أضف الشركات اللي تشتغل معها. الزبون يشوف فقط الشركات المفعّلة اللي تغطي منطقته. إذا ما أضفت أي شركة، يطبق توصيل المنطقة.</p><div id="shl"></div><button type="button" class="sbtn alt" id="sha" style="width:max-content">+ أضف شركة</button></div>' +
        '<div class="card"><h3>العروض والتخفيضات</h3><p style="color:var(--mu);font-size:13px">خصم بنسبة مئوية على منتج معين أو قسم كامل، مع تاريخ البداية والنهاية.</p><div id="ofl"></div><button type="button" class="sbtn alt" id="ofa" style="width:max-content">+ أضف عرض</button></div>' +
        '<div class="card"><h3>طباعة UV</h3><p style="color:var(--mu);font-size:13px">الصفحة المرتبة والتصاميم تنرسل لإيميل المتجر (المحفوظ في الإعدادات) مع كل طلب طباعة. الزبون يشوف طباعة UV بعد ما تحددين السعر.</p>' +
        '<div class="two">' + uvz.map(function (z, i) { return '<label>سعر ' + esc(z.name) + ' (' + esc(cur()) + ')<input type="number" step="0.001" min="0" data-uvp="' + i + '" value="' + esc(z.price) + '" placeholder="لاحقًا"></label>'; }).join('') + '</div></div>' +
        '<div class="card"><h3>كلمة المرور</h3><label>كلمة مرور جديدة<input type="password" id="np" autocomplete="new-password" dir="ltr" placeholder="6 أحرف على الأقل"></label><button type="button" class="sbtn alt" id="npb" style="width:max-content">تغيير كلمة المرور</button></div></form>';
      $('#npb').onclick = function () { var v = $('#np').value; call('passChange', { pass: v }).then(function () { $('#np').value = ''; toast('تم تغيير كلمة المرور'); }); };

      // ----- shipping companies and offers (editable lists) -----
      function jsonList(x) { try { var v = JSON.parse(x || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
      function newId(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
      function readShip() {
        sh = $$('.sr', $('#shl')).map(function (row, i) {
          return { id: (sh[i] && sh[i].id) || newId('s'), name: row.querySelector('[data-sn]').value.trim(), fee: +row.querySelector('[data-sf]').value || 0,
            on: row.querySelector('[data-son]').checked, regions: $$('[data-sr]', row).filter(function (c) { return c.checked; }).map(function (c) { return c.value; }) };
        });
      }
      function drawShip() {
        $('#shl').innerHTML = sh.map(function (x, i) {
          return '<div class="sr" style="border:1px solid #ddd;border-radius:12px;padding:10px;margin:8px 0;display:grid;gap:8px">' +
            '<div style="display:flex;gap:8px;align-items:center"><input data-sn value="' + esc(x.name) + '" placeholder="اسم الشركة" style="flex:1"><input data-sf type="number" step="0.001" min="0" value="' + esc(x.fee) + '" style="width:90px" title="رسوم التوصيل"><label class="sw"><input type="checkbox" data-son' + (x.on !== false ? ' checked' : '') + '><span></span></label><button type="button" class="sbtn alt" data-sdel="' + i + '" style="color:#C0392B">حذف</button></div>' +
            '<div style="font-size:13px;color:var(--mu)">المناطق (ما تختار شي = كل المناطق)</div><div style="display:flex;flex-wrap:wrap;gap:6px">' +
            del.map(function (d) { return '<label style="font-size:13px;display:flex;gap:4px;align-items:center"><input type="checkbox" data-sr value="' + esc(d.region) + '"' + ((x.regions || []).indexOf(d.region) >= 0 ? ' checked' : '') + '>' + esc(d.region) + '</label>'; }).join('') + '</div></div>';
        }).join('') || '<p style="color:var(--mu)">ما فيه شركات بعد</p>';
      }
      $('#shl').onclick = function (e) { var b = e.target.closest('[data-sdel]'); if (!b) return; readShip(); sh.splice(+b.dataset.sdel, 1); drawShip(); };
      $('#sha').onclick = function () { readShip(); sh.push({ id: newId('s'), name: '', fee: 0, on: true, regions: [] }); drawShip(); };

      var prodList = (pl.products || []).map(function (p) { return { v: p.id, t: p.name }; });
      var catList = (pl.categories || []).map(function (c) { return { v: c.name, t: c.name }; });
      function targetOpts(scope, sel) {
        return (scope === 'category' ? catList : prodList).map(function (o) { return '<option value="' + esc(o.v) + '"' + (o.v === sel ? ' selected' : '') + '>' + esc(o.t) + '</option>'; }).join('') || '<option value="">لا يوجد</option>';
      }
      function readOffers() {
        of = $$('.or', $('#ofl')).map(function (row, i) {
          return { id: (of[i] && of[i].id) || newId('f'), title: row.querySelector('[data-ot]').value.trim(), scope: row.querySelector('[data-os]').value,
            target: row.querySelector('[data-ota]').value, percent: +row.querySelector('[data-op]').value || 0,
            start: row.querySelector('[data-ost]').value, end: row.querySelector('[data-oen]').value, on: row.querySelector('[data-oon]').checked };
        });
      }
      function drawOffers() {
        $('#ofl').innerHTML = of.map(function (x, i) {
          return '<div class="or" style="border:1px solid #ddd;border-radius:12px;padding:10px;margin:8px 0;display:grid;gap:8px">' +
            '<div style="display:flex;gap:8px;align-items:center"><input data-ot value="' + esc(x.title) + '" placeholder="اسم العرض" style="flex:1"><label class="sw"><input type="checkbox" data-oon' + (x.on !== false ? ' checked' : '') + '><span></span></label><button type="button" class="sbtn alt" data-odel="' + i + '" style="color:#C0392B">حذف</button></div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap"><select data-os><option value="product"' + (x.scope !== 'category' ? ' selected' : '') + '>منتج</option><option value="category"' + (x.scope === 'category' ? ' selected' : '') + '>قسم</option></select>' +
            '<select data-ota style="flex:1;min-width:140px">' + targetOpts(x.scope === 'category' ? 'category' : 'product', x.target) + '</select>' +
            '<input data-op type="number" min="1" max="99" step="1" value="' + esc(x.percent) + '" style="width:90px" placeholder="الخصم %"></div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap"><label style="flex:1">من <input data-ost type="date" value="' + esc(x.start) + '"></label><label style="flex:1">إلى <input data-oen type="date" value="' + esc(x.end) + '"></label></div></div>';
        }).join('') || '<p style="color:var(--mu)">ما فيه عروض بعد</p>';
      }
      $('#ofl').onchange = function (e) {
        if (!e.target.matches('[data-os]')) return;
        readOffers(); var i = $$('[data-os]', $('#ofl')).indexOf(e.target);
        of[i].scope = e.target.value; of[i].target = ''; drawOffers();
      };
      $('#ofl').onclick = function (e) { var b = e.target.closest('[data-odel]'); if (!b) return; readOffers(); of.splice(+b.dataset.odel, 1); drawOffers(); };
      $('#ofa').onclick = function () { readOffers(); of.push({ id: newId('f'), title: '', scope: 'product', target: '', percent: 10, start: '', end: '', on: true }); drawOffers(); };
      drawShip(); drawOffers();

      $('#ssv').onclick = function () {
        var f = $('#sf'); if (!f.reportValidity()) return; var b = this; busy(b, true);
        $$('[data-fee]').forEach(function (x) { del[+x.dataset.fee].fee = +x.value || 0; }); $$('[data-on]').forEach(function (x) { del[+x.dataset.on].on = x.checked; });
        readShip(); readOffers();
        var o = { delivery: JSON.stringify(del), shippers: JSON.stringify(sh), offers: JSON.stringify(of) };
        ['whatsapp', 'email', 'instagram', 'notice', 'transferInfo', 'minOrder'].forEach(function (k) { o[k] = String(f[k].value).trim(); });
        o.uvSizes = JSON.stringify(uvz.map(function (z, i) { var inp = $('[data-uvp="' + i + '"]'); return { name: z.name, w: z.w, h: z.h, price: inp ? (+inp.value || '') : z.price }; }));
        o.whatsapp = o.whatsapp.replace(/\D/g, ''); if (o.whatsapp.length === 8) o.whatsapp = '968' + o.whatsapp;
        ['payCOD', 'payTransfer', 'open'].forEach(function (k) { o[k] = f[k].checked ? 'true' : 'false'; });
        call('settingsSave', { settings: o }).then(function (r) { S = ov(r); me(); busy(b, false); toast('تم حفظ الإعدادات'); }).catch(function () { busy(b, false); });
      };
    });
  };
  V.more = function () {
    $('#vb').innerHTML = '<div class="card more">' + [['categories', 'الأقسام'], ['customers', 'العملاء'], ['coupons', 'الكوبونات'], ['settings', 'الإعدادات']].map(function (n) { return '<button data-v="' + n[0] + '">' + svg(n[0]) + n[1] + '</button>'; }).join('') +
      '<a class="more-a" href="./" target="_blank" style="display:none"></a></div><div style="display:grid;gap:8px;margin-top:14px"><a class="btn alt" href="./" target="_blank">عرض المتجر</a><button class="btn alt" id="lo2" style="color:#C0392B">تسجيل الخروج</button></div>';
    $('#lo2').onclick = function () { Jisr.setToken(''); login(); };
  };

  function boot() {
    shell();
    call('settings').then(function (s) { S = ov(s); me(); var v = (location.hash || '').slice(1); go(V[v] ? v : 'home'); setTimeout(function () { ['orders', 'prep', 'products', 'customers', 'coupons'].forEach(function (a, i) { setTimeout(function () { prefetch(a); }, i * 400); }); }, 1500); });
  }
  if (Jisr.token()) boot(); else login();
})();
