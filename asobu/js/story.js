// 絵つきの おはなし。1まいごとの文と絵の並びは data/town.json の story.intro にある。
// Story.play(まい一覧, { art, sample }) → おわるか とばすと終わる約束。さわると つぎへ進む
(function (root) {
  'use strict';
  var T = root.Clock, P = root.Pixel;
  function el(h) { var d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  function lamp(on) { return '<div class="lamp' + (on ? ' lit' : '') + '"><svg viewBox="0 0 60 72"><path d="M22 9a8 8 0 0 1 16 0" fill="none" stroke="#5b3a1d" stroke-width="5"/><path d="M12 12h36l5 10H7z" fill="#8a5a2c" stroke="#4a2f16" stroke-width="3" stroke-linejoin="round"/><path d="M11 22h38v34H11z" fill="' + (on ? '#ffe36b' : '#6f7488') + '" stroke="#4a2f16" stroke-width="4"/><path d="M24 22v34M36 22v34" stroke="#4a2f16" stroke-width="2.500" opacity=".55"/>' + (on ? '<path d="M30 29c7 8 7 12 6 16a6.500 6.500 0 0 1-12 0c-1-5 3-8 6-16z" fill="#ff8a1c"/><path d="M30 38c3 4 3 6 2 8a2.500 2.500 0 0 1-4 0c-1-2 1-4 2-8z" fill="#fff2ad"/>' : '') + '<path d="M7 56h46v9H7z" fill="#8a5a2c" stroke="#4a2f16" stroke-width="3" stroke-linejoin="round"/></svg></div>'; }
  var LETTER = '<svg class="ltr" viewBox="0 0 120 92"><path d="M4 34 60 4l56 30v54H4z" fill="#d9b483" stroke="#4a2f16" stroke-width="4" stroke-linejoin="round"/><g class="pp"><path d="M16 14h88v58H16z" fill="#fffdf2" stroke="#4a2f16" stroke-width="3"/><path d="M28 28h64M28 40h64M28 52h38" stroke="#b9a789" stroke-width="4" stroke-linecap="round"/><path d="M80 46h16v16H80z" fill="#ff5a4d"/></g><path d="M4 34l56 34 56-34v54H4z" fill="#f3d9a6" stroke="#4a2f16" stroke-width="4" stroke-linejoin="round"/></svg>';
  function pic(u, x, y, w, c) { return '<img class="ac ' + (c || '') + '" src="' + u + '" alt="" style="left:' + x + '%;bottom:' + y + '%;width:' + w + '%">'; }
  // 絵の種類。文字が読めなくても、絵だけで流れが分かるようにする
  var SC = {
    island: function (st, o) { st.innerHTML = lamp(true) + pic(o.mon('e01').smile, 3, 6, 31, 'hop') + pic(o.mon('e18').smile, 66, 5, 33, 'hop d2'); },
    lamp: function (st, o) { st.innerHTML = '<div class="near">' + lamp(true) + '</div>' + pic(o.mon('e19').joy, 3, 2, 32, 'hop') + pic(o.mon('e11').joy, 67, 2, 31, 'hop d2'); },
    homes: function (st, o) { st.innerHTML = lamp(true) + '<canvas class="hm1"></canvas><canvas class="hm2"></canvas>' + pic(o.mon('e02').joy, 36, 2, 28, 'hop'); P.home(st.querySelector('.hm1'), o.sample(9), 'ku', true); P.home(st.querySelector('.hm2'), o.sample(6), 'hi', true); },
    storm: function (st) { st.classList.add('dark'); st.innerHTML = lamp(false) + '<div class="rain"></div><svg class="blt" viewBox="0 0 60 100"><path d="M36 0 12 46h16L18 100 50 38H33L46 0z" fill="#ffe02e" stroke="#ff9800" stroke-width="3" stroke-linejoin="round"/></svg>'; },
    broken: function (st, o) { st.classList.add('dark'); st.innerHTML = lamp(false) + '<div class="rain"></div>' + pic(o.mon('e01').ko, 35, 4, 30); var K = ['ku', 'hi', 'tu', 'mi', 'ka']; for (var i = 0; i < 13; i++) { var b = el('<i class="bk" style="background-image:url(' + P.tile(K[i % 5]) + ');left:' + (4 + (i * 37) % 88) + '%;bottom:' + (2 + (i * 23) % 26) + '%"></i>'); st.appendChild(b); T.anim(b, [{ transform: 'translate(' + (50 - (4 + (i * 37) % 88)) * 2 + 'px,-150px) rotate(0)' }, { transform: 'rotate(' + (i * 47 % 80 - 40) + 'deg)' }], 420 + i * 25, { easing: 'ease-in' }); b.style.transform = 'rotate(' + (i * 47 % 80 - 40) + 'deg)'; } },
    angry: function (st, o) { st.classList.add('dusk'); st.innerHTML = lamp(false) + pic(o.mon('e02').attack, 1, 7, 34, 'shk') + pic(o.mon('e25').attack, 32, 1, 38, 'shk d2') + pic(o.mon('e11').attack, 67, 7, 33, 'shk'); },
    letter: function (st, o) { st.classList.add('dusk'); st.innerHTML = lamp(false) + LETTER; },
    hero: function (st, o) { st.innerHTML = lamp(false) + pic(o.boy, 0, 3, 40) + pic(o.girl, 38, 2.5, 26) + pic(o.pets[0], 62, 2, 20, 'hop') + pic(o.pets[1], 79, 2, 20, 'hop d2'); },
    go: function (st, o) { st.innerHTML = '<div class="near">' + lamp(true) + '</div>' + pic(o.boy, -4, 2, 44, 'hop') + pic(o.girl, 68, 2, 28, 'hop d2'); }
  };
  root.Story = {
    KINDS: Object.keys(SC),
    play: function (list, o) {
      return new Promise(function (ok) {
        var i = 0, t0 = 0, w = el('<div class="ov story"><button class="skip">とばす</button><div class="stage"></div><div class="panel talk"><div class="tx"></div><div class="dots">' + list.map(function () { return '<i></i>'; }).join('') + '</div><span class="nx">▼ つぎ</span></div></div>'), st = w.querySelector('.stage'); if (T.still) w.classList.add('nomo');
        function put() { var x = list[i]; t0 = Date.now(); st.className = 'stage'; st.style.backgroundImage = 'url(' + P.field(x.pic === 'storm' || x.pic === 'broken') + ')'; SC[x.pic](st, o); w.querySelector('.tx').innerHTML = x.say.join('<br>'); w.querySelectorAll('.dots i').forEach(function (d, k) { d.classList.toggle('on', k === i); }); root.Bgm.play(x.bgm); if (x.se) root.Sound.play(x.se); if (!T.still) st.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 260 }); }
        function end() { w.remove(); ok(); }
        w.addEventListener('click', function (e) { root.Sound.unlock(); if (e.target.closest('.skip')) { root.Sound.play('tap'); return end(); } if (Date.now() - t0 < 250) return; root.Sound.play('tap'); if (++i < list.length) put(); else end(); });
        document.body.appendChild(w); put();
      });
    }
  };
})(this);
