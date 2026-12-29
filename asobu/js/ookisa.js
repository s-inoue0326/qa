// 仲間と敵の大きさ：進化の段が上がるほど、主人公と比べて はっきり大きく見せる。決める所は この RATE の1か所だけ（強さには関係しない。見た目だけ）
// 本人の依頼（2026-12-29）「進化したら さすがに大きくした方がいい」。絵の余白は子ごとにちがうので、絵を1回だけ読んで、体の見える範囲から倍率を出す（新しい子を足しても、表を直さなくてよい）
// Ookisa.box(絵) → [左, 上, 右, 下]（絵の中の割合） Ookisa.size(絵, 姿, 場所, 主人公の見える背たけ) → 絵の1辺の大きさ Ookisa.tall(姿) → 3Dの背たけ
(function (root) {
  'use strict';
  var RATE = { sen: [1, 0.66, 1, 1.4], map: [0.95, 0.64, 0.95, 1.3], cave: [0.9, 0.62, 0.9, 1.2] }, memo = new WeakMap(), N = 80;   // 主人公の背たけを1とした、体の大きさ（高さと幅の まん中）。先頭は 進化しない子（姿0）
  var TALL = [1.5, 1.02, 1.6, 2.4], ONE = 0.72;                                    // 3Dの背たけ（主人公は1.7）。ONE＝四角いブロック1つの姿は、nakama3d.js が 0.72倍にする
  function box(im) {
    var b = memo.get(im); if (b) return b; var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, d, x, y; if (!iw) return null; b = [1, 1, 0, 0];
    try { var c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = N; g.drawImage(im, 0, 0, N, N); d = g.getImageData(0, 0, N, N).data; } catch (e) { d = null; }
    if (d) for (y = 0; y < N; y++) for (x = 0; x < N; x++) if (d[(y * N + x) * 4 + 3] > 60) { b[0] = Math.min(b[0], x / N); b[1] = Math.min(b[1], y / N); b[2] = Math.max(b[2], (x + 1) / N); b[3] = Math.max(b[3], (y + 1) / N); }
    if (b[2] <= b[0]) b = [0.15, 0.25, 0.85, 0.953]; memo.set(im, b); return b;   // 読めない時は、ふつうの余白とみなす
  }
  function size(im, st, at, tall) { var b = box(im), t = RATE[at][st] || RATE[at][0]; if (!b) return 0; var w = b[2] - b[0], h = b[3] - b[1]; return tall * Math.min(t / Math.sqrt(w * h), t * 1.2 / h, t * 1.45 / w); }   // 細長い子・横に長い子が、けたはずれに ならないように おさえる
  // 地図とダンジョンで、主人公と同じ列に付いてくる間だけ、横へ少しずれる量（マス）。now＝いまの量、on＝同じ列か、free(-1か1)＝そのとなりが通れるか
  function slide(now, on, free) { var to = !on ? 0 : now < 0 && free(-1) ? -0.8 : free(1) ? 0.8 : free(-1) ? -0.8 : 0, d = to - now; return Math.abs(d) < 0.16 ? to : now + (d > 0 ? 0.15 : -0.15); }
  root.Ookisa = { slide: slide, box: box, size: size, RATE: RATE, tall: function (st, room) { var t = TALL[st] || TALL[0]; return (room ? Math.min(t, 1.5) : t) / (st === 1 ? ONE : 1); } };
})(window);
