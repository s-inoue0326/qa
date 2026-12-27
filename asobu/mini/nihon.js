// にっぽん アイランド：本物の地図の形をした日本の上を歩いて、名物と方角を手がかりに 8つの都道府県をさがす。1ます＝およそ10km、画面の奥（はじめの向き）が北
//  中身は nihon_core.js、地形は nihon_map.js、島の共通の部分は shima_base.js。お題は8つの地方から1つずつ。県ごとの台に跳びのって答える
(function (root) {
  'use strict';
  var D = { id: 'nihon', name: 'にっぽん アイランド', go: 'にほんの たび！', good: 'にほんの たび 大《だい》せいこう！', lead: '日本《にほん》の 地図《ちず》の 上《うえ》を 歩《ある》いて、8つの 県《けん》を さがそう。<br>まちがえても だいじょうぶ。時間《じかん》も 気《き》にしなくて いいよ。', intro: '左《ひだり》で 歩《ある》く。右《みぎ》の オレンジで、県《けん》の 台《だい》に とびのろう',
    load: ['shima'], size: [-141, 97, 14, -113, 128], start: [11.5, 2.3, -0.45], far: 62, sky: ['#49aef2', '#d3f1ff'], sea: ['#46b4ea', '#2f97d8'], pal: null, isle: isle };
  // 県の色6つ × 平らな所2つ・山1つ（1〜18）、19 岩、20 雪、21 橋、22・23 横、24 富士山、25 すな
  D.pal = ['']; [['#f7a08f', '#f39482', '#c9705f'], ['#fbd873', '#f6ce60', '#cda23f'], ['#a5dc86', '#98d277', '#66a24e'], ['#93d0f2', '#84c5ea', '#5a98c4'], ['#ccaef0', '#c09fe8', '#967ac2'], ['#fbbcd3', '#f5adc8', '#cb7f9f']].forEach(function (c) { D.pal.push(c[0], c[1], c[2]); }); D.pal.push('#a39c96', '#ffffff', '#a9774a', '#b08a62', '#8d6b4c', '#6f86b8', '#f3e3b4');
  var INK = { r: '#e0453c', R: '#96302c', p: '#ff9fbc', P: '#e2708f', o: '#f5822a', y: '#ffd34a', g: '#58ad4c', G: '#33793c', l: '#a9d86c', b: '#3f78d8', c: '#9ad8f6', v: '#7d4fc0', w: '#fcf9f0', k: '#2e2a38', s: '#aaa8b2', S: '#62626f', n: '#99623a', N: '#5c3b26', t: '#e6c490', e: '#7fa08c', E: '#4f6b5e' };
  root.Mini.add('nihon', function (X) { return root.ShimaBase(X, D); });

  function isle(A) {
    var X = A.X, T3 = X.T3, C = root.NihonCore, M = root.NihonMap, GR = C.grid(M), S = A.S, W = null, p = null, geos = {}, ID = C.R.map(function (r) { return r.id; }), PUZ = {}; ID.forEach(function (k) { PUZ[k] = 1; }); A.seedPart = A.P[0].seed;
    function at(k) { return M.at[k - 1]; } function hy(x, z) { return GR.high(x, z); }

    // ---------------- 地形 ----------------
    function build(w) {
      A.ground(function () { return 0; });
      for (var z = M.z0; z < M.z0 + M.h; z++) for (var x = M.x0; x < M.x0 + M.w; x++) {
        var k = GR.get(x, z); if (!k) continue; var h = hy(x, z), fu = Math.hypot(x - 2, z - 2) < 5.2 && h > 4, c = k === C.BR ? 21 : fu ? (h > 7 ? 20 : 24) : h > 7 ? 20 : h > 6 ? 19 : (h > 4 ? 3 : (x + z) & 1 ? 1 : 2) + M.c[k - 1] * 3;
        for (var y = k === C.BR ? 1 : 0; y < h; y++) A.set(x, y, z, y === h - 1 ? c : k === C.BR ? 21 : fu ? (y > 6 ? 20 : 24) : y === 0 ? 25 : (x + y + z) % 3 ? 22 : 23);
      }
      wood(w); w.lm = {}; w.tg = {};
      for (k = 1; k < 48; k++) { var q = at(k), y0 = hy(q[0], q[1]), m = new T3.Mesh(geo(k), X.mat), g = new T3.Group(); m.scale.setScalar(0.128); g.add(m); g.position.set(q[0] + 0.5, y0, q[1] - 1.05); w.g.add(g); w.lm[k] = { g: g, a: 0, y: y0 }; w.tr.push({ m: g, x: q[0] + 0.5, y: y0 + 1.2, z: q[1] - 1.05, r: 1.25 }); w.box.push({ x0: q[0] - 0.4, x1: q[0] + 1.4, z0: q[1] - 1.95, z1: q[1] - 0.25, y0: y0, y1: y0 + 1.7, dx: 0, dy: 0, dz: 0 }); }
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
      var l = [], z, x; for (z = M.z0; z < M.z0 + M.h; z++) for (x = M.x0; x < M.x0 + M.w; x++) { var h = hy(x, z), r = ((x * 73856093) ^ (z * 19349663)) >>> 0; if (h < 4 || h > 6 || r % 5 > 1 || Math.hypot(x - 2, z - 2) < 5.6) continue; l.push([x + 0.3 + r % 4 * 0.13, h, z + 0.3 + (r >> 3) % 4 * 0.13, 0, 0.055 + (r >> 5) % 3 * 0.01]); }
      l = l.filter(function (q) { return !M.at.some(function (a) { return Math.abs(a[0] + 0.5 - q[0]) < 2.2 && Math.abs(a[1] - 0.2 - q[2]) < 2.6; }); }); var m = X.many({ g: geo('N 0 0 0 2 4 2;G 0 3 0 8 5 8;g 0 8 0 5 4 5'), m: new T3.Matrix4() }, l); w.g.add(m); w.dim.push(m);
    }

    // ---------------- お題 ----------------
    function cur() { return W.q.l.filter(function (o) { return !W.found[o.r]; })[0] || null; }
    function from() { return W.q.at || C.START; }
    function setup(w, q) {
      W = w; p = q; w.pl = {}; if (!box.isConnected) { X.hud.appendChild(box); X.hud.appendChild(here); } if (!w.q.seen) w.q.seen = { 13: 1 };
      for (var k = 1; k < 48; k++) (function (k) { var a = at(k), y = hy(a[0], a[1]), m = new T3.Mesh(geo('w 0 0 0 13.4 .8 13.4;' + PC[M.c[k - 1]] + ' 0 .8 0 11.6 .7 11.6'), X.mat), g = new T3.Group(); m.scale.setScalar(0.1); g.add(m); g.position.set(a[0] + 0.5, y, a[1] + 0.55); w.g.add(g); w.pl[k] = g; A.plate(a[0] + 0.5, y, a[1] + 0.55, 1.34, 1.34, 0.15, function () { step(k); }, g); if (w.q.seen[k]) label(k); })(k);
      w.beam = new T3.Mesh(BG, BM); w.beam.visible = false; w.g.add(w.beam); w.g.add(bm2 = new T3.Mesh(BG2, BM2)); bm2.visible = false; w.tm = 0; w.on = null; w.wh = 0; w.fuji = false; w.q.l.forEach(function (o) { if (o.ok && !w.found[o.r]) pop(o); });
      A.stars(w, [], [[2.5, hy(2, 2) + 0.7, 2.5], [2.5, hy(2, 4) + 0.7, 4.5], [2.5, hy(2, 5) + 0.7, 5.5], [0.5, hy(0, 2) + 0.7, 2.5], [4.5, hy(4, 2) + 0.7, 2.5]].concat(bridge()));
    }
    var PC = ['#e8705c', '#eeb52f', '#63b04a', '#3f9fdb', '#9a6fd8', '#e87aa4'], BG = A.keep(new T3.CylinderGeometry(0.75, 0.75, 34, 10, 1, true)), BM = A.keep(new T3.MeshBasicMaterial({ color: '#fff06a', transparent: true, opacity: 0.42, depthWrite: false, side: T3.DoubleSide, fog: false })), BG2 = A.keep(new T3.ConeGeometry(0.62, 1.1, 4)), BM2 = A.keep(new T3.MeshBasicMaterial({ color: '#ff5f7f', fog: false })), bm2 = null; BG2.rotateX(Math.PI);
    function bridge() { var l = []; for (var z = M.z0; z < M.z0 + M.h; z++) for (var x = M.x0; x < M.x0 + M.w; x++) if (GR.get(x, z) === C.BR) l.push([x + 0.5, 2.6, z + 0.5]); return l; }
    function label(k) { if (W.tg[k]) return; var a = at(k), t = A.tag(S.lv === 'k' || S.lv === 'a' ? C.kana(k) : C.kanji(k), 0.72, '#2b2340', '#fffaf0', '#4a3a2a'); t.position.set(a[0] + 0.5, hy(a[0], a[1]) + 4.3, a[1] - 1.05); W.g.add(t); W.tg[k] = t; }
    function way(a, b) { var q = at(a), t = at(b); return C.D8[C.dir(q[0], q[1], t[0], t[1], S.lv !== 'c' && S.lv !== 'd')]; }

    // 台に跳びのった
    function step(k) {
      var o = cur(); if (!o || A.mode !== 'play') return; var first = !W.q.seen[k]; W.q.seen[k] = 1; label(k); W.lm[k].a = 1; W.idle = 0; if (o.ok) return;
      if (k !== o.k) { X.tone(330, 0.16, 0.1, 'triangle', 280); A.tip('ここは <b>' + C.name(k) + '</b>。' + C.name(o.k) + 'は、ここから ' + way(k, o.k) + 'の ほうだよ', 9, true); W.q.at = k; if (first) { o.n = (o.n || 0) + 1; if (o.n > 1) A.wrong(o.r); } W.on = null; read(); A.save(); return; }
      o.ok = 1; var a = at(k); X.msg('<ruby>' + C.kanji(k) + '<rt>' + C.kana(k) + '</rt></ruby>！', 'ok dg', 1.7); X.snd('get'); [523, 659, 784].forEach(function (f, i) { X.later(function () { X.tone(f, 0.3, 0.12, 'triangle'); }, i * 110); }); X.burst(a[0] + 0.5, W.lm[k].y + 2, a[1] - 0.9, 34, 6); A.tip(C.P[k - 1][2], 9, true); W.on = null; A.save(); read(); var w = W; X.later(function () { if (W === w && !W.found[o.r]) pop(o, true); }, 1900);
    }
    function pop(o, y) { var a = at(o.k); A.seed(o.r, a[0] + 0.5, hy(a[0], a[1]) + 0.2, a[1] + 0.55, y); }
    function read() { if (X.small) { var w = W; X.later(function () { if (W === w && A.mode === 'play') { X.quiet(); X.read(); } }, 500); } }

    // 手がかり：だんだん増える（0 はじめ、1 方角、2 光の柱）。学年で始まりがちがう
    var LEV = { k: [2, 0, 0], a: [2, 0, 0], b: [1, 0, 45], c: [1, 0, 75], d: [0, 45, 110] };
    function help(o) { var l = LEV[S.lv], t = W.tm, n = o.n || 0; return Math.max(l[0], t > l[2] || n > 1 ? 2 : t > l[1] || n > 0 ? 1 : 0); }
    function lead(o) {
      var N = C.name(o.k), T = C.P[o.k - 1][1], f = from(), a = at(f), b = at(o.k), lv = S.lv, s = help(o); if (o.ok) return ['<b>' + N + '</b>', '光《ひか》る たねを とろう'];
      if (lv === 'k') return ['<b>' + T + '</b>の ところへ いこう', C.kana(o.k) + '。光《ひか》る はしらが めじるし'];
      var one = '<b>' + N + '</b>へ 行《い》こう', two = T + 'が めじるし'; if (lv === 'a') return [one, two + '。光《ひか》る 柱《はしら》の ところ'];
      if (lv === 'd') return [one, s > 1 ? '光《ひか》る 柱《はしら》の ところ' : s ? (f === o.k ? 'すぐ ちかくだよ' : C.name(f) + 'から ' + way(f, o.k) + 'の ほう') : 'どこに あるかな？ 地図《ちず》も 見《み》られるよ'];
      return [one, two + '。' + (s > 1 ? '光《ひか》る 柱《はしら》の ところ' : f === o.k ? 'すぐ ちかくだよ' : C.name(f) + 'から ' + way(f, o.k) + 'へ' + (lv === 'c' ? ' およそ ' + C.km(a[0], a[1], b[0], b[1]) + 'km' : ''))];
    }

    // ---------------- 画面の札：お題・方位じしゃく・いまいる県・地図のボタン ----------------
    var box = document.createElement('div'); box.className = 'nh'; box.innerHTML = '<div class="nh-c" aria-hidden="true"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="37" fill="#fffaf0" stroke="#4a3a2a" stroke-width="5"/><g class="nh-n"><path d="M40 12 49 42H31z" fill="#e0453c"/><path d="M40 68 49 38H31z" fill="#aaa8b2"/><circle cx="40" cy="40" r="4" fill="#2b2340"/><g class="nh-t"><text x="40" y="13">北</text></g></g><g class="nh-a"><path d="M40 -5 54 15H26z" fill="#ff5f7f" stroke="#fff" stroke-width="2"/></g></svg></div><div class="nh-q"><p></p><small></small></div>';
    var here = document.createElement('div'); here.className = 'nh-h'; var btn = document.createElement('button'); btn.className = 'nh-m'; btn.setAttribute('aria-label', '日本の地図'); btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M2 5.5 8.5 3l7 2.5L22 3v15.500L15.500 21l-7-2.500L2 21z" fill="#fff" stroke="#2b2340" stroke-width="1.800" stroke-linejoin="round"/><path d="M8.500 3v15.500M15.500 5.500V21" stroke="#2b2340" stroke-width="1.500"/><path d="M11 9l2 2M13 9l-2 2" stroke="#e0453c" stroke-width="1.800" stroke-linecap="round"/></svg>';
    X.el.appendChild(btn); X.el.classList.add('mi-nh'); var needle = box.querySelector('.nh-n'), arrow = box.querySelector('.nh-a'), north = box.querySelector('.nh-t'), P1 = box.querySelector('p'), P2 = box.querySelector('small'); ['pointerdown', 'touchstart', 'mousedown'].forEach(function (k) { btn.addEventListener(k, function (e) { e.stopPropagation(); }); }); btn.onclick = function (e) { e.stopPropagation(); btn.blur(); map(); };
    function show() { var on = A.mode === 'play'; box.hidden = here.hidden = btn.hidden = !on; }
    function paint(o) { var l = lead(o), h = X.F(l[0]), g = X.F(l[1]); if (P1.innerHTML !== h) P1.innerHTML = h; if (P2.innerHTML !== g) P2.innerHTML = g; }
    var lastA = '', wt = 0, wk = 0;
    function look(dt, o) {
      var y = A.cm.yaw / Math.PI * 180, s = Math.round(y) + '|'; if (o && !o.ok && help(o) > 1) { var a = at(o.k), t = Math.atan2(a[0] + 0.5 - p.x, -(a[1] + 0.55 - p.z)) / Math.PI * 180 + y; s += Math.round(t); } if (s !== lastA) { lastA = s; needle.setAttribute('transform', 'rotate(' + Math.round(y) + ' 40 40)'); north.setAttribute('transform', 'rotate(' + -Math.round(y) + ' 40 9)'); var u = s.split('|')[1]; arrow.style.display = u ? '' : 'none'; if (u) arrow.setAttribute('transform', 'rotate(' + u + ' 40 40)'); }
      var k = p.on ? GR.get(Math.floor(p.x), Math.floor(p.z)) : 0; if (!k || k === W.wh) { wt = 0; return; } if (k !== wk) { wk = k; wt = 0; } wt += dt; if (wt < 0.25) return; W.wh = k; here.innerHTML = X.F(k === C.BR ? (p.z < -40 ? '下《した》は 海《うみ》。本物《ほんもの》は 青函《せいかん》トンネル' : '海《うみ》の 上《うえ》の 橋《はし》') : 'いま <b>' + (S.lv === 'k' || S.lv === 'a' ? C.kana(k) : C.name(k)) + '</b>'); here.classList.remove('nw'); void here.offsetWidth; here.classList.add('nw');
    }

    // ---- 地図：いまいる所と、行ったことのある県の名前。飛行機の印を押すと そこへ飛ぶ ----
    //  沖縄と奄美は、教科書の地図のように 左上の わくの中へ（MX〜 は出す広さ、ins＝わくの分だけ ずらす）
    var MX = -86, MZ = -113, MW = 183, MH = 176, IN = { x0: -141, x1: -72, z0: 63, z1: 128, dx: 57, dz: -174 }, base = null;
    function ins(x, z) { return x < IN.x1 && z >= IN.z0 ? [x + IN.dx, z + IN.dz] : [x, z]; }
    function map() {
      if (A.mode !== 'play' || X.$('.mi-ov')) return; var Z = 5, w = MW * Z, h = MH * Z, o = cur();
      if (!base) {
        base = document.createElement('canvas'); base.width = w; base.height = h; var g = base.getContext('2d');
        for (var z = 0; z < M.h; z++) for (var x = 0; x < M.w; x++) { var k = GR.get(x + M.x0, z + M.z0); if (!k) continue; var q = ins(x + M.x0, z + M.z0), a = (q[0] - MX) * Z, b = (q[1] - MZ) * Z; g.fillStyle = k === C.BR ? '#a9774a' : D.pal[1 + M.c[k - 1] * 3]; g.fillRect(a, b, Z, Z); g.fillStyle = 'rgba(60,40,30,.6)'; [[1, 0, Z - 1, 0, 1.6, Z], [0, 1, 0, Z - 1, Z, 1.6], [-1, 0, 0, 0, 1, Z], [0, -1, 0, 0, Z, 1]].forEach(function (e) { if (GR.get(x + M.x0 + e[0], z + M.z0 + e[1]) !== k) g.fillRect(a + e[2], b + e[3], e[4], e[5]); }); }
        g.strokeStyle = '#2b2340'; g.lineWidth = 3; g.strokeRect((IN.x0 + IN.dx - MX) * Z - 2, (IN.z0 + IN.dz - MZ) * Z, (IN.x1 - IN.x0) * Z + 4, (IN.z1 - IN.z0) * Z + 4);
      }
      var pc = function (x, z) { var q = ins(x, z); return 'left:' + ((q[0] - MX) / MW * 100).toFixed(1) + '%;top:' + ((q[1] - MZ) / MH * 100).toFixed(1) + '%'; }, big = S.lv === 'k' || S.lv === 'a', now = GR.get(Math.floor(p.x), Math.floor(p.z)), pri = function (k) { return +k === now ? 3 : +k === W.q.at ? 2 : W.found[C.region(+k).id] && !W.q.l.some(function (o) { return o.k === +k; }) ? 0 : 1; };
      var ov = X.ov('<div class="mi-pn nh-map"><div class="nh-mp"><canvas width="' + w + '" height="' + h + '"></canvas><span class="nh-k">北《きた》<i></i></span>' + Object.keys(W.q.seen).sort(function (a, b) { return pri(b) - pri(a); }).map(function (k) { var a = at(+k); return '<b style="' + pc(a[0], a[1]) + '">' + (big ? C.kana(+k) : C.kanji(+k)) + '</b>'; }).join('') + C.AIR.map(function (k) { var a = at(k); return '<button class="nh-air" data-air="' + k + '" data-ic="" aria-label="飛行機で ' + C.kanji(k) + 'へ" style="' + pc(a[0], a[1]) + '">✈</button>'; }).join('') + (o && help(o) > 1 && !o.ok ? '<em class="nh-g" style="' + pc(at(o.k)[0] + 0.5, at(o.k)[1]) + '"></em>' : '') + '<em class="nh-me" style="' + pc(p.x, p.z) + '"></em></div><div class="nh-r"><p><em class="nh-me"></em> いま いる ところ</p><p>✈ を おすと、飛行機《ひこうき》で とべるよ</p><div class="mi-c"><button class="go" data-back>とじる</button></div></div></div>');
      ov.querySelector('canvas').getContext('2d').drawImage(base, 0, 0); tidy(ov); ov.querySelector('.go').onclick = function () { X.off(); };
      ov.querySelectorAll('[data-air]').forEach(function (b) { b.onclick = function () { var k = +b.dataset.air, a = at(k); X.off(); p.put(a[0] + 0.5, hy(a[0], a[1]) + 0.2, a[1] + 0.55, 0); A.cm.snap(0); W.q.at = k; W.q.seen[k] = 1; label(k); W.on = null; W.idle = 0; A.save(); X.snd('get'); X.burst(p.x, p.y + 1, p.z, 20, 5, ['#fff', '#bdf0ff']); X.msg('✈ <ruby>' + C.kanji(k) + '<rt>' + C.kana(k) + '</rt></ruby>', 'ok dg', 1.5); }; });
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
    function tick(dt) {
      W.idle = 0; var o = cur(); if (!o) { box.hidden = true; return false; } if (W.on !== o) { if (W.last && W.last !== o) { W.q.at = W.last.k; W.tm = 0; tell(o); } else if (!W.last) tell(o); W.last = W.on = o; } W.tm += dt; paint(o); look(dt, o);
      if (!W.fuji && p.on && p.y > hy(2, 2) - 0.2 && Math.hypot(p.x - 2.5, p.z - 2.5) < 1.5) { W.fuji = true; X.msg('富士山《ふじさん》の てっぺん！<small>3776m 日本《にほん》で いちばん 高《たか》い 山《やま》</small>', 'ok dg', 3); X.burst(p.x, p.y + 1, p.z, 40, 6); X.snd('friend'); }
      return false;
    }
    function tell(o) { var w = W; X.later(function () { if (W === w && cur() === o && !o.ok && A.mode === 'play') { if (X.small) { X.quiet(); X.read(); } var f = at(from()), b = at(o.k); if (C.km(f[0], f[1], b[0], b[1]) > 600) A.tip('とおいね。右《みぎ》の 地図《ちず》の ボタンから、飛行機《ひこうき》で とべるよ', 8, true); box.classList.remove('nw'); void box.offsetWidth; box.classList.add('nw'); } }, W.last ? 2400 : 3200); }
    function spin(dt, t) {
      show(); var o = A.mode === 'play' ? cur() : null, on = o && !o.ok && help(o) > 1; W.beam.visible = bm2.visible = !!on; if (on) { var a = at(o.k), y = hy(a[0], a[1]); W.beam.position.set(a[0] + 0.5, y + 17, a[1] - 0.4); BM.opacity = 0.32 + (X.still ? 0 : Math.sin(t * 3) * 0.1); bm2.position.set(a[0] + 0.5, y + 4.9 + (X.still ? 0 : Math.sin(t * 4) * 0.3), a[1] - 1.05); bm2.rotation.y = t * 2; }
      Object.keys(W.lm).forEach(function (k) { var m = W.lm[k]; if (m.a > 0) { m.a = Math.max(0, m.a - dt * 0.8); m.g.position.y = m.y + (X.still ? 0 : Math.abs(Math.sin(m.a * 9)) * m.a * 1.3); m.g.rotation.y = X.still ? 0 : (1 - m.a) * Math.PI * 2; } });
      if (p) Object.keys(W.tg).forEach(function (k) { var a = at(+k); var d = Math.hypot(a[0] - p.x, a[1] - p.z); W.tg[k].visible = d > 5 && d < 22; });
    }
    // 5・6さい：台の前で止まったら、跳ぶ手本
    function hand() { var o = cur(); if (!o || o.ok) return null; var a = at(o.k); return Math.hypot(a[0] + 0.5 - p.x, a[1] + 0.55 - p.z) < 2.6 && p.speed < 0.5 ? { k: 'jump', el: X.el.querySelector('.ar-j'), say: 'オレンジを おして、台《だい》に とびのろう' } : null; }
    function say() { var o = cur(); if (!o) return 'ぜんぶ みつけた！'; var l = lead(o); return (l[0] + '。' + l[1] + '。').replace(/<[^>]*>/g, ''); }
    return { ids: ID, puz: PUZ, gen: function (lv) { return { l: C.make(lv), seen: { 13: 1 }, at: C.START }; }, build: build, setup: setup, zones: {}, guide: function () { return ''; }, go: {}, tick: tick, spin: spin, hand: hand, say: say, cur: cur, map: map, help: help, end: function () { btn.remove(); X.el.classList.remove('mi-nh'); } };
  }
})(window);
