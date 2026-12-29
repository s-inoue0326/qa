// 乗り物ロボット（にっぽん・せかい アイランド）：駅で 新幹線のロボットに乗って 本物の線路の上を走る／遠くへは 飛行機のロボットで飛ぶ
//  本人 2026-12-28「世界や日本の地理や地図の移動に 乗り物のロボット」。負け・時間切れは無い。乗るだけにしない：走る方角を 自分で選び、通る県の名前と名物を見て、降りる駅を 自分で決める。着いたら 台まで歩いて答える
//  線路は nihon_sen.js（駅どうしの 線路の点）、駅は nihon_core.js の EKI。形は m/norimono.glb（頼み先：モンスターのスレッド）が来たら 入れかわる。それまでは 下の箱の形
//  H＝chizu.js から：{ C, GR, at(k), hy(x,z), geo(箱の文字列), nm(k), way(a,b), sen 線路の表 or null, cur(), help(o), arrive(k, 乗り物で) 台の所へ下ろす, hop(k) 名物を はねさせる, tr(k) 名物の言い方, lab(文) 下の札, part 立体（あれば） }
(function (root) {
  'use strict';
  // 仮の形（1＝1ます。x y z はば 高さ おく。正面 +z、足もと y=0）
  var BOX = {
    sinkansen_head: '#fdfdfd 0 .18 -.35 1.3 1 1.5;#fdfdfd 0 .18 .55 1.2 .74 .6;#fdfdfd 0 .18 1 .9 .42 .5;#5b3fa0 0 .74 .46 1.06 .3 .5;#ff9a3c 0 .46 -.35 1.34 .16 1.52;#ff6f8f 0 .3 -.35 1.34 .16 1.52;#ffd34a 0 1.18 -.35 .7 .07 1.3;#5b3fa0 0 .8 -.5 1.33 .22 1;#4a4f6a 0 0 0 1 .2 1.9;#ffe98a .34 .4 1.2 .16 .12 .14;#ffe98a -.34 .4 1.2 .16 .12 .14',
    sinkansen_mid: '#fdfdfd 0 .18 0 1.3 1 2.1;#ff9a3c 0 .46 0 1.34 .16 2.12;#ff6f8f 0 .3 0 1.34 .16 2.12;#ffd34a 0 1.18 0 .7 .07 1.9;#5b3fa0 0 .8 0 1.33 .22 1.7;#4a4f6a 0 0 0 1 .2 1.8',
    sinkansen_robo: '#fdfdfd 0 .9 0 .95 .85 .6;#ff9a3c 0 1.2 .02 .98 .14 .62;#ff6f8f 0 1.04 .02 .98 .14 .62;#ffd34a 0 1.42 .32 .3 .2 .06;#5b3fa0 .26 .1 0 .34 .8 .4;#5b3fa0 -.26 .1 0 .34 .8 .4;#fdfdfd .26 0 .08 .42 .24 .62;#fdfdfd -.26 0 .08 .42 .24 .62;#fdfdfd 0 1.78 0 .74 .56 .62;#5b3fa0 0 1.92 .3 .62 .26 .06;#8ff0ff .16 1.98 .34 .14 .14 .04;#8ff0ff -.16 1.98 .34 .14 .14 .04;#ffd34a 0 2.32 -.05 .2 .14 .5',
    sinkansen_arm_l: '#fdfdfd 0 -.62 0 .26 .7 .3;#ff9a3c 0 -.78 .02 .32 .22 .36', sinkansen_arm_r: '#fdfdfd 0 -.62 0 .26 .7 .3;#ff9a3c 0 -.78 .02 .32 .22 .36',
    hikouki: '#fdfdfd 0 .3 0 .8 .75 2.6;#fdfdfd 0 .38 1.45 .56 .52 .5;#5b3fa0 0 .7 1.2 .6 .24 .4;#58b7f2 0 .5 -.1 3.3 .12 .8;#ffd34a 1.55 .5 -.1 .22 .14 .82;#ffd34a -1.55 .5 -.1 .22 .14 .82;#58b7f2 0 .9 -1.25 .12 .8 .5;#58b7f2 0 .8 -1.25 1.4 .1 .45;#ff6f8f 0 .45 0 .84 .14 2.62;#4a4f6a .8 .24 .15 .3 .28 .7;#4a4f6a -.8 .24 .15 .3 .28 .7'
  };
  var SC = 0.85, LEN = 2.6 * SC, STEP = 0.5, TRAIN = '<svg class="no-t" viewBox="0 0 60 34"><path d="M4 27V9q0-4 4-4h26q9 0 21 17 2 5-4 5z" fill="#fff" stroke="#2b2340" stroke-width="3" stroke-linejoin="round"/><path d="M35 9q6 2 11 9H33V9z" fill="#5b3fa0"/><path d="M10 10h6v7h-6zM21 10h6v7h-6z" fill="#8fd0f5"/><path d="M5 22h48" stroke="#ff7a5c" stroke-width="3"/></svg>', ARROW = '<svg viewBox="0 0 48 48"><path d="M24 4 42 25H31v19H17V25H6z" fill="currentColor" stroke="#2b2340" stroke-width="3" stroke-linejoin="round"/></svg>';
  // 線路の高さ：地面より下にならず、坂は ゆるく（山は 高い橋で こえる）。h＝地面の並び、a・b＝両はしの高さ
  function deck(h, a, b) { var y = h.slice(), s = 0.5 * STEP, i, n = y.length; y[0] = Math.max(y[0], a || 0); y[n - 1] = Math.max(y[n - 1], b || 0); for (i = 1; i < n; i++) y[i] = Math.max(y[i], y[i - 1] - s); for (i = n - 2; i >= 0; i--) y[i] = Math.max(y[i], y[i + 1] - s); return y; }

  root.Norimono = function (A, H) {
    var X = A.X, T3 = X.T3, C = H.C, W = null, G = null, me = { on: false, S: null }, E = {}, NB = {}, ST = {}, cars = [], robo = null, body = null, arms = [], jet = null, R = null, V3 = new T3.Vector3(), eye = new T3.Vector3(), aim = new T3.Vector3(), first = true, stand = null, stT = 0, btn = null;
    function part(n) { return H.part && H.part[n] ? X.mesh(H.part[n]) : new T3.Mesh(H.geo(BOX[n]), X.mat); }
    function hgt(x, z) { return H.hy(Math.floor(x), Math.floor(z)); }

    // ---- 線路 ----
    function read() {
      Object.keys(H.sen).forEach(function (key) {
        var ab = key.split('-').map(Number), q = H.sen[key].split(',').map(function (s) { return s.split(' ').map(Number); }), l = [], i, j, d, n; for (i = 1; i < q.length; i++) { d = Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); n = Math.max(1, Math.round(d / STEP)); for (j = i > 1 ? 1 : 0; j <= n; j++) l.push([q[i - 1][0] + (q[i][0] - q[i - 1][0]) * j / n, 0, q[i - 1][1] + (q[i][1] - q[i - 1][1]) * j / n]); }
        for (n = 0; n < 14; n++) { d = l.map(function (p) { return p.slice(); }); for (i = 1; i < l.length - 1; i++) for (j = 0; j < 3; j += 2) l[i][j] = (d[i - 1][j] + d[i][j] * 2 + d[i + 1][j]) / 4; }   // 角を まるめる
        var h = l.map(function (p) { var m = 0; [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].forEach(function (o) { m = Math.max(m, hgt(p[0] + o[0], p[2] + o[1])); }); return Math.max(m, 1.6); }); E[key] = { a: ab[0], b: ab[1], l: l, h: h };
        (NB[ab[0]] = NB[ab[0]] || []).push(ab[1]); (NB[ab[1]] = NB[ab[1]] || []).push(ab[0]); ST[ab[0]] = l[0]; ST[ab[1]] = l[l.length - 1];
      });
      var top = {}, k, n; for (n = 0; n < 4; n++) for (k in E) { var e = E[k], y = deck(e.h, top[e.a], top[e.b]); top[e.a] = y[0]; top[e.b] = y[y.length - 1]; e.y = y; } for (k in E) { E[k].y = deck(E[k].h, top[E[k].a], top[E[k].b]); for (n = 0; n < 6; n++) { var yo = E[k].y.slice(); for (var j = 1; j < yo.length - 1; j++) E[k].y[j] = Math.max(E[k].h[j], (yo[j - 1] + yo[j] * 2 + yo[j + 1]) / 4); } E[k].l.forEach(function (p, i) { p[1] = E[k].y[i] + 0.06; }); }
      // 県の内がわに 入っていない所（線路の ますは あらいので）は、通る県だけを 言う
      for (k in E) { var o = [E[k].a, E[k].b].concat(C.TORU[k] || []), last = E[k].a, ls = E[k].l; E[k].k = ls.map(function (p, i) { var c = H.GR.get(Math.floor(p[0]), Math.floor(p[2])), u = i / (ls.length - 1); (C.TORU[k] || []).forEach(function (t) { if (!C.EKI[t] && u > 0.35 && u < 0.65) c = t; }); if (o.indexOf(c) >= 0 && !(c === E[k].a && last !== E[k].a) && last !== E[k].b) last = c; return last; }); }
    }
    function path(a, b) { var e = E[a + '-' + b], r = !e; e = e || E[b + '-' + a]; return { l: r ? e.l.slice().reverse() : e.l, k: r ? back(e.k) : e.k }; } function back(k) { return k.slice().reverse(); }
    // 線路の絵：灰色の床・青い2本の線・柱。1つの区間で 網目1つ
    function rails(w) {
      var P = [], K = [], I = [], N = [], c = new T3.Color(), ks = Object.keys(E); ks.forEach(function (key, no) {   // 8つの区間ごとに 1つの網目（描く回数を へらす）
        var l = E[key].l, up = []; function quad(a, b, x0, x1, y0, y1, z0, z1, col, n) { c.set(col); var s = P.length / 3; [[a, x0, y0], [a, x1, y1], [b, x1, y1], [b, x0, y0]].forEach(function (q) { var p = q[0], t = p.t; P.push(p[0] + t[1] * q[1], p[1] + q[2], p[2] - t[0] * q[1]); K.push(c.r, c.g, c.b); N.push(n[0] === 'u' ? 0 : t[1] * n[1], n[0] === 'u' ? 1 : 0, n[0] === 'u' ? 0 : -t[0] * n[1]); }); I.push(s, s + 2, s + 1, s, s + 3, s + 2); }
        l.forEach(function (p, i) { var a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; p.t = [(b[0] - a[0]) / d, (b[2] - a[2]) / d]; });
        for (var i = 0; i < l.length - 1; i += 2) { var a = l[i], b = l[Math.min(l.length - 1, i + 2)]; quad(a, b, -0.54, 0.54, 0, 0, 0, 0, i % 4 ? '#dfe3ec' : '#d2d7e2', 'u'); quad(a, b, -0.38, -0.26, 0.03, 0.03, 0, 0, '#3f6fd0', 'u'); quad(a, b, 0.26, 0.38, 0.03, 0.03, 0, 0, '#3f6fd0', 'u'); quad(a, b, 0.54, 0.54, 0, -0.3, 0, 0, '#8d94a6', ['s', 1]); quad(a, b, -0.54, -0.54, -0.3, 0, 0, 0, '#8d94a6', ['s', -1]); if (i % 6 === 0 && a[1] - hgt(a[0], a[2]) > 0.7) up.push([a[0], Math.max(0, hgt(a[0], a[2])), a[2], a[1]]); }
        up.forEach(function (u) { PIL.push(u); }); if (no % 8 !== 7 && no < ks.length - 1) return; var g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeBoundingSphere(); G.add(new T3.Mesh(A.keep(g), RM)); P = []; K = []; I = []; N = [];
      });
    }
    var RM = A.keep(X.mat.clone()), PIL = [], PM = null, PG = A.keep(new T3.BoxGeometry(0.5, 1, 0.5)), PMt = A.keep(new T3.MeshLambertMaterial({ color: '#a3a9b8' })); RM.side = T3.DoubleSide;
    // 線路や柱が 主人公の手前に来たら、そこだけ 網の目に すかす（uP＝カメラから見た 主人公の場所。乗っている間は しない）
    var UP = { value: new T3.Vector3() }; [RM, PMt].forEach(function (m) { m.onBeforeCompile = function (s) { s.uniforms.uP = UP; s.fragmentShader = 'uniform vec3 uP;\n' + s.fragmentShader.replace('void main() {', 'void main() {\n vec3 qP = -vViewPosition; float qT = dot(qP, uP) / max(dot(uP, uP), 0.01); if (uP.z < -0.5 && qT > 0.05 && qT < 0.96 && length(qP - uP * qT) < 1.25 && mod(floor(gl_FragCoord.x / 2.0) + floor(gl_FragCoord.y / 2.0), 4.0) > 0.5) discard;\n'); }; m.customProgramCacheKey = function () { return 'no-sukasi'; }; });
    function see() { if (me.on) UP.value.set(0, 0, 0); else UP.value.set(A.p.x, A.p.y + 0.9, A.p.z).applyMatrix4(X.cam.matrixWorldInverse); }
    function pillars() { var m = new T3.Matrix4(); PM = new T3.InstancedMesh(PG, PMt, Math.max(1, PIL.length)); PM.frustumCulled = false; PM.count = PIL.length; PIL.forEach(function (u, i) { var h = u[3] - u[1] - 0.2; m.makeScale(1, h, 1).setPosition(u[0], u[1] + h / 2, u[2]); PM.setMatrixAt(i, m); }); G.add(PM); }

    // ---- 世界に置く ----
    me.put = function (w) {
      W = w; me.on = false; X.el.classList.remove('no-on'); R = null; stand = null; first = true; G = new T3.Group(); w.g.add(G); cars = []; arms = []; PIL = [];
      if (H.sen) { if (!Object.keys(E).length) read(); rails(w); pillars(); ['sinkansen_head', 'sinkansen_mid', H.part && H.part.sinkansen_tail ? 'sinkansen_tail' : 'sinkansen_head'].forEach(function (n, i) { var g = new T3.Group(), m = part(n); if (i === 2 && n === 'sinkansen_head') m.rotation.y = Math.PI; g.add(m); g.scale.setScalar(SC); g.visible = false; G.add(g); cars.push(g); });
        robo = new T3.Group(); body = new T3.Group(); body.add(part('sinkansen_robo')); [1, -1].forEach(function (s) { var a = new T3.Group(); a.add(part(s > 0 ? 'sinkansen_arm_l' : 'sinkansen_arm_r')); a.position.set(s * 0.598, 0.924, 0.036); a.userData.s = s; body.add(a); arms.push(a); }); robo.add(body); robo.scale.setScalar(SC); robo.visible = false; G.add(robo); }
      jet = new T3.Group(); jet.add(part('hikouki')); jet.scale.setScalar(0.95); jet.visible = false; G.add(jet); if (!btn && H.sen) make();
    };
    function make() { btn = document.createElement('button'); btn.className = 'nh-f no-b'; btn.hidden = true; ['pointerdown', 'touchstart', 'mousedown'].forEach(function (k) { btn.addEventListener(k, function (e) { e.stopPropagation(); }); }); btn.onclick = function (e) { e.stopPropagation(); btn.blur(); if (A.mode !== 'play' || A.busy) return; if (me.on) { if (R && R.f === 'go') { R.off = !R.off; X.tone(R.off ? 880 : 520, 0.1, 0.09, 'triangle'); face(); } } else { var k = near(); if (k && den()) board(k); else if (k) { X.tone(330, 0.16, 0.08, 'triangle', 280); A.tip('電気《でんき》が 足《た》りないよ。歩《ある》くと たまるよ', 5); } } }; X.el.appendChild(btn); }
    function face() { X.el.classList.toggle('no-on', me.on); if (!btn) return; var t = me.on ? R && R.f === 'go' ? R.off ? '<b>●</b> つぎで おりるよ' : 'つぎの 駅《えき》で おりる' : '' : den() ? TRAIN + 'しんかんせんに のる' + bar() : TRAIN + 'あるくと のれるよ' + bar(); if (btn.t !== t) { btn.t = t; btn.innerHTML = X.F(t); btn.classList.toggle('on', !!(R && R.off)); btn.classList.toggle('off', !me.on && !den()); } btn.hidden = !t; }
    // いま 乗れる駅（台か線路の駅の近く。そこまで 歩いて来た＝歩いて着いた駅）
    function near() { if (!H.sen || !A.p || !A.p.on) return 0; var b = 0, m = 9; Object.keys(ST).forEach(function (k) { var d = Math.hypot(H.at(k)[0] + 0.5 - A.p.x, H.at(k)[1] + 0.5 - A.p.z), e = Math.hypot(ST[k][0] - A.p.x, ST[k][2] - A.p.z); if ((d < 3.4 || e < 2.4) && Math.min(d, e) < m) { m = Math.min(d, e); b = +k; } }); return b; }

    // ---- 電気：歩くと たまる（乗るだけになって 歩く量が へるのを ふせぐ。Claude の案 2026-12-28、数は ためして変えてよい）。1回乗ると 1つ使う。はじめは1つ、2つまで ----
    function need() { return H.kid() ? 16 : 40; } function den() { var q = W.q; if (!(q.den >= 0)) q.den = 1; if (!(q.ar >= 0)) q.ar = 0; return q.den; }
    var ax = null, az = 0; function walk() { var p = A.p; if (me.on) { ax = null; return; } if (ax == null) { ax = p.x; az = p.z; return; } var d = Math.hypot(p.x - ax, p.z - az); /* とびながら 歩いた分も 数える。3ますより 長い時は、飛行機や 落ちて もどった時 */ if (d < 1) return; ax = p.x; az = p.z; if (d > 3 || den() > 1) return; W.q.ar += d; if (W.q.ar >= need()) { W.q.ar = 0; W.q.den++; X.tone(784, 0.12, 0.07, 'sine'); X.later(function () { X.tone(1175, 0.2, 0.07, 'sine'); }, 110); if (W.q.den === 1) A.tip('電気《でんき》が たまった！ 新幹線《しんかんせん》に のれるよ', 5); A.save(); } }
    function bar() { var n = den(), u = n ? 1 : Math.min(1, W.q.ar / need()); return '<i class="no-d" style="--u:' + Math.round(u * 20) / 20 + '"></i>'; }

    // ---- 方角をえらぶ画面 ----
    function deg(a, b) { var p = H.at(a), q = H.at(b); return Math.atan2(q[0] - p[0], -(q[1] - p[1])) / Math.PI * 180; }
    function turn(d) { return '<i class="no-a" style="transform:rotate(' + Math.round(d) + 'deg)">' + ARROW + '</i>'; }
    function word(d) { return C.D8[((Math.round(d / 45) % 8) + 8) % 8]; }
    // お題へ 行くために おりる駅。沖縄のように 歩いて つながっていない県は 0（飛行機で行く）
    function goal(o) { return !o || C.AIRONLY && C.AIRONLY.indexOf(o.k) >= 0 ? 0 : C.EKI[o.k] ? o.k : close(o.k); }
    function lone(o) { return H.sen && !C.EKI[o.k] ? o.k : 0; }
    // お題の県に 駅が無い時の、いちばん近い駅
    function close(k) { var a = H.at(k); return +Object.keys(ST).sort(function (x, y) { var p = H.at(x), q = H.at(y); return Math.hypot(p[0] - a[0], p[1] - a[1]) - Math.hypot(q[0] - a[0], q[1] - a[1]); })[0]; }
    function board(k) { me.on = true; ax = null; R = { f: 'ask', at: k, from: 0, off: false, s: 0, v: 0, l: null, yaw: 0, t: 0 }; hide(); stand = k; panel(k, true); }
    function panel(k, start) {
      R.f = 'ask'; face(); var o = H.cur(), n = NB[k], sm = X.small, tg = goal(o), ds = tg ? steps(k, tg) : 0, me_ = R, nx = tg && tg !== k ? n.slice().sort(function (a, b) { return steps(a, tg) - steps(b, tg); })[0] : 0, far = nx ? Math.abs(((deg(k, nx) - deg(k, o.k)) % 360 + 540) % 360 - 180) > 60 : false, tip = !!nx && (H.easy(o) || !!R.hint || R.ds != null && ds > R.ds); if (tip) R.hint = true; R.ds = ds; var h = '<div class="mi-pn no-p"><p class="no-s">' + eki(k) + '</p><h2>どっちへ 走《はし》る？</h2>';
      if (o) h += '<p class="no-q">' + pic(o.k) + (tip ? turn(deg(k, nx)) : '') + '<span><b>' + H.nm(o.k) + '</b>' + (o.k === k ? 'は ここだよ' : !tg ? 'へは 飛行機《ひこうき》で 行《い》こう' : tg === k ? 'は、ここで おりて 歩《ある》こう' : tip ? 'へは ' + (sm ? 'こっち' : word(deg(k, nx)) + 'へ 走《はし》ろう') : 'は どっちかな？') + '</span></p>' + (!tg && o ? '<p class="no-n">海《うみ》の むこうで、線路《せんろ》が ないよ。地図《ちず》の ボタンから とべるよ</p>' : '') + (tip && far && !sm ? '<p class="no-n">' + H.nm(o.k) + 'は ' + H.way(k, o.k) + 'の ほう。でも 線路《せんろ》は まわり道《みち》だよ</p>' : '') + (lone(o) && nx ? '<p class="no-n">' + H.nm(o.k) + 'に 新幹線《しんかんせん》の 駅《えき》は ないよ。' + (tip ? H.nm(tg) + 'で おりて 歩《ある》こう' : '近《ちか》くの 駅《えき》で おりて 歩《ある》こう') + '</p>' : '');
      h += '<div class="no-r">' + n.map(function (b) { var d = deg(k, b); return '<button data-to="' + b + '">' + '<span>' + turn(d) + pic(b) + '</span><b>' + (sm ? word(d).replace(/[^《]*《([^》]+)》/g, '$1') : word(d)) + '</b><small>つぎは ' + H.nm(b) + '</small></button>'; }).join('') + '</div><div class="mi-c"><button class="no-o" data-off>' + (start ? 'やめる' : 'ここで おりる') + '</button></div></div>';
      var ov = X.ov(h, 'no-ov'); if (nx && !tip) setTimeout(function () { if (R === me_ && R.f === 'ask' && ov.isConnected) { R.hint = true; panel(k, start); } }, 15000);   // まよっている時だけ、15秒で 矢印が出る
      if (H.kid() && nx) setTimeout(function () { if (R === me_ && ov.isConnected) n.forEach(function (b) { if (steps(b, tg) < ds) ov.querySelector('[data-to="' + b + '"]').classList.add('no-g'); }); }, 7000);   // 5・6さい・1年：7秒えらべない時は、そっちの札が うごく
      ov.querySelectorAll('[data-to]').forEach(function (b) { b.onclick = function () { if (!R || R.f !== 'ask' || !b.isConnected) return; X.off(); if (start) W.q.den = Math.max(0, den() - 1); depart(k, +b.dataset.to, start); }; }); ov.querySelector('[data-off]').onclick = function () { if (!R || R.f !== 'ask') return; X.off(); if (start) { me.on = false; R = null; face(); } else getoff(k); };
    }
    // 駅の数でかぞえた 遠さ（まちがった方へ 行ったら 矢印を出すため）
    function steps(a, b) { var q = [a], d = {}; d[a] = 0; while (q.length) { var c = q.shift(); if (c === b) return d[c]; NB[c].forEach(function (n) { if (d[n] == null) { d[n] = d[c] + 1; q.push(n); } }); } return 99; }
    // 名物の絵（字を読まない子のため）：箱の並びを ななめ上から 平らにかく
    var PICS = {}; function pic(k) {
      if (PICS[k]) return PICS[k]; var c = document.createElement('canvas'), g = c.getContext('2d'), col = new T3.Color(), N = 132, F = []; c.width = c.height = N; function P(x, y, z) { return [(x - z) * 0.82, (x + z) * 0.42 - y]; }
      H.boxes(k).forEach(function (b) { var x0 = b[1] - b[4] / 2, x1 = b[1] + b[4] / 2, y0 = b[2], y1 = b[2] + b[5], z0 = b[3] - b[6] / 2, z1 = b[3] + b[6] / 2; F.push({ d: b[1] + b[3] + (y0 + y1) * 0.7 + (b[4] + b[6]) * 0.25, c: H.ink(b[0]), f: [[1, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)]], [0.86, [P(x0, y1, z1), P(x1, y1, z1), P(x1, y0, z1), P(x0, y0, z1)]], [0.72, [P(x1, y1, z1), P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1)]]] }); });
      F.sort(function (a, b) { return a.d - b.d; }); var xs = [], ys = []; F.forEach(function (f) { f.f.forEach(function (q) { q[1].forEach(function (p) { xs.push(p[0]); ys.push(p[1]); }); }); }); var a = Math.min.apply(0, xs), b = Math.max.apply(0, xs), e = Math.min.apply(0, ys), h = Math.max.apply(0, ys), z = Math.min((N - 8) / (b - a), (N - 8) / (h - e)), ox = (N - (b - a) * z) / 2 - a * z, oy = (N - (h - e) * z) / 2 - e * z;
      F.forEach(function (f) { f.f.forEach(function (q) { col.set(f.c); g.fillStyle = g.strokeStyle = 'rgb(' + [col.r, col.g, col.b].map(function (v) { return Math.round(255 * Math.pow(v, 1 / 2.2) * q[0]); }).join() + ')'; g.lineWidth = 0.8; g.beginPath(); q[1].forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0] * z + ox, p[1] * z + oy); }); g.closePath(); g.fill(); g.stroke(); }); }); return PICS[k] = '<img class="no-m" alt="" src="' + c.toDataURL() + '">';
    }
    function eki(k) { return X.small ? H.nm(k) + 'の えき' : C.EKI[k] + '駅《えき》<small>' + H.nm(k) + '</small>'; }

    // ---- 走る ----
    function hide() { A.p.vx = A.p.vz = 0; X.tip(''); }
    function depart(k, to, start) {
      var q = path(k, to), turnback = R.from === to; if (!R.l || turnback) { R.l = q.l; R.ks = q.k; R.s = 0; R.v = 0; } else { R.l = R.l.slice(-24).concat(q.l.slice(1)); R.ks = R.ks.slice(-24).concat(q.k.slice(1)); }
      if (R.l !== q.l) { R.s = (Math.min(24, R.l.length - q.l.length + 1) - 1) * STEP; } R.from = k; R.to = to; R.end = (R.l.length - 1) * STEP; R.off = false; R.done = false; if (start) { R.f = 'hen'; R.t = 0; X.snd('charge'); X.msg('へんけい！', 'ok dg', 0.9); } else { R.f = 'go'; } face();
    }
    function at(s) { var l = R.l, i = Math.max(0, Math.min(l.length - 1.001, s / STEP)), n = Math.floor(i), u = i - n, a = l[n], b = l[n + 1]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
    function place() {
      cars.forEach(function (g, i) { var s = R.s - i * LEN; g.visible = R.f !== 'ask' || s >= 0; if (s < 0) { g.visible = i === 0; s = Math.max(0, s); } if (!g.visible) return; var a = at(Math.max(0, s - 0.6)), b = at(Math.min(R.end, s + 0.6)), m = at(s); if (Math.hypot(b[0] - a[0], b[2] - a[2]) < 0.05) return; g.position.set(m[0], m[1] + 0.05 + (X.still || !R.v ? 0 : Math.sin(R.s * 5 + i) * 0.015), m[2]); g.rotation.order = 'YXZ'; g.rotation.set(-Math.max(-0.6, Math.min(0.6, Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2])))), Math.atan2(b[0] - a[0], b[2] - a[2]), 0); var f = cars[i - 1]; if (f && f.visible && Math.hypot(f.position.x - g.position.x, f.position.z - g.position.z) < LEN * 0.8) g.visible = false; });   // 駅で するどく曲がる時、車両どうしが めりこむ間は 後ろを 出さない
      var m = at(R.s); A.p.x = m[0]; A.p.z = m[2]; A.p.y = -3; A.p.on = false;   // 主人公は 中に乗っている（床の下に かくす）
    }
    function go(dt) {
      var o = H.cur(), k = R.to, left = R.end - R.s, tgt = goal(o), auto = H.kid() && k === tgt, stopHere = R.off || auto || NB[k].length !== 2 || k === C.START || k === tgt, max = left < 3.2 ? stopHere ? Math.max(0.8, left * 2.2)  : 2.8 : R.s < 3 && R.v < 4 ? 4 : 6.8; if (X.small) max *= 0.8;
      R.v += Math.max(-22 * dt, Math.min(7 * dt, max - R.v)); R.s = Math.min(R.end, R.s + R.v * dt); var i = Math.min(R.ks.length - 1, Math.round(R.s / STEP)), c = R.ks[i]; if (c !== R.pr) { R.pr = c; pass(c); } if (!R.nk && (R.from === 41 && R.to === 42 || R.from === 42 && R.to === 41)) { R.nk = 1; A.tip('本物《ほんもの》は、佐賀県《さがけん》の 中《なか》で べつの 列車《れっしゃ》に のりかえるよ', 6, true); }
      if (left < 2.6 && !R.done) { R.done = true; H.hop(k); X.tone(660, 0.12, 0.07, 'sine'); X.later(function () { X.tone(880, 0.2, 0.07, 'sine'); }, 130); }
      R.hum = (R.hum || 0) - dt; if (R.hum <= 0) { R.hum = 0.34; X.tone(96 + R.v * 5, 0.2, 0.022, 'triangle'); }
      if (R.s >= R.end - 0.02) { R.pre = R.from; if (R.off || auto) return getoff(k); if (stopHere) { R.v = 0; X.snd('friend'); me.eki = (me.eki || 0) + 1; var r0 = R, op = function () { if (R === r0) panel(k); }; if (me.eki % 5 || !A.toi) return op(); R.f = 'toi'; return A.toi(op, op); } var nx = NB[k].filter(function (n) { return n !== R.from; })[0]; depart(k, nx); }
    }
    // 通っている県：下の札に 名前と名物。小さい子には 声でも
    function pass(k) { H.lab(X.small ? '<b>' + H.nm(k) + '</b><small>' + H.tr(k) + '</small>' : 'いま <b>' + C.name(k) + '</b><small>' + (C.EKI[k] ? H.tr(k) : '新幹線《しんかんせん》は 通《とお》るけれど、駅《えき》は ないよ') + '</small>'); me.now = k; if (X.small) { X.quiet(); X.read(); } }
    function getoff(k) { R.f = 'off'; R.t = 0; R.k = k; R.v = 0; face(); X.snd('get'); X.msg(X.small ? H.nm(k) + '！' : eki(k), 'ok dg', 1.6); }

    // ---- 飛行機：地図の上を まっすぐ。下を通る国や県の名前が出る ----
    me.fly = function (k, name) { var p = A.p, a = H.at(k), d = Math.hypot(a[0] + 0.5 - p.x, a[1] + 0.5 - p.z); me.on = true; X.tip(''); R = { f: 'fly', u: 0, k: k, a: [p.x, p.y, p.z], b: [a[0] + 0.5, H.hy(a[0], a[1]), a[1] + 0.5], sec: X.still ? 3 : Math.max(3.5, Math.min(8, d / 14)), yaw: Math.atan2(-(a[0] + 0.5 - p.x), -(a[1] + 0.5 - p.z)), pr: 0, t: 0 }; face(); X.snd('charge'); X.msg('✈ ' + name, 'ok dg', 1.3); cars.forEach(function (g) { g.visible = false; }); if (robo) robo.visible = false; };
    // 飛ぶ前に 1問（2〜4年）：行き先は 地図の どっち？ 4つの方角から。まちがえても へらない、うすくなるだけ
    me.ask = function (k, name, ok) {
      var p = A.p, a = H.at(k), i = ((Math.round(Math.atan2(a[0] + 0.5 - p.x, -(a[1] + 0.5 - p.z)) / Math.PI * 4) % 8) + 8) % 8, l = [i], q = [(i + 4) % 8, (i + 2) % 8, (i + 6) % 8, (i + 1) % 8, (i + 7) % 8], n; q = [q[0], q[1 + Math.floor(Math.random() * 2)], q[3 + Math.floor(Math.random() * 2)]]; l = l.concat(q).sort(function (x, y) { return x - y; });
      var ov = X.ov('<div class="mi-pn no-p"><h2>どっちへ とぶ？</h2><p class="no-q"><span><b>' + name + '</b>は、いまの 所《ところ》から 地図《ちず》で どっち？</span></p><div class="no-r no-4">' + l.map(function (d) { return '<button data-d="' + d + '">' + turn(d * 45) + '<b>' + C.D8[d] + '</b></button>'; }).join('') + '</div><p class="no-n" hidden></p><div class="mi-c"><button data-off>やめる</button></div></div>', 'no-ov');
      ov.querySelectorAll('[data-d]').forEach(function (b) { b.onclick = function () { if (+b.dataset.d === i) { X.off(); X.snd('get'); ok(); } else { b.disabled = true; X.tone(330, 0.16, 0.1, 'triangle', 280); n = ov.querySelector('.no-n'); n.hidden = false; n.innerHTML = X.F('そっちは ' + C.D8[+b.dataset.d] + '。地図《ちず》の 上《うえ》が 北《きた》だよ'); } }; }); ov.querySelector('[data-off]').onclick = function () { X.off(); };
    };
    function flying(dt) {
      R.u = Math.min(1, R.u + dt / R.sec); var e = R.u * R.u * (3 - 2 * R.u), h = Math.min(1, Math.sin(R.u * Math.PI) * 1.5) * 15, x = R.a[0] + (R.b[0] - R.a[0]) * e, z = R.a[2] + (R.b[2] - R.a[2]) * e, y = R.a[1] + (R.b[1] - R.a[1]) * e + h; jet.visible = true; jet.position.set(x, y, z); jet.rotation.order = 'YXZ'; jet.rotation.set(-Math.cos(R.u * Math.PI) * 0.35 * (h < 14.9 ? 1 : 0), R.yaw + Math.PI, X.still ? 0 : Math.sin(R.u * 9) * 0.06); A.p.x = x; A.p.z = z; A.p.y = -3; A.p.on = false;
      R.t -= dt; var c = H.GR.get(Math.floor(x), Math.floor(z)) || -1; if (c !== R.pr && R.t <= 0) { R.pr = c; R.t = 0.55; H.lab(H.under(c)); me.now = c; } if (R.u >= 1) { var k = R.k; end(); H.arrive(k, true); }
    }
    function end() { me.on = false; R = null; cars.forEach(function (g) { g.visible = false; }); if (jet) jet.visible = false; stand = null; face(); H.lab(''); }

    // ---- 1コマ。乗っている間は true ----
    me.tick = function (dt) {
      if (!me.on || !R) return false; W.idle = 0;
      if (R.f === 'fly') { flying(dt); return true; }   // 飛行機の R.t は のこり時間。ここでは 足さない
      R.t += dt;
      if (R.f === 'hen') { if (R.t > 0.8) { R.f = 'go'; robo.visible = false; place(); X.burst(at(0)[0], at(0)[1] + 0.8, at(0)[2], 26, 5, ['#fff3a0', '#ffffff', '#ff9a3c']); face(); } return true; }
      if (R.f === 'go') { go(dt); if (R && R.f !== 'ask' && R.l) place(); return true; }
      if (R.f === 'off') { if (R.t > 0.35) { var k = R.k; end(); H.arrive(k, true); stand = k; W.q.rs = k; if (X.opt.onRide) X.opt.onRide('shin'); /* はじめて乗った子に レールルが 仲間になる（あそぶページの C.morau。1回だけ） */ stT = 0; X.burst(ST[k][0], ST[k][1] + 1, ST[k][2], 26, 5, ['#fff3a0', '#ffffff', '#ff9a3c']); } return true; }
      return true;
    };
    // ロボットの立つ所：ふつうは線路の駅。手前（南）や そばに 名物があって かくれる駅・主人公を かくす駅は、台の まわりの 見える所へ
    var SP = {}; function spot(k) {
      if (SP[k]) return SP[k]; var s = ST[k], a = H.at(k), y0 = H.hy(a[0], a[1]), O = [], D = [], L = []; Object.keys(E).forEach(function (e) { E[e].l.forEach(function (p) { if (Math.abs(p[0] - a[0]) < 6 && Math.abs(p[2] - a[1]) < 9) L.push(p); }); });
      for (var i = 1; i <= C.P.length; i++) { var q = H.at(i); if (q && Math.abs(q[0] - a[0]) < 9 && Math.abs(q[1] - a[1]) < 11) { O.push([q[0] + 0.5, q[1] - 0.7]); D.push([q[0] + 0.5, q[1] + 0.5]); } }
      function bad(x, z, h) { var n = 0; O.forEach(function (o) { var dx = Math.abs(o[0] - x), dz = o[1] - z; if (dx < 1.9 && dz > -1.7 && dz < 4.2) n += 2.2 - dx; }); var ux = Math.abs(x - a[0] - 0.5), uz = z - a[1] - 0.5; if (ux < 1.7 && uz > 0.3 && uz < 6) n += 3 - ux; if (L.some(function (p) { var d = p[2] - z; return Math.abs(p[0] - x) < 0.9 && d > 0.7 && d < 4.5 && p[1] - h > 0.5 + d * 0.1; })) n += 1.2; var y = h + 0.9, cx = a[0] + 0.5, cz = a[1] + 7.6, cy = y0 + 4.6; for (var j = 1; j < 14; j++) { var u = j / 18; if (hgt(x + (cx - x) * u, z + (cz - z) * u) > y + (cy - y) * u) { n += 2; break; } } return n; }   // 最後は カメラまでの 見通し（山にかくれないか）   // 台の手前に立つと 主人公が かくれる
      var b = [s[0], s[1], s[2]], m = bad(s[0], s[2], s[1]); if (m > 0.4) [[2, 0], [-2, 0], [2, 1], [-2, 1], [3, 0], [-3, 0], [2, 2], [-2, 2], [3, 1], [-3, 1]].forEach(function (d, i) { var x = a[0] + 0.5 + d[0], z = a[1] + 0.5 + d[1], h = H.hy(a[0] + d[0], a[1] + d[1]); if (!h || Math.abs(h - y0) > 1 || D.some(function (q) { return Math.hypot(q[0] - x, q[1] - z) < 1.3; })) return; var v = bad(x, z, h) + i * 0.02; if (v < m - 0.3) { m = v; b = [x, h, z]; } });
      return SP[k] = b;
    }
    me.spot = spot; me.jet = !!(H.part && H.part.hikouki);
    // 駅で待つロボット：1体だけ
    me.spin = function (dt, t) {
      var play = A.mode === 'play'; if (!G) return; if (!play) { if (robo) robo.visible = false; if (btn) btn.hidden = true; return; } if (!H.sen) return; walk(); see(); var hen = R && R.f === 'hen';
      if (!me.on || hen || R && R.f === 'ask' && !R.l) {
        // 立っているのは、はじめは出発の駅、乗った後は 降りた駅の 1か所だけ。歩いても 付いて来ない（本人 2026-12-29「動くたびに ぴょこって出てきて 変な感じ」。前は 近い駅へ 次々に 出直していた）。ほかの駅では「のる」を押した時に来る
        if (!me.on) { var b = W.q.rs && ST[W.q.rs] ? W.q.rs : ST[C.START] ? C.START : close(C.START); if (Math.hypot(ST[b][0] - A.p.x, ST[b][2] - A.p.z) > 40) b = 0; if (b !== stand) { stand = b; stT = 1.6; } }
        robo.visible = !!stand; if (!stand) { if (!me.on) face_(0); return; } var s = spot(stand), a = Math.atan2(A.p.x - s[0], A.p.z - s[2]), nearBy = Math.hypot(A.p.x - s[0], A.p.z - s[2]) < 6; stT += dt; var go_ = hen ? Math.min(1, R.t / 0.6) : 0, t0 = ST[stand]; robo.position.set(s[0] + (t0[0] - s[0]) * go_, s[1] + (t0[1] - s[1]) * go_, s[2] + (t0[2] - s[2]) * go_); robo.rotation.y = hen ? R.t * 9 : a; body.position.y = X.still ? 0 : hen ? Math.sin(Math.min(1, R.t / 0.8) * Math.PI) * 1.2 : Math.abs(Math.sin(t * 2)) * 0.06; body.scale.setScalar(hen ? 1 - Math.max(0, R.t - 0.55) * 2 : Math.min(1, stT * 4)); var hi = stT < 1.6 && !X.still; arms.forEach(function (g) { var s = g.userData.s; g.rotation.z = hi ? s * (2.5 + Math.sin(t * 10) * 0.25) : nearBy && s > 0 && !X.still ? s * (2.3 + Math.sin(t * 7) * 0.4) : s * 0.12; });
        if (!me.on) face_(near());
      } else robo.visible = false;
    };
    function face_(k) { var o = H.cur(); if (!k || !o || o.ok || A.busy) { btn.hidden = true; return; } face(); if (first && den() && !A.tipOn) { first = false; A.tip('ロボットの 新幹線《しんかんせん》に のれるよ。「のる」を おそう', 7); } }
    // カメラ：後ろ斜め上から。北の向き（方位じしゃく）は A.cm.yaw を見ている
    me.cam = function (cam, dt) {
      if (!R || (R.f === 'ask' || R.f === 'hen') && !R.l) return false; var nar = X.w / X.h < 0.8, x, y, z, want; if (R.f === 'fly') { x = jet.position.x; y = jet.position.y; z = jet.position.z; want = R.yaw; } else { var m = at(R.s), f = at(Math.min(R.end, R.s + 2.5)), b = at(Math.max(0, R.s - 1)); x = m[0]; y = m[1] + 0.6; z = m[2]; want = Math.atan2(-(f[0] - b[0]), -(f[2] - b[2])); }
      if (!R.cam) { R.cam = 1; R.yaw = want; R.cy = y; } var d = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw)); R.yaw += d * (1 - Math.exp(-dt * 2.2)); R.cy += (y - R.cy) * (1 - Math.exp(-dt * 4)); var far = R.f === 'fly' ? 10 : nar ? 11.5 : 10.2, up = R.f === 'fly' ? 5.5 : nar ? 8 : 6.6, fx = -Math.sin(R.yaw), fz = -Math.cos(R.yaw); eye.set(x - fx * far, 0, z - fz * far); eye.y = Math.max(R.cy + up, hgt(eye.x, eye.z) + 1.6); aim.set(x + fx * 1.6, R.cy + (R.f === 'fly' ? -2.4 : -0.5), z + fz * 1.6);
      var ty = R.cy + 0.6, nr = 1; eye.y = Math.max(eye.y, 0); for (var i = 3; i < 23; i++) { var u = i / 20; if (hgt(x + (eye.x - x) * u, z + (eye.z - z) * u) + 0.7 > ty + (eye.y - ty) * u && hgt(x + (eye.x - x) * u, z + (eye.z - z) * u) + 0.2 > ty) { nr = Math.max(0.3, u - 0.18); break; } }   // 列車との間に 山（富士山など）が入る時は、山の手前まで 列車に近づく
      R.nr = R.nr == null ? nr : R.nr + (nr - R.nr) * (1 - Math.exp(-dt * (nr < R.nr ? 14 : 1.6))); eye.x = x + (eye.x - x) * R.nr; eye.z = z + (eye.z - z) * R.nr; eye.y = Math.max(ty + (eye.y - ty) * (0.35 + 0.65 * R.nr), hgt(eye.x, eye.z) + 1.2); cam.position.copy(eye); cam.lookAt(aim); A.cm.yaw = R.yaw; return true;
    };
    me.say = function () { return R && me.now && (R.f === 'go' || R.f === 'fly') ? me.now > 0 ? H.nm(me.now) : 'うみの うえ' : ''; };
    // 地図の画面に 線路と駅を かく。pt(x, z)→[px, py]
    me.draw = function (g, pt, Z) { if (!H.sen) return; if (!Object.keys(E).length) read(); [[Z * 1.3, '#ffffff'], [Z * 0.7, '#2f63c8']].forEach(function (s) { g.strokeStyle = s[1]; g.lineWidth = s[0]; g.lineJoin = g.lineCap = 'round'; Object.keys(E).forEach(function (k) { g.beginPath(); E[k].l.forEach(function (p, i) { var q = pt(p[0], p[2]); g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.stroke(); }); }); Object.keys(ST).forEach(function (k) { var q = pt(ST[k][0], ST[k][2]); g.fillStyle = '#ffffff'; g.strokeStyle = '#2f63c8'; g.lineWidth = Z * 0.35; g.beginPath(); g.arc(q[0], q[1], Z * 0.8, 0, 7); g.fill(); g.stroke(); }); };
    me.near = near; me.board = board; me.NB = NB; me.ST = ST; me.E = E; Object.defineProperty(me, 'R', { get: function () { return R; } });
    me.stop = function () { if (btn) btn.remove(); btn = null; me.on = false; R = null; X.el.classList.remove('no-on'); };
    return me;
  };
  root.Norimono.deck = deck; if (typeof module !== 'undefined') module.exports = root.Norimono;
})(typeof window === 'undefined' ? globalThis : window);
