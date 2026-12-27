// ドッカン ダッシュ：ならびの きまりに合う とびらを、ロケットそりで突きやぶる。ならびと問いは dash_core.js
(function (root) {
  'use strict';
  var NIN = ['1人《ひとり》目《め》', '2人《ふたり》目《め》'], COL = ['#ff7a1a', '#2f7dff'];
  // 色と形（色だけで見分けなくてよいように、形も大きくちがう物に）
  var PAL = ['#f2484f', '#2f7dff', '#ffc21a', '#52cf86', '#6b36c8', '#ff86c0'], CN = ['赤', '青', '黄色', '緑', '紫', 'ピンク'], SN = ['丸', '四角', '三角', '星', 'ハート', 'ひし形'];
  var SHAPE = ['M50 8A42 42 0 1 1 49.9 8Z', 'M14 14H86V86H14Z', 'M50 8L94 88H6Z', 'M50 4L62.9 36.2L97.6 38.5L70.9 60.8L79.4 94.5L50 76L20.6 94.5L29.1 60.8L2.4 38.5L37.1 36.2Z', 'M50 90C10 60 4 40 8 26C14 8 38 6 50 26C62 6 86 8 92 26C96 40 90 60 50 90Z', 'M50 3L84 50L50 97L16 50Z'];
  root.Mini.add('dash', async function (X) {
    var T3 = X.T3, C = root.DashCore, F = X.F, sc = X.scene, cam = X.cam, who3 = X.opt.who || 'boy_fudan', PAL2 = who3 === 'grass' ? 'water' : 'grass';
    var a = await Promise.all([X.load('dash'), X.load('../race/m/props.glb'), X.load('../race/m/' + who3 + '.glb').catch(function () { return X.load('../race/m/boy_fudan.glb'); }), X.load('../race/m/' + PAL2 + '.glb')]), P = a[0], R = a[1];
    var LV = [['a', '1年《ねん》'], ['b', '2年《ねん》'], ['c', '3年《ねん》'], ['d', '4年《ねん》']], S = { lv: 'abcd'.charAt(X.clamp(X.grade, 1, 4) - 1), p2: '0' }, mode = 'menu', t = 0, own = [], q = null, who = 0, zi = 0, wi = 0;
    function keep(o) { own.push(o); return o; }
    function at(m, x, y, z, r, s) { m.position.set(x, y, z); if (r) m.rotation.y = r; if (s) m.scale.setScalar(s); return m; }

    // ---- コース：1区間＝とびら3まい＋問いの門＋まっすぐの道。z は 進むほど へる ----
    var GAP = 16, ZL = GAP * 8, LANE = 3, ZN = C.ZONES, END = -ZN * ZL, TINT = ['#bfe3ff', '#ffd3df', '#d3f2c4', '#ffe9b0', '#dccfff', '#bff0ea'];
    function wallZ(z, w) { return -z * ZL - (w + 1) * GAP; } function gateZ(z) { return wallZ(z, C.WALLS); }
    X.sky('#4fb4f4', '#cfeeff', '#eaf8ff'); sc.fog = new T3.Fog('#d9f2ff', 55, 120);
    var zones = [], walls = [], floorM = TINT.map(function (c) { var m = keep(X.mat.clone()); m.color.set(c); return m; }), arrowM = keep(new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75 }));
    for (var z = 0; z <= ZN; z++) { var h = new T3.Group(), z0 = -z * ZL, fl = []; for (var i = z ? 0 : -2; i < (z < ZN ? 8 : 2); i++) fl.push([0, 0, z0 - i * GAP - 8]); h.add(X.many(P.floor, fl, floorM[z % 6]), X.many(P.rim, fl)); if (z < ZN) { h.add(X.many(P.arrow, [1, 1.9, 2.8].map(function (k) { return [0, 0.03, gateZ(z) - k * GAP]; }), arrowM)); }
      h.add(X.many(R.cloud, [[-24 - z % 2 * 6, -7, z0 - 20, 0, 1.2], [25, -4 - z % 3, z0 - 50, 0, 1.4], [-30, 6, z0 - 84, 0, 1], [28, 9, z0 - 110, 0, 1.1]])); if (R.balloon) h.add(at(X.mesh(R.balloon), z % 2 ? -17 : 17, 5, z0 - 40, 0, 1), at(X.mesh(R.balloon), z % 2 ? 19 : -19, 8, z0 - 96, 1, 0.8)); if (z < ZN) for (i = 0; i < 4; i++) { var bl = at(X.mesh(i < 3 ? P.wall : P.gate), 0, 0, wallZ(z, i)); bl.down = 0; h.add(bl); walls.push(bl); } sc.add(h); zones.push(h); }
    zones[ZN].add(at(X.mesh(P.goal), 0, 0, END - 6), at(X.mesh(P.stage), 0, 0, END - 22));
    // 金のブロック（ごほうびの道）と、門のとびら
    var coins = [], leaves = []; for (z = 0; z < ZN; z++) { for (i = 0; i < 12; i++) { var cn = at(X.mesh(P.coin), Math.round(Math.sin(i * 0.8 + z) * 1.2) * 1.6, 1.1, gateZ(z) - 10 - i * 3.6, 0, 1.3); cn.z0 = z; cn.visible = false; zones[z].add(cn); coins.push(cn); } var L = at(new T3.Group(), -3.95, 0, gateZ(z)), G2 = at(new T3.Group(), 3.95, 0, gateZ(z)), l1 = X.mesh(P.leaf), l2 = X.mesh(P.leaf); l1.position.x = 3.95; l2.rotation.y = Math.PI; l2.position.x = -3.95; L.add(l1); G2.add(l2); zones[z].add(L, G2); leaves.push([L, G2, 0]); }

    // ---- とびら（いまの かべの3まい）と、こわれた かけら ----
    function draw(x, o, s) { x.save(); x.clearRect(0, 0, s, s); if (o.n == null) { x.scale(s / 100, s / 100); x.translate(9, 9); x.scale(0.82, 0.82); var p = new Path2D(SHAPE[o.s]); x.lineJoin = 'round'; x.lineWidth = 9; x.strokeStyle = '#2b2340'; x.stroke(p); x.fillStyle = PAL[o.c]; x.fill(p); } else { var f = s * 0.62, n = String(o.n); x.textAlign = 'center'; x.textBaseline = 'middle'; do { x.font = '900 ' + f + 'px "Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif'; f *= 0.94; } while (x.measureText(n).width > s * 0.94); x.fillStyle = '#2b2340'; x.fillText(n, s / 2, s * 0.53); } x.restore(); }
    var plane = keep(new T3.PlaneGeometry(2.0, 2.0)), doors = [0, 1, 2].map(function (i) { var g = new T3.Group(), c = document.createElement('canvas'), x, tx, m; c.width = c.height = 192; x = c.getContext('2d'); tx = keep(new T3.CanvasTexture(c)); tx.colorSpace = T3.SRGBColorSpace; tx.anisotropy = 4; m = new T3.Mesh(plane, keep(new T3.MeshBasicMaterial({ map: tx, transparent: true }))); m.position.set(0, 1.42, 0.30); var body = X.mesh(P.door, keep(X.mat.clone())); g.add(body, m); sc.add(g); g.visible = false; return { g: g, x: x, tx: tx, body: body.children[0].material, hit: 0, out: false }; });
    var cur = new T3.Mesh(keep(new T3.PlaneGeometry(2.75, 3.05)), keep(new T3.MeshBasicMaterial({ color: '#ff7a1a' }))); cur.visible = false; sc.add(cur);
    var NC = 28, chM = keep(X.mat.clone()), chunks = new T3.InstancedMesh(P.chunk.g, chM, NC), cd = [], M = new T3.Matrix4(), Q = new T3.Quaternion(), E = new T3.Euler(), V = new T3.Vector3(), W = new T3.Vector3(); chunks.frustumCulled = false; sc.add(chunks); (function () { var c = new T3.Color(); for (var i = 0; i < NC; i++) { cd.push({ y: -99 }); chunks.setColorAt(i, c); } })();
    function smash(x, z) { var c = new T3.Color(); for (var i = 0; i < NC; i++) { var u = i % 4, v = Math.floor(i / 4) % 5; cd[i] = { x: x - 0.95 + u * 0.63, y: 0.4 + v * 0.55, z: z, vx: (u - 1.5) * 3 + (Math.random() - 0.5) * 4, vy: 3 + v * 1.4 + Math.random() * 3, vz: -9 - Math.random() * 9, r: Math.random() * 6, w: (Math.random() - 0.5) * 14 }; chunks.setColorAt(i, c.set(['#ffffff', '#fff1c9', '#ffd84a', '#ffb3c8'][i % 4])); } chunks.instanceColor.needsUpdate = true; }
    function fly(dt) { for (var i = 0; i < NC; i++) { var d = cd[i]; if (d.y > -40) { d.vy -= 20 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.r += d.w * dt; if (d.y < 0.3 && d.vy < 0 && Math.abs(d.x) < 5) { d.y = 0.3; d.vy *= -0.4; d.vx *= 0.7; d.vz *= 0.7; d.w *= 0.6; d.n = (d.n || 0) + 1; if (d.n > 4) d.y = -99; } } M.compose(V.set(d.x || 0, d.y, d.z || 0), Q.setFromEuler(E.set(d.r || 0, (d.r || 0) * 0.7, 0)), W.setScalar(1)).multiply(P.chunk.m); chunks.setMatrixAt(i, M); } chunks.instanceMatrix.needsUpdate = true; }

    // ---- そりと 乗る子 ----
    var sled = new T3.Group(), body = new T3.Group(), fires = [-0.46, 0.46].map(function (x) { return at(X.mesh(P.fire, keep(new T3.MeshBasicMaterial({ vertexColors: true }))), x, 0.52, 1.7); }), sh = at(X.shadow(2.6, 3.8), 0, 0.1, 0), px = 0, pz = 0, tx = 0, roll = 0, boost = 0, joy = 0, bump = 0; keep(sh.geometry); body.add(X.mesh(P.sled), fires[0], fires[1]); sled.add(body, sh); sled.scale.setScalar(1.12); sc.add(sled);
    var riders = [a[2], a[3]].map(function (g, i) { var h = new T3.Group(), n = {}; ['sit', 'win'].forEach(function (k) { if (g[k]) { n[k] = X.mesh(g[k]); h.add(n[k]); } }); h.rotation.y = Math.PI; h.position.set(0, 0.46, 0.05); h.scale.setScalar(1.75); body.add(h); return { h: h, n: n }; });
    var job = null; function go(x, zt, sec, kind) { return new Promise(function (ok) { job = { x0: px, z0: pz, x: x, z: zt, s: X.still ? Math.min(sec, 0.5) : sec, u: 0, k: kind || 'io', ok: ok }; }); }

    // ---- 1コマ ----
    var camZ = null, look = 0; function camera(dt) {
      var tn = Math.tan(25 * Math.PI / 180), low = X.h < 480, tall = cam.aspect < 0.9, need = 5.5 / (tn * cam.aspect), d = Math.max(low ? 7.2 : 9.6, Math.min(need, 21) - 3.6), k = X.still ? 1 : 1 - Math.exp(-dt * 6); if (mode === 'menu') { cam.position.set(X.still ? 5 : 5 + Math.sin(t * 0.3) * 1.5, 3.6, pz + 8.5); cam.lookAt(0, 1.6, pz - 3); cam.fov = tall ? 62 : 46; cam.updateProjectionMatrix(); camZ = null; return; }
      if (mode === 'goal') { cam.fov = tall ? 60 : 46; cam.updateProjectionMatrix(); cam.position.set(X.still ? 0 : Math.sin(t * 0.5) * 3, 4.2, END - 33); cam.lookAt(0, 2, END - 20); return; }
      var w = pz + d; camZ = camZ == null ? w : camZ + (w - camZ) * (boost > 0 && !X.still ? 1 - Math.exp(-dt * 4) : k); look += (px * 0.25 - look) * k; cam.fov = 50 + (X.still ? 0 : Math.min(14, boost * 14)); cam.updateProjectionMatrix(); cam.position.set(look, low ? 5.6 : tall ? 8.2 : 6.4, camZ); cam.lookAt(look, low ? 2.5 : tall ? 1.6 : 2.2, camZ - d - 8);
    }
    function tick(dt) {
      t += dt; joy = Math.max(0, joy - dt); bump = Math.max(0, bump - dt); boost = Math.max(0, boost - dt * 0.55); var ox = px, oz = pz;
      if (job) { var j = job; j.u = Math.min(1, j.u + dt / j.s); var u = j.u, e = j.k === 'in' ? u * u : j.k === 'out' ? 1 - (1 - u) * (1 - u) : u * u * (3 - 2 * u), ex = Math.min(1, u * 1.7); ex = ex * ex * (3 - 2 * ex); px = j.x0 + (j.x - j.x0) * ex; pz = j.z0 + (j.z - j.z0) * e; if (u >= 1) { job = null; j.ok(); } }
      var sp = dt ? (oz - pz) / dt : 0, vx = dt ? (px - ox) / dt : 0; roll += (X.clamp(-vx * 0.05, -0.4, 0.4) - roll) * Math.min(1, dt * 10); sled.position.set(px, 0.08, pz); body.rotation.z = roll; body.rotation.y = X.clamp(-vx * 0.04, -0.35, 0.35) + (bump > 0 && !X.still ? Math.sin(bump * 20) * 0.35 * bump : 0); body.position.y = (X.still ? 0 : Math.abs(Math.sin(t * (sp > 1 ? 15 : 4))) * (sp > 1 ? 0.05 : 0.04)) + (joy && mode === 'goal' && !X.still ? Math.abs(Math.sin(t * 7)) * 0.6 : 0);
      var hot = Math.max(0.35, Math.min(1.9, sp / 22 + boost)); fires.forEach(function (f, i) { f.scale.set(0.8 + hot * 0.3, 0.8 + hot * 0.3, hot * (X.still ? 1 : 0.85 + Math.sin(t * 40 + i * 2) * 0.15)); f.visible = mode !== 'goal'; }); if (sp > 14 && !X.still) X.dot(px + (Math.random() - 0.5) * 1.4, 0.3, pz + 1.8, (Math.random() - 0.5) * 3, 1.5, 4, 0.2, boost > 0.2 ? '#ffd84a' : '#ffffff', 0.4, 4);
      riders.forEach(function (r, i) { r.h.visible = i === who; if (r.n.win) { r.n.win.visible = joy > 0; r.n.sit.visible = !(joy > 0); } });
      doors.forEach(function (d, i) { d.hit = Math.max(0, d.hit - dt); var s = d.hit > 0 && !X.still ? Math.sin(d.hit * 30) * d.hit * 0.4 : 0; d.g.rotation.x = -s * 0.3; d.g.scale.set(1 + s * 0.1, 1 - s * 0.1, 1); }); leaves.forEach(function (l) { l[2] += ((l.open ? 1 : 0) - l[2]) * (X.still ? 1 : Math.min(1, dt * 9)); l[0].rotation.y = l[2] * 1.9; l[1].rotation.y = -l[2] * 1.9; });
      walls.forEach(function (b) { if (!b.on || b.down > 1) return; b.down = X.still ? 2 : b.down + dt * 2.2; b.position.y = -9 * b.down * b.down; b.visible = b.down < 1; if (b === walls[zi * 4 + wi]) doors.forEach(function (d) { d.g.position.y = b.position.y; }); });   // 通りぬけた かべは 下へ しずむ（次のとびらが かくれないように）
      coins.forEach(function (c, i) { if (!c.visible) return; c.rotation.y = X.still ? 0 : t * 3 + i; if (Math.abs(c.position.z - pz) < 2) { c.visible = false; X.burst(c.position.x, 1.4, c.position.z, 5, 3, ['#ffd84a', '#fff3b0']); X.tone(700 + i % 12 * 70, 0.12, 0.09, 'triangle'); } });
      zones.forEach(function (h, i) { h.visible = mode === 'goal' ? i >= ZN - 1 : i >= zi - 1 && i <= zi + 1; }); cur.visible = mode === 'pick' && keyOn; if (cur.visible) cur.position.set((sel - 1) * LANE, 1.42, wallZ(zi, wi) + 0.24); fly(dt); camera(dt);
    }

    // ---- ならびの札（画面の上） ----
    function wide(n) { return String(n).split('').reduce(function (a, c) { return a + (c === '.' ? 0.5 : 1); }, 0); }
    function pic(o, cls, k) { return '<span class="ds-i ' + (cls || '') + (o.n != null ? ' n' : '') + '"' + (o.n == null ? ' role="img" aria-label="' + (CN[o.c] ? CN[o.c] + 'の' : '') + SN[o.s] + '"' : '') + '>' + (o.n != null ? '<b style="--k:' + (k || 0.5) + '">' + o.n + '</b>' : '<svg viewBox="-6 -6 112 112"><path d="' + SHAPE[o.s] + '" fill="' + (PAL[o.c] || '#ffffff') + '" stroke="#2b2340" stroke-width="7" stroke-linejoin="round"/></svg>') + '</span>'; }
    function strip(l, o) {   // o.hide まだ入れていない場所、o.grp かたまりの線、o.dif 間の数、o.pad 右をあけて そろえる数。字の大きさは いちばん長い数に そろえる
      var now = o.hide && o.hide.length ? o.hide[0] : -1, h = '', end = now < 0 ? l.length : Math.max(now + 1, o.upto || 0), n = Math.max(end, o.pad || 0), k = Math.min(0.5, 1.3 / Math.max.apply(null, l.map(function (x) { return x.n == null ? 1 : wide(x.n); })));
      for (var i = 0; i < end; i++) { var un = o.hide && o.hide.indexOf(i) >= 0, c = un ? '<span class="ds-i q' + (i === now ? ' on' : '') + '">？</span>' : pic(l[i], o.fresh === i ? 'new' : '', k); if (o.dif && i) { var e = 0.5 + wide(o.dif[i - 1]) * 0.17; n += e; c = '<span class="ds-p"><em style="--e:' + e + '">' + (!un && o.hide.indexOf(i - 1) < 0 ? o.dif[i - 1] : '') + '</em>' + c + '</span>'; } h += c; if (o.grp && (i + 1) % o.grp === 0 && i < end - 1) h += '<i class="ds-g"></i>'; }
      for (i = end; i < (o.pad || 0); i++) h += '<span class="ds-i"></span>'; return '<div class="ds-l' + (o.dif ? ' d' : '') + '" style="--n:' + n.toFixed(2) + '">' + h + '</div>';
    }
    // まちがえたあと：色と形が べつべつの きまりは、色だけの段と 形だけの段に分ける
    function rows(o) { if (q.kind !== 'two' || !(help > 0)) return strip(q.items, o); return strip(q.items.map(function (x) { return { c: x.c, s: 0 }; }), o) + strip(q.items.map(function (x) { return { c: -1, s: x.s }; }), o); }
    function rule() { return q.unit && q.kind !== 'two' ? 'きまりは <span class="ds-r">' + q.items.slice(0, q.grp).map(function (x) { return pic(x); }).join('') + '</span> の くり返《かえ》し' : 'きまりは「' + q.rule + '」'; }
    var left = [], help = 0, fresh = -1; function board(say) {
      var g = X.$('.ds-b'); if (!g) { g = document.createElement('div'); g.className = 'ds-b'; g.setAttribute('role', 'status'); X.hud.appendChild(g); } if (!q || say === false) { g.style.display = 'none'; return; } g.style.display = '';
      var last = q.kind === 'hole' ? q.items.length : 0; g.innerHTML = '<p>' + F(say || q.say) + '</p>' + (q.model ? '<div class="ds-m">' + strip(q.model, { grp: help > 0 ? q.grp : 0 }) + '</div>' : '') + rows({ pad: q.model ? q.model.length : 0, hide: left, upto: last, grp: help > 0 && !q.num ? q.grp : 0, dif: help > 0 && q.dif, fresh: fresh });
    }
    function hud() {
      var h = X.$('.pt-s'), two = S.p2 !== '0'; if (!h) { h = document.createElement('div'); h.className = 'pt-s ds-s'; X.hud.appendChild(h); } h.innerHTML = (two ? [0, 1] : [0]).map(function (i) { return '<div class="' + (two && i === who ? 'on' : '') + '" style="--c:' + COL[i] + '">' + (two ? '<span>' + F(NIN[i]) + '</span>' : '') + '<b>' + stars(i) + '</b><small>' + F('星《ほし》') + '</small></div>'; }).join('') + '<p>' + (zi + 1) + '/' + ZN + '</p>';
    }

    // ---- 操作：とびらをタッチ（キーは 左右で えらんで 決定） ----
    var cv = X.$('canvas'), sel = 1, keyOn = false, picked = null, ray = new T3.Raycaster(), pt = new T3.Vector2();
    function down(e) { if (mode !== 'pick' || X.$('.mi-ov')) return; if (root.Sound) root.Sound.unlock(); var r = cv.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(pt, cam); var o = ray.ray.origin, d = ray.ray.direction, k = (wallZ(zi, wi) + 0.2 - o.z) / d.z, x = o.x + d.x * k, y = o.y + d.y * k; if (k < 0 || Math.abs(x) > 4.9 || y > 4.2 || y < -0.3) return; keyOn = false; choose(X.clamp(Math.round(x / LANE) + 1, 0, 2)); }
    cv.addEventListener('pointerdown', down);
    function btn(k, on) { if (!on || mode !== 'pick') return; if (!keyOn && k !== 'B') { keyOn = true; sel = doors[1].out ? doors[0].out ? 2 : 0 : 1; return; } if (k === 'l' || k === 'r') { var d = k === 'l' ? -1 : 1, n = sel + d; while (doors[n] && doors[n].out) n += d; if (doors[n]) sel = n; } if (k === 'A') choose(sel); }
    function choose(i) { if (mode !== 'pick' || doors[i].out) return; mode = 'run'; var f = picked; picked = null; f(i); }
    function ask() { mode = 'pick'; return new Promise(function (ok) { picked = ok; }); }

    // ---- 遊びの流れ ----
    var log = []; function stars(i) { return log.filter(function (x) { return x.ok && !!x.q.two === (i === 1); }).length; }
    function setDoors(w) { doors.forEach(function (d, i) { draw(d.x, q.doors[w][i], 192); d.tx.needsUpdate = true; d.out = false; d.hit = 0; d.body.color.set('#ffffff'); d.g.visible = true; d.g.position.set((i - 1) * LANE, 0, wallZ(zi, w)); }); }
    function note(ok) { log.push({ q: { two: who === 1, z: zi, w: wi, kind: q.kind }, ok: ok }); }
    async function wall(w) {
      wi = w; var zw = wallZ(zi, w), first = true, my = q; setDoors(w); help = 0; board(); await go(0, zw + 8.5, w ? 0.9 : 1.3, w ? 'out' : 'io');
      for (;;) {
        var i = await ask(); X.tip(''); X.noise(0.5, 0.12, 500); await go((i - 1) * LANE, zw + 1.6, 0.42, 'in');
        if (i === q.ans[w]) { doors[i].g.visible = false; walls[zi * 4 + w].on = true; smash((i - 1) * LANE, zw); X.noise(0.35, 0.3, 260); X.tone(120, 0.3, 0.25, 'square', 50); X.snd(first ? 'friend' : 'get'); joy = 0.9; note(first); fresh = left.shift(); help = 0; board(); hud(); X.msg(first ? 'ドッカーン！' : 'いいぞ！', 'ok dg', 0.9); await go((i - 1) * LANE, zw - 3.2, 0.28, 'out'); return; }
        first = false; help++; doors[i].hit = 0.7; if (sel === i) sel = [1, 0, 2].filter(function (x) { return x !== i && !doors[x].out; })[0]; doors[i].out = true; doors[i].body.color.set('#8d8aa5'); bump = 0.8; X.snd('put'); X.tone(200, 0.25, 0.15, 'sine', 420); X.tip(F('ぼよーん！　') + F(help > 1 ? rule() : q.hint)); board(); await go(0, zw + 8.5, 0.6, 'out');
      }
    }
    // 区間の終わり：どんなきまりだったかを えらぶ。合うと 金の道を ロケットで進む
    async function gate() {
      wi = 3; var zw = gateZ(zi), first = true, bad = []; help = 0; fresh = -1; await go(0, zw + 7.5, 0.9, 'out');
      for (;;) {
        var i = await new Promise(function (ok) {
          board(false); var see = (q.model ? '<div class="ds-m">' + strip(q.model, { grp: bad.length ? q.grp : 0 }) + '</div>' : '') + rows({ pad: q.model ? q.model.length : 0, hide: [], grp: bad.length && !q.num ? q.grp : 0, dif: bad.length && q.dif });
          var v = X.ov('<div class="mi-pn ds-q">' + see + '<h2>' + q.ask + '</h2><div class="ds-o">' + q.opts.map(function (o, i) { return '<button data-i="' + i + '"' + (bad.indexOf(i) >= 0 ? ' disabled' : '') + '>' + (typeof o === 'string' ? o : strip(o, {})) + '</button>'; }).join('') + '</div>' + (bad.length ? '<p class="mi-say ng">' + (bad.length > 1 ? 'きまりは「' + q.rule + '」' : q.hint) + '</p>' : '') + '</div>', 'low'), done = false;
          v.addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (!b || b.disabled || done || e.isTrusted && Date.now() - v.made < 300) return; done = true; X.off(); ok(+b.dataset.i); });
        });
        if (i === q.good) break; first = false; help = 1; bad.push(i); X.snd('put'); await X.wait(60);
      }
      note(first); hud(); q = null; board(); leaves[zi].open = true; X.snd('friend'); joy = 1.2; X.burst(0, 3, zw, 30, 5); X.msg(first ? 'ロケット ダッシュ！' : 'せいかい！', 'ok dg', 1.2); if (first) { coins.forEach(function (c) { if (c.z0 === zi) c.visible = true; }); boost = 1.6; X.noise(1.6, 0.16, 900); }
      var nz = -(zi + 1) * ZL, lf = leaves[zi], gt = walls[zi * 4 + 3]; doors.forEach(function (d) { d.g.visible = false; }); await X.wait(250); X.later(function () { gt.on = true; lf.forEach(function (o, i) { if (i < 2) o.visible = false; }); }, first ? 500 : 650); await go(0, nz + 6, first ? 2.1 : 2.6, 'io');
    }
    function reset() { coins.forEach(function (c) { c.visible = false; }); leaves.forEach(function (l) { l.open = false; l[2] = 0; l[0].visible = l[1].visible = true; }); walls.forEach(function (b) { b.on = false; b.down = 0; b.position.y = 0; b.visible = true; }); }
    // コイン：とびら3つとも1回目で1、門が1回目で1（1問ずつ数えると、当てずっぽうでも上限の8割に とどくため）
    function good(l) { var n = 0; for (var z = 0; z < ZN; z++) { var a = l.filter(function (x) { return x.q.z === z; }); if (a.length < 4) continue; if (a.slice(0, 3).every(function (x) { return x.ok; })) n++; if (a[3].ok) n++; } return n; }
    async function game() {
      log = X.log = []; var two = S.p2 !== '0', old = [{}, {}], st = two && Math.random() < 0.5 ? 1 : 0; reset(); X.bgm(root.Bgm && root.Bgm.LOOP && root.Bgm.LOOP.mini2 ? 'mini2' : 'field'); px = 0; pz = 6; camZ = null; boost = 0;
      for (zi = 0; zi < ZN; zi++) {
        who = two ? (st + zi) % 2 : 0; q = C.make(who ? S.p2 : S.lv, zi, null, old[who]); left = q.hide.slice(); fresh = -1; hud(); mode = 'run'; if (two) X.msg(NIN[who] + 'の番《ばん》', 'ok dg', 1.1); if (!zi) X.tip('きまりに 合《あ》う とびらを タッチ！');
        for (var w = 0; w < C.WALLS; w++) await wall(w); await gate();
      }
      zi = ZN; await finish(two);
    }
    async function finish(two) {
      var n = [stars(0), stars(1)], win = n[0] === n[1] ? -1 : n[0] > n[1] ? 0 : 1, medal = n[0] > 20 ? '金《きん》メダル' : n[0] > 13 ? '銀《ぎん》メダル' : '銅《どう》メダル'; who = win === 1 ? 1 : 0; X.$('.mi-ps').style.display = 'none'; X.hud.querySelectorAll('.pt-s,.ds-b').forEach(function (e) { e.style.display = 'none'; }); X.tip(''); boost = 1; await go(0, END - 21.5, 1.6, 'out'); mode = 'goal'; px = 0; X.bgm('win'); joy = 9; X.burst(0, 5, END - 21, 70, 6); X.msg('ゴール！', 'big', 2); await X.wait(2400);
      var mine = log.filter(function (x) { return !x.q.two; }), h = '<div class="bw-res">' + (two ? [0, 1] : [0]).map(function (i) { return '<div style="border-color:' + COL[i] + '"><span>' + (two ? NIN[i] : medal) + '</span><b>' + F('星《ほし》 ') + n[i] + '</b></div>'; }).join('') + '</div><p>' + X.score(log, two) + '</p>';
      if (await X.result(two ? (win < 0 ? '引《ひ》き分《わ》け！' : NIN[win] + 'の勝《か》ち！') : 'ゴール！', h, { game: 'dash', lv: S.lv, score: n[0], right: good(mine), total: mine.length / 2, log: log })) start();
    }
    async function start() {
      mode = 'menu'; reset(); q = null; who = 0; zi = 0; wi = 0; px = 0; pz = 0; job = null; joy = 0; boost = 0; doors.forEach(function (d) { d.g.visible = false; }); X.bgm('town');
      q = C.make('a', 0); setDoors(0); q = null;
      await X.menu('ドッカン ダッシュ', 'ならびの きまりを 見《み》つけて、つづきの とびらに ロケットそりで 体当《たいあ》たり！<br>1回目《かいめ》で 合《あ》うと 星《ほし》が もらえる。', [['1人《ひとり》目《め》', 'lv', LV], ['2人《ふたり》目《め》', 'p2', [['0', 'なし']].concat(LV)]], S); game();
    }
    return { start: start, tick: tick, S: S, part: function (l) { return good(l.filter(function (x) { return !x.q.two; })); }, btn: btn, choose: choose, mode: function () { return mode; }, get now() { return q; }, get wi() { return wi; }, get zi() { return zi; }, end: function () { cv.removeEventListener('pointerdown', down); own.forEach(function (o) { o.dispose(); }); } };
  });
})(window);
