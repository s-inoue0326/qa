// ピタッと ゴルフ：はじの数だけが書かれた まっすぐなコース（数の線）で、目標の数の場所に 見当をつけて打つ → 残りの長さを決めて 穴に入れる。数は golf_core.js
(function (root) {
  'use strict';
  var WHO = ['grass', 'ice', 'ghost'], FONT = '"Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif';
  var THEME = [{ turf: '#86d66e', soil: '#c99a6b', hill: '#93dd86', sky: ['#4fb4f4', '#cfeeff'], sea: '#3fb4ea' }, { turf: '#ffe2a0', soil: '#e6b77c', hill: '#ffeab8', sky: ['#35c3e8', '#fff1cf'], sea: '#2ccbd0' }, { turf: '#f3fbff', soil: '#a9bfe0', hill: '#e6f3ff', sky: ['#7fa8f0', '#ffe3f0'], sea: '#6fb0ee' }], TH = THEME;
  root.Mini.add('golf', async function (X) {
    var T3 = X.T3, C = root.GolfCore, F = X.F, sc = X.scene, cam = X.cam, art = X.opt.art || {}, a = await Promise.all([X.load('golf'), X.load('../race/m/props.glb')].concat(WHO.map(function (n) { return X.load('../race/m/' + n + '.glb'); }))), P = a[0], R = a[1];
    var S = X.team({}), COL = X.COL, team = null, mode = 'menu', t = 0, own = [], h = null, who = 0, no = 0, total = C.HOLES, th = 0;
    function keep(o) { own.push(o); return o; }
    function at(m, x, y, z, r, s) { m.position.set(x, y, z); if (r) m.rotation.y = r; if (s) m.scale.setScalar(s); return m; }
    function xOf(u) { return -10 + 20 * u / h.N; }

    // ---- 海・コース・景色（2ホールごとに 島がかわる） ----
    var turfM = keep(X.mat.clone()), soilM = keep(X.mat.clone()), hillM = keep(X.mat.clone()), seaM = keep(new T3.MeshBasicMaterial({ color: '#3fb4ea' })), sea = at(new T3.Mesh(keep(new T3.PlaneGeometry(600, 400)), seaM), 0, -3.1, -120), fog = sc.fog = new T3.Fog('#cfeeff', 60, 260); sea.rotation.x = -Math.PI / 2; sc.add(sea);
    var foam = keep(new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 })), foamG = keep(new T3.BoxGeometry(1, 0.05, 0.16)), waves = []; for (var i = 0; i < 16; i++) { var wv = new T3.Mesh(foamG, foam); wv.scale.x = 1 + i % 3; wv.position.set(-24 + (i * 7.3) % 48, -3.05, 7 - (i * 5.7) % 46); waves.push(wv); sc.add(wv); }
    var land = new T3.Group(); land.add(X.mesh(P.turf, turfM), X.mesh(P.soil, soilM)); sc.add(land);   // 継ぎ目を 目もりの代わりに数えられないよう、等間隔の もようは付けない
    var hills = [-13, -6.6, 0, 6.6, 13].map(function (x, i) { var g = at(X.mesh(P.hill, hillM), x, -0.7 + i % 2 * 0.5, -5.6 - i % 2 * 1.4, i % 2 ? Math.PI : 0, 1.15); sc.add(g); return g; });
    function put(l) { var g = new T3.Group(); l.forEach(function (v) { g.add(at(X.mesh(P[v[0]] || R[v[0]]), v[1], v[2], v[3], v[4] || 0, v[5] || 1)); }); sc.add(g); return g; }
    var sets = [put([['tree', -9.4, 0.4, -5.2, 0, 1], ['tree', -4.2, 1.2, -7.4, 1.4, 1.1], ['tree', 4.6, 0.8, -7, 2.6, 0.9], ['tree', 11.4, 0.6, -5.2, 0.6, 1.1], ['mill', 8.2, 0.6, -6.6, -0.25, 1.05], ['boat', -19, -3, -16, 0.3, 1.6]]), put([['palm', -10.6, 0.3, -5, 0, 1], ['palm', -3.6, 1.2, -7.2, 2.2, 1.1], ['palm', 5.4, 0.7, -6.6, 4, 0.9], ['palm', 12, 0.4, -5.4, 1, 1.1], ['rock', 2.6, 0.9, -5, 0.4, 0.8], ['rock', -7.6, 0.5, -4.6, 2, 0.7], ['whale', 17, -2.9, -15, 0.5, 1.7], ['boat', -17, -3, -20, -0.3, 1.6]]), put([['snowtree', -10.8, 0.4, -5, 0, 1.1], ['snowtree', -7.4, 1.2, -7.2, 1, 1.2], ['snowtree', 5.2, 0.7, -5.4, 0.5, 1], ['snowtree', 12, 0.5, -5.6, 0, 1.2], ['castle', 0.6, 1.0, -8, 0, 1], ['rock', 8.4, 0.6, -5, 1, 0.8], ['whale', -18, -2.9, -18, 2.7, 1.6]])];
    var sail = at(X.mesh(P.sail), 0, 3.3, 1.2); sets[0].children[4].add(sail); var whale = [sets[1].children[6], sets[2].children[6]];
    var clouds = R.cloud ? [[-17, 7, -26, 1.5], [10, 9, -34, 1.7], [24, 6.5, -24, 1.2], [-4, 15, -40, 1.8], [-22, 22, -50, 2], [16, 26, -50, 2.2]].map(function (c) { var m = at(X.mesh(R.cloud), c[0], c[1], c[2], 0, c[3]); sc.add(m); return m; }) : [];
    function theme(n) { th = n; var q = TH[n]; turfM.color.set(q.turf); soilM.color.set(q.soil); hillM.color.set(q.hill); seaM.color.set(q.sea); X.sky(q.sky[0], q.sky[1], q.sky[1]); fog.color.set(q.sky[1]); sets.forEach(function (g, i) { g.visible = i === n + base; }); rise = X.still ? 9 : 0; }
    var rise = 9, base = 0, FLY = [[1.5, 6.5, 0.45, 0.5], [1.5, 6.5, 0.8, 2.6], [1.5, 6.5, 0.45, 0.5], [2.3, 10.5, 0.7, 1.6]], fl = FLY[0], POND = ['ポチャン！', 'ポチャン！', 'ジュワッ！', 'ふわーん！'], MI = 0;   // FLY＝面ごとの 玉のとび方 [秒, 高さ, 着地のあとの秒, はずむ高さ]。止まる場所は どの面も同じ
    // ---- 面：1つの世界を、2ホールごとに 置き方を変えて 3つ。奥の物は 等間隔に ならべない（目もりの代わりに ならないように） ----
    var AT = [{ big: [[1.4, 0.8, -8.4, 0.1, 1.15]], mid: [[-10.6, 0.3, -5.2, 0, 0.9], [-4.4, 1.2, -7.4, 1, 1], [6.2, 0.6, -6.6, 2, 0.9], [12, 0.4, -5.4, 0, 1]], low: [[-7.8, 0.6, -4.8, 0, 0.9]] }, { big: [[-6.2, 0.8, -8.2, 0.3, 1.1], [9.4, 0.5, -8.6, -0.3, 1]], mid: [[-11.6, 0.3, -5.2, 0, 1], [3.4, 0.9, -6.8, 1, 1], [12.6, 0.4, -5.4, 2, 0.8]], low: [[5.6, 0.7, -5, 1, 0.9]] }, { big: [[5.4, 0.7, -8.4, -0.2, 1.2]], mid: [[-11, 0.3, -5.2, 0, 1], [-8.2, 0.9, -7.2, 2, 0.8], [-1.6, 1, -6.8, 0, 1], [12.2, 0.4, -5.6, 1, 0.9]], low: [[1.6, 0.9, -5, 0, 0.9], [9.4, 0.5, -4.9, 1, 0.8]] }];
    var yu = X.yuka(9, { deep: 1.7 }); sc.add(yu);   // コースの手前の 海に 書いた「すること」
    async function men(m, i) {
      var D = root.Men, w = await D.set(X, m, { air: [[-17, 8, -26, 0, 1.2], [14, 11, -34, 0, 1.3], [-4, 17, -40, 0, 1.2], [25, 18, -44, 0, 1.4]] }, clouds, 26); fog = sc.fog; MI = i; fl = FLY[i]; sets.splice(3).forEach(function (g) { sc.remove(g); g.traverse(function (o) { if (o.isInstancedMesh) o.dispose(); }); }); base = w ? 3 : 0; TH = THEME; foam.color.set(w ? w.foam : '#ffffff');
      if (w) { var c = m.id === 'kazan' ? { turf: '#c9b0a4', soil: '#6e5560', hill: '#b39a92' } : { turf: w.top, soil: w.side, hill: w.top2 }; TH = AT.map(function (l, k) { var o = Object.assign({}, w); ['big', 'mid', 'low'].forEach(function (n) { o[n] = w[n].slice(k % w[n].length).concat(w[n]); }); var g = D.deco(X, w.P, o, l); sc.add(g); sets.push(g); return { turf: c.turf, soil: c.soil, hill: c.hill, sky: [w.sky[0], w.sky[1]], sea: w.sea }; }); } theme(0);
    }
    // 応援の仲間（丘の上）
    var fans = WHO.map(function (n, i) { var o = new T3.Group(), g = new T3.Group(), b = new T3.Box3(), l = a[2 + i]; Object.keys(l).forEach(function (k) { if (k !== 'win') g.add(X.mesh(l[k])); }); b.setFromObject(g); var s = 2 / Math.max(0.1, b.max.y - b.min.y); g.scale.setScalar(s); g.position.y = -b.min.y * s; o.add(g); o.position.set([-6.6, 2.2, 6.6][i], 0, -3.1); sc.add(o); return o; });

    // ---- 玉・クラブ・旗・ねらいの印・子ども ----
    var ball = at(new T3.Group(), -10, 0.5, 0.4), ballIn = X.mesh(P.ball), bsh = X.shadow(1.5, 1.2); keep(bsh.geometry); ball.add(ballIn); sc.add(ball, bsh);
    var club = new T3.Group(); club.add(X.mesh(P.club)); sc.add(club); var swing = null, aim = X.mesh(P.aim); aim.visible = false; sc.add(aim);
    var cup = X.mesh(P.cup), pole = X.mesh(P.pole), cloth = keep(new T3.PlaneGeometry(1.7, 1.0, 8, 1)), clothM = new T3.Mesh(cloth, keep(new T3.MeshLambertMaterial({ color: '#ff5a5a', side: T3.DoubleSide }))); clothM.position.set(0.9, 2.45, 0); pole.add(clothM); cup.visible = pole.visible = false; sc.add(cup, pole); var up = 0;
    var pics = await Promise.all([X.pic(art.idle, 3), X.pic(art.joy || art.idle, 3)]), kid = at(new T3.Group(), -11.7, 0, 0), kx = -11.7, joy = 0; pics.forEach(function (p) { if (p) kid.add(p); }); sc.add(kid);
    var dots = new T3.InstancedMesh(keep(new T3.BoxGeometry(0.34, 0.07, 0.34)), keep(new T3.MeshBasicMaterial({ color: '#ff7a1a' })), 40), MM = new T3.Matrix4(); dots.count = 0; dots.frustumCulled = false; sc.add(dots);

    // ---- 数の札（いつも同じ大きさで見えるように、画面の画素で決める） ----
    var tags = {}, wpp = 0.03, os = 1; function tag(id, s, px, x, y, z, col, bg) {
      untag(id); var c = document.createElement('canvas'), g = c.getContext('2d'), f = 72, m = /^(\d+)\/(\d+)$/.exec(s), w, H = m ? 170 : 104; g.font = '900 ' + f + 'px ' + FONT; w = (m ? Math.max(g.measureText(m[1]).width, g.measureText(m[2]).width) : g.measureText(s).width) + 44; c.width = w; c.height = H; g.font = '900 ' + f + 'px ' + FONT;
      if (bg) { g.fillStyle = bg; g.strokeStyle = '#2b2340'; g.lineWidth = 7; g.beginPath(); if (g.roundRect) g.roundRect(4, 4, w - 8, H - 8, 26); else g.rect(4, 4, w - 8, H - 8); g.fill(); g.stroke(); } g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      if (m && !bg) { g.fillStyle = '#ffffff'; g.fillRect(8, 76, w - 16, 21); } function wr(q, y) { if (!bg) { g.lineWidth = 16; g.strokeStyle = '#ffffff'; g.strokeText(q, w / 2, y); } g.fillStyle = col || '#2b2340'; g.fillText(q, w / 2, y); } if (m) { wr(m[1], 48); wr(m[2], 128); g.fillStyle = col || '#2b2340'; g.fillRect(14, 82, w - 28, 9); } else wr(s, 56);
      var tx = new T3.CanvasTexture(c); tx.colorSpace = T3.SRGBColorSpace; var sp = new T3.Sprite(new T3.SpriteMaterial({ map: tx, transparent: true, depthTest: false, fog: false })); sp.renderOrder = 9; sp.position.set(x, y, z); sp.px = px * H / 104; sp.r = w / H; sp.w = px * w / 104; sc.add(sp); tags[id] = sp; fit(sp); return sp;
    }
    function fit(sp) { sp.scale.set(sp.px * sp.r * wpp, sp.px * wpp, 1); }
    function untag(id) { var q = tags[id]; if (!q) return; sc.remove(q); q.material.map.dispose(); q.material.dispose(); delete tags[id]; }
    function clear(re) { Object.keys(tags).forEach(function (k) { if (re.test(k)) untag(k); }); }
    var small = function () { return X.w < 620 || X.h < 480; };
    function ends() { if (!X.small) [0, h.N].forEach(function (u, i) { var q = tag('e' + i, C.fmt(h, u), small() ? 34 : 46, xOf(u), -0.95 * Math.max(1, os * 0.8), 2.1, '#ffffff', '#3a3560'), m = X.w * wpp / 2 * 0.93 - q.w * wpp / 2; q.position.x = X.clamp(q.position.x, -m, m); }); }   // はしの札は 画面の外へ出さない
    // 目もり：線だけ（ねらう時の助け）／数つき（打ったあと）
    var lineM = keep(new T3.MeshBasicMaterial({ color: '#3a3560', transparent: true, opacity: 0.55 })), lineG = keep(new T3.BoxGeometry(1, 0.04, 1)), lines = null; function noLines() { if (lines) { sc.remove(lines); lines.dispose(); lines = null; } }
    function ruler(nums, big) {   // big＝太い目もりだけ（ねらいが 大きく外れつづけた時の助け）。間に太い線が無いコースは まん中に1本
      noLines(); var n = h.N, l = [], q = new T3.Quaternion(), i; for (i = 0; i <= n; i++) { var B = i % h.big === 0, e = i === 0 || i === n; if (big && !B && !e) continue; if (n > 30 && !B && i % (h.big / 2) && n > 100) continue; l.push([xOf(i), e || B ? 3.9 : n > 40 ? 0.7 : 1.7, e ? 0.16 : B ? 0.12 : 0.06]); } if (big && l.length < 3) l.push([xOf(n / 2), 3.9, 0.12]);
      lines = new T3.InstancedMesh(lineG, lineM, l.length); lines.frustumCulled = false; l.forEach(function (v, i) { lines.setMatrixAt(i, MM.compose(new T3.Vector3(v[0], 0.03, 1.95 - v[1] / 2), q, new T3.Vector3(v[2] * Math.max(1, os * 0.8), 1, v[1]))); }); sc.add(lines); if (!nums) return;
      var un = n <= 20 ? 1 : h.big, px = (small() ? 21 : 29) * (n / un < 5 ? 1.4 : 1), st = [1, 2, 5, 10], per = 20 / n * un / wpp, k = 0, wide = 0; for (i = un; i < n; i += un) wide = Math.max(wide, String(C.fmt(h, i)).replace(/.*\//, '').length); while (k < 3 && per * st[k] < px * (0.75 * wide + 0.25)) k++; for (i = un * st[k]; i < n; i += un * st[k]) if (n - i >= un * st[k] * 0.5) tag('n' + i, C.fmt(h, i), px, xOf(i), -0.95 * Math.max(1, os * 0.8), 2.1);
    }
    function gap(on, u) { if (X.small) on = false; dots.material.color.set(COL[who]); dots.count = 0; untag('q'); if (!on) return; var x0 = xOf(u), x1 = xOf(h.t), n = Math.min(40, Math.max(1, Math.floor(Math.abs(x1 - x0) / 0.7))); for (var i = 0; i < n; i++) dots.setMatrixAt(i, MM.makeTranslation(x0 + (x1 - x0) * (i + 0.5) / n, 0.08, 0.4)); dots.count = n; dots.instanceMatrix.needsUpdate = true; }

    // ---- カメラ：コースのまん中を 正面から（はしが ゆがんで見えないように 動かさない） ----
    function camera() {
      cam.fov = 30; cam.updateProjectionMatrix(); var tn = Math.tan(15 * Math.PI / 180), tall = cam.aspect < 0.9, d = Math.max(20, (tall ? 11.6 : 13) / (tn * cam.aspect)), y = X.h < 480 ? 1.7 : tall ? 4 : 2.0, w = 2 * tn * d / Math.max(1, X.h), sw = mode === 'menu' && !X.still ? Math.sin(t * 0.3) * 1.5 : 0; if (tall) yu.put(0, -3, 5); else yu.put(-7.35, -2.55, 3, 0.8); cam.position.set(sw, y + d * 0.16, d); cam.lookAt(0, y, 0);
      if (Math.abs(w - wpp) > 1e-5) { wpp = w; os = X.clamp(d / 34, 1, 1.9); if (h && mode !== 'menu' && mode !== 'end') { ends(); var had = tags.b; if (lines) { var nm = Object.keys(tags).some(function (k) { return k[0] === 'n'; }); clear(/^n/); ruler(nm); } if (tags.t) flagTag(); if (had) mark(); } Object.keys(tags).forEach(function (k) { fit(tags[k]); }); }
    }
    var fly = null, bx = -10, by = 0, ax = null;
    function tick(dt) {
      t += dt; joy = Math.max(0, joy - dt); rise += dt; var k = X.still ? 1 : 1 - Math.exp(-dt * 8); camera();
      var ru = X.clamp(rise / 0.7, 0, 1) - 1; land.position.y = (2.2 * ru * ru * ru + 1.2 * ru * ru) * 6; var ready = X.clamp((rise - 0.2) / 0.6, 0, 1); hills.forEach(function (g, i) { g.position.y = -0.7 + i % 2 * 0.5 - (1 - ready) * 6; }); sets[th + base].position.y = -(1 - ready) * 6;
      if (!X.still) { sail.rotation.z = -t * 0.9; waves.forEach(function (w, i) { w.position.x += dt * (0.3 + i % 3 * 0.15); if (w.position.x > 26) w.position.x = -26; }); clouds.forEach(function (c, i) { c.position.x += dt * 0.25; if (c.position.x > 34) c.position.x = -34; }); whale.forEach(function (w) { w.position.y = -2.9 + Math.sin(t * 1.2) * 0.3; }); var p = cloth.attributes.position; for (var i = 0; i < p.count; i++) p.setZ(i, Math.sin(t * 6 - p.getX(i) * 3) * 0.12 * (p.getX(i) + 0.85)); p.needsUpdate = true; }
      fans.forEach(function (f, i) { f.position.y = 0.35 + (ready - 1) * 6 + (X.still ? 0 : Math.abs(Math.sin(t * (joy ? 9 : 2) + i)) * (joy ? 0.9 : 0.08)); });
      if (fly) { var f = fly; f.u = Math.min(1, f.u + dt / f.s); var e = f.roll ? 1 - (1 - f.u) * (1 - f.u) : f.u; bx = f.a + (f.b - f.a) * e; by = f.h * 4 * f.u * (1 - f.u) + (f.down ? -Math.max(0, f.u - 0.75) * 14 : 0); if (!X.still && !f.roll) X.dot(bx, by + 0.6, 0.4, 0, 0, 0, 0.16 * os, '#ffffff', 0.5, 0); ballIn.rotation.z -= dt * (f.b > f.a ? 9 : -9); if (f.u >= 1) { fly = null; f.ok(); } } else ballIn.rotation.z += (Math.round(ballIn.rotation.z / 6.2832) * 6.2832 - ballIn.rotation.z) * k;
      ball.position.set(bx, by + 0.5 * os, 0.4); ball.scale.setScalar(os); ball.visible = mode !== 'menu' && !sunk && rise > 0.75; bsh.visible = ball.visible && by > -0.5; bsh.position.set(bx, 0.05, 0.5); bsh.scale.setScalar(os / (1 + Math.max(0, by) * 0.12));
      if (tags.b) tags.b.position.set(bx, 1.25 * os + 0.55, 0.6);
      if (swing) { swing.u += dt; var s = swing.u, an = s < 0.45 ? -1.5 * Math.sin(s / 0.45 * Math.PI / 2) : s < 0.6 ? -1.5 + (s - 0.45) / 0.15 * 1.5 : Math.min(1.5, (s - 0.6) * 7); club.rotation.z = an; if (!swing.hit && s >= 0.6) { swing.hit = true; swing.ok(); } if (s > 1.1) swing = null; } club.visible = !!swing || mode === 'putt' || mode === 'aim'; if (!swing) { club.rotation.z = X.still ? 0 : Math.sin(t * 2) * 0.04; var dr = h && h.t < now ? -1 : 1; club.position.set(bx - dr * 0.8 * os, 2.4 * os, 0.4); club.scale.set(os * dr, os, os); }
      var kt = mode === 'putt' ? bx - (h.t < now ? -1 : 1) * 2.1 * os : mode === 'menu' ? -8 : kx; if (mode === 'putt') kx = kt; var kl = Math.min(12.4, X.w * wpp / 2 - 1.1 * os); kid.position.x += (X.clamp(kt, -kl, kl) - kid.position.x) * k; kid.position.y = (ready - 1) * 6 + (joy && !X.still ? Math.abs(Math.sin(t * 9)) * 0.7 : 0); kid.position.z = -0.6; kid.scale.setScalar(os); if (pics[0]) pics[0].visible = !(joy && pics[1]); if (pics[1]) pics[1].visible = !!joy;
      up += ((pole.visible ? 1 : 0) - up) * (X.still ? 1 : 1 - Math.exp(-dt * 6)); pole.position.y = (up - 1) * 3.4; pole.scale.setScalar(os); cup.scale.setScalar(os * (0.3 + 0.7 * up));
      if (mode === 'aim' && (X.held('l') || X.held('r'))) { if (ax == null) ax = 0; else ax = X.clamp(ax + (X.held('r') ? 1 : -1) * dt * 0.22, 0, 1); pad(); } aim.visible = mode === 'aim' && ax != null; if (aim.visible) aim.position.set(-10 + 20 * ax, 0.02, 0.4), aim.scale.setScalar(os);
    }

    // ---- 札とボタン ----
    function big(u) { return C.fmt(h, u).replace(/(\d+)\/(\d+)/, '<span class="ck-f" aria-label="$2分の$1"><i>$1</i><i>$2</i></span>'); }
    var log = []; function pts() { return Array.from({ length: +S.n }, function (_, i) { return X.stars(log, i); }); }
    function hud() { X.heads(pts(), '★', '<p>' + (no + 1) + '/' + total + '</p>'); }
    function board(s) { var g = X.$('.ck-g'); if (!g) { g = document.createElement('div'); g.className = 'ck-g gf-g'; g.setAttribute('role', 'status'); X.hud.appendChild(g); } g.style.visibility = s ? '' : 'hidden'; g.innerHTML = s ? F(s) : ''; }
    var hist = [], sel = 0, keyOn = false; // 5・6さい：数えた分だけ、玉から旗のほうへ 1、2、3…の札を 1マスずつ置く
    function hops() { if (!X.small) return; clear(/^c/); for (var i = 1; i <= hist.length; i++) tag('c' + i, String(i), 44, xOf(now + i - 0.5), 1.5 * os, 0.7, '#ffffff', COL[who]); }
    function sum() { return hist.reduce(function (a, b) { return a + b; }, 0); }
    function pad() {
      var b = X.$('.ck-b'); if (!b) { b = document.createElement('div'); b.className = 'ck-b gf-b'; X.hud.appendChild(b); b.addEventListener('click', function (e) { var q = e.target.closest('button'); if (!q || q.disabled) return; if (root.Sound) root.Sound.unlock(); act(q.dataset.v); }); }
      var s = mode === 'aim' ? '<div></div><button class="go" data-v="hit"' + (ax == null ? ' disabled' : '') + '>うつ！</button>' : mode === 'putt' ? '<div>' + h.tools.map(function (q, i) { return '<button data-v="' + i + '"><b>＋</b>' + (h.kind === 'frac' ? big(1) : q[0]) + '</button>'; }).join('') + '<button class="ck-u" data-v="undo"' + (hist.length ? '' : ' disabled') + '>' + F('1つ もどす') + '</button></div><span class="gf-n" aria-label="いま ' + C.fmt(h, sum()).replace(/(\d+)\/(\d+)/, '$2分の$1') + '">' + big(sum()) + '</span><button class="go" data-v="ok"' + (hist.length ? '' : ' disabled') + '>うつ！</button>' : ''; if (b.was !== s) { b.innerHTML = s; b.was = s; } cur();
    }
    function cur() { var l = X.hud.querySelectorAll('.ck-b button'); l.forEach(function (b, i) { b.classList.toggle('mi-cur', keyOn && mode === 'putt' && i === sel); }); }
    function btn(k, on) { if (!on || X.$('.mi-ov')) return; if (mode === 'aim') { if (k === 'A' && ax != null) act('hit'); return; } if (mode !== 'putt') return; var l = X.hud.querySelectorAll('.ck-b button'); if (!keyOn) { keyOn = true; sel = 0; return cur(); } if (k === 'l' || k === 'u') sel = Math.max(0, sel - 1); if (k === 'r' || k === 'd') sel = Math.min(l.length - 1, sel + 1); cur(); if (k === 'A' && l[sel] && !l[sel].disabled) act(l[sel].dataset.v); if (k === 'B' && hist.length) act('undo'); }
    var go = null; function act(v) {
      if (X.$('.mi-ov')) return; if (mode === 'aim') { if (v === 'hit' && ax != null) { mode = 'run'; pad(); go(ax); } return; } if (mode !== 'putt') return;
      if (v === 'undo') { hist.pop(); X.tone(300, 0.08, 0.08, 'triangle'); } else if (v === 'ok') { if (!hist.length) return; mode = 'run'; pad(); return go(sum()); } else { v = h.tools[+v][1]; if (hist.length > 23) return X.tip('「1つ もどす」で もどして、大《おお》きい数《かず》の ボタンを つかってみよう'); if (sum() + v > h.N) return X.tip('コースの長《なが》さより 多《おお》くは できないよ'); hist.push(v); X.tone(520 + hist.length * 25, 0.08, 0.1, 'triangle'); } pad(); hops(); if (X.small && hist.length) X.tell(String(hist.length));
    }
    // ねらう：コースのどこをさわっても、その場所に印が来る（指を動かして直せる）
    var cv = X.$('canvas'), drag = false, ray = new T3.Raycaster(), pt = new T3.Vector2(); function point(e) { var r = cv.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 0); ray.setFromCamera(pt, cam); var o = ray.ray.origin, d = ray.ray.direction, k = (0.4 - o.z) / d.z; ax = X.clamp((o.x + d.x * k + 10) / 20, 0, 1); pad(); }
    // 5・6さい：玉から旗まで 指でなぞると、通ったマスの数だけ 札が出る
    function trace(e) { var r = cv.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 0); ray.setFromCamera(pt, cam); var o = ray.ray.origin, d = ray.ray.direction, k = (0.4 - o.z) / d.z, u = (o.x + d.x * k + 10) / 20 * h.N - now, n = X.clamp(Math.ceil(u - 0.35), 0, h.N - now); if (n === h.t - now + 1 && u < h.t - now + 0.8) n--;   // 旗の少し先で はなしても 旗まで
      if (!n || n === hist.length) return; hist = Array(n).fill(1); X.tone(520 + n * 45, 0.08, 0.1, 'triangle'); pad(); hops(); }
    function down(e) { if (X.small && mode === 'putt' && !X.$('.mi-ov')) { if (root.Sound) root.Sound.unlock(); drag = true; return trace(e); } if (mode !== 'aim' || X.$('.mi-ov')) return; if (root.Sound) root.Sound.unlock(); drag = true; point(e); X.tone(660, 0.05, 0.06, 'triangle'); } function move(e) { if (drag && mode === 'aim') point(e); else if (drag && X.small && mode === 'putt') trace(e); } function upp() { if (drag && X.small && mode === 'putt' && hist.length) { X.tell(hist.length + (told.hit ? '' : '。うつ、を おしてね')); told.hit = true; } drag = false; }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); root.addEventListener('pointerup', upp); root.addEventListener('pointercancel', upp);

    // ---- 遊びの流れ ----
    var now = 0, sunk = false; function ask(m) { mode = m; pad(); return new Promise(function (ok) { go = ok; }); }
    function hitBall() { X.noise(0.3, 0.1, 500); return new Promise(function (ok) { swing = { u: X.still ? 0.4 : 0, ok: ok }; }).then(function () { X.noise(0.09, 0.4, 1600); X.tone(240, 0.12, 0.25, 'square', 90); }); }
    function move2(x, sec, hh, roll, down) { return new Promise(function (ok) { fly = { a: bx, b: x, s: X.still ? 0.4 : sec, h: hh, u: 0, roll: roll, down: down, ok: ok }; }); }
    function mark() { if (!X.small) tag('b', C.fmt(h, now), small() ? 30 : 40, bx, 2, 0.6, '#2b2340', '#ffe14d'); }
    function flag() { var x = xOf(h.t); cup.visible = pole.visible = true; cup.position.set(x, 0.02, 0.4); pole.position.set(x, -3, 0.35); up = 0; flagTag(); }
    function flagTag() { if (!X.small) tag('t', C.fmt(h, h.t), small() ? 34 : 46, xOf(h.t), 4.0 * os + (small() ? 0.3 : 0.4), 0.3, '#ffffff', '#ff5a5a'); }
    async function sink(one) { joy = 2; X.snd('friend'); X.tone(520, 0.3, 0.14, 'sine', 180); fly = null; bx = xOf(h.t); by = 0.5; await X.wait(120); sunk = true; untag('b'); X.burst(bx, 0.6, 0.4, one ? 70 : 34, one ? 7 : 5); X.msg(one ? 'ホールインワン！<small>星《ほし》 2つ</small>' : 'カップイン！', one ? 'big' : 'ok dg', one ? 2.2 : 1.3); }
    function note(k, ok) { log.push({ q: X.mine({ k: k, z: no }, who), ok: ok }); }
    async function hole(re) {
      cup.visible = pole.visible = false; up = 0; sunk = false; bx = -10; by = 0; now = 0; ax = null; kx = -11.7; clear(/./); gap(false); noLines(); X.tip(''); await X.wait(rise < 1 ? 1100 : 150);
      ends(); hud(); if (re && re.at != null) { now = re.at; bx = xOf(now); flag(); ruler(!X.small); await X.wait(500); return putts(re.miss); }
      if (X.small) { now = h.at; bx = kx = xOf(now); ruler(false); flag(); X.snd('get'); await X.wait(700); return putts(0); }
      var hl = !h.show && helped(who); if (h.show) ruler(false); else if (hl) ruler(false, true); board('<b class="gf-t">' + big(h.t) + '</b> は どのへん？'); X.tip('だいたいで いいよ。コースを さわって、ねらう ところを きめよう'); daitai();
      var x = await ask('aim'), r = C.shot(h, x); X.tip(''); board(''); await hitBall(); X.tone(300, 1.2, 0.05, 'sine', 900); await move2(-10 + 20 * x, fl[0], fl[1]); X.noise(0.12, 0.25, 300); X.burst(bx, 0.1, 0.4, 8, 2.5, ['#ffffff', TH[th].turf]);
      await move2(xOf(r.at), fl[2], fl[3]); var pr = off[who], bt = pr.length % 2 === 1 && !prevShow && pr[pr.length - 1] - r.d >= 0.05; pr.push(r.d); prevShow = h.show || hl; if (r.in) { if (bt) better++; note('aim', true); note('putt', true); flag(); await sink(true); hud(); ruler(true); return X.wait(2400); }
      now = r.at; await X.wait(350); flag(); X.snd('get'); await X.wait(500); ruler(true); mark(); note('aim', r.near); hud(); if (r.near) joy = 1; if (bt) better++; X.msg(bt ? 'さっきより 近《ちか》い！' : r.near ? 'ナイスショット！' : 'ここだった！', r.near || bt ? 'ok dg' : 'dg', 1.3); await X.wait(1100); return putts(0);
    }
    // 2ホール続けて大きく外れたら 太い目もりを先に出し、2ホール続けて近くに打てたら消す（本人の依頼 2026-12-28）
    function helped(w) { return off[w].reduce(function (s, d) { var k = d > 0.18 ? 1 : d <= C.NEAR + 1e-9 ? -1 : 0; s.r = k && k === Math.sign(s.r) ? s.r + k : k; if (s.r > 1) s.on = true; if (s.r < -1) s.on = false; return s; }, { r: 0, on: false }).on; }
    // 「だいたいで いいよ」：はじめの1回と、8秒 手が止まった時に 声で
    function daitai() { var me = h, say = function () { if (h === me && mode === 'aim' && ax == null && !X.$('.mi-ov')) X.tell('だいたいで いいよ。コースを さわってね'); }; if (!told.dai) { told.dai = true; X.later(say, 300); } X.later(say, 8000); }
    async function putts(miss) {
      for (; ; miss++) {
        save(now, miss); gap(true, now); mark(); hist = []; sel = 0; board(X.lv(S, who) === 'k' ? '旗《はた》まで いくつ？' : '<b>' + big(now) + '</b> から <b>' + big(h.t) + '</b> まで いくつ？'); if (X.lv(S, who) === 'k') X.tip(X.small ? 'ボールから 旗《はた》まで 指《ゆび》で なぞろう' : '線《せん》の 間《あいだ》を 1つずつ 数《かぞ》えて、ボタンを おそう'); if (!miss && !told[who] && !X.small) { told[who] = true; X.tip('ボタンで 数《かず》を つくって、「うつ！」'); } if (X.small) { if (miss) X.tip('もう1回《かい》 数《かぞ》えてみよう'); } else if (miss === 1) X.tip('旗《はた》の 向《む》きへ、あと いくつかな'); if (miss === 2 && !X.small) X.tip(step()); if (miss > 2 && !X.small) X.tip('あと ' + big(Math.abs(h.t - now)) + ' だよ');
        var v = await ask('putt'), p = C.putt(h, now, v), dr = h.t > now ? 1 : -1; X.tip(''); board(''); gap(false); untag('b'); await hitBall(); var from = now;
        if (p.out) { await move2(dr * 13.6, 1.0, 0, false, true); X.noise(0.5, 0.3, 900); X.burst(dr * 13.6, -2.6, 0.4, 24, 5, ['#ffffff', '#bfeaff']); X.msg(POND[MI], 'dg', 1.1); await X.wait(800); by = 0; await move2(xOf(now), 0.01, 0); X.snd('put'); }
        else { await move2(xOf(p.to), 0.5 + Math.abs(xOf(p.to) - bx) * 0.06, 0, true); now = p.to; }
        if (!miss) note('putt', p.in); if (p.in) { await sink(false); hud(); return X.wait(1700); } if (X.small) { if (!p.out) { X.snd('put'); X.msg(p.to < h.t ? 'もう すこし 先《さき》！' : 'いきすぎ！', 'dg', 1.2); await X.wait(1000); now = from; await move2(xOf(now), 0.7, 0, true); } clear(/^c/); await X.wait(300); continue; } if (!p.out) { X.snd('put'); X.msg('おしい！', 'dg', 0.9); } await X.wait(500);
      }
    }
    // ヒント：間に きりのよい数があれば、そこで分ける
    function step() { var b = h.tools[0][1]; if (h.tools.length > 1 && Math.abs(h.t - now) % b === 0) return h.tools[0][0] + 'ずつ 数《かぞ》えてみよう'; var lo = Math.min(now, h.t), hi = Math.max(now, h.t), m = now < h.t ? (Math.floor(lo / b) + 1) * b : (Math.ceil(hi / b) - 1) * b; return h.tools.length > 1 && m > lo && m < hi ? 'まず ' + big(m) + 'まで いくつ？ そこから いくつ？' : 'コースの 線《せん》を 1つずつ 数《かぞ》えてみよう'; }
    var off = [], told = [], prevShow = false, better = 0, prev = [], cnt = [];
    function save(at, miss) { X.mark({ no: no, h: h, at: at, miss: miss, st: team.st, off: off, prev: prev, cnt: cnt, better: better, prevShow: prevShow }); }
    // 1人が 同じ長さのコースを2回つづけて打ってから 交代（1回目の答え合わせを 2回目に使えるように）
    async function game() {
      var re = X.re; X.re = null; team = X.begin(S, re && re.st); log = X.log = re ? re.log : []; off = re ? re.off : [[], [], [], []]; prev = re ? re.prev : []; cnt = re ? re.cnt : [0, 0, 0, 0]; better = re ? re.better : 0; prevShow = re ? re.prevShow : false; told = []; total = [0, 6, 8, 6, 8][team.n]; X.bgm(root.Bgm && root.Bgm.LOOP && root.Bgm.LOOP.mini ? 'mini' : 'field'); th = -1;
      for (no = re ? re.no : 0; no < total; no++) {
        who = (team.st + Math.floor(no / 2)) % team.n; mode = 'run'; pad(); board(''); if (re) h = re.h; else { h = prev[who] = X.small ? C.easy(cnt[who]++) : C.make(X.lv(S, who), cnt[who]++, prev[who]); save(null, 0); } var n = Math.floor(no / 2) % 3; if (n !== th) theme(n); if (team.n > 1) X.turn(who, 1.3); else X.msg((no + 1) + 'ホール目《め》', 'ok dg', 1.2); hud(); await hole(re); re = null;
      }
      await finish();
    }
    async function finish() {
      no = total - 1; mode = 'end'; board(''); pad(); X.$('.mi-ps').style.display = 'none'; X.hud.querySelectorAll('.pt-s').forEach(function (e) { e.style.display = 'none'; }); X.bgm('win'); joy = 9; X.burst(0, 3, 1, 70, 7); X.msg('ホールアウト！', 'big', 2); await X.wait(2300); clear(/./);
      var v = pts(); function part(w, k) { var l = log.filter(function (x) { return (x.q.w || 0) === w && x.q.k === k; }); return l.filter(function (x) { return x.ok; }).length + '／' + l.length; }
      if (await X.done({ game: 'golf', lv: S.lv, t: 'ホールアウト！', medal: v[0] > (X.small ? 4 : 8) ? '金《きん》メダル' : v[0] > (X.small ? 2 : 5) ? '銀《ぎん》メダル' : '銅《どう》メダル', v: v, u: '★', more: X.small ? '' : v.map(function (_, i) { return (v.length > 1 ? '<i class="mi-no" style="--c:' + COL[i] + '">' + (i + 1) + '</i> ' : '') + 'ねらい ' + part(i, 'aim') + '、あと いくつ ' + part(i, 'putt'); }).join('<br>') + (v.length < 2 && better > 1 ? '<br>同《おな》じコースの 2回目《かいめ》は、ねらいが 近《ちか》づいたよ！' : ''), right: v[0], total: v.length > 1 ? log.filter(function (x) { return !x.q.w; }).length : log.length, log: log })) start();
    }
    async function start() {
      mode = 'menu'; h = null; swing = null; fly = null; joy = 0; now = 0; sunk = false; clear(/./); noLines(); gap(false); cup.visible = pole.visible = false; theme(0); rise = 9; X.bgm('town');
      await X.menu('ピタッと ゴルフ', '数《かず》は どのへん？ ねらって うとう。<br>つぎは、あと いくつ？', X.rows(), S); game();
    }
    return { men: men, start: start, guide: function () { if (!X.small || mode !== 'putt' || drag) return null; if (hist.length) return { k: 'hit', el: X.$('.ck-b .go') }; var l = [], i; for (i = 0; i <= h.t - now; i++) l.push(X.px(xOf(now + i), 0.5, 0.4)); return { k: 'trace', path: l, say: 'ボールから 旗《はた》まで 指《ゆび》で なぞってね' }; }, tick: tick, S: S, btn: btn, act: act, mode: function () { return mode; }, get hole() { return h; }, get at() { return now; }, xOf: xOf, end: function () { clear(/./); noLines(); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); root.removeEventListener('pointerup', upp); root.removeEventListener('pointercancel', upp); own.forEach(function (o) { o.dispose(); }); } };
  });
})(window);
