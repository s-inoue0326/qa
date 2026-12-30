// やすむ画面の途中を残す部品（js/tsuzuki.js）の計算。node asobu/test/tsuzuki_yasumu.js
var T = require('../js/tsuzuki.js'), ng = 0, is = function (k, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) { ng++; console.log('NG', k, a, b); } else console.log('ok', k); }, M = 60000, e;
is('30分たったら使わない', [29, 30].map(function (m) { return !!T.live({ d: 'a', t: 0 }, 'a', m * M); }), [true, false]);
is('分を決められる', !!T.live({ d: 'a', t: 0, m: 5 }, 'a', 6 * M), false); is('日が変わったら使わない', T.live({ d: 'a', t: 0 }, 'b', 1), null); is('時計がもどっていたら使わない', T.live({ d: 'a', t: 9 }, 'a', 1), null);
e = { p: 3, n: 0, q: null }; is('進まないまま5回までは続き、6回目に外す', [1, 2, 3, 4, 5, 6].map(function () { return T.again(e); }), [true, true, true, true, true, false]);
e = { p: 3, n: 0, q: null }; var l = []; for (var i = 0; i < 20; i++) { l.push(T.again(e)); e.p++; } is('1秒でも進んでいたら外さない', l.every(Boolean), true);
console.log(ng ? 'NG ' + ng : '全部 ok'); process.exit(ng ? 1 : 0);
