/* SoukDZ — Service Worker: إشعارات الهاتف (Web Push). لا يخزّن صفحات ولا بيانات. */
var BUILD = '2026.12.11-p1';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('message', function (e) { try { if (e.data && e.data.type === 'getBuild' && e.source) e.source.postMessage({ type: 'build', build: BUILD }); } catch (x) {} });

self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { try { d = { title: 'SoukDZ', body: e.data.text() }; } catch (y) { d = {}; } }
  e.waitUntil((async function () {
    var title = String(d.title || '').trim() || 'SoukDZ';
    var body = String(d.body || '').slice(0, 300);
    var isIos = false; try { isIos = /iphone|ipad|ipod/i.test(self.navigator.userAgent || ''); } catch (x) {}
    var tag = d.tag || '';
    if (!tag) { try { var hs = 0, src = title + '|' + body + '|' + String(d.go || ''); for (var i = 0; i < src.length; i++) hs = ((hs << 5) - hs + src.charCodeAt(i)) | 0; tag = 'sd-' + (hs >>> 0).toString(36); } catch (x) {} }
    /* التطبيق مفتوح أمام المستخدم: شريط داخل التطبيق بدل إشعار النظام (آيفون يشترط عرض إشعار دائماً) */
    var vis = null;
    try { var all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); for (var k = 0; k < all.length; k++) { if (all[k].visibilityState === 'visible' && all[k].focused) { vis = all[k]; break; } } } catch (x) {}
    if (vis && !isIos) { try { vis.postMessage({ type: 'push', go: d.go || null, title: title, body: body }); } catch (x) {} return; }
    var opt = { body: body, tag: tag, icon: 'soukdz-192.png', badge: 'badge-96.png', data: { go: d.go || null, ref: d.ref || null }, dir: 'auto', lang: 'ar', silent: false, vibrate: [300, 120, 300, 120, 300], timestamp: Date.now(), renotify: true };
    if (isIos) { delete opt.vibrate; delete opt.renotify; }
    try { await self.registration.showNotification(title.slice(0, 120), opt); }
    catch (err) { try { await self.registration.showNotification(title.slice(0, 120), { body: body, icon: opt.icon, tag: tag, data: opt.data, lang: 'ar', dir: 'auto' }); } catch (e2) {} }
    try { var cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); cs.forEach(function (c) { try { c.postMessage({ type: 'push', go: d.go || null }); } catch (x) {} }); } catch (x) {}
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
  var go = (e.notification.data && e.notification.data.go) || null;
  e.waitUntil((async function () {
    var cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (var i = 0; i < cs.length; i++) {
      if ('focus' in cs[i]) { try { await cs[i].focus(); cs[i].postMessage({ type: 'go', go: go }); return; } catch (x) {} }
    }
    if (self.clients.openWindow) await self.clients.openWindow(self.registration.scope + (go ? '#go=' + encodeURIComponent(go) : ''));
  })());
});
