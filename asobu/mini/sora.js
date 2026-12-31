// すいすい グライダー：見えている島の 旗まで 飛ぶ。する事は それだけ（本人 12-30「グライダーのゲームがよくわかりません」、12-31「島の旗だけ・計算なし」）
//   輪を くぐると 速くなり、続けて くぐるほど もっと速い。輪を よけても、ずっと着く。着いたら 旗のそばで 宝箱が 開く。時間・負け・減る物は 無い
//   問題は 遊びの中に 置かない。紙を やらなかった日は、宝箱の子（../js/aida.js）が 1問 持って来る。歩く人とスティックは ../js/aruku3d.js
(function (root) {
  'use strict';
  // 仲間の言葉：[画面の字, 声の長さ（秒）]。声は koe/sora_番号.mp3（VOICEVOX:九州そら。画面に 名前が 要る）
  var BUN = { s1: ['あの しまの はたまで とんでいこう！', 2.7], wa: ['わを くぐると はやくなるよ！', 2.3], go: ['しゅっぱつ！', 1.2], chika: ['しまが みえてきたよ。あと すこし！', 3.1], goal: ['とうちゃく！ やったね！', 2] };
  root.Mini.add('sora', async function (X) {
    var T3 = X.T3, K = root.Aruku3D, F = X.F, sc = X.scene, cam = X.cam, who = X.opt.who || 'boy_fudan', clamp = X.clamp, far0 = cam.far;
    function man(n) { return X.load('../aruku/w_' + n + '.glb'); }
    var a = await Promise.all([X.load('sora'), X.load('../race/m/props.glb'), man(who).catch(function () { return man(/^girl/.test(who) ? 'girl_fudan_layer' : 'boy_fudan'); }), X.load('hata'), X.load('picnic')]), P = a[0], R = a[1], Hm = a[3], E = a[4];
    var S = X.team({}), mode = 'menu', t = 0, own = [], log = [], W = null, an = []; S.n = '1';
    function keep(o) { own.push(o); return o; }
    var MT = {}; function tm(c) { if (!MT[c]) { MT[c] = keep(X.mat.clone()); MT[c].color.set(c); } return MT[c]; }
    function at(m, x, y, z, r, s) { m.position.set(x, y, z); if (r) m.rotation.y = r; if (s) m.scale.setScalar(s); return m; }
    function anim(sec, f, end) { an.push({ t: 0, d: sec, f: f, e: end }); }
    function anims(dt) { for (var i = 0; i < an.length; i++) { var q = an[i]; q.t += dt; var u = Math.min(1, q.t / q.d); q.f(u); if (u >= 1) { an.splice(i--, 1); if (q.e) q.e(); } } }

    // ---------------- 空と 島：まっすぐ 奥（-Z）の 大きい島が 目あて ----------------
    var L = 880, GZ = -L, SIDE = 20, TOP = 2.4, COLS = ['#ffd23d', '#7fd3ff', '#ffa36b', '#c9a2ff', '#8be38b', '#ff9cc4'], KIND = ['mill', 'bigtree', 'light', 'tent', 'castle'];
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
    function world(ph) {
      if (W) { sc.remove(W.g); W.g.traverse(function (m) { if (m.isInstancedMesh) m.dispose(); }); W.geo.forEach(function (g) { g.dispose(); }); }
      var w = W = { g: new T3.Group(), geo: [], ph: ph == null ? Math.random() * 6.28 : ph, rings: [], n: 0, tuzu: 0, bo: 0, idle: 0, go: null }, i, gs = [0, 1, 2].map(function (k) { var g = land(7, k * 2); w.geo.push(g); return g; }), fl = [], tr = [];
      for (i = 0; i < 19; i++) {   // 道の 両がわの 小さい島（どこまで来たかが 分かる）
        var s = i % 2 ? 1 : -1, x = s * (30 + i * 7 % 13), z = -24 - i * 44, m = new T3.Mesh(gs[i % 3], X.mat); m.position.set(x, -0.55, z); w.g.add(m);
        w.g.add(at(X.mesh(P[KIND[(i * 2 + 1) % 5]]), x, TOP, z, s > 0 ? -0.6 : 0.6, 1.15)); for (var j = 0; j < 4; j++) fl.push([x + Math.cos(j * 1.7 + i) * 4.6, TOP, z + Math.sin(j * 1.7 + i) * 4.6, j, 0.8]); tr.push([x + s * 3.6, TOP, z - 3.4, i, 0.8]);
      }
      // 目あての 島：高い 旗・宝箱・光の柱
      var G = w.goal = new T3.Group(), gg = land(15, 1.2); w.geo.push(gg); m = new T3.Mesh(gg, X.mat); m.scale.set(2, 1.6, 2); m.position.y = -0.7; G.add(m); w.sao = at(X.mesh(Hm.sao), 0, 4, -8, 0, 2.6); w.nuno = at(X.mesh(Hm.nuno), 1, 4 + 13.4 * 2.6, -8, 0, 2.6); w.hako = at(new T3.Group(), 0, 4, 5, 0, 1.7); w.futa = at(X.mesh(Hm.futa), 0, 1.75, -1.15); w.hako.add(X.mesh(Hm.hako), w.futa); G.add(w.sao, w.nuno, w.hako);
      [[-15, -6, 'castle', 0.5], [15, -5, 'mill', -0.5], [-13, 9, 'tent', 0.7], [14, 9, 'bigtree', -0.4]].forEach(function (q) { G.add(at(X.mesh(P[q[2]]), q[0], 4, q[1], q[3], 1.7)); });
      var bm = w.beam = new T3.Sprite(hikari()); bm.scale.set(26, 170, 1); bm.position.set(0, 84, -10); G.add(bm); G.position.set(0, 0, GZ); w.g.add(G);
      if (Wd) w.g.add(root.Men.deco(X, Wd.P, Wd, { mid: tr, low: fl.filter(function (_, i) { return i % 4 === 0; }) })); else { w.g.add(X.many(E.flower, fl)); if (R.pine) w.g.add(X.many(R.pine, tr)); }
      for (i = 0; i < 28; i++) { var o = { x: i ? Math.sin(i * 0.9 + w.ph) * 9 : 5, y: 11 + (i ? Math.sin(i * 0.6 + w.ph) * 3 : 0), z: -34 - i * 28, i: i, on: true }; o.m = at(X.mesh(P.ring, tm(COLS[i % 6])), o.x, o.y, o.z); w.g.add(o.m); w.rings.push(o); }
      w.clouds = []; for (i = 0; i < 22; i++) { var cl = at(X.mesh(R.cloud), (i % 2 ? 1 : -1) * (46 + i * 17 % 40), 16 + i % 4 * 7, -i * 40, i, 1 + i % 3 * 0.4); if (MI !== 3) w.g.add(cl); w.clouds.push(cl); }
      sc.add(w.g);
    }

    // ---------------- グライダーと 乗る人 ----------------
    var H = K.hito(T3, a[2], X.mat), B = new T3.Group(), roll = new T3.Group(), wing = X.mesh(P.wing), p = { x: 0, y: 11, z: 0, yaw: 0, v: 0, vx: 0, vy: 0, te: 9 }, doll = { x: 0, y: -1.95, z: 0.35, yaw: 0, speed: 0, on: false, airT: 1, vy: 1, lift: 0, land: 0 }, pad = null, sh = null, cx = new T3.Vector3(), look = new T3.Vector3(), v3 = new T3.Vector3(), fov = 58, fv = 58;
    wing.rotation.y = Math.PI; wing.scale.setScalar(0.95); roll.add(wing, H.root); B.add(roll); sc.add(B); sh = X.shadow(4, 4); keep(sh.geometry); sc.add(sh);
    function put(x, y, z) { wing.visible = true; doll.on = false; B.scale.setScalar(1); p.x = x; p.y = y; p.z = z; p.yaw = p.v = p.vx = p.vy = 0; p.te = 9; cx.set(x, y + 3, z + 10); look.set(x, y, z - 7); }
    function near(o, r) { return Math.hypot(o.x - p.x, o.y - p.y + 0.5, o.z - p.z) < r; }
    // いつも 島の方を 向く。左右・上下に よけるだけ。5秒 さわらなければ、その場で 待つ
    function move(dt) {
      var on = mode === 'play' || mode === 'demo', ix = on ? pad.x : 0, iy = on ? pad.y : 0, g = W.go, V = 0;
      if (mode === 'end') { V = p.z > GZ + 26 ? 9 : 0; ix = clamp(-p.x * 0.2, -1, 1); iy = clamp((p.y - 9) * 0.3, -1, 1); }
      else if (mode === 'demo') { V = W.dv; if (g) { ix = clamp((g.x - p.x) * 0.45, -1, 1); iy = clamp(-(g.y + 0.5 - p.y) * 0.5, -1, 1); } }
      else if (mode === 'play') { if (Math.abs(ix) + Math.abs(iy) > 0.2 || hold) p.te = 0; else p.te += dt; V = p.te > 5 ? 0 : W.bo > 0 ? 13 + Math.min(6, W.tuzu * 1.5) : 9.5; W.idle = p.te > 5 ? W.idle + dt : 0; }
      W.bo = Math.max(0, W.bo - dt); var e = 1 - Math.exp(-dt * 5); p.v += (V - p.v) * (1 - Math.exp(-dt * (V ? 2.4 : 5))); p.vx += (ix * 11 - p.vx) * e; p.vy += (-iy * 7.5 - p.vy) * e;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z -= p.v * dt; if (Math.abs(p.x) > SIDE) p.x += (Math.sign(p.x) * SIDE - p.x) * Math.min(1, dt * 5); p.y = clamp(p.y, 5, 22);
      if (on && !g && p.te > 0.4 && p.v > 3) { p.x -= p.x * dt * 0.15; p.y += (11 - p.y) * dt * 0.3; } p.yaw = -p.vx * 0.045;
      if (p.v > 13 && !X.still && Math.random() < dt * 40) { var s = Math.random() < 0.5 ? -1 : 1; X.dot(p.x + 2.6 * s, p.y + 0.5, p.z, 0, 0, 0, 0.15, COLS[Math.floor(Math.random() * 6)], 0.6, 0); }
    }
    var ORI = 2; function pose(dt) {
      if (mode === 'end' && W.et > ORI) { var ue = Math.max(0, 1 - (W.et - ORI) * 3); wing.visible = false; doll.on = true; doll.lift = 0; B.visible = true; B.scale.setScalar(1.9); B.position.set(-6.5, 4.1 + 1.95 * 1.9 + ue * 5, GZ + 9); B.rotation.y = Math.PI - 0.25; roll.rotation.set(0, 0, 0); H.tick(doll, dt, true); sh.position.set(-6.5, 4.16, GZ + 9); sh.scale.setScalar(1); return; }
      var bob = p.v > 2 || X.still ? 0 : Math.sin(t * 2) * 0.22; B.position.set(p.x, p.y + bob, p.z); B.rotation.y = p.yaw; var k = 1 - Math.exp(-dt * 7), z = X.still ? 0 : clamp(-p.vx * 0.05, -0.6, 0.6), x = X.still ? 0 : clamp(p.vy * 0.05, -0.38, 0.38); roll.rotation.z += (z - roll.rotation.z) * k; roll.rotation.x += (x - roll.rotation.x) * k; H.tick(doll, dt, true); if (H.q.legR) H.q.legR.rotation.x += Math.sin(t * 3) * 0.05;
      sh.position.set(p.x, p.z < GZ + 28 ? 4.15 : 0.05, p.z); sh.scale.setScalar(1 + p.y * 0.02); sh.visible = B.visible = mode !== 'menu' && !W.zoom;
    }
    function camera(dt) {
      var k = 1 - Math.exp(-dt * 9), d; if (mode === 'menu') { cam.position.set(Math.sin(t * 0.1) * 6, 17, 22); cam.lookAt(0, 14, -200); return; }
      if (mode === 'end' && W.et > ORI) { var tt = X.w < X.h, u = Math.sin((W.et - ORI) * 0.4) * 1.6; v3.set(-2.5 + u, 10, GZ + (tt ? 41 : 29)); if (W.et - dt <= ORI) cx.copy(v3); cx.lerp(v3, k); cam.position.copy(cx); look.set(-2.5, tt ? 9 : 8, GZ); cam.lookAt(look); return; }   // 主人公と 宝箱に 寄る
      d = 9.8 + p.v * 0.08; v3.set(p.x * 0.9, p.y + 2.7, p.z + d); cx.lerp(v3, k); if (Math.abs(cx.z - v3.z) > 3) cx.z = v3.z + Math.sign(cx.z - v3.z) * 3; cam.position.copy(cx); if (W.zoom) v3.set(0, 24, GZ); else v3.set(p.x * 0.75, p.y + 0.9, p.z - 8); look.lerp(v3, 1 - Math.exp(-dt * (W.zoom || Math.abs(look.z - v3.z) > 20 ? 4 : 11))); cam.lookAt(look);
      fv += ((W.zoom ? 8 : fov + clamp(p.v - 10, 0, 9) * 0.9) - fv) * (1 - Math.exp(-dt * 2.6)); if (Math.abs(cam.fov - fv) > 0.02) { cam.fov = fv; cam.updateProjectionMatrix(); }
    }

    // ---------------- 仲間の ふきだしと 声 ----------------
    var fuT = 0, koT = 0, OTO = {}, now = null, owari = false; function yomikomi() { var c = X.ctx(); if (c) Object.keys(BUN).forEach(function (id) { if (!OTO[id]) OTO[id] = fetch(X.dir + 'koe/sora_' + id + '.mp3' + X.ver).then(function (r) { if (!r.ok) throw new Error('koe ' + r.status); return r.arrayBuffer(); }).then(function (a) { return new Promise(function (ok, ng) { c.decodeAudioData(a, ok, ng); }); }).catch(function (e) { console.error(e); return null; }); }); }
    function damaru() { if (now) try { now.stop(); } catch (e) {} now = null; }
    function koe(id) {
      if (koT > 0 && id !== 'goal') { var w0 = W; return X.later(function () { if (W === w0 && mode !== 'end' && mode !== 'menu') koe(id); }, koT * 1000 + 60); } koT = BUN[id][1];
      var e = X.$('.so-f'); if (!e) { e = document.createElement('div'); e.className = 'so-f noruby'; e.innerHTML = '<img alt=""><p></p><small>声 VOICEVOX:九州そら</small>'; e.firstChild.src = X.opt.tomo || X.dir + '../../game/b_pet_phoenix_1_joy.webp'; X.hud.appendChild(e); }
      e.children[1].textContent = BUN[id][0]; e.classList.remove('nw'); void e.offsetWidth; e.classList.add('nw'); e.hidden = false; fuT = Math.max(3, BUN[id][1] + 0.9); if (G.onkoe) return G.onkoe(id);
      damaru(); yomikomi(); var c = X.ctx(), w1 = W; if (c && OTO[id]) OTO[id].then(function (b) { if (owari || W !== w1 || mode === 'menu' || !X.ctx()) return; if (!b) return X.tell(BUN[id][0]); var q = c.createBufferSource(), g = c.createGain(); q.buffer = b; g.gain.value = root.Sound && Sound.low ? Sound.LOW : 1; q.connect(g); g.connect(c.destination); damaru(); now = q; q.start(); });
    }
    function fuOff() { var e = X.$('.so-f'); if (e) e.hidden = true; fuT = 0; }

    // どこを さわっても 飛び続ける
    var hold = false, yb = {}; function hanasu(e) { if (e && e.type !== 'blur') delete yb[e.pointerId]; else yb = {}; hold = Object.keys(yb).length > 0; }
    // 飛ぶ合図は、空か 左の丸の上で 始まった指だけ。読み上げ・ひと休み・もどる・あそびかた などのボタンは 入れない（押しただけで 旗に 着かないように）
    function touch(e) { var q = e.target, el = q && q.closest ? q.closest('button,a,.mi-ov,.hkb,.so-l') : null; if (el && !pad.el.contains(el)) return; if (mode === 'play' || mode === 'demo') { yb[e.pointerId] = 1; hold = true; } if (mode === 'demo') { if (W.dt > 3.2) W.skip = true; } else if (mode === 'play') p.te = 0; }

    // ---------------- 上の 道のり：いま どこか・島まで あと どれくらい ----------------
    function michi() { var e = X.$('.so-l'); if (mode === 'end') { if (e) e.remove(); return; } if (!e) { e = document.createElement('div'); e.className = 'so-l'; e.setAttribute('role', 'img'); e.setAttribute('aria-label', 'しままでの みちのり'); e.innerHTML = '<u><s></s></u><img class="g" alt="" src="' + X.dir + 'img/gura.webp' + X.ver + '"><img class="h" alt="" src="' + X.dir + 'img/hata.webp' + X.ver + '">'; X.hud.appendChild(e); } var u = clamp(-p.z / (L - 40), 0, 1); e.style.setProperty('--u', u.toFixed(3)); e.classList.toggle('chik', u > 0.8); if (mode === 'play' && u > 0.8 && !W.chi && fuT <= 0 && !hako()) { W.chi = 1; koe('chika'); } }

    // ---------------- 始めの 10秒：①あの島の 旗へ ②左の 丸を 指で 動かして、輪を くぐって見せる ----------------
    function mie(v) { W.rings.forEach(function (o) { o.m.visible = v; }); }   // あの島を 見せる間は、輪と グライダーを かくす
    var mita = false; function hajime(full) { mode = 'demo'; pad.show(false); W.dt = W.ds = W.dv = 0; W.zoom = true; W.full = full; mie(false); koe('s1'); }
    function demoT(dt) {
      var d = W.dt += dt, o = W.rings[0]; if (d > 2.9 && W.zoom) { W.zoom = false; mie(true); pad.show(W.full); } if (d > 3.4 && (!W.full || W.skip)) return demoEnd();
      if (d > 3.6 && !W.ds) { W.ds = 1; W.dv = 9; W.go = o; koe('wa'); yubi(); } if (W.ds === 1 && !o.on) { W.ds = 2; W.go = null; W.de = d; } if (W.ds === 2 && d > W.de + 0.9 || d > 11) demoEnd();
      if (W.yu) { var q = clamp(p.vx / 8, -1, 1) * 34; W.yu.style.transform = 'translate(' + q + 'px,' + clamp(-p.vy / 6, -1, 1) * 20 + 'px)'; var b = pad.el.querySelector('.ar-s i,.ar-s b'); if (b) b.style.transform = W.yu.style.transform; }
    }
    // 左の 丸の上に 指の絵（見本の間と、止まって 待っている間）
    function yubi() { if (W.yu) return; var s = pad.el.querySelector('.ar-s'), r = s && s.getBoundingClientRect(), b = X.el.getBoundingClientRect(); if (!r || !r.width) return; var e = W.yu = document.createElement('img'); e.className = 'so-y'; e.alt = ''; e.src = X.dir + '../img/shizu/yubi.webp'; e.style.left = r.left - b.left + r.width / 2 + 'px'; e.style.top = r.top - b.top + r.height / 2 + 'px'; X.hud.appendChild(e); }
    function yubiOff() { if (!W || !W.yu) return; W.yu.remove(); W.yu = null; var b = pad.el.querySelector('.ar-s i,.ar-s b'); if (b) b.style.transform = ''; }
    function demoEnd() { yubiOff(); mode = 'play'; pad.show(true); mie(true); W.zoom = W.skip = false; W.go = null; W.rings.forEach(function (o) { if (o.z > p.z) o.on = o.m.visible = false; }); p.te = 0; koe('go'); if (!W.full && !W.re) X.later(function () { if (mode === 'play' && !hako()) koe('wa'); }, 2600); save(); }
    function rings(dt) { W.rings.forEach(function (o) { if (!o.on) return; o.m.rotation.z = X.still ? 0 : t * 0.35; if (o.z > p.z + 4) { o.on = false; W.tuzu = 0; return; } if (near(o, 3.3)) { o.on = false; W.n++; W.tuzu++; W.bo = 2.4; save(); var m = o.m, u = Math.min(W.tuzu, 8); X.burst(o.x, o.y, o.z - 3, 8 + u, 5); X.tone([523, 587, 659, 784, 880, 1047, 1175, 1319][u - 1], 0.3, 0.14, 'triangle'); H.joy = 0.5; anim(0.4, function (u) { m.scale.setScalar(1 + u * 0.7); }, function () { m.visible = false; }); } }); W.nuno.rotation.y = X.still ? 0 : Math.sin(t * 1.3) * 0.16; W.beam.material.opacity = mode === 'end' ? 0.2 : 0.55 + Math.sin(t * 2) * 0.1; }
    function state() { return { z: p.z, x: p.x, y: p.y, n: W.n, ph: W.ph, o: W.rings.filter(function (o) { return !o.on; }).map(function (o) { return o.i; }) }; }   // ph＝輪の ならび（つづきからも 同じ）
    function save() { if (mode === 'play') X.mark(state()); }
    var keepT = 0;

    async function finish() {   // 着いた：旗のまわりで よろこび、宝箱が 開く
      mode = 'end'; W.et = 0; yubiOff(); if (AI) { AI.end(); AI = null; }   /* 待っていた宝箱の子は、着いたら帰る */  X.$('.mi-ps').style.display = 'none'; pad.show(false); koe('goal'); X.bgm('win'); H.joy = 99; await X.wait(2600); var w = W; anim(0.7, function (u) { w.futa.rotation.x = -1.9 * u * (2 - u); }); X.snd('get');
      for (var i = 0; i < 7; i++) { X.later(function () { X.burst(0, 8, GZ + 5, 22, 11, ['#ffd23d', '#fff3a8', '#ffb400']); X.tone(700 + Math.random() * 500, 0.14, 0.09, 'triangle'); }, i * 230); } await X.wait(3000); fuOff(); log.push({ q: { k: 'shima' }, ok: true });
      if (await X.result('しまに とうちゃく！', '<div class="bw-res"><div><span>' + F('くぐった 輪《わ》') + '</span><b>' + W.n + '</b></div></div>', { game: 'sora', lv: S.lv, score: W.n, right: part(log), total: 4, log: log })) start();
    }
    function part(l) { return l.some(function (x) { return x.ok; }) ? 4 : 0; }   // 着いたら いつも 同じ（輪の数では 変えない）
    // 問題の間（js/aida.js）：紙を やらなかった日だけ、宝箱の子が 来る。押した時だけ 1問。始めと 終わりの所、仲間が 話している間は 来ない
    var AI = null; function hako() { return !!document.querySelector('.hkb'); }
    function free() { return mode === 'play' && fuT <= 0 && !X.$('.mi-ov') && p.z < -30 && p.z > GZ + 170; }
    function tick(dt) {
      if (AI && mode === 'play' && AI.tick(dt, free(), !!X.$('.mi-ov'))) return; t += dt; anims(dt); if (!W) return; koT = Math.max(0, koT - dt); if (fuT > 0 && (fuT -= dt) <= 0) fuOff(); W.clouds.forEach(function (c) { c.visible = c.position.distanceTo(cam.position) > 15; });
      if (mode !== 'menu') { pad.tick(dt); if (mode === 'demo') demoT(dt); if (mode === 'end') W.et += dt; move(dt); rings(dt); michi(); if (mode === 'play') { if (W.idle > 1.5 && !hako()) yubi(); else if (!W.idle) yubiOff(); if (W.yu) W.yu.style.transform = 'translate(' + Math.sin(t * 2.4) * 30 + 'px,0)'; } if (mode === 'play' && p.z < GZ + 40) finish(); if ((keepT += dt) > 1) { keepT = 0; save(); } } pose(dt); camera(dt);
    }
    function play() { var re = X.re; X.re = null; if (re && re.z == null) { re = null; X.base = 0; }   /* 前の形の グライダーの つづき */  X.begin(S, 0); log = X.log = re ? re.log : []; an = []; world(re ? re.ph : null); yomikomi(); put(re ? re.x : 0, re && re.y || 11, re ? Math.max(re.z, GZ + 60) : 0); if (re) p.te = 99;   /* つづきからは 止まって 待つ。さわるまで 進まない（旗の前で 何もせずに 終わらない） */ if (AI) AI.end(); AI = X.opt.aida ? X.opt.aida('sora') : null; fv = fov; pad.show(true); X.bgm(root.Bgm && root.Bgm.LOOP && root.Bgm.LOOP.mini2 ? 'mini2' : 'field'); if (re) { W.re = 1; W.n = re.n || 0; W.rings.forEach(function (o) { if (re.o ? re.o.indexOf(o.i) >= 0 : o.z > p.z - 6) o.on = o.m.visible = false; }); mode = 'play'; koe('go'); } else { hajime(!mita); mita = true; } }
    async function start() { mode = 'menu'; if (pad) pad.show(false); an = []; fuOff(); damaru(); if (!Wd) X.sky('#3aa5ee', '#bfeaff', '#d8f5ff'); sc.fog = new T3.Fog(Wd ? sc.fog && sc.fog.color || '#c9efff' : '#c9efff', 420, 1900); world(); H.joy = 0; X.bgm('town'); await X.menu('すいすい グライダー', '見《み》えている 島《しま》の 旗《はた》まで、グライダーで 飛《と》んでいこう。', [], S); play(); }
    X.el.classList.add('mi-sm', 'mi-so'); X.el.addEventListener('pointerdown', touch, true); ['pointerup', 'pointercancel', 'blur'].forEach(function (k) { root.addEventListener(k, hanasu, true); });   /* ボタンが 止めても とどくように 先に聞く */ cam.far = 1500; pad = K.pad(X.el, { on: function () { return mode !== 'menu' && mode !== 'end' && !X.$('.mi-ov'); }, act: false }); pad.el.style.zIndex = 0; pad.show(false); pad.el.querySelector('.ar-j').remove();
    function size() { yubiOff(); fov = X.w / X.h < 0.8 ? 72 : 58; cam.fov = fv = fov; cam.updateProjectionMatrix(); } size();
    var G = { keep: save, men: men, start: start, tick: tick, S: S, size: size, say: function () { return BUN.s1[0]; }, btn: function () {}, mode: function () { return mode; }, part: part, get p() { return p; }, get W() { return W; }, pad: pad, put: put, onkoe: null,
      end: function () { owari = true; X.el.removeEventListener('pointerdown', touch, true); ['pointerup', 'pointercancel', 'blur'].forEach(function (k) { root.removeEventListener(k, hanasu, true); }); damaru(); if (AI) AI.end(); sc.fog = null; cam.far = far0; pad.close(); X.el.classList.remove('mi-sm', 'mi-so'); if (W) W.geo.forEach(function (g) { g.dispose(); }); own.forEach(function (o) { o.dispose(); }); } };
    return G;
  });
})(window);
