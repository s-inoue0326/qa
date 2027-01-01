// node asobu/test/insatsu.js <qaフォルダ> <出力先> [iPad縦|iPad横|スマホ横…] … 子どもが自分で印刷する「今日の問題」。記録 → 終わりの画面のボタン → 紙（PDF・印刷）を試す
// CHI=1 で 5・6さい の日、FEW=1 で少ない日
require('./tobasu.js');
var fs = require('fs'), path = require('path'), http = require('http'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_insatsu', bad = 0, CHI = !!process.env.CHI, FEW = !!process.env.FEW; fs.mkdirSync(OUT, { recursive: true });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
(async function () {
  var pw = require(process.env.PLAYWRIGHT || 'playwright'), MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
  var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }); await new Promise(function (ok) { srv.listen(0, ok); });
  var br = await pw.chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', first = true;
  for (var z of [['iPad縦', 768, 1024], ['iPad横', 1080, 810], ['iPad縦低', 768, 954], ['スマホ', 390, 760], ['スマホ小', 360, 640], ['スマホ横', 740, 360]].filter(function (x) { return !process.argv[4] || x[0] === process.argv[4]; })) {
    var cx = await br.newContext({ viewport: { width: z[1], height: z[2] }, hasTouch: true, acceptDownloads: true }), p = await cx.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', function (e) { bad++; console.log('ERR', e.message); }); p.on('console', function (m) { if (m.type() === 'error') console.log('console', m.text()); });
    await p.addInitScript(function () { window.PR = 0; window.print = function () { window.PR++; }; });
    await p.goto(url); await p.waitForSelector('#go');
    await p.evaluate(async function (CHI) { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5); s.hero.name = 'アオ'; s.hero.lv = 14; s.hero.grade = CHI ? 1 : 2; s.coin = 320; s.friend = 'p1'; s.friends = ['p1']; C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); if (CHI) s.small = Chiisai.start(5); s.clear = 8; ['intro', 'walk', 'adv', 'craft', 'cave', 'cavein', 'def', 'fuse'].forEach(function (k) { s.seen[k] = 1; }); await GameSave.put(s); }, CHI);
    var end = async function () { await p.reload(); await p.click('#go'); await p.waitForSelector('#end', { state: 'visible' }); await p.click('#end'); await p.click('.endp [data-i="1"]'); await p.waitForSelector('.ttl #go'); await p.click('#ot'); await require('./otona.js')(p); await p.click('[data-go=kami]'); };
    if (first) { await end(); await p.waitForTimeout(700); is('解いていない日は出ない', await p.locator('.prb').count(), 0); first = false; }
    await p.evaluate(DAY, [CHI, FEW]); await end(); var t0 = Date.now(); await p.waitForSelector('.prb:not([disabled])', { timeout: 60000 }); console.log(z[0], (Date.now() - t0) + 'ms', await p.textContent('.prb small')); await p.waitForTimeout(1900);
    var over = function () { return p.evaluate(function () { return [].filter.call(document.querySelectorAll('.scr h1,.scr .panel,.scr .svb,.scr button,.owt,.ttl .act'), function (b) { var q = b.getBoundingClientRect(); return q.width && (q.right > innerWidth + 1 || q.left < -1 && !b.closest('.act') || !b.matches('.act') && (q.bottom > innerHeight + 1 || q.top < -1)); }).map(function (b) { return b.className || b.id || b.tagName; }); }); };
    await p.screenshot({ path: OUT + '/' + z[0] + '_1終わり.png' }); is(z[0] + ' はみ出し', await over(), []);
    await p.click('.prb'); is(z[0] + ' 印刷中は版を替えない', await p.evaluate(function () { return A4.busy(); }), true); is(z[0] + ' 押すとすぐ印刷', await p.evaluate(function () { return PR; }), 1); await p.waitForTimeout(100); await p.screenshot({ path: OUT + '/' + z[0] + '_2押した後.png' }); is(z[0] + ' はみ出し2', await over(), []);
    var d = p.waitForEvent('download'); await p.click('[data-pdf]'); await (await d).saveAs(OUT + '/' + z[0] + (CHI ? '_小さい子' : '') + '.pdf'); var n = await p.locator('#a4pr img').count();
    var buf = await p.pdf({ preferCSSPageSize: true }), buf2 = await p.pdf({ format: 'A4', margin: { top: '15mm', bottom: '15mm', left: '10mm', right: '10mm' } }), cnt = function (b) { return (b.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length; }; fs.writeFileSync(OUT + '/' + z[0] + '_印刷.pdf', buf); is(z[0] + ' 印刷の枚数（余白なし・あり）', [cnt(buf), cnt(buf2)], [n, n]);
    // ホーム画面のアイコンから：共有の画面へ PDF を渡す
    await p.evaluate(function () { Object.defineProperty(navigator, 'standalone', { value: true }); navigator.canShare = function () { return true; }; navigator.share = function (o) { window.SH = o.files[0].type + o.files.length; return Promise.resolve(); }; }); await p.click('.prb'); is(z[0] + ' アイコンから', await p.evaluate(function () { return [SH, PR]; }), ['application/pdf1', 1]);
    if (!CHI) { await p.evaluate(async function () { var s = await GameSave.load(); s.pack = { g: 2, st: {} }; var n = new Date(), D = n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2); s.ow = { d: D, end: 1, n: 5, c: 0, x: 0, N: 5, ok: 5, dr: 0, ms: {}, rt: [], k: 'free', p: '' }; await GameSave.put(s); }); await p.reload(); await p.waitForSelector('.ttl'); await p.waitForTimeout(400); if (await p.locator('.dne').count()) { await p.click('#ot'); await require('./otona.js')(p); await p.click('[data-go=kami]'); await p.waitForSelector('.prb:not([disabled])', { timeout: 60000 }); await p.click('.prb'); await p.screenshot({ path: OUT + '/' + z[0] + '_3おしまい.png' }); is(z[0] + ' おしまい はみ出し', await over(), []); } else { bad++; console.log('NG おしまいの画面が出ない'); } }
    await cx.close();
  }
  await br.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
// 見本の1日分（画面の中で動く）
async function DAY(a) {
  var CHI = a[0], few = a[1], id = GameSave.id(), n = new Date(), day = n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2), r = Math.random, i, x, e, miss = function (x) { return x.c.filter(function (c) { return c !== x.a; })[0]; };
  if (CHI) { for (i = 0; i < (few ? 3 : 14); i++) { var k = Chiisai.KINDS[i % 3], lv = Math.floor(i / 3) % Chiisai.LV[k]; Kiroku.small(id, day, k, Chiisai.make(k, lv, r), i % 5 !== 1); } if (!few) for (i = 0; i < 6; i++) { k = Yubi.KINDS[i % 3]; Kiroku.small(id, day, k, Yubi.make(k, i < 3 ? 2 : k === 'meiro' ? 6 : 4, r), i !== 2); } }
  else {
    var ans = function (b, st, x, bad) { var e = null; if (bad) e = Kiroku.ans(e, id, day, { b: b, st: st, x: x }, miss(x)); Kiroku.ans(e, id, day, { b: b, st: st, x: x }, null); };
    (few ? [3, 4, 3] : [3, 3, 4, 7, 7, 6, 5, 19, 31, 31, 13, 29, 24, 27]).forEach(function (st, i) { ans('ma', st, Quiz.make(st, r), i % 4 === 2); });
    if (!few) { San.sets.forEach(function (S, i) { if (i < 7) ans('q3', S.id, San.make(S.id, i % 3, r), i === 2); }); ['kk11', 'kk22', 'ri01', 'sh12', 'en01'].forEach(function (b, i) { ans(b.slice(0, 2), b, QuizKyouka.make(b, r), i === 1); }); ans('pk', 'p1', { k: 'p1:0', q: '3この 2つ分は 何こ？', a: '6こ', c: ['6こ', '5こ', '8こ'], see: { t: 'how', lines: [''] } }, true); ans('pk', 'p1', { k: 'p1:1', q: 'えんぴつの 数が いちばん 多いのは どれ？', a: '6ぽん', c: ['6ぽん', '3ぼん', '5ほん'], see: { t: 'how', lines: [''] } }, false);
      var J = Kanji.load(await (await fetch('data/kanji.json')).json()); [['山', 'good'], ['川', 'miss'], ['空', 'ok'], ['花', 'good'], ['学', 'ok'], ['校', 'miss'], ['町', 'ok']].forEach(function (g) { Kiroku.kanji(id, day, J[g[0]], { g: g[1] }, 0); });
      Kiroku.kana(id, day, { word: 'もも', pic: '🍑' }, { list: [{ k: 'も', g: 'good' }, { k: 'も', g: 'good' }] }); Kiroku.kana(id, day, { word: 'ねこ', pic: '🐱' }, { list: [{ k: 'ね', g: 'miss' }, { k: 'こ', g: 'good' }] }); }
  }
  return new Promise(function (ok) { setTimeout(ok, 500); });
}
