// الصفحة الافتتاحية: بتطلع مرة بكل زيارة. منقولة من index.html لحتى الـCSP يمنع أي سكربت inline.
(function () {
  var s = document.getElementById('splash');
  var q = new URLSearchParams(location.search);
  var seen = false;
  try { seen = !!sessionStorage.getItem('diyafati_splash'); } catch (e) {}
  if (!q.has('splash') && (seen || q.has('order'))) { s.remove(); return; }
  try { sessionStorage.setItem('diyafati_splash', '1'); } catch (e) {}
  s.hidden = false;
  document.documentElement.classList.add('splash-on');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var closed = false;
  function close() {
    if (closed) return;
    closed = true;
    s.classList.add('sp-out');
    document.documentElement.classList.remove('splash-on');
    setTimeout(function () { s.remove(); }, 700);
  }
  setTimeout(close, reduce ? 1300 : 3900);
  s.addEventListener('click', close);
})();
