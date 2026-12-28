// 休みの木（2026-12-28、本人依頼「ゲームを休ませてる間、やらない間にだけしかたまらない何かを」）
// ・遊んでいない間にだけ「星の実」が育つ。1時間 休むごとに1こ、昼は1日3こまで。夜は、日をまたいで8時間より長く休むと2こ（それより短い夜は1こ。早く寝た方が多い）。木になるのは5こまで
// ・何度も開くと得になる形にはしない：1時間より短い休みでは育たない・開くと次の1時間がはじめから・上限を超えて休んでも、減ったり枯れたりしない。お知らせも出さない
// ・使い道は見た目だけ（仲間のまわりに星が光る）。強さ・コイン・経験値には変えない（README「問題を解かずに増える物を作らない」。勉強の代わりに休む、が得にならないように）
// ・「休み」は、この端末の遊びのページをさわっていない時間。さわった時刻は yoru.js が localStorage の kids_yasu に書く { t: 最後にさわった時刻, r: [[休みの始め, 終わり], …] }
// ・数は rules.json の yasu。記録は s.ya＝{ n: 持っている実, at: どこまで受け取ったか（ms）, d: 日, c: その日の昼の分, g: { 仲間の番号: 光の色 1〜3 } }
(function (root) {
  'use strict';
  var H = 3600000, DAY = 24 * H, JST = 9 * H;
  function day(t) { return Math.floor((t + JST) / DAY); }
  // 今、木になっている実。m＝kids_yasu、y＝s.ya、now＝今。返り { n, night, d, c }（d・c は受け取った後に残す値）
  function calc(m, y, now, K) {
    var l = ((m && m.r) || []).slice(), a = (y && y.at) || 0, o = { n: 0, night: 0, d: y && y.d, c: y && y.c || 0 }; if (m && m.t && now - m.t >= H) l.push([m.t, now]);
    l.forEach(function (x) {
      var f = Math.max(x[0], a), t = Math.min(x[1], now), h = Math.floor((t - f) / H), d = day(t), k; if (!(h >= 1)) return; if (o.d !== d) { o.d = d; o.c = 0; }
      if (day(f) !== d) { k = h >= K.long ? K.night : 1; o.n += k; o.night += k; h = Math.floor((t - (d * DAY - JST)) / H - K.dawn); }   // 夜の分のほかに、朝からの分も昼として数える（朝に1回開いた方が得、にしないため）
      k = Math.max(0, Math.min(h, K.day - o.c)); o.c += k; o.n += k;
    });
    o.n = Math.min(K.max, o.n); return o;
  }
  function take(s, m, now, K) { var y = s.ya = s.ya || { n: 0, g: {} }, r = calc(m, y, now, K); if (r.n) { y.n += r.n; y.at = now; y.d = r.d; y.c = r.c; } return r.n; }
  // 仲間を光らせる。col＝1〜3
  function shine(s, id, col, K) { var y = s.ya; if (!y || y.n < K.shine || s.friends.indexOf(id) < 0 || !(col >= 1 && col <= 3) || y.g[id] === col) return false; y.n -= K.shine; y.g[id] = col; return true; }
  var X = { calc: calc, take: take, shine: shine };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Yasu = X;

  var COL = [['#ffd84d', '#fff6c2', '金の星'], ['#5cc8ff', '#e2f6ff', '水色の星'], ['#ff8fc4', '#ffe6f3', 'もも色の星']];
  function star(x, y, r, c, w) { var p = '', i, a, q; for (i = 0; i < 10; i++) { a = -Math.PI / 2 + i * Math.PI / 5; q = i % 2 ? r * 0.5 : r; p += (i ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); } return '<path d="' + p + 'Z" fill="' + c + '" stroke="' + (w || '#14285e') + '" stroke-width="' + (r / 5).toFixed(1) + '" stroke-linejoin="round"/>'; }
  X.fruit = function () { return '<svg class="ysf" viewBox="0 0 40 40" aria-hidden="true">' + star(20, 21, 16, '#ffd84d') + '</svg>'; };
  // 仲間のまわりの星。絵の上に重ねるだけ（古い iPad で重くならないよう、ぼかしは使わない）
  X.glow = function (c) { var k = COL[c - 1]; return k ? '<i class="ysg" aria-hidden="true"><svg viewBox="0 0 100 100">' + [[14, 26, 7], [86, 18, 8], [92, 62, 6], [8, 68, 6], [50, 7, 6], [76, 90, 5]].map(function (p, i) { return '<g style="animation-delay:-' + i * 0.45 + 's">' + star(p[0], p[1], p[2], k[0], '#fff') + '</g>'; }).join('') + '</svg></i>' : ''; };
  var POS = [[62, 84], [138, 80], [100, 56], [76, 122], [126, 120]];
  function tree(n) {
    return '<svg class="yst" viewBox="0 0 200 210" role="img" aria-label="休みの木。星の実が ' + n + 'こ"><path d="M88 140h24v44h10v12H78v-12h10z" fill="#9a6234" stroke="#14285e" stroke-width="5" stroke-linejoin="round"/><path d="M70 28h60v14h24v20h18v52h-16v24H44v-24H28V62h18V42h24z" fill="#58b85c" stroke="#14285e" stroke-width="5" stroke-linejoin="round"/><path d="M74 34h50v10H74zM52 48h24v10H52zM36 68h14v12H36z" fill="#8bdc7f"/>'
      + POS.map(function (p, i) { return i < n ? '<g class="ysr" style="animation-delay:' + i * 0.12 + 's">' + star(p[0], p[1], 15, '#ffd84d') + '</g>' : '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="8" fill="#3f9a4a" stroke="#2c7a3a" stroke-width="3" stroke-dasharray="4 4"/>'; }).join('') + '</svg>';
  }
  // 育つ木。p＝0（芽）〜1（大きな木）を6段階で。星の実は付けない。返すのは SVG の文字（どの大きさでも粗くならない）。親のリモコンの「いったん休ませる」の画面（ochi.js）が使う。絵を替える時は、この中だけを替える
  X.STEPS = 6;
  X.tree = function (p) {
    var i = Math.min(5, Math.floor(Math.max(0, Math.min(1, +p || 0)) * 5 + 1e-6)), O = 'stroke="#14285e" stroke-width="5" stroke-linejoin="round"', G = '#58b85c', L = '#8bdc7f', W = '#9a6234';
    function leaf(x, y, w, h, u) { return '<path d="M' + (x + 2 * u) + ' ' + y + 'h' + (w - 4 * u) + 'v' + u + 'h' + u + 'v' + u + 'h' + u + 'v' + (h - 4 * u) + 'h-' + u + 'v' + u + 'h-' + u + 'v' + u + 'h-' + (w - 4 * u) + 'v-' + u + 'h-' + u + 'v-' + u + 'h-' + u + 'v-' + (h - 4 * u) + 'h' + u + 'v-' + u + 'h' + u + 'z" fill="' + G + '" ' + O + '/><path d="M' + (x + 2.6 * u) + ' ' + (y + 0.6 * u) + 'h' + (w * 0.34) + 'v' + (u * 0.7) + 'h-' + (w * 0.34) + 'zM' + (x + 0.6 * u) + ' ' + (y + 2.6 * u) + 'h' + u + 'v' + (h * 0.22) + 'h-' + u + 'z" fill="' + L + '"/>'; }
    function trunk(w, top, r) { var a = 100 - w / 2, b = 100 + w / 2; return '<path d="M' + a + ' ' + top + 'H' + b + 'V' + (190 - r) + 'h' + r + 'v' + r + 'H' + (a - r) + 'v-' + r + 'h' + r + 'z" fill="' + W + '" ' + O + '/>'; }
    var art = [
      '<path d="M96 190v-22h8v22z" fill="' + G + '" ' + O + '/><path d="M96 170H84v-6h-8v-12h14v6h6zM104 170h12v-6h8v-12h-14v6h-6z" fill="' + L + '" ' + O + '/>',
      '<path d="M95 190v-46h10v46z" fill="' + G + '" ' + O + '/><path d="M95 172H80v-6h-9v-13h16v7h8zM105 160h15v-6h9v-13h-16v7h-8z" fill="' + G + '" ' + O + '/><path d="M90 146v-14h6v-8h8v8h6v14z" fill="' + L + '" ' + O + '/>',
      trunk(12, 130, 4) + leaf(68, 86, 64, 54, 7), trunk(18, 118, 7) + leaf(50, 56, 100, 74, 10), trunk(24, 112, 10) + leaf(34, 32, 132, 92, 13),
      trunk(34, 80, 14) + leaf(4, 40, 88, 68, 11) + leaf(108, 36, 88, 68, 11) + leaf(36, 6, 128, 90, 13)
    ][i];
    return '<svg class="ysk" data-n="' + i + '" viewBox="0 0 200 200" aria-hidden="true"><path d="M40 188h120v8H40z" fill="#3f9a4a"/>' + art + '</svg>';
  };
  var css = '.ysf{width:1.25em;height:1.25em;vertical-align:-.28em}.ysp{text-align:center;max-width:640px;width:100%}.ysp h2{font-size:24px;line-height:1.35;margin:0 0 4px}.yst{height:min(26vh,250px);max-width:100%;display:block;margin:0 auto}.ysp p{margin:4px 0 8px;font-size:19px;line-height:1.5}.ysn{display:inline-flex;align-items:center;gap:6px;font-weight:900;font-size:22px;background:#fff;border:3px solid #14285e;border-radius:999px;padding:2px 16px;margin:2px 0 8px}'
    + '.ysh{display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:2px 10px;font-size:20px;margin:2px 0 6px}.ysq{display:inline-flex;gap:2px}.ysq svg{width:32px;height:32px}.ys3{display:flex;justify-content:center;align-items:center;gap:8px;margin:4px 0 10px;background:#fff;border:3px solid #e4d9b8;border-radius:14px;padding:8px 4px 6px}.ys3>div{flex:1;max-width:150px;display:flex;flex-direction:column;align-items:center;gap:4px}.ys3>i{font-style:normal;color:#ff8a1f;font-size:20px}.ys3 span{font-size:16px;font-weight:800;line-height:1.3}.ysp .ys3 .ysm,.ysp .ys3 .ysx,.ysp .ys3 img{width:64px;height:64px;object-fit:contain;display:block}.ys3 .ysi{position:relative;display:block}.ys3 .ysx svg{width:100%;height:100%}'
    + '.ys3 small{display:block;font-size:.85em;color:#6a5a2a}.ys3>div{align-self:flex-start}@media(min-width:700px) and (min-height:700px){.ys3>div{max-width:180px}.ys3 span{font-size:20px}.ysp .ys3 .ysm,.ysp .ys3 .ysx,.ysp .ys3 img{width:92px;height:92px}.ysh{font-size:24px}.ysq svg{width:40px;height:40px}}@media(max-width:480px){.ys3{gap:2px}.ys3>i{font-size:14px}.ys3 span{font-size:13px;white-space:nowrap}}'
    + '.ysr{animation:ysr .5s ease-out both;transform-box:fill-box;transform-origin:center}@keyframes ysr{from{transform:scale(0)}70%{transform:scale(1.2)}to{transform:none}}.still .ysr,.still .ysg g{animation:none}'
    + '.ysg{position:absolute;inset:-6% -4% 0;pointer-events:none;z-index:2}.ysg svg{width:100%;height:100%;display:block;overflow:visible}.ysg g{animation:ysg 2.7s linear infinite}@keyframes ysg{0%,100%{opacity:.15}45%,60%{opacity:1}}'
    + '.ysl{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;max-height:46vh;overflow:auto;-webkit-overflow-scrolling:touch;padding:4px}.ysp .ysl button{display:flex;flex-direction:column;align-items:center;padding:6px 4px;margin:0;font-size:15px;line-height:1.2;min-height:112px}.ysl .ysi,.ysc .ysi{position:relative;display:block}.ysl img{width:76px;height:76px;object-fit:contain;display:block}.ysc{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}.ysp .ysc button{display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 2px;margin:0;font-size:17px;line-height:1.2}.ysc img{width:min(22vw,120px);height:min(22vw,120px);object-fit:contain;display:block}.ysp .ysd{grid-template-columns:1fr;justify-items:center}.ysd img{width:min(34vh,220px);height:min(34vh,220px)}.ysp img.fl{transform:scaleX(-1)}'
    + '.plp{position:relative}.ttl .gos #ys{position:relative;order:0}.ttl .gos #ys.on{background:#fff3a8}.ttl #ys b{display:inline-block;min-width:1.5em;margin-left:6px;border-radius:999px;background:#e0342f;color:#fff;text-align:center}@media(max-height:480px) and (orientation:landscape){.ttl .gos #hn,.ttl .gos #ys{grid-column:auto;min-height:40px;font-size:15px;padding:2px 6px;margin:0;white-space:nowrap}.ttl .gos .prt{grid-column:1/3}}'
    + '@media(max-height:480px){.ysp h2{font-size:19px}.yst{height:23vh}.ys3{margin:2px 0 4px}.ysp .ys3 .ysm,.ysp .ys3 .ysx,.ysp .ys3 img{width:46px;height:46px}.ys3 span{font-size:14px}.ys3 small{display:none}.ysh{margin:0 0 2px;font-size:16px}.ysq svg{width:22px;height:22px}.ysp .row button{min-height:44px;margin:0}.ysp p{font-size:15px;margin:2px 0 4px;line-height:1.35}.ysn{font-size:17px;margin:0 0 4px}.ysl{max-height:52vh}.ysc img{width:26vh;height:26vh}}';
  document.head.appendChild(document.createElement('style')).textContent = css;
  function mem() { try { return JSON.parse(localStorage.getItem('kids_yasu')) || {}; } catch (e) { return {}; } }
  // E＝{ s(), K: rules.json の yasu, now(), save(), sound(名前), still(): 絵の動きを止める設定か, pic(番号) → { idle, flip }, name(番号) }
  X.make = function (E) {
    var ov = null;
    function wait() { return calc(mem(), E.s().ya, E.now(), E.K).n; }
    function put(h) { if (ov) ov.remove(); ov = document.createElement('div'); ov.className = 'ov mid ysv' + (E.still && E.still() ? ' still' : ''); ov.innerHTML = '<div class="panel ysp">' + h + '</div>'; document.body.appendChild(ov); ov.addEventListener('click', function (e) { var b = e.target.closest('button[data-y]'); if (b) act(b.dataset.y, b.dataset.v); }); }
    function img(id) { var a = E.pic(id); return '<img src="' + a.idle + '" alt=""' + (a.flip ? ' class="fl"' : '') + '>'; }
    var who = '';
    // 決まりは、この画面の絵だけで分かるようにする（本人 2026-12-28「設定内容を覚えられないので、子供にもわかるように」）。①休む → ②実が育つ → ③5こで仲間が光る。細かい上限は書かず、いっぱいの時だけ「いっぱい！」
    var PAD = '<svg class="ysm" viewBox="0 0 80 80" aria-hidden="true"><rect x="12" y="6" width="56" height="68" rx="8" fill="#14285e"/><rect x="18" y="12" width="44" height="52" rx="2" fill="#26357f"/><path d="M44 20a16 16 0 1 0 10 26a14 14 0 0 1-10-26z" fill="#ffe58a"/><path d="M47 24h9l-9 10h9" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="40" cy="69" r="2.5" fill="#8fa0e8"/></svg>';
    function main(got) {
      var s = E.s(), y = s.ya || { n: 0 }, n = got ? 0 : wait(), k = E.K.shine, sm = !!s.small, full = n >= E.K.max, can = y.n >= k, dots = '', i;
      for (i = 0; i < k; i++) dots += '<svg viewBox="0 0 40 40">' + (i < y.n ? star(20, 21, 16, '#ffd84d') : star(20, 21, 16, '#e9e2cf', '#a89f88')) + '</svg>';
      put('<h2>' + (full ? (sm ? 'いっぱい！ もらってね' : 'いっぱい！ もらってね') : n ? (sm ? 'みが そだったよ！' : '実が育ったよ！') : got ? got + 'こ もらった！' : sm ? 'おやすみの き' : '休みの木') + '</h2>' + tree(n)
        + '<div class="ysh"><span class="ysq" aria-hidden="true">' + dots + '</span><b>' + (can ? (sm ? 'ひからせられるよ！' : '光らせられるよ！') : (sm ? 'あと ' : 'あと') + (k - y.n) + (sm ? 'こで ひかる' : 'こで光る')) + '</b></div>'
        + '<div class="ys3"><div>' + PAD + '<span>' + (sm ? 'とじて やすむ' : '閉じて休む') + '</span></div><i aria-hidden="true">▶</i><div><span class="ysx">' + X.fruit() + '</span><span>' + (sm ? 'みが そだつ' : '実が育つ') + '<small>' + (sm ? 'よる ねると ' : '夜ねると ') + E.K.night + 'こ</small></span></div><i aria-hidden="true">▶</i><div><span class="ysi">' + img(s.friend) + X.glow(1) + '</span><span>' + k + (sm ? 'こで ひかる' : 'こで光る') + '</span></div></div>'
        + '<div class="row c">' + (n ? '<button class="go" data-y="take">もらう</button>' : (can ? '<button class="go" data-y="list">' + (sm ? 'ひからせる' : '仲間を光らせる') + '</button>' : '') + '<button data-y="x">とじる</button>') + '</div>');
    }
    function list() { var s = E.s(), g = s.ya.g; put('<h2>' + (s.small ? 'だれを ひからせる？' : 'だれを光らせる？') + '</h2><div class="ysl">' + s.friends.map(function (f) { return '<button class="noic" data-y="who" data-v="' + f + '"><span class="ysi">' + img(f) + X.glow(g[f]) + '</span>' + E.name(f) + '</button>'; }).join('') + '</div><div class="row c"><button data-y="main">もどる</button></div>'); }
    function cols() { var s = E.s(), g = s.ya.g; put('<h2>' + (s.small ? 'どの ほしに する？' : 'どの星にする？') + '</h2><div class="ysc">' + COL.map(function (c, i) { return '<button class="noic" data-y="col" data-v="' + (i + 1) + '"' + (g[who] === i + 1 ? ' disabled' : '') + '><span class="ysi">' + img(who) + X.glow(i + 1) + '</span>' + (g[who] === i + 1 ? '今の星' : c[2]) + '</button>'; }).join('') + '</div><p>' + (s.small ? 'ほしの みを ' + E.K.shine + 'こ つかうよ。' : '星の実を' + E.K.shine + 'こ使うよ。') + '</p><div class="row c"><button data-y="list">もどる</button></div>'); }
    function done() { put('<h2>' + E.name(who) + (E.s().small ? 'が ひかった！' : 'が光った！') + '</h2><div class="ysc ysd"><span class="ysi">' + img(who) + X.glow(E.s().ya.g[who]) + '</span></div><p>' + (E.s().small ? 'たたかう ときも、ひかるよ。' : '戦う時も光るよ。') + '</p><div class="row c"><button class="go" data-y="x">やった！</button></div>'); }
    var busy = false;
    async function act(k, v) {
      if (busy) return; busy = true;
      try {
        if (k === 'take') { var n = take(E.s(), mem(), E.now(), E.K); await E.save(); E.sound('get'); main(n || 0); } else if (k === 'col') { if (shine(E.s(), who, +v, E.K)) { await E.save(); E.sound('friend'); done(); } }
        else { E.sound('tap'); if (k === 'x') { ov.remove(); ov = null; if (E.close) E.close(); } else if (k === 'list') list(); else if (k === 'main') main(); else if (k === 'who') { who = v; cols(); } }
      } finally { busy = false; }
    }
    return { open: function () { main(); }, wait: wait };
  };
})(typeof window === 'undefined' ? globalThis : window);
