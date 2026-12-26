// 学習とレベル・ボスの扉・とっくん の決まりだけを計算する部品（画面・音・保存には触らない）。数字は rules.json の learn・boss・level。
// g（1人分の記録。保存に足すもの）：lv・exp・bank（たまっている経験値）・won（勝ったボスの数＝いまの章）・step ごとの記録 st・問題ごとの記録 seen・miss（まちがえた問題）・train（ボスごとの とっくんの回数）
(function (root) {
  'use strict';
  function make(R, G) {
    var L = R.learn, T = {}, N = L.steps.length;
    T.create = function () { return { lv: 1, exp: 0, bank: 0, won: 0, now: 1, bad: 0, st: {}, seen: {}, miss: [], train: 0, hot: [], pv: 2 }; };
    T.top = function (g) { return Math.min(N, g.won + 1); };                               // いま習っている段（1〜10）
    T.cap = function (g) { return Math.min(R.level.max, T.top(g) * L.lvPerStep); };         // いまのレベルの上限
    function S(g, k) { return g.st[k] || (g.st[k] = { n: 0, last: [], first: [], other: 0, days: [] }); }
    function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
    // 身についたか：最後の10問で8問以上 1回目で合い、別の日にも3問合っている。はじめの10問で9問合った子は、別の日を待たない
    T.mastered = function (g, k) { var s = S(g, k), m = L.master; return (s.first.length >= m.fast.first && sum(s.first) >= m.fast.ok) || (s.last.length >= m.last && sum(s.last) >= m.ok && s.other >= m.otherDay); };
    T.why = function (g) { var s = S(g, T.top(g)), m = L.master; return T.mastered(g, T.top(g)) ? '' : s.last.length < m.last || sum(s.last) < m.ok ? 'more' : 'tomorrow'; };   // 画面の案内：もう少し解く／続きは あした
    // 出す段：いつもは今の段、4問に1問は前の段の おさらい。2問つづけてまちがえたら1つ下の段を出し、合ったら今の段へ戻る
    T.pick = function (g, rand) { var top = T.top(g); g.now = Math.min(g.now, top); if (g.now < top) return g.now; return top > 1 && rand() < L.review ? 1 + Math.floor(rand() * (top - 1)) : top; };
    // 1問終わった。a = { step, k:問題の名前, right:1回目で合った, eased:「やさしく する」を押した, day:'2026-12-25', quit:まちがえたまま やめた（経験値なし） }。入った経験値を返す（戦いに負けても入る）
    T.answer = function (g, a) {
      var top = T.top(g), s = S(g, a.step), good = a.right && !a.eased, q = g.seen[a.k], other = !!q && q.d !== a.day;
      if (!q || q.d !== a.day) q = g.seen[a.k] = { d: a.day, n: 0 }; q.n++;
      s.n++; s.last.push(good ? 1 : 0); if (s.last.length > L.master.last) s.last.shift(); if (s.first.length < L.master.fast.first) s.first.push(good ? 1 : 0);
      if (s.days.indexOf(a.day) < 0) { s.days.push(a.day); if (s.days.length > 5) s.days.shift(); } if (good && s.days.length > 1) s.other++;
      var i = g.miss.indexOf(a.step + '|' + a.k); if (!good && i < 0) { g.miss.push(a.step + '|' + a.k); if (g.miss.length > 20) g.miss.shift(); } if (good && other && i >= 0) g.miss.splice(i, 1);
      if (good) { g.bad = 0; g.now = top; } else if (++g.bad >= L.down) { g.bad = 0; g.now = Math.max(1, a.step - 1); }
      g.hot.push(good ? 1 : 0); if (g.hot.length > L.hot.last) g.hot.shift(); var hot = g.hot.length >= L.hot.last && sum(g.hot) >= L.hot.ok;
      var e = L.exp * (a.right ? 1 : L.fixed); if (a.eased) e *= L.easy; else if (a.step < top && !other) e *= L.easy;     // かんたんな段は、別の日の おさらいのときだけ 全部入る
      if (q.n > L.sameDayFull) e *= L.sameDayRate; if (hot && a.step === top) e *= L.hot.rate; e = a.quit ? 0 : Math.round(e); T.gain(g, e); return e;
    };
    // 経験値をレベルにする。上限のレベルは、今の段が身についたときだけ上がる。入りきらない分は bank にためて、次の章で入る（むだにならない）
    T.gain = function (g, e) {
      g.bank += e; var cap = T.cap(g);
      while (g.lv < cap) { var n = G.need(R, g.lv) - g.exp; if (g.bank < n) { g.exp += g.bank; g.bank = 0; break; } if (g.lv === cap - 1 && !T.mastered(g, T.top(g))) break; g.bank -= n; g.exp = 0; g.lv++; }
      return g.lv;
    };
    T.keep = function (g) { return Math.min(g.bank, G.need(R, g.lv) * 3); };                  // 次の章へ持ちこすのは3レベル分まで（一気に上がりすぎないように）
    T.door = function (g) { return g.won < N && g.lv >= T.cap(g); };                         // ボスの扉が開いているか
    // ---- ボス＝テスト ----
    T.bossStart = function (g, B) { B.enemy.boss = true; var d = Math.min(R.boss.train.maxDown, g.train * R.boss.train.hpDown); B.enemy.hp = Math.round(B.enemy.hp * (1 - d)); B.lamp = { ok: 0, asked: 0, need: R.boss.need, max: R.boss.max }; return B; };
    T.bossSteps = function (g, rand) { var top = T.top(g), a = []; for (var i = 0; i < R.boss.max; i++) a.push(top > 1 && i % 3 === 2 ? 1 + Math.floor(rand() * (top - 1)) : top); return a; };   // 12問の段（3問に1問は前の段）
    T.bossAnswer = function (B, right) { B.lamp.asked++; if (right && B.lamp.asked <= B.lamp.max) B.lamp.ok = Math.min(B.lamp.need, B.lamp.ok + 1); return B.lamp; };   // ボスでは「やさしく する」は出さない
    // ---- 合体のゲージ（戦いをまたいで残る。g.fuse が無い 前の記録は 0 から） ----
    T.fuseAdd = function (g, a) { var F = R.fuse; if (!a.quit) g.fuse = Math.min(F.need, (g.fuse || 0) + (a.right && !a.eased ? F.right : F.fixed)); return g.fuse || 0; };   // 1問終わるごと。まちがえても へらない
    T.fuseReady = function (g) { return (g.fuse || 0) >= R.fuse.need; };
    T.fuseUse = function (g) { g.fuse = 0; };                                                 // 合体したとき
    // ---- たまご（問題を解くと 新しい仲間が かえる。運では決めない） ----
    // g.egg = { all:解いた数, wait:まっている たまご, rev:おさらいの数, day:さいごに おさらいで もらった日, id:いま あたためている子, n:あたためた数 }
    function E(g) { return g.egg || (g.egg = { all: 0, wait: 0, rev: 0, day: '', id: '', n: 0 }); }
    T.eggLeft = function (g, own) { var e = E(g); return R.egg.list.filter(function (x) { return own.indexOf(x.id) < 0 && x.id !== e.id; }).length - e.wait; };   // まだ会っていない子の数（まっている たまごの分は引く）
    T.eggGet = function (g, own) { var e = E(g); if (e.wait >= R.egg.hold || T.eggLeft(g, own) <= 0) return false; e.wait++; return true; };
    // 1問終わるごとに、T.answer の「前」に呼ぶ。返す物 { found:'first'|'review'|'', hatch:かえった子のid|'' }
    T.eggStep = function (g, a, own) {
      var e = E(g), o = { found: '', hatch: '' }; if (a.quit) return o; var s = S(g, a.step), q = g.seen[a.k];
      if (e.id) { if (++e.n >= R.egg.hatch) { o.hatch = e.id; e.id = ''; e.n = 0; own = own.concat(o.hatch); } }
      if (++e.all === R.egg.first && T.eggGet(g, own)) o.found = 'first';
      if ((q && q.d !== a.day) || (a.step < T.top(g) && s.days.some(function (d) { return d !== a.day; }))) e.rev++;      // おさらい＝前の日に見た問題か、前の日に習った 前の段
      if (e.rev >= R.egg.review && e.day !== a.day && T.eggGet(g, own)) { e.rev = 0; e.day = a.day; o.found = o.found || 'review'; } e.rev = Math.min(e.rev, R.egg.review);
      return o;
    };
    // まっている たまごから 1つ えらぶ：属性のちがう 2つまで。まだ少ない属性の子が先
    T.eggChoice = function (g, own) {
      var e = E(g), c = {}, o = []; if (!e.wait || e.id) return o; R.egg.list.forEach(function (x) { if (own.indexOf(x.id) >= 0) c[x.type] = (c[x.type] || 0) + 1; });
      R.egg.list.filter(function (x) { return own.indexOf(x.id) < 0; }).map(function (x, i) { return [c[x.type] || 0, i, x]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).forEach(function (z) { if (o.length < 2 && !(o[0] && o[0].type === z[2].type)) o.push(z[2]); }); return o;
    };
    T.eggWarm = function (g, id) { var e = E(g); if (!e.wait || e.id) return false; e.wait--; e.id = id; e.n = 0; return true; };
    // ---- 進化（2回。いっしょに解いた数と日数。レベルは主人公と同じなので、レベルでは決めない） ----
    // g.pal[id] = { n:いっしょに解いた数, d:日数, last:さいごの日, st:いまの姿 1〜3 }
    function evoOk(p, i) { var v = R.egg.evolve[i]; return !!v && p.n >= v.n && p.d >= v.days; }
    T.stage = function (g, id) { var p = (g.pal || {})[id]; return p && p.st || 1; };
    T.palStep = function (g, id, a) {                                                         // true＝いま 進化した（1回に1段だけ。新しい姿は T.stage）
      if (a.quit) return false; var P = g.pal || (g.pal = {}), p = P[id] || (P[id] = { n: 0, d: 0, last: '' }); p.st = T.stage(g, id); p.n++; if (p.last !== a.day) { p.last = a.day; p.d++; }
      if (!evoOk(p, p.st - 1)) return false; p.st++; return true;
    };
    T.fuseKid = function (g, id) { return T.stage(g, id) >= R.fuse.from; };                   // 合体できる姿か
    // 進化が1回だった版の記録を1度だけ直す（g.pv が目印）。kids＝その子が持っている たまごの子の id。もう かえっている子は2の姿、前の決まり（50問・2日）で進化していた子は3の姿
    T.palFix = function (g, kids) {
      if (g.pv >= 2) return false; var P = g.pal || (g.pal = {}); g.pv = 2;
      kids.forEach(function (id) { var p = P[id] || (P[id] = { n: 0, d: 0, last: '' }); p.st = p.n >= 50 && p.d >= 2 ? 3 : 2; }); return true;
    };
    T.evoStat = function (g, id) { var st = T.stage(g, id); return st < 2 ? 0 : 1 + (R.egg.evolve[st - 2].rate - 1) / R.stageBonus; };   // G.stats の opt.stage に そのまま渡す値
    T.trained = function (g) { g.train++; };                                                  // まちがえた問題の とっくん（5問）を1回やり終えた
    T.bossWon = function (g) { g.bank = T.keep(g); g.won++; g.train = 0; g.now = T.top(g); g.bad = 0; T.gain(g, 0); };
    T.foeLv = function (g, i) { return Math.min(R.level.max, g.won * L.lvPerStep + R.foe.lvIn[i]); };   // 章の i 番目（0〜3＝ふつう、4＝ボス）の相手のレベル
    // ---- わざ ----
    // extra＝その子だけの わざ（合成した子は うしろの子の わざ、レベルが上がると 前の子の わざも）
    T.known = function (lv, who, extra) { return R.moves.filter(function (m) { return m.id !== 'tap' && (m.lv || 1) <= lv && m.who === who[0] || who[1] && m.who === who[1] && (m.lv || 1) <= lv; }).concat((extra || []).filter(function (m) { return m.lv <= lv; })); };
    T.newMoves = function (lv0, lv1, who, extra) { return T.known(lv1, who, extra).filter(function (m) { return (m.lv || 1) > lv0; }); };
    // おすすめの組（おまかせ）：回復1つ＋キラの数がちがう 強い技を3つ。基本の技（キラ0）は枠に数えない
    T.best = function (list) {
      var o = [], heal = list.filter(function (m) { return m.heal; }).pop(), by = {}; list.forEach(function (m) { if (m.pow && m.cost && (!by[m.cost] || by[m.cost].pow <= m.pow)) by[m.cost] = m; });
      Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.lv - a.lv; }).slice(0, heal ? R.slots - 1 : R.slots).forEach(function (m) { o.push(m); }); if (heal) o.push(heal); return o;
    };
    return T;
  }
  if (typeof module !== 'undefined') module.exports = { make: make }; else root.GameGrow = { make: make };
})(this);
