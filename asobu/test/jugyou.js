// PLAYWRIGHT=… node asobu/test/jugyou.js <qaフォルダ> [写真の出力先] … 短い授業を、本物の画面で最初から最後まで通す（SIZES=810x1010,… で大きさを選ぶ）
// 見る物：1つずつの問いに答えて最後まで行く／「わからない」と まちがいの聞き直し・2もん目／くり下がりを忘れた答え・2回まちがい／とめる・もう1かい／先に1問／次の日の1問／ボタンと文が切れない／声の無い時も進む
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0; if (OUT) fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MT[path.extname(f)] || 'text/plain' }); r.end(b); }); });
function is(k, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('NG', k, JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); } }
var J = JSON.parse(fs.readFileSync(ROOT + '/asobu/jugyou/kuri.json')), KM = JSON.parse(fs.readFileSync(ROOT + '/asobu/jugyou/koe.json'));
J.say.forEach(function (x) { is(x[0] + ' 声', fs.existsSync(ROOT + '/asobu/jugyou/koe/' + x[0] + '.mp3') && !!KM[x[0]], true); });
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/jugyou/';
  async function one(z, kind) {
    var w = +z.split('x')[0], h = +z.split('x')[1], tag = z + ' ' + kind + ' ', cx = await br.newContext({ viewport: { width: w, height: h } }), p = await cx.newPage(), n = 0; p.setDefaultTimeout(30000); p.on('pageerror', function (e) { bad++; console.log('ERR', tag, e.message); });
    // 声は7倍の速さで流す（声の進みに合わせて絵が動くことは、そのまま確かめられる）。mute＝声が読めない時
    await p.addInitScript(function () { var P = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { this.playbackRate = 7; if (window.__no) { this.pause(); return Promise.reject(new DOMException('x', 'NotAllowedError')); } return P.call(this); }; }); if (kind === 'mute') await p.route('**/koe/*.mp3', function (r) { r.abort(); });
    var look = async function (k) { await p.waitForTimeout(700); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_' + kind + '_' + ('0' + n++).slice(-2) + k + '.png' }); is(tag + k + ' 切れ', await p.evaluate(function () { var c = document.querySelector('.jg0'); return Array.prototype.filter.call((c || document).querySelectorAll('button,.jgs,.jge,.jgh li,.jgt,h2'), function (b) { var r = b.getBoundingClientRect(); var q = b.matches('.jge') && b.parentNode.getBoundingClientRect(); return r.width && (q && (r.left < q.left || r.right > q.right) || r.bottom > innerHeight + 1 || r.top < -1 || r.right > innerWidth + 1 || r.left < -1 || b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 6 && b.matches('.jgs')); }).map(function (b) { return b.className + b.textContent.slice(0, 12); }).concat((document.querySelector('.jgb:not(.big) svg') || {}).clientHeight < 130 ? ['絵が小さい'] : []); }), []); };
    var wtxt = function (no) { return p.waitForFunction(function (t) { var e = document.querySelector('.jgs'); return e && e.dataset.no === t; }, no); };
    var type = async function (v) { for (var c of String(v)) await p.click('.jgp [data-n="' + c + '"]:not([disabled])'); await p.click('.jgp [data-ok]'); }, q = async function () { await p.waitForSelector('.jgp [data-n="1"]:not([disabled])'); var t = await p.textContent('.jge'), m = /(\d+) − (\d+)/.exec(t); return [+m[1], +m[2]]; };
    await p.goto(url + (kind === 'fast' || kind === 'fastng' ? '#fast' : kind === 'check' ? '#check' : '')); await p.waitForSelector('[data-v=go]:not([disabled])'); await look('はじめ');
    if (kind === 'fast' || kind === 'fastng') await p.click('[data-v=try]'); else await p.click('[data-v=go]'); var x, i;
    if (kind === 'block') { await wtxt('g1'); await p.evaluate(function () { window.__no = 1; }); await p.waitForSelector('.jgn'); var n0 = await p.getAttribute('.jgs', 'data-no'); await p.waitForTimeout(3000); is(tag + '音を断られたら待つ', await p.getAttribute('.jgs', 'data-no'), n0); await look('おとを だす'); await p.evaluate(function () { window.__no = 0; }); await p.click('.jgn'); await wtxt('a2'); await p.click('[data-x]'); await look('やめる？'); n0 = await p.getAttribute('.jgs', 'data-no'); await p.waitForTimeout(1500); is(tag + 'きいている間は進まない', await p.getAttribute('.jgs', 'data-no'), n0); await p.click('[data-y="0"]'); await wtxt('a2b'); await p.click('[data-x]'); await p.click('[data-y="1"]'); await p.waitForSelector('[data-v=go]'); return cx.close(); }
    if (kind === 'fast') { for (i = 0; i < 2; i++) { x = await q(); await look('数字だけ'); await type(x[0] - x[1]); await p.waitForTimeout(300); if (i < 1) await p.waitForFunction(function (o) { return document.querySelector('.jge').textContent.indexOf(o) < 0; }, x[0] + ' − ' + x[1]); } }
    else if (kind === 'check') { x = await q(); await type(x[0] - x[1]); }
    else {
      if (kind === 'fastng') { x = await q(); await type(x[0] - x[1] + 10); x = await q(); await type(x[0] - x[1]); }
      // いっしょに。ng は「わからない」とまちがいを通る（2問目も出る）。ok は1問で終わる
      var ans = async function (no, v, k, bad1) { await wtxt(no); await p.waitForSelector('.jgq [data-v="' + v + '"]:not([disabled])'); if (k) await look(k); if (bad1) { await p.click('.jgq [data-v="' + bad1 + '"]'); await wtxt('re'); await wtxt(no); is(tag + no + ' 聞き直しで答えを見せない', await p.evaluate(function () { return document.querySelector('.jgb').textContent.indexOf('？') >= 0; }), no[0] === 'x' && no !== 'x9'); if (k) await look(k + 'もう1回'); } await p.click('.jgq [data-v="' + v + '"]:not([disabled])'); };
      var guide = async function (q, a, b, ng, pic) {
        var T = Math.floor(a / 10), O = a % 10, L = O + 10 - b; if (pic) { await wtxt(q + '2'); await look('はじめ'); } if (kind === 'ok') { await p.click('[data-r]:not([disabled])'); await p.waitForTimeout(150); is(tag + 'もう1かい きく は、とばさない', await p.getAttribute('.jgs', 'data-no'), q + '2'); }
        await ans(q + '4', 'たりない', pic && 'たりるか', ng && 'たりる'); await wtxt('x4'); await p.waitForSelector('[data-tap=bags]'); await look('あける'); await p.locator('[data-tap=bags]').click({ force: true });
        await ans('x5', O + 10 + 'こ', pic && 'なんこ', ng && '?'); await wtxt(q + '6'); for (i = 0; i < b; i++) { await p.locator('[data-tap=loose]').click({ force: true }); await p.waitForTimeout(260); if (i === 2 && pic) await look('あげる'); }
        await ans('x7', L + 'こ', pic && 'のこり', ng && '?'); await ans('x8', T - 1 + 'つ', pic && 'ふくろ', ng && T + 'つ'); await ans('x9', a - b + 'こ', pic && 'ぜんぶ', ng && a - b + 10 + 'こ');
      };
      await guide('a', J.two[0][0], J.two[0][1], kind === 'ng', true); if (kind === 'ng') { await wtxt('bb'); await guide('b', J.two[1][0], J.two[1][1], false, false); } await p.waitForSelector('.jgk [data-v=n]'); is(tag + '2もん目は、つまずいた時だけ', await p.textContent('.jge'), kind === 'ng' ? '34 − 6 ＝ 28' : '23 − 8 ＝ 15'); await look('いっしょに終わり'); await p.click('.jgk [data-v=n]');
      for (i = 0; i < 3; i++) {
        x = await q(); is(tag + 'くり下がり', x[1] > x[0] % 10 && x[0] - x[1] > 9 && x[1] < 10, true); await look('自分' + (i + 1)); if (i === 0 && kind === 'ok') { await p.locator('[data-tap=bags]').click({ force: true }); await p.locator('[data-tap=loose]').click({ force: true }); await look('自分でさわる'); }
        if (kind === 'ng' && i !== 1) { await type(x[0] - x[1] + (i ? 1 : 10)); await wtxt('d1'); await p.click('[data-h]'); await look('見せ直しをとめる'); await p.click('[data-h]'); await wtxt('n2'); await look('やって見せる'); await wtxt('x7n'); await wtxt('d4'); var y = await q(); is(tag + '同じ問題', y, x); await type(i ? 99 : x[0] - x[1]); } else await type(x[0] - x[1]);
        if (i < 2) await p.waitForFunction(function (o) { return document.querySelector('.jge').textContent.indexOf(o) < 0; }, x[0] + ' − ' + x[1]);
      }
    }
    await p.waitForSelector('.jg0 [data-v=ok]'); await look('終わり'); var r = await p.evaluate(function () { return window.__r; }); is(tag + '結果', [r.n, r.ok, r.last, r.w.length], { ok: [3, 3, true, 0], mute: [3, 3, true, 0], ng: [3, 1, false, 2], fast: [2, 2, true, 0], fastng: [3, 3, true, 1], check: [1, 1, true, 0] }[kind]);
    await p.click('.jg0 [data-v=ok]'); await p.waitForSelector('[data-v=go]'); await cx.close();
  }
  var SIZE = (process.env.SIZES || '810x1010,1080x740,390x664,844x390').split(','), KIND = (process.env.KIND || 'ok,ng,fast,fastng,check,mute,block').split(','), jobs = []; SIZE.forEach(function (z, i) { KIND.forEach(function (k) { if (!i || k === 'ok' || k === 'ng') jobs.push([z, k]); }); });
  for (var i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map(function (j) { return one(j[0], j[1]).catch(function (e) { bad++; console.log('とまった', j, e.message.slice(0, 260), (e.stack || '').match(/jugyou.js:\d+:\d+/g)); }); }));
  console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); process.exit(bad ? 1 : 0);
})();
