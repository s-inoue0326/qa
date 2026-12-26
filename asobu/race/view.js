// レースの絵（three.js）。RaceCore の g を見て描くだけで、計算はしない。立体は m/*.glb（Blender で作成。作り方は README.md）
(function (root) {
  'use strict';
  var K = 1.9;                                                                  // 車とキャラの大きさ
  var PAINT = { boy: '#2f86e8', girl: '#ff7fb8', unicorn: '#a573ea', phoenix: '#ff8f2a', ghost: '#5c4fa0', grass: '#43b649', ice: '#35c5dc', metal: '#8f97a8', water: '#2563c9' };
  function paint(id) { return PAINT[id.split('_')[0]] || '#43b649'; }
  function make(canvas, base, ver) {
    var T3 = root.GM_THREE.THREE, loader = new root.GM_THREE.GLTFLoader(), V = { ok: false, still: false }, cache = {};
    var ren = new T3.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); ren.setClearColor(0, 0);
    var scene = new T3.Scene(), cam = new T3.PerspectiveCamera(60, 1, 0.3, 620), hemi = new T3.HemisphereLight('#ffffff', '#c9c0b0', 2.7), sun = new T3.DirectionalLight('#fff2dd', 2.4); sun.position.set(-0.5, 1, 0.6); scene.add(hemi, sun);
    var world = new T3.Group(), cars = new T3.Group(), fx = new T3.Group(); scene.add(world, cars, fx);
    var mat = new T3.MeshLambertMaterial({ vertexColors: true }), M4 = new T3.Matrix4(), Q = new T3.Quaternion(), E = new T3.Euler(), P3 = new T3.Vector3(), S3 = new T3.Vector3(), HIDE = new T3.Matrix4().makeScale(0, 0, 0);
    function load(n) { return cache[n] || (cache[n] = new Promise(function (ok, ng) { loader.load(base + 'm/' + n + '.glb' + ver, function (g) { var o = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(function (m) { if (m.isMesh) o[m.name] = { g: m.geometry, m: m.matrixWorld.clone() }; }); ok(o); }, null, ng); }).catch(function (e) { delete cache[n]; throw e; })); }
    function mesh(p, m) { var x = new T3.Mesh(p.g, m || mat), h = new T3.Group(); x.applyMatrix4(p.m); h.add(x); return h; }
    function mat4(x, y, z, ry, s) { return M4.compose(P3.set(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), S3.setScalar(s)); }
    function free(g) { while (g.children.length) { var c = g.children[0]; g.remove(c); c.traverse(function (m) { if (m.dispose && m.isInstancedMesh) m.dispose(); if (m.material && m.material !== mat && !m.material.keep) { if (m.material.map && !m.material.map.keep) m.material.map.dispose(); m.material.dispose(); } }); } }
    // 物をたくさん置く。遠い所を描かないように、60mごとの組に分ける
    function many(p, list) { var box = {}; list.forEach(function (q) { var k = Math.floor(q[0] / 60) + ',' + Math.floor(q[2] / 60); (box[k] = box[k] || []).push(q); }); Object.keys(box).forEach(function (k) { var l = box[k], im = new T3.InstancedMesh(p.g, mat, l.length); l.forEach(function (q, i) { im.setMatrixAt(i, mat4(q[0], q[1], q[2], q[3], q[4]).clone().multiply(p.m)); }); im.computeBoundingSphere(); world.add(im); }); }
    // 影：丸いぼかしを1枚だけ作って使い回す
    var shTex = (function () { var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, 'rgba(20,16,50,.55)'); g.addColorStop(0.6, 'rgba(20,16,50,.32)'); g.addColorStop(1, 'rgba(20,16,50,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); var t = new T3.CanvasTexture(c); t.keep = true; return t; })();
    var shMat = new T3.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); shMat.keep = true; var shGeo = new T3.PlaneGeometry(1, 1); shGeo.rotateX(-Math.PI / 2);
    function label(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; return { c: c, x: c.getContext('2d'), t: t }; }
    function write(L, s, col) { var x = L.x, w = L.c.width, h = L.c.height, f = h * 0.86; x.fillStyle = '#fff8ea'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; do { x.font = '900 ' + f + 'px "Hiragino Maru Gothic ProN","Hiragino Sans","BIZ UDPGothic","Noto Sans JP",sans-serif'; f -= 4; } while (x.measureText(s).width > w * 0.9 && f > 12); x.fillStyle = col || '#2b2340'; x.fillText(s, w / 2, h * 0.54); L.t.needsUpdate = true; }

    // ---- コース ----
    V.course = function (id, J) {
      return Promise.all([load(id), load('props'), load('items')]).then(function (a) {
        var C = a[0], P = a[1], I = a[2]; free(world); world.userData = {}; V.J = J; V.I = I; var it = J.items, tall = [];
        world.add(mesh(C.course)); scene.fog = new T3.Fog(J.fog, J.night ? 70 : 90, J.night ? 330 : 380); hemi.intensity = J.night ? 2.3 : 2.7; hemi.color.set(J.night ? '#cdd6ff' : '#ffffff'); sun.intensity = J.night ? 1.7 : 2.4; sun.color.set(J.night ? '#dfe6ff' : '#fff2dd');
        Object.keys(it).forEach(function (n) { if (n === 'arrowL' || n === 'balloon') return; many(P[n], it[n]); if (/tree|pine|palm|rock|house|bush/.test(n)) tall = tall.concat(it[n].map(function (q) { return [q[0] + 0.5, q[1] + 0.06, q[2] - 0.5, (/house/.test(n) ? 7.6 : n === 'bush' ? 3 : n === 'rock' ? 3.8 : 4.6) * q[4]]; })); });
        (it.arrowL || []).forEach(function (q) { var h = mesh(P.arrow); h.position.set(q[0], q[1], q[2]); h.rotation.y = q[3]; h.scale.set(-q[4], q[4], q[4]); world.add(h); });   // 左むきの矢印は、右むきを裏返す
        var sh = new T3.InstancedMesh(shGeo, shMat, tall.length); tall.forEach(function (q, i) { sh.setMatrixAt(i, mat4(q[0], q[1], q[2], 0, q[3])); }); sh.frustumCulled = false; world.add(sh);
        V.balloons = (it.balloon || []).map(function (q) { var b = mesh(P.balloon); b.position.set(q[0], q[1], q[2]); world.add(b); return b; });
        V.sails = (it.mill || []).map(function (q) { var b = mesh(P.sail), h = new T3.Group(); b.position.set(0, 7.9, 2.35); h.add(b); h.position.set(q[0], q[1], q[2]); h.rotation.y = q[3]; h.scale.setScalar(q[4]); world.add(h); return b; });
        // こたえの門・加速の床・ジャンプ台
        var T = root.RaceCore.track(J), put = function (p, s, o, up, back) { var q = T.pos(s, o), m = mesh(p), n = T.at(s + 2), b = T.at(s - 2); m.rotation.order = 'YXZ'; m.position.set(q.x, q.y + (up || 0), q.z); m.rotation.set((back ? 1 : -1) * Math.atan2(n.y - b.y, 4), q.h + (back ? Math.PI : 0), 0); world.add(m); return m; };
        J.pads.forEach(function (p) { put(I.pad, p[0] * T.step, p[1]); }); J.ramps.forEach(function (p) { put(I.ramp, p[0] * T.step, p[1]); });
        V.boards = J.gates.map(function (i) { return [-1, 0, 1].map(function (l) { var m = put(I.gate, i * T.step, l * root.RaceCore.R.lanes, 0, true), L = label(256, 104), pl = new T3.Mesh(new T3.PlaneGeometry(3.7, 1.5), new T3.MeshBasicMaterial({ map: L.t, fog: false })); m.rotation.x = 0; pl.position.set(0, 4.05, 0.27); m.add(pl); write(L, '？', '#b7a7d8'); return L; }); });
        V.boxM = inst(I.box, J.boxes.length * 4); V.starM = inst(I.star, J.stars.length * 4); V.toyM = inst(I.toy, 12); V.rockM = inst(I.boulder, 12);
        canvas.style.background = 'linear-gradient(' + J.sky[0] + ' 0%,' + J.sky[1] + ' 42%,' + J.fog + ' 50%,' + J.fog + ' 100%)';
      });
    };
    function inst(p, n) { var m = new T3.InstancedMesh(p.g, mat, n); m.frustumCulled = false; m.base = p.m; m.instanceMatrix.setUsage(T3.DynamicDrawUsage); for (var i = 0; i < n; i++) m.setMatrixAt(i, HIDE); world.add(m); return m; }
    V.ask = function (k, c) { V.boards[k].forEach(function (L, i) { write(L, c ? c[i] || '' : '？', c ? null : '#b7a7d8'); }); };
    V.mark = function (k, c, a) { V.boards[k].forEach(function (L, i) { write(L, c[i], c[i] === a ? '#1f9d3a' : '#c9bfae'); }); };

    // まもりの泡：ふちだけが見える
    function bubble() { return new T3.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying float f; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); f = 1.0 - abs(dot(n, normalize(p.xyz))); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float f; void main(){ gl_FragColor = vec4(mix(vec3(0.45, 0.9, 1.0), vec3(1.0), f * f), 0.06 + 0.8 * f * f * f); }' }); }

    // ---- 車とキャラ ----
    V.racers = function (ids) {
      return Promise.all([load('kart')].concat(ids.map(load))).then(function (a) {
        free(cars); var kt = a[0]; V.cars = ids.map(function (id, i) {
          var r = a[i + 1], c = { root: new T3.Group(), tilt: new T3.Group(), wheels: [], id: id }, pm = new T3.MeshLambertMaterial({ vertexColors: true, color: paint(id) });
          c.tilt.add(mesh(kt.main), mesh(kt.paint, pm)); c.sit = mesh(r.sit); c.sit.position.y = 0.05; c.tilt.add(c.sit); if (r.win) { c.win = mesh(r.win); c.win.position.y = 0.05; c.win.visible = false; c.tilt.add(c.win); }
          [[0.37, 0.44], [-0.37, 0.44], [0.38, -0.32], [-0.38, -0.32]].forEach(function (p, k) { var w = mesh(kt.wheel), s = new T3.Group(); if (p[0] < 0) w.rotation.y = Math.PI; var sp = new T3.Group(); sp.add(w); s.add(sp); s.position.set(p[0], 0.165, p[1]); s.scale.setScalar(k > 1 ? 1.08 : 1); c.root.add(s); c.wheels.push({ st: s, sp: sp }); });
          c.flame = [-0.14, 0.14].map(function (x) { var f = new T3.Mesh(new T3.ConeGeometry(0.075, 0.42, 7), new T3.MeshBasicMaterial({ color: '#ffb02e' })); f.rotation.x = -Math.PI / 2; f.position.set(x, 0.2, -0.86); f.visible = false; c.tilt.add(f); return f; });
          c.sh = new T3.Mesh(shGeo, shMat); c.sh.scale.set(2.6, 1, 3.3); c.ball = new T3.Mesh(new T3.IcosahedronGeometry(0.98, 2), bubble()); c.ball.position.y = 0.5; c.ball.visible = false; c.root.add(c.ball);
          c.root.add(c.tilt); c.root.scale.setScalar(K); c.root.rotation.order = 'YXZ'; cars.add(c.root, c.sh); return c;
        });
        V.ok = true;
      });
    };

    // ---- 小さいブロックの つぶ（火花・土けむり・紙ふぶき） ----
    var N = 170, dots = [], cube = new T3.InstancedMesh(new T3.BoxGeometry(1, 1, 1), new T3.MeshBasicMaterial(), N), next = 0, col = new T3.Color(); cube.frustumCulled = false; for (var i0 = 0; i0 < N; i0++) { cube.setMatrixAt(i0, HIDE); cube.setColorAt(i0, col); dots.push({ life: 0 }); } fx.add(cube);
    function emit(x, y, z, vx, vy, vz, s, c, life, g) { var d = dots[next]; d.x = x; d.y = y; d.z = z; d.vx = vx; d.vy = vy; d.vz = vz; d.s = s; d.life = d.max = life; d.g = g == null ? 12 : g; cube.setColorAt(next, col.set(c)); cube.instanceColor.needsUpdate = true; next = (next + 1) % N; }
    function r1() { return Math.random() * 2 - 1; }
    V.burst = function (x, y, z, cs, n, v) { for (var i = 0; i < n; i++) emit(x + r1() * 0.5, y + 0.6 + r1() * 0.4, z + r1() * 0.5, r1() * v, 2 + Math.random() * v, r1() * v, 0.10 + Math.random() * 0.10, cs[i % cs.length], 0.6 + Math.random() * 0.5); };
    V.confetti = function (k) { for (var i = 0; i < 90; i++) emit(k.x + r1() * 6, k.y + 6 + Math.random() * 5, k.z + r1() * 6, r1() * 2, -1 - Math.random() * 2, r1() * 2, 0.2, ['#ffd84a', '#ff6fa5', '#48c6e8', '#6bcb57', '#ff8f2a'][i % 5], 2.2 + Math.random(), 1.5); };
    function particles(dt) { dots.forEach(function (d, i) { if (d.life <= 0) return; d.life -= dt; if (d.life <= 0) { cube.setMatrixAt(i, HIDE); return; } d.vy -= d.g * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; cube.setMatrixAt(i, M4.compose(P3.set(d.x, d.y, d.z), Q.setFromEuler(E.set(d.life * 6, d.life * 5, 0)), S3.setScalar(d.s * Math.min(1, d.life / d.max * 2)))); }); cube.instanceMatrix.needsUpdate = true; }

    // ---- 1コマ描く ----
    var t = 0, ch = null, fov = 0, shake = 0;
    V.reset = function () { ch = null; shake = 0; dots.forEach(function (d, i) { d.life = 0; cube.setMatrixAt(i, HIDE); }); };
    V.shake = function (v) { if (!V.still) shake = v; };
    function place(m, l, f) { var n = m.count, i; for (i = 0; i < n; i++) { var q = l[i]; if (q) { var a = f(q, i); m.setMatrixAt(i, a.multiply(m.base)); } else m.setMatrixAt(i, HIDE); } m.instanceMatrix.needsUpdate = true; }
    V.draw = function (g, dt, mode) {
      t += dt; var T = g.T;
      g.karts.forEach(function (k, i) {
        var c = V.cars[i], q = T.at(k.s), a = T.at(k.s + 1.5), b = T.at(k.s - 1.5), sp = k.spin > 0 ? (1 - k.spin / root.RaceCore.R.spin) * Math.PI * 4 : 0, hop = k.v > 3 && !k.air ? Math.abs(Math.sin(t * 17 + i)) * 0.012 : 0;
        c.root.position.set(k.x, k.y, k.z); c.root.rotation.set(k.air ? -Math.max(-0.35, Math.min(0.3, k.vy * 0.03)) : -Math.atan2(a.y - b.y, 3) * Math.cos(k.h - q.h), k.h - k.slide + sp, 0);
        c.tilt.rotation.z = k.lean * 0.10; c.tilt.position.y = hop; c.sit.rotation.y = -k.lean * 0.12; var roll = (c.roll = (c.roll || 0) + k.v * dt / (0.165 * K)); c.wheels.forEach(function (w, j) { w.sp.rotation.x = roll; if (j < 2) w.st.rotation.y = -(k.lean * 0.38) + k.slide * 0.9; });
        c.sh.position.set(k.x, q.y + 0.07, k.z); c.sh.rotation.y = k.h - k.slide; var on = k.boost > 0; c.flame.forEach(function (f) { f.visible = on; if (on) { f.scale.set(1.2, 0.8 + Math.random() * 0.7, 1.2); f.position.z = -0.86 - f.scale.y * 0.1; } });
        c.ball.visible = k.shield > 0 && (k.shield > 1.5 || Math.sin(t * 12) > 0); c.ball.scale.setScalar(1 + Math.sin(t * 5) * 0.03); if (c.win) { var w = !!k.done && k.rank <= 3; c.win.visible = w; c.sit.visible = !w; }
        if (V.quiet) return; var bx = -Math.sin(k.h - k.slide), bz = -Math.cos(k.h - k.slide), rx = -Math.cos(k.h), rz = Math.sin(k.h);
        if (k.drift && k.me) [-1, 1].forEach(function (s) { if (Math.random() < 0.75) emit(k.x + bx * 0.8 + rx * s * 0.75, k.y + 0.15, k.z + bz * 0.8 + rz * s * 0.75, bx * 4 + r1() * 1.5, 2 + Math.random() * 2, bz * 4 + r1() * 1.5, k.lv ? 0.12 : 0.09, k.lv === 2 ? '#ff8a1f' : k.lv === 1 ? '#3fb4ff' : '#fff3c4', 0.32); });
        if (k.off && k.v > 6 && Math.random() < 0.5) emit(k.x + bx, k.y + 0.1, k.z + bz, r1() * 2, 2, r1() * 2, 0.24, V.J.night ? '#ffffff' : '#8fce63', 0.45);
        if (on && Math.random() < 0.5) emit(k.x + bx * 1.7, k.y + 0.5, k.z + bz * 1.7, bx * 5 + r1(), 0.6, bz * 5 + r1(), 0.10, Math.random() < 0.5 ? '#ffd84a' : '#ff8a1f', 0.3, 0);
      });
      place(V.boxM, g.boxes, function (b) { var q = T.pos(b.s, b.o); return b.off ? HIDE.clone() : mat4(q.x, q.y + 0.25 + Math.sin(t * 2.4 + b.o) * 0.12, q.z, t * 1.3, 1).clone(); });
      place(V.starM, g.stars, function (b) { var q = T.pos(b.s, b.o); return b.off ? HIDE.clone() : mat4(q.x, q.y + 0.1, q.z, t * 2.4 + b.s * 0.2, 1).clone(); });
      place(V.toyM, g.things.filter(function (x) { return x.t === 'toy'; }), function (b) { var q = T.pos(b.s, b.o), s = Math.min(1, b.age * 4); return mat4(q.x, q.y, q.z, q.h + Math.PI, s).clone(); });
      place(V.rockM, g.things.filter(function (x) { return x.t === 'boulder'; }), function (b) { var q = T.pos(b.s, b.o); return M4.compose(P3.set(q.x, q.y + 0.8, q.z), Q.setFromEuler(E.set(b.age * 13, q.h, 0, 'YXZ')), S3.setScalar(1)).clone(); });
      V.sails.forEach(function (s) { s.rotation.z = t * 0.7; }); V.balloons.forEach(function (b, i) { b.position.y += Math.sin(t * 0.6 + i) * 0.004; });
      particles(dt); camera(g, dt, mode); g.karts.forEach(function (k, i) { if (!k.me) V.cars[i].root.visible = cam.position.distanceToSquared(V.cars[i].root.position) > (mode === 'menu' ? 110 : 16); }); ren.render(scene, cam);
    };
    function camera(g, dt, mode) {
      var k = g.me, tall = cam.aspect < 0.9, h, d = tall ? 7.4 : 6.0, up = tall ? 4.1 : 3.0, f = tall ? 74 : cam.aspect < 1.5 ? 60 : 54;
      if (mode === 'menu') { var wide = cam.aspect > 1.8, a = k.h - 0.75 + Math.sin(t * 0.4) * 0.16; cam.fov = 40; cam.updateProjectionMatrix(); d = tall ? 11 : 9; cam.position.set(k.x + Math.sin(a) * d, k.y + 2.6, k.z + Math.cos(a) * d); cam.lookAt(k.x, k.y + (tall ? -1.3 : wide ? 0.6 : -1.2), k.z); ch = null; return; }   // 自分の車を 右前から見る
      if (mode === 'goal') { h = k.h + Math.PI + Math.sin(t * 0.35) * 0.5; ch = ch == null ? h : ch + root.RaceView.wrap(h - ch) * Math.min(1, dt * 2.2); d = tall ? 6.5 : 5.2; up = 2.0; f = tall ? 62 : 48; }
      else { h = k.h * 1; ch = ch == null ? h : ch + root.RaceView.wrap(h - ch) * Math.min(1, dt * 7.5); if (k.boost > 0 && !V.still) { f += 9; d += 0.5; } }
      fov = fov ? fov + (f - fov) * Math.min(1, dt * 5) : f; cam.fov = fov; cam.updateProjectionMatrix();
      cam.y = cam.y == null || ch === h ? k.y : cam.y + (k.y - cam.y) * Math.min(1, dt * 9); var y = cam.y, s = shake > 0 ? (shake = Math.max(0, shake - dt)) * 0.5 : 0;
      cam.position.set(k.x - Math.sin(ch) * d + r1() * s, y + up + r1() * s, k.z - Math.cos(ch) * d); var L = mode === 'goal' ? 0 : 5.5; cam.lookAt(k.x + Math.sin(ch) * L, y + (mode === 'goal' ? 1.1 : tall ? 0.7 : 1.15), k.z + Math.cos(ch) * L);
    }
    // ---- 大きさと軽さ：遅い端末では、細かさを下げる ----
    var ratio = Math.min(1.75, root.devicePixelRatio || 1), slow = 0, cnt = 0;
    V.size = function (w, h) { V.w = w; V.h = h; ren.setPixelRatio(ratio); ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); fov = 0; };
    V.pace = function (ms) { if (ms > 200) return; slow += ms; if (++cnt < 90) return; var a = slow / cnt; slow = cnt = 0; if (a > 24 && ratio > 0.8) { ratio = Math.max(0.75, ratio - 0.25); ren.setPixelRatio(ratio); ren.setSize(V.w, V.h, false); } };
    V.info = function () { return { tri: ren.info.render.triangles, calls: ren.info.render.calls, ratio: ratio }; };
    V.close = function () { free(world); free(cars); Object.keys(cache).forEach(function (n) { cache[n].then(function (o) { Object.keys(o).forEach(function (k) { o[k].g.dispose(); }); }, function () {}); }); ren.dispose(); if (ren.forceContextLoss) ren.forceContextLoss(); };
    return V;
  }
  root.RaceView = { make: make, paint: paint, wrap: function (a) { return Math.atan2(Math.sin(a), Math.cos(a)); } };
})(window);
