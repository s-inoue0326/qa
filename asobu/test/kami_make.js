// node asobu/test/kami_make.js … 親のリモコンの「宿題が少ない日・ない日」に出す、学年ごとの共通の紙を作る（記録は見ない。名前も入れない）
// 出す物：enkaku/kami.json（一覧）、enkaku/kami/*.pdf（問題1枚＋答え1枚）、enkaku/kami/mondai.json（写真で食べさせた時に、同じ問題を出すため）
// 練習の紙と「たしかめ」（test）。たしかめは、型と数の難しさをそろえて数だけ変えた3枚：はじめ → 3日後 → その4日後。役 c＝練習の紙に出さない型（くらべるため）
var fs = require('fs'), path = require('path'), http = require('http'), ROOT = path.resolve(__dirname, '../..'), D = require('../js/dasu.js'), P = require('../js/pack.js'), H = require('../js/hantei.js'), pw = require(process.env.PLAYWRIGHT || 'playwright'), OUT = ROOT + '/enkaku/kami';
var seed = 20261228; function r() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }
var SET = { 2: { test: { s2d: 3, s32d: 2, a2u: 2, 'c:a100': 3 }, prac: [{ s1d: 4, s2d: 4, a2u: 2 }, { s1d: 3, s2d: 4, a2u: 3 }, { s1d: 2, s2d: 5, a2u: 3 }, { s1d: 2, s2d: 4, s32d: 2, a2u: 2 }, { s2d: 5, s32d: 3, a2u: 2 }, { s2d: 4, s32d: 4, a2u: 2 }, { s2d: 4, s32d: 4, a2u: 2 }, { s2d: 3, s32d: 5, a2u: 2 }] },
  3: { test: { m21u: 2, m31u: 3, dr: 2, 'c:s3d': 3 }, prac: [{ m21: 2, m21u: 4, d1: 4 }, { m21u: 5, d1: 3, dr: 2 }, { m21u: 4, m31u: 2, d1: 2, dr: 2 }, { m21u: 3, m31u: 3, dr: 4 }, { m21u: 3, m31u: 4, dr: 3 }, { m21u: 2, m31u: 5, dr: 3 }, { m21u: 2, m31u: 5, dr: 3 }, { m21u: 2, m31u: 5, dr: 3 }] } }, LINE = ['t', 'p', 'p', 'p', 't', 'p', 'p', 'p', 't', 'p', 'p'];
var list = [], qs = [], used = {}; Object.keys(SET).forEach(function (g) {
  var np = 0, nt = 0; LINE.forEach(function (k) {
    var test = k === 't', no = test ? ++nt : ++np, z = test ? SET[g].test : SET[g].prac[no - 1], l = []; Object.keys(z).forEach(function (q) { var c = q.split(':'), kt = c.pop(); for (var i = 0; i < z[q]; i++) for (;;) { var x = D.one(kt, c.length ? 'c' : 'm', r), key = g + D.key(x[2]); if (used[key] && D.T[kt].mk && !/^(s1d|d1|m21)$/.test(kt) || l.some(function (y) { return y[2] === x[2]; })) continue; used[key] = 1; l.push(x); break; } });
    l.forEach(function (x) { if (P.why(x.slice(2)) || P.calc(x.slice(2)) !== true) throw new Error('だめな問題 ' + x); }); if (l.length !== 10) throw new Error('10問でない');
    var id = 'g' + g + '-' + (test ? 't' : '') + (test ? no : ('0' + no).slice(-2)), e = { id: id, g: +g, title: (test ? 'たしかめ その' : '算数 10問 その') + no, pages: 2, day: 'few', file: 'kami/' + id + '.pdf', test: test }; if (test && no > 1) { e.after = 'g' + g + '-t' + (no - 1); e.gap = no === 2 ? 3 : 4; } list.push(e); qs.push({ id: id, t: e.title + '（' + g + '年）', l: l });
  });
});
(async function () {
  var srv = http.createServer(function (q, s) { fs.readFile(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])), function (e, b) { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': /html$/.test(q.url) ? 'text/html' : 'text/javascript' }); s.end(b); }); }); await new Promise(function (ok) { srv.listen(0, ok); }); var base = 'http://127.0.0.1:' + srv.address().port;
  var br = await pw.chromium.launch(), p = await require('./chizu.js')(await br.newPage()); await p.goto(base + '/asobu/data/none.html').catch(function () {}); await p.setContent('<body></body>'); for (var f of ['ruby', 'hantei', 'kiroku', 'a4', 'dasu']) await p.addScriptTag({ content: fs.readFileSync(ROOT + '/asobu/js/' + f + '.js', 'utf8') });
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  for (var i = 0; i < qs.length; i++) { var b = await p.evaluate(async function (a) { var v = await Dasu.sheet(a.l, { t: a.t, ans: true }), u = new Uint8Array(await v.blob.arrayBuffer()), s = ''; for (var i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return [v.pages.length, btoa(s)]; }, qs[i]); if (b[0] !== 2) throw new Error(qs[i].id + ' ページ数 ' + b[0]); fs.writeFileSync(OUT + '/' + qs[i].id + '.pdf', Buffer.from(b[1], 'base64')); }
  fs.writeFileSync(ROOT + '/enkaku/kami.json', '[\n' + list.map(function (e) { return JSON.stringify(e); }).join(',\n') + '\n]\n'); fs.writeFileSync(OUT + '/mondai.json', '[\n' + qs.map(function (e) { return JSON.stringify(e); }).join(',\n') + '\n]\n'); await br.close(); srv.close(); console.log('作った紙', list.length);
})().catch(function (e) { console.error(e); process.exit(1); });
