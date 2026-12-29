// 終わり方（js/owari.js）の計算。 node asobu/test/owarikata.js
var O = require('../js/owari.js'), M = 6e4, bad = 0, ck = function (k, a, b) { if (a !== b) { bad++; console.log('NG', k, a, b); } };
ck('10分前は昼', O.dusk(10 * M, 30 * M), 0); ck('終わりは夕焼け', O.dusk(0, 30 * M), 0.45); ck('5分だけの時', O.dusk(5 * M, 5 * M), 0); for (var l = 10, w = -1; l >= 0; l -= 0.5) { var d = O.dusk(l * M, 10 * M); if (d < w) { bad++; console.log('NG もどる', l); } w = d; }
ck('6分前', O.turn(6 * M, 10 * M), -1); ck('5分前', O.turn(5 * M, 10 * M), 0); ck('待って3分前', O.turn(3 * M, 10 * M), 0); ck('1分前', O.turn(M, 10 * M), 1); ck('待って10秒前', O.turn(1e4, 10 * M), 1); ck('5秒前は出さない', O.turn(5e3, 10 * M), -1); ck('入れてすぐは出さない', O.turn(5 * M, 5 * M), -1); ck('止まった後', O.turn(-1, 10 * M), -1);
console.log(bad ? 'NG ' + bad : 'owarikata OK'); process.exit(bad ? 1 : 0);
