// 歩く敵の動き（見た目と 遊びの決まりは 入れない）。3Dの島（mini/shima_teki.js）と 自分の家の外の世界が使う。計算だけで three.js なしでも動く（test/teki3d.js）
//  T = Teki3D.make({ top(x, z)→地面の高さ（行けない所は null）, onTouch(e, p), onStomp(e, p), onPoke(e, p) とげの上に下りた, onDash(e) 走り出す前, onHit(e) 壁や ふちで目を回した, rnd })
//  e = T.add({ id, m 見た目（three.js の物なら何でも。無くてもよい）, x, z, r うろつく半径, move, sp 速さ, w 半分のはば, h 高さ, see 気づく遠さ, beat, pat, spike(e, 0〜1) })
//   move：aruku＝うろうろ、hane＝はねて進む、tosshin＝見つけると まっすぐ走り、ぶつかると目を回す、toge＝pat（1＝とげが出る、0＝ひっこむ）を beat 秒ずつ くり返す、jitto＝動かない（こちらで x,z を動かす）
//  毎コマ T.tick(dt, p, calm)。p＝aruku3d の体（x,y,z,vy,on）、calm＝なぞを解いている時など、うろつくだけで おそわない
//  T.ko(e, 終わったら)＝目がバッテンで たおれて消える、T.push(e, p)＝人を 軽くはねかえす、T.remove(e)。場所は e.x e.y e.z e.yaw だけで持つ（ほかの端末へも そのまま送れる）
(function (root) {
  'use strict';
  function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function make(o) {
    var L = [], T = { list: L, far: o.far || 30 }, rnd = o.rnd || Math.random, W = o.pw || 0.3;
    function g(x, z) { var h = o.top(x, z); return h == null ? null : h; }
    // そこへ進めるか：足もとの4すみが、いまの高さと 1段まで
    function can(e, x, z, dash) { for (var i = 0; i < 4; i++) { var h = g(x + (i & 1 ? 1 : -1) * e.w * 0.8, z + (i & 2 ? 1 : -1) * e.w * 0.8); if (h == null || h - e.gy > (dash ? 0.6 : 1.05) || e.gy - h > 1.05) return false; } return true; }
    function set(e, s, t) { e.st = s; e.t = t; }
    T.add = function (q) {
      var e = Object.assign({ move: 'aruku', r: 2.5, sp: 1.4, w: 0.55, h: 1.1, see: 6.5, yaw: 0, beat: 0.75, pat: [1, 1, 0, 0] }, q); e.hx = e.x; e.hz = e.z; e.gy = g(e.x, e.z) || 0; e.y = e.gy; e.up = 0; e.vy = 0; e.u = rnd() * 6; e.b = 0; e.out = 0; e.cool = 0; e.tx = e.x; e.tz = e.z; set(e, 'wait', rnd() * 1.5); L.push(e); return e;
    };
    T.remove = function (e) { var i = L.indexOf(e); if (i >= 0) L.splice(i, 1); };
    T.ko = function (e, end) { set(e, 'ko', 0); e.end = end; };
    T.dizzy = function (e, sec) { set(e, 'dizzy', sec || 3); };
    // 人を はねかえす。落ちる方へは 押さない
    T.push = function (e, p, v) {
      var dx = p.x - e.x, dz = p.z - e.z, l = Math.hypot(dx, dz) || 1, k; dx /= l; dz /= l; e.cool = 1.1; p.hop(5.2);
      for (k = 0; k < 8; k++) { var a = (k & 1 ? -1 : 1) * Math.ceil(k / 2) * 0.8, x = dx * Math.cos(a) - dz * Math.sin(a), z = dx * Math.sin(a) + dz * Math.cos(a), h = g(p.x + x * 2.2, p.z + z * 2.2); if (h != null && Math.abs(h - p.y) < 1.8) { p.vx = x * (v || 6.5); p.vz = z * (v || 6.5); return; } } p.vx = p.vz = 0;
    };
    function turn(e, a, dt) { e.yaw = wrap(e.yaw + wrap(a - e.yaw) * (1 - Math.exp(-dt * 7))); }
    function go(e, dt, sp) {   // tx,tz へ進む。着いたか ふさがったら false
      var dx = e.tx - e.x, dz = e.tz - e.z, l = Math.hypot(dx, dz); if (l < 0.15) return false; var s = Math.min(l, sp * dt), x = e.x + dx / l * s, z = e.z + dz / l * s; turn(e, Math.atan2(-dx, -dz), dt); if (!can(e, x, z)) return false; e.x = x; e.z = z; return true;
    }
    function roam(e, dt) {
      var hop = e.move === 'hane'; e.t -= dt;
      if (e.st === 'wait') { if (e.t > 0) return; for (var i = 0; i < 6; i++) { var a = rnd() * 6.283, d = Math.sqrt(rnd()) * e.r, x = e.hx + Math.cos(a) * d, z = e.hz + Math.sin(a) * d; if (hop) { var f = Math.min(1, 1.9 / (Math.hypot(x - e.x, z - e.z) || 1)); x = e.x + (x - e.x) * f; z = e.z + (z - e.z) * f; } if (can(e, x, z)) { e.tx = x; e.tz = z; set(e, 'walk', 4); if (hop) e.vy = 6.2; return; } } e.tx = e.hx; e.tz = e.hz; set(e, 'walk', 2); return; }
      if (hop) { go(e, dt, e.sp * 2.4); if (e.up <= 0 && e.vy <= 0) set(e, 'wait', 0.5 + rnd() * 0.8); } else if (!go(e, dt, e.sp) || e.t < 0) set(e, 'wait', 0.6 + rnd() * 1.4);
    }
    function dash(e, dt, p, d, calm) {
      e.t -= dt;
      if (e.st === 'dizzy') { if (e.t < 0) set(e, 'wait', 0.8); return; }
      if (e.st === 'look') { turn(e, Math.atan2(e.x - p.x, e.z - p.z), dt * 1.4); if (e.t < 0.3 && !e.aim) e.aim = [p.x - e.x, p.z - e.z]; if (e.t < 0) { var l = Math.hypot(e.aim[0], e.aim[1]) || 1; e.dx = e.aim[0] / l; e.dz = e.aim[1] / l; e.aim = null; e.yaw = Math.atan2(-e.dx, -e.dz); set(e, 'run', 1.15); } return; }
      if (e.st === 'run') { var v = e.sp * 4.6 * dt, x = e.x + e.dx * v, z = e.z + e.dz * v; if (e.t < 0 || !can(e, x, z, true)) { set(e, 'dizzy', e.stun || 3.2); if (o.onHit) o.onHit(e); return; } e.x = x; e.z = z; return; }
      if (!calm && d < e.see && Math.hypot(p.x - e.hx, p.z - e.hz) < e.r + e.see * 0.7 && Math.abs(p.y - e.y) < 1.6 && e.cool <= 0) { set(e, 'look', e.wait || 0.95); if (o.onDash) o.onDash(e); return; }
      roam(e, dt);
    }
    function look(e, dt) {   // 見た目：ぷにっと のびちぢみ・ふらふら・たおれる
      var m = e.m, s = 1, tilt = 0, k; if (!m) return; e.u += dt;
      if (e.st === 'walk' && e.move !== 'hane') { k = Math.abs(Math.sin(e.u * 7)); s = 1 + k * 0.07; tilt = o.still ? 0 : Math.sin(e.u * 7) * 0.06; } else if (e.st === 'look') s = 0.86 + Math.sin(e.u * 40) * (o.still ? 0 : 0.025); else if (e.st === 'dizzy') { tilt = o.still ? 0 : Math.sin(e.u * 5) * 0.16; s = 0.92; } else if (e.st === 'run') s = 0.94; else s = 1 + Math.sin(e.u * 2.4) * 0.025;
      if (e.up > 0) s = 1.08; var z = e.size || 1, q = 1 / Math.sqrt(s);
      if (e.st === 'ko') { k = Math.min(1, e.t / 0.28); s = 1 - 0.35 * Math.sin(k * 3.14); q = 1 / Math.sqrt(s); tilt = k * 1.45; if (e.t > 0.85) { var c = Math.max(0.01, 1 - (e.t - 0.85) / 0.3); s *= c; q *= c; } }
      m.position.set(e.x, e.y + (e.st === 'ko' ? Math.sin(Math.min(1, e.t / 0.28) * 1.45) * e.w * z * 0.9 : 0), e.z); m.rotation.set(0, e.yaw + (e.face == null ? Math.PI : e.face), tilt); m.scale.set(z * q, z * s, z * q);
    }
    T.tick = function (dt, p, calm) {
      for (var i = L.length - 1; i >= 0; i--) {
        var e = L[i], dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz); e.near = d; if (e.m) e.m.visible = d < T.far; if (d > T.far && e.st !== 'ko') continue; e.cool = Math.max(0, e.cool - dt);
        if (e.st === 'ko') { e.t += dt; look(e, dt); if (e.t > 1.15) { T.remove(e); if (e.end) e.end(e); } continue; }
        if (e.move === 'toge') { e.b += dt / e.beat; var n = e.pat.length, now = e.pat[Math.floor(e.b) % n], nx = e.pat[Math.floor(e.b + 0.45) % n]; e.out += ((now ? 1 : 0) - e.out) * (1 - Math.exp(-dt * 16)); e.warn = !now && !!nx; if (e.spike) e.spike(e, e.out); if (!now) { if (e.st === 'walk') set(e, 'wait', 0.4); e.t -= dt; } else roam(e, dt); }
        else if (e.move === 'tosshin') dash(e, dt, p, d, calm); else if (e.move !== 'jitto') roam(e, dt);
        // 高さ：段は なめらかに。はねる時は 上がって下りる
        var h = g(e.x, e.z); if (h != null) e.gy = h; if (e.vy > 0 || e.up > 0) { e.up += e.vy * dt; e.vy -= 17 * dt; if (e.up <= 0 && e.vy < 0) { e.up = 0; e.vy = 0; } } var y = e.gy + e.up; e.y += (y - e.y) * (e.up > 0 ? 1 : 1 - Math.exp(-dt * 14)); look(e, dt);
        // ふれた：上から下りてきた＝ふんだ、それ以外＝ぶつかった
        if (e.cool > 0 || e.off) continue; var z = e.size || 1, R = e.w * z + W;
        if (p.vy < -0.5 && d < R + 0.18 && p.y > e.y + e.h * z * 0.42 && p.y < e.y + e.h * z + 0.25) { e.cool = 0.35; if (e.move === 'toge' && e.out > 0.5) { if (o.onPoke) o.onPoke(e, p); } else if (o.onStomp) o.onStomp(e, p); }
        else if (d < R - 0.05 && p.y < e.y + e.h * z * 0.6 && p.y > e.y - 0.6 && e.st !== 'dizzy') { e.cool = 1.1; if (o.onTouch) o.onTouch(e, p); }
      }
    };
    return T;
  }
  root.Teki3D = { make: make };
})(typeof window === 'undefined' ? globalThis : window);
