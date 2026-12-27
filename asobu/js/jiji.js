// 今日の話（時事）。1日に1つだけ、世の中の話を短く見せる。本人の依頼 2026-12-28「時事ネタも毎日1個」（家で新聞やテレビを見せていないので、外で困らないように）
// 決まり：
//   ・コイン・経験値・点・連続日数は付けない。選んで答える問題も出さない（小学生に出す問題は、食べさせた紙だけの決まりのため）
//   ・3日以上たったら、1日に1回だけ「おぼえてる？」と聞く。思い出してから、自分で答えをめくる。当たり外れは聞かない・残さない
//   ・話の中身は別の枝 claude/jiji-data の jiji.json（作り方と選び方は、その枝の README.md）。日付が先の話は、その日まで出さない
//   ・写真は、使ってよい条件を確かめた物だけ。写真の下の出どころ（cr）を消さない。人の写真を加工しない
// 記録：s.jiji = { d: 最後に「見たよ」を押した日, l: [[話の番号, 見た日, 聞いた日], …] }（新しい40件）
(function (root) {
  'use strict';
  var BASE = 'https://raw.githubusercontent.com/s-inoue0326/qa/claude/jiji-data/', KEY = 'kids_jiji', KEEP = 40;
  var Jiji = { BASE: BASE, WAIT: 3 }, L = [];
  function days(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }
  function str(t, n) { return typeof t === 'string' && !!t.trim() && !/[<>]/.test(t) && t.replace(/《[^》]*》/g, '').length <= n; }
  function strs(a, lo, hi, n) { return Array.isArray(a) && a.length >= lo && a.length <= hi && a.every(function (t) { return str(t, n); }); }
  // 話の形を見る。だめな理由（文）か '' を返す
  Jiji.why = function (x) {
    if (!x || !/^j\d{6}[a-z]?$/.test(x.id) || !/^\d{4}-\d\d-\d\d$/.test(x.d)) return '番号か日付';
    if (!str(x.k, 12)) return '種類'; if (!str(x.t, 26)) return '題'; if (!strs(x.s, 2, 4, 48)) return '文';
    if (!Array.isArray(x.w) || !str(x.w[0], 12) || !str(x.w[1], 40)) return '言葉'; if (!str(x.ask, 44)) return '聞いてみよう';
    if (!strs(x.kid, 2, 3, 26)) return '小さい子の文'; if (x.kid.some(function (t) { return /[一-龥々]/.test(t); })) return '小さい子の文に漢字';
    if (!Array.isArray(x.q) || !str(x.q[0], 44) || !str(x.q[1], 20)) return '思い出す問い';
    if (x.img && (!/^img\/[a-z0-9_-]+\.(webp|jpg)$/.test(x.img) || !str(x.cr, 90))) return '写真の出どころ';
    if (!Array.isArray(x.src) || x.src.length < 2 || !x.src.every(function (a) { return Array.isArray(a) && str(a[0], 60) && /^https:\/\//.test(a[1]); })) return '出典が2つない';
    return '';
  };
  Jiji.clean = function (j) { return j && j.v === 1 && Array.isArray(j.l) ? j.l.filter(function (x) { return !x.off && !Jiji.why(x); }) : null; };
  // 今日の話。今日の分が無ければ、2日前までの、まだ見ていない一番新しい話
  Jiji.pick = function (l, s, day) {
    var seen = (s.jiji && s.jiji.l || []).map(function (y) { return y[0]; });
    return l.filter(function (x) { var n = days(x.d, day); return n === 0 || n > 0 && n <= 2 && seen.indexOf(x.id) < 0; }).sort(function (a, b) { return a.d < b.d ? 1 : -1; })[0] || null;
  };
  Jiji.isNew = function (s, x) { return !!x && !(s.jiji && s.jiji.l || []).some(function (y) { return y[0] === x.id; }); };
  // 「おぼえてる？」と聞く話。見てから3日以上で、まだ聞いていない、一番古い話。1日に1回だけ
  Jiji.back = function (l, s, day) {
    var h = s.jiji && s.jiji.l || []; if (h.some(function (y) { return y[2] === day; })) return null;
    for (var i = 0; i < h.length; i++) { var y = h[i], x = !y[2] && days(y[1], day) >= Jiji.WAIT && l.filter(function (z) { return z.id === y[0]; })[0]; if (x) return x; } return null;
  };
  Jiji.saw = function (s, x, day) { var h = s.jiji = s.jiji || { d: '', l: [] }; h.d = day; if (Jiji.isNew(s, x)) h.l.push([x.id, day, '']); h.l = h.l.slice(-KEEP); };
  Jiji.asked = function (s, x, day) { (s.jiji && s.jiji.l || []).forEach(function (y) { if (y[0] === x.id) y[2] = day; }); };
  // 通信が無い日は、前に読んだ分を使う（写真は出ないことがある。無ければ写真の箱ごと出さない）
  Jiji.load = function () {
    var old = function () { try { return Jiji.clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return null; } };
    return fetch(BASE + 'jiji.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('jiji ' + r.status); return r.json(); })
      .then(function (j) { var l = Jiji.clean(j); if (!l) throw new Error('jiji の形'); try { localStorage.setItem(KEY, JSON.stringify(j)); } catch (e) {} return (L = l); })
      .catch(function (e) { console.error(e); return (L = old() || []); });
  };

  // E＝部品（s・$・on・el・esc・kana・save・today・base）。kana は「漢字《かんじ》」をふりがなにする（中で esc もする）
  Jiji.make = function (E) {
    var K = E.kana, on = E.on;
    var HI = { 1: 'ついたち', 2: 'ふつか', 3: 'みっか', 4: 'よっか', 5: 'いつか', 6: 'むいか', 7: 'なのか', 8: 'ようか', 9: 'ここのか', 10: 'とおか', 14: 'じゅうよっか', 20: 'はつか', 24: 'にじゅうよっか' };
    // 1日・20日などは数字ごと読むので、ふりがなも数字ごと付ける
    function date(d) { var n = +d.slice(8), m = +d.slice(5, 7) + '月《がつ》'; return HI[n] ? K(m) + '<ruby>' + n + '日<rt>' + HI[n] + '</rt></ruby>' : K(m + n + '日《にち》'); }
    function pic(x) { return x.img ? '<figure class="jj-f"><img src="' + E.esc((E.base == null ? BASE : E.base) + x.img) + '" alt="" onerror="this.parentNode.remove()"><figcaption class="noruby novb">' + E.esc(x.cr) + '</figcaption></figure>' : ''; }
    function pop(html) { var o = E.el('<div class="ov mid"><div class="panel jj">' + html + '</div></div>'); document.body.appendChild(o); return o; }
    // 1つの話を見せる。「見たよ」で終わる。小さい子は、絵と短い文だけ
    function show(x) {
      return new Promise(function (ok) {
        var s = E.s(), sm = !!s.small, back = sm ? null : Jiji.back(L, s, E.today());
        var o = pop('<div class="jj-h"><b>📰 ' + (sm ? 'きょうの おはなし' : K('今日《きょう》の話《はなし》')) + '</b><span>' + date(x.d) + '</span></div>'
          + (sm ? pic(x) + '<div class="jj-s sm">' + x.kid.map(function (t) { return '<p>' + E.esc(t) + '</p>'; }).join('') + '</div>'
            : '<h2>' + K(x.t) + '</h2><div class="jj-b">' + pic(x) + '<div class="jj-s">' + x.s.map(function (t) { return '<p>' + K(t) + '</p>'; }).join('') + '</div></div>'
              + '<div class="jj-w"><b>' + K(x.w[0]) + '</b><span>' + K(x.w[1]) + '</span></div>'
              + '<div class="jj-a"><i aria-hidden="true">💬</i><div><small>' + K('おうちの人《ひと》に 聞《き》いてみよう') + '</small>' + K(x.ask) + '</div></div>')
          + '<div class="row c"><button class="go" data-ok data-ic="⭕">' + (sm ? 'みたよ' : K('見《み》たよ')) + '</button></div>');
        on('[data-ok]', function () { Jiji.saw(E.s(), x, E.today()); E.save(); o.remove(); if (back) recall(back).then(ok); else ok(); }, o);
      });
    }
    // 前の話を思い出す。答えは自分でめくる
    function recall(x) {
      return new Promise(function (ok) {
        var o = pop('<div class="jj-h"><b>💡 ' + K('おぼえてる？') + '</b><span>' + date(x.d) + K('の話《はなし》') + '</span></div><h2>' + K(x.q[0]) + '</h2><div class="jj-q novb" hidden>' + K(x.q[1]) + '</div>'
          + '<div class="row c"><button class="go" data-see data-ic="👀">' + K('答《こた》えを見《み》る') + '</button><button data-ok data-ic="⭕" hidden>' + K('わかった') + '</button></div>');
        on('[data-see]', function (b) { E.$('.jj-q', o).hidden = false; E.$('[data-ok]', o).hidden = false; b.remove(); }, o);
        on('[data-ok]', function () { Jiji.asked(E.s(), x, E.today()); E.save(); o.remove(); ok(); }, o);
      });
    }
    return { show: show, recall: recall, today: function () { return Jiji.pick(L, E.s(), E.today()); }, use: function (l) { L = l; } };
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Jiji; else root.Jiji = Jiji;
})(this);
