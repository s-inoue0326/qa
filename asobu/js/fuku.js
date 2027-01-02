// ふくしゅう：漢字・ひらがな・計算の種類を、「自分の力で、別の日に3回」できたらマスターにする決まり（本人 2026-12-29）。計算だけで、画面・音・保存には触らない。数字は rules.json の kanji.wait と fuku
// 段 b：0＝れんしゅう中、1・2＝その回数だけ、間をあけて できた、3＝マスター（ふだんは出さない）、4＝2か月後の確かめも できた（もう出さない）
// a＝段が上がった日（日の番号）。間（wait[b] 日）があくまでは、書けても段は上がらない。まちがえたら1段もどして、次の日にもう一度
// 計算は、紙の問題を種類（dasu.js の kata）に分けて数える。その日に need 問 続けて1回目に自分で合えば1回分。s.ms = { 種類: { b, a, due, d: 日, ok, ng, l: 最近10問の正誤, f: はじめの日 } }
// s.fk = { d: 日, n: 今日 出した復習の数, nw: 今日の新しい漢字, m: 今日の計算, last: 前に出した物 }
(function (root) {
  'use strict';
  var node = typeof module !== 'undefined';
  function kakezu() { return node ? require('./kakezu.js') : root.Kakezu; }
  function dasu() { return node ? require('./dasu.js') : root.Dasu; }
  function no(d) { return Math.floor(Date.parse(d + 'T00:00:00Z') / 864e5); }
  // 段を1つ進めてよい日か
  function ripe(p, wait, t) { return p.no !== t && (!p.b || p.a == null || t >= p.a + wait[p.b]); }
  function up(p, wait, t) { p.b = Math.min(wait.length - 1, p.b + 1); p.a = p.up = t; delete p.no; p.due = t + wait[p.b]; }
  function down(p, t) { p.b = Math.max(0, p.b - 1); delete p.a; p.no = t; p.due = t + 1; }   // no＝まちがえた日。その日のうちに書けても、段は上がらない
  // 書けたけれど、まだ間があいていない（形の練習で早めに出た字など）
  function keep(p, wait, t) { if (p.due <= t) p.due = Math.max(t + 1, p.a == null ? 0 : p.a + wait[p.b]); }
  // お手本・下書き・なぞり・まちがいで、その日に字の形を見た：その日は もう段を上げず、次の日にもう一度
  function seen(p, t) { p.no = t; if (p.due <= t) p.due = t + 1; }
  // ひらがな1字の にがて：m＝1回目に まちがえた回数、ng＝今の にがて度（外れると2、自分で書けるたびに1つへる）。2の字は、言葉の中のその1字だけを書く（core.js の kanaWord）
  function yowa(p, miss, self, t) { if (miss) { p.m = (p.m || 0) + 1; p.ng = 2; p.nd = t; } else if (self && p.ng && p.nd !== t) p.ng--; }   // nd＝外れた日。その日のうちに書けても、次の日の1字だけの練習は なくさない
  function make(R, C) {
    if (!R.fuku) { R.kanji.wait = [0, 3, 14, 60, 3650]; R.kanji.hint = R.kanji.hint || { one: 10, all: 20 }; }   // 古い rules.json が端末に残っていた時の補い
    var W = R.kanji.wait, V = R.fuku = R.fuku || { day: 12, fresh: 3, math: 4, need: 2, same: 3, fast: 2, next: 0, write: 2 }, F = { DONE: 3 };
    F.box = function (s, day) { var o = s.fk; if (!o || o.d !== day) o = s.fk = { d: day, n: 0, nw: 0, m: 0, last: o ? o.last : '' }; return o; };
    // 書く画面で字の形を見せた瞬間に呼ぶ（write.js の saw）。「みる」の後に「よける」・途中でやめた時も残る。まだ記録の無い字は、その日の箱に覚えておく
    F.saw = function (s, c, day) { var kn = /^[ぁ-ん]$/.test(c), p = (s.hero[kn ? 'kana' : 'kan'] || {})[c], o = F.box(s, day); if (p) seen(p, no(day)); else (o.saw = o.saw || {})[c] = 1; };
    F.sawNew = function (s, c, day) { return !!(F.box(s, day).saw || {})[c]; };
    F.kata = function (q) { var D = dasu(); return D && q ? D.kata(q) : ''; };
    F.tani = function (q) { var D = dasu(); return D && q ? D.tani(q) : ''; };   // 「教わりながら」の単元（oshi.js）

    // ---- 計算 ---- 紙の問題を1問 解いた。good＝1回目に、ヒントなしで合った
    F.math = function (s, q, good, day) {
      var k = F.kata(q), t = no(day), M, p; if (!k) return ''; M = s.ms = s.ms || {}; p = M[k] = M[k] || { b: 0, due: t, l: [], f: day }; if (p.d !== day) { p.d = day; p.ok = p.ng = 0; }
      p.l = p.l.concat(good ? 1 : 0).slice(-10); if (!good) { if (!p.ng) down(p, t); p.ng = 1; p.ok = 0; return k; }
      p.ok++; if (p.ok === V.need && !p.ng && ripe(p, W, t)) up(p, W, t); return k;
    };
    // この仕組みの前の記録から、はじめの段を1回だけ作る。days＝Kiroku.since の形、sum＝Kiroku.sum
    F.seed = function (s, days, sum) {
      if (s.msS) return; s.msS = 1; s.ms = {}; Object.keys(days).sort().forEach(function (d) { sum(days[d].filter(function (e) { return e.b === 'pk'; }), function () { return ''; }).qs.forEach(function (q) { if (!(q.s && q.s < V.fast)) F.math(s, q.q, q.mark === 'o', d); }); });
    };
    // 復習の日が来た種類（段の低い順、古い順）
    F.maDue = function (s, day) { var t = no(day), M = s.ms || {}; return Object.keys(M).filter(function (k) { var p = M[k]; return p.due <= t && p.b < W.length - 1 && !(p.d === day && (p.ng || p.ok >= V.need)); }).sort(function (a, b) { return M[a].b - M[b].b || M[a].due - M[b].due; }); };
    // その種類の問題を、食べた紙から1問 選んで数を変える。packs＝今までの紙。無ければ null
    F.maMake = function (s, packs, Pack, day, rand, ok) {   // ok(紙, 番号)＝出してよい問題か（今日の宿題に残っている物は使わない）
      var l = F.maDue(s, day); for (var i = 0; i < l.length; i++) { var c = []; packs.forEach(function (p) { p.q.forEach(function (x, j) { if (x && F.kata(x[0]) === l[i] && (!ok || ok(p, j))) c.push([p, j]); }); }); while (c.length) { var y = c.splice(Math.floor(rand() * c.length), 1)[0], x = Pack.like(y[0], y[1], rand); if (x && F.kata(x.q) === l[i]) return { id: y[0].id, x: x, h: 'ふくしゅう：できるかな？', kata: l[i] }; } } return null;
    };

    // ---- にがて ---- ことば（のばす音・小さい字＝kk01、は・を・へ＝kk02）と九九。1問ずつ、1回目のまちがいを残して、日をあけて3回できるまで出す（本人 2027-01-02）
    // s.nig = { 'kk01:3' か '6x4': { t: 出す名前, b, a, due, no（上と同じ段）, n: 答えた回数, m: 1回目に まちがえた回数, md: さいごに まちがえた日 } }。出す学年と、1日の新しい問題の数は rules.json の fuku.nig
    // はじめての問題が1回目で合った時は「あと1回」から（2週間後に確かめて終わり）。できる物を何度も出さず、まちがえた物に回数を使う
    var NG = V.nig = V.nig || { g: [2], fresh: 2 };
    F.nigOn = function (s) { return !s.small && !s.oya && !!s.pack && NG.g.indexOf(+s.pack.g) >= 0; };
    F.nigMiss = function (s, k, name, day) {
      if (!F.nigOn(s)) return; var N = s.nig = s.nig || {}, t = no(day), p = N[k]; if (!p) p = N[k] = { t: name, b: 0, due: t, n: 0, m: 0 };
      p.m++; p.md = day; if (p.no !== t) down(p, t);
    };
    // 1問 終わった。miss＝1回目にまちがえた（nigMiss で数えてある）。help＝ヒントを見て合った：段は上げず、次の日にもう一度
    F.nigDone = function (s, k, name, miss, day, help) {
      if (!F.nigOn(s)) return; var N = s.nig = s.nig || {}, t = no(day), p = N[k], nw = !p; if (!p) p = N[k] = { t: name, b: 0, due: t, n: 0, m: 0 }; p.n++; if (miss) return; if (help) return seen(p, t);
      if (nw) { p.b = 2; p.a = p.up = t; p.due = t + W[2]; } else if (ripe(p, W, t)) up(p, W, t); else keep(p, W, t);
    };
    F.kuku = function (k) { var a = k.split('x'); return a[0] + '×' + a[1] + '＝' + a[0] * a[1]; };
    // 問題と答えから、使う九九を見つける：「6×4は？」・答えが「6×4＝24」・「1さらに 3こ、5さら。ぜんぶで？」で答えが15。無ければ ''
    F.kuOf = function (q, a) {
      var z = function (v) { return String(v == null ? '' : v).replace(/《[^》]*》|\s/g, '').replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); }); }, m; q = z(q); a = z(a);
      if ((m = /^([1-9])×([1-9])(?:[=＝]\d+)?$/.exec(a) || /^([1-9])×([1-9])[=＝]?(?:は)?[？?。]?$/.exec(q))) return m[1] + 'x' + m[2];
      var K = kakezu(), z9 = K && K.of({ q: q, a: a }); return z9 && z9.kiku === 'zenbu' && z9.hitotsu < 10 && z9.ikutsu < 10 ? z9.hitotsu + 'x' + z9.ikutsu : '';   // 文は、絵のヒントと同じ読み方（kakezu.js）で「1つ分・いくつ分・ぜんぶ」と分かる時だけ。分からない文は入れない
    };
    // ことばの問題の一覧（kyouka.js の並び）。「は・を・へ」と「のばす音・小さい字」を1つずつ かわりばんこに
    var KT = null;
    function kotoba(Q) { if (KT) return KT; var g = function (id) { var l = [], x; for (var i = 0; (x = Q.again(id, id + ':' + i, Math.random)); i++) { var q = Q.plain(x.q), a = Q.plain(x.a); l.push({ k: x.k, id: id, a: a, t: q.indexOf('□') >= 0 ? q.split('。')[0].replace('□', '「' + a + '」') : a }); } return l; }, A = g('kk02'), B = g('kk01'), r = []; for (var i = 0; i < Math.max(A.length, B.length); i++) { if (A[i]) r.push(A[i]); if (B[i]) r.push(B[i]); } return KT = r; }
    // 復習の日が来た物（段の低い順・まちがいの多い順）。無ければ、まだ出していない物を1日 fresh 問まで
    F.nigNext = function (s, ty, o) {
      if (!F.nigOn(s) || !o.Q || !o.Quiz) return null; var N = s.nig || {}, t = no(o.day), b = F.box(s, o.day), ku = ty === 'ku', l = Object.keys(N).filter(function (k) { return /^kk/.test(k) !== ku && N[k].due <= t && N[k].b < W.length - 1; }).sort(function (x, y) { return N[x].b - N[y].b || N[y].m - N[x].m || N[x].due - N[y].due; }), nw = 0, k;
      var j = s.dj || {}, kyo = j.g && j.g.d === o.day ? j.g.k : {}; if (ku) l = l.filter(function (k) { return !kyo[k.replace('x', '×')]; });   // 今日 道場で答えた式は出さない
      if (!l.length && (b[ty] || 0) < NG.fresh) { nw = 1; if (ku) Object.keys(j.st || {}).forEach(function (a) { if (+a > 1 && j.st[a]) for (var i = 2; i < 10; i++) if (!N[a + 'x' + i] && !kyo[a + '×' + i]) l.push(a + 'x' + i); }); else l = kotoba(o.Q).filter(function (v) { return !N[v.k]; }).map(function (v) { return v.k; }).slice(0, 1); if (ku && l.length) l = [l[Math.floor(o.rand() * l.length)]]; }
      if (!(k = l[0])) return null; var id = k.split(':')[0], x = ku ? o.Quiz.again(9, k, o.rand) : o.Q.again(id, k, o.rand); if (!x) return null;
      return { t: ty, nw: nw, nig: { k: k, t: ku ? F.kuku(k) : kotoba(o.Q).filter(function (v) { return v.k === k; })[0].t, sub: ku ? undefined : 'kk', step: ku ? 9 : id, x: x } };
    };
    // この仕組みの前の記録（1問ごと）から、1回目のまちがいを1回だけ入れる。days＝Kiroku.since の形
    F.nigSeed = function (s, days, Q) {
      if (s.nigS || !F.nigOn(s)) return; s.nigS = 1; var by = {}, K = s.hero.kana || {}; kotoba(Q).forEach(function (v) { by[v.a] = by[v.a] || v; });
      Object.keys(days).sort().forEach(function (d) {
        days[d].forEach(function (e) {
          if (e.os) return; var ms = e.w && e.w.length, v, k;   // 大人が教えた問題は入れない
          if (e.b === 'kn' && !e.kz) (e.l || []).forEach(function (c) { var p = K[c.k]; if (p && !c.fs) yowa(p, !!c.ms || c.g === 'miss', !c.pk, no(d)); });
          else if (e.b === 'kk' && e.st === 'kk01' && (v = by[Q.plain(e.a || '')]) && v.id === e.st) { if (ms) F.nigMiss(s, v.k, v.t, d); if (ms || e.ok) F.nigDone(s, v.k, v.t, !!ms, d); }
          else if (ms && (!e.b || e.b === 'ma' || e.b === 'pk') && (k = F.kuOf(e.q, e.a))) F.nigMiss(s, k, F.kuku(k), d);
        });
      });
    };

    // ---- 漢字 ---- 復習の日が来た字 → 今日の新しい字（1日 V.fresh 字まで）の順。無ければ null。前の学年の字は、書いたことのある物だけ
    F.kanji = function (s, J, day, last) {
      var K = s.hero.kan = s.hero.kan || {}, t = no(day), o = F.box(s, day), g = C.kGrade(s), l = Object.keys(J), due = l.filter(function (k) { return K[k] && K[k].b < W.length - 1 && K[k].due <= t && (K[k].day !== day || (K[k].k || 0) < V.same); }).sort(function (a, b) { return K[a].b - K[b].b || K[a].due - K[b].due; }), near = due.filter(function (k) { return k !== last; });
      if (near.length) return J[near[0]]; if (o.nw < V.fresh) { var nw = l.filter(function (k) { return J[k].g === g; }).slice(s.grade.from || 0).concat(l.filter(function (k) { return J[k].g === g; })).filter(function (k) { return !K[k]; })[0] || l.filter(function (k) { return J[k].g > g && (V.next || J[k].g <= (s.pack && s.pack.g || 0)) && !K[k]; }).sort(function (a, b) { return J[a].g - J[b].g; })[0]; if (nw) return J[nw]; }
      return due.length ? J[due[0]] : null;
    };
    // 出すことのある ひらがな。基本の45字＋単語に出る字（ぎ・ぶ・っ・ゃ など）
    F.kanaAll = function (KW) { var l = C.kanaAll.slice(); (KW ? KW.words : []).forEach(function (w) { w[0].split('').forEach(function (k) { if (l.indexOf(k) < 0) l.push(k); }); }); return l; };
    F.kanaDue = function (s, day) { var K = s.hero.kana || {}, t = no(day); return Object.keys(K).some(function (k) { return K[k].due <= t && K[k].b < W.length - 1; }); };
    // 受ける番に出す復習を1つ決める。{ t: 'kn', wd } ひらがなの単語、{ t: 'kj', nx: { x } か { kw } } 漢字、{ t: 'ma', z } 計算。null＝今日の復習は終わり（紙の問題へ）
    F.next = function (s, o) {
      var b = F.box(s, o.day), z, x; if (b.n >= V.day) return null;
      var kn = function () { var st = C.kanaOn(s) && C.kanaStat(s), wd = st && (F.kanaAll(o.KW).some(function (k) { return !(s.hero.kana || {})[k]; }) || F.kanaDue(s, o.day)) ? C.kanaWord(s, o.KW, o.day, true) : null; return wd && { t: 'kn', wd: wd }; },
        kj = function () { x = F.kanji(s, o.KAN, o.day, o.last); if (!x) return null; var w = C.wordMode(s) && C.jiOk(s, x.k) && C.wordFor(s, o.WORDS, o.KAN, x.k, o.day); return { t: 'kj', nx: w ? { kw: w } : { x: x } }; },
        ma = function () { z = !o.te && b.m < V.math ? F.maMake(s, o.packs, o.Pack, o.day, o.rand, o.ok) : null; return z && { t: 'ma', z: z }; }, kt = function () { return o.te ? null : F.nigNext(s, 'kt', o); }, ku = function () { return o.te ? null : F.nigNext(s, 'ku', o); }, L = { kn: [kj, ma, kn], kj: [ma, kn, kj], ma: [kn, kj, ma] }[b.last] || [kj, kn, ma];
      if (F.nigOn(s)) { L = [kn, kt, ku, kn, kj, ma]; L = L.slice(b.n % 6).concat(L.slice(0, b.n % 6)); }   // にがてを先に：1日12問なら、ひらがな4・ことば2・九九2・漢字2・計算2
      for (var i = 0; i < L.length; i++) { var r = L[i](); if (r) return r; } return null;
    };
    // 出した復習を数える。nw＝新しい漢字だった
    F.did = function (s, day, t, nw) { var o = F.box(s, day); if (C.mzAdd) C.mzAdd(s, true); o.n++; o.last = t; if (t === 'ma') o.m++; if (nw) { if (t === 'kt' || t === 'ku') o[t] = (o[t] || 0) + 1; else o.nw++; } };

    // ---- シートに出す物 ---- { kj: [{ g 学年, l: [{ k, b, now 今日 進んだ }] }], kn: [...], ma: [{ k, n 名前, b, l, now }], 数 }
    F.sheet = function (s, J, KW, day) {
      var K = s.hero.kan || {}, H = s.hero.kana || {}, t = no(day), M = s.ms || {}, D = dasu(), g = C.kGrade(s), one = function (P, k) { var p = P[k]; return { k: k, b: p ? p.b : -1, now: !!p && p.b > 0 && p.up === t, m: p && p.m || 0 }; }, gs = {}; Object.keys(J).forEach(function (k) { if (J[k].g === g || K[k]) (gs[J[k].g] = gs[J[k].g] || []).push(one(K, k)); });
      var kn = C.kanaOn(s) || Object.keys(H).length ? F.kanaAll(KW).map(function (k) { return one(H, k); }) : [], ma = D ? Object.keys(D.T).filter(function (k) { return M[k]; }).map(function (k) { return { k: k, n: D.T[k].n, b: M[k].b, l: M[k].l, now: M[k].b > 0 && M[k].up === t }; }) : [];
      var all = Object.keys(gs).reduce(function (a, x) { return a.concat(gs[x]); }, []), n = function (l, f) { return l.filter(f).length; }, top = function (x) { return x.b >= F.DONE; };
      // 1回目に まちがえた物（ひらがな・ことば・九九）。まちがいの多い順
      var N = s.nig || {}, nig = kn.filter(function (x) { return x.m; }).map(function (x) { return { ty: 'kn', n: x.k, b: x.b, m: x.m }; }).concat(Object.keys(N).filter(function (k) { return N[k].m; }).map(function (k) { return { ty: /^kk/.test(k) ? 'kt' : 'ku', n: N[k].t, b: N[k].b, m: N[k].m }; })).sort(function (a, b) { return b.m - a.m; });
      return { nig: nig, day: day, g: g, kj: Object.keys(gs).sort().map(function (x) { return { g: +x, l: gs[x], of: C.kanjiCount(J, +x), top: n(gs[x], top) }; }), kn: kn, ma: ma, kjTop: n(all, top), kjGo: n(all, function (x) { return x.b >= 0 && x.b < F.DONE; }), knTop: n(kn, top), maTop: n(ma, top), now: all.concat(kn).filter(function (x) { return x.now && x.b === F.DONE; }).map(function (x) { return x.k; }),
        // にがて＝最近の問題（5問以上）で、1回目の正解が7割より少ない種類。続けて出す目安
        weak: ma.filter(function (x) { return x.l.length >= 5 && x.l.reduce(function (a, b) { return a + b; }, 0) / x.l.length < 0.7; }).map(function (x) { return x.n; }) };
    };
    return F;
  }
  var X = { make: make, ripe: ripe, up: up, down: down, keep: keep, no: no, seen: seen, yowa: yowa };
  if (node) module.exports = X; else root.Fuku = X;
})(typeof window === 'undefined' ? globalThis : window);
