// 紙で解いた分だけ、問題なしで戦える事を見せる（本人 2026-12-31。見本）：すみに、解いた紙が小さく出て、時間とともに小さくなる。攻撃のたびに紙から光の玉が飛んで、攻撃する子に力をわたす
//   紙の大きさは残りの時間だけで決める。玉は見せる動きだけ（何回攻撃しても減り方は同じ）。分や秒は子どもに出さない
//   玉の絵は、レベルアップと同じ立体の絵（img/tama/、nobi.js）。攻撃する子の属性の玉になる
(function (root) {
  'use strict';
  var K = { MIN: 0.58 }, T = root.Clock, url = '', id = '';
  // 残りの割合 r（0〜1）から、紙の大きさ（0.58〜1）。20段なので、目に見えて変わる時だけ描き直す
  K.dai = function (r) { return Math.round((K.MIN + (1 - K.MIN) * Math.max(0, Math.min(1, r))) * 30) / 30; };
  if (typeof module !== 'undefined') { module.exports = K; return; }
  // すみの紙は、小さくても「解いて 丸が付いた紙」と分かるように、いつも同じ絵（本物の紙の写真は、小さいと白い板に見える）。写真は遊びの始まりの大きい所だけ
  K.uri = function () { return 'data:image/svg+xml,' + encodeURIComponent(Matomete.kami(1).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); };
  // 今日の紙の写真（端末の中だけ）。無ければ ''
  K.photo = async function () {
    var l = (Yomu.list() || []).concat(Yomu.nokoL(GameSave.id()) || []).filter(function (p) { return p.mt; }), p = l[l.length - 1]; if (!p) return url; if (p.rid0 === id && url) return url;
    try { var u = await Yomu.img(p); if (u) { if (url) URL.revokeObjectURL(url); url = u; id = p.rid0; } } catch (e) {} return url;
  };
  K.put = function (g, r, soon) {   // g＝すみの札（.ygi）
    css(); g.classList.add('kmd'); var e = g.querySelector('.kmp'), z = K.dai(r); if (!e) { g.innerHTML = '<div class="kmp">' + Matomete.kami(1) + '</div>'; e = g.firstChild; }
    if (e.dataset.z !== String(z)) { e.dataset.z = z; e.style.setProperty('--z', z); } g.classList.toggle('soon', !!soon);
  };
  // 紙から、攻撃する子 u へ玉が飛ぶ。ar＝戦いの場、at＝[x, y, 幅]
  K.tobu = async function (ar, at, type, live, u) {   // u＝攻撃する子（着いた時に光る）
    var g = ar.querySelector('.ygi.kmd'); if (!g || !live()) return; css(); var a = ar.getBoundingClientRect(), b = g.getBoundingClientRect(), z = Math.max(56, at[2] * 0.56), x = b.left + b.width / 2 - a.left, y = b.top + b.height * 0.8 - a.top, tx = at[0], ty = at[1], d = document.createElement('div');
    d.className = 'kmt'; d.style.cssText = 'left:' + (x - z / 2) + 'px;top:' + (y - z / 2) + 'px;width:' + z + 'px;height:' + z + 'px'; d.innerHTML = '<b class="otm" style="position:absolute;inset:0"><b style="background-image:url(' + Nobi.src(type || 'li') + ')"></b></b>'; ar.appendChild(d); Sound.play('charge');
    var p = g.querySelector('.kmp'); if (p && !T.still) T.anim(p, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.7)', offset: 0.3 }, { filter: 'brightness(1)' }], 420);
    var mx = (tx - x) / 2, my = Math.min(0, ty - y) / 2 - 26;
    if (T.still) { d.style.left = tx - z / 2 + 'px'; d.style.top = ty - z / 2 + 'px'; await T.wait(260); }
    else { await T.anim(d, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.25 }, { transform: 'translate(' + mx + 'px,' + ((ty - y) / 2 + my * 0.4) + 'px) scale(1.05)', opacity: 1, offset: 0.6 }, { transform: 'translate(' + (tx - x) + 'px,' + (ty - y) + 'px) scale(.75)', opacity: 1 }], 760, { easing: 'ease-in-out' }); }
    d.remove(); if (u && !T.still && live()) T.anim(u, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.6) drop-shadow(0 0 10px #ffd23f)' }, { filter: 'brightness(1)' }], 260);
  };
  // ミニゲーム・レースの始まり（本人 2026-12-31「光の玉みたいなコインみたいな感じで、チャリンチャリンチャリンと入ってスタート」）：紙から玉が3つ、丸いくぼみに入って「スタート！」
  //   見せるだけ：コインは減らさない・紙の時間も余分に減らさない。1.8秒ほど。さわれば すぐ始まる。動きを止める設定では、入った絵だけ
  K.hajimari = async function (type, live) {
    css(); var u = await K.photo(), o = document.createElement('div'), end = false, i, B = '<b class="otm" style="position:absolute;inset:0"><b style="background-image:url(' + Nobi.src(type || 'li') + ')"></b></b>', wait = function (ms) { var t0 = performance.now(); return new Promise(function (ok) { (function f() { if (end || performance.now() - t0 >= ms) ok(); else setTimeout(f, 30); })(); }); };
    o.className = 'kmh noruby'; o.innerHTML = '<div class="kmhp">' + (u ? '<img alt="解いた 紙" src="' + u + '">' : Matomete.kami(1)) + '</div><div class="kmhs"><i></i><i></i><i></i></div><strong></strong>'; o.addEventListener('pointerdown', function (e) { e.stopPropagation(); end = true; }); document.body.appendChild(o);
    var P = o.querySelector('.kmhp'), S = o.querySelectorAll('i'), W = o.querySelector('strong'); await wait(250);
    for (i = 0; i < 3 && !end && live(); i++) {
      if (!T.still) {
        var a = P.getBoundingClientRect(), b = S[i].getBoundingClientRect(), d = document.createElement('div'), dx = a.left + a.width / 2 - b.left - b.width / 2, dy = a.top + a.height / 2 - b.top - b.height / 2; d.className = 'kmhb'; d.innerHTML = B; S[i].appendChild(d);
        d.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.3)', opacity: 0 }, { transform: 'translate(' + dx * 0.7 + 'px,' + (dy - 30) + 'px) scale(1.15)', opacity: 1, offset: 0.35 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'ease-in' }); await wait(300); if (!end) S[i].animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 200 });
      } else S[i].innerHTML = '<div class="kmhb">' + B + '</div>';
      if (!end) Sound.play('get'); await wait(T.still ? 0 : 90);
    }
    if (!end && live()) { W.textContent = 'スタート！'; Sound.play('win'); await wait(650); } o.remove(); return live();
  };
  function css() {
    if (document.getElementById('kmcss')) return; var c = document.createElement('style'); c.id = 'kmcss'; document.head.appendChild(c);
    c.textContent = '.ygi.kmd{height:118px;justify-content:center}.ygi.kmd.ybt{margin-top:8px}.kmp{width:120px;transform:rotate(-5deg) scale(var(--z,1));transition:transform .8s;transform-origin:50% 50%}.ygi .kmp svg{width:100%;height:auto!important;max-width:none!important;margin:0!important;filter:drop-shadow(0 0 2px #2b2340) drop-shadow(0 5px 6px rgba(20,16,40,.6))}.kmt{position:absolute;z-index:6;pointer-events:none;filter:drop-shadow(0 0 3px #b45f00) drop-shadow(0 0 12px #ffb92e)}'
      + '.ygi.kmd.rkm{visibility:visible;position:absolute;right:calc(190px + env(safe-area-inset-right));top:calc(2px + env(safe-area-inset-top));height:74px;width:80px;margin:0}.rkm .kmp{width:74px}'
      + '@media(max-width:699px){.ygi.kmd{height:84px}.kmp{width:74px}}@media(max-height:480px){.ygi.kmd{height:70px}.kmp{width:60px}}.arena:has(.yjk) .kmd{visibility:hidden}'
      + '.kmh{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:min(4vh,30px);background:rgba(24,18,54,.86);touch-action:none}.kmhp{height:min(38vh,300px);aspect-ratio:3/4;transform:rotate(-4deg)}.kmhp img{width:100%;height:100%;object-fit:cover;object-position:50% 0;background:#fff;border:6px solid #fffdf5;border-radius:10px;box-shadow:0 8px 20px rgba(0,0,0,.5);box-sizing:border-box}.kmhp svg{width:100%;height:100%!important;max-width:none!important;margin:0!important}.kmhs{display:flex;gap:min(5vw,28px)}.kmhs i{position:relative;display:block;width:min(20vw,16vh,104px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 50% 38%,#241c46 0 52%,#3a3060 70%);border:min(1.4vw,1.4vh,9px) solid #a9a3b5;border-color:#d9d4e2 #a9a3b5 #7d7690;box-shadow:inset 0 8px 12px rgba(0,0,0,.65),0 6px 0 #57506b,0 10px 14px rgba(0,0,0,.45);box-sizing:border-box}.kmhb{position:absolute;inset:2%}.kmh strong{height:1.2em;font-size:min(11vw,9vh,58px);line-height:1.2;color:#ffe14d;font-weight:900;-webkit-text-stroke:10px #2b2340;paint-order:stroke fill}';
  }
  root.Kamidama = K;
})(typeof window !== 'undefined' ? window : globalThis);
