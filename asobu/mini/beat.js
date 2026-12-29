// 伝説のビート：合図に合わせて 1回さわるだけの 短い遊びが5つ。いつ何が来るか・判定は beat_core.js、立体は m/beat.glb
//  場所（men）＝遊びの中身。kaji 見本のとおりに剣をうつ／hosi いんせきを はね返す／sippo しっぽをとぶ／hitomi 歩いて、目があいたら止まる／kage きょじん（まぜこぜ）
//  リズムの途中に 問題は出さない（本人の依頼を受けた調整役の案 2026-12-28）。学びの問題は 始める前（opt.pay）だけ
(function (root) {
  'use strict';
  var KEY = 'mini-beat-lag', COL = { kaji: '#ffd84a', hosi: '#7ff0ff', sippo: '#ffe066', hitomi: '#ffd84a', kage: '#ff9ad0' };
  // 曲：1小節（4拍）ごとの 低い音（半音、0＝root）と、8分音符ごとの ふし（数字は半音、. は休み）。d＝たいこ（k 低い s 高い h 細かい）
  var SONG = {
    kaji: { root: 146.83, bass: [0, 0, -4, -2], mel: ['0 . 7 . 5 . 3 .', '', '0 . 7 . 8 . 10 .', ''], d: 'k h s h k k s h', w: 'square' },
    hosi: { root: 130.81, bass: [0, 5, -3, -5], mel: ['12 16 19 16 24 . 19 .', '17 21 24 21 29 . 24 .', '9 12 16 12 21 . 16 .', '7 11 14 11 19 . 23 .'], d: 'k h h h s h h h', w: 'triangle' },
    sippo: { root: 196, bass: [0, 0, 5, -5], mel: ['12 . 14 16 . 14 12 .', '16 . 19 . 16 14 12 .', '17 . 21 17 . 16 14 .', '14 . 19 . 14 . 11 .'], d: 'k h s h k h s s', w: 'square' },
    hitomi: { root: 110, bass: [0, 0, -4, -5], mel: ['12 . . 15 . 12 . .', '19 . 18 . 17 . 15 .', '8 . . 12 . 15 . .', '7 . 11 . 14 . 11 .'], d: 'k . h . s . h .', w: 'triangle' },
    kage: { root: 130.81, bass: [0, -4, -7, -5], mel: ['12 . 12 15 . 19 . 18', '20 . 19 15 . 12 . .', '17 . 17 20 . 24 . 23', '19 . 23 . 26 . 23 .'], d: 'k k s h k k s h', w: 'sawtooth' }
  };
  Object.keys(SONG).forEach(function (k) { var s = SONG[k]; s.d = s.d.split(' '); s.mel = s.mel.map(function (m) { return m.split(' ').map(function (x) { return x === '' || x === '.' ? null : +x; }); }); });

  root.Mini.add('beat', async function (X) {
    var T3 = X.T3, C = root.BeatCore, F = X.F, clamp = X.clamp, art = X.opt.art || {}, sc = X.scene, cam = X.cam;
    var got = await Promise.all([X.load('beat')].concat(['metal', 'grass', 'ghost', 'ice', 'water'].map(function (n) { return X.load('../race/m/' + n + '.glb'); }))), P = got[0];
    var S = X.team({ k: X.small ? 'k' : X.grade >= 3 ? 'b' : 'a' }), id = 'kaji', mode = 'menu', G = null, team = null, lags = [], t = 0, T = 0, joy = 0, sad = 0, help = 0, run = 0, step0 = 0, dist = 0, walk = 0, swing = 0, lift = 0, redo = -9, quiet = false, mi = false, ez = [];   // mi＝みんなで いっしょに（協力）、ez＝たたく所を 少なくしている人
    S.mo = 'kyo';
    try { lags[0] = C.Lag(clamp(+localStorage.getItem(KEY) || 0, -0.1, 0.3)); } catch (e) { lags[0] = C.Lag(0); }
    function at(m, x, y, z) { m.position.set(x, y, z); return m; }
    function put(n, p, s) { var m = X.mesh(P[n]); if (s) m.scale.setScalar(s); (p || sc).add(m); return m; }
    function ease(u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }

    // ---- みんなの物：舞台・主人公・仲間・輪 ----
    sc.fog = new T3.Fog('#ffffff', 60, 170);
    var dai = [-1, 0, 1].map(function (i) { return at(put('dai'), i * 15.9, 0, 0); });
    var kid = new T3.Group(), pics = await Promise.all([X.pic(art.idle, 2.7), X.pic(art.joy || art.idle, 2.7)]), sh = X.shadow(1.7, 1.1); pics.forEach(function (p) { if (p) { p.renderOrder = 2; kid.add(p); } }); sc.add(kid, sh);
    var pals = got.slice(1).map(function (g) { var h = new T3.Group(), m = X.mesh(g.far); m.scale.setScalar(1.45); h.add(m); sc.add(h); return h; });
    var ringG = new T3.RingGeometry(0.9, 1.04, 36), dotG = new T3.OctahedronGeometry(0.2), rings = [0, 1, 2, 3].map(function () { var m = new T3.Mesh(ringG, new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false, fog: false, side: T3.DoubleSide })); m.renderOrder = 5; m.visible = false; sc.add(m); return m; }), goal = new T3.Mesh(ringG, new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, depthTest: false, fog: false, side: T3.DoubleSide })); goal.renderOrder = 4; sc.add(goal);
    // 見本のならび：打つ所の 光る点（6つまで）と、いまの場所を さす印
    var spots = [0, 1, 2, 3, 4, 5].map(function () { var m = new T3.Mesh(dotG, new T3.MeshBasicMaterial({ color: '#ffd84a', fog: false })); m.visible = false; sc.add(m); return m; }), hand = new T3.Mesh(new T3.ConeGeometry(0.26, 0.5, 4), new T3.MeshBasicMaterial({ color: '#ff5a1f', fog: false })); hand.rotation.x = Math.PI; hand.visible = false; sc.add(hand);
    var yuOn = false, yu = X.yuka(6.4, { row: 1, deep: 1.25 }); sc.add(yu);
    // 場所ごとの物
    var set = {}; Object.keys(SONG).forEach(function (k) { set[k] = new T3.Group(); sc.add(set[k]); set[k].visible = k === 'kage'; }); X.sky('#2a1140', '#a03a6a', '#4a1f5a');   // 場所を えらぶ前は、きょじんの前に 立っている
    at(put('kana', set.kaji, 1.05), 0, 0, 0.6); var ken = at(put('ken', set.kaji, 1.05), 0, 1.84, 0.75), kenM = ken.children[0].material = X.mat.clone(), tutiA = put('tuti', set.kaji, 0.95), tutiB = put('tuti', sc, 0.95), tate = put('tate', sc, 0.92);
    ken.rotation.x = 0.6; var ryu = new T3.Group(), ryuk = new T3.Group(), me0 = put('me0', ryuk), me1 = put('me1', ryuk), sippo = put('sippo', set.sippo, 0.86); put('ryu', ryu); put('ryuk', ryuk); at(ryuk, 0.1, 1.3, 1.25); ryu.add(ryuk); ryu.scale.setScalar(0.86); set.sippo.add(ryu); at(ryu, 0, 0, -0.9); at(sippo, 0, 0, -0.9);
    var eye = new T3.Group(), ball = put('hitomi', eye), lid = [put('mabuta', eye), put('mabuta', eye)]; lid[1].rotation.z = Math.PI; at(eye, 0, 4.9, -7.5); eye.scale.setScalar(1.12); set.hitomi.add(eye); var pil = Array.from({ length: 7 }, function (_, i) { return at(put('hasira', set.hitomi, 0.9), i * 4, 0, -3.1); }), open = 0;
    var kage = new T3.Group(), body = put('kage', kage), fist = [-1, 1].map(function (s) { var m = put('kobusi', kage); m.userData.s = s; return at(m, s * 3.5, 2.2, 1.9); }); at(kage, 0, -0.3, -5.6); kage.scale.setScalar(1.12); set.kage.add(kage); var kodo = put('kodo', sc, 0.9), fin = 0; kodo.visible = false;
    var fly = [0, 1, 2, 3, 4].map(function () { var g = new T3.Group(), l = { a: put('hosi2', g), b: put('hosi1', g), m: put('moya', g) }; g.visible = false; sc.add(g); return { g: g, l: l, h: null, back: 0 }; }), sky = [];

    // ---- みんなで いっしょに：手前に 1人1つの太鼓（カメラに付ける）。輪が 太鼓の大きさに なったら たたく ----
    var pg = new T3.Group(), pd3 = [], PD = 6, ended = false; pg.visible = false; sc.add(pg);
    async function drums(n) {
      if (!pd3.length) { var R = await X.load('rhythm'); for (var i = 0; i < 4; i++) { var g = new T3.Group(), d = new T3.Group(), m = X.mesh(R.drum), b = new T3.Box3().setFromObject(m), z = b.getSize(new T3.Vector3()), c = b.getCenter(new T3.Vector3()), k = 1.7 / Math.max(z.x, z.z); m.scale.setScalar(k); m.position.set(-c.x * k, -b.max.y * k, -c.z * k);
        var l = noL(i); at(l, 0, 0.03, 0); l.rotation.x = -Math.PI / 2; d.add(m, l); d.rotation.x = 0.62; g.add(d);
        var w = [0, 1, 2].map(function (j) { var q = new T3.Mesh(ringG, new T3.MeshBasicMaterial({ color: j ? X.COL[i] : '#ffffff', transparent: true, opacity: 0.85, depthTest: false, fog: false, side: T3.DoubleSide })); q.renderOrder = 6 + (j ? 0 : 1); q.rotation.x = 0.62 - Math.PI / 2; g.add(q); return q; }); pg.add(g); pd3.push({ g: g, d: d, w: w, sq: 0, own: [l.material.map, l.material, l.geometry] }); } }
      pd3.forEach(function (o, i) { o.g.visible = i < n; o.sq = 0; });
    }
    function noL(i) { var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 128; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.fillStyle = X.COL[i]; x.fill(); x.lineWidth = 10; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#fff'; x.font = '900 84px "Hiragino Maru Gothic ProN","Noto Sans JP",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i + 1, 64, 70); var t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; return new T3.Mesh(new T3.PlaneGeometry(1.15, 1.15), new T3.MeshBasicMaterial({ map: t, transparent: true, fog: false })); }
    function pads3(dt, on) {
      pg.visible = mi && (on || mode === 'rest'); if (!pg.visible) return; pg.position.copy(cam.position); pg.quaternion.copy(cam.quaternion); var hh = PD * Math.tan(20 * Math.PI / 180), wz = hh * 2 * cam.aspect / team.n, k = Math.min(0.62, wz * 0.36);
      pd3.forEach(function (o, i) {
        if (i >= team.n) return; at(o.g, (i + 0.5) * wz - hh * cam.aspect, -hh + k * 1.55, -PD); o.g.scale.setScalar(k); o.sq = Math.max(0, o.sq - dt * 6); o.d.scale.set(1 + o.sq * 0.12, 1 - o.sq * 0.24, 1 + o.sq * 0.12);
        var l = on ? G.hits.filter(function (h) { return h.k !== 'tomaru' && !h.by[i] && G.show(h, i) && h.t > T - 0.15 && h.t - T < G.beat * 1.6; }).slice(0, 2) : [], stop = on && id === 'hitomi' && shut(G.at(T)); o.w[0].visible = on && !stop; at(o.w[0], 0, 0.06, 0); o.w[0].scale.setScalar(0.95);
        [1, 2].forEach(function (j) { var h = l[j - 1], q = o.w[j]; q.visible = !!h; if (!h) return; var u = clamp((h.t - T) / (G.beat * 1.6), 0, 1); at(q, 0, 0.08, 0); q.scale.setScalar(0.95 + u * 1.05); q.material.opacity = 1 - u * 0.6; });
      });
    }
    function padAt(i) { var v = new T3.Vector3(0, 0.3, 0); pd3[i].g.updateWorldMatrix(true, false); return v.applyMatrix4(pd3[i].g.matrixWorld); }
    tutiB.visible = tate.visible = false; pals.forEach(function (p, i) { at(p, [-4.6, 4.6, -2.8, 2.8, 6.4][i], 0, 1); });
    // ---- 場所を えらぶ ----
    var FR = {   // 仲間の場所 [仲間の番号, x, z]、kid 主人公の場所、goal 輪の場所、track 光る点の道 [x0, x1, y, z]
      kaji: { kid: [3.0, 0.9], pal: [[0, -3.1, 0.9], [1, -5.4, -1.6], [2, 5.4, -1.6]], track: [-0.95, 2.3, 2.1, 0.7], cue: '#ffd84a' },
      hosi: { kid: [0, 1.5], pal: [[3, -3.6, 0.4], [2, 3.6, 0.4]], goal: [-0.45, 1.15, 2.5] },
      sippo: { kid: [0, 2.75], pal: [[1, -2.75, 1.75], [4, 2.75, 1.75]], goal: [0, 0.09, 2.75], flat: true },
      hitomi: { kid: [1.4, 1.4], pal: [[2, -1.0, 1.4], [1, -3.3, 1.4], [3, 3.8, 1.4]], goal: [1.4, 0.09, 1.4], flat: true },
      kage: { kid: [0, 2.0], pal: [[0, -4.4, 1.4], [4, 4.4, 1.4]], goal: [0, 1.6, 2.7], track: [-2.5, 2.5, 0.75, 3.5] }
    }, fr = FR.kaji;
    async function men(m) {
      id = m.id; fr = FR[id]; var D = root.Men, w = await D.set(X, m, {
        big: [[-19, -4, -29, 0.4, 1.9], [21, -4, -31, -0.4, 1.9], [id === 'hitomi' || id === 'kage' ? 40 : 7, -4, -56, 0, 2.4]], mid: [[-6.7, 0, -2.9, 0.3, 0.9], [6.7, 0, -2.9, -0.3, 0.9]], low: [[-6.9, 0, 0.4, 0.4, 0.9], [6.9, 0, 0.2, 0.2, 0.9]], air: [[-11, 9, -26, 0, 1.2], [12, 10, -28, 1, 1.2], [-3, 13, -40, 0, 1.4], [22, 7, -40, 0, 1.4]]
      }, [], 16);
      yuOn = true; dai.forEach(function (d, i) { D.tint(X, d, { gray: w.top2, blue: w.top2 }); d.visible = id === 'hitomi' || i === 1; d.position.x = (i - 1) * 15.9; });
      Object.keys(set).forEach(function (k) { set[k].visible = k === id; }); tutiB.visible = id === 'kaji' || id === 'kage'; tate.visible = id === 'hosi'; pals.forEach(function (p) { p.visible = false; }); fr.pal.forEach(function (q) { var p = pals[q[0]]; p.visible = true; at(p, q[1], 0, q[2]); p.rotation.y = id === 'hitomi' ? 0.9 : id === 'kaji' && q[0] === 0 ? 0.7 : -q[1] * 0.09; });
      clean();
    }
    function clean() { fly.forEach(function (f) { f.g.visible = false; f.h = null; f.back = 0; }); sky.splice(0).forEach(function (m) { sc.remove(m); m.material.dispose(); }); spots.forEach(function (s) { s.visible = false; }); hand.visible = goal.visible = kodo.visible = false; rings.forEach(function (r) { r.visible = false; }); open = 0; dist = walk = 0; heat(0); }
    function heat(v) { kenM.emissive.setRGB(v * 0.5, v * 0.22, 0); }

    // ---- 時計：音の時計に合わせる。音が出せない時は コマの時間で進む ----
    var a0 = null, last = 0, cPrev = -1, still = 0, nextQ = 0, nextC = 0, seenC = 0;
    function clock(dt) {
      T += dt; last = performance.now(); var c = X.ctx(); if (!c || root.Mini.hold) { a0 = null; return; } still = c.currentTime === cPrev ? still + dt : 0; cPrev = c.currentTime; if (still > 0.3) { a0 = null; return; }
      var lat = c.outputLatency || c.baseLatency || 0; if (a0 == null) { a0 = c.currentTime - lat - T; return; } var d = c.currentTime - lat - a0 - T; T += Math.abs(d) > 0.06 ? d : d * 0.12;
    }
    function semi(r, n) { return r * Math.pow(2, n / 12); }
    // 伴奏と合図の音を 0.25秒先まで予約する。q＝8分音符の番号（始まる前の4拍も入れて数える）
    function band() {
      var c = X.ctx(); if (!c || a0 == null || !G) return; var e8 = G.beat / 2, s = SONG[id], end = (G.len + 4) * 2;
      for (; nextQ * e8 < T + 0.25 && nextQ <= end; nextQ++) {
        var w = a0 + nextQ * e8, q = nextQ - 8, b = q / 2; if (w < c.currentTime) continue;
        if (q < 0) { if (nextQ % 2 === 0) X.tone(nextQ === 6 ? 1174 : 784, 0.1, 0.13, 'square', null, w); continue; }
        if (nextQ === end) { [12, 16, 19, 24].forEach(function (n) { X.tone(semi(s.root, n), 1.1, 0.07, 'triangle', null, w); }); continue; }
        var bar = Math.floor(q / 8), i = q % 8, r = semi(s.root, s.bass[bar % 4]) / 2, quiet = id === 'hitomi' && shut(b), d = s.d[i];
        if (quiet) { if (i % 2 === 0) { X.tone(62, 0.16, 0.2, 'sine', 44, w); X.tone(58, 0.12, 0.12, 'sine', 42, w + e8 * 0.55); } continue; }   // 目があいている間は、心ぞうの音だけ
        if (d === 'k') X.tone(118, 0.15, 0.26, 'sine', 46, w); else if (d === 's') { X.noise(0.12, 0.13, 1900, w); X.tone(190, 0.08, 0.08, 'triangle', 120, w); } X.noise(0.035, d === 'h' ? 0.045 : 0.025, 8200, w);
        if (i % 2 === 0 || id === 'kage') X.tone(i % 4 === 2 ? r * 1.5 : r, e8 * 1.5, 0.15, 'triangle', null, w);
        var kimi = (id === 'kaji' || id === 'kage' && copyBar(b)) && bar % 2 === 1, m = kimi ? null : s.mel[bar % 4][i]; if (m != null) { X.tone(semi(s.root, m), e8 * 1.3, s.w === 'triangle' ? 0.075 : 0.032, s.w, null, w); if (i === 0) X.tone(semi(s.root, m - 12), e8 * 3, 0.03, 'triangle', null, w); }
        if (i === 0) [0, 7].forEach(function (n) { X.tone(r * 2 * Math.pow(2, n / 12), e8 * 7, 0.022, 'sine', null, w); });
      }
      for (; nextC < G.cues.length && G.cues[nextC].t < T + 0.25; nextC++) voice(G.cues[nextC], a0 + G.cues[nextC].t, c);
    }
    function shut(b) { return G.hits.some(function (h) { return h.k === 'tomaru' && b >= h.b - 0.01 && b < h.b + h.n - 0.01; }); }
    function copyBar(b) { return G.cues.some(function (c) { return c.k === 'mihon' && b >= c.b && b < c.b + 8; }); }
    // 合図の音：見て分かる動きと いつも いっしょに出す
    function voice(c, w, x) {
      if (w < x.currentTime) return; var k = c.k;
      if (k === 'uti') { if (id === 'kage') { X.tone(92, 0.22, 0.28, 'sine', 48, w); X.tone(392 + c.i * 30, 0.2, 0.12, 'triangle', 294, w); X.noise(0.1, 0.12, 700, w); } else clang(w, 659.25 + c.i * 40, 0.12); }
      else if (k === 'kimi') { X.tone(1047, 0.1, 0.13, 'triangle', null, w - G.beat / 4); X.tone(1568, 0.18, 0.13, 'triangle', null, w); }
      else if (k === 'nage') { var u = c.d * G.beat; if (c.d === 1) { X.tone(740, 0.1, 0.1, 'square', 1100, w); X.tone(740, 0.1, 0.1, 'square', 1100, w + G.beat / 4); } else X.tone(1250, u * 0.9, 0.07, 'sine', 420, w); }
      else if (k === 'hayai') [0, 1, 2].forEach(function (i) { X.tone(880, 0.07, 0.12, 'square', null, w + i * G.beat / 4); });
      else if (k === 'furi') X.tone(330, G.beat * 0.9, 0.09, 'triangle', 620, w);
      else if (k === 'yokoku') { X.tone(988, 0.3, 0.12, 'triangle', null, w); X.tone(740, 0.4, 0.12, 'triangle', null, w + G.beat); }
      else if (k === 'aku') { X.tone(220, 0.5, 0.13, 'triangle', 110, w); X.noise(0.3, 0.06, 900, w); }
      else if (k === 'tojiru') X.tone(520, 0.2, 0.09, 'triangle', 780, w);
    }
    function clang(w, f, v) { X.tone(f, 0.35, v, 'triangle', null, w); X.tone(f * 2.76, 0.2, v * 0.35, 'sine', null, w); X.noise(0.04, v * 0.8, 5200, w); }

    // ---- 合図の見た目 ----
    var phase = '', line = null;
    function cue(c) {
      if (c.k === 'mihon') { line = c; say('みほん'); spots.forEach(function (s) { s.visible = false; }); } else if (c.k === 'kimi') { say(mi ? 'みんなの ばん！' : 'きみの ばん！', 1); }
      else if (c.k === 'uti') { var s = spots[c.i], f = fr.track; at(s, f[0] + (f[1] - f[0]) * c.x / 3, f[2], f[3]); s.visible = true; s.scale.setScalar(1.7); s.material.color.set('#ffd84a'); if (id === 'kage') { var q = fist[c.i % 2]; q.userData.v = 1; if (!X.still && !quiet) X.burst(q.userData.s * 3.6, 0.2, -3, 4, 2, ['#9a6be8', '#d9c8ff']); } else { swing2 = 1; if (!X.still && !quiet) X.burst(s.position.x, 2, 0.8, 4, 2, ['#ffd84a', '#ff8a2f']); } }
      else if (c.k === 'nage') { if (c.h.got || quiet && c.h.t <= T) return; var o = fly.filter(function (x) { return !x.g.visible; })[0]; if (o) { o.h = c.h; o.back = 0; o.from = id === 'kage' ? [0, 2.4, -4.6] : [(c.h.p % 2 ? 1 : -1) * (5 + c.h.p * 7 % 4), 8.5, -16]; o.l.a.visible = id !== 'kage' && c.d === 1; o.l.b.visible = id !== 'kage' && c.d !== 1; o.l.m.visible = id === 'kage'; o.g.visible = true; } if (id === 'kage') throwing = 1; if (c.d === 1) say('はやい！', 1); else if (/はやい/.test(phase)) say(''); }
      else if (c.k === 'kuru') { line = null; hand.visible = false; spots.forEach(function (s) { s.visible = false; }); say('はねかえせ！', 1); }
      else if (c.k === 'hayai') { say('はやい！', 1); awake = 2.2; } else if (c.k === 'yokoku') say('くるよ…'); else if (c.k === 'aku') say('とまれ！', 2); else if (c.k === 'toji' || c.k === 'futuu') say('');
    }
    var swing2 = 0, throwing = 0, awake = 0;
    function say(s, k) { phase = s; var e = X.$('.bt-s'); if (!e) return; e.textContent = s; e.className = 'bt-s' + (k ? ' k' + k : '') + (id === 'hitomi' ? ' yo' : ''); e.style.visibility = s ? '' : 'hidden'; }

    // ---- 1コマ ----
    function tick(dt) {
      t += dt; joy = Math.max(0, joy - dt); sad = Math.max(0, sad - dt); swing = Math.max(0, swing - dt * 5); swing2 = Math.max(0, swing2 - dt * 5); throwing = Math.max(0, throwing - dt * 3); awake = Math.max(0, awake - dt);
      var on = mode === 'play' && G, b = 0;
      if (on) { clock(dt); band(); for (; seenC < G.cues.length && G.cues[seenC].t <= T; seenC++) cue(G.cues[seenC]); G.pass(T).forEach(passed); b = G.at(T); lamps(b); again(); turn(); if (mi && !mtOff && b > 12) { mtOff = true; X.tip(''); } if (G.end(T)) { mode = 'rest'; var f = done; done = null; if (f) f(); } }
      var bt = on ? b : t * 1.6, u = ((bt % 1) + 1) % 1, bob = X.still ? 0 : Math.pow(1 - u, 3) * 0.09;
      scene[id](dt, b, on); lift = Math.max(0, lift - dt);
      var kx = fr.kid[0], kz = fr.kid[1], jump = id === 'sippo' && lift > 0 ? Math.sin((1 - lift / 0.46) * Math.PI) * 1.5 : id === 'hitomi' && walk > 0 ? Math.sin(walk * Math.PI) * 0.34 : joy > 0 && !on ? Math.abs(Math.sin(t * 7)) * 0.5 : 0;
      kid.position.set(kx + (sad && !X.still ? Math.sin(t * 34) * 0.05 : 0), jump, kz); kid.scale.set(1 + bob * 0.5, 1 - bob, 1); at(sh, kx, 0.03, kz); sh.material.opacity = 1 - jump * 0.35; var h = joy > 0 && !!pics[1]; if (pics[0]) pics[0].visible = !h; if (pics[1]) pics[1].visible = h;
      if (tutiB.visible) { var sw = swing > 0 ? Math.sin(Math.min(1, (1 - swing) * 2.2) * Math.PI * 0.5) * (swing > 0.4 ? 1 : swing / 0.4) : 0; at(tutiB, kx - 0.75, 0.75 + jump, kz + 0.35); tutiB.rotation.set(id === 'kage' ? sw * -1.1 : 0, 0, (id === 'kaji' ? 0.15 + sw * 1.15 : 0.35 + sw * 0.4)); }
      if (tate.visible) { at(tate, kx - 0.45, 0.92 + swing * 0.35, kz + 0.75 + swing * 0.35); tate.rotation.x = -swing * 0.25; tate.scale.setScalar(0.72 * (1 + swing * 0.16)); }
      fr.pal.forEach(function (q, i) { var p = pals[q[0]]; if (id === 'hitomi') p.position.y = walk > 0 ? Math.sin(walk * Math.PI) * 0.3 : 0; else if (id === 'sippo') p.position.y = palJump(i, on); else p.position.y = X.still ? 0 : Math.abs(Math.sin((bt + i * 0.5) * Math.PI)) * (joy ? 0.32 : 0.1); });
      spots.forEach(function (s) { s.rotation.y = t * 2; s.scale.setScalar(Math.max(1, s.scale.x - dt * 4)); });
      if (kodo.visible) { fin += dt; var z = 0.9 * Math.min(1, fin * 2.2) * (1 + (X.still ? 0 : Math.pow(1 - fin * 1.8 % 1, 3) * 0.2)); kodo.scale.setScalar(Math.max(0.01, z)); at(kodo, 0, 4.7, 1); kodo.rotation.y = Math.sin(fin * 1.4) * 0.4; }
      flying(dt); circle(on); camera(); pads3(dt, on);
    }
    function palJump(i, on) { if (!on || X.still) return 0; var a = (i ? 1 : -1) * 0.125, y = 0; G.hits.some(function (h) { var d = (T - h.t) / G.beat, z = h.d; if (d < -1.5) return true; var q = d - a * z; if (Math.abs(q) < 0.38) y = Math.cos(q / 0.38 * Math.PI / 2) * 1.35; return false; }); return y; }
    var scene = {
      kaji: function (dt, b, on) { at(tutiA, -2.35, 0.75, 1.25); var s = swing2 > 0 ? Math.sin(Math.min(1, (1 - swing2) * 2.2) * Math.PI * 0.5) * (swing2 > 0.4 ? 1 : swing2 / 0.4) : 0; tutiA.rotation.z = -0.15 - s * 1.15; track(on, b); },
      hosi: function () {},
      sippo: function (dt, b, on) {
        var a = 0, l = on ? G.hits : [], i = 0; if (on) { while (i < l.length && l[i].t <= T) i++; var p = i ? l[i - 1].t : l[0].t - l[0].d * G.beat, n = l[i]; if (n) { a = (T - p) / (n.t - p); if (n.d > 2) a = clamp((a - (1 - 2 / n.d)) * n.d / 2, 0, 1) || 0; } else a = clamp((T - p) / (G.beat * 2), 0, 0.5); } else a = 0.5;
        sippo.rotation.y = a * Math.PI * 2; me1.visible = awake > 0; me0.visible = !me1.visible; ryuk.position.y = 1.3 + (X.still ? 0 : Math.sin(t * 1.7) * 0.06); ryuk.rotation.z = Math.sin(t * 0.8) * 0.04;
      },
      hitomi: function (dt, b, on) {
        var want = on && shut(b) ? 1 : 0, near = on && G.cues.some(function (c) { return c.k === 'yokoku' && b >= c.b && b < c.b + 2; }); open += (Math.max(want, near ? 0.16 : 0) - open) * Math.min(1, dt * (X.still ? 9 : 16)); [0, 1].forEach(function (i) { lid[i].scale.y = Math.max(0.12, 1 - open * 0.88); lid[i].position.y = (i ? -1 : 1) * open * 1.95; });
        ball.rotation.y = X.still ? 0 : Math.sin(t * 0.9) * 0.16 * open; if (walk > 0) { walk = Math.max(0, walk - dt / (G ? Math.min(0.42, G.beat * 0.8) : 0.4)); dist += dt * 3.1; } else if (mode === 'menu' && !X.still) dist += dt * 0.8;
        pil.forEach(function (p, i) { p.position.x = ((i * 4 - dist) % 28 + 28) % 28 - 14; }); dai.forEach(function (d, i) { d.position.x = ((i * 15.9 - dist) % 47.7 + 47.7) % 47.7 - 23.85; });
      },
      kage: function (dt, b, on) { fist.forEach(function (f) { f.userData.v = Math.max(0, (f.userData.v || 0) - dt * 4); var v = f.userData.v; f.position.y = 2.3 - (v > 0.55 ? 1 : v / 0.55) * 1.75 + (X.still ? 0 : Math.sin(t * 1.5 + f.userData.s) * 0.12); }); body.position.y = X.still ? 0 : Math.sin(t * 1.5) * 0.08; kage.rotation.x = throwing * 0.1; var s = 1 - hurt * 0.08; kage.scale.set(1.12 * s, 1.12 * s, 1.12 * s); hurt = Math.max(0, hurt - dt * 3); track(on, b); }
    }, hurt = 0;
    // 見本のとおりに打つ所：印が 光る点に来たら たたく
    function track(on, b) { var f = fr.track, u = on && line ? b - line.b - 4 : -9; hand.visible = u > -0.6 && u < 3.7; if (hand.visible) at(hand, f[0] + (f[1] - f[0]) * u / 3, f[2] + 0.75 + (X.still ? 0 : Math.abs(Math.sin(b * Math.PI)) * 0.12), f[3]); }
    // 飛んでくる物：着く時こくに ちょうど着く。はね返すと 空の星になる（きょじんの面では きょじんへ もどる）
    function to0() { return id === 'kage' ? [0, 1.5, 2.3] : [-0.45, 1.25, 2.3]; }
    function flying(dt) {
      fly.forEach(function (o) {
        if (!o.g.visible) return; var h = o.h, to = to0(); if (!o.back) { var a = h.t - h.d * G.beat, u = clamp((T - a) / (h.t - a), 0, 1.6); if (mode !== 'play' && u >= 1) { o.g.visible = false; return; } if (h.got > 0 && h.got !== 3) { o.back = 0.001; o.p = o.g.position.toArray(); return; } if (u > 1.45) { o.g.visible = false; X.burst(to[0], 0.4, 2.6, 5, 1.6, ['#cfd6ee', '#ffffff']); return; }
          var e = Math.min(u, 1), arc = Math.sin(e * Math.PI) * (id === 'kage' ? 1.5 : 1.2); o.g.position.set(o.from[0] + (to[0] - o.from[0]) * e, o.from[1] + (to[1] - o.from[1]) * e + arc - (u > 1 ? (u - 1) * 3 : 0), o.from[2] + (to[2] - o.from[2]) * e + (u > 1 ? (u - 1) * 2 : 0)); o.g.scale.setScalar(0.55 + e * 0.35); o.g.rotation.set(id === 'kage' ? 0 : t * 5, id === 'kage' ? Math.sin(t * 9) * 0.3 : t * 4, 0); return; }
        o.back += dt * 2.3; var v = Math.min(1, o.back), q = id === 'kage' ? [0, 2.6, -4.4] : o.star; o.g.position.set(o.p[0] + (q[0] - o.p[0]) * v, o.p[1] + (q[1] - o.p[1]) * v + Math.sin(v * Math.PI) * 1.4, o.p[2] + (q[2] - o.p[2]) * v); o.g.scale.setScalar(0.9 - v * 0.35); if (v >= 1) { o.g.visible = false; if (id === 'kage') { hurt = 1; X.burst(0, 2.4, -4, 10, 3.4, ['#ff9ad0', '#ffd84a', '#ffffff']); } else { var m = new T3.Mesh(dotG, new T3.MeshBasicMaterial({ color: '#ffe98f', fog: false })); at(m, q[0], q[1], q[2]); m.scale.setScalar(2.4); sc.add(m); sky.push(m); } }
      });
    }
    // 輪：大きい輪が 小さくなって、下の輪と 重なったら たたく時。なれたら消え、2回続けて のがすと また出る
    function circle(on) {
      var p = fr.goal, l = on ? G.hits.filter(function (h) { return h.k !== 'tomaru' && !h.got && h.t > T - 0.12 && h.t - T < G.beat * 1.6; }).slice(0, 4) : [], copy = id === 'kaji' || on && id === 'kage' && copyBar(G.at(T)), vis = on && !mi && (S.k === 'k' || S.k === 'a' || help > 0 || G.at(T) < G.len * 0.4); goal.visible = !!p && !copy && vis && !(id === 'hitomi' && shut(G.at(T)));
      rings.forEach(function (r, i) { var h = l[i]; r.visible = !!h && vis; if (!r.visible) return; var u = clamp((h.t - T) / (G.beat * 1.6), 0, 1), z = p; if (h.k === 'uti') { var f = fr.track; z = [f[0] + (f[1] - f[0]) * h.x / 3, f[2], f[3]]; } at(r, z[0], z[1], z[2]); r.scale.setScalar((h.k === 'uti' ? 0.42 : fr.flat ? 1 : 1.12) * (1 + u * 2.1)); r.rotation.x = fr.flat ? -Math.PI / 2 : 0; r.material.opacity = 1 - u * 0.75; r.material.color.set(team && team.n > 1 ? X.COL[h.who] : COL[id]); });
      if (goal.visible) { at(goal, p[0], p[1], p[2]); goal.scale.setScalar(fr.flat ? 1 : 1.12); goal.rotation.x = fr.flat ? -Math.PI / 2 : 0; }
    }
    function camera() { yu.step(id); var tall = cam.aspect < 1, tn, d, big = id === 'hitomi' || id === 'kage', dn = mi && mode !== 'menu' ? 1 : 0; cam.fov = 40; tn = Math.tan(20 * Math.PI / 180); d = Math.max((id === 'kage' ? 4.7 : big ? 4.5 : 3.8) / tn, (tall ? 4.4 : 6.2) / (tn * cam.aspect)) * (1 + dn * 0.12); cam.updateProjectionMatrix(); cam.position.set(mode === 'menu' && !X.still ? Math.sin(t * 0.3) * 1.3 : 0, 3.5 + d * 0.13, d + 1.2); cam.lookAt(0, (id === 'kage' ? 2.35 : big ? 2.5 : tall ? 2.0 : 1.75) - dn * d * 0.085, 0); yu.put(0, 0.04, tall && d > 18 ? 3.3 : 3.25, 1); yu.scale.setScalar(tall ? 1 : 0.8); yu.position.set(0, tall ? (big ? 0 : -0.1) : big ? 0.05 : 0.1, 4.3); yu.rotation.x = 0.75; yu.visible = yuOn && !dn; }

    // 止めたあと：止めた所まで あと何拍か
    function again() { var n = redo > T ? Math.ceil((redo - T) / G.beat) : 0, c = X.$('.bt-r'); if (!n) { if (c) c.remove(); return; } if (!c) { c = document.createElement('div'); c.className = 'bt-r mi-out'; X.hud.appendChild(c); } if (c.textContent !== String(n)) c.textContent = n; }
    // ---- たたく ----
    function pop(s, c) { var o = X.$('.ry-j'); if (o) o.remove(); o = document.createElement('div'); o.className = 'ry-j a mi-out bt-j ' + (c || '') + (id === 'hitomi' ? ' yo' : ''); o.innerHTML = F(s); X.hud.appendChild(o); }
    function hit(who, ms) {
      if (mi) return hitM(who || 0, ms); if (mode !== 'play' || !G || G.at(T) < -0.6) return; if (T < redo - 0.05) { swing = 1; return; } var late = ms && !root.Mini.hold ? clamp((ms - last) / 1000, -0.06, 0.06) : 0, h = G.tap(T + late, who), hint = G.hint; swing = 1; if (id === 'sippo' && lift <= 0.12) lift = 0.46;
      if (id === 'hitomi' && hint !== 'stop') walk = 1; sound(h); if (!h) { if (hint === 'stop') { pop('しーっ…'); sad = 0.4; X.tone(196, 0.18, 0.09, 'triangle', 147); } else if (hint === 'mada') { pop('👀 まだだよ'); swing = 0; } else if (hint) pop(hint === 'early' ? 'ちょっと 早《はや》い' : 'ちょっと おそい'); return; }
      if (h.got === 3) return pop('👂 合図《あいず》を よく きいてね'); good(h, h.got === 2);
      if (!h.pre) gauge(); pop(h.got === 2 ? 'ぴったり！' : 'いいね！', h.got === 2 ? 'p' : '');
    }
    // 当たった時の 場面の動き
    function good(h, just) {
      run++; help = Math.max(0, help - (run % 3 ? 0 : 1)); joy = 0.35; var y = id === 'sippo' ? 0.4 : 1.7;
      if (h.k === 'hosi') { var o = fly.filter(function (f) { return f.h === h; })[0]; if (o) { var n = sky.length + fly.filter(function (f) { return f.back; }).length; o.back = 0.001; o.p = o.g.position.toArray(); o.star = [((n * 5) % 13 - 6) * 1.5, 8 + (n * 7 % 5) * 1.1, -16]; } }
      if (h.k === 'uti') { var s = spots[h.i]; if (s.visible) { s.material.color.set('#ffffff'); s.scale.setScalar(1.8); if (!X.still) X.burst(s.position.x, s.position.y, s.position.z, just ? 12 : 6, just ? 3.6 : 2.4); } heat(Math.min(1, run / 14)); if (id === 'kage') hurt = 0.6; } else if (!X.still) X.burst(fr.kid[0], y, fr.kid[1] + 0.8, just ? 12 : 6, just ? 3.6 : 2.4);
    }
    // みんなで：自分の太鼓を たたく。音は1人ずつ 高さがちがい（どの2つも にごらない）、全員そろうと 大きく重なる。だれが はずれたかは 出さない
    function hitM(i, ms) {
      if (mode !== 'play' || !G || !team || i >= team.n) return; pd3[i].sq = 1; X.tone(150, 0.18, 0.2, 'sine', 62); X.noise(0.05, 0.1, 900); if (G.at(T) < -0.6 || T < redo - 0.05) return;
      var late = ms && !root.Mini.hold ? clamp((ms - last) / 1000, -0.06, 0.06) : 0, r = G.tap(T + late, i), h = r && r.h, p = padAt(i); if (!r) return;
      var bar = Math.max(0, Math.floor(G.at(T) / 4)), f = semi(SONG[id].root, 24 + SONG[id].bass[bar % 4]); X.tone(f * [1, 1.5, 2, 3][i], 0.4, 0.12, 'triangle'); if (!X.still) for (var j = 0, k = pd3[i].g.scale.x; j < (r.just ? 7 : 4); j++) X.dot(p.x + (Math.random() - 0.5) * k, p.y, p.z, (Math.random() * 2 - 1) * 2.4 * k, (2 + Math.random() * 2.4) * k, 0, (0.13 + Math.random() * 0.1) * k, [X.COL[i], '#ffffff', '#ffd84a'][j % 3], 0.6, 9 * k);
      if (r.first) { swing = 1; if (id === 'sippo' && lift <= 0.12) lift = 0.46; if (id === 'hitomi') walk = 1; good(h, r.just); } if (!h.pre) gauge(); if (r.all) soro(f);
    }
    function soro(f) { pop('そろった！', 'p so'); [1, 1.5, 2, 3, 4].forEach(function (k) { X.tone(f * k, 0.7, 0.05, 'triangle'); }); X.noise(0.35, 0.09, 6000); joy = 0.6; if (!X.still) X.burst(fr.kid[0], 2.6, fr.kid[1] + 0.6, 16, 4.4); }
    function sound(h) {
      var ok = h && h.got < 3, r = SONG[id].root;
      if (id === 'kaji') { if (ok) clang(null, 880 + h.i * 55, 0.2); else X.noise(0.05, 0.08, 2600); } else if (id === 'hosi') { if (ok) { X.tone(semi(r, 24 + [0, 4, 7, 12][run % 4]), 0.45, 0.17, 'triangle'); X.noise(0.07, 0.12, 3200); } else X.noise(0.08, 0.06, 1400); }
      else if (id === 'sippo') X.tone(300, 0.22, ok ? 0.15 : 0.07, 'triangle', 640); else if (id === 'hitomi') { X.noise(0.05, 0.14, 700); if (ok) X.tone(semi(r, 24 + [0, 3, 7, 10][run % 4]), 0.18, 0.1, 'triangle'); }
      else if (ok && h.k === 'uti') { X.tone(130, 0.24, 0.25, 'sine', 60); X.tone(semi(r, 24 + h.i * 2), 0.25, 0.1, 'triangle'); } else { X.noise(0.08, ok ? 0.16 : 0.06, 1200); if (ok) X.tone(semi(r, 24 + [0, 3, 7, 12][run % 4]), 0.3, 0.14, 'triangle'); }
      if (ok && h.got === 2) X.tone(semi(r, 36), 0.3, 0.05, 'sine');
    }
    var lost = 0;
    function passed(h) {
      if (h.k === 'tomaru') { if (h.got > 0) { run++; joy = 0.4; pop('とまれた！', 'p'); X.tone(784, 0.25, 0.1, 'triangle'); X.tone(1175, 0.3, 0.08, 'triangle'); if (!h.pre) gauge(); } return; }
      lost = run === lost0 ? lost + 1 : 1; lost0 = run; if (id === 'sippo') { sad = 0.3; if (lift <= 0) lift = 0.3; } if (lost > 1) { help = 2; if (X.small || lost === 2) X.tip(mi ? MT : fr.goal ? '輪《わ》が かさなったら タッチ' : '印《しるし》が 光《ひかり》に 来《き》たら タッチ'); } if (lost === 1 && (!mi || mtOff)) X.tip('');
    }
    var MT = '自分《じぶん》の 色《いろ》の 太鼓《たいこ》を、輪《わ》が かさなったら タッチ', mtOff = false, lost0 = -1, cv = X.$('canvas'); function pd(e) { if (X.$('.mi-ov')) return; if (root.Sound) root.Sound.unlock(); hit(mi && team ? clamp(Math.floor(e.clientX / X.w * team.n), 0, team.n - 1) : null, e.timeStamp); } cv.addEventListener('pointerdown', pd);

    // ---- 上の札：拍のランプ・いまの合図・鼓動の量 ----
    function top() { var o = document.createElement('div'); o.className = 'bt-h'; o.innerHTML = '<div class="bt-l" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="bt-g" aria-hidden="true"><b></b><svg viewBox="-14 -14 28 28"><path d="M0 11-10 1V-5L-6-9-2-8 0-5 2-8 6-9 10-5V1z" fill="#ff4f6d" stroke="#2b2340" stroke-width="2.4" stroke-linejoin="round"/></svg></div>'; X.hud.appendChild(o); var s = document.createElement('div'); s.className = 'bt-s'; s.setAttribute('role', 'status'); s.style.visibility = 'hidden'; X.hud.appendChild(s); gauge(); }
    var lampI = null; function lamps(b) { var i = Math.floor(b + 0.02), c; if (i === lampI) return; lampI = i; X.hud.querySelectorAll('.bt-l i').forEach(function (e, k) { e.classList.toggle('on', k === ((i % 4) + 4) % 4); }); if (i < 0) { c = X.$('.ry-c'); if (!c) { c = document.createElement('div'); c.className = 'ry-c mi-out'; X.hud.appendChild(c); } c.textContent = i < -4 ? '' : i === -1 ? 'ゴー' : String(-1 - i); } else { c = X.$('.ry-c'); if (c) c.remove(); } }
    function gauge() { var e = X.$('.bt-g b'); if (e && G) { var r = G.sum(); e.style.width = Math.min(100, r.hit / Math.max(1, r.n) * 100) + '%'; } }
    var whoNow = -1; function star(i) { var r = G.sum(i); return Math.round(r.hit / Math.max(1, r.n) * 10); }
    function heads() { X.heads(Array.from({ length: team.n }, function (_, i) { return star(i); }), '★'); }
    function turn() { if (team.n < 2 || mi) return; var h = G.hits.filter(function (x) { return !x.got && !x.out; })[0]; if (!h || h.who === whoNow) return; whoNow = h.who; X.who = whoNow; heads(); X.msg('<i class="mi-no" style="--c:' + X.COL[whoNow] + '">' + (whoNow + 1) + '</i>', 'ok dg', 0.8); }

    // ---- 1回 ----
    var done = null, NAME = { kaji: '光《ひかり》の つるぎが 完成《かんせい》！', hosi: '星空《ほしぞら》が もどった！', sippo: 'ドラゴンが にっこり！', hitomi: 'やみの ひとみを 突破《とっぱ》！', kage: 'きょじんに うち勝《か》った！' }, TIP = { kaji: '見本《みほん》と おなじに うとう', hosi: '輪《わ》が かさなったら タッチ', sippo: 'しっぽが 来《き》たら タッチで とぶ', hitomi: '輪《わ》に 合《あ》わせて タッチ。目《め》が あいたら 止《と》まる', kage: 'まねして うつ。玉《たま》は はねかえす' };
    async function game() {
      var re = X.re; X.re = null; team = X.begin(S, re && re.st); var log = X.log = []; X.bgm(null); clean(); mi = team.n > 1 && S.mo !== 'jun'; if (mi) { try { await drums(team.n); } catch (e) { console.error(e); mi = false; } if (ended) return; } for (var i = 0; i < team.n; i++) lags[i] = C.Lag((lags[i] || lags[0]).v);
      X.mark({ st: team.st }); G = mi ? C.minna(id, S.k, team.n, lags, ez) : C.make(id, S.k, team.n, team.st, lags); T = -0.6; redo = -9; a0 = null; nextQ = nextC = seenC = 0; lampI = null; run = help = lost = 0; lost0 = -1; line = null; whoNow = -1; phase = ''; mode = 'play'; X.hud.querySelectorAll('.bt-h,.bt-s,.bt-r,.ry-c').forEach(function (e) { e.remove(); }); top(); if (team.n > 1 && !mi) heads(); mtOff = false; X.tip(mi ? MT : '');
      await new Promise(function (ok) { done = ok; }); X.tip(''); say(''); try { if (lags[0].log.length > 5) localStorage.setItem(KEY, lags[0].v.toFixed(3)); } catch (e) {}
      var r = G.sum(true), one = mi || team.n < 2, v = one ? [r.hit] : Array.from({ length: team.n }, function (_, i) { return star(i); }); if (mi) ez = G.P.map(function (p) { return p.ez; }); X.hud.querySelectorAll('.bt-h,.bt-s').forEach(function (e) { e.remove(); }); X.$('.mi-ps').style.display = 'none'; X.hud.querySelectorAll('.pt-s').forEach(function (e) { e.style.display = 'none'; });
      mode = 'fin'; fin = 0; kodo.visible = true; joy = 9; spots.forEach(function (s) { s.visible = false; }); X.bgm('win'); X.msg(r.medal ? NAME[id] : '鼓動《こどう》が もどってきた！', 'big', 2.2); X.burst(0, 4.6, 1.4, 34, 5); await X.wait(2700); mode = 'rest'; joy = 0; kodo.visible = false;
      if (await X.done({ game: 'beat', lv: S.lv, t: r.medal ? NAME[id] : '鼓動《こどう》が もどってきた！', medal: r.medal ? ['', '銅《どう》メダル', '銀《ぎん》メダル', '金《きん》メダル'][r.medal] : 'さいごまで できた！', v: v, u: one ? '／' + r.n : '★', sub: mi ? ['そろった ' + r.soro + '回《かい》'] : one ? ['ぴったり ' + r.just] : null, more: '', right: 0, total: 0, log: log })) start();
    }
    function spot(h) { var p = fr.goal, f = fr.track; if (h.k === 'uti') p = [f[0] + (f[1] - f[0]) * h.x / 3, f[2], f[3]]; return X.px(p[0], p[1], p[2]); }
    var KAO = function (x, y, c) { return '<rect x="' + x + '" y="' + y + '" width="15" height="15" rx="4" fill="' + c + '" stroke="#2b2340" stroke-width="2.4"/>'; }, KYO = '<svg class="bt-mo" viewBox="0 0 56 34" aria-hidden="true">' + KAO(3, 2, '#ff7a1a') + KAO(20.5, 2, '#2f7dff') + KAO(38, 2, '#16a05a') + '<path d="M6 22h44v4c0 4-10 6-22 6S6 30 6 26z" fill="#ffd84a" stroke="#2b2340" stroke-width="2.4" stroke-linejoin="round"/></svg>', JUN = '<svg class="bt-mo" viewBox="0 0 56 34" aria-hidden="true">' + KAO(2, 10, '#ff7a1a') + KAO(39, 10, '#2f7dff') + '<path d="M21 17.5h10m-4-5 6 5-6 5" fill="none" stroke="#2b2340" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    async function start() {
      mode = 'menu'; G = null; team = null; yuOn = false; clean(); X.bgm('town');
      await X.menu('伝説《でんせつ》の ビート', '静寂《せいじゃく》の魔王《まおう》シズマールの 黒《くろ》い雲《くも》が、王国中《おうこくじゅう》の音《おと》を のみこんだ。<br>5つの 鼓動《こどう》を ならして、伝説《でんせつ》の 音《おと》を とりもどせ！', [['はやさ', 'k', [['k', 'とても ゆっくり'], ['a', 'ゆっくり'], ['b', 'ふつう'], ['c', 'はやい']]]].concat(X.rows().slice(0, 1), [['あそびかた', 'mo', [['kyo', 'みんなで いっしょに', KYO], ['jun', '順番《じゅんばん》に', JUN]], 'nin']]), S); game();
    }
    return {
      men: men, start: start, tick: tick, S: S, hit: hit, get mi() { return mi; }, padPx: function (i) { var p = padAt(i); return X.px(p.x, p.y, p.z); }, mode: function () { return mode; }, get core() { return G; }, get T() { return T; }, set T(v) { T = v; }, free: true, size: function () { camera(); },
      say: function () { return mode === 'play' ? [mi ? MT : TIP[id]].concat(phase ? [phase] : []) : null; },
      guide: function () { if (mode !== 'play' || !G || mi || G.at(T) < 0) return null; var h = G.hits.filter(function (x) { return !x.got; })[0]; return !h || !h.pre || h.k === 'tomaru' || h.t - T > G.beat * 1.2 ? null : { k: 'beat-' + id, at: spot(h), say: TIP[id] }; },
      half: function (side, no) { var l = X.pads.length, k; if (!mi || !team || l >= team.n) return; k = Math.min(l, team.n - l); hitM(no < k ? no * 2 + side : k + no); },   // コントローラーが 人数より少ない時：はじめの台から、左右を2人で持つ（mini.js の pad）
      btn: function (k, on, no) { if (!on || !team || !/^[ABudlr]$/.test(k)) return;
        if (mi) { var n = team.n, l = X.pads ? X.pads.length : 0; if (no != null && l >= n) return hitM(no); if (no != null) return; return hitM( /^[lud]$/.test(k) ? 0 : 1); }   // 人数分のコントローラーなら 1人1台。足りなければ 左右を2人で分ける。のこりの人は 指で
        if (team.n > 1 && X.pads && X.pads.length >= team.n && no != null) return no < team.n ? hit(no) : null; hit(null); },
      // もどってきたら、4拍 もどって 音と合図を聞きなおす（取った当たりは そのまま。止めた所までは たたいても 数えない）
      pause: function (on) {
        a0 = null; if (on || !G || mode !== 'play') return; var n = G.hits.filter(function (h) { return !h.out && (mi || !h.got); })[0]; redo = T; if (n && n.k !== 'tomaru') redo = Math.min(redo, n.t - n.win); T = Math.max(-0.6, T - 4 * G.beat);
        fly.forEach(function (f) { f.g.visible = false; }); spots.forEach(function (s) { s.visible = false; }); line = null; awake = 0; say(''); nextQ = Math.max(0, Math.ceil(T / (G.beat / 2))); nextC = seenC = 0;
        quiet = true; for (; seenC < G.cues.length && G.cues[seenC].t <= T; seenC++) if (G.cues[seenC].t > T - 8 * G.beat || !/uti|nage/.test(G.cues[seenC].k)) cue(G.cues[seenC]); quiet = false; nextC = seenC; if (line && T > line.t + 8 * G.beat) { line = null; spots.forEach(function (s) { s.visible = false; }); say(''); } swing2 = throwing = 0; fist.forEach(function (f) { f.userData.v = 0; }); lampI = null; lost0 = -1; lost = 0; gauge(); var j = X.$('.ry-j'); if (j) j.remove();
      },
      end: function () { ended = true; cv.removeEventListener('pointerdown', pd); sc.fog = null; [ringG, dotG, hand.geometry].forEach(function (g) { g.dispose(); }); rings.concat(spots, [goal, hand]).forEach(function (m) { m.material.dispose(); }); kenM.dispose(); pd3.forEach(function (o) { o.own.forEach(function (x) { x.dispose(); }); o.w.forEach(function (q) { q.material.dispose(); }); }); }
    };
  });
})(window);
