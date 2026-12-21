/* إرسال طلبات طباعة UV بالإيميل (الصفحة المرتبة + التصاميم الأصلية).
   الصقي هذا الملف في مشروع Apps Script اللي يشغّل المتجر.
   وفي كائن البيئة (env) اللي يمرره المتجر للمحرك، أضيفي:
     sendMail: jisrSendMail,
   الإيميل يروح لإيميل صاحب المتجر المحفوظ في الإعدادات. */

// attachments: [{ name, mime, data }] حيث data نص base64
function jisrSendMail(to, subject, body, attachments) {
  var files = (attachments || []).map(function (f) {
    return Utilities.newBlob(Utilities.base64Decode(f.data), f.mime, f.name);
  });
  MailApp.sendEmail({ to: to, subject: subject, body: body, attachments: files });
}
