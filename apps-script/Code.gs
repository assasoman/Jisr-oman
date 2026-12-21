/* متجر أساس/جسر — خلفية Google Apps Script
   الملفات في المشروع: core.gs (نسخة من app/core.js)، mail.gs، Code.gs (هذا الملف).
   البيانات في Google Sheet، كل جدول تبويب باسمه، والصف الأول أسماء الأعمدة.
   الإعداد في Script Properties (الإعدادات > خصائص البرنامج النصي):
     SHEET_ID        معرّف الشيت
     PASS_HASH       يتحدد بتشغيل setupPassword() مرة وحدة (غيّري كلمة المرور داخل الدالة)
     IMAGES_FOLDER   معرّف مجلد Drive لصور المنتجات (اختياري)
*/

var STORE_SECRET_ = 'jisr-store-v1';

// ---------- قاعدة البيانات (الشيت) ----------
function ss_() {
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!id) throw new Error('SHEET_ID غير مضبوط في الخصائص');
  return SpreadsheetApp.openById(id);
}
function cellOut_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Muscat', 'yyyy-MM-dd HH:mm');
  return v == null ? '' : v;
}
function makeDb_() {
  return {
    all: function (t) {
      var sh = ss_().getSheetByName(t);
      if (!sh) return [];
      var vals = sh.getDataRange().getValues();
      if (vals.length < 2) return [];
      var head = vals[0];
      return vals.slice(1).filter(function (r) { return r.join('') !== ''; }).map(function (r) {
        var o = {};
        head.forEach(function (h, i) { if (h) o[h] = cellOut_(r[i]); });
        return o;
      });
    },
    save: function (t, rows) {
      var ss = ss_();
      var cols = JisrCore.TABLES[t] || (rows[0] ? Object.keys(rows[0]) : []);
      var sh = ss.getSheetByName(t) || ss.insertSheet(t);
      sh.clearContents();
      var data = [cols].concat(rows.map(function (r) {
        return cols.map(function (c) { return r[c] == null ? '' : String(r[c]); });
      }));
      if (cols.length) sh.getRange(1, 1, data.length, cols.length).setNumberFormat('@').setValues(data);
    }
  };
}

// ---------- كلمة المرور والجلسة ----------
function sha_(text) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}
function tokenFor_() {
  var h = PropertiesService.getScriptProperties().getProperty('PASS_HASH') || '';
  return sha_(h + '|' + STORE_SECRET_);
}
// شغّلي هذه الدالة مرة وحدة من المحرر، وغيّري كلمة المرور هنا قبل التشغيل
function setupPassword() {
  var NEW_PASSWORD = 'اكتبي_كلمة_المرور_هنا';
  if (NEW_PASSWORD.length < 6) throw new Error('كلمة المرور لازم تكون 6 أحرف على الأقل');
  PropertiesService.getScriptProperties().setProperty('PASS_HASH', sha_(NEW_PASSWORD));
}
// شغّلي مرة وحدة: يجهّز الجداول والإعدادات الافتراضية
function setupTables() {
  JisrCore.seedIfEmpty(makeDb_());
  Object.keys(JisrCore.TABLES).forEach(function (t) {
    var ss = ss_();
    if (!ss.getSheetByName(t)) ss.insertSheet(t).getRange(1, 1, 1, JisrCore.TABLES[t].length).setValues([JisrCore.TABLES[t]]);
  });
}

// ---------- صور المنتجات ----------
function saveImage_(p) {
  var m = String(p.data || '').match(/^data:(image\/[a-z+]+);base64,(.*)$/);
  if (!m) throw new Error('صيغة الصورة غير مدعومة');
  var folder = PropertiesService.getScriptProperties().getProperty('IMAGES_FOLDER');
  if (!folder) return String(p.data);          // بدون مجلد: الصورة تنحفظ داخل الشيت كما هي (للصور الصغيرة)
  var blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], String(p.name || 'image'));
  var file = DriveApp.getFolderById(folder).createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://lh3.googleusercontent.com/d/' + file.getId();
}

// ---------- البيئة اللي يحتاجها المحرك ----------
function makeEnv_() {
  return {
    now: function () { return Utilities.formatDate(new Date(), 'Asia/Muscat', 'yyyy-MM-dd HH:mm'); },
    today: function () { return Utilities.formatDate(new Date(), 'Asia/Muscat', 'yyyy-MM-dd'); },
    dayOffset: function (n) { return Utilities.formatDate(new Date(Date.now() + n * 864e5), 'Asia/Muscat', 'yyyy-MM-dd'); },
    sendMail: jisrSendMail,
    // إشعار بكل طلب جديد على إيميل المتجر
    notify: function (s, o) {
      if (!s.email) return;
      MailApp.sendEmail(s.email, 'طلب جديد #' + o.no, 'الاسم: ' + o.name + '\nالهاتف: ' + o.phone + '\nالمنطقة: ' + o.region + '\nالإجمالي: ' + o.total);
    }
  };
}

// ---------- الطلبات والرد ----------
function ok_(data) { return { ok: true, data: data }; }
function handle_(p) {
  try {
    var a = p.a, db = makeDb_(), env = makeEnv_();
    if (a === 'login') {
      var stored = PropertiesService.getScriptProperties().getProperty('PASS_HASH') || '';
      if (sha_(String(p.pass || '')) !== stored) throw new Error('كلمة المرور غير صحيحة');
      return ok_({ token: tokenFor_() });
    }
    if (a === 'passChange') {
      if (p.token !== tokenFor_()) return { ok: false, auth: true, error: 'سجّل الدخول' };
      if (String(p.pass || '').length < 6) throw new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
      PropertiesService.getScriptProperties().setProperty('PASS_HASH', sha_(String(p.pass)));
      return ok_(true);
    }
    if (a === 'upload') {
      if (p.token !== tokenFor_()) return { ok: false, auth: true, error: 'سجّل الدخول' };
      return ok_(saveImage_(p));
    }
    if (JisrCore.PUB[a]) return ok_(JisrCore.PUB[a](db, p, env));
    if (JisrCore.ADM[a]) {
      if (p.token !== tokenFor_()) return { ok: false, auth: true, error: 'سجّل الدخول' };
      return ok_(JisrCore.ADM[a](db, p, env));
    }
    return { ok: false, error: 'طلب غير معروف' };
  } catch (err) {
    return { ok: false, error: err.message || 'حدث خطأ' };
  }
}

// الطلبات الكبيرة (POST) تُحفظ نتيجتها مؤقتًا، والمتجر يقراها بـ a=result
function cacheKey_(rid) { return 'res_' + rid; }

function doGet(e) {
  var p = {};
  Object.keys(e.parameter || {}).forEach(function (k) {
    var v = e.parameter[k];
    p[k] = (v && (v.charAt(0) === '{' || v.charAt(0) === '[')) ? safeJson_(v) : v;
  });
  var out;
  if (p.a === 'result') {
    var cached = CacheService.getScriptCache().get(cacheKey_(p.rid));
    out = cached ? JSON.parse(cached) : { pending: true };
  } else {
    out = handle_(p);
  }
  return jsonp_(out, p.callback);
}

function doPost(e) {
  var body = JSON.parse(e.postData.contents || '{}');
  var out = handle_(body);
  if (body.rid) CacheService.getScriptCache().put(cacheKey_(body.rid), JSON.stringify(out), 600);
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function jsonp_(obj, cb) {
  var text = JSON.stringify(obj);
  if (cb) return ContentService.createTextOutput(cb + '(' + text + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON);
}
function safeJson_(s) { try { return JSON.parse(s); } catch (e) { return s; } }
