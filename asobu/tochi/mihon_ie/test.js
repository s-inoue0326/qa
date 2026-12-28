// 見本の計算の点検：node asobu/tochi/mihon_ie/test.js
var K = require('./kumu.js'), ng = 0; function ok(t, v) { if (!v) ng++; console.log((v ? '○ ' : '× ') + t); }
K.LIST.filter(function (o) { return !o.free; }).forEach(function (o) {
  var l = [], good = true; o.ans.forEach(function (b) { var r = K.rest(l, b, [o.W, o.D]); if (!r.ok || r.y !== b.y) { good = false; console.log(b, r); } l.push(b); });
  ok(o.age + '：答えは下から順に置ける', good); ok(o.age + '：マスが重ならない', Object.keys(K.map(l)).length === l.reduce(function (s, b) { return s + b.n; }, 0)); ok(o.age + '：ゆれても1つにつながっている', Math.max.apply(null, K.parts(l)) === 0); ok(o.age + '：3つの図が合う', ['mae', 'yoko', 'ue'].every(function (k) { return K.same(o.want[k], K.views(l, o.D)[k]); }));
});
var a = [{ n: 2, x: 0, y: 0, z: 0, r: 0 }, { n: 2, x: 2, y: 0, z: 0, r: 0 }, { n: 2, x: 0, y: 1, z: 0, r: 0 }, { n: 2, x: 2, y: 1, z: 0, r: 0 }];
ok('つぎ目がそろうと 2つに分かれる', Math.max.apply(null, K.parts(a)) === 1); ok('そろった つぎ目が 見つかる', K.seams(a).length === 1 && K.seams(a)[0].far); K.LIST.forEach(function (o) { ok(o.age + '：答えに そろった つぎ目は無い', !K.seams(o.ans).length); });
ok('はしだけに のせると落ちる', !K.rest([{ n: 1, x: 0, y: 0, z: 0, r: 0 }], { n: 3, x: 0, z: 0, r: 0 }, [4, 1]).ok); ok('両はしに のせれば かかる', K.rest([{ n: 1, x: 0, y: 0, z: 0, r: 0 }, { n: 1, x: 2, y: 0, z: 0, r: 0 }], { n: 3, x: 0, z: 0, r: 0 }, [4, 1]).ok); ok('はみ出すと置けない', !K.rest([], { n: 3, x: 2, z: 0, r: 0 }, [4, 1]).ok);
console.log(ng ? 'NG ' + ng : 'すべて○'); process.exitCode = ng ? 1 : 0;
