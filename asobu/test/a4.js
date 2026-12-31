// node asobu/test/a4.js <qaフォルダ> <出力先> … その日の問題のA4（PDF）。まとめ方の決まりと、実際の画面で「答える→おうちの方へ→PDF」を試す
require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), K = require('../js/kiroku.js'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_a4', bad = 0; fs.mkdirSync(OUT, { recursive: true });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
var q = function (k, w, ok, h, b) { return { b: b || 'ma', st: 3, k: k, q: k, a: '1', c: ['1'], see: { t: 'how', lines: [] }, w: w, ok: ok, h: h }; }, nm = function (b, s) { return b + s; };
var S = K.sum([q('a', [], 1), q('b', ['2'], 1), q('c', [], 1, 1), q('d', ['2'], 0), q('d', [], 1), q('e', ['3'], 0), q('a', [], 1)], nm);
is('○△− の分け方', S.qs.map(function (x) { return x.k + x.mark; }), ['ao', 'bd', 'cd', 'dd', 'ex', 'ao']); is('数の合計', [S.n, S.o + S.d + S.x], [6, 6]); is('もう一度見る問題', S.look.map(function (x) { return x.k; }), ['b', 'c', 'd', 'e']);
var J = K.sum([{ b: 'kj', k: '山', g: 'good', fs: 1 }, { b: 'kj', k: '川', g: 'miss' }, { b: 'kj', k: '川', g: 'ok' }, { b: 'kj', k: '空', g: 'ok', pk: 1 }, { b: 'kn', w: 'もも', l: [{ k: 'も', g: 'good', od: 0 }] }], nm);
is('漢字', J.kj.map(function (j) { return [j.k, j.ok, j.first]; }), [['山', 0, 1], ['川', 1, 0], ['空', 0, 0]]); is('練習する字', J.write.map(function (w) { return w.k; }), ['空', 'も']); is('記録なし', K.sum([], nm).n, 0);
(async function () {
  var pw = require(process.env.PLAYWRIGHT || 'playwright'), MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
  var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }); await new Promise(function (ok) { srv.listen(0, ok); });
  var br = await pw.chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/';
  for (var z of [['iPad縦', 768, 1024], ['iPad横', 1080, 810], ['スマホ', 390, 844]].filter(function (x) { return !process.argv[4] || x[0] === process.argv[4]; })) {
    var cx = await br.newContext({ viewport: { width: z[1], height: z[2] }, hasTouch: true, acceptDownloads: true }), p = await cx.newPage(); p.setDefaultTimeout(10000); p.on('pageerror', function (e) { bad++; console.log('ERR', e.message); }); p.on('console', function (m) { if (m.type() === 'error') console.log('console', m.text()); });
    var H = await require('./play.js')(p); var talk = async function () { await p.waitForTimeout(250); while (await p.locator('.talk').count()) { await p.waitForTimeout(270); await p.locator('.talk').click({ timeout: 1500 }).catch(function () {}); } await p.waitForTimeout(250); if (await p.locator('.egs').count()) { await p.locator('.egs .row button').first().click(); await p.waitForTimeout(150); } if (await p.locator('.ov').count() && /レベル \d+になった/.test(await p.textContent('.ov'))) await p.locator('.ov .go').click(); };
    var at = async function (id) { await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; }); await p.evaluate(function (id) { return fetch('data/tochi_kusa.json').then(function (r) { return r.json(); }).then(function (F) { var e = F.ev.filter(function (x) { return x.id === id; })[0], q = e.after || e.at; Walk.now.go(q[0], q[1], e); }); }, id); await p.evaluate(function () { Clock.boost = 12; }); };   // その出来事まで歩かせる
    await p.route('**/tochi_kusa.json*', async function (r) { var F = await (await r.fetch()).json(); delete F.zones; await r.fulfill({ json: F }); });
    await p.goto(url); await p.click('#go'); await p.waitForSelector('.story'); await p.waitForTimeout(300); await p.locator('.story .talk').click(); await p.click('.skip'); await p.click('#kok'); await p.locator('.list button').nth(1).click(); await p.click('[data-k=ア]'); await p.click('[data-a=ok]'); await p.click('[data-f=p1]'); await p.click('#ok'); await require('./kamio.js')(p); await talk();
    if (z[0] === 'スマホ') {                   // 特訓を本当に解く：1問目はまちがえてから、ほかは1回で。1問ごとの記録が残るか
      var kinds = function () { return p.evaluate(async function () { var d = await Kiroku.days(GameSave.id()); return d.length ? (await Kiroku.day(GameSave.id(), d[0])).map(function (e) { return e.b === 'ma' ? 'ma' + e.w.length + e.ok : e.b; }) : []; }); };
      // 本当の戦い：1回まちがえてから解き、漢字を書いて受ける
      await at('n1a'); await p.waitForSelector('.talk'); await talk(); await p.waitForSelector('.arena'); for (var t = 0; t < 80 && !await p.locator('.wr').count(); t++) { if (await p.locator('.talk').count()) await talk(); else if (await p.locator('.cmd [data-q]:not([disabled])').count()) await H.quiz(true); else if (await p.locator('.cmd [data-m]:not([disabled])').count()) await p.locator('.cmd [data-m]:not([disabled])').first().click().catch(function () {}); await p.waitForTimeout(150); }
      await H.write(); await p.waitForTimeout(300); is('戦いの問題と漢字が残る', await kinds(), ['ma11', 'kj']);
      // 特訓：5問とも1回で
      await p.evaluate(async function () { await Kiroku.clear(GameSave.id()); var s = await GameSave.load(); s.clear = 4; s.sk = 0, s.pos = [20, 38]; s.hurt = {}; await GameSave.put(s); }); await p.reload(); await p.click('#go'); await p.waitForSelector('#fd'); await talk(); is('消すと残らない', await kinds(), []);
      await at('h_sensei'); await p.waitForSelector('.talk'); await talk(); await p.locator('.ov button').first().click(); await p.waitForSelector('.dj'); for (t = 0; t < 5; t++) { await p.waitForFunction(function (n) { var e = document.querySelector('.dj'); return e && e.textContent.trim().indexOf(n) === 0; }, String(t + 1)); await H.quiz(); await p.waitForTimeout(200); }
      await p.waitForSelector('.ov .go'); for (t = 0; t < 4 && !await p.locator('#fd').count(); t++) { await p.locator('.ov .go').first().click().catch(function () {}); await p.waitForTimeout(400); } await p.waitForSelector('#fd'); await talk(); is('特訓の5問が残る', await kinds(), ['ma01', 'ma01', 'ma01', 'ma01', 'ma01']);
    }
    await p.evaluate(MAKE, process.env.FEW ? 1 : 0); await p.waitForTimeout(800); await talk(); await p.click('#set');
    await p.click('#ad'); await require('./otona.js')(p); await p.click('.adf[data-f=look] summary'); await p.waitForSelector('[data-mk]'); await p.screenshot({ path: OUT + '/' + z[0] + '_1入口.jpg', type: 'jpeg' }); var t0 = Date.now(); await p.click('[data-mk]'); await p.waitForSelector('.a4l', { timeout: 60000 }); console.log(z[0], (Date.now() - t0) + 'ms'); await p.waitForTimeout(400); await p.locator('#a4').scrollIntoViewIfNeeded(); await p.screenshot({ path: OUT + '/' + z[0] + '_2できた.jpg', type: 'jpeg' });
    var w = await p.evaluate(function () { return document.querySelector('.scr').scrollWidth - document.querySelector('.scr').clientWidth; }); is(z[0] + ' 横はみ出しなし', w <= 0, true);
    var d = p.waitForEvent('download'); await p.click('.a4l'); d = await d; await d.saveAs(OUT + '/' + z[0] + '.pdf'); is(z[0] + ' PDF', fs.readFileSync(OUT + '/' + z[0] + '.pdf').slice(0, 8).toString(), '%PDF-1.4'); await cx.close();
  }
  await br.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
// 見本の1日分（画面の中で動く）。few＝少ない日
async function MAKE(few) {
  var id = GameSave.id(), n = new Date(), day = n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2), r = Math.random, kid = id, i, x, e, st;
  var L = few ? [3, 3, 3] : [3, 3, 4, 3, 4, 4, 7, 7, 4, 3, 6, 5, 4, 19, 31, 31, 7, 13, 29, 4, 3, 24, 7, 4];
  for (i = 0; i < L.length; i++) { st = L[i]; x = Quiz.make(st, r); e = null; if (!few && (i % 4 === 2 || st === 31)) e = Kiroku.ans(e, kid, day, { st: st, x: x }, x.c.filter(function (c) { return c !== x.a; })[0]); if (i !== 14) Kiroku.ans(e, kid, day, { st: st, x: x, h: i === 12 ? 2 : 0, r: i === 9 }, null); }
  if (few) return new Promise(function (ok) { setTimeout(ok, 300); });
  for (var b of ['kk11', 'kk22', 'ri01', 'sh12', 'en01', 'kk23', 'sh03']) { x = QuizKyouka.make(b, r); e = null; if (b === 'sh12' || b === 'kk22') e = Kiroku.ans(e, kid, day, { b: b.slice(0, 2), st: b, x: x }, x.c.filter(function (c) { return c !== x.a; })[0]); Kiroku.ans(e, kid, day, { b: b.slice(0, 2), st: b, x: x }, null); }
  x = { k: 'p1:0', q: '3この 2つ分は 何こ？', a: '6こ', c: ['6こ', '5こ', '8こ'], see: { t: 'how', lines: ['3 × 2 ＝ 6'] } }; Kiroku.ans(Kiroku.ans(null, kid, day, { b: 'pk', st: 'p1', x: x }, '5こ'), kid, day, { b: 'pk', st: 'p1', x: x }, null);
  var J = Kanji.load(await (await fetch('data/kanji.json')).json()), G = [['山', 'good'], ['川', 'miss'], ['空', 'ok', 1], ['花', 'good', 0, 1], ['学', 'ok'], ['校', 'rough'], ['町', 'miss'], ['音', 'good'], ['雨', 'ok']]; G.forEach(function (g) { Kiroku.kanji(kid, day, J[g[0]], { g: g[1], peek: g[2] }, g[3]); });
  Kiroku.kana(kid, day, { word: 'もも', pic: '🍑' }, { list: [{ k: 'も', g: 'good', order: false }, { k: 'も', g: 'good', order: false }] }); Kiroku.kana(kid, day, { word: 'ねこ', pic: '🐱' }, { list: [{ k: 'ね', g: 'miss' }, { k: 'こ', g: 'good', order: true }] });
  return new Promise(function (ok) { setTimeout(ok, 500); });
}
