// 遊ぶ前の問題の合格（1回目で2問以上）・やり直し・計算メモに書くまで答えを受け付けない決まり（README「遊ぶ前の合格」）
//   node asobu/test/goukaku.js . [写真の置き場]
require('./wakaru.js');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], Pack = require('../js/pack.js');
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }, D = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), N = D.slice(2).replace(/-/g, '');
let ng = 0; const is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) ng++; console.log(ok ? 'ok' : 'NG', n, ok ? '' : JSON.stringify(a) + ' ← ' + JSON.stringify(b)); };
// ---- 書く計算の見分け・やさしい問題 ----
is('書いてから答える計算', ['23 ＋ 45 は？', '123 ＋ 4 は？', '12 × 34 ＝ □', '305 − 128 は？', '23 ＋ 4 は？', '6 × 7 は？', '「山」の よみは？', '12人と 34人で 何人？'].map(q => Pack.hissan({ q })), [true, true, true, true, false, false, false, false]);
{ let bad = 0; for (let i = 0; i < 2000; i++) { const q = ['23 ＋ 45 は？', '72 − 38 は？', '12 × 34 ＝ □', '96 ÷ 12 は？'][i % 4], x = Pack.easy({ k: 'a:0', q }, Math.random); if (!x || Pack.calc([x.q, x.a]) !== true || new Set(x.c).size !== 4 || !x.c.includes(x.a) || x.q.match(/\d+/g).some(v => +v > 15)) bad++; } is('やさしい問題が正しい', [bad, Pack.easy({ k: 'a', q: '「山」の よみは？' }, Math.random)], [0, null]); }
// ---- 画面 ----
const PK = { id: 't' + N + '0000ab', d: D, g: 2, t: 'たし算', q: Array.from({ length: 12 }, (_, i) => { const a = 24 + i % 6 + 10 * (i > 5); return [a + ' ＋ 47 は？', String(a + 47), String(a + 46), String(a + 57), 'たす。']; }) };
const EH = { id: 't' + N + '0000ac', d: D, g: 2, t: 'ことば', q: Array.from({ length: 12 }, (_, i) => [(i + 1) + 'ばんの はこの 中は どれ？', 'ほ' + 'あいうえおかきくけこさし'[i], 'ま' + i, 'み' + i, 'むずかしい。']) };
const sv = http.createServer((q, r) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TY[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
sv.once('listening', async () => {
  const u = 'http://127.0.0.1:' + sv.address().port + '/asobu/', br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const part = async (n, w, h, pk, set, f) => {
    const cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true, timezoneId: 'Asia/Tokyo' }), p = await cx.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', e => { ng++; console.log('ERR', n, e.message); });
    await p.addInitScript(ids => { try { localStorage.setItem('densetsu', JSON.stringify(Object.fromEntries(ids.map(k => [k, 1])))); } catch (e) {} }, Object.keys(require('../js/densetsu.js').all));
    await cx.route('https://raw.githubusercontent.com/**', r => r.fulfill({ json: { v: 1, packs: [pk] }, headers: { 'Access-Control-Allow-Origin': '*' } }));
    const X = {
      snap: async t => { if (OUT) await p.screenshot({ path: path.join(OUT, n + '_' + t + '.png') }); },
      tx: q => p.evaluate(q => { const e = document.querySelector(q); if (!e) return ''; const c = e.cloneNode(true); c.querySelectorAll('rt').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); }, q),
      out: () => p.evaluate(() => [].filter.call(document.querySelectorAll('.ov.qd button,.ov.qd .qz,.ov.qd .urg,.ov.qd .qs>*,.mdlr i'), e => { if (!e.offsetParent) return false; const r = e.getBoundingClientRect(); return r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1 || r.top < -1; }).map(e => e.className + '|' + e.textContent.slice(0, 8))),
      md: () => p.evaluate(() => [].map.call(document.querySelectorAll('.lk.mdlr i'), e => e.className || '-').join(' ')),
      at: () => p.evaluate(() => { const v = Tochu.get('mini'); return v ? (v.rd || 0) + ':' + v.n : ''; }),
      start: async () => {   // ゲームセンターの「ぼうけん アイランド」を選び、問題が出る所まで
        await p.goto('about:blank'); await p.goto(u); await p.waitForSelector('#go', { state: 'attached' }); await p.waitForTimeout(1500); await p.evaluate(() => document.querySelector('#go').click()); await p.click('#ag', { timeout: 2500 }).catch(() => {});
        if (!await p.waitForSelector('.mi-hub', { timeout: 2500 }).catch(() => null)) { await p.waitForFunction(() => window.Walk && Walk.now && document.querySelector('#fd')); await p.evaluate(async () => { const F = await fetch('data/field.json').then(r => r.json()), e = F.ev.find(x => x.kind === 'mini'); Walk.now.go(e.at[0], e.at[1] + 1, e); Clock.boost = 6; }); await p.waitForSelector('.mi-hub', { timeout: 40000 }); await p.evaluate(() => { Clock.boost = 1; }); }
        await p.waitForTimeout(500); await p.evaluate(() => Mini.now.tobira('shima')); await p.click('[data-g=shima]'); await p.waitForTimeout(700); await p.evaluate(() => { const b = document.querySelector('.mi-ov .an .go'); if (b) b.click(); }); await p.waitForSelector('.ov.qd .cmd .hd', { timeout: 30000 }); await p.waitForTimeout(500);
      },
      put: async a => {      // 答えを入れる（数字のボタンか、選ぶボタン）
        await p.waitForFunction(() => document.querySelector('.ov.qd .cmd') && !document.querySelector('.ov.qd .hold')); if (!await p.locator('.ov.qd .kyp').count()) return p.locator('.ov.qd [data-q="' + a + '"]').click(); for (let i = 0; i < 5 && await p.evaluate(() => /\d/.test([].map.call(document.querySelectorAll('.ov.qd [data-f],.ov.qd .hsn .a'), b => b.textContent).join(''))); i++) await p.locator('.ov.qd [data-y="消す"]').click(); for (const d of (await p.locator('.ov.qd .hsn').count() ? a.split('').reverse() : a.split('')).concat('決定')) await p.locator('.ov.qd [data-y="' + d + '"]').click();
      },
      memo: async () => { if (!await p.locator('.mm.op').count()) await p.click('.mm [data-m=p]'); await p.waitForTimeout(200); const b = await p.locator('.mm .mp').boundingBox(); for (const x of [30, 60]) { await p.mouse.move(b.x + x, b.y + 30); await p.mouse.down(); await p.mouse.move(b.x + x + 15, b.y + 60, { steps: 4 }); await p.mouse.move(b.x + x - 5, b.y + 80, { steps: 4 }); await p.mouse.up(); } await p.waitForTimeout(150); },
      ans: q => { const m = q.match(/(\d+) ([＋−]) (\d+)/); return m ? String(+m[1] + +m[3]) : 'ほ' + 'あいうえおかきくけこさし'[parseInt(q) - 1]; },
      // 1問を終わらせる。ok＝1回目で合わせる
      one: async ok => {
        for (let i = 0; i < 40 && !await p.locator('.ov.qd [data-q],.ov.qd .kyp').count(); i++) { await p.evaluate(() => { const b = [].filter.call(document.querySelectorAll('.ov.qd button'), b => { b = b.cloneNode(true); b.querySelectorAll('rt').forEach(x => x.remove()); return /つぎは/.test(b.textContent); })[0]; if (b) b.click(); }); await p.waitForTimeout(250); }
        await p.waitForSelector('.ov.qd [data-q],.ov.qd .kyp', { state: 'attached' }); await p.waitForTimeout(350); const q = await X.tx('.ov.qd .qz'), a = X.ans(q), need = /＋/.test(q) && q.match(/\d+/g).join('').length >= 4 && !X.free; if (need) await X.memo(); const m0 = await X.at();
        if (!ok) { await X.put(/^\d/.test(a) ? '1' : await p.evaluate(a => [].map.call(document.querySelectorAll('.ov.qd [data-q]'), b => b.dataset.q).find(v => v !== a), a)); await p.waitForTimeout(500); }
        for (let t = Date.now(); Date.now() - t < 40000;) { const c = await p.evaluate(() => { const o = document.querySelector('.ov.qd'); if (!o) return 0; if (o.querySelector('.hold')) return 1; const n = o.querySelector('[data-n]'); if (n) { n.click(); return 1; } return o.querySelector('.kyp') || o.querySelector('[data-q]:not([disabled])') ? 2 : 1; }); if (!c) break; if (await X.at() !== m0) break; if (c === 2) await X.put(a).catch(() => {}); await p.waitForTimeout(250); }
        await p.waitForFunction(q => { const z = document.querySelector('.ov.qd .qz'), h = document.querySelector('.ov.qd .hd'); return !document.querySelector('.ov.qd') || document.querySelector('.ov.qd .wz') || document.querySelector('.ov.qd [data-n]') || z && !/^(正解|できた)！/.test(z.textContent) && !/メダルを|^できた/.test(h.textContent); }, q); return q;
      }
    };
    try {
      await p.goto(u); await p.waitForSelector('#go', { state: 'attached' }); await p.evaluate(async ([set, D, id]) => { const j = f => fetch(f).then(r => r.json()), C = GameCore.make(await j('data/rules.json'), GameRules, await j('data/town.json'), QuizKyouka), v = C.newSave(5); v.hero.name = 'アオ'; v.hero.grade = 2; v.hero.lv = 9; v.friend = 'p1'; v.friends = ['p1']; v.seen = { intro: 1, walk: 1, adv: 1, craft: 1, quiz: 1, def: 1 }; v.pack = { g: 2, st: {} }; v.pos = [21, 47]; v.told = 1; v.gate = 1; v.clear = 9; v.hero.won = 1; v.ended = 1; v.opt.sound = false; v.km = { d: D }; v.pack.own = { [id]: 5 }; new Function('v', set)(v); await GameSave.put(v); }, [set, D, pk.id]); await f(p, X);
    } catch (e) { ng++; console.log('NG', n, (e.stack || '').split('\n').slice(0, 5).join(' ')); await X.snap('_NG'); } await cx.close();
  };
  const isl = p => p.waitForFunction(() => window.Mini && Mini.now && Mini.now.id === 'shima', null, { timeout: 60000 }).then(() => true, () => false);
  const calc = (n, w, h) => part(n, w, h, PK, '', async (p, X) => {
    await X.start(); is(n + ' 何問で始まるかを言う', /2問 正解したら/.test(await X.tx('.lk.mdlr')), true); const q = await X.tx('.ov.qd .qz'); await X.put(X.ans(q)); await p.waitForTimeout(500); is(n + ' うながす文とメダルが見える', await p.evaluate(() => [document.querySelector('.urg').offsetHeight > 10, [].every.call(document.querySelectorAll('.mdlr i'), e => e.offsetWidth > 20)]), [true, true]); is(n + ' 書かずに答えても、受け付けない・まちがいにしない', [await X.tx('.ov.qd .qz') === q, /メモに/.test(await X.tx('.ov.qd .urg')), await p.evaluate(() => Tochu.get('mini').w), await p.evaluate(() => [].map.call(document.querySelectorAll('.ov.qd .hsn .a'), b => b.textContent).join(''))], [true, true, 0, X.ans(q)]);
     is(n + ' うながす画面が全部見える', await X.out(), []); await X.snap('1うながす'); if (!await p.locator('.mm.op').count()) await p.click('.mm [data-m=p]'); await p.waitForTimeout(300); { const b = await p.locator('.mm .mp').boundingBox(); await p.mouse.move(b.x + 30, b.y + 30); await p.mouse.down(); await p.mouse.move(b.x + 80, b.y + 32, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(150); await p.locator('.ov.qd [data-y="決定"]').click(); await p.waitForTimeout(500); is(n + ' 線を1本引いただけでは通らない', [await X.tx('.ov.qd .qz') === q, await X.md(), await p.evaluate(() => Memo.now.l.length)], [true, '- - - -', 1]); }
    await X.one(true); is(n + ' 書いたら答えられる', await X.md(), 'on - - -'); await X.one(false); await X.one(false); await X.one(false); await p.waitForTimeout(300); is(n + ' 1問だけなら、始まらない', [await X.md(), /1回目で 合ったのは 1問/.test(await X.tx('.ov.qd .qz'))], ['on ng ng ng', true]); is(n + ' もう少しの画面', await X.out(), []); is(n + ' ボタンが重ならない1', await p.evaluate(() => { const a = document.querySelector('.ov.qd [data-n]').getBoundingClientRect(), b = document.querySelector('.ov.qd [data-z]').getBoundingClientRect(); return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }), false); await X.snap('2もう少し');
    await p.click('.ov.qd [data-n]'); await p.waitForTimeout(300); is(n + ' 考え方を先に見せる', [/考え方/.test(await X.tx('.ov.qd .hd')), /答えは/.test(await X.tx('.ov.qd .qs'))], [true, true]); is(n + ' 考え方の画面', await X.out(), []); is(n + ' ボタンが重ならない2', await p.evaluate(() => { const a = document.querySelector('.ov.qd [data-n]').getBoundingClientRect(), b = document.querySelector('.ov.qd [data-z]').getBoundingClientRect(); return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }), false); await X.snap('3考え方'); await p.click('.ov.qd [data-n]'); await p.waitForSelector('.ov.qd .kyp'); is(n + ' 数字を変えて出す', PK.q.some(v => v[0] === '' + q), true); const q2 = await X.one(true); is(n + ' やり直しで1枚ふえる', await X.md(), 'on on ng ng');
    if (w > 1000) { await p.waitForTimeout(400); await X.start(); is(n + ' 開き直しても、やり直しの続きから', [await X.md(), await p.evaluate(() => Tochu.get('mini').rd)], ['on on ng ng', 1]); }
    for (let i = 0; i < 2; i++) { if (await p.locator('.ov.qd [data-n]').count()) await p.click('.ov.qd [data-n]'); await X.one(i === 0); } is(n + ' 2問以上になったら始まる', [await isl(p), await p.evaluate(() => Tochu.get('mini'))], [true, null]);
  });
  // PART=1（iPadの大きさ）・PART=2（スマホの大きさ・ずっと外す・大人が切った時）で分けて流せる
  // メモが要る計算：足し算・引き算・かけ算・わり算の全部で、2けたどうし・3けたと1けた から
  const H = require('../js/pack.js').hissan, hs = l => l.filter(q => H({ q })); const yes = ['467 × 9は？', '497×7は？', '467×9', '467×9を 計算《けいさん》しよう。', '筆算で 計算しよう。46×23', '523 − 8は？', '312 ＋ 5は？', '816 ÷ 4は？', '96 ÷ 12は？', '21 ＋ 41 ＝ □'], no = ['46 − 8は？', '23 × 4は？', '7 × 8は？', '467×9に なる 文は どれ？', '25＋37＋4は？'];
  is('4つの計算の全部で、メモが要る', hs(yes), yes); is('小さい計算と文は、メモが要らない', hs(no), []);
  const P = process.env.PART; if (P !== '2') await Promise.all([calc('1080x700', 1080, 700), calc('810x1000', 810, 1000)]);
  if (P !== '1') await Promise.all([
    // 選ぶ問題で、ずっと外す：2回やり直した後、やさしい問題（2つから選ぶ）で通る
    part('ずっと外す', 390, 760, EH, '', async (p, X) => { X.free = 1; await X.start(); for (let i = 0; i < 4; i++) await X.one(false); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { if (!i) await p.click('.ov.qd [data-n]'); if (!i && !r) await X.snap('考え方'); await p.waitForTimeout(200); await p.click('.ov.qd [data-n]'); await p.waitForSelector('.ov.qd [data-q]'); if (r === 2 && !i) { is('最後は2つから選ぶ', await p.locator('.ov.qd [data-q]').count(), 2); await X.snap('やさしい'); } await X.one(false); } is('いつまでも遊べない形にはしない', await isl(p), true); }),
    calc('915x412', 915, 412),
    part('大人が切った時', 915, 412, PK, 'v.opt.nokaku=true;', async (p, X) => { X.free = 1; await X.start(); for (let i = 0; i < 4; i++) { if (i === 1) await X.snap('問題'); await X.one(i > 1); } is('書かなくても答えられる・2問で始まる', await isl(p), true); })
  ]);
  await br.close(); sv.close(); console.log(ng ? 'NG ' + ng : 'OK'); process.exit(ng ? 1 : 0);
});
