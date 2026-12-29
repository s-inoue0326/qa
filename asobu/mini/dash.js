// ドッカン ダッシュ：ならびの きまりに合う とびらを、ロケットそりで突きやぶる。ならびと問いは dash_core.js
(function (root) {
  'use strict';
  // 色と形（色だけで見分けなくてよいように、形も大きくちがう物に）
  var PAL = ['#f2484f', '#2f7dff', '#ffc21a', '#52cf86', '#6b36c8', '#ff86c0'], CN = ['赤', '青', '黄色', '緑', '紫', 'ピンク'], SN = ['丸', '四角', '三角', '星', 'ハート', 'ひし形'];
  var SHAPE = ['M50 8A42 42 0 1 1 49.9 8Z', 'M14 14H86V86H14Z', 'M50 8L94 88H6Z', 'M50 4L62.9 36.2L97.6 38.5L70.9 60.8L79.4 94.5L50 76L20.6 94.5L29.1 60.8L2.4 38.5L37.1 36.2Z', 'M50 90C10 60 4 40 8 26C14 8 38 6 50 26C62 6 86 8 92 26C96 40 90 60 50 90Z', 'M50 3L84 50L50 97L16 50Z'];
  root.Mini.add('dash', async function (X) {
    var T3 = X.T3, C = root.DashCore, F = X.F, sc = X.scene, cam = X.cam, who3 = X.opt.who || 'boy_fudan', PAL2 = who3 === 'grass' ? 'water' : 'grass';
    var a = await Promise.all([X.load('dash'), X.load('../race/m/props.glb'), X.load('../race/m/' + who3 + '.glb').catch(function () { return X.load('../race/m/boy_fudan.glb'); }), X.load('../race/m/' + PAL2 + '.glb'), X.load('../race/m/' + (PAL2 === 'water' ? 'ice' : who3 === 'ice' ? 'water' : 'ice') + '.glb'), X.load('../race/m/ghost.glb')]), P = a[0], R = a[1];
    var S = X.team({}), team = null, mode = 'menu', t = 0, own = [], q = null, who = 0, zi = 0, wi = 0;
    function keep(o) { own.push(o); return o; }
    function at(m, x, y, z, r, s) { m.position.set(x, y, z); if (r) m.rotation.y = r; if (s) m.scale.setScalar(s); return m; }

    // ---- コース：1区間＝とびら3まい＋問いの門＋まっすぐの道。z は 進むほど へる ----
    var GAP = 16, ZL = GAP * 8, LANE = 3, ZN = C.ZONES, END = -ZN * ZL, TINT = ['#bfe3ff', '#ffd3df', '#d3f2c4', '#ffe9b0', '#dccfff', '#bff0ea'];
    function wallZ(z, w) { return -z * ZL - (w + 1) * GAP; } function gateZ(z) { return wallZ(z, C.WALLS); }
    X.sky('#4fb4f4', '#cfeeff', '#eaf8ff'); sc.fog = new T3.Fog('#d9f2ff', 55, 120);
    var zones = [], walls = [], rims = [], airs = [], decos = [], floorM = TINT.map(function (c) { var m = keep(X.mat.clone()); m.color.set(c); return m; }), arrowM = keep(new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75 }));
    for (var z = 0; z <= ZN; z++) { var h = new T3.Group(), z0 = -z * ZL, fl = []; for (var i = z ? 0 : -2; i < (z < ZN ? 8 : 2); i++) fl.push([0, 0, z0 - i * GAP - 8]); var rm = X.many(P.rim, fl); rims.push(rm); h.add(X.many(P.floor, fl, floorM[z % 6]), rm); if (z < ZN) { h.add(X.many(P.arrow, [1, 1.9, 2.8].map(function (k) { return [0, 0.03, gateZ(z) - k * GAP]; }), arrowM)); }
      var sky = new T3.Group(); airs.push(sky); h.add(sky); sky.add(X.many(R.cloud, [[-24 - z % 2 * 6, -7, z0 - 20, 0, 1.2], [25, -4 - z % 3, z0 - 50, 0, 1.4], [-30, 6, z0 - 84, 0, 1], [28, 9, z0 - 110, 0, 1.1]])); if (R.balloon) sky.add(at(X.mesh(R.balloon), z % 2 ? -17 : 17, 5, z0 - 40, 0, 1), at(X.mesh(R.balloon), z % 2 ? 19 : -19, 8, z0 - 96, 1, 0.8)); if (z < ZN) for (i = 0; i < 4; i++) { var bl = at(X.mesh(i < 3 ? P.wall : P.gate), 0, 0, wallZ(z, i)); bl.down = 0; h.add(bl); walls.push(bl); } sc.add(h); zones.push(h); }
    zones[ZN].add(at(X.mesh(P.goal), 0, 0, END - 6), at(X.mesh(P.stage), 0, 0, END - 22));
    // 金のブロック（ごほうびの道）と、門のとびら
    var coins = [], leaves = []; for (z = 0; z < ZN; z++) { for (i = 0; i < 12; i++) { var cn = at(X.mesh(P.coin), Math.round(Math.sin(i * 0.8 + z) * 1.2) * 1.6, 1.1, gateZ(z) - 10 - i * 3.6, 0, 1.3); cn.z0 = z; cn.visible = false; zones[z].add(cn); coins.push(cn); } var L = at(new T3.Group(), -3.95, 0, gateZ(z)), G2 = at(new T3.Group(), 3.95, 0, gateZ(z)), l1 = X.mesh(P.leaf), l2 = X.mesh(P.leaf); l1.position.x = 3.95; l2.rotation.y = Math.PI; l2.position.x = -3.95; L.add(l1); G2.add(l2); zones[z].add(L, G2); leaves.push([L, G2, 0]); }

    // ---- 面：景色と、道の走り方（ジャングル＝丸太を とびこえる、こおり＝左右に すべる、うちゅう＝ぐるりと 回る） ----
    //  金の道での進みぐあい f（0〜1）で 決めるので、金のブロックも 同じ線の上に ならぶ
    var MI = 0, ground = new T3.Mesh(keep(new T3.PlaneGeometry(260, 300)), keep(new T3.MeshLambertMaterial({ color: '#7fce68' }))), logM = keep(new T3.MeshLambertMaterial({ color: '#a8683a' })), endM = keep(new T3.MeshLambertMaterial({ color: '#f1cf93' })), logG = keep(new T3.CylinderGeometry(0.5, 0.5, 8.4, 9)), endG = keep(new T3.CylinderGeometry(0.4, 0.4, 8.5, 9)), RL = 57; ground.rotation.x = -Math.PI / 2; ground.position.y = -7; ground.visible = false; sc.add(ground);
    function road(z) { var f = (gateZ(zi) - 3 - z) / RL; return f > 0 && f < 1 && zi < ZN ? f : 0; }
    function hopY(f) { return Math.abs(Math.sin(f * Math.PI * 3)) * 3; } function swing(f) { return Math.sin(f * Math.PI * 4) * 2.7 * Math.min(1, f * 6, (1 - f) * 6); }
    var yu = X.yuka(3.3, { deep: 2.6 }); sc.add(yu);   // とびらの前の道に 書いた「すること」
    async function men(m, i) {
      if (i === 4) { var gl = await Promise.all([X.load('eto'), faces()]); if (!neko) { neko = new T3.Group(); neko.add(X.mesh(gl[0].neko)); neko.scale.setScalar(1.15); neko.visible = false; sc.add(neko); } }
      var D = root.Men, w = await D.set(X, m, {}, airs, 24); MI = i; decos.forEach(function (g) { g.parent.remove(g); g.traverse(function (o) { if (o.isInstancedMesh) o.dispose(); }); }); decos = []; rims.forEach(function (r) { D.tint(X, r, w && { any: w.side }); });
      var cs = [TINT, ['#f3d9a4', '#d9efb0', '#ffe9b0', '#cdeec0', '#f7d6b0', '#e3f2b8'], ['#a9d8ff', '#c4e6ff', '#9fcdf7', '#bcd9ff', '#a8e4f5', '#c9dcff'], ['#c9c3ff', '#b9d6ff', '#e6c6f5', '#bfe9ee', '#d5d2ff', '#f3cfe6'], ['#ffd9e4', '#fff0c8', '#dff2c8', '#ffe0cc', '#f6d8f0', '#ffe9a8']][i]; floorM.forEach(function (q, k) { q.color.set(cs[k]); }); ground.visible = i === 1 || i === 2 || i === 4; if (w) ground.material.color.set(w.top);
      coins.forEach(function (c, k) { var n = k % 12, z = c.z0, f = (n * 3.6 + 7) / RL; c.position.x = i === 2 ? swing(f) : i === 1 ? 0 : Math.round(Math.sin(n * 0.8 + z) * 1.2) * 1.6; c.y0 = c.position.y = 1.1 + (i === 1 ? hopY(f) : 0); });
      if (mode === 'menu') { q = i === 4 ? C.eto('a', 0) : C.make('a', 0); setDoors(0); q = null; }
      if (w) zones.forEach(function (h, z) {
        var z0 = -z * ZL, g = new T3.Group(), k = z % 2 ? -1 : 1, y = i === 3 ? -4 : -7, o = Object.assign({}, w); o.big = w.big.slice(z % w.big.length).concat(w.big); if (i === 3) { o.mid = [['ufo', 1], ['inseki', 4]]; o.low = [['inseki', 2.4]]; o.big = [['rocket', 1.3], ['planet2', 2]]; }
        g.add(D.deco(X, w.P, o, { big: [[-20 * k, y, z0 - 34, 0.5 * k, 1.8], [22 * k, y, z0 - 88, -0.5 * k, 1.8]], mid: [[-11, y, z0 - 12, 0, 1.7], [12, y, z0 - 22, 1, 1.6], [13, y, z0 - 52, 2, 1.8], [-12.5, y, z0 - 66, 1, 1.7], [-13, y, z0 - 96, 0, 1.6], [11.5, y, z0 - 112, 2, 1.7]], low: [[-8.6, y, z0 - 30, 0, 1.8], [8.8, y, z0 - 40, 1, 1.7], [9, y, z0 - 74, 0, 1.8], [-9, y, z0 - 108, 0, 1.7]], air: [[-26 * k, 8, z0 - 60, 0, 1.3], [27 * k, 10, z0 - 110, 0, 1.3]] }));
        if (i === 1 && z < ZN) [0, 1, 2].map(function (j) { return wallZ(z, j) - 5.4; }).concat([1, 3, 5].map(function (j) { return gateZ(z) - 3 - RL * j / 6; })).forEach(function (lz) { [[logG, logM], [endG, endM]].forEach(function (q) { var b = at(new T3.Mesh(q[0], q[1]), 0, 0.5, lz); b.rotation.z = Math.PI / 2; g.add(b); }); });
        h.add(g); decos.push(g);
      });
    }

    // ---- とびら（いまの かべの3まい）と、こわれた かけら ----
    var face = null, neko = null, ETO = C.ETO;   // 十二支の顔（4×3の1まい、1つ160）と ねこまた。面「じゅうにしの とびら」で はじめて読む
    function faces() { return face || new Promise(function (ok, ng) { var m = new Image(); m.onload = function () { face = m; ok(m); }; m.onerror = function () { ng(new Error('eto: 絵が読めない')); }; m.src = X.dir + 'img/eto.webp' + X.ver; }); }
    function draw(x, o, s) { x.save(); x.clearRect(0, 0, s, s); if (o.e != null) { if (face) x.drawImage(face, o.e % 4 * 160, Math.floor(o.e / 4) * 160, 160, 160, s * 0.13, 0, s * 0.74, s * 0.74); x.font = '900 ' + s * 0.25 + 'px "Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#2b2340'; x.fillText(ETO[o.e][0], s / 2, s * 0.87); } else if (o.n == null) { x.scale(s / 100, s / 100); x.translate(9, 9); x.scale(0.82, 0.82); var p = new Path2D(SHAPE[o.s]); x.lineJoin = 'round'; x.lineWidth = 9; x.strokeStyle = '#2b2340'; x.stroke(p); x.fillStyle = PAL[o.c]; x.fill(p); } else { var f = s * 0.62, n = String(o.n); x.textAlign = 'center'; x.textBaseline = 'middle'; do { x.font = '900 ' + f + 'px "Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif'; f *= 0.94; } while (x.measureText(n).width > s * 0.94); x.fillStyle = '#2b2340'; x.fillText(n, s / 2, s * 0.53); } x.restore(); }
    var plane = keep(new T3.PlaneGeometry(2.0, 2.0)), doors = [0, 1, 2].map(function (i) { var g = new T3.Group(), c = document.createElement('canvas'), x, tx, m; c.width = c.height = 192; x = c.getContext('2d'); tx = keep(new T3.CanvasTexture(c)); tx.colorSpace = T3.SRGBColorSpace; tx.anisotropy = 4; m = new T3.Mesh(plane, keep(new T3.MeshBasicMaterial({ map: tx, transparent: true }))); m.position.set(0, 1.42, 0.30); var body = X.mesh(P.door, keep(X.mat.clone())); g.add(body, m); sc.add(g); g.visible = false; return { g: g, x: x, tx: tx, body: body.children[0].material, hit: 0, out: false }; });
    var cur = new T3.Mesh(keep(new T3.PlaneGeometry(2.75, 3.05)), keep(new T3.MeshBasicMaterial({ color: '#ff7a1a' }))); cur.visible = false; sc.add(cur);
    var NC = 28, chM = keep(X.mat.clone()), chunks = new T3.InstancedMesh(P.chunk.g, chM, NC), cd = [], M = new T3.Matrix4(), Q = new T3.Quaternion(), E = new T3.Euler(), V = new T3.Vector3(), W = new T3.Vector3(); chunks.frustumCulled = false; sc.add(chunks); (function () { var c = new T3.Color(); for (var i = 0; i < NC; i++) { cd.push({ y: -99 }); chunks.setColorAt(i, c); } })();
    function smash(x, z) { var c = new T3.Color(); for (var i = 0; i < NC; i++) { var u = i % 4, v = Math.floor(i / 4) % 5; cd[i] = { x: x - 0.95 + u * 0.63, y: 0.4 + v * 0.55, z: z, vx: (u - 1.5) * 3 + (Math.random() - 0.5) * 4, vy: 3 + v * 1.4 + Math.random() * 3, vz: -9 - Math.random() * 9, r: Math.random() * 6, w: (Math.random() - 0.5) * 14 }; chunks.setColorAt(i, c.set(['#ffffff', '#fff1c9', '#ffd84a', '#ffb3c8'][i % 4])); } chunks.instanceColor.needsUpdate = true; }
    function fly(dt) { for (var i = 0; i < NC; i++) { var d = cd[i]; if (d.y > -40) { d.vy -= 20 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.r += d.w * dt; if (d.y < 0.3 && d.vy < 0 && Math.abs(d.x) < 5) { d.y = 0.3; d.vy *= -0.4; d.vx *= 0.7; d.vz *= 0.7; d.w *= 0.6; d.n = (d.n || 0) + 1; if (d.n > 4) d.y = -99; } } M.compose(V.set(d.x || 0, d.y, d.z || 0), Q.setFromEuler(E.set(d.r || 0, (d.r || 0) * 0.7, 0)), W.setScalar(1)).multiply(P.chunk.m); chunks.setMatrixAt(i, M); } chunks.instanceMatrix.needsUpdate = true; }

    // ---- そりと 乗る子 ----
    var sled = new T3.Group(), body = new T3.Group(), fires = [-0.46, 0.46].map(function (x) { return at(X.mesh(P.fire, keep(new T3.MeshBasicMaterial({ vertexColors: true }))), x, 0.52, 1.7); }), sh = at(X.shadow(2.6, 3.8), 0, 0.1, 0), px = 0, pz = 0, tx = 0, roll = 0, boost = 0, joy = 0, bump = 0; keep(sh.geometry); body.add(X.mesh(P.sled), fires[0], fires[1]); sled.add(body, sh); sled.scale.setScalar(1.12); sc.add(sled);
    var riders = [a[2], a[3], a[4], a[5]].map(function (g, i) { var h = new T3.Group(), n = {}; ['sit', 'win'].forEach(function (k) { if (g[k]) { n[k] = X.mesh(g[k]); h.add(n[k]); } }); h.rotation.y = Math.PI; h.position.set(0, 0.46, 0.05); h.scale.setScalar(1.75); body.add(h); return { h: h, n: n }; });
    var job = null; function go(x, zt, sec, kind) { return new Promise(function (ok) { job = { x0: px, z0: pz, x: x, z: zt, s: X.still ? Math.min(sec, 0.5) : sec, u: 0, k: kind || 'io', ok: ok }; }); }

    // ---- 1コマ ----
    var camZ = null, look = 0; function camera(dt) {
      var tn = Math.tan(25 * Math.PI / 180), low = X.h < 480, tall = cam.aspect < 0.9, need = 5.5 / (tn * cam.aspect), d = Math.max(low ? 7.2 : 9.6, Math.min(need, 21) - 3.6), k = X.still ? 1 : 1 - Math.exp(-dt * 6); if (mode === 'menu') { cam.position.set(X.still ? 5 : 5 + Math.sin(t * 0.3) * 1.5, 3.6, pz + 8.5); cam.lookAt(0, 1.6, pz - 3); cam.fov = tall ? 62 : 46; cam.updateProjectionMatrix(); camZ = null; return; }
      if (mode === 'goal') { cam.fov = tall ? 60 : 46; cam.updateProjectionMatrix(); cam.position.set(X.still ? 0 : Math.sin(t * 0.5) * 3, 4.2, END - 33); cam.lookAt(0, 2, END - 20); return; }
      yu.put(-2.75, 0.06, wallZ(zi, Math.min(wi, 2)) + 5.6); var w = pz + d; camZ = camZ == null ? w : camZ + (w - camZ) * (boost > 0 && !X.still ? 1 - Math.exp(-dt * 4) : k); look += (px * 0.25 - look) * k; cam.fov = 50 + (X.still ? 0 : Math.min(14, boost * 14)); cam.updateProjectionMatrix(); cam.position.set(look, low ? 5.6 : tall ? 8.2 : 6.4, camZ); cam.lookAt(look, low ? 2.5 : tall ? 1.6 : 2.2, camZ - d - 8);
    }
    var air = 0, tw = 0; function trick(j, e) {                                                      // とぶ・すべる・回る（前へ 長く進む時だけ。動きを へらす設定では しない）
      air = tw = 0; if (!MI || X.still || j.z > j.z0 - 5 || j.k === 'in') return; var f = road(pz), long = j.z0 - j.z > 40; if (MI === 1) air = long ? hopY(f) : Math.sin(e * Math.PI) * 1.7; if (MI === 2) { if (long) px = j.x0 + (j.x - j.x0) * e + swing(f); else px += Math.sin(e * Math.PI * 2) * 1.1; } if (MI === 3) { var s = e * e * (3 - 2 * e); tw = Math.PI * 2 * (long ? 2 : 1) * s; }
    }
    function tick(dt) {
      t += dt; joy = Math.max(0, joy - dt); bump = Math.max(0, bump - dt); boost = Math.max(0, boost - dt * 0.55); var ox = px, oz = pz;
      if (job) { var j = job; j.u = Math.min(1, j.u + dt / j.s); var u = j.u, e = j.k === 'in' ? u * u : j.k === 'out' ? 1 - (1 - u) * (1 - u) : u * u * (3 - 2 * u), ex = Math.min(1, u * 1.7); ex = ex * ex * (3 - 2 * ex); px = j.x0 + (j.x - j.x0) * ex; pz = j.z0 + (j.z - j.z0) * e; trick(j, e); if (u >= 1) { job = null; air = tw = 0; j.ok(); } }
      var sp = dt ? (oz - pz) / dt : 0, vx = dt ? (px - ox) / dt : 0; roll += (X.clamp(-vx * 0.05, -0.4, 0.4) - roll) * Math.min(1, dt * 10); sled.position.set(px, 0.08, pz); body.rotation.z = roll + tw; body.position.x = Math.sin(tw) * 1.2; body.rotation.y = X.clamp(-vx * 0.04, -0.35, 0.35) + (bump > 0 && !X.still ? Math.sin(bump * 20) * 0.35 * bump : 0); ground.position.z = pz - 60; body.position.y = air + (1 - Math.cos(tw)) * 1.2 + (X.still ? 0 : Math.abs(Math.sin(t * (sp > 1 ? 15 : 4))) * (sp > 1 ? 0.05 : 0.04)) + (joy && mode === 'goal' && !X.still ? Math.abs(Math.sin(t * 7)) * 0.6 : 0);
      var hot = Math.max(0.35, Math.min(1.9, sp / 22 + boost)); fires.forEach(function (f, i) { f.scale.set(0.8 + hot * 0.3, 0.8 + hot * 0.3, hot * (X.still ? 1 : 0.85 + Math.sin(t * 40 + i * 2) * 0.15)); f.visible = mode !== 'goal'; }); if (sp > 14 && !X.still) X.dot(px + (Math.random() - 0.5) * 1.4, 0.3, pz + 1.8, (Math.random() - 0.5) * 3, 1.5, 4, 0.2, boost > 0.2 ? '#ffd84a' : '#ffffff', 0.4, 4);
      riders.forEach(function (r, i) { r.h.visible = i === who; if (r.n.win) { r.n.win.visible = joy > 0; r.n.sit.visible = !(joy > 0); } });
      doors.forEach(function (d, i) { d.hit = Math.max(0, d.hit - dt); var s = d.hit > 0 && !X.still ? Math.sin(d.hit * 30) * d.hit * 0.4 : 0; d.g.rotation.x = -s * 0.3; d.g.scale.set(1 + s * 0.1, 1 - s * 0.1, 1); }); leaves.forEach(function (l) { l[2] += ((l.open ? 1 : 0) - l[2]) * (X.still ? 1 : Math.min(1, dt * 9)); l[0].rotation.y = l[2] * 1.9; l[1].rotation.y = -l[2] * 1.9; });
      walls.forEach(function (b) { if (!b.on || b.down > 1) return; b.down = X.still ? 2 : b.down + dt * 2.2; b.position.y = -9 * b.down * b.down; b.visible = b.down < 1; if (b === walls[zi * 4 + wi]) doors.forEach(function (d) { d.g.position.y = b.position.y; }); });   // 通りぬけた かべは 下へ しずむ（次のとびらが かくれないように）
      coins.forEach(function (c, i) { if (!c.visible) return; c.rotation.y = X.still ? 0 : t * 3 + i; if (Math.abs(c.position.z - pz) < 2) { c.visible = false; X.burst(c.position.x, c.y0 + 0.3, c.position.z, 5, 3, ['#ffd84a', '#fff3b0']); X.tone(700 + i % 12 * 70, 0.12, 0.09, 'triangle'); } });
      zones.forEach(function (h, i) { h.visible = mode === 'goal' ? i >= ZN - 1 : i >= zi - 1 && i <= zi + 1; }); if (neko) { neko.visible = MI === 4 && (mode === 'goal' || mode !== 'menu' && zi >= zmax - 1); if (mode === 'goal') { neko.position.set(3.4, 0.5 + (X.still ? 0 : Math.abs(Math.sin(t * 6)) * 0.7), END - 22); neko.rotation.y = Math.PI; } else { var nz = Math.max(pz - 7, END - 8); neko.position.x = -5.6; neko.position.z = X.still ? nz : neko.position.z < nz - 30 || neko.position.z > nz + 30 ? nz : neko.position.z + (nz - neko.position.z) * Math.min(1, dt * 3); neko.position.y = 0.8 + (X.still ? 0 : Math.abs(Math.sin(t * (sp > 1 ? 9 : 3))) * 0.35); neko.rotation.y = sp > 1 ? Math.PI : 0.5; } }
      cur.visible = mode === 'pick' && keyOn; if (cur.visible) cur.position.set((sel - 1) * LANE, 1.42, wallZ(zi, wi) + 0.24); fly(dt); camera(dt);
    }

    // ---- ならびの札（画面の上） ----
    function wide(n) { return String(n).split('').reduce(function (a, c) { return a + (c === '.' ? 0.5 : 1); }, 0); }
    function pic(o, cls, k) { if (o.e != null) return '<span class="ds-i e ' + (cls || '') + '" role="img" aria-label="' + (o.d ? o.d + 'は ' : '') + ETO[o.e][1] + '"><i style="background-image:url(' + X.dir + 'img/eto.webp' + X.ver + ');background-position:' + (o.e % 4 * 100 / 3).toFixed(2) + '% ' + Math.floor(o.e / 4) * 50 + '%"></i><small aria-hidden="true">' + ETO[o.e][0] + '</small></span>'; return '<span class="ds-i ' + (cls || '') + (o.n != null ? ' n' : '') + '"' + (o.n == null ? ' role="img" aria-label="' + (CN[o.c] ? CN[o.c] + 'の' : '') + SN[o.s] + '"' : '') + '>' + (o.n != null ? '<b style="--k:' + (k || 0.5) + '">' + o.n + '</b>' : '<svg viewBox="-6 -6 112 112"><path d="' + SHAPE[o.s] + '" fill="' + (PAL[o.c] || '#ffffff') + '" stroke="#2b2340" stroke-width="7" stroke-linejoin="round"/></svg>') + '</span>'; }
    function strip(l, o) {   // o.hide まだ入れていない場所、o.grp かたまりの線、o.dif 間の数、o.pad 右をあけて そろえる数。字の大きさは いちばん長い数に そろえる
      var now = o.hide && o.hide.length ? o.hide[0] : -1, h = '', end = now < 0 ? l.length : Math.max(now + 1, o.upto || 0), n = Math.max(end, o.pad || 0), k = Math.min(0.5, 1.3 / Math.max.apply(null, l.map(function (x) { return x.n == null ? 1 : wide(x.n); })));
      for (var i = 0; i < end; i++) { var un = o.hide && o.hide.indexOf(i) >= 0, c = un ? '<span class="ds-i q' + (i === now ? ' on' : '') + (l[i].d ? ' w' : '') + '">' + (l[i].d ? '<small>' + l[i].d + '</small>' : '') + '？</span>' : l[i].d ? '<span class="ds-w"><small>' + l[i].d + '</small>' + pic(l[i], o.fresh === i ? 'new' : '', k) + '</span>' : pic(l[i], o.fresh === i ? 'new' : '', k); if (o.dif && i) { var e = 0.5 + wide(o.dif[i - 1]) * 0.17; n += e; c = '<span class="ds-p"><em style="--e:' + e + '">' + (!un && o.hide.indexOf(i - 1) < 0 ? o.dif[i - 1] : '') + '</em>' + c + '</span>'; } h += c; if (o.grp && (i + 1) % o.grp === 0 && i < end - 1) h += '<i class="ds-g"></i>'; }
      for (i = end; i < (o.pad || 0); i++) h += '<span class="ds-i"></span>'; return '<div class="ds-l' + (o.dif ? ' d' : '') + '" style="--n:' + n.toFixed(2) + '">' + h + '</div>';
    }
    // まちがえたあと：色と形が べつべつの きまりは、色だけの段と 形だけの段に分ける
    function rows(o) { if (q.kind !== 'two' || !(help > 0)) return strip(q.items, o); return strip(q.items.map(function (x) { return { c: x.c, s: 0 }; }), o) + strip(q.items.map(function (x) { return { c: -1, s: x.s }; }), o); }
    function rule() { return q.unit && q.kind !== 'two' ? 'きまりは <span class="ds-r">' + q.items.slice(0, q.grp).map(function (x) { return pic(x); }).join('') + '</span> の くり返《かえ》し' : 'きまりは「' + q.rule + '」'; }
    var left = [], help = 0, fresh = -1; function board(say) {
      var g = X.$('.ds-b'); if (!g) { g = document.createElement('div'); g.className = 'ds-b'; g.setAttribute('role', 'status'); X.hud.appendChild(g); } if (!q || say === false) { g.style.display = 'none'; return; } g.style.display = '';
      var last = q.kind === 'hole' || q.all ? q.items.length : 0; g.innerHTML = '<p>' + F(say || q.say) + '</p>' + (q.model ? '<div class="ds-m">' + strip(q.model, { grp: help > 0 ? q.grp : 0 }) + '</div>' : '') + rows({ pad: q.model ? q.model.length : 0, hide: left, upto: last, grp: help > 0 && !q.num ? q.grp : 0, dif: help > 0 && q.dif, fresh: fresh });
    }
    function hud() { X.heads(pts(), '★', '<p>' + (zi + 1) + '/' + zmax + '</p>').classList.add('ds-s'); }

    // ---- 操作：とびらをタッチ（キーは 左右で えらんで 決定） ----
    var cv = X.$('canvas'), sel = 1, keyOn = false, picked = null, ray = new T3.Raycaster(), pt = new T3.Vector2();
    function down(e) { if (mode !== 'pick' || X.$('.mi-ov')) return; if (root.Sound) root.Sound.unlock(); var r = cv.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(pt, cam); var o = ray.ray.origin, d = ray.ray.direction, k = (wallZ(zi, wi) + 0.2 - o.z) / d.z, x = o.x + d.x * k, y = o.y + d.y * k; if (k < 0 || Math.abs(x) > 4.9 || y > 4.2 || y < -0.3) return; keyOn = false; choose(X.clamp(Math.round(x / LANE) + 1, 0, 2)); }
    cv.addEventListener('pointerdown', down);
    function btn(k, on) { if (!on || mode !== 'pick') return; if (!keyOn && k !== 'B') { keyOn = true; sel = doors[1].out ? doors[0].out ? 2 : 0 : 1; return; } if (k === 'l' || k === 'r') { var d = k === 'l' ? -1 : 1, n = sel + d; while (doors[n] && doors[n].out) n += d; if (doors[n]) sel = n; } if (k === 'A') choose(sel); }
    function choose(i) { if (mode !== 'pick' || doors[i].out) return; mode = 'run'; var f = picked; picked = null; f(i); }
    function ask() { mode = 'pick'; return new Promise(function (ok) { picked = ok; }); }

    // ---- 遊びの流れ ----
    var log = [], zmax = ZN; function pts() { return Array.from({ length: +S.n }, function (_, i) { return X.stars(log, i); }); }
    function setDoors(w) { doors.forEach(function (d, i) { draw(d.x, q.doors[w][i], 192); d.tx.needsUpdate = true; d.out = false; d.hit = 0; d.body.color.set('#ffffff'); d.g.visible = true; d.g.position.set((i - 1) * LANE, 0, wallZ(zi, w)); }); }
    function note(ok) { log.push({ q: X.mine({ z: zi, w: wi, kind: q.kind }, who), ok: ok }); }
    async function wall(w) {
      wi = w; var zw = wallZ(zi, w), first = true, my = q; setDoors(w); help = 0; board(); await go(0, zw + 8.5, w ? 0.9 : 1.3, w ? 'out' : 'io');
      for (;;) {
        var i = await ask(); X.tip(''); X.noise(0.5, 0.12, 500); await go((i - 1) * LANE, zw + 1.6, 0.42, 'in');
        if (i === q.ans[w]) { doors[i].g.visible = false; walls[zi * 4 + w].on = true; smash((i - 1) * LANE, zw); X.noise(0.35, 0.3, 260); X.tone(120, 0.3, 0.25, 'square', 50); X.snd(first ? 'friend' : 'get'); joy = 0.9; note(first); fresh = left.shift(); help = 0; board(); hud(); X.msg(my.eto ? ETO[my.items[my.hide[w]].e][1] + '！' : first ? 'ドッカーン！' : 'いいぞ！', 'ok dg', 0.9); if (my.eto) X.tell(my.rules[w]); await go((i - 1) * LANE, zw - 3.2, 0.28, 'out'); return; }
        first = false; help++; doors[i].hit = 0.7; if (sel === i) sel = [1, 0, 2].filter(function (x) { return x !== i && !doors[x].out; })[0]; doors[i].out = true; doors[i].body.color.set('#8d8aa5'); bump = 0.8; X.snd('put'); X.tone(200, 0.25, 0.15, 'sine', 420); X.tip(F('ぼよーん！　') + F(q.eto ? (help > 1 ? q.rules : q.hints)[w] : help > 1 ? rule() : q.hint)); if (q.eto && (X.small || help > 1)) X.tell((help > 1 ? q.rules : q.hints)[w]); board(); await go(0, zw + 8.5, 0.6, 'out');
      }
    }
    // 区間の終わり：どんなきまりだったかを えらぶ。合うと 金の道を ロケットで進む
    async function gate() {
      wi = 3; var zw = gateZ(zi), first = true, bad = []; help = 0; fresh = -1; await go(0, zw + 7.5, 0.9, 'out');
      for (;;) {
        var i = await new Promise(function (ok) {
          board(false); var see = q.eto ? (bad.length ? strip(q.items, { hide: q.hide.slice(q.gi), all: 1, upto: q.items.length }) : '') : (q.model ? '<div class="ds-m">' + strip(q.model, { grp: bad.length ? q.grp : 0 }) + '</div>' : '') + rows({ pad: q.model ? q.model.length : 0, hide: [], grp: bad.length && !q.num ? q.grp : 0, dif: bad.length && q.dif });
          var v = X.ov('<div class="mi-pn ds-q">' + see + '<h2>' + q.ask + '</h2><div class="ds-o' + (q.eto ? ' e' : '') + '">' + q.opts.map(function (o, i) { return '<button data-i="' + i + '"' + (bad.indexOf(i) >= 0 ? ' disabled' : '') + '>' + (typeof o === 'string' ? o : o.e != null ? pic(o) : strip(o, {})) + '</button>'; }).join('') + '</div>' + (bad.length ? '<p class="mi-say ng">' + (q.eto ? (bad.length > 1 ? q.rules : q.hints)[q.gi] : bad.length > 1 ? 'きまりは「' + q.rule + '」' : q.hint) + '</p>' : '') + '</div>', 'low'), done = false, yo = bad.length ? { done: function () {} } : X.yomu({ mieru: 1, q: q.ask, k: 'gate' + zi + (q.rule || '') }, v, v.querySelector('h2'), who, 1);   // 数えるのは 1回目だけ。とびらの絵を見て考える問題なので、はじめから全部出す
          v.addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (!b || b.disabled || done || yo.shut || e.isTrusted && Date.now() - v.made < 300) return; done = true; yo.done(+b.dataset.i === q.good); X.off(); ok(+b.dataset.i); });
        });
        if (i === q.good) break; first = false; help = 1; bad.push(i); X.snd('put'); await X.wait(60);
      }
      note(first); hud(); q = null; board(); leaves[zi].open = true; X.snd('friend'); joy = 1.2; X.burst(0, 3, zw, 30, 5); X.msg(first ? 'ロケット ダッシュ！' : 'せいかい！', 'ok dg', 1.2); if (first) { coins.forEach(function (c) { if (c.z0 === zi) c.visible = true; }); boost = 1.6; X.noise(1.6, 0.16, 900); }
      var nz = -(zi + 1) * ZL, lf = leaves[zi], gt = walls[zi * 4 + 3]; doors.forEach(function (d) { d.g.visible = false; }); await X.wait(250); X.later(function () { gt.on = true; lf.forEach(function (o, i) { if (i < 2) o.visible = false; }); }, first ? 500 : 650); await go(0, nz + 6, first ? 2.1 : 2.6, 'io');
    }
    function reset() { coins.forEach(function (c) { c.visible = false; }); leaves.forEach(function (l) { l.open = false; l[2] = 0; l[0].visible = l[1].visible = true; }); walls.forEach(function (b) { b.on = false; b.down = 0; b.position.y = 0; b.visible = true; }); }
    // コイン：とびら3つとも1回目で1、門が1回目で1（1問ずつ数えると、当てずっぽうでも上限の8割に とどくため）
    function good(l) { var n = 0; for (var z = 0; z < ZN; z++) { var a = l.filter(function (x) { return x.q.z === z; }); if (a.length < 4) continue; if (a.slice(0, 3).every(function (x) { return x.ok; })) n++; if (a[3].ok) n++; } return n; }
    // 十二支を おぼえたか：はじめて・次の日・1週間後に、遊ぶ前に3つだけ聞く。合っていたかは見せない・コインにも星にも数えない。残すのは お子さんの記録の kura.eto（t＝日と 合った[1/0]、n＝遊んだ回数）だけ
    var KU = X.opt.kura; function day() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    function book(f) { if (!KU) return; if (!KU.d) { try { KU.d = JSON.parse(localStorage.getItem('shima-kura') || 'null'); } catch (e) {} KU.d = KU.d || {}; } var b = KU.d.eto = KU.d.eto || { n: 0, t: [] }; if (f) { f(b); if (KU.save) KU.save(KU.d); } return b; }
    async function quiz() {
      var b = book(), r = []; if (!b || !C.etoWhen(b.t, day())) return; var l = C.etoTest(), my = mode; mode = 'run';
      for (var i = 0; i < l.length; i++) r.push(await new Promise(function (ok) { var u = l[i], v = X.ov('<div class="mi-pn ds-q"><h2>' + ETO[u.a][1] + 'の つぎは だれ？</h2><div class="ds-o e">' + u.opts.map(function (e, k) { return '<button data-i="' + k + '">' + pic({ e: e }) + '</button>'; }).join('') + '</div><p>はじめる 前《まえ》に 3つだけ。わからない ときは、おもった ものを おしてね（' + (i + 1) + '/3）</p></div>', 'low'), done = false; v.addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (!b || done || e.isTrusted && Date.now() - v.made < 300) return; done = true; X.off(); X.snd('put'); ok(+b.dataset.i === u.good ? 1 : 0); }); }));
      book(function (b) { b.t.push({ d: day(), r: r }); }); mode = my;
    }
    async function game() {
      var re = X.re, old = re ? re.old : [{}, {}, {}, {}]; X.re = null; team = X.begin(S, re && re.st); if (MI === 4 && !re && team.n < 2) { await quiz(); } log = X.log = re ? re.log : []; reset(); X.bgm(root.Bgm && root.Bgm.LOOP && root.Bgm.LOOP.mini2 ? 'mini2' : 'field'); camZ = null; boost = 0; zmax = team.n === 4 ? 4 : ZN;   // 4人の時は 1人1区間ずつ
      for (zi = re ? re.zi : 0; zi < zmax; zi++) {
        who = (team.st + zi) % team.n; q = re ? re.q : MI === 4 ? C.eto(X.lv(S, who), zi) : C.make(X.lv(S, who), team.n > 1 ? (Math.floor(zi / team.n) + team.st) * 2 : zi, null, old[who]); if (re || !zi) { px = 0; pz = -zi * ZL + 6; camZ = null; } var w0 = re ? re.w : 0; re = null; X.mark({ zi: zi, w: w0, q: q, old: old, st: team.st }); left = q.hide.slice(w0); fresh = -1; mode = 'run'; if (team.n > 1) X.turn(who, 1.2); hud(); if (!zi && MI !== 4) X.tip('きまりに 合《あ》う とびらを タッチ！'); if (MI === 4 && zi === zmax - 1) { X.msg('ねこまたと きょうそう！', 'dg', 1.8); X.tell('ねこまたが きた。ゴールまで きょうそう！'); }
        for (var w = w0; w < C.WALLS; w++) { await wall(w); X.mark({ zi: zi, w: w + 1, q: q, old: old, st: team.st }); } await gate();
      }
      await finish();
    }
    async function finish() {
      var v = pts(), end = -zmax * ZL; X.$('.mi-ps').style.display = 'none'; X.hud.querySelectorAll('.pt-s,.ds-b').forEach(function (e) { e.style.display = 'none'; }); X.tip(''); who = v.indexOf(Math.max.apply(null, v)); zi = ZN; if (end !== END) { pz = END + 10; px = 0; } boost = 1; await go(0, END - 21.5, 1.6, 'out'); mode = 'goal'; px = 0; X.bgm('win'); joy = 9; X.burst(0, 5, END - 21, 70, 6); X.msg('ゴール！', 'big', 2); await X.wait(2400);
      var mine = log.filter(function (x) { return !x.q.two; });
      if (MI === 4) { book(function (b) { b.n++; }); if (await X.done({ game: 'dash', lv: S.lv, t: 'ゴール！', medal: v[0] > 20 ? '金《きん》メダル' : v[0] > 13 ? '銀《ぎん》メダル' : '銅《どう》メダル', v: v, u: '★', more: '<b>むかしばなし</b><br>ねこは、ねずみに ちがう 日《ひ》を おしえられて、じゅうにしに 入《はい》れなかったんだって。', right: 0, total: 0, log: log })) start(); return; }
      if (await X.done({ game: 'dash', lv: S.lv, t: 'ゴール！', medal: v[0] > 20 ? '金《きん》メダル' : v[0] > 13 ? '銀《ぎん》メダル' : '銅《どう》メダル', v: v, u: '★', more: v.length < 2 ? X.score(log, false) : '', right: good(mine), total: mine.length / 2, log: log })) start();
    }
    async function start() {
      mode = 'menu'; reset(); q = null; who = 0; zi = 0; wi = 0; px = 0; pz = 0; job = null; joy = 0; boost = 0; doors.forEach(function (d) { d.g.visible = false; }); X.bgm('town');
      q = C.make('a', 0); setDoors(0); q = null;
      await X.menu('ドッカン ダッシュ', 'ならびの つづきは どれ？<br>とびらへ ドッカン！', X.rows(), S); game();
    }
    return { men: men, start: start, guide: function () { return mode !== 'pick' ? null : { k: 'pick', path: [0, 1, 2].filter(function (i) { return !doors[i].out; }).map(function (i) { return X.px((i - 1) * LANE, 1.4, wallZ(zi, wi) + 0.3); }), say: q && q.eto ? q.say : 'つぎに 来《く》るのは どれかな。とびらを タッチしてね' }; }, tick: tick, S: S, part: function (l) { return MI === 4 ? 0 : good(l.filter(function (x) { return !x.q.two; })); }, btn: btn, choose: choose, mode: function () { return mode; }, get now() { return q; }, get wi() { return wi; }, get zi() { return zi; }, end: function () { cv.removeEventListener('pointerdown', down); own.forEach(function (o) { o.dispose(); }); } };
  });
})(window);
