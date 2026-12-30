// すいすい グライダー：3Dの空を飛んで、きまりの順に輪をくぐり、地図や方角を読んで手紙を届ける。時間・負け・減る物は無い。問題は sora_core.js、歩く人とスティックは ../js/aruku3d.js
(function (root) {
  'use strict';
  var FONT = '"Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif', PLAN = ['wa', 'tegami', 'wa', 'tegami', 'fusen'];
  root.Mini.add('sora', async function (X) {
    var T3 = X.T3, C = root.SoraCore, K = root.Aruku3D, F = X.F, sc = X.scene, cam = X.cam, who = X.opt.who || 'boy_fudan', clamp = X.clamp;
    function man(n) { return X.load('../aruku/w_' + n + '.glb'); }
    var a = await Promise.all([X.load('sora'), X.load('../race/m/props.glb'), man(who).catch(function () { return man(/^girl/.test(who) ? 'girl_fudan_layer' : 'boy_fudan'); }), X.load('picnic'), X.load('nenryo')]), P = a[0], R = a[1], E = a[3], N = a[4];
    var S = X.team({}), mode = 'menu', tk = K.tasuke(), t = 0, own = [], log = [], W = null, an = []; S.n = '1';
    function keep(o) { own.push(o); return o; }
    var MT = {}; function tm(c) { if (!MT[c]) { MT[c] = keep(X.mat.clone()); MT[c].color.set(c); } return MT[c]; }
    function paint(g, c) { g.traverse(function (m) { if (m.isMesh) m.material = tm(c); }); }
    function at(m, x, y, z, r, s) { m.position.set(x, y, z); if (r) m.rotation.y = r; if (s) m.scale.setScalar(s); return m; }
    function anim(sec, f, end) { an.push({ t: 0, d: sec, f: f, e: end }); }
    function anims(dt) { for (var i = 0; i < an.length; i++) { var q = an[i]; q.t += dt; var u = Math.min(1, q.t / q.d); q.f(u); if (u >= 1) { an.splice(i--, 1); if (q.e) q.e(); } } }

    // ---------------- 空と島（3×3。北が奥） ----------------
    var GAP = 34, SEA = 0, HIGH = 27, RIM = 60, TOP = 2.4;
    function isl(i) { return [(i % 3 - 1) * GAP, (Math.floor(i / 3) - 1) * GAP]; }
    var water = new T3.Mesh(keep(new T3.PlaneGeometry(900, 900)), keep(new T3.MeshBasicMaterial({ color: '#38b4ea' }))); water.rotation.x = -Math.PI / 2; water.position.y = SEA; sc.add(water);
    // 面：L 島の色 [はま, 草2色, 土]、木の かわりに 世界の物、しかけ＝さくら：上へ ふく風、こおり：海の上を すべる、ほしぞら：輪が ゆっくり 上下する
    var MI = 0, Wd = null, LC = ['#f3dfa6', '#93dd79', '#a6e88b', '#b98b5e'], WIND = [[17, -17], [-17, 17], [17, 17], [-17, -17]];
    var yu = X.yuka(16, { deep: 2.1 }); sc.add(yu);   // はじめに飛ぶ先の 海に 書いた「すること」
    async function men(m, i) { Wd = await root.Men.set(X, m, { big: [[-86, -1, -60, 0.6, 5.5], [90, -1, -46, -0.6, 5], [70, -1, 84, 2.6, 5], [-74, -1, 80, 2.2, 5.5]], air: [[-100, 40, -110, 0, 7], [110, 52, -90, 0, 7], [-60, 58, 130, 0, 6], [120, 36, 90, 0, 6]] }, [], 40); MI = i; LC = Wd ? [i === 2 ? '#d3ecff' : i === 3 ? '#8f8fd0' : '#ffe9c9', Wd.top, Wd.top2, Wd.side] : ['#f3dfa6', '#93dd79', '#a6e88b', '#b98b5e']; water.material.color.set(Wd ? i === 2 ? '#a9daf5' : Wd.sea : '#38b4ea'); world(null); }
    function world(re) {
      if (W) { sc.remove(W.g); W.g.traverse(function (m) { if (m.isInstancedMesh) m.dispose(); if (m.userData.g) m.geometry.dispose(); if (m.isSprite) { m.material.map.dispose(); m.material.dispose(); } }); }
      var w = W = { g: new T3.Group(), land: re ? re.land : C.lands(), used: re ? re.used : [], i: re ? re.i : 0, q: re ? re.q : null, got: re ? re.got : 0, miss: re ? re.miss : 0, hit: [], hoops: [], rings: [], bl: [], blade: null, idle: 0, by: re ? re.by : null, here: re ? re.here : 4, kug: re ? re.kug != null ? re.kug : PLAN.slice(0, re.i).filter(function (x) { return x === 'wa'; }).length * 4 + (PLAN[re.i] === 'wa' ? re.got : 0) : 0, kan: null, kw: 0, kaze: [] };
      var cells = {}, half = 7; for (var i = 0; i < 9; i++) (function (i) {   // 島は 小さいブロックの つみ重ね。1つの網目にする
        var c = isl(i); for (var x = -half; x <= half; x++) for (var z = -half; z <= half; z++) { var an2 = Math.atan2(z, x), d = Math.hypot(x, z) / (6.3 + 0.7 * Math.sin(an2 * 3 + i) + 0.4 * Math.sin(an2 * 5 + i * 2)); if (d > 1) continue; cells[(c[0] + x) + ',' + (c[1] + z)] = d > 0.8 ? 1 : 2; }
      })(i);
      var H = function (x, y, z) { var h = cells[x + ',' + z]; return h && y >= 0 && y < (h === 1 ? 1 : 3) ? h : 0; }, at_ = function (x, y, z) { var h = H(x, y, z); return h ? h === 1 ? LC[0] : y === 2 ? (x + z) & 1 ? LC[1] : LC[2] : LC[3] : null; };
      for (i = 0; i < 9; i++) { var c = isl(i), m = new T3.Mesh(K.land(T3, { x0: c[0] - 8, x1: c[0] + 9, y0: 0, y1: 3, z0: c[1] - 8, z1: c[1] + 9, at: at_, solid: function (x, y, z) { return H(x, y, z) > 0; } }), X.mat); m.userData.g = 1; m.position.y = -0.55; w.g.add(m); }
      var fl = [], tr = [];
      for (i = 0; i < 9; i++) {
        var q = isl(i), k = w.land[i]; for (var j = 0; j < 4; j++) { var u = i * 1.3 + j * 1.7; fl.push([q[0] + Math.cos(u) * (3.4 + j % 2), TOP, q[1] + Math.sin(u) * (3.4 + j % 2), u, 0.8]); }
        if (i === 4) { w.g.add(at(X.mesh(P.office), q[0] - 1.6, TOP, q[1] - 2)); w.hit.push([q[0] - 1.6, q[1] - 2, 2.4, 6]); }
        else if (k) { var b = X.mesh(P[k]); w.g.add(at(b, q[0] - 1.6, TOP, q[1] - 1.4)); w.hit.push([q[0] - 1.6, q[1] - 1.4, 1.8, { mill: 8, light: 10, castle: 9, tent: 6, bigtree: 8.5 }[k]]); if (k === 'mill') { w.blade = X.mesh(P.blade); w.g.add(at(w.blade, q[0] - 1.6, TOP + 4.3, q[1] - 1.4 + 1.42)); } }
        else tr.push([q[0] - 2, TOP, q[1] - 1.5, i, 0.85], [q[0] - 3.2, TOP, q[1] + 1.6, i * 2, 0.65]);
        if (i !== 4) { w.g.add(at(X.mesh(P.post), q[0] + 2.4, TOP, q[1] + 1.8)); var o = X.mesh(P.ring, tm('#ff8fb8')); o.scale.setScalar(1.05); w.g.add(at(o, q[0] + 2.4, 8, q[1] + 1.8)); w.hoops.push({ i: i, m: o, x: q[0] + 2.4, y: 8, z: q[1] + 1.8 }); }
      }
      if (Wd) { var lo = fl.filter(function (_, i) { return i % 4 === 0; }); w.g.add(root.Men.deco(X, Wd.P, Wd, { mid: tr.map(function (v) { return [v[0], v[1], v[2], v[3], v[4] * 1.1]; }), low: lo })); if (MI === 1) w.g.add(X.many(E.flower, fl)); }
      else { w.g.add(X.many(E.flower, fl)); if (R.pine) w.g.add(X.many(R.pine, tr)); }
      w.clouds = []; for (i = 0; i < 12; i++) { var cl = X.mesh(R.cloud), an3 = i / 12 * Math.PI * 2; at(cl, Math.cos(an3) * (48 + i % 3 * 26), 15 + i % 4 * 6, Math.sin(an3) * (48 + i % 3 * 26), an3, 0.9 + i % 3 * 0.35); if (MI !== 3) w.g.add(cl); w.clouds.push(cl); }
      sc.add(w.g); hoops(false);
    }
    function hoops(v) { W.hoops.forEach(function (h) { h.m.visible = v && W.used.indexOf(h.i) < 0; h.on = h.m.visible; h.in = false; }); }

    // ---------------- 数の札 ----------------
    function tag(s, h, dots) {
      var cv = document.createElement('canvas'), g = cv.getContext('2d'), f = '900 110px ' + FONT; g.font = f; var w = Math.max(180, Math.ceil(g.measureText(s).width) + 56), th = dots ? 200 : 150; cv.width = w; cv.height = th; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fffaf0'; g.strokeStyle = '#2b2340'; g.lineWidth = 11; g.beginPath(); if (g.roundRect) g.roundRect(8, 8, w - 16, th - 16, 38); else g.rect(8, 8, w - 16, th - 16); g.fill(); g.stroke(); g.font = f; g.fillStyle = '#2b2340'; g.fillText(s, w / 2, dots ? 78 : 82); if (dots) for (var i = 0; i < dots; i++) { g.beginPath(); g.fillStyle = '#ff7a1a'; g.arc(w / 2 + (i - (dots - 1) / 2) * 28, 158, 11, 0, 7); g.fill(); }
      var tx = new T3.CanvasTexture(cv); tx.colorSpace = T3.SRGBColorSpace; var q = new T3.Sprite(new T3.SpriteMaterial({ map: tx, transparent: true, alphaTest: 0.1, fog: false })); q.scale.set(h * w / th, h, 1); return q;
    }
    function gone(s) { if (s.parent) s.parent.remove(s); s.material.map.dispose(); s.material.dispose(); }
    function fmt(v) { return String(Math.round(v * 1000) / 1000); }

    // ---------------- グライダーと 乗る人 ----------------
    var H = K.hito(T3, a[2], X.mat), B = new T3.Group(), roll = new T3.Group(), wing = X.mesh(P.wing), p = { x: 0, y: 8, z: 6, yaw: 0, v: 0, w: 0, vy: 0, fly: false }, doll = { x: 0, y: -1.95, z: 0.35, yaw: 0, speed: 0, on: false, airT: 1, vy: 1, lift: 0, land: 0 }, pad = null, sh = null, cy = 0, cx = new T3.Vector3(), look = new T3.Vector3();
    wing.rotation.y = Math.PI; wing.scale.setScalar(0.95); roll.add(wing, H.root); B.add(roll); sc.add(B); sh = X.shadow(4, 4); keep(sh.geometry); sc.add(sh);
    function put(x, y, z, yaw) { p.x = x; p.y = y; p.z = z; p.yaw = cy = yaw; p.v = p.w = p.vy = 0; p.fly = false; cx.set(x + Math.sin(yaw) * 10, y + 3.2, z + Math.cos(yaw) * 10); look.set(x, y, z); }
    function move(dt) {
      var ix = pad.x, iy = pad.y, on = mode === 'play' || mode === 'bonus'; if (!on) ix = iy = 0; if (mode === 'mihon') { var au = mihonT(dt); ix = au[0]; iy = au[1]; p.fly = true; p.te = 0; } else if (Math.abs(ix) + Math.abs(iy) > 0.2 || pad.jump) { p.fly = true; p.te = 0; } else p.te = (p.te || 0) + dt;
      // 大きく曲がる間は 少しゆっくり＝小回りがきく
      var fast = on && pad.jump, V = tk.r(8.6, 7.2) * (fast ? 1.75 : 1) * (1 - 0.38 * Math.abs(ix)); if (HO && on) V *= HO.hayai > 0 ? (fast ? 1.35 : 2) : W.kan && W.kan.t < W.kan.yuk ? 0.3 : !HO.ari ? 0.6 : 1; if (!p.fly || p.te > 4) V = 0; if (p.te > 5) p.v = 0;   // 5秒さわらなければ、その場に うかんで待つ（何もしていないのに 進んで終わらない。お子さんの声 12-30）
      p.v += (V - p.v) * (1 - Math.exp(-dt * 2.2)); var k = 1 - Math.exp(-dt * 6); p.w += (-ix * 1.55 - p.w) * k; p.vy += (-iy * 7.5 - (HO && on && !HO.ari && p.y > 6 ? 1.6 : HO && on && HO.ari && W.kumo && p.y < 10 ? -3 : 0) - p.vy) * k;   // 燃料が 空の時は、落ちずに ゆっくり 下りるだけ。入ったら、雲が 輪の高さまで 持ち上げる
     
      var d = Math.hypot(p.x, p.z); if (d > RIM) { var back = K.wrap(Math.atan2(p.x, p.z) - p.yaw); p.w += clamp(back, -1, 1) * Math.min(3, (d - RIM) * 0.5) * dt * 8; }   // 遠くへ行くと 風が ゆっくり もどしてくれる
      if (on && W.muki != null) { var mk = K.wrap(W.muki - p.yaw); if (Math.abs(mk) < 0.12) W.muki = null; else p.yaw += clamp(mk * 2, -1.1, 1.1) * dt; }
      p.yaw = K.wrap(p.yaw + p.w * dt); p.x -= Math.sin(p.yaw) * p.v * dt; p.z -= Math.cos(p.yaw) * p.v * dt; p.wind = 0; if (MI === 1 && V && !X.still) WIND.forEach(function (q) { if (Math.hypot(p.x - q[0], p.z - q[1]) < 5) p.wind = 6; }); if (p.wind && !p.was2) X.tone(420, 0.7, 0.08, 'sine', 900); p.was2 = p.wind; if (MI === 2 && V && p.y < 4 && p.v > 4 && Math.hypot(p.x - Math.round(p.x / GAP) * GAP, p.z - Math.round(p.z / GAP) * GAP) > 9) p.v += (13.5 - p.v) * Math.min(1, dt * 2.6);      // こおりの海の すぐ上は すべって はやい
      p.y = clamp(p.y + (p.vy + p.wind) * dt, 2.7, HIGH); if (d > RIM + 14) { p.x *= (RIM + 14) / d; p.z *= (RIM + 14) / d; }
      // 島や たてものには ぶつからず、すべるように よける
      var gx = Math.round(p.x / GAP), gz = Math.round(p.z / GAP); if (Math.abs(gx) < 2 && Math.abs(gz) < 2 && Math.hypot(p.x - gx * GAP, p.z - gz * GAP) < 8 && p.y < TOP + 2.7) { p.y += (TOP + 2.7 - p.y) * Math.min(1, dt * 7); }
      W.hit.forEach(function (h) { var x = p.x - h[0], z = p.z - h[1], l = Math.hypot(x, z) || 1, m = h[2] + 1.3; if (l < m && p.y < TOP + h[3]) { p.x = h[0] + x / l * m; p.z = h[1] + z / l * m; } });
      if (p.y < 3.4 && p.v > 4 && Math.random() < dt * 22 && Math.hypot(p.x - gx * GAP, p.z - gz * GAP) > 8) X.dot(p.x + (Math.random() - 0.5) * 3, 0.2, p.z, (Math.random() - 0.5) * 3, 3 + Math.random() * 2, (Math.random() - 0.5) * 3, 0.16, '#ffffff', 0.6);
      if ((fast || HO && HO.hayai > 0) && !X.still && Math.random() < dt * (HO && HO.hayai > 0 ? 60 : 26)) { var s = Math.random() < 0.5 ? -1 : 1, cs = Math.cos(p.yaw), sn = Math.sin(p.yaw); X.dot(p.x + cs * 2.6 * s, p.y + 0.5, p.z - sn * 2.6 * s, 0, 0, 0, HO && HO.hayai > 0 ? 0.26 : 0.12, HO && HO.hayai > 0 ? COLS[Math.floor(Math.random() * 7)] : '#ffffff', HO && HO.hayai > 0 ? 0.9 : 0.5, 0); }
      if (fast && !p.was) X.noise(0.5, 0.12, 900); p.was = fast;
    }
    function pose(dt) {
      var bob = p.fly || X.still ? 0 : Math.sin(t * 2) * 0.18; B.position.set(p.x, p.y + bob, p.z); B.rotation.y = p.yaw; var k = 1 - Math.exp(-dt * 7), z = X.still ? 0 : clamp(p.w * 0.38, -0.6, 0.6), x = X.still ? 0 : clamp(p.vy * 0.05, -0.38, 0.38); roll.rotation.z += (z - roll.rotation.z) * k; roll.rotation.x += (x - roll.rotation.x) * k; H.tick(doll, dt, true); if (H.q.legR) { H.q.legR.rotation.x += Math.sin(t * 3) * 0.05; }
      var gy = SEA + 0.04, gx = Math.round(p.x / GAP), gz = Math.round(p.z / GAP); if (Math.abs(gx) < 2 && Math.abs(gz) < 2 && Math.hypot(p.x - gx * GAP, p.z - gz * GAP) < 5.4) gy = TOP + 0.08; sh.position.set(p.x, gy, p.z); sh.scale.setScalar(1 + p.y * 0.02); sh.visible = mode !== 'menu'; B.visible = mode !== 'menu';
    }
    var v3 = new T3.Vector3(); function camera(dt) {
      if (mode === 'menu') { if (!X.still) cy += dt * 0.09; var D = X.w / X.h < 1 ? 92 : 66; cam.position.set(Math.sin(cy) * D, 36, Math.cos(cy) * D); cam.lookAt(0, 2, 0); return; }
      cy = K.wrap(cy + K.wrap(p.yaw - cy) * (1 - Math.exp(-dt * 3.4))); if (mode === 'end') cy += dt * 0.5; var d = 9.4 + p.v * 0.1; v3.set(p.x + Math.sin(cy) * d, Math.max(1.6, p.y + 2.5 - p.vy * 0.12), p.z + Math.cos(cy) * d); cx.lerp(v3, 1 - Math.exp(-dt * 9)); cam.position.copy(cx); v3.set(p.x - Math.sin(cy) * 7, p.y + 0.3 + p.vy * 0.16, p.z - Math.cos(cy) * 7); look.lerp(v3, 1 - Math.exp(-dt * 11)); cam.lookAt(look);
    }

    // ---------------- 輪をくぐる ----------------
    var COLS = ['#ffd23d', '#7fd3ff', '#ffa36b', '#c9a2ff', '#8be38b', '#ff9cc4', '#ffe08a'];
    function near(o, r) { return Math.hypot(o.x - p.x, o.y - p.y + 0.5, o.z - p.z) < r; }
    function ring(v, o, c) { var g = new T3.Group(), m = X.mesh(P.ring, tm(c)), s = tag(fmt(v), 2.1, S.lv === 'k' ? v : 0); g.add(m, s); g.position.set(o.x, o.y, o.z); W.g.add(g); W.rings.push({ v: v, x: o.x, y: o.y, z: o.z, g: g, m: m, s: s, on: true, in: false, w: 0 }); }
    // 飛んでいる先の空に 3つ ならべる場所（空のはしでは、まん中の方へ。向きも 風が ゆっくり そちらへ回す）
    function naka(d) { for (var i = 0, a; i < 24; i++) { a = p.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.26; if (Math.hypot(p.x - Math.sin(a) * d, p.z - Math.cos(a) * d) < 54) break; } if (PLAN[W.i] !== 'tegami') W.muki = a; return a; }   // 手紙の時は 行き先から そらさない
    function san(d) { var a = naka(d), hi = clamp(p.y + 0.5, 9.5, 22); return [0, 1, 2].map(function (k) { var b = a + (1 - k) * (X.w < X.h ? 0.22 : 0.3), x = p.x - Math.sin(b) * d, z = p.z - Math.cos(b) * d, y = hi + (k === 1 ? 1.2 : 0); if (W.hit.some(function (h) { return Math.hypot(x - h[0], z - h[1]) < h[2] + 3.6; })) y = Math.max(y, 16); return { x: x, y: y, z: z }; }); }
    // 輪は いつも3つ、飛んでいる先の空に ならべる：つぎの数と、まぎらわしい2つ。1つ くぐるか、3つとも 通りすぎたら、また前に出す（お子さんの声 12-30「1回通ると 次は出てこない」：前は 全部を空に ちらばせていて、つぎの輪が 後ろや遠くにあり、何も見えなくなっていた）
    function wa() {
      var q = W.q, need = q.seq[q.show + W.got], o = q.dec.concat(q.seq.slice(q.show + W.got + 1)), l, i; W.rings.slice().forEach(function (r) { gone(r.s); W.g.remove(r.g); }); W.rings = []; W.nar = 0; if (W.kan || HO && (HO.hoshii || HO.hayai > 1.2)) return;   // 缶と 輪を いっしょに出さない（どちらの数か 分からなくなる）。缶が すんだら 輪
      for (i = o.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), s = o[i]; o[i] = o[j]; o[j] = s; } l = o.slice(0, 2); l.splice(Math.floor(Math.random() * 3), 0, need);
      san(32).forEach(function (e, k) { if (k < l.length) ring(l[k], e, COLS[(W.got * 3 + k) % COLS.length]); });
    }
    // ---- 始めの見本：もう見えている数（16・24）の輪を、グライダーが 順にくぐって見せる。くぐった数が 上の ならびに入り、つぎの「？」が はずむ所で 子どもの番になる（文も声も足さない。本人 12-30「絵で見て、絵で伝える」）----
    //  出すのは 新しく始めた時の1つ目だけで、説明の動画が まだ出るうち（annai.js の数え方）、開いてから1回。1つ目を くぐった後は、画面かスティックに さわれば すぐ終わる（すぐスティックを持つ子も、1つは見る）。答えの数は見せない。5・6さい（1〜5）は 1と2を見せて、3から始まる
    var mh = null, mihonZ = false; function mihonOk() { if (mihonZ) return false; mihonZ = true; var A = root.Annai, q = { id: 'sora' + (X.small ? '_k' : ''), me: X.opt.me }; try { return !(A && A.known && A.known(q)); } catch (e) { return true; } }
    function mihon() {
      mode = 'mihon'; var q = W.q, l = q.seq.slice(0, q.show || 2), i = 0; mh = { n: 0, t: 0, l: l.map(function (v) { i++; var o = { x: p.x + (i % 2 ? -3 : 3), y: p.y + 0.6 + (i % 2) * 0.8, z: p.z - 0.5 - 8.5 * i }; ring(v, o, COLS[i]); return W.rings.pop(); }) }; p.v = 6; chips(); X.msg('みほん', 'ok dg', 1.6); X.el.addEventListener('pointerdown', mihonSk, true);
    }
    function mihonSk() { if (mh && mh.n) mihonEnd(); }
    function mihonT(dt) {   // 返す物＝自動で動かす向き
      mh.t += dt; if (mh.n && (Math.abs(pad.x) + Math.abs(pad.y) > 0.3 || pad.jump) || mh.t > 12) { mihonEnd(); return [0, 0]; }
      mh.l.forEach(function (o, i) { face(o.g, dt); if (!X.still) o.m.rotation.z = t * 0.35; o.g.scale.setScalar(i === mh.n && !X.still ? 1.08 + Math.sin(t * 6) * 0.08 : 1); }); var o = mh.l[mh.n]; if (!o) return [0, 0];
      if (near(o, 1.9) || o.z > p.z + 1) { mh.n++; X.tone(NOTE[mh.n - 1], 0.35, 0.16, 'triangle'); X.snd('get'); X.burst(o.x, o.y, o.z, 26, 6); H.joy = 0.8; tobu(o); var g = o.g; gone(o.s); anim(0.4, function (u) { g.scale.setScalar(1 + u * 0.6); }, function () { W.g.remove(g); }); if (!mh.l[mh.n]) { var m0 = mh; X.later(function () { if (mh === m0) mihonEnd(); }, 700); } return [0, 0]; }
      var a = K.wrap(Math.atan2(-(o.x - p.x), -(o.z - p.z)) - p.yaw); return [clamp(-a * 2.4, -1, 1), clamp(-(o.y + 0.5 - p.y) * 0.5, -1, 1)];
    }
    // くぐった数が、輪から 上の ならびの ますへ 飛んで入る
    function tobu(o) {
      chips(); var e = X.$('.so-q').querySelectorAll('i')[mh.n - 1], a = X.px(o.x, o.y, o.z), q = X.el.getBoundingClientRect(), r = e.getBoundingClientRect(); if (X.still || !e.animate) return; e.style.opacity = 0; var c = document.createElement('i'); c.className = 'so-tb'; c.textContent = fmt(o.v); X.hud.appendChild(c); var x1 = r.left - q.left + r.width / 2, y1 = r.top - q.top + r.height / 2;
      function T(x, y, k) { return 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%) scale(' + k + ')'; } c.style.transform = T(x1, y1, 1); c.animate([{ transform: T(a[0], a[1], 1.8) }, { transform: T(a[0], a[1] - 26, 2.1), offset: 0.3 }, { transform: T(x1, y1, 1) }], { duration: 620, easing: 'ease-in-out' }).onfinish = function () { c.remove(); e.style.opacity = ''; };
    }
    function mihonEnd() {
      if (!mh) return; X.el.removeEventListener('pointerdown', mihonSk, true); mh.l.slice(mh.n).forEach(function (o) { gone(o.s); W.g.remove(o.g); }); [].forEach.call(X.el.querySelectorAll('.so-tb'), function (c) { c.remove(); }); if (!W.q.show) W.got = mh.l.length; mh = null; p.fly = false; p.w = p.vy = 0; W.ban = true; mode = 'play'; hajime();
    }
    // 3つとも 後ろへ行ったか（くぐらずに 通りすぎた・大きく曲がった）
    function ato(l) { return l.every(function (r) { var x = r.x - p.x, z = r.z - p.z; return -(x * Math.sin(p.yaw) + z * Math.cos(p.yaw)) < -3; }); }
    function sugita() { return W.rings.length && ato(W.rings); }
    // 3つとも 画面の外か（上へ飛んで はなした・横を向いた時）
    function soto(l) { return l.length && l.every(function (r) { v3.set(r.x, r.y, r.z).project(cam); return v3.z > 1 || Math.abs(v3.x) > 0.95 || Math.abs(v3.y) > 0.95; }); }
    // 助け：なかなか進まない時だけ、正しい輪まで 光のつぶの道
    var miT = 0; function michi(dt) { if ((miT -= dt) > 0) return; miT = 0.12; var q = W.q, need = q.seq[q.show + W.got], r = W.rings.filter(function (o) { return o.v === need && o.on; })[0], u = Math.random(); if (r) X.dot(p.x + (r.x - p.x) * u, p.y + 0.6 + (r.y - p.y - 0.6) * u, p.z + (r.z - p.z) * u, 0, 0.4, 0, 0.32, '#ffe14d', 0.9, 0); }
    function drop(r) { r.on = false; anim(0.5, function (u) { r.g.scale.setScalar(1 + u * 0.7); r.g.position.y = r.y + u * 2; }, function () { gone(r.s); W.g.remove(r.g); }); W.rings.splice(W.rings.indexOf(r), 1); }
    var NOTE = [523, 587, 659, 784, 880, 1047];
    function pass(r) {
      var q = W.q, need = q.seq[q.show + W.got]; W.idle = 0;
      W.nar = r.v === need ? 0.7 : 1.1;   // くぐった輪が 消える・ゆれるのを 見せてから、つぎの3つ
      if (r.v !== need) { W.miss++; tk.hit(0, 0); r.w = 1; X.snd('put'); X.msg(S.lv === 'k' ? 'つぎは ' + fmt(need) + '！' : 'つぎの 数《かず》は？', 'ok dg', 1.2); if (S.lv === 'k') X.tell('つぎは ' + fmt(need)); chips(); return save(); }
      if (AI) AI.kotaeta(); W.ban = false; W.kug++; W.got++; X.tone(NOTE[Math.min(5, W.got - 1)], 0.35, 0.16, 'triangle'); X.snd('get'); X.burst(r.x, r.y, r.z, 26, 6); p.v = Math.max(p.v, 13); paint(r.m, '#ffffff'); drop(r); H.joy = 0.8; if (X.small) X.tell(fmt(r.v)); chips();
      if (W.got >= q.seq.length - q.show) { W.rings.slice().forEach(drop); clear('じゅんばん ばっちり！', W.miss < 1 && !W.help); } else save();
    }
    // ---------------- 燃料（js/hokyu.js。本人 12-30「燃料補給と問題紐付け」） ----------------
    // 飛ぶと へる → 数の付いた 缶が3つ 前から来る → 空きと 同じ数の 缶に さわると 満タン＋しばらく とても速く、風の輪が 前に ならぶ。問題の画面は開かない。空でも 落ちない・終わらない（ゆっくり下りて、雲が 受けとめて、缶が来る）
    var KK = {}, HO = X.opt.hokyu && root.Hokyu ? root.Hokyu.make({ el: X.el, gaku: X.opt.grade, cell: X.dir + 'img/nenryo.webp' + X.ver, name: 'ねんりょう', cls: 'hy-sora', still: X.still, kiroku: X.opt.hokyu,
      oto: function (k, i) { if (k === 'heru') X.tone(300, 0.1, 0.03, 'sine', 220); else if (k === 'hairu' || k === 'kazoe') X.tone(440 + i * 55, 0.12, 0.09, 'sine', 520 + i * 55); else if (k === 'man') { X.snd('friend'); X.noise(0.9, 0.2, 700); } else X.tone(260, 0.25, 0.08, 'sine', 200); } }) : null; if (HO) HO.show(false);
    function kazu(n) { if (!KK[n]) { var tx = keep(new T3.CanvasTexture(root.Hokyu.kao(n, HO.kata !== 'kuku'))); tx.colorSpace = T3.SRGBColorSpace; KK[n] = keep(new T3.SpriteMaterial({ map: tx, fog: false, transparent: true, depthTest: false })); } var s = new T3.Sprite(KK[n]); s.renderOrder = 6; return s; }
    function kandasu() {
      X.tip(''); tipT = 0; X.el.classList.add('so-kan'); var q = HO.dasu(), kara = !!W.kumo; W.kan = { t: 0, yuk: q.oshie ? 0.5 + q.kara * 0.26 : 0, l: san(kara ? 20 : 26).map(function (e, i) { var g = new T3.Group(), k = kazu(q.nums[i]); k.scale.set(2.5, 2.5, 1); k.position.set(0, -0.1, 0.9); g.add(X.mesh(N.kan), k); g.position.set(e.x, e.y, e.z); g.scale.setScalar(0.01); W.g.add(g); return { g: g, n: q.nums[i], x: e.x, y: e.y, z: e.z }; }) }; X.tone(600, 0.3, 0.08, 'triangle', 900);
    }
    function kesu(o, hit) { var s = o.g.scale.x, w = W; anim(hit ? 0.22 : 0.4, function (u) { o.g.scale.setScalar(Math.max(0.01, hit ? s * (1 + u * 0.4) : s * (1 - u))); if (!hit) o.g.position.y = o.y - u * 2; }, function () { w.g.remove(o.g); }); if (hit) X.burst(o.x, o.y, o.z, 18, 5, ['#ff8a3d', '#ffd23d', '#ffffff']); }
    function yame(hoka) { X.el.classList.remove('so-kan'); var a = W.kan; if (a) { W.kan = null; a.l.forEach(function (o) { kesu(o); }); } if (HO) HO.yame(hoka); }
    // ごほうび：前に ならぶ 風の輪（数は無い。くぐらなくてもよい）。まん中の方へ ゆるく曲がる
    function kaze(n) { var a = p.yaw, w = naka(50), x = p.x, z = p.z, y = p.y, i; for (i = 0; i < n; i++) { a += clamp(K.wrap(w - a), -0.3, 0.3); x -= Math.sin(a) * 15; z -= Math.cos(a) * 15; y = clamp(y + (i % 2 ? 0.8 : -0.4), 9, 18); if (W.hit.some(function (h) { return Math.hypot(x - h[0], z - h[1]) < h[2] + 4; })) y = Math.max(y, 16); var m = X.mesh(P.ring, tm(COLS[i % COLS.length])); m.position.set(x, y, z); m.rotation.y = a; W.g.add(m); W.kaze.push({ x: x, y: y, z: z, m: m, i: i }); } }
    function kazeOff() { W.kaze.forEach(function (o) { W.g.remove(o.m); }); W.kaze = []; }
    function kan(dt) {
      if (!HO || !W) return; var on = mode === 'play' || mode === 'bonus', a = W.kan, w = W; HO.show(mode !== 'menu' && mode !== 'end'); HO.tick(dt, on && p.fly && p.v > 2 && !(p.te > 5)); w.kw = Math.max(0, w.kw - dt);
      w.kaze.slice().forEach(function (o) { o.m.rotation.z += dt; if (near(o, 3.4)) { w.kaze.splice(w.kaze.indexOf(o), 1); w.g.remove(o.m); X.burst(o.x, o.y, o.z, 20, 6); X.tone(NOTE[o.i % 6] * 1.2, 0.3, 0.13, 'triangle'); H.joy = 0.5; } else if (near(o, 25) && ato([o])) { w.kaze.splice(w.kaze.indexOf(o), 1); w.g.remove(o.m); } }); if (w.kaze.length && (HO.hayai <= 0 || !on)) kazeOff();
      // 空：雲が 下から来て 受けとめる
      if (on && !HO.ari && !w.kumo && !a) { w.kumo = X.mesh(R.cloud); w.kumo.scale.setScalar(1.15); w.g.add(w.kumo); w.ku = -9; p.v *= 0.3; } if (w.kumo) { w.ku += ((HO.ari && !a && p.y > 9.5 ? -14 : -5.4) - w.ku) * Math.min(1, dt * 2.2); w.kumo.position.set(p.x, p.y + w.ku, p.z); if (HO.ari && !a && w.ku < -12 && p.y > 8) { w.g.remove(w.kumo); w.kumo = null; } }
      if (!a) { if (on && w.kw <= 0 && !w.kaze.length && (HO.hoshii || !HO.ari) && !an.length && !(AI && AI.ko) && !X.$('.mi-ov') && !w.hoops.some(function (h) { return h.on && near(h, 12); }) && !w.rings.length) {   // 出ている 輪は 消さない。くぐるか 通りすぎたら、つぎが 缶になる
        w.kw = 0.5; kandasu(); } return; }
      a.t += dt; a.l.forEach(function (o, i) { var s = Math.min(1, Math.max(0.01, a.t * 2.4 - i * 0.2)); o.g.scale.setScalar(s * (1 + (s < 1 ? Math.sin(s * Math.PI) * 0.25 : 0))); face(o.g, dt); o.g.position.y = o.y + (X.still ? 0 : Math.sin(t * 1.9 + i * 2) * 0.25); });
      a.so = soto(a.l) && !ato(a.l) ? (a.so || 0) + dt : 0; if (a.so > 1.2) { a.so = 0; san(26).forEach(function (e, i) { var o = a.l[i]; o.x = e.x; o.y = e.y; o.z = e.z; o.g.position.set(e.x, e.y, e.z); }); a.t = Math.min(a.t, 0.1); }   // 画面の外なら、同じ数のまま 前へ 出し直す
      var h = on && a.t > 0.5 && a.l.filter(function (o) { return near(o, 2.7); })[0];
      if (h) {
        w.kan = null; w.idle = 0; X.el.classList.remove('so-kan'); a.l.forEach(function (o) { kesu(o, o === h); }); v3.set(h.x, h.y, h.z).project(cam); var e = X.el.getBoundingClientRect(), r = HO.toru(h.n, [e.left + (v3.x + 1) / 2 * e.width, e.top + (1 - v3.y) / 2 * e.height]);
        if (r.r === 'man') { H.joy = 1; X.burst(p.x, p.y, p.z, 26, 6); kaze(r.n === 1 ? 5 : 2); } w.kw = r.r === 'man' ? 0 : 1.4; save();
      } else if (!on || a.t > 40 || a.t > 0.6 && ato(a.l)) yame(!on);
    }
    // ---------------- 手紙をとどける ----------------
    function deliver(h) {
      var q = W.q; W.idle = 0; if (h.i !== q.to) { W.miss++; tk.hit(0, 0); h.w = 1; X.snd('put'); X.msg('この 島《しま》じゃ ないみたい', 'ok dg', 1.4); if (X.small) X.tell('この しまじゃ ないみたい'); card(); return save(); }
      var m = X.mesh(P.mail), x0 = p.x, y0 = p.y - 1, z0 = p.z; W.g.add(m); hoops(false); X.tone(500, 0.4, 0.12, 'triangle', 900); anim(0.8, function (u) { m.position.set(x0 + (h.x - x0) * u, y0 + (TOP + 1.3 - y0) * u + Math.sin(u * Math.PI) * 2.5, z0 + (h.z - z0) * u); m.rotation.y = u * 9; m.scale.setScalar(1 - u * 0.4); }, function () { W.g.remove(m); X.burst(h.x, TOP + 2.4, h.z, 30, 6); X.snd('get'); }); W.used.push(h.i); W.here = h.i; H.joy = 1.2; clear('とどいたよ！ ありがとう', W.miss < 1 && !W.help);
    }
    // ---------------- おまけ：ふうせん（数えるだけ。問題は無い） ----------------
    var NB = 12; function fusen() { W.got = 0; var ox = p.x - Math.sin(p.yaw) * 22, oz = p.z - Math.cos(p.yaw) * 22, l = Math.hypot(ox, oz); if (l > 34) { ox *= 34 / l; oz *= 34 / l; } for (var i = 0; i < NB; i++) { var u = p.yaw + Math.PI + i * 0.5, d = 10 + Math.sin(i * 0.9) * 5, m = X.mesh(P.balloon, tm(COLS[i % COLS.length])); var o = { x: ox + Math.sin(u) * d, y: 10 + Math.sin(i * 0.8) * 4 + i * 0.35, z: oz + Math.cos(u) * d, m: m, a: i }; if (W.hit.some(function (h) { return Math.hypot(o.x - h[0], o.z - h[1]) < h[2] + 4; })) o.y = Math.max(o.y, 16); m.scale.setScalar(1.15); m.position.set(o.x, o.y, o.z); W.g.add(m); W.bl.push(o); } }
    function pop(o) { W.idle = 0; W.g.remove(o.m); W.bl.splice(W.bl.indexOf(o), 1); W.got++; X.burst(o.x, o.y, o.z, 24, 7, [COLS[o.a % COLS.length], '#ffffff']); X.noise(0.1, 0.3, 700); X.tone(NOTE[W.got % 6] * 1.2, 0.2, 0.12, 'triangle'); p.v = Math.max(p.v, 12); chips(); if (W.bl.length === 3) tip('あと 3こで ゴール！', 6); if (W.bl.length === 1) X.msg('さいごの 1こ！', 'ok dg', 1.4); if (!W.bl.length) finish(); }

    // ---------------- 流れ ----------------
    var tipT = 0; function tip(s, sec) { X.tip(s); tipT = sec || 7; }
    function lead() { var k = PLAN[W.i], q = W.q; if (k === 'fusen') return 'おまけ！ ふうせんを ぜんぶ わろう'; if (k === 'wa') return S.lv === 'k' ? '1から 5まで じゅんばんに 輪《わ》を くぐろう' : 'きまりを 見《み》つけて、つづきの 数《かず》の 輪《わ》を 順番《じゅんばん》に くぐろう'; return q.how === 'pic' ? 'おなじ 絵《え》の 島《しま》へ 手紙《てがみ》を とどけよう' : q.how === 'map' ? '地図《ちず》の しるしの 島《しま》へ 手紙《てがみ》を とどけよう' : q.text + 'へ 手紙《てがみ》を とどけよう'; }
    function next(re) { tk.ok();   // つぎの お仕事
      mode = PLAN[W.i] === 'fusen' ? 'bonus' : 'play'; W.idle = 0; var k = PLAN[W.i]; if (!re) { W.got = W.miss = 0; W.help = false; W.q = k === 'wa' ? C.rings(S.lv, W.by) : k === 'tegami' ? C.trip(S.lv, W.land, W.used, W.here) : null; if (k === 'wa') W.by = W.q.by; }
      yu.step(k); if (!re && k === 'wa' && !W.i && mihonOk()) return mihon(); hajime();
    }
    function hajime() {   // お仕事の 始まり
      var k = PLAN[W.i]; if (k === 'wa') wa(); if (k === 'fusen') fusen(); hoops(k === 'tegami'); chips(); card(); tip(lead(), k === 'fusen' ? 5 : 9); if (X.small) X.later(function () { if (mode !== 'end') X.read(); }, 500); save();
    }
    function clear(s, ok) { mode = 'rest'; if (AI) AI.kotaeta(); log.push({ q: { k: PLAN[W.i] }, ok: !!ok }); X.snd('friend'); X.msg(s, 'ok dg', 1.8); X.tip(''); card(); W.i++; W.q = null; W.got = W.miss = 0; X.mark(state()); X.later(function () { chips(); next(); }, 2100); }
    function state() { return { i: W.i, q: W.q, land: W.land, used: W.used, got: PLAN[W.i] === 'fusen' ? 0 : W.got, miss: W.miss, help: W.help, by: W.by, here: W.here, kug: W.kug, nen: HO ? HO.jotai() : undefined, at: [p.x, p.y, p.z, p.yaw] }; }
    function save() { if (mode === 'play' || mode === 'bonus') X.mark(state()); }
    var keepT = 0;

    // ---- 画面の札：いまの きまり・のこり ----
    function inji() { return '<div class="so-n" role="img" aria-label="お仕事 ' + (W.i + 1) + 'つ目">' + PLAN.map(function (x, i) { return '<s class="' + x + (i < W.i ? ' on' : i === W.i ? ' at' : '') + '"></s>'; }).join('') + '</div>'; }   // いま 5つの お仕事の どこか
    function chips() {
      var e = X.$('.so-q'); if (!e) { e = document.createElement('div'); e.className = 'so-q'; X.hud.appendChild(e); } var q = W && W.q, k = W && PLAN[W.i], h = ''; if (mode === 'rest' || mode === 'end' || !k) { e.innerHTML = ''; return; }
      e.classList.toggle('ban', !!W.ban && mode === 'play'); if (k === 'wa' && q && mh) { h = q.seq.map(function (v, i) { return '<i class="' + (i < mh.n ? 'on' : i === mh.n && mh.l[i] ? 'at' : '') + '">' + (i < mh.n ? fmt(v) : '') + '</i>'; }).join('<b>›</b>'); }
      else if (k === 'wa' && q) { var n = q.show + W.got; h = q.seq.map(function (v, i) { return '<i class="' + (i < n ? 'on' : i === n ? 'at' : '') + '">' + (i < n || S.lv === 'k' ? fmt(v) : i === n ? '？' : '') + '</i>'; }).join('<b>›</b>'); }
      if (k === 'fusen') h = '<i class="on">あと ' + W.bl.length + 'こ</i>'; e.innerHTML = h + (k === 'tegami' ? '' : '<em></em>' + inji());
    }
    // ---- 手紙の札：絵・地図・方角 ----
    function img(k) { return '<img alt="" src="' + X.dir + 'img/sora_' + k + '.webp' + X.ver + '">'; }
    function card() {
      var e = X.$('.so-m'), q = W && W.q; if (mode !== 'play' || !q || q.k !== 'tegami') { if (e) e.remove(); return; } if (!e) { e = document.createElement('div'); e.className = 'so-m'; X.hud.appendChild(e); }
      if (q.how === 'pic') { e.innerHTML = '<div class="pic">' + img(q.mark) + '</div>' + inji(); return; }
      if (q.how === 'map') { e.innerHTML = '<div class="map"><u>' + F('北《きた》') + '</u>' + W.land.map(function (k, i) { return '<span class="' + (i === q.to ? 'to' : '') + '">' + (i === 4 ? img('office') : k ? img(k) : '') + '</span>'; }).join('') + '<em></em></div>' + inji(); return; }
      e.innerHTML = '<div class="dir"><p>' + F(q.text) + '</p><div class="com"><i></i><s>北</s><s>東</s><s>南</s><s>西</s></div></div>' + inji();
    }
    function here() { var e = X.$('.map em'); if (!e) return; var on = S.lv === 'a' || W.idle > 20; e.style.display = on ? '' : 'none'; if (!on) return; var s = e.parentNode.children, a = s[5], g = s[6].offsetLeft - a.offsetLeft; e.style.transform = 'translate(' + (a.offsetLeft + a.offsetWidth / 2 + clamp(p.x / GAP, -1.4, 1.4) * g) + 'px,' + (a.offsetTop + a.offsetHeight / 2 + clamp(p.z / GAP, -1.4, 1.4) * g) + 'px) rotate(' + -p.yaw + 'rad)'; }   // 地図の「いまここ」：1年は いつも、2年は 20秒 進まない時だけ
    function compass() { var e = X.$('.com'); if (!e) return; var d = p.yaw; e.querySelector('i').style.transform = 'rotate(' + d + 'rad)'; [].forEach.call(e.querySelectorAll('s'), function (s, i) { var u = d + i * Math.PI / 2; s.style.transform = 'translate(' + Math.sin(u) * 27 + 'px,' + -Math.cos(u) * 27 + 'px)'; }); }   // 上＝いま 向いている方
    // ---- 画面の外にある物の向き（正しいのが どれかは 教えない） ----
    var marks = {}, placed = []; function edge(id, x, y, z, s, on) {
      var m = marks[id]; if (!on) { if (m) { m.remove(); delete marks[id]; } return; } v3.set(x, y, z).project(cam); var out = v3.z > 1 || Math.abs(v3.x) > 0.98 || Math.abs(v3.y) > 0.98; if (!out) { if (m) m.style.display = 'none'; return; }
      if (!m) { m = marks[id] = document.createElement('div'); m.className = 'so-e'; m.innerHTML = '<i></i><b>' + s + '</b>'; X.hud.appendChild(m); } m.style.display = ''; var c = Math.cos(p.yaw), sn = Math.sin(p.yaw), dx = x - p.x, dz = z - p.z, rx = c * dx - sn * dz, fz = -(sn * dx + c * dz), an5 = Math.atan2(rx, fz), hw = X.w / 2 - 28 - m.lastChild.offsetWidth / 2, hh = X.h / 2 - 40, ux = Math.sin(an5), uy = -Math.cos(an5), f = Math.min(hw / Math.max(0.01, Math.abs(ux)), hh * 0.62 / Math.max(0.01, Math.abs(uy))); var ex = X.w / 2 + ux * f, ey = X.h / 2 + uy * f; for (var n = 0; n < 6 && placed.some(function (q) { return Math.abs(q[0] - ex) < q[2] + 30 && Math.abs(q[1] - ey) < 48; }); n++) ey += 49; placed.push([ex, ey, m.lastChild.offsetWidth / 2]); m.style.transform = 'translate(' + ex + 'px,' + ey + 'px)'; m.firstChild.style.transform = 'rotate(' + an5 + 'rad)';
    }
    function noEdges() { Object.keys(marks).forEach(function (k) { marks[k].remove(); delete marks[k]; }); }

    function face(m, dt) { var want = Math.atan2(p.x - m.position.x, p.z - m.position.z); if (Math.hypot(p.x - m.position.x, p.z - m.position.z) > 5) m.rotation.y += K.wrap(want - m.rotation.y) * (1 - Math.exp(-dt * 5)); }
    function rings(dt) {
      if (MI === 3 && !X.still) W.rings.concat(W.hoops).forEach(function (r, i) { if (r.y0 == null) r.y0 = r.y; r.y = r.y0 + Math.sin(t * 0.7 + i * 1.9) * 1.5; });
      if (MI === 1 && !X.still) WIND.forEach(function (q) { if (Math.random() < dt * 14) { var u = Math.random() * 6.3, d = Math.sqrt(Math.random()) * 4.4; X.dot(q[0] + Math.cos(u) * d, 0.5 + Math.random() * 12, q[1] + Math.sin(u) * d, Math.sin(u) * -1.5, 7, Math.cos(u) * 1.5, 0.3, Math.random() < 0.6 ? '#ffb3cd' : '#ffffff', 1.5, 0); } });
      var q = W.q, k = PLAN[W.i], on = mode === 'play', need = on && k === 'wa' ? q.seq[q.show + W.got] : null, help = W.miss > 2 || W.idle > 30, seen = {}; placed.length = 0; if (HO) placed.push([X.w - 50, 165, 45], [X.w - 50, 255, 45]); if (help && on) W.help = true;
      W.rings.slice().forEach(function (r, i) { face(r.g, dt); r.w = Math.max(0, r.w - dt * 1.4); r.m.rotation.z = X.still ? 0 : t * 0.35 + Math.sin(r.w * 26) * r.w * 0.4; r.g.scale.setScalar(help && r.v === need && !X.still ? 1.08 + Math.sin(t * 6) * 0.1 : 1); r.g.position.y = r.y + (X.still ? 0 : Math.sin(t * 1.4 + r.v) * 0.25); var inn = near(r, r.v === need ? 2.9 : r.in ? 2.9 : 1.7); if (inn && !r.in && on && mode === 'play') { r.in = true; pass(r); } else if (!inn) r.in = false; if (r.on) { seen['r' + r.v] = 1; edge('r' + r.v, r.x, r.y, r.z, fmt(r.v), on); } });
      W.hoops.forEach(function (h) { if (!h.on) return; face(h.m, dt); h.w = Math.max(0, (h.w || 0) - dt * 1.4); h.m.position.y = h.y + Math.sin(h.w * 26) * h.w * 0.6; var good = on && k === 'tegami' && help && h.i === q.to; h.m.scale.setScalar(good && !X.still ? 1.15 + Math.sin(t * 6) * 0.12 : 1.05); if (good) { seen.mail = 1; edge('mail', h.x, h.y, h.z, '✉', true); } var inn = near(h, h.i === (q && q.to) || h.in ? 3.1 : 2); if (inn && !h.in && on && k === 'tegami' && mode === 'play') { h.in = true; deliver(h); } else if (!inn) h.in = false; });
      if (on && k === 'wa') { if (W.nar > 0) { if ((W.nar -= dt) <= 0) wa(); } else { W.sug = sugita() || !W.rings.length && !W.kan && W.kw <= 0 && !(HO && (HO.hoshii || HO.hayai > 1.2)) ? (W.sug || 0) + dt * 2 : soto(W.rings) ? (W.sug || 0) + dt : 0; if (W.sug > 1.2) { W.sug = 0; wa(); } } if (help && !X.still && W.nar <= 0 && W.rings.length) michi(dt); }
      if (on && k === 'tegami') { seen.home = 1; edge('home', isl(4)[0] - 1.6, 6, isl(4)[1] - 2, img('office'), true); }   // 地図・方角の時は、まん中の ゆうびん局が どちらか いつも分かる
      var nb = null, nd = 1e9; W.bl.forEach(function (o) { var d = Math.hypot(o.x - p.x, o.z - p.z); if (d < nd) { nd = d; nb = o; } });
      W.bl.slice().forEach(function (o) { o.m.position.y = o.y + (X.still ? 0 : Math.sin(t * 1.6 + o.a) * 0.4); o.m.rotation.y = t * 0.5 + o.a; seen['b' + o.a] = 1; edge('b' + o.a, o.x, o.y, o.z, '●', mode === 'bonus' && (W.bl.length < 5 || o === nb)); if (mode === 'bonus' && near(o, 3)) pop(o); });
      Object.keys(marks).forEach(function (m) { if (!seen[m]) { marks[m].remove(); delete marks[m]; } });
    }
    // 問題の間（js/aida.js）：宝箱が先に見えて、押した時だけ問題になる（お子さんの声 12-30「飛んでいる最中に、問題が急に出た」）。箱が来るのは、いま くぐれる輪の すぐそばや、とどけている途中でない時
    var AI = X.opt.aida ? X.opt.aida('sora') : null;
    function free() { return (mode === 'play' || mode === 'bonus') && !!W && !W.kan && !W.kaze.length && !(HO && HO.hoshii) && !an.length && !X.$('.mi-ov') && (!p.fly || W.idle > 15 || !W.rings.concat(W.hoops).some(function (r) { return r.on && near(r, 7); })); }
    function tick(dt) {
      if (AI && mode !== 'menu' && mode !== 'end' && AI.tick(dt, free(), !!X.$('.mi-ov'))) return; t += dt; anims(dt); if (tipT > 0 && (tipT -= dt) <= 0) X.tip(''); if (!W) return; W.clouds.forEach(function (c, i) { c.position.x += dt * (0.3 + i % 4 * 0.1); if (c.position.x > 130) c.position.x = -130; c.visible = c.position.distanceTo(cam.position) > 15; }); if (W.blade && !X.still) W.blade.rotation.z += dt * 0.8;
      if (mode !== 'menu') { pad.tick(dt); move(dt); if (p.fly && !(p.te > 5)) W.idle += dt; tk.tick(dt, W.idle); kan(dt); rings(dt); compass(); here(); keepT += dt; if (keepT > 4) { keepT = 0; save(); } if (mode === 'end' && !X.still && Math.random() < dt * 5) X.burst(p.x + (Math.random() - 0.5) * 10, p.y + 2, p.z + (Math.random() - 0.5) * 10, 6, 5); } pose(dt); camera(dt);
    }
    function play() {
      var re = X.re; X.re = null; X.begin(S, 0); log = X.log = re ? re.log : []; an = []; world(re); put(4, 9, 5, 0); if (re && re.at) put(re.at[0], re.at[1], re.at[2], re.at[3]); pad.show(true); X.bgm(root.Bgm && root.Bgm.LOOP && root.Bgm.LOOP.mini2 ? 'mini2' : 'field'); X.msg(re ? 'つづきから！' : 'しゅっぱつ！', 'ok dg', 1.4); mode = 'rest'; W.help = !!(re && re.help); if (HO) { HO.reset(); if (re) HO.modosu(re.nen); } next(!!(re && re.q));
    }
    async function finish() {
      if (mode === 'end') return; if (HO) { yame(true); kazeOff(); } mode = 'end'; X.tip(''); chips(); noEdges(); X.$('.mi-ps').style.display = 'none'; pad.show(false); X.bgm('win'); H.joy = 99; X.msg('ゆうびん ぜんぶ おわり！', 'big', 2.4); await X.wait(3200); var ok = log.filter(function (x) { return x.ok; }).length;
      if (await X.result(ok > 2 ? 'すいすい グライダー 大《だい》せいこう！' : 'おしごと 5つ、ぜんぶ おわったよ！', '<div class="bw-res"><div><span>' + F('くぐった 輪《わ》') + '</span><b>' + W.kug + '</b></div><div><span>' + F('とどけた 手紙《てがみ》') + '</span><b>2</b></div></div><p>' + F('もう一度《いちど》 遊《あそ》ぶと、島《しま》と 数《かず》が かわるよ') + '</p>', { game: 'sora', lv: S.lv, score: ok, right: part(log), total: 8, log: log })) start();
    }
    function part(l) { return l.filter(function (x) { return x.ok; }).length * 2; }   // 1つの お仕事が 輪4つ分・さがす手紙1つ分なので、2問分に数える
    async function start() { mode = 'menu'; if (pad) pad.show(false); an = []; noEdges(); if (!Wd) { X.sky('#3aa5ee', '#bfeaff', '#d8f5ff'); sc.fog = new T3.Fog('#c9efff', 70, 260); } world(null); H.joy = 0; cy = 0.5; X.bgm('town'); await X.menu('すいすい グライダー', '空《そら》を とんで、数《かず》の輪《わ》を くぐったり、手紙《てがみ》を とどけたり しよう。<br>ぶつかっても だいじょうぶ。時間《じかん》も 気《き》にしなくて いいよ。', [], S); play(); }
    X.el.classList.add('mi-sm', 'mi-so'); pad = K.pad(X.el, { on: function () { return mode !== 'menu' && mode !== 'end' && !X.$('.mi-ov'); }, act: false }); pad.el.style.zIndex = 0; pad.show(false); var jb = pad.el.querySelector('.ar-j'); jb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5l7 7-7 7M12 5l7 7-7 7"/></svg><b>はやく</b>';
    function size() { if (X.w / X.h < 1) yu.put(X.w < 620 ? 9 : 13.2, 0.3, -20, X.w < 620 ? 0.5 : 0.62); else yu.put(12, 0.3, -15); cam.fov = X.w / X.h < 0.8 ? 72 : 58; cam.updateProjectionMatrix(); } size();
    var steered = 0; function hand() {   // 5・6さい の指の手本：はじめに 動かし方
      if (!X.small || mode !== 'play') return null; if (Math.abs(pad.x) + Math.abs(pad.y) > 0.2) steered++; if (steered < 25) { return { k: 'fly', el: pad.el.querySelector('.ar-s [data-d=r]'), say: 'やじるしを おすと まがるよ' }; } return null;
    }
    return { men: men, start: start, guide: hand, tick: tick, S: S, size: size, say: function () { return W ? lead() : ''; }, btn: function () {}, mode: function () { return mode; }, part: part, get p() { return p; }, get W() { return W; }, get HO() { return HO; }, pad: pad, put: put,
      end: function () { if (mh) X.el.removeEventListener('pointerdown', mihonSk, true); if (AI) AI.end(); if (HO) HO.close(); sc.fog = null; noEdges(); pad.close(); X.el.classList.remove('mi-sm', 'mi-so', 'so-kan'); if (W) W.g.traverse(function (m) { if (m.userData.g) m.geometry.dispose(); }); own.forEach(function (o) { o.dispose(); }); } };
  });
})(window);
