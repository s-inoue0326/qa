// 3Dの島の 家と洞窟（中に入れる）・宝箱・宝石の図鑑・かじ屋の店・ボタンの攻撃が効く物。表は heya_core.js、立体は m/shima_he.glb。島の土台 shima_base.js から呼ばれる
//  へやは 入る時に作り、出る時に消す（古い iPad でも 重くならないように）。中にいる間、島は かくして止める
//  島の側は I.town＝{ ie:[x,z], ana:[x,z], mise:[x,z] }（まん中の場所。平らで 広さ 4×5 ほど）。持ち物は X.opt.kura＝{ d:記録, save() }。無ければ この端末に残す（ためす時）
(function (root) {
  'use strict';
  var HI = 12, C = null, ICON = null, COL = ['#ff5a5f', '#3f8cff', '#ffc93c', '#3cc46a'];
  var PAL = {   // 0 と、1 低いかべ、2・3 ゆか、4 ゆかの横、5・6 かべ、7・8 かべの上
    ie: ['', '#c58a55', '#e9c08a', '#dfb179', '#a9703e', '#fff0cf', '#f7e3b8', '#c58a55', '#b87b47'], iwa: ['', '#8f86a3', '#b9b0c6', '#aca2bb', '#7d7492', '#8a80a0', '#7f7596', '#a59bb8', '#988eac'], koori: ['', '#8fb4e0', '#d3e8fb', '#c3def6', '#7fa6d6', '#86abda', '#7a9fd0', '#b8d6f2', '#a9caec'],
    yami: ['', '#5e5472', '#8d7f9c', '#81738f', '#4d4460', '#5a5070', '#524866', '#6e6385', '#645a7a'], umi: ['', '#4f9fb0', '#cfe9d8', '#bfdfce', '#3f8798', '#4a96a8', '#43899b', '#6fb6c4', '#62aab9']
  };
  function make(A, I, G, H, B) {   // G＝shima_he.glb の部品、H＝主人公、B＝土台の道具 { into, outof, foes, light }
    C = root.HeyaCore; ICON = Object.keys(C.GEM).map(function (g) { return 'g_' + g; }).concat(['w_hammer', 'w_lamp', 'w_ken', 'w_bou', 'hako', 'w_hire', 'w_daiya']);   // 表は 読みこみの順が決まらないので、ここで受けとる
    var X = A.X, T3 = X.T3, ISL = B.id, d, KU = X.opt.kura, R = null, doors = [], busy = false, veil = null, tips = {};
    if (KU) { d = KU.d; if (!d) try { d = JSON.parse(localStorage.getItem('shima-kura') || 'null'); } catch (e) {} d = C.fix(d); } else { try { d = C.fix(JSON.parse(localStorage.getItem('shima-kura') || 'null')); } catch (e) { d = C.fix(); } } C.roll(d, C.today());
    function keep() { if (KU) { KU.d = d; if (KU.save) KU.save(d); } else try { localStorage.setItem('shima-kura', JSON.stringify(d)); } catch (e) {} }
    var IMG = X.dir + 'm/ishi.webp' + X.ver; function pic(k, s) { var i = ICON.indexOf(k); return '<i class="he-i" style="' + (s ? '--s:' + s + 'px;' : '') + 'background-image:url(' + IMG + ');background-position:' + (i % 5) * 25 + '% ' + Math.floor(i / 5) * 25 + '%"></i>'; }
    function tip(k, s, sec) { if (tips[k]) return; tips[k] = 1; A.tip(s, sec || 7); }

    // ---- 島の上：家・洞窟の入口・店 ----
    var SP = { ie: { g: 'koya', w: 2, z0: -2, z1: 1.75, r: 2.6, y: 1.8 }, ana: { g: 'ana', w: 2, z0: -1.4, z1: 1.2, r: 2.1, y: 1.3 }, mise: { g: 'mise', w: 1.55, z0: -0.9, z1: 0.75, r: 1.9, y: 1.6 } };
    function flat() { Object.keys(I.town || {}).forEach(function (k) { var c = I.town[k], s = SP[k], x0 = Math.floor(c[0] - s.w), x1 = Math.ceil(c[0] + s.w) - 1, z0 = Math.floor(c[1] + s.z0), z1 = Math.ceil(c[1] + s.z1) + 1; for (var x = x0; x <= x1; x++) for (var z = z0; z <= z1; z++) { for (var y = 2; y < 12; y++) { var v = A.get(x, y, z); if (v && v !== A.GHOST) A.set(x, y, z, 0); } A.set(x, 1, z, (x + z) & 1 ? 2 : 3); A.set(x, 0, z, 4); } }); }
    function town(w) {
      doors = []; Object.keys(I.town || {}).forEach(function (k) { var c = I.town[k], s = SP[k], m = A.at(X.mesh(G[s.g]), c[0], 2, c[1]); w.g.add(m); w.tr.push({ m: m, x: c[0], y: 2 + s.y, z: c[1], r: s.r }); w.box.push({ x0: c[0] - s.w, x1: c[0] + s.w, z0: c[1] + s.z0, z1: c[1] + s.z1, y0: 2, y1: 2 + (k === 'ie' ? 4 : 2.9), dx: 0, dy: 0, dz: 0, still: false }); doors.push({ k: k, id: ISL + '_' + k, x: c[0], z: c[1] + s.z1, was: true }); });
      if (I.town && I.town.mise) { var c = I.town.mise, mt = A.at(new T3.Mesh(matG, matM), c[0], 2.03, c[1] + 1.55); w.g.add(mt); }
    }
    var exitM = A.keep(new T3.MeshBasicMaterial({ color: '#ffe27a' })), matM = A.keep(new T3.MeshLambertMaterial({ color: '#2f86e8' })), matG = A.keep(new T3.BoxGeometry(1.7, 0.06, 1));
    function fade(f) { busy = true; if (!veil) { veil = document.createElement('div'); veil.className = 'he-v'; X.el.appendChild(veil); } void veil.offsetWidth; veil.classList.add('on'); X.later(function () { f(); X.later(function () { veil.classList.remove('on'); busy = false; }, 120); }, X.still ? 60 : 260); }

    // ---- へや ----
    // はじめて入る家・どうくつは、とびらの前で1問（A.toi）
    function enter(id, door) { var q = A.W.q, go = function () { (q.hi = q.hi || {})[id] = 1; enter_(id, door); }; if (q.hi && q.hi[id]) go(); else A.toi(go, function () { A.tip('はなれて、もういちど 来《く》ると とけるよ', 5); }); }
    function enter_(id, door) { X.snd('go'); X.tone(330, 0.2, 0.12, 'triangle', 520); fade(function () { build(id, door); }); }
    function build(id, door) { if (A.mode !== 'play') return; C.roll(d, C.today());
      var r = C.ROOM[id], M = r.map, nx = M[0].length, nz = M.length, p = A.p, i; function ch(x, z) { return M[z] && M[z][x] || ' '; } function fl(x, z) { var h = C.floor(ch(x, z)); return h == null ? -1 : h; }
      var w = B.into({ size: [0, nx, HI, 0, nz], pal: PAL[r.k === 'ie' ? 'ie' : r.pal], door: [door.x, 2.05, door.z + 1.1, Math.PI], id: id }), q = w.q; q.hy = q.hy || {}; q.hg = q.hg || {}; q.hb = q.hb || {}; if (q.hg[id] == null) q.hg[id] = C.gen(id, A.S.lv); R = { id: id, r: r, w: w, hit: [], sp: [], q: q.hg[id], out: false, warm: 0 };
      for (var z = 0; z < nz; z++) for (var x = 0; x < nx; x++) {
        var h = fl(x, z), c = ch(x, z); if (c === ' ') continue; if (h < 0) { var low = fl(x, z - 1) >= 0 || z > 1 && fl(x, z - 2) >= 0, t = low ? 3 : 5; for (i = 0; i < t; i++) A.set(x, i, z, i === t - 1 ? low ? 1 : ((x + z) & 1 ? 7 : 8) : (x + i) & 1 ? 5 : 6); for (; i < HI; i++) A.set(x, i, z, A.GHOST); continue; }
        for (i = 0; i < h; i++) A.set(x, i, z, i === h - 1 ? ((x + z) & 1 ? 2 : 3) : 4);
      }
      // 出口：下のかべの すきま。向こうは 見えない柱で ふさぐ
      var E = C.find(id, 'E')[0]; A.land(w); for (i = 2; i < HI; i++) A.set(E[0], i, E[1], 0); R.ex = [E[0] + 0.5, E[1] + 0.5]; w.g.add(A.at(new T3.Mesh(matG, exitM), R.ex[0], 2.03, R.ex[1])); w.g.children[w.g.children.length - 1].scale.x = 0.58; var et = A.tag('▼ そと', 0.62, '#2b2340', '#ffe27a'); et.position.set(R.ex[0], 2.9, R.ex[1] + 0.3); et.material.depthTest = false; et.renderOrder = 3; w.g.add(et);
      function put(g, x, z, y, s, ry, m) { return w.g.add(A.at(X.mesh(G[g], m), x + 0.5, y == null ? 2 : y, z + 0.5, ry, s)) && w.g.children[w.g.children.length - 1]; }
      function box(x, z, hw, h, o) { var b = Object.assign({ x0: x + 0.5 - hw, x1: x + 0.5 + hw, z0: z + 0.5 - hw, z1: z + 0.5 + hw, y0: 2, y1: 2 + h, dx: 0, dy: 0, dz: 0, still: false }, o); w.box.push(b); return b; }
      C.find(id, 'b').forEach(function (a) { put('bed', a[0], a[1] + 0.4, null, 0.8); box(a[0], a[1] + 0.4, 0.7, 0.6, { z0: a[1] - 0.2, z1: a[1] + 2 }); }); C.find(id, 't').forEach(function (a) { put('tukue', a[0], a[1], null, 0.8); box(a[0], a[1], 0.6, 0.7); }); C.find(id, 's').forEach(function (a) { put('tana', a[0], a[1], null, 0.95); box(a[0], a[1], 0.75, 2.2, { z0: a[1] + 0.2, z1: a[1] + 0.8 }); }); C.find(id, 'k').forEach(function (a, i) { put('kira', a[0], a[1], null, 1, i * 1.9); box(a[0], a[1], 0.4, 1.4); });
      // 石：今日まだの物だけ
      C.find(id, '*').forEach(function (a, i) { var g = r.gems[i], k = id + i, y = C.floor(a[2]); if (d.day.t[k]) return; var gy = 2; if (y !== 2) gy = y; var m = put('g_' + g, a[0], a[1], gy, 0.95), s = X.shadow(1.1, 1.1); s.userData.g = 1; s.position.set(a[0] + 0.5, gy + 0.03, a[1] + 0.5); w.g.add(s); R.sp.push({ g: g, k: k, m: m, s: s, x: a[0] + 0.5, y: gy, z: a[1] + 0.5 }); });
      // ひびの岩
      C.find(id, 'X').forEach(function (a) { var k = id + a[0] + '_' + a[1]; if (q.hb[k]) return; var l = [put('hibi', a[0], a[1], 2, 1), put('hibi', a[0], a[1], 3, 1, Math.PI)], b = box(a[0], a[1], 0.5, HI), o = { x: a[0] + 0.5, z: a[1] + 0.5, r: 0.6, f: function () { if (!d.tool.hammer) { X.noise(0.06, 0.2, 1800); X.tone(900, 0.1, 0.08, 'triangle', 700); bump(l); A.tip('ひびの 入《はい》った 岩《いわ》だ。ハンマーが あれば こわせるよ。' + C.TOOL.hammer.at + 'の かじ屋《や》さんで 作《つく》れる', 8, 'yomu'); return; } q.hb[k] = 1; R.hit.splice(R.hit.indexOf(o), 1); w.box.splice(w.box.indexOf(b), 1); l.forEach(function (m) { w.g.remove(m); }); X.noise(0.35, 0.35, 260); X.burst(o.x, 3, o.z, 30, 6, ['#b9a98f', '#8d7f68', '#fff6dc']); X.msg('こわれた！', 'ok dg', 1.2); A.save(); } }; o.can = function () { return !!d.tool.hammer; }; R.hit.push(o); });
      if (r.key) key(id, r, put, box); var c2 = C.find(id, 'R')[0]; if (c2) R.rare = c2;
      var foes = []; Object.keys(r.foe || {}).forEach(function (k) { C.find(id, k).forEach(function (a, i) { foes.push({ id: id + ':' + k + i, k: r.foe[k], x: a[0] + 0.5, z: a[1] + 0.5, r: k === 'B' ? 2 : 1.4, big: k !== 'g' || r.key === 'teki', boss: k === 'B' }); }); });
      w.tk = B.foes({ foes: foes, room: true, boss: B.boss, onAll: function (b) { if (b) { if (R.rare) chest(R.rare, id + '_r', one(r.rare), true); } else if (r.key === 'teki') solved(); } });
      var got = function (c, b, on) { if (c && (d.box[b] || on)) chest(c, b, b === id ? r.box : one(r.rare), false); }; if (r.key) got(C.find(id, 'C')[0], id, q.hy[id]); got(R.rare, id + '_r', q.foe && q.foe[id + ':B0']);
      var S = C.find(id, 'S')[0]; p.put(S[0] + 0.5, 2.05, S[1] + 0.3, 0); p.safe = { x: S[0] + 0.5, y: 2, z: S[1] + 0.3, yaw: 0 }; B.light(r.k === 'ie' ? 'ie' : r.dark ? d.tool.lamp ? 'lamp' : 'dark' : r.pal); w.aim = { yaw: 0, pitch: 0.92, dist: r.k === 'ie' ? 10.5 : 10 }; B.start(w.aim);
      X.msg(r.n, 'ok dg', 1.4); X.later(function () { if (A.W !== w) return; var s = r.key ? KEY[r.key](r) : r.dark && !d.tool.lamp ? 'まっくらだ…。ランプが あれば 明《あか》るくなる。ゆきの アイランドの かじ屋《や》さんで 作《つく》れるよ' : '宝石《ほうせき》を さがそう。青《あお》い ボタンで モンスターを たたけるよ'; if (r.key && (q.hy[id] || d.box[id])) s = r.key && R.sp.length ? 'きらきらの 石《いし》を ひろおう' : 'ここの 石《いし》は、また あした'; A.tip(s, 8); }, 1200);
    }
    function one(g) { var o = {}; o[g] = 1; return o; }
    function bump(l) { A.anim(0.3, function (u) { l.forEach(function (m) { m.rotation.z = Math.sin(u * 20) * 0.05 * (1 - u); }); }); }
    var KEY = { iro: function () { return '床《ゆか》の 絵《え》の じゅんばんに、色《いろ》の 台《だい》へ とびのろう'; }, hi: function () { return R.q.nb ? '火《ひ》を ぜんぶ つけよう。たたくと、となりの 火《ひ》も かわるよ' : '青《あお》い ボタンで たたいて、火《ひ》を ぜんぶ つけよう'; }, tubo: function () { return 'ゆれている つぼが ある。よく 見《み》て、青《あお》い ボタンで たたこう'; }, teki: function () { return 'モンスターを ぜんぶ たおすと、宝箱《たからばこ》が 出《で》るよ'; } };
    function solved() { var id = R.id, q = R.w.q; if (q.hy[id]) return; q.hy[id] = 1; A.save(); X.snd('friend'); var c = C.find(id, 'C')[0]; chest(c, id, R.r.box, true); }

    // ---- 宝箱の なぞ ----
    function key(id, r, put, box) {
      var w = R.w, q = w.q, done = q.hy[id] || d.box[id], c;
      if (r.key === 'iro') {
        var P = C.find(id, 'P'), at = 0, ms = P.map(function (a, i) { var m = new T3.Group(); m.add(X.mesh(G2.pad, A.tm(COL[i]))); m.position.set(a[0] + 0.5, 2, a[1] + 0.5); w.g.add(m); A.plate(a[0] + 0.5, 2, a[1] + 0.5, 1.18, 1.18, 0.15, function () { step(i); }, m); return m; });
        c = A.canvas(1024, 256); var k = c.getContext('2d'), n = R.q.length; var draw = function () { k.fillStyle = '#5a3a20'; k.fillRect(0, 0, 1024, 256); k.fillStyle = '#fffaf0'; k.fillRect(16, 16, 992, 224); R.q.forEach(function (v, i) { var x = 512 + (i - (n - 1) / 2) * 190; k.fillStyle = COL[v]; k.strokeStyle = '#2b2340'; k.lineWidth = 8; k.globalAlpha = i < at ? 0.35 : 1; k.beginPath(); k.rect(x - 58, 70, 116, 116); k.fill(); k.stroke(); if (i < n - 1) { k.fillStyle = '#2b2340'; k.beginPath(); k.moveTo(x + 76, 104); k.lineTo(x + 114, 128); k.lineTo(x + 76, 152); k.fill(); } k.globalAlpha = 1; }); }; draw();
        var tx = A.tex(c), pg = new T3.PlaneGeometry(5.6, 1.4), pm = A.face(w, tx, pg); pm.position.set(r.map[0].length / 2, 2.03, 3.3); pm.rotation.x = -Math.PI / 2; w.g.add(pm); var lose = 0;
        var step = function (i) { if (done || q.hy[id]) return; if (i === R.q[at]) { at++; X.tone([523, 587, 659, 784, 880][at - 1], 0.3, 0.14, 'triangle'); X.burst(ms[i].position.x, 2.6, ms[i].position.z, 10, 3, [COL[i], '#fff']); } else { X.tone(240, 0.25, 0.12, 'triangle', 170); lose++; at = 0; if (lose % 2 === 0) A.tip('左《ひだり》の 色《いろ》から じゅんばんだよ', 5); } draw(); tx.needsUpdate = true; if (at >= n) solved(); };
      } else if (r.key === 'hi') {
        var s = done ? [1, 1, 1, 1] : (q.hs || R.q.s).slice(), fs = C.find(id, 'T').map(function (a, i) { put('dai_hi', a[0], a[1]); box(a[0], a[1], 0.36, 1.2); var f = put('hi', a[0], a[1], 3.2, 1); R.hit.push({ x: a[0] + 0.5, z: a[1] + 0.5, r: 0.4, one: true, f: function () { if (q.hy[id] || d.box[id]) return; s = C.tap(s, i, R.q.nb); if (!R.q.nb) s[i] = 1; q.hs = s; X.tone(s[i] ? 600 : 300, 0.2, 0.13, 'triangle', s[i] ? 900 : 200); show(); if (s.indexOf(0) < 0) solved(); } }); return f; }); var show = function () { fs.forEach(function (f, i) { f.visible = !!s[i]; }); }; show(); R.fire = fs;
      } else if (r.key === 'tubo') {
        R.pots = []; C.find(id, 'O').forEach(function (a, i) { if (q['ht' + i] || done && i === R.q) return; var m = put('tubo', a[0], a[1], null, 1.05), b = box(a[0], a[1], 0.42, 0.9), o = { x: a[0] + 0.5, z: a[1] + 0.5, r: 0.45, one: true, f: function () { R.hit.splice(R.hit.indexOf(o), 1); w.box.splice(w.box.indexOf(b), 1); w.g.remove(m); q['ht' + i] = 1; X.noise(0.18, 0.3, 2200); X.burst(o.x, 2.6, o.z, 14, 4, ['#d9794a', '#ffe9b8', '#b85c34']); R.pots = R.pots.filter(function (v) { return v.m !== m; }); if (i === R.q) solved(); else if (R.pots.length) { X.tone(240, 0.2, 0.1, 'triangle', 180); } A.save(); } }; R.hit.push(o); R.pots.push({ m: m, on: i === R.q }); });
      } else if (r.key === 'teki') R.teki = true;
    }

    // ---- 宝箱：そばへ行くと 開く ----
    function chest(c, id, box, pop) {
      if (R.chests && R.chests.some(function (o) { return o.id === id; })) return;   // もう 開いた箱が ある時
      var w = R.w, g = new T3.Group(), f = X.mesh(G.futa), was = !!d.box[id], x = c[0] + 0.5, z = c[1] + 0.5; g.add(X.mesh(G.hako)); f.position.set(0, 0.62, -0.4); if (was) f.rotation.x = -1.9; g.add(f); g.position.set(x, 2, z); w.g.add(g); w.box.push({ x0: x - 0.6, x1: x + 0.6, z0: z - 0.42, z1: z + 0.42, y0: 2, y1: 2.9, dx: 0, dy: 0, dz: 0, still: false }); var o = { g: g, f: f, id: id, box: box, x: x, z: z, open: was, a: pop ? 0 : 1 }; R.chests = (R.chests || []).concat(o); if (pop) { g.scale.setScalar(0.01); X.burst(x, 3, z, 30, 5); X.snd('get'); X.msg('宝箱《たからばこ》だ！', 'ok dg', 1.4); A.anim(0.5, function (u) { g.scale.setScalar(Math.max(0.01, 1 - Math.pow(1 - u, 3) + Math.sin(u * Math.PI) * 0.25)); }, function () { o.a = 1; g.scale.setScalar(1); }); if (Math.abs(A.p.x - x) < 0.95 && Math.abs(A.p.z - z) < 0.8) A.p.put(x, 2.05, z + 1.1, A.p.yaw); }
    }
    // 小学生は、紙の問題を1問とくと 開く（本人の依頼 12-28）。紙が無い時と 5・6さいは そのまま開く。まちがえても 解き終われば 開く
    // 石を もらった時の見せ方（本人 2026-12-28「何が得られたか目で見てわかるように」）：大きい絵と「名前 ＋数」・合計・使い道を出し、石が その場所から 左上の図鑑のボタンへ 飛んで入る。l＝[[石, 数]]
    function show(l, x, y, z, big) {
      X.msg(l.map(function (a) { return pic('g_' + a[0], big ? 130 : 84) + '<small>' + C.GEM[a[0]].n + ' <b class="he-n">＋' + a[1] + '</b></small>'; }).join('') + '<small class="he-u">' + (l.length === 1 ? 'ぜんぶで ' + d.n[l[0][0]] + 'こ。' : '') + 'かじ屋《や》さんで 道具《どうぐ》に できるよ</small>', 'ok dg he-m', big ? 2.6 : 1.6);
      var b = X.$('.he-b'); if (!b) return; if (X.still || !b.animate) return; var r = b.getBoundingClientRect(), c = X.el.getBoundingClientRect(), s = X.px(x, y + 0.6, z), k = 0, tx = r.left - c.left + 6, ty = r.top - c.top + 4; s = [Math.max(20, Math.min(X.w - 70, s[0] - 25)), Math.max(60, Math.min(X.h - 90, s[1] - 25))];
      l.forEach(function (a) { for (var i = 0; i < Math.min(3, a[1]); i++) (function (n) { var e = document.createElement('div'); e.className = 'he-f'; e.innerHTML = pic('g_' + a[0], 50); X.el.appendChild(e); var mx = s[0] + (n % 2 ? -1 : 1) * (26 + n * 12), T = function (x, y, q) { return 'translate(' + x + 'px,' + y + 'px) scale(' + q + ')'; }, m = e.animate([{ transform: T(s[0], s[1], 0.4) }, { transform: T(mx, s[1] - 80, 1.25), offset: 0.3 }, { transform: T(mx, s[1] - 50, 1.1), offset: 0.5 }, { transform: T(tx, ty, 0.7) }], { duration: 950, delay: n * 130, easing: 'ease-in-out', fill: 'both' }); m.onfinish = function () { e.remove(); X.tone(880 + n * 160, 0.12, 0.1, 'triangle'); b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], 260); }; })(k++); });
    }
    function lock(o) { o.open = true; var no = function () { o.open = false; o.off = true; A.tip('はなれて、もういちど 来《く》ると とけるよ', 5); }; if (!A.paper) { var r0 = R; return A.toi(function () { if (R === r0) unbox(o); }, no); } X.snd('charge'); X.msg('宝箱《たからばこ》の カギは 紙《かみ》の 問題《もんだい》！', 'dg', 1.1); var r = R; X.later(function () { if (R !== r) return; if (Math.hypot(A.p.x - o.x, A.p.z - o.z) > 2.6 || busy) { o.open = false; return; } A.kami(function () { if (R === r) unbox(o); }, no); }, 900); }
    function unbox(o) {
      X.snd('charge'); A.anim(0.55, function (u) { o.f.rotation.x = -1.9 * (1 - Math.pow(1 - u, 2)); }, function () { var ks = Object.keys(o.box), first = ks.filter(function (g) { return !d.z[g]; }); C.open(d, o.id, o.box); keep(); hud(); H.joy = 1.4; X.snd('friend'); X.burst(o.x, 3.2, o.z, 36, 5, ks.map(function (g) { return C.GEM[g].c; }).concat('#ffe14d')); show(ks.map(function (g) { return [g, o.box[g]]; }), o.x, 2.6, o.z, true); fact(first[0] || ks[0], !!first[0]); });
    }
    function fact(g, nw) { if (nw) A.tip(C.GEM[g].n + '：' + C.GEM[g].t, 11, 'yomu'); }
    function got(s) { var rw = R.w;
      if (!C.pick(d, C.today(), s.k, s.g)) return; var nw = d.n[s.g] === 1 && !tips['z' + s.g] && Object.keys(d.day.t).length && !R.seen[s.g]; R.w.g.remove(s.m, s.s); s.s.geometry.dispose(); s.s.material.dispose(); R.sp.splice(R.sp.indexOf(s), 1); keep(); hud(); X.snd('get'); X.burst(s.x, s.y + 0.8, s.z, 18, 4, [C.GEM[s.g].c, '#fff']); H.joy = nw ? 1.2 : 0.5; show([[s.g, 1]], s.x, s.y, s.z, nw); if (nw) fact(s.g, true); tips['z' + s.g] = 1; if (!R.sp.length) X.later(function () { if (R && R.w === rw) A.tip('ここの 石《いし》は ぜんぶ ひろった！ あした また 出《で》てくるよ', 6); }, nw ? 11500 : 1500);
    }
    function leave() { X.tone(520, 0.2, 0.12, 'triangle', 330); fade(function () { if (!R) return; drop(); B.start(null); }); }
    function drop() { if (!R) return; B.light(null); R = null; B.outof(); doors.forEach(function (o) { o.was = true; }); }

    // ---- 毎コマ（遊んでいる時だけ）。店は マットの上で 止まった時だけ開く（通りすぎただけでは 開かない） ----
    function tick(dt, t) {
      var p = A.p; if (busy) return; trail(dt, p);
      if (!R) { doors.forEach(function (o) { var dx = Math.abs(p.x - o.x), dz = p.z - o.z, on = p.y < 3.4 && dx < (o.k === 'mise' ? 1.2 : 0.75) && dz > 0.1 && dz < (o.k === 'mise' ? 1.4 : 0.62); if (!on) { if (dx > 1.4 || dz > 1.7 || dz < -4) o.was = false; if (dx < 4 && dz > -1 && dz < 5 && !A.W.zone && !A.tipOn) tip(o.k, { ie: '家《いえ》が あるよ。ドアから 入《はい》ってみよう', ana: 'どうくつだ！ 中《なか》に 宝石《ほうせき》が あるかも', mise: 'かじ屋《や》さんだ。青《あお》い マットの 上《うえ》で 止《と》まると、お店《みせ》が 開《ひら》くよ' }[o.k]); return; } if (o.was) return; if (o.k === 'mise') { o.w = p.speed < 1 ? (o.w || 0) + dt : 0; if (o.w < 0.3) return; o.w = 0; } o.was = true; if (o.k === 'mise') shop(); else enter(o.id, o); }); return; }
      if (!R.seen) { R.seen = Object.assign({}, d.z); }
      R.sp.slice().forEach(function (s, i) { s.m.rotation.y += dt * 1.3; s.m.position.y = s.y + 0.12 + (X.still ? 0 : Math.sin(t * 2.2 + i) * 0.08); if (!X.still && Math.random() < dt * 1.6) X.dot(s.x + (Math.random() - 0.5) * 0.9, s.y + 0.5 + Math.random() * 0.6, s.z + (Math.random() - 0.5) * 0.9, 0, 1, 0, 0.09, '#ffffff', 0.7, 0); if (Math.hypot(p.x - s.x, p.z - s.z) < 0.95 && Math.abs(p.y - s.y) < 1.5) got(s); });
      (R.chests || []).forEach(function (o) { if (o.off && Math.hypot(p.x - o.x, p.z - o.z) > 2.4) o.off = false; if (!o.open && !o.off && o.a === 1 && Math.hypot(p.x - o.x, p.z - o.z) < 1.65) lock(o); });
      if (R.pots && !X.still) R.pots.forEach(function (o) { if (o.on) { var u = t % 2.2; o.m.rotation.z = u < 0.5 ? Math.sin(u * 38) * 0.09 : 0; } }); if (R.pots && X.still) R.pots.forEach(function (o) { if (o.on) o.m.rotation.z = Math.floor(t) % 2 ? 0.08 : -0.08; });
      if (R.fire && !X.still) R.fire.forEach(function (f, i) { f.scale.y = 1 + Math.sin(t * 9 + i * 2) * 0.12; });
      if (Math.abs(p.x - R.ex[0]) < 0.6 && p.z > R.ex[1] - 0.12 && p.y < 3) leave();
    }
    var tr = 0; function trail(dt, p) { if (!d.on || !C.GEM[d.on] || p.speed < 1.5 || !p.on || A.low > 1) return; tr -= dt; if (tr > 0) return; tr = 0.07; X.dot(p.x + (Math.random() - 0.5) * 0.5, p.y + 0.15, p.z + (Math.random() - 0.5) * 0.5, 0, 0.7, 0, 0.15, Math.random() < 0.3 ? '#ffffff' : C.GEM[d.on].c, 0.8, 0); }
    // 攻撃：届く所の物を たたく。当たった数を返す
    function strike(p, r) { if (!R) return 0; var l = R.hit.filter(function (o) { return Math.hypot(o.x - p.x, o.z - p.z) < r + o.r - 0.25 && p.y < 4; }).sort(function (a, b) { return Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z); }); var n = 0; l.forEach(function (o, i) { if (o.one && n) return; if (o.one) n = 1; o.f(); }); return l.length; }

    // ---- 店と図鑑 ----
    function panel(h, cls) { var o = X.ov('<div class="mi-pn he-p ' + (cls || '') + '">' + h + '</div>', 'sm-ov'), c = function () { X.off(); doors.forEach(function (q) { q.was = true; }); if (B.closed) B.closed(); }; o.querySelectorAll('[data-bk],[data-x]').forEach(function (b) { b.onclick = c; }); return o; }
    function shop() {
      X.snd('go'); var ks = Object.keys(C.TOOL), o = panel('<h2>かじ屋《や》さん</h2><p class="he-l">石《いし》を もってくると、道具《どうぐ》を 作《つく》るよ</p><div class="he-t">' + ks.map(function (k) { var t = C.TOOL[k], has = d.tool[k], can = C.can(d, k); return '<div class="' + (has ? 'has' : can ? 'can' : '') + '">' + pic('w_' + k, 84) + '<b>' + t.n + '</b><span>' + t.u + '</span><em>' + (has ? 'もってる' : Object.keys(t.use).map(function (g) { var n = d.n[g] || 0; return '<u class="' + (n >= t.use[g] ? 'ok' : '') + '" aria-label="' + C.GEM[g].n + ' ' + t.use[g] + 'こ いる。いま ' + n + 'こ">' + pic('g_' + g, 40) + n + '／' + t.use[g] + '</u>'; }).join('')) + '</em>' + (has ? '' : can ? '<button data-m="' + k + '" class="go">' + t.n + 'を 作《つく》る</button>' : '<small>石《いし》は ' + t.at + '</small>') + '</div>'; }).join('') + '</div><div class="mi-c"><button data-z>石《いし》の 図鑑《ずかん》</button><button data-x>とじる</button><button data-bk></button></div>');
      o.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { var k = b.dataset.m; if (!C.make(d, k)) return; keep(); hud(); X.off(); doors.forEach(function (q) { q.was = true; }); X.snd('friend'); [523, 659, 784, 1047].forEach(function (f, i) { X.later(function () { X.tone(f, 0.25, 0.13, 'triangle'); }, i * 110); }); H.joy = 1.6; var p = A.p; X.burst(p.x, p.y + 2, p.z, 40, 6); X.msg(pic('w_' + k, 150) + '<small>' + C.TOOL[k].n + ' できた！</small>', 'ok dg he-m', 2.6); A.tip(C.TOOL[k].n + '。' + C.TOOL[k].u, 8, 'yomu'); if (B.closed) B.closed(); }; }); o.querySelector('[data-z]').onclick = book;
    }
    function book(sel) {
      var gs = Object.keys(C.GEM), n = gs.filter(function (g) { return d.z[g]; }).length, s = typeof sel === 'string' ? sel : null, G0 = s && C.GEM[s];
      var o = panel('<h2>石《いし》の 図鑑《ずかん》 <small>' + n + ' / ' + gs.length + '</small></h2><div class="he-z">' + gs.map(function (g) { var z = d.z[g]; return '<button data-mute data-g="' + g + '" class="' + (z ? '' : 'no') + (s === g ? ' on' : '') + (C.GEM[g].r ? ' r' : '') + '" aria-label="' + (z ? C.GEM[g].n : 'まだ 見つけていない石') + '">' + pic('g_' + g, 62) + '<b>' + (z ? d.n[g] || 0 : '？') + '</b></button>'; }).join('') + '</div><div class="he-d">' + (s ? d.z[s] ? pic('g_' + s, 92) + '<p><b>' + G0.n + '</b><br>' + G0.t + '</p>' + (G0.r ? '<button data-on>' + (d.on === s ? '足《あし》あとを けす' : '足《あし》あとを ひからせる') + '</button>' : '') : '<p>' + where(s) + '</p>' : '<p>石《いし》を おすと、どんな 石《いし》か わかるよ</p>') + '</div><div class="mi-c"><button data-x>とじる</button><button data-bk></button></div>');
      o.querySelectorAll('[data-g]').forEach(function (b) { b.onclick = function () { var g = b.dataset.g; book(g); X.later(function () { if (X.$('.he-z')) X.tell(d.z[g] ? C.GEM[g].n + '。' + C.GEM[g].t : where(g)); }, 550); }; }); var on = o.querySelector('[data-on]'); if (on) on.onclick = function () { d.on = d.on === s ? null : s; keep(); book(s); };
    }
    var IN = { shima: 'ぼうけん アイランド', shima2: 'ゆきの アイランド', shima3: 'きょうりゅうの アイランド', shima4: 'うみの アイランド' };
    function where(g) { var l = Object.keys(C.ROOM).filter(function (k) { var r = C.ROOM[k]; return r.rare === g || r.gems.indexOf(g) >= 0 || r.box && r.box[g]; }), k = l[0]; if (!k) return C.SEA[g] || 'まだ だれも 見《み》つけていない…'; var r = C.ROOM[k]; return IN[k.split('_')[0]] + 'の ' + r.n + 'に あるみたい' + (r.rare === g ? '。強《つよ》い モンスターが まもっている' : ''); }
    function hud() { var e = X.$('.he-b'); if (!e) { e = document.createElement('button'); e.className = 'he-b'; e.setAttribute('aria-label', '石の図鑑'); ['pointerdown', 'pointerup', 'touchstart', 'mousedown'].forEach(function (k) { e.addEventListener(k, function (v) { v.stopPropagation(); }); }); e.onclick = function () { if (!busy && !X.$('.mi-ov') && A.mode === 'play') { X.snd('tap'); book(); } }; X.hud.appendChild(e); } var n = Object.keys(d.z).length; e.innerHTML = pic('g_' + (n ? 'ruby' : 'suisyou'), 40) + '<b>' + n + '</b>'; }
    var G2 = { pad: B.pad };
    return { flat: flat, town: town, tick: tick, strike: strike, drop: drop, hud: hud, get open() { return busy || !!X.$('.he-p'); }, get room() { return R; }, weapon: function () { return C.weapon(d); }, parts: G, get d() { return d; }, say: function () { return R ? (R.r.key ? KEY[R.r.key](R.r) : 'きらきらの 石《いし》を さがそう') : null; }, close: function () { drop(); if (veil) veil.remove(); }, enter: function (id) { build(id, doors.filter(function (o) { return o.id === id; })[0] || { x: A.p.x, z: A.p.z }); }, shop: shop, book: book, save: keep, show: show, pic: pic, fact: fact };
  }
  root.ShimaHeya = { make: make };
})(window);
