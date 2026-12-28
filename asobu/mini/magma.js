// マグマ・溶岩の部品：どの3Dの遊びからでも使える（かざん アイランド、これから 家の地下など）。three.js だけが要る。絵は ここで描くので、読みこむ物は無い
//   var mg = Magma(T3);                              // 作る。終わる時に mg.free()
//   mg.pool(グループ, { x0, x1, z0, z1, y })          // 溶岩の池や川（平らな面）。同じ場所の 床のますは あけておく（小さい子が ふちで 止まれる）
//   mg.fall(グループ, { x, z, w 幅, y0, y1, yaw })      // 壁を流れ落ちる溶岩（かざり。さわっても 何も起きない）
//   mg.hot(x, y, z)                                  // 足もと（y）が 池に ふれているか → その池 か null。ふれた時に どうするかは 遊びの側で決める（負け・へる物は 無しにする）
//     （pool に渡した数字を そのまま見る。グループを 動かしたり 回したりする時は、その分を引いてから渡す）
//   mg.clear()                                       // 池と滝を ぜんぶ片づける（同じ mg で 作り直す時）
//   mg.tick(dt, dot, near)                           // 毎コマ：ゆっくり 流れる。dot＝X.dot を渡すと あわと 火の粉。near＝主人公 { x, z }（遠くには出さない）
(function (root) {
  'use strict';
  root.Magma = function (T3, o) {
    o = o || {}; var c = document.createElement('canvas'), g = c.getContext('2d'), N = 128, S = o.scale || 7, i, j; c.width = c.height = N;
    // 明るい すきま＋うすい 黒い皮。はしが つながるように、9回ずらして描く
    g.fillStyle = '#ff8a1e'; g.fillRect(0, 0, N, N); function wrap(f) { for (i = -1; i < 2; i++) for (j = -1; j < 2; j++) { g.save(); g.translate(i * N, j * N); f(); g.restore(); } }
    [[20, 30, 26, '#ffb02e'], [84, 20, 22, '#ffc23a'], [60, 84, 30, '#ffb02e'], [112, 92, 20, '#ffd34d'], [18, 100, 18, '#ffd34d']].forEach(function (q) { wrap(function () { g.fillStyle = q[3]; g.beginPath(); g.ellipse(q[0], q[1], q[2], q[2] * 0.6, 0.5, 0, 7); g.fill(); }); });
    [[40, 12, 20, 11, 0.3], [100, 50, 22, 13, -0.5], [28, 62, 19, 12, 0.7], [76, 112, 24, 11, 0.1]].forEach(function (q) { wrap(function () { g.fillStyle = '#d8431a'; g.beginPath(); g.ellipse(q[0], q[1], q[2] + 4, q[3] + 4, q[4], 0, 7); g.fill(); g.fillStyle = '#a32a18'; g.beginPath(); g.ellipse(q[0], q[1], q[2], q[3], q[4], 0, 7); g.fill(); }); });
    var tx = new T3.CanvasTexture(c); tx.wrapS = tx.wrapT = T3.RepeatWrapping; tx.colorSpace = T3.SRGBColorSpace; var t2 = tx.clone(); t2.needsUpdate = true;
    var M = new T3.MeshBasicMaterial({ map: tx, fog: true }), F = new T3.MeshBasicMaterial({ map: t2, fog: true }), geo = [], ps = [], t = 0, me = { pools: ps };
    function uv(G, w, h) { var a = G.attributes.uv; for (var k = 0; k < a.count; k++) a.setXY(k, a.getX(k) * w / S, a.getY(k) * h / S); }
    me.pool = function (p, q) { var w = q.x1 - q.x0, h = q.z1 - q.z0, G = new T3.PlaneGeometry(w, h), m; G.rotateX(-Math.PI / 2); uv(G, w, h); geo.push(G); m = new T3.Mesh(G, M); m.position.set((q.x0 + q.x1) / 2, q.y, (q.z0 + q.z1) / 2); p.add(m); q.m = m; ps.push(q); return q; };
    me.fall = function (p, q) { var h = q.y1 - q.y0, G = new T3.PlaneGeometry(q.w, h), m; uv(G, q.w, h); geo.push(G); m = new T3.Mesh(G, F); m.position.set(q.x, (q.y0 + q.y1) / 2, q.z); m.rotation.y = q.yaw || 0; p.add(m); return m; };
    me.clear = function () { ps.length = 0; geo.forEach(function (G) { G.dispose(); }); geo.length = 0; };   // 世界を 作り直す時
    me.hot = function (x, y, z) { for (var k = 0; k < ps.length; k++) { var q = ps[k]; if (x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && y < q.y + 0.12 && y > q.y - 3) return q; } return null; };
    me.tick = function (dt, dot, near) {
      if (o.still) return; t += dt; tx.offset.set(t * 0.018, Math.sin(t * 0.25) * 0.05); t2.offset.set(0, t * 0.16); if (!dot) return;
      ps.forEach(function (q) { if (near && (near.x < q.x0 - 24 || near.x > q.x1 + 24 || near.z < q.z0 - 24 || near.z > q.z1 + 24) || Math.random() > dt * 3) return; var x = q.x0 + Math.random() * (q.x1 - q.x0), z = q.z0 + Math.random() * (q.z1 - q.z0), k; if (Math.random() < 0.5) dot(x, q.y + 0.1, z, 0, 1.6 + Math.random(), 0, 0.12, '#ffd34d', 1.5, 0.3); else for (k = 0; k < 4; k++) dot(x, q.y + 0.1, z, (Math.random() - 0.5) * 2, 2.4 + Math.random(), (Math.random() - 0.5) * 2, 0.2, k % 2 ? '#ff6a1e' : '#ffc23a', 0.6, 8); });
    };
    me.free = function () { me.clear(); tx.dispose(); t2.dispose(); M.dispose(); F.dispose(); };
    return me;
  };
})(window);
