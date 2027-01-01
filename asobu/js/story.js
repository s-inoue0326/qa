// 絵つきのお話。1枚ごとの絵・文・音の並びは data/town.json の story.intro（小さい子は intros）にある。
// Story.play(一覧, { n: 前に最後まで見た回数 }) → 終わると終わる約束（true＝最後まで見た、false＝全部とばした）
//   1回のタッチで、会話1つ（1場面）だけ進む。「つぎへ」の矢印ボタンも同じ（本人 2027-01-01「一回タッチするだけで全部話が飛ぶのはもったいない。タッチすると会話が次に」）
//   はじめの Story.kai 回（3回）は、出てから Story.min（1.5秒）は次へ進まない。早く押した分は、むだにせず、その時間がたったら進む。それより後は待たず、「ぜんぶ とばす」も出る
// Story.okuri(箱, 次へ, { n: 前に見た回数, box: 矢印を置く所, all: 全部とばす }) … 進み方だけの部品。授業など、ほかの画面でも使える。返り値の hajime() を、会話が替わるたびに呼ぶ。owari() で片づけ（次の画面のボタンを連打で押さない）
//   一覧の1枚 = { pic: 絵の名前（img/story/<pic>.webp、1000×800）, say: [文…], bgm: 曲, se: 音（無くてもよい。並べると0.7秒ごとに続けて鳴る）, hi: 1＝いなずまで光る }
//   場面を足す時は、絵を img/story/ に置いて、一覧に1つ足すだけ
// 動く絵のお話（伝説の旅。town.json の tale の e）：pic の代わりに
//   bg: 背景（img/ からの名前。無ければ星空）, dk: 1＝夜の暗さ・2＝まっ暗で、いなずまの時だけ影が見える・3＝深い夜, ac: [{ i: 絵 か t: 字 か slot: 取りもどした数, x・y: まん中の場所（場面の幅・高さの％）, w: 幅（％）, fx・fy: 出てくる所（ここから x・y へ動く）, d: 何秒かけて, dl: 何秒後に, fl: 1＝左右を逆に, sk: 1＝ふるえる, up: 1＝ふわふわ, n: こまの数（横に n こま並べた絵。くるくる動く） }]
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
  function css() {
    if (document.getElementById('okcss')) return; var c = document.createElement('style'); c.id = 'okcss'; document.head.appendChild(c);
    c.textContent = '.oktg{position:absolute;right:10px;bottom:8px;min-height:48px;min-width:112px;padding:2px 16px;border-radius:14px;border:3px solid #7a3b00;background:#ff8a1f;color:#fff;font:inherit;font-size:20px;font-weight:900;line-height:1.2;cursor:pointer;transition:opacity .2s}.oktg i{font-style:normal;margin-left:.3em}.oktg.mada{opacity:.35}';
  }
  function okuri(w, next, o) {
    o = o || {}; css(); var S = root.Story, min = (o.n || 0) < S.kai ? S.min : 0, t0 = 0, tm = 0, lit = 0, hid = 0, b = document.createElement('button'), k; b.type = 'button'; b.className = 'oktg noic novb'; b.innerHTML = 'つぎへ<i>▶</i>'; (o.box || w).appendChild(b);
    if (o.all && (!min || !S.min)) { k = document.createElement('button'); k.type = 'button'; k.className = 'skip'; k.textContent = 'ぜんぶ とばす'; w.appendChild(k); }
    function hajime(e) { if (e && !min) return; var y = e && tm; clearTimeout(tm); clearTimeout(lit); tm = 0; t0 = hid = Date.now(); if (!document.hidden) hid = 0; if (y) tm = hid ? -1 : setTimeout(go, min); b.classList.toggle('mada', min > 0); if (min) lit = setTimeout(function () { b.classList.remove('mada'); }, min); }
    function go() { tm = 0; if (w.isConnected) next(); }
    // 画面を閉じている間は、見た時間に入れない。もどったら、残りの時間から続ける
    function kakure() { if (!w.isConnected) return document.removeEventListener('visibilitychange', kakure); if (document.hidden) { hid = hid || Date.now(); if (tm) { clearTimeout(tm); tm = -1; } } else if (hid) { t0 += Date.now() - hid; hid = 0; if (tm) tm = setTimeout(go, Math.max(0, min - (Date.now() - t0))); } }
    document.addEventListener('visibilitychange', kakure);
    w.addEventListener('click', function (e) {
      if (root.Sound && root.Sound.unlock) root.Sound.unlock(); var p = Date.now() - t0; if (e.target.closest('.vb') || tm || p < (S.min ? 250 : 0)) return; if (root.Sound) root.Sound.play('tap');   // 0.25秒＝1回のつもりの2度押し
      if (k && k.contains(e.target)) return o.all(); if (p >= min) return go(); tm = setTimeout(go, min - p);
    });
    return { hajime: hajime, owari: function () { document.removeEventListener('visibilitychange', kakure); clearTimeout(tm); clearTimeout(lit); shizuka(); } };
  }
  root.Story = {
    min: 1500, kai: 3, okuri: okuri,
    play: function (list, o) {
      o = o || {}; var L = o.land, NM = L ? L.n + (o.tag === 'hon' ? 'の本当の話' : 'の昔話') : '';
      var still = root.Clock.still;
      return new Promise(function (ok) {
        var i = 0, ok1, w = el('<div class="ov story"><div class="stage"></div><div class="panel talk"><div class="tx"></div><div class="dots">' + list.map(function () { return '<i></i>'; }).join('') + '</div></div></div>'), st = w.querySelector('.stage'); if (still) w.classList.add('nomo');
        list.forEach(function (x) { (x.pic ? [src(x)] : (x.bg ? ['img/' + x.bg + '.webp'] : []).concat((x.ac || []).filter(function (a) { return a.i; }).map(function (a) { return pic(a.i); }))).forEach(function (u) { new Image().src = u; }); });   // 次の絵を待たせない
        function put() {
          var x = list[i]; ok1.hajime(); st.innerHTML = (x.pic ? '<img src="' + src(x) + '" alt="">' : (x.bg ? '<img src="img/' + x.bg + '.webp" alt="">' : '') + (x.ac || []).map(part).join('')) + (L && !x.nt ? '<div class="stg ' + (o.tag || 'go') + '"><i style="background-image:url(img/' + L.i + '.webp);background-position:' + L.p + '"></i><b>' + (o.tag ? NM : L.n) + '</b></div>' : ''); st.className = 'stage' + (x.hi ? ' kaminari' : '') + (x.dk ? ' dk' + (x.dk > 1 ? x.dk : '') : '') + (x.pic || x.bg ? '' : ' sp');
          var im = st.querySelector('img'), at = i; if (im && !im.complete) im.onload = function () { if (at === i) ok1.hajime(true); };   // 絵が出てから数える
          w.querySelector('.tx').innerHTML = '<span>' + x.say.join('<br>') + '</span>'; w.querySelectorAll('.dots i').forEach(function (d, k) { d.classList.toggle('on', k === i); });
          root.Bgm.play(x.bgm); (x.se ? [].concat(x.se) : []).forEach(function (k, j) { var at = i; if (!j) root.Sound.play(k); else setTimeout(function () { if (at === i && w.isConnected) root.Sound.play(k); }, j * 700); }); if (root.Yomi && (root.Yomi.auto || o.voice)) root.Yomi.say((o.tag && !i && NM ? NM + 'だよ。 ' : '') + x.say.join(' '));
          if (!still) { st.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 260 }); if (!x.ac || x.bg) st.firstChild.animate([{ transform: 'scale(1.07)' }, { transform: 'none' }], { duration: 5000, easing: 'ease-out' }); if (x.ac) [].forEach.call(st.querySelectorAll('.sac'), function (e, k) { move(e, x.ac[k]); }); }
        }
        function end(all) { if (root.Yomi) root.Yomi.stop(); w.remove(); ok1.owari(); ok(all); }
        ok1 = okuri(w, function () { if (++i < list.length) put(); else end(true); }, { n: o.n, box: w.querySelector('.panel'), all: function () { end(false); } });
        document.body.appendChild(w); put();
      });
    }
  };
})(this);
