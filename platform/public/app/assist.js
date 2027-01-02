/* Jisr platform — store assistant. The store owner writes the questions and answers in the dashboard;
   no AI and no cost: it matches the customer's words to the saved questions. */
(function () {
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var N = function (s) { return String(s || '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[\u064B-\u0652]/g, '').toLowerCase(); };
  var built = false;

  // the store may have drawn from its saved catalog before this file loaded, so also read what it already has
  function onCatalog(D) {
    D = D || {}; var s = D.settings || {};
    if (built || (D.features || []).indexOf('assistant') < 0) return;
    var cfg; try { cfg = JSON.parse(s.assistant || '{}'); } catch (x) { cfg = {}; }
    var qa = (cfg.qa || []).filter(function (x) { return x && x.q && x.a; }).slice(0, 10);
    if (!qa.length) return;
    built = true;
    var img = /^\/f\/[a-z0-9]+$/.test(String(cfg.img || '')) ? cfg.img : '';
    build(String(cfg.name || 'المساعد').slice(0, 30), qa, String(s.whatsapp || '').replace(/\D/g, ''), img);
  }
  window.addEventListener('jisr:catalog', function (e) { onCatalog(e.detail); });
  if (window.JISR_D) onCatalog(window.JISR_D);

  function build(name, qa, wa, img) {
    var waLink = wa ? '<a href="https://wa.me/' + wa + '" target="_blank" rel="noopener">تواصل معنا على الواتساب</a>' : '';
    function answer(text) {
      var n = N(text), best = null, bs = 0;
      qa.forEach(function (x) {
        var score = 0;
        N(x.q).split(/\s+/).forEach(function (w) { if (w.length > 2 && n.indexOf(w) > -1) score += w.length; });
        if (N(x.q) === n) score += 100;
        if (score > bs) { bs = score; best = x; }
      });
      if (best && bs >= 3) return esc(best.a);
      return 'ما فهمت عليك زين 🙈 اختر من الأزرار تحت' + (waLink ? '، أو ' + waLink + '.' : '.');
    }
    var btn = document.createElement('button');
    btn.className = 'asst-btn'; btn.type = 'button'; btn.setAttribute('aria-label', name); if (img) { btn.classList.add('has-img'); btn.innerHTML = '<img src="' + esc(img) + '" alt="">'; } else btn.textContent = '💬';
    var panel = document.createElement('div'); panel.className = 'asst-p'; panel.hidden = true;
    panel.innerHTML = '<div class="asst-h"><span>' + (img ? '<img class="asst-av" src="' + esc(img) + '" alt="">' : '') + esc(name) + '</span><button type="button" aria-label="إغلاق">✕</button></div>' +
      '<div class="asst-m"></div><div class="asst-c">' + qa.map(function (x, i) { return '<button type="button" data-i="' + i + '">' + esc(x.q) + '</button>'; }).join('') +
      (wa ? '<button type="button" data-wa>💬 الواتساب</button>' : '') + '</div>' +
      '<form class="asst-f"><input type="search" placeholder="اكتب سؤالك" autocomplete="off"><button type="submit">إرسال</button></form>';
    document.body.appendChild(btn); document.body.appendChild(panel);
    var msgs = panel.querySelector('.asst-m');
    function add(html, me) { var d = document.createElement('div'); d.className = 'b' + (me ? ' u' : ''); d.innerHTML = html; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; }
    function ask(q, a) { add(esc(q), true); setTimeout(function () { add(a); }, 250); }
    btn.addEventListener('click', function () {
      panel.hidden = !panel.hidden;
      if (!panel.hidden && !msgs.childElementCount) add('هلا والله 🌷 أنا ' + esc(name) + '.\nاختر من الأزرار تحت أو اكتب سؤالك.');
    });
    panel.querySelector('.asst-h button').addEventListener('click', function () { panel.hidden = true; });
    panel.querySelector('.asst-c').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-wa')) return ask('أبي رقم الواتساب', waLink);
      var x = qa[+b.dataset.i]; ask(x.q, esc(x.a));
    });
    panel.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault(); var i = panel.querySelector('input'), v = i.value.trim(); if (!v) return; i.value = ''; ask(v, answer(v));
    });
  }
})();
