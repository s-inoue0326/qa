// 「形」の問題の点検：答えが1つに決まるか、選ぶ物が重ならないか、段の上げ下げ
require('../katachi.js'); var K = globalThis.RaceKatachi, bad = 0, seen = {}, i, lv;
function ck(ok, m) { if (!ok) { bad++; console.log('× ' + m); } }
['cnt', 'top', 'turn'].forEach(function (k) { for (lv = 1; lv < 5; lv++) for (i = 0; i < 1500; i++) {
  var q = K.make(lv, Math.random, k), id = k + lv; (seen[id] = seen[id] || {})[q.id] = 1; ck(q.c.length === 4 && q.c.indexOf(q.a) >= 0 && new Set(q.c).size === 4, id + ' 選ぶ物 ' + q.c);
  if (k !== 'turn') ck(K.clear(q.fig.h), id + ' 見えない列'); if (k === 'cnt') ck(+q.a === K.sum(q.fig.h), id + ' 数');
  if (k === 'top') { var a = q.cf[q.c.indexOf(q.a)].h.join(); ck(new Set(q.cf.map(function (f) { return K.slide(f.h); })).size === 4, id + ' ずらした形'); ck(a === q.fig.h.map(function (l) { return l.map(function (x) { return x ? 1 : 0; }); }).join() && new Set(q.cf.map(function (f) { return f.h.join(); })).size === 4, id + ' 図'); }
  if (k === 'turn') ck(q.cf.filter(function (f) { return K.same(q.fig.g, f.g); }).length === 1 && K.same(q.fig.g, q.cf[q.c.indexOf(q.a)].g), id + ' 図');
  if (k !== 'cnt') ck(q.c.every(function (c, j) { return (c === q.a) === !q.hows[j]; }), id + ' 理由'); ck(JSON.stringify(JSON.parse(JSON.stringify(q))) === JSON.stringify(q) && K.svg(q.fig).indexOf('NaN') < 0, id + ' JSON');
} });
var o = { lv: 2 }; K.next(o, false); ck(o.lv === 2, '1問では下げない'); K.next(o, false); ck(o.lv === 1, '2問続けて外れたら下げる'); for (i = 0; i < 5; i++) K.next(o, true); ck(o.lv === 2, '5問続けて合ったら上げる');
console.log(Object.keys(seen).map(function (k) { return k + ':' + Object.keys(seen[k]).length; }).join(' ')); console.log(bad ? '× ' + bad : 'OK'); process.exit(bad ? 1 : 0);
