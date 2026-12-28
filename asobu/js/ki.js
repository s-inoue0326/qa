// 休ませている間の景色：暗い夜空と丘に、木がゆっくり育つだけ（2026-12-28、本人依頼「真っ暗だと面白くない。休んでいる木が成長しているとか」「終わりの画面もそろえて」）
// ・使う所：ochi.js（いったん休ませる）、rimocon.js（時間で終わった画面・遊べる時間の外の画面）
// ・眺める遊びにならないように：さわっても何も起きない、星の実は付けない（怒って止めた時間が得にならない形）。動きは、ゆっくり大きくなる事だけ
// ・木の絵は yasu.js の Yasu.tree(p)。中の線には触らない（絵は後で替わる）。読めていない時は、丘と空だけ
(function (root) {
  'use strict';
  var D = document, X = root.Ki = {};
  var css = '.kis{position:absolute;inset:0;overflow:hidden;pointer-events:none;background:linear-gradient(#070d1c,#13233a 58%,#1d3a44)}.kis>.kih{position:absolute;left:0;right:0;bottom:0;width:100%;height:32%;display:block;opacity:1}.kit{position:absolute;left:50%;bottom:13%;width:min(80vw,60vh);aspect-ratio:1;margin-left:calc(min(80vw,60vh) / -2);opacity:.78}.kit>*{position:absolute;inset:0;transform-origin:50% 94%;transition:opacity 3s,transform 5s linear;opacity:0}.kit>.kio{opacity:1}.kit svg,.kit img{position:absolute;inset:0;width:100%;height:100%;opacity:1}'
    + '.kis i{position:absolute;width:4px;height:4px;border-radius:50%;background:#cfdcf5;opacity:.5}@media print{.kis{display:none!important}}';
  // box の中に景色を敷く。p()＝いまの育ち具合 0〜1。返すのは、片づける関数
  X.lay = function (box, p) {
    if (!D.getElementById('kicss')) { var c = D.createElement('style'); c.id = 'kicss'; c.textContent = css; D.head.appendChild(c); }
    var o = D.createElement('div'), n = -1, now = null, tm; o.className = 'kis'; o.setAttribute('aria-hidden', 'true');
    o.innerHTML = [[8, 12], [21, 30], [34, 8], [47, 20], [63, 11], [74, 27], [90, 17], [94, 38], [5, 44]].map(function (s) { return '<i style="left:' + s[0] + '%;top:' + s[1] + '%"></i>'; }).join('') + '<svg class="kih" viewBox="0 0 100 24" preserveAspectRatio="none"><path d="M0 12Q25 2 52 7T100 9V24H0z" fill="#16323a"/></svg><div class="kit"></div><svg class="kih" viewBox="0 0 100 24" preserveAspectRatio="none"><path d="M0 17Q30 8 60 12T100 15V24H0z" fill="#1d4038"/></svg>';
    box.insertBefore(o, box.firstChild);
    function look() {
      if (!o.isConnected && n >= 0) return clearInterval(tm); if (!root.Yasu || !root.Yasu.tree) return; var S = (root.Yasu.STEPS || 6) - 1, v = Math.max(0, Math.min(1, p())), k = Math.min(S, Math.floor(v * S + 1e-6)), f = k === S ? 1 : v * S - k;
      if (k !== n) { var old = now; now = D.createElement('div'); now.innerHTML = root.Yasu.tree(v); now.style.transform = 'scale(.88)'; o.querySelector('.kit').appendChild(now); void now.offsetWidth; swap(now, old, n); n = k; if (root.Yasu.pre) root.Yasu.pre(k + 1); }
      now.style.transform = 'scale(' + (0.88 + 0.12 * f).toFixed(3) + ')';
    }
    // 新しい絵が読めてから入れ替える。読めない時（電波が無い）は、前の絵のまま、次の5秒でもう一度
    function swap(a, old, k0) {
      var g = a.querySelector('img'); function ok() { a.className = 'kio'; if (old) { old.className = ''; setTimeout(function () { old.remove(); }, 3200); } }
      if (!g || g.complete && g.naturalWidth) return ok(); g.onload = ok; g.onerror = function () { a.remove(); if (now === a) { now = old; n = k0; } };
    }
    look(); tm = setInterval(look, 5000); return function () { clearInterval(tm); o.remove(); };
  };
})(window);
