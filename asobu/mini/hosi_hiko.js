// ほしぞら アイランドの「星の戦闘機」：広場から広場へ、地図の上を 飛んで行く。とちゅうで 隕石を うち、星や星座の もんだい（4つから えらんで うつ）を 3回
//  本人 2026-12-28 09:57・09:58「戦闘機みたいな飛行機でもいい。ちょっとシューティングゲームっぽい感じでも」。負け・点数・時間切れは 無い（ぶつかっても ゆれるだけ、まちがえた札は うすくなる）
//  うち方：隕石は 自動で たまが出る。もんだいの札は、ねらいを 1秒 合わせる（丸を 倒したままでも、はなしても よい。青い「うつ」でも すぐ うてる）。さわらない子の分は うたない。16秒で 答えを 見せて 先へ
(function (root) {
  'use strict';
  // 形：名前・見分け方
  var KA = { sasori: ['さそり座《ざ》', '長《なが》い Sの 形《かたち》', 'へびみたいに くねくね'], haku: ['はくちょう座《ざ》', '大《おお》きな 十字《じゅうじ》の 形《かたち》', 'ばってん みたいな かたち'], hokuto: ['北斗七星《ほくとしちせい》', 'ひしゃくの 形《かたち》', 'おたまの かたち'], kasio: ['カシオペヤ座《ざ》', 'Wの 形《かたち》', 'ギザギザの かたち'], orion: ['オリオン座《ざ》', 'まん中《なか》に 3つ ならんだ 星《ほし》', 'まんなかに ほしが 3つ'] };
  var IRO = { aka: ['赤《あか》い 星《ほし》', '#ff5a45'], ao: ['青白《あおじろ》い 星《ほし》', '#8fc0ff'], ki: ['黄色《きいろ》い 星《ほし》', '#ffe07a'], shiro: ['白《しろ》い 星《ほし》', '#ffffff'] };
  // 行き先ごとの 3回：new＝これから行く広場の形（見分け方つき）、mae＝もう見た形（思い出す）、iro・hikari＝星の色と 明るさ
  var MON = { natsu: [['iro', 'aka'], ['mae', 'sasori'], ['new', 'haku']], kita: [['mae', 'haku'], ['hikari', 0], ['new', 'hokuto']], fuyu: [['mae', 'hokuto'], ['mae', 'kasio'], ['new', 'orion']], tokei: [['iro', 'ao'], ['mae', 'orion'], ['mae', 'kasio']] };
  function mix(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  // もんだい：{ q 問い, h 見分け方, l 4つの札, a 答えの番号, n(i) 札の名前 }。easy＝見分け方を はじめから 出す
  function mon(m, easy) {
    var k = m[0], v = m[1], l, r;
    if (k === 'iro') { l = mix(Object.keys(IRO)); r = { q: '<b>' + IRO[v][0] + '</b>を うとう', h: v === 'aka' ? 'アンタレスと 同《おな》じ 色《いろ》' : 'リゲルと 同《おな》じ 色《いろ》', n: function (i) { return IRO[l[i]][0]; } }; easy = true; }
    else if (k === 'hikari') { l = mix([0, 1, 2, 3]); r = { q: '<b>いちばん 明《あか》るい 星《ほし》</b>を うとう', h: 'この 地図《ちず》では、大《おお》きいほど 明《あか》るい 星《ほし》', no: 'もっと 大《おお》きい 星《ほし》を さがそう', n: function (i) { return (l[i] + 1) + 'ばんめに 明《あか》るい 星《ほし》'; } }; easy = true; }
    else { l = mix([v].concat(mix(Object.keys(KA).filter(function (z) { return z !== v; })).slice(0, 3))); r = { q: '<b>' + KA[v][0] + '</b>を うとう', h: KA[v][easy ? 2 : 1], n: function (i) { return KA[l[i]][0]; } }; }
    r.k = k; r.l = l; r.a = l.indexOf(v); r.easy = easy || k === 'new'; return r;
  }
  root.HosiHiko = function (A, H) {   // H：{ C, put, geo, kn, read, still }
    var X = A.X, T3 = X.T3, C = H.C, me = { on: false }, g = null, jet = null, cam_ = new T3.Vector3(), look_ = new T3.Vector3(), v3 = new T3.Vector3(), W = null, S = null, DZ = 24, pl = [], cv = [], st = null, rk = [], bl = [], aim = null, bar = null, M = new T3.Matrix4(), Q = new T3.Quaternion(), E = new T3.Euler(), SC = new T3.Vector3();
    var JET = 'e9edf7 0 -.35 -.3 .8 .7 3.4;e9edf7 0 -.25 -2.3 .55 .5 1;ff6a4d 0 -.15 -3 .3 .3 .6;58b7f2 0 .25 -.9 .5 .4 1.1;cfd6ea 1.300 -.15 .5 1.900 .16 1.3;cfd6ea -1.300 -.15 .5 1.900 .16 1.3;ff6a4d 2.300 -.2 .6 .22 .3 1.5;ff6a4d -2.300 -.2 .6 .22 .3 1.5;ff6a4d .5 .2 1.1 .14 .8 .8;ff6a4d -.5 .2 1.1 .14 .8 .8;4a4f6a .25 -.3 1.5 .4 .45 .5;4a4f6a -.25 -.3 1.5 .4 .45 .5;ffd84a .25 -.22 1.85 .26 .28 .3;ffd84a -.25 -.22 1.85 .26 .28 .3';
    var ROCK = 'c98f5a 0 -.6 0 1.300 1.2 1.2;e0a870 .3 -.3 .2 1.2 1 1.1;a06a48 -.4 -.5 -.2 .9 .8 1';
    var RG = A.keep(new T3.RingGeometry(0.8, 1, 32, 1, Math.PI / 2, -Math.PI * 2)), RB = A.keep(new T3.RingGeometry(0.74, 1.06, 32)), R1 = A.keep(new T3.MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true, opacity: 0.85, depthTest: false, side: T3.DoubleSide })), R2 = A.keep(new T3.MeshBasicMaterial({ color: '#ffd84a', fog: false, transparent: true, depthTest: false, side: T3.DoubleSide })), PG = A.keep(new T3.PlaneGeometry(1, 1)), BB = A.keep(new T3.BoxGeometry(0.16, 0.16, 1.5)), BM = A.keep(new T3.MeshBasicMaterial({ color: '#fff06a', fog: false })), SG = A.keep(new T3.BoxGeometry(0.06, 0.06, 1.6)), SM = A.keep(new T3.MeshBasicMaterial({ color: '#cfe0ff', fog: false, transparent: true, opacity: 0.7 }));

    // ---- 作る（1回だけ。世界の組 W.g に のせかえて 使う）----
    function make(w) {
      g = new T3.Group(); jet = new T3.Group(); jet.add(new T3.Mesh(H.geo(JET), X.mat)); jet.scale.setScalar(0.66); g.add(jet); pl = []; cv = []; rk = []; bl = [];
      for (var i = 0; i < 4; i++) { var c = document.createElement('canvas'); c.width = c.height = 192; var tx = A.keep(new T3.CanvasTexture(c)); tx.colorSpace = T3.SRGBColorSpace; var m = new T3.Mesh(PG, A.keep(new T3.MeshBasicMaterial({ map: tx, transparent: true, fog: false }))); m.visible = false; g.add(m); pl.push(m); cv.push(c); }
      for (i = 0; i < 6; i++) { var r = new T3.Mesh(H.geo(ROCK), X.mat); r.visible = false; g.add(r); rk.push({ m: r, on: false }); }
      for (i = 0; i < 8; i++) { var b = new T3.Mesh(BB, BM); b.visible = false; g.add(b); bl.push({ m: b, t: 1 }); }
      st = new T3.InstancedMesh(SG, SM, 36); st.frustumCulled = false; st.userData.l = []; for (i = 0; i < 36; i++) { var a = i * 2.4, d = 5 + i % 7 * 1.9; st.userData.l.push([Math.cos(a) * d, Math.sin(a) * d * 0.7 + 1, -(i * 37 % 60)]); } g.add(st);
      aim = new T3.Group(); bar = new T3.Mesh(RG, R2); bar.renderOrder = 6; var rb = new T3.Mesh(RB, R1); rb.renderOrder = 5; aim.add(rb, bar); g.add(aim); w.g.add(g);
    }
    // 札の絵：形・色・明るさ
    function draw(i, q) {
      var c = cv[i], k = c.getContext('2d'), v = q.l[i]; k.clearRect(0, 0, 192, 192); k.fillStyle = '#141d4e'; k.strokeStyle = '#fffaf0'; k.lineWidth = 9; k.beginPath(); k.arc(96, 96, 88, 0, 7); k.fill(); k.stroke();
      if (q.k === 'iro' || q.k === 'hikari') { var r = q.k === 'iro' ? 44 : [60, 40, 26, 15][v]; k.fillStyle = q.k === 'iro' ? IRO[v][1] : '#fff6d0'; k.beginPath(); for (var n = 0; n < 16; n++) { var a = n * Math.PI / 8, d = n & 1 ? r * 0.76 : r; k[n ? 'lineTo' : 'moveTo'](96 + Math.cos(a) * d, 96 + Math.sin(a) * d); } k.fill(); }
      else {
        var D = C.D, ks = Object.keys(D.S).filter(function (s) { return D.S[s][4] === v; }), m = C.mid([v]), P = {}, x0 = 99, x1 = -99, y0 = 99, y1 = -99; ks.forEach(function (s) { var f = C.flat(m, D.S[s][0], D.S[s][1]); P[s] = f; x0 = Math.min(x0, f[0]); x1 = Math.max(x1, f[0]); y0 = Math.min(y0, f[1]); y1 = Math.max(y1, f[1]); });
        var z = Math.min(118 / (x1 - x0), 118 / (y1 - y0)), xy = function (s) { return [96 + (P[s][0] - (x0 + x1) / 2) * z, 96 - (P[s][1] - (y0 + y1) / 2) * z]; }; k.strokeStyle = '#ffe98a'; k.lineWidth = 5; D.L[v].forEach(function (e) { if (!P[e[0]] || !P[e[1]]) return; var a = xy(e[0]), b = xy(e[1]); k.beginPath(); k.moveTo(a[0], a[1]); k.lineTo(b[0], b[1]); k.stroke(); }); k.fillStyle = '#ffffff'; ks.forEach(function (s) { var a = xy(s); k.beginPath(); k.arc(a[0], a[1], D.S[s][2] < 1.5 ? 10 : 7, 0, 7); k.fill(); });
      }
      pl[i].material.map.needsUpdate = true; pl[i].material.opacity = 1; pl[i].material.color.set('#ffffff');
    }

    // ---- 飛ぶ：from・to は [x, z]。key＝行き先の広場、end＝着いた時 ----
    me.go = function (w, from, to, key, easy, end) {
      if (me.on) return; if (W !== w || !g) { W = w; make(w); } var a = Math.atan2(to[0] - from[0], to[1] - from[1]);
      S = { f: from, t: to, a: a, ph: -1, u: 0, x: 0, y: 0, vx: 0, hurt: 0, bump: 0, easy: easy, end: end, l: ['up', 'ishi', 0, 'ishi', 1, 'ishi', 2, 'down'], mon: MON[key], pt: 0, sh: 0, press: true, tm: 0 }; me.on = true; g.visible = true; g.rotation.y = a + Math.PI; pl.forEach(function (m) { m.visible = false; }); rk.forEach(function (r) { r.on = false; r.m.visible = false; }); next(); X.snd('charge'); X.tone(180, 1.4, 0.12, 'sawtooth', 520); place(0);
    };
    me.stop = function () { me.on = false; S = null; W = null; g = null; X.el.classList.remove('hz-f'); };
    function next() {
      S.ph++; S.pt = 0; S.q = null; S.mv = false; S.dw = 0; S.got = 0; var k = S.l[S.ph]; pl.forEach(function (m) { m.visible = false; }); if (k === undefined) { var e = S.end; me.on = false; g.visible = false; S = null; X.el.classList.remove('hz-f'); e(); return; }
      if (k === 'ishi') { S.n = 0; S.c = 0; say('隕石《いんせき》を うとう！', '左《ひだり》の 丸《まる》で ねらうよ。たまは 自動《じどう》で 出《で》るよ', S.ph === 1); }
      else if (typeof k === 'number') { S.q = mon(S.mon[k], S.easy); for (var i = 0; i < 4; i++) { draw(i, S.q); pl[i].visible = true; pl[i].userData.no = false; } say(S.q.q, (S.q.easy ? S.q.h : 'どれかな？') + '。ねらいを 1秒《びょう》 合《あ》わせると うつよ', true); X.snd('friend'); }
      else if (k === 'up') say('星《ほし》の 戦闘機《せんとうき》、はっしん！', '左《ひだり》の 丸《まる》で うごくよ', false); else say('ちゃくりく するよ', '', false);
    }
    function say(a, b, r) { me.t1 = a; me.t2 = b; if (r) H.read(); }
    function wide() { return Math.tan(X.cam.fov / 114.6) * DZ * Math.min(X.w / X.h, 1.9); }   // もんだいの札までの所で、画面の よこ半分が 何ます分か
    function lane(i) { return (i - 1.5) * S.gap; }
    function world(x, y, z) { return g.localToWorld(v3.set(x, y, z)); }
    function shot() { var b = bl.filter(function (b) { return b.t >= 1; })[0]; if (!b) return; b.t = 0; b.x0 = jet.position.x; b.y0 = jet.position.y; b.x1 = S.x; b.y1 = S.y; X.tone(900, 0.07, 0.035, 'square', 420); }
    function fire(i) {
      var q = S.q; shot(); S.dw = 0; S.mv = false; if (i < 0 || pl[i].userData.no || S.got) return; var m = pl[i], o = world(m.position.x, m.position.y, m.position.z);
      if (i === q.a) { S.got = 1e-3; X.burst(o.x, o.y, o.z, 30, 9); X.snd('get'); [659, 784, 1047].forEach(function (f, n) { X.later(function () { X.tone(f, 0.25, 0.11, 'triangle'); }, n * 90); }); X.msg('あたり！', 'ok dg', 1); me.t1 = '<b>' + q.n(i) + '</b>'; me.t2 = q.k === 'hikari' ? 'いちばん 明《あか》るい 星《ほし》だね' : q.h; }
      else { m.userData.no = true; m.material.opacity = 0.28; X.tone(300, 0.2, 0.1, 'triangle', 230); q.miss = 1; me.t2 = 'それは ' + q.n(i) + '。' + (q.no || 'さがすのは「' + q.h + '」'); H.read(); }
    }
    function place() {
      var k = Math.min(1, S.u), h = S.l[S.ph] === 'up' ? S.pt / 1.6 : S.l[S.ph] === 'down' ? 1 - S.pt / 1.7 : 1; h = Math.max(0, Math.min(1, h)); h = h * h * (3 - 2 * h); g.position.set(S.f[0] + (S.t[0] - S.f[0]) * k, 4 + h * 22, S.f[1] + (S.t[1] - S.f[1]) * k);
      jet.position.set(S.x * 0.27, S.y * 0.27 - 0.3, -1); jet.rotation.set(S.y * 0.02, 0, -S.vx * 0.5 + (S.hurt > 0 && !X.still ? Math.sin(S.hurt * 40) * 0.3 * S.hurt : 0)); g.updateMatrixWorld();
    }
    me.tick = function (dt, pad) {
      if (!me.on) return; X.el.classList.add('hz-f'); var k = S.l[S.ph], hw = wide(), m = Math.hypot(pad.x, pad.y), ask = typeof k === 'number'; S.pt += dt; S.tm += dt; S.u += ((S.ph + 1) / S.l.length - S.u) * (1 - Math.exp(-dt * 0.55)); if (k === 'down') S.u = Math.max(S.u, S.pt / 1.7); S.hurt = Math.max(0, S.hurt - dt); S.gap = Math.min(5.6, hw * 0.44); var sz = S.gap * 0.9, mx = S.gap * 1.62;
      // ねらい：左の丸。はなすと、もんだいの時は いちばん近い札へ、5・6さいの隕石は 近い石へ 寄る
      S.vx += ((m > 0.15 ? pad.x : 0) - S.vx) * (1 - Math.exp(-dt * 9)); S.x += S.vx * mx * 1.25 * dt; if (m > 0.15 && !ask) S.y -= pad.y * 8 * dt; if (ask || m < 0.15) S.y -= S.y * (1 - Math.exp(-dt * 4)); if (ask && S.pt < 0.9) { S.x *= Math.exp(-dt * 6); S.mv = false; } else if (m > 0.3) S.mv = true;   // もんだいの始めは まん中（2つの札の間）へ もどす。動かしていない子の分は うたない

      var i = ask ? Math.max(0, Math.min(3, Math.round(S.x / S.gap + 1.5))) : -1; if (i !== S.ln) { S.ln = i; S.dw = 0; } if (ask && Math.abs(pad.x) < 0.2 && S.mv) S.x += (lane(i) - S.x) * (1 - Math.exp(-dt * 8));
      if (!ask && S.bump > 1) { var n = rk.filter(function (r) { return r.on && r.q > 0.5 && r.q < 2; }).sort(function (a, b) { return a.q - b.q; })[0]; if (n) { S.x += (n.x - S.x) * (1 - Math.exp(-dt * 2.2)); S.y += (n.y - S.y) * (1 - Math.exp(-dt * 3)); } }
      S.x = Math.max(-mx, Math.min(mx, S.x)); S.y = Math.max(-3.2, Math.min(3.6, S.y)); var pu = pad.act || pad.jump, tap = pu && !S.press; S.press = pu;
      if (ask) {
        if (S.got) { S.got += dt; pl.forEach(function (q, j) { if (j !== S.q.a) q.material.opacity = Math.max(0, q.material.opacity - dt * 2); }); if (S.got > (S.pt > 16 ? 3 : 1.9)) { next(); if (!me.on) return; } }
        else { S.dw = S.mv && !pl[i].userData.no && Math.abs(S.x - lane(i)) < S.gap * 0.45 ? S.dw + dt : 0; if (S.dw >= 1 || tap && S.pt > 1.2) fire(i); if (!S.got && S.pt > 16) { S.got = 1e-3; me.t1 = 'こたえは <b>' + S.q.n(S.q.a) + '</b>'; me.t2 = S.q.h; H.read(); } }   // 16秒 たったら、答えを 見せて 先へ
      } else if (k === 'ishi') {
        S.c -= dt; if (S.n < 6 && S.c <= 0) { var r = rk.filter(function (r) { return !r.on; })[0]; if (r) { r.on = true; r.q = 2.3; r.x = (Math.random() * 1.7 - 0.85) * S.gap * 1.6; r.y = Math.random() * 5 - 2.2; r.s = 0.9 + Math.random() * 0.8; S.n++; S.c = 0.62; } }
        if ((S.sh -= dt) <= 0) { S.sh = 0.24; shot(); var hit = rk.filter(function (r) { return r.on && r.q < 2 && r.q > 0.35 && Math.abs(r.x - S.x) < 1.5 + r.s && Math.abs(r.y - S.y) < 1.5 + r.s; }).sort(function (a, b) { return a.q - b.q; })[0]; if (hit) { hit.on = false; var o = world(hit.m.position.x, hit.m.position.y, hit.m.position.z); X.burst(o.x, o.y, o.z, 16, 7, ['#ffd84a', '#ff9a5a', '#b9aec8']); X.noise(0.14, 0.12, 500); } }
        if (S.n >= 6 && !rk.some(function (r) { return r.on; }) || S.pt > 9) { next(); if (!me.on) return; }
      } else if (S.pt > (k === 'up' ? 1.8 : 1.7)) { next(); if (!me.on) return; }
      k = S.l[S.ph]; rk.forEach(function (r) { if (r.on) { r.q -= dt * 0.72; if (r.q < 0.3) { r.on = false; if (Math.abs(r.x - S.x) < 2 && Math.abs(r.y - S.y) < 2.2) { S.hurt = 0.7; S.bump++; X.noise(0.2, 0.16, 300); } } } r.m.visible = r.on; if (r.on) { r.m.position.set(r.x * r.q, r.y * r.q, 7 - DZ * r.q); r.m.scale.setScalar(r.s); r.m.rotation.set(S.tm * r.s, S.tm * 1.3, 0); } });
      pl.forEach(function (q, j) { var u = Math.min(1, S.pt / 0.8), b = 1 - Math.pow(1 - u, 3); q.position.set(lane(j), 0.4 + (S.got && j === S.q.a ? S.got * 1.2 : X.still ? 0 : Math.sin(S.tm * 2 + j) * 0.15), 7 - DZ - (1 - b) * 40); q.scale.setScalar(sz * (S.got && j === S.q.a ? 1 + Math.min(0.35, S.got) : 1)); });
      bl.forEach(function (b) { if (b.t < 1) b.t += dt * 4.5; b.m.visible = b.t < 1; if (b.t < 1) { b.m.position.set(b.x0 + (b.x1 - b.x0) * b.t, b.y0 + (b.y1 - b.y0) * b.t, -3 - b.t * (DZ - 9)); b.m.rotation.y = -Math.atan2(b.x1 - b.x0, DZ - 9); } });
      st.userData.l.forEach(function (q, j) { if (!X.still) q[2] += dt * 34; if (q[2] > 6) q[2] -= 62; st.setMatrixAt(j, M.compose(v3.set(q[0], q[1], q[2]), Q.setFromEuler(E.set(0, 0, 0)), SC.set(1, 1, 1))); }); st.instanceMatrix.needsUpdate = true;
      aim.visible = k !== 'up' && k !== 'down' && !S.got; aim.position.set(S.x, S.y + (ask ? 0.4 : 0), 7.2 - DZ); aim.scale.setScalar(ask ? sz * 0.6 : 1.3); RG.setDrawRange(0, Math.ceil(Math.min(1, ask ? S.dw : 0) * 32) * 6); place();
    };
    // カメラ：戦闘機の うしろ
    me.cam = function (cam) { cam.position.copy(world(0, 2.1, 7)); look_.copy(world(0, 0.9, -17)); cam.lookAt(look_); };
    Object.defineProperty(me, 'S', { get: function () { return S; } }); me.lane = function (i) { return lane(i); }; return me;
  };
  root.HosiHiko.mon = mon; root.HosiHiko.MON = MON; root.HosiHiko.KA = KA; if (typeof module !== 'undefined') module.exports = root.HosiHiko;
})(typeof window === 'undefined' ? globalThis : window);
