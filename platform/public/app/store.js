(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var D = { settings: {}, categories: [], products: [] }, cat = '', q = '';
  document.addEventListener('input', function (e) { if (e.target && e.target.id === 'q') { q = e.target.value.trim(); renderGrid(); } });
  var CK = 'jisr:' + Jisr.store + ':cart';
  var cart = []; try { cart = JSON.parse(localStorage.getItem(CK) || '[]'); } catch (e) { }
  function saveCart() { try { localStorage.setItem(CK, JSON.stringify(cart)); } catch (e) { } badge(); }
  var cur = function () { return D.settings.currency || 'ر.ع'; };
  var money = function (n) { return (Math.round(n * 1000) / 1000).toFixed(3).replace(/\.?0+$/, function (m) { return m.indexOf('.') === 0 && m.length === 4 ? '' : m; }); };
  function fm(n) { var s = (Math.round(n * 1000) / 1000).toString(); return s; }
  var I = {
    cart: '<svg viewBox="0 0 24 24"><path d="M3 4h2l2.4 11h11L21 7H6.2"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg>',
    track: '<svg viewBox="0 0 24 24"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    wa: '<svg viewBox="0 0 24 24" width="22" height="22" fill="#fff"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 13.6c-.2.6-1.3 1.2-1.8 1.3-.5.1-1 .1-3.3-.8-2.8-1.1-4.6-4-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.7-.1l.9-1.1c.2-.3.4-.2.7-.1l2 .9c.3.2.5.2.5.3.1.2.1.6-.1 1.2z"/></svg>'
  };
  function toast(t) { var e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove('on'); }, 2200); }
  function price(p) { var u = p.sale != null && p.sale > 0 && p.sale < p.price; return '<div class="price">' + fm(u ? p.sale : p.price) + ' <small>' + esc(cur()) + '</small>' + (u ? '<s>' + fm(p.price) + '</s>' : '') + '</div>'; }
  function unit(p) { return p.sale != null && p.sale > 0 && p.sale < p.price ? p.sale : p.price; }
  function img(p) { return p.images && p.images[0] ? p.images[0] : 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#eee"/></svg>'); }
  function prod(id) { return D.products.filter(function (p) { return p.id === id; })[0]; }

  // ---------- sheets ----------
  var open = null;
  function sheet(title, body, foot) {
    $('#sh-t').textContent = title; $('#sh-b').innerHTML = body; $('#sh-f').innerHTML = foot || ''; $('#sh-f').style.display = foot ? '' : 'none';
    $('#sh-b').scrollTop = 0; $('#ov').classList.add('on'); $('#sh').classList.add('on'); open = true;
  }
  function closeSheet() { $('#ov').classList.remove('on'); $('#sh').classList.remove('on'); open = null; }

  // ---------- render ----------
  function theme() {
    var s = D.settings, r = document.documentElement.style;
    if (s.primary) r.setProperty('--p', s.primary); if (s.accent) r.setProperty('--a', s.accent);
    var bgu = String(s.bgImage || ''), bgd = document.getElementById('sitebg');
    if (/^\/f\/[a-z0-9]+$/.test(bgu) || /^https:\/\//.test(bgu)) {
      if (!bgd) { bgd = document.createElement('div'); bgd.id = 'sitebg'; document.body.insertBefore(bgd, document.body.firstChild); }
      bgd.style.backgroundImage = 'url("' + bgu.replace(/"/g, '') + '")'; bgd.style.setProperty('--bgf', (+s.bgFade || 60) / 100); document.body.classList.add('hasbg');
    } else { if (bgd) bgd.remove(); document.body.classList.remove('hasbg'); }
    document.title = s.name || 'متجر';
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = s.primary || '#225F5B';
    $('#brand').innerHTML = (s.logo ? '<img src="' + esc(s.logo) + '" alt="">' : '<span class="ph">' + esc((s.name || 'م').trim().charAt(0)) + '</span>') + '<b>' + esc(s.name) + '</b>';
    $('#notice').innerHTML = ''; $('#notice').style.display = 'none'; // the announcement shows once, in the moving bar below
    var ml = s.menuLabel || 'المنتجات';
    document.querySelectorAll('.subnav a[href="#grid"]').forEach(function (a) { a.textContent = ml; });
    document.querySelectorAll('.tabs a[href="#grid"]').forEach(function (a) { var t = a.lastChild; if (t && t.nodeType === 3) t.textContent = ml; });
    var qi = $('#q'); if (qi) qi.placeholder = ml === 'المنتجات' ? 'ابحث عن أي منتج' : 'ابحث في ' + ml;
    var wa = $('#wa'); if (wa && s.whatsapp) { wa.href = 'https://wa.me/' + String(s.whatsapp).replace(/\D/g, ''); wa.style.display = ''; }
    var tk = $('#tick'); if (s.notice) { tk.innerHTML = '<span>' + esc(s.notice) + '</span><span>' + esc(s.notice) + '</span>'; tk.style.display = ''; } else { tk.style.display = 'none'; }
    var links = [];
    if (s.whatsapp) links.push('<a href="https://wa.me/' + esc(s.whatsapp) + '" target="_blank" rel="noopener">واتساب</a>');
    if (s.instagram) links.push('<a href="https://instagram.com/' + esc(String(s.instagram).replace(/^@/, '')) + '" target="_blank" rel="noopener">إنستقرام</a>');
    if ((s.uvSizes || []).some(function (z) { return z.orderable; })) links.push('<a href="#" data-act="uv">طلب مخصص</a>');
    links.push('<a href="#" data-act="track">تتبع طلبك</a>');
    $('#ftl').innerHTML = links.join(' · ');
    $('#fname').textContent = '© ' + new Date().getFullYear() + ' ' + (s.name || '');
  }
  function renderCats() {
    if (!$('#cats')) return;
    var used = {}; D.products.forEach(function (p) { used[p.cat] = 1; });
    var cs = D.categories.filter(function (c) { return used[c.id]; });
    $('#cats').innerHTML = cs.length ? '<button class="chip' + (cat ? '' : ' on') + '" data-cat="">الكل</button>' + cs.map(function (c) { return '<button class="chip' + (cat === c.id ? ' on' : '') + '" data-cat="' + esc(c.id) + '">' + esc(c.name) + '</button>'; }).join('') : '';
  }
  function renderGrid() {
    var list = D.products.filter(function (p) { return (!cat || p.cat === cat) && (!q || (p.name + ' ' + p.desc).indexOf(q) >= 0); });
    list.sort(function (a, b) { return (b.featured ? 1 : 0) - (a.featured ? 1 : 0); });
    var c = D.categories.filter(function (x) { return x.id === cat; })[0];
    if (!$('#grid')) return;
    $('#gt').textContent = c ? c.name : ($('#gt').dataset.def || 'كل المنتجات');
    $('#grid').innerHTML = list.length ? list.map(card).join('') : '<div class="empty">لا توجد منتجات هنا بعد</div>';
  }
  function card(p) {
    var out = p.kind === 'item' && p.stock === 0, sale = p.sale != null && p.sale > 0 && p.sale < p.price;
    return '<button class="pc" data-p="' + esc(p.id) + '"><div class="im"><img loading="lazy" src="' + esc(img(p)) + '" alt="">' + (out ? '<span class="tag out">نفدت الكمية</span>' : sale ? '<span class="tag">خصم</span>' : '') + '</div><div class="tx">' + (cn(p.cat) ? '<small class="ct">' + esc(cn(p.cat)) + '</small>' : '') + '<span class="nm">' + esc(p.name) + '</span>' + (p.kind === 'service' && p.duration ? '<small class="kt">⏱ ' + p.duration + ' د</small>' : p.kind === 'digital' ? '<small class="kt">⬇ ملف رقمي</small>' : '') + price(p) + (out ? '' : '<span class="add">' + (p.kind === 'service' ? 'احجز الآن' : 'أضف إلى السلة') + '</span>') + '</div></button>';
  }
  function cn(id) { var c = id && D.categories.filter(function (x) { return x.id === id; })[0]; return c ? c.name : ''; }
  function drawPage() {
    var c = { D: D, s: D.settings, features: D.features || [], card: card };
    JisrSections.applyLook(D.settings);
    $('#secs').innerHTML = JisrSections.page(c);
    JisrSections.start($('#secs'));
  }
  function badge() { var n = cart.reduce(function (m, x) { return m + x.qty; }, 0); var b = $('#cnt'); b.textContent = n; b.style.display = n ? '' : 'none'; }

  // ---------- product ----------
  function hasF(f) { return (D.features || []).indexOf(f) >= 0; }
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  function isBook(p) { return p.kind === 'service' && hasF('booking'); }
  function extraOf(p, sel) {
    var e = 0;
    (p.options || []).forEach(function (o) { var v = sel && sel[o.name]; (Array.isArray(v) ? v : v ? [v] : []).forEach(function (x) { var i = o.values.indexOf(x); if (i >= 0) e += +((o.prices || [])[i] || 0); }); });
    return Math.round(e * 1000) / 1000;
  }
  function optText(sel) { return Object.keys(sel || {}).map(function (k) { var v = sel[k]; return Array.isArray(v) ? v.join('، ') : v; }).filter(Boolean).join('، '); }
  function extraText(c) {
    var p = prod(c.id), out = [];
    (c.fields || []).forEach(function (v, i) { var f = p && p.fields[i]; if (!f || !v) return; out.push(f.type === 'image' ? '📷 ' + f.l : f.l + ': ' + v); });
    if (c.slot) out.push('📅 ' + dayName(c.slot.date) + ' ' + c.slot.time);
    return out.join(' · ');
  }
  function dayName(d) { var t = new Date(d + 'T00:00:00Z'); return DAYS[t.getUTCDay()] + ' ' + t.getUTCDate() + '/' + (t.getUTCMonth() + 1); }
  function bookDays() {
    var c = {}; try { c = JSON.parse(D.settings.booking || '{}') || {}; } catch (e) { }
    var days = Array.isArray(c.days) ? c.days.map(Number) : [0, 1, 2, 3, 4, 6], max = Math.min(+c.max || 30, 21), out = [];
    var base = new Date(Date.now() + 4 * 3600e3);
    for (var i = 0; i <= max && out.length < 14; i++) { var d = new Date(base.getTime() + i * 864e5); if (days.indexOf(d.getUTCDay()) >= 0) out.push(d.toISOString().slice(0, 10)); }
    return out;
  }
  function shrink(file, max) {
    return new Promise(function (ok, bad) {
      var r = new FileReader(); r.onerror = bad;
      r.onload = function () { var im = new Image(); im.onerror = bad; im.onload = function () { var k = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); ok(cv.toDataURL('image/jpeg', 0.85)); }; im.src = r.result; };
      r.readAsDataURL(file);
    });
  }
  function showProduct(id) {
    var p = prod(id); if (!p) return; var sel = {}, qty = 1, fv = [], slot = null, book = isBook(p);
    (p.options || []).forEach(function (o) { sel[o.name] = o.multi ? [] : o.values[0]; });
    var kindTag = p.kind === 'service' ? (p.duration ? '<span class="ktag">⏱ ' + p.duration + ' دقيقة</span>' : '') : p.kind === 'digital' ? '<span class="ktag">⬇ ملف رقمي</span>' : '';
    function body() {
      return '<div class="pd"><div class="gal">' + (p.images.length ? p.images : [img(p)]).map(function (u) { return '<img src="' + esc(u) + '" alt="">'; }).join('') + '</div><h3>' + esc(p.name) + '</h3><div id="pp">' + price(p) + '</div>' + kindTag + (p.desc ? '<p>' + esc(p.desc) + '</p>' : '') +
        (p.options || []).map(function (o, oi) {
          return '<div class="opt"><b>' + esc(o.name) + (o.required ? ' <small style="color:#C0392B">*</small>' : '') + (o.multi ? ' <small>(اختر أكثر من واحد)</small>' : '') + '</b><div class="chips">' + o.values.map(function (v, vi) {
            var x = +((o.prices || [])[vi] || 0), on = o.multi ? sel[o.name].indexOf(v) >= 0 : sel[o.name] === v;
            return '<button class="chip' + (on ? ' on' : '') + '" data-oi="' + oi + '" data-vi="' + vi + '">' + esc(v) + (x > 0 ? ' <small>+' + fm(x) + '</small>' : '') + '</button>';
          }).join('') + '</div></div>';
        }).join('') +
        (p.fields || []).map(function (f, i) {
          var lab = '<b>' + esc(f.l) + (f.req ? ' <small style="color:#C0392B">*</small>' : '') + '</b>';
          if (f.type === 'image') return '<div class="opt">' + lab + '<label class="pfimg"><input type="file" accept="image/*" data-fi="' + i + '"><span id="pfi' + i + '">' + (fv[i] ? '<img src="' + fv[i] + '" alt="">' : '+ ارفع صورة') + '</span></label></div>';
          var t = f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text';
          return '<div class="opt">' + lab + '<input class="pfin" type="' + t + '" data-fi="' + i + '" value="' + esc(fv[i] || '') + '"></div>';
        }).join('') +
        (book ? '<div class="opt"><b>اختر اليوم</b><div class="chips days">' + bookDays().map(function (d) { return '<button class="chip" data-day="' + d + '">' + esc(dayName(d)) + '</button>'; }).join('') + '</div><b style="display:block;margin-top:12px">اختر الوقت</b><div id="slots" class="chips" style="margin-top:6px"><small style="color:var(--mu)">اختر اليوم أولًا</small></div></div>' : '') +
        (book ? '' : '<div class="opt"><b>الكمية</b><div class="qty"><button data-q="1">+</button><span id="pq">' + qty + '</span><button data-q="-1">−</button></div>' + (p.kind === 'item' && p.stock != null && p.stock > 0 && p.stock <= 5 ? '<small style="color:#C0392B;display:block;margin-top:6px">متبقٍ ' + p.stock + ' فقط</small>' : '') + '</div>') + '</div>';
    }
    function showPrice() { var e = extraOf(p, sel); $('#pp').innerHTML = price(p) + (e > 0 ? '<small style="color:var(--mu)">+ ' + fm(e) + ' إضافات = <b>' + fm(unit(p) + e) + '</b> ' + esc(cur()) + '</small>' : ''); }
    var out = p.kind === 'item' && p.stock === 0;
    sheet(p.kind === 'service' ? 'تفاصيل الخدمة' : 'تفاصيل المنتج', body(), '<button class="btn" id="add"' + (out ? ' disabled' : '') + '>' + (out ? 'نفدت الكمية' : book ? 'احجز الموعد' : 'أضف إلى السلة') + '</button>');
    showPrice();
    $('#sh-b').onclick = function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.dataset.oi != null) {
        var o = p.options[+t.dataset.oi], v = o.values[+t.dataset.vi];
        if (o.multi) { var L = sel[o.name], k = L.indexOf(v); if (k >= 0) L.splice(k, 1); else L.push(v); t.classList.toggle('on', k < 0); }
        else { sel[o.name] = v; t.parentNode.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c === t); }); }
        showPrice();
      }
      if (t.dataset.q) { qty = Math.max(1, qty + (+t.dataset.q)); if (p.kind === 'item' && p.stock != null) qty = Math.min(qty, p.stock); $('#pq').textContent = qty; }
      if (t.dataset.day) {
        slot = null; $$('.days .chip').forEach(function (c) { c.classList.toggle('on', c === t); });
        var day = t.dataset.day; $('#slots').innerHTML = '<small>جارٍ تحميل المواعيد…</small>';
        Jisr.call('slots', { id: p.id, date: day }).then(function (L) {
          $('#slots').innerHTML = L.length ? L.map(function (tm) { return '<button class="chip" data-tm="' + esc(tm) + '" data-d="' + day + '">' + esc(tm) + '</button>'; }).join('') : '<small>ما فيه مواعيد فاضية في هذا اليوم</small>';
        }).catch(function (er) { $('#slots').innerHTML = '<small>' + esc(er.message) + '</small>'; });
      }
      if (t.dataset.tm) { slot = { date: t.dataset.d, time: t.dataset.tm }; $$('#slots .chip').forEach(function (c) { c.classList.toggle('on', c === t); }); }
    };
    $('#sh-b').oninput = function (e) { var i = e.target.dataset.fi; if (i != null && e.target.type !== 'file') fv[+i] = e.target.value.trim(); };
    $('#sh-b').onchange = function (e) {
      var inp = e.target; if (inp.type !== 'file' || !inp.files[0]) return; var i = +inp.dataset.fi;
      $('#pfi' + i).textContent = 'جارٍ تجهيز الصورة…';
      shrink(inp.files[0], 1400).then(function (d) { fv[i] = d; $('#pfi' + i).innerHTML = '<img src="' + d + '" alt="">'; }).catch(function () { $('#pfi' + i).textContent = 'تعذّر قراءة الصورة'; });
    };
    if (!out) $('#add').onclick = function () {
      for (var i = 0; i < (p.options || []).length; i++) { var o = p.options[i], v = sel[o.name]; if (o.required && !(Array.isArray(v) ? v.length : v)) return toast('اختر «' + o.name + '»'); }
      for (var j = 0; j < (p.fields || []).length; j++) { if (p.fields[j].req && !fv[j]) return toast((p.fields[j].type === 'image' ? 'ارفع ' : 'اكتب ') + '«' + p.fields[j].l + '»'); }
      if (book && !slot) return toast('اختر اليوم والوقت');
      var opts = JSON.parse(JSON.stringify(sel)), unique = book || (p.fields || []).length;
      var key = unique ? p.id + '|' + Date.now() : p.id + '|' + JSON.stringify(opts), ex = cart.filter(function (x) { return x.key === key; })[0];
      if (ex) ex.qty += qty; else cart.push({ key: key, id: p.id, opts: opts, fields: fv.slice(), slot: slot, qty: book ? 1 : qty });
      saveCart(); closeSheet(); toast(book ? 'أُضيف الموعد إلى السلة' : 'أُضيف إلى السلة');
    };
  }

  // ---------- cart ----------
  function lines() {
    return cart.map(function (c) { var p = prod(c.id); return p ? { c: c, p: p, total: Math.round((unit(p) + extraOf(p, c.opts)) * c.qty * 1000) / 1000 } : null; }).filter(Boolean);
  }
  function showCart() {
    cart = cart.filter(function (c) { return prod(c.id); }); saveCart();
    var L = lines();
    if (!L.length) return sheet('السلة', '<div class="empty">سلتك فارغة</div>', '<button class="btn alt" data-act="close">تصفّح المنتجات</button>');
    var sub = L.reduce(function (m, x) { return m + x.total; }, 0);
    sheet('السلة', L.map(function (x, i) {
      var o = [optText(x.c.opts), extraText(x.c)].filter(Boolean).join(' · ');
      return '<div class="ci"><img src="' + esc(img(x.p)) + '" alt=""><div class="t"><b>' + esc(x.p.name) + '</b><small>' + esc(o) + '</small><div class="row" style="margin-top:6px;justify-content:space-between">' + (x.c.slot ? '<span></span>' : '<div class="qty"><button data-cq="' + i + '" data-d="1">+</button><span>' + x.c.qty + '</span><button data-cq="' + i + '" data-d="-1">−</button></div>') + '<b>' + fm(x.total) + ' <small>' + esc(cur()) + '</small></b></div></div><button class="rm" data-rm="' + i + '">حذف</button></div>';
    }).join('') + '<div class="tot"><div class="g"><span>المجموع</span><span>' + fm(sub) + ' ' + esc(cur()) + '</span></div></div>' + (D.settings.minOrder > 0 && sub < D.settings.minOrder ? '<p class="msg err" style="margin-top:10px">الحد الأدنى للطلب ' + D.settings.minOrder + ' ' + esc(cur()) + '</p>' : ''),
      '<button class="btn" data-act="checkout"' + (D.settings.minOrder > 0 && sub < D.settings.minOrder ? ' disabled' : '') + '>إتمام الطلب</button>');
    $('#sh-b').onclick = function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.dataset.cq) { var c = cart[+t.dataset.cq], p = prod(c.id); c.qty = Math.max(1, c.qty + (+t.dataset.d)); if (p.kind === 'item' && p.stock != null) c.qty = Math.min(c.qty, Math.max(1, p.stock)); saveCart(); showCart(); }
      if (t.dataset.rm) { cart.splice(+t.dataset.rm, 1); saveCart(); showCart(); }
    };
  }

  // ---------- checkout ----------
  var coupon = null, pendingUV = null;
  function showCheckout() {
    var s = D.settings, L = lines(); if (!L.length && !pendingUV) return showCart();
    var sub = L.reduce(function (m, x) { return m + x.total; }, 0) + (pendingUV ? pendingUV.price : 0);
    var prev = {}; try { prev = JSON.parse(localStorage.getItem('jisr:buyer') || '{}'); } catch (e) { }
    var regs = s.delivery || [], shippers = s.shippers || [];
    var cod = String(s.payCOD) !== 'false', tr = String(s.payTransfer) === 'true';
    // with shipping companies set up, the customer picks one that covers the region; otherwise the region fee applies
    var needShip = !!pendingUV || L.some(function (x) { return x.p.kind !== 'service' && x.p.kind !== 'digital'; });
    if (!needShip) shippers = [];
    function shipOptions(region) { return shippers.filter(function (x) { return !x.regions || !x.regions.length || x.regions.indexOf(region) >= 0; }); }
    sheet('إتمام الطلب', '<form class="f" id="cf" onsubmit="return false">' +
      (pendingUV ? '<div class="info"><b>طباعة UV ' + esc(pendingUV.size) + '</b> · ' + pendingUV.files.length + ' تصميم · ' + fm(pendingUV.price) + ' ' + esc(cur()) + ' <button type="button" id="uvx" style="margin-inline-start:8px">إزالة</button></div>' : '') +
      '<label>الاسم<input name="name" required autocomplete="name" value="' + esc(prev.name) + '"></label>' +
      '<label>رقم الهاتف<input name="phone" required inputmode="tel" autocomplete="tel" dir="ltr" style="text-align:right" value="' + esc(prev.phone) + '"></label>' +
      (needShip ? '' : '<div class="info" style="margin-bottom:4px">' + (L.some(function (x) { return x.p.kind === 'service'; }) ? 'طلبك خدمات، ما يحتاج عنوان توصيل.' : 'طلبك ملفات رقمية، تنزّلها من «طلباتي» بعد تأكيد الطلب.') + '</div>') +
      '<label' + (needShip ? '' : ' style="display:none"') + '>المنطقة<select name="region"' + (needShip ? ' required' : '') + '><option value="">اختر المنطقة</option>' + regs.map(function (r) { return '<option value="' + esc(r.region) + '"' + (prev.region === r.region ? ' selected' : '') + '>' + esc(r.region) + (shippers.length ? '' : ' — توصيل ' + fm(r.fee) + ' ' + esc(cur())) + '</option>'; }).join('') + '</select></label>' +
      (shippers.length ? '<label>شركة التوصيل<select name="shipper" required></select></label><div class="pays" id="shm" style="display:none"></div>' : '') +
      '<label' + (needShip ? '' : ' style="display:none"') + '>العنوان<input name="address" placeholder="الولاية، الحي، أقرب معلم" value="' + esc(prev.address) + '"></label>' +
      '<label>ملاحظات (اختياري)<textarea name="note"></textarea></label>' +
      '<label>كوبون الخصم<div class="cp"><input name="coupon" dir="ltr" style="text-align:right" placeholder="إن وجد"><button type="button" id="ca">تطبيق</button></div></label><div id="cm" class="msg"></div>' +
      ((cod || tr) ? '<div class="pays">' + (cod ? '<label><input type="radio" name="pay" value="cod" checked>الدفع عند الاستلام</label>' : '') + (tr ? '<label><input type="radio" name="pay" value="transfer"' + (cod ? '' : ' checked') + '>تحويل بنكي</label>' : '') + '</div>' : '') +
      '<div class="tot" id="tot"></div></form>', '<button class="btn" id="go">تأكيد الطلب</button>');
    var f = $('#cf');
    function fillShippers() {
      if (!shippers.length) return;
      var list = shipOptions(f.region.value);
      f.shipper.innerHTML = '<option value="">' + (f.region.value ? 'اختر شركة التوصيل' : 'اختر المنطقة أولًا') + '</option>' + list.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.name) + '</option>'; }).join('');
      f.shipper.disabled = !f.region.value;
    }
    function hasOffice(x) { return x && x.office !== '' && x.office != null; }
    function curShip() { return shippers.length ? shipOptions(f.region.value).filter(function (x) { return x.id === f.shipper.value; })[0] : null; }
    function method() { var r = f.querySelector('input[name=method]:checked'); return r ? r.value : ''; }
    function fillMethod() {
      var box = $('#shm'); if (!box) return; var sh = curShip();
      if (!sh) { box.style.display = 'none'; box.innerHTML = ''; return; }
      var keep = method() || 'home';
      box.innerHTML = '<label><input type="radio" name="method" value="home"' + (keep === 'home' || !hasOffice(sh) ? ' checked' : '') + '>توصيل للمنزل — ' + fm(sh.fee) + ' ' + esc(cur()) + '</label>' +
        (hasOffice(sh) ? '<label><input type="radio" name="method" value="office"' + (keep === 'office' ? ' checked' : '') + '>استلام من مكتب ' + esc(sh.name) + ' — ' + fm(sh.office) + ' ' + esc(cur()) + '</label>' : '');
      box.style.display = '';
      $$('input[name=method]', box).forEach(function (r) { r.onchange = function () { addrShow(); totals(); }; });
      addrShow();
    }
    function addrShow() { var a = f.address.closest('label'); if (needShip) a.style.display = method() === 'office' ? 'none' : ''; }
    function totals() {
      var known = false, del = 0, d = coupon ? coupon.discount : 0;
      if (!needShip) known = true;
      else if (shippers.length) {
        var sh = curShip();
        if (sh) { known = true; del = method() === 'office' && hasOffice(sh) ? +sh.office : +sh.fee; }
      } else {
        var r = regs.filter(function (x) { return x.region === f.region.value; })[0];
        if (r) { known = true; del = +r.fee; }
      }
      $('#tot').innerHTML = '<div><span>المنتجات</span><span>' + fm(sub) + '</span></div>' + (d ? '<div style="color:var(--ok)"><span>الخصم (' + esc(coupon.code) + ')</span><span>−' + fm(d) + '</span></div>' : '') + (needShip ? '<div><span>التوصيل</span><span>' + (known ? fm(del) : '—') + '</span></div>' : '') + '<div class="g"><span>الإجمالي</span><span>' + fm(sub - d + del) + ' ' + esc(cur()) + '</span></div>';
    }
    fillShippers(); totals(); if ($('#uvx')) $('#uvx').onclick = function () { pendingUV = null; showCheckout(); };
    f.region.onchange = function () { fillShippers(); fillMethod(); totals(); };
    if (shippers.length) f.shipper.onchange = function () { fillMethod(); totals(); };
    $('#ca').onclick = function () {
      var code = f.coupon.value.trim(); if (!code) return;
      Jisr.call('coupon', { code: code, subtotal: sub }).then(function (r) {
        coupon = r.ok ? r : null; $('#cm').className = 'msg ' + (r.ok ? 'ok' : 'err'); $('#cm').textContent = r.ok ? 'تم تطبيق الخصم' : r.msg; totals();
      }).catch(function (e) { $('#cm').className = 'msg err'; $('#cm').textContent = e.message; });
    };
    $('#go').onclick = function () {
      if (!f.reportValidity()) return;
      var b = $('#go'); b.disabled = true; b.textContent = 'جارٍ الإرسال…';
      var buyer = { name: f.name.value, phone: f.phone.value, region: f.region.value, address: f.address.value };
      try { localStorage.setItem('jisr:buyer', JSON.stringify(buyer)); } catch (e) { }
      Jisr.call('order', { name: buyer.name, phone: buyer.phone, region: buyer.region, address: buyer.address, shipper: shippers.length ? f.shipper.value : '', method: method() || 'home', note: f.note.value, coupon: coupon ? coupon.code : '', pay: f.pay ? f.pay.value : 'cod', uv: pendingUV ? { size: pendingUV.size, page: pendingUV.page, files: pendingUV.files } : null, items: cart.map(function (c) { return { id: c.id, qty: c.qty, opts: c.opts, fields: c.fields || [], slot: c.slot || null }; }) })
        .then(function (r) { cart = []; saveCart(); coupon = null; pendingUV = null; done(r, buyer); refresh(); })
        .catch(function (e) { b.disabled = false; b.textContent = 'تأكيد الطلب'; toast(e.message); });
    };
  }
  function done(r, buyer) {
    var s = D.settings, msg = 'السلام عليكم، أرسلت طلبًا من متجر ' + s.name + '\nرقم الطلب: #' + r.no + '\n' +
      r.items.map(function (it) { var o = optText(it.opts); return '• ' + it.name + (o ? ' (' + o + ')' : '') + ' × ' + it.qty + (it.booking ? '\n   📅 ' + dayName(it.booking.date) + ' الساعة ' + it.booking.time : '') + (it.fields || []).filter(function (f) { return !f.img; }).map(function (f) { return '\n   ' + f.l + ': ' + f.v; }).join(''); }).join('\n') +
      '\nالإجمالي: ' + fm(r.total) + ' ' + cur() + '\nالاسم: ' + buyer.name + (buyer.region ? '\nالمنطقة: ' + buyer.region + (buyer.address ? ' — ' + buyer.address : '') : '') + '\nطريقة الدفع: ' + r.pay;
    sheet('تم استلام طلبك', '<div class="done"><div class="ck">' + I.check + '</div><h3>شكرًا لك، ' + esc(buyer.name.split(' ')[0]) + '!</h3><p>رقم طلبك <b style="color:var(--p)">#' + r.no + '</b> · الإجمالي ' + fm(r.total) + ' ' + esc(cur()) + '</p>' +
      (r.pay === 'تحويل بنكي' && s.transferInfo ? '<div class="info"><b>بيانات التحويل</b>\n' + esc(s.transferInfo) + '</div>' : '') +
      '<p style="margin-top:14px;font-size:14px">احتفظ برقم الطلب لتتبعه، وأرسل الطلب عبر واتساب لتأكيده بشكل أسرع.</p></div>',
      (s.whatsapp ? '<a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/' + esc(s.whatsapp) + '?text=' + encodeURIComponent(msg) + '">' + I.wa + 'أرسل الطلب عبر واتساب</a>' : '') + '<button class="btn alt" style="margin-top:8px" data-act="close">العودة للمتجر</button>');
  }

  // ---------- customer account (WhatsApp code, sent manually by the owner) ----------
  function meKey() { return 'jisr:' + Jisr.store + ':me'; }
  function showAccount() {
    var me = null; try { me = JSON.parse(localStorage.getItem(meKey()) || 'null'); } catch (e) { }
    if (me) { sheet('حسابي', '<div class="f"><p>مرحبًا ' + esc(me.name) + '</p><p dir="ltr">' + esc(me.phone) + '</p></div>', '<button class="btn alt" data-act="logout">تسجيل خروج</button>'); return; }
    sheet('تسجيل الدخول', '<div class="f"><label>الاسم<input id="rg-n" autocomplete="name"></label><label>رقم الواتساب<input id="rg-p" inputmode="tel" placeholder="9XXXXXXX"></label></div><div id="rg-m" class="msg" hidden></div>', '<button class="btn" id="rg-go">أرسل الكود</button>');
    function msg(t, bad) { var m = $('#rg-m'); m.className = 'msg ' + (bad ? 'err' : 'ok'); m.textContent = t; m.hidden = !t; }
    $('#rg-go').onclick = function () {
      var phone = $('#rg-p').value, name = $('#rg-n').value, b = this; b.disabled = true;
      Jisr.call('register', { name: name, phone: phone }).then(function (r) {
        if (r.verified) { localStorage.setItem(meKey(), JSON.stringify({ name: r.name, phone: phone })); closeSheet(); return; }
        sheet('أدخلي الكود', '<div class="f"><p>راح يوصلك كود التحقق على الواتساب خلال دقائق.</p><label>الكود<input id="rg-c" inputmode="numeric" maxlength="6" dir="ltr"></label></div><div id="rg-m" class="msg" hidden></div>', '<button class="btn" id="rg-ok">تأكيد</button>');
        $('#rg-ok').onclick = function () {
          var c = $('#rg-c').value, ok = this; ok.disabled = true;
          Jisr.call('verify', { phone: phone, code: c }).then(function (v) {
            localStorage.setItem(meKey(), JSON.stringify({ name: v.name, phone: v.phone })); closeSheet();
          }).catch(function (err) { ok.disabled = false; msg(err.message, true); });
        };
      }).catch(function (err) { b.disabled = false; msg(err.message, true); });
    };
  }

  // ---------- UV print page ----------
  // الزبون يرفع تصاميمه، والموقع يرتبها على صفحة A4 أو A3 بدقة الطباعة، وصاحب الموقع يحمّل الصفحة من لوحة الأدمن
  var MAXFILE = 8 * 1024 * 1024;
  function readFile(file) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = no; r.readAsDataURL(file); }); }
  function showUV() {
    var sizes = (D.settings.uvSizes || []).filter(function (z) { return z.orderable; });
    if (!sizes.length) return;
    var st = { size: sizes[0].name, items: [], cmp: -1 };
    function zone() { return sizes.filter(function (z) { return z.name === st.size; })[0]; }
    function layout() {
      var z = zone(), ds = st.items.map(function (x) { return x.d; }).filter(Boolean);
      return UV.pack(ds, z.w, z.h);
    }
    function msg(t, bad) { var m = $('#uvm'); m.className = 'msg ' + (bad ? 'err' : 'ok'); m.textContent = t; m.hidden = !t; }
    function draw() {
      var z = zone(), cv = $('#uvc'); if (!cv) return;
      cv.width = 420; cv.height = Math.round(420 * z.h / z.w);
      if (!st.items.length) { var c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#999'; c.font = '20px sans-serif'; c.textAlign = 'center'; c.fillText('المعاينة تظهر هنا', cv.width / 2, cv.height / 2); return; }
      var L = layout(); cv.getContext('2d').drawImage(UV.render(L, cv.width / z.w), 0, 0); var uc = $('#uvcnt'); if (uc) uc.textContent = 'عدد الملصقات على الصفحة: ' + L.out.length;
      var miss = Object.keys(L.miss); if (miss.length) msg('ما دخل كل التصاميم بهذا المقاس. قللي الارتفاع، أو اختاري A3', true); else msg('', false);
    }
    function list() {
      $('#uvl').innerHTML = st.items.map(function (x, i) {
        var q = x.d && UV.quality(x.d), cls = q ? (q.lvl === 'ok' ? 'ok' : q.lvl === 'mid' ? 'mid' : 'bad') : '';
        var lbl = cls === 'ok' ? '✓ جودة ممتازة' : cls === 'mid' ? '⚠️ جودة متوسطة' : '⛔ جودة سيئة، ارفعي نسخة أوضح';
        var cmp = (st.cmp === i && x.d) ? '<div class="uvc-cmp"><div><small>قبل</small><img src="' + esc(x.d.raw.toDataURL('image/png')) + '" alt=""></div><div><small>بعد</small><img src="' + esc(x.d.ce.toDataURL('image/png')) + '" alt=""></div></div>' : '';
        return '<div class="uvi-card"><div class="uvi-top"><img class="uvi-th" src="' + esc(x.url) + '" alt="">' +
          '<div class="uvi-tx"><b>' + esc(x.name) + '</b><span class="uvq ' + cls + '">' + esc(lbl) + '</span>' + (x.d && x.d.enh ? '<span class="uvq enh">✨ محسّنة تلقائيًا</span>' : '') + '</div>' +
          '<button type="button" class="uvi-rm" data-rm="' + i + '">حذف</button></div>' +
          '<div class="uvi-ctl"><label>الارتفاع<span class="uvi-in"><input type="number" step="0.1" min="0.5" max="30" value="' + x.h + '" data-h="' + i + '">سم</span></label>' +
          '<label>عدد الملصقات<input type="number" min="0" step="1" value="' + (x.d && x.d.n > 0 ? x.d.n : '') + '" placeholder="تلقائي" data-n="' + i + '"></label></div>' +
          '<button type="button" class="uvi-cmp-b" data-cmp="' + i + '">' + (st.cmp === i ? 'إخفاء المقارنة' : 'قارني قبل وبعد') + '</button>' + cmp + '</div>';
      }).join('');
    }
    sheet('طباعة UV', '<div class="uvp">' +
      '<div class="uvp-hero"><b>ارفعي تصاميمك واطبعيها</b><span>نرتّبها لك على صفحة واحدة بدقة الطباعة</span></div>' +
      '<div class="uv-lbl">اختاري المقاس</div>' +
      '<div class="uv-sz">' + sizes.map(function (z) { return '<label class="uv-opt"><input type="radio" name="uvs" value="' + esc(z.name) + '"' + (z.name === st.size ? ' checked' : '') + '><b>' + esc(z.name) + '</b><small>' + fm(z.price) + ' ' + esc(cur()) + '</small></label>'; }).join('') + '</div>' +
      '<label class="uv-drop"><input type="file" id="uvf" accept="image/png,image/jpeg,image/webp" multiple><span class="uv-ic">+</span><b>اضغطي واختاري صورة أو أكثر</b><small>PNG بدون خلفية يعطي أفضل نتيجة</small></label>' +
      '<div id="uvl"></div>' +
      '<div id="uvcnt" class="uv-cnt"></div>' +
      '<canvas id="uvc" class="uv-cv"></canvas>' +
      '<div id="uvm" class="msg" hidden></div>' +
      '<p class="uv-note">نرتب تصاميمك تلقائيًا على الصفحة بدقة الطباعة، وتُضاف الصفحة إلى طلبك.</p></div>',
      '<button class="btn" id="uvgo">متابعة الطلب</button>');
    Array.prototype.slice.call(document.querySelectorAll('[name=uvs]')).forEach(function (r) { r.onchange = function () { st.size = r.value; draw(); }; });
    $('#uvf').onchange = function () {
      var files = Array.prototype.slice.call(this.files || []); this.value = '';
      files.forEach(function (file) {
        if (file.size > MAXFILE) { msg('«' + file.name + '» أكبر من 8 ميغابايت', true); return; }
        readFile(file).then(function (url) { return UV.prepare(url, 3.5, file.name).then(function (d) { st.items.push({ name: file.name, mime: file.type, url: url, h: 3.5, d: d }); list(); draw(); }); })
          .catch(function () { msg('تعذّر فتح «' + file.name + '»', true); });
      });
    };
    $('#uvl').onclick = function (e) {
      var cb = e.target.closest('[data-cmp]'); if (cb) { var ci = +cb.dataset.cmp; st.cmp = st.cmp === ci ? -1 : ci; list(); return; }
      var b = e.target.closest('[data-rm]'); if (!b) return; st.items.splice(+b.dataset.rm, 1); st.cmp = -1; list(); draw();
    };
    $('#uvl').onchange = function (e) {
      var n = e.target.closest('[data-n]'); if (n) { var xn = st.items[+n.dataset.n]; xn.d.n = Math.max(0, Math.floor(+n.value || 0)); list(); draw(); return; }
      var inp = e.target.closest('[data-h]'); if (!inp) return; var x = st.items[+inp.dataset.h]; x.h = Math.min(30, Math.max(0.5, +inp.value || 3.5)); if (x.d) x.d.h = x.h; list(); draw();
    };
    $('#uvgo').onclick = function () {
      if (!st.items.length) return msg('ارفعي تصميمًا واحدًا على الأقل', true);
      var bad = st.items.filter(function (x) { return UV.quality(x.d).lvl === 'bad'; });
      if (bad.length) return msg('«' + bad[0].name + '» جودتها سيئة. ارفعي نسخة أوضح أو قللي الارتفاع', true);
      var L = layout();
      if (Object.keys(L.miss).length) return msg('ما دخل كل التصاميم بهذا المقاس', true);
      var size = st.items.reduce(function (m, x) { return m + x.url.length; }, 0);
      if (size > 14e6) return msg('حجم التصاميم كبير، قللي عدد الملفات أو صغّريها', true);
      var b = this; b.disabled = true; b.textContent = 'جارٍ تجهيز الصفحة…';
      setTimeout(function () {
        try {
          var page = UV.render(L).toDataURL('image/jpeg', 0.92);
          pendingUV = { size: st.size, price: zone().price, page: page, files: st.items.map(function (x) { return { name: x.name, mime: x.mime || 'image/png', data: x.url }; }) };
          closeSheet(); showCheckout();
        } catch (e) { b.disabled = false; b.textContent = 'متابعة الطلب'; msg('تعذّر تجهيز الصفحة، جربي ملفات أصغر', true); }
      }, 50);
    };
    draw();
  }
  // ---------- track ----------
  var FLOW = ['جديد', 'مؤكد', 'قيد التجهيز', 'تم الشحن', 'تم التسليم'];
  function showTrack() {
    var prev = {}; try { prev = JSON.parse(localStorage.getItem('jisr:buyer') || '{}'); } catch (e) { }
    sheet('تتبع طلبك', '<form class="f" id="tf" onsubmit="return false"><label>رقم الطلب<input name="no" inputmode="numeric" required placeholder="مثال: 1024"></label><label>رقم الهاتف<input name="phone" inputmode="tel" required dir="ltr" style="text-align:right" value="' + esc(prev.phone) + '"></label></form><div id="tr"></div>', '<button class="btn" id="tg">عرض حالة الطلب</button>');
    $('#tg').onclick = function () {
      var f = $('#tf'); if (!f.reportValidity()) return;
      Jisr.call('track', { no: f.no.value, phone: f.phone.value }).then(function (o) {
        var k = FLOW.indexOf(o.status);
        $('#tr').innerHTML = '<div class="info"><b>طلب #' + o.no + '</b> · ' + esc(o.date) + '\nالإجمالي: ' + fm(o.total) + ' ' + esc(cur()) + (o.track ? '\nرقم الشحنة: ' + esc(o.track) : '') + o.items.filter(function (it) { return it.booking; }).map(function (it) { return '\n📅 ' + esc(it.name) + ': ' + esc(dayName(it.booking.date)) + ' الساعة ' + esc(it.booking.time); }).join('') + '</div>' +
          (o.status === 'ملغي' ? '<p class="msg err" style="margin-top:14px;font-size:15px">تم إلغاء هذا الطلب</p>' : '<div class="tl">' + FLOW.map(function (s, i) { return '<div class="' + (i <= k ? 'on' : '') + '"><i></i>' + s + '</div>'; }).join('') + '</div>') +
          (o.files && o.files.length ? '<div class="info" style="margin-top:14px"><b>ملفاتك للتحميل</b>\n' + o.files.map(function (f) { return '<a href="' + esc(f.url) + '" target="_blank" rel="noopener" download style="display:block;margin-top:8px">⬇ ' + esc(f.name) + ' <small>(' + esc(f.product) + ')</small></a>'; }).join('') + '</div>' : '');
      }).catch(function (e) { $('#tr').innerHTML = '<p class="msg err" style="margin-top:12px">' + esc(e.message) + '</p>'; });
    };
  }

  // ---------- events ----------
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-p],[data-cat],[data-act]'); if (!t) return;
    if (t.dataset.p) showProduct(t.dataset.p);
    else if ('cat' in t.dataset) { cat = t.dataset.cat; renderCats(); renderGrid(); if (t.dataset.jump && $('#grid-top')) $('#grid-top').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else { e.preventDefault(); var a = t.dataset.act; if (a === 'cart') showCart(); if (a === 'checkout') showCheckout(); if (a === 'track') showTrack(); if (a === 'uv') showUV(); if (a === 'account') showAccount(); if (a === 'logout') { try { localStorage.removeItem('jisr:' + Jisr.store + ':me'); } catch (e) { } closeSheet(); } if (a === 'close') closeSheet(); }
  });
  $('#ov').onclick = closeSheet; $('#shx').onclick = closeSheet;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) closeSheet(); });

  var CC = 'jisr:' + Jisr.store + ':catalog';
  function refresh() {
    var c = null; try { c = localStorage.getItem(CC); } catch (e) { }
    var p = Jisr.call('catalog').then(function (d) { var s = JSON.stringify(d); try { localStorage.setItem(CC, s); } catch (e) { } if (s !== c) apply(d); });
    if (c) { apply(JSON.parse(c)); p.catch(function () { }); return Promise.resolve(); }
    return p;
  }
  function apply(d) {
    (function () {
      D = JSON.parse(JSON.stringify(d)); var th = (window.JISR || {}).theme || {}; for (var k in th) D.settings[k] = th[k]; D.settings.minOrder = +D.settings.minOrder || 0; theme(); drawPage(); renderCats(); renderGrid(); badge();
      if (String(D.settings.open) === 'false') { $('#notice').style.display = ''; $('#notice').textContent = 'المتجر لا يستقبل الطلبات حاليًا'; }
      window.JISR_D = D; try { window.dispatchEvent(new CustomEvent('jisr:catalog', { detail: D })); } catch (e) { }
    })();
  }
  if ($('#grid')) $('#grid').innerHTML = '<div class="skel"></div><div class="skel"></div><div class="skel"></div><div class="skel"></div>';
  refresh().then(function () { if (location.hash === '#track') showTrack(); if (location.hash === '#uv' || (window.JISR || {}).openUV) showUV(); }).catch(function (e) { $('#secs').innerHTML = '<div class="empty">تعذّر تحميل المتجر: ' + esc(e.message) + '</div>'; });
})();
