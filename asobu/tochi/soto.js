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
    var sea = Math.max(ease((x - 78 - (noise(x, z, 18, 5) - 0.5) * 14) / 14) * (near(0) > 0.6 ? 1 : 0), ease((r - 126 - (noise(x, z, 16, 6) - 0.5) * 12) / 8)); h = h * (1 - sea) - 1.6 * sea; return h;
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
  }
  function top(x, z) { if (!H) build(); return x < -R || z < -R || x >= R || z >= R ? -1 : H[(z + R) * S1 + x + R]; }
  // 木・岩・花。5マスごとに1つまで。{ x, z, y, t: 種類, s: 大きさ }
  var T0 = {};
  function thing(i, j) {
    var k = i + ',' + j; if (k in T0) return T0[k]; var x = i * 5 + Math.floor(hash(i, j, 11) * 4), z = j * 5 + Math.floor(hash(i, j, 12) * 4), t = Math.max(Math.abs(x), Math.abs(z)), h = top(x, z), v = hash(i, j, 13), w = hash(i, j, 14), b = biome(x, z), o = null;
    if (t > TOWN + 3 && t < R - 4 && h >= 0 && !road(x, z) && !road(x + 1, z) && !road(x - 1, z) && !road(x, z + 1) && !road(x, z - 1) && !MINI.concat(MARK).some(function (m) { return Math.hypot(x - m.x, z - m.z) < m.r + 1.5; })) {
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
    umi: function (p) { var x, y, z; for (y = 0; y < 10; y++) for (x = -1; x < 2; x++) for (z = -2; z < 1; z++) { if (x === 0 && z === -1) continue; if (x === 0 && z === 0 && y < 2) continue; p(x, y, z, (y >> 1) % 2 ? 'c_aka' : 'shiro'); } p(0, 0, 0, 'door'); for (x = -2; x < 3; x++) for (z = -3; z < 2; z++) p(x, 10, z, 'shiro'); for (y = 11; y < 13; y++) p(0, y, -1, 'hikaru'); for (x = -1; x < 2; x++) for (z = -2; z < 1; z++) p(x, 13, z, 'c_aka'); [[-1, -2], [1, -2], [-1, 0], [1, 0]].forEach(function (q) { p(q[0], 11, q[1], 'saku'); p(q[0], 12, q[1], 'c_aka'); }); p(-4, 0, 1, 'yashi'); p(4, 0, -1, 'yashi'); p(3, 0, 3, 'kai'); }
  };
  var ALL = MARK.concat(MINI), SPIN = { yama: 0, mori: 1, hana: 2, umi: 3 }, CM = {};                       // 町のほうを向ける
  function spin(k, x, z) { for (var i = 0; i < SPIN[k]; i++) { var t = x; x = z; z = -t; } return [x, z]; }
  function cells(C, k, b0) {
    var K = b0 || k; if (CM[K]) return CM[K]; var o = {}; BUILD[K](function (x, y, z, n, t) { var b = C.KEY[n], q = spin(k, x, z), v = (t || 0) + SPIN[k] & 3; o[q[0] + ',' + y + ',' + q[1]] = b.id * 4 + (b.s ? v : 0); if (b.tall) o[q[0] + ',' + (y + 1) + ',' + q[1]] = C.FILL * 4 + (b.pass ? 1 : 0); });
    return CM[K] = o;
  }
  function chestAt(k) { var m = BY[k], q = spin(k, CHEST[0], CHEST[2]); return { x: m.x + q[0], y: m.h, z: m.z + q[1] }; }
  // うまっているか。see＝カメラが見る時（木と建物は通す）
  function solid(C, x, y, z, see) {
    if (x < -R || z < -R || x >= R || z >= R) return y < 24 && !see; if (y < top(x, z)) return true; if (see) return false;
    var i = Math.floor(x / 5), j = Math.floor(z / 5), t = thing(i, j); if (t && t.x === x && t.z === z && (t.t === 'iwa' ? y < t.y + 1 : t.t !== 'hana' && t.t !== 'kusa' && y < t.y + 3)) return true;
    for (i = 0; i < ALL.length; i++) { var m = ALL[i], a = x - m.x, b = z - m.z; if (Math.abs(a) > 7 || Math.abs(b) > 7) continue; var v = cells(C, m.k, m.b)[a + ',' + (y - m.h) + ',' + b], c = m.b ? null : chestAt(m.k); if (c && x === c.x && z === c.z && y === c.y) return true; if (v != null) return v >> 2 === C.FILL ? !(v & 1) : !C.BY[v >> 2].pass; }
    return false;
  }

  // ---- 画面。o＝{ T3, scene, V, C, opt: opt.soto, still, small, snd, msg, pics, say }。player() は歩いている人（いなければ null） ----
  function run(o) {
    var T3 = o.T3, K = o.V.kit, C = o.C, opt = o.opt, S = {}, chunk = {}, day = true, foes = [], rest = 2.5, here = '', far = new T3.Group(), TR = K.mat({}, true), FAR = K.mat({ polygonOffset: true, polygonOffsetFactor: 3, polygonOffsetUnits: 12 }), W1 = [1, 1, 1, 1], W0 = [0, 0, 0, 0], items = [], seen = {}, WAIT = 0; if (!H) build(); o.scene.add(far);
    function rgb(h) { return K.rgb(h); }
    var GR = { mori: rgb('#b9dcae'), hana: rgb('#fbffd8'), yama: rgb('#e6f2e6'), umi: rgb('#ffffff') }, ONE = [1, 1, 1];
    function skin(x, z, h) {                                                     // 上の面の もよう・色、よこの もよう
      if (h < 0) return [10, rgb('#d8c48a'), 10]; if (road(x, z)) return h === 0 && raw(x + 0.5, z + 0.5) < -0.5 ? [7, ONE, 7] : h > 12 ? [16, ONE, 5] : [16, rgb('#fff3dc'), biome(x, z) === 'yama' ? 5 : biome(x, z) === 'umi' ? 10 : 4]; var b = biome(x, z); if (h > 11) return [1, rgb('#ffffff'), h > 14 ? 1 : 5]; if (b === 'yama' && h > 7) return [1, rgb('#eef4fb'), 5]; if (b === 'yama' && h > 3) return [5, rgb('#e9f0f6'), 5]; if (b === 'umi' && Math.max(Math.abs(x), Math.abs(z)) > 52 || (top(x + 2, z) < 0 || top(x - 2, z) < 0 || top(x, z + 2) < 0 || top(x, z - 2) < 0)) return [10, ONE, 10]; return [2, GR[b], 4];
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
        out.face([[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y, z], [x, y, z]], q[0], q[1], [ao(up[3], up[1], up[4]), ao(up[0], up[1], up[2]), ao(up[0], up[5], up[6]), ao(up[3], up[5], up[7])], W0); if (h < 0) wa.face([[x, SEA, z + 1], [x + 1, SEA, z + 1], [x + 1, SEA, z], [x, SEA, z]], 17, ONE, W1, W0);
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
        var out = new K.Out(), wood = new K.Out(), x, z; for (z = sz; z < sz + L; z += q) for (x = sx; x < sx + L; x += q) { if (Math.max(Math.abs(x + 2), Math.abs(z + 2)) < TOWN + 1) continue; var h = low(x, z), k = h < -1 ? [0, rgb('#3f9fe6'), 0] : skin(x + 2, z + 2, top(x + 2, z + 2)), X = Math.min(x + q, R), Z = Math.min(z + q, R); if (k[0] === 16) k = [2, GR[biome(x, z)], 4]; out.face([[x, h, Z], [X, h, Z], [X, h, z], [x, h, z]], k[0], k[1], W1, W0);
          [[2, 0, q], [3, 0, -q], [4, q, 0], [5, -q, 0]].forEach(function (d) { var g = low(x + d[1], z + d[2]), F = K.F[d[0]]; if (g < h) out.face(F.v.map(function (v) { return [v[0] ? X : x, v[1] ? h : g, v[2] ? Z : z]; }), k[2] === 4 ? 3 : k[2], k[2] === 4 || k[2] === 5 ? ONE : k[1], [F.l, F.l, F.l, F.l], W0); }); }
        for (z = Math.ceil(sz / 5); z < (sz + L) / 5; z++) for (x = Math.ceil(sx / 5); x < (sx + L) / 5; x++) { var t = thing(x, z); if (!t || t.t === 'hana' || t.t === 'kusa' || t.t === 'iwa') continue; var w = t.t === 'ki' ? 1.5 * t.s : 1 * t.s, y0 = t.t === 'ki' ? 3.3 : t.t === 'matsu' ? 2.9 : 4.05, y1 = t.t === 'ki' ? 3.1 + 2.6 * t.s : t.t === 'matsu' ? 5.6 : 4.3; box(wood, [t.x + 0.5 - w, t.y + y0, t.z + 0.5 - w, t.x + 0.5 + w, t.y + y1, t.z + 0.5 + w], t.t === 'matsu' ? (t.y > 4 ? '#eef6ff' : '#378b62') : '#46a14a'); mid(wood, t); }
        if (out.i.length) far.add(new T3.Mesh(K.geo(out), FAR)); if (wood.i.length) far.add(new T3.Mesh(trees(wood), TR));
      }
    })();
    var sea = new T3.Mesh(new T3.RingGeometry(R - 4, 420, 4, 1, Math.PI / 4), new T3.MeshBasicMaterial({ color: '#3f9fe6' })); sea.geometry.rotateX(-Math.PI / 2); sea.position.y = -1.32; far.add(sea);
    MARK.forEach(function (m) { var g = o.V.lot(cells(C, m.k)); g.children.forEach(function (q) { if (q.material === K.M) q.material = TR; }); g.position.set(m.x, m.h, m.z); o.scene.add(g); chest(m); sign(m); });
    MINI.forEach(function (m) { var g = o.V.lot(cells(C, m.k, m.b)); g.position.set(m.x, m.h, m.z); o.scene.add(g); });
    // ---- 宝箱：近づくと まん中にボタンが出る（tochi.js の beside が S.near を見る） ----
    function chest(m) { var c = chestAt(m.k), g = o.V.item(C.KEY.takara.id), s = new T3.Sprite(new T3.SpriteMaterial({ map: spark(), transparent: true, depthWrite: false })); g.scale.setScalar(1.25); g.position.set(c.x + 0.5, c.y + 0.62, c.z + 0.5); g.rotation.y = SPIN[m.k] * Math.PI / 2; o.scene.add(g); s.scale.set(1.6, 1.6, 1); s.position.set(c.x + 0.5, c.y + 2.6, c.z + 0.5); o.scene.add(s); var e = new T3.Group(), bx = function (w, h, d, x, y, z, k, r) { var a = new T3.Mesh(new T3.BoxGeometry(w, h, d), new T3.MeshBasicMaterial({ color: k })); a.position.set(x, y, z); a.rotation.x = r || 0; e.add(a); }; bx(1, 0.55, 0.8, 0, 0.28, 0, '#a5642c'); bx(1.04, 0.1, 0.84, 0, 0.5, 0, '#e0a63a'); bx(0.84, 0.02, 0.64, 0, 0.56, 0, '#3a2413'); bx(1, 0.14, 0.8, 0, 0.92, -0.52, '#b87235', 1.35); e.position.set(c.x + 0.5, c.y, c.z + 0.5); e.rotation.y = g.rotation.y; o.scene.add(e);
      var p = new T3.Mesh(new T3.CylinderGeometry(0.7, 0.7, 60, 10, 1, true), new T3.MeshBasicMaterial({ color: '#ffe98a', transparent: true, opacity: 0.32, depthWrite: false, side: T3.DoubleSide })); p.position.set(c.x + 0.5, c.y + 31, c.z + 0.5); o.scene.add(p); items.push({ k: m.k, c: c, s: s, g: g, e: e, p: p }); }
    function spark() { if (spark.t) return spark.t; var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 96; x.translate(48, 48); x.fillStyle = '#ffe36e'; x.strokeStyle = '#b8741a'; x.lineWidth = 4; x.beginPath(); for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, r = i % 2 ? 12 : 40; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); spark.t = new T3.CanvasTexture(c); spark.t.colorSpace = T3.SRGBColorSpace; return spark.t; }
    // 町の出口の立て札：その先でもらえる物の絵（字が読めなくても分かる）
    function sign(m) { var g = opt.gift && opt.gift[m.k]; if (!g || !C.KEY[g]) return; var c = document.createElement('canvas'), x = c.getContext('2d'), u = { yama: [3, -35], mori: [-35, 3], hana: [3, 35], umi: [35, 3] }[m.k]; c.width = c.height = 128; x.fillStyle = '#c98a4b'; x.fillRect(56, 84, 16, 44); x.fillStyle = m.c; x.strokeStyle = '#4a2f1a'; x.lineWidth = 7; x.fillRect(8, 6, 112, 84); x.strokeRect(8, 6, 112, 84); x.drawImage(o.pics[C.KEY[g].id], 6, 12, 70, 70); x.fillStyle = '#fff'; x.lineWidth = 5; x.beginPath(); [[96, 18], [114, 44], [104, 44], [104, 76], [88, 76], [88, 44], [78, 44]].forEach(function (p) { x.lineTo(p[0], p[1]); }); x.closePath(); x.stroke(); x.fill(); var t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; var s = new T3.Sprite(new T3.SpriteMaterial({ map: t, transparent: true, alphaTest: 0.3 })); s.center.set(0.5, 0); s.scale.set(2.3, 2.3, 1); s.position.set(u[0], 0, u[1]); o.scene.add(s); items.push({ sign: 1, s: s }); }
    S.near = function (q) { for (var i = 0; i < items.length; i++) { var t = items[i]; if (!t.sign && opt.open && opt.has(t.k) && Math.hypot(q.x - t.c.x - 0.5, q.z - t.c.z - 0.5) < 2.3 && Math.abs(q.y - t.c.y) < 2) return t; } return null; };

    // ---- モンスター：近くに5体まで。気がつくと ゆっくり近づく。走れば にげられる ----
    var tex = {}; function art(f, go) { var t = tex[f.id]; if (t) return t.ok ? go(t) : t.l.push(go); t = tex[f.id] = { l: [go] }; var i = new Image(); i.onload = function () { var c = document.createElement('canvas'), m = Math.min(1, 256 / i.height), g; c.width = Math.round(i.width * m); c.height = Math.round(i.height * m); g = c.getContext('2d'); g.drawImage(i, 0, 0, c.width, c.height); t.t = new T3.CanvasTexture(c); t.t.colorSpace = T3.SRGBColorSpace; t.w = c.width / c.height; t.ok = 1; t.l.forEach(function (f) { f(t); }); }; i.src = f.img; }
    var DISK = new T3.CircleGeometry(0.95, 16), SHADE = new T3.MeshBasicMaterial({ color: '#1c2a20', transparent: true, opacity: 0.3, depthWrite: false }); DISK.rotateX(-Math.PI / 2);
    var bangT = null; function bang() { if (bangT) return bangT; var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 64; x.fillStyle = '#ff5a3d'; x.strokeStyle = '#fff'; x.lineWidth = 7; x.font = '900 58px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeText('！', 32, 34); x.fillText('！', 32, 34); bangT = new T3.CanvasTexture(c); bangT.colorSpace = T3.SRGBColorSpace; return bangT; }
    function okay(x, z) { x = Math.floor(x); z = Math.floor(z); return Math.max(Math.abs(x), Math.abs(z)) > TOWN + 6 && Math.abs(x) < R - 6 && Math.abs(z) < R - 6 && top(x, z) >= 0 && !solid(C, x, top(x, z), z) && !MARK.some(function (m) { return Math.hypot(x - m.x, z - m.z) < 9; }); }
    function birth(q) {
      var a = Math.random() * Math.PI * 2, d = 15 + Math.random() * 15, x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d; if (!okay(x, z) || foes.some(function (f) { return Math.hypot(f.x - x, f.z - z) < 7; })) return; var b = biome(x, z), l = opt.foes ? opt.foes(b) : []; if (!l.length) return; var f = { d: l[Math.floor(Math.random() * l.length)], b: b, x: x, z: z, y: top(Math.floor(x), Math.floor(z)), t: Math.random() * 9, go: 0, a: a, see: 0, tired: 0 }; foes.push(f);
      art(f.d, function (t) { if (f.dead) return; var m = new T3.SpriteMaterial({ map: t.t, transparent: true, alphaTest: 0.3 }); f.s = new T3.Sprite(m); f.s.center.set(0.5, 0.05); f.w = t.w; f.s.scale.set(2.5 * t.w, 2.5, 1); f.k = new T3.Mesh(DISK, SHADE); f.k.scale.setScalar(Math.min(1.1, t.w)); o.scene.add(f.k); f.e = new T3.Sprite(new T3.SpriteMaterial({ map: bang(), transparent: true, depthWrite: false })); f.e.scale.set(0.9, 0.9, 1); f.e.visible = false; o.scene.add(f.s); o.scene.add(f.e); });
    }
    function gone(f) { f.dead = 1; if (f.s) { o.scene.remove(f.s); o.scene.remove(f.e); o.scene.remove(f.k); f.s.material.dispose(); f.e.material.dispose(); } }
    function live(f, q, dt) {
      f.t += dt; var dx = q.x - f.x, dz = q.z - f.z, d = Math.hypot(dx, dz), v = 0; f.tired = Math.max(0, f.tired - dt);
      if (rest <= 0 && !f.tired && d < 9 && Math.abs(q.y - f.y) < 4 && f.s) { if (!f.see) { f.see = 0.001; o.snd('tap'); } f.see += dt; if (f.see > 0.6) { f.a = Math.atan2(dz, dx); v = o.small ? 1.7 : 2.6; } if (f.see > 7) { f.see = 0; f.tired = 6; } } else { if (f.see) f.see = 0; if ((f.go -= dt) < 0) { f.go = 1.5 + Math.random() * 2.5; f.a = Math.random() * 7; f.stop = Math.random() < 0.4; } v = f.stop ? 0 : 1.1; }
      if (v) { var nx = f.x + Math.cos(f.a) * v * dt, nz = f.z + Math.sin(f.a) * v * dt, h = top(Math.floor(nx), Math.floor(nz)); if (okay(nx, nz) && Math.abs(h - f.y) < 2.1) { f.x = nx; f.z = nz; } else f.go = 0; } var g = top(Math.floor(f.x), Math.floor(f.z)); f.y += (g - f.y) * Math.min(1, dt * 9);
      if (f.s) { var hop = v && !o.still ? Math.abs(Math.sin(f.t * (f.see ? 9 : 5))) * 0.25 : 0; f.s.position.set(f.x, f.y + hop, f.z); f.e.visible = f.see > 0; f.e.position.set(f.x, f.y + 3, f.z); f.k.position.set(f.x, f.y + 0.06, f.z); f.s.material.opacity = f.tired ? 0.5 : 1; f.s.material.color.set(day ? '#ffffff' : '#c9cff2'); }
      return f.s && f.see > 0.6 && d < 1.35 && Math.abs(q.y - f.y) < 1.8;
    }
    S.tick = function (dt, q) {                                                  // 戻り値＝触れたモンスター
      var hit = null, px = q ? q.x : 0, pz = q ? q.z : 0, best = null, bd = 1e9, cx, cz, k, t = Math.max(Math.abs(px), Math.abs(pz)); S.t = (S.t || 0) + dt; items.forEach(function (i) { if (i.sign) return; var on = !!(opt.open && opt.has(i.k)); i.s.visible = i.g.visible = i.p.visible = on; i.e.visible = !on; i.s.material.rotation = o.still ? 0 : Math.sin(S.t * 2) * 0.3; }); if (!q) return null; o.V.eye.value.set(q.x, q.y, q.z);
      if ((WAIT -= dt) <= 0) { for (cz = -9; cz < 9; cz++) for (cx = -9; cx < 9; cx++) { var d = Math.hypot(cx * N + 8 - px, cz * N + 8 - pz); k = cx + ',' + cz; if (chunk[k]) { if (d > 78) { free(chunk[k]); delete chunk[k]; } } else if (d < 58 && d < bd && (Math.abs(cx * N + 8) > 26 || Math.abs(cz * N + 8) > 26)) { bd = d; best = [cx, cz, k]; } } if (best) chunk[best[2]] = make(best[0], best[1]); else WAIT = 0.3; }   // 1コマに1つだけ作る
      var out = t > TOWN + 3, b = out ? biome(px, pz) : ''; if (b && b !== here && t > TOWN + 8) { here = b; if (!(S.t < (seen[b] || 0))) o.msg(BY[b].n + 'に 来《き》たよ。', 2600); seen[b] = S.t + 60; } if (!out) here = '';
      rest = Math.max(0, rest - dt); foes = foes.filter(function (f) { if (Math.hypot(f.x - px, f.z - pz) < 46 && out) return true; gone(f); return false; }); if (out && opt.fight && foes.length < 5) birth(q); foes.forEach(function (f) { if (live(f, q, dt)) hit = f; }); return hit;
    };
    S.calm = function (f, q) { rest = 3; if (q) { here = biome(q.x, q.z); seen[here] = 60; } if (f) { f.see = 0; f.tired = 15; } };         // 戦わずに通りすぎる
    S.solid = function (x, y, z, see) { return solid(C, x, y, z, see); }; S.day = function (d) { day = d; sea.material.color.set(d ? '#3f9fe6' : '#1d3a78'); items.forEach(function (i) { if (i.sign) i.s.material.color.set(d ? '#ffffff' : '#8f96c8'); }); };
    S.tris = function () { var n = 0; Object.keys(chunk).forEach(function (k) { n += chunk[k].tris; }); return n; }; S.ready = function () { return WAIT > 0; };
    Object.defineProperty(S, 'foes', { get: function () { return foes; } }); S.out = function (q) { return Math.max(Math.abs(q.x), Math.abs(q.z)) > TOWN; }; return S;
  }
  // 地図の絵（上が北）。1マス＝1点
  function map() { if (!H) build(); var c = document.createElement('canvas'), g, d, x, z; c.width = c.height = S1; g = c.getContext('2d'); d = g.createImageData(S1, S1); for (z = -R; z < R; z++) for (x = -R; x < R; x++) { var h = top(x, z), b = biome(x, z), t = Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)), a = thing(Math.floor(x / 5), Math.floor(z / 5)), q = h < 0 ? [95, 178, 236] : t < 16 ? [255, 226, 150] : t < TOWN ? [190, 226, 160] : road(x, z) ? [222, 190, 140] : h > 12 ? [250, 253, 255] : b === 'yama' && h > 8 ? [176, 182, 196] : b === 'umi' && t > 52 ? [246, 226, 160] : b === 'mori' ? [104, 176, 96] : b === 'hana' ? [184, 226, 130] : [146, 206, 120], l = 1 + (h - top(x - 1, z - 1)) * 0.07, i = ((z + R) * S1 + x + R) * 4; if (a && t > TOWN && Math.abs(a.x - x) + Math.abs(a.z - z) < 2) q = a.t === 'hana' ? [255, 160, 200] : a.t === 'iwa' ? [150, 156, 170] : [62, 134, 70]; d.data[i] = q[0] * l; d.data[i + 1] = q[1] * l; d.data[i + 2] = q[2] * l; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); return c; }
  root.TochiSoto = { R: R, TOWN: TOWN, MARK: MARK, BY: BY, top: top, biome: biome, road: road, thing: thing, solid: solid, cells: cells, chestAt: chestAt, run: run, map: map, wob: wob }; if (typeof module !== 'undefined' && module.exports) module.exports = root.TochiSoto;
})(typeof window !== 'undefined' ? window : globalThis);
