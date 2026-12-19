/* SoukDZ — Service Worker v278: إشعارات الهاتف + فتح سريع وآمن للصفحة.
   الصفحة: الشبكة أولاً (مع إعادة تحقق دائمة) وإن تأخرت أكثر من 4 ثوانٍ تُعرض آخر نسخة محفوظة؛ لا نخزّن أي بيانات أو طلبات للخادم. */
var BUILD = '2026.12.19-278';
var CACHE = 'sd-shell';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    try { var ks = await caches.keys(); await Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); } catch (x) {}
    await self.clients.claim();
  })());
});
function shellKey(u) { return new Request(u.origin + u.pathname.replace(/index\.html$/, '')); }
self.addEventListener('fetch', function (e) {
  var r = e.request;
  /* صور التطبيق الكبيرة: اسمها يحوي بصمة محتواها فلا تتغير أبداً، فنخدمها من الذاكرة فوراً */
  if (r.method === 'GET' && /\/a-[0-9a-f]{10}\.webp$/.test(r.url) && r.url.indexOf(self.location.origin) === 0) {
    e.respondWith((async function () {
      try { var c = await caches.open(CACHE); var hit = await c.match(r.url); if (hit) return hit; var res = await fetch(r); if (res && res.status === 200) { try { await c.put(r.url, res.clone()); } catch (x) {} } return res; }
      catch (x) { return fetch(r); }
    })());
    return;
  }
  if (r.mode !== 'navigate' || r.method !== 'GET') return;
  var u; try { u = new URL(r.url); } catch (x) { return; }
  if (u.origin !== self.location.origin) return;
  e.respondWith((async function () {
    var key = shellKey(u), c = null, cached = null;
    try { c = await caches.open(CACHE); cached = await c.match(key); } catch (x) {}
    var p = fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }).then(async function (res) {
      if (res && res.status === 200 && c) { try { await c.put(key, res.clone()); } catch (x) {} }
      return res;
    });
    e.waitUntil(p.catch(function () {}));
    if (!cached) return p;
    var first = await Promise.race([p.catch(function () { return null; }), new Promise(function (ok) { setTimeout(function () { ok(null); }, 4000); })]);
    return (first && first.ok) ? first : cached;
  })());
});
self.addEventListener('message', function (e) {
  try { if (e.data && e.data.type === 'getBuild' && e.source) e.source.postMessage({ type: 'build', build: BUILD }); } catch (x) {}
  /* الصفحة المفتوحة تطلب حفظ نسخة الفتح السريع (من ذاكرة المتصفح دون تنزيل جديد) */
  try {
    if (e.data && e.data.type === 'cacheShell' && typeof e.data.url === 'string') {
      var u = new URL(e.data.url); if (u.origin !== self.location.origin) return;
      e.waitUntil((async function () { try { var res = await fetch(u.href, { cache: 'force-cache', credentials: 'same-origin' }); if (res && res.status === 200) { var c = await caches.open(CACHE); await c.put(shellKey(u), res); } } catch (x) {} })());
    }
  } catch (x) {}
});

var EMO = { message: '\ud83d\udcac', like: '\u2764\ufe0f', follow: '\ud83d\udc65', general: '\ud83d\udce2', admin: '\ud83d\udd14' };
function withEmoji(t, go) {
  t = String(t || '').trim() || 'SoukDZ';
  if (/^[\u2190-\u2BFF\ud83c-\ud83e]/.test(t)) return t;
  return (EMO[go] || EMO.admin) + ' ' + t;
}
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { try { d = { title: 'SoukDZ', body: e.data.text() }; } catch (y) { d = {}; } }
  e.waitUntil((async function () {
    var go = d.go || null;
    var title = withEmoji(d.title, go);
    var body = String(d.body || '').slice(0, 300);
    var isIos = false; try { isIos = /iphone|ipad|ipod/i.test(self.navigator.userAgent || ''); } catch (x) {}
    var tag = d.tag || '';
    if (!tag) { tag = 'sd-' + String(go || 'n') + '-' + String(d.ref || ''); if (!d.ref) { try { var hs = 0, src = title + '|' + body; for (var i = 0; i < src.length; i++) hs = ((hs << 5) - hs + src.charCodeAt(i)) | 0; tag = 'sd-' + (hs >>> 0).toString(36); } catch (x) {} } }
    /* التطبيق مفتوح أمام المستخدم: شريط داخل التطبيق بدل إشعار النظام (آيفون يشترط عرض إشعار دائماً) */
    var vis = null;
    try { var all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); for (var k = 0; k < all.length; k++) { if (all[k].visibilityState === 'visible' && all[k].focused) { vis = all[k]; break; } } } catch (x) {}
    if (vis && !isIos) { try { vis.postMessage({ type: 'push', go: go, ref: d.ref || null, title: title, body: body, nid: d.nid || null }); } catch (x) {} return; }
    var opt = { body: body, tag: tag, icon: (typeof d.icon === 'string' && /^https:\/\//.test(d.icon)) ? d.icon.slice(0, 600) : 'soukdz-192.png', badge: 'badge-96.png', data: { go: go, ref: d.ref || null, link: d.link || null }, dir: 'auto', lang: 'ar', silent: false, vibrate: [250, 100, 250], timestamp: Date.now(), renotify: true };
    try { if (typeof d.image === 'string' && /^https:\/\//.test(d.image)) opt.image = d.image.slice(0, 600); } catch (x) {}
    if (isIos) { delete opt.vibrate; delete opt.renotify; delete opt.image; }
    try { await self.registration.showNotification(title.slice(0, 120), opt); }
    catch (err) { try { await self.registration.showNotification(title.slice(0, 120), { body: body, icon: opt.icon, tag: tag, data: opt.data, lang: 'ar', dir: 'auto' }); } catch (e2) {} }
    try { var cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); cs.forEach(function (c) { try { c.postMessage({ type: 'push', go: go, ref: d.ref || null }); } catch (x) {} }); } catch (x) {}
  })());
});

self.addEventListener('pushsubscriptionchange', function (e) {
  e.waitUntil((async function () {
    try {
      var old = e.oldSubscription, key = old && old.options && old.options.applicationServerKey, ns = e.newSubscription || null;
      if (!ns && key) { try { ns = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }); } catch (x) {} }
      var cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); cs.forEach(function (c) { try { c.postMessage({ type: 'subchange' }); } catch (x) {} });
    } catch (x) {}
  })());
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var dt = e.notification.data || {}, go = dt.go || null, ref = dt.ref || null;
  var hash = go ? '#go=' + encodeURIComponent(go + (ref ? ':' + ref : '')) : '';
  e.waitUntil((async function () {
    var cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (var i = 0; i < cs.length; i++) {
      if ('focus' in cs[i]) { try { await cs[i].focus(); cs[i].postMessage({ type: 'go', go: go, ref: ref }); return; } catch (x) {} }
    }
    if (self.clients.openWindow) await self.clients.openWindow(self.registration.scope + hash);
  })());
});
