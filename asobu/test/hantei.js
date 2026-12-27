// 同じ紙・かんたんすぎる紙の判定。node asobu/test/hantei.js
var H = require('../js/hantei.js'), bad = 0; function is(t, a, b) { if (a !== b) { bad++; console.log('NG', t, a, '≠', b); } }
function r(n, f) { var o = []; for (var i = 0; i < n; i++) o.push(f(i)); return o; }
var A = ['7×6', '8×7', '9×4', '3×8', '6×6', '赤い花が 12本、白い花が 9本 あります。ぜんぶで 何本ですか。', '4×7', '5×9'];
is('同じ', H.same(H.fp(A), H.fp(A)), true);
is('読み方のゆれ', H.same(H.fp(A), H.fp(['(1) 7 × 6 =', '② 8×7＝', '9 ✕ 4', '3 x 8', '６×６', '赤い花が12本、白い花が9本あります。全部で何本ですか', '4×7=', '5×9='])), true);
is('一部だけ撮った', H.same(H.fp(A), H.fp(A.slice(2, 7))), true);
is('1問読み落とし・1問読みちがい', H.same(H.fp(A), H.fp(A.slice(1).concat('5×8'))), true);
is('横に読むか、縦に読むか', H.same(H.fp(A), H.fp([A[0], A[2], A[4], A[6], A[1], A[3], A[5], A[7]])), true);
is('別の紙', H.same(H.fp(A), H.fp(['2×6', '8×7', '9×3', '3×8', '6×5', '4×8', '5×7'])), false);
is('少しだけ同じ', H.same(H.fp(A), H.fp(['7×6', '1×2', '3×3'])), false);
is('計算の記号がちがう', H.same(H.fp(['8+2', '7+2', '6+3']), H.fp(['8-2', '7-2', '6-3'])), false);
is('漢字の紙', H.same(H.fp(['「水」の読み', '「火」の読み', '「山」の読み']), H.fp(['「水」の 読み', '「火」の読み。', '「山」の読み'])), true); is('漢字の別の紙', H.same(H.fp(['「水」の読み', '「火」の読み', '「山」の読み']), H.fp(['「川」の読み', '「田」の読み', '「山」の読み'])), false);
is('読めない紙は止めない', H.same(H.fp([]), H.fp([])), false); is('1問だけの紙', H.same(H.fp(['7×6']), H.fp(['7×6'])), true); is('1問だけと、たくさん', H.same(H.fp(['7×6']), H.fp(A)), false);
// くり上がりの足し算36枚から10問ずつ選んだ、別の紙どうし。まちがえて「同じ」にしないか
var F = []; for (var i = 2; i < 10; i++) for (var j = 11 - i; j < 10; j++) F.push(i + '+' + j); var x = 7, rnd = function () { return x = x * 16807 % 2147483647, x / 2147483647; }, pick = function (n) { var l = F.slice(), o = []; while (o.length < n) o.push(l.splice(Math.floor(rnd() * l.length), 1)[0]); return o; }, ng = 0;
r(20000, function () { if (H.same(H.fp(pick(10)), H.fp(pick(10)))) ng++; }); if (ng > 10) { bad++; console.log('NG 別の紙を同じとまちがえる', ng); } console.log('別の計算の紙を「同じ」とまちがえた割合', ng / 200 + '%');
var n2 = 0; r(5000, function () { if (H.same(H.fp(F), H.fp(pick(10)))) n2++; }); is('全部の表と、ぬき出しの紙', n2 < 25, true);
[[2, 1, false], [2, 2, false], [3, 1, true], [3, 2, false], [4, 2, true], [2, 4, false], [0, 1, false], [3, 0, false], [1, 1, false]].forEach(function (z) { is('学年' + z, H.easy(z[0], z[1]), z[2]); });
is('前に食べた紙だけを見る', H.find(H.fp(A), ['b'], { a: H.fp(A), b: H.fp(['1×1', '2×2', '3×3']) }), ''); is('見つける', H.find(H.fp(A), ['a', 'b'], { a: H.fp(A) }), 'a');
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
