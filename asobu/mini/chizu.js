// 地図の島の共通部分（にっぽん アイランド・せかい アイランド）：地図の ますの上を歩き、名物と方角を手がかりに、県や国の台へ跳びのって答える。画面の奥（はじめの向き）が北
//  D＝島ごとの違い：core・map 中身と地形の名前、top 高い山 [x, z, 半径]・topSay、view 地図に出す広さ [x, z, はば, たて, 1ますの細かさ]・inset わく、bridge(p) 橋の上の札、land(k) 今いる所の札に足す言葉、床の案内の絵と言葉は bun.js の YUKA・deck 始まりの木の床 [x0, x1, z0, z1]・yukaAt 案内の [x, z, はば]
//    あれば使う：flags 国旗、fly 飛行機のボタン、km(C, a, b) きょり、flat 方角の前の言葉、wood(k) 木の床、ice(k, x, z) 氷、bare(k, x, z) 木を生やさない所、far2 地図で飛ぶのを すすめる遠さ、hito 村人の部品の名前（sekai_hito.js）
(function (root) {
  'use strict';
  var INK = { r: '#e0453c', R: '#96302c', p: '#ff9fbc', P: '#e2708f', o: '#f5822a', y: '#ffd34a', g: '#58ad4c', G: '#33793c', l: '#a9d86c', b: '#3f78d8', c: '#9ad8f6', v: '#7d4fc0', w: '#fcf9f0', k: '#2e2a38', s: '#aaa8b2', S: '#62626f', n: '#99623a', N: '#5c3b26', t: '#e6c490', e: '#7fa08c', E: '#4f6b5e' };
  // 色の表：県・国の色6つ × 平らな所2つ・山1つ（1〜18）、19 岩、20 雪、21 橋、22・23 横、24 高い山、25 すな、26・30 氷、27〜29 お題に出ない所
  root.ChizuPal = function () { var p = ['']; [['#f7a08f', '#f39482', '#c9705f'], ['#fbd873', '#f6ce60', '#cda23f'], ['#a5dc86', '#98d277', '#66a24e'], ['#93d0f2', '#84c5ea', '#5a98c4'], ['#ccaef0', '#c09fe8', '#967ac2'], ['#fbbcd3', '#f5adc8', '#cb7f9f']].forEach(function (c) { p.push(c[0], c[1], c[2]); }); return p.concat('#a39c96', '#ffffff', '#a9774a', '#b08a62', '#8d6b4c', '#6f86b8', '#f3e3b4', '#bccfde', '#c4b88d', '#bbaf83', '#938960', '#acc1d2'); };

  root.ChizuIsle = function (A, D) {
    var X = A.X, T3 = X.T3, C = root[D.core], M = root[D.map], NN = M.at.length, FL = null, GR = C.grid(M), S = A.S, W = null, p = null, geos = {}, ID = C.R.map(function (r) { return r.id; }), PUZ = {}; ID.forEach(function (k) { PUZ[k] = 1; }); A.seedPart = A.P[0].seed;
    // 始まる所：海の上に 木の床（deck）を足す。床の案内を ここに書く
    for (var dz = D.deck[2]; dz <= D.deck[3]; dz++) for (var dx = D.deck[0]; dx <= D.deck[1]; dx++) if (!GR.get(dx, dz)) { var di = (dz - M.z0) * M.w + dx - M.x0; GR.p[di] = C.BR; GR.e[di] = 2; } D.on = function (p) { return p.x > D.deck[0] && p.x < D.deck[1] + 1 && p.z > D.deck[2] && p.z < D.deck[3] + 1; };
    S.kana = function () { return S.lv === 'k' || S.lv === 'a'; };
    function nm(k) { return S.kana() ? C.kana(k) : C.kanji(k); }
    function at(k) { return M.at[k - 1]; } function hy(x, z) { return GR.high(x, z); }

    // ---------------- 地形 ----------------
    function tone(k) { return k > M.c.length ? 26 : M.c[k - 1] * 3; }   // 色の表の どこからか。26＝お題に出ない所の色（27〜29）
    function build(w) {
      A.ground(function () { return 0; });
      for (var z = M.z0; z < M.z0 + M.h; z++) for (var x = M.x0; x < M.x0 + M.w; x++) {
        var k = GR.get(x, z); if (!k) continue; var h = hy(x, z), fu = Math.hypot(x - D.top[0], z - D.top[1]) < D.top[2] && h > 4, br = k === C.BR || D.wood && D.wood(k), c = br ? 21 : fu ? (h > 7 ? 20 : 24) : h > 7 ? 20 : D.ice && D.ice(k, x, z) ? ((x + z) & 1 ? 30 : 26) : h > 6 ? 19 : (h > 4 ? 3 : (x + z) & 1 ? 1 : 2) + tone(k);
        for (var y = br ? 1 : 0; y < h; y++) A.set(x, y, z, y === h - 1 ? c : br ? 21 : fu ? (y > 6 ? 20 : 24) : y === 0 ? 25 : (x + y + z) % 3 ? 22 : 23);
      }
      wood(w); w.lm = {}; w.tg = {};
      for (k = 1; k <= NN; k++) { var q = at(k), y0 = hy(q[0], q[1]), m = new T3.Mesh(geo(k), X.mat), g = new T3.Group(); m.scale.setScalar(0.128); g.add(m); g.position.set(q[0] + 0.5, y0, q[1] - 1.05); w.g.add(g); w.lm[k] = { g: g, a: 0, y: y0 }; w.tr.push({ m: g, x: q[0] + 0.5, y: y0 + 1.2, z: q[1] - 1.05, r: 1.25 }); w.box.push({ x0: q[0] - 0.4, x1: q[0] + 1.4, z0: q[1] - 1.95, z1: q[1] - 0.25, y0: y0, y1: y0 + 1.7, dx: 0, dy: 0, dz: 0 }); }
    }
    // 名物：nihon_core.js の箱の並びを 1つの網目に
    function geo(k) { return geos[k] || (geos[k] = A.keep(mesh(typeof k === 'string' ? k.split(';').map(function (s) { var q = s.split(' '); return [q[0]].concat(q.slice(1).map(Number)); }) : C.boxes(k)))); }
    function mesh(l) {
      var P = [], N = [], K = [], I = [], c = new T3.Color(), F = [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]], U = [[[1, 0, 0], [0, 0, -1]], [[0, 0, -1], [0, 1, 0]], [[0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]]], V = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      l.forEach(function (b) { c.set(INK[b[0]] || b[0]); var o = [b[1], b[2] + b[5] / 2, b[3]], s = [b[4] / 2, b[5] / 2, b[6] / 2]; F.forEach(function (f, i) { var n = P.length / 3; V.forEach(function (v) { for (var a = 0; a < 3; a++) P.push(o[a] + (f[a] + U[i][0][a] * v[0] + U[i][1][a] * v[1]) * s[a]); N.push(f[0], f[1], f[2]); K.push(c.r, c.g, c.b); }); I.push(n, n + 1, n + 2, n, n + 2, n + 3); }); });
      var G = new T3.BufferGeometry(); G.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); G.setAttribute('color', new T3.Float32BufferAttribute(K, 3)); G.setIndex(I); G.computeBoundingSphere(); return G;
    }
    // 山の木（かざり。ぶつからない。重い時は消える）
    function wood(w) {
      var l = [], z, x; for (z = M.z0; z < M.z0 + M.h; z++) for (x = M.x0; x < M.x0 + M.w; x++) { var h = hy(x, z), r = ((x * 73856093) ^ (z * 19349663)) >>> 0; if (h < 4 || h > 6 || r % 5 > 1 || Math.hypot(x - D.top[0], z - D.top[1]) < D.top[2] + 0.4 || D.bare && D.bare(GR.get(x, z), x, z)) continue; l.push([x + 0.3 + r % 4 * 0.13, h, z + 0.3 + (r >> 3) % 4 * 0.13, 0, 0.055 + (r >> 5) % 3 * 0.01]); }
      l = l.filter(function (q) { return !M.at.some(function (a) { return Math.abs(a[0] + 0.5 - q[0]) < 2.2 && Math.abs(a[1] - 0.2 - q[2]) < 2.6; }); }); var m = X.many({ g: geo('N 0 0 0 2 4 2;G 0 3 0 8 5 8;g 0 8 0 5 4 5'), m: new T3.Matrix4() }, l); w.g.add(m); w.dim.push(m);
    }

    // ---------------- お題 ----------------
    function cur() { return W.q.l.filter(function (o) { return !W.found[o.r]; })[0] || null; }
    function first() { var o = {}; o[C.START] = 1; return o; }
    function from() { return W.q.at || C.START; }
    function setup(w, q) {
      W = w; p = q; w.pl = {}; if (!box.isConnected) { X.hud.appendChild(box); X.hud.appendChild(here); } if (!w.q.seen) w.q.seen = first();
      for (var k = 1; k <= NN; k++) (function (k) { var a = at(k), y = hy(a[0], a[1]), m = new T3.Mesh(geo('w 0 0 0 13.4 .8 13.4;' + PC[M.c[k - 1]] + ' 0 .8 0 11.6 .7 11.6'), X.mat), g = new T3.Group(); m.scale.setScalar(0.1); g.add(m); g.position.set(a[0] + 0.5, y, a[1] + 0.5); w.g.add(g); w.pl[k] = g; wa.on(A.plate(a[0] + 0.5, y, a[1] + 0.5, 1.34, 1.34, 0.15, function () { step(k); }, g)); if (D.flags) flag(k, a, y); if (w.q.seen[k]) label(k); })(k);
      w.beam = new T3.Mesh(BG, BM); w.beam.visible = false; wa.put(w); w.g.add(w.beam); w.g.add(bm2 = new T3.Mesh(BG2, BM2)); bm2.visible = false; w.tm = 0; w.on = null; w.wh = 0; w.fuji = false; w.q.l.forEach(function (o) { if (o.ok && !w.found[o.r]) pop(o); });
      A.stars(w, [], [[0, 0], [0, 2], [0, 3], [-2, 0], [2, 0]].map(function (q) { var x = D.top[0] + q[0], z = D.top[1] + q[1]; return [x + 0.5, hy(x, z) + 0.7, z + 0.5]; }).concat(bridge()));
      if (NR) NR.put(w);
      for (k = 1; k <= NN; k++) (function (k) { var a = at(k); A.hit(a[0] + 0.5, a[1] - 1.05, 1.1, function () { mei(k); }, { y: hy(a[0], a[1]), one: true }); })(k); yuka(w); if (HT) HT.put(w);
    }
    // 始まる所の床の案内：何をするかを 絵と短い言葉で（手前から読める向き。先へ 進む所に）。5・6さいも 絵だけで分かるように
    function yuka(w) { var q = D.yukaAt; w.yk = X.yuka(q[2], { deep: 1.45 }).put(q[0], hy(Math.floor(q[0]), Math.floor(q[1])) + 0.03, q[1]).step(); w.g.add(w.yk); }
    function star(g, x, y, r) { g.beginPath(); for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? r * 0.45 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); }
    var PC = ['#e8705c', '#eeb52f', '#63b04a', '#3f9fdb', '#9a6fd8', '#e87aa4'], BG = A.keep(new T3.CylinderGeometry(0.75, 0.75, 34, 10, 1, true)), BM = A.keep(new T3.MeshBasicMaterial({ color: '#fff06a', transparent: true, opacity: 0.42, depthWrite: false, side: T3.DoubleSide, fog: false })), BG2 = A.keep(new T3.ConeGeometry(0.62, 1.1, 4)), BM2 = A.keep(new T3.MeshBasicMaterial({ color: '#ff5f7f', fog: false })), bm2 = null; BG2.rotateX(Math.PI);
    function bridge() { var l = []; for (var z = M.z0; z < M.z0 + M.h; z++) for (var x = M.x0; x < M.x0 + M.w; x++) if (GR.get(x, z) === C.BR && !D.on({ x: x + 0.5, z: z + 0.5 })) l.push([x + 0.5, 2.6, z + 0.5]); return l; }
    function label(k) { if (W.tg[k]) return; var a = at(k), t = A.tag(nm(k), 0.72, '#2b2340', '#fffaf0', '#4a3a2a'); t.position.set(a[0] + 0.5, hy(a[0], a[1]) + 4.3, a[1] - 1.05); W.g.add(t); W.tg[k] = t; }
    function way(a, b) { var q = at(a), t = at(b); return C.D8[C.dir(q[0], q[1], t[0], t[1], S.lv !== 'c' && S.lv !== 'd')]; }

    // 台に跳びのった
    function step(k) {
      var o = cur(); if (!o || A.mode !== 'play') return; var first = !W.q.seen[k]; W.q.seen[k] = 1; label(k); W.lm[k].a = 1; W.idle = 0; if (o.ok) return;
      if (k !== o.k) { X.tone(330, 0.16, 0.1, 'triangle', 280); A.tip('ここは <b>' + C.name(k) + '</b>。' + C.name(o.k) + 'は、' + (D.flat || 'ここから ') + way(k, o.k) + 'の ほうだよ', 9, true); W.q.at = k; if (first) { o.n = (o.n || 0) + 1; if (o.n > 1) A.wrong(o.r); } W.on = null; read(); A.save(); return; }
      o.ok = 1; var a = at(k); X.msg(ruby(k) + '！', 'ok dg', 1.7); X.snd('get'); [523, 659, 784].forEach(function (f, i) { X.later(function () { X.tone(f, 0.3, 0.12, 'triangle'); }, i * 110); }); X.burst(a[0] + 0.5, W.lm[k].y + 2, a[1] - 0.9, 34, 6); A.tip(C.P[k - 1][2], 9, true); W.on = null; A.save(); read(); var w = W; X.later(function () { if (W === w && !W.found[o.r]) pop(o, true); }, 1900);
    }
    // 名物を たたくと はねて、そこの話が 読める（あそび。答えには しない。行ったことのある所だけ＝まだの所で 答えを 教えない）
    function mei(k) { var a = at(k); W.lm[k].a = 1; X.tone(520, 0.14, 0.1, 'triangle', 900); X.burst(a[0] + 0.5, W.lm[k].y + 1.6, a[1] - 0.9, 12, 4); var o = cur(); if (!(o && o.ok) && W.q.seen[k]) { A.tip(C.P[k - 1][2], 6, true); read(); } }
    function pop(o, y) { var a = at(o.k); A.seed(o.r, a[0] + 0.5, hy(a[0], a[1]) + 0.2, a[1] + 0.55, y); }
    function read() { if (X.small) { var w = W; X.later(function () { if (W === w && A.mode === 'play') { wa.read(); } }, 500); } }

    // 手がかり：だんだん増える（0 はじめ、1 方角、2 光の柱）。学年で始まりがちがう
    var LEV = { k: [2, 0, 0], a: [2, 0, 0], b: [1, 0, 35], c: [1, 0, 50], d: [0, 25, 70] }, wa = root.ShimaWa(A, free);
    function help(o) { if (o === W.q.l[0]) return 2; var l = LEV[S.lv], t = W.tm, n = o.n || 0; return Math.max(l[0], t > l[2] || n > 1 ? 2 : t > l[1] || n > 0 ? 1 : 0); }
    function lead(o) {
      var N = C.name(o.k), T = C.P[o.k - 1][1], f = from(), lv = S.lv, s = help(o); if (o.ok) return ['<b>' + N + '</b>', '光《ひか》る たねを とろう'];
      if (lv === 'k') return ['<b>' + T + '</b>の ところへ いこう', C.kana(o.k) + '。光《ひか》る はしらの 台《だい》で とまろう'];
      var one = '<b>' + N + '</b>へ 行《い》こう', two = T + 'が めじるし'; if (lv === 'a' || o === W.q.l[0]) return [one, '光《ひか》る 柱《はしら》の 台《だい》の 上《うえ》で 止《と》まろう'];   // さいしょの1問は 手本
      if (lv === 'd') return [one, s > 1 ? '光《ひか》る 柱《はしら》の ところ' : s ? (f === o.k ? 'すぐ ちかくだよ' : C.name(f) + 'から ' + way(f, o.k) + 'の ほう') : 'どこに あるかな？ 地図《ちず》も 見《み》られるよ'];
      return [one, two + '。' + (s > 1 ? '光《ひか》る 柱《はしら》の ところ' : f === o.k ? 'すぐ ちかくだよ' : C.name(f) + 'から ' + way(f, o.k) + 'へ' + (lv === 'c' ? ' およそ ' + dist(f, o.k) + 'km' : ''))];
    }
    function dist(a, b) { var p = at(a), q = at(b); return D.km ? D.km(C, a, b) : C.km(p[0], p[1], q[0], q[1]); }

    // ---------------- 画面の札：お題・方位じしゃく・いまいる県・地図のボタン ----------------
    var box = document.createElement('div'); box.className = 'nh'; box.innerHTML = '<div class="nh-c" aria-hidden="true"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="37" fill="#fffaf0" stroke="#4a3a2a" stroke-width="5"/><g class="nh-n"><path d="M40 12 49 42H31z" fill="#e0453c"/><path d="M40 68 49 38H31z" fill="#aaa8b2"/><circle cx="40" cy="40" r="4" fill="#2b2340"/><g class="nh-t"><text x="40" y="13">北</text></g></g><g class="nh-a"><path d="M40 -5 54 15H26z" fill="#ff5f7f" stroke="#fff" stroke-width="2"/></g></svg></div><div class="nh-q"><p></p><small></small></div>';
    var here = document.createElement('div'); here.className = 'nh-h'; var btn = document.createElement('button'); btn.className = 'nh-m'; btn.setAttribute('aria-label', D.mapName); btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M2 5.5 8.5 3l7 2.5L22 3v15.500L15.500 21l-7-2.500L2 21z" fill="#fff" stroke="#2b2340" stroke-width="1.800" stroke-linejoin="round"/><path d="M8.500 3v15.500M15.500 5.500V21" stroke="#2b2340" stroke-width="1.500"/><path d="M11 9l2 2M13 9l-2 2" stroke="#e0453c" stroke-width="1.800" stroke-linecap="round"/></svg>';
    if (D.fly) { var fb = document.createElement('button'); fb.className = 'nh-f'; fb.hidden = true; fb.innerHTML = X.F('<b>✈</b> ひこうきで とぶ'); ['pointerdown', 'touchstart', 'mousedown'].forEach(function (k) { fb.addEventListener(k, function (e) { e.stopPropagation(); }); }); fb.onclick = function (e) { e.stopPropagation(); fb.blur(); if (A.mode === 'play' && !A.busy) { fb.hidden = true; go(+fb.dataset.k); } }; X.el.appendChild(fb); box.nhF = fb; }
    X.el.appendChild(btn); X.el.classList.add('mi-nh'); var needle = box.querySelector('.nh-n'), arrow = box.querySelector('.nh-a'), north = box.querySelector('.nh-t'), P1 = box.querySelector('p'), P2 = box.querySelector('small'); ['pointerdown', 'touchstart', 'mousedown'].forEach(function (k) { btn.addEventListener(k, function (e) { e.stopPropagation(); }); }); btn.onclick = function (e) { e.stopPropagation(); btn.blur(); map(); };
    // 村人（D.hito の時だけ）：話している間は、下の「いま○○」の札を出さない
    var HT = D.hito ? root[D.hito](A, { at: at, hy: hy, get: function (x, z) { return GR.get(x, z); }, geo: geo, pic: pic, name: function (k) { return S.kana() ? C.kana(k) : C.name(k); }, C: C, hint: function () { var o = cur(); return o && !o.ok && o.k !== HT.on ? (S.kana() ? C.kana(o.k) : C.name(o.k)) + 'は、' + (D.flat || '') + way(HT.on, o.k) + 'の ほうだよ' : ''; } }) : null;
    // 乗り物ロボット（norimono.js）：にっぽんは 新幹線と飛行機、せかいは 飛行機
    function lab(h) { here.innerHTML = X.F(h); here.classList.remove('nw'); void here.offsetWidth; here.classList.add('nw'); W.wh = 0; }
    var NR = root.Norimono ? root.Norimono(A, { C: C, GR: GR, at: at, hy: hy, geo: geo, nm: function (k) { return S.kana() ? C.kana(k) : C.name(k); }, way: way, sen: D.sen ? root.NihonSen : null, part: (A.P || []).filter(function (o) { return o && o.sinkansen_head; })[0] || null, cur: cur, boxes: function (k) { return C.boxes(k); }, ink: function (c) { return INK[c] || c; }, kid: function () { return S.kana(); }, easy: function (o) { return S.kana() || o === W.q.l[0]; }, arrive: land, lab: lab, hop: function (k) { W.lm[k].a = 1; }, tr: function (k) { return C.P[k - 1][1]; }, under: function (k) { return k === C.BR || k < 0 ? '海《うみ》の 上《うえ》' : 'いま <b>' + (k > NN ? C.LAND[k] : S.kana() ? C.kana(k) : C.name(k)) + '</b>'; } }) : null;
    function eye(cm) { if (cm.nori) return; cm.nori = 1; var f = cm.tick; cm.tick = function (dt, x) { if (NR && NR.on && NR.cam(X.cam, dt)) return; f(dt, x); }; }
    function show() { var on = A.mode === 'play'; box.hidden = !on; btn.hidden = !on || !!(NR && NR.on); here.hidden = !on || !!(HT && HT.on) && !(NR && NR.on); if (box.nhF && (!on || !cur())) box.nhF.hidden = true; }
    function paint(o) { var l = lead(o), h = (D.flags && o.k <= C.FLAGS ? pic(o.k) : '') + X.F(l[0]), g = X.F(l[1]); if (P1.innerHTML !== h) P1.innerHTML = h; if (P2.innerHTML !== g) P2.innerHTML = g; }
    // 国旗：img/kokki.webp に 横6・縦6で ならべた絵。お題の札と、台の旗
    function pic(k) { var i = k - 1; return '<i class="nh-fl" style="background-position:' + i % 6 * 20 + '% ' + Math.floor(i / 6) * 20 + '%"></i>'; }
    function flag(k, a, y) {
      if (k > C.FLAGS) return; if (!FL) { var tx = new T3.TextureLoader().load(X.dir + 'img/kokki.webp' + X.ver); tx.colorSpace = T3.SRGBColorSpace; FL = A.keep(new T3.MeshBasicMaterial({ map: A.keep(tx), side: T3.FrontSide })); }
      var g = new T3.BufferGeometry(), i = k - 1, u = i % 6 / 6, v = 1 - Math.floor(i / 6) / 6, uv = [u + 0.002, v - 0.002, u + 0.165, v - 0.002, u + 0.002, v - 0.165, u + 0.165, v - 0.165], b = [-0.62, 0.465, 0, 0.62, 0.465, 0, -0.62, -0.465, 0, 0.62, -0.465, 0]; g.setAttribute('position', new T3.Float32BufferAttribute(b.concat(b.map(function (n, j) { return j % 3 ? n : -n; })), 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv.concat(uv), 2)); g.setIndex([0, 2, 1, 2, 3, 1, 4, 6, 5, 6, 7, 5]); A.keep(g);   // うらから見ても 文字や形が さかさに ならないように 2まい
      var m = new T3.Mesh(g, FL), q = new T3.Mesh(geo('w 0 0 0 1.2 33 1.2;y 0 33 0 2 2 2'), X.mat); q.scale.setScalar(0.075); q.position.set(a[0] - 1.8, y, a[1] - 0.05); m.position.set(a[0] - 1.16, y + 2.02, a[1] - 0.05); W.g.add(q, m); W.fg = W.fg || []; W.fg.push([a, m, q]);
    }
    var lastA = '', wt = 0, wk = 0;
    // 歩ける道：海や名物で まっすぐ行けない時も、方位じしゃくの矢印が 道なりに 進む向きを さす（お子さんの報告「進めない」2026-12-29）
    var NV = {}, nvT = 0, nvP = null, BL = {}; M.at.forEach(function (a) { for (var i = -1; i < 2; i++) for (var j = 1; j < 3; j++) BL[(a[0] + i) + ',' + (a[1] - j)] = 1; });
    function dist2(k) {   // k の台まで あと何ますか（1段まで のぼれる）。行けない ますは undefined
      if (NV[k]) return NV[k]; var a = at(k), d = NV[k] = {}, q = [[a[0], a[1]]], i = 0; d[a[0] + ',' + a[1]] = 0;
      while (i < q.length) { var c = q[i++], n = d[c[0] + ',' + c[1]], h = hy(c[0], c[1]); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (e) { var x = c[0] + e[0], z = c[1] + e[1], s = x + ',' + z; if (d[s] != null || BL[s] || !GR.get(x, z) || h - hy(x, z) > 1) return; d[s] = n + 1; q.push([x, z]); }); } return d;
    }
    function here2(d) { var x = Math.floor(p.x), z = Math.floor(p.z), b = null, m = 9; for (var i = -2; i < 3; i++) for (var j = -2; j < 3; j++) { var e = Math.hypot(i, j); if (d[(x + i) + ',' + (z + j)] != null && e < m) { m = e; b = [x + i, z + j]; } } return b; }
    function steps(k) { var d = dist2(k), c = here2(d); return c ? d[c[0] + ',' + c[1]] : null; }
    function next(k) {   // つぎに めざす所：道なりに 先を見て、まっすぐ歩ける いちばん遠い ます
      var a = at(k), g = [a[0] + 0.5, a[1] + 0.55], d = dist2(k), c = here2(d); if (!c) return g; var r = [c[0] + 0.5, c[1] + 0.5], h0 = p.y;
      for (var i = 0; i < 14; i++) { var n = d[c[0] + ',' + c[1]], b = null; if (!n) return !i || r[0] === a[0] + 0.5 && r[1] === a[1] + 0.5 ? g : r; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (e) { var x = c[0] + e[0], z = c[1] + e[1]; if (d[x + ',' + z] === n - 1 && hy(x, z) - hy(c[0], c[1]) <= 1 && (!b || Math.hypot(x + 0.5 - g[0], z + 0.5 - g[1]) < Math.hypot(b[0] + 0.5 - g[0], b[1] + 0.5 - g[1]))) b = [x, z]; }); if (!b) return r; c = b;
        var L = Math.hypot(c[0] + 0.5 - p.x, c[1] + 0.5 - p.z), ok = true, y = h0, ux = (c[0] + 0.5 - p.x) / L, uz = (c[1] + 0.5 - p.z) / L; for (var s = 0.4; s < L && ok; s += 0.3) for (var w = -1; w < 2 && ok; w++) { var x = Math.floor(p.x + ux * s - uz * w * 0.34), z = Math.floor(p.z + uz * s + ux * w * 0.34); if (d[x + ',' + z] == null || hy(x, z) - y > 1.1) ok = false; else if (!w) y = hy(x, z); } if (ok || !i) r = [c[0] + 0.5, c[1] + 0.5]; } return r;
    }
    // 進もうとしているのに 進めない時（海のふち・名物・高い所）：わけと、まわる向きを 声と札で知らせる
    var stT = 0, stW = 0, stX = 0, stZ = 0; function stuck(dt, pad, o) {
      var y = A.cm.yaw - (A.cm.off || 0), sn = Math.sin(y), cs = Math.cos(y), go = dt > 0 ? ((p.x - stX) * (cs * pad.x + sn * pad.y) + (p.z - stZ) * (cs * pad.y - sn * pad.x)) / (Math.hypot(pad.x, pad.y) || 1) / dt : 0; stX = p.x; stZ = p.z;   // go＝押している向きへ 進んだ速さ。海のふちで 横へすべるだけの時も「進めない」
      stW -= dt; if (o.ok || p.ride && p.ride.f && Math.hypot(p.x - at(o.k)[0] - 0.5, p.z - at(o.k)[1] - 0.5) < 1.6 || !p.on || Math.hypot(pad.x, pad.y) < 0.5 || go > 1) { stT = Math.max(0, stT - dt * 2); return; } stT += dt; if (stT < 1.1 || stW > 0) return; stT = 0; stW = 9; if (HT && HT.on) HT.sumu();
      A.tip('ここは とおれないよ。' + (help(o) > 1 ? '<b>じしゃくの やじるし</b>の ほうへ まわろう' : 'べつの 道《みち》へ まわろう'), 6, true); if (X.small && root.Yomi && root.Yomi.ok()) { X.quiet(); root.Yomi.say(help(o) > 1 ? 'ここは、とおれないよ。ひだり、うえの、じしゃくの、やじるしの、ほうへ、まわろう' : 'ここは、とおれないよ。べつの、みちへ、まわろう'); } box.classList.remove('mw'); void box.offsetWidth; box.classList.add('mw');
    }
    function look(dt, o) {
      var y = A.cm.yaw / Math.PI * 180, s = Math.round(y) + '|'; if (o && !o.ok && help(o) > 1) { nvT -= dt; if (!nvP || nvP.k !== o.k || nvT < 0) { nvP = next(o.k); nvP.k = o.k; nvT = 0.15; } var t = Math.atan2(nvP[0] - p.x, -(nvP[1] - p.z)) / Math.PI * 180 + y; s += Math.round(t); } if (s !== lastA) { lastA = s; needle.setAttribute('transform', 'rotate(' + Math.round(y) + ' 40 40)'); north.setAttribute('transform', 'rotate(' + -Math.round(y) + ' 40 9)'); var u = s.split('|')[1]; arrow.style.display = u ? '' : 'none'; if (u) arrow.setAttribute('transform', 'rotate(' + u + ' 40 40)'); }
      var k = p.on ? GR.get(Math.floor(p.x), Math.floor(p.z)) : 0; if (box.nhF && o) fly(o); if (!k || k === W.wh) { wt = 0; return; } if (k !== wk) { wk = k; wt = 0; } wt += dt; if (wt < 0.25) return; W.wh = k; here.innerHTML = X.F(D.on(p) && k === C.BR ? '' : k === C.BR ? D.bridge(p) : 'いま <b>' + (k > NN ? C.LAND[k] : S.kana() ? C.kana(k) : C.name(k)) + '</b>' + (D.land && !S.kana() ? D.land(k) : '')); here.classList.remove('nw'); void here.offsetWidth; here.classList.add('nw');
    }

    // ---- 地図：いまいる所と、行ったことのある県の名前。飛行機の印を押すと そこへ飛ぶ ----
    //  view＝地図に出す広さ。inset＝わくの中へ ずらす所（沖縄と奄美は、教科書の地図のように左上へ）
    var MX = D.view[0], MZ = D.view[1], MW = D.view[2], MH = D.view[3], IN = D.inset || null, base = null;
    function ins(x, z) { return IN && x < IN.x1 && z >= IN.z0 ? [x + IN.dx, z + IN.dz] : [x, z]; }
    function map() {
      if (A.mode !== 'play' || X.$('.mi-ov')) return; var Z = D.view[4], w = MW * Z, h = MH * Z, o = cur(); if (box.nhF) box.nhF.hidden = true;
      if (!base) {
        base = document.createElement('canvas'); base.width = w; base.height = h; var g = base.getContext('2d');
        for (var z = 0; z < M.h; z++) for (var x = 0; x < M.w; x++) { var k = GR.get(x + M.x0, z + M.z0); if (!k) continue; var q = ins(x + M.x0, z + M.z0), a = (q[0] - MX) * Z, b = (q[1] - MZ) * Z; g.fillStyle = k === C.BR || D.wood && D.wood(k) ? '#a9774a' : D.ice && D.ice(k, x + M.x0, z + M.z0) ? '#f4f8ff' : D.pal[1 + tone(k)]; g.fillRect(a, b, Z, Z); g.fillStyle = 'rgba(60,40,30,.6)'; [[1, 0, Z - 1, 0, 1.6, Z], [0, 1, 0, Z - 1, Z, 1.6], [-1, 0, 0, 0, 1, Z], [0, -1, 0, 0, Z, 1]].forEach(function (e) { if (GR.get(x + M.x0 + e[0], z + M.z0 + e[1]) !== k) g.fillRect(a + e[2], b + e[3], e[4], e[5]); }); }
        if (NR) NR.draw(g, function (x, z) { return [(x - MX) * Z, (z - MZ) * Z]; }, Z);
        if (IN) { g.strokeStyle = '#2b2340'; g.lineWidth = 3; } if (IN) g.strokeRect((IN.x0 + IN.dx - MX) * Z - 2, (IN.z0 + IN.dz - MZ) * Z, (IN.x1 - IN.x0) * Z + 4, (IN.z1 - IN.z0) * Z + 4);
      }
      var pc = function (x, z) { var q = ins(x, z); return 'left:' + ((q[0] - MX) / MW * 100).toFixed(1) + '%;top:' + ((q[1] - MZ) / MH * 100).toFixed(1) + '%'; }, now = GR.get(Math.floor(p.x), Math.floor(p.z)), pri = function (k) { return +k === now ? 3 : +k === W.q.at ? 2 : W.found[C.region(+k).id] && !W.q.l.some(function (o) { return o.k === +k; }) ? 0 : 1; };
      var ov = X.ov('<div class="mi-pn nh-map' + (MW / MH > 1.6 ? ' nh-w' : '') + '"><div class="nh-sc"><div class="nh-mp" style="--mr:' + (MW / MH).toFixed(3) + '"><canvas width="' + w + '" height="' + h + '"></canvas><span class="nh-k">北《きた》<i></i></span>' + Object.keys(W.q.seen).sort(function (a, b) { return pri(b) - pri(a); }).map(function (k) { var a = at(+k); return '<b style="' + pc(a[0], a[1]) + '">' + nm(+k) + '</b>'; }).join('') + C.AIR.map(function (k) { var a = at(k); return '<button class="nh-air" data-air="' + k + '" data-ic="" aria-label="飛行機で ' + C.kanji(k) + 'へ" style="' + pc(a[0], a[1]).replace(/top:([\d.]+%)/, 'top:min($1, calc(100% - 42px))') + '">✈</button>'; }).join('') + (o && help(o) > 1 && !o.ok ? '<em class="nh-g" style="' + pc(at(o.k)[0] + 0.5, at(o.k)[1]) + '"></em>' : '') + '<em class="nh-me" style="' + pc(p.x, p.z) + '"></em></div></div><div class="nh-r"><p><em class="nh-me"></em> いま いる ところ</p><p>✈ を おすと、飛行機《ひこうき》で とべるよ</p>' + (D.sen ? '<p><i class="no-l"></i>は 新幹線《しんかんせん》の 線路《せんろ》</p>' : '') + '<p class="nh-yo">◀ 地図《ちず》は よこに うごくよ ▶</p><div class="mi-c"><button data-bk>とじる</button><button class="go" data-back>とじる</button></div></div></div>');
      ov.querySelector('canvas').getContext('2d').drawImage(base, 0, 0); var sc = ov.querySelector('.nh-sc'), me = sc.querySelector('.nh-me'); sc.scrollLeft = me.offsetLeft - sc.clientWidth / 2; tidy(ov); ov.querySelector('.go').onclick = ov.querySelector('[data-bk]').onclick = function () { X.off(); };
      ov.querySelectorAll('[data-air]').forEach(function (b) { b.onclick = function () { X.off(); go(+b.dataset.air); }; });
    }

    // 飛行機：k の台へ。そこが つぎの お題の「○○から」になる
    function go(k) { if (NR) { if (NR.on) return; var f = function () { if (NR.jet) NR.fly(k, C.name(k)); else land(k); /* 飛行機型の形（hikouki）が来るまでは、仮の箱を見せずに すぐ着く */ }, q = at(k); if (S.kana() || Math.hypot(q[0] - p.x, q[1] - p.z) < 6) f(); else NR.ask(k, C.name(k), f); } else land(k); }
    function land(k, nori) { wa.still(); var a = at(k), y = hy(a[0], a[1]), o = cur(); var s = o && o.k === k && !o.ok ? [[0, 2], [-2, 0], [2, 0]].filter(function (d) { var h = hy(a[0] + d[0], a[1] + d[1]); return h && Math.abs(h - y) < 2; })[0] : null; if (s) p.put(a[0] + 0.5 + s[0], hy(a[0] + s[0], a[1] + s[1]) + 0.2, a[1] + 0.5 + s[1], 0); else p.put(a[0] + 0.5, y + 0.2, a[1] + 0.55, 0); A.cm.snap(0); W.q.at = k; W.q.seen[k] = 1; label(k); W.on = null; W.idle = 0; A.save(); X.snd('get'); X.burst(p.x, p.y + 1, p.z, 20, 5, ['#fff', '#bdf0ff']); if (!nori) X.msg('✈ ' + ruby(k), 'ok dg', 1.5); }
    function ruby(k) { return X.F(C.name(k)); }
    // はじめて・1年：遠い時は、ボタン1つで お題の近くの空港へ（D.fly の時だけ。上の学年は 地図で自分で選ぶ）
    function fly(o) {
      var a = at(o.k), d = Math.hypot(a[0] - p.x, a[1] - p.z), mi = steps(o.k), on = S.kana() && !o.ok && W.tm > (W.last ? 1.5 : 4), b = C.AIR.map(function (k) { return [Math.hypot(at(k)[0] - a[0], at(k)[1] - a[1]), k]; }).sort(function (x, y) { return x[0] - y[0]; })[0]; on = on && !(HT && HT.on) && !(NR && NR.on) && (d > 14 && b[0] < d - 8 || mi != null && mi > 34 && b[0] < mi - 20); if (box.nhF.hidden === on) { box.nhF.hidden = !on; } box.nhF.dataset.k = b[1];
    }

    // 県の名前が重ならないように、あいている所へ置いて、県の点と線でつなぐ。どこも だめなら出さない（大事な順に置く。せまい画面は7つまで）
    function tidy(ov) {
      var mp = ov.querySelector('.nh-mp'), m = mp.getBoundingClientRect(), ln = '', dt = '', n = 0, max = m.width < 500 ? 7 : 47, put = [].map.call(ov.querySelectorAll('.nh-air,.nh-k,.nh-me,.nh-g'), function (e) { return e.getBoundingClientRect(); });
      ov.querySelectorAll('.nh-mp b').forEach(function (b) {
        var w = b.offsetWidth, h = b.offsetHeight, x = b.offsetLeft, y = b.offsetTop, ok = n < max && [[0, -26], [0, 26], [w / 2 + 14, 0], [-w / 2 - 14, 0], [0, -46], [0, 46], [w / 2 + 28, -20], [-w / 2 - 28, -20], [w / 2 + 28, 20], [-w / 2 - 28, 20], [w / 2 + 46, 0], [-w / 2 - 46, 0], [w / 2 + 46, 34], [-w / 2 - 46, -40], [0, 70]].some(function (o) {
          var r = { left: m.left + x + o[0] - w / 2, top: m.top + y + o[1] - h / 2 }; r.right = r.left + w; r.bottom = r.top + h; if (r.left < m.left || r.right > m.right || r.top < m.top || r.bottom > m.bottom || put.some(function (q) { return r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom; })) return false;
          put.push(r); n++; ln += '<line x1="' + x + '" y1="' + y + '" x2="' + (x + o[0]) + '" y2="' + (y + o[1]) + '"/>'; dt += '<circle cx="' + x + '" cy="' + y + '" r="3.5"/>'; b.style.transform = 'translate(-50%,-50%) translate(' + o[0] + 'px,' + o[1] + 'px)'; return true;
        }); if (!ok) b.style.display = 'none';
      });
      mp.querySelector('canvas').insertAdjacentHTML('afterend', '<svg class="nh-ln">' + ln + dt + '</svg>');
    }

    // ---------------- 1コマ ----------------
    function tick(dt, d, pad) {
      W.idle = 0; var o = cur(); if (!o) { box.hidden = true; return false; } if (W.on !== o) { if (W.last && W.last !== o) { W.q.at = W.last.k; W.tm = 0; tell(o); } else if (!W.last) tell(o); W.last = W.on = o; } W.tm += dt; if (NR && NR.on) { NR.tick(dt); paint(o); look(dt, o); return true; } wa.tick(dt, p, pad, function () { return !o.ok && !(HT && HT.on); }); stuck(dt, pad, o); paint(o); look(dt, o);
      if (!W.fuji && p.on && p.y > hy(D.top[0], D.top[1]) - 0.2 && Math.hypot(p.x - D.top[0] - 0.5, p.z - D.top[1] - 0.5) < 1.5) { W.fuji = true; X.msg(D.topSay, 'ok dg', 3); X.burst(p.x, p.y + 1, p.z, 40, 6); X.snd('friend'); }
      return false;
    }
    function tell(o) { var w = W; X.later(function () { if (W === w && cur() === o && !o.ok && A.mode === 'play') { if (X.small) { wa.read(); } var f = at(from()), b = at(o.k); if ((!D.fly || !S.kana()) && !(HT && HT.on) && Math.hypot(f[0] - b[0], f[1] - b[1]) > (D.far2 || 60)) A.tip('とおいね。右《みぎ》の 地図《ちず》の ボタンから、飛行機《ひこうき》で とべるよ', 8, true); box.classList.remove('nw'); void box.offsetWidth; box.classList.add('nw'); } }, W.last ? 2400 : 3200); }
    function spin(dt, t) {
      if (HT) HT.tick(dt, t); if (NR) { if (A.cm) eye(A.cm); NR.spin(dt, t); } show(); var o = A.mode === 'play' ? cur() : null, on = o && !o.ok && help(o) > 1; W.beam.visible = bm2.visible = !!on; if (on) { var a = at(o.k), y = hy(a[0], a[1]); W.beam.position.set(a[0] + 0.5, y + 17, a[1] - 0.4); BM.opacity = 0.32 + (X.still ? 0 : Math.sin(t * 3) * 0.1); bm2.position.set(a[0] + 0.5, y + 4.9 + (X.still ? 0 : Math.sin(t * 4) * 0.3), a[1] - 1.05); bm2.rotation.y = t * 2; }
      Object.keys(W.lm).forEach(function (k) { var m = W.lm[k]; if (m.a > 0) { m.a = Math.max(0, m.a - dt * 0.8); m.g.position.y = m.y + (X.still ? 0 : Math.abs(Math.sin(m.a * 9)) * m.a * 1.3); m.g.rotation.y = X.still ? 0 : (1 - m.a) * Math.PI * 2; } });
      if (p) Object.keys(W.tg).forEach(function (k) { var a = at(+k); var d = Math.hypot(a[0] - p.x, a[1] - p.z); W.tg[k].visible = d > 8 && d < 22; });
      if (p && W.fg) W.fg.forEach(function (f) { f[1].visible = f[2].visible = Math.hypot(f[0][0] - p.x, f[0][1] - p.z) < 40; });
    }
    function free() { var o = cur(); return !!(W && o && !A.busy && !wa.yomu() && !(p.ride && p.ride.f) && !(o.ok && !W.seeds[o.r]) && !(NR && NR.on) && !(HT && HT.on)); }   // 「問題の間」（js/aida.js）が問題を出してよい時か。説明を読んでいる間・答えの台の上・たねが出る前は 出さない
    function hand() { return null; }   // 止まれば 決まるので、ジャンプの手本は いらない
    function say() { var o = cur(), nr = NR && NR.on ? NR.say() : ''; if (nr) return nr; if (!o) return 'ぜんぶ みつけた！'; var l = lead(o); return (l[0] + '。' + l[1] + '。').replace(/<[^>]*>/g, ''); }
    return { GR: GR, at: at, wide: M.w, off: function (x, z) { var d = D.deck; return x > d[0] - 2.5 && x < d[1] + 3.5 && z > d[2] - 2 && z < d[3] + 4 || (W.fg || []).some(function (f) { return Math.hypot(f[0][0] - x, f[0][1] - z) < 4; }); },   // off＝宝箱を置かない所（始まりの木の床・国旗）
      ids: ID, puz: PUZ, gen: function (lv) { return { l: C.make(lv), seen: first(), at: C.START }; }, build: build, setup: setup, zones: {}, guide: function () { return ''; }, go: {}, tick: tick, spin: spin, free: free, hand: hand, say: say, cur: cur, map: map, help: help, hito: HT, nori: NR, end: function () { wa.end(); if (NR) NR.stop(); if (HT) HT.end(); btn.remove(); if (box.nhF) box.nhF.remove(); X.el.classList.remove('mi-nh'); } };
  };
})(window);
