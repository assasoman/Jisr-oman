/* قالب متاجر جسر عُمان: البيانات المشتركة بين المتجر ولوحة التحكم.
   في النسخة التجريبية تُحفظ التعديلات والطلبات في متصفح الجهاز فقط. */
const J = {};
J.KEY = 'jdemo:cfg'; J.OKEY = 'jdemo:orders';
J.get = k => { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } };
J.set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { alertBox('المساحة ممتلئة، جرّب صورة أصغر') } };
J.load = async () => {
  const base = await (await fetch('store.json', { cache: 'no-store' })).json();
  J.base = base; J.cfg = J.get(J.KEY) || structuredClone(base); return J.cfg;
};
J.save = () => J.set(J.KEY, J.cfg);
J.reset = () => { localStorage.removeItem(J.KEY); localStorage.removeItem(J.OKEY) };
J.orders = () => J.get(J.OKEY) || [];
J.saveOrders = o => J.set(J.OKEY, o);
J.money = v => (Math.round(v * 1000) / 1000).toFixed(3);
J.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
J.theme = c => { const r = document.documentElement.style; r.setProperty('--p', c.colors.primary); r.setProperty('--a', c.colors.accent); r.setProperty('--bg', c.colors.bg) };
/* رسومات المنتجات التجريبية (تُستبدل بصور المتجر الحقيقية) */
J.ART = {
  cake: '<rect x="18" y="52" width="84" height="40" rx="8" fill="#7A4B32"/><rect x="18" y="52" width="84" height="12" rx="6" fill="#F6E3D1"/><path d="M18 64q10 8 21 0t21 0 21 0 21 0" fill="none" stroke="#F6E3D1" stroke-width="5"/><rect x="56" y="30" width="8" height="22" rx="3" fill="#E9A23B"/><path d="M60 20c-6 6-2 10 0 10s6-4 0-10z" fill="#F28C28"/>',
  cake2: '<rect x="22" y="50" width="76" height="42" rx="8" fill="#FBE3E8"/><rect x="22" y="50" width="76" height="12" rx="6" fill="#fff"/><g fill="#E0475B"><circle cx="40" cy="47" r="7"/><circle cx="60" cy="44" r="7"/><circle cx="80" cy="47" r="7"/></g><path d="M22 74h76" stroke="#E0475B" stroke-width="4" opacity=".4"/>',
  box: '<rect x="20" y="40" width="80" height="50" rx="8" fill="#E9A23B"/><rect x="20" y="40" width="80" height="14" rx="6" fill="#C98417"/><g fill="#7A4B32"><circle cx="40" cy="72" r="9"/><circle cx="60" cy="72" r="9"/><circle cx="80" cy="72" r="9"/></g><path d="M60 40v14" stroke="#fff" stroke-width="5"/>',
  box2: '<rect x="20" y="40" width="80" height="50" rx="8" fill="#5E8C61"/><rect x="20" y="40" width="80" height="14" rx="6" fill="#476E4A"/><g><circle cx="40" cy="72" r="9" fill="#F6E3D1"/><circle cx="60" cy="72" r="9" fill="#B8D99A"/><circle cx="80" cy="72" r="9" fill="#C98F5E"/></g>',
  cup: '<path d="M38 60h44l-6 32H44z" fill="#E9A23B"/><path d="M44 60l2 32M60 60v32M76 60l-2 32" stroke="#C98417" stroke-width="3"/><path d="M34 60c-4-14 10-22 18-18 4-12 22-12 24 0 10-2 16 8 10 18z" fill="#F4C6D6"/><circle cx="62" cy="34" r="5" fill="#E0475B"/>',
  gift: '<rect x="30" y="50" width="60" height="42" rx="6" fill="#8FB8DE"/><rect x="26" y="42" width="68" height="14" rx="5" fill="#6A9BC9"/><path d="M60 42v50" stroke="#fff" stroke-width="7"/><path d="M60 42c-14-18-30-6-14 0M60 42c14-18 30-6 14 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'
};
J.img = (p, cls = '') => p.img && p.img.startsWith('data:') ? `<img class="${cls}" src="${p.img}" alt="">`
  : `<svg class="${cls}" viewBox="0 0 120 110" aria-hidden="true">${J.ART[p.img] || J.ART.gift}</svg>`;
J.logo = c => c.logo ? `<img src="${c.logo}" alt="">` : `<span>${J.esc((c.name || '؟').trim()[0])}</span>`;
function alertBox(t) { let e = document.getElementById('toast'); if (!e) { e = document.createElement('div'); e.id = 'toast'; document.body.appendChild(e) } e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), 2600) }
