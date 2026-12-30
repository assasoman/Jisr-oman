/* Jisr platform — client API. Every call goes to /api on the same site. */
(function () {
  var cfg = window.JISR || {}, store = cfg.store || '';
  var TK = 'jisr:' + store + ':token';
  function token() { try { return localStorage.getItem(TK) || ''; } catch (e) { return ''; } }
  function setToken(t) { try { t ? localStorage.setItem(TK, t) : localStorage.removeItem(TK); } catch (e) { } }
  function call(a, p) {
    var body = {}; p = p || {};
    for (var k in p) body[k] = p[k];
    body.a = a; body.store = store; body.token = token();
    return fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); }, function () { throw new Error('تعذّر الاتصال، تحقق من الإنترنت وحاول مجددًا'); })
      .then(function (j) {
        if (!j || !j.ok) { var e = new Error((j && j.error) || 'حدث خطأ'); e.auth = !!(j && j.auth); if (e.auth) setToken(''); throw e; }
        if (a === 'passChange' && j.data && j.data.token) setToken(j.data.token);
        return j.data;
      });
  }
  window.Jisr = { call: call, token: token, setToken: setToken, store: store, preview: false };
})();
