// 駅での出会い：胸に四角い穴のあいた レールルが 駅のベンチの横に すわっている。ブロックを1つ はめると 立ち上がって 仲間になる（本人 12-29「どこかで仲間になる」「ぴょこって出てきて変」→ ずっと同じ場所にいて、見ている前で 立ち上がる）
//  問題は出さない。1回だけ（済んだ子には はじめから 立った姿で出す）。持っているブロックは へらさない（はめる「こころの ブロック」は 足もとに 落ちている）
//  var d = TochiDeai.make({ T3, scene, part: norimono.glb の部品, x, y, z, ry, ok: もう仲間か, still, snd, msg(文, 秒), on: function () { 仲間になった }, mite: function () { はめ始めた時：カメラを 横へ } })
//  d.tick(dt, { x, z })＝毎コマ。d.near＝話せる近さ（家の側が「たたく」の絵を 手に変える）、d.act()＝押した時（true＝受け取った）、d.ok、d.close()
(function (root) {
  'use strict';
  var SUWARU = [['#fdfdfd', 0, 0.28, 0, 0.95, 0.3, 0.6], ['#fdfdfd', 0.34, 0.58, 0, 0.27, 0.42, 0.6], ['#fdfdfd', -0.34, 0.58, 0, 0.27, 0.42, 0.6], ['#fdfdfd', 0, 1, 0, 0.95, 0.14, 0.6], ['#2b2340', 0, 0.58, -0.2, 0.42, 0.42, 0.18], ['#5b3fa0', 0.27, 0.05, 0.55, 0.32, 0.26, 0.8], ['#5b3fa0', -0.27, 0.05, 0.55, 0.32, 0.26, 0.8], ['#fdfdfd', 0, 1.14, 0.06, 0.74, 0.56, 0.62], ['#5b3fa0', 0, 1.28, 0.36, 0.62, 0.24, 0.06], ['#7a7f99', 0.16, 1.34, 0.4, 0.14, 0.05, 0.04], ['#7a7f99', -0.16, 1.34, 0.4, 0.14, 0.05, 0.04], ['#fdfdfd', 0.56, 0.36, 0.12, 0.22, 0.6, 0.26], ['#fdfdfd', -0.56, 0.36, 0.12, 0.22, 0.6, 0.26]];
  var TATSU = [['#fdfdfd', 0, 0.9, 0, 0.95, 0.85, 0.6], ['#ff9a3c', 0, 1.2, 0.02, 0.98, 0.14, 0.62], ['#ffd34a', 0, 1.3, 0.3, 0.32, 0.32, 0.08], ['#5b3fa0', 0.26, 0.1, 0, 0.34, 0.8, 0.4], ['#5b3fa0', -0.26, 0.1, 0, 0.34, 0.8, 0.4], ['#fdfdfd', 0, 1.78, 0, 0.74, 0.56, 0.62], ['#5b3fa0', 0, 1.92, 0.3, 0.62, 0.26, 0.06], ['#8ff0ff', 0.16, 1.98, 0.34, 0.14, 0.14, 0.04], ['#8ff0ff', -0.16, 1.98, 0.34, 0.14, 0.14, 0.04], ['#fdfdfd', 0.6, 0.95, 0, 0.24, 0.75, 0.3], ['#fdfdfd', -0.6, 0.95, 0, 0.24, 0.75, 0.3]];
  var MUNE = [0, 0.79, 0.16], ASHI = [0.95, 0.17, 1.15];                        // はめる所（すわった姿の胸の穴）、はじめに 落ちている所（足もと）
  var MUNE2 = [0, 0.3838, 0.3481];                                              // 本当の形（reru_suwaru）の穴のまん中。手前（+z）から まっすぐ入れる
  function smooth(t) { return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); }
  function make(o) {
    var T3 = o.T3, G = new T3.Group(), own = [], box = new T3.BoxGeometry(1, 1, 1), mat = o.mat || new T3.MeshLambertMaterial({ vertexColors: true }), a = shape('reru_suwaru', SUWARU), b = shape('sinkansen_robo', TATSU), c = shape('reru_kokoro', [['#ffd34a', 0, -0.17, 0, 0.34, 0.34, 0.34]]), st = o.ok ? 'ok' : 'wait', t = 0, k = 0, said = false, wp = new T3.Vector3(), H = o.part && o.part.reru_suwaru ? MUNE2 : MUNE, d = { near: false, ok: !!o.ok, g: G, mune: H };
    own.push(box); if (!o.mat) own.push(mat); function shape(n, l) { var g = new T3.Group(), p = o.part && o.part[n], e; if (p) { e = new T3.Mesh(p.g, mat); e.applyMatrix4(p.m); g.add(e); if (n === 'sinkansen_robo') ['arm_l', 'arm_r'].forEach(function (q, i) { var r = o.part['sinkansen_' + q]; if (!r) return; e = new T3.Mesh(r.g, mat); e.applyMatrix4(r.m); e.position.set(i ? -0.598 : 0.598, 0.924, 0.036); g.add(e); }); } else l.forEach(function (q) { var m = new T3.MeshLambertMaterial({ color: q[0] }); own.push(m); e = new T3.Mesh(box, m); e.position.set(q[1], q[2] + q[5] / 2, q[3]); e.scale.set(q[4], q[5], q[6]); g.add(e); }); G.add(g); return g; }
    G.position.set(o.x, o.y, o.z); G.rotation.y = o.ry || 0; o.scene.add(G); show();
    function show() { a.visible = st === 'wait' || st === 'fit'; b.visible = !a.visible; c.visible = a.visible; }
    function msg(s, sec) { if (o.msg) o.msg(s, sec); }
    d.act = function () { if (!d.near || st !== 'wait') return false; st = 'fit'; k = 0; d.ima = true; if (o.snd) o.snd('tap'); if (o.mite) o.mite(); return true; };
    d.tick = function (dt, p) {
      t += dt; var r = Math.hypot(p.x - o.x, p.z - o.z); d.ima = st === 'fit' || st === 'up'; d.near = r < 4 && st === 'wait'; if (p.cam) { G.getWorldPosition(wp); var ka = p.cam.position.distanceTo(wp); G.visible = ka > 4.2; G.scale.setScalar(Math.max(0.01, Math.min(1, (ka - 4.2) / 1.2))); }   // カメラの すぐ前に 立っている時は かくす（画面をふさがない）
      if (st === 'wait') { a.rotation.z = o.still ? 0 : Math.sin(t * 1.3) * 0.015; c.position.set(ASHI[0], ASHI[1] + (o.still ? 0 : Math.abs(Math.sin(t * 2.4)) * 0.16), ASHI[2]); c.rotation.y = o.still ? -0.2 : Math.sin(t * 1.6) * 0.55; if (r < 6.5 && !said) { said = true; msg('ロボットが すわっているよ。むねに 四角《しかく》い あなが あいているね', 5); } if (r > 11) said = false; if (d.near && said !== 2) { said = 2; msg('むねの あなに、ブロックを はめて あげよう！', 4); } }
      else if (st === 'fit') { k += dt; var u = smooth(k / 0.75), v = smooth((k - 0.75) / 0.35), z1 = H[2] + 1.25; c.position.set(ASHI[0] + (H[0] - ASHI[0]) * u, ASHI[1] + (H[1] - ASHI[1]) * u + Math.sin(u * Math.PI) * 0.6, ASHI[2] + (z1 - ASHI[2]) * u - 1.25 * v); c.rotation.y = (1 - u) * -0.4; if (k > 1.1 && k - dt <= 1.1 && o.snd) o.snd('put'); if (k > 1.1) { var s = Math.max(0, k - 1.1); a.position.x = o.still ? 0 : Math.sin(s * 42) * 0.025 * (1 - s / 0.9); c.position.x += a.position.x; if (s > 0.9) { st = 'up'; k = 0; a.position.x = 0; show(); if (o.snd) o.snd('ok'); } } }
      else if (st === 'up') { k += dt; var q = smooth(k / 0.7); b.position.y = (k > 0.9 && k < 1.6 && !o.still ? Math.sin((k - 0.9) / 0.7 * Math.PI) * 0.7 : 0); b.scale.set(1.12 - 0.12 * q, 0.72 + 0.28 * q, 1.12 - 0.12 * q); if (k > 0.8 && k - dt <= 0.8) msg('げんきに なった！ ぼくは レールル。新幹線《しんかんせん》に なって、いっしょに 走《はし》るよ！', 6); if (k > 2.4) { st = 'ok'; d.ok = true; b.position.y = 0; b.scale.set(1, 1, 1); if (o.on) o.on(); } }
      else if (!o.still) b.scale.y = 1 + Math.sin(t * 2) * 0.012;
      if (st !== 'wait' && r > 0.4) { var h = Math.atan2(p.x - o.x, p.z - o.z), e = Math.atan2(Math.sin(h - G.rotation.y), Math.cos(h - G.rotation.y)); if (st !== 'fit') G.rotation.y += e * (1 - Math.exp(-dt * 3)); }
    };
    d.show = function (v) { G.visible = v; };
    d.close = function () { o.scene.remove(G); own.forEach(function (x) { x.dispose(); }); };
    return d;
  }
  root.TochiDeai = { make: make }; if (typeof module !== 'undefined' && module.exports) module.exports = root.TochiDeai;
})(typeof window !== 'undefined' ? window : globalThis);
