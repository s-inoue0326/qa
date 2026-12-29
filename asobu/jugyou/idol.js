// アイドルが先生になる時の「立つ人たち」。小3のお子さんの授業だけで使う（ほかの子は 仲間モンスターのまま）。Hodoki.play({ …, cast: Idol.cast({ img(名) }) })
// 本人 2026-12-29「娘の授業はアイドルたちが教えてくれる感じでお願いします」。会話の場面は 腰から上・口が動く・体はゆらさない（本人の決まり）
// 絵は img/idol/<id>_<n・a・i・o・joy・x>.webp：n＝とじた口、a・i・o＝話す口、joy＝正解の笑顔、x＝その子の もう1つの顔（考える・「あっ」・だいじょうぶ）。6枚とも同じ場所に重なる。前の版の絵を使わず、ピアノの担当の「今の絵」から作る
(function (root) {
  'use strict';
  // h＝絵の縦を1とした時の、画面での大きさ（背の高さの差。頭の大きさは そろえる）
  var HITO = { t: { id: 'taichi', name: 'タイチ', col: '#a8362f' }, a: { id: 'beni', name: 'アヤメ', col: '#8a4d2c' }, m: { id: 'kurea', name: 'ムギ', col: '#8a6a1f' } }, KAO = ['n', 'a', 'i', 'o', 'joy', 'x'];
  function cast(o) {
    var who = ['t', 'a'], P, K, G, el = {}, sp = '', tag = null, id = 0, au, mouth = '', joy = false, kao = {}, dai = true, HH = 0, hin = false, z = 1.15;   // z＝絵の 横÷縦。まん中が顔（アヤメの長い髪が切れない幅）
    function show(w, k) { var e = el[w]; if (e && e.k !== k) { e.k = k; KAO.forEach(function (x) { e[x].style.visibility = x === k ? 'visible' : 'hidden'; }); } }
    function rest(w) { show(w, kao[w] || (joy ? 'joy' : 'n')); }
    function put() { var n = who.length, H = dai ? Math.min(P.h * .68, 430) : HH, x0 = Math.max(P.x + H * .3, 0), step = dai ? H * .47 : Math.min(H * .66, P.bx + P.z * .2 - H * .2 - x0); who.forEach(function (w, i) { K.tr(el[w].g, x0 + i * step, dai ? P.h + 14 : P.g + 16, H / HH); }); }
    function look() { who.forEach(function (w) { if (el[w]) el[w].g.style.filter = !sp || w === sp ? '' : 'brightness(.82)'; }); if (tag && !hin) { var h = HITO[sp]; tag.textContent = h ? h.name : ''; if (h) tag.style.background = h.col; } }
    function tick() {
      id = 0; if (!sp || !el[sp]) return; var on = au && !au.paused && !au.ended, c = on && mouth[Math.floor(au.currentTime * 20)];
      if (c) { show(sp, c); } else rest(sp); id = requestAnimationFrame(tick);
    }
    var C = {
      // dai＝筆算の紙が無い時は 大きく立つ（腰の切れ目が、下の文の箱に かくれる）。紙が出たら 上の段へ。体はゆらさず、大きさだけが すっと変わる
      build: function (g, p, kit) {
        G = g; P = p; K = kit; el = {}; var H = Math.min(P.g + 6, 330); if ((P.x + H * .12) * P.s < 120) H = Math.min(H, P.g + 16 - 60 / P.s);   /* 左上の「やめる」に 顔が かくれないように */ HH = H;
        who.slice().reverse().forEach(function (k) { var e = el[k] = { g: K.mk('g', {}, g) }; KAO.forEach(function (f) { e[f] = K.mk('image', { href: o.img(HITO[k].id + '_' + f), x: -H * z / 2, y: -H, width: H * z, height: H, preserveAspectRatio: 'xMidYMax meet', style: 'visibility:hidden' }, e.g); }); rest(k); });
        put(); look();
      },
      urls: function () { var l = []; for (var w in HITO) KAO.forEach(function (f) { l.push(o.img(HITO[w].id + '_' + f)); }); return l; },
      name: function (no) { var h = K && HITO[K.who[no]]; return h ? h.name : ''; },
      big: function (b) { if (b === dai) return false; dai = b; if (G) { who.forEach(function (w) { el[w].g.style.transition = 'transform .45s ease-out'; }); put(); } return true; },
      tag: function (e) { tag = e; },
      // 声が始まる時。だれの文かは ido.json の4つ目。声がまだ無い時も、名前だけは出す
      talk: function (no, a, hint) { hin = hint; au = a; mouth = K ? K.kuchi[no] || '' : ''; sp = K && K.who[no] || ''; kao = {}; if (o.kao && o.kao[no]) kao[sp] = o.kao[no]; if (sp && who.indexOf(sp) < 0) C.who([who[0] === sp ? who[1] : who[0], sp]); who.forEach(rest); look(); if (!id) id = requestAnimationFrame(tick); },
      face: function (j) { joy = j; who.forEach(rest); },
      who: function (l) { if (l.join() === who.join()) return; who = l; if (G) { G.innerHTML = ''; C.build(G, P, K); } },
      end: function () { cancelAnimationFrame(id); sp = ''; }
    };
    return C;
  }
  root.Idol = { cast: cast, HITO: HITO, KAO: KAO };
})(window);
