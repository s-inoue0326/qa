// 同じ端末にモンタマの画面が2つある時、古い画面が新しい記録を上書きしないか（js/save.js）。node asobu/test/futatsu.js
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), bad = 0, code = fs.readFileSync(path.join(__dirname, '../js/save.js'));
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
var srv = http.createServer(function (q, r) { var js = /save\.js/.test(q.url); r.writeHead(200, { 'content-type': js ? 'text/javascript' : 'text/html' }); r.end(js ? code : '<!doctype html><script src="save.js"></script>'); });
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var url = 'http://127.0.0.1:' + srv.address().port + '/', br = await pw.chromium.launch(), cx = await br.newContext(), A = await require('./chizu.js')(await cx.newPage()), B = await require('./chizu.js')(await cx.newPage()), n = 0; A.on('load', function () { n++; });
  var put = function (p, f) { return p.evaluate(function (f) { window.s = window.s || {}; new Function('s', f)(s); return GameSave.put(s); }, f); }, load = function (p) { return p.evaluate(async function () { window.s = await GameSave.load(); return s && s.coin; }); };
  var side = function (k) { return A.evaluate(function (k) { return new Promise(function (ok) { var q = indexedDB.open('kids_save_en', 1); q.onsuccess = function () { var g = q.result.transaction('save').objectStore('save').get(k); g.onsuccess = function () { q.result.close(); ok(g.result ? g.result.coin : null); }; }; }); }, k); };
  await A.goto(url); await B.goto(url); await put(A, 's.coin=1;s.playSec=10'); await A.waitForTimeout(100); is('写し', await side('kage|main'), 1);
  await A.evaluate(function () { return Promise.all([1, 2, 3].map(function (i) { s.coin = i; return GameSave.put(s); })); }); is('続けて保存しても、自分の分は通る', await load(B), 3);
  await put(B, 's.coin=9;s.playSec=50'); await put(B, 's.coin=10'); n = 0; put(A, 's.coin=4').catch(function () {}); await A.waitForTimeout(800); is('古い画面は書かずに開き直す', [n, await load(A)], [1, 10]); is('古い画面の分も残る', await side('furui|main'), 4);
  await put(A, 's.coin=11'); is('開き直した後は保存できる', await load(A), 11);
  n = 0; B.evaluate(function () { return GameSave.check(s); }).catch(function () {}); await B.waitForTimeout(800); is('画面に戻った時に気づく', await B.evaluate(function () { return typeof s; }), 'undefined'); await load(B); is('同じなら何もしない', await B.evaluate(function () { return GameSave.check(s); }), false);
  // 前の版の画面（印が無い）が、古い状態で上書きした → 次の起動で写しから戻す
  await A.evaluate(function () { return GameSave.putOf('main', { coin: 2, playSec: 20, at: Date.now() + 5 }); }); await A.reload(); await A.evaluate(function () { return GameSave.shade('main', { coin: 11, playSec: 50, sv: 1, at: 1 }); }); await A.evaluate(function () { return GameSave.heal(); }); is('前の版の上書きを戻す', [await load(A), await side('furui0|main')], [11, 2]);
  await A.evaluate(function () { return GameSave.putOf('main', { coin: 12, playSec: 60, at: Date.now() + 9 }); }); await A.evaluate(function () { return GameSave.heal(); }); is('前の版で先へ進んだ分は、そのまま', await load(A), 12);
  await A.evaluate(function () { return GameSave.clear(); }); await A.evaluate(function () { window.s = { coin: 0 }; return GameSave.put(s); }); is('消して始める', await load(A), 0);
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : '全部 ok'); process.exit(bad ? 1 : 0);
})();
