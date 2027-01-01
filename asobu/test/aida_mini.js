// 飛ぶ・ころがす遊び（グライダー・雪だるま）でも、90秒 問題が無ければ1問 来て、解いた後は同じ所から続くか。5・6さいの「つづきから」も見る。node asobu/test/aida_mini.js . [写真の置き場]   G=sora,yuki  WHO=5歳
require('./tobasu.js');   // 始まりの物語は、全部とばす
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
  const e5 = async (p, right) => {                 // 絵の問題を1つ解く。right＝1回目で合わせるか
    await p.waitForSelector('.ov.qd .cho button:not([disabled])'); await p.waitForTimeout(300);
    const k = await p.evaluate(() => { const S = window.__x; return S ? S.op.findIndex(o => o.a) : -1; }); if (!right) await p.locator('.ov.qd .cho button').nth(k ? 0 : 1).click();
    if (!right) await p.waitForFunction(() => { const b = [...document.querySelectorAll('.ov.qd .cho button')]; return b.some(x => x.disabled) && b.some(x => !x.disabled && x.onclick); }, null, { timeout: 20000 });
    await p.locator('.ov.qd .cho button').nth(k).click(); await p.waitForFunction(() => !document.querySelector('.ov.qd .cho'), null, { timeout: 8000 });
  };
  const Y5 = 'v.small={age:5,lv:{kazu:1,onaji:1,kotoba:1},n:0,adv:1};v.pack={g:0,st:{}};';
  const play = async (p, G) => { await p.evaluate(g => { Mini.now.opt.pay = null; delete Mini.SAN[g]; Mini.now.tobira(g); }, G); await p.waitForTimeout(400); await p.click('[data-g=' + G + ']'); for (let i = 0; i < 60; i++) { await p.waitForTimeout(600); const v = await p.evaluate(() => { const o = document.querySelector('.mi-ov'); if (o && o.querySelector('[data-new]')) return 'つづき'; if (!o && document.querySelector('.mi-ps') && Mini.now.st && Mini.now.G.mode() === 'play') return 'はじめ'; const b = document.querySelector('.an .go,.mi-ov [data-m="0"],.mi-ov .go'); if (b) b.click(); return 0; }); if (v) return v; } if (OUT) await p.screenshot({ path: OUT + '/x_' + G + '.png' }); return await p.evaluate(() => (Mini.now.G ? Mini.now.G.mode() : 'G無し') + ' ' + document.body.innerText.slice(0, 300)); };
  const at = p => p.evaluate(() => { const g = Mini.now.G, q = g.p || g.b; return [q.x, q.z, q.y || 0, q.yaw].map(v => Math.round(v * 100)); });
  for (const G of (process.env.G || 'sora,yuki').split(',')) for (const [n, set, packs] of [['5歳', Y5, []], ['小2', 'v.pack={g:2,st:{}};v.hero.grade=2;', [PK]]].filter(x => !process.env.WHO || x[0] === process.env.WHO)) await part(n + ' ' + G, set, packs, { width: 1024, height: 670 }, async (p, snap) => {
    await p.evaluate(() => { const m = Chiisai.make; Chiisai.make = function () { return window.__x = m.apply(this, arguments); }; }); await mini(p); const T = n + ' ' + G + ' '; { const r = await play(p, G); is(T + 'はじめ', r, 'はじめ'); if (r !== 'はじめ') return; }
    await p.waitForTimeout(4000); is(T + 'すぐは来ない', await p.locator('.hkb').count(), 0); 
    // 出てはいけない所では 出ない。15秒 何もしなければ 出る（ずっと来ない所を 作らない）。始めの20秒の猶予は 先に進めておく（猶予のせいで「出ない」にならないように）
    const put = (idle, fly, add) => p.evaluate(([idle, fly, add]) => { const g = Mini.now.G; Clock.active += add; for (let i = 0; i < 40 && !document.querySelector('.hkb'); i++) { if (g.b) { g.b.x = g.FIRE[0]; g.b.z = g.FIRE[1] + 1.2; g.b.vx = g.b.vz = 0; } else { g.p.z = fly && !idle ? -20 : -300; g.p.v = 0; g.p.te = 9; } g.W.idle = idle; g.tick(0.1); } return document.querySelectorAll('.hkb').length; }, [idle, fly, add || 0]);
    await p.evaluate(() => { for (let i = 0; i < 220; i++) Mini.now.G.tick(0.1); }); is(T + '答えたばかりなら 猶予の後も 来ない', await p.locator('.hkb').count(), 0);
    is(T + (G === 'sora' ? '始めの所では 出ない' : 'たき火のそばでは 出ない'), await put(0, true, 95), 0);
    is(T + (G === 'sora' ? '飛んでいる途中なら 出る' : '15秒 何も進まなければ、そこでも 出る'), await put(15.5, true), 1); await snap('_来た'); await p.evaluate(() => { const g = Mini.now.G; document.querySelector('.hk-b').click(); for (let i = 0; i < 60; i++) { g.W.idle = 16; g.tick(0.1); } }); const a = await at(p);
    await p.waitForSelector(n === '5歳' ? '.ov.qd .cho button:not([disabled])' : '.ov.qd .qz'); await p.waitForTimeout(900); await snap('_1問'); is(T + '問題の間は 止まっている', await at(p), a);
    if (n === '5歳') await e5(p, true); else { await p.locator('.ov.qd [data-z]').first().click(); await p.click('.tcq [data-tb]'); } await p.waitForFunction(() => !document.querySelector('.ov.qd') && !document.querySelector('.hkb')); const b = await at(p); is(T + '同じ所から続く', Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) < 60 && Math.abs(b[3] - a[3]) < 10, true); await p.waitForTimeout(1500); is(T + '遊びに もどる', await p.evaluate(() => [Mini.now.G.mode(), Mini.now.yaru()]), ['play', true]); await snap('_後');
    const w = await p.evaluate(() => { const g = Mini.now.G; if (g.b) return Mini.now.st.at; g.p.v = 0; g.p.te = 9; return new Promise(ok => { Mini.now.st.z = null; const f = () => Mini.now.st.z ? ok([Mini.now.st.x, 0, Mini.now.st.z]) : setTimeout(f, 100); f(); }); }); const st = await p.evaluate(() => JSON.stringify([Mini.now.st.i, Mini.now.st.q, Mini.now.st.n])); await p.click('.mi-bk'); await p.waitForTimeout(500); await p.evaluate(() => { const b = document.querySelector('.mi-ov [data-end]'); if (b) b.click(); }); await p.waitForTimeout(900); await snap('_もどる'); is(T + 'つづきからが出る', await play(p, G), 'つづき'); { const n = await p.evaluate(() => { const k = Mini.now.kept && Mini.now.kept.st; return k && (k.at || [k.x, 0, k.z]); }); if (n) w.splice(0, w.length, ...n); }   /* 出る時に いまの場所を 残し直すので、残った物と くらべる */ await p.evaluate(() => document.querySelector('.mi-ov .go').click()); await p.waitForFunction(() => Mini.now.G && Mini.now.st && Mini.now.G.mode() === 'play'); { const c = await at(p), k = G === 'sora' ? 2 : 1; is(T + '続きの場所', Math.hypot(c[0] - w[0] * 100, c[1] - w[k] * 100) < 100, true); } is(T + '続きの中身', await p.evaluate(() => JSON.stringify([Mini.now.st.i, Mini.now.st.q, Mini.now.st.n])), st);
    await p.evaluate(() => Mini.now.close()); await p.waitForTimeout(700); is(T + '遊んだ秒が残る', await p.evaluate(g => GameSave.load().then(v => Object.values(v.aida || {})[0][g][0] > 0), G), true);
  });
  await br.close(); sv.close(); console.log(ng ? 'NG ' + ng : 'OK'); process.exitCode = ng ? 1 : 0;
});
