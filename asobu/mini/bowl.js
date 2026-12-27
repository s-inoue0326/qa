// ブロック ボウリング：ボールをはらって投げ、倒れたピンの数で計算する。計算（物理）は bowl_core.js、数字の決まりは下の S と PT
(function (root) {
  'use strict';
  var FRS = [0, 5, 4, 3, 3], STRIKE = 20, SPARE = 10, PT = { k: [1], a: [1], b: [2, 3, 4, 5], c: [2, 3, 4, 5, 6, 7, 8, 9], d: [11, 12, 13, 14, 15, 16, 17, 18, 19] };   // 1本の点（学年ごと）。FRS＝人数ごとの 1人の回数
  // 2人から：学年がちがっても 同じ点数で くらべられるように「倒れた本数＋ストライク5・スペア3＋問題に合うと3」
  var TM = { strike: 5, spare: 3, quiz: 3 };
  var ROW = { 2: 7, 5: 7, 3: 8, 4: 8, 6: 17, 7: 17, 8: 18, 9: 18 };                                                                                       // 九九の段 → js/quiz.js の段
  function hon(n) { var d = n % 10; return n + '本《' + (n && (d === 0 || d === 1 || d === 6 || d === 8) ? 'ぽん' : d === 3 ? 'ぼん' : 'ほん') + '》'; }   // 1本《ぽん》・3本《ぼん》の読み分け
  root.Mini.add('bowl', async function (X) {
    var T3 = X.T3, C = root.BowlCore, B = C.B, F = X.F, core = C.make(root.CANNON), a = await Promise.all([X.load('bowl'), X.load('../race/m/props.glb')].concat(['ghost', 'grass', 'ice', 'metal', 'water'].map(function (n) { return X.load('../race/m/' + n + '.glb'); }))), P = a[0], R = a[1], art = X.opt.art || {};
    var S = X.team({ wall: '1' }), team = null, FR = 5, sc = X.scene, cam = X.cam, mode = 'menu', t = 0, slow = 1;

    // ---- 場所 ----
    X.sky('#43a8f0', '#c9efff', '#3fb3e6'); sc.fog = new T3.Fog('#c9efff', 70, 190);
    var sea = new T3.Mesh(new T3.PlaneGeometry(700, 500), new T3.MeshBasicMaterial({ color: '#3fb3e6' })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -2.3, -120); sc.add(sea);
    var waves = X.many({ g: new T3.BoxGeometry(3, 0.05, 0.25), m: new T3.Matrix4() }, Array.from({ length: 46 }, function (_, i) { return [((i * 37) % 120) - 60, -2.24, -((i * 53) % 130) + 10, 0, 0.6 + (i % 4) * 0.3]; }), new T3.MeshBasicMaterial({ color: '#a8e4fa' })); sc.add(waves);
    var lane = X.mesh(P.lane), landG = X.mesh(P.land), base = new T3.Group(); base.add(X.mesh(P.whale)); sc.add(lane, landG, base); var bump = X.mesh(P.bump); sc.add(bump);
    base.add(X.many(R.palm, [[-8.6, -0.3, -4, 0.4, 1], [9.2, -0.3, -9, 2.6, 1.1], [-10, -0.3, -25, 1.2, 1.2], [10.5, -0.3, -27, 4, 1.05]]), X.many(R.tree, [[-10.4, -0.3, -15, 0, 0.9], [11, -0.3, -18, 1, 1]]), X.many(R.bush, [[-5.2, -0.25, -11, 0, 0.8], [8.6, -0.25, -17.5, 1, 0.8], [5.2, -0.25, -3.4, 2, 0.7]]), X.many(R.cloud, [[-34, 24, -95, 0, 1.3], [26, 31, -110, 0, 1.6], [60, 20, -120, 0, 1.4]]));
    var balloon = X.mesh(R.balloon); balloon.position.set(24, 11, -62); balloon.scale.setScalar(0.8); base.add(balloon);
    var fans = a.slice(2).map(function (g, i) { var m = X.mesh(g.far), h = new T3.Group(), s = i % 2 ? 1 : -1; m.scale.setScalar(1.9); h.add(m); h.position.set(s * (4.9 + (i % 3) * 0.5), -0.2, -6.5 - i * 5); h.rotation.y = -s * 0.95; sc.add(h, place(X.shadow(2.6, 2.6), h.position.x, -0.17, h.position.z)); return h; });
    function place(m, x, y, z) { m.position.set(x, y, z); return m; }
    var pins = core.pins.map(function () { var m = X.mesh(P.pin); sc.add(m); return m; }), pinSh = core.pins.map(function (b, i) { var m = place(X.shadow(1, 1), B.spots[i][0], 0.012, B.spots[i][1]); sc.add(m); return m; });
    var own = []; function tint(i) { var m = X.mat.clone(); m.vertexColors = false; m.color.set(X.COL[i]); own.push(m); return m; }
    var BM = { p0: X.mesh(P.ball), m0: X.mesh(P.ball, tint(0)), m1: X.mesh(P.ball, tint(1)), m2: X.mesh(P.ball, tint(2)), m3: X.mesh(P.ball, tint(3)), x: X.mesh(P.ballx) }, ball = new T3.Group(), ballSh = X.shadow(2, 2); Object.keys(BM).forEach(function (k) { ball.add(BM[k]); }); sc.add(ball, ballSh); var bar = X.mesh(P.bar); sc.add(bar); bar.visible = false; bar.position.set(0, 6, B.head + 1.6);
    // ねらいの線
    var gc = document.createElement('canvas'); gc.width = 32; gc.height = 256; (function (x) { for (var i = 0; i < 5; i++) { x.globalAlpha = 1 - i * 0.12; x.fillStyle = '#ffffff'; x.strokeStyle = '#ff2e88'; x.lineWidth = 3; x.beginPath(); var y = 236 - i * 50; x.moveTo(2, y); x.lineTo(16, y - 24); x.lineTo(30, y); x.lineTo(30, y + 12); x.lineTo(16, y - 12); x.lineTo(2, y + 12); x.closePath(); x.fill(); x.stroke(); } })(gc.getContext('2d'));
    var guide = new T3.Mesh(new T3.PlaneGeometry(0.95, 13), new T3.MeshBasicMaterial({ map: new T3.CanvasTexture(gc), transparent: true, depthWrite: false })); guide.geometry.rotateX(-Math.PI / 2); guide.geometry.translate(0, 0, -7.6); sc.add(guide); guide.visible = false;
    var me = [null, null], pics = await Promise.all([X.pic(art.idle, 3.5), X.pic(art.joy || art.idle, 3.5)]), kidSh = place(X.shadow(2.2, 1.5), -4, 0.02, 1.7); pics.forEach(function (p) { if (p) { p.position.set(-4, 0, 1.7); sc.add(p); } }); sc.add(kidSh);
    var pals = [2, 3, 6].map(function (k) { var m = X.mesh(a[k].sit); m.scale.setScalar(2.3); m.position.set(-4, 0, 1.7); m.rotation.y = 0.7; sc.add(m); return m; });   // 2〜4人目
    function show(p, joy) { if (pics[0]) pics[0].visible = p === 0 && !joy; if (pics[1]) pics[1].visible = p === 0 && !!joy; pals.forEach(function (m, i) { m.visible = p === i + 1; }); }

    // ---- 面：景色・レーンの色・ピンの ならび（bowl_core の MEN） ----
    var AT = { main: [[0, -2.5, -47, 0, 2.2]], big: [[-17, -2.4, -46, 0.5, 1.5], [18, -2.4, -50, -0.4, 1.5]], mid: [[-8.8, -0.3, -5, 0.4, 0.9], [9.4, -0.3, -9, -0.6, 0.9], [-10, -0.3, -15.5, 0.5, 0.9], [10.8, -0.3, -18.5, -0.3, 0.9], [-10.4, -0.3, -26, 0.3, 1], [10.6, -0.3, -28, -0.4, 1]], low: [[-5.6, -0.25, -11, 0, 0.8], [8.4, -0.25, -14, 1, 0.8], [5.6, -0.25, -3.4, 2, 0.7]], air: [[-34, 22, -95, 0.3, 1.3], [28, 25, -100, 0, 1.5], [6, 33, -110, 0, 2], [58, 18, -110, 0, 1.3]] };
    var LANE = { yuki: '#bfe4ff', okashi: '#ffc4a0', uchu: '#8f86e0' };
    var yu = X.yuka(4.2, { deep: 2.3 }).put(0, 0.05, -4.4); sc.add(yu);   // レーンに 書いた「すること」
    async function men(m, i) { var w = await root.Men.set(X, m, AT, [base], 26); core.men(i); root.Men.tint(X, lane, w && { brown: LANE[m.w] }); root.Men.tint(X, landG, w && { green: w.top, brown: w.side }); sea.material.color.set(w ? w.sea : '#3fb3e6'); waves.material.color.set(w ? w.foam : '#a8e4fa'); }

    // ---- カメラ ----
    var CV = { p: new T3.Vector3(0, 4.6, 9.5), l: new T3.Vector3(0, 0.6, -14) }, cp = CV.p.clone(), cl = CV.l.clone();
    function camera(dt) {
      var tall = cam.aspect < 0.9, z = core.ball.position.z, p, l; cam.fov = tall ? 56 : cam.aspect < 1.5 ? 44 : 38; cam.updateProjectionMatrix();
      if (mode === 'menu') { p = [Math.sin(t * 0.22) * 9, 6.5, -17]; l = [0, 1.8, -36]; }
      else if (mode === 'roll' || mode === 'after') { var f = X.clamp(z + 9.5, B.head + 9.6, 11); p = [core.ball.position.x * 0.3, 4.3 + (11 - f) * 0.012, f]; l = [0, 0.7, Math.min(z - 12, B.head)]; if (mode === 'after' || f < B.head + 10) { p = [0, 4.7, B.head + 10.2]; l = [0, 1.35, B.head - 1.5]; } }
      else { p = [0, tall ? 6 : 4.9, tall ? 13 : 10.6]; l = [0, tall ? 0.7 : -0.4, tall ? -9 : -13]; }
      var k = 1 - Math.exp(-dt * (mode === 'menu' ? 3 : 6)); cp.lerp(new T3.Vector3(p[0], p[1], p[2]), k); cl.lerp(new T3.Vector3(l[0], l[1], l[2]), k); cam.position.copy(cp); cam.lookAt(cl);
    }

    // ---- 1コマ ----
    var aim = { ang: 0, on: false, sway: false, sw: 0 }, sweep = null, cheer = 0, rolling = null;
    function tick(dt) {
      t += dt; waves.position.x = Math.sin(t * 0.3) * 1.5; balloon.position.y = 11 + Math.sin(t * 0.5) * 0.8; cheer = Math.max(0, cheer - dt); fans.concat(pals).forEach(function (f, i) { f.position.y = (i < fans.length ? -0.2 : 0) + Math.abs(Math.sin(t * (cheer ? 9 : 2.2) + i)) * (X.still ? 0 : cheer ? 0.9 : 0.08); });
      if (mode === 'aim') { var mv = (X.held('r') ? 1 : 0) - (X.held('l') ? 1 : 0); if (mv && !aim.sway) core.place(core.x + mv * dt * 2.6); if (aim.sway) { aim.sw += dt; aim.ang = Math.sin(aim.sw * 2.1) * B.ang * 0.8; } }
      if (mode === 'roll') { var h = core.hits.length; core.step(dt * (slow = core.hit && !X.still && core.t - core.th < 0.55 ? 0.42 : 1)); sound(h); if (core.state === 'done') { mode = 'after'; hush(); rolled(); } }
      core.pins.forEach(function (b, i) { if (sweep && sweep.own) return; var m = pins[i]; m.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w); m.position.set(0, -b.c, 0).applyQuaternion(m.quaternion).add(b.position); m.visible = b.position.y > -8; pinSh[i].visible = core.up[i] && b.position.y > 0 && Math.abs(b.position.x - B.spots[i][0]) + Math.abs(b.position.z - B.spots[i][1]) < 0.35 && !core.down(b); });
      if (sweep) { sweeping(dt); pinSh.forEach(function (m) { m.visible = false; }); } var q = core.ball; ball.position.copy(q.position); ball.quaternion.copy(q.quaternion); ball.scale.setScalar(core.size); ball.visible = q.position.z > B.end + 0.5 && mode !== 'menu' && !sweep; ballSh.position.set(q.position.x, q.position.y < core.size * 0.7 ? -0.5 : 0.015, q.position.z); ballSh.visible = ball.visible; ballSh.scale.setScalar(core.size / 0.58);
      if (ball.visible && core.size > B.r && Math.random() < 0.5) X.dot(q.position.x + (Math.random() - 0.5), q.position.y + Math.random() * 0.8, q.position.z + 0.6, 0, 1, 1, 0.13, '#ffe25a', 0.5, 0);
      guide.visible = mode === 'aim' && aim.on; if (guide.visible) { guide.position.set(core.x, 0.04, 1.2); guide.rotation.y = -aim.ang * 1.0; } camera(dt);
    }
    // 倒れたピンを板で片づけ、残ったピンは持ち上げてから元の場所へ
    function sweeping(dt) {
      var s = sweep, z0 = B.head + 1.6, z1 = B.end - 0.4; s.t += dt; var u = s.t; if (!s.own) { s.own = true; core.pins.forEach(function (b, i) { pins[i].y0 = pins[i].position.y; pins[i].z0 = pins[i].position.z; }); }
      var lift = X.clamp((u - 0.1) / 0.4, 0, 1), down = X.clamp((u - 1.5) / 0.45, 0, 1), dz = X.clamp((u - 0.55) / 0.7, 0, 1); bar.position.y = 5.5 * (1 - X.clamp(u / 0.3, 0, 1)) + 5.5 * X.clamp((u - 1.3) / 0.3, 0, 1); bar.position.z = z0 + (z1 - z0) * dz; bar.visible = bar.position.y < 5;
      pins.forEach(function (m, i) { var y = 3.7 * (lift - down); if (core.up[i]) { m.visible = true; m.quaternion.set(0, 0, 0, 1); m.position.set(B.spots[i][0], y, B.spots[i][1]); } else if (s.all) { m.visible = u > 1.3; if (u > 1.3) { m.quaternion.set(0, 0, 0, 1); m.position.set(B.spots[i][0], 3.7 * (1 - down), B.spots[i][1]); } else if (pins[i].position.z > bar.position.z - 0.3) m.position.z = bar.position.z - 0.3; } else if (m.position.z > bar.position.z - 0.3) { m.position.z = bar.position.z - 0.3; if (m.position.z < B.end + 0.5) m.visible = false; } });
      if (s.hold && u > 1.45) { s.t = 1.45; if (s.half) { s.half(); s.half = null; } }                                                  // 残りを上に隠したまま、問題を待つ
      if (u > 2) { sweep = null; bar.visible = false; core.rack(!s.all); s.ok(); }
    }
    function clean(all) { return new Promise(function (ok) { X.tone(180, 0.5, 0.05, 'square', 90); sweep = { t: 0, all: all, ok: ok }; }); }
    // 1回目のあと：倒れたピンを片づけ、残りは上に隠す → 問題 → 残りが下りてきて、答えを目で確かめられる
    function clear1() { return new Promise(function (ok) { X.tone(180, 0.5, 0.05, 'square', 90); sweep = { t: 0, hold: true, half: ok, ok: function () {} }; }); }
    function lower() { return new Promise(function (ok) { sweep.hold = false; sweep.ok = ok; }); }

    // ---- 音：転がる音は 速さで変え、ピンは当たった強さで変える ----
    function sound(h) { var c = X.ctx(); if (!c) return; if (!rolling) { var s = c.createBufferSource(), n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0), v = 0; for (var i = 0; i < d.length; i++) { v = v * 0.96 + (Math.random() * 2 - 1) * 0.2; d[i] = v; } s.buffer = n; s.loop = true; var g = c.createGain(); g.gain.value = 0; s.connect(g); g.connect(c.destination); s.start(); rolling = { s: s, g: g }; } rolling.g.gain.setTargetAtTime(core.hit ? 0.04 : 0.32, c.currentTime, 0.06); core.hits.slice(h, h + 5).forEach(function (x) { var v = Math.min(1, x[0] / 16); X.noise(0.07, 0.35 * v + 0.05, 1500 + Math.random() * 900); X.tone(620 + Math.random() * 380, 0.09, 0.16 * v + 0.02, 'triangle', 300); if (x[4]) X.tone(130, 0.25, 0.3, 'sine', 55); }); }
    function hush() { if (rolling) { try { rolling.s.stop(); } catch (e) {} rolling = null; } }

    // ---- 投げる：指で前（上）へはじくだけ。向き＝方向、速さ＝勢い。弱くても必ず前へ転がる。横へすべらせると 玉の場所が動く（知らなくても遊べる） ----
    var cv = X.$('canvas'), pid = null, tr = [], x0 = 0, slid = false, sx = 0, throwOk = null;
    function world(e) { var h = Math.tan(cam.fov * Math.PI / 360) * cp.distanceTo(new T3.Vector3(0, 0.6, 1.2)); return (e.clientX / X.w * 2 - 1) * h * cam.aspect; }
    function pd(e) { if (mode !== 'aim' || pid != null || X.$('.mi-ov')) return; if (root.Sound) root.Sound.unlock(); pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (x) {} aim.sway = false; aim.ang = 0; aim.on = false; tr = [[e.clientX, e.clientY, e.timeStamp]]; x0 = core.x - world(e); slid = false; sx = e.clientX; }
    function pm(e) {
      if (e.pointerId !== pid || mode !== 'aim') return; tr.push([e.clientX, e.clientY, e.timeStamp]); var o = tr.o || tr[0]; if (!tr.o && (e.clientY > o[1] || Math.abs(e.clientX - o[0]) > Math.abs(e.clientY - o[1]) * 1.2)) { tr[0] = [e.clientX, e.clientY, e.timeStamp]; tr.length = 1; if (Math.abs(e.clientX - sx) > 14) slid = true; core.place(world(e) + x0); return; }
      var up = o[1] - e.clientY; if (!tr.o && up > 6) { tr.o = tr[0]; } if (tr.o) { aim.on = up > 10; aim.ang = X.clamp(Math.atan2(e.clientX - o[0], Math.max(20, up)) * 0.22, -B.ang, B.ang); if (up < -20) { tr = [[e.clientX, e.clientY, e.timeStamp]]; x0 = core.x - world(e); aim.on = false; } }
    }
    function pu(e) {
      if (e.pointerId !== pid) return; pid = null; if (mode !== 'aim') return; if (e.type === 'pointerup') tr.push([e.clientX, e.clientY, e.timeStamp]); var o = tr.o || tr[0], n = tr.length, z = tr[n - 1]; aim.on = false; if (o[1] - z[1] < (slid ? Math.max(34, X.h * 0.05) : 8)) { tipAim(); return hand(); } if (!tr.o) aim.ang = X.clamp(Math.atan2(z[0] - o[0], Math.max(20, o[1] - z[1])) * 0.22, -B.ang, B.ang);
      var i = n - 1; while (i > 0 && z[2] - tr[i][2] < 110) i--; var dt = Math.max(16, z[2] - tr[i][2]), sp = Math.hypot(z[0] - tr[i][0], z[1] - tr[i][1]) / dt / X.h * 1000, m = tr[Math.floor(n / 2)], a1 = Math.atan2(m[0] - o[0], Math.max(8, o[1] - m[1])), a2 = Math.atan2(z[0] - m[0], Math.max(8, m[1] - z[1])), cu = (a2 - a1) * 0.9; go(aim.ang, X.clamp((sp - 0.4) / 2.6, 0.12, 1), Math.abs(cu) < 0.16 ? 0 : cu);
    }
    [['pointerdown', pd], ['pointermove', pm], ['pointerup', pu], ['pointercancel', pu]].forEach(function (x) { cv.addEventListener(x[0], x[1]); });
    function btnA() { if (mode !== 'aim') return; if (!aim.sway) { aim.sway = aim.on = true; aim.sw = 0; X.tip('矢印《やじるし》が いい向《む》きに来《き》たら もう一度《いちど》'); } else go(aim.ang, 0.6, 0); }
    function go(ang, pow, cu) { if (mode !== 'aim') return; mode = 'roll'; taught = true; unhand(); aim.on = aim.sway = false; X.tip(''); X.snd('dodge'); core.throwBall(ang, pow, cu); }
    function tipAim() { X.tip('ボールを 指《ゆび》で 前《まえ》へ シュッと はじこう' + (X.pads && X.pads.length ? '（Aボタンでも 投《な》げられる）' : '')); }
    function unhand() { var h = X.$('.bw-hand'); if (h) h.remove(); }
    // 手本の指：はじめの1回と、はじけなかった時だけ
    function hand() { unhand(); if (X.small) return X.nudge('aim'); var h = document.createElement('div'); h.className = 'bw-hand' + (X.still ? ' st' : ''); h.innerHTML = '<svg viewBox="0 0 48 60"><path d="M17 34V9a5 5 0 0 1 10 0v17l12 3c4 1 6 4 5 8l-3 13c-1 4-4 6-8 6H22c-3 0-5-1-7-4L5 38c-2-4 3-8 7-5z" fill="#fff" stroke="#2b2340" stroke-width="3" stroke-linejoin="round"/></svg>'; X.hud.appendChild(h); }
    function rolled() { var f = throwOk; throwOk = null; if (f) f(core.fell.length); }
    function toss(big) { return new Promise(function (ok) { core.ready(big, S.wall === '1'); Object.keys(BM).forEach(function (k) { BM[k].visible = k === (big ? 'x' : team.n > 1 ? 'm' + who : 'p0'); }); aim.ang = 0; aim.on = aim.sway = false; pid = null; mode = 'aim'; throwOk = ok; tipAim(); if (!taught) hand(); }); }

    // ---- 点の表 ----
    var who = 0, tab, fr, log;
    function board() {
      var o = X.$('.bw-sc'); if (!o) { o = document.createElement('div'); o.className = 'bw-sc'; X.hud.appendChild(o); }
      var n = tab.length, l = tab.map(function (p, i) { return n < 2 || i === who ? '<div class="bw-p on"><b><span>' + (n > 1 ? '<i class="mi-no" style="--c:' + X.COL[i] + '">' + (i + 1) + '</i>' : '点《てん》') + '</span></b>' + p.map(function (f, j) { return '<div class="bw-f' + (j === fr ? ' at' : '') + '"><i>' + (f ? f.m : '') + '</i><em>' + (f && f.s != null ? f.s : '') + '</em></div>'; }).join('') + '<div class="bw-tot">' + total(p) + '</div></div>' : ''; }).join('');
      if (n > 1) X.heads(tab.map(total), '点《てん》', '<p>' + (fr + 1) + '/' + FR + F('回《かい》') + '</p>'); o.innerHTML = F(l + (pt > 1 && n < 2 ? '<div class="bw-pt">今回《こんかい》は 1本《ぽん》 <b>' + pt + '</b>点《てん》</div>' : ''));
    }
    function total(p) { return p.reduce(function (n, f) { return n + (f && f.s || 0); }, 0); }
    // 絵：倒れたピンは うすく
    function row(n, cap) { var h = ''; for (var i = 0; i < 10; i++) h += '<svg class="' + (i < n ? 'out' : '') + '" viewBox="0 0 24 48"><path d="M8 3h8v12h-8zM5 18h14l1 14-2 13H6L4 32z" fill="#fff" stroke="#4a3a2a" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 15h8v4H8z" fill="#e8483f"/></svg>'; return '<div class="bw-pins">' + h + '</div>' + (cap || ''); }
    function row2(a, b) { var i = 0; return row(0).replace(/class=""/g, function () { i++; return i > a + b ? 'class="out"' : i > a ? 'class="two"' : 'class=""'; }); }          // 1回目と2回目を色で分ける
    function mute(q) { X.mine(q, who); q.mute = q.two || !q.step; return q; }                                              // 2人目の答えは、この子の記録に入れない
    function qLeft(n) { return mute({ step: 1, k: '10-' + n, lead: '10本《ぽん》のうち、' + hon(n) + '倒《たお》れた。残《のこ》りは何本《なんぼん》？', q: '10 − ' + n + ' は？', a: String(10 - n), c: X.near(10 - n, [-2, -1, 1, 2]), full: '10 − ' + n + ' ＝ ' + (10 - n), see: { t: 'sub', n: [10 - n, n] }, pic: row(n) }); }
    function qSum(a, b) { return mute({ step: 2, k: a + '+' + b, lead: '1回目《かいめ》 ' + hon(a) + '、2回目《かいめ》 ' + hon(b) + '。合《あ》わせて何本《なんぼん》？', q: a + ' ＋ ' + b + ' は？', a: String(a + b), c: X.near(a + b, [-2, -1, 1, 2]), full: a + ' ＋ ' + b + ' ＝ ' + (a + b), see: { t: 'add', n: [a, b] }, pic: row2(a, b) }); }
    function qMul(p, n) { var big = p > 9; return mute({ step: n < 2 || n > 9 ? null : big ? 25 : ROW[p], k: big ? (p + ' × ' + n).replace(/ /g, '') : p + 'x' + n, lead: '1本《ぽん》 ' + p + '点《てん》で、' + hon(n) + '倒《たお》した。何点《なんてん》？', q: p + ' × ' + n + ' は？', a: String(p * n), c: X.near(p * n, big ? [-10, 10, -p, p] : [-p, p, -1, 1]), full: p + ' × ' + n + ' ＝ ' + p * n, see: big ? { t: 'how', lines: ['10 × ' + n + ' ＝ ' + 10 * n, (p - 10) + ' × ' + n + ' ＝ ' + (p - 10) * n, 10 * n + ' ＋ ' + (p - 10) * n + ' ＝ ' + p * n] } : { t: 'mul', n: [p, n] }, pic: big ? '<p>10 × ' + n + ' ＝ ' + 10 * n + '、' + (p - 10) + ' × ' + n + ' ＝ ' + (p - 10) * n + '<br>' + 10 * n + ' ＋ ' + (p - 10) * n + ' ＝ ' + p * n + '</p>' : '<p>' + Array(n).fill(p).join(' ＋ ') + ' ＝ ' + p * n + '</p>' }); }

    // はじめて：倒れたピンの絵を見て、数える
    function qCount(n, all) { return mute({ k: 'c' + n, lead: (all ? '合《あ》わせて ' : '') + '何本《なんぼん》 倒《たお》れたかな？ 数《かぞ》えてみよう<span class="bw-pins k">' + Array(n + 1).join(row(0).match(/<svg.*?<\/svg>/)[0]) + '</span>', q: 'たおれた ピンは いくつ？', a: String(n), c: X.near(n, [-2, -1, 1, 2]), full: hon(n) }); }
    // 2人から：本数をつかった ごほうび問題
    function qRow(p, n) { var q = qMul(p, n); q.lead = 'ごほうび問題《もんだい》！ ピンを ' + p + '本《ほん》ずつ ' + n + '列《れつ》 ならべると、何本《なんぼん》？'; return q; }

    // ---- 1ゲーム ----
    var pt = 1, taught = false;
    async function game() {
      var re = X.re, many, k; X.re = null; team = X.begin(S, re && re.st); many = team.n > 1; FR = FRS[team.n]; log = X.log = re ? re.log : []; tab = re ? re.tab : Array.from({ length: team.n }, function () { return Array(FR).fill(null); }); core.rack(); X.bgm('field');
      for (fr = re ? re.fr : 0; fr < FR; fr++) for (k = re ? re.k : 0; k < team.n; k++) {
        who = (team.st + k) % team.n; var lv = X.lv(S, who); pt = re ? re.pt : PT[lv][Math.floor(Math.random() * PT[lv].length)]; re = null; X.mark({ fr: fr, k: k, pt: pt, tab: tab, st: team.st }); show(who); if (many) X.turn(who); board(); var glow = false;
        var n1 = await toss(false), n2 = 0, bonus = 0, f = tab[who][fr] = { m: n1 === 10 ? '★' : lv === 'k' ? '？' : String(n1) }; board();
        if (n1 === 10) { bonus = many ? TM.strike : STRIKE; await party('ストライク！'); }
        else {
          X.msg(n1 ? (lv === 'k' ? 'たおれた！' : hon(n1) + '！') : core.gutter ? 'ガター' : 'おしい！', n1 > 6 ? 'ok' : '', 1.2); if (n1 > 6) cheer = 1; await clear1(); if (n1) { glow = await X.ask(lv === 'k' ? qCount(n1) : qLeft(n1), log); if (glow) X.msg('光《ひか》るボール！<small>大《おお》きくて倒《たお》しやすい</small>', 'ok', 1.4); }
          await lower(); n2 = await toss(glow); f.m = n1 + '・' + n2; if (n1 + n2 === 10) { bonus = many ? TM.spare : SPARE; f.m = n1 + '・◢'; board(); await party('スペア！'); } else { board(); X.msg(n2 ? (lv === 'k' && !n1 ? 'たおれた！' : hon(n2) + '！') : core.gutter ? 'ガター' : 'おしい！', '', 1.2); await X.wait(1250); }
        }
        var n = n1 + n2, base = many ? n : n * pt, qz = pt > 1 ? n > 1 && (many ? qRow(pt, n) : qMul(pt, n)) : n1 && n2 && (lv === 'k' ? qCount(n, true) : qSum(n1, n2)), hit = qz ? await X.ask(qz, log) : n > 0;
        if (many && hit) base += TM.quiz;   // 問題が出ない回（ストライクなど）は、合ったのと同じ
        f.s = base + bonus; f.n = n; board(); X.msg('＋' + base + (bonus ? '<small>' + (n1 === 10 ? 'ストライク' : 'スペア') + ' ＋' + bonus + '</small>' : ''), 'ok', 1.3); X.snd('get'); await clean(true); show(who);
      }
      await finish();
    }
    async function finish() {
      mode = 'menu'; X.$('.mi-ps').style.display = 'none'; X.hud.querySelectorAll('.pt-s,.bw-sc').forEach(function (e) { e.style.display = 'none'; }); var ns = tab.map(function (p) { return p.reduce(function (n, f) { return n + f.n; }, 0); }), ts = tab.map(total); X.bgm('win'); cheer = 3;
      var medal = ns[0] >= 47 ? '金《きん》メダル' : ns[0] >= 42 ? '銀《ぎん》メダル' : ns[0] >= 33 ? '銅《どう》メダル' : '点数《てんすう》', mine = log.filter(function (x) { return !x.q.two; }), miss = ts.length > 1 ? [] : mine.filter(function (x) { return !x.ok && !x.q.kami; }).slice(0, 3);
      if (await X.done({ game: 'bowl', lv: S.lv, t: 'ゲーム終《お》わり！', medal: medal, v: ts, u: '点《てん》', sub: ns.map(hon), more: (ts.length > 1 ? '' : X.score(log, false)) + (miss.length ? '<br>もう一度《いちど》見《み》よう：' + miss.map(function (x) { return '<span style="white-space:nowrap">' + x.q.full + '</span>'; }).join('　') : ''), pins: ns[0], right: X.stars(log, 0), total: mine.length, log: log })) start();
    }
    async function party(s) { cheer = 2.4; show(who, true); X.msg(s, 'big', 1.9); X.snd('friend'); X.burst(0, 7.8, B.head - 2.6, 60, 5, ['#8fdcff', '#ffffff', '#ffd84a', '#ff8fb8']); X.burst(0, 2, B.head + 2, 40, 5); await X.wait(2000); show(who); }
    async function start() {
      mode = 'menu'; show(0); core.rack(); await X.menu('ブロック ボウリング', 'ボールを 投《な》げよう。<br>あと 何本《なんぼん》かな？', X.rows().concat([['横《よこ》のかべ', 'wall', [['1', 'あり'], ['0', 'なし']]]]), S); bump.visible = S.wall === '1'; game();
    }
    return { men: men, start: start, guide: function () { if (mode !== 'aim' || pid != null) return null; var b = X.px(core.x, 0.6, 1.2); return { k: 'aim', path: [b, [b[0], b[1] - X.h * 0.3]], say: 'ボールを 前《まえ》へ シュッと はじいてね' }; }, tick: tick, core: core, S: S, go: go, mode: function () { return mode; }, btn: function (k, on) { if (on && k === 'A') btnA(); if (on && k === 'B' && aim.sway) { aim.sway = aim.on = false; tipAim(); } }, pick: function (s) { bump.visible = s.wall === '1'; }, pause: function (on) { if (on) hush(); }, end: function () { hush(); [['pointerdown', pd], ['pointermove', pm], ['pointerup', pu], ['pointercancel', pu]].forEach(function (x) { cv.removeEventListener(x[0], x[1]); }); sc.fog = null; own.forEach(function (m) { m.dispose(); }); } };
  });
})(window);
