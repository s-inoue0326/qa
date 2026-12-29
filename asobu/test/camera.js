// カメラが途中で止まった時（iPad の Safari が真っ黒にする）：自分でつなぎ直す・だめなら大きいボタン・黒い絵は写真にしない・撮った写真は残る
//   node asobu/test/camera.js . [写真の置き場]
const fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3]; if (OUT) fs.mkdirSync(OUT, { recursive: true });
let bad = 0; const is = (k, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ← ' + JSON.stringify(b)); };
const MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { if (q.url === '/api') { let b = ''; q.on('data', c => b += c).on('end', () => { const m = JSON.parse(b); if (m.fn !== 'toMake') r.end(JSON.stringify({ res: m.fn === 'toInfo' ? { ready: 1, left: 30 } : [] })); }); return; } let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
// 作り物のカメラ：字のある紙の絵。__cut(わけ) で Safari のように止める。__dead の間は、開いても映らない（muted のまま）
const fake = () => {
  const m = window.matchMedia.bind(window); window.matchMedia = q => /pointer:coarse/.test(q) ? { matches: true, addEventListener() {} } : m(q);
  const S = window.__S = { n: 0, dead: false, deny: false, tr: null, live: 0, black: false };
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = 1280; cv.height = 960; let k = 0;
  setInterval(() => { k++; if (S.black || S.turn) { g.fillStyle = S.turn ? '#6b4a2c' : '#000'; return g.fillRect(0, 0, 1280, 960); } g.fillStyle = '#6b4a2c'; g.fillRect(0, 0, 1280, 960); g.fillStyle = '#fbfaf5'; g.fillRect(300, 60, 640, 840); g.fillStyle = '#111'; g.font = '44px sans-serif'; for (let i = 0; i < 9; i++) g.fillText('(' + i + ') ' + (S.pg || 3) + i + ' + 4' + i + ' =', 360, 150 + i * 84); g.fillRect(2, 2, 4 + k % 3, 4); }, 60);
  navigator.mediaDevices.getUserMedia = async c => { S.n++; S.want = c.video.width.ideal; if (S.deny) throw Object.assign(new Error('x'), { name: 'NotAllowedError' }); const s = cv.captureStream(15), t = s.getVideoTracks()[0]; let mu = S.dead; Object.defineProperty(t, 'muted', { get: () => mu }); const st = t.stop.bind(t); let on = true; S.live++; t.stop = () => { if (on) S.live--; on = false; st(); }; S.tr = t; S.mute = v => { mu = v; }; return s; };
  let hid = false; Object.defineProperty(document, 'hidden', { get: () => hid }); window.__hide = v => { hid = v; document.dispatchEvent(new Event('visibilitychange')); };
};
(async () => {
  await new Promise(ok => srv.listen(0, ok)); const base = 'http://127.0.0.1:' + srv.address().port, br = await pw.chromium.launch();
  await Promise.all([[810, 1000], [1080, 700], [390, 760], [915, 360]].map(async ([w, h], z) => {
    const cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await cx.newPage(), t = w + 'x' + h + ' '; p.setDefaultTimeout(20000); p.on('pageerror', e => { bad++; console.log('ERR', t, e.message); }); const snap = async k => { if (OUT) await p.screenshot({ path: path.join(OUT, w + 'x' + h + '_' + k + '.png') }); };
    const tx = () => p.evaluate(() => { const e = document.getElementById('cvt').cloneNode(true); e.querySelectorAll('rt').forEach(x => x.remove()); return e.textContent; }), S = () => p.evaluate(() => [__S.n, __S.live]), ready = () => p.waitForFunction(() => !document.getElementById('cvs').disabled), fix = f => p.waitForFunction(f), num = () => p.evaluate(() => Yomu.list().length);
    try {
      await p.goto(base + '/asobu/'); await p.waitForSelector('#go', { state: 'attached' }); await p.evaluate(async a => { localStorage.setItem('qa_ext', JSON.stringify({ api: a, key: 'FULLKEY' })); localStorage.setItem('toru_waku', '0'); const j = f => fetch(f).then(r => r.json()), C = GameCore.make(await j('data/rules.json'), GameRules, await j('data/town.json'), QuizKyouka), v = C.newSave(5); v.hero.name = 'アオ'; v.hero.grade = 3; v.friend = 'p1'; v.friends = ['p1']; v.seen = { intro: 1 }; v.pack = { g: 3, st: {} }; GameSave.use('main'); await GameSave.put(v); }, base + '/api');
      await p.addInitScript(fake); await p.goto(base + '/asobu/toru/#w=main'); await p.waitForSelector('#s1:not([hidden])'); await p.waitForTimeout(300);
      await p.locator('#s1 .cam').first().click(); await ready(); is(t + '開く', await S(), [1, 1]);
      const take = async () => { await p.evaluate(() => document.getElementById('cvs').click()); await p.waitForSelector('#rv:not([hidden])'); await p.click('#rvy'); await p.waitForSelector('#rv', { state: 'hidden' }); }; await take(); await p.waitForFunction(() => Yomu.list().length === 1); const id = await p.evaluate(() => Yomu.list()[0].rid0);
      // Safari が止めた（斜線のカメラ）
      await p.evaluate(() => __S.mute(true)); await p.waitForFunction(() => document.getElementById('cvs').disabled); await p.waitForFunction(() => /つなぎ/.test(document.getElementById('cvt').textContent)); is(t + 'つなぎ直しを知らせる', await tx(), 'カメラを つなぎなおしているよ。まってね'); await ready(); is(t + '切ってから、開き直した', await S(), [2, 1]);
      if (z < 2) { await p.evaluate(() => __S.tr.stop()); await p.waitForFunction(() => __S.n === 3); await ready(); is(t + '終わったカメラも、開き直す', await S(), [3, 1]); }
      await p.evaluate(() => { __S.mute(true); setTimeout(() => __S.mute(false), 300); }); const n0 = (await S())[0]; await p.waitForTimeout(1500); is(t + '一瞬だけなら、切らない', (await S())[0], n0);
      // 「わく あり」で撮った紙を置いたまま、黒くなって つなぎ直しても、同じ紙を もう一度撮らない
      const n2 = await num(); await p.click('#cvw'); await p.waitForTimeout(1500); const n4 = (await S())[0]; await p.evaluate(() => { Cam.K.calm = 0; __S.black = true; __S.mute(true); }); await p.waitForTimeout(700); await p.evaluate(() => { __S.black = false; }); await p.waitForFunction(n => __S.n > n, n4); await ready(); await p.evaluate(() => { Cam.K.calm = 10000; }); await p.evaluate(() => { __S.black = true; }); await p.waitForTimeout(700); await p.evaluate(() => { __S.black = false; }); await p.waitForTimeout(3500); is(t + '同じ紙を もう一度撮らない', [await num(), await p.locator('#rv').isVisible()], [n2, false]);
      // 同じ書式の問題集を、すばやくめくる：次のページも自動で撮れる
      await p.evaluate(() => { __S.turn = true; setTimeout(() => { __S.pg = 5; __S.turn = false; }, 450); }); is(t + 'すばやくめくっても、次のページを撮る', await p.waitForSelector('#rv:not([hidden])', { timeout: 8000 }).then(() => true, () => false), true); await p.click('#rvn'); await p.waitForSelector('#rv', { state: 'hidden' }); await p.click('#cvw'); await p.waitForTimeout(300); const nx = await num();
      // 画面を離れて、もどる
      await p.evaluate(() => __hide(true)); is(t + '見えない間は切る', (await S())[1], 0); await p.evaluate(() => __hide(false)); await ready(); is(t + 'もどったら映る', [(await S())[1], await p.locator('#cv').isVisible(), await num()], [1, true, nx]);
      // 真っ黒な絵は写真にしない
      await p.evaluate(() => { __S.black = true; }); await p.waitForTimeout(400); await p.evaluate(() => document.getElementById('cvs').click()); await p.waitForTimeout(900); is(t + '黒い絵は撮らない', [await num(), await p.locator('#rv').isVisible(), await tx()], [nx, false, '暗くて 見えないよ']); await p.evaluate(() => { __S.black = false; });
      // どうしてもつながらない
      await p.waitForTimeout(300); const n1 = (await S())[0]; await p.evaluate(() => { Cam.K.first = 700; __S.dead = true; __S.mute(true); }); await p.waitForSelector('.cam-r'); await p.waitForTimeout(500); is(t + '自動は2回まで。大きいボタンを出す', [(await S())[0] - n1, (await S())[1], await p.locator('#cvs').isDisabled(), await p.evaluate(() => __S.want)], [2, 0, true, 1920]); await snap('ボタン');
      is(t + 'ほかのボタンに重ならず、全部見える', await p.evaluate(() => { const r = document.querySelector('.cam-r').getBoundingClientRect(); return [r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, ['cvx', 'cvw', 'cvn', 'cvg'].filter(i => { const b = document.getElementById(i).getBoundingClientRect(); return b.width && r.left < b.right && b.left < r.right && r.top < b.bottom && b.top < r.bottom; })]; }), [true, []]);
      await p.click('.cam-r'); await p.waitForTimeout(250); await p.waitForSelector('.cam-r'); is(t + 'まだだめなら、また出る', await p.locator('.cam-r').count(), 1); await p.evaluate(() => { __S.dead = false; }); await p.click('.cam-r'); await ready(); is(t + '押すと映る', [await p.locator('.cam-r').count(), (await S())[1]], [0, 1]);
      // 途中で断られた時：続けて聞かない。離れて もどっても、押すまで聞かない
      const n3 = (await S())[0]; await p.evaluate(() => { __S.deny = true; __S.tr.stop(); }); await p.waitForSelector('.cam-r'); await p.evaluate(() => { __hide(true); __hide(false); }); await p.waitForTimeout(1500); is(t + '断られたら、聞くのは1回だけ', [(await S())[0] - n3, await p.locator('.cam-r').count()], [1, 1]); await p.evaluate(() => { __S.deny = false; }); await p.click('.cam-r'); await ready();
      await take(); await p.waitForFunction(() => Yomu.list().length === 2); is(t + '続けて撮れる。前の写真も残る', await p.evaluate(() => Yomu.list()[0].rid0), id); await p.click('#cvx'); is(t + '閉じたら切る', (await S())[1], 0); await p.waitForTimeout(1200); is(t + '閉じた後は開かない', (await S())[1], 0);
      await p.reload(); await p.waitForSelector('#ty:not([hidden])'); is(t + '読み直しても写真が残る', await num(), 2);
      await p.evaluate(() => { __S.deny = true; }); await p.locator('#tyc').click(); await p.waitForSelector('#cv', { state: 'hidden' }); is(t + 'カメラを断られた時も写真は残る', await num(), 2);
    } catch (e) { bad++; console.log('NG', t, e.message.slice(0, 400), await tx().catch(() => '')); await snap('x'); } await cx.close();
  })); await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})();
