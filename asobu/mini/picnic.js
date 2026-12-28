// あつめて ピクニック：1〜4人が 同じ広場で 同時に動く。自分の色の食べ物を集めて 注文の数をつくり、しき物へ運ぶ。勝ち負けは無く、みんなで お弁当を完成させる。数は picnic_core.js
(function (root) {
  'use strict';
  var FOOD = ['apple', 'mikan', 'onigiri', 'pan', 'cheese', 'cake'], MON = ['grass', 'ice', 'ghost'], FONT = '"Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif';
  root.Mini.add('picnic', async function (X) {
    var T3 = X.T3, C = root.PicnicCore, F = X.F, sc = X.scene, cam = X.cam, art = X.opt.art || {}, COL = X.COL;
    var a = await Promise.all([X.load('picnic'), X.load('../race/m/props.glb')].concat(MON.map(function (n) { return X.load('../race/m/' + n + '.glb'); }))), P = a[0], R = a[1], S = X.team({}), mode = 'menu', t = 0, own = [], log = [], net = null;   // net＝iPad を持ちよって遊ぶ時 { H 部屋, ids 番号の並び, me 自分は何番目, lv 1人ずつの学年 }
    function mine(p) { return !net || p.i === net.me; }
    function lvOf(i) { return net ? net.lv[i] : X.lv(S, i); }
    function keep(o) { own.push(o); return o; }
    function at(m, x, y, z, r, s) { m.position.set(x, y, z); if (r) m.rotation.y = r; if (s) m.scale.setScalar(s); return m; }
    var colM = COL.map(function (c) { var m = keep(X.mat.clone()); m.color.set(c); return m; }), flat = COL.map(function (c) { return keep(new T3.MeshBasicMaterial({ color: c })); });

    // ---- 広場：画面の形に合わせて 横長・縦長を変える ----
    var W = 24, D = 14, MI = 0, Wd = null, old0 = -1, land = null, seaM = keep(new T3.MeshBasicMaterial({ color: '#46b8ea' })), sea = at(new T3.Mesh(keep(new T3.PlaneGeometry(500, 500)), seaM), 0, -1.6, 0); sea.rotation.x = -Math.PI / 2; sc.add(sea);
    // 面：床の色 [市松の2色, おくの1段]。すべる＝こおり、ころがる物＝すいか・ビーチボール・雪玉・かぼちゃ
    var TC = [['#8fdc78', '#a3e68a', '#7fd06a'], ['#ffe3a2', '#ffedbd', '#f5d48a'], ['#c3e4ff', '#dcf0ff', '#f4faff'], ['#76b08f', '#84bd9b', '#62a082']];
    var yus = [X.yuka(6.6), X.yuka(6.6)]; sc.add(yus[0], yus[1]);   // シートの左右の 草に 書いた「すること」
    async function men(m, i) {
      Wd = await root.Men.set(X, m, {}, [], 18); MI = i; seaM.color.set(Wd ? Wd.sea : '#46b8ea'); ground();
      mel.children.slice().forEach(function (c) { mel.remove(c); }); var h = i === 1 ? X.mesh(Wd.P.roller) : i === 2 ? new T3.Mesh(ballG, ballM) : i === 3 ? X.mesh(Wd.P.kabocha) : null; if (!h) return mel.add(mel0);
      var g = new T3.Group(), b, s; g.add(h); b = new T3.Box3().setFromObject(g); s = 2 / Math.max(b.max.x - b.min.x, b.max.y - b.min.y); g.scale.setScalar(s); g.position.set(-(b.min.x + b.max.x) / 2 * s, -(b.min.y + b.max.y) / 2 * s, -(b.min.z + b.max.z) / 2 * s); mel.add(g);
    }
    var ballG = keep(new T3.IcosahedronGeometry(1, 1)), ballM = keep(new T3.MeshLambertMaterial({ color: '#ffffff', flatShading: true }));
    function yp() { var tall = W < 20; yus[1].scale.setScalar(tall ? 0.001 : 1); if (tall) yus[0].put(0, 0.04, -D / 2 + 4); else yus.forEach(function (m, i) { m.position.set((i ? 1 : -1) * (W / 2 - 4), 0.04, D / 2 - 2.6); }); }
    function ground() {
      var w = X.w / Math.max(1, X.h) < 0.95 ? 14 : 24, d = w === 14 ? 22 : X.h < 480 ? 12 : X.w / X.h < 1.5 ? 16 : 14; if (land && w === W && d === D && old0 === MI) return false; old0 = MI; W = w; D = d; if (land) { sc.remove(land); land.traverse(function (o) { if (o.isInstancedMesh) o.dispose(); }); } land = new T3.Group(); yp();
      var tl = [], ed = [], fl = [], x, z; for (x = -W / 2 + 1; x < W / 2; x += 2) for (z = -D / 2 + 1; z < D / 2; z += 2) { tl.push([x, 0, z]); if (z > D / 2 - 2 || Math.abs(x) > W / 2 - 2) ed.push([x, 0, z, z > D / 2 - 2 ? 0 : x > 0 ? Math.PI / 2 : -Math.PI / 2]); }
      var im = X.many(P.tile, tl), c = new T3.Color(); tl.forEach(function (v, i) { im.setColorAt(i, c.set(((v[0] + v[2]) / 2 & 1) ? TC[MI][0] : TC[MI][1])); }); var eg = X.many(P.edge, ed); land.add(im, eg); if (Wd) root.Men.tint(X, eg, { any: Wd.side });
      for (x = 0; x < 26; x++) fl.push([(x * 7.31 % 1 + (x * 5 % 13) / 13) % 1 * (W - 1.4) - W / 2 + 0.7, 0, (x * 11 % 26) / 26 * (D - 1.4) - D / 2 + 0.7, x, 0.8 + x % 3 * 0.15]); if (!Wd) land.add(X.many(P.flower, fl));
      var back = [], bush = []; for (x = -W / 2 + 0.2; x <= W / 2; x += 3.3) back.push([x, -0.2, -D / 2 - 1.3 - Math.abs(Math.sin(x * 3)) * 0.8, x, 0.95 + Math.abs(Math.cos(x * 5)) * 0.3]); for (x = -W / 2 + 1.8; x <= W / 2; x += 3.3) bush.push([x, -0.2, -D / 2 - 0.9, x, 0.9]); if (!Wd) land.add(X.many(R.tree, back), X.many(R.bush, bush)); else { var o = { big: [], mid: [], low: [] }; back.forEach(function (v, i) { if (i % 4 === 1) o.big.push([v[0], -0.2, v[2] - 1, 0, 0.8]); else o.mid.push([v[0], -0.2, v[2], v[3], 0.8]); }); bush.forEach(function (v, i) { if (i % 2) o.low.push([v[0], -0.2, v[2] + 0.3, i, 0.8]); }); land.add(root.Men.deco(X, Wd.P, Wd, o)); } var hill = []; for (x = -W / 2 + 1; x < W / 2; x += 2) hill.push([x, -0.1, -D / 2 - 1], [x, -0.1, -D / 2 - 3]); var h = X.many(P.tile, hill); hill.forEach(function (v, i) { h.setColorAt(i, c.set(TC[MI][2])); }); land.add(h); if (!Wd) land.add(at(X.mesh(P.mush), -W / 2 + 1, 0, -D / 2 - 0.6), at(X.mesh(P.mush), W / 2 - 1.2, 0, -D / 2 - 0.7, 1, 1.2)); sc.add(land); return true;
    }
    var v3 = new T3.Vector3(), wpp = 0.03, fitted = '';
    // カメラ：広場のはしまで 必ず入るように、離れる長さと 見る所を決める
    function camera() {
      var n = pl.length, key = X.w + 'x' + X.h + W + mode + n; if (key === fitted) return; fitted = key; cam.fov = 32; cam.updateProjectionMatrix(); var low = X.h < 480, side = low && n > 2 && mode === 'play' ? 214 : 10, pr = low ? 74 : 10, top = low ? 14 : W === 14 && n > 2 ? 128 : 76, bot = 12, an = (X.w / X.h < 0.95 ? 60 : 54) * Math.PI / 180, d = 20, cz = 0, cx = 0, i, b;
      function box() { cam.position.set(cx, Math.sin(an) * d, cz + Math.cos(an) * d); cam.lookAt(cx, 0, cz); cam.updateMatrixWorld(); var o = [1e9, -1e9, 1e9, -1e9]; [[-1, 0.9, -1], [1, 0.9, -1], [-1, 0, 1], [1, 0, 1]].forEach(function (q) { v3.set(q[0] * W / 2, q[1], q[2] * D / 2).project(cam); var x = (v3.x + 1) / 2 * X.w, y = (1 - v3.y) / 2 * X.h; o = [Math.min(o[0], x), Math.max(o[1], x), Math.min(o[2], y), Math.max(o[3], y)]; }); return o; }
      for (i = 0; i < 60; i++) { b = box(); var k = Math.max((b[1] - b[0]) / (X.w - side - pr), (b[3] - b[2]) / (X.h - top - bot)); wpp = 2 * Math.tan(cam.fov * Math.PI / 360) * d / X.h; cx += ((b[0] + b[1]) / 2 - (side + X.w - pr) / 2) * wpp; cz += ((b[2] + b[3]) / 2 - (top + X.h - bot) / 2) * wpp / Math.sin(an); d *= 1 + (k - 1) * 0.6; }
      box(); pl.forEach(function (p) { if (p.lab) p.lab.k = ''; p.items.forEach(function (q) { if (q.tag) fit(q.tag); }); });
    }

    // ---- 数の札 ----
    function paint(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; f(g); var tx = new T3.CanvasTexture(c); tx.colorSpace = T3.SRGBColorSpace; return tx; }
    function sprite(tx, w, h, px) { var s = new T3.Sprite(new T3.SpriteMaterial({ map: tx, transparent: true, depthTest: false, fog: false })); s.renderOrder = 9; s.px = px; s.r = w / h; fit(s); return s; }
    function fit(s) { var q = Math.max(s.px * (X.w < 620 || X.h < 480 ? 0.72 : 1) * wpp, s.min || 0); s.scale.set(q * s.r, q, 1); }
    function gone(s) { if (!s) return; if (s.parent) s.parent.remove(s); s.material.map.dispose(); s.material.dispose(); }
    var MEAS = document.createElement('canvas').getContext('2d'); function wide(s, f) { MEAS.font = f; return MEAS.measureText(s).width; }
    function numTag(v, i) { var s = String(v), f = '900 66px ' + FONT, w = Math.max(88, wide(s, f) + 34), tx = paint(w, 88, function (g) { g.fillStyle = '#fff'; g.strokeStyle = COL[i]; g.lineWidth = 9; g.beginPath(); if (g.roundRect) g.roundRect(5, 5, w - 10, 78, 34); else g.rect(5, 5, w - 10, 78); g.fill(); g.stroke(); g.font = f; g.fillStyle = '#2b2340'; g.fillText(s, w / 2, 48); }), q = sprite(tx, w, 88, 36); q.min = 0.95; fit(q); return q; }
    // 注文の札：つくる数と、集めた物。合計は出さない（自分で考える所）
    function label(p, note) {
      var o = p.o, low = o && o.k === 'cnt', sub = '', big, i, ng = note && note.ng; if (p.done) { big = 'できた！'; } else if (note) big = note.s; else if (!o) big = ''; else { big = o.t + (low ? 'こ' : ''); if (!low) { var l = p.bag.map(function (q) { return q.v; }); while (l.length < o.need) l.push('□'); sub = l.join(o.k === 'mul' ? '×' : '＋'); } }
      var k = big + '|' + sub + '|' + (low ? p.bag.length + p.miss : '') + !!note; if (p.lab && p.lab.k === k) return; if (p.lab) gone(p.lab); p.lab = null; if (!big) return;
      var f1 = '900 92px ' + FONT, f2 = '900 58px ' + FONT, n = low && !p.done && !(note && !note.ng) ? Math.max(o.t, p.miss ? p.bag.length : 0) : 0, w = Math.max(150, wide(big, f1) + 60, sub ? wide(sub, f2) + 60 : 0, n * 58 + 50), h = sub || n ? 206 : 128, tx = paint(w, h, function (g) {
        g.fillStyle = ng ? '#fff' : note || p.done ? '#ffe14d' : '#fffaf0'; g.strokeStyle = COL[p.i]; g.lineWidth = 12; g.beginPath(); if (g.roundRect) g.roundRect(7, 7, w - 14, h - 14, 30); else g.rect(7, 7, w - 14, h - 14); g.fill(); g.stroke(); g.font = f1; g.fillStyle = '#2b2340'; g.fillText(big, w / 2, 68); if (sub) { g.font = f2; g.fillStyle = '#7a6a55'; g.fillText(sub, w / 2, 152); }
        for (i = 0; i < n; i++) { g.beginPath(); g.arc(w / 2 + (i - (n - 1) / 2) * 58, 152, 22, 0, 7); g.fillStyle = p.miss && i < p.bag.length ? '#ff5a52' : '#fff'; g.fill(); g.lineWidth = 6; g.strokeStyle = i < o.t ? '#ff5a52' : '#8a8fa5'; if (i >= o.t) { g.fillStyle = '#8a8fa5'; g.fill(); } g.stroke(); }
      }), s = p.lab = sprite(tx, w, h, sub || n ? 84 : 54); s.k = k; s.min = sub || n ? 2.1 : 1.4; fit(s); sc.add(s);
    }

    // ---- 子どもと仲間・しき物 ----
    var pics = await Promise.all([X.pic(art.idle, 2.5), X.pic(art.joy || art.idle, 2.5)]), pl = [], ringG = keep(new T3.RingGeometry(0.72, 0.95, 28)), padG = keep(new T3.CircleGeometry(0.86, 24));
    var bodies = [0, 1, 2, 3].map(function (i) {
      var g = new T3.Group(), n = new T3.Group(), sh = X.shadow(1.9, 1.5), rg = new T3.Mesh(ringG, flat[i]); keep(sh.geometry); sh.position.y = 0.03; rg.rotation.x = -Math.PI / 2; rg.position.y = 0.04; g.add(sh, rg, n);
      if (!i && pics[0]) pics.forEach(function (p) { if (p) n.add(p); }); else { var l = a[2 + (i ? i - 1 : 0)], m = X.mesh(l.far || l.sit), b = new T3.Box3().setFromObject(m), s = 1.9 / Math.max(0.1, b.max.y - b.min.y); m.scale.setScalar(s); m.position.y = -b.min.y * s; n.add(m); }
      var no = sprite(paint(72, 72, function (q) { q.beginPath(); q.arc(36, 36, 31, 0, 7); q.fillStyle = COL[i]; q.fill(); q.lineWidth = 7; q.strokeStyle = '#fff'; q.stroke(); q.font = '900 44px ' + FONT; q.fillStyle = '#fff'; q.fillText(i + 1, 36, 39); }), 72, 72, 26); no.position.set(0, i ? 2.35 : 2.85, 0); g.add(no);
      var mt = new T3.Group(); mt.add(X.mesh(P.mat, colM[i]), X.mesh(P.rim), at(X.mesh(P.basket), -1.15, 0.1, -0.5, 0, 1.05)); var got = new T3.Group(); mt.add(got); var aw = sprite(paint(110, 130, function (q) { q.beginPath(); q.moveTo(35, 10); q.lineTo(75, 10); q.lineTo(75, 62); q.lineTo(102, 62); q.lineTo(55, 120); q.lineTo(8, 62); q.lineTo(35, 62); q.closePath(); q.fillStyle = '#ffe14d'; q.fill(); q.lineWidth = 10; q.strokeStyle = COL[i]; q.stroke(); }), 110, 130, 60); aw.min = 1.7; aw.visible = false; sc.add(g, mt, aw); return { aw: aw, g: g, n: n, no: no, mat: mt, got: got };
    });
    function homes(n) { var x = W / 2 - 2.6, z = D / 2 - 2; return n === 1 ? [[0, z]] : n === 2 ? [[-x, z], [x, z]] : [[-x, z], [x, z], [-x, -z + 0.5], [x, -z + 0.5]]; }
    // 1人1台の時は、主人公の絵を自分の体に付けかえ、頭の上に矢印を出す（字が読めなくても、どれが自分か分かるように）
    var hero = 0, you = sprite(paint(84, 64, function (q) { q.beginPath(); q.moveTo(8, 8); q.lineTo(76, 8); q.lineTo(42, 56); q.closePath(); q.lineJoin = 'round'; q.fillStyle = '#ffe14d'; q.fill(); q.lineWidth = 9; q.strokeStyle = '#4a3a2a'; q.stroke(); }), 84, 64, 24); you.position.y = 3.7; you.visible = false;
    function swap(k) { if (!k) return; var a = bodies[0].n, b = bodies[k].n, x = a.children.slice(), y = b.children.slice(); x.forEach(function (c) { b.add(c); }); y.forEach(function (c) { a.add(c); }); }
    function dress(k) { if (k !== hero) { swap(hero); swap(k); hero = k; bodies.forEach(function (b, i) { b.no.position.y = i === k ? 2.85 : 2.35; b.n.rotation.y = 0; }); } you.visible = !!net; bodies[k].g.add(you); }
    function mk(i, h) { bodies[i].mat.position.set(h[0], 0, h[1]); return { i: i, b: bodies[i], hx: h[0], hz: h[1], x: h[0] + 0.9, z: h[1] + 0.5, vx: 0, vz: 0, dir: 0, y: 0, vy: 0, spin: 0, no: 0, miss: 0, o: null, bag: [], items: [], tr: [], tgt: null, drag: null, stay: 0, home: false, busy: false, done: false, lab: null }; }
    function seats(n) { return homes(net ? 4 : n); }   // 1人1台の時は、あとから来る子の しき物の場所を はじめから空けておく
    function setup(n) {
      dress(net ? net.me : 0);
      pl.forEach(function (p) { wipe(p); gone(p.lab); }); pl = []; bodies.forEach(function (b, i) { b.g.visible = b.mat.visible = i < n; b.aw.visible = false; b.no.visible = n > 1; b.got.children.slice().forEach(function (c) { b.got.remove(c); }); });
      seats(n).slice(0, n).forEach(function (h, i) { pl.push(mk(i, h)); });
    }
    function wipe(p) { p.items.forEach(function (q) { sc.remove(q.g); gone(q.tag); }); p.items = []; p.bag = []; }
    function inHome(p, x, z, k) { return Math.abs(x - p.hx) < 2.2 + (k || 0) && Math.abs(z - p.hz) < 1.6 + (k || 0); }

    // ---- 食べ物を置く：手がぶつからないように、画面を指で使う時は 自分のしき物の近くへ ----
    function spots(p, n) {
      var out = [], all = [], hs = seats(pl.length).map(function (h) { return { hx: h[0], hz: h[1] }; }), near = !net && pl.length > 1 && (X.pads || []).length < pl.length, i, g; pl.forEach(function (q) { q.items.forEach(function (o) { all.push([o.x, o.z]); }); });
      for (g = 2.3; out.length < n && g > 0.9; g -= 0.12) for (i = 0; i < 60 && out.length < n; i++) {
        var x = (Math.random() - 0.5) * (W - 2.4), z = (Math.random() - 0.5) * (D - 2.6) + 0.2; if (near && x * p.hx < 0 && g > 1.2) continue; if (near && pl.some(function (q) { return q !== p && q.hx * p.hx > 0; }) && (z - 0.2) * p.hz < 0 && g > 1.2) continue;
        if (hs.some(function (q) { return inHome(q, x, z, 0.8) || q.hz > 0 && Math.abs(x - q.hx - 0.4) < 2.5 && z < q.hz && z > q.hz - 5.2; }) || yus.some(function (m, j) { return !(j && W < 20) && Math.abs(x - m.position.x) < 4.1 && Math.abs(z - m.position.z) < 2.1; }) || all.concat(out).some(function (s) { return Math.hypot(s[0] - x, s[1] - z) < g; })) continue; out.push([x, z]);
      }
      while (out.length < n) out.push([(Math.random() - 0.5) * (W - 3), (Math.random() - 0.5) * 3]); return out;
    }
    function serve(p, o, pos) {
      wipe(p); p.o = o; var c = o.k === 'cnt', kind = (p.no * 5 + p.i * 2) % 6, ps = pos && Math.abs(pos[0][0]) < W / 2 - 0.5 && pos.every(function (q) { return Math.abs(q[0]) < W / 2 - 0.5 && Math.abs(q[1]) < D / 2 - 0.5; }) ? pos : spots(p, o.v.length);
      o.v.forEach(function (v, k) { var g = new T3.Group(), m = X.mesh(P[FOOD[c ? kind : (kind + k) % 6]]), d = new T3.Mesh(padG, flat[p.i]); d.rotation.x = -Math.PI / 2; d.position.y = 0.03; m.scale.setScalar(1.12); g.add(d, m); var q = { p: p, k: k, v: v, x: ps[k][0], z: ps[k][1], g: g, m: m, d: d, on: 'field', age: X.still ? 9 : -k * 0.07, cool: false, tag: c ? null : numTag(v, p.i) }; if (q.tag) sc.add(q.tag); g.position.set(q.x, 0, q.z); sc.add(g); p.items.push(q); });
      label(p);
    }
    function pos(p) { return p.items.map(function (q) { return [Math.round(q.x * 10) / 10, Math.round(q.z * 10) / 10]; }); }

    // ---- ひろう・もどす・とどける ----
    function take(p, q) { if (!p.busy && !p.done && p.o.k === 'cnt' && p.miss > 1 && p.bag.length >= p.o.t) { hop(p); p.stay = 0; q.cool = true; X.tone(300, 0.15, 0.1, 'triangle', 220); return false; } if (p.busy || p.done || q.on !== 'field' || p.o.k !== 'cnt' && p.bag.length >= p.o.need) { if (!p.busy && q.on === 'field' && !p.told) { p.told = 1; if (mine(p)) X.tip('自分《じぶん》の しき物《もの》へ もどって、わたしてみよう。1つ 返《かえ》す時《とき》は、自分《じぶん》を タッチ（Bボタン）'); hush(7); } return false; } q.on = 'bag'; q.cool = true; p.bag.push(q); p.stay = 0; X.tone(560 + p.bag.length * 90, 0.12, 0.12, 'triangle', 900 + p.bag.length * 90); label(p); return true; }
    function back(p, q) { var i = p.bag.indexOf(q); if (i >= 0) p.bag.splice(i, 1); q.on = 'fly'; q.fly = { u: 0, x: q.g.position.x, y: q.g.position.y, z: q.g.position.z, tx: q.x, tz: q.z, ty: 0, end: function () { q.on = 'field'; q.cool = true; } }; }
    function drop(p) { if (p.busy || p.done || !p.bag.length) return; back(p, p.bag[p.bag.length - 1]); X.tone(360, 0.12, 0.1, 'triangle', 240); label(p); }
    function hop(p) { if (p.y <= 0 && p.spin <= 0) { p.vy = 7; X.tone(420, 0.12, 0.07, 'sine', 700); } }
    async function give(p) {
      if (p.busy || p.done || !p.o) return; if (!p.bag.length) return; if (p.o.k === 'cnt' && p.bag.length < p.o.t) { p.early = (p.early || 0) + 1; p.stay = 0; X.tone(330, 0.12, 0.1, 'triangle', 392); label(p, { s: 'まだ あるよ', ng: true }); X.later(function () { if (!p.busy) label(p); }, 1100); return; } if (p.o.k !== 'cnt' && p.bag.length < p.o.need) { if (!p.few) { p.few = 1; X.tip('食《た》べ物《もの》を ' + p.o.need + 'つ あつめてから わたそう'); hush(5); } return; }
      p.busy = true; p.tgt = null; if (net && mine(p)) net.H.send({ k: 'g', l: p.bag.map(function (q) { return q.k; }), no: p.no }); var l = p.bag.slice(), r = C.judge(p.o, l.map(function (q) { return q.k; })); p.bag = [];
      for (var i = 0; i < l.length; i++) { fly(l[i], p.hx - 1.15, 1.1, p.hz - 0.5); await X.wait(X.still ? 60 : 200); } await X.wait(X.still ? 100 : 380);
      if (!p.miss && mine(p)) log.push({ q: X.mine({ k: p.o.k, z: p.no }, net ? 0 : p.i), ok: r.ok && !(p.early > 1) }); label(p, { s: p.o.k === 'cnt' && !r.ok ? r.text + ' おおい' : r.text, ng: !r.ok });
      if (r.ok) {
        X.snd('friend'); X.burst(p.hx, 1.4, p.hz, 22, 4.5); p.joy = 1.6; l.forEach(function (q) { q.g.visible = false; }); dish(p, p.no); p.no++; if (!mine(p)) { await X.wait(1500); p.busy = false; if (p.nx) state(p, p.nx); return; } p.miss = p.early = 0; p.prev = p.o; p.o = p.no < C.ORDERS ? C.make(lvOf(p.i), p.no, p.prev) : null; hud(); save(); await X.wait(1500);
        if (p.no >= C.ORDERS) { p.done = true; p.busy = false; wipe(p); label(p); save(); tell(p); if (over()) return finish(); X.msg('<i class="mi-no" style="--c:' + COL[p.i] + '">' + (p.i + 1) + '</i> ぜんぶ できた！<small>しゃぼん玉《だま》で あそぼう</small>', 'ok dg', 2.2); return; }
        serve(p, p.o); p.busy = false; save(); tell(p);
      } else { X.snd('put'); p.miss++; if (mine(p)) save(); l.forEach(function (q) { back(p, q); }); await X.wait(1500); label(p); p.busy = false; if (!mine(p)) { if (p.nx) state(p, p.nx); return; } save(); hint(p); tell(p); }
    }
    function fly(q, x, y, z) { q.on = 'fly'; q.fly = { u: 0, x: q.g.position.x, y: q.g.position.y, z: q.g.position.z, tx: x, ty: y, tz: z, end: null }; }
    // 2回まちがえたら 1つ目、3回で2つ目も 光らせる
    function hint(p) { p.items.forEach(function (q) { q.hint = false; }); if (p.o.k === 'cnt') { if (p.miss > 1) p.items.slice(0, p.o.t).forEach(function (q) { q.hint = true; }); X.tip('札《ふだ》の 丸《まる》を 見《み》ながら 1つずつ あつめよう'); hush(5); return; } if (p.miss < 2) return; var w = C.ways(p.o)[0]; w.slice(0, p.miss - 1).forEach(function (i) { p.items[i].hint = true; }); X.tip('光《ひか》っている 食《た》べ物《もの》を つかってみよう'); hush(6); }
    function dish(p, n) { var g = new T3.Group(); g.add(X.mesh(P.plate)); g.add(at(X.mesh(P[FOOD[(n + p.i) % 6]]), 0, 0.1, 0, 0, 0.62)); g.position.set(-0.05 + n % 3 * 0.86, 0.1, -0.75 + Math.floor(n / 3) * 1.0); g.scale.setScalar(0.8); g.born = X.still ? 9 : 0; p.b.got.add(g); }

    // ---- すいか：声をかけてから ころがる。当たっても くるっと回るだけで、減る物は無い ----
    var mel0 = X.mesh(P.melon), mel = new T3.Group(), CR = [['#3fae55', '#ff5a52', '#fff'], ['#ff5a52', '#3f8cff', '#fff'], ['#fff', '#dceeff', '#fff'], ['#ff9a3d', '#ffd06a', '#5a3b7a']], msh = X.shadow(2.2, 1.6), roll = null, next = 9; keep(msh.geometry); mel.add(mel0); mel.visible = msh.visible = false; sc.add(mel, msh);
    function melon(dt) {
      if (X.still || mode !== 'play') { mel.visible = msh.visible = false; return; } if (!roll) { next -= dt; if (next > 0) return; roll = { d: Math.random() < 0.5 ? 1 : -1, z: (Math.random() - 0.5) * (D - 8.4), w: 1.3 }; roll.x = -roll.d * (W / 2 - 0.6); X.noise(1.1, 0.16, 180); }
      mel.visible = msh.visible = true; if (roll.w > 0) { roll.w -= dt; mel.position.set(roll.x, 1 + Math.abs(Math.sin(t * 13)) * 0.45, roll.z); mel.rotation.z = Math.sin(t * 13) * 0.2; } else { roll.x += roll.d * dt * 5.6; mel.position.set(roll.x, 1, roll.z); mel.rotation.z -= roll.d * dt * 5.6; if (Math.random() < 0.3) X.dot(roll.x - roll.d, 0.2, roll.z, 0, 1.5, 0, 0.16, '#cfeeb0', 0.5); pl.forEach(function (p) { if (mine(p) && p.spin <= 0 && p.safe <= 0 && p.y < 1.1 && !inHome(p, p.x, p.z) && Math.hypot(p.x - roll.x, p.z - roll.z) < 1.35) { p.spin = 1; p.safe = 2.5; p.vy = 6; X.tone(700, 0.4, 0.14, 'square', 180); X.burst(p.x, 1, p.z, 8, 3, ['#fff', '#ffe14d']); } }); if (Math.abs(roll.x) > W / 2 + 0.4) { X.burst(roll.x, 0.6, roll.z, 10, 3, CR[MI]); roll = null; next = 7 + Math.random() * 5; mel.visible = msh.visible = false; return; } }
      msh.position.set(roll.x, 0.05, roll.z);
    }
    // ---- しゃぼん玉：先に終わった人の お楽しみ（点は無い）----
    var bub = [], bubG = keep(new T3.IcosahedronGeometry(0.62, 2)), bubM = keep(new T3.MeshBasicMaterial({ color: '#8fd8ff', transparent: true, opacity: 0.6, depthWrite: false })), bi = new T3.InstancedMesh(bubG, bubM, 9), MM = new T3.Matrix4(), bw = 0, song = 0; bi.frustumCulled = false; sc.add(bi);
    function bubbles(dt) { var on = mode === 'play' && pl.some(function (p) { return p.done; }); if (!on) { bub = []; if (bi.count) bi.count = 0; return; } bw -= dt; if (bw < 0 && bub.length < 9) { bw = 0.7; var x = (Math.random() - 0.5) * (W - 3), z = (Math.random() - 0.5) * (D - 3); if (!pl.some(function (p) { return inHome(p, x, z, 1) || p.items.some(function (o) { return Math.hypot(o.x - x, o.z - z) < 1.8; }); })) bub.push({ x: x, z: z, a: 0, c: Math.random() * 9 }); else bw = 0.1; }
      bub = bub.filter(function (b) { b.a += dt; for (var i = 0; i < pl.length; i++) if (pl[i].done && mine(pl[i]) && b.a > 0.4 && Math.hypot(pl[i].x - b.x, pl[i].z - b.z) < 1.25) { X.burst(b.x, 1.2, b.z, 7, 3); X.tone([523, 587, 659, 784, 880, 1047][song++ % 6], 0.25, 0.12, 'sine'); pl[i].vy = Math.max(pl[i].vy, 3); return false; } return true; });
      bi.count = bub.length; bub.forEach(function (b, i) { var s = Math.min(1, b.a * 2.5); MM.makeScale(s, s, s).setPosition(b.x, 1.1 + (X.still ? 0 : Math.sin(t * 2 + b.c) * 0.25), b.z); bi.setMatrixAt(i, MM); }); bi.instanceMatrix.needsUpdate = true; }

    // ---- 動く：コントローラー1台＝1人（足りない人は 指で）。1台も無い時は 矢印キーが1人目 ----
    function stick(p) {
      var q = (X.pads || [])[net ? 0 : p.i], x = 0, y = 0, z = function (v) { return Math.abs(v || 0) > 0.25 ? v : 0; }, b = function (i) { return q.buttons[i] && q.buttons[i].pressed ? 1 : 0; }; if (q) { x = z(q.axes[0]) || z(q.axes[2]) || b(15) - b(14); y = z(q.axes[1]) || z(q.axes[3]) || b(13) - b(12); } else if ((net || !p.i) && !(X.pads || []).length) { x = (X.held('r') ? 1 : 0) - (X.held('l') ? 1 : 0); y = (X.held('d') ? 1 : 0) - (X.held('u') ? 1 : 0); }
      var l = Math.hypot(x, y); return l < 0.25 ? null : { x: x / Math.max(1, l), y: y / Math.max(1, l) };
    }
    function near(p, r) { var b = null, d = r; p.items.forEach(function (q) { var e = Math.hypot(q.x - p.x, q.z - p.z); if (q.on === 'field' && e < d) { d = e; b = q; } }); return b; }
    function walk(p, dt) {
      p.spin = Math.max(0, p.spin - dt); p.safe = Math.max(0, (p.safe || 0) - dt); p.joy = Math.max(0, (p.joy || 0) - dt); var s = mode === 'play' && mine(p) && !p.busy && p.spin <= 0 ? stick(p) : null, vx = 0, vz = 0, sp = 7.2; if (s) { p.tgt = null; vx = s.x * sp; vz = s.y * sp; }
      else if (mode === 'play' && !p.busy && p.spin <= 0 && (p.drag || p.tgt)) { var g = p.drag || p.tgt, dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz), v = Math.min(sp, d * (MI === 2 ? 3.4 : 9)); if (d > (mine(p) ? 0.12 : 0.05)) { vx = dx / d * v; vz = dz / d * v; } else if (p.tgt && !p.drag) { var q = p.tgt; p.tgt = null; if (q.it) { if (q.it.on === 'field') take(p, q.it); } else if (q.home) give(p); } }
      var k = 1 - Math.exp(-dt * (MI === 2 && mine(p) ? 3.6 : 14)); p.vx += (vx - p.vx) * k; p.vz += (vz - p.vz) * k; p.x = X.clamp(p.x + p.vx * dt, -W / 2 + 0.7, W / 2 - 0.7); p.z = X.clamp(p.z + p.vz * dt, -D / 2 + 0.6, D / 2 - 0.5); var mv = Math.hypot(p.vx, p.vz); p.vy -= 22 * dt; p.y = Math.max(0, p.y + p.vy * dt); if (!p.y) p.vy = Math.max(0, p.vy);
      // 止まっていると ひろう・わたす（通りすぎただけでは ひろわない）
      if (mode === 'play' && mine(p) && !p.busy && !p.done) { p.items.forEach(function (o) { if (o.cool && o.on === 'field' && Math.hypot(o.x - p.x, o.z - p.z) > 1.5) o.cool = false; }); if (!inHome(p, p.x, p.z)) p.home = true; p.stay = mv < 0.7 && p.spin <= 0 && !p.tgt ? p.stay + dt : 0; if (p.stay > 0.3) { var c = near(p, 1.1); if (c && !c.cool) take(p, c); else if (p.home && p.bag.length && inHome(p, p.x, p.z)) { p.home = false; give(p); } } }
      if (mv > 0.5) { var h = Math.atan2(p.vx, p.vz), e = Math.atan2(Math.sin(h - p.dir), Math.cos(h - p.dir)); p.dir += e * Math.min(1, dt * 12); if (!p.tr.length || Math.hypot(p.tr[0][0] - p.x, p.tr[0][1] - p.z) > 0.22) { p.tr.unshift([p.x, p.z]); p.tr.length = Math.min(p.tr.length, 60); } } else p.dir += Math.atan2(Math.sin(-p.dir), Math.cos(-p.dir)) * Math.min(1, dt * 3);
      var b = p.b, st = X.still ? 0 : mv > 0.5 ? Math.abs(Math.sin(t * 13 + p.i)) * 0.24 : p.joy ? Math.abs(Math.sin(t * 10)) * 0.8 : 0; b.g.position.set(p.x, 0, p.z); b.n.position.y = p.y + st; b.n.rotation.y = p.i !== hero || !pics[0] ? p.dir + p.spin * 12.6 : 0; if (p.i === hero && pics[0]) { pics[0].material.rotation = p.spin * 6.283 + (X.still || mv < 0.5 ? 0 : Math.sin(t * 13) * 0.06); if (pics[1]) { pics[1].visible = p.joy > 0; pics[0].visible = !(p.joy > 0); } }
      b.got.children.forEach(function (c) { c.born += dt; c.scale.setScalar(0.8 * Math.min(1, c.born * 4) * (1 + Math.max(0, 0.3 - Math.abs(c.born - 0.3)))); });
      if (p.lab) { var l = p.lab; l.position.set(p.hx + (p.busy || p.done ? 0 : 0.55), l.scale.y / 2 + 0.9, p.hz - 1.7); if (p.busy) l.position.y += 0.4; var mx = W / 2 - 0.3 - l.scale.x / 2; l.position.x = X.clamp(l.position.x, -mx, mx); }
      var aw = b.aw, on = mode === 'play' && mine(p) && !p.busy && !p.done && p.o && p.bag.length >= (p.o.k === 'cnt' ? 1 : p.o.need) && !inHome(p, p.x, p.z); aw.visible = !!on; if (on) { fit(aw); aw.position.set(p.hx + 1.2, 1.3 + (X.still ? 0 : Math.abs(Math.sin(t * 5)) * 0.7), p.hz + 0.5); } b.mat.scale.setScalar(on && !X.still ? 1 + Math.abs(Math.sin(t * 5)) * 0.05 : 1);
      p.items.forEach(function (o) { food(p, o, dt); });
    }
    function food(p, o, dt) {
      o.age += dt; var g = o.g, s = X.clamp(o.age * 4, 0, 1), y; o.d.visible = o.on === 'field';
      if (o.on === 'field') { g.position.set(o.x, 0, o.z); o.m.position.y = X.still ? 0 : o.hint ? Math.abs(Math.sin(t * 6)) * 0.6 : Math.sin(t * 2 + o.k) * 0.05 + 0.05; if (o.hint && !X.still && Math.random() < dt * 5) X.dot(o.x + Math.random() - 0.5, 0.8, o.z + 0.4, 0, 2, 0, 0.13, '#ffe14d', 0.6, 1); g.scale.setScalar(s * (o.hint ? 1.15 : 1)); }
      else if (o.on === 'bag') { var n = p.bag.indexOf(o), q = p.tr[Math.min(p.tr.length - 1, (n + 1) * 5)] || [p.x - 0.9 * (n + 1), p.z]; g.position.x += (q[0] - g.position.x) * Math.min(1, dt * 14); g.position.z += (q[1] - g.position.z) * Math.min(1, dt * 14); g.position.y = X.still ? 0 : Math.abs(Math.sin(t * 9 - n)) * 0.22; g.scale.setScalar(0.8); o.m.position.y = 0; }
      else { var f = o.fly; f.u = Math.min(1, f.u + dt / 0.42); y = f.y + (f.ty - f.y) * f.u + 2.6 * 4 * f.u * (1 - f.u) * 0.5; g.position.set(f.x + (f.tx - f.x) * f.u, y, f.z + (f.tz - f.z) * f.u); g.scale.setScalar(0.8); if (f.u >= 1 && f.end) { var e = f.end; f.end = null; e(); } }
      if (o.tag) { o.tag.visible = g.visible && s > 0.2; o.tag.position.set(g.position.x, g.position.y + 0.35, g.position.z + 0.75); }
    }
    function tick(dt) { t += dt; camera(); if (tipT > 0 && (tipT -= dt) <= 0) X.tip(''); pl.forEach(function (p) { walk(p, dt); }); wire(dt); melon(dt); bubbles(dt); if (mode === 'end' && !X.still && Math.random() < dt * 5) X.burst((Math.random() - 0.5) * W, 3, (Math.random() - 0.5) * D, 5, 4); }
    var tipT = 0; function hush(s) { tipT = s; }

    // ---- 指：食べ物をさわると 取りに行く／しき物をさわると 帰る／自分をさわると 1つ返す・引っぱると ついて来る。何本の指でも ----
    X.el.classList.add('mi-pk'); var cv = X.$('canvas'), ray = new T3.Raycaster(), pt = new T3.Vector2(), fing = {};
    function gnd(e) { var r = cv.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(pt, cam); var o = ray.ray.origin, d = ray.ray.direction, k = -o.y / d.y; return { x: o.x + d.x * k, z: o.z + d.z * k }; }
    function px(x, y, z, e) { var r = cv.getBoundingClientRect(); v3.set(x, y, z).project(cam); return Math.hypot((v3.x + 1) / 2 * r.width + r.left - e.clientX, (1 - v3.y) / 2 * r.height + r.top - e.clientY); }
    function down(e) {
      if (mode !== 'play' || X.$('.mi-ov')) return; if (root.Sound) root.Sound.unlock(); var w = Math.max(30, 1.15 / wpp), g = gnd(e), hit = null, d = w, bb = null, bd = w * 0.8; var my = pl.filter(mine), h = my.filter(function (p) { return inHome(p, g.x, g.z, 0.1); })[0]; if (!h) my.forEach(function (p) { p.items.forEach(function (o) { if (o.on !== 'field') return; var q = px(o.x, 0.5, o.z, e); if (q < d) { d = q; hit = { p: p, it: o }; } }); });
     bd = Math.min(bd, d); if (!h) bub.forEach(function (b) { var q = px(b.x, 1.1, b.z, e); if (q < bd) { bd = q; bb = b; } }); if (bb) { var me = my.filter(function (p) { return p.done; }).sort(function (m, n) { return Math.hypot(m.x - bb.x, m.z - bb.z) - Math.hypot(n.x - bb.x, n.z - bb.z); })[0]; if (me) { me.tgt = { x: bb.x, z: bb.z }; return; } }
     
      my.forEach(function (p) { var q = px(p.x, 0.9, p.z, e) + (hit ? 10 : 0); if (q < d) { d = q; hit = { p: p, me: true }; } }); if (hit && hit.me) { fing[e.pointerId] = { p: hit.p, x: e.clientX, y: e.clientY, t: t, mv: false }; return; }
      if (hit) { hit.p.tgt = { x: hit.it.x, z: hit.it.z, it: hit.it }; hit.it.d.scale.setScalar(1.3); X.later(function () { hit.it.d.scale.setScalar(1); }, 250); X.tone(660, 0.05, 0.05, 'triangle'); return; }
      h = h || my.filter(function (p) { return inHome(p, g.x, g.z, 0.4); })[0]; if (h) { h.tgt = { x: h.hx + 0.6, z: h.hz + 0.6, home: true }; X.tone(520, 0.05, 0.05, 'triangle'); return; }
      var one = my.length === 1 ? my[0] : my.filter(function (p) { return p.done; }).sort(function (m, n) { return Math.hypot(m.x - g.x, m.z - g.z) - Math.hypot(n.x - g.x, n.z - g.z); })[0]; if (one) one.tgt = { x: g.x, z: g.z };
    }
    function move(e) { var f = fing[e.pointerId]; if (!f || mode !== 'play') return; if (!f.mv && Math.hypot(e.clientX - f.x, e.clientY - f.y) < 14) return; f.mv = true; f.p.tgt = null; f.p.drag = gnd(e); }
    function up(e) { var f = fing[e.pointerId]; if (!f) return; delete fing[e.pointerId]; f.p.drag = null; if (!f.mv && e.type === 'pointerup' && t - f.t < 0.6) { if (!f.p.bag.length) hop(f.p); else if (inHome(f.p, f.p.x, f.p.z)) give(f.p); else drop(f.p); } }
    cv.addEventListener('pointerdown', down); root.addEventListener('pointermove', move); root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    function btn(k, on, no) { if (!on || mode !== 'play') return; var p = pl[net ? net.me : no || 0]; if (!p || p.busy) return; if (k === 'A') { var q = p.done ? null : near(p, 1.9); if (q && p.bag.length < (p.o.k === 'cnt' ? 99 : p.o.need)) take(p, q); else if (p.bag.length && inHome(p, p.x, p.z)) give(p); else hop(p); } if (k === 'B') drop(p); }

    // ---- 遊びの流れ ----
    function old() { return net && net.re ? +net.re.star || 0 : 0; }   // 読みこみ直してもどった時の、前の分の★（見せるだけ。コインは二重に入れない）
    function pts() { return pl.map(function (p) { return net ? mine(p) ? X.stars(log, 0) + old() : p.star || 0 : X.stars(log, p.i); }); }
    function over() { return pl.every(function (q) { return q.done || q.gone; }); }
    function hud() { X.heads(pts(), '★', '<p>' + F('お皿《さら》 ') + pl.reduce(function (s, p) { return s + p.no; }, 0) + '/' + pl.length * C.ORDERS + '</p>'); }
    function save() { if (mode === 'play') X.mark({ st: 0, pl: pl.filter(mine).map(function (p) { return { no: p.no, miss: p.miss, o: p.done ? null : p.o, at: p.busy ? null : pos(p) }; }) }); }
    function say() { return pl.filter(mine).map(function (p) { var o = p.o, s = net || pl.length < 2 ? '' : (p.i + 1) + '人目。'; return s + (p.done || !o ? 'ぜんぶ できた。' : o.k === 'cnt' ? '食べ物を ' + o.t + 'こ あつめよう。' : (o.need > 2 ? '3つ たして ' : o.k === 'mul' ? '2つを かけて ' : '2つ たして ') + o.t + 'を つくろう。'); }); }
    function game() {
      var re = X.re; X.re = null; if (net) S.n = '1'; var n = net ? net.ids.length : X.begin(S, 0).n; log = X.log = re ? re.log : net && net.re && net.re.log || []; mode = 'play'; next = 9; roll = null; setup(n); X.who = net ? net.me : -1; X.bgm(root.Bgm && root.Bgm.LOOP && root.Bgm.LOOP.mini2 ? 'mini2' : 'field'); 
      pl.forEach(function (p) { if (!mine(p)) return label(p); var r = net && net.re ? { no: X.clamp(net.re.no | 0, 0, C.ORDERS), miss: 0, o: net.re.no < C.ORDERS && C.make(lvOf(p.i), net.re.no | 0, null) } : re && re.pl[p.i]; if (r) { p.no = r.no; p.miss = r.miss; for (var i = 0; i < r.no; i++) dish(p, i); if (!r.o) { p.done = true; label(p); return; } } serve(p, r ? r.o : C.make(lvOf(p.i), 0, null), r && r.at); if (p.miss > 1) hint(p); }); hud(); save(); if (net) { early.splice(0).forEach(function (m) { hear(m[0], m[1]); }); tell(pl[net.me]); if (over()) finish(); }
      X.msg(net && net.go.nw === net.H.id ? '助《たす》けに 来《き》たよ！' : 'よーい、ピクニック！', 'ok dg', 1.4); if (net && net.go.nw) gift(); var lead = (pl.length > 1 ? '自分《じぶん》の 色《いろ》の ' : '') + '食《た》べ物《もの》を タッチ。あつめたら、しき物《もの》へ'; X.later(function () { if (mode === 'play') { X.tip(lead); hush(6); } }, 1500);
    }
    async function finish() {
      if (mode !== 'play') return; mode = 'end'; if (net) { over1[net.g] = 1; var hh = net.H; hh.me.e = 1; hh.poke(); setTimeout(function () { hh.close(); }, 6000); } X.tip(''); X.$('.mi-ps').style.display = 'none'; X.hud.querySelectorAll('.pt-s').forEach(function (e) { e.style.display = 'none'; }); X.bgm('win'); pl.forEach(function (p) { p.joy = 99; gone(p.lab); p.lab = null; }); X.burst(0, 3, 0, 70, 7); X.msg('ピクニック 大《だい》せいこう！', 'big', 2.4); await X.wait(2800);
      var v = pts(), n = v.length, my = net ? X.stars(log, 0) : v[0], h = net ? '<div class="bw-res"><div style="border-color:' + COL[net.me] + '"><span>' + F('みんなの お皿《さら》') + '</span><b>' + pl.reduce(function (s, p) { return s + p.no; }, 0) + 'まい</b></div></div><p>みんなで ならべたよ！</p>' : '<div class="bw-res">' + v.map(function (x, i) { return '<div style="border-color:' + COL[i] + '">' + (n > 1 ? '<i class="mi-no" style="--c:' + COL[i] + '">' + (i + 1) + '</i>' : '<span>' + F('1回目《かいめ》で ぴったり') + '</span>') + '<b>' + x + '★</b></div>'; }).join('') + '</div><p>' + (n > 1 ? 'みんなで お皿《さら》を ' + n * C.ORDERS + 'まい ならべたよ！' + (net ? '' : '<br>（コインは 1人《ひとり》目《め》の分《ぶん》）') : 'お皿《さら》を ' + C.ORDERS + 'まい ならべたよ！') + '</p>';
      if (await X.result('ピクニック 大《だい》せいこう！', F(h), { game: 'picnic', lv: S.lv, score: my, right: my, total: C.ORDERS, log: log })) start();
    }
    // ---- iPad を持ちよって遊ぶ：自分の子は自分の iPad が計算し、ほかの子は 届いた知らせで動かす ----
    //  s＝いまの注文と点（わたした後と、4秒ごと）／g＝わたした／p＝場所と 持っている物（1秒に10回。中継だけの時は 1〜3秒に1回）
    var early = [], sent = 0, full = 0, over1 = {};   // over1＝終わった遊びの番号
    function tell(p) { if (net && mine(p)) { full = 4; net.H.send({ k: 's', g: net.g, o: p.busy ? null : p.o, at: p.busy ? null : pos(p), no: p.no, miss: p.miss, star: X.stars(log, 0) + old(), done: p.done }); } }
    function okO(o) { return o && /^(cnt|add|mul)$/.test(o.k) && Array.isArray(o.v) && o.v.length > 0 && o.v.length < 10 && o.v.every(Number.isFinite) && Number.isFinite(o.t) && Number.isFinite(o.need); }
    function hear(id, m) {
      if (!net || !m || m.g !== net.g && m.g) { if (room && m && m.g && early.length < 40) early.push([id, m]); return; } if (mode !== 'play') { if (early.length < 40 && m.k !== 'p') early.push([id, m]); return; } var i = net.ids.indexOf(id), p = pl[i]; if (!p || mine(p)) return;
      if (m.k === 's') { if (p.busy) p.nx = m; else state(p, m); }
      if (m.k === 'p' && Number.isFinite(m.x) && Number.isFinite(m.z)) { p.drag = { x: X.clamp(m.x, -1, 1) * W / 2, z: X.clamp(m.z, -1, 1) * D / 2 }; if (!p.busy && !p.done && p.o && m.no === p.no && Array.isArray(m.b)) { p.bag.slice().forEach(function (q) { if (m.b.indexOf(q.k) < 0) back(p, q); }); m.b.forEach(function (k) { var q = p.items[k]; if (q && q.on === 'field') { q.on = 'bag'; p.bag.push(q); } }); label(p); } }
      if (m.k === 'g' && !p.busy && !p.done && p.o && m.no === p.no && Array.isArray(m.l)) { p.bag = m.l.map(function (k) { return p.items[k]; }).filter(Boolean); p.bag.forEach(function (q) { q.on = 'bag'; }); if (p.bag.length) give(p); }
    }
    function state(p, m) {
      p.nx = null; if (p.gone) back2(p); if (!(m.no >= 0 && m.no <= C.ORDERS) || m.no < p.no) return; p.star = +m.star || 0; while (p.no < m.no) dish(p, p.no++); p.miss = +m.miss || 0; hud();
      if (m.done) { if (!p.done) { p.done = true; wipe(p); label(p); if (over()) finish(); } return; }
      if (okO(m.o) && (!p.items.length || JSON.stringify(m.o) !== JSON.stringify(p.o))) serve(p, m.o, Array.isArray(m.at) && m.at.length === m.o.v.length ? m.at.map(function (q) { return [+q[0] || 0, +q[1] || 0]; }) : null);
    }
    function left(id) { if (!net) return; var p = pl[net.ids.indexOf(id)]; if (!p || p.done || p.gone || mode !== 'play') return; p.gone = true; wipe(p); p.o = null; gone(p.lab); p.lab = null; p.b.g.visible = false; X.tip((p.i + 1) + '番《ばん》の子《こ》は お休《やす》み。つづけて 遊《あそ》べるよ'); hush(5); if (over()) finish(); }
    function resting(id, z) { if (!net || mode !== 'play') return; var p = pl[net.ids.indexOf(id)]; if (!p || p.done) return; X.tip(z ? (p.i + 1) + '番《ばん》の子《こ》は ひと休《やす》み中《ちゅう》' : ''); if (z) hush(8); }
    function back2(p) { p.gone = false; p.b.g.visible = true; p.items = []; }
    function wire(dt) { if (!net || mode !== 'play') return; var p = pl[net.me]; sent -= dt; full -= dt; if (sent < 0) { sent = 0.1; net.H.fast({ k: 'p', g: net.g, x: +(p.x / W * 2).toFixed(3), z: +(p.z / D * 2).toFixed(3), b: p.bag.map(function (q) { return q.k; }), no: p.no }); } if (full < 0 && !p.busy) tell(p); }
    function leave() { if (net) { net.H.close(); net = null; } if (room) { room.close(); room = null; } early = []; }
    // 途中から来た子を入れる：しき物を1つ出して、顔ぶれに足す。来ると みんなの お弁当に 大きなケーキが つく（来た子が 喜ばれるように）
    function gift() { pl.forEach(function (p) { var g = new T3.Group(); g.add(X.mesh(P.cake)); g.children[0].scale.setScalar(2.1); g.position.set(1.75, 0.1, -1.15); g.born = X.still ? 9 : 0; if (p.cake) p.b.got.remove(p.cake); p.cake = g; p.b.got.add(g); }); }
    function grow(m) {
      if (!net || mode === 'end' || m.ids.length <= net.ids.length || !net.ids.every(function (v, i) { return m.ids[i] === v; })) return; var n = net.ids.length; net.go = Object.assign({}, m); delete net.go.re; net.ids = m.ids; net.lv = m.lv; net.H.me.tn = m.ids.length; net.H.lock(m.ids, m.g); net.H.poke(); if (mode !== 'play') return;
      for (var i = n; i < m.ids.length; i++) { pl.push(mk(i, seats(4)[i])); bodies[i].g.visible = bodies[i].mat.visible = true; } bodies.forEach(function (b, i) { b.no.visible = i < pl.length; }); fitted = ''; gift(); hud(); tell(pl[net.me]); X.snd('friend'); X.burst(pl[n].hx, 1.4, pl[n].hz, 30, 5); X.msg('助《たす》けが 来《き》た！<small>みんなの お弁当《べんとう》に ケーキが ついたよ</small>', 'ok dg', 2);
    }
    // 待ち合わせ（本人 2026-12-28）：問題が終わった子から ここへ来る。そろう前に「先に あそぶ」か「みんなを まつ」かは、1人ずつ自分で選ぶ。あとの子は「助けに行く」で 途中から入れる。
    //  だれを待っているか・だれが何問目か・だれが何を選んだかは、どの画面にも出さない。待った子にコインなどは付けない。人数（kyo_n）は みんなでバトルと同じ所に おぼえる
    var room = null, want = 0, wantAt = 0, calls = 0; function both(H, m, id) { H.send(m, id, true); if (H.direct(id)) H.send(m, id); }
    function nin() { return [2, 3, 4].map(function (n) { return '<button data-n="' + n + '" aria-label="' + n + '人"><span>' + Array(n + 1).join('<i></i>') + '</span><b>' + n + ['', '', '人《ふたり》', '人《さんにん》', '人《よにん》'][n] + '</b></button>'; }).join(''); }
    function pick(n) { want = n; wantAt = Math.max(Date.now(), wantAt + 1); try { localStorage.kyo_n = n; } catch (e) {} }
    // 問題の前に 人数を1回だけ聞く（前に選んでいれば聞かない）。true＝進む
    function askN() {
      if (!want) try { want = +localStorage.kyo_n || 0; } catch (e) {} if (want !== 2 && want !== 3 && want !== 4) want = 0; if (want) return Promise.resolve(true);
      return new Promise(function (ok) { var o = X.ov('<div class="mi-pn mi-hy"><h2>何人《なんにん》で あそぶ？</h2><div class="hy-n">' + nin() + '</div><div class="mi-c"><button data-back data-bk>もどる</button></div></div>'); o.querySelectorAll('[data-n]').forEach(function (b) { b.onclick = function () { pick(+b.dataset.n); X.off(); ok(true); }; }); o.querySelector('[data-back]').onclick = function () { X.off(); ok(false); }; });
    }
    async function lobby() {
      leave(); if (!root.Heya) return; var all = [], play = [], skip = {}, waits = false, going = 0, asked = '', askT = 0, sel = !want, oldV = false, miss = false, acts = null, H, o = X.ov('<div class="mi-pn mi-hy"><h2>みんなの iPadで 遊《あそ》ぶ</h2><div class="hy-l"></div><p class="hy-s" role="status"></p><div class="hy-n" hidden>' + F(nin()) + '</div><div class="hy-b" hidden aria-hidden="true"></div><div class="mi-c"><button data-back data-bk>もどる</button><button data-nin></button><span class="hy-c"></span></div></div>');
      function $(q) { return o.querySelector(q); }
      function me() { return { lv: S.lv, ver: X.ver, n: [want, wantAt] }; }
      function team() { return [{ id: H ? H.id : '', me: H ? H.me : me(), my: 1 }].concat(all).sort(function (a, b) { return a.id < b.id ? -1 : 1; }).slice(0, 4); }
      function on() { return play.filter(function (id) { return !(skip[id] > Date.now()); }); }
      function draw() {
        if (room && room !== H || mode !== 'menu') return; var l = team(), P1 = on(), out = !l.some(function (q) { return q.my; }) || play.length > 3, old = oldV || all.some(function (q) { return (q.me || {}).ver !== X.ver; }), err = H && H.err, full = !!want && l.length + P1.length >= want;
        $('.hy-l').innerHTML = F(l.map(function (q, i) { return '<div class="' + (q.my ? 'on' : '') + '" style="--c:' + COL[i] + '"><i class="mi-no" style="--c:' + COL[i] + '">' + (i + 1) + '</i><b>' + (q.my ? '自分《じぶん》' : 'なかま') + '</b></div>'; }).join('')); $('.hy-n').hidden = !sel; $('.hy-l').hidden = sel; $('[data-nin]').hidden = sel || !!going; $('[data-nin]').innerHTML = F(want ? want + ['', '', '人《ふたり》', '人《さんにん》', '人《よにん》'][want] + 'で あそぶ<b>かえる</b>' : ''); $('[data-nin]').classList.add('mi-nin');
        var a = sel || going || old || out || err || !H.ready ? '' : P1.length ? full || waits ? 'h' : 'hw' : full ? 'g' : waits ? 's' : 'sw';
        if (a !== acts) { acts = a; $('.hy-c').innerHTML = F((/g/.test(a) ? '<button class="go" data-a="g">はじめる</button>' : '') + (/s/.test(a) ? '<button class="go" data-a="s">先《さき》に あそぶ</button>' : '') + (/h/.test(a) ? '<button class="go" data-a="s">助《たす》けに 行《い》く</button>' : '') + (/w/.test(a) ? '<button class="go" data-a="w">みんなを まつ</button>' : '')); o.querySelectorAll('[data-a]').forEach(function (b) { b.onclick = function () { act(b.dataset.a); }; }); if (X.small && a) X.later(function () { if (room === H && mode === 'menu') X.read(); }, 100); }
        $('.hy-b').hidden = !waits || sel; if (waits && !$('.hy-b').children.length) awa();
        $('.hy-s').innerHTML = F(sel ? '何人《なんにん》で あそぶ？' : old ? 'どれかの iPadが 古《ふる》い版《はん》。開《ひら》き直《なお》そう' : err ? /NOLINK|KEY_NG/.test(H.err) ? 'この iPadは まだ つながっていません（おうちの方《かた》へ）' : 'つながらない。もう少《すこ》し 待《ま》ってね' : !H || !H.ready ? 'つないでいるよ…' : out ? '4人《にん》までだよ。次《つぎ》の回《かい》を 待《ま》ってね' : going ? 'もうすぐ 始《はじ》まるよ！' : miss ? '今《いま》は 入《はい》れなかったよ。もう一度《いちど》 えらんでね' : P1.length ? 'ピクニックが 始《はじ》まっているよ。助《たす》けに 行《い》くと、みんなに ケーキが つくよ！' : full ? 'そろったよ。「はじめる」を おそう！' : waits ? 'しゃぼん玉《だま》で あそぼう！' : '先《さき》に あそんでも、待《ま》っても いいよ。あとから来《き》た子《こ》も 入《はい》れるよ');
      }
      // 待つ子の ならし遊び：しゃぼん玉（点もコインも無い）
      function awa() { var b = $('.hy-b'), k = 0; for (var i = 0; i < 6; i++) (function (e) { function put() { e.style.left = 4 + Math.random() * 84 + '%'; e.style.top = Math.random() * 60 + '%'; e.className = ''; } put(); e.addEventListener('pointerdown', function () { if (e.className) return; e.className = 'p'; X.tone([523, 587, 659, 784, 880, 1047][k++ % 6], 0.25, 0.12, 'sine'); X.later(put, 500); }); b.appendChild(e); })(document.createElement('i')); }
      function act(a) { miss = false; if (a === 'w') { waits = true; return draw(); } if (a === 'g') return go(team()); going = Date.now(); H.me.r = 1; H.poke(); draw(); if (on().length) join(); else X.later(ready, 2800); }
      // 「先に あそぶ」：同じころに押した子とは 一緒に始める（番号の いちばん小さい子が 始める）。だれもいなければ 1人で始めて、あとの子を待つ
      function ready() { if (room !== H || mode !== 'menu' || !going) return; if (on().length) return join(); var l = team().filter(function (q) { return q.my || q.me && q.me.r; }); if (!l.some(function (q) { return q.my; })) { going = 0; H.me.r = 0; H.poke(); return draw(); } if (l[0].my || Date.now() - going > 7000) go(l[0].my ? l : l.filter(function (q) { return q.my; })); else X.later(ready, 1500); }
      function join() { var l = on().sort(); if (!l.length) return ready(); asked = l[calls++ % l.length]; askT = Date.now(); both(H, { k: 'in', me: me() }, asked); }
      // 入れなかった時は、必ず 選ぶ画面へもどす
      function no(ms) { skip[asked] = Date.now() + ms; asked = ''; going = 0; miss = true; H.me.r = 0; H.poke(); draw(); }
      function go(l) { var m = { k: 'go', ids: l.map(function (q) { return q.id; }), lv: l.map(function (q) { return q.me.lv; }), mn: Math.floor(Math.random() * TC.length) }; m.g = Array.from(crypto.getRandomValues(new Uint8Array(3)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); l.forEach(function (q) { if (!q.my) both(H, m, q.id); }); begin(m, H.id); }
      H = room = root.Heya.make({ me: me(), pace: function () { return !net || mode !== 'play' || net.ids.length > 3 ? 0 : Date.now() - net.t0 < 60000 ? 2500 : 5000; }, zz: function () { return mode === 'play' && !!X.$('.mi-ov'); }, lost: left, rest: resting,
        list: function (l, far, ids) { all = l; play = ids || []; if (room !== H || mode !== 'menu') return; l.forEach(function (q) { var n = q.me && q.me.n; if (n && n[0] > 1 && n[0] < 5 && (n[1] > wantAt || n[1] === wantAt && n[0] > want)) { want = n[0] | 0; wantAt = n[1]; H.me.n = [want, wantAt]; sel = false; try { localStorage.kyo_n = want; } catch (e) {} } }); if (asked && (play.indexOf(asked) < 0 && Date.now() - askT > 2500 || play.length > 3)) no(8000); else if (asked && Date.now() - askT > 12000) no(20000); else draw(); },   // たのんだ相手が もう遊んでいない・4人そろった時は、返事を待たない
        // 別々に 始めてしまった時：1人の方が、2人からの組へ入る。1人どうしなら 番号の大きい方が 相手の所へ入る
        busy: function (l, ms) { if (!net || net.H !== H || mode !== 'play' || net.ids.length > 1 || net.m || pl[0].no || pl[0].busy || Date.now() - net.t0 > 25000) return; var id = l.filter(function (v, i) { var n = ms[i].tn || 1; return n < 4 && (n > 1 || v < H.id); }).sort()[0]; if (!id) return; net.m = 1; both(H, { k: 'in', me: me() }, id); },
        msg: function (id, m) { if (!m) return; if (m.k === 'go') return heardGo(id, m); if (m.k === 'in') return come(m.id || id, m); if (/^(end|full|ver)$/.test(m.k)) { if (room === H && id === asked) { if (m.k === 'ver') oldV = true; no(m.k === 'end' ? 8000 : 30000); } return; } hear(id, m); },
        lobby: function (id) { if (!net || mode !== 'play') return; var p = pl[net.ids.indexOf(id)]; if (p) both(H, Object.assign({}, net.go, { nw: undefined, re: { no: p.no, star: p.star || 0 } }), id); }, back: function (id) { if (!net) return; var p = pl[net.ids.indexOf(id)]; if (p && p.gone) { back2(p); label(p); } } }); draw();
      // 入りたい子が来た：いま遊んでいる中で いちばん先の子が 顔ぶれに足し、全員へ知らせる。始まりの皿の数は みんなの平均から（あとから来た子だけが 最後まで残らないように。少なくとも2皿は作る）
      function come(id, m) {
        if (!/^[0-9a-f]{12}$/.test(id) || !m.me || !/^[kabcd]$/.test(m.me.lv)) return; if (!net || net.H !== H || mode !== 'play') return both(H, { k: 'end' }, id); if (m.me.ver !== X.ver) return both(H, { k: 'ver' }, id);
        var i = net.ids.indexOf(id), l = pl.filter(function (p) { return !p.gone; }); if (i >= 0) return both(H, Object.assign({}, net.go, { nw: undefined, re: { no: pl[i].no, star: pl[i].star || 0 } }), id); if (l[0].i !== net.me) { if (!m.id) H.send({ k: 'in', me: m.me, id: id }, net.ids[l[0].i]); return; } if (net.ids.length > 3) return both(H, { k: 'full' }, id);
        var no = X.clamp(Math.floor(l.reduce(function (s, p) { return s + p.no; }, 0) / l.length), 0, C.ORDERS - 2), g = Object.assign({}, net.go, { k: 'go', ids: net.ids.concat(id), lv: net.lv.concat(m.me.lv), nw: id }); net.ids.forEach(function (q) { if (q !== H.id) both(H, g, q); }); both(H, Object.assign({}, g, { re: { no: no, star: 0 } }), id); grow(g);
      }
      function begin(m, by) { X.off(); early = []; pl.forEach(function (p) { p.cake = null; }); mode = 'menu'; net = { H: H, ids: m.ids, me: m.ids.indexOf(H.id), lv: m.lv, g: m.g, by: by, go: Object.assign({}, m, { re: undefined }), re: m.re, t0: Date.now() }; room = null; H.me.r = 0; H.me.tn = m.ids.length; H.lock(m.ids, m.g); S.men = m.mn | 0; X.setMen(S).then(function () { if (!net || net.g !== m.g) return; X.play0(); ground(); game(); var l = net && net.late; if (l) { net.late = null; heardGo(l[0], l[1]); } }); }
      function good(m) { return !over1[m.g] && /^[0-9a-f]{6}$/.test(m.g) && Array.isArray(m.ids) && m.ids.length > 1 && m.ids.length < 5 && m.ids.indexOf(H.id) >= 0 && m.ids.every(function (v, i) { return m.ids.indexOf(v) === i; }) && m.lv && m.lv.length === m.ids.length && m.lv.every(function (v) { return /^[kabcd]$/.test(v); }); }
      // 2台が同時に押した時：人数の多い方、同じなら番号の小さい端末が決めた方に そろえる
      function heardGo(id, m) { if (!good(m)) return; if (room === H && mode === 'menu') return begin(m, id); if (net && net.H === H && m.g === net.g) return grow(m); if (net && net.H === H && mode === 'menu') { if (!net.late || m.ids.length >= net.late[1].ids.length) net.late = [id, m]; return; }   // 景色を読みこんでいる間に来た分は、始まってから見る
        if (net && net.H === H && mode === 'play' && net.m && net.ids.length < 2 && m.nw === H.id) { if (pl[0].busy) { setTimeout(function () { heardGo(id, m); }, 300); return; } m.re = { no: Math.max(pl[0].no, m.re && m.re.no | 0), star: 0, log: log }; return begin(m, id); }   // 自分から たのんだ時は、返事までに作ったお皿と 正解の数を持って行く
        if (net && net.H === H && mode === 'play' && !pl[net.me].no && !pl[net.me].busy && (m.ids.length > net.ids.length || m.ids.length === net.ids.length && id < net.by)) begin(m, id); }
      o.querySelectorAll('[data-n]').forEach(function (b) { b.onclick = function () { pick(+b.dataset.n); H.me.n = [want, wantAt]; H.poke(); sel = false; draw(); }; }); $('[data-nin]').onclick = function () { sel = true; draw(); };
      $('[data-back]').onclick = function () { if (sel && want) { sel = false; return draw(); } leave(); start(); };
    }
    var NET = [['net', 'みんなの iPadで', lobby, askN]];
    async function start() { leave(); mode = 'menu'; log = []; roll = null; if (!Wd) X.sky('#58b7f2', '#bfeaff'); ground(); setup(4); pl.forEach(function (p) { p.x = p.hx + 1; p.z = p.hz + 0.6; }); X.bgm('town'); if (root.Heya) Heya.can().then(function (v) { if (!v) return; NET[0].on = true; var b = X.el.querySelector('[data-m=net]'); if (b) b.hidden = false; }); await X.menu('あつめて ピクニック', '自分《じぶん》の 色《いろ》の 食《た》べ物《もの》を あつめよう。<br>みんな いっしょに 動《うご》けるよ。', X.rows(), S, root.Heya && NET); ground(); game(); }
    return { men: men, start: start, net: function () { return !!net; }, guide: function () { var p = pl[net ? net.me : 0], q, m; if (mode !== 'play' || !p || p.busy || p.done || !p.o) return null; p.items.forEach(function (i) { if (i.on !== 'field' || p.bag.indexOf(i) >= 0) return; var d = Math.hypot(i.x - p.x, i.z - p.z); if (m == null || d < m) { m = d; q = i; } }); if (p.bag.length) return { k: 'home', path: (q ? [X.px(q.x, 0.4, q.z)] : []).concat([X.px(p.hx, 0.2, p.hz)]), say: p.o.t + 'こ あつめたら、シートへ もどってね' }; return q ? { k: 'food', at: X.px(q.x, 0.4, q.z), say: p.o.t + 'こ あつめよう。食《た》べ物《もの》を タッチしてね' } : null; }, tick: tick, S: S, btn: btn, free: true, say: say, mode: function () { return mode; }, get pl() { return pl; }, take: take, give: give, wpp: function () { return wpp; }, size: function () { fitted = ''; if (mode === 'menu' && land && ground()) setup(4); }, get net() { return net; }, end: function () { leave(); pl.forEach(function (p) { wipe(p); gone(p.lab); }); cv.removeEventListener('pointerdown', down); root.removeEventListener('pointermove', move); root.removeEventListener('pointerup', up); root.removeEventListener('pointercancel', up); X.el.classList.remove('mi-pk'); own.forEach(function (o) { o.dispose(); }); } };
  });
})(window);
