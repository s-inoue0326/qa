// 飛行機の旅：レールルが飛行機に変わり、本物の形の地図の上を 自分で操縦して 外国へ行く（本人 12-29「飛行機に変形させて自分で操縦、方向はなんとなく出して、どこの国・大陸だよとアナウンス」）
//  落ちない・時間切れなし・問題も出さない。左＝まがる（上下で高さ）。手をはなすと、行き先の方へ ゆっくり向く。「おまかせ」はいつでも切りかえ、「はやく」は押している間 3ばい（2回目からは はじめから出る）
//  地図は tobu_map.js（1ます0.5度、本物の地形）。寄り道をしてもよい。はしまで行くと、ゆっくり向きを変えるだけ
//  TochiTobu.fly({ el 入れ物, canvas, ren（家の物を わたすと 使い回す。無ければ自分で作る）, to:'tai' | 'ie', again: 2回目から, still, small, part: norimono.glb の部品, day, F, say(文), snd(名前) }).then(function (r) {})  r＝{ sec 飛んだ秒, hand 自分で動かした秒, saw 声で聞いた所 }
(function (root) {
  'use strict';
  var S = 4, SEA = 0, HI = [7, 15], V0 = 8.8, IE = [35.55, 139.85], TAI = [9.1, 99.3];   // S＝1ますの大きさ、V0＝速さ、IE・TAI＝出る所・着く所（北緯、東経。タイは ゴムの木が多い南の方）
  // 通り道＝国や島ごとの 雲の輪。くぐると（または近くを通ると）、その所の声が出る。[キー, 輪の北緯, 東経, その所の まん中の北緯, 東経, 名札, 行きの文, 帰りの文（同じなら 書かない）]
  var KOE = [
    ['fuji', null, null, 35.36, 138.73, 'ふじさん', ''],
    ['sikoku', 32.9, 134.4, 33.7, 133.5, 'しこく', '右《みぎ》に 見《み》えるのは、四国《しこく》だよ', '左《ひだり》に 見《み》えるのは、四国《しこく》だよ。もうすぐ 東京《とうきょう》'],
    ['kyusyu', 30.9, 131.4, 32.3, 131, 'きゅうしゅう', '九州《きゅうしゅう》だよ。日本《にほん》で 3番目《ばんめ》に 大《おお》きい 島《しま》'],
    ['okinawa', 26.9, 128.3, 26.5, 127.9, 'おきなわ', '沖縄《おきなわ》だよ。日本《にほん》の 南《みなみ》の、あたたかい 島《しま》'],
    ['taiwan', 23.4, 121.9, 23.7, 121, 'たいわん', '台湾《たいわん》だよ。富士山《ふじさん》より 高《たか》い 山《やま》が あるよ'],
    ['pilipin', 18.6, 118.3, 16.5, 121, 'フィリピン', 'フィリピンの 近《ちか》くだよ。7000より 多《おお》い 島《しま》の 国《くに》'],
    ['betonamu', 13.4, 109.6, 13.2, 108.6, 'ベトナム', 'ベトナムだよ。ここから ユーラシア大陸《たいりく》。世界一《せかいいち》 大《おお》きい 大陸《たいりく》', 'ベトナムだよ。ここで ユーラシア大陸《たいりく》と おわかれ。海《うみ》へ 出《で》るよ'],
    ['kanbojia', 11.9, 104.9, 12.5, 104.9, 'カンボジア', '', 'カンボジアだよ。タイの おとなりの 国《くに》'],
    ['tai', null, null, 9.1, 99.3, 'タイ', ''], ['kankoku', null, null, 36.3, 127.8, 'かんこく', '韓国《かんこく》だよ。日本《にほん》の おとなりの 国《くに》'], ['tyugoku', null, null, 24.5, 115.5, 'ちゅうごく', '中国《ちゅうごく》だよ。とても 広《ひろ》い 国《くに》']
  ], MITI = KOE.filter(function (k) { return k[1]; }).map(function (k) { return [k[1], k[2]]; }).concat([TAI]);
  function M() { return root.TobuMap; }
  function xz(la, lo) { var m = M(); return [(lo - m.lo) / m.deg * S, (m.la - la) / m.deg * S]; }
  function ll(x, z) { var m = M(); return [m.la - z / S * m.deg, m.lo + x / S * m.deg]; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function head(x, z, tx, tz) { return Math.atan2(tx - x, tz - z); }
  // 地図の上の方角（8つ）。h＝向き（sin が東、cos が南）
  function hou(h) { return ['南《みなみ》', '南東《なんとう》', '東《ひがし》', '北東《ほくとう》', '北《きた》', '北西《ほくせい》', '西《にし》', '南西《なんせい》'][(Math.round(h / (Math.PI / 4)) + 8) % 8]; }
  // 飛び方の計算（画面を知らない）。q＝{ x, z, y, h 向き, w まがる勢い, i 次の道しるべ }、c＝{ x まがる, y 上下, auto, fast, floor(x,z) 地面の高さ }
  function step(q, dt, c, way) {
    var t = way[Math.min(q.i, way.length - 1)], d = Math.hypot(t[0] - q.x, t[1] - q.z), e = wrap(head(q.x, q.z, t[0], t[1]) - q.h), hand = Math.abs(c.x) > 0.12 && !c.auto, m = M(), W = m.w * S, H = m.h * S, i, n;
    q.idle = hand ? 0 : (q.idle || 0) + dt; var want = hand ? -c.x * 0.95 : c.auto || q.idle > 1.6 ? clamp(e * 1.5, -0.7, 0.7) : 0;
    var g = 26; if (q.x < g || q.x > W - g || q.z < g || q.z > H - g) want = clamp(wrap(head(q.x, q.z, W / 2, H / 2) - q.h) * 1.6, -1.1, 1.1);   // はしに 近づいたら、まん中の方へ
    q.w += (want - q.w) * (1 - Math.exp(-dt * 4)); q.h = wrap(q.h + q.w * dt); var v = V0 * (c.fast ? 3 : 1); q.x += Math.sin(q.h) * v * dt; q.z += Math.cos(q.h) * v * dt; q.v = v;
    var lo = c.floor(q.x + Math.sin(q.h) * 5, q.z + Math.cos(q.h) * 5) + 2.6; q.ty = clamp((q.ty == null ? 10 : q.ty) - (c.auto ? 0 : c.y) * dt * 5, HI[0], HI[1]); if (c.auto) q.ty += (10 - q.ty) * (1 - Math.exp(-dt)); var ty = Math.max(q.ty, lo), y0 = q.y; q.y += (ty - q.y) * (1 - Math.exp(-dt * 1.8)); q.up = (q.y - y0) / Math.max(dt, 1e-4);
    // 通りすぎた道しるべは とばす：いちばん近い所より 先の物を指す（寄り道の後に 前の所へ もどらせない）
    for (n = way.length - 1; q.i < n; q.i++) { var a = way[q.i], b = way[q.i + 1]; if (Math.hypot(a[0] - q.x, a[1] - q.z) > 11 && Math.hypot(b[0] - q.x, b[1] - q.z) > Math.hypot(b[0] - a[0], b[1] - a[1])) break; }
    i = way[way.length - 1]; return { left: Math.hypot(i[0] - q.x, i[1] - q.z), err: e, hand: hand };
  }
  root.TochiTobu = { MITI: MITI, KOE: KOE, IE: IE, TAI: TAI, xz: xz, ll: ll, hou: hou, head: head, wrap: wrap, step: step, S: S, V0: V0, fly: fly, css: css, tag: tag };
  if (typeof module !== 'undefined' && module.exports) { root.TobuMap = require('./tobu_map.js'); module.exports = root.TochiTobu; }

  // ---- 画面 ----
  var COL = { J: '#8fd66f', T: '#ffc94a', K: '#b7d98a', C: '#cfd58c', W: '#9adf86', P: '#93d98f', V: '#a5d97e', L: '#b9d29a' }, HIL = ['', '', '#7fb866', '#9aa56a', '#a9966c', '#b5a182', '#d8d2c6', '#ffffff'];
  function css() { if (document.getElementById('tb-css')) return; var s = document.createElement('style'); s.id = 'tb-css'; s.textContent = '.tb{position:absolute;inset:0;overflow:hidden;font-family:"Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif;color:#2b2340;font-weight:800;-webkit-user-select:none;user-select:none}.tb canvas.v{position:absolute;inset:0;width:100%;height:100%;display:block}.tb .ar-j,.tb .ar-a{display:none!important}'
    + '.tb-m{position:absolute;left:calc(10px + env(safe-area-inset-left));top:calc(10px + env(safe-area-inset-top));width:168px;border:4px solid #fff;border-radius:14px;box-shadow:0 4px 0 rgba(43,35,64,.35);background:#5db8ea;overflow:hidden;pointer-events:none}.tb-m canvas{display:block;width:100%}'
    + '.tb-t{position:absolute;left:50%;top:calc(12px + env(safe-area-inset-top));transform:translateX(-50%);width:max-content;max-width:min(560px,calc(100% - 400px));background:#fff;border-radius:18px;padding:10px 20px 11px;box-shadow:0 5px 0 rgba(43,35,64,.3);font-size:22px;line-height:1.75;text-align:center;word-break:keep-all;overflow-wrap:anywhere;opacity:0;transition:opacity .25s;pointer-events:none}.tb-t.on{opacity:1}.tb-t rt{font-size:.52em}'
    + '.tb-b{position:absolute;right:calc(14px + env(safe-area-inset-right));bottom:calc(18px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:12px;align-items:flex-end}.tb-b button{font:inherit;font-size:20px;color:#2b2340;background:#fff;border:0;border-radius:18px;min-width:150px;min-height:62px;padding:8px 16px;box-shadow:0 5px 0 rgba(43,35,64,.4);display:flex;gap:9px;align-items:center;justify-content:center;touch-action:none;-webkit-tap-highlight-color:transparent}.tb-b button.on{background:#ffd84d}.tb-b button[hidden]{display:none}.tb-b svg{width:32px;height:32px}'
    + '.tb-w{position:absolute;inset:0;background:#fff;opacity:1;transition:opacity .6s;pointer-events:none}.tb-w.off{opacity:0}@media(max-width:760px){.tb-m{width:112px}.tb-t{left:auto;right:10px;transform:none;width:auto;max-width:none;left:136px;font-size:17px;padding:7px 12px 8px}.tb-b button{min-width:118px;min-height:56px;font-size:17px}}'; document.head.appendChild(s); }
  var AUTO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.4" fill="currentColor"/><path d="M3.500 10.500l6 .8M20.500 10.500l-6 .8M12 14.500V21"/></svg>', FAST = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 5l9 7-9 7zM12 5l9 7-9 7z"/></svg>';

  // 国や県の名札（まっすぐ こちらを向く）。汽車の地図（tetsu.js）でも使う
  function tag(T3, keep, w, big) { var c = document.createElement('canvas'), x, n; c.height = 88; x = c.getContext('2d'); var fo = '800 48px "Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif'; x.font = fo; n = Math.ceil(x.measureText(w).width) + 48; c.width = n; x.font = fo; x.fillStyle = 'rgba(43,35,64,.9)'; rr(x, 2, 6, n - 4, 74, 24); x.fillStyle = big ? '#ffd84d' : '#fff'; rr(x, 7, 11, n - 14, 64, 20); x.fillStyle = '#2b2340'; x.textBaseline = 'middle'; x.fillText(w, 24, 46); var tx = keep(new T3.CanvasTexture(c)); tx.colorSpace = T3.SRGBColorSpace; var s = new T3.Sprite(keep(new T3.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, fog: false }))); s.userData.r = n / 88; return s; }
  function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.fill(); }
  function fly(o) {
    css(); var T3 = root.GM_THREE.THREE, K = root.Aruku3D, m = M(), F = o.F || function (s) { return s.replace(/([一-龥々0-9]+)《([^》]+)》/g, '<ruby>$1<rt>$2</rt></ruby>'); }, kana = function (s) { return s.replace(/[一-龥々]+《([^》]+)》/g, '$1'); }, el = document.createElement('div'), own = []; el.className = 'tb';
    el.innerHTML = (o.ren ? '' : '<canvas class="v"></canvas>') + '<div class="tb-p"></div><div class="tb-m"><canvas></canvas></div><div class="tb-t"></div><div class="tb-b"><button data-b="f">' + FAST + '<span>はやく</span></button><button data-b="a">' + AUTO + '<span>おまかせ</span></button></div><div class="tb-w"></div>'; o.el.appendChild(el);
    var $ = function (q) { return el.querySelector(q); }, cv = o.canvas || $('canvas.v'), V = K.stage(cv, { ren: o.ren, far: 230, fov: 58 }), sc = V.scene, cam = V.cam, back = o.to === 'ie', way = (back ? MITI.slice(0, -1).reverse().concat([IE]) : MITI).map(function (p) { return xz(p[0], p[1]); }), s0 = xz.apply(null, back ? TAI : IE);
    var q = { x: s0[0], z: s0[1], y: 3, h: head(s0[0], s0[1], way[0][0], way[0][1]), w: 0, i: 0 }, C = { x: 0, y: 0, auto: !!o.auto, fast: false, floor: floor }, saw = [], t = 0, hand = 0, wa = 0, tm = 0, raf = 0, last = 0, end = 0, dead = false, done, msgT = 0, wait = [], quiet = 0;
    var hen = null; function keep(x) { own.push(x); return x; }
    sc.background = new T3.Color(o.day === false ? '#22305e' : '#a9e2ff'); sc.fog = new T3.Fog(sc.background, 95, 215);
    // 陸：国ごとに ほんの少し色を変える。着く国だけ はっきり
    function at(x, z) { return x < 0 || z < 0 || x >= m.w || z >= m.h ? null : m.c[z][x]; } function hi(x, z) { var c = at(x, z); return !c || c === '.' ? 0 : 1 + +m.y[z][x]; }
    function floor(x, z) { return hi(Math.floor(x / S), Math.floor(z / S)) * 1.15; }
    function solid(x, y, z) { return y < hi(x, z) && y >= 0; }
    var tc = new T3.Color(), HC = HIL.map(function (c) { return c ? new T3.Color(c) : null; }), CC = {}; Object.keys(COL).forEach(function (k) { CC[k] = new T3.Color(COL[k]); });
    function col(x, y, z) { var c = CC[at(x, z)], g = HC[y]; tc.copy(c); if (g) tc.lerp(g, 0.62); if (at(x, z) !== (back ? 'J' : 'T')) tc.multiplyScalar((x + z) & 1 ? 0.97 : 1); return [tc.r, tc.g, tc.b]; }
    for (var bx = 0; bx < m.w; bx += 28) for (var bz = 0; bz < m.h; bz += 22) { var g = keep(K.land(T3, { x0: bx, x1: Math.min(m.w, bx + 28), y0: 0, y1: 8, z0: bz, z1: Math.min(m.h, bz + 22), at: function (x, y, z) { return solid(x, y, z) ? col(x, y, z) : null; }, solid: solid })), b = new T3.Mesh(g, V.mat); b.scale.set(S, 1.15, S); sc.add(b); }
    var sea = new T3.Mesh(keep(new T3.PlaneGeometry(m.w * S + 500, m.h * S + 500)), keep(new T3.MeshBasicMaterial({ color: o.day === false ? '#1f5a97' : '#3fb0ea' }))); sea.rotation.x = -Math.PI / 2; sea.position.set(m.w * S / 2, 0.12, m.h * S / 2); sc.add(sea);
    // 海のきらめき・雲（速さが分かるように）。飛行機のまわりに 置き直す
    function rnd(n) { var a = Math.sin(n * 127.1) * 43758.5453; return a - Math.floor(a); }
    var N1 = 90, wv = new T3.InstancedMesh(keep(new T3.BoxGeometry(2.2, 0.06, 0.35)), keep(new T3.MeshBasicMaterial({ color: '#9bdcf8' })), N1), N2 = 26, kg = cloud(), cl = new T3.InstancedMesh(kg, keep(new T3.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.92 })), N2), m4 = new T3.Matrix4(), q4 = new T3.Quaternion(), v3 = new T3.Vector3(), s3 = new T3.Vector3(), up = new T3.Vector3(0, 1, 0), zz = new T3.Vector3(0, 0, 1), rg = keep(new T3.BoxGeometry(1, 1, 1)), WV = [], CL = []; wv.frustumCulled = cl.frustumCulled = false; sc.add(wv, cl);
    function cloud() { var P = [], n = [], I = []; [[0, 0, 0, 5, 1.5, 3], [1.8, 0.9, 0.2, 2.6, 1.3, 2.2], [-1.6, 0.7, -0.3, 2.2, 1.1, 2]].forEach(function (b) { var g = new T3.BoxGeometry(b[3], b[4], b[5]); g.translate(b[0], b[1], b[2]); var k = P.length / 3; P.push.apply(P, g.attributes.position.array); n.push.apply(n, g.attributes.normal.array); [].forEach.call(g.index.array, function (i) { I.push(i + k); }); g.dispose(); }); var G = keep(new T3.BufferGeometry()); G.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T3.Float32BufferAttribute(n, 3)); G.setIndex(I); return G; }
    for (var i = 0; i < N1; i++) WV.push([rnd(i) * 150, rnd(i + 200) * 150]); for (i = 0; i < N2; i++) CL.push([rnd(i + 400) * 190, i % 5 === 0 ? 15 + rnd(i) * 5 : 3.4 + rnd(i) * 1.8, rnd(i + 600) * 190, 0.7 + rnd(i + 800) * 0.8]);
    function near(v, c, w) { return ((v - c) % w + w * 1.5) % w - w / 2 + c; }
    function drift() { for (var i = 0; i < N1; i++) { var x = near(WV[i][0], q.x, 150), z = near(WV[i][1], q.z, 150), on = !hi(Math.floor(x / S), Math.floor(z / S)); m4.makeScale(on ? 1 : 0, 1, on ? 1 : 0).setPosition(x, 0.16, z); wv.setMatrixAt(i, m4); } wv.instanceMatrix.needsUpdate = true; for (i = 0; i < N2; i++) { var c = CL[i], X = near(c[0] + t * 0.4, q.x, 190), Z = near(c[2], q.z, 190), lo = floor(X, Z), s = Math.hypot(X - q.x, Z - q.z) < 7 && c[1] > 12 ? 0.01 : c[3]; m4.compose(v3.set(X, Math.max(c[1], lo + 1.8), Z), q4.setFromAxisAngle(up, i), s3.set(s, s, s)); cl.setMatrixAt(i, m4); } cl.instanceMatrix.needsUpdate = true; }
    var TG = KOE.map(function (k) { var p = xz(k[3], k[4]), s = tag(T3, keep, k[5], k[0] === (back ? 'fuji' : 'tai')); s.position.set(p[0], (k[0] === 'fuji' ? 8.8 : floor(p[0], p[1]) + 3.4), p[1]); sc.add(s); return { s: s, k: k, x: p[0], z: p[1] }; });
    // 雲の輪：道すじの 国や島ごとに1つ。くぐると 金色になって はじける
    var RG = KOE.filter(function (k) { return k[1]; }).map(function (k) { var p = xz(k[1], k[2]), n = back ? -1 : 1, i = MITI.findIndex(function (m) { return m[0] === k[1]; }), a = i + n < 0 ? IE : MITI[i + n], q0 = xz(a[0], a[1]), g = new T3.InstancedMesh(rg, keep(new T3.MeshLambertMaterial({ color: '#ffffff' })), 14); for (var j = 0; j < 14; j++) { var b = j / 14 * Math.PI * 2; m4.compose(v3.set(Math.cos(b) * 3.4, Math.sin(b) * 3.4, 0), q4.setFromAxisAngle(zz, b), s3.set(1.5 + (j % 3) * 0.25, 1.1 + (j % 2) * 0.4, 1.1)); g.setMatrixAt(j, m4); } g.position.set(p[0], 10, p[1]); g.rotation.y = head(p[0], p[1], q0[0], q0[1]); g.frustumCulled = false; sc.add(g); return { g: g, k: k, x: p[0], z: p[1], t: 0 }; });
    // 富士山だけは はっきりした形に（頂上が白い）
    var FJ = xz(35.36, 138.73); [[8, 0, '#6d86b8'], [6.2, 1.5, '#6d86b8'], [4.4, 3, '#7f97c6'], [2.8, 4.5, '#ffffff'], [1.5, 5.7, '#ffffff']].forEach(function (b) { var e = new T3.Mesh(rg, keep(new T3.MeshLambertMaterial({ color: b[2] }))); e.scale.set(b[0], 1.6, b[0]); e.position.set(FJ[0], b[1] + 1.8, FJ[1]); sc.add(e); });
    // 着く所の光の柱・飛行機の先の矢印
    var G1 = way[way.length - 1], po = new T3.Mesh(keep(new T3.CylinderGeometry(1.7, 1.7, 60, 16, 1, true)), keep(new T3.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: 0.5, side: T3.DoubleSide, depthWrite: false, fog: false }))); po.position.set(G1[0], 30, G1[1]); sc.add(po);
    var ar = new T3.Group(), am = keep(new T3.MeshBasicMaterial({ color: '#ffd84d', fog: false })), ab = keep(new T3.MeshBasicMaterial({ color: '#2b2340', fog: false })), sh = keep(arrow()); [[ab, 1.32, -0.03], [am, 1, 0.05]].forEach(function (a) { var e = new T3.Mesh(sh, a[0]); e.scale.setScalar(a[1]); e.position.y = a[2]; ar.add(e); }); sc.add(ar);
    function arrow() { var g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute([-0.42, 0, -0.9, 0.42, 0, -0.9, 0.42, 0, 0.1, -0.42, 0, 0.1, -1, 0, 0.1, 1, 0, 0.1, 0, 0, 1.2], 3)); g.setIndex([0, 2, 1, 0, 3, 2, 4, 6, 5]); return g; }
    // 飛行機（形が無い間は 箱の仮の形）
    var body = new T3.Group(), pl = new T3.Group(), prt = o.part && (o.part.reru_hikouki || o.part.hikouki); if (prt) { var pm = new T3.Mesh(prt.g, V.mat); pm.applyMatrix4(prt.m); pl.add(pm); } else [['#fdfdfd', 0, 0.3, 0, 0.8, 0.75, 2.6], ['#fdfdfd', 0, 0.38, 1.45, 0.56, 0.52, 0.5], ['#5b3fa0', 0, 0.7, 1.2, 0.6, 0.24, 0.4], ['#fdfdfd', 0, 0.5, -0.1, 3.3, 0.12, 0.8], ['#ff9a3c', 1.5, 0.5, -0.1, 0.32, 0.15, 0.82], ['#ff9a3c', -1.5, 0.5, -0.1, 0.32, 0.15, 0.82], ['#5b3fa0', 0, 0.9, -1.25, 0.12, 0.8, 0.5], ['#fdfdfd', 0, 0.8, -1.25, 1.4, 0.1, 0.45], ['#ff6f8f', 0, 0.45, 0, 0.84, 0.14, 2.62]].forEach(function (b) { var g = keep(new T3.BoxGeometry(b[4], b[5], b[6])), e = new T3.Mesh(g, keep(new T3.MeshLambertMaterial({ color: b[0] }))); e.position.set(b[1], b[2] + b[5] / 2, b[3]); pl.add(e); }); body.add(pl); sc.add(body); var sd = K.shade(T3, { x: 0, y: 0, z: 0, under: function () { return 0; } }); sd.m.scale.set(3, 1, 3); sc.add(sd.m);
    if (root.TochiHenkei && o.part) hen = root.TochiHenkei.make({ T3: T3, scene: sc, mat: V.mat, part: o.part, to: [pl], still: o.still, snd: o.snd });
    // 小さい地図：今いる所と、通った道
    var mc = $('.tb-m canvas'), mx, base = document.createElement('canvas'); base.width = mc.width = m.w * 3; base.height = mc.height = m.h * 3; mx = base.getContext('2d'); mx.fillStyle = '#5db8ea'; mx.fillRect(0, 0, base.width, base.height); for (var z = 0; z < m.h; z++) for (var x = 0; x < m.w; x++) if (m.c[z][x] !== '.') { mx.fillStyle = m.c[z][x] === 'J' ? '#ff8f8f' : m.c[z][x] === 'T' ? '#ffd23e' : '#dfe8c4'; mx.fillRect(x * 3, z * 3, 3, 3); } var TR = [[q.x, q.z]], mt = 0;
    function mini() { var c = mc.getContext('2d'), f = 3 / S; c.drawImage(base, 0, 0); c.lineCap = c.lineJoin = 'round'; [['#2b2340', 11], ['#fff', 5]].forEach(function (a) { c.strokeStyle = a[0]; c.lineWidth = a[1]; c.beginPath(); TR.concat([[q.x, q.z]]).forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0] * f, p[1] * f); }); c.stroke(); }); c.fillStyle = '#ffd84d'; c.strokeStyle = '#2b2340'; c.lineWidth = 5; c.beginPath(); c.arc(G1[0] * f, G1[1] * f, 11 + Math.sin(t * 4) * 2, 0, 7); c.fill(); c.stroke(); c.save(); c.translate(q.x * f, q.z * f); c.rotate(-q.h + Math.PI); c.fillStyle = '#ff5a3c'; c.beginPath(); c.moveTo(0, -20); c.lineTo(14, 15); c.lineTo(0, 8); c.lineTo(-14, 15); c.closePath(); c.fill(); c.stroke(); c.restore(); }
    // 声：前の文が終わるまで 次を待たせる
    function tell(s, sec) { wait.push([s, sec || Math.max(4, kana(s).length * 0.17)]); if (wait.length > 3) wait.splice(1, 1); }
    function now1(s, sec) { wait = []; quiet = Math.min(quiet, Math.max(0, 3.6 - sho)); tell(s, sec); }   // 待っている文は やめて、いま見えている物の話をする（出ている文だけは、読めるように 3.6秒 のこす）
    function near1(k) { var s = back && k[7] || k[6]; if (saw.indexOf(k[0]) >= 0 || !s) return; saw.push(k[0]); now1(C.fast ? k[5] : s, C.fast ? 1.6 : 5); }
    function talk(dt) { quiet -= dt; sho += dt; if (quiet > 0) return; if (wait.length) { var a = wait.shift(); sho = 0; $('.tb-t').innerHTML = F(a[0]); $('.tb-t').classList.add('on'); quiet = a[1]; if (o.say) o.say(a[0]); } else $('.tb-t').classList.remove('on'); }
    var sho = 0, pad = K.pad($('.tb-p'), { act: false, on: function () { return !end && t > 1.2; } });
    var A = $('[data-b=a]'), B = $('[data-b=f]'); B.hidden = !o.again; if (C.auto) A.classList.add('on');
    A.onclick = function () { C.auto = !C.auto; A.classList.toggle('on', C.auto); if (o.snd) o.snd('tap'); wait = []; quiet = 0; tell(C.auto ? 'レールルに おまかせ！' : 'じぶんで うごかそう！', 2); };
    ['pointerdown', 'pointerup', 'pointercancel', 'pointerleave'].forEach(function (k, i) { B.addEventListener(k, function (e) { e.preventDefault(); if (!i) try { B.setPointerCapture(e.pointerId); } catch (x) {} if (i < 3 || e.pointerType === 'mouse' && !e.buttons) { C.fast = !i; B.classList.toggle('on', C.fast); } }); }); B.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    var yaw = q.h, cx = q.x, cy = q.y, cz = q.z;
    function draw(dt) {
      var tall = cv.clientHeight > cv.clientWidth, f = hen ? hen.near * hen.near * (3 - 2 * hen.near) : 0, D = (tall ? 13 : 10.5) * (1 - f) + (tall ? 8 : 6) * f, k = 1 - Math.exp(-dt * 2.4); yaw += wrap(q.h - yaw) * k; body.position.set(q.x, q.y, q.z); body.rotation.y = q.h; pl.rotation.z += (clamp(-q.w * 0.75, -0.6, 0.6) - pl.rotation.z) * (1 - Math.exp(-dt * 5)); pl.rotation.x += (clamp(-(q.up || 0) * 0.09, -0.35, 0.35) - pl.rotation.x) * (1 - Math.exp(-dt * 4)); pl.position.y = o.still ? 0 : Math.sin(t * 1.7) * 0.12;
      cy += (q.y - cy) * k; cam.position.set(q.x - Math.sin(yaw) * D, cy + (tall ? 6.4 : 5.2) * (1 - f) + 2.1 * f, q.z - Math.cos(yaw) * D); cam.lookAt(q.x + Math.sin(yaw) * 9, cy - 1.6 + 1.6 * f, q.z + Math.cos(yaw) * 9);
      sd.m.position.set(q.x, Math.max(0.2, floor(q.x, q.z) + 0.05), q.z); var w = way[Math.min(q.i, way.length - 1)], a = head(q.x, q.z, w[0], w[1]); ar.position.set(q.x + Math.sin(a) * 4.2, q.y + 0.7 + (o.still ? 0 : Math.sin(t * 5) * 0.15), q.z + Math.cos(a) * 4.2); ar.rotation.y = a; ar.visible = !end && !(hen && hen.on); sd.m.visible = q.y - floor(q.x, q.z) < 5 && !(hen && hen.on);
      RG.forEach(function (g) { var u = Math.min(1, g.t * 1.6), s = 1 + u * 0.9; g.g.visible = u < 1; g.g.scale.set(s, s, 1); if (g.t) { g.g.material.color.set('#ffe14d'); g.g.material.transparent = true; g.g.material.opacity = 1 - u; } else if (!o.still) g.g.rotation.z += dt * 0.25; }); po.material.opacity = 0.36 + Math.sin(t * 3) * 0.12;
      TG.forEach(function (g) { var d = Math.hypot(g.x - cam.position.x, g.z - cam.position.z), s = clamp(d * 0.052, 1.5, 5.4); g.s.visible = d < (g.k[0] === (back ? 'fuji' : 'tai') ? 125 : 72) && d > 9 && !(hen && hen.on); g.s.scale.set(s * g.s.userData.r, s, 1); g.s.center.set(0.5, 0); }); drift(); if ((mt -= dt) <= 0) { mt = 0.12; mini(); } V.draw(dt);
    }
    function tick(dt) {
      t += dt; pad.tick(dt); C.x = pad.x; C.y = pad.y; var r; if (hen && hen.on) { hen.tick(dt, q.x, q.y, q.z, q.h, q.h + Math.PI); talk(dt); if (hen.on) return; }
      if (end) { end += dt; q.y += (1.6 + floor(G1[0], G1[1]) - q.y) * (1 - Math.exp(-dt * 1.3)); q.up = -2; var e = wrap(head(q.x, q.z, G1[0], G1[1]) - q.h), d = Math.hypot(G1[0] - q.x, G1[1] - q.z); q.w = clamp(e * 2, -0.8, 0.8) * (d > 2 ? 1 : 0); q.h += q.w * dt; q.x += (G1[0] - q.x) * (1 - Math.exp(-dt * 0.9)); q.z += (G1[1] - q.z) * (1 - Math.exp(-dt * 0.9)); if (end > 3.4) $('.tb-w').classList.remove('off'); if (end > 4.2) return close(); }
      else { r = step(q, dt, C, way); if (r.hand) hand += dt; if (Math.hypot(TR[TR.length - 1][0] - q.x, TR[TR.length - 1][1] - q.z) > 5) { TR.push([q.x, q.z]); if (TR.length > 160) TR.shift(); }
        var p = ll(q.x, q.z), kk = Math.cos(p[0] * 0.01745); RG.forEach(function (g) { var d = Math.hypot(g.x - q.x, g.z - q.z); if (!g.t && d < 3.6 && Math.abs(q.y - 10) < 4) { g.t = 0.001; wa++; if (o.snd) o.snd('coin'); } if (g.t) g.t += dt; if (d < 14) near1(g.k); });
        KOE.forEach(function (k) { if (Math.hypot(p[0] - k[3], (p[1] - k[4]) * kk) < 3.2 && Math.abs(wrap(head(q.x, q.z, xz(k[3], k[4])[0], xz(k[3], k[4])[1]) - q.h)) < 1.1) near1(k); });
        if (!back && !tm && r.left < 62) { tm = 1; now1('タイが 見《み》えてきた！ ゴムの 木《き》が たくさん ある 国《くに》だよ', 5.5); saw.push('tai'); }
        if (r.left < 13) { end = 0.001; wait = []; quiet = 0; if (o.snd) o.snd('ok'); tell(back ? '日本《にほん》に とうちゃく！' : 'タイに とうちゃく！', 5); } }
      talk(dt);
    }
    function loop(n) { if (dead) return; raf = requestAnimationFrame(loop); if (document.hidden) { last = 0; return; } var dt = last ? Math.min(0.05, (n - last) / 1000) : 0.016; last = n; if (api.hold) return; try { tick(dt); if (!dead) draw(dt); } catch (e) { console.error(e); close(); } }   // こわれても 画面に とじこめない＝着いた事にする
    function close() { if (dead) return; dead = true; fly.now = null; if (hen) hen.close(); cancelAnimationFrame(raf); pad.close(); sd.close(); own.forEach(function (x) { x.dispose(); }); V.close(); el.remove(); done({ sec: Math.round(t), hand: Math.round(hand), saw: saw, wa: wa }); }
    var api = fly.now = { q: q, C: C, way: way, tick: tick, draw: draw, close: close, end: function () { return end; }, saw: saw, el: el, ren: V.ren };
    if (hen) tell('へんしん！', 1.7); tell(back ? '日本《にほん》へ しゅっぱつ！ ' + hou(q.h) + 'へ 飛《と》ぶよ' : 'タイへ しゅっぱつ！ ' + hou(q.h) + 'へ 飛《と》ぶよ。富士山《ふじさん》が 見《み》えるね', back ? 3 : 4.4);
    return new Promise(function (ok) { done = ok; setTimeout(function () { $('.tb-w').classList.add('off'); }, 60); raf = requestAnimationFrame(loop); });
  }
})(typeof window !== 'undefined' ? window : globalThis);
