// Jisr platform: store engine (shared business logic), runs inside the platform Worker.
// `db`: db.all(table) -> rows, db.save(table, rows). `env`: today/now/dayOffset, has(feature), saveUV(no, files).
const JisrCore = (function () {
  var TABLES = {
    settings: ['key', 'value'],
    categories: ['id', 'name', 'sort', 'hidden', 'img'],
    products: ['id', 'name', 'cat', 'price', 'sale', 'desc', 'images', 'options', 'stock', 'hidden', 'featured', 'sold', 'created', 'files', 'kind', 'fields', 'duration'],
    coupons: ['code', 'type', 'value', 'min', 'expires', 'maxUses', 'uses', 'active'],
    signups: ['phone', 'name', 'code', 'created', 'status'],
    customers: ['phone', 'name', 'verified', 'created'],
    orders: ['id', 'no', 'date', 'name', 'phone', 'region', 'address', 'items', 'subtotal', 'discount', 'delivery', 'total', 'coupon', 'pay', 'status', 'note', 'track', 'internal', 'updated', 'shipper', 'uv']
  };
  var STATUSES = ['جديد', 'مؤكد', 'قيد التجهيز', 'تم الشحن', 'تم التسليم', 'ملغي'];
  var OPEN = { 'جديد': 1, 'مؤكد': 1, 'قيد التجهيز': 1 };
  var REGIONS = ['مسقط', 'ظفار', 'مسندم', 'البريمي', 'الداخلية', 'شمال الباطنة', 'جنوب الباطنة', 'جنوب الشرقية', 'شمال الشرقية', 'الظاهرة', 'الوسطى'];
  var DEFAULT_SETTINGS = {
    name: 'متجري', tagline: 'أهلًا بك في متجرنا', logo: '', primary: '#225F5B', accent: '#3E8E86',
    whatsapp: '', email: '', instagram: '', currency: 'ر.ع',
    bannerTitle: 'تسوّق بسهولة', bannerText: 'اختر منتجاتك وأرسل طلبك خلال دقيقة', bannerImage: '',
    delivery: JSON.stringify(REGIONS.map(function (r) { return { region: r, fee: r === 'مسقط' ? 1.5 : 2.5, on: true }; })),
    payCOD: 'true', payTransfer: 'false', transferInfo: '', minOrder: '0', notice: '', open: 'true',
    banners: '[]', assistant: JSON.stringify({ name: 'المساعد', qa: [] }), layout: '', theme: 'marsa', font: 'auto', shape: 'round', bgImage: '', bgFade: '60', kind: 'shop', menuLabel: 'المنتجات',
    booking: JSON.stringify({ days: [0, 1, 2, 3, 4, 6], from: '09:00', to: '21:00', cap: 1, lead: 60, max: 30 }),
    shippers: '[]', offers: '[]',
    uvSizes: JSON.stringify([{ name: 'A4', w: 210, h: 297, price: '' }, { name: 'A3', w: 297, h: 420, price: '' }])
  };
  var PUBLIC_KEYS = ['name', 'tagline', 'logo', 'primary', 'accent', 'whatsapp', 'instagram', 'currency', 'bannerTitle', 'bannerText', 'bannerImage', 'delivery', 'payCOD', 'payTransfer', 'transferInfo', 'minOrder', 'notice', 'open', 'banners', 'assistant', 'layout', 'theme', 'font', 'shape', 'bgImage', 'bgFade', 'kind', 'menuLabel', 'booking'];

  function num(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }
  function r3(n) { return Math.round(n * 1000) / 1000; }
  function bool(v) { return v === true || v === 'true' || v === 'TRUE' || v === 1 || v === '1'; }
  function jparse(s, d) { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } }
  function uid(p) { return (p || '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function clean(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n || 300); }
  function phoneNorm(p) { p = String(p || '').replace(/[^\d]/g, ''); if (p.indexOf('968') === 0 && p.length > 8) p = p.slice(3); return p; }

  function settings(db) {
    var o = {}, k;
    for (k in DEFAULT_SETTINGS) o[k] = DEFAULT_SETTINGS[k];
    db.all('settings').forEach(function (r) { if (r.key) o[r.key] = r.value; });
    return o;
  }
  function productOut(p) {
    return {
      id: p.id, name: p.name, cat: p.cat, price: num(p.price), sale: p.sale === '' || p.sale == null ? null : num(p.sale),
      desc: p.desc || '', images: String(p.images || '').split('|').filter(Boolean), options: jparse(p.options, []),
      stock: p.stock === '' || p.stock == null ? null : num(p.stock), hidden: bool(p.hidden), featured: bool(p.featured),
      sold: num(p.sold), created: p.created,
      kind: p.kind === 'service' || p.kind === 'digital' ? p.kind : 'item', fields: jparse(p.fields, []), duration: num(p.duration) || 0
    };
  }
  // option o: { name, values: [..], prices: [..] (extra per value), multi, required }
  function optExtra(o, v) { var i = o.values.indexOf(v); return i < 0 ? 0 : num((o.prices || [])[i]); }
  // validate the customer's choices; returns { opts: {name: text}, extra }
  function readOptions(p, chosen) {
    var opts = {}, extra = 0;
    (p.options || []).forEach(function (o) {
      var v = chosen && chosen[o.name], pick = [];
      if (o.multi) pick = (Array.isArray(v) ? v : v ? [v] : []).filter(function (x) { return o.values.indexOf(x) >= 0; }).slice(0, o.values.length);
      else if (v && o.values.indexOf(v) >= 0) pick = [v];
      else if (!o.multi && !o.required && o.values.length && !v) pick = [];
      if (o.required && !pick.length) throw new Error('اختر «' + o.name + '» للمنتج «' + p.name + '»');
      pick.forEach(function (x) { extra += optExtra(o, x); });
      if (pick.length) opts[o.name] = pick.join('، ');
    });
    return { opts: opts, extra: r3(extra) };
  }
  // fields the customer fills (text, number, date, image); images are kept with the order
  function readFields(p, given, env, no) {
    var out = [];
    (p.fields || []).forEach(function (f, i) {
      var v = given ? given[i] : null;
      if (f.type === 'image') {
        var d = String(v || '');
        var m = d.match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/);
        if (!m) { if (f.req) throw new Error('ارفع «' + f.l + '» للمنتج «' + p.name + '»'); return; }
        if (m[2].length > 6e6) throw new Error('الصورة في «' + f.l + '» كبيرة');
        var saved = env.saveFile(clean(f.l, 40) + '-' + no + '.' + m[1].split('/')[1].replace('jpeg', 'jpg'), m[1], m[2]);
        out.push({ l: f.l, v: saved.url, img: true }); return;
      }
      v = clean(v, 300);
      if (f.type === 'number' && v !== '' && isNaN(Number(v))) throw new Error('«' + f.l + '» لازم يكون رقم');
      if (f.type === 'date' && v !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Error('«' + f.l + '» تاريخ غير صحيح');
      if (!v) { if (f.req) throw new Error('اكتب «' + f.l + '» للمنتج «' + p.name + '»'); return; }
      out.push({ l: f.l, v: v });
    });
    return out;
  }
  // ---------- bookings ----------
  function bookingCfg(s) {
    var c = jparse(s.booking, {}) || {};
    return { days: Array.isArray(c.days) ? c.days.map(num) : [0, 1, 2, 3, 4, 6], from: /^\d\d:\d\d$/.test(c.from) ? c.from : '09:00', to: /^\d\d:\d\d$/.test(c.to) ? c.to : '21:00',
      cap: Math.max(1, Math.min(20, num(c.cap) || 1)), lead: Math.max(0, num(c.lead)), max: Math.max(1, Math.min(120, num(c.max) || 30)) };
  }
  var mins = function (t) { var a = String(t).split(':'); return num(a[0]) * 60 + num(a[1]); };
  var hhmm = function (m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); };
  function busyOn(orders, date, ignoreNo) {
    var L = [];
    orders.forEach(function (o) {
      if (o.status === 'ملغي' || (ignoreNo && num(o.no) === ignoreNo)) return;
      jparse(o.items, []).forEach(function (it) { if (it.booking && it.booking.date === date) L.push({ s: mins(it.booking.time), e: mins(it.booking.time) + num(it.booking.dur || 30) }); });
    });
    return L;
  }
  // free start times for a service on a date (yyyy-mm-dd), in the store's time (Muscat)
  function freeSlots(s, orders, p, date, env, extraBusy) {
    var c = bookingCfg(s), dur = Math.max(5, num(p.duration) || 30);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
    var today = env.today(), lastDay = env.dayOffset(c.max);
    if (date < today || date > lastDay) return [];
    var dow = new Date(date + 'T00:00:00Z').getUTCDay();
    if (c.days.indexOf(dow) < 0) return [];
    var now = env.now(), nowM = date === today ? mins(now.slice(11, 16)) + c.lead : -1;
    var busy = busyOn(orders, date).concat(extraBusy || []), out = [];
    for (var t = mins(c.from); t + dur <= mins(c.to); t += dur) {
      if (t < nowM) continue;
      var n = busy.filter(function (b) { return b.s < t + dur && t < b.e; }).length;
      if (n < c.cap) out.push(hhmm(t));
    }
    return out;
  }
  function orderOut(o) {
    var x = {}, k; for (k in o) x[k] = o[k];
    x.items = jparse(o.items, []); ['subtotal', 'discount', 'delivery', 'total'].forEach(function (f) { x[f] = num(o[f]); });
    return x;
  }
  function unitPrice(p) { return p.sale != null && p.sale > 0 && p.sale < p.price ? p.sale : p.price; }
  // offers that are switched on and inside their date range today
  function offersToday(s, env) {
    if (!env.has('offers')) return [];
    var today = env.today();
    return jparse(s.offers, []).filter(function (o) {
      var pct = num(o.percent);
      return bool(o.on) && pct > 0 && pct < 100 && (!o.start || String(o.start).slice(0, 10) <= today) && (!o.end || String(o.end).slice(0, 10) >= today);
    });
  }
  // final unit price of a product after the best matching offer (product or category)
  function priceFor(p, offers) {
    var base = unitPrice(p), best = 0;
    offers.forEach(function (o) {
      var hit = o.scope === 'category' ? o.target === p.cat : o.target === p.id;
      if (hit && num(o.percent) > best) best = num(o.percent);
    });
    var unit = best ? Math.min(base, r3(base * (1 - best / 100))) : base;
    return { price: unit, sale: unit < p.price ? unit : null };
  }

  function couponCheck(db, code, subtotal, env) {
    if (!env.has('coupons')) return { ok: false, msg: 'الكوبونات غير متاحة في هذا المتجر' };
    var today = env.today();
    code = clean(code, 40).toUpperCase(); if (!code) return { ok: false, msg: '' };
    var c = db.all('coupons').filter(function (x) { return String(x.code).toUpperCase() === code; })[0];
    if (!c || !bool(c.active)) return { ok: false, msg: 'الكوبون غير صالح' };
    if (c.expires && String(c.expires).slice(0, 10) < today) return { ok: false, msg: 'انتهت صلاحية الكوبون' };
    if (num(c.maxUses) > 0 && num(c.uses) >= num(c.maxUses)) return { ok: false, msg: 'انتهى عدد استخدامات الكوبون' };
    if (num(c.min) > 0 && subtotal < num(c.min)) return { ok: false, msg: 'الحد الأدنى لاستخدام الكوبون ' + num(c.min) };
    var d = c.type === 'percent' ? subtotal * num(c.value) / 100 : num(c.value);
    return { ok: true, code: code, discount: r3(Math.min(d, subtotal)), type: c.type, value: num(c.value) };
  }

  function seedIfEmpty(db) {
    if (db.all('settings').length) return;
    var rows = []; for (var k in DEFAULT_SETTINGS) rows.push({ key: k, value: DEFAULT_SETTINGS[k] });
    db.save('settings', rows);
  }

  // ---------------- public actions ----------------
  var PUB = {
    catalog: function (db, a, env) {
      var s = settings(db), pub = {}, offers = offersToday(s, env);
      PUBLIC_KEYS.forEach(function (k) { pub[k] = s[k]; });
      pub.delivery = jparse(s.delivery, []).filter(function (d) { return d.on !== false; });
      pub.shippers = env.has('shippers') ? jparse(s.shippers, []).filter(function (x) { return x.on !== false; }) : [];
      pub.uvSizes = jparse(s.uvSizes, []).filter(function (z) { return z && z.name; }).map(function (z) { return { name: z.name, w: num(z.w), h: num(z.h), price: num(z.price), orderable: num(z.price) > 0 && env.has('uv') }; });
      pub.payMethods = { cod: String(s.payCOD) !== 'false', transfer: String(s.payTransfer) === 'true' };
      var cats = db.all('categories').filter(function (c) { return !bool(c.hidden); }).sort(function (a, b) { return num(a.sort) - num(b.sort); }).map(function (c) { return { id: c.id, name: c.name, img: c.img || '' }; });
      var prods = db.all('products').map(productOut).filter(function (p) { return !p.hidden; });
      prods.forEach(function (p) { p.sale = priceFor(p, offers).sale; delete p.hidden; delete p.sold; });
      return { settings: pub, categories: cats, products: prods };
    },
    coupon: function (db, a, env) { return couponCheck(db, a.code, num(a.subtotal), env); },
    order: function (db, a, env) {
      var s = settings(db);
      if (!bool(s.open)) throw new Error('المتجر لا يستقبل الطلبات حاليًا');
      var name = clean(a.name, 80), phone = phoneNorm(a.phone), region = clean(a.region, 40), address = clean(a.address, 300);
      if (!name || phone.length < 8) throw new Error('يرجى كتابة الاسم ورقم هاتف صحيح');
      var regions = jparse(s.delivery, []).filter(function (d) { return d.on !== false; });
      var reg = regions.filter(function (d) { return d.region === region; })[0];
      // services and digital files need no delivery
      var byKind = {}; db.all('products').forEach(function (p) { byKind[p.id] = p.kind; });
      var needShip = !!a.uv || (a.items || []).some(function (it) { var k = byKind[it.id]; return k !== 'service' && k !== 'digital'; });
      if (needShip && !reg) throw new Error('يرجى اختيار المنطقة');
      // shipping companies: when any are enabled, the customer must pick one that covers the region
      var shippers = env.has('shippers') && needShip ? jparse(s.shippers, []).filter(function (x) { return x.on !== false; }) : [], ship = null;
      if (shippers.length) {
        ship = shippers.filter(function (x) { return x.id === a.shipper && (!x.regions || !x.regions.length || x.regions.indexOf(region) >= 0); })[0];
        if (!ship) throw new Error('يرجى اختيار شركة التوصيل المتاحة لمنطقتك');
        // a company can offer pickup from its office at its own price, besides home delivery
        var hasOffice = ship.office !== '' && ship.office != null;
        if (hasOffice && a.method !== 'office' && a.method !== 'home') throw new Error('اختر طريقة الاستلام: من المكتب أو توصيل للمنزل');
        ship = Object.assign({}, ship, { atOffice: hasOffice && a.method === 'office' });
        if (hasOffice) ship.label = ship.name + (ship.atOffice ? ' · استلام من المكتب' : ' · توصيل للمنزل');
      }
      var offers = offersToday(s, env);
      var prods = db.all('products'), byId = {};
      prods.forEach(function (p) { byId[p.id] = p; });
      var items = [], subtotal = 0, orders0 = db.all('orders'), taken = {};
      var nextNo = orders0.reduce(function (m, o) { return Math.max(m, num(o.no)); }, 1000) + 1;
      (a.items || []).slice(0, 60).forEach(function (it) {
        var raw = byId[it.id]; if (!raw) throw new Error('أحد المنتجات لم يعد متوفرًا');
        var p = productOut(raw); if (p.hidden) throw new Error('المنتج «' + p.name + '» غير متوفر حاليًا');
        var q = Math.max(1, Math.min(999, Math.floor(num(it.qty))));
        if (p.stock != null && p.stock < q) throw new Error('الكمية المتوفرة من «' + p.name + '» هي ' + p.stock);
        var ro = readOptions(p, it.opts);
        var price = r3(priceFor(p, offers).price + ro.extra);
        var row = { id: p.id, name: p.name, opts: ro.opts, qty: q, price: price };
        var fl = readFields(p, it.fields, env, nextNo); if (fl.length) row.fields = fl;
        if (p.kind === 'service' && env.has('booking')) {
          var sl = it.slot || {}, date = String(sl.date || ''), time = String(sl.time || '');
          if (!date || !time) throw new Error('اختر اليوم والوقت لـ«' + p.name + '»');
          var extra = taken[date] || [];
          if (freeSlots(s, orders0, p, date, env, extra).indexOf(time) < 0) throw new Error('الموعد المختار لـ«' + p.name + '» ما عاد متاح، اختر موعد ثاني');
          var dur = Math.max(5, p.duration || 30);
          row.booking = { date: date, time: time, dur: dur }; q = 1; row.qty = 1;
          (taken[date] = extra).push({ s: mins(time), e: mins(time) + dur });
        }
        subtotal += price * row.qty;
        items.push(row);
      });
      // UV print page: one page line (size × price); the page and the designs are emailed to the store owner
      var uv = null;
      if (a.uv) {
        var uvSize = (jparse(s.uvSizes, []).filter(function (z) { return z.name === a.uv.size; })[0]);
        if (!uvSize || num(uvSize.price) <= 0 || !env.has('uv')) throw new Error('طباعة UV غير متاحة حاليًا');
        var uvPage = String(a.uv.page || '').split(',').pop();
        var uvFiles = (a.uv.files || []).slice(0, 40).filter(function (f) { return f && f.data; }).map(function (f) { return { name: clean(f.name, 120) || 'design', mime: String(f.mime || 'image/png').slice(0, 40), data: String(f.data).split(',').pop() }; });
        if (!uvPage) throw new Error('الصفحة غير جاهزة، حاولي مرة ثانية');
        if (!uvFiles.length) throw new Error('ارفعي تصميمًا واحدًا على الأقل');
        var uvBytes = uvPage.length + uvFiles.reduce(function (m, f) { return m + f.data.length; }, 0);
        if (uvBytes > 18e6) throw new Error('حجم التصاميم كبير، قللي عدد الملفات أو صغّريها');
        uv = { size: uvSize.name, price: num(uvSize.price), page: uvPage, files: uvFiles };
        items.push({ id: 'uv:' + uv.size, name: 'طباعة UV ' + uv.size + ' (' + uvFiles.length + ' تصميم)', opts: {}, qty: 1, price: uv.price });
        subtotal += uv.price;
      }
      if (!items.length) throw new Error('السلة فارغة');
      subtotal = r3(subtotal);
      if (num(s.minOrder) > 0 && subtotal < num(s.minOrder)) throw new Error('الحد الأدنى للطلب ' + num(s.minOrder) + ' ' + s.currency);
      var disc = 0, code = '';
      if (a.coupon) { var c = couponCheck(db, a.coupon, subtotal, env); if (!c.ok) throw new Error(c.msg); disc = c.discount; code = c.code; }
      var pay = a.pay === 'transfer' && bool(s.payTransfer) ? 'تحويل بنكي' : 'الدفع عند الاستلام';
      var fee = !needShip ? 0 : ship ? num(ship.atOffice ? ship.office : ship.fee) : num(reg.fee);
      var orders = orders0, no = nextNo;
      // the print page and the designs are kept with the order; the owner downloads them from the dashboard
      var uvLinks = '';
      if (uv) uvLinks = JSON.stringify(env.saveUV(no, [{ name: 'UV-' + no + '-' + uv.size + '.jpg', mime: 'image/jpeg', data: uv.page }].concat(uv.files)));
      var o = { id: uid('o'), no: no, date: env.now(), name: name, phone: phone, region: needShip ? region : (reg ? region : ''), address: needShip ? address : clean(a.address, 300), items: JSON.stringify(items),
        subtotal: subtotal, discount: disc, delivery: fee, total: r3(subtotal - disc + fee), coupon: code, pay: pay,
        status: 'جديد', note: clean(a.note, 300), track: '', internal: '', updated: env.now(), shipper: ship ? (ship.label || ship.name) : '', uv: uvLinks };
      orders.push(o); db.save('orders', orders);
      // stock + sold
      items.forEach(function (it) { var p = byId[it.id]; if (!p) return; p.sold = num(p.sold) + it.qty; if (p.kind !== 'service' && p.stock !== '' && p.stock != null) p.stock = Math.max(0, num(p.stock) - it.qty); });
      db.save('products', prods);
      if (code) { var cs = db.all('coupons'); cs.forEach(function (c) { if (String(c.code).toUpperCase() === code) c.uses = num(c.uses) + 1; }); db.save('coupons', cs); }
      if (env.notify) try { env.notify(s, orderOut(o)); } catch (e) { }
      return { no: no, total: o.total, items: items, subtotal: subtotal, discount: disc, delivery: o.delivery, pay: pay, shipper: o.shipper, whatsapp: s.whatsapp };
    },
    slots: function (db, a, env) {
      if (!env.has('booking')) return [];
      var raw = db.all('products').filter(function (x) { return x.id === a.id; })[0];
      if (!raw) throw new Error('الخدمة غير موجودة');
      var p = productOut(raw); if (p.kind !== 'service' || p.hidden) return [];
      return freeSlots(settings(db), db.all('orders'), p, String(a.date || ''), env);
    },
    track: function (db, a) {
      var no = num(a.no), ph = phoneNorm(a.phone);
      var o = db.all('orders').filter(function (x) { return num(x.no) === no && phoneNorm(x.phone) === ph; })[0];
      if (!o) throw new Error('لم نجد طلبًا بهذا الرقم ورقم الهاتف');
      o = orderOut(o);
      // digital files: downloadable once the merchant has confirmed the order (not while it is still new or cancelled)
      var files = [];
      if (o.status !== 'جديد' && o.status !== 'ملغي') {
        var byId = {}; db.all('products').forEach(function (p) { byId[p.id] = p; });
        o.items.forEach(function (it) {
          var raw = byId[it.id]; if (!raw) return;
          jparse(raw.files, []).forEach(function (f) { files.push({ product: it.name, name: f.name, url: f.url }); });
        });
      }
      return { no: o.no, date: o.date, status: o.status, track: o.track, total: o.total, items: o.items, files: files };
    }
  };

  // ---------------- admin actions ----------------
  function sumBy(list, f) { return r3(list.reduce(function (m, x) { return m + f(x); }, 0)); }
  PUB.register = function (db, a, env) {
    var name = clean(a.name, 60), phone = phoneNorm(a.phone);
    if (!name) throw new Error('اكتب اسمك');
    if (!/^\d{8}$/.test(phone)) throw new Error('اكتب رقم واتساب عماني صحيح (8 أرقام)');
    var done = db.all('customers').filter(function (c) { return phoneNorm(c.phone) === phone && String(c.verified) === 'true'; })[0];
    if (done) return { verified: true, name: done.name };
    var list = db.all('signups').filter(function (r) { return !(phoneNorm(r.phone) === phone && r.status === 'pending'); });
    list.push({ phone: phone, name: name, code: String(Math.floor(100000 + Math.random() * 900000)), created: env.now(), status: 'pending' });
    db.save('signups', list);
    return { pending: true };
  };
  PUB.verify = function (db, a, env) {
    var phone = phoneNorm(a.phone), code = String(a.code || '').replace(/\s/g, '');
    var list = db.all('signups'), row = list.filter(function (r) { return phoneNorm(r.phone) === phone && r.status === 'pending'; })[0];
    if (!row || String(row.code) !== code) throw new Error('الكود غير صحيح');
    list.forEach(function (r) { if (r === row) r.status = 'verified'; });
    db.save('signups', list);
    var cs = db.all('customers').filter(function (c) { return phoneNorm(c.phone) !== phone; });
    cs.push({ phone: phone, name: row.name, verified: 'true', created: env.now() });
    db.save('customers', cs);
    return { name: row.name, phone: phone };
  };

  var ADM = {
    // light check the admin panel polls for new orders
    newCount: function (db) {
      var n = 0, last = 0;
      db.all('orders').forEach(function (o) { if (o.status === 'جديد') n++; if (num(o.no) > last) last = num(o.no); });
      return { n: n, last: last };
    },
    stats: function (db, a, env) {
      var orders = db.all('orders').map(orderOut), live = orders.filter(function (o) { return o.status !== 'ملغي'; });
      var today = env.today(), month = today.slice(0, 7);
      var days = []; for (var i = 13; i >= 0; i--) days.push(env.dayOffset(-i));
      var byDay = {}; days.forEach(function (d) { byDay[d] = 0; });
      live.forEach(function (o) { var d = String(o.date).slice(0, 10); if (d in byDay) byDay[d] = r3(byDay[d] + o.total); });
      var counts = {}; STATUSES.forEach(function (s) { counts[s] = 0; }); orders.forEach(function (o) { counts[o.status] = (counts[o.status] || 0) + 1; });
      var best = {}; live.forEach(function (o) { o.items.forEach(function (it) { best[it.name] = (best[it.name] || 0) + it.qty; }); });
      var bestArr = Object.keys(best).map(function (k) { return { name: k, qty: best[k] }; }).sort(function (x, y) { return y.qty - x.qty; }).slice(0, 5);
      var prods = db.all('products').map(productOut);
      return {
        today: sumBy(live.filter(function (o) { return String(o.date).slice(0, 10) === today; }), function (o) { return o.total; }),
        month: sumBy(live.filter(function (o) { return String(o.date).slice(0, 7) === month; }), function (o) { return o.total; }),
        ordersMonth: live.filter(function (o) { return String(o.date).slice(0, 7) === month; }).length,
        open: orders.filter(function (o) { return OPEN[o.status]; }).length,
        counts: counts, chart: days.map(function (d) { return { day: d, total: byDay[d] }; }), best: bestArr,
        lowStock: prods.filter(function (p) { return p.stock != null && p.stock <= 3 && !p.hidden; }).map(function (p) { return { id: p.id, name: p.name, stock: p.stock }; }),
        products: prods.length, customers: Object.keys(live.reduce(function (m, o) { m[phoneNorm(o.phone)] = 1; return m; }, {})).length,
        recent: orders.slice(-5).reverse(), currency: settings(db).currency
      };
    },
    orders: function (db) { return db.all('orders').map(orderOut).reverse(); },
    orderUpdate: function (db, a, env) {
      var orders = db.all('orders'), o = orders.filter(function (x) { return x.id === a.id; })[0];
      if (!o) throw new Error('الطلب غير موجود');
      if (a.status != null) { if (STATUSES.indexOf(a.status) < 0) throw new Error('حالة غير معروفة');
        if (a.status === 'ملغي' && o.status !== 'ملغي') restock(db, o, 1); else if (o.status === 'ملغي' && a.status !== 'ملغي') restock(db, o, -1);
        o.status = a.status; }
      if (a.track != null) o.track = clean(a.track, 80);
      if (a.internal != null) o.internal = clean(a.internal, 500);
      o.updated = env.now(); db.save('orders', orders); return orderOut(o);
    },
    prep: function (db) {
      var open = db.all('orders').map(orderOut).filter(function (o) { return OPEN[o.status]; }), m = {};
      open.forEach(function (o) { o.items.forEach(function (it) {
        var k = it.name + (it.opts && Object.keys(it.opts).length ? ' — ' + Object.keys(it.opts).map(function (n) { return it.opts[n]; }).join('، ') : '');
        if (!m[k]) m[k] = { name: k, qty: 0, orders: [] }; m[k].qty += it.qty; if (m[k].orders.indexOf(o.no) < 0) m[k].orders.push(o.no); }); });
      return { items: Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.qty - a.qty; }), orders: open.length };
    },
    signups: function (db) { return db.all('signups').filter(function (r) { return r.status === 'pending'; }).reverse(); },
    signupReject: function (db, a) { var p = phoneNorm(a.phone); db.save('signups', db.all('signups').map(function (r) { if (phoneNorm(r.phone) === p && r.status === 'pending') r.status = 'rejected'; return r; })); return true; },
    customers: function (db) {
      var m = {};
      db.all('orders').map(orderOut).forEach(function (o) { var k = phoneNorm(o.phone);
        if (!m[k]) m[k] = { phone: k, name: o.name, region: o.region, orders: 0, spent: 0, last: o.date };
        if (o.status !== 'ملغي') { m[k].orders++; m[k].spent = r3(m[k].spent + o.total); }
        if (o.date > m[k].last) m[k].last = o.date; m[k].name = o.name; });
      return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.spent - a.spent; });
    },
    products: function (db) { return { products: db.all('products').map(function (r) { var p = productOut(r); p.files = jparse(r.files, []); return p; }), categories: db.all('categories').sort(function (a, b) { return num(a.sort) - num(b.sort); }) }; },
    productSave: function (db, a, env) {
      var p = a.product || {}, list = db.all('products'), row = p.id ? list.filter(function (x) { return x.id === p.id; })[0] : null;
      if (!clean(p.name)) throw new Error('اكتب اسم المنتج');
      if (!row) { row = { id: uid('p'), sold: 0, created: env.now() }; list.push(row); }
      row.name = clean(p.name, 120); row.cat = clean(p.cat, 40); row.price = r3(num(p.price));
      row.sale = p.sale === '' || p.sale == null ? '' : r3(num(p.sale)); row.desc = clean(p.desc, 2000);
      row.images = (p.images || []).slice(0, 8).join('|');
      row.options = JSON.stringify((p.options || []).filter(function (o) { return o && clean(o.name) && o.values && o.values.length; }).slice(0, 6).map(function (o) {
        var vals = o.values.slice(0, 20).map(function (v) { return clean(v, 60); }).filter(Boolean);
        return { name: clean(o.name, 40), values: vals, prices: vals.map(function (v, i) { return Math.max(0, r3(num((o.prices || [])[i]))); }), multi: !!o.multi, required: !!o.required };
      }));
      row.kind = p.kind === 'service' || p.kind === 'digital' ? p.kind : 'item';
      row.duration = row.kind === 'service' ? Math.max(5, Math.min(600, Math.floor(num(p.duration) || 30))) : '';
      row.fields = JSON.stringify((p.fields || []).filter(function (f) { return f && clean(f.l); }).slice(0, 6).map(function (f) {
        return { l: clean(f.l, 60), type: ['text', 'number', 'date', 'image'].indexOf(f.type) >= 0 ? f.type : 'text', req: !!f.req };
      }));
      row.stock = p.stock === '' || p.stock == null ? '' : Math.max(0, Math.floor(num(p.stock)));
      row.hidden = !!p.hidden; row.featured = !!p.featured;
      // digital files: only https links, max 10 per product
      row.files = JSON.stringify((p.files || []).filter(function (f) { return f && /^(https:\/\/|\/f\/[a-z0-9]+$)/.test(String(f.url || '')); }).slice(0, 10).map(function (f) { return { name: clean(f.name, 80) || 'ملف', url: String(f.url).trim().slice(0, 500) }; }));
      db.save('products', list); return productOut(row);
    },
    bookings: function (db, a, env) {
      var from = env.today(), L = [];
      db.all('orders').forEach(function (o) {
        if (o.status === 'ملغي') return;
        jparse(o.items, []).forEach(function (it) {
          if (it.booking && it.booking.date >= from) L.push({ date: it.booking.date, time: it.booking.time, dur: it.booking.dur, service: it.name, opts: it.opts, name: o.name, phone: o.phone, no: num(o.no), id: o.id, status: o.status });
        });
      });
      return L.sort(function (x, y) { return (x.date + x.time).localeCompare(y.date + y.time); });
    },
    productDelete: function (db, a) { db.save('products', db.all('products').filter(function (x) { return x.id !== a.id; })); return true; },
    categorySave: function (db, a) {
      var list = db.all('categories'), c = a.category || {}, row = c.id ? list.filter(function (x) { return x.id === c.id; })[0] : null;
      if (!clean(c.name)) throw new Error('اكتب اسم القسم');
      if (!row) { row = { id: uid('c'), sort: list.length + 1 }; list.push(row); }
      row.name = clean(c.name, 60); if (c.sort != null) row.sort = num(c.sort); row.hidden = !!c.hidden;
      if (c.img != null) { var im = String(c.img).trim(); row.img = /^\/f\/[a-z0-9]+$/.test(im) ? im : ''; }
      db.save('categories', list); return row;
    },
    categoryDelete: function (db, a) { db.save('categories', db.all('categories').filter(function (x) { return x.id !== a.id; })); return true; },
    coupons: function (db) { return db.all('coupons'); },
    couponSave: function (db, a) {
      var list = db.all('coupons'), c = a.coupon || {}, code = clean(c.code, 40).toUpperCase().replace(/\s/g, '');
      if (!code) throw new Error('اكتب رمز الكوبون');
      var row = list.filter(function (x) { return String(x.code).toUpperCase() === (c.orig || code).toUpperCase(); })[0];
      if (!row) { row = { uses: 0 }; list.push(row); }
      row.code = code; row.type = c.type === 'fixed' ? 'fixed' : 'percent'; row.value = num(c.value); row.min = num(c.min);
      row.expires = clean(c.expires, 10); row.maxUses = Math.floor(num(c.maxUses)); row.active = c.active !== false;
      db.save('coupons', list); return row;
    },
    couponDelete: function (db, a) { db.save('coupons', db.all('coupons').filter(function (x) { return String(x.code).toUpperCase() !== String(a.code).toUpperCase(); })); return true; },
    settings: function (db) { return settings(db); },
    settingsSave: function (db, a) {
      var cur = settings(db), inc = a.settings || {}, k;
      for (k in inc) if (k in DEFAULT_SETTINGS) cur[k] = typeof inc[k] === 'string' ? inc[k].slice(0, 20000) : JSON.stringify(inc[k]);
      var rows = []; for (k in cur) rows.push({ key: k, value: cur[k] });
      db.save('settings', rows); return cur;
    }
  };
  function restock(db, o, sign) {
    var items = jparse(o.items, []), prods = db.all('products'), changed = false;
    items.forEach(function (it) { prods.forEach(function (p) { if (p.id === it.id) {
      if (p.stock !== '' && p.stock != null) { p.stock = Math.max(0, num(p.stock) + sign * it.qty); }
      p.sold = Math.max(0, num(p.sold) - sign * it.qty); changed = true; } }); });
    if (changed) db.save('products', prods);
  }

  return { TABLES: TABLES, STATUSES: STATUSES, REGIONS: REGIONS, DEFAULT_SETTINGS: DEFAULT_SETTINGS, PUB: PUB, ADM: ADM, seedIfEmpty: seedIfEmpty, num: num, settings: settings };
})();
export default JisrCore;
