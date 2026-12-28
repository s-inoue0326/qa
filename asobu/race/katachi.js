// 走る前の問題のうち「形」の問題。つみ木を数える（cnt）・上から見た形（top）・回すと同じ形（turn）。画面と保存には触らない
//   RaceKatachi.make(段 1〜4, 乱数) → { q, a, c, kata: 段, fig: 図, cf: [選ぶ図], id, full, how }   図は JSON にできる形。RaceKatachi.svg(図) で絵になる
//   RaceKatachi.next({ lv, r, w }, 合ったか)：2問続けて外れたら1段下げ、5問続けて合ったら1段上げる（冒険の算数と同じ決まり）
(function (root) {
  'use strict';
  function int(r, a, b) { return a + Math.floor(r() * (b - a + 1)); }
  function mix(l, r) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; } return l; }
  function at(h, x, y) { return h[y] && h[y][x] || 0; }

  // ---- つみ木。h[y][x]＝その場所の高さ。右下と左下が手前 ----
  // どの列も てっぺんの半分近くは見え、空いた所に1こ置いてあれば それも見える形だけ（答えが1つに決まり、細い すき間を読ませない）
  // てっぺんの16点から 見る人の方（右下・左下・上へ同じだけ）へ進み、つみ木に当たらないかを見る
  function seen(h, x, y, z) { var n = 0; for (var i = 0; i < 16; i++) { var px = x + (i % 4 + 0.5) / 4, py = y + ((i >> 2) + 0.5) / 4, ok = 1; for (var t = 0.03; t < 3; t += 0.06) if (at(h, Math.floor(px + t), Math.floor(py + t)) > z + t) { ok = 0; break; } n += ok; } return n; }
  function clear(h) { for (var y = 0; y < 3; y++) for (var x = 0; x < 3; x++) if (seen(h, x, y, at(h, x, y) || 1) < 7) return false; return true; }
  function pile(r, n, max) {
    for (var t = 0; t < 4000; t++) {
      var h = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], k = 1, y, x, o; h[int(r, 0, 2)][int(r, 0, 2)] = 1;
      while (k < n) { o = []; for (y = 0; y < 3; y++) for (x = 0; x < 3; x++) { var z = h[y][x]; if (z >= max) continue; if (z) o.push([x, y]); else if (at(h, x - 1, y) || at(h, x + 1, y) || at(h, x, y - 1) || at(h, x, y + 1)) o.push([x, y], [x, y]); } if (!o.length) break; o = o[int(r, 0, o.length - 1)]; h[o[1]][o[0]]++; k++; }
      if (k === n && clear(h) && Math.max.apply(null, h.join().split(',')) > 1) return h;
    }
    return [[1, 1, 0], [2, 0, 0], [0, 0, 0]];
  }
  // 少しも見えないつみ木の数（どの面も、手前のつみ木にかくれている）
  function hidden(h) { var n = 0; for (var y = 0; y < 3; y++) for (var x = 0; x < 3; x++) for (var z = 0; z < h[y][x] - 1; z++) if (at(h, x + 1, y) > z && at(h, x, y + 1) > z) n++; return n; }
  function sum(h) { return h.join().split(',').reduce(function (a, b) { return a + +b; }, 0); }
  function count(lv, r) {
    var N = [[4, 5], [6, 7], [8, 10], [10, 13]][lv - 1], h, i; for (i = 0; i < 60; i++) { h = pile(r, int(r, N[0], N[1]), lv < 2 ? 2 : 3); if (lv < 3 || hidden(h)) break; }
    var n = sum(h), v = n - hidden(h), c = [n], w = [], z; [v, n + 1, n - 1, n + 2, n - 2].forEach(function (x) { if (c.length < 4 && x > 0 && c.indexOf(x) < 0) c.push(x); });
    for (z = 0; z < 3; z++) { v = 0; h.forEach(function (l) { l.forEach(function (x) { if (x > z) v++; }); }); if (v) w.push(v); }
    return { q: 'つみ木《き》は、全部《ぜんぶ》で何《なん》こ？', a: String(n), c: mix(c, r).map(String), fig: { t: 'iso', h: h }, id: 'cnt' + h, full: 'つみ木《き》は ' + n + 'こ', how: '下《した》のだんから ' + w.join('こ・') + 'こ' + (hidden(h) ? '。かくれた つみ木《き》も数《かぞ》える' : '') };
  }
  // ---- 上から見た形 ----
  // 置き場所をずらしただけの形は 同じとみなす（選ぶ物に入れない）
  function slide(b) { var l = [], x, y, mx = 9, my = 9; for (y = 0; y < 3; y++) for (x = 0; x < 3; x++) if (b[y][x]) { l.push([x, y]); mx = Math.min(mx, x); my = Math.min(my, y); } return l.map(function (c) { return (c[0] - mx) + ',' + (c[1] - my); }).join(' '); }
  function foot(h) { return h.map(function (l) { return l.map(function (x) { return x ? 1 : 0; }); }); }
  function top(lv, r) {
    var h = pile(r, [4, 6, 8, 10][lv - 1], lv < 2 ? 2 : 3), a = foot(h), l = [a], W = [''], i, b, x, y;
    for (i = 0; i < 400 && l.length < 4; i++) { b = i % 2 || lv < 3 ? a.map(function (p) { return p.slice(); }) : a[0].map(function (_, x) { return a.map(function (p) { return p[x]; }); }); if (i % 2 || lv < 3) { x = int(r, 0, 2); y = int(r, 0, 2); b[y][x] = 1 - b[y][x]; } if (sum(b) > 1 && !l.some(function (p) { return slide(p) === slide(b); })) { l.push(b); W.push(i % 2 || lv < 3 ? (sum(b) > sum(a) ? 'つみ木《き》が無《な》い所《ところ》まで、色《いろ》がついている' : 'つみ木《き》がある所《ところ》に、色《いろ》が足《た》りない') : '左右《さゆう》が逆《ぎゃく》になっている'); } }
    return figs({ q: '上《うえ》から見《み》ると、どれ？', fig: { t: 'iso', h: h }, id: 'top' + h }, l.map(function (p) { return { t: 'top', h: p }; }), r, W);
  }
  // ---- 回すと同じ形 ----
  var MARU = [['11', '10', '10'], ['110', '011'], ['11', '11', '10'], ['10', '11', '10', '10'], ['01', '01', '11', '10'], ['011', '110', '010'], ['111', '010', '010'], ['101', '111'], ['010', '111', '010'], ['111', '010'], ['1111'], ['11', '11']];
  function grid(s) { return s.map(function (l) { return l.split('').map(Number); }); }
  function rot(g) { return g[0].map(function (_, x) { return g.map(function (l) { return l[x]; }).reverse(); }); }
  function flip(g) { return g.map(function (l) { return l.slice().reverse(); }); }
  function same(a, b) { for (var i = 0; i < 4; i++) { if (JSON.stringify(a) === JSON.stringify(b)) return true; a = rot(a); } return false; }
  function spin(g, n) { while (n-- > 0) g = rot(g); return g; }
  function kazu(g) { return String(g).split('1').length - 1; }   // ますの数。ちがうと、数えるだけで外せる
  function turn(lv, r) {
    var k = lv < 3 ? int(r, 0, 3) : int(r, lv > 3 ? 2 : 0, 5), g = grid(MARU[k]), n = lv < 3 ? 1 : int(r, 1, 3), l = [spin(g, n)], o, i; if (lv > 2) l.push(spin(flip(g), int(r, 0, 3)));   // 3段目から、うら返しの形がまざる
    for (i = 0; i < 200 && l.length < 4; i++) { o = grid(MARU[int(r, 0, MARU.length - 1)]); if (kazu(o) === kazu(g) && l.concat([g, flip(g)]).every(function (p) { return !same(o, p); })) l.push(spin(o, int(r, 0, 3))); }
    return figs({ q: '回《まわ》すと同《おな》じになるのは、どれ？', fig: { t: 'maru', g: g }, id: 'turn' + k + n }, l.map(function (p) { return { t: 'maru', g: p }; }), r, l.map(function (p) { return same(p, flip(g)) ? 'うら返《がえ》しの形《かたち》は、回《まわ》しても重《かさ》ならない' : 'でっぱりの場所《ばしょ》がちがう'; }));
  }
  // 選ぶ物が図の問題。l の1つ目が答え。W＝それを選んだ時の「なぜちがうか」（hows、c と同じ並び）
  function figs(q, l, r, W) { var o = mix(l.map(function (_, i) { return i; }), r), N = ['あ', 'い', 'う', 'え']; q.c = N.slice(0, l.length); q.cf = o.map(function (i) { return l[i]; }); q.hows = o.map(function (i) { return i ? W[i] : ''; }); q.a = N[o.indexOf(0)]; q.full = '「' + q.a + '」'; return q; }

  function make(lv, r, kind) { lv = Math.max(1, Math.min(4, Math.round(lv) || 1)); r = r || Math.random; var q = { cnt: count, top: top, turn: turn }[kind || ['cnt', 'top', 'turn'][int(r, 0, 2)]](lv, r); q.kata = lv; return q; }
  function next(o, ok) { o.r = ok ? (o.r || 0) + 1 : 0; o.w = ok ? 0 : (o.w || 0) + 1; if (o.w >= 2) { o.lv = Math.max(1, o.lv - 1); o.w = 0; } if (o.r >= 5) { o.lv = Math.min(4, o.lv + 1); o.r = 0; } return o; }

  // ---- 絵 ----
  function poly(p, f) { return '<polygon points="' + p.map(function (a) { return a.join(); }).join(' ') + '" fill="' + f + '"/>'; }
  function wrap(s, x0, y0, x1, y1) { return '<svg viewBox="' + [x0 - 3, y0 - 3, x1 - x0 + 6, y1 - y0 + 6].join(' ') + '" stroke="#2b2340" stroke-width="2" stroke-linejoin="round" aria-hidden="true">' + s + '</svg>'; }
  function svg(f) {
    var s = '', X = [], Y = [], W = 20, H = 11.5, D = 23, x, y, z; function see(p) { p.forEach(function (a) { X.push(a[0]); Y.push(a[1]); }); return p; } function pt(x, y, z) { return [(x - y) * W, (x + y) * H - z * D]; }
    if (f.t === 'maru') { f.g.forEach(function (l, y) { l.forEach(function (v, x) { if (v) s += '<rect x="' + x * 24 + '" y="' + y * 24 + '" width="24" height="24" fill="#58b8e8"/>'; }); }); var n = f.g[0].length * 24, m = f.g.length * 24, e = 96; return wrap(s, (n - e) / 2, (m - e) / 2, (n + e) / 2, (m + e) / 2); }
    // 上から見た形は、つみ木の絵と同じ向き（角が手前）で置く
    if (f.t === 'top') { for (y = 0; y < 3; y++) for (x = 0; x < 3; x++) s += poly([[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]].map(function (a) { return [(a[0] - a[1]) * 18, (a[0] + a[1]) * 18]; }), f.h[y][x] ? '#ffb347' : '#fff'); return wrap(s, -54, 0, 54, 108); }
    // 3×3の床。つみ木が無い所と、置いてある場所が分かるように
    for (y = 0; y < 3; y++) for (x = 0; x < 3; x++) s += '<g stroke="#7f8ba3" stroke-width="1.4">' + poly(see([pt(x, y, 0), pt(x + 1, y, 0), pt(x + 1, y + 1, 0), pt(x, y + 1, 0)]), '#dce8f4') + '</g>';
    for (y = 0; y < 3; y++) for (x = 0; x < 3; x++) for (z = 0; z < f.h[y][x]; z++) {
      s += poly(see([pt(x, y, z + 1), pt(x + 1, y, z + 1), pt(x + 1, y + 1, z + 1), pt(x, y + 1, z + 1)]), '#ffd9a0') + poly(see([pt(x, y + 1, z + 1), pt(x + 1, y + 1, z + 1), pt(x + 1, y + 1, z), pt(x, y + 1, z)]), '#f09a3e') + poly(see([pt(x + 1, y, z + 1), pt(x + 1, y + 1, z + 1), pt(x + 1, y + 1, z), pt(x + 1, y, z)]), '#c96f1c');
    }
    return wrap(s, Math.min.apply(null, X), Math.min.apply(null, Y), Math.max.apply(null, X), Math.max.apply(null, Y));
  }
  root.RaceKatachi = { make: make, next: next, svg: svg, clear: clear, hidden: hidden, same: same, slide: slide, sum: sum };
})(typeof window === 'undefined' ? globalThis : window);
