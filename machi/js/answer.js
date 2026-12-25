// 答え方の部品。町や記録のことは知らない。部品は (入れ物, o) を受け取り、決まったら o.done('○'・'△'・'×') を1回呼ぶ。片付けがあれば関数を返す。
// o：q 問題、head 問題の表示、answer 答えの表示、opened() 答えを見せた合図、keys(関数) キーの受け取り、redo 付け直し
var ANSWER = (function () {
  'use strict';
  function grades(o, mid) { return '<div class="gs"><div class="g' + (mid ? '' : ' h') + '"><button data-g="○">○<small>できた</small></button>' + (mid ? '<button data-g="△">△<small>あいまい</small></button>' : '') + '<button data-g="×">×<small>' + (mid ? 'まちがい' : 'ちがった') + '</small></button></div></div>'; }
  function bind(box, o) { box.querySelectorAll('[data-g]').forEach(function (b) { b.addEventListener('click', function () { o.done(b.dataset.g); }); }); }
  return {
    // 思い出してから答えを見て、自分で付ける（しんいちさん用）
    self: function (box, o) {
      function show() { box.innerHTML = '<div class="w">' + o.head + o.answer + grades(o, true) + '<p class="sub c">' + o.foot + '</p></div>'; box.scrollTop = 0; o.opened(); bind(box, o); o.keys(function (k) { var g = { 1: '○', 2: '△', 3: '×' }[k]; if (g) o.done(g); }); }
      if (o.redo) return show(); box.innerHTML = '<div class="w">' + o.head + '<button class="go" id="see">答えを見る</button><p class="sub c">' + o.wait + '</p></div>'; box.querySelector('#see').addEventListener('click', show); o.keys(function (k) { if (k === ' ' || k === 'Enter') show(); });
    },
    // 選ぶ。答え合わせはゲームがする（q.pick＝選ぶもの、q.a＝正しい答え）
    choice: function (box, o) { box.innerHTML = '<div class="w">' + o.head + '<div class="g">' + o.q.pick.map(function (p, i) { return '<button data-i="' + i + '"></button>'; }).join('') + '</div></div>'; box.querySelectorAll('[data-i]').forEach(function (b) { var p = o.q.pick[b.dataset.i]; b.textContent = p; b.addEventListener('click', function () { o.opened(); o.done(String(p) === String(o.q.a) ? '○' : '×'); }); }); },
    // 手書き。書く→お手本と並べる→○×を付ける。judge を渡すと、読み取りの部品にも替えられる（judge(書いた線, q) → '○'・'×'・null＝分からない）
    hand: function (box, o) {
      if (o.redo) { box.innerHTML = '<div class="w">' + o.head + o.answer + grades(o, false) + '</div>'; return bind(box, o); }
      box.innerHTML = '<div class="w">' + o.head + '<canvas class="ink"></canvas><div class="two" style="margin-top:10px"><button class="cl">けす</button><button class="go ok" disabled>できた</button></div></div>';
      var c = box.querySelector('.ink'), g = c.getContext('2d'), L = [], cur = null, id = null, touch = false, pen = false, r = c.getBoundingClientRect(), sc = 1, k = Math.min(2, devicePixelRatio || 1);
      function fit() { var b = c.getBoundingClientRect(); if (!b.width) return; sc = Math.min(b.width / r.width, b.height / r.height); c.width = b.width * k; c.height = b.height * k; paint(); }   // 線は最初の大きさで覚え、向きが変わったら描き直す
      function paint() { draw(g, c.width, c.height, k * sc); }
      function draw(gg, w, h, z) { gg.clearRect(0, 0, w, h); gg.lineCap = gg.lineJoin = 'round'; gg.strokeStyle = '#2b2340'; gg.lineWidth = 9 * z; L.forEach(function (s) { gg.beginPath(); s.forEach(function (p, i) { gg[i ? 'lineTo' : 'moveTo'](p[0] * z, p[1] * z); }); if (s.length === 1) gg.lineTo(s[0][0] * z + 0.1, s[0][1] * z); gg.stroke(); }); }
      function pt(e) { var b = c.getBoundingClientRect(); return [(e.clientX - b.left) / sc, (e.clientY - b.top) / sc]; }
      fit(); var ro = window.ResizeObserver ? new ResizeObserver(fit) : null; if (ro) ro.observe(c);
      c.addEventListener('pointerdown', function (e) { var isPen = e.pointerType === 'pen'; if (!isPen && pen) return;   // ペンを使う間は、置いた手を無視する
        if (id != null) { if (!isPen || !touch) return; L.pop(); } if (isPen) pen = true; touch = !isPen; id = e.pointerId; try { c.setPointerCapture(id); } catch (x) {} cur = [pt(e)]; L.push(cur); paint(); box.querySelector('.ok').disabled = false; e.preventDefault(); });
      c.addEventListener('pointermove', function (e) { if (e.pointerId !== id) return; (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).concat([e]).forEach(function (x) { cur.push(pt(x)); }); paint(); });
      ['pointerup', 'pointercancel'].forEach(function (t) { c.addEventListener(t, function (e) { if (e.pointerId === id) id = null; }); });
      box.querySelector('.cl').addEventListener('click', function () { L = []; id = null; paint(); box.querySelector('.ok').disabled = true; });
      box.querySelector('.ok').addEventListener('click', function () {
        if (ro) ro.disconnect(); var j = o.judge ? o.judge(L, o.q) : null; o.opened(); if (j) return o.done(j);
        box.innerHTML = '<div class="w">' + o.head + '<div class="look"><figure>かいた じ<canvas></canvas></figure><figure>おてほん<b></b></figure></div>' + grades(o, false) + '</div>'; var e = box.querySelector('.look b'), a = String(o.q.a); e.textContent = a; e.style.fontSize = Math.max(18, Math.min(60, (e.clientWidth - 16) / a.length)) + 'px'; var m = box.querySelector('.look canvas'), z = Math.min(m.clientWidth / r.width, m.clientHeight / r.height); m.width = m.clientWidth * 2; m.height = m.clientHeight * 2; draw(m.getContext('2d'), m.width, m.height, z * 2); bind(box, o);
      });
      return function () { if (ro) ro.disconnect(); };
    }
  };
})();
