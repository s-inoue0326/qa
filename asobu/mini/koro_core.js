// なぞって ころころの決まりと動き（たて・よこだけの まるい玉）。画面を知らない。数字は B と LEVELS だけで変える
(function (root) {
  'use strict';
  var B = { w: 8.6, h: 9.2, g: 34, sub: 1 / 120, turns: 10, n: 24, touch: 0.42, star: 4, blast: 2.7 };
  //  same＝計算なし（同じ数＝同じ色の玉を、to こ ちょうど つなぐ。はじめて・5・6さい）
  //  to つくる数（注文。毎回このどれか）、mul かけ算か、n 出てくる数（同じ数を多く書くと よく出る）、big いちばん大きい玉の数、medal 銀と金の点
  var LEVELS = {
    k: { same: true, to: [2, 3, 4], n: [1, 2, 3, 4], big: 9, medal: [300, 600] },
    a: { to: [10], n: [1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 6, 6, 7, 7, 8, 9], big: 9, medal: [400, 900] },
    b: { to: [100], n: [10, 15, 20, 20, 25, 25, 30, 30, 35, 40, 40, 45, 50, 50, 55, 60, 65, 70, 75, 80], big: 80, medal: [400, 800] },
    c: { to: [10, 12, 15, 16, 18, 20, 24], mul: true, n: [2, 2, 2, 3, 3, 3, 4, 4, 5, 5, 6, 6, 8, 9], big: 9, medal: [270, 340] },
    d: { to: [24, 28, 35, 36, 42, 45, 48, 54, 56, 63, 72], mul: true, n: [2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9], big: 9, medal: [320, 430] }
  };
  // 面：g 重力、peg 箱の中の うきわ [x, y, 半径]、n 玉の数（せまい箱は 少なく）、up はね上がる速さの上限、cut 下の すみを うめる ななめの かべ（すみからの 横・高さ）
  var MEN = [{}, { peg: [[2.5, 2.5, 0.62], [6.1, 2.5, 0.62]], n: 23 }, { cut: [3.1, 2.4], n: 22 }, { g: 9, up: 4 }];
  function make(lv, rnd, mi) {
    rnd = rnd || Math.random; var W = MEN[mi || 0], GV = W.g || B.g, BN = W.n || B.n, UP = W.up || 9, cl = W.cut && Math.hypot(W.cut[0], W.cut[1]), L = LEVELS[lv], id = 0, acc = 0, wait = 0;
    var G = { L: L, B: B, lv: lv, balls: [], ev: [], t: 0, to: 0, turn: 0, score: [0, 0], quiet: 0, last: 0 };
    G.rad = function (n) { return n ? 0.6 + 0.26 * Math.sqrt(n / L.big) : 0.8; };                     // 大きい数ほど 少し大きい。0＝星の玉
    G.sum = function (l) { return L.same ? l.length : l.reduce(function (v, b) { return L.mul ? v * b.n : v + b.n; }, L.mul ? 1 : 0); };
    function pick(l) { return l[Math.floor(rnd() * l.length)]; }
    G.add = function (n, x, y) { var r = G.rad(n); if (x == null) x = low(r); var b = { id: ++id, n: n, r: r, x: Math.max(r, Math.min(B.w - r, x)), y: y == null ? B.h + 1.2 : y, vx: (rnd() - 0.5) * 2, vy: -4, a: rnd() * 6, t: 0 }; G.balls.push(b); wait = 0.07; G.quiet = 0; return b; };
    // 落とす場所：でたらめな3か所のうち、いちばん低い所（山になって あふれないように）
    function low(r) { var best = 0, bh = 99; for (var i = 0; i < 3; i++) { var x = r + rnd() * (B.w - 2 * r), h = G.balls.reduce(function (m, b) { return Math.abs(b.x - x) < b.r + r * 0.6 ? Math.max(m, b.y + b.r) : m; }, 0); if (h < bh) { bh = h; best = x; } } return best; }
    G.near = function (a, b) { return a !== b && Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r + B.touch; };
    // なぞって つながるか：続きの玉が となりにあり、まだ通っていない
    G.can = function (path, b) { return b.n > 0 && path.indexOf(b) < 0 && (!L.same || !path.length || path[0].n === b.n) && (!path.length || G.near(path[path.length - 1], b)); };
    // その数をつくれる道を さがす（max こまで）
    G.find = function (to, max, best) {
      var got = null; function go(p, v) { if (v === to && p.length > 1) { if (!got || p.length > got.length) got = p.slice(); return !best; } if (p.length >= max || v >= to || L.mul && to % v) return false; return G.balls.some(function (b) { return G.can(p, b) && go(p.concat(b), L.same ? v + 1 : L.mul ? v * b.n : v + b.n); }); }
      G.balls.some(function (b) { return b.n > 0 && go([b], L.same ? 1 : b.n); }); return got;
    };
    // 注文を決める。3こまでで つくれる数だけ。どれも つくれなければ、となりの玉の数を1つ替える（替えた玉を返す）
    G.order = function () {
      var ok = L.to.filter(function (v) { return G.find(v, L.same ? 4 : 3); }), other = ok.filter(function (v) { return v !== G.to; }); if (ok.length) { G.to = pick(other.length ? other : ok); return null; }
      var l = G.balls.filter(function (b) { return b.n; }), i, j, k, m, tos = L.same ? [2] : L.to.slice().sort(function () { return rnd() - 0.5; });
      for (k = 0; k < tos.length; k++) for (i = 0; i < l.length; i++) for (j = 0; j < l.length; j++) if (G.near(l[i], l[j])) { G.to = tos[k]; m = L.same ? l[i].n : L.mul ? G.to / l[i].n : G.to - l[i].n; if (L.n.indexOf(m) >= 0) { l[j].n = m; return l[j]; } }
      return null;
    };
    // なぞり終わり：合えば消える。first＝この番で1回目か（まちがえた後は、でたらめに ためして かせげないように 長さに関係なく10点・星なし）
    G.pts = function (n) { return n * (n - 1) * 10; };
    G.trace = function (path, who, first) {
      var v = G.sum(path); if (path.length < 2 || v !== G.to) return { ok: false, v: v }; var pt = first ? G.pts(path.length) : 10, e = path[path.length - 1], star = first && path.length >= B.star; G.score[who] += pt; remove(path); if (star) { var s = G.add(0, e.x, e.y); s.t = 1; s.who = who; } G.turn++; return { ok: true, v: v, pt: pt, star: star };
    };
    // 星の玉：点は出した人に入る
    G.boom = function (s) { var who = s.who || 0; var l = G.balls.filter(function (b) { return b !== s && b.n && Math.hypot(b.x - s.x, b.y - s.y) < B.blast + b.r; }), pt = l.length * 10; G.score[who] += pt; remove(l.concat(s)); return { l: l, pt: pt }; };
    function remove(l) { var x = 0, y = 0; l.forEach(function (b) { b.dead = true; x += b.x / l.length; y += b.y / l.length; }); G.balls = G.balls.filter(function (b) { return !b.dead; }); G.quiet = 0; G.balls.forEach(function (o) { var dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) || 1; if (d < 3) { o.vx += dx / d * 3; o.vy += dy / d * 3; } }); }
    function sub(h) {
      var l = G.balls, i, j, k, b, o; G.t += h; for (i = 0; i < l.length; i++) { b = l[i]; b.t += h; b.vy -= GV * h; b.px = b.x; b.py = b.y; b.x += b.vx * h; b.y += b.vy * h; b.on = false; }
      for (k = 0; k < 5; k++) {
        for (i = 0; i < l.length; i++) for (j = i + 1; j < l.length; j++) { b = l[i]; o = l[j]; var dx = o.x - b.x, dy = o.y - b.y, s = b.r + o.r, d2 = dx * dx + dy * dy; if (d2 >= s * s) continue; var d = Math.sqrt(d2) || 0.001, m = b.r * b.r, q = o.r * o.r, p = (s - d) / d * 0.9, u = q / (m + q); b.x -= dx * p * u; b.y -= dy * p * u; o.x += dx * p * (1 - u); o.y += dy * p * (1 - u); b.on = o.on = true; }
        for (i = 0; i < l.length; i++) { b = l[i]; if (b.x < b.r) b.x = b.r; if (b.x > B.w - b.r) b.x = B.w - b.r; if (b.y < b.r) { b.y = b.r; b.on = true; } if (W.peg) pegs(b); if (cl) slope(b); }
      }
      for (i = 0; i < l.length; i++) { b = l[i]; var vx = (b.x - b.px) / h, vy = (b.y - b.py) / h, v = Math.abs(b.vy - vy); if (b.on && v > 7 && b.t > 0.1) G.ev.push({ k: 'hit', b: b, v: v }); var f = b.on ? 1 - 2.2 * h : 1; b.vx = Math.max(-16, Math.min(16, vx * f)); b.vy = Math.max(-22, Math.min(UP, vy * f)); if (b.on && Math.abs(b.vx) + Math.abs(b.vy) < 0.12) { b.x = b.px; b.y = b.py; b.vx = b.vy = 0; } b.a -= (b.x - b.px) / b.r; }
      if (l.length < BN && (wait -= h) <= 0) G.add(pick(L.n));
      G.quiet = l.length >= BN && l.every(function (b) { return b.t > 0.5 && Math.abs(b.vx) + Math.abs(b.vy) < 0.8; }) ? G.quiet + h : 0;
    }
    function pegs(b) { for (var i = 0; i < W.peg.length; i++) { var p = W.peg[i], x = b.x - p[0], y = b.y - p[1], s = b.r + p[2], d = Math.hypot(x, y) || 0.001; if (d < s) { b.x += x / d * (s - d); b.y += y / d * (s - d); b.on = true; } } }
    function slope(b) { [1, -1].forEach(function (k) { var x = k > 0 ? b.x : B.w - b.x, n = (x * W.cut[1] + b.y * W.cut[0] - W.cut[0] * W.cut[1]) / cl; if (n < b.r) { b.x += k * W.cut[1] / cl * (b.r - n); b.y += W.cut[0] / cl * (b.r - n); b.on = true; } }); }
    // 静かになったら計算を休む（古い iPad のため）
    G.step = function (dt) { if (G.quiet > 1.2) return; acc += Math.min(dt, 0.06); while (acc >= B.sub) { acc -= B.sub; sub(B.sub); } };
    G.calm = function () { return G.quiet > 0.15; };
    return G;
  }
  root.KoroCore = { B: B, LEVELS: LEVELS, MEN: MEN, make: make };
})(typeof window === 'undefined' ? globalThis : window);
