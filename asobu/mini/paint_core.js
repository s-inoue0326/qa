// 色ぬりの決まり（板・カード・相手の考え方）。画面を知らない
//   板 c[i]＝0 まだ、1 自分、2 相手、-1 ぬれないマス（面ごとの 池・角・岩）。カード＝{ a: たて, b: よこ }。空いているマスだけに置ける。スペシャル（3×3）は どこにでも置けて、相手の色もぬりかえる
(function (root) {
  'use strict';
  var LEVELS = {                                                   // n 板の1辺、pool 辺の長さ、max いちばん広いカード、cpu 相手がいちばん広い置き方を選ぶ割合
    k: { n: 7, pool: [2, 3, 4], max: 9, cpu: 0.5, need: 2 },
    a: { n: 8, pool: [2, 3, 4, 5], max: 10, cpu: 0.7, two: true },
    b: { n: 9, pool: [2, 3, 4, 5], max: 12, cpu: 0.8 },
    c: { n: 11, pool: [2, 3, 4, 5, 6, 7, 8], max: 24, cpu: 0.9 },
    d: { n: 12, pool: [3, 4, 5, 6, 7, 8, 9], max: 36, cpu: 0.8, hole: true }
  }, NEED = 3, TURNS = 4;
  // 2人から：同じ広場に、1人ずつ自分の学年のカード。いちばん広いカードは どの学年も12マス（同じ腕なら勝つ割合がそろう）。学年が低いほど スペシャルが早くたまる
  var TEAM = {
    k: { pool: [2, 3, 4], min: 6, max: 12, need: 2 }, a: { pool: [2, 4, 5, 6], min: 8, max: 12, two: true, need: 2 }, b: { pool: [2, 3, 4, 5], min: 8, max: 12, need: 2 },
    c: { pool: [2, 3, 4, 5, 6, 7], min: 8, max: 12, need: 3 }, d: { pool: [2, 3, 4, 5, 6, 7], min: 8, max: 12, need: 3, hole: true }
  }, SIZE = [0, 0, 10, 11, 12], TT = [0, 4, 4, 3, 3];
  // 面：板の形。true＝ぬれないマス。0 みなと＝四角、1 さくら＝まん中に 池、2 クッキー＝角が丸い、3 いんせき＝岩がちらばる
  var MEN = [null,
    function (x, z, n) { var a = (n - 1) / 2, r = n > 11 ? 1.6 : n % 2 ? (n > 8 ? 1.1 : 0.1) : 0.6; return Math.abs(x - a) < r && Math.abs(z - a) < (n === 7 ? 1.1 : r); },
    function (x, z, n) { var c = n > 9 ? 3 : 2, p = Math.min(x, n - 1 - x), q = Math.min(z, n - 1 - z); return p + q < c; },
    function (x, z, n) { return (n < 8 ? [[1, 4], [5, 2]] : n < 9 ? [[2, 5], [5, 2], [7, 7]] : n < 10 ? [[2, 2], [6, 1], [4, 6], [8, 7]] : n < 12 ? [[2, 2], [7, 1], [1, 7], [5, 5], [8, 8]] : [[2, 2], [8, 1], [5, 5], [1, 8], [9, 7], [6, 10]]).some(function (r) { return r[0] === x && r[1] === z; }); }];
  // lvs＝2人からの時の、1人ずつの学年（['b','k',…]）。1人の時は無し（2番は ライバル）
  function make(lv, rnd, lvs, mi) {
    rnd = rnd || Math.random; var np = lvs ? lvs.length : 2, L = LEVELS[lv], n = lvs ? SIZE[np] : L.n, G = { L: L, n: n, np: np, turns: lvs ? TT[np] : TURNS, c: Array(n * n).fill(0), power: Array(np).fill(0), turn: 0 }; if (MEN[mi]) G.c = G.c.map(function (v, i) { return MEN[mi](i % n, Math.floor(i / n), n) ? -1 : 0; }); G.all = G.c.filter(function (v) { return !v; }).length;
    G.lev = function (who) { return lvs ? TEAM[lvs[who]] : L; }; G.need = function (who) { return G.lev(who).need || NEED; };
    G.fits = function (x, z, w, h, any) { if (x < 0 || z < 0 || x + w > n || z + h > n) return false; if (any) return true; for (var j = z; j < z + h; j++) for (var i = x; i < x + w; i++) if (G.c[j * n + i]) return false; return true; };
    G.spots = function (w, h, any) { var l = []; for (var z = 0; z + h <= n; z++) for (var x = 0; x + w <= n; x++) if (G.fits(x, z, w, h, any)) l.push([x, z]); return l; };
    G.can = function (k) { return G.spots(k.b, k.a).length > 0 || G.spots(k.a, k.b).length > 0; };
    // カード3枚：広さのちがう物を、置ける物だけから。大きい物が置けなくなったら 小さい長方形も出す
    G.cards = function (who) {
      var L = G.lev(who || 0), all = [], small = []; function add(l, a, b) { var k = { a: a, b: b }; if (G.can(k)) l.push(k); }
      L.pool.forEach(function (a) { L.pool.forEach(function (b) { if (a <= b && a * b <= L.max && a * b >= (L.min || 0) && (!L.two || a === 2)) add(all, a, b); }); }); if (all.length < 3) for (var b = 1; b <= 5; b++) for (var a = 1; a <= 2; a++) if (a <= b && a * b > 1 && !all.some(function (k) { return k.a === a && k.b === b; })) add(small, a, b); if (!all.length && !small.length) add(small, 1, 1);
      var l = [], seen = {}; shuffle(all).concat(shuffle(small)).forEach(function (k) { if (l.length < 3 && !seen[k.a * k.b]) { seen[k.a * k.b] = 1; l.push(k); } }); return l.map(function (k) { return rnd() < 0.5 ? k : { a: k.b, b: k.a }; });     // 広さの順には並べない（どれが広いかは自分で考える）
    };
    function shuffle(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
    G.put = function (who, x, z, w, h, any) { if (!G.fits(x, z, w, h, any)) return null; var l = []; for (var j = z; j < z + h; j++) for (var i = x; i < x + w; i++) { var q = j * n + i; if (G.c[q] < 0) continue; if (G.c[q] !== who + 1) l.push(q); G.c[q] = who + 1; } return l; };
    G.count = function () { return Array.from({ length: np }, function (_, i) { return i + 1; }).map(function (w) { return G.c.filter(function (v) { return v === w; }).length; }); };
    G.empty = function () { return G.c.filter(function (v) { return !v; }).length; };
    G.right = function (who) { G.power[who] = Math.min(G.need(who), G.power[who] + 1); return G.power[who] >= G.need(who); };
    // 3×3 で いちばん得な場所（相手・まだのマスが多い所）
    G.best = function (who) { var b = null, v = -1; G.spots(3, 3, true).forEach(function (s) { var t = 0; for (var j = 0; j < 3; j++) for (var i = 0; i < 3; i++) { var c = G.c[(s[1] + j) * n + s[0] + i]; t += c < 0 ? 0 : c && c !== who + 1 ? 2 : c ? 0 : 1; } if (t > v) { v = t; b = s; } }); return b; };
    // 相手：カードを選び、置く
    G.cpu = function (cards) { cards = cards.slice().sort(function (p, q) { return p.a * p.b - q.a * q.b; }); var k = rnd() < L.cpu ? cards[cards.length - 1] : cards[Math.floor(rnd() * cards.length)], w = k.b, h = k.a, s = G.spots(w, h); if (!s.length || G.spots(h, w).length && rnd() < 0.5) { s = G.spots(h, w); var t = w; w = h; h = t; } var p = s[Math.floor(rnd() * s.length)]; return { a: h, b: w, x: p[0], z: p[1] }; };
    return G;
  }
  root.PaintCore = { LEVELS: LEVELS, TEAM: TEAM, NEED: NEED, TURNS: TURNS, MEN: MEN, make: make };
})(typeof window === 'undefined' ? globalThis : window);
