// 冒険の地図の好きな所に家を建てる時の、小さい土地（見本。12-30 お子さんの声「外でも、家を建てたいです」、本人「作りたいところで作ればいい」。置ける所は js/aki.js）
// 自分の家（tochi.js）と同じブロック・同じ道具で、9×9の中だけに建てる。まわりは、地図の その場所の景色（TochiAki.at で決める）。建てた家は pic() で1枚の絵にして、地図に立てる
(function (root) {
  'use strict';
  var SZ = [11, 11, 20, 20], MAP = null, AT = [0, 0], G = 'kusa', GI = 'kusa', KIND = { ':': 'suna', '=': 'ishidatami', '~': 'mizu', '-': 'ita' };   // SZ＝使える所（x0,z0,x1,z1）
  // ブロックの場所 → 地図のマス。地図の1マス＝ブロック3つ。しき地の手前（z=20）が、家の前のマス
  function tx(x) { return AT[0] - 1 + Math.floor((x - SZ[0]) / 3); }
  function tz(z) { return z >= SZ[3] ? AT[1] + 1 + Math.floor((z - SZ[3]) / 3) : z >= SZ[1] ? AT[1] - 1 + Math.floor((z - SZ[1]) / 4.5) : AT[1] - 2 - Math.floor((SZ[1] - 1 - z) / 3); }
  function lot(x, z, m) { return x >= SZ[0] - m && x < SZ[2] + m && z >= SZ[1] - m && z < SZ[3] + m; }
  function ch(x, z) { return lot(x, z, 0) || !MAP ? '.' : MAP.tile(tx(x), tz(z)); }
  function fill(C, a) {
    var W = C.W, x, z, k; for (z = 0; z < C.D; z++) for (x = 0; x < W; x++) {
      var g = lot(x, z, 0) ? GI : G; k = KIND[ch(x, z)] || (z >= SZ[3] && ch(x, z) === '#' ? 'ishi' : g); if (k === 'suna' && g === 'suna') k = 'tsuchi'; a[z * W + x] = C.KEY[k === 'mizu' || k === 'ita' ? 'suna' : 'tsuchi'].id * 4; a[W * C.D + z * W + x] = C.KEY[k].id * 4;
    }
  }
  // まわりに立つ物（さわれない景色）：地図の木・岩・花・橋の さく。手前は、建てる時のじゃまにならないよう 低くする
  function deco(C) {
    var o = {}, x, y, z, c, i, r, n = 0, p = function (x, y, z, k, r) { if (x >= 0 && z >= 0 && x < C.W && z < C.D && !lot(x, z, 1) || k === 'saku') o[x + ',' + (y + C.BASE) + ',' + z] = C.KEY[k].id * 4 + (r || 0); };
    for (x = 0; x < C.W; x++) for (z = 0; z < C.D; z++) {
      c = ch(x, z); if (lot(x, z, 1)) continue; var X = tx(x), Z = tz(z), mid = (x - SZ[0] + 33) % 3 === 1 && (z >= SZ[3] ? (z - SZ[3]) % 3 === 1 : z < SZ[1] ? (SZ[1] - 1 - z) % 3 === 1 : (z - SZ[1]) % 4 === 1); r = (X * 7 + Z * 13 + X * Z) & 15;
      if (c === '#') { i = z >= SZ[3] ? 0 : 2 + (r + (x % 3) * (z % 3)) % 2; for (y = 0; y < i; y++) p(x, y, z, 'ishi'); }
      else if (c === 'o' && mid) { p(x, 0, z, 'ishi'); p(x + 1, 0, z, 'ishi'); p(x, 0, z + 1, 'ishi'); p(x, 1, z, 'ishi'); }
      else if (c === '*' && mid) { p(x, 0, z, 'hana'); p(x + 1, 0, z - 1, 'hana'); } else if (c === ',' && mid) p(x, 0, z, 'hana');
      else if (c === '-' && MAP.tile(X, Z - 1) === '~' && tz(z - 1) !== Z) p(x, 0, z, 'saku'); else if (c === '-' && MAP.tile(X, Z + 1) === '~' && tz(z + 1) !== Z) p(x, 0, z, 'saku');
      else if (c === 'T' && mid) { if (z >= SZ[3]) { for (i = -1; i < 2; i++) for (y = -1; y < 2; y++) p(x + i, 0, z + y, 'ha'); if (r & 1) p(x, 1, z, 'ha'); continue; } if ((X + Z) & 1) { p(x, 0, z, 'ha'); p(x + 1, 0, z, 'ha'); continue; } n++; i = r % 3; for (y = 0; y < 2 + i; y++) p(x, y, z, 'maruta'); [[2 + i, 2], [3 + i, 2], [4 + i, 1], [5 + i, 0]].forEach(function (q) { for (var u = -q[1]; u <= q[1]; u++) for (var v = -q[1]; v <= q[1]; v++) if (Math.abs(u) + Math.abs(v) < q[1] * 2 || !q[1]) p(x + u, q[0], z + v, G === 'yuki' && q[1] < 2 ? 'yuki' : 'ha'); }); }
    }
    for (i = SZ[0] - 1; i <= SZ[2]; i++) { p(i, 0, SZ[1] - 1, 'saku'); if (i < 14 || i > 16) p(i, 0, SZ[3], 'saku'); } for (i = SZ[1]; i < SZ[3]; i++) { p(SZ[0] - 1, 0, i, 'saku', 1); p(SZ[2], 0, i, 'saku', 1); } return o;
  }
  var A = { size: SZ, fill: fill, at: function (m, at, skin, ie) { var K = { sabaku: 'suna', yuki: 'yuki' }; MAP = m; AT = at; G = K[skin] || 'kusa'; GI = ie ? K[ie] || 'kusa' : G; }, view: function (V, C, scene) { V.fence.visible = false; var g = V.lot(deco(C)); g.position.set(-C.W / 2, -C.BASE, -C.D / 2); scene.add(g); } };
  // 地図に立てる絵：正面の少し上から（地図の部品と同じ向き）。9マス＝地図の3マス。u＝地図1マスの点の数、dn＝足もとより下
  A.pic = function (T3, ren, V, C, W, day) {
    var o = {}, x, y, z, v, H = 0, N = 4, u = 96, w = 480, h; for (y = C.BASE; y < C.H; y++) for (z = SZ[1]; z < SZ[3]; z++) for (x = SZ[0]; x < SZ[2]; x++) if ((v = W.id(x, y, z)) && (H = Math.max(H, y - C.BASE + 1))) o[(x - SZ[0]) + ',' + (y - C.BASE) + ',' + (z - SZ[1])] = v * 4 + W.rot(x, y, z);
    if (W.nuri().length) { H = H || 1; y = C.BASE - 1; for (z = SZ[1]; z < SZ[3]; z++) for (x = SZ[0]; x < SZ[2]; x++) if (v = W.id(x, y, z)) o[(x - SZ[0]) + ',-1,' + (z - SZ[1])] = v * 4 + W.rot(x, y, z); }   // 地面をぬった家は、しき地の地面を全部写す（ぬった所だけだと、地図の茶色い土台が すき間から見える）
    h = 48 + Math.max(300, Math.ceil((2.4 + H * 0.225) * u)); var g = V.lot(o), s = new T3.Scene(), hw = w / u * 3 / 2, a = 0.86, cam = new T3.OrthographicCamera(-hw, hw, hw * 2 * h / w - 1.5, -1.5, 0.1, 120), rt = new T3.WebGLRenderTarget(w, h), px = new Uint8Array(w * h * 4), c = document.createElement('canvas'), q = c.getContext('2d'), im, i, j;
    rt.texture.colorSpace = T3.SRGBColorSpace; rt.samples = N; s.add(g); g.position.set(-4.5, 0, -9); cam.position.set(0, 40 * Math.sin(a), 40 * Math.cos(a)); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    var ca = ren.getClearAlpha(); try { V.day(true); ren.setClearAlpha(0); ren.setRenderTarget(rt); ren.clear(); ren.render(s, cam); ren.readRenderTargetPixels(rt, 0, 0, w, h, px); } finally { ren.setRenderTarget(null); ren.setClearAlpha(ca); V.day(day); V.unlot(g); rt.dispose(); }   // 途中で失敗しても、描く先を画面へ戻す
    c.width = w; c.height = h; im = q.createImageData(w, h); for (j = 0; j < h; j++) for (i = 0; i < w * 4; i++) im.data[j * w * 4 + i] = px[(h - 1 - j) * w * 4 + i]; q.putImageData(im, 0, 0);
    var k = document.createElement('canvas'), f = h - 48; k.width = w; k.height = h; var m = k.getContext('2d'); m.setTransform(1, 0, -0.42, 0.5, f * 0.42, f * 0.5 - 6); m.drawImage(c, 0, 0); m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-in'; m.fillStyle = 'rgba(20,45,20,.18)'; m.fillRect(0, 0, w, h); q.globalCompositeOperation = 'destination-over'; q.drawImage(k, 0, 0);   /* 影は右上へ のびる（地図の部品と同じ） */
    if (!H) return null; for (i = 3, v = 0; i < px.length && !v; i += 4) v = px[i]; if (!v) return;   // 何も写っていない時は、前の絵のまま
    var U = c.toDataURL('image/webp', 0.9); if (U.length > 160000) { k.width = 320; k.height = Math.round(h * 2 / 3); m.imageSmoothingQuality = 'high'; m.drawImage(c, 0, 0, k.width, k.height); U = k.toDataURL('image/webp', 0.9); } return { u: U, h: H };   // iPad は webp を作れず png で大きくなるので、大きい時だけ 2/3 にする
  };
  root.TochiAki = A;
})(typeof window !== 'undefined' ? window : globalThis);
