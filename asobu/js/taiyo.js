// 太陽神（今日の分・遊べる時間を見せる子）。あそぶページ（ui.js）と取り込みページ（toru/）の両方で使う。絵は img/taiyo/、説明は README「今日の分の太陽神」
// 本人 2026-12-31「羊ではなく、太陽神とし、暗いシーンで、太陽神が紙を食べて明るく太陽が火を灯す。そして、時間とともに暗くなっていく」
// ・火は9つ。問題を解くと 1つずつ ともり、紙で遊べる時間の間は、時間がへると 1つずつ 消える（数は core.js の C.owHi・matomete.js の M.hi）
// ・Taiyo.sora(箱, 火の数)＝箱の背景の絵だけの明るさを変える。人物・字・ボタンは変えない（背景の絵に色を重ねるだけなので、動きは重くならない）
(function (root) {
  'use strict';
  var N = 9;
  function mix(a, b, t) { return a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }); }
  // 絵に掛ける色（上・中・下）。火が全部＝そのまま、半分＝夕方の手前、0＝青い夜明け前。いちばん暗くても、地面と空の形が見える明るさまで
  var AKA = [[255, 255, 255], [255, 255, 255], [255, 255, 255]], NAKA = [[176, 186, 214], [214, 202, 190], [192, 186, 190]], KURA = [[92, 108, 156], [128, 132, 172], [104, 112, 156]];
  function iro(hi) { var p = Math.max(0, Math.min(1, hi / N)); return [0, 1, 2].map(function (i) { return 'rgb(' + (p > 0.5 ? mix(NAKA[i], AKA[i], p * 2 - 1) : mix(KURA[i], NAKA[i], p * 2)).join(',') + ')'; }); }
  function sora(e, hi) {
    if (!e || e.dataset.hi === String(hi)) return; if (e.dataset.sora == null) e.dataset.sora = e.style.backgroundImage; var c = iro(hi), p = hi / N; e.dataset.hi = hi; if (!e.dataset.sora) return;
    e.style.backgroundImage = 'radial-gradient(circle at 50% 0,rgba(255,214,120,' + (0.55 * p).toFixed(2) + '),rgba(255,190,90,0) 75%),linear-gradient(' + c[0] + ',' + c[1] + ' 60%,' + c[2] + '),' + e.dataset.sora; e.style.backgroundBlendMode = 'soft-light,multiply,normal';
  }
  root.Taiyo = { N: N, n: '太陽神', y: 'たいようしん', r: '太陽神《たいようしん》',   // 名前はここの1か所（n 画面の字・y 声・r ふりがな付き）
    src: function (k) { return 'img/taiyo/' + k + '.webp'; }, obi: function (hi) { return 'img/taiyo/obi' + Math.max(0, Math.min(N, hi)) + '.webp'; }, sora: sora, iro: iro };
  if (typeof module !== 'undefined') module.exports = root.Taiyo;
})(typeof window === 'undefined' ? globalThis : window);
