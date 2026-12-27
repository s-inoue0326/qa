// 自分の土地の計算だけ（画面を知らない）。どこに何があるか・置く・こわす・向きを変える・1つもどす・記録の形。
// マスは x 0〜31（右）・y 0〜17（上）・z 0〜31（手前）。地面の上は y＝BASE。立体の座標は x-16・y-BASE・z-16（1マス＝1）
(function (root) {
  'use strict';
  var W = 32, H = 18, D = 32, BASE = 2, MAX = 3000, KAGU = 200, KEEP = 300;   // MAX＝置けるブロックの数、KAGU＝置ける家具の数（家の iPad で軽く動く上限）、KEEP＝もどせる回数
  // ---- 物の一覧。id は記録に残るので、変えない・使い回さない（足すときは新しい番号） ----
  //  t＝もようの番号（view.js の絵）［上, よこ, 下］か1つ、c＝色、g＝選ぶ所の組、s＝形（無ければ1マスの箱、slope＝やねの坂、[箱…]＝家具。箱は16分の1の目もりで [x0,y0,z0,x1,y1,z1,色]、手前＝z の大きい側）
  //  pass＝通りぬけられる、see＝すける、tall＝たて2マス、long＝奥へ2マス、lamp＝夜に光る、key＝手に入れるまで選べない物の名前
  var WOOD = '#b9793f', DARK = '#7d4a26', PALE = '#e9c48c', CLOTH = '#e8574f', SHEET = '#fff6e4', LEAF = '#4fae45', GREY = '#8d93a3';
  var LIST = [
    { id: 1, k: 'kusa', n: '草《くさ》', g: 'yama', t: [2, 3, 4] }, { id: 2, k: 'tsuchi', n: '土《つち》', g: 'yama', t: 4 }, { id: 3, k: 'ishi', n: '石《いし》', g: 'yama', t: 5 }, { id: 4, k: 'suna', n: '砂《すな》', g: 'yama', t: 10 },
    { id: 5, k: 'maruta', n: '丸太《まるた》', g: 'yama', t: [9, 8, 9] }, { id: 6, k: 'ha', n: '葉《は》っぱ', g: 'yama', t: 12, see: 1 }, { id: 7, k: 'mizu', n: '水《みず》', g: 'yama', t: 17, see: 1, pass: 1, water: 1 }, { id: 8, k: 'yuki', n: '雪《ゆき》', g: 'yama', t: 1, c: '#f7fbff' },
    { id: 9, k: 'ita', n: '木《き》の板《いた》', g: 'ie', t: 7 }, { id: 10, k: 'renga', n: 'レンガ', g: 'ie', t: 6 }, { id: 11, k: 'shiro', n: '白《しろ》い かべ', g: 'ie', t: 15 }, { id: 12, k: 'glass', n: 'ガラス', g: 'ie', t: 11, see: 1, glass: 1 },
    { id: 13, k: 'tatami', n: 'たたみ', g: 'ie', t: [14, 7, 7] }, { id: 14, k: 'ishidatami', n: '石《いし》だたみ', g: 'ie', t: 16 },
    { id: 15, k: 'kawara', n: '青《あお》い やね', g: 'ie', t: 13, c: '#4b78c8', s: 'slope' }, { id: 16, k: 'akayane', n: '赤《あか》い やね', g: 'ie', t: 13, c: '#e0563f', s: 'slope' },
    { id: 17, k: 'kawarab', n: '青《あお》がわら', g: 'ie', t: 13, c: '#4b78c8' }, { id: 18, k: 'akayaneb', n: '赤《あか》がわら', g: 'ie', t: 13, c: '#e0563f' },
    { id: 20, k: 'c_aka', n: '赤《あか》', g: 'iro', t: 1, c: '#ea4b45' }, { id: 21, k: 'c_daidai', n: 'オレンジ', g: 'iro', t: 1, c: '#ff9632' }, { id: 22, k: 'c_ki', n: '黄色《きいろ》', g: 'iro', t: 1, c: '#ffd93b' }, { id: 23, k: 'c_midori', n: '緑《みどり》', g: 'iro', t: 1, c: '#4fbf52' },
    { id: 24, k: 'c_mizu', n: '水色《みずいろ》', g: 'iro', t: 1, c: '#5fd0f2' }, { id: 25, k: 'c_ao', n: '青《あお》', g: 'iro', t: 1, c: '#3f74e0' }, { id: 26, k: 'c_murasaki', n: 'むらさき', g: 'iro', t: 1, c: '#9a62dc' }, { id: 27, k: 'c_pink', n: 'ピンク', g: 'iro', t: 1, c: '#ff93c0' },
    { id: 28, k: 'c_cha', n: '茶色《ちゃいろ》', g: 'iro', t: 1, c: '#96613a' }, { id: 29, k: 'c_kuro', n: '黒《くろ》', g: 'iro', t: 1, c: '#3d3a4a' },
    { id: 40, k: 'door', n: 'ドア', g: 'kagu', tall: 1, pass: 1, door: 1, s: [[0, 0, 6, 1.5, 32, 10, DARK], [14.5, 0, 6, 16, 32, 10, DARK], [1.5, 30.5, 6, 14.5, 32, 10, DARK], [1.5, 0, 7, 14.5, 30.5, 9, WOOD], [3.5, 17, 6.6, 12.5, 27.5, 9.4, '#bfe9ff'], [3.5, 3, 6.6, 12.5, 14, 9.4, '#cf8d4e'], [11.6, 14.6, 5.6, 13.2, 16.4, 10.4, '#ffd84a']] },
    { id: 41, k: 'isu', n: 'いす', g: 'kagu', s: [[2.5, 0, 2.5, 4.5, 7, 4.5, DARK], [11.5, 0, 2.5, 13.5, 7, 4.5, DARK], [2.5, 0, 11.5, 4.5, 7, 13.5, DARK], [11.5, 0, 11.5, 13.5, 7, 13.5, DARK], [2, 7, 2, 14, 9, 14, WOOD], [2, 9, 2, 14, 16, 4, WOOD]] },
    { id: 42, k: 'tsukue', n: 'つくえ', g: 'kagu', s: [[1.5, 0, 1.5, 4, 10, 4, DARK], [12, 0, 1.5, 14.5, 10, 4, DARK], [1.5, 0, 12, 4, 10, 14.5, DARK], [12, 0, 12, 14.5, 10, 14.5, DARK], [0, 10, 0, 16, 12.5, 16, PALE]] },
    { id: 43, k: 'bed', n: 'ベッド', g: 'kagu', long: 1, s: [[0.5, 0, -15.5, 15.5, 4, 15.5, WOOD], [0.5, 4, -15.5, 15.5, 11, -14, WOOD], [1, 4, -14, 15, 7, 15, SHEET], [0.8, 4.2, -5, 15.2, 8, 15.2, CLOTH], [3, 7, -13, 13, 9.5, -7, '#ffffff']] },
    { id: 44, k: 'lamp', n: 'ランプ', g: 'kagu', pass: 1, lamp: 1, s: [[5, 0, 5, 11, 1.5, 11, DARK], [7, 1.5, 7, 9, 8, 9, DARK], [4, 8, 4, 12, 15, 12, '#fff0a8']] },
    { id: 45, k: 'hana', n: '花《はな》', g: 'kagu', pass: 1, s: [[3.6, 0, 3.6, 4.6, 6, 4.6, LEAF], [2.4, 6, 2.4, 5.8, 9, 5.8, '#ff6f9f'], [10.4, 0, 6.4, 11.4, 8, 7.4, LEAF], [9.2, 8, 5.2, 12.6, 11, 8.6, '#ffd93b'], [6, 0, 11, 7, 5, 12, LEAF], [4.8, 5, 9.8, 8.2, 8, 13.2, '#ffffff'], [2, 0, 9, 4, 2, 11, LEAF], [11, 0, 11, 13, 2.4, 13, LEAF]] },
    { id: 46, k: 'tana', n: '本《ほん》だな', g: 'kagu', s: [[0.5, 0, 3, 15.5, 16, 4.5, DARK], [0.5, 0, 4.5, 2, 16, 13, WOOD], [14, 0, 4.5, 15.5, 16, 13, WOOD], [2, 0, 4.5, 14, 1.5, 13, WOOD], [2, 7.2, 4.5, 14, 8.6, 13, WOOD], [2, 14.5, 4.5, 14, 16, 13, WOOD], [2.6, 1.5, 6, 4.8, 6.4, 12, '#ea4b45'], [4.9, 1.5, 6, 7, 5.8, 12, '#3f74e0'], [7.2, 1.5, 6, 9, 6.6, 12, '#ffd93b'], [10, 1.5, 6, 13, 4.6, 12, '#4fbf52'], [2.6, 8.6, 6, 5.4, 13.4, 12, '#9a62dc'], [6, 8.6, 6, 8, 12.8, 12, '#ff9632'], [8.2, 8.6, 6, 10.4, 13.6, 12, '#5fd0f2'], [11, 8.6, 6, 13, 12.4, 12, '#ea4b45']] },
    { id: 47, k: 'saku', n: 'さく', g: 'kagu', s: [[1.5, 0, 6.5, 4, 14, 9.5, '#fff6e4'], [12, 0, 6.5, 14.5, 14, 9.5, '#fff6e4'], [0, 9, 7, 16, 11.5, 9, '#fffdf6'], [0, 3.5, 7, 16, 6, 9, '#fffdf6']] },
    { id: 48, k: 'ueki', n: 'うえ木《き》', g: 'kagu', s: [[4, 0, 4, 12, 5, 12, '#d9713c'], [3.4, 4, 3.4, 12.6, 6, 12.6, '#e98a50'], [7, 6, 7, 9, 9, 9, DARK], [3.5, 9, 3.5, 12.5, 14, 12.5, LEAF], [5, 14, 5, 11, 16, 11, '#6cc85e']] }
  ];
  var BY = {}, KEY = {}; LIST.forEach(function (b) { BY[b.id] = b; KEY[b.k] = b; }); var FILL = 1023;   // FILL＝たて2マス・奥へ2マスの物の、もう1つのマス
  var GROUPS = [{ k: 'ie', n: '家《いえ》' }, { k: 'iro', n: '色《いろ》' }, { k: 'yama', n: '自然《しぜん》' }, { k: 'kagu', n: '家具《かぐ》' }];
  var DIR = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]];                     // 向き 0〜3＝手前が 南・東・北・西
  function at(x, y, z) { return y * W * D + z * W + x; }
  function inside(x, y, z) { return x >= 0 && x < W && y >= 0 && y < H && z >= 0 && z < D; }
  function solidCube(b) { return !!b && !b.s && !b.see; }                        // むこうの面を かくす箱か

  // ---- 記録の形：同じ物の続く数を、短い文字にする（'t1.' のあとに [物と向き, 続く数]…） ----
  var A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function num(v) { var o = ''; do { var k = v & 31; v >>= 5; o += A64[v ? k | 32 : k]; } while (v); return o; }
  function pack(a) { var o = '', i = 0; while (i < a.length) { var j = i; while (j < a.length && a[j] === a[i]) j++; o += num(a[i]) + num(j - i); i = j; } return 't1.' + o; }
  function unpack(s) {                                                          // こわれた記録は null（前の記録を上書きしないよう、呼ぶ側が止める）
    if (typeof s !== 'string' || s.slice(0, 3) !== 't1.') return null; var a = new Uint16Array(W * H * D), p = 3, i = 0, v, k, sh;
    function rd() { v = 0; sh = 0; do { k = A64.indexOf(s[p++]); if (k < 0 || p > s.length) return -1; v |= (k & 31) << sh; sh += 5; } while (k & 32); return v; }
    while (p < s.length) { var c = rd(), n = rd(); if (c < 0 || n < 1 || i + n > a.length || c > 4095) return null; a.fill(c, i, i + n); i += n; } return i === a.length ? a : null;
  }

  function make(data, rule) {
    rule = rule || {}; var a = data ? unpack(data) : null, X = { broken: !!data && !a, blocks: 0, kagu: 0, on: null, size: rule.size || null }, past = [], later = [];   // later＝もどした物（やりなおす用）
    if (!a) { a = new Uint16Array(W * H * D); a.fill(4 * 2, 0, W * D); a.fill(4 * 1, W * D, 2 * W * D); }
    X.a = a;
    function code(x, y, z) { return inside(x, y, z) ? a[at(x, y, z)] : y < BASE ? 4 : 0; }
    X.id = function (x, y, z) { return code(x, y, z) >> 2; }; X.rot = function (x, y, z) { return code(x, y, z) & 3; }; X.info = function (x, y, z) { var i = code(x, y, z) >> 2; return i === FILL ? null : BY[i] || null; };
    X.opaque = function (x, y, z) { return y < 0 || solidCube(BY[code(x, y, z) >> 2]); };
    function count() { X.blocks = X.kagu = 0; for (var i = BASE * W * D; i < a.length; i++) { var b = BY[a[i] >> 2]; if (b) { if (b.g === 'kagu') X.kagu++; else X.blocks++; } } } count();
    X.free = function () { return MAX - X.blocks; };
    // 2マスの物の もう1つのマス
    function other(x, y, z, b, r) { return b.tall ? [x, y + 1, z] : b.long ? [x - DIR[r][0], y, z - DIR[r][2]] : null; }
    // 触ったマスから、もとのマスへ（2マスの物の どちらを触っても同じ物になる）
    X.root = function (x, y, z) {
      if (code(x, y, z) >> 2 !== FILL) return [x, y, z]; var l = [[x, y - 1, z]].concat(DIR.map(function (d) { return [x + d[0], y, z + d[2]]; }));
      for (var i = 0; i < l.length; i++) { var p = l[i], b = X.info(p[0], p[1], p[2]), o = b && other(p[0], p[1], p[2], b, X.rot(p[0], p[1], p[2])); if (o && o[0] === x && o[1] === y && o[2] === z) return p; } return [x, y, z];
    };
    function run(op, back) { var l = []; op.forEach(function (o) { a[o[0]] = back ? o[1] : o[2]; l.push([o[0] % W, Math.floor(o[0] / (W * D)), Math.floor(o[0] / W) % D]); }); count(); if (X.on) X.on(l); return l; }
    function act(op) { if (!op.length) return { ok: false, why: 'none' }; later = []; past.push(op); if (past.length > KEEP) past.shift(); return { ok: true, cells: run(op) }; }
    function ok(x, y, z) { return inside(x, y, z) && (!X.size || x >= X.size[0] && x < X.size[2] && z >= X.size[1] && z < X.size[3]); }
    function room(x, y, z) { var b = X.info(x, y, z); return ok(x, y, z) && (!code(x, y, z) || b && b.water); }
    // 置く。だめな時は why＝full（数の上限）・kagu（家具の上限）・out（土地の外・高すぎ）・space（ほかの物がある）・body（自分が立っている）
    X.put = function (x, y, z, id, r, body) {
      var b = BY[id]; if (!b) return { ok: false, why: 'none' }; r = b.s ? (r || 0) & 3 : 0; if (!ok(x, y, z)) return { ok: false, why: 'out' }; if (!room(x, y, z)) return { ok: false, why: 'space' };
      if (b.g === 'kagu' ? X.kagu >= KAGU : X.blocks >= MAX) return { ok: false, why: b.g === 'kagu' ? 'kagu' : 'full' };
      var o = other(x, y, z, b, r); if (b.long && o && !room(o[0], o[1], o[2])) for (var i = 1; i < 4; i++) { var q = other(x, y, z, b, (r + i) & 3); if (room(q[0], q[1], q[2])) { r = (r + i) & 3; o = q; break; } }   // 奥が空いていなければ、空いている向きへ
      if (o && !room(o[0], o[1], o[2])) return { ok: false, why: 'space' };
      if (body && !b.pass && [[x, y, z]].concat(o ? [o] : []).some(function (c) { return body(c[0], c[1], c[2]); })) return { ok: false, why: 'body' };
      var op = [[at(x, y, z), code(x, y, z), id * 4 + r]]; if (o) op.push([at(o[0], o[1], o[2]), code(o[0], o[1], o[2]), FILL * 4]); return act(op);
    };
    X.cut = function (x, y, z) {
      var p = X.root(x, y, z), b; x = p[0]; y = p[1]; z = p[2]; if (!ok(x, y, z) || !code(x, y, z)) return { ok: false, why: 'none' }; if (y < 1) return { ok: false, why: 'floor' };   // いちばん下の土は、こわせない
      b = X.info(x, y, z); var op = [[at(x, y, z), code(x, y, z), 0]], o = b && other(x, y, z, b, X.rot(x, y, z)); if (o) op.push([at(o[0], o[1], o[2]), code(o[0], o[1], o[2]), 0]); var r = act(op); r.id = b && b.id; return r;
    };
    // 向きを変える（やねの坂・家具だけ）
    X.turn = function (x, y, z) {
      var p = X.root(x, y, z), b = X.info(p[0], p[1], p[2]), r = X.rot(p[0], p[1], p[2]), i0 = at(p[0], p[1], p[2]); if (!b || !b.s) return { ok: false, why: 'none' };
      if (!b.long) return act([[i0, a[i0], b.id * 4 + (r + 1 & 3)]]);
      var o = other(p[0], p[1], p[2], b, r); for (var i = 1; i < 4; i++) { var q = other(p[0], p[1], p[2], b, r + i & 3); if (room(q[0], q[1], q[2])) return act([[i0, a[i0], b.id * 4 + (r + i & 3)], [at(o[0], o[1], o[2]), FILL * 4, 0], [at(q[0], q[1], q[2]), code(q[0], q[1], q[2]), FILL * 4]]); } return { ok: false, why: 'space' };
    };
    X.undo = function () { var op = past.pop(); if (!op) return { ok: false }; later.push(op); return { ok: true, cells: run(op, true) }; }; X.redo = function () { var op = later.pop(); if (!op) return { ok: false }; past.push(op); return { ok: true, cells: run(op) }; }; X.steps = function () { return past.length; }; X.again = function () { return later.length; };
    // ぬる：置いてあるブロックを、選んだブロックに替える（坂の向きは そのまま）。家具どうしは替えない
    X.dye = function (x, y, z, id) { var b = X.info(x, y, z), n = BY[id], i; if (!b || !n || b.g === 'kagu' || y < 1 || !ok(x, y, z)) return { ok: false, why: 'dye' }; if (n.g === 'kagu') return { ok: false, why: 'pick' }; if (b.id === id) return { ok: false, why: 'same' }; i = at(x, y, z); return act([[i, a[i], id * 4 + (n.s ? a[i] & 3 : 0)]]); };
    // まとめて置く（見本の家など）。[[x,y,z,id,向き]…]。1回の「もどす」で全部もどる。物がある所はとばす
    X.stamp = function (l, clear) {
      var seen = {}, op = []; function set(c, v) { var i = at(c[0], c[1], c[2]); if (seen[i]) seen[i][2] = v; else if (a[i] !== v) op.push(seen[i] = [i, a[i], v]); }
      if (clear) for (var i = 0; i < a.length; i++) { var v = i < W * D ? 8 : i < 2 * W * D ? 4 : 0; if (a[i] !== v) op.push(seen[i] = [i, a[i], v]); }
      l.forEach(function (c) { var b = BY[c[3]], r = c[4] || 0, o; if (!b || !ok(c[0], c[1], c[2])) return; var i = at(c[0], c[1], c[2]); if (!clear && a[i] && c[1] >= BASE) return; o = other(c[0], c[1], c[2], b, r); set(c, b.id * 4 + (b.s ? r : 0)); if (o) set(o, FILL * 4); }); return act(op);
    };
    X.clear = function () { return X.stamp([], true); };
    X.pack = function () { return pack(a); };
    // 立体の座標（1マス＝1、地面の上＝0）で、かべや床になるか。歩く時に使う。土地の外は、下が地面・まわりは見えないかべ
    X.solidAt = function (x, y, z) { x += W / 2; y += BASE; z += D / 2; if (x < 0 || x >= W || z < 0 || z >= D) return y < H + 6; if (y < 0) return true; if (y >= H) return false; var i = code(x, y, z) >> 2; if (i === FILL) { var p = X.root(x, y, z), q = X.info(p[0], p[1], p[2]); return !!q && !q.pass; } return !!BY[i] && !BY[i].pass; };
    // 画面の指の先にあるマスと、その面。o＝目の場所、d＝向き（どちらもマスの座標）、wet＝水にも当てる、cap＝この高さから上は無い物とする（中を見ている時）
    X.ray = function (o, d, wet, cap) {
      var p = [Math.floor(o[0]), Math.floor(o[1]), Math.floor(o[2])], st = d.map(function (v) { return v > 0 ? 1 : -1; }), td = d.map(function (v) { return v ? Math.abs(1 / v) : 1e9; }), t = d.map(function (v, i) { return v ? (v > 0 ? p[i] + 1 - o[i] : o[i] - p[i]) * td[i] : 1e9; }), n = [0, 0, 0], T = 0;
      for (var i = 0; i < 400; i++) { var k = code(p[0], p[1], p[2]); if (T && k && p[1] < (cap || H) && inside(p[0], p[1], p[2]) && (wet || !(BY[k >> 2] && BY[k >> 2].water))) return { cell: p, n: n, t: T }; var m = t[0] < t[1] ? t[0] < t[2] ? 0 : 2 : t[1] < t[2] ? 1 : 2; T = t[m]; if (T > 160) return null; p[m] += st[m]; t[m] += td[m]; n = [0, 0, 0]; n[m] = -st[m]; } return null;
    };
    return X;
  }

  // ---- はじめの土地：屋根と家具のある小さい家（はじめから自分の家がある。ぬる・こわす・足すで、自分の物にしていく）と、木 ----
  function start() {
    var l = [], q = function (x, y, z, k, r) { l.push([x, y + BASE, z, KEY[k].id, r || 0]); }, x, y, z;
    [[6, 9], [25, 21], [24, 8]].forEach(function (t) { for (y = 0; y < 2; y++) q(t[0], y, t[1], 'maruta'); [[2, 1], [3, 2], [4, 1], [5, 1], [6, 0]].forEach(function (k) { for (x = -k[1]; x <= k[1]; x++) for (z = -k[1]; z <= k[1]; z++) if (k[0] === 5 ? !x || !z : Math.abs(x) + Math.abs(z) < k[1] * 2) q(t[0] + x, k[0], t[1] + z, 'ha'); if (!k[1]) q(t[0], k[0], t[1], 'ha'); }); });
    for (x = 12; x < 19; x++) for (z = 12; z < 17; z++) q(x, -1, z, 'ita');
    for (y = 0; y < 3; y++) for (x = 12; x < 19; x++) for (z = 12; z < 17; z++) { if (x > 12 && x < 18 && z > 12 && z < 16 || x === 15 && z === 16 && y < 2) continue; q(x, y, z, (x === 12 || x === 18) && (z === 12 || z === 16) ? 'maruta' : y === 1 && (z === 14 || z === 16 && (x === 13 || x === 17)) ? 'glass' : 'shiro'); }
    for (x = 11; x < 20; x++) { q(x, 3, 16, 'akayane', 0); q(x, 4, 15, 'akayane', 0); q(x, 3, 12, 'akayane', 2); q(x, 4, 13, 'akayane', 2); q(x, 4, 14, 'akayaneb'); } [12, 18].forEach(function (x) { for (z = 13; z < 16; z++) q(x, 3, z, 'shiro'); });
    q(15, 0, 16, 'door'); q(13, 0, 14, 'bed'); q(17, 0, 13, 'tsukue'); q(16, 0, 13, 'isu', 1); q(15, 0, 13, 'lamp'); q(17, 0, 15, 'ueki'); for (z = 17; z < 23; z++) q(15, -1, z, 'ishidatami'); q(13, 0, 18, 'hana'); q(17, 0, 18, 'hana'); q(12, 0, 20, 'saku'); q(13, 0, 20, 'saku'); q(17, 0, 20, 'saku'); q(18, 0, 20, 'saku'); return l;
  }
  root.TochiCore = { W: W, H: H, D: D, BASE: BASE, MAX: MAX, KAGU: KAGU, FILL: FILL, LIST: LIST, BY: BY, KEY: KEY, GROUPS: GROUPS, DIR: DIR, make: make, unpack: unpack, start: start, solidCube: solidCube };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TochiCore;
})(typeof window !== 'undefined' ? window : globalThis);
