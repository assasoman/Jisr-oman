(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fm = function (n) { return String(Math.round((+n || 0) * 1000) / 1000); };
  var STATUSES = JisrCore.STATUSES, S = {}, view = 'home', cache = {};
  var HOME = (window.JISR || {}).home || '../';
  function hasF(f) { return !!(S._plan && (S._plan.features || []).indexOf(f) >= 0); }
  var IC = {
    bookings: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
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
    plus: '<path d="M12 5v14M5 12h14"/>', design: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.7-.8 1.7-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H16a5 5 0 0 0 5-5c0-4-4-7.2-9-7.2z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/>', print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>'
  };
  var svg = function (k) { return '<svg viewBox="0 0 24 24">' + IC[k] + '</svg>'; };
  var NAV = [['home', 'الرئيسية'], ['orders', 'الطلبات'], ['prep', 'التجهيز'], ['products', 'المنتجات'], ['bookings', 'المواعيد'], ['categories', 'الأقسام'], ['design', 'تصميم المتجر'], ['customers', 'العملاء'], ['coupons', 'الكوبونات'], ['settings', 'الإعدادات']];
  var TITLES = {}; NAV.forEach(function (n) { TITLES[n[0]] = n[1]; }); TITLES.more = 'المزيد'; TITLES.bookings = 'المواعيد';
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
      '<div class="sp"></div><a class="nav" href="' + HOME + '" target="_blank">' + svg('store') + 'عرض المتجر</a><button class="nav" id="lo">' + svg('out') + 'تسجيل الخروج</button></aside>' +
      '<main class="main"><div class="top"><h1 id="vt"></h1><div class="acts" id="va"></div></div><div id="vb"></div></main></div>' +
      '<nav class="tabbar">' + [['home', 'الرئيسية'], ['orders', 'الطلبات'], ['prep', 'التجهيز'], ['products', 'المنتجات'], ['more', 'المزيد']].map(function (n) { return '<button data-v="' + n[0] + '">' + svg(n[0]) + n[1] + (n[0] === 'orders' ? '<i id="nb2" style="display:none"></i>' : '') + '</button>'; }).join('') + '</nav>' +
      '<div class="ov" id="ov"></div><div class="sheet" id="sh"><div class="sh-h"><b id="sh-t"></b><button class="x" id="shx">×</button></div><div class="sh-b" id="sh-b"></div><div class="sh-f" id="sh-f"></div></div><div class="toast" id="toast"></div><div id="inv"></div>';
    $('#ov').onclick = closeSheet; $('#shx').onclick = closeSheet;
    $('#lo').onclick = function () { Jisr.setToken(''); login(); };
    if (!shell.bound) { shell.bound = 1; document.addEventListener('click', function (e) { var t = e.target.closest('[data-v]'); if (t) { go(t.dataset.v); if ($('#sh') && $('#sh').classList.contains('on') && t.closest('.sh-b')) closeSheet(); } }); }
  }
  function planBar() {
    var P = S._plan; if (!P) return;
    var bar = $('#planbar'); if (!bar) { bar = document.createElement('div'); bar.id = 'planbar'; $('.main').insertBefore(bar, $('.main').firstChild); }
    var warn = !P.active || (P.daysLeft != null && P.daysLeft <= 7);
    var txt = !P.active ? (P.status === 'suspended' ? 'المتجر متوقف. تواصل مع جسر عُمان.' : 'انتهى الاشتراك والمتجر مقفل للزبائن. تواصل مع جسر عُمان للتجديد.')
      : (P.expires ? 'اشتراكك ينتهي ' + esc(P.expires) + (P.daysLeft != null ? ' (باقي ' + P.daysLeft + ' يوم)' : '') : 'اشتراكك فعّال');
    bar.style.cssText = 'margin:0 0 12px;padding:10px 14px;border-radius:14px;font-size:13.5px;' + (warn ? 'background:#FDECEC;color:#9B1C2C' : 'background:#EEF5F4;color:#225F5B');
    bar.innerHTML = txt;
    $$('[data-v="coupons"]').forEach(function (b) { b.style.display = hasF('coupons') ? '' : 'none'; });
    $$('[data-v="bookings"]').forEach(function (b) { b.style.display = hasF('booking') ? '' : 'none'; });
    if (S._role === 'staff') {
      var ok = { home: 1, orders: 1, prep: 1, bookings: hasF('booking') ? 1 : 0, more: hasF('booking') ? 0 : 0 };
      $$('[data-v]').forEach(function (b) { if (!ok[b.dataset.v] && (b.closest('.side') || b.closest('.tabbar'))) b.style.display = 'none'; });
      if (hasF('booking')) $$('.tabbar [data-v="more"]').forEach(function (b) { b.dataset.v = 'bookings'; b.style.display = ''; b.lastChild.textContent = 'المواعيد'; });
      bar.innerHTML = 'دخلت كموظف' + (S._who ? ': <b>' + esc(S._who) + '</b>' : '') + '. تشوف الطلبات والتجهيز' + (hasF('booking') ? ' والمواعيد' : '') + '.';
    }
  }
  function me() { planBar(); $('#me').innerHTML = (S.logo ? '<img src="' + esc(S.logo) + '" alt="">' : '<span class="ph">' + esc((S.name || 'م').charAt(0)) + '</span>') + '<div><b>' + esc(S.name) + '</b><small>لوحة التحكم</small></div>'; theme(S); }
  // new-order alert: poll a light count, ring + toast + browser notification when a new order lands
  var lastNo = null, baseTitle = document.title;
  function chime() {
    try {
      var C = new (window.AudioContext || window.webkitAudioContext)();
      [880, 1320, 1760].forEach(function (f, i) { var o = C.createOscillator(), g = C.createGain(), t = C.currentTime + i * 0.16; o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(C.destination); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); o.start(t); o.stop(t + 0.45); });
    } catch (e) { }
  }
  function poll() {
    Jisr.call('newCount').then(function (d) {
      badge(d.n);
      if (lastNo !== null && d.last > lastNo) {
        chime(); toast('🔔 وصلك طلب جديد #' + d.last); document.title = '🔔 طلب جديد · ' + baseTitle;
        if (window.Notification && Notification.permission === 'granted') try { new Notification('طلب جديد #' + d.last, { body: 'افتح لوحة التحكم لعرض الطلب', tag: 'jisr-order' }); } catch (e) { }
        stale(); if ((view === 'orders' || view === 'home' || view === 'prep') && !$('#sh').classList.contains('on')) go(view);
      }
      lastNo = d.last;
    }).catch(function () { });
  }
  function startPoll() {
    poll(); setInterval(poll, 30000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { document.title = baseTitle; poll(); } });
    document.addEventListener('click', function ask() { document.removeEventListener('click', ask); if (window.Notification && Notification.permission === 'default') try { Notification.requestPermission(); } catch (e) { } });
  }
  // ---------- install as an app (PWA) ----------
  var installEvt = null;
  try { if ('serviceWorker' in navigator) navigator.serviceWorker.register(HOME + 'admin-sw.js', { scope: HOME + 'admin' }).catch(function () { }); } catch (e) { }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvt = e; var c = $('#inst'); if (c) c.outerHTML = installCard(); bindInstall(); });
  window.addEventListener('appinstalled', function () { var c = $('#inst'); if (c) c.remove(); });
  function isApp() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function installCard() {
    var off = false; try { off = localStorage.getItem('jisr:noinst') === '1'; } catch (e) { }
    if (isApp() || off) return '';
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    var how = installEvt ? '<button class="btn" id="instb" style="margin-top:10px">ثبّت التطبيق</button>'
      : ios ? '<p style="margin:8px 0 0;color:var(--mu)">من سفاري اضغط زر المشاركة <b>⬆︎</b> ثم «<b>إضافة إلى الشاشة الرئيسية</b>».</p>'
      : '<p style="margin:8px 0 0;color:var(--mu)">من قائمة المتصفح <b>⋮</b> اختر «<b>تثبيت التطبيق</b>» أو «<b>إضافة إلى الشاشة الرئيسية</b>».</p>';
    return '<div class="card" id="inst" style="display:flex;gap:14px;align-items:flex-start;margin-bottom:14px"><img src="/app/icons/jisr-192.png" alt="" style="width:52px;height:52px;border-radius:14px;flex:none"><div style="flex:1"><b style="font-size:16px">ثبّت لوحة التحكم على جوالك</b><p style="margin:4px 0 0;color:var(--mu)">تفتح بأيقونة مثل أي تطبيق، وتوصلك تنبيهات الطلبات وهي مفتوحة.</p>' + how + '</div><button id="instx" aria-label="إخفاء" style="background:none;border:0;font-size:22px;color:var(--mu);cursor:pointer">×</button></div>';
  }
  function bindInstall() {
    var b = $('#instb'); if (b) b.onclick = function () { if (!installEvt) return; installEvt.prompt(); installEvt.userChoice.then(function () { installEvt = null; var c = $('#inst'); if (c) c.remove(); }); };
    var x = $('#instx'); if (x) x.onclick = function () { try { localStorage.setItem('jisr:noinst', '1'); } catch (e) { } var c = $('#inst'); if (c) c.remove(); };
  }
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
      $('#va').innerHTML = '<a class="sbtn alt" href="' + HOME + '" target="_blank">' + svg('store') + 'عرض المتجر</a>';
      $('#vb').innerHTML = installCard() + '<div class="cards">' +
        [['مبيعات اليوم', fm(d.today), cur()], ['مبيعات الشهر', fm(d.month), cur()], ['طلبات الشهر', d.ordersMonth, 'طلب'], ['طلبات مفتوحة', d.open, 'طلب']].map(function (c) { return '<div class="card stat"><small>' + c[0] + '</small><b>' + c[1] + ' <span>' + c[2] + '</span></b></div>'; }).join('') + '</div>' +
        '<div class="g2"><div class="card"><h3>المبيعات آخر 14 يومًا</h3><div class="chart">' + d.chart.map(function (c) { return '<div title="' + c.day + ': ' + fm(c.total) + '"><span style="height:' + Math.max(2, c.total / max * 100) + '%"></span><small>' + (+c.day.slice(8)) + '</small></div>'; }).join('') + '</div></div>' +
        '<div class="card"><h3>حالة الطلبات</h3>' + STATUSES.map(function (s) { return '<div class="li" style="padding:8px 0"><span class="' + stCls(s) + '">' + s + '</span><span class="t"></span><b class="v">' + (d.counts[s] || 0) + '</b></div>'; }).join('') + '</div></div>' +
        '<div class="g2"><div class="card"><h3>أحدث الطلبات <button data-v="orders">عرض الكل</button></h3>' + (d.recent.length ? d.recent.map(function (o) { return '<button class="li" style="width:100%;text-align:right" data-o="' + esc(o.id) + '"><div class="t"><b>#' + o.no + ' · ' + esc(o.name) + '</b><small>' + esc(o.date) + ' · ' + esc(o.region) + '</small></div><span class="' + stCls(o.status) + '">' + esc(o.status) + '</span><span class="v">' + fm(o.total) + '</span></button>'; }).join('') : '<p style="color:var(--mu)">لا توجد طلبات بعد</p>') + '</div>' +
        '<div class="card"><h3>الأكثر مبيعًا</h3>' + (d.best.length ? d.best.map(function (b, i) { return '<div class="li"><b style="color:var(--a);font-size:16px;width:20px">' + (i + 1) + '</b><div class="t"><b>' + esc(b.name) + '</b></div><span class="v">' + b.qty + '</span></div>'; }).join('') : '<p style="color:var(--mu)">لا توجد مبيعات بعد</p>') +
        (d.lowStock.length ? '<h3 style="margin-top:16px">كمية قليلة</h3>' + d.lowStock.map(function (p) { return '<div class="li"><div class="t"><b>' + esc(p.name) + '</b></div><span class="st st-ملغي">متبقٍ ' + p.stock + '</span></div>'; }).join('') : '') + '</div></div>';
      bindInstall();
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
    var items = o.items.map(function (it) { var op = Object.keys(it.opts || {}).map(function (k) { return it.opts[k]; }).join('، '); return '<div class="it"><span>' + esc(it.name) + (op ? ' <small style="color:var(--mu)">(' + esc(op) + ')</small>' : '') + ' × ' + it.qty + itemMore(it) + '</span><b>' + fm(it.price * it.qty) + '</b></div>'; }).join('');
    var msg = 'مرحبًا ' + o.name + '، بخصوص طلبك #' + o.no + ' من ' + S.name + ': ';
    sheet('طلب #' + o.no, '<div class="kv"><b style="font-size:16px">' + esc(o.name) + '</b><span dir="ltr" style="text-align:right">' + esc(o.phone) + '</span><span>' + esc(o.region) + (o.address ? ' — ' + esc(o.address) : '') + '</span><span>' + esc(o.date) + ' · ' + esc(o.pay) + '</span>' +
      '<span><a href="' + waLink(o.phone, msg) + '" target="_blank" rel="noopener">مراسلة عبر واتساب</a> · <a href="tel:' + esc(o.phone) + '">اتصال</a></span></div>' +
      (o.note ? '<p class="info" style="margin-top:10px">ملاحظة العميل: ' + esc(o.note) + '</p>' : '') +
      (function () { var L = []; try { L = JSON.parse(o.uv || '[]'); } catch (e) { } return L.length ? '<div class="info" style="margin-top:10px"><b>ملفات طباعة UV</b>' + L.map(function (f) { return '<div><a href="' + esc(f.url) + '?dl=1" target="_blank" rel="noopener">' + esc(f.name) + '</a></div>'; }).join('') + '</div>' : ''; })() +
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
      '<table style="width:100%;border-collapse:collapse;font-size:14px"><tr style="background:#f2f2f2"><th style="padding:8px;text-align:right">المنتج</th><th>الكمية</th><th>السعر</th><th style="text-align:left">المجموع</th></tr>' + o.items.map(function (it) { var op = Object.keys(it.opts || {}).map(function (k) { return it.opts[k]; }).join('، '); return '<tr style="border-bottom:1px solid #ddd"><td style="padding:8px">' + esc(it.name) + (op ? ' (' + esc(op) + ')' : '') + itemMore(it, true) + '</td><td style="text-align:center">' + it.qty + '</td><td style="text-align:center">' + fm(it.price) + '</td><td style="text-align:left">' + fm(it.price * it.qty) + '</td></tr>'; }).join('') + '</table>' +
      '<div style="margin-top:14px;width:260px;margin-right:auto;font-size:14px"><div style="display:flex;justify-content:space-between"><span>المنتجات</span><span>' + fm(o.subtotal) + '</span></div>' + (o.discount ? '<div style="display:flex;justify-content:space-between"><span>الخصم</span><span>−' + fm(o.discount) + '</span></div>' : '') + '<div style="display:flex;justify-content:space-between"><span>التوصيل</span><span>' + fm(o.delivery) + '</span></div><div style="display:flex;justify-content:space-between;font-weight:700;font-size:17px;border-top:2px solid #111;margin-top:6px;padding-top:6px"><span>الإجمالي</span><span>' + fm(o.total) + ' ' + esc(cur()) + '</span></div></div><p style="margin-top:30px;text-align:center;color:#666">شكرًا لتسوقكم من ' + esc(S.name) + '</p></div>';
    setTimeout(function () { window.print(); }, 200);
  }
  var DAYN = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  function dayName(d) { var t = new Date(d + 'T00:00:00Z'); return DAYN[t.getUTCDay()] + ' ' + t.getUTCDate() + '/' + (t.getUTCMonth() + 1); }
  // appointment and the details the customer filled, under an order line
  function itemMore(it, print) {
    var L = [];
    if (it.booking) L.push('📅 ' + esc(dayName(it.booking.date)) + ' الساعة ' + esc(it.booking.time) + ' (' + esc(it.booking.dur) + ' د)');
    (it.fields || []).forEach(function (f) { L.push(esc(f.l) + ': ' + (f.img ? (print ? 'صورة مرفقة' : '<a href="' + esc(f.v) + '?dl=1" target="_blank" rel="noopener">تنزيل الصورة</a>') : esc(f.v))); });
    return L.length ? '<small style="display:block;color:var(--mu);margin-top:2px">' + L.join('<br>') + '</small>' : '';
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
    p = p || { name: '', cat: '', price: '', sale: null, desc: '', images: [], options: [], stock: null, hidden: false, featured: false, kind: 'item', fields: [], duration: 0 };
    var imgs = p.images.slice(), fields = (p.fields || []).map(function (f) { return { l: f.l, type: f.type, req: !!f.req }; });
    var opts = (p.options || []).map(function (o) { return { name: o.name, multi: !!o.multi, required: !!o.required, values: o.values.map(function (v, i) { var x = +((o.prices || [])[i] || 0); return v + (x ? ' | ' + x : ''); }).join('\n') }; });
    var cats = cache.cats || [];
    sheet(p.id ? 'تعديل منتج' : 'منتج جديد', '<form class="f" id="pf" onsubmit="return false"><label>الصور</label><div class="imgs" id="pim"></div>' +
      '<label>اسم المنتج<input name="name" required value="' + esc(p.name) + '"></label>' +
      '<label>النوع<select name="kind"><option value="item">منتج يُشحن أو يُستلم</option><option value="service"' + (p.kind === 'service' ? ' selected' : '') + '>خدمة بموعد</option><option value="digital"' + (p.kind === 'digital' ? ' selected' : '') + '>ملف رقمي</option></select></label>' +
      '<label data-kind="service">مدة الخدمة بالدقائق<input name="duration" type="number" min="5" step="5" value="' + esc(p.duration || 30) + '"></label>' +
      (hasF('booking') ? '' : '<p data-kind="service" style="color:var(--mu);font-size:12.5px">الحجز بالتقويم متاح في الباقة المتقدمة. في باقتك الزبون يطلب الخدمة وتتفقون على الموعد بالواتساب.</p>') +
      '<label>القسم<select name="cat"><option value="">بدون قسم</option>' + cats.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === p.cat ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></label>' +
      '<div class="two"><label>السعر (' + esc(cur()) + ')<input name="price" type="number" step="0.001" min="0" required value="' + esc(p.price) + '"></label><label>سعر الخصم (اختياري)<input name="sale" type="number" step="0.001" min="0" value="' + esc(p.sale == null ? '' : p.sale) + '"></label></div>' +
      '<label data-kind="item digital">المخزون (اتركه فارغًا إن كان غير محدود)<input name="stock" type="number" min="0" value="' + esc(p.stock == null ? '' : p.stock) + '"></label>' +
      '<label>الوصف<textarea name="desc">' + esc(p.desc) + '</textarea></label>' +
      '<label data-kind="digital item">الملفات الرقمية' + (p.kind === 'digital' ? '' : ' (اختياري)') + '<small style="display:block;color:var(--mu);font-weight:400">ترفع الملف هنا (حتى 15 ميجا) أو تحط رابط. الزبون ينزله من «طلباتي» بعد ما تأكد طلبه.</small><input type="file" id="pfu" style="margin:6px 0"><textarea name="files" dir="ltr" style="text-align:right" placeholder="اسم الملف | رابط https://...&#10;مثال: قص الكاميو | https://drive.google.com/...">' + esc((p.files || []).map(function (x) { return x.name + ' | ' + x.url; }).join('\n')) + '</textarea></label>' +
      '<label>الخيارات والإضافات<small style="display:block;color:var(--mu);font-weight:400">مثل الحجم أو اللون أو الإضافات. كل قيمة في سطر، وإذا لها سعر إضافي اكتبه بعد |، مثال: كبير | 1.5</small></label><div id="pop" style="display:grid;gap:8px"></div><button type="button" class="sbtn alt" id="poa" style="width:max-content">+ إضافة خيار</button>' +
      '<label>حقول يعبيها الزبون<small style="display:block;color:var(--mu);font-weight:400">مثل: الاسم على الكيك، صورة للطباعة، تاريخ المناسبة.</small></label><div id="pfl" style="display:grid;gap:8px"></div><button type="button" class="sbtn alt" id="pfa" style="width:max-content">+ إضافة حقل</button>' +
      '<div class="tg">منتج مميز<small>يظهر أولًا في المتجر</small><label class="sw"><input type="checkbox" name="featured"' + (p.featured ? ' checked' : '') + '><span></span></label></div>' +
      '<div class="tg">إخفاء المنتج<small>لا يظهر للعملاء</small><label class="sw"><input type="checkbox" name="hidden"' + (p.hidden ? ' checked' : '') + '><span></span></label></div></form>',
      '<div class="' + (p.id ? 'two' : '') + '"><button class="btn" id="psv">حفظ المنتج</button>' + (p.id ? '<button class="btn alt" id="pdl" style="color:#C0392B">حذف</button>' : '') + '</div>');
    uploader($('#pim'), imgs, 8);
    function dOpts() {
      $('#pop').innerHTML = opts.map(function (o, i) {
        return '<div class="optrow" style="border:1px solid var(--line);border-radius:12px;padding:10px;display:grid;gap:6px"><input placeholder="اسم الخيار، مثال: الحجم" data-i="' + i + '" data-k="name" value="' + esc(o.name) + '">' +
          '<textarea rows="3" placeholder="صغير&#10;وسط | 0.5&#10;كبير | 1" data-i="' + i + '" data-k="values">' + esc(o.values) + '</textarea>' +
          '<div style="display:flex;gap:14px;flex-wrap:wrap;font-size:13px"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-i="' + i + '" data-k="multi"' + (o.multi ? ' checked' : '') + '>يختار أكثر من واحد</label><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-i="' + i + '" data-k="required"' + (o.required ? ' checked' : '') + '>إجباري</label></div>' +
          '<button type="button" class="sbtn alt" data-r="' + i + '" style="color:#C0392B;width:max-content">حذف الخيار</button></div>';
      }).join('');
      $$('#pop [data-k]').forEach(function (inp) { inp.oninput = inp.onchange = function () { opts[+inp.dataset.i][inp.dataset.k] = inp.type === 'checkbox' ? inp.checked : inp.value; }; });
      $$('#pop [data-r]').forEach(function (b) { b.onclick = function () { opts.splice(+b.dataset.r, 1); dOpts(); }; });
      $('#poa').style.display = opts.length >= 6 ? 'none' : '';
    }
    dOpts(); $('#poa').onclick = function () { opts.push({ name: '', values: '', multi: false, required: false }); dOpts(); };
    function dFields() {
      $('#pfl').innerHTML = fields.map(function (f, i) {
        return '<div style="border:1px solid var(--line);border-radius:12px;padding:10px;display:grid;gap:6px"><input placeholder="اسم الحقل، مثال: الاسم على الكيك" data-fi="' + i + '" data-k="l" value="' + esc(f.l) + '">' +
          '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><select data-fi="' + i + '" data-k="type">' + [['text', 'نص'], ['number', 'رقم'], ['date', 'تاريخ'], ['image', 'صورة']].map(function (t) { return '<option value="' + t[0] + '"' + (f.type === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select>' +
          '<label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" data-fi="' + i + '" data-k="req"' + (f.req ? ' checked' : '') + '>إجباري</label>' +
          '<button type="button" class="sbtn alt" data-fr="' + i + '" style="color:#C0392B">حذف</button></div></div>';
      }).join('');
      $$('#pfl [data-k]').forEach(function (inp) { inp.oninput = inp.onchange = function () { fields[+inp.dataset.fi][inp.dataset.k] = inp.type === 'checkbox' ? inp.checked : inp.value; }; });
      $$('#pfl [data-fr]').forEach(function (b) { b.onclick = function () { fields.splice(+b.dataset.fr, 1); dFields(); }; });
      $('#pfa').style.display = fields.length >= 6 ? 'none' : '';
    }
    dFields(); $('#pfa').onclick = function () { fields.push({ l: '', type: 'text', req: false }); dFields(); };
    function kindVis() { var k = $('#pf').kind.value; $$('#pf [data-kind]').forEach(function (el) { el.style.display = el.dataset.kind.split(' ').indexOf(k) >= 0 ? '' : 'none'; }); }
    $('#pf').kind.onchange = kindVis; kindVis();
    $('#pfu').onchange = function () {
      var file = this.files[0], inp = this; if (!file) return;
      if (file.size > 15e6) { toast('الملف أكبر من 15 ميجا، ارفعه على Google Drive وحط الرابط'); inp.value = ''; return; }
      var r = new FileReader(); toast('جارٍ رفع الملف…');
      r.onload = function () {
        call('uploadFile', { name: file.name, data: r.result }).then(function (f) {
          var ta = $('#pf').files; ta.value = (ta.value.trim() ? ta.value.trim() + '\n' : '') + f.name + ' | ' + f.url; inp.value = ''; toast('تم رفع الملف');
        }).catch(function () { inp.value = ''; });
      };
      r.readAsDataURL(file);
    };
    $('#psv').onclick = function () {
      var f = $('#pf'); if (!f.reportValidity()) return; var b = this; busy(b, true);
      call('productSave', { product: { id: p.id, kind: f.kind.value, duration: f.duration.value, fields: fields.filter(function (x) { return x.l.trim(); }), name: f.name.value, cat: f.cat.value, price: f.price.value, sale: f.sale.value, stock: f.stock.value, desc: f.desc.value, images: imgs, featured: f.featured.checked, hidden: f.hidden.checked,
        files: f.files.value.split(/\n/).map(function (ln) { var i = ln.indexOf('|'); return i < 0 ? null : { name: ln.slice(0, i).trim(), url: ln.slice(i + 1).trim() }; }).filter(function (x) { return x && x.url; }),
        options: opts.map(function (o) {
          var rows = o.values.split(/\n|[,،](?![^|]*\|)/).map(function (ln) { var k = ln.split('|'); return { v: k[0].trim(), x: +(k[1] || 0) || 0 }; }).filter(function (r) { return r.v; });
          return { name: o.name.trim(), multi: !!o.multi, required: !!o.required, values: rows.map(function (r) { return r.v; }), prices: rows.map(function (r) { return r.x; }) };
        }) } })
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
        sheet(c.id ? 'تعديل قسم' : 'قسم جديد', '<form class="f" id="cf" onsubmit="return false"><label>اسم القسم<input name="name" required value="' + esc(c.name) + '"></label><label>الترتيب<input name="sort" type="number" value="' + esc(c.sort) + '"></label><label>صورة القسم</label><p style="color:var(--mu);font-size:12.5px;margin:0 0 6px">تطلع في قسم «تصفح الأقسام». إذا ما رفعت صورة، تنعرض صورة أول منتج في القسم.</p><div class="imgs" id="cim"></div><div class="tg">إخفاء القسم<label class="sw"><input type="checkbox" name="hidden"' + (c.hidden === true || c.hidden === 'true' ? ' checked' : '') + '><span></span></label></div></form>',
          '<div class="' + (c.id ? 'two' : '') + '"><button class="btn" id="csv">حفظ</button>' + (c.id ? '<button class="btn alt" id="cdl" style="color:#C0392B">حذف</button>' : '') + '</div>');
        var cimg = c.img ? [c.img] : []; uploader($('#cim'), cimg, 1);
        $('#csv').onclick = function () { var f = $('#cf'); if (!f.reportValidity()) return; call('categorySave', { category: { id: c.id, name: f.name.value, sort: f.sort.value, hidden: f.hidden.checked, img: cimg[0] || '' } }).then(function () { toast('تم الحفظ'); closeSheet(); go('categories'); }); };
        if (c.id) $('#cdl').onclick = function () { if (!confirm('حذف القسم؟ المنتجات تبقى بدون قسم.')) return; call('categoryDelete', { id: c.id }).then(function () { closeSheet(); go('categories'); }); };
      }
      $('#ca').onclick = function () { cs(null); };
      $$('[data-c]').forEach(function (b) { b.onclick = function () { cs(d.categories.filter(function (c) { return c.id === b.dataset.c; })[0]); }; });
    });
  };
  // ---------- customers ----------
  // طلبات التسجيل بالواتساب: الكود يتولد تلقائيًا، وصاحب المتجر يرسله للعميل يدويًا
  function sgnHtml(SU) {
    if (!SU.length) return '';
    return '<div class="card" style="margin-bottom:14px"><b>تسجيلات بانتظار كود التحقق (' + SU.length + ')</b>' + SU.map(function (r) {
      var wa = 'https://wa.me/968' + esc(r.phone) + '?text=' + encodeURIComponent('كود التحقق: ' + r.code);
      return '<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;margin-top:10px;flex-wrap:wrap"><span><b>' + esc(r.name) + '</b><br><span class="mu" dir="ltr">' + esc(r.phone) + '</span> · الكود: <b dir="ltr">' + esc(r.code) + '</b></span>' +
        '<span><a target="_blank" rel="noopener" href="' + wa + '" style="color:#fff;background:#25D366;border-radius:10px;padding:8px 12px;text-decoration:none;font-weight:700">أرسل بالواتساب</a> <button type="button" data-sgrej="' + esc(r.phone) + '" style="color:#C0392B;font-weight:700;padding:8px">رفض</button></span></div>';
    }).join('') + '</div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-sgrej]'); if (!b) return;
    call('signupReject', { phone: b.dataset.sgrej }).then(function () { V.customers(); });
  });
  V.customers = function () {
    Promise.all([call('customers'), call('signups')]).then(function (R) { var L = R[0], SU = R[1];
      $('#va').innerHTML = '<span style="color:var(--mu);font-size:14px">' + L.length + ' عميل</span>';
      $('#vb').innerHTML = sgnHtml(SU) + '<div class="tbl"><div class="tr h" style="grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) 90px 110px 110px"><span>العميل</span><span class="c3">المنطقة</span><span>الطلبات</span><span>المشتريات</span><span></span></div>' +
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
      var logo = s.logo ? [s.logo] : [], bnr = jsonList(s.banners), asst = {}; try { asst = JSON.parse(s.assistant || '{}') || {}; } catch (e) { } var asImg = asst.img ? [asst.img] : [];
      var qa = (asst.qa || []).slice(0, 10);
      var T = function (n, l, h) { return '<div class="tg">' + l + (h ? '<small>' + h + '</small>' : '') + '<label class="sw"><input type="checkbox" name="' + n + '"' + (String(s[n]) === 'true' ? ' checked' : '') + '><span></span></label></div>'; };
      var I2 = function (n, l, extra) { return '<label>' + l + '<input name="' + n + '" value="' + esc(s[n]) + '"' + (extra || '') + '></label>'; };
      $('#va').innerHTML = '<button class="sbtn" id="ssv">حفظ الإعدادات</button>';
      $('#vb').innerHTML = '<form class="setg f" id="sf" onsubmit="return false">' +
        '<div class="card"><h3>هوية المتجر</h3>' + I2('name', 'اسم المتجر') + I2('tagline', 'وصف قصير') +
        '<label>الشعار</label><div class="imgs" id="lgim"></div>' +
        '<p style="color:var(--mu);font-size:13px">الألوان والخط وأقسام الصفحة من <a href="#design" data-v="design">تصميم المتجر</a>.</p></div>' +
        '<div class="card" style="' + (hasF('assistant') ? '' : 'display:none') + '"><h3>المساعد</h3><p style="color:var(--mu);font-size:13px">يظهر للزبون زر محادثة فيه أسئلتك وأجوبتك. إذا ما فهم السؤال يحوّله للواتساب.</p>' +
        '<label>اسم المساعد<input id="asn" value="' + esc(asst.name || '') + '" placeholder="مثال: سعود"></label><label>صورة المساعد (اختيارية)</label><p style="color:var(--mu);font-size:12.5px;margin:0 0 6px">تطلع في زر المحادثة وفي رأس النافذة. الأفضل صورة مربعة، مثل شعارك أو شخصية.</p><div class="imgs" id="asim"></div><div id="aql" style="display:grid;gap:8px"></div><button type="button" class="sbtn alt" id="aqa" style="width:max-content">+ سؤال وجواب</button></div>' +
        '<div class="card"><h3>معلومات التواصل</h3>' +
        '<div class="two">' + I2('whatsapp', 'رقم واتساب الطلبات', ' dir="ltr" style="text-align:right" placeholder="968XXXXXXXX"') + I2('email', 'بريد إشعارات الطلبات', ' type="email" dir="ltr" style="text-align:right"') + '</div>' + I2('instagram', 'حساب إنستقرام', ' dir="ltr" style="text-align:right" placeholder="username"') + I2('notice', 'شريط تنبيه أعلى المتجر (اختياري)', ' placeholder="مثال: التوصيل مجاني للطلبات فوق 20 ر.ع"') + '</div>' +
        '<div class="card"><h3>التوصيل</h3><p style="color:var(--mu);font-size:13px">فعّل المناطق التي توصل إليها وحدد الرسوم.</p>' + del.map(function (d, i) { return '<div class="reg"><b style="font-size:14.5px">' + esc(d.region) + '</b><input type="number" step="0.001" min="0" data-fee="' + i + '" value="' + esc(d.fee) + '"><label class="sw"><input type="checkbox" data-on="' + i + '"' + (d.on !== false ? ' checked' : '') + '><span></span></label></div>'; }).join('') + '</div>' +
        '<div class="card"><h3>الدفع والطلبات</h3>' + T('payCOD', 'الدفع عند الاستلام') + T('payTransfer', 'التحويل البنكي') + '<label>بيانات التحويل البنكي<textarea name="transferInfo" placeholder="اسم البنك، اسم الحساب، رقم الحساب">' + esc(s.transferInfo) + '</textarea></label>' +
        '<div class="tg" style="opacity:.55">Apple Pay<small>قريبًا، ما يظهر للزبائن حاليًا</small><label class="sw"><input type="checkbox" disabled><span></span></label></div>' +
        I2('minOrder', 'الحد الأدنى للطلب (0 = بلا حد)', ' type="number" step="0.001" min="0"') + T('open', 'المتجر يستقبل الطلبات', 'أوقفه مؤقتًا في الإجازات') + '</div>' +
        '<div class="card" style="' + (hasF('shippers') ? '' : 'display:none') + '"><h3>شركات التوصيل</h3><p style="color:var(--mu);font-size:13px">أضف الشركات اللي تشتغل معها. الزبون يشوف فقط الشركات المفعّلة اللي تغطي منطقته. إذا ما أضفت أي شركة، يطبق توصيل المنطقة.</p><div id="shl"></div><button type="button" class="sbtn alt" id="sha" style="width:max-content">+ أضف شركة</button></div>' +
        '<div class="card" style="' + (hasF('offers') ? '' : 'display:none') + '"><h3>العروض والتخفيضات</h3><p style="color:var(--mu);font-size:13px">خصم بنسبة مئوية على منتج معين أو قسم كامل، مع تاريخ البداية والنهاية.</p><div id="ofl"></div><button type="button" class="sbtn alt" id="ofa" style="width:max-content">+ أضف عرض</button></div>' +
        '<div class="card" style="' + (hasF('uv') ? '' : 'display:none') + '"><h3>طباعة UV</h3><p style="color:var(--mu);font-size:13px">الصفحة المرتبة والتصاميم تنحفظ مع الطلب، وتنزلينها من صفحة الطلب. الزبون يشوف طباعة UV بعد ما تحددين السعر.</p>' +
        '<div class="two">' + uvz.map(function (z, i) { return '<label>سعر ' + esc(z.name) + ' (' + esc(cur()) + ')<input type="number" step="0.001" min="0" data-uvp="' + i + '" value="' + esc(z.price) + '" placeholder="لاحقًا"></label>'; }).join('') + '</div></div>' +
        (hasF('staff') ? '<div class="card"><h3>الموظفين</h3><p style="color:var(--mu);font-size:13px">كل موظف يدخل لوحة التحكم بكلمة مروره، ويشوف الطلبات والتجهيز والمواعيد بس.</p><div id="stl"></div><div class="two" style="margin-top:8px"><input id="stn" placeholder="اسم الموظف"><input id="stp" type="password" placeholder="كلمة مروره (6 أحرف أو أكثر)" dir="ltr" autocomplete="new-password"></div><button type="button" class="sbtn alt" id="sta" style="width:max-content;margin-top:8px">+ إضافة موظف</button></div>' : '') +
        '<div class="card"><h3>كلمة المرور</h3><label>كلمة مرور جديدة<input type="password" id="np" autocomplete="new-password" dir="ltr" placeholder="6 أحرف على الأقل"></label><button type="button" class="sbtn alt" id="npb" style="width:max-content">تغيير كلمة المرور</button></div></form>';
      function drawStaff() {
        if (!$('#stl')) return;
        call('staffList').then(function (L) {
          $('#stl').innerHTML = L.length ? L.map(function (m) { return '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--line)"><span>' + esc(m.name) + '</span><button type="button" class="sbtn alt" data-std="' + esc(m.id) + '" style="color:#C0392B">حذف</button></div>'; }).join('') : '<p style="color:var(--mu)">ما فيه موظفين بعد</p>';
          $$('[data-std]').forEach(function (b) { b.onclick = function () { if (!confirm('حذف حساب الموظف؟')) return; call('staffDelete', { id: b.dataset.std }).then(drawStaff); }; });
        });
      }
      if ($('#sta')) { drawStaff(); $('#sta').onclick = function () { call('staffSave', { name: $('#stn').value, pass: $('#stp').value }).then(function () { $('#stn').value = ''; $('#stp').value = ''; toast('تمت إضافة الموظف'); drawStaff(); }); }; }
      $('#npb').onclick = function () { var v = $('#np').value; call('passChange', { pass: v }).then(function () { $('#np').value = ''; toast('تم تغيير كلمة المرور'); }); };

      // ----- shipping companies and offers (editable lists) -----
      function jsonList(x) { try { var v = JSON.parse(x || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
      function newId(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
      function readShip() {
        sh = $$('.sr', $('#shl')).map(function (row, i) {
          return { id: (sh[i] && sh[i].id) || newId('s'), name: row.querySelector('[data-sn]').value.trim(), fee: +row.querySelector('[data-sf]').value || 0, office: row.querySelector('[data-so]').value === '' ? '' : +row.querySelector('[data-so]').value,
            on: row.querySelector('[data-son]').checked, regions: $$('[data-sr]', row).filter(function (c) { return c.checked; }).map(function (c) { return c.value; }) };
        });
      }
      function drawShip() {
        $('#shl').innerHTML = sh.map(function (x, i) {
          return '<div class="sr" style="border:1px solid #ddd;border-radius:12px;padding:10px;margin:8px 0;display:grid;gap:8px">' +
            '<div style="display:flex;gap:8px;align-items:center"><input data-sn value="' + esc(x.name) + '" placeholder="اسم الشركة" style="flex:1"><label class="sw"><input type="checkbox" data-son' + (x.on !== false ? ' checked' : '') + '><span></span></label><button type="button" class="sbtn alt" data-sdel="' + i + '" style="color:#C0392B">حذف</button></div>' +
            '<div class="two"><label style="font-size:13px">توصيل للمنزل (' + esc(cur()) + ')<input data-sf type="number" step="0.001" min="0" value="' + esc(x.fee) + '"></label><label style="font-size:13px">استلام من المكتب (' + esc(cur()) + ')<input data-so type="number" step="0.001" min="0" value="' + esc(x.office == null ? '' : x.office) + '" placeholder="فاضي = ما فيه"></label></div>' +
            '<div style="font-size:13px;color:var(--mu)">المناطق (ما تختار شي = كل المناطق)</div><div style="display:flex;flex-wrap:wrap;gap:6px">' +
            del.map(function (d) { return '<label style="font-size:13px;display:flex;gap:4px;align-items:center;white-space:nowrap"><input type="checkbox" data-sr style="width:16px;height:16px;min-height:0;flex:none;padding:0" value="' + esc(d.region) + '"' + ((x.regions || []).indexOf(d.region) >= 0 ? ' checked' : '') + '>' + esc(d.region) + '</label>'; }).join('') + '</div></div>';
        }).join('') || '<p style="color:var(--mu)">ما فيه شركات بعد</p>';
      }
      $('#shl').onclick = function (e) { var b = e.target.closest('[data-sdel]'); if (!b) return; readShip(); sh.splice(+b.dataset.sdel, 1); drawShip(); };
      $('#sha').onclick = function () { readShip(); sh.push({ id: newId('s'), name: '', fee: 2, office: 1, on: true, regions: [] }); drawShip(); };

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
      uploader($('#lgim'), logo, 1); uploader($('#asim'), asImg, 1);
      function readQA() { qa = $$('.qar', $('#aql')).map(function (r) { return { q: r.querySelector('[data-q]').value.trim(), a: r.querySelector('[data-a]').value.trim() }; }); }
      function drawQA() {
        $('#aql').innerHTML = qa.map(function (x, i) { return '<div class="qar" style="border:1px solid #ddd;border-radius:12px;padding:10px;display:grid;gap:6px"><input data-q value="' + esc(x.q) + '" placeholder="السؤال، مثال: كيف أطلب؟"><textarea data-a placeholder="الجواب">' + esc(x.a) + '</textarea><button type="button" class="sbtn alt" data-qdel="' + i + '" style="color:#C0392B;width:max-content">حذف</button></div>'; }).join('') || '<p style="color:var(--mu)">ما فيه أسئلة بعد</p>';
        $('#aqa').style.display = qa.length >= 10 ? 'none' : '';
      }
      $('#aql').onclick = function (e) { var b = e.target.closest('[data-qdel]'); if (!b) return; readQA(); qa.splice(+b.dataset.qdel, 1); drawQA(); };
      $('#aqa').onclick = function () { readQA(); qa.push({ q: '', a: '' }); drawQA(); };
      drawQA();

      $('#ssv').onclick = function () {
        var f = $('#sf'); if (!f.reportValidity()) return; var b = this; busy(b, true);
        $$('[data-fee]').forEach(function (x) { del[+x.dataset.fee].fee = +x.value || 0; }); $$('[data-on]').forEach(function (x) { del[+x.dataset.on].on = x.checked; });
        readShip(); readOffers();
        var o = { delivery: JSON.stringify(del), shippers: JSON.stringify(sh), offers: JSON.stringify(of) };
        readQA();
        o.logo = logo[0] || '';
        o.assistant = JSON.stringify({ name: $('#asn').value.trim(), img: asImg[0] || '', qa: qa.filter(function (x) { return x.q && x.a; }) });
        ['name', 'tagline', 'whatsapp', 'email', 'instagram', 'notice', 'transferInfo', 'minOrder'].forEach(function (k) { o[k] = String(f[k].value).trim(); });
        o.uvSizes = JSON.stringify(uvz.map(function (z, i) { var inp = $('[data-uvp="' + i + '"]'); return { name: z.name, w: z.w, h: z.h, price: inp ? (+inp.value || '') : z.price }; }));
        o.whatsapp = o.whatsapp.replace(/\D/g, ''); if (o.whatsapp.length === 8) o.whatsapp = '968' + o.whatsapp;
        ['payCOD', 'payTransfer', 'open'].forEach(function (k) { o[k] = f[k].checked ? 'true' : 'false'; });
        call('settingsSave', { settings: o }).then(function (r) { S = ov(r); me(); busy(b, false); toast('تم حفظ الإعدادات'); }).catch(function () { busy(b, false); });
      };
    });
  };
  // ---------- appointments ----------
  V.bookings = function () {
    Promise.all([call('bookings'), call('settings')]).then(function (res) {
      var L = res[0], s = res[1], c = {}; try { c = JSON.parse(s.booking || '{}') || {}; } catch (e) { }
      var days = Array.isArray(c.days) ? c.days : [0, 1, 2, 3, 4, 6];
      $('#va').innerHTML = '<button class="sbtn alt" id="bkh">أوقات الدوام</button>';
      var by = {}; L.forEach(function (b) { (by[b.date] = by[b.date] || []).push(b); });
      $('#vb').innerHTML = L.length ? Object.keys(by).map(function (d) {
        return '<div class="card"><h3>' + esc(dayName(d)) + ' <small style="color:var(--mu);font-weight:400">' + by[d].length + ' موعد</small></h3>' + by[d].map(function (b) {
          return '<div class="it" style="display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--line)"><span><b>' + esc(b.time) + '</b> · ' + esc(b.service) + ' <small style="color:var(--mu)">(' + esc(b.dur) + ' د)</small><br><small>' + esc(b.name) + ' · <a href="https://wa.me/968' + esc(String(b.phone).slice(-8)) + '" target="_blank" rel="noopener" dir="ltr">' + esc(b.phone) + '</a></small></span><span class="' + stCls(b.status) + '">' + esc(b.status) + '</span></div>';
        }).join('') + '</div>';
      }).join('') : '<div class="card" style="color:var(--mu)">ما فيه مواعيد قادمة.</div>';
      $('#bkh').onclick = function () {
        sheet('أوقات الدوام والحجز', '<form class="f" id="bf" onsubmit="return false"><label>أيام الدوام</label><div class="chips" style="display:flex;flex-wrap:wrap;gap:6px">' + DAYN.map(function (n, i) { return '<label style="display:flex;gap:4px;align-items:center;border:1px solid var(--line);border-radius:99px;padding:4px 10px"><input type="checkbox" name="d" value="' + i + '"' + (days.indexOf(i) >= 0 ? ' checked' : '') + '>' + n + '</label>'; }).join('') + '</div>' +
          '<div class="two"><label>يبدأ<input type="time" name="from" value="' + esc(c.from || '09:00') + '"></label><label>ينتهي<input type="time" name="to" value="' + esc(c.to || '21:00') + '"></label></div>' +
          '<div class="two"><label>كم زبون بنفس الوقت<input type="number" name="cap" min="1" max="20" value="' + esc(c.cap || 1) + '"></label><label>أقل وقت قبل الموعد (دقائق)<input type="number" name="lead" min="0" step="15" value="' + esc(c.lead == null ? 60 : c.lead) + '"></label></div>' +
          '<label>الحجز متاح لكم يوم قدام<input type="number" name="max" min="1" max="120" value="' + esc(c.max || 30) + '"></label></form>', '<button class="btn" id="bks">حفظ</button>');
        $('#bks').onclick = function () {
          var f = $('#bf'), b = this; busy(b, true);
          var cfg = { days: $$('[name=d]', f).filter(function (x) { return x.checked; }).map(function (x) { return +x.value; }), from: f.from.value, to: f.to.value, cap: +f.cap.value || 1, lead: +f.lead.value || 0, max: +f.max.value || 30 };
          call('settingsSave', { settings: { booking: JSON.stringify(cfg) } }).then(function () { toast('تم الحفظ'); closeSheet(); go('bookings'); }).catch(function () { busy(b, false); });
        };
      };
    }).catch(function () { });
  };
  // ---------- store design: look and homepage sections ----------
  V.design = function () {
    call('settings').then(function (s) {
      S = ov(s); me();
      var SX = JisrSections, T = SX.TYPES, L = SX.layout(s);
      var look = { theme: s.theme || 'marsa', primary: s.primary || '#225F5B', accent: s.accent || '#3E8E86', font: s.font || 'auto', shape: s.shape || 'round' };
      var bgList = s.bgImage ? [s.bgImage] : [], bgFade = s.bgFade || '60', bgLast = s.bgImage || '';
      var feats = (S._plan && S._plan.features) || [];
      var saveT = 0;
      function save() {
        clearTimeout(saveT);
        saveT = setTimeout(function () {
          call('settingsSave', { settings: { layout: JSON.stringify(L), theme: look.theme, primary: look.primary, accent: look.accent, font: look.font, shape: look.shape, bgImage: bgList[0] || '', bgFade: bgFade } })
            .then(function (r) { S = ov(r); theme(S); toast('تم الحفظ'); });
        }, 500);
      }
      function locked(t) { return !SX.allowed(t, feats); }
      function summary(x) { var v = x.v || {}; return esc(v.title || ''); }
      var opt = function (list, cur) { return Object.keys(list).map(function (k) { return '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + esc(list[k][1]) + '</option>'; }).join(''); };
      $('#va').innerHTML = '<a class="sbtn alt" href="' + HOME + '" target="_blank" rel="noopener">معاينة المتجر</a>';
      $('#vb').innerHTML = '<div class="card f"><h3>الشكل العام</h3>' +
        '<label>الثيم</label><div class="dpick" id="dth" style="margin-bottom:8px">' + Object.keys(SX.THEMES).map(function (k) { return '<button type="button" data-th="' + k + '"' + (k === look.theme ? ' style="border-color:var(--p);box-shadow:0 0 0 2px var(--p)"' : '') + '><b>' + esc(SX.THEMES[k][0]) + '</b><small>' + esc(SX.THEMES[k][1]) + '</small></button>'; }).join('') + '</div>' +
        '<div class="two"><label>اللون الأساسي<input type="color" id="dp" value="' + esc(look.primary) + '"></label><label>اللون الثانوي<input type="color" id="da" value="' + esc(look.accent) + '"></label></div>' +
        '<div class="two"><label>الخط<select id="df">' + opt(SX.FONTS, look.font) + '</select></label><label>الزوايا<select id="dsh">' + opt(SX.SHAPES, look.shape) + '</select></label></div>' +
        '<label>خلفية الموقع</label><p style="color:var(--mu);font-size:12.5px;margin:0 0 6px">صورة تظهر ورا كل صفحات المتجر. اختاري صورة هادية بدون كلام، والأفضل بالطول.</p><div class="imgs" id="dbg"></div>' +
        '<label>وضوح الخلفية<select id="dbf"><option value="30"' + (bgFade === '30' ? ' selected' : '') + '>واضحة</option><option value="60"' + (bgFade === '60' ? ' selected' : '') + '>متوسطة</option><option value="80"' + (bgFade === '80' ? ' selected' : '') + '>خفيفة جدًا</option></select></label>' +
        '<button type="button" class="sbtn alt" id="dpre" style="width:max-content">تغيير القالب</button></div>' +
        '<div class="card"><h3>أقسام الصفحة الرئيسية</h3><p style="color:var(--mu);font-size:13px">رتّب الأقسام بالأسهم، وشغّل أو طفّ أي قسم، واضغط «تعديل» لتغيير محتواه. التغييرات تنحفظ مباشرة.</p><div id="dl" class="dlist"></div>' +
        '<button type="button" class="sbtn" id="dadd" style="width:max-content;margin-top:10px">+ إضافة قسم</button></div>';
      uploader($('#dbg'), bgList, 1);
      $('#dbf').onchange = function () { bgFade = this.value; save(); };
      clearInterval(window.__bgT); window.__bgT = setInterval(function () { var cur = bgList[0] || ''; if (cur !== bgLast && $('#dbg')) { bgLast = cur; save(); } }, 800);
      $('#dpre').onclick = function () {
        call('presets').then(function (P) {
          sheet('اختر قالب', '<p style="color:var(--mu);font-size:13px;margin-bottom:10px">القالب يغيّر أقسام صفحتك الرئيسية ونصوصها. منتجاتك وطلباتك ما تتأثر.</p><div class="dpick">' + P.map(function (p) {
            return '<button type="button" data-pre="' + esc(p.key) + '"' + (p.key === s.kind ? ' style="border-color:var(--p)"' : '') + '><b><i style="display:inline-block;width:12px;height:12px;border-radius:50%;background:' + esc(p.primary) + ';margin-left:4px"></i><i style="display:inline-block;width:12px;height:12px;border-radius:50%;background:' + esc(p.accent) + ';margin-left:8px"></i>' + esc(p.label) + (p.key === s.kind ? ' (الحالي)' : '') + '</b><small>' + esc(p.hint) + '</small></button>';
          }).join('') + '</div><div class="tg" style="margin-top:12px">استخدم ألوان وخط القالب بعد<label class="sw"><input type="checkbox" id="plook" checked><span></span></label></div>');
          $('#sh-b').onclick = function (e) {
            var b = e.target.closest('[data-pre]'); if (!b) return;
            if (!confirm('تبدّل أقسام الصفحة الرئيسية بقالب «' + b.querySelector('b').textContent.replace(' (الحالي)', '') + '»؟ التعديلات الحالية على الأقسام بتروح.')) return;
            call('applyPreset', { kind: b.dataset.pre, look: $('#plook').checked }).then(function () { closeSheet(); toast('تم تطبيق القالب'); V.design(); });
          };
        });
      };
      $('#dth').onclick = function (e) {
        var b = e.target.closest('[data-th]'); if (!b) return; look.theme = b.dataset.th;
        $$('#dth [data-th]').forEach(function (x) { x.style.borderColor = x === b ? 'var(--p)' : ''; x.style.boxShadow = x === b ? '0 0 0 2px var(--p)' : ''; });
        save();
      };
      ['dp', 'da', 'df', 'dsh'].forEach(function (id) { $('#' + id).onchange = function () { look.primary = $('#dp').value; look.accent = $('#da').value; look.font = $('#df').value; look.shape = $('#dsh').value; save(); }; });

      function draw() {
        $('#dl').innerHTML = L.map(function (x, i) {
          var t = T[x.t], lk = locked(x.t);
          return '<div class="drow' + (x.on === false || lk ? ' off' : '') + '"><div class="dtx"><b>' + esc(t.label) + '</b><small>' + (lk ? '🔒 غير متاح في باقتك' : summary(x) || esc(t.hint)) + '</small></div>' +
            '<div class="dbt"><button type="button" data-up="' + i + '"' + (i ? '' : ' disabled') + ' aria-label="لفوق">↑</button><button type="button" data-dn="' + i + '"' + (i < L.length - 1 ? '' : ' disabled') + ' aria-label="لتحت">↓</button>' +
            '<button type="button" data-ed="' + i + '">تعديل</button>' +
            (t.fixed ? '' : '<label class="sw"><input type="checkbox" data-on="' + i + '"' + (x.on !== false ? ' checked' : '') + '><span></span></label>') + '</div></div>';
        }).join('');
      }
      $('#dl').onclick = function (e) {
        var b = e.target.closest('button'); if (!b) return;
        var i;
        if (b.dataset.up) { i = +b.dataset.up; L.splice(i - 1, 0, L.splice(i, 1)[0]); draw(); save(); }
        else if (b.dataset.dn) { i = +b.dataset.dn; L.splice(i + 1, 0, L.splice(i, 1)[0]); draw(); save(); }
        else if (b.dataset.ed) edit(+b.dataset.ed);
      };
      $('#dl').onchange = function (e) { var c = e.target; if (c.dataset.on) { L[+c.dataset.on].on = c.checked; draw(); save(); } };
      $('#dadd').onclick = function () {
        sheet('إضافة قسم', '<div class="dpick">' + SX.ORDER.filter(function (t) { return !T[t].fixed; }).map(function (t) {
          var lk = locked(t), has = T[t].one && L.some(function (y) { return y.t === t; });
          return '<button type="button" data-add="' + t + '"' + (lk || has ? ' disabled' : '') + '><b>' + esc(T[t].label) + '</b><small>' + (lk ? '🔒 متاح في باقة أعلى' : has ? 'موجود في صفحتك' : esc(T[t].hint)) + '</small></button>';
        }).join('') + '</div>');
        $('#sh-b').onclick = function (e) {
          var b = e.target.closest('[data-add]'); if (!b || b.disabled) return;
          var x = SX.make(b.dataset.add), at = L.findIndex(function (y) { return y.t === 'products'; });
          L.splice(at < 0 ? L.length : at, 0, x); closeSheet(); draw(); save(); edit(L.indexOf(x));
        };
      };

      function edit(i) {
        var x = L[i], t = T[x.t], v = JSON.parse(JSON.stringify(x.v || {})), lists = {};
        var html = t.fields.map(function (f) {
          var val = v[f.k] == null ? '' : v[f.k], show = f.show ? ' data-show="' + f.show.join(' ') + '"' : '';
          if (f.kind === 'select') return '<label' + show + '>' + esc(f.l) + '<select data-k="' + f.k + '">' + f.opts.map(function (o) {
            var lk = o[2] && feats.indexOf(o[2]) < 0; return '<option value="' + o[0] + '"' + (o[0] === val ? ' selected' : '') + (lk ? ' disabled' : '') + '>' + esc(o[1]) + (lk ? ' 🔒' : '') + '</option>'; }).join('') + '</select></label>';
          if (f.kind === 'textarea') return '<label' + show + '>' + esc(f.l) + '<textarea data-k="' + f.k + '" placeholder="' + esc(f.ph || '') + '">' + esc(val) + '</textarea></label>';
          if (f.kind === 'image' || f.kind === 'images') { lists[f.k] = f.kind === 'image' ? (val ? [val] : []) : (val || []).slice(); return '<div' + show + '><label>' + esc(f.l) + '</label><div class="imgs" data-img="' + f.k + '"></div></div>'; }
          if (f.kind === 'items') { lists[f.k] = (val || []).slice(); return '<div' + show + '><label>' + esc(f.l) + '</label><div data-items="' + f.k + '" style="display:grid;gap:8px"></div><button type="button" class="sbtn alt" data-iadd="' + f.k + '" style="width:max-content;margin-top:6px">+ إضافة</button></div>'; }
          var type = f.kind === 'datetime' ? 'datetime-local' : f.kind === 'url' ? 'url' : 'text';
          return '<label' + show + '>' + esc(f.l) + '<input type="' + type + '" data-k="' + f.k + '" value="' + esc(val) + '" placeholder="' + esc(f.ph || '') + '"' + (type === 'url' ? ' dir="ltr"' : '') + '></label>';
        }).join('');
        sheet(t.label, '<div class="f" id="ef">' + html + '</div>', '<div class="' + (t.fixed ? '' : 'two') + '"><button class="btn" id="eok">تم</button>' + (t.fixed ? '' : '<button class="btn alt" id="edel" style="color:#C0392B">حذف القسم</button>') + '</div>');
        var form = $('#ef');
        t.fields.forEach(function (f) {
          if (f.kind === 'image' || f.kind === 'images') uploader($('[data-img="' + f.k + '"]', form), lists[f.k], f.kind === 'image' ? 1 : f.max || 8);
          if (f.kind === 'items') drawItems(f);
        });
        function readItems(f) { lists[f.k] = $$('[data-items="' + f.k + '"] .irow', form).map(function (r) { var o = {}; f.sub.forEach(function (sf) { o[sf.k] = r.querySelector('[data-sk="' + sf.k + '"]').value.trim(); }); return o; }); }
        function drawItems(f) {
          var box = $('[data-items="' + f.k + '"]', form);
          box.innerHTML = lists[f.k].map(function (it, j) {
            return '<div class="irow" style="border:1px solid #ddd;border-radius:12px;padding:10px;display:grid;gap:6px">' + f.sub.map(function (sf) {
              return sf.area ? '<textarea data-sk="' + sf.k + '" placeholder="' + esc(sf.l) + '">' + esc(it[sf.k] || '') + '</textarea>' : '<input data-sk="' + sf.k + '" placeholder="' + esc(sf.l) + '" value="' + esc(it[sf.k] || '') + '">';
            }).join('') + '<button type="button" class="sbtn alt" data-idel="' + j + '" style="color:#C0392B;width:max-content">حذف</button></div>';
          }).join('');
          $('[data-iadd="' + f.k + '"]', form).style.display = lists[f.k].length >= (f.max || 10) ? 'none' : '';
          $$('[data-idel]', box).forEach(function (b) { b.onclick = function () { readItems(f); lists[f.k].splice(+b.dataset.idel, 1); drawItems(f); }; });
        }
        t.fields.forEach(function (f) { if (f.kind === 'items') $('[data-iadd="' + f.k + '"]', form).onclick = function () { readItems(f); var o = {}; f.sub.forEach(function (sf) { o[sf.k] = ''; }); lists[f.k].push(o); drawItems(f); }; });
        function vis() { var st = $('[data-k="style"]', form); var cur = st ? st.value : ''; $$('[data-show]', form).forEach(function (el) { el.style.display = el.dataset.show.split(' ').indexOf(cur) >= 0 ? '' : 'none'; }); }
        if ($('[data-k="style"]', form)) $('[data-k="style"]', form).onchange = vis;
        vis();
        $('#eok').onclick = function () {
          $$('[data-k]', form).forEach(function (el) { v[el.dataset.k] = el.value.trim(); });
          t.fields.forEach(function (f) {
            if (f.kind === 'image') v[f.k] = lists[f.k][0] || '';
            if (f.kind === 'images') v[f.k] = lists[f.k].slice();
            if (f.kind === 'items') { readItems(f); v[f.k] = lists[f.k].filter(function (it) { return f.sub.some(function (sf) { return it[sf.k]; }); }); }
          });
          x.v = v; closeSheet(); draw(); save();
        };
        if (!t.fixed) $('#edel').onclick = function () { if (!confirm('حذف قسم «' + t.label + '»؟')) return; L.splice(i, 1); closeSheet(); draw(); save(); };
      }
      draw();
    }).catch(function () { });
  };
  V.more = function () {
    $('#vb').innerHTML = '<div class="card more">' + (hasF('booking') ? [['bookings', 'المواعيد']] : []).concat([['design', 'تصميم المتجر'], ['categories', 'الأقسام'], ['customers', 'العملاء']]).concat(hasF('coupons') ? [['coupons', 'الكوبونات']] : []).concat([['settings', 'الإعدادات']]).map(function (n) { return '<button data-v="' + n[0] + '">' + svg(n[0]) + n[1] + '</button>'; }).join('') +
      '<a class="more-a" href="' + HOME + '" target="_blank" style="display:none"></a></div><div style="display:grid;gap:8px;margin-top:14px"><a class="btn alt" href="' + HOME + '" target="_blank">عرض المتجر</a><button class="btn alt" id="lo2" style="color:#C0392B">تسجيل الخروج</button></div>';
    $('#lo2').onclick = function () { Jisr.setToken(''); login(); };
  };

  function boot() {
    shell();
    startPoll();
    call('settings').then(function (s) { S = ov(s); me(); var v = (location.hash || '').slice(1); go(V[v] ? v : 'home'); setTimeout(function () { ['orders', 'prep', 'products', 'customers', 'coupons'].forEach(function (a, i) { setTimeout(function () { prefetch(a); }, i * 400); }); }, 1500); });
  }
  if (Jisr.token()) boot(); else login();
})();
