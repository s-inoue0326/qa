// 建物の中（本人 12-28「家の近くの灯台の中が無いので建物の中も作ってください」）：灯台（1階・2階・屋上）と、町の ドアがある建物
//  ドアまで歩くと そのまま入る（問題も、選ぶ画面も出ない）。へやは入る時に作り、出る時に消す（古い iPad でも 重くならないように）
//  へやは 世界のずっと東（x＝IN から先、1つごとに GAP）に作る。外は遠くて見えないので、けしたり もどしたりしなくてよい。かべは 内がわの面だけなので、カメラの前のかべは 自然に見えなくなる
(function (root) {
  'use strict';
  var IN = 1000, GAP = 60, W = 11, D = 9, UP = 4;                                // へやは W×D マス、かべの高さ UP。奥が -z、手前（出口）が +z
  // map の字：. ゆか、u 上への階段、x 宝箱（soto.js が置く）、ほかは KAGU の家具。wall・floor＝[もよう, 色]、win＝窓のある x、sea＝窓から海
  var KAGU = { d: 'tsukue', i: 'isu', t: 'tana', l: 'lamp', p: 'ueki', h: 'hana', s: 'sofa', v: 'tv', k: 'kotatsu', b: 'piano', y: 'daidokoro', a: 'pandai', c: 'pankan', m: 'maruta', r: 'kirikabu', o: 'tokei', w: 'suiso', e: 'reizoko', q: 'kuma', g: 'gaitou', z: 'kai', f: 'hata' };
  var ROOM = [
    { k: 'todai1', wall: [15, '#ffffff'], belt: '#ea4b45', floor: [16, '#ffffff'], win: [2, 8], sea: 1, up: 1, map: ['.ttt.uu.ttl', '.....uu....', 'd.........p', 'i..........', '...........', '..........w', 'f..........', 'z.........z', '...........'] },
    { k: 'todai2', wall: [15, '#ffffff'], belt: '#ea4b45', floor: [7, '#ffffff'], win: [2, 8], sea: 1, up: 1, down: 1, map: ['mm...uu...l', 'm....uu....', '........x..', '...........', '...........', '...........', '...........', 'z.........m', 'l.........m'] },
    { k: 'ie', wall: [15, '#fff1d6'], belt: '#96613a', floor: [7, '#ffffff'], win: [3, 7], map: ['ttp.v..e.y.', '...........', '....k......', '...........', 's.........d', '..........i', '...........', 'q.........h', 'l.........p'] },
    { k: 'ie2', wall: [15, '#ffd3e3'], belt: '#ff93c0', floor: [7, '#ffffff'], win: [2, 8], map: ['p..b.b..t.l', '...........', '...........', 'd.........w', 'i..........', '...........', 's.........h', '..........h', 'h.........p'] },
    { k: 'pan', wall: [15, '#ffeec2'], belt: '#e0563f', floor: [16, '#fff0dc'], win: [2, 8], map: ['e.y.y.y..t.', '...........', '...........', 'a.a.a......', '..........c', '..........c', '..........d', 'p.........i', 'l.........p'] },
    { k: 'fusha', wall: [15, '#ffffff'], belt: '#96613a', floor: [7, '#ffffff'], win: [5], map: ['mm.......mm', 'm.........m', '...........', 'r..........', '...........', '..........r', 'd..........', 'i.........p', 'l.........l'] },
    { k: 'tosho', wall: [6, '#ffffff'], belt: '#96613a', floor: [7, '#ffffff'], win: [5], map: ['tttt...tttt', '...........', 't.........t', 't.........t', 't...d.d...t', 't...i.i...t', '...........', 'p.........p', 'l.........l'] },
    { k: 'tokei', wall: [6, '#ffffff'], belt: '#ffd93b', floor: [5, '#ffffff'], win: [2, 8], map: ['l...o.o...l', '...........', 't.........t', 't.........t', '...........', 'd..........', 'i.........r', '...........', 'p.........p'] }
  ], NO = {}; ROOM.forEach(function (r, i) { r.i = i; NO[r.k] = i; });
  function ch(r, x, z) { return r.map[z] && r.map[z][x] || ''; }
  // うまっているか（へやの中のマス）。階段は 手前から うまっている
  function wallAt(x, y, z) { if (y < 0) return true; var i = Math.floor((x - IN + 5) / GAP), r = ROOM[i]; if (!r) return true; x -= IN + i * GAP; if (x < 0 || x >= W || z < 0 || z >= D) return y < 12; var c = ch(r, x, z); if (c === 'u') return y < 3; if (c === 'x') return y < 1; return !!KAGU[c] && y < (c === 'm' ? 1 : 2) && c !== 'h' && c !== 'l' && c !== 'z' && c !== 'f'; }
  function has(k) { return k in NO; }

  // o＝{ T3, scene, V, C, still, snd, day(), tall(), fade(f), out(目じるしの番号のない k → 出る場所), top＝灯台の上 { at:[x,y,z], yaw, hatch:[x,z], c:[x,z], y }, msg }
  function make(o) {
    var T3 = o.T3, K = o.V.kit, C = o.C, N = { room: null, at: null }, g = null, zones = [], armed = null, busy = false, ray = null, spin = 0, turn = 0, WHITE = [1, 1, 1], L1 = [1, 1, 1, 1], L0 = [0, 0, 0, 0], signs = {};
    function sign(t, a) {                                                          // やじるしと ひらがな。a＝向き（上 0、下 1）
      if (signs[t]) return signs[t]; var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 256; c.height = 112; x.fillStyle = '#ffe27a'; x.strokeStyle = '#4a2f1a'; x.lineWidth = 8; x.beginPath(); x.rect(6, 6, 244, 100); x.fill(); x.stroke(); x.fillStyle = '#4a2f1a'; x.save(); x.translate(54, 56); if (a) x.rotate(Math.PI); x.beginPath(); [[0, -34], [30, 0], [12, 0], [12, 32], [-12, 32], [-12, 0], [-30, 0]].forEach(function (p) { x.lineTo(p[0], p[1]); }); x.fill(); x.restore(); x.font = '900 50px sans-serif'; x.textBaseline = 'middle'; x.fillText(t, 94, 59, 146); var m = new T3.CanvasTexture(c); m.colorSpace = T3.SRGBColorSpace; return signs[t] = m;
    }
    function board(t, a, x, y, z, to) { var s = new T3.Sprite(new T3.SpriteMaterial({ map: sign(t, a), transparent: true, depthTest: false })); s.scale.set(1.9, 0.83, 1); s.position.set(x, y, z); s.renderOrder = 5; to.add(s); return s; }
    function box(u, a, b, c, t, k) { K.F.forEach(function (d, f) { if (f === 1) return; u.face(d.v.map(function (v) { return [v[0] ? b[0] : a[0], v[1] ? b[1] : a[1], v[2] ? b[2] : a[2]]; }), t, k || WHITE, [d.l, d.l, d.l, d.l], c || L0); }); }
    function build(i, from) {
      var r = ROOM[i], X = IN + i * GAP, u = new K.Out(), x, y, z, cells = {}, wc = K.rgb(r.wall[1]), bc = K.rgb(r.belt), fc = K.rgb(r.floor[1]); g = new T3.Group(); zones = [];
      for (z = 0; z < D; z++) for (x = 0; x < W; x++) { var s = (x === 0 || x === W - 1 ? 0.88 : 1) * (z === 0 ? 0.88 : 1); u.face([[x, 0, z + 1], [x + 1, 0, z + 1], [x + 1, 0, z], [x, 0, z]], r.floor[0], fc, [s, s, s, s], L0); }
      // かべ：内がわだけ。1段目と いちばん上は 帯の色
      for (y = 0; y < UP; y++) { var e = y === 0 || y === UP - 1, t = e ? 1 : r.wall[0], k = e ? bc : wc; for (x = 0; x < W; x++) { u.face([[x, y, 0], [x + 1, y, 0], [x + 1, y + 1, 0], [x, y + 1, 0]], t, k, [0.95, 0.95, 0.95, 0.95], L0); u.face([[x + 1, y, D], [x, y, D], [x, y + 1, D], [x + 1, y + 1, D]], t, k, [0.8, 0.8, 0.8, 0.8], L0); } for (z = 0; z < D; z++) { u.face([[0, y, z + 1], [0, y, z], [0, y + 1, z], [0, y + 1, z + 1]], t, k, [0.8, 0.8, 0.8, 0.8], L0); u.face([[W, y, z], [W, y, z + 1], [W, y + 1, z + 1], [W, y + 1, z]], t, k, [0.86, 0.86, 0.86, 0.86], L0); } }
      // かべの あつみ（上から見える所）
      [[-0.4, -0.4, W + 0.4, 0], [-0.4, 0, 0, D], [W, 0, W + 0.4, D]].forEach(function (q) { u.face([[q[0], UP, q[3]], [q[2], UP, q[3]], [q[2], UP, q[1]], [q[0], UP, q[1]]], 1, bc, L1, L0); });
      r.win.forEach(function (x) { box(u, [x - 0.1, 1.3, 0], [x + 1.1, 2.75, 0.1], null, 1, K.rgb('#96613a')); u.face([[x, 1.42, 0.11], [x + 1, 1.42, 0.11], [x + 1, 2.63, 0.11], [x, 2.63, 0.11]], 1, K.rgb('#9fdcff'), L1, L0); if (r.sea) u.face([[x, 1.42, 0.12], [x + 1, 1.42, 0.12], [x + 1, 1.95, 0.12], [x, 1.95, 0.12]], 1, K.rgb('#3f9fe6'), L1, L0); box(u, [x + 0.46, 1.42, 0.1], [x + 0.54, 2.63, 0.16], null, 1, K.rgb('#96613a')); });
      for (z = 0; z < D; z++) for (x = 0; x < W; x++) { var q = ch(r, x, z), b = KAGU[q] && C.KEY[KAGU[q]]; if (!b) continue; cells[x + ',0,' + z] = b.id * 4 + (b.s && z > 0 && z < D - 1 ? x === 0 ? 1 : x === W - 1 ? 3 : 0 : 0); if (b.tall) cells[x + ',1,' + z] = C.FILL * 4 + 1; }
      if (r.up) { x = r.map[0].indexOf('u'); for (y = 0; y < 5; y++) { box(u, [x, 0, 1.6 - y * 0.4], [x + 2, (y + 1) * 0.5, 2 - y * 0.4], null, 7); box(u, [x + 0.3, (y + 1) * 0.5, 1.62 - y * 0.4], [x + 1.7, (y + 1) * 0.5 + 0.03, 2 - y * 0.4], null, 1, K.rgb('#ea4b45')); } zones.push({ t: r.k === 'todai2' ? 'top' : 'todai2', x: x + 1, z: 2.35, r: 0.95 }); board('うえへ', 0, x + 1, 1.7, 2.1, g); }
      if (r.down) { x = 8; box(u, [x - 0.1, 0.01, D - 1.35], [x + 1.6, 0.06, D - 0.05], null, 1, K.rgb('#3a2413')); for (y = 0; y < 3; y++) box(u, [x + 0.05 + y * 0.5, 0.05, D - 1.2], [x + 0.45 + y * 0.5, 0.1 + 0.08 * y, D - 0.2], null, 5); zones.push({ t: 'todai1', x: x + 0.75, z: D - 0.7, r: 0.8, back: 1 }); board('したへ', 1, x + 0.75, 1.5, D - 0.5, g); }
      else { box(u, [W / 2 - 0.9, 0.01, D - 1], [W / 2 + 0.9, 0.06, D - 0.02], null, 1, K.rgb('#ffe27a')); zones.push({ t: 'out', x: W / 2, z: D - 0.45, r: 0.8 }); board('そとへ', 1, W / 2, 1.5, D - 0.3, g); }
      g.add(new T3.Mesh(K.geo(u), K.M)); g.add(o.V.lot(cells)); g.position.set(X, 0, 0); o.scene.add(g); zones.forEach(function (q) { q.x += X; }); N.room = r; N.look();
      return X;
    }
    function drop() { if (!g) return; o.scene.remove(g); g.traverse(function (m) { if (m.geometry && !m.isSprite) m.geometry.dispose(); if (m.isSprite) m.material.dispose(); }); g = null; N.room = null; zones = []; }
    // へやの中は いつも明るい。まわりは 暗い色
    N.look = function () { if (!N.room) return; o.V.day(true); o.lamp(); o.scene.background = new T3.Color('#2a2438'); };
    function place(A, x, y, z, yaw, aim) { A.player.put(x, y + 0.02, z, yaw); A.cam.aim = aim || null; A.cam.snap(yaw); if (o.moved) o.moved(); }
    function room(A, k, from) { drop(); var i = NO[k], X = build(i, from), r = ROOM[i], x = W / 2, z = D - 2.3; if (from === 'down') { x = r.map[0].indexOf('u') + 1; z = 3.9; } else if (r.down) { x = 6.4; z = D - 2.2; } place(A, X + x, 0, z, 0, {}); N.size(A); }
    N.size = function (A) { if (N.room && A) A.cam.aim = { yaw: 0, pitch: o.tall() ? 0.95 : 0.82, dist: o.tall() ? 11 : 8.6 }; };        // 画面を回した時も 合わせ直す
    // 灯台の上：外の世界の 本物の灯台の てっぺんに立つ。海の方を見る
    function top(A) { drop(); o.V.day(o.day()); o.lamp(); var t = o.top; N.at = 'top'; place(A, t.at[0], t.at[1], t.at[2], t.yaw, { yaw: t.yaw, pitch: 0.24, dist: 5.6 }); zones = [{ t: 'todai2', x: t.hatch[0], z: t.hatch[1], r: 0.8, from: 'down' }]; if (!N.sg) { N.sg = new T3.Group(); board('したへ', 1, t.hatch[0], t.at[1] + 1.5, t.hatch[1], N.sg); var u = new K.Out(); box(u, [t.hatch[0] - 0.6, t.at[1] + 0.01, t.hatch[1] - 0.6], [t.hatch[0] + 0.6, t.at[1] + 0.06, t.hatch[1] + 0.6], null, 1, K.rgb('#3a2413')); N.sg.add(new T3.Mesh(K.geo(u), K.M)); } o.scene.add(N.sg); o.msg('灯台《とうだい》の てっぺんだ！<br>海《うみ》が 見《み》えるよ。', 3600); }
    function untop() { if (N.at !== 'top') return; N.at = null; zones = []; if (N.sg) o.scene.remove(N.sg); }
    function go(A, f) { var n = ++turn; busy = true; armed = null; o.snd('tap'); o.fade(function () { if (n !== turn) return; try { f(); } finally { armed = false; busy = false; } }); }   // 幕の間に「家へ」を押したら、入るのをやめる
    N.board = board;
    // ドアから入る。door＝{ k, x, z, dx, dz }（ドアのまん中と、外の向き）
    N.enter = function (A, door) { N.door = door; go(A, function () { untop(); room(A, door.k); }); };
    N.leave = function (A) { turn++; var was = N.room || N.at; drop(); untop(); if (was) { o.V.day(o.day()); o.lamp(); if (A) A.cam.aim = null; } busy = false; };
    N.solid = wallAt; Object.defineProperty(N, 'busy', { get: function () { return busy; } }); Object.defineProperty(N, 'zones', { get: function () { return zones; } });
    // 屋上で 明かりをつける
    N.near = function (q) { if (N.at !== 'top' || ray && ray.visible) return null; return Math.hypot(q.x - o.top.c[0], q.z - o.top.c[1]) < 3.4 ? N : null; };
    N.shine = function () {
      if (!ray) { ray = new T3.Group(); var m = new T3.MeshBasicMaterial({ color: '#fff2a0', transparent: true, opacity: 0.2, depthWrite: false, fog: false }), c = new T3.CylinderGeometry(3.6, 0.3, 46, 12, 1, true); c.rotateZ(-Math.PI / 2); c.translate(23.6, 0, 0); c.rotateZ(0.1); [0, 1].forEach(function (i) { var b = new T3.Mesh(c, m); b.rotation.y = i * Math.PI; ray.add(b); }); ray.position.set(o.top.c[0], o.top.y + 2.4, o.top.c[1]); o.scene.add(ray); } ray.visible = true; spin = 20;
      o.snd('win'); o.msg('明《あ》かりが ついた！<br>灯台《とうだい》は 夜《よる》の海《うみ》で、船《ふね》に「ここが 陸《りく》だよ」と 光《ひかり》で 知《し》らせるよ。' + (root.Tsuna && root.Tsuna.did('todai') ? '<br>光《ひかり》は、よその 世界《せかい》の 海《うみ》にも とどいたみたい！' : ''), 8000);
    };
    N.tick = function (dt, A) {
      if (ray && ray.visible) { if (!o.still) ray.rotation.y += dt * 0.7; if ((spin -= dt) < 0) ray.visible = false; }
      var q = A.player; if (busy) return;
      if (N.room && q.x < IN - 100 || N.at === 'top' && (q.x > IN - 100 || q.y < o.top.at[1] - 3)) { N.leave(A); return; }                    // 「家へ」を押した・上から とびおりた
      var z = null; zones.forEach(function (t) { if (Math.hypot(q.x - t.x, q.z - t.z) < t.r) z = t; }); if (!z) { armed = true; return; } if (!armed) return;
      go(A, function () { if (z.t === 'out') { var d = N.door; N.leave(A); place(A, d.x + d.dx * 1.9, d.y || 0, d.z + d.dz * 1.9, Math.atan2(d.dx, d.dz)); } else if (z.t === 'top') top(A); else { untop(); room(A, z.t, z.back || z.from ? 'down' : ''); } });
    };
    return N;
  }
  root.TochiNaka = { IN: IN, GAP: GAP, W: W, D: D, ROOM: ROOM, NO: NO, KAGU: KAGU, has: has, solid: wallAt, make: make }; if (typeof module !== 'undefined' && module.exports) module.exports = root.TochiNaka;
})(typeof window !== 'undefined' ? window : globalThis);
