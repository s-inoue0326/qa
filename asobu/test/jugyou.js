// PLAYWRIGHT=… node asobu/test/jugyou.js <qaフォルダ> [写真の出力先] … 短い授業を、本物の画面で最初から最後まで通す（SIZES=810x1010,… で大きさを選ぶ）
// 見る物：まちがえずに最後まで行く／くり下がりを忘れた答え・2回まちがい／とめる・もう1かい／先に1問／次の日の1問／ボタンと文が切れない／声の無い時も進む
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
    // 声は4倍の速さで流す（声の進みに合わせて絵が動くことは、そのまま確かめられる）。mute＝声が読めない時
    await p.addInitScript(function () { var P = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { this.playbackRate = 4; return P.call(this); }; }); if (kind === 'mute') await p.route('**/koe/*.mp3', function (r) { r.abort(); });
    var look = async function (k) { await p.waitForTimeout(700); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_' + kind + '_' + ('0' + n++).slice(-2) + k + '.png' }); is(tag + k + ' 切れ', await p.evaluate(function () { var c = document.querySelector('.jg0'); return Array.prototype.filter.call((c || document).querySelectorAll('button,.jgs,.jge,.jgh li,.jgt,h2'), function (b) { var r = b.getBoundingClientRect(); var q = b.matches('.jge') && b.parentNode.getBoundingClientRect(); return r.width && (q && (r.left < q.left || r.right > q.right) || r.bottom > innerHeight + 1 || r.top < -1 || r.right > innerWidth + 1 || r.left < -1 || b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 6 && b.matches('.jgs')); }).map(function (b) { return b.className + b.textContent.slice(0, 12); }).concat((document.querySelector('.jgb:not(.big) svg') || {}).clientHeight < 130 ? ['絵が小さい'] : []); }), []); };
    var wtxt = function (no) { var t = J.say.filter(function (x) { return x[0] === no; })[0][1]; return p.waitForFunction(function (t) { var e = document.querySelector('.jgs'); return e && e.textContent.replace(/\u00a0/g, ' ') === t; }, t); };
    var type = async function (v) { for (var c of String(v)) await p.click('.jgp [data-n="' + c + '"]:not([disabled])'); await p.click('.jgp [data-ok]'); }, q = async function () { await p.waitForSelector('.jgp [data-n="1"]:not([disabled])'); var t = await p.textContent('.jge'), m = /(\d+) − (\d+)/.exec(t); return [+m[1], +m[2]]; };
    await p.goto(url + (kind === 'fast' || kind === 'fastng' ? '#fast' : kind === 'check' ? '#check' : '')); await p.waitForSelector('[data-v=go]:not([disabled])'); await look('はじめ');
    if (kind === 'fast' || kind === 'fastng') await p.click('[data-v=try]'); else await p.click('[data-v=go]'); var x, i;
    if (kind === 'fast') { for (i = 0; i < 2; i++) { x = await q(); await look('数字だけ'); await type(x[0] - x[1]); await p.waitForTimeout(300); if (i < 1) await p.waitForFunction(function (o) { return document.querySelector('.jge').textContent.indexOf(o) < 0; }, x[0] + ' − ' + x[1]); } }
    else if (kind === 'check') { x = await q(); await type(x[0] - x[1]); }
    else {
      if (kind === 'fastng') { x = await q(); await type(x[0] - x[1] + 10); x = await q(); await type(x[0] - x[1]); }
      await wtxt('s1'); if (kind === 'ok') { await wtxt('s4'); await p.click('[data-h]'); var t1 = await p.textContent('.jgs'); await p.waitForTimeout(2500); is(tag + 'とめる', await p.textContent('.jgs'), t1); await look('とめた'); await p.click('[data-r]'); await wtxt('s4'); }
      if (kind === 'fastng') await p.click('[data-n]'); else { for (var k of ['s5', 's6', 's7', 's8', 's9']) { await wtxt(k); if (kind === 'ok') await look(k); } await p.click('[data-v=n]'); }
      await wtxt('t2'); await p.waitForSelector('[data-tap=bars]'); await look('くずす'); await p.click('[data-tap=bars]', { force: true }); await p.waitForSelector('.jgq [data-v="2本"]'); await look('何本'); await p.click(kind === 'ng' ? '.jgq [data-v="3本"]' : '.jgq [data-v="2本"]');
      await wtxt('t4'); for (i = 0; i < 6; i++) { await p.locator('[data-tap=ten]').click({ force: true }); await p.waitForTimeout(260); if (i === 2) await look('とる'); } await p.waitForSelector('.jgq [data-v="6"]'); await look('いくつ'); await p.click('.jgq [data-v="6"]'); await p.waitForSelector('.jgq [data-v="26"]'); await p.click(kind === 'ng' ? '.jgq [data-v="36"]' : '.jgq [data-v="26"]'); await p.waitForSelector('.jgk [data-v=n]'); await look('いっしょに終わり'); await p.click('.jgk [data-v=n]');
      for (i = 0; i < 3; i++) {
        x = await q(); is(tag + 'くり下がり', x[1] > x[0] % 10 && x[0] - x[1] > 9 && x[1] < 10, true); await look('自分' + (i + 1)); if (i === 0 && kind === 'ok') { await p.locator('[data-tap=bars]').click({ force: true }); await p.locator('[data-tap=ten]').last().click({ force: true }); await look('自分でさわる'); }
        if (kind === 'ng' && i !== 1) { await type(x[0] - x[1] + (i ? 1 : 10)); await wtxt('d3'); await look('やって見せる'); var y = await q(); is(tag + '同じ問題', y, x); await type(i ? 99 : x[0] - x[1]); } else await type(x[0] - x[1]);
        if (i < 2) await p.waitForFunction(function (o) { return document.querySelector('.jge').textContent.indexOf(o) < 0; }, x[0] + ' − ' + x[1]);
      }
    }
    await p.waitForSelector('.jg0 [data-v=ok]'); await look('終わり'); var r = await p.evaluate(function () { return window.__r; }); is(tag + '結果', [r.n, r.ok, r.last, r.w.length], { ok: [3, 3, true, 0], mute: [3, 3, true, 0], ng: [3, 1, false, 2], fast: [2, 2, true, 0], fastng: [3, 3, true, 1], check: [1, 1, true, 0] }[kind]);
    await p.click('.jg0 [data-v=ok]'); await p.waitForSelector('[data-v=go]'); await cx.close();
  }
  var SIZE = (process.env.SIZES || '810x1010,1080x740,390x664,844x390').split(','), KIND = (process.env.KIND || 'ok,ng,fast,fastng,check,mute').split(','), jobs = []; SIZE.forEach(function (z, i) { KIND.forEach(function (k) { if (!i || k === 'ok' || k === 'ng') jobs.push([z, k]); }); });
  for (var i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map(function (j) { return one(j[0], j[1]).catch(function (e) { bad++; console.log('とまった', j, e.message.slice(0, 260), (e.stack || '').match(/jugyou.js:\d+:\d+/g)); }); }));
  console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); process.exit(bad ? 1 : 0);
})();
