/* 도쿄 가족여행 — Service Worker
   - 앱 셸 사전 캐시 → 지하철 · 해외 데이터 약한 곳에서도 열람 가능
   - 페이지 · JS · CSS · 데이터: 네트워크 우선(3초 제한) → 실패 시 캐시
   - 아이콘: 캐시 우선 + 백그라운드 갱신
   배포 시 파일을 바꾸면 VERSION 값을 올릴 것 */
var VERSION = "tk26-trip-v21";
var SHELL = [
  "./", "./index.html", "./styles.css", "./family.css", "./tokyo.css", "./data.enc.js", "./gate.js", "./qrcode.js", "./sync-config.js", "./app.js", "./manifest.json",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png", "./icons/favicon-32.png", "./img/icn-t2.jpg", "./img/kitayama-hotel.jpg", "./img/seiyu-rox.jpg"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL.map(function (u) { return new Request(u, { cache: "reload" }); })); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf(VERSION) !== 0; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function networkFirst(req) {
  return new Promise(function (resolve) {
    var done = false;
    var fromCache = function () {
      return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || (req.mode === "navigate" ? caches.match("./index.html") : undefined); });
    };
    var timer = setTimeout(function () {
      fromCache().then(function (r) { if (!done && r) { done = true; resolve(r); } });
    }, 3000);
    /* 브라우저 HTTP 캐시 우회 → 항상 최신 파일 확인 (navigate 요청은 옵션 재지정 불가하여 URL로 새 요청 생성) */
    var netReq = req.mode === "navigate" ? new Request(req.url, { cache: "no-cache", credentials: "same-origin" }) : new Request(req, { cache: "no-cache" });
    fetch(netReq).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(VERSION).then(function (c) { c.put(req, copy); });
      }
      if (!done) { done = true; clearTimeout(timer); resolve(res); }
    }).catch(function () {
      clearTimeout(timer);
      fromCache().then(function (r) { if (!done) { done = true; resolve(r || Response.error()); } });
    });
  });
}

function cacheFirst(req) {
  return caches.match(req, { ignoreSearch: true }).then(function (hit) {
    var net = fetch(req).then(function (res) {
      if (res && res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () { return hit; });
    return hit || net;
  });
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  /* Wikimedia Commons 사진: 캐시 우선 저장 → 오프라인에서도 표시 */
  if (/(^|\.)wikimedia\.org$/.test(url.hostname) && req.destination === "image") {
    e.respondWith(caches.open(VERSION + "-img").then(function (c) {
      return c.match(req).then(function (hit) {
        return hit || fetch(req).then(function (res) { if (res && (res.ok || res.type === "opaque")) c.put(req, res.clone()); return res; });
      });
    }));
    return;
  }
  if (url.origin !== self.location.origin) return; /* 외부 링크(지도 등)는 관여하지 않음 */
  if (req.mode === "navigate" || /\.(js|css|json|html)$/.test(url.pathname) || /\/$/.test(url.pathname)) { e.respondWith(networkFirst(req)); return; }
  e.respondWith(cacheFirst(req));
});
