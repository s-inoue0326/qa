// 5さい用「はこを かぞえる」を通す。node asobu/test/hako5.js <qaフォルダ> [写真の出力先]（SIZES=810x1010,… N=1,2,3,4,5）
// 見る物：最後まで行く／外しても進める／切れ／画面に字（かな・漢字）が無い（VOICEVOX の表示のほか）／さわる物が40px以上（iPad では60px以上）
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0, H = require('../dojo/hako5.js'); if (OUT) fs.mkdirSync(OUT, { recursive: true });
function is(k, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('NG', k, JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); } }
for (var n = 1; n < 6; n++) { is('10まで', n * H.K[n] <= 10, true); for (var k = 1; k <= H.K[n]; k++) for (var t = 0; t < 20; t++) { var c = H.cards(n, k); is('カード ' + n + k, [c.length, new Set(c).size, c.indexOf(n * k) >= 0], [3, 3, true]); } }
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, function (e, b) { if (e) { bad++; console.log('404', q.url); r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MT[path.extname(f)] || 'text/plain' }); r.end(b); }); });
srv.listen(0, async function () {
  var br = await pw.chromium.launch({ executablePath: process.env.CHROME || undefined }), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/dojo/hako5.html';
  async function one(z, n) {
    var a = z.split('x'), cx = await br.newContext({ viewport: { width: +a[0], height: +a[1] }, hasTouch: true }), p = await require('./chizu.js')(await cx.newPage()), no = 0, tag = z + ' ' + n + ' '; p.setDefaultTimeout(15000); p.on('pageerror', function (e) { bad++; console.log('ERR', tag, e.message); }); await p.addInitScript(function () { window.DJT = 60; });
    var look = async function (name) {
      await p.waitForTimeout(450); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_' + n + '_' + ('0' + no++).slice(-2) + name + '.png' });
      is(tag + name + ' 切れ・小ささ', await p.evaluate(function () { return [].filter.call(document.querySelectorAll('.dj-root button,.dj-p5,.dj-n5,.dj-tk img'), function (e) { var r = e.getBoundingClientRect(), b = e.tagName === 'BUTTON' && !e.hasAttribute('data-r'); return r.width && getComputedStyle(e).visibility !== 'hidden' && (r.left < -13 || r.right > innerWidth + 13 || r.top < -3 || r.bottom > innerHeight + 1 || b && (r.width < 40 || r.height < 36)); }).map(function (e) { var r = e.getBoundingClientRect(); return e.className + ' ' + [r.left, r.top, r.width, r.height].map(Math.round); }); }), []);
      is(tag + name + ' 字が無い', await p.evaluate(function () { return (document.querySelector('.dj-root').innerText.replace('VOICEVOX:九州そら', '').match(/[ぁ-んァ-ヶ一-龠]/g) || []).join(''); }), '');
    };
    var tap = async function (c, z) { for (; c < z; c++) { await p.waitForFunction(function () { return document.querySelector('.dj-tr').onpointerdown; }); await p.locator('.dj-m5:not(.dj-f)').first().dispatchEvent('pointerdown'); } };
    await p.goto(url); await p.waitForSelector('.dj-s5'); await look('はこを えらぶ'); await p.click('[data-n="' + n + '"]');
    await p.waitForFunction(function () { return document.querySelector('.dj-tr') && document.querySelector('.dj-tr').onpointerdown; }); await look('かぞえる'); await tap(0, n);
    for (var k = 2; k <= H.K[n]; k++) { await p.waitForSelector('.dj-gh5'); if (k === 2) await look('はこを おく'); await p.dispatchEvent('.dj-gh5', 'pointerdown'); await p.waitForFunction(function (m) { return document.querySelectorAll('.dj-m5').length === m && document.querySelector('.dj-tr').onpointerdown; }, n * k); await tap(n * (k - 1), n * k - 1); if (k === H.K[n]) await look('つづき'); await tap(n * k - 1, n * k); }
    var q = H.K[n] > 2 ? [2, H.K[n]] : [1, 2];
    for (var i = 0; i < 2; i++) { var t = q[i] * n; await p.waitForSelector('.dj-c3'); if (i) await look('ふたの中'); await p.waitForFunction(function () { return document.querySelector('.dj-cl').onclick; });
      if (!i) { await p.locator('.dj-c3 button:not([data-c="' + t + '"])').first().click(); await p.waitForFunction(function () { return document.querySelector('.dj-tr').onpointerdown; }); await look('いっしょに'); await tap(0, t); await p.waitForSelector('.dj-c3'); is(tag + '外した札は消える', await p.locator('.dj-c3 button').count(), 2); await p.waitForFunction(function () { return document.querySelector('.dj-cl').onclick; }); }
      await p.click('.dj-c3 [data-c="' + t + '"]'); await p.waitForSelector('.dj-c3 [data-c="' + t + '"]', { state: 'detached' }).catch(function () {}); }
    await p.waitForSelector('.dj-ar'); await look('まきもの'); await p.click('.dj-ar'); await p.waitForSelector('.dj-s5'); await look('たな'); is(tag + '記録', await p.evaluate(function () { return [window.__r.clear, window.__r.solo, window.__r.help]; }), [true, 1, 1]); await cx.close();
  }
  var S = (process.env.SIZES || '810x1010,1080x740,390x700,844x340').split(','), N = (process.env.N || '1,2,3,4,5').split(',').map(Number);
  await Promise.all(S.map(async function (z) { for (var n of N) await one(z, n).catch(function (e) { bad++; console.log('とまった', z, n, e.message.slice(0, 250)); }); }));
  console.log(bad ? 'NG ' + bad : 'はこを かぞえる OK'); await br.close(); process.exit(bad ? 1 : 0);
});
