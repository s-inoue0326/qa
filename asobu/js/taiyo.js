// 太陽神（今日の分・遊べる時間を見せる子）。あそぶページ（ui.js）と取り込みページ（toru/）の両方で使う。絵は img/taiyo/、説明は README「今日の分の太陽神」
// 本人 2026-12-31「羊ではなく、太陽神とし、暗いシーンで、太陽神が紙を食べて明るく太陽が火を灯す。そして、時間とともに暗くなっていく」
// ・火は9つ。問題を解くと 1つずつ ともり、紙で遊べる時間の間は、時間がへると 1つずつ 消える（数は core.js の C.owHi・matomete.js の M.hi）
// ・Taiyo.sora(箱, 火の数)＝箱の背景の絵だけの明るさを変える。人物・字・ボタンは変えない（背景の絵に色を重ねるだけなので、動きは重くならない）
(function (root) {
  'use strict';
  var N = 9;
  function mix(a, b, t) { return a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }); }
  // 絵に掛ける色（上・中・下）。火が全部＝そのまま、半分＝夕方の手前、0＝青い夜明け前。いちばん暗くても、地面と空の形が見える明るさまで
  var AKA = [[255, 255, 255], [255, 255, 255], [255, 255, 255]], NAKA = [[176, 186, 214], [214, 202, 190], [192, 186, 190]], KURA = [[92, 108, 156], [128, 132, 172], [104, 112, 156]];
  function iro(hi) { var p = Math.max(0, Math.min(1, hi / N)); return [0, 1, 2].map(function (i) { return 'rgb(' + (p > 0.5 ? mix(NAKA[i], AKA[i], p * 2 - 1) : mix(KURA[i], NAKA[i], p * 2)).join(',') + ')'; }); }
  function sora(e, hi) {
    if (!e || e.dataset.hi === String(hi)) return; if (e.dataset.sora == null) e.dataset.sora = e.style.backgroundImage; var c = iro(hi), p = hi / N; e.dataset.hi = hi; if (!e.dataset.sora) return;
    e.style.backgroundImage = 'radial-gradient(circle at 50% 0,rgba(255,214,120,' + (0.55 * p).toFixed(2) + '),rgba(255,190,90,0) 75%),linear-gradient(' + c[0] + ',' + c[1] + ' 60%,' + c[2] + '),' + e.dataset.sora; e.style.backgroundBlendMode = 'soft-light,multiply,normal';
  }
  // 紙で もう解いてある問題を、太陽神が燃やして光にする（戦いの中。本人 2026-12-31「問題を燃やす流れ」）。約6秒
  // o＝{ box: 戦いの場, q: 問題・a: 答え（ふりがな付きの HTML）, kao(出す): 上の小さい顔を出す・かくす, from: [x, y] 問題を出す敵, to: [[x, y, 大きさ]…] 光が飛んで行く先, load(絵の一覧), snd(音), hit(何番目) 光が届いた時, z: 大きさ（無ければ場の広さから）・sita:「もう といた！」を下の真ん中に出す, me() まだ同じ画面か }
  var CSS = '.tym{position:absolute;inset:0;z-index:6;pointer-events:none}.tym>*{position:absolute}.tym img{max-width:none}.tym .tyi{height:calc(var(--s)*.86);width:calc(var(--s)*.86);left:calc(50% - var(--s)*.97);top:var(--t);transform-origin:50% 95%}.tym .tyi img{position:absolute;inset:0;width:100%;height:100%}'
    + '.tym .tyk{left:calc(50% - var(--s)*.5);top:calc(var(--t) + var(--s)*.2);width:calc(var(--s)*1.1);height:calc(var(--s)*.66);transform-origin:50% 100%}.tym .tyq{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:2% 7%;gap:.5em;background:#fffaf0;border:4px solid #4a3a28;border-radius:10px;flex-direction:column;color:#2b2340;font-weight:900;line-height:1.5}'
    + '.tym .tyh{width:calc(var(--s)*.5);transform-origin:50% 75%}.tym .tyb{position:absolute;inset:0;border-radius:10px;background:#5b3a22}.tym .tya{position:relative;color:#d8232a;font-size:1.25em;line-height:1.15;padding:0 .9em}.tym .tyq span{line-height:1.3}.tym .tya svg{position:absolute;left:50%;top:50%;width:2.2em;height:2.2em;margin:-1.1em;overflow:visible}.tym .tyl{width:var(--b);height:var(--b);margin:calc(var(--b)*-.5);background:url(img/shizu/hosi.webp) 50%/contain no-repeat;filter:drop-shadow(0 0 6px #fff3a0)}.tym .tyt{left:calc(50% - var(--s)*.02);width:calc(var(--s)*1.3);top:calc(var(--t) + var(--s)*.4);white-space:nowrap;font-size:calc(var(--s)*.21);font-weight:900;line-height:1.1;color:#ffe14d;-webkit-text-stroke:8px #14285e;paint-order:stroke}.tym.tys .tyt{left:0;width:100%;text-align:center;top:calc(var(--t) + var(--s)*.98)}';
  // 紙に赤えんぴつで書く はなまる
  var MARU = '<svg viewBox="0 0 100 100" fill="none" stroke="#e8433f" stroke-width="3.4" stroke-linecap="round"><path d="M50 22q-13-20-24-3q-20-3-14 16q-18 9-3 22q-9 17 11 19q3 19 20 11q11 15 23 0q17 6 19-12q18-5 8-20q12-14-6-21q2-20-16-14q-9-16-18 2"/></svg>';
  async function moyasu(o) {
    var T = root.Clock, D = document, w = o.box.clientWidth, h = o.box.clientHeight, z = o.z || Math.min(h * 0.5, w * 0.36), y = w < 640 ? 54 : h < 300 ? 44 : h * 0.02, e = D.createElement('div'), $ = function (q) { return e.querySelector(q); }, i, src = root.Taiyo.src;
    if (!D.getElementById('tymcss')) { var c = D.createElement('style'); c.id = 'tymcss'; c.textContent = CSS; D.head.appendChild(c); }
    await o.load([src('kotae'), src('tomoru'), 'img/shizu/hot.webp', 'img/shizu/hosi.webp']); if (!o.me()) return;
    e.className = 'tym novb' + (o.sita ? ' tys' : ''); e.style.setProperty('--s', z + 'px'); e.style.setProperty('--t', y + 'px'); e.style.setProperty('--b', Math.round(z * 0.27) + 'px'); var n = o.q.replace(/<rt>.*?<\/rt>|<[^>]+>/g, '').length, na = o.a.replace(/<rt>.*?<\/rt>|<[^>]+>/g, '').length;
    e.innerHTML = '<div class="tyi"><img src="' + src('kotae') + '" alt=""></div><div class="tyk"><div class="tyb"></div><div class="tyq" style="font-size:' + Math.round(z * (n < 12 && na < 7 ? 0.135 : n < 22 ? 0.095 : n < 45 ? 0.07 : n < 75 ? 0.06 : 0.05)) + 'px"><span>' + o.q + '</span><b class="tya">' + MARU + o.a + '</b></div></div>'; o.box.appendChild(e); var K = $('.tyk'), Q = $('.tyq'), S = $('.tyi'), N = $('.tyb'), A = $('.tya'), F = $('.tyi img');
    // 1 敵から問題が飛んで来て、上から下りて来た太陽神に かかる → 答えと はなまる
    A.style.opacity = 0; N.style.visibility = 'hidden'; o.kao(false); o.snd('put');
    T.anim(S, [{ transform: 'translate(55%,-20%) scale(.3)' }, { transform: 'translateY(4%) scale(1.06)', offset: 0.7 }, { transform: 'none' }], 480);
    await T.anim(K, [{ transform: 'translate(' + (o.from[0] - w / 2 - z * 0.05) + 'px,' + (o.from[1] - y - z * 0.84) + 'px) scale(.15) rotate(20deg)', opacity: 0.6 }, { transform: 'translate(' + z * 0.35 + 'px,' + -z * 0.06 + 'px) scale(.9) rotate(9deg)', opacity: 1, offset: 0.6 }, { transform: 'translateX(' + -z * 0.05 + 'px) scale(1.03) rotate(-5deg)', offset: 0.85 }, { transform: 'rotate(-3deg)' }], 900); if (!o.me()) return; K.style.transform = 'rotate(-3deg)';
    T.anim(S, [{ transform: 'none' }, { transform: 'translateX(-4%) scale(1.03,.96)', offset: 0.4 }, { transform: 'none' }], 260); await T.wait(160); A.style.opacity = 1; o.snd('tap'); await T.anim(A, [{ transform: 'scale(2.2) rotate(-14deg)', opacity: 0 }, { transform: 'scale(.92)', opacity: 1, offset: 0.7 }, { transform: 'none' }], 300); await T.wait(620); if (!o.me()) return;
    // 2 たてがみの火が、さわっている所（左のはし）から紙にうつり、右へ広がる。fx＝ふちの横の位置（%）
    o.snd('charge'); N.style.visibility = ''; var CY = 45, ST = 12, FT = 1650, fx = function (v, yy) { v = Math.pow(v, 1.35); return v * 160 - Math.abs(yy - CY) * 0.5 * Math.min(1, v * 3) - 4; };
    [[45, 0.4, 0], [16, 0.34, 1], [76, 0.42, 2], [98, 0.28, 3], [58, 0.24, 1]].forEach(function (d, j) { var f = D.createElement('img'), W = z * 1.1, H = z * 0.66, b = z * d[1]; f.className = 'tyh'; f.src = 'img/shizu/hot.webp'; f.alt = ''; f.style.cssText = 'position:absolute;left:0;top:0;width:' + b + 'px'; K.appendChild(f);
      T.anim(f, Array.from({ length: ST + 1 }, function (_, k) { var v = k / ST, x = fx(v, d[0]), u = (k + d[2]) % 3, a = x < -3 && k ? 0 : k === ST ? 0 : k ? [0.9, 1.12, 1][u] * Math.min(1, 0.4 + v * 1.7) : 0; return { transform: 'translate(' + (Math.max(0, Math.min(100, x)) / 100 * W - b / 2) + 'px,' + (d[0] / 100 * H - b * 0.72) + 'px) scale(' + a + ',' + a * [1.15, 0.95, 1.05][u] + ') rotate(' + [-5, 3, 6][u] + 'deg)' }; }), FT, { fill: 'both', easing: 'linear' }); });
    var kire = function (v, k, m) { for (var a = [], q = 0; q <= 10; q++) a.push(Math.max(0, Math.min(100, fx(v, q * 10) - (v ? m : 0) + (v ? ((q + k) % 2 ? 7 : 0) : 0))) + '% ' + q * 10 + '%'); return 'polygon(100% 100%,100% 0,' + a.join(',') + ')'; }, KI = function (m, c) { return Array.from({ length: ST + 1 }, function (_, k) { var d = { clipPath: kire(k / ST, k, m) }; if (c) d.backgroundColor = c[Math.floor(k * 2 / ST)]; return d; }); };
    T.anim(Q, KI(0, ['#fffaf0', '#ffe9bd', '#ffd27a']), FT, { fill: 'both', easing: 'linear' }); T.anim(N, KI(5), FT, { fill: 'both', easing: 'linear' }); await T.wait(FT - 130); if (!o.me()) return;
    // 3 光になって、主人公と仲間へ
    F.src = src('tomoru'); var t = D.createElement('div'); t.className = 'tyt'; t.textContent = 'もう といた！'; o.snd('get'); T.anim(t, [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: 0.6 }, { transform: 'none' }], 320, { delay: 200, fill: 'backwards' });
    var x0 = w / 2 + z * 0.35, y0 = y + z * 0.5, B = [];
    for (i = 0; i < 8; i++) (function (i) {
      var p = o.to[i % o.to.length], b = D.createElement('div'), sx = x0 + (i % 4 - 1.5) * z * 0.22, sy = y0 + (i > 3 ? 1 : -1) * z * 0.12, mx = (sx + p[0]) / 2, my = (sy + p[1]) / 2 - h * (0.06 + 0.05 * (i % 3)); b.className = 'tyl'; e.insertBefore(b, S); b.style.left = sx + 'px'; b.style.top = sy + 'px';
      B.push(T.anim(b, [{ transform: 'scale(0)' }, { transform: 'scale(1.1)', offset: 0.22 }, { transform: 'translate(' + (mx - sx) + 'px,' + (my - sy) + 'px) scale(1)', offset: 0.6 }, { transform: 'translate(' + (p[0] - sx) + 'px,' + (p[1] - sy) + 'px) scale(.45)', opacity: 1, offset: 0.96 }, { transform: 'translate(' + (p[0] - sx) + 'px,' + (p[1] - sy) + 'px) scale(.2)', opacity: 0 }], 900, { delay: i * 60, fill: 'both', easing: 'ease-in-out' }).then(function () { return T.wait(i * 60); }).then(function () { if (i < o.to.length && o.me()) o.hit(i); }));
    })(i);
    e.appendChild(t); await Promise.all(B); if (!o.me()) return; o.snd('charge'); await T.wait(260); T.anim(t, [{ opacity: 1 }, { opacity: 0 }], 120, { fill: 'forwards' }); await T.anim(S, [{ transform: 'none' }, { transform: 'translate(55%,-20%) scale(.3)' }], 300, { fill: 'forwards' }); e.remove(); o.kao(true);
  }
  root.Taiyo = { moyasu: moyasu, N: N, n: '太陽神', y: 'たいようしん', r: '太陽神《たいようしん》',   // 名前はここの1か所（n 画面の字・y 声・r ふりがな付き）
    src: function (k) { return 'img/taiyo/' + k + '.webp'; }, obi: function (hi) { return 'img/taiyo/obi' + Math.max(0, Math.min(N, hi)) + '.webp'; }, sora: sora, iro: iro };
  if (typeof module !== 'undefined') module.exports = root.Taiyo;
})(typeof window === 'undefined' ? globalThis : window);
