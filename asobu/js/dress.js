// 女の子の着せ替え：体の絵に、持っている武器の絵を重ねて、動きごとの絵の場所（blob URL）を返す。
// 使い方： Dress.make('y2k', 'twin5', 'w1').then(function (a) { a.idle, a.attack, a.guard, a.dodge, a.joy, a.hit, a.sleep, a.ko });
//          Dress.free('y2k', 'twin5', 'w1')（いらなくなった絵を片づける）、Dress.stand('y2k', 'twin5')（ボタン用の小さい立ち絵の場所）
//          Dress.dance(canvas, { o: 'y2k', h: 'twin5' }, { step: 95 }) → { stop: function }（踊り。step は1コマのミリ秒）
var Dress = (function () {
  'use strict';
  var BASE = 'img/girl/', W = 300, H = 320, D = 320, FRAMES = 24;
  var BODY = ['idle', 'attack', 'guard', 'dodge', 'joy', 'hit', 'sleep', 'ko'], ARMED = BODY.slice(0, 5);   // 前の5つは武器を持つ
  var OUTFITS = [['fudan', 'ジャケット'], ['ballet', 'バレエ'], ['dot', '水玉'], ['dance', 'ダンス'], ['y2k', 'ジャージ'], ['winter', 'ニット'], ['yoroi', '鎧']].map(pair);
  var HAIRS = [['layer', 'はねた髪'], ['bob', 'ボブ'], ['twin5', 'ツインテール'], ['pony5', 'ポニーテール'], ['half', 'お団子']].map(pair);
  var FIRST = { o: 'fudan', h: 'twin5' }, imgs = {};
  var LEG = { fudan: [0.707, 0.832, 0], ballet: [0.707, 0.84, 0], dot: [0.707, 0.84, 0], dance: [0.707, 0.806, 0, 4], y2k: [0.707, 0.82, 0], winter: [0.707, 0.84, 0], yoroi: [0.707, 0.838, 0.5] };   // 歩くとき足だけを動かすための割合（art.json の leg と同じ形）。スカートのすそより下だけを動かす
  var BOY = 'tabi';                            // 男の子の服。着がえは無く、いつもこの姿（本人の決定 2026-12-27）。前の7着の絵は img/boy に残してある
  function boyLeg(o) { return o === 'yoroi' ? [0.685, 0.838, 0.52] : [o === 'tabi' ? 0.692 : 0.685, 0.806, 0, 4]; }   // 男の子の足の割合
  var BODY_AT = [0.667, 0.956], DANCE_AT = [0.5, 0.92];   // 体の中心と足もとの割合（戦う絵、踊りの絵）
  function pair(x) { return { id: x[0], n: x[1] }; }
  function has(l, id) { return l.some(function (x) { return x.id === id; }); }
  function key(c) { if (c && c.o === 'yoroi') return 'yoroi_layer'; return (has(OUTFITS, c && c.o) ? c.o : FIRST.o) + '_' + (has(HAIRS, c && c.h) ? c.h : FIRST.h); }   // 知らない番号のときは最初の姿。鎧は、髪がかぶとの中に入るので1組だけ
  function load(u) {
    if (!imgs[u]) imgs[u] = new Promise(function (ok, ng) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { delete imgs[u]; ng(new Error('絵が読めない: ' + u)); }; i.src = BASE + u; });
    return imgs[u];
  }
  function toUrl(cv) { return new Promise(function (ok, ng) { cv.toBlob(function (b) { b ? ok(URL.createObjectURL(b)) : ng(new Error('絵が作れない')); }); }); }
  var made = {};   // 作った組み合わせ。同じものは作り直さない
  // 武器の番号。0 は素手。武器の絵は、w1〜w6＝_weapon、w7〜w12＝_weapon2、w13・w14＝_weapon3、w15〜w19＝_weapon4、w20〜w24＝_weapon5 に、1つ1段で入っている
  function num(w) { var n = w ? +String(w).slice(1) : 1; return n >= 0 && n <= 24 ? n : 1; }
  function sheet(n) { return n === 0 ? ['_punch', 0] : n <= 6 ? ['_weapon', n - 1] : n <= 12 ? ['_weapon2', n - 7] : n <= 14 ? ['_weapon3', n - 13] : n <= 19 ? ['_weapon4', n - 15] : ['_weapon5', n - 20]; }
  function make(o, h, w) {
    var k = key({ o: o, h: h }), n = num(w), id = k + '_' + n, sh = sheet(n), arm = k + sh[0] + '.webp';
    if (!made[id]) {
      made[id] = Promise.all([load(k + '_body.webp'), load(arm)]).then(function (im) {
        delete imgs[k + '_body.webp']; delete imgs[arm];   // 大きい元の絵は、切り分けたら手放す
        return Promise.all(BODY.map(function (p, i) {
          var cv = document.createElement('canvas'), x = cv.getContext('2d'), j = ARMED.indexOf(p); cv.width = W; cv.height = H;
          if (n === 0 && p === 'attack') x.drawImage(im[1], 0, 0, W, H);   // 素手の攻撃は、体ごと1枚の絵
          else { x.drawImage(im[0], i % 4 * W, (i >> 2) * H, W, H, 0, 0, W, H); if (n && j >= 0) x.drawImage(im[1], j * W, sh[1] * H, W, H, 0, 0, W, H); }
          return toUrl(cv);
        }));
      }).then(function (u) { var a = {}; BODY.forEach(function (p, i) { a[p] = u[i]; }); return a; });
      made[id].catch(function () { delete made[id]; });   // 読めなかったものは、次に呼ばれたとき読み直す
    }
    return made[id];
  }
  function free(o, h, w) {   // もう画面に出していない組み合わせを片づける
    var k = key({ o: o, h: h }), id = k + '_' + num(w), a = made[id]; if (!a) return; delete made[id];
    a.then(function (u) { BODY.forEach(function (p) { URL.revokeObjectURL(u[p]); }); }, function () {});
  }
  function dance(cv, c, opt) {
    var on = true, f = 0, t = 0, step = opt && opt.step || 95, x = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    load(key(c) + '_dance.webp').then(function (im) {
      (function tick(now) {
        if (!on) return;
        if (!t || now - t >= step) { t = now || 1; x.clearRect(0, 0, cv.width, cv.height); x.drawImage(im, f % 6 * D, (f / 6 | 0) * D, D, D, 0, 0, cv.width, cv.height); f = (f + 1) % FRAMES; }
        if (!still) requestAnimationFrame(tick);
      })(0);
    }, function () {});
    return { stop: function () { on = false; } };
  }
  return { key: key, BOY: BOY, OUTFITS: OUTFITS, HAIRS: HAIRS, FIRST: FIRST, make: make, free: free, dance: dance, stand: function (o, h) { return BASE + key({ o: o, h: h }) + '_stand.webp'; }, LEG: LEG, boyLeg: boyLeg, BODY_AT: BODY_AT, DANCE_AT: DANCE_AT };
})();
