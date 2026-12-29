// ごろごろ 雪だるま：3Dの雪の広場で 雪玉をころがし、注文の大きさ（はば・半径）に そだてて、雪だるまを3つ作る。時間・負け・減る物は無い。注文は yuki_core.js、歩く人とスティックは ../js/aruku3d.js
(function (root) {
  'use strict';
  var FONT = '"Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif', PX = 0.0125;   // 1cm の 画面での長さ（半径＝はば×PX。1m が 人の背くらい）
  root.Mini.add('yuki', async function (X) {
    var T3 = X.T3, C = root.YukiCore, K = root.Aruku3D, F = X.F, sc = X.scene, cam = X.cam, who = X.opt.who || 'boy_fudan', clamp = X.clamp;
    function man(n) { return X.load('../aruku/w_' + n + '.glb'); }
    var a = await Promise.all([X.load('yuki'), man(who).catch(function () { return man(/^girl/.test(who) ? 'girl_fudan_layer' : 'boy_fudan'); })]), P = a[0];
    var S = X.team({}), mode = 'menu', t = 0, own = [], log = [], W = null, an = []; S.n = '1';
    function keep(o) { own.push(o); return o; }
    function at(m, x, y, z, r, s) { m.position.set(x, y, z); if (r) m.rotation.y = r; if (s) m.scale.setScalar(s); return m; }
    function anim(sec, f, end) { an.push({ t: 0, d: sec, f: f, e: end }); }
    function anims(dt) { for (var i = 0; i < an.length; i++) { var q = an[i]; q.t += dt; var u = Math.min(1, q.t / q.d); q.f(u); if (u >= 1) { an.splice(i--, 1); if (q.e) q.e(); } } }

    // ---------------- 雪の広場（北が奥。カメラの向きは いつも同じ） ----------------
    var HALF = 20, SPOT = [[-7.5, -12.5], [0, -14], [7.5, -12.5]], GATE = [9, -2.5], FIRE = [11.5, 7.5], POND = [-11.5, 3.5, 5], TREE = [[-13, -9, 1], [14, -8, 1], [-16, 11, 1.1], [4, 13.5, 0.9], [-5, 10.5, 0.8], [16.5, 1.5, 0.9]];
    // 面：g 地面の2色、tr ころがした あと、far まわり、pond 池の色、ball 玉の色、puf とびちる つぶ、fall 降る つぶ、word 言葉の おきかえ。よるの もり＝木が ふえる、すなの はま＝たき火の かわりに 水たまりで 小さくなる、わたあめ＝チョコの池で すべる
    var YM = [{ g: ['#f3f9ff', '#eaf4ff'], tr: '#d3e6f8', far: '#e6f1fc', pond: ['#9fdcff', '#c9ecff'], puf: ['#ffffff', '#dceeff'], fall: '#ffffff', word: [] },
      { g: ['#cdd6fb', '#c0caf5'], tr: '#a3b0e6', far: '#b6c0ef', pond: ['#7f9be8', '#c3d0ff'], puf: ['#ffffff', '#dceeff'], fall: '#ffffff', word: [] },
      { g: ['#ffe9b4', '#fbdfa2'], tr: '#e6c281', far: '#f6d795', pond: ['#4fc6e6', '#e9fbff'], ball: '#f6cf86', puf: ['#ffe0a0', '#f3c878'], word: [['雪玉《ゆきだま》', '砂玉《すなだま》'], ['雪《ゆき》', '砂《すな》'], ['たき火《び》の そばへ 行《い》くと', '水《みず》たまりに 入《はい》ると']] },
      { g: ['#fff1f7', '#ffe5f0'], tr: '#ffc6dc', far: '#ffe0ec', pond: ['#8a5636', '#c9966c'], ball: '#ffb0d0', puf: ['#ffd0e2', '#ffffff'], fall: '#ffc2da', word: [['雪玉《ゆきだま》', 'わたあめ'], ['雪《ゆき》だるま', 'わたあめ だるま'], ['雪《ゆき》', 'わたあめ']] }], ym = YM[0], MI = 0, FIRE0 = FIRE, wet = false, PB = {};
    function Y(s) { ym.word.forEach(function (w) { s = s.split(w[0]).join(w[1]); }); return s; }
    function bm(n) { return X.mesh(PB[n] || P[n]); }
    var cv = document.createElement('canvas'), g2 = cv.getContext('2d'), CS = 512, tx = keep(new T3.CanvasTexture(cv)), dirty = 0; cv.width = cv.height = CS; tx.colorSpace = T3.SRGBColorSpace; tx.generateMipmaps = false; tx.minFilter = T3.LinearFilter;
    function cx(v) { return (v + HALF + 2) / (HALF * 2 + 4) * CS; }
    function snow() {   // まっさらの雪。ころがした あとが 残る
      var n = 22, s = CS / n; for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) { g2.fillStyle = (i + j) & 1 ? ym.g[0] : ym.g[1]; g2.fillRect(i * s, j * s, s + 1, s + 1); }
      g2.fillStyle = ym.pond[0]; g2.beginPath(); g2.arc(cx(POND[0]), cx(POND[1]), POND[2] / (HALF * 2 + 4) * CS, 0, 7); g2.fill(); g2.strokeStyle = ym.pond[1]; g2.lineWidth = 5; g2.stroke(); g2.strokeStyle = ym.pond[1]; g2.lineWidth = 2; [[-2, -1, 1, -2.4], [-1, 2, 2.4, 0.6], [-3, 1.2, -1.6, 0.2]].forEach(function (l) { g2.beginPath(); g2.moveTo(cx(POND[0] + l[0]), cx(POND[1] + l[1])); g2.lineTo(cx(POND[0] + l[2]), cx(POND[1] + l[3])); g2.stroke(); }); tx.needsUpdate = true;
    }
    function inPond(x, z) { return Math.hypot(x - POND[0], z - POND[1]) < POND[2]; }
    function trail(x0, z0, x1, z1, r) { if (inPond(x1, z1)) return; var w = r * 1.25 / (HALF * 2 + 4) * CS * 2; g2.lineCap = 'round'; g2.lineWidth = w; g2.strokeStyle = ym.tr; g2.beginPath(); g2.moveTo(cx(x0), cx(z0)); g2.lineTo(cx(x1), cx(z1)); g2.stroke(); if (!dirty) dirty = 1; }
    var ground = new T3.Mesh(keep(new T3.PlaneGeometry(HALF * 2 + 4, HALF * 2 + 4)), keep(new T3.MeshBasicMaterial({ map: tx }))); ground.rotation.x = -Math.PI / 2; sc.add(ground);
    var far = new T3.Mesh(keep(new T3.PlaneGeometry(400, 400)), keep(new T3.MeshBasicMaterial({ color: '#e6f1fc' }))); far.rotation.x = -Math.PI / 2; far.position.y = -0.06; sc.add(far);
    var FIX = new T3.Group(), solid = [], flame = X.mesh(P.flame), i, l = [], m; sc.add(FIX);
    TREE.forEach(function (q, i) { l.push([q[0], 0, q[1], i, q[2]]); solid.push([q[0], q[1], 0.75 * q[2]]); }); for (i = 0; i < 44; i++) { var u = i / 44 * 4, e = Math.floor(u), f = (u - e) * 2 - 1, d = HALF + 2.6 + (i * 7 % 5) * 0.7, q = [[f * d, -d], [d, f * d], [-f * d, d + 3], [-d, -f * d]][e]; if (e !== 2) l.push([q[0], 0, q[1], i, 1 + (i * 3 % 4) * 0.15]); } var kiAt = l, ki = X.many(P.ki, l), nki = TREE.length; FIX.add(ki);
    l = []; for (i = 0; i < 60; i++) { u = i / 60 * 4; e = Math.floor(u); f = (u - e) * 2 - 1; d = HALF + 1; q = [[f * d, -d], [d, f * d], [-f * d, d], [-d, -f * d]][e]; l.push([q[0], -0.15, q[1], i, (1 + (i * 5 % 3) * 0.25) * (e === 2 ? 0.55 : 1)]); } var wall = X.many(P.lump2, l); FIX.add(wall);   // まわりの雪の かべ
    var fireM = at(X.mesh(P.fire), FIRE[0], 0, FIRE[1]); FIX.add(at(X.mesh(P.gate), GATE[0], 0, GATE[1]), fireM); at(flame, FIRE[0], 0, FIRE[1]); FIX.add(flame); solid.push([GATE[0] - 2.1, GATE[1], 0.3], [GATE[0] + 2.1, GATE[1], 0.3], [FIRE[0], FIRE[1], 1]); var solid0 = solid;
    var glow = X.shadow(8, 8); glow.material = keep(glow.material.clone()); glow.material.color.set('#ffb35c'); keep(glow.geometry); glow.position.set(FIRE[0], 0.03, FIRE[1]); FIX.add(glow);
    var wa = X.mesh(P.wa); sc.add(wa);
    var yu = X.yuka(7.4, { deep: 1.5 }); sc.add(yu);   // わの 手前に 書いた「すること」
    var KI2 = [[-2.6, 0.2, 0.62], [3.8, 0.6, 0.62], [8.5, 11.5, 0.6], [-9.5, -5.5, 0.62]], moreT = null;   // よるの もり：道の と中の 木（いちばん大きい玉でも 横を 通れる）
    async function men(m, i) {
      var D = root.Men, w = await D.set(X, m, {}, [ki], 0); MI = i; ym = YM[i]; wet = m.id === 'suna'; FIRE = wet ? [POND[0], POND[1]] : FIRE0; [fireM, flame, glow].forEach(function (o) { o.visible = !wet; }); if (w) glow.visible = false;
      if (moreT) { FIX.remove(moreT); moreT.traverse(function (o) { if (o.isInstancedMesh) o.dispose(); }); moreT = null; } far.material.color.set(ym.far); D.tint(X, wall, w && { any: ym.ball || '#dfe6ff' }); if (!w) FIX.add(ki);
      solid = solid0.filter(function (s) { return !wet || s[0] !== FIRE0[0]; }).concat(i === 1 ? KI2.map(function (q) { return [q[0], q[1], 0.75 * q[2]]; }) : []);
      if (w) { var l = kiAt.concat(i === 1 ? KI2.map(function (q, k) { return [q[0], 0, q[1], k, q[2]]; }) : []), o = Object.assign({}, w, { mid: i === 1 ? [['yorutree', 0.95], ['yorutree2', 0.95]] : i === 2 ? [['palm', 0.8]] : [['candytree', 0.8], ['cane', 0.8]] }); moreT = D.deco(X, w.P, o, { mid: l, low: [[17.5, 0, -14, 0, 1.4], [-17.6, 0, -13.5, 1, 1.4], [-17.8, 0, 6, 2, 1.2]], big: [[-13.5, 0, -24.5, 0.2, 1.5], [12.5, 0, -25, -0.2, 1.5]] }); FIX.add(moreT); }
      Object.keys(PB).forEach(function (k) { PB[k].g.dispose(); }); PB = {}; if (ym.ball) ['ball', 'lump', 'lump2'].forEach(function (k) { PB[k] = D.recolor(X, P[k], { any: ym.ball }); }); ball.children.slice().forEach(function (c) { ball.remove(c); }); ball.add(bm('ball')); MT[1].color.set(['#ffd98a', '#ffd98a', '#ff9d5c', '#a9e4ff'][i]); X.el.classList.toggle('yk-b', !!ym.ball); world(null);
    }

    // ---------------- 雪玉と おす人 ----------------
    var H = K.hito(T3, a[1], X.mat), doll = { x: 0, y: 0, z: 0, yaw: 0, speed: 0, on: true, airT: 0, vy: 0, lift: 0, land: 0 }, pad = null, ball = new T3.Group(), sh = X.shadow(2, 2), sh2 = X.shadow(1.5, 1.5), b = { x: 0, z: 6, vx: 0, vz: 0, cm: 20, r: 0.3, yaw: 0, hot: 0, pop: 0, on: true }, qt = new T3.Quaternion(), ax = new T3.Vector3(), look = new T3.Vector3(0, 0, 0); keep(sh.geometry); keep(sh2.geometry); H.root.scale.setScalar(1.15); ball.add(X.mesh(P.ball)); sc.add(H.root, ball, sh, sh2);
    function R(cm) { return cm * PX; }
    function fresh(x, z, cm, yaw) { b.x = x; b.z = z; b.vx = b.vz = 0; b.cm = cm; b.r = R(cm); if (yaw != null) b.yaw = yaw; b.on = true; ball.visible = true; }
    function drive(dt) {
      var on = mode === 'play' || mode === 'bonus', ix = on ? pad.x : 0, iy = on ? pad.y : 0, n = Math.hypot(ix, iy); if (n > 1) { ix /= n; iy /= n; n = 1; } if (n < 0.12) ix = iy = n = 0;
      var fast = on && pad.jump && !ready(), ice = !wet && inPond(b.x, b.z), V = (mode === 'bonus' ? 9.5 : 6.6 - b.r * 0.7) * (fast ? 1.6 : 1), k = 1 - Math.exp(-dt * (ice ? 1.1 : n ? 7 : 5)); if (n) b.yaw = K.wrap(b.yaw + K.wrap(Math.atan2(-ix, -iy) - b.yaw) * (1 - Math.exp(-dt * 9)));
      b.vx += (ix * V - b.vx) * k; b.vz += (iy * V - b.vz) * k; var x0 = b.x, z0 = b.z; b.x += b.vx * dt; b.z += b.vz * dt; b.r += (R(b.cm) - b.r) * (1 - Math.exp(-dt * 10));
      var lim = HALF - 1.6 - b.r; [['x', 'vx'], ['z', 'vz']].forEach(function (q) { if (Math.abs(b[q[0]]) > lim) { b[q[0]] = clamp(b[q[0]], -lim, lim); if (Math.abs(b[q[1]]) > 3) puff(); b[q[1]] *= -0.3; } });
      solid.concat(W.stand).forEach(function (s) { var x = b.x - s[0], z = b.z - s[1], l = Math.hypot(x, z) || 1, m = s[2] + b.r; if (l < m) { var v = b.vx * x / l + b.vz * z / l; b.x = s[0] + x / l * m; b.z = s[1] + z / l * m; if (v < 0) { b.vx -= 1.4 * v * x / l; b.vz -= 1.4 * v * z / l; if (v < -3) puff(); } } });
      var dx = b.x - x0, dz = b.z - z0, dl = Math.hypot(dx, dz); if (dl > 1e-5 && b.on) { ax.set(dz / dl, 0, -dx / dl); qt.setFromAxisAngle(ax, dl / Math.max(0.2, b.r)); ball.quaternion.premultiply(qt); trail(x0, z0, b.x, b.z, b.r); }
      b.sp = Math.hypot(b.vx, b.vz); if (fast && b.sp > 6 && !X.still && Math.random() < dt * 24) X.dot(b.x + (Math.random() - 0.5) * b.r, 0.2, b.z, (Math.random() - 0.5) * 2, 2 + Math.random() * 2, (Math.random() - 0.5) * 2, 0.16, '#ffffff', 0.5);
      b.roll = (b.roll || 0) + dl; if (b.roll > 2.4) { b.roll = 0; X.noise(0.07, 0.05, 500); }
    }
    function puff() { X.noise(0.12, 0.2, 420); X.burst(b.x, b.r, b.z, 12, 4, ym.puf); }
    function pose(dt) {
      b.pop = Math.max(0, b.pop - dt * 3); var s = b.r * (1 + (X.still ? 0 : Math.sin(b.pop * Math.PI) * 0.16)); if (b.on) { ball.position.set(b.x, s * 0.96, b.z); ball.scale.setScalar(s); } sh.visible = b.on; sh.position.set(b.x, 0.03, b.z); sh.scale.setScalar(b.r * 1.5);
      var back = b.on ? b.r + 0.5 : 1.2; doll.x = b.x + Math.sin(b.yaw) * back; doll.z = b.z + Math.cos(b.yaw) * back; doll.yaw = b.yaw; doll.speed = b.sp || 0; sh2.position.set(doll.x, 0.035, doll.z); H.tick(doll, dt, X.still); if (b.on && H.joy <= 0) { if (H.q.armR) H.q.armR.rotation.x = -1.35; if (H.q.armL) H.q.armL.rotation.x = -1.35; if (H.q.body) H.q.body.rotation.x = 0.1; }
      flame.scale.set(1 + (X.still ? 0 : Math.sin(t * 9) * 0.07), 1 + (X.still ? 0 : Math.sin(t * 13) * 0.12), 1); H.root.visible = ball.visible = mode !== 'menu'; if (!b.on && W && !W.fly) ball.visible = false; if (mode === 'menu') sh.visible = sh2.visible = false; else sh2.visible = true;
    }
    var v3 = new T3.Vector3(); function camera(dt) {
      var tall = X.w / X.h < 0.8; if (mode === 'menu') { cam.position.set(0, tall ? 24 : 17, tall ? 26 : 19); cam.lookAt(0, 0, -5); return; }
      var tx_ = b.x, tz = b.z, h = 7.8 + b.r * 1.3, d = 8.8 + b.r * 1.4; if (W.view) { tx_ = W.view[0]; tz = W.view[1] + 1; h = 6; d = 8.5; } if (tall) { h *= 1.25; d *= 1.2; } v3.set(tx_, 0.8, tz - (W.view ? 0 : 1.6)); look.lerp(v3, 1 - Math.exp(-dt * 5)); cam.position.set(look.x, look.y + h, look.z + d); cam.lookAt(look);
    }

    // ---------------- 雪のかたまり ----------------
    var COL = ['#ffffff', '#ffe2a0'], MT = [X.mat, keep(X.mat.clone())]; MT[1].color.set('#ffd98a');
    function free(x, z, r) { return Math.hypot(x - b.x, z - b.z) > 5 && !solid.some(function (s) { return Math.hypot(x - s[0], z - s[1]) < s[2] + r + 0.6; }) && Math.hypot(x - GATE[0], z - GATE[1]) > 5 && Math.hypot(x - FIRE[0], z - FIRE[1]) > 4.5 && z > -9.5 && !(wet && Math.hypot(x - POND[0], z - POND[1]) < POND[2] + 1) && !(Math.abs(x - yu.position.x) < 3.6 && Math.abs(z - yu.position.z) < 2.6) && !W.lumps.some(function (l) { return Math.hypot(x - l.x, z - l.z) < 5.6; }); }
    function lump(k, by) { var x, z, g = 0; if (by) do { var w = Math.random() * 6.3, d = 5.1 + Math.random() * 2.4; x = b.x + Math.cos(w) * d; z = b.z + Math.sin(w) * d; } while (!(Math.abs(x) < HALF - 2 && Math.abs(z) < HALF - 2 && free(x, z, 0.7)) && g++ < 200); if (!by || g > 199) do { x = (Math.random() * 2 - 1) * (HALF - 2.5); z = -9 + Math.random() * (HALF + 6.5); } while (!free(x, z, 0.7) && g++ < 300); var m = X.mesh(PB[k ? 'lump2' : 'lump'] || P[k ? 'lump2' : 'lump'], MT[k]), o = { x: x, z: z, k: k, m: m, r: k ? 0.95 : 0.65 }; at(m, x, 0, z, Math.random() * 6); m.scale.setScalar(0.01); anim(0.4, function (u) { m.scale.setScalar(Math.max(0.01, u)); }); W.g.add(m); W.lumps.push(o); }
    function gone(s) { if (s.parent) s.parent.remove(s); s.material.map.dispose(); s.material.dispose(); }
    function say3(s, x, y, z) {   // ふわっと上がる「+10cm」
      var c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 320; c.height = 110; g.font = '900 76px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 16; g.lineJoin = 'round'; g.strokeStyle = '#2b2340'; g.strokeText(s, 160, 56); g.fillStyle = '#ffd84a'; g.fillText(s, 160, 56); var tq = new T3.CanvasTexture(c); tq.colorSpace = T3.SRGBColorSpace; var q = new T3.Sprite(new T3.SpriteMaterial({ map: tq, transparent: true, depthTest: false })); q.scale.set(2.6, 0.9, 1); q.renderOrder = 9; W.g.add(q); anim(1, function (u) { q.position.set(x, y + u * 1.3, z); q.material.opacity = u < 0.6 ? 1 : (1 - u) / 0.4; }, function () { gone(q); });
    }
    function eat(o) {
      var Q = C.RULE[S.lv], d = Q.add[o.k]; W.lumps.splice(W.lumps.indexOf(o), 1); var m = o.m; anim(0.18, function (u) { m.scale.setScalar(1 - u * 0.8); m.position.x = o.x + (b.x - o.x) * u; m.position.z = o.z + (b.z - o.z) * u; m.position.y = b.r * u; }, function () { W.g.remove(m); }); X.later(function () { if (mode === 'play' && W.lumps.length < 12) lump(o.k); }, 1500); W.idle = 0;
      if (b.cm + d > 125) { X.msg('これ以上《いじょう》は くっつかないよ', 'ok dg', 1.2); return; } b.cm += d; W.n++; b.pop = 1; X.noise(0.14, 0.24, 520); X.tone(360 + b.cm * 3, 0.16, 0.12, 'triangle', 480 + b.cm * 3); X.burst(b.x, b.r, b.z, 14, 4, ym.puf);
      if (S.lv === 'k') { var n = (b.cm - Q.st) / d; say3(String(n), b.x, b.r * 2 + 0.6, b.z); X.tell(String(n)); } else say3('+' + C.len(S.lv, d), b.x, b.r * 2 + 0.6, b.z); save();
    }
    function hotAt() { return mode === 'play' && Math.hypot(b.x - FIRE[0], b.z - FIRE[1]) < (wet ? POND[2] - 0.6 : 2.3 + b.r); }
    function melt(dt) {   // たき火のそば：1だんずつ 小さくなる（作りすぎた時の やり直し）
      var Q = C.RULE[S.lv], n = hotAt(); if (!n || b.cm <= Q.st) { b.hot = 0; return; } b.hot += dt; if (Math.random() < dt * 16) X.dot(b.x + (Math.random() - 0.5) * b.r, b.r * 1.6, b.z, 0, 2, 0, 0.18, '#ffffff', 0.7, 0); if (b.hot > 1.1) { b.hot = 0.1; b.cm -= Q.cut; b.pop = 0; W.fire = 0; W.idle = 0; X.noise(0.3, 0.14, 2600); if (S.lv === 'k') { say3(String((b.cm - Q.st) / Q.cut), b.x, b.r * 2 + 0.6, b.z); X.tell(String((b.cm - Q.st) / Q.cut)); } else say3('-' + C.len(S.lv, Q.cut), b.x, b.r * 2 + 0.6, b.z); save(); }
    }

    // ---------------- 注文・ものさし ----------------
    function spot() { return SPOT[Math.floor(W.i / 2)]; }
    function ready() { var s = W && W.q && spot(); return !!s && mode === 'play' && Math.hypot(b.x - s[0], b.z - s[1]) < (W.q.part ? 3.4 : 2.1) + b.r * 0.5; }
    var BALL = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#fff" stroke="#2b2340" stroke-width="2"/></svg>';
    function man_(p) { return '<svg class="yk-s" viewBox="0 0 40 56"><circle cx="20" cy="38" r="15" fill="' + (p ? '#e6eef6' : '#ffd84a') + '" stroke="#2b2340" stroke-width="3"/><circle cx="20" cy="14" r="10" fill="' + (p ? '#ffd84a' : '#e6eef6') + '" stroke="#2b2340" stroke-width="3"/><path d="M16 13v2M24 13v2" stroke="#2b2340" stroke-width="3" stroke-linecap="round"/></svg>'; }
    function lumpI(i) { var c = ym.ball && [ym.ball, MI === 2 ? '#f67f30' : '#ab9fdc'][i]; return c ? '<svg class="yk-l" viewBox="0 0 24 24"><path d="M6 8l6-4 8 3v5l2 1v5l-7 3-6-2-6 0V12l3-1z" fill="' + c + '" stroke="#2b2340" stroke-width="1.6" stroke-linejoin="round"/><path d="M6 8l7 2 7-3M13 10v9" fill="none" stroke="#2b234066" stroke-width="1.4"/></svg>' : '<img alt="" src="' + X.dir + 'img/yuki_lump' + (i || '') + '.webp' + X.ver + '">'; }
    function card() {
      var e = X.$('.yk-m'), q = W && W.q; if (mode !== 'play' || !q) { if (e) e.remove(); return; } if (!e) { e = document.createElement('div'); e.className = 'yk-m'; X.hud.appendChild(e); } var Q = C.RULE[S.lv], s = '';
      if (q.how === 'n') { for (var i = 0; i < q.n; i++) s += lumpI(0); e.innerHTML = man_(q.part) + '<div class="n">' + s + '</div>'; return; }
      e.innerHTML = man_(q.part) + '<div><p>' + F(Y(q.text)) + '</p><small><span>' + 'はば： はじめ ' + C.len(S.lv, Q.st) + '</span>' + Q.add.map(function (d, i) { return '<span>' + lumpI(i) + '+' + C.len(S.lv, d) + '</span>'; }).join('') + '</small></div>';
    }
    // ものさしの門：くぐっている間だけ、いまの大きさを 目もりで見せる（数字は 0・50・100 だけ。自分で読む）
    function ruler() {
      var on = mode === 'play' && Math.abs(b.x - GATE[0]) < 2 && Math.abs(b.z - GATE[1]) < 1.9, e = X.$('.yk-r'); if (!on) { if (e) e.remove(); W.rk = ''; return; } var key = b.cm + '/' + W.q.a + '/' + (W.miss > 2); if (W.rk === key && e) return; W.rk = key; W.idle = 0; if (!e) { e = document.createElement('div'); e.className = 'yk-r'; X.hud.appendChild(e); X.tone(880, 0.1, 0.08, 'triangle'); }
      var w = 480, x0 = 26, s = S.lv === 'k' ? 3 : 2.86, h, i, r = b.cm * s / 2, y = 336, bt = 396, help = W.miss > 2; h = '<svg viewBox="0 0 ' + w + ' 414">';
      if (S.lv === 'k') { var g = W.q.a * s / 2, cx_ = w / 2; h += '<circle cx="' + cx_ + '" cy="' + (bt - g) + '" r="' + g + '" fill="#ffe9a8" stroke="#ff7a1a" stroke-width="6" stroke-dasharray="14 10"/><circle cx="' + cx_ + '" cy="' + (bt - r) + '" r="' + r + '" fill="#ffffffcc" stroke="#2b2340" stroke-width="5"/>'; }
      else { h += '<circle cx="' + (x0 + r) + '" cy="' + (y - r) + '" r="' + r + '" fill="#fff" stroke="#2b2340" stroke-width="5"/>' + (help ? '<path d="M' + (x0 + W.q.a * s) + ' 20V' + y + '" stroke="#ff7a1a" stroke-width="6" stroke-dasharray="12 9"/>' : '') + '<path d="M' + (x0 + r * 2) + ' ' + (y - r) + 'V' + y + '" stroke="#2b2340" stroke-width="3" stroke-dasharray="7 6"/>'; if (W.q.how === 'r') h += '<path d="M' + (x0 + r) + ' ' + (y - r) + 'H' + (x0 + r * 2) + '" stroke="#ff5a52" stroke-width="6"/><circle cx="' + (x0 + r) + '" cy="' + (y - r) + '" r="7" fill="#ff5a52"/>'; h += '<rect x="' + (x0 - 14) + '" y="' + y + '" width="' + (125 * s + 24) + '" height="68" rx="8" fill="#ffd84a" stroke="#2b2340" stroke-width="4"/>'; for (i = 0; i <= 120; i += 5) if (i % 10 === 0 || S.lv === 'b') h += '<path d="M' + (x0 + i * s) + ' ' + y + 'v' + (i % 50 === 0 ? 34 : i % 10 === 0 ? 25 : 12) + '" stroke="#2b2340" stroke-width="3"/>'; [0, 50, 100].forEach(function (v) { h += '<text x="' + (x0 + v * s) + '" y="' + (y + 58) + '" text-anchor="middle" font-size="24" font-weight="900" fill="#2b2340">' + (S.lv === 'd' ? v / 100 + (v ? 'm' : '') : v + (v ? 'cm' : '')) + '</text>'; }); }
      e.innerHTML = h + '</svg>';
    }

    // ---------------- 流れ：3人 ×（体→頭）→ さいごに 氷ブロック ----------------
    var tipT = 0; function tip(s, sec) { X.tip(Y(s)); tipT = sec || 8; }
    function lead() { if (mode === 'bonus') return Y('おまけ！ 大《おお》きな 雪玉《ゆきだま》で 氷《こおり》を ぜんぶ たおそう'); var q = W && W.q; return !q ? '' : ready() ? 'これで いいと 思《おも》ったら ボタンを おしてね' : Y(q.say); }
    function big(o, i) { var s = SPOT[i], g = new T3.Group(); g.position.set(s[0], 0, s[1]); W.g.add(g); if (o.b) { var y = R(o.b), m = at(bm('ball'), 0, y * 0.94, 0, 0.4, y), k = at(X.mesh(P.karada), 0, y * 0.94, 0, 0, y); g.add(m, k); if (o.h) { var h = R(o.h), y2 = y * 1.8 + h * 0.86; g.add(at(bm('ball'), 0, y2, 0, 1, h), at(X.mesh(P.kao), 0, y2, 0, 0, h), at(X.mesh(P['hat' + i]), 0, y2, 0, 0, h), at(X.mesh(P.muff), 0, y * 1.84, 0, 0, h * 0.95)); } } W.men[i] = { g: g }; W.stand = W.done.map(function (d, i) { return d.b ? [SPOT[i][0], SPOT[i][1], R(d.b) * 0.96] : [0, 0, -99]; }); }
    function world(re) {
      if (W) { sc.remove(W.g); W.g.traverse(function (m) { if (m.isSprite) { m.material.map.dispose(); m.material.dispose(); } }); }
      W = { g: new T3.Group(), i: re ? re.i : 0, q: re ? re.q : null, miss: re ? re.miss : 0, done: re ? re.done : [], men: [], stand: [], lumps: [], ice: [], idle: 0, n: 0, view: null, fly: false, rk: '' }; sc.add(W.g); snow(); W.done.forEach(function (d, i) { big(d, i); });
    }
    function next(re) {   // つぎの注文。雪のかたまりは 雪玉から見える所にも おく。大きな玉でも 間を通れるように はなす
      W.idle = 0; W.view = null; if (W.i >= 6) return bonus(); mode = 'play'; var n = Math.floor(W.i / 2), part = W.i % 2, s = SPOT[n], Q = C.RULE[S.lv]; if (!re) { W.miss = 0; W.q = C.order(S.lv, part, part ? W.done[n].b : 0, W.last && W.last[part]); W.last = W.last || []; W.last[part] = W.q.a; fresh(clamp(s[0] * 0.6, -6, 6), s[1] + 8.5, Q.st, Math.PI); }
      at(wa, s[0], 0, s[1]); wa.visible = true; yu.step(); yu.put(clamp(s[0] * 0.6, -6, 6), 0.03, s[1] + 3.8, 0.76); var two = Q.add.length > 1; for (var i = 0; i < 3; i++) lump(two ? i % 2 : 0, true); while (W.lumps.length < (two ? 12 : 10)) lump(two ? W.lumps.length % 2 : 0); card(); tip(W.q.say, 9); if (X.small) X.later(function () { if (mode === 'play') X.read(); }, 500); save();
    }
    function put() {   // 「できた！」
      var q = W.q, n = Math.floor(W.i / 2), s = SPOT[n]; W.idle = 0;
      if (b.cm !== q.a) { W.miss++; X.tone(240, 0.35, 0.13, 'triangle', 150); var w = b.cm < q.a ? 'もう少《すこ》し 大《おお》きいのが いいな' : 'もう少《すこ》し 小《ちい》さいのが いいな'; X.msg(w, 'ok dg', 1.8); tip(b.cm < q.a ? '雪《ゆき》の かたまりを くっつけよう' : 'たき火《び》の そばへ 行《い》くと 小《ちい》さくなるよ', 6); if (X.small) { X.tell(w); if (b.cm > q.a) W.fire = 1; } b.vz = 4; save(); return; }
      mode = 'rest'; log.push({ q: q, ok: W.miss < 1 }); X.snd('get'); X.tip(''); W.fire = 0; var x0 = b.x, z0 = b.z, r = R(q.a), y1 = q.part ? R(W.done[n].b) * 1.8 + r * 0.86 : r * 0.94, d = W.done[n] || (W.done[n] = {}); b.on = false; W.fly = true; wa.visible = false; card(); b.vx = b.vz = 0; W.view = s;
      anim(0.75, function (u) { ball.position.set(x0 + (s[0] - x0) * u, r + (y1 - r) * u + Math.sin(u * Math.PI) * 2.2, z0 + (s[1] - z0) * u); ball.scale.setScalar(r); }, function () { W.fly = false; ball.visible = false; if (q.part) d.h = q.a; else d.b = q.a; if (W.men[n]) W.g.remove(W.men[n].g); big(d, n); b.x = s[0] - 3.4; b.z = s[1] + 1.6; b.yaw = -0.8; X.noise(0.2, 0.3, 380); X.burst(s[0], y1, s[1], 34, 6); H.joy = 1.6; X.snd('friend'); X.msg(q.part ? Y('雪《ゆき》だるま できあがり！') : 'ぴったり！', 'ok dg', 1.6); W.i++; W.q = null; W.miss = 0; X.mark(state()); X.later(function () { next(); }, q.part ? 2600 : 1700); });
    }
    function state() { return { i: W.i, q: W.q, miss: W.miss, done: W.done, at: [b.x, b.z, b.cm, b.yaw] }; }
    function save() { if (mode === 'play') X.mark(state()); }
    // ---- おまけ：大きな雪玉で 氷ブロックを たおす（問題は無い。数で終わる） ----
    function bonus() {
      mode = 'bonus'; wa.visible = false; yu.step('kori'); yu.put(0, 0.03, 4); card(); W.lumps.splice(0).forEach(function (l) { W.g.remove(l.m); }); fresh(0, 9, 150, 0); W.ice = []; [[-4, 1], [4.5, 2.5], [0, -5], [-11, -5], [10.5, -7.5], [-13, 13], [9, 15]].forEach(function (c, i) { [[0, 0], [1.15, 0.2], [0.5, -1.1]].slice(0, i ? 3 : 2).forEach(function (o) { var x = c[0] + o[0], z = c[1] + o[1], m = at(X.mesh(P.ice), x, 0, z, (i % 3 - 1) * 0.3, 1.15); W.g.add(m); W.ice.push({ x: x, z: z, m: m }); }); }); tip(lead(), 6); if (X.small) X.later(function () { X.read(); }, 400); count(); X.bgm(root.Bgm && root.Bgm.LOOP && root.Bgm.LOOP.mini2 ? 'mini2' : 'mini');
    }
    function count() { var e = X.$('.yk-c'); if (mode !== 'bonus') { if (e) e.remove(); return; } if (!e) { e = document.createElement('div'); e.className = 'yk-c'; X.hud.appendChild(e); } e.textContent = 'あと ' + W.ice.length + 'こ'; }
    function smash() { W.ice.slice().forEach(function (o) { if (Math.hypot(o.x - b.x, o.z - b.z) > b.r + 0.6) return; W.ice.splice(W.ice.indexOf(o), 1); var m = o.m, dx = (o.x - b.x) * 3 + b.vx * 0.9, dz = (o.z - b.z) * 3 + b.vz * 0.9, n = 20 - W.ice.length; X.noise(0.12, 0.3, 1800); X.tone(500 + n * 30, 0.16, 0.12, 'triangle', 700 + n * 30); X.burst(o.x, 0.8, o.z, 14, 5, ['#9fe0ff', '#ffffff']); anim(0.9, function (u) { m.position.set(o.x + dx * u, Math.sin(u * Math.PI) * 3.2, o.z + dz * u); m.rotation.x = u * 7; m.rotation.z = u * 5; m.scale.setScalar(1.15 * (1 - u * u)); }, function () { W.g.remove(m); }); count(); if (!W.ice.length) finish(); }); }

    // ---- 画面の外にある物の向き ----
    var marks = {}; function edge(id, x, y, z, s, on) {
      var m = marks[id]; v3.set(x, y, z).project(cam); var out = on && (Math.abs(v3.x) > 0.95 || Math.abs(v3.y) > 0.95); if (!out) { if (m) { m.remove(); delete marks[id]; } return; }
      if (!m) { m = marks[id] = document.createElement('div'); m.className = 'so-e'; m.innerHTML = '<i></i><b>' + s + '</b>'; X.hud.appendChild(m); } var an5 = Math.atan2(x - look.x, -(z - look.z)), hw = X.w / 2 - 46, hh = X.h / 2 - 40, ux = Math.sin(an5), uy = -Math.cos(an5), f = Math.min(hw / Math.max(0.01, Math.abs(ux)), hh * (X.w < X.h ? 0.46 : 0.6) / Math.max(0.01, Math.abs(uy))); m.style.transform = 'translate(' + (X.w / 2 + ux * f) + 'px,' + (X.h / 2 + uy * f) + 'px)'; m.firstChild.style.transform = 'rotate(' + an5 + 'rad)';
    }
    function noEdges() { Object.keys(marks).forEach(function (k) { marks[k].remove(); delete marks[k]; }); }
    function pic(k) { return '<img alt="" src="' + X.dir + 'img/yuki_' + k + '.webp' + X.ver + '">'; }
    var was = false, rd = false;
    // 問題の間（js/aida.js）：雪が くっつく途中と、わの中（ボタンを押すところ）・ものさしの門・たき火や池の中では 出さない。そこに 15秒より長く 何もしないで いる時は 出す（ずっと来ない所を 作らない）
    var AI = X.opt.aida ? X.opt.aida('yuki') : null;
    //  宝箱の子が走って来る地面（雪の広場は平ら）。雪玉・かたまり・木・池は よける
    var yb = { T3: T3, scene: sc, cam: cam, p: { get x() { return doll.x; }, get z() { return doll.z; }, y: 0, on: true, under: function () { return 0; }, free: function (x, y, z) { return Math.abs(x) < HALF - 1 && Math.abs(z) < HALF - 1 && Math.hypot(x - b.x, z - b.z) > b.r + 0.9 && !(wet && Math.hypot(x - POND[0], z - POND[1]) < POND[2] + 0.4) && !solid.concat(W.stand).some(function (s) { return Math.hypot(x - s[0], z - s[1]) < s[2] + 0.6; }) && !W.lumps.some(function (l) { return Math.hypot(x - l.x, z - l.z) < l.r + 0.7; }); } } };
    if (AI) AI.basho = function () { return W && b.on ? (yb.w = W, yb) : null; };
    function rest() { return (mode === 'play' || mode === 'bonus') && !!W && b.on && !W.fly && !an.length && !X.$('.mi-ov') && (W.idle > 15 || !(hotAt() || ready() || X.$('.yk-r'))); }
    function tick(dt) {
      if (AI && (mode === 'play' || mode === 'bonus') && AI.tick(dt, rest(), !!X.$('.mi-ov'), b.on && !W.fly && !an.length)) return; t += dt; anims(dt); if (tipT > 0 && (tipT -= dt) <= 0) X.tip(''); if (!W) return; if (mode === 'menu') { pose(dt); camera(dt); return; } pad.tick(dt); var jp = pad.jump, hit = jp && !was; was = jp;
      if (b.on) drive(dt); else { b.sp = 0; }
      if (mode === 'play') {
        W.lumps.slice().forEach(function (o) { if (Math.hypot(o.x - b.x, o.z - b.z) < b.r * 0.75 + o.r) eat(o); }); melt(dt); ruler(); W.idle += dt; var s = spot(), now = ready(); wa.scale.setScalar(X.still ? 1 : 1 + Math.sin(t * 4) * 0.04 + (now ? 0.08 : 0)); if (now !== rd) { rd = now; X.el.classList.toggle('yk-go', now); jb.innerHTML = now ? OK : GO; if (now && !W.q.told) { W.q.told = 1; tip(lead(), 4); } } if (hit && now) put();
        if (mode === 'play') { edge('wa', s[0], 0.5, s[1], pic('man'), true); edge('gate', GATE[0], 1, GATE[1], pic('gate'), true); edge('fire', FIRE[0], 0.5, FIRE[1], wet ? '💧' : pic('fire'), b.cm > C.RULE[S.lv].st); }
      } else { if (rd) { rd = false; X.el.classList.remove('yk-go'); jb.innerHTML = GO; } if (X.$('.yk-r')) X.$('.yk-r').remove(); noEdges(); }
      if (mode === 'bonus') { smash(); if (mode === 'bonus' && W.ice.length < 7) { var o = W.ice.slice().sort(function (p, q) { return Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z); })[0]; edge('ice', o.x, 0.5, o.z, pic('ice'), true); } }
      if (dirty) { dirty += dt; if (dirty > 1.3) { dirty = 0; tx.needsUpdate = true; } } if (mode === 'end' && !X.still && Math.random() < dt * 5) { var z = SPOT[Math.floor(Math.random() * 3)]; X.burst(z[0], 4, z[1], 8, 5); }
      if (ym.fall && !X.still && Math.random() < dt * 9) X.dot(look.x + (Math.random() - 0.5) * 22, 8, look.z + (Math.random() - 0.5) * 16, 0.4, -2.2, 0, 0.11, ym.fall, 3.4, 0); pose(dt); camera(dt);
    }
    function play() { var re = X.re; X.re = null; X.begin(S, 0); log = X.log = re ? re.log : []; an = []; world(re); pad.show(true); X.bgm('field'); X.msg(re ? 'つづきから！' : 'スタート！', 'ok dg', 1.2); if (re && re.q) { fresh(re.at[0], re.at[1], re.at[2], re.at[3]); look.set(b.x, 0, b.z); next(true); } else { look.set(0, 0, -4); next(); } }
    async function finish() {
      if (mode === 'end') return; mode = 'end'; X.tip(''); count(); noEdges(); X.$('.mi-ps').style.display = 'none'; pad.show(false); X.bgm('win'); b.on = false; ball.visible = false; W.view = [0, -10.5]; b.x = 0; b.z = -7.5; b.yaw = Math.PI; H.joy = 99; X.msg(Y('雪《ゆき》だるま 3つ かんせい！'), 'big', 2.4); await X.wait(3200); var ok = log.filter(function (x) { return x.ok; }).length;
      if (await X.result(Y('ごろごろ 雪《ゆき》だるま 大《だい》せいこう！'), '<div class="bw-res"><div><span>' + F(Y('作《つく》った 雪《ゆき》だるま')) + '</span><b>3</b></div><div><span>' + F(Y('一度《いちど》で ぴったりだった 雪玉《ゆきだま》')) + '</span><b>' + ok + ' / 6</b></div></div><p>' + F('もう一度《いちど》 遊《あそ》ぶと、注文《ちゅうもん》が かわるよ') + '</p>', { game: 'yuki', lv: S.lv, score: ok, right: ok, total: 6, log: log })) start();
    }
    async function start() { mode = 'menu'; if (pad) pad.show(false); an = []; noEdges(); card(); if (!MI) { X.sky('#7fbdf0', '#d9efff', '#f2f9ff'); sc.fog = new T3.Fog('#dcefff', 34, 90); } world(null); H.joy = 0; wa.visible = false; big({ b: 90, h: 55 }, 1); W.stand = []; X.bgm('town'); await X.menu('ごろごろ 雪《ゆき》だるま', '雪玉《ゆきだま》を ころがして 大《おお》きくして、注文《ちゅうもん》どおりの 雪《ゆき》だるまを 作《つく》ろう。<br>大《おお》きすぎたら、たき火《び》の そばで 小《ちい》さく できるよ。', [], S); play(); }
    X.el.classList.add('mi-sm', 'mi-yk'); pad = K.pad(X.el, { on: function () { return mode !== 'menu' && mode !== 'end' && !X.$('.mi-ov'); }, act: false }); pad.el.style.zIndex = 0; pad.show(false);
    var jb = pad.el.querySelector('.ar-j'), GO = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5l7 7-7 7M12 5l7 7-7 7"/></svg><b>はやく</b>', OK = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13l5 5L20 6"/></svg><b>できた</b>'; jb.innerHTML = GO;
    function size() { cam.fov = X.w / X.h < 0.8 ? 56 : 46; cam.updateProjectionMatrix(); } size();
    var rolled = 0; function hand() {   // 5・6さい の指の手本：ころがし方→ボタン。いくつ くっつけるかは 教えない
      if (!X.small || mode !== 'play') return null; var c0 = function (id, x, z) { if (marks[id]) { var m = marks[id].getBoundingClientRect(), e = X.el.getBoundingClientRect(); return [m.left - e.left, m.top - e.top]; } return X.px(x, 0.6, z); }; if (W.fire) return { k: 'fire', at: c0('fire', FIRE[0], FIRE[1]), say: Y('たき火《び》の そばへ 行《い》くと 小《ちい》さくなるよ') }; if (ready() && W.n) return { k: 'ok', el: jb, say: 'できたら この ボタン', late: true }; if (Math.abs(pad.x) + Math.abs(pad.y) > 0.2) rolled++; if (rolled < 25) { if (pad.dp) return { k: 'roll', el: pad.el.querySelector('.ar-s [data-d=u]'), say: 'やじるしを おしつづけると ころがるよ' }; var r = pad.el.querySelector('.ar-s').getBoundingClientRect(), c = pad.el.getBoundingClientRect(), x = r.left - c.left + r.width / 2, y = r.top - c.top + r.height / 2; return { k: 'roll', path: [[x, y + r.width * 0.4], [x + r.width * 0.4, y], [x, y - r.width * 0.4]], say: 'ここを 指《ゆび》で うごかすと ころがるよ' }; } if (W.n && W.idle > 7) { var s = spot(); return { k: 'wa', at: c0('wa', s[0], s[1]), say: 'できたら わの 中《なか》へ もっていこう', late: true }; } return null;
    }
    return { men: men, start: start, guide: hand, tick: tick, S: S, size: size, say: lead, btn: function () {}, mode: function () { return mode; }, part: function (l) { return l.filter(function (x) { return x.ok; }).length; }, get b() { return b; }, get W() { return W; }, pad: pad, ready: ready, put: put, big: big, GATE: GATE, get FIRE() { return FIRE; }, SPOT: SPOT,
      end: function () { if (AI) AI.end(); sc.fog = null; noEdges(); pad.close(); X.el.classList.remove('mi-sm', 'mi-yk', 'yk-go', 'yk-b'); Object.keys(PB).forEach(function (k) { PB[k].g.dispose(); }); own.forEach(function (o) { o.dispose(); }); } };
  });
})(window);
