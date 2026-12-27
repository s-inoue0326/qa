// もらった物が飛び出す演出（本人の依頼 2026-12-28「何が得られたか目で見てわかるように」）。どの遊びからでも、1行で呼べる
//   Loot.play([{ img: 絵, n: いくつ, name: '呼び名', use: '何に使うか', uimg: 使い道の絵, have: 今の合計, snd: 音 }], { from, box, big, still, keep })
//     … 物が from から ポンと飛び出す → 地面で はねる → 上の箱へ飛びこみ、数が増える（約1秒）。終わると続きへ（Promise）。さわると、すぐ終わりの形になる
//   from＝出てくる所（要素か [x, y]。画面の左上から数える）。無ければ画面のまん中 ／ box＝箱を置く親。無ければ画面全体の上（2.4秒で消える）
//   keep＝1 で消さずに置いておく（box ごと消えるまで） ／ big＝1 はボス・レア（光の輪がつき、少し長い） ／ still＝1 は動かさず、絵と数だけ
//   ・n が 0 の物は出さない。1つも無ければ何もしない。飛ぶ数は多くて8つ（数の表示は、必ず本当の数）
//   ・音は Sound.play の coin（チャリン）・stone（ポン）・item。文に漢字を使うページは、ふりがなを自分で付ける（name・use は HTML のまま入る）
(function (root) {
  'use strict';
  var CSS = '.lt{position:fixed;inset:0;z-index:95;pointer-events:none}.lt.in{position:absolute;z-index:9}.lt-b{position:absolute;left:50%;top:calc(12px + env(safe-area-inset-top));transform:translateX(-50%);display:flex;gap:8px;max-width:calc(100% - 12px)}.lt.in .lt-b{top:64px}'
    + '.lt-c{min-width:88px;box-sizing:border-box;padding:6px 10px 5px;text-align:center;background:rgba(255,250,235,.97);border:3px solid #ffb400;border-radius:16px;box-shadow:0 4px 0 rgba(43,28,12,.45);color:#2b2340;font-weight:800;line-height:1.2;white-space:nowrap}.lt-t{display:flex;align-items:center;justify-content:center;gap:4px}.lt-t img{width:50px;height:50px;object-fit:contain}.lt-t b{font-size:32px;color:#c8400a}'
    + '.lt-n{font-size:14px}.lt-u{display:flex;align-items:center;justify-content:center;gap:4px;margin-top:3px;padding-top:3px;border-top:2px dotted #d9c9a6;font-size:14px}.lt-u img{width:30px;height:30px;object-fit:contain}.lt-p{position:absolute;left:0;top:0;object-fit:contain;will-change:transform}'
    + '.lt-r{position:absolute;border-radius:50%;background:repeating-conic-gradient(#fff6 0 8deg,transparent 8deg 20deg),radial-gradient(#fff,#ffe14dcc 32%,transparent 68%)}'
    + '@media(max-width:480px){.lt-b{gap:5px}.lt-c{min-width:78px;padding:4px 7px}.lt-t img{width:40px;height:40px}.lt-t b{font-size:27px}.lt-n,.lt-u{font-size:13px}}'
    + '@media(max-height:480px){.lt.in .lt-b{top:4px}.lt-c{padding:2px 8px;min-width:70px}.lt-t img{width:32px;height:32px}.lt-t b{font-size:22px}.lt-n,.lt-u{font-size:12px}.lt-u{margin-top:1px;padding-top:1px}.lt-u img{width:20px;height:20px}}';
  function el(h) { var d = document.createElement('div'); d.innerHTML = h; return d.firstChild; }
  function snd(k) { if (root.Sound) root.Sound.play(k); }
  function play(list, o) {
    o = o || {}; list = (list || []).filter(function (x) { return x && x.n > 0; }); if (!list.length) return Promise.resolve();
    if (!document.getElementById('lt-css')) { var st = document.createElement('style'); st.id = 'lt-css'; st.textContent = CSS; document.head.appendChild(st); }
    var T = root.Clock || {}, still = o.still != null ? o.still : !!T.still || !!root.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches, fast = T.boost || 1;
    var w = el('<div class="lt' + (o.box ? ' in' : '') + '" role="status"><div class="lt-b">' + list.map(function (x) {
      return '<div class="lt-c"><div class="lt-t"><img src="' + x.img + '" alt=""><b>＋0</b></div>' + (x.name ? '<div class="lt-n">' + x.name + '</div>' : '') + (x.use ? '<div class="lt-u">' + (x.uimg ? '<img src="' + x.uimg + '" alt="">' : '') + '<span>' + x.use + '</span></div>' : '') + '</div>';
    }).join('') + '</div></div>'), cs = [].slice.call(w.querySelectorAll('.lt-c')), anims = [], tms = [], over = false, done;
    (o.box || document.body).appendChild(w);
    function put(i, n) { cs[i].querySelector('b').textContent = '＋' + n; }
    function later(f, ms) { tms.push(setTimeout(f, ms / fast)); }
    function run(e, kf, ms, opt) { var a = e.animate(kf, Object.assign({ duration: ms / fast, easing: 'linear', fill: 'both' }, opt || {})); anims.push(a); return a; }
    var end = new Promise(function (ok) { done = ok; });
    function finish() {                          // 終わりの形：飛ぶ物を消し、本当の数を出す
      if (over) return; over = true; tms.forEach(clearTimeout); root.removeEventListener('pointerdown', finish, true); [].forEach.call(w.querySelectorAll('.lt-p,.lt-r'), function (p) { p.remove(); }); anims.forEach(function (a) { a.cancel(); });
      list.forEach(function (x, i) { put(i, x.n); }); if (!o.keep) setTimeout(function () { w.remove(); }, 2400 / fast); done();
    }
    if (still || !w.animate) { list.forEach(function (x) { snd(x.snd || 'item'); }); finish(); return end; }
    root.addEventListener('pointerdown', finish, true);
    var B = w.getBoundingClientRect(), f = o.from, r = f && f.getBoundingClientRect && f.getBoundingClientRect(), z = Math.max(26, Math.min(54, Math.min(B.width, B.height) * 0.1)) * (o.big ? 1.25 : 1);
    var sx = (r ? r.left + r.width / 2 : f ? f[0] : B.left + B.width / 2) - B.left, sy = (r ? r.top + r.height * 0.45 : f ? f[1] : B.top + B.height * 0.5) - B.top, gy = Math.min(B.height - z, (r ? r.bottom - B.top : sy + B.height * 0.16) - z * 0.6);
    if (o.big) { var R = z * 6, ray = el('<div class="lt-r" style="left:' + (sx - R / 2) + 'px;top:' + (sy - R / 2) + 'px;width:' + R + 'px;height:' + R + 'px"></div>'); w.insertBefore(ray, w.firstChild); run(ray, [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1) rotate(20deg)', offset: 0.3 }, { opacity: 0, transform: 'scale(1.3) rotate(60deg)' }], 1500); }
    cs.forEach(function (c, i) { run(c, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], 200, { delay: 120 / fast }); });
    var N = 0, total = 0, last = 0; list.forEach(function (x) { x.k = Math.min(x.n, list.length > 2 ? 4 : 8, x.n < 5 ? 5 : 8); total += x.k; });
    list.forEach(function (x, i) {
      var t = cs[i].querySelector('.lt-t img').getBoundingClientRect(), tx = t.left + t.width / 2 - B.left, ty = t.top + t.height / 2 - B.top, got = 0;
      for (var j = 0; j < x.k; j++) (function (j) {
        var q = N++, at = q * 45, side = total < 2 ? -0.5 : (q / (total - 1)) * 2 - 1, gx = Math.max(z * 0.6, Math.min(B.width - z * 0.6, sx + side * Math.min(B.width * 0.3, z * 3.4) - z * 0.6)), up = sy - z * (2.2 + (q % 3) * 0.5), hold = (o.big ? 1000 : 720) + q * 30, p = el('<img class="lt-p" src="' + x.img + '" alt="" style="width:' + z + 'px;height:' + z + 'px;opacity:0">'); w.appendChild(p);
        function at_(X, Y, s, d) { return 'translate(' + (X - z / 2) + 'px,' + (Y - z / 2) + 'px) scale(' + s + ') rotate(' + d + 'deg)'; }
        run(p, [{ opacity: 1, transform: at_(sx, sy, 0.3, 0), easing: 'cubic-bezier(.2,.7,.5,1)' }, { opacity: 1, transform: at_((sx + gx) / 2, up, 1.1, side * 160), offset: 0.36, easing: 'cubic-bezier(.5,0,.9,.5)' }, { opacity: 1, transform: at_(gx, gy, 1, side * 340), offset: 0.7, easing: 'ease-out' }, { opacity: 1, transform: at_(gx + side * 6, gy - z * 0.55, 1, side * 350), offset: 0.85, easing: 'ease-in' }, { opacity: 1, transform: at_(gx + side * 10, gy, 1, side * 360) }], 560, { delay: at / fast });
        if (j < 3) later(function () { snd(x.snd || 'item'); }, at + 40);                // 飛び出す音
        later(function () { run(p, [{ opacity: 1, transform: at_(gx + side * 10, gy, 1, 0) }, { opacity: 1, transform: at_(tx, ty, 0.7, 0) }], 260, { easing: 'cubic-bezier(.5,0,.8,.4)' }); }, hold);
        later(function () { p.style.visibility = 'hidden'; got++; put(i, got === x.k ? x.n : Math.floor(x.n * got / x.k)); cs[i].animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], 120); if (got === x.k) snd(x.snd || 'item'); }, hold + 260);
        last = Math.max(last, hold + 260);
      })(j);
    });
    later(finish, last + 90); return end;
  }
  root.Loot = { play: play };
})(window);
