// 「つづきから」の穴：面の読みこみ中に もどっても 続きと まだ渡していない分が 消えない・もう1つの画面で終えた回が 生き返らない（Astra3 2026-12-31）
//   node asobu/mini/test/tsuzuki_ana.js . [写真の置き場]
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3]; let ng = 0; const is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) ng++; console.log(ok ? 'ok' : 'NG', n, ok ? '' : JSON.stringify(a) + ' ← ' + JSON.stringify(b)); };
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const sv = http.createServer((q, r) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TY[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
sv.once('listening', async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await br.newContext({ viewport: { width: 1024, height: 748 }, hasTouch: true, timezoneId: 'Asia/Tokyo' })).newPage(); p.setDefaultTimeout(25000); p.on('pageerror', e => { ng++; console.log('ERR', e.message); });
  const url = 'http://127.0.0.1:' + sv.address().port + '/asobu/mini/', matu = ms => p.waitForTimeout(ms);
  // 本編と同じ形の noko（_sumi＝終わりまで遊んだ回の番号）。__box は 2つの画面で 同じ物を見ているつもり
  const go = f => p.evaluate(f => { window.__box = window.__box || { a: {}, s: [] }; window.__got = []; if (Mini.now) Mini.now.close(); Mini.open({ small: false, grade: 2, from: f, noko: { get: id => __box.a[id] || null, put: (id, f) => { __box.a[id] = JSON.parse(JSON.stringify(f)); }, del: (id, u) => { delete __box.a[id]; if (u) __box.s.push(u); }, sunda: u => __box.s.indexOf(u) >= 0 }, onResult: r => { __got.push([r.right, r.pre]); return ''; } }); }, f), box = () => p.evaluate(() => { const f = __box.a.yuki; return f ? { right: f.right, paid: f.paid, n: f.n, st: JSON.stringify(f.st) } : null; }), got = () => p.evaluate(() => __got);
  const kesu = () => p.evaluate(() => { __box.a = {}; }), osoi = () => p.evaluate(() => { const G = Mini.now.G, m = G.men; G.men = (a, i) => new Promise(r => setTimeout(r, 3000)).then(() => m(a, i)); }), tuduki = async () => { await p.waitForSelector('.mi-ov [data-new]'); await matu(700); };
  try {
    await p.goto(url); await p.waitForFunction(() => window.Mini); await go(null); await p.waitForSelector('.mi-hub'); await p.evaluate(() => { Mini.now.tobira('yuki'); [...document.querySelectorAll('[data-g="yuki"]')].find(b => b.offsetParent).click(); });
    for (let i = 0; i < 60 && !await p.evaluate(() => Mini.now.yaru() && !!Mini.now.st); i++) { await p.evaluate(() => { const b = document.querySelector('.an .go') || document.querySelector('.mi-ov [data-m="0"]') || document.querySelector('.mi-ov .nx') || document.querySelector('.mi-ov .go'); if (b) b.click(); }); await matu(300); }
    const f = await p.evaluate(() => JSON.parse(JSON.stringify(Mini.now.snap()))); is('回の番号が ある', !!(f && f.u), true); f.right = 3; f.paid = 2; f.n = 0; const st = JSON.stringify(f.st);

    await go(f); await tuduki(); await kesu(); await p.click('.mi-bk'); await p.waitForFunction(() => !Mini.now.id); is('読み直した後、「つづきから／はじめから」で もどる：続きと 渡していない分が 残る', await box(), { right: 3, paid: 2, n: 0, st }); is('　まだ渡していない', await got(), []);

    await go(f); await tuduki(); await kesu(); await osoi(); await p.click('.mi-ov .go'); await matu(700); is('（面の 読みこみ中）', await p.evaluate(() => !Mini.now.yaru() || !!document.querySelector('.mi-load').offsetParent), true); await p.click('.mi-bk'); await matu(600);
    is('面の 読みこみ中に もどる：1回だけ 渡して 続きが 残る', [await got(), await box()], [[[3, 2]], { right: 0, paid: 5, n: 0, st }]); await matu(3000); is('　後から 動き出さない', await p.evaluate(() => [Mini.now.id, Mini.now.yaru()]), [null, false]);

    await go(f); await tuduki(); await p.click('.mi-ov .go'); await p.waitForFunction(() => Mini.now.yaru() && Mini.now.st); await matu(400); is('つづきから：同じ回の 番号', await p.evaluate(() => Mini.now.snap().u), f.u);
    await kesu(); await p.evaluate(u => { __box.s.push(u); }, f.u);   // もう1つの画面で 終わりまで遊んだ
    is('もう1つの画面で 終えた回：数は 0・置き直さない', await p.evaluate(() => [Mini.now.sofar(), Mini.now.noko(), !!__box.a.yuki]), [0, false, false]); await p.evaluate(() => Mini.now.kiri(true)); await matu(400); is('　もどっても 二重に 渡さない', [await got(), await box()], [[], null]);

    await p.evaluate(() => { __box.s = []; }); await go(f); await tuduki(); await p.click('.mi-ov [data-new]'); await matu(300); is('「はじめから」：前の回は 終わり', await p.evaluate(() => __box.s), [f.u]);
  } catch (e) { ng++; console.log('NG', e.message.split('\n')[0]); if (OUT) await p.screenshot({ path: path.join(OUT, 'NG.png') }); }
  await br.close(); sv.close(); console.log(ng ? 'NG ' + ng : 'すべてok'); process.exit(ng ? 1 : 0);
});
