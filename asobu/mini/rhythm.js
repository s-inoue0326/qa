// とびとび太鼓：足場を1拍ずつ進み、n とびの数（九九の答え）の太鼓に乗る瞬間にタッチする。計算（拍と判定）は rhythm_core.js
(function (root) {
  'use strict';
  var TM = [0, 9, 8, 9, 8], W = 1.8, CH = 9.6, NCH = 6, NT = 18, GOAL = [25, 20, 14];                       // 人数ごとに いくつ目まで（同じ数ずつ たたく）、足場の間、背景1組の長さと数、足場を使い回す数、メダルの数（27のうち）
  var ROW = { 2: 7, 5: 7, 3: 8, 4: 8, 6: 17, 7: 17, 8: 18, 9: 18 };                                // 九九の段 → js/quiz.js の段
  var SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98], ROOT = [130.81, 98, 110, 87.31];     // 当たるたびに上がる音、低い音（ハ・ト・イ・ヘ）
  function hatsu(n) { return n + '発《' + ({ 3: 'ぱつ', 6: 'ぱつ', 8: 'ぱつ', 1: 'ぱつ' }[n] || 'はつ') + '》'; }                // 3ぱつ・4はつ・6ぱつ の読み分け
  root.Mini.add('rhythm', async function (X) {
    var T3 = X.T3, C = root.RhythmCore, F = X.F, a = await Promise.all([X.load('rhythm')].concat(['ghost', 'grass', 'ice', 'metal', 'water', 'unicorn'].map(function (n) { return X.load('../race/m/' + n + '.glb'); }))), P = a[0], art = X.opt.art || {};
    var S = X.team({ k: String(X.opt.grade === 0 ? 2 : X.grade >= 4 ? 7 : X.grade === 3 ? 6 : X.grade === 2 ? 3 : 2) }), team = null, TIMES = 9, star = [0, 0, 0, 0], sc = X.scene, cam = X.cam, mode = 'menu', G = null, round = 0, t = 0, T = 0, px = 0;

    // ---- 場所：夕方のお祭り ----
    X.sky('#4a3fae', '#ffab7c', '#5a4aa8'); X.hemi.color.set('#fff0e6'); X.hemi.groundColor.set('#a48fc8'); sc.fog = new T3.Fog('#d98a94', 45, 130);
    function at(m, x, y, z) { m.position.set(x, y, z); return m; }
    var sea = new T3.Mesh(new T3.PlaneGeometry(400, 260), new T3.MeshBasicMaterial({ color: '#4b4aa6' })); sea.rotation.x = -Math.PI / 2; at(sea, 0, -2.7, -60); sc.add(sea);
    var glint = X.many({ g: new T3.BoxGeometry(1.6, 0.04, 0.16), m: new T3.Matrix4() }, Array.from({ length: 40 }, function (_, i) { return [((i * 37) % 60) - 30, -2.65, ((i * 5) % 14) - 6, 0, 0.5 + (i % 4) * 0.3]; }), new T3.MeshBasicMaterial({ color: '#ffc08a' })); glint.frustumCulled = false; sc.add(glint);
    var far = new T3.Group(), hill = X.mesh(P.hill), hill2 = X.mesh(P.hill), yag = X.mesh(P.yagura); hill.scale.set(2.6, 1.15, 2.2); at(hill, -30, -3, -66); hill2.scale.set(2.4, 0.95, 2.2); at(hill2, 36, -3, -70); yag.scale.setScalar(1.25); at(yag, 9, -0.6, -27); far.add(hill, hill2, yag); sc.add(far); var farW = new T3.Group(), rocket = null; sc.add(farW);
    var rope = new T3.BoxGeometry(CH, 0.07, 0.07), ropeM = new T3.MeshBasicMaterial({ color: '#2b2a3a' }), fans = [], lamps = [], quays = [], stalls = [], decos = [], chunks = Array.from({ length: NCH }, function (_, i) {
      var g = new T3.Group(), b = new T3.Group(), qy = X.mesh(P.quay); quays.push(qy); stalls.push(b); g.add(qy, b); b.add(at(X.mesh(P['shop' + (i % 3 + 1)]), 0, 0, -1.2)); [-4.3, 4.3].forEach(function (x) { b.add(at(X.mesh(P.pole), x, 0, 3.6)); });
      [-2.6, 0, 2.6].forEach(function (x, j) { var l = X.mesh(P.lantern); at(l, x + 0.01, 4.6 - (j === 1 ? 0.45 : 0), 3.6); b.add(l); lamps.push(l); });
      b.add(at(new T3.Mesh(rope, ropeM), 0, 5.02, 3.6));
      var m = X.mesh(a[1 + i % 6].far), h = new T3.Group(); m.scale.setScalar(1.7); h.add(m); at(h, (i % 2 ? 1 : -1) * 2.2, 0, 2.6); h.rotation.y = 0; g.add(h); fans.push(h); g.position.z = -9; sc.add(g); return g;
    });
    // 足場：使い回す。数字は1枚の絵にまとめて、板の UV で切り替える
    var NUM = 10, cv0 = document.createElement('canvas'); cv0.width = 1024; cv0.height = 1024; var cx = cv0.getContext('2d'); cx.textAlign = 'center'; cx.textBaseline = 'middle';
    for (var i = 0; i < 100; i++) { var ux = (i % NUM + 0.5) * 102.4, uy = (Math.floor(i / NUM) + 0.5) * 102.4, s = i === 0 ? '' : i === 99 ? '？' : String(i); cx.font = '900 76px "Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif'; cx.lineWidth = 12; cx.lineJoin = 'round'; cx.strokeStyle = '#fff'; cx.strokeText(s, ux, uy + 4); cx.fillStyle = '#2b2340'; cx.fillText(s, ux, uy + 4); }
    var tex = new T3.CanvasTexture(cv0); tex.colorSpace = T3.SRGBColorSpace; tex.anisotropy = 4; var lm = new T3.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.1, fog: false });
    var tiles = Array.from({ length: NT }, function () { var g = new T3.Group(), a = X.mesh(P.tile), b = X.mesh(P.drum), q = new T3.PlaneGeometry(1.25, 1.25), l = new T3.Mesh(q, lm); at(l, 0, -0.44, 0.88); g.add(a, b, l); sc.add(g); return { g: g, a: a, b: b, q: q, l: l, v: null, num: null, sq: 0 }; });
    function label(o, n) { if (o.num === n) return; o.num = n; var u = (n % NUM) / NUM, v = 1 - Math.floor(n / NUM) / NUM, p = o.q.attributes.uv; p.setXY(0, u, v); p.setXY(1, u + 0.1, v); p.setXY(2, u, v - 0.1); p.setXY(3, u + 0.1, v - 0.1); p.needsUpdate = true; }
    var pics = await Promise.all([X.pic(art.idle, 2.5), X.pic(art.joy || art.idle, 2.5)]), kid = new T3.Group(), sh = X.shadow(1.6, 1.1), joy = 0; pics.forEach(function (p) { if (p) { p.renderOrder = 2; kid.add(p); } }); sc.add(kid, sh);

    // ---- 面：景色・跳び方・曲・数の向き ----
    //  sp 速さ、hop 跳ぶ高さ、rev 大きい数から へっていく（ロケットの 秒読み）、root 低い音の進み方、tune 曲の調子（band() の中）
    var KYOKU = { matsuri: { sp: 1, hop: 0.95, root: ROOT }, umi: { sp: 0.9, hop: 1.35, root: [130.81, 174.61, 130.81, 98] }, yuki: { sp: 1, hop: 0.95, root: [174.61, 146.83, 116.54, 130.81] }, uchu: { sp: 1, hop: 1.7, rev: true, root: [110, 87.31, 130.81, 98] } }, ky = KYOKU.matsuri, kid0 = 'matsuri';
    var yu = X.yuka(8, { row: 1 }).put(0, -0.25, 4.1); yu.rotation.x = 0.9; sc.add(yu);   // 岸の手前に 書いた「すること」
    async function men(m) {
      var w = await root.Men.set(X, m, { air: [] }, [far].concat(stalls), 20), D = root.Men; ky = KYOKU[m.id]; kid0 = m.id; decos.concat(farW.children.slice()).forEach(function (g) { if (g.parent) g.parent.remove(g); g.traverse(function (o) { if (o.isInstancedMesh) o.dispose(); }); }); decos = []; rocket = null;
      quays.forEach(function (q) { D.tint(X, q, w && { brown: w.top, gray: w.top2, green: w.top, red: w.side, blue: w.side }); }); sea.material.color.set(w ? w.sea : '#4b4aa6'); glint.material.color.set(w ? w.foam : '#ffc08a'); if (!w) return;
      chunks.forEach(function (g, i) { var l = { big: [], mid: [[-3.5, 0, -1.4, 0.3, 0.92], [3.2, 0, -1.9, -0.3, 0.92]], low: [[0.2, 0, -1.9, 0.4, 0.9]] }, k = Object.assign({}, w); k.mid = w.mid.slice(i % w.mid.length).concat(w.mid); k.low = w.low.slice(i % w.low.length); var d = D.deco(X, w.P, k, l); decos.push(d); g.add(d); });
      var f = Object.assign({}, w); if (m.id === 'uchu') f.big = [['moon', 1.8]]; farW.add(D.deco(X, w.P, f, { big: [[-20, -2.6, -46, 0.4, 2.1], [30, -2.6, -52, -0.4, 2.2]], air: [[-12, 11, -50, 0, 1.3], [17, 13, -54, 0, 1.3], [38, 10, -60, 0, 1.4]] })); if (m.id === 'uchu') { rocket = X.mesh(w.P.rocket); rocket.scale.setScalar(2.1); rocket.position.set(9, -1.6, -27); farW.add(rocket); }
    }
    function num(v) { return ky.rev ? +S.k * (TIMES + 1) - v : v; }                             // 足場 v 番に書く数

    // ---- 見た目：何番の足場が どう見えるか ----
    var open = {};                                                                                // 太鼓だと分かった足場
    function dress(o, v) {
      var n = +S.k, mul = v > 0 && v <= n * TIMES && v % n === 0, on = mode !== 'menu', vis = v > -7 && v <= n * TIMES + 4, drum = !!(mul && (!on || round === 0 || X.small || open[v])); o.v = v; o.g.visible = vis; if (!vis) return; o.a.visible = !drum; o.b.visible = drum;
      label(o, v < 1 || v > n * TIMES || mode === 'ask' ? 0 : on && round === 2 && !X.small && !open[v] && v > n ? 99 : num(v));      // 3回目は、はじめの1つ分のほかは数字をかくす
      at(o.l, 0, drum ? -0.46 : -0.44, drum ? 0.93 : 0.88);
    }
    var tailX = function (v) { return ((v % NT) + NT) % NT; };
    function layout() { var v0 = Math.round(px / W) - 7; for (var i = 0; i < NT; i++) { var v = v0 + i, o = tiles[tailX(v)]; o.g.position.x = v * W; dress(o, v); o.sq = Math.max(0, o.sq - 0.09); o.g.position.y = -o.sq * 0.35; o.b.scale.set(1 + o.sq * 0.18, 1 - o.sq * 0.2, 1 + o.sq * 0.18); } }
    function camera(dt) {
      var tall = cam.aspect < 0.9, tn, d, k; cam.fov = tall ? 52 : 42; tn = Math.tan(cam.fov * Math.PI / 360); d = X.clamp(Math.max(5.2 / tn, 5.7 / (tn * cam.aspect)), 11, 21); cam.updateProjectionMatrix();
      var x = px + (tall ? 2.6 : 3.4); k = 1 - Math.exp(-dt * 9); if (mode === 'menu') x = px + Math.sin(t * 0.2) * 3; cam.x0 = cam.x0 == null ? x : cam.x0 + (x - cam.x0) * k; yu.position.x = cam.x0 + (tall ? 0.1 : 1.6); yu.scale.setScalar(tall ? 0.9 : 1); cam.position.set(cam.x0, tall ? 5 : 4.6, d); cam.lookAt(cam.x0, tall ? 1.5 : 1.9, 0);
    }

    // ---- 時計：音の時計に合わせる（音が出せないときは コマの時間で進む） ----
    var a0 = null, last = 0, next = 0, cPrev = -1, still = 0;
    function clock(dt) { T += dt; last = performance.now(); var c = X.ctx(); if (!c || root.Mini.hold) { a0 = null; return; } still = c.currentTime === cPrev ? still + dt : 0; cPrev = c.currentTime; if (still > 0.3) { a0 = null; return; } var lat = c.outputLatency || c.baseLatency || 0; if (a0 == null) { a0 = c.currentTime - lat - T; return; } var d = c.currentTime - lat - a0 - T; T += Math.abs(d) > 0.06 ? d : d * 0.12; }
    // 伴奏：0.25秒先まで音を予約する。1つ分（n 拍）を1小節にして、太鼓の拍だけ形を変える
    function band() {
      var c = X.ctx(); if (!c || a0 == null || !G) return; var n = round === 2 ? 4 : G.n, RT = ky.root;       // 3回目は、伴奏から太鼓の場所が分からないように 4拍ずつ
      for (; ; next++) {
        var v = next - C.B.count + 1, tm = (next) / G.rate, w = a0 + tm; if (tm > T + 0.25 || v > G.len + 1) return; if (w < c.currentTime) continue;
        if (v < 1) { if (next < C.B.count) { X.tone(next === C.B.count - 1 ? 1174 : 880, 0.09, 0.16, 'square', null, w); } continue; }
        if (v > G.len) { [523.25, 659.25, 783.99].forEach(function (f) { X.tone(f, 0.9, 0.09, 'triangle', null, w); }); continue; }
        var bar = Math.floor((v - 1) / n), b = (v - 1) % n, r = RT[bar % 4], on = v % n === 0, half = 0.5 / G.rate; if (kid0 !== 'matsuri') { tune(kid0, r, b, on, w, half, bar, n); continue; } X.noise(0.04, b % 2 ? 0.05 : 0.08, 7000, w); X.noise(0.03, 0.035, 9000, w + half);
        if (b === 0) { X.tone(r / 1, 0.3, 0.2, 'triangle', null, w); X.tone(120, 0.14, 0.22, 'sine', 50, w); } else if (!on) X.tone(r * (b % 2 ? 1.5 : 2), 0.16, 0.1, 'triangle', null, w);
        if (!on) { X.tone(r * [4, 5, 6, 8, 6, 5, 4, 6][b % 8] * (r === 110 && b % 8 % 4 === 1 ? 0.96 : 1), 0.2, 0.05, 'square', null, w); } else { X.noise(0.12, 0.14, 1800, w); X.tone(r * 6, 0.35, 0.07, 'triangle', null, w); X.tone(r * 8, 0.35, 0.06, 'triangle', null, w); }
      }
    }

    // 面ごとの曲：なみ＝波の音と 木の太い音、ゆき＝すずと 鉄きん、うちゅう＝うかぶ電子音と 秒読みの点
    function tune(k, r, b, on, w, half, bar, n) {
      var UP = [4, 6, 5, 8, 6, 5, 8, 6];
      if (k === 'umi') { if (b === 0) { X.tone(r, 0.4, 0.2, 'sine', null, w); X.noise(1.1, 0.05, 700, w); } else if (b % 2) X.tone(r * 1.5, 0.2, 0.09, 'sine', null, w + half); X.noise(0.03, 0.06, 5200, w + half); if (!on) { X.tone(r * UP[b % 8], 0.24, 0.07, 'triangle', null, w); X.tone(r * UP[(b + 1) % 8], 0.2, 0.045, 'triangle', null, w + half); } else { X.tone(r * 4, 0.5, 0.08, 'triangle', null, w); X.tone(r * 5, 0.5, 0.06, 'triangle', null, w); X.noise(0.2, 0.09, 1500, w); } }
      else if (k === 'yuki') { X.noise(0.05, 0.05, 9500, w); X.noise(0.05, 0.028, 9500, w + half); if (b === 0) X.tone(r, 0.35, 0.18, 'triangle', null, w); else if (!on) X.tone(r * 2, 0.12, 0.07, 'triangle', null, w); var f = r * (on ? 8 : UP[b % 8]); X.tone(f, 0.7, 0.07, 'sine', null, w); X.tone(f * 3, 0.25, 0.018, 'sine', null, w); if (on) { X.tone(f * 1.25, 0.8, 0.05, 'sine', null, w); X.noise(0.18, 0.07, 6500, w); } }
      else { if (b === 0) { X.tone(r / 2, 0.8, 0.16, 'sawtooth', null, w); X.tone(140, 0.14, 0.2, 'sine', 45, w); } X.noise(0.03, b % 2 ? 0.03 : 0.05, 6800, w); [0, 1].forEach(function (j) { if (!on || !j) X.tone(r * [4, 6, 8, 6, 5, 8, 6, 5][(b * 2 + j) % 8], 0.12, 0.034, 'square', null, w + j * half); }); if (on) { X.tone(r * 8, 0.5, 0.06, 'sine', r * 12, w); X.noise(0.14, 0.12, 1800, w); } }
    }

    // ---- 1コマ ----
    var trail = 0;
    function tick(dt) {
      t += dt; if (mode === 'play' && G) { clock(dt); band(); G.miss(T, team.n > 1).forEach(missed); var q = G.at(T); if (count !== null) counting(q); if (G.end(T)) { mode = 'rest'; var f = done; done = null; if (f) f(); } }
      var g = mode === 'play' && G ? G.at(T) : px / W, k = Math.floor(g), u = g - k; if (mode === 'play' && G) { g = X.clamp(g, 1 - C.B.count - 1, G.len + 2); k = Math.floor(g); u = g - k; }
      var mv = u < 0.25 ? 0 : (u - 0.25) / 0.75, y = mode === 'play' && g < G.len + 2 && !(u < 0.25) ? Math.sin(mv * Math.PI) * ky.hop : 0; px = (k + mv) * W; kid.position.set(px, y, 0.1); joy = Math.max(0, joy - dt); var sq = mode === 'play' && u < 0.18 && !X.still ? 1 - (0.18 - u) * 0.7 : 1; kid.scale.set(2 - sq, sq, 1);
      if (pics[0]) pics[0].visible = !(joy && pics[1]); if (pics[1]) pics[1].visible = !!joy; at(sh, px, 0.03, 0.1); sh.material.opacity = 1 - y * 0.4;
      if (team && team.n > 1 && mode === 'play' && G) { var nx = G.hits.filter(function (h) { return !h.got; })[0]; X.hud.querySelectorAll('.ry-side').forEach(function (x, i) { x.classList.toggle('on', !!nx && nx.who === i); }); }     // 次にたたく人を光らせる
      layout(); camera(dt); var c = Math.floor((cam.x0 || 0) / CH); chunks.forEach(function (h, i) { var j = c - 2 + ((i - c + 2) % NCH + NCH) % NCH; h.position.x = j * CH; });
      sea.position.x = cam.x0; glint.position.x = Math.floor(cam.x0 / 20) * 20 + Math.sin(t * 0.5) * 0.6; far.position.x = farW.position.x = cam.x0 * 0.86; if (rocket) { rocket.position.y = mode === 'fire' && !X.still ? rocket.position.y + dt * (4 + (rocket.position.y + 1.6) * 1.1) : -1.6; if (mode === 'fire' && rocket.position.y < 30) X.dot(farW.position.x + 9 + (Math.random() - 0.5) * 2, rocket.position.y - 0.4, -26, (Math.random() - 0.5) * 3, -5, 0, 0.7, ['#ffd84a', '#ff8a2f', '#ffffff'][Math.floor(Math.random() * 3)], 0.7, 2); } var bt = mode === 'play' ? Math.abs(Math.sin(G.at(T) * Math.PI)) : Math.abs(Math.sin(t * 3)); fans.forEach(function (f, i) { f.position.y = X.still ? 0 : bt * (joy ? 0.7 : 0.3) * (i % 2 ? 1 : 0.7); }); lamps.forEach(function (l, i) { l.rotation.z = X.still ? 0 : Math.sin(t * 1.6 + i) * 0.07; });
      if (mode === 'fire') { trail -= dt; if (trail < 0 && shots > 0) { trail = 0.42; shots--; var x = cam.x0 + (Math.random() - 0.5) * 11, cs = [['#ffd84a', '#fff'], ['#ff6fa5', '#ffd0e0'], ['#6be0ff', '#fff'], ['#8df07a', '#ffe98f']][shots % 4], yy = 6.4 + Math.random() * 1.6; for (var i = 0; i < 26; i++) { var A = Math.PI * 2 * i / 26, v = i % 2 ? 4.4 : 2.7; X.dot(x, yy, -6, Math.cos(A) * v, Math.sin(A) * v, 0, 0.26, cs[i % 2], 1.25, 2.4); } X.noise(0.5, 0.2, 500); X.tone(160, 0.35, 0.16, 'sine', 55); } }
    }
    var count = null, shots = 0; function counting(q) { var k = Math.floor(q + C.B.count), e = X.$('.ry-c'); if (k >= C.B.count) { if (e) e.remove(); count = null; return; } if (k === count) return; count = k; if (!e) { e = document.createElement('div'); e.className = 'ry-c mi-out'; X.hud.appendChild(e); } e.textContent = k < 0 ? '' : k === C.B.count - 1 ? 'ゴー' : C.B.count - 1 - k; }

    // ---- たたく ----
    function pop(s, cls) { var o = X.$('.ry-j'); if (o) o.remove(); o = document.createElement('div'); o.className = 'ry-j a mi-out ' + (cls || ''); o.innerHTML = F(s); X.hud.appendChild(o); }
    function reveal(h) { open[h.v] = 1; lamp(h); }
    function hit(who, ms) {
      if (mode !== 'play' || !G) return; var now = performance.now(), late = ms && !root.Mini.hold ? X.clamp((ms - last) / 1000, -0.06, 0.06) : 0; X.tone(150, 0.2, 0.34, 'sine', 62); X.noise(0.05, 0.16, 900); if (now && G.at(T) < 0.4) return;
      var h = G.tap(T + late, team.n > 1 ? who : null); if (!h) { X.noise(0.04, 0.1, 2600); if (G.hint) pop(G.hint === 'early' ? 'ちょっと 早《はや》い' : 'ちょっと おそい'); return; }
      reveal(h); var o = tiles[tailX(h.v)]; o.sq = 1; if (h.got === 3) return pop('太鼓《たいこ》のときだけ！'); star[h.who]++; heads(); joy = 0.45; X.tone(SCALE[h.i - 1], 0.4, 0.17, 'triangle'); if (h.got === 2) X.tone(SCALE[h.i - 1] * 1.5, 0.35, 0.07, 'triangle'); X.burst(h.v * W, 0.4, 0.4, h.got === 2 ? 14 : 6, h.got === 2 ? 4 : 2.6); pop(h.got === 2 ? 'ぴったり！' : 'いいね！', h.got === 2 ? 'p' : '');
    }
    function missed(h) { reveal(h); if (!h.tapped) pop(num(h.v) + '<small style="font-size:.6em"> だったよ</small>'); }
    var cv = X.$('canvas'); function pd(e) { if (X.$('.mi-ov')) return; if (root.Sound) root.Sound.unlock(); hit(team ? X.clamp(Math.floor(e.clientX / X.w * team.n), 0, team.n - 1) : 0, e.timeStamp); } cv.addEventListener('pointerdown', pd);

    // ---- 上のちょうちん：たたいた数が 順にならぶ（先の数は見せない） ----
    function heads(w) { if (team.n > 1) { X.who = w == null ? -1 : w; X.heads(star.slice(0, team.n), '★'); } }
    function top() { var o = document.createElement('div'); o.className = 'ry-top'; o.innerHTML = '<div class="ry-l">' + Array(TIMES).fill('<i></i>').join('') + '</div><div class="ry-n">' + F(X.small ? (round + 1) + '回目《かいめ》' : ['1回目《かいめ》：太鼓《たいこ》を見《み》て', '2回目《かいめ》：太鼓《たいこ》は かくれている', '3回目《かいめ》：数字《すうじ》も かくれている'][round]) + '</div>'; X.hud.appendChild(o); heads(); if (team.n > 1) for (var i = 0; i < team.n; i++) { var b = document.createElement('div'); b.className = 'ry-side'; b.style.cssText = '--c:' + X.COL[i] + ';left:' + (i + 0.5) / team.n * 100 + '%'; b.innerHTML = '<b>' + (i + 1) + '</b>'; X.hud.appendChild(b); } }
    function lamp(h) { var e = X.hud.querySelectorAll('.ry-l i')[h.i - 1]; if (e) { e.textContent = num(h.v); e.className = h.got > 0 && h.got < 3 ? 'hit' : 'miss'; } }

    // ---- 問題（曲と曲の間。時間は計らない） ----
    function ask(n, i, lv) {
      if (lv === 'k') { var z = 2 + Math.floor(Math.random() * 6), l0 = [z - 1, z, z + 1]; return { step: null, mute: true, k: 'n' + z, lead: '数《かず》を 順番《じゅんばん》に 言《い》ってみよう', q: l0.join('、') + ' の つぎは？', a: String(z + 2), c: X.near(z + 2, [-1, 1, 2]), full: l0.concat(z + 2).join('、') }; }
      var pre = n * (i - 1), v = n * i, seq = []; for (var j = Math.max(1, i - 3); j < i; j++) seq.push(n * j);
      if (ky.rev && lv === 'a') { pre = n * i; v = pre - n; seq = [pre + 2 * n, pre + n, pre]; return { step: null, mute: true, k: pre + '-' + n, lead: seq.join('、') + ' の次《つぎ》の太鼓《たいこ》は？', q: pre + ' − ' + n + ' は？', a: String(v), c: X.near(v, [-1, 1, -2, 2].filter(function (d) { return v + d > 0; })), full: pre + ' − ' + n + ' ＝ ' + v, see: { t: 'sub', n: [v, n] }, pic: '<p>' + seq.concat('<b style="font-size:1.4em;color:#c33b00">' + v + '</b>').join('、') + '</p>' }; }
      if (lv === 'a') { var lg = v <= 10; return { step: lg ? 2 : null, mute: !lg, k: pre + '+' + n, lead: seq.join('、') + ' の次《つぎ》の太鼓《たいこ》は？', q: pre + ' ＋ ' + n + ' は？', a: String(v), c: X.near(v, [-1, 1, -2, 2]), full: pre + ' ＋ ' + n + ' ＝ ' + v, see: { t: 'add', n: [pre, n] }, pic: line(n, i) }; }
      return { step: ROW[n], k: n + 'x' + i, lead: ky.rev ? n + 'とびで ' + i + '回《かい》 すすむと、いくつ分《ぶん》？' : i + '個《こ》目《め》の太鼓《たいこ》の数《かず》は？', q: n + ' × ' + i + ' は？', a: String(v), c: X.near(v, [-n, n, -1, 1]), full: n + ' × ' + i + ' ＝ ' + v, see: { t: 'mul', n: [n, i] }, pic: line(n, i) };
    }
    function line(n, i) { return '<p>' + Array.from({ length: i }, function (_, j) { return j === i - 1 ? '<b style="font-size:1.4em;color:#c33b00">' + n * i + '</b>' : n * (j + 1); }).join('、') + '</p>'; }
    function pick(n, k, used, miss, lv) { var l = miss.filter(function (i) { return i > 1 && !used[i]; }), o = [2, 3, 4, 5, 6, 7, 8, 9].filter(function (i) { return i <= TIMES && !used[i] && l.indexOf(i) < 0; }).sort(function () { return Math.random() - 0.5; }); if (lv === 'a') o = o.filter(function (i) { return n * i <= 10; }).concat(o.filter(function (i) { return n * i > 10; })); l = l.concat(o).slice(0, k); l.forEach(function (i) { used[i] = 1; }); return l; }     // のがした太鼓を先に聞く

    // ---- 1ゲーム：3回 進む。間に3問ずつ ----
    var done = null;
    async function game() {
      var re = X.re, n = +S.k, np; X.re = null; team = X.begin(S, re && re.st); np = team.n; TIMES = TM[np]; star = re ? re.star : [0, 0, 0, 0]; var sum = re ? re.sum : { just: 0, ok: 0, miss: 0 }, log = X.log = re ? re.log : [], used = re ? re.used : {}; C.reset(); X.bgm(null);
      for (round = re ? re.round : 0; round < 3; round++) {
        X.mark({ round: round, st: team.st, sum: sum, used: used, star: star });         open = {}; G = C.make(n, round, TIMES, np, team.st, ky.sp); T = -0.5; a0 = null; next = 0; count = -9; mode = 'play'; px = -4 * W; cam.x0 = null; var old = X.$('.ry-top'); if (old) old.remove(); X.hud.querySelectorAll('.ry-side').forEach(function (x) { x.remove(); }); top();
        X.tip(np > 1 ? '自分《じぶん》の色《いろ》が 光《ひか》ったら、太鼓《たいこ》に合《あ》わせて タッチ' : round === 0 || X.small ? '' : round === 1 ? n + 'とびの数《かず》に乗《の》ったら タッチ' : n + 'とびの数《かず》を 声《こえ》に出《だ》しながら タッチ'); if (ky.rev && !round && np < 2 && !X.small) X.tip('ロケットの 秒読《びょうよ》み！ 数《かず》は 大《おお》きい ほうから へっていくよ');
        await new Promise(function (ok) { done = ok; }); var r = G.sum(), miss = G.hits.filter(function (h) { return h.got < 1 || h.got > 2; }).map(function (h) { return h.i; }); sum.just += r.just; sum.ok += r.ok; sum.miss += r.miss; X.tip(''); mode = 'rest'; joy = 1;
        X.msg((r.just + r.ok) + 'こ 当《あ》たり！<small>ぴったり ' + r.just + 'こ</small>', 'ok', 1.6); X.snd('get'); await X.wait(1700);
        if (round < 2) { mode = 'ask'; X.$('.ry-top').style.visibility = 'hidden'; X.hud.querySelectorAll('.ry-side').forEach(function (x) { x.remove(); }); for (var j = 0; j < (np > 1 ? np * (np === 2 ? 2 : 1) : 3); j++) { var w = (team.st + j) % np, lv = X.lv(S, w), i = pick(n, 1, used, miss, lv)[0]; if (!i) { used = {}; i = pick(n, 1, used, miss, lv)[0]; } if (np > 1) { heads(w); X.turn(w, 1); await X.wait(700); } var q = X.mine(ask(n, i, lv), w); q.mute = q.mute || w > 0; if (await X.ask(q, log) && np > 1) star[w] += 2; } heads(); }     // 答えの数が見える物は かくしてから聞く
      }
      var right = log.filter(function (x) { return x.ok; }).length, mine = log.filter(function (x) { return !x.q.two; }), got = sum.just + sum.ok; round = 0; var tp = X.$('.ry-top'); if (tp) tp.remove(); X.hud.querySelectorAll('.ry-side').forEach(function (x) { x.remove(); }); X.$('.mi-ps').style.display = 'none'; mode = 'fire'; shots = Math.min(9, 3 + right); X.hud.querySelectorAll('.pt-s').forEach(function (e) { e.style.display = 'none'; }); trail = 0; joy = 9; X.bgm('win'); X.msg(rocket ? '発射《はっしゃ》！' : '花火《はなび》 ' + hatsu(shots) + '！', 'big', 1.8); await X.wait(shots * 420 + 900); mode = 'rest'; joy = 0;
      var medal = got >= GOAL[0] ? '金《きん》メダル' : got >= GOAL[1] ? '銀《ぎん》メダル' : got >= GOAL[2] ? '銅《どう》メダル' : '当《あ》たり', bad = log.filter(function (x) { return !x.ok && !x.q.kami; });
      if (await X.done({ game: 'rhythm', n: n, lv: S.lv, t: n + 'とび おわり！', medal: medal, v: np > 1 ? star.slice(0, np) : [got], u: np > 1 ? '★' : '／' + TIMES * 3, sub: np > 1 ? null : ['ぴったり ' + sum.just], more: np > 1 ? '' : X.score(log, false) + (bad.length ? '<br>もう一度《いちど》見《み》よう：' + bad.map(function (x) { return '<span style="white-space:nowrap">' + x.q.full + '</span>'; }).join('　') : ''), just: sum.just, right: mine.filter(function (x) { return x.ok; }).length, total: mine.length, log: log })) start();
    }
    async function start() {
      mode = 'menu'; G = null; team = null; round = 0; open = {}; px = W; T = 0; cam.x0 = null; var n = function (x) { return [String(x), String(x)]; }; X.bgm('town');
      await X.menu('とびとび太鼓《だいこ》', 'リズムに あわせて たたこう。<br>太鼓《たいこ》は だんだん かくれるよ。', [['いくつとび', 'k', [2, 3, 4, 5, 6, 7, 8, 9].map(n)]].concat(X.rows()), S); game();
    }
    return { men: men, start: start, guide: function () { var g = mode === 'play' && G && !round ? G.at(T) : 0; return !(g > 0) || (G.n - g % G.n) % G.n > 1.1 ? null : { k: 'tap', at: [X.w * 0.5, X.h * 0.72], say: '太鼓《たいこ》に のったら タッチ！' }; }, tick: tick, S: S, hit: hit, mode: function () { return mode; }, get core() { return G; }, get T() { return T; }, free: true, btn: function (k, on, no) {
        if (!on || !team) return; var n = team.n; if (n < 2) { if (/^[ABd]$/.test(k)) hit(0); return; }                                                              // 人数分のコントローラーがあれば 1人1台。2人で1台なら 左と右。ほかは、次にたたく人が たたいたことにする
        if (X.pads && X.pads.length >= n && no != null) return no < n ? hit(no) : null; if (n === 2) return hit(/^[lud]$/.test(k) ? 0 : 1); if (/^[ABd]$/.test(k)) { var h = G && G.hits.filter(function (h) { return !h.got; })[0]; if (h) hit(h.who); } }, pause: function (on) { a0 = null; if (!on && G && mode === 'play') { T = Math.max(-0.5, T - 2 / G.rate); next = Math.max(0, Math.ceil(T * G.rate)); } }, end: function () { cv.removeEventListener('pointerdown', pd); sc.fog = null; X.hemi.color.set('#ffffff'); X.hemi.groundColor.set('#c9c0b0'); tex.dispose(); lm.dispose(); } };
  });
})(window);
