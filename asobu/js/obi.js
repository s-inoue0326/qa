// 冒険と同じ表示（レベル・HP・MP・コイン・宿題の残り）を、ほかの画面にも載せる部品。数は持たず、冒険の記録を読むだけ。
//   ui.js が Obi.make({ read }) で1つ作り、Tochi.open・Mini.open に status として渡す。載せる側は、作った画面の箱に1回だけ
//     opt.status(box)              … 冒険と同じ大きい形。左の板＝.obi.lg、右のヤギ＝.ygi.ob（場所は、載せる側の CSS で決める）
//     opt.status(box, { mini: 1 }) … 小さい1行（高さ44、幅110まで）。ヤギと残りの数・顔とレベル。480px より細い画面では、ヤギと数だけ
//     opt.status(box, { hp: 0 })   … 戦わない画面。HP・MP の棒を出さない
//   返り値 { box, goat, off() }。記録を保存した時に、変わった所だけ書きかわる（毎コマの計算はしない）。箱が画面から消えたら、自分で外れる。
//   read() → { lv, coin, who: [{ img, he, hp, mp, low }], goat: { img, n, t, soon } か null, more: [行の HTML] }。行を足す時は more に入れる。
(function (root) {
  'use strict';
  // 顔とHP・MPの棒。冒険の左上（#hpx）と同じ
  function bars(l) {
    return l.map(function (x) {
      return '<div><span class="fc' + (x.he ? ' he' : '') + '"><img src="' + x.img + '" alt=""></span>' + (x.hp == null ? '' : '<div><div class="bar' + (x.low ? ' low' : '') + '"><i style="width:' + x.hp * 100 + '%"></i></div><div class="bar mp"><i style="width:' + x.mp * 100 + '%"></i></div></div>') + '</div>';
    }).join('');
  }
  function make(E) {
    var on = [];
    function draw(o) {
      var d = E.read(), g = d.goat, h;
      if (o.mini) h = (g ? '<img class="gt" src="' + g.img + '" alt=""' + (g.z ? ' style="transform:scale(' + g.z * 1.25 + ')">' : '><span class="gn">' + (g.n || '✓') + '</span>') : '') + '<span class="fc he"><img src="' + d.who[0].img + '" alt=""></span><span class="lv">' + d.lv + '</span>';
      else h = '<span class="lv">レベル<b>' + d.lv + '</b></span>' + (o.hp === 0 ? '' : bars(d.who)) + '<div class="mo"><span class="cnt">' + d.coin + '</span></div>' + (d.more || []).join('');
      if (h !== o.h) { o.h = h; o.box.innerHTML = h; }
      if (o.mini) return o.box.classList.toggle('soon', !!(g && g.soon));
      var t = g ? g.img + g.t + (g.z || '') : ''; if (t === o.t) return; o.t = t; o.goat.hidden = !g; if (g) { o.goat.innerHTML = '<img src="' + g.img + '" alt=""' + (g.z ? ' style="transform:scale(' + g.z + ')">' : '><b>' + g.t + '</b>'); o.goat.classList.toggle('soon', !!g.soon); }
    }
    function put(el, p) {
      p = p || {}; var o = { mini: p.mini, hp: p.hp, box: document.createElement('div') }; o.box.className = 'obi ' + (p.mini ? 'sm' : 'lg'); el.appendChild(o.box);
      if (!p.mini) { o.goat = document.createElement('div'); o.goat.className = 'ygi ob'; el.appendChild(o.goat); }
      draw(o); on.push(o); return { box: o.box, goat: o.goat || null, off: function () { on = on.filter(function (x) { return x !== o; }); o.box.remove(); if (o.goat) o.goat.remove(); } };
    }
    return { put: put, tick: function () { if (on.length) on = on.filter(function (o) { if (!o.box.isConnected) return false; draw(o); return true; }); } };
  }
  root.Obi = { make: make, bars: bars };
})(typeof window === 'undefined' ? globalThis : window);
