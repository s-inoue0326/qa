// node asobu/test/kabe.js <qaフォルダ> <出力先> … 壁に貼る紙（kabe.js）。分け方・ねらいの文、1枚に収まるか、はじめの画面のボタン、親の画面のまとめて印刷
var fs = require('fs'), path = require('path'), http = require('http'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_kabe', bad = 0; fs.mkdirSync(OUT, { recursive: true });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
var K = require('../js/kabe.js'), kd = function (q, a, m) { return K.kind({ q: q, a: a || '1', m: m, pt: '題名' }).n; };
is('分け方', [kd('38 ＋ 47 は？'), kd('31 ＋ 47 は？'), kd('8 ＋ 5 は？'), kd('52 − 38 は？'), kd('58 − 32 は？'), kd('100 − 1 は？'), kd('7 × 8 は？'), kd('23 × 4 は？'), kd('35 ÷ 4 は？', '8 あまり 3'), kd('1.5 ＋ 2 は？'), kd('「古《》い」の 読みは？', 'ふるい'), kd('ノートを 3さつ 買った。読んだのは？'), kd('3人で 12こを 分けると？', '4こ', 'わり算の 文章題')],
  ['くり上がりのある 2けたの たし算', 'くり上がりのない 2けたの たし算', 'くり上がりのある たし算', 'くり下がりのある 2けたの ひき算', 'くり下がりのない 2けたの ひき算', 'くり下がりのある 大きな数の ひき算', '7のだんの 九九', '大きな数の かけ算', 'あまりのある わり算', '小数の計算', '漢字の 読み', '題名', 'わり算の 文章題']);
var r = function (t, k, q, a, w, o) { return Object.assign({ t: t, b: 'pk', st: k.split(':')[0], k: k, q: q, a: a, w: w || [], ok: 1, see: { lines: ['考え方'] } }, o); };
var l = K.items([r(1, 'a:1', '7 × 8 は？', '56', ['63']), r(2, 'a:0', '2 × 3 は？', '6'), r(9, 'a:0', '2 × 3 は？', '6', ['5']), r(3, 'a:1', '7 × 8 は？', '56'), r(4, 'b:0', '1 ＋ 1 は？', '2', [], { sim: 1 }), { t: 5, b: 'ma', q: 'x', k: 'z' }]);
is('同じ問題は1つ・紙の順・類題は入れない', l.map(function (p) { return p.k + (p.miss ? '★' : ''); }), ['a:0', 'a:1★']);
var N = K.next(l); is('次の1問', [N.n, N.p.k, N.say, l.map(function (p) { return p.mk; })], ['7のだんの 九九', 'a:1', ['7のだんを', '3回 言おう！'], [0, 1]]);
is('全部1回目でできた日', K.next(K.items([r(1, 'a:1', '7 × 8 は？', '56')])), null); is('印は3問まで', (function () { var m = K.items([1, 2, 3, 4, 5].map(function (i) { return r(i, 'a:' + i, '7 × ' + i + ' は？', '' + 7 * i, ['1']); })); K.next(m); return m.filter(function (p) { return p.mk; }).length; })(), 3);
var tip = function (q, a, m) { var l = K.items([r(1, 'a:1', q, a, ['x'], { m: m, pt: '題名' })]), n = K.next(l); return [n.n, n.say.join('')]; };
is('一言が問題に合う', [tip('8 ＋ 5 は？', '13'), tip('38 ＋ 47 は？', '85'), tip('120 − 50 は？', '70'), tip('48 ÷ 6 は？', '8'), tip('84 ÷ 4 は？', '21'), tip('0 × 7 は？', '0'), tip('漢字を 1日に 5こずつ 練習します。6日で 何こ？', '30こ'), tip('「馬」の漢字の画数は？', '10画'), tip('「山」を 音読みすると？', 'サン'), tip('7*8=', '56')],
  [['くり上がりのある たし算', '10を作ろう！'], ['くり上がりのある 2けたの たし算', 'くり上がりの1を 書こう！'], ['くり下がりのある 大きな数の ひき算', 'となりから10 もらおう！'], ['わり算', '6のだんでたしかめよう！'], ['わり算', 'もう一度やってみよう！'], ['0の かけ算', 'もう一度やってみよう！'], ['題名', '聞いている所に線を 引こう！'], ['漢字の かく数', '指で なぞって数えよう！'], ['漢字の 読み', '声に出して1回 書こう！'], ['7のだんの 九九', '7のだんを3回 言おう！']]);
is('筆算の印', [K.marks(58, '＋', 77), K.marks(41, '−', 23), K.marks(102, '−', 38), K.marks(231, '−', 58), K.marks(58, '−', 32)], [[[1, '1', false]], [[0, '10', false], [1, '3', true]], [[0, '10', false], [1, '9', true], [2, '0', true]], [[0, '10', false], [1, '12', true], [2, '1', true]], []]);
is('途中でやめた・答えていない', K.items([r(1, 'a:1', '1 ＋ 1 は？', '2', [], { ok: 0 })]).length, 0);
(async function () {
  var pw = require(process.env.PLAYWRIGHT || 'playwright'), MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
  var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }); await new Promise(function (ok) { srv.listen(0, ok); });
  var br = await pw.chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port;
  for (var z of [['iPad縦', 768, 1024], ['iPad横', 1080, 810], ['スマホ小', 360, 640], ['スマホ横', 740, 360]]) {
    var cx = await br.newContext({ viewport: { width: z[1], height: z[2] }, hasTouch: true, acceptDownloads: true }), p = await cx.newPage(); p.setDefaultTimeout(25000); p.on('pageerror', function (e) { bad++; console.log('ERR', e.message); });
    await p.clock.setSystemTime(new Date().setHours(12, 0, 0, 0)); await p.addInitScript(function () { window.PR = 0; window.print = function () { window.PR++; }; }); await p.goto(url + '/asobu/'); await p.waitForSelector('#go');
    await p.evaluate(async function (AFTER) {
      var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5), n = new Date(), D = n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2);
      s.hero.name = 'アオ'; s.hero.lv = 14; s.hero.grade = 2; s.friend = 'p1'; s.friends = ['p1']; C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); s.clear = 8; s.quiz.all = 60; ['intro', 'walk', 'adv', 'craft', 'cave', 'cavein', 'def', 'fuse'].forEach(function (k) { s.seen[k] = 1; });
      s.pack = { g: 2, st: {} }; s.km = { d: D }; s.ow = { d: D, end: 1, n: 5, c: 0, x: 0, N: 12, ok: 12, dr: 0, ms: {}, rt: [], k: 'pk', p: 'p1' }; await GameSave.put(s);
      for (var i = 0; i < 60; i++) { var a = 12 + i, b = 9 + i * 7 % 60, x = { k: 'p1:' + i, q: a + ' ＋ ' + b + ' は？', a: '' + (a + b), c: ['' + (a + b), '1', '2'], see: { t: 'how', lines: ['一の位から たそう'] } }, o = { b: 'pk', st: 'p1', x: x, pt: 'たし算' }, e = i % 9 === 2 ? Kiroku.ans(null, GameSave.id(), D, o, '' + (a + b - 10)) : null; Kiroku.ans(e, GameSave.id(), D, o, null); }
      await new Promise(function (ok) { setTimeout(ok, 600); });
    });
    await p.reload(); await p.waitForSelector('.prb:not([disabled])', { timeout: 60000 }); is(z[0] + ' 1枚', (await p.textContent('.prb')).replace(/\s/g, '').replace(/[ぁ-ん]+(?=[^ぁ-ん]*$)/, '').indexOf('1') >= 0, true); is(z[0] + ' 紙の数', await p.locator('#a4pr img').count(), 1);
    await p.waitForTimeout(500); await p.screenshot({ path: OUT + '/' + z[0] + '.png' }); is(z[0] + ' はみ出し', await p.evaluate(function () { return [].filter.call(document.querySelectorAll('.ttl button,.ttl .prt'), function (b) { var q = b.getBoundingClientRect(); return q.width && (q.right > innerWidth + 1 || q.left < -1 || q.bottom > innerHeight + 1 || q.top < -1); }).map(function (b) { return b.id || b.className; }); }), []);
    await p.click('.prb'); is(z[0] + ' 押すとすぐ印刷', await p.evaluate(function () { return PR; }), 1);
    await p.goto(url + '/seicho/'); await p.waitForSelector('#kb .pr:not([disabled])', { timeout: 60000 }); is(z[0] + ' 親の画面', await p.textContent('#kb .pr'), '印刷する（1枚）'); await p.waitForTimeout(300); await p.screenshot({ path: OUT + '/親_' + z[0] + '.png' }); is(z[0] + ' 親の画面 横のはみ出し', await p.evaluate(function () { return document.documentElement.scrollWidth <= innerWidth; }), true);
    await p.click('#kb .pr'); var n = ((await p.pdf({ preferCSSPageSize: true })).toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length; is(z[0] + ' 印刷は1枚', n, 1); await cx.close();
  }
  await br.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
