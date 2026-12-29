// 海の中の家（本人 12-28「海の中でも家が作りたい」）。海の底に ガラスのドームがあり、中は息ができて 歩ける。土地と同じ 32×32×18 の、もう1つの世界（記録は s.tochi.w）
//  入口は 灯台の南の海の底の 小さいドーム（DOOR）。近くへ泳いで「入る」。中では 土地と同じ道具で 置く・ぬる・こわす・「建てる」画面も使える
//  持っているブロックと家具の数は、土地・地下と いっしょに数える（ブロックは ここでも ふえない）
(function (root) {
  'use strict';
  var DOOR = [99, 27], R = 14.8, HI = 13.2, OUT = [5.5, -10.9], IN = [0.5, 7.5], GATE = [-9, 21.5], BACK = [-4.5, -10.9];   // DOOR＝外の海の 小さいドームのまん中、R・HI＝大きいドームの半径と高さ、OUT＝中の出口（入った時に 右の前に見える所）、IN＝入った時に立つ所、GATE＝陸の入口（家の前の道の南の草の上。地下の入口と左右で対）、BACK＝中から家の前へ帰る出口
  function fill(C, a) { a.fill(C.KEY.suna.id * 4, 0, 2 * C.W * C.D); }             // はじめの形：砂だけ
  // 置ける所（マスの番号）。ドームの ガラスより 内がわ
  function dome(x, y, z) { var r = Math.hypot(x - 15.5, z - 15.5) / (R - 1.1), h = Math.max(0, y - 1.5) / (HI - 0.6); return r * r + h * h <= 1; }
  function way(x, y, z) { return y > 1 && y < 5 && ((x === 15 || x === 16) && z > 21 && z < 25 || (x > 19 && x < 23 || x > 9 && x < 13) && z > 3 && z < 8); }   // 出口と、入った時に立つ所は 空けておく
  function wall(x, y, z) { return y >= 0 && Math.hypot(x + 0.5, z + 0.5) > R - 0.6; }   // 歩く時の かべ（立体の座標）
  // 外の海の 小さいドームに 飾る、いまの家（砂は のぞく）
  function cells(C, W) { var o = null, a = W ? W.a : []; for (var i = 2 * C.W * C.D; i < a.length; i++) if (a[i] && a[i] >> 2 !== C.FILL) (o = o || {})[i % C.W + ',' + (Math.floor(i / (C.W * C.D)) - 2) + ',' + Math.floor(i / C.W) % C.D] = a[i]; return o; }

  // 「建てる」画面では、カメラの前を ふさがないように 魚と くじらを出さない（tick の walk）
  // o＝{ T3, scene, V, C, NK, top, hash, still, day() }
  function make(o) {
    var rib = null, T3 = o.T3, K = o.V.kit, C = o.C, E = {}, g = new T3.Group(), t = 0, W0 = [0, 0, 0, 0], ONE = [1, 1, 1], L1 = [1, 1, 1, 1];
    function box(out, a, c, k) { var l = K.rgb(c); K.F.forEach(function (d) { out.face(d.v.map(function (v) { return [v[0] ? a[3] : a[0], v[1] ? a[4] : a[1], v[2] ? a[5] : a[2]]; }), k == null ? 1 : k, l, [d.l, d.l, d.l, d.l], W0); }); }
    // ガラスのドーム：向こうがわだけ 描く（手前のガラスで 中が見えにくくならないように）
    function glass(r, h, to, thick) {
      var s = new T3.Mesh(new T3.SphereGeometry(r, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), new T3.MeshBasicMaterial({ color: '#c8f3ff', transparent: true, opacity: 0.13, side: T3.BackSide, depthWrite: false, fog: false })); s.scale.y = h / r; s.renderOrder = 3; to.add(s);
      var m = new T3.MeshBasicMaterial({ color: '#e6fbff', transparent: true, opacity: 0.5, depthWrite: false, side: T3.BackSide, fog: false }), i, q; rib = rib || m; for (i = 0; i < 4; i++) { q = new T3.Mesh(new T3.TorusGeometry(r, thick, 4, 28, Math.PI), m); q.scale.y = h / r; q.rotation.y = i * Math.PI / 4 + Math.PI / 8; q.renderOrder = 3; to.add(q); }
      [0.36, 0.7].forEach(function (u) { q = new T3.Mesh(new T3.TorusGeometry(r * Math.sqrt(1 - u * u), thick, 4, 40), m); q.rotation.x = Math.PI / 2; q.position.y = h * u; q.renderOrder = 3; to.add(q); });
      q = new T3.Mesh(new T3.TorusGeometry(r, thick * 3.2, 4, 40), new T3.MeshBasicMaterial({ color: '#f4fdff', fog: false })); q.rotation.x = Math.PI / 2; to.add(q);
    }

    // ---- 大きいドームの まわりの海の底 ----
    var lo = new K.Out(), pl = new K.Out(), x, z, F = 36; for (z = -F; z < F; z++) for (x = -F; x < F; x++) { var d = Math.hypot(x + 0.5, z + 0.5); if (x < -16 || x > 15 || z < -16 || z > 15) lo.face([[x, 0, z + 1], [x + 1, 0, z + 1], [x + 1, 0, z], [x, 0, z]], 10, ONE, L1, W0); if (d > R + 1.6 && d < F && root.TochiUmi) root.TochiUmi.plant(pl, box, o.hash, x + 300, z, -10); }
    g.add(new T3.Mesh(K.geo(lo), K.M)); if (pl.i.length) { x = new T3.Mesh(K.geo(pl), K.M); x.position.set(-300, 10, 0); g.add(x); }
    var fl = new T3.Mesh(new T3.CircleGeometry(150, 24), new T3.MeshBasicMaterial({ color: '#f0d995' })); fl.rotation.x = -Math.PI / 2; fl.position.y = -0.06; g.add(fl); glass(R, HI, g, 0.07);
    // 出口
    [[OUT, 'うみへ'], [BACK, 'いえへ']].forEach(function (q) { var dr = o.V.item(C.KEY.door.id); dr.scale.setScalar(1.25); dr.position.set(q[0][0], 1.25, q[0][1] - 0.7); g.add(dr); o.NK.board(q[1], 0, q[0][0], 3.1, q[0][1] - 0.7, g); });

    // ---- 魚の むれ・くじら・あわ ----
    function fishy(b, f, w) { var u = new K.Out(); box(u, [-0.17, -0.26, -0.5, 0.17, 0.26, 0.42], b); box(u, [-0.19, -0.28, -0.1, 0.19, -0.05, 0.34], w); box(u, [-0.06, -0.3, -0.95, 0.06, 0.3, -0.5], f); box(u, [-0.05, 0.24, -0.25, 0.05, 0.46, 0.15], f); box(u, [-0.2, 0, 0.2, 0.2, 0.14, 0.33], '#23233a'); return K.geo(u); }
    var M4 = new T3.Matrix4(), Q = new T3.Quaternion(), Y = new T3.Vector3(0, 1, 0), P = new T3.Vector3(), S = new T3.Vector3(), N = 14, sch = [['#ff9f43', '#ffffff', '#fff0d0', 17.4, 1.3, 0.13, 0.95], ['#4f8dff', '#ffe14d', '#cfe2ff', 20, 2.6, -0.1, 0.9], ['#ff7fb0', '#c95cff', '#ffe3f0', 18.5, 5, 0.16, 1.1]].map(function (k) { var m = new T3.InstancedMesh(fishy(k[0], k[1], k[2]), K.M, N); m.frustumCulled = false; m.userData = k; g.add(m); return m; });
    function swim(u) { sch.forEach(function (m, n) { var k = m.userData; for (var i = 0; i < N; i++) { var a = u * k[5] + n * 2.1 + (i >> 1) * 0.1 + i % 2 * 3.1, r = k[3] + (i * 7 % 5) * 0.55; M4.compose(P.set(Math.cos(a) * r, k[4] + Math.sin(u * 0.8 + i) * 0.4 + i % 3 * 0.5, Math.sin(a) * r), Q.setFromAxisAngle(Y, (k[5] > 0 ? 0 : Math.PI) - a + Math.sin(u * 5 + i) * 0.12), S.setScalar(k[6])); m.setMatrixAt(i, M4); } m.instanceMatrix.needsUpdate = true; }); }
    var wh = new T3.Group(), wb = new K.Out(), wt = new K.Out(), tail = null; box(wb, [-1.5, -0.5, -3, 1.5, 1.3, 3], '#5b86c9'); box(wb, [-1.3, -1.1, -2.4, 1.3, -0.4, 3.1], '#eef6ff'); box(wb, [-1.1, -0.4, -4.4, 1.1, 0.9, -3], '#5b86c9'); box(wb, [-1.25, 0.2, 3, 1.25, 1.1, 3.5], '#5b86c9'); [-1, 1].forEach(function (s) { box(wb, [s > 0 ? 1.5 : -3, -0.7, 0.2, s > 0 ? 3 : -1.5, -0.4, 1.5], '#4a72b3'); box(wb, [s > 0 ? 1.45 : -1.56, 0.1, 1.9, s > 0 ? 1.56 : -1.45, 0.55, 2.35], '#23233a'); });
    box(wt, [-0.7, -0.3, -1.4, 0.7, 0.5, 0], '#5b86c9'); box(wt, [-2, 0, -2.3, 2, 0.35, -1.2], '#4a72b3'); wh.add(new T3.Mesh(K.geo(wb), K.M)); tail = new T3.Mesh(K.geo(wt), K.M); tail.position.z = -4.3; wh.add(tail); g.add(wh);
    function whale(u) { var a = u * 0.055 + 3.7, r = 27; wh.position.set(Math.cos(a) * r, 5.2 + Math.sin(u * 0.4) * 0.7, Math.sin(a) * r); wh.rotation.y = -a; tail.rotation.x = Math.sin(u * 1.6) * 0.28; }
    var BN = 24, bm = new T3.InstancedMesh(new T3.OctahedronGeometry(1, 1), new T3.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: 0.6 }), BN); bm.frustumCulled = false; g.add(bm);
    function bubbles(u) { for (var i = 0; i < BN; i++) { var a = (i % 6) * 1.047 + 0.4, y = (u * 1.1 + i * 3.7) % 15; M4.compose(P.set(Math.cos(a) * (R + 2.6) + Math.sin(y * 1.3 + i) * 0.25, y, Math.sin(a) * (R + 2.6)), Q.identity(), S.setScalar(0.09 + i % 3 * 0.05)); bm.setMatrixAt(i, M4); } bm.instanceMatrix.needsUpdate = true; }

    g.visible = false; o.scene.add(g); E.g = g; swim(3); whale(3); bubbles(3);
    E.tick = function (dt, walk) { sch.forEach(function (m) { m.visible = walk; }); wh.visible = walk; rib.opacity = walk ? 0.5 : 0.16; if (o.still || !walk) return; t += dt; swim(t); whale(t); bubbles(t); };
    E.look = function () { var d = o.day(); o.scene.background = new T3.Color(d ? '#4fb0e6' : '#12305f'); o.scene.fog = new T3.Fog(d ? '#4fb0e6' : '#12305f', 24, d ? 74 : 60); fl.material.color.set(d ? '#f0d995' : '#3b4470'); };

    // ---- 外の海の 小さいドーム。中に いまの家が 小さく見える ----
    var y0 = o.top(DOOR[0], DOOR[1]), s = new T3.Group(), mini = null; s.position.set(DOOR[0], y0, DOOR[1]); s.scale.setScalar(1.5); glass(3.1, 3, s, 0.05); o.NK.board('うみの いえ', 1, 0, 4.7, 0, s).scale.set(1.6, 0.7, 1); var pm = new T3.Mesh(new T3.CylinderGeometry(0.4, 0.4, 5 - y0, 8, 1, true), new T3.MeshBasicMaterial({ color: '#a8f6ff', transparent: true, opacity: 0.34, depthWrite: false, side: T3.DoubleSide })); pm.position.y = 3 + (5 - y0) / 2; s.add(pm); o.scene.add(s); E.small = s;
    E.mini = function (W) { var c = cells(C, W); if (mini) { s.remove(mini); o.V.unlot(mini.children[0]); } mini = new T3.Group(); if (c) { var m = o.V.lot(c); m.position.set(-16, 0, -16); mini.add(m); mini.scale.setScalar(0.18); mini.position.y = 0.06; } else { var i = o.V.item(C.KEY.door.id); i.position.y = 1; mini.add(i); } s.add(mini); };
    // ---- 家の前の入口：青い水の上の 小さいドーム（泳がなくても入れる） ----
    var e = new T3.Group(), w = new T3.Mesh(new T3.CircleGeometry(1.25, 20), new T3.MeshBasicMaterial({ color: '#3fb4ee' })), h = o.V.item(C.KEY.kai.id); e.position.set(GATE[0], 0.05, GATE[1]); w.rotation.x = -Math.PI / 2; e.add(w); glass(1.25, 1.2, e, 0.035); h.scale.setScalar(0.8); h.position.y = 0.45; e.add(h); o.NK.board('うみの いえ', 1, 0, 2, 0, e); o.scene.add(e);
    E.gate = function (q) { return Math.hypot(q.x - GATE[0], q.z - GATE[1]) < 0.95 && q.y < 0.6; };
    // ---- 泳いでいる時の案内：主人公から ドームへ つづく矢印（海の家に まだ何も建てていない間だけ） ----
    //  どちらを向いていても見えるように、画面の上での向きに回した絵で出す
    var ar = [], cv = document.createElement('canvas'), cx = cv.getContext('2d'), ct, u0 = 0, p0 = new T3.Vector3(), p1 = new T3.Vector3(); cv.width = cv.height = 96; cx.lineJoin = 'round'; cx.beginPath(); [[48, 12], [84, 52], [84, 78], [48, 42], [12, 78], [12, 52]].forEach(function (p) { cx.lineTo(p[0], p[1]); }); cx.closePath(); cx.lineWidth = 12; cx.strokeStyle = '#7a3600'; cx.stroke(); cx.fillStyle = '#ffe14d'; cx.fill(); ct = new T3.CanvasTexture(cv); ct.colorSpace = T3.SRGBColorSpace;
    for (x = 0; x < 5; x++) { d = new T3.Sprite(new T3.SpriteMaterial({ map: ct, transparent: true, depthTest: false, depthWrite: false, fog: false })); d.renderOrder = 6; d.visible = false; o.scene.add(d); ar.push(d); }
    E.lead = function (q, on, dt, cam, land) {   // land＝陸で、家の前の入口（GATE）を さす
      var to = land ? GATE : DOOR, near = land ? 1.6 : 5, dx = to[0] - q.x, dz = to[1] - q.z, l = Math.hypot(dx, dz), a; on = on && l > near + 1.5; u0 += o.still ? 0 : dt; if (on) { p0.set(q.x, q.y + 0.9, q.z).project(cam); p1.set(q.x + dx / l, q.y + 0.9, q.z + dz / l).project(cam); a = Math.atan2(p1.y - p0.y, (p1.x - p0.x) * cam.aspect) - Math.PI / 2; }
      ar.forEach(function (m, i) { var k = 1.5 + i + u0 * 1.4 % 1; m.visible = on && k < l - near; if (!m.visible) return; m.position.set(q.x + dx / l * k, q.y + 0.9, q.z + dz / l * k); m.material.rotation = a; m.material.opacity = Math.min(1, (k - 1.4) * 2, (6.5 - k) * 1.2); m.scale.setScalar(0.85); });
    };
    E.near = function (q) { return Math.hypot(q.x - DOOR[0], q.z - DOOR[1]) < 5.8; };
    E.edge = function (q) { return Math.hypot(q.x - GATE[0], q.z - GATE[1]) < 3.2 || Math.hypot(q.x - DOOR[0], q.z - DOOR[1]) < 8; };
    E.touch = function (q) { var d = Math.hypot(q.x - DOOR[0], q.z - DOOR[1]); return d < (q.y < y0 + 5 ? 4.9 : 2.6); };   // さわったら入る（本人 12-29「入れないみたい」）。水面からは 真上に来た時
    E.beam = function (q) { pm.visible = Math.hypot(q.x - DOOR[0], q.z - DOOR[1]) > 7; };
    return E;
  }
  root.TochiUmiie = { DOOR: DOOR, R: R, HI: HI, OUT: OUT, IN: IN, GATE: GATE, BACK: BACK, fill: fill, dome: dome, way: way, wall: wall, cells: cells, make: make }; if (typeof module !== 'undefined' && module.exports) module.exports = root.TochiUmiie;
})(typeof window !== 'undefined' ? window : globalThis);
