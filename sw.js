/* SoukDZ — Service Worker: إشعارات الهاتف (Web Push). لا يخزّن صفحات ولا بيانات. */
var BUILD = '2026.12.13-p4';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
/* مستمع fetch فارغ (لا يخزّن ولا يغيّر أي طلب): شرط من شروط تثبيت التطبيق كـ WebAPK الحقيقي */
self.addEventListener('fetch', function () {});
self.addEventListener('message', function (e) { try { if (e.data && e.data.type === 'getBuild' && e.source) e.source.postMessage({ type: 'build', build: BUILD }); } catch (x) {} });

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
