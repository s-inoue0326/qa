// 「問題の間」（js/aida.js）と、5・6さい の遊ぶ前の問題（ui.js の maeS）。node asobu/test/aida.js . [写真の置き場]
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3];
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
let ng = 0; const is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) ng++; console.log(ok ? 'ok' : 'NG', n, ok ? '' : JSON.stringify(a) + ' ← ' + JSON.stringify(b)); };
const day = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), PK = { id: 't' + day.slice(2).replace(/-/g, '') + '0000aa', d: day, g: 2, t: 'たし算', q: Array.from({ length: 12 }, (_, i) => [(i + 11) + ' ＋ 4 は？', String(i + 15), String(i + 14), String(i + 25), 'たす。']) };
const sv = http.createServer((q, r) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TY[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);

const el0 = () => ({ style: {}, classList: { add() {}, toggle() {}, remove() {} }, setAttribute() {}, addEventListener() {}, appendChild() {}, querySelector: el0, remove() {} });
async function unit() {                          // 画面なし：いつ出るか
  global.document = undefined; const A = require('../js/aida.js'), K = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/rules.json'), 'utf8')).aida;
  const run = async (o) => { let now = o.start || 0, last = 0, asks = [], st = [], T = 0; const m = A.make({ id: 'x', K, ago: () => now - last, can: () => o.can !== false, ask: async () => o.quit && asks.length < 3 ? { quit: true } : (last = now, { ok: true }), img: () => '', still: true, say() {}, sound() {}, stat: (k, t, n, g) => st.push([t, n, g]) });
    global.document = { querySelector: () => null, createElement: el0, body: { appendChild() {} } }; const s0 = global.setTimeout; global.setTimeout = f => s0(f, 0);
    for (let i = 0; i < 6000; i++) { T += 0.1; if (o.other && i % 600 === 0) last = now; const v = m.tick(0.1, o.free ? o.free(T) : true); if (v) { asks.push(Math.round(T)); while (m.on) await new Promise(k => setImmediate(k)); } else now += 0.1; }
    global.setTimeout = s0; global.document = undefined; m.end(); return { asks, st }; };
  const a = await run({}); is('10分歩くと6回前後、90秒ごと', [a.asks.length >= 6 && a.asks.length <= 7, a.asks[0] >= 90 && a.asks[0] <= 92], [true, true]); is('いちばん長い間は約90秒', Math.max(...a.st.map(x => x[2])) <= 93, true); is('答えた数も数える', a.st.reduce((s, x) => s + x[1], 0), a.asks.length);
  is('遊びの中で60秒ごとに答えていれば 出ない', (await run({ other: 1 })).asks.length, 0); is('出せる問題が無ければ 出ない', (await run({ can: false })).asks.length, 0); is('跳んでいる間・建てている間は 出ない', (await run({ free: t => t > 200 })).asks[0] >= 200, true); is('一瞬の着地では 出ない', (await run({ free: t => Math.floor(t * 10) % 4 === 0 })).asks.length, 0);
  { let now = 100, last = 0, n = 0, can = true, quit = false; global.document = { querySelector: () => null, createElement: el0, body: { appendChild() {} } }; const s0 = global.setTimeout; global.setTimeout = f => s0(f, 0); const m = A.make({ id: 'x', K, ago: () => now - last, can: () => can, ask: async () => { n++; if (quit) return { quit: true }; last = now; return { ok: true }; }, img: () => '', say() {}, sound() {}, stat() {} });
    is('とびらでは すぐ1問', [await m.now(), n], [{ ok: true }, 1]); now += 10; is('答えたばかりなら そのまま通す', [await m.now(), n], [null, 1]); now += 30; can = false; is('出せる問題が無ければ そのまま通す', [await m.now(), n], [null, 1]); can = true; quit = true; is('もどるは もどる', [await m.now(), n], [{ quit: true }, 2]); m.end(); is('終わった後は 出ない', [await m.now(), n], [null, 2]); global.setTimeout = s0; global.document = undefined; }
  const b = await run({ start: 500 }); is('前から間があいていても、入ってすぐは出ない', b.asks[0] >= 38 && b.asks[0] <= 40, true); const c = await run({ quit: 1 }); is('もどっても、20秒でまた運んで来る（開くまで約40秒）', c.asks[1] - c.asks[0] >= 38 && c.asks[1] - c.asks[0] <= 40, true);
}

sv.once('listening', async () => {
  await unit(); const u = 'http://127.0.0.1:' + sv.address().port + '/asobu/', br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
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
  const e5 = async (p, right) => {                 // 絵の問題を1つ解く。right＝1回目で合わせるか
    await p.waitForSelector('.ov.qd .cho button:not([disabled])'); await p.waitForTimeout(300);
    const k = await p.evaluate(() => { const S = window.__x; return S ? S.op.findIndex(o => o.a) : -1; }); if (!right) await p.locator('.ov.qd .cho button').nth(k ? 0 : 1).click();
    if (!right) await p.waitForFunction(() => { const b = [...document.querySelectorAll('.ov.qd .cho button')]; return b.some(x => x.disabled) && b.some(x => !x.disabled && x.onclick); }, null, { timeout: 20000 });
    await p.locator('.ov.qd .cho button').nth(k).click(); await p.waitForFunction(() => !document.querySelector('.ov.qd .cho'), null, { timeout: 8000 });
  };
  const Y5 = 'v.small={age:5,lv:{kazu:1,onaji:1,kotoba:1},n:0,adv:1};v.pack={g:0,st:{}};';
  await Promise.all([['5歳iPad', { width: 1080, height: 810 }], ['5歳スマホ', { width: 412, height: 780 }]].map(([n, vp]) => part(n, Y5, [], vp, async (p, snap) => {
    await p.evaluate(() => { const m = Chiisai.make; Chiisai.make = function () { return window.__x = m.apply(this, arguments); }; }); await mini(p); const lv0 = await p.evaluate(() => GameSave.load().then(v => JSON.stringify([v.hero.lv, v.friends])));
    await p.evaluate(() => { window.__p = null; Mini.now.opt.pay().then(r => { window.__p = r; }); }); await p.waitForSelector('.ov.qd .cho'); await p.waitForTimeout(500); await snap('_遊ぶ前'); is(n + ' メダルは4つ、字は かなだけ', await p.evaluate(() => [document.querySelectorAll('.mdlr i').length, /[一-龥]/.test(document.querySelector('.ov.qd').textContent)]), [4, false]);
    await e5(p, true); await p.waitForSelector('.ov.qd .cho'); await p.locator('.ov.qd [data-z]').click(); await p.click('.tcq [data-tb]'); await p.waitForFunction(() => window.__p !== null); is(n + ' もどると 始まらない', await p.evaluate(() => window.__p), false);
    await p.evaluate(() => { window.__p = null; Mini.now.opt.pay().then(r => { window.__p = r; }); }); await p.waitForSelector('.ov.qd .cho'); is(n + ' 続きから（1枚たまっている）', await p.locator('.mdlr i.on').count(), 1);
    for (const r of [false, false, false]) await e5(p, r); await p.waitForSelector('.ov.qd .cho'); is(n + ' 足りなければ、外れた分だけ もう一度', await p.evaluate(() => [window.__p, document.querySelectorAll('.mdlr i.on').length, document.querySelectorAll('.mdlr i.ng').length]), [null, 1, 0]);
    for (let i = 0; i < 3; i++) await e5(p, true); await p.waitForFunction(() => window.__p !== null); is(n + ' 合ったら始まる', await p.evaluate(() => [window.__p, document.querySelectorAll('.ov.qd').length]), [true, 0]);
    await p.evaluate(() => { const T = Clock; window.__a = Mini.now.opt.aida('shima'); window.__g = 0; const f = () => { if (__a.tick(0.5, true)) __g++; }; window.__f = f; }); is(n + ' すぐは出ない', await p.evaluate(() => { for (let i = 0; i < 100; i++) __f(); return __g; }), 0);
    await p.evaluate(() => { Clock.active += 91; for (let i = 0; i < 9; i++) __f(); }); await p.waitForSelector('.hkb.oki .hk-b'); is(n + ' 箱を置いて待つ間は、遊びが続く', await p.evaluate(() => [__a.on, document.querySelectorAll('.ov.qd').length]), [false, 0]); await p.waitForTimeout(3100); is(n + ' 遊びが止まっている間は、箱を隠す', await p.locator('.hk-b:visible').count(), 0); await p.evaluate(() => { __f(); }); await snap('_持って来る'); await p.evaluate(() => { document.querySelector('.hk-b').click(); __f(); }); await p.waitForSelector('.ov.qd .cho'); await p.waitForTimeout(400); await snap('_1問'); await e5(p, true); await p.waitForFunction(() => !__a.on); is(n + ' 解いた後は、また間があくまで出ない', await p.evaluate(() => { __g = 0; for (let i = 0; i < 100; i++) __f(); __a.end(); return __g; }), 0);
    await p.evaluate(() => { Clock.active += 30; window.__a = Mini.now.opt.aida('shima'); window.__r = 0; __a.now().then(r => { __r = r; }); }); await p.waitForSelector('.ov.qd .cho'); is(n + ' 進む所の1問は、すぐ出る（二重には出ない）', await p.evaluate(async () => [document.querySelectorAll('.hkb').length, await __a.now()]), [0, null]); await e5(p, true); await p.waitForFunction(() => window.__r !== 0); is(n + ' 進む所の1問の答え', await p.evaluate(() => { __a.tick(0.1, true); __a.end(); return __r; }), { ok: true });
    await p.waitForTimeout(500); const v = await p.evaluate(() => GameSave.load()); is(n + ' 遊んだ秒と答えた数が残る', Object.values(v.aida)[0].shima[1] >= 1 && Object.values(v.aida)[0].shima[0] >= 80, true); is(n + ' レベルは下がらず、仲間は そのまま', [v.hero.lv >= JSON.parse(lv0)[0], JSON.stringify(v.friends)], [true, JSON.stringify(JSON.parse(lv0)[1])]);
  })).concat([part('小2', 'v.pack={g:2,st:{}};v.hero.grade=2;', [PK], { width: 1080, height: 810 }, async (p, snap) => {
    await mini(p); const n0 = await p.evaluate(() => GameSave.load().then(v => v.ow ? v.ow.ok : 0)); await p.evaluate(() => { Clock.active += 200; window.__a = Mini.now.opt.aida('hosi'); window.__f = () => __a.tick(0.5, true); for (let i = 0; i < 90; i++) __f(); }); await p.waitForSelector('.ov.qd .qz'); await p.waitForTimeout(500); await snap('_1問'); is('小2は紙の問題', await p.evaluate(() => /＋|\+/.test(document.querySelector('.ov.qd').textContent)), true);
    await p.locator('.ov.qd [data-z]').first().click(); await p.click('.tcq [data-tb]'); await p.waitForFunction(() => !__a.on); is('もどっても、宿題は減らない', await p.evaluate(() => GameSave.load().then(v => v.ow ? v.ow.ok : 0)), n0);
    await p.evaluate(() => { for (let i = 0; i < 90; i++) __f(); }); await p.waitForSelector('.ov.qd .qz'); is('またすぐ来る', true, true);
    await p.locator('.ov.qd [data-z]').first().click(); await p.click('.tcq [data-tb]'); await p.waitForFunction(() => !__a.on); await p.evaluate(() => { window.__r = 0; __a.now().then(r => { __r = r; }); }); await p.waitForSelector('.ov.qd .qz'); await p.locator('.ov.qd [data-z]').first().click(); await p.click('.tcq [data-tb]'); await p.waitForFunction(() => window.__r !== 0); is('小2 進む所で もどると quit', await p.evaluate(() => __r), { quit: true });
  })]));
  await br.close(); sv.close(); console.log(ng ? 'NG ' + ng : 'OK'); process.exitCode = ng ? 1 : 0;
});
