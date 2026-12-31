// 海の貝・宝箱のそばで「たたく」を押すと「開ける」と同じに動くか（2026-12-31）。家の海（貝・船の宝箱・何も無い所）と、海の6コースの宝箱（やめた後に、はなれずにもう一度）。本物のタッチ（すばやく押して、次のコマより前に はなす形。前は、これが効かなかった）
//   紙の時間（遊べる残りがある時）は、問題を出さずに開くこと。 node asobu/test/tataku_umi.js . [写真]   P=ie|mini  T=0|600（遊べる残りの秒）  VP=1024x698
require('./wakaru.js');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3];
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
let ng = 0; const is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) ng++; console.log(ok ? 'ok' : 'NG', n, ok ? '' : JSON.stringify(a) + ' ← ' + JSON.stringify(b)); };
const day = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), PK = { id: 't' + day.slice(2).replace(/-/g, '') + '0000aa', d: day, g: 2, t: 'たし算', q: Array.from({ length: 12 }, (_, i) => [(i + 11) + ' ＋ 4 は？', String(i + 15), String(i + 14), String(i + 25), 'たす。']) };
const sv = http.createServer((q, r) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TY[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);

sv.once('listening', async () => {
  const u = 'http://127.0.0.1:' + sv.address().port + '/asobu/', br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const part = async (n, set, packs, vp, f) => {
    const cx = await br.newContext({ viewport: vp, hasTouch: true, timezoneId: 'Asia/Tokyo' }), p = await cx.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', e => { ng++; console.log('ERR', n, e.message); });
    await p.addInitScript(ids => { try { localStorage.setItem('densetsu', JSON.stringify(Object.fromEntries(ids.map(k => [k, 1])))); } catch (e) {} }, Object.keys(require('../js/densetsu.js').all));
    await cx.route('https://raw.githubusercontent.com/**', r => r.fulfill({ json: { v: 1, packs }, headers: { 'Access-Control-Allow-Origin': '*' } }));
    const snap = async t => { if (OUT) await p.screenshot({ path: path.join(OUT, n + t + '.png') }); };
    try {
      await p.goto(u); await p.evaluate(async set => { const j = f => fetch(f).then(r => r.json()), C = GameCore.make(await j('data/rules.json'), GameRules, await j('data/town.json'), QuizKyouka), v = C.newSave(5); v.hero.name = 'アオ'; v.hero.grade = 1; v.hero.pass = 1; v.friend = 'p1'; v.friends = ['p1']; v.seen = { intro: 1, craft: 1, walk: 1, adv: 1, bk: 1 }; v.den = 1; v.opt.sound = false; v.clear = 9; v.hero.won = 1; v.pos = [25, 34]; v.told = 1; v.gate = 1; v.ended = 1; v.ans = { m: 'pick' }; new Function('v', set)(v); await GameSave.put(v); }, set);
      await p.goto('about:blank'); await p.goto(u); await p.waitForSelector('#go', { state: 'attached' }); await p.waitForTimeout(1800); await f(p, snap);
    } catch (e) { ng++; console.log('NG', n, (e.stack || '').split('\n').slice(0, 4).join(' ')); await snap('_NG'); } await cx.close();
  };
  const mini = async p => {
    await p.evaluate(() => { [].forEach.call(document.querySelectorAll('.ov button.go,.ov #ag'), b => b.click()); }); await p.click('#go').catch(() => {}); await p.click('#ag', { timeout: 6000 }).catch(() => {}); await p.waitForFunction(() => window.Walk && Walk.now && document.querySelector('#fd'), null, { timeout: 40000 });
    await p.evaluate(async () => { const F = await fetch('data/field.json').then(r => r.json()), e = F.ev.find(x => x.kind === 'mini'); Walk.now.go(e.at[0], e.at[1] + 1, e); Clock.boost = 6; }); await p.waitForSelector('.mi-hub', { timeout: 40000 }); await p.evaluate(() => { Clock.boost = 1; });
  };

  const V = (process.env.VP || '1024x698').split('x'), LEFT = (process.env.T || '0,600').split(','), PP = (process.env.P || 'ie,mini').split(',');
  const hit = async p => { const b = await p.locator('.ar-a').boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
  const qd = p => p.locator('.ov.qd').count(), quit = async p => { await p.waitForTimeout(400); const he = p.locator('button:visible').filter({ hasText: /^\W*問題へ|^\W*問.*題.*へ$/ }).first(); if (await he.count()) { await he.click(); await p.waitForTimeout(500); }   // 何回も もどると 絵のヒントが先に開く
    await p.locator('.ov.qd button').filter({ hasText: /やめ|もどる|あとで/ }).last().click(); await p.waitForTimeout(500); if (await qd(p)) await p.locator('button:visible').filter({ hasText: /^\W*(もどる|やめる)/ }).last().click(); };
  const ie = async (p, snap, left) => {
    await p.evaluate(() => { [].forEach.call(document.querySelectorAll('.ov button.go,.ov #ag'), b => b.click()); }); await p.click('#go').catch(() => {}); await p.click('#ag', { timeout: 3000 }).catch(() => {}); await p.waitForFunction(() => window.Walk && Walk.now && document.querySelector('#fd'), null, { timeout: 40000 });
    await p.evaluate(async () => { const F = await fetch('data/field.json').then(r => r.json()), e = F.ev.find(x => x.kind === 'tochi'); Walk.now.go(e.at[0], e.at[1] + 1, e); Clock.boost = 6; }); await p.waitForFunction(() => window.Tochi && Tochi.now && Tochi.now.walk() && document.querySelector('.tc-pal button') && !document.querySelector('.tc-load'), null, { timeout: 40000 }); await p.evaluate(() => { Clock.boost = 1; }); await p.waitForTimeout(900); await p.click('.tc-ov .go', { timeout: 1500 }).catch(() => {});
    const put = async a => { await p.evaluate(a => { const A = Tochi.now.walk(); A.player.put(a[0], a[1], a[2], 0); A.cam.snap(0); }, a); await p.waitForTimeout(1000); }, sh = await p.evaluate(() => Tochi.now.umi.shells.slice(0, 2).map(s => [s.x, s.y + 1, s.z + 1.6])), ship = await p.evaluate(() => { const S = TochiUmi.SHIP; return [S.x + 0.5, TochiSoto.top(S.x, S.z) + 2.2, S.z + 0.5]; });
    await p.evaluate(() => { const U = Tochi.now.umi, f = U.foam; window.__f = 0; U.foam = function () { window.__f++; return f.apply(U, arguments); }; }); await put([112, -4, 20]); is('何も無い所：ボタンは光らない', await p.locator('.tc.aim').count(), 0); await hit(p); await p.waitForTimeout(150); await snap('_何も無い'); await p.waitForTimeout(500); is('何も無い所：あわが出て、問題は出ない', [await p.evaluate(() => window.__f), await qd(p)], [1, 0]);
    for (const [k, a] of [['貝', sh[0]], ['船の宝箱', ship]]) {
      await put(a); is(k + '：「開ける」が出て、「たたく」が光る', [/開/.test(await p.locator('.tc-act').textContent()), await p.locator('.tc.aim').count()], [true, 1]); await snap('_' + k); await hit(p); await p.waitForTimeout(1200);
      if (left) { is(k + '：問題は出ない', await qd(p), 0); await snap('_' + k + '開いた'); } else { is(k + '：問題が1つ出る', await qd(p), 1); await quit(p); await p.waitForFunction(() => !document.querySelector('.ov.qd') && !Tochi.now.busy, null, { polling: 20 }); await hit(p); await p.waitForTimeout(1200); is(k + '：やめて すぐ、もう一度たたける', await qd(p), 1); await quit(p); await p.waitForTimeout(500); }
      for (let i = 0; i < 40 && await p.evaluate(() => Tochi.now.busy); i++) { await p.mouse.click(+V[0] / 2, +V[1] / 2); await p.waitForTimeout(400); }
      const got = await p.evaluate(async () => { const s = await GameSave.load(), t = s.tochi || {}; return [((t.k || {}).l || []).length, !!((s.soto || {}).box || {}).soko]; }).catch(e => String(e.message).slice(0, 80)); is(k + '：記録', got, left ? [1, k !== '貝'] : [0, false]);
    }
  };
  const mi = async (p, snap, left) => {
    await mini(p); await p.evaluate(() => { Mini.now.opt.pay = null; Mini.now.tobira('umi'); }); await p.waitForTimeout(500); await p.click('[data-g=umi]').catch(() => {});
    for (let i = 0; i < 60; i++) { await p.waitForTimeout(500); if (await p.evaluate(() => { if (Mini.now.G && Mini.now.G.mode && Mini.now.G.mode() === 'play' && !document.querySelector('.mi-ov')) return true; const b = document.querySelector('.um-m [data-c="0"],.an .go,.mi-ov [data-m="0"],.mi-ov .go'); if (b) b.click(); return false; })) break; }
    const G = (f, a) => p.evaluate(f, a); await p.waitForTimeout(1200); await G(() => { const P = Mini.now.G.pad, f = P.tick; let was = false; window.__n = 0; P.tick = function (dt) { const r = f.call(P, dt); if (P.act && !was) window.__n++; was = P.act; return r; }; });
    for (const c of (process.env.C || '0,1,2,3,4,5').split(',').map(Number)) {
      if (c || await G(() => Mini.now.G.W.i)) { await G(c => { Mini.now.G.go(c, null); }, c); await p.waitForFunction(c => Mini.now.G.W && Mini.now.G.W.i === c && Mini.now.G.mode() === 'play', c); await p.waitForTimeout(700); }
      const K = 'コース' + (c + 1) + '：', free = () => p.waitForFunction(() => !document.querySelector('.ov.qd') && !document.querySelector('.mi-ov'), null, { polling: 20 }); await G(() => { window.__n = 0; }); await hit(p); await p.waitForTimeout(150); if (!c) await snap('_何も無い'); is(K + '何も無い所で 1回 回る', await G(() => window.__n), 1);
      await G(() => { const W = Mini.now.G.W, h = W.hako, q = Mini.now.G.p; W.foe.slice().forEach(e => { e.x += 500; }); q.x = h.x; q.y = h.y + 0.2; q.z = h.z + 1.5; q.vx = q.vy = q.vz = 0; });
      if (left) { await p.waitForTimeout(1800); is(K + '宝箱が 問題なしで開く', [await qd(p), await G(() => Mini.now.G.W.hako.open)], [0, true]); await snap('_宝箱' + c); await p.waitForTimeout(1500); await G(() => { const b = document.querySelector('.mi-ov .go'); if (b) b.click(); }); continue; }
      await p.waitForSelector('.ov.qd'); await quit(p); await free(); await p.waitForTimeout(1300); is(K + 'やめたら閉じたまま', [await qd(p), await G(() => !!Mini.now.G.W.hako.open)], [0, false]); await hit(p); await p.waitForSelector('.ov.qd', { timeout: 5000 }).catch(() => {}); is(K + 'はなれずに「たたく」で、また問題', await qd(p), 1);
      await quit(p); await free(); await p.waitForTimeout(60); await hit(p); await p.waitForSelector('.ov.qd', { timeout: 5000 }).catch(() => {}); is(K + 'やめて すぐ でも、もう一度', await qd(p), 1); await quit(p); await free(); await p.waitForTimeout(100);
      if (!c) { await hit(p); await p.waitForTimeout(200); await hit(p); await p.waitForSelector('.ov.qd', { timeout: 5000 }).catch(() => {}); await quit(p); await free(); await p.waitForTimeout(1800); is(K + '問題の直前の 余分なタップで、また出ない', await qd(p), 0); }
    }
  };
  await Promise.all(PP.flatMap(P => LEFT.map(t => part(P + t, 'v.pack={g:2,st:{}};v.hero.grade=2;v.warp={w1:1,w2:1};v.hero.lv=14;v.km={d:"' + day + '"};v.mt={left:' + t + ',g:{},d:"' + day + '"};', [PK], { width: +V[0], height: +V[1] }, (p, snap) => (P === 'ie' ? ie : mi)(p, snap, +t)))));
  await br.close(); sv.close(); console.log(ng ? 'NG ' + ng : 'OK'); process.exitCode = ng ? 1 : 0;
});
