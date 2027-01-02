// Ready-made starting points by type of business.
// A preset sets the homepage sections, the wording, the colors and font, and starter categories.
// Section fields not given here take their defaults from public/app/sections.js.

const S = (t, v = {}, on = true) => ({ t, on, v });

export const PRESETS = {
  shop: {
    label: 'متجر منتجات', hint: 'ملابس، عطور، هدايا، إلكترونيات، أي منتجات تنشحن أو تنستلم',
    settings: { menuLabel: 'المنتجات', primary: '#1F4FA8', accent: '#F2B134', theme: 'marsa', shape: 'soft' },
    layout: [
      S('hero', { style: 'theme', title: 'كل اللي تحتاجه في مكان واحد', text: 'تسوّق بسهولة واطلب من جوالك، ونوصلك لين باب البيت.', btn: 'تسوّق الآن' }),
      S('offer', { title: 'عرض الأسبوع', text: 'خصومات على منتجات مختارة', btn: 'شوف العرض' }, false),
      S('cats', { title: 'تسوّق حسب القسم', style: 'cards' }),
      S('featured', { title: 'الأكثر طلبًا', mode: 'featured' }),
      S('featured', { title: 'وصل حديثًا', mode: 'new' }),
      S('products', { title: 'كل المنتجات' }),
      S('reviews', { title: 'آراء عملائنا' }),
      S('contact', { title: 'تواصل معنا' }),
    ],
    categories: [],
  },
  restaurant: {
    label: 'مطعم أو كافيه', hint: 'منيو بأقسام، أطباق ومشروبات، طلب توصيل',
    settings: { menuLabel: 'المنيو', primary: '#B3261E', accent: '#FFC845', theme: 'souq', shape: 'soft' },
    layout: [
      S('hero', { style: 'theme', title: 'أطيب الأطباق توصلك لين بابك', text: 'اختار من المنيو واطلب بضغطة.', btn: 'اطلب الآن' }),
      S('cats', { title: 'المنيو', style: 'circles' }),
      S('featured', { title: 'أطباقنا المميزة', mode: 'featured' }),
      S('offer', { title: 'وجبة اليوم', text: 'عرض خاص لفترة محدودة', btn: 'اطلبها' }, false),
      S('products', { title: 'المنيو كامل' }),
      S('about', { title: 'قصتنا', text: '' }),
      S('gallery', { title: 'من مطبخنا' }),
      S('contact', { title: 'زورونا', hours: 'يوميًا: 12 ظهرًا - 12 منتصف الليل' }),
    ],
    categories: ['مقبلات', 'أطباق رئيسية', 'حلويات', 'مشروبات'],
  },
  services: {
    label: 'خدمات وحجوزات', hint: 'صالون، عيادة، تصوير، تدريب، أي خدمة بموعد',
    settings: { menuLabel: 'الخدمات', primary: '#5A3E5D', accent: '#C9A27E', theme: 'anaqa', shape: 'sharp' },
    layout: [
      S('hero', { style: 'theme', title: 'احجز موعدك بسهولة', text: 'اختر الخدمة اللي تناسبك، ونتواصل معك لتأكيد الموعد.', btn: 'شوف الخدمات' }),
      S('products', { title: 'خدماتنا' }),
      S('about', { title: 'من نحن', text: '' }),
      S('reviews', { title: 'تجارب عملائنا' }),
      S('gallery', { title: 'من أعمالنا' }),
      S('faq', { title: 'أسئلة تتكرر', items: [{ q: 'كيف أحجز؟', a: 'اختر الخدمة وأرسل الطلب، ونتواصل معك على الواتساب لتحديد الموعد.' }, { q: 'أقدر ألغي أو أغيّر الموعد؟', a: 'نعم، تواصل معنا قبل الموعد بوقت كافي.' }] }),
      S('contact', { title: 'موقعنا وأوقاتنا', hours: 'السبت - الخميس: 9 صباحًا - 9 مساءً' }),
    ],
    categories: [],
  },
  custom: {
    label: 'طلبات مخصصة', hint: 'طباعة، كيك، تفصيل، هدايا بالاسم، أي طلب حسب رغبة الزبون',
    settings: { menuLabel: 'منتجاتنا', primary: '#0E6B5C', accent: '#FF8A3D', theme: 'souq', shape: 'soft' },
    layout: [
      S('hero', { style: 'theme', title: 'صمّم طلبك على ذوقك', text: 'أرسل لنا فكرتك أو صورتك، ونجهزها لك بأعلى جودة.', btn: 'ابدأ طلبك' }),
      S('custom', { title: 'اطلب تصميمك', text: 'ارفع صورك مع العدد والمقاس المطلوب' }),
      S('gallery', { title: 'من أعمالنا' }),
      S('featured', { title: 'الأكثر طلبًا', mode: 'featured' }),
      S('products', { title: 'منتجاتنا' }),
      S('reviews', { title: 'آراء عملائنا' }),
      S('faq', { title: 'قبل ما تطلب', items: [{ q: 'كم ياخذ تجهيز الطلب؟', a: 'حسب نوع الطلب، وغالبًا من يومين إلى خمسة أيام.' }, { q: 'أقدر أشوف التصميم قبل التنفيذ؟', a: 'نعم، نرسل لك صورة التصميم على الواتساب قبل ما نبدأ.' }] }),
      S('contact', { title: 'تواصل معنا' }),
    ],
    categories: [],
  },
  digital: {
    label: 'منتجات رقمية', hint: 'ملفات، قوالب، دورات، تحمّلها بعد تأكيد الطلب',
    settings: { menuLabel: 'الملفات', primary: '#2D2A8C', accent: '#38B2AC', theme: 'marsa', shape: 'soft' },
    layout: [
      S('hero', { style: 'theme', title: 'ملفات جاهزة تحمّلها مباشرة', text: 'اطلب الملف، وبعد تأكيد الطلب ينزل لك من صفحة تتبع الطلب.', btn: 'تصفح الملفات' }),
      S('featured', { title: 'الجديد', mode: 'new' }),
      S('cats', { title: 'التصنيفات', style: 'cards' }),
      S('products', { title: 'كل الملفات' }),
      S('faq', { title: 'كيف أستلم الملف؟', items: [{ q: 'متى يوصلني الملف؟', a: 'بعد ما نأكد طلبك، تفتح «طلباتي» وتكتب رقم الطلب ورقمك، وتنزل الملفات من هناك.' }, { q: 'أقدر أحمّل الملف أكثر من مرة؟', a: 'نعم، الرابط يبقى في صفحة طلبك.' }] }),
      S('contact', { title: 'تحتاج مساعدة؟' }),
    ],
    categories: [],
  },
};

export function presetLayout(kind) {
  const p = PRESETS[kind] || PRESETS.shop;
  return p.layout.map((x, i) => ({ id: 'p' + i + Math.random().toString(36).slice(2, 7), t: x.t, on: x.on, v: JSON.parse(JSON.stringify(x.v)) }));
}
export function presetList() {
  return Object.entries(PRESETS).map(([k, p]) => ({ key: k, label: p.label, hint: p.hint, primary: p.settings.primary, accent: p.settings.accent }));
}
