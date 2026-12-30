// 早寝の抜き打ちチェックへの返事（2026-12-30、本人「これをどうしたらいいのでしょうか」＝メールから開いても、どこで返事をするか分からなかった）
// ・#henji で開く（夜のまとめメールの「返事をする」）：質問とボタンだけ。1回押せば終わる
// ・リモコンの一番上：返事を待っている物がある時だけ、同じ物を出す。押すボタンの場所が動くので、動いた直後は押しを受けない（「しずめる」と取りちがえないように）
// ・返事は、くわしい設定と同じ enPut の ne。返事をしなくても、コインも強さも変わらない（core.js の neChk・neJudge）。昔の夜の事は覚えていないので、3日より前の分は出さない（くわしい設定には残る）
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, WAIT = 700, DAYS = 3, only = location.hash === '#henji', top = $('top'), box = document.createElement('div'), L = [], ng = '', ready = false, busy = false, moved = 0;
  box.id = 'hj'; if (only) { top.hidden = true; top.parentNode.insertBefore(box, top); document.title = '早寝のチェック'; } else top.insertBefore(box, $('rn'));
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function day(n) { var d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function name(x) { return Na.dev(x.dev, x.who) ? Na.dev(x.dev, x.who) + 'さん' : x.small ? '小さい子の問題のお子さん' : x.sch ? x.sch + '年生のお子さん' : 'お子さん'; }
  function card(x, i) {
    var q = '<p class="q">' + esc(name(x)) + 'は<b>「' + (x.day === day(0) ? 'ゆうべ' : x.t) + '、9時より前に布団に入った」</b>と答えました。合っていますか？</p>';
    if (x.done) return '<div class="box hj ok" role="status"><b>返事を送りました</b><p>' + esc(name(x)) + '：' + x.done + '</p><p class="sub">次に遊ぶ時に入ります。押しまちがえた時は、「くわしい設定」で直せます。</p></div>';
    return '<div class="box hj"><b>早寝の抜き打ちチェック</b>' + q + '<div class="op">' + [['y', '合っている'], ['n', 'ちがう'], ['u', '分からない']].map(function (v) { return '<button data-i="' + i + '" data-v="' + v[0] + '"' + (x.wait ? ' disabled' : '') + '>' + v[1] + '</button>'; }).join('') + '</div>' + (x.wait ? '<p>送っています…</p>' : x.ng ? '<p class="ng" role="alert">' + esc(x.ng) + '</p>' : '')
      + '<p class="sub"><b>返事をしなくても、何も変わりません。</b>少しのずれは「合っている」で大丈夫です。</p><p class="sub">合っている＝コイン＋10／ちがう＝' + ([x.small ? '' : 'コイン−20', x.day === day(0) ? '今日の強さなし' : ''].filter(Boolean).join('と') || '変わりなし') + '／分からない＝変わりなし</p></div>';
  }
  function draw() {
    var rest = L.some(function (x) { return !x.done; }), one = L.filter(function (x) { return x.wait || !x.done; })[0] || L[L.length - 1], h = L.map(function (x, i) { return only || x === one ? card(x, i) : ''; }).join('');   // リモコンでは1つずつ（「しずめる」が下へ行きすぎないように）
    if (only) { if (!ready) h = '<div class="box hj">読み込み中…</div>'; else if (ng) h += '<div class="box hj"><p class="ng" role="alert">' + esc(ng) + '</p>' + (Hikae.full() ? '<button data-re class="wide">もう一度読む</button>' : '') + '</div>'; else if (!L.length) h = '<div class="box hj"><b>返事を待っている質問は、いまありません</b><p class="sub">もう返事が届いているか、日がたった質問です。</p></div>'; if (ready && !rest) h += '<button data-back class="go wide">リモコンへもどる</button>'; }
    if (box.innerHTML === h) return; var a = box.offsetHeight; box.innerHTML = h; if (only || box.offsetHeight !== a) moved = Date.now();
  }
  // 動いた直後の押しは、どのボタンの分も受けない
  function hold(e) { if (Date.now() - moved < WAIT) { e.preventDefault(); e.stopPropagation(); } } (only ? box : top).addEventListener('click', hold, true);
  async function load() {
    if (busy || document.hidden || L.some(function (x) { return x.wait; }) || !only && top.hidden) return; if (!Hikae.full()) { ready = true; if (only) ng = 'この端末は、勉強アプリにつながっていません。勉強アプリを使っているスマホで、メールの「返事をする」を押してください。'; draw(); return; }
    busy = true; try {
      var r = await Hikae.call('enList', []), l = []; r.forEach(function (d) { if (!/iPad/.test(d.name)) return; d.kids.forEach(function (k) { if (Na.kind(d.dev, k)) return; Kuwashii.due(d, k).forEach(function (x) { if (x.d > day(DAYS)) l.push({ dev: d.dev, who: k.id, day: x.d, t: x.t, small: k.small, sch: k.sch }); }); }); });
      if (l.some(function (x) { return !Na.has(x.dev); })) try { (await Hikae.call('enLook', [])).l.forEach(function (x) { if (x.c && x.c.na && !Na.has(x.dev)) Na.tag(x.dev, x.c.na); }); } catch (e) { console.error(e); }   // 名札がまだ無い端末
      var same = function (a) { return function (b) { return a.dev === b.dev && a.who === b.who && a.day === b.day; }; };
      L = L.filter(function (x) { return x.done || l.some(same(x)); }).concat(l.filter(function (x) { return !L.some(same(x)); })); ng = '';   // 送った分は、開いている間は残す（急に消えて、下のボタンが動かないように）
    } catch (e) { console.error(e); if (only) ng = '質問を読めませんでした。スマホの電波を確かめてください。'; }
    busy = false; ready = true; draw();
  }
  box.addEventListener('click', async function (e) {
    var b = e.target.closest('button'), x, v; if (!b) return;
    if ('re' in b.dataset) { ready = false; ng = ''; draw(); load(); return; }
    if ('back' in b.dataset) { history.replaceState(null, '', location.pathname); document.title = '親のリモコン'; only = false; L = []; box.innerHTML = ''; top.insertBefore(box, $('rn')); box.removeEventListener('click', hold, true); top.addEventListener('click', hold, true); moved = Date.now(); top.hidden = false; scrollTo(0, 0); document.dispatchEvent(new Event('visibilitychange')); return; }   // リモコンの読み直し（rimo_page.js）も、これで始まる
    x = L[b.dataset.i]; v = b.dataset.v; if (!x || x.wait || x.done) return; x.wait = true; x.ng = ''; draw();
    if (!x.id || x.id[0] !== v) x.id = [v, 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)];   // 同じ返事の送り直しは、同じ番号＝1回しか入らない
    try { await Hikae.call('enPut', [{ dev: x.dev, who: x.who, c: { ne: x.day + v } }, x.id[1]]); x.done = b.textContent; } catch (er) { console.error(er); x.ng = '送れませんでした。電波を確かめて、もう一度押してください。'; }
    x.wait = false; draw();
  });
  document.addEventListener('DOMContentLoaded', function () { draw(); load(); setInterval(load, 300000); document.addEventListener('visibilitychange', load); });
  window.addEventListener('hashchange', function () { if (location.hash === '#henji') location.reload(); });
})();
