// 絵つきのお話。1枚ごとの絵・文・音の並びは data/town.json の story.intro（小さい子は intros）にある。
// Story.play(一覧) → 終わるか「とばす」と終わる約束。さわると次へ進む
//   一覧の1枚 = { pic: 絵の名前（img/story/<pic>.webp、1000×800）, say: [文…], bgm: 曲, se: 音（無くてもよい）, hi: 1＝いなずまで光る }
//   場面を足す時は、絵を img/story/ に置いて、一覧に1つ足すだけ
(function (root) {
  'use strict';
  function el(h) { var d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  function src(x) { return 'img/story/' + x.pic + '.webp'; }
  root.Story = {
    play: function (list) {
      var still = root.Clock.still;
      return new Promise(function (ok) {
        var i = 0, t0 = 0, w = el('<div class="ov story"><button class="skip">とばす</button><div class="stage"></div><div class="panel talk"><div class="tx"></div><div class="dots">' + list.map(function () { return '<i></i>'; }).join('') + '</div><span class="nx">▼ つぎ</span></div></div>'), st = w.querySelector('.stage'); if (still) w.classList.add('nomo');
        list.forEach(function (x) { new Image().src = src(x); });   // 次の絵を待たせない
        function put() {
          var x = list[i]; t0 = Date.now(); st.innerHTML = '<img src="' + src(x) + '" alt="">'; st.className = 'stage' + (x.hi ? ' kaminari' : '');
          w.querySelector('.tx').innerHTML = '<span>' + x.say.join('<br>') + '</span>'; w.querySelectorAll('.dots i').forEach(function (d, k) { d.classList.toggle('on', k === i); });
          root.Bgm.play(x.bgm); if (x.se) root.Sound.play(x.se); if (root.Yomi && root.Yomi.auto) root.Yomi.say(x.say.join(' '));
          if (!still) { st.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 260 }); st.firstChild.animate([{ transform: 'scale(1.07)' }, { transform: 'none' }], { duration: 5000, easing: 'ease-out' }); }
        }
        function end() { if (root.Yomi) root.Yomi.stop(); w.remove(); ok(); }
        w.addEventListener('click', function (e) { root.Sound.unlock(); if (e.target.closest('.skip')) { root.Sound.play('tap'); return end(); } if (e.target.closest('.vb') || Date.now() - t0 < 250) return; root.Sound.play('tap'); if (++i < list.length) put(); else end(); });
        document.body.appendChild(w); put();
      });
    }
  };
})(this);
