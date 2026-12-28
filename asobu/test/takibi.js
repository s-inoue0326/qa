// たき火のひと休み（js/takibi.js）の決まり：node asobu/test/takibi.js
var D = require('../js/takibi.js').due, K = JSON.parse(require('fs').readFileSync(__dirname + '/../data/rules.json', 'utf8')).takibi, M = 60000, t = 1e12, bad = 0;
function ok(n, v) { if (!v) bad++; console.log((v ? 'ok ' : 'NG ') + n); }
ok('印が無ければ出ない', !D({}, t, null, K)); ok('印があれば出る', D({ mk: t - 5000 }, t, null, K)); ok('古い印では出ない', !D({ mk: t - 4 * M }, t, null, K));
ok('20分に1回まで', !D({ mk: t, last: t - 19 * M }, t, null, K) && D({ mk: t, last: t - 20 * M }, t, null, K)); ok('時計をもどしても止まったままにならない', D({ mk: t, last: t + 99 * M }, t, null, K)); ok('目の休憩が近い時は出ない', !D({ mk: t }, t, 4, K) && D({ mk: t }, t, 6, K) && D({ mk: t }, t, null, K)); ok('10秒', K.sec === 10); process.exit(bad ? 1 : 0);
