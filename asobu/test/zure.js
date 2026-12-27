// 手書きのずれ：さわった点と、線の出た点の差を測る（計算メモ・漢字）。本人の指摘 2026-12-28「指から2、3センチ離れたところで反応してる」
// PLAYWRIGHT=… node asobu/test/zure.js <qaフォルダ> [写真の出力先]
var path = require('path'), http = require('http'), fs = require('fs'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0;
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.css': 'text/css', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var u = decodeURIComponent(q.url.split('?')[0]); if (u === '/t.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<meta charset=utf-8><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{margin:0;height:100%}#app{height:100%;display:flex;flex-direction:column}.arena{flex:1;min-height:0;background:#cde}.cmd{min-height:300px;background:#326;color:#fff}</style><div id="app"><div class="arena"></div><div class="cmd"><div class="qz">62 − 35 は？</div></div></div><script src="/asobu/js/kakudai.js"></script><script src="/asobu/js/memo.js"></script><script>addEventListener("load",function(){setTimeout(function(){document.querySelector(".qz").textContent="62 − 35 は？"},50)})</script>'); } fs.readFile(path.join(ROOT, u), function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(u)] || 'application/octet-stream' }); r.end(b); }); });
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var br = await pw.chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/t.html', P = [768, 954], L = [1024, 698];
  async function at(name, first, steps) {
    var cx = await br.newContext({ viewport: { width: first[0], height: first[1] }, hasTouch: true }), p = await cx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', function (e) { bad++; console.log('ERR', e.message); }); await p.goto(url); await p.click('.mm [data-m=p]'); await p.waitForTimeout(100);
    var X = { p: p, size: async function (v) { await p.setViewportSize({ width: v[0], height: v[1] }); await p.waitForTimeout(250); }, tap: function (k) { return p.click('.mm [data-m=' + k + ']'); },
      line: async function () { var b = await p.locator('.mm .mp').boundingBox(); await p.mouse.move(b.x + b.width * .6, b.y + b.height * .5); await p.mouse.down(); await p.mouse.move(b.x + b.width * .6 + 60, b.y + b.height * .5 + 30, { steps: 5 }); await p.mouse.up(); },
      zoom: function (o) { return p.evaluate(function (o) { var v = window.visualViewport; Object.keys(o).forEach(function (k) { Object.defineProperty(v, k, { configurable: true, get: function () { return o[k]; } }); }); Kakudai.fit(); dispatchEvent(new Event('resize')); }, o); } };
    for (var s of steps) await s(X); await p.waitForTimeout(150);
    var max = 0, b = await p.evaluate(function () { var r = document.querySelector('.mm .mp').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }), out = [];
    for (var f of [[.45, .3], [.9, .3], [.45, .75], [.7, .75], [.1, .6]]) {   // 5か所に短い線を引き、いちばん新しい線の始まりと比べる
      var x = b[0] + b[2] * f[0], y = b[1] + b[3] * f[1]; if (x > first[0] * 2 || y < 0) continue; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 12, y + 8, { steps: 3 }); await p.mouse.up();
      var g = await p.evaluate(function () { var l = document.querySelectorAll('.mm .mp path'), e = l[l.length - 1]; if (!e) return null; var q = e.getPointAtLength(0), m = e.getScreenCTM(); return [q.x * m.a + m.e, q.y * m.d + m.f, l.length]; }), d = g ? Math.hypot(g[0] - x, g[1] - y) : 999; max = Math.max(max, d); out.push(Math.round(d));
    }
    // 紙が問題の箱に重なっていないか、画面の外へ出ていないか
    var ov = await p.evaluate(function () { var a = document.querySelector('.mm .mp').getBoundingClientRect(), q = document.querySelector('.cmd').getBoundingClientRect(); return Math.round(Math.max(0, Math.min(a.right, q.right) - Math.max(a.left, q.left)) > 3 && Math.min(a.bottom, q.bottom) - Math.max(a.top, q.top) > 3 ? Math.min(a.bottom, q.bottom) - Math.max(a.top, q.top) : 0); });
    var ok = max < 4 && !ov; if (!ok) bad++; console.log(ok ? 'ok' : 'NG', name, 'ずれ ' + Math.round(max) + 'px（' + out.join(' ') + '）', ov ? '問題の箱と ' + ov + 'px 重なる' : ''); if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await p.screenshot({ path: OUT + '/' + name + '.png' }); } await cx.close();
  }
  var line = function (X) { return X.line(); }, clear = function (X) { return X.tap('c'); }, undo = function (X) { return X.tap('u'); }, to = function (v) { return function (X) { return X.size(v); }; }, zoom = function (o) { return function (X) { return X.zoom(o); }; };
  var box = function (h) { return function (X) { return X.p.evaluate(function (h) { document.querySelector('.cmd').style.minHeight = h + 'px'; }, h).then(function () { return X.p.waitForTimeout(150); }); }; };
  await Promise.all([at('縦', P, []), at('横', L, []), at('縦から横', P, [to(L)]), at('書いてから横', P, [line, to(L)]), at('書いてから横、全部消す', P, [line, to(L), clear]), at('書いてから縦、全部消す', L, [line, to(P), clear])]);
  await Promise.all([at('書いてから横、1つ戻す', P, [line, to(L), undo]), at('書いた後に問題の箱が高くなり、全部消す', L, [line, box(480), clear]), at('Safariの帯で低い', L, [zoom({ height: 640, offsetTop: 58 })]), at('大きくなった画面', L, [zoom({ scale: 1.25, offsetLeft: 60, offsetTop: 40 })]), at('大きくなってから全部消す', L, [line, zoom({ scale: 1.25, offsetLeft: 60, offsetTop: 40 }), clear])]);
  console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); process.exit(bad ? 1 : 0);
})();
