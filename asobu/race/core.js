// レースの計算（走り・相手・アイテム・加速の門・順位）。画面・音・保存には触らない。
// 使い方： var g = RaceCore.make({ course: 道の表, racers: ['boy', 'unicorn', …6つ], level: 0〜2, assist: 0〜2, auto: 真偽, lit: 門が光るか [真偽 ×6]（無ければ全部光る）, rand: 乱数 });
//          g.step(1/60, { steer: -1〜1（右が＋）, go: アクセル, brake: ブレーキ, drift: R（ジャンプ・ドリフト）, item: L（押している間は後ろに構え、はなすと使う）, up・down: スティックの上下 });  → g.events に その間の出来事が入る（読んだら空にする）
// 1台で2〜4人： humans: 人数（racers の先頭から人の車）, lits: 1人ずつの門, assists: 1人ずつの助け を渡し、g.step(1/60, [1人目の入力, 2人目の入力, …])・g.go([…])。人の車は g.men、出来事の k が だれの物か
// 位置は three.js と同じ向き（x・y が上・z）。道のまん中からの ずれ o は、進む向きの右が＋
// 2台の対戦： net: { host: 真偽 } を渡すと、racers の2人目が相手の人になる。自分の車（host は CPU の車も）だけを計算し、g.pack()（位置。何度も送る）と g.out（出来事。必ず送る）を相手へ渡し、相手からは g.take(位置)・g.hear(出来事) で受け取る。切れたら g.cut()。clock＝2台で そろえた時計（スタートからの秒）。ゴールの時こくに使う（片方の画面が止まっても、先に着いたほうが勝つ）
(function (root) {
  'use strict';
  // 数字はここだけで変える（長さはおよそ m、時間は秒）
  var R = {
    laps: 3, top: 25, accel: 11, brake: 26, offroad: 0.62, offroadAssist: 0.78, turn: 1.75, gravity: 30, jump: 9.5,
    starTop: 0.28, starMax: 10,                    // 星1つで上がる最高の速さ、数える上限
    boost: 1.36, boostAccel: 46,                   // 加速中の最高の速さ（倍）
    drift: [0.75, 1.75, 3.0], driftBoost: [0.62, 1.5, 2.3],   // ドリフトを ためる時間と、はなしたときの加速の長さ（青・オレンジ・ピンク）
    hop: 0.26, hopHigh: 0.55, late: [0.27, 0.36],   // R の小さいジャンプの長さと高さ、R を押してから 曲げ始めてもよい時間（じぶんで・おたすけ）
    pad: 1.1, gate: 3.2, rocket: 1.9,              // 加速の長さ：床・正解の門・ロケット
    start: [0.7, 1.7], stall: 1.1,                 // スタートの加速（ふつう・ぴったり）と、早く押しすぎたときに 止まる長さ
    trick: 1.0, trickAt: [0.25, 0.32],             // ジャンプアクションの加速と、R を押してよい時間（とぶ前・とんだ後）
    draft: { near: 3.2, far: 15, side: 1.5, time: 1.3, boost: 1.1 },   // 前の車の後ろ：はなれ・横のずれ・ためる時間・加速の長さ
    back: 6, coast: 9, lose: 3, hold: 2.7,         // バックの速さ、アクセルをはなしたときの へり、当たったときに落とす星、後ろに構えた物までの長さ
    spin: 1.0, safe: 3.0, shield: 7,               // くるっと回る長さ・そのあと当たらない長さ・まもりの長さ
    boxBack: 3.5, starBack: 9, lanes: 4.15,   // 箱と星がもどる時間、門の間かく
    level: [{ k: 1.135, item: 9, right: 0.35 }, { k: 1.15, item: 6.5, right: 0.5, hold: true }, { k: 1.19, item: 4.5, right: 0.65, hold: true }]   // 相手：速さ・アイテムを使うまでの秒・門で加速する割合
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
    // コースによって変わる物（無いコースは 同じ幅・まん中に何もない道）：wd＝道の幅の半分、isl＝分かれ道の まん中の島（半分の幅）、lL・lR＝左右の道の持ち上げ、gap＝谷
    function along(A, s) { var u = ((s % J.len) + J.len) % J.len / T.step, i = Math.floor(u) % n, f = u - Math.floor(u); return A[i] + (A[(i + 1) % n] - A[i]) * f; }
    T.w = J.wd ? function (s) { return along(J.wd, s); } : function () { return T.W; };
    T.isl = J.isl ? function (s) { return along(J.isl, s); } : function () { return 0; };
    T.y = J.lL || J.lR ? function (s, o) { var A = o > 0 ? J.lR : J.lL; return T.at(s).y + (A ? along(A, s) : 0); } : function (s) { return T.at(s).y; };
    T.gap = function (s) { if (!J.gap) return false; var i = Math.floor(((s % J.len) + J.len) % J.len / T.step); return J.gap.some(function (g) { return i >= g[0] && i <= g[1]; }); };
    // 島をよけて、道の中におさめる。side＝どちらがわか（＋が右）、m＝ふちからの はなれ
    T.fit = function (s, o, side, m) { var h = T.isl(s), w = T.w(s) - m; if (h > 0) o = side > 0 ? Math.max(o, h + m) : Math.min(o, -h - m); return clamp(o, -w, w); };
    T.pos = function (s, o) { var q = T.at(s); q.y = T.y(s, o); q.x += -Math.cos(q.h) * o; q.z += Math.sin(q.h) * o; return q; };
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
    var J = opt.course, T = track(J), rnd = opt.rand || Math.random, L = R.level[opt.level == null ? 1 : opt.level], n = opt.racers.length, H = opt.net ? 1 : clamp(opt.humans || 1, 1, n);   // H＝この端末で走る人の数（1台で2〜4人。先頭の H 台が人の車）
    var g = { T: T, karts: [], things: [], boxes: [], stars: [], gates: [], lit: [], events: [], time: 0, laps: opt.laps || R.laps, state: 'wait', assist: opt.assist === true || opt.assist == null ? 1 : +opt.assist, auto: opt.auto !== false, over: false, me: null };
    function say(t, d) { d = d || {}; d.t = t; g.events.push(d); }
    // スタートの列：人は、自分の列をまっすぐ前へ進む。grid＝人ごとの 0（いちばん後ろ）〜1（いちばん前）。問題に正解した分で決まる。コンピューターは、となりの列に散らばって待つ
    var P2 = opt.net ? 2 : H, LANE = [[0], [-2.6, 2.6], [-5.2, 0, 5.2], [-5.2, -2.6, 2.6, 5.2]][P2 - 1], CPU = [[-2.6, 2.6, -2.6, 2.6, -2.6], [0, 5.2, -5.2, 0], [2.6, -2.6, 2.6], [0, 0]][P2 - 1], ROW = [[-6.6, -9.5, -11, -13.8, -17.2], [-6.6, -9.5, -13.8, -17.2], [-6.6, -11.5, -17.2], [-7.5, -15]][P2 - 1];
    function spot(k, f) { if (k >= P2) { k -= P2; return [ROW[k] == null ? -20 - k : ROW[k], CPU[k] || 0]; } return [-19 + 14 * clamp(f || 0, 0, 1), LANE[opt.net && !opt.net.host ? 1 - k : k]]; }
    opt.racers.forEach(function (id, k) {
      var me = k < H, net = opt.net, p = spot(k, opt.grid && opt.grid[k]), s = p[0], o = p[1], q = T.pos(s, o);
      g.karts.push({ k: k, id: id, me: me, x: q.x, y: q.y, z: q.z, h: q.h, i: q.i, s: s, o: o, v: 0, vy: 0, air: false, boost: 0, spin: 0, safe: 0, shield: 0, drift: 0, charge: 0, lv: 0, slide: 0, hop: 0, hy: 0, fly: 0, r: 9, trick: 0, draft: 0, stall: 0, item: null, roll: 0, item2: null, roll2: 0, trail: false, stars: 0, rank: k + 1, done: 0, lane: o, laneT: 0, use: 0, skill: L.k - 0.022 * (net ? Math.max(0, k - 2) : k - H), warn: 0, lap0: 0, lean: 0, off: false, human: me || !!net && k === 1, net: !!net && !me && (k === 1 || !net.host), to: null });
    });
    var me = g.me = g.karts[0], men = g.men = g.karts.slice(0, H), live = !!opt.net, host = live && opt.net.host, made = 0; g.out = [];
    function tell(m) { if (live) g.out.push(m); }                              // 相手の端末へ知らせる出来事
    function throwIt(t) { t.id = (host ? 'h' : 'g') + ++made; g.things.push(t); tell(['t', t.id, t.t, t.s, t.o, t.v || 0, t.fly || 0, t.far ? 1 : 0, t.by, t.life]); }
    function kill(t) { t.dead = true; if (t.id) tell(['b', t.id, t.s, t.o, t.t]); }
    J.boxes.forEach(function (b) { var i = b.length ? b[0] : b; (b.length ? b[1] : [-4.5, -1.5, 1.5, 4.5]).forEach(function (o) { g.boxes.push({ s: i * T.step, o: o, off: 0 }); }); });
    J.stars.forEach(function (c) { for (var k = 0; k < 4; k++) g.stars.push({ s: c[0] * T.step + k * 3.4, o: c[1], off: 0 }); });
    J.gates.forEach(function (i, k) { g.gates.push({ k: k, s: i * T.step, on: false }); });
    var pads = J.pads.map(function (p) { return { s: p[0] * T.step, o: p[1] }; }), ramps = J.ramps.map(function (p) { return { s: p[0] * T.step, o: p[1], up: p[2] || 1, w: p[3] || 3.2 }; });
    var belts = (J.belts || []).map(function (b) { return { s: b[0] * T.step, e: b[1] * T.step, a: b[2], b: b[3], v: b[4] }; });
    // 動くしかけ：左右に行ったり来たり。時計だけで場所が決まるので、2台の対戦でも同じ所にある
    var moves = g.moves = (J.movers || []).map(function (m, i) { return { n: i, s: m[0] * T.step, kind: m[1], a: m[2], p: m[3], f: m[4], c: m[5], o: 0 }; });
    function where(m, t) { return m.c + m.a * Math.sin(TAU * (t / m.p + m.f)); }
    function now() { return live && opt.clock ? opt.clock() : g.time; }

    function gap(a, b) { var d = (a - b) % T.len; return d > T.len / 2 ? d - T.len : d < -T.len / 2 ? d + T.len : d; }
    function passed(k, s0, s) { return gap(k.s, s) >= 0 && gap(k.s, s) < 6 && gap(s0, s) < 0; }
    function boost(k, t, why) { k.boost = Math.max(k.boost, t); if (k.me && why) say('boost', { why: why, k: k.k }); }
    function hit(k, why, by) {
      if (k.safe > 0 || k.spin > 0 || k.done) return false; if (k.shield > 0) { k.shield = 0; k.safe = 1; say('block', { k: k.k }); return false; }
      k.spin = R.spin; k.safe = R.safe; k.drift = 0; k.charge = 0; k.boost = 0; k.v *= 0.45; k.draft = 0; if (k.trail) drop(k); if (k.me) k.stars = Math.max(0, k.stars - R.lose); say('hit', { k: k.k, why: why, by: by }); tell(['h', k.k, why, by == null ? -1 : by]); return true;
    }
    function give(k) {                                                         // 後ろの人ほど 追いつきやすい物
      var r = rnd(), back = (k.rank - 1) / Math.max(1, n - 1); if (k.rank === 1) return r < 0.5 ? 'toy' : r < 0.85 ? 'shield' : 'boulder';
      return r < 0.25 + back * 0.35 ? 'rocket' : r < 0.70 + back * 0.12 ? 'boulder' : r < 0.86 ? 'shield' : 'toy';
    }
    function drop(k) { k.item = k.item2; k.roll = k.roll2; k.item2 = null; k.roll2 = 0; k.trail = false; }   // 1つ目が無くなると、2つ目が前に来る
    // 使う。dir：1＝前へ、-1＝後ろへ、0＝ふつう（ブロックは前へころがす、つみきは後ろへ置く）
    function use(k, dir) {
      var it = k.item; if (!it || k.roll > 0 || k.spin > 0) return; drop(k); say('use', { k: k.k, item: it, dir: dir || 0 });
      if (it === 'rocket') boost(k, R.rocket);
      else if (it === 'shield') k.shield = R.shield;
      else if (it === 'toy') throwIt(dir > 0 ? { t: 'toy', s: k.s + 3, o: k.o, v: Math.max(38, k.v + 20), fly: 0.75, far: true, by: k.k, age: 0, life: 40 } : { t: 'toy', s: k.s - 3.4, o: T.fit(k.s - 3.4, k.o, k.o, 0.8), by: k.k, age: 0, life: 40 });
      else throwIt(dir < 0 ? { t: 'boulder', s: k.s - 3.6, o: k.o, v: -30, by: k.k, age: 0, life: 4 } : { t: 'boulder', s: k.s + 3.2, o: k.o, v: Math.max(40, k.v + 14), by: k.k, age: 0, life: 5 });
    }
    function holdable(k) { return k.item && k.roll <= 0 && (k.item === 'toy' || k.item === 'boulder'); }
    // 後ろに構えた物が身がわりになる
    function save(k, s, o) { if (!k.trail || Math.abs(gap(k.s - R.hold, s)) > 1.7 || Math.abs(k.o - o) > 1.7) return false; var it = k.item; drop(k); say('block', { k: k.k }); say('break', { s: k.s - R.hold, o: k.o, item: it }); return true; }
    // ---- 加速の門：走る前に正解した数だけ光る。光っている門は、どこを くぐっても加速する。1つの門は1回だけ（もどって くぐり直しても加速しない） ----
    g.lits = []; function lit(k, G) { var n = Math.floor((k.s - G.s) / T.len) + 1; return n >= 0 && n < g.laps && !!(g.lits[k.k] || [])[n * g.gates.length + G.k]; }   // k が次に くぐるときに 光っているか
    function gates(k, s0) {
      g.gates.forEach(function (G) {
        if (!passed(k, s0, G.s)) return; if (!k.me) { if (rnd() < L.right) boost(k, 1.1); return; }
        var n = Math.floor((k.s - G.s) / T.len) * g.gates.length + G.k, L1 = g.lits[k.k], on = L1[n]; if (on == null) return; L1[n] = null; if (on) boost(k, R.gate); say('gate', { gate: G.k, on: !!on, k: k.k });
      });
    }
    // 相手の端末が計算している車：届いた位置へ なめらかに寄せる。届かない間は、道にそって同じ速さで進める
    function glide(k, dt) {
      var N = k.to, q, s0 = k.s; if (N) { N.age += dt; N.s += N.v * dt; if (N.age < 0.3) N.o += N.vo * dt; k.s += N.v * dt; k.s = Math.abs(N.s - k.s) > 22 ? N.s : k.s + (N.s - k.s) * Math.min(1, dt * 9); k.o += (N.o - k.o) * Math.min(1, dt * 11); k.up += (N.up - k.up) * Math.min(1, dt * 18); k.dh += wrap(N.dh - k.dh) * Math.min(1, dt * 12); k.slide += (N.slide - k.slide) * Math.min(1, dt * 10); k.lean += (N.lean - k.lean) * Math.min(1, dt * 10); if (k.air) k.fly += dt; }
      q = T.pos(k.s, k.o); k.x = q.x; k.z = q.z; k.i = q.i; k.h = wrap(q.h + (k.dh || 0)); k.hy = k.up || 0; k.y = q.y + k.hy; k.off = Math.abs(k.o) > T.w(k.s) + 0.9 && !k.air;
      g.boxes.forEach(function (b) { if (!b.off && s0 !== k.s && Math.abs(gap(k.s, b.s)) < 1.5 && Math.abs(k.o - b.o) < 1.5 && k.hy < 2) { b.off = R.boxBack; say('box', { k: k.k, s: b.s, o: b.o }); } }); g.stars.forEach(function (b) { if (!b.off && s0 !== k.s && Math.abs(gap(k.s, b.s)) < 1.4 && Math.abs(k.o - b.o) < 1.7) b.off = R.starBack; });
    }
    function world(k, s0, dt) {
      g.boxes.forEach(function (b) { if (!b.off && Math.abs(gap(k.s, b.s)) < 1.5 && Math.abs(k.o - b.o) < 1.5 && k.y - T.y(k.s, k.o) < 2) { b.off = R.boxBack; if (!k.item) { k.item = give(k); k.roll = 0.9; k.use = L.item * (0.6 + rnd() * 0.8); } else if (k.me && !k.item2) { k.item2 = give(k); k.roll2 = 0.9; } say('box', { k: k.k, s: b.s, o: b.o }); } });
      g.stars.forEach(function (b) { if (!b.off && Math.abs(gap(k.s, b.s)) < 1.4 && Math.abs(k.o - b.o) < 1.7) { b.off = R.starBack; if (k.stars < R.starMax) k.stars++; if (k.me) say('star', { k: k.k, n: k.stars, s: b.s, o: b.o }); } });
      if (!k.air) pads.forEach(function (p) { if (Math.abs(gap(k.s, p.s)) < 2.6 && Math.abs(k.o - p.o) < 2.5 && k.boost < R.pad - 0.3) boost(k, R.pad, 'pad'); });
      if (!k.air) ramps.forEach(function (p) { if (passed(k, s0, p.s + 2.2) && Math.abs(k.o - p.o) < p.w + 0.5) { k.air = true; k.vy = R.jump * p.up; if (p.w > 4) k.v = Math.max(k.v, 20); k.y += 1.2; k.hop = 0; k.fly = 0; k.trick = 0; if (k.me) { say('jump', { k: k.k }); if (k.r < R.trickAt[0]) trick(k, 0); } else if (rnd() < L.right) k.trick = 1; } });
      if (!k.air) belts.forEach(function (b) { var d = gap(k.s, b.s); if (d > 0 && d < b.e - b.s && k.o > b.a && k.o < b.b) { if (k.me && !k.done) { var h = T.h[k.i]; k.x += Math.sin(h) * b.v * dt; k.z += Math.cos(h) * b.v * dt; } else k.s += b.v * dt; } });   // 動く床：進む向きへ（マイナスは後ろへ）おす
      if (!k.air) moves.forEach(function (m) {
        if (k.safe > 0 || Math.abs(gap(k.s, m.s)) > 2.1 || Math.abs(k.o - m.o) > 2) return;
        if (k.me && (k.as == null ? g.assist : k.as) === 2 && k.shield <= 0) { k.safe = 1.4; k.v *= 0.6; k.hop = R.hop; say('bop', { k: k.k }); } else hit(k, 'move');   // 「おまかせ」は自分でよけられないので、ぽよんと はねるだけ
      });
      gates(k, s0);
      if (k.item && k.roll > 0) { k.roll -= dt; if (k.roll <= 0 && k.me) say('item', { item: k.item, k: k.k }); }
      if (k.item2 && k.roll2 > 0) k.roll2 -= dt;
    }
    function height(k, dt) {
      if (!k.air && J.gap && T.gap(k.s)) { k.air = true; k.vy = R.jump; k.fly = 0; k.trick = 0; }   // 道のふちから谷に入っても、落ちずに とぶ
      var y = T.y(k.s, k.o); if (k.air) { k.hy = 0; k.fly += dt; k.vy -= R.gravity * dt; k.y += k.vy * dt; if (k.y <= y && T.gap(k.s)) { k.y = y; k.vy = R.jump * 0.7; if (k.me) say('jump', { k: k.k }); } else if (k.y <= y) { k.y = y; k.air = false; k.vy = 0; if (k.me) { say('land', { k: k.k }); if (k.hold) k.r = 0.1; } if (k.trick) boost(k, R.trick, 'trick'); k.trick = 0; } } else { if (k.hop > 0) k.hop = Math.max(0, k.hop - dt); k.hy = Math.sin(k.hop / R.hop * Math.PI) * R.hopHigh; k.y = y + k.hy; }
    }
    function trick(k, st) { k.trick = Math.abs(st) > 0.4 ? (st > 0 ? 2 : 3) : 1; say('trick', { kind: k.trick, k: k.k }); }   // 1＝まわる、2・3＝横にまわる
    // 前の車の すぐ後ろを走り続けると、風よけで加速する
    function draft(k, dt) {
      var D = R.draft, on = !k.air && !k.off && k.v > 14 && k.boost <= 0 && k.spin <= 0 && g.karts.some(function (q) { var d = gap(q.s, k.s); return q !== k && d > D.near && d < D.far && Math.abs(q.o - k.o) < D.side && q.v > 12; });
      k.draft = on ? k.draft + dt : Math.max(0, k.draft - dt * 2); if (k.draft >= D.time) { k.draft = 0; boost(k, D.boost, 'draft'); }
    }
    function timers(k, dt) { ['boost', 'spin', 'safe', 'shield', 'stall'].forEach(function (t) { if (k[t] > 0) k[t] = Math.max(0, k[t] - dt); }); }

    // ---- 自分の車 ----
    function drive(k, dt, inp) {
      var as = k.as == null ? g.assist : k.as, st = clamp(inp.steer || 0, -1, 1), q = T.at(k.s), s0 = k.s, top = R.top + Math.min(k.stars, R.starMax) * R.starTop, W = T.w(k.s), off = Math.abs(k.o) > W + 0.9 && !k.air;
      if (k.spin > 0) { st = 0; inp = {}; } k.off = off;
      if (off && k.boost <= 0) top *= as ? R.offroadAssist : R.offroad; if (k.boost > 0) top *= R.boost; if (k.drift) top *= 0.98;
      var ac = k.boost > 0 ? R.boostAccel : R.accel * clamp(1.5 - k.v / top, 0.25, 1.5), acc = (g.auto || inp.go) && k.stall <= 0;
      if (inp.brake) k.boost = 0;                                                 // 加速中でも、ブレーキはきく
      if (k.spin > 0) k.v = Math.max(5, k.v - 16 * dt); else if (inp.brake) k.v = k.v > 0 ? Math.max(0, k.v - R.brake * dt) : Math.max(-R.back, k.v - 8 * dt);   // 止まるまでブレーキ、止まったらバック
      else if (!acc && k.boost <= 0) k.v = k.v > 0 ? Math.max(0, k.v - R.coast * dt) : Math.min(0, k.v + R.coast * dt); else if (k.v < top) k.v = Math.min(top, k.v + ac * dt); else k.v = Math.max(top, k.v - 13 * dt);
      // R：小さくジャンプ。曲げながら押し続けると、着地からドリフト。はなすと ためた分だけ加速（ミニターボ）。ジャンプ台では アクション
      k.r += dt; if (inp.drift && !k.hold) { k.r = 0; if (k.air) { if (!k.trick && k.fly < R.trickAt[1]) trick(k, st); } else if (k.spin <= 0 && k.v > 3) { k.hop = R.hop; say('hop', { k: k.k }); } }
      if (inp.drift && !k.drift && !k.air && k.hop <= 0 && k.r < R.late[as ? 1 : 0] + 0.02 && Math.abs(st) > 0.25 && k.v > 13) { k.drift = st > 0 ? 1 : -1; k.charge = 0; k.lv = 0; say('drift', { k: k.k }); }
      k.hold = !!inp.drift;
      if (k.drift) {
        if (!inp.drift || k.spin > 0 || k.v < 10) { if (k.lv && k.spin <= 0) { boost(k, R.driftBoost[k.lv - 1], 'drift' + k.lv); } k.drift = 0; k.charge = 0; k.lv = 0; }
        else { k.charge += dt * (0.8 + 0.4 * st * k.drift); var lv = 0; R.drift.forEach(function (c, i) { if (k.charge > c && (i < 2 || !as)) lv = i + 1; }); if (lv > k.lv) { k.lv = lv; say('charge', { lv: lv, k: k.k }); } }   // 3つ目は、ハンドルが「じぶんで」のときだけ
      }
      var yaw = k.drift ? k.drift * 0.95 + st * 0.75 : st, w = -yaw * R.turn * clamp(k.v / 14, -0.5, 1) * (k.air ? 0.4 : 1), al = wrap(q.h - k.h);
      // おまかせで ドリフト中は、道にそって走り続け、曲がる方へ少しだけ よる（前は内がわの かべに必ず当たって、火花が出る前に切れていた。2026-12-30）
      if (as === 2 && k.drift) w = q.cur * k.v * 0.92 + clamp(al, -0.8, 0.8) * 3.2 - k.drift * 0.5 * clamp((W - 2.4 - k.o * k.drift) / 3, -0.6, 1);
      else if (as === 2) { w += q.cur * k.v * (k.drift ? 0.55 : 0.92); if (!k.drift) w += clamp(al, -0.8, 0.8) * (3.2 * (1 - 0.55 * Math.abs(st))); if (Math.abs(st) < 0.15 && Math.abs(k.o) > W - 1.6 && !k.drift) w += (k.o > 0 ? 1 : -1) * 0.5; if (k.drift && Math.abs(k.o) > W - 2 && k.o * k.drift > 0) w += k.drift * 0.9; }
      else {
        if (Math.abs(al) > 1.5) w += al * 2;                                      // ぎゃくむきには しない
        if (as && k.v > 3) {                                                // おたすけ：このままだと道から出るときだけ、道のほうへ もどす
          var F = T.find(k.x + Math.sin(k.h) * k.v * 0.5, k.z + Math.cos(k.h) * k.v * 0.5, k.i), ov = clamp((Math.abs(F.o) - T.w(F.s) + 1.2) / 2.2, 0, 1), aim = T.pos(k.s + 13, clamp(k.o, -W + 2.5, W - 2.5));
          if (ov > 0) { w = w * (1 - ov * 0.85) + clamp(wrap(Math.atan2(aim.x - k.x, aim.z - k.z) - k.h), -0.7, 0.7) * 4.2 * ov; if (!k.drift && k.v > 17) k.v -= 15 * ov * dt; }   // 助けてもらうと 少しおそくなる（本人が曲げたほうが速い）
        }
      }
      if (as && J.isl) { var fo = T.isl(k.s + 16); if (fo > 0 && Math.abs(k.o) < fo + 2.2) { var sd = Math.abs(st) > 0.3 ? st : k.o; w += (sd > 0 ? -1 : 1) * 1.1; } }   // 分かれ道の島の手前で、近いほうの道へ よせる
      k.h = wrap(k.h + w * dt); if (as === 2) k.h = q.h - clamp(wrap(q.h - k.h), -0.75, 0.75);
      k.slide += ((k.drift ? k.drift * 0.42 : 0) - k.slide) * Math.min(1, dt * 7); k.lean += (st - k.lean) * Math.min(1, dt * 9);
      k.x += Math.sin(k.h) * k.v * dt; k.z += Math.cos(k.h) * k.v * dt;
      var o0 = k.o, f = T.find(k.x, k.z, k.i), lap = Math.floor(k.s / T.len), s = f.s + lap * T.len; if (s - k.s > T.len / 2) s -= T.len; else if (s - k.s < -T.len / 2) s += T.len; k.s = s; k.i = f.i; k.o = f.o; W = T.w(k.s);
      if (J.isl) { var hw = T.isl(k.s); if (hw > 0 && Math.abs(k.o) < hw + 0.9) { var to = (o0 > 0 ? 1 : -1) * (hw + 0.9), pq = T.pos(k.s, to), aw = wrap(pq.h - k.h); k.x = pq.x; k.z = pq.z; k.o = to; if (k.v > 17) k.v -= 14 * dt; if (Math.abs(aw) > 0.25 && !k.bump) { say('wall', { k: k.k }); k.bump = 0.6; } k.h += aw * Math.min(1, dt * 5); } }   // 島の ふちに そって すべる
      var lim = W + T.V - 2.2, ci = T.cur[k.i]; if (ci * k.o < 0) lim = Math.max(W, Math.min(lim, 0.6 / Math.abs(ci)));   // 急な曲がりの内がわは せまくする
      if (Math.abs(k.o) > lim) { k.s = Math.max(k.s, s0 + k.v * Math.max(0, Math.cos(wrap(k.h - q.h))) * dt * 0.8); var c = T.pos(k.s, k.o > 0 ? lim : -lim); k.x = c.x; k.z = c.z; k.i = c.i; k.o = k.o > 0 ? lim : -lim; k.h += wrap(c.h - k.h) * Math.min(1, dt * 6); if (k.v > 15) { k.v -= 40 * dt; } if (k.drift) { k.drift = 0; k.charge = 0; k.lv = 0; } if (!k.bump) { say('wall', { k: k.k }); k.bump = 0.6; }   // かべに当たると ドリフトは切れる
        }
      if (k.bump) k.bump = Math.max(0, k.bump - dt);
      // L：ブロックと つみきは、押している間 後ろに構え、はなすと使う。ロケットとバリアは すぐ使う
      if (inp.item && !k.l && k.item && k.roll <= 0) { if (holdable(k)) { k.trail = true; say('hold', { k: k.k }); } else use(k); }
      if (!inp.item && k.trail) use(k, inp.up ? 1 : inp.down ? -1 : 0);
      k.l = !!inp.item; draft(k, dt); height(k, dt); world(k, s0, dt);
    }
    var AI = J.ai ? J.ai[g.assist === 2 ? 1 : 0] : 1;                             // コースごとの相手の速さ（ふつうのハンドル・おまかせ）。しかけの多いコースは 人のほうが おそくなるため
    function pace() { var a = 0, c = 0; g.karts.forEach(function (k) { if (k.human) { a += k.s; c++; } }); return a / c; }   // 相手の速さを合わせる めあて：人の車の まん中
    // ---- 相手（と、ゴールのあとの自分）：道にそって走る ----
    function rail(k, dt) {
      var s0 = k.s, q = T.at(k.s + 6), d = pace() - k.s, ease = clamp(d / 260, -0.04, 0.09), top = R.top * AI * (k.done ? 0.62 : (k.skill + ease)) * (1 - Math.min(0.05, Math.abs(q.cur) * 1.2));
      if (k.boost > 0) top *= 1.28; if (k.spin > 0) k.v = Math.max(5, k.v - 16 * dt); else k.v += clamp(top - k.v, -14 * dt, (k.boost > 0 ? 40 : 10.5) * dt);
      k.laneT -= dt; if (k.laneT <= 0) { k.laneT = 1.2 + rnd() * 2.2; var LW = T.w(k.s + 6); k.lane = clamp((rnd() * 2 - 1) * (LW - 1.8) + clamp(q.cur, -0.05, 0.05) * -60, -LW + 1.6, LW - 1.6); }
      if (J.wd) { var fa = T.isl(k.s + 18) > 0; if (fa || T.isl(k.s) > 0) { if (!k.side) k.side = k.o || 1; k.lane = T.fit(k.s + (fa ? 18 : 0), Math.abs(k.lane) * (k.side > 0 ? 1 : -1), k.side, 1.7); } else { k.side = 0; k.lane = T.fit(k.s, k.lane, 0, 1.6); } }
      moves.forEach(function (m) { var a = gap(m.s, k.s); if (a < 0 || a > 30) { if (k.dodge) k.dodge[m.n] = null; return; } k.dodge = k.dodge || {}; if (k.dodge[m.n] == null) k.dodge[m.n] = rnd() < 0.8; if (k.dodge[m.n]) { var at = where(m, now() + a / Math.max(8, k.v)), mw = T.w(k.s) - 1.4; if (Math.abs(at - k.lane) < 3.4) k.lane = clamp(at > 0 ? at - 3.6 : at + 3.6, -mw, mw); } });
      g.things.forEach(function (t) { if (t.t === 'toy') { var a = gap(t.s, k.s); if (a > 0 && a < 16 && Math.abs(t.o - k.o) < 1.6 && !(t.dodge && t.dodge[k.k] === false)) { t.dodge = t.dodge || {}; if (t.dodge[k.k] == null) t.dodge[k.k] = rnd() < 0.6; if (t.dodge[k.k]) k.lane = t.o > 0 ? t.o - 2.8 : t.o + 2.8; } } });
      var mv = clamp((k.lane - k.o) * 1.3, -4.6, 4.6); k.o += mv * dt; k.s += k.v * dt; if (J.isl) { var ih = T.isl(k.s); if (ih > 0 && Math.abs(k.o) < ih + 0.9) k.o = (k.side > 0 ? 1 : -1) * (ih + 0.9); } var p = T.pos(k.s, k.o); k.x = p.x; k.z = p.z; k.i = p.i; k.h = p.h - Math.atan2(mv, Math.max(8, k.v)); k.lean += (clamp(-q.cur * 22 + mv * 0.12, -1, 1) - k.lean) * Math.min(1, dt * 6);
      k.slide += (0 - k.slide) * Math.min(1, dt * 7); height(k, dt); world(k, s0, dt);
      if (k.item && k.roll <= 0 && !k.done && !k.me) { k.trail = L.hold && holdable(k) && k.k % 2 === 1; k.use -= dt; if (k.use <= 0) { var it = k.item, ahead = k.rank > 1; if (it === 'boulder' && ahead && g.karts.some(function (h) { return h.human && h.rank === k.rank - 1; }) && g.time - (g.shot || -99) < 9) k.use = 2; else { if (it === 'boulder') g.shot = g.time; use(k); } } }
    }
    function things(dt) {
      g.things.forEach(function (t) {
        t.age += dt; if (t.fly > 0) { t.fly -= dt; t.s += t.v * dt; return; } if (t.t === 'boulder') {
          t.s += t.v * dt; var tg = null, bd = 34; g.karts.forEach(function (k) { if (k.k === t.by || k.done) return; var d = k.s - t.s; d = gap(k.s, t.s); if (t.v < 0) d = -d; if (d > -1 && d < bd) { bd = d; tg = k; } });
          if (tg) t.o += clamp(tg.o - t.o, -5.5 * dt, 5.5 * dt); if (J.isl) t.o = T.fit(t.s, t.o, t.o, 0.5);
        }
        g.karts.forEach(function (k) { if (t.dead || k.net || (k.k === t.by && t.age < (t.far ? 4 : t.t === 'toy' ? 1.2 : 9)) || k.air) return; if (save(k, t.s, t.o)) { kill(t); return; } if (Math.abs(gap(k.s, t.s)) < 1.9 && Math.abs(k.o - t.o) < 1.55) { kill(t); hit(k, t.t, t.by); say('break', { s: t.s, o: t.o, item: t.t }); } });
        if (t.age > t.life && !t.dead) { t.dead = true; if (t.t === 'boulder') say('break', { s: t.s, o: t.o, item: t.t }); }
      });
      g.karts.forEach(function (a) { if (a.trail && a.spin <= 0) g.karts.forEach(function (b) { if (a !== b && a.trail && !b.net && !b.air && Math.abs(gap(a.s - R.hold, b.s)) < 1.3 && Math.abs(a.o - b.o) < 1.3) { var it = a.item; if (a.net) tell(['d', a.k]); drop(a); say('break', { s: a.s - R.hold, o: a.o, item: it }); hit(b, it, a.k); } }); });   // 構えた物に 後ろの車がぶつかる
      // 自分をねらって 後ろから来る物までの長さ（知らせを出すため）
      men.forEach(function (m) { m.warn = 0; g.things.forEach(function (t) { if (t.t === 'boulder' && t.v > 0 && t.by !== m.k && Math.abs(t.o - m.o) < 2.5) { var d = gap(m.s, t.s); if (d > 0 && d < 40) m.warn = m.warn ? Math.min(m.warn, d) : d; } }); }); g.warn = me.warn;
      g.things = g.things.filter(function (t) { return !t.dead; });
      [g.boxes, g.stars].forEach(function (l) { l.forEach(function (b) { if (b.off > 0) b.off = Math.max(0, b.off - dt); }); });
    }
    function bump(dt) {                                                         // 車どうしは、横に押し合うだけ
      for (var a = 0; a < n; a++) for (var b = a + 1; b < n; b++) {
        var A = g.karts[a], B = g.karts[b], ds = gap(A.s, B.s), d = A.o - B.o; if (Math.abs(ds) > 2.6 || Math.abs(d) > 1.95 || A.air !== B.air) continue; var p = (1.95 - Math.abs(d)) * (d >= 0 ? 1 : -1) * Math.min(1, dt * 12);
        [[A, p], [B, -p]].forEach(function (x) { var k = x[0], lim = T.w(k.s) + 1; if (k.net) return; if (Math.abs(k.o + x[1]) > lim) return; k.o += x[1]; if (!k.me || k.done) k.lane = clamp(k.o + (x[1] > 0 ? 0.6 : -0.6), -lim + 2.2, lim - 2.2); if (k.me && !k.done) { k.x += -Math.cos(T.h[k.i]) * x[1]; k.z += Math.sin(T.h[k.i]) * x[1]; } });
        if ((A.me || B.me) && !g.bumped) { g.bumped = 0.5; say('bump', { k: A.me ? A.k : B.k }); }
      }
      if (g.bumped) g.bumped = Math.max(0, g.bumped - dt);
    }
    // 着いた時こくは、1こま(1/60秒)の中のどこで線をこえたかまで分ける。同じ値にすると、ゴールの後に動いた分で順位が入れかわる（12-27 に直した不具合）
    var home = 0;
    function arrive(l, dt) {
      var now = opt.clock ? opt.clock() : g.time; l.forEach(function (x) { x.f = clamp((x.k.s - g.laps * T.len) / Math.max(1e-6, x.k.s - x.s), 0, 1); });
      l.sort(function (a, b) { return b.f - a.f || a.k.k - b.k.k; }).forEach(function (x) { home = x.k.done = Math.max(0.01, home + 1e-5, now - x.f * dt); say('goal', { k: x.k.k }); });
    }
    function pair(k) { return live && !host ? flip(k.k) : k.k; }                // 2台でも同じならび
    function ranks() {
      var l = g.karts.slice().sort(function (a, b) { return (a.done || 1e9) - (b.done || 1e9) || (a.done ? pair(a) - pair(b) : b.s - a.s); }), old = men.map(function (m) { return m.rank; }); l.forEach(function (k, i) { k.rank = i + 1; }); men.forEach(function (m, i) { if (m.rank !== old[i] && !m.done) say('rank', { k: m.k, rank: m.rank, up: m.rank < old[i] }); }); g.order = l;
    }
    // dash：0＝なし、1＝ふつう、2＝ぴったり、-1＝早すぎて 止まる
    g.go = function (dash) { g.state = 'run'; men.forEach(function (m, i) { var d = Array.isArray(dash) ? dash[i] : i ? 0 : dash; if (d > 0) { boost(m, R.start[d - 1], 'start'); m.v = 6 * d; } else if (d < 0) m.stall = R.stall; say('go', { k: i, dash: d || 0 }); }); };
    // 走る前：k 番目の人の車を、f（0〜1）の場所まで前へ動かす。動いている間は true
    g.slide = function (k, f, dt) { var m = g.karts[k], to = spot(k, f)[0], d = to - m.s, q; if (d < 0.02) { if (d > -1) m.v = 0; return false; } m.v = clamp(d * 4, 0.8, 5); m.s = Math.min(to, m.s + m.v * dt); q = T.pos(m.s, m.o); m.x = q.x; m.y = q.y; m.z = q.z; m.h = q.h; m.i = q.i; ranks(); return true; };
    g.step = function (dt, inp) {
      if (g.state !== 'run') return; g.time += dt; men.forEach(function (m) { m.lap0 = Math.max(m.lap0, Math.floor(m.s / T.len)); }); moves.forEach(function (m) { m.o = where(m, now()); });
      var came = [];
      g.karts.forEach(function (k) {
        var s0 = k.s; timers(k, dt); if (k.net) return glide(k, dt); if (k.me && !k.done) drive(k, dt, (H > 1 ? inp && inp[k.k] : inp) || {}); else rail(k, dt);
        if (!k.done && k.s >= g.laps * T.len) { k.done = g.time; came.push({ k: k, s: s0 }); if (k.me) { k.drift = 0; k.lane = k.o; } }
      });
      if (came.length) arrive(came, dt);
      things(dt); bump(dt); ranks(); g.gates.forEach(function (G) { G.on = lit(me, G); }); men.forEach(function (m) { var lap = Math.floor(m.s / T.len); if (lap > m.lap0 && lap > 0 && lap < g.laps) say('lap', { k: m.k, lap: lap + 1 }); }); if (men.every(function (m) { return m.done; })) g.over = true;
    };
    g.lap = function (k) { return clamp(Math.floor((k || me).s / T.len) + 1, 1, g.laps); };
    g.shine = lit;                                                             // g.shine(車, 門)：その人にとって 光っている門か（1台で何人かのとき、人ごとにちがう）
    g.use = function (dir) { use(me, dir); };
    // 結果：順位・時間
    g.result = function () { return { rank: me.rank, time: me.done || g.time, finished: !!me.done, stars: me.stars, order: (g.order || g.karts).map(function (k) { return k.id; }), who: (g.order || g.karts).map(function (k) { return k.k; }) }; };   // who＝何番目の車か（0＝自分）
    // ---- 2台の対戦：送る・受け取る。番号は、相手の端末では 0（自分）と 1（相手）が入れかわる ----
    function flip(k) { return k === 0 ? 1 : k === 1 ? 0 : k; }
    function n2(x) { return Math.round(x * 100) / 100; }
    g.pack = function () { return g.karts.filter(function (k) { return !k.net; }).map(function (k) { var q = T.at(k.s), d = wrap(k.h - q.h); return [k.k, n2(k.s), n2(k.o), n2(d), n2(k.v * (k.me && !k.done ? Math.cos(d) : 1)), n2(-k.v * Math.sin(d)), n2(k.y - q.y), n2(k.slide), n2(k.lean), n2(k.boost), n2(k.spin), n2(k.shield), k.drift, k.lv, k.air ? 1 : 0, k.trick, n2(k.vy), k.item ? ITEMS.indexOf(k.item) : -1, k.trail ? 1 : 0, k.stars, k.done, n2(k.safe)]; }); };
    g.take = function (l, late) {                                               // late＝届くまでに かかった秒。その分だけ先へ進めて置く
      late = clamp(late || 0, 0, 0.4);
      l.forEach(function (a) { var k = g.karts[flip(a[0])]; if (!k || !k.net) return; k.to = { s: a[1] + a[4] * late, o: a[2] + a[5] * Math.min(late, 0.2), dh: a[3], v: a[4], vo: a[5], up: a[6], slide: a[7], lean: a[8], age: 0 }; if (k.up == null) k.up = k.dh = 0; k.v = a[4]; k.boost = a[9]; k.spin = a[10]; k.shield = a[11]; k.drift = a[12]; k.lv = a[13]; if (a[14] && !k.air) k.fly = 0; k.air = !!a[14]; k.trick = a[15]; k.vy = a[16]; k.item = ITEMS[a[17]] || null; k.roll = 0; k.trail = !!a[18] && !!k.item; k.stars = a[19]; if (a[20] && !k.done) { k.done = a[20]; say('goal', { k: k.k }); } k.safe = a[21]; });
    };
    g.hear = function (m) {
      if (m[0] === 't') { if (g.things.some(function (t) { return t.id === m[1]; })) return; var t = { id: m[1], t: m[2], s: m[3], o: m[4], v: m[5], by: flip(m[8]), age: 0, life: m[9] }; if (m[6]) t.fly = m[6]; if (m[7]) t.far = true; g.things.push(t); }
      else if (m[0] === 'b') { g.things = g.things.filter(function (t) { return t.id !== m[1]; }); say('break', { s: m[2], o: m[3], item: m[4] }); }
      else if (m[0] === 'h') say('hit', { k: flip(m[1]), why: m[2], by: m[3] < 0 ? null : flip(m[3]) });
      else if (m[0] === 'd') { var k = g.karts[flip(m[1])]; if (!k.net && k.trail) { say('break', { s: k.s - R.hold, o: k.o, item: k.item }); drop(k); } }
    };
    // 相手との通信が切れた：残りの車を みな こちらで計算する（相手の人は コンピューターが代わる）
    g.cut = function () { live = false; g.out.length = 0; g.karts.forEach(function (k) { if (!k.net) return; k.net = false; k.to = null; k.lane = clamp(k.o, -T.W + 1.6, T.W - 1.6); k.laneT = 1; k.use = L.item; k.drift = 0; k.lv = 0; k.roll = 0; k.roll2 = 0; if (k.human) k.skill = L.k - 0.066; }); };
    men.forEach(function (m, i) { if (opt.assists) m.as = opt.assists[i]; var o = opt.lits ? opt.lits[i] : i ? null : opt.lit, l = []; for (var q = 0; q < g.laps * g.gates.length; q++) l.push(!o || !!o[q]); g.lits.push(l); }); g.lit = g.lits[0];
    g.gates.forEach(function (G) { G.on = lit(me, G); }); ranks(); g.events.length = 0; return g;
  }
  var C = { R: R, ITEMS: ITEMS, make: make, track: track };
  if (typeof module !== 'undefined') module.exports = C; else root.RaceCore = C;
})(this);
