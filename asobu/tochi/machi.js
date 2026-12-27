// 家のまわりの町の計算だけ（画面を知らない）。場所8つ・建物10種・住人のお願い。
// 決まり：問題を解く・冒険を進める・家具を買う で力がたまり、10ごとに建物が1つ建てられる。町は減らない・こわれない・待たせない。お願いは やらなくてもよく、やめても何も減らない
// 記録 d＝{ v: 1, p0: はじめて来た時の力, b: { 場所: [建物, なかよし] }, w: [引っこし中の [建物, なかよし]], q: 受けているお願い }
// 立体の座標は 土地と同じ（1マス＝1、土地は -16〜16、地面の上＝0）
(function (root) {
  'use strict';
  var C = root.TochiCore || typeof require !== 'undefined' && require('./core.js'), STEP = 10, EDGE = 38, S = 9;
  // 場所：x, z＝9×9マスの左奥、r＝向き（家のほうを向く）
  var LOTS = [[-4, 21, 2], [-4, -30, 0], [-30, -4, 1], [21, -4, 3], [-30, 21, 2], [21, 21, 2], [-30, -30, 0], [21, -30, 0]].map(function (l, i) { return { i: i, x: l[0], z: l[1], r: l[2] }; });
  function front(l) { var o = [[4.5, 10], [10, 4.5], [4.5, -1], [-1, 4.5]][l.r]; return [l.x + o[0], l.z + o[1]]; }   // 場所の前（住人が立つ所・道のそば）
  // ---- 建物：put(x,y,z,名前,向き) で 9×9 の中に積む。手前（家のほう）が z＝8 ----
  function house(p, wall, roof, top) {
    var x, y, z; for (x = 1; x < 8; x++) for (z = 1; z < 7; z++) p(x, 0, z, 'ita');
    for (y = 0; y < 3; y++) for (x = 1; x < 8; x++) for (z = 1; z < 7; z++) { if (x > 1 && x < 7 && z > 1 && z < 6) { if (!y) p(x, y, z, 'ita'); continue; } if (x === 4 && z === 6 && y < 2) continue; p(x, y, z, y === 1 && (x === 2 || x === 6) && z === 6 || y === 1 && z === 3 ? 'glass' : (x === 1 || x === 7) && (z === 1 || z === 6) ? 'maruta' : wall); }
    p(4, 0, 6, 'door'); for (x = 0; x < 9; x++) { for (var k = 0; k < 3; k++) { p(x, 3 + k, 6 - k, roof, 0); p(x, 3 + k, 1 + k, roof, 2); } } for (x = 1; x < 8; x += 6) { for (z = 2; z < 6; z++) p(x, 3, z, wall); p(x, 4, 3, wall); p(x, 4, 4, wall); }
    if (top) top(p);
  }
  var KIND = [
    { k: 'ie', n: '赤《あか》い やねの家《いえ》', who: 'kodomo', f: function (p) { house(p, 'shiro', 'akayane'); p(1, 0, 8, 'hana'); p(7, 0, 8, 'hana'); } },
    { k: 'hatake', n: '畑《はたけ》', who: 'hana', f: function (p) { for (var x = 0; x < 9; x++) for (var z = 0; z < 8; z++) { if (x === 0 || x === 8 || z === 0) p(x, 0, z, 'saku', x === 0 || x === 8 ? 1 : 0); else if (x % 2) { p(x, 0, z, 'tsuchi'); if (x === 3 ? z % 3 === 1 : x === 5 ? 1 : z % 2) p(x, 1, z, x === 3 ? 'kabocha' : x === 5 ? 'ninjin' : 'hana'); } } p(4, 0, 2, 'maruta'); p(4, 1, 2, 'c_ao'); p(3, 1, 2, 'ita'); p(5, 1, 2, 'ita'); p(4, 2, 2, 'shiro'); p(4, 3, 2, 'akayane', 0); } },
    { k: 'mise', n: '果物《くだもの》の店《みせ》', who: 'shonin', f: function (p) { var x, y, z; for (y = 0; y < 4; y++) { p(1, y, 2, 'maruta'); p(7, y, 2, 'maruta'); if (y < 3) { p(1, y, 6, 'maruta'); p(7, y, 6, 'maruta'); } } for (x = 1; x < 8; x++) { for (y = 0; y < 3; y++) if (x > 1 && x < 7) p(x, y, 2, 'ita'); p(x, 0, 5, 'ita'); p(x, 3, 6, x % 2 ? 'akayane' : 'kawara', 0); p(x, 4, 5, x % 2 ? 'akayane' : 'kawara', 0); for (z = 3; z < 5; z++) p(x, 4, z, x % 2 ? 'akayaneb' : 'kawarab'); p(x, 4, 2, x % 2 ? 'akayaneb' : 'kawarab'); } p(2, 1, 5, 'ringo'); p(3, 1, 5, 'banana'); p(4, 1, 5, 'ringo'); p(5, 1, 5, 'kabocha'); p(6, 1, 5, 'banana'); } },
    { k: 'kouen', n: '公園《こうえん》', who: 'yukiko', f: function (p) { p(2, 0, 4, 'suberidai', 0); p(6, 0, 2, 'maruta'); p(6, 1, 2, 'maruta'); for (var x = 5; x < 8; x++) for (var z = 1; z < 4; z++) { p(x, 2, z, 'ha'); p(x, 3, z, 'ha'); } p(6, 4, 2, 'ha'); p(5, 0, 6, 'isu'); p(6, 0, 6, 'isu'); p(0, 0, 0, 'hana'); p(1, 0, 0, 'hana'); p(8, 0, 6, 'hana'); p(0, 0, 7, 'hana'); p(3, 0, 0, 'funsui'); } },
    { k: 'ike', n: '池《いけ》と橋《はし》', who: 'tsuri', f: function (p) { for (var x = 0; x < 9; x++) for (var z = 1; z < 8; z++) { var e = x === 0 || x === 8 || z === 1 || z === 7; if (x === 4) { p(x, e ? 0 : 1, z, 'ita'); if (e) continue; } p(x, 0, z, e ? 'ishi' : 'mizu'); } p(3, 1, 1, 'saku', 1); p(5, 1, 1, 'saku', 1); p(1, 1, 1, 'hana'); p(7, 1, 7, 'hana'); p(0, 1, 4, 'ueki'); p(2, 0, 4, 'ha'); p(6, 0, 3, 'ha'); } },
    { k: 'pan', n: 'パンの店《みせ》', who: 'pati', f: function (p) { house(p, 'c_ki', 'akayane', function (p) { p(6, 5, 2, 'renga'); p(6, 6, 2, 'renga'); p(6, 7, 2, 'renga'); }); p(4, 2, 7, 'pankan'); p(2, 0, 7, 'pandai'); p(6, 0, 7, 'pandai'); p(1, 0, 8, 'ueki'); p(7, 0, 8, 'ueki'); } },
    { k: 'fusha', n: '風車《ふうしゃ》', who: 'hiko', f: function (p) { for (var y = 0; y < 6; y++) for (var x = 3; x < 6; x++) for (var z = 2; z < 5; z++) if (!(x === 4 && z === 4 && y < 2) && (x !== 4 || z !== 3)) p(x, y, z, 'shiro'); p(4, 0, 4, 'door'); for (var i = 3; i < 6; i++) { p(i, 6, 4, 'kawara', 0); p(i, 6, 2, 'kawara', 2); p(i, 6, 3, 'kawarab'); } p(4, 4, 5, 'maruta'); for (i = 1; i < 3; i++) { p(4 + i, 4 + i, 5, 'c_aka'); p(4 - i, 4 - i, 5, 'c_aka'); p(4 - i, 4 + i, 5, 'c_ki'); p(4 + i, 4 - i, 5, 'c_ki'); } p(1, 0, 7, 'hana'); p(7, 0, 7, 'hana'); } },
    { k: 'tosho', n: '図書館《としょかん》', who: 'sensei', f: function (p) { var x, y, z; for (y = 0; y < 5; y++) for (x = 0; x < 9; x++) for (z = 1; z < 7; z++) { if (x > 0 && x < 8 && z > 1 && z < 6) continue; if (x === 4 && z === 6 && y < 2) continue; p(x, y, z, x % 2 && y > 0 && y < 4 && x !== 4 && z === 6 ? 'glass' : y === 4 ? 'ishi' : 'renga'); } for (x = 0; x < 9; x++) for (z = 1; z < 7; z++) p(x, 5, z, x === 0 || x === 8 || z === 1 || z === 6 ? 'ishi' : 'shiro'); p(4, 0, 6, 'door'); [1, 2, 3, 5, 6, 7].forEach(function (x) { p(x, 0, 2, 'tana'); p(x, 1, 2, 'tana'); }); [3, 5].forEach(function (x) { p(x, 6, 4, 'c_aka'); }); p(1, 0, 8, 'ueki'); p(7, 0, 8, 'ueki'); } },
    { k: 'tokei', n: '時計《とけい》の塔《とう》', who: 'hoshi', f: function (p) { for (var y = 0; y < 6; y++) for (var x = 3; x < 6; x++) for (var z = 3; z < 6; z++) if ((x !== 4 || z !== 4) && !(x === 4 && z === 5 && y < 2)) p(x, y, z, x === 4 ? 'renga' : 'ishi'); p(4, 0, 5, 'door'); for (x = 3; x < 6; x++) { for (y = 2; y < 5; y++) p(x, y, 6, x === 4 && y > 2 || x === 5 && y === 3 ? 'c_kuro' : 'shiro'); p(x, 6, 5, 'kawara', 0); p(x, 6, 3, 'kawara', 2); p(x, 6, 4, 'kawarab'); } p(4, 7, 4, 'c_ki'); p(2, 0, 7, 'lamp'); p(6, 0, 7, 'lamp'); } },
    { k: 'ie2', n: 'ピンクの家《いえ》', who: 'gaka', f: function (p) { house(p, 'c_pink', 'kawara'); p(1, 0, 8, 'ueki'); p(7, 0, 8, 'ueki'); } }
  ], BY = {}; KIND.forEach(function (k) { BY[k.k] = k; });
  var memo = {};
  // 建物のマス：'x,y,z' → 番号*4＋向き（場所の向き r に回してある。x,z は 0〜8）。なかよし1つごとに、手前に花が増える
  function cells(kind, r, love) {
    var key = kind + r + (love || 0); if (memo[key]) return memo[key]; var o = {}, spin = function (x, z) { for (var i = 0; i < r; i++) { var t = x; x = z; z = S - 1 - t; } return [x, z]; };
    function put(x, y, z, k, t) { var b = C.KEY[k], q = spin(x, z), v = (t || 0) + r & 3; o[q[0] + ',' + y + ',' + q[1]] = b.id * 4 + (b.s ? v : 0); if (b.tall) o[q[0] + ',' + (y + 1) + ',' + q[1]] = C.FILL * 4 + (b.pass ? 1 : 0); if (b.long) { var d = C.DIR[v]; o[(q[0] - d[0]) + ',' + y + ',' + (q[1] - d[2])] = C.FILL * 4; } }
    BY[kind].f(put); [[0, 8], [8, 8], [2, 8]].slice(0, love || 0).forEach(function (c) { put(c[0], 0, c[1], 'hana'); }); return memo[key] = o;
  }

  // ---- お願い：土地で まだ使っていない色のブロックで たのむ（前からある物と まざらない）。lv＝0 5・6さい（数えるだけ）、1〜4 学年 ----
  var HUE = [20, 21, 22, 23, 24, 25, 26, 27, 28, 29];
  function pickAsk(W, lv, seed) {
    var n = seed * 7919 % 2147483647 || 1, R = function (k) { n = n * 16807 % 2147483647; return n % k; }, use = {}, i; for (i = 0; i < W.a.length; i++) use[W.a[i] >> 2] = 1;
    var free = HUE.filter(function (h) { return !use[h]; }); if (!free.length) return null; var h = free[R(free.length)], t = lv < 1 ? 0 : lv < 2 ? R(4) < 3 ? 0 : 2 : R(3);
    if (t === 2 && free.length < 2) t = 1; if (t === 2) { var g = free.filter(function (x) { return x !== h; }); return { t: 'sym', h: h, g: g[R(g.length)], n: 6 }; }
    if (t === 1 && lv > 1) { var a = 2 + R(lv > 2 ? 3 : 2), b = a + 1 + R(lv > 2 ? 3 : 2); return { t: 'rect', h: h, a: a, b: b }; }
    return { t: 'count', h: h, n: lv < 1 ? 2 + R(4) : lv < 2 ? 6 + R(5) : 11 + R(8) };
  }
  // できたか。why＝less 足りない・more 多い・shape 形がちがう
  function check(W, q) { var r = look(W, q); r.n = 0; for (var i = 0; i < W.a.length; i++) { var v = W.a[i] >> 2; if (v === q.h || q.g && v === q.g) r.n++; } return r; }   // n＝いま置いてある数
  function look(W, q) {
    var l = [], hs = [q.h, q.g]; for (var i = 0; i < W.a.length; i++) { var v = W.a[i] >> 2; if (v === q.h || q.g && v === q.g) l.push([i % C.W, Math.floor(i / (C.W * C.D)), Math.floor(i / C.W) % C.D, v]); }
    if (q.t === 'count') return { ok: l.length === q.n, why: l.length < q.n ? 'less' : 'more' };
    var lo = [0, 1, 2].map(function (k) { return Math.min.apply(null, l.map(function (c) { return c[k]; })); }), hi = [0, 1, 2].map(function (k) { return Math.max.apply(null, l.map(function (c) { return c[k]; })); }), sz = [0, 1, 2].map(function (k) { return l.length ? hi[k] - lo[k] + 1 : 0; });
    if (q.t === 'rect') { var s = sz.slice().sort(function (a, b) { return a - b; }), n = q.a * q.b; return { ok: l.length === n && s[0] === 1 && s[1] === q.a && s[2] === q.b, why: l.length < n ? 'less' : l.length > n ? 'more' : 'shape' }; }
    var both = hs.every(function (h) { return l.some(function (c) { return c[3] === h; }); }), map = {}; l.forEach(function (c) { map[c.join()] = 1; }); if (l.length < q.n || !both) return { ok: false, why: 'less' };
    return { ok: [0, 2].some(function (k) { return sz[k] > 1 && l.every(function (c) { var m = c.slice(); m[k] = lo[k] + hi[k] - c[k]; return map[m.join()]; }); }), why: 'shape' };   // 左右（どの向きから見てもよい）で同じ
  }

  function make(d, power, lv) {
    d = d && d.v === 1 && d.b ? d : { v: 1, p0: power || 0, b: {}, w: [], q: null }; var M = { d: d, lv: lv || 0 }; power = Math.max(power || 0, d.p0); d.w = d.w || [];
    M.up = function () { return Math.max(0, power - d.p0); };
    M.made = function () { return Math.min(LOTS.length, 1 + Math.floor(M.up() / STEP)); };   // はじめの1つは、すぐ建てられる
    M.count = function () { return Object.keys(d.b).length; }; M.stock = function () { return Math.max(d.w.length, M.made() - M.count()); };
    M.step = function () { return M.made() >= LOTS.length ? null : M.up() % STEP; };
    M.offer = function () { if (d.w.length) return d.w.map(function (w) { return w[0]; }); var on = Object.keys(d.b).map(function (i) { return d.b[i][0]; }); return KIND.filter(function (k) { return on.indexOf(k.k) < 0; }).slice(0, 3).map(function (k) { return k.k; }); };
    M.build = function (i, k) { if (d.b[i] || !LOTS[i] || M.stock() < 1 || M.offer().indexOf(k) < 0) return false; var w = d.w.filter(function (x) { return x[0] === k; })[0]; if (w) d.w.splice(d.w.indexOf(w), 1); d.b[i] = [k, w ? w[1] : 0]; return true; };
    M.move = function (i) { if (!d.b[i]) return false; d.w.push(d.b[i]); delete d.b[i]; return true; };        // 引っこし：なかよしは残る。お願いも残る
    M.at = function (i) { return d.b[i] ? { kind: BY[d.b[i][0]], love: d.b[i][1], cells: cells(d.b[i][0], LOTS[i].r, d.b[i][1]) } : null; };
    M.solid = function (x, y, z) {
      if (y < 0) return true; if (x < -EDGE || x >= EDGE || z < -EDGE || z >= EDGE) return y < 24;
      var ex = x === -17 || x === 16, ez = z === -17 || z === 16; if (x >= -17 && x <= 16 && z >= -17 && z <= 16 && (ex || ez)) return y < 24 && !(ex ? z >= -2 && z < 2 : x >= -2 && x < 2);   // 土地のまわりの さく。東西南北のまん中が門
      for (var i = 0; i < LOTS.length; i++) { var l = LOTS[i], X = x - l.x, Z = z - l.z; if (X < 0 || Z < 0 || X >= S || Z >= S) continue; if (!d.b[i]) return X === 4 && Z === 4 && y < 1; var v = M.at(i).cells[X + ',' + y + ',' + Z]; if (v == null) return false; if (v >> 2 === C.FILL) return !(v & 1); return !C.BY[v >> 2].pass; }
      return false;
    };
    M.ask = function (i) { var b = d.b[i]; if (!b || b[1] >= 3) return null; return M._w ? pickAsk(M._w, M.lv, (i + 1) * 31 + b[1] * 7 + b[0].length * 101 + M.up()) : null; };
    M.love = function (k) { for (var i in d.b) if (d.b[i][0] === k) { d.b[i][1] = Math.min(3, d.b[i][1] + 1); return +i; } return -1; };
    return M;
  }
  root.TochiMachi = { LOTS: LOTS, KIND: KIND, BY: BY, SIZE: S, STEP: STEP, front: front, make: make, cells: cells, check: check, pickAsk: pickAsk }; if (typeof module !== 'undefined' && module.exports) module.exports = root.TochiMachi;
})(typeof window !== 'undefined' ? window : globalThis);
