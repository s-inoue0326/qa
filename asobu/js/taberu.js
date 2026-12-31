// モンスターが宿題の紙を食べる絵。あそぶページ（ui.js の homework）と取り込みページ（toru/）の両方で使う。記録・音には触らない。
// t.bite(v)＝ガブッとかみつく（v まで食べる）、t.jaws()＝大きな口が画面を包む、t.power()＝力がわく
// var t = Taberu.put(置く所, { idle, open, flip, wd, mouth, still, img }); t.eat(0〜1) で食べ進む、t.chew(true) で口を動かす、t.off() で止める
// front: 1＝正面を向いた子（太陽神）。紙は顔をかくさないように、はじめは右どなり（t.motsu() で口の下へ来る）、上から食べて、下から口へ上がる
(function (root) {
  'use strict';
  var CSS = '.tb{position:relative;height:100%;width:100%;overflow:hidden}.tb .tbs{position:absolute;left:50%;bottom:0;height:min(112%,66vw,470px);aspect-ratio:1.42;transform:translateX(-50%)}'
    + '.tb .tbm{position:absolute;left:0;bottom:0;height:100%;aspect-ratio:1}.tb .tbm img{position:absolute;inset:0;width:100%!important;height:100%!important;max-width:none!important;object-fit:contain;visibility:hidden}.tb .tbm img.tbv{visibility:visible}.tb .tbm.fl{transform:scaleX(-1)}.tb .tbm.wd img:last-child{transform-origin:50% 95.3%;transform:scale(1.4)}'
    + '.tb .tbw{position:absolute;overflow:hidden;right:0}.tb .tbp{position:absolute;inset:0;transition:transform .35s ease-out;background:#fff;border:2px solid #7d8aa5;border-radius:4px;overflow:hidden}.tb .tbp img,.tb .tbp svg{width:100%;height:100%;object-fit:contain;background:#dfe6ef;display:block}'
    + '.tb .tbk{position:absolute;width:5%;aspect-ratio:1;background:#fff;border:1px solid #7d8aa5;opacity:0}.tb.tbo .tbm{animation:tbn .5s ease-in-out infinite alternate}.tb.tbo .tbm.fl{animation-name:tbf}.tb.tbo .tbk{animation:tbk .7s ease-out infinite}.tb.tbo .tbk:nth-child(2n){animation-delay:.3s}'
    + '@keyframes tbn{from{transform:none}to{transform:scale(1.02,.97)}}@keyframes tbf{from{transform:scaleX(-1)}to{transform:scale(-1.02,.97)}}@keyframes tbk{0%{opacity:1;transform:none}100%{opacity:0;transform:translate(var(--x),160%) rotate(120deg)}}.tb .tbm{transform-origin:50% 100%}.tb.tbq .tbp{transition:none}.tb.tbf .tbg{top:auto;bottom:5%}.tb .tbg{position:absolute;left:50%;top:6%;transform:translateX(-50%) rotate(-6deg);font-size:clamp(34px,min(11vw,9vh),84px);font-weight:900;line-height:1;white-space:nowrap;color:#ffe14d;-webkit-text-stroke:.16em #14285e;paint-order:stroke fill;z-index:5;pointer-events:none}'
    + '.tb .tbj{position:absolute;left:-2%;width:104%;height:58%;z-index:4;background:#c8322a}.tb .tbj svg{position:absolute;left:0;width:100%;height:26%;display:block}.tb .tbj.u{top:0;transform:translateY(-105%)}.tb .tbj.u svg{top:86%}.tb .tbj.d{bottom:0;transform:translateY(105%)}.tb .tbj.d svg{bottom:86%;transform:scaleY(-1)}.tb .tbr{position:absolute;left:50%;top:55%;width:170%;aspect-ratio:1;transform:translate(-50%,-50%);opacity:0;background:repeating-conic-gradient(rgba(255,225,77,.95) 0 9deg,rgba(255,140,30,.15) 9deg 20deg);border-radius:50%;-webkit-mask:radial-gradient(#000 15%,transparent 68%);mask:radial-gradient(#000 15%,transparent 68%)}.tb .tbs{z-index:1}.paused .tb *{animation-play-state:paused}';
  var SHEET = '<svg viewBox="0 0 60 80" aria-hidden="true"><rect width="60" height="80" fill="#fff"/><path d="M8 11h28" stroke="#2f6fd0" stroke-width="5"/><g stroke="#8b94a8" stroke-width="2.4"><path d="M8 24h44M8 33h36M8 50h44M8 59h30M8 68h40"/></g><path d="M40 40l4 5 9-10" fill="none" stroke="#e8543f" stroke-width="3.4"/></svg>';
  var Taberu_jaw;
  function put(box, o) {
    if (!document.getElementById('tbcss')) { var c = document.createElement('style'); c.id = 'tbcss'; c.textContent = CSS; document.head.appendChild(c); }
    var mx = (o.flip ? 1 - o.mouth[0] : o.mouth[0]) / 1.42 * 100, my = o.mouth[1] * 100, e = document.createElement('div'), tm = 0, last = 0; e.className = 'tb novb' + (o.still ? ' tbq' : '') + (o.front ? ' tbf' : ''); e.setAttribute('aria-hidden', 'true');
    mx += 3; e.innerHTML = '<div class="tbs"><div class="tbm' + (o.flip ? ' fl' : '') + (o.wd ? ' wd' : '') + '"><img class="tbv" alt=""><img alt=""></div><div class="tbw"><div class="tbp">' + (o.img ? '<img alt="">' : SHEET) + '</div></div>' + [0, 1, 2, 3].map(function (i) { return '<i class="tbk" style="left:' + (mx + 1) + '%;top:' + (my - 3) + '%;--x:' + (i * 70 - 60) + '%"></i>'; }).join('') + '</div>';
    var m = e.querySelectorAll('.tbm img'), w = e.querySelector('.tbw'), p = e.querySelector('.tbp'); m[0].src = o.idle; m[1].src = o.open; if (o.img) p.firstChild.src = o.img;
    w.style.left = mx + '%'; w.style.width = '31%'; w.style.right = 'auto'; w.style.top = my - 29 + '%'; w.style.height = '58%'; if (o.front) { w.style.left = mx - 14 + '%'; w.style.width = '22%'; w.style.top = my + 1 + '%'; w.style.height = '42%'; w.style.overflow = 'visible'; p.style.transform = 'translate(168%,-34%) rotate(6deg)'; } box.textContent = ''; box.appendChild(e);
    function mouth(on) { m[0].classList.toggle('tbv', !on); m[1].classList.toggle('tbv', on); }
    var t = {
      el: e, eat: function (v) {                          // v＝食べた割合。左のふちを、かんだ形に切る
        last = Math.max(0, Math.min(1, v)); var l = last * 100, a = []; if (o.front) { for (var j = 0; j <= 8; j++) a.push(j / 8 * 100 + '% ' + (last ? l + (j % 2 ? 9 : 0) : 0) + '%'); p.style.clipPath = 'polygon(' + a.join(',') + ',100% 100%,0 100%)'; p.style.transform = 'translateY(' + -100 * last + '%)'; return; } for (var i = 0; i <= 12; i++) a.push((last ? l + (i % 2 ? 13 : 0) : 0) + '% ' + i / 12 * 100 + '%'); p.style.clipPath = 'polygon(100% 100%,100% 0,' + a.join(',') + ')'; p.style.transform = 'translateX(' + -103 * last + '%)';
      },
      motsu: function () { p.style.transform = 'none'; },
      page: function (u) { if (p.firstChild.src !== u && p.firstChild.tagName === 'IMG') p.firstChild.src = u; },
      chew: function (on) { clearInterval(tm); tm = 0; e.classList.toggle('tbo', !!on && !o.still); mouth(!!on); if (on && !o.still) { var k = 1; tm = setInterval(function () { if (!e.isConnected) return clearInterval(tm); mouth(k = !k); }, 320); } },
      open: function (on) { mouth(on); },
      say: function (x) { var g = document.createElement('div'); g.className = 'tbg'; g.textContent = x; var old = e.querySelector('.tbg'); if (old) old.remove(); if (x) e.appendChild(g); return g; },
      face: function (u) { t.chew(false); m[0].src = u; }, off: function () { clearInterval(tm); e.remove(); }
    };
    return t;
  }
  // ブロックの歯がならんだ、上下の大きな口
  Taberu_jaw = function (e) { return ['u', 'd'].map(function (k) { var j = document.createElement('div'); j.className = 'tbj ' + k; j.innerHTML = '<svg viewBox="0 0 80 20" preserveAspectRatio="none">' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return '<path d="M' + (i * 10 + .6) + ' 0h8.8v11h-2v5h-4.8v-5h-2z" fill="#fff" stroke="#14285e" stroke-width=".5"/>'; }).join('') + '</svg>'; e.appendChild(j); return j; }); };
  root.Taberu = { jaw: Taberu_jaw, put: put, SHEET: SHEET };
})(this);
