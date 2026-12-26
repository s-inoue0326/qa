// レースの計算（走り・相手・アイテム・こたえの門・順位）。画面・音・保存には触らない。
// 使い方： var g = RaceCore.make({ course: 道の表, racers: ['boy', 'unicorn', …6つ], level: 0〜2, assist: true, quiz: 問題を出す関数, rand: 乱数 });
//          g.step(1/60, { steer: -1〜1（右が＋）, brake: 真偽, drift: 真偽, item: 真偽 });  → g.events に その間の出来事が入る（読んだら空にする）
// 位置は three.js と同じ向き（x・y が上・z）。道のまん中からの ずれ o は、進む向きの右が＋
(function (root) {
  'use strict';
  // 数字はここだけで変える（長さはおよそ m、時間は秒）
  var R = {
    laps: 3, top: 25, accel: 11, brake: 26, offroad: 0.62, offroadAssist: 0.78, turn: 1.75, gravity: 30, jump: 9.5,
    starTop: 0.28, starMax: 10,                    // 星1つで上がる最高の速さ、数える上限
    boost: 1.36, boostAccel: 46,                   // 加速中の最高の速さ（倍）
    drift: [0.75, 1.7], driftBoost: [0.75, 1.5],   // ドリフトを ためる時間と、はなしたときの加速の長さ
    pad: 1.1, gate: 3.2, rocket: 1.9, start: 1.0,  // 加速の長さ：床・正解の門・ロケット・スタート
    spin: 1.0, safe: 3.0, shield: 7,               // くるっと回る長さ・そのあと当たらない長さ・まもりの長さ
    boxBack: 3.5, starBack: 9, lanes: 4.15, lead: 190,   // 箱と星がもどる時間、門の間かく、問題を見せ始める手前の長さ
    level: [{ k: 1.125, item: 9, right: 0.35 }, { k: 1.15, item: 6.5, right: 0.5 }, { k: 1.19, item: 4.5, right: 0.65 }]   // 相手：速さ・アイテムを使うまでの秒・門で正解する割合
  };
  var TAU = Math.PI * 2;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function wrap(a) { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; }

  // 道の表に、向き・右・曲がりを足す
  function track(J) {
    var P = J.p, n = P.length, T = { n: n, P: P, step: J.len / n, len: J.len, W: J.w / 2, V: J.verge, h: [], cur: [], J: J }, i, d;
    for (i = 0; i < n; i++) { var a = P[(i + n - 1) % n], b = P[(i + 1) % n]; T.h.push(Math.atan2(b[0] - a[0], b[2] - a[2])); }
    var raw = T.h.map(function (h, k) { return wrap(T.h[(k + 3) % n] - T.h[(k + n - 3) % n]) / (6 * T.step); });
    for (i = 0; i < n; i++) { d = 0; for (var k = -4; k <= 4; k++) d += raw[(i + k + n) % n]; T.cur.push(d / 9); }
    // 道の上の位置 s（スタートからの長さ）→ 点と向き
    T.at = function (s) { var u = ((s % J.len) + J.len) % J.len / T.step, i = Math.floor(u) % n, j = (i + 1) % n, f = u - Math.floor(u), a = P[i], b = P[j]; return { i: i, x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, z: a[2] + (b[2] - a[2]) * f, h: T.h[i] + wrap(T.h[j] - T.h[i]) * f, cur: T.cur[i] }; };
    T.pos = function (s, o) { var q = T.at(s); q.x += -Math.cos(q.h) * o; q.z += Math.sin(q.h) * o; return q; };
    // 近くの点から、道の上の位置と ずれを求める
    T.find = function (x, z, i) {
      var best = i, bd = 1e18, k, j, dx, dz, q; for (k = -10; k <= 14; k++) { j = (i + k + n) % n; dx = x - P[j][0]; dz = z - P[j][2]; q = dx * dx + dz * dz; if (q < bd) { bd = q; best = j; } }
      var h = T.h[best]; dx = x - P[best][0]; dz = z - P[best][2]; var f = dx * Math.sin(h) + dz * Math.cos(h), o = -dx * Math.cos(h) + dz * Math.sin(h);
      return { i: best, s: best * T.step + f, o: o };
    };
    return T;
  }
  var ITEMS = ['rocket', 'boulder', 'toy', 'shield'];

  function make(opt) {
    var J = opt.course, T = track(J), rnd = opt.rand || Math.random, L = R.level[opt.level == null ? 1 : opt.level], n = opt.racers.length;
    var g = { T: T, karts: [], things: [], boxes: [], stars: [], gates: [], events: [], time: 0, laps: opt.laps || R.laps, state: 'wait', log: [], assist: opt.assist !== false, over: false, me: null };
    function say(t, d) { d = d || {}; d.t = t; g.events.push(d); }
    opt.racers.forEach(function (id, k) {
      var me = k === 0, slot = me ? n - 1 : k - 1, row = Math.floor(slot / 2), s = -5 - row * 5.6 - (slot % 2) * 2.8, o = slot % 2 ? 3 : -3, q = T.pos(s, o);   // 自分は いちばん後ろから
      g.karts.push({ k: k, id: id, me: me, x: q.x, y: q.y, z: q.z, h: q.h, i: q.i, s: s, o: o, v: 0, vy: 0, air: false, boost: 0, spin: 0, safe: 0, shield: 0, drift: 0, charge: 0, lv: 0, slide: 0, item: null, roll: 0, stars: 0, rank: slot + 1, done: 0, lane: o, laneT: 0, use: 0, skill: L.k - 0.022 * (k - 1), lean: 0, off: false, lastGate: '' });
    });
    var me = g.me = g.karts[0];
    J.boxes.forEach(function (i) { [-4.5, -1.5, 1.5, 4.5].forEach(function (o) { g.boxes.push({ s: i * T.step, o: o, off: 0 }); }); });
    J.stars.forEach(function (c) { for (var k = 0; k < 4; k++) g.stars.push({ s: c[0] * T.step + k * 3.4, o: c[1], off: 0 }); });
    J.gates.forEach(function (i, k) { g.gates.push({ k: k, s: i * T.step, q: null, lap: -1 }); });
    var pads = J.pads.map(function (p) { return { s: p[0] * T.step, o: p[1] }; }), ramps = J.ramps.map(function (p) { return { s: p[0] * T.step, o: p[1] }; }), again = [];

    function gap(a, b) { var d = (a - b) % T.len; return d > T.len / 2 ? d - T.len : d < -T.len / 2 ? d + T.len : d; }
    function passed(k, s0, s) { return gap(k.s, s) >= 0 && gap(k.s, s) < 6 && gap(s0, s) < 0; }
    function boost(k, t, why) { k.boost = Math.max(k.boost, t); if (k.me && why) say('boost', { why: why }); }
    function hit(k, why, by) {
      if (k.safe > 0 || k.spin > 0 || k.done) return false; if (k.shield > 0) { k.shield = 0; k.safe = 1; say('block', { k: k.k }); return false; }
      k.spin = R.spin; k.safe = R.safe; k.drift = 0; k.charge = 0; k.boost = 0; k.v *= 0.45; say('hit', { k: k.k, why: why, by: by }); return true;
    }
    function give(k) {                                                         // 後ろの人ほど 追いつきやすい物
      var r = rnd(), back = (k.rank - 1) / Math.max(1, n - 1); if (k.rank === 1) return r < 0.5 ? 'toy' : r < 0.85 ? 'shield' : 'boulder';
      return r < 0.25 + back * 0.35 ? 'rocket' : r < 0.70 + back * 0.12 ? 'boulder' : r < 0.86 ? 'shield' : 'toy';
    }
    function use(k) {
      var it = k.item; if (!it || k.roll > 0 || k.spin > 0) return; k.item = null; say('use', { k: k.k, item: it });
      if (it === 'rocket') boost(k, R.rocket);
      else if (it === 'shield') k.shield = R.shield;
      else if (it === 'toy') g.things.push({ t: 'toy', s: k.s - 3.4, o: clamp(k.o, -T.W + 0.8, T.W - 0.8), by: k.k, age: 0, life: 40 });
      else g.things.push({ t: 'boulder', s: k.s + 3.2, o: k.o, v: Math.max(40, k.v + 14), by: k.k, age: 0, life: 5 });
    }
    // ---- 問題 ----
    function ask(G) {
      var q = null, re = false; if (again.length && G.k === g.gates.length - 1) { q = again.shift(); re = true; }   // まちがえた問題は、あとの門で もう一度
      q = q || opt.quiz(); if (!q) return; var c = q.c.slice(); G.q = { q: q, c: c, again: re }; G.lap = lapOf(G); say('ask', { gate: G.k, q: q, c: c, again: re });
    }
    function lapOf(G) { return Math.floor((me.s + R.lead - G.s) / T.len); }
    function gates(k, s0) {
      g.gates.forEach(function (G) {
        if (!passed(k, s0, G.s)) return; if (!k.me) { if (rnd() < L.right) boost(k, 1.1); return; }
        if (!G.q) return; var lane = clamp(Math.round(k.o / R.lanes) + 1, 0, G.q.c.length - 1), ok = G.q.c[lane] === G.q.q.a, Q = G.q; G.q = null; G.shut = { lane: lane, ok: ok, at: g.time };
        g.log.push({ q: Q.q, ok: ok, pick: Q.c[lane], again: Q.again }); if (ok) boost(k, R.gate); else if (!Q.again) again.push(Q.q);
        say('answer', { gate: G.k, q: Q.q, ok: ok, pick: Q.c[lane], lane: lane, again: Q.again });
      });
      if (k.me && !k.done) g.gates.forEach(function (G) { var d = G.s - ((k.s % T.len) + T.len) % T.len; if (d < 0) d += T.len; if (!G.q && d < R.lead && d > 60 && k.s + d < g.laps * T.len) ask(G); });
    }
    function world(k, s0, dt) {
      g.boxes.forEach(function (b) { if (!b.off && Math.abs(gap(k.s, b.s)) < 1.5 && Math.abs(k.o - b.o) < 1.5 && k.y - T.at(k.s).y < 2) { b.off = R.boxBack; if (!k.item) { k.item = give(k); k.roll = 0.9; k.use = L.item * (0.6 + rnd() * 0.8); } say('box', { k: k.k, s: b.s, o: b.o }); } });
      g.stars.forEach(function (b) { if (!b.off && Math.abs(gap(k.s, b.s)) < 1.4 && Math.abs(k.o - b.o) < 1.7) { b.off = R.starBack; if (k.stars < R.starMax) k.stars++; if (k.me) say('star', { n: k.stars, s: b.s, o: b.o }); } });
      if (!k.air) pads.forEach(function (p) { if (Math.abs(gap(k.s, p.s)) < 2.6 && Math.abs(k.o - p.o) < 2.5 && k.boost < R.pad - 0.3) boost(k, R.pad, 'pad'); });
      if (!k.air) ramps.forEach(function (p) { if (passed(k, s0, p.s + 2.2) && Math.abs(k.o - p.o) < 3.7) { k.air = true; k.vy = R.jump; k.y += 1.2; if (k.me) say('jump'); } });
      gates(k, s0);
      if (k.item && k.roll > 0) { k.roll -= dt; if (k.roll <= 0 && k.me) say('item', { item: k.item }); }
    }
    function height(k, dt) {
      var y = T.at(k.s).y; if (k.air) { k.vy -= R.gravity * dt; k.y += k.vy * dt; if (k.y <= y) { k.y = y; k.air = false; k.vy = 0; if (k.me) { say('land'); } boost(k, 0.5); } } else k.y = y;
    }
    function timers(k, dt) { ['boost', 'spin', 'safe', 'shield'].forEach(function (t) { if (k[t] > 0) k[t] = Math.max(0, k[t] - dt); }); }

    // ---- 自分の車 ----
    function drive(k, dt, inp) {
      var st = clamp(inp.steer || 0, -1, 1), q = T.at(k.s), s0 = k.s, top = R.top + Math.min(k.stars, R.starMax) * R.starTop, off = Math.abs(k.o) > T.W + 0.9 && !k.air;
      if (k.spin > 0) { st = 0; inp = {}; } k.off = off;
      if (off && k.boost <= 0) top *= g.assist ? R.offroadAssist : R.offroad; if (k.boost > 0) top *= R.boost; if (k.drift) top *= 0.96;
      var ac = k.boost > 0 ? R.boostAccel : R.accel * clamp(1.5 - k.v / top, 0.25, 1.5);
      if (k.spin > 0) k.v = Math.max(5, k.v - 16 * dt); else if (inp.brake) k.v = Math.max(5, k.v - R.brake * dt); else if (k.v < top) k.v = Math.min(top, k.v + ac * dt); else k.v = Math.max(top, k.v - 13 * dt);
      // ドリフト：曲がりながら押し始め、はなすと ためた分だけ加速
      if (inp.drift && !k.drift && !k.hold && Math.abs(st) > 0.25 && k.v > 13 && !k.air) { k.drift = st > 0 ? 1 : -1; k.charge = 0; k.lv = 0; say('drift'); }
      k.hold = !!inp.drift;
      if (k.drift) {
        if (!inp.drift || k.spin > 0 || k.v < 10) { if (k.lv && k.spin <= 0) { boost(k, R.driftBoost[k.lv - 1], 'drift' + k.lv); } k.drift = 0; k.charge = 0; k.lv = 0; }
        else { k.charge += dt * (0.8 + 0.4 * st * k.drift); var lv = k.charge > R.drift[1] ? 2 : k.charge > R.drift[0] ? 1 : 0; if (lv > k.lv) { k.lv = lv; say('charge', { lv: lv }); } }
      }
      var yaw = k.drift ? k.drift * 0.95 + st * 0.75 : st, w = -yaw * R.turn * clamp(k.v / 14, 0, 1) * (k.air ? 0.4 : 1), al = wrap(q.h - k.h);
      if (g.assist) { w += q.cur * k.v * (k.drift ? 0.55 : 0.92); if (!k.drift) w += clamp(al, -0.8, 0.8) * (3.2 * (1 - 0.55 * Math.abs(st))); if (Math.abs(st) < 0.15 && Math.abs(k.o) > T.W - 1.6 && !k.drift) w += (k.o > 0 ? 1 : -1) * 0.5; if (k.drift && Math.abs(k.o) > T.W - 2 && k.o * k.drift > 0) w += k.drift * 0.9; }
      else if (Math.abs(al) > 1.5) w += al * 2;                                   // ぎゃくむきには しない
      k.h = wrap(k.h + w * dt); if (g.assist) k.h = q.h - clamp(wrap(q.h - k.h), -0.75, 0.75);
      k.slide += ((k.drift ? k.drift * 0.42 : 0) - k.slide) * Math.min(1, dt * 7); k.lean += (st - k.lean) * Math.min(1, dt * 9);
      k.x += Math.sin(k.h) * k.v * dt; k.z += Math.cos(k.h) * k.v * dt;
      var f = T.find(k.x, k.z, k.i), lap = Math.floor(k.s / T.len), s = f.s + lap * T.len; if (s - k.s > T.len / 2) s -= T.len; else if (s - k.s < -T.len / 2) s += T.len; k.s = s; k.i = f.i; k.o = f.o;
      var lim = T.W + T.V - 2.2, ci = T.cur[k.i]; if (ci * k.o < 0) lim = Math.max(T.W, Math.min(lim, 0.6 / Math.abs(ci)));   // 急な曲がりの内がわは せまくする
      if (Math.abs(k.o) > lim) { k.s = Math.max(k.s, s0 + k.v * Math.max(0, Math.cos(wrap(k.h - q.h))) * dt * 0.8); var c = T.pos(k.s, k.o > 0 ? lim : -lim); k.x = c.x; k.z = c.z; k.i = c.i; k.o = k.o > 0 ? lim : -lim; k.h += wrap(c.h - k.h) * Math.min(1, dt * 6); if (k.v > 15) { k.v -= 40 * dt; } if (!k.bump) { say('wall'); k.bump = 0.6; } }
      if (k.bump) k.bump = Math.max(0, k.bump - dt);
      if (inp.item) use(k); height(k, dt); world(k, s0, dt);
    }
    // ---- 相手（と、ゴールのあとの自分）：道にそって走る ----
    function rail(k, dt) {
      var s0 = k.s, q = T.at(k.s + 6), d = me.s - k.s, ease = clamp(d / 260, -0.04, 0.09), top = R.top * (k.done ? 0.62 : (k.skill + ease)) * (1 - Math.min(0.05, Math.abs(q.cur) * 1.2));
      if (k.boost > 0) top *= 1.28; if (k.spin > 0) k.v = Math.max(5, k.v - 16 * dt); else k.v += clamp(top - k.v, -14 * dt, (k.boost > 0 ? 40 : 10.5) * dt);
      k.laneT -= dt; if (k.laneT <= 0) { k.laneT = 1.2 + rnd() * 2.2; k.lane = clamp((rnd() * 2 - 1) * (T.W - 1.8) + clamp(q.cur, -0.05, 0.05) * -60, -T.W + 1.6, T.W - 1.6); }
      g.things.forEach(function (t) { if (t.t === 'toy') { var a = gap(t.s, k.s); if (a > 0 && a < 16 && Math.abs(t.o - k.o) < 1.6 && !(t.dodge && t.dodge[k.k] === false)) { t.dodge = t.dodge || {}; if (t.dodge[k.k] == null) t.dodge[k.k] = rnd() < 0.6; if (t.dodge[k.k]) k.lane = t.o > 0 ? t.o - 2.8 : t.o + 2.8; } } });
      var mv = clamp((k.lane - k.o) * 1.3, -4.6, 4.6); k.o += mv * dt; k.s += k.v * dt; var p = T.pos(k.s, k.o); k.x = p.x; k.z = p.z; k.i = p.i; k.h = p.h - Math.atan2(mv, Math.max(8, k.v)); k.lean += (clamp(-q.cur * 22 + mv * 0.12, -1, 1) - k.lean) * Math.min(1, dt * 6);
      k.slide += (0 - k.slide) * Math.min(1, dt * 7); height(k, dt); world(k, s0, dt);
      if (k.item && k.roll <= 0 && !k.done && !k.me) { k.use -= dt; if (k.use <= 0) { var it = k.item, ahead = k.rank > 1; if (it === 'boulder' && ahead && me.rank === k.rank - 1 && g.time - (g.shot || -99) < 9) k.use = 2; else { if (it === 'boulder') g.shot = g.time; use(k); } } }
    }
    function things(dt) {
      g.things.forEach(function (t) {
        t.age += dt; if (t.t === 'boulder') {
          t.s += t.v * dt; var tg = null, bd = 34; g.karts.forEach(function (k) { if (k.k === t.by || k.done) return; var d = k.s - t.s; d = gap(k.s, t.s); if (d > -1 && d < bd) { bd = d; tg = k; } });
          if (tg) t.o += clamp(tg.o - t.o, -5.5 * dt, 5.5 * dt);
        }
        g.karts.forEach(function (k) { if (t.dead || (k.k === t.by && t.age < (t.t === 'toy' ? 1.2 : 9)) || k.air) return; if (Math.abs(gap(k.s, t.s)) < 1.9 && Math.abs(k.o - t.o) < 1.55) { t.dead = true; hit(k, t.t, t.by); say('break', { s: t.s, o: t.o, item: t.t }); } });
        if (t.age > t.life && !t.dead) { t.dead = true; if (t.t === 'boulder') say('break', { s: t.s, o: t.o, item: t.t }); }
      });
      g.things = g.things.filter(function (t) { return !t.dead; });
      [g.boxes, g.stars].forEach(function (l) { l.forEach(function (b) { if (b.off > 0) b.off = Math.max(0, b.off - dt); }); });
    }
    function bump(dt) {                                                         // 車どうしは、横に押し合うだけ
      for (var a = 0; a < n; a++) for (var b = a + 1; b < n; b++) {
        var A = g.karts[a], B = g.karts[b], ds = gap(A.s, B.s), d = A.o - B.o; if (Math.abs(ds) > 2.6 || Math.abs(d) > 1.95 || A.air !== B.air) continue; var p = (1.95 - Math.abs(d)) * (d >= 0 ? 1 : -1) * Math.min(1, dt * 12);
        [[A, p], [B, -p]].forEach(function (x) { var k = x[0], lim = T.W + 1; if (Math.abs(k.o + x[1]) > lim) return; k.o += x[1]; if (!k.me || k.done) k.lane = clamp(k.o + (x[1] > 0 ? 0.6 : -0.6), -T.W + 1.2, T.W - 1.2); if (k.me && !k.done) { k.x += -Math.cos(T.h[k.i]) * x[1]; k.z += Math.sin(T.h[k.i]) * x[1]; } });
        if ((A.me || B.me) && !g.bumped) { g.bumped = 0.5; say('bump'); }
      }
      if (g.bumped) g.bumped = Math.max(0, g.bumped - dt);
    }
    function ranks() {
      var l = g.karts.slice().sort(function (a, b) { return (a.done || 1e9) - (b.done || 1e9) || b.s - a.s; }), old = me.rank; l.forEach(function (k, i) { k.rank = i + 1; }); if (me.rank !== old && !me.done) say('rank', { rank: me.rank, up: me.rank < old }); g.order = l;
    }
    g.go = function (dash) { g.state = 'run'; if (dash) boost(me, R.start, 'start'); say('go'); };
    g.step = function (dt, inp) {
      if (g.state !== 'run') return; g.time += dt; var lap0 = Math.floor(me.s / T.len);
      g.karts.forEach(function (k) {
        timers(k, dt); if (k.me && !k.done) drive(k, dt, inp || {}); else rail(k, dt);
        if (!k.done && k.s >= g.laps * T.len) { k.done = g.time; if (k.me) { k.drift = 0; k.lane = k.o; } say('goal', { k: k.k }); }
      });
      things(dt); bump(dt); ranks(); var lap = Math.floor(me.s / T.len); if (lap > lap0 && lap > 0 && lap < g.laps) say('lap', { lap: lap + 1 }); if (me.done) g.over = true;
    };
    g.lap = function () { return clamp(Math.floor(me.s / T.len) + 1, 1, g.laps); };
    g.use = function () { use(me); };
    // 結果：順位・時間・答えの一覧（again＝前にまちがえた問題の もう一度）
    g.result = function () { return { rank: me.rank, time: me.done || g.time, finished: !!me.done, right: g.log.filter(function (x) { return x.ok; }).length, total: g.log.length, stars: me.stars, log: g.log, order: (g.order || g.karts).map(function (k) { return k.id; }) }; };
    if (g.gates.length) g.gates.forEach(function (G) { if (G.s < R.lead) ask(G); });
    ranks(); g.events.length = g.events.length && g.events.filter(function (e) { return e.t === 'ask'; }).length ? g.events.length : 0; return g;
  }
  var C = { R: R, ITEMS: ITEMS, make: make, track: track };
  if (typeof module !== 'undefined') module.exports = C; else root.RaceCore = C;
})(this);
