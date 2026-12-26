// node asobu/test/bunseki_look.js <qaフォルダ> <出力先> … ステータスの「学びの力」と、おうちの方への「弱点の分析」を、作った記録で開いて写真を撮る
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_bunseki', bad = 0; fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
function ok(k, c, x) { if (!c) bad++; console.log(c ? 'ok' : 'NG', k, c ? '' : x); }
(async function () {
  var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }); await new Promise(function (k) { srv.listen(0, k); });
  var br = await pw.chromium.launch({ executablePath: process.env.CHROME || undefined });
  for (var z of [['iPad縦', 768, 1024], ['iPad横', 1024, 768], ['スマホ', 390, 844]].filter(function (x) { return !process.argv[4] || x[0] === process.argv[4]; })) {
    var cx = await br.newContext({ viewport: { width: z[1], height: z[2] }, hasTouch: true }), p = await cx.newPage(); p.setDefaultTimeout(10000); p.on('pageerror', function (e) { bad++; console.log('ERR', e.message); });
    var talk = async function () { await p.waitForTimeout(250); while (await p.locator('.talk').count()) { await p.waitForTimeout(270); await p.locator('.talk').click({ timeout: 1500 }).catch(function () {}); } await p.waitForTimeout(250); if (await p.locator('.egs').count()) { await p.locator('.egs .row button').first().click(); await p.waitForTimeout(150); } if (await p.locator('.ov').count() && /レベル \d+になった/.test(await p.textContent('.ov'))) await p.locator('.ov .go').click(); };
    var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/'; await p.goto(url); await p.click('#go'); await p.waitForSelector('.story'); await p.waitForTimeout(300); await p.locator('.story .talk').click(); await p.click('.skip'); await p.click('#kok'); await p.locator('.list button').nth(1).click(); await p.click('[data-k=ア]'); await p.click('[data-a=ok]'); await p.click('[data-f=p1]'); await p.click('#ok'); await p.waitForSelector('#fd'); await talk();
    var enter = async function () { await p.reload(); await p.click('#go'); await p.waitForTimeout(400); await p.waitForSelector('#fd'); await p.waitForTimeout(500); await talk(); };
    await p.evaluate(async function () { var s = await GameSave.load(); s.clear = 4; s.pos = [20, 38]; s.hurt = {}; await GameSave.put(s); }); await enter();
    var open = async function (k) { await p.evaluate(function () { var b = document.querySelector('#stt') || document.querySelector('#st'); if (b) b.click(); }); await p.waitForSelector('#lp', { timeout: 5000 }); await p.waitForTimeout(500); await p.screenshot({ path: OUT + '/' + z[0] + k + '.jpg', type: 'jpeg', fullPage: false }); return p.locator('#lp').innerText(); };
    ok(z[0] + ' 記録なしの言葉', /もう/.test(await open('_1記録なし')), 0);
    await p.evaluate(async function () {           // 14日分。くり下がりは苦手、九九は伸びた
      await Kiroku.clear(GameSave.id()); var r = GameRules.rng(7), P = { 3: 0.95, 4: 0.45, 6: 0.7, 9: 0, 21: 0.8, 31: 0.6, 28: 0.75, 19: 0.65 }, W = [], K = GameSave.id();
      for (var d = 13; d >= 0; d--) { var t = new Date(); t.setDate(t.getDate() - d); var day = t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2);
        Object.keys(P).forEach(function (k) { for (var j = 0; j < 2; j++) { var x = Quiz.make(+k, r), pr = +k === 9 ? 0.3 + (13 - d) * 0.05 : P[k], o = { st: +k, x: x, sec: 3 + r() * 9 }, e = null; if (r() > pr) e = Kiroku.ans(e, K, day, o, x.c.filter(function (c) { return c !== x.a; })[0]); Kiroku.ans(e, K, day, o, null); } });
        for (var m = 0; m < 3; m++) Kiroku.kanji(K, day, { k: '山川空'[m], pre: '', yomi: 'やま', post: '' }, { g: r() < 0.8 ? 'good' : 'miss' }, false); 
        if (d % 5 === 0) { var y = Quiz.again(4, '13-7', r); if (y) { var q = Kiroku.ans(null, K, day, { st: 4, x: y, sec: 8 }, y.c.filter(function (c) { return c !== y.a; })[0]); } } }
      await new Promise(function (k) { setTimeout(k, 500); });
    });
    await enter(); var t = await open('_2学びの力'); ok(z[0] + ' のびた・次はここ', /のびた/.test(t) && /練習|れんしゅう/.test(t) && (await p.locator('#lp .lpt').count()) === 3, t); ok(z[0] + ' 学年を出さない', !/\d年/.test(t), t);
    var over = await p.evaluate(function () { return [].filter.call(document.querySelectorAll('#lp *'), function (e) { var r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1; }).length; }); ok(z[0] + ' はみ出しなし', !over, over);
    if (await p.evaluate(function () { return document.querySelector('.scr').scrollHeight > document.querySelector('.scr').clientHeight + 40; })) { await p.evaluate(function () { document.querySelector('#lp').scrollIntoView(); }); await p.waitForTimeout(200); await p.screenshot({ path: OUT + '/' + z[0] + '_2b.jpg', type: 'jpeg' }); }
    await p.click('#bk'); await p.waitForSelector('#set'); await p.click('#set'); await p.click('#ad'); await p.waitForSelector('#wk table'); await p.evaluate(function () { document.querySelector('#wk').scrollIntoView(); }); await p.waitForTimeout(300); await p.screenshot({ path: OUT + '/' + z[0] + '_3おうちの方へ.jpg', type: 'jpeg' });
    var w = await p.locator('#wk').innerText(); ok(z[0] + ' 弱点の表と くり返し', /2回以上/.test(w) && /にがてな順/.test(w), w); await p.evaluate(function () { document.querySelector('#wk .wkl').scrollIntoView(); }); await p.waitForTimeout(200); await p.screenshot({ path: OUT + '/' + z[0] + '_4くり返し.jpg', type: 'jpeg' }); await cx.close();
  }
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
