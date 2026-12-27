// QA（マイク対応版）の画面をスマホに保存しておき、次から一瞬で開く（v2.16）。
// 開くときは保存した画面をすぐ出し、裏で GitHub の新しい版を取りに行く。中身が変わっていたら保存し直して、画面に「新しい版が届きました」と知らせる。
// シートの読み書き（script.google.com への送信）には関わらない。
const CACHE = 'qa-v1';   // v2.50 sw（v3.41：?v= 付きは版ごと、v3.84：保存の失敗で読み込みを落とさない）
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const HOME = new URL('./', self.location).href;
// v3.84：保存（c.put）に失敗しても、届いた中身はそのまま画面に渡す。iPad では保存場所がいっぱい（QuotaExceeded）になると put が失敗し、
// その失敗で読み込み全体が失敗扱いになって「原文を読み込めませんでした」・ボスの絵が出ない、が繰り返し起きていた（推定）。いっぱいのときは画面以外の保存を空けてもう一度だけ試す
async function safePut(c, key, r) {
  try { await c.put(key, r.clone()); return true; }
  catch (e) {
    try { for (const q of await c.keys()) { if (q.url !== HOME) await c.delete(q); } } catch (x) {}
    try { await c.put(key, r.clone()); return true; } catch (e2) { return false; }
  }
}
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'no-cache' })).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  // v3.41：消すのはこのアプリの古い保存（名前が qa- で始まるもの）だけ。同じ github.io の別のアプリの保存は消さない
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && /^qa-/.test(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/marugoe/')) return;   // v3.77：丸覚えリスト・練習ページはアプリとは別のページ（保存も差し替えもしない）
  if (url.pathname.includes('/qa/list/')) return;   // 控えめ表示（2026-12-24）もアプリとは別のページ
  if (url.pathname.includes('/qa/seicho/')) return;    // お子さんの成長（2026-12-27）
  if (url.pathname.includes('/qa/bunseki/')) return;   // 弱点分析（2026-12-27）もアプリとは別のページ
  if (url.pathname.includes('/qa/machi/')) return;   // 町で解く（2026-12-25）の画面・絵。保存も差し替えもしない
  if (url.pathname.includes('/qa/hikae/')) return;   // 端末の控え（2026-12-25）。いつも新しい物を読む。保存も差し替えもしない
  if (url.pathname.includes('/qa/enkaku/')) return;   // お子さんのゲームを変える（2026-12-27）
  if (url.pathname.includes('/qa/map/')) return;   // つながりのマップ（🛠53）もアプリとは別のページ。端末の保存場所を使わない
  if (url.pathname.includes('/asobu/') || (req.mode !== 'navigate' && req.referrer && new URL(req.referrer).pathname.includes('/asobu/'))) return;   // 子供用のあそぶページ（2026-12-25）もアプリとは別のページ。そこから読む絵も、勉強アプリの保存場所には入れない
  if (url.pathname.includes('/moshi/')) return;   // 模試ページ（2026-12-19）もアプリとは別のページ。模試の中身は端末の IndexedDB にだけ置く
  const page = url.href.split(/[?#]/)[0] === HOME || url.pathname.endsWith('/index.html');   // v3.92：navigate を全部ホーム扱いにしない（画像を開くとホームが返っていた：🛠49）
  // v3.41：?v=（版番号）付きは版ごとに別に保存する。新しい版の画面に古い3D・原文が混ざらないように
  const v = url.searchParams.get('v');
  const key = page ? HOME : url.href.split(/[?#]/)[0] + (v ? '?v=' + v : '');
  // v2.50：画面（index.html）はいつも最新版を先に取りに行く（3秒で届かなければ保存版）。更新がすぐ反映されるように（iPadで古い版が残った）
  if (page) {
    e.respondWith(caches.open(CACHE).then(async c => {
      try {
        const r = await Promise.race([fetch(key, { cache: 'no-cache' }), new Promise((_, rej) => setTimeout(rej, 3000))]);
        if (r && r.ok) { await safePut(c, key, r); return r; }
        throw new Error('net');
      } catch (err) {
        const hit = await c.match(key);
        return hit || fetch(key, { cache: 'no-cache' });
      }
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(key);
    const old = hit ? hit.clone() : null;
    const net = fetch(key, { cache: 'no-cache' }).then(async r => {
      if (r && r.ok) {
        if (page && old) {
          const [a, b] = await Promise.all([old.text(), r.clone().text()]);
          if (a !== b) { await safePut(c, key, r); const cs = await self.clients.matchAll({ type: 'window' }); cs.forEach(cl => cl.postMessage({ type: 'updated' })); }
        } else { if (!(await safePut(c, key, r))) return r;
          if (v) { const base = key.split('?')[0]; for (const q of await c.keys()) { if (q.url.split('?')[0] === base && q.url !== key) await c.delete(q); } }   // 古い版の同じファイルは消す
        }
      }
      return r;
    });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
