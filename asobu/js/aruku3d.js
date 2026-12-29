// 歩く立体の土台：人が歩く・走る・跳ぶ、後ろから追うカメラ、画面のスティックとボタン、床と壁の当たり。使い方は README.md「歩く立体の土台」
// 単位は 1ブロック＝1、Y が上。向き（yaw）0 は -Z が前、ふえると左へ回る（three.js の rotation.y と同じ）。体の位置 x,y,z は 足もとの まん中
// 遊びの中身（宝・置くブロック）は ここに入れない。計算の所（mover・cast）は three.js なしで動く（test/aruku3d.js）
(function (root) {
  'use strict';
  var B = {                       // 動きの数字は ここだけで変える
    run: 6.4, dash: 1.38, acc: 34, air: 16, stop: 40, g: 27, jump: 11.2, cut: 0.62, fall: 19,     // 跳ぶ高さ 約2.3、はしって跳ぶ長さ 約5
    late: 0.13, early: 0.14,      // ふちを離れた後でも跳べる秒／着く前に押しても効く秒
    w: 0.3, h: 1.7, step: 1.01, grab: 0.5   // 体の半分のはば・高さ、歩いて上がれる段、空中でも上がれる足りない分
  };
  var EPS = 0.001, IN = { dp: false, t: 0 };   // IN＝いま使っている入力。dp＝十字キー、t＝押し続けている秒（カメラが見る）
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }

  // ---- 体。o＝{ solidAt(x,y,z) 整数のマス→うまっているか、または groundAt(x,z,y)→地面の高さ, boxes()→[{x0,x1,y0,y1,z0,z1, dx,dy,dz 前のコマから動いた分, still 動かない物}], x,y,z,yaw, dead＝これより下に落ちたら onFall。p.dash＝走る強さ 0〜1（pad.dash を入れる。床の上だけ速くなり、跳ぶ長さは変わらない）, edge＝歩いては 水や がけの下（床の無い所）へ落ちない。跳べば行ける, kishi＝水へ入れない島（edge に足して、着ける岸や石が先に無い水の上へは 跳んでも出ない。動く床からも歩いて落ちない）, onEdge(p)＝ふちで止まった時（kishi だけ） } ----
  function mover(o) {
    var p = { x: o.x || 0, y: o.y || 0, z: o.z || 0, yaw: o.yaw || 0, vx: 0, vy: 0, vz: 0, on: false, ride: null, lift: 0, speed: 0, airT: 0, land: 0, jumps: 0, dash: 0, safe: null, o: o }, late = 0, early = 0, was = false, cut = false, sT = 0, block = false, last = null, from = null, OFF = [0, 0.16, -0.16, 0.32, -0.32, 0.5, -0.5];
    function boxes() { return o.boxes ? o.boxes() : []; }
    // その場所に体を置いた時に ぶつかる物の いちばん上の高さ（ぶつからなければ null）。hit.b＝動く床
    var hit = { top: 0, low: 0, b: null };
    function touch(x, y, z) {
      var w = B.w, any = false, top = -1e9, low = 1e9, i, j, k; hit.b = null;
      if (o.solidAt) { var x1 = Math.floor(x + w - EPS), y1 = Math.floor(y + B.h - EPS), z1 = Math.floor(z + w - EPS); for (j = Math.floor(y + EPS); j <= y1; j++) for (i = Math.floor(x - w + EPS); i <= x1; i++) for (k = Math.floor(z - w + EPS); k <= z1; k++) if (o.solidAt(i, j, k)) { any = true; if (j + 1 > top) top = j + 1; if (j < low) low = j; } }
      if (o.groundAt) { var g = o.groundAt(x, z, y); if (g != null && g > y + EPS) { any = true; if (g > top) top = g; low = Math.min(low, y); } }
      boxes().forEach(function (b) { if (b.off || x + w <= b.x0 + EPS || x - w >= b.x1 - EPS || z + w <= b.z0 + EPS || z - w >= b.z1 - EPS || y + B.h <= b.y0 + EPS || y >= b.y1 - EPS) return; any = true; if (b.y1 > top) { top = b.y1; hit.b = b; } if (b.y0 < low) low = b.y0; });
      hit.top = top; hit.low = low; return any;
    }
    p.free = function (x, y, z) { return !touch(x, y, z); };
    // 真下の床の高さ（無ければ null）。影と、落ちる深さを見るのに使う
    p.under = function (x, y, z, deep) { var best = null, j; if (o.solidAt) for (j = Math.floor(y - EPS); j + 1 > y - (deep || 24); j--) if (o.solidAt(Math.floor(x), j, Math.floor(z))) { best = j + 1; break; } if (o.groundAt) { var g = o.groundAt(x, z, y); if (g != null && g <= y + 0.5 && (best == null || g > best)) best = g; } boxes().forEach(function (b) { if (!b.off && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 <= y + 0.3 && (best == null || b.y1 > best)) best = b.y1; }); return best; };
    // 水へ入れない（kishi）：空中で 水の上へ出る時、その向きの先に いまの勢いで着ける岸・石・動く床が あるかを しらべる。
    //  あれば そこへ着くように 向きを少し助け（指をはなしても 着くまで進む）、無ければ 岸のきわで 横の動きを止める＝沖へは 跳べない
    function wet(x, z) { var u = p.under(x, p.y + 0.1, z, 40); return u == null || o.dead != null && u <= o.dead; }
    function shore(wx, wz) {
      var a = Math.atan2(wx, wz), up = Math.max(0, p.vy), h = p.y + up * up / (2 * B.g) + 0.2, d = o.dead == null ? p.y - 24 : o.dead, top = B.run * (o.speed || 1);
      function far(y, v) { var f = p.vy * p.vy + 2 * B.g * (p.y - y + 0.2); if (f < 0) return -1; var T = (p.vy + Math.sqrt(f)) / B.g, A = B.air * 1.6, k = Math.max(0, top - v) / A; return (T < k ? v * T + A * T * T / 2 : v * k + A * k * k / 2 + top * (T - k)); }   // 高さ y に下りるまでに 進める長さ
      var mv = null; boxes().forEach(function (b) { if (!b.off && !b.still && (b.dx || b.dz) && b !== from && b.y1 > d && b.y1 <= h + 1) (mv = mv || []).push(b); });   // 横に動く床は 来る分だけ 広く見る。いま跳んだ床は 数えない
      for (var i = 0; i < 7; i++) { var q = a + OFF[i], sx = Math.sin(q), cz = Math.cos(q), v = clamp(p.vx * sx + p.vz * cz, -top, top), R = far(d, v); for (var l = 0.4, out = false; l <= R; l += 0.3) { var x = p.x + sx * l, z = p.z + cz * l; if (o.solidAt && o.solidAt(Math.floor(x), Math.floor(h), Math.floor(z))) break; var u = p.under(x, h, z, 40); if (u == null || u <= d) out = true; else if (l <= far(u, v) && (out || !i)) return [sx, cz]; if (mv) for (var m = 0; m < mv.length; m++) { var b = mv[m]; if (x > b.x0 - 1.6 && x < b.x1 + 1.6 && z > b.z0 - 1.6 && z < b.z1 + 1.6) return [sx, cz]; } } }
      return null;
    }
    // 石と石の 小さいすき間（体のはば より少し広いくらい）は、ふちでも 歩いて通れる
    function gap(x, z, sx, sz) { for (var l = 0.4; l < 0.95; l += 0.1) { var u = p.under(x + sx * l, p.y + 0.1, z + sz * l, 1.3); if (u != null && u > (o.dead == null ? -1e9 : o.dead) && p.y - u < 0.6) return true; } return false; }
    //  指をはなしている時：まだ床の上なら 外へ出さない。出てすぐ（0.7まで）なら もとの床へもどし、もっと先なら 着くまで進む。水の上で 行き先が無い時は 何もしない（もどる動きを じゃましない）
    function guide(wx, wz) {
      block = false; var l = Math.hypot(wx, wz), s = Math.hypot(p.vx, p.vz), held = l > 0.1, w = held ? [wx / l, wz / l] : s > 0.5 ? [p.vx / s, p.vz / s] : null, now = wet(p.x, p.z), g; if (!now && (!w || !wet(p.x + w[0] * 0.45, p.z + w[1] * 0.45))) { last = null; return null; }
      if (!held) { if (!now) { block = true; return null; } if (!last) return null; for (g = 0.2; g < 0.75; g += 0.1) if (!wet(p.x - last[0] * g, p.z - last[1] * g)) return [-last[0], -last[1]]; return shore(last[0], last[1]); }
      g = shore(w[0], w[1]); if (g) return last = g; g = now && last ? w[0] * last[0] + w[1] * last[1] : 1; if (now && last && g > -0.2 && shore(last[0], last[1])) return last; block = g > -0.2; return null;
    }
    function side(dx, dz) {
      if (!dx && !dz) return; var nx = p.x + dx, nz = p.z + dz;
      if (block && !p.on && wet(nx + Math.sign(dx) * 0.25, nz + Math.sign(dz) * 0.25)) { if (dx) p.vx = 0; else p.vz = 0; return; }
      if (o.edge && p.on && (!p.ride || o.kishi) && !early) { var u = p.under(nx + Math.sign(dx) * 0.25, p.y + 0.1, nz + Math.sign(dz) * 0.25, 40); if ((u == null || o.dead != null && u <= o.dead) && !(o.kishi && gap(nx, nz, Math.sign(dx), Math.sign(dz)))) { if (o.onEdge && o.kishi) o.onEdge(p, Math.sign(dx), Math.sign(dz)); if (dx) p.vx = 0; else p.vz = 0; return; } }
      if (!touch(nx, p.y, nz)) { p.x = nx; p.z = nz; return; }
      var top = hit.top, up = top - p.y, ok = p.on ? B.step : p.vy < 4 ? B.grab : 0; if (o.step != null && p.on) ok = o.step;
      if (up > 0 && up <= ok + EPS && !touch(nx, top + EPS, nz) && !touch(p.x, top + EPS, p.z)) { p.lift -= up; p.x = nx; p.z = nz; p.y = top; if (p.vy < 0) p.vy = 0; return; }
      if (dx) p.vx = 0; else p.vz = 0;
    }
    function sub(dt, wx, wz, held) {
      var out = 1;   // 水の上で 助けている間は、空中でも 向きが変わりやすい
      if (o.kishi && !p.on) { var gd = guide(wx, wz); if (gd) { wx = gd[0]; wz = gd[1]; if (wet(p.x, p.z)) { cut = false; out = 1.6; wx *= 1.1; wz *= 1.1; } } } else block = false;
      var sp = B.run * (o.speed || 1) * (p.on ? 1 + (B.dash - 1) * p.dash : 1), k = Math.hypot(wx, wz) > 0.02 ? (p.on ? B.acc : B.air * out) : p.on ? B.stop : B.air * 0.5, ax = wx * sp - p.vx, az = wz * sp - p.vz, l = Math.hypot(ax, az), m = Math.min(1, l ? k * dt / l : 1); p.vx += ax * m; p.vz += az * m;
      late = p.on ? B.late : Math.max(0, late - dt); early = Math.max(0, early - dt);
      if (early && late) { var vm = B.run * (o.speed || 1), vn = Math.hypot(p.vx, p.vz); if (vn > vm) { p.vx *= vm / vn; p.vz *= vm / vn; } p.vy = B.jump * (o.jump || 1); from = p.ride; p.on = false; p.ride = null; early = late = 0; cut = true; p.jumps++; last = null; if (o.kishi) guide(wx, wz); if (o.onJump) o.onJump(p); }
      if (cut && !held && p.vy > 3) { p.vy *= B.cut; cut = false; } if (p.vy <= 0) cut = false;
      p.vy = Math.max(-B.fall, p.vy - B.g * dt); side(p.vx * dt, 0); side(0, p.vz * dt);
      var ny = p.y + p.vy * dt, was_ = p.on; p.on = false; if (touch(p.x, ny, p.z)) { if (p.vy <= 0) { if (hit.top <= p.y + 0.55) { p.y = hit.top; p.on = true; p.ride = hit.b; if (!was_) { p.land = Math.min(1, -p.vy / 14); if (o.onLand) o.onLand(p, p.airT); } p.vy = 0; } else p.vy = 0; } else { p.y = Math.max(p.y, hit.low - B.h); p.vy = 0; } } else p.y = ny;
      // 下り：段を 歩いて下りる時に、いちいち宙に浮かない
      if (!p.on && was_ && p.vy <= 0 && !cut) { var u = p.under(p.x, p.y + 0.1, p.z, 1.3); if (u != null && p.y - u <= B.step + 0.05 && p.y - u > 0 && !touch(p.x, u, p.z)) { p.lift += p.y - u; p.y = u; p.vy = 0; p.on = true; p.ride = null; } }
      if (p.on) p.airT = 0; else { p.airT += dt; p.ride = null; }
    }
    // 1コマ進める。wx,wz＝行きたい向き（世界の向き、長さ 0〜1）、jump＝ボタンを押しているか
    p.step = function (dt, wx, wz, jump) {
      dt = Math.min(dt, 0.05); if (jump && !was) early = B.early; was = !!jump;
      var r = p.ride; if (r && !r.off) { if (!touch(p.x + (r.dx || 0), p.y + (r.dy || 0) + EPS, p.z + (r.dz || 0))) { p.x += r.dx || 0; p.z += r.dz || 0; } p.y += r.dy || 0; }
      boxes().forEach(function (b) { if (b.off || b === p.ride || p.x + B.w <= b.x0 || p.x - B.w >= b.x1 || p.z + B.w <= b.z0 || p.z - B.w >= b.z1 || p.y + B.h <= b.y0 || p.y >= b.y1) return; if (b.y1 - p.y < 0.7) { p.y = b.y1; return; } var l = [p.x + B.w - b.x0, b.x1 - p.x + B.w, p.z + B.w - b.z0, b.z1 - p.z + B.w], m = Math.min.apply(null, l); if (m > 0.6) return; if (m === l[0]) p.x -= m; else if (m === l[1]) p.x += m; else if (m === l[2]) p.z -= m; else p.z += m; });
      for (var n = Math.max(1, Math.ceil(dt * 60 - 0.01)), i = 0; i < n; i++) sub(dt / n, wx || 0, wz || 0, jump);
      p.speed = Math.hypot(p.vx, p.vz); if (Math.hypot(wx, wz) > 0.1) p.yaw = wrap(p.yaw + wrap(Math.atan2(-wx, -wz) - p.yaw) * (1 - Math.exp(-dt * 13)));
      p.lift *= Math.exp(-dt * 14); p.land = Math.max(0, p.land - dt * 4);
      // もどる場所：まわりも同じ高さの 動かない床に立っている時だけ おぼえる
      sT -= dt; if (sT <= 0 && p.on && (!p.ride || p.ride.still)) { sT = 0.2; var ok = [[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].every(function (d) { var u = p.under(p.x + d[0], p.y + 1.2, p.z + d[1], 2.5); return u != null && Math.abs(u - p.y) < 1.1 && (o.dead == null || u > o.dead); }) && (!o.safeAt || o.safeAt(p)); if (ok) p.safe = { x: p.x, y: p.y, z: p.z, yaw: p.yaw }; }
      if (o.dead != null && p.y < o.dead && o.onFall) o.onFall(p);
      return p;
    };
    p.put = function (x, y, z, yaw) { p.x = x; p.y = y; p.z = z; if (yaw != null) p.yaw = yaw; p.vx = p.vy = p.vz = 0; p.lift = 0; p.on = false; p.ride = null; early = late = 0; cut = block = false; last = from = null; };
    Object.defineProperty(p, 'held', { get: function () { return block; } });   // 岸のきわで 止めている（kishi）
    p.back = function () { var s = p.safe || o; p.put(s.x, s.y + 0.05, s.z, s.yaw); };
    p.hop = function (v) { p.vy = v; p.on = false; p.ride = null; cut = false; late = 0; };   // ばね
    return p;
  }

  // ---- 画面の点からのびる線が 最初に当たるブロック。from・dir＝{x,y,z}。戻り値 { x,y,z マス, nx,ny,nz 当たった面の向き, d 長さ } か null ----
  function cast(solidAt, from, dir, max) {
    var l = Math.hypot(dir.x, dir.y, dir.z) || 1, d = [dir.x / l, dir.y / l, dir.z / l], f = [from.x, from.y, from.z], c = f.map(Math.floor), s = d.map(function (v) { return v > 0 ? 1 : -1; }), dt = d.map(function (v) { return v ? Math.abs(1 / v) : 1e9; }), t = d.map(function (v, i) { return v ? (v > 0 ? c[i] + 1 - f[i] : f[i] - c[i]) * dt[i] : 1e9; }), n = [0, 0, 0], q = 0;
    if (solidAt(c[0], c[1], c[2])) return { x: c[0], y: c[1], z: c[2], nx: 0, ny: 0, nz: 0, d: 0 };
    while (q <= (max || 40)) { var i = t[0] < t[1] ? (t[0] < t[2] ? 0 : 2) : t[1] < t[2] ? 1 : 2; q = t[i]; t[i] += dt[i]; c[i] += s[i]; n = [0, 0, 0]; n[i] = -s[i]; if (q > (max || 40)) return null; if (solidAt(c[0], c[1], c[2])) return { x: c[0], y: c[1], z: c[2], nx: n[0], ny: n[1], nz: n[2], d: q }; }
    return null;
  }

  // ---- カメラ：後ろから追う。横へ歩くと ゆっくり回りこむ。右側をなでると 自分で回せる ----
  // 進む先が見えるカメラ（2026-12-27、本人「行きたい方向の映像が見えていなくて難しい」）：
  //  ・横へ歩く＝進む側へ少し回って止まる。回っても、スティックを倒し続けている間は まっすぐ進む（off＝カメラが先に回った分）
  //  ・手前へ歩く＝回さず（回すと左右が入れかわって迷う）、上から広く見て、先の地面を画面に入れる
  //  ・o.settle＝手前や横を向いて止まったら、うしろへ回りこむ秒（島は使う。家づくりは 置いている時に動くと困るので使わない）
  //  ・c.behind()＝すぐ うしろへ（コントローラーの L・R、キーの C）。aim がある間は 効かない
  function camera(cam, p, o) {
    o = o || {}; var c = { yaw: p.yaw, pitch: o.pitch || 0.42, dist: o.dist || 7.5, hold: 0, aim: null, auto: o.auto !== false, y: p.y, d: o.dist || 7.5, at: null, off: 0, mine: 0 }, mt = 0, tx = p.x, tz = p.z, ox = 0, oz = 0, ax = 0, az = 0, back = 0, up = 0, trip = 0, gy = null, sa = null, loose = 0, idle = 0, bh = 0, go = 0, rate = 0, bt = 0, sh = 0, gd = 0, fd = 3;
    // 2本指で 引く・近づける（本人 2026-12-29「もうちょっと引いてみる」）。o.zoom＝{ min, max, aim なぞの場所などで引ける上限, amin 同じく下限（無ければ 1＝寄らない）, tilt なぞの場所で 引いた分だけ上から見る割合（無ければ 0.2）, v いまの倍率 } を渡した遊びだけ。引くほど 上から見る。v は この入れ物に おぼえる（世界を作り直しても そのまま）。aim.force・at の時は 引かない。c.zaim＝その時だけの aim の上限
    var Z = o.zoom || null; if (Z && !Z.v) Z.v = 1; function pit() { var b = o.pitch || 0.42; return Z ? clamp(b + (Z.v - 1) * 0.22, Math.min(b, 0.36), Math.max(b, 0.95)) : b; }
    function near(g) { return !Z || g.force || c.zaim === 1 ? 1 : clamp(Z.v, Z.amin || 1, c.zaim || Z.aim || Z.max); }
    c.zoom = function () { return Z ? c.aim ? near(c.aim) : Z.v : 1; }; c.can = function () { return !!Z && !c.at && !(c.aim && c.aim.force) && !(c.aim && c.zaim === 1); };   // なぞの場所で 上限に止まっている時も、広げればすぐ 近づく
    c.zoomTo = function (v) { if (!Z) return; var b = pit(); Z.v = clamp(v, Z.min, Z.max); c.was = 1; if (c.mine) c.pitch = clamp(c.pitch + pit() - b, 0.1, 1.25); c.hold = 0; };   // 自分で 回した後（mine）も、引いた分だけ 上からになる
    c.base = function () { c.pitch = pit(); c.dist = (o.dist || 7.5) * (Z ? Z.v : 1); };   // いまの倍率の いつもの遠さから始める（へやを出た時など。ゆっくり引き直さない）
    if (Z && Z.v !== 1) { c.was = 1; c.pitch = pit(); c.dist = c.d = (o.dist || 7.5) * Z.v; }
    c.snap = function (yaw) { if (yaw != null) c.yaw = yaw; c.y = p.y; tx = p.x; tz = p.z; c.d = c.dist; ax = az = back = up = c.off = rate = bh = c.mine = 0; sa = null; };
    c.turn = function (dx, dy) { c.yaw = wrap(c.yaw - dx * 0.0055); c.pitch = clamp(c.pitch + dy * 0.004, -0.05, 1.25); c.hold = 2.5; bh = 0; rate = 0; mt += Math.abs(dx) + Math.abs(dy); if (mt > 24) c.mine = o.keep || 12; };   // 自分で回した向きは 保つ（本人の依頼 2026-12-28「向きが自動で戻ってしまう」）。止まっている間は 戻さず、o.keep マス歩いたら 自動にもどす
    c.behind = function () { bh = 1.6; c.hold = c.mine = 0; bt = p.yaw; };
    // スティック（右＋・下＋）を 世界の向きに
    c.dir = function (sx, sy) {
      if (Math.hypot(sx, sy) < 0.15) { sa = null; c.off = 0; go = 0; } else { var a = Math.atan2(sx, -sy); var da = wrap(a - (sa == null ? a : sa)); if (sa == null) { sa = a; loose = 0; sh = 0; } else if (Math.abs(da) > 0.6 || Math.abs(sh) > 0.4) { fd = Math.abs(da) > 0.6 ? 8 : 3; sa = a; loose = 0.8; sh = 0; } gd = Math.abs(da) > 0.3 ? Math.sign(da) : 0; go = 1; }   // 大きく倒し直した時と、小さくても 0.4秒続けて直した時だけ、画面の向きに合わせ直す（指の ゆれでは変えない）
      var y = c.yaw - c.off, s = Math.sin(y), k = Math.cos(y); return { x: k * sx + s * sy, z: -s * sx + k * sy };
    };
    // 見たい所から うしろへ、かべに当たらない長さ
    function room(x, y, z, pi, d) { var cp = Math.cos(pi), dx = Math.sin(c.yaw) * cp, dy = Math.sin(pi), dz = Math.cos(c.yaw) * cp; for (var q = 0.8; q < d; q += 0.3) if (o.solidAt(Math.floor(x + dx * q), Math.floor(y + dy * q), Math.floor(z + dz * q))) return Math.max(2.2, q - 0.45); return d; }
    c.tick = function (dt) {
      var tall = cam.aspect && cam.aspect < 0.8, mv_ = p.speed > 1.5, h = mv_ ? wrap(Math.atan2(-p.vx, -p.vz) - c.yaw) : 0, ah = Math.abs(h), aim = c.mine && !(c.aim && c.aim.force) ? null : c.aim, free = c.auto && !c.aim && !c.hold && !c.at && !c.mine, max = tall ? 1.05 : 0.7, want = 0;
      c.hold = Math.max(0, c.hold - dt); if (!c.hold) mt = 0; if (c.mine && !c.hold && mv_) c.mine = Math.max(0, c.mine - p.speed * dt); loose = Math.max(0, loose - dt); sh = go && gd ? (sh * gd < 0 ? 0 : sh) + gd * dt : 0; if (mv_ || go) { if (idle > 0.25) trip = 0; trip += p.speed * dt; } idle = mv_ || go || c.hold ? 0 : idle + dt;
      // 十字キー：押した向き＝画面の向き。押している間は カメラを回さない（縦長の画面だけは、先が見えないので 0.6秒 押し続けたら回す）。ちょんと動かした後に 止まっても、うしろへは回りこまない
      var still = IN.dp && !(tall && IN.t > 0.6), wait = 1.2;
      // 十字キー（o.settle の遊びだけ）：止まって 1.2秒たったら、画面の向きを 45度きざみに そろえる（道や床が まっすぐ上になり、矢じるしだけで渡れる）。長く歩いた後は うしろへ
      if (!IN.dp || !o.settle || mv_ || go || !free) gy = null; else if (idle > wait && gy == null) { var gq = Math.PI / 4, gb = trip > 3 && Math.abs(wrap(p.yaw - c.yaw)) > 0.9 ? p.yaw : c.yaw; trip = 0; gy = Math.round(gb / gq) * gq; }
      if (aim && !c.hold) { var ka = 1 - Math.exp(-dt * 2.6); if (c.aim.yaw != null) { var da = clamp(wrap(c.aim.yaw - c.yaw) * ka, -2.2 * dt, 2.2 * dt); c.yaw = wrap(c.yaw + da); if (go && !loose) c.off = clamp(c.off + da, -1.6, 1.6); } if (!go || loose) c.off *= Math.exp(-dt * 7); rate = 0; bh = 0; }
      else if (bh > 0) { bh -= dt; var bd = wrap(bt - c.yaw), bda = clamp(bd * (1 - Math.exp(-dt * 6)), -3 * dt, 3 * dt); c.yaw = wrap(c.yaw + bda); if (go) c.off = clamp(c.off + bda, -3.2, 3.2); else c.off = 0; rate = 0; if (Math.abs(bd) < 0.02) bh = 0; }
      else if (free) {
        if (mv_ && go && !still && ah > 0.18 && ah < 2.5) want = Math.sign(h) * Math.min(1, ah / 0.7) * 1.9 * (loose ? 0 : clamp((max - Math.abs(c.off)) / 0.25, 0, 1)); else if (gy != null) want = clamp(wrap(gy - c.yaw) * 2, -1.9, 1.9); else if (!IN.dp && o.settle && idle > o.settle && Math.abs(wrap(p.yaw - c.yaw)) > 0.9) want = clamp(wrap(p.yaw - c.yaw) * 2, -1.9, 1.9);
        rate += (want - rate) * (1 - Math.exp(-dt * 7)); c.yaw = wrap(c.yaw + rate * dt); if (go && !loose) { var om = Math.max(max, Math.abs(c.off)); c.off = clamp(c.off + rate * dt, -om, om); } else c.off *= Math.exp(-dt * fd);
      } else { c.off *= Math.exp(-dt * 8); rate = 0; }
      // 手前へ歩く時は 上から広く。横と前は 少し先を見る
      var kb = 1 - Math.exp(-dt * 4), fa = free || (c.aim || c.mine) && !c.hold && !c.at, bk = fa && mv_ && !bh ? clamp((ah - 1.3) / 0.8, 0, 1) : 0, sp = fa && mv_ ? Math.min(1, p.speed / B.run) : 0, ld = sp * (1.2 + bk * 2) * (c.aim ? 0.8 : 1); back += (bk - back) * (bk > back ? kb : 1 - Math.exp(-dt * 1.3)); ax += ((mv_ ? p.vx / p.speed : 0) * ld - ax) * kb; az += ((mv_ ? p.vz / p.speed : 0) * ld - az) * kb;
      if (!c.hold) { var kp = 1 - Math.exp(-dt * 2.6), g = c.aim || {}; c.dist += ((g.dist ? g.dist * near(g) : (o.dist || 7.5) * (Z ? Z.v : 1)) - c.dist) * kp; if (aim || !c.mine && c.was) c.pitch += ((g.pitch ? Math.max(g.pitch, Math.min(1.15, g.pitch + Math.max(0, near(g) - 1) * (Z && Z.tilt != null ? Z.tilt : 0.2))) : pit()) - c.pitch) * kp; if (c.aim) c.was = 1; else if (Math.abs(c.pitch - pit()) < 0.02) c.was = 0; }   // aim＝{ yaw, pitch, dist, x, z }：なぞの場所などで 見やすい向きへ ゆっくり寄せる
      var ky = 1 - Math.exp(-dt * (p.on || p.y < c.y ? 9 : 1.2)), kx = 1 - Math.exp(-dt * 16); c.y += (p.y - c.y) * ky; if (p.y - c.y > 2.6) c.y = p.y - 2.6; tx += (p.x - tx) * kx; tz += (p.z - tz) * kx;
      var gm = c.aim && c.aim.x != null, kf = 1 - Math.exp(-dt * 2.6); ox += ((gm ? (c.aim.x - tx) * 0.55 : 0) - ox) * kf; oz += ((gm ? (c.aim.z - tz) * 0.55 : 0) - oz) * kf;   // aim に x, z もあれば、主人公と そこの まん中あたりを見る
      var a = c.at || { x: tx + ox + ax, y: c.y + (o.up || 1.35), z: tz + oz + az }, D = c.at && c.at.d || c.dist * (tall && !c.aim ? 1.14 : 1) + back * (c.aim ? 1.6 : 2.6), pi = clamp(c.pitch + (c.at ? 0 : back * (c.aim ? 0.15 : 0.46)), -0.05, 1.3), d = D, lift = 0;
      // かべに めりこまない：うまっているマスの手前で止める。近づきすぎる時は、先に 上からのぞく
      if (o.solidAt && !c.at) { if (o.solidAt(Math.floor(a.x), Math.floor(a.y), Math.floor(a.z))) { a.x = tx + ox; a.z = tz + oz; } d = room(a.x, a.y, a.z, pi + up, D); if (free || up > 0.01) { var d0 = room(a.x, a.y, a.z, pi, D); if (d0 < D * 0.62) for (var q = 0.25; q < 0.8; q += 0.25) if (pi + q < 1.35 && room(a.x, a.y, a.z, pi + q, D) > D * 0.75) { lift = q; break; } } up += (lift - up) * (1 - Math.exp(-dt * (lift > up ? 5 : 1.6))); }
      pi += up; var cp = Math.cos(pi), dx = Math.sin(c.yaw) * cp, dy = Math.sin(pi), dz = Math.cos(c.yaw) * cp;
      c.d += (d - c.d) * (1 - Math.exp(-dt * (d < c.d ? 18 : 3))); cam.position.set(a.x + dx * c.d, a.y + dy * c.d, a.z + dz * c.d); cam.lookAt(a.x, a.y + 0.25, a.z);
    };
    return c;
  }

  // ---- 画面のスティックとボタン・キーボード・コントローラー。el＝入れ物、o＝{ on() 受けてよい時か, turn(dx,dy) 右側をなでた時, tap(x,y,e) 軽くさわった時（左側でも。スティックの丸の上は除く）, act＝「たたく」のボタンを出すか（絵を渡せば その絵。無ければ HIT）, run＝走りを使うか（p.dash = P.dash を入れる遊び）, eye＝前を見る（画面のボタンは無い。コントローラーの L・R、キーの C）, onLook() 視点の手本が出た時（声を出すなら ここで）, zoom() カメラを返す＝2本指とホイールで 引く・近づける, onHiki() 引く手本を出す時（false を返すと 後で出す） } ----
  //  視点を回せることに気づいていない子へ（本人の依頼 2026-12-28）：まだ1回も回していない端末では、歩き始めて少しすると 右側に 指の手本が出る。文字は無い。自分で回したら消えて、もう出ない（端末がおぼえる ar-look）
  //  画面のボタンは「とぶ」と「たたく」の2つまで（本人 2026-12-28。前にあった目のボタンは、分かりにくいのでなくした）
  //  走る：スティックを大きく倒したまま 0.5秒たつと P.dash が 0→1。丸が 緑になる。向きを大きく変えるか ゆるめると 歩きに もどる
  var HIT = '<svg viewBox="3.500 1 18 20" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M6.500 11.500c0-1.200.9-2 2-2h7.300c1.900 0 3.200 1.300 3.200 3.200v3.100c0 2.600-1.900 4.500-4.500 4.500h-3.300c-2.700 0-4.700-1.900-4.700-4.500z" fill="#fff"/><path d="M9.800 9.700v3.600M12.900 9.700v3.600M16 9.900v3.400M6.700 13.300h12" stroke="#2f86e8" stroke-width="1.300"/><path d="M12.700 2.300v3.200M5.600 4.700l2 2.400M19.800 4.700l-2 2.400" stroke="#ffe14d" stroke-width="2.200"/></svg>';
  // 十字キー（本人 2026-12-28「十字キーがないので、細かな操作は難しい」）：メインの冒険と同じ形。はじめは こちら。左の小さいボタンで スティックと切り替え、端末が おぼえる（ar-kata）
  //  ちょんと押す＝0.12秒ぶん ゆっくり動く（約0.4マス）、押し続けると 0.4秒で ふつうの速さ、0.9秒で走る。ななめは 2つの間を押すか、指を すべらせる（まっすぐ 54度・ななめ 36度）
  var DP = { min: 0.12, slow: 0.22, ramp: 0.2, low: 0.5, dash: 0.9, half: 0.471 }, ARR = '<svg viewBox="0 0 24 24"><path d="M12 4l9 14H3z" fill="currentColor"/></svg>', KATA = 'ar-kata';
  // 指の場所（まん中から x 右＋・y 下＋、r＝台の半分）→ 向き（右0・下 π/2、45度ごと）。まん中は 今のまま。now＝今の向き（さかい目で ふらつかないように 少し広く持つ）
  function cross(x, y, r, now) {
    if (Math.hypot(x, y) < r * 0.18) return now; var a = Math.atan2(y, x), q = Math.PI / 4;
    if (now != null) { var d = Math.round(now / q) % 2 ? Math.PI / 4 - DP.half : DP.half; if (Math.abs(wrap(a - now)) < d + 0.1) return now; }
    var c = Math.round(a / (2 * q)) * 2 * q; return wrap(Math.abs(wrap(a - c)) <= DP.half ? c : (Math.floor(a / (2 * q)) * 2 + 1) * q);
  }
  function pad(el, o) {
    var LOOK = 'ar-look', lk = { on: !!(o && o.turn), sum: 0, t: 0, el: null }; try { if (localStorage.getItem(LOOK)) lk.on = false; } catch (e) {}
    o = o || {}; if (!document.getElementById('ar-css')) { var st = document.createElement('style'); st.id = 'ar-css'; st.textContent = '.ar{position:absolute;inset:0;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}.ar[hidden]{display:none}.ar-s{position:absolute;width:132px;height:132px;margin:-66px 0 0 -66px;border-radius:50%;background:rgba(255,255,255,.3);border:4px solid rgba(255,255,255,.85);box-shadow:0 0 0 3px rgba(43,35,64,.28);pointer-events:none}.ar-s i{position:absolute;left:50%;top:50%;width:62px;height:62px;margin:-31px 0 0 -31px;border-radius:50%;background:#fff;box-shadow:0 4px 0 rgba(43,35,64,.4)}.ar-b{position:absolute;border-radius:50%;display:grid;place-items:center;border:5px solid #fff;box-shadow:0 6px 0 rgba(43,35,64,.45);color:#fff;pointer-events:none}.ar-b svg{width:62%;height:62%}.ar-b b{position:absolute;left:0;right:0;bottom:9%;text-align:center;font-size:17px;line-height:1;font-weight:800;color:#fff}.ar-a b{font-size:14px;bottom:10%}.ar-b:has(b) svg{width:52%;height:52%;margin-bottom:16%}.ar-a:has(b) svg{width:62%;height:62%;margin-bottom:20%}.ar-s span{display:none}.ar-s.dp{left:calc(108px + env(safe-area-inset-left));top:calc(100% - 112px - env(safe-area-inset-bottom));width:168px;height:168px;margin:-84px 0 0 -84px;box-sizing:border-box;background:rgba(58,47,85,.62);border-color:rgba(255,248,230,.85);box-shadow:none}.ar-s.dp span{display:block;position:absolute;width:34px;height:34px;color:#fff8e6;opacity:.85}.ar-s.dp span svg{display:block;width:100%;height:100%}.ar-s.dp span.on{color:#ffd84d;opacity:1}.ar-s [data-d=u]{left:calc(50% - 17px);top:2px}.ar-s [data-d=d]{left:calc(50% - 17px);bottom:2px;transform:rotate(180deg)}.ar-s [data-d=l]{top:calc(50% - 17px);left:2px;transform:rotate(-90deg)}.ar-s [data-d=r]{top:calc(50% - 17px);right:2px;transform:rotate(90deg)}.ar-s.dp i{left:26%;top:26%;width:48%;height:48%;margin:0;box-sizing:border-box;background:#fff8e6;border:4px solid #4a3a2a;box-shadow:0 5px 0 rgba(43,28,12,.55)}.ar-s.dp.on i{background:#ffd84d}.ar-w{position:absolute;left:calc(12px + env(safe-area-inset-left));bottom:calc(204px + env(safe-area-inset-bottom));width:46px;height:46px;box-sizing:border-box;border-radius:14px;border:3px solid rgba(255,248,230,.85);background:rgba(58,47,85,.62);color:#fff8e6;display:grid;place-items:center;pointer-events:none}.ar-w svg{width:30px;height:30px}@media (max-width:560px){.ar-s.dp{left:90px;top:calc(100% - 104px - env(safe-area-inset-bottom));width:148px;height:148px;margin:-74px 0 0 -74px}}@media (max-height:480px){.ar-s.dp{left:calc(94px + env(safe-area-inset-left));top:calc(100% - 88px - env(safe-area-inset-bottom));width:144px;height:144px;margin:-72px 0 0 -72px}.ar-w{bottom:calc(168px + env(safe-area-inset-bottom));width:42px;height:42px}}.ar-s.run{background:rgba(46,204,113,.45);border-color:#8ff0b5}.ar-s.run i,.ar-s.dp.run i{background:#2ecc71}.ar-b.on{transform:translateY(5px);box-shadow:0 1px 0 rgba(43,35,64,.45)}.ar-j{width:124px;height:124px;right:calc(26px + env(safe-area-inset-right));bottom:calc(34px + env(safe-area-inset-bottom));background:#ff8a1f}.ar-a{width:96px;height:96px;right:calc(158px + env(safe-area-inset-right));bottom:calc(22px + env(safe-area-inset-bottom));background:#2f86e8}@media (max-width:560px){.ar-j{width:96px;height:96px;right:18px;bottom:30px}.ar-a{width:76px;height:76px;right:126px}}@media (max-height:480px){.ar-j{width:98px;height:98px;bottom:18px}.ar-s{width:112px;height:112px;margin:-56px 0 0 -56px}}.ar-l{position:absolute;right:calc(20px + env(safe-area-inset-right));top:24%;width:min(40%,330px);pointer-events:none;opacity:0;transition:opacity .35s}.ar-l.on{opacity:1}body:has(.ov.qd,.tc-ov,.mi-ov) .ar-l{visibility:hidden}.ar-l svg{display:block;width:100%;overflow:visible;filter:drop-shadow(0 3px 0 rgba(43,35,64,.35))}.ar-l .yb{animation:arlook 2.4s ease-in-out infinite}@keyframes arlook{0%,8%{transform:translateX(-62px)}46%,56%{transform:translateX(62px)}94%,100%{transform:translateX(-62px)}}.ar-l.ok .yb{animation:none}.ar-l2 .y1{animation:arhk1 2s ease-in-out infinite}.ar-l2 .y2{animation:arhk2 2s ease-in-out infinite}@keyframes arhk1{0%,12%{transform:translateX(-140px)}60%,85%{transform:translateX(-46px)}100%{transform:translateX(-140px)}}@keyframes arhk2{0%,12%{transform:translateX(140px)}60%,85%{transform:translateX(46px)}100%{transform:translateX(140px)}}@media (max-height:480px){.ar-l{top:20%;right:calc(130px + env(safe-area-inset-right));width:min(28%,220px)}}'; document.head.appendChild(st); }
    var d = document.createElement('div'); d.className = 'ar'; d.innerHTML = '<div class="ar-s">' + ['u', 'l', 'r', 'd'].map(function (k) { return '<span data-d="' + k + '">' + ARR + '</span>'; }).join('') + '<i></i></div><div class="ar-w"></div>' + (o.act !== false ? '<div class="ar-b ar-a">' + (typeof o.act === 'string' ? o.act : HIT) + '<b>たたく</b></div>' : '') + '<div class="ar-b ar-j"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11l7-7 7 7M5 19l7-7 7 7"/></svg><b>とぶ</b></div>'; el.appendChild(d);
    var S = d.querySelector('.ar-s'), N = S.querySelector('i'), W = d.querySelector('.ar-w'), dr = null, pr = null, hT = 0, off_ = 9, J = d.querySelector('.ar-j'), C = d.querySelector('.ar-a'), P = { x: 0, y: 0, dash: 0, jump: false, act: false, slow: !o.run, el: d, used: false }, f = {}, key = {}, R = 58, sid = null, hx = 0, hy = 0, dT = 0, dA = 0;
    // 十字キーと スティックの切り替え（はなした時に替わる）。k＝'x' は 台を先に押していた指（新しい指を はなしたら、また効く）。ボタンの絵＝押すと出てくる方
    function kata(v, keep) { P.dp = v; S.classList.toggle('dp', v); W.innerHTML = v ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="12" cy="12" r="5" fill="currentColor"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z" fill="currentColor"/></svg>'; W.setAttribute('aria-label', v ? 'スティックに かえる' : '十字キーに かえる'); if (keep) { try { localStorage.setItem(KATA, v ? 'juji' : 'stick'); } catch (e) {} } rest(); }
    function face() { var on = dr != null; S.classList.toggle('on', on); S.querySelectorAll('span').forEach(function (e) { var k = e.dataset.d, x = on ? Math.cos(dr) : 0, y = on ? Math.sin(dr) : 0; e.classList.toggle('on', k === 'r' && x > 0.3 || k === 'l' && x < -0.3 || k === 'd' && y > 0.3 || k === 'u' && y < -0.3); }); N.style.transform = on ? 'translate(' + Math.cos(dr) * 22 + '%,' + Math.sin(dr) * 22 + '%)' : ''; }
    function press(e) { var q = S.getBoundingClientRect(), n = cross(e.clientX - q.left - q.width / 2, e.clientY - q.top - q.height / 2, q.width / 2, dr); if (n === dr) return; if (dr == null) hT = off_ < 0.2 && hT > 0.4 ? DP.slow + DP.ramp : 0; dr = pr = n; face(); }   // 歩いている途中の 押しかえ（0.2秒より短い）は、ゆっくりに もどさない
    function on() { return !d.hidden && (!o.on || o.on()); }
    function rest() { sid = null; dT = 0; S.classList.remove('run'); P.sx = P.sy = 0; dr = null; off_ = 0; if (P.dp) { S.style.left = S.style.top = ''; S.style.opacity = 1; face(); return; } N.style.transform = ''; S.style.opacity = 0.75; S.style.left = 'calc(108px + env(safe-area-inset-left))'; S.style.top = 'calc(100% - 112px - env(safe-area-inset-bottom))'; }
    function over(b, e, m) { if (!b || !b.offsetWidth) return false; var r = b.getBoundingClientRect(); return Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width / 2 + (m || 0); }
    function lit() { P.tj = P.ta = false; Object.keys(f).forEach(function (i) { if (f[i].k === 'j') P.tj = true; if (f[i].k === 'a') P.ta = true; }); J.classList.toggle('on', P.tj); if (C) C.classList.toggle('on', P.ta); }
    // 2本指で 引く・近づける。スティックやボタンの指は 数えない。左の輪（十字キーでない方）を 先に倒している時の 2本目の指も 数えない
    //  2本とも 6px いじょう、はんたいの向きへ動いて 間が 16px 変わったら始まり、その指は いったん はなしたことにする（置いたままの親指・歩く指と 見回す指を まちがえない）
    var F = {}, g2 = null; function cam2() { var c = o.zoom && o.zoom(); return c && c.can && c.can() ? c : null; }
    function ctl(e) { return over(C, e, 26) || over(J, e, 26) || over(W, e, 26) || P.dp && over(S, e, 26); }
    function pair() { var l = Object.keys(F).map(function (k) { return F[k]; }).filter(function (q) { return !q.c; }); if (l.length !== 2) return null; var a = l[0], b = l[1], r = d.getBoundingClientRect(); return !P.dp && Math.abs(a.t - b.t) > 150 && Math.min(a.x0, b.x0) - r.left < r.width * 0.45 ? null : l; }
    function apart(l) { var a = l[0], b = l[1], ax = a.x - a.bx, ay = a.y - a.by, bx = b.x - b.bx, by = b.y - b.by, m = Math.hypot(ax, ay), n = Math.hypot(bx, by); return m > 6 && n > 6 && (ax * bx + ay * by) / m / n < -0.4; }
    function wide(l) { return Math.max(30, Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y)); }
    // 2本そろった時：始まりの間と、その時の視点（引く前に 先の指で 少し回った分は、始まった時に もどす）
    function arm() { var l = pair(), c = cam2(); if (l) l.forEach(function (q) { q.bx = q.x; q.by = q.y; }); g2 = l && c ? { d: wide(l), z: c.zoom(), on: false, t: Date.now(), yaw: c.yaw, pitch: c.pitch, mine: c.mine } : null; }
    function z1(e) { if (!o.zoom) return; if (e.isPrimary) F = {}; F[e.pointerId] = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: Date.now(), c: ctl(e) }; arm(); }
    function z2(e) {
      var q = F[e.pointerId], l, c, n; if (!q) return false; q.x = e.clientX; q.y = e.clientY; if (q.c) return false; if (!g2 || !(l = pair()) || !on() || !(c = cam2())) return !!(g2 && g2.on); n = wide(l);
      if (!g2.on) { if (!c.hold) { g2.yaw = c.yaw; g2.pitch = c.pitch; g2.mine = c.mine; } if (Math.abs(n - g2.d) < 16 || !apart(l)) return false; g2.on = true; g2.d = n; if (Date.now() - g2.t < 700 && Math.abs(c.yaw - g2.yaw) < 0.6) { c.yaw = g2.yaw; c.pitch = g2.pitch; c.mine = g2.mine; } l.forEach(function (q) { up({ pointerId: q.id, type: 'cut' }); }); } c.zoomTo(g2.z * g2.d / n); hiked(); return true;
    }
    function z3(e) { if (e.type === 'cut') return; var had = F[e.pointerId]; delete F[e.pointerId]; if (had && !had.c) { g2 = null; if (o.zoom && Object.keys(F).length > 1) arm(); } }
    function wheel(e) { var c = cam2(); if (!c) return; e.preventDefault(); if (on()) c.zoomTo(c.zoom() * (1 + e.deltaY * 0.001)); }
    function down(e) {
      if (!on()) return; e.preventDefault(); z1(e); if (root.Sound && root.Sound.unlock) root.Sound.unlock(); P.used = true; var r = d.getBoundingClientRect(); var cr = P.dp && over(S, e, 26), k = over(W, e, 5) ? 'w' : over(C, e, J.offsetWidth ? 8 : 26) ? 'a' : over(J, e, 26) ? 'j' : P.dp ? cr ? 's' : 'c' : e.clientX - r.left < r.width * 0.45 && sid == null ? 's' : 'c'; f[e.pointerId] = { k: k, hub: cr || over(S, e, 0), x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: Date.now() };
      if (k === 's' && P.dp) { if (sid != null && f[sid]) f[sid].k = 'x'; sid = e.pointerId; press(e); } else if (k === 's') { sid = e.pointerId; hx = clamp(e.clientX - r.left, 96, r.width * 0.45); hy = clamp(e.clientY - r.top, 70, r.height - 96); if (over(S, e, 6)) { var q = S.getBoundingClientRect(); hx = q.left + q.width / 2 - r.left; hy = q.top + q.height / 2 - r.top; } S.style.left = hx + 'px'; S.style.top = hy + 'px'; S.style.opacity = 1; stick(e); } lit(); try { d.setPointerCapture(e.pointerId); } catch (x) {}
    }
    function stick(e) { var r = d.getBoundingClientRect(), x = e.clientX - r.left - hx, y = e.clientY - r.top - hy, l = Math.hypot(x, y), m = Math.min(1, l / R); if (l > R * 1.6) { hx += x * (1 - R * 1.6 / l); hy += y * (1 - R * 1.6 / l); S.style.left = hx + 'px'; S.style.top = hy + 'px'; } var a = l < 7 ? 0 : Math.max(0.45, m) / (l || 1); P.sx = x * a; P.sy = y * a; N.style.transform = 'translate(' + x / (l || 1) * m * R + 'px,' + y / (l || 1) * m * R + 'px)'; }   // 指が遠くへ行ったら 台もついて来る
    function move(e) { if (z2(e)) return; var q = f[e.pointerId]; if (!q) return; if (q.k === 'w' && !P.dp && sid == null && Math.hypot(e.clientX - q.x0, e.clientY - q.y0) > 16) { q.k = 's'; sid = e.pointerId; var r = d.getBoundingClientRect(); hx = clamp(q.x0 - r.left, 96, r.width * 0.45); hy = clamp(q.y0 - r.top, 70, r.height - 96); S.style.left = hx + 'px'; S.style.top = hy + 'px'; S.style.opacity = 1; } if (q.k === 's') { if (P.dp) press(e); else stick(e); } else if (q.k === 'c' && on()) { if (o.turn && Math.hypot(e.clientX - q.x0, e.clientY - q.y0) > 6) { o.turn(e.clientX - q.x, e.clientY - q.y); looked(Math.abs(e.clientX - q.x)); } } q.x = e.clientX; q.y = e.clientY; }
    function up(e) { z3(e); var q = f[e.pointerId]; if (!q) return; delete f[e.pointerId]; if (q.k === 's') { rest(); if (P.dp) Object.keys(f).some(function (i) { if (f[i].k !== 'x') return false; f[i].k = 's'; sid = +i; press({ clientX: f[i].x, clientY: f[i].y }); return true; }); } if (q.k === 'w' && e.type === 'pointerup' && over(W, e, 14)) { if (sid != null && f[sid]) f[sid].k = 'x'; kata(!P.dp, true); } if ((q.k === 'c' || q.k === 's' && !q.hub) && o.tap && e.type === 'pointerup' && Date.now() - q.t < 350 && Math.hypot(e.clientX - q.x0, e.clientY - q.y0) < 14) o.tap(e.clientX, e.clientY, e); lit(); }
    function no(e) { if (e.cancelable) e.preventDefault(); }
    // 視点の手本：指が 左右に すべる絵。歩いた時間が 5秒たまったら 7秒 見せ、まだなら 25秒 おいて また見せる
    function looked(n) { if (!lk.on) return; lk.sum += n; if (lk.sum < 120) return; lk.on = false; try { localStorage.setItem(LOOK, '1'); } catch (e) {} var e = lk.el; lk.el = null; if (e) { e.classList.add('ok'); e.classList.remove('on'); setTimeout(function () { e.remove(); }, 500); } }
    function look(dt, go) {
      if (!lk.on) return; if (!lk.el) { if (go) lk.t += dt; if (lk.t < 5) return; lk.t = 0; var e = lk.el = document.createElement('div'); e.className = 'ar-l'; e.innerHTML = '<svg viewBox="-150 -62 300 150"><g fill="none" stroke="#2b2340" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"><path d="M-112-18Q0-52 112-18M-92-46l-26 27 34 14M92-46l26 27-34 14"/></g><g fill="none" stroke="#ffe14d" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"><path d="M-112-18Q0-52 112-18M-92-46l-26 27 34 14M92-46l26 27-34 14"/></g><g class="yb"><path d="M-9 60V-4a11 11 0 0 1 22 0v28l27 7c9 2 13 9 11 18l-6 25c-2 9-9 14-18 14H3c-7 0-12-3-16-9l-24-32c-5-8 6-17 14-10z" fill="#fff" stroke="#2b2340" stroke-width="6" stroke-linejoin="round"/></g></svg>'; d.appendChild(e); setTimeout(function () { e.classList.add('on'); }, 30); if (o.onLook) o.onLook(); return; }
      lk.t += dt; if (lk.t > 7) { var x = lk.el; lk.el = null; lk.t = -20; x.classList.remove('on'); setTimeout(function () { x.remove(); }, 500); }
    }
    // 引く手本（端末で1回だけ、ar-hiki）：2本の指が よっていく絵。視点の手本が すんだ子に、歩いて 12秒たまったら 6秒だけ（ほかの指の手本 .mi-hand が出ている間は 待つ）。自分で 引いたら すぐ消える
    var HK = 'ar-hiki', hk = { on: !!o.zoom, t: 0, el: null }; try { if (localStorage.getItem(HK)) hk.on = false; } catch (e) {}
    function hiked() { if (!hk.on) return; hk.on = false; try { localStorage.setItem(HK, '1'); } catch (e) {} var e = hk.el; hk.el = null; if (e) { e.classList.remove('on'); setTimeout(function () { e.remove(); }, 500); } }
    function hiki(dt, go) {
      if (!hk.on || lk.on) return; if (hk.el) { hk.t += dt; if (hk.t > 6) hiked(); return; } if (!cam2()) return; if (go) hk.t += dt; if (hk.t < 12 || d.parentNode && d.parentNode.querySelector('.mi-hand')) return; if (o.onHiki && o.onHiki() === false) return; hk.t = 0;
      var e = hk.el = document.createElement('div'), h = '<path d="M-9 60V-4a11 11 0 0 1 22 0v28l27 7c9 2 13 9 11 18l-6 25c-2 9-9 14-18 14H3c-7 0-12-3-16-9l-24-32c-5-8 6-17 14-10z" fill="#fff" stroke="#2b2340" stroke-width="6" stroke-linejoin="round"/>', w = 'M-128-20h62M-84-40l22 20-22 20M128-20h-62M84-40l-22 20 22 20'; e.className = 'ar-l ar-l2'; e.innerHTML = '<svg viewBox="-190 -62 380 150"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="' + w + '" stroke="#2b2340" stroke-width="20"/><path d="' + w + '" stroke="#ffe14d" stroke-width="11"/></g><g class="y1">' + h + '</g><g class="y2"><g transform="scale(-1 1)">' + h + '</g></g></svg>'; d.appendChild(e); setTimeout(function () { e.classList.add('on'); }, 30);
    }
    var K = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd', ' ': 'j', z: 'j', Enter: 'j', x: 'a', q: 'cl', e: 'cr', c: 'c' };
    function kb(e) { var k = K[e.key]; if (!k || e.ctrlKey || e.metaKey || e.altKey) return; if (e.type === 'keyup') { key[k] = false; return; } if (!on() || e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; key[k] = true; e.preventDefault(); }
    function drop() { F = {}; g2 = null; f = {}; key = {}; rest(); lit(); }
    d.addEventListener('pointerdown', down); d.addEventListener('pointermove', move); d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up); if (o.zoom) d.addEventListener('wheel', wheel, { passive: false }); d.addEventListener('touchstart', no, { passive: false }); d.addEventListener('touchmove', no, { passive: false }); root.addEventListener('keydown', kb, true); root.addEventListener('keyup', kb, true); root.addEventListener('blur', drop); var ka = null; try { ka = localStorage.getItem(KATA); } catch (e) {} kata(ka !== 'stick');
    // 毎コマ：指・キー・コントローラーを合わせて x（右＋）y（下＋）jump act にする
    P.tick = function (dt) {
      var x = P.sx || 0, y = P.sy || 0, dp = false; if (P.dp) { if (dr != null || pr != null && hT < DP.min) { dp = true; hT += dt; off_ = 0; var dm = DP.low + (1 - DP.low) * clamp((hT - DP.slow) / DP.ramp, 0, 1); x = Math.cos(pr) * dm; y = Math.sin(pr) * dm; } else { off_ += dt; pr = null; } }
      var j = P.tj, a = P.ta, cx = (key.cr ? 1 : 0) - (key.cl ? 1 : 0); x += (key.r ? 1 : 0) - (key.l ? 1 : 0); y += (key.d ? 1 : 0) - (key.u ? 1 : 0); if (key.j) j = true; if (key.a) a = true;
      var kk = !!key.c, l = navigator.getGamepads ? navigator.getGamepads() : []; for (var i = 0; i < l.length; i++) { var g = l[i]; if (!g || !g.connected) continue; var v = function (n) { return g.buttons[n] && g.buttons[n].pressed; }, z = function (n) { var q = g.axes[n] || 0; return Math.abs(q) < 0.22 ? 0 : q; }; x += z(0) + (v(15) ? 1 : 0) - (v(14) ? 1 : 0); y += z(1) + (v(13) ? 1 : 0) - (v(12) ? 1 : 0); if (v(0) || v(1)) j = true; if (v(2) || v(3)) a = true; if (v(4) || v(5) || v(11)) kk = true; cx += z(2); }   // L・R・右スティックを押す＝前を見る
      if (!on()) { P.x = P.y = P.dash = 0; S.classList.remove('run'); P.jump = P.act = false; pr = null; if (sid != null || Object.keys(f).length) drop(); return P; }
      var m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } if (m > 0.1) { IN.dp = dp; IN.t = dp ? hT : 0; } if (m > 0.1 || j) P.used = true; P.x = x; P.y = y;
      if (m > 0.92) { var da = Math.atan2(y, x); if (Math.abs(wrap(da - dA)) > 0.9) dT = 0; dA = dT ? dA + wrap(da - dA) * Math.min(1, dt * 6) : da; dT += dt; } else dT = 0; P.dash = clamp((dT - (dp ? DP.dash - DP.slow - DP.ramp : 0.5)) / 0.35, 0, 1); S.classList.toggle('run', P.dash > 0 && !P.slow);   // P.slow＝走らせない時（なぞの場所など）に true。はじめは o.run が無ければ true（走りを使わない遊びで、色だけ変わらないように）
      P.jump = !!j; P.act = !!a; if (cx && o.turn) { o.turn(cx * dt * 420, 0); looked(Math.abs(cx) * dt * 420); } look(dt, m > 0.3); hiki(dt, m > 0.3); if (kk && !P.kk && o.eye) o.eye(); P.kk = kk; return P;
    };
    P.show = function (v) { d.hidden = !v; if (!v) drop(); };
    P.close = function () { d.remove(); root.removeEventListener('keydown', kb, true); root.removeEventListener('keyup', kb, true); root.removeEventListener('blur', drop); };
    return P;
  }

  // ---- 歩く人：asobu/aruku/w_*.glb（体・腕・足に分かれた物。作り方は walk.py）を動かす。parts＝{ body, armR, armL, legR, legL }（それぞれ { g 形, m 行列 }）----
  var PIV = { armR: [-0.135, 0.455], armL: [0.135, 0.455], legR: [-0.101, 0.25], legL: [0.101, 0.25] };
  function hito(T3, parts, mat, o) {
    o = o || {}; var H = { root: new T3.Group(), n: new T3.Group(), joy: 0, wave: 0 }, q = {}, ph = 0, t = 0, SC = o.scale || 1.8; H.n.scale.setScalar(SC); H.root.add(H.n);
    ['body', 'armR', 'armL', 'legR', 'legL'].forEach(function (k) { if (!parts[k]) return; var m = new T3.Mesh(parts[k].g, mat), g = new T3.Group(), v = PIV[k]; m.applyMatrix4(parts[k].m); g.add(m); if (v) g.position.set(v[0], v[1], 0); H.n.add(g); q[k] = g; }); H.q = q;
    // still＝動きをひかえめに
    H.tick = function (p, dt, still) {
      t += dt; var r = clamp(p.speed / B.run, 0, 1.2), fast = clamp((p.speed / B.run - 1.05) / 0.28, 0, 1), air = !p.on && p.airT > 0.06; ph += p.speed * dt * 2.35; H.joy = Math.max(0, H.joy - dt); var sw = air ? 0 : Math.sin(ph) * r, k = 1 - Math.exp(-dt * 18), leg = air ? (p.vy > 0 ? 0.55 : 0.2) : 0, up = H.joy > 0 ? 2.7 : air ? (p.vy > 0 ? 2.3 : 1.7) : 0;
      function to(g, x, z) { if (!g) return; g.rotation.x += (x - g.rotation.x) * k; g.rotation.z += ((z || 0) - g.rotation.z) * k; }
      to(q.legR, sw * 0.95 - leg); to(q.legL, -sw * 0.95 + leg * 0.8); to(q.armR, up ? -up : -sw * 1.0, up ? -0.25 : -0.1 * r); to(q.armL, up ? -up : sw * 1.0, up ? 0.25 : 0.1 * r);
      if (q.body) { q.body.rotation.x += ((air ? 0 : r * 0.12 + fast * 0.16) - q.body.rotation.x) * k; q.body.rotation.y = still ? 0 : -sw * 0.09; }
      var sq = still ? 0 : p.land * 0.22, br = still || r > 0.1 ? 0 : Math.sin(t * 2.4) * 0.008; H.n.scale.set(SC * (1 + sq * 0.6), SC * (1 - sq + br), SC * (1 + sq * 0.6)); H.n.position.y = air || still ? 0 : Math.abs(Math.sin(ph)) * 0.07 * r;
      H.root.position.set(p.x, p.y + p.lift, p.z); H.root.rotation.y = p.yaw + Math.PI;
    };
    return H;
  }

  // ---- ブロックの土地を 1つの網目に：at(x,y,z)→色（#rrggbb か [r,g,b] 0〜1）か null。見える面だけ作り、すみを暗くする（影の計算なしで立体に見える）----
  //  solid（無ければ at と同じ）＝となりをかくすか。面ごとの色を変えるなら face(色, 向き 0上 1下 2〜5横, x,y,z)→[r,g,b]
  function land(T3, o) {
    var P = [], N = [], C = [], I = [], col = {}, tc = new T3.Color(), S = o.solid || function (x, y, z) { return o.at(x, y, z) != null; }, x, y, z;
    function rgb(c) { if (typeof c !== 'string') return c; return col[c] || (tc.set(c), col[c] = [tc.r, tc.g, tc.b]); }
    var FC = [[0, 1, 0, [1, 0, 0], [0, 0, -1]], [0, -1, 0, [1, 0, 0], [0, 0, 1]], [1, 0, 0, [0, 0, -1], [0, 1, 0]], [-1, 0, 0, [0, 0, 1], [0, 1, 0]], [0, 0, 1, [1, 0, 0], [0, 1, 0]], [0, 0, -1, [-1, 0, 0], [0, 1, 0]]], SG = [[-1, -1], [1, -1], [1, 1], [-1, 1]], DK = [0.56, 0.72, 0.86, 1];
    for (y = o.y0; y < o.y1; y++) for (z = o.z0; z < o.z1; z++) for (x = o.x0; x < o.x1; x++) {
      var c = o.at(x, y, z); if (c == null) continue;
      for (var f = 0; f < 6; f++) {
        var d = FC[f], a = x + d[0], b = y + d[1], e = z + d[2]; if (S(a, b, e) || f === 1 && o.nobottom !== false) continue; var u = d[3], v = d[4], n = P.length / 3, ao = [], k = rgb(c); if (o.face) k = o.face(k, f, x, y, z);
        for (var i = 0; i < 4; i++) { var s = SG[i], s1 = S(a + u[0] * s[0], b + u[1] * s[0], e + u[2] * s[0]), s2 = S(a + v[0] * s[1], b + v[1] * s[1], e + v[2] * s[1]), s3 = S(a + u[0] * s[0] + v[0] * s[1], b + u[1] * s[0] + v[1] * s[1], e + u[2] * s[0] + v[2] * s[1]), g = s1 && s2 ? 0 : 3 - (s1 ? 1 : 0) - (s2 ? 1 : 0) - (s3 ? 1 : 0); ao.push(g); P.push(x + 0.5 + (d[0] + u[0] * s[0] + v[0] * s[1]) / 2, y + 0.5 + (d[1] + u[1] * s[0] + v[1] * s[1]) / 2, z + 0.5 + (d[2] + u[2] * s[0] + v[2] * s[1]) / 2); N.push(d[0], d[1], d[2]); C.push(k[0] * DK[g], k[1] * DK[g], k[2] * DK[g]); }
        if (ao[0] + ao[2] >= ao[1] + ao[3]) I.push(n, n + 1, n + 2, n, n + 2, n + 3); else I.push(n + 1, n + 2, n + 3, n + 1, n + 3, n);
      }
    }
    var G = new T3.BufferGeometry(); G.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); G.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); G.setIndex(I); G.computeBoundingSphere(); return G;
  }

  // ---- 絵を出す所（ゲームセンターの外で使う時）：古い iPad 向けに 細かさの上限を付け、重い時は自動で下げる ----
  function stage(canvas, o) {
    o = o || {}; var T3 = root.GM_THREE.THREE, own = !o.ren, ren = o.ren || new T3.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }), V = { T3: T3, ren: ren, scene: o.scene || new T3.Scene(), cam: o.camera || new T3.PerspectiveCamera(o.fov || 55, 1, 0.2, o.far || 260), lv: 0 }, RT = o.ratio || [1.5, 1.15, 0.85], slow = 0; if (own) ren.setClearColor(0, 0);   // ren・scene・camera は 使う側の物を渡してもよい（その時は、細かさの調整も捨てるのも 使う側がする）
    V.mat = new T3.MeshLambertMaterial({ vertexColors: true }); V.hemi = new T3.HemisphereLight('#ffffff', '#c9c0b0', 2.7); V.sun = new T3.DirectionalLight('#fff2dd', 2.4); V.sun.position.set(-0.5, 1, 0.6); V.scene.add(V.hemi, V.sun);
    V.size = function () { var w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; if (own) { ren.setPixelRatio(Math.min(root.devicePixelRatio || 1, RT[V.lv])); ren.setSize(w, h, false); } V.cam.aspect = w / h; V.cam.updateProjectionMatrix(); };
    V.draw = function (dt) { if (own) slow = dt > 0.027 ? slow + 1 : Math.max(0, slow - 0.5); if (own && slow > 45 && V.lv < RT.length - 1) { V.lv++; slow = 0; V.size(); if (o.onLevel) o.onLevel(V.lv); } ren.render(V.scene, V.cam); };
    V.load = function (url) { return new Promise(function (ok, ng) { new root.GM_THREE.GLTFLoader().load(url, function (g) { var r = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(function (m) { if (m.isMesh) r[m.name] = { g: m.geometry, m: m.matrixWorld.clone() }; }); ok(r); }, null, ng); }); };
    V.ray = function (px, py) { var r = canvas.getBoundingClientRect(), a = new T3.Raycaster(); a.setFromCamera(new T3.Vector2((px - r.left) / r.width * 2 - 1, 1 - (py - r.top) / r.height * 2), V.cam); return { from: a.ray.origin, dir: a.ray.direction }; };
    V.close = function () { root.removeEventListener('resize', V.size); V.scene.remove(V.hemi, V.sun); V.mat.dispose(); if (!own) return; V.scene.traverse(function (m) { if (m.geometry) m.geometry.dispose(); }); ren.dispose(); if (ren.forceContextLoss) ren.forceContextLoss(); }; root.addEventListener('resize', V.size); V.size(); return V;
  }
  // ---- 足もとの丸い影：真下の床に置く。跳んだ時に どこへ下りるか分かる ----
  function shade(T3, p) {
    var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 6, 32, 32, 31); g.addColorStop(0, 'rgba(25,18,50,.62)'); g.addColorStop(0.75, 'rgba(25,18,50,.42)'); g.addColorStop(1, 'rgba(25,18,50,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    var t = new T3.CanvasTexture(c), a = new T3.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), q = new T3.PlaneGeometry(1, 1), m = new T3.Mesh(q, a); q.rotateX(-Math.PI / 2);
    return { m: m, tick: function () { var u = p.under(p.x, p.y + 0.1, p.z); m.visible = u != null; if (u == null) return; var d = p.y - u, s = 1.35 - Math.min(0.5, d * 0.09); m.position.set(p.x, u + 0.03, p.z); m.scale.set(s, 1, s); }, close: function () { t.dispose(); a.dispose(); q.dispose(); } };
  }
  // まとめて作る：{ canvas, el（ボタンの入れ物）, solidAt / groundAt / boxes, x,y,z,yaw, dead, onFall, who＝歩く人の部品, …}。遊びの側は毎コマ step(dt)→自分の処理→draw(dt)
  function make(o) {
    if (o.start) { o.x = o.start[0]; o.y = o.start[1]; o.z = o.start[2]; } var V = stage(o.canvas, o), p = mover(o), c = camera(V.cam, p, o), P = pad(o.el || o.canvas.parentNode, { on: o.on, act: o.act, run: true, eye: function () { c.behind(); }, tap: o.onTap || o.tap, turn: function (x, y) { c.turn(x, y); }, zoom: o.zoom ? function () { return c; } : null, onHiki: o.onHiki }), h = o.who ? hito(V.T3, o.who, V.mat, o) : null, sh = shade(V.T3, p); if (h) V.scene.add(h.root); V.scene.add(sh.m);
    return { scene: V.scene, camera: V.cam, ren: V.ren, stage: V, player: p, cam: c, pad: P, hito: h, step: function (dt) { P.tick(dt); p.dash = P.slow ? 0 : P.dash; var d = c.dir(P.x, P.y); p.step(dt, d.x, d.z, P.jump); c.tick(dt, P.x); if (h) h.tick(p, dt, o.still); sh.tick(); return P; }, draw: V.draw, ray: function (x, y, max) { var r = V.ray(x, y); return o.solidAt ? cast(o.solidAt, r.from, r.dir, max) : r; }, close: function () { P.close(); if (h) V.scene.remove(h.root); if (sh) { V.scene.remove(sh.m); sh.close(); } V.close(); } };
  }

  // ---- だれにでも 同じ助け（本人 12-29「ゲームの中身は 全員同じ。変えるのは 問題だけ」）。年齢では 分けず、近い所で 2回つづけて 落ちた・ぶつかった時と、長く（2分）進めない時だけ、やさしい形に ゆっくり変わる ----
  // hit(x,z)＝落ちた・ぶつかった、ok()＝先へ進んだ（もとの形へ もどす。落ちずに 90秒たっても もどる。1度 助けた子には、つぎは 1回で出す）、tick(dt, 進んでいない秒)、r(ふつうの値, 助けの値)＝いまの値、v＝助けの強さ 0〜1
  function tasuke() {
    var l = [], t = 0, n = 2, up = 0, T = { v: 0, on: false };
    function go() { T.on = true; up = t + 90; n = 1; l = []; }
    T.hit = function (x, z) { l = l.filter(function (q) { return t - q[2] < 90 && Math.hypot(q[0] - x, q[1] - z) < 14; }); l.push([x, z, t]); if (l.length >= n) go(); };
    T.ok = function () { l = []; T.on = false; };
    T.tick = function (dt, idle) { t += dt; if (idle > 120) { if (!T.on) go(); } else if (T.on && t > up) T.on = false; T.v = T.on ? Math.min(1, T.v + dt / 1.2) : Math.max(0, T.v - dt / 1.2); return T.v; };
    T.r = function (a, b) { return a + (b - a) * T.v; };
    return T;
  }
  root.Aruku3D = { tasuke: tasuke, IN: IN, cross: cross, B: B, PIV: PIV, mover: mover, cast: cast, camera: camera, pad: pad, hito: hito, land: land, shade: shade, stage: stage, make: make, wrap: wrap };
})(typeof window !== 'undefined' ? window : globalThis);
