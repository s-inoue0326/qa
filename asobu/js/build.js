// 設計図の計算だけ（画面を知らない）。kind＝see 見本の立体をまねる／turn 見本と向きがちがう（はじめから少し積んである）／view うえ・まえ・よこの図から作る
// cells＝[[x,y,z],…]、しき地は4×4。どの段も、見えない所にブロックがかくれた形は出さない
(function (root) {
  'use strict';
  function key(c) { return c[0] + ',' + c[1] + ',' + c[2]; }
  function rot(l, q) { l = l.map(function (c) { return c.slice(); }); for (; q > 0; q--) l = l.map(function (c) { return [3 - c[1], c[0], c[2]]; }); return l; }
  function low(l, i) { return Math.min.apply(null, l.map(function (c) { return c[i]; })); }
  function high(l, i) { return Math.max.apply(null, l.map(function (c) { return c[i]; })); }
  function shift(l, x, y) { return l.map(function (c) { return [c[0] + x, c[1] + y, c[2]]; }); }
  function norm(l) { return shift(l, -low(l, 0), -low(l, 1)); }
  function same(a, b) { return a.length === b.length && norm(a).map(key).sort().join() === norm(b).map(key).sort().join(); }
  function tall(l) { var h = {}; l.forEach(function (c) { var k = c[0] + ',' + c[1]; h[k] = Math.max(h[k] || 0, c[2] + 1); }); return function (x, y) { return h[x + ',' + y] || 0; }; }
  // 見本の向き（手前が右下と左下）で、どの列も てっぺんが見え、空の所に列がかくれていないか
  function clear(l) {
    var h = tall(l), ok = true; for (var x = 0; x < 4; x++) for (var y = 0; y < 4; y++) { var z = h(x, y); if (!z) continue; if (h(x + 1, y) > z && h(x, y + 1) > z) ok = false; for (var k = 1; k < 4; k++) if (h(x + k, y + k) >= z + k) ok = false; }
    return ok;
  }
  function turns(l) { for (var q = 1; q < 4; q++) if (same(l, rot(l, q))) return true; return false; }   // まわしても同じ形か
  function grow(rnd, n, max) {
    var l = [[1 + Math.floor(rnd() * 2), 1 + Math.floor(rnd() * 2), 0]], h;
    while (l.length < n) { h = tall(l); var o = []; for (var x = 0; x < 4; x++) for (var y = 0; y < 4; y++) { var z = h(x, y); if (z >= max) continue; if (z) o.push([x, y, z], [x, y, z]); else if (h(x - 1, y) || h(x + 1, y) || h(x, y - 1) || h(x, y + 1)) o.push([x, y, 0]); } l.push(o[Math.floor(rnd() * o.length)]); }
    return l;
  }
  function make(rnd, n, kind) {
    for (var i = 0; i < 3000; i++) {
      var l = grow(rnd, n, kind === 'view' ? 3 : 4); if (!clear(l) || high(l, 2) < 1 || low(l, 0) === high(l, 0) || low(l, 1) === high(l, 1) || (kind === 'turn' && turns(l))) continue;
      l = shift(norm(l), Math.floor((3 - high(l, 0) + low(l, 0)) / 2), Math.floor((3 - high(l, 1) + low(l, 1)) / 2));
      return { kind: kind, n: n, cells: l, fix: kind === 'turn' ? rot(l, 1 + Math.floor(rnd() * 3)).slice(0, Math.max(2, Math.round(n * 0.4))) : [] };
    }
    return null;
  }
  // うえ＝[x,y]、まえ＝手前（y の大きい側）から見た［よこ, 高さ］、よこ＝右（x の大きい側）から見た［よこ, 高さ］
  function views(l) {
    l = norm(l); var Y = high(l, 1), u = function (a) { var o = {}; a.forEach(function (c) { o[c.join()] = c; }); return Object.keys(o).sort().map(function (k) { return o[k]; }); };
    return [u(l.map(function (c) { return [c[0], c[1]]; })), u(l.map(function (c) { return [c[0], c[2]]; })), u(l.map(function (c) { return [Y - c[1], c[2]]; }))];
  }
  // ちがう所の数。see・turn は 置く場所や向きがちがっても、いちばん合う重ね方で数える。view は 3つの図のうち合っていない数
  function check(p, l) {
    if (p.kind === 'view') { var a = views(p.cells), b = views(l), ok = a.map(function (v, i) { return JSON.stringify(v) === JSON.stringify(b[i]); }); return { miss: ok.filter(function (o) { return !o; }).length, ok: ok }; }
    var best = 0, has = {}; l.forEach(function (c) { has[key(c)] = 1; });
    for (var q = 0; q < 4; q++) { var r = rot(p.cells, q); for (var x = -3; x < 4; x++) for (var y = -3; y < 4; y++) best = Math.max(best, shift(r, x, y).filter(function (c) { return has[key(c)]; }).length); }
    return { miss: p.n - best };
  }
  var X = { make: make, views: views, check: check, same: same, rot: rot, clear: clear }; if (typeof module !== 'undefined' && module.exports) module.exports = X; else root.Plan = X;
})(this);
