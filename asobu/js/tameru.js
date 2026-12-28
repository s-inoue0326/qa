// ちからをためる（2026-12-28、本人が設計書を選択）。戦いで1回だけ、息に合わせて ゆっくり力をためると、次に正解した時の攻撃が強くなる
// ・落ち着くと得をする物にする（休むためのボタンは、怒っている時に押さないため）。強さと回数は rules.json の tame、掛けるのは engine.js の step
// ・字を読まなくても分かるように、丸が大きくなる（すう）・小さくなる（はく）。失敗は無い。続けてたたいている間は、丸が止まって待つ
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
  var D = document, css = '.tmr{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:rgba(10,14,40,.62);touch-action:none;-webkit-user-select:none;user-select:none}.tmr .tmc{position:relative;width:min(62%,54vh,420px);aspect-ratio:1}.tmr svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.tmr .tmo{transform-origin:50px 50px;will-change:transform}.tmr img{position:absolute;left:31%;top:31%;width:38%;height:38%;object-fit:contain}.tmr b{position:absolute;left:0;right:0;bottom:-46px;text-align:center;font-size:28px;color:#fff;text-shadow:0 2px 0 #14285e}.tmr .tmx{position:absolute;right:12px;top:12px;min-height:48px}'
    + '.tmb{position:absolute;z-index:11;left:10px;top:130px;min-height:56px;padding:4px 16px 4px 10px;font-size:20px;display:inline-flex;align-items:center;gap:6px;background:linear-gradient(180deg,#ffe58a,#ffb321);color:#3a2a18}.tmb svg{width:36px;height:36px}.tmb:not(.big){padding:4px 8px;min-width:56px;justify-content:center}.tmb:not(.big) span{display:none}.tmb.big{animation:tmb 1.6s ease-in-out infinite alternate}@keyframes tmb{to{box-shadow:0 0 0 5px rgba(255,216,77,.8),0 0 20px #ffb321}}.still .tmb{animation:none!important}.num.tmn{font-size:64px;color:#ffd84d}.tmd img{filter:drop-shadow(0 0 8px #ffd84d) drop-shadow(0 0 18px #ffb321)}@media(orientation:landscape){.tmb{top:70px}.fub~.tmb{left:150px}}@media(max-height:500px){.num.tmn{font-size:38px}.tmr b{font-size:20px;bottom:-30px}.tmr .tmc{width:46vh}.tmb{min-height:44px;font-size:17px;left:76px;top:6px}.fub~.tmb{left:76px}.tmb svg{width:28px;height:28px}}';
  var MARK = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="#e2622f" stroke-width="3" stroke-dasharray="5 5"/><circle cx="20" cy="20" r="11" fill="#ff8a2f"/><path d="M22 11l-7 11h5l-2 8 8-12h-5z" fill="#fff"/></svg>';
  function el(h) { var d = D.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  function style() { if (!D.getElementById('tmcss')) { var s = D.createElement('style'); s.id = 'tmcss'; s.textContent = css; D.head.appendChild(s); } }
  X.button = function (f, big) { style(); var b = el('<button class="tmb' + (big ? ' big' : '') + '" aria-label="ためる">' + MARK + '<span>ためる</span></button>'); b.addEventListener('click', f); return b; };
  // o＝{ box: 戦いの絵の箱, T: 時計, n: 息の数, sec, out, pic: まん中の絵, live(): 画面が替わっていないか, say(文), play(音) } → ためたら true、やめたら false
  X.run = function (o) {
    style(); return new Promise(function (ok) {
      var T = o.T, C = 2 * Math.PI * 47, v = el('<div class="tmr"><div class="tmc"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="5"/><circle class="tmp" cx="50" cy="50" r="47" fill="none" stroke="#ffd84d" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '" transform="rotate(-90 50 50)"/><g class="tmo"><circle cx="50" cy="50" r="42" fill="#ff9a3c" opacity=".55"/><circle cx="50" cy="50" r="34" fill="#ffd84d" opacity=".8"/></g></svg><img src="' + o.pic + '" alt=""><b></b></div><button class="tmx">やめる</button></div>'), g = v.querySelector('.tmo'), p = v.querySelector('.tmp'), b = v.querySelector('b'), t = 0, was = T.now, stop = -1e9, key = '', end = false;
      function fin(j) { if (end) return; end = true; T.onFrame = null; v.remove(); ok(j); }
      v.addEventListener('pointerdown', function () { stop = T.now; }); v.addEventListener('click', function (e) { e.stopPropagation(); }); v.querySelector('.tmx').addEventListener('click', function () { o.play('tap'); fin(false); });
      T.onFrame = function () {
        if (!o.live()) return fin(false); var d = Math.min(100, T.now - was); was = T.now; if (T.now - stop > HOLD) t += d; var a = at(t, o.sec, o.out, o.n), k = a.i + (a.up ? 'u' : 'd');
        g.style.transform = 'scale(' + (0.5 + 0.62 * a.r).toFixed(3) + ')'; p.style.strokeDashoffset = C * (1 - a.p); if (k !== key) { key = k; b.textContent = a.up ? 'すって…' : 'はいて…'; if (a.i === 0 || o.n < 3) o.say(a.up ? 'ゆっくり すって' : 'ふうっと はいて'); if (!a.up) o.play('charge'); } if (a.end) fin(true);
      };
      o.box.appendChild(v);
    });
  };
})(typeof window === 'undefined' ? globalThis : window);
