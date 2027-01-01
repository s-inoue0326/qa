// 学習とレベル・ボスの扉・とっくん の決まりだけを計算する部品（画面・音・保存には触らない）。数字は rules.json の learn・boss・level。
// g（1人分の記録。保存に足すもの）：lv・exp・bank（たまっている経験値）・won（勝ったボスの数＝いまの章）・step ごとの記録 st・問題ごとの記録 seen・miss（まちがえた問題）・train（ボスごとの とっくんの回数）
(function (root) {
  'use strict';
  function make(R, G) {
    var L = R.learn, T = {}, N = 10, NA = T.nao = (typeof module !== 'undefined' ? require('./naoshi.js') : root.Naoshi).make(L);                                             // 1学年＝10段＝10章（ボス10体）
    T.create = function () { return { lv: 1, exp: 0, bank: 0, won: 0, now: 1, bad: 0, run: 0, st: {}, seen: {}, miss: [], train: 0, hot: [], gr: {}, nd: 1, pv: 2, ps: 1 }; };
    // 段の番号は quiz.js の SETS の番号。学年ごとの並びは rules.json の learn.grades。1年→4年と つながった1本の道として使い、g.grade（学年）と g.from（その学年の何段目から）の所から 1章に1段ずつ進む
    // g.base＝学年を決めた時に もう勝っていたボスの数。途中で変えても、レベルと章はそのまま、段だけが新しい所から始まる。g.grade が無い前の記録は 0（1〜10 の並び）のまま
    var ROAD = Object.keys(L.grades).filter(function (k) { return k !== '0'; }).sort().reduce(function (a, k) { return a.concat(L.grades[k]); }, []);
    function road(g) { return g.grade ? ROAD : L.grades[0]; }
    function start(g) { return g.grade ? ROAD.indexOf(L.grades[g.grade][(g.from || 1) - 1]) : 0; }
    function idx(g) { return Math.min(N, g.won + 1); }                                      // いまの章（1〜10）
    // g.adv＝ボスを待たずに進んだ段の数（身についたら、すぐ次の段へ。レベルとボスの順番は変わらない）。g.pass＝この章で1つでも段が身についた印（勝ったボスの数）
    function at(g) {                                                                        // 道の上の いまの場所
      var l = road(g), s = start(g), n = s + Math.min(g.won, N - 1) - (g.grade ? Math.min(g.base || 0, N - 1) : 0) + (g.adv || 0);
      if (g.grade && g.won >= N) while (n < l.length - 1 && T.mastered(g, l[n])) n++;        // ボスを全部たおした後は、身につくたびに次の段へ
      return Math.min(l.length - 1, n);
    }
    function before(g, step) { var i = road(g).indexOf(step); return i < 0 || i < at(g); }   // いまより前の段か
    T.list = function (g) { return road(g).slice(start(g), at(g) + 1); };                     // 始めた段から いまの段まで
    // おうちの人の画面で えらぶ：学年 1〜4 と、その学年の何段目から（1〜10）。同じ所を もう一度えらんだ時は何も変えない
    T.setGrade = function (g, gr, from) { from = Math.max(1, Math.min(L.grades[gr].length, from || 1)); if (g.grade === gr && (g.from || 1) === from) return; g.grade = gr; g.from = from; g.base = Math.min(g.won, N); g.adv = 0; delete g.pass; delete g.up; g.now = T.top(g); g.bad = g.run = 0; };
    T.top = function (g) { return road(g)[at(g)]; };                                       // いま習っている段の番号
    T.cap = function (g) { return g.won < N ? idx(g) * L.lvPerStep : Math.min(R.level.max, (g.won - N + 2) * 100); };         // いまのレベルの上限。10体のボスの後は、レベル200・300…900・999で、強くなったボス（おさらいのテスト）
    var LAST = T.last = N + Math.ceil((R.level.max - 100) / 100);                                    // ぜんぶのボスに勝った数（19）
    function S(g, k) { return g.st[k] || (g.st[k] = { n: 0, last: [], first: [], other: 0, days: [] }); }
    function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
    // 身についたか：最後の10問で8問以上 1回目で合い、別の日にも3問合っている。はじめの10問で9問合った子は、別の日を待たない
    T.mastered = function (g, k) { var s = S(g, k), m = L.master; return (s.first.length >= m.fast.first && sum(s.first) >= m.fast.ok) || (s.last.length >= m.last && sum(s.last) >= m.ok && s.other >= m.otherDay); };
    T.passed = function (g) { return g.won >= LAST || g.pass === g.won || T.mastered(g, T.top(g)); };             // ボスの扉を開ける条件：この章で、段が1つ身についた
    // 身についた段から次へ。はじめの10問で9問合った子は すぐに、そうでなければ1日に1段まで（たまたま合っただけで進みすぎないように）。ボスを全部たおした後は at() が進める
    function forward(g, day) { var t = T.top(g); while (g.won < N && at(g) < road(g).length - 1 && T.mastered(g, T.top(g))) { if (!quick(g, T.top(g))) { if (g.fd === day) { g.pass = g.won; break; } g.fd = day; } g.adv = (g.adv || 0) + 1; g.pass = g.won; } if (g.now === t && T.top(g) !== t) { g.now = T.top(g); g.run = 0; g.up = { from: t, n: 2 }; } }
    function quick(g, k) { var f = S(g, k).first, m = L.master.fast; return f.length >= m.first && sum(f) >= m.ok; }
    // 今の段がだいたい合っていて、次へ進む日を待っているだけか。この間は、次の段も混ぜる（同じ段だけを くり返さない）
    T.waiting = function (g) { var t = T.top(g), l = S(g, t).last, m = L.master; return l.length >= m.last && sum(l) >= m.ok; };
    T.next = function (g) { return road(g)[at(g) + 1] || 0; };
    T.why = function (g) { var s = S(g, T.top(g)), m = L.master; return T.passed(g) ? '' : s.last.length < m.last || sum(s.last) < m.ok ? 'more' : 'tomorrow'; };   // 画面の案内：もう少し解く／続きは あした
    // 出す段：身につくまでは 4問に1問が前の段の おさらい、身についたあとは半分が おさらい。2問つづけてまちがえたら1つ下の段を出し、合ったら今の段へ戻る
    T.past = function (g) { var l = road(g), i = at(g); return l.slice(Math.max(0, i - L.back), i).concat(g.grade ? L.extra.filter(function (x) { return l.indexOf(x.after) < i; }).map(function (x) { return x.step; }).slice(-2) : []); };   // 近い所から L.back 段（始めた所より前の段も「習ったもの」として入る）＋単位・文章題など
    // 苦手さがしで調べる段：始めた所の少し前から、いまの段の手前まで全部（T.past は近い所だけなので、進むと外れてしまう）
    T.seenAll = function (g) { var l = road(g), p = T.past(g); return l.slice(Math.max(0, start(g) - L.back), at(g)).filter(function (k) { return p.indexOf(k) < 0; }).concat(p); };
    // day＝今日。g.skip＝{ 段: 日 }＝その日は出さない段（?v=65 までの「やさしくする」ボタンの記録。ボタンは本人の依頼でなくした）。いまの段の時は、もとになる段を出す
    T.skip = function (g, k, day) { return !!day && !!g.skip && g.skip[k] === day; };
    // 出す段は g.now（続けて外れたら下、続けて合ったら上。naoshi.js の flow）。4問に1問は、それより前の段のおさらい。段が上がった直後は、できている前の段を2問はさむ
    // 今日の問題を出し切った時の差しかえ・別の日の出し直しで、出してよい段（いま出している段まで。上がった直後と、はじめの問題では出し直さない）
    T.within = function (g, k) { var l = road(g), i = l.indexOf(k), n = l.indexOf(g.now); return i < 0 ? g.now === T.top(g) : i <= n; };
    T.steady = function (g, k) { return k === g.now && !g.up; };
    // いま出している段の番号（おさらいを混ぜない。乱数も記録も変えない）。下がっている間は下がった先の段、上がった直後は まだ前の段
    T.nowStep = function (g) { if (g.up && g.up.n > 0) return g.up.from; var i = road(g).indexOf(g.now); return i < 0 || i > at(g) ? T.top(g) : g.now; };
    T.pick = function (g, rand, day) {
      fixNow(g); var top = T.top(g), l = road(g);
      if (g.up && g.up.n > 0) return free(g, g.up.from, day);
      var i = l.indexOf(g.now), p = T.past(g).filter(function (k) { var j = l.indexOf(k); return !T.skip(g, k, day) && (j < 0 ? i >= at(g) : j < i); });
      if (!p.length || rand() >= L.review) return free(g, i < 0 ? top : g.now, day);
      var w = g.wk ? T.seenAll(g).filter(function (k) { return g.wk[k] < day && l.indexOf(k) < i && !T.skip(g, k, day) && !T.mastered(g, k); }) : []; if (w.length && rand() < L.sagashi.mix) p = w;   // 苦手さがし（sagashi.js）で苦手と分かった段を、おさらいで先に
      return p[Math.floor(rand() * p.length)];
    };
    // 開いてすぐの問題：必ずできる段（前の段で、最近10問のうち8割合っている物。無ければ、もとになる段）
    T.easy = function (g, day) { var top = T.top(g), l = T.past(g).filter(function (k) { if (T.skip(g, k, day)) return false; var z = S(g, k).last; return z.length > 4 && sum(z) >= z.length * 0.8; }); return l.length ? l[l.length - 1] : free(g, lower(g, top), day); };
    function free(g, k, day) { for (var i = 0; i < 9 && T.skip(g, k, day) && lower(g, k) !== k; i++) k = lower(g, k); return k; }   // その日は出さない段なら、そのもとになる段へ
    function lower(g, step) { return L.easier[step] || step; }   // もとになる力の段（rules.json の learn.easier）
    // 段の上げ下げ。どちらも道の上で1つずつ（もとになる段 L.easier は遠い事があり、一度に下がりすぎるので使わない）。上は、いまの段より下では身についた段をとばす。いまの段で続いたら、いまの段そのものを1つ進める（g.adv）
    function fixNow(g) { var i = road(g).indexOf(g.now); if (i < 0 || i > at(g)) g.now = T.top(g); }
    function flow(g, a, good) {
      fixNow(g); var top = T.top(g), l = road(g); if (g.up && g.up.n > 0) { g.up.n--; if (good) return; }   // 上がった直後にはさむ問題
      var u = g.up, nw = u && a.step === g.now, r = NA.flow(g, good, a, nw); if (nw && good && (u.ok = (u.ok || 0) + 1) > 1) { if (u.adv) g.pass = g.won; delete g.up; } if (!r) return;
      if (r < 0) { if (u) { if (u.adv) g.adv -= u.adv; g.now = u.from; delete g.up; } else g.now = l[Math.max(0, l.indexOf(g.now) - 1)]; return; }
      var i = l.indexOf(g.now), from = g.now; if (from === top) { if (i >= l.length - 1) return; var c = 0; do { g.adv = (g.adv || 0) + 1; c++; } while (at(g) === i && c < l.length); g.now = T.top(g); g.up = { from: from, n: 2, adv: c }; return; }
      do i++; while (i < at(g) && T.mastered(g, l[i])); g.now = l[i]; g.up = { from: from, n: 2 };
    }
    // 1問終わった。a = { step, k:問題の名前, right:1回目で合った, eased:「やさしくする」を押した（?v=65 までの記録だけ）, hint:答える前に見たヒントの段（0〜3）, day:'2026-12-25', quit:まちがえたまま やめた（経験値なし）, hasty:読めないほど早い まちがい（段は下げない。身についたかの10問には まちがいとして入れる）, noexp:経験値なし }。入った経験値を返す（戦いに負けても入る）
    T.answer = function (g, a) {
      var ms = g.won >= N && T.mastered(g, a.step), s = S(g, a.step), top = T.top(g), good = a.right && !a.eased && !a.hint, q = g.seen[a.k], other = !!q && q.d !== a.day;
      if (!q || q.d !== a.day) q = g.seen[a.k] = { d: a.day, n: 0 }; q.n++;
      s.n++; if (a.same) s.sm = (s.sm || 0) + 1; else { s.last.push(good ? 1 : 0); if (s.last.length > L.master.last) s.last.shift(); if (s.first.length < L.master.fast.first) s.first.push(good ? 1 : 0); }   // same＝特訓で同じ問題をもう一度。答えを覚えただけかもしれないので「身についた」には数えない
      if (s.days.indexOf(a.day) < 0) { s.days.push(a.day); if (s.days.length > 5) s.days.shift(); } if (good && !a.same && s.days.length > 1) s.other++;
      var helped = a.right && !a.eased && a.hint > 0 && a.hint < 3;   // ①②だけ見て、1回で合った：身についたとは数えないが、まちがいにもしない（特訓に入れない・段も下げない）
      var i = g.miss.indexOf(a.step + '|' + a.k); if (!good && !helped && !a.probe && i < 0) { g.miss.push(a.step + '|' + a.k); if (g.miss.length > 20) g.miss.shift(); } if (good && other && i >= 0) g.miss.splice(i, 1);
      if (!a.same && !helped && !a.boss && !(g.wk && g.wk[a.step] && a.step !== g.now)) flow(g, a, good);   // 苦手と分かって多めに出しているおさらいも、上げ下げには数えない（外れて当たり前なので）
        // same＝特訓の同じ問題。ヒントを見て合った物も、続いた数には入れない
      g.hot.push(good ? 1 : 0); if (g.hot.length > L.hot.last) g.hot.shift(); var hot = g.hot.length >= L.hot.last && sum(g.hot) >= L.hot.ok;
      var e = L.exp * (a.right ? 1 : L.fixed); if (a.hint && a.right) e *= L.hint || 0.7;   // ヒントを見て合った：まちがえて直した（fixed）より多く、自力より少ない
      if (a.eased) e *= L.easy; else if (before(g, a.step) && !other && s.days.length < 2) e *= L.easy;     // 前の段は、別の日の おさらいのときだけ 全部入る（その日に習ったばかりの段を くり返しても 3割）
      if (q.n > L.sameDayFull) e *= L.sameDayRate; if (hot && a.step === top) e *= L.hot.rate; e = a.quit || a.noexp ? 0 : Math.round(e); if (g.won >= N && !ms && T.mastered(g, a.step)) g.pass = g.won; forward(g, a.day); T.gain(g, e); return e;
    };
    // 経験値をレベルにする。上限のレベルは、今の段が身についたときだけ上がる。入りきらない分は bank にためて、次の章で入る（むだにならない）
    // g.lim＝きょうだいの今のレベル（中継から届く数字。enkaku.js）。ここまで来たら、並んだまま追い越さない。レベルは下げない。その間の経験値は g.over（1レベル分たまるとごほうびのコイン）と g.push（強さ・頼みごと・ボスの扉。T.eff）に数える
    T.gain = function (g, e) {
      if (g.zu && e > 0) { g.zf = (g.zf || 0) + e * g.zu; var zx = Math.floor(g.zf + 1e-9); g.zf -= zx; e += zx; }   // 早く寝た日（rules.json の neru.exp）。はしたは ためて、1になったら足す
      if (T.held(g) && e > 0) { g.over = (g.over || 0) + e; e = 0; }                          // 止まっている間は、強さ・ボスも進めない（本人 2027-01-01「兄としての威厳」）。前に進んだ push は消さず、
      if (g.push && e > 0) { g.push -= Math.min(g.push, e); if (!g.push) delete g.push; }       // レベルが上がる時に使う（強さは下がらず、レベルが追いつくまで そのまま）
      g.bank += e; var cap = T.cap(g);
      while (g.lv < cap) { var n = G.need(R, g.lv) - g.exp; if (g.lim && g.lv >= g.lim && g.bank >= n) break; if (g.bank < n) { g.exp += g.bank; g.bank = 0; break; } if (g.lv === cap - 1 && !T.passed(g)) break; g.bank -= n; g.exp = 0; g.lv++; }
      return g.lv;
    };
    T.keep = function (g) { return Math.min(g.bank, G.need(R, g.lv) * 3); };                  // 次の章へ持ちこすのは3レベル分まで（一気に上がりすぎないように）
    T.held = function (g) { return !!g.lim && g.lv >= g.lim && (g.lv < T.cap(g) || T.wait(g)); };             // 追い越さないように、レベルを止めているか（章の上で、相手を待っている間も。その間の経験値は ごほうびへ）
    // push＝前の決まり（〜2026-12-31。止まっている間も、解いた分だけ強くなり物語も進む）で、レベルより先に進んだ分。今は足さない。画面のレベルは変えない
    T.eff = function (g) { var l = g.lv, cap = T.cap(g), p = g.exp + g.bank + (g.push || 0); if (!g.push) return l; while (l < cap && p >= G.need(R, l) && !(l === cap - 1 && !T.passed(g))) { p -= G.need(R, l); l++; } return l; };
    // 必要な経験値を変えた時（?v=118 までは 60＋8×レベル）に1度だけ：きょうだいの上限で止まっている子の、強さのレベルと扉がそのままになるように、ためた分（push）を新しい数え方へ直す
    T.pushFix = function (g) {
      if (g.nd) return; g.nd = 1; if (!g.push) return; var old = function (l) { return 60 + 8 * l; }, cap = T.cap(g), l = g.lv, p = (g.exp || 0) + (g.bank || 0) + g.push, v = 0;
      while (l < cap && p >= old(l) && !(l === cap - 1 && !T.passed(g))) { p -= old(l); v += G.need(R, l); l++; } g.push = Math.max(g.push, Math.ceil(v + p / old(l) * G.need(R, l)) - (g.exp || 0) - (g.bank || 0));
    };
    T.wait = function (g) { return !!g.lim && g.lim <= T.cap(g) && T.cap(g) < R.level.max; };      // 相手が まだこの章のボスに勝っていない（レベルが章の上を越えていない）間は、扉を開けない
    // 相手を3日待ったら、この章の扉だけは開ける（本人 2027-01-01「3日」。相手が遊ばない日が続くと、ずっと止まるため）。レベルは、開いた後も追い越さない。g.ake＝開けた章の上、g.mat＝{ c 章の上, d 待ち始めた日, l その時の相手のレベル, a 扉の前まで来たか }
    //   扉の前まで来ていれば、来た日から3日。まだなら（相手に並んで止まっている）、相手のレベルが動かなくなってから3日（相手が進めば自分も進めるので、数え直す）
    //   経験値は、開いた後も相手に並んでいる間は ごほうびへ（T.held は ake を見ない）。最後の999の扉も同じ
    T.matsu = function (g, n, now) {   // n＝今日（日の通し番号）、now＝相手の数字が今日届いているか（扉の手前では、届いていない数字だけでは まだ開けない。相手が進んだかもしれないため。届かないままでも、4日多く待ったら開ける＝通信が切れても、ずっとは止めない）。返す物＝開くまでの日数（待っていない時は 0）
      var c = T.cap(g), a = T.eff(g) >= c ? 1 : 0, m = g.mat, r; if (g.won >= LAST || g.ake === c || !(a && T.wait(g)) && !T.held(g)) { delete g.mat; return 0; }
      if (!m || m.c !== c || m.a !== a || !a && m.l !== g.lim || n < m.d) m = g.mat = { c: c, d: n, l: g.lim, a: a };
      r = R.level.matsu + (a || now ? 0 : 4) - (n - m.d); if (r > 0) return r; g.ake = c; delete g.mat; return 0;
    };
    T.door = function (g) { return g.won < LAST && (g.ake === T.cap(g) || T.eff(g) >= T.cap(g) && !T.wait(g)); };                         // ボスの扉が開いているか
    // ---- ボス＝テスト ----
    T.bossStart = function (g, B) { B.enemy.boss = true; var d = Math.min(R.boss.train.maxDown, g.train * R.boss.train.hpDown); B.enemy.hp = Math.round(B.enemy.hp * (1 - d)); B.lamp = { ok: 0, asked: 0, need: R.boss.need, max: R.boss.max }; return B; };
    T.bossSteps = function (g, rand) { var l = T.list(g), top = l.pop(), a = []; if (g.adv && l.length && !T.mastered(g, top)) top = l.pop();   // 始めたばかりの段は、テストに出さない
      for (var i = 0; i < R.boss.max; i++) a.push(l.length && i % 3 === 2 ? l[Math.floor(rand() * l.length)] : top); return a; };   // 12問の段（3問に1問は、この子がゲームで習った前の段）
    // ---- どこから始めるかの確かめ（1段3問。3問とも合えば上へ、そうでなければ下へ）。V = T.checkStart(学年) → V.step を3問出す → T.checkNext(V, 合った数)。V.done なら V.grade・V.from を T.setGrade へ ----
    T.checkStart = function (gr) { var V = { lo: -1, hi: ROAD.length, i: ROAD.indexOf(L.grades[gr][4]), n: 0 }; V.step = ROAD[V.i]; return V; };
    T.checkNext = function (V, right) {
      if (right >= 3) V.lo = V.i; else V.hi = V.i; V.n++;
      if (V.hi - V.lo <= 1 || V.n >= 10) { var s = ROAD[Math.min(V.lo + 1, ROAD.length - 1)]; V.done = true; Object.keys(L.grades).forEach(function (k) { if (k !== '0' && L.grades[k].indexOf(s) >= 0) { V.grade = +k; V.from = L.grades[k].indexOf(s) + 1; } }); return V; }
      V.i = V.hi === ROAD.length ? Math.min(ROAD.length - 1, V.lo + 6) : V.lo < 0 ? Math.max(0, V.hi - 6) : Math.floor((V.lo + V.hi) / 2); V.step = ROAD[V.i]; return V;
    };
    T.bossAnswer = function (B, right) { B.lamp.asked++; if (right && B.lamp.asked <= B.lamp.max) B.lamp.ok = Math.min(B.lamp.need, B.lamp.ok + 1); return B.lamp; };
    // ---- 合体のゲージ（戦いをまたいで残る。g.fuse が無い 前の記録は 0 から） ----
    T.fuseAdd = function (g, a) { var F = R.fuse; if (!a.quit && !a.noexp) g.fuse = Math.min(F.need, (g.fuse || 0) + (a.right && !a.eased ? F.right : F.fixed)); return g.fuse || 0; };   // 1問終わるごと。まちがえても へらない
    // ---- 解いた内容で変わる、主人公の のび（rules.json の sodachi） ---- g.gr[能力]＝数。へらない。のび＝max × 数÷(数＋half)
    T.sodate = function (g, k, n) { var r = g.gr || (g.gr = {}); r[k] = (r[k] || 0) + (n || 1); };
    T.sodachi = function (g) { var D = R.sodachi, o = {}; if (D && g.gr) Object.keys(D.by).forEach(function (k) { var n = g.gr[k] || 0; o[k] = 1 + D.max * n / (n + D.by[k].half); }); return o; };
    T.fuseReady = function (g) { return (g.fuse || 0) >= R.fuse.need; };
    T.fuseUse = function (g) { g.fuse = 0; };                                                 // 合体したとき
    // ---- たまご（問題を解くと 新しい仲間が かえる。運は無い） ----
    // g.egg = { all:解いた数, wait:まっている たまご, rev:おさらいの数, day:さいごに おさらいで もらった日, q:次に落ちるまでに たまった問題, dd・dn:落とした日と その日の数, id:いま あたためている子, n:あたためた数 }
    function E(g) { return g.egg || (g.egg = { all: 0, wait: 0, rev: 0, day: '', id: '', n: 0 }); }
    T.eggLeft = function (g, own) { var e = E(g); return R.egg.list.filter(function (x) { return !x.legend && !x.gift && own.indexOf(x.id) < 0 && x.id !== e.id; }).length - e.wait - (e.yo || []).length; };   // まだ会っていない子の数（まっている たまごの分は引く）
    T.eggGet = function (g, own) { var e = E(g); if (e.wait >= R.egg.hold || T.eggLeft(g, own) <= 0) return false; e.wait++; return true; };
    // 敵が落とす たまご：取り組んだ問題 e.q が決まった数たまると、次に敵を倒した時に必ず1つ（本人 12-30：小2の子が苦戦している・きょうだいの差を出しすぎない・0個を長く続けない）。運と1日の上限は無い。
    // small＝5・6さい まで（合った問題だけ数える。早さを見ないので、でたらめ押しを分けられない）。小学生は、考えてまちがえた・ヒントを使った問題も数え、早すぎる まちがい（hasty）だけ数えない
    // e.q は日をまたいで残る（8つ分まで）。e.dd・e.dn＝今日の日と、今日出た数
    function K(small) { return R.egg.drop[small ? 'small' : 'norm']; }
    function eggDay(e, day) { if (e.dd !== day) { e.dd = day; e.dn = 0; delete e.h; } if (e.q == null) { e.q = Math.min(10, (e.dw || 0) * 3); delete e.dw; } return e; }   // 前の版の「出なかった回数」dw は、少しだけ数に移す
    // 何問ごとに出るか。毎回同じにせず、前後に少しずらす（日と何個目かで決まるので、開き直しても変わらない。平らにすると元の数）
    function need(day, small, dn) { var k = K(small), f = dn < k.first, y = R.egg.drop.yure[f ? 0 : 1], s = String(day) + '#' + dn, h = 7, i; for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000003; return (f ? k.a : k.b) + (y ? h % (2 * y + 1) - y : 0); }
    T.eggNeed = function (g, day, small) { return need(day, small, eggDay(E(g), day).dn); };
    T.eggMax = function (g, day, small) { for (var dn = eggDay(E(g), day).dn, i = 0, n = 0; i < 8; i++) n += need(day, small, dn + i); return n; };   // ためておけるのは、次の8つ分まで
    T.eggAsk = function (g, day, r, small) { 
      if (r.quit || r.probe || r.same) return; var n = T.eggMax(g, day, small), e = E(g);
      if (small) { if (!r.right) return; } else if (!r.right && r.hasty) { e.h = Math.min(3, (e.h || 0) + 1); return; } else if (r.right && r.early && e.h) { e.h--; return; } else if (!r.early) delete e.h;   // e.h＝早すぎる まちがいの数。その数だけ、次の早い正解（でたらめ押しの まぐれ）を数えない。ゆっくり解けば すぐ0に戻る
      e.nw = (e.nw || 0) + 1; e.q = Math.max(e.q, Math.min(n, e.q + 1));   // 前の日に多くためた分は減らさない
    };
    T.eggKind = function (g, day, small) { var e = eggDay(E(g), day), k = K(small), n = e.dn, p = k.pat; return n < p.length ? p[n] : k.rep[(n - p.length) % k.rep.length]; };
    // たまごは、いつも「戦いに勝った時」に落ちる（本人 2026-12-31）。どの敵が落とすかは見せない（「卵を持った敵としか戦わなくなる」）。
    // e.yo＝先に決まった分（はじめの10問 'first'・復習 'review'）。e.gw＝次に落ちるまでに、あと何回勝つか（続けて落ちない・紙のすぐ後に落ちない）
    T.eggYo = function (g, own, why) { var e = E(g), l = e.yo || []; if (e.wait + l.length >= R.egg.hold || T.eggLeft(g, own) <= 0) return false; (e.yo = l).push(why); e.gw = Math.max(e.gw || 0, R.egg.drop.gap); return true; };
    // 問題なしで戦える時間（紙を先に解いた分）に勝った時：勝った数で進む。早く勝っても 時間あたりは増えない（kachi.sec 秒で1つ分、1回の勝ちで top まで）。弱い敵のくり返しで増やさないため。now＝今の秒
    T.eggKachi = function (g, day, small, now, top) {
      var n = T.eggMax(g, day, small), e = E(g), K = R.egg.drop.kachi, d = e.kt ? Math.max(0, now - e.kt) / K.sec : top; e.kt = now;   // 時計が戻った時は足さない
      e.q = Math.max(e.q, Math.min(n, Math.round((e.q + Math.min(top, d)) * 100) / 100));
    };
    // 今 勝ったら落ちる物（見るだけ。何も変えない）：'k'・'t'・''
    // sec＝遊んだ秒の合計。前の たまごから aida 分 遊ぶまでは落ちない（本人 12-31「5回に1個では多すぎ」。速く戦っても増えず、きょうだいの差も広がりにくい）。その日の1つ目は待たない
    function mada(e, sec) { var a = R.egg.drop.aida; return !!a && sec != null && e.dn > 0 && e.ps != null && sec >= e.ps && sec - e.ps < a[e.dn < K().first ? 0 : 1] * 60; }
    // 先に決まった分を今 使うか。おたのしみの番（4つ目からの交互）では、予約を残して おたのしみを先に出す
    function yo(g, day, small) { var e = E(g); return !!(e.yo && e.yo.length) && e.wait < R.egg.hold && T.eggKind(g, day, small) === 'k'; }
    // free＝勝たないまま free 問 取り組んだ時（eggFree）。必要な問題の数は見ない
    T.eggMotsu = function (g, own, day, small, sec, free) {
      var n = T.eggNeed(g, day, small), e = E(g), k; if (e.gw > 0 || mada(e, sec)) return ''; if (yo(g, day, small)) return 'k'; if (!free && e.q < n) return ''; k = T.eggKind(g, day, small); if (k === 'k' && T.eggLeft(g, own) <= 0) k = 't';
      return k === 'k' && e.wait >= R.egg.drop.hold ? '' : k;
    };
    // 勝つたびに1回。たまっていれば1つ出す。返す物：'k'＝仲間がかえる たまご、't'＝おたのしみの たまご、''＝まだ。先に決まった分も、その日の数（dn）に入る
    T.eggDrop = function (g, own, day, small, sec, free) {
      var n = T.eggNeed(g, day, small), e = E(g), k; e.nw = 0; if (e.gw > 0) e.gw--; k = T.eggMotsu(g, own, day, small, sec, free); if (!k) return '';
      if (yo(g, day, small)) { e.yo.shift(); if (!e.yo.length) delete e.yo; if (!T.eggGet(g, own)) return ''; }
      else { if (k === 'k' && !T.eggGet(g, own)) return ''; e.q = Math.max(0, Math.round((e.q - n) * 100) / 100); }
      e.dn++; if (sec != null) e.ps = sec; else e.gw = R.egg.drop.gap; return k;   // 時間で空けるので、勝つ数では空けない（あまり戦わない子が もらえなくなる）
    };
    // 戦いに勝たないまま free 問 取り組んだ時は、勝たなくても出す（あまり戦わない子にも届くように）。e.nw＝さいごに勝ってから取り組んだ問題の数
    T.eggFree = function (g, own, day, small, sec) {
      var e = E(g), n = e.nw || 0, w = e.gw, k; if (!R.egg.drop.free || n < R.egg.drop.free) return '';
      e.gw = 0; k = T.eggDrop(g, own, day, small, sec, true); if (!k) { e.nw = n; e.gw = w; } return k;
    };
    // 1問終わるごとに、T.answer の「前」に呼ぶ。返す物 { found:'first'|'review'|'', hatch:かえった子のid|'' }
    T.eggStep = function (g, a, own) {
      var e = E(g), o = { found: '', hatch: '' }; if (a.quit || a.noexp) return o; var s = a.paper ? { days: [] } : S(g, a.step), q = a.paper ? a.rev && { d: '' } : g.seen[a.k];
      if (e.id) { if (++e.n >= R.egg.hatch) { o.hatch = e.id; e.id = ''; e.n = 0; own = own.concat(o.hatch); } }
      if (a.mt) { if (q && q.d !== a.day) o.rev = true; return o; }   // 先に解いた紙の丸つけは、次の たまごを予約しない（戦いの勝ちで進む）。おさらいの印（伝説の子の数）は返す
      if (++e.all === R.egg.first && T.eggYo(g, own, 'first')) o.found = 'first';
      if ((q && q.d !== a.day) || (!a.paper && before(g, a.step) && s.days.some(function (d) { return d !== a.day; }))) { e.rev++; o.rev = true; }      // おさらい＝前の日に見た問題か、前の日に習った 前の段
      if (e.rev >= R.egg.review && e.day !== a.day && T.eggYo(g, own, 'review')) { e.rev = 0; e.day = a.day; o.found = o.found || 'review'; } e.rev = Math.min(e.rev, R.egg.review);
      return o;
    };
    // まっている たまごから 1つ えらぶ：属性のちがう 2つまで。まだ少ない属性の子が先
    T.eggChoice = function (g, own) {
      var e = E(g), c = {}, o = []; if (!e.wait || e.id) return o; R.egg.list.forEach(function (x) { if (own.indexOf(x.id) >= 0) c[x.type] = (c[x.type] || 0) + 1; });
      R.egg.list.filter(function (x) { return !x.legend && !x.gift && own.indexOf(x.id) < 0; }).map(function (x, i) { return [c[x.type] || 0, i, x]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).forEach(function (z) { if (o.length < 2 && !(o[0] && o[0].type === z[2].type)) o.push(z[2]); }); return o;
    };
    T.eggWarm = function (g, id) { var e = E(g); if (!e.wait || e.id) return false; e.wait--; e.id = id; e.n = 0; return true; };
    // ---- 進化（2回。いっしょに解いた数と日数。レベルは主人公と同じなので、レベルでは決めない） ----
    // g.pal[id] = { n:育った分（いっしょに解いた数。12-31 までの分は1問＝1、今は考えた時間×倍率。T.palAdd）, d:日数, last:さいごの日, st:いまの姿 1〜3 }
    function evoOk(p, i) { var v = R.egg.evolve[i]; return !!v && p.n >= v.n && p.d >= v.days; }
    T.stage = function (g, id) { var p = (g.pal || {})[id]; return p && p.st || 1; };
    // 1問で育つ分＝考えた時間（本人 2027-01-01「考えた時間で育つ形」）×お子さんごとの倍率 a.bai（core.js の C.bai。同じ日「解いた問題数での変数も」）。sec 秒で1つ分、min〜max。秒が無い時（紙の丸つけ）は1つ分。仲間の進化だけに使い、経験値・レベル・ボスの扉には かけない
    T.palAdd = function (a) { var S = R.egg.sodachi; return (!S || !a.sec && (a.mt || a.sec == null) ? 1 : Math.min(S.max, Math.max(S.min, a.sec / S.sec))) * (a.bai > 0 ? a.bai : 1) * (a.men || 1); };
    T.palStep = function (g, id, a) {   if (a.noexp) return false;                                                         // true＝いま 進化した（1回に1段だけ。新しい姿は T.stage）
      if (a.quit) return false; var P = g.pal || (g.pal = {}), p = P[id] || (P[id] = { n: 0, d: 0, last: '' }); p.st = T.stage(g, id); p.n = Math.round((p.n + T.palAdd(a)) * 100) / 100; if (p.last !== a.day) { p.last = a.day; p.d++; }
      if (!evoOk(p, p.st - 1)) return false; p.st++; return true;
    };
    T.fuseKid = function (g, id) { return T.stage(g, id) >= R.fuse.from; };                   // 合体できる姿か
    // 進化が1回だった版の記録を1度だけ直す（g.pv が目印）。kids＝その子が持っている たまごの子の id。もう かえっている子は2の姿、前の決まり（50問・2日）で進化していた子は3の姿
    T.palFix = function (g, kids) {
      if (g.pv >= 2) return false; var P = g.pal || (g.pal = {}); g.pv = 2;
      kids.forEach(function (id) { var p = P[id] || (P[id] = { n: 0, d: 0, last: '' }); p.st = p.n >= 50 && p.d >= 2 ? 3 : 2; }); return true;
    };
    // はじめの仲間が進化しなかった版の記録を1度だけ直す（g.ps が目印）。もうレベル4から先まで遊んでいる子の仲間は、あと1問で1回目の進化。進化の場面を見られるように、姿は変えておかない
    T.petFix = function (g, pets) {
      if (g.ps) return false; var P = g.pal || (g.pal = {}), v = R.egg.evolve[0]; g.ps = 1;
      if (g.lv >= 4) pets.forEach(function (id) { if (!P[id]) P[id] = { n: v.n - 1, d: v.days - 1, last: '', st: 1 }; }); return true;
    };
    T.evoStat = function (g, id) { var st = T.stage(g, id); return st < 2 ? 0 : 1 + (R.egg.evolve[st - 2].rate - 1) / R.stageBonus; };   // G.stats の opt.stage に そのまま渡す値
    T.trained = function (g) { g.train++; };                                                  // まちがえた問題の とっくん（5問）を1回やり終えた
    T.bossWon = function (g) { delete g.ake; delete g.mat; var c = T.cap(g), p = -g.exp, i; for (i = g.lv; i < c; i++) p += G.need(R, i); g.bank = T.keep(g); if (g.push) { g.push = Math.max(0, Math.min(g.push, p - g.bank)); if (!g.push) delete g.push; }   // push は、今の章の上まで届く分だけ残す（次の扉までの問題数を、いつもと同じにする）
      if (g.adv && g.won < N - 1) g.adv--; g.won++; g.train = 0; g.now = T.top(g); g.bad = 0; T.gain(g, 0); };
    T.foeLv = function (g, i) { return g.end ? Math.min(R.level.max, g.end) : g.won * L.lvPerStep + R.foe.lvIn[i]; };   // 章の i 番目（0〜3＝ふつう、4＝ボス）の相手のレベル
    // ---- わざ ----
    // extra＝その子だけの わざ（合成した子は うしろの子の わざ、レベルが上がると 前の子の わざも）
    // 技に swap がある物（rules.json の moves、who＝子の番号）は、その子だけ、同じ属性の技 swap の代わりに同じレベルで覚える
    T.known = function (lv, who, extra) {
      var mine = who[2] ? R.moves.filter(function (m) { return m.swap && m.who === who[2]; }) : [], off = mine.map(function (m) { return m.swap; });
      return R.moves.filter(function (m) { return m.id !== 'tap' && (m.lv || 1) <= lv && (m.who === who[0] || who[1] && m.who === who[1] && off.indexOf(m.id) < 0 || mine.indexOf(m) >= 0); }).concat((extra || []).filter(function (m) { return m.lv <= lv; }));
    };
    T.newMoves = function (lv0, lv1, who, extra) { return T.known(lv1, who, extra).filter(function (m) { return (m.lv || 1) > lv0; }); };
    // おすすめの組（おまかせ）：回復（または main の付いた守りの技）1つ＋いちばん強い技・中くらい・MPの少ない技。MPのいらない基本の技は枠に数えない
    T.best = function (list) {
      var heal = list.filter(function (m) { return m.heal || m.main; }).pop(), at = list.filter(function (m) { return m.pow && m.mp; }).sort(function (a, b) { return b.pow - a.pow; }), k = heal ? R.slots - 1 : R.slots, o = [];
      if (at.length <= k) o = at.slice(); else for (var i = 0; i < k; i++) o.push(at[Math.round(i * (at.length - 1) / (k - 1))]);
      if (heal) o.push(heal); return o;
    };
    // ---- 漢字（相手の攻撃を受ける） ----
    // g.kan[字] = { b:おぼえた度合い 0〜5, due:つぎに出す日（日の番号）, n:書いた数 }。日の番号＝1970年からの日数
    function dayNo(d) { return Math.floor(Date.parse(d + 'T00:00:00Z') / 864e5); }
    // つぎに書く漢字。cur＝いまの学年の字、prev＝前の学年の字（どちらも出す順の配列）。期限が来た字 → 新しい字（fresh の割合）→ 前に書いた字
    T.kanjiPick = function (g, cur, prev, day, rand, last) {
      var K = g.kan || (g.kan = {}), t = dayNo(day), all = cur.concat(prev), ok = function (c) { return [].concat(last || []).indexOf(c) < 0; }, old = all.filter(function (c) { return K[c] && ok(c); }), due = old.filter(function (c) { return K[c].due <= t; }).sort(function (a, b) { return K[a].due - K[b].due || K[a].b - K[b].b; });
      function next() { var l = rand() < R.kanji.prev ? prev : cur, x = l.filter(function (c) { return !K[c] && ok(c); })[0]; return x || all.filter(function (c) { return !K[c] && ok(c); })[0]; }
      // 苦手な字（z が2以上。core.js の jiMark）は多めに出す。たまっている間は、新しい字をほとんど足さない
      var J0 = R.kanji.sore, sore = all.filter(function (c) { return K[c] && (K[c].z >= 2 || K[c].jz >= 2) && ok(c); }), full = sore.length >= J0.full, sd = sore.filter(function (c) { return K[c].due <= t; });
      if (sd.length && rand() < J0.rate) return sd[Math.floor(rand() * sd.length)];
      if (full && !due.length) { var more = sore.filter(function (c) { return K[c].day !== day || (K[c].k || 0) < J0.max; }); if (more.length && rand() < J0.rate) return more[Math.floor(rand() * more.length)]; }
      if (due.length && (rand() >= (full ? J0.fresh : R.kanji.fresh) || old.length >= 8 && due.length >= 8)) return due[Math.floor(rand() * Math.min(3, due.length))];
      return next() || due[0] || old[Math.floor(rand() * old.length)] || all[0];
    };
    // 1字 書き終わった。a = { c:字, q:'a'きれい|'b'書けた|'c'雑|'d'ちがう, saw:お手本を見た, day }。入った経験値を返す。お手本を見たら よくても 'c'
    T.kanjiNew = function (g, c) { return !(g.kan && g.kan[c]); };                               // はじめて書く字か。はじめての字は お手本を先に見せ、見ても「雑」にしない（予習の子が 知らない字で 損をしないため）
    T.kanjiRank = function (a, g) { return a.saw && a.q < 'c' && !(g && T.kanjiNew(g, a.c)) ? 'c' : a.q; };   // step に渡す guard。T.kanji より先に呼ぶ
    T.kanji = function (g, a) {
      var q = T.kanjiRank(a, g), K = g.kan || (g.kan = {}), t = dayNo(a.day), p = K[a.c] || (K[a.c] = { b: 0, due: t, n: 0 }), F = (typeof module !== 'undefined' ? require('./fuku.js') : root.Fuku); p.n++;
      var again = p.day === a.day; p.day = a.day; p.k = again ? (p.k || 1) + 1 : 1;                 // k＝その日に書いた回数
      // 段と間の決まりは fuku.js。aid＝下書き・手がかりを見て書けた：段はそのまま、次の日にもう一度
      if ((q === 'd' || a.saw) && p.b > 0) F.down(p, t);
      else if (q === 'd' || a.saw) { p.b = 0; p.no = t; p.due = t + (p.k < 3 ? 0 : 1); }   // はじめて・お手本を見た・ちがった字は、同じ日のうちに もう一度「思い出して書く」（1日3回まで）。その日に書けても、段は上がらない（no）
      else if (a.aid) F.seen(p, t);
      else if (F.ripe(p, R.kanji.wait, t)) F.up(p, R.kanji.wait, t); else F.keep(p, R.kanji.wait, t);      // 字の きれいさは おぼえた度合いに入れない（雑でも合っていれば すすむ）
      var e = Math.round(R.kanji.exp[q] * (again ? R.kanji.sameDay : 1)); if (!a.noexp) T.gain(g, e); return e;
    };
    return T;
  }
  if (typeof module !== 'undefined') module.exports = { make: make }; else root.GameGrow = { make: make };
})(this);
