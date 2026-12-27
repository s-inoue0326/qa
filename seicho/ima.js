// いまの様子（見守り、2026-12-27）。お子さんの端末が数分おきに送る記録（../asobu/js/mimamori.js → 中継の mmGet）を、1人ずつ出す。
// 届く記録に名前は無い（番号と、おすすめの設定だけ）。名前はこの端末の中（localStorage の qa_mm_na）だけに置く。はじめは「名前のボタン」（kids_names）の設定から当てる。
(function (root) {
  'use strict';
  var NOW = 4 * 60000, FAR = 11 * 60000, DAYS = 7, RUN = 3, IDLE = 5 * 60000, SM = { kazu: 'かず', onaji: 'おなじ形', kotoba: 'ことば' }, OLD = { g1: '1年生', g2: '2年生', g3: '3年生', g4: '4年生', y3: '3・4さい', y5: '5・6さい' };
  // 届いた物の形をそろえる。送るだけの鍵でも書ける所なので、数は数に、字は字に直し、知らない形は捨てる（画面に入れる時は、さらに esc を通す）
  function num(x) { x = Number(x); return isFinite(x) ? x : 0; }
  function str(x, n) { return typeof x === 'string' || typeof x === 'number' ? String(x).slice(0, n || 40) : ''; }
  function arr(x, n) { return Array.isArray(x) ? x.slice(0, n) : []; }
  function clean(f) {
    var d = f && f.d; if (!d || !/^[0-9a-f]{12}$/.test(d.dev) || !/^\d{4}-\d\d-\d\d$/.test(d.day)) return null;
    return { ms: num(f.ms), open: f.open ? 1 : 0, d: { dev: d.dev, name: str(d.name), day: d.day, now: str(d.now, 4), where: str(d.where), touch: num(d.touch), kids: arr(d.kids, 8).filter(function (k) { return k && /^(main|p\d)$/.test(k.id); }).map(function (k) {
      var c = {}, sm = {}; ['n', 'ok', 'sn', 'sok', 'kn', 'kok', 'hn'].forEach(function (x) { c[x] = num((k.cnt || {})[x]); }); Object.keys(SM).forEach(function (x) { sm[x] = num((k.sm || {})[x]); });
      return { id: k.id, k: OLD[k.k] ? k.k : '', kind: k.kind === 'girl' ? 'girl' : 'boy', sch: num(k.sch), math: num(k.math), small: num(k.small), sm: sm, lv: num(k.lv), chap: num(k.chap), play: num(k.play), at: num(k.at), new: k.new ? 1 : 0, cut: num(k.cut), cnt: c,
        packs: arr(k.packs, 12).map(function (p) { p = p || {}; return { id: str(p.id), d: str(p.d), g: num(p.g), t: str(p.t), n: num(p.n), did: num(p.did) }; }).filter(function (p) { return p.n > 0; }),
        list: arr(k.list, 300).filter(Boolean).map(function (e) { var o = { t: num(e.t), b: str(e.b, 4), st: str(e.st), k: str(e.k), q: str(e.q, 200), a: str(e.a), h: num(e.h), s: num(e.s), g: str(e.g) }; ['ok', 'e', 'ts', 'pk', 'fs'].forEach(function (x) { o[x] = e[x] ? 1 : 0; }); if (e.b === 'ma') o.st = num(e.st); if (e.b === 'kn') o.l = arr(e.l, 20).map(function (a) { a = arr(a, 3); return [str(a[0], 4), a[1] ? 1 : 0, a[2] ? 1 : 0]; }); o.w = arr(e.w, 4).map(function (x) { return str(x); }); return o; }) }; }) } };
  }
  function plain(t) { return String(t == null ? '' : t).replace(/《[^》]*》/g, ''); }
  // 1問の印：o＝1回目に自分で正解、d＝ヒントや直しの後で正解、x＝正解まで行っていない、s＝答えていない（数えない）。Kiroku.sum と同じ決まり
  function mark(e) {
    if (e.b === 'kj') return e.g !== 'miss' && !e.pk ? 'o' : e.g !== 'miss' ? 'd' : 'x'; if (e.b === 'kn') { var l = e.l || []; return l.every(function (a) { return a[1]; }) ? 'o' : 'd'; }
    if (e.ts || !e.ok && !(e.w && e.w.length)) return 's'; return !e.ok ? 'x' : e.w && e.w.length || e.h ? 'd' : 'o';
  }
  // 続けて外している所：同じ単元の、いちばん新しい問題から数えて RUN 問以上、1回目に一人で合っていない。書き取り（漢字・ひらがな）は字ごとに見る
  function runs(list, name) {
    var U = {}, L = []; list.forEach(function (e) {
      var m = mark(e); if (m === 's') return; var add = function (k, n, good) { var u = U[k]; if (!u) L.push(u = U[k] = { name: n, run: 0, t: 0 }); u.run = good ? 0 : u.run + 1; u.t = e.t; };
      if (e.b === 'kn') (e.l || []).forEach(function (a) { add('kn' + a[0], '「' + a[0] + '」を書く', a[1]); }); else if (e.b === 'kj') { if (!e.fs) add('kj' + e.k, '「' + e.k + '」を書く', m === 'o'); } else add(e.b + '|' + e.st, name(e), m === 'o');
    });
    return L.filter(function (u) { return u.run >= RUN; }).sort(function (a, b) { return b.run - a.run || b.t - a.t; });
  }
  // 届いたファイルを、1人（端末と記録の番号）ごとにまとめる。人ごとに日の新しい順
  function people(files, now) {
    var P = {}, L = [], F = {}; (files || []).map(clean).filter(Boolean).forEach(function (f) { var k = f.d.dev + f.d.day; if (!F[k] || F[k].ms < f.ms) F[k] = f; });   // 同じ端末・同じ日が2つあれば、新しい方だけ
    Object.keys(F).map(function (k) { return F[k]; }).forEach(function (f) { f.d.kids.forEach(function (k) { var key = f.d.dev + '|' + k.id, p = P[key]; if (!p) L.push(p = P[key] = { key: key, dev: f.d.name || '端末', days: [] }); p.days.push({ day: f.d.day, ms: f.ms, k: k, on: f.open && f.d.now === k.id && now - f.ms < FAR ? now - f.ms < NOW ? 2 : 1 : 0, idle: f.d.touch && f.ms - f.d.touch > IDLE ? Math.round((f.ms - f.d.touch) / 60000) : 0, where: f.d.where, who: f.d.now }); }); });
    L.forEach(function (p) { p.days.sort(function (a, b) { return a.day < b.day ? 1 : -1; }); p.k = p.days[0].k; p.at = Math.max.apply(null, p.days.map(function (d) { return d.k.list.length ? d.k.list[d.k.list.length - 1].t : 0; }).concat(p.k.at || 0)); p.on = p.days[0].on; });
    return L.filter(function (p) { return !p.k.new; }).sort(function (a, b) { return b.on - a.on || b.at - a.at; });
  }
  // 名前の当て方：名前のボタンの設定（k）が1人だけ同じで、記録の側も1人だけなら、その名前
  function guess(L, names) { var o = {}; L.forEach(function (p) { if (!p.k.k) return; var a = names.filter(function (n) { return n.k === p.k.k; }), b = L.filter(function (q) { return q.k.k === p.k.k; }); if (a.length === 1 && b.length === 1 && p.k.k) o[p.key] = a[0].n; }); return o; }
  var X = { clean: clean, mark: mark, runs: runs, people: people, guess: guess, plain: plain };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Ima = X;

  var el, O, F = null, err = '', busy = false, open = {}, daySel = {}, edit = '', names = [], G = {}, link = true, timer = 0, got = '';
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function saved() { try { return JSON.parse(localStorage.getItem('qa_mm_na')) || {}; } catch (e) { return {}; } }
  X.name = function (key) { return saved()[key] || G[key] || ''; }; X.onname = function () { };
  function day(ms) { var d = new Date(ms); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function hm(ms) { var d = new Date(ms); return d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
  function md(d) { return +d.slice(5, 7) + '/' + +d.slice(8); }
  function when(ms) { return (day(ms) === day(Date.now()) ? '' : md(day(ms)) + ' ') + hm(ms); }
  function who(k) { return k.kind === 'girl' ? '女の子の主人公' : '男の子の主人公'; }
  function set(k) { var n = (O.set[k.k] || {}).name || OLD[k.k]; return n ? '「' + n + '」の設定' + (k.math && !k.small ? '（算数は' + k.math + '年から）' : '') : k.small ? k.small + 'さいの入口' : k.sch ? '宿題は' + k.sch + '年' + (k.math ? '、算数は' + k.math + '年から' : '') + 'の設定' : k.math ? '算数は' + k.math + '年からの設定' : ''; }
  function unit(k) { return function (e) { if (e.b === 'pk') { var p = k.packs.filter(function (x) { return x.id === e.st; })[0]; return '宿題' + (p ? '「' + plain(p.t) + '」' : ''); } return e.b === 'kj' ? '漢字を書く' : e.b === 'kn' ? 'ひらがなを書く' : plain(O.label(e.b, e.st)) || '問題'; }; }
  var MK = { o: ['○', '1回目で正解'], d: ['△', '助けや直しの後で正解'], x: ['×', 'まだ正解していない'], s: ['−', '答えなかった問題'] };
  function row(e, k) {
    var m = mark(e), t = e.b === 'kj' ? '「' + esc(e.k) + '」' + (e.fs ? '<span class="sub">　はじめての字（手本つき）</span>' : e.pk ? '<span class="sub">　手本を見た</span>' : '') : e.b === 'kn' ? '「' + esc(e.k) + '」' + (e.l.some(function (a) { return !a[1]; }) ? '<span class="sub">　うまく書けなかった字（書き順ちがいも入ります）：' + esc(e.l.filter(function (a) { return !a[1]; }).map(function (a) { return a[0]; }).join('・')) + '</span>' : '')
      : esc(plain(e.q)) + '<br><span class="sub">答え ' + esc(plain(e.a)) + (e.w.length ? '　まちがえた答え ' + esc(e.w.map(plain).join('、')) : '') + (e.h ? '　ヒント' + e.h + 'つ' : '') + (e.e && !e.ok ? '　むずかしいを押した' : '') + (e.s ? '　' + Math.round(e.s) + '秒' : '') + '</span>';
    return '<li><span class="o" title="' + MK[m][1] + '">' + MK[m][0] + '<small>' + hm(e.t) + '</small></span><span><span class="sub">' + esc(unit(k)(e)) + '</span><br>' + t + '</span></li>';
  }
  function box(b, t, s) { return '<div><small>' + t + '</small><b class="num">' + b + '</b><small>' + s + '</small></div>'; }
  function card(p) {
    var now = Date.now(), td = day(now), D = p.days.filter(function (d) { return d.day === (daySel[p.key] || td); })[0], cur = p.days[0], n = X.name(p.key), k = D ? D.k : p.k, c = D ? k.cnt : {}, isT = !daySel[p.key] || daySel[p.key] === td, dn = isT ? '今日' : md(daySel[p.key]);
    var st = p.on === 2 && cur.idle ? '<div class="st"><i></i><div>画面は開いていますが、' + cur.idle + '分さわっていません <span>' + hm(cur.ms) + ' に届いた様子</span></div></div>' : p.on === 2 ? '<div class="st on"><i></i><div>いま遊んでいます：' + esc(plain(cur.where)) + ' <span>' + hm(cur.ms) + ' に届いた様子</span></div></div>' : p.on === 1 ? '<div class="st"><i></i><div>' + hm(cur.ms) + ' まで：' + esc(plain(cur.where)) + ' <span>その後は届いていません</span></div></div>' : '<div class="st"><i></i><div>いまは遊んでいません <span>' + (p.at ? '最後に遊んだのは ' + when(p.at) : '') + '</span></div></div>';
    var h = '<section class="im"><h2>' + esc(n || who(p.k)) + (edit === p.key ? '' : '<button data-e="' + esc(p.key) + '">' + (n ? '名前を直す' : '名前を付ける') + '</button>') + '</h2>' + (edit === p.key ? '<form class="nf" data-f="' + esc(p.key) + '"><input maxlength="12" value="' + esc(n) + '" aria-label="名前" placeholder="名前"><button>決める</button><button type="button" data-e="">やめる</button></form><p class="sub">名前は、この端末の中だけに残ります。</p>' : '') + '<p class="sub" style="margin:2px 0">' + [set(p.k), n ? who(p.k) : '', 'レベル' + p.k.lv, p.k.small ? '' : p.k.chap + '章', p.dev].filter(Boolean).map(esc).join('・') + '</p>' + st;
    h += days(p, td); if (!D) return h + '<p>' + dn + 'は、まだ遊んだ記録がありません。</p></section>';
    var q = (c.n || 0) + (c.sn || 0), ok = (c.ok || 0) + (c.sok || 0), w = (c.kn || 0) + (c.hn || 0), sm = Object.keys(SM).filter(function (x) { return k.sm && k.sm[x]; }), sn = sm.reduce(function (a, x) { return a + k.sm[x]; }, 0);
    h += '<div class="nn">' + box(Math.round(k.play / 60) + '分', dn + 'の時間', '遊んだ長さ') + (k.small && !q && !w ? box(sn + '回', '遊んだ回数', sn ? sm.map(function (x) { return SM[x] + ' ' + k.sm[x] + '回'; }).join('・') : 'まだなし') : box(q + '問', '解いた問題', q ? '1回目で正解 ' + ok + '問' : 'まだなし') + box(w + 'こ', '字の練習', w ? [c.kn ? '漢字 ' + c.kn + '（手本なし ' + c.kok + '）' : '', c.hn ? 'ひらがなの言葉 ' + c.hn : ''].filter(Boolean).join('・') : 'まだなし')) + '</div>';
    var r = runs(k.list, unit(k)); if (r.length) h += '<div class="wn"><b>つまずいている所</b><br>1回目で合わなかったのが、続いています。<br>' + r.slice(0, 3).map(function (u) { return esc(u.name) + '：' + u.run + '回続けて（最後は ' + hm(u.t) + '）'; }).join('<br>') + '</div>'; else if (k.list.length >= 5) h += '<p>続けてまちがえている所は、ありません。</p>';
    if (k.packs.length) h += '<div><b>宿題の進み</b>' + k.packs.slice().sort(function (a, b) { return (a.did >= a.n) - (b.did >= b.n) || (a.d < b.d ? 1 : -1); }).slice(0, 4).map(function (x) { return '<div class="pk"><span>' + esc(plain(x.t)) + '<span class="sub">（' + x.g + '年）</span></span><span class="num">' + x.n + '問中 ' + x.did + '問</span><div class="bar" aria-hidden="true"><i style="flex:' + x.did / x.n + '"></i></div></div>'; }).join('') + '</div>';
    var l = k.list.slice().reverse(), id = p.key; h += '<details data-k="' + esc(id) + '"' + (open[id] ? ' open' : '') + '><summary>' + dn + 'の問題を1つずつ見る（記録 ' + (l.length + k.cut) + 'こ）</summary>' + (l.length ? '<p class="sub">○ 1回目で正解　△ 助けや直しの後で正解　× まだ正解していない　− 答えなかった問題。新しい順です。' + (k.cut ? 'はじめの' + k.cut + 'こは省いています。' : '') + '</p><ul class="lg">' + (open[id] ? l.map(function (e) { return row(e, k); }).join('') : '') + '</ul>' : '<p>まだありません。</p>') + '</details>';
    return h + '</section>';
  }
  function days(p, td) { var l = p.days.map(function (d) { return d.day; }); if (l.indexOf(td) < 0) l.unshift(td); return l.length < 2 ? '' : '<div class="dy" role="group" aria-label="日を選ぶ">' + l.map(function (d) { return '<button data-d="' + d + '" data-p="' + esc(p.key) + '" aria-pressed="' + (d === (daySel[p.key] || td)) + '">' + (d === td ? '今日' : md(d)) + '</button>'; }).join('') + '</div>'; }
  function draw() {
    if (!el) return; el.hidden = !link; if (!link) return; if (edit && el.querySelector('.nf input')) return;   // 名前を打っている間は書きかえない
    var L = F ? people(F, Date.now()) : []; G = guess(L, names);
    el.innerHTML = '<h2 style="margin:4px 0 8px">いまの様子</h2>' + (err ? '<div class="box">' + err + '</div>' : '') + (L.length ? L.map(card).join('') : F ? '<div class="box"><b>まだ届いていません。</b><br>お子さんの端末であそぶページを開いて遊ぶと、2分ほどでここに出ます。</div>' : err ? '' : '<div class="box">読み込み中…</div>') + (F ? '<p class="sub">1分ごとに、自動で読み直します。最後に読んだのは ' + hm(Date.now()) + '。お子さんの端末からは2分おきくらいに届くので、少し遅れて出ます。</p>' : '') + '<h2 style="margin:18px 0 8px">これまでの成長</h2>';
  }
  X.load = async function () {
    if (busy || !el) return; link = Hikae.full(); if (!link) return draw(); busy = true;
    try { var f = await Hikae.call('mmGet', [F && got === day(Date.now()) ? 1 : DAYS]); if (!Array.isArray(f)) throw new Error('形'); F = F && got === day(Date.now()) ? F.filter(function (x) { return x.d.day < got; }).concat(f) : f; got = day(Date.now()); err = ''; } catch (e) { console.error(e); err = /NG_FN|KEY_NG|unknown|不明/i.test(e && e.message) ? 'いまの様子を受け取る側が、まだ新しくなっていません。Claude に知らせてください。' : 'いまの様子を読めませんでした。電波を確かめて、上の「読み直す」を押してください。' + (F ? '下は、前に読んだ時の様子です。' : ''); } busy = false; draw(); X.onname();
  };
  // この端末の「名前のボタン」（../asobu/js/namae.js の kids_names）。無ければ空
  async function mine() { var db = await Hikae.open('kids_names'); if (!db) return []; if (!db.objectStoreNames.contains('names')) { db.close(); return []; } return new Promise(function (ok, ng) { var t = db.transaction('names'), q = t.objectStore('names').get('list'); t.oncomplete = function () { db.close(); ok((Array.isArray(q.result) ? q.result : []).filter(function (x) { return x && x.n && OLD[x.k]; })); }; t.onerror = function () { db.close(); ng(t.error); }; }); }
  X.start = async function (e, o) {
    el = e; O = o; names = await mine().catch(function () { return []; });
    el.addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; if (b.dataset.e != null) { edit = b.dataset.e; el.querySelectorAll('.nf').forEach(function (x) { x.remove(); }); draw(); var i = el.querySelector('.nf input'); if (i) i.focus(); } else if (b.dataset.d) { daySel[b.dataset.p] = b.dataset.d === day(Date.now()) ? '' : b.dataset.d; draw(); } });
    el.addEventListener('submit', function (ev) { ev.preventDefault(); var m = saved(), v = ev.target.querySelector('input').value.trim(); if (v) m[ev.target.dataset.f] = v; else delete m[ev.target.dataset.f]; try { localStorage.setItem('qa_mm_na', JSON.stringify(m)); } catch (x) { console.error(x); } edit = ''; ev.target.remove(); draw(); X.onname(); });
    el.addEventListener('toggle', function (ev) { var d = ev.target; if (!d.dataset.k || !!open[d.dataset.k] === d.open) return; open[d.dataset.k] = d.open; if (d.open) draw(); }, true);
    clearInterval(timer); timer = setInterval(function () { if (!document.hidden) X.load(); }, 60000); document.addEventListener('visibilitychange', function () { if (!document.hidden) X.load(); }); return X.load();
  };
})(typeof window === 'undefined' ? globalThis : window);
