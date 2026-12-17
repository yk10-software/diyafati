/* ضيافتي — بيخلّي التطبيق يفتح بسرعة وحتى لو النت ضعيف.
   كل ما تعدّل ملفات وترفعها، كبّر رقم النسخة هون، وكمان رقم ?v= بـ index.html و admin.html وبالقائمة تحت. */
const CACHE = 'diyafati-v44';
const SHELL = [
  './', 'index.html', 'admin.html', 'styles.css?v=42', 'data.js?v=42', 'app.js?v=42', 'admin.js?v=42',
  'reset.html', 'privacy.html', 'config.js?v=42', 'api.js?v=42', 'supa.js?v=42', 'reset.js?v=42',
  'admin-home.js?v=42', 'admin-orders.js?v=42', 'admin-coupons.js?v=42', 'admin-products.js?v=42', 'admin-categories.js?v=42', 'admin-hero.js?v=42', 'admin-stories.js?v=42', 'admin-reviews.js?v=42', 'admin-broadcast.js?v=42', 'admin-help.js?v=42', 'admin-settings.js?v=42', 'admin-push.js?v=42', 'splash.js?v=42', 'admin-nav.js?v=42', 'privacy.js?v=42', 'reset-hash.js?v=42',
  'manifest.webmanifest', 'admin.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-64.png',
  'img/logo-mark.png', 'img/logo-splash.png', 'img/logo-word.png', 'img/logo-full.png',
  'img/harisa-boy.jpg', 'img/harisa-girl.jpg', 'img/choco-mix.jpg', 'img/choco-lotus.jpg',
  'img/mlabbas-1.jpg', 'img/mlabbas-2.jpg',
  'fonts/reem-kufi-arabic-500-normal.woff2', 'fonts/reem-kufi-arabic-600-normal.woff2',
  'fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2', 'fonts/ibm-plex-sans-arabic-arabic-500-normal.woff2',
  'fonts/ibm-plex-sans-arabic-arabic-600-normal.woff2', 'fonts/ibm-plex-sans-arabic-latin-400-normal.woff2',
  'fonts/ibm-plex-sans-arabic-latin-500-normal.woff2', 'fonts/ibm-plex-sans-arabic-latin-600-normal.woff2',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;

  // الصفحات: من النت أول شي (لحتى تبيّن التحديثات)، وإذا ما في نت من الذاكرة
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })
        .catch(() => caches.match(req).then(r => r || caches.match('index.html')))
    );
    return;
  }

  // الصور والملفات: من الذاكرة أول شي، وبنفس الوقت بتتحدّث من النت
  e.respondWith(
    caches.match(req).then(cached => {
      const network = fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});

/* ---------- الإشعارات ---------- */
// بيوصل من notify-order: { title, body, url, tag }. لازم نعرض إشعار بكل مرة،
// وإلا المتصفح بيعتبرنا مخالفين وبيوقف الإشعارات.
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (err) { /* رسالة مو JSON */ }
  e.waitUntil(self.registration.showNotification(d.title || 'ضيافتي', {
    body: d.body || '',
    icon: 'icons/icon-192.png',
    badge: 'icons/favicon-64.png',
    tag: d.tag,
    lang: 'ar',
    dir: 'rtl',
    vibrate: [200, 100, 200],
    data: { url: d.url || 'admin.html' },
  }));
});

// لما تكبس عالإشعار: إذا اللوحة مفتوحة منروح عليها، وإلا منفتحها
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data.url, self.registration.scope).href;
  e.waitUntil((async () => {
    const list = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    // نافذة مفتوحة لنفس الصفحة: اللوحة لإشعارات المحل، والموقع لإشعارات الزبون
    const path = new URL(url).pathname;
    const open = list.find(c => new URL(c.url).pathname === path);
    if (open) {
      await open.focus();
      if (open.url !== url) await open.navigate(url);
      return;
    }
    await clients.openWindow(url);
  })());
});
