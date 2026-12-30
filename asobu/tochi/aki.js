// 冒険の地図の「あき地」に家を建てる時の、小さい土地（見本。12-30 お子さんの声「外でも、家を建てたいです」）
// 自分の家（tochi.js）と同じブロック・同じ道具で、9×9の中だけに建てる。まわりは、地図の その場所の景色（川と橋）。建てた家は pic() で1枚の絵にして、地図に立てる
(function (root) {
  'use strict';
  var SZ = [11, 11, 20, 20], WX = 9;                                             // 使える所（x0,z0,x1,z1）。x が WX より小さい所は川
  function fill(C, a) {
    var W = C.W, x, z, k, up; for (z = 0; z < C.D; z++) for (x = 0; x < W; x++) {
      var path = z >= 23 && z < 26, river = x >= 3 && x < WX; k = river ? path ? 'ita' : 'mizu' : path ? A.g === 'suna' ? 'tsuchi' : 'suna' : A.g || 'kusa';
      a[z * W + x] = C.KEY[river ? 'suna' : 'tsuchi'].id * 4; a[W * C.D + z * W + x] = C.KEY[k].id * 4;
    }
  }
  function deco(C) {
    var o = {}, p = function (x, y, z, k, r) { o[x + ',' + (y + C.BASE) + ',' + z] = C.KEY[k].id * 4 + (r || 0); }, i;
    for (i = SZ[0] - 1; i <= SZ[2]; i++) { p(i, 0, SZ[1] - 1, 'saku'); if (i < 14 || i > 16) p(i, 0, SZ[3], 'saku'); } for (i = SZ[1]; i < SZ[3]; i++) { p(SZ[0] - 1, 0, i, 'saku', 1); p(SZ[2], 0, i, 'saku', 1); }
    [[1, 5], [1, 17], [25, 6], [28, 13], [14, 3], [21, 4], [27, 20], [5, -2], [24, 29], [12, 30]].forEach(function (t) { if (t[1] < 0) return; for (var y = 0; y < 2; y++) p(t[0], y, t[1], 'maruta'); [[2, 2], [3, 2], [4, 1], [5, 0]].forEach(function (k) { for (var x = -k[1]; x <= k[1]; x++) for (var z = -k[1]; z <= k[1]; z++) if (Math.abs(x) + Math.abs(z) < k[1] * 2 || !k[1]) p(t[0] + x, k[0], t[1] + z, 'ha'); }); });
    [[10, 21], [21, 9], [23, 21], [17, 21], [2, 28], [10, 28]].forEach(function (q) { p(q[0], 0, q[1], 'hana'); }); for (i = 3; i < WX; i++) { p(i, 0, 23, 'saku'); p(i, 0, 25, 'saku'); } return o;
  }
  var A = { size: SZ, fill: fill, view: function (V, C, scene) { V.fence.visible = false; var g = V.lot(deco(C)); g.position.set(-C.W / 2, -C.BASE, -C.D / 2); scene.add(g); } };
  // 地図に立てる絵：正面の少し上から（地図の部品と同じ向き）。9マス＝地図の3マス。u＝地図1マスの点の数、dn＝足もとより下
  A.pic = function (T3, ren, V, C, W, day) {
    var o = {}, x, y, z, v, N = 4, u = 96, w = 480, h = 480; for (y = C.BASE; y < C.H; y++) for (z = SZ[1]; z < SZ[3]; z++) for (x = SZ[0]; x < SZ[2]; x++) if ((v = W.id(x, y, z))) o[(x - SZ[0]) + ',' + (y - C.BASE) + ',' + (z - SZ[1])] = v * 4 + W.rot(x, y, z);
    var g = V.lot(o), s = new T3.Scene(), hw = w / u * 3 / 2, a = 0.86, cam = new T3.OrthographicCamera(-hw, hw, hw * 2 * h / w - 1.5, -1.5, 0.1, 120), rt = new T3.WebGLRenderTarget(w, h), px = new Uint8Array(w * h * 4), c = document.createElement('canvas'), q = c.getContext('2d'), im, i, j;
    rt.texture.colorSpace = T3.SRGBColorSpace; rt.samples = N; s.add(g); g.position.set(-4.5, 0, -9); cam.position.set(0, 40 * Math.sin(a), 40 * Math.cos(a)); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    var ca = ren.getClearAlpha(); V.day(true); ren.setClearAlpha(0); ren.setRenderTarget(rt); ren.clear(); ren.render(s, cam); ren.readRenderTargetPixels(rt, 0, 0, w, h, px); ren.setRenderTarget(null); ren.setClearAlpha(ca); V.day(day); V.unlot(g); rt.dispose();
    c.width = w; c.height = h; im = q.createImageData(w, h); for (j = 0; j < h; j++) for (i = 0; i < w * 4; i++) im.data[j * w * 4 + i] = px[(h - 1 - j) * w * 4 + i]; q.putImageData(im, 0, 0);
    var k = document.createElement('canvas'), f = h - 48; k.width = w; k.height = h; var m = k.getContext('2d'); m.setTransform(1, 0, -0.42, 0.5, f * 0.42, f * 0.5 - 6); m.drawImage(c, 0, 0); m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-in'; m.fillStyle = 'rgba(20,45,20,.3)'; m.fillRect(0, 0, w, h); q.globalCompositeOperation = 'destination-over'; q.drawImage(k, 0, 0);   /* 影は右上へ のびる（地図の部品と同じ） */
    return c.toDataURL('image/webp', 0.9);
  };
  root.TochiAki = A;
})(typeof window !== 'undefined' ? window : globalThis);
