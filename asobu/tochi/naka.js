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
  // 村と家を つなぐ 地下の道（本人 12-29「今の村から地下通路から移動するとか、つながりがあった方が」）。へやと同じ しくみの、細長い1本道。奥（-z）が 家の地下、手前（+z）が 村。3秒ほどで ぬけられる長さ
  var MICHI = { k: 'michi', i: ROOM.length, w: 5, d: 12 };
  function ch(r, x, z) { return r.map[z] && r.map[z][x] || ''; }
  // うまっているか（へやの中のマス）。階段は 手前から うまっている
  function wallAt(x, y, z) { if (y < 0) return true; var i = Math.floor((x - IN + 5) / GAP), r = i === MICHI.i ? MICHI : ROOM[i]; if (!r) return true; x -= IN + i * GAP; if (r === MICHI) return (x < 0 || x >= r.w || z < 0 || z >= r.d) && y < 12; if (x < 0 || x >= W || z < 0 || z >= D) return y < 12; var c = ch(r, x, z); if (c === 'u') return y < 3; if (c === 'x') return y < 1; return !!KAGU[c] && y < (c === 'm' ? 1 : 2) && c !== 'h' && c !== 'l' && c !== 'z' && c !== 'f'; }
  function has(k) { return k in NO; }

  // o＝{ T3, scene, V, C, still, snd, day(), tall(), fade(f), out(目じるしの番号のない k → 出る場所), top＝灯台の上 { at:[x,y,z], yaw, hatch:[x,z], c:[x,z], y }, msg }
  function make(o) {
    var T3 = o.T3, K = o.V.kit, C = o.C, N = { room: null, at: null }, g = null, zones = [], armed = null, busy = false, hold = false, push = 0, ray = null, spin = 0, turn = 0, WHITE = [1, 1, 1], L1 = [1, 1, 1, 1], L0 = [0, 0, 0, 0], signs = {};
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
    // 灯台の印（入口・出口・村の絵で 同じ形。字が読めなくても 同じ道と分かる）と、行き先の絵
    function toudai(x, X, Y, k) { x.save(); x.translate(X, Y); x.scale(k, k); x.fillStyle = '#ffd93b'; [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(s * 7, -31); x.lineTo(s * 34, -42); x.lineTo(s * 34, -20); x.fill(); }); for (var i = 0; i < 5; i++) { x.fillStyle = i % 2 ? '#fff' : '#ea4b45'; x.beginPath(); var a = 15 - i * 1.6, b = 15 - (i + 1) * 1.6; x.moveTo(-a, 32 - i * 11); x.lineTo(a, 32 - i * 11); x.lineTo(b, 21 - i * 11); x.lineTo(-b, 21 - i * 11); x.fill(); } x.fillStyle = '#4a2f1a'; x.fillRect(-11, -26, 22, 4); x.fillStyle = '#fff2a0'; x.fillRect(-7, -38, 14, 12); x.fillStyle = '#ea4b45'; x.beginPath(); x.moveTo(-11, -38); x.lineTo(0, -50); x.lineTo(11, -38); x.fill(); x.restore(); }
    N.picture = function (src, x, y, z, k, to) {
      var c = document.createElement('canvas'), g = c.getContext('2d'), t, s, im = new Image(); c.width = 320; c.height = 200;
      function draw() { g.fillStyle = '#fff6dc'; g.strokeStyle = '#6b4322'; g.lineWidth = 12; g.beginPath(); g.rect(6, 6, 308, 188); g.fill(); g.stroke(); toudai(g, 58, 108, 1.35); if (im.naturalWidth) { var q = Math.min(190 / im.naturalWidth, 160 / im.naturalHeight); g.drawImage(im, 208 - im.naturalWidth * q / 2, 102 - im.naturalHeight * q / 2, im.naturalWidth * q, im.naturalHeight * q); } }
      draw(); t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; s = new T3.Sprite(new T3.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(1.6 * k, k, 1); s.position.set(x, y, z); s.renderOrder = 5; to.add(s); im.onload = function () { draw(); t.needsUpdate = true; }; im.src = o.img + src; s.userData.free = t; return s;
    };
    function buildMichi(back) {   // back＝家から村へ。どちらへ行く時も、行き先が 画面の奥に見える
      var r = MICHI, X = IN + r.i * GAP, u = new K.Out(), w = r.w, d = r.d, x, y, z, k, H = 3, wood = K.rgb('#96613a'), rock = K.rgb('#e8cfae'), cells = {}; g = new T3.Group(); zones = [];
      for (z = 0; z < d; z++) for (x = 0; x < w; x++) { k = x > 0 && x < w - 1 ? 1 : 0.86; u.face([[x, 0, z + 1], [x + 1, 0, z + 1], [x + 1, 0, z], [x, 0, z]], x > 0 && x < w - 1 ? 16 : 4, x > 0 && x < w - 1 ? K.rgb('#fff3dc') : WHITE, [k, k, k, k], L0); }
      for (y = 0; y < H; y++) { var s = 0.72 + y * 0.09; for (z = 0; z < d; z++) { u.face([[0, y, z + 1], [0, y, z], [0, y + 1, z], [0, y + 1, z + 1]], 5, rock, [s, s, s, s], L0); u.face([[w, y, z], [w, y, z + 1], [w, y + 1, z + 1], [w, y + 1, z]], 5, rock, [s, s, s, s], L0); } for (x = 0; x < w; x++) { u.face([[x, y, 0], [x + 1, y, 0], [x + 1, y + 1, 0], [x, y + 1, 0]], 5, rock, [s, s, s, s], L0); u.face([[x + 1, y, d], [x, y, d], [x, y + 1, d], [x + 1, y + 1, d]], 5, rock, [s, s, s, s], L0); } }
      [[-0.6, 0, 0, d], [w, 0, w + 0.6, d], back ? [-0.6, d, w + 0.6, d + 0.6] : [-0.6, -0.6, w + 0.6, 0]].forEach(function (q) { u.face([[q[0], H, q[3]], [q[2], H, q[3]], [q[2], H, q[1]], [q[0], H, q[1]]], 1, K.rgb('#6d5138'), L1, L0); });
      // 木の柱と、かべの明かり（道の先まで 続いて見える）
      for (z = 2; z < d; z += 5) { [0, w - 0.3].forEach(function (x) { box(u, [x, 0, z], [x + 0.3, H, z + 0.4], null, 1, wood); }); [[0.3, 0.55], [w - 0.55, w - 0.3]].forEach(function (q) { box(u, [q[0], 1.35, z + 0.05], [q[1], 1.85, z + 0.35], null, 1, K.rgb('#ffe27a')); }); }
      // 青く光る石（かべぎわ、かざり）
      [[0.05, 4.6], [w - 0.45, 6.2], [0.05, 8.2]].forEach(function (q, i) { box(u, [q[0], 0, q[1]], [q[0] + 0.4, 0.75, q[1] + 0.4], null, 1, K.rgb('#7fe9ff')); box(u, [q[0] + 0.02, 0, q[1] + 0.42], [q[0] + 0.32, 0.42, q[1] + 0.72], null, 1, K.rgb(i % 2 ? '#c79bff' : '#4fc3f0')); });
      // 奥：家の地下への とびら、手前：村への 明るい出口
      [[0, 0.02, 'ie'], [d - 1, 1, 'mura']].forEach(function (q) { box(u, [w / 2 - 0.95, 0.01, q[0] + 0.05], [w / 2 + 0.95, 0.06, q[0] + 0.95], null, 1, K.rgb('#ffe27a')); zones.push({ t: q[2], m: 1, x: X + w / 2, z: q[0] + 0.5, r: 0.85 }); });
      var e = back ? d : 0, h = back ? -1 : 1, bx = function (a, b, c, d2, y0, y1) { box(u, [a, y0, Math.min(e, e + h * d2)], [b, y1, Math.max(e, e + h * d2)], null, 1, c); }, q = [[w / 2 - 0.8, 0], [w / 2 + 0.8, 0], [w / 2 + 0.8, 2.3], [w / 2 - 0.8, 2.3]]; if (back) q.reverse();
      bx(w / 2 - 1.1, w / 2 - 0.8, wood, 0.25, 0, 2.5); bx(w / 2 + 0.8, w / 2 + 1.1, wood, 0.25, 0, 2.5); bx(w / 2 - 1.1, w / 2 + 1.1, wood, 0.3, 2.3, 2.6); u.face(q.map(function (c) { return [c[0], c[1], e + h * 0.06]; }), 1, K.rgb('#fff0b8'), L1, L0);
      g.add(new T3.Mesh(K.geo(u), K.M)); g.position.set(X, 0, 0); o.scene.add(g); N.picture(back ? 'machi.webp' : 'tochi.webp', w / 2 + h * 2, o.tall() ? 0.95 : 1.2, e + h * (o.tall() ? 0.9 : 0.6), 1.35, g); N.picture(back ? 'tochi.webp' : 'machi.webp', w / 2 - h * 2, 0.8, back ? 1.6 : d - 1.6, 0.95, g); N.yaw = back ? Math.PI : 0; N.room = r; N.look(); return X;
    }
    function michi(A, from) { untop(); drop(); N.door = { x: 9, z: 21.5 }; var up = from === 'mura', X = buildMichi(!up); place(A, X + MICHI.w / 2, 0, up ? MICHI.d - 2.2 : 2.4, up ? 0 : Math.PI, {}); N.size(A); }
    N.start = function (A, from) { turn++; michi(A, from); armed = false; hold = from === 'ie'; };           // from＝来た方（mura 村・ie 家の地下）。幕は 呼ぶ側
    function drop() { if (!g) return; o.scene.remove(g); g.traverse(function (m) { if (m.geometry && !m.isSprite) m.geometry.dispose(); if (m.isSprite) { if (m.userData.free) m.userData.free.dispose(); m.material.dispose(); } }); g = null; N.room = null; zones = []; }
    // へやの中は いつも明るい。まわりは 暗い色
    N.look = function () { if (!N.room) return; o.V.day(true); o.lamp(); o.scene.background = new T3.Color('#2a2438'); };
    function place(A, x, y, z, yaw, aim) { A.player.put(x, y + 0.02, z, yaw); A.cam.aim = aim || null; A.cam.snap(yaw); if (o.moved) o.moved(); }
    function room(A, k, from) { drop(); var i = NO[k], X = build(i, from), r = ROOM[i], x = W / 2, z = D - 2.3; if (from === 'down') { x = r.map[0].indexOf('u') + 1; z = 3.9; } else if (r.down) { x = 6.4; z = D - 2.2; } place(A, X + x, 0, z, 0, {}); N.size(A); }
    N.size = function (A) { if (N.room === MICHI && A) A.cam.aim = { yaw: N.yaw, pitch: o.tall() ? 0.86 : 0.8, dist: o.tall() ? 10.5 : 9 }; else if (N.room && A) A.cam.aim = { yaw: 0, pitch: o.tall() ? 0.95 : 0.82, dist: o.tall() ? 11 : 8.6 }; };        // 画面を回した時も 合わせ直す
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
      o.snd('win'); o.msg('明《あ》かりが ついた！<br>灯台《とうだい》は 夜《よる》の海《うみ》で、船《ふね》に「ここが 陸《りく》だよ」と 光《ひかり》で 知《し》らせるよ。', 8000);
    };
    N.tick = function (dt, A) {
      if (ray && ray.visible) { if (!o.still) ray.rotation.y += dt * 0.7; if ((spin -= dt) < 0) ray.visible = false; }
      var q = A.player, on = Math.hypot(A.pad.x, A.pad.y) > 0.2; if (!on && hold) hold = false; if (busy) return;   /* hold＝家の地下から道へ来て、まだ左の輪を はなしていない（たおしたままで 村まで出てしまわないように） */
      if (N.room && q.x < IN - 100 || N.at === 'top' && (q.x > IN - 100 || q.y < o.top.at[1] - 3)) { N.leave(A); return; }                    // 「家へ」を押した・上から とびおりた
      var z = null; zones.forEach(function (t) { if (Math.hypot(q.x - t.x, q.z - t.z) < t.r) z = t; }); if (!z) { armed = true; return; } if (!armed) return; if (z.m) { push = !hold && on && Math.cos(q.yaw) * (z.t === 'ie' ? 1 : -1) > 0.5 ? push + 1 : 0; if (push > 4) { push = 0; o.michi(z.t); } return; }
      go(A, function () { if (z.t === 'out') { var d = N.door; N.leave(A); place(A, d.x + d.dx * 1.9, d.y || 0, d.z + d.dz * 1.9, Math.atan2(d.dx, d.dz)); } else if (z.t === 'top') top(A); else { untop(); room(A, z.t, z.back || z.from ? 'down' : ''); } });
    };
    return N;
  }
  root.TochiNaka = { IN: IN, GAP: GAP, W: W, D: D, ROOM: ROOM, NO: NO, MICHI: MICHI, KAGU: KAGU, has: has, solid: wallAt, make: make }; if (typeof module !== 'undefined' && module.exports) module.exports = root.TochiNaka;
})(typeof window !== 'undefined' ? window : globalThis);
