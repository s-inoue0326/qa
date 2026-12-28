// 気持ちをしずめる画面（js/shizu.js）の計算と、「おちつけた」の1日1回。 node asobu/test/shizu.js
var S = require('../js/shizu.js'), R = require('../../enkaku/rimo.js'), bad = 0, ck = function (k, ok) { if (!ok) { bad++; console.log('NG', k); } };
var a = { s: 'a', t: 0, x: 0, y: 0 }, b = { s: 'b', t: 0, x: 0, y: 0 };
ck('両手で置く', S.still([a, b], 900)); ck('片手', !S.still([a], 5000)); ck('同じ側に2本', !S.still([a, a], 5000)); ck('たたく', !S.still([a, b], 200));
ck('小さい揺れ', !S.moved(a, 10, 10, 1000) && a.t === 0); ck('こする', S.moved(a, 40, 0, 1000) && a.t === 1000 && !S.still([a, b], 1500));
for (var i = 0; i < 300; i++) ck('息', Math.abs(S.breath(i / 10)) <= 1);
var T = new Date(2026, 11, 28, 19, 0).getTime(), k = function (g, o) { return Object.assign({ sig: g, on: true, seq: 1, ack: 1, at: T - 60000, st: 'stop' }, o); };
ck('しずめている', R.rest(k({ stop: T + 1 }), T)); ck('自分で続けた', !R.rest(k({ stop: T + 1 }, { st: 'f' }), T)); ck('届く前', R.rest(k({ stop: T + 1 }, { st: 'f', at: T - 3000 }), T));
ck('おちつけた が出る', R.can(k({ stop: T + 1 }), T)); ck('30分後は出ない', !R.can(k({ stop: T - 1200001 }), T)); ck('今日はもう押した', !R.can(k({ stop: T + 1, shi: 'good', shiAt: T - 3600000 }), T)); ck('きのう押した', R.can(k({ stop: T + 1, shi: 'good', shiAt: T - 864e5 }), T)); ck('止めていない', !R.can(k({ stop: 0 }), T));
ck('先につづけるを押した', (global.localStorage = { getItem: function () { return JSON.stringify({ q: T - 60000 }); } }) && R.can(k({ stop: 0 }, { key: 'q' }), T)); delete global.localStorage;
ck('合図', JSON.stringify(R.sig({ g: 'x' }, k({}), T)) === '{"shi":"good","stop":0}');
console.log(bad ? 'NG ' + bad : 'shizu OK'); process.exit(bad ? 1 : 0);
