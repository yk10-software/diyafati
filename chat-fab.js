/* زر الشات: روبوت ضيافتي بيمشي أسفل الشاشة، وعيونه بتلحق الإصبع، وبتحكي كل شوي */
(() => {
  const fab = document.querySelector('.chat-fab');
  const tip = document.querySelector('.chat-tip');
  if (!fab || !tip) return;
  const pupils = fab.querySelector('.bot-pupils');
  const head = fab.querySelector('.bot-head');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TEXTS = [
    'اسأل المساعد الذكي عالواتس ✨',
    'محتار شو تختار؟ اسألني 💛',
    'بدك سعر أو صورة صنف؟ ابعتلي',
    'عندك مناسبة؟ خليني ساعدك 🎉',
  ];
  let i = 0, x = 0, busyUntil = 0, hideTimer, scrollTimer, walkTimer;

  const look = (dx, dy) => {
    const len = Math.hypot(dx, dy) || 1;
    pupils.style.translate = `${(dx / len) * 3}px ${(dy / len) * 3}px`;
    head.style.rotate = `${(dx / len) * 7}deg`;
  };
  const follow = e => {
    const r = fab.getBoundingClientRect();
    look(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
  };
  window.addEventListener('pointermove', follow, { passive: true });
  window.addEventListener('pointerdown', follow, { passive: true });

  // المشي: يمين وشمال بأسفل الشاشة بس، جوا عرض التطبيق
  function stop() {
    const now = fab.getBoundingClientRect().left;
    const base = parseFloat(getComputedStyle(fab).left);
    x = now - base;
    fab.style.setProperty('--walk', '0s');
    fab.style.translate = `${x}px 0`;
    fab.classList.remove('is-walking');
  }
  function walk() {
    if (calm || document.hidden || Date.now() < busyUntil) return;
    const max = Math.max(0, Math.min(window.innerWidth, 520) - fab.offsetWidth - 28);
    const next = Math.round(Math.random() * max);
    if (Math.abs(next - x) < 60) return;
    const secs = Math.max(1.2, Math.abs(next - x) / 70);
    look(next - x, 0);
    fab.style.setProperty('--walk', secs + 's');
    fab.style.translate = `${next}px 0`;
    fab.classList.add('is-walking');
    x = next;
    clearTimeout(walkTimer);
    walkTimer = setTimeout(() => fab.classList.remove('is-walking'), secs * 1000);
  }
  setInterval(walk, 5000);

  // لما الإصبع أو الماوس يقرب، بتوقف حتى تنكبس بسهولة
  const hold = () => { busyUntil = Date.now() + 4000; stop(); };
  fab.addEventListener('pointerenter', hold);
  fab.addEventListener('pointerdown', hold);

  function showTip() {
    if (document.hidden || fab.classList.contains('is-scrolling')) return;
    busyUntil = Date.now() + 4500;
    stop();
    tip.textContent = TEXTS[i++ % TEXTS.length];
    const r = fab.getBoundingClientRect();
    const left = r.left + r.width / 2 - tip.offsetWidth / 2;
    tip.style.left = Math.max(8, Math.min(left, window.innerWidth - tip.offsetWidth - 8)) + 'px';
    tip.classList.add('show');
    fab.classList.add('is-calling');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      tip.classList.remove('show');
      fab.classList.remove('is-calling');
    }, 4500);
  }
  setTimeout(showTip, 3000);
  setInterval(showTip, 20000);

  window.addEventListener('scroll', () => {
    fab.classList.add('is-scrolling');
    tip.classList.remove('show');
    look(0, 1);
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => fab.classList.remove('is-scrolling'), 400);
  }, { passive: true });
})();
