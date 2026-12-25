// あそびの進み方だけを決める部品（画面・音・保存には触らない）。戦いの計算は engine.js、数字と名前は data/*.json。
// ブラウザでは window.GameCore、node では require。スイッチなどへ移すときは engine.js とこのファイルを書き直せば、同じ遊びになる。
(function (root) {
  'use strict';
  var TYPES = ['hi', 'ku', 'tu', 'ka', 'mi'];
  function make(R, G, A) {      // R=rules.json  G=engine.js  A=地方のデータ
    var C = {};
    function mon(id) { return G.find(R.monsters, id) || G.find(A.starters, id); }
    function nextSeed(s) { s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0; return s.seed; }
    C.TYPES = TYPES; C.mon = mon; C.nextSeed = nextSeed;

    C.newSave = function (seed) {
      return { v: 1, seed: seed >>> 0, hero: { name: 'アオ', lv: 1, exp: 0, w: 'w1', a: 'a1', kind: 'boy', wear: 'y2k', hair: 'twin5' }, friend: '', friends: [], names: {},
        beaten: {}, met: {}, bag: { hi: 0, ku: 0, tu: 0, ka: 0, mi: 0 }, clear: 0, run: {}, dig: {}, open: {}, warp: {}, pos: null, rest: null, hurt: {}, tries: {}, homes: {}, seen: {}, ended: false,
        coin: 0, pot: R.heal.start, quiz: C.newQuiz(), plan: C.newPlan(),
        opt: { mode: 'normal', slow: true, still: false, sound: true, bgm: true, auto: false }, log: [], playSec: 0 };
    };
    C.nameOf = function (s, id) { return s.names[id] || mon(id).name; };
    C.bagTotal = function (s) { return TYPES.reduce(function (n, t) { return n + s.bag[t]; }, 0); };
    C.need = function (s) { return G.need(R, s.hero.lv); };

    C.mode = function (s) { return R.mode[s.opt.mode]; };

    // ---- たたかう ----
    C.foeLv = function (n) { return 1 + A.index * 4 + Math.floor(n / 2); };
    C.unit = function (st, type) { return { s: st, hp: st.hp, type: type || null }; };
    C.heroStats = function (s) { return G.stats(R, 'hero', s.hero.lv, { w: s.hero.w, a: s.hero.a }); };
    C.friendStats = function (s, id) { return G.stats(R, 'friend', s.hero.lv, { role: mon(id).role }); };   // 仲間は主人公と同じLv（経験値がいつも同じだけ入るため）
    C.foesOf = function (s, n) {                                    // 1回目は決まった順、クリア後はくじ
      var f = A.nodes[n].foes; if (n >= s.clear || f.length < 2) return f.slice();
      var pool = R.monsters.filter(function (m) { return m.art === 'done' && m.area === A.id && 'BX'.indexOf(m.tier) < 0; }), r = G.rng(nextSeed(s));
      return f.map(function () { return pool[Math.floor(r() * pool.length)].id; });
    };
    C.startBattle = function (s, n, id, wild) {                      // wild＝歩いていて急に出会った相手
      var m = mon(id), f = mon(s.friend), e = G.stats(R, 'enemy', C.foeLv(n), { tier: m.tier, role: m.role }), h = C.unit(C.heroStats(s)), p = C.unit(C.friendStats(s, s.friend), f.type);
      var md = C.mode(s), ar = R.area[A.index]; e.hp = Math.round(e.hp * md.hp * ar); e.atk = Math.round(e.atk * md.atk * ar);
      h.hp = C.hpOf(s, 'hero'); p.hp = C.hpOf(s, s.friend); return G.newBattle(R, h, p, C.unit(e, m.type), wild ? 0 : s.tries[n] || 0);
    };
    // ---- 体力（戦いが終わっても残る）。s.hurt＝へった分だけを持つので、レベルが上がると その分だけ元気になる ----
    C.maxHp = function (s, k) { return (k === 'hero' ? C.heroStats(s) : C.friendStats(s, k)).hp; };
    C.hpOf = function (s, k) { return Math.max(1, C.maxHp(s, k) - (s.hurt[k] || 0)); };
    C.keepHp = function (s, B) { [['hero', B.hero], [s.friend, B.friend]].forEach(function (x) { var u = x[1]; s.hurt[x[0]] = u.s.hp - (u.hp > 0 ? u.hp : Math.round(u.s.hp * R.koHp)); }); };   // たおれた子は、戦いのあと少しだけ起き上がる
    C.dodgeTime = function (s, B) {                                  // よける合図 [短い長さ, 長い長さ, 合う幅]。はやさ（元気な子の平均）が相手より上なら、幅が広がる
      var t = R.timing, q = t[s.opt.mode === 'hard' ? 'hard' : s.opt.slow ? 'slow' : 'normal'], l = [B.hero, B.friend].filter(function (u) { return u.hp > 0; }), v = l.reduce(function (n, u) { return n + u.s.spd; }, 0) / l.length;
      return [q[0], q[1], Math.round(q[2] * Math.min(t.max, Math.max(t.min, 1 + (v - B.enemy.s.spd) * t.perSpd)))];
    };
    C.tired = function (s) { return ['hero', s.friend].some(function (k) { return C.hpOf(s, k) < C.maxHp(s, k) * R.tired; }); };
    C.heal = function (s) { s.hurt = {}; };
    // ---- 歩いているときに急に出会う。tile＝今のマスの文字、walked＝前の戦いから歩いた数。出会わなければ null ----
    C.meet = function (s, tile, walked, zone) {
      var p = R.meet.rate[tile] || 0; if (!p || walked < R.meet.gap) return null; var r = G.rng(nextSeed(s)); r(); if (r() >= p) return null;
      var ns = zone.nodes.filter(function (n) { return n <= s.clear; }); if (!ns.length) ns = zone.nodes.slice(0, 1); var ids = []; ns.forEach(function (n) { A.nodes[n].foes.forEach(function (id) { if (ids.indexOf(id) < 0 && R.meet.tiers.indexOf(mon(id).tier) >= 0) ids.push(id); }); });
      return { n: ns[ns.length - 1], id: ids[Math.floor(r() * ids.length)] };
    };
    C.movesOf = function (s, who) {
      var t = who === 'hero' ? null : mon(s.friend).type;
      return R.moves.filter(function (m) { return (m.lv || 1) <= s.hero.lv && (m.who === who || (t && m.who === t) || (who === 'hero' && m.id === 'tap')); });
    };
    C.kiraAfter = function (B, id) {                                // 主人公の手のあと、仲間が使えるキラ
      if (id === 'guard') return Math.min(R.kira.max, B.kira + 1); if (id === 'dodge') return B.kira;
      var m = G.find(R.moves, id); return Math.min(R.kira.max, B.kira - (m.cost || 0) + (m.gain || 0));
    };
    C.autoFriend = function (s, B, kira) {                          // おまかせ：弱っていたら回復、そうでなければ使えるいちばん強い技
      var ms = C.movesOf(s, 'friend').filter(function (m) { return (m.cost || 0) <= kira; });
      var low = [B.hero, B.friend].some(function (u) { return u.hp > 0 && u.hp < u.s.hp * 0.35; }), h = ms.filter(function (m) { return m.heal; })[0];
      if (low && h) return h.id;
      return ms.filter(function (m) { return !m.heal; }).sort(function (a, b) { return b.pow - a.pow; })[0].id;
    };
    C.copy = function (B) { return JSON.parse(JSON.stringify(B)); };
    C.step = function (B, act, seed) { if (!(B.ask > B.turn)) throw new Error('もんだいを といていない'); return G.step(R, B, act, G.rng(seed)); };

    C.win = function (s, n, id, wild, B) {                                   // 1体に勝った。もらえる物を返す
      if (B.over !== 'win' || !(B.ask > B.turn)) throw new Error('かっていない');
      var m = mon(id), T = R.tiers[m.tier], lv0 = s.hero.lv, md = C.mode(s), exp = Math.round(T.exp * (1 + C.foeLv(n) * R.level.expPerFoeLv) * md.exp), coin = Math.round(T.coin * (1 + (C.foeLv(n) - 1) * R.coinPerFoeLv) * md.coin), pot = s.pot < R.heal.max && G.rng(nextSeed(s))() < R.heal.drop * md.drop;
      G.gainExp(R, s.hero, exp); s.bag[m.type] += T.mat; s.coin += coin; if (pot) s.pot++; var first = !s.beaten[id]; s.beaten[id] = (s.beaten[id] || 0) + 1; if (!wild) delete s.tries[n];
      return { exp: exp, coin: coin, pot: pot, type: m.type, mat: T.mat, lv0: lv0, lv: s.hero.lv, first: first };
    };
    C.lose = function (s, n, wild) { var c = Math.floor(s.coin * C.mode(s).lose); s.coin -= c; if (!wild) s.tries[n] = (s.tries[n] || 0) + 1; return c; };   // へるのは コインだけ。へった数を返す
    // ---- 手番ごとの もんだい。解かないと こうげきできず、経験値もコインも増えない（C.step と C.win が確かめる） ----
    // r = { k: 問題の名前, right: 1回目で合ったか, eased: やさしくしたか, sec: かかった秒, fast: 早すぎる まちがいか }、day = 今日の日付の文字
    // むずかしさ（s.quiz.lv）は、3回つづけて1回目で合うと上がり、まちがえるか やさしくすると下がる。はじめの1問だけ、もらえるキラが変わる
    C.newQuiz = function () { return { lv: 1, run: 0, all: 0, ok: 0, sec: 0, fast: 0, seen: {}, days: {} }; };
    C.quizDay = function (s, day) { var D = s.quiz.days, k = Object.keys(D).sort(); if (!D[day]) { D[day] = { n: 0, ok: 0, sec: 0, play: 0, re: 0, reOk: 0 }; if (k.length >= 90) delete D[k[0]]; } return D[day]; };
    C.quizDone = function (s, B, n, r, wild, max, day) {
      var q = s.quiz, d = C.quizDay(s, day), good = r.right && !r.eased; q.all++; d.n++; q.sec += r.sec; d.sec += r.sec; if (r.right) { q.ok++; d.ok++; } if (r.fast) q.fast++;
      if (q.seen[r.k] && q.seen[r.k] !== day) { d.re++; if (r.right) d.reOk++; } q.seen[r.k] = day;   // 前に出たのとは別の日に、また出た
      if (good) { if (++q.run >= 3) { q.run = 0; q.lv = Math.min(max, q.lv + 1); } } else { q.run = 0; q.lv = Math.max(1, q.lv - 1); }
      if (!B.ask) B.kira = C.quizKira(s, n, r.right, wild); B.ask = (B.ask || 0) + 1;
    };
    C.quizKira = function (s, n, right, wild) { return Math.min(R.kira.max, (right ? R.quiz.right : R.quiz.wrong) + (wild ? 0 : s.tries[n] || 0)); };
    // ---- くすり（歩いているときに使う。ふたりとも げんきに なる） ----
    C.canPot = function (s) { return s.pot > 0 && ['hero', s.friend].some(function (k) { return C.hpOf(s, k) < C.maxHp(s, k); }); };
    C.usePot = function (s) { if (!C.canPot(s)) return false; s.pot--; ['hero', s.friend].forEach(function (k) { s.hurt[k] = Math.max(0, C.maxHp(s, k) - C.hpOf(s, k) - Math.round(C.maxHp(s, k) * R.heal.rate)); }); return true; };
    // とちゅうの所（s.run＝連戦、s.dig＝ほった壁）はマスごとに持つ。クリアしたマスの分だけ消す
    C.clearNode = function (s, n) { delete s.run[n]; delete s.dig[n]; if (n === s.clear) { s.clear++; return true; } return false; };

    // ---- ほる ----
    C.wall = function (s) {
      var r = G.rng(nextSeed(s)), a = []; Object.keys(A.wall).forEach(function (t) { for (var i = 0; i < A.wall[t]; i++) a.push(t); });
      for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a;
    };
    C.digMax = R.digMat;

    // ---- かう（そうびと くすりは まちの おみせで コインで。ブロックは おうちだけに使う） ----
    C.nextItem = function (s, k) { var now = +s.hero[k].slice(1); return G.find(R.items, k + (now + 1)); };
    C.canBuy = function (s, it) { return !!it && s.hero.lv >= it.lv && s.coin >= it.coin; };
    C.buy = function (s, it) { if (!C.canBuy(s, it)) return false; s.coin -= it.coin; s.hero[it.k] = it.id; return true; };
    C.buyPot = function (s) { if (s.pot >= R.heal.max || s.coin < R.heal.price) return false; s.coin -= R.heal.price; s.pot++; return true; };

    // ---- たてる ----
    C.homeNeed = function (id) { return R.tiers[mon(id).tier].home; };
    C.homeList = function (s) { return R.monsters.filter(function (m) { return m.area === A.id && s.beaten[m.id] && !s.homes[m.id]; }); };
    C.canBuild = function (s, id) { return !s.homes[id] && G.canBuild(R, s.bag, mon(id), s.beaten); };
    C.build = function (s, id, cells) {
      if (!C.canBuild(s, id) || cells.length !== C.homeNeed(id)) return false;
      s.bag[mon(id).type] -= cells.length; s.homes[id] = cells; if (s.friends.indexOf(id) < 0) s.friends.push(id); return true;
    };
    // ---- 設計図（data/rules.json の plan。形づくりと答え合わせは build.js） ----
    C.newPlan = function () { return { lv: 1, run: 0, all: 0, ok: 0, days: {} }; };
    C.planKind = function (s, need) { var L = R.plan.levels[s.plan.lv - 1]; return need && need > R.plan.maxHome ? { kind: 'see', n: need } : { kind: L.kind, n: need || L.n }; };   // 大きな おうちは 見本の立体だけ
    // 1つ できたとき。tries＝「できた！」を押した回数、hint＝ヒントを見た。1回目で2つつづけて合えば次の段、何度もまちがえたら1つ前の段へ。もらえるコインを返す（大工さんの仕事は1日の数だけ）
    C.planDone = function (s, tries, hint, day, job) {
      var p = s.plan, P = R.plan, d = p.days[day] = p.days[day] || { n: 0, ok: 0, job: 0 }, one = tries === 1 && !hint, coin = P.coin[p.lv - 1];
      p.all++; d.n++; if (one) { p.ok++; d.ok++; p.run++; } else p.run = 0; if (job && ++d.job > P.perDay) coin = 0; s.coin += coin;
      if (p.run >= P.up && p.lv < P.levels.length) { p.lv++; p.run = 0; } else if (tries >= P.down && p.lv > 1) p.lv--; return coin;
    };
    C.planMiss = function (s) { var p = s.plan; p.run = 0; if (p.lv > 1) p.lv--; };   // むずかしくて やめたとき
    C.sample = function (n) {                                       // おてほんの形（2×2を積み、のこりは前にならべる）
      var o = [], z = 0; while (n - o.length >= 4 && z < 4) { [[1, 1], [2, 1], [1, 2], [2, 2]].forEach(function (p) { o.push([p[0], p[1], z]); }); z++; }
      [[0, 1], [3, 1], [0, 2], [3, 2], [1, 0], [2, 0]].forEach(function (p) { if (o.length < n) o.push([p[0], p[1], 0]); }); return o;
    };
    // ずかん。D＝data/dex.json。st＝0 まだ・1 会った・2 たおした（はじめの仲間は 選ぶときに会っている）、here＝この島で会える、art＝絵がある
    C.dex = function (s, D) {
      var here = C.pool().map(function (m) { return m.id; });
      return D.order.map(function (id, i) {
        var m = mon(id), pet = !!G.find(A.starters, id), weak = Object.keys(R.beats).filter(function (t) { return R.beats[t] === m.type; })[0];
        return { no: ('00' + (i + 1)).slice(-3), id: id, m: m, pet: pet, name: C.nameOf(s, id), txt: D.txt[id] || [], here: pet || here.indexOf(id) >= 0, art: pet || m.art === 'done', st: pet || s.beaten[id] ? 2 : s.met[id] ? 1 : 0, win: s.beaten[id] || 0, weak: weak };
      });
    };
    C.kata = function (t) { return t.replace(/[ぁ-ゖ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) + 96); }); };
    C.dexFind = function (l, q) { q = C.kata(q || ''); return q ? l.filter(function (d) { return d.st && (d.name.indexOf(q) >= 0 || d.m.name.indexOf(q) >= 0); }) : l; };   // 会ったことのある子だけを さがせる
    C.pool = function () { return R.monsters.filter(function (m) { return m.area === A.id && m.tier !== 'X' && m.art === 'done'; }); };
    return C;
  }
  if (typeof module !== 'undefined') module.exports = { make: make }; else root.GameCore = { make: make };
})(this);
