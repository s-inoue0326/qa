// なぞって ころころの決まりと動き（たて・よこだけの まるい玉）。画面を知らない。数字は B と LEVELS だけで変える
(function (root) {
  'use strict';
  var B = { w: 8.6, h: 9.2, g: 34, sub: 1 / 120, turns: 10, n: 26, touch: 0.42, star: 4, blast: 2.7 };
  //  to つくる数（注文。毎回このどれか）、mul かけ算か、n 出てくる数（同じ数を多く書くと よく出る）、big いちばん大きい玉の数、medal 銀と金の点
  var LEVELS = {
    a: { to: [10], n: [1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 6, 6, 7, 7, 8, 9], big: 9, medal: [400, 900] },
    b: { to: [100], n: [10, 15, 20, 20, 25, 25, 30, 30, 35, 40, 40, 45, 50, 50, 55, 60, 65, 70, 75, 80], big: 80, medal: [400, 800] },
    c: { to: [12, 16, 18, 24], mul: true, n: [2, 2, 2, 3, 3, 3, 4, 4, 6, 6, 8, 9], big: 9, medal: [280, 450] },
    d: { to: [24, 36, 48, 72], mul: true, n: [2, 2, 3, 3, 4, 4, 6, 6, 8, 8, 9, 9], big: 9, medal: [350, 700] }
  };
  function make(lv, rnd) {
    rnd = rnd || Math.random; var L = LEVELS[lv], id = 0, acc = 0, wait = 0;
    var G = { L: L, B: B, lv: lv, balls: [], ev: [], t: 0, to: 0, turn: 0, score: [0, 0], quiet: 0, last: 0 };
    G.rad = function (n) { return n ? 0.6 + 0.26 * Math.sqrt(n / L.big) : 0.8; };                     // 大きい数ほど 少し大きい。0＝星の玉
    G.sum = function (l) { return l.reduce(function (v, b) { return L.mul ? v * b.n : v + b.n; }, L.mul ? 1 : 0); };
    function pick(l) { return l[Math.floor(rnd() * l.length)]; }
    G.add = function (n, x, y) { var r = G.rad(n), b = { id: ++id, n: n, r: r, x: Math.max(r, Math.min(B.w - r, x == null ? r + rnd() * (B.w - 2 * r) : x)), y: y == null ? B.h + 1.2 : y, vx: (rnd() - 0.5) * 2, vy: -4, a: rnd() * 6, t: 0 }; G.balls.push(b); wait = 0.07; G.quiet = 0; return b; };
    G.near = function (a, b) { return a !== b && Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r + B.touch; };
    // なぞって つながるか：続きの玉が となりにあり、まだ通っていない
    G.can = function (path, b) { return b.n > 0 && path.indexOf(b) < 0 && (!path.length || G.near(path[path.length - 1], b)); };
    // その数をつくれる道を さがす（max こまで）
    G.find = function (to, max, best) {
      var got = null; function go(p, v) { if (v === to && p.length > 1) { if (!got || p.length > got.length) got = p.slice(); return !best; } if (p.length >= max || v >= to || L.mul && to % v) return false; return G.balls.some(function (b) { return G.can(p, b) && go(p.concat(b), L.mul ? v * b.n : v + b.n); }); }
      G.balls.some(function (b) { return b.n > 0 && go([b], b.n); }); return got;
    };
    // 注文を決める。つくれる数だけ。どれも つくれなければ、となりの玉の数を1つ替える（替えた玉を返す）
    G.order = function () {
      var ok = L.to.filter(function (v) { return G.find(v, 4); }), other = ok.filter(function (v) { return v !== G.to; }); if (ok.length) { G.to = pick(other.length ? other : ok); return null; }
      G.to = pick(L.to); var l = G.balls.filter(function (b) { return b.n; }), i, j, m; for (i = 0; i < l.length; i++) for (j = 0; j < l.length; j++) if (G.near(l[i], l[j])) { m = L.mul ? G.to / l[i].n : G.to - l[i].n; if (L.n.indexOf(m) >= 0) { l[j].n = m; return l[j]; } } return null;
    };
    // なぞり終わり：合えば消える。first＝この番で1回目か（まちがえた後は点が半分）
    G.pts = function (n) { return n * (n - 1) * 10; };
    G.trace = function (path, who, first) {
      var v = G.sum(path); if (path.length < 2 || v !== G.to) return { ok: false, v: v }; var pt = G.pts(path.length) / (first ? 1 : 2), e = path[path.length - 1], star = path.length >= B.star; G.score[who] += pt; remove(path); if (star) G.add(0, e.x, e.y).t = 1; G.turn++; return { ok: true, v: v, pt: pt, star: star };
    };
    G.boom = function (s, who) { var l = G.balls.filter(function (b) { return b !== s && b.n && Math.hypot(b.x - s.x, b.y - s.y) < B.blast + b.r; }), pt = l.length * 10; G.score[who] += pt; remove(l.concat(s)); return { l: l, pt: pt }; };
    function remove(l) { var x = 0, y = 0; l.forEach(function (b) { b.dead = true; x += b.x / l.length; y += b.y / l.length; }); G.balls = G.balls.filter(function (b) { return !b.dead; }); G.quiet = 0; G.balls.forEach(function (o) { var dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) || 1; if (d < 3) { o.vx += dx / d * 3; o.vy += dy / d * 3; } }); }
    function sub(h) {
      var l = G.balls, i, j, k, b, o; G.t += h; for (i = 0; i < l.length; i++) { b = l[i]; b.t += h; b.vy -= B.g * h; b.px = b.x; b.py = b.y; b.x += b.vx * h; b.y += b.vy * h; b.on = false; }
      for (k = 0; k < 5; k++) {
        for (i = 0; i < l.length; i++) for (j = i + 1; j < l.length; j++) { b = l[i]; o = l[j]; var dx = o.x - b.x, dy = o.y - b.y, s = b.r + o.r, d2 = dx * dx + dy * dy; if (d2 >= s * s) continue; var d = Math.sqrt(d2) || 0.001, m = b.r * b.r, q = o.r * o.r, p = (s - d) / d * 0.9, u = q / (m + q); b.x -= dx * p * u; b.y -= dy * p * u; o.x += dx * p * (1 - u); o.y += dy * p * (1 - u); b.on = o.on = true; }
        for (i = 0; i < l.length; i++) { b = l[i]; if (b.x < b.r) b.x = b.r; if (b.x > B.w - b.r) b.x = B.w - b.r; if (b.y < b.r) { b.y = b.r; b.on = true; } }
      }
      for (i = 0; i < l.length; i++) { b = l[i]; var vx = (b.x - b.px) / h, vy = (b.y - b.py) / h, v = Math.abs(b.vy - vy); if (b.on && v > 7 && b.t > 0.1) G.ev.push({ k: 'hit', b: b, v: v }); var f = b.on ? 1 - 2.2 * h : 1; b.vx = Math.max(-16, Math.min(16, vx * f)); b.vy = Math.max(-22, Math.min(9, vy * f)); if (b.on && Math.abs(b.vx) + Math.abs(b.vy) < 0.12) { b.x = b.px; b.y = b.py; b.vx = b.vy = 0; } b.a -= (b.x - b.px) / b.r; }
      if (l.length < B.n && (wait -= h) <= 0) G.add(pick(L.n));
      G.quiet = l.length >= B.n && l.every(function (b) { return b.t > 0.5 && Math.abs(b.vx) + Math.abs(b.vy) < 0.8; }) ? G.quiet + h : 0;
    }
    // 静かになったら計算を休む（古い iPad のため）
    G.step = function (dt) { if (G.quiet > 1.2) return; acc += Math.min(dt, 0.06); while (acc >= B.sub) { acc -= B.sub; sub(B.sub); } };
    G.calm = function () { return G.quiet > 0.15; };
    return G;
  }
  root.KoroCore = { B: B, LEVELS: LEVELS, make: make };
})(typeof window === 'undefined' ? globalThis : window);
