// 早寝の抜き打ちチェックへの返事（2026-12-30、本人「これをどうしたらいいのでしょうか」＝メールから開いても、どこで返事をするか分からなかった）
// ・#henji で開く（夜のまとめメールの「返事をする」）：質問とボタンだけ。1回押せば終わる
// ・リモコンの一番上：返事を待っている物がある時だけ、同じ物を出す。押すボタンの場所が動くので、動いた直後は押しを受けない（「しずめる」と取りちがえないように）
// ・返事は、くわしい設定と同じ enPut の ne。返事をしなくても、コインも強さも変わらない（core.js の neChk・neJudge）。昔の夜の事は覚えていないので、3日より前の分は出さない（くわしい設定には残る）
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, WAIT = 700, DAYS = 3, only = location.hash === '#henji', top = $('top'), box = document.createElement('div'), L = [], ng = '', ready = false, busy = false, moved = 0, gen = 0, NV = { y: '合っている', n: 'ちがう', u: '分からない' };
  box.id = 'hj'; if (only) { top.hidden = true; top.parentNode.insertBefore(box, top); document.title = '早寝のチェック'; } else top.insertBefore(box, $('rn'));
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function day(n) { var d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function name(x) { return Na.dev(x.dev, x.who) ? Na.dev(x.dev, x.who) + 'さん' : x.small ? '小さい子の問題のお子さん' : x.sch ? x.sch + '年生のお子さん' : 'お子さん'; }
  function card(x, i) {
    var q = '<p class="q">' + esc(name(x)) + 'は<b>「' + (x.day === day(0) ? 'ゆうべ' : x.t) + '、9時より前に布団に入った」</b>と答えました。合っていますか？</p>';
    if (x.done) return '<div class="box hj ok" role="status"><b>返事を送りました</b><p>' + esc(name(x)) + '：' + x.done + '</p><p class="sub">' + (x.done === NV.u ? 'コインも強さも、そのままです。' : '次に遊ぶ時に、コインなどが変わります。') + '押しまちがえた時は、リモコンの「くわしい設定」で直せます。</p></div>';
    return '<div class="box hj"><b>' + (x.wait ? '送っています…' : '早寝の抜き打ちチェック') + '</b>' + q + '<div class="op">' + [['y', '合っている'], ['n', 'ちがう'], ['u', '分からない']].map(function (v) { return '<button data-i="' + i + '" data-v="' + v[0] + '"' + (x.wait ? ' disabled' : '') + '>' + v[1] + '</button>'; }).join('') + '</div>' + (x.ng ? '<p class="ng" role="alert">' + esc(x.ng) + '</p>' : '')
      + '<p class="sub"><b>返事をしなくても、何も変わりません。</b>少しのずれは「合っている」で大丈夫です。</p><p class="sub">合っている＝コイン＋10／ちがう＝' + ([x.small ? '' : 'コイン−20', x.day === day(0) ? '早寝のごほうび（今日だけ少し強い）なし' : ''].filter(Boolean).join('と') || '変わりなし') + '／分からない＝変わりなし</p></div>';
  }
  function draw() {
    var rest = L.some(function (x) { return !x.done; }), one = L.filter(function (x) { return x.wait || !x.done; })[0] || L[L.length - 1], h = L.map(function (x, i) { return only || x === one ? card(x, i) : ''; }).join('');   // リモコンでは1つずつ（「しずめる」が下へ行きすぎないように）
    if (only) { if (!ready) h = '<div class="box hj">読み込み中…</div>'; else if (ng) h += '<div class="box hj"><p class="ng" role="alert">' + esc(ng) + '</p>' + (Hikae.full() ? '<button data-re class="wide">もう一度読む</button>' : '') + '</div>'; else if (!L.length) h = '<div class="box hj"><b>返事を待っている質問は、いまありません</b><p class="sub">もう返事が届いているか、日がたった質問です。</p></div>'; if (ready && !rest) h += '<button data-back class="go wide">リモコンを開く</button>'; }
    if (box.innerHTML === h) return; var a = box.getBoundingClientRect().height; box.style.minHeight = ''; box.innerHTML = h; box.style.minHeight = !only && h && a ? a + 'px' : ''; if (only || Math.abs(box.getBoundingClientRect().height - a) > 1) moved = Date.now();
  }
  // 送った後に枠が縮んで「しずめる」が動かないよう、上の minHeight で高さを保つ。それでも動いた直後の押しは、どのボタンの分も受けず、そう知らせる
  function hold(e) { if (Date.now() - moved < WAIT) { e.preventDefault(); e.stopPropagation(); if (!only) say(); } }
  var st = 0; function say() { var b = $('hjs'); if (!b) { b = document.createElement('div'); b.id = 'hjs'; b.setAttribute('role', 'alert'); document.body.appendChild(b); } b.textContent = '画面が動いた所だったので、まだ押せていません。もう一度押してください。'; b.hidden = false; clearTimeout(st); st = setTimeout(function () { b.hidden = true; }, 4000); }
  (only ? box : top).addEventListener('click', hold, true);
  async function load() {
    if (busy || document.hidden || L.some(function (x) { return x.wait; }) || !only && top.hidden) return; if (!Hikae.full()) { ready = true; if (only) ng = 'この端末は、勉強アプリにつながっていません。勉強アプリを使っているスマホで、メールの「返事をする」を押してください。'; draw(); return; }
    busy = true; var g = gen; try {
      var r = await Hikae.call('enList', []), l = []; r.forEach(function (d) { if (!/iPad/.test(d.name)) return; d.kids.forEach(function (k) { if (Na.kind(d.dev, k)) return; Kuwashii.due(d, k).forEach(function (x) { if (x.d > day(DAYS)) l.push({ dev: d.dev, who: k.id, day: x.d, t: x.t, small: k.small, sch: k.sch }); }); }); });
      if (l.some(function (x) { return !Na.has(x.dev); })) try { (await Hikae.call('enLook', [])).l.forEach(function (x) { if (x.c && x.c.na && !Na.has(x.dev)) Na.tag(x.dev, x.c.na); }); } catch (e) { console.error(e); }   // 名札がまだ無い端末
      if (g !== gen) { busy = false; return; }   // 読んでいる間に押された。古い一覧で消さない
      var same = function (a) { return function (b) { return a.dev === b.dev && a.who === b.who && a.day === b.day; }; };
      L = L.filter(function (x) { return x.done && !l.some(same(x)) || !x.done && l.some(same(x)); }).concat(l.filter(function (x) { return !L.some(same(x)); })); ng = '';   // 送った分は、開いている間は残す（急に消えて、下のボタンが動かないように）。取り消された分は、もう一度聞く
    } catch (e) { console.error(e); if (only) ng = '質問を読めませんでした。' + Kuwashii.why(e); }
    busy = false; ready = true; draw();
  }
  box.addEventListener('click', async function (e) {
    var b = e.target.closest('button'), x, v; if (!b) return;
    if ('re' in b.dataset) { ready = false; ng = ''; draw(); load(); return; }
    if ('back' in b.dataset) { history.replaceState(null, '', location.pathname); document.title = '親のリモコン'; only = false; L = []; box.innerHTML = ''; top.insertBefore(box, $('rn')); box.removeEventListener('click', hold, true); top.addEventListener('click', hold, true); moved = Date.now(); top.hidden = false; scrollTo(0, 0); document.dispatchEvent(new Event('visibilitychange')); return; }   // リモコンの読み直し（rimo_page.js）も、これで始まる
    x = L[b.dataset.i]; v = b.dataset.v; if (!x || x.wait || x.done) return; x.wait = true; x.ng = ''; gen++; draw();
    try {
      if (x.id) x.done = await got(x);   // 前に「送れない」と出た分が、本当は届いていたら、その返事を出す
      if (!x.done) { if (!x.id || x.id[0] !== v) x.id = [v, 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)]; await Hikae.call('enPut', [{ dev: x.dev, who: x.who, c: { ne: x.day + v } }, x.id[1]]); x.done = NV[v]; }   // 同じ返事の送り直しは、同じ番号＝1回しか入らない
    } catch (er) { console.error(er); try { x.done = await got(x); } catch (e2) { } if (!x.done) x.ng = '送れませんでした。' + Kuwashii.why(er); }
    x.wait = false; gen++; draw();
  });
  // もう届いている返事（無ければ空）
  async function got(x) { var d = (await Hikae.call('enList', [])).filter(function (d) { return d.dev === x.dev; })[0], k = d && d.kids.filter(function (k) { return k.id === x.who; })[0]; if (!k || Kuwashii.due(d, k).some(function (y) { return y.d === x.day; })) return ''; var q = d.q.filter(function (q) { return q.who === x.who && q.c.ne && q.c.ne.slice(0, 10) === x.day; })[0], m = String(k.ne || '').split(',').filter(function (y) { return y.slice(0, 10) === x.day; })[0]; return NV[q ? q.c.ne[10] : m && m[12]] || '返事ずみ'; }
  // ほかのアプリや「くわしい設定」からもどった時：済んだ分は片付けて、読み直す
  function back() { if (document.hidden) return; if (!only) { L = L.filter(function (x) { return !x.done; }); draw(); } load(); }
  $('less').addEventListener('click', function () { setTimeout(back, 0); });
  document.addEventListener('DOMContentLoaded', function () { draw(); load(); setInterval(load, 300000); document.addEventListener('visibilitychange', back); });
  window.addEventListener('hashchange', function () { if (location.hash === '#henji') location.reload(); });
})();
