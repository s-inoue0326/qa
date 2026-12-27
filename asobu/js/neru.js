// 早く寝た次の日は、少し強い（2026-12-28、本人依頼「ちゃんと寝た方が、次の日に強い。夜更かしは損だと感じるように。やりすぎると子供が怒るので、いい感じで」）
// ・その日はじめて「あそぶ」を押した時に、きのうの夜に布団へ入った時こくを、時計の絵で1回だけ聞く（1回押すだけ）。眠った時こくではなく布団に入った時こくを聞くのは、自分で決められるのがそちらだから。寝つけない日を責めない
// ・早い（a）＝その日だけ攻撃と経験値が少し多い＋朝のプレゼント。少しおそい（b）・おそい（c）・ねむれなかった（d）＝小さいプレゼントだけ（同じ数にして、正直に答えた子が損をしないように）。c は相棒が眠そうにする。何も減らさない
// ・寝た時こくは、ゲームには分からない。そこで「早く寝た」の答えを、ときどき抜き打ちで、おうちの人に確かめてもらう（親の画面 ../enkaku/ か「おうちの方へ」）。遊びは止めない。合っていれば コイン＋10、ちがえば コイン−20 と、その日の強さなし（本人 2026-12-28「嘘をついたらマイナス」。数は Claude案）。連続の日数は数えない
// ・数字は rules.json の neru、計算は core.js の C.ne…。手元の点検（127.0.0.1・localhost）では聞かない。聞かせるには localStorage の kids_neru に 1
(function (root) {
  'use strict';
  var D = root.document, LOCAL = /^(127\.0\.0\.1|localhost)$/.test(root.location.hostname);
  function el(h) { var d = D.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  // 時計の絵。from〜to 時の間を色でぬる。hand＝短い針（無ければ from）
  function clock(from, to, col, hand) {
    var p = function (h, r) { var a = h / 12 * Math.PI * 2 - Math.PI / 2; return (50 + r * Math.cos(a)).toFixed(1) + ' ' + (50 + r * Math.sin(a)).toFixed(1); }, s = '';
    for (var i = 1; i <= 12; i++) { var q = p(i, 35).split(' '); s += '<text x="' + q[0] + '" y="' + (+q[1] + 4.5) + '">' + i + '</text>'; }
    return '<svg class="nec" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#fff" stroke="#14285e" stroke-width="5"/><path d="M50 50L' + p(from, 43) + 'A43 43 0 0 1 ' + p(to, 43) + 'Z" fill="' + col + '"/><g font-size="13" font-weight="800" text-anchor="middle" fill="#14285e">' + s + '</g><path d="M50 50L' + p(hand || from, 24) + 'M50 50L50 25" stroke="#14285e" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="50" r="4" fill="#14285e"/></svg>';
  }
  function pic(o, e, from, to, col, hand) { return o.small ? '<i class="nee" aria-hidden="true">' + e + '</i>' : clock(from, to, col, hand); }   // 時計の読めない小さい子には、顔の絵
  var ZZ = '<svg class="nez" viewBox="0 0 60 40" aria-hidden="true"><g fill="none" stroke="#5b6fd0" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M6 20h12L6 35h12"/><path d="M28 5h20L28 27h20"/></g></svg>', SUN = '<svg class="nez" viewBox="0 0 60 60" aria-hidden="true"><path d="M27 2h6v10h-6zM27 48h6v10h-6zM2 27h10v6H2zM48 27h10v6H48zM9 13l4-4 7 7-4 4zM40 44l4-4 7 7-4 4zM9 47l7-7 4 4-7 7zM40 16l7-7 4 4-7 7z" fill="#ff9d2e"/><path d="M20 17h20v3h3v20h-3v3H20v-3h-3V20h3z" fill="#ffd84d"/></svg>';
  var css = '.nep{text-align:center;max-width:620px}.nep h2{font-size:24px;line-height:1.4;margin:0 0 10px}.nep .pal{height:130px;width:130px;object-fit:contain;display:block}.nep .fig{position:relative;display:inline-block}.nep .fig img{transform:translateY(-10%) scale(1.6)}.nep .fig.fl img{transform:scaleX(-1)}.nep .nez{position:absolute;width:52px;right:-44px;top:-2px}.nep .fig.sl img{filter:brightness(.86) saturate(.75)}.neb{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:10px 0}.nep .neb button{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 4px;min-height:120px;font-size:19px;line-height:1.3;margin:0}.nep .neb b{display:block;margin-bottom:-4px}.nee{font-style:normal;font-size:min(13vw,58px);line-height:1.25;white-space:nowrap;letter-spacing:-.1em}.nec{width:min(24vw,104px);height:auto;display:block}.nep .up{list-style:none;margin:8px auto;padding:0;display:inline-grid;gap:4px;text-align:left;font-size:19px;font-weight:800}.nep .up img{width:26px;height:26px;vertical-align:-6px;margin-right:6px}'
    + '.neg{display:inline-block;font-size:.8em;margin-left:4px;vertical-align:1px}@media(max-width:480px){.nep h2{font-size:20px}.nep .neb button{font-size:16px}.neb{gap:6px}}@media(max-height:480px){.nep .pal{height:78px;width:78px}.nep h2{font-size:19px;margin:0 0 4px}.nep .neb button{min-height:84px;padding:4px;font-size:16px;gap:2px}.nec{width:58px}.nee{font-size:42px}.neb{margin:4px 0}}';
  D.head.appendChild(el('<style>' + css + '</style>'));
  function hi() { return new Date().getHours() < 11 ? 'おはよう！' : 'こんにちは！'; }
  function pal(o, sl) { return '<div class="fig' + (o.flip ? ' fl' : '') + (sl ? ' sl' : '') + '"><img class="pal" src="' + (sl ? o.nemu || o.idle : o.joy) + '" alt="">' + (sl ? ZZ : SUN) + '</div>'; }
  function panel(h, o) { return new Promise(function (ok) { var w = el('<div class="ov mid ne"><div class="panel nep">' + h + '</div></div>'); [].forEach.call(w.querySelectorAll('button[data-k]'), function (b) { b.addEventListener('click', function () { o.tap(); w.remove(); ok(b.dataset.k); }); }); D.body.appendChild(w); }); }
  var N = {
    live: function () { try { return !LOCAL || !!localStorage.getItem('kids_neru'); } catch (e) { return !LOCAL; } },
    // o＝{ joy, idle, nemu, flip: 相棒の絵, name: 相棒の名前, coin: コインの絵, small: 小さい子か, tap(): 押した音 }。答え（a〜d）を返す
    ask: function (o) {
      return panel('<h2>' + hi() + '<br>' + (o.small ? 'きのうの よる、いつ おふとんに はいった？' : 'きのうの夜、何時ごろ ふとんに入った？') + '</h2><div class="neb"><button data-k="a" class="noic">' + pic(o, '😴', 7, 9, '#bfe6a8', 8) + (o.small ? '<b>はやく</b>9じ より まえ' : '9時より前') + '</button><button data-k="b" class="noic">' + pic(o, '🥱', 9, 10, '#ffe08a') + (o.small ? '<b>すこし おそく</b>9じ から 10じ' : '9時から10時') + '</button><button data-k="c" class="noic">' + pic(o, '👀🌙', 10, 12, '#b9c2ee') + (o.small ? '<b>もっと おそく</b>10じ より あと' : '10時より後') + '</button></div><button data-k="d" data-ic="💭">' + (o.small ? 'ねむれなかった・わからない' : 'ねむれなかった・分からない') + '</button><p class="sub">👪 ' + (o.small ? 'ときどき、おうちの ひとにも きくよ。ちがうと コインが へるよ。' : 'ときどき、おうちの人にも 聞くよ。ちがうと コインが へるよ。') + '</p>', o);
    },
    // r＝C.neSet の返り { k, coin }
    show: function (o, r) {
      var s = o.small, c = r.coin ? '<li><img src="' + o.coin + '" alt="">コイン ＋' + r.coin + '</li>' : '', n = '<b>' + o.name + '</b>', t = r.k === 'a' ? (s ? n + 'も ぐっすり ねて、げんき いっぱい！' : n + 'も ぐっすり ねて、元気いっぱい！')
        : r.k === 'b' ? hi() + (s ? ' きょうも いっしょに あそぼう。' : ' 今日も いっしょに がんばろう。') : r.k === 'c' ? (s ? n + 'は まだ ちょっと ねむそう。' : n + 'は まだ ちょっと 眠そう。') : (s ? 'だいじょうぶ。そんな ひも あるよ。' : 'だいじょうぶ。そんな日も あるよ。');
      return panel(pal(o, r.k === 'c') + '<h2>' + t + '</h2>' + (r.k === 'a' ? '<ul class="up"><li>⚔️ ' + (s ? 'きょうは、こうげきが すこし つよい' : '今日は、攻撃が少し強い') + '</li><li>⭐ ' + (s ? 'レベルも すこし あがりやすい' : 'レベルも少し上がりやすい') + '</li>' + c + '</ul>' : c ? '<ul class="up">' + c + '</ul>' : '')
        + (r.k === 'b' || r.k === 'c' ? '<p class="sub">' + (s ? '9じ までに おふとんに はいると、つぎの ひは すこし つよく なれるよ。' : '9時までに ふとんに入ると、次の日は 少し強くなれるよ。') + '</p>' : '') + '<div class="row c"><button data-k="ok" class="go">あそぶ</button></div>', o);
    },
    // おうちの人が確かめた知らせ。v＝y か n、c＝増えた・減ったコイン
    told: function (o, v, c) {
      var s = o.small, y = v === 'y'; return panel(pal(o, !y) + '<h2>' + (y ? (s ? 'おうちの ひとが たしかめたよ。<br>ほんとうの ことを おしえてくれて、ありがとう！' : 'おうちの人が たしかめたよ。<br>本当のことを 教えてくれて、ありがとう！') : (s ? 'おうちの ひとに きいたら、<br>ねた じかんが ちがったよ。' : 'おうちの人に 聞いたら、<br>ねた時間が ちがったよ。')) + '</h2>' + (c ? '<ul class="up"><li><img src="' + o.coin + '" alt="">コイン ' + (c > 0 ? '＋' + c : '−' + -c) + '</li></ul>' : '')
        + (y ? '' : '<p class="sub">' + (s ? 'おそく ねた ひも、ほんとうの ことを おしえてくれたら、コインは へらないよ。' : 'おそく ねた日も、本当のことを 教えてくれたら、コインは へらないよ。') + '</p>') + '<div class="row c"><button data-k="ok" class="go">わかった</button></div>', o);
    },
    mark: function (k) { return k === 'a' ? '<span class="neg" title="ぐっすり" data-yo="">☀️</span>' : k === 'c' ? '<span class="neg" title="眠そう" data-yo="">💤</span>' : ''; }
  };
  root.Neru = N;
})(window);
