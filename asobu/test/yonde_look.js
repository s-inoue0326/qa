// 「読んでから答える」（答えの札を伏せておく）の画面の点検。node asobu/test/yonde_look.js <qaフォルダ> <出力先>。SIZES=412x780,… で大きさを選べる
// 声：owaru＝読み終わりの知らせが来る、konai＝知らせが来ない（時間で開くはず）、oto0＝効果音を切っている、sawaru＝読んでいる途中でさわる、dame＝声が失敗する
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_yonde', bad = 0;
fs.mkdirSync(OUT, { recursive: true }); var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
var SIZE = (process.env.SIZES || '810x1010,1080x810,412x780').split(',');
function ng() { bad++; console.log.apply(console, ['NG'].concat([].slice.call(arguments))); }
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', br = await pw.chromium.launch();
  async function one(z, kind) {
    var w = +z.split('x')[0], h = +z.split('x')[1], nm = z + '_' + kind, cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await cx.newPage(), i; p.setDefaultTimeout(20000); var H = await require('./play.js')(p); p.on('pageerror', function (e) { ng(nm, e.message); });
    await p.addInitScript(function (k) { window.__said = []; var S = { getVoices: function () { return [{ lang: 'ja-JP' }]; }, cancel: function () {}, resume: function () {}, paused: false, speak: function (u) { __said.push(u.text); if (k !== 'konai') setTimeout(function () { if (k === 'dame') return u.onerror && u.onerror(); if (u.onend) u.onend(); }, k === 'dame' ? 10 : 1800); }, addEventListener: function () {} }; Object.defineProperty(window, 'speechSynthesis', { value: S }); }, kind);
    await p.goto(url); await p.waitForSelector('#go');
    await p.evaluate(async function (kind) { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5); s.hero.name = 'アオ'; s.hero.kind = 'boy'; s.hero.lv = 12; s.hero.w = 'w3'; s.friends = ['p1', 'k138']; s.friend = 'k138'; s.seen = { craft: 1, walk: 1, n2: 1, quiz: 1, type: 1, fuse: 1, def: 1 }; C.setMath(s, 1, 5); C.setKanji(s, 1, 0); C.setAns(s, 'step'); s.pack = { g: 2, st: {} }; s.opt.sound = kind !== 'oto0'; s.beaten = { e18: 1 }; s.clear = 2; s.run[2] = { i: 1, foes: ['e11', 'e18', 'e18'] }; delete s.pos; await GameSave.put(s); }, kind);
    await p.reload(); await p.click('#go'); await p.waitForTimeout(400); if (await p.locator('.skip').count()) await p.click('.skip'); await p.waitForSelector('#fd'); await p.waitForTimeout(500);
    await p.evaluate(async function () { var F = await (await fetch('data/field.json')).json(); window.__go = F.ev.filter(function (x) { return x.id === 'n3b'; })[0]; Clock.boost = 3; });
    for (var w0 = Date.now(); !await p.locator('.arena').count(); await p.waitForTimeout(200)) {
      if (Date.now() - w0 > 60000) { await p.screenshot({ path: OUT + '/' + nm + '_0.png' }); throw new Error('戦いに入れない'); }
      if (await p.locator('.talk').count()) await p.locator('.talk').click({ timeout: 500 }).catch(function () {});
      else await p.evaluate(function () { var e = window.__go, q = e.after || e.at; if (window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas && Walk.now.idle()) Walk.now.go(q[0], q[1], e); });
    }
    await p.evaluate(function () { Clock.boost = 1; });
    for (i = 0; i < 100 && !await p.locator('.cmd .g4 [data-q]').count(); i++) { if (await p.locator(".cmd [data-m]:not([disabled])").count()) await p.locator(".cmd [data-m]:not([disabled])").first().click({ timeout: 500 }).catch(function () {}); else if (await p.locator(".wr").count()) await H.write(); else if (await p.locator(".talk").count()) await p.locator(".talk").click({ timeout: 500 }).catch(function () {}); await p.waitForTimeout(200); }
    if (!await p.locator('.cmd.yom').count()) { ng(nm, '札が伏せられていない'); await p.screenshot({ path: OUT + '/' + nm + '_1.png' }); return cx.close(); }
    var t0 = Date.now(); await p.waitForTimeout(500); await p.screenshot({ path: OUT + '/' + nm + '_1.png' });
    var bt = await p.locator('.cmd .g4 button').first().boundingBox(); await p.mouse.click(bt.x + bt.width / 2, bt.y + bt.height / 2);   // 伏せている間に押しても、答えにならない（どの種類でも）
    if (kind === 'sawaru') for (i = 0; i < 6; i++) await p.mouse.click(bt.x + 8, bt.y + 8);
    if (!await p.locator('.cmd .g4 [data-q]').count() || await p.locator('.cmd .qn').count()) ng(nm, '伏せている間に答えになった');
    await p.waitForFunction(function () { return !document.querySelector('.cmd.yom'); }, null, { timeout: 12000 }).catch(function () { ng(nm, '開かない'); }); var sec = (Date.now() - t0) / 1000; await p.waitForTimeout(600); await p.screenshot({ path: OUT + '/' + nm + '_2.png' });
    var said = await p.evaluate(function () { return __said; }), q = await H.text('.cmd .qz'); console.log(nm, sec.toFixed(1) + '秒で開いた', '問題「' + q + '」', '声「' + said.join('／') + '」'); if (kind === 'oto0' && said.length) ng(nm, '音を切っているのに声'); if (sec < 1) ng(nm, '早すぎる'); if (sec > 9.6) ng(nm, '長すぎる');
    await H.quiz(); await p.waitForTimeout(300); if (!await p.locator('.cmd .hd').count()) ng(nm, '答えられない'); await cx.close();
  }
  for (var z of SIZE) for (var k of (process.env.KIND || 'owaru,konai,oto0,sawaru,dame').split(',')) await one(z, k).catch(function (e) { ng(z, k, e.message); });
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'yonde_look: OK'); process.exit(bad ? 1 : 0);
})();
