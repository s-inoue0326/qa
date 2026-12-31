// 気持ちをしずめる画面の玉：反応しなくなっても進めるか。PLAYWRIGHT=… node asobu/test/shizu_yubi.js [qaフォルダ] [写真の出力先]
//   片手だけでも6秒でたまる・たたくだけではたまらない・動きが止まったら出し直す（たまった分は残る）・お手本は左右同時・指を取り上げられた回数が左右別に残る
var http = require('http'), fs = require('fs'), path = require('path'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0;
var M = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp' };
function is(k, ok, v) { if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, v == null ? '' : JSON.stringify(v)); }
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.setHeader('content-type', M[f.split('.').pop()] || 'application/octet-stream'); r.end(b); }); });
(async function () {
  await new Promise(function (k) { srv.listen(0, k); }); var br = await pw.chromium.launch();
  async function open(raf) {
    var c = await br.newContext({ viewport: { width: 1024, height: 675 }, hasTouch: true }), p = await c.newPage(); p.on('pageerror', function (e) { bad++; console.log('ERR', e.message); });
    if (raf) await p.addInitScript(function () { var R = window.requestAnimationFrame; window.requestAnimationFrame = function (f) { return window.__dead ? 0 : R.call(window, f); }; });
    await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/piano/'); await p.waitForFunction(function () { return window.Shizu; });
    await p.evaluate(function () { var b = document.createElement('div'); b.style.cssText = 'position:fixed;inset:0;z-index:9999'; document.body.appendChild(b); window.__u = null; window.__e = Shizu.lay(b, { id: Date.now() + 6e5, go: function () {}, note: function (u) { window.__u = Object.assign({}, u); } }); });
    await p.waitForSelector('.szm'); await p.waitForTimeout(3700); p.c = await c.newCDPSession(p); return p;
  }
  var t = function (p, k, l) { return p.c.send('Input.dispatchTouchEvent', { type: k, touchPoints: l }); }, d = function (p) { return p.evaluate(function () { return (JSON.parse(localStorage.kids_shizu || '{}').st || {}).d || 0; }); }, W = function (p, m) { return p.waitForTimeout(m); };
  var one = async function (k, x) { var p = await open(), P = [{ x: x, y: 470, id: 0 }]; await t(p, 'touchStart', P); await W(p, 5000); var a = await d(p); await W(p, 5000); var b = await d(p); is(k + '：5秒ではたまらず、6秒を過ぎるとたまる', a === 0 && b > 1.5, [a, b]); await t(p, 'touchEnd', []); await W(p, 200); await t(p, 'touchStart', P); await W(p, 3000); is(k + '：離して置き直しても、続けてたまる', await d(p) > b + 1); is(k + '：記録', (await p.evaluate(function () { return window.__u; })).e === 1); await p.close(); };
  var tap = async function () { var p = await open(); for (var i = 0; i < 30; i++) { await t(p, 'touchStart', [{ x: 170, y: 470, id: 0 }, { x: 850, y: 470, id: 1 }]); await W(p, 120); await t(p, 'touchEnd', []); await W(p, 120); } is('たたくだけでは たまらない', await d(p) === 0); await p.close(); };
  var cancel = async function () {
    var p = await open(); await t(p, 'touchStart', [{ x: 170, y: 470, id: 0 }, { x: 850, y: 470, id: 1 }]); await W(p, 1500); is('両手はすぐたまる', await d(p) > 0); await t(p, 'touchCancel', []); await W(p, 300); is('取り上げられた回数（左・右）', JSON.stringify(await p.evaluate(function () { return [window.__u.l, window.__u.r]; })) === '[1,1]');
    await t(p, 'touchStart', [{ x: 170, y: 470, id: 0 }]); await W(p, 900); await t(p, 'touchEnd', []); await W(p, 1800); var o = await p.evaluate(function () { return [].map.call(document.querySelectorAll('.szm img'), function (i) { return i.getAnimations()[0].currentTime; }); }); is('お手本は左右同時', Math.abs(o[0] - o[1]) < 30, o); if (OUT) await p.screenshot({ path: OUT + '/shizu_yubi.png' }); await p.close();
  };
  var dead = async function () { var p = await open(true); await t(p, 'touchStart', [{ x: 170, y: 470, id: 0 }, { x: 850, y: 470, id: 1 }]); await W(p, 3500); await t(p, 'touchEnd', []); var a = await d(p); await p.evaluate(function () { window.__dead = 1; }); await W(p, 1500); await p.evaluate(function () { window.__dead = 0; }); await W(p, 5500); is('止まったら出し直す', (await p.evaluate(function () { return window.__u && window.__u.s; })) === 1); await W(p, 2500); await t(p, 'touchStart', [{ x: 170, y: 470, id: 0 }, { x: 850, y: 470, id: 1 }]); await W(p, 2500); var b = await d(p); is('たまった分は残り、また進む', a > 1 && b > a + 0.5, [a, b]); await p.close(); };
  await Promise.all([one('左だけ', 170), one('右だけ', 850), tap(), cancel(), dead()]); console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log('とまった', e.message.slice(0, 500)); process.exit(1); });
