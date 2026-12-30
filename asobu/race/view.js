// レースの絵（three.js）。RaceCore の g を見て描くだけで、計算はしない。立体は m/*.glb（Blender で作成。作り方は README.md）
(function (root) {
  'use strict';
  var SPARK = ['', '#2ea8ff', '#ff8a1f', '#ff3f9f'], K = 1.9;                                                                  // 車とキャラの大きさ
  var PAINT = { boy: '#2f86e8', girl: '#ff7fb8', unicorn: '#a573ea', phoenix: '#ff8f2a', ghost: '#5c4fa0', grass: '#43b649', ice: '#35c5dc', metal: '#8f97a8', water: '#2563c9' };
  function paint(id) { return PAINT[id.split('_')[0]] || '#43b649'; }
  function make(canvas, base, ver, aa) {   // aa＝false で、線のふちの なめらかさを切る（遅い端末）
    var T3 = root.GM_THREE.THREE, loader = new root.GM_THREE.GLTFLoader(), V = { ok: false, still: false, groups: [], signs: [] }, cache = {};
    var ren = new T3.WebGLRenderer({ canvas: canvas, antialias: aa !== false, alpha: true, powerPreference: 'high-performance' }); ren.setClearColor(0, 0);
    var scene = new T3.Scene(), cam = new T3.PerspectiveCamera(60, 1, 0.3, 620), hemi = new T3.HemisphereLight('#ffffff', '#c9c0b0', 2.7), sun = new T3.DirectionalLight('#fff2dd', 2.4); sun.position.set(-0.5, 1, 0.6); scene.add(hemi, sun);
    var world = new T3.Group(), cars = new T3.Group(), fx = new T3.Group(); scene.add(world, cars, fx);
    var mat = new T3.MeshLambertMaterial({ vertexColors: true }), M4 = new T3.Matrix4(), Q = new T3.Quaternion(), E = new T3.Euler(), P3 = new T3.Vector3(), S3 = new T3.Vector3(), HIDE = new T3.Matrix4().makeScale(0, 0, 0);
    function load(n) { return cache[n] || (cache[n] = new Promise(function (ok, ng) { loader.load(base + 'm/' + n + '.glb' + ver, function (g) { var o = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(function (m) { if (m.isMesh) o[m.name] = { g: m.geometry, m: m.matrixWorld.clone() }; }); ok(o); }, null, ng); }).catch(function (e) { delete cache[n]; throw e; })); }
    function mesh(p, m) { var x = new T3.Mesh(p.g, m || mat), h = new T3.Group(); x.applyMatrix4(p.m); h.add(x); return h; }
    var FLOAT = { oba: 1, kurage: 1, ufo: 1, chochin: 1 };   // ころがらず、ふわふわ浮く しかけ
    function mat4(x, y, z, ry, s) { return M4.compose(P3.set(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), S3.setScalar(s)); }
    function free(g) { while (g.children.length) { var c = g.children[0]; g.remove(c); c.traverse(function (m) { if (m.dispose && m.isInstancedMesh) m.dispose(); if (m.material && m.material !== mat && !m.material.keep) { if (m.material.map && !m.material.map.keep) m.material.map.dispose(); m.material.dispose(); } }); } }
    // コースの地面を 60mごとに区切る（見えている所だけを描けるように）。頂点は分けず、番号の表だけを分ける
    function pieces(p) {
      if (p.parts) return p.parts; var pos = p.g.attributes.position, ix = p.g.index, box = {}, v = new T3.Vector3(), i, j, k; if (!ix) return (p.parts = [p.g]);
      for (i = 0; i < ix.count; i += 3) { v.set(0, 0, 0); for (j = 0; j < 3; j++) v.add(P3.fromBufferAttribute(pos, ix.getX(i + j))); v.multiplyScalar(1 / 3).applyMatrix4(p.m); k = Math.floor(v.x / 60) + ',' + Math.floor(v.z / 60); (box[k] = box[k] || []).push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); }
      return (p.parts = Object.keys(box).map(function (k) { var g = new T3.BufferGeometry(), l = box[k], b = new T3.Box3(); Object.keys(p.g.attributes).forEach(function (n) { g.setAttribute(n, p.g.attributes[n]); }); g.setIndex(l); l.forEach(function (n) { b.expandByPoint(P3.fromBufferAttribute(pos, n)); }); g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new T3.Sphere()); return g; }));
    }
    var glow = new T3.MeshBasicMaterial({ vertexColors: true, fog: false }); glow.keep = true;   // 夜空の星と花火：光の当たり方や かすみに よらず、いつも明るい
    // 物をたくさん置く。遠い所を描かないように、40mごとの組に分ける
    function many(n, p, list) { var box = {}; list.forEach(function (q) { var k = Math.floor(q[0] / 40) + ',' + Math.floor(q[2] / 40); (box[k] = box[k] || []).push(q); }); Object.keys(box).forEach(function (k) { var l = box[k], im = new T3.InstancedMesh(p.g, /^(hoshi|hanabi\d?)$/.test(n) ? glow : mat, l.length); l.forEach(function (q, i) { im.setMatrixAt(i, mat4(q[0], q[1], q[2], q[3], q[4]).clone().multiply(p.m)); }); im.computeBoundingSphere(); im.userData.n = n; im.userData.k = k; world.add(im); V.groups.push(im); }); }
    // 影：丸いぼかしを1枚だけ作って使い回す
    var shTex = (function () { var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, 'rgba(20,16,50,.55)'); g.addColorStop(0.6, 'rgba(20,16,50,.32)'); g.addColorStop(1, 'rgba(20,16,50,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); var t = new T3.CanvasTexture(c); t.keep = true; return t; })();
    var shMat = new T3.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); shMat.keep = true; var shGeo = new T3.PlaneGeometry(1, 1); shGeo.rotateX(-Math.PI / 2);
    function label(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; return { c: c, x: c.getContext('2d'), t: t }; }
    function write(L, s, col, bg) { var x = L.x, w = L.c.width, h = L.c.height, f = h * 0.86; x.fillStyle = bg || '#fff8ea'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; do { x.font = '900 ' + f + 'px "Hiragino Maru Gothic ProN","Hiragino Sans","BIZ UDPGothic","Noto Sans JP",sans-serif'; f -= 4; } while (x.measureText(s).width > w * 0.9 && f > 12); x.fillStyle = col || '#2b2340'; x.fillText(s, w / 2, h * 0.54); L.t.needsUpdate = true; }

    // ---- コース ----
    V.course = function (id, J) {
      return Promise.all([load(id), load('props'), load('items')].concat([].concat(J.more || []).map(load))).then(function (a) {
        var C = a[0], P = Object.assign.apply(null, [{}, a[1]].concat(a.slice(3))), I = a[2]; free(world); V.groups = []; V.signs = []; V.J = J; V.I = I; var it = J.items, tall = [];
        V.lands = pieces(C.course).map(function (q) { var h = mesh({ g: q, m: C.course.m }), m = h.children[0]; world.add(h); m.updateMatrix(); return { m: h, s: q.boundingSphere ? q.boundingSphere.clone().applyMatrix4(m.matrix) : null }; }); scene.fog = new T3.Fog(J.fog, 1, 2); quality(); hemi.intensity = J.night ? 2.3 : 2.7; hemi.color.set(J.night ? '#cdd6ff' : '#ffffff'); sun.intensity = J.night ? 1.7 : 2.4; sun.color.set(J.night ? '#dfe6ff' : '#fff2dd');
        Object.keys(it).forEach(function (n) { if (n === 'arrowL' || n === (J.fly || 'balloon')) return; many(n, P[n], it[n]); if (/tree|pine|palm|rock|house|bush|sakura|cactus|mesa|stone|hut|dice|tower|ball2|robo|pencil|pudding|kabocha|shida|sotetsu|iwa$|kubinaga|toge|tamago|sango2?$|konbu|kaigara|ryugu|fune|suishou|anten|hoshikusa|kichi2?$|uchujin|take$|momiji|ishidoro|yatai|karakasa|tanuki/.test(n)) tall = tall.concat(it[n].map(function (q) { return [q[0] + 0.5, q[1] + 0.06, q[2] - 0.5, (/house|hut|mesa|ryugu|kubinaga|kichi$|yatai/.test(n) ? 7.6 : n === 'bush' ? 3 : n === 'rock' ? 3.8 : 4.6) * q[4]]; })); });
        (it.arrowL || []).forEach(function (q) { var h = mesh(P.arrow); h.position.set(q[0], q[1], q[2]); h.rotation.y = q[3]; h.scale.set(-q[4], q[4], q[4]); world.add(h); });   // 左むきの矢印は、右むきを裏返す
        var sh = new T3.InstancedMesh(shGeo, shMat, tall.length); tall.forEach(function (q, i) { sh.setMatrixAt(i, mat4(q[0], q[1], q[2], 0, q[3])); }); sh.frustumCulled = false; world.add(sh); V.shades = sh;
        // 空に浮かぶ物。fly があるコース（翼竜・くじら など）は、コースのまん中のまわりを ゆっくり回る
        var fl = it[J.fly || 'balloon'] || [], fx = 0, fz = 0; fl.forEach(function (q) { fx += q[0] / fl.length; fz += q[2] / fl.length; });
        V.balloons = fl.map(function (q) { var b = mesh(P[J.fly || 'balloon']); b.position.set(q[0], q[1], q[2]); b.scale.setScalar(q[4] || 1); world.add(b); if (J.fly) b.fly = { x: fx, z: fz, r: Math.max(35, Math.hypot(q[0] - fx, q[2] - fz)), a: Math.atan2(q[0] - fx, q[2] - fz), y: q[1] }; return b; });
        V.sails = (it.mill || []).map(function (q) { var b = mesh(P.sail), h = new T3.Group(); b.position.set(0, 7.9, 2.35); h.add(b); h.position.set(q[0], q[1], q[2]); h.rotation.y = q[3]; h.scale.setScalar(q[4]); world.add(h); b.body = V.groups.filter(function (m) { return m.userData.n === 'mill' && m.userData.k === Math.floor(q[0] / 40) + ',' + Math.floor(q[2] / 40); })[0]; return b; });
        // 加速の門・加速の床・ジャンプ台
        var T = root.RaceCore.track(J), put = function (p, s, o, up, back) { var q = T.pos(s, o), m = mesh(p), n = T.y(s + 2, o), b = T.y(s - 2, o); m.rotation.order = 'YXZ'; m.position.set(q.x, q.y + (up || 0), q.z); m.rotation.set((back ? 1 : -1) * Math.atan2(n - b, 4), q.h + (back ? Math.PI : 0), 0); world.add(m); return m; };
        J.pads.forEach(function (p) { put(I.pad, p[0] * T.step, p[1]); }); J.ramps.forEach(function (p) { put(p[4] ? P[p[4]] : I.ramp, p[0] * T.step, p[1]).scale.x = p[4] ? (p[3] + 1.5) / 6.2 : 1; });
        // 動くしかけ と 動く床の矢印
        V.moves = {}; (J.movers || []).forEach(function (m) { V.moves[m[1]] = (V.moves[m[1]] || 0) + 1; }); Object.keys(V.moves).forEach(function (n) { V.moves[n] = inst(P[n], V.moves[n]); });
        V.belts = []; (J.belts || []).forEach(function (b) { var a = b[0] * T.step, l = (b[1] - b[0]) * T.step, w = b[3] - b[2], c = Math.max(1, Math.round(w / 3.8)), i, j; for (i = 0; i < Math.floor(l / 5); i++) for (j = 0; j < c; j++) V.belts.push({ a: a, l: Math.floor(l / 5) * 5, d: i * 5, o: b[2] + w * (j + 0.5) / c, v: b[4] }); }); V.beltM = ['chev', 'chev2'].map(function (n, k) { var l = V.belts.filter(function (b) { return b.v < 0 === !!k; }); return l.length ? { m: inst(P[k ? 'shio2' : 'shio'] || P[n], l.length), l: l } : null; }).filter(Boolean);
        V.lit = []; V.boards = J.gates.map(function (i) { return [-1, 0, 1].map(function (l) { var m = put(I.gate, i * T.step, l * root.RaceCore.R.lanes, 0, true), pl = new T3.Mesh(boardGeo, boards[0]); m.rotation.x = 0; pl.position.set(0, 4.05, 0.27); m.add(pl); V.signs.push(m); return pl; }); });
        V.boxM = inst(I.box, J.boxes.length * 4); V.starM = inst(I.star, J.stars.length * 4); V.toyM = inst(I.toy, 12); V.rockM = inst(I.boulder, 12);
        V.sky = 'linear-gradient(' + J.sky[0] + ' 0%,' + J.sky[1] + ' 42%,' + J.fog + ' 50%,' + J.fog + ' 100%)'; sky();
      });
    };
    function inst(p, n) { var m = new T3.InstancedMesh(p.g, mat, n); m.frustumCulled = false; m.base = p.m; m.instanceMatrix.setUsage(T3.DynamicDrawUsage); for (var i = 0; i < n; i++) m.setMatrixAt(i, HIDE); world.add(m); return m; }
    // 門の光：ついている門は 金色の星、ついていない門は 灰色
    var boardGeo = new T3.PlaneGeometry(3.7, 1.5), boards = [0, 1].map(function (on) { var L = label(256, 104), m = new T3.MeshBasicMaterial({ map: L.t, fog: false }); write(L, on ? '★' : '−', on ? '#ffffff' : '#b9b2c6', on ? '#ff9d1f' : '#e9e4ea'); L.t.keep = m.keep = true; return m; });
    V.gate = function (k, on) { V.boards[k].forEach(function (p) { p.material = boards[on ? 1 : 0]; }); };

    // まもりの泡：ふちだけが見える
    function bubble() { return new T3.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying float f; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); f = 1.0 - abs(dot(n, normalize(p.xyz))); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float f; void main(){ gl_FragColor = vec4(mix(vec3(0.45, 0.9, 1.0), vec3(1.0), f * f), 0.06 + 0.8 * f * f * f); }' }); }

    // ---- 車とキャラ ----
    // duo：2台の対戦。2人目は相手の人（目印の札を付け、同じ色なら赤にする）
    V.paint = function (i) { return V.cars[i].col; };
    // men：1台で何人かで走るときの、1人ずつの色の一覧（先頭から人の車。番号の札を付け、車をその色にする）
    // look：自分の車の見た目 { form: 形（karts.glb の <形>_main・<形>_paint）, color, tire, flag }。無い物は ふつうの車
    V.racers = function (ids, duo, men, look) {
      look = look || {}; var ex = look.form || look.tire || look.flag;
      return Promise.all([load('kart')].concat(ids.map(load), ex ? [load('karts')] : [])).then(function (a) { free(cars); V.kt = a[0]; V.look = look; V.kx = ex ? a[a.length - 1] : {}; V.men = men || null; V.cars = ids.map(function (id, i) { return car(id, i, a[i + 1], duo, ids); }); V.ok = true; });
    };
    // ゴースト（前の自分）：すけた白い車。だれとも ぶつからない。id が null で消す
    var ghost = null, ghostM = new T3.MeshLambertMaterial({ color: '#ffffff', emissive: '#c9ccff', transparent: true, opacity: 0.66 }); ghostM.keep = true;
    V.ghost = function (id) { if (ghost && ghost.parent) ghost.parent.remove(ghost); ghost = null; if (!id) return; return load(id).then(function (r) { if (ghost && ghost.parent) ghost.parent.remove(ghost); var h = ghost = new T3.Group(); h.add(mesh(V.kt.main, ghostM), mesh(V.kt.paint, ghostM), mesh(r.far || r.sit, ghostM)); [[0.37, 0.44], [-0.37, 0.44], [0.38, -0.32], [-0.38, -0.32]].forEach(function (p) { var w = mesh(V.kt.wheel, ghostM); w.position.set(p[0], 0.165, p[1]); if (p[0] < 0) w.rotation.y = Math.PI; h.add(w); }); var tg = label(260, 72), sp; write(tg, '前の自分', '#ffffff', '#1c6f9c'); sp = new T3.Sprite(new T3.SpriteMaterial({ map: tg.t, fog: false, depthTest: false })); sp.position.y = 1.38; sp.scale.set(1.15, 0.32, 1); h.add(sp); h.scale.setScalar(K); h.visible = false; cars.add(h); }); };
    // i 番目の車だけ、乗る人を替える（参加の画面）
    V.swap = function (i, id) { var c0 = V.cars[i]; c0.want = id; return load(id).then(function (r) { var c = V.cars[i]; if (c !== c0 || c.want !== id || !V.men) return; [c.root, c.sh, c.tag].forEach(function (o) { if (!o) return; var h = new T3.Group(); h.add(o); free(h); }); V.cars[i] = car(id, i, r, false, []); }); };
    var flameG = new T3.ConeGeometry(0.075, 0.42, 7), glowG = new T3.IcosahedronGeometry(0.13, 0), ballG = new T3.IcosahedronGeometry(0.98, 2);
    function car(id, i, r, duo, ids) {
      var L0 = i || men ? {} : V.look || {}, X = V.kx || {}, kt = { main: X[L0.form + '_main'] || V.kt.main, paint: X[L0.form + '_paint'] || V.kt.paint, wheel: X[L0.tire] || V.kt.wheel }, men = V.men, c = { root: new T3.Group(), tilt: new T3.Group(), wheels: [], id: id, col: men && men[i] || (duo && i === 1 && paint(id) === paint(ids[0]) ? '#e23b34' : L0.color || paint(id)) }, pm = new T3.MeshLambertMaterial({ vertexColors: true, color: c.col });
      c.tilt.add(mesh(kt.main), mesh(kt.paint, pm)); c.sit = mesh(r.sit); c.sit.position.y = 0.05; c.tilt.add(c.sit); if (r.win) { c.win = mesh(r.win); c.win.position.y = 0.05; c.win.visible = false; c.tilt.add(c.win); }
      [[0.37, 0.44], [-0.37, 0.44], [0.38, -0.32], [-0.38, -0.32]].forEach(function (p, k) { var w = mesh(kt.wheel), s = new T3.Group(); if (p[0] < 0) w.rotation.y = Math.PI; var sp = new T3.Group(); sp.add(w); s.add(sp); s.position.set(p[0], 0.165, p[1]); s.scale.setScalar(k > 1 ? 1.08 : 1); c.root.add(s); c.wheels.push({ st: s, sp: sp }); });
      c.flame = [-0.14, 0.14].map(function (x) { var f = new T3.Mesh(flameG, new T3.MeshBasicMaterial({ color: '#ffb02e' })); f.rotation.x = -Math.PI / 2; f.position.set(x, 0.2, -0.86); f.visible = false; c.tilt.add(f); return f; });
      c.glow = i && !(men && men[i]) ? [] : [-0.4, 0.4].map(function (x) { var f = new T3.Mesh(glowG, new T3.MeshBasicMaterial({ color: '#ffffff' })); f.position.set(x, 0.1, -0.52); f.visible = false; c.root.add(f); return f; });   // ためた段の色で 後ろのタイヤが光る
      c.sh = new T3.Mesh(shGeo, shMat); c.sh.scale.set(2.6, 1, 3.3); c.ball = new T3.Mesh(ballG, bubble()); c.ball.position.y = 0.5; c.ball.visible = false; c.root.add(c.ball);
      if (r.far) { c.far = mesh(r.far); c.far.position.y = 0.05; c.far.visible = false; c.tilt.add(c.far); }
      if (duo && i === 1 || men && men[i]) { var tg = label(men ? 72 : 160, 72); write(tg, men ? String(i + 1) : 'あいて', '#ffffff', men ? men[i] : '#d6186f'); c.wide = men ? 1 : 2.2; c.tag = new T3.Sprite(new T3.SpriteMaterial({ map: tg.t, fog: false, depthTest: false })); c.tag.renderOrder = 5; cars.add(c.tag); }
      if (X[L0.flag]) { var fl = mesh(X[L0.flag]); fl.position.set(-0.24, 0.34, -0.56); c.tilt.add(fl); c.cloth = fl; }
      c.root.add(c.tilt); c.root.scale.setScalar(K); c.root.rotation.order = 'YXZ'; cars.add(c.root, c.sh); return c;
    }

    // ---- 小さいブロックの つぶ（火花・土けむり・紙ふぶき） ----
    var N = 170, dots = [], cube = new T3.InstancedMesh(new T3.BoxGeometry(1, 1, 1), new T3.MeshBasicMaterial(), N), next = 0, col = new T3.Color(); cube.frustumCulled = false; for (var i0 = 0; i0 < N; i0++) { cube.setMatrixAt(i0, HIDE); cube.setColorAt(i0, col); dots.push({ life: 0 }); } fx.add(cube);
    function emit(x, y, z, vx, vy, vz, s, c, life, g, must, long, yaw) { if (!must && Math.random() > LV[lv].dots) return; var d = dots[next]; d.x = x; d.y = y; d.z = z; d.vx = vx; d.vy = vy; d.vz = vz; d.s = s; d.life = d.max = life; d.g = g == null ? 12 : g; d.long = long || 0; d.yaw = yaw || 0; cube.setColorAt(next, col.set(c)); cube.instanceColor.needsUpdate = true; next = (next + 1) % N; }
    var ONE = new T3.Vector3(1, 1, 1), LONG = new T3.Vector3();
    function r1() { return Math.random() * 2 - 1; }
    V.burst = function (x, y, z, cs, n, v) { for (var i = 0; i < n; i++) emit(x + r1() * 0.5, y + 0.6 + r1() * 0.4, z + r1() * 0.5, r1() * v, 2 + Math.random() * v, r1() * v, 0.10 + Math.random() * 0.10, cs[i % cs.length], 0.6 + Math.random() * 0.5); };
    V.confetti = function (k) { for (var i = 0; i < 90; i++) emit(k.x + r1() * 6, k.y + 6 + Math.random() * 5, k.z + r1() * 6, r1() * 2, -1 - Math.random() * 2, r1() * 2, 0.2, ['#ffd84a', '#ff6fa5', '#48c6e8', '#6bcb57', '#ff8f2a'][i % 5], 2.2 + Math.random(), 1.5); };
    function particles(dt) { var live = false; dots.forEach(function (d, i) { if (d.life <= 0) return; live = true; d.life -= dt; if (d.life <= 0) { cube.setMatrixAt(i, HIDE); return; } d.vy -= d.g * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; cube.setMatrixAt(i, M4.compose(P3.set(d.x, d.y, d.z), Q.setFromEuler(d.long ? E.set(0, d.yaw, 0) : E.set(d.life * 6, d.life * 5, 0)), S3.setScalar(d.s * Math.min(1, d.life / d.max * 2)).multiply(d.long ? LONG.set(1, 1, d.long) : ONE))); }); cube.visible = live; if (live) cube.instanceMatrix.needsUpdate = true; }   // つぶが無い間は、描かないし 送らない

    // ---- 1コマ描く ----
    // 画面を分けるとき（V.split）は、画面ごとに カメラの状態 e を持つ。ch＝向き、fov＝広さ、shake＝ゆれ、back＝後ろを見ていたか、y＝高さ
    var t = 0, eyes = [{ ch: null, fov: 0, shake: 0 }], panes = null, lvOne = null;   // lvOne＝3人以上で 先に軽くする前の段
    // l：[[x, y, 幅, 高さ], …]（左上から。画面のピクセル）。null で 1つの画面にもどす
    V.split = function (l) { var many = !!l && l.length > 2; if (many && lvOne == null) { lvOne = stage; V.level(Math.max(stage, 2)); } else if (!many && lvOne != null) { V.level(lvOne); lvOne = null; } panes = l && l.length ? l : null; eyes = (panes || [0]).map(function () { return { ch: null, fov: 0, shake: 0 }; }); sky(); if (V.w) V.size(V.w, V.h); };
    function sky() { canvas.style.background = !V.sky ? '' : !panes ? V.sky : panes.map(function (p) { return V.sky + ' ' + p[0] + 'px ' + p[1] + 'px/' + p[2] + 'px ' + p[3] + 'px no-repeat'; }).join(',') + ',#2b2340'; }
    V.reset = function () { eyes.forEach(function (e) { e.ch = null; e.shake = 0; }); dots.forEach(function (d, i) { d.life = 0; cube.setMatrixAt(i, HIDE); }); };
    V.shake = function (v, i) { if (!V.still) eyes[i || 0].shake = v; };
    function place(m, l, f) { if (!l.length && !m.visible) return; m.count = Math.min(m.instanceMatrix.count, l.length); for (var i = 0; i < m.count; i++) m.setMatrixAt(i, f(l[i]).multiply(m.base)); m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }   // 今ある物だけを描く
    V.draw = function (g, dt, mode) {
      t += dt; var T = g.T;
      g.karts.forEach(function (k, i) {
        var c = V.cars[i], q = T.at(k.s), a = T.y(k.s + 1.5, k.o), b = T.y(k.s - 1.5, k.o), sp = k.spin > 0 ? (1 - k.spin / root.RaceCore.R.spin) * Math.PI * 4 : 0, hop = k.v > 3 && !k.air ? Math.abs(Math.sin(t * 17 + i)) * 0.012 : 0;
        c.root.position.set(k.x, k.y, k.z); c.root.rotation.set(k.air ? -Math.max(-0.35, Math.min(0.3, k.vy * 0.03)) : -Math.atan2(a - b, 3) * Math.cos(k.h - q.h), k.h - k.slide + sp, 0);
        var tr = k.air && k.trick ? Math.min(1, k.fly / 0.5) : 0; tr = tr * tr * (3 - 2 * tr) * Math.PI * 2; if (k.trick === 1) c.root.rotation.y += tr;   // ジャンプ台の アクション
        c.tilt.rotation.z = k.lean * 0.10 + (k.trick === 2 ? tr : k.trick === 3 ? -tr : 0); c.tilt.position.y = hop + (k.trick > 1 ? Math.sin(tr / 2) * 0.35 : 0); c.sit.rotation.y = -k.lean * 0.12; var roll = (c.roll = (c.roll || 0) + k.v * dt / (0.165 * K)); c.wheels.forEach(function (w, j) { w.sp.rotation.x = roll; if (j < 2) w.st.rotation.y = -(k.lean * 0.38) + k.slide * 0.9; });
        c.sh.position.set(k.x, T.y(k.s, k.o) + (k.air && T.gap(k.s) ? -30 : 0.07), k.z); c.sh.rotation.y = k.h - k.slide; var on = k.boost > 0; c.flame.forEach(function (f) { f.visible = on; if (on) { f.scale.set(1.2, 0.8 + Math.random() * 0.7, 1.2); f.position.z = -0.86 - f.scale.y * 0.1; } });
        if (c.cloth) c.cloth.rotation.y = Math.sin(t * 9) * 0.16 - k.lean * 0.3;
        c.glow.forEach(function (f) { f.visible = !!k.drift && k.lv > 0; if (f.visible) { f.material.color.set(SPARK[k.lv]); f.rotation.set(t * 9, t * 7, 0); f.scale.setScalar(1 + Math.random() * 0.5 + k.lv * 0.12); } });
        c.ball.visible = k.shield > 0 && (k.shield > 1.5 || Math.sin(t * 12) > 0); c.ball.scale.setScalar(1 + Math.sin(t * 5) * 0.03); if (c.win) { var w = !!k.done && k.rank <= 3; c.win.visible = w; c.sit.visible = !w; }
        if (V.quiet) return; var bx = -Math.sin(k.h - k.slide), bz = -Math.cos(k.h - k.slide), rx = -Math.cos(k.h), rz = Math.sin(k.h);
        if (k.drift && k.me) [-1, 1].forEach(function (s) { if (Math.random() < (k.lv ? 0.85 : 0.6)) emit(k.x + bx * 0.8 + rx * s * 0.75, k.y + 0.15, k.z + bz * 0.8 + rz * s * 0.75, bx * 4 + r1() * 1.5, 2 + Math.random() * 2, bz * 4 + r1() * 1.5, k.lv ? 0.12 + k.lv * 0.025 : 0.09, k.lv ? SPARK[k.lv] : '#fff3c4', 0.34, 12, true); });
        if (k.me && k.draft > 0.25 && Math.random() < 0.7) { var ds = r1() < 0 ? -1 : 1; emit(k.x - bx * 3 + rx * ds * 1.5, k.y + 0.3 + Math.random() * 1.6, k.z - bz * 3 + rz * ds * 1.5, bx * 26, 0, bz * 26, 0.05, '#ffffff', 0.32, 0, true, 26, k.h); }   // 風よけの すじ
        if (k.off && k.v > 6 && Math.random() < 0.5) emit(k.x + bx, k.y + 0.1, k.z + bz, r1() * 2, 2, r1() * 2, 0.24, V.J.night ? '#ffffff' : '#8fce63', 0.45);
        if (on && Math.random() < 0.5) emit(k.x + bx * 1.7, k.y + 0.5, k.z + bz * 1.7, bx * 5 + r1(), 0.6, bz * 5 + r1(), 0.10, Math.random() < 0.5 ? '#ffd84a' : '#ff8a1f', 0.3, 0);
      });
      if (ghost) { var G0 = g.ghost; ghost.visible = !!G0 && mode === 'race' && Math.hypot(G0.x - cam.position.x, G0.z - cam.position.z) > 4; if (G0) { ghost.position.set(G0.x, G0.y + 0.05, G0.z); ghost.rotation.y = G0.h; } }
      var here = function (b) { if (b.off) return false; var q = T.P[Math.round(b.s / T.step) % T.n]; return eyes.some(function (e) { return e.x == null || Math.hypot(q[0] - e.x, q[2] - e.z) < far(); }); };
      place(V.boxM, g.boxes.filter(here), function (b) { var q = T.pos(b.s, b.o); return mat4(q.x, q.y + 0.25 + Math.sin(t * 2.4 + b.o) * 0.12, q.z, t * 1.3, 1).clone(); });
      place(V.starM, g.stars.filter(here), function (b) { var q = T.pos(b.s, b.o); return mat4(q.x, q.y + 0.1, q.z, t * 2.4 + b.s * 0.2, 1).clone(); });
      var held = g.karts.filter(function (k) { return k.trail; }).map(function (k) { return { t: k.item, s: k.s - 1.95, o: k.o, age: 9, up: 0.1 + k.hy, k: 0.5 }; }), all = g.things.concat(held);   // 後ろに構えた物も いっしょに描く
      place(V.toyM, all.filter(function (x) { return x.t === 'toy'; }), function (b) { var q = T.pos(b.s, b.o), s = (b.k || 1) * Math.min(1, b.age * 4); return mat4(q.x, q.y + (b.up || 0) + (b.fly > 0 ? Math.sin(b.fly / 0.75 * Math.PI) * 2.4 : 0), q.z, q.h + Math.PI, s).clone(); });
      place(V.rockM, all.filter(function (x) { return x.t === 'boulder'; }), function (b) { var q = T.pos(b.s, b.o); return M4.compose(P3.set(q.x, q.y + 0.8 * (b.k || 1) + (b.up || 0), q.z), Q.setFromEuler(E.set(b.k ? 0 : b.age * 13, q.h + (b.k ? Math.PI : 0), 0, 'YXZ')), S3.setScalar(b.k || 1)).clone(); });
      Object.keys(V.moves).forEach(function (n) { place(V.moves[n], g.moves.filter(function (m) { return m.kind === n; }), function (m) {
        var q = T.pos(m.s, m.o), go = m.o - (m.was == null ? m.o : m.was); m.was = m.o; if (go) m.dir = go > 0 ? 1 : -1; var h = q.h - Math.PI / 2 * (m.dir || 1);
        if (n === 'kani') return M4.compose(P3.set(q.x, q.y + Math.abs(Math.sin(t * 9)) * 0.14, q.z), Q.setFromEuler(E.set(0, q.h + Math.PI, Math.sin(t * 9) * 0.05, 'YXZ')), S3.setScalar(1)).clone();   // カニは 横に歩く（顔は 走ってくる人の方）
        if (n === 'tori') return mat4(q.x, q.y + Math.abs(Math.sin(t * 5)) * 0.12, q.z, h, 1.05).clone();   // 歩く恐竜
        if (FLOAT[n]) { var f = Math.sin(t * 2.6 + m.f * 9), near = Math.min.apply(null, eyes.map(function (e) { return e.x == null ? 99 : Math.hypot(q.x - e.x, q.z - e.z); })), big = Math.max(0.3, Math.min(1, (near - 4) / 9)); return M4.compose(P3.set(q.x, q.y + 1.75 + f * 0.25, q.z), Q.setFromEuler(E.set(0, q.h + Math.PI + (m.dir || 1) * 0.5, f * 0.08, 'YXZ')), S3.setScalar(big)).clone(); }   // おばけは ころがらず、ふわふわ（顔は 走ってくる人の方）。近くでは小さくなって、画面をふさがない
        return n === 'train' ? mat4(q.x, q.y, q.z, h, 1.15).clone() : M4.compose(P3.set(q.x, q.y + 1.3 + (n === 'tumble' ? Math.abs(Math.sin(t * 4)) * 0.6 : 0), q.z), Q.setFromEuler(E.set(m.o / 1.35 * (m.dir || 1), h, 0, 'YXZ')), S3.setScalar(1)).clone();
      }); });
      V.beltM.forEach(function (B) { place(B.m, B.l, function (b) { var d = ((b.d + t * b.v) % b.l + b.l) % b.l, q = T.pos(b.a + d, b.o); return mat4(q.x, q.y + 0.03, q.z, q.h + (b.v < 0 ? Math.PI : 0), Math.min(1, d / 2, (b.l - d) / 2) + 0.01).clone(); }); });
      V.sails.forEach(function (s) { s.rotation.z = t * 0.7; }); V.balloons.forEach(function (b, i) { var f = b.fly, a; if (f) { a = f.a + t * 5 / f.r; b.position.set(f.x + Math.sin(a) * f.r, f.y + Math.sin(t * 0.7 + i) * 1.2, f.z + Math.cos(a) * f.r); b.rotation.y = a + Math.PI / 2; return; } b.position.y += Math.sin(t * 0.6 + i) * 0.004; });
      particles(dt); tri = calls = 0;
      // mode は、画面を分けるときは 1人ずつの一覧
      eyes.forEach(function (e, i) {
        var k = g.karts[i], m = panes ? mode[i] : mode, p = panes && panes[i]; if (!m) return;
        g.gates.forEach(function (G) { var on = panes ? g.shine(k, G) : G.on; if (V.lit[G.k] !== on) { V.lit[G.k] = on; V.gate(G.k, on); } });
        if (p) { ren.setScissorTest(true); ren.setViewport(p[0], V.h - p[1] - p[3], p[2], p[3]); ren.setScissor(p[0], V.h - p[1] - p[3], p[2], p[3]); cam.aspect = p[2] / p[3]; }
        camera(e, k, dt, m); e.x = cam.position.x; e.z = cam.position.z; seen(g, m, e, k, p ? p[2] : V.w, p ? p[3] : V.h); ren.render(scene, cam); tri += ren.info.render.triangles; calls += ren.info.render.calls;
      });
    };
    // 見えない物と、遠くの細かい物を描かない
    function seen(g, mode, e, me, w, h) {
      var ch = e.ch, L = LV[lv], big = far(), fine = panes ? L.fine * 0.6 : L.fine, lod = panes ? Math.min(L.lod, panes.length > 2 ? 5 : 9) : L.lod, cx = cam.position.x, cz = cam.position.z; V.groups.forEach(function (m) { var s = m.boundingSphere, d = Math.hypot(s.center.x - cx, s.center.z - cz) - s.radius; m.visible = d < (FINE.test(m.userData.n) ? fine : BIG.test(m.userData.n) ? big : Math.min(big, L.mid)); });
      V.sails.forEach(function (b) { b.parent.visible = !b.body || b.body.visible; });   // 風車の羽根は、本体といっしょに消す
      V.lands.forEach(function (o) { o.m.visible = !o.s || Math.hypot(o.s.center.x - cx, o.s.center.z - cz) - o.s.radius < big; });   // 地面も、かすみの向こうは描かない（12-30まで、段を下げても 地面だけは全部描いていた）
      // くぐり終わった門は、カメラの前で 画面を ふさぐので 消す
      if (ch != null) V.signs.forEach(function (m) { m.visible = (m.position.x - cx) * Math.sin(ch) + (m.position.z - cz) * Math.cos(ch) > 5; });
      g.karts.forEach(function (k, i) { var c = V.cars[i], d = cam.position.distanceTo(c.root.position); var near = k === me || d < (panes ? 45 : L.near); c.wheels.forEach(function (w) { w.st.visible = near; }); if (k === me) { c.root.visible = c.sh.visible = true; if (c.far) { c.far.visible = false; c.sit.visible = true; } if (c.tag) c.tag.visible = false; return; } c.root.visible = d > (mode === 'menu' ? 10.5 : 4) && d < big && !(panes && mode === 'menu'); c.sh.visible = c.root.visible && near; if (c.tag) { var z = Math.max(24, Math.min(w, h, 900) * 0.042) / h * 2 * d * Math.tan(cam.fov * Math.PI / 360); c.tag.visible = !V.notag && c.root.visible && d > 6.5 && mode === 'race'; c.tag.position.set(k.x, k.y + 2.7 + z * 0.6, k.z); c.tag.scale.set(c.wide * z, z, 1); } if (c.far) { c.far.visible = d > lod; c.sit.visible = !c.far.visible; } });
    }
    function camera(e, k, dt, mode) {
      var tall = cam.aspect < 0.9, h, d = tall ? 7.4 : 6.0, up = tall ? 4.1 : 3.0, f = tall ? 74 : cam.aspect < 1.5 ? 60 : 54;
      var side = !panes && mode === 'menu' && V.w > V.h * 1.15; if (side !== !!V.side) { V.side = side; if (side) cam.setViewOffset(V.w, V.h, V.w * (V.h <= 480 ? 0.26 : 0.27), 0, V.w, V.h); else cam.clearViewOffset(); }   // 横向きでは、右半分の箱にかくれないよう 車を左へよせる
      if (mode === 'menu') { var wide = cam.aspect > 1.8, a = k.h - 0.75 + Math.sin(t * 0.4) * 0.16; cam.fov = 40; cam.updateProjectionMatrix(); d = tall ? 11 : side && !wide ? 11.5 : 9; cam.position.set(k.x + Math.sin(a) * d, k.y + 2.6, k.z + Math.cos(a) * d); cam.lookAt(k.x, k.y + (panes ? -0.9 : tall ? (cam.aspect < 0.6 ? -1.3 : -0.6) : wide || side ? 0.6 : -0.95), k.z); e.ch = null; return; }   // 自分の車を 右前から見る
      if (mode === 'goal') { h = k.h + Math.PI + Math.sin(t * 0.35) * 0.5; e.ch = e.ch == null ? h : e.ch + root.RaceView.wrap(h - e.ch) * Math.min(1, dt * 2.2); d = tall ? 6.5 : 5.2; up = 2.0; f = tall ? 62 : 48; }
      else if (panes ? V.backs && V.backs[eyes.indexOf(e)] : V.back) { h = e.ch = k.h + Math.PI; e.back = true; }                    // X：後ろを見る
      else { if (e.back) { e.ch = null; e.back = false; } h = k.h * 1; e.ch = e.ch == null ? h : e.ch + root.RaceView.wrap(h - e.ch) * Math.min(1, dt * 7.5); if (k.boost > 0 && !V.still) { f += 9; d += 0.5; } }
      e.fov = e.fov ? e.fov + (f - e.fov) * Math.min(1, dt * 5) : f; cam.fov = e.fov; cam.updateProjectionMatrix();
      var ky = k.y - k.hy; e.y = e.y == null || e.ch === h ? ky : e.y + (ky - e.y) * Math.min(1, dt * 9); var y = e.y, s = e.shake > 0 ? (e.shake = Math.max(0, e.shake - dt)) * 0.5 : 0;
      cam.position.set(k.x - Math.sin(e.ch) * d + r1() * s, y + up + r1() * s, k.z - Math.cos(e.ch) * d); var L = mode === 'goal' ? 0 : 5.5; cam.lookAt(k.x + Math.sin(e.ch) * L, y + (mode === 'goal' ? 1.1 : tall ? 0.7 : 1.15), k.z + Math.cos(e.ch) * L);
    }
    // 作る時だけ使う：車1台を 右前から、背景なしで写す（m/ride_*.webp・form_*.webp）
    V.pose = function (alone) { var c = V.cars[0]; world.visible = false; c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.sh.visible = false; c.sit.visible = !alone; if (c.far) c.far.visible = false; cam.clearViewOffset(); cam.fov = 24; cam.aspect = 1; cam.position.set(4.6, 3.1, 6.6); cam.lookAt(0, alone ? 0.62 : 1.15, 0.1); cam.updateProjectionMatrix(); if (alone) { cam.zoom = 1.18; } else cam.zoom = 1; cam.updateProjectionMatrix(); };
    V.shoot = function () { ren.setViewport(0, 0, V.w, V.h); ren.render(scene, cam); return canvas.toDataURL('image/png'); };
    // ---- 大きさと軽さ：遅い端末では、段を1つずつ下げて絵を軽くする（上げ直しはしない。行ったり来たりすると かえって がたつくため） ----
    // ratio＝細かさ、far＝見える遠さ、fine＝草やさくなど小さい物の見える遠さ、lod＝相手を軽い形に替える遠さ、dots＝つぶの量
    // mid＝木・観客席など大きい物の見える遠さ、near＝相手のタイヤと影が見える遠さ
    var LV = [{ ratio: 1.75, far: 380, mid: 380, fine: 220, lod: 26, near: 200, dots: 1 }, { ratio: 1.4, far: 300, mid: 240, fine: 130, lod: 16, near: 90, dots: 0.8 }, { ratio: 1.1, far: 220, mid: 150, fine: 80, lod: 10, near: 50, dots: 0.5 }, { ratio: 0.9, far: 165, mid: 100, fine: 45, lod: 5, near: 25, dots: 0.3 }, { ratio: 0.75, far: 130, mid: 65, fine: 24, lod: 3, near: 14, dots: 0.2 }, { ratio: 0.6, far: 105, mid: 45, fine: 14, lod: 0, near: 9, dots: 0.1 }], BIG = /mill|arch|tunnel|cloud|mesa|ryugu|tower/, FINE = /bush|fence|rock|wall|flower|lamp|sakura2|dry|stone|ball2/, lv = 0, slow = 0, cnt = 0, tri = 0, calls = 0;
    function far() { return LV[lv].far * (!panes ? 1 : panes.length > 2 ? 0.55 : 0.75); }                                          // 小さい画面では、遠くは ほとんど見えないので 近くまでにする
    function quality() { var L = LV[lv]; if (scene.fog) { var D = far(); scene.fog.near = D * (V.J && V.J.night ? 0.2 : 0.24); scene.fog.far = D * (V.J && V.J.night ? 0.88 : 1); } ren.setPixelRatio(Math.min(aa === false ? Math.max(0.95, L.ratio) : L.ratio, root.devicePixelRatio || 1)); if (V.w) ren.setSize(V.w, V.h, false); if (V.shades) V.shades.visible = lv < 2; }
    V.size = function (w, h) { V.w = w; V.h = h; V.side = false; cam.clearViewOffset(); quality(); cam.aspect = w / h; cam.updateProjectionMatrix(); if (!panes) { ren.setScissorTest(false); ren.setViewport(0, 0, w, h); } eyes.forEach(function (e) { e.fov = 0; }); };
    // 段：0〜4 は LV の順（毎秒60コマを目指す）。5・6 は V.half＝毎秒30コマに そろえる段（5＝LV 3、6＝LV 5）。
    // 40コマや50コマで ばらつくより、30コマで そろっているほうが なめらかに見える。描くのを1つおきに休ませるのは race.js の frame（計算・操作・通信は毎コマ続ける。2台の対戦で、着いた時こくがずれないように）
    var ST = [[0], [1], [2], [3], [4], [3, 1], [5, 1]], stage = 0, late = 0; V.half = false;
    V.level = function (n) { stage = Math.max(0, Math.min(ST.length - 1, n)); lv = ST[stage][0]; V.half = !!ST[stage][1]; slow = cnt = late = heavy = 0; quality(); };
    // 1コマの長さ（ミリ秒）を見て、45コマのうち4割が遅ければ 段を下げる。平均で見ると、1秒40〜50コマの がたつきを見のがすため。段を変えたら true
    // 平均も見る（2回目の直し）：iPad の記録は「9割のコマは速い・1割だけ とても長い・ならすと29コマ」だった。描く頼みを先にためておき、たまると まとめて待たされる形と見ている。遅いコマの数だけでは、これを見のがす
    var heavy = 0;
    V.pace = function (ms) {
      slow += Math.min(ms, 250); if (ms > (V.half ? 42 : 24)) late++; if (++cnt < 45) return false; var a = slow / cnt, l = late, w = V.half ? 14 : 0; slow = cnt = late = 0;
      heavy = a > 30 + w ? 2 : a > 24 + w ? heavy + 1 : 0; if (l < 18 && heavy < 2 || stage === 6) return false; heavy = 0;   // 1回の引っかかりでは下げない（2つ続くか、はっきり遅い時だけ）
      V.level(stage > 3 ? stage + 1 : Math.min(4, stage + (a > 40 ? 2 : 1))); return true;
    };
    V.info = function () { return { tri: tri, calls: calls, level: stage }; };
    V.close = function () { free(world); free(cars); Object.keys(cache).forEach(function (n) { cache[n].then(function (o) { Object.keys(o).forEach(function (k) { o[k].g.dispose(); (o[k].parts || []).forEach(function (g) { g.dispose(); }); }); }, function () {}); }); ren.dispose(); if (ren.forceContextLoss) ren.forceContextLoss(); };
    return V;
  }
  root.RaceView = { make: make, paint: paint, wrap: function (a) { return Math.atan2(Math.sin(a), Math.cos(a)); } };
})(window);
