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
      x.lineWidth = 5; x.strokeStyle = '#283964'; x.lineCap = 'round';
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
    // 町の見本の羽根と時計。元のマスの記録を変えず、手前の面に合わせる。
    function detail(o, lot) {
      var mill = lot.k === 'fusha', h = (lot.n === 1 ? 3.5 : 5.5) + Number(mill);
      function world(x, y, z) {
        for (var i = 0; i < lot.r; i++) { var t = x; x = z; z = 9 - t; }
        return [x, y, z];
      }
      if (!mill) {
        o.face([[3, -1.5], [6, -1.5], [6, 1.5], [3, 1.5]].map(function (p) {
          return world(p[0], h + p[1], 7.01);
        }), 26, [1, 1, 1], [1, 1, 1, 1], [0, 0, 0, 0]);
        return;
      }
      for (var i = 0; i < 4; i++) {
        var angle = i * Math.PI / 2 + Math.PI / 4, sn = Math.sin(angle), cs = Math.cos(angle);
        F.forEach(function (side) {
          var shade = side.l, tex = i % 2 ? 20 : 7;
          o.face(side.v.map(function (a) {
            var u = 0.25 + a[0] * (lot.n === 1 ? 2.9 : 3.9), v = (a[1] - 0.5) * (0.25 + a[0] * 0.86);
            return world(4.5 + u * cs - v * sn, h + u * sn + v * cs, 5.48 + 0.35 * a[2]);
          }), tex, i % 2 ? [1, 1, 1] : [1, 0.38, 0.36], [shade, shade, shade, shade], [0, 0, 0, 0]);
        });
      }
    }
    V.lot = function (cells, soil, lit, lot) {                                                // soil＝空いている場所。地面を 土の色にする
      var w = { v: function (x, y, z) { return cells[x + ',' + y + ',' + z]; }, info: function (x, y, z) { var v = w.v(x, y, z); return v == null ? null : C.BY[v >> 2] || null; }, rot: function (x, y, z) { return w.v(x, y, z) & 3; }, id: function (x, y, z) { var v = w.v(x, y, z); return v == null ? 0 : v >> 2; }, opaque: function (x, y, z) { return y < 0 || C.solidCube(w.info(x, y, z)); } }, top = {}, o = new Out(), og = new Out(), g = new T3.Group();
      Object.keys(cells).forEach(function (s) { var p = s.split(',').map(Number); if (w.opaque(p[0], p[1], p[2])) top[p[0] + ',' + p[2]] = Math.max(top[p[0] + ',' + p[2]] || 0, p[1]); }); var L = function (x, y, z) { var t = top[x + ',' + z]; return t == null || y > t ? 1 : 0.6; }, D = lit ? function (x, y, z) { var d = Math.hypot(lit[0] - x, lit[1] - y, lit[2] - z); return d < 7 ? 1.1 * Math.pow(1 - d / 7, 1.2) : 0; } : function () { return 0; };   // lit＝人が住む建物の、夜の明かりの場所
      var garden = lot && (lot.picture || lot.n > 1) && (lot.k === 'fusha' || lot.k === 'tokei');
      var mill = lot && lot.k === 'fusha' && lot.n < 3 && (lot.picture || lot.n > 1) && !lot.job;
      Object.keys(cells).forEach(function (s) {
        var p = s.split(',').map(Number), id = cells[s] >> 2;
        if (mill && (id === C.KEY.c_aka.id || id === C.KEY.c_ki.id)) return;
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
      if (mill || lot && lot.k === 'tokei' && !lot.job && (lot.picture || lot.n > 1)) detail(o, lot);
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
      if (soil) for (var a = 0; a < 9; a++) for (var b = 0; b < 9; b++) o.face([[a, 0.02, b + 1], [a + 1, 0.02, b + 1], [a + 1, 0.02, b], [a, 0.02, b]], 4, [1, 1, 1], [1, 1, 1, 1], [0, 0, 0, 0]); if (o.i.length) g.add(new T3.Mesh(geo(o), M)); if (og.i.length) { var m = new T3.Mesh(geo(og), G); m.renderOrder = 2; g.add(m); } g.tris = (o.i.length + og.i.length) / 3; return g;
    };
    // 町の歩行用。建物を東西・南北から見る9通りの索引を、建てる時だけ作る。
    // 横から見て必ず裏を向く面だけ省く。上下面や斜面、カメラが幅の中にある軸はそのまま。
    V.townSides = function (group) {
      group.children.forEach(function (mesh) {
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
        mesh.onBeforeRender = function (renderer, scene, camera) {
          var box = g.boundingBox, p = camera.position, dx = p.x - group.position.x, dz = p.z - group.position.z;
          var x = dx > box.max.x ? 1 : dx < box.min.x ? 2 : 0;
          var z = dz > box.max.z ? 1 : dz < box.min.z ? 2 : 0;
          var r = ranges[x + 3 * z]; g.setDrawRange(r[0], r[1]);
        };
      });
    };
    // 遠景は2×2ごとに屋根の高さと色を拾い、隣に隠れる壁を省く。
    V.distanceLot = function (g, cells) {
      var columns = {}, o = new Out(), full = g.children.slice();
      Object.keys(cells).forEach(function (s) {
        var a = s.split(',').map(Number), b = C.BY[cells[s] >> 2];
        if (!b || b.pass && !b.door) return;
        var x = a[0] >> 1, z = a[2] >> 1, key = x + ',' + z;
        var c = columns[key] || (columns[key] = { x: x, z: z, h: 0 });
        var height = a[1] + (g.pool ? 0.5 : 1);
        if (height > c.h) { c.h = height; c.top = b; }
        if (a[1] <= 2 && !b.s) c.wall = b;
      });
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
      var far = new T3.Mesh(geo(o), M); far.visible = false; g.add(far);
      g.distance = function (p) {
        var distant = Math.hypot(p.x - g.position.x - 4.5, p.z - g.position.z - 4.5) > 13;
        if (distant === far.visible) return;
        far.visible = distant; full.forEach(function (m) { m.visible = !distant; });
      };
    };
    V.unlot = function (g) { if (!g) return; if (g.parent) g.parent.remove(g); g.children.forEach(function (m) { m.geometry.dispose(); }); };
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
    V.free = function () { chunks.forEach(function (c) { [c.a, c.b].forEach(function (m) { if (m) m.geometry.dispose(); }); }); tex.dispose(); M.dispose(); G.dispose(); };
    V.day(true); return V;
  }
  // こわれた時に飛ぶつぶの色
  var PUFF = { 1: '#6cc24e', 2: '#a8713f', 3: '#a2a8b6', 4: '#f3dc98', 5: '#8f5a30', 6: '#4fae45', 7: '#5fb8f0', 9: '#d79a58', 10: '#d2573e', 11: '#fbf4e4', 12: '#d8f2ff', 13: '#c3cf82', 14: '#c6cbd6' };
  root.TochiView = { make: make, puff: function (id) { var b = C.BY[id]; return PUFF[id] || b && b.c || '#d79a58'; } };
})(window);
