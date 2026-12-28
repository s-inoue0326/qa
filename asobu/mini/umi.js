// うみの なかの ぼうけん：海の中を泳ぐ 6つのコース（浅い海 → 深海）。地形と表は umi_core.js、立体は m/umi.glb、宝石・図鑑・かじ屋・道具は shima_heya.js と同じ物を使う
//  流れ：コースの地図 → しんじゅを集める → とびら → 宝箱（小学生は 紙の問題1問）→ 光る門 → 次のコースが開く。いつでも「もどる」で 冒険へ帰れて、進みは 持ち物（s.kura の sea）に残る
//  操作：左で泳ぐ、右のオレンジを押すと上へ、はなすと ゆっくり しずむ、青で攻撃。岩に当たると 自動で こえる・くぐる。当たっても はね返されるだけ（負け・へる物は無い）
//  コースは 1つずつ作って、終わったら消す（古い iPad のため）
(function (root) {
  'use strict';
  root.Mini.add('umi', async function (X) {
    var T3 = X.T3, K = root.Aruku3D, C = root.UmiCore, F = X.F, sc = X.scene, cam = X.cam, who = X.opt.who || 'boy_fudan', L = C.COURSE;
    function man(n) { return X.load('../aruku/w_' + n + '.glb'); }
    var a = await Promise.all([man(who).catch(function () { return man(/^girl/.test(who) ? 'girl_fudan_layer' : 'boy_fudan'); }), X.load('umi'), X.load('shima_he')]), P = a[1], HE = a[2];
    var S = X.team({}), mode = 'menu', t = 0, own = [], W = null, p = { x: 0, y: 3, z: 0, vx: 0, vy: 0, vz: 0, speed: 0, on: true, yaw: 0, airT: 0, land: 0 }, cm = null, pad = null, log = [], low = 0, asking = false, ended = false; S.n = '1';
    function keep(o) { own.push(o); return o; }
    function at(m, x, y, z, r, s) { m.position.set(x, y, z); if (r) m.rotation.y = r; if (s) m.scale.setScalar(s); return m; }
    var GLOW = {}; function glow(c) { return GLOW[c] || (GLOW[c] = keep(new T3.MeshBasicMaterial({ color: c, fog: false }))); }   // 霧の むこうでも 光って見える色
    var PEARL = keep(new T3.MeshLambertMaterial({ color: '#fff6fc', emissive: '#a8829c', fog: false }));
    var TINT = {}; function tint(c) { if (!TINT[c]) { TINT[c] = keep(X.mat.clone()); TINT[c].color.set(c); } return TINT[c]; }
    var starG = keep(new T3.OctahedronGeometry(0.3)), M4 = new T3.Matrix4();

    // ---- 宝石・図鑑・かじ屋（島と共通） ----
    var tipT = 0, tipS = '', an = [];
    function tip(s, sec, q) { X.tip(s); tipT = sec || 6; tipS = s; if (q === true || !X.small && q !== 'yomu') return; var w = W; X.later(function () { if (W === w && tipS === s) X.read(); }, 250); }
    function anim(sec, f, end) { an.push({ u: 0, s: X.still ? Math.min(sec, 0.2) : sec, f: f, end: end, w: W }); }
    var H = K.hito(T3, a[0], X.mat), hat = new T3.Mesh(keep(new T3.SphereGeometry(0.27, 14, 10)), keep(new T3.MeshBasicMaterial({ color: '#d8f6ff', transparent: true, opacity: 0.24, depthWrite: false }))); hat.position.set(0, 0.66, 0.01); H.n.add(hat); H.n.rotation.order = 'YXZ'; sc.add(H.root); H.root.visible = false;
    var A = { X: X, S: S, keep: keep, tip: tip, anim: anim, get W() { return W; }, get p() { return p; }, get mode() { return mode; }, get low() { return low; }, get tipOn() { return tipT > 0; }, save: function () { save(); } };
    var HY = root.ShimaHeya.make(A, { town: {} }, HE, H, { id: 'umi', closed: function () { if (mode === 'map') map(); } });
    function sea() { return C.sea(HY.d); }

    // ---------------- コースを作る ----------------
    function wipe() { if (!W) return; var w = W; W = null; sc.remove(w.g); w.g.traverse(function (m) { if (m.isInstancedMesh) m.dispose(); if (m.userData.g) m.geometry.dispose(); if (m.isSprite) { m.material.map.dispose(); m.material.dispose(); } }); w.yuk.forEach(function (m) { m.free(); }); w.sh.close(); sc.remove(w.sh.m); an = []; }
    function build(i, re, P4) {
      wipe(); var c = L[i], gr = C.grid(c), G = gr.G, w = W = { land: [], i: i, c: c, gr: gr, G: G, g: new T3.Group(), box: [], yuk: [], dim: [], foe: [], pearl: [], gem: [], oke: [], st: [], vent: [], q: re ? re.q : { foe: {}, pearl: {}, door: 0, iki: 0 }, idle: 0, u: 0, back: 0, got: {} }, q = w.q, z;
      var wall = function (x, y, z) { return gr.solid(x, y, z); };
      // 地形：16ますごとに 分けて網目に（見えない所を 描かないで済む）
      for (z = gr.z0; z < C.Z1; z += 16) { var m = new T3.Mesh(K.land(T3, { x0: C.X0, x1: C.X1, y0: 0, y1: C.Y1, z0: z, z1: Math.min(C.Z1, z + 16), at: function (x, y, z) { var v = gr.get(x, y, z); return v ? c.pal[v] : null; }, solid: function (x, y, z) { return gr.get(x, y, z) > 0; }, face: function (k, f, x, y, z) { var j = 1 + ((x * 7 + y * 13 + z * 5) % 5 - 2) * 0.014; return [k[0] * j, k[1] * j, k[2] * j]; } }), X.mat); m.userData.g = 1; w.g.add(m); w.land.push({ m: m, z0: z, z1: z + 16 }); }
      function pos(u, s, h) { var o = G.at(u, s); return [o.x, gr.floor(o.x, o.z) + (h || 0), o.z]; } w.pos = pos;
      function put(g, u, s, h, r, k, m) { var o = pos(u, s, h), e = at(X.mesh(g, m), o[0], o[1], o[2], r, k); w.g.add(e); return e; }
      function gem(u) { return c.gems.some(function (g) { return Math.abs(g[1] - u) < 2.4; }) || Math.abs(c.iki.at[0] - u) < 3; }
      function edge(parts, step, s0, r, k) { parts.forEach(function (g, n) { var l = []; for (var u = 6 + n * step / parts.length, j = n; u < G.L - 2; u += step, j++) [1, -1].forEach(function (d) { var uu = u + (d > 0 ? 0 : step * 0.45), o = pos(uu, d * (s0 + j * 7 % 3 * 0.07)); if (gem(uu) || Math.abs(o[2] - c.door) < 2.5 || Math.abs(o[2] - c.goal) < 3) return; l.push([o[0], o[1] - 0.05, o[2], j * 2.3 + d, (k || 1) * (0.8 + j * 5 % 4 * 0.13)]); }); if (l.length) { var e = X.many(g, l, r && r[n]); w.g.add(e); w.dim.push(e); } }); }
      if (c.id === 'sango' && P4) { edge([P4.sango, P4.sango2, P4.hitode, P4.sango], 7, 1.0, [null, null, null, tint('#ffb0d8')], 0.95); }
      if (c.konbu) edge([P.konbu], 5, 0.98, null, 0.95);
      if (c.id === 'hune') { edge([P.uni], 9, 1.0); at(w.g.add(X.mesh(P.hune)) && w.g.children[w.g.children.length - 1], G.xAt(c.hune), 2, c.hune, 0, 1); }
      if (c.dark) edge([P.tama, P.tama, P.tama], 5, 1.05, [glow('#4fe0ff'), glow('#9a7bff'), glow('#59ffb0')], 0.45);
      if (c.id === 'miyako') { edge([P.hasira], 9, 0.98, null, 0.9); [[8, 1.9], [20, -2], [32, 2], [44, -2], [56, 2.1], [66, -2.1], [92, 2.4], [92, -2.4]].forEach(function (o) { var e = G.at(o[0], o[1]); [P.tou, P.mado].forEach(function (g, n) { w.g.add(at(X.mesh(g, n ? glow('#ffe58a') : null), e.x, 5.5, e.z, 0, 1.15)); }); }); }
      // 進む向きの やじるし（字が読めなくても 分かる）
      var ar = []; for (var u = 17; u < G.L - 6; u += 13) { var e = pos(u, 0, 0.08), d = G.at(u, 0); if (!c.youg || !c.youg.some(function (y) { return u > y[0] - 1 && u < y[1] + 1; })) ar.push([e[0], e[1], e[2], Math.atan2(-d.dx, -d.dz), 1]); } w.g.add(X.many(P.yaji, ar, glow(c.dark ? '#ffd23d' : '#fff3a0')));
      // 道しるべの つぶ（取っても 数えない）
      for (u = 7; u < G.L - 5; u += 2.6) { e = pos(u, Math.sin(u * 0.21) * 0.28, 1.5 + Math.sin(u * 0.33) * 0.9); if (gr.solid(Math.floor(e[0]), Math.floor(e[1]), Math.floor(e[2])) || e[1] > C.TOP) continue; w.st.push(e); } w.sm = new T3.InstancedMesh(starG, glow('#ffe98a'), w.st.length); w.sm.frustumCulled = false; w.g.add(w.sm);
      // 熱い水の ふき出し口・ようがん・潮の流れ・たる
      (c.ento || []).forEach(function (o) { var e = pos(o[0], o[1]); put(P.ento, o[0], o[1], 0, 0, 0.8); w.vent.push(e); w.box.push(bx(e[0], e[2], 0.75, e[1], e[1] + 1.4)); });
      (c.youg || []).forEach(function (y) { var l = []; for (var u = y[0]; u < y[1]; u += 0.5) for (var s = -1.1; s <= 1.11; s += 0.11) { var e = pos(u, s, 0.03); l.push([Math.floor(e[0]) + 0.5, e[1], Math.floor(e[2]) + 0.5]); } var k = {}; l = l.filter(function (v) { var n = v[0] + ',' + v[2]; if (k[n]) return false; return k[n] = 1; }); w.hot = (w.hot || []).concat(l); w.g.add(X.many(P.youg, l, null)); });
      if (c.oke) [-0.8, -0.4, 0, 0.4, 0.8].forEach(function (s, n) { if (q['o' + n]) return; var e = pos(c.oke, s), b = bx(e[0], e[2], 0.55, e[1], e[1] + 1.35); w.box.push(b); w.oke.push({ n: n, x: e[0], y: e[1], z: e[2], b: b, m: put(P.oke, c.oke, s, 0, n) }); });
      // しんじゅ と とびら（はまった数は とびらの上の 丸い あなで見える）
      c.pearl.forEach(function (o, n) { if (q.pearl[n] || q.door) return; var e = pos(o[0], o[1], o[2]); e[1] = Math.min(e[1], C.TOP + 0.4); w.pearl.push({ n: n, x: e[0], y: e[1], z: e[2], m: put(P.tama, o[0], o[1], o[2], 0, 1.35, PEARL) }); w.pearl[w.pearl.length - 1].m.position.y = e[1]; });
      w.need = C.need(X.small); w.hole = []; var gx = gr.gate(c.door), n; for (n = 0; n < w.need; n++) { var hx = gx + (n - (w.need - 1) / 2) * 0.95; w.g.add(at(X.mesh(P.ana), hx, 6.75, c.door + 1.06)); var hm = at(X.mesh(P.tama, PEARL), hx, 6.75, c.door + 1.2, 0, 1.05); w.g.add(hm); w.hole.push(hm); } w.door = gate(gx, c.door, !!q.door); if (c.boss) w.gate = gate(gr.gate(c.goal), c.goal, !!q.boss); holes();
      w.gx = gr.gate(c.goal); w.g.add(at(X.mesh(P.mon), w.gx, 2, c.goal + 1.1)); w.maku = X.mesh(P.maku, keep(new T3.MeshBasicMaterial({ color: '#9dfcff', transparent: true, opacity: 0.55, fog: false, depthWrite: false }))); w.g.add(at(w.maku, w.gx, 2, c.goal + 0.9));
      // 石（1つにつき 1日1回）と 宝箱（ずっとで 1回）
      c.gems.forEach(function (o, n) { var k = 'umi_' + c.id + n; if (HY.d.day.t[k]) return; var e = pos(o[1], o[2], o[3]); w.gem.push({ g: o[0], k: k, x: e[0], y: e[1], z: e[2], m: at(w.g.add(X.mesh(HE['g_' + o[0]])) && w.g.children[w.g.children.length - 1], e[0], e[1], e[2], 0, 1.1) }); });
      var cu = G.uz(c.goal) - 6.5, ce = pos(cu, 0.62), cg = new T3.Group(), fu = X.mesh(HE.futa), was = !!HY.d.box['umi_' + c.id]; cg.add(X.mesh(HE.hako)); fu.position.set(0, 0.62, -0.4); if (was) fu.rotation.x = -1.9; cg.add(fu); at(cg, ce[0], ce[1], ce[2], -0.5, 1.15); w.g.add(cg); w.hako = { x: ce[0], y: ce[1], z: ce[2], f: fu, open: was }; w.box.push(bx(ce[0], ce[2], 0.7, ce[1], ce[1] + 1));
      // 生き物
      var ik = pos(c.iki.at[0], c.iki.at[1], c.iki.at[2]); w.iki = { x: ik[0], y: ik[1], z: ik[2], m: at(X.mesh(P[c.iki.k]), ik[0], ik[1], ik[2], 0, { ika: 0.62, tube: 1, utsubo: 0.9 }[c.iki.k] || 0.9), met: !!q.iki }; w.g.add(w.iki.m);
      c.foe.forEach(function (o, n) { if (!q.foe[n]) foe(o, n); }); if (c.boss && !q.boss) boss();
      var y = root.Yuka && root.MiniBun && MiniBun.yuka('umi', X.small, 's'); if (y && !re) { var ym = root.Yuka.make(T3, y, 5, { deep: 1.4 }), y0 = pos(10.6, 0); at(ym, y0[0], 2.06, y0[2]); w.g.add(ym); w.yuk.push(ym); }
      sc.add(w.g); var mv = K.mover({ solidAt: wall, boxes: function () { return w.box; }, x: 0, y: 3, z: 0 }), s0 = re && re.at || (function () { var o = G.at(2.6); return [o.x, 3.4, o.z, 0]; })(); p = { x: s0[0], y: s0[1], z: s0[2], yaw: s0[3], vx: 0, vy: 0, vz: 0, speed: 0, on: true, airT: 0, land: 0, free: mv.free, under: mv.under }; if (!p.free(p.x, p.y, p.z)) { var o = G.at(2.6); p.x = o.x; p.y = 3.4; p.z = o.z; p.yaw = 0; }
      cm = K.camera(cam, p, { solidAt: function (x, y, z) { return gr.get(x, y, z) > 0; }, dist: 7.4, pitch: 0.36, up: 1.1, settle: 0 }); w.sh = K.shade(T3, p); sc.add(w.sh.m); H.root.visible = true; aim(0, true); light(); dim();
    }
    function bx(x, z, r, y0, y1) { return { x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0: y0, y1: y1, dx: 0, dy: 0, dz: 0, still: true }; }
    function gate(x, z, open) { var o = { x: x, z: z, open: open, m: new T3.Group(), b: { x0: x - 2, x1: x + 2, y0: 2, y1: 6, z0: z + 0.2, z1: z + 0.8, dx: 0, dy: 0, dz: 0, still: true } }; if (open) return o; for (var i = 0; i < 4; i++) o.m.add(at(X.mesh(P.ita), i - 1.5, 0, 0)); at(o.m, x, 2, z + 0.5); W.g.add(o.m); W.box.push(o.b); return o; }
    function openGate(o, f) { if (o.open) return; o.open = true; W.box.splice(W.box.indexOf(o.b), 1); X.snd('charge'); X.noise(0.5, 0.2, 300); X.burst(o.x, 4, o.z + 1, 40, 5); anim(0.9, function (u) { o.m.position.y = 2 + u * u * 4.4; o.m.scale.y = Math.max(0.01, 1 - u * u); }, function () { o.m.visible = false; if (f) f(); }); }
    function holes() { var n = Object.keys(W.q.pearl).length; W.hole.forEach(function (m, i) { m.visible = i < n || !!W.q.door; }); }
    function light() { var c = W.c, lamp = c.dark && HY.d.tool.lamp, l = c.light + (lamp ? 0.8 : 0); X.hemi.intensity = l; X.sun.intensity = l * 0.7; X.sky(c.sea[0], c.sea[1], c.sea[1]); sc.fog = new T3.Fog(c.sea[1], c.fog[0] * (lamp ? 1.5 : 1), c.fog[1] * (lamp ? 1.5 : 1)); }

    // ---------------- 敵。当たっても はね返されるだけ。たおすと 目がバッテン（わらわない） ----------------
    var FO = { huwa: { n: 'フワララ', r: 0.85, y: 0.1, hp: 1, tip: 'クラゲの フワララだ！ 青《あお》い ボタンで たたこう' }, gabu: { n: 'ガブリン', r: 0.9, y: 0, hp: 1, tip: 'ガブリンが つっこんで くるよ。よこへ よけて たたこう！' }, guru: { n: 'グルタコ', r: 1.05, y: 0.8, hp: 1, tip: 'グルタコが 回《まわ》って いる間《あいだ》は かたい。止《と》まったら たたこう！' }, bou: { n: 'ボウアン', r: 1.1, y: 0, hp: 2, tip: 'ちょうちんの ボウアンだ。2回《かい》 たたこう' } };
    function foe(o, n) {
      var f = FO[o[0]], e = { k: o[0], n: n, f: f, hp: f.hp, mx: f.hp, st: 'walk', t: n * 0.7, cool: 0, u: o[1], s: o[2] }, q = W.pos(o[1], o[2], o[3]), g = e.g = new T3.Group(); e.x = e.x0 = q[0]; e.y = e.y0 = Math.min(q[1], 7); e.z = e.z0 = q[2]; g.add(X.mesh(P[o[0]])); e.me = X.mesh(P[o[0] + '_me']); e.bt = X.mesh(P[o[0] + '_bt'], o[0] === 'bou' ? glow('#ffffff') : null); e.bt.visible = false; g.add(e.me, e.bt); if (o[0] === 'bou') g.add(X.mesh(P.bou_hi, glow('#fff08a'))); at(g, e.x, e.y, e.z); W.g.add(g); W.foe.push(e);
    }
    function turn(e, dt, x, z, k) { var y = Math.atan2(x, z); e.g.rotation.y += K.wrap(y - e.g.rotation.y) * (1 - Math.exp(-dt * (k || 5))); }
    function inside(x, y, z) { return W.G.near(x, z).d < W.c.w - 1 && y > 2.6 && y < 8 && !W.gr.solid(Math.floor(x), Math.floor(y), Math.floor(z)); }
    function foes(dt) {
      W.foe.forEach(function (e) {
        e.t += dt; e.cool = Math.max(0, e.cool - dt); var dx = p.x - e.x, dy = p.y + 0.8 - e.y - e.f.y, dz = p.z - e.z, d = Math.hypot(dx, dz), near = d < 9 && Math.abs(dy) < 5, sp = X.small ? 0.65 : 1; if (d > 34) { e.g.visible = false; return; } e.g.visible = true;
        if (e.st === 'ko') return; if (near && !W.got['t' + e.k] && tipT <= 0) { W.got['t' + e.k] = 1; tip(e.f.tip, 5); }
        if (e.k === 'huwa') { e.y = e.y0 + Math.sin(e.t * 1.1 * sp) * 1.5; e.x = e.x0 + Math.sin(e.t * 0.5) * 1.2; e.g.scale.y = 1 + (X.still ? 0 : Math.sin(e.t * 4) * 0.08); turn(e, dt, dx, dz, 3); }
        else if (e.k === 'guru') { var u = e.t % 4; e.hard = u < 1.8; if (e.hard) e.g.rotation.y += dt * 11 * sp; else turn(e, dt, dx, dz, 5); e.y = e.y0 + (e.hard ? 0.35 : 0); }
        else if (e.k === 'bou') { if (near && d > 1.2 && e.cool <= 0) { var v = 1.5 * sp * dt / Math.max(1, Math.hypot(d, dy)), nx = e.x + dx * v, ny = e.y + dy * v, nz = e.z + dz * v; if (inside(nx, ny, nz)) { e.x = nx; e.y = ny; e.z = nz; } } turn(e, dt, dx, dz, 3); }
        else if (e.st === 'look') { turn(e, dt, dx, dz, 9); e.g.position.x = e.x + (X.still ? 0 : Math.sin(e.t * 40) * 0.05); e.w -= dt; if (e.w <= 0) { var l = Math.hypot(dx, dy, dz) || 1; e.st = 'run'; e.w = 1.1; e.v = [dx / l * 8 * sp, dy / l * 8 * sp, dz / l * 8 * sp]; X.noise(0.3, 0.1, 900); } }
        else if (e.st === 'run') { var a1 = e.x + e.v[0] * dt, b1 = e.y + e.v[1] * dt, c1 = e.z + e.v[2] * dt; e.w -= dt; if (e.w <= 0 || !inside(a1, b1, c1)) { e.st = 'walk'; e.w = 2.6; } else { e.x = a1; e.y = b1; e.z = c1; } }
        else { e.w = (e.w || 0) - dt; var s = Math.sin(e.t * 0.6 * sp), q = W.G.at(e.u, s * 0.62), hx = q.x - e.x, hz = q.z - e.z; e.x += hx * dt * 1.6; e.z += hz * dt * 1.6; e.y += (e.y0 - e.y) * dt; turn(e, dt, hx, hz, 5); if (near && d < 7.5 && e.w <= 0 && !X.small) { e.st = 'look'; e.w = 0.9; X.tone(700, 0.12, 0.08, 'square', 900); } }
        e.g.position.set(e.x, e.y, e.z); if (e.tag) e.tag.position.set(e.x, e.y + 1.7, e.z); if (Math.hypot(dx, dy, dz) < e.f.r + 0.5) bump(e.x, e.z);
      });
    }
    var inv = 0; function bump(x, z) { if (inv > 0 || mode !== 'play') return; inv = 1.5; var dx = p.x - x, dz = p.z - z, l = Math.hypot(dx, dz) || 1; p.vx = dx / l * 9; p.vz = dz / l * 9; p.vy = 2.5; p.push = 0.35; X.noise(0.12, 0.2, 500); X.tone(300, 0.2, 0.1, 'triangle', 190); X.burst(p.x, p.y + 1, p.z, 10, 3, ['#ffffff', '#bdf0ff']); }
    function heart(e, y) { if (e.tag) { W.g.remove(e.tag); e.tag.material.map.dispose(); e.tag.material.dispose(); e.tag = null; } if (e.hp <= 0) return; var c = document.createElement('canvas'), k = c.getContext('2d'); c.width = 40 * e.mx + 24; c.height = 56; k.fillStyle = '#2b2340'; k.fillRect(0, 0, c.width, 56); for (var i = 0; i < e.mx; i++) { k.fillStyle = i < e.hp ? '#ff5a7a' : '#6a6288'; k.beginPath(); var x = 32 + i * 40; k.arc(x - 7, 22, 9, 0, 7); k.arc(x + 7, 22, 9, 0, 7); k.moveTo(x - 16, 26); k.lineTo(x, 46); k.lineTo(x + 16, 26); k.fill(); } var tx = new T3.CanvasTexture(c); tx.colorSpace = T3.SRGBColorSpace; e.tag = new T3.Sprite(new T3.SpriteMaterial({ map: tx, fog: false })); e.tag.scale.set(c.width / 56 * 0.6, 0.6, 1); e.tag.position.set(e.x, e.y + y, e.z); W.g.add(e.tag); }
    function kachin(s, k) { X.tone(1500, 0.12, 0.1, 'square', 1300); if (!W.got[k]) { W.got[k] = 1; tip(s, 6); } }
    function ko(e) { e.st = 'ko'; e.me.visible = false; e.bt.visible = true; W.q.foe[e.n] = 1; W.idle = 0; heart(e, 0); [523, 784, 1047].forEach(function (f, i) { X.later(function () { X.tone(f, 0.16, 0.12, 'triangle'); }, i * 60); }); X.msg(e.f.n + 'を たおした！', 'ok dg', 1); X.burst(e.x, e.y + 0.6, e.z, 22, 4.5); anim(1.2, function (u) { e.g.rotation.z = Math.min(1, u * 3) * Math.PI; e.g.position.y = e.y + e.f.y + u * 1.6; e.g.scale.setScalar(u < 0.6 ? 1 : Math.max(0.01, 1 - (u - 0.6) / 0.4)); }, function () { W.g.remove(e.g); W.foe.splice(W.foe.indexOf(e), 1); }); save(); }

    // ---- 深海の魔王 クラーヴァ：衝撃の輪は 上へ泳いで よける → 目を回したら 攻撃 ----
    function boss() {
      var c = W.c.boss, b = W.boss = { x: c[0], y: 2, z: c[1], hp: X.small ? 3 : 6, st: 'sleep', t: 0, n: 0, g: new T3.Group(), arm: [] }; b.mx = b.hp; b.g.add(X.mesh(P.kura)); b.me = X.mesh(P.kura_me); b.bt = X.mesh(P.kura_bt, glow('#ffffff')); b.bt.visible = false; b.g.add(b.me, b.bt);
      for (var i = 0; i < 6; i++) { var a = (i + 0.5) / 6 * 6.283, o = new T3.Group(), m = X.mesh(P.ude); m.rotation.x = -1.1; o.add(m); o.position.set(Math.sin(a) * 1.05, 1.5, Math.cos(a) * 1.0); o.rotation.y = a; b.g.add(o); b.arm.push(m); }
      b.star = new T3.Group(); for (i = 0; i < 4; i++) { var s = new T3.Mesh(starG, glow('#ffe14d')); s.position.set(Math.cos(i * 1.57) * 1.7, 0, Math.sin(i * 1.57) * 1.7); b.star.add(s); } b.star.position.y = 5.4; b.star.visible = false; b.g.add(b.star); at(b.g, b.x, 2, b.z); W.g.add(b.g);
      b.ring = new T3.Mesh(new T3.CylinderGeometry(1, 1, 2.3, 36, 1, true), keep(new T3.MeshBasicMaterial({ color: '#ff7ad0', transparent: true, opacity: 0.75, side: T3.DoubleSide, depthWrite: false, fog: false }))); b.ring.userData.g = 1; b.ring.visible = false; b.ring.position.set(b.x, 3.15, b.z); W.g.add(b.ring);
    }
    function bossTick(dt) {
      var b = W.boss; if (!b || b.st === 'ko') return; var dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz); b.t += dt; b.cool = Math.max(0, (b.cool || 0) - dt);
      if (b.st === 'sleep') { if (d < 13) { b.st = 'wait'; b.t = 0; heart(b, 6.4); X.snd('boss'); X.tone(110, 0.9, 0.18, 'sawtooth', 70); X.msg('深海《しんかい》の魔王《まおう》<br>クラーヴァ！', 'dg', 2.2); X.bgm('boss'); X.later(function () { if (W && W.boss === b && b.st !== 'ko') tip('ピンクの 輪《わ》が くるよ。オレンジを おして 上《うえ》へ にげよう！', 7, 'yomu'); }, 1500); } return; }
      if (b.st !== 'dizzy') b.g.rotation.y += K.wrap(Math.atan2(dx, dz) - b.g.rotation.y) * (1 - Math.exp(-dt * 3)); var up = b.st === 'power' ? Math.min(1, b.t / 0.8) : 0; b.arm.forEach(function (m, i) { var g = b.st === 'dizzy' ? -0.35 : -1.1 - up * 1.3 + (X.still ? 0 : Math.sin(t * 2.4 + i) * 0.12); m.rotation.x += (g - m.rotation.x) * (1 - Math.exp(-dt * 8)); }); if (b.tag) b.tag.position.set(b.x, 8.4, b.z);
      if (b.st === 'wait' && b.t > (b.n ? 1.5 : 2.6)) { b.st = 'power'; b.t = 0; X.tone(180, 1.1, 0.13, 'triangle', 520); }
      else if (b.st === 'power') { b.g.position.y = 2 + up * 0.8; if (b.t > (X.small ? 1.8 : 1.3)) { b.st = 'wave'; b.t = 0; b.ring.visible = true; b.hit = false; b.g.position.y = 2; X.noise(0.6, 0.35, 180); } }
      else if (b.st === 'wave') { var r = 1.6 + b.t * (X.small ? 5 : 7); b.ring.scale.set(r, 1, r); b.ring.material.opacity = 0.75 * Math.max(0.15, 1 - r / 16); if (Math.abs(d - r) < 0.7 && p.y < 4.1) bump(b.x, b.z); if (r > 15) { b.ring.visible = false; b.t = 0; b.n++; if (b.n % (X.small ? 1 : 2) === 0) { b.st = 'dizzy'; b.star.visible = true; X.tone(700, 0.5, 0.1, 'sine', 300); tip('クラーヴァが 目《め》を 回《まわ》した！ 近《ちか》づいて、青《あお》い ボタンで たたこう！', 5, 'yomu'); } else b.st = 'wait'; } }
      else if (b.st === 'dizzy') { b.star.rotation.y += dt * 4; b.g.rotation.z = X.still ? 0 : Math.sin(b.t * 5) * 0.06; if (b.t > (X.small ? 8 : 5)) { b.st = 'wait'; b.t = 0; b.star.visible = false; b.g.rotation.z = 0; } }
      if (d < 2.5 && p.y < 7.2) { if (b.st === 'dizzy') { p.x = b.x + dx / (d || 1) * 2.5; p.z = b.z + dz / (d || 1) * 2.5; } else bump(b.x, b.z); }
    }
    function bossHit(pw) {
      var b = W.boss; if (b.cool > 0) return; if (b.st !== 'dizzy') return kachin('カキン！ 目《め》を 回《まわ》した時《とき》が チャンス', 'nb'); b.cool = 0.4; b.hp = Math.max(0, b.hp - pw); X.tone(330, 0.2, 0.15, 'square', 160); X.burst(b.x, 5, b.z, 24, 6); heart(b, 6.4); anim(0.25, function (u) { b.g.scale.setScalar(1 - Math.sin(u * Math.PI) * 0.1); }); if (b.hp > 0) return;
      b.st = 'ko'; b.me.visible = false; b.bt.visible = true; b.star.visible = false; b.ring.visible = false; W.q.boss = 1; log.push({ q: { k: 'boss' }, ok: true }); X.bgm('win'); X.msg('クラーヴァを たおした！', 'big', 2.4); H.joy = 2; for (var i = 0; i < 6; i++) X.later(function () { if (W) X.burst(b.x + (Math.random() - 0.5) * 5, 5, b.z + (Math.random() - 0.5) * 5, 22, 6); }, i * 220);
      anim(2.4, function (u) { b.g.rotation.x = -Math.min(1, u * 2) * 1.45; b.g.scale.setScalar(u < 0.6 ? 1 : Math.max(0.01, 1 - (u - 0.6) / 0.4)); }, function () { W.g.remove(b.g); openGate(W.gate); X.bgm(SONG); tip('門《もん》が 開《ひら》いた！ 光《ひか》る 門《もん》へ 行《い》こう', 7, 'yomu'); }); save();
    }

    // ---------------- 泳ぐ ----------------
    function swim(dt, d, up) {
      var w = W, c = w.c, near = w.G.near(p.x, p.z), hire = HY.d.tool.hire, sp = 5.6 * (hire ? 1.3 : 1), dir = w.G.at(near.u), tx = d.x * sp, tz = d.z * sp, ty = up ? 4.6 : -0.9, go = Math.hypot(d.x, d.z); w.u = near.u; w.flow = !!c.flow && c.flow.some(function (f) { return near.u > f[0] && near.u < f[1]; });
      if (w.flow) { tx += dir.dx * c.flow[0][2]; tz += dir.dz * c.flow[0][2]; if (!W.got.flow && tipT <= 0) { W.got.flow = 1; tip('潮《しお》の 流《なが》れだ！ すいすい 進《すす》むよ', 4); } }
      w.vent.forEach(function (v) { if (Math.hypot(v[0] - p.x, v[2] - p.z) < 1.7) { ty = 6.5; if (!W.got.vent && tipT <= 0) { W.got.vent = 1; tip('海《うみ》の 底《そこ》から 熱《あつ》い 水《みず》が ふき出《だ》している。あわに のって 上《うえ》へ！', 5); } } });
      // 岩に当たったら：泳ぎたい先の いちばん近い すき間へ、自動で 上がる・下がる
      if (p.block > 0.12 && go > 0.3 && !p.gap) { var l = 1 / go, fx = p.x + d.x * l * 0.9, fz = p.z + d.z * l * 0.9; if (w.G.near(p.x + d.x * l * 1.5, p.z + d.z * l * 1.5).d < c.w - 0.2) { var ok = [true, true]; for (var s = 0.25; s < 8 && !p.gap; s += 0.25) [1, -1].forEach(function (k, n) { var y = p.y + s * k; if (p.gap || !ok[n] || y > C.TOP || y < 1) return; if (!p.free(p.x, y, p.z)) { ok[n] = false; return; } if (p.free(fx, y, fz)) p.gap = { y: y + k * 0.1, k: k, t: 2.4 }; }); } }
      if (p.gap) { p.gap.t -= dt; if (go < 0.3 || p.gap.t < 0) p.gap = null; else if ((p.gap.y - p.y) * p.gap.k > 0) ty = p.gap.k * 4.8; else { ty = 0; p.gap.t -= dt * 2; } }
      if (p.y > C.TOP - 0.5) ty = Math.min(ty, (C.TOP - p.y) * 5); p.push = Math.max(0, (p.push || 0) - dt); var k = 1 - Math.exp(-dt * (p.push ? 1.5 : 5.5)); p.vx += (tx - p.vx) * k; p.vz += (tz - p.vz) * k; p.vy += (ty - p.vy) * (1 - Math.exp(-dt * 5));
      var hit = false, n = Math.max(1, Math.ceil(dt * 60)), q = dt / n; for (var i = 0; i < n; i++) { if (p.free(p.x + p.vx * q, p.y, p.z)) p.x += p.vx * q; else { p.vx *= 0.2; hit = true; } if (p.free(p.x, p.y, p.z + p.vz * q)) p.z += p.vz * q; else { p.vz *= 0.2; hit = true; } if (p.free(p.x, p.y + p.vy * q, p.z)) p.y += p.vy * q; else p.vy = 0; }
      p.block = hit && go > 0.3 ? (p.block || 0) + dt : 0; p.speed = Math.hypot(p.vx, p.vz); if (go > 0.1) p.yaw = K.wrap(p.yaw + K.wrap(Math.atan2(-d.x, -d.z) - p.yaw) * (1 - Math.exp(-dt * 9)));
      if (w.hot && p.y < 3.2 && w.hot.some(function (v) { return Math.abs(v[0] - p.x) < 0.7 && Math.abs(v[2] - p.z) < 0.7 && p.y < v[1] + 0.6; })) { p.vy = 8; X.noise(0.3, 0.2, 700); X.burst(p.x, p.y, p.z, 10, 3, ['#ffb03d', '#ffffff']); if (!W.got.hot) { W.got.hot = 1; tip('あちち！ ようがんだ。上《うえ》を 泳《およ》ごう', 5); } }
      if (X.small || !up) return; w.rose = 1;
    }
    var ph = 0, bub = 0; function pose(dt) {
      var r = Math.min(1.1, p.speed / 5.6), e = 1 - Math.exp(-dt * 8), th = p.push ? -0.5 : Math.max(-0.4, r * 1.2 - p.vy * 0.05 * r), n = H.n, q = H.q; ph += dt * (3 + r * 7); H.joy = Math.max(0, H.joy - dt); if (H.joy) th = 0.1; p.th = (p.th || 0) + (th - (p.th || 0)) * e; n.rotation.x = p.th; n.position.set(0, 0.85 - 0.85 * Math.cos(p.th), -0.85 * Math.sin(p.th));
      function to(g, x, z) { if (!g) return; g.rotation.x += (x - g.rotation.x) * e * 1.5; g.rotation.z += ((z || 0) - g.rotation.z) * e * 1.5; } var kick = Math.sin(ph) * (0.25 + r * 0.45), st = Math.sin(ph * 0.45), up = H.joy > 0; to(q.legR, kick); to(q.legL, -kick); if (!atU) { to(q.armR, up ? -2.7 : -(1.2 + r * 0.7) - st * 0.9 * (0.3 + r), up ? -0.25 : -0.35 - 0.5 * r * (1 - st) / 2); to(q.armL, up ? -2.7 : -(1.2 + r * 0.7) - st * 0.9 * (0.3 + r), up ? 0.25 : 0.35 + 0.5 * r * (1 - st) / 2); }
      H.root.position.set(p.x, p.y + (X.still ? 0 : Math.sin(t * 1.8) * 0.06), p.z); H.root.rotation.y = p.yaw + Math.PI; H.root.visible = mode !== 'map' && (inv <= 0 || X.still || Math.floor(inv * 8) % 2 === 0);
      bub -= dt; if (bub <= 0 && low < 2) { bub = 0.5 - r * 0.25; X.dot(p.x + (Math.random() - 0.5) * 0.4, p.y + 1.5, p.z + (Math.random() - 0.5) * 0.4, 0, 1.6, 0, 0.09 + Math.random() * 0.06, '#e6fbff', 1.6, -0.6); }
    }
    // ボタンの攻撃：くるっと回って まわりを たたく
    var atT = 0, atW = false, atU = 0, atM = {}, struck = 0; function strike(dt) {
      atT = Math.max(0, atT - dt); var on = pad.act && !atW; atW = pad.act; if (!on || atT > 0) return; var w = HY.weapon(), r = w.r + 0.6; atT = 0.45; atU = 0.0001; W.idle = 0; struck++; X.noise(0.13, 0.13, 1100); X.tone(420, 0.14, 0.07, 'sine', 900);
      if (!atM.g) { atM.g = keep(new T3.RingGeometry(0.72, 1, 30, 1, 0, 4.9)); atM.g.rotateX(-Math.PI / 2); atM.mat = keep(new T3.MeshBasicMaterial({ transparent: true, side: T3.DoubleSide, depthWrite: false, fog: false })); atM.m = new T3.Mesh(atM.g, atM.mat); sc.add(atM.m); } atM.mat.color.set(w.c); atM.r = r; atM.m.visible = true; if (atM.k !== w.k) { if (atM.w) H.n.remove(atM.w); atM.k = w.k; atM.w = X.mesh(HE[w.k]); atM.w.scale.setScalar(0.52); atM.w.rotation.z = Math.PI / 2; atM.w.position.set(-0.24, 0.36, 0.04); H.n.add(atM.w); } atM.w.visible = true;
      var n = 0; W.foe.slice().forEach(function (e) { if (e.st === 'ko' || e.cool > 0 || Math.hypot(e.x - p.x, e.z - p.z) > r + e.f.r - 0.2 || Math.abs(e.y + e.f.y - p.y - 0.8) > 2.4) return; n++; if (e.hard) return kachin('カキン！ 回《まわ》って いる時《とき》は かたいよ。止《と》まるのを まとう', 'ng'); e.hp -= w.pw; e.cool = 0.6; if (e.hp <= 0) ko(e); else { heart(e, 1.7); X.tone(330, 0.2, 0.15, 'square', 160); X.burst(e.x, e.y + 0.6, e.z, 14, 4); } });
      W.oke.slice().forEach(function (o) { if (Math.hypot(o.x - p.x, o.z - p.z) > r + 0.4 || p.y > o.y + 2.6) return; n++; W.oke.splice(W.oke.indexOf(o), 1); W.box.splice(W.box.indexOf(o.b), 1); W.g.remove(o.m); W.q['o' + o.n] = 1; X.noise(0.25, 0.3, 500); X.burst(o.x, o.y + 0.8, o.z, 16, 4, ['#b06a34', '#e0a060', '#fff3c0']); });
      var b = W.boss; if (b && b.st !== 'ko' && b.st !== 'sleep' && Math.hypot(b.x - p.x, b.z - p.z) < r + 2 && p.y < 7.5) { n++; bossHit(w.pw); } if (n) X.noise(0.08, 0.2, 700);
    }
    function swing(dt) { if (!atU) return; atU += dt / 0.32; var u = Math.min(1, atU); if (!X.still) H.n.rotation.y = u * 6.283; if (H.q.armR) H.q.armR.rotation.z = -1.45 * Math.sin(u * Math.PI); if (H.q.armL) H.q.armL.rotation.z = 1.2 * Math.sin(u * Math.PI); atM.m.position.set(p.x, p.y + 0.8, p.z); atM.m.scale.setScalar(atM.r * (0.55 + 0.45 * u)); atM.m.rotation.y = X.still ? 0 : u * 7; atM.mat.opacity = 0.85 * (1 - u * u); if (u >= 1) { atU = 0; H.n.rotation.y = 0; atM.m.visible = false; atM.w.visible = false; } }

    // ---------------- 集める・会う・開ける ----------------
    var NOTE = [523, 587, 659, 784, 880, 1047], note = 0;
    function things(dt) {
      var w = W, c = w.c, q = w.q, cx = p.x, cy = p.y + 0.8, cz = p.z;
      w.pearl.slice().forEach(function (o, i) { o.m.position.y = o.y + (X.still ? 0 : Math.sin(t * 2 + i) * 0.14); o.m.visible = Math.hypot(o.x - cam.position.x, o.y - cam.position.y, o.z - cam.position.z) > 4.6; var h = Math.hypot(o.x - cx, o.z - cz), dy = Math.abs(o.y - cy); if (Math.random() < dt * 2.5) X.dot(o.x + (Math.random() - 0.5), o.y + (Math.random() - 0.3), o.z + (Math.random() - 0.5), 0, 0.8, 0, 0.09, '#ffffff', 0.7, 0); if (h < 1.5 && dy < (X.small ? 3.4 : 1.7)) pearl(o); });
      w.gem.slice().forEach(function (o, i) { o.m.rotation.y += dt * 1.3; o.m.position.y = o.y + 0.15 + (X.still ? 0 : Math.sin(t * 2.2 + i) * 0.1); if (Math.hypot(o.x - cx, o.z - cz) < 1.5 && Math.abs(o.y + 0.5 - cy) < 1.9) gemGot(o); });
      w.st.forEach(function (o, i) { if (!o[3] && Math.hypot(o[0] - cx, o[2] - cz) < 1.1 && Math.abs(o[1] - cy) < 1.5) { o[3] = 1; X.tone(NOTE[note++ % 6], 0.18, 0.08, 'sine'); X.burst(o[0], o[1], o[2], 4, 2, ['#fff3a0', '#ffffff']); } if (o[3] || Math.hypot(o[0] - cam.position.x, o[1] - cam.position.y, o[2] - cam.position.z) < 4.6) M4.makeScale(0, 0, 0); else M4.makeRotationY(t * 1.6 + i).setPosition(o[0], o[1], o[2]); w.sm.setMatrixAt(i, M4); }); w.sm.instanceMatrix.needsUpdate = true;
      w.vent.forEach(function (v) { if (low < 2 && Math.random() < dt * 14) X.dot(v[0] + (Math.random() - 0.5) * 1.2, v[1] + 1.4, v[2] + (Math.random() - 0.5) * 1.2, 0, 4.5, 0, 0.14 + Math.random() * 0.12, '#ffffff', 1.3, 0); }); if (w.flow && low < 2 && Math.random() < dt * 16) { var f = w.G.at(w.u + 5 + Math.random() * 5, Math.random() * 1.6 - 0.8), g = c.flow[0][2] * 2.4; X.dot(f.x, 2.6 + Math.random() * 5, f.z, f.dx * g, 0, f.dz * g, 0.09, '#eaffff', 0.9, 0); }
      // とびらの前
      if (!q.door && Math.abs(p.z - c.door) < 4 && Math.abs(p.x - w.door.x) < 5) { var left = w.need - Object.keys(q.pearl).length; if (left <= 0) door(); else if (!(w.dt > 0)) { w.dt = 9; tip('とびらを あけるには、しんじゅが あと ' + left + 'こ いるよ。光《ひか》る つぶの ほうを さがそう', 6, 'yomu'); w.idle = 99; } } w.dt = Math.max(0, (w.dt || 0) - dt);
      var k = w.iki; if (!X.still) { k.m.position.y = k.y + (c.iki.k === 'tube' || c.iki.k === 'utsubo' ? 0 : Math.sin(t * 1.1) * 0.3); if (c.iki.k === 'kame' || c.iki.k === 'ika') k.m.rotation.y = Math.sin(t * 0.25) * 0.7 + 0.5; else if (c.iki.k !== 'tube') k.m.rotation.y = Math.atan2(cx - k.x, cz - k.z); } if (!k.met && Math.hypot(k.x - cx, k.y + 0.6 - cy, k.z - cz) < 3.4) meet(k);
      var h = w.hako; if (!h.open && Math.hypot(h.x - cx, h.z - cz) < 2 && Math.abs(p.y - h.y) < 2.4) lock(h);
      w.maku.children[0].material.opacity = 0.5 + (X.still ? 0 : Math.sin(t * 3) * 0.15); if ((!c.boss || q.boss) && q.door && p.z < c.goal + 1.6 && Math.abs(p.x - w.gx) < 2.2) finish();
    }
    function pearl(o) { var w = W; w.pearl.splice(w.pearl.indexOf(o), 1); w.q.pearl[o.n] = 1; w.idle = 0; w.g.remove(o.m); X.snd('get'); X.burst(o.x, o.y, o.z, 22, 4, ['#fff2fb', '#ffc8ea', '#ffffff']); H.joy = 0.5; var n = Object.keys(w.q.pearl).length; holes(); hud(n); save(); if (n > w.need) return; var s = ['', 'ひとつ！', 'ふたつ！', 'みっつ！', 'よっつ！', 'いつつ！'][n]; X.msg('しんじゅ ' + n + '<small>あと ' + Math.max(0, w.need - n) + '</small>', 'ok dg', 1.1); X.tell(s); if (n === w.need) X.later(function () { if (W === w && !w.q.door) tip('そろった！ 紫《むらさき》の とびらへ 行《い》こう', 6, 'yomu'); }, 1300); }
    function door() { W.q.door = 1; W.idle = 0; log.push({ q: { k: 'tobira' }, ok: true }); X.msg('とびらが 開《ひら》いた！', 'ok dg', 1.6); X.snd('friend'); openGate(W.door); W.pearl.forEach(function (o) { W.g.remove(o.m); }); W.pearl = []; hud(); save(); }
    function gemGot(o) { var Y = root.HeyaCore, d = HY.d, nw = !d.z[o.g]; W.gem.splice(W.gem.indexOf(o), 1); W.g.remove(o.m); if (!Y.pick(d, Y.today(), o.k, o.g)) return; HY.save(); HY.hud(); W.idle = 0; W.q.ishi = (W.q.ishi || 0) + 1; X.snd('get'); X.burst(o.x, o.y + 0.8, o.z, 18, 4, [Y.GEM[o.g].c, '#fff']); H.joy = nw ? 1.2 : 0.4; X.msg(HY.pic('g_' + o.g, nw ? 130 : 84) + '<small>' + Y.GEM[o.g].n + (nw ? '' : ' ' + d.n[o.g] + 'こ') + '</small>', 'ok dg he-m', nw ? 2.4 : 1.1); if (nw) HY.fact(o.g, true); }
    function meet(k) { var c = W.c, s = sea(), nw = !s.m[c.iki.k]; k.met = true; W.q.iki = 1; W.idle = 0; s.m[c.iki.k] = 1; HY.save(); log.push({ q: { k: 'iki' }, ok: true }); X.snd('friend'); X.burst(k.x, k.y + 1, k.z, 26, 4); X.msg(c.iki.n + 'に あった！', 'ok dg', 1.8); tip(c.iki.t, 11, nw ? 'yomu' : undefined); save(); }
    // 宝箱：小学生は 紙の問題を1問 といて開ける（島の へやと 同じ）。紙が無い時と 5・6さいは そのまま開く
    function lock(h) { h.open = true; if (!X.opt.kami || X.small) return unbox(h); var w = W; X.snd('charge'); X.msg('宝箱《たからばこ》の カギは 紙《かみ》の 問題《もんだい》！', 'dg', 1.1); X.later(function () { if (W !== w || mode !== 'play') return; if (Math.hypot(p.x - h.x, p.z - h.z) > 7 || HY.open || asking) { h.open = false; return; } asking = true; Promise.resolve().then(function () { return X.opt.kami({ id: 'umi' }); }).catch(function (e) { console.error(e); return null; }).then(function (r) { asking = false; if (ended || W !== w || mode !== 'play') return; if (r) log.push({ q: { k: 'hako', kami: true }, ok: !!r.ok }); unbox(h); }); }, 900); }
    function unbox(h) { var Y = root.HeyaCore, c = W.c, b = c.box; W.idle = 0; X.snd('charge'); anim(0.55, function (u) { h.f.rotation.x = -1.9 * (1 - Math.pow(1 - u, 2)); }, function () { var ks = Object.keys(b), nw = ks.filter(function (g) { return !HY.d.z[g]; })[0]; if (!Y.open(HY.d, 'umi_' + c.id, b)) return; HY.save(); HY.hud(); H.joy = 1.4; X.snd('friend'); X.burst(h.x, h.y + 1.4, h.z, 36, 5, ks.map(function (g) { return Y.GEM[g].c; }).concat('#ffe14d')); X.msg(ks.map(function (g) { return HY.pic('g_' + g, 130) + '<small>' + Y.GEM[g].n + (b[g] > 1 ? ' ×' + b[g] : '') + '</small>'; }).join(''), 'ok dg he-m', 2.6); HY.fact(nw || ks[0], !!nw); save(); }); }
    // しばらく 進んでいない時：次に行く所へ 光の つぶが 飛ぶ
    var wisp = 0; function helper(dt) { W.idle += dt; if (W.idle < (X.small ? 8 : 18)) return; wisp -= dt; if (wisp > 0) return; wisp = 1.1; var g = null, d = 1e9, w = W, enough = Object.keys(w.q.pearl).length >= w.need; if (!w.q.door && !enough) w.pearl.forEach(function (o) { var e = Math.hypot(o.x - p.x, o.z - p.z); if (e < d) { d = e; g = w.G.near(o.x, o.z).u; if (e < 9) g = [o.x, o.y, o.z]; } }); else g = w.G.uz(w.q.door ? w.c.goal : w.c.door); if (g == null) return; var q; if (g.length) q = g; else { var u = w.G.near(p.x, p.z).u, o = w.G.at(u + (Math.sign(g - u) || 1) * 7); q = [o.x, p.y + 1, o.z]; } var x = q[0] - p.x, y = q[1] - p.y - 1, z = q[2] - p.z, l = Math.hypot(x, y, z) || 1; for (var i = 0; i < 9; i++) X.dot(p.x + x / l * (1 + i * 0.35), p.y + 1 + y / l * (1 + i * 0.35), p.z + z / l * (1 + i * 0.35), x / l * 5, y / l * 5, z / l * 5, 0.17, i % 2 ? '#ffe14d' : '#ffffff', 0.9, 0); }

    // ---- カメラ：道の先を向く。もどる向きへ泳ぎ続けたら 手をはなす ----
    function aim(dt, snap) { var w = W, b = w.boss, o = w.G.at(w.G.near(p.x, p.z).u + 4), y = Math.atan2(-o.dx, -o.dz), back = p.speed > 2 && (p.vx * o.dx + p.vz * o.dz) / p.speed < -0.35; w.back = back ? w.back + dt : Math.max(0, w.back - dt * 1.5); if (w.back > 1.6) w.back = 1.6; var fight = b && b.st !== 'sleep' && b.st !== 'ko'; if (fight && Math.hypot(b.x - p.x, b.z - p.z) > 2) y = Math.atan2(p.x - b.x, p.z - b.z); cm.aim = w.back > 0.8 && !fight ? null : { yaw: y, pitch: fight ? 0.5 : (w.c.hang || []).some(function (h) { return Math.abs(h[0] - w.u + 1) < 8; }) ? 0.06 : 0.36, dist: (fight ? 10.5 : 7.4) * (X.w / X.h < 0.8 ? 1.25 : 1) }; if (snap) { cm.snap(y); p.yaw = y; } }
    // 霧の むこうの 地形は 描かない
    function far() { var r = sc.fog ? sc.fog.far * 1.5 + 10 : 999, z = cam.position.z; W.land.forEach(function (o) { o.m.visible = o.z1 > z - r && o.z0 < z + r; }); }
    function dim() { if (W) W.dim.forEach(function (m, i) { m.visible = low < 2 || i === 0; }); }

    // ---------------- 1コマ ----------------
    function anims(dt) { for (var i = 0; i < an.length; i++) { var o = an[i]; o.u = Math.min(1, o.u + dt / o.s); if (o.w === W) o.f(o.u); if (o.u >= 1) { an.splice(i--, 1); if (o.end && o.w === W) o.end(); } } }
    var keepT = 0; function tick(dt) {
      if (asking || HY.open || !W) return; t += dt; anims(dt); if (tipT > 0 && (tipT -= dt) <= 0) { X.tip(''); tipS = ''; } if (mode !== 'play' && mode !== 'end') return; inv = Math.max(0, inv - dt); pad.tick(dt);
      if (mode === 'play') { var d = cm.dir(pad.x, pad.y); if (cm.aim) cm.off = 0; strike(dt); swim(dt, d, pad.jump); foes(dt); bossTick(dt); } else { p.speed *= Math.exp(-dt * 3); if (Math.random() < dt * 5 && !X.still) X.burst(p.x + (Math.random() - 0.5) * 6, p.y + 2, p.z + (Math.random() - 0.5) * 6, 5, 3); }
      far(); pose(dt); swing(dt); W.sh.tick(); if (mode === 'play') { aim(dt); cm.tick(dt, pad.x); HY.tick(dt, t); things(dt); if (mode === 'play') helper(dt); keepT += dt; if (keepT > 4) { keepT = 0; save(); } } else cm.tick(dt, 0);
    }

    // ---------------- 流れ ----------------
    var SONG = root.Bgm && root.Bgm.LOOP && root.Bgm.LOOP.mini ? 'mini' : 'field';
    function save() { if (mode === 'play' && W) X.mark({ c: W.i, q: W.q, at: [p.x, p.y, p.z, p.yaw] }); }
    function hud(nw) { var e = X.$('.sm-h'); if (!e) { e = document.createElement('div'); e.className = 'sm-h um-h'; X.hud.appendChild(e); } var n = W.q.door ? W.need : Math.min(W.need, Object.keys(W.q.pearl).length), h = ''; for (var i = 0; i < W.need; i++) h += '<i class="' + (nw === i + 1 ? 'nw' : '') + '"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="' + (i < n ? '#fff2fb' : '#ffffff33') + '" stroke="' + (i < n ? '#e58ac4' : '#ffffffcc') + '" stroke-width="2"/>' + (i < n ? '<circle cx="9" cy="9" r="2.6" fill="#fff"/><path d="M6 15q6 5 12-1" fill="none" stroke="#f3b6dc" stroke-width="2" stroke-linecap="round"/>' : '') + '</svg></i>'; e.innerHTML = h; e.setAttribute('aria-label', 'しんじゅ ' + W.need + 'こ のうち ' + n + 'こ'); HY.hud(); }
    // コースの地図：上が 浅い海、下へ行くほど 深い海
    function map() {
      mode = 'map'; X.st = null; wipe(); H.root.visible = false; if (pad) pad.show(false); sc.fog = null; X.tip(''); tipT = 0; X.hud.innerHTML = ''; X.sky('#8fe3f5', '#1f6fae', '#070c22'); X.bgm('town'); var d = HY.d, s = sea(), nx = C.next(d);
      var o = X.ov('<div class="mi-pn mi-men um-m"><h2>どこまで もぐる？</h2><div class="mi-ml noic">' + L.map(function (c, i) { var op = C.open(d, i); return '<button data-c="' + i + '" class="' + (i === nx ? 'nx' : '') + '" style="--d:' + c.sea[1] + '"' + (op ? '' : ' disabled') + '><img src="' + X.dir + 'img/umi_' + c.id + '.webp' + X.ver + '" alt=""><span>' + c.n + '</span><em>' + F('深《ふか》さ ') + c.m + 'm</em>' + (s.c[c.id] ? '<b class="ok" aria-label="クリアした">★</b>' : op ? '' : '<b class="ky" aria-label="まだ 行けない"><svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#fff" stroke-width="3"/><rect x="4" y="11" width="16" height="11" rx="2" fill="#ffc93c" stroke="#2b2340" stroke-width="1.6"/></svg></b>') + '</button>'; }).join('') + '</div><div class="mi-c"><button data-bk data-back>もどる</button><button data-ka>かじ屋《や》さん</button><button data-zu>石《いし》の 図鑑《ずかん》</button></div></div>');
      o.querySelectorAll('[data-c]').forEach(function (b) { b.onclick = function () { X.off(); go(+b.dataset.c, null); }; }); o.querySelector('[data-bk]').onclick = function () { X.hub(); }; o.querySelector('[data-ka]').onclick = function () { HY.shop(); }; o.querySelector('[data-zu]').onclick = function () { HY.book(); };
    }
    var going = false; async function go(i, re) {
      if (going) return; going = true; mode = 'load'; var P4 = i === 0 ? await X.load('shima4').catch(function () { return null; }) : null; going = false; if (ended) return;
      X.begin(S, 0); log = X.log = re && re.log || []; inv = 0; atU = 0; struck = 0; walked = 0; build(i, re, P4); X.play0(); mode = 'play'; tipT = 0; pad.show(true); X.bgm(SONG); hud(); save(); var w = W, c = w.c;
      X.msg(re ? 'つづきから！' : c.n + '<small>' + F('深《ふか》さ ') + c.m + 'm</small>', 'ok dg', 1.8); X.later(function () { if (W !== w || mode !== 'play' || tipT > 0) return; tip(w.q.door ? '光《ひか》る 門《もん》まで 泳《およ》ごう' : c.dark && !HY.d.tool.lamp && !re ? 'まっくらだ…。光《ひか》る しんじゅを ' + w.need + 'こ さがそう。かじ屋《や》さんの ランプが あると 明《あか》るいよ' : 'しんじゅを ' + w.need + 'こ 集《あつ》めよう。オレンジを おすと 上《うえ》へ 泳《およ》ぐよ', 8, i === 0 || c.dark ? 'yomu' : undefined); }, 1900);
    }
    async function finish() {
      if (mode !== 'play') return; mode = 'end'; var w = W, c = w.c, s = sea(), first = !s.c[c.id], q = w.q; s.c[c.id] = 1; HY.save(); log.push({ q: { k: 'goal' }, ok: true }); X.tip(''); tipT = 0; pad.show(false); var ps = X.$('.mi-ps'); if (ps) ps.style.display = 'none'; X.bgm('win'); H.joy = 99; cm.aim = { yaw: p.yaw + Math.PI, pitch: 0.2, dist: 5.2 }; X.msg('コース クリア！', 'big', 2.4); await X.wait(2800); if (W !== w) return;
      var last = w.i === L.length - 1, nx = C.next(HY.d), n = log.filter(function (x) { return x.ok; }).length, all = L.filter(function (o) { return s.c[o.id]; }).length;
      var h = '<div class="bw-res"><div><span>' + F('クリアした コース') + '</span><b>' + all + ' / ' + L.length + '</b></div><div><span>' + F('見《み》つけた 石《いし》') + '</span><b>' + (q.ishi || 0) + '</b></div><div><span>たおした モンスター</span><b>' + (Object.keys(q.foe).length + (q.boss ? 1 : 0)) + '</b></div><div><span>' + F('会《あ》った 生《い》き物《もの》') + '</span><b>' + Object.keys(s.m).length + ' / ' + L.length + '</b></div></div>' + (first && !last ? '<p><b>' + F('もっと 深《ふか》い 「' + L[w.i + 1].n + '」が 開《ひら》いた！') + '</b></p>' : '');
      if (await X.result(c.n + ' クリア！', h, { game: 'umi', lv: S.lv, score: n, right: n, total: log.length, log: log, again: nx >= 0 ? 'つぎの コースへ' : 'コースを えらぶ', zw: last ? undefined : '' })) map();
    }
    async function start() { mode = 'menu'; X.sky('#8fe3f5', '#2fb4d8', '#175f93'); X.bgm('town'); await X.menu('うみの なかの ぼうけん', '海《うみ》に もぐって、しんじゅを 集《あつ》めて とびらを あけよう。<br>負《ま》けは ないよ。時間《じかん》も 気《き》にしなくて いいよ。', [], S); var re = X.re; X.re = null; if (re && L[re.c]) go(re.c, re); else map(); }
    X.el.classList.add('mi-sm', 'mi-um'); pad = K.pad(X.el, { on: function () { return mode === 'play' && !asking && !HY.open && !X.$('.mi-ov'); }, act: true, eye: function () { if (cm) cm.behind(); }, turn: function (x, y) { if (cm) cm.turn(x, y); } }); pad.el.querySelector('.ar-j b').textContent = 'うえへ'; pad.el.style.zIndex = 0; pad.show(false);
    function size() { cam.fov = X.w / X.h < 0.8 ? 68 : 56; cam.updateProjectionMatrix(); } size();
    // 5・6さい の指の手本：泳ぎ方 → 上がり方 → 攻撃
    var walked = 0, rose = 0; function hand() {
      if (!X.small || mode !== 'play') return null; if (p.speed > 1) walked++; if (pad.jump) rose++; if (walked < 25) { var r = pad.el.querySelector('.ar-s').getBoundingClientRect(), c = pad.el.getBoundingClientRect(), x = r.left - c.left + r.width / 2, y = r.top - c.top + r.height / 2; return { k: 'walk', path: [[x, y], [x, y - r.height * 0.6]], say: 'ここを 指《ゆび》で うごかすと 泳《およ》ぐよ' }; }
      var b = W.boss; if (b && b.st === 'dizzy' && Math.hypot(b.x - p.x, b.z - p.z) < 6) return { k: 'atk', el: pad.el.querySelector('.ar-a'), say: '青《あお》い ボタンで たたこう' }; if (!struck && W.foe.some(function (e) { return Math.hypot(e.x - p.x, e.z - p.z) < 5; })) return { k: 'atk', el: pad.el.querySelector('.ar-a'), say: '青《あお》い ボタンで たたこう' }; if (rose < 8) return { k: 'up', el: pad.el.querySelector('.ar-j'), say: 'オレンジを おすと 上《うえ》へ 泳《およ》ぐよ' }; return null;
    }
    function say() { if (tipT > 0 && tipS) return tipS; if (!W) return 'コースを えらぼう'; var b = W.boss; return W.q.door ? b && b.st !== 'ko' ? 'クラーヴァを たおそう。目《め》を 回《まわ》したら たたこう' : '光《ひか》る 門《もん》まで 泳《およ》ごう' : 'しんじゅを 集《あつ》めよう。あと ' + Math.max(0, W.need - Object.keys(W.q.pearl).length) + 'こ'; }
    return { start: start, guide: hand, tick: tick, S: S, size: size, low: function (n) { low = n; dim(); }, say: say, btn: function () {}, mode: function () { return mode === 'map' || mode === 'load' ? 'menu' : mode; }, part: function (l) { return l.filter(function (x) { return x.ok; }).length; }, get p() { return p; }, get W() { return W; }, get cm() { return cm; }, pad: pad, get HY() { return HY; }, go: go, map: map,
      end: function () { ended = true; HY.close(); wipe(); sc.fog = null; X.hemi.intensity = 2.7; X.sun.intensity = 2.4; pad.close(); X.el.classList.remove('mi-sm', 'mi-um'); own.forEach(function (o) { o.dispose(); }); } };
  });
})(window);
