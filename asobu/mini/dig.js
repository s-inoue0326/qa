// 宝ほりアイランド：上から見た地図で宝の場所を覚え、空に浮かぶブロックの島を掘る。島の作り方と結果は dig_core.js
(function (root) {
  'use strict';
  // 人数ごとに 掘る地図（1人ずつ 自分の学年の島を、同じ枚数）
  var PICK = [0, [0, 1, 2, 3, 4], [0, 2, 4], [1, 4], [1, 4]];
  // 地図の絵（1マス 20）
  var ICON = {
    tree: '<path d="M8.6 12h2.8v6H8.6z" fill="#8a5230"/><path d="M4 3h12v10H4z" fill="#1f8a3c"/><path d="M6 5h2v2H6zM12 8h2v2h-2z" fill="#e8483f"/>',
    house: '<path d="M4 9h12v9H4z" fill="#fff" stroke="#4a3a2a"/><path d="M2 10 10 2l8 8z" fill="#e8483f" stroke="#4a3a2a"/><path d="M8.5 13h3v5h-3z" fill="#a9683a"/>',
    flag: '<path d="M5 2h2v16H5z" fill="#fff" stroke="#4a3a2a" stroke-width=".8"/><path d="M7 3h10v7H7z" fill="#2f86e8"/><path d="M10 5h3v3h-3z" fill="#ffc62e"/>',
    mush: '<path d="M8 11h4v7H8z" fill="#fff" stroke="#4a3a2a" stroke-width=".8"/><path d="M3 11c0-10 14-10 14 0z" fill="#b05ce0"/><path d="M6 6h2v2H6zM11 5h2v2h-2z" fill="#fff"/>'
  };
  // 地図の色：草2つ・水や穴・ふち
  var MAP = [['#c9ec9a', '#e2f7bd', '#6cc7ee', '#7a9a4e'], ['#ffe3a4', '#fff1c9', '#3fb8e0', '#b08a4a'], ['#e3f1ff', '#ffffff', '#74b6ea', '#8aa3c4'], ['#cfd2ee', '#e6e8fa', '#4d4590', '#7d81b0']], MI = 0;
  function map(G, deep) {
    var n = G.n, h = '', K = MAP[MI]; for (var z = 0; z < n; z++) for (var x = 0; x < n; x++) h += '<path d="M' + x * 20 + ' ' + z * 20 + 'h20v20h-20z" fill="' + (G.wet(x, z) ? K[2] : K[(x + z) % 2 ? 0 : 1]) + '" stroke="' + K[3] + '" stroke-width=".7"/>';
    G.marks.forEach(function (m) { h += '<g transform="translate(' + m.x * 20 + ' ' + m.z * 20 + ')">' + ICON[m.k] + '</g>'; });
    G.tr.forEach(function (o) { h += '<g transform="translate(' + o.x * 20 + ' ' + o.z * 20 + ')"><path d="M4 4 16 16M16 4 4 16" stroke="#d8221f" stroke-width="4.2" stroke-linecap="round"' + (o.got ? ' opacity=".25"' : '') + '/>' + (deep && !o.got ? '<circle cx="15.2" cy="15" r="4.8" fill="#2b2340"/><text x="15.2" y="17.7" font-size="7.6" font-weight="900" text-anchor="middle" fill="#fff">' + o.d + '</text>' : '') + '</g>'; });
    return '<svg class="dg-svg" viewBox="-2 -2 ' + (n * 20 + 4) + ' ' + (n * 20 + 4) + '" role="img" aria-label="宝の地図"><path d="M-2-2h' + (n * 20 + 4) + 'v' + (n * 20 + 4) + 'h-' + (n * 20 + 4) + 'z" fill="#7a5b2a"/>' + h + '</svg>';
  }
  root.Mini.add('dig', async function (X) {
    var T3 = X.T3, C = root.DigCore, F = X.F, a = await Promise.all([X.load('dig'), X.load('../race/m/props.glb'), X.load('../race/m/ghost.glb'), X.load('../race/m/grass.glb'), X.load('../race/m/water.glb')]), P = a[0], R = a[1], art = X.opt.art || {};
    var S = X.team({}), team = null, sc = X.scene, cam = X.cam, mode = 'menu', G = null, t = 0, who = 0;

    // ---- 空 ----
    X.sky('#2f9df0', '#bfeaff', '#e9f8ff'); sc.fog = new T3.Fog('#bfe8ff', 40, 130);
    function at(m, x, y, z) { m.position.set(x, y, z); return m; }
    var clouds = X.many(R.cloud, [[-15, -10, -15, 0, 0.8], [13, -11, -17, 1, 0.9], [1, -15, -7, 0, 1], [-10, -14, 1, 2, 0.6], [11, -15, 1, 0, 0.7], [-26, 1, -40, 0, 1.3], [24, 3, -44, 0, 1.3]]); sc.add(clouds);
    var isles = [[-17, -5, -21, 0.4, 1], [18, -6.5, -24, 2, 1.1], [3, -3.5, -44, 1, 1.4]].map(function (v) { var m = X.mesh(P.isle); at(m, v[0], v[1], v[2]); m.rotation.y = v[3]; m.scale.setScalar(v[4]); sc.add(m); return m; }), balloon = X.mesh(R.balloon); at(balloon, 11, 1, -26); balloon.scale.setScalar(0.7); sc.add(balloon);

    // ---- 島 ----
    var isl = new T3.Group(), body = X.mesh(P.body), floor = X.mesh(P.floor), blocks = [], marks = {}, items = [], M = new T3.Matrix4(), Z0 = new T3.Matrix4().makeScale(0, 0, 0), col = new T3.Color(), turn = 0; sc.add(isl); isl.add(body, floor);
    for (var d = 0; d < 3; d++) { var im = new T3.InstancedMesh(P['b' + d].g, X.mat, 36); im.frustumCulled = false; im.userData.d = d; blocks.push(im); isl.add(im); }
    var pool = new T3.InstancedMesh(new T3.BoxGeometry(1, 0.7, 1), new T3.MeshLambertMaterial({ color: '#3fb8e0' }), 9), deepY = 0; pool.frustumCulled = false; isl.add(pool);      // 掘れないマスの 水・穴の底
    ['tree', 'house', 'flag', 'mush'].forEach(function (k) { marks[k] = X.mesh(P[k]); marks[k].scale.setScalar(0.85); isl.add(marks[k]); });
    var cur = new T3.Mesh(new T3.BoxGeometry(1.06, 0.1, 1.06), new T3.MeshBasicMaterial({ color: '#ff2e88', transparent: true, opacity: 0.75, depthTest: false })); cur.renderOrder = 3; cur.visible = false; isl.add(cur);
    function lx(x) { return x - (G.n - 1) / 2; }
    function topY(x, z) { return -G.dug[z * G.n + x]; }
    function standY(x, z) { return Math.max(-1, topY(x, z)); }                                     // 深い穴でも、子供は見える高さに
    function build() {
      var n = G.n; blocks.forEach(function (im, d) { im.count = n * n; for (var i = 0; i < n * n; i++) { var x = i % n, z = Math.floor(i / n); im.setMatrixAt(i, !d && G.wet(x, z) ? Z0 : M.makeTranslation(lx(x), -d, lx(z)).multiply(P['b' + d].m)); im.setColorAt(i, col.set((x + z) % 2 ? DARK : '#ffffff')); } im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); });
      var k = 0; for (var j = 0; j < n * n; j++) if (G.wet(j % n, Math.floor(j / n))) pool.setMatrixAt(k++, M.makeTranslation(lx(j % n), -0.6 + deepY, lx(Math.floor(j / n)))); pool.count = k; pool.visible = !!k; pool.instanceMatrix.needsUpdate = true;
      body.scale.set(n, n * 1.05, n); body.position.y = -3; floor.scale.set(n, 1, n); floor.position.y = -3 + 0.02; Object.keys(marks).forEach(function (k) { marks[k].visible = false; }); G.marks.forEach(function (m) { var o = marks[m.k]; o.visible = true; at(o, lx(m.x), 0, lx(m.z)); });
      items.forEach(function (o) { isl.remove(o.m); }); items = [];
    }
    G = C.make(C.LEVELS.b[1]); build();
    // ---- 面 ----
    var ISLE = isles.map(function (h) { return h.position.toArray(); }), DARK = '#d9dfcf', MP = {}, POOL = [null, ['#2fb4e0', 0], ['#7cc4f2', 0.08], ['#3a3278', -0.28]];
    // 「すること」の 石の板：広い画面は 左の手前、縦長は 島の下に うかぶ
    var yu = X.yuka(5), slab = new T3.Mesh(new T3.BoxGeometry(5.3, 0.5, 2.4), new T3.MeshLambertMaterial({ color: '#8c93b8' })); slab.position.y = -0.29; var ita = new T3.Group(); ita.add(slab, yu); sc.add(ita);
    async function men(m, i) {
      var D = root.Men, w = await D.set(X, m, { big: [[-10.8, -7, -4.5, 0.4, 0.85], [11.6, -8.6, -5.4, -0.4, 0.75], [3, -3.5, -44, 0, 2]], mid: [[-8, -7, -2.6, 0, 0.8], [8.8, -8.6, -3, 0, 0.8], [7, -3.5, -42, 0, 1.6]], low: [[-11.5, -7, -1.6, 0, 1], [12.5, -8.6, -2, 0, 1]], air: [[-16, -17, -13, 0, 0.7], [15, -19, -16, 1, 0.8], [-9, -17, 3, 2, 0.6], [13, -18, 2, 0, 0.6], [2, -22, -18, 0, 0.7]] }, [clouds, balloon], 14);
      MI = i; isles.forEach(function (h, j) { h.position.set.apply(h.position, w && j < 2 ? [[-10, -7, -4], [10.5, -8.6, -4]][j] : ISLE[j]); }); MP = w ? w.P : {}; DARK = w ? '#dadde6' : '#d9dfcf'; COL[0] = w ? [w.top, w.side] : GRASS; var c = w && { green: w.top, brown: w.side, gray: m.id === 'sabaku' ? '#c98f58' : w.side, blue: w.side }; blocks.concat(body, isles).forEach(function (h) { D.tint(X, h, c); });
      if (w) { pool.material.color.set(POOL[i][0]); deepY = POOL[i][1]; } G = C.make(C.LEVELS.b[1], null, i); pos.x = pos.z = 0; build();
    }

    // ---- 子供（2人目は おばけの仲間） ----
    var pics = await Promise.all([X.pic(art.idle, 1.75), X.pic(art.joy || art.idle, 1.75)]), kid = new T3.Group(), pals = a.slice(2).map(function (g) { return X.mesh(g.sit); }), sh = X.shadow(1, 0.8), joy = 0, hop = null, pos = { x: 0, z: 0 }, wp = new T3.Vector3(), next = null; pics.forEach(function (p) { if (p) kid.add(p); }); pals.forEach(function (m) { m.scale.setScalar(1.15); kid.add(m); }); sc.add(kid, sh);
    function world(x, z, y) { return isl.localToWorld(wp.set(lx(x), y, lx(z))).clone(); }

    // ---- カメラ ----
    var cd = null; function camera(dt) { var tall = cam.aspect < 0.9, n = G.n, tn, d; cam.fov = 36; cam.updateProjectionMatrix(); tn = Math.tan(18 * Math.PI / 180); d = Math.max((n * 0.5 + 2.3) / tn, (n * 0.74 + 0.7) / (tn * cam.aspect)); cd = cd == null ? d : cd + (d - cd) * (1 - Math.exp(-dt * 4)); var e = 0.92; var hw = tn * d * cam.aspect; ita.visible = mode !== 'menu'; if (tall) ita.position.set(0, -4.2, n * 0.5 + 1.5); else ita.position.set(-hw + 2.75, -2.7, n * 0.5 + 0.3); ita.scale.setScalar(tall ? 0.9 : 0.85); cam.position.set(mode === 'menu' ? Math.sin(t * 0.3) * 4 : 0, Math.sin(e) * cd - 0.6, Math.cos(e) * cd); cam.lookAt(0, tall ? -2.3 : -0.7, 0); }

    // ---- 1コマ ----
    function tick(dt) {
      t += dt; joy = Math.max(0, joy - dt); isles.forEach(function (m, i) { m.position.y += Math.sin(t * 0.6 + i * 2) * 0.002; }); clouds.position.x = Math.sin(t * 0.08) * 3; balloon.position.y = 1 + Math.sin(t * 0.5) * 0.5;
      var goal = turn * Math.PI / 2, df = goal - isl.rotation.y; if (Math.abs(df) > 0.001) isl.rotation.y += Math.sign(df) * Math.min(Math.abs(df), dt * 1.5); isl.position.y = Math.sin(t * 0.9) * 0.05; isl.updateMatrixWorld(true);
      if (hop) { hop.t += dt / (hop.big ? 0.42 : 0.3); var u = Math.min(1, hop.t), p = world(hop.x, hop.z, standY(hop.x, hop.z)); kid.position.lerpVectors(hop.p0, p, u); kid.position.y += Math.sin(u * Math.PI) * (hop.big ? 1.9 : 1.2); if (u === 1) { var h = hop; hop = null; pos.x = h.x; pos.z = h.z; if (h.f) h.f(); } } else kid.position.copy(world(pos.x, pos.z, standY(pos.x, pos.z)));
      if (pics[0]) pics[0].visible = who === 0 && !(joy && pics[1]); if (pics[1]) pics[1].visible = who === 0 && !!joy; pals.forEach(function (m, i) { m.visible = who === i + 1; }); kid.visible = mode !== 'menu'; sh.visible = kid.visible && !hop; sh.position.set(kid.position.x, kid.position.y + 0.03, kid.position.z);
      items.forEach(function (o) { o.t += dt; var y = o.y + Math.min(1, o.t * 2.2) * (o.t < 1.5 ? 2.1 : 2.1 - Math.min(1, (o.t - 1.5) * 2) * 1.7); o.m.position.y = y; o.m.rotation.y = X.still ? 0 : o.t * (o.t < 1.5 ? 5 : 0.8); o.m.scale.setScalar(o.t < 1.5 ? 1.25 : 0.72); });
      if (cur.visible && G) { cur.position.set(lx(cc.x), topY(cc.x, cc.z) + 0.06, lx(cc.z)); cur.material.opacity = mode === 'dig' ? 0.75 : 0; } camera(dt);
    }

    // ---- 掘る ----
    var GRASS = ['#7ed957', '#b9743f'], COL = [GRASS, ['#c07c46', '#a5632f'], ['#9aa7bd', '#b7c2d4']];
    function go(x, z) {
      if (mode !== 'dig') return; if (hop) { next = [x, z]; return; } if (G.mark(x, z) || G.wet(x, z)) { X.tone(220, 0.1, 0.1, 'square'); return X.msg('ここは掘《ほ》れない', 'dg', 0.8); } var o = G.at(x, z); if (o && o.got || G.dug[z * G.n + x] >= C.H) return;
      X.tip(''); hop = { x: x, z: z, t: 0, p0: kid.position.clone(), f: function () { smash(x, z); } }; X.tone(330, 0.12, 0.05, 'triangle', 520);
    }
    function smash(x, z) {
      var r = G.dig(x, z); if (!r) return; var d = r.d - 1, im = blocks[d], w = world(x, z, -d); im.setMatrixAt(z * G.n + x, Z0); im.instanceMatrix.needsUpdate = true;
      for (var i = 0; i < 18; i++) X.dot(w.x + (Math.random() - 0.5) * 0.8, w.y - Math.random() * 0.5, w.z + (Math.random() - 0.5) * 0.8, (Math.random() * 2 - 1) * 3, 2 + Math.random() * 4, (Math.random() * 2 - 1) * 3, 0.12 + Math.random() * 0.16, COL[d][i % 2], 0.8 + Math.random() * 0.4, 14); X.noise(0.16, 0.34, d === 2 ? 1500 : 700); X.tone(d === 2 ? 170 : 120, 0.16, 0.3, 'sine', 50);
      if (r.find) return found(r.find, w); if (r.miss) { why = 'ほかを掘《ほ》ったので 銀《ぎん》'; X.msg('ここには ない', 'dg', 0.8); } else if (r.more) X.msg('もっと下《した》だよ', 'dg ok', 0.8); if (next) { var q = next; next = null; go(q[0], q[1]); }
    }
    function found(o, w) {
      mode = 'show'; next = null; var gold = o.got === 2, m = X.mesh(P[o.k] || MP[o.k]); m.position.set(lx(o.x), topY(o.x, o.z), lx(o.z)); isl.add(m); items.push({ m: m, y: topY(o.x, o.z), t: 0 }); joy = 1.5; X.snd(gold ? 'friend' : 'get'); X.burst(w.x, w.y + 1, w.z, gold ? 40 : 14, 4, gold ? null : ['#dfe6f2', '#ffffff', '#aebbd0']); X.msg(gold ? '見《み》つけた！<small>地図《ちず》どおり 金《きん》</small>' : '見《み》つけた！<small>' + why + '</small>', gold ? 'ok dg' : 'dg', 1.4);
      log.push({ who: who, gold: gold }); var e = X.hud.querySelectorAll('.dg-t i')[G.lv.t - G.left() - 1]; if (e) e.className = gold ? 'g' : 's'; if (corner()) corner().innerHTML = map(G, G.lv.deep > 1);
      X.later(function () { if (G.left()) mode = 'dig'; else { var f = done; done = null; if (f) f(); } }, 1500);
    }

    // ---- 指・コントローラー ----
    var cv = X.$('canvas'), ray = new T3.Raycaster(), v2 = new T3.Vector2(), cc = { x: 0, z: 0 };
    // 触ったマスは、島の上の面で決める（穴の奥の壁や手前のふちに当たっても、見えている穴のマスになる）。手前の横の面は、いちばん手前の列
    var inv = new T3.Matrix4(), rl = new T3.Ray(); function cellAt(r) { rl.copy(r).applyMatrix4(inv.copy(isl.matrixWorld).invert()); var n = G.n, k = -rl.origin.y / rl.direction.y, x, z; if (!(k > 0)) return null; x = rl.origin.x + rl.direction.x * k + n / 2; z = rl.origin.z + rl.direction.z * k + n / 2; if (x < -2.4 || z < -2.4 || x > n + 2.4 || z > n + 2.4) return null; if (x < 0 || x >= n || z < 0 || z >= n) { var q = (-2.9 - rl.origin.y) / rl.direction.y, x2 = rl.origin.x + rl.direction.x * q + n / 2, z2 = rl.origin.z + rl.direction.z * q + n / 2; if (x2 < 0 || x2 >= n || z2 < 0 || z2 >= n) return null; } return [X.clamp(Math.floor(x), 0, n - 1), X.clamp(Math.floor(z), 0, n - 1)]; }
    function pd(e) { if (mode !== 'dig' || X.$('.mi-ov')) return; if (root.Sound) root.Sound.unlock(); cur.visible = false; ray.setFromCamera(v2.set(e.clientX / X.w * 2 - 1, 1 - e.clientY / X.h * 2), cam); var c = cellAt(ray.ray); if (c) go(c[0], c[1]); }
    cv.addEventListener('pointerdown', pd);
    function btn(k, on) { if (!on || mode !== 'dig') return; if (k === 'A') return cur.visible ? go(cc.x, cc.z) : (cur.visible = true); if (k === 'B') return peek(); if (!cur.visible) { cur.visible = true; return; } var d = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] }[k]; if (!d) return; for (var i = 0; i < turn % 4; i++) d = [-d[1], d[0]]; cc.x = X.clamp(cc.x + d[0], 0, G.n - 1); cc.z = X.clamp(cc.z + d[1], 0, G.n - 1); }       // 島が回っていても、画面の向きどおりに動かす

    // ---- 上の表示と地図 ----
    function corner() { return X.$('.dg-map'); }
    function pts() { return Array.from({ length: +S.n }, function (_, i) { return log.filter(function (x) { return x.who === i && x.st; }).reduce(function (n, x) { return n + x.st; }, 0); }); }
    function hud(no) { var o = X.$('.dg-top'); if (!o) { o = document.createElement('div'); o.className = 'dg-top'; X.hud.appendChild(o); } o.innerHTML = '<div class="dg-t"><span>' + F('地図《ちず》 ') + no + '／' + maps + '</span>' + Array(G.lv.t).fill('<i></i>').join('') + '</div>'; if (+S.n > 1) X.heads(pts(), '★'); var c = corner(); if (c) c.remove(); var b = X.$('.dg-peek'); if (b) b.remove(); }
    function panel(title, text, go) { return new Promise(function (ok) { var o = X.ov('<div class="mi-pn dg-pn"><h2>' + title + '</h2>' + map(G, G.lv.deep > 1) + '<div><p>' + text + '</p><div class="mi-c"><button class="go">' + go + '</button></div></div></div>'); o.querySelector('.go').onclick = function () { X.off(); ok(); }; }); }
    function deepText() { return G.lv.deep > 1 ? '<br>黒《くろ》い丸《まる》の数字《すうじ》は、掘《ほ》る回数《かいすう》' : ''; }
    async function peek() { if (mode !== 'dig' || G.lv.mode !== 'hide' || hop) return; mode = 'show'; if (G.clean) { var yes = await new Promise(function (ok) { var o = X.ov('<div class="mi-pn"><h2>地図《ちず》を見直《みなお》す？</h2><p>見直《みなお》すと、次《つぎ》に見《み》つける宝《たから》は 銀《ぎん》になるよ。</p><div class="mi-c"><button data-back>やめる</button><button class="go">見《み》る</button></div></div>'); o.querySelector('.go').onclick = function () { X.off(); ok(true); }; o.querySelector('[data-back]').onclick = function () { X.off(); ok(false); }; }); if (!yes) { mode = 'dig'; return; } why = '地図《ちず》を見直《みなお》したので 銀《ぎん》'; } G.peek(); await panel('宝《たから》の地図《ちず》', '木《き》や家《いえ》から いくつ目《め》かな？' + deepText(), 'もどる'); mode = 'dig'; }

    // ---- 1ゲーム：地図5枚 ----
    var why = '', log = [], done = null, maps = 5;
    async function game() {
      var re = X.re, pk, n; X.re = null; team = X.begin(S, re && re.st); n = team.n; pk = PICK[n]; maps = pk.length * n; log = X.log = re ? re.log : []; X.bgm(root.Bgm && root.Bgm.LOOP && root.Bgm.LOOP.puzzle ? 'puzzle' : 'field');
      for (var i = re ? re.i : 0; i < maps; i++) {
        who = (team.st + i) % n; X.mark({ i: i, st: team.st }); var lv = C.LEVELS[X.lv(S, who)][pk[Math.floor(i / n)]]; G = C.make(lv, null, MI); var hide = G.lv.mode === 'hide', tn = G.lv.turn; mode = 'show'; turn = hide ? 0 : tn; isl.rotation.y = turn * Math.PI / 2; build(); hop = next = null; pos.x = pos.z = 0; while (G.mark(pos.x, pos.z) || G.wet(pos.x, pos.z)) pos.x++; cc.x = cc.z = Math.floor(G.n / 2); cur.visible = false; hud(i + 1); if (n > 1) { X.turn(who, 1.2); hud(i + 1); await X.wait(900); }
        await panel(hide ? '宝《たから》の場所《ばしょ》を覚《おぼ》えよう' : tn ? '島《しま》の向《む》きが 地図《ちず》とちがうよ' : '地図《ちず》を見《み》ながら掘《ほ》ろう', (hide ? '木《き》や家《いえ》から いくつ目《め》かな？ 掘《ほ》るとき、地図《ちず》はかくれるよ。' + (tn ? '<br>そのあと、島《しま》が回《まわ》る！' : '') : tn ? '木《き》や家《いえ》を目印《めじるし》にして、頭《あたま》の中《なか》で地図《ちず》を回《まわ》そう。' : '赤《あか》いバツのところに 宝《たから》があるよ。') + deepText(), hide ? '覚《おぼ》えた！' : 'はじめる');
        if (!hide) { var c = document.createElement('div'); c.className = 'dg-map'; c.innerHTML = map(G, G.lv.deep > 1); X.hud.appendChild(c); }
        else { if (tn) { X.msg('島《しま》が回《まわ》るよ', 'ok', 1.6); turn = tn; X.tone(200, 1, 0.06, 'triangle', 420); await X.wait(tn * 1050 + 300); } var b = document.createElement('button'); b.className = 'dg-peek'; b.innerHTML = F('地図《ちず》を見直《みなお》す'); b.onclick = peek; X.hud.appendChild(b); }
        X.tip(''); mode = 'dig'; await new Promise(function (ok) { done = ok; }); X.tip(''); var g0 = G.tr.filter(function (o) { return o.got === 2; }).length, sr = g0 === G.tr.length ? 3 : g0 ? 2 : 1; log[log.length - 1].st = sr;   // この地図の星：全部 金で3つ
        if (n > 1) X.heads(pts(), '★'); if (i < maps - 1) { X.msg('全部《ぜんぶ》見《み》つけた！' + (n > 1 ? '<small>' + '★★★'.slice(0, sr) + '</small>' : ''), 'big', 1.2); await X.wait(1200); }
      }
      await finish();
    }
    async function finish() {
      mode = 'menu'; X.$('.mi-ps').style.display = 'none'; X.hud.querySelectorAll('.pt-s,.dg-top,.dg-map,.dg-peek').forEach(function (e) { e.style.display = 'none'; }); X.bgm('win'); X.burst(0, 3, 0, 70, 6);
      var v = pts(), many = v.length > 1, al = v.map(function (_, w) { return log.filter(function (x) { return x.who === w; }); }), g = al.map(function (l) { return l.filter(function (x) { return x.gold; }).length; }), r = g[0] / al[0].length, medal = r >= 0.9 ? '金《きん》メダル' : r >= 0.7 ? '銀《ぎん》メダル' : r >= 0.45 ? '銅《どう》メダル' : '宝《たから》';
      if (await X.done({ game: 'dig', lv: S.lv, t: '宝《たから》ほり 終《お》わり！', medal: medal, v: many ? v : [g[0]], u: many ? '★' : '／' + al[0].length, sub: g.map(function (x, i) { return '金《きん》の宝《たから》' + (many ? ' ' + x + '／' + al[i].length : ''); }), more: many ? '' : r >= 0.9 && S.lv !== 'd' ? '1つ上《うえ》の 学年《がくねん》も できそう！' : r < 0.45 ? '宝《たから》の場所《ばしょ》を、「木《き》の右《みぎ》へ2つ」のように 言葉《ことば》にすると覚《おぼ》えやすいよ。' : '地図《ちず》だけで見《み》つけた宝《たから》が 金《きん》になるよ。', right: Math.ceil(g[0] / 2), total: al[0].length, log: [] })) start();
    }
    async function start() {
      mode = 'menu'; who = 0; turn = 0; isl.rotation.y = 0; X.bgm('town'); await X.menu('宝《たから》ほりアイランド', '宝《たから》の 場所《ばしょ》を おぼえよう。<br>島《しま》を ほって みつけよう。', X.rows(), S); game();
    }
    return { men: men, start: start, guide: function () { return mode !== 'dig' || hop ? null : { k: 'dig', path: [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(function (q) { return X.px(q[0] * (G.n - 1) / 2, 0, q[1] * (G.n - 1) / 2); }), say: '宝《たから》は どこだった？ ブロックを タッチしてね' }; }, tick: tick, S: S, part: function (l) { return Math.ceil(l.filter(function (x) { return !x.who && x.gold; }).length / 2); }, go: go, peek: peek, mode: function () { return mode; }, get core() { return G; }, isl: isl, btn: btn, end: function () { cv.removeEventListener('pointerdown', pd); pool.geometry.dispose(); pool.material.dispose(); sc.fog = null; } };
  });
})(window);
