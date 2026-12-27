// すごろく鉄道の決まり（駅・お金・相手の考え方）。画面を知らない。金額は段ごとの表 LEVELS だけで変える
(function (root) {
  'use strict';
  //  coin 使うお金（大きい順）、step 金額のきざみ、start はじめのお金、job しごとの給料、shop お店のねだん、goal 目的駅のごほうび、bill おつりの問題で出すお金
  var LEVELS = {
    k: { coin: [1], step: 1, start: 6, job: [3, 7], shop: [2, 8], goal: 5, bill: [10] },
    a: { coin: [10, 1], step: 1, start: 30, job: [11, 29], shop: [12, 48], goal: 20, bill: [50] },
    b: { coin: [100, 50, 10], step: 10, start: 300, job: [110, 290], shop: [120, 480], goal: 200, bill: [500] },
    c: { coin: [500, 100, 50, 10, 1], step: 1, start: 300, job: [111, 289], shop: [123, 487], goal: 200, bill: [500] },
    d: { coin: [5000, 1000, 500, 100, 50, 10], step: 10, start: 3000, job: [1110, 2890], shop: [1230, 4870], goal: 2000, bill: [5000] }
  };
  // 駅のならび（面ごと）。どれも おうち1・お店9・しごと6
  var KIND = ['home', 'shop', 'job', 'shop', 'shop', 'job', 'shop', 'job', 'shop', 'shop', 'job', 'shop', 'shop', 'job', 'shop', 'job'], N = KIND.length, TURNS = 6, TT = [0, 6, 6, 5, 4];
  var MEN = [KIND].concat(['sjssjsjssjjsjss', 'jjssjsjssjssjss', 'jsjsjssjsjssjss'].map(function (l) { return ['home'].concat(l.split('').map(function (c) { return c === 's' ? 'shop' : 'job'; })); }));
  var SHOP = ['パン屋《や》', 'くだもの屋《や》', '本屋《ほんや》', 'アイス屋《や》', 'おもちゃ屋《や》', '花屋《はなや》'];
  // lvs＝2人からの時の、1人ずつの学年。財布のお金は その学年の大きさにして、勝ち負けは ★（お店1・大きいお店2・目的駅1）でくらべる
  function make(lv, rnd, lvs, mi) {
    rnd = rnd || Math.random; var np = lvs ? lvs.length : 2, Ls = Array.from({ length: np }, function (_, i) { return LEVELS[lvs ? lvs[i] : lv]; }), L = LEVELS[lv]; function int(a, b) { return a + Math.floor(rnd() * (b - a + 1)); } function yen(r, L) { var s = L.step, v = int(Math.ceil(r[0] / s), Math.floor(r[1] / s)) * s; return L.step === 1 && v % 10 === 0 ? v + 1 : v; }
    function prices() { if (!lvs) { var v = yen(L.shop, L); return [v, v]; } var by = {}; return Ls.map(function (l, i) { var q = lvs[i]; return by[q] || (by[q] = yen(l.shop, l)); }); }
    var k = 0, G = { L: L, N: N, st: MEN[mi || 0].map(function (t, i) { return t === 'shop' ? { t: t, s: k++ % 6, pr: prices(), own: -1, big: false } : { t: t }; }), np: np, turns: lvs ? TT[np] : TURNS, star: Array(np).fill(0), p: Ls.map(function (L) { return { at: 0, money: L.start }; }), goal: int(6, 9), round: L.step };
    G.lev = function (who) { return Ls[who]; }; G.price = function (who, s) { return s.pr[who]; };
    G.tickets = function () { var a = int(1, 6), b = int(1, 5); if (b >= a) b++; return [a, b].sort(); };
    // n 駅すすむ。通った目的駅のごほうびは ここで入れる。goals＝目的駅に着いた時の歩数
    G.move = function (who, n) { var p = G.p[who], hit = 0; for (var i = 1; i <= n; i++) { p.at = (p.at + 1) % N; if (p.at === G.goal) { hit = i; p.money += Ls[who].goal; G.star[who]++; G.goal = (G.goal + int(5, 10)) % N; break; } } return { st: G.st[p.at], hit: hit, went: hit || n }; };     // 目的駅に着いたら、そこで止まる
    G.pay = function (help, who) { var L = Ls[who || 0]; return yen(help ? [L.job[0] * 0.5, L.job[1] * 0.5] : L.job, L); };                    // help＝買えないお店・相手のお店で お手伝い（半分くらい）
    function half(v, L) { return Math.ceil(v / 2 / L.step) * L.step; }
    G.work = function (who, v, right) { var tip = right ? v : 0; G.p[who].money += v + tip; return tip; };                                       // 正解で2ばい。まちがえても給料は入る
    G.can = function (who, s) { return s.t === 'shop' && s.own < 0 && G.p[who].money >= s.pr[who]; };
    G.buy = function (who, s, right) { G.p[who].money -= s.pr[who]; s.own = who; s.big = !!right; return G.worth(s); };                              // 1回目で正しくはらえたら 大きいお店（ねうち2ばい）
    G.worth = function (s) { return s.pr[s.own] * (s.big ? 2 : 1); };
    G.stars = function (who) { return G.star[who] + G.shops(who).reduce(function (n, s) { return n + (s.big ? 2 : 1); }, 0); };
    G.sale = function (who, s) { var v = half(s.pr[who], Ls[who]); G.p[who].money += v; return v; };
    G.shops = function (who) { return G.st.filter(function (s) { return s.own === who; }); };
    G.total = function (who) { return G.p[who].money + G.shops(who).reduce(function (n, s) { return n + G.worth(s); }, 0); };
    G.far = function (who) { return (G.goal - G.p[who].at + N) % N || N; };
    // 相手：目的駅にとどくなら それ、買えるお店、しごと の順。3回に1回は なんとなく選ぶ
    G.cpu = function (who, t) { if (rnd() < 0.34) return t[int(0, 1)]; function v(n) { if (n >= G.far(who)) return 3; var s = G.st[(G.p[who].at + n) % N]; return G.can(who, s) ? 2 : s.t !== 'shop' ? 1 : 0; } return v(t[1]) >= v(t[0]) ? t[1] : t[0]; };
    // 金額を お金の数に分ける（大きいお金から）
    G.split = function (v, who) { return Ls[who || 0].coin.map(function (c) { var n = Math.floor(v / c); v -= n * c; return [c, n]; }).filter(function (x) { return x[1]; }); };
    return G;
  }
  root.RailCore = { LEVELS: LEVELS, N: N, TURNS: TURNS, SHOP: SHOP, MEN: MEN, CPU: 0.6, make: make };
})(typeof window === 'undefined' ? globalThis : window);
