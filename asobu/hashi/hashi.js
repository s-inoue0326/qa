// はかって なおす はし（2026-12-31、本人「橋を作る」。ゲームからは まだ つながっていない、試しのページ）
// 紙（kami.pdf）に描いた板を、本物の ものさしで はかる → 数を入れる → その長さの板が、橋に のる
// ・はからないと答えが出ない。まちがえても答えは言わず、ものさしの当て方の絵を出す（例の長さは、紙に無い長さ）
// ・点数・時間せいげん・コイン・遊ぶ時間は付けない。おもしろいかどうかだけを見るため
// ・板の長さの合計は、どの紙も 450mm（川のはば）。紙の長さを変える時は、ここと kami.html の両方が同じ PAPERS を読む
// ・記録は localStorage の qa_hashi（この端末の中と、いつもの控え）
(function (root) {
  'use strict';
  // n＝板の長さ（mm）、x・r＝紙の上での左の空き（mm）と傾き（度）。hosi は □（15mm）いくつ分かの2本くらべ [上, 下]、s＝それぞれの左の空き（mm）。右に出ている方が長い、とは限らないように ずらす
  var PAPERS = {
    maru: { m: '○', n: [70, 40, 110, 55, 83, 92], x: [0, 60, 20, 80, 10, 45], r: [0, 0, 0, 0, 0, 0] },
    sikaku: { m: '□', n: [60, 90, 50, 74, 108, 68], x: [70, 10, 40, 85, 0, 30], r: [0, 0, 0, 0, 0, 0] },
    hosi: { m: '☆', b: 15, n: [[6, 5], [7, 8], [8, 9], [7, 6]], s: [[0, 8], [30, 0], [20, 0], [0, 32]] }
  };
  function len(p, i) { var P = PAPERS[p], v = P.n[i]; return P.b ? Math.max(v[0], v[1]) * P.b : v; }
  // ものさしの読みは、1mm までのずれを合っている事にする
  function judge(L, v) { return Math.abs(v - L) <= 1; }
  // まちがい方 → 見せる絵。zero＝はしを0に合わせる、mm＝小さい目もりの数え方。w＝この板でまちがえた数
  // old＝この板で前に出した絵。同じ絵が2回続いたら、もう一方にする
  function hint(L, v, w, old) { var n = (old || []).length; if (n > 1 && old[n - 1] === old[n - 2]) return old[n - 1] === 'mm' ? 'zero' : 'mm'; if (Math.abs(v - L - 10) <= 1) return 'zero'; if (Math.floor(v / 10) === Math.floor(L / 10) || v === L / 10) return 'mm'; return w % 2 ? 'zero' : 'mm'; }
  // よそうと くらべた言葉。良い悪いは言わない
  function kurabe(y, L) { var d = Math.abs(y * 10 - L); return d <= 5 ? 'よそうと ほとんど おなじ！' : 'よそうより ' + (L > y * 10 ? 'ながかったね' : 'みじかかったね'); }
  function cm(L) { return Math.floor(L / 10) + 'cm' + (L % 10 ? ' ' + L % 10 + 'mm' : ''); }
  var X = { PAPERS: PAPERS, len: len, judge: judge, hint: hint, kurabe: kurabe, cm: cm };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Hashi = X;
})(typeof window !== 'undefined' ? window : globalThis);
