// 自分の家の地下（本人 12-28「地下も掘れるように・地下も作れるように」）。土地と同じ 32×32×18 の、もう1つの世界（記録は s.tochi.u）
//  地下1〜3階。はしごの部屋から始めて、「たたく」か「こわす」で 土と岩をほる。ほった所は ただの空き地で、ブロックは ふえない（ただで集まる道を作らない）
//  光る石は、問題を1つ解くと 取れる（1日に1回、また出る）。ほった所には、土地と同じように ブロックや家具を置ける（持っている数は 土地と いっしょに数える）
(function (root) {
  'use strict';
  var FL = [13, 8, 3], A = 13, B = 17, UP = [15, 13], DN = [17, 15], ORE = 5, HATCH = [9, 21.5], OUT = [6.4, 21.4], MURA = [13, 13], BY = [13, 15];   // MURA＝村への道の とびら（はしごの部屋の 左奥）、BY＝村から来た時に立つ所
    // FL＝階の床の上（マス）、A〜B＝はしごの部屋、ORE＝1つの階に出る光る石、HATCH＝外の入口（道の南の草の上。道の上だと、通るだけで入ってしまう）、OUT＝出てくる所
  function rnd(s) { return function () { s = s * 16807 % 2147483647; return s / 2147483647; }; }
  // はじめの形：全部 土と岩。はしごの部屋だけ空いている
  function fill(C, a) {
    var W = C.W, D = C.D, H = C.H, K = C.KEY, r = rnd(77), x, y, z, i, set = function (x, y, z, k) { a[y * W * D + z * W + x] = k ? K[k].id * 4 : 0; };
    for (y = 0; y < H; y++) for (z = 0; z < D; z++) for (x = 0; x < W; x++) set(x, y, z, y > 11 ? (r() < 0.05 ? 'n_iwa' : 'n_tsuchi') : y > 6 ? (r() < 0.05 ? 'n_tsuchi' : 'n_iwa') : 'n_kuro');
    FL.forEach(function (f, i) { for (x = A; x <= B; x++) for (z = A; z <= B; z++) { set(x, f - 1, z, 'n_yuka'); for (y = 0; y < 3; y++) set(x, f + y, z, ''); } set(UP[0], f, UP[1], 'n_ue'); set(A, f, B, 'n_akari'); set(B, f, A, 'n_akari'); if (i < 2) set(DN[0], f, DN[1], 'n_shita'); });
  }
  // 光る石を、まだ ほっていない所に 1つの階に ORE こまで出す。階の床の上（土と岩は1段だけ描くので、上から見える）。部屋の近くに1つは出す
  function grow(C, w, seed) {
    var r = rnd(seed % 2147483646 + 1), n = 0; r(); FL.forEach(function (f) {
      var have = 0, x, z, k, near = false; for (x = 1; x < 31; x++) for (z = 1; z < 31; z++) { var b = w.info(x, f, z); if (b && b.ore) { have++; if (Math.hypot(x - 15, z - 15) < 8) near = true; } }
      for (k = 0; k < 400 && have < ORE; k++) { var a = r() * 6.283, d = near || k > 120 ? 6 + r() * 9 : 4.5 + r() * 2.5; x = Math.round(15 + Math.cos(a) * d); z = Math.round(15 + Math.sin(a) * d); if (x < 2 || x > 29 || z < 2 || z > 29) continue; var p = w.info(x, f, z), q = w.info(x, f + 1, z); if (!p || !q || !p.nat || !q.nat || p.hard || q.hard || p.ore) continue; w.nature(x, f, z, C.KEY.n_hikari.id * 4); have++; n++; near = true; }
      // 全部ほってしまった階では、空いている床の上に出す（はしごの部屋と そのまわり、せまい道は あけておく）
      for (k = 0; k < 900 && have < ORE; k++) { x = 2 + Math.floor(r() * 28); z = 2 + Math.floor(r() * 28); if (x >= A - 1 && x <= B + 1 && z >= A - 1 && z <= B + 1 || w.id(x, f, z) || w.id(x, f + 1, z) || !w.id(x, f - 1, z) || w.id(x - 1, f, z) && w.id(x + 1, f, z) || w.id(x, f, z - 1) && w.id(x, f, z + 1)) continue; w.nature(x, f, z, C.KEY.n_hikari.id * 4); have++; n++; }
    }); return n;
  }
  // はしごで着く所（人の高さ2マス）。ここには 何も置けない＝着いた時に うまらない
  function way(x, y, z) { return (x === 15 && z === 15 || x === 16 && z === 16 || x === MURA[0] && z >= MURA[1] && z <= BY[1]) && FL.some(function (f) { return y === f || y === f + 1; }); }
  root.TochiChika = { OUT: OUT, MURA: MURA, BY: BY, way: way, FL: FL, A: A, B: B, UP: UP, DN: DN, ORE: ORE, HATCH: HATCH, fill: fill, grow: grow }; if (typeof module !== 'undefined' && module.exports) module.exports = root.TochiChika;
})(typeof window !== 'undefined' ? window : globalThis);
