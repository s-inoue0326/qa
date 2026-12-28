// たき火の ひと休み（2026-12-28）。うまくいかない戦いの後、地図にもどった所で、仲間と10秒だけ火に当たる。物語の中の間（ま）で、おしおきでも ごほうびでもない
// ・出るのは、mark() で印が付いた時だけ。20分に1回まで。目の休憩（shisei.js）が近い時（画面を見た時間が、休憩まであと eye 分）は、そちらにまかせる。コインや経験値は出さない（くやしがるほど得をする形にしない）
// ・火は1回だけ ゆっくり大きくなって小さくなる（息1回の長さ）。「行こう」で いつでも進める。数は rules.json の takibi
(function (root) {
  'use strict';
  // 出してよいか。z＝{ mk: 印の時刻, last: 前に出した時刻 }、left＝目の休憩まであと何分か（休憩を出さない設定なら null）
  function due(z, t, left, K) { return !!z.mk && t - z.mk < K.keep * 60000 && !(z.last && t >= z.last && t - z.last < K.every * 60000) && !(left != null && left < K.eye); }
  var X = { due: due };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Takibi = X; var O = null, mk = 0, busy = false;
  var css = '.tkb{position:fixed;inset:0;z-index:60;background:#0d1230 center/cover;display:flex;align-items:flex-end;justify-content:center;overflow:hidden}.tkb:before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 50% 78%,rgba(255,150,50,.38),rgba(8,10,34,.72) 60%)}.tkb .tkr{position:relative;display:flex;align-items:flex-end;justify-content:center;gap:2vmin;margin-bottom:14vh;width:100%}.tkb .tkr img{width:min(30vw,40vh);height:min(30vw,40vh);object-fit:contain;object-position:bottom}.tkb .tkr img:last-child{transform:scaleX(-1)}.tkb svg{width:min(26vw,34vh);height:min(26vw,34vh);overflow:visible}.tkb .fl{transform-origin:50px 92px}.tkb p{position:absolute;top:12vh;left:0;right:0;margin:0;text-align:center;font-size:30px;font-weight:700;color:#ffe9b8;text-shadow:0 2px 0 #1a1030}.tkb button{position:absolute;right:16px;bottom:16px;min-height:52px;padding:4px 22px;font-size:20px}@media(max-height:500px){.tkb p{top:6vh;font-size:22px}.tkb .tkr{margin-bottom:8vh}}';
  var FIRE = '<svg viewBox="0 0 100 100" aria-hidden="true"><g class="fl"><path d="M50 8 C62 30 82 42 80 66 C79 84 66 92 50 92 C34 92 21 84 20 66 C19 50 32 44 36 28 C42 34 44 40 45 46 C50 36 52 22 50 8Z" fill="#ff6a2b"/><path d="M52 34 C58 48 69 56 67 71 C66 84 58 90 50 90 C41 90 33 84 33 72 C33 62 41 58 43 50 C47 54 48 57 49 61 C52 54 53 44 52 34Z" fill="#ffb02e"/><path d="M51 58 C55 66 59 70 58 78 C57 86 54 89 50 89 C45 89 42 86 42 79 C42 72 48 68 51 58Z" fill="#fff0a8"/></g><rect x="14" y="88" width="72" height="11" rx="5" fill="#7a4a24" transform="rotate(7 50 93)"/><rect x="14" y="88" width="72" height="11" rx="5" fill="#93592c" transform="rotate(-7 50 93)"/></svg>';
  X.mark = function () { mk = Date.now(); };
  X.busy = function () { return busy; };
  X.show = function () {
    return new Promise(function (ok) {
      var K = O.K, d = document.createElement('div'), p = O.pics(), n = K.sec * 1000; d.className = 'ov tkb novb'; d.style.backgroundImage = 'url(img/bg/yoru_b.webp)';
      d.innerHTML = '<p>ちょっと ひとやすみ</p><div class="tkr"><img src="' + p[0] + '" alt="">' + FIRE + '<img src="' + p[1] + '" alt=""></div><button>行こう</button>';
      document.body.appendChild(d); var f = d.querySelector('.fl'), end = false, tm; if (f.animate) f.animate([{ transform: 'scale(.72)' }, { transform: 'scale(1.12)', offset: 0.42 }, { transform: 'scale(.72)' }], { duration: n, easing: 'ease-in-out', fill: 'forwards' });
      function fin() { if (end) return; end = true; clearTimeout(tm); O.hush(); d.remove(); ok(); }
      d.querySelector('button').addEventListener('click', function () { O.sound('tap'); fin(); }); tm = setTimeout(fin, n); if (O.voice()) O.say('ちょっと ひとやすみ');
    });
  };
  async function step() {
    if (busy || !mk || !O || document.hidden) return; var s = O.save(); if (!s) return; var z = s.tkb = s.tkb || {}, t = Date.now(); if (t - mk > O.K.keep * 60000) { mk = 0; return; }
    if (!due({ mk: mk, last: z.last }, t, O.eye(), O.K)) { if (z.last && t - z.last < O.K.every * 60000) mk = 0; return; } if (!O.ready()) return;
    busy = true; mk = 0; z.last = t; O.put(); var un = O.stop(); try { await X.show(); } catch (e) { console.error(e); } finally { un(); busy = false; }
  }
  // o＝{ K, save(), put(), ready(), eye(): 目の休憩まであと何分, stop(): 止めて、元へ戻す関数を返す, pics(): [主人公, 仲間] の絵, voice(), say(文), hush(), sound(音) }
  X.start = function (o) { O = o; var c = document.createElement('style'); c.textContent = css; document.head.appendChild(c); setInterval(step, 1000); };
})(typeof window === 'undefined' ? globalThis : window);
