// 遊びの途中の問題が出ている時も、「もどる」と、困った事を知らせる「！」が、指で本当に押せるか（本人 2026-12-29「戻るが押せないし、びっくりマークも押せません」）。node asobu/test/modoru_toi.js . [写真]   G=島などのid  WHO=5歳|小2  VP=1024x650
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
  const play = async (p, G) => { await p.evaluate(g => { Mini.now.opt.pay = null; delete Mini.SAN[g]; Mini.now.tobira(g); }, G); await p.waitForTimeout(400); await p.click('[data-g=' + G + ']'); for (let i = 0; i < 60; i++) { await p.waitForTimeout(600); const v = await p.evaluate(() => { const o = document.querySelector('.mi-ov'); if (o && o.querySelector('[data-new]')) return 'つづき'; if (!o && document.querySelector('.mi-ps') && Mini.now.st && Mini.now.G.mode() === 'play') return 'はじめ'; const b = document.querySelector('.qd .cho button:not([disabled]),.um-m [data-c="0"],.an .go,.mi-ov [data-m="0"],.mi-ov .go'); if (b) b.click(); return 0; }); if (v) return v; } if (OUT) await p.screenshot({ path: OUT + '/x_' + G + '.png' }); return await p.evaluate(() => (Mini.now.G ? Mini.now.G.mode() : 'G無し') + ' ' + document.body.innerText.slice(0, 300)); };
  const at = p => p.evaluate(() => { const g = Mini.now.G, q = g.p || g.b; return [q.x, q.z, q.y || 0, q.yaw].map(v => Math.round(v * 100)); });
  const V = (process.env.VP || '1024x650').split('x');
  // 指の下に いちばん上で見えている物が、その物か（ふさがれていれば、ふさいでいる物の名前）
  const hit = (p, q) => p.evaluate(q => { const b = [...document.querySelectorAll(q)].filter(x => x.getBoundingClientRect().width && getComputedStyle(x).visibility !== 'hidden')[0]; if (!b) return null; const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, e = document.elementFromPoint(x, y); return { x, y, ok: b.contains(e), by: e && e.className }; }, q);
  const tap = async (p, q) => { const h = await hit(p, q); if (!h) return 'なし'; await p.touchscreen.tap(h.x, h.y); await p.waitForTimeout(500); return h.ok ? 'ok' : 'ふさぐ ' + h.by; };
  await Promise.all((process.env.G || 'shima,umi,yuki').split(',').flatMap(G => [['5歳', Y5 + 'v.mz={n:0,y:-1,d:0};', []], ['小2', 'v.pack={g:2,st:{}};v.hero.grade=2;v.mz={n:0,y:-1,d:0};', [PK]]].filter(x => !process.env.WHO || x[0] === process.env.WHO).map(([n, set, packs]) => part(n + ' ' + G, set, packs, { width: +V[0], height: +V[1] }, async (p, snap) => {
    const T = n + ' ' + G + ' '; p.setDefaultTimeout(60000);
    await p.route('**/data/rules.json*', r => r.fulfill({ contentType: 'application/json', body: fs.readFileSync(path.join(R, 'asobu/data/rules.json'), 'utf8').replace(/"sec": 90, "grace": 20(.*?)"oki": 15(.*?)"modoru": 60/, '"sec": 8, "grace": 6$1"oki": 1$2"modoru": 3') }));
    await p.evaluate(a => Hikae.put('link', { api: a, key: 'x' }), u + 'relay'); await p.goto('about:blank'); await p.goto(u); await p.waitForSelector('#go', { state: 'attached' }); await p.waitForTimeout(1500);
    await mini(p); await p.evaluate(() => { const o = Mini.now.opt, f = o.aida, d = Mezura.deru; o.aida = id => window.__AI = f(id); Mezura.deru = (s, r) => { window.__M = s; return d(s, r); }; }); { const r = await play(p, G); is(T + 'はじめ', r, 'はじめ'); if (r !== 'はじめ') return; }
    // 宝箱が来るまでは、出てよい場所に置く（飛ぶ・ころがす遊びは、止まっていれば出る）
    // めずらしい宝箱（js/mezura.js）を出して、つかまえて「あける」。走れる広さが無い所なら、近くの広い所へ動かす
    const toi = async () => {
      await p.evaluate(() => { const B0 = __AI.basho(), x0 = B0 && B0.p.x, z0 = B0 && B0.p.z; let n = 0; clearInterval(window.__iw); window.__iw = setInterval(() => { const B = __AI.basho(), g = Mini.now.G; if (g && g.W) g.W.idle = 16; if (__AI.mz.ko) return clearInterval(__iw); __AI.mz.now(); if (!B || ++n < 25) return; if (n % 5) return; const q = B.p; for (let i = 0; i < 40; i++) { const x = x0 + (Math.random() - 0.5) * 30, z = z0 + (Math.random() - 0.5) * 30, u = q.under(x, q.y + 2, z, 6); if (u != null && q.free(x, u + 0.05, z)) { q.x = x; q.z = z; q.y = u; break; } } }, 200); });
      await p.waitForFunction(() => { const k = __AI.mz.ko; return k && !k.only; }); await p.evaluate(() => __AI.mz.ko.set('tukamari')); await p.waitForSelector('.ov .mzp'); await p.waitForTimeout(900); await p.locator('.ov [data-i="0"]').last().click(); await p.waitForSelector('.ov.qd .cho button, .ov.qd .qz');
    };
    const mon = () => p.evaluate(() => { const o = document.querySelector('.ov.qd').cloneNode(true); o.querySelectorAll('rt').forEach(e => e.remove()); const q = o.querySelector('.qz'), c = [...o.querySelectorAll('.cho button')].map(b => (b.querySelector('img') ? b.querySelector('img').getAttribute('src') : '') + b.textContent.trim()).sort(); return JSON.stringify([q ? q.textContent.trim() : '', c]); });
    await toi(); await p.waitForTimeout(1300); await snap('_1問'); const m1 = await mon();
    is(T + '手本の絵は かくれる', await p.evaluate(() => [...document.querySelectorAll('.ar-l')].filter(x => getComputedStyle(x).visibility !== 'hidden').length), 0);
    is(T + '「！」が 指の下にある', await tap(p, '.hkn'), 'ok'); is(T + '「！」で 聞く板が出る', await p.locator('.hko .hkc button').count() > 0, true); await snap('_2びっくり'); await p.touchscreen.tap(...Object.values(await p.locator('.hkx').boundingBox()).slice(0, 2).map(x => x + 12)); await p.waitForTimeout(500); is(T + '板を閉じても 問題は残る', await p.evaluate(() => [!!document.querySelector('.hko'), !!document.querySelector('.ov.qd')]), [false, true]);
    const fuda = async w => { is(T + w + '：「もどる？」が 見えて押せる', ((await hit(p, '.tcq [data-tb]')) || {}).ok, true); };
    is(T + '幕の下に「もどる」を見せない', await hit(p, '.mi-bk'), null); is(T + 'ホームは 押せる', ((await hit(p, '#end')) || {}).ok, true);
    await p.touchscreen.tap(+V[0] / 2, 3); await p.waitForTimeout(300); is(T + 'ボタンの無い所を さわっても 出ない', await p.locator('.tcq').count(), 0);
    is(T + '箱の中のもどる', await tap(p, '.ov.qd [data-z]'), 'ok'); await fuda('箱の中のもどる'); is(T + 'もどる', await tap(p, '.tcq [data-tb]'), 'ok');
    await p.waitForFunction(() => !document.querySelector('.ov.qd') && !document.querySelector('.tcq'), null, { timeout: 8000 }); await p.waitForTimeout(1500); await snap('_4後'); is(T + '遊びに もどる', await p.evaluate(() => Mini.now.G.mode()), 'play');
    if (n !== '小2') return;   // 5歳の絵の問題は、前から毎回 新しい問題（続きを残すのは、紙の問題だけ）
    await p.waitForFunction(() => !__AI.mz.ko); await p.evaluate(() => { window.__M.mz = { n: 0, y: -1, d: 0 }; }); await toi(); await p.waitForTimeout(1300); await snap('_5また'); is(T + 'もどった後の宝箱も、同じ問題の続き', await mon(), m1);
  }))));
  await br.close(); sv.close(); console.log(ng ? 'NG ' + ng : 'OK'); process.exitCode = ng ? 1 : 0;
});
