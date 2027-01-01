/* =========================================================
   ضيافتي — إعدادات وأدوات مشتركة
   الأقسام والأصناف والقصص والإعدادات صارت كلها بـ Supabase،
   وبتتعدّل من لوحة التحكم. هون بس الأشياء الثابتة والأدوات اللي
   بتستعملها واجهة الزبون واللوحة سوا.
   ========================================================= */

const CONFIG = {
  shopName: 'ضيافتي',
  currency: 'ل.س',
  // رقم احتياطي إذا ما قدرنا نجيب الإعدادات من Supabase. الرقم الحقيقي بيتعدّل من اللوحة.
  whatsapp: '963953334642',
};

/* أدوات مشتركة */
function formatPrice(n) {
  return Math.round(n).toLocaleString('en-US') + ' ' + CONFIG.currency;
}

// الكمية بالحكي: ربع كيلو، نص كيلو، تلات أرباع كيلو، 1 كيلو، كيلو وربع، 2 كيلو ونص...
function formatQty(q, unit) {
  if (unit !== 'كيلو') return q + ' ' + unit;
  const grams = Math.round(Number(q) * 1000);
  // الوقية = 200 غرام (القهوة)، وأي كمية مو من مضاعفات الربع بتنكتب بالغرام
  if (grams % 250) {
    if (grams === 200) return 'وقية (200 غرام)';
    const kilos = Math.floor(grams / 1000);
    const rest = (grams % 1000) + ' غرام';
    if (!kilos) return rest;
    return (kilos === 1 ? 'كيلو' : kilos + ' كيلو') + ' و' + rest;
  }
  const quarters = grams / 250;
  const whole = Math.floor(quarters / 4);
  const part = ['', 'ربع', 'نص', 'تلات أرباع'][quarters % 4];
  if (!whole) return part + ' كيلو';
  if (!part) return whole + ' كيلو';
  return (whole === 1 ? 'كيلو' : whole + ' كيلو') + ' و' + part;
}

// الخطوة بالكيلو: ربع إذا أقل كمية ربع، وإلا نص (نفس الحساب بـ place_order)
function qtyStep(unit, minKilo) {
  if (unit !== 'كيلو') return 1;
  return Number(minKilo) < 0.5 ? 0.25 : 0.5;
}

// الصور اللي بالتخزين إلها نسخة WebP أخف بنفس الاسم (وللأصناف كمان نسخة 480px آخرها -sm).
// الأصلية بتضل متل ما هي (بوت الواتس بيبعتها)، وإذا النسخة مو موجودة الـ <img> بيرجع للي بعدها.
function webImage(url, suffix = '') {
  return /\/storage\/v1\/object\/public\/images\//.test(url || '')
    ? url.replace(/\.(jpe?g|png|webp)(\?.*)?$/i, `${suffix}.webp$2`) : url;
}
// <img> بالنسخة الكبيرة الخفيفة
function fullImg(url, attrs = '') {
  const web = webImage(url);
  const back = web !== url ? ` data-full="${escapeHTML(url)}"` : '';
  return `<img src="${escapeHTML(web)}"${back} ${attrs}>`;
}
// <img> بالنسخة الصغيرة (لصور الأصناف). الأصناف الجديدة من اللوحة إلها -sm.jpg بس
function smallImg(url, attrs = '') {
  if (!/\/storage\/v1\/object\/public\/images\/products\//.test(url || '')) return fullImg(url, attrs);
  const small = webImage(url, '-sm');
  const mid = url.replace(/(\.[a-z0-9]+)(\?.*)?$/i, '-sm$1$2');
  return `<img src="${escapeHTML(small)}" data-mid="${escapeHTML(mid)}" data-full="${escapeHTML(url)}" ${attrs}>`;
}

function escapeHTML(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function normalizeAr(s) {
  return String(s || '')
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .trim();
}

// سعر الصنف بعد الخصم إذا في خصم شغّال (نفس الحساب اللي بـ place_order)
function effectivePrice(p) {
  const saleOn = p.sale_price != null && (!p.sale_until || new Date(p.sale_until) > new Date());
  return saleOn ? p.sale_price : p.price;
}

// النسخة الخفيفة ما انحمّلت: منجرّب -sm.jpg إذا في، وبعدها الأصلية. كل وحدة مرة بس.
// بدل onerror جوا الـHTML، لأن الـCSP ما بيسمح بسكربت inline.
document.addEventListener('error', e => {
  const img = e.target;
  if (!img || img.tagName !== 'IMG' || !img.dataset || !img.dataset.full) return;
  const key = img.dataset.mid ? 'mid' : 'full';
  const next = img.dataset[key];
  delete img.dataset[key];
  img.src = next;
}, true);
