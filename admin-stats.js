/* =========================================================
   ضيافتي — لوحة التحكم: الإحصائيات (ملف 30)
   الزيارات، وأكتر الأصناف اللي انفتحت وانضافت للسلة بآخر 30 يوم.
   ========================================================= */
(() => {
  'use strict';

  const { $ } = A;
  const num = n => Number(n).toLocaleString('en-US');

  function bars(list) {
    if (!list.length) return '<p class="caption">لسا ما في أرقام.</p>';
    const max = list[0].n;
    return list.map(i => `
      <div class="row">
        <span>${escapeHTML(i.name)}</span><span class="q">${num(i.n)}</span>
        <div class="track"><i style="width:${Math.max(4, Math.round(i.n / max * 100))}%"></i></div>
      </div>`).join('');
  }

  async function render(view) {
    view.innerHTML = '<div class="p-pad"><p class="caption">لحظة...</p></div>';
    const { data, error } = await sb.rpc('get_stats');
    if (location.hash !== '#stats') return;   // طلع من الشاشة قبل ما يوصل الرد
    if (error) {
      view.innerHTML = '<div class="p-pad"><p class="caption">ما قدرنا نجيب الإحصائيات. تأكد من النت وجرّب كمان مرة.</p></div>';
      return;
    }
    view.innerHTML = `
      <div class="p-pad">
        <div class="stats">
          <div class="stat hero"><div class="v">${num(data.today)}</div><div class="l">زوار اليوم</div></div>
          <div class="stat"><div class="v">${num(data.week)}</div><div class="l">آخر 7 أيام</div></div>
          <div class="stat"><div class="v">${num(data.month)}</div><div class="l">آخر 30 يوم</div></div>
        </div>
        <p class="caption">كل موبايل بينعد مرة وحدة باليوم.</p>
        <div class="stats">
          <div class="stat"><div class="v">${num(data.installs || 0)}</div><div class="l">ثبّتوا التطبيق</div></div>
          <div class="stat"><div class="v">${num(data.subscribers || 0)}</div><div class="l">مفعّلين الإشعارات</div></div>
          <div class="stat"><div class="v">${num(data.promo || 0)}</div><div class="l">منهم مشتركين بالعروض</div></div>
        </div>
        <div class="sec"><h2>أكتر الأصناف مشاهدة (30 يوم)</h2></div>
        <div class="a-card bars">${bars(data.views)}</div>
        <div class="sec"><h2>أكتر الأصناف انضافت للسلة</h2></div>
        <div class="a-card bars">${bars(data.carts)}</div>
      </div>`;
  }

  A.views.stats = {
    title: 'الإحصائيات',
    parent: 'home',
    sub: () => 'زوار الموقع والأصناف',
    render,
  };
})();
