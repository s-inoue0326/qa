// node asobu/test/kugiri.js
// PLAYWRIGHT=… node asobu/test/kugiri.js . 写真の置き場
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const P = require('../js/pack.js'), C = require('../js/core.js').make(require('../data/rules.json'), require('../js/engine.js'), require('../data/town.json'), require('../js/kyouka.js'));
const D = '2027-01-02', A = 'p270102a', B = 'p270102b';
function paper(g, id) {
  const q = [11, 12, 13, 14].map(a => [a + ' ＋ 4 は？', String(a + 4), String(a + 3), String(a + 14), 'たす。']);
  return { id, d: D, g, t: 'たし算', bk: { id: 'b12345678', t: 'さんすう' }, pg: '16', q: id === A ? q : [['35 ＋ 4 は？', '39', '38', '49', 'たす。']] };
}
C.packs = P.all;
function check(g) {
  const a = paper(g, A), b = paper(g, B);
  P.set({ v: 1, packs: [a] });
  let s = C.newSave(5);
  s.pack = { g, st: {} };
  C.owEat(s, D, A);
  const now = () => C.owNow(s, D), review = () => C.kamiMore(s, D, Math.random, true);
  const answer = (q, right, extra) => C.subDone(s, { sub: 'pk', step: q.p.id, k: q.p.id + ':' + q.i, right, sec: 7, ...extra }, D);
  assert.equal(now().length, 4);
  for (const q of now()) {
    assert.equal(C.kamiKugiri(s, D), false);
    if (q.i === 1) {
      answer(q, false, { quit: true });
      answer(q, false, { cnt: 1 });
    } else answer(q, q.i !== 2);
  }
  assert.deepEqual(now().map(q => q.i), [1, 2]);
  answer(now()[1], false);
  answer(now()[0], false);
  assert.equal(now().length, 0);
  assert.equal(C.kamiKugiri(s, D), true);
  // 途中で閉じた問いは1回分。2回解いた問いはもう出さない。
  assert.equal(s.kq.c[A + ':1'], 1);
  assert.equal(s.kq.c[A + ':2'], 2);
  const old = structuredClone(s);
  assert.deepEqual(review().map(q => [q.i, q.like]), [[1, false]]);
  answer(review()[0], false);
  assert.equal(s.kq.c[A + ':1'], 2);
  const counts = { ...s.kq.c };
  const seen = [];
  for (let i = 0; i < 4; i++) {
    const q = review()[0], x = P.like(q.p, q.i, Math.random);
    assert.ok(q.like && x.like && x.q !== q.p.q[q.i][0]);
    seen.push(q.i);
    answer(q, i !== 1, { like: x.q });
    s = JSON.parse(JSON.stringify(s));
  }
  assert.deepEqual(seen.sort(), [0, 1, 2, 3]);
  assert.deepEqual(s.kq.c, counts);
  assert.deepEqual(review(), []);
  assert.equal(s.ow.N, 4);
  assert.ok(C.kamiMore(s, D, Math.random).length);
  s.ow.end = 1;
  assert.equal(C.kamiKugiri(s, D), false);
  assert.ok(C.kamiMore(s, D, Math.random).length);
  P.set({ v: 1, packs: [a, b] });
  C.owEat(s, D, B);
  assert.equal(C.kamiKugiri(s, D), false);
  assert.deepEqual(now().map(q => q.p.id), [B]);
  answer(now()[0], true);
  assert.equal(C.kamiKugiri(s, D), true);
  assert.deepEqual(review().map(q => q.p.id), [B]);
  s = old;
  C.owJoin(s, D, B);
  assert.equal(C.kamiKugiri(s, D), false);
  assert.equal(now()[0].p.id, B);
  console.log('ok 小' + g + ' 4問→復習→区切り→新しい紙、復習中の追加');
}
check(2);
check(3);
for (const extra of [{ small: { age: 5 } }, { oya: 1 }, { opt: { nokami: 1 } }, { gk: { h: [{ l: [A] }] } }, { pack: { g: 1, st: {} } }, { pack: { g: 4, st: {} } }]) {
  const s = Object.assign(C.newSave(5), { pack: { g: 2, st: {} }, ow: { d: D, k: 'pk', p: A, left: 0 } }, extra);
  P.set({ v: 1, packs: [paper(s.pack.g, A)] });
  assert.equal(C.kamiKugiri(s, D), false);
}
console.log('ok 5歳・親・紙なし・学校の宿題・ほかの学年は対象外');

async function shots(out) {
  const root = path.resolve(process.argv[2]), url = 'http://127.0.0.1/asobu/';
  const browser = await require(process.env.PLAYWRIGHT || 'playwright').chromium.launch();
  try {
    fs.mkdirSync(out, { recursive: true });
    for (const [width, height, g] of [[810, 1080, 2], [1080, 810, 3]]) {
      const page = await browser.newPage({ viewport: { width, height }, timezoneId: 'Asia/Tokyo', serviceWorkers: 'block' });
      page.setDefaultTimeout(15000);
      // 通信は使わず、この作業フォルダのファイルだけを返す。
      await page.route('**/*', route => {
        const u = new URL(route.request().url());
        if (u.origin !== new URL(url).origin) return route.abort();
        const file = path.resolve(root, '.' + decodeURIComponent(u.pathname) + (u.pathname.endsWith('/') ? 'index.html' : ''));
        if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.abort();
        if (!file.endsWith('/asobu/js/ui.js')) return route.fulfill({ path: file });
        const hook = 'window.kgTest = function () { return { s, C, today, kamiAny, owDone }; };';
        return route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(file, 'utf8').replace('/*END*/', hook) });
      });
      await page.goto(url);
      await page.waitForSelector('#go', { state: 'attached' });
      await page.evaluate(async a => {
        const { s, C, today, kamiAny, owDone } = kgTest(), d = today();
        a.d = d;
        Pack.set({ v: 1, packs: [a] });
        s.pos = [21, 47]; s.friend = 'p1'; s.friends = ['p1']; s.hero.grade = a.g; s.pack = { g: a.g, st: {} }; s.km = { d }; s.opt.nojiji = true;
        s.seen = { intro: 1, walk: 1, adv: 1, craft: 1 };
        C.owEat(s, d, a.id);
        for (let i = 0; i < 8; i++) {
          const z = kamiAny(true);
          if (!z || !!z.x.like !== (i >= 4) || await owDone()) throw Error('区切りが早い ' + i);
          C.subDone(s, { sub: 'pk', step: z.id, k: z.x.k, right: true, like: z.x.like && z.x.q, sec: 8 }, d);
        }
        Nanpe.take(s, Pack.all(), []);
        if (!kamiAny(true) || !await owDone()) throw Error('区切りが出ない');
      }, paper(g, A));
      await page.waitForSelector('.kgpaper #cam');
      await page.evaluate(async () => { await document.fonts.ready; await document.querySelector('.kgflow img').decode(); });
      assert.match(await page.innerText('.kgpaper strong'), /17/);
      assert.equal(await page.locator('.kgpaper h2 rt').count(), g === 2 ? 0 : 3);
      assert.ok(await page.evaluate(() => [...document.querySelectorAll('.kgpaper button,.kgflow')].every(e => {
        const r = e.getBoundingClientRect();
        return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
      })));
      await page.screenshot({ path: path.join(out, width + 'x' + height + '.png') });
      await page.click('#bk');
      await page.waitForSelector('#fd');
      assert.ok(await page.evaluate(() => !!kgTest().kamiAny(true)));
      await page.close();
    }
  } finally { await browser.close(); }
}
if (process.argv[3]) shots(process.argv[3]).catch(e => { console.error(e); process.exitCode = 1; });
