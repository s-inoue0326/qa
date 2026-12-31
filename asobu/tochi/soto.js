// 町の外の、広い自然の世界：北＝雪の山、西＝森、南＝花の丘、東＝海。門から道を歩いて行ける。計算（地面・木・当たり）と、画面（近い所だけ作る・モンスター・宝箱）
// 決まり：世界は この式だけで決まる（だれの端末でも同じ形。記録には入れない）ので、いっしょに歩く遊びでも、場所は { x, y, z, yaw } だけ送ればそろう。座標は土地と同じ（1マス＝1、土地のまん中が 0,0、北＝-z、地面＝0）
//   負け・時間・なくす物は無い。家や町はこわされない。モンスターは町（±44）に近づかず、走れば にげられる。問題を解いて勝つと、その土地の材料。宝箱は 目じるしの所に1つずつ
(function (root) {
  'use strict';
  var R = 140, TOWN = 38, N = 16, SEA = -0.28;                                    // R＝世界の半分の広さ、TOWN＝町のはし、N＝作る単位、SEA＝水面
  // 目じるし（まわりは平ら）：x,z＝まん中、h＝高さ、r＝平らな所
  var MARK = [
    { k: 'yama', n: '高《たか》い山《やま》', d: '北《きた》', x: 0, z: -96, h: 19, r: 6, c: '#e8f3ff' }, { k: 'mori', n: '深《ふか》い森《もり》', d: '西《にし》', x: -96, z: 0, h: 3, r: 7, c: '#3f9a4a' },
    { k: 'hana', n: '花《はな》の丘《おか》', d: '南《みなみ》', x: 0, z: 96, h: 6, r: 7, c: '#ffb3d1' }, { k: 'umi', n: '海《うみ》', d: '東《ひがし》', x: 101, z: 0, h: 1, r: 7, c: '#f3dc98' }
  ], BY = {}; MARK.forEach(function (m) { BY[m.k] = m; });
  function hash(x, z, s) { var n = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(s | 0, 974634777); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; }
  function ease(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function noise(x, z, w, s) { x /= w; z /= w; var i = Math.floor(x), j = Math.floor(z), u = ease(x - i), v = ease(z - j), a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  // 道ぞいの小さな見どころ（目じるしの建物と同じ作り）：b＝BUILD の名前、t＝道の長さ、s＝道からの ずれ
  var MINI = [];
  [['mori', 'wa', 52, 6], ['mori', 'hiroba', 72, -6], ['yama', 'hatamichi', 50, 6], ['yama', 'koori', 68, -6], ['hana', 'arch', 50, -6], ['hana', 'batake', 76, 6], ['umi', 'yashis', 52, 6], ['umi', 'kaigara', 72, -6]].forEach(function (q) { MINI.push({ k: q[0], b: q[1], t: q[2], s: q[3], h: 0, r: 3 }); });
  // どの土地か。境目は まっすぐにしない
  function biome(x, z) { var a = Math.atan2(z, x) + (noise(x, z, 26, 7) - 0.5) * 0.5, q = Math.round(a / (Math.PI / 2)); return q === 0 ? 'umi' : q === 1 ? 'hana' : q === -1 ? 'yama' : 'mori'; }
  // 門から 目じるしまでの道：まん中からの ずれ
  function wob(t) { return Math.sin((t - TOWN) / 11) * 5 * ease((t - TOWN) / 14) * ease((92 - t) / 14) - 0.5; }
  function road(x, z) { var ns = Math.abs(z) > Math.abs(x), t = Math.abs(ns ? z : x), s = ns ? x : z; return t >= TOWN - 7 && t < 92 && Math.abs(s + 0.5 - wob(t) - 0.5) < 1.6; }
  function raw(x, z) {                                                             // 地面の高さ（小数）
    var r = Math.hypot(x, z), t = Math.max(Math.abs(x), Math.abs(z)), far = ease((t - TOWN - 2) / 16), a = Math.atan2(z, x), near = function (c) { return Math.max(0, Math.cos(a - c)); }, h = 0;
    h += far * (noise(x, z, 22, 1) * 4.5 - 0.6) * (1 - 0.75 * ease((near(0) - 0.72) / 0.2));
    var m = Math.hypot(x, z + 96), top = 19 * Math.pow(Math.max(0, 1 - m / 56), 0.95); h = Math.max(h, top + (top > 0.5 ? (noise(x, z, 9, 3) - 0.5) * 2.2 * ease(m / 14) : 0) + h * 0.35);                 // 雪の山
    var o = Math.hypot(x, z - 96), hill = 6.4 * Math.pow(Math.max(0, 1 - o / 44), 0.8); h = Math.max(h, hill);                                                              // 花の丘
    var river = Math.abs(z - 62 - Math.sin(x / 17) * 6); if (z > 40 && Math.abs(x) < 118) h = h * ease((river - 2) / 6) - 1.6 * (1 - ease((river - 1.2) / 1.6));        // 花の丘の手前の小川（歩いてわたれる）
    var sea = Math.max(ease((x - 78 - (noise(x, z, 18, 5) - 0.5) * 14) / 14) * (near(0) > 0.6 ? 1 : 0), ease((r - 126 - (noise(x, z, 16, 6) - 0.5) * 12) / 8), ease((t - 115 - (noise(x, z, 16, 6) - 0.5) * 6) / 10)); h = h * (1 - sea) - 1.6 * sea; return h;   // 3つ目：陸が 世界のはしまで とどかないように（とどくと、はしの かべで止まる）
  }
  MINI.forEach(function (m) { var a = Math.floor(wob(m.t) + 0.5) + m.s, d = m.k === 'mori' || m.k === 'yama' ? -m.t : m.t; if (m.k === 'yama' || m.k === 'hana') { m.x = a; m.z = d; } else { m.x = d; m.z = a; } });
  // 道の高さ：道のまん中の高さに、横の3マスを そろえる
  function path(x, z) { var ns = Math.abs(z) > Math.abs(x), t = ns ? z : x, w = wob(Math.abs(t)) + 0.5, h = Math.abs(t + 0.5) < TOWN + 1 ? 0 : raw(ns ? w : t + 0.5, ns ? t + 0.5 : w); return Math.max(h, 0); }
  var H = null, S1 = R * 2;
  function build() {
    H = new Int8Array(S1 * S1); for (var z = -R; z < R; z++) for (var x = -R; x < R; x++) {
      var t = Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)), h = t < TOWN + 1 ? 0 : raw(x + 0.5, z + 0.5);
      MINI.concat(MARK).forEach(function (m) { var d = Math.hypot(x + 0.5 - m.x, z + 0.5 - m.z); if (m.t && !m.h) { m.h = Math.max(1, Math.round(path(m.x, m.z))); } if (d < m.r + 5) h += (m.h - h) * ease((m.r + 5 - d) / 5); });
      if (t < 92 && road(x, z)) h = path(x, z); var ax = x + 0.5; if (ax > 60 && ax < 96 && Math.abs(z + 0.5) < 9) h = Math.max(h, 0.6 * ease((7 - Math.abs(z + 0.5 - wob(ax) - 0.5)) / 5) + h * 0.4);                 // 海の道（砂の道で 灯台の島へ）
      H[(z + R) * S1 + x + R] = Math.max(-1, Math.min(30, Math.round(h)));
    }
    if (root.TochiUmi) root.TochiUmi.dig(H, R, noise, ease);                       // 外の海を深くする（umi.js が読めた時だけ。泳げないのに深いと 出られない）
  }
  function top(x, z) { if (!H) build(); return x < -R || z < -R || x >= R || z >= R ? -1 : H[(z + R) * S1 + x + R]; }
  // 木・岩・花。5マスごとに1つまで。{ x, z, y, t: 種類, s: 大きさ }
  var T0 = {};
  function thing(i, j) {
    var k = i + ',' + j; if (k in T0) return T0[k]; var x = i * 5 + Math.floor(hash(i, j, 11) * 4), z = j * 5 + Math.floor(hash(i, j, 12) * 4), t = Math.max(Math.abs(x), Math.abs(z)), h = top(x, z), v = hash(i, j, 13), w = hash(i, j, 14), b = biome(x, z), o = null;
    if (t > TOWN + 3 && t < R - 4 && h >= 0 && !(root.TochiNoriba && root.TochiNoriba.inside(x, z)) && !road(x, z) && !road(x + 1, z) && !road(x - 1, z) && !road(x, z + 1) && !road(x, z - 1) && !MINI.concat(MARK).some(function (m) { return Math.hypot(x - m.x, z - m.z) < m.r + 1.5; })) {
      var K = b === 'mori' ? (v < 0.56 ? 'ki' : v < 0.66 ? 'iwa' : v < 0.95 ? 'kusa' : '') : b === 'yama' ? (v < (h > 12 ? 0.12 : 0.42) ? 'matsu' : v < 0.56 ? 'iwa' : '') : b === 'umi' ? (v < 0.16 ? 'yashi' : v < 0.24 ? 'iwa' : '') : v < 0.12 ? 'ki' : v < 0.8 ? 'hana' : ''; if (K === 'iwa' && [top(x + 1, z), top(x - 1, z), top(x, z + 1), top(x, z - 1)].some(function (q) { return q > h; })) K = ''; if (K) o = { x: x, z: z, y: h, t: K, s: 0.85 + w * 0.5, w: w };
    }
    return T0[k] = o;
  }
  // 目じるしの建物と宝箱（土地と同じブロック）。put(x,y,z,名前,向き)、まん中が 0,0、手前（町のほう）が +z。chest＝宝箱の場所
  var CHEST = [2, 0, 4], BUILD = {
    wa: function (p) { [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 2], [-2, 1], [2, -1], [-1, -2]].forEach(function (q) { p(q[0], 0, q[1], 'kinoko'); }); p(0, 0, 0, 'lamp'); },
    hiroba: function (p) { p(0, 0, 0, 'maruta'); [[2, 0], [-2, 0], [0, 2], [0, -2]].forEach(function (q) { p(q[0], 0, q[1], 'kirikabu'); }); },
    hatamichi: function (p) { p(-2, 0, 0, 'hata'); p(0, 0, 0, 'hata'); p(2, 0, 0, 'hata'); },
    koori: function (p) { [[0, 0, 4], [1, 0, 2], [-1, 1, 3], [0, -2, 2], [2, 2, 1]].forEach(function (q) { for (var y = 0; y < q[2]; y++) p(q[0], y, q[1], 'kori'); }); p(-2, 0, -1, 'yukidaruma'); },
    arch: function (p) { p(-2, 0, 0, 'hanawa'); p(0, 0, 0, 'hanawa'); p(2, 0, 0, 'hanawa'); },
    batake: function (p) { for (var i = -2; i < 3; i++) for (var j = -2; j < 3; j += 2) p(i, 0, j, 'himawari'); },
    yashis: function (p) { p(-1, 0, 0, 'yashi'); p(2, 0, 1, 'yashi'); p(0, 0, -2, 'yashi'); },
    kaigara: function (p) { p(0, 0, 0, 'kai'); p(2, 0, 1, 'kai'); p(-2, 0, -1, 'kai'); p(0, 0, 2, 'kai'); },
    yama: function (p) { for (var i = -3; i < 4; i++) for (var j = -3; j < 4; j++) { var a = Math.max(Math.abs(i), Math.abs(j)); if (a === 3 && (i + j) % 2 === 0) p(i, 0, j, 'kori'); } p(0, 0, 0, 'ishi'); p(0, 1, 0, 'hata'); p(-2, 0, -1, 'yukidaruma'); p(2, 0, -1, 'yukidaruma'); },
    mori: function (p) { var x, y, z; for (y = 0; y < 8; y++) for (x = -1; x < 2; x++) for (z = -2; z < 1; z++) if (!(x === 0 && z >= -1 && y < 2)) p(x, y, z, 'maruta'); for (y = 6; y < 11; y++) for (x = -5; x < 6; x++) for (z = -6; z < 5; z++) { var d = Math.hypot(x, z + 1, (y - 7.6) * 1.5); if (d < 5.3 && d > 3.7) p(x, y, z, 'ha'); } p(0, 0, -1, 'lamp'); p(-3, 0, 2, 'kirikabu'); p(3, 0, 2, 'kirikabu'); p(-4, 0, -1, 'kinoko'); p(4, 0, 0, 'kinoko'); },
    hana: function (p) { for (var i = -4; i < 5; i++) for (var j = -4; j < 5; j++) { var a = Math.max(Math.abs(i), Math.abs(j)); if (a === 4 && Math.abs(i) > 1 && Math.abs(j) > 1) p(i, 0, j, (i + j) % 2 ? 'himawari' : 'hana'); } p(0, 0, 0, 'funsui'); [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(function (q) { p(q[0], 0, q[1], 'hashira'); }); p(0, 0, 3, 'hanawa'); },
    umi: function (p) { var x, y, z, a, b;                                       // 灯台。中は naka.js の へや、上（y＝11 の床）は 本当に歩ける
      for (y = 0; y < 10; y++) for (x = -2; x < 3; x++) for (z = -4; z < 1; z++) { a = Math.abs(x); b = Math.abs(z + 2); if (a < 2 && b < 2 || a + b > 3) continue; if (x === 0 && z === 0 && y < 2) continue; p(x, y, z, y === 4 && (a === 0 || b === 0) ? 'glass' : (y >> 1) % 2 ? 'c_aka' : 'shiro'); }
      p(0, 0, 0, 'door'); p(-1, 0, 1, 'ueki'); p(1, 0, 1, 'ueki'); for (x = -3; x < 4; x++) for (z = -5; z < 2; z++) p(x, 9, z, 'shiro'); for (x = -4; x < 5; x++) for (z = -6; z < 3; z++) { a = Math.max(Math.abs(x), Math.abs(z + 2)); p(x, 10, z, a === 4 ? 'c_aka' : 'shiro'); if (a === 4) p(x, 11, z, 'saku', Math.abs(x) === 4 && Math.abs(z + 2) < 4 ? 1 : 0); }
      for (x = -1; x < 2; x++) for (z = -3; z < 0; z++) { a = Math.abs(x) + Math.abs(z + 2); p(x, 11, z, 'c_aka'); if (a === 2) p(x, 12, z, 'c_aka'); else p(x, 12, z, a ? 'glass' : 'hikaru'); if (a === 2) p(x, 13, z, 'c_aka'); else p(x, 13, z, a ? 'glass' : 'hikaru'); p(x, 14, z, 'c_aka'); } p(0, 15, -2, 'c_aka');
      p(-5, 0, 2, 'yashi'); p(5, 0, -1, 'yashi'); p(3, 0, 4, 'kai'); }
  };
  // 世界のつながり（../js/tsunagari.js、見本）：東の道の わきに 若い世界樹
  var KI = { k: 'umi', b: 'sekaiju', x: 48, z: -14, h: 0, r: 4 }; BUILD.sekaiju = function (p) { root.Tsuna.tree(p); };
  var ALL = MARK.concat(MINI), SPIN = { yama: 0, mori: 1, hana: 2, umi: 3 }, CM = {};                       // 町のほうを向ける
  function spin(k, x, z) { for (var i = 0; i < SPIN[k]; i++) { var t = x; x = z; z = -t; } return [x, z]; }
  function cells(C, k, b0) {
    var K = b0 || k; if (CM[K]) return CM[K]; var o = {}; BUILD[K](function (x, y, z, n, t) { var b = C.KEY[n], q = spin(k, x, z), v = (t || 0) + SPIN[k] & 3; o[q[0] + ',' + y + ',' + q[1]] = b.id * 4 + (b.s ? v : 0); if (b.tall) o[q[0] + ',' + (y + 1) + ',' + q[1]] = C.FILL * 4 + (b.pass ? 1 : 0); });
    return CM[K] = o;
  }
  // 灯台の宝箱は 2階のへやの中（naka.js の todai2 の x）。IN＝へやの場所（世界のずっと東）
  var IN = 1000, BOX = root.TochiNaka ? { umi: [IN + 68, 0, 2] } : {};
  // 灯台のドアの前・屋上（どちらも 町のほうへ回した後の、本当の場所）
  function tower() { var m = BY.umi, at = function (x, z) { var q = spin('umi', x, z); return [m.x + q[0] + 0.5, m.z + q[1] + 0.5]; }, d = at(0, 0), f = at(0, 1), s = at(3, -1.4), h = at(-2.6, 0.6); return { door: { k: 'todai1', x: d[0], y: m.h, z: d[1], dx: Math.round(f[0] - d[0]), dz: Math.round(f[1] - d[1]) }, top: { at: [s[0], m.h + 11, s[1]], yaw: SPIN.umi * Math.PI / 2, hatch: h, c: at(0, -2), y: m.h + 11 } }; }
  function chestAt(k) { if (BOX[k]) return { x: BOX[k][0], y: BOX[k][1], z: BOX[k][2] }; var m = BY[k], q = spin(k, CHEST[0], CHEST[2]); return { x: m.x + q[0], y: m.h, z: m.z + q[1] }; }
  // うまっているか。see＝カメラが見る時（木と建物は通す。灯台は、前をふさぐ間だけ うすく見せる）
  function solid(C, x, y, z, see) {
    if (x > IN - 100 && root.TochiNaka) return see ? false : root.TochiNaka.solid(x, y, z); if (x < -R || z < -R || x >= R || z >= R) return y < 24 && !see; if (y < top(x, z)) return true; if (see) return false; if (y < 0 && root.TochiUmi && root.TochiUmi.solid(C, top, x, y, z)) return true;
    var i = Math.floor(x / 5), j = Math.floor(z / 5), t = thing(i, j); if (t && t.x === x && t.z === z && (t.t === 'iwa' ? y < t.y + 1 : t.t !== 'hana' && t.t !== 'kusa' && y < t.y + 3)) return true;
    for (i = 0; i < ALL.length; i++) { var m = ALL[i], a = x - m.x, b = z - m.z; if (Math.abs(a) > 7 || Math.abs(b) > 7) continue; var v = cells(C, m.k, m.b)[a + ',' + (y - m.h) + ',' + b], c = m.b ? null : chestAt(m.k); if (c && x === c.x && z === c.z && y === c.y) return true; if (v != null) return v >> 2 === C.FILL ? !(v & 1) : !C.BY[v >> 2].pass; }
    return false;
  }

  // モンスターが番をする所：道ぞい（どの土地も同じ長さの所に4つずつ、道の左右）と、宝箱の前。平らで木の無い所だけ。gx,gy,gz＝材料のある所
  var HP = 4, AT = [47, 58, 70, 82], SP = null;
  function spots(C) {
    if (SP) return SP; SP = []; if (!H) build();
    function flat(x, z) { var h = top(x, z), i, j; if (h < 0) return false; for (i = -1; i < 2; i++) for (j = -1; j < 2; j++) if (top(x + i, z + j) !== h || road(x + i, z + j) || solid(C, x + i, h, z + j) || solid(C, x + i, h + 1, z + j)) return false; return true; }
    MARK.forEach(function (m, n) {
      var ns = m.k === 'yama' || m.k === 'hana', g = m.k === 'yama' || m.k === 'mori' ? -1 : 1;
      AT.forEach(function (t, i) { for (var k = 0, d; k < 60; k++) { d = (4 + (k >> 2)) * ((k + i) & 1 ? 1 : -1); var a = t + (k >> 1 & 1) * 2, w = Math.floor(wob(a) + 0.5) + d, x = ns ? w : g * a, z = ns ? g * a : w; if (biome(x, z) !== m.k || Math.max(Math.abs(x), Math.abs(z)) < TOWN + 6 || !flat(x, z) || SP.some(function (q) { return Math.hypot(q.x - x, q.z - z) < 8; })) continue; var e = d > 0 ? -2 : 2, fx = ns ? x + e : x, fz = ns ? z : z + e; if (solid(C, fx, top(fx, fz), fz) || Math.abs(top(fx, fz) - top(x, z)) > 1) { fx = x; fz = z; } SP.push({ b: m.k, i: n * 5 + i, x: fx + 0.5, y: top(fx, fz), z: fz + 0.5, gx: x + 0.5, gy: top(x, z), gz: z + 0.5 }); break; } });
      var q = spin(m.k, CHEST[0] - 1, CHEST[2] + 2); if (BOX[m.k]) return SP.push({ b: m.k, i: n * 5 + 4, chest: m.k, x: BOX[m.k][0] + 0.5, y: 0, z: BOX[m.k][2] + 2.5 }); SP.push({ b: m.k, i: n * 5 + 4, chest: m.k, x: m.x + q[0] + 0.5, y: top(m.x + q[0], m.z + q[1]), z: m.z + q[1] + 0.5 });
    }); return SP;
  }

  // ---- 画面。o＝{ T3, scene, V, C, opt: opt.soto, still, small, snd, msg, pics, say }。player() は歩いている人（いなければ null） ----
  function run(o) {
    var T3 = o.T3, K = o.V.kit, C = o.C, opt = o.opt, S = {}, chunk = {}, day = true, tipT = 0, here = '', far = new T3.Group(), WET = [], TR = K.mat({}, true), FAR = K.mat({ polygonOffset: true, polygonOffsetFactor: 3, polygonOffsetUnits: 12 }), W1 = [1, 1, 1, 1], W0 = [0, 0, 0, 0], items = [], seen = {}, WAIT = 0; if (!H) build(); o.scene.add(far);
    var DK = {}; function rgb(h) { return K.rgb(h); }
    var GR = { mori: rgb('#b9dcae'), hana: rgb('#fbffd8'), yama: rgb('#e6f2e6'), umi: rgb('#ffffff') }, ONE = [1, 1, 1];
    function skin(x, z, h) {                                                     // 上の面の もよう・色、よこの もよう
      if (h < -1) return [10, DK[-h] = DK[-h] || rgb(h < -6 ? '#b9c4b4' : h < -3 ? '#cbc9a6' : '#d6c998'), 10]; if (h < 0) return [10, rgb('#d8c48a'), 10]; if (road(x, z)) return h === 0 && raw(x + 0.5, z + 0.5) < -0.5 ? [7, ONE, 7] : h > 12 ? [16, ONE, 5] : [16, rgb('#fff3dc'), biome(x, z) === 'yama' ? 5 : biome(x, z) === 'umi' ? 10 : 4]; var b = biome(x, z); if (h > 11) return [1, rgb('#ffffff'), h > 14 ? 1 : 5]; if (b === 'yama' && h > 7) return [1, rgb('#eef4fb'), 5]; if (b === 'yama' && h > 3) return [5, rgb('#e9f0f6'), 5]; if (b === 'umi' && Math.max(Math.abs(x), Math.abs(z)) > 52 || (top(x + 2, z) < 0 || top(x - 2, z) < 0 || top(x, z + 2) < 0 || top(x, z - 2) < 0)) return [10, ONE, 10]; return [2, GR[b], 4];
    }
    function box(out, a, c, t) { var k = rgb(c); K.F.forEach(function (d, f) { if (f === 1) return; out.face(d.v.map(function (v) { return [v[0] ? a[3] : a[0], v[1] ? a[4] : a[1], v[2] ? a[5] : a[2]]; }), t == null ? 1 : t, k, [d.l, d.l, d.l, d.l], W0); }); }
    function mid(o, t) { o.tc = o.tc || []; while (o.tc.length < o.p.length) o.tc.push(t.x + 0.5, t.z + 0.5, 1); }   // 木のまん中（view.js が、前をふさぐ木を消すのに使う）
    function trees(o) { var g = K.geo(o); g.setAttribute('tc', new T3.Float32BufferAttribute(o.tc, 3)); return g; }
    var PET = ['#ff7fb0', '#ffd93b', '#ffffff', '#c79bff', '#ff9b54'];
    function plant(out, t) {
      var x = t.x + 0.5, y = t.y, z = t.z + 0.5, s = t.s, b = function (w, y0, y1, c) { box(out, [x - w, y + y0, z - w, x + w, y + y1, z + w], c); };
      if (t.t === 'ki') { b(0.4, 0, 3.4, '#8f5a30'); b(1.7 * s, 3.2, 3.2 + 1.9 * s, t.w < 0.5 ? '#3f9a4a' : '#4aa843'); b(1.1 * s, 3.2 + 1.9 * s, 3.2 + 3.1 * s, t.w < 0.5 ? '#52ad57' : '#5dbb50'); }
      else if (t.t === 'matsu') { var sn = y > 4; b(0.35, 0, 2.9, '#7d4f2b'); b(1.6 * s, 2.8, 3.9, sn ? '#e4f0fa' : '#2f7d58'); b(1.15 * s, 3.9, 5, sn ? '#f4faff' : '#378b62'); b(0.65 * s, 5, 6.2, sn ? '#ffffff' : '#429a6d'); }
      else if (t.t === 'yashi') { b(0.28, 0, 4.2, '#b98650'); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { box(out, [x + (d[0] < 0 ? -2.1 : d[0] ? 0.1 : -0.4), y + 4, z + (d[1] < 0 ? -2.1 : d[1] ? 0.1 : -0.4), x + (d[0] > 0 ? 2.1 : d[0] ? -0.1 : 0.4), y + 4.35, z + (d[1] > 0 ? 2.1 : d[1] ? -0.1 : 0.4)], '#4fb351'); }); b(0.55, 4.1, 4.7, '#67c763'); }
      else if (t.t === 'iwa') { b(0.5 + 0.25 * s, 0, 0.98, '#a2a8b6'); box(out, [x - 0.2, y, z - 1.1 * s, x + 1 * s, y + 0.5, z + 0.1], '#b9bfcb'); }
      else for (var i = 0; i < (t.t === 'kusa' ? 3 : 5); i++) { var u = x + (hash(t.x, t.z, 20 + i) - 0.5) * 3.6, v = z + (hash(t.x, t.z, 40 + i) - 0.5) * 3.6, g = top(Math.floor(u), Math.floor(v)); if (g < 0 || road(Math.floor(u), Math.floor(v))) continue; var q = 0.35 + hash(t.x, t.z, 60 + i) * 0.35; box(out, [u - 0.06, g, v - 0.06, u + 0.06, g + q, v + 0.06], '#4aa843'); if (t.t === 'hana') box(out, [u - 0.2, g + q, v - 0.2, u + 0.2, g + q + 0.2, v + 0.2], PET[Math.floor(hash(t.x, t.z, 80 + i) * 5)]); else box(out, [u - 0.16, g, v - 0.16, u + 0.16, g + q, v + 0.16], '#5dbb50'); }
    }
    function make(cx, cz) {                                                      // 16×16 を1つのメッシュに
      var out = new K.Out(), wa = new K.Out(), tr = new K.Out(), x, z, x0 = cx * N, z0 = cz * N; for (z = z0; z < z0 + N; z++) for (x = x0; x < x0 + N; x++) {
        if (x < -R || z < -R || x >= R || z >= R || Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)) < TOWN && !road(x, z)) continue; var h = top(x, z), q = skin(x, z, h), up = [top(x + 1, z), top(x, z + 1), top(x + 1, z + 1), top(x - 1, z), top(x - 1, z + 1), top(x, z - 1), top(x + 1, z - 1), top(x - 1, z - 1)].map(function (v) { return v > h ? 1 : 0; }), ao = function (a, b, c) { return 1 - 0.1 * (a + b + c); }, y = Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)) < TOWN ? 0.03 : h;
        out.face([[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y, z], [x, y, z]], q[0], q[1], [ao(up[3], up[1], up[4]), ao(up[0], up[1], up[2]), ao(up[0], up[5], up[6]), ao(up[3], up[5], up[7])], W0); if (h < 0) wa.face([[x, SEA, z + 1], [x + 1, SEA, z + 1], [x + 1, SEA, z], [x, SEA, z]], 17, ONE, W1, W0); if (h < -2 && root.TochiUmi) root.TochiUmi.plant(out, box, hash, x, z, h);
        [[2, 0, 1], [3, 0, -1], [4, 1, 0], [5, -1, 0]].forEach(function (d) { var g = top(x + d[1], z + d[2]), F = K.F[d[0]]; for (var k = h - 1; k >= g; k--) out.face(F.v.map(function (v) { return [x + v[0], k + v[1], z + v[2]]; }), k === h - 1 && q[2] === 4 ? 3 : q[2], q[2] === 10 ? q[1] : ONE, [F.l, F.l, F.l, F.l], W0); });
      }
      for (z = Math.floor(z0 / 5) - 1; z <= Math.floor((z0 + N) / 5); z++) for (x = Math.floor(x0 / 5) - 1; x <= Math.floor((x0 + N) / 5); x++) { var t = thing(x, z); if (t && t.x >= x0 && t.x < x0 + N && t.z >= z0 && t.z < z0 + N) { plant(t.t === 'hana' || t.t === 'kusa' || t.t === 'iwa' ? out : tr, t); mid(tr, t); } }
      var g = new T3.Group(); if (tr.i.length) g.add(new T3.Mesh(trees(tr), TR)); if (out.i.length) g.add(new T3.Mesh(K.geo(out), K.M)); if (wa.i.length) { var m = new T3.Mesh(K.geo(wa), K.G); m.renderOrder = 1; g.add(m); } g.tris = (tr.i.length + out.i.length + wa.i.length) / 3; o.scene.add(g); return g;
    }
    function free(g) { if (g.parent) g.parent.remove(g); g.children.forEach(function (m) { m.geometry.dispose(); }); }
    // 遠くの景色：4マスごとの あらい形を、はじめに1回だけ作る。近い所は その上に細かい形がかぶさる
    (function () {
      var q = 4, L = 70, low = function (x, z) { var a = 99, i, j; if (x < -R || z < -R || x >= R || z >= R) return -2; for (i = 0; i < q; i++) for (j = 0; j < q; j++) a = Math.min(a, top(x + i, z + j)); return a < 0 ? -1.3 : a - 0.45; };
      for (var sx = -R; sx < R; sx += L) for (var sz = -R; sz < R; sz += L) {
        var out = new K.Out(), wet = new K.Out(), wood = new K.Out(), x, z; for (z = sz; z < sz + L; z += q) for (x = sx; x < sx + L; x += q) { if (Math.max(Math.abs(x + 2), Math.abs(z + 2)) < TOWN + 1) continue; var h = low(x, z), k = h < -1 ? [0, rgb('#3f9fe6'), 0] : skin(x + 2, z + 2, top(x + 2, z + 2)), X = Math.min(x + q, R), Z = Math.min(z + q, R); if (k[0] === 16) k = [2, GR[biome(x, z)], 4]; (h < -1 ? wet : out).face([[x, h, Z], [X, h, Z], [X, h, z], [x, h, z]], k[0], k[1], W1, W0);
          [[2, 0, q], [3, 0, -q], [4, q, 0], [5, -q, 0]].forEach(function (d) { var g = low(x + d[1], z + d[2]), F = K.F[d[0]]; if (g < h) out.face(F.v.map(function (v) { return [v[0] ? X : x, v[1] ? h : g, v[2] ? Z : z]; }), k[2] === 4 ? 3 : k[2], k[2] === 4 || k[2] === 5 ? ONE : k[1], [F.l, F.l, F.l, F.l], W0); }); }
        for (z = Math.ceil(sz / 5); z < (sz + L) / 5; z++) for (x = Math.ceil(sx / 5); x < (sx + L) / 5; x++) { var t = thing(x, z); if (!t || t.t === 'hana' || t.t === 'kusa' || t.t === 'iwa') continue; var w = t.t === 'ki' ? 1.5 * t.s : 1 * t.s, y0 = t.t === 'ki' ? 3.3 : t.t === 'matsu' ? 2.9 : 4.05, y1 = t.t === 'ki' ? 3.1 + 2.6 * t.s : t.t === 'matsu' ? 5.6 : 4.3; box(wood, [t.x + 0.5 - w, t.y + y0, t.z + 0.5 - w, t.x + 0.5 + w, t.y + y1, t.z + 0.5 + w], t.t === 'matsu' ? (t.y > 4 ? '#eef6ff' : '#378b62') : '#46a14a'); mid(wood, t); }
        if (out.i.length) far.add(new T3.Mesh(K.geo(out), FAR)); if (wet.i.length) { var wm = new T3.Mesh(K.geo(wet), FAR); far.add(wm); WET.push(wm); } if (wood.i.length) far.add(new T3.Mesh(trees(wood), TR));
      }
    })();
    var seaM = new T3.MeshBasicMaterial({ color: '#3f9fe6' }); [[R - 4, -1.32], [R * Math.SQRT2, SEA]].forEach(function (q, i) { if (i && !root.TochiUmi) return; var sea = new T3.Mesh(new T3.RingGeometry(q[0], 420, 4, 1, Math.PI / 4), seaM); sea.geometry.rotateX(-Math.PI / 2); sea.position.y = q[1]; far.add(sea); WET.push(sea); }); S.wet = WET;   // 2枚目＝世界の外の水面。近くの水面と同じ高さ（1枚目だけだと、はしに砂の道が見える）
    // 灯台：下（かべ）と 上（明かりの へや）を分けて作り、カメラと主人公の間に入る間は うすく見せる（かべを ななめに切らない）
    var GHOST = K.mat({ transparent: true, opacity: 0.2, depthWrite: false }), TW = [];
    function hide(cam, q) {
      TW.forEach(function (t) { var a = [cam.x, cam.y, cam.z], d = [q.x - a[0], q.y + 1 - a[1], q.z - a[2]], u = 0, v = 1; for (var i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-6) { if (a[i] < t.lo[i] || a[i] > t.hi[i]) u = 2; continue; } var s = (t.lo[i] - a[i]) / d[i], e = (t.hi[i] - a[i]) / d[i]; u = Math.max(u, Math.min(s, e)); v = Math.min(v, Math.max(s, e)); } var on = u < v; if (on !== t.on) { t.on = on; t.g.children.forEach(function (m, i) { m.material = on ? GHOST : i ? K.G : K.M; }); } });
    }
    MARK.forEach(function (m) {
      if (m.k === 'umi') { var all = cells(C, 'umi'), a = {}, b = {}, c = tower().top.c, r = [[0, 9, 2.7], [11, 16, 1.7]]; Object.keys(all).forEach(function (k) { var p = k.split(',').map(Number); (p[1] > 10 && Math.abs(p[0] + m.x + 0.5 - c[0]) < 2 && Math.abs(p[2] + m.z + 0.5 - c[1]) < 2 ? b : a)[k] = all[k]; }); [a, b].forEach(function (l, i) { var g = o.V.lot(l), w = r[i][2]; g.position.set(m.x, m.h, m.z); o.scene.add(g); TW.push({ g: g, on: false, lo: [c[0] - w, m.h + r[i][0], c[1] - w], hi: [c[0] + w, m.h + r[i][1], c[1] + w] }); }); chest(m); return sign(m); }
      var g = o.V.lot(cells(C, m.k)); g.position.set(m.x, m.h, m.z); o.scene.add(g); chest(m); sign(m); });
    MINI.forEach(function (m) { var g = o.V.lot(cells(C, m.k, m.b)); g.position.set(m.x, m.h, m.z); o.scene.add(g); });
    var TS = null; if (root.Tsuna && root.Tsuna.on && root.Tsuna.s) (function (Z) {
      TS = {}; if (Z.has('ki')) { KI.h = top(KI.x, KI.z); if (ALL.indexOf(KI) < 0) ALL.push(KI); var g = o.V.lot(cells(C, 'umi', 'sekaiju')); g.position.set(KI.x, KI.h, KI.z); o.scene.add(g); }
      if (Z.niji()) { TS.n = Z.rainbow(T3, Z.niji(), 5.4); TS.n.position.set(44, top(44, 0), 0); TS.n.rotation.y = -Math.PI / 2; o.scene.add(TS.n); } TS.h = Z.hito(T3, 'ie', 2.5); TS.x = 40.5; TS.z = 5.5; TS.h.position.set(TS.x, top(40, 5), TS.z); o.scene.add(TS.h);
    })(root.Tsuna);
    S.tabi = function (q) { return !!TS && Math.hypot(q.x - TS.x, q.z - TS.z) < 2.6; };
    // ---- 宝箱：近づくと まん中にボタンが出る（tochi.js の beside が S.near を見る） ----
    function chest(m) { var c = chestAt(m.k), g = o.V.item(C.KEY.takara.id), s = new T3.Sprite(new T3.SpriteMaterial({ map: spark(), transparent: true, depthWrite: false })); g.scale.setScalar(1.25); g.position.set(c.x + 0.5, c.y + 0.62, c.z + 0.5); g.rotation.y = BOX[m.k] ? 0 : SPIN[m.k] * Math.PI / 2; o.scene.add(g); s.scale.set(1.6, 1.6, 1); s.position.set(c.x + 0.5, c.y + 2.6, c.z + 0.5); o.scene.add(s); var e = new T3.Group(), bx = function (w, h, d, x, y, z, k, r) { var a = new T3.Mesh(new T3.BoxGeometry(w, h, d), new T3.MeshBasicMaterial({ color: k })); a.position.set(x, y, z); a.rotation.x = r || 0; e.add(a); }; bx(1, 0.55, 0.8, 0, 0.28, 0, '#a5642c'); bx(1.04, 0.1, 0.84, 0, 0.5, 0, '#e0a63a'); bx(0.84, 0.02, 0.64, 0, 0.56, 0, '#3a2413'); bx(1, 0.14, 0.8, 0, 0.92, -0.52, '#b87235', 1.35); e.position.set(c.x + 0.5, c.y, c.z + 0.5); e.rotation.y = g.rotation.y; o.scene.add(e);
      var p = new T3.Mesh(new T3.CylinderGeometry(0.7, 0.7, 60, 10, 1, true), new T3.MeshBasicMaterial({ color: '#ffe98a', transparent: true, opacity: 0.32, depthWrite: false, side: T3.DoubleSide })); if (BOX[m.k]) { var tw = tower().top.c; p.position.set(tw[0], m.h + 46, tw[1]); } else p.position.set(c.x + 0.5, c.y + 31, c.z + 0.5); o.scene.add(p); items.push({ k: m.k, c: c, s: s, g: g, e: e, p: p }); }
    function spark() { if (spark.t) return spark.t; var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 96; x.translate(48, 48); x.fillStyle = '#ffe36e'; x.strokeStyle = '#b8741a'; x.lineWidth = 4; x.beginPath(); for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, r = i % 2 ? 12 : 40; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); spark.t = new T3.CanvasTexture(c); spark.t.colorSpace = T3.SRGBColorSpace; return spark.t; }
    // 町の出口の立て札：その先でもらえる物の絵（字が読めなくても分かる）
    function sign(m) { var g = opt.gift && opt.gift[m.k]; if (!g || !C.KEY[g]) return; var c = document.createElement('canvas'), x = c.getContext('2d'), u = { yama: [3, -35], mori: [-35, 3], hana: [3, 35], umi: [35, 3] }[m.k]; c.width = c.height = 128; x.fillStyle = '#c98a4b'; x.fillRect(56, 84, 16, 44); x.fillStyle = m.c; x.strokeStyle = '#4a2f1a'; x.lineWidth = 7; x.fillRect(8, 6, 112, 84); x.strokeRect(8, 6, 112, 84); x.drawImage(o.pics[C.KEY[g].id], 6, 12, 70, 70); x.fillStyle = '#fff'; x.lineWidth = 5; x.beginPath(); [[96, 18], [114, 44], [104, 44], [104, 76], [88, 76], [88, 44], [78, 44]].forEach(function (p) { x.lineTo(p[0], p[1]); }); x.closePath(); x.stroke(); x.fill(); var t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; var s = new T3.Sprite(new T3.SpriteMaterial({ map: t, transparent: true, alphaTest: 0.3 })); s.center.set(0.5, 0); s.scale.set(2.3, 2.3, 1); s.position.set(u[0], 0, u[1]); o.scene.add(s); items.push({ sign: 1, s: s }); }
    S.near = function (q) { for (var i = 0; i < items.length; i++) { var t = items[i]; if (!t.sign && !S.guard(t.k) && opt.open && opt.has(t.k) && Math.hypot(q.x - t.c.x - 0.5, q.z - t.c.z - 0.5) < 2.3 && Math.abs(q.y - t.c.y) < 2) return t; } return null; };

    // ---- モンスター：道のそばの材料（きのこ・水晶など）と 宝箱を まもっている（本人 12-28「そのままだと戦わずに逃げて勉強にならない」）----
    //  触れても 何も起きない。「たたく」で近くをたたくと 問題が1つ（tochi.js の fight）。答えるたびに体力がへり、0 で材料をくれる。はなれるのは自由だが、相手も材料もそのまま。主人公は けがをしない
    var tex = {}; function art(f, go) { var t = tex[f.id]; if (t) return t.ok ? go(t) : t.l.push(go); t = tex[f.id] = { l: [go] }; var i = new Image(); i.onload = function () { var c = document.createElement('canvas'), m = Math.min(1, 256 / i.height), g; c.width = Math.round(i.width * m); c.height = Math.round(i.height * m); g = c.getContext('2d'); g.drawImage(i, 0, 0, c.width, c.height); t.t = new T3.CanvasTexture(c); t.t.colorSpace = T3.SRGBColorSpace; t.t.w = c.width / c.height; var px = g.getImageData(0, 0, c.width, c.height).data, y = 0, n = 0; for (n = 3; n < px.length; n += 16) if (px[n] > 120) { y = Math.floor(n / 4 / c.width); break; } t.up = 1 - y / c.height; t.ok = 1; t.l.forEach(function (f) { f(t); }); }; i.onerror = function () { delete tex[f.id]; t.l.forEach(function (f) { f(null); }); }; i.src = f.img; }   // up＝絵の中で、頭のてっぺんがある高さ（0〜1）
    function gy(x, z) { return x > IN - 100 ? 0 : top(x, z); }                      // 足もとの高さ。へやの中は 0
    function okay(x, z) { x = Math.floor(x); z = Math.floor(z); if (x > IN - 100) return !solid(C, x, 0, z); return Math.max(Math.abs(x), Math.abs(z)) > TOWN + 4 && Math.abs(x) < R - 6 && Math.abs(z) < R - 6 && top(x, z) >= 0 && !solid(C, x, top(x, z), z); }
    var BACK = 40, SEE = 46, foes = [], SPOT = !opt.fight ? [] : spots(C).map(function (q) { return Object.assign({ wait: 0 }, q); });   // BACK＝たおした後、もう一度出るまでの秒
    var BEAM = new T3.CylinderGeometry(0.35, 0.35, 9, 8, 1, true), BMAT = {}, BAR = [];
    function beam(b) { return BMAT[b] = BMAT[b] || new T3.MeshBasicMaterial({ color: BY[b].c, transparent: true, opacity: 0.4, depthWrite: false, side: T3.DoubleSide }); }
    // 体力の棒。のこりの数ごとに1枚だけ作る
    function bar(n) { if (BAR[n]) return BAR[n]; var c = document.createElement('canvas'), x = c.getContext('2d'), i; c.width = 128; c.height = 36; x.fillStyle = '#2b2340'; x.fillRect(0, 0, 128, 36); for (i = 0; i < HP; i++) { x.fillStyle = i < n ? '#ff5a5f' : '#6d6780'; x.fillRect(6 + i * 118 / HP, 6, 118 / HP - 4, 24); } BAR[n] = new T3.CanvasTexture(c); BAR[n].colorSpace = T3.SRGBColorSpace; return BAR[n]; }
    function birth(p) {
      var l = opt.foes ? opt.foes(p.b) : []; if (!l.length) { p.wait = 5; return; } var f = { p: p, d: l[p.i % l.length], b: p.b, chest: p.chest, x: p.x, z: p.z, y: p.y, hp: p.hp || HP, t: hash(p.i, 3, 5) * 9, a: 0, go: 0, hit: 0, die: 0, kx: 0, kz: 0 }; foes.push(f); p.f = f;
      if (!p.chest) { f.item = o.V.item(C.KEY[opt.gift[p.b]].id); f.item.scale.multiplyScalar(0.95); f.beam = new T3.Mesh(BEAM, beam(p.b)); f.beam.position.set(p.gx, p.gy + 4.5, p.gz); o.scene.add(f.item); o.scene.add(f.beam); }
      art(f.d, function (t) { root.Nakama3d.load(f.d.d3).then(function (d3) { if (f.dead || foes.indexOf(f) < 0) return; if (!t) { f.die = 1; f.p.wait = f.chest ? 1e9 : 60; return; } f.s = root.Nakama3d.make({ T3: T3, data: d3, tx: { idle: t.t, joy: t.t }, tall: (p.chest ? 3 : 2.5) * (d3 ? 0.76 : 1), still: o.still }); f.top = (d3 ? f.s.h : (f.chest ? 3 : 2.5) * t.up) + 0.35; o.scene.add(f.s.o); f.h = new T3.Sprite(new T3.SpriteMaterial({ map: bar(f.hp), transparent: true, depthTest: false })); f.h.scale.set(1.25, 0.35, 1); f.h.visible = false; o.scene.add(f.h); }); });
    }
    function gone(f) { f.dead = 1; f.p.hp = f.die ? 0 : f.hp; if (f.p.f === f) f.p.f = null; if (f.item) { o.scene.remove(f.item); f.item.children.forEach(function (m) { m.geometry.dispose(); }); o.scene.remove(f.beam); } if (f.s) { o.scene.remove(f.s.o); f.s.close(); o.scene.remove(f.h); f.h.material.dispose(); } }
    var EYE = null;   // カメラの場所。主人公の手前に モンスターが立った時だけ、すけさせる
    function before(f, q) { if (!EYE || Math.abs(f.y - q.y) > 2) return false; var ax = q.x - EYE.x, az = q.z - EYE.z, L = ax * ax + az * az || 1, u = ((f.x - EYE.x) * ax + (f.z - EYE.z) * az) / L; return u > 0.05 && u < 0.97 && Math.hypot(EYE.x + ax * u - f.x, EYE.z + az * u - f.z) < 1.3; }
    function live(f, q, dt) {
      f.t += dt; f.hit = Math.max(0, f.hit - dt); var dx = q.x - f.x, dz = q.z - f.z, d = Math.hypot(dx, dz), see = d < 8 && Math.abs(q.y - f.y) < 4, tx = f.p.x, tz = f.p.z, v = 0, leash = f.chest ? 1.4 : 3; if (f.item) { f.item.position.set(f.p.gx, f.p.gy + 0.75 + (o.still ? 0 : Math.sin(f.t * 2) * 0.12), f.p.gz); if (!o.still) f.item.rotation.y = f.t; }
      if (f.die) { f.die += dt; if (f.s) { var u = Math.min(1, f.die / 0.5); f.s.o.scale.setScalar(1); f.s.tick(dt, { x: f.x, y: f.y + (o.still ? 0 : Math.sin(u * Math.PI) * 0.8), z: f.z, floor: f.y, joy: 0 }); f.s.fade(1 - u); } return f.die > 0.55; }
      if (see) { tx = q.x; tz = q.z; if (!f.saw) { f.saw = 1; o.snd('tap'); } v = d > 2.1 ? (o.small ? 1.6 : 2.2) : 0; } else { f.saw = 0; if ((f.go -= dt) < 0) { f.go = 1.4 + Math.random() * 2.2; f.a = Math.random() * 6.3; f.stop = Math.random() < 0.45; } tx = f.p.x + Math.cos(f.a) * leash * 0.7; tz = f.p.z + Math.sin(f.a) * leash * 0.7; v = f.stop ? 0 : 1; }
      if (opt.calm || o.still) v = 0; var ex = tx - f.x, ez = tz - f.z, e = Math.hypot(ex, ez), nx = f.x + f.kx * dt, nz = f.z + f.kz * dt; f.kx *= Math.exp(-dt * 8); f.kz *= Math.exp(-dt * 8); if (v && e > 0.1 && !f.hit) { nx += ex / e * Math.min(e, v * dt); nz += ez / e * Math.min(e, v * dt); }
      var b = Math.hypot(nx - f.p.x, nz - f.p.z); if (b > leash) { nx = f.p.x + (nx - f.p.x) / b * leash; nz = f.p.z + (nz - f.p.z) / b * leash; } if ((nx !== f.x || nz !== f.z) && okay(nx, nz) && Math.abs(gy(Math.floor(nx), Math.floor(nz)) - f.y) < 1.2) { f.x = nx; f.z = nz; } f.y += (gy(Math.floor(f.x), Math.floor(f.z)) - f.y) * Math.min(1, dt * 9);
      if (f.s) { f.s.tick(dt, { x: f.x, y: f.y, z: f.z, floor: f.y, look: [q.x, q.z], joy: 0 }); var op = before(f, q) ? 0.35 : 1; if (f.op == null) f.op = 1; if (f.op !== op) { f.op = Math.abs(f.op - op) < 0.03 ? op : f.op + (op - f.op) * Math.min(1, dt * 8); f.s.fade(f.op); } f.s.tint(f.hit > 0 && !o.still && Math.floor(f.hit * 14) % 2 ? '#ff8a80' : day || f.x > IN - 100 ? '#ffffff' : '#c9cff2'); f.h.visible = d < 11; f.h.position.set(f.x, f.y + f.top, f.z); } return false;
    }
    // たたいた時に当たる相手（いちばん近い1体）。向きは見ない
    S.hit = function (q) { var b = null, bd = 2.9; foes.forEach(function (f) { var d = Math.hypot(f.x - q.x, f.z - q.z); if (f.s && !f.die && d < bd && Math.abs(f.y - q.y) < 2.6) { bd = d; b = f; } }); return b; };
    // 体力を n へらす。0 になったら true（煙になって消え、しばらくしてまた出る）
    S.hurt = function (f, n, q) { var d = Math.hypot(f.x - q.x, f.z - q.z) || 1; f.hp = Math.max(0, f.hp - n); f.hit = 0.5; f.kx = (f.x - q.x) / d * 5; f.kz = (f.z - q.z) / d * 5; if (f.h) f.h.material.map = bar(f.hp); o.V.puff(f.x + C.W / 2 - 0.5, f.y + C.BASE + 0.8, f.z + C.D / 2 - 0.5, '#ffe14d', f.hp ? 6 : 16); if (f.hp) return false; f.die = 0.001; f.p.wait = f.chest ? 1e9 : BACK; return true; };
    // 問題やお知らせが出ている間も、たおれた相手は消し、たたかれた動きは続ける
    S.idle = function (dt, q) { foes = foes.filter(function (f) { if (!f.die && !f.hit || !live(f, q, dt)) return true; gone(f); return false; }); };
    // 宝箱に まだ番をしている相手がいるか
    S.guard = function (k) { return SPOT.some(function (p) { return p.chest === k && !p.won && p.wait <= 0; }); };
    S.HP = HP;
    S.tick = function (dt, q, cam) { EYE = cam || null; if (cam && q) hide(cam, q);                                                   
      var px = q ? q.x : 0, pz = q ? q.z : 0, best = null, bd = 1e9, cx, cz, k, t = Math.max(Math.abs(px), Math.abs(pz)); S.t = (S.t || 0) + dt; items.forEach(function (i) { if (i.sign) return; var on = !!(opt.open && opt.has(i.k)); i.s.visible = i.g.visible = i.p.visible = on; i.e.visible = !on; i.s.material.rotation = o.still ? 0 : Math.sin(S.t * 2) * 0.3; }); if (!q) return null; o.V.eye.value.set(q.x, q.y, q.z);
      var room = px > IN - 100; if (!room && (WAIT -= dt) <= 0) { for (cz = -9; cz < 9; cz++) for (cx = -9; cx < 9; cx++) { var d = Math.hypot(cx * N + 8 - px, cz * N + 8 - pz); k = cx + ',' + cz; if (chunk[k]) { if (d > 78) { free(chunk[k]); delete chunk[k]; } } else if (d < 58 && d < bd && (Math.abs(cx * N + 8) > 26 || Math.abs(cz * N + 8) > 26)) { bd = d; best = [cx, cz, k]; } } if (best) chunk[best[2]] = make(best[0], best[1]); else WAIT = 0.3; }   // 1コマに1つだけ作る
      var out = t > TOWN + 3, b = out ? room ? here : biome(px, pz) : ''; if (b && b !== here && t > TOWN + 8 && !(root.TochiNoriba && (root.TochiNoriba.near({ x: px, z: pz, y: 0 }) || root.TochiNoriba.inside(px, pz)))) { here = b; if (!(S.t < (seen[b] || 0))) o.msg(BY[b].n + 'に 来《き》たよ。', 2600); seen[b] = S.t + 60; } if (!out) here = '';
      foes = foes.filter(function (f) { if (Math.hypot(f.p.x - px, f.p.z - pz) < SEE + 6 && out && !live(f, q, dt)) return true; gone(f); return false; });
      SPOT.forEach(function (p) { if (p.wait > 0) p.wait -= dt; else if (!p.f && out && Math.hypot(p.x - px, p.z - pz) < SEE && (!p.chest || opt.has(p.chest))) birth(p); });
      if (!(S.t < tipT)) { var nf = foes.filter(function (f) { return f.s && !f.die && Math.hypot(f.x - px, f.z - pz) < 6.5; })[0]; if (nf) { tipT = S.t + 75; o.msg((nf.chest ? 'モンスターが 宝箱《たからばこ》を' : 'モンスターが 材料《ざいりょう》を') + ' まもっているよ。<br>「たたく」で たたこう！', 4200); } }
    };
    S.calm = function (f, q) { if (q) { here = biome(q.x, q.z); seen[here] = 60; } };         // 外から始める時：土地の名前を もう一度は出さない
    S.solid = function (x, y, z, see) { return solid(C, x, y, z, see); }; S.day = function (d) { day = d; seaM.color.set(d ? '#3f9fe6' : '#1d3a78'); items.forEach(function (i) { if (i.sign) i.s.material.color.set(d ? '#ffffff' : '#8f96c8'); }); };
    S.tris = function () { var n = 0; Object.keys(chunk).forEach(function (k) { n += chunk[k].tris; }); return n; }; S.ready = function () { return WAIT > 0; };
    Object.defineProperty(S, 'foes', { get: function () { return foes; } }); S.out = function (q) { return Math.max(Math.abs(q.x), Math.abs(q.z)) > TOWN; }; return S;
  }
  // 地図の絵（上が北）。1マス＝1点
  function map() { if (!H) build(); var c = document.createElement('canvas'), g, d, x, z; c.width = c.height = S1; g = c.getContext('2d'); d = g.createImageData(S1, S1); for (z = -R; z < R; z++) for (x = -R; x < R; x++) { var h = top(x, z), b = biome(x, z), t = Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)), a = thing(Math.floor(x / 5), Math.floor(z / 5)), q = h < 0 ? [95, 178, 236] : t < 16 ? [255, 226, 150] : t < TOWN ? [190, 226, 160] : road(x, z) ? [222, 190, 140] : h > 12 ? [250, 253, 255] : b === 'yama' && h > 8 ? [176, 182, 196] : b === 'umi' && t > 52 ? [246, 226, 160] : b === 'mori' ? [104, 176, 96] : b === 'hana' ? [184, 226, 130] : [146, 206, 120], l = 1 + (h - top(x - 1, z - 1)) * 0.07, i = ((z + R) * S1 + x + R) * 4; if (a && t > TOWN && Math.abs(a.x - x) + Math.abs(a.z - z) < 2) q = a.t === 'hana' ? [255, 160, 200] : a.t === 'iwa' ? [150, 156, 170] : [62, 134, 70]; d.data[i] = q[0] * l; d.data[i + 1] = q[1] * l; d.data[i + 2] = q[2] * l; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); return c; }
  root.TochiSoto = { R: R, hash: hash, TOWN: TOWN, MARK: MARK, BY: BY, top: top, biome: biome, road: road, thing: thing, solid: solid, cells: cells, chestAt: chestAt, tower: tower, IN: IN, run: run, spots: spots, map: map, wob: wob }; if (typeof module !== 'undefined' && module.exports) module.exports = root.TochiSoto;
})(typeof window !== 'undefined' ? window : globalThis);
