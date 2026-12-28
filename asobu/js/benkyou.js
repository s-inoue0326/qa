// お父さんの勉強を、お子さんの街で見せる時の文と小さい窓（本人の依頼 2026-12-28）。街と建物の絵は shuukan.js の担当。ここは「お父さんの建物を押した時」だけ
// dad＝中継（勉強.gs の beDad_）から：{ d: [勉強した日], y: 前の日（ok・rest・no・''＝まだ始まっていない）, w: 量の明かり 0〜5, f: 前にまちがえて、前の日にできた問題の数 }
// 決まり：5歳も読むので、ひらがなだけ。まちがいの数・正答率・科目は出さない。やらなかった日は事実だけを言い、責める言葉にしない。お子さんの物は減らさない。コインや経験値につなげない
(function (root) {
  'use strict';
  var PER = 7;   // 何日で建物が1つか（街と同じ）
  function ok(x) { return !!x && Array.isArray(x.d) && ['ok', 'rest', 'no', ''].indexOf(x.y) >= 0; }
  // 街の絵に渡す形：n＝勉強した日の合計、done＝できた建物の数、at＝建てかけの建物に積んだ日数、top＝クレーンの種類、w＝窓の明かり
  function look(x) { if (!ok(x)) return null; var n = x.d.length; return { n: n, done: Math.floor(n / PER), at: n % PER, top: { ok: 'work', rest: 'rest', no: 'stop' }[x.y] || 'wait', w: Math.max(0, Math.min(5, x.w | 0)) }; }
  function say(x) {
    var v = look(x); if (!v) return []; if (!x.y) return ['おとうさんの こうじが、これから はじまるよ。'];
    if (x.y === 'rest') return ['きのうは、おとうさんの おやすみの ひ だったよ。']; if (x.y === 'no') return ['きのうは、おとうさんの こうじが なかったよ。'];
    var l = ['きのう、おとうさんは べんきょうを したよ。']; if (x.f > 0) l.push('まえに まちがえた もんだいが、' + x.f + 'こ できるように なったよ。');
    l.push(v.at ? 'あと ' + (PER - v.at) + 'にちで、たてものが できるよ。' : 'あたらしい たてものが できたよ！'); return l;
  }
  // 小さい窓を出す。E＝{ el, on, esc, say: 読み上げ（無くてもよい）, pic: 建物の絵の HTML（街の担当が渡す）, foot: 下に足す物（拍手のボタンなど） }
  function open(x, E) {
    var l = say(x); if (!l.length) return null;
    var o = E.el('<div class="ov mid"><div class="panel bk-p">' + (E.pic || '') + l.map(function (t) { return '<p>' + E.esc(t) + '</p>'; }).join('') + (E.foot || '') + '<div class="row c"><button class="go" data-ok data-ic="⭕">みたよ</button></div></div></div>');
    document.body.appendChild(o); E.on('[data-ok]', function () { o.remove(); }, o); if (E.say) E.say(l.join(' ')); return o;
  }
  var X = { PER: PER, ok: ok, look: look, say: say, open: open }; if (typeof module !== 'undefined' && module.exports) module.exports = X; else root.Ben = X;
})(this);
