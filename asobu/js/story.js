// 絵つきのお話。1枚ごとの絵・文・音の並びは data/town.json の story.intro（小さい子は intros）にある。
// Story.play(一覧) → 終わると終わる約束。さわると次へ進む。「1つ とばす」も1場面だけ（子どもが始まりの話を全部飛ばしていたため。本人 2027-01-01）
//   1場面は Story.min ミリ秒は見える。早く押した時は、むだにせず、その時間がたったら次へ進む（連打しても1場面ずつ）
//   一覧の1枚 = { pic: 絵の名前（img/story/<pic>.webp、1000×800）, say: [文…], bgm: 曲, se: 音（無くてもよい）, hi: 1＝いなずまで光る }
//   場面を足す時は、絵を img/story/ に置いて、一覧に1つ足すだけ
// 動く絵のお話（伝説の旅。town.json の tale の e）：pic の代わりに
//   bg: 背景（img/ からの名前。無ければ星空）, dk: 1＝夜の暗さ, ac: [{ i: 絵 か t: 字 か slot: 取りもどした数, x・y: まん中の場所（場面の幅・高さの％）, w: 幅（％）, fx・fy: 出てくる所（ここから x・y へ動く）, d: 何秒かけて, dl: 何秒後に, fl: 1＝左右を逆に, sk: 1＝ふるえる, up: 1＝ふわふわ, n: こまの数（横に n こま並べた絵。くるくる動く） }]
// Story.play(一覧, { tag: 'den' 言い伝え・'hon' 本当の話, land: { n: 国の名前, i: 絵, p: 絵の中の場所 }, voice: 1 }) … どこの国の、昔話か本当の話かを、左上の札と はじめの声で知らせる。voice＝すぐ読む
(function (root) {
  'use strict';
  function el(h) { var d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  function src(x) { return 'img/story/' + x.pic + '.webp'; }
  function pic(i) { return /\.webp$/.test(i) ? i : 'img/' + i + '.webp'; }
  // 場面に重ねる物1つ。slot＝10の伝説：取りもどした分は色つき、次は光り、残りは かげ
  function part(a) {
    var at = 'left:' + a.x + '%;top:' + a.y + '%;width:' + a.w + '%';
    if (a.slot != null) { for (var h = '', k = 1; k <= 10; k++) h += '<i class="' + (k <= a.slot ? 'on' : k === a.slot + 1 ? 'nx1' : '') + '"><img src="img/ko_d' + k + '.webp" alt=""></i>'; return '<div class="sac slt" style="' + at + '">' + h + '</div>'; }
    if (a.n) return '<div class="sac" style="' + at + '"><i class="sfr" style="background-image:url(' + pic(a.i) + ')"></i></div>';
    return a.t ? '<b class="sac stx" style="' + at + '">' + a.t + '</b>' : '<div class="sac" style="' + at + '"><img src="' + pic(a.i) + '" alt=""' + (a.fl ? ' style="transform:scaleX(-1)"' : '') + '></div>';
  }
  function move(e, a) {
    var W = e.parentNode.clientWidth / 100, H = e.parentNode.clientHeight / 100, c = 'translate(-50%,-50%)';
    if (a.fx != null || a.fy != null) { var dx = ((a.fx == null ? a.x : a.fx) - a.x) * W, dy = ((a.fy == null ? a.y : a.fy) - a.y) * H, up = a.arc ? a.arc * H : 0; e.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) ' + c }, { transform: 'translate(' + dx / 2 + 'px,' + (dy / 2 - up) + 'px) ' + c, offset: 0.5 }, { transform: c }], { duration: (a.d || 1.2) * 1000, delay: (a.dl || 0) * 1000, easing: a.arc ? 'linear' : 'ease-out', fill: 'backwards' }); }
    var g = e.firstElementChild || e; if (a.n) g.animate([{ backgroundPositionX: '0%' }, { backgroundPositionX: a.n / (a.n - 1) * 100 + '%' }], { duration: a.n * 125, iterations: Infinity, easing: 'steps(' + a.n + ')' }); if (a.up) g.animate([{ translate: '0 0' }, { translate: '0 -6%' }, { translate: '0 0' }], { duration: 2600, iterations: 8, easing: 'ease-in-out' }); if (a.sk) g.animate([{ rotate: '0deg' }, { rotate: '-5deg' }, { rotate: '5deg' }, { rotate: '0deg' }], { duration: 420, delay: (a.sk === 1 ? 0.8 : a.sk) * 1000, iterations: 5 });
  }
  // お話が閉じた後も連打が続くと、次の画面のボタン（同じ所にある「もどる」など）まで押してしまう。手が0.5秒 止まるまで（長くても2.5秒）、押しても何も起きない
  function shizuka() {
    if (!root.Story.min) return; var EV = ['pointerdown', 'touchstart', 'mousedown', 'click'], t0 = Date.now(), last = t0;
    function no(e) { var n = Date.now(); if (n - last > 500 || n - t0 > 2500) return off(); last = n; e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); }
    function off() { EV.forEach(function (k) { root.removeEventListener(k, no, true); }); }
    EV.forEach(function (k) { root.addEventListener(k, no, { capture: true, passive: false }); });
  }
  root.Story = {
    min: 1200,
    play: function (list, o) {
      o = o || {}; var L = o.land, NM = L ? L.n + (o.tag === 'hon' ? 'の本当の話' : 'の昔話') : '';
      var still = root.Clock.still;
      return new Promise(function (ok) {
        var i = 0, t0 = 0, tm = 0, w = el('<div class="ov story"><button class="skip">1つ とばす</button><div class="stage"></div><div class="panel talk"><div class="tx"></div><div class="dots">' + list.map(function () { return '<i></i>'; }).join('') + '</div><span class="nx">▼ つぎ</span></div></div>'), st = w.querySelector('.stage'); if (still) w.classList.add('nomo');
        list.forEach(function (x) { (x.pic ? [src(x)] : (x.bg ? ['img/' + x.bg + '.webp'] : []).concat((x.ac || []).filter(function (a) { return a.i; }).map(function (a) { return pic(a.i); }))).forEach(function (u) { new Image().src = u; }); });   // 次の絵を待たせない
        function put() {
          var x = list[i]; tm = 0; t0 = Date.now(); w.querySelector('.nx').style.opacity = ''; st.innerHTML = (x.pic ? '<img src="' + src(x) + '" alt="">' : (x.bg ? '<img src="img/' + x.bg + '.webp" alt="">' : '') + (x.ac || []).map(part).join('')) + (L && !x.nt ? '<div class="stg ' + (o.tag || 'go') + '"><i style="background-image:url(img/' + L.i + '.webp);background-position:' + L.p + '"></i><b>' + (o.tag ? NM : L.n) + '</b></div>' : ''); st.className = 'stage' + (x.hi ? ' kaminari' : '') + (x.dk ? ' dk' : '') + (x.pic || x.bg ? '' : ' sp');
          var im = st.querySelector('img'), at = i; if (im && !im.complete) im.onload = function () { if (at === i && !tm) t0 = Date.now(); };   // 絵が出てから数える
          w.querySelector('.tx').innerHTML = '<span>' + x.say.join('<br>') + '</span>'; w.querySelectorAll('.dots i').forEach(function (d, k) { d.classList.toggle('on', k === i); });
          root.Bgm.play(x.bgm); if (x.se) root.Sound.play(x.se); if (root.Yomi && (root.Yomi.auto || o.voice)) root.Yomi.say((o.tag && !i && NM ? NM + 'だよ。 ' : '') + x.say.join(' '));
          if (!still) { st.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 260 }); if (!x.ac || x.bg) st.firstChild.animate([{ transform: 'scale(1.07)' }, { transform: 'none' }], { duration: 5000, easing: 'ease-out' }); if (x.ac) [].forEach.call(st.querySelectorAll('.sac'), function (e, k) { move(e, x.ac[k]); }); }
        }
        function next() { if (!w.isConnected) return; if (++i < list.length) put(); else end(); }
        function end() { if (root.Yomi) root.Yomi.stop(); w.remove(); shizuka(); ok(); }
        w.addEventListener('click', function (e) { root.Sound.unlock(); var p = Date.now() - t0, m = root.Story.min; if (e.target.closest('.vb') || tm || p < Math.min(250, m)) return; root.Sound.play('tap'); if (p >= m) return next(); w.querySelector('.nx').style.opacity = 0.35; tm = setTimeout(next, m - p); });
        document.body.appendChild(w); put();
      });
    }
  };
})(this);
