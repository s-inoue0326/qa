// 設計図の計算だけ（画面を知らない）。設計図は「見本と同じ形を、同じ向き・同じ場所にまねる」1種類だけ（本人 2026-12-30「設計図を真似るだけにしてください」）
// cells＝[[x,y,z],…]、しき地は4×4。見えない所にブロックがかくれた形は出さない。前にあった「向きちがい」「3つの図」「自分で考える」は無くした。その途中の家は fit で見本を合わせて続ける
(function (root) {
  'use strict';
  function key(c) { return c[0] + ',' + c[1] + ',' + c[2]; }
  function rot(l, q) { l = l.map(function (c) { return c.slice(); }); for (; q > 0; q--) l = l.map(function (c) { return [3 - c[1], c[0], c[2]]; }); return l; }
  function low(l, i) { return Math.min.apply(null, l.map(function (c) { return c[i]; })); }
  function high(l, i) { return Math.max.apply(null, l.map(function (c) { return c[i]; })); }
  function shift(l, x, y) { return l.map(function (c) { return [c[0] + x, c[1] + y, c[2]]; }); }
  function norm(l) { return shift(l, -low(l, 0), -low(l, 1)); }
  function tall(l) { var h = {}; l.forEach(function (c) { var k = c[0] + ',' + c[1]; h[k] = Math.max(h[k] || 0, c[2] + 1); }); return function (x, y) { return h[x + ',' + y] || 0; }; }
  // 見本の向き（手前が右下と左下）で、どの列も てっぺんが見え、空の所に列がかくれていないか
  function clear(l) {
    var h = tall(l), ok = true; for (var x = 0; x < 4; x++) for (var y = 0; y < 4; y++) { var z = h(x, y); if (!z) continue; if (h(x + 1, y) > z && h(x, y + 1) > z) ok = false; for (var k = 1; k < 4; k++) if (h(x + k, y + k) >= z + k) ok = false; }
    return ok;
  }
  function grow(rnd, n, max, l) {   // l＝もう置いてある分（無ければ、まん中の1つから）
    l = l && l.length ? l.slice() : [[1 + Math.floor(rnd() * 2), 1 + Math.floor(rnd() * 2), 0]]; var h;
    while (l.length < n) { h = tall(l); var o = []; for (var x = 0; x < 4; x++) for (var y = 0; y < 4; y++) { var z = h(x, y); if (z >= max) continue; if (z) o.push([x, y, z], [x, y, z]); else if (h(x - 1, y) || h(x + 1, y) || h(x, y - 1) || h(x, y + 1)) o.push([x, y, 0]); } if (!o.length) { max++; continue; } l.push(o[Math.floor(rnd() * o.length)]); }
    return l;
  }
  // h＝いちばん高い所の段の数（低い段の子は2段まで）。作れない時だけ1段ずつ上げる
  function make(rnd, n, h) {
    for (h = Math.max(h || 4, Math.ceil(n / 9) + 1); h < 6; h++) for (var i = 0; i < 1500; i++) {
      var l = grow(rnd, n, h); if (!clear(l) || high(l, 2) < 1 || low(l, 0) === high(l, 0) || low(l, 1) === high(l, 1)) continue;
      return { kind: 'see', n: n, cells: shift(norm(l), Math.floor((3 - high(l, 0) + low(l, 0)) / 2), Math.floor((3 - high(l, 1) + low(l, 1)) / 2)), fix: [] };
    }
    return null;
  }
  function inside(l, has) { return has.every(function (c) { return l.some(function (d) { return key(c) === key(d); }); }); }
  // 途中の家に、見本を合わせる（置いた分は1つも減らさない）。①今の見本のまま続けられる ②見本を回すかずらせば合う ③どれも合わなければ、置いた形の続きになる見本を作る
  function fit(rnd, p, cells, n) {
    if (p && p.kind === 'see' && inside(p.cells, cells)) return p; if (p) n = p.n; n = Math.max(n, cells.length); var l, i, q, x, y, r;
    if (p && cells.length) for (q = 0; q < 4; q++) { r = norm(rot(p.cells, q)); for (x = 0; x <= 3 - high(r, 0); x++) for (y = 0; y <= 3 - high(r, 1); y++) if (inside(l = shift(r, x, y), cells)) return { kind: 'see', n: n, cells: l, fix: [] }; }
    if (!cells.length) return make(rnd, n); for (i = 0; i < 1500; i++) if (clear(l = grow(rnd, n, 4, cells))) break; return { kind: 'see', n: n, cells: l, fix: [] };
  }
  // 次に置く所：下の段から、奥から手前へ。どの列から積んでもよいので、もう置いた列は飛ばす
  function next(p, cells) { return p.cells.filter(function (c) { return !inside(cells, [c]); }).sort(function (a, b) { return a[2] - b[2] || a[0] + a[1] - b[0] - b[1] || a[0] - b[0]; })[0] || null; }
  function can(p, c) { return inside(p.cells, [c]); }   // 見本に、その所のブロックがあるか
  var X = { make: make, fit: fit, next: next, can: can, rot: rot, clear: clear }; if (typeof module !== 'undefined' && module.exports) module.exports = X; else root.Plan = X;
})(this);
