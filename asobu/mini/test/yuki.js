// ごろごろ 雪だるま の注文の点検：node test/yuki.js
var C = require('../yuki_core.js'), bad = 0; function ng(s) { bad++; if (bad < 20) console.log('NG', s); }
'kabcd'.split('').forEach(function (lv) {
  var R = C.RULE[lv], seen = {}, lb = 0, lh = 0; for (var i = 0; i < 6000; i++) {
    var b = C.order(lv, 0, 0, lb), h = C.order(lv, 1, b.a, lh); lb = b.a; lh = h.a; [b, h].forEach(function (q) {
      seen[q.text] = 1; if (!(q.a > q.st)) ng(lv + ' はじめより 小さい ' + q.a); if (q.a !== Math.round(q.a)) ng(lv + ' 整数でない');
      var ok = {}; ok[q.st] = 1; for (var v = q.st; v <= q.a; v++) if (ok[v]) R.add.forEach(function (d) { ok[v + d] = 1; }); if (!ok[q.a]) ng(lv + ' かたまりで 作れない ' + q.a);
      if ((q.a - q.st) % R.cut) ng(lv + ' たき火で もどせない'); if (/undefined|NaN/.test(q.text + q.say)) ng(lv + q.say); if (lv === 'k' && /cm|m/.test(q.text)) ng('はじめて に長さ');
      if (q.how === 'less') { var m = q.text.match(/([\d.]+)(cm|m)[^\d]*([\d.]+)(cm|m)/), a = m[1] * (m[2] === 'm' ? 100 : 1), c = m[3] * (m[4] === 'm' ? 100 : 1); if (Math.abs(a - c - q.a) > 0.01 && !/m\d/.test(q.text)) ng(q.text + ' → ' + q.a); }
      if (q.how === 'r' && q.a / 2 !== Math.round(q.a / 2)) ng('半径が 整数でない');
    }); if (!(h.a < b.a)) ng(lv + ' 頭が 体より 大きい');
  } if (Object.keys(seen).length < 4) ng(lv + ' 注文の種類が 少ない');
}); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
