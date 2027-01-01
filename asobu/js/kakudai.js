// 画面の拡大とずれを防ぎ、起きてしまったら自動で元の見え方に戻す（iPadのSafariは、viewport の maximum-scale を守らないことがある）
// 1) 2本指の拡大と、2回たたく拡大を始めさせない 2) それでも大きくなった時は、大きくなった分だけ全体を小さく写し、指でもどさなくても全部が見えるようにする
// ページが縦や横へずれた時（文字を入れるキーボードを閉じた後など）は、先頭へもどす。紙を撮るページでは使わない（写真を大きくして見るため）
(function () {
  var vv = window.visualViewport, H = document.documentElement, K = window.Kakudai = { on: false }, tm = 0;
  var st = document.createElement('style'); st.textContent = 'html,body{touch-action:pan-x pan-y}button,a{touch-action:pan-x pan-y!important}input,select,textarea{font-size:max(16px,1em)!important;touch-action:pan-x pan-y}.cmd.scy{overflow-y:auto;-webkit-overflow-scrolling:touch}'; document.head.appendChild(st);
  ['gesturestart', 'gesturechange'].forEach(function (k) { document.addEventListener(k, function (e) { if (!big()) e.preventDefault(); }, { passive: false }); });   // もう大きくなっている時は、指でも戻せるように止めない
  document.addEventListener('touchmove', function (e) { if (e.touches.length > 1 && e.cancelable && !big()) e.preventDefault(); }, { passive: false });
  function big() { return !!vv && vv.scale > 1.01; }
  function typing() { var a = document.activeElement; return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName); }
  // ページの置き場が画面より広くなっている時（iPad の Safari は、横へはみ出す物が一度でもあると置き場を広げ、拡大していなくても はしが切れたまま戻らない。本人の写真 2026-12-28）
  function wide() { return !!vv && (innerWidth > vv.width * vv.scale + 2 || H.clientWidth > vv.width * vv.scale + 2); }
  function low() { return !!vv && !big() && (vv.height < H.clientHeight - 8 || vv.offsetTop > 1); }   // Safari の帯などで、見えている高さがページの高さより低い時
  // 動かないはずの入れ物（画面全体・地図・洞窟・戦い）が横や縦へずれていたら、先頭へもどす。ずれると、左のスティックの矢印が画面の外へ隠れる
  function home() { [document.body, document.getElementById('app')].concat([].slice.call(document.querySelectorAll('.fld,.arena'))).forEach(function (e) { if (e && (e.scrollLeft || e.scrollTop)) { e.scrollLeft = 0; e.scrollTop = 0; } }); }
  var sig = '', stay = 0;   // stay＝置き場が広がった事がある（その時の見える幅）。直すと置き場が元にもどり、外すと また広がる作りの物があるので、画面を回すまで 付けたままにする
  K.fit = function () {
    var b = document.body; if (!b) return; if (typing()) return;                  // 文字を入れている間は、キーボードのために動くので さわらない
    if (window.scrollX || window.scrollY) window.scrollTo(0, 0); home(); if (wide()) stay = Math.round(vv.width * vv.scale); else if (stay && Math.abs(stay - Math.round(vv.width * vv.scale)) > 2) stay = 0; K.on = big() || low() || !!stay;
    if (!K.on) { if (H.classList.contains('kkd')) { H.classList.remove('kkd'); b.style.transform = b.style.transformOrigin = b.style.width = b.style.height = ''; sig = ''; window.dispatchEvent(new Event('resize')); } return; }
    var z = vv.scale || 1, w = Math.round(vv.width * vv.scale), h = Math.round(low() || stay ? vv.height * vv.scale : H.clientHeight), t = 'translate(' + vv.pageLeft + 'px,' + vv.pageTop + 'px) scale(' + 1 / z + ')'; if (!H.classList.contains('kkd')) H.classList.add('kkd'); b.style.width = w + 'px'; b.style.height = h + 'px'; b.style.transformOrigin = '0 0'; b.style.transform = t; if (sig !== w + 'x' + h) { sig = w + 'x' + h; window.dispatchEvent(new Event('resize')); }
  };
  // 戦いの下の箱（問題と答え）が画面の下で切れる時は、上の戦いの絵を縮めて、箱を必要な高さまで広げる。それでも入らなければ、箱の中を指で動かせるようにする
  var LEAST = 110, raf = 0;                     // LEAST＝戦いの絵に残す高さ
  // 答えの札の下はし。札は小さい所から大きくなって出てくるので、動いている途中の scrollHeight では足りず、長い答えが下で少し切れた。動きを除いた場所（offset）で数える
  function soko(c) {
    var g = c.querySelector('.g4:not(.gone)'), b = g && g.lastElementChild; if (!b || !b.offsetHeight || b.offsetParent !== g.offsetParent || b.offsetTop - g.offsetTop + b.offsetHeight - g.offsetHeight < 2) return 0;   // 札が自分の箱に入っている時は数えない（数えると、箱をのばすたびに札ものびて、くり返し大きくなる）
    var z = c.offsetHeight ? c.getBoundingClientRect().height / c.offsetHeight : 1; return Math.ceil((g.getBoundingClientRect().top - c.getBoundingClientRect().top) / (z || 1) + c.scrollTop + b.offsetTop - g.offsetTop + b.offsetHeight + (parseFloat(getComputedStyle(c).paddingBottom) || 0));
  }
  K.room = function () {
    raf = 0; [].forEach.call(document.querySelectorAll('.arena+.cmd,.snb+.cmd'), function (c) {
      var a = c.previousElementSibling, z = innerWidth + 'x' + innerHeight; if (c.dataset.z !== z) { c.dataset.z = z; c.style.minHeight = c.style.maxHeight = ''; c.classList.remove('scy'); }
      var need = Math.max(c.scrollHeight, soko(c)), over = need - c.clientHeight; if (over < 1) return; if (Math.abs(a.getBoundingClientRect().bottom - c.getBoundingClientRect().top) > 4) { c.classList.add('scy'); return; }   // 絵と箱が左右にならぶ低い画面では、広げられない
      var h = c.offsetHeight + Math.min(over + 8, Math.max(0, a.offsetHeight - LEAST)); c.style.maxHeight = 'none'; c.style.minHeight = h + 'px'; c.classList.toggle('scy', Math.max(c.scrollHeight, soko(c)) - c.clientHeight > 1);
    });
  };
  function ask() { if (!raf) raf = requestAnimationFrame(K.room); }
  document.addEventListener('DOMContentLoaded', function () { var a = document.getElementById('app') || document.body; new MutationObserver(ask).observe(a, { childList: true, subtree: true }); window.addEventListener('resize', ask); });
  setInterval(function () { if (!document.hidden && (stay ? sig !== Math.round(vv.width * vv.scale) + 'x' + Math.round(vv.height * vv.scale) : wide())) K.fit(); }, 1000);   // 置き場が広がっただけでは、合図が何も来ない
  function soon() { clearTimeout(tm); tm = setTimeout(K.fit, 120); }
  if (vv) { vv.addEventListener('resize', soon); vv.addEventListener('scroll', soon); } window.addEventListener('scroll', soon); document.addEventListener('scroll', function (e) { var t = e.target; if (t === document.body || t.id === 'app' || t.classList && (t.classList.contains('fld') || t.classList.contains('arena'))) soon(); }, true); window.addEventListener('orientationchange', soon); window.addEventListener('resize', soon); window.addEventListener('pageshow', soon); document.addEventListener('focusout', soon); document.addEventListener('visibilitychange', soon);
})();
