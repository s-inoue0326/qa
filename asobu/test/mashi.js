// node asobu/test/mashi.js <qaフォルダ> … 選ぶ問いで まちがえた後（HintBox.mashi）。押し続けるだけでは答えに着かず、止まったままにもならない事を確かめる
require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), bad = 0;
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : b); }); });
function is(k, ok, v) { if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(v)); }
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var br = await pw.chromium.launch(), p = await br.newPage({ viewport: { width: 1024, height: 620 } }); p.on('pageerror', function (e) { bad++; console.log('ERR', e.message); });
  await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/'); await p.waitForFunction(function () { return window.HintBox && window.Quiz; });
  var dasu = function (c, a) { return p.evaluate(function (x) {
    document.querySelectorAll('.msT').forEach(function (e) { e.remove(); }); var w = document.createElement('div'); w.className = 'msT'; w.style.cssText = 'position:fixed;inset:0;z-index:999;background:#fff'; w.innerHTML = '<div class="sc">' + x[0].map(function (t) { return '<button data-s="' + t + '">' + t + '</button>'; }).join('') + '</div>'; document.body.appendChild(w); var n = 0; window.__m = { ng: [], ok: 0 };
    w.querySelectorAll('[data-s]').forEach(function (b) { b.onclick = function () { if (b.dataset.s === x[1]) return void __m.ok++; __m.ng.push(b.dataset.s); HintBox.mashi(b.parentNode, x[1], ++n, { KY: function (t) { return t; }, tap: function () {}, ng: function (v) { __m.ng.push(v); }, ok: function () { __m.ok++; } }); }; });
  }, [c, a]); };
  var nara = function () { return p.$$eval('.msT [data-s]', function (l) { return l.map(function (b) { return b.dataset.s; }); }); }, m = function () { return p.evaluate(function () { return __m; }); }, mati = function () { return p.waitForSelector('.msT .mati', { state: 'detached' }); }, utu = async function (t) { for (var c of t) await p.click('.msT [data-d="' + c + '"]'); }, osi = function () { return p.$$eval('.msT .mshb .osi', function (l) { return l.map(function (e) { return e.textContent; }).join(''); }); };
  // 数の答え
  for (var i = 0; i < 12; i++) {
    await dasu(['470', '480円', '490円', '481円'], '480円'); var a = await nara(); await p.click('.msT [data-s="470"]'); var b = await nara();
    if (b.length !== 4 || a.indexOf('480円') === b.indexOf('480円') || !await p.locator('.msT .mati').count()) { is('1回目：ボタンは4つのまま、答えの場所が変わる', false, [a, b]); break; }
  }
  if (i === 12) is('1回目：ボタンは4つのまま、答えの場所が変わる', true);
  await mati(); await p.click('.msT [data-s="490円"]'); await p.waitForSelector('.msT [data-d]'); is('2回目：選ぶボタンが無くなり、自分で入れる', !(await nara()).length && await p.locator('.msT .mshb b').count() === 3); is('2回目：まだ何も教えない', await osi() === '', await osi());
  await utu('470'); is('まちがい1回：下の位だけ教える', await osi() === '0', await osi()); await mati(); await utu('47'); is('まちがい2回：下から2つ', await osi() === '80', await osi()); await mati(); await utu('5'); is('いちばん上の位は教えない', await osi() === '80', await osi()); await mati(); is('ここまで正解にならない', (await m()).ok === 0); await utu('4'); is('正しく入れたら正解', (await m()).ok === 1, await m());
  // 数でない答え
  await dasu(['引ける', '引けない'], '引ける'); for (var j = 0; j < 4; j++) { var x = await nara(); await p.click('.msT [data-s="引けない"]'); var y = await nara(); if (x.indexOf('引ける') === y.indexOf('引ける')) is('2択：左右が入れかわる', false, [x, y]); await mati(); } is('2択：何回まちがえても、ボタンは残る', (await nara()).length === 2); await p.click('.msT [data-s="引ける"]'); is('2択：正しい方で正解', (await m()).ok === 1);
  console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log('とまった', e.message.slice(0, 800)); process.exit(1); });
