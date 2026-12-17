// الشريط تحت باللوحة: كل زر بيفتح شاشته. (منقول من admin.html بسبب الـCSP)
// الشريط تحت: كل زر بيفتح شاشته
document.querySelector('.a-nav').addEventListener('click', e => {
  const b = e.target.closest('[data-go]');
  if (b) location.hash = b.dataset.go;
});
