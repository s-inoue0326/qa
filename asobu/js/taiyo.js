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
  // 本人 2026-12-31 15:27「ライオンは2頭身にならず、顔のままでOK」＝全身は出さず、上の小さい顔に紙がかかり、触れた所から燃え広がる
  // o＝{ box: 場面の箱, kao: 上の小さい顔（img。箱の中にある物）, z: 大きさ（無ければ箱の広さから）, q: 問題・a: 答え（ふりがな付きの HTML）, from: [x, y] 紙が飛んで来る元, to: [[x, y]…] 光が飛んで行く先, load(絵の一覧), snd(音), hit(何番目) 光が届いた時, moe() 燃え始めた時, me() まだ同じ画面か }
  var CSS = '.tym{position:absolute;inset:0;z-index:6;pointer-events:none}.tym>*{position:absolute}.tym img{max-width:none}'
    + '.tym .tyk{width:calc(var(--s)*1.1);height:calc(var(--s)*.66);transform-origin:50% 100%}.tym .tyq{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:2% 7%;gap:.5em;background:#fffaf0;border:4px solid #4a3a28;border-radius:10px;flex-direction:column;color:#2b2340;font-weight:900;line-height:1.5}'
    + '.tym .tyh{width:calc(var(--s)*.5);transform-origin:50% 75%}.tym .tyb{position:absolute;inset:0;border-radius:10px;background:#5b3a22}.tym .tya{position:relative;color:#d8232a;font-size:1.25em;line-height:1.15;padding:0 .9em}.tym .tyq span{line-height:1.3}.tym .tya svg{position:absolute;left:50%;top:50%;width:2.2em;height:2.2em;margin:-1.1em;overflow:visible}.tym .tyl{width:var(--b);height:var(--b);margin:calc(var(--b)*-.5);background:url(img/shizu/hosi.webp) 50%/contain no-repeat;filter:drop-shadow(0 0 6px #fff3a0)}.tym .tyt{z-index:2;white-space:nowrap;font-weight:900;line-height:1.1;color:#ffe14d;-webkit-text-stroke:.16em #14285e;paint-order:stroke}';
  // 紙に赤えんぴつで書く はなまる
  var MARU = '<svg viewBox="0 0 100 100" fill="none" stroke="#e8433f" stroke-width="3.4" stroke-linecap="round"><path d="M50 22q-13-20-24-3q-20-3-14 16q-18 9-3 22q-9 17 11 19q3 19 20 11q11 15 23 0q17 6 19-12q18-5 8-20q12-14-6-21q2-20-16-14q-9-16-18 2"/></svg>';
  async function moyasu(o) {
    var T = root.Clock, D = document, w = o.box.clientWidth, h = o.box.clientHeight, e = D.createElement('div'), $ = function (q) { return e.querySelector(q); }, i, br = o.box.getBoundingClientRect(), kr = o.kao.getBoundingClientRect(), kw = kr.width, kx = kr.left - br.left + kw / 2, ky = kr.top - br.top + kr.height / 2;
    // 紙のはしが、顔の右はしに かかる（顔は7割見える）。右に場所が無い時（スマホの縦）は、左はしに。右上のボタンには かくれない高さに置く
    var z = o.z || Math.min(h * 0.5, w * 0.36), m = kx + kw * 0.24 + z * 0.9 > w ? -1 : 1, z = Math.min(z, ((m > 0 ? w - kx : kx) - kw * 0.24 - 10) / 1.1), W = z * 1.1, H = z * 0.66, L = m > 0 ? kx + kw * 0.24 : kx - kw * 0.24 - W, Y = Math.max(4, ky - H * 0.36);
    o.box.parentNode.querySelectorAll('button').forEach(function (b) { var q = b.getBoundingClientRect(), x = q.left - br.left, y = q.bottom - br.top; if (q.width && x < L + W && x + q.width > L && y > Y && y < h * 0.4 && q.top - br.top < Y + H) Y = y + 6; });
    var CY = Math.max(10, Math.min(60, (ky - Y) / H * 100)), nobi = function (l, ms) { return T.anim(o.kao, l.map(function (v) { return { transform: 'scale(' + v[0] + ')', filter: 'brightness(' + v[1] + ')' }; }), ms); };
    if (!D.getElementById('tymcss')) { var c = D.createElement('style'); c.id = 'tymcss'; c.textContent = CSS; D.head.appendChild(c); }
    await Promise.race([o.load(['img/shizu/hot.webp', 'img/shizu/hosi.webp']), new Promise(function (ok) { setTimeout(ok, 3000); })]); if (!o.me()) return;
    e.className = 'tym novb'; e.style.setProperty('--s', z + 'px'); e.style.setProperty('--b', Math.round(z * 0.27) + 'px'); var n = o.q.replace(/<rt>.*?<\/rt>|<[^>]+>/g, '').length, na = o.a.replace(/<rt>.*?<\/rt>|<[^>]+>/g, '').length;
    e.innerHTML = '<div class="tyk" style="left:' + L + 'px;top:' + Y + 'px"><div class="tyb"></div><div class="tyq" style="font-size:' + Math.round(z * (n < 12 && na < 7 ? 0.135 : n < 22 ? 0.095 : n < 45 ? 0.07 : n < 75 ? 0.06 : 0.05)) + 'px"><span>' + o.q + '</span><b class="tya">' + MARU + o.a + '</b></div></div>'; o.box.appendChild(e); var K = $('.tyk'), Q = $('.tyq'), N = $('.tyb'), A = $('.tya');
    // 1 問題の紙が飛んで来て、上の小さい顔に かかる → 答えと はなまる
    A.style.opacity = 0; N.style.visibility = 'hidden'; o.snd('put');
    await T.anim(K, [{ transform: 'translate(' + (o.from[0] - L - W / 2) + 'px,' + (o.from[1] - Y - H) + 'px) scale(.15) rotate(20deg)', opacity: 0.6 }, { transform: 'translate(' + z * 0.35 * m + 'px,' + z * 0.12 + 'px) scale(.9) rotate(9deg)', opacity: 1, offset: 0.6 }, { transform: 'translateX(' + -z * 0.05 * m + 'px) scale(1.03) rotate(-5deg)', offset: 0.85 }, { transform: 'rotate(-3deg)' }], 900); if (!o.me()) return; K.style.transform = 'rotate(-3deg)';
    nobi([[1, 1], [0.92, 1], [1, 1]], 260); await T.wait(160); A.style.opacity = 1; o.snd('tap'); await T.anim(A, [{ transform: 'scale(2.2) rotate(-14deg)', opacity: 0 }, { transform: 'scale(.92)', opacity: 1, offset: 0.7 }, { transform: 'none' }], 300); await T.wait(620); if (!o.me()) return;
    // 2 たてがみの火が、さわっている所（左のはし）から紙にうつり、右へ広がる。fx＝ふちの横の位置（%）
    o.snd('charge'); nobi([[1, 1], [1.16, 1.35], [1.08, 1.2], [1.14, 1.3], [1, 1]], 1400); N.style.visibility = ''; var ST = 12, FT = 1650, fx = function (v, yy) { v = Math.pow(v, 1.35); return v * 160 - Math.abs(yy - CY) * 0.5 * Math.min(1, v * 3) - 4; };
    [[CY, 0.4, 0], [16, 0.34, 1], [76, 0.42, 2], [98, 0.28, 3], [58, 0.26, 1], [30, 0.25, 0], [88, 0.24, 2]].forEach(function (d, j) { var f = D.createElement('img'), b = z * d[1]; f.className = 'tyh'; f.src = 'img/shizu/hot.webp'; f.alt = ''; f.style.cssText = 'position:absolute;left:0;top:0;width:' + b + 'px'; K.appendChild(f);
      T.anim(f, Array.from({ length: ST + 1 }, function (_, k) { var v = k / ST, x = fx(v, d[0]), X = Math.max(0, Math.min(100, x)), u = (k + d[2]) % 3, a = x < -3 && k ? 0 : k === ST ? 0 : k ? [0.9, 1.12, 1][u] * Math.min(1, 0.4 + v * 1.7) : 0; return { transform: 'translate(' + ((m > 0 ? X : 100 - X) / 100 * W - b / 2) + 'px,' + (d[0] / 100 * H - b * 0.72) + 'px) scale(' + a + ',' + a * [1.15, 0.95, 1.05][u] + ') rotate(' + [-5, 3, 6][u] + 'deg)' }; }), FT, { fill: 'both', easing: 'linear' }); });
    var kire = function (v, k, u) { for (var a = [], q = 0, G = [0, 9, 3, 12, 5, 8, 1, 10, 4, 7], R = function (x) { return m > 0 ? x : 100 - x; }; q <= 20; q++) a.push(R(Math.max(0, Math.min(100, fx(v, q * 5) - (v ? u : 0) + (v ? G[(q + k * 3) % 10] : 0)))) + '% ' + q * 5 + '%'); return 'polygon(' + R(100) + '% 100%,' + R(100) + '% 0,' + a.join(',') + ')'; }, KI = function (u, c) { return Array.from({ length: ST + 1 }, function (_, k) { var d = { clipPath: kire(k / ST, k, u) }; if (c) d.backgroundColor = c[Math.floor(k * 2 / ST)]; return d; }); };
    T.anim(Q, KI(0, ['#fffaf0', '#ffe9bd', '#ffd27a']), FT, { fill: 'both', easing: 'linear' }); T.anim(N, KI(5), FT, { fill: 'both', easing: 'linear' }); if (o.moe) o.moe();
    // 燃えた所から、星が のぼる（紙が 力の光に変わると分かるように）
    for (i = 0; i < 9; i++) (function (i) { var v = 0.12 + i * 0.085, b = D.createElement('div'), yy = [40, 70, 20, 55, 85, 30, 62, 15, 48][i], X = Math.max(4, Math.min(96, fx(v, yy))); b.className = 'tyl'; b.style.cssText = 'opacity:0;left:' + (L + (m > 0 ? X : 100 - X) / 100 * W) + 'px;top:' + (Y + yy / 100 * H) + 'px'; e.appendChild(b); T.anim(b, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'translateY(' + -z * 0.08 + 'px) scale(.75)', opacity: 1, offset: 0.35 }, { transform: 'translate(' + (i % 2 ? 1 : -1) * z * 0.05 + 'px,' + -z * 0.3 + 'px) scale(.3)', opacity: 0 }], 700, { delay: v * FT, fill: 'both', easing: 'ease-out' }); })(i);
    await T.wait(FT - 130); if (!o.me()) return;
    // 3 光になって、主人公と仲間へ
    var t = D.createElement('div'), tw = Math.min(W * (h < 300 ? 1.25 : 1.4), (m > 0 ? w - kx : kx) - kw * 0.62 - 14), fs = Math.min(z * 0.2, tw / 8.2); t.className = 'tyt'; t.textContent = root.Taiyo.go; t.style.cssText = 'width:' + tw + 'px;text-align:center;left:' + (m > 0 ? kx + kw * 0.62 : kx - kw * 0.62 - tw) + 'px;top:' + (Y + H * 0.5 - fs * 0.55) + 'px;font-size:' + fs + 'px'; o.snd('get'); T.anim(t, [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: 0.6 }, { transform: 'none' }], 320, { delay: 350, fill: 'backwards' });
    var x0 = L + W / 2, y0 = Y + H / 2, B = [];
    for (i = 0; i < 8; i++) (function (i) {
      var p = o.to[i % o.to.length], b = D.createElement('div'), sx = x0 + (i % 4 - 1.5) * z * 0.22, sy = y0 + (i > 3 ? 1 : -1) * z * 0.12, mx = (sx + p[0]) / 2, my = (sy + p[1]) / 2 - h * (0.06 + 0.05 * (i % 3)); b.className = 'tyl'; e.appendChild(b); b.style.left = sx + 'px'; b.style.top = sy + 'px';
      B.push(T.anim(b, [{ transform: 'scale(0)' }, { transform: 'scale(1.1)', offset: 0.22 }, { transform: 'translate(' + (mx - sx) + 'px,' + (my - sy) + 'px) scale(1)', offset: 0.6 }, { transform: 'translate(' + (p[0] - sx) + 'px,' + (p[1] - sy) + 'px) scale(.45)', opacity: 1, offset: 0.96 }, { transform: 'translate(' + (p[0] - sx) + 'px,' + (p[1] - sy) + 'px) scale(.2)', opacity: 0 }], 900, { delay: i * 60, fill: 'both', easing: 'ease-in-out' }).then(function () { return T.wait(i * 60); }).then(function () { if (i < o.to.length && o.me()) o.hit(i); }));
    })(i);
    e.appendChild(t); await Promise.all(B); if (!o.me()) return; o.snd('charge'); await T.wait(650); await T.anim(t, [{ opacity: 1 }, { opacity: 0 }], 160, { fill: 'forwards' }); e.remove();
  }
  root.Taiyo = { moyasu: moyasu, go: 'ちからに なった！', kae: '太陽が 力に かえるよ！',   // 燃えて光になった時の言葉は、ここの1か所（本人「もう といた ではなく、別の表現」）
    N: N, n: '太陽神', y: 'たいようしん', r: '太陽神《たいようしん》',   // 名前はここの1か所（n 画面の字・y 声・r ふりがな付き）
    src: function (k) { return 'img/taiyo/' + k + '.webp'; }, obi: function (hi) { return 'img/taiyo/obi' + Math.max(0, Math.min(N, hi)) + '.webp'; }, sora: sora, iro: iro };
  if (typeof module !== 'undefined') module.exports = root.Taiyo;
})(typeof window === 'undefined' ? globalThis : window);
