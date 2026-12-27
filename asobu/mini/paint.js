// いろぬり広場：長方形のカードを選んで、広場にペンキ玉を投げる。「たて × よこ ＝ 広さ」を使って、相手より広くぬる。決まりは paint_core.js
(function (root) {
  'use strict';
  var ROW = { 2: 7, 5: 7, 3: 8, 4: 8, 6: 17, 7: 17, 8: 18, 9: 18 };                               // 九九の段 → js/quiz.js の段
  var WET = ['#ffb37a', '#8fbcff', '#7fdcae', '#dcaaf2'];
  root.Mini.add('paint', async function (X) {
    var T3 = X.T3, C = root.PaintCore, F = X.F, a = await Promise.all([X.load('paint'), X.load('../race/m/props.glb'), X.load('../race/m/ghost.glb'), X.load('../race/m/metal.glb'), X.load('../race/m/grass.glb'), X.load('../race/m/water.glb')]), P = a[0], R = a[1], art = X.opt.art || {};
    var S = X.team({}), COL = X.COL, team = null, sc = X.scene, cam = X.cam, mode = 'menu', G = C.make('b'), t = 0, who = 0;

    // ---- 港の広場 ----
    X.sky('#3fa9f2', '#c4ecff', '#56bfe6'); sc.fog = new T3.Fog('#c4ecff', 45, 140);
    function at(m, x, y, z, r, s) { m.position.set(x, y, z); if (r) m.rotation.y = r; if (s) m.scale.setScalar(s); return m; }
    var sea = new T3.Mesh(new T3.PlaneGeometry(400, 260), new T3.MeshBasicMaterial({ color: '#2fb4d8' })); sea.rotation.x = -Math.PI / 2; at(sea, 0, -1.9, -60); sc.add(sea);
    var glint = X.many({ g: new T3.BoxGeometry(2, 0.05, 0.18), m: new T3.Matrix4() }, Array.from({ length: 44 }, function (_, i) { var x = ((i * 37) % 60) - 30; return [x + (Math.abs(x) < 9 ? (x < 0 ? -9 : 9) : 0), -1.86, ((i * 13) % 34) - 18, 0, 0.5 + (i % 4) * 0.25]; }), new T3.MeshBasicMaterial({ color: '#a6eaf6' })); sc.add(glint); var PAVE = ['#ffd9a0', '#f7c98a', '#ffe3b5'], TILE = ['#cfd8ea', '#ffffff'];
    // 石だたみ：大きさは板に合わせる。すみに 前の人がこぼしたペンキ
    var quay = new T3.Group(), pave = new T3.InstancedMesh(new T3.BoxGeometry(1.94, 1, 1.94), new T3.MeshLambertMaterial(), 220), drops = new T3.InstancedMesh(new T3.BoxGeometry(1, 0.08, 1), new T3.MeshLambertMaterial(), 40); pave.frustumCulled = drops.frustumCulled = false; quay.add(pave, drops); sc.add(quay);
    function paving(n) { var hw = Math.ceil((n / 2 + 2.4) / 2), k = 0, m = new T3.Matrix4(), c = new T3.Color(), cs = PAVE; for (var z = -9; z <= Math.ceil((n / 2 + 1.4) / 2) && k < 220; z++) for (var x = -hw; x <= hw && k < 220; x++) { pave.setMatrixAt(k, m.makeTranslation(x * 2, -1.25, z * 2)); pave.setColorAt(k++, c.set(cs[((x * 7 + z * 5) % 3 + 3) % 3])); } pave.count = k; pave.instanceMatrix.needsUpdate = pave.instanceColor.needsUpdate = true; var q = 0; [['#ff4f9a', -n / 2 - 1.7, n / 2 - 1], ['#35d07f', n / 2 + 1.7, 0.5], ['#ffd84a', -n / 2 - 1.6, -n / 2 + 2], ['#b05ce0', n / 2 + 1.6, n / 2 - 0.4]].forEach(function (s) { [[0, 0, 0.9], [0.6, 0.3, 0.5], [-0.5, 0.5, 0.4], [0.2, -0.7, 0.35], [-0.6, -0.4, 0.25], [0.7, -0.5, 0.2]].forEach(function (p) { m.makeScale(p[2], 1, p[2]).setPosition(s[1] + p[0], -0.72, s[2] + p[1]); drops.setMatrixAt(q, m); drops.setColorAt(q++, c.set(s[0])); }); }); drops.count = q; drops.instanceMatrix.needsUpdate = drops.instanceColor.needsUpdate = true; }
    var town = new T3.Group(); town.add(at(X.mesh(P.ware1), -7.4, -0.75, 0, 0.12), at(X.mesh(P.ware2), 0, -0.75, -0.6), at(X.mesh(P.ware3), 7.4, -0.75, 0, -0.12), at(X.mesh(P.crane), 15, -0.75, -5, 2.7), X.many(P.lamp, [[-3.7, -0.75, 2.6], [3.7, -0.75, 2.6]]), X.many(R.palm, [[-12, -0.75, 1, 0, 1]])); sc.add(town);
    var sides = [X.mesh(P.crate), X.mesh(P.crate), X.mesh(P.crate)]; sides.forEach(function (m) { sc.add(m); });
    // ---- 面：ぬれないマスの 見た目（池・板のそと・岩） ----
    var farW = new T3.Group(), rocks = null, pond = new T3.InstancedMesh(new T3.BoxGeometry(1, 0.1, 1), new T3.MeshLambertMaterial({ color: '#4fc3ea' }), 40), MI = 0, MP = null; pond.frustumCulled = false; sc.add(farW, pond);
    function holes() {
      if (rocks) { sc.remove(rocks); rocks.dispose(); rocks = null; } var l = []; G.c.forEach(function (v, i) { if (v < 0) l.push([lx(i % G.n), lx(Math.floor(i / G.n))]); }); pond.count = l.length; pond.visible = !!l.length; l.forEach(function (p, i) { pond.setMatrixAt(i, M.makeTranslation(p[0], MI === 2 ? 0.03 : -0.02, p[1])); }); pond.instanceMatrix.needsUpdate = true;
      if (MI === 3 && MP) { rocks = X.many(MP.inseki, l.map(function (p, i) { return [p[0], 0, p[1], i, 0.62]; })); sc.add(rocks); }
      if (MI === 1 && MP) { rocks = X.many(MP.flower, l.filter(function (p, i) { return i % 3 === 0; }).map(function (p, i) { return [p[0] + 0.1, 0, p[1], i, 0.5]; })); sc.add(rocks); }
    }
    var yu = X.yuka(6); sc.add(yu); function yp() { var n = G.n, tall = X.w / X.h < 0.9; if (tall) yu.put(n * 0.3, -0.7, n / 2 + 1.75, 0.56 * n / 9); else yu.put(n / 2 + 2.9 * n / 9, -0.7, n / 2 - 1.6 * n / 9, 0.72 * n / 9); }   // 板のそばの 石だたみに 書いた「すること」
    async function men(m, i) {
      var D = root.Men, w = await D.set(X, m, { air: [] }, [town, sides[0], sides[1], sides[2]], 16); farW.children.slice().forEach(function (g) { farW.remove(g); g.traverse(function (o) { if (o.isInstancedMesh) o.dispose(); }); }); MI = i; MP = w && w.P;
      PAVE = w ? [w.top, w.top2, w.top] : ['#ffd9a0', '#f7c98a', '#ffe3b5']; TILE = [['#cfd8ea', '#ffffff'], ['#ffe2ec', '#ffffff'], ['#ffe9c4', '#fff8e6'], ['#bfc4e6', '#e4e6fa']][i]; sea.material.color.set(w ? w.sea : '#2fb4d8'); glint.material.color.set(w ? w.foam : '#a6eaf6'); pond.material.color.set(['#4fc3ea', '#4fc3ea', '#a9683f', '#8d92c0'][i]); D.tint(X, base, w && { any: [0, '#c9a27c', '#a9683f', '#7a7fb2'][i] });
      if (w) farW.add(D.deco(X, w.P, w, { big: [[-8.4, -0.75, 0, 0.3, 1.35], [8.6, -0.75, 0, -0.3, 1.35], [0, -0.75, -2.4, 0, 1.5]], mid: [[-4.4, -0.75, -0.8, 0, 1.15], [4.4, -0.75, -0.8, 0.5, 1.15], [-12.6, -0.75, 1.5, 0, 1.2], [12.8, -0.75, 1.5, 0, 1.2]], low: [[-5.6, -0.75, 2.2, 0, 1], [5.8, -0.75, 2.4, 0, 1], [-9.4, -0.75, 4.6, 1, 1.1], [9.6, -0.75, 4.8, 1, 1.1]], air: [[-14, 9, -20, 0, 1.2], [15, 10, -24, 0, 1.2]] })); G = fresh(); board();
    }
    // ---- 板とペンキ ----
    var base = X.mesh(P.base), NN = 144, tiles = new T3.InstancedMesh(P.tile.g, X.mat, NN), ink = new T3.InstancedMesh(P.ink.g, X.mat, NN), M = new T3.Matrix4(), Q0 = new T3.Quaternion(), v3 = new T3.Vector3(), s3 = new T3.Vector3(), col = new T3.Color(), pop = Array.from({ length: NN }, function () { return { c: 0, t: 9, d: 0 }; }), dirty = true; tiles.frustumCulled = ink.frustumCulled = false; sc.add(base, tiles, ink);
    function lx(x) { return x - (G.n - 1) / 2; }
    function board() { var n = G.n; tiles.count = ink.count = n * n; for (var i = 0; i < n * n; i++) { var x = i % n, z = Math.floor(i / n); tiles.setMatrixAt(i, G.c[i] < 0 ? M.makeScale(0, 0, 0) : M.makeTranslation(lx(x), 0, lx(z)).multiply(P.tile.m)); tiles.setColorAt(i, col.set(TILE[(x + z) % 2 ? 0 : 1])); ink.setColorAt(i, col.set('#fff')); pop[i] = { c: 0, t: 9, d: 0 }; } tiles.instanceMatrix.needsUpdate = tiles.instanceColor.needsUpdate = ink.instanceColor.needsUpdate = true; tiles.computeBoundingSphere(); base.scale.set(n, 1, n); paving(n); holes(); town.position.z = farW.position.z = -n / 2 - 6; at(sides[0], -n / 2 - 1.9, -0.75, 1.5, 0.3, 1); at(sides[1], n / 2 + 1.9, -0.75, -n / 2 + 1.5, -0.2, 1); at(sides[2], -n / 2 - 1.8, 0.45, 1.4, 0.1, 0.7); dirty = true; place2(); yp(); }
    function inks(dt) {
      var n = G.n, live = dirty; for (var i = 0; i < n * n; i++) { var p = pop[i]; if (p.d > 0) { p.d -= dt; live = true; if (p.d <= 0) { p.c = p.n; p.t = 0; ink.setColorAt(i, col.set(COL[p.c - 1])); ink.instanceColor.needsUpdate = true; if (!p.q) X.tone(300 + (p.k || 0) * 22, 0.08, 0.05, 'triangle'); } } if (p.t < 0.5) { p.t += dt; live = true; } }
      if (!live) return; dirty = false; for (i = 0; i < n * n; i++) { p = pop[i]; var s = !p.c ? 0 : p.t > 0.45 || X.still ? 1 : 1 + Math.sin(p.t / 0.45 * Math.PI * 2) * 0.35 * (1 - p.t / 0.45); M.compose(v3.set(lx(i % n), 0, lx(Math.floor(i / n))), Q0, s3.set(s, s ? s * s : 0, s)).multiply(P.ink.m); ink.setMatrixAt(i, M); } ink.instanceMatrix.needsUpdate = true;
    }
    // 置く場所の見本
    var gh = new T3.Group(), gm = new T3.MeshBasicMaterial({ color: COL[0], transparent: true, opacity: 0.55, depthWrite: false }), gp = new T3.Mesh(new T3.BoxGeometry(1, 0.14, 1), gm), gl = [0, 1, 2, 3].map(function () { return new T3.Mesh(new T3.BoxGeometry(1, 1, 1), new T3.MeshBasicMaterial({ color: '#2b2340' })); }); gh.add(gp); gl.forEach(function (m) { gh.add(m); }); sc.add(gh); gh.visible = false;

    // ---- 投げる人 ----
    var pics = await Promise.all([X.pic(art.idle, 2.1), X.pic(art.joy || art.idle, 2.1)]), kid = new T3.Group(), ppl = [2, 4, 5].map(function (k) { return X.mesh(a[k].sit); }), riv = X.mesh(a[3].sit), I4 = [0, 1, 2, 3], st = I4.map(function () { return X.mesh(P.stand); }), cans = I4.map(function () { return X.mesh(P.can); }), joy = [0, 0, 0, 0]; pics.forEach(function (p) { if (p) kid.add(p); }); ppl.concat(riv).forEach(function (m) { m.scale.setScalar(1.5); sc.add(m); }); sc.add(kid); st.concat(cans).forEach(function (m) { sc.add(m); });
    function dye(h, c) { h.traverse(function (o) { if (o.isMesh) { o.material = X.mat.clone(); o.material.color.set(c); } }); } cans.forEach(function (h, i) { dye(h, WET[i]); });
    var home = I4.map(function () { return new T3.Vector3(); }); function place2() { var np = +S.n > 1 ? +S.n : 2, z = -G.n / 2 - 1.5; I4.forEach(function (i) { var on = i < np, x = (i / (np - 1) - 0.5) * G.n * (np > 2 ? 0.86 : 0.64); home[i].set(x, 0, z); st[i].visible = cans[i].visible = on; st[i].position.set(x, -0.3, z); cans[i].position.set(x + (i ? 1 : -1) * 0.75, -0.22, z + 0.5); cans[i].scale.setScalar(0.7); }); }
    var ball = X.mesh(P.bomb), fly = null; dye(ball, COL[0]); var ballM; ball.traverse(function (o) { if (o.isMesh) ballM = o.material; }); ball.visible = false; sc.add(ball);

    // ---- カメラ ----
    var cz = null, lift = 0; function camera(dt) { cam.fov = 38; cam.updateProjectionMatrix(); var tn = Math.tan(19 * Math.PI / 180), n = G.n, low = X.h < 480, need = (n * 0.5 + (low ? 1.6 : 2.6)) / tn, wide = (n * 0.62 + 0.6) / (tn * cam.aspect), d = Math.max(need, wide), e = low ? 1 : 0.86; cz = cz == null ? d : cz + (d - cz) * (1 - Math.exp(-dt * 4)); var up = mode === 'ask' && cam.aspect >= 0.9 ? X.h * 0.2 : 0; lift += (up - lift) * (1 - Math.exp(-dt * 6)); if (lift > 1) cam.setViewOffset(X.w, X.h, 0, lift, X.w, X.h); else cam.clearViewOffset(); cam.position.set(mode === 'menu' ? Math.sin(t * 0.25) * 5 : 0, Math.sin(e) * cz, Math.cos(e) * cz); cam.lookAt(0, 0, cam.aspect < 0.9 ? 0.6 : low ? 0.3 : 0.7); }

    // ---- 1コマ ----
    function tick(dt) {
      t += dt; inks(dt); glint.position.x = Math.sin(t * 0.4) * 1.2; I4.forEach(function (i) { joy[i] = Math.max(0, joy[i] - dt); }); var hop = function (i) { return joy[i] && !X.still ? Math.abs(Math.sin(t * 9)) * 0.5 : Math.abs(Math.sin(t * 2.2 + i)) * 0.04; };
      kid.position.set(home[0].x, hop(0), home[0].z); if (pics[0]) pics[0].visible = !(joy[0] && pics[1]); if (pics[1]) pics[1].visible = !!joy[0]; ppl.forEach(function (m, i) { m.visible = i + 1 < +S.n; m.position.set(home[i + 1].x, hop(i + 1), home[i + 1].z); }); riv.visible = S.n === '1'; riv.position.set(home[1].x, hop(1), home[1].z);
      if (fly) { fly.t += dt / 0.6; var u = Math.min(1, fly.t); ball.visible = true; ball.position.lerpVectors(fly.a, fly.b, u); ball.position.y += Math.sin(u * Math.PI) * 3.4 + (1 - u) * 1.2; ball.scale.setScalar(0.8 + u * fly.s); ball.rotation.x += dt * 9; if (Math.random() < 0.6) X.dot(ball.position.x, ball.position.y, ball.position.z, 0, -0.5, 0, 0.16, COL[who], 0.4, 4); if (u === 1) { var f = fly.f; fly = null; ball.visible = false; f(); } }
      if (cur) { gh.visible = mode === 'place'; gh.position.set(lx(cur.x) + (cur.w - 1) / 2, 0.24 + Math.sin(t * 5) * 0.03, lx(cur.z) + (cur.h - 1) / 2); } else gh.visible = false; camera(dt);
    }

    // ---- カードを選んで置く ----
    function lvl() { return X.lv(S, S.n === '1' ? 0 : who); } function low() { return /[ka]/.test(lvl()); }
    var cards = [], cur = null, sel = -1, done = null;
    function shape() { var ok = G.fits(cur.x, cur.z, cur.w, cur.h, cur.any); cur.ok = ok; gp.scale.set(cur.w, 1, cur.h); gm.color.set(ok ? COL[who] : '#7b7f8c'); gm.opacity = ok ? 0.6 : 0.45; [[0, -cur.h / 2, cur.w, 0.1], [0, cur.h / 2, cur.w, 0.1], [-cur.w / 2, 0, 0.1, cur.h], [cur.w / 2, 0, 0.1, cur.h]].forEach(function (v, i) { gl[i].position.set(v[0], 0.04, v[1]); gl[i].scale.set(v[2], 0.24, v[3]); }); var b = X.$('.pt-go'); if (b) b.disabled = !ok; tip(); }
    function tip() { X.tip(cur && cur.any ? '' : !cur ? 'カードを 1枚《まい》 選《えら》ぼう。広《ひろ》くぬれるのは どれ？' : !cur.ok && !G.spots(cur.w, cur.h).length ? 'この向《む》きでは 置《お》けない。「回《まわ》す」をおそう' : !cur.ok ? '空《あ》いている所《ところ》へ 指《ゆび》で動《うご》かそう' : (low() ? '' : 'たて ' + cur.h + ' × よこ ' + cur.w + '　') + '指《ゆび》で動《うご》かせるよ'); }
    function choose(i) { if (mode !== 'card' && mode !== 'place' || cur && cur.any) return; sel = i; var k = cards[i], l = G.spots(k.b, k.a), w = k.b, h = k.a; if (!l.length) { l = G.spots(k.a, k.b); w = k.a; h = k.b; } var m = l.sort(function (p, q) { return dist(p, w, h) - dist(q, w, h); })[0]; cur = { x: m[0], z: m[1], w: w, h: h }; mode = 'place'; same(); draw(); shape(); }
    function same() { if (sel >= 0 && !cur.any) cards[sel] = { a: cur.h, b: cur.w }; }                              // カードの絵と字を、いまの向きに合わせる
    function dist(p, w, h) { return Math.abs(p[0] + w / 2 - G.n / 2) + Math.abs(p[1] + h / 2 - G.n / 2); }
    function clampCur() { cur.x = X.clamp(cur.x, 0, G.n - cur.w); cur.z = X.clamp(cur.z, 0, G.n - cur.h); shape(); }
    function spin() { if (mode !== 'place') return; var cx = cur.x + cur.w / 2, cy = cur.z + cur.h / 2, w = cur.w; cur.w = cur.h; cur.h = w; cur.x = Math.round(cx - cur.w / 2); cur.z = Math.round(cy - cur.h / 2); same(); draw(); clampCur(); }
    function paint() { if (mode !== 'place' || !cur.ok) return; var c = cur; cur = null; mode = 'throw'; X.tip(''); draw(); shoot(c); }
    // 投げて、まん中から外へ ぬれていく
    function shoot(c) {
      var tx = lx(c.x) + (c.w - 1) / 2, tz = lx(c.z) + (c.h - 1) / 2; ballM.color.set(COL[who]); X.snd('dodge'); joy[who] = 0.5; fly = { t: 0, s: Math.min(1.6, c.w * c.h * 0.06), a: home[who].clone().add(new T3.Vector3(0, 1.4, 0)), b: new T3.Vector3(tx, 0.2, tz), f: function () {
        var l = G.put(who, c.x, c.z, c.w, c.h, c.any), order = []; for (var j = 0; j < c.h; j++) for (var i = 0; i < c.w; i++) if (G.c[(c.z + j) * G.n + c.x + i] > 0) order.push({ q: (c.z + j) * G.n + c.x + i, d: Math.hypot(i - (c.w - 1) / 2, j - (c.h - 1) / 2) }); order.sort(function (p, q) { return p.d - q.d; }).forEach(function (o, k) { var p = pop[o.q]; p.n = who + 1; p.k = k; p.d = 0.01 + Math.min(k * 0.03, 0.9) * (X.still ? 0.2 : 1); });
        X.burst(tx, 0.4, tz, 34, 4.4, [COL[who], WET[who], COL[who]]); X.noise(0.3, 0.3, 420); X.tone(110, 0.25, 0.3, 'sine', 45); X.later(function () { var f = done; done = null; if (f) f(c, l); }, 700 + Math.min(order.length * 30, 900)); } };
    }

    // ---- 指・コントローラー ----
    var cv = X.$('canvas'), ray = new T3.Raycaster(), v2 = new T3.Vector2(), pid = null, off = null;
    function cell(e) { ray.setFromCamera(v2.set(e.clientX / X.w * 2 - 1, 1 - e.clientY / X.h * 2), cam); var r = ray.ray, k = -r.origin.y / r.direction.y; return k > 0 ? [r.origin.x + r.direction.x * k + G.n / 2, r.origin.z + r.direction.z * k + G.n / 2] : null; }
    function pd(e) { if (mode !== 'place' || pid != null || X.$('.mi-ov')) return; if (root.Sound) root.Sound.unlock(); var c = cell(e); if (!c) return; pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (x) {} var inn = c[0] >= cur.x && c[0] < cur.x + cur.w && c[1] >= cur.z && c[1] < cur.z + cur.h; off = inn ? [c[0] - cur.x, c[1] - cur.z] : [cur.w / 2, cur.h / 2]; pm(e); }      // 見本の上から始めたら そのまま動かし、外なら そこへ持ってくる
    function pm(e) { if (e.pointerId !== pid || mode !== 'place') return; var c = cell(e), x, z; if (!c) return; x = Math.round(c[0] - off[0]); z = Math.round(c[1] - off[1]); x = X.clamp(x, 0, G.n - cur.w); z = X.clamp(z, 0, G.n - cur.h); if (x !== cur.x || z !== cur.z) { cur.x = x; cur.z = z; shape(); X.tone(700, 0.03, 0.03, 'triangle'); } }
    function pu(e) { if (e.pointerId === pid) pid = null; }
    var EV = [['pointerdown', pd], ['pointermove', pm], ['pointerup', pu], ['pointercancel', pu]]; EV.forEach(function (x) { cv.addEventListener(x[0], x[1]); });
    function btn(k, on) { if (!on) return; if (mode === 'card') { if (k === 'l' || k === 'r') { sel = (Math.max(0, sel) + (sel < 0 ? 0 : k === 'l' ? cards.length - 1 : 1)) % cards.length; draw(); } else if (k === 'A') { if (sel < 0) { sel = 0; draw(); } else choose(sel); } return; } if (mode !== 'place') return; if (k === 'd' && !cur.any && cur.z + cur.h >= G.n) { if (!cur.any) { mode = 'card'; cur = null; draw(); tip(); } return; } if (k === 'A') return paint(); if (k === 'B') return spin(); var d = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] }[k]; if (d) { cur.x += d[0]; cur.z += d[1]; clampCur(); } }

    // ---- 表示 ----
    function rect(k) { var s = 60 / Math.max.apply(null, cards.map(function (c) { return Math.max(c.a, c.b); }).concat(4)), h = ''; for (var j = 0; j < k.a; j++) for (var i = 0; i < k.b; i++) h += '<path d="M' + (32 - k.b * s / 2 + i * s + 0.6) + ' ' + (32 - k.a * s / 2 + j * s + 0.6) + 'h' + (s - 1.2) + 'v' + (s - 1.2) + 'h-' + (s - 1.2) + 'z"/>'; return '<svg viewBox="0 0 64 64" fill="' + COL[who] + '">' + h + '</svg>'; }
    function draw() {
      var o = X.$('.pt-b'); if (!o) { o = document.createElement('div'); o.className = 'pt-b'; X.hud.appendChild(o); } var on = mode === 'card' || mode === 'place';
      o.innerHTML = !on ? '' : cur && cur.any ? '<div class="pt-sp mi-out">スペシャル！ どこでも ぬれる</div><div class="pt-act">' + go() + '</div>' : '<div class="pt-c">' + cards.map(function (k, i) { return '<button data-i2="' + i + '" class="' + (i === sel ? 'on' : '') + '">' + rect(k) + '<b>' + (lvl() === 'k' ? '' : lvl() === 'a' ? Math.max(k.a, k.b) + ' ＋ ' + Math.max(k.a, k.b) : k.a + ' × ' + k.b) + '</b></button>'; }).join('') + '</div>' + (mode === 'place' ? '<div class="pt-act"><button class="pt-r">' + F('回《まわ》す') + '</button>' + go() + '</div>' : '');
      function go() { return '<button class="go pt-go">' + F('投《な》げる') + '</button>'; }
      o.querySelectorAll('[data-i2]').forEach(function (b) { b.onclick = function () { if (root.Sound) root.Sound.unlock(); X.snd('tap'); choose(+b.dataset.i2); }; }); var r = o.querySelector('.pt-r'), g = o.querySelector('.pt-go'); if (r) r.onclick = function () { X.snd('tap'); spin(); }; if (g) g.onclick = paint;
    }
    var shown = [0, 0];
    function pips(i) { return '<em>' + Array.from({ length: G.need(i) }, function (_, k) { return '<i class="' + (k < G.power[i] ? 'f' : '') + '"></i>'; }).join('') + '</em>'; }
    function score(v) { if (v) shown = v; if (S.n !== '1') { X.who = who; X.heads(shown, function (i) { return 'マス' + pips(i); }, '<p>' + F('あと ' + Math.max(0, G.turns - G.turn) + '回《かい》') + '</p>'); return; } var o = X.$('.pt-s'); if (!o) { o = document.createElement('div'); o.className = 'pt-s'; X.hud.appendChild(o); } o.innerHTML = [0, 1].map(function (i) { return '<div class="' + (i === who ? 'on' : '') + '" style="--c:' + COL[i] + '"><span>' + F(i ? 'ライバル' : 'きみ') + '</span><b>' + shown[i] + '</b><small>マス</small>' + (i ? '' : pips(i)) + '</div>'; }).join('') + '<p>' + F('あと ' + Math.max(0, G.turns - G.turn) + '回《かい》') + '</p>'; }

    // ---- 問題 ----
    // 絵は「たての数」を よこの列の数だけならべる（式と同じ考え方）。1年の問題は 2れつ
    function dots(w, h, rows) { return '<svg class="pt-q" viewBox="0 0 ' + w * 10 + ' ' + h * 10 + '" style="max-width:' + w * 26 + 'px">' + Array.from({ length: w * h }, function (_, i) { return '<path d="M' + (i % w * 10 + 0.6) + ' ' + (Math.floor(i / w) * 10 + 0.6) + 'h8.8v8.8h-8.8z" fill="' + ((rows ? Math.floor(i / w) : i % w) % 2 ? '#ffb37a' : '#ff7a1a') + '"/>'; }).join('') + '</svg>'; }
    function ask(c) {
      var h = c.h, w = c.w, n = h * w, q, lv = lvl(), say = who === 1 && S.n === '1' ? 'ライバルがぬった。' : ''; if (h < 2 || w < 2) return null;
      if (lv === 'k') q = { step: null, k: 'm' + n, lead: say + '<span class="pt-k">' + dots(w, h) + '</span>何《なん》マス ぬれたかな？ 数《かぞ》えてみよう', q: 'なんマス ぬれた？', a: String(n), c: X.near(n, [-1, 1, -2, 2]), full: n + 'マス' };
      else if (lv === 'a') { var b = Math.max(h, w); if (Math.min(h, w) !== 2) return null; q = { step: b * 2 <= 10 ? 2 : null, k: b + '+' + b, lead: say + b + 'マスが 2れつ。全部《ぜんぶ》で何《なん》マス？', q: b + ' ＋ ' + b + ' は？', a: String(n), c: X.near(n, [-1, 1, -2, 2]), full: b + ' ＋ ' + b + ' ＝ ' + n, see: { t: 'add', n: [b, b] }, pic: dots(b, 2, true) }; }
      else if (G.lev(S.n === '1' ? 0 : who).hole && Math.random() < 0.4) q = { step: 10, k: 'd' + n + '/' + h, lead: say + n + 'マスぬれた。たては ' + h + 'マス。よこは何《なん》マス？', q: h + ' × □ ＝ ' + n + ' □は？', a: String(w), c: X.near(w, [-1, 1, -2, 2]), full: h + ' × ' + w + ' ＝ ' + n, see: { t: 'mul', n: [h, w] }, pic: dots(w, h) };
      else q = { step: ROW[h] || null, k: h + 'x' + w, lead: say + 'たて ' + h + 'マス、よこ ' + w + 'マス。何《なん》マスぬれた？', q: h + ' × ' + w + ' は？', a: String(n), c: X.near(n, [-h, h, -1, 1]), full: h + ' × ' + w + ' ＝ ' + n, see: { t: 'mul', n: [h, w] }, pic: dots(w, h) };
      q.c = q.c.map(function (v) { return v === '0' ? String(+q.a + 3) : v; }); X.mine(q, S.n === '1' ? 0 : who); q.mute = q.two || !q.step; return q;
    }

    // ---- 1ゲーム ----
    function wait() { return new Promise(function (ok) { done = function (c, l) { ok([c, l]); }; }); }
    // 答えて、正解が3つたまったら スペシャル（ライバルがぬった広さも 自分が答える）
    var log = [];
    async function quiz(c, l) {
      var q = ask(c), full = false, me = S.n === '1' ? 0 : who; if (q) { mode = 'ask'; if (await X.ask(q, log)) full = G.right(me); } score(G.count()); if (!full) { if (q && who === me) X.msg('＋' + l.length + 'マス', 'ok dg', 1); return; }
      who = me; X.snd('friend'); joy[me] = 1.6; score(); X.msg('スペシャル！<small>' + (X.small ? 'どこでも ぬれるよ' : '3 × 3 を どこでもぬれる') + '</small>', 'ok dg', 1.7); await X.wait(1500); var b = G.best(me); sel = -1; cur = { x: b[0], z: b[1], w: 3, h: 3, any: true }; mode = 'place'; draw(); shape(); await wait(); G.power[me] = 0; mode = 'ask'; draw(); score(G.count());
    }
    async function game() {
      var re = X.re, two, np, first; X.re = null; team = X.begin(S, re && re.st); two = team.n > 1; np = two ? team.n : 2; first = two ? team.st : 0; G = fresh(); board(); who = 0; log = X.log = re ? re.log : []; if (re) { G.c = re.c; G.power = re.power; G.c.forEach(function (v, i) { if (v > 0) { pop[i].c = v; ink.setColorAt(i, col.set(COL[v - 1])); } }); ink.instanceColor.needsUpdate = true; } shown = G.count(); X.bgm(root.Bgm && root.Bgm.LOOP && root.Bgm.LOOP.mini ? 'mini' : 'field');
      for (G.turn = re ? re.turn : 0; G.turn < G.turns && G.empty(); G.turn++) for (var o = re ? re.o : 0; o < np && G.empty(); o++) {
        re = null; who = (first + G.turn + o) % np; X.mark({ turn: G.turn, o: o, st: team.st, c: G.c, power: G.power });      // 先に投げる人は 1回ごとに入れかわる
        score(); cards = G.cards(who); sel = -1; cur = null;
        if (who === 1 && !two) { mode = 'cpu'; draw(); X.msg('ライバルの番《ばん》', 'dg', 0.9); await X.wait(900); var k = G.cpu(cards), w1 = wait(); mode = 'throw'; shoot({ x: k.x, z: k.z, w: k.b, h: k.a }); var rr = await w1; mode = 'ask'; await quiz(rr[0], rr[1]); await X.wait(500); continue; }
        if (two) X.turn(who, 1.1); mode = 'card'; draw(); tip(); var r = await wait(); mode = 'ask'; draw(); await quiz(r[0], r[1]);
        await X.wait(700);
      }
      await finish(two);
    }
    function fresh() { return C.make(S.lv, null, S.n === '1' ? null : Array.from({ length: +S.n }, function (_, i) { return X.lv(S, i); }), S.men); }
    async function finish(two) {
      who = 0; mode = 'end'; cur = null; draw(); X.tip(''); var n = G.count(), hi = Math.max(n[0], n[1]), lo = Math.min(n[0], n[1]); if (two) hi = Math.max.apply(null, n); score(n);
      if (!two && !low() && hi !== lo) { var dq = { step: lo > 10 && hi <= 89 && hi - lo > 10 ? 6 : null, k: hi + '-' + lo, lead: hi + 'マスと ' + lo + 'マス。ちがいは何《なん》マス？', q: hi + ' − ' + lo + ' は？', a: String(hi - lo), c: X.near(hi - lo, hi - lo > 10 ? [-10, 10, -1, 1] : [1, 2, 3]), full: hi + ' − ' + lo + ' ＝ ' + (hi - lo), see: { t: 'sub', n: [hi - lo, lo] } }; dq.mute = !dq.step; await X.ask(dq, log); }
      mode = 'menu'; X.$('.mi-ps').style.display = 'none'; X.hud.querySelectorAll('.pt-s,.pt-b').forEach(function (e) { e.style.display = 'none'; }); var win = two ? n.indexOf(hi) : n[0] === n[1] ? -1 : n[0] > n[1] ? 0 : 1; X.bgm('win'); if (win >= 0) { joy[win] = 6; X.burst(home[win].x, 3, home[win].z + 1, 60, 6); }
      var mine = log.filter(function (x) { return !x.q.two; }), bad = log.filter(function (x) { return !x.ok && !x.q.kami; }).slice(0, 3);
      if (two) { if (await X.done({ game: 'paint', lv: S.lv, v: n, u: 'マス', right: X.stars(log, 0), total: mine.length, log: log })) start(); return; }
      var h = '<div class="bw-res">' + n.map(function (v, i) { return '<div style="border-color:' + COL[i] + '"><span>' + (i ? 'ライバル' : 'きみ') + '</span><b>' + v + 'マス</b></div>'; }).join('') + '</div><p>' + X.score(log, false) + (bad.length ? '<br>もう一度《いちど》見《み》よう：' + bad.map(function (x) { return '<span style="white-space:nowrap">' + x.q.full + '</span>'; }).join('　') : '') + '</p>';
      if (await X.result(win < 0 ? '引《ひ》き分《わ》け！' : win ? 'ライバルの勝《か》ち' : 'きみの勝《か》ち！', h, { game: 'paint', lv: S.lv, score: n[0], win: win === 0, right: mine.filter(function (x) { return x.ok; }).length, total: mine.length, log: log })) start();
    }
    async function start() { mode = 'menu'; cur = null; who = 0; team = null; G = fresh(); board(); X.bgm('town'); await X.menu('いろぬり広場《ひろば》', 'カードの 形《かたち》に ぬろう。<br>広《ひろ》く ぬると 勝《か》ち。', X.rows(), S); game(); }
    return { men: men, start: start, guide: function () { if (mode === 'card') return { k: 'card', el: X.$('.pt-c button'), say: 'ぬりたい 形《かたち》を タッチしてね' }; if (mode === 'place' && cur && cur.ok) return { k: 'throw', el: X.$('.pt-go'), say: '投《な》げるを おしてね。指《ゆび》で 動《うご》かしても いいよ' }; return null; }, tick: tick, S: S, choose: choose, spin: spin, paint: paint, mode: function () { return mode; }, get core() { return G; }, get cards() { return cards; }, get cur() { return cur; }, btn: btn, pick: function () { G = fresh(); board(); }, end: function () { cam.clearViewOffset(); if (rocks) rocks.dispose(); [sea, glint, pave, drops, pond, gp].concat(gl).forEach(function (m) { m.geometry.dispose(); m.material.dispose(); }); EV.forEach(function (x) { cv.removeEventListener(x[0], x[1]); }); sc.fog = null; } };
  });
})(window);
