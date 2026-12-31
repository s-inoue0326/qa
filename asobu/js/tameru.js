// ちからをためる（2026-12-28、本人が設計書を選択）。戦いで1回だけ、息に合わせて ゆっくり力をためると、次に正解した時の攻撃が強くなる
// ・落ち着くと得をする物にする（休むためのボタンは、怒っている時に押さないため）。強さと回数は rules.json の tame、掛けるのは engine.js の step
// ・字を読まなくても分かるように、すう＝ブロックの つぶが主人公へ吸いこまれて 体がふくらむ、はく＝つぶが出て しぼむ。1回の息ごとに、後ろの星が育つ。失敗は無い。続けてたたいている間は、丸が止まって待つ
(function (root) {
  'use strict';
  var HOLD = 900;                                  // さわった後、丸が止まって待つ長さ
  // いまの息の形。t＝ためた時間、sec＝すう長さ、out＝はく長さ、n＝息の数 → { i: 何回目, up: すっているか, r: 丸の大きさ0〜1, p: 全体の割合, end }
  function at(t, sec, out, n) {
    var one = sec + out, i = Math.min(n - 1, Math.floor(t / one)), x = t - i * one, up = x < sec, q = up ? x / sec : Math.max(0, 1 - (x - sec) / out); return { i: i, up: up, r: (1 - Math.cos(Math.PI * Math.min(1, q))) / 2, p: Math.min(1, t / (one * n)), end: t >= one * n };
  }
  // この戦いで、ためられるか
  function can(B, K) { return !!K && !B.tamed && !B.tame && !B.fuse && B.hero.hp > 0; }
  var X = { at: at, can: can, HOLD: HOLD };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Tameru = X;
  var D = document, css = '.tmr{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:rgba(10,14,40,.62);touch-action:none;-webkit-user-select:none;user-select:none}.tmr .tmc{position:relative;width:min(62%,54vh,420px);aspect-ratio:1}.tmr img{position:absolute;object-fit:contain}.arena:has(>.tmr) .u,.arena:has(>.tmr) .plate,.arena:has(>.tmr) .ygi{visibility:hidden}.tmr .tmi{top:22%;width:44%;height:56%;will-change:transform}.tmr .tms{inset:-4% 0 auto;width:100%;height:100%;will-change:transform}.tmr .tmo{left:12%;bottom:8%;width:64%;height:72%;object-position:50% 100%;transform-origin:50% 100%;will-change:transform}.tmr b{position:absolute;left:50%;transform:translateX(-50%);bottom:-14px;padding:2px 18px;border-radius:999px;background:#14285e;white-space:nowrap;font-size:28px;color:#fff}.tmr b:empty{display:none}.tmr .tmx{position:absolute;right:12px;top:12px;min-height:48px}'
    + '.tmb{position:absolute;z-index:11;left:10px;top:130px;min-height:56px;padding:4px 16px 4px 10px;font-size:20px;display:inline-flex;align-items:center;gap:6px;background:linear-gradient(180deg,#ffe58a,#ffb321);color:#3a2a18}.tmb svg{width:36px;height:36px}.tmb:not(.big){padding:4px 8px;min-width:56px;justify-content:center}.tmb:not(.big)>span:not(.fu-p){display:none}.tmb.big{animation:tmb 1.6s ease-in-out infinite alternate}@keyframes tmb{to{box-shadow:0 0 0 5px rgba(255,216,77,.8),0 0 20px #ffb321}}.still .tmb{animation:none!important}.num.tmn{font-size:64px;color:#ffd84d}.arena .u.tmd::before{content:"";position:absolute;z-index:-1;left:50%;top:-12%;width:125%;aspect-ratio:1;margin-left:-62.5%;background:url(img/chu/hoshi_on.webp) 50% 50%/contain no-repeat;animation:tmd .7s ease-in-out infinite alternate}@keyframes tmd{from{transform:translateY(3%) rotate(-6deg)}to{transform:translateY(-6%) rotate(6deg)}}.still .arena .u.tmd::before{animation:none}@media(orientation:landscape){.tmb{top:70px}.fub~.tmb{left:150px}}@media(max-height:500px){.num.tmn{font-size:38px}.tmr b{font-size:20px;bottom:-8px}.tmr .tmc{width:46vh}.tmb{min-height:44px;font-size:17px;left:76px;top:6px}.fub~.tmb{left:76px}.tmb svg{width:28px;height:28px}}';
  function el(h) { var d = D.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  function style() { if (!D.getElementById('tmcss')) { var s = D.createElement('style'); s.id = 'tmcss'; s.textContent = css; D.head.appendChild(s); } }
  X.button = function (f, big, pic) { style(); var b = el('<button class="tmb fu' + (big ? ' big' : '') + '" data-yo="ちからを ためる" aria-label="ためる">' + pic + '<span>ためる</span></button>'); b.addEventListener('click', f); return b; };
  // o＝{ box: 戦いの絵の箱, T: 時計, n: 息の数, sec, out, pic: まん中の絵, live(): 画面が替わっていないか, say(文), play(音) } → ためたら true、やめたら false
  X.run = function (o) {
    style(); return new Promise(function (ok) {
      var T = o.T, v = el('<div class="tmr"><div class="tmc"><img class="tms" src="img/chu/hoshi_on.webp" alt=""><img class="tmo" src="' + o.pic + '" alt=""><img class="tmi" src="img/shizu/gyu2.webp" alt=""><img class="tmi" src="img/shizu/gyu2.webp" alt=""><b></b></div><button class="tmx">やめる</button></div>'), g = v.querySelector('.tmo'), p = v.querySelector('.tms'), b = v.querySelector('b'), I = v.querySelectorAll('.tmi'), t = 0, was = T.now, stop = -1e9, key = '', end = false;
      function fin(j) { if (end) return; end = true; T.onFrame = null; v.remove(); ok(j); }
      v.addEventListener('pointerdown', function () { stop = T.now; }); v.addEventListener('click', function (e) { e.stopPropagation(); }); v.querySelector('.tmx').addEventListener('click', function () { o.play('tap'); fin(false); });
      T.onFrame = function () {
        if (!o.live()) return fin(false); var d = Math.min(100, T.now - was); was = T.now; if (T.now - stop > HOLD) t += d; var a = at(t, o.sec, o.out, o.n), k = a.i + (a.up ? 'u' : 'd');
        I.forEach(function (x, i) { var f = 1 - a.r; x.style[i ? 'right' : 'left'] = (18 - 62 * f).toFixed(1) + '%'; x.style.transform = 'scale(' + (i ? -1 : 1) * (0.5 + 0.7 * f).toFixed(3) + ',' + (0.5 + 0.7 * f).toFixed(3) + ')'; x.style.opacity = Math.min(1, f * 4).toFixed(2); }); g.style.transform = 'scale(' + (0.7 + 0.52 * a.r).toFixed(3) + ',' + (0.76 + 0.34 * a.r).toFixed(3) + ')' + (o.flip ? ' scaleX(-1)' : ''); p.style.transform = 'scale(' + (0.25 + 0.95 * a.p).toFixed(3) + ')'; if (k !== key) { key = k; b.textContent = a.up ? 'すって…' : 'はいて…'; if (a.i === 0 || o.n < 3) o.say(a.up ? 'ゆっくり すって' : 'ふうっと はいて'); if (!a.up) o.play('charge'); } if (a.end) fin(true);
      };
      o.box.appendChild(v);
    });
  };
})(typeof window === 'undefined' ? globalThis : window);
