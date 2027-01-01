// 旅の のりば：駅（町の北東のはし）と 空港（その東、海の手前の平らな所）。ここは 場所と建物だけ。乗り物・出会い・行き先は opt.eki・opt.ekiTick・opt.kuko（旅の側）が受け持つ
//  座標は 外の世界のまま（家のまん中が 0,0、北＝-z、地面＝0）。建物は土地と同じブロックで、ひとまとめに描く。線路・道・かっ走路は 地面にかく絵（ふめる）
(function (root) {
  'use strict';
  // AT＝ボタンが出る まん中 [x, z, 近さ]、ROBO＝駅で すわっているロボットの場所 [x, y, z, 向き]、NIWA＝駅へ行く道の入口の門（大谷石の柱・アーチと、横に階段。どんな形が作れるかの見本で、駅の方も 絵で知らせる。土地の外なので こわせず、材料も ふえない）
  var EKI = [5, -37], KUKO = [52, -36], AT = { eki: [24.5, -33.5, 3.2], kuko: [57, -30, 3.6] }, ROBO = [24.5, 1, -34.2, 0], AREA = [37, -45, 86, -29], KROBO = [58.4, 0, -31.9, 0], NIWA = [17, -21];
  function eki(p) {                                                              // x 0〜27・z 0〜5。z 0〜1＝線路、2〜4＝ホーム（1段。歩いて上がれる）
    var x, y, z; for (x = 0; x < 28; x++) for (z = 2; z < 5; z++) p(x, 0, z, z === 2 ? 'c_ki' : 'ishidatami'); for (x = 1; x < 16; x += 7) for (y = 1; y < 5; y++) { p(x, y, 4, 'shiro'); p(x, y, 2, 'shiro'); }
    for (x = 0; x < 17; x++) for (z = 1; z < 6; z++) p(x, 5, z, z === 1 || z === 5 || x === 0 || x === 16 ? 'shiro' : 'kawarab'); [[4, 'isu'], [5, 'isu'], [11, 'isu'], [12, 'isu']].forEach(function (q) { p(q[0], 1, 3, q[1]); }); p(3, 1, 3, 'ueki'); p(13, 1, 3, 'ueki'); p(17, 1, 2, 'gaitou'); p(23, 1, 2, 'gaitou');
  }
  function kuko(p) {                                                             // x 0〜13・z 0〜4。左＝ガラスの待合室、右＝見はりの とう
    var x, y, z; for (x = 0; x < 10; x++) for (z = 0; z < 4; z++) { p(x, 3, z, x === 0 || x === 9 || z === 0 || z === 3 ? 'c_ao' : 'shiro'); var side = x === 0 || x === 9, face = z === 0 || z === 3; if (!side && !face) continue; for (y = 0; y < 3; y++) p(x, y, z, side || x === 3 || x === 6 ? 'shiro' : y ? 'glass' : 'shiro'); }
    for (x = 10; x < 13; x++) for (z = 0; z < 3; z++) { for (y = 0; y < 6; y++) if (x !== 11 || z !== 1) p(x, y, z, y === 3 ? 'c_ao' : 'shiro'); p(x, 8, z, 'c_ao'); if (x !== 11 || z !== 1) for (y = 6; y < 8; y++) p(x, y, z, 'glass'); } p(11, 9, 1, 'lamp'); p(-2, 0, 0, 'hata'); p(14, 0, 2, 'hata');
  }
  function niwa(p) {                                                             // x 0〜5・z -1〜1。門（柱・アーチ、まん中の2マスが道）と、右に階段
    [0, 3].forEach(function (x) { p(x, 0, 0, 'oya_hashira'); p(x, 1, 0, 'oya_hashira'); p(x, 2, 0, 'oya'); }); p(1, 2, 0, 'oya_arch', 0); p(2, 2, 0, 'oya_arch', 2); for (var x = 0; x < 4; x++) p(x, 3, 0, 'oya'); p(5, 0, 1, 'oya_dan', 0); p(5, 0, 0, 'oya'); p(5, 1, 0, 'oya_dan', 0);
  }
  var L = null; function cells(C) { if (L && L.C === C) return L; var o = { C: C, eki: {}, kuko: {}, niwa: {} }; [['eki', eki], ['kuko', kuko], ['niwa', niwa]].forEach(function (q) { q[1](function (x, y, z, k, r) { var b = C.KEY[k], c = o[q[0]]; if (!b) return; c[x + ',' + y + ',' + z] = b.id * 4 + (r || 0); if (b.tall) c[x + ',' + (y + 1) + ',' + z] = C.FILL * 4 + (b.pass ? 1 : 0); }); }); return L = o; }
  // どこでも聞いてよい（建物のはんいの外は、すぐ false）
  var BOX = [['eki', EKI, 0, 27, 0, 5], ['kuko', KUKO, -2, 14, 0, 4], ['niwa', NIWA, 0, 5, -1, 1]];
  function solid(C, x, y, z) { if (y < 0 || z > -20 || z < -40) return false; return BOX.some(function (q) { var dx = x - q[1][0], dz = z - q[1][1]; if (dx < q[2] || dx > q[3] || dz < q[4] || dz > q[5]) return false; var o = cells(C), v = o[q[0]][(x - q[1][0]) + ',' + y + ',' + (z - q[1][1])]; if (v == null) return false; return v >> 2 === C.FILL ? !(v & 1) : !C.BY[v >> 2].pass; }); }
  function inside(x, z) { return x >= AREA[0] && x <= AREA[2] && z >= AREA[1] && z <= AREA[3]; }   // ここには 木や岩を はやさない（soto.js）
  function near(q) { for (var k in AT) if (Math.hypot(q.x - AT[k][0], q.z - AT[k][1]) < AT[k][2] && q.y < 3) return k; return null; }
  // 看板の絵：字が読めなくても分かるように、乗り物の絵を大きく
  function pic(k) {
    var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 384; c.height = 160; x.fillStyle = k === 'eki' ? '#2f6fd0' : '#1f9ac0'; x.fillRect(0, 0, 384, 160); x.lineWidth = 12; x.strokeStyle = '#fff8e6'; x.strokeRect(10, 10, 364, 140); x.lineJoin = 'round'; x.fillStyle = '#fff'; x.beginPath();
    if (k === 'eki') { x.moveTo(34, 112); x.bezierCurveTo(44, 62, 84, 48, 122, 48); x.lineTo(166, 48); x.lineTo(166, 112); x.closePath(); x.fill(); x.fillStyle = '#5b3fa0'; x.fillRect(38, 92, 128, 10); x.fillStyle = '#2b2340'; x.beginPath(); x.moveTo(72, 74); x.lineTo(96, 60); x.lineTo(104, 60); x.lineTo(104, 78); x.lineTo(72, 78); x.fill(); x.fillRect(116, 62, 16, 16); x.fillRect(140, 62, 16, 16); x.fillStyle = '#ffd84d'; x.fillRect(30, 118, 142, 7); }
    else { x.save(); x.translate(100, 82); x.rotate(-0.35); x.moveTo(74, 0); x.bezierCurveTo(66, -14, 44, -13, 20, -12); x.lineTo(-14, -56); x.lineTo(-30, -56); x.lineTo(-14, -11); x.lineTo(-46, -9); x.lineTo(-62, -30); x.lineTo(-74, -30); x.lineTo(-64, 0); x.lineTo(-74, 30); x.lineTo(-62, 30); x.lineTo(-46, 9); x.lineTo(-14, 11); x.lineTo(-30, 56); x.lineTo(-14, 56); x.lineTo(20, 12); x.bezierCurveTo(44, 13, 66, 14, 74, 0); x.fill(); x.restore(); }
    x.fillStyle = '#fff'; x.font = '800 62px "Hiragino Maru Gothic ProN","BIZ UDPGothic","Noto Sans JP",sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText(k === 'eki' ? 'えき' : 'くうこう', k === 'eki' ? 272 : 276, k === 'eki' ? 104 : 84, 180); if (k === 'eki') { x.font = x.font.replace('62px', '40px'); x.fillText('とうきょう', 272, 50, 190); } return c;
  }
  // 駅の名前の板（駅はホームでレールルの右、空港はレールルの左。たて長なのは、スマホの縦でも 切れないように）。家のある所が 東京だと分かるように、家の絵と 名前を大きく（本人 1/1「東京が現在地」。区の名前は 公開の物に書かない）
  function meihan() {
    var c = document.createElement('canvas'), x = c.getContext('2d'), fo = 'px "Hiragino Maru Gothic ProN","BIZ UDPGothic","Noto Sans JP",sans-serif'; c.width = 288; c.height = 512; x.fillStyle = '#fffdf6'; x.fillRect(0, 0, 288, 512); x.fillStyle = '#5b3fa0'; x.fillRect(0, 424, 288, 88); x.lineWidth = 14; x.strokeStyle = '#2b2340'; x.strokeRect(7, 7, 274, 498); x.save(); x.translate(66, -8);
    x.fillStyle = '#ff7a2c'; x.lineWidth = 8; x.lineJoin = 'round'; x.beginPath(); [[28, 90], [78, 42], [128, 90], [112, 90], [112, 138], [44, 138], [44, 90]].forEach(function (p) { x.lineTo(p[0], p[1]); }); x.closePath(); x.stroke(); x.fill(); x.fillStyle = '#fff'; x.fillRect(68, 106, 20, 32); x.restore();
    x.fillStyle = '#2b2340'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 126' + fo; x.fillText('東', 112, 216); x.fillText('京', 112, 348); x.font = '800 40' + fo; 'とうきょう'.split('').forEach(function (t, i) { x.fillText(t, i === 3 ? 236 : 228, [176, 220, 290, 330, 372][i]); }); x.fillStyle = '#ffd84d'; x.font = '800 48' + fo; x.fillText('いま ここ', 144, 466, 240); return c;
  }
  // 絵：{ day(昼か) }。o＝{ T3, scene, V, C }
  function make(o) {
    var T3 = o.T3, K = o.V.kit, C = o.C, c = cells(C), u = new K.Out(), w = [1, 1, 1], one = [1, 1, 1, 1], no = [0, 0, 0, 0], signs = [];
    function flat(x0, z0, x1, z1, t, col, y) { u.face([[x0, y || 0.03, z1], [x1, y || 0.03, z1], [x1, y || 0.03, z0], [x0, y || 0.03, z0]], t, col || w, one, no); }
    function box(x0, y0, z0, x1, y1, z1, col) { K.F.forEach(function (d, f) { if (f !== 1) u.face(d.v.map(function (v) { return [v[0] ? x1 : x0, v[1] ? y1 : y0, v[2] ? z1 : z0]; }), 0, K.rgb(col), one.map(function () { return d.l; }), no); }); }
    var x, z; for (x = 3; x < 35; x++) { flat(x, -37, x + 1, -36, 5, K.rgb('#b9b3a6')); flat(x, -36, x + 1, -35, 5, K.rgb('#b9b3a6')); box(x + 0.3, 0.03, -36.8, x + 0.7, 0.1, -35.2, '#7d4a26'); } [-36.55, -35.55].forEach(function (z) { box(3, 0.1, z, 35, 0.2, z + 0.12, '#aeb6c8'); });   // 線路
    for (z = -32; z < -19; z++) for (x = 18; x < 20; x++) if (z < -20) flat(x, z, x + 1, z + 1, 16); for (x = 20; x < 62; x++) for (z = -32; z < -30; z++) flat(x, z, x + 1, z + 1, 16);   // 家のまわりの道から 駅の前へ、駅から 空港へ
    for (x = 50; x < 82; x += 4) { flat(x, -44, x + 4, -40, 0, K.rgb('#6d7485')); flat(x + 1, -42.2, x + 3, -41.8, 0, K.rgb('#ffffff'), 0.05); } flat(50, -43.8, 82, -43.6, 0, K.rgb('#ffffff'), 0.05); flat(50, -40.4, 82, -40.2, 0, K.rgb('#ffffff'), 0.05); for (x = 54; x < 62; x++) for (z = -40; z < -36; z++) flat(x, z, x + 1, z + 1, 14 + 2, K.rgb('#dfe6f2'));
    for (x = 0; x < 5; x++) flat(50.6, -43.4 + x * 0.64, 52.6, -43.1 + x * 0.64, 0, K.rgb('#ffffff'), 0.05);
    var m = new T3.Mesh(K.geo(u), K.M); o.scene.add(m); [['eki', EKI, [[8, 3, 3.5]]], ['kuko', KUKO, [[5, 2, 3], [11, 6, 1.5]]], ['niwa', NIWA, [[3, 2, 1]]]].forEach(function (q) { var g = o.V.lot(c[q[0]], false, q[2][0]); g.position.set(q[1][0], 0, q[1][1]); o.scene.add(g); });
    [['eki', 13.5, 6.9, -31.9, 0], ['kuko', 57, 5, -32.1, 0], ['kuko', 57, 5, -36.1, Math.PI], ['eki', NIWA[0] + 2, 4.6, NIWA[1] + 0.6, 0, 0.5], ['eki', NIWA[0] + 2, 4.6, NIWA[1] + 0.3, Math.PI, 0.5]].forEach(function (q) { var t = new T3.CanvasTexture(pic(q[0])); t.colorSpace = T3.SRGBColorSpace; var s = new T3.Mesh(new T3.PlaneGeometry(4.8, 2), new T3.MeshBasicMaterial({ map: t })), b; s.position.set(q[1], q[2], q[3]); s.rotation.y = q[4]; if (q[5]) s.scale.setScalar(q[5]); o.scene.add(s); signs.push(s); if (q[4]) return; b = new T3.Mesh(new T3.BoxGeometry(5.1, 2.3, 0.22), new T3.MeshBasicMaterial({ color: '#6b4322' })); b.position.set(q[1], q[2], q[3] - 0.14); if (q[5]) b.scale.set(q[5], q[5], 1); o.scene.add(b); signs.push(b); });
    var mt = new T3.CanvasTexture(meihan()), bo = new T3.MeshBasicMaterial({ color: '#6b4322' }); mt.colorSpace = T3.SRGBColorSpace;
    [[ROBO[0] + 1.5, 1, -34.72], [KROBO[0] - 2.9, 0, -31.75]].forEach(function (p) { var mn = new T3.Mesh(new T3.PlaneGeometry(1.4, 2.49), new T3.MeshBasicMaterial({ map: mt })); mn.position.set(p[0], p[1] + 1.62, p[2]); o.scene.add(mn); signs.push(mn); [[0, 1.62, 1.6, 2.69], [-0.5, 0.15, 0.18, 0.4], [0.5, 0.15, 0.18, 0.4]].forEach(function (q) { var b = new T3.Mesh(new T3.BoxGeometry(q[2], q[3], 0.2), bo); b.position.set(p[0] + q[0], p[1] + q[1], p[2] - 0.12); o.scene.add(b); signs.push(b); }); });
    return { day: function (d) { signs.forEach(function (s) { s.material.color.set(s.material.map ? d ? '#ffffff' : '#c3c9e6' : d ? '#6b4322' : '#352a4a'); }); } };
  }
  root.TochiNoriba = { AT: AT, ROBO: ROBO, KROBO: KROBO, EKI: EKI, KUKO: KUKO, NIWA: NIWA, cells: cells, solid: solid, inside: inside, near: near, make: make }; if (typeof module !== 'undefined' && module.exports) module.exports = root.TochiNoriba;
})(typeof window !== 'undefined' ? window : globalThis);
