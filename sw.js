// 通信できるときは最新版、できないときは保存した版を使う
const CACHE = "jukou-timer-v2";
const FILES = ["./", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  // 同じドメインの他アプリのキャッシュは消さない
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith("jukou-timer-") && k !== CACHE).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // 画面はどのURLで開いても "./" の1つにまとめて保存する
  const key = e.request.mode === "navigate" ? "./" : e.request;
  const network = fetch(e.request.url, { cache: "no-cache" }).then(async res => {
    if (!res.ok) throw new Error(res.status);
    const c = await caches.open(CACHE);
    await c.put(key, res.clone());
    return res;
  });
  e.waitUntil(network.catch(() => {}));
  const saved = () => caches.open(CACHE).then(c => c.match(key, { ignoreSearch: true }));
  // 電波が弱くて返事がないときは、3秒で保存した版に切り替える
  const slow = new Promise(done => setTimeout(done, 3000)).then(saved).then(r => r || network);
  e.respondWith(Promise.race([network, slow]).catch(async () => (await saved()) || Response.error()));
});
