/* Jisr Oman store engine — shared business logic.
   Runs in two places: Google Apps Script (real stores) and the browser (local mock / preview).
   `db` is a storage adapter: db.all(table) -> array of row objects, db.save(table, rows),
   db.props() -> {passHash, ...}, db.setProp(k,v), plus host helpers passed in `env`. */
var JisrCore = (function () {
  var TABLES = {
    settings: ['key', 'value'],
    categories: ['id', 'name', 'sort', 'hidden'],
    products: ['id', 'name', 'cat', 'price', 'sale', 'desc', 'images', 'options', 'stock', 'hidden', 'featured', 'sold', 'created', 'files'],
    coupons: ['code', 'type', 'value', 'min', 'expires', 'maxUses', 'uses', 'active'],
    orders: ['id', 'no', 'date', 'name', 'phone', 'region', 'address', 'items', 'subtotal', 'discount', 'delivery', 'total', 'coupon', 'pay', 'status', 'note', 'track', 'internal', 'updated', 'shipper']
  };
  var STATUSES = ['جديد', 'مؤكد', 'قيد التجهيز', 'تم الشحن', 'تم التسليم', 'ملغي'];
  var OPEN = { 'جديد': 1, 'مؤكد': 1, 'قيد التجهيز': 1 };
  var REGIONS = ['مسقط', 'ظفار', 'مسندم', 'البريمي', 'الداخلية', 'شمال الباطنة', 'جنوب الباطنة', 'جنوب الشرقية', 'شمال الشرقية', 'الظاهرة', 'الوسطى'];
  var DEFAULT_SETTINGS = {
    name: 'متجري', tagline: 'أهلًا بك في متجرنا', logo: '', primary: '#12344D', accent: '#E8A93A',
    whatsapp: '', email: '', instagram: '', currency: 'ر.ع',
    bannerTitle: 'تسوّق بسهولة', bannerText: 'اختر منتجاتك وأرسل طلبك خلال دقيقة', bannerImage: '',
    delivery: JSON.stringify(REGIONS.map(function (r) { return { region: r, fee: r === 'مسقط' ? 1.5 : 2.5, on: true }; })),
    payCOD: 'true', payTransfer: 'false', transferInfo: '', minOrder: '0', notice: '', open: 'true',
    shippers: '[]', offers: '[]',
    uvSizes: JSON.stringify([{ name: 'A4', w: 210, h: 297, price: '' }, { name: 'A3', w: 297, h: 420, price: '' }])
  };
  var PUBLIC_KEYS = ['name', 'tagline', 'logo', 'primary', 'accent', 'whatsapp', 'instagram', 'currency', 'bannerTitle', 'bannerText', 'bannerImage', 'delivery', 'payCOD', 'payTransfer', 'transferInfo', 'minOrder', 'notice', 'open'];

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
      sold: num(p.sold), created: p.created
    };
  }
  function orderOut(o) {
    var x = {}, k; for (k in o) x[k] = o[k];
    x.items = jparse(o.items, []); ['subtotal', 'discount', 'delivery', 'total'].forEach(function (f) { x[f] = num(o[f]); });
    return x;
  }
  function unitPrice(p) { return p.sale != null && p.sale > 0 && p.sale < p.price ? p.sale : p.price; }
  // offers that are switched on and inside their date range today
  function offersToday(s, today) {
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

  function couponCheck(db, code, subtotal, today) {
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
      var s = settings(db), pub = {}, offers = offersToday(s, env.today());
      PUBLIC_KEYS.forEach(function (k) { pub[k] = s[k]; });
      pub.delivery = jparse(s.delivery, []).filter(function (d) { return d.on !== false; });
      pub.shippers = jparse(s.shippers, []).filter(function (x) { return x.on !== false; });
      pub.uvSizes = jparse(s.uvSizes, []).filter(function (z) { return z && z.name; }).map(function (z) { return { name: z.name, w: num(z.w), h: num(z.h), price: num(z.price), orderable: num(z.price) > 0 && !!s.email }; });
      pub.payMethods = { cod: String(s.payCOD) !== 'false', transfer: String(s.payTransfer) === 'true' };
      var cats = db.all('categories').filter(function (c) { return !bool(c.hidden); }).sort(function (a, b) { return num(a.sort) - num(b.sort); }).map(function (c) { return { id: c.id, name: c.name }; });
      var prods = db.all('products').map(productOut).filter(function (p) { return !p.hidden; });
      prods.forEach(function (p) { p.sale = priceFor(p, offers).sale; delete p.hidden; delete p.sold; });
      return { settings: pub, categories: cats, products: prods };
    },
    coupon: function (db, a, env) { return couponCheck(db, a.code, num(a.subtotal), env.today()); },
    order: function (db, a, env) {
      var s = settings(db);
      if (!bool(s.open)) throw new Error('المتجر لا يستقبل الطلبات حاليًا');
      var name = clean(a.name, 80), phone = phoneNorm(a.phone), region = clean(a.region, 40), address = clean(a.address, 300);
      if (!name || phone.length < 8) throw new Error('يرجى كتابة الاسم ورقم هاتف صحيح');
      var regions = jparse(s.delivery, []).filter(function (d) { return d.on !== false; });
      var reg = regions.filter(function (d) { return d.region === region; })[0];
      if (!reg) throw new Error('يرجى اختيار المنطقة');
      // shipping companies: when any are enabled, the customer must pick one that covers the region
      var shippers = jparse(s.shippers, []).filter(function (x) { return x.on !== false; }), ship = null;
      if (shippers.length) {
        ship = shippers.filter(function (x) { return x.id === a.shipper && (!x.regions || !x.regions.length || x.regions.indexOf(region) >= 0); })[0];
        if (!ship) throw new Error('يرجى اختيار شركة التوصيل المتاحة لمنطقتك');
      }
      var offers = offersToday(s, env.today());
      var prods = db.all('products'), byId = {};
      prods.forEach(function (p) { byId[p.id] = p; });
      var items = [], subtotal = 0;
      (a.items || []).slice(0, 60).forEach(function (it) {
        var raw = byId[it.id]; if (!raw) throw new Error('أحد المنتجات لم يعد متوفرًا');
        var p = productOut(raw); if (p.hidden) throw new Error('المنتج «' + p.name + '» غير متوفر حاليًا');
        var q = Math.max(1, Math.min(999, Math.floor(num(it.qty))));
        if (p.stock != null && p.stock < q) throw new Error('الكمية المتوفرة من «' + p.name + '» هي ' + p.stock);
        var opts = {}; (p.options || []).forEach(function (o) { var v = it.opts && it.opts[o.name]; if (v && o.values.indexOf(v) >= 0) opts[o.name] = v; });
        var price = priceFor(p, offers).price; subtotal += price * q;
        items.push({ id: p.id, name: p.name, opts: opts, qty: q, price: price });
      });
      // UV print page: one page line (size × price); the page and the designs are emailed to the store owner
      var uv = null;
      if (a.uv) {
        var uvSize = (jparse(s.uvSizes, []).filter(function (z) { return z.name === a.uv.size; })[0]);
        if (!uvSize || num(uvSize.price) <= 0 || !s.email) throw new Error('طباعة UV غير متاحة حاليًا');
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
      if (a.coupon) { var c = couponCheck(db, a.coupon, subtotal, env.today()); if (!c.ok) throw new Error(c.msg); disc = c.discount; code = c.code; }
      var pay = a.pay === 'transfer' && bool(s.payTransfer) ? 'تحويل بنكي' : 'الدفع عند الاستلام';
      var fee = ship ? num(ship.fee) : num(reg.fee);
      var orders = db.all('orders');
      var no = orders.reduce(function (m, o) { return Math.max(m, num(o.no)); }, 1000) + 1;
      // the print page and the designs go to the owner's email first; if that fails the order is not placed
      if (uv) {
        var mailBody = 'طلب طباعة UV ' + uv.size + ' رقم #' + no + '\nالاسم: ' + name + '\nالهاتف: ' + phone + '\nالمنطقة: ' + region + '\nالعنوان: ' + address + '\nالإجمالي: ' + r3(subtotal - disc + fee) + '\n\nالصفحة المرتبة مرفقة بدقة الطباعة، والتصاميم الأصلية مرفقة معها.';
        env.sendMail(s.email, 'طلب طباعة UV ' + uv.size + ' #' + no, mailBody, [{ name: 'UV-' + no + '-' + uv.size + '.jpg', mime: 'image/jpeg', data: uv.page }].concat(uv.files));
      }
      var o = { id: uid('o'), no: no, date: env.now(), name: name, phone: phone, region: region, address: address, items: JSON.stringify(items),
        subtotal: subtotal, discount: disc, delivery: fee, total: r3(subtotal - disc + fee), coupon: code, pay: pay,
        status: 'جديد', note: clean(a.note, 300), track: '', internal: '', updated: env.now(), shipper: ship ? ship.name : '' };
      orders.push(o); db.save('orders', orders);
      // stock + sold
      items.forEach(function (it) { var p = byId[it.id]; if (!p) return; p.sold = num(p.sold) + it.qty; if (p.stock !== '' && p.stock != null) p.stock = Math.max(0, num(p.stock) - it.qty); });
      db.save('products', prods);
      if (code) { var cs = db.all('coupons'); cs.forEach(function (c) { if (String(c.code).toUpperCase() === code) c.uses = num(c.uses) + 1; }); db.save('coupons', cs); }
      if (env.notify) try { env.notify(s, orderOut(o)); } catch (e) { }
      return { no: no, total: o.total, items: items, subtotal: subtotal, discount: disc, delivery: o.delivery, pay: pay, shipper: o.shipper, whatsapp: s.whatsapp };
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
  var ADM = {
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
      row.images = (p.images || []).slice(0, 8).join('|'); row.options = JSON.stringify((p.options || []).filter(function (o) { return o.name && o.values && o.values.length; }).slice(0, 4));
      row.stock = p.stock === '' || p.stock == null ? '' : Math.max(0, Math.floor(num(p.stock)));
      row.hidden = !!p.hidden; row.featured = !!p.featured;
      // digital files: only https links, max 10 per product
      row.files = JSON.stringify((p.files || []).filter(function (f) { return f && /^https:\/\//.test(String(f.url || '')); }).slice(0, 10).map(function (f) { return { name: clean(f.name, 80) || 'ملف', url: String(f.url).trim().slice(0, 500) }; }));
      db.save('products', list); return productOut(row);
    },
    productDelete: function (db, a) { db.save('products', db.all('products').filter(function (x) { return x.id !== a.id; })); return true; },
    categorySave: function (db, a) {
      var list = db.all('categories'), c = a.category || {}, row = c.id ? list.filter(function (x) { return x.id === c.id; })[0] : null;
      if (!clean(c.name)) throw new Error('اكتب اسم القسم');
      if (!row) { row = { id: uid('c'), sort: list.length + 1 }; list.push(row); }
      row.name = clean(c.name, 60); if (c.sort != null) row.sort = num(c.sort); row.hidden = !!c.hidden;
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

  return { TABLES: TABLES, STATUSES: STATUSES, REGIONS: REGIONS, DEFAULT_SETTINGS: DEFAULT_SETTINGS, PUB: PUB, ADM: ADM, seedIfEmpty: seedIfEmpty, num: num };
})();
if (typeof module !== 'undefined') module.exports = JisrCore;
