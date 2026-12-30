// 成長の計算（できるようになった物・前は助けがいったのに一人でできた物・いまの所）。画面には触らない。子どもの「できたブロック」（ui.js）と、親の成長の画面（../seicho/）が使う。
// 「伸び」と「取り組んだ量」（問題数・日・時間）は分けて返す。レベルや問題数は、できるようにならなくても増えるため。
// make(s＝1人分の記録（kids_save）, days＝1問ごとの記録（Kiroku.since の形。無ければ {}）, { C, R, K: QuizKyouka, San, sum: Kiroku.sum, today: '2026-12-27' })
(function (root) {
  'use strict';
  // 子どもが見て分かる、段の例（rules.json の learn.steps と同じ順）
  var EX = ['6と4で10', '7−3', '8＋5', '13−8', '36＋7', '45＋27', '5×3', '4×6', '7×8', '6×□', '3＋4−2', '30＋40', '7＋□', '42＋5', '80＋50', '10＋6', '6×7', '8×9', 'cm・L・分', 'km・kg・秒', '24÷6', '25÷6', '256＋137', '513−248', '34×6', '125×3', '23×14', '1.2＋0.5', '2/5＋1/5', '文章題①', '文章題②', '文章題③', '72÷3', '256÷4', '角 90°', '3＋4×2', 'がい数', '84÷21', '面積', '1.25', '2.4×3', '5/3', '文章題④', '億・兆'];
  /*ADULT*/ var SUB = { kk: '国', ri: '理', sh: '社', en: '英' }, KY = { kk01: 'のばす音', kk02: 'は・を・へ', kk03: 'はんたい', kk04: 'なかま', kk05: 'カタカナ', kk11: 'だれが', kk12: '点と丸', kk21: '国語辞典', kk22: 'くわしく', kk23: 'ことわざ', kk24: 'ローマ字', kk31: 'つなぎ言葉', kk32: '慣用句', kk33: '熟語', ri01: 'こん虫', ri02: '光と音', ri03: 'じしゃく', ri04: '風とゴム', ri11: '月と星', ri12: '水と空気', ri13: '電流', ri14: '人の体', ri15: '天気', sh01: '地図', sh02: 'お店', sh03: '安全', sh11: '水とごみ', sh12: '都道府県', sh13: '県庁', en01: 'red', en02: 'cat', en03: 'hello', en11: 'sunny', en12: 'pen', en13: 'Hi!' }; /*END*/ var SN = { a01: 'くらべる', a02: '3＋4', a03: '時計', a04: '9−3', a05: '10のたば', a06: '40＋7', a07: '形', a08: '48−3', a09: 'あと何こ', a10: '3つの数', a11: '9＋5', a12: '14−8', a13: 'のこりは' };
  // 字が読めなくても分かるように、言葉のブロックに付ける絵（計算の式と、漢字1字のブロックには付けない）
  var PIC = { sn: { a01: '📏', a03: '🕒', a05: '🖐', a07: '🔺', a09: '🍎', a10: '🔢', a13: '🍪' }, ma: { 19: '📏', 20: '⏰', 30: '📖', 31: '📖', 32: '📖', 35: '📐', 37: '🎯', 39: '🟦', 43: '📖', 44: '🏙' },
    kk01: '👄', kk02: '💬', kk03: '🌗', kk04: '👪', kk05: '🔤', kk11: '👤', kk12: '✍️', kk21: '📖', kk22: '🔍', kk23: '🐒', kk24: '🔡', kk31: '🔗', kk32: '💡', kk33: '🧩', ri01: '🐞', ri02: '🔦', ri03: '🧲', ri04: '💨', ri11: '🌙', ri12: '💧', ri13: '🔋', ri14: '💪', ri15: '🌦', sh01: '🗺️', sh02: '🏪', sh03: '🚒', sh11: '🚮', sh12: '🗾', sh13: '🏢', en01: '🎨', en02: '🐱', en03: '👋', en11: '☀️', en12: '✏️', en13: '🗣' };
  function pic(b, id) { return (PIC[b] ? PIC[b][id] : PIC[id]) || ''; }
  function no(d) { return Math.floor(Date.parse(d + 'T00:00:00Z') / 864e5); }
  function iso(n) { return new Date(n * 864e5).toISOString().slice(0, 10); }
  function sum(a) { return (a || []).reduce(function (x, y) { return x + y; }, 0); }

  // full＝学年も付ける（親の画面だけ。子どもが見る所には出さない）
  function label(b, id, o, full) { var t = b === 'ma' ? o.R.learn.steps[id - 1].replace(/けた$/, 'けたの計算') : b === 'sn' ? ((o.San && o.San.find(id) || {}).unit || '3問だけ').replace(/([ぁ-ん、]) (?=[^ ])/g, '$1') : SUB[b] ? o.K.plain(o.K.name[id] || '') : id; return full ? t : t.replace(/（\d年）/, ''); }
  function short(b, id) { return b === 'ma' ? EX[id - 1] : b === 'sn' ? SN[id] || '3問' : KY[id] || SUB[b] || id; }

  function make(s, days, o) {
    var C = o.C, R = o.R, K = o.K, T = C.T, h = s.hero, t = no(o.today), M = R.learn.master, got = C.gotInit(s), grade = {}, Q = s.quiz.days || {};
    Object.keys(R.learn.grades).forEach(function (g) { if (g !== '0') R.learn.grades[g].forEach(function (n) { grade[n] = +g; }); }); R.learn.extra.forEach(function (x) { grade[x.step] = grade[x.after]; });
    var name = function (b, id) { return label(b, id, o, true); };
    function win(d) { var n = d ? t - no(d) : 1e9; return n < 0 ? 0 : n < 7 ? 0 : n < 14 ? 1 : 2; }   // 0＝この7日、1＝その前の7日、2＝もっと前

    // できるようになった物（古い順）
    var G = Object.keys(got).map(function (k) { var i = k.indexOf('|'), b = k.slice(0, i), id = k.slice(i + 1); return { key: k, b: b, id: id, day: got[k], w: win(got[k]), name: name(b, id), short: short(b, id), quick: b === 'ma' && !!h.st[id] && !!got[k] && h.st[id].days[0] === got[k] }; }).sort(function (a, b) { return a.day < b.day ? -1 : a.day > b.day ? 1 : 0; });
    var unit = function (g) { return g.b !== 'kj' && g.b !== 'kn' && g.b !== 'sn'; }, sn = function (g) { return g.b === 'sn'; }, cnt = function (f, w) { return G.filter(function (g) { return f(g) && (w == null || g.w === w); }).length; };

    // 前は助けがいった（まちがい・ヒント・お手本）のに、別の日に一人でできた物。同じ問題・同じ字だけを見る。1つにつき1回
    var need = {}, back = [], done = {};
    function see(b, id, k, label, bad, good, d) { var x = b + '|' + id + '|' + k; if (good && need[x] && need[x] < d && !done[x]) { done[x] = 1; back.push({ b: b, id: id, t: label, day: d, w: win(d), from: need[x] }); } if (bad) need[x] = d; }
    Object.keys(days).sort().forEach(function (d) {
      var D = o.sum(days[d], function () { return ''; }), day = {};
      var put = function (b, id, k, label, good) { var x = b + '|' + id + '|' + k, y = day[x] = day[x] || { b: b, id: id, k: k, label: label, bad: 0, good: 0 }; if (good) y.good = 1; else { y.bad = 1; y.good = 0; } };
      D.qs.forEach(function (q) { put(q.b, q.st, q.k, K.plain(q.q), q.mark === 'o'); });
      days[d].forEach(function (e) { if (e.os) return; if (e.b === 'kj' && !e.fs) put('kj', '', e.k, e.k, e.g !== 'miss' && !e.pk); if (e.b === 'kn') (e.l || []).forEach(function (a) { if (!a.fs) put('kn', '', a.k, a.k, a.g !== 'miss' && a.od && !a.pk); }); });
      Object.keys(day).forEach(function (x) { var y = day[x]; see(y.b, y.id, y.k, y.label, y.bad, y.good && !y.bad, d); });
    });
    var r3 = s.san && s.san.r || {}; Object.keys(r3).forEach(function (id) { (r3[id].h || []).forEach(function (x) { see('sn3', id, '', name('sn', id), x[1] < 3, x[1] >= 3, x[0]); }); });
    back.sort(function (a, b) { return a.day < b.day ? -1 : a.day > b.day ? 1 : 0; });

    // 1つの段の今：got＝できるようになった、wait＝10問は合った・別の日の確かめ待ち、try＝練習中、none＝まだ。dip＝できるようになった後で、最近の10問が6問以下
    function state(b, id) {
      var x = b === 'ma' ? h.st[id] : null, z = b !== 'ma' && b !== 'sn' ? (s.subSt || {})[id] : null, l = x ? x.last : z ? z.l || [] : [], n = x ? x.n : z ? z.n : 0, hit = sum(l), g = got[b + '|' + id], u = { b: b, id: id, name: name(b, id), short: short(b, id), n: n, hit: hit, best: b === 'ma' ? Math.max(hit, (s.best || {})[id] || 0) : hit, wk: !!x && (x.days || []).some(function (d) { return win(d) === 0; }), of: l.length, other: x ? x.other : z ? z.o || 0 : 0, day: g, w: g != null ? win(g) : null, grade: b === 'ma' ? grade[id] : K.grade[id] };
      if (b === 'sn') { var y = r3[id]; u.n = y ? y.c * 3 : 0; u.hit = y ? y.ok : 0; u.of = y ? 3 : 0; }
      u.s = g != null ? 'got' : !u.n ? 'none' : u.of >= M.last && hit >= M.ok ? 'wait' : 'try'; u.dip = b !== 'sn' && g != null && l.length >= M.last && hit <= 6; return u;
    }
    var top = T.top(h), list = T.list(h), seen = Object.keys(h.st).filter(function (k) { return h.st[k].n; }).map(Number), road = h.grade ? Object.keys(R.learn.grades).filter(function (g) { return g !== '0'; }).sort().reduce(function (a, g) { return a.concat(R.learn.grades[g]); }, []) : R.learn.grades[0];
    var at = road.indexOf(top), next = road.slice(at + 1, at + 4), show = road.filter(function (n) { return list.indexOf(n) >= 0 || seen.indexOf(n) >= 0 || next.indexOf(n) >= 0; }).concat(seen.filter(function (n) { return road.indexOf(n) < 0; }));
    var groups = [{ id: 'ma', name: '算数', l: show.map(function (n) { return state('ma', n); }) }];
    // 始めた所より前の段は、復習でたまに出るだけなので分ける（練習中に見えないように）
    var g0 = groups[0].l, i0 = g0.findIndex(function (u) { return u.id === top || u.s === 'got' || u.s === 'wait'; }); g0.forEach(function (u, i) { u.pre = i < i0; });
    if (o.San && Object.keys(r3).length) groups.push({ id: 'sn', name: '3問だけ（1年の算数）', l: o.San.sets.map(function (x) { return state('sn', x.id); }) });
    Object.keys(C.SUBS).forEach(function (b) { var l = C.subIds(b), v = s.sub && s.sub[b], i = v && v.on ? v.at : -1, a = l.filter(function (id, j) { return (s.subSt || {})[id] || j === i || (i >= 0 && j === i + 1); }); if (a.some(function (id) { return (s.subSt || {})[id]; })) groups.push({ id: b, name: C.SUBS[b], l: a.map(function (id) { return state(b, id); }) }); });

    // 始めた時と今：はじめの10問と最近の10問（重ならない20問以上の段だけ）
    var then = seen.map(function (n) { var x = h.st[n]; return x.old || x.n - (x.sm || 0) < 20 || x.first.length < 10 || x.last.length < 10 ? null : { name: name('ma', n), short: EX[n - 1], was: sum(x.first), now: sum(x.last), n: x.n, top: n === top }; }).filter(Boolean).sort(function (a, b) { return b.now - b.was - (a.now - a.was) || b.n - a.n; });

    // 取り組んだ量（伸びとは別）
    var amt = function (a, b) { var r = { day: 0, q: 0, w: 0, min: 0, os: 0 }; for (var i = a; i <= b; i++) { var d = Q[iso(i)]; if (!d) continue; var q = (d.n || 0) + (d.sn || 0), w = (d.kn || 0) + (d.hn || 0); if (q || w) r.day++; r.q += q; r.w += w; r.os += Math.min(q, !(days[iso(i)] || []).length ? d.os || 0 : days[iso(i)].filter(function (e) { return e.os && !e.sk && e.b !== 'kj' && e.b !== 'kn'; }).length); r.min += (d.play || 0) / 60; } r.min = Math.round(r.min); return r; };
    var cal = []; for (var i = 27; i >= 0; i--) { var d = Q[iso(t - i)], q = d ? (d.n || 0) + (d.sn || 0) + (d.kn || 0) + (d.hn || 0) : 0; cal.push({ d: iso(t - i), n: q }); }
    var first = Object.keys(Q).filter(function (k) { return Q[k].n || Q[k].sn || Q[k].kn || Q[k].hn; }).sort()[0] || '', steps = [], from = first ? Math.max(no(first), t - 83) : t; for (i = from; i <= t; i++) steps.push({ d: iso(i), n: G.filter(function (g) { return !g.day || no(g.day) <= i; }).length });

    if (s.since && first && s.since < first) first = s.since;
    var now = state('ma', top), kn = C.kanaStat(s), sg = C.sg.list(s);   // sg＝苦手さがし（sagashi.js）
    return {
      name: h.name, first: first, got: G, back: back, groups: groups, then: then, cal: cal, line: steps, now: now, why: T.why(h), easier: R.learn.easier[top] ? name('ma', R.learn.easier[top]) : '',
      week: [0, 1].map(function (w) { return { unit: cnt(unit, w), sn: cnt(sn, w), kanji: cnt(function (g) { return g.b === 'kj'; }, w), kana: cnt(function (g) { return g.b === 'kn'; }, w), back: back.filter(function (x) { return x.w === w; }).length, amt: amt(t - 6 - w * 7, t - w * 7) }; }),
      all: { unit: cnt(unit), sn: cnt(sn), kanji: cnt(function (g) { return g.b === 'kj'; }), kana: cnt(function (g) { return g.b === 'kn'; }), back: back.length }, kana: kn, wrote: Object.keys(h.kan || {}).length,
      weak: sg.weak.map(function (x) { var id = x.b === 'ma' ? +x.id : x.id, u = state(x.b, id); u.of = x.of; u.bad = x.of - x.ok; return u; }), probe: { ok: sg.ok, yet: sg.yet, n: sg.n },
      osu: o.teach && s.osu ? o.teach(days, s.osu, function (q) { return C.fk ? C.fk.kata(q) : ''; }).map(function (u) { var a = u.k.split(':'), D = root.Dasu; u.name = a[0] === 'ma' ? R.learn.steps[a[1] - 1] ? name('ma', +a[1]) : '' : a[1] ? K.name[a[1]] ? name(a[0], a[1]) : '' : D && D.T[u.k] ? D.T[u.k].n : ''; return u; }).filter(function (u) { return u.name; }) : [],   // 「教わりながら」の単元（oshi.js）
      dips: groups.reduce(function (a, g) { return a.concat(g.l.filter(function (u) { return u.dip; })); }, []), last: Object.keys(Q).sort().pop() || ''
    };
  }
  var X = { make: make, label: label, short: short, pic: pic, EX: EX, SN: SN, KY: KY };
  if (typeof module !== 'undefined') module.exports = X; else root.Seicho = X;
})(this);
