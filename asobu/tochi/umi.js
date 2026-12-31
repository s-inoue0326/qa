// 海の中（本人 12-28「海に入って歩いていますが、海は潜れるようにしてください」）。東の灯台のまわりの海を深くして、泳ぐ・もぐる。soto.js より先に読む（無い時は、海は今までどおり浅い）
//  操作：左で泳ぐ。緑「もぐる」を押している間 下へ、オレンジ「うえへ」で上へ。はなすと その深さで止まる。息は切れない・けがもしない。岩に当たったら 自動で こえる。浅い所へ行けば そのまま歩ける
//  貝：海の底に1日6こ。問題を1つ解くと開いて、材料が出る（ただで集まる道を作らない）。しずんだ船の宝箱も 1日1回・問題1つ
(function (root) {
  'use strict';
  var X0 = 78, DEEP = 9, SEA = -0.28, FLOAT = -1.45, N = 6, EDGE = 134, SHIP = { x: 116, z: 30 };   // X0＝ここから東が深い、FLOAT＝水面に うかんでいる時の足の高さ、N＝1日に出る貝
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  // 海の底の高さ。H＝soto.js の高さの表（陸でない所は -1）。陸から 3マスは浅いまま、そこから だんだん深く。外の海は 東西南北どこでも泳げる（前は 東だけで、ほかは 歩ける浅い海だった。12-31「外に出れない、潜れない」）。世界のはしからつながっていない池や、細い川は 浅いまま
  function dig(H, R, noise, ease) {
    var S = R * 2, n = S * S, D = new Float32Array(n), O = new Uint8Array(n), Q = [], x, z, i, at = function (x, z) { return x < 0 || z < 0 || x >= S || z >= S ? 99 : D[z * S + x]; }, wet = function (x, z) { if (x < 0 || z < 0 || x >= S || z >= S) return; var k = z * S + x; if (H[k] < 0 && !O[k]) { O[k] = 1; Q.push(k); } };
    for (i = 0; i < S; i++) { wet(i, 0); wet(i, S - 1); wet(0, i); wet(S - 1, i); } while (Q.length) { i = Q.pop(); x = i % S; z = (i - x) / S; wet(x + 1, z); wet(x - 1, z); wet(x, z + 1); wet(x, z - 1); }
    for (i = 0; i < n; i++) D[i] = H[i] >= 0 ? 0 : 99;
    for (z = 0; z < S; z++) for (x = 0; x < S; x++) D[z * S + x] = Math.min(D[z * S + x], at(x - 1, z) + 1, at(x, z - 1) + 1, at(x - 1, z - 1) + 1.4, at(x + 1, z - 1) + 1.4);
    for (z = S - 1; z >= 0; z--) for (x = S - 1; x >= 0; x--) D[z * S + x] = Math.min(D[z * S + x], at(x + 1, z) + 1, at(x, z + 1) + 1, at(x + 1, z + 1) + 1.4, at(x - 1, z + 1) + 1.4);
    for (z = 0; z < S; z++) for (x = 0; x < S; x++) {
      var d = D[z * S + x], X = x - R, Z = z - R, q; if (d <= 3 || !O[z * S + x]) continue; q = Math.min(6, (d - 3) * 0.6); if (q > 1.5) q += (noise(X, Z, 12, 21) - 0.5) * 6 * ease((q - 1.5) / 3);
      i = Math.max(0, Math.hypot(X + 0.5 - SHIP.x, Z + 0.5 - SHIP.z) - 7) / 6; if (i < 1) q += (7 - q) * ease(1 - i); H[z * S + x] = -1 - Math.round(clamp(q, 0, DEEP - 1));
    }
  }
  // しずんだ船（ブロック）。まん中が 0,0、底が y＝0。上に あなが あいていて、中の宝箱が見える
  var CH = [0, 1, 0]; function ship(p) {
    var x, z, y; for (x = -5; x < 6; x++) for (z = -2; z < 3; z++) { var w = x > 3 ? 5 - x : x < -4 ? 1 : 2; if (Math.abs(z) > w) continue; p(x, 0, z, 'ita'); if (Math.abs(z) === w || x === -5 || x === 5) for (y = 1; y < 3; y++) if (!(z === 2 && (x === 0 || x === 1 || x === -1)) && !(y === 2 && (x === 3 || x === -2))) p(x, y, z, 'maruta'); }
    for (y = 1; y < 7; y++) p(-3, y, 0, 'maruta'); [[4, 1], [4, -1]].forEach(function (q) { p(q[0], 1, q[1], 'ita'); });
  }
  var CE = null; function cells(C) { if (CE) return CE; CE = {}; ship(function (x, y, z, n) { CE[x + ',' + y + ',' + z] = C.KEY[n].id * 4; }); return CE; }
  function shipY(top) { return top(SHIP.x, SHIP.z); }
  function solid(C, top, x, y, z) { if (x < SHIP.x - 6 || x > SHIP.x + 6 || z < SHIP.z - 3 || z > SHIP.z + 3) return false; var h = y - shipY(top); return (x - SHIP.x) + ',' + h + ',' + (z - SHIP.z) in cells(C) || root.TochiUmi.full && x === SHIP.x + CH[0] && h === CH[1] && z === SHIP.z + CH[2]; }
  function sea(x, z) { return x < 200 && Math.max(Math.abs(x), Math.abs(z)) > 40; }   // 町と、へや（x が 200 より先）の外
  function deep(top, x, z) { return sea(x, z) && top(Math.floor(x), Math.floor(z)) < -1; }
  // きょう 貝が出る所。灯台の北・東・南を6つに分けて、深さ4より下の平らな所に1つずつ（日にちで場所が変わる）
  function spots(top, hash, day) {
    var s = +String(day).replace(/\D/g, '') % 9973 || 1, l = []; for (var i = 0; i < N; i++) for (var k = 0; k < 400; k++) { var a = ((i + hash(k, i, s)) / N - 0.5) * 4, r = 14 + hash(i, k, s + 7) * 30, x = Math.round(102 + Math.cos(a) * r), z = Math.round(Math.sin(a) * r * (Math.cos(a) > 0 ? 1.3 : 1)), y; if (x > 131 || x < X0 + 8) continue; y = top(x, z); if (y > -4 || Math.hypot(x - SHIP.x, z - SHIP.z) < 9 || root.TochiUmiie && Math.hypot(x - root.TochiUmiie.DOOR[0], z - root.TochiUmiie.DOOR[1]) < 9 || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (d) { return top(x + d[0], z + d[1]) !== y; }) || l.some(function (q) { return Math.hypot(q.x - x, q.z - z) < 9; })) continue; l.push({ i: i, x: x + 0.5, y: y, z: z + 0.5 }); break; } return l;
  }
  // 海そう・さんご・石（soto.js が 16×16 を作る時に呼ぶ）
  var CO = ['#ff7f9e', '#ffa65c', '#c98bff', '#ffd45e'];
  function plant(out, box, hash, x, z, h) {
    var v = hash(x, z, 91), w = hash(x, z, 92), i, a = x + 0.5, b = z + 0.5; if (Math.abs(x - SHIP.x) < 7 && Math.abs(z - SHIP.z) < 4 || root.TochiUmiie && Math.hypot(x - root.TochiUmiie.DOOR[0], z - root.TochiUmiie.DOOR[1]) < 7) return;
    if (v < 0.035) { var n = Math.min(-h - 2, 2 + Math.floor(w * 4)), s = 0; for (i = 0; i < n; i++) { s = (hash(x, z, 93 + i) - 0.5) * 0.34; box(out, [a - 0.17 + s, h + i, b - 0.17 - s, a + 0.17 + s, h + i + 1.02, b + 0.17 - s], i % 2 ? '#3fae63' : '#2f9457'); box(out, [a + (i % 2 ? 0.1 : -0.55) + s, h + i + 0.5, b - 0.1 - s, a + (i % 2 ? 0.55 : -0.1) + s, h + i + 0.66, b + 0.1 - s], '#6fd07f'); } }
    else if (v < 0.06) { var c = CO[Math.floor(w * 4)]; box(out, [a - 0.14, h, b - 0.14, a + 0.14, h + 0.9, b + 0.14], c); [[1, 0, 0.35], [-1, 0, 0.55], [0, 1, 0.45], [0, -1, 0.3]].forEach(function (d) { var u = a + d[0] * 0.38, t = b + d[1] * 0.38; box(out, [Math.min(a, u) - 0.1, h + d[2], Math.min(b, t) - 0.1, Math.max(a, u) + 0.1, h + d[2] + 0.18, Math.max(b, t) + 0.1], c); box(out, [u - 0.1, h + d[2], t - 0.1, u + 0.1, h + d[2] + 0.55, t + 0.1], c); }); }
    else if (v < 0.072) { box(out, [a - 0.45, h, b - 0.4, a + 0.4, h + 0.5, b + 0.45], '#8d93a8'); box(out, [a - 0.2, h + 0.5, b - 0.2, a + 0.3, h + 0.75, b + 0.25], '#a2a8b6'); }
  }

  // ---- 画面。o＝{ T3, scene, V, C, still, day(), sky()＝空と明るさを もとにもどす, snd, msg, opt: opt.umi, top, hash, far＝遠くの海の面（もぐる間は かくす） } ----
  function run(o) {
    if (o.top(SHIP.x, SHIP.z) > -5) return null;                                 // 前に umi.js が読めず、海が浅いまま作られた時は 使わない
    var T3 = o.T3, K = o.V.kit, C = o.C, top = o.top, U = { on: false, under: false }, own = [], t = 0, told = 0, box = function (out, a, c, k) { var l = K.rgb(c); K.F.forEach(function (d) { out.face(d.v.map(function (v) { return [v[0] ? a[3] : a[0], v[1] ? a[4] : a[1], v[2] ? a[5] : a[2]]; }), k == null ? 1 : k, l, [d.l, d.l, d.l, d.l], [0, 0, 0, 0]); }); };
    function keep(m, vis) { own.push(m); m.visible = !!vis; o.scene.add(m); return m; }
    // 下から見上げた水面・あわ・魚
    var sg = new T3.PlaneGeometry(30, 30); sg.rotateX(Math.PI / 2); var surf = keep(new T3.Mesh(sg, new T3.MeshBasicMaterial({ map: halo('255,255,255'), color: '#b8f0ff', transparent: true, depthWrite: false, fog: false })));
    var M4 = new T3.Matrix4(), Q = new T3.Quaternion(), E = new T3.Euler(), P3 = new T3.Vector3(), S3 = new T3.Vector3(), BN = 14, bub = [], bm = keep(new T3.InstancedMesh(new T3.OctahedronGeometry(1, 1), new T3.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: 0.75 }), BN)), bt = 0; bm.frustumCulled = false; for (var i = 0; i < BN; i++) bub.push({ x: 0, y: 0, z: 0, l: 0, s: 0 });
    function fishy(body, fin, belly) { var g = new K.Out(); box(g, [-0.17, -0.26, -0.5, 0.17, 0.26, 0.42], body); box(g, [-0.19, -0.28, -0.1, 0.19, -0.05, 0.34], belly); box(g, [-0.06, -0.3, -0.95, 0.06, 0.3, -0.5], fin); box(g, [-0.05, 0.24, -0.25, 0.05, 0.46, 0.15], fin); box(g, [-0.2, 0.0, 0.2, 0.2, 0.14, 0.33], '#23233a'); return K.geo(g); }
    var HOME = [[114, -3.4, -20], [104, -3.2, 28], [122, -4.2, 14], [104, -3.6, 44], [118, -4, -42], [104, -3.2, -34]], KIND = [['#ff9f43', '#ffffff', '#fff0d0', 0.55], ['#4f8dff', '#ffe14d', '#cfe2ff', 0.45], ['#ff7fb0', '#c95cff', '#ffe3f0', 0.7]], fish = KIND.map(function (k, n) { var m = keep(new T3.InstancedMesh(fishy(k[0], k[1], k[2]), K.M, 12)); m.frustumCulled = false; m.userData = { h: [HOME[n], HOME[n + 3]], s: k[3], n: n }; return m; });
    function swim1() { fish.forEach(function (m) { var d = m.userData, u = o.still ? 3 : t; for (var i = 0; i < 12; i++) { var h = d.h[i % 2], r = 4 + (i * 7 % 5) * 0.9, w = (0.22 + d.n * 0.05) * (i % 2 ? -1 : 1), a = u * w + (i >> 1) * 0.42 + d.n, y = Math.min(-1.3, h[1] + Math.sin(u * 0.7 + i) * 0.5 - (i % 3) * 0.6), x = h[0] + Math.cos(a) * r, z = h[2] + Math.sin(a) * r * 0.8; y = Math.max(y, top(Math.floor(x), Math.floor(z)) + 0.6); E.set(0, Math.atan2(-Math.sin(a) * w, Math.cos(a) * 0.8 * w) + (o.still ? 0 : Math.sin(u * 7 + i) * 0.16), 0); M4.compose(P3.set(x, y, z), Q.setFromEuler(E), S3.setScalar(d.s)); m.setMatrixAt(i, M4); } m.instanceMatrix.needsUpdate = true; }); }
    // 貝と、しずんだ船
    var SH = !o.opt ? [] : spots(top, o.hash, o.opt.day), got = {}, pearl = new T3.MeshBasicMaterial({ color: '#fff7fd', fog: false }), glow = new T3.SpriteMaterial({ map: halo(), transparent: true, depthWrite: false, fog: false }), PM = new T3.MeshBasicMaterial({ color: '#fff0a8', transparent: true, opacity: 0.32, depthWrite: false, side: T3.DoubleSide }); if (o.opt) (o.opt.got || []).forEach(function (i) { got[i] = 1; });
    function halo(k) {   // 丸い ぼんやりした光
      k = k || '255,240,170'; var c = document.createElement('canvas'), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31), m; c.width = c.height = 64; g.addColorStop(0, 'rgba(' + k + ',.92)'); g.addColorStop(0.4, 'rgba(' + k + ',.42)'); g.addColorStop(1, 'rgba(' + k + ',0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); m = new T3.CanvasTexture(c); m.colorSpace = T3.SRGBColorSpace; return m; }
    var lo = new K.Out(), hi = new K.Out(); [[lo, 0, '#ffb3cf', '#ff8db5'], [hi, 0, '#ffc6db', '#ff9dc0']].forEach(function (q) { box(q[0], [-0.85, 0, -0.62, 0.85, 0.24, 0.62], q[2]); for (var i = -2; i < 3; i++) box(q[0], [i * 0.34 - 0.1, -0.04, -0.7, i * 0.34 + 0.1, 0.3, 0.74], q[3]); }); lo = K.geo(lo); hi = K.geo(hi);
    SH.forEach(function (s) { var g = new T3.Group(), b = new T3.Mesh(lo, K.M), h = new T3.Mesh(hi, K.M); h.position.set(0, 0.24, -0.6); var c = new T3.Group(); c.add(h); h.position.set(0, 0, 0.6); c.position.set(0, 0.3, -0.6); g.add(b); g.add(c); s.p = new T3.Mesh(new T3.IcosahedronGeometry(0.27, 1), pearl); s.p.position.set(0, 0.48, 0.05); g.add(s.p); s.l = new T3.Sprite(glow); s.l.scale.set(3, 3, 1); s.l.position.y = 1; g.add(s.l); s.b = pole(-s.y + 2.5); g.add(s.b); s.c = c; g.position.set(s.x, s.y, s.z); g.rotation.y = s.i * 1.3; keep(g, true); s.g = g; show(s); });
    // 水面の上まで とどく光（うかんでいる時に、貝や船のある所が 分かる）
    function pole(h) { var m = new T3.Mesh(new T3.CylinderGeometry(0.3, 0.3, h, 8, 1, true), PM); m.position.y = h / 2; return m; }
    function show(s) { var g = !!got[s.i]; s.p.visible = s.l.visible = s.b.visible = !g; s.c.rotation.x = g ? -1.5 : -0.62; }
    var sy = shipY(top), sp = null, sm = o.V.lot(cells(C)), cb = o.V.item(C.KEY.takara.id), cl = new T3.Sprite(glow); sm.position.set(SHIP.x, sy, SHIP.z); keep(sm, true); cb.scale.setScalar(1.25); cb.position.set(SHIP.x + CH[0] + 0.5, sy + CH[1] + 0.62, SHIP.z + CH[2] + 0.5); keep(cb, true); sp = pole(-sy + 4); sp.position.set(SHIP.x + 0.5, sy + 2 - sy / 2, SHIP.z + 0.5); sp.scale.set(2, 1, 2); keep(sp, true); cl.scale.set(4, 4, 1); cl.position.set(SHIP.x + 0.5, sy + 2.6, SHIP.z + 0.5); keep(cl, true);
    function chest() { var on = !!(o.opt && o.opt.box()); cb.visible = cl.visible = root.TochiUmi.full = on; if (sp) sp.visible = on; return on; }
    U.near = function (q) {                                                      // 近くの貝・宝箱。{ k, s 貝 } か { k:'soko' }
      if (!o.opt || q.x < X0 || q.x > 200) return null; for (var i = 0; i < SH.length; i++) { var s = SH[i]; if (!got[s.i] && Math.hypot(q.x - s.x, q.z - s.z) < 2.4 && q.y - s.y < 2.6) return { k: 'kai' + s.i, s: s }; } if (cb.visible && Math.hypot(q.x - cb.position.x, q.z - cb.position.z) < 2.6 && Math.abs(q.y - sy - 1) < 3) return { k: 'soko' }; return null;
    };
    U.open = function (s) { got[s.i] = 1; show(s); }; U.chest = chest; U.shells = SH; chest();

    // ---- 泳ぐ。A＝歩く人（Aruku3D.make）の step と動きを、海の中だけ 差しかえる ----
    var A = null, ph = 0, th = 0, lab = null, lost = 0, back = 0;
    U.wear = function (a) {
      A = a; U.on = false; var p = A.player, step = p.step, h = A.hito, tick = h && h.tick;
      p.step = function (dt, wx, wz, jump) {
        dt = Math.min(dt, 0.05); var dp = deep(top, p.x, p.z), f = dp ? 0 : 1; if (!U.on) { if (!dp || p.y > -0.95) return step(dt, wx, wz, jump); U.on = true; p.vy *= 0.3; splash(); label(true); if (!told) { told = 1; o.msg('海《うみ》だ！ <b>「もぐる」</b>を おすと、<br>海《うみ》の中《なか》へ 行《い》けるよ。', 4500); } }
        else if (f && (!sea(p.x, p.z) || p.y > top(Math.floor(p.x), Math.floor(p.z)) - 0.06)) { U.on = false; label(false); p.vy = 0; if (h) { h.n.rotation.x = 0; h.n.position.z = 0; } if (sea(p.x, p.z)) splash(); return step(dt, wx, wz, false); }
        var act = down(), sp = 4.7, k = 1 - Math.exp(-dt * 5), ty = jump ? 3.7 : act ? -3.7 : p.y > FLOAT - 0.3 ? (FLOAT - p.y) * 4 : 0; if (p.block > (act ? 0.45 : 0.12)) ty = Math.max(ty, 2.8); if (p.y > FLOAT - 0.8) ty = Math.min(ty, (FLOAT - p.y) * 6);
        var e0 = EDGE - Math.abs(p.x), e1 = EDGE - Math.abs(p.z); if (e0 < 5) wx = wx * Math.sign(p.x) > 0 ? wx * Math.max(0, e0 / 5) : wx; if (e1 < 5) wz = wz * Math.sign(p.z) > 0 ? wz * Math.max(0, e1 / 5) : wz;   /* 世界のはし：進むほど ゆっくりになって 止まる（かべに ぶつからない・ふちが見えない） */
        p.vx += (wx * sp - p.vx) * k; p.vz += (wz * sp - p.vz) * k; p.vy += (ty - p.vy) * (1 - Math.exp(-dt * 6)); var hit = false, n = Math.max(1, Math.ceil(dt * 60)), q = dt / n;
        for (var i = 0; i < n; i++) { hit = go(p.vx * q, 0) || hit; hit = go(0, p.vz * q) || hit; if (p.free(p.x, p.y + p.vy * q, p.z)) p.y += p.vy * q; else p.vy = 0; }
        p.block = hit ? (p.block || 0) + dt : 0; p.speed = Math.hypot(p.vx, p.vz); if (Math.hypot(wx, wz) > 0.1) p.yaw = root.Aruku3D.wrap(p.yaw + root.Aruku3D.wrap(Math.atan2(-wx, -wz) - p.yaw) * (1 - Math.exp(-dt * 9))); p.on = true; p.ride = null; p.airT = 0; p.dash = 0; p.land = 0; p.lift *= Math.exp(-dt * 10); return p;
      };
      function go(dx, dz) {                                                      // 横へ。水面の近くでは、浅い所（1段上）へ そのまま上がる
        if (!dx && !dz) return false; var x = p.x + dx, z = p.z + dz; if (p.free(x, p.y, z)) { p.x = x; p.z = z; return false; } if (p.y > FLOAT - 0.35 && p.free(x, -0.99, z)) { p.lift -= -0.99 - p.y; p.x = x; p.z = z; p.y = -0.99; return false; } if (dx) p.vx *= 0.3; else p.vz *= 0.3; return true;
      }
      if (h) h.tick = function (q, dt, still) {
        tick(q, dt, still); if (!U.on) return; var r = Math.min(1.1, q.speed / 4.7), e = 1 - Math.exp(-dt * 7), up = q.y > FLOAT - 0.5, w = Math.max(-0.4, r * (up ? 0.75 : 1.25) - q.vy * 0.07); th += (w - th) * e; ph += dt * (2.6 + r * 7); h.n.rotation.x = th; h.n.position.y = 0.85 * (1 - Math.cos(th)) + (still ? 0 : Math.sin(t * 1.8) * 0.05); h.n.position.z = -0.85 * Math.sin(th);
        var kick = Math.sin(ph) * (0.25 + r * 0.45), st = Math.sin(ph * 0.45), g = h.q; if (g.legR) { g.legR.rotation.x = kick; g.legL.rotation.x = -kick; } if (g.armR) { g.armR.rotation.x = -(1.2 + r * 0.7) - st * 0.9 * (0.3 + r); g.armL.rotation.x = g.armR.rotation.x; g.armR.rotation.z = -0.35 - 0.25 * r * (1 - st); g.armL.rotation.z = -g.armR.rotation.z; } if (g.body) g.body.rotation.x = g.body.rotation.y = 0;
      };
      lab = [].map.call(A.pad.el.querySelectorAll('.ar-j'), function (b) { return { b: b, h: b.innerHTML }; }); dn = kv = false; button(); root.addEventListener('keydown', key); root.addEventListener('keyup', key);
    };
    // 海の中のボタン：「たたく」は どこでも同じ場所・同じ青（本人 12-29）。オレンジは「うえへ」に、「もぐる」は「たたく」の上に もう1つ出す。キーは v、コントローラーは ZL・ZR
    function label(on) { if (dvb) dvb.classList.toggle('sasoi', on && !nare && !o.still); if (A) { var bx = A.pad.el.closest('.tc'); if (bx) bx.classList.toggle('sw', on); } if (!on) dn = kv = false; (lab || []).forEach(function (l) { l.b.innerHTML = !on ? l.h : arrow('M5 11l7-7 7 7M5 19l7-7 7 7', 'うえへ'); }); }
    function arrow(p, n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="' + p + '"/></svg><b>' + n + '</b>'; }
    var dn = false, kv = false, dvb = null, nare = false; function button() {   // 緑の「もぐる」は、1回押すまで ふくらんで さそう（字が読めなくても、もぐれると分かるように）
      var b = document.createElement('div'); b.className = 'ar-b tc-dv'; dvb = b; b.innerHTML = arrow('M5 5l7 7 7-7M5 13l7 7 7-7', 'もぐる'); A.pad.el.appendChild(b); function set(v) { return function (e) { e.stopPropagation(); if (e.cancelable) e.preventDefault(); dn = v; b.classList.toggle('on', v); if (v) { nare = true; b.classList.toggle('sasoi', false); A.pad.used = true; try { b.setPointerCapture(e.pointerId); } catch (x) {} } }; }
      b.addEventListener('pointerdown', set(true)); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) { b.addEventListener(k, set(false)); });
    }
    function key(e) { if (!A || !A.pad.el.isConnected) return root.removeEventListener('keydown', key), root.removeEventListener('keyup', key); if (e.key === 'v' || e.key === 'V') kv = e.type === 'keydown' && !e.ctrlKey && !e.metaKey; }
    function down() { var l = navigator.getGamepads ? navigator.getGamepads() : [], r = dn || kv; for (var i = 0; i < l.length; i++) { var g = l[i]; if (g && g.connected && [6, 7].some(function (n) { return g.buttons[n] && g.buttons[n].pressed; })) r = true; } return r; }
    // 海の中で「たたく」：あわが 広がる（まわりの海そうは tochi.js の rustle が ゆらす）
    U.foam = function () { if (!A || o.still) return; var p = A.player; bub.forEach(function (b, i) { var a = i / BN * 6.283; b.x = p.x + Math.cos(a) * 1.7; b.z = p.z + Math.sin(a) * 1.7; b.y = p.y + 0.5 + i % 4 * 0.25; b.s = 0.09 + i % 3 * 0.05; b.l = 1.1; b.v = 1.6; }); };
    function splash() { o.snd('dodge'); if (A && !o.still) { var p = A.player; for (var i = 0; i < BN; i++) { var b = bub[i]; b.x = p.x + Math.cos(i) * 0.7; b.y = SEA - 0.2; b.z = p.z + Math.sin(i) * 0.7; b.s = 0.1 + i % 3 * 0.04; b.l = 0.5; b.v = 1.6; } } }
    // もぐっている間の 色：近くは はっきり、遠くは青く
    U.look = function () { if (!U.under) return; var d = o.day(); o.scene.background = new T3.Color(d ? '#2f8fd0' : '#143a72'); o.scene.fog = new T3.Fog(d ? '#2f8fd0' : '#143a72', 5, d ? 44 : 34); surf.material.color.set(d ? '#b8f0ff' : '#4f7fc0'); };
    function dive(on) { if (on === U.under) return; U.under = on; o.far.forEach(function (m) { m.visible = !on; }); surf.visible = on; if (on) U.look(); else { o.sky(); if (A) A.cam.aim = null; } }
    // カメラの角度と長さ：水の中から見る。うしろが 岩や坂で かくれる時は 近づき、だめなら 少し上からのぞく。水の中に カメラを置ける所が無い時（岸の坂を せにした時）は null＝水の上から見る
    function view(p, hd) {
      function ok(a, d) { for (var j = 0; j < 6; j++) for (var q = 0.7; q < d; q += 0.45) { var c = Math.cos(a) * q, w = (j >> 1) - 1, y0 = p.y + (j & 1 ? 1.35 : 0.35), y = y0 + (hd + Math.sin(a) * d - y0) * q / d; if (top(Math.floor(p.x + Math.sin(yaw) * c + Math.cos(yaw) * w * 0.55), Math.floor(p.z + Math.cos(yaw) * c - Math.sin(yaw) * w * 0.55)) > y) return false; } return true; }
      var yaw = A.cam.yaw, l = [6.4, 4.8, 3.4], i, a; for (i = 0; i < 3; i++) { a = Math.asin(clamp((SEA - 0.55 - hd) / l[i], 0.03, 0.6)); if (i === 0) a = Math.min(a, 0.36); if (ok(a, l[i])) return { pitch: a, dist: l[i] }; } for (i = 0; i < 4; i++) for (a = 0.25; a < 1.2; a += 0.15) if (hd + Math.sin(a) * (6.4 - i * 1.2) < SEA - 0.4 && ok(a, 6.4 - i * 1.2)) return { pitch: a, dist: 6.4 - i * 1.2 }; return null;
    }
    U.close = function (q) { return SH.some(function (s) { return !got[s.i] && Math.hypot(q.x - s.x, q.z - s.z) < 8; }) || Math.hypot(q.x - SHIP.x - 0.5, q.z - SHIP.z - 0.5) < 9; };   // 貝・船のそば：「海の家へ」を出さない（「開ける」と まちがえないように）
    U.quit = function () { dn = kv = false; root.removeEventListener('keydown', key); root.removeEventListener('keyup', key); }; U.hide = function () { dn = kv = false; dive(false); if (U.on) label(false); U.on = false; bm.visible = false; fish.forEach(function (m) { m.visible = false; }); };   /* 旅先へ行く間：かくすだけ（帰ったら、また泳げる） */ U.off = function () { U.quit(); U.hide(); A = null; };
    U.tick = function (dt) {
      if (A) { var pq = A.player; SH.forEach(function (s) { s.b.visible = !got[s.i] && Math.hypot(pq.x - s.x, pq.z - s.z) > 5; }); sp.visible = cb.visible && Math.hypot(pq.x - SHIP.x - 0.5, pq.z - SHIP.z - 0.5) > 6; }   // そばでは 光の柱を消す（体が すけて見えないように）
      t += dt; if (!A) return; var p = A.player, near = p.x > X0 - 10 && p.x < 200 && Math.abs(p.z) < 120, hd = p.y + 1.35; if (!sea(p.x, p.z)) { if (U.on) { U.on = false; label(false); if (A.hito) { A.hito.n.rotation.x = 0; A.hito.n.position.z = 0; } } }
      var eye = U.on && (U.under ? p.y < FLOAT - 0.45 : p.y < FLOAT - 0.75) ? view(p, hd) : null; if (eye) lost = 0; else if (U.under) lost += dt; if (!eye && U.under && U.on && p.y < FLOAT - 0.45 && lost < 0.4) eye = A.cam.aim; if (eye && !U.under && (back -= dt) > 0) eye = null; if (!eye && U.under) back = U.on && p.y < FLOAT - 0.45 ? 0.6 : 0; dive(!!eye); fish.forEach(function (m) { m.visible = near; }); if (near) swim1(); if (U.under) { var cp = A.camera.position; surf.position.set(cp.x, Math.max(SEA - 0.02, cp.y + 0.35), cp.z); A.cam.aim = eye; }
      if (U.on && !o.still && (bt -= dt) < 0) { bt = 0.5 + Math.random() * 0.5; if (U.under) { var b = bub.filter(function (b) { return b.l <= 0; })[0]; if (b) { b.x = p.x - Math.sin(p.yaw) * 0.5; b.z = p.z - Math.cos(p.yaw) * 0.5; b.y = p.y + 1.3; b.s = 0.05 + Math.random() * 0.08; b.l = 4; b.v = 1.4; } } }
      var any = false; bub.forEach(function (b, i) { if (b.l > 0) { b.l -= dt; b.y += b.v * dt; if (b.y > SEA + 0.3) b.l = 0; any = true; } M4.compose(P3.set(b.x + Math.sin(b.y * 3 + i) * 0.08, b.y, b.z), Q.identity(), S3.setScalar(b.l > 0 && A.camera.position.distanceToSquared(P3) > 9 ? b.s : 0)); bm.setMatrixAt(i, M4); }); bm.visible = any; if (any) bm.instanceMatrix.needsUpdate = true;
      if (near && !o.still) SH.forEach(function (s) { if (!got[s.i]) s.l.material.rotation = t * 0.4; });
    };
    return U;
  }
  root.TochiUmi = { X0: X0, SHIP: SHIP, N: N, CH: CH, dig: dig, deep: deep, solid: solid, spots: spots, plant: plant, run: run, full: true }; if (typeof module !== 'undefined' && module.exports) module.exports = root.TochiUmi;
})(typeof window !== 'undefined' ? window : globalThis);
