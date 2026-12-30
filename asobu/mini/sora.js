// すいすい グライダー：見えている島の 旗まで 飛ぶ。考える事は 燃料だけ（本人 12-30「グライダーのゲームがよくわかりません」→ 目あても 考える事も 1つにした）
//   飛ぶと 燃料が へる → 入れ物の 空きと 同じ数の 缶を 3つから 取る → 満タンで 速くなる → 島に着いたら 宝箱。輪は 数なし、くぐると 速くなるだけ
//   時間・負け・減る物は 無い。空でも 落ちない。目盛りの計算は ../js/hokyu.js、歩く人とスティックは ../js/aruku3d.js
(function (root) {
  'use strict';
  // 仲間の言葉：[画面の字, 声の字]。声は 番号ごと
  var BUN = { s1: ['あの しまの はたまで とんでいこう！'], s2: ['とぶと ねんりょうが へるよ'], s3: ['あいている ところと おなじ かずの かんを とってね'], go: ['しゅっぱつ！'], wa: ['わを くぐると はやくなるよ！'], k0: ['ねんりょうが へったよ。あと なんこ はいるかな？'], man: ['ぴったり！ まんたんだ！'], tari: ['まだ あいているよ。あと なんこかな？'], amari: ['おおすぎたね。もういちど かぞえてみよう'], chika: ['しまが みえてきたよ。あと すこし！'], goal: ['とうちゃく！ やったね！'] };
  root.Mini.add('sora', async function (X) {
    var T3 = X.T3, K = root.Aruku3D, F = X.F, sc = X.scene, cam = X.cam, who = X.opt.who || 'boy_fudan', clamp = X.clamp, far0 = cam.far;
    function man(n) { return X.load('../aruku/w_' + n + '.glb'); }
    var a = await Promise.all([X.load('sora'), X.load('../race/m/props.glb'), man(who).catch(function () { return man(/^girl/.test(who) ? 'girl_fudan_layer' : 'boy_fudan'); }), X.load('nenryo'), X.load('hata'), X.load('picnic')]), P = a[0], R = a[1], N = a[3], Hm = a[4], E = a[5];
    var S = X.team({}), mode = 'menu', t = 0, own = [], log = [], W = null, an = []; S.n = '1';
    function keep(o) { own.push(o); return o; }
    var MT = {}; function tm(c) { if (!MT[c]) { MT[c] = keep(X.mat.clone()); MT[c].color.set(c); } return MT[c]; }
    function at(m, x, y, z, r, s) { m.position.set(x, y, z); if (r) m.rotation.y = r; if (s) m.scale.setScalar(s); return m; }
    function anim(sec, f, end) { an.push({ t: 0, d: sec, f: f, e: end }); }
    function anims(dt) { for (var i = 0; i < an.length; i++) { var q = an[i]; q.t += dt; var u = Math.min(1, q.t / q.d); q.f(u); if (u >= 1) { an.splice(i--, 1); if (q.e) q.e(); } } }

    // ---------------- 空と 島：まっすぐ 奥（-Z）の 大きい島が 目あて ----------------
    var L = 660, GZ = -L, SIDE = 20, TOP = 2.4, COLS = ['#ffd23d', '#7fd3ff', '#ffa36b', '#c9a2ff', '#8be38b', '#ff9cc4'], KIND = ['mill', 'bigtree', 'light', 'tent', 'castle'];
    var water = new T3.Mesh(keep(new T3.PlaneGeometry(2600, 2600)), keep(new T3.MeshBasicMaterial({ color: '#38b4ea' }))); water.rotation.x = -Math.PI / 2; water.position.z = -300; sc.add(water);
    var MI = 0, Wd = null, LC = ['#f3dfa6', '#93dd79', '#a6e88b', '#b98b5e'];
    async function men(m, i) { Wd = await root.Men.set(X, m, { big: [], air: [] }, [], 40); MI = i; LC = Wd ? [i === 2 ? '#d3ecff' : i === 3 ? '#8f8fd0' : '#ffe9c9', Wd.top, Wd.top2, Wd.side] : ['#f3dfa6', '#93dd79', '#a6e88b', '#b98b5e']; water.material.color.set(Wd ? i === 2 ? '#a9daf5' : Wd.sea : '#38b4ea'); world(); }
    var HK = null; function hikari() { if (HK) return HK; var c = document.createElement('canvas'), k = c.getContext('2d'), g = k.createLinearGradient(0, 0, 64, 0); c.width = 64; c.height = 64; g.addColorStop(0, 'rgba(255,240,160,0)'); g.addColorStop(0.5, 'rgba(255,246,190,1)'); g.addColorStop(1, 'rgba(255,240,160,0)'); k.fillStyle = g; k.fillRect(0, 0, 64, 64); k.globalCompositeOperation = 'destination-in'; g = k.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.6, 'rgba(0,0,0,1)'); k.fillStyle = g; k.fillRect(0, 0, 64, 64); return HK = keep(new T3.SpriteMaterial({ map: keep(new T3.CanvasTexture(c)), transparent: true, opacity: 0.5, depthWrite: false, fog: false })); }
    // 小さいブロックの つみ重ねの 島を 1つの網目に（half＝大きさ）
    function land(half, s) {
      var c = {}; for (var x = -half; x <= half; x++) for (var z = -half; z <= half; z++) { var u = Math.atan2(z, x), d = Math.hypot(x, z) / (half - 0.7 + 0.1 * half * Math.sin(u * 3 + s) + 0.06 * half * Math.sin(u * 5 + s * 2)); if (d <= 1) c[x + ',' + z] = d > 0.8 ? 1 : 2; }
      function H(x, y, z) { var h = c[x + ',' + z]; return h && y >= 0 && y < (h === 1 ? 1 : 3) ? h : 0; }
      return K.land(T3, { x0: -half - 1, x1: half + 2, y0: 0, y1: 3, z0: -half - 1, z1: half + 2, at: function (x, y, z) { var h = H(x, y, z); return h ? h === 1 ? LC[0] : y === 2 ? (x + z) & 1 ? LC[1] : LC[2] : LC[3] : null; }, solid: function (x, y, z) { return H(x, y, z) > 0; } });
    }
    function world() {
      if (W) { sc.remove(W.g); W.g.traverse(function (m) { if (m.isInstancedMesh) m.dispose(); }); W.geo.forEach(function (g) { g.dispose(); }); }
      var w = W = { g: new T3.Group(), geo: [], rings: [], kan: null, kw: 0, n: 0, kai: 0, bo: 0, idle: 0, go: null, kumo: null, ku: -9 }, i, gs = [0, 1, 2].map(function (k) { var g = land(7, k * 2); w.geo.push(g); return g; }), fl = [], tr = [];
      for (i = 0; i < 14; i++) {   // 道の 両がわの 小さい島（どこまで来たかが 分かる）
        var s = i % 2 ? 1 : -1, x = s * (30 + i * 7 % 13), z = -24 - i * 44, m = new T3.Mesh(gs[i % 3], X.mat); m.position.set(x, -0.55, z); w.g.add(m);
        w.g.add(at(X.mesh(P[KIND[(i * 2 + 1) % 5]]), x, TOP, z, s > 0 ? -0.6 : 0.6, 1.15)); for (var j = 0; j < 4; j++) fl.push([x + Math.cos(j * 1.7 + i) * 4.6, TOP, z + Math.sin(j * 1.7 + i) * 4.6, j, 0.8]); tr.push([x + s * 3.6, TOP, z - 3.4, i, 0.8]);
      }
      // 目あての 島：高い 旗・宝箱・光の柱
      var G = w.goal = new T3.Group(), gg = land(15, 1.2); w.geo.push(gg); m = new T3.Mesh(gg, X.mat); m.scale.set(2, 1.6, 2); m.position.y = -0.7; G.add(m); w.sao = at(X.mesh(Hm.sao), 0, 4, -8, 0, 2.6); w.nuno = at(X.mesh(Hm.nuno), 1, 4 + 13.4 * 2.6, -8, 0, 2.6); w.hako = at(new T3.Group(), 0, 4, 5, 0, 1.7); w.futa = at(X.mesh(Hm.futa), 0, 1.75, -1.15); w.hako.add(X.mesh(Hm.hako), w.futa); G.add(w.sao, w.nuno, w.hako);
      [[-15, -6, 'castle', 0.5], [15, -5, 'mill', -0.5], [-13, 9, 'tent', 0.7], [14, 9, 'bigtree', -0.4]].forEach(function (q) { G.add(at(X.mesh(P[q[2]]), q[0], 4, q[1], q[3], 1.7)); });
      var bm = w.beam = new T3.Sprite(hikari()); bm.scale.set(26, 170, 1); bm.position.set(0, 84, -10); G.add(bm); G.position.set(0, 0, GZ); w.g.add(G);
      if (Wd) w.g.add(root.Men.deco(X, Wd.P, Wd, { mid: tr, low: fl.filter(function (_, i) { return i % 4 === 0; }) })); else { w.g.add(X.many(E.flower, fl)); if (R.pine) w.g.add(X.many(R.pine, tr)); }
      for (i = 0; i < 20; i++) { var o = { x: Math.sin(i * 0.9) * 7, y: 11 + Math.sin(i * 0.6) * 2.5, z: -34 - i * 28, i: i, on: true }; o.m = at(X.mesh(P.ring, tm(COLS[i % 6])), o.x, o.y, o.z); w.g.add(o.m); w.rings.push(o); }
      w.clouds = []; for (i = 0; i < 16; i++) { var cl = at(X.mesh(R.cloud), (i % 2 ? 1 : -1) * (46 + i * 17 % 40), 16 + i % 4 * 7, -i * 40, i, 1 + i % 3 * 0.4); if (MI !== 3) w.g.add(cl); w.clouds.push(cl); }
      sc.add(w.g);
    }

    // ---------------- グライダーと 乗る人 ----------------
    var H = K.hito(T3, a[2], X.mat), B = new T3.Group(), roll = new T3.Group(), wing = X.mesh(P.wing), p = { x: 0, y: 11, z: 0, yaw: 0, v: 0, vx: 0, vy: 0, te: 9 }, doll = { x: 0, y: -1.95, z: 0.35, yaw: 0, speed: 0, on: false, airT: 1, vy: 1, lift: 0, land: 0 }, pad = null, sh = null, cx = new T3.Vector3(), look = new T3.Vector3(), v3 = new T3.Vector3(), fov = 58, fv = 58;
    wing.rotation.y = Math.PI; wing.scale.setScalar(0.95); roll.add(wing, H.root); B.add(roll); sc.add(B); sh = X.shadow(4, 4); keep(sh.geometry); sc.add(sh);
    function put(x, y, z) { p.x = x; p.y = y; p.z = z; p.yaw = p.v = p.vx = p.vy = 0; p.te = 9; cx.set(x, y + 3, z + 10); look.set(x, y, z - 7); }
    function near(o, r) { return Math.hypot(o.x - p.x, o.y - p.y + 0.5, o.z - p.z) < r; }
    // いつも 島の方を 向く。左右・上下に よけるだけ。5秒 さわらなければ、その場で 待つ
    function move(dt) {
      var on = mode === 'play' || mode === 'demo', ix = on ? pad.x : 0, iy = on ? pad.y : 0, k = W.kan, g = W.go, V = 0;
      if (mode === 'end') { V = p.z > GZ + 26 ? 9 : 0; ix = clamp(-p.x * 0.2, -1, 1); iy = clamp((p.y - 9) * 0.3, -1, 1); }
      else if (g) { ix = clamp((g.x - p.x) * 0.45, -1, 1); iy = clamp(-(g.y + 0.5 - p.y) * 0.5, -1, 1); V = 13; }
      else if (mode === 'demo') V = W.dv || 0;
      else if (mode === 'play') { if (Math.abs(ix) + Math.abs(iy) > 0.2 ) p.te = 0; else p.te += dt; V = p.te > 5 ? 0 : k ? p.te < 0.3 ? 6 : 0 : !HO.ari ? 0 : HO.hayai > 0 ? 19 : W.bo > 0 ? 15 : 9.5; }
      W.bo = Math.max(0, W.bo - dt); var e = 1 - Math.exp(-dt * 5); p.v += (V - p.v) * (1 - Math.exp(-dt * (V ? 2.4 : 5))); p.vx += (ix * 11 - p.vx) * e; p.vy += (-iy * 7.5 - p.vy) * e;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z -= p.v * dt; if (Math.abs(p.x) > SIDE) p.x += (Math.sign(p.x) * SIDE - p.x) * Math.min(1, dt * 5); p.y = clamp(p.y, 5, 22);
      if (on && !g && !k && p.te > 0.4 && p.v > 3) { p.x -= p.x * dt * 0.15; p.y += (11 - p.y) * dt * 0.3; } p.yaw = -p.vx * 0.045;
      if (p.v > 13 && !X.still && Math.random() < dt * 40) { var s = Math.random() < 0.5 ? -1 : 1; X.dot(p.x + 2.6 * s, p.y + 0.5, p.z, 0, 0, 0, 0.15, COLS[Math.floor(Math.random() * 6)], 0.6, 0); }
    }
    function pose(dt) {
      var bob = p.v > 2 || X.still ? 0 : Math.sin(t * 2) * 0.22; B.position.set(p.x, p.y + bob, p.z); B.rotation.y = p.yaw; var k = 1 - Math.exp(-dt * 7), z = X.still ? 0 : clamp(-p.vx * 0.05, -0.6, 0.6), x = X.still ? 0 : clamp(p.vy * 0.05, -0.38, 0.38); roll.rotation.z += (z - roll.rotation.z) * k; roll.rotation.x += (x - roll.rotation.x) * k; H.tick(doll, dt, true); if (H.q.legR) H.q.legR.rotation.x += Math.sin(t * 3) * 0.05;
      sh.position.set(p.x, p.z < GZ + 28 ? 4.15 : 0.05, p.z); sh.scale.setScalar(1 + p.y * 0.02); sh.visible = B.visible = mode !== 'menu';
    }
    function camera(dt) {
      var k = 1 - Math.exp(-dt * 9), d; if (mode === 'menu') { cam.position.set(Math.sin(t * 0.1) * 6, 17, 22); cam.lookAt(0, 14, -200); return; }
      if (mode === 'end' && W.et > 2) { var u = Math.sin((W.et - 2) * 0.35) * 0.42; v3.set(Math.sin(u) * 40, 13, GZ + 10 + Math.cos(u) * 40); cx.lerp(v3, 1 - Math.exp(-dt * 1.6)); cam.position.copy(cx); v3.set(0, 18, GZ - 4); look.lerp(v3, 1 - Math.exp(-dt * 2)); cam.lookAt(look); return; }
      d = 9.8 + p.v * 0.08; v3.set(p.x * 0.9, p.y + 2.7, p.z + d); cx.lerp(v3, k); if (Math.abs(cx.z - v3.z) > 3) cx.z = v3.z + Math.sign(cx.z - v3.z) * 3; cam.position.copy(cx); if (W.zoom) v3.set(0, 24, GZ); else v3.set(p.x * 0.75, p.y + 0.9, p.z - 8); look.lerp(v3, 1 - Math.exp(-dt * (W.zoom || Math.abs(look.z - v3.z) > 20 ? 4 : 11))); cam.lookAt(look);
      fv += ((W.zoom ? 11 : fov + clamp(p.v - 10, 0, 9) * 0.9) - fv) * (1 - Math.exp(-dt * 2.6)); if (Math.abs(cam.fov - fv) > 0.02) { cam.fov = fv; cam.updateProjectionMatrix(); }
    }

    // ---------------- 仲間の ふきだしと 声 ----------------
    var fuT = 0, koT = 0, NAGA = { s1: 2.7, s2: 2.6, s3: 3.8, go: 1.2, wa: 2.3, k0: 3.8, kn: 1.8, man: 2.2, tari: 3.2, amari: 3.6, chika: 3.1, goal: 2 }; function koe(id, n) {
      if (koT > 0 && id !== 'goal') { var w0 = W; return X.later(function () { if (W === w0 && mode !== 'end' && mode !== 'menu') koe(id, n); }, koT * 1000 + 60); } koT = NAGA[id];
      var s = id === 'kn' ? 'あと ' + n + 'こ はいるよ' : BUN[id][0], e = X.$('.so-f'); if (!e) { e = document.createElement('div'); e.className = 'so-f noruby'; e.innerHTML = '<img alt=""><p></p><small>声 VOICEVOX:九州そら</small>'; e.firstChild.src = X.opt.tomo || X.dir + '../../game/b_pet_phoenix_1_joy.webp'; X.hud.appendChild(e); }
      e.children[1].innerHTML = s.replace(/(\d+こ)/, '<b>$1</b>'); e.classList.remove('nw'); void e.offsetWidth; e.classList.add('nw'); e.hidden = false; fuT = Math.max(3, NAGA[id] + 0.9); if (G.onkoe) G.onkoe(id === 'kn' ? 'k' + n : id); else X.tell(s);
    }
    function fuOff() { var e = X.$('.so-f'); if (e) e.hidden = true; fuT = 0; }

    // ---------------- 燃料（js/hokyu.js）----------------
    var GK = X.opt.grade ? Math.min(2, X.opt.grade) : 0, demo = false, KK = {}, HO = root.Hokyu.make({ el: X.el, gaku: GK, byou: GK ? 1.05 : 2, cell: X.dir + 'img/nenryo.webp' + X.ver, name: 'ねんりょう', cls: 'hy-ire', jibun: true, still: X.still, kiroku: function (r) { if (!demo && X.opt.hokyu) X.opt.hokyu(r); },
      oto: function (k, i) { if (k === 'heru') X.tone(300, 0.1, 0.03, 'sine', 220); else if (k === 'hairu' || k === 'kazoe') X.tone(440 + i * 55, 0.12, 0.09, 'sine', 520 + i * 55); else if (k === 'man') { X.snd('friend'); X.noise(0.9, 0.2, 700); } else X.tone(260, 0.25, 0.08, 'sine', 200); } }); HO.show(false);
    function kazu(n) { if (!KK[n]) { var tx = keep(new T3.CanvasTexture(root.Hokyu.kao(n, HO.kata === 'c5'))); tx.colorSpace = T3.SRGBColorSpace; KK[n] = keep(new T3.SpriteMaterial({ map: tx, fog: false, transparent: true, depthTest: false })); } var s = new T3.Sprite(KK[n]); s.renderOrder = 6; return s; }
    function kandasu() {
      var q = HO.dasu(), D = X.w < X.h ? 20 : 17, sx = X.w < X.h ? 4.4 : 5.8, cx0 = clamp(p.x, -SIDE + sx, SIDE - sx - 2.1), y = clamp(p.y + 1.4, 9, 17); W.go = null;
      W.kan = { t: 0, q: q, l: q.nums.map(function (n, i) { var g = new T3.Group(), k = kazu(n), o = { g: g, n: n, x: cx0 + (i - 1) * sx + 2.1, y: y, z: p.z - D }; k.scale.set(2.7, 2.7, 1); k.position.set(0, -0.1, 0.9); g.add(X.mesh(N.kan), k); g.position.set(o.x, o.y, o.z); g.scale.setScalar(0.01); W.g.add(g); return o; }) }; W.kn = 0;
      W.rings.forEach(function (o) { if (o.z > p.z - D - 14) o.on = false; o.m.visible = false; }); X.tone(600, 0.3, 0.08, 'triangle', 900);
    }
    function kesu(o, hit) { var s = o.g.scale.x, w = W; anim(hit ? 0.22 : 0.4, function (u) { o.g.scale.setScalar(Math.max(0.01, hit ? s * (1 + u * 0.4) : s * (1 - u))); if (!hit) o.g.position.y = o.y - u * 2; }, function () { w.g.remove(o.g); }); if (hit) X.burst(o.x, o.y, o.z, 18, 5, ['#ff8a3d', '#ffd23d', '#ffffff']); }
    function toru(h) {
      var a = W.kan; W.kan = W.go = null; W.idle = 0; p.te = 0; a.l.forEach(function (o) { kesu(o, o === h); }); v3.set(h.x, h.y, h.z).project(cam); var e = X.el.getBoundingClientRect(), r = HO.toru(h.n, [e.left + (v3.x + 1) / 2 * e.width, e.top + (1 - v3.y) / 2 * e.height]);
      if (r.r === 'man') { W.kw = 3.6; H.joy = 1.4; X.burst(p.x, p.y, p.z, 26, 6); if (!demo) W.rings.forEach(function (o) { if (o.on) o.m.visible = true; }); X.later(function () { if (mode !== 'end') koe('man'); }, 900); if (!demo) { W.kai++; log.push({ q: { k: 'nen' }, ok: r.n === 1 }); } } else { W.kw = 1.8; W.mou = 1; X.later(function () { if (mode === 'play') koe(r.r); }, 400); } save();
    }
    function kan(dt) {
      var on = mode === 'play', a = W.kan; HO.show(mode === 'play' || mode === 'demo' && W.dt > 3.4); HO.tick(dt, on && p.v > 3 && p.z > GZ + 190); W.kw = Math.max(0, W.kw - dt);
      if (!a) { if (on && W.kw <= 0 && p.z > GZ + 170 && (HO.hoshii || !HO.ari)) { kandasu(); if (W.mou) W.mou = 0; else koe('k0'); } return; }
      a.t += dt; a.l.forEach(function (o, i) { var s = Math.min(1, Math.max(0.01, a.t * 2.4 - i * 0.2)); o.g.scale.setScalar(s * (1 + (s < 1 ? Math.sin(s * Math.PI) * 0.25 : 0)) * (W.go === o && !X.still ? 1.12 : 1)); o.g.position.y = o.y + (X.still ? 0 : Math.sin(t * 1.9 + i * 2) * 0.22); });
      if (on && a.t > (GK ? 8 : 5) && !W.go && a.t - W.kn * 14 > (GK ? 8 : 5)) { W.kn++; HO.kazoe(); if (W.kn > 1) koe('kn', HO.kara); }   // 考えこんでいる時は、いっしょに 数える
      var h = a.t > 0.5 && a.l.filter(function (o) { return near(o, 2.7); })[0]; if (h) toru(h); else if (a.l[0].z > p.z + 1) { a.l.forEach(function (o) { kesu(o); }); W.kan = W.go = null; HO.yame(true); W.kw = 0.6; }   // 間を すりぬけたら、すぐ また 前に出る
    }
    // 缶に さわっても 取れる（スティックが 苦手な子）。どこを さわっても 飛び続ける
    function touch(e) {
      if (mode === 'demo') { if (W.dt > 3.4) W.skip = true; return; } if (mode !== 'play') return; p.te = 0; W.idle = 0; if (!W.kan || W.kan.t < 0.5) return; var b = X.el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, r = null, m = 1e9; W.kan.l.forEach(function (o) { var q = X.px(o.x, o.y, o.z), d = Math.hypot(q[0] - x, q[1] - y); if (d < m) { m = d; r = o; } }); if (m < 85) { W.go = r; X.snd('tap'); }
    }

    // ---------------- 上の 道のり：いま どこか・島まで あと どれくらい ----------------
    function michi() { var e = X.$('.so-l'); if (mode === 'end') { if (e) e.remove(); return; } if (!e) { e = document.createElement('div'); e.className = 'so-l'; e.setAttribute('role', 'img'); e.setAttribute('aria-label', 'しままでの みちのり'); e.innerHTML = '<u><s></s></u><img class="g" alt="" src="' + X.dir + 'img/gura.webp' + X.ver + '"><img class="h" alt="" src="' + X.dir + 'img/hata.webp' + X.ver + '">'; X.hud.appendChild(e); } var u = clamp(-p.z / (L - 40), 0, 1); e.style.setProperty('--u', u.toFixed(3)); e.classList.toggle('chik', u > 0.8); if (mode === 'play' && u > 0.8 && !W.chi && !W.kan && HO.kara < 3 && !an.length && W.kw <= 0 && fuT <= 0) { W.chi = 1; koe('chika'); } }

    // ---------------- 始めの 10秒：①あの島へ ②飛ぶと へる ③空きと 同じ数の 缶を 取る（ほんとうに1回 やって見せる）----------------
    var mita = false; function hajime(full) { mode = 'demo'; demo = true; pad.show(false); W.dt = 0; W.ds = 0; W.dv = 0; W.zoom = true; W.full = full; W.rings.forEach(function (o) { o.m.visible = false; }); HO.modosu([HO.n, 3, 1, 0]); koe('s1'); }
    function demoT(dt) {
      var d = W.dt += dt, s = W.ds; if (d > 2.7) W.zoom = false; if (!W.full && d > 3.4 || W.skip && !W.kan) return demoEnd();
      if (d > 3.6 && s < 1) { W.ds = 1; W.dv = 9; koe('s2'); } if (d > 4.5 + (s - 1) * 0.55 && s > 0 && s < 4) { W.ds++; HO.modosu([HO.n - s, 3, 1, 0]); X.tone(300, 0.16, 0.08, 'sine', 200); }
      if (d > 6.7 && s === 4) { W.ds = 5; W.dv = 0; kandasu(); HO.kazoe(); koe('s3'); } if (d > 9.9 && s === 5 && W.kan) { W.ds = 6; var g3 = W.kan.l.filter(function (o) { return o.n === 3; })[0]; yubi(g3); X.later(function () { if (demo && W.kan) W.go = g3; }, 700); } if (s === 6 && !W.kan) { W.ds = 7; W.de = d; } if (s === 7 && d > W.de + 3) demoEnd();
    }
    // 指の絵が 缶を おす（さわれば 取れる事を 見せる）
    function yubi(o) { var e = document.createElement('img'), q = X.px(o.x, o.y, o.z); e.className = 'so-y'; e.alt = ''; e.src = X.dir + '../img/shizu/yubi.webp'; e.style.left = q[0] + 'px'; e.style.top = q[1] + 'px'; X.hud.appendChild(e); X.later(function () { e.remove(); }, 1300); }
    function demoEnd() { demo = false; mode = 'play'; pad.show(true); W.zoom = false; W.skip = false; if (W.kan) { W.kan.l.forEach(function (o) { kesu(o); }); W.kan = W.go = null; HO.yame(true); } HO.modosu([HO.n, GK ? 4 : 2, 1, 0]); W.rings.forEach(function (o) { if (o.z < p.z - 14) o.m.visible = true; else o.on = false; }); p.te = 0; koe('go'); X.later(function () { if (mode === 'play' && !W.kan) koe('wa'); }, 2600); save(); }
    function rings(dt) { W.rings.forEach(function (o) { if (!o.on) return; o.m.rotation.z = X.still ? 0 : t * 0.35; if (near(o, 3.3)) { o.on = false; W.n++; W.bo = 1.5; var m = o.m; X.burst(o.x, o.y, o.z, 22, 6); X.tone([523, 587, 659, 784, 880, 1047][o.i % 6], 0.3, 0.14, 'triangle'); H.joy = 0.5; anim(0.4, function (u) { m.scale.setScalar(1 + u * 0.7); }, function () { m.visible = false; }); } }); W.nuno.rotation.y = X.still ? 0 : Math.sin(t * 1.3) * 0.16; W.beam.material.opacity = mode === 'end' ? 0.2 : 0.55 + Math.sin(t * 2) * 0.1; }
    function state() { return { z: p.z, x: p.x, nen: HO.jotai(), n: W.n, kai: W.kai }; }
    function save() { if (mode === 'play') X.mark(state()); }
    var keepT = 0;

    async function finish() {   // 着いた：旗のまわりで よろこび、宝箱が 開く
      mode = 'end'; if (W.kan) { W.kan.l.forEach(function (o) { kesu(o); }); W.kan = W.go = null; HO.yame(true); } W.et = 0; HO.show(false); X.$('.mi-ps').style.display = 'none'; pad.show(false); koe('goal'); X.bgm('win'); H.joy = 99; await X.wait(2600); var w = W; anim(0.7, function (u) { w.futa.rotation.x = -1.9 * u * (2 - u); }); X.snd('get');
      for (var i = 0; i < 7; i++) { X.later(function () { X.burst(0, 8, GZ + 5, 22, 11, ['#ffd23d', '#fff3a8', '#ffb400']); X.tone(700 + Math.random() * 500, 0.14, 0.09, 'triangle'); }, i * 230); } await X.wait(3000); fuOff(); var ok = log.filter(function (x) { return x.ok; }).length;
      if (await X.result('しまに とうちゃく！', '<p>' + 'たからばこが ひらいたよ' + '</p>', { game: 'sora', lv: S.lv, score: ok, right: part(log), total: Math.max(1, log.length) * 2, log: log })) start();
    }
    function part(l) { return l.filter(function (x) { return x.ok; }).length * 2; }
    function tick(dt) {
      t += dt; anims(dt); if (!W) return; koT = Math.max(0, koT - dt); if (fuT > 0 && (fuT -= dt) <= 0) fuOff(); W.clouds.forEach(function (c) { c.visible = c.position.distanceTo(cam.position) > 15; });
      if (mode !== 'menu') { pad.tick(dt); if (mode === 'demo') demoT(dt); if (mode === 'end') W.et += dt; move(dt); kan(dt); rings(dt); michi(); if ((keepT += dt) > 4) { keepT = 0; save(); } if (mode === 'play' && p.z < GZ + 40) finish(); } pose(dt); camera(dt);
    }
    function play() { var re = X.re; X.re = null; X.begin(S, 0); log = X.log = re ? re.log : []; an = []; world(); HO.reset(); put(re ? re.x : 0, 11, re ? re.z : 0); fv = fov; pad.show(true); X.bgm(root.Bgm && root.Bgm.LOOP && root.Bgm.LOOP.mini2 ? 'mini2' : 'field'); if (re) { HO.modosu(re.nen); W.n = re.n; W.kai = re.kai; W.rings.forEach(function (o) { if (o.z > p.z - 6) o.on = o.m.visible = false; }); mode = 'play'; koe('go'); } else { hajime(!mita); mita = true; } }
    async function start() { mode = 'menu'; if (pad) pad.show(false); an = []; HO.show(false); if (!Wd) X.sky('#3aa5ee', '#bfeaff', '#d8f5ff'); sc.fog = new T3.Fog(Wd ? sc.fog && sc.fog.color || '#c9efff' : '#c9efff', 260, 1300); world(); H.joy = 0; X.bgm('town'); await X.menu('すいすい グライダー', '見《み》えている 島《しま》の 旗《はた》まで、グライダーで 飛《と》んでいこう。', [], S); play(); }
    X.el.classList.add('mi-sm', 'mi-so'); X.el.addEventListener('pointerdown', touch, true); cam.far = 1500; pad = K.pad(X.el, { on: function () { return mode !== 'menu' && mode !== 'end' && !X.$('.mi-ov'); }, act: false }); pad.el.style.zIndex = 0; pad.show(false); pad.el.querySelector('.ar-j').remove();
    function size() { fov = X.w / X.h < 0.8 ? 72 : 58; cam.fov = fv = fov; cam.updateProjectionMatrix(); } size();
    var G = { men: men, start: start, tick: tick, S: S, size: size, say: function () { return BUN.s1[0]; }, btn: function () {}, mode: function () { return mode; }, part: part, get p() { return p; }, get W() { return W; }, get HO() { return HO; }, pad: pad, put: put, onkoe: null,
      end: function () { X.el.removeEventListener('pointerdown', touch, true); HO.close(); sc.fog = null; cam.far = far0; pad.close(); X.el.classList.remove('mi-sm', 'mi-so'); if (W) W.geo.forEach(function (g) { g.dispose(); }); own.forEach(function (o) { o.dispose(); }); } };
    return G;
  });
})(window);
