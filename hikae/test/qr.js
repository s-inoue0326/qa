// つなぐQRコードの点検：親のスマホで出す→画面の写真を読み取る→お子さんのiPadで、ゲームのタブを開いたまま、別のタブでつなぐ
// node hikae/test/qr.js <出力先>  （PLAYWRIGHT=…）
const http = require('http'), fs = require('fs'), path = require('path'), pw = require(process.env.PLAYWRIGHT || 'playwright');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.argv[2] || '/tmp/qr'; fs.mkdirSync(OUT, { recursive: true });
const MT = { html: 'text/html', js: 'text/javascript', json: 'application/json', webp: 'image/webp', png: 'image/png', mp3: 'audio/mpeg' };
const KEY = 'bk' + Array.from({ length: 64 }, (_, i) => (i * 7 % 16).toString(16)).join(''), ID = 'AKfycb' + 'xY0_-z'.repeat(11), API = 'https://script.google.com/macros/s/' + ID + '/exec';
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname.replace(/^\/qa\//, '/'))); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', MT[p.split('.').pop()] || 'text/plain'); r.end(d); }); });
let bad = 0, down = false, q = [], got = [], out = [], delay = 0; const is = (k, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); };
(async () => {
  await new Promise(k => srv.listen(0, k)); const port = srv.address().port, host = 'http://127.0.0.1:' + port, br = await pw.chromium.launch();
  const ctx = async (w, h, s) => {
    const c = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: s, hasTouch: true, serviceWorkers: 'block' }); c.setDefaultTimeout(25000); c.on('page', p => p.on('pageerror', e => { bad++; console.log('ERR', e.message); }));
    await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, async r => {
      const u = r.request().url(); if (u !== API) { if (!/^https:\/\/raw\.githubusercontent\.com\/s-inoue0326\/qa\/claude\/asobu-packs\/packs\.json$/.test(u)) out.push(u); return r.abort(); } if (down) return r.abort(); const m = JSON.parse(r.request().postData()); got.push(m); let res = null;
      if (m.fn === 'bkInfo') res = { key: KEY }; else if (m.fn === 'bkList') res = []; else if (m.fn === 'bkPut' && delay) await new Promise(k => setTimeout(k, delay)); if (m.fn === 'enGet') { const d = (m.args[0].done || []).map(x => x.id); q = q.filter(x => !d.includes(x.id)); res = { q }; }
      return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(m.key === 'FULL' || m.key === KEY ? { res } : { err: 'KEY_NG' }) });
    }); return c;
  };
  const pa = await ctx(412, 915, 2.625), kid = await ctx(1080, 810, 1), g = await kid.newPage();
  try {
    // 親：つないでいない端末では出せない → つないだ端末では、#qr だけで出る
    const p = await pa.newPage(); await p.goto(host + '/qa/hikae/#qr'); await p.locator('#ot', { hasText: '作れません' }).waitFor(); await p.screenshot({ path: OUT + '/親0_つないでいない.png' });
    await p.evaluate(a => localStorage.setItem('qa_ext', JSON.stringify({ api: a, key: 'FULL' })), API); await p.goto('about:blank'); await p.goto(host + '/qa/hikae/#qr'); await p.locator('#qw').waitFor(); await p.waitForTimeout(300);
    const box = await p.locator('#qr').boundingBox(), mods = await p.evaluate(() => document.querySelector('#qr').width / 12); is('QRが画面に全部入る', box.y >= 0 && box.y + box.height <= 915 && box.x >= 0 && box.x + box.width <= 412, true); console.log('QR', mods + 'マス（余白こみ）', '1マス', (box.width / mods).toFixed(2) + 'px');
    await p.screenshot({ path: OUT + '/親1_QR.png' });
    // 画面の写真を、傾け・小さく・ぼかし・暗くして読み取る
    const L = await pa.newPage(); await L.goto(host + '/qa/hikae/'); await L.addScriptTag({ path: ROOT + '/asobu/race/lib/jsqr.js' }); const png = fs.readFileSync(OUT + '/親1_QR.png').toString('base64');
    const reads = await L.evaluate(async png => {
      const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode(); const res = {};
      for (const [k, w, a, bl, br] of [['そのまま', 1080, 0, 0, 1], ['半分', 540, 0, 0, 1], ['小さい', 330, 0, 0, 1], ['傾き12度・ぼけ', 700, 12, 1.2, 1], ['暗い・ぼけ', 700, -8, 1.5, .5], ['横向き', 700, 90, 1, .8]]) {
        const c = document.createElement('canvas'), h = w * im.height / im.width, s = Math.ceil(Math.hypot(w, h)); c.width = c.height = s; const x = c.getContext('2d'); x.fillStyle = '#777'; x.fillRect(0, 0, s, s); x.filter = `blur(${bl}px) brightness(${br})`; x.translate(s / 2, s / 2); x.rotate(a * Math.PI / 180); x.drawImage(im, -w / 2, -h / 2, w, h); const r = jsQR(x.getImageData(0, 0, s, s).data, s, s); res[k] = r && r.data;
      } return res;
    }, png);
    const url = reads['そのまま']; Object.keys(reads).forEach(k => is('読み取り ' + k, reads[k] === url && !!url, true)); is('リンクの形', /^http:\/\/127\.0\.0\.1:\d+\/qa\/hikae\/#q=[\w-]+\.[\w-]{43}$/.test(url || ''), true);
    await p.click('#qx'); is('QRを消せる', await p.locator('#qw').isVisible(), false); await p.click('#mb'); await p.locator('#mc').waitFor(); const old = await p.inputValue('#mt'); is('前のリンクもそのまま作れる', old, host + '/qa/hikae/#c=' + encodeURIComponent(API) + '&k=' + KEY);
    down = true; await p.click('#qb'); await p.locator('#mm').waitFor(); await p.screenshot({ path: OUT + '/親2_作れない.png' }); down = false;

    // 子：地図を歩いている途中。ゲームのタブはそのまま、別のタブで QR のリンクを開く
    await g.goto(host + '/qa/asobu/'); await g.waitForSelector('#go');
    await g.evaluate(async () => { const J = async f => (await fetch('data/' + f)).json(), C = GameCore.make(await J('rules.json'), GameRules, await J('town.json'), QuizKyouka), s = C.newSave(5); s.hero.name = 'テスト'; s.hero.lv = 9; s.hero.grade = 1; s.friend = 'p1'; s.friends = ['p1']; s.names = { p1: 'なかま' }; C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); s.clear = 8; s.ended = true; s.pos = [21, 45]; s.told = s.gate = s.hero.won; s.warp = { w1: 1, w2: 1 }; s.seen = { intro: 1, walk: 1, adv: 1, craft: 1 }; s.coin = 100; GameSave.use('main'); await GameSave.put(s); });
    await g.reload(); await g.click('#go'); await g.waitForFunction(() => window.Walk && Walk.now); const raw = () => g.evaluate(async () => JSON.stringify((await GameSave.all()).map(k => k.v)));
    const v0 = await raw(), t = await kid.newPage(); await t.goto(url); await t.locator('#ot', { hasText: 'つながりました' }).waitFor(); await t.screenshot({ path: OUT + '/子1_つながった.png' });
    is('つなぐ画面は、記録を書きかえない', await raw(), v0); is('鍵をアドレスに残さない', t.url(), host + '/qa/hikae/'); is('控えが1回届く', got.filter(m => m.fn === 'bkPut').length, 1); is('届いた鍵は送るだけの鍵', got.filter(m => m.fn === 'bkPut')[0].key, KEY);
    is('ゲームへのボタンが無い', await t.locator('a:visible').count(), 0); is('主人公の名前が出る', /テスト.*レベル9/.test(await t.textContent('#op')), true);
    // つないだ後、開いたままのゲームが自分で気づき、「5・6さい」を区切りで入れる
    q = [{ id: 'abc123def', who: 'main', c: { os: 'y5' } }]; await g.bringToFront(); await g.evaluate(() => Enkaku.now());
    let s; for (let i = 0; i < 80; i++) { s = JSON.parse(await raw())[0]; if (s.small) break; await g.waitForTimeout(250); } is('開き直さなくても「5・6さい」になる', s.small && s.small.age, 5); is('レベル・仲間・コインはそのまま', [s.hero.lv, s.friends[0], s.coin], [9, 'p1', 100]);
    await g.waitForTimeout(1500); await g.screenshot({ path: OUT + '/子2_ゲーム.png' });
    // つなぐ画面が開いたままゲームで保存しても、消えない。もう1回映しても同じ
    await g.evaluate(async () => { const v = await GameSave.load(); v.coin = 123; await GameSave.put(v); }); const v1 = await raw(); await t.goto('about:blank'); await t.goto(url); await t.locator('#ot', { hasText: 'つながりました' }).waitFor(); is('2回映しても、新しい記録のまま', await raw(), v1);
    // 開いたままの つなぐ画面に、もう1回リンクが来る／前からの長いリンク
    await t.goto(old); await t.locator('#ot', { hasText: 'つながりました' }).waitFor(); is('前のリンクでもつながる', t.url(), host + '/qa/hikae/');
    down = true; await t.goto('about:blank'); await t.goto(url); await t.locator('#ot', { hasText: 'まだ送れていません' }).waitFor(); await t.screenshot({ path: OUT + '/子3_電波なし.png' }); down = false; await t.click('#ob'); await t.locator('#ot', { hasText: 'つながりました' }).waitFor(); is('電波がもどれば、ボタンで送れる', true, true);
    // 記録の無い入れ物（ホーム画面のアイコンで遊んでいる時の Safari）
    const k2 = await ctx(810, 1080, 1), e = await k2.newPage(); await e.goto(url); await e.locator('#ot', { hasText: '記録がありません' }).waitFor(); await e.screenshot({ path: OUT + '/子4_記録なし.png' });
    const e2 = await k2.newPage(); await e2.goto(host + '/qa/hikae/#q=abc.short'); await e2.waitForFunction(() => /控え/.test(document.querySelector('#st').textContent)); is('形の違うリンクは受けない', await e2.evaluate(async () => { const a = await Hikae.get('link'); return a.api; }), API);
    is('ほかの所へ送っていない', out, []);
  } catch (e) { bad++; console.log('NG', (e.stack || '').split('\n').slice(0, 5).join(' ')); for (const [n, c] of [['親', pa], ['子', kid]]) for (const [i, x] of c.pages().entries()) await x.screenshot({ path: OUT + '/_NG' + n + i + '.png' }).catch(() => {}); }
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : '全部 ok'); process.exit(bad ? 1 : 0);
})();
