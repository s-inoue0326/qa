// 考えた時間から放置を外す（clock.js の T.sec。本人 2027-01-01）。node asobu/test/houchi.js
var bad = 0, now = 1e12, ms = 0, f = null, L = {}; Date.now = function () { return now; };
global.requestAnimationFrame = function (g) { f = g; }; global.window = global; global.document = { addEventListener: function () {}, documentElement: { classList: { toggle: function () {} } } }; global.addEventListener = function (k, g) { L[k] = g; };
require('vm').runInThisContext(require('fs').readFileSync(__dirname + '/../js/clock.js', 'utf8')); var C = global.Clock || global.T, T = C && C.sec ? C : Object.keys(global).map(function (k) { return global[k]; }).filter(function (v) { return v && v.sec && v.sawaru; })[0];
function go(s) { for (var i = 0; i < s * 10; i++) { now += 100; ms += 100; f(ms); } } function off(s) { now += s * 1000; ms += s * 1000; f(ms); } function tap() { L.pointerdown(); }
function is(n, a, b) { var k = Math.abs(a - b) <= 0.5; if (!k) bad++; console.log(k ? 'ok' : 'NG', n, a.toFixed(1), k ? '' : '← ' + b); }
function q(g) { tap(); go(1); var t0 = T.active; g(t0); tap(); return T.sec(t0); }
is('ふつうの12秒', q(function () { go(12); }), 12); is('紙で静かに2分50秒', q(function () { go(170); }), 170); is('紙で静かに4分半も、削らない', q(function () { go(270); }), 180); is('メモを書きながら5分は上限の180', q(function () { for (var i = 0; i < 10; i++) { go(30); tap(); } }), 180);
is('6分の放置は ふつうの1問分', q(function () { go(360); }), 24); is('2分考えて、画面が消えて10分', q(function () { go(120); off(600); go(5); }), 24); is('もどって描く前に さわっても同じ', q(function () { go(120); now += 600000; ms += 600000; tap(); go(5); }), 24); is('画面が10秒消えただけ', q(function () { go(40); off(10); go(5); }), 45);
is('60秒考えてから放置は、考えた分を残す', q(function () { go(60); tap(); go(400); }), 60); is('放置の後に考えた分も残す', q(function () { go(400); tap(); go(50); }), 50);
is('ポーズの間に描くのが止まっても 放置ではない', q(function () { go(30); T.pause(true); now += 600000; T.pause(false); ms += 600000; go(20); }), 50); is('ポーズ・休憩は放置ではない', q(function () { go(30); T.pause(true); go(600); T.pause(false); go(20); }), 50); go(400); is('問題の前の放置は関係ない', q(function () { go(15); }), 15);
console.log(bad ? 'NG ' + bad : '全部 ok'); process.exit(bad ? 1 : 0);
