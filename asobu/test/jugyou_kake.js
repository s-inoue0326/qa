// PLAYWRIGHT=… node asobu/test/jugyou_kake.js <qaフォルダ> [写真の出力先] … 3本目の授業（かけ算の ひっ算）を、本物の画面で最初から最後まで通す（SIZES=810x1010,… KIND=ok,ng,fast,check,mute で選ぶ）
// 見る物：最後まで行く／筆算が絵と同じに進む／たずねている数が先に見えない／「わからない」とまちがい・2もん目／たし忘れの見せ直し／切れ・はみ出し
require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0; if (OUT) fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MT[path.extname(f)] || 'text/plain' }); r.end(b); }); });
function is(k, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('NG', k, JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); } }
var J = JSON.parse(fs.readFileSync(ROOT + '/asobu/jugyou/kake.json')), KM = JSON.parse(fs.readFileSync(ROOT + '/asobu/jugyou/koe_kake.json'));
J.say.forEach(function (x) { is(x[0] + ' 声', fs.existsSync(ROOT + '/asobu/jugyou/koe/kake/' + x[0] + '.mp3') && !!KM[x[0]], true); });
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/jugyou/';
  async function one(z, kind) {
    var w = +z.split('x')[0], h = +z.split('x')[1], tag = z + ' ' + kind + ' ', cx = await br.newContext({ viewport: { width: w, height: h } }), p = await require('./chizu.js')(await cx.newPage()), n = 0, pics = 0; p.setDefaultTimeout(30000); p.on('pageerror', function (e) { bad++; console.log('ERR', tag, e.message); });
    if (kind !== 'ok') await p.addInitScript(function () { window.JGT = 300; }); await p.addInitScript(function () { var P = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { this.playbackRate = 7; return P.call(this); }; }); if (kind === 'mute') await p.route('**/koe/**/*.mp3', function (r) { r.abort(); });
    var look = async function (k) { await p.waitForTimeout(700); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_' + kind + '_' + ('0' + n++).slice(-2) + k + '.png' }); is(tag + k + ' 切れ', await p.evaluate(function () {
      var c = document.querySelector('.jg0'), l = [].filter.call((c || document).querySelectorAll('button,.jgs,.jge,.jge .up,.jgh li,.jgt,h2'), function (b) { var r = b.getBoundingClientRect(), q = b.matches('.jge') && b.parentNode.getBoundingClientRect(); return r.width && (q && (r.left < q.left || r.right > q.right || r.bottom > q.bottom) || r.bottom > innerHeight + 1 || r.top < -1 || r.right > innerWidth + 1 || r.left < -1 || b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 6 && b.matches('.jgs')); }).map(function (b) { return b.className + b.textContent.slice(0, 12); });
      var v = document.querySelector('.jgb:not(.big) svg'); if (!c && v) { if (v.clientHeight < 90) l.push('絵が小さい'); var t = [].map.call(v.querySelectorAll('text[font-size="20"]'), function (x) { return x.getBBox(); }); if (t.length === 3 && (t[0].x + t[0].width > 108 || t[1].x + t[1].width > 254 || t[2].x + t[2].width > 432)) l.push('数の字が となりへ'); } return l; }), []); };
    var no = function (k) { return p.waitForFunction(function (t) { var e = document.querySelector('.jgs'); return e && e.dataset.no === t; }, k); }, hw = function (k) { return p.getAttribute('.jge', 'data-w'); }, head = function () { return p.evaluate(function () { return [].map.call(document.querySelectorAll('.jgb svg text[font-size="20"]'), function (e) { return e.textContent.split(' ')[1]; }); }); };
    var type = async function (v) {   // 光っている ますの順に書く。小さい ますには、くり上がりを書く
      var l = String(v).split('').reverse(), e = (await p.getAttribute('.jge', 'data-q')).split(' × ').map(Number), Q = Math.floor(e[0] / 10) % 10 * e[1], up = { c1: Math.floor(e[0] % 10 * e[1] / 10), d: Math.floor(Q / 10), m: Q % 10 }, n = 0; await p.waitForSelector('.jgp [data-n="1"]:not([disabled])');
      while (l.length) { var k = await p.evaluate(function () { var b = document.querySelector('.jge .now'); return b.dataset.k || b.className.split(' ')[0]; }); await p.click('.jgp [data-n="' + (k in up ? up[k] : l.shift()) + '"]'); if (k in up) n++; if (k === 'o' && pics++ < 1 || k === 'm' && pics < 3 && pics++) await look('ますに書く'); } await p.click('.jgp [data-ok]'); return n;
    }, q = async function (o) { await p.waitForFunction(function (o) { var e = document.querySelector('.jge'), b = document.querySelector('.jgp [data-n="1"]'); return e && b && !b.disabled && e.dataset.q !== o; }, o || ''); return (await p.getAttribute('.jge', 'data-q')).split(' × ').map(Number); };
    await p.goto(url + '#kake' + (kind === 'fast' ? ',fast' : kind === 'check' ? ',check' : '')); await p.waitForSelector('[data-v=go]:not([disabled])'); await look('はじめ');
    await p.click(kind === 'fast' ? '[data-v=try]' : '[data-v=go]'); var x, i;
    if (kind === 'fast') { for (i = 0; i < 2; i++) { x = await q(i && x.join(' × ')); await look('数字だけ'); await type(x[0] * x[1]); } }
    else if (kind === 'check') { x = await q(); await type(x[0] * x[1]); }
    else {
      var ans = async function (k, v, name, wrong) { await no(k); await p.waitForSelector('.jgq [data-v="' + v + 'こ"]:not([disabled])'); if (name) await look(name); if (wrong) { await p.click('.jgq [data-v="' + wrong + '"]'); await no('re'); await no(k); await p.waitForSelector('.jgq [data-v="' + v + 'こ"]:not([disabled])'); if (name) await look(name + 'もう1回'); } await p.click('.jgq [data-v="' + v + 'こ"]:not([disabled])'); };
      var tap = async function (k, n) { for (var i = 0; i < n; i++) { await p.waitForSelector('[data-tap=' + k + ']', { state: 'attached' }); await p.locator('[data-tap=' + k + ']').click({ force: true }); await p.waitForTimeout(260); } };
      var guide = async function (u, a, b, ng, pic) {
        var o = a % 10, t = Math.floor(a / 10) % 10, P = o * b, c = Math.floor(P / 10), Q = t * b, d = Math.floor(Q / 10), U = Q % 10 + c, V = b + d, S = function (n) { return pic ? n : ''; };
        await no(u + '3'); is(tag + u + ' はじめは数が見えない', await head(), ['？', '？', '？']); await ans(u + '3', P, S('ばら'), ng && P - o + 'こ'); await no('x5'); if (pic) await look('つめる前'); await tap('loose', c); await no(u + '5'); if (pic) await look('つめた'); await no(u + '5c'); await p.waitForFunction(function () { return document.querySelector('.jge .hl'); }); is(tag + '一のくらい', await hw(), String(P % 10)); if (pic) await look('小さく書く');
        var up = function () { return p.evaluate(function () { return [].map.call(document.querySelectorAll('.jge .up'), function (e) { return e.textContent; }); }); };   // 左上から：百の上の上段・十の上の上段・百の上の下段・十の上の下段
        await ans(u + '6', Q, S('ふくろ')); await no('x8b'); await tap('bags', d); await no(u + '8'); if (pic) await look('はこに つめた'); await no(u + '8d'); await p.waitForFunction(function () { return document.querySelector('.jge .m').textContent; }); is(tag + '上の小さい ます', await up(), ['', String(Q % 10), String(d), String(c)]); if (pic) await look('2つに分けて書く');
        await no(u + '7'); is(tag + '答えの前に 合計を見せない', [(await head())[1], await hw()], ['？', String(P % 10)]); await ans(u + '7', U, S('たす'), ng && '?'); await no(u + '8b');
        await ans(u + '9q', V, S('はこ'), ng && '?'); await no(u + '0'); is(tag + '筆算の答え', await hw(), String(a * b)); if (pic) await look('答え');
      };
      await guide('a', J.two[0][0], J.two[0][1], kind === 'ng', true); if (kind === 'ng') { await no('bb'); await guide('b', J.two[1][0], J.two[1][1], false, false); } await p.waitForSelector('.jgk [data-v=n]'); await p.click('.jgk [data-v=n]');
      for (i = 0, x = null; i < (kind === 'ng' ? 4 : 3); i++) {
        x = await q(x && x.join(' × ')); var a = x[0], b = x[1], P = a % 10 * b, c = Math.floor(P / 10), Q = Math.floor(a / 10) % 10 * b; is(tag + 'くり上がり2回・3けた・上のたし算は1けた', c > 0 && Q > 10 && Q % 10 + c < 10 && a * b < 1000, true); if (i < 2) await look('自分' + (i + 1)); else if (i === 2) await look('数字だけ');
        if (i === 0) { await tap('loose', c); await tap('bags', Math.floor(Q / 10)); is(tag + 'さわっても 数は ？', await head(), ['？', '？', '？']); await look('自分でさわる'); }
        if (kind === 'ng' && i % 2 === 0) { var f = (b + Math.floor(Q / 10)) * 100 + Q % 10 * 10 + P % 10;   // 十のくらいの たし忘れ
          await type(i ? 111 : f); await no(i ? 'm0' : 'm1'); await no('e5'); await look('見せ直し たす'); await no('e8'); await look('見せ直し はこ'); await no('e9'); await p.waitForFunction(function (w) { return document.querySelector('.jge').dataset.w === w; }, String(a * b)); await q(); is(tag + '答え直しで 前の答えが残らない', await hw(), ''); await look('答え直し'); is(tag + '答え直しは ますの順', await type(i ? 199 : a * b), 3); } else is(tag + 'くり上がりを書いた数', await type(a * b), i < 2 ? 3 : 0);
      }
    }
    await p.waitForSelector('.jg0 [data-v=ok]'); await look('終わり'); var r = await p.evaluate(function () { return window.__r; }); is(tag + '結果', [r.n, r.ok, r.last, r.w.length], { ok: [3, 3, true, 0], mute: [3, 3, true, 0], ng: [4, 2, true, 2], fast: [2, 2, true, 0], check: [1, 1, true, 0] }[kind]);
    await cx.close();
  }
  var SIZE = (process.env.SIZES || '810x1010,1080x740,390x664,844x390').split(','), KIND = (process.env.KIND || 'ok,ng,fast,check,mute').split(','), jobs = []; SIZE.forEach(function (z, i) { KIND.forEach(function (k) { if (!i || k === 'ok' || k === 'ng') jobs.push([z, k]); }); });
  for (var i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map(function (j) { return one(j[0], j[1]).catch(function (e) { bad++; console.log('とまった', j, e.message.slice(0, 260), (e.stack || '').match(/jugyou_kake.js:\d+:\d+/g)); }); }));
  console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); process.exit(bad ? 1 : 0);
})();
