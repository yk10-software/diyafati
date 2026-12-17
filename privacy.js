// صفحة الخصوصية: رقم واتس المحل. (منقول من privacy.html بسبب الـCSP)
// رقم الواتس من إعدادات المحل، وإذا ما في نت من الرقم الافتراضي
(async () => {
  const link = document.getElementById('privacyWa');
  const show = number => { link.href = `https://wa.me/${number}?text=${encodeURIComponent('سلام، بدي احذف معلوماتي من ضيافتي')}`; };
  show(CONFIG.whatsapp);
  try {
    const [s] = await API.get('settings?select=whatsapp');
    if (s && s.whatsapp) show(s.whatsapp);
  } catch (err) { console.warn(err); }
})();
