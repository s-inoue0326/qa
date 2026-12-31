// node asobu/test/mashi.js <qaフォルダ> … 選ぶ問いで まちがえた後（HintBox.mashi）。押し続けるだけでは答えに着かず、止まったままにもならない事を確かめる
process.env.MASHI = '1'; require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), bad = 0;
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : b); }); });
function is(k, ok, v) { if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(v)); }
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var br = await pw.chromium.launch(), p = await br.newPage({ viewport: { width: 1024, height: 620 } }); p.on('pageerror', function (e) { bad++; console.log('ERR', e.message); });
  await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/'); await p.waitForFunction(function () { return window.HintBox && window.Quiz; });
  var dasu = function (c, a) { return p.evaluate(function (x) {
    document.querySelectorAll('.msT').forEach(function (e) { e.remove(); }); var w = document.createElement('div'); w.className = 'msT'; w.style.cssText = 'position:fixed;inset:0;z-index:999;background:#fff'; w.innerHTML = '<div class="sc">' + x[0].map(function (t) { return '<button data-s="' + t + '">' + t + '</button>'; }).join('') + '</div>'; document.body.appendChild(w); var n = 0; window.__m = { ng: [], ok: 0 };
    w.querySelectorAll('[data-s]').forEach(function (b) { b.onclick = function () { if (HintBox.matsu(b)) return; if (b.dataset.s === x[1]) return void __m.ok++; __m.ng.push(b.dataset.s); HintBox.mashi(b.parentNode, x[1], ++n, { KY: function (t) { return t; }, tap: function () {}, ng: function (v) { __m.ng.push(v); }, ok: function () { __m.ok++; } }, b); }; });
  }, [c, a]); };
  var nara = function () { return p.$$eval('.msT [data-s]', function (l) { return l.map(function (b) { return b.dataset.s; }); }); }, m = function () { return p.evaluate(function () { return __m; }); }, mati = function () { return p.waitForSelector('.msT .mati', { state: 'detached' }); }, utu = async function (t) { for (var c of t) await p.click('.msT [data-d="' + c + '"]'); }, osi = function () { return p.$$eval('.msT .mshb .osi', function (l) { return l.map(function (e) { return e.textContent; }).join(''); }); };
  // 数の答え
  for (var i = 0; i < 12; i++) {
    await dasu(['470', '480円', '490円', '481円'], '480円'); var a = await nara(); await p.click('.msT [data-s="470"]'); var b = await nara();
    if (b.length !== 4 || a.indexOf('480円') === b.indexOf('480円') || !await p.locator('.msT .mati').count()) { is('1回目：ボタンは4つのまま、答えの場所が変わる', false, [a, b]); break; }
  }
  if (i === 12) is('1回目：ボタンは4つのまま、答えの場所が変わる', true);
  await mati(); await p.click('.msT [data-s="490円"]'); await p.waitForSelector('.msT [data-d]'); is('2回目：選ぶボタンが無くなり、自分で入れる', !(await nara()).length && await p.locator('.msT .mshb b').count() === 3); is('2回目：まだ何も教えない', await osi() === '', await osi());
  await p.waitForTimeout(3100); await utu('470'); is('考えて まちがい1回：下の位だけ教える', await osi() === '0', await osi()); await mati(); await utu('47'); is('すぐ入れた まちがい：教えない', await osi() === '0', await osi()); await mati(); await p.waitForTimeout(3100); await utu('47'); is('考えて まちがい：下から2つ', await osi() === '80', await osi()); await mati(); await p.waitForTimeout(3100); await utu('5'); is('いちばん上の位は教えない', await osi() === '80', await osi()); await mati(); is('ここまで正解にならない', (await m()).ok === 0); await utu('4'); is('正しく入れたら正解', (await m()).ok === 1, await m());
  // 押し続け：待ち時間は関数の中でも止まる（キーボード・ゲームパッドは .click()）。同じ場所・同じ数字だけでは当たらない
  await dasu(['470', '480', '490', '481'], '480'); is('待ち中の .click() は効かない', await p.evaluate(function () { document.querySelector('.msT [data-s="470"]').click(); for (var i = 0; i < 20; i++) document.querySelectorAll('.msT [data-s]').forEach(function (b) { b.click(); }); return __m.ok === 0 && __m.ng.length === 1; }));
  var onaji = await p.evaluate(function (S) {   // 待ち時間を外して、同じ場所だけを 押し続ける
    var bad = []; S.forEach(function (x) { for (var u = 0; u < 200; u++) for (var pos = 0; pos < x[0].length; pos++) { var w = document.createElement('div'), n = 0, hit = 0; document.body.appendChild(w); w.innerHTML = Quiz.shuffle(x[0], Math.random).map(function (t) { return '<button data-s="' + t + '"></button>'; }).join(''); if (w.children[pos].dataset.s === x[1]) { w.remove(); continue; }
      for (var t = 0; t < 12; t++) { var b = w.children[pos]; if (b.dataset.s === x[1]) { hit = 1; break; } HintBox.mashi(w, x[1], x[2] ? 1 : ++n, { KY: String, tap: function () {}, ng: function () {}, ok: function () {} }, b); } w.remove(); if (hit) bad.push(x[1] + ':' + pos); } }); return bad.length;
  }, [[['154 ＋ 68', '154 − 68'], '154 − 68'], [['引ける', '引けない'], '引ける'], [['5 × 3', '5 ＋ 3', '3 ＋ 3 ＋ 3'], '5 × 3'], [['470', '480', '490', '481'], '480', 1]]); is('同じ場所を押し続けても当たらない', onaji === 0, onaji);
  for (var kd of ['4', '8', '0']) { await dasu(['470', '480', '490', '481'], '480'); await p.click('.msT [data-s="470"]'); await mati(); await p.click('.msT [data-s="490"]'); await p.waitForSelector('.msT [data-d]'); await p.waitForTimeout(3100); for (var q = 0; q < 9; q++) { await mati(); await p.click('.msT [data-d="' + kd + '"]'); } is('「' + kd + '」だけを9回：正解にも、位を教える事にもならない', (await m()).ok === 0 && await osi() === '', [await m(), await osi()]); }
  is('自分で入れる答えの見分け', await p.evaluate(function () { return ['480', '480円', '12こ', '7'].every(HintBox.kazu) && !['3.5', '1/2', '7時30分', '5 × 3', '3あまり2', '引ける', '12 − 4', '12345', '3・5'].some(HintBox.kazu); }));
  // 数でない答え
  await dasu(['引ける', '引けない'], '引ける'); for (var j = 0; j < 3; j++) { var x = await nara(); await p.click('.msT [data-s="引けない"]'); var y = await nara(); if (x.join() !== y.join()) is('2択：並びはかえない', false, [x, y]); await mati(); } is('2択：何回まちがえても、ボタンは残る', (await nara()).length === 2); await p.click('.msT [data-s="引ける"]'); is('2択：正しい方で正解', (await m()).ok === 1);
  console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log('とまった', e.message.slice(0, 800)); process.exit(1); });
