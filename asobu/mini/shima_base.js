// 3Dの島の遊びの共通部分（ぼうけんアイランド・こおりの島）：島の形（ますの集まり）・たね・札・ふむ台・動く床・ばね・落ちた時・なぞの場所のカメラ・見つからない時の助け・流れ。
//  島ごとの物は D.isle(A) が返す：{ ids たねの名前, puz なぞの名前, gen(段)→問題, build(w) ますを置く, setup(w) 物と なぞを置く, zones, guide(場所), go 助けの行き先, tick(dt), spin(dt), zone(場所) }。A＝この部品の道具。歩く土台は ../js/aruku3d.js
(function (root) {
  'use strict';
  var FONT = '"Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif';
  root.ShimaBase = async function (X, D) {
    var T3 = X.T3, K = root.Aruku3D, F = X.F, sc = X.scene, cam = X.cam, who = X.opt.who || 'boy_fudan';
    function man(n) { return X.load('../aruku/w_' + n + '.glb'); }
    var a = await Promise.all([man(who).catch(function () { return man(/^girl/.test(who) ? 'girl_fudan_layer' : 'boy_fudan'); })].concat(D.load.map(function (n) { return X.load(n); }), X.load('../teki/teki.glb').catch(function () { return null; }), D.town && root.ShimaHeya ? X.load('shima_he').catch(function () { return null; }) : null)), HE = a.pop(), TK = a.pop(), HY = null;
    var S = X.team({}), mode = 'menu', t = 0, own = [], log = [], W = null, busy = false, low = 0; S.n = '1';
    function keep(o) { own.push(o); return o; }
    function tint(c) { var m = keep(X.mat.clone()); m.color.set(c); return m; }
    var MT = {}, tm = function (c) { return MT[c] || (MT[c] = tint(c)); };

    // ---------------- 島の形（ます） ----------------
    var X0 = D.size[0], X1 = D.size[1], Y1 = D.size[2], Z0 = D.size[3], Z1 = D.size[4], WX = X1 - X0, WZ = Z1 - Z0, vox = null, SEA = 0.62, PAL = D.pal, GHOST = 99, ST = D.start;
    function vi(x, y, z) { return (x - X0) + WX * ((z - Z0) + WZ * y); }
    function get(x, y, z) { return x < X0 || x >= X1 || z < Z0 || z >= Z1 || y < 0 || y >= Y1 ? 0 : vox[vi(x, y, z)]; }
    function set(x, y, z, c) { if (x >= X0 && x < X1 && z >= Z0 && z < Z1 && y >= 0 && y < Y1) vox[vi(x, y, z)] = c; }
    function solid(x, y, z) { return get(x, y, z) !== 0; }
    function top(x, z) { for (var y = Y1 - 1; y >= 0; y--) { var c = get(x, y, z); if (c && c !== GHOST) return y + 1; } return 0; }
    function cube(x0, x1, y0, y1, z0, z1, c) { for (var a = x0; a <= x1; a++) for (var b = y0; b <= y1; b++) for (var d = z0; d <= z1; d++) set(a, b, d, typeof c === 'function' ? c(a, b, d) : c); }
    // 岩の上に 草や雪をのせた かたまり。tp＝いちばん上の段
    function grass(tp) { return function (a, b, d) { return b === tp ? ((a + d) & 1 ? 2 : 3) : b > tp - 2 ? 4 : (a * 3 + b * 5 + d * 7) % 4 ? 5 : 6; }; }
    // 高さの表 base(x,z) から 島の本体を作る
    function ground(base) { vox = new Uint8Array(WX * WZ * Y1); for (var x = X0; x < X1; x++) for (var z = Z0; z < Z1; z++) { var h = base(x, z); for (var y = 0; y < h; y++) set(x, y, z, h === 1 ? 1 : y === h - 1 ? ((x + z) & 1 ? 2 : 3) : y < h - 3 ? 5 : 4); } }
    // 波打ちぎわ：水と陸の さかい目に 白い波の線（1回で描く）。「ここまで」が 見て分かるように。色は D.foam
    function foam(w) {
      var P = [], C = [], c = new T3.Color(D.foam || '#ffffff'), E = [[1, 0], [0, 1], [-1, 0], [0, -1]]; function dry(x, z) { var v = get(x, 0, z); return v && v !== GHOST; }
      function quad(l, a) { [0, 1, 2, 0, 2, 3].forEach(function (i) { P.push(l[i][0], 0, l[i][1]); C.push(c.r, c.g, c.b, a[i]); }); }
      for (var x = X0; x < X1; x++) for (var z = Z0; z < Z1; z++) if (dry(x, z)) E.forEach(function (e, i) {
        if (dry(x + e[0], z + e[1])) return; var n = E[(i + 1) % 4], cx = x + 0.5, cz = z + 0.5; function q(o, s) { return [cx + e[0] * (0.5 + o) + n[0] * s, cz + e[1] * (0.5 + o) + n[1] * s]; }
        [[0, 0.22, 0.95, 0.95], [0.22, 0.4, 0.55, 0.1], [0.62, 0.72, 0.4, 0.4]].forEach(function (b) {
          var end = function (k) { return dry(x + e[0] + n[0] * k, z + e[1] + n[1] * k) ? -1 : dry(x + n[0] * k, z + n[1] * k) ? 0 : 1; }, lo = end(-1), hi = end(1); quad([q(b[0], -0.5 - lo * b[0]), q(b[1], -0.5 - lo * b[1]), q(b[1], 0.5 + hi * b[1]), q(b[0], 0.5 + hi * b[0])], [b[2], b[3], b[3], b[2]]);   // 角は ななめに つなぐ
        }); });
      if (!P.length) return; var g = new T3.BufferGeometry(), M = foam.m || (foam.m = keep(new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T3.DoubleSide }))); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 4)); var m = new T3.Mesh(g, M); m.userData.g = 1; m.position.y = SEA + 0.015; m.renderOrder = 1; w.g.add(m); w.foam = m;
    }
    // ますを 1つの網目に
    function land(w) {
      var m = new T3.Mesh(K.land(T3, { x0: X0, x1: X1, y0: 0, y1: Y1, z0: Z0, z1: Z1, at: function (x, y, z) { var c = get(x, y, z); return c && c !== GHOST ? PAL[c] : null; }, solid: function (x, y, z) { var c = get(x, y, z); return c > 0 && c !== GHOST; }, face: function (k, f, x, y, z) { var j = 1 + ((x * 7 + y * 13 + z * 5) % 5 - 2) * 0.012; if (f > 1 && (get(x, y, z) === 2 || get(x, y, z) === 3)) j *= 0.86; return [k[0] * j, k[1] * j, k[2] * j]; } }), X.mat); m.userData.g = 1; w.g.add(m);
      if (!w.room) foam(w);
    }
    // 木など：幹は 見えない柱でふさぐ。カメラとの間に来たら消す。l＝[[x, z], …]、o＝{ s 大きさ, up 葉の高さ, r 葉の大きさ }
    function trees(w, part, l, o) { l.forEach(function (q) { var y = top(q[0], q[1]), s = o.s + (o.v ? Math.abs(q[1] % 3) * o.v : 0); for (var j = 0; j < 4; j++) set(q[0], y + j, q[1], GHOST); var m = at(X.mesh(part), q[0] + 0.5, y, q[1] + 0.5, q[0] * 1.7, s); w.g.add(m); w.tr.push({ m: m, x: q[0] + 0.5, y: y + o.up * s, z: q[1] + 0.5, r: o.r, ki: m.rotation.z }); }); }
    // 家など：下の四角を 見えない壁でふさぐ
    function wall(x0, x1, y, z0, z1, h) { for (var x = x0; x <= x1; x++) for (var z = z0; z <= z1; z++) for (var j = 0; j < h; j++) if (!get(x, y + j, z)) set(x, y + j, z, GHOST); }
    function clouds(w, part, l) { l.forEach(function (q, i) { var c = X.mesh(part); c.position.set(q[0], q[1], q[2]); c.scale.setScalar(1 + i % 3 * 0.35); w.g.add(c); w.clouds.push(c); }); }
    function at(m, x, y, z, r, s) { m.position.set(x, y, z); if (r) m.rotation.y = r; if (s) m.scale.setScalar(s); return m; }
    // 同じ形を まとめて1回で描く。l＝[[x, y, z, 色, 横のちぢみ], …]（白い部品に色を付ける）
    function lots(part, l) { var im = X.many(part, l.map(function (q) { return [q[0], q[1], q[2], 0, 1]; })), M = new T3.Matrix4(), c = new T3.Color(); l.forEach(function (q, i) { if (q[4]) { M.makeTranslation(q[0], q[1], q[2]).scale(new T3.Vector3(q[4], 1, q[4])).multiply(part.m); im.setMatrixAt(i, M); } im.setColorAt(i, c.set(q[3] || '#ffffff')); }); im.computeBoundingSphere(); return im; }
    var water = new T3.Mesh(keep(new T3.PlaneGeometry(700, 700)), keep(new T3.MeshBasicMaterial({ color: D.sea[0], transparent: true, opacity: 0.86 }))); water.rotation.x = -Math.PI / 2; water.position.y = SEA; sc.add(water); var TS = root.Tsuna && root.Tsuna.on && root.Tsuna.s ? sight() : null; var deep = new T3.Mesh(water.geometry, keep(new T3.MeshBasicMaterial({ color: D.sea[1] }))); deep.rotation.x = -Math.PI / 2; deep.position.y = -0.05; sc.add(deep);

    // 世界のつながり（../js/tsunagari.js、見本）：にじの門・遠くの灯台・旅人。島の中身には さわらない
    function sight() {
      var Z = root.Tsuna, o = { g: new T3.Group(), n: false }, r; if (D.id !== 'shima') return null; sc.add(o.g); if (Z.niji()) { r = o.r = Z.rainbow(T3, Z.niji(), 2.7); r.position.set(-0.6, 2, 14.6); r.rotation.y = 0.12; o.g.add(r); }
      if (Z.has('todai')) { o.t = Z.tower(T3); o.t.scale.setScalar(0.3); o.t.position.set(26, SEA + 0.1, -4.5);   // カメラは少し下を向くので、低く 近くに置かないと 明かりの所が 画面の上に切れる
        o.g.add(o.t); } o.h = Z.hito(T3, 'shima', 2.6); o.h.position.set(5.2, 0, 15.6); o.g.add(o.h);
      o.tick = function (dt) { var inn = !!HOME || mode === 'menu' && !W; o.g.visible = !inn; if (inn || !p) return; o.h.position.y = top(5, 15) + (X.still ? 0 : Math.abs(Math.sin(t * 2)) * 0.06); if (o.t && !X.still) o.t.turn(dt); var d = Math.hypot(p.x - 5.2, p.z - 15.6); if (mode === 'play' && !o.n && d < 2.1) { o.n = true; A.tip(Z.says('shima'), 7, 'yomu'); } else if (o.n && d > 3.4) o.n = false; }; return o;
    }

    // ---------------- 数の札（いつも こちらを向く） ----------------
    function tag(s, px, col, bg, line) {
      var cv = document.createElement('canvas'), g = cv.getContext('2d'), f = '900 74px ' + FONT; g.font = f; var w = Math.max(104, Math.ceil(g.measureText(s).width) + 44); cv.width = w; cv.height = 104; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = bg || '#fffaf0'; g.strokeStyle = line || '#4a3a2a'; g.lineWidth = 9; g.beginPath(); if (g.roundRect) g.roundRect(6, 6, w - 12, 92, 26); else g.rect(6, 6, w - 12, 92); g.fill(); g.stroke(); g.font = f; g.fillStyle = col || '#2b2340'; g.fillText(s, w / 2, 56);
      var tx = new T3.CanvasTexture(cv); tx.colorSpace = T3.SRGBColorSpace; var q = new T3.Sprite(new T3.SpriteMaterial({ map: tx, transparent: true, alphaTest: 0.1 })); q.scale.set(px * w / 104, px, 1); return q;
    }
    function gone(s) { if (!s) return; if (s.parent) s.parent.remove(s); s.material.map.dispose(); s.material.dispose(); }

    // ---- 絵を かいた板（石の絵・看板・数字）。quad(大きさ, 絵の中の場所, 立てるか)、join＝まとめて1回で描く ----
    function tex(cv) { var t = new T3.CanvasTexture(cv); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; return t; }
    function face(w, t, geo) { var m = new T3.Mesh(geo, new T3.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.05 })); m.userData.g = 1; w.tx.push(t, m.material); return m; }
    function quad(sz, u0, v0, u1, v1, up) { var g = new T3.PlaneGeometry(sz, sz); if (!up) g.rotateX(-Math.PI / 2); g.setAttribute('uv', new T3.Float32BufferAttribute([u0, v1, u1, v1, u0, v0, u1, v0], 2)); return g; }
    function join(l) { var g = new T3.BufferGeometry(), ix = [], n = 0; l.forEach(function (q) { var k = q.index.array; for (var i = 0; i < k.length; i++) ix.push(k[i] + n); n += q.attributes.position.count; }); [['position', 3], ['normal', 3], ['uv', 2]].forEach(function (a) { var v = []; l.forEach(function (q) { v.push.apply(v, Array.from(q.attributes[a[0]].array)); }); g.setAttribute(a[0], new T3.Float32BufferAttribute(v, a[1])); }); g.setIndex(ix); l.forEach(function (q) { q.dispose(); }); return g; }
    function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

    // ---------------- 世界を作る ----------------
    // 2本指で 引ける遠さ（aruku3d.js の zoom）：歩いている時は 2.2倍まで。なぞの場所は 1.35倍まで（まわりの答えや 次の仕掛けまで 見えないように）、家と洞窟の中は 引かない（かべの向こうが 見えてしまう）
    var ZM = Object.assign({ min: 0.75, max: 2.2, aim: 1.35, v: 1 }, D.zoom);
    var hero = a[0], H = K.hito(T3, hero, X.mat), p = null, cm = null, pad = null, sh = null, bub = {}; sc.add(H.root);
    function wipe(w) { if (w.tk) w.tk.close(); sc.remove(w.g); w.g.traverse(function (m) { if (m.isInstancedMesh) m.dispose(); if (m.userData.g) m.geometry.dispose(); if (m.isSprite) { m.material.map.dispose(); m.material.dispose(); } }); w.tx.forEach(function (o) { o.dispose(); }); w.yuk.forEach(function (m) { m.free(); }); }
    // 家や洞窟の中（shima_heya.js）：島は かくして止め、ますの箱と W を 入れかえる。出る時に 中を消して もとへもどす
    var HOME = null, LIGHT = { ie: [2.8, '#2a2036', 26, 70], iwa: [2.3, '#171228', 14, 34], koori: [2.8, '#16264a', 16, 38], umi: [2.5, '#0b2f3c', 16, 38], lamp: [2.6, '#120d1e', 14, 26], dark: [1.5, '#07050d', 9.4, 13] };
    function into(o) {
      HOME = { W: W, v: vox, b: [X0, X1, Y1, Z0, Z1], pal: PAL, door: o.door }; W.g.visible = false; X0 = o.size[0]; X1 = o.size[1]; Y1 = o.size[2]; Z0 = o.size[3]; Z1 = o.size[4]; WX = X1 - X0; WZ = Z1 - Z0; vox = new Uint8Array(WX * WZ * Y1); PAL = o.pal;
      var h = W; W = { g: new T3.Group(), tx: [], yuk: [], dk0: [], found: h.found, miss: h.miss, q: h.q, box: [], tr: [], seeds: {}, clouds: [], fl: [], sp: [], dim: [], hits: [], st: [], zone: null, idle: 0, room: o.id, door: o.door }; sc.add(W.g); X.tip(''); tipS = ''; return W;
    }
    function outof() { if (!HOME) return; var h = HOME; HOME = null; wipe(W); W = h.W; vox = h.v; X0 = h.b[0]; X1 = h.b[1]; Y1 = h.b[2]; Z0 = h.b[3]; Z1 = h.b[4]; WX = X1 - X0; WZ = Z1 - Z0; PAL = h.pal; W.g.visible = true; W.tr.forEach(function (q) { if (q.sk) { q.sk = 0; q.m.rotation.z = q.ki; } }); W.idle = 0; X.tip(''); tipS = ''; an = []; p.put(h.door[0], h.door[1], h.door[2], h.door[3]); p.safe = null; dead = 0; dim(); }
    function light(k) { var l = LIGHT[k]; X.hemi.intensity = l ? l[0] : 2.7; X.sun.intensity = l ? l[0] * 0.75 : 2.4; if (l) X.sky(l[1], l[1], l[1]); else X.sky(D.sky[0], D.sky[1], D.sky[1]); sc.fog = l ? new T3.Fog(l[1], l[2], l[3]) : new T3.Fog(D.sky[1], 45, 230); water.material.color.set(l ? k === 'ie' ? l[1] : k === 'dark' || k === 'lamp' ? '#1d2550' : '#2a6fa8' : D.sea[0]); deep.visible = !l; dim(); }
    function started(aim) { cm.aim = aim; if (aim) { cm.dist = aim.dist; cm.pitch = aim.pitch; } else cm.base(); cm.snap(0); save(); }
    function world(re) {
      if (HY) HY.drop(); if (W) wipe(W);
      var w = W = { g: new T3.Group(), tx: [], yuk: [], dk0: [], found: {}, miss: {}, q: re ? re.q : I.gen(S.lv), box: [], tr: [], seeds: {}, clouds: [], fl: [], sp: [], dim: [], hits: [], zone: null, idle: 0 }; if (re) { w.found = re.found; w.miss = re.miss || {}; }
      I.build(w); if (HY) HY.flat(); land(w); sc.add(w.g);
      p = K.mover({ solidAt: solid, boxes: function () { return W.box; }, dead: SEA - 0.35, edge: true, kishi: true, onEdge: brim, x: ST[0], y: ST[1], z: ST[2], yaw: 0, onFall: fall, onLand: land_, onJump: function () { jumped = true; X.tone(420, 0.13, 0.07, 'sine', 760); } }); if (re && re.at) p.put(re.at[0], re.at[1], re.at[2], re.at[3]);
      I.setup(w, p); if (HY) HY.town(w); if (re && re.at && !p.free(p.x, p.y, p.z)) p.put(ST[0], ST[1], ST[2], 0); floor(w);   // 前の版の記録で、新しい家や店の場所に 立っていた時
     
      cm = K.camera(cam, p, { solidAt: function (x, y, z) { var c = get(x, y, z); return c > 0 && c !== GHOST; }, dist: 7.8, pitch: 0.46, settle: X.still ? 0 : 1.4, zoom: ZM }); cm.snap(p.yaw); w.tk = TK && I.foes ? root.ShimaTeki.make(A, I, TK) : null; if (sh) { sc.remove(sh.m); sh.close(); } sh = K.shade(T3, p); sc.add(sh.m); hud(); if (OM) OM.world();   // 宝箱と おもいだし クイズ（omoi.js、使う島だけ）
      dim();
    }
    // 床の絵（../js/yuka.js）：何をする所かを 絵と短いひらがなで 床に書く。A.yuka(x, z, { e: [絵の名前…], t: '12文字まで', w 幅, yaw 向き, deep 奥への のび, y 高さ }) → 板。片づけは 島を作り直す時に 自動
    //  島の側は I.yuka＝{ なぞの名前: [x, z, 幅, 向き, のび] }。文と絵は bun.js の YUKA[島の id]（start＝始まりの場所）。たねを取ったら 消える
    function yuka(x, z, q) { if (!root.Yuka) return null; var m = root.Yuka.make(T3, { e: q.e, t: q.t }, q.w || 4.5, { deep: q.deep || 1.4, stand: q.stand }); m.position.set(x, (q.y == null ? top(Math.floor(x), Math.floor(z)) : q.y) + 0.035, z); m.rotation.y = q.yaw || 0; W.g.add(m); W.yuk.push(m); return m; }
    function floor(w) { if (!I.yuka || !root.MiniBun) return; Object.keys(I.yuka).forEach(function (k) { var a = I.yuka[k], n = desked(k) && MiniBun.YUKA[X.id] && MiniBun.YUKA[X.id][k + '_p'] ? k + '_p' : I.yukaStep && I.yukaStep(k) || k, y; if (X.small && MiniBun.YUKA[X.id] && MiniBun.YUKA[X.id][n + '_k']) n += '_k'; y = !w.found[k] && MiniBun.yuka(X.id, X.small, n); if (y) { var m = yuka(a[0], a[1], { e: y.e, t: y.t, w: a[2], yaw: a[3], deep: a[4] }); if (m) m.of = k; } }); }
    // ---- 紙（宿題）の問題：小学生には、計算や数を答える なぞの かわりに 紙の問題を出す（本人の依頼 2026-12-28）。X.opt.kami() → 解き終わったら { ok }、紙が無ければ null（その時は 今までの なぞに作り直す）。記録とコインは あそぶページの側 ----
    //  A.paper＝紙で遊んでいるか。A.desk(なぞの名前, x, z, 何問か, f(いま何問目まで解けたか)) … 紙の台を置く。とびのると 問題が出る。解いた数は W.q.pp に残る。まちがえても 解き終われば 先へ進む（一度も まちがえなかったかだけ 残す）
    var DM = {}; function dm(c) { return DM[c] || (DM[c] = keep(new T3.MeshLambertMaterial({ color: c }))); }
    var ended = false, asking = false; function paper() { return !!(X.opt.kami && !X.small && W && !W.q.nk); }
    // 紙の問題を1問だけ出す（宝箱のカギなど）。f(返事)：解き終わったら { ok }、紙が無ければ null。出ている間は 島が止まる
    function kami(f, no) { if (asking) return; var w = W; asking = true; W.idle = 0; Promise.resolve().then(function () { return X.opt.kami({ id: D.id, stop: 'もどる' }); }).catch(function (e) { console.error(e); return null; }).then(function (a) { asking = false; if (ended || W !== w || mode !== 'play') return; if (a && a.quit) { X.tip(''); if (no) no(); } else f(a); }); }
    // 問題の間（js/aida.js、本人 2026-12-29「問題を解く機会が減ります」）：90秒 問題が無ければ、区切りのよい所で モンスターが1問 持って来る。出してよい時だけ free。乗り物や話の途中など 島ごとの条件は I.free（true＝出してよい）
    //  なぞの板の上では 出さない（おぼえている途中で 切れないように）。同じ なぞに 90秒より長くいて、立ち止まった時は 出す
    var AI = X.opt.aida ? X.opt.aida(D.id) : null, zT = 0; if (AI) AI.basho = function () { return p && W ? { T3: T3, scene: sc, cam: cam, p: p, w: W, yoke: A.yoke } : null; };
    //  te＝自分で宝箱を押した時：なぞの板の上・部屋の中でも出す。とんでいる時・ほかの画面が出ている時だけ 待つ
    function te() { return p && p.on && (!p.ride || !!p.ride.still) && !dead && !busy && !W.sb && !(W.tk && W.tk.hurt()); }
    function ue() { return asking || !!(HY && HY.open) || !!X.$('.mi-ov'); }
    function free(dt) { zT = W.zone ? zT + dt : 0; return count() < I.ids.length && p.on && (!p.ride || !!p.ride.still) && !dead && !busy && !asking && !W.room && !W.sb && !(HY && HY.open) && !(W.tk && W.tk.hurt()) && (!W.zone || zT > 90 && p.speed < 0.3) && !X.$('.mi-ov') && (!I.free || !!I.free()); }
    // A.toi(f, no)：進む所・もらう所で 1問。解き終わったら f()。出せる問題が無い時・答えたばかりの時は すぐ f()。「もどる」なら f は呼ばずに no()。5・6さいは 絵と声の問題、小学生は 紙の問題に なる
    function toi(f, no) { if (!AI) return f(); if (asking) return; var w = W; asking = true; W.idle = 0; Promise.resolve().then(AI.now).catch(function (e) { console.error(e); return null; }).then(function (a) { asking = false; if (ended || W !== w || mode !== 'play') return; if (a && a.quit) { if (no) no(); } else f(); }); }
    function desk(id, x, z, n, f, free, sum) {   // free＝紙が無い時に呼ぶ（宝箱など、なぞでない物。島は作り直さず、そのまま先へ進む）
      var w = W, q = w.q, o = { id: id, x: x, z: z }, y = top(Math.floor(x), Math.floor(z)), g = new T3.Group(), m = new T3.Mesh(new T3.BoxGeometry(1.7, 0.18, 1.7), dm('#ff8a1f')), r = new T3.Mesh(new T3.BoxGeometry(1.95, 0.1, 1.95), dm('#fff6dc')); q.pp = q.pp || {}; m.position.y = 0.1; r.position.y = 0.05; m.userData.g = r.userData.g = 1; g.add(m, r); at(g, x, y, z); w.g.add(g);
      var c = canvas(128, 128), k = c.getContext('2d'), tx = tex(c), left = function () { return sum ? sum[1] - sum[0] : n - (q.pp[id] || 0); };
      // 立て札：あと何問で できるか（字）と、できた数の印（下の丸）。1問だけの物は「？」
      function sign() { var a = sum ? sum[1] : n, d = a - left(), i; k.clearRect(0, 0, 128, 128); k.lineWidth = 8; k.lineJoin = 'round'; k.fillStyle = '#fff'; k.strokeStyle = '#2b2340'; k.beginPath(); k.rect(18, 6, 92, 114); k.fill(); k.stroke(); k.textAlign = 'center'; if (a < 2) { k.strokeStyle = '#58b7f2'; k.lineWidth = 7; [32, 52].forEach(function (v) { k.beginPath(); k.moveTo(34, v); k.lineTo(94, v); k.stroke(); }); k.fillStyle = '#ff5a1f'; k.font = '900 48px ' + FONT; k.fillText('？', 64, 106); } else { k.fillStyle = '#2b2340'; k.font = '900 24px ' + FONT; k.fillText('あと', 64, 34); k.fillStyle = '#ff5a1f'; k.font = '900 54px ' + FONT; k.fillText(String(left()), 64, 84); for (i = 0; i < a; i++) { k.beginPath(); k.arc(64 + (i - (a - 1) / 2) * 24, 102, 8, 0, 7); k.fillStyle = i < d ? '#ffb400' : '#fff'; k.fill(); k.lineWidth = 4; k.strokeStyle = '#2b2340'; k.stroke(); } } k.textAlign = 'start'; tx.needsUpdate = true; }
      sign(); var s = new T3.Sprite(new T3.SpriteMaterial({ map: tx, transparent: true, alphaTest: 0.1 })); s.scale.set(1.8, 1.8, 1); g.add(s); o.s = s; o.wake = !p || Math.hypot(p.x - x, p.z - z) > 1.15; w.dk0.push(o);   // wake＝起きているか。1問終わったら（もどっても）、台から はなれるまで ねむる。同じ所で とぶだけで 次の問題が出ないように
      o.b = plate(x, y, z, 1.7, 1.7, 0.18, function () {
        if (asking || o.end) return; if (!o.wake) { X.tip('いちど 台《だい》から おりて、もういちど ' + (A.wa ? '上《うえ》で 止《と》まると' : 'とびのると') + '、次《つぎ》の 問題《もんだい》だよ'); tipT = 5; tipS = ''; o.said = 1; return; } asking = true; o.wake = false; W.idle = 0; save(); X.snd('charge');
        Promise.resolve().then(function () { return X.opt.kami({ id: D.id, stop: 'もどる' }); }).catch(function (e) { console.error(e); return null; }).then(function (a) {
          asking = false; if (ended || W !== w || mode !== 'play') return; if (a && a.quit) { X.tip(''); tipS = ''; X.snd('put'); return; } if (!a && free) { free(); a = { ok: true }; } if (!a) { q.nk = 1; var p0 = p.safe || p; busy = false; an = []; world({ q: q, found: w.found, miss: w.miss, at: [p0.x, p0.y + 0.05, p0.z, p.yaw] }); save(); told = {}; return; }
          if (!a.ok) w.miss[id] = (w.miss[id] || 0) + 1; q.pp[id] = (q.pp[id] || 0) + 1; X.snd('get'); X.burst(x, y + 1.6, z, 20, 5); X.tip(''); tipS = ''; if (q.pp[id] >= n) { o.end = true; w.box.splice(w.box.indexOf(o.b), 1); w.g.remove(g); w.dk0.splice(w.dk0.indexOf(o), 1); s.material.map.dispose(); s.material.dispose(); } else { sign(); X.msg('できた！ あと ' + left() + '問《もん》', 'ok dg', 1.6); } f(q.pp[id]); save();
        });
      }, g); return o;
    }
    // ふむと 決まる台：上に 跳んで下りた時だけ f を呼ぶ（通りすぎただけでは 変わらない）
    var jumped = false;
    function plate(x, y, z, w, d, h, f, m) { var b = { x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2, dx: 0, dy: 0, dz: 0, still: true, f: f, m: m }; W.box.push(b); return b; }
    function land_(q, air) { X.tone(190, 0.07, 0.06, 'triangle', 130); if (air > 0.35 || q.land > 0.5) for (var i = 0; i < 5; i++) X.dot(q.x, q.y + 0.1, q.z, (Math.random() - 0.5) * 4, 1.4, (Math.random() - 0.5) * 4, 0.13, '#fff6dc', 0.35); var b = q.ride; if (b && b.f && jumped && !busy && mode === 'play') { if (b.m) { b.m.position.y -= 0.07; X.later(function () { b.m.position.y += 0.07; }, 160); } b.f(b); } jumped = false; }

    // ---- ひかりの たね ----
    function seed(id, x, y, z, pop) { var V = HOME ? HOME.W : W; if (V.found[id] || V.seeds[id]) return; var m = X.mesh(A.seedPart), g = new T3.Group(), s = X.shadow(1.5, 1.5); keep(s.geometry); s.position.y = 0.04; m.scale.setScalar(1.25); g.add(m, s); g.position.set(x, y, z); V.g.add(g); V.seeds[id] = { g: g, m: m, x: x, y: y, z: z, a: pop ? 0 : 1 }; if (pop) { X.burst(x, y + 1, z, 26, 5); X.snd('get'); } }
    function take(id) {
      var s = W.seeds[id]; W.g.remove(s.g); delete W.seeds[id]; W.yuk = W.yuk.filter(function (m) { if (m.of === id) m.free(); return m.of !== id; }); W.found[id] = 1; W.idle = 0; tk.ok(); log.push({ q: { k: id, kami: !!(paper() && I.kami && I.kami[id]) }, ok: !I.puz[id] || !(W.miss[id] > 0) }); var n = count(); hud(n); save(); X.snd('friend'); [523, 659, 784, 1047].forEach(function (f, i) { X.later(function () { X.tone(f, 0.28, 0.13, 'triangle'); }, i * 95); }); X.burst(s.x, s.y + 1, s.z, 40, 6); H.joy = 1.5; X.tip('');
      X.msg('みつけた！<small>' + n + ' / 8</small>', 'ok dg', 1.7); if (OM) OM.got(n); if (n >= I.ids.length) X.later(finish, 1900);
    }
    function count() { return Object.keys(W.found).length; }
    function hud(nw) { var e = X.$('.sm-h'); if (!e) { e = document.createElement('div'); e.className = 'sm-h'; X.hud.appendChild(e); } var h = '', n = W ? count() : 0; for (var i = 0; i < 8; i++) h += '<i class="' + (i < n ? 'on' : '') + (nw === i + 1 ? ' nw' : '') + '"><svg viewBox="0 0 24 24"><path d="M7 3h10l3 6-3 3 2 5-7 5-7-5 2-5-3-3z" fill="' + (i < n ? '#ff8cc0' : '#ffffff55') + '" stroke="' + (i < n ? '#7a2a55' : '#ffffffcc') + '" stroke-width="1.6" stroke-linejoin="round"/>' + (i < n ? '<path d="M7 3h10l3 6H4z" fill="#ffe14d"/><path d="M7 12h10l2 5H5z" fill="#4fd0f0"/>' : '') + '</svg></i>'; e.innerHTML = h + '<b>' + n + '/8</b>'; e.setAttribute('aria-label', 'たね 8つのうち ' + n); if (HY) HY.hud(); }

    // ---- 動く床・ばね・道しるべの つぶ ----
    // o＝{ m 部品, at(u)→[x,y,z], v 速さ, h 半分のはば, r 元の部品の半分のはば }
    var tk = K.tasuke();   // 続けて落ちた時の助け：動く床が 大きく・ゆっくりになり、歩いては ふちから落ちない
    function lift(w, o) { var f = Object.assign({ h: 1.5, r: 1.5, u: 0 }, o); f.m = X.mesh(o.m); f.m.scale.set(f.h / f.r, 1, f.h / f.r); w.g.add(f.m); f.b = { x0: 0, x1: 0, y0: 0, y1: 0, z0: 0, z1: 0, dx: 0, dy: 0, dz: 0 }; w.box.push(f.b); f.p = f.at(f.u); mv(f, 0); f.h0 = f.h; w.fl.push(f); return f; }
    function mv(f, dt) { f.u += f.v * dt * tk.r(1, 0.75); if (f.easy && f.h0) { f.h = f.h0 + (f.easy - f.h0) * tk.v; f.m.scale.set(f.h / f.r, 1, f.h / f.r); } var q = f.at(f.u), b = f.b; b.dx = q[0] - f.p[0]; b.dy = q[1] - f.p[1]; b.dz = q[2] - f.p[2]; f.p = q; b.x0 = q[0] - f.h; b.x1 = q[0] + f.h; b.z0 = q[2] - f.h; b.z1 = q[2] + f.h; b.y1 = q[1]; b.y0 = q[1] - 0.44; f.m.position.set(q[0], q[1], q[2]); }
    function spring(w, part, x, z, v) { var y = top(Math.floor(x), Math.floor(z)), m = at(X.mesh(part), x, y, z), b = { x0: x - 0.95, x1: x + 0.95, z0: z - 0.95, z1: z + 0.95, y0: y, y1: y + 0.86, dx: 0, dy: 0, dz: 0, still: true }; w.g.add(m); w.box.push(b); w.sp.push({ m: m, b: b, v: v, a: 0 }); }
    var starG = keep(new T3.OctahedronGeometry(0.5)), starM = keep(new T3.MeshLambertMaterial({ color: '#ffd23d', emissive: '#a86a00' })), NOTE = [523, 587, 659, 784, 880, 1047], note = 0, MM = new T3.Matrix4(), SV = new T3.Vector3(0.4, 0.62, 0.4);
    // 道しるべ：取っても数えない。次の場所へ つづく。l＝[[x0, z0, x1, z1, 数, 高さ足し], …]、more＝[[x, y, z], …]
    function stars(w, ls, more) {
      var l = more || []; ls.forEach(function (q) { for (var i = 0; i < q[4]; i++) { var u = q[4] > 1 ? i / (q[4] - 1) : 0, x = q[0] + (q[2] - q[0]) * u, z = q[1] + (q[3] - q[1]) * u; l.push([x, top(Math.floor(x), Math.floor(z)) + 0.55 + (q[5] || 0), z]); } });
      w.st = l; w.sm = new T3.InstancedMesh(starG, starM, l.length); w.sm.frustumCulled = false; w.g.add(w.sm);
    }
    function sparkle() { var n = 0; W.st.forEach(function (q, i) { if (q[3]) { MM.makeScale(0, 0, 0); } else { if (Math.abs(q[0] - p.x) < 0.85 && Math.abs(q[2] - p.z) < 0.85 && Math.abs(q[1] - p.y - 0.8) < 1.3) { q[3] = 1; X.tone(NOTE[note++ % 6], 0.18, 0.09, 'sine'); X.burst(q[0], q[1], q[2], 5, 2.4, ['#fff3a0', '#ffffff']); } var y = q[1] + (X.still ? 0 : Math.sin(t * 2.4 + i) * 0.1); MM.makeRotationY(t * 1.6 + i).scale(SV).setPosition(q[0], y, q[2]); } W.sm.setMatrixAt(n++, MM); }); W.sm.instanceMatrix.needsUpdate = true; }
    function fmt(v) { return String(Math.round(v * 1000) / 1000); }
    function wrong(id) { W.miss[id] = (W.miss[id] || 0) + 1; X.snd('put'); save(); }

    // ---------------- 小さい動き ----------------
    var an = []; function anim(sec, f, end) { an.push({ u: 0, s: X.still ? Math.min(sec, 0.2) : sec, f: f, end: end, w: W }); }
    function anims(dt) { for (var i = 0; i < an.length; i++) { var o = an[i]; o.u = Math.min(1, o.u + dt / o.s); if (o.w === W) o.f(o.u); if (o.u >= 1) { an.splice(i--, 1); if (o.end && o.w === W) o.end(); } } }
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    // 水には 入れない（本人 2026-12-29）：歩いては ふちで止まる（aruku3d.js の kishi）。足もとに 小さい波を出して、止まったわけを 見せる
    var brT = 0, brN = 0; function brim(q, sx, sz) {
      if (mode !== 'play' || W.room) return; lone.e += 1 / 60; if (t < brT) return; brT = t + 0.32; for (var i = -1; i < 2; i++) X.dot(q.x + sx * 0.75 + sz * i * 0.35, Math.max(SEA + 0.1, q.y - 0.3), q.z + sz * 0.75 + sx * i * 0.35, sx * 0.5, 1.5, sz * 0.5, 0.13, '#ffffff', 0.42);
      if (++brN >= 4 && brN < 1e6 && tipT <= 0) { brN = 1e6; A.tip(D.brim || (X.small ? 'この さきは みずだよ' : 'この先《さき》は 水《みず》だよ'), 3.5); }
    }
    // 跳んで乗れたけれど、跳んでも出られない 小さい島（もどる場所 p.safe と 歩いてつながらない、12ますまで）：出ようとして3回跳ぶか 4秒 ふちを押したら、もとの岸へ静かに もどす
    var lone = { e: 0, n: 0, h: false, x: 0, z: 0 }; function alone() {
      if (Math.hypot(p.x - lone.x, p.z - lone.z) > 3.5) { lone.x = p.x; lone.z = p.z; lone.e = lone.n = 0; } if (p.held && !lone.h) lone.n++; lone.h = p.held; if (!p.on || p.ride || lone.e < 4 && lone.n < 3) return; lone.e = lone.n = 0; var s = p.safe; if (!s || W.room) return;
      var x = Math.floor(p.x), z = Math.floor(p.z), y = step1(x, z, p.y), l = [[x, z, y]], seen = {}; if (y == null) return; seen[x + ',' + z] = 1; for (var i = 0; i < l.length; i++) { var c = l[i]; if (l.length > 12 || Math.hypot(c[0] + 0.5 - s.x, c[1] + 0.5 - s.z) < 1.2) return; for (var d = 0; d < 4; d++) { var a = c[0] + [1, -1, 0, 0][d], b = c[1] + [0, 0, 1, -1][d], k = a + ',' + b, v; if (seen[k]) continue; v = step1(a, b, c[2]); if (v != null) { seen[k] = 1; l.push([a, b, v]); } } }
      dead = 0.001; bub.to = s;
    }
    // それでも 跳んで水に落ちた時：とばさないで、いちばん近い岸へ 静かに上がる。p.safe から歩いて行ける所だけ（川の向こうや、なぞの先へは 上がらない）
    var dead = 0; function fall(q) { if (dead) return; dead = 0.001; bub.to = bank(q); tk.hit(bub.to.x, bub.to.z); X.noise(0.3, 0.12, 700); for (var i = 0; i < 7; i++) X.dot(q.x, SEA + 0.1, q.z, Math.sin(i * 0.9) * 2, 1.6, Math.cos(i * 0.9) * 2, 0.14, '#fff', 0.45); }
    function step1(x, z, y) { for (var j = Math.floor(y + 1.1) - 1; j >= 0; j--) { var c = get(x, j, z); if (c) return c === GHOST || get(x, j + 1, z) || get(x, j + 2, z) ? null : j + 1; } return null; }
    function bank(q) {
      var s = p.safe || { x: ST[0], y: ST[1], z: ST[2], yaw: 0 }, best = null, bd = Math.hypot(s.x - q.x, s.z - q.z) - 0.7, l = [[Math.floor(s.x), Math.floor(s.z), s.y]], seen = {}, y0 = step1(l[0][0], l[0][1], s.y); if (bd < 0.6 || y0 == null || Math.abs(y0 - s.y) > 0.6) return s; l[0][2] = y0; seen[l[0][0] + ',' + l[0][1]] = 1;
      for (var i = 0; i < l.length; i++) { var c = l[i], x = clamp(q.x, c[0] + 0.36, c[0] + 0.64), z = clamp(q.z, c[1] + 0.36, c[1] + 0.64), d = Math.hypot(x - q.x, z - q.z) + Math.max(0, c[2] - 2) * 0.4; if (d < bd && p.free(x, c[2] + 0.02, z)) { bd = d; best = { x: x, y: c[2], z: z, yaw: q.yaw }; } [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (e) { var a = c[0] + e[0], b = c[1] + e[1], k = a + ',' + b, y; if (seen[k] || Math.abs(a - q.x) > 14 || Math.abs(b - q.z) > 14) return; y = step1(a, b, c[2]); if (y == null) return; seen[k] = 1; l.push([a, b, y]); }); }
      return best || s;
    }
    function bubble(dt) { var s = bub.to; if (dead < 0.02) bub.from = [p.x, p.y, p.z]; dead += dt; var f = bub.from, u = Math.min(1, dead / clamp(0.35 + Math.hypot(s.x - f[0], s.z - f[2]) * 0.1, 0.45, 0.9)), y = Math.min(1, u * 1.7), h = clamp((u - 0.25) / 0.75, 0, 1); y = y * y * (3 - 2 * y); h = h * h * (3 - 2 * h); p.put(f[0] + (s.x - f[0]) * h, f[1] + (s.y - f[1]) * y, f[2] + (s.z - f[2]) * h, p.yaw); if (u >= 1) { p.put(s.x, s.y + 0.02, s.z, p.yaw); dead = 0; X.tone(620, 0.1, 0.05, 'sine', 760); } }

    // ---- なぞの場所に入ったら：カメラを見やすい向きへ、遊び方を1回だけ ----
    function desked(z) { return paper() && W.dk0.some(function (o) { return o.id.indexOf(z) === 0; }); }   // その場所に 紙の台が まだあるか
    function guide(z) { var s = desked(z) && I.kami && I.kami[z]; return s ? 'オレンジの 台《だい》に とびのって、紙《かみ》の 問題《もんだい》を とこう。' + s : I.guide(z); }
    var told = {}, tipT = 0, wisp = 0;
    function zones() {
      var z = null; Object.keys(I.zones).forEach(function (k) { if (!z && !W.found[k] && I.zones[k].in()) z = k; }); if (z === W.zone) return; W.zone = z; cm.aim = z ? Object.assign({}, I.zones[z].aim, { dist: I.zones[z].aim.dist * (X.w / X.h < 0.8 ? I.zones[z].aim.nar || 1.4 : 1) }) : null; if (I.zone) I.zone(z); tipS = ''; if (!z) { X.tip(''); return; } if (told[z]) return; told[z] = 1; X.tip(guide(z)); tipT = 8; if (X.small) X.later(function () { if (W.zone === z) X.read(); }, 300);
    }
    // 見つからない時の助け：しばらく進んでいないと、いちばん近い たね（か なぞの場所）へ 光の つぶが 飛ぶ
    function helper(dt) { if (W.zone) return; W.idle += dt; if (W.idle < 14) return; wisp -= dt; if (wisp > 0) return; wisp = 1.1; var b = null, d = 1e9; I.ids.forEach(function (k) { if (W.found[k]) return; var sd = W.seeds[k], g = sd && !sd.no && I.puz[k] && k !== 'ishi' ? [sd.x, sd.z] : I.go[k], e = Math.hypot(g[0] - p.x, g[1] - p.z); if (e < d) { d = e; b = g; } }); if (!b || d < 2) return; var x = (b[0] - p.x) / d, z = (b[1] - p.z) / d; for (var i = 0; i < 9; i++) X.dot(p.x + x * (1 + i * 0.35), p.y + 1.1 + Math.sin(i) * 0.12, p.z + z * (1 + i * 0.35), x * 5, 0.5, z * 5, 0.17, i % 2 ? '#ffe14d' : '#ffffff', 0.9, 0); }

    // 古い iPad で 遅い時：mini.js が画面の細かさを下げるのに合わせて、かざりを減らす（low 1〜。遊びに要る物は消さない）
    function dim() { if (!W) return; W.dim.forEach(function (m) { m.visible = !low; }); W.clouds.forEach(function (m) { m.visible = !low; }); water.visible = low < 1 || !!W.room; deep.position.y = low ? SEA : -0.05; }
    // ---------------- 1コマ ----------------
    // カメラと主人公の間に来た木は 消す
    var v1 = new T3.Vector3(), v2 = new T3.Vector3(); function clearView() { v1.set(p.x, p.y + 1, p.z).sub(cam.position); var l = v1.length(); v1.normalize(); W.tr.forEach(function (q) { v2.set(q.x, q.y, q.z).sub(cam.position); var u = v2.dot(v1); q.m.visible = !(u > -q.r && u < l - 0.3 && v2.addScaledVector(v1, -u).length() < q.r) || mode === 'menu'; }); }
    function tick(dt) {
      if (AI && mode === 'play' && W && p && AI.tick(dt, free(dt), ue(), te())) return; if (asking || HY && HY.open) return; t += dt; if (TS) TS.tick(dt); if (W) W.dk0.forEach(function (o) { if (!o.wake && p && Math.hypot(p.x - o.x, p.z - o.z) > 1.15) { o.wake = true; if (o.said) { o.said = 0; X.tip(''); } } o.s.material.opacity = o.wake ? 1 : 0.5; o.s.position.y = 1.9 + (X.still || !o.wake ? 0 : Math.sin(t * 2.6) * 0.14); }); anims(dt); if (tipT > 0 && (tipT -= dt) <= 0) { X.tip(''); tipS = ''; } if (!p) return; if (!low) W.clouds.forEach(function (c, i) { c.position.x += dt * (0.25 + i * 0.05); if (c.position.x > 80) c.position.x = -80; });
      if (mode === 'menu') { cm.at = { x: 0, y: 3.4, z: 0, d: X.w / X.h < 1 ? D.far * 1.4 : D.far }; cm.pitch = 0.5; if (!X.still) cm.yaw += dt * 0.1; W.fl.forEach(function (f) { mv(f, dt); }); if (W.tk) W.tk.tick(dt); H.tick(p, dt, X.still); spin(dt); sparkle(); cm.tick(dt, 0); return; }
      cm.zaim = W.room ? 1 : 0; pad.tick(dt); tk.tick(dt, W.idle); W.fl.forEach(function (f) { mv(f, dt); }); if (dead) bubble(dt); else { var d = cm.dir(pad.x, pad.y), own_ = !W.room && I.tick && I.tick(dt, d, pad); if (own_) atW = pad.act; else if (mode === 'play') strike(dt); pad.slow = !!(cm.aim || W.room); p.dash = pad.slow ? 0 : pad.dash; if (!own_) p.step(dt, d.x, d.z, pad.jump); puff(dt); if (mode === 'play' && !own_ && !dead) alone(); W.sp.forEach(function (s) { if (p.ride === s.b) { p.hop(s.v); s.a = 1; jumped = false; X.tone(260, 0.4, 0.16, 'triangle', 900); } }); if (mode === 'play') Object.keys(W.seeds).forEach(function (k) { var s = W.seeds[k]; if (s && !s.no && s.a > 0.7 && Math.hypot(s.x - p.x, s.z - p.z) < 1.25 && Math.abs(s.y + 0.4 - p.y) < 1.7) take(k); }); }
      if (W.foam && !X.still) foam.m.opacity = 0.86 + Math.sin(t * 1.7) * 0.14;
      W.sp.forEach(function (s) { s.a = Math.max(0, s.a - dt * 2.2); s.m.scale.y = (s.s || 1) * (1 + (X.still ? 0 : Math.sin(s.a * 18) * s.a * 0.5)); });
      if (W.tk) { W.tk.tick(dt, dead); var hu = W.tk.hurt(); H.root.visible = !hu || X.still || Math.floor(hu * 7) % 2 === 0; }
      H.tick(p, dt, X.still); swing(dt); sh.tick(); if (dead) sh.m.visible = false; spin(dt); if (!W.room) sparkle(); if (HY && mode === 'play' && !dead) HY.tick(dt, t); if (mode === 'play' && !W.room) { zones(); helper(dt); if (OM) OM.tick(dt); } cm.tick(dt, pad.x); clearView(); if (mode === 'end' && !X.still && Math.random() < dt * 5) X.burst(p.x + (Math.random() - 0.5) * 8, p.y + 3, p.z + (Math.random() - 0.5) * 8, 5, 4); keepT += dt; if (keepT > 4 && p.on && mode === 'play') { keepT = 0; save(); }
    }
    var keepT = 0;
    // ---- ボタンの攻撃：主人公が くるっと回って、まわりを たたく（向きを合わせなくてよい）。敵は shima_teki.js、つぼ・火・岩は shima_heya.js ----
    var WPN = { k: null, r: 2.2, pw: 1, c: '#ffe9a8' }, atT = 0, atW = false, atU = 0, atM = {}, atR = null, struck = 0;
    function strike(dt) {
      atT = Math.max(0, atT - dt); var on = pad.act && !atW; atW = pad.act; if (!on || atT > 0 || busy || dead) return; var w = HY ? HY.weapon() : WPN; atT = 0.45; atU = 0.0001; W.idle = 0; struck++; X.noise(0.13, 0.13, 1500); X.tone(420, 0.14, 0.07, 'sine', 900);
      if (atR) { sc.remove(atR); } if (!atM.ring) { atM.ring = keep(new T3.RingGeometry(0.72, 1, 30, 1, 0, 4.9)); atM.ring.rotateX(-Math.PI / 2); atM.mat = keep(new T3.MeshBasicMaterial({ transparent: true, opacity: 0.85, side: T3.DoubleSide, depthWrite: false })); } atR = new T3.Mesh(atM.ring, atM.mat); atM.mat.color.set(w.c); atR.r = w.r; sc.add(atR); if (HY && w.k) { if (atM.k !== w.k) { if (atM.w) H.n.remove(atM.w); atM.k = w.k; atM.w = X.mesh(HY.parts[w.k]); atM.w.scale.setScalar(0.52); atM.w.rotation.z = Math.PI / 2; atM.w.position.set(-0.24, 0.36, 0.04); H.n.add(atM.w); } atM.w.visible = true; }
      var n = (W.tk ? W.tk.strike(p, w.r, w.pw) : 0) + (HY ? HY.strike(p, w.r) : 0) + strikeHits(w.r); if (n) X.noise(0.08, 0.2, 700);
    }
    // たたくと何か起きる物（敵のいない世界でも）。島の側は build の中などで A.hit(x, z, 半径, 関数, { y: 高さ（無ければ見ない）, one: true＝いちばん近い1つだけ })。返す物を A.unhit に渡すと 消える
    //  関数は たたかれるたびに来る。何も登録しなくても、木（trees で植えた物。W.tr の ki＝もとの傾き）は ゆれて 葉がまう。葉の色は D.leaf
    function hit(x, z, r, f, o) { var h = Object.assign({ x: x, z: z, r: r, f: f }, o); W.hits.push(h); return h; }
    function unhit(h) { var i = W.hits.indexOf(h); if (i >= 0) W.hits.splice(i, 1); }
    function strikeHits(r) {
      var n = 0, used = 0; W.hits.filter(function (h) { return Math.hypot(h.x - p.x, h.z - p.z) < r + h.r - 0.25 && (h.y == null || Math.abs(h.y - p.y) < 2.6); }).sort(function (a, b) { return Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z); }).forEach(function (h) { if (h.one && used) return; if (h.one) used = 1; n++; h.f(h); });
      if (!W.room) W.tr.forEach(function (q) { if (q.ki == null || q.sk || Math.hypot(q.x - p.x, q.z - p.z) > r + 0.6 || Math.abs(q.y - p.y) > 5) return; q.sk = 1; n++; var z = q.ki; anim(0.6, function (u) { q.m.rotation.z = z + (X.still ? 0 : Math.sin(u * 22) * 0.07 * (1 - u)); if (u >= 1) q.m.rotation.z = z; }, function () { q.sk = 0; }); X.noise(0.16, 0.09, 3200); for (var i = 0; i < 9; i++) X.dot(q.x + (Math.random() - 0.5) * 2, q.y + 0.6 + Math.random(), q.z + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 1.5, 0.6, (Math.random() - 0.5) * 1.5, 0.17, i % 3 ? D.leaf || '#7ccf6a' : '#fff3a0', 1.1, 2.4); });
      return n;
    }
    // 走っている時の 砂けむり
    var pfT = 0; function puff(dt) { if (!p.dash || !p.on || p.speed < 7 || low > 1) return; pfT -= dt; if (pfT > 0) return; pfT = X.still ? 0.3 : 0.075; X.dot(p.x - p.vx * 0.05 + (Math.random() - 0.5) * 0.4, p.y + 0.12, p.z - p.vz * 0.05 + (Math.random() - 0.5) * 0.4, -p.vx * 0.12, 0.9, -p.vz * 0.12, 0.24, '#fff6dc', 0.4, 0); }
    function swing(dt) { if (!atU) return; atU += dt / 0.32; var u = Math.min(1, atU); if (!X.still) H.n.rotation.y = u * 6.283; if (H.q.armR) H.q.armR.rotation.z = -1.45 * Math.sin(u * Math.PI); if (H.q.armL) H.q.armL.rotation.z = 1.2 * Math.sin(u * Math.PI); atR.position.set(p.x, p.y + 0.75, p.z); atR.scale.setScalar(atR.r * (0.55 + 0.45 * u)); atR.rotation.y = X.still ? 0 : u * 7; atM.mat.opacity = 0.85 * (1 - u * u); if (u >= 1) { atU = 0; H.n.rotation.y = 0; sc.remove(atR); atR = null; if (atM.w) atM.w.visible = false; } }
    function spin(dt) { Object.keys(W.seeds).forEach(function (k) { var s = W.seeds[k]; s.a = Math.min(1, s.a + dt * 1.6); s.m.rotation.y += dt * 1.8; s.m.position.y = 0.25 + (X.still ? 0 : Math.sin(t * 2.2) * 0.12) + Math.sin(s.a * Math.PI) * 1.4; if (!X.still && Math.random() < dt * 2.4) X.dot(s.x + (Math.random() - 0.5) * 1.2, s.y + 0.6 + Math.random(), s.z + (Math.random() - 0.5) * 1.2, 0, 1.2, 0, 0.1, '#fff3a0', 0.8, 0); }); if (I.spin && !W.room) I.spin(dt, t); }

    // 島の側に渡す道具
    var A = { X: X, P: a.slice(1), S: S, seedPart: null, get W() { return W; }, get p() { return p; }, get cm() { return cm; }, tk: tk, toi: toi, get busy() { return busy; }, set busy(v) { busy = v; }, get mode() { return mode; }, get t() { return t; }, get low() { return low; }, get tipOn() { return tipT > 0; }, SEA: SEA, GHOST: GHOST, get: get, set: set, top: top, cube: cube, grass: grass, ground: ground, trees: trees, wall: wall, clouds: clouds, at: at, lots: lots, tm: tm, keep: keep, tag: tag, gone: gone, yuka: yuka, get paper() { return paper(); }, desk: desk, kami: kami, guide: guide, canvas: canvas, tex: tex, face: face, quad: quad, join: join, FONT: FONT, plate: plate, seed: seed, take: take, lift: lift, spring: spring, stars: stars, fmt: fmt, wrong: wrong, anim: anim, hit: hit, unhit: unhit, save: save, tip: function (s, sec, q) { X.tip(s); tipT = sec || 6; tipS = s; if (q === true || !X.small && q !== 'yomu') return; var w = W; X.later(function () { if (W === w && tipS === s) X.read(); }, 250); } };   // 5・6さいには 声でも言う。q＝true は だまる、'yomu' は だれにでも言う
    A.land = land; var I = D.isle(A); A.seedPart = A.seedPart || a[1].seed; var OM = root.Omoi ? root.Omoi.make(A, I, D.id) : null; I.town = I.town || D.town; if (HE && D.town) HY = root.ShimaHeya.make(A, I, HE, H, { id: D.id, boss: D.boss, into: into, outof: outof, light: light, start: started, pad: D.pad ? D.pad(a) : a[1].pad, foes: function (q) { return TK ? root.ShimaTeki.make(A, q, TK) : null; } });

    // ---------------- 流れ ----------------
    function save() { if (mode === 'play' && W && p) { var s = p.safe || p; X.mark({ q: W.q, found: W.found, miss: W.miss, at: W.room ? W.door : [s.x, s.y + 0.05, s.z, p.yaw] }); } }   // 家の中で閉じたら、つづきは ドアの前から
    var tipS = ''; function say() { if (tipT > 0 && tipS) return tipS; if (W && W.room && HY) return HY.say(); if (I.say && W) return I.say(); return W && W.zone ? guide(W.zone) : 'ひかる たねを 8つ さがそう。いま ' + (W ? count() : 0) + 'こ。'; }
    function play() {
      var re = X.re; X.re = null; X.begin(S, 0); log = X.log = re ? re.log : []; told = {}; an = []; busy = false; dead = 0; world(re); mode = 'play'; tipS = ''; tipT = 1.7; cm.at = null; cm.pitch = 0.44; if (cm.zoom() !== 1) cm.base(); cm.snap(0); H.root.visible = true; pad.show(true); X.bgm(root.Bgm && root.Bgm.LOOP && root.Bgm.LOOP.mini ? 'mini' : 'field'); hud(); save();
      if (count() >= I.ids.length) { X.later(finish, 1200); return; }   // 8つ目を取った すぐ後に閉じた時
      X.msg(re ? 'つづきから！' : D.go, 'ok dg', 1.4); X.later(function () { if (mode === 'play' && !W.zone) { A.tip(D.intro || '左《ひだり》で 歩《ある》く。右《みぎ》の オレンジで ジャンプ。光《ひか》る たねを 8つ さがそう', 8, X.small); } }, 1500);
    }
    async function finish() {
      if (mode !== 'play') return; if (asking || AI && AI.on) return void X.later(finish, 300); if (HY) { if (X.$('.he-p')) X.off(); HY.drop(); } mode = 'end'; X.tip(''); X.$('.mi-ps').style.display = 'none'; pad.show(false); X.bgm('win'); H.joy = 99; var kn = D.id === 'shima' && root.Tsuna && root.Tsuna.did('ki'); X.msg('ぜんぶ みつけた！', 'big', 2.4); if (kn) X.later(function () { X.msg('世界樹《せかいじゅ》の めが 出《で》た！<small>種《たね》が 風《かぜ》に のって、よその 世界《せかい》へ 飛《と》んでいく</small>', 'ok dg', 3); }, 1500); cm.aim = { force: 1, yaw: p.yaw + Math.PI, pitch: 0.2, dist: 5.5 }; await X.wait(kn ? 5000 : 3000); var om = OM ? await OM.quiz() : { ok: 0, n: 0 };
      var ok = log.filter(function (x) { return x.ok; }).length, pz = log.filter(function (x) { return I.puz[x.q.k]; }), h = '<div class="bw-res"><div><span>' + F('見《み》つけた たね') + '</span><b>8</b></div><div><span>' + F('一度《いちど》も まちがえずに とけた なぞ') + '</span><b>' + pz.filter(function (x) { return x.ok; }).length + ' / ' + Object.keys(I.puz).length + '</b></div>' + (om.n ? '<div><span>' + F('おもいだせた クイズ') + '</span><b>' + om.ok + ' / ' + om.n + '</b></div>' : '') + (W.tk && W.tk.count() ? '<div><span>たおした モンスター</span><b>' + W.tk.count() + ' / ' + W.tk.all + '</b></div>' : '') + '</div><p>' + F('もう一度《いちど》 遊《あそ》ぶと、なぞが かわるよ') + '</p>';
      if (await X.result(D.good, h, { game: D.id, lv: S.lv, score: ok, right: ok + om.ok, total: 8 + om.n, log: log })) start();
    }
    async function start() { mode = 'menu'; if (pad) pad.show(false); an = []; busy = false; dead = 0; X.sky(D.sky[0], D.sky[1], D.sky[1]); sc.fog = new T3.Fog(D.sky[1], 45, 230); world(null); H.joy = 0; X.bgm('town'); await X.menu(D.name, D.lead || '歩《ある》いて、とんで、光《ひか》る たねを 8つ さがそう。<br>落《お》ちても だいじょうぶ。時間《じかん》も 気《き》にしなくて いいよ。', [], S); play(); }
    X.el.classList.add('mi-sm'); var ob = X.opt.status ? X.opt.status(X.el, { mini: 1 }) : null; pad = K.pad(X.el, { on: function () { return mode === 'play' && !asking && !(AI && AI.on) && !(HY && HY.open) && !X.$('.mi-ov'); }, act: true, run: true, eye: function () { cm.behind(); X.tone(520, 0.07, 0.06, 'sine', 700); }, turn: function (x, y) { cm.turn(x, y); }, zoom: function () { return cm; }, onHiki: function () { if (mode !== 'play' || W.zone || tipT > 0) return false; A.tip('2本《ほん》の 指《ゆび》を 近《ちか》づけると、遠《とお》くまで 見《み》えるよ', 6, 'yomu'); }, onLook: function () { if (mode === 'play' && !W.zone) A.tip('右《みぎ》がわを 指《ゆび》で なでると、まわりが 見《み》えるよ', 6, 'yomu'); } }); pad.el.style.zIndex = 0; pad.show(false);
    function size() { cam.fov = X.w / X.h < 0.8 ? 68 : 54; cam.updateProjectionMatrix(); } size();
    // 5・6さい の指の手本：はじめに 歩き方、つぎに 跳び方。なぞの板の上で 手が止まったら もう一度 跳び方
    var walked = 0, leapt = false;
    function hand() {
      if (!X.small || mode !== 'play' || dead || busy) return null; if (I.hand && walked >= 25) { var ih = I.hand(); if (ih !== undefined) return ih; } if (p.speed > 1) walked++; if (jumped) leapt = true; if (walked < 25) { if (pad.dp) return { k: 'walk', el: pad.el.querySelector('.ar-s [data-d=u]'), say: 'やじるしを おしつづけると 歩《ある》くよ' }; var r = pad.el.querySelector('.ar-s').getBoundingClientRect(), c = pad.el.getBoundingClientRect(), x = r.left - c.left + r.width / 2, y = r.top - c.top + r.height / 2; return { k: 'walk', path: [[x, y], [x, y - r.height * 0.6]], say: 'ここを 指《ゆび》で うごかすと 歩《ある》くよ' }; }
      if (!struck && W.tk && W.tk.near() && pad.el.querySelector('.ar-a')) return { k: 'atk', el: pad.el.querySelector('.ar-a'), say: '青《あお》い ボタンで たたこう' }; return !leapt || W.zone && p.speed < 0.5 ? { k: 'jump', el: pad.el.querySelector('.ar-j'), late: leapt, say: 'オレンジを おすと ジャンプ' } : null;
    }
    return { start: start, guide: hand, tick: tick, S: S, size: size, low: function (n) { low = n; dim(); }, say: say, btn: function () {}, mode: function () { return mode; }, part: function (l) { return l.filter(function (x) { return x.ok; }).length; }, get p() { return p; }, get W() { return W; }, get cm() { return cm; }, pad: pad, solid: solid, top: top, get I() { return I; }, get om() { return OM; }, get HY() { return HY; }, get HY() { return HY; }, get low_() { return low; },
      end: function () { ended = true; if (AI) AI.end(); if (ob) ob.off(); if (HY) { HY.close(); light(null); } if (I.end) I.end(); sc.fog = null; pad.close(); if (sh) sh.close(); X.el.classList.remove('mi-sm'); if (W && W.tk) W.tk.close(); if (W) W.g.traverse(function (m) { if (m.userData.g) m.geometry.dispose(); }); if (W) W.tx.forEach(function (o) { o.dispose(); }); if (W) W.yuk.forEach(function (m) { m.free(); }); own.forEach(function (o) { o.dispose(); }); } };
  };
})(window);
