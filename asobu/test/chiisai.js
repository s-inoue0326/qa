// 小さい子の入口の問題：答えが1つだけ・選ぶ物が4つで重ならない・数が合う を、各段2000回ずつ。node asobu/test/chiisai.js
var Ch = require('../js/chiisai.js').Chiisai, bad = 0; function ng() { bad++; if (bad < 20) console.log.apply(console, ['NG'].concat([].slice.call(arguments))); }
Ch.KINDS.forEach(function (k) { for (var lv = 0; lv < Ch.LV[k]; lv++) for (var i = 0; i < 2000; i++) {
  var x = Ch.make(k, lv, Math.random, ''), h = x.op.map(function (o) { return o.h; }), a = x.op.filter(function (o) { return o.a; });
  if (h.length !== 4 || new Set(h).size !== 4 || a.length !== 1) ng(k, lv, JSON.stringify(x));
  if (k === 'kazu' && (x.show.length !== x.n || a[0].h.indexOf('<b>' + x.n + '</b>') || x.n > [3, 5, 10, 5, 10][lv])) ng('数', lv, JSON.stringify(x));
  if (k === 'kotoba' && lv === 2 && x.show[0] !== 'ぞ' && (!/^(.).+ の、\1。/.test(x.yo || '') || x.yo.indexOf('undefined') >= 0 || x.op.some(function (o) { return x.yo.indexOf(o.say) >= 0; }))) ng('声の見本', x.yo);
  if (k === 'onaji' && lv < 2 && a[0].h !== x.show[0]) ng('同じ', JSON.stringify(x));
  if (k === 'onaji' && lv >= 2) { var t = x.show.slice(0, -1).concat(a[0].h), n = lv === 2 ? 2 : 3; t.forEach(function (v, j) { if (v !== t[j % n]) ng('並び', t.join('')); }); }
} });
if (Ch.next('kazu', 4, 3) !== 4 || Ch.next('kazu', 0, 0) !== 0 || Ch.next('kazu', 1, 3) !== 2 || Ch.next('kazu', 1, 2) !== 1 || Ch.next('kazu', 1, 1) !== 0) ng('段の上げ下げ');
console.log(bad ? 'NG ' + bad : 'OK 小さい子の入口'); process.exit(bad ? 1 : 0);
