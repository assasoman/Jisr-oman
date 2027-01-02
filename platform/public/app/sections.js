/* Jisr platform — homepage sections.
   One registry for both sides: the storefront draws the page from it, the dashboard builds the design editor from it.
   A store's page is settings.layout = [{ id, t: type, on: true|false, v: { ...fields } }, ...] */
(function () {
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var nl = function (s) { return esc(s).replace(/\n/g, '<br>'); };
  var safeUrl = function (u) { u = String(u || ''); return /^\/f\/[a-z0-9]+$/.test(u) || /^https:\/\//.test(u) ? u : ''; };

  // field kinds: text, textarea, select, image, images, items, datetime, url
  var TYPES = {
    hero: {
      label: 'الواجهة الرئيسية', hint: 'أول شي يشوفه الزبون', fixed: false, one: true,
      fields: [
        { k: 'style', l: 'الشكل', kind: 'select', opts: [['theme', 'تصميم القالب مع صور منتجاتك'], ['slides', 'بنرات تتبدل وحدها', 'banners'], ['photo', 'صورة كاملة بدون نص']] },
        { k: 'kick', l: 'سطر صغير فوق العنوان', kind: 'text', ph: 'مثلًا: طازج كل يوم', show: ['theme'] },
        { k: 'title', l: 'العنوان', kind: 'text' }, { k: 'text', l: 'النص', kind: 'textarea' },
        { k: 'btn', l: 'نص الزر', kind: 'text', ph: 'تسوّق الآن' },
        { k: 'img', l: 'الصورة (اختيارية: بدونها تنعرض صور منتجاتك)', kind: 'image', show: ['theme', 'photo'] },
        { k: 'imgs', l: 'صور البنرات (حتى 8، المقاس المناسب 1000 × 435)', kind: 'images', max: 8, show: ['slides'] },
      ],
      def: { style: 'theme', kick: '', title: 'أهلًا بك في متجرنا', text: 'اختر منتجاتك وأرسل طلبك بسهولة', btn: 'تسوّق الآن' },
    },
    cats: {
      label: 'تصفح الأقسام', hint: 'أقسامك بصور كبيرة', one: true,
      fields: [{ k: 'title', l: 'العنوان', kind: 'text' }, { k: 'style', l: 'الشكل', kind: 'select', opts: [['cards', 'بطاقات'], ['circles', 'دوائر'], ['arch', 'أقواس'], ['tiles', 'مربعات كبيرة'], ['list', 'قائمة']] }],
      def: { title: 'تسوّق حسب القسم', style: 'cards' },
    },
    featured: {
      label: 'منتجات مختارة', hint: 'شريط منتجات يتحرك بالعرض',
      fields: [{ k: 'title', l: 'العنوان', kind: 'text' }, { k: 'mode', l: 'أي منتجات', kind: 'select', opts: [['featured', 'المنتجات المميزة'], ['new', 'الأحدث'], ['sale', 'عليها خصم']] }],
      def: { title: 'الأكثر طلبًا', mode: 'featured' },
    },
    products: {
      label: 'كل المنتجات', hint: 'قائمة المنتجات مع الفلترة بالأقسام', fixed: true,
      fields: [{ k: 'title', l: 'العنوان', kind: 'text' }],
      def: { title: 'كل المنتجات' },
    },
    offer: {
      label: 'عرض بعدّاد', hint: 'شريط عرض مع عد تنازلي', pro: true, one: true,
      fields: [{ k: 'title', l: 'العنوان', kind: 'text' }, { k: 'text', l: 'النص', kind: 'textarea' }, { k: 'until', l: 'ينتهي العرض في', kind: 'datetime' }, { k: 'btn', l: 'نص الزر', kind: 'text' }],
      def: { title: 'عرض لفترة محدودة', text: 'خصم على منتجات مختارة', btn: 'شوف العرض', until: '' },
    },
    about: {
      label: 'من نحن', hint: 'نبذة عن المشروع مع صورة',
      fields: [{ k: 'title', l: 'العنوان', kind: 'text' }, { k: 'text', l: 'النص', kind: 'textarea' }, { k: 'img', l: 'صورة', kind: 'image' }],
      def: { title: 'من نحن', text: '' },
    },
    reviews: {
      label: 'آراء العملاء', hint: 'كلام عملائك عنك', pro: true, one: true,
      fields: [{ k: 'title', l: 'العنوان', kind: 'text' }, { k: 'items', l: 'الآراء', kind: 'items', max: 12, sub: [{ k: 'name', l: 'الاسم' }, { k: 'text', l: 'الرأي', area: true }] }],
      def: { title: 'آراء عملائنا', items: [] },
    },
    gallery: {
      label: 'معرض الصور', hint: 'صور أعمالك أو محلك', pro: true,
      fields: [{ k: 'title', l: 'العنوان', kind: 'text' }, { k: 'imgs', l: 'الصور (حتى 12)', kind: 'images', max: 12 }],
      def: { title: 'من أعمالنا', imgs: [] },
    },
    faq: {
      label: 'الأسئلة الشائعة', hint: 'أسئلة وأجوبة قابلة للفتح', pro: true, one: true,
      fields: [{ k: 'title', l: 'العنوان', kind: 'text' }, { k: 'items', l: 'الأسئلة', kind: 'items', max: 15, sub: [{ k: 'q', l: 'السؤال' }, { k: 'a', l: 'الجواب', area: true }] }],
      def: { title: 'الأسئلة الشائعة', items: [] },
    },
    contact: {
      label: 'التواصل والموقع', hint: 'الواتساب وإنستقرام والعنوان وأوقات العمل', one: true,
      fields: [{ k: 'title', l: 'العنوان', kind: 'text' }, { k: 'hours', l: 'أوقات العمل', kind: 'textarea', ph: 'السبت - الخميس: 9 ص - 10 م' }, { k: 'address', l: 'العنوان', kind: 'text' }, { k: 'map', l: 'رابط الموقع في خرائط Google', kind: 'url' }],
      def: { title: 'تواصل معنا', hours: '', address: '', map: '' },
    },
    custom: {
      label: 'طلب برفع صور', hint: 'للطباعة والطلبات المخصصة', feature: 'uv', one: true,
      fields: [{ k: 'title', l: 'العنوان', kind: 'text' }, { k: 'text', l: 'النص', kind: 'text' }],
      def: { title: 'اطلب تصميمك', text: 'ارفع صورك مع العدد والمقاس المطلوب' },
    },
  };
  var ORDER = ['hero', 'offer', 'cats', 'featured', 'products', 'custom', 'about', 'gallery', 'reviews', 'faq', 'contact'];

  function uid() { return 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function make(t, v) { var d = JSON.parse(JSON.stringify(TYPES[t].def)); for (var k in v || {}) d[k] = v[k]; return { id: uid(), t: t, on: true, v: d }; }
  function jlist(x) { try { var v = JSON.parse(x || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }

  // a page for stores that never opened the designer, built from their old settings
  function defaults(s) {
    var banners = jlist(s.banners);
    var hero = make('hero', { title: s.bannerTitle || TYPES.hero.def.title, text: s.bannerText || '' });
    if (banners.length) { hero.v.style = 'slides'; hero.v.imgs = banners; }
    else if (s.bannerImage) { hero.v.img = s.bannerImage; }
    var L = [hero, make('featured'), make('products'), make('custom')];
    if (s.whatsapp || s.instagram) L.push(make('contact'));
    return L;
  }
  function layout(s) {
    var L = jlist(s.layout).filter(function (x) { return x && TYPES[x.t]; });
    if (!L.length) L = defaults(s);
    if (!L.some(function (x) { return x.t === 'products'; })) L.push(make('products'));
    L.forEach(function (x) { if (x.t === 'hero' && x.v && /^(text|image|split)$/.test(x.v.style || '')) x.v.style = 'theme'; var d = TYPES[x.t].def; x.v = x.v || {}; for (var k in d) if (!(k in x.v)) x.v[k] = d[k]; if (!x.id) x.id = uid(); });
    return L;
  }
  // may this store show this section?
  function allowed(t, features, s) {
    var T = TYPES[t]; if (!T) return false;
    if (T.pro && features.indexOf('sections') < 0) return false;
    if (T.feature) {
      if (features.indexOf(T.feature) < 0) return false;
      // on the storefront the section also needs at least one size with a price
      if (s && Array.isArray(s.uvSizes)) return s.uvSizes.some(function (z) { return z.orderable; });
    }
    return true;
  }

  // ---------------- storefront renderers ----------------
  var R = {};
  // the theme's own front page, filled with the store's photos
  var HX = { marsa: 'deck', anaqa: 'look', souq: 'shop', fakhama: 'fakhama', dukhoon: 'dukhoon', marah: 'marah' };
  var IC = {
    truck: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.6"/><circle cx="17" cy="17.5" r="1.6"/>',
    cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
    bolt: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'
  };
  function money(p, c) { var u = p.sale != null && p.sale > 0 && p.sale < p.price; var n = +(u ? p.sale : p.price) || 0; return String(+n.toFixed(3)) + ' ' + (c.s.currency || 'ر.ع'); }
  function heroTheme(v, c, txt, btn, wa) {
    var th = HX[c.s.theme] || 'deck', s = c.s, P = c.D.products || [];
    var withImg = P.filter(function (p) { return p.images && safeUrl(p.images[0]); });
    withImg.sort(function (a, b) { return (b.featured ? 1 : 0) - (a.featured ? 1 : 0); });
    var items = withImg.slice(0, 3).map(function (p) { return { s: safeUrl(p.images[0]), nm: p.name || '', pr: money(p, c) }; });
    var main = safeUrl(v.img); if (main) items = [{ s: main, nm: '', pr: '' }].concat(items).slice(0, 3);
    if (!items.length) return '';
    var I = function (it, cls) { return '<i' + (cls ? ' class="' + cls + '"' : '') + '><img src="' + esc(it.s) + '" alt=""></i>'; };
    var tr = [];
    if (P.some(function (p) { return p.kind === 'digital'; })) tr.push(['bolt', 'تحميل فوري']);
    if (P.some(function (p) { return p.kind === 'service'; }) && c.features.indexOf('booking') >= 0) tr.push(['cal', 'حجز أونلاين']);
    var phys = P.some(function (p) { return p.kind !== 'digital' && p.kind !== 'service'; });
    if ((s.delivery || []).length && phys) tr.push(['truck', 'توصيل لباب البيت']);
    if (String(s.payCOD) !== 'false' && phys) tr.push(['cash', 'الدفع عند الاستلام']);
    tr = tr.slice(0, 3);
    var trust = tr.length ? '<div class="hx-trust">' + tr.map(function (t) { return '<span><svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + IC[t[0]] + '</svg>' + t[1] + '</span>'; }).join('') + '</div>' : '';
    var kickTx = v.kick || s.tagline || '';
    var kick = kickTx ? '<span class="hx-kick">' + esc(kickTx) + '</span>' : '';
    var h = (v.title ? '<h1>' + esc(v.title) + '</h1>' : '') + (v.text ? '<p>' + nl(v.text) + '</p>' : '');
    var act = (btn || wa) ? '<div class="hx-act">' + btn + wa + '</div>' : '';
    var html;
    if (th === 'deck') html = kick + h + '<div class="hx-fan">' + [items[1], items[2], items[0]].filter(Boolean).map(function (it) { return '<div' + (it.pr ? '' : ' class="full"') + '>' + I(it) + (it.pr ? '<span><u>' + esc(it.nm) + '</u><em>' + esc(it.pr) + '</em></span>' : '') + '</div>'; }).join('') + '</div>' + act;
    else if (th === 'look') html = '<div class="hx-rail">' + (items[1] ? I(items[1], 'r') : '') + (items[2] ? I(items[2], 'l') : '') + I(items[0], 'c') + '</div>' + (items.length > 1 ? '<div class="hx-dots">' + items.map(function (x, i) { return '<b' + (i ? '' : ' class="on"') + '></b>'; }).join('') + '</div>' : '') + kick + h + act;
    else if (th === 'shop') html = '<div class="hx-awn"></div>' + (kickTx ? '<span class="hx-sign">' + esc(kickTx) + '</span>' : '<span class="hx-sign">' + esc(s.name || '') + '</span>') + h + '<div class="hx-win"><div class="hx-row">' + items.map(function (it) { return '<div>' + (it.pr ? '<b>' + esc(it.pr) + '</b>' : '') + I(it) + '</div>'; }).join('') + '</div><div class="hx-shelf"></div></div>' + act;
    else if (th === 'fakhama') html = '<div class="hx-media">' + I(items[0]) + '</div>' + kick + h.replace('</h1>', '</h1><div class="hx-rule"><i></i></div>') + act + trust;
    else if (th === 'dukhoon') html = '<div class="hx-wrap"><div>' + kick + h + '</div><div class="hx-media"><div class="hx-smoke"><s></s><s></s><s></s></div>' + I(items[0]) + '</div></div>' + act + trust;
    else html = '<div class="hx-media">' + items.map(function (it) { return I(it); }).join('') + '</div>' + h + act + trust;
    return '<div class="hx hx-' + th + '">' + html + '</div>';
  }
  // ard: the store's banners (or product photos) in a 3D carousel
  function heroFlow(v, c, imgs, btn, wa) {
    var sq = !imgs.length;
    if (sq) imgs = (c.D.products || []).filter(function (p) { return p.images && safeUrl(p.images[0]); }).sort(function (a, b) { return (b.featured ? 1 : 0) - (a.featured ? 1 : 0); }).slice(0, 6).map(function (p) { return safeUrl(p.images[0]); });
    if (!imgs.length) return '';
    var cards = imgs.map(function (u, i) { return '<a class="fx-c" href="#grid" data-i="' + i + '"><img src="' + esc(u) + '" alt="' + esc(v.title || '') + '"' + (i > 2 ? ' loading="lazy"' : '') + '></a>'; }).join('');
    var dots = imgs.length > 1 ? '<div class="fx-dots">' + imgs.map(function (u, i) { return '<b' + (i ? '' : ' class="on"') + '></b>'; }).join('') + '</div>' : '';
    var txt = sq ? '<div class="fx-tx">' + (v.title ? '<h1>' + esc(v.title) + '</h1>' : '') + (v.text ? '<p>' + nl(v.text) + '</p>' : '') + ((btn || wa) ? '<div class="hx-act">' + btn + wa + '</div>' : '') + '</div>' : '';
    return '<div class="fx' + (sq ? ' fx-sq' : '') + '"><div class="fx-st">' + cards + '</div>' + dots + txt + '</div>';
  }
  R.hero = function (v, c) {
    var style = v.style, btn = v.btn ? '<a class="bn-b1 hx-b1" href="#grid">' + esc(v.btn) + '</a>' : '';
    var wa = c.s.whatsapp ? '<a class="bn-b2 hx-b2" href="https://wa.me/' + esc(String(c.s.whatsapp).replace(/\D/g, '')) + '" target="_blank" rel="noopener">واتساب</a>' : '';
    var imgs = (v.imgs || []).map(safeUrl).filter(Boolean).slice(0, 8);
    if (style === 'slides' && (c.features.indexOf('banners') < 0 || !imgs.length)) { style = imgs.length || safeUrl(v.img) ? 'photo' : 'theme'; if (!v.img && imgs[0]) v = Object.assign({}, v, { img: imgs[0] }); }
    if (c.s.theme === 'ard' && style !== 'photo') { var fl = heroFlow(v, c, c.features.indexOf('banners') >= 0 ? imgs : [], btn, wa); if (fl) return fl; }
    var img = safeUrl(v.img);
    if (style === 'slides') return '<section class="banner hero-img"><div class="slides">' + imgs.map(function (u, i) { return '<a href="#grid" class="sl' + (i ? '' : ' on') + '"><img src="' + esc(u) + '" alt="' + esc(v.title || '') + '"' + (i ? ' loading="lazy"' : '') + '></a>'; }).join('') + '</div>' + (imgs.length > 1 ? '<div class="dots">' + imgs.map(function (u, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</div>' : '') + '</section>';
    if (style === 'photo' && img) return '<section class="banner hero-img"><a href="#grid"><img src="' + esc(img) + '" alt="' + esc(v.title || '') + '"></a></section>';
    var txt = (v.title ? '<h1>' + esc(v.title) + '</h1>' : '') + (v.text ? '<p>' + nl(v.text) + '</p>' : '') + ((btn || wa) ? '<div class="bn-act">' + btn + wa + '</div>' : '');
    var t = heroTheme(v, c, txt, btn, wa); if (t) return t;
    if (img) return '<section class="banner img" style="background-image:url(&quot;' + esc(img) + '&quot;)">' + txt + '</section>';
    return '<section class="banner">' + txt + '</section>';
  };
  R.cats = function (v, c) {
    var first = {}; c.D.products.forEach(function (p) { if (!first[p.cat] && p.images && p.images[0]) first[p.cat] = p.images[0]; });
    var used = {}; c.D.products.forEach(function (p) { used[p.cat] = 1; });
    var cs = c.D.categories.filter(function (x) { return used[x.id]; });
    if (!cs.length) return '';
    var cnt = {}; c.D.products.forEach(function (p) { cnt[p.cat] = (cnt[p.cat] || 0) + 1; });
    var cls = { circles: 'circ', arch: 'arch', tiles: 'tiles', list: 'list' }[v.style] || 'cards';
    return head(v.title) + '<div class="s-cats ' + cls + '">' + cs.map(function (x) {
      var pic = safeUrl(x.img) || first[x.id]; var im = pic ? '<img loading="lazy" src="' + esc(pic) + '" alt="">' : '<span>' + esc(x.name.charAt(0)) + '</span>';
      var more = cls === 'list' ? '<small>' + cnt[x.id] + (cnt[x.id] > 10 || cnt[x.id] < 3 ? ' منتج' : ' منتجات') + '</small><em>تصفح</em>' : '';
      return '<button data-cat="' + esc(x.id) + '" data-jump="1"><i>' + im + '</i><b>' + esc(x.name) + '</b>' + more + '</button>';
    }).join('') + '</div>';
  };
  R.featured = function (v, c) {
    var L = c.D.products.slice();
    if (v.mode === 'sale') L = L.filter(function (p) { return p.sale != null && p.sale > 0 && p.sale < p.price; });
    else if (v.mode === 'new') L.sort(function (a, b) { return String(b.created || '').localeCompare(String(a.created || '')); });
    else L = L.filter(function (p) { return p.featured; });
    L = L.slice(0, 12);
    if (!L.length) return '';
    return head(v.title) + '<div class="s-row">' + L.map(c.card).join('') + '</div>';
  };
  R.products = function (v) {
    return '<div class="sec-t" id="grid-top"><h2 id="gt" data-def="' + esc(v.title || 'كل المنتجات') + '">' + esc(v.title || 'كل المنتجات') + '</h2></div><nav class="chips" id="cats"></nav><div class="grid" id="grid"></div>';
  };
  R.offer = function (v) {
    var until = v.until ? new Date(v.until).getTime() : 0;
    if (until && until < Date.now()) return '';
    return '<div class="s-offer"' + (until ? ' data-until="' + until + '"' : '') + '><div><b>' + esc(v.title) + '</b>' + (v.text ? '<p>' + nl(v.text) + '</p>' : '') + '</div>' +
      (until ? '<div class="cd"><span><b data-u="d">0</b>يوم</span><span><b data-u="h">0</b>ساعة</span><span><b data-u="m">0</b>دقيقة</span><span><b data-u="s">0</b>ثانية</span></div>' : '') +
      (v.btn ? '<a class="bn-b1" href="#grid">' + esc(v.btn) + '</a>' : '') + '</div>';
  };
  R.about = function (v) {
    if (!v.text && !v.img) return '';
    var img = safeUrl(v.img);
    return '<div class="s-about">' + (img ? '<img loading="lazy" src="' + esc(img) + '" alt="">' : '') + '<div>' + (v.title ? '<h2>' + esc(v.title) + '</h2>' : '') + '<p>' + nl(v.text) + '</p></div></div>';
  };
  R.reviews = function (v) {
    var L = (v.items || []).filter(function (x) { return x && x.text; });
    if (!L.length) return '';
    return head(v.title) + '<div class="s-row s-rev">' + L.map(function (x) { return '<figure><blockquote>' + nl(x.text) + '</blockquote><figcaption>' + esc(x.name || '') + '</figcaption></figure>'; }).join('') + '</div>';
  };
  R.gallery = function (v) {
    var L = (v.imgs || []).map(safeUrl).filter(Boolean);
    if (!L.length) return '';
    return head(v.title) + '<div class="s-gal">' + L.map(function (u) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener"><img loading="lazy" src="' + esc(u) + '" alt=""></a>'; }).join('') + '</div>';
  };
  R.faq = function (v) {
    var L = (v.items || []).filter(function (x) { return x && x.q && x.a; });
    if (!L.length) return '';
    return head(v.title) + '<div class="s-faq">' + L.map(function (x) { return '<details><summary>' + esc(x.q) + '</summary><p>' + nl(x.a) + '</p></details>'; }).join('') + '</div>';
  };
  R.contact = function (v, c) {
    var s = c.s, wa = String(s.whatsapp || '').replace(/\D/g, ''), ig = String(s.instagram || '').replace(/^@/, '');
    var map = /^https:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/.test(v.map || '') ? v.map : '';
    var btns = (wa ? '<a class="btn" href="https://wa.me/' + esc(wa) + '" target="_blank" rel="noopener">واتساب</a>' : '') + (ig ? '<a class="btn alt" href="https://instagram.com/' + esc(ig) + '" target="_blank" rel="noopener">إنستقرام</a>' : '') + (map ? '<a class="btn alt" href="' + esc(map) + '" target="_blank" rel="noopener">الموقع على الخريطة</a>' : '');
    if (!btns && !v.hours && !v.address) return '';
    return '<div class="s-contact">' + (v.title ? '<h2>' + esc(v.title) + '</h2>' : '') + (v.address ? '<p>📍 ' + esc(v.address) + '</p>' : '') + (v.hours ? '<p>🕒 ' + nl(v.hours) + '</p>' : '') + (btns ? '<div class="acts">' + btns + '</div>' : '') + '</div>';
  };
  R.custom = function (v) {
    return '<a class="uv-card" href="#" data-act="uv"><span class="uv-card-ic">＋</span><span class="uv-card-tx"><b>' + esc(v.title) + '</b><small>' + esc(v.text || '') + '</small></span><span class="uv-card-go">‹</span></a>';
  };
  function head(t) { return t ? '<div class="sec-t"><h2>' + esc(t) + '</h2></div>' : ''; }

  // draw the whole page; c = { D, s, features, card(p) }
  function page(c) {
    var L = layout(c.s);
    return L.filter(function (x) { return x.on !== false && allowed(x.t, c.features, c.s); }).map(function (x) {
      var h = ''; try { h = R[x.t](x.v, c); } catch (e) { h = ''; }
      return h ? '<section class="sx sx-' + x.t + '">' + h + '</section>' : '';
    }).join('');
  }
  // moving parts after drawing: banner slides and offer countdowns
  var timers = [];
  function start(root) {
    timers.forEach(clearInterval); timers = [];
    (root || document).querySelectorAll('.slides').forEach(function (box) {
      var els = box.querySelectorAll('.sl'), dots = box.parentNode.querySelectorAll('.dots i'), k = 0;
      if (els.length < 2) return;
      timers.push(setInterval(function () {
        els[k].classList.remove('on'); if (dots[k]) dots[k].classList.remove('on');
        k = (k + 1) % els.length; els[k].classList.add('on'); if (dots[k]) dots[k].classList.add('on');
      }, 4500));
    });
    (root || document).querySelectorAll('.fx').forEach(function (box) {
      var cs = [].slice.call(box.querySelectorAll('.fx-c')), dots = box.querySelectorAll('.fx-dots b'), n = cs.length, k = 0;
      function place() {
        cs.forEach(function (el, i) {
          var d = (i - k + n) % n; if (d > n / 2) d -= n;
          el.className = 'fx-c ' + (d === 0 ? 'c' : d === 1 ? 'l' : d === -1 ? 'r' : d > 0 ? 'l2' : 'r2');
        });
        [].forEach.call(dots, function (b, i) { b.classList.toggle('on', i === k); });
      }
      function go(j) { k = (j + n) % n; place(); }
      place(); if (n < 2) return;
      var tm = setInterval(function () { go(k + 1); }, 4500); timers.push(tm);
      cs.forEach(function (el, i) { el.addEventListener('click', function (e) { if (i !== k) { e.preventDefault(); go(i); } }); });
      var x0 = null;
      box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
      box.addEventListener('touchend', function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) go(k + (dx > 0 ? 1 : -1)); }, { passive: true });
    });
    (root || document).querySelectorAll('[data-until]').forEach(function (el) {
      var until = +el.dataset.until;
      function tick() {
        var ms = Math.max(0, until - Date.now()), t = Math.floor(ms / 1000);
        var u = { d: Math.floor(t / 86400), h: Math.floor(t % 86400 / 3600), m: Math.floor(t % 3600 / 60), s: t % 60 };
        for (var k in u) { var b = el.querySelector('[data-u="' + k + '"]'); if (b) b.textContent = u[k]; }
        if (!ms) el.style.display = 'none';
      }
      tick(); timers.push(setInterval(tick, 1000));
    });
  }

  // look and feel
  var THEMES = { marsa: ['مرسى', 'نظيف وبسيط، يناسب أغلب المتاجر'], anaqa: ['أناقة', 'هادي وراقي، للخدمات والبوتيكات'], souq: ['سوق', 'جريء وملوّن، للمطاعم والطلبات'], fakhama: ['فخامة', 'غامق وذهبي بنقشة، للعطور والبخور والهدايا'], dukhoon: ['دخون', 'دافي وراقي، للعطور والعبايات'], marah: ['مرح', 'ملوّن وحيوي بفقاعات، للتوزيعات والمناسبات'], ard: ['عرض', 'يبدأ ببنراتك في عرض ثلاثي الأبعاد'] };
  var THEME_FONTS = { marsa: 'family=Rubik:wght@400;500;700', anaqa: 'family=Noto+Naskh+Arabic:wght@500;600;700&family=Noto+Sans+Arabic:wght@400;500;700', souq: 'family=Cairo:wght@500;600;700;800', fakhama: 'family=El+Messiri:wght@500;600;700&family=Tajawal:wght@400;500;700', dukhoon: 'family=Lalezar&family=Alexandria:wght@400;500;600;700', marah: 'family=Readex+Pro:wght@500;600;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600', ard: 'family=Readex+Pro:wght@400;500;600;700' };
  var FONTS = { auto: ['', 'خط الثيم'], plex: ['IBM Plex Sans Arabic', 'بلكس'], tajawal: ['Tajawal', 'تجوّل'], cairo: ['Cairo', 'القاهرة'], almarai: ['Almarai', 'المراعي'], readex: ['Readex Pro', 'ريدكس'], noto: ['Noto Kufi Arabic', 'نوتو كوفي'] };
  var SHAPES = { round: ['22px', 'دائري'], soft: ['12px', 'ناعم'], sharp: ['4px', 'حاد'] };
  function addFont(id, q) {
    if (document.getElementById(id)) return;
    var l = document.createElement('link'); l.id = id; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?' + q + '&display=swap'; document.head.appendChild(l);
  }
  function applyLook(s) {
    var th = THEMES[s.theme] ? s.theme : 'marsa', f = FONTS[s.font] || FONTS.auto, r = SHAPES[s.shape] || SHAPES.round;
    var b = document.body;
    if (b) { b.className = b.className.replace(/\bth-\w+/g, '').trim(); b.classList.add('th-' + th); }
    addFont('jt-' + th, THEME_FONTS[th]);
    document.documentElement.style.setProperty('--r', r[0]);
    if (s.font && s.font !== 'auto' && FONTS[s.font]) {
      addFont('jf-' + s.font, 'family=' + encodeURIComponent(f[0]) + ':wght@400;500;700');
      var st = document.getElementById('jf-style') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'jf-style' }));
      st.textContent = 'body[class] ,body[class] h1,body[class] h2,body[class] h3,body[class] b,body[class] .btn,body[class] .price,body[class] .chip,body[class] .pc .nm,body[class] .brand b{font-family:"' + f[0] + '",system-ui,sans-serif!important}';
    }
  }

  window.JisrSections = { TYPES: TYPES, ORDER: ORDER, THEMES: THEMES, FONTS: FONTS, SHAPES: SHAPES, layout: layout, make: make, allowed: allowed, page: page, start: start, applyLook: applyLook };
})();
