// PLAYWRIGHT=… node asobu/test/jugyou_hako.js <qaフォルダ> [写真の出力先] … 2本目の授業（3けたの ひき算）を、本物の画面で最初から最後まで通す（SIZES=810x1010,… で大きさを選ぶ）
// 見る物：最後まで行く／筆算が絵と同じに進む／「わからない」とまちがい・2もん目／100多い答え・逆に引いた答えの見せ直し／切れ・はみ出し
require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0; if (OUT) fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MT[path.extname(f)] || 'text/plain' }); r.end(b); }); });
function is(k, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('NG', k, JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); } }
var J = JSON.parse(fs.readFileSync(ROOT + '/asobu/jugyou/hako.json')), KM = JSON.parse(fs.readFileSync(ROOT + '/asobu/jugyou/koe_hako.json'));
J.say.forEach(function (x) { is(x[0] + ' 声', fs.existsSync(ROOT + '/asobu/jugyou/koe/hako/' + x[0] + '.mp3') && !!KM[x[0]], true); });
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/jugyou/';
  async function one(z, kind) {
    var w = +z.split('x')[0], h = +z.split('x')[1], tag = z + ' ' + kind + ' ', cx = await br.newContext({ viewport: { width: w, height: h } }), p = await require('./chizu.js')(await cx.newPage()), n = 0; p.setDefaultTimeout(30000); p.on('pageerror', function (e) { bad++; console.log('ERR', tag, e.message); });
    // 声は7倍の速さで流す（声の進みに合わせて絵が動くことは、そのまま確かめられる）。mute＝声が読めない時
    if (kind !== 'ok') await p.addInitScript(function () { window.JGT = 300; }); await p.addInitScript(function () { var P = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { this.playbackRate = 7; if (window.__no) { this.pause(); return Promise.reject(new DOMException('x', 'NotAllowedError')); } return P.call(this); }; }); if (kind === 'mute') await p.route('**/koe/*.mp3', function (r) { r.abort(); });
    var look = async function (k) { await p.waitForTimeout(700); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_' + kind + '_' + ('0' + n++).slice(-2) + k + '.png' }); is(tag + k + ' 切れ', await p.evaluate(function () { var c = document.querySelector('.jg0'); return Array.prototype.filter.call((c || document).querySelectorAll('button,.jgs,.jge,.jgh li,.jgt,h2'), function (b) { var r = b.getBoundingClientRect(); var q = b.matches('.jge') && b.parentNode.getBoundingClientRect(); return r.width && (q && (r.left < q.left || r.right > q.right) || r.bottom > innerHeight + 1 || r.top < -1 || r.right > innerWidth + 1 || r.left < -1 || b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 6 && b.matches('.jgs')); }).map(function (b) { return b.className + b.textContent.slice(0, 12); }).concat((document.querySelector('.jgb:not(.big) svg') || {}).clientHeight < 90 ? ['絵が小さい'] : []); }), []); };
    var wtxt = function (no) { return p.waitForFunction(function (t) { var e = document.querySelector('.jgs'); return e && e.dataset.no === t; }, no); };
    var type = async function (v) { for (var c of String(v).split('').reverse()) await p.click('.jgp [data-n="' + c + '"]:not([disabled])'); await p.click('.jgp [data-ok]'); }, q = async function () { await p.waitForSelector('.jgp [data-n="1"]:not([disabled])'); var t = await p.getAttribute('.jge', 'data-q'), m = /(\d+) − (\d+)/.exec(t); return [+m[1], +m[2]]; };
    await p.goto(url + '#hako' + (kind === 'fast' ? ',fast' : kind === 'check' ? ',check' : '')); await p.waitForSelector('[data-v=go]:not([disabled])'); await look('はじめ');
    if (kind === 'fast' || kind === 'fastng') await p.click('[data-v=try]'); else await p.click('[data-v=go]'); var x, i;
    if (kind === 'fast') { for (i = 0; i < 2; i++) { x = await q(); await look('数字だけ'); await type(x[0] - x[1]); await p.waitForTimeout(300); if (i < 1) await p.waitForFunction(function (o) { return document.querySelector('.jge').dataset.q !== o; }, x[0] + ' − ' + x[1]); } }
    else if (kind === 'check') { x = await q(); await type(x[0] - x[1]); }
    else {
      // いっしょに。ng は「わからない」とまちがいを通る（2問目も出る）
      var ans = async function (no, v, k, bad1) { await wtxt(no); await p.waitForSelector('.jgq [data-v="' + v + '"]:not([disabled])'); if (k) await look(k); if (bad1) { await p.click('.jgq [data-v="' + bad1 + '"]'); await wtxt('re'); await wtxt(no); if (k) await look(k + 'もう1回'); } await p.click('.jgq [data-v="' + v + '"]:not([disabled])'); };
      var tapN = async function (k, n) { for (var i = 0; i < n; i++) { await p.locator('[data-tap=' + k + ']').click({ force: true }); await p.waitForTimeout(260); } };
      var guide = async function (q, a, b, ng, pic) {
        var T = Math.floor(a / 10) % 10, O = a % 10, t = Math.floor(b / 10), o = b % 10, z = a - b; await ans(q + '3b', t + 'こ', pic && 'わたす数', ng && b + 'こ'); await wtxt(q + '4'); is(tag + '印は まだ無い', await p.locator('.cx').count(), 0);
        await wtxt(q + '4'); await p.waitForSelector('[data-tap=loose]'); await tapN('loose', o); await wtxt(q + '5'); await p.waitForFunction(function (w) { return document.querySelector('.jge').dataset.w === w; }, String(O - o)); if (pic) await look('一のくらい');
        await ans(q + '6', '❌ わたせない', pic && 'わたせるか', ng && '⭕ わたせる'); await wtxt('x4'); await p.waitForSelector('[data-tap=box]'); if (pic) await look('あける'); await p.locator('[data-tap=box]').click({ force: true }); await ans('x5', T + 10 + 'こ', pic && 'ふえた', ng && '?'); await wtxt('x6'); await p.waitForSelector('.cx'); if (pic) await look('百に線'); await wtxt('x7'); await p.waitForFunction(function () { return document.querySelector('.jge .up').textContent === '10'; }); if (pic) await look('十に10'); await wtxt(q + '8'); await p.waitForSelector('[data-tap=bags]'); await tapN('bags', t);
        await ans('x9', T + 10 - t + 'こ', pic && 'のこり', ng && '?'); await ans('x10', 'なにも かかない', pic && '百のくらい', ng && '1'); await wtxt(q + '0'); is(tag + '筆算の答え', await p.getAttribute('.jge', 'data-w'), String(z));
      };
      await guide('a', J.two[0][0], J.two[0][1], kind === 'ng', true); if (kind === 'ng') { await wtxt('bb'); await guide('b', J.two[1][0], J.two[1][1], false, false); } await p.waitForSelector('.jgk [data-v=n]'); await look('いっしょに終わり'); await p.click('.jgk [data-v=n]');
      for (i = 0; i < (kind === 'ng' ? 4 : 3); i++) {
        x = await q(); var y = x[0] - x[1]; is(tag + '百からだけ くり下がる', x[0] % 10 >= x[1] % 10 && Math.floor(x[0] / 10) % 10 < Math.floor(x[1] / 10) && y > 9 && y < 100, true);
        if (i === 0) { await p.click('.jgp [data-n="' + y % 10 + '"]:not([disabled])'); await p.locator('[data-tap=box]').click({ force: true }); await p.locator('[data-tap=bags]').click({ force: true }); is(tag + '絵をさわっても、書いた数は消えない', await p.getAttribute('.jge', 'data-w'), String(y % 10)); await look('自分でさわる'); await p.click('.jgp [data-n=x]'); } await look('自分' + (i + 1));
        if (kind === 'ng' && i % 2 === 0) { await type(i ? Math.abs(Math.floor(x[1] / 10) - Math.floor(x[0] / 10) % 10) * 10 + y % 10 : y + 100); await p.waitForFunction(function (l) { return l.indexOf(document.querySelector('.jgs').dataset.no) >= 0; }, i ? ['m2', 'm0', 'e1'] : ['m1']); await wtxt('e3'); await wtxt('n2'); await look('見せ直し'); await wtxt('e8'); is(tag + '見せ直しの答え', await p.getAttribute('.jge', 'data-w'), String(y)); is(tag + '同じ問題', await q(), x); await look('答え直し'); await type(i ? 99 : y); } else await type(y);
        if (i < (kind === 'ng' ? 3 : 2)) await p.waitForFunction(function (o) { return document.querySelector('.jge').dataset.q !== o; }, x[0] + ' − ' + x[1]);
      }
    }
    await p.waitForSelector('.jg0 [data-v=ok]'); await look('終わり'); var r = await p.evaluate(function () { return window.__r; }); is(tag + '結果', [r.n, r.ok, r.last, r.w.length], { ok: [3, 3, true, 0], mute: [3, 3, true, 0], ng: [4, 2, true, 2], fast: [2, 2, true, 0], fastng: [3, 3, true, 1], check: [1, 1, true, 0] }[kind]);
    await p.click('.jg0 [data-v=ok]'); await p.waitForSelector('[data-v=go]'); await cx.close();
  }
  var SIZE = (process.env.SIZES || '810x1010,1080x740,390x664,844x390').split(','), KIND = (process.env.KIND || 'ok,ng,fast,check,mute').split(','), jobs = []; SIZE.forEach(function (z, i) { KIND.forEach(function (k) { if (!i || k === 'ok' || k === 'ng') jobs.push([z, k]); }); });
  for (var i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map(function (j) { return one(j[0], j[1]).catch(function (e) { bad++; console.log('とまった', j, e.message.slice(0, 260), (e.stack || '').match(/jugyou_hako.js:\d+:\d+/g)); }); }));
  console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); process.exit(bad ? 1 : 0);
})();
