// ボウリングの計算（物理）。画面を知らない。大きさは three.js と同じ向き（+Y が上、投げる先は -Z）。数字は B だけで変える
(function (root) {
  'use strict';
  var B = {
    lane: 2.2, gut: 0.95, head: -34, gap: 1.15, end: -39.4,        // レーンの半分の幅、みぞの幅、1番ピンの場所、ピンの間、奥のはし
    r: 0.58, big: 0.8, mass: 6.2, pinMass: 1.1, g: 34,            // ボール（光るボールは大きい）、重さ、重力
    v: [20, 34], ang: 0.085, curve: 5.2, push: 7,                           // 投げる速さ（弱〜強）、角度の限り（ラジアン）、曲がりの強さ
    pin: { w: 0.44, h: 1.06, top: 0.36, th: 0.5, c: 0.75 }, f: [0.35, 0.12, 0.5, 0.5]                 // ピンの当たり：体の箱と頭の箱
  };
  B.spots = (function () { var l = []; for (var r = 0; r < 4; r++) for (var i = 0; i <= r; i++) l.push([(i - r / 2) * B.gap, B.head - r * B.gap * 0.866]); return l; })();
  // 面ごとの ちがい：ピンの ならび（10本。[横（間 gap の何こ分か）, 列]）と、すべりやすさ・重力。ならびの間は どれも1本分より広い
  var MEN = [
    { at: null, g: 34, f: [0.35, 0.1, 0.12, 0.5] },
    { at: [[0, 0], [-0.5, 1], [0.5, 1], [-1.5, 2], [-0.5, 2], [0.5, 2], [1.5, 2], [-0.5, 3], [0.5, 3], [0, 4]], g: 34, f: [0.1, 0.1, 0.06, 0.6] },          // こおり：ひし形。ピンが よくすべって 次のピンに当たる
    { at: [[-0.5, 0], [0.5, 0], [-1, 1], [0, 1], [1, 1], [-1.5, 2], [-0.5, 2], [0.5, 2], [1.5, 2], [0, 3]], g: 34, f: [0.25, 0.1, 0.1, 0.6] },              // おかし：横に ひろい形（ピンも よくはねる）
    { at: [[0, 0], [-0.95, 0.5], [0.95, 0.5], [-1.5, 1.5], [1.5, 1.5], [0, 1.6], [-1.3, 2.7], [1.3, 2.7], [-0.5, 3.4], [0.5, 3.4]], g: 11, f: [0.3, 0.3, 0.1, 0.75] }   // うちゅう：輪。ふわっと とぶ
  ], TRI = B.spots.map(function (p) { return p.slice(); });
  function make(CN) {
    var W = new CN.World({ gravity: new CN.Vec3(0, -B.g, 0) }), mF = new CN.Material('f'), mP = new CN.Material('p'), mB = new CN.Material('b'), mW = new CN.Material('w');
    W.solver.iterations = 12; W.allowSleep = true; W.defaultContactMaterial.friction = 0.3;
    var cm = [[mF, mP, B.f[0], 0.1], [mP, mP, B.f[1], B.f[2]], [mB, mP, 0.1, B.f[3]], [mF, mB, 0.05, 0.0], [mW, mB, 0, 0.75], [mW, mP, 0.2, 0.25]].map(function (c) { var m = new CN.ContactMaterial(c[0], c[1], { friction: c[2], restitution: c[3] }); W.addContactMaterial(m); return m; });
    function fix(x, y, z, a, b, c, m) { var o = new CN.Body({ mass: 0, material: m }); o.addShape(new CN.Box(new CN.Vec3(a / 2, b / 2, c / 2))); o.position.set(x, y, z); W.addBody(o); return o; }
    var mid = (6 + B.end) / 2, len = 6 - B.end + 2, wx = B.lane + B.gut;
    fix(0, -0.5, mid, B.lane * 2, 1, len, mF);                                                                  // レーン
    [-1, 1].forEach(function (s) { fix(s * (B.lane + B.gut / 2), -1.05, mid, B.gut, 1, len, mF); fix(s * (wx + 0.5), 1.4, mid, 1, 5, len, mW); });   // みぞと、外のかべ
    fix(0, -3, B.end - 3, wx * 2, 1, 6, mF); fix(0, 2, B.end - 4.6, wx * 2 + 2, 8, 1, mW);                          // ピンの奥の くぼみ
    var bump = [-1, 1].map(function (s) { return fix(s * (B.lane + 0.25), 0.2, mid + 3.5, 0.5, 1.1, len - 7, mW); });   // ガターを ふさぐ かべ（ピンの手前まで）
    var ball = new CN.Body({ mass: B.mass, material: mB, linearDamping: 0.01, angularDamping: 0.05 }), ballS = new CN.Sphere(B.r); ball.addShape(ballS); W.addBody(ball); ball.allowSleep = false;
    var P = B.pin, pins = B.spots.map(function (p, i) {
      var b = new CN.Body({ mass: B.pinMass, material: mP, linearDamping: 0.08, angularDamping: 0.12 }), c = B.pin.c;                    // 重さの中心の高さ
      b.addShape(new CN.Box(new CN.Vec3(P.w / 2, P.h / 2, P.w / 2)), new CN.Vec3(0, P.h / 2 - c, 0)); b.addShape(new CN.Box(new CN.Vec3(P.top / 2, P.th / 2, P.top / 2)), new CN.Vec3(0, P.h + P.th / 2 - c, 0));
      b.sleepSpeedLimit = 0.25; b.sleepTimeLimit = 0.25; b.c = c; b.id2 = i; W.addBody(b); return b;
    });
    var G = { B: B, ball: ball, pins: pins, up: [], hit: false, t: 0, state: 'aim', hits: [], bumper: true, size: B.r };
    pins.forEach(function (b) { b.addEventListener('collide', function (e) { if (G.state !== 'roll') return; var v = Math.abs(e.contact.getImpactVelocityAlongNormal()); if (v > 1.5) G.hits.push([v, b.position.x, b.position.y, b.position.z, e.body === ball]); if (!G.hit && e.body === ball) { G.hit = true; G.th = G.t; } }); });
    function stand(b) { var p = B.spots[b.id2]; b.position.set(p[0], b.c, p[1]); b.quaternion.set(0, 0, 0, 1); b.velocity.setZero(); b.angularVelocity.setZero(); b.wakeUp(); b.sleep(); }
    G.men = function (i) { var m = MEN[i] || MEN[0]; B.spots.forEach(function (p, k) { p[0] = m.at ? m.at[k][0] * B.gap : TRI[k][0]; p[1] = m.at ? B.head - m.at[k][1] * B.gap * 0.866 : TRI[k][1]; }); W.gravity.set(0, -m.g, 0); cm[0].friction = m.f[0]; cm[0].restitution = m.f[1]; cm[1].friction = m.f[2]; cm[1].restitution = m.f[3]; G.rack(); };
    function away(b) { b.position.set((b.id2 - 5) * 2, -60, 40); b.velocity.setZero(); b.angularVelocity.setZero(); b.sleep(); }
    // 10本ならべる／残りだけ立て直す
    G.rack = function (keep) { if (!keep) G.up = pins.map(function () { return true; }); pins.forEach(function (b, i) { b.collisionResponse = G.up[i]; (G.up[i] ? stand : away)(b); }); };
    G.ready = function (big, bumper) { G.size = big ? B.big : B.r; ballS.radius = G.size; ballS.updateBoundingSphereRadius(); ball.updateBoundingRadius(); ball.mass = B.mass * (big ? 1.5 : 1); ball.updateMassProperties(); G.bumper = bumper !== false; bump.forEach(function (b) { b.collisionResponse = G.bumper; b.position.y = G.bumper ? 0.2 : -9; b.aabbNeedsUpdate = true; }); G.state = 'aim'; G.hit = false; G.t = 0; G.hits = []; ball.wakeUp(); G.place(0); };
    G.place = function (x) { G.x = Math.max(-B.lane + G.size, Math.min(B.lane - G.size, x)); ball.position.set(G.x, G.size + 0.01, 1.2); ball.velocity.setZero(); ball.angularVelocity.setZero(); ball.quaternion.set(0, 0, 0, 1); };
    // ang＝右が正（ラジアン）、pow＝0〜1、curve＝−1〜1（右へ曲がるのが正）
    G.throwBall = function (ang, pow, curve) { ang = Math.max(-B.ang, Math.min(B.ang, ang)); var v = B.v[0] + (B.v[1] - B.v[0]) * Math.max(0, Math.min(1, pow)); G.state = 'roll'; G.t = 0; G.curve = Math.max(-1, Math.min(1, curve || 0)); G.gutter = false; ball.velocity.set(Math.sin(ang) * v, 0, -Math.cos(ang) * v); ball.angularVelocity.set(-v / G.size, 0, 0); };
    var acc = 0, H = 1 / 120;
    G.step = function (dt) {
      if (G.state !== 'roll') return; acc += Math.min(dt, 0.1);
      while (acc >= H && G.state === 'roll') {
        acc -= H; G.t += H; if (G.curve && !G.hit && ball.position.z < -8 && ball.position.y > G.size * 0.8) ball.velocity.x += G.curve * B.curve * H * 1.2;
        W.step(H); if (G.hit && ball.velocity.y > 1.2) ball.velocity.y = 1.2; if (G.hit && ball.position.y > 0 && ball.position.z > B.end && ball.velocity.z > -B.push) ball.velocity.z -= 40 * H; if (!G.hit && ball.position.y < G.size * 0.6 && ball.position.z > B.head + 1) G.gutter = true;
        // おわり：当たってから静かになったとき、または時間切れ
        var past = ball.position.z < B.end || ball.velocity.length() < 0.6, calm = pins.every(function (b, i) { return !G.up[i] || b.sleepState === 2 || b.velocity.length() + b.angularVelocity.length() < 0.35 || b.position.y < -0.6; });
        if ((past && calm && G.t > (G.hit ? G.th + 1.1 : 1.2)) || (G.hit && G.t > G.th + 4.2) || G.t > 9) finish();
      }
    };
    G.down = function (b) { var q = b.quaternion, uy = 1 - 2 * (q.x * q.x + q.z * q.z); return uy < 0.86 || b.position.y < b.c - 0.25; };
    function finish() { G.state = 'done'; G.fell = []; pins.forEach(function (b, i) { if (G.up[i] && G.down(b)) { G.up[i] = false; G.fell.push(i); } }); G.left = G.up.filter(Boolean).length; }
    G.men(0); G.ready(false, true); return G;
  }
  root.BowlCore = { B: B, make: make, MEN: MEN };
})(typeof window === 'undefined' ? globalThis : window);
