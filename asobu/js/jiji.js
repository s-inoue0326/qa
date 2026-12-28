// 今日のニュース（時事）。1日に1つだけ、世の中の話を短く見せる。本人の依頼 2026-12-28「時事ネタも毎日1個」（家で新聞やテレビを見せていないので、外で困らないように）
// 決まり：
//   ・始めに出すと飛ばされるので、その日に少し解いて地図へ戻った時に、旅人が話しに来る（本人 12-28「ゲームの中で確実に見せれるタイミングに」）。戦い・問題の途中には出さない。出す所は ui.js の news()
//   ・その日の1回目は、とじるボタンを出さない。押すたびに進み、待たせるだけの時間は作らない。1日1回で、前の日の分をためない
//   ・終わりに、絵で選ぶ確かめを1つ。まちがえても、同じように答えを見せて先へ進む。コイン・経験値・点・連続日数は付けず、宿題の数にも入れない（小学生に出す問題は食べさせた紙だけ、の決まりのため）
//   ・3日以上たったら、その日の話の後で、1日に1回だけ「おぼえてる？」と聞く。思い出してから、自分で答えをめくる。当たり外れは聞かない・残さない
//   ・話の中身は別の枝 claude/jiji-data の jiji.json（作り方と選び方は、その枝の README.md）。日付が先の話は、その日まで出さない
//   ・写真は、使ってよい条件を確かめた物だけ。写真の下の出どころ（cr）を消さない。人の写真を加工しない
// 記録：s.jiji = { d: 最後に見終わった日, l: [[話の番号, 見た日, 「おぼえてる？」と聞いた日, 確かめ], …] }（新しい40件。確かめ＝1 すぐ選べた・0 答えをもう一度見た。親の画面 seicho/ が読む）
(function (root) {
  'use strict';
  var BASE = 'https://raw.githubusercontent.com/s-inoue0326/qa/claude/jiji-data/', KEY = 'kids_jiji', KEEP = 40;
  var Jiji = { BASE: BASE, WAIT: 3 }, L = [], KJ = /[一-龥々]/;
  function days(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }
  function str(t, n) { return typeof t === 'string' && !!t.trim() && !/[<>]/.test(t) && t.replace(/《[^》]*》/g, '').length <= n; }
  function strs(a, lo, hi, n) { return Array.isArray(a) && a.length >= lo && a.length <= hi && a.every(function (t) { return str(t, n); }); }
  // 確かめ：[問い, [[絵文字, 言葉] を n 個。正しい物が先頭], わけ（小さい子は無し）]
  function quiz(c, n) { return Array.isArray(c) && str(c[0], 30) && Array.isArray(c[1]) && c[1].length === n && c[1].every(function (a) { return Array.isArray(a) && str(a[0], 8) && str(a[1], 14); }); }
  // 話の形を見る。だめな理由（文）か '' を返す
  Jiji.why = function (x) {
    if (!x || !/^j\d{6}[a-z]?$/.test(x.id) || !/^\d{4}-\d\d-\d\d$/.test(x.d)) return '番号か日付';
    if (!str(x.k, 12)) return '種類'; if (!str(x.t, 26)) return '題'; if (!strs(x.s, 2, 4, 48)) return '文';
    if (!Array.isArray(x.w) || !str(x.w[0], 12) || !str(x.w[1], 40)) return '言葉'; if (!str(x.ask, 44)) return '聞いてみよう';
    if (!strs(x.kid, 2, 3, 26)) return '小さい子の文'; if (x.kid.some(function (t) { return KJ.test(t); })) return '小さい子の文に漢字';
    if (!quiz(x.c, 3) || !str(x.c[2], 48)) return '確かめ'; if (!quiz(x.kc, 2) || KJ.test(JSON.stringify(x.kc))) return '小さい子の確かめ';
    if (!Array.isArray(x.q) || !str(x.q[0], 44) || !str(x.q[1], 20)) return '思い出す問い';
    if (!x.img && !str(x.e, 8)) return '絵が無い'; if (x.img && (!/^img\/[a-z0-9_-]+\.(webp|jpg)$/.test(x.img) || !str(x.cr, 90))) return '写真の出どころ';
    if (!Array.isArray(x.src) || x.src.length < 2 || !x.src.every(function (a) { return Array.isArray(a) && str(a[0], 60) && /^https:\/\//.test(a[1]); })) return '出典が2つない';
    return '';
  };
  Jiji.clean = function (j) { return j && j.v === 1 && Array.isArray(j.l) ? j.l.filter(function (x) { return !x.off && !Jiji.why(x); }) : null; };
  // 今日の話。今日の分が無ければ、2日前までの、まだ見ていない一番新しい話
  // それも無ければ、予備の話（y:1。日付に関係のない「知っておきたい話」）を1つ。話を作れなかった日のため
  Jiji.pick = function (l, s, day) {
    var seen = (s.jiji && s.jiji.l || []).map(function (y) { return y[0]; });
    return l.filter(function (x) { if (x.y) return false; var n = days(x.d, day); return n === 0 || n > 0 && n <= 2 && seen.indexOf(x.id) < 0; }).sort(function (a, b) { return a.d < b.d ? 1 : -1; })[0] || l.filter(function (x) { return x.y && seen.indexOf(x.id) < 0; })[0] || null;
  };
  // 旅人が話しに来るか。n＝今日解いた数、min＝何問で来るか。1日に1回だけ
  Jiji.due = function (l, s, day, n, min) { if (n < min || s.jiji && s.jiji.d === day) return null; var x = Jiji.pick(l, s, day); return Jiji.isNew(s, x) ? x : null; };
  Jiji.isNew = function (s, x) { return !!x && !(s.jiji && s.jiji.l || []).some(function (y) { return y[0] === x.id; }); };
  // 「おぼえてる？」と聞く話。見てから3日以上で、まだ聞いていない、一番古い話。1日に1回だけ
  Jiji.back = function (l, s, day) {
    var h = s.jiji && s.jiji.l || []; if (h.some(function (y) { return y[2] === day; })) return null;
    for (var i = 0; i < h.length; i++) { var y = h[i], x = !y[2] && days(y[1], day) >= Jiji.WAIT && l.filter(function (z) { return z.id === y[0]; })[0]; if (x) return x; } return null;
  };
  Jiji.saw = function (s, x, day, ok) { var h = s.jiji = s.jiji || { d: '', l: [] }; h.d = day; if (Jiji.isNew(s, x)) h.l.push([x.id, day, '', ok ? 1 : 0]); h.l = h.l.slice(-KEEP); };
  Jiji.asked = function (s, x, day) { (s.jiji && s.jiji.l || []).forEach(function (y) { if (y[0] === x.id) y[2] = day; }); };
  // 通信が無い日は、前に読んだ分を使う（写真は出ないことがある。無ければ写真の箱ごと出さない）
  Jiji.load = function () {
    var old = function () { try { return Jiji.clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return null; } };
    return fetch(BASE + 'jiji.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('jiji ' + r.status); return r.json(); })
      .then(function (j) { var l = Jiji.clean(j); if (!l) throw new Error('jiji の形'); try { localStorage.setItem(KEY, JSON.stringify(j)); } catch (e) {} return (L = l); })
      .catch(function (e) { console.error(e); return (L = old() || []); });
  };

  // E＝部品（s・$・on・el・esc・kana・save・today・play・who・base）。kana は「漢字《かんじ》」をふりがなにする（中で esc もする）
  Jiji.make = function (E) {
    var K = E.kana, on = E.on;
    var HI = { 1: 'ついたち', 2: 'ふつか', 3: 'みっか', 4: 'よっか', 5: 'いつか', 6: 'むいか', 7: 'なのか', 8: 'ようか', 9: 'ここのか', 10: 'とおか', 14: 'じゅうよっか', 20: 'はつか', 24: 'にじゅうよっか' };
    // 1日・20日などは数字ごと読むので、ふりがなも数字ごと付ける
    function date(d) { var n = +d.slice(8), m = +d.slice(5, 7) + '月《がつ》'; return HI[n] ? K(m) + '<ruby>' + n + '日<rt>' + HI[n] + '</rt></ruby>' : K(m + n + '日《にち》'); }
    function pic(x) { return x.img ? '<figure class="jj-f"><img src="' + E.esc((E.base == null ? BASE : E.base) + x.img) + '" alt="" onerror="this.parentNode.remove()"><figcaption class="noruby novb">' + E.esc(x.cr) + '</figcaption></figure>' : '<div class="jj-e" aria-hidden="true">' + E.esc(x.e) + '</div>'; }   // 使ってよい写真が無い話は、大きな絵文字（e）
    function pop(html) { var o = E.el('<div class="ov mid"><div class="panel jj">' + html + '</div></div>'); document.body.appendChild(o); return o; }
    function head(x) { return '<div class="jj-h"><b>📰 ' + (E.s().small ? 'きょうの おはなし</b></div>' : K(x.k) + '</b>' + (x.y ? '' : '<span>' + date(x.d) + '</span>') + '</div>'); }
    // 1画面だけ出して、押されたら消す。返事は押した物の番号
    function step(html, btns, cls) {   // 出てすぐの押しは数えない（連打で、読まずに進んだり、問いを見ずに答えを選んだりしないように）
      return new Promise(function (ok) {
        var o = pop(html + '<div class="' + (cls || 'row c') + '">' + btns.map(function (b, i) { return '<button data-j="' + i + '"' + b[0] + '>' + b[1] + '</button>'; }).join('') + '</div>');
        var t0 = Date.now(); on('[data-j]', function (b) { if (Date.now() - t0 < (cls ? 700 : 400)) return; o.remove(); ok(+b.dataset.j); }, o);
      });
    }
    function says(t) { return '<div class="jj-t"><img src="' + E.who() + '" alt=""><div>' + t + '</div></div>'; }
    // 旅人が話しに来る。1画面に1つの文。終わりまで聞いた時だけ記録に残す（途中で閉じたら、次に地図へ戻った時にもう一度来る）
    async function meet(x) {
      var sm = !!E.s().small, old = sm ? null : Jiji.back(L, E.s(), E.today()), NX = [[' class="go" data-ic="▶"', sm ? 'つぎ' : K('次《つぎ》へ')]], c = sm ? x.kc : x.c, T = sm ? E.esc : K, i, o, r;
      if (!sm) await step(head(x) + says(K('町《まち》の外《そと》から 来《き》たよ。今日《きょう》の話《はなし》を 聞《き》いていって！')) + '<h2>' + K(x.t) + '</h2>', [[' class="go" data-ic="👂"', K('聞《き》く')]]);
      for (i = 0, o = sm ? x.kid : x.s; i < o.length; i++) await step(head(x) + pic(x) + says(T(o[i])), NX);
      if (!sm) await step(head(x) + '<div class="jj-w one"><b>' + K(x.w[0]) + '</b><span>' + K(x.w[1]) + '</span></div>', NX);
      o = c[1].map(function (a, n) { return n; }).sort(function () { return Math.random() - 0.5; });
      r = o[await step(head(x) + '<h2>' + T(c[0]) + '</h2>', o.map(function (n) { return ['', '<i aria-hidden="true">' + E.esc(c[1][n][0]) + '</i><span>' + T(c[1][n][1]) + '</span>']; }), 'jj-c')] === 0;
      E.play(r ? 'win' : 'put'); Jiji.saw(E.s(), x, E.today(), r); E.save();
      await step(head(x) + '<h2>' + (r ? (sm ? 'そのとおり！' : K('そのとおり！')) : sm ? 'こたえは、これだよ' : K('答《こた》えは、これだよ')) + '</h2><div class="jj-r"><i aria-hidden="true">' + E.esc(c[1][0][0]) + '</i><b>' + T(c[1][0][1]) + '</b></div>'
        + (sm ? '' : '<p class="jj-y">' + K(c[2]) + '</p>' + home(x)), [[' class="go" data-ic="⭕"', sm ? 'おしまい' : K('わかった')]]);
      if (old) await recall(old);   // 3日以上前の話を1つだけ思い出す
    }
    function home(x) { return '<div class="jj-a"><i aria-hidden="true">💬</i><div><small>' + K('おうちの人《ひと》に 聞《き》いてみよう') + '</small>' + K(x.ask) + '</div></div>'; }
    // 見直し用：1つの話を1画面で見せる。小さい子は、絵と短い文だけ
    function show(x) {
      return new Promise(function (ok) {
        var sm = !!E.s().small;
        var o = pop(head(x)
          + (sm ? pic(x) + '<div class="jj-s sm">' + x.kid.map(function (t) { return '<p>' + E.esc(t) + '</p>'; }).join('') + '</div>'
            : '<h2>' + K(x.t) + '</h2><div class="jj-b">' + pic(x) + '<div class="jj-s">' + x.s.map(function (t) { return '<p>' + K(t) + '</p>'; }).join('') + '</div></div>'
              + '<div class="jj-w"><b>' + K(x.w[0]) + '</b><span>' + K(x.w[1]) + '</span></div>'
              + home(x))
          + '<div class="row c"><button class="go" data-ok data-ic="⭕">' + (sm ? 'みたよ' : K('見《み》たよ')) + '</button></div>');
        on('[data-ok]', function () { o.remove(); ok(); }, o);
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
    return { meet: meet, due: function (n, min) { return Jiji.due(L, E.s(), E.today(), n, min); }, show: show, recall: recall, today: function () { return Jiji.pick(L, E.s(), E.today()); }, last: function () { var h = E.s().jiji && E.s().jiji.l || [], y = h[h.length - 1]; return y && L.filter(function (x) { return x.id === y[0]; })[0] || null; }, use: function (l) { L = l; } };
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Jiji; else root.Jiji = Jiji;
})(this);
