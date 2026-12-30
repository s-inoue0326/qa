// 変わった所のお知らせ「かわったよ！」。「あそぶ」を押した時に、前と今の絵・短い文・声で見せる。本人の依頼 2026-12-29「変更箇所は、子供が見て確認できるように、音声と文字で、スタートの時に解説を。2日間くらい」
// 足し方：data/kawatta.js の一覧に1行足し、絵を img/kawatta/ に置くだけ（書き方はそのファイルの頭）。点検は node asobu/test/kawatta.js
// 決まり：
//   ・同じ物は、その子が遊んだ日で2日だけ出す（DAYS）。遊ばない日は数えない。同じ日に何度始めても、出すのは1回
//   ・1回に多くて3つ（MAX）。2日目の物が先、次に一覧の上の物から。残りは次の日へ。公開してから21日（OLD）たった物は出さない
//   ・「次へ」はいつでも押せる。飛ばしても数えるが、2日目にもう一度出る（2日とも飛ばしたら、もう出さない）
//   ・遊びの途中には出さない（出す所は ui.js の kawatta()。遊び始めだけ）。コイン・経験値・問題は付けない
// 記録：s.kw = { d: 最後に出した日, m: { 番号: 出した日数 } }
(function (root) {
  'use strict';
  var Kawatta = { DAYS: 2, MAX: 3, OLD: 21, list: [], can: {} };   // can＝{ 名前: 使える端末か }（一覧の need。入れる所は ui.js の kawatta()）
  function days(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }
  function live(x, s, day) { var n = days(x.d, day); return n >= 0 && n < Kawatta.OLD && !(x.who === 'big' && s.small) && !(x.who === 'small' && !s.small) && !(x.need && !(Kawatta.can[x.need] && Kawatta.can[x.need]())); }
  // 今日出す物。already＝今日もう出したなら、空
  Kawatta.due = function (l, s, day) {
    var k = s.kw || { d: '', m: {} }; if (k.d === day) return [];
    var c = l.map(function (x, i) { return { x: x, i: i, n: k.m[x.id] || 0 }; }).filter(function (o) { return o.n < Kawatta.DAYS && !(o.x.fin && !o.n) && live(o.x, s, day); });
    c.sort(function (a, b) { return b.n - a.n || a.i - b.i; }); return c.slice(0, Kawatta.MAX).map(function (o) { return o.x; });
  };
  Kawatta.saw = function (s, x, day) { var k = s.kw = s.kw || { d: '', m: {} }; k.d = day; k.m[x.id] = (k.m[x.id] || 0) + 1; };
  // 一覧から消えた物の記録は、残さない
  Kawatta.trim = function (s, l) { if (s.kw) Object.keys(s.kw.m).forEach(function (id) { if (!l.some(function (x) { return x.id === id; })) delete s.kw.m[id]; }); };
  // 設定の「変わった所をもう一度」：もう見た物を、上から多くて6つ
  Kawatta.seen = function (l, s, day) { var m = s.kw && s.kw.m || {}; return l.filter(function (x) { return m[x.id] && days(x.d, day) >= 0; }).slice(0, 6); };

  // 小さい子の文（p.kw-wa）は、言葉の間を空けて見せる（index.html の .kw-wa）
  // 行がかわってよいのは、空白と「。」「、」の後だけ（言葉の途中で折れると、読みにくい。iPadは言葉の切れ目で折る指定が効かないことがある）
  function words(t, f) { return t.replace(/([。、])(?=[^\s」])/g, '$1 ').split(' ').map(function (w) { return '<span class="kw-w">' + f(w) + '</span>'; }).join('<wbr>'); }
  function te(a) { var d = a && a[2] || 'u'; return a ? '<b class="kw-h ' + d + '" aria-hidden="true" style="left:' + a[0] + '%;top:' + a[1] + '%">' + { u: '👆', d: '👇', l: '👈', r: '👉' }[d] + '</b>' : ''; }
  function wa(l) { return (l || []).map(function (a) { return '<span class="kw-o" aria-hidden="true" style="left:' + a[0] + '%;top:' + a[1] + '%;width:' + a[2] + '%;height:' + a[3] + '%"></span>'; }).join(''); }
  // E＝部品（auto＝自分から読んでよいか。効果音が「なし」の時は、🔊を押した時だけ読む。s・el・kana・esc・save・today・play・pal・still・say・hush・on）。kana は「漢字《かんじ》」をふりがなにする
  Kawatta.make = function (E) {
    var L = Kawatta.list, DIR = 'img/kawatta/';
    function one(x, i, n, again) {
      return new Promise(function (ok) {
        var sm = !!E.s().small, t = sm ? x.s : x.t, a = E.pal(), la = x.la || ['まえ', 'いま'], last = i === n - 1, t0 = Date.now(), tm = [], end = false;
        var o = E.el('<div class="ov mid kwo"><div class="panel kw novb' + (E.still() ? ' kw-s' : '') + '"><h2>' + (again ? (sm ? 'かわった ところ' : E.kana('変《か》わった所《ところ》')) : 'かわったよ！') + '</h2>'
          + '<div class="kw-p' + (x.mae ? ' two' : '') + '">' + (x.mae ? '<figure class="a"><div class="kw-i"><img src="' + DIR + x.mae + '" alt="">' + wa(x.wa0) + te(x.te0) + '</div><figcaption>' + E.esc(la[0]) + '</figcaption></figure><i aria-hidden="true">▶</i>' : '') + '<figure class="b"><div class="kw-i"><img src="' + DIR + x.ima + '" alt="">' + wa(x.wa) + te(x.te) + '</div>' + (x.mae ? '<figcaption>' + E.esc(la[1]) + '</figcaption>' : '') + '</figure></div>'
          + '<div class="kw-t">' + (a ? '<img src="' + a.src + '" alt=""' + (a.flip ? ' class="fl"' : '') + '>' : '') + '<p' + (sm ? ' class="kw-wa"' : '') + '>' + words(t, sm ? E.esc : E.kana) + '</p></div>'
          + '' + (E.on() ? '<button class="kw-re" data-re aria-label="もういちど きく">🔊</button>' : '') + '<div class="kw-b"><span></span><span class="kw-n" aria-hidden="true">' + (n > 1 ? new Array(n + 1).join('.').split('').map(function (_, k) { return '<u' + (k === i ? ' class="on"' : '') + '></u>'; }).join('') : '') + '</span>'
          + '<button class="go" data-nx data-ic="' + (last ? '⭕' : '▶') + '">' + (last ? 'わかった' : sm ? 'つぎ' : E.kana('次《つぎ》へ')) + '</button></div></div></div>');
        o.querySelectorAll('.kw-p img').forEach(function (g) { g.onerror = function () { var f = g.closest('figure'), w = f.parentNode; f.remove(); w.classList.remove('two'); }; });
        function read() { var p = o.querySelector('.kw-t p'); E.say([{ t: (i || again ? '' : 'かわったよ。') + t, el: p }]); }
        o.querySelector('[data-nx]').addEventListener('click', function () { if (end || Date.now() - t0 < 400) return; end = true; tm.forEach(clearTimeout); E.hush(); E.play('tap'); if (!last) { o.remove(); return ok(); } setTimeout(function () { o.remove(); ok(); }, 350); });   // 終わりだけ少し待って消す（2度押しが、始まった地図に当たらないように）   // 出てすぐの押しは数えない（「あそぶ」の2度押しで飛ばないように）
        if (o.querySelector('[data-re]')) o.querySelector('[data-re]').addEventListener('click', read);
        document.body.appendChild(o); fit(o); if (E.auto()) read();
      });
    }
    // 絵を、画面からはみ出さない、いちばん大きい幅にする（絵で伝えるので、絵が主役。文の行数で空きが変わるので、測って決める）
    function fit(o) {
      var k = o.querySelector('.kw'), p = o.querySelector('.kw-p');
      function go() {
        if (!o.isConnected) return root.removeEventListener('resize', go);
        var f = p.querySelectorAll('figure'), col = getComputedStyle(p).flexDirection === 'column', two = f.length > 1, w = p.clientWidth; if (!f.length) return; if (two && !col) w = (w - 56) / 2;
        k.style.setProperty('--kw', '80px'); var row = two && col ? 2 : 1, h = root.innerHeight * 0.94 - (k.offsetHeight - 50 * row), v = Math.floor(Math.max(120, Math.min(w, h * 1.6 / row))), i, over;
        for (i = 0; i < 4; i++) { k.style.setProperty('--kw', v + 'px'); over = k.scrollHeight - k.clientHeight; if (over <= 0 || v <= 120) break; v = Math.max(120, Math.floor(v - (over + 1) * 1.6 / row)); }
      }
      root.addEventListener('resize', go); go(); if (root.ResizeObserver) { var ro = new ResizeObserver(go); [].forEach.call(o.querySelectorAll('.kw-t,figcaption'), function (e) { ro.observe(e); }); }   // ふりがなは後から付くので、文の高さが変わったら測り直す
    }
    // 紙を食べさせて来た時は、まだ画面を1回もさわっていないので、iPadでは声が出せない。先に1回押してもらう
    function knock() {
      var u = root.navigator && navigator.userActivation, a = E.pal(), sm = !!E.s().small; if (!u || u.hasBeenActive) return Promise.resolve();
      return new Promise(function (ok) { var o = E.el('<div class="ov mid kwo"><div class="panel kw kw-0 novb' + (E.still() ? ' kw-s' : '') + '"><h2>かわったよ！</h2>' + (a ? '<img src="' + a.src + '" alt=""' + (a.flip ? ' class="fl"' : '') + '>' : '') + '<div class="row c"><button class="go" data-nx data-ic="👀">' + (sm ? 'みる' : E.kana('見《み》る')) + '</button></div></div></div>'); o.querySelector('[data-nx]').addEventListener('click', function () { o.remove(); ok(); }); document.body.appendChild(o); });
    }
    // 見終わった物から1つずつ記録する。途中で閉じた時、まだ見ていない物は次の日に出る
    async function run() { var l = Kawatta.due(L, E.s(), E.today()), i; if (!l.length) return false; Kawatta.trim(E.s(), L); await knock(); for (i = 0; i < l.length; i++) { Kawatta.saw(E.s(), l[i], E.today()); E.save(); await one(l[i], i, l.length, false); } return true; }
    async function again() { var l = Kawatta.seen(L, E.s(), E.today()), i; for (i = 0; i < l.length; i++) await one(l[i], i, l.length, true); }
    return { run: run, again: again, any: function () { return Kawatta.seen(L, E.s(), E.today()).length > 0; } };
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Kawatta; else root.Kawatta = Kawatta;
})(this);
