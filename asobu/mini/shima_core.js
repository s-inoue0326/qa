// ぼうけんアイランドの問題（画面を知らない）。段 lv＝k はじめて（計算なし）／a〜d 1〜4年
(function (root) {
  'use strict';
  function r(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function mix(l) { for (var i = l.length - 1; i > 0; i--) { var j = r(0, i), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  function fix(v) { return Math.round(v * 1000) / 1000; }

  // ---- 橋：板を ならべて ちょうどの長さにする。{ val 川のはば（数）, len 川のはば（ます）, v 板の数の並び, need 正しい組の まい数 } ----
  //  [小, 大, きざみ, 板の数, ます（0＝数と同じ）]
  var SPAN = { k: [[3, 4, 1, 1, 0], [4, 5, 1, 1, 0]], a: [[5, 7, 1, 2, 0], [10, 10, 1, 2, 0]], b: [[10, 11, 1, 2, 0], [12, 14, 1, 2, 0]], c: [[100, 100, 5, 2, 10], [100, 100, 1, 2, 10]], d: [[1, 1, 0.05, 2, 10], [1000, 1000, 50, 3, 10]] };
  function subsets(v, t, max) { var out = []; (function go(i, l, s) { if (Math.abs(s - t) < 1e-6) { out.push(l); return; } if (s > t || l.length >= (max || 9)) return; for (; i < v.length; i++) go(i + 1, l.concat(i), s + v[i]); })(0, [], 0); return out; }
  function span(lv, no) {
    var q = SPAN[lv][no], u = q[2], n = q[3];
    for (;;) {
      var t = q[0] === q[1] ? q[0] : r(q[0], q[1]), v = [], left = t, i, x;
      if (n === 1) v = [t]; else { for (i = 1; i < n; i++) { x = fix(u * r(Math.max(1, Math.round(t * 0.12 / u)), Math.round((left - t * 0.12 * (n - i)) / u))); v.push(x); left = fix(left - x); } v.push(left); }
      if (v.some(function (y) { return y <= 0 || t < 15 && t > 9 && y > 9; }) || n > 1 && v[0] === v[1] || v.some(function (y, j) { return v.indexOf(y) !== j; })) continue;
      if (u === 1 && t === 100 && v[0] % 10 === 0) continue;
      var size = lv === 'k' ? 4 : 5; for (i = 0; v.length < size && i < 200; i++) { x = lv === 'k' ? r(2, 6) : u === 1 && t === 100 || u === 0.05 ? fix(t - v[r(0, 1)] + (i % 2 ? 10 : 1) * (u === 1 ? 1 : 0.05) * (i % 3 ? 1 : -1) * (u === 1 ? 1 : i % 2 ? 0.2 : 1)) : fix(u * r(1, Math.min(t > 20 ? 99 : 9, Math.round(t * 0.85 / u)))); if (u === 0.05) x = fix(Math.round(x / 0.05) * 0.05); if (x > 0 && (x < t * 0.95 || lv === 'k') && v.indexOf(x) < 0) v.push(x); }
      if (v.length < size) continue; var w = subsets(v, t); if (!w.length || w.length > 2 || lv !== 'k' && w.some(function (l) { return l.length < 2; })) continue;
      return { val: t, len: q[4] || t, v: lv === 'k' ? v.sort(function (a, b) { return a - b; }) : mix(v), need: n };
    }
  }
  // いま置いてある板（番号の並び）に もう1まい足した時：ok 渡れる／over 長すぎ／more まだ足せる／dead もう どれを足しても合わない
  function lay(o, put) { var s = put.reduce(function (a, i) { return a + o.v[i]; }, 0), left = fix(o.val - s); if (Math.abs(left) < 1e-6) return { k: 'ok', left: 0 }; if (left < 0) return { k: 'over', left: left }; var rest = o.v.filter(function (_, i) { return put.indexOf(i) < 0; }); return { k: subsets(rest, left).length ? 'more' : 'dead', left: left }; }

  // ---- とび石：きまりの順に わたる。{ seq 正しい並び, rows 1列3つの数, by いくつずつ, rule 言葉 } ----
  function stones(lv) {
    var by, st, n = 5, l = { k: [[1, 1]], a: [[2, 2], [10, 10], [-1, 10]], b: [[5, 5], [3, 3], [100, 100]], c: [[6, 6], [7, 7], [8, 8], [4, 4]], d: [[25, 25], [0.3, 0.3], [15, 15], [-7, 70]] }[lv], q = l[r(0, l.length - 1)]; by = q[0]; st = q[1]; var seq = [], i;
    for (i = 0; i < n; i++) seq.push(fix(st + by * i));
    var was = -1, rows = seq.map(function (a, k) { var c = [a], w = Math.abs(by), d = w < 1 ? [0.1, -0.1, 0.2] : w === 1 ? [1, 2, -2, 3] : w >= 10 ? [w / 5, -w / 5, w * 2, Math.round(w / 2)] : [1, -1, 2, -2]; mix(d).forEach(function (x) { var y = fix(a + x); if (c.length < 3 && y > 0 && c.indexOf(y) < 0 && (k < 1 || y !== seq[k - 1])) c.push(y); }); for (var y = a + w; c.length < 3; y = fix(y + w)) if (c.indexOf(y) < 0) c.push(y); do mix(c); while (was >= 0 && Math.abs(c.indexOf(a) - was) > 1); was = c.indexOf(a); return c; });   // となりの列の正しい石は 1つ横まで（遠すぎると、わかっていても とどかない）
    return { seq: seq, rows: rows, by: by, rule: lv === 'k' ? '1から じゅんばんに' : by < 0 ? st + 'から ' + -by + 'ずつ へらして' : by + 'とび' };
  }

  // ---- カメの お使い：5×5 のます。{ s 始まり [x,y], g 宝, b じゃまな石 [[x,y]…], n いちばん短い歩数 }（y は 0 がいちばん奥） ----
  var DIR = { u: [0, -1], r: [1, 0], d: [0, 1], l: [-1, 0] }, N = 5, ROUTE = { k: [3, 3, 0], a: [4, 5, 0], b: [5, 6, 3], c: [7, 8, 5], d: [9, 11, 7] };
  function short(o) { var q = [[o.s[0], o.s[1], '']], seen = {}; seen[o.s] = 1; while (q.length) { var p = q.shift(); if (p[0] === o.g[0] && p[1] === o.g[1]) return p[2]; Object.keys(DIR).forEach(function (k) { var x = p[0] + DIR[k][0], y = p[1] + DIR[k][1], z = x + ',' + y; if (x < 0 || y < 0 || x >= N || y >= N || seen[z] || o.b.some(function (b) { return b[0] === x && b[1] === y; })) return; seen[z] = 1; q.push([x, y, p[2] + k]); }); } return null; }
  function route(lv) { var q = ROUTE[lv]; for (;;) { var o = { s: [2, 4], g: [r(0, 4), r(0, 4)], b: [] }, i; if (lv === 'c' || lv === 'd') o.s = [r(0, 1) * 4, 4]; for (i = 0; i < q[2]; i++) o.b.push([r(0, 4), r(0, 4)]); if (o.b.some(function (b, j) { return b + '' === o.s + '' || b + '' === o.g + '' || o.b.some(function (c, m) { return m < j && c + '' === b + ''; }); })) continue; var p = short(o); if (!p || p.length < q[0] || p.length > q[1]) continue; if (lv === 'k' && !/^(.)\1*(.)\2*$/.test(p) || /^(.)\1*$/.test(p)) continue; o.n = p.length; return o; } }
  // 命令（'uurr'）どおりに進む。{ path 通った ます, at 止まった所の番号（ぶつかった時）, ok 宝に着いた }
  function walk(o, prog) { var x = o.s[0], y = o.s[1], path = [[x, y]]; for (var i = 0; i < prog.length; i++) { var d = DIR[prog[i]], a = x + d[0], b = y + d[1]; if (a < 0 || b < 0 || a >= N || b >= N || o.b.some(function (c) { return c[0] === a && c[1] === b; })) return { path: path, at: i, hit: [a, b], ok: false }; x = a; y = b; path.push([x, y]); if (x === o.g[0] && y === o.g[1]) return { path: path, at: i, ok: true }; } return { path: path, at: prog.length, ok: false }; }

  // ---- もよう：見本（3×3）を となりに作る。mode copy 同じ／mirror 鏡／turn 半回転。{ s 見本の9ます, t 作る形, mode } ----
  function tiles(lv) { var q = { k: ['copy', 3], a: ['copy', 5], b: ['mirror', 4], c: ['mirror', 5], d: ['turn', 5] }[lv]; for (;;) { var s = [0, 0, 0, 0, 0, 0, 0, 0, 0], i; mix([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, q[1]).forEach(function (k) { s[k] = 1; }); var f = { copy: function (x, y) { return [x, y]; }, mirror: function (x, y) { return [2 - x, y]; }, turn: function (x, y) { return [2 - x, 2 - y]; } }, t = s.map(function (_, k) { var p = f[q[0]](k % 3, Math.floor(k / 3)); return s[p[0] + p[1] * 3]; }), mi = s.map(function (_, k) { return s[2 - k % 3 + Math.floor(k / 3) * 3]; }); if (q[0] !== 'copy' && t + '' === s + '' || q[0] === 'turn' && t + '' === mi + '') continue; return { s: s, t: t, mode: q[0], n: q[1] }; } }

  var LV = ['k', 'a', 'b', 'c', 'd'];
  function make(lv, id) { return id === 'hashi1' ? span(lv, 0) : id === 'hashi2' ? span(lv, 1) : id === 'ishi' ? stones(lv) : id === 'kame' ? route(lv) : tiles(lv); }
  root.ShimaCore = { SPAN: SPAN, LV: LV, span: span, lay: lay, subsets: subsets, stones: stones, route: route, walk: walk, short: short, tiles: tiles, make: make, N: N, DIR: DIR };
})(typeof window !== 'undefined' ? window : globalThis);
