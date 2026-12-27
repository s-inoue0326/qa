// ぼうけんアイランド：3Dの島を 歩いて跳んで、8つの「ひかりの たね」をさがす。時間・負け・減る物は無い。問題は shima_core.js、歩く土台は ../js/aruku3d.js
(function (root) {
  'use strict';
  var FONT = '"Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif';
  root.Mini.add('shima', async function (X) {
    var T3 = X.T3, C = root.ShimaCore, K = root.Aruku3D, F = X.F, sc = X.scene, cam = X.cam, who = X.opt.who || 'boy_fudan';
    function man(n) { return X.load('../aruku/w_' + n + '.glb'); }
    var a = await Promise.all([X.load('shima'), X.load('../race/m/props.glb'), man(who).catch(function () { return man(/^girl/.test(who) ? 'girl_fudan_layer' : 'boy_fudan'); }), X.load('picnic')]), P = a[0], R = a[1], E = a[3];
    var S = X.team({}), mode = 'menu', t = 0, own = [], log = [], W = null, busy = false; S.n = '1';
    function keep(o) { own.push(o); return o; }
    function tint(c) { var m = keep(X.mat.clone()); m.color.set(c); return m; }
    var MT = {}, tm = function (c) { return MT[c] || (MT[c] = tint(c)); };
    // 8つの場所。p＝たねの場所（なぞの物は 解いた時に出る）。log に入れる名前も これ
    var ID = ['michi', 'bane', 'ana', 'sora', 'hashi', 'ishi', 'kame', 'moyou'], PUZ = { hashi: 1, ishi: 1, kame: 1, moyou: 1 };

    // ---------------- 島の形 ----------------
    var X0 = -36, X1 = 50, Y1 = 17, Z0 = -25, Z1 = 25, WX = X1 - X0, WZ = Z1 - Z0, vox = null, SEA = 0.62, PAL = ['', '#f3dfa6', '#93dd79', '#a6e88b', '#b98b5e', '#a89fb6', '#8f86a3', '#7cc96a', '#e9d08e'], GHOST = 99;
    function vi(x, y, z) { return (x - X0) + WX * ((z - Z0) + WZ * y); }
    function get(x, y, z) { return x < X0 || x >= X1 || z < Z0 || z >= Z1 || y < 0 || y >= Y1 ? 0 : vox[vi(x, y, z)]; }
    function set(x, y, z, c) { if (x >= X0 && x < X1 && z >= Z0 && z < Z1 && y >= 0 && y < Y1) vox[vi(x, y, z)] = c; }
    function solid(x, y, z) { return get(x, y, z) !== 0; }
    function top(x, z) { for (var y = Y1 - 1; y >= 0; y--) { var c = get(x, y, z); if (c && c !== GHOST) return y + 1; } return 0; }
    function base(x, z) {   // 高さ（0＝海）
      var an = Math.atan2(z, x), q = Math.hypot(x, z), rim = 20.5 + 1.2 * Math.sin(an * 3 + 1) + 0.8 * Math.sin(an * 5); function box(x0, x1, z0, z1) { return x >= x0 && x <= x1 && z >= z0 && z <= z1; }
      if (box(-40, -12, -4, 9) && x < -12 || x > 12 && z >= -1 && z <= 9) return 0;                    // とび石の海・橋の海
      if (box(-15, -1, 8, 16) || box(3, 14, 11, 17) || box(2, 12, -1, 10)) return 2;                 // なぞの広場は 平ら
      if (q > rim) return 0; var h = q > rim - 2.6 ? 1 : 2, d = Math.hypot(x, z + 9); if (d < 8.4) h = Math.max(h, 8 - Math.floor(Math.max(0, d - 2.6) * 1.05)); return h;
    }
    function build(w) {
      vox = new Uint8Array(WX * WZ * Y1); var x, y, z, h, i;
      for (x = X0; x < X1; x++) for (z = Z0; z < Z1; z++) { h = base(x, z); for (y = 0; y < h; y++) set(x, y, z, h === 1 ? 1 : y === h - 1 ? ((x + z) & 1 ? 2 : 3) : y < h - 3 ? 5 : 4); if (!h) { var near = base(x + 1, z) || base(x - 1, z) || base(x, z + 1) || base(x, z - 1); } }
      function cube(x0, x1, y0, y1, z0, z1, c) { for (var a = x0; a <= x1; a++) for (var b = y0; b <= y1; b++) for (var d = z0; d <= z1; d++) set(a, b, d, typeof c === 'function' ? c(a, b, d) : c); }
      var grass = function (tp) { return function (a, b, d) { return b === tp ? ((a + d) & 1 ? 2 : 3) : b > tp - 2 ? 4 : (a * 3 + b * 5 + d * 7) % 4 ? 5 : 6; }; };
      cube(-1, 1, 2, 4, -19, -9, 0); cube(-2, 2, 2, 4, -11, -7, 0); cube(-1, 1, 1, 1, -19, -9, 6); cube(-2, 2, 1, 1, -11, -7, 6);   // 山のほら穴（北から入る）
      cube(13, 16, 0, 8, -13, -10, grass(8));                                                                                       // ばねの岩
      cube(-19, -13, 10, 12, -17, -11, grass(12)); cube(-18, -14, 9, 9, -16, -12, 5); cube(-17, -15, 8, 8, -15, -13, 6); [[-19, -17], [-13, -17], [-19, -11], [-13, -11]].forEach(function (c) { cube(c[0], c[0], 10, 12, c[1], c[1], 0); });   // 空の島
      cube(-33, -28, 0, 1, 0, 5, grass(1)); set(-33, 1, 0, 0); set(-28, 1, 5, 0);                                                    // とび石の先の小島
      var b1 = 13 + w.q.hashi1.len, b2 = b1 + 3 + w.q.hashi2.len; cube(13, 13, 0, 0, 0, 0, 0); cube(b1, b1 + 2, 0, 1, 2, 6, grass(1)); cube(b2, b2 + 4, 0, 1, 1, 7, grass(1)); w.b1 = b1; w.b2 = b2;   // 橋の間の岩と 先の小島
      var land = new T3.Mesh(K.land(T3, { x0: X0, x1: X1, y0: 0, y1: Y1, z0: Z0, z1: Z1, at: function (x, y, z) { var c = get(x, y, z); return c && c !== GHOST ? PAL[c] : null; }, solid: function (x, y, z) { var c = get(x, y, z); return c > 0 && c !== GHOST; }, face: function (k, f, x, y, z) { var j = 1 + ((x * 7 + y * 13 + z * 5) % 5 - 2) * 0.012; if (f > 1 && (get(x, y, z) === 2 || get(x, y, z) === 3)) j *= 0.86; return [k[0] * j, k[1] * j, k[2] * j]; } }), X.mat); land.userData.g = 1; w.g.add(land);
      // 木・家・花。幹は 見えない柱でふさぐ
      var trees = [[-7, 3, 0], [-16, -9, 1], [-10, -12, 0], [-7, -17, 2], [6, -18, 1], [10, -17, 0], [-9, 19, 0], [16, 13, 2], [-17, 11, 2], [9, -14, 2], [-14, -5, 0], [18, -4, 1], [-6, 1, 2]], kind = ['tree', 'pine', 'palm'];
      kind.forEach(function (n, k) { var l = trees.filter(function (q) { return q[2] === k; }).map(function (q) { var y = top(q[0], q[1]); for (var j = 0; j < 4; j++) set(q[0], y + j, q[1], GHOST); return [q[0] + 0.5, y, q[1] + 0.5, q[0] * 1.7, k === 2 ? 0.95 : 0.85 + Math.abs(q[1] % 3) * 0.1]; }); l.forEach(function (q) { var m = X.mesh(R[n]); at(m, q[0], q[1], q[2], q[3], q[4]); w.g.add(m); w.tr.push({ m: m, x: q[0], y: q[1] + (k === 2 ? 4.6 : 3.2) * q[4], z: q[2], r: k === 2 ? 2.7 : 2 }); }); });
      var hx = -11, hz = -3, hy = top(hx, hz), hs = X.mesh(R.house1); hs.position.set(hx, hy, hz); hs.rotation.y = 0.5; hs.scale.setScalar(0.8); w.g.add(hs); for (x = hx - 2; x <= hx + 1; x++) for (z = hz - 2; z <= hz + 1; z++) for (y = 0; y < 4; y++) if (!get(x, hy + y, z)) set(x, hy + y, z, GHOST);
      var fl = []; for (i = 0; i < 46; i++) { x = Math.floor((i * 0.618 % 1) * 38) - 19; z = Math.floor((i * 0.381 % 1) * 38) - 19; h = top(x, z); if (h !== 2 || x > 1 && x < 15 && z > -2 && z < 18 || x < 0 && x > -16 && z > 7 && z < 17 || Math.abs(x) < 3 && z < -13) continue; fl.push([x + 0.5, h, z + 0.5, i, 0.7 + i % 3 * 0.15]); } w.g.add(X.many(E.flower, fl)); var ro = [[18, 0, -8], [-20, 0, 11], [7, 0, 20], [-22, 0, -10], [24, 0, 12]].map(function (q) { return [q[0], 0.1, q[2], q[0], 1.1]; }); w.g.add(X.many(R.rock, ro));
      w.clouds = [[-30, 22, -46], [14, 26, -60], [52, 20, -30], [-54, 24, 4], [40, 24, 40], [-20, 27, 56]].map(function (q, i) { var c = X.mesh(R.cloud); c.position.set(q[0], q[1], q[2]); c.scale.setScalar(1 + i % 3 * 0.35); w.g.add(c); return c; });
      // ほら穴の入口のしるし・宝の台
      w.g.add(at(X.mesh(P.dai), 0.5, 2, -8.5), at(X.mesh(P.dai), 15, 9, -11), at(X.mesh(P.dai), -15.5, 13, -13.5));
    }
    function at(m, x, y, z, r, s) { m.position.set(x, y, z); if (r) m.rotation.y = r; if (s) m.scale.setScalar(s); return m; }
    var water = new T3.Mesh(keep(new T3.PlaneGeometry(700, 700)), keep(new T3.MeshBasicMaterial({ color: '#35b3e8', transparent: true, opacity: 0.86 }))); water.rotation.x = -Math.PI / 2; water.position.y = SEA; sc.add(water); var deep = new T3.Mesh(water.geometry, keep(new T3.MeshBasicMaterial({ color: '#2b9fd8' }))); deep.rotation.x = -Math.PI / 2; deep.position.y = -0.05; sc.add(deep);

    // ---------------- 数の札（いつも こちらを向く） ----------------
    function tag(s, px, col, bg, line) {
      var cv = document.createElement('canvas'), g = cv.getContext('2d'), f = '900 74px ' + FONT; g.font = f; var w = Math.max(104, Math.ceil(g.measureText(s).width) + 44); cv.width = w; cv.height = 104; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = bg || '#fffaf0'; g.strokeStyle = line || '#4a3a2a'; g.lineWidth = 9; g.beginPath(); if (g.roundRect) g.roundRect(6, 6, w - 12, 92, 26); else g.rect(6, 6, w - 12, 92); g.fill(); g.stroke(); g.font = f; g.fillStyle = col || '#2b2340'; g.fillText(s, w / 2, 56);
      var tx = new T3.CanvasTexture(cv); tx.colorSpace = T3.SRGBColorSpace; var q = new T3.Sprite(new T3.SpriteMaterial({ map: tx, transparent: true, alphaTest: 0.1 })); q.scale.set(px * w / 104, px, 1); return q;
    }
    function gone(s) { if (!s) return; if (s.parent) s.parent.remove(s); s.material.map.dispose(); s.material.dispose(); }

    // ---------------- 世界を作る ----------------
    var hero = null, H = K.hito(T3, a[2], X.mat), p = null, cm = null, pad = null, sh = null, bub = {}; sc.add(H.root);
    function world(re) {
      if (W) { sc.remove(W.g); W.g.traverse(function (m) { if (m.isInstancedMesh) m.dispose(); if (m.userData.g) m.geometry.dispose(); if (m.isSprite) { m.material.map.dispose(); m.material.dispose(); } }); }
      var lv = S.lv, w = W = { g: new T3.Group(), found: {}, miss: {}, q: re ? re.q : {}, box: [], tr: [], seeds: {}, zone: null, idle: 0 }; if (re) { w.found = re.found; w.miss = re.miss || {}; } else ['hashi1', 'hashi2', 'ishi', 'kame', 'moyou'].forEach(function (k) { w.q[k] = C.make(lv, k); });
      build(w); sc.add(w.g);
      seed('michi', 2, 2, 11); seed('bane', 15, 9.2, -11); seed('ana', 0.5, 2.2, -8.5); seed('sora', -15.5, 13.2, -13.5);
      floors(w); springs(w); hashi(w); ishi(w); kame(w); moyou(w); stars(w);
      p = K.mover({ solidAt: solid, boxes: function () { return w.box; }, dead: SEA - 0.35, edge: X.small, x: 2.5, y: 2, z: 18.5, yaw: 0, onFall: fall, onLand: land_, onJump: function () { jumped = true; X.tone(420, 0.13, 0.07, 'sine', 760); } }); if (re && re.at) p.put(re.at[0], re.at[1], re.at[2], re.at[3]);
      cm = K.camera(cam, p, { solidAt: function (x, y, z) { var c = get(x, y, z); return c > 0 && c !== GHOST; }, dist: 7.6, pitch: 0.44 }); cm.snap(p.yaw); if (sh) { sc.remove(sh.m); sh.close(); } sh = K.shade(T3, p); sc.add(sh.m); hud();
    }
    // ふむと 決まる台：上に 跳んで下りた時だけ f を呼ぶ（通りすぎただけでは 変わらない）
    var jumped = false;
    function plate(x, y, z, w, d, h, f, m) { var b = { x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2, dx: 0, dy: 0, dz: 0, still: true, f: f, m: m }; W.box.push(b); return b; }
    function land_(q, air) { X.tone(190, 0.07, 0.06, 'triangle', 130); if (air > 0.35 || q.land > 0.5) for (var i = 0; i < 5; i++) X.dot(q.x, q.y + 0.1, q.z, (Math.random() - 0.5) * 4, 1.4, (Math.random() - 0.5) * 4, 0.13, '#fff6dc', 0.35); var b = q.ride; if (b && b.f && jumped && !busy && mode === 'play') { if (b.m) { b.m.position.y -= 0.07; X.later(function () { b.m.position.y += 0.07; }, 160); } b.f(b); } jumped = false; }

    // ---- ひかりの たね ----
    function seed(id, x, y, z, pop) { if (W.found[id] || W.seeds[id]) return; var m = X.mesh(P.seed), g = new T3.Group(), s = X.shadow(1.5, 1.5); keep(s.geometry); s.position.y = 0.04; m.scale.setScalar(1.25); g.add(m, s); g.position.set(x, y, z); W.g.add(g); W.seeds[id] = { g: g, m: m, x: x, y: y, z: z, a: pop ? 0 : 1 }; if (pop) { X.burst(x, y + 1, z, 26, 5); X.snd('get'); } }
    function take(id) {
      var s = W.seeds[id]; W.g.remove(s.g); delete W.seeds[id]; W.found[id] = 1; W.idle = 0; log.push({ q: { k: id }, ok: !PUZ[id] || !(W.miss[id] > 0) }); var n = count(); hud(n); save(); X.snd('friend'); [523, 659, 784, 1047].forEach(function (f, i) { X.later(function () { X.tone(f, 0.28, 0.13, 'triangle'); }, i * 95); }); X.burst(s.x, s.y + 1, s.z, 40, 6); H.joy = 1.5; X.tip('');
      X.msg('みつけた！<small>' + n + ' / 8</small>', 'ok dg', 1.7); if (n >= ID.length) X.later(finish, 1900);
    }
    function count() { return Object.keys(W.found).length; }
    function hud(nw) { var e = X.$('.sm-h'); if (!e) { e = document.createElement('div'); e.className = 'sm-h'; X.hud.appendChild(e); } var h = '', n = W ? count() : 0; for (var i = 0; i < 8; i++) h += '<i class="' + (i < n ? 'on' : '') + (nw === i + 1 ? ' nw' : '') + '"><svg viewBox="0 0 24 24"><path d="M7 3h10l3 6-3 3 2 5-7 5-7-5 2-5-3-3z" fill="' + (i < n ? '#ff8cc0' : '#ffffff55') + '" stroke="' + (i < n ? '#7a2a55' : '#ffffffcc') + '" stroke-width="1.6" stroke-linejoin="round"/>' + (i < n ? '<path d="M7 3h10l3 6H4z" fill="#ffe14d"/><path d="M7 12h10l2 5H5z" fill="#4fd0f0"/>' : '') + '</svg></i>'; e.innerHTML = h; e.setAttribute('aria-label', 'たね 8つのうち ' + n); }

    // ---- 動く床・ばね・道しるべの つぶ ----
    function floors(w) { var E = function (u) { return Math.max(0, Math.min(1, 0.5 - 0.85 * Math.cos(u))); }, far = X.small ? 0.2 : 1.6;   // 上と下で 少し止まる。5・6さい は 2つ目の床が 大きくて ほとんど動かない（ちょんと跳んでも とどく）
      w.fl = [{ at: function (u) { return [-4.2, 7.95 + E(u) * 4.1, -9.5]; }, v: 0.75 }, { at: function (u) { return [(X.small ? -8.4 : -8.9) + Math.cos(u) * far, 12.1, -11.5]; }, v: 0.6, h: X.small ? 2.4 : 1.5 }].map(function (f) { f.m = X.mesh(P.lift); f.h = f.h || 1.5; f.m.scale.set(f.h / 1.5, 1, f.h / 1.5); w.g.add(f.m); f.b = { x0: 0, x1: 0, y0: 0, y1: 0, z0: 0, z1: 0, dx: 0, dy: 0, dz: 0 }; w.box.push(f.b); f.u = 0; f.p = f.at(0); mv(f, 0); return f; }); }
    function mv(f, dt) { f.u += f.v * dt * (X.small ? 0.75 : 1); var q = f.at(f.u), b = f.b; b.dx = q[0] - f.p[0]; b.dy = q[1] - f.p[1]; b.dz = q[2] - f.p[2]; f.p = q; b.x0 = q[0] - f.h; b.x1 = q[0] + f.h; b.z0 = q[2] - f.h; b.z1 = q[2] + f.h; b.y1 = q[1]; b.y0 = q[1] - 0.44; f.m.position.set(q[0], q[1], q[2]); }
    function springs(w) { w.sp = [[10.5, -11.5, 20.2], [-1.5, 14.8, 14]].slice(0, 1).map(function (q) { var y = top(Math.floor(q[0]), Math.floor(q[1])), m = X.mesh(P.spring); m.position.set(q[0], y, q[1]); w.g.add(m); var b = { x0: q[0] - 0.95, x1: q[0] + 0.95, z0: q[1] - 0.95, z1: q[1] + 0.95, y0: y, y1: y + 0.86, dx: 0, dy: 0, dz: 0, still: true }; w.box.push(b); return { m: m, b: b, v: q[2], a: 0 }; }); }
    var starG = keep(new T3.OctahedronGeometry(0.5)), starM = keep(new T3.MeshLambertMaterial({ color: '#ffd23d', emissive: '#a86a00' })), NOTE = [523, 587, 659, 784, 880, 1047], note = 0, MM = new T3.Matrix4(), SV = new T3.Vector3(0.4, 0.62, 0.4);
    function stars(w) {   // 道しるべ：取っても数えない。次の場所へ つづく
      var l = [], line = function (x0, z0, x1, z1, n, up) { for (var i = 0; i < n; i++) { var u = n > 1 ? i / (n - 1) : 0, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u; l.push([x, top(Math.floor(x), Math.floor(z)) + 0.55 + (up || 0), z]); } };
      line(2.5, 15.5, 2.5, 13, 2); line(1, 7.5, 0.5, -3, 5); line(-1.5, -8.5, -2.5, -9.4, 2); line(6, -8.5, 8.6, -11, 3); line(5, -18, 1, -20, 3); line(-7, 6, -11, 3, 3); line(-4, 8.5, -6, 10, 2); line(4.5, 9.8, 6, 11, 2); line(0.5, -18, 0.5, -13, 3); [11, 12.6, 14.2].forEach(function (y, i) { l.push([10.8 + i * 1.3, y - 3.4 + i * 0.4, -11.5]); });
      w.st = l; w.sm = new T3.InstancedMesh(starG, starM, l.length); w.sm.frustumCulled = false; w.g.add(w.sm);
    }
    function sparkle() { var n = 0; W.st.forEach(function (q, i) { if (q[3]) { MM.makeScale(0, 0, 0); } else { if (Math.abs(q[0] - p.x) < 0.85 && Math.abs(q[2] - p.z) < 0.85 && Math.abs(q[1] - p.y - 0.8) < 1.3) { q[3] = 1; X.tone(NOTE[note++ % 6], 0.18, 0.09, 'sine'); X.burst(q[0], q[1], q[2], 5, 2.4, ['#fff3a0', '#ffffff']); } var y = q[1] + (X.still ? 0 : Math.sin(t * 2.4 + i) * 0.1); MM.makeRotationY(t * 1.6 + i).scale(SV).setPosition(q[0], y, q[2]); } W.sm.setMatrixAt(n++, MM); }); W.sm.instanceMatrix.needsUpdate = true; }

    // ---------------- なぞ1：橋（板を ならべて ちょうどの長さ） ----------------
    var BC = ['#ff9f6b', '#7cc8ff', '#ffd54d', '#ff8cc0', '#c79bff'];
    function hashi(w) {
      w.hs = [{ q: w.q.hashi1, x: 13 }, { q: w.q.hashi2, x: w.b1 + 3 }]; w.hs.forEach(function (h, k) { h.k = k; h.put = []; h.done = !!w.found['h' + k]; h.y = 2; h.set = []; });
      w.hn = w.q.hn || 0; for (var k = 0; k < w.hn; k++) { fill(w.hs[k]); } if (w.hn > 1) { if (!w.found.hashi) seed('hashi', w.b2 + 2.5, 2, 4.5); } else plates();
    }
    function cells(q, v) { return v / q.val * q.len; }
    // 板を1まい作る：1ますずつの板を ならべる（はしたは 細い1まい）
    function board(part, n, len, col, dir) { var g = new T3.Group(), m = tm(col); for (var i = 0; i < Math.ceil(n - 1e-6); i++) { var s = Math.min(1, n - i), o = X.mesh(P[part], m); o.scale.x = s; o.position.x = i + s / 2; g.add(o); } return g; }
    // 手前の広場に、えらぶ板と、川の札・ますの印
    function plates() {
      clear(); var h = W.hs[W.hn], q = h.q, i, x = 4; W.pl = q.v.map(function (v, k) { var n = cells(q, v), l = Math.min(7.6, n * (q.len > 10 ? 0.75 : 0.8)), z = 9 - k * 1.95, g = board('chip', n, 0, BC[k]); g.scale.set(l / n, 1, 1); g.position.set(x, 2, z); W.g.add(g); var tg = tag(fmt(v), 0.86, '#2b2340', '#fffaf0', '#4a3a2a'); tg.position.set(x - 0.55, 2.95, z); W.g.add(tg); var o = { k: k, v: v, g: g, tg: tg, n: n, x: x, z: z }; o.b = plate(x + l / 2, 2, z, l, 1.16, 0.18, function () { lay(o); }, g); return o; });
      h.mk = new T3.Group(); for (i = 0; i < q.len; i++) { var c = X.mesh(P.cell, tm(i % 2 ? '#ffffff' : '#bfeeff')); c.position.set(h.x + i + 0.5, SEA + 0.02, 4.5); c.scale.set(0.78, 1, 0.78); h.mk.add(c); } var big = tag(fmt(q.val), 1.7, '#fff', '#d6401f', '#fff'); big.position.set(h.x + q.len / 2, 4.6, 4.5); h.mk.add(big); h.big = big; W.g.add(h.mk);
    }
    function fmt(v) { return String(Math.round(v * 1000) / 1000); }
    function clear() { (W.pl || []).forEach(function (o) { W.g.remove(o.g); gone(o.tg); W.box.splice(W.box.indexOf(o.b), 1); }); W.pl = []; }
    function lay(o) {
      if (busy) return; var h = W.hs[W.hn], q = h.q; if (h.put.indexOf(o.k) >= 0) return; busy = true; var from = h.put.reduce(function (s, i) { return s + cells(q, q.v[i]); }, 0), g = board('plank', o.n, 0, BC[o.k]), u = 0; W.g.add(g); h.put.push(o.k); o.g.visible = o.tg.visible = false; o.b.off = true; X.tone(330, 0.3, 0.1, 'triangle', 660);
      var it = { g: g, x0: o.x, z0: o.z, x1: h.x + from, n: o.n, o: o }; h.set.push(it);
      anim(0.55, function (u) { var e = u * u * (3 - 2 * u); g.position.set(it.x0 + (it.x1 - it.x0) * e, 2.2 + (h.y - 2.2) * e + Math.sin(u * Math.PI) * 3, it.z0 + (4.5 - it.z0) * e); }, function () {
        X.noise(0.12, 0.2, 240); var r = C.lay(q, h.put); if (r.k === 'ok') { busy = false; return bridge(h); }
        if (r.k === 'more') { busy = false; solidify(h, it); label(h); return; }
        wrong('hashi'); if (r.k === 'over') { g.rotation.z = 0; X.msg('ながすぎた！', 'ok dg', 1.3); } else X.msg('たりない！', 'ok dg', 1.3); h.hint = true; X.later(function () { undo(h); }, 1150);
      });
    }
    function solidify(h, it) { it.b = { x0: it.x1, x1: it.x1 + it.n, y0: h.y - 0.3, y1: h.y, z0: 3, z1: 6, dx: 0, dy: 0, dz: 0, still: false }; W.box.push(it.b); }   // できあがるまでは 消えるかもしれないので、もどる場所にしない
    // やり直し：置いた板が 手前へ もどる（もどった後は「あと いくつ」を出す）
    function undo(h) { h.set.forEach(function (it) { if (it.b) W.box.splice(W.box.indexOf(it.b), 1); var g = it.g; anim(0.5, function (u) { g.position.set(it.x1 + (it.x0 - it.x1) * u, h.y + Math.sin(u * Math.PI) * 3, 4.5 + (it.z0 - 4.5) * u); }, function () { W.g.remove(g); it.o.g.visible = it.o.tg.visible = true; it.o.b.off = false; }); }); h.set = []; h.put = []; X.later(function () { busy = false; label(h); if (h.miss2++ > 0) glow(h); }, 560); h.miss2 = h.miss2 || 0; }
    function glow(h) { var w = C.subsets(h.q.v, h.q.val)[0]; W.pl.forEach(function (o) { o.hint = w.indexOf(o.k) >= 0 && (h.miss2 > 2 || w.indexOf(o.k) === 0); }); }   // 2回目から1まい、3回目から ぜんぶ 光る
    function label(h) { var r = C.lay(h.q, h.put), pos = h.big.position.clone(); gone(h.big); var part = h.put.length && h.hint; h.big = tag(part ? 'あと ' + fmt(r.left) : fmt(h.q.val), 1.7, '#fff', '#d6401f', '#fff'); h.big.position.copy(pos); h.mk.add(h.big); }
    function fill(h) { var g = board('plank', h.q.len, 0, '#ffd9a0'); g.position.set(h.x, h.y, 4.5); W.g.add(g); W.box.push({ x0: h.x, x1: h.x + h.q.len, y0: h.y - 0.3, y1: h.y, z0: 3, z1: 6, dx: 0, dy: 0, dz: 0, still: true }); }
    function bridge(h) { var it = h.set[h.set.length - 1]; solidify(h, it); h.set.forEach(function (i) { i.b.still = true; }); X.burst(h.x + h.q.len / 2, 3, 4.5, 30, 5); X.snd('friend'); h.big.visible = false; X.msg('わたれる！', 'ok dg', 1.4); gone(h.big); W.g.remove(h.mk); W.hn++; W.q.hn = W.hn; W.idle = 0; if (W.hn < 2) { X.later(function () { plates(); X.tone(600, 0.2, 0.08); }, 900); } else { clear(); seed('hashi', W.b2 + 2.5, 2, 4.5, true); } save(); }

    // ---------------- なぞ2：とび石（きまりの順） ----------------
    function ishi(w) {
      var q = w.q.ishi; w.is = []; w.in = w.found.ishi ? 5 : w.q.is || 0; q.rows.forEach(function (r, i) { r.forEach(function (v, j) { var x = -14.4 - i * 2.75, z = 2.5 + (j - 1) * 2.75, m = X.mesh(P.stone, tm('#dfe6f5')); m.position.set(x, 1.3, z); w.g.add(m); var tg = tag(fmt(v), 0.95), o = { i: i, j: j, v: v, m: m, x: x, z: z, y: 1.3, sink: 0, tg: tg, ok: v === q.seq[i] }; tg.position.set(x, 2.55, z); w.g.add(tg); o.b = { x0: x - 0.95, x1: x + 0.95, z0: z - 0.95, z1: z + 0.95, y0: 0.4, y1: 1.34, dx: 0, dy: 0, dz: 0, still: false, stone: o }; w.box.push(o.b); w.is.push(o); if (i < w.in && o.ok) lit(o); }); });
      var s = q.by === 1 && S.lv === 'k' ? '1 → 2 → 3' : fmt(q.seq[0]) + ' → ' + fmt(q.seq[1]) + ' → ？', tg = tag(s, 1.15, '#fff', '#2f6fd8', '#fff'); tg.position.set(-27.5, 4.7, 2.5); tg.scale.multiplyScalar(1.7); w.g.add(tg); w.sg = tg; if (!w.found.ishi && w.in >= 5) seed('ishi', -30.5, 2, 2.5); else if (!w.found.ishi) seed('ishi', -30.5, 2, 2.5);
    }
    function lit(o) { o.lit = o.b.still = true; o.m.traverse(function (m) { if (m.isMesh) m.material = tm('#ffd84d'); }); }
    function step(o, dt) {   // 石に のった
      if (o.lit || o.sink) return; if (o.ok && o.i === W.in) { W.in++; W.q.is = W.in; lit(o); W.idle = 0; X.tone(NOTE[o.i], 0.3, 0.14, 'triangle'); X.burst(o.x, 1.6, o.z, 12, 3); p.safe = { x: o.x, y: 1.4, z: o.z, yaw: Math.PI / 2 }; save(); return; }
      o.sink = 0.01; if (o.i !== W.in) return X.tone(300, 0.6, 0.12, 'triangle', 120); wrong('ishi'); X.tone(300, 0.6, 0.12, 'triangle', 120); if ((W.miss.ishi || 0) > 1) W.is.forEach(function (s) { s.hint = s.ok && s.i === W.in; });
    }
    function stonesTick(dt) { W.is.forEach(function (o) { if (o.sink) { o.sink += dt; var y = o.sink < 0.45 ? 1.3 + Math.sin(o.sink * 40) * 0.05 : o.sink < 2.4 ? Math.max(-0.6, 1.3 - (o.sink - 0.45) * 2.6) : Math.min(1.3, -0.6 + (o.sink - 2.4) * 2); o.b.dy = y - o.y; o.y = y; o.b.y1 = y + 0.04; o.b.y0 = y - 0.9; o.m.position.y = y; o.tg.position.y = y + 1.25; if (o.sink > 3.5) { o.sink = 0; o.b.dy = 0; } } o.m.scale.setScalar(o.hint && !o.lit && !X.still ? 1 + Math.abs(Math.sin(t * 5)) * 0.1 : 1); o.tg.visible = p.x < -4 && (o.lit || o.i <= W.in + 1); }); var o = p.ride && p.ride.stone; if (!o) { W.on = null; return; } if (W.on !== o) { W.on = o; W.onT = 0; } W.onT += dt; if (W.onT > (o.ok ? 0.05 : 0.28)) step(o, dt); }   // かすっただけでは まちがいに しない

    // ---------------- なぞ3：カメの お使い（道順） ----------------
    var KX = -13, KZ = 9.4, KS = 1.25, RY = { u: 0, r: -Math.PI / 2, d: Math.PI, l: Math.PI / 2 };
    function kp(c) { return [KX + (c[0] + 0.5) * KS, KZ + (c[1] + 0.5) * KS]; }
    function kame(w) {
      var q = w.q.kame, x, y; for (y = 0; y < 5; y++) for (x = 0; x < 5; x++) { var c = X.mesh(P.cell, tm((x + y) & 1 ? '#ffe9b8' : '#fff6dd')), z = kp([x, y]); c.position.set(z[0], 2, z[1]); w.g.add(c); } q.b.forEach(function (b) { var z = kp(b); w.g.add(at(X.mesh(P.block), z[0], 2.04, z[1])); set2(b); }); function set2(b) { var z = kp(b); w.box.push({ x0: z[0] - 0.5, x1: z[0] + 0.5, z0: z[1] - 0.5, z1: z[1] + 0.5, y0: 2, y1: 2.9, dx: 0, dy: 0, dz: 0, still: true }); }
      w.km = X.mesh(P.kame); w.km.scale.setScalar(1.05); w.kn = new T3.Group(); w.kn.add(w.km); w.km.rotation.y = Math.PI; w.g.add(w.kn); w.prog = ''; home(); var g = kp(q.g); if (w.found.kame || w.q.km) { w.kn.position.set(g[0], 2.05, g[1]); if (!w.found.kame) seed('kame', g[0], 2, g[1]); }
      if (!w.found.kame && !w.q.km) { w.gem = X.mesh(P.seed); w.gem.position.set(g[0], 2.1, g[1]); w.gem.scale.setScalar(0.85); w.g.add(w.gem); }
      var cx = -3.9, cz = 12.6, d = 1.36; [['u', 0, -1, '#8fd0ff'], ['r', 1, 0, '#ffb3c7'], ['d', 0, 1, '#a8e89a'], ['l', -1, 0, '#ffd98a']].forEach(function (k) { var m = pd(cx + k[1] * d, cz + k[2] * d, k[3], 'arrow', RY[k[0]], function () { add(k[0]); }); }); pd(cx, cz, '#ff8a1f', 'go', 0, go); pd(cx + d, cz + d + 0.0, '#d8d3e2', 'undo', 0, function () { if (W.prog) { W.prog = W.prog.slice(0, -1); X.tone(360, 0.12, 0.1, 'triangle', 240); chips(); } });
      function pd(x, z, c, ic, r, f) { var m = new T3.Group(); m.add(X.mesh(P.pad, tm(c))); var i = X.mesh(P[ic]); i.rotation.y = r; m.add(i); m.position.set(x, 2, z); w.g.add(m); plate(x, 2, z, 1.18, 1.18, 0.15, f, m); return m; }
      chips();
    }
    function home() { var h = kp(W.q.kame.s); W.kn.position.set(h[0], 2.05, h[1]); W.kn.rotation.y = 0; }
    var AR = { u: 0, r: 90, d: 180, l: 270 };
    function chips(at, bad) { var e = X.$('.sm-p'), on = W && W.prog && W.zone === 'kame' && !W.found.kame && W.gem; if (!on) { if (e) e.remove(); return; } if (!e) { e = document.createElement('div'); e.className = 'sm-p'; X.hud.appendChild(e); } e.innerHTML = W.prog.split('').map(function (k, i) { return '<i class="' + k + (i === at ? bad ? ' ng' : ' at' : '') + '"><svg viewBox="0 0 24 24" style="transform:rotate(' + AR[k] + 'deg)"><path d="M12 3l8 9h-5v9H9v-9H4z" fill="#2b2340"/></svg></i>'; }).join(''); }
    function add(k) { if (W.found.kame || !W.gem) return; if (W.prog.length >= 14) { X.tone(300, 0.2, 0.12, 'triangle', 200); X.tip('▶ に とびのって、カメを うごかそう'); tipT = 6; return; } W.prog += k; X.tone(480 + W.prog.length * 40, 0.12, 0.12, 'triangle'); W.idle = 0; chips(); }
    function go() {
      if (!W.gem || busy) return; if (!W.prog) { X.tip('先《さき》に 矢印《やじるし》へ とびのろう'); return; } busy = true; var q = W.q.kame, r = C.walk(q, W.prog), i = 0, w = W; X.snd('charge'); home();
      (function next() { if (W !== w) return; if (i >= r.path.length - 1) return end(); var a0 = kp(r.path[i]), b0 = kp(r.path[i + 1]), k = W.prog[i]; chips(i); i++; W.kn.rotation.y = RY[k]; X.tone(300 + i * 30, 0.08, 0.08, 'square'); anim(0.42, function (u) { W.kn.position.set(a0[0] + (b0[0] - a0[0]) * u, 2.05 + Math.sin(u * Math.PI) * 0.25, a0[1] + (b0[1] - a0[1]) * u); }, next); })();
      function end() {
        if (r.ok) { busy = false; var g = kp(q.g); W.g.remove(W.gem); W.gem = null; W.q.km = 1; save(); X.msg('おつかい できた！', 'ok dg', 1.4); chips(); return seed('kame', g[0], 2, g[1], true); }
        wrong('kame'); if (r.hit) { W.kn.rotation.y = RY[W.prog[r.at]]; chips(r.at, true); X.noise(0.15, 0.25, 200); X.msg('ごつん！', 'ok dg', 1.1); } else X.msg('まだ とどかない', 'ok dg', 1.2);
        // ぶつかった所から先だけ消す。そこまでは合っているので 残す
        X.later(function () { if (W !== w) return; if (r.hit) W.prog = W.prog.slice(0, r.at); home(); busy = false; chips(); if ((W.miss.kame || 0) > 2) { var s = C.short(q), n = 0; while (n < W.prog.length && W.prog[n] === s[n]) n++; W.prog = s.slice(0, Math.min(n + 1, s.length)); chips(n); X.tip('つづきを かんがえてみよう'); } save(); }, 1300);
      }
    }

    // ---------------- なぞ4：もようの床（同じ・鏡・半回転） ----------------
    var MX = 4.6, MZ = 12, MS = 1.36;
    function moyou(w) {
      var q = w.q.moyou, i; w.mt = []; if (w.q.mo && !w.found.moyou) seed('moyou', MX + 5 * MS + 0.1, 2.15, MZ + 4.4); w.ms = w.found.moyou || w.q.mo ? q.t.slice() : [0, 0, 0, 0, 0, 0, 0, 0, 0]; w.over = 0;
      for (i = 0; i < 9; i++) { var c = X.mesh(P.pad, tm(q.s[i] ? '#ff7fb0' : '#ffffff')); c.position.set(MX + (i % 3) * MS, 2, MZ + Math.floor(i / 3) * MS); w.g.add(c); }
      var mx = MX + 3 * MS + 0.05; w.g.add(at(X.mesh(P.mirror, q.mode === 'mirror' ? null : tm('#fff')), mx, 2, MZ + MS)); var tg = tag({ copy: 'おなじ', mirror: 'かがみ', turn: 'はんかいてん' }[q.mode], 0.85, '#fff', '#8a4fd0', '#fff'); tg.position.set(mx, 3.3, MZ - 0.9); w.g.add(tg); w.mg = tg;
      for (i = 0; i < 9; i++) (function (i) { var x = MX + (i % 3) * MS + 4 * MS + 0.1, z = MZ + Math.floor(i / 3) * MS, m = X.mesh(P.pad, tm(w.ms[i] ? '#ff7fb0' : '#a6d2ff')); m.position.set(x, 2, z); w.g.add(m); plate(x, 2, z, 1.2, 1.2, 0.15, function () { stomp(i); }, m); w.mt.push(m); })(i);
    }
    function paint(i, c) { W.mt[i].traverse(function (m) { if (m.isMesh) m.material = tm(c); }); }
    function stomp(i) {
      if (W.found.moyou || W.seeds.moyou) return; var q = W.q.moyou; W.ms[i] = 1 - W.ms[i]; paint(i, W.ms[i] ? '#ff7fb0' : '#a6d2ff'); X.tone(W.ms[i] ? 620 : 380, 0.14, 0.13, 'triangle'); W.idle = 0;
      if (W.ms[i] && !q.t[i]) { W.over++; if (W.over > 1) wrong('moyou'); if (W.over > 3) { q.t.forEach(function (v, k) { if (W.ms[k] && !v) { W.ms[k] = 0; } }); X.later(function () { W.ms.forEach(function (v, k) { paint(k, v ? '#ff7fb0' : q.t[k] ? '#ffe9a8' : '#a6d2ff'); }); X.tip('黄色《きいろ》の ところが こたえだよ'); }, 700); } }
      if (W.ms + '' === q.t + '') { X.msg('そろった！', 'ok dg', 1.4); W.idle = 0; W.q.mo = 1; save(); seed('moyou', MX + 5 * MS + 0.1, 2.15, MZ + 4.4, true); }
    }
    function wrong(id) { W.miss[id] = (W.miss[id] || 0) + 1; X.snd('put'); save(); }

    // ---------------- 小さい動き ----------------
    var an = []; function anim(sec, f, end) { an.push({ u: 0, s: X.still ? Math.min(sec, 0.2) : sec, f: f, end: end, w: W }); }
    function anims(dt) { for (var i = 0; i < an.length; i++) { var o = an[i]; o.u = Math.min(1, o.u + dt / o.s); if (o.w === W) o.f(o.u); if (o.u >= 1) { an.splice(i--, 1); if (o.end && o.w === W) o.end(); } } }
    var dead = 0; function fall(q) { if (dead) return; dead = 0.001; X.noise(0.45, 0.22, 900); for (var i = 0; i < 16; i++) X.dot(q.x, SEA + 0.1, q.z, (Math.random() - 0.5) * 5, 4 + Math.random() * 3, (Math.random() - 0.5) * 5, 0.16, i % 2 ? '#fff' : '#9fe0ff', 0.7); }
    // 落ちたら：光の つぶに つつまれて、いちばん近い 立っていた場所へ
    function bubble(dt) { var s = p.safe || { x: 2.5, y: 2, z: 18.5, yaw: 0 }; if (dead < 0.02) { bub.from = [p.x, SEA + 0.4, p.z]; } dead += dt; var u = Math.min(1, dead / 0.9), e = u * u * (3 - 2 * u), f = bub.from; p.put(f[0] + (s.x - f[0]) * e, f[1] + (s.y - f[1]) * e + Math.sin(u * Math.PI) * 1.6, f[2] + (s.z - f[2]) * e, p.yaw); for (var i = 0; i < 3; i++) { var g = dead * 14 + i * 2.1; X.dot(p.x + Math.cos(g) * 0.95, p.y + 0.3 + i * 0.55, p.z + Math.sin(g) * 0.95, 0, 0.6, 0, 0.17, i % 2 ? '#fff3a0' : '#ffffff', 0.5, 0); } if (u >= 1) { p.put(s.x, s.y + 0.05, s.z, s.yaw); dead = 0; X.tone(880, 0.12, 0.1, 'sine', 1300); X.burst(p.x, p.y + 1, p.z, 8, 2.5, ['#fff', '#bdf0ff']); } }

    // ---- なぞの場所に入ったら：カメラを見やすい向きへ、遊び方を1回だけ ----
    var ZN = { hashi: { in: function () { return W.hn < 2 && p.x > 1.5 && p.x < 13.2 && p.z > -1 && p.z < 10.4 && p.y < 5; }, aim: { yaw: -Math.PI / 2, pitch: 0.62, dist: 10.5 }, tip: '川《かわ》の 長《なが》さに ぴったりの 板《いた》に とびのろう' }, ishi: { in: function () { return p.x < -9.5 && p.x > -29 && p.z > -3 && p.z < 7.5 && p.y < 5; }, aim: { yaw: Math.PI / 2, pitch: 0.5, dist: 8.8 }, tip: 'きまりを 見《み》つけて、正《ただ》しい 石《いし》へ ジャンプ' }, kame: { in: function () { return p.x < -1.6 && p.x > -15 && p.z > 8 && p.z < 17; }, aim: { yaw: 0.25, pitch: 0.86, dist: 11.5, x: -9.5, z: 12 }, tip: 'カメに 道《みち》を おしえよう。さいごに ▶ へ' }, moyou: { in: function () { return p.x > 3.6 && p.x < 14.5 && p.z > 11 && p.z < 18; }, aim: { yaw: 0, pitch: 0.92, dist: 10.5 }, tip: '見本《みほん》を 見《み》て、右《みぎ》の 床《ゆか》に とびのろう' } }, told = {};
    var TIPM = { copy: '左《ひだり》と おなじ もようを、右《みぎ》に つくろう。床《ゆか》に とびのると 色《いろ》が かわる', mirror: 'かがみに うつした もようを、右《みぎ》に つくろう', turn: 'くるっと 半分《はんぶん》 回《まわ》した もようを、右《みぎ》に つくろう' };
    function zones() {
      var z = null; Object.keys(ZN).forEach(function (k) { if (!z && !W.found[k] && !W.seeds2 && ZN[k].in()) z = k; }); if (z === W.zone) return; W.zone = z; cm.aim = z ? Object.assign({}, ZN[z].aim, { dist: ZN[z].aim.dist * (X.w / X.h < 0.8 ? 1.4 : 1) }) : null; chips(); if (!z) { X.tip(''); return; } if (told[z]) return; told[z] = 1; X.tip(guide(z)); tipT = 8; if (X.small) X.later(function () { if (W.zone === z) X.read(); }, 300);
    }
    function guide(z) { return z === 'moyou' ? TIPM[W.q.moyou.mode] : z === 'ishi' && S.lv === 'k' ? '1、2、3の じゅんばんに 石《いし》を わたろう' : z === 'hashi' ? '川《かわ》の 長《なが》さは ' + fmt(W.hs[Math.min(1, W.hn)].q.val) + '。' + (W.hs[Math.min(1, W.hn)].q.need > 1 ? '板《いた》を たして ぴったりに しよう' : 'おなじ 数《かず》の 板《いた》に とびのろう') : ZN[z].tip; }
    var tipT = 0;
    // 見つからない時の助け：しばらく進んでいないと、いちばん近い たね（か なぞの場所）へ 光の つぶが 飛ぶ
    var GO = { michi: [2, 11], bane: [10.5, -11.5], ana: [0.5, -19], sora: [-4, -9.5], hashi: [6, 4.5], ishi: [-12.5, 2.5], kame: [-4, 12.5], moyou: [9, 13] }, wisp = 0;
    function helper(dt) { if (W.zone) return; W.idle += dt; var w = X.small ? 9 : 22; if (W.idle < w) return; wisp -= dt; if (wisp > 0) return; wisp = 1.1; var b = null, d = 1e9; ID.forEach(function (k) { if (W.found[k]) return; var g = GO[k], e = Math.hypot(g[0] - p.x, g[1] - p.z); if (e < d) { d = e; b = g; } }); if (!b || d < 2) return; var x = (b[0] - p.x) / d, z = (b[1] - p.z) / d; for (var i = 0; i < 9; i++) X.dot(p.x + x * (1 + i * 0.35), p.y + 1.1 + Math.sin(i) * 0.12, p.z + z * (1 + i * 0.35), x * 5, 0.5, z * 5, 0.17, i % 2 ? '#ffe14d' : '#ffffff', 0.9, 0); }

    // ---------------- 1コマ ----------------
    // カメラと主人公の間に来た木は 消す
    var v1 = new T3.Vector3(), v2 = new T3.Vector3(); function clearView() { v1.set(p.x, p.y + 1, p.z).sub(cam.position); var l = v1.length(); v1.normalize(); W.tr.forEach(function (q) { v2.set(q.x, q.y, q.z).sub(cam.position); var u = v2.dot(v1); q.m.visible = !(u > -q.r && u < l - 0.3 && v2.addScaledVector(v1, -u).length() < q.r) || mode === 'menu'; }); }
    function tick(dt) {
      t += dt; anims(dt); if (tipT > 0 && (tipT -= dt) <= 0) X.tip(''); if (!p) return; W.clouds.forEach(function (c, i) { c.position.x += dt * (0.25 + i * 0.05); if (c.position.x > 80) c.position.x = -80; });
      if (mode === 'menu') { cm.at = { x: 0, y: 3.4, z: 0, d: X.w / X.h < 1 ? 62 : 44 }; cm.pitch = 0.5; if (!X.still) cm.yaw += dt * 0.1; W.fl.forEach(function (f) { mv(f, dt); }); H.tick(p, dt, X.still); spin(dt); sparkle(); cm.tick(dt, 0); return; }
      pad.tick(dt); W.fl.forEach(function (f) { mv(f, dt); }); if (dead) bubble(dt); else { var d = cm.dir(pad.x, pad.y); stonesTick(dt); p.step(dt, d.x, d.z, pad.jump); W.sp.forEach(function (s) { if (p.ride === s.b) { p.hop(s.v); s.a = 1; jumped = false; X.tone(260, 0.4, 0.16, 'triangle', 900); } }); if (mode === 'play') Object.keys(W.seeds).forEach(function (k) { var s = W.seeds[k]; if (s && s.a > 0.7 && Math.hypot(s.x - p.x, s.z - p.z) < 1.25 && Math.abs(s.y + 0.4 - p.y) < 1.7) take(k); }); }
      W.sp.forEach(function (s) { s.a = Math.max(0, s.a - dt * 2.2); s.m.scale.y = 1 + (X.still ? 0 : Math.sin(s.a * 18) * s.a * 0.5); });
      H.tick(p, dt, X.still); sh.tick(); if (dead) sh.m.visible = false; spin(dt); sparkle(); if (mode === 'play') { zones(); helper(dt); } cm.tick(dt, pad.x); clearView(); if (mode === 'end' && !X.still && Math.random() < dt * 5) X.burst(p.x + (Math.random() - 0.5) * 8, p.y + 3, p.z + (Math.random() - 0.5) * 8, 5, 4); keepT += dt; if (keepT > 4 && p.on && mode === 'play') { keepT = 0; save(); }
    }
    var keepT = 0;
    function spin(dt) { Object.keys(W.seeds).forEach(function (k) { var s = W.seeds[k]; s.a = Math.min(1, s.a + dt * 1.6); s.m.rotation.y += dt * 1.8; s.m.position.y = 0.25 + (X.still ? 0 : Math.sin(t * 2.2) * 0.12) + Math.sin(s.a * Math.PI) * 1.4; if (!X.still && Math.random() < dt * 2.4) X.dot(s.x + (Math.random() - 0.5) * 1.2, s.y + 0.6 + Math.random(), s.z + (Math.random() - 0.5) * 1.2, 0, 1.2, 0, 0.1, '#fff3a0', 0.8, 0); }); if (W.gem) { W.gem.rotation.y += dt * 1.5; } W.sg.visible = W.in < 5 && p.x < -6 && Math.abs(p.z - 2.5) < 9; W.mg.visible = Math.hypot(p.x - 9, p.z - 14) < 6.5; W.hs.forEach(function (h) { if (h.big) h.big.visible = !W.found.hashi && h === W.hs[W.hn] && p.x > 0 && Math.abs(p.z - 4.5) < 8; }); (W.pl || []).forEach(function (o) { o.tg.visible = o.g.visible && (W.zone === 'hashi' || Math.abs(p.x - 7) + Math.abs(p.z - 5) < 11); o.g.position.y = 2 + (o.hint && !X.still ? Math.abs(Math.sin(t * 5)) * 0.25 : 0); }); }

    // ---------------- 流れ ----------------
    function save() { if (mode === 'play' && W && p) { var s = p.safe || p; X.mark({ q: W.q, found: W.found, miss: W.miss, at: [s.x, s.y + 0.05, s.z, p.yaw] }); } }
    function say() { return W && W.zone ? guide(W.zone) : 'ひかる たねを 8つ さがそう。いま ' + (W ? count() : 0) + 'こ。'; }
    function play() {
      var re = X.re; X.re = null; X.begin(S, 0); log = X.log = re ? re.log : []; told = {}; an = []; busy = false; dead = 0; world(re); mode = 'play'; cm.at = null; cm.pitch = 0.44; cm.snap(0); H.root.visible = true; pad.show(true); X.bgm(root.Bgm && root.Bgm.LOOP && root.Bgm.LOOP.mini ? 'mini' : 'field'); hud(); save();
      X.msg(re ? 'つづきから！' : 'しまの ぼうけん！', 'ok dg', 1.4); X.later(function () { if (mode === 'play' && !W.zone) { X.tip('左《ひだり》で 歩《ある》く。右《みぎ》の オレンジで ジャンプ。光《ひか》る たねを 8つ さがそう'); tipT = 8; } }, 1500);
    }
    async function finish() {
      if (mode !== 'play') return; mode = 'end'; X.tip(''); X.$('.mi-ps').style.display = 'none'; pad.show(false); X.bgm('win'); H.joy = 99; X.msg('ぜんぶ みつけた！', 'big', 2.4); cm.aim = { yaw: p.yaw + Math.PI, pitch: 0.2, dist: 5.5 }; await X.wait(3000);
      var ok = log.filter(function (x) { return x.ok; }).length, pz = log.filter(function (x) { return PUZ[x.q.k]; }), h = '<div class="bw-res"><div><span>' + F('見《み》つけた たね') + '</span><b>8</b></div><div><span>' + F('一度《いちど》も まちがえずに とけた なぞ') + '</span><b>' + pz.filter(function (x) { return x.ok; }).length + ' / 4</b></div></div><p>' + F('もう一度《いちど》 遊《あそ》ぶと、なぞが かわるよ') + '</p>';
      if (await X.result('しまの ぼうけん 大《だい》せいこう！', h, { game: 'shima', lv: S.lv, score: ok, right: ok, total: 8, log: log })) start();
    }
    async function start() { mode = 'menu'; if (pad) pad.show(false); an = []; busy = false; dead = 0; X.sky('#49aef2', '#c9f1ff', '#c9f1ff'); sc.fog = new T3.Fog('#c9f1ff', 45, 230); world(null); H.joy = 0; X.bgm('town'); await X.menu('ぼうけん アイランド', '歩《ある》いて、とんで、光《ひか》る たねを 8つ さがそう。<br>落《お》ちても だいじょうぶ。時間《じかん》も 気《き》にしなくて いいよ。', [['学年《がくねん》', 'lv', X.LV]], S); play(); }
    X.el.classList.add('mi-sm'); pad = K.pad(X.el, { on: function () { return mode === 'play' && !X.$('.mi-ov'); }, turn: function (x, y) { cm.turn(x, y); } }); pad.el.style.zIndex = 0; pad.show(false);
    function size() { cam.fov = X.w / X.h < 0.8 ? 68 : 54; cam.updateProjectionMatrix(); } size();
    // 5・6さい の指の手本：はじめに 歩き方、つぎに 跳び方。なぞの板の上で 手が止まったら もう一度 跳び方
    var walked = 0, leapt = false;
    function hand() {
      if (!X.small || mode !== 'play' || dead || busy) return null; if (p.speed > 1) walked++; if (jumped) leapt = true; if (walked < 25) { var r = pad.el.querySelector('.ar-s').getBoundingClientRect(), c = pad.el.getBoundingClientRect(), x = r.left - c.left + r.width / 2, y = r.top - c.top + r.height / 2; return { k: 'walk', path: [[x, y], [x, y - r.height * 0.6]], say: 'ここを 指《ゆび》で うごかすと 歩《ある》くよ' }; }
      return !leapt || W.zone && p.speed < 0.5 ? { k: 'jump', el: pad.el.querySelector('.ar-j'), late: leapt, say: 'オレンジを おすと ジャンプ' } : null;
    }
    return { start: start, guide: hand, tick: tick, S: S, size: size, say: say, btn: function () {}, mode: function () { return mode; }, part: function (l) { return l.filter(function (x) { return x.ok; }).length; }, get p() { return p; }, get W() { return W; }, get cm() { return cm; }, pad: pad, solid: solid, top: top,
      end: function () { sc.fog = null; pad.close(); if (sh) sh.close(); X.el.classList.remove('mi-sm'); if (W) W.g.traverse(function (m) { if (m.userData.g) m.geometry.dispose(); }); own.forEach(function (o) { o.dispose(); }); } };
  });
})(window);
