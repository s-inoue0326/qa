// 自分の土地の絵（three.js）。TochiCore の土地を見て描くだけ。8×8マスずつの組に分け、変わった組だけ作り直す。もよう・家具・まわりの景色は、全部ここで描く（絵のファイルは無い）
(function (root) {
  'use strict';
  var C = root.TochiCore, N = 8, CELL = 128, IN = 64, PAD = 32, COLS = 8, ROWS = 4;
  // ---- もよう（1枚64ドット。まわりに同じ絵を広げて、遠くで となりの絵がまざらないようにする） ----
  function rnd(a) { return function () { a = a * 16807 % 2147483647; return a / 2147483647; }; }
  function mix(h, k) { var v = parseInt(h.slice(1), 16), f = function (c) { return Math.max(0, Math.min(255, Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k)))); }; return 'rgb(' + f(v >> 16) + ',' + f(v >> 8 & 255) + ',' + f(v & 255) + ')'; }
  function bevel(x, h, X, Y, w, t, d) {                                         // ふちが丸く光る ブロック1つ（このゲームのブロックの見た目）
    d = d == null ? 1 : d; var b = Math.max(2, Math.min(w, t) * 0.09); x.fillStyle = mix(h, -0.16 * d); x.fillRect(X, Y, w, t); x.fillStyle = mix(h, 0.3 * d); x.beginPath(); x.moveTo(X, Y + t); x.lineTo(X, Y); x.lineTo(X + w, Y); x.lineTo(X + w - b, Y + b); x.lineTo(X + b, Y + b); x.lineTo(X + b, Y + t - b); x.fill(); x.fillStyle = h; x.fillRect(X + b, Y + b, w - 2 * b, t - 2 * b);
  }
  function specks(x, r, n, cs, a, b) { for (var i = 0; i < n; i++) { x.fillStyle = cs[i % cs.length]; var w = a + r() * (b - a); x.fillRect(4 + r() * (56 - w), 4 + r() * (56 - w), w, w); } }
  var TILE = {
    0: function (x) { x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64); },
    1: function (x) { bevel(x, '#ececec', 0, 0, 64, 64, 0.9); },
    2: function (x, r) { bevel(x, '#6cc24e', 0, 0, 64, 64, 0.55); specks(x, r, 9, ['#82d463', '#5bb242'], 5, 9); },
    3: function (x) { bevel(x, '#58ab45', 0, 0, 64, 64, 0.7); x.fillStyle = '#4c9a3b'; [[10, 22], [36, 14], [24, 42], [46, 38]].forEach(function (q) { x.fillRect(q[0], q[1], 7, 7); }); },   // 草のよこも 緑だけ（ほかの作品の草ブロックに似せない）
    4: function (x, r) { bevel(x, '#a8713f', 0, 0, 64, 64, 0.6); specks(x, r, 10, ['#93602f', '#bd8650'], 5, 10); },
    5: function (x, r) { bevel(x, '#a2a8b6', 0, 0, 64, 64, 0.8); specks(x, r, 7, ['#939aa9', '#b4bac7'], 7, 14); },
    6: function (x) { x.fillStyle = '#e9d8c4'; x.fillRect(0, 0, 64, 64); for (var j = 0; j < 4; j++) for (var i = -1; i < 2; i++) bevel(x, ['#d2573e', '#c64c36', '#db644a'][(i + j * 2 + 3) % 3], i * 32 + (j % 2 ? 16 : 0) + 1.5, j * 16 + 1.5, 29, 13, 0.8); },
    7: function (x, r) { for (var j = 0; j < 4; j++) { bevel(x, ['#d79a58', '#cd8f4d', '#dda463', '#d29553'][j], 0, j * 16, 64, 16, 0.7); x.fillStyle = 'rgba(110,60,20,.28)'; x.fillRect(8 + r() * 14, j * 16 + 6, 16, 2); x.fillRect(38 + r() * 10, j * 16 + 9, 12, 2); } },
    8: function (x) { for (var i = 0; i < 4; i++) bevel(x, ['#8f5a30', '#9b6438', '#87532b', '#955e34'][i], i * 16, 0, 16, 64, 0.8); },
    9: function (x) { bevel(x, '#8f5a30', 0, 0, 64, 64, 0.8); ['#e2b377', '#c99257', '#e2b377', '#c08648'].forEach(function (c, i) { x.fillStyle = c; x.fillRect(9 + i * 6, 9 + i * 6, 46 - i * 12, 46 - i * 12); }); },
    10: function (x, r) { bevel(x, '#f3dc98', 0, 0, 64, 64, 0.5); specks(x, r, 10, ['#e6cb80', '#fbeab4'], 4, 8); },
    11: function (x) { x.fillStyle = 'rgba(190,235,255,.34)'; x.fillRect(0, 0, 64, 64); x.strokeStyle = 'rgba(255,255,255,.98)'; x.lineWidth = 7; x.strokeRect(3.5, 3.5, 57, 57); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.moveTo(14, 34); x.lineTo(34, 14); x.lineTo(43, 14); x.lineTo(14, 43); x.fill(); },
    12: function (x) { for (var j = 0; j < 4; j++) for (var i = 0; i < 4; i++) bevel(x, ['#4fae45', '#46a03d', '#5dbb50', '#3f9637'][(i * 3 + j * 2 + i * j) % 4], i * 16, j * 16, 16, 16, 0.9); },
    13: function (x) { for (var j = 0; j < 3; j++) for (var i = -1; i < 3; i++) { var X = i * 21.33 + (j % 2 ? 10.66 : 0), Y = j * 21.33; bevel(x, '#e6e6e6', X, Y, 21.33, 21.33, 1); x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(X, Y + 17, 21.33, 4.4); } },
    14: function (x) { x.fillStyle = '#c3cf82'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#b3c072'; for (var i = 0; i < 16; i++) x.fillRect(0, i * 4, 64, 1.6); x.fillStyle = '#4e7a3c'; x.fillRect(0, 0, 64, 6); x.fillRect(0, 58, 64, 6); },
    15: function (x) { bevel(x, '#fbf4e4', 0, 0, 64, 64, 0.45); x.fillStyle = '#efe5cf'; x.fillRect(12, 18, 14, 3); x.fillRect(38, 40, 14, 3); },
    16: function (x) { x.fillStyle = '#80879a'; x.fillRect(0, 0, 64, 64); [[1, 1, 36, 28], [39, 1, 24, 28], [1, 31, 22, 32], [25, 31, 38, 32]].forEach(function (q, i) { bevel(x, ['#c6cbd6', '#b6bcc9', '#bfc4d0', '#cdd1db'][i], q[0], q[1], q[2], q[3], 0.8); }); },
    17: function (x) { x.fillStyle = 'rgba(58,160,235,.72)'; x.fillRect(0, 0, 64, 64); x.fillStyle = 'rgba(205,240,255,.75)'; x.fillRect(8, 14, 20, 4); x.fillRect(36, 30, 20, 4); x.fillRect(14, 48, 16, 4); },
    // 特別な材料
    18: function (x) { for (var j = 0; j < 4; j++) for (var i = 0; i < 4; i++) bevel(x, (i + j) % 2 ? '#f4fbff' : '#4aa3e0', i * 16, j * 16, 16, 16, 0.8); },
    19: function (x) { bevel(x, '#f1eef4', 0, 0, 64, 64, 0.6); x.strokeStyle = '#cfc8da'; x.lineWidth = 2.500; [[6, 20, 26, 28, 40, 14, 58, 24], [6, 46, 22, 38, 38, 52, 58, 42], [26, 28, 30, 38, 38, 52, 36, 58]].forEach(function (q) { x.beginPath(); x.moveTo(q[0], q[1]); x.bezierCurveTo(q[2], q[3], q[4], q[5], q[6], q[7]); x.stroke(); }); },
    20: function (x) { bevel(x, '#ffc629', 0, 0, 64, 64, 1.3); bevel(x, '#ffd658', 14, 14, 36, 36, 1); x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(10, 10, 12, 4); x.fillRect(10, 10, 4, 12); },
    21: function (x) { bevel(x, '#4450a8', 0, 0, 64, 64, 0.8); x.fillStyle = '#ffe36e'; x.beginPath(); for (var i = 0; i < 10; i++) { var r = i % 2 ? 9 : 22, a = i * Math.PI / 5 - Math.PI / 2; x.lineTo(32 + Math.cos(a) * r, 33 + Math.sin(a) * r); } x.fill(); },
    22: function (x) { bevel(x, '#a9e4f7', 0, 0, 64, 64, 0.9); x.strokeStyle = '#e9fbff'; x.lineWidth = 4; x.lineCap = 'round'; for (var i = 0; i < 3; i++) { var a = i * Math.PI / 3, c = Math.cos(a) * 19, d = Math.sin(a) * 19; x.beginPath(); x.moveTo(32 - c, 32 - d); x.lineTo(32 + c, 32 + d); x.stroke(); } },
    23: function (x) { ['#ff6b6b', '#ffa64d', '#ffe066', '#69cf6d', '#5fb4f5', '#a685e8'].forEach(function (c, i) { bevel(x, c, 0, i * 64 / 6, 64, 64 / 6, 0.7); }); },
    // 旅先の材料：大谷石＝うすい黄緑に、茶色い あなの はん点（本物の「みそ」）と こまかい つぶ。ゴム＝うすい あめ色の 板に、ななめの みぞ
    24: function (x, r) { bevel(x, '#d3d5b2', 0, 0, 64, 64, 0.38); specks(x, r, 34, ['#c9cca4', '#dee0c4', '#bfc49a', '#d9d9ba'], 2, 6); [[12, 14, 7, 4], [41, 25, 5, 5], [21, 44, 8, 4]].forEach(function (q) { x.fillStyle = '#b39c6a'; x.fillRect(q[0], q[1], q[2], q[3]); x.fillStyle = '#9a8152'; x.fillRect(q[0], q[1], q[2], 1.5); }); x.fillStyle = '#c2ae7e'; [[50, 11], [31, 9], [9, 33], [52, 47], [34, 34]].forEach(function (q) { x.fillRect(q[0], q[1], 3, 2.500); }); },
    25: function (x) { bevel(x, '#f3d7a4', 0, 0, 64, 64, 0.9); x.lineJoin = 'round'; [['#a8452c', 13], ['#ff7d4d', 8]].forEach(function (q) { x.strokeStyle = q[0]; x.lineWidth = q[1]; [30, 48].forEach(function (y) { x.beginPath(); x.moveTo(15, y); x.lineTo(32, y - 15); x.lineTo(49, y); x.stroke(); }); }); x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(8, 6, 14, 4); x.fillRect(6, 8, 4, 12); },
    26: function (x) {
      x.fillStyle = '#d49630'; x.fillRect(0, 0, 64, 64);
      x.fillStyle = '#fffae6'; x.beginPath(); x.arc(32, 32, 29, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#a95a20';
      for (var j = 0; j < 12; j++) {
        var a = j * Math.PI / 6;
        x.fillRect(30 + Math.cos(a) * 24, 30 + Math.sin(a) * 24, 4, 4);
      }
      x.lineWidth = 6; x.strokeStyle = '#141324'; x.lineCap = 'round';
      x.beginPath(); x.moveTo(20, 24); x.lineTo(32, 32); x.lineTo(46, 18); x.stroke();
      x.fillStyle = '#e45544'; x.beginPath(); x.arc(32, 32, 4, 0, Math.PI * 2); x.fill();
    },
    27: function (x) {
      bevel(x, '#e5f8ff', 0, 0, 64, 64, 0.9);
      x.strokeStyle = '#81bfdf'; x.lineWidth = 4; x.lineCap = 'round';
      for (var i = 0; i < 6; i++) {
        x.save(); x.translate(32, 32); x.rotate(i * Math.PI / 3);
        x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 22); x.moveTo(-6, 17); x.lineTo(0, 11); x.lineTo(6, 17); x.stroke(); x.restore();
      }
    },
    28: function (x) {
      bevel(x, '#8171c6', 0, 0, 64, 64, 0.8);
      for (var i = 0; i < 5; i++) {
        var a = 3 + i * 12;
        x.fillStyle = i % 2 ? '#d6faff' : '#b7acef'; x.beginPath(); x.moveTo(a, 4); x.lineTo(a + 11, 4);
        x.lineTo(a + 4, i % 2 ? 57 : 34); x.fill();
      }
    },
    29: function (x) {
      bevel(x, '#207869', 0, 0, 64, 64, 0.8);
      [[21, 23], [41, 24], [32, 42]].forEach(function (p) {
        x.fillStyle = '#b22a4c'; x.beginPath(); x.arc(p[0], p[1], 11, 0, 2 * Math.PI); x.fill();
        x.fillStyle = '#f65363'; x.beginPath(); x.arc(p[0], p[1] - 2, 9, 0, 2 * Math.PI); x.fill();
        x.fillStyle = '#ffedce'; x.fillRect(p[0] - 5, p[1] - 7, 5, 4);
      });
    },
    30: function (x) {
      bevel(x, '#52bce0', 0, 0, 64, 64, 1);
      x.fillStyle = '#a6ecfd'; x.beginPath(); x.moveTo(4, 46); x.lineTo(35, 4); x.lineTo(59, 4); x.lineTo(18, 59); x.lineTo(4, 59); x.fill();
      x.fillStyle = '#ecffff'; x.fillRect(10, 10, 18, 4); x.fillRect(10, 14, 4, 10); x.fillRect(39, 48, 14, 4);
    },
    31: function (x, r) {
      // 公園の台をひとつの面にまとめる。石の縁、芝、十字の小道。
      for (var i = 0; i < 9; i++) for (var j = 0; j < 9; j++) {
        var edge = !i || !j || i === 8 || j === 8;
        var color = i === 4 || j === 4 ? '#f5d79d' : edge ? '#d4bc96' : r() < 0.5 ? '#81c85b' : '#8fcf60';
        var a = Math.round(i * 64 / 9), b = Math.round(j * 64 / 9);
        bevel(x, color, a, b, Math.round((i + 1) * 64 / 9) - a, Math.round((j + 1) * 64 / 9) - b, edge ? 0.95 : 0.4);
      }
    },
  };
  function atlas(T3) {
    var c = document.createElement('canvas'), t = document.createElement('canvas'), g; c.width = COLS * CELL; c.height = ROWS * CELL; t.width = t.height = IN; g = c.getContext('2d'); var x = t.getContext('2d');
    Object.keys(TILE).forEach(function (k) { x.clearRect(0, 0, 64, 64); x.save(); TILE[k](x, rnd(+k * 97 + 11)); x.restore(); var X = k % COLS * CELL, Y = Math.floor(k / COLS) * CELL; g.save(); g.beginPath(); g.rect(X, Y, CELL, CELL); g.clip(); for (var i = -1; i < 2; i++) for (var j = -1; j < 2; j++) g.drawImage(t, X + PAD + i * IN, Y + PAD + j * IN); g.restore(); });
    var T = new T3.CanvasTexture(c); T.colorSpace = T3.SRGBColorSpace; T.flipY = false; T.anisotropy = 4; T.magFilter = T3.LinearFilter; T.minFilter = T3.LinearMipmapLinearFilter; return T;
  }

  // ---- 面を作る ----
  var F = [
    { n: [0, 1, 0], v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], l: 1, t: 0 }, { n: [0, -1, 0], v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], l: 0.5, t: 2 },
    { n: [0, 0, 1], v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], l: 0.78, t: 1 }, { n: [0, 0, -1], v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], l: 0.66, t: 1 },
    { n: [1, 0, 0], v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], l: 0.58, t: 1 }, { n: [-1, 0, 0], v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], l: 0.72, t: 1 }
  ], UV = [[0, 0], [1, 0], [1, 1], [0, 1]], AO = [0.5, 0.68, 0.85, 1];
  function light(n) { return n[1] > 0.9 ? 1 : n[1] < -0.9 ? 0.5 : n[1] > 0.1 ? 0.8 + n[2] * 0.12 - n[0] * 0.08 : n[2] > 0.5 ? 0.78 : n[2] < -0.5 ? 0.66 : n[0] > 0 ? 0.58 : 0.72; }
  function turn(r, x, z) { for (; r > 0; r--) { var t = x; x = z; z = 1 - t; } return [x, z]; }
  function Out() { this.p = []; this.c = []; this.u = []; this.l = []; this.i = []; }
  // p＝4つ（3つなら三角）の点、t＝もよう、col＝[r,g,b]、sh＝点ごとの明るさ、lamp＝ランプの光
  Out.prototype.face = function (p, t, col, sh, lamp, uv) {
    var b = this.p.length / 3, X = t % COLS * CELL + PAD, Y = Math.floor(t / COLS) * CELL + PAD, q = uv || UV; for (var i = 0; i < p.length; i++) { this.p.push(p[i][0], p[i][1], p[i][2]); this.c.push(col[0], col[1], col[2]); this.l.push(sh[i], lamp[i]); this.u.push((X + 0.5 + q[i][0] * (IN - 1)) / (COLS * CELL), (Y + 0.5 + (1 - q[i][1]) * (IN - 1)) / (ROWS * CELL)); }
    if (p.length === 3) this.i.push(b, b + 1, b + 2); else if (sh[0] + sh[2] >= sh[1] + sh[3]) this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); else this.i.push(b + 1, b + 2, b + 3, b + 1, b + 3, b);
  };

  function make(T3, scene, soto) {                                               // soto＝外の世界（soto.js）がある時 true。まわりの木と丘は作らず、地面も町のはしまで
    var tex = atlas(T3), uDay = { value: new T3.Color(1, 1, 1) }, uGlow = { value: 0 }, uHit = { value: new T3.Vector4(0, 0, 0, 0) }, uKick = { value: new T3.Vector2() }, V = { eye: { value: new T3.Vector3() } }, chunks = [], dirty = {}, W = null, tops = new Int16Array(C.W * C.D), lamps = [], open = {}, hue = {}, cap = C.H, cave = false, S = { info: function (x, y, z) { return W.info(x, y, z); }, rot: function (x, y, z) { return W.rot(x, y, z); }, id: function (x, y, z) { return y >= cap ? 0 : W.id(x, y, z); }, opaque: function (x, y, z) { return y < cap && W.opaque(x, y, z) && !bare(x, y, z); } };
    function bare(x, y, z) { if (!cave || y < cap - 1) return false; var b = W.info(x, y, z); return !!b && !!b.nat && !b.hard; }   // 地下：主人公が かくれないよう、いちばん上の段の 土と岩は 描かない（置いた物は描く）
      // cap＝中を見る時に、ここから上を描かない
    function mat(o, near) {                                                      // near＝カメラと主人公（V.eye）の間に入る木は、1本まるごと出さない。tc＝木のまん中 x,z と 1（無い物は、カメラのすぐ前の面だけ消す）
       var m = new T3.MeshBasicMaterial(Object.assign({ map: tex, vertexColors: true }, o)); m.onBeforeCompile = function (s) { s.uniforms.uDay = uDay; s.uniforms.uGlow = uGlow; s.uniforms.uHit = uHit; s.uniforms.uKick = uKick; s.vertexShader = 'uniform vec4 uHit;uniform vec2 uKick;attribute vec2 li;varying vec2 vLi;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLi=li;if(uHit.w>0.0){vec4 hw=modelMatrix*vec4(transformed,1.0);transformed.xz+=uKick*(1.0-smoothstep(1.4,uHit.w,distance(hw.xz,uHit.xz)))*smoothstep(uHit.y+0.04,uHit.y+1.4,hw.y);}'); s.fragmentShader = 'uniform vec3 uDay;uniform float uGlow;varying vec2 vLi;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=min(vec3(1.25),vLi.x*uDay+vLi.y*uGlow*vec3(1.0,0.78,0.46));'); if (near) { s.uniforms.uEye = V.eye; s.vertexShader = 'varying float vNear;uniform vec3 uEye;attribute vec3 tc;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvNear=-mvPosition.z;if(tc.z>0.5){vec2 a=cameraPosition.xz,b=uEye.xz-a,c=tc.xy-a;float k=clamp(dot(c,b)/max(dot(b,b),0.01),0.0,1.0);if(length(c-b*k)<2.7)gl_Position=vec4(0.0,0.0,-9.0,1.0);vNear=99.0;}'); s.fragmentShader = 'varying float vNear;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif(vNear<5.0)discard;'); } }; if (near) m.customProgramCacheKey = function () { return 'near'; }; return m; }
    var M = mat({}), G = mat({ transparent: true, depthWrite: false }), land = new T3.Group(); land.position.set(-C.W / 2, -C.BASE, -C.D / 2); scene.add(land); V.land = land; V.mat = M;
    function rgb(h) { if (!h) return [1, 1, 1]; if (!hue[h]) { var c = new T3.Color(h); hue[h] = [c.r, c.g, c.b]; } return hue[h]; }
    function geo(o) { var g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(o.p, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(o.c, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(o.u, 2)); g.setAttribute('li', new T3.Float32BufferAttribute(o.l, 2)); g.setIndex(o.i); g.computeBoundingSphere(); return g; }

    // 1つの物を、面にして出す。w は info・rot・opaque・id を答える物、lit(x,y,z)＝その空きマスの明るさ、glow＝ランプの光
    function emit(w, x, y, z, o, og, lit, glow) {
      var b = w.info(x, y, z); if (!b) return; var col = rgb(b.c), t = b.t;
      if (!b.s) {
        var out = b.glass || b.water ? og : o, low = b.water && w.id(x, y + 1, z) !== b.id ? 0.86 : 1;
        for (var f = 0; f < 6; f++) {
          var d = F[f], nx = x + d.n[0], ny = y + d.n[1], nz = z + d.n[2]; if (w.opaque(nx, ny, nz) && !(low < 1 && !f) || b.see && w.id(nx, ny, nz) === b.id) continue; var sh = [], lp = [], p = [];
          for (var k = 0; k < 4; k++) {
            var v = d.v[k], a = [0, 0, 0], c = [0, 0, 0], first = true; for (var m = 0; m < 3; m++) if (!d.n[m]) { if (first) { a[m] = v[m] ? 1 : -1; first = false; } else c[m] = v[m] ? 1 : -1; }
            var s1 = w.opaque(nx + a[0], ny + a[1], nz + a[2]), s2 = w.opaque(nx + c[0], ny + c[1], nz + c[2]), s3 = w.opaque(nx + a[0] + c[0], ny + a[1] + c[1], nz + a[2] + c[2]), ao = s1 && s2 ? 0 : 3 - s1 - s2 - s3, L = lit(nx, ny, nz), n = 1;
            if (!s1) { L += lit(nx + a[0], ny + a[1], nz + a[2]); n++; } if (!s2) { L += lit(nx + c[0], ny + c[1], nz + c[2]); n++; } if (!s3 && !(s1 && s2)) { L += lit(nx + a[0] + c[0], ny + a[1] + c[1], nz + a[2] + c[2]); n++; }
            p.push([x + v[0], y + (v[1] ? low : 0), z + v[2]]); sh.push(d.l * AO[ao] * L / n); lp.push(glow(x + v[0], y + v[1], z + v[2]) * AO[ao] * (0.6 + d.l * 0.4));
          }
          out.face(p, Array.isArray(t) ? t[d.t] : t, col, sh, lp);
        } return;
      }
      var r = w.rot(x, y, z), L0 = Math.max(lit(x, y, z), w.opaque(x, y + 1, z) ? 0 : lit(x, y + 1, z)), g0 = glow(x + 0.5, y + 0.6, z + 0.5);
      function world(q) { var u = turn(r, q[0], q[2]); return [x + u[0], y + q[1], z + u[1]]; }
      function nor(p) { var a = p[1].map(function (v, i) { return v - p[0][i]; }), c = p[2].map(function (v, i) { return v - p[0][i]; }), n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]], l = Math.hypot(n[0], n[1], n[2]) || 1; return n.map(function (v) { return v / l; }); }
      if (b.s === 'slope') {
        [[[[0, 0, 1], [1, 0, 1], [1, 1, 0], [0, 1, 0]]], [[[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]], [[[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]], [[[0, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 0], [1, 0], [0, 1]]], [[[1, 0, 1], [1, 0, 0], [1, 1, 0]], [[0, 0], [1, 0], [1, 1]]]].forEach(function (q, i) {
          var p = q[0].map(world), n = nor(p), e = [Math.round(n[0]), Math.round(n[1]), Math.round(n[2])]; if (i && w.opaque(x + e[0], y + e[1], z + e[2])) return; var l = light(n) * L0; o.face(p, t, col, p.map(function () { return l; }), p.map(function () { return g0; }), q[1]);
        }); return;
      }
      var op = b.door && open[x + ',' + y + ',' + z];
      b.s.forEach(function (q, i) {
        var B = q.slice(0, 6).map(function (v) { return v / 16; }), c = rgb(q[6]), on = b.lamp && i === b.s.length - 1; if (op && i > 2) B = [0.1 + B[2] - 0.43, B[1], 0.5 - B[3] + 0.09, 0.1 + B[5] - 0.43, B[4], 0.5 - B[0] + 0.09];   // 開いたドア：ちょうつがいの所から奥へ
        for (var f = 0; f < 6; f++) { var d = F[f]; if (f === 1 && B[1] <= 0) continue; var p = d.v.map(function (v) { return world([v[0] ? B[3] : B[0], v[1] ? B[4] : B[1], v[2] ? B[5] : B[2]]); }), l = (on ? 1 : light(nor(p))) * Math.max(L0, on ? 0.9 : 0); o.face(p, q[7] || 0, c, p.map(function (v) { return l * (B[1] < 0.05 && v[1] - y < 0.05 ? 0.82 : 1); }), p.map(function () { return on ? 1.6 : g0; }), q[7] ? d.v.map(function (v) { var a = v[0] ? B[3] : B[0], h = v[1] ? B[4] : B[1], e = v[2] ? B[5] : B[2]; return f < 2 ? [a, e] : f < 4 ? [a, h] : [e, h]; }) : null); }
      });
    }
    function survey() { lamps = []; for (var z = 0; z < C.D; z++) for (var x = 0; x < C.W; x++) { var y = cap - 1; while (y >= 0 && !S.opaque(x, y, z)) y--; tops[z * C.W + x] = y; } for (var i = 0; i < W.a.length; i++) { var b = C.BY[W.a[i] >> 2]; if (b && b.lamp) lamps.push([i % C.W + 0.5, Math.floor(i / (C.W * C.D)) + 0.7, Math.floor(i / C.W) % C.D + 0.5]); } }
    function lit(x, y, z) { return x < 0 || z < 0 || x >= C.W || z >= C.D || y > tops[z * C.W + x] ? 1 : 0.6; }          // 屋根の下は少し暗い
    var near = []; function glow(x, y, z) { var s = 0; for (var i = 0; i < near.length; i++) { var l = near[i], d = Math.hypot(l[0] - x, l[1] - y, l[2] - z); if (d < 6.5) s += Math.pow(1 - d / 6.5, 1.5); } return Math.min(1.1, s); }
    function rebuild(k) {
      var cx = k % (C.W / N), cz = Math.floor(k / (C.W / N)), o = new Out(), og = new Out(), c = chunks[k] = chunks[k] || {}; near = lamps.filter(function (l) { return l[0] > cx * N - 7 && l[0] < cx * N + N + 7 && l[2] > cz * N - 7 && l[2] < cz * N + N + 7; }); for (var y = 0; y < cap; y++) for (var z = cz * N; z < cz * N + N; z++) for (var x = cx * N; x < cx * N + N; x++) if (W.a[y * C.W * C.D + z * C.W + x] && !bare(x, y, z)) emit(S, x, y, z, o, og, lit, glow);
      [['a', o, M], ['b', og, G]].forEach(function (q) { var m = c[q[0]]; if (m) m.geometry.dispose(); if (!q[1].i.length) { if (m) land.remove(m); c[q[0]] = null; return; } var g = geo(q[1]); if (m) m.geometry = g; else { m = c[q[0]] = new T3.Mesh(g, q[2]); m.matrixAutoUpdate = false; m.updateMatrix(); if (q[0] === 'b') m.renderOrder = 2; land.add(m); } }); c.n = o.i.length / 3 + og.i.length / 3;
    }
    // 土地をかえる・変わったマスを知らせる・たまった分を作り直す
    V.use = function (w, c) { W = w; cave = !!c; open = {}; survey(); for (var k = 0; k < C.W * C.D / N / N; k++) dirty[k] = 1; W.on = V.touch; };
    V.cap = function (v) { cap = v || C.H; survey(); for (var k = 0; k < C.W * C.D / N / N; k++) dirty[k] = 1; };
    V.touch = function (cells) {
      var was = lamps.length, p = JSON.stringify(lamps); survey(); var r = was !== lamps.length || JSON.stringify(lamps) !== p ? 7 : 1;
      if (cells.length > 400) { for (var k = 0; k < C.W * C.D / N / N; k++) dirty[k] = 1; return; }
      cells.forEach(function (c) { for (var z = Math.max(0, c[2] - r) >> 3; z <= Math.min(C.D - 1, c[2] + r) >> 3; z++) for (var x = Math.max(0, c[0] - r) >> 3; x <= Math.min(C.W - 1, c[0] + r) >> 3; x++) dirty[z * C.W / N + x] = 1; });
    };
    V.flush = function () { for (var k in dirty) { rebuild(+k); delete dirty[k]; } };
    V.tris = function () { return chunks.reduce(function (s, c) { return s + (c ? c.n : 0); }, 0); };
    V.door = function (x, y, z, on) { var k = x + ',' + y + ',' + z; if (!!open[k] === !!on) return false; if (on) open[k] = 1; else delete open[k]; dirty[(z >> 3) * C.W / N + (x >> 3)] = 1; return true; };
    V.day = function (d) { if (d) { uDay.value.set(1, 1, 1); uGlow.value = 0; } else { uDay.value.setRGB(0.16, 0.2, 0.42); uGlow.value = 1.05; } V.isDay = d; if (V.sky) V.sky(d); };

    // 地下：うす暗く、ランプの まわりが明るい
    V.cave = function () { uDay.value.setRGB(0.74, 0.7, 0.84); uGlow.value = 0.75; scene.background = new T3.Color('#17121f'); };

    // ---- 選ぶボタンの絵：1つだけ置いた小さい土地を描く ----
    V.item = function (id) {
      var b = C.BY[id], w = { info: function (x, y, z) { return x || y || z ? null : b; }, rot: function () { return b.long ? 1 : 0; }, id: function (x, y, z) { return x || y || z ? 0 : id; }, opaque: function () { return false; } }, o = new Out(), og = new Out(), g = new T3.Group(); emit(w, 0, 0, 0, o, og, function () { return 1; }, function () { return 0; });
      if (o.i.length) g.add(new T3.Mesh(geo(o), M)); if (og.i.length) g.add(new T3.Mesh(geo(og), G)); g.children.forEach(function (m) { m.position.set(b.long ? 0 : -0.5, b.tall ? -1 : -0.5, -0.5); }); g.scale.setScalar(b.tall || b.long ? 0.62 : 1); return g;
    };

    // ---- まわりの景色：さく・森・丘・雲（動かない。1つにまとめて描く） ----
    (function () {
      var o = new Out(), r = rnd(5), one = function () { return [1, 1, 1, 1]; }, no = [0, 0, 0, 0];
      function box(a, c, t) { var k = rgb(c); F.forEach(function (d, f) { if (f === 1) return; o.face(d.v.map(function (v) { return [v[0] ? a[3] : a[0], v[1] ? a[4] : a[1], v[2] ? a[5] : a[2]]; }), t == null ? 1 : t, k, one().map(function () { return d.l; }), no); }); }
      var L = C.W, B = C.BASE; for (var i = 0; i < L; i += 2) if (i !== 14 && i !== 16) [[i, -0.6, 2, 0], [i, L + 0.35, 2, 0], [-0.6, i, 0, 2], [L + 0.35, i, 0, 2]].forEach(function (q) { var x = q[0], z = q[1]; if (q[2]) { box([x + 0.1, B, z, x + 0.4, B + 1, z + 0.25], '#fff6e4', 0); box([x, B + 0.62, z + 0.06, x + 2, B + 0.78, z + 0.19], '#ffffff', 0); box([x, B + 0.26, z + 0.06, x + 2, B + 0.42, z + 0.19], '#ffffff', 0); } else { box([x, B, z + 0.1, x + 0.25, B + 1, z + 0.4], '#fff6e4', 0); box([x + 0.06, B + 0.62, z, x + 0.19, B + 0.78, z + 2], '#ffffff', 0); box([x + 0.06, B + 0.26, z, x + 0.19, B + 0.42, z + 2], '#ffffff', 0); } });
      function tree(x, z, s) { box([x - 0.35 * s, B, z - 0.35 * s, x + 0.35 * s, B + 2 * s, z + 0.35 * s], '#8f5a30'); box([x - 1.4 * s, B + 1.7 * s, z - 1.4 * s, x + 1.4 * s, B + 3.4 * s, z + 1.4 * s], '#4aa843'); box([x - 0.9 * s, B + 3.4 * s, z - 0.9 * s, x + 0.9 * s, B + 4.6 * s, z + 0.9 * s], '#5dbb50'); }
      var a, d, h; for (i = 0; !soto && i < 60; i++) { a = i / 60 * Math.PI * 2 + r() * 0.08; d = 49 + r() * 20; tree(16 + Math.cos(a) * d * 1.15, 16 + Math.sin(a) * d * 1.15, 0.9 + r() * 0.7); }
      for (i = 0; !soto && i < 11; i++) { a = i / 11 * Math.PI * 2 + 0.2; d = 74 + r() * 14; h = 5 + r() * 9; var w = 13 + r() * 9, x = 16 + Math.cos(a) * d, z = 16 + Math.sin(a) * d; box([x - w, B - 1, z - w, x + w, B + h * 0.5, z + w], '#7ccb62'); box([x - w * 0.62, B, z - w * 0.62, x + w * 0.62, B + h, z + w * 0.62], '#8ad673'); }
      var m = V.fence = new T3.Mesh(geo(o), M); land.add(m); m.matrixAutoUpdate = false; m.updateMatrix();
      var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d'); [0, 1, 2, 3].forEach(function (k) { g.save(); g.translate(k % 2 * 64, (k >> 1) * 64); TILE[2](g, rnd(k * 31 + 3)); g.restore(); }); var gt = new T3.CanvasTexture(c); gt.colorSpace = T3.SRGBColorSpace; gt.wrapS = gt.wrapT = T3.RepeatWrapping; gt.repeat.set(120, 120); gt.anisotropy = 4;
      // 地面は、土地の所を四角くぬいてある（土地をほった穴の中に、緑の板が見えないように）
      var gm = new T3.MeshBasicMaterial({ map: gt }), far = soto ? 38 : 104, sh = new T3.Shape([[-far, -far], [far, -far], [far, far], [-far, far]].map(function (q) { return new T3.Vector2(q[0], q[1]); })), hole = new T3.Path([[-16, -16], [-16, 16], [16, 16], [16, -16]].map(function (q) { return new T3.Vector2(q[0], q[1]); })); sh.holes.push(hole); var pg = new T3.ShapeGeometry(sh), uv = pg.attributes.uv; for (i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 240, uv.getY(i) / 240); pg.rotateX(-Math.PI / 2);
      var gd = new T3.Mesh(pg, gm); scene.add(gd); V.ground = gd;
      var cl = new T3.InstancedMesh(new T3.BoxGeometry(1, 1, 1), new T3.MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true, opacity: 0.9 }), 27), q4 = new T3.Matrix4(), n = 0; for (i = 0; i < 9; i++) { a = i / 9 * Math.PI * 2; d = 66 + r() * 16; h = 24 + r() * 12; [[0, 0, 11], [-5, -1, 7], [6, -0.8, 8]].forEach(function (k) { q4.makeScale(k[2], 2.6, 6).setPosition(Math.cos(a) * d + k[0], h + k[1], Math.sin(a) * d); cl.setMatrixAt(n++, q4); }); } cl.computeBoundingSphere(); scene.add(cl);
      V.sky = function (d) { gm.color.set(d ? '#ffffff' : '#4a5688'); cl.material.color.set(d ? '#ffffff' : '#56619a'); scene.background = new T3.Color(d ? '#8fd6ff' : '#1d2350'); scene.fog = new T3.Fog(d ? '#bfe8ff' : '#262d60', soto ? 55 : 60, soto ? 190 : 125); };
    })();

    V.kit = { Out: Out, geo: geo, rgb: rgb, F: F, M: M, G: G, mat: mat };                      // soto.js が 同じ絵・同じ明るさで作るため

    // ---- まわりの町：道・建物（machi.js）。建物1つ＝メッシュ1つ（ガラスと水は別）で、変わった場所だけ作り直す ----
    // 既存の小さな目印と入れ替える。保存・当たり判定用のマスには触れない。
    function displayCells(cells, lot) {
      var k = lot.k, out = {};
      if (['ie','ie2','koubou','tosho','hatake','kajiba','butai'].indexOf(k) >= 0) return cells;
      Object.keys(cells).forEach(function (key) {
        var p = key.split(',').map(Number), x = p[0], y = p[1], z = p[2], v = cells[key];
        for (var a = 0; a < lot.r; a++) { var t = x; x = 8 - z; z = t; }
        if (k === 'fusha' && z === 5 ||
            k === 'tokei' && z === 6 && y >= 2 ||
            k === 'mise' && y >= 8 ||
            k === 'shokudo' && y >= 5 && z === 3 ||
            k === 'onshitsu' && y >= 6 ||
            k === 'kouen' && x === 2 && !y && (z === 3 || z === 4) ||
            k === 'fune' && y >= 4 && y < 8 && (lot.n === 1 ? x !== 4 : z === 4) ||
            k === 'pool' && y === 1 && (v >> 2 === C.KEY.c_pink.id || v >> 2 === C.KEY.c_ki.id) ||
            k === 'pan' && lot.n === 3 && x < 5 && y >= 9) return;
        if (k === 'fune') {
          if (lot.n === 1 && y > 0 && x > 0 && x < 8 && z > 1 && z < 8) return;
          if (!y && (v >> 2 === C.KEY.suna.id || lot.n === 1)) v = 4 * C.KEY.mizu.id;
        }
        if (k === 'ike') {
          if (x === 4 && y === 1 && z >= 2 && z <= 6) return;
          var shore = lot.n === 3 && x <= 2 && z <= 3 || cells[p[0] + ',1,' + p[2]];
          if (!y && z > 0 && z < 8 && (v >> 2 === C.KEY.ishi.id && !shore || x === 4)) v = 4 * C.KEY.mizu.id;
          if (y === 4 && x >= 3 && x <= 5) v = 4 * (x === 4 ? C.KEY.akayaneb : C.KEY.akayane).id + (v & 3);
        }
        out[key] = v;
      });
      return out;
    }
    function lotPoint(r, x, y, z) {
      for (var i = 0; i < r; i++) { var t = x; x = z; z = 9 - t; }
      return [x, y, z];
    }
    // 中心x・底y・中心z・幅・高さ・奥行き。傾きと上端の幅を変え、同じブロックの面で組む。
    function blocks(o, r) {
      return function (x, y, z, w, h, d, color, opt) {
        opt = opt || {};
        var angle = opt.turn || 0, cs = Math.cos(angle), sn = Math.sin(angle);
        F.forEach(function (f, i) {
          if (i === 1 && opt.base) return;
          var verts = f.v.map(function (v) {
            var a = v[0] - 0.5, b = v[2] - 0.5, up = v[1];
            var scale = up && opt.top != null ? opt.top : 1;
            var u = a * w * scale + up * (opt.lean || 0);
            var t = b * d * scale + up * (opt.back || 0);
            return lotPoint(r, x + u * cs - t * sn, y + up * h + a * (opt.rise || 0) + b * (opt.slope || 0), z + t * cs + u * sn);
          });
          var a = verts[0], b = verts[1], c = verts[2];
          var normal = new T3.Vector3().crossVectors(new T3.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2]),
            new T3.Vector3(c[0]-a[0], c[1]-a[1], c[2]-a[2])).normalize();
          var l = 0.8 + 0.2 * normal.y + 0.08 * normal.z - 0.08 * normal.x;
          var tex = opt.clock && i > 1 ? 26 : opt.tex || 1;
          o.face(verts, tex, rgb(color), [l,l,l,l], [0,0,0,0]);
        });
      };
    }
    // 目印は建物のメッシュにまとめる。遠くでは細い縁や小物だけを省く。
    function landmark(o, lot, far) {
      var box = blocks(o, lot.r), n = lot.n, high = n === 3, k = lot.k;
      var white = '#fffdf0', gold = '#ffbe26', red = '#ee3336', wood = '#864321', blue = '#1367b3', dark = '#302d46';
      var leaf = '#3bb648', orange = '#ff7615', h, i, z, x;
      function pair(fn) { fn(-1); fn(1); }
      /* 八角の台（わん・太鼓）。上の面と まわりの8面だけ。k＝上の広さの割合 */
      function octa(x, y, z, r, h, color, opt) {
        var k = opt && opt.top || 1, c = rgb(color), hi = [], lo = [], q;
        for (q = 0; q < 8; q++) {
          var w = (q + 0.5) * Math.PI / 4, cs = Math.cos(w) * r * 1.0824, sn = Math.sin(w) * r * 1.0824;
          lo.push(lotPoint(lot.r, x + cs, y, z + sn)); hi.push(lotPoint(lot.r, x + cs * k, y + h, z + sn * k));
        }
        for (q = 0; q < 8; q++) {
          var e = (q + 1) % 8, s = 0.72 + 0.12 * Math.sin((q + 1) * Math.PI / 4);
          o.face([lo[e], lo[q], hi[q], hi[e]], 1, c, [s, s, s, s], [0, 0, 0, 0]);
        }
        [[0, 7, 6, 1], [1, 6, 5, 2], [2, 5, 4, 3]].forEach(function (f) {
          o.face(f.map(function (n) { return hi[n]; }), 1, c, [1, 1, 1, 1], [0, 0, 0, 0]);
        });
      }
      function plinth(x, y, z, w, d) { box(x, y - 0.24, z, w, 0.52, d, wood, { base: true }); }
      switch (k) {
      case 'ie': case 'ie2':
        x = 7.4; h = n === 1 ? 7.2 : 9.7;
        box(x,0,0.5,1,h,1,white,{tex:6});
        box(x,h,0.64,1.28,0.38,1.28,dark);
        if (far) break;
        box(5.9, 0, 7.85, 0.22, 1.08, 0.22, wood);
        box(5.9, 1.08, 7.85, 0.98, 0.74, 0.78, k === 'ie' ? red : blue);
        box(5.9, 1.48, 8.25, 0.66, 0.12, 0.06, dark);
        break;
      case 'pan':
        // 食パンの耳、白い切り口と、こんがり焼けた山の切れ目。
        h = n === 1 ? 6 : 9; x = n === 1 ? 4.1 : 3;
        box(x,h,4.68,3.4,0.28,1.55,wood);
        box(x, h+0.28, 4.68, 4.1, 2.65, 3.2, '#b75b1c');
        box(x, h+2.93, 4.68, 4.9, 1.06, 3.2, '#dc802c', {top:0.9});
        box(x, h+3.99, 4.68, 3.8, 0.48, 2.8, '#ffb64c', {top:0.8});
        pair(function (s) {
          box(x, h+0.66, 4.68+s*1.61, 3.36, 2.33, 0.09, '#fff1b4');
          if (!far) {
            box(x, h+2.96, 4.68+s*1.57, 3.92, 0.7, 0.16, '#fff1b4', {top:0.86,back:-s*0.12});
            box(x+s*0.75, h+4.46, 4.68, 0.24, 0.06, 2.08, '#9c491b', {turn:0.19});
          }
        });
        break;
      case 'mise':
        h = n === 1 ? 5 : 8;
        box(4.5,h-0.2,3.65,4.2,0.48,1.65,'#fded9b');
        if (high) {
          box(4.5,h+0.28,3.65,4.2,0.55,2.8,gold);
          h += 0.55;
        }
        box(4.5,h+0.28,3.65,2.85,1.05,2.6,'#b81427',{top:1.55});
        box(4.5,h+1.33,3.65,4.5,1.95,4.1,'#ed1629',{top:1.06});
        pair(function (s) {
          box(4.5+s*1.15,h+3.28,3.65,2.28,0.72,4.1,'#ff3240',{top:0.74});
          if (!far) box(3.38,h+2.28,3.65+s*2.13,0.63,0.78,0.13,'#ffcab0');
        });
        box(4.5,h+3.27,3.65,0.38,1.7,0.46,wood,{lean:-0.32});
        box(5.25,h+4.25,3.65,2.1,0.57,1.42,leaf,{rise:0.84,turn:0.22});
        break;
      case 'shokudo':
        /* 大きい三角のおにぎり。のりの面を上へ向けて、引いた地図でも形が見える */
        h = 5;
        box(4.5,h,3.9,5.6,0.35,3.4,n === 1 ? '#1976d2' : gold);
        box(4.5,h+0.35,4.3,5.2,0.9,2,white,{top:1.04,back:-0.45});
        box(4.5,h+1.25,3.85,5.4,3.5,2,white,{top:0.24,back:-1.9});
        box(4.5,h+0.36,5.28,2,2,0.3,'#1f2b2a',{back:-1.02});
        break;
      case 'tosho':
        h = high ? 12 : n === 2 ? 9 : 6;
        if (high) box(4.5,11.99,5.5,1.42,0.1,1.04,blue);
        else box(4.5,h-0.18,3.5,1.25,0.82,1.25,blue);
        z = high ? 5.5 : 3.5;
        h += high ? 0.06 : 0.64;
        pair(function (s) {
          box(4.5+s*1.25,h+0.4,z,2.5,0.32,4.25,blue,{rise:s*0.8});
          box(4.5+s*1.19,h+0.7,z,2.36,0.62,3.85,white,{rise:s*0.76});
          if (!far) for (var j=-1;j<=1;j++) box(4.5+s*1.19,h+1.31,z+j*0.77,1.56,0.07,0.16,'#6880af',{rise:s*0.5});
        });
        box(4.5,h+0.92,z,0.28,0.15,4.6,red);
        break;
      case 'hatake':
        h = n === 1 ? 4 : 6; z = n === 1 ? 2.5 : 5.5;
        plinth(4.5,h,z,1.64,1.2);
        box(4.5,h+0.28,z,0.78,3.78,0.78,orange,{top:4.65});
        box(4.5,h+4.06,z,3.6,0.52,3.6,'#ff9136',{top:0.8});
        pair(function (s) {
          box(4.5+s*0.5,h+4.58,z,0.84,1.36,1.1,leaf,{lean:s*1.36,back:s*0.67});
          if (!far) box(4.5+s*0.44,h+3.04,z+s*1.45,1.2,0.2,0.18,'#c34610',{back:s*0.08});
        });
        box(4.5,h+4.58,z,0.7,2,0.94,'#7bd436');
        break;
      case 'koubou':
        /* 手前へかたむけた 大きいのこぎり。濃いふちで、ぎざぎざの形をはっきりさせる */
        h = (n === 1 ? 7 : 10) + 1.1;
        plinth(4.2,h-0.9,4.4,3.4,1.4);
        box(3.05,h-0.16,4.05,5.9,0.4,3,dark,{slope:-1.86});
        box(3.05,h,4,5.5,0.4,2.5,'#eef5fa',{slope:-1.55});
        for (i=0;i<4;i++) {
          box(0.95+i*1.4,h-1.04,5.4,1.16,0.36,1.16,dark,{turn:Math.PI/4});
          box(0.95+i*1.4,h-0.86,5.24,0.94,0.36,0.94,'#eef5fa',{turn:Math.PI/4});
        }
        box(7.35,h-0.08,4.1,2.9,0.85,2.9,'#d9701c',{slope:-1.8});
        box(7.45,h+0.78,4.05,1.2,0.06,1.2,dark,{slope:-0.74});
        break;
      case 'kajiba':
        /* 金床の上に、ななめに置いた大きい金づち1本を主役にする */
        h = high ? 8 : n === 2 ? 6 : 5;
        plinth(4,h,4.4,3.3,1.5);
        box(4,h+0.28,4.4,2,0.9,1.8,dark);
        box(4,h+1.18,4.4,4.4,0.7,2.4,'#424965');
        box(5.4,h+2.15,5.1,5.6,0.85,0.95,'#b8642a',{turn:0.62});
        box(3.2,h+1.88,3.54,2.1,1.9,4,'#d3e0ea',{turn:0.62});
        pair(function (s) { box(3.2-s*1.2,h+1.8,3.54+s*1.68,2.3,2.06,0.5,'#8497a8',{turn:0.62}); });
        if (!far) pair(function (s) { box(6.2+s*0.7,h+1.9,2.4-s*0.5,0.7,0.7,0.7,s>0?gold:'#ff7615',{turn:0.78}); });
        break;
      case 'tokei':
        h = n === 1 ? 2.05 : 3.44;
        box(4.5,h,4.5,4.7,4.54,4.7,white,{clock:true});
        box(4.5,h+4.54,4.5,4.85,0.17,4.85,high ? gold : blue);
        break;
      case 'fusha':
        /* 羽根の面を上へ向けて ななめ十字に開く。引いた地図でも4枚が同じ大きさに見える */
        h = n === 1 ? 7.1 : 10.5;
        var span = [0,4.3,4.6,4.8][n], hub = 5.45;
        box(4.5,h-0.7,5.45,0.9,0.8,0.85,wood);
        function blade(from, to, wide, color, lift) {
          for (var q = 0; q < 4; q++) (function (w) {
            var cs = Math.cos(w), sn = Math.sin(w);
            F.forEach(function (f, i) {
              o.face(f.v.map(function (v) {
                var u = from + v[0] * (to - from), b = (v[2] - 0.5) * wide * (0.55 + 0.45 * v[0]), c = lift + v[1] * 0.3;
                var s = u * cs + b * sn, d = u * sn - b * cs;
                return lotPoint(lot.r, 4.5 + s, h + d * 0.62 + c * 0.78, hub - d * 0.78 + c * 0.62);
              }), 1, rgb(color(q)), i ? [0.72, 0.72, 0.72, 0.72] : [1, 1, 1, 1], [0, 0, 0, 0]);
            });
          })((q + 0.5) * Math.PI / 2);
        }
        blade(0.5, span, 2.2, function (q) { return q % 2 ? gold : red; }, 0);
        if (!far) blade(0.3, span, 0.4, function () { return wood; }, 0.3);
        box(4.5,h,hub,1.3,0.8,1.3,blue,{slope:-0.9});
        break;
      case 'fune':
        if (n === 1) {
          /* とがった船首・三角の帆・赤い旗。海にうかぶ船の形を1つで見せる */
          box(4.1,0.9,4.20,5.2,1.9,3,wood,{top:1.1});
          box(6.9,0.9,4.20,1.9,1.95,1.9,wood,{turn:Math.PI/4,top:1.25});
          box(4.1,2.8,4.20,5.8,0.3,3.4,white);
          box(7.05,2.82,4.20,2.35,0.3,2.35,white,{turn:Math.PI/4});
          box(4.1,3.1,3.80,0.4,6.6,0.4,'#5b2d16',{back:-1});
          box(4.3,3.7,3.95,5.6,5,0.25,white,{top:0.06,back:-2.2});
          box(4.35,4.6,4.15,4.5,0.95,0.16,'#17acd9',{top:0.8,back:-0.42});
          box(4.95,8.9,2.80,1.7,1,0.25,red,{back:-0.3});
        } else {
        // 帆の上と下を横木に結び、中央を手前にふくらませる。
        ([2.5,6.5]).forEach(function (a) {
          var w = 3.55, size = a === 6.5 ? 3.28 : 4.1;
          box(a,3.42,4.08,w,0.3,1.08,wood);
          box(a,3.72+size,4.08,w,0.28,1.08,wood);
          box(a,3.72,4.48,w-0.16,size*0.43,0.28,white,{back:0.96});
          box(a,3.72+size*0.43,5.44,w-0.16,size*0.18,0.28,'#17acd9');
          box(a,3.72+size*0.61,5.44,w-0.16,size*0.39,0.28,white,{back:-0.96});
        });
        }
        break;
      case 'kouen':
        // 奥のはしごから斜めに滑る。手前の門と両脇の花壇を空ける。
        box(2.62,3.74,2.15,3.1,0.4,1.55,blue);
        pair(function (s) {
          box(2.62+s*1.25,0,1.61,0.33,5.02,0.38,blue);
          box(2.62+s*1.33,4.14,2.18,0.32,1.02,1.45,red);
          box(2.62+s*1.33,2.23,4.82,0.32,0.94,3.95,red,{slope:-3.74});
        });
        box(2.62,1.89,4.82,2.55,0.38,3.95,'#ffcb1a',{slope:-3.74});
        if (!far) for (i=0;i<5;i++) box(2.62,0.5+i*0.68,1.61,2.34,0.23,0.32,gold);
        break;
      case 'ike':
        // 池の石縁を細くし、朱色の橋を両岸からせり上げる。
        pair(function (s) {
          box(4.5,0,4.5+s*3.8,9,0.94,0.4,'#a7b9c6');
          box(4.5+s*4.3,0,4.5,0.4,0.94,7.2,'#a7b9c6');
          box(4.5,1.17,4.5+s*1.91,2.2,0.42,3.84,'#c98d52',{slope:-s*0.94});
          for (i=0;i<4;i++) box(4.5,1.95-i*0.24,4.5+s*(0.45+i*0.98),2.2,0.09,0.2,wood);
          pair(function (side) {
            box(4.5+side*1.1,2.35,4.5+s*1.91,0.3,0.34,3.84,red,{slope:-s*0.94});
            for (i=0;i<3;i++) box(4.5+side*1.1,1.6-i*0.3,4.5+s*(0.3+i*1.6),0.34,1.45,0.34,red);
          });
        });
        h = n === 1 ? 0.75 : 5;
        var fx = n === 1 ? -2.42 : 0, fz = n === 1 ? 1.2 : 0, put = box;
        /* 段1の魚は、橋に重ねず 左の水面に */
        box = function (x, y, z, w, hh, d, color, opt) { put(x + fx, y, z + fz, w * (fx ? 0.86 : 1), hh, d, color, opt); };
        if (n > 1) box(4.5,h,4.5,1.2,0.56,0.88,wood);
        box(3.96,h+0.56,4.5,3.48,1.87,1.86,'#ff7717',{top:0.88});
        box(4.12,h+0.52,4.5,0.73,1.96,1.96,white);
        box(5.85,h+1.19,4.5,0.82,0.64,0.88,orange);
        pair(function (s) {
          box(6.42,h+1.11,4.5+s*0.52,1.12,0.79,0.9,red,{rise:s*1.16,turn:s*0.52});
          box(3.08,h+1.57,4.5+s*0.93,0.5,0.55,0.16,dark);
          if (!far) box(4.6,h+0.93,4.5+s*1.29,1,0.44,1.1,red,{rise:0.25});
        });
        box(3.07,h+2.37,4.5,0.48,0.16,1.02,dark);
        break;
      case 'pool':
        // 八つの台形の輪。中央から水面が見える。
        for (i=0;i<8;i++) {
          var angle = i*Math.PI/4;
          var ca = Math.cos(angle), sa = Math.sin(angle);
          var corners = [[1,1],[2,1],[2,-1],[1,-1]];
          // 内周と外周で幅の違うブロックを一周させる。
          var ring = corners.map(function (q) {
            var a = q[0]*0.99, b = q[1]*a*Math.tan(Math.PI/8);
            return lotPoint(lot.r,3+a*ca-b*sa,0,5.24+a*sa+b*ca);
          });
          var tint = rgb(i%2 ? white : red);
          function up(p, y) { return [p[0],y,p[2]]; }
          o.face(ring.map(function (p) { return up(p,1.6); }),1,tint,[1,1,1,1],[0,0,0,0]);
          [1,3].forEach(function (j) {
            var a = ring[j], b = ring[(j+1)%4];
            o.face([up(a,0.8),up(b,0.8),up(b,1.6),up(a,1.6)],1,tint,[0.6,0.6,0.84,0.84],[0,0,0,0]);
          });
        }
        break;
      case 'onshitsu':
        h = [0,4,6,6][n];
        box(4.5,h-0.2,3.5,0.76,high?3.5:2.18,0.76,leaf);
        pair(function (s) { box(4.5+s*0.92,h+0.59,3.5,1.45,0.48,1.2,'#69c63d',{rise:s*0.8}); });
        h += high ? 3.15 : 1.83;
        for (i=0;i<5;i++) {
          var a = i*2*Math.PI/5;
          box(4.5+1.53*Math.sin(a),h+0.69*Math.cos(a),3.5+1.35*Math.cos(a),1.7,1.18,1.58,'#fa4f95',{turn:-a,slope:0.63});
        }
        box(4.5,h-0.12,3.5,1.94,1.76,1.82,gold);
        break;
      case 'butai':
        /* 屋根の上に、大きい赤ちょうちんを2つ。手前へ見えるように 少し後ろへ倒す */
        function lamp(x, y, z, r, h) {
          function part(a, size, tall, color, opt) { octa(x,y+h*a,z-h*(a+tall/2)*0.55,r*size,h*tall,color,opt); }
          part(0,0.6,0.1,dark); part(0.1,0.68,0.2,'#ff3a26',{top:1.47});
          part(0.3,1,0.46,'#ff4028'); part(0.76,1,0.15,'#ff6a45',{top:0.58});
          part(0.91,0.42,0.1,dark);
          if (!far && r > 1) [0.29,0.45,0.61,0.75].forEach(function (a) { part(a,1.05,0.025,'#ffe08a'); });
        }
        plinth(4.5,6,3.4,6,2);
        pair(function (s) { lamp(4.5+s*2.1,6.28,5.2,1.85,5.2); });
        break;
      }
    }
    function parkBase(o, far) {
      F.forEach(function (f, i) {
        if (i === 1 || far && i) return;
        o.face(f.v.map(function (v) { return [9 * v[0], v[1] ? 0.025 : -0.3, 9 * v[2]]; }),
          i ? 4 : 31, [1, 1, 1], [f.l, f.l, f.l, f.l], [0, 0, 0, 0]);
      });
    }
    // れんがの煙突の最上段だけ、内側へ一段落ちる石のふちにする。
    function chimney(o, cap) {
      var x = Math.min.apply(null, cap.map(function (p) { return p[0]; })) + 1;
      var z = Math.min.apply(null, cap.map(function (p) { return p[2]; })) + 1;
      function ring(r, y) { return [[x-r,y,z+r], [x+r,y,z+r], [x+r,y,z-r], [x-r,y,z-r]]; }
      var base = ring(1, 11), rim = ring(1.16, 12), mouth = ring(0.7, 12), bottom = ring(0.7, 11);
      function face(points, tex, light) { o.face(points, tex, [1, 1, 1], [light, light, light, light], [0, 0, 0, 0]); }
      for (var i = 0; i < 4; i++) {
        var j = (i + 1) % 4;
        face([base[i], base[j], rim[j], rim[i]], 6, [0.8, 0.6, 0.65, 0.72][i]);
        face([rim[i], rim[j], mouth[j], mouth[i]], 15, 1);
        face([mouth[i], mouth[j], bottom[j], bottom[i]], 6, 0.45);
      }
      face(bottom, 6, 0.2);
    }
    // soil＝空いている場所。地面を 土の色にする
    V.lot = function (cells, soil, lit, lot, baseFaces) {
      var finished = lot && !lot.job && lot.n > 0;
      if (finished) cells = displayCells(cells, lot);
      var w = { v: function (x, y, z) { return cells[x + ',' + y + ',' + z]; }, info: function (x, y, z) { var v = w.v(x, y, z); return v == null ? null : C.BY[v >> 2] || null; }, rot: function (x, y, z) { return w.v(x, y, z) & 3; }, id: function (x, y, z) { var v = w.v(x, y, z); return v == null ? 0 : v >> 2; }, opaque: function (x, y, z) { return y < 0 || C.solidCube(w.info(x, y, z)); } }, top = {}, o = baseFaces || new Out(), og = new Out(), g = new T3.Group();
      Object.keys(cells).forEach(function (s) { var p = s.split(',').map(Number); if (w.opaque(p[0], p[1], p[2])) top[p[0] + ',' + p[2]] = Math.max(top[p[0] + ',' + p[2]] || 0, p[1]); }); var L = function (x, y, z) { var t = top[x + ',' + z]; return t == null || y > t ? 1 : 0.6; }, D = lit ? function (x, y, z) { var d = Math.hypot(lit[0] - x, lit[1] - y, lit[2] - z); return d < 7 ? 1.1 * Math.pow(1 - d / 7, 1.2) : 0; } : function () { return 0; };   // lit＝人が住む建物の、夜の明かりの場所
      if (lot && lot.k === 'kouen' && Object.keys(cells).length) { g.park = true; parkBase(o, false); }
      var cap = lot && lot.k === 'kajiba' ? Object.keys(cells).filter(function (s) {
        return s.split(',')[1] === '11';
      }).map(function (s) { return s.split(',').map(Number); }) : [];
      if (cap.length === 4) chimney(o, cap);
      var garden = lot && (lot.picture || lot.n > 1) && (lot.k === 'fusha' || lot.k === 'tokei');
      Object.keys(cells).forEach(function (s) {
        var p = s.split(',').map(Number), id = cells[s] >> 2;
        if (cap.length === 4 && p[1] === 11) return;
        if (garden && !p[1] && (id === C.KEY.hana.id || id === C.KEY.lamp.id)) {
          var start = o.p.length;
          emit(w, p[0], p[1], p[2], o, og, L, D);
          var x = p[0], z = p[2];
          for (var i = 0; i < lot.r; i++) { var t = x; x = 8 - z; z = t; }
          var dx = z === 7 ? (x < 4 ? 2 : 6) - x : (x < 4 ? x / 2 + 1 : 7) - x;
          var dz = (lot.k === 'fusha' ? 4 : 5) + (z === 8 ? 1 : 0) - z;
          for (i = 0; i < lot.r; i++) { t = dx; dx = dz; dz = -t; }
          for (i = start; i < o.p.length; i += 3) { o.p[i] += dx; o.p[i + 2] += dz; }
        } else emit(w, p[0], p[1], p[2], o, og, L, D);
      });
      if (lot && lot.k === 'pool') {
        // 水面と歩く高さは保ち、ふちの外側だけを低く面取りする。
        for (var j = 0; j < o.p.length; j += 3) {
          if (o.p[j + 1] !== 1) continue;
          var x = o.p[j], z = o.p[j + 2];
          for (var i = 0; i < lot.r; i++) { var t = x; x = 9 - z; z = t; }
          if (x === 0 || x === 9 || z === 0 || z === 8) o.p[j + 1] = 0.45;
        }
        g.pool = true;
      }
      if (finished) {
        var start = o.p.length / 3;
        landmark(o, lot, false);
        g.markStart = start;
        g.markEnd = o.p.length / 3;
        g.model = { k: lot.k, n: lot.n, r: lot.r };
      }
      if (soil) for (var a = 0; a < 9; a++) for (var b = 0; b < 9; b++) o.face([[a, 0.02, b + 1], [a + 1, 0.02, b + 1], [a + 1, 0.02, b], [a, 0.02, b]], 4, [1, 1, 1], [1, 1, 1, 1], [0, 0, 0, 0]); if (o.i.length) g.add(new T3.Mesh(geo(o), M)); if (og.i.length) { var m = new T3.Mesh(geo(og), G); m.renderOrder = 2; g.add(m); } g.tris = (o.i.length + og.i.length) / 3; return g;
    };
    // ドーム正面のガラスを、耳と牙のある門の顔に置き換える。屋根の曲面と顔の隙間も閉じる。
    function monsterGate(rim, rows, mid, wall, front, half) {
      var last = rows[rows.length - 1], height = last[0][1] - wall;
      var violet = '#8152ce', dark = '#452976', ink = '#21183e', pink = '#ff8e94';
      // 顔の幅を左右各1、高さを1として、手前に目と頬を浮かせる。
      function point(x, y, depth) { return [mid + half*x, wall + height*y, front - 0.32*y + depth]; }
      function patch(points, color, shade) {
        var light = shade || [1,1,1,1];
        rim.face(points, 0, rgb(color), light, light);
      }
      function plate(points, depth, color) {
        patch(points.map(function (p) { return point(p[0],p[1],depth); }), color);
      }
      var a = point(-1,1,0), b = point(1,1,0);
      patch([point(-1,0,0),point(1,0,0),b,a], violet, [0.74,0.55,1.04,1.24]);
      patch([a,b,last[2*half],last[0]], '#b08aff');
      [-1,1].forEach(function (side) {
        var top = side < 0 ? a : b, edge = side < 0 ? 0 : 2*half;
        for (var i = 1; i < rows.length; i++) patch([rows[i-1][edge],rows[i][edge],top], dark);
        // 外へ反った厚い耳。根元を頭の両肩に差し込む。
        function ear(x,y,d) { return point(side*x,y,d); }
        var shell = [ear(0.58,0.96,-0.06),ear(1,0.73,-0.06),ear(1.32,1.33,0.06),ear(1.21,1.43,0.06)];
        var back = shell.map(function (p) { return [p[0],p[1],p[2]-0.38]; });
        patch(shell, violet, [1,0.68,1.15,1.24]); patch(back, dark);
        for (i = 0; i < 4; i++) {
          var j = (i+1)%4;
          patch([shell[i],shell[j],back[j],back[i]], i < 2 ? dark : '#bb9aff');
        }
        patch([ear(0.79,1.02,0.01),ear(1,0.88,0.01),ear(1.2,1.3,0.1)], pink);
        // 八角形の目の周りを面取りし、斜めからも厚みを見せる。
        var x = side*0.46;
        var eye = [[-0.14,0.42],[0.14,0.42],[0.205,0.5],[0.205,0.81],[0.14,0.9],[-0.14,0.9],[-0.205,0.81],[-0.205,0.5]];
        var white = eye.map(function (v) { return point(x+v[0],v[1],0.1); });
        var edgeEye = eye.map(function (v) { return point(x+v[0]*1.14,0.66+(v[1]-0.66)*1.14,0); });
        white.forEach(function (p,i) {
          var j = (i+1)%8;
          patch([edgeEye[i],edgeEye[j],white[j],p], i >= 3 && i <= 5 ? '#c2a5fa' : dark);
        });
        patch([white[0],white[1],white[2],white[7]],'#fffbea');
        patch([white[7],white[2],white[3],white[6]],'#fffbea');
        patch([white[6],white[3],white[4],white[5]],'#fffbea');
        function rect(cx,w,lo,hi,d,c) {
          plate([[cx-w,lo],[cx+w,lo],[cx+w,hi],[cx-w,hi]],d,c);
        }
        var pupil = x - side*0.035;
        rect(pupil,0.11,0.49,0.8,0.115,ink);
        rect(pupil-0.04,0.043,0.67,0.77,0.13,'#ffffff');
        rect(side*0.72,0.12,0.3,0.41,0.035,pink);
      });
      plate([[-0.4,0.37],[0.4,0.37],[0.23,0.09],[-0.23,0.09]],0.012,ink);
      plate([[-0.17,0.1],[0.17,0.1],[0.11,0.2],[-0.11,0.2]],0.022,'#ff607b');
      [-1,1].forEach(function (s) {
        plate([[s*0.33,0.37],[s*0.16,0.37],[s*0.21,0.18]],0.044,'#fffbea');
      });
      plate([[-0.11,0.8],[0,0.65],[0.11,0.8],[0,0.96]],0.05,'#ffe368');
    }
    // 両側の木と寝床、入口の街灯からの距離で、夜の暖色を頂点ごとに決める。
    function houseGlow(x,y,z) {
      var dx = Math.abs(x - 10);
      var tree = Math.hypot(dx - 4.5,y - 3.5,z - 6.5);
      var bed = Math.hypot(dx - 1.5,y - 1,z - 5);
      var gate = Math.hypot(dx - 2.5,y - 2,z - 17.5);
      return Math.max(0, 1.2 - Math.min(tree,bed,gate)*0.135);
    }
    // モンスターハウス。入口は +z。丸い壁と屋根は厚みのない一枚の面を両側から見る。
    var rimMaterial, paneMaterial;
    V.monsterHouse = function (dan) {
      if (!Number.isInteger(dan) || dan < 1 || dan > 5) return null;
      var big = dan === 5, mid = root.TochiMachi.MONSTER_HOUSE.size / 2;
      var radius = root.TochiMachi.MONSTER_HOUSE.radii[dan], half = big ? 4 : dan === 1 ? 2 : 3;
      var wall = big ? 5 : 4, front = mid + radius, trees = dan >= 3, water = dan >= 4;
      var cells = {}, rim = new Out(), panes = new Out(), floor = new Out();
      function put(x, y, z, k) { cells[x + ',' + y + ',' + z] = C.KEY[k].id * 4; }
      // 正面の平らな部分は丸ごと空け、階段状の大きな門をはめる。
      for (var x = mid - half; x < mid + half; x++) {
        var edge = Math.min(x - mid + half, mid + half - 1 - x);
        for (var y = 0; y < wall; y++) {
          if (edge && y < wall - 1 && !(big && edge === 1 && y === wall - 2)) continue;
          put(x, y, front - 1, y === wall - 1 ? (big && edge === 3 ? 'hoshi' : 'kin') :
            !y || y === wall - 2 ? 'tairu' : 'dairi');
        }
      }
      [0, 1].forEach(function (side) {
        var a = side ? mid + half + 1 : mid - half - 2;
        for (var j = 0; j < (trees ? 3 : 2); j++) {
          put(a, 0, front - 3 - j, 'kusa');
          put(a, 1, front - 3 - j, 'hana');
        }
        if (!trees) return;
        if (big) put(side ? 12 : 7, 0, 17, 'gaitou');
        var tx = side ? 14 : 5, tz = side ? 7 : 6;
        for (var h = 0; h < 4; h++) put(tx, h, tz, 'maruta');
        for (var dx = -2; dx <= 2; dx++) for (var dz = -2; dz <= 2; dz++) {
          var d = Math.abs(dx) + Math.abs(dz);
          if (d <= (big ? 3 : 2)) put(tx + dx, 4, tz + dz, 'ha');
          if (d <= 1) put(tx + dx, 5, tz + dz, 'ha');
          if (d === 2 && !dx) put(tx, 3, tz + dz, 'kin');
        }
        put(tx, 6, tz, 'ha');
        put(side ? 11 : 8, 0, 5, 'bed');
        if (big) put(side ? 12 : 7, 0, 5, 'bed');
      });
      if (!trees) put(9, 0, 9, 'bed');
      // 池・橋・小道は一つの床。板の下に水面を重ねない。
      function deck(z) { return 0.02 + 0.42 * Math.sin(Math.PI * (z - 8) / 6); }
      for (x = 1; x < 19; x++) for (var z = 3; z < front; z++) {
        var path = x >= 9 && x <= 10, pool = water && Math.pow((x - 9.5) / 6.5, 2) + Math.pow((z - 10.5) / 3, 2) <= 1;
        if (!(pool || path && z >= (trees ? 5 : 10))) continue;
        var bridge = pool && path, tile = bridge ? 7 : pool ? 17 : 16, bright = pool ? 0.33 : 0;
        var lo = bridge ? deck(z) : 0.02, hi = bridge ? deck(z + 1) : 0.02;
        floor.face([[x,hi,z+1],[x+1,hi,z+1],[x+1,lo,z],[x,lo,z]], tile, rgb(), [1,1,1,1], [bright,bright,bright,bright]);
      }
      if (water) {
        var box = blocks(floor, 0);
        [9, 11].forEach(function (x) {
          for (var z = 8; z < 14; z++) {
            var start = deck(z), end = deck(z + 1);
            var edge = [[x,start,z],[x,end,z+1]];
            if (z < 13) edge.push([x,0.02,z+1]);
            if (z > 8) edge.push([x,0.02,z]);
            rim.face(edge, 7, rgb(), [0.7,0.7,0.6,0.6], [0,0,0,0]);
            box(x, (start + end) / 2 + 0.7, z + 0.5, 0.14, 0.15, 1, '#dc533f', { slope: end - start });
          }
          [8,10,12,14].forEach(function (z) {
            box(x, 0.02, z, 0.21, deck(z) + 0.92, 0.21, '#ab3928', { base: true });
          });
        });
      }
      // 外周の直線と四隅の円弧をつなぐ。細い縦枠の位置でも分割し、ガラスとは重ねない。
      var line = [], corner = radius - half, steps = big ? 8 : trees ? 6 : 4;
      function point(x, z, side, rib) {
        for (var j = 0; j < side; j++) { var t = x; x = z; z = -t; }
        line.push({ x: x, z: z, rib: rib });
      }
      for (var side = 0; side < 4; side++) {
        for (var i = -half; i < half; i++) point(i, radius, side, false);
        for (i = 0; i < steps; i++) {
          var angle = i * Math.PI / (2 * steps);
          point(half + corner * Math.sin(angle), half + corner * Math.cos(angle), side, i % 4 === 0);
          if (i % 4 === 0) {
            angle += 0.26 / corner;
            point(half + corner * Math.sin(angle), half + corner * Math.cos(angle), side, false);
          }
        }
      }
      function ring(scale, height) {
        return line.map(function (p) { return [mid + p.x * scale, height, mid + p.z * scale]; });
      }
      var teal = '#299b94', ivory = '#fff2c5', gold = '#ffb935', base = ring(1, 0);
      var gate = [], gateRows = dan === 1 ? 2 : 3;
      function band(top, row) {
        if (row >= wall - 1 && row < wall + gateRows) gate.push(top);
        line.forEach(function (p, i) {
          if (i < half * 2 && row < wall + gateRows) return;
          var j = (i + 1) % line.length, pts = [base[i], base[j], top[j], top[i]];
          var trim = !row || row === wall - 1 || p.rib;
          var glow = big && trim ? (row === wall - 1 ? 0.85 : 0.28) : 0;
          var shade = (row >= wall ? 0.95 : 0.82) + 0.09 * (p.z - p.x) / radius;
          var color = trim ? (!row ? teal : row === wall - 1 ? gold : ivory) : '#a5fff5';
          (trim ? rim : panes).face(pts, trim ? 1 : 11, rgb(color), [shade,shade,shade,shade], [glow,glow,glow,glow]);
        });
        base = top;
      }
      for (y = 0; y < wall; y++) band(ring(1, y + 1), y);
      // 楕円の頂部を水平に切り、ふちを金色にした丸い天窓で閉じる。
      var arcs = big ? 9 : 4 + dan, peak = [0,8,9,10,10.5,14][dan], endAngle = 1.33;
      for (i = 1; i <= arcs; i++) {
        angle = endAngle * i / arcs;
        band(ring(Math.cos(angle), wall + (peak-wall)*Math.sin(angle)/Math.sin(endAngle)), wall + i - 1);
      }
      monsterGate(rim, gate, mid, wall, front, half);
      var inner = ring(0.19, peak), center = [mid,peak,mid];
      base.forEach(function (p, i) {
        var j = (i+1)%base.length, glow = big ? 0.95 : 0;
        rim.face([p,base[j],inner[j],inner[i]], 0, rgb(gold), [1,1,1,1], [glow,glow,glow,glow]);
        rim.face([inner[i],inner[j],center], 0, rgb('#62e3dd'), [0.84,0.84,1.25], [glow,glow,glow]);
      });
      var g = V.lot(cells, false, null, null, floor);
      if (big) {
        var attr = g.children[0].geometry.attributes, pos = attr.position;
        for (i = 0; i < pos.count; i++) {
          var glow = houseGlow(pos.getX(i),pos.getY(i),pos.getZ(i));
          attr.li.setY(i,Math.max(attr.li.getY(i),glow));
        }
      }
      if (!rimMaterial) {
        rimMaterial = mat({ side: T3.DoubleSide });
        paneMaterial = mat({ side: T3.DoubleSide, transparent: true, depthWrite: false });
      }
      g.add(new T3.Mesh(geo(rim), rimMaterial));
      var glass = new T3.Mesh(geo(panes), paneMaterial);
      glass.renderOrder = 2;
      g.add(glass);
      // 透明な両面材は Three.js が裏と表を別々に描く。
      g.tris += (rim.i.length + 2 * panes.i.length) / 3;
      return g;
    };
    // 広場は町とは別に描く。芝生・小道・周囲の木は一つにまとめる。
    V.monsterGarden = function (dan) {
      var p = root.TochiMachi.MONSTER_HOUSE, o = new Out(), box = blocks(o, 0);
      var start = 10 + p.radii[dan];
      for (var x = -p.x; x < p.width - p.x; x++) for (var z = -p.z; z < p.depth - p.z; z++) {
        var path = z >= start && x >= 9 && x <= 10;
        var shade = !dan || Math.hypot(x - 9.5, z - 9.5) > p.radii[dan] ? 1 : 0.85;
        var grass = [[x,0,z+1],[x+1,0,z+1],[x+1,0,z],[x,0,z]];
        o.face(grass, path ? 16 : 2, rgb(), [shade,shade,shade,shade],
          dan === 5 ? grass.map(function (v) { return houseGlow(v[0],0,v[2]); }) : [0,0,0,0]);
      }
      for (var i = 0; i < 32; i++) {
        var a = i * Math.PI / 16, h = 3 + i * 7 % 5;
        box(10 + 34 * Math.cos(a), -6, 10 + 34 * Math.sin(a), 11, h + 5, 11, i % 2 ? '#73bb89' : '#619da4', { base: true, top: 0.45 });
      }
      box(10, -2, 10, 96, 1.94, 96, '#79c779', { base: true, tex: 0 });
      [-2,22].forEach(function (x) {
        [-2,4,10,16,22].forEach(function (z, i) {
          box(x, 0, z, 0.8, 2, 0.8, '', { tex: 8, base: true });
          box(x, 2, z, 3, 2 + i % 2, 3, i % 2 ? '#9be076' : '#6cc990', { top: 0.72 });
        });
      });
      if (!dan) {
        // 1段目のドームと同じ形の土台。この上に、解いた分のブロックが積み上がる（monsterStack）。
        for (i = 0; i < 30; i++) wallBlock(o, i, 0, FOOT, 4, 5.05, 16, '', [true, true, false]);
        box(10, 0, 10, 0.55, 1.45, 0.55, '#24a258', { base: true });
        [-1,1].forEach(function (k) { box(10 + k * 0.82, 1.15, 10, 1.7, 0.5, 1.2, '#a3e635', { rise: k * 0.8 }); });
        box(10, 1.5, 10, 1.1, 1, 1.1, '#ff8b84');
      }
      return new T3.Mesh(geo(o), M);
    };
    // 1段目ができるまでの壁。ドームの外周を門の両脇から奥へ、1周30個・10周で高さ4（ドームの壁と同じ）まで積む。
    var FOOT = 0.26, COURSE = 0.374, ROUND = 30, CORNER = 1.5 * Math.PI;
    // 門の右脇から奥の真ん中までを0〜15で表す。size＝中心から壁までの長さ（4〜5）。角は半径 size-2 の円弧。
    function wallPoint(t, side, size) {
      var d = t / 15 * (2 * CORNER + 6), r = size - 2, x, z, a;
      if (d < CORNER) { a = d / 3; x = 2 + r * Math.sin(a); z = 2 + r * Math.cos(a); }
      else if (d < CORNER + 4) { x = size; z = 2 - (d - CORNER); }
      else if (d < 2 * CORNER + 4) { a = (d - CORNER - 4) / 3; x = 2 + r * Math.cos(a); z = -2 - r * Math.sin(a); }
      else { x = 2 - (d - 2 * CORNER - 4); z = -size; }
      return [10 + side * x, 10 + z];
    }
    // 1段おきに半分ずらして積む。i＝周の中の番号（左右交互）、row＝何周目か
    function wallCut(j, row) { return j <= 0 ? 0 : j >= 15 ? 15 : row % 2 ? j - 0.5 : j; }
    function wallBlock(o, i, row, h, inner, outer, tile, color, show) {
      var side = i % 2 ? 1 : -1, j = i >> 1, y = show.y || 0;
      var near = wallCut(j, row), far = wallCut(j + 1, row);
      var a = wallPoint(near, side, outer), b = wallPoint(far, side, outer), c = wallPoint(far, side, inner), d = wallPoint(near, side, inner);
      function face(p, q, top) {
        var v = top ? [[p[0],y+h,p[1]],[q[0],y+h,q[1]],[c[0],y+h,c[1]],[d[0],y+h,d[1]]] : [[p[0],y,p[1]],[q[0],y,q[1]],[q[0],y+h,q[1]],[p[0],y+h,p[1]]];
        // 左右は鏡の形なので、片側だけ並びを逆にして表を外へ向ける。明るさは表の向きから決める
        var nx = side * (p[1] - q[1]), nz = side * (q[0] - p[0]), n = Math.hypot(nx, nz) || 1;
        var l = top ? 1 : 0.73 + (0.1 * nz - 0.09 * nx) / n;
        if (side < 0) v.reverse();
        o.face(v, tile, rgb(color), [l,l,l,l], [0.3,0.3,0.3,0.3], side < 0 ? [[0,1],[1,1],[1,0],[0,0]] : null);
      }
      face(a, b); face(c, d);
      if (show[0]) face(a, b, true);
      if (show[1] && !j) face(d, a);
      if (show[2]) face(b, c);
    }
    // 手元のブロックで積んだ所（金・白い石）を下から、手元が無くて足りなかった所は葉のブロックで。解いた分だけ必ず高くなる。
    function monsterWall(count, all) {
      var o = new Out(), total = Math.max(count, all || 0);
      for (var i = 0; i < total; i++) {
        var row = Math.floor(i / ROUND), k = i % ROUND, j = k >> 1, up = (row + 1) * ROUND + k % 2;
        // 上の段で、このブロックの端までを ふさぐ番号
        var over = up + 2 * Math.min(14, j + (row % 2 ? 0 : 1));
        var show = [over >= total, true, j < 14 && i + 2 >= total];
        show.y = FOOT + row * COURSE;
        var paid = i < count, pillar = j === 0 || j === 5 || j === 9;
        wallBlock(o, k, row, COURSE, 4.2, 4.9, !paid ? 12 : pillar ? 19 : 20, '', show);
      }
      return new T3.Mesh(geo(o), M);
    }
    // 2段目からは正面の両側に6×5×5ずつ。共有面と地面側の面は出さない。
    V.monsterBlock = function (dan, i) {
      if (!dan) {
        var row = Math.floor(i / ROUND), n = i % ROUND >> 1;
        var p = wallPoint((wallCut(n, row) + wallCut(n + 1, row)) / 2, i % 2 ? 1 : -1, 4.55);
        return [p[0], FOOT + (row + 0.5) * COURSE, p[1]];
      }
      var j = Math.floor(i / 2);
      return [10 + (i % 2 ? 1 : -1) * (1.55 + j % 6 * 0.46), 0.18 + Math.floor(j / 30) * 0.36,
        10 + root.TochiMachi.MONSTER_HOUSE.radii[dan] + 0.23 + (Math.floor(j / 6) % 5) * 0.46];
    };
    // all＝解いた分の数（手元が足りずに積めなかった分も入る。1段目だけで使う）
    V.monsterStack = function (dan, count, all) {
      if (!dan) return monsterWall(count, all);
      var o = new Out();
      for (var i = 0; i < count; i++) {
        var p = V.monsterBlock(dan, i), j = Math.floor(i / 2), x = j % 6, z = Math.floor(j / 6) % 5;
        var inner = x > 0, outer = x < 5 && i + 2 < count;
        var hidden = [i + 60 < count, true, z < 4 && i + 12 < count, z > 0, i % 2 ? outer : inner, i % 2 ? inner : outer];
        F.forEach(function (d, f) {
          if (hidden[f]) return;
          var l = d.l;
          o.face(d.v.map(function (v) { return [p[0] + (v[0] - 0.5) * 0.46, p[1] + (v[1] - 0.5) * 0.36, p[2] + (v[2] - 0.5) * 0.46]; }),
            j % 3 ? 20 : 19, rgb(), [l,l,l,l], [0.35,0.35,0.35,0.35]);
        });
      }
      return new T3.Mesh(geo(o), M);
    };
    // 町の歩行用。建物を東西・南北から見る9通りの索引を、建てる時だけ作る。
    // 横から見て必ず裏を向く面だけ省く。上下面や斜面、カメラが幅の中にある軸はそのまま。
    V.townSides = function (group, only) {
      (only ? [only] : group.children).forEach(function (mesh) {
        var g = mesh.geometry, pos = g.attributes.position, index = g.index.array;
        var parts = [[], [], [], [], []], ranges = [], all = [];
        var u = new T3.Vector3(), v = new T3.Vector3(), w = new T3.Vector3();
        g.computeBoundingBox();
        for (var i = 0; i < index.length; i += 3) {
          var a = index[i], b = index[i + 1], c = index[i + 2];
          u.fromBufferAttribute(pos, a);
          v.fromBufferAttribute(pos, b).sub(u);
          var normal = v.cross(w.fromBufferAttribute(pos, c).sub(u));
          var side = normal.y ? 0 : !normal.z ? (normal.x < 0 ? 1 : 2) : !normal.x ? (normal.z < 0 ? 3 : 4) : 0;
          parts[side].push(a, b, c);
        }
        for (var z = 0; z < 3; z++) for (var x = 0; x < 3; x++) {
          var start = all.length;
          parts.forEach(function (part, side) {
            if (side && (side === x || z && side === z + 2)) return;
            for (var j = 0; j < part.length; j++) all.push(part[j]);
          });
          ranges.push([start, all.length - start]);
        }
        g.setIndex(all); g.setDrawRange(0, index.length);
        mesh.townRange = function (p) {
          var box = g.boundingBox, dx = p.x - group.position.x, dz = p.z - group.position.z;
          var x = dx > box.max.x ? 1 : dx < box.min.x ? 2 : 0;
          var z = dz > box.max.z ? 1 : dz < box.min.z ? 2 : 0;
          return ranges[x + 3 * z];
        };
        mesh.onBeforeRender = function (renderer, scene, camera) {
          var r = mesh.townRange(camera.position); g.setDrawRange(r[0], r[1]);
        };
      });
    };
    // 遠景は2×2ごとに屋根の高さと色を拾い、隣に隠れる壁を省く。
    V.distanceLot = function (g, cells) {
      var columns = {}, o = new Out(), full = g.children.slice();
      if (g.model) {
        cells = displayCells(cells, g.model);
        landmark(o, g.model, true);
      }
      Object.keys(cells).forEach(function (s) {
        var a = s.split(',').map(Number), b = C.BY[cells[s] >> 2];
        if (!b || b.pass && !b.door) return;
        var x = a[0] >> 1, z = a[2] >> 1, key = x + ',' + z;
        var c = columns[key] || (columns[key] = { x: x, z: z, h: 0 });
        var height = a[1] + (g.pool ? 0.5 : 1);
        if (height > c.h) { c.h = height; c.top = b; }
        if (a[1] <= 2 && !b.s) c.wall = b;
      });
      if (g.park) parkBase(o, true);
      Object.values(columns).forEach(function (c) {
        F.forEach(function (f, i) {
          if (i === 1) return;
          var other = columns[(c.x + f.n[0]) + ',' + (c.z + f.n[2])], low = i && other ? other.h : 0;
          if (low >= c.h) return;
          var b = i && c.wall || c.top, t = Array.isArray(b.t) ? b.t[f.t] : b.t;
          o.face(f.v.map(function (v) { return [Math.min(9, 2 * (c.x + v[0])), v[1] ? c.h : low, Math.min(9, 2 * (c.z + v[2]))]; }),
            t || 0, rgb(b.c), [f.l, f.l, f.l, f.l], [0, 0, 0, 0]);
        });
      });
      if (!o.i.length) return;
      var far = new T3.Mesh(geo(o), M); far.visible = false; g.add(far); V.townSides(g, far);
      g.far = far;
      g.showDetail = function (on) {
        if (far.visible === !on) return;
        far.visible = !on;
        for (var i = 0; i < full.length; i++) full[i].visible = on;
      };
    };
    // 図書館などが集中しても、入口に近い建物を優先する。客や看板の分も空けておく。
    var closeLots = [];
    V.townDetail = function (groups, p, entrance) {
      var left = 18000 - 200, i, j, g;
      closeLots.length = 0;
      for (i = 0; i < groups.length; i++) {
        g = groups[i];
        if (!g.far) { left -= g.tris; continue; }
        var dx = p.x - g.position.x - 4.5, dz = p.z - g.position.z - 4.5;
        g.range2 = g === entrance ? -1 : dx*dx + dz*dz;
        var simple = g.far.townRange(p)[1] / 3;
        left -= simple;
        if (g.range2 > 169) { g.showDetail(false); continue; }
        var extra = -simple;
        for (j = 0; j < g.children.length; j++) {
          var mesh = g.children[j];
          if (mesh !== g.far && mesh.townRange) extra += mesh.townRange(p)[1] / 3;
        }
        g.extra = extra;
        closeLots.push(g);
      }
      closeLots.sort(function (a,b) { return a.range2 - b.range2; });
      for (i = 0; i < closeLots.length; i++) {
        g = closeLots[i];
        g.showDetail(g.extra <= left);
        if (g.extra <= left) left -= g.extra;
      }
      closeLots.length = 0;
    };
    // 入口の片側に木の支柱と厚みのある看板を置く。面の絵は同じ立体から作る。
    V.entrance = function (g, lot, image) {
      var board = new Out(), box = blocks(board, lot.r);
      var park = lot.k === 'kouen', bread = lot.k === 'pan';
      var x = park ? 1.48 : bread ? 3 : 2.72, y = park ? 4.12 : 1.11, width = bread ? 1.98 : 2.45;
      box(x,0,8.83,0.24,y,0.22,'#884321');
      box(x,y,8.83,width,1.55,0.27,'#87401e');
      var wood = new T3.Mesh(geo(board), M);
      g.add(wood);
      var texture = new T3.CanvasTexture(image); texture.colorSpace = T3.SRGBColorSpace;
      var label = new T3.Mesh(new T3.PlaneGeometry(width-0.17,1.39), new T3.MeshBasicMaterial({ map: texture }));
      var point = lotPoint(lot.r,x,y+0.775,8.98);
      label.geometry.rotateY(lot.r * Math.PI/2);
      label.geometry.translate(point[0],point[1],point[2]);
      label.addEventListener('removed', function () { texture.dispose(); label.material.dispose(); });
      g.add(label);
    };
    V.badge = function (k) {
      var o = new Out(), g = new T3.Group();
      landmark(o, { k: k, n: 1, r: 0 }, false);
      if (!o.i.length) return null;
      var geometry = geo(o); geometry.computeBoundingBox();
      var c = geometry.boundingBox.getCenter(new T3.Vector3());
      geometry.translate(-c.x,-c.y,-c.z); geometry.computeBoundingSphere();
      g.add(new T3.Mesh(geometry, M)); return g;
    };
    V.unlot = function (g) { if (!g) return; if (g.parent) g.parent.remove(g); g.children.slice().forEach(function (m) { g.remove(m); m.geometry.dispose(); }); };
    V.mapTile = function (n) {
      var c = document.createElement('canvas'); c.width = c.height = 64;
      TILE[n](c.getContext('2d'), rnd(n * 97 + 11));
      return c;
    };
    V.road = function (lots) {                                                   // 土地のまわりの道と、門・場所の前の道
      var o = new Out(), done = {}, w = [1, 1, 1], q = function (x, z) { var k = x + ',' + z; if (done[k]) return; done[k] = 1; o.face([[x, 0.03, z + 1], [x + 1, 0.03, z + 1], [x + 1, 0.03, z], [x, 0.03, z]], 16, w, [1, 1, 1, 1], [0, 0, 0, 0]); }, i, j;
      if (Array.isArray(lots)) lots = root.TochiMachi.streets(lots);
      Object.keys(lots).forEach(function (key) { var p = key.split(','); q(+p[0], +p[1]); });
      var m = new T3.Mesh(geo(o), M); scene.add(m); return m;
    };

    // ---- 置く所の わく・はずむ つぶ ----
    var box = new T3.LineSegments(new T3.EdgesGeometry(new T3.BoxGeometry(1.03, 1.03, 1.03)), new T3.LineBasicMaterial({ color: '#ffffff', transparent: true })), fl = 0; box.visible = false; scene.add(box);
    V.flash = function (x, y, z, c, h) { box.position.set(x + 0.5 - C.W / 2, y + (h || 1) / 2 - C.BASE, z + 0.5 - C.D / 2); box.scale.set(1, h || 1, 1); box.material.color.set(c || '#ffffff'); box.visible = true; fl = 0.35; };
    var ND = 40, dots = [], cube = new T3.InstancedMesh(new T3.BoxGeometry(1, 1, 1), new T3.MeshBasicMaterial(), ND), m4 = new T3.Matrix4(), col = new T3.Color(), nx = 0; cube.frustumCulled = false; cube.visible = false; for (var i0 = 0; i0 < ND; i0++) { dots.push({ life: 0 }); cube.setColorAt(i0, col); } scene.add(cube);
    V.puff = function (x, y, z, c, n) { for (var i = 0; i < n; i++) { var d = dots[nx]; d.x = x + 0.5 - C.W / 2 + (Math.random() - 0.5) * 0.7; d.y = y + 0.5 - C.BASE + (Math.random() - 0.5) * 0.7; d.z = z + 0.5 - C.D / 2 + (Math.random() - 0.5) * 0.7; d.a = (Math.random() - 0.5) * 4; d.b = 2 + Math.random() * 3; d.c = (Math.random() - 0.5) * 4; d.s = 0.12 + Math.random() * 0.12; d.life = 0.6; cube.setColorAt(nx, col.set(c)); nx = (nx + 1) % ND; } cube.instanceColor.needsUpdate = true; };
    // たたくと、まわりの物が 根もとを残して ゆれる（木・花・さく・家具。形の記録は変えない）。x・y・z＝主人公の足もと（立体の座標）
    var hT = 0, hA = 0; V.shake = function (x, y, z, a) { uHit.value.set(x, y, z, 3.4); hT = 0.6; hA = a; };
    V.tick = function (dt) {
      if (hT > 0) { hT = Math.max(0, hT - dt); var hs = Math.sin((0.6 - hT) * 34) * 0.2 * hT / 0.6; uKick.value.set(Math.cos(hA) * hs, Math.sin(hA) * hs); if (!hT) uHit.value.w = 0; }
      if (fl > 0) { fl -= dt; box.material.opacity = Math.max(0, fl / 0.35); if (fl <= 0) box.visible = false; }
      var any = false; dots.forEach(function (d, i) { if (d.life > 0) { d.life -= dt; d.b -= 14 * dt; d.x += d.a * dt; d.y += d.b * dt; d.z += d.c * dt; any = true; } var s = d.life > 0 ? d.s : 0; cube.setMatrixAt(i, m4.makeScale(s, s, s).setPosition(d.x || 0, d.y || 0, d.z || 0)); }); cube.visible = any; if (any) cube.instanceMatrix.needsUpdate = true; return any || fl > 0;
    };
    V.free = function () {
      chunks.forEach(function (c) { [c.a, c.b].forEach(function (m) { if (m) m.geometry.dispose(); }); });
      if (rimMaterial) { rimMaterial.dispose(); paneMaterial.dispose(); }
      tex.dispose(); M.dispose(); G.dispose();
    };
    V.day(true); return V;
  }
  // こわれた時に飛ぶつぶの色
  var PUFF = { 1: '#6cc24e', 2: '#a8713f', 3: '#a2a8b6', 4: '#f3dc98', 5: '#8f5a30', 6: '#4fae45', 7: '#5fb8f0', 9: '#d79a58', 10: '#d2573e', 11: '#fbf4e4', 12: '#d8f2ff', 13: '#c3cf82', 14: '#c6cbd6' };
  root.TochiView = { make: make, puff: function (id) { var b = C.BY[id]; return PUFF[id] || b && b.c || '#d79a58'; } };
})(window);
