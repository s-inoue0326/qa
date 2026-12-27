// こおりの島の問題（画面を知らない）。段 lv＝k はじめて（計算なし）／a〜d 1〜4年
(function (root) {
  'use strict';
  function r(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function fix(v) { return Math.round(v * 1000) / 1000; }
  var LV = ['k', 'a', 'b', 'c', 'd'];

  // ---- てんびん：左の重さと 同じになるまで、右に おもりをのせる。{ val 左の重さ, u 使えるおもり（大きい順）, n いちばん少ない のせる回数 }。k は 雪だまの数 ----
  var OMO = { k: [[1], 3, 5], a: [[5, 1], 6, 19], b: [[10, 1], 12, 63], c: [[100, 10, 1], 112, 421], d: [[1, 0.1, 0.01], 112, 421] };
  function few(u, v) { var n = 0; u.forEach(function (w) { var k = Math.floor(fix(v / w) + 1e-6); n += k; v = fix(v - k * w); }); return n; }
  function omori(lv) { var o = OMO[lv]; for (;;) { var v = r(o[1], o[2]); if (lv === 'd') v = fix(v / 100); var n = few(o[0], v), z = o[0].every(function (w, i) { return Math.floor(fix(v / w) + 1e-6) % (i ? Math.round(o[0][i - 1] / w) : 99) > 0; }); if (lv !== 'k' && (n < 3 || n > 7 || !z)) continue; return { val: v, u: o[0], n: n }; } }
  // かたむき −1（左が下）〜1（右が下）。ちがいが 小さいほど 小さく、でも 見て分かるだけ残す
  function tilt(val, sum) { var d = fix(sum - val); return !d ? 0 : (d > 0 ? 1 : -1) * (0.22 + 0.78 * Math.min(1, Math.abs(d) / val)); }

  // ---- 氷すべり：N×N の氷。向きを決めると、岩か ふちに当たるまで すべる。{ s 入口の列, g 宝, b 岩, n いちばん少ない回数 }。入口は いちばん手前（y＝N-1）の下 ----
  var DIR = { u: [0, -1], r: [1, 0], d: [0, 1], l: [-1, 0] }, N = 6, SUB = { k: [2, 2, 4], a: [3, 3, 6], b: [3, 4, 7], c: [4, 5, 7], d: [6, 7, 8] };
  function rock(o, x, y) { return x < 0 || y < 0 || x >= N || y >= N || o.b.some(function (q) { return q[0] === x && q[1] === y; }); }
  // すべる：止まる所と、通った ます。宝の上を通ったら そこで止まる
  function slide(o, x, y, k) { var d = DIR[k], path = []; while (!rock(o, x + d[0], y + d[1])) { x += d[0]; y += d[1]; path.push([x, y]); if (x === o.g[0] && y === o.g[1]) return { x: x, y: y, path: path, goal: true }; } return { x: x, y: y, path: path, goal: false }; }
  // いちばん短い すべり方（'urul' など）。無ければ null
  function solve(o, x, y) { var q = [[x, y, '']], seen = {}; seen[x + ',' + y] = 1; while (q.length) { var p = q.shift(), ks = Object.keys(DIR); for (var i = 0; i < 4; i++) { var s = slide(o, p[0], p[1], ks[i]); if (s.goal) return p[2] + ks[i]; var id = s.x + ',' + s.y; if (seen[id]) continue; seen[id] = 1; q.push([s.x, s.y, p[2] + ks[i]]); } } return null; }
  // 行ける所の どこからでも 宝へ行けるか（はまって出られない所を作らない）
  function safe(o) { var q = [[o.s, N - 1]], seen = {}; seen[q[0]] = 1; while (q.length) { var p = q.shift(); if (!solve(o, p[0], p[1])) return false; for (var k in DIR) { var s = slide(o, p[0], p[1], k); if (s.goal || seen[[s.x, s.y]]) continue; seen[[s.x, s.y]] = 1; q.push([s.x, s.y]); } } return true; }
  function suberi(lv) {
    var q = SUB[lv]; for (;;) { var o = { s: r(1, 4), g: [r(0, N - 1), r(0, N - 2)], b: [] }, i; for (i = 0; i < q[2]; i++) o.b.push([r(0, N - 1), r(0, N - 1)]);
      if (o.b.some(function (b, j) { return b + '' === o.g + '' || b[0] === o.s && b[1] === N - 1 || o.b.some(function (c, m) { return m < j && c + '' === b + ''; }); })) continue; var p = solve(o, o.s, N - 1); if (!p || p.length < q[0] || p.length > q[1] || !safe(o)) continue; o.n = p.length; return o; }
  }

  // ---- 雪のつみき：見本と同じ形に つむ。{ w はば（ます）, h 見本の高さの並び, t 作る高さの並び, mode copy 同じ／mirror 鏡／turn 右へ90度, n つみきの数, max いちばん高い段 } ----
  var TUMI = { k: [2, 3, 4, 2, 'copy'], a: [3, 5, 6, 2, 'copy'], b: [3, 7, 9, 3, 'copy'], c: [3, 6, 8, 3, 'mirror'], d: [3, 6, 8, 3, 'turn'] };
  function twist(h, w, mode) { return h.map(function (_, i) { var x = i % w, y = Math.floor(i / w); return mode === 'mirror' ? h[y * w + (w - 1 - x)] : mode === 'turn' ? h[(w - 1 - x) * w + y] : h[i]; }); }
  function tumiki(lv) {
    var q = TUMI[lv], w = q[0]; for (;;) { var h = [], i, n = r(q[1], q[2]); for (i = 0; i < w * w; i++) h.push(0); for (i = 0; i < n; i++) { var c = r(0, w * w - 1); if (h[c] < q[3]) h[c]++; else i--; }
      // つながった1つの形で、上から見て 後ろが かくれすぎない（手前が奥より2段以上 高くない）
      var on = h.map(function (v, k) { return v ? k : -1; }).filter(function (k) { return k >= 0; }), seen = [on[0]]; for (i = 0; i < seen.length; i++) { var x = seen[i] % w, y = Math.floor(seen[i] / w); [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].forEach(function (p) { var k = p[1] * w + p[0]; if (p[0] >= 0 && p[1] >= 0 && p[0] < w && p[1] < w && h[k] && seen.indexOf(k) < 0) seen.push(k); }); }
      if (seen.length !== on.length || Math.max.apply(null, h) < 2 || h.some(function (v, k) { return k >= w && v - h[k - w] > 1; })) continue; var t = twist(h, w, q[4]); if (q[4] !== 'copy' && t + '' === h + '') continue; return { w: w, h: h, t: t, mode: q[4], n: n, max: q[3] }; }
  }

  // ---- すずの うた：鳴った順を おぼえて、同じ順（d は 反対の順）に ふむ。{ n すずの数, seq 鳴る順, back 反対か }。1回目は len 個、2回目は もう1つ ----
  var SUZU = { k: [3, 2], a: [4, 3], b: [5, 3], c: [5, 4], d: [5, 3] };
  function suzu(lv) { var q = SUZU[lv], l = [], x; while (l.length < q[1] + 1) { x = r(0, q[0] - 1); if (x !== l[l.length - 1] && l.filter(function (y) { return y === x; }).length < 2) l.push(x); } return { n: q[0], len: q[1], seq: l, back: lv === 'd' }; }
  // no 回目に ふむ順
  function ans(o, no) { var l = o.seq.slice(0, o.len + no); return o.back ? l.reverse() : l; }

  function make(lv, id) { return id === 'omori' ? omori(lv) : id === 'suberi' ? suberi(lv) : id === 'tumiki' ? tumiki(lv) : suzu(lv); }
  // 氷すべり：これだけ すべっても着かなければ「まちがい」1回（いちばん短い道＋3。5・6さいは ゆるく）
  function many(o, lv) { return lv === 'k' ? o.n * 2 + 4 : o.n + 3; }
  root.Shima2Core = { LV: LV, N: N, DIR: DIR, make: make, few: few, tilt: tilt, slide: slide, solve: solve, safe: safe, many: many, twist: twist, ans: ans, fix: fix };
})(typeof window === 'undefined' ? globalThis : window);
