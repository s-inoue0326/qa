// node asobu/test/kabe.js <qaフォルダ> <出力先> … 壁に貼る紙「のびるビル」（kabe.js）。階と花の数え方、はじめの画面のボタン、親の画面のまとめて印刷、いろいろな日の紙
var fs = require('fs'), path = require('path'), http = require('http'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_kabe', bad = 0; fs.mkdirSync(OUT, { recursive: true });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
var K = require('../js/kabe.js'), T0 = 0, r = function (k, w, o) { return Object.assign({ t: ++T0, b: 'pk', st: k.split(':')[0], k: k, q: '7 × 8 は？', a: '56', w: w ? ['1'] : [], ok: 1, pt: '題名' }, o); }, A = '2026-12-26', B = '2026-12-27', D = '2026-12-28';
var M = K.make({ '2026-12-26': [r('a:0'), r('a:1', 1), r('a:2'), r('s:0', 0, { sim: 1 }), r('b:0', 0, { ok: 0 })], '2026-12-27': [r('a:3'), r('a:1'), r('c:0', 1, { bk: { id: 'x', t: '本', c: '#112233', c2: '#ffffff', s: 'かんじ' }, pg: '14' })] }, B);
is('階', M.floors.map(function (f) { return f.day + f.pg; }), [A, B + '14']); is('花', [M.bloom.map(function (b) { return b.t; }), M.garden.length, M.buds], [['7×8＝56'], 0, 1]);
is('次の日の花だん', (function () { var d = {}; d[A] = [r('a:0', 1)]; d[B] = [r('a:0')]; d[D] = [r('a:0'), r('e:0')]; var m = K.make(d, D); return [m.bloom.length, m.garden.length, m.buds]; })(), [0, 1, 0]);
is('ヒントを見た時は咲かない', (function () { var d = {}; d[A] = [r('a:0', 1)]; d[B] = [r('a:0', 0, { h: 1 })]; return K.make(d, B).bloom.length; })(), 0);
is('10階で1とう', (function () { var l = []; for (var i = 0; i < 23; i++) l.push(r('p' + i + ':0')); var d = {}; d[D] = l; var m = K.make(d, D); return [m.old.length, m.now.length]; })(), [2, 3]);
is('建て始める日', ['2026-12-28', '2027-01-05', '2027-02-28', '2027-03-01', '2027-08-31'].map(K.from), ['2026-12-01', '2026-12-01', '2026-12-01', '2027-03-01', '2027-06-01']);
is('花の言葉', [['「教《》室」の 読みは？', 'きょうしつ'], ['「うま」を 漢字で書くと？', '馬'], ['みかんは 何こ？', '8こ'], ['おり紙は？', '8人に くばれて 3まい']].map(function (x) { return K.label({ q: x[0], a: x[1], pt: '題名' }); }), ['教室', '馬', '8こ', '題名']);
is('紙の問題が無い日', [K.has([r('a:0', 0, { sim: 1 })]), K.has([r('a:0', 0, { b: 'ma' })]), K.has([r('a:0')])], [false, false, true]);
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
  // いろいろな日の紙を絵に出す（見て確かめる用）
  var q = await br.newPage(); q.on('pageerror', function (e) { bad++; console.log('ERR', e.message); }); await q.goto(url + '/seicho/');
  var out = await q.evaluate(async function () {
    var ka = { id: 'k', t: 'けいさん ドリル', c: '#2a78c8', c2: '#ffd95a', s: 'けいさん' }, kj = { id: 'j', t: 'かんじ ドリル', c: '#d6453d', c2: '#ffe9b8', s: 'かんじ' }, dk = { id: 'd', t: 'りか ワーク', c: '#2b2340', c2: '#e8e0ff', s: 'りか' }, no = { id: 'n', t: 'なつやすみの とも', c: '#f4d13d', c2: '#ffffff', s: 'なし' }, n = 0, t = 0;
    var pg = function (bk, g, miss, pt) { var id = 'x' + n++; return [0, 1, 2].map(function (i) { return { t: ++t, b: 'pk', st: id, k: id + ':' + i, q: bk === kj ? '「教室」の 読みは？' : (i + 6) + ' × 8 は？', a: bk === kj ? 'きょうしつ' : '' + (i + 6) * 8, w: miss && !i ? ['1'] : [], ok: 1, pt: pt || '題名', bk: bk || undefined, pg: g || undefined }; }); }, again = function (l) { return Object.assign({}, l[0], { t: ++t, w: [] }); }, d = function (i) { return '2026-12-' + (10 + i); };
    var a = pg(ka, '22', 1), b = pg(kj, '14', 1), S = {}, D = {};
    D[d(0)] = a.concat(b); S['1日目'] = [d(0), Object.assign({}, D)]; D[d(1)] = pg(ka, '23').concat(pg(null, '', 0, 'たし算の ひっ算'), [again(b)]); S['2日目'] = [d(1), Object.assign({}, D)]; D[d(2)] = pg(ka, '24').concat(pg(ka, '25', 1), pg(kj, '15'), [again(a)]); S['3日目'] = [d(2), Object.assign({}, D)];
    D[d(3)] = pg(ka, '26').concat(pg(ka, '27'), pg(kj, '16-17')); S['完成'] = [d(3), Object.assign({}, D)]; D[d(4)] = pg(dk, '102-103').concat(pg(no, '8')); S['次の日'] = [d(4), Object.assign({}, D)]; D[d(5)] = [again(D[d(4)])]; S['残りだけ'] = [d(5), Object.assign({}, D)];
    S['プリントだけ'] = [d(0), { '2026-12-10': pg(null, '', 1, '2けたの たし算 ひっ算').concat(pg(null, '', 0, 'かけ算の 文章題'), pg(null, '', 0, '九九')) }]; var many = []; for (var i = 0; i < 24; i++) many = many.concat(pg([ka, kj, dk, no, null][i % 5], i % 5 < 4 ? '' + (i + 30) : '', 0, 'わり算')); S['1日24枚'] = [d(0), { '2026-12-10': many }];
    var o = {}; for (var k in S) { var v = await Kabe.sheet(S[k][1], { day: S[k][0], name: 'アオ', pics: ['/asobu/img/boy/tabi_w0_joy.webp', '/game/b_pet_unicorn_1_joy.webp'] }), u = new Uint8Array(await v.pages[0].arrayBuffer()), s = ''; for (i = 0; i < u.length; i += 9000) s += String.fromCharCode.apply(null, u.subarray(i, i + 9000)); o[k] = [v.pages.length, btoa(s)]; } return o;
  });
  Object.keys(out).forEach(function (k) { is('紙 ' + k + ' は1枚', out[k][0], 1); fs.writeFileSync(OUT + '/紙_' + k + '.jpg', Buffer.from(out[k][1], 'base64')); });
  await br.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
