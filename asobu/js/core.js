// あそびの進み方だけを決める部品（画面・音・保存には触らない）。戦いの計算は engine.js、数字と名前は data/*.json。
// ブラウザでは window.GameCore、node では require。スイッチなどへ移すときは engine.js とこのファイルを書き直せば、同じ遊びになる。
(function (root) {
  'use strict';
  function make(R, G, A, K) {      // R=rules.json  G=engine.js  A=地方のデータ  K=kyouka.js（教科の問題。無くても動く）
    var C = {}, TYPES = Object.keys(R.types), T = (typeof module !== 'undefined' ? require('./grow.js') : root.GameGrow).make(R, G), ORDER = R.boss.order, W = (typeof module !== 'undefined' ? require('./wild.js') : root.Wild).make(R, G);
    Object.defineProperty(C, 'Yubi', { get: function () { return typeof module !== 'undefined' ? require('./yubi.js') : root.Yubi; } });
    Object.defineProperty(C, 'Plan', { get: function () { return typeof module !== 'undefined' ? require('./keikaku.js') : root.Keikaku; } });
    Object.defineProperty(C, 'Small', { get: function () { return typeof module !== 'undefined' ? require('./chiisai.js').Chiisai : root.Chiisai; } });   // T＝学習とレベルの決まり。s.hero が そのまま T の g（1人分の記録）
    C.T = T; C.W = W;                                                // W＝どの子が いつ出るか（rules.json の wild）
    function mon(id) { return G.find(R.monsters, id) || G.find(A.starters, id); }
    function nextSeed(s) { s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0; return s.seed; }
    var TS = typeof module !== 'undefined' ? require('./tsurai.js') : root.Tsurai; if (TS) TS.K = R.tsurai;   // つらい合図と、やさしい助け手
    var KR = typeof module !== 'undefined' ? require('./karuku.js') : root.Karuku;   // 手前で軽くする
    C.TYPES = TYPES; C.mon = mon; C.nextSeed = nextSeed; C.Kyouka = K; C.sg = (typeof module !== 'undefined' ? require('./sagashi.js') : root.Sagashi).make(R, C, T, dayNo);   // sg＝宿題の合間の苦手さがし
    var FK = typeof module !== 'undefined' ? require('./fuku.js') : root.Fuku, FU = C.fk = FK.make(R, C), GK = C.gk = typeof module !== 'undefined' ? require('./gakkou.js') : root.Gakkou || { of: function () { return null; }, add: function () {}, end: function () { return null; }, count: function () { return null; }, mark: function () {}, red: function () { return false; }, rest: function () { return []; } };   // 学校の宿題（読めなかった時は、ふつうの紙だけで動く）
    // fk＝漢字・ひらがな・計算の復習（別の日に3回でマスター）

    C.VER = 35;                                                      // 記録の形の版。形を変えたら上げて、C.upgrade で直す
    C.newBag = function () { var o = {}; TYPES.forEach(function (t) { o[t] = 0; }); return o; };
    C.newSave = function (seed) {
      return { v: 1, seed: seed >>> 0, hero: Object.assign({ name: 'アオ', w: C.items('w')[0].id, a: 'a1', kind: 'boy', wear: 'fudan', hair: 'twin5' }, T.create()), set: {}, boss: {}, friend: '', friends: [], names: {},
        beaten: {}, met: {}, bag: C.newBag(), ver: C.VER, grade: { kanji: 0 }, tire: {}, clear: 0, run: {}, dig: {}, open: {}, warp: {}, pos: null, rest: null, hurt: {}, tries: {}, homes: {}, seen: {}, den: 1, ended: false,
        coin: 0, pot: R.heal.start, quiz: C.newQuiz(), plan: C.newPlan(),
        opt: { mode: 'normal', slow: true, still: false, sound: true, bgm: true, auto: false, noauto: true }, log: [], playSec: 0 };
    };
    C.nameOf = function (s, id) { return s.names[id] || mon(id).name; };
    // 画面に並べる属性。あとから足した物（rules.json の typesNew）は、その子に会う・仲間になる・ブロックを拾うまで出さない
    C.typesSeen = function (s) { return TYPES.filter(function (t) { return !R.typesNew || R.typesNew.list.indexOf(t) < 0 || s.bag[t] > 0 || Object.keys(s.met || {}).concat(s.friends || []).some(function (id) { var m = mon(id); return m && m.type === t; }); }); };
    C.bagTotal = function (s) { return TYPES.reduce(function (n, t) { return n + (s.bag[t] || 0); }, 0); };
    C.need = function (s) { return G.need(R, s.hero.lv); };

    C.mode = function (s) { return R.mode[s.opt.mode]; };

    // ---- たたかう ----
    // 章＝10レベル＝ボス1体。1章目は この町の道のり、2章目からは同じ島に、次の地方の子と つよいボスが来る
    C.last = A.nodes.length - 1;
    C.chap = function (s) { return Math.min(ORDER.length - 1, s.hero.won); };
    C.bossId = function (s) { var w = s.hero.won, n = ORDER.length; return ORDER[w < n ? w : Math.min(n - 1, w - n + 1)]; };   // 10体のあとは、2〜9番目が強くなって もどり、さいごは大魔王
    C.isBoss = function (id) { return 'BX'.indexOf(mon(id).tier) >= 0; };
    C.areaOf = function (c) { return mon(ORDER[c - c % 2]).area; };
    C.foeIdx = function (s, n, boss) { var c = C.chap(s), i = 0; if (boss) return 4; if (!s.hero.won) return Math.min(3, Math.floor(n / 2)); while (i < 3 && R.foe.lvIn[i + 1] <= s.hero.lv - c * R.learn.lvPerStep) i++; return i; };
    C.foeLv = function (s, n, boss) { return T.foeLv({ won: C.chap(s), end: s.hero.won >= ORDER.length ? T.eff(s.hero) : 0 }, C.foeIdx(s, n, boss)); };   // ボスを全部たおした後は、相手も同じレベルまで育つ
    // ボスの扉：open＝開いている、cap＝いまの章で上がれるレベル、why＝more（もっと解く）・tomorrow（別の日に3問）・''（あと少しレベルを上げる）
    C.hits = function (s) { if (C.adv(s)) return (s.small.last || []).reduce(add, 0); var x = s.hero.st[T.top(s.hero)]; return x ? x.last.reduce(function (a, b) { return a + b; }, 0) : 0; };   // さいごの10問で、1回目に合った数
    C.door = function (s) { return { open: T.door(s.hero), cap: T.cap(s.hero), why: T.why(s.hero) && C.kamiOn(s) ? 'kami' : T.why(s.hero), left: C.kamiLeft(s), lv: T.eff(s.hero), wait: T.wait(s.hero) && s.hero.ake !== T.cap(s.hero) && (T.held(s.hero) || T.eff(s.hero) >= T.cap(s.hero)), hit: C.hits(s), end: s.hero.won >= T.last }; };
    C.unit = function (st, type) { return { s: st, hp: st.hp, type: type || null }; };
    C.heroStats = function (s) { return G.stats(R, 'hero', T.eff(s.hero), { w: s.hero.w, a: s.hero.a, h: s.hero.h, f: s.hero.f, s: s.hero.s, o: s.hero.o, up: T.sodachi(s.hero) }); };
    // 解いた1問を、主人公の のびに数える。sub＝教科（'ma' 算数・'kk' 国語…）、fix＝前にまちがえた問題が解けた、old＝別の日の おさらい
    function sodate(s, sub, r, day, fix, old) {
      var g = s.hero, D = R.sodachi; if (!D || r.quit || r.same) return; C.sodaFix(s); if (g.grd !== day) { g.grd = day; T.sodate(g, 'hp'); } if (!r.right || r.hint || r.eased) return;
      Object.keys(D.by).forEach(function (k) { if ((D.by[k].sub || []).indexOf(sub) >= 0) T.sodate(g, k); }); if (fix) T.sodate(g, 'def'); if (old) T.sodate(g, 'spd');
    }
    // この決まりの前から遊んでいる子は、これまでに解いた分を1度だけ入れる
    C.sodaFix = function (s) { var g = s.hero, q = s.quiz || {}; if (g.gr || !R.sodachi) return; g.gr = {}; [['atk', q.ok || 0], ['mag', Object.keys(g.kan || {}).length], ['hp', Object.keys(q.days || {}).length]].forEach(function (x) { if (x[1]) g.gr[x[0]] = x[1]; }); };
    // たまごから生まれる子（rules.json の egg.list）。しんかすると つよくなり、合体できる
    C.isKid = function (id) { return !!G.find(R.egg.list, id); };
    C.isPet = function (id) { return !!G.find(A.starters, id); };                                     // はじめの仲間（town.json の starters）
    // もらえる子（rules.json の egg.list の gift）：たまごからも草むらからも出ない。その事をした時（gift の言葉。'shin'＝新幹線に乗った）に、1回だけ仲間になる。仲間になった子の id か ''
    C.morau = function (s, k) { var x = R.egg.list.filter(function (e) { return e.gift === k; })[0]; if (!x || s.friends.indexOf(x.id) >= 0) return ''; s.friends.push(x.id); s.met[x.id] = 1; news(s, 'gift', x.id); return x.id; };
    C.evolves = function (id) { return C.isKid(id) || C.isPet(id); };                                 // 2回進化する子。決まり（問題数・日数・強さ）は、たまごの子と同じ
    C.stage = function (s, id) { return C.evolves(id) ? T.stage(s.hero, id) : 0; };                  // 姿 1〜3。進化しない子は 0
    C.fuseKid = function (s, id) { return C.isKid(id) && !!G.find(R.fuse.list, id) && T.fuseKid(s.hero, id); };                   // 合体できる姿か
    C.canFuse = function (s, B) { return C.fuseKid(s, s.friend) && T.fuseReady(s.hero) && G.fuseCan(R, B, s.friend); };
    C.unfuse = function (s, B) { if (B.fuse && !B.fuse.used && B.fuse.left > 0 && B.friend.hp > 0 && !B.over) s.hero.fuse = R.fuse.need; };   // ひっさつわざを使わずに 戦いを やめたら、ゲージを もどす
    C.fuse = function (s, B) { if (!C.canFuse(s, B) || !G.fuseStart(R, B, s.friend)) return false; T.fuseUse(s.hero); return true; };
    C.fuseGauge = function (s) { return C.fuseKid(s, s.friend) ? Math.min(1, (s.hero.fuse || 0) / R.fuse.need) : null; };
    // あと何問で しんかするか。数は たりていて 日にちだけ たりないときは 0
    C.toEvolve = function (s, id) { var v = R.egg.evolve[C.stage(s, id) - 1], p = (s.hero.pal || {})[id] || { n: 0 }; return v ? Math.max(0, Math.ceil(v.n - p.n)) : null; };   // つぎの進化までの育つ分（24秒考えた1問＝1）。画面には数を出さない。0＝あとは別の日に解く。null＝さいごの姿
    C.egg = function (s) { var e = s.hero.egg; return e && e.id ? { id: e.id, type: mon(e.id).type, n: e.n, left: R.egg.hatch - e.n } : null; };
    // 知らせること（たまご・生まれた・しんか）は s.news にためて、歩く画面に もどったときに見せる
    // s.tamaD＝{ d: 日, n: その日に出た たまご, h: その日に かえった子 }。親のリモコンの「今日のたまご」が、端末の控えから読む（../enkaku/tama.js）
    // 遊びの記録（たまごの数を決めるため。画面には出さない。本人 2026-12-31「何分やって、何回バトルしたか」）。s.quiz.days[日].tk＝
    //   { t: {所: 秒}, h: 問題なしで遊べる時間の秒, b: 始めた戦い, w: 勝ち, wh: そのうち問題なしの時間の勝ち, so: w のうち家の外の勝ち（始めた数 b には入らない）, cv: 洞窟で倒した数, e: {たまごが出た理由: 数} }
    //   理由＝drop 問題がたまって敵が落とした・rev 復習・boss ボス・first はじめ・oya 親が送った・t おたのしみ
    C.kiro = function (s, day, k, sub, n) { if (!day || !s.quiz || !s.quiz.days) return; var D = C.quizDay(s, day), K = D.tk = D.tk || {}, o = sub == null ? K : K[k] = K[k] || {}, i = sub == null ? k : sub; o[i] = Math.round(((o[i] || 0) + (n == null ? 1 : n)) * 10) / 10; };
    function news(s, k, id, why) { if (k === 'egg' || k === 'tano') C.kiro(s, C.kyou(), 'e', k === 'tano' ? 't' : why || 'drop'); if (k === 'egg' || k === 'tano' || k === 'hatch') { var y = C.kyou(), Z = s.tamaD && s.tamaD.d === y ? s.tamaD : s.tamaD = { d: y, n: 0, h: 0 }; Z[k === 'egg' ? 'n' : k === 'tano' ? 't' : 'h'] = (Z[k === 'egg' ? 'n' : k === 'tano' ? 't' : 'h'] || 0) + 1; } if (s.hero.egg) s.hero.egg.m = R.egg.hatch; (s.news = s.news || []).push({ k: k, id: id || '' }); }
    C.friendStats = function (s, id) { return G.stats(R, 'friend', T.eff(s.hero), { role: mon(id).role, stage: C.evolves(id) ? T.evoStat(s.hero, id) : 0, st: mon(id).st }); };   // 仲間は主人公と同じLv（経験値がいつも同じだけ入るため）
    C.wilds = function (s) { return W.locals(C.chap(s), C.foeIdx(s, 0)).map(mon); };   // いまの島の ふつうの子（画面の飾りなどに使う）
    // 宿題の戦いの相手・ダンジョンの顔ぶれ。くじで選ばず、外の出会いと同じ決まり（同じ子を続けない・旅の子も来る）
    // 道に立っている子（たおした後も、その場に残って話す）。1章目は town.json の決まった順、2章からは その章の子に入れかわる。道の手前から弱い順で、同じ子は2か所に立たない
    C.stand = function (s, n, i) {
      var f = A.nodes[n].foes, d = n >= s.clear && s.run && s.run[n]; if (d && d.foes && d.foes[i]) return d.foes[i];   // 連戦の途中は、書きとめた並び（前の版で始めた時も、見える相手と戦う相手が同じ）
      if (!s.hero.won || n >= s.clear || f.length < 2) return f[i];
      var l = W.locals(C.chap(s), 3), k = i, all = 0; A.nodes.forEach(function (x, j) { if (x.kind !== 'battle') return; if (j < n) k += x.foes.length; all += x.foes.length; }); return l[Math.floor(k * l.length / all)] || f[i];
    };
    C.huntFoe = function (s, rand) { var id, i = 0; do id = W.usual(s, { c: C.chap(s), i: C.foeIdx(s, 0) }, rand); while (id === s.friend && ++i < 9); return id; };
    C.caveFoes = function (s, rand) { var q = JSON.parse(JSON.stringify(s)), l = [], i, id; for (i = 0; i < 40 && l.length < 12; i++) { id = W.usual(q, { c: C.chap(q), i: C.foeIdx(q, 0) }, rand); if (l.indexOf(id) < 0 && 'BX'.indexOf(mon(id).tier) < 0) l.push(id); } return l; };
    C.legend = function (s) { return W.legend(s); };                 // いまの伝説の子 {id,won,have,need,unlocked,open}。open のとき C.startBattle(s, 0, id, true) で いどめる（その前に C.heal(s)）
    C.foesOf = function (s, n) {                                    // 1回目は決まった順、クリア後はくじ
      var f = A.nodes[n].foes; if (n >= s.clear || f.length < 2) return f.slice();
      var r = G.rng(nextSeed(s)); return f.map(function () { return W.pick(s, { c: C.chap(s), i: C.foeIdx(s, n) }, r); });
    };
    C.startBattle = function (s, n, id, wild) {                      // wild＝歩いていて急に出会った相手
      var m = mon(id), f = mon(s.friend), boss = C.isBoss(id), ch = R.chapter, c = C.chap(s), e = G.stats(R, 'enemy', C.foeLv(s, n, boss), { tier: m.tier, role: m.role, st: m.st }), h = C.unit(C.heroStats(s)), p = C.unit(C.friendStats(s, s.friend), f.type);
      var md = C.mode(s), B; var wr = boss ? { hp: ch.boss[c], atk: ch.bossAtk[c] } : W.rate(c, id); e.hp = Math.round(e.hp * md.hp * ch.hp[c] * wr.hp); ['atk', 'mag'].forEach(function (k) { e[k] = Math.round(e[k] * md.atk * ch.atk[c] * wr.atk); });
      var bg = !boss && R.begin[Object.keys(s.beaten).reduce(function (a, k) { return a + (+s.beaten[k] || 1); }, 0)]; if (bg) { e.hp = Math.round(e.hp * bg.hp); ['atk', 'mag'].forEach(function (k) { e[k] = Math.round(e[k] * bg.atk); }); } G.capFoe(R, e);   // はじめの3戦だけ、相手を弱くする
      h.hp = C.hpOf(s, 'hero'); p.hp = C.hpOf(s, s.friend); h.mp = C.mpOf(s, 'hero'); p.mp = C.mpOf(s, s.friend); B = G.newBattle(R, h, p, C.unit(e, m.type), wild || boss ? 0 : s.tries[n] || 0); B.lv0 = s.hero.lv; C.neHit(s, B, id);
      if (boss) { T.bossStart(s.hero, B); B.steps = T.bossSteps(s.hero, G.rng(nextSeed(s))); } return B;
    };
    // ---- 早く寝た次の日（rules.json の neru、聞き方は neru.js） ---- s.ne＝{ d 日, k 答え }（きょうの分だけ）、s.hero.zu＝きょう足す経験値の割合（ある日だけ強い）
    C.neDue = function (s, day) { return !!(s.friend && !s.oya && !(s.opt && s.opt.noneru) && (!s.ne || s.ne.d !== day)); };
    C.neNow = function (s, day) { var k = s.ne && s.ne.d === day && !s.ne.x && !(s.opt && s.opt.noneru) ? s.ne.k : ''; if (k === 'a') s.hero.zu = R.neru.exp; else delete s.hero.zu; return k; };   // 日が変わったら、ここで消える
    C.neHit = function (s, B, id) { if (s.hero.zu && !C.isBoss(id) && W.kind(id) !== 'legend') B.gk = R.neru.hit; else delete B.gk; };   // 途中からの戦いでも、今日の分に付け直す
    // 抜き打ち：今朝の「早く寝た」を、おうちの人に確かめてもらうか。子どもの画面には、当たったことを出さない
    C.neChk = function (s, rnd) { if (s.small && s.small.age < 5) return false; var l = (s.neL || []).filter(function (x) { return x.k === 'a'; }), v = l.filter(function (x) { return x.v === 'y' || x.v === 'n'; }).pop(), q = R.neru.chk, m = l.slice(-q.max); return rnd < q.rate || !!v && v.v === 'n' || m.length === q.max && !m.some(function (x) { return x.c; }); };
    // おうちの人の返事。小さい子（s.small）は時こくがよく分からないので、ちがってもコインは減らさない。v＝y 合っている・n ちがう・u 分からない。変えた物を返す（元に戻す時に使う）。もう返事がある日・無い日は null
    C.neJudge = function (s, day, v) {
      var e = (s.neL || []).filter(function (x) { return x.d === day && x.k === 'a' && !x.v; })[0]; if (!e || 'ynu'.indexOf(v) < 0) return null; var c0 = s.coin || 0, x0 = s.ne && s.ne.x; e.v = v;
      if (v !== 'u') { s.coin = Math.max(0, c0 + (v === 'y' ? R.neru.chk.ok : s.small ? 0 : R.neru.chk.ng)); s.neT = { d: day, v: v, c: s.coin - c0 }; } if (v === 'n' && s.ne && s.ne.d === day) { s.ne.x = 1; delete s.hero.zu; } return { d: day, c: (s.coin || 0) - c0 };
    };
    C.neUndo = function (s, w) { var e = (s.neL || []).filter(function (x) { return x.d === w.d; })[0]; if (e) delete e.v; s.coin = Math.max(0, (s.coin || 0) - w.c); if (s.ne && s.ne.d === w.d) delete s.ne.x; if (s.neT && s.neT.d === w.d) delete s.neT; };
    C.neSet = function (s, k, day, rnd) { if (s.ne && s.ne.d === day) return { k: s.ne.k, coin: 0 }; var c = R.neru.coin[k] || 0; s.neL = (s.neL || []).concat({ d: day, k: k, c: k === 'a' && C.neChk(s, rnd === undefined ? Math.random() : rnd) ? 1 : 0 }).slice(-14); s.ne = { d: day, k: k }; s.coin += c; C.neNow(s, day); return { k: k, coin: c }; };
    C.GRADES = Object.keys(R.learn.grades).map(Number).filter(Boolean);
    C.easier = function (s, k) { return R.learn.easier[k] || k; };   // もとになる力の段を rules.json の learn.easier に1つずつ決めてある
    // はじめの仲間を選び直す：選んだ子を先頭にして連れて行く。前の仲間・たまごの子・レベルは残る
    C.starter = function (s, id) { if (!G.find(A.starters, id)) return false; s.friends = [id].concat(s.friends.filter(function (f) { return f !== id; })); s.friend = id; return true; };
    C.dexStats = function (s, m) { return m.art === 'egg' || G.find(A.starters, m.id) ? C.friendStats(s, m.id) : G.capFoe(R, G.stats(R, 'enemy', s.hero.lv, { tier: m.tier, role: m.role, st: m.st })); };   // 図鑑：今の主人公と同じレベルのときの強さ
    // いまの段は 何年生の内容か（ミニゲームの問題の学年に使う）。調べるだけなので、乱数も記録も変えない
    C.gradeNow = function (s) { var gr = {}; Object.keys(R.learn.grades).forEach(function (g) { if (g !== '0') R.learn.grades[g].forEach(function (n) { gr[n] = +g; }); }); R.learn.extra.forEach(function (x) { gr[x.step] = gr[x.after]; }); return gr[T.nowStep(s.hero)] || 1; };
    C.askStep = function (s, B, day, warm) { return B && B.lamp ? B.steps[B.lamp.asked % B.steps.length] : warm ? T.easy(s.hero, day) : T.pick(s.hero, G.rng(nextSeed(s)), day); };   // つぎに出す もんだいの段
    // ---- 体力（戦いが終わっても残る）。s.hurt＝へった分だけを持つので、レベルが上がると その分だけ元気になる ----
    C.maxHp = function (s, k) { return (k === 'hero' ? C.heroStats(s) : C.friendStats(s, k)).hp; };
    C.hpOf = function (s, k) { return Math.max(1, C.maxHp(s, k) - (s.hurt[k] || 0)); };
    C.maxMp = function (s, k) { return (k === 'hero' ? C.heroStats(s) : C.friendStats(s, k)).mp; };
    C.mpOf = function (s, k) { return Math.max(0, C.maxMp(s, k) - (s.tire[k] || 0)); };          // s.tire＝つかった分のMP。戦いが終わっても残る
    function keepU(s, k, u) { s.hurt[k] = u.s.hp - (u.hp > 0 ? u.hp : Math.round(u.s.hp * R.koHp)); s.tire[k] = Math.max(0, Math.min(u.s.mp, u.s.mp - u.mp + (u.md || 0))); }   // md＝交代で入った子の、自分のMPと戦いの中のMPの差（C.swap）
    C.keepHp = function (s, B) { keepU(s, 'hero', B.hero); keepU(s, s.friend, B.friend); };   // たおれた子は、戦いのあと少しだけ起き上がる
    // ---- 戦いの中で、仲間を交代（koutai.js。本人 2026-12-31「バトル中に仲間のモンスターを変更できるように」） ----
    // 番も問題の数も使わない。HPは、その子が今持っている分のまま（回復しない）。MPは、前の子の残りの割合を受けつぐ（控えの子の満タンのMPで、重い技を打ち続けられないように。test/koutai_kazu.js）。その子が自分で持っているMPは md で覚えておき、戦いの中で使った分だけへる＝控えに下がっても、勝手に回復も減りもしない。連携わざ・合体・道具の「1つの戦いで何回」は B にあるので、替えても増えない。替わった子が、そのまま連れて歩く子になる
    function hpIn(s, B, id) { var h = (B.swhp || {})[id]; return h ? Math.min(C.maxHp(s, id), h) : C.hpOf(s, id); }   // この戦いで一度下がった子は、下がった時のHPのまま（控えの間にレベルが上がっても、もどした時にふえない）
    C.swapOk = function (s, B) { return !B.over && !B.flee && !(B.fuse && B.fuse.left > 0) && s.friends.some(function (id) { return id !== s.friend && mon(id); }); };
    C.swapRate = function (B, id) { return G.typeRate(R, mon(id).type, B.enemy.type); };
    // 並べる順：この相手に強い子 → ふつう → 弱い子。同じなら、HPが少なくない子・なかよしのハートが多い子・仲間になった順
    C.swapList = function (s, B) {
      return s.friends.filter(function (id, i, l) { return id !== s.friend && mon(id) && l.indexOf(id) === i; }).map(function (id, i) { return { id: id, rt: C.swapRate(B, id), hp: hpIn(s, B, id), max: C.maxHp(s, id), h: C.hearts(s, id), i: i }; })
        .sort(function (a, b) { return b.rt - a.rt || (b.hp >= b.max * 0.35) - (a.hp >= a.max * 0.35) || b.h - a.h || a.i - b.i; });
    };
    // すすめる子：今の子より、この相手に強い子がいる時だけ
    C.swapTip = function (s, B) { var x = C.swapOk(s, B) && C.swapList(s, B)[0]; return x && x.rt > 1 && C.swapRate(B, s.friend) <= 1 && x.hp >= x.max * 0.35 ? x.id : ''; };
    C.swap = function (s, B, id) {
      if (id === s.friend || s.friends.indexOf(id) < 0 || !mon(id) || !C.swapOk(s, B)) return false; var o = B.friend, mp = o.mp / Math.max(1, o.s.mp); keepU(s, s.friend, o); if (o.hp > 0) (B.swhp = B.swhp || {})[s.friend] = o.hp; s.friend = id;
      var u = C.unit(C.friendStats(s, id), mon(id).type); u.hp = hpIn(s, B, id); u.mp = Math.min(u.s.mp, Math.floor(u.s.mp * mp + 1e-6)); u.md = u.s.mp - C.mpOf(s, id) - (u.s.mp - u.mp); B.friend = u; B.sw = (B.sw || 0) + 1; return true;
    };
    C.dodgeTime = function (s, B) {                                  // よける合図 [短い長さ, 長い長さ, 合う幅]。はやさ（元気な子の平均）が相手より上なら、幅が広がる
      var t = R.timing, q = t[s.opt.mode === 'hard' ? 'hard' : s.opt.slow ? 'slow' : 'normal'], l = [B.hero, B.friend].filter(function (u) { return u.hp > 0; }), v = l.reduce(function (n, u) { return n + u.s.spd; }, 0) / l.length;
      return [q[0], q[1], Math.round(q[2] * Math.min(t.max, Math.max(t.min, 1 + (v - B.enemy.s.spd) / G.scale(R, 'spd', B.hero.s.lv || 1) * t.perSpd)))];
    };
    C.tired = function (s) { return ['hero', s.friend].some(function (k) { return C.hpOf(s, k) < C.maxHp(s, k) * R.tired || C.mpOf(s, k) < C.maxMp(s, k) * R.tired; }); };   // HPかMPが少ない（強い相手の前で知らせる）
    // 回復の石：1回使うと、問題を need 問解くまで休む（どの石も共通）。宿屋（コイン）はいつでも使える
    // r.like＝数字を変えた問題の文。元の問題と番号（k）が同じなので、文が違えば別の1問に数える（数えないと、宿題が終わった後は 何問解いてもブロック・岩・家が進まない）
    C.matsu = function (s, day) { var h = s.hero; if (!s.small || s.small.age !== 5) { delete h.mat; delete h.ake; return 0; } return T.matsu(h, dayNo(day), h.limd === day); };   // ボスの扉で、追い越さない相手を待つ日数。本人が決めたのは5歳だけ
    C.solved = function (s, r, day) { s.solve = (s.solve || 0) + 1; if (r && day && r.sub !== 'pk') C.eggAsk(s, r, day); if (r && r.right && !r.quit && !r.same) { if (C.tane(s, r.small || !r.k ? '' : (r.sub || 'ma') + '|' + r.k + (r.like ? '|' + r.like : ''), day)) s.digok = (s.digok || 0) + 1, s.ieok = (s.ieok || 0) + 1; } C.gift(s); };
    // 正解の数 s.tane（減らない）。土地と看板はそれぞれ別に1日1回。1回目で合った時だけ・同じ問題は1日1回だけ数える（覚えた答えの連打で増やさないため。コインと同じ考え）
    // 正解した所から呼ぶのは、ここ1か所。k＝問題を見分ける字（'' なら毎回数える）、n＝まとめて数える時の数
    C.tane = function (s, k, day, n) {
      var h = C.ieNow(), m = n == null ? 1 : n, d, field = h === 'machi' ? 'm' : 'h';
      C.ieTane(s);
      if (k) {
        d = s.taneD = s.taneD && s.taneD.d === day ? s.taneD : { d: day, k: {} };
        d[field] = d[field] || {};
      }
      if (h && (!k || !d[field][k])) {
        if (k) d[field][k] = 1;
        if (h === 'machi') s.machiOk = (s.machiOk || 0) + m;
        else {
          var index = C.zaiBox(s);
          s.iet += m;
          // 選んだ分だけ、箱が確定した時の中身を記録する。まとめて解いた時も次の1箱だけ。
          if (s.zaiWant && C.zaiBox(s) > index) {
            var chosen = choice(s.zaiWant, day);
            if (chosen) {
              // 数は差分 s.zai に入れる（古い版で開いても、同じ箱が別の材料にならない）。zaiChosen は、見せる時の中身だけ。
              var usual = C.zaiAt(index), z = s.zai = s.zai || {};
              z[usual.k] = (z[usual.k] || 0) - usual.n; z[chosen.k] = (z[chosen.k] || 0) + chosen.n;
              if (!s.zaiChosen) s.zaiChosen = {};
              s.zaiChosen[index] = { k: chosen.k, n: chosen.n, name: chosen.name };
            }
            delete s.zaiWant;
          }
        }
      }
      if (k && d.k[k]) return false;
      if (k) d.k[k] = 1;
      s.tane = (s.tane || 0) + m; return true;
    };
    // 家のブロック・特別な材料・町の力は、自分の家（まわりの町・外の世界も）で解いた正解 s.iet だけで増える。冒険・ミニゲーム・レースの正解では増えない（本人 2027-01-01）。
    // 前の記録は、その時までの正解 s.tane から始める＝今ある分は1つも減らない。C.ieNow＝今 家にいるか（ui.js が入れる）
    C.ieNow = function () { return false; };
    C.ieTane = function (s) { if (s.iet == null) { s.iet = s.tane || 0; s.iem = 5 * (s.clear || 0) + 3 * Object.keys(s.kagu || {}).reduce(function (n, k) { return n + (s.kagu[k] || 0); }, 0); } return s.iet; };
    // 土地と看板のそれぞれで、今日すでに数えたか。
    C.taneHas = function (s, k, day) { var d = s.taneD, seen = d && d[C.ieNow() === 'machi' ? 'm' : 'h']; return !!(seen && d.d === day && seen[k]); };
    // 特別な材料（rules.json の zai）。正解 per 問ごとに1箱、中身は list の順（くじではない）。注文のお礼の部品は s.zai に足す。置いても減らない（置ける数＝持っている数−置いた数）
    C.zaiBox = function (s) { return Math.floor(C.ieTane(s) / R.zai.per); };
    C.zaiAt = function (i, s) { return s && s.zaiChosen && s.zaiChosen[i] || R.zai.list[i % R.zai.list.length]; };
    function season(day) {
      var month = day && /^\d{4}-\d{2}-/.test(day) ? Number(day.slice(5, 7)) : new Date().getMonth() + 1;
      return R.zai.seasons.find(function (a) { return a.months.indexOf(month) >= 0; });
    }
    C.zaiMenu = function (day) { return R.zai.list.concat(season(day).list); };
    function choice(k, day) {
      if (!k) return null;
      function match(z) { return z.k === k; }
      return R.zai.list.find(match) || season(day).list.find(match);
    }
    C.zaiChoose = function (s, k, day) {
      if (k == null) delete s.zaiWant;
      else {
        if (!choice(k, day)) return false;
        s.zaiWant = k;
        (s.seen || (s.seen = {})).dk_want = 1;
      }
      return true;
    };
    C.zaiHave = function (s) { var o = Object.assign({}, s.zai), i; for (i = C.zaiBox(s) - 1; i >= 0; i--) { var z = C.zaiAt(i); o[z.k] = (o[z.k] || 0) + z.n; } return o; };
    // 箱の分は計算で足すので、差分 s.zai は負にもなる。置ける数と合計の両方を確かめる。
    C.exchange = function (s, kind, love, index, left) {
      var table = R.machi.trade[kind], a = Array.isArray(table) && table[index], w = R.machi.weight;
      if (!a || !Number.isInteger(index) || index < 0 || index >= (love >= R.machi.tradeLove ? 3 : 2)) return null;
      var give = a[0], n = a[1], get = a[2], m = a[3];
      if (!(n > 0 && m > 0 && w[give] * n >= w[get] * m)) return null;
      function swap(k, x, h, y) {
        if (!(left(k) >= x && (C.zaiHave(s)[k] || 0) >= x)) return false;
        var z = s.zai = s.zai || {};
        z[k] = (z[k] || 0) - x; z[h] = (z[h] || 0) + y;
        return true;
      }
      if (!swap(give, n, get, m)) return null;
      var used = false;
      return function () {
        if (used) return false;
        used = true; return swap(get, m, give, n);
      };
    };
    C.zaiNext = function (s, day) { var want = choice(s.zaiWant, day), z = want || C.zaiAt(C.zaiBox(s)); return { chosen: !!want, k: z.k, n: z.n, name: z.name, per: R.zai.per, on: C.ieTane(s) % R.zai.per }; };
    // 町の変更と材料の差分を同じ記録に入れ、1回だけ保存する。
    C.decorate = function (s, town, i, slot, attach, left, save) {
      var change = town.decorate(i, slot, attach, function (k) {
        return Math.min(left(k), C.zaiHave(s)[k] || 0);
      });
      if (!change) return null;
      var z = s.zai || (s.zai = {});
      z[change.k] = (z[change.k] || 0) + change.delta;
      (s.tochi || (s.tochi = {})).m2 = JSON.parse(JSON.stringify(town.d));
      (s.seen || (s.seen = {}))[attach ? 'dk_decor' : 'dk_remove'] = 1;
      save();
      return change;
    };
    // 外の世界（tochi/soto.js）。勝った時の材料、宝箱、その土地に見えているモンスター（出る子は W.pick。見るだけなので記録は変えない）、戦うマスの番号
    function sotoPut(s, z, n) { s.zai = s.zai || {}; s.zai[z.k] = (s.zai[z.k] || 0) + n; return { k: z.k, n: n, name: z.name }; }
    // br は従来の総数の基準。モンスターハウスに払った数だけを、残数を読む時に引く。
    // 遠隔の上限 brq.to は、払った分を引いた後の手元に適用する。取り消し用の n に、払った分を含めない。
    C.bricks = function (s, used) {
      var t = s.tochi = s.tochi || {}, B = R.zai.brick;
      used = used || 0;
      if (!t.br) t.br = { b: used + B.start, t: C.ieTane(s), s: null, v: 2 };
      else if (!t.br.v) brickCut(s, used);
      var earned = (t.hako || 0) + Math.max(0, C.ieTane(s) - t.br.t) * B.per;
      var use = t.mh && Number.isSafeInteger(t.mh.use) ? Math.max(0, t.mh.use) : 0;
      var q = t.brq;
      if (q && q.n == null && Number.isSafeInteger(q.to) && q.to >= 0) brickHeru(t, used, t.br.b + earned, use);
      return Math.max(used, t.br.b + earned - use);
    };
    // モンスターハウス（町の広場）。rules.json の price こを一度だけ払う。足りない・もう払っている時は null で、何も変えない。
    // 払った事は、ここで1回だけ決まり、後で取り消さない（取り消しの保存に失敗すると、画面と記録が食い違うため）。
    // この後は、どの保存も「払った、家がある」を一緒に書く。保存が入る前に閉じれば、払う前の記録のまま。片方だけが残る事は無い。
    C.mhBuy = function (s, used) {
      var t = s.tochi = s.tochi || {}, rule = R.machi.monster_house;
      if (t.mh || !Number.isSafeInteger(used) || used < 0 || C.bricks(s, used) - used < rule.price) return null;
      t.mh = { use: rule.price, pal: [] };
      return { take: rule.price };
    };
    // 払った記録が端末に入ったと分かるまで待つ。返事が遅い時は待ち続け、失敗の返事なら少し後にもう一度 保存する。建て始めるのは true の後。
    // save は「保存できたら true」の約束。mine が false＝ほかの子の記録に替わった時は、やめて false
    C.mhKeep = async function (save, mine, ms) {
      for (;;) {
        var ok = false;
        try { ok = await save(); } catch (e) { console.error(e); }
        if (!mine()) return false;
        if (ok === true) return true;
        await new Promise(function (f) { setTimeout(f, ms || 3000); });
        if (!mine()) return false;
      }
    };
    // 次に引っ越して来る仲間。いっぱいか、まだ来ていない仲間がいなければ null。仲間の一覧や戦いの編成は変えない
    C.mhNext = function (s) {
      var h = s.tochi && s.tochi.mh;
      if (!h || h.pal.length >= R.machi.monster_house.pals) return null;
      return (s.friends || []).find(function (id) { return h.pal.indexOf(id) < 0; }) || null;
    };
    C.mhJoin = function (s, save) {
      var id = C.mhNext(s);
      if (id) { s.tochi.mh.pal.push(id); save(); }
      return id;
    };
    C.hako = function (s, m) { var t = s.tochi = s.tochi || {}, n = m || R.aida.give; t.hako = (t.hako || 0) + n; return n; };   // 仲間が運んで来た宝箱（js/aida.js）の中身。家のブロックが いつも同じ数だけ ふえる（くじにしない）
    // めずらしい宝箱（js/mezura.js）を開けた：コインと経験値。経験値は T.gain を通す（きょうだいを追い越さない決まりも そのまま効く）。数は rules.json の mezura。ブロックは出さない（本人 2027-01-01）
    C.mezu = function (s, X, kind, half) { var n = X.nakami(kind, half, R.tiers.m.coin * C.coinMul(s.hero.lv)); s.coin += n.coin; T.gain(s.hero, n.exp); return n; };
    // はじめに 150こ 渡していた記録を、一度だけ直す（本人 2026-12-28「多すぎる。使っていない分は大幅に減らして」）。減らすのは、ただで渡した分の残りだけ。
    // 建てた物・正解で ふえた分・「何こ いる？」で もらった分は減らさない。もらった分が はっきりしない時（前の日の分）は、減らさない
    function brickCut(s, used) {
      var t = s.tochi, r = t.br, B = R.zai.brick, e = t.e || { l: [] }, est = e.l.reduce(function (n, k) { var m = /^([a-z]+)(\d+)x(\d+)(?:x(\d+))?$/.exec(k); return n + (!m ? 0 : m[4] ? ((+m[2] + +m[3]) * 2 - 4) * m[4] : m[2] * m[3]); }, 0), left = r.b - est - used;   // left＝ただで渡した分の残り
      r.v = 2; r.b += Math.max(0, C.ieTane(s) - r.t) * B.old8; r.t = Math.max(r.t, C.ieTane(s));   // もう ふえた分は、前の数（1問8こ）のまま受け取る
      if ((t.eo || 0) <= e.l.length) r.b -= Math.max(0, Math.min(B.old, left) - B.start);
    }
    // 遠隔で届いた「使っていない分を、この数まで減らす」（enkaku.js の q）。1回だけ。n＝引いた数（もどす時に足す）、b＝引く前の数の控え
    function brickHeru(t, used, all, use) {
      var q = t.brq;
      q.b = t.br.b;
      q.n = Math.max(0, all - used - use - q.to);
      t.br.b -= q.n;
    }
    // 「ブロックには数がある」と はじめに1回だけ知らせる（使い放題だった子が、急に減ったと驚かないように）
    C.brickHi = function (s) { var r = s.tochi.br; if (r.hi) return false; r.hi = 1; return true; };
    C.brickUp = function (s) { var r = s.tochi.br, n = C.ieTane(s), u = r.s == null ? 0 : Math.max(0, n - r.s) * R.zai.brick.per; r.s = n; return u; };   // 前に来た時から ふえた数
    // 地下の光る石（tochi/chika.js）。問題を1つ解いたら、めずらしい材料を R.soto.chika の順に。B＝その石に出した問題の記録（n は解いた数）
    C.chikaGem = function (s, B) { if (!B || !(B.n > 0) || B.over) throw new Error('といていない'); var l = R.soto.chika, t = s.tochi = s.tochi || {}, z = l[(t.gn || 0) % l.length]; B.over = 'win'; t.gn = (t.gn || 0) + 1; return sotoPut(s, z, z.n); };
    // 海の底の貝（tochi/umi.js）。B＝その貝に出した問題の記録。同じ貝は 1日1回
    C.umiGem = function (s, B, i, day) { if (!B || !(B.n > 0) || B.over) throw new Error('といていない'); var t = s.tochi = s.tochi || {}, k = t.k && t.k.d === day ? t.k : { d: day, l: [] }, l = R.soto.umi, z = l[(t.kn || 0) % l.length]; if (k.l.indexOf(i) >= 0) return null; B.over = 'win'; k.l.push(i); t.k = k; t.kn = (t.kn || 0) + 1; return sotoPut(s, z, z.n); };
    // 旅先の土地（tochi/yuku.js）の材料。B＝その光る物に出した問題の記録。k・n は土地の決まりから（多すぎる数は 止める）。gift＝その日に1問でも解いて帰った時の おみやげ（1日1回は yuku.js が見る）
    C.tabiGem = function (s, B, k, n) { if (!B || !(B.n > 0) || B.over) throw new Error('といていない'); B.over = 'win'; return C.tabiGift(s, k, n); };
    C.tabiGift = function (s, k, n) { s.zai = s.zai || {}; n = Math.max(0, Math.min(30, n | 0)); s.zai[k] = (s.zai[k] || 0) + n; return { k: k, n: n }; };
    C.sotoWin = function (s, b) { return sotoPut(s, R.soto.gift[b], R.soto.win); };
    // 外の世界で その場の戦いに勝った（tochi.js の fight）。B＝その相手に出した問題の記録（n は解いた数）。1問も解いていなければ 何も渡さない。冒険の戦いより短いので、コインと石は R.soto.ko 倍
    C.sotoKo = function (s, b, id, B, day) {
      if (!B || !(B.n > 0) || B.over) throw new Error('かっていない'); B.over = 'win'; var m = mon(id), K = R.tiers[m.tier], ko = R.soto.ko, g = sotoPut(s, R.soto.gift[b], R.soto.win), n = C.sotoNode(s);
      g.type = m.type; g.mat = Math.max(1, Math.round(K.mat * ko)); g.coin = C.ieNow() ? 0 : Math.max(1, Math.round(K.coin * (1 + (C.foeLv(s, n) - 1) * R.coinPerFoeLv) * C.mode(s).coin * W.rate(C.chap(s), id).coin * ko)); s.bag[m.type] += g.mat; s.coin += g.coin; s.beaten[id] = (s.beaten[id] || 0) + 1; C.taleAdd(s, 'calm');
      W.note(s, id); s.sotoN = (s.sotoN || 0) + 1; C.kiro(s, day, 'w'); C.kiro(s, day, 'so'); if (B.hk) { C.kiro(s, day, 'wh'); C.eggKachi(s, day); } g.egg = C.eggDrop(s, id, day); return g;
    };
    C.sotoBox = function (s, b, day, look) { var o = (s.soto = s.soto || {}).box = s.soto.box || {}, f = !o[b]; if (o[b] === day) return null; if (look) return true; o[b] = day; return sotoPut(s, b === 'soko' ? R.soto.umiBox : R.soto.box[b], f ? R.soto.first : R.soto.again); };
    C.sotoNode = function (s) { for (var n = Math.min(s.clear, C.last); n > 0 && A.nodes[n].kind !== 'battle'; n--); return n; };
    C.sotoFoes = function (s, b, n) { var q = JSON.parse(JSON.stringify(s)), l = [], i, k = C.sotoNode(s), r = G.rng((s.clear + 1) * 7919 + (s.sotoN || 0) * 31 + b.length * 101 + b.charCodeAt(0)); W.st(q).got = []; for (i = 0; i < 9 && l.length < (n || 3); i++) { var id = W.pick(q, { c: C.chap(q), i: C.foeIdx(q, k), tile: b }, r); if (l.indexOf(id) < 0) l.push(id); } return l; };
    C.zaiGift = function (s, give) { var l = R.zai.gift, z = l[(s.zaiN || 0) % l.length]; if (give) { s.zaiN = (s.zaiN || 0) + 1; s.zai = s.zai || {}; s.zai[z.k] = (s.zai[z.k] || 0) + z.n; } return z; };   // 注文のお礼。give＝渡す（無ければ、次の物を見るだけ）
    C.machi = function (s) { return C.ieTane(s) + (s.iem || 0); };   // 町の力＝家にいる間の正解 s.iet（下の数は、この形にする前に冒険のマス・買った家具で付いた分。減らさない。本人 2027-01-01「冒険では増やさない」）
    // 岩をほる：お話を進める1回は いつでも。2回目からは、問題を digNeed 問 正解するごとに1回。とちゅうの岩は つづきから。あと何問かを返す（0＝ほれる）
    C.digLeft = function (s, n) { return n === s.clear || s.dig[n] ? 0 : Math.max(0, R.digNeed - (s.digok || 0)); };
    C.digStart = function (s, n) { if (s.dig[n]) return s.dig[n]; if (C.digLeft(s, n)) return null; if (n !== s.clear) s.digok -= R.digNeed; return s.dig[n] = { w: C.wall(s), hp: null, got: [] }; };
    // レベルを止めている間（T.held）は、レベルの棒の代わりに「次のごほうびまで」を見せる。1レベル分たまるごとにコイン。画面には、比べている事を出さない
    C.gift = function (s) { var h = s.hero, n = C.need(s), c = 0; if (h.over >= n) delete h.giftF; while (h.over >= n) { h.over -= n; var v = Math.round(n / 2 / 10) * 10, f = FD.list.slice(1), x; c += v; h.gifts = (h.gifts || 0) + v; if (C.gohanRoom(s)) { x = f[(h.gifts / 10) % f.length]; (s.gohan = s.gohan || {})[x.id] = (s.gohan[x.id] || 0) + 1; h.giftF = x.name; } } if (C.ieNow()) return 0; s.coin += c; return c; };
    C.bar = function (s) { var h = s.hero, n = C.need(s), g = T.held(h), v = g ? h.over || 0 : h.exp; return { gift: g, p: Math.max(0, Math.min(1, v / n)), left: Math.max(g ? 1 : 0, n - v) }; };
    C.stoneLeft = function (s) { return s.stone == null ? 0 : Math.max(0, R.stone.need - ((s.solve || 0) - s.stone)); };
    C.stoneHeal = function (s) { if (C.stoneLeft(s) || !C.weary(s)) return false; C.heal(s); s.stone = s.solve || 0; return true; };
    C.heal = function (s) { s.hurt = {}; s.tire = {}; };
    C.weary = function (s) { return ['hero', s.friend].some(function (k) { return C.hpOf(s, k) < C.maxHp(s, k) || C.mpOf(s, k) < C.maxMp(s, k); }); };
    C.innFee = function (s) { var c = Math.round(R.inn.base + R.inn.perLv * (1 + (C.coinMul(s.hero.lv) - 1) / R.coinPerFoeLv)); return s.coin >= c ? c : 0; };   // 宿代。レベル100までは 6＋レベル、上は敵のコインと同じく ゆるく上がる。足りない時は 0（ただで休める）
    C.stay = function (s) { var c = C.innFee(s); s.coin -= c; C.heal(s); return c; };
    // ---- 歩いているときに急に出会う。tile＝今のマスの文字、walked＝前の戦いから歩いた数。出会わなければ null ----
    // 逃げた後の出会いやすさ（0＝出ない〜1＝いつもどおり）。f＝{ at: 逃げた場所, n: それから歩いた数 }、逃げていなければ null
    C.meetEase = function (f, pos) {
      var F = R.meet.flee; if (!f || f.n >= F.long) return 1; if (f.n <= F.quiet || Math.max(Math.abs(pos[0] - f.at[0]), Math.abs(pos[1] - f.at[1])) <= F.near) return 0; return Math.min(1, (f.n - F.quiet) / F.back);
    };
    C.meet = function (s, tile, walked, zone, auto, max, ease, late) {    // auto＝オート中（すぐ出会う）。max＝この歩数まで歩いたら必ず出会う（宿題がある間だけ。rules.json の meet.hw.max。逃げた後は、割合がもとに戻ってから）、ease＝C.meetEase の数（無ければ1）、late＝しばらく問題が出ていない（meet.hw.sec 秒。町を出て meet.hw.step 歩で、必ず出会う）
      var z = ease == null ? 1 : ease, p = (R.meet.rate[tile] || 0) * z, U = R.meet.auto, due = z === 1 && (!!max && walked >= max || !!late && walked >= R.meet.hw.step); if (!due && (!p || walked < (auto ? U.gap : R.meet.gap))) return null; var r = G.rng(nextSeed(s)); r(); if (r() >= (auto ? U.rate * z : p) && !due) return null;
      var ns = zone.nodes.filter(function (n) { return n <= s.clear; }); if (!ns.length || s.hero.won) ns = s.hero.won ? zone.nodes : zone.nodes.slice(0, 1);
      var n = ns[ns.length - 1]; return { n: n, id: W.pick(s, { c: C.chap(s), i: C.foeIdx(s, n), tile: tile }, r) };
    };
    function costs(m) { return !!(m.mp || m.mpr); }
    // MPは C.cost(s, だれ, 技)。画面に出す数もこれ
    C.cost = function (s, who, m) { return G.mpCost(who === 'hero' ? C.heroStats(s) : C.friendStats(s, s.friend), m, R); };
    // ---- わざ。MPのいらない きほんの技＋えらんだ4つまで。えらんでいなければ おまかせ（T.best） ----
    C.kin = function (s, who, id) { return who === 'hero' ? ['hero'] : ['friend', mon(id || s.friend).type, id || s.friend]; };
    // その子だけの技（rules.json の own）。1回目の進化で覚え、2回目の進化で強くなる。威力は、その時のレベルの同じ属性のいちばん強い技から決める
    if (R.own) R.own.list.forEach(function (x) { if (G.find(R.moves, 'w_' + x.id)) return; var m = { id: 'w_' + x.id, who: x.id, own: x.id, lv: 1, pow: 0 }; ['name', 'txt', 'stat', 'shield', 'turns', 'skip', 'up', 'heal', 'to', 'mpr'].forEach(function (k) { if (x[k] != null) m[k] = x[k]; }); if (x.rel) m.type = mon(x.id).type; R.moves.push(m); });
    C.ownMove = function (s, id) {
      var x = R.own && G.find(R.own.list, id), st = C.stage(s, id); if (!x || st < 2) return null; var m = G.find(R.moves, 'w_' + id), U = st > 2 ? R.own.up : { pow: 1, mpr: 1 }, t = mon(id).type;
      m.mpr = x.mpr * U.mpr; if (x.rel) m.pow = Math.round(R.moves.reduce(function (a, y) { return y.who === t && y.pow && y.lv <= s.hero.lv ? Math.max(a, y.pow) : a; }, 0) * x.rel * U.pow); return m;
    };
    // かけ算道場の技（主人公、段ごとに1つ）。強さは9つとも同じ＝その時のレベルで使える剣の技の いちばん強い物。レベルでは覚えない（lv を大きくしておく）
    if (R.dojo) R.dojo.waza.forEach(function (n, i) { var id = 'dj' + (i + 1); if (!G.find(R.moves, id)) R.moves.push({ id: id, who: 'hero', kind: 'sword', dojo: i + 1, name: n, lv: 99999, pow: 0, mp: 1, txt: 'かけ算道場、' + (i + 1) + 'の段の技' }); });
    C.djMoves = function (s) { var t = R.moves.reduce(function (a, m) { return m.who === 'hero' && m.kind === 'sword' && !m.dojo && m.mp && m.pow && ((m.lv || 1) <= s.hero.lv || (s.hero.know || []).indexOf(m.id) >= 0) && (!a || m.pow > a.pow) ? m : a; }, null); return R.moves.filter(function (m) { if (!m.dojo) return false; m.pow = t ? t.pow : 12; m.mp = t ? t.mp : 1; var j = s.dj || {}; return !!(!s.small && j.st && j.st[m.dojo] || j.h5 && j.h5.st[m.dojo]); }); };   // 5さい用（h5）で もらった技は、学年が上がっても残る
    C.basic = function (s, who) { return G.find(R.moves, who === 'hero' ? 'tap' : mon(s.friend).type + '1'); };
    C.known = function (s, who) { var k = C.kin(s, who), o = T.known(s.hero.lv, k); (s.hero.know || []).forEach(function (id) { var m = G.find(R.moves, id); if (m && k.indexOf(m.who) >= 0 && o.indexOf(m) < 0) o.push(m); }); if (who === 'hero' && R.dojo) o = o.concat(C.djMoves(s)); var w = who !== 'hero' && C.ownMove(s, s.friend); if (w) o.push(w); return o.filter(costs).sort(function (a, b) { return (a.lv || 1) - (b.lv || 1); }); };
    C.setKey = function (s, who) { return who === 'hero' ? 'hero' : s.friend; };
    C.setOf = function (s, who) { var l = C.known(s, who), p = s.set[C.setKey(s, who)], o = p ? l.filter(function (m) { return p.indexOf(m.id) >= 0; }) : [], w = l.filter(function (m) { return m.own || m.dojo && s.dj.w === m.dojo; }); if (o.length) return o; o = T.best(l.filter(function (m) { return !m.own && !m.dojo; })); if (w.length && o.length >= R.slots) o.splice(1, 1); return o.concat(w); };   // その子だけの技は、おまかせなら いつも入る。道場の技は、最後に覚えた1つだけ入る
    C.pickMoves = function (s, who, ids) { var k = C.setKey(s, who); if (!ids) delete s.set[k]; else if (ids.length && ids.length <= R.slots) s.set[k] = ids.slice(); };
    C.movesOf = function (s, who) { return [C.basic(s, who)].concat(C.setOf(s, who).sort(function (a, b) { return C.cost(s, who, a) - C.cost(s, who, b) || a.pow - b.pow; })); };
    // おぼえた技を だれが持ち（who）、戦いで使う組に入っているか（on）、組を自分で選んでいるか（own）
    C.moveState = function (s, m) { var w = C.kin(s, 'hero').indexOf(m.who) >= 0 ? 'hero' : 'friend', st = C.setOf(s, w); return { who: w, on: st.some(function (x) { return x.id === m.id; }) || m.id === C.basic(s, w).id, own: !!s.set[C.setKey(s, w)] }; };
    C.learned = function (s, lv0) { return T.newMoves(lv0, s.hero.lv, ['hero']).concat(T.newMoves(lv0, s.hero.lv, C.kin(s, 'friend'))); };
    C.autoFriend = function (s, B) {                                // おまかせ：弱っていたら回復、そうでなければ使えるいちばん強い技
      var ms = C.movesOf(s, 'friend').filter(function (m) { return G.canUse(R, B.friend, m.id); });
      var h = ms.filter(function (m) { return m.heal && G.healTo(B, B.friend, m).some(function (u) { return u.hp < u.s.hp * 0.35; }); })[0];
      if (h) return h.id;
      return ms.filter(function (m) { return m.pow; }).sort(function (a, b) { return b.pow * G.typeRate(R, b.type, B.enemy.type) - a.pow * G.typeRate(R, a.type, B.enemy.type); })[0].id;
    };
    // オート：使える技から選ぶ。治す相手が弱っていれば回復、1回で倒せるなら いちばんMPの少ない技、そうでなければ いちばん効く技
    C.autoPick = function (s, B, who) {
      var u = B[who], ms = C.movesOf(s, who).filter(function (m) { return G.canUse(R, u, m.id); }), h = ms.filter(function (m) { return m.heal && G.healTo(B, u, m).some(function (x) { return x.hp < x.s.hp * 0.35; }); })[0]; if (h) return h.id;
      var l = ms.filter(function (m) { return m.pow; }).map(function (m) { return { id: m.id, d: G.damage(R, u.s, m, B.enemy.s, B.enemy.type) * G.weaponRate(R, u.s, m, B.enemy.type), c: C.cost(s, who, m) }; }), k = l.filter(function (x) { return x.d >= B.enemy.hp; }).sort(function (a, b) { return a.c - b.c; })[0];
      return (k || l.sort(function (a, b) { return b.d - a.d || a.c - b.c; })[0]).id;
    };
    // オートと自分で歩いた時の比べ。1日ごと an・ao・ap（オートの問題・1回目で正解・秒）、mn・mo・mp（自分で）
    C.paceAdd = function (s, day, auto, right) { var d = C.quizDay(s, day), k = auto ? 'a' : 'm'; d[k + 'n'] = (d[k + 'n'] || 0) + 1; d[k + 'o'] = (d[k + 'o'] || 0) + (right ? 1 : 0); };
    C.paceSec = function (s, day, auto, sec) { var d = C.quizDay(s, day), k = auto ? 'ap' : 'mp'; d[k] = (d[k] || 0) + sec; };
    C.pace = function (s, days) { var D = s.quiz.days, l = Object.keys(D).sort().slice(-days), t = function (k) { return l.reduce(function (v, d) { return v + (D[d][k] || 0); }, 0); }; return ['a', 'm'].map(function (k) { return { n: t(k + 'n'), ok: t(k + 'o'), sec: t(k + 'p') }; }); };
    C.copy = function (B) { return JSON.parse(JSON.stringify(B)); };
    // 問題なしの手番：k＝atk（攻撃）・grd（受ける）。rest[設定][k] 回に1回。must（伝説）とボス（テスト）、戦いの最初の攻撃では必ず問題を出す（1問も解かずに勝てないように）。true なら、その手番は問題なし
    // なぞり書き：2回続けて「ちがう」になった子には、うすい線をなぞる形で出す。なぞれたら、次は自分で書いてみる。s.wm＝続けて外れた数（はじめは、今までの合った割合から決める。書いた数が5までの子は0）
    // なぞった字（印 trace）は、覚えた度合いにも、書けた割合にも入れない
    // ひらがな（kn）と漢字（kj）は別々に数える。1・2…続けて外れた数、3…なぞりも外れた：次の1回は、書かずに選ぶ問題
    C.wm = function (s, t) {
      var w = s.wm; if (!w || typeof w !== 'object') w = s.wm = {}; if (w[t] === undefined) { var K = s.hero.kana || {}, n = 0, o = 0, l = s.kanR || []; if (t === 'kn') Object.keys(K).forEach(function (k) { n += K[k].t || 0; o += K[k].o || 0; }); else { n = l.length; o = l.reduce(add, 0); } w[t] = n > 5 && o / n < 0.5 ? 2 : 0; }
      return w[t];
    };
    C.trace = function (s, t) { return C.wm(s, t) > 1; };
    C.wrote = function (s, t, r, traced) { var bad = r.g === 'miss' || r.miss || (r.list || []).some(function (a) { return a.g === 'miss' || a.miss; }), n = C.wm(s, t); s.wm[t] = traced ? bad ? 3 : 1 : bad ? Math.min(2, n + 1) : 0; };   // 言葉は、1字でも「ちがう」なら外れ
    // HPが半分を切った：できている問題を出す
    C.weak = function (s, B) { return !!B && !B.lamp && B.hero.hp < C.maxHp(s, 'hero') / 2; };
    C.restMode = function (s) { return s.restQ && R.rest[s.restQ.m] ? s.restQ.m : 'norm'; };
    // 手書き（受ける番）は、1つの戦いで R.rest.write 回まで（ボス・伝説は boss 回）。あとは、書かなくても受けられる。B.wr＝この戦いで書いた回数
    C.restQ = function (s, B, k, must) {
      var W1 = R.rest.write, md = C.restMode(s); if (k === 'grd' && md !== 'many' && !C.adv(s) && (B.wr || 0) >= (B.lamp || must ? W1.boss : C.kamiOn(s) && !(s.fk && s.fk.n >= R.fuku.day) ? R.fuku.write : W1.n)) return true;
      var v = R.rest[C.restMode(s)][k], q = s.restQ = s.restQ || { m: 'norm' }; q[k] = (q[k] || 0) + 1; if (!v || q[k] < v || must || B.lamp || k === 'atk' && (!B.turn || C.nextForm(s, B).type)) { if (k === 'grd') B.wr = (B.wr || 0) + 1; return false; }   // てきとうに押した後や、続けてまちがえた後は、問題なしで当たる手番を先へのばす
      q[k] = 0; if (k === 'atk') { B.ask = (B.ask || 0) + 1; B.free = (B.free || 0) + 1; } return true;
    };
    C.step = function (B, act, seed) { if (!(B.ask > B.turn)) throw new Error('もんだいを といていない'); return G.step(R, B, act, G.rng(seed)); };

    C.win = function (s, n, id, wild, B) {                                   // 1体に勝った。もらえる物を返す
      if (B.over !== 'win' || !(B.ask > B.turn) || (B.lamp && B.lamp.ok < B.lamp.need)) throw new Error('かっていない'); hara(s, BL.battle);
      var m = mon(id), K = R.tiers[m.tier], boss = C.isBoss(id), md = C.mode(s), coin = C.ieNow() ? 0 : Math.round(K.coin * C.coinMul(C.foeLv(s, n, boss)) * md.coin * (boss ? 1 : W.rate(C.chap(s), id).coin)), pot = s.pot < R.heal.max && G.rng(nextSeed(s))() < R.heal.drop * md.drop;
      s.bag[m.type] += K.mat; s.coin += coin; if (pot) s.pot++; var first = !s.beaten[id]; s.beaten[id] = (s.beaten[id] || 0) + 1; if (!wild) delete s.tries[n];
      C.chuFix(s); if (wild && !boss) C.taleAdd(s, 'calm'); var mc = 0; if (B.mid && C.chuN(s, B.mid.w) <= (B.mid.i || 0)) { (s.chu = s.chu || {})[B.mid.w] = (B.mid.i || 0) + 1; s.chuq = s.solve || 0; if (B.mid.late) s.chul = { w: s.hero.won, n: C.lateN(s) + 1 }; mc = C.ieNow() ? 0 : Math.round(A.tale.coin * R.tiers.s.coin * C.coinMul(s.hero.lv) * md.coin * R.chu.coin); s.coin += mc; }
      if (boss) { T.bossWon(s.hero); if (T.eggGet(s.hero, C.ownKid(s))) news(s, 'egg', '', 'boss'); }
      if (W.kind(id) === 'legend') { W.legendWon(s); if (s.friends.indexOf(id) < 0) { s.friends.push(id); news(s, 'legend', id); } }   // 伝説の子は 勝つと仲間になる（1回だけ）
      // つぎの章へ。経験値は もんだいから入る（C.quizDone）
      [B.hero, B.friend].forEach(function (u) { if (u.hp > 0) G.mpAdd(u, Math.round(u.s.mp * R.mp.win)); }); C.keepHp(s, B);   // 勝って回復したMPも、次の戦いへ持ちこす
      return { coin: coin + mc, pot: pot, type: m.type, mat: K.mat, lv0: B.lv0, lv: s.hero.lv, first: first };
    };
    // へるのは コインだけ。へった数を返す。ボス（テスト）と伝説に負けたときは へらない
    C.lose = function (s, n, wild, B, id) { hara(s, BL.battle); var c = C.ieNow() || (B && B.lamp) || W.kind(id) === 'legend' ? 0 : Math.floor(s.coin * C.mode(s).lose); s.coin -= c; if (!wild && !(B && B.lamp)) s.tries[n] = (s.tries[n] || 0) + 1; return c; };
    // ---- できるようになった日 ---- s.got = { 'ma|段'・'kk|kk01'（教科）・'sn|a03'（3問だけ）・'kj|字'・'kn|字' : 日 }。一度入れたら消さない（子どもの「できたブロック」と、親の成長の画面 seicho.js が使う）
    // 算数・教科＝最後の10問で8問以上＋別の日にも3問、漢字＝日をあけて2回書けた、ひらがな＝別の日にも書けた、3問だけ＝3問とも1回目に正解
    function stOk(x) { return !!x && (x.old ? x.last.length >= R.learn.master.last && x.last.reduce(add, 0) >= R.learn.master.ok && x.other >= R.learn.master.otherDay : T.mastered({ st: { 1: x } }, 1)); }   // old＝前の決まりで「通ったことにした」段。本当に解いた分だけで見る
    function subOk(z) { var m = R.learn.master; return !!z && !!z.l && z.l.length >= m.last && z.l.reduce(add, 0) >= m.ok && z.o >= m.otherDay; }
    function add(a, b) { return a + b; }
    C.unitOk = function (s, b, id) { return b === 'ma' ? stOk(s.hero.st[id]) : b === 'sn' ? !!(s.san && s.san.r && s.san.r[id] && s.san.r[id].ok >= 3) : subOk((s.subSt || {})[id]); };
    C.gotInit = function (s) {                                       // この欄が無い記録に1度だけ作る。いつできたか分からない物は日を空にする（前からできていた物を「この7日の伸び」に数えないため）。始めて7日以内の子だけは、最後に練習した日を入れる
      if (s.got) return s.got; var g = s.got = {}, h = s.hero, w = R.kanji.wait, iso = function (n) { return new Date(n * 864e5).toISOString().slice(0, 10); };
      Object.keys(h.st || {}).forEach(function (k) { if (stOk(h.st[k])) g['ma|' + k] = h.st[k].days.slice(-1)[0] || ''; });
      Object.keys(h.kan || {}).forEach(function (k) { var p = h.kan[k]; if (p.b >= 2) g['kj|' + k] = p.a != null ? iso(p.a) : p.day || iso(p.due - (w[Math.min(p.b, C.fk.DONE)] || 0)); });
      Object.keys(h.kana || {}).forEach(function (k) { if (h.kana[k].w) g['kn|' + k] = h.kana[k].day || ''; });
      var r = s.san && s.san.r || {}; Object.keys(r).forEach(function (k) { if (r[k].ok >= 3 && k[0] === 'a') g['sn|' + k] = r[k].d; });
      var d = Object.keys(s.quiz && s.quiz.days || {}).sort(); if (d.length) { s.since = s.since || d[0]; if (Date.parse(d[d.length - 1]) - Date.parse(d[0]) > 6 * 864e5) Object.keys(g).forEach(function (k) { g[k] = ''; }); } return g;
    };
    function got(s, key, yes, day, tell) { var g = C.gotInit(s); s.since = s.since || day; if (!yes || key in g) return false; g[key] = day; if (tell) news(s, 'got', key); return true; }
    // ---- 手番ごとの もんだい。解かないと こうげきできず、経験値もコインも増えない（C.step と C.win が確かめる） ----
    // r = { step: 段, k: 問題の名前, right: 1回目で合ったか, eased: やさしくしたか, sec: かかった秒, fast: 早すぎる まちがいか }、day = 今日の日付の文字
    // 段と経験値は grow.js（T.answer）が決める。はじめの1問だけ、もらえるキラが変わる。B が無いときは とっくん。入った経験値を返す
    C.newQuiz = function () { return { all: 0, ok: 0, sec: 0, fast: 0, seen: {}, days: {} }; };
    C.quizDay = function (s, day) { var D = s.quiz.days, k = Object.keys(D).sort(); if (!D[day]) { D[day] = { n: 0, ok: 0, sec: 0, play: 0, re: 0, reOk: 0 }; if (k.length >= 90) delete D[k[0]]; } return D[day]; };
    function eggNews(s, o) { if (o.hatch && s.friends.indexOf(o.hatch) < 0) { s.friends.push(o.hatch); news(s, 'hatch', o.hatch); } }   // o.found（はじめ・復習の たまご）は、この後の戦いで落ちる（grow.js の eggYo）
    function grown(s, id) { news(s, 'grow', id); var w = C.ownMove(s, id), p = s.set[id]; if (w && p && p.length < R.slots && p.indexOf(w.id) < 0) p.push(w.id); }
    // 仲間の育つ速さの倍率（お子さんごと）。親のリモコンの値 s.bai（10倍の数）が先、無ければ学年の決まり（rules.json の egg.sodachi.bai）。子どもの画面には出さない
    C.bai = function (s) { var S = R.egg.sodachi || {}, b = S.bai || {}; return s.bai ? s.bai / 10 : b[s.small ? 'y' + s.small.age : 'g' + (s.pack && s.pack.g || '')] || 1; };
    // 5歳の紙の丸つけ：1面＝問題 men 問分。sec＝今回ふえた時間（同じ面・撮り直しで二重に育たないように、時間と同じ数え方）
    C.palMen = function (s, sec, full, day) { if (s.small && sec > 0) pal(s, { mt: 1, day: day, men: ((R.egg.sodachi || {}).men || 1) * Math.min(1, sec / full) }); };
    function pal(s, a) { a.bai = C.bai(s); if (C.evolves(s.friend) && T.palStep(s.hero, s.friend, a)) grown(s, s.friend); }   // いっしょに解いた仲間が育つ
    // a の進化の進みを、仲間の b へ引きつぐ（遠隔の u1〜u4）。解いた数は足し、日数と姿は多い方。a がまだ仲間にいる時は、a の姿ももどさず残す（地図でまた会って仲間になる事がある）。できなければ false で、何も変えない
    C.palPass = function (s, a, b) { var P = s.hero.pal || {}, x = P[a], y = P[b] || { n: 0, d: 0, last: '' }, st = T.stage(s.hero, b); if (!x || a === b || s.friends.indexOf(b) < 0) return false; P[b] = { n: y.n + x.n, d: Math.max(y.d, x.d), last: x.last > y.last ? x.last : y.last, st: Math.max(st, T.stage(s.hero, a)) }; if (s.friends.indexOf(a) < 0) delete P[a]; if (P[b].st > st) grown(s, b); return true; };
    // ---- てきとうに答えても勝てないようにする（数字は rules.json の think） ----
    // 「早い」＝問題を読めないほど早い。疑うのは早い「まちがい」だけで、早い正解は疑わない。r.hasty は画面が C.fastSec で付ける
    // s.rush＝{ n: たまった早いまちがい, m: 続けてまちがえた数（早さは関係なし）, d: 日 }。考えて（早くなく）1回目で合うと 0 にもどる。戦いが変わっても続く
    C.thinkMode = function (s) { return R.think.mode[s.think] ? s.think : s.small ? 'young' : 'norm'; };
    C.fastSec = function (s, len, typed) { var K = R.think, z = Math.max(K.sec.min, Math.min(K.sec.max, K.sec.base + K.sec.per * len)); return (z + (typed ? K.sec.typed : 0)) * K.mode[C.thinkMode(s)].sec; };   // len＝問題の文字の数（ふりがなは除く）
    C.rush = function (s) { return s.rush && s.rush.n || 0; };
    // 敵が落とす たまご（決まりは grow.js の T.eggDrop）。数えるのは C.solved（どこで解いた問題でも1問）と、小学生の 受ける番の漢字など（ui.js）。紙の問題（sub 'pk'）だけは C.packDone で数える（まちがえて閉じ、後で解き終えた時も1問にするため）
    C.eggAsk = function (s, r, day) { T.eggAsk(s.hero, day, r, !!s.small); eggDeta(s, 'tame', T.eggFree(s.hero, C.ownKid(s), day, !!s.small, s.playSec), 'tame'); };
    function eggDeta(s, w, k, id) { if (k === 'k') news(s, 'egg', id === 'drop' ? 'drop' : '', w); if (k === 't') { var gift = C.tano(s); if (gift) news(s, 'tano', gift); } return k; }
    C.eggMotsu = function (s, id, day) { return id && (C.isBoss(id) || W.kind(id) === 'legend') ? '' : T.eggMotsu(s.hero, C.ownKid(s), day, !!s.small); };   // 今 勝ったら たまごが落ちるか（'k'・'t'・''）。画面には出さない（点検用）
    C.eggKachi = function (s, day, cave) { var K = R.egg.drop.kachi; T.eggKachi(s.hero, day, !!s.small, Math.floor(Date.now() / 1000), cave ? K.cave : K.win); };   // 問題なしの時間に勝った。C.eggDrop の前に呼ぶ
    C.eggSoon = function (s, day) { var n = T.eggNeed(s.hero, day, !!s.small), e = s.hero.egg; return T.eggKind(s.hero, day, !!s.small) === 'k' && (e.wait || 0) >= R.egg.drop.hold ? 0 : Math.max(1, Math.ceil(n - e.q)); };   // あと何問で 次が落ちるか。まっている たまごが多い時は 0
    // 敵を倒した時に1回（外・洞窟・宿題の戦い・家の外）。返す物は T.eggDrop と同じ。出たら s.news に入る（id＝'drop' は敵が落とした物）
    C.eggDrop = function (s, id, day) { if (s.hero.egg) s.hero.egg.nw = 0; if (id && (C.isBoss(id) || W.kind(id) === 'legend')) return ''; var y = s.hero.egg && s.hero.egg.yo, w = y && y[0], k = T.eggDrop(s.hero, C.ownKid(s), day, !!s.small, s.playSec); return eggDeta(s, w === 'review' ? 'rev' : w, k, 'drop'); };
    // おたのしみの たまごの中身：ごはんと家具を かわりばんこ。出た時に もう持ち物へ入れる（見る前に閉じても なくならない）。返す物＝ごはんの番号 か 'k:家具の名前' か 'c:コイン'
    C.tano = function (s) {
      var e = s.hero.egg = s.hero.egg || { all: 0, wait: 0, rev: 0, day: "", id: "", n: 0 }, n = e.tn = (e.tn || 0) + 1, rand = G.rng(nextSeed(s)), l = Object.keys(R.kagu.coin).filter(function (k) { return C.kaguN(s, k) < 2; }), f = FD.list.slice(1), x, m = Math.min.apply(null, l.map(function (k) { return C.kaguN(s, k); }));
      l = l.filter(function (k) { return C.kaguN(s, k) === m; }); if (n % 2 && l.length || !C.gohanRoom(s) && l.length) { x = l[Math.floor(rand() * l.length)]; (s.kagu = s.kagu || {})[x] = C.kaguN(s, x) + 1; return 'k:' + x; }
      if (C.gohanRoom(s)) { x = f[Math.floor(rand() * f.length)].id; (s.gohan = s.gohan || {})[x] = (s.gohan[x] || 0) + 1; return x; } if (C.ieNow()) return null; s.coin += 50; return 'c:50';
    };
    C.thinkLog = function (s, B, r, day) {
      var K = R.think, M = K.mode[C.thinkMode(s)], u = s.rush && s.rush.d === day ? s.rush : s.rush = { n: 0, m: 0, d: day }; if (r.quit) return; u.m = r.right ? 0 : (u.m || 0) + 1; u.e = r.right && r.early ? (u.e || 0) + 1 : 0;
      if (r.hasty && !r.right) { u.n++; if (M.flee && !B.lamp && u.n >= K.flee) { B.flee = true; u.n = K.type; } if (B.lamp) u.n = Math.min(u.n, K.type); } else if (r.right && !r.early) u.n = 0; else if (u.e >= K.early) { u.n = Math.max(0, u.n - 1); u.e = 0; }   // r.early＝早い正解（まぐれかもしれないので 0 にはもどさない。K.early 回続いたら1つ減らす）。ボスの分は、次の戦いですぐ にげる数までは ためない
    };
    // つぎの問題の形。type＝選ぶ形をやめて数字を入れる、help＝途中を空欄にした考え方つきで出す（段は続けて外れた時に naoshi.js が下げるので、ここでは下げない）（続けてまちがえた子を助け、ゆっくり当てずっぽうの子も勝てなくする）。ボスでは help なし
    C.nextForm = function (s, B, day) { var K = R.think, u = s.rush && !(day && s.rush.d !== day) ? s.rush : {}, young = C.thinkMode(s) !== 'norm', h = !young && !(B && B.lamp) && (u.m || 0) >= K.help; return { type: !young && (u.n || 0) >= K.type || h, help: h }; };
    // 問題だけを先に見せる（本人 2026-12-29「短い間 伏せても、待っているだけで考えない。逆に出さない方がいい」）。C.readWait＝選ぶ札をまだ出さず、子どもが「わかった！」を押したら出す（はじめから出す時は null）。voice＝問題を声で読むか、cap＝押さなくても出す秒（止まってしまわないように）
    // C.readLog＝1回目の答えを数える（sec＝問題が出てから答えるまでの秒。「わかった！」をすぐ押して適当に選んでも、早いまちがいに数える）
    function readLow(s) { return !!(s.pack && s.pack.g && s.pack.g <= R.think.read.school); }
    function readDay(s, day) { if (!s.rd || s.rd.d !== day) s.rd = { d: day, n: readLow(s) ? 1 : 0, ok: 0, k: [], h: 0 }; return s.rd; }
    C.readWait = function (s, key, text, day) {
      var K = R.think.read, D; if (s.small || C.thinkMode(s) === 'off') return null; D = readDay(s, day); if (D.k.indexOf(key) >= 0 || C.readLook(text)) return null;   // 一度見た問題は、もう考えたので、はじめから出す
      return { voice: D.n >= (readLow(s) ? 1 : K.needs), cap: K.cap };
    };
    // 選ぶ物を見ないと考えられない問題か（「正しいのは どれ？」など）
    C.readLook = function (t) { return /どれ(?!だけ|くらい|ぐらい|ほど)|どっち|どの(?!くら|ぐら)|(つぎ|次)の ?(中|なか|うち)|正し|ただし(?![、，])|ふさわし|(まちが|間違)(って ?い|い(は|の|が|を))|(で|じゃ|に) ?ない (もの|物)|なかまは|ページに ?ある|ならんで ?いる ?(言葉|ことば)|いけない ?(もの|物)|えら[ぶびん]|選[ぶびん]|あてはま|当てはま|[合あ]う *(もの|物)|[合あ]って いる *|[合あ]っている/.test(String(t || '')); };
    C.readLog = function (s, key, len, right, sec, day) {
      var K = R.think.read, D; if (s.small) return; D = readDay(s, day); if (D.k.indexOf(key) < 0) D.k = D.k.concat(key).slice(-40);
      var fast = sec < C.fastSec(s, len, false); if (right) { if (++D.ok >= K.clear) D.n = D.ok = 0; if (!fast) D.h = Math.max(0, (D.h || 0) - 1); } else { D.ok = 0; if (fast) { D.n = Math.min(3, D.n + 1); D.h = Math.min(R.think.type, (D.h || 0) + 1); } }
    };
    // 読まずに押したまちがいが R.think.type 回たまった（D.h）。レースの前の問題は、数で答えられる物なら、選ぶ形をやめて数字を入れる形にする。よく見て合うと1つ減る（早い正解は、まぐれかもしれないので減らさない）
    C.readType = function (s, day) { return !s.small && C.thinkMode(s) === 'norm' && !!s.rd && s.rd.d === day && (s.rd.h || 0) >= R.think.type; };
    // 早い答えと見る秒。1台を分けるレースのように、人ごとに自分で数える所で使う
    C.readPace = function (s, len) { return { fast: C.fastSec(s, len, false), needs: R.think.read.needs }; };
    C.waitSec = function (s, r) { return C.thinkMode(s) !== 'norm' ? 0 : r.hasty ? R.think.wait.fast : R.think.wait.slow; };   // まちがえた後、考え方を見せて 次を押せない秒数
    // 攻撃の当たり方。r.again＝1回目はまちがえ、空欄つきの2回目に「数字を入れて」合った。返す物はそのまま act に足す
    C.hitOf = function (s, B, r) {
      var H = R.think.hit; if (!r) return {}; if (C.thinkMode(s) !== 'norm') return r.right ? {} : { miss: true };   // 小さい子は 今までどおり
      if (r.help && r.right) return { weak: H.hint }; if (!r.right) return r.again && !r.hasty && !B.lamp ? { weak: H.again } : { miss: true };
      return B.lamp ? {} : r.eased ? { weak: H.eased } : r.hint ? { weak: H.hint } : {};
    };
    C.flee = function (s, B) { B.over = 'flee'; hara(s, BL.battle); };   // 敵がにげる。もらえる物が無いだけで、コインは減らず、HPもそのまま（「倒れない」と同じ考え）
    // ---- 小さい子（3〜6さい、s.small）の冒険。問題は chiisai.js の1問 ----
    // もう冒険を進めた記録か（小さい子の入口だけで遊んでいた記録は false）
    C.played = function (s) { return s.hero.lv > 1 || s.hero.exp > 0 || s.clear > 0 || s.friends.length > 1 || !!s.pos || !!(s.quiz && s.quiz.all) || Object.keys(s.homes || {}).length > 0; };
    // 前の「小さい子の入口」で遊んでいた記録を、冒険へ移す時の直し（入口は 12-27 本人の指示で、だれにも出さない）。進めた記録は、はじめの話にもどさず、そのまま続ける。?v=64・65 で外れた仲間（家を建てた子・途中で会った子・伝説の子）は、残っている記録から戻す
    C.advFix = function (s) {
      if (!s.small) return; var S = s.small, old = !S.adv; if (old) { C.Small.adv(S); s.opt.auto = true; }
      if (C.played(s)) delete S.mv; else if (old && s.friend) S.mv = 1;
      if (!S.mv) Object.keys(s.homes || {}).concat((s.log || []).filter(function (e) { return e.k === 'join'; }).map(function (e) { return e.n; }), Object.keys(s.beaten || {}).filter(function (id) { return s.beaten[id] && W.kind(id) === 'legend'; })).forEach(function (id) { if (mon(id) && s.friends.indexOf(id) < 0) s.friends.push(id); });
    };
    // 毎日の問題の計画（keikaku.js）。5・6さい の冒険だけ。入らなければ false
    C.setPlan = function (s, t) { var S = s.small, of = function (k) { return C.Yubi.KINDS.indexOf(k) >= 0 ? C.Yubi : null; }; return C.Plan.can(S) && C.Plan.set(S, t, function (k) { return of(k) ? C.Yubi.level(S, k) : S.lv[k] || 0; }, function (k) { return (of(k) || C.Small).max(S, k); }); };
    C.adv = function (s) { return !!s.small; };   // 小さい子の問題（chiisai.js）で遊ぶ子か
    // その日の、いちばん上の段。「べつの もんだい」が続いて下げた日は、下げた段より上へは上げない（次の日に元へもどる）
    function smallMax(S, kind, day) { var m = (C.Yubi.KINDS.indexOf(kind) >= 0 ? C.Yubi : C.Small).max(S, kind), z = S.sk && S.sk[kind]; return z && z.d === day && z.dn ? Math.min(m, z.cap) : m; }
    // 線の問題を「べつの もんだい」で飛ばした時。同じ種類を続けて level.skip 問 飛ばしたら1つ下の段へ。1日に level.skipMax 段まで。S.sk[種類]＝{ d 日, n 続けて飛ばした数, dn 今日下げた段の数, cap 今日の上限の段 }。下げたら true
    C.smallSkip = function (s, kind, day) {
      var S = s.small, w = S.sk = S.sk || {}, z = w[kind], V = R.learn.level, at = C.Yubi.level(S, kind), f = S.fl && S.fl[kind]; if (!z || z.d !== day) z = w[kind] = { d: day, n: 0, dn: 0 };
      if (++z.n < V.skip) return false; z.n = 0; if (z.dn >= V.skipMax || at < 1) return false; z.dn++; S.lv[kind] = z.cap = at - 1; if (f) { f.run = f.bad = 0; delete f.up; } return true;
    };
    // 1問の結果は、全部ここを通す（段の上げ下げ・日ごとの回数）。r＝{ ok 1回目で合ったか, sec 秒, lv 出した時の段, k 問題を見分ける字 }
    C.smallDone = function (s, kind, r, day) {
      var S = s.small, w = S.fl = S.fl || {}, z = w[kind] = w[kind] || {}, Y = C.Yubi, yb = Y.KINDS.indexOf(kind) >= 0, d = S.day; if (!d || d.d !== day) d = S.day = { d: day, k: {} }; d.k[kind] = (d.k[kind] || 0) + 1;
      S.lv[kind] = T.nao.level(z, yb ? Y.level(S, kind) : S.lv[kind], smallMax(S, kind, day), r.ok, r); if (S.sk && S.sk[kind]) S.sk[kind].n = 0; S.last = (S.last || []).concat(r.ok ? 1 : 0).slice(-R.learn.master.last);   // 種類ごとに、続けて外れたら下へ、続けて合ったら上へ（naoshi.js）
    };
    // 線つなぎ（点つなぎ・かずつなぎ）を、1回もまちがえずにできた時のコイン。画面の札に出す数も、ここから。S.ik＝{ 種類: 1回でできた数 }（0の間は、やる前に見本を見せる）
    C.ikCoin = function (kind) { var V = R.learn.ikkai; return V && V.kinds.indexOf(kind) >= 0 && !C.ieNow() ? V.coin : 0; };
    C.ikGet = function (s, S, kind) { var n = C.ikCoin(kind); if (n) { s.coin += n; S.ik = S.ik || {}; S.ik[kind] = (S.ik[kind] || 0) + 1; } return n; };
    // 冒険の中の1問。経験値・たまご・仲間・合体のゲージ・ボスのランプは、ほかの学年と同じに進む。算数の段の記録には入れない
    C.smallFight = function (s, B, r, day) {
      var S = s.small, q = s.quiz, d = C.quizDay(s, day), h = s.hero, e = Math.round(R.learn.exp * (r.right ? 1 : R.learn.fixed)), k = 'small|' + r.small, a = { step: T.top(h), k: k, right: r.right, day: day, quit: r.quit, sec: r.sec }, o = {}, was = h.seen[k], od = !!S.at && S.at !== day;
      delete s.pend; if (r.right) C.taleAdd(s, 'solve'); C.solved(s, r, day); q.all++; d.n++; q.sec += r.sec; d.sec += r.sec; if (r.right) { q.ok++; d.ok++; }
      if (S.at && S.at !== day) h.seen[k] = { d: S.at, n: 1 }; try { o = T.eggStep(h, a, C.ownKid(s)); } catch (x) { console.error(x); } if (was) h.seen[k] = was; else delete h.seen[k]; S.at = S.at || day;   // 次の日からは「おさらい」として、たまごがもらえる
      W.quiz(s, a, o.rev); eggNews(s, o); C.smallDone(s, r.small, { ok: r.right, sec: r.sec, lv: r.lv, k: r.k }, day);
      if (S.last.length >= R.learn.master.last && S.last.reduce(add, 0) >= R.learn.master.ok) h.pass = h.won;   // 最後の10問で8問合えば、ボスにいどめる
      sodate(s, r.small === 'kotoba' ? 'kk' : 'ma', r, day, false, od); T.gain(h, e); T.fuseAdd(h, a); pal(s, a); if (B) { if (B.lamp) T.bossAnswer(B, r.right); B.ask = (B.ask || 0) + 1; } return e;
    };
    C.quizDone = function (s, B, n, r, wild, day) {
      if (r.sub === 'pk') return B ? C.subFight(s, B, r, day) : C.packDone(s, r, day);   // 紙の問題に替わっていた時（ui.js の quizBox）
      if (r.small) { if (!r.quit) C.owAdd(s, 'sm|' + r.k, r.right, day); return C.smallFight(s, B, r, day); }
      var q = s.quiz, d = C.quizDay(s, day), e, good = r.right && !r.eased && !r.hint; delete s.pend; if (good) C.taleAdd(s, 'solve'); C.solved(s, r, day); if (!r.quit && !r.probe) C.owAdd(s, 'ma|' + r.k, r.right, day); q.all++; d.n++; q.sec += r.sec; d.sec += r.sec; if (good) { q.ok++; d.ok++; } if (r.fast) q.fast++; if (B) C.thinkLog(s, B, r, day);
      sodate(s, 'ma', r, day, s.hero.miss.indexOf(r.step + '|' + r.k) >= 0 && !!q.seen[r.k] && q.seen[r.k] !== day, !!q.seen[r.k] && q.seen[r.k] !== day);
      if (q.seen[r.k] && q.seen[r.k] !== day) { d.re++; if (good) d.reOk++; } q.seen[r.k] = day;   // 前に出たのとは別の日に、また出た
      var a = { step: r.step, k: r.k, sec: r.sec, right: r.right, eased: r.eased, hint: r.hint, day: day, quit: r.quit, same: r.same, hasty: !!r.hasty && !r.right, early: !!r.early, boss: !!(B && B.lamp) || !!r.probe, probe: !!r.probe, noexp: !!r.hasty && !r.right && C.rush(s) >= R.think.type && C.thinkMode(s) === 'norm' }, o = {}; try { o = T.eggStep(s.hero, a, C.ownKid(s)); } catch (x) { console.error(x); }   // たまごは T.answer より先（おさらいの問題かを見分けるため）
      W.quiz(s, a, o.rev);
      eggNews(s, o);
      if (!r.same && !r.probe) T.nao.done(s, 'ma|' + r.step + '|' + r.k, good, day, r.k); C.gotInit(s); e = T.answer(s.hero, a); got(s, 'ma|' + r.step, stOk(s.hero.st[r.step]), day, true); s.best = s.best || {}; s.best[r.step] = Math.max(s.best[r.step] || 0, s.hero.st[r.step].last.reduce(add, 0)); T.fuseAdd(s.hero, a); pal(s, a);
      if (B) { if (B.lamp) T.bossAnswer(B, r.right); B.ask = (B.ask || 0) + 1; } return e;
    };
    // まちがえたら すぐに書きとめ（s.pend）、合う前に やめた・よみこみなおした ときも、次に開いたときに まちがいとして のこす
    C.pend = function (s, r, day) { var p0 = s.pend, h0 = r.sub === 'pk' && p0 && p0.k === r.k && (p0.like || '') === (r.like || '') && p0.hasty; s.pend = { sub: r.sub, like: r.like, bu: r.bu, probe: r.probe, step: r.step, k: r.k, sec: r.sec, fast: r.fast, eased: r.eased, hint: r.hint, hlog: r.hlog, hasty: r.hasty || h0, fight: r.fight, right: false, quit: true, day: day }; };
    C.settle = function (s) { var r = s.pend; if (r && r.hlog && C.hintLog) C.hintLog(s, r.hlog); if (r && r.fight) C.thinkLog(s, {}, Object.assign({}, r, { quit: false }), r.day); if (r) (r.sub ? C.subDone(s, r, r.day) : C.quizDone(s, null, 0, r, true, r.day)); if (r && r.probe) C.sg.done(s, r.sub || 'ma', r.step, false, r.day, r.fast || r.hasty); };
    // ---- 教科の問題（国語・理科・社会・英語）。子ども1人ずつ、教科ごとに「始める段」を持つ ----
    // s.sub[教科] = { at: 段の番号（0〜、C.subIds の並び）, on: 出すか, last: 今の段の最近10問, miss: まちがえた問題 }
    C.SUBS = { kk: '国語', ri: '理科', sh: '社会', en: '英語' };
    C.subIds = function (b) { return K ? K.ids.filter(function (i) { return i.slice(0, 2) === b; }) : []; };
    C.setSub = function (s, b, at, on) { s.sub = s.sub || {}; s.sub[b] = { at: at, on: on, last: [], miss: (s.sub[b] || {}).miss || [] }; };
    C.initSub = function (s, g) {                                    // 学年を選んだときの始まり。その学年の段が無い教科（1・2年の理科など）は出さない
      Object.keys(C.SUBS).forEach(function (b) { var l = C.subIds(b), i = l.map(function (x) { return K.grade[x]; }).indexOf(g); C.setSub(s, b, Math.max(0, i), i >= 0); });
    };
    C.subOn = function (s) { return Object.keys(C.SUBS).filter(function (b) { return s.sub && s.sub[b] && s.sub[b].on && C.subIds(b).length; }); };
    // ---- 写真から作った問題（pack.js）。s.pack = { g: 学校の学年（0＝出さない）, st: { まとまりの番号: { 問題の番号: { r: 1回目で合った日の数, d: 最後の日, n: 解いた回数, w: まちがえた回数 } } } }
    // 1回目で合うと、別の日にもう一度出て、また合えば終わり。まちがえた問題は、次の日から、合うまで出る
    C.packs = function () { return []; };                            // ui.js が Pack.all に替える
    // p.w＝この端末で だれか1人のために撮った紙。その子（s.pack.own に番号がある子）だけに出す
    // 食べている紙・解きかけの紙を先に。同じ問題の紙が2枚届いた時に、解いた分が消えないように（packDue は、先の紙の方だけを数える）
    // その子に出す紙：自分で撮った紙（own）と、学校の学年が同じ紙。始めた紙は、学年の設定が下に変わっても消さない
    // 小さい子（3〜6さい）には、自分で撮った紙・学年が残っている時も、1問も出さない（字が読めない。本人 12-29）。紙と記録は消さない
    // 1冊を少しずつ届けた本（p.hon）は、ページの順に、1日に決めた数だけ出す。始めたページは消さない。きのうまでに終わったページの次から数え、今日終わったページも今日の数に入れる（終わっても、次のページは明日）
    C.kyou = function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };   // ui.js が today に替える
    // 問題の文から、どの紙の何番かを引く表。紙の並びが替わった時だけ作り直す（何百ページたまっても、毎回は全部を見ない）
    var IX = null, IP = null; function idx() { var P = C.packs(); if (IP === P) return IX; IX = Object.create(null); IP = P; P.forEach(function (p) { p.q.forEach(function (x, i) { if (x) { var k = x[0] + '|' + x[1]; (IX[k] = IX[k] || []).push([p.id, i]); } }); }); return IX; }
    function honDake(s, l) {
      var H = l.filter(function (p) { return p.hon; }), day, st, T, V, N = {}; if (!H.length) return l; day = C.kyou(); st = s.pack.st; H.sort(function (a, b) { return a.hon.i - b.hon.i; }).forEach(function (p) { N[p.g + p.hon.b] = p.hon.n; });
      // 同じ問題は1つのページでしか出ない（packDue の had）ので、ほかの紙で解いた物も、終わりに数える
      function done(x) { if (!T) { T = idx(); V = {}; l.forEach(function (p) { V[p.id] = 1; }); } return T[x[0] + '|' + x[1]].some(function (a) { return V[a[0]] && st[a[0]] && st[a[0]][a[1]]; }); }
      var ok = {}, nw = {}; H.forEach(function (p) { if ((s.pack.h1 || {})[p.id] === day) { nw[p.id] = ok[p.id] = 1; N[p.g + p.hon.b]--; } });   // 今日進んだページを、先に今日の数に入れる（通信がおくれて、後のページが先に届いた日も、増えない）
      H.forEach(function (p) {
        var S = st[p.id], k = p.g + p.hon.b; if (S) ok[p.id] = 1; if (nw[p.id] || !(N[k] > 0)) return; var end = p.q.every(function (x, i) { return !x || S && S[i] || done(x); });
        if (!end) { N[k]--; ok[p.id] = 1; }
      }); return l.filter(function (p) { return !p.hon || ok[p.id]; });
    }
    C.packOf = function (s) { var g = s.pack && s.pack.g, o = s.pack && s.pack.own || {}, sa = s.pack && s.pack.sa || {}, on = function (p) { return s.ow && s.ow.p === p.id ? 3 : sa[p.id] ? 2 : s.pack.st[p.id] ? 1 : 0; }; return s.pack && !s.small ? honDake(s, C.packs().filter(function (p) { return o[p.id] || !p.w && (p.g === g || p.g > g && s.pack.st[p.id]); })).sort(function (a, b) { return on(a) !== on(b) ? on(b) - on(a) : (o[a.id] || 0) !== (o[b.id] || 0) ? (o[b.id] || 0) - (o[a.id] || 0) : a.hon || b.hon ? (a.hon ? a.hon.i : 0) - (b.hon ? b.hon.i : 0) : a.d < b.d ? 1 : a.d > b.d ? -1 : a.id < b.id ? 1 : -1; }) : []; };
    // お手本を見た問題。画面の変数ではなく記録に持つ（「もどる」・遊びをやめて続きから、でも消えない）。s.pack.mt＝{ d: 日, k: { 問題: 1 見てまだ解いていない・2 見て解いた } }。一度でも見たら、その日は消さない（まちがえても、答え方の設定を変えても）
    C.mitaOf = function (s, k, day) { var m = s.pack && s.pack.mt; return m && m.d === day && m.k[k] || 0; };
    C.mitaSet = function (s, k, day, v) { if (!s.pack) return; var m = s.pack.mt; if (!m || m.d !== day) m = s.pack.mt = { d: day, k: {} }; m.k[k] = v; };
    // 同じ問題（文と答えが同じ）を、今日 元の形で何回解いたか。撮り直して別の番号になった同じ面も、合わせて数える
    C.kamiKai = function (s, p, i, day) { var k = s.kq, c = k && k.d === day && k.c, x = p && p.q[i], T, n = 0; if (!c || !x) return 0; T = idx()[x[0] + '|' + x[1]]; if (!T || !T.some(function (a) { return a[0] === p.id; })) return c[p.id + ':' + i] || 0; T.forEach(function (a) { n += c[a[0] + ':' + a[1]] || 0; }); return n; };
    // もう 1日の回数（R.pack.cap＝2回）に とどいたか。とどいた問題は、どこから出す時も 元の形では出さない（本人「同じ問題は1日2回まで」。Astra3 2027-01-02）
    C.kamiSu = function (s, p, i, day) { return C.kamiKai(s, p, i, day) >= (R.pack.cap || 2); };
    // 数を変えた類題が作れる問題か（計算だけ）。作れない物は、2回解いたら その日は もう出さない
    var NT = {}, PK = function () { return typeof module !== 'undefined' ? require('./pack.js') : root.Pack; };
    C.nita = function (p, i) { var x = p && p.q[i], k = x && p.id + ':' + i + '|' + x[0]; if (!x || !PK()) return false; if (p.fam) return !!PK().like(p, i, Math.random); return NT[k] == null ? NT[k] = !!PK().like(p, i, Math.random) : NT[k]; };
    C.packDue = function (s, day) {                                  // 今日やる問題。新しい物→まちがえた物→別の日の確かめ。今日まちがえた物（z.m）は、その場で直したら今日は終わり（直す前にやめた物 z.q は、今日も出る）。答えを見た直後ではなく、次の日に もう一度
      var l = [], had = {}, PS = C.packOf(s); PS.forEach(function (p) { var S = s.pack.st[p.id] || {}; if (GK.of(s, p.id)) return GK.due(s, p, day, PS).forEach(function (x) { l.push({ p: p, i: x[0], o: x[1] ? 1 : S[x[0]] ? 1 : 0, n: S[x[0]] ? S[x[0]].n : 0 }); }); p.q.forEach(function (x, i) { var z = S[i]; var h = x && x[0] + '|' + x[1]; if (!x || had[h] && had[h] !== p.id) return; had[h] = p.id; if (C.kamiSu(s, p, i, day) && !C.nita(p, i)) return;   // 同じ問題が2つのまとまりにあっても、1つに数える。今日もう2回解いて、類題も作れない物は、次の日へ
        if (!z || z.v !== day && (z.m !== day || z.q) && (z.r < 1 || (z.r < R.pack.days && z.d < day))) l.push({ p: p, i: i, o: !z ? 0 : z.r < 1 ? 1 : 2, n: z ? z.n : 0 }); }); });
      return l.sort(function (a, b) { return a.o - b.o || a.n - b.n; });
    };
    C.packCount = function (s, p) { var S = s.pack && s.pack.st[p.id] || {}, g = GK.of(s, p.id), l = g ? g.q[p.id] : p.q.map(function (x, i) { return x ? i : -1; }).filter(function (i) { return i >= 0; }); return { n: l.length, did: l.filter(function (i) { return S[i]; }).length, ok: l.filter(function (i) { return S[i] && S[i].r > 0; }).length, miss: l.filter(function (i) { return S[i] && S[i].w; }) }; };
    // ---- 小学生には、食べさせた紙の問題だけを出す ----
    // 紙が1枚でもある小学生か。小さい子と、紙なしで始めた大人は、ゲームが用意した問題のまま
    C.kamiOn = function (s) { return !s.small && !s.oya && !(s.opt && s.opt.nokami) && !!s.pack && C.packOf(s).length > 0; };
    // s.kq＝今日、紙の問題を答えた様子。a 答えた問題・n 宿題のほかに出し直した回数・last 直前の問題
    function kq(s, day) { var k = s.kq; return k && k.d === day ? k : s.kq = { d: day, a: {}, n: {}, last: '' }; }
    // 宿題を解き終わった後に出す順：まちがえた問題（まだ別の日に合っていない物）→ 類題（今日の紙から、足りなければ前の日の紙も。like＝数を変えられる物は変える）。少なく出した物が先、直前と同じ物は最後
    // 同じ問題（数も同じ）は1日 cap 回まで。宿題で解いた1回目も数える。とどいた物は、数を変えた類題だけにし、類題も作れない物は出さない。1つも残らなければ空（C.kamiNai）
    C.kamiMore = function (s, day, rand) {
      var K = kq(s, day), o = s.ow || {}, l = C.packOf(s), miss = [], more = [], eat = l.filter(function (p) { return o.d === day && (o.p === p.id || (o.b || []).indexOf(p.id) >= 0); }), top = l.reduce(function (a, p) { return p.d > a ? p.d : a; }, ''); if (!eat.length) eat = l.filter(function (p) { return p.d === top; });
      function sel(p, i, like) { var g = GK.of(s, p.id); return !g || GK.dase(s, p.id, i, like) && (!!g.q[p.id] && g.q[p.id].indexOf(i) >= 0 || !!(s.pack.st[p.id] || {})[i]); }   // 学校の宿題は、選んだ にた問題（と、出し終えた復習）だけ
      function put(to, p, i, like, ato) { if (!sel(p, i, like)) return; var k = p.id + ':' + i; to.push({ p: p, i: i, like: like, v: (ato || 0) + (K.n[k] || 0) + (K.last === k ? 1000 : 0) + rand() * 0.9 }); }
      l.forEach(function (p) { var S = s.pack.st[p.id] || {}; p.q.forEach(function (x, i) { if (x && S[i] && S[i].w && S[i].r < 1 && (K.n[p.id + ':' + i] || 0) < R.pack.again) put(miss, p, i, false); }); });
      eat.forEach(function (p) { p.q.forEach(function (x, i) { if (x) put(more, p, i, true); }); });
      // 今日の紙が少ない日に、同じ数問だけが何度も回らないように（4問で1問が12回出た。2026-12-31）：今日の分を R.pack.kyou 回ずつ出し直した後は、前の日に解いた紙の問題も混ぜる
      l.forEach(function (p) { var S = s.pack.st[p.id] || {}; if (eat.indexOf(p) < 0) p.q.forEach(function (x, i) { if (x && S[i] && !(S[i].w && S[i].r < 1)) put(more, p, i, true, R.pack.kyou); }); });
      var by = function (a, b) { return a.v - b.v; }; miss.sort(by); more.sort(by); var z = miss.length === 1 && miss[0].v >= 1000 ? more.concat(miss) : miss.concat(more), z2 = [], z3 = [], ru = {}, na = function (q) { return q.p.id + ':' + q.i !== K.last; };
      z.forEach(function (q) { var k = q.p.id + ':' + q.i; if (!C.kamiSu(s, q.p, q.i, day)) return z2.push(q); if (ru[k] || !C.nita(q.p, q.i) || !sel(q.p, q.i, true)) return; ru[k] = 1; z3.push(q.like ? q : Object.assign({}, q, { like: true })); });
      // 残りの回数が、ほかの全部の残りより多い1問は、先に出す。後に残すと、最後にその問題だけが続けて2回出る（紙が少ない日、2027-01-02）
      var nk = {}, sum = 0, big; z2.forEach(function (q) { var k = q.p.id + ':' + q.i; if (nk[k] == null) sum += nk[k] = Math.max(1, (R.pack.cap || 2) - C.kamiKai(s, q.p, q.i, day)); }); big = z2.filter(function (q) { var k = q.p.id + ':' + q.i; return k !== K.last && nk[k] * 2 > sum; })[0];
      if (big) z2 = [big].concat(z2.filter(function (q) { return q !== big; })); return z2.filter(na).concat(z3.filter(na), z2.filter(function (q) { return !na(q); }), z3.filter(function (q) { return !na(q); }));   // 2回に とどいていない物 → とどいた物の類題 → 直前と同じ物
    };
    // 紙はあるのに、今日 出せる問題が1つも残っていない（どれも2回解いて、類題も作れない）。今日の分は そこで終わり（C.owDay）、画面は 紙の時間と同じ「問題なし」で進む（ui.js の himaA・himaB）
    var NM = {};   // 1問 答えるか 紙が替わるまで、同じ答え（毎回は全部の紙を見ない）
    C.kamiNai = function (s, day) {
      var c = s.kq && s.kq.d === day && s.kq.c, o = s.ow && s.ow.d === day ? s.ow : {}, n = 0, k, P; if (!c) return false; for (k in c) n += c[k]; if (!n || !C.kamiOn(s)) return false;
      P = C.packs(); k = [day, n, s.solve || 0, o.p || '', (o.b || []).join(), (o.rt || []).join(), o.at || '', s.pack.g].join('|'); if (NM.s === s && NM.P === P && NM.k === k) return NM.v;
      NM = { s: s, P: P, k: k, v: !owList(s, day, o.p || '').length && !C.kamiMore(s, day, Math.random).length }; return NM.v;
    };
    // 時間のかかった問題の次だけ、いちばん軽い物を先頭に（C.owNow・C.kamiMore の並びに使う。数は変えない）
    C.karui = function (s, l, day) { return KR.karui(s, l, day, R.karumi, function (z) { return { k: z.p.id + ':' + z.i, x: z.p.q[z.i] }; }, String(s.ow && s.ow.d === day && s.ow.at || '').slice(3)); };
    C.kamiLeft = function (s) { var k = s.hero.kp; return Math.max(1, R.pack.door - (k && k.w === s.hero.won ? k.n : 0)); };   // ボスの扉まで、あと何問
    // 紙の問題でも、たまご・仲間・頼みごと・ボスの扉が進む。扉に数えるのは、1回目で合った物を、同じ問題は1日1回だけ
    function kazoeK(s, r, day) { if (r.quit || r.like || r.bu || !C.kamiOn(s)) return; var K = kq(s, day); K.c = K.c || {}; K.c[r.k] = (K.c[r.k] || 0) + 1; }   // 元の形で解いた回数。まちがえて とじ、開き直して解き終えた1問も1回
    function paperStep(s, r, day, more, old) {
      if (!C.kamiOn(s)) return; var K = kq(s, day), h = s.hero, first = !K.a[r.k], a = { paper: true, rev: old, step: 0, k: r.k, right: r.right, quit: r.quit, day: day, same: false, mt: r.mt, sec: r.sec, noexp: !!r.hasty && !r.right && C.rush(s) >= R.think.type && C.thinkMode(s) === 'norm' }, o = {};
      K.last = r.k; if (!r.quit) { kazoeK(s, r, day); K.a[r.k] = 1; if (more) K.n[r.k] = (K.n[r.k] || 0) + 1; }
      if (r.right && !r.quit) { C.taleAdd(s, 'solve'); C.taleAdd(s, 'kanji'); if (first && !r.mita) { if (!h.kp || h.kp.w !== h.won) h.kp = { w: h.won, n: 0 }; if (++h.kp.n >= R.pack.door) h.pass = h.won; } }
      try { o = T.eggStep(h, a, C.ownKid(s)); } catch (x) { console.error(x); } W.quiz(s, a, o.rev); eggNews(s, o); pal(s, a);
    }
    // 紙の1問が、どの教科か（主人公の のびに使うだけ。まよったら、ほかの教科）。数で答える物＝算数、読み・漢字・言葉＝国語
    C.packSub = function (k) {
      var a = String(k).split(':'), p = (C.packs ? C.packs() : []).filter(function (x) { return x.id === a[0]; })[0], x = p && p.q[a[1]]; if (!x) return 'etc'; var q = x[0].replace(/《[^》]*》/g, ''), v = String(x[1]).replace(/《[^》]*》/g, '').normalize('NFKC');
      if (/読み|よみ|漢字|かん字|ひらがな|カタカナ|言葉|ことば|文の|送りがな/.test(q)) return 'kk'; if (/^[^0-9]{0,2}[0-9]/.test(v) || /[＋−×÷=＝]/.test(q)) return 'ma'; if (/^[a-zA-Z ]+$/.test(v)) return 'en'; return 'etc';
    };
    // r.mita＝漢字を、お手本を見て書いた：まちがいにはしないが、「1回目で正解」（z.r・コイン・ボスの扉・正解の数）には数えない。z.v＝見て終えた日。今日の宿題からは外れ、次の日にもう一度出る
    // z.c＝そのまちがいを「今日の分」（s.ow）に入れた日。印は問題ごとに1つ。同じまちがいの続きを、レースの1人用・1台の対戦・冒険の どこで何度解き直しても、2回は入れない（新しく まちがえて もどった時に消える）
    // r.bu＝元の計算の一部だけの小さい問題（pack.js の part）。元の問題の印（z・今日の分・種類ごとの「できた」）には、合ってもまちがえても さわらない。解いた数と経験値だけ
    // たまごの1問（紙）：1問が終わった時に1回。e.o＝まちがえて閉じたまま、まだ終わっていない問題（1、早押しの まちがいなら2）。鍵は「問題番号＋問題文」（数字を変えた問題は別の問題）。
    // 残っていれば、どの入口で・次の日に解き終えても数える。終わった問題の つづき（cnt）・たった今数えた問題（e.ok。「できた」の表示中に閉じて開き直した時）は数えない
    function eggPk(s, r, day) {
      var e = s.hero.egg = s.hero.egg || { all: 0, wait: 0, rev: 0, day: '', id: '', n: 0 }, O = e.o = e.o || {}, k = r.k + '|' + (r.like || ''), p = s.pend, h, l, c; if (r.mt) { delete O[k]; return; }   // r.mt＝先に解いた紙の丸つけ・なおす。問題なしの時間になる分なので、たまごは戦いの勝ちで進める（eggKachi）。両方で数えない
      h = O[k] === 2 || r.hasty || p && p.k === r.k && (p.like || '') === (r.like || '') && p.hasty; if (r.quit) { delete O[k]; O[k] = h ? 2 : 1; l = Object.keys(O); if (l.length > 20) delete O[l[0]]; delete e.ok; return; }
      if (r.cnt && !O[k] && String(e.ok || '').indexOf(day + '|' + r.k + '|')) l = Object.keys(O).filter(function (x) { return x.split('|')[0] === r.k; })[0], k = l || k;   // 数字を変えた形で やめた問題を、ほかの入口で元の形で解いた時も、1問として数える
      h = h || O[k] === 2; c = O[k]; if (c || !r.cnt && e.ok !== day + '|' + k) C.eggAsk(s, { right: r.right && !h, hasty: h, early: r.early, probe: r.probe }, day); delete O[k]; e.ok = day + '|' + k; return c === 1;   // true＝とちゅうで閉じて、まだ数えていなかった1問（早押しの まちがい＝2 は数えない）
    }
    C.eggFin = function (s) { if (s.hero.egg) delete s.hero.egg.ok; };   // 「できた」の表示まで終わった・新しく1問を出した。次に同じ問題が出ても、新しい1問として数える（数字を変えられない問題が1問だけ残った時のため）
    // 今、1回目で合えば 紙のコインが入るか（同じ問題は1日1回、まちがえた日と、答えの字を見た日は なし）。画面の「1回目の得」の絵も、これを使う
    function tada(z, day) { return z.m !== day && (!z.r || z.d !== day); }
    C.packTada = function (s, k, day) { var a = String(k).split(':'), z = s.pack && s.pack.st && s.pack.st[a[0]] && s.pack.st[a[0]][a[1]]; return !C.mitaOf(s, k, day) && tada(z || {}, day); };
    // 別の番号で取り込んだ同じ面の、もう数えた問い：ほうびは出さずに「解いた」にする（また出て、二重に育たないように）。今日1回できた物と同じ扱いなので、次の日の確かめは いつもどおり出る。r＝元の紙で もう進んでいた復習の数（matomete.js の motoR）
    C.packSumi = function (s, id, i, day, r) { var P = s.pack = s.pack || { g: 0, st: {} }, S = P.st[id] = P.st[id] || {}; if (S[i]) return; GK.mark(s, id, i, day, C.packOf(s)); S[i] = { r: r || 1, d: day, n: 1, w: 0 }; };
    C.packDone = function (s, r, day) {
      if (r.bu) { eggPk(s, r, day); delete s.pend; if (r.quit) return 0; var bd = C.quizDay(s, day), be = Math.round(R.learn.exp * (r.right ? 1 : R.learn.fixed) * R.learn.easy); C.solved(s, r, day); bd.sn = (bd.sn || 0) + 1; bd.sok = (bd.sok || 0) + (r.right ? 1 : 0); bd.sec += r.sec || 0; T.gain(s.hero, be); T.fuseAdd(s.hero, { right: r.right }); return be; }
      var ox = (C.packs ? C.packs() : []).filter(function (p) { return p.id === String(r.k).split(':')[0]; })[0]; ox = ox && ox.q[String(r.k).split(':')[1]]; KR.omoi(s, r, ox && [r.like || ox[0], ox[1]], day, R.karumi, s.pack && s.pack.g);   // 時間のかかった問題の次は、軽い1問（karuku.js）
      var mi = r.quit ? 0 : C.mitaOf(s, r.k, day); if (mi) { C.mitaSet(s, r.k, day, 2); if (r.right) { r.mita = 1; r.mite = mi === 1; } }   // mite＝見てから、初めて解いた（遊ぶ前のメダルを付けない。やり直しで見ずに書けたら付く）
      var now = C.owNow(s, day).some(function (q) { return 'pk|' + r.k === C.owKey(q); }), P = s.pack = s.pack || { g: 0, st: {} }, a = r.k.split(':'), S = P.st[a[0]] = P.st[a[0]] || {}, gm = GK.mark(s, a[0], a[1], day, C.packOf(s)), z = S[a[1]] = S[a[1]] || { r: 0, d: '', n: 0, w: 0 }, again = z.d === day, old = !!z.d && !again, d = C.quizDay(s, day), e = Math.round(R.learn.exp * (r.right ? 1 : R.learn.fixed) * (again ? R.learn.easy : 1));
      if (!z.d && C.packs && C.packs().some(function (p) { return p.id === a[0] && p.hon; })) { var H1 = P.h1 = P.h1 || {}, hk = Object.keys(H1); H1[a[0]] = day; if (hk.length > 80) delete H1[hk[0]]; }   // 1冊の紙：はじめての問題を解いた、いちばん新しい日（honDake が、今日進んだページを数える）
      var mada = eggPk(s, r, day);
      if (r.cnt) { if (mada && C.kamiOn(s)) try { eggNews(s, T.eggStep(s.hero, { paper: true, rev: old, step: 0, k: r.k, right: false, day: day }, C.ownKid(s))); } catch (x) { console.error(x); } /* まちがえて閉じ、開き直して解けた1問も、あたためている たまごに数える */ delete s.pend; kazoeK(s, r, day); z.q = 0; z.d = day; if (z.c !== day && (now || s.ow.k !== 'pk')) C.owAdd(s, 'pk|' + r.k, false, day); z.c = day; T.gain(s.hero, e); return e; }   // まちがいは もう数えてある（途中で もどった問題の続き。ui.js）
      sodate(s, C.packSub(r.k), r, day, !!z.m && z.m !== day && !z.r, old); C.solved(s, r, day); delete s.pend; z.n++; if (r.right) { if (!r.mita && tada(z, day)) { if (!(r.ezu || r.hint) || !z.r) z.r++; if (!C.ieNow()) { s.coin += R.pack.coin; r.coin = R.pack.coin; } }   /* ヒントを見て合った日は「1回目の できた」まで。別の日に、ヒントなしで合うまで また出る */ } else { z.w++; z.r = 0; z.m = day; if (r.quit) delete z.c; else z.c = day; } z.q = r.quit ? 1 : 0; z.d = day; if (r.mita) z.v = day; if (!r.quit && (now || s.ow.k !== 'pk')) C.owAdd(s, 'pk|' + r.k, r.right, day); paperStep(s, r, day, !now, old);
      if (C.kamiOn(s) && !r.hasty && !r.early) { var px = !r.like && (C.packs ? C.packs() : []).filter(function (x) { return x.id === a[0]; })[0]; FU.math(s, r.like || px && px.q[a[1]] && px.q[a[1]][0], r.right && !r.hint && !r.ezu && !r.quit, day); }   // 種類ごとの「できた」（fuku.js）
      d.sn = (d.sn || 0) + 1; d.sok = (d.sok || 0) + (r.right && !r.mita ? 1 : 0); d.sec += r.sec || 0; T.gain(s.hero, e); T.fuseAdd(s.hero, { right: r.right, quit: r.quit }); KR.log(s, r, day, R.karuku); return e;
    };
    // ---- 今日の分（太陽神の火） ---- 時間ではなく、解いた問題の数で終わる。太陽神は紙の問題を食べて、解けるたびに火がともり、9つ全部で「今日はおしまい」
    // s.ow＝今日の分：d 日・k 'pk'（紙）か 'free'（紙が無い日）・p 食べた紙・N おなかの数・ok 自分で解けた数・dr 今日の分から外した数・ms {問題: まちがえた回数}・rt 出し直す問題・n 答えた数・x まちがえた数・end 終わった
    //   b＝いっしょに食べた、ほかの紙。go＝1なら終わった後もそのまま遊べる（おうちの方が決める）。f・w は宿題の戦い（ui.js の hunt）が使う
    // 紙の日は、おなかの数＝その紙の問題数（前の日に残した物があれば足す）。まちがえた問題は同じ日にもう一度出し、2回まちがえたら次の日へ回して、今日の分から外す
    C.owKey = function (q) { return 'pk|' + q.p.id + ':' + q.i; };
    C.owQuota = function (s) { var Y = R.owari; return s.small ? (s.small.age <= 4 ? Y.y3 : C.Plan.n(s.small) || Y.y5) : Y.free; };
    function owRound(s, day, p, N) { var o = s.ow || {}; s.ow = { d: day, k: p ? 'pk' : 'free', p: p || '', N: N, ok: 0, dr: 0, ms: {}, rt: [], n: 0, x: 0, c: 0, rd: o.d === day ? (o.rd || 0) + 1 : 0 }; if (o.go) s.ow.go = o.go; if (s.small && o.d === day && (o.pk || o.k === 'pk' && !o.end)) s.ow.pk = o.pk || o; return s.ow; }   // pk＝小さい子の設定に変わる前の、紙の分。小学生にもどしたら、そこから続ける
    // 紙の問題のうち、今日の分に入る物。l＝食べている紙の新しい問題 → 前の日にまちがえた物（1回合った物の、別の日の確かめは、紙の無い日だけ） → 今日まちがえた物の出し直し
    function owList(s, day, p) {
      var D = C.packDue(s, day), o = s.ow, re = {}, eat = function (id) { return id === p || !!(o && o.d === day && o.p === p && o.b && o.b.indexOf(id) >= 0); }, back = function (q) { var z = (s.pack.st[q.p.id] || {})[q.i] || {}, g = GK.of(s, q.p.id); return q.o > 0 && (z.d !== day || !!z.q && !!g && g.r.some(function (x) { return x && x.k === q.p.id + ':' + q.i; })); }, pk = function (q, r) { return { b: 'pk', p: q.p, i: q.i, re: r }; }; (o && o.d === day ? o.rt : []).forEach(function (k) { re[k] = 1; });
      var due = D.filter(function (q) { return !re[C.owKey(q)]; }), ps = {}; C.packOf(s).forEach(function (q) { ps[q.id] = q; });
      var out = due.filter(function (q) { return !back(q) && eat(q.p.id); }).map(function (q) { return pk(q, false); }).concat(due.filter(function (q) { return back(q) && (!p || q.o === 1); }).slice(0, R.owari.back).map(function (q) { return pk(q, true); }), Object.keys(re).map(function (k) { var a = k.slice(3).split(':'), q = ps[a[0]]; return q && q.q[a[1]] && (GK.of(s, a[0]) ? GK.dase(s, a[0], +a[1]) : !C.kamiSu(s, q, +a[1], day) || C.nita(q, +a[1])) ? { b: 'pk', p: q, i: +a[1], re: true } : null; }).filter(Boolean));
      return o && o.d === day && o.at ? out.filter(function (q) { return C.owKey(q) !== o.at; }).concat(out.filter(function (q) { return C.owKey(q) === o.at; })) : out;   // 後回しにした問題は最後
    }
    // 次に食べる紙（まだ解いていない問題がある、いちばん先の1枚）。無ければ ''
    C.owPaper = function (s, day) { var q = C.packDue(s, day).filter(function (q) { return q.o === 0; })[0]; return q ? q.p.id : ''; };
    // 答えがいくつもあるのに、数を入れる形で出していた問い（〜2026-12-29）の「まちがい」は、無かった事にする。正しい答えを まちがいにしていたかもしれないため
    var yuS = null, yuP = null;
    function yurusu(s) {
      var P = C.packs(), st = s.pack && s.pack.st, o = s.ow; if (!st || !C.Quiz || !C.Quiz.many || yuS === s && yuP === P) return; yuS = s; yuP = P;
      P.forEach(function (p) { var S = st[p.id]; if (S) p.q.forEach(function (x, i) { var z = S[i], k = 'pk|' + p.id + ':' + i; if (!z || !x || !z.w || z.r || z.d > '2026-12-29' || !C.Quiz.many(x[0])) return; z.w = 0; z.r = 1; delete z.m; z.q = 0; if (o && o.d === z.d && o.ms && o.ms[k]) { if (o.rt.indexOf(k) < 0) o.dr--; o.rt = o.rt.filter(function (y) { return y !== k; }); delete o.ms[k]; o.ok++; } }); });
    }
    // 今日の分を用意して返す。日が変わったら作り直し、紙の無い日の途中で紙が届いたら、紙の分に替える
    C.owDay = function (s, day) {
      var o = s.ow, p; if (o && o.pk && o.d === day && !s.small) { var go = o.go; o = s.ow = o.pk; if (go) o.go = go; else delete o.go; } yurusu(s); if (!o || o.d !== day || o.N == null) o = owRound(s, day, '', C.owQuota(s)); if (s.small && o.k === 'free' && !o.end) o.N = Math.min(o.N, C.owQuota(s)); if (s.small && o.k === 'pk' && !o.end) o = owRound(s, day, '', C.owQuota(s));   // 小学生の設定から変わった日も、紙の分は持ちこまない
      // 食べている紙が、この子の紙でなくなった時（学校の学年を変えた・もう出さない紙になった）も、次の紙に替える。替えないと、届いた宿題が出ない（t＝端末の中の紙。p は後から通信で届くので、まだ見えないだけの時は待ち、届いていて学年がちがう時だけ替える）
      if ((o.k === 'free' || !C.packOf(s).some(function (q) { return q.id === o.p; }) && (/^t/.test(o.p) || C.packs().some(function (q) { return q.id === o.p; }))) && !o.end && (p = C.owPaper(s, day))) { o = owRound(s, day, p, 0); }
      if (o.k === 'pk') { var l = owList(s, day, o.p).length; o.N = Math.max(o.N, o.ok + o.dr + l); o.left = l; if (!l && !o.N) return owRound(s, day, '', C.owQuota(s)); } else o.left = o.n >= o.N * 2 || C.kamiNai(s, day) ? 0 : Math.max(0, o.N - o.ok - o.dr);
      return o;
    };
    // 紙の問題で、今日まだ残っている物の並び（紙の無い日は、前の日にまちがえた物だけ）
    C.owNow = function (s, day) { if (!C.packOf(s).length) return []; var o = C.owDay(s, day); return owList(s, day, o.p); };
    // 1問答えた。key＝問題の印、right＝1回目で自分で解けた
    C.owAdd = function (s, key, right, day) {
      var o = C.owDay(s, day), pk = key.slice(0, 3) === 'pk|'; if (o.k === 'pk' && !pk) return; o.n++; if (!right) o.x++;
      if (right) { o.ok++; o.rt = o.rt.filter(function (k) { return k !== key; }); }
      else { o.ms[key] = (o.ms[key] || 0) + 1; if (o.ms[key] < R.owari.miss) { if (pk) o.rt.push(key); } else { o.dr++; o.rt = o.rt.filter(function (k) { return k !== key; }); } }
      C.owDay(s, day);
    };
    // まだ遊ぶ：次の紙（あれば）か、もう1まとまり
    C.owMore = function (s, day) { var p = C.owPaper(s, day); owRound(s, day, p, p ? 0 : s.small ? C.owQuota(s) : R.owari.more); return C.owDay(s, day); };
    // 選んだ紙から始める（今撮った紙・届いたばかりの紙）。やりかけの紙の残りは、消えずに後で出る
    C.owEat = function (s, day, id) { var o = C.owDay(s, day); if (s.small) return o; if (o.end || (id && o.p !== id)) owRound(s, day, id || C.owPaper(s, day), 0); return C.owDay(s, day); };
    // 食べている紙に、もう1枚足す（何ページも続けて撮った時。読めた順に入る）。おなかの数も、その分ふえる
    // 紙に答えを書いた宿題・課題（先に解いた紙・学校の宿題）は、答えを書いていない紙より先に使う（本人 2027-01-02）。s.pack.sa＝{ まとまり: 読んだ日 }（3日）。食べている途中の、書いていない紙は消さず、後ろへ回す（b）
    C.owSaki = function (s, day, id) {
      var P = s.pack, a = P.sa = P.sa || {}, o; Object.keys(a).forEach(function (k) { if (Date.parse(day) - Date.parse(a[k]) >= 3 * 864e5) delete a[k]; }); o = C.owDay(s, day); var mae = a[o.p]; a[id] = day;
      if (o.k !== 'pk' || o.end) return C.owEat(s, day, id); if (o.p === id || mae && C.owNow(s, day).some(function (q) { return q.p.id === o.p; })) return C.owJoin(s, day, id);
      o.b = [o.p].concat(o.b || []).filter(function (x) { return x !== id; }); o.p = id; return C.owDay(s, day);
    };
    // 今日の分に、答えを書いた紙の残りがあるか（後から届いた、書いていない紙で置きかえない）
    C.owSaNokori = function (s, day) { var a = s.pack && s.pack.sa || {}, o = C.owDay(s, day); return o.k === 'pk' && !o.end && C.owNow(s, day).some(function (q) { return !q.re && a[q.p.id]; }); };
    C.owJoin = function (s, day, id) { var o = C.owDay(s, day); if (o.k !== 'pk' || o.end) return C.owEat(s, day, id); if (o.p !== id) { o.b = o.b || []; if (o.b.indexOf(id) < 0) o.b.push(id); } return C.owDay(s, day); };
    // 太陽神の火の数 0〜9：紙を食べた日は3つから、紙が無い日は0から、解いた割合でともる。1問でも残っていれば 8 まで（全部ともるのは、全部できた時だけ）
    C.owHi = function (s, day) { var o = C.owDay(s, day); var b = o.k === 'pk' ? 3 : 0; return !o.left || o.end ? 9 : Math.max(b, Math.min(8, Math.floor(b + (1 - o.left / o.N) * (9 - b)))); };
    C.owOver = function (s, day) { var o = s.ow; return !!(o && o.end && o.d === day && !o.go); };
    // 「3問だけ」（san.js）の1問が終わった。3問そろったら、正解した数に関係なく同じコイン（取りかかって終わりまで来たことへのごほうび）
    C.sanDone = function (s, r, day) {
      var d = C.quizDay(s, day), e = Math.round(R.learn.exp * (r.right ? 1 : R.learn.fixed)); sodate(s, 'q3', r, day); C.solved(s, r, day); if (!r.quit) C.owAdd(s, 'q3|' + r.k, r.right, day); delete s.pend; d.sn = (d.sn || 0) + 1; d.sok = (d.sok || 0) + (r.right ? 1 : 0); d.sec += r.sec || 0;
      C.gotInit(s); r.end = C.San.done(s, r.step, r.right, day); if (r.end && r.step[0] === 'a') got(s, 'sn|' + r.step, C.unitOk(s, 'sn', r.step), day); if (r.end && !r.quit && !C.ieNow()) s.coin += R.san.coin; T.gain(s.hero, e); T.fuseAdd(s.hero, { right: r.right, quit: r.quit }); return e;
    };
    // 次に出す教科。算数と、出すことにした教科を順番に回す。'ma'＝算数、'pk'＝写真の問題（紙の日は、残っている間ずっと。前の日の残りだけの日は、1問おき）
    C.subNext = function (s, day) { if (day && C.owNow(s, day).length) { s.pack.t = s.pack.t ? 0 : 1; if (s.pack.t || s.ow.k === 'pk') return 'pk'; } var l = ['ma'].concat(C.subOn(s)), w = T.nao.tick(s); if (w && l.indexOf(w.b) > 0) return w.b; s.subTurn = ((s.subTurn || 0) + 1) % l.length; return l[s.subTurn]; };
    // ---- 同じ問題ばかりにしない ----
    // 今日その問題を解いた回数
    C.asked = function (s, k, day) { var q = s.hero.seen[k]; return q && q.d === day ? q.n : 0; };
    // 算数の問題を1つ作る。{ x, step }。今日まだ出ていない数で、直前とちがう聞き方の物を選ぶ。その段の問題を今日ぜんぶ解いていたら、ほかの段にする（fix＝段を変えない）
    // s.maR＝最近出した [問題, 聞き方]
    C.maMake = function (s, step, rand, day, fix) {
      var Q = C.Quiz, R1 = s.maR = s.maR || [], h = s.hero, ks = R1.map(function (a) { return a[0]; }), fs = R1.slice(-3).map(function (a) { return a[1]; });
      function best(st) { var b = null, top = 1e9; for (var i = 0; i < 40; i++) { var x = Q.vary(st, Q.make(st, rand), rand), n = C.asked(s, x.k, day), v = n * 10 + (ks.indexOf(x.k) >= 0 ? 50 : 0) + (fs[fs.length - 1] === x.f ? 4 : fs.indexOf(x.f) >= 0 ? 2 : 0) + rand(); if (v < top) { top = v; b = { x: x, step: st, n: n }; } } return b; }
      // 別の日の出し直し（naoshi.js）。1回目は同じ問題、2回目は数を変えて（答えを覚えただけで「できた」にしないため）
      if (!fix && T.steady(h, step) && T.nao.turn(s)) { var U = T.nao.due(s, day, 'ma').filter(function (u) { return !C.asked(s, u.k, day) && T.within(h, +u.id); })[0], u = U && (U.i ? Q.similar(+U.id, U.k, rand) : Q.again(+U.id, U.k, rand)); if (u) { T.nao.give(s, U, u.k); s.maR = R1.concat([[u.k, u.f]]).slice(-8); return { x: u, step: +U.id }; } }
      var z = best(step); if (z.n && !fix) { var l = T.past(h).concat(T.next(h) || []).filter(function (k) { return k !== step && !T.skip(h, k, day) && T.within(h, k); }); for (var i = 0; i < 3 && l.length; i++) { var y = best(l[Math.floor(rand() * l.length)]); if (!y.n) { z = y; break; } }
        // できている段の問題を今日みんな出し切った：同じ問題をくり返さず、すぐ上の段から
        if (z.n) for (l = T.past(h).concat(T.top(h), T.next(h) || []).filter(function (k) { return k !== step && !T.skip(h, k, day) && !T.within(h, k); }), i = 0; i < 4 && i < l.length; i++) { y = best(l[i]); if (!y.n) { z = y; break; } } }
      s.maR = R1.concat([[z.x.k, z.x.f]]).slice(-8); return { x: z.x, step: z.step };
    };
    // 特訓で出す、前にまちがえた問題。今日もう2回解いた物は後ろへ回す
    C.missNext = function (s, n, day) { var l = s.hero.miss.slice().reverse(), old = function (m) { return C.asked(s, m.slice(m.indexOf('|') + 1), day) > 1; }; return l.filter(function (m) { return !old(m); }).concat(l.filter(old)).slice(0, n); };
    // 教科の問題を1つ作る。4回に1回は、前の日までにまちがえた問題。{ id, x }。今日まだ出ていない物のうち、いちばん長く出ていない物を選ぶ（s.subOld＝問題ごとの、最後に出た日）。fit＝出せる問題かを見る関数
    C.subMake = function (s, b, rand, day, fit) {
      var D = s.subDay && s.subDay.d === day ? s.subDay.k : {}, O = s.subOld || {}, V = s.sub[b], L1 = C.subIds(b); fit = fit || function () { return true; };
      var w0 = T.nao.take(s, b), z0 = w0 && best(w0.id, w0.k); if (z0 && !z0.n) return z0;   // さっきまちがえたのと同じ種類の、ちがう問題
      var U = T.nao.due(s, day, b).filter(function (u) { return !D[u.k]; })[0]; if (U && rand() < R.learn.naoshi.sub) { var u = U.i ? best(U.id, U.k) : null, y1 = u ? u.x : K.again(U.id, U.k, rand); if (y1 && fit(y1)) { T.nao.give(s, U, y1.k); return { id: U.id, x: y1 }; } }
      var m0 = V.miss.filter(function (m) { return !D[m.slice(m.indexOf('|') + 1)]; }); if (m0.length && rand() < 0.25) { var a = m0[0].split('|'), y = K.again(a[0], a[1], rand); if (y && fit(y)) return { id: a[0], x: y }; }
      function best(id, not) { var z = null, top = 1e9; for (var i = 0; i < 40; i++) { var x = K.make(id, rand); if (!fit(x) || x.k === not) continue; var v = (D[x.k] ? 1e6 : 0) + (O[x.k] || 0) + rand(); if (v < top) { top = v; z = { id: id, x: x, n: D[x.k] }; } } return z; }
      var at = Math.min(V.at, L1.length - 1), wk = C.sg.first(V, day).filter(function (k) { return L1.indexOf(k) >= 0 && L1.indexOf(k) < V.at; }), id = V.at && rand() < 0.2 ? wk.length && rand() < R.learn.sagashi.mix ? wk[Math.floor(rand() * wk.length)] : L1[Math.floor(rand() * V.at)] : L1[at], z = best(id); if (z && !z.n) return z;
      for (var i = at + 1; i >= 0; i--) if (L1[i] && L1[i] !== id && K.grade[L1[i]] <= K.grade[L1[at]]) { var w = best(L1[i]); if (w && !w.n) return w; z = z || w; }   // この段を今日ぜんぶ解いたら、同じ学年の次の段か、前の段から
      return z;
    };
    // r = { sub: 教科, step: 段の名前（kk01 など）, k, right, sec, fast }。経験値を返す。10問中8問を1回目で正解したら次の段へ
    // 旅先の地図の1問（tochi/chiri.js）。教科の段（s.sub）は動かさず、解いた数と経験値だけ足す
    C.chiriDone = function (s, r, day) { var d = C.quizDay(s, day), e = Math.round(R.learn.exp * (r.right ? 1 : R.learn.fixed) * (r.old ? R.learn.easy : 1)); C.solved(s, { sub: 'ch', k: r.k, right: r.right, sec: r.sec }, day); d.sn = (d.sn || 0) + 1; d.sok = (d.sok || 0) + (r.right ? 1 : 0); d.sec += r.sec || 0; T.gain(s.hero, e); T.fuseAdd(s.hero, { right: r.right }); return e; };
    C.subDone = function (s, r, day) {
      if (r.small) return C.quizDone(s, null, 0, r, true, day);   // 小さい子の問題に替わっていた時（ui.js の quizBox）
      if (r.sub === 'pk') return C.packDone(s, r, day); if (r.sub === 'q3') return C.sanDone(s, r, day);
      var v = s.sub[r.sub], l = C.subIds(r.sub), d = C.quizDay(s, day), S = s.subSt = s.subSt || {}, z = S[r.step] = S[r.step] || { n: 0, ok: 0 }, key = r.step + '|' + r.k, was = v.miss.indexOf(key), T0 = s.subDay = s.subDay && s.subDay.d === day ? s.subDay : { d: day, k: {} }, e = R.learn.exp * (r.right ? 1 : R.learn.fixed) * (T0.k[r.k] ? R.learn.easy : 1); delete s.pend;
      var bf = (s.subOld || {})[r.k], od = bf != null && bf < dayNo(day);   // 別の日にも解いた問題か
      C.solved(s, r, day); if (!r.quit && !r.probe) C.owAdd(s, r.sub + '|' + r.k, r.right, day); T0.k[r.k] = 1; z.n++; if (r.right) z.ok++; z.f = z.f || day; z.l = (z.l || []).concat(r.right ? 1 : 0).slice(-R.learn.master.last); z.o = (z.o || 0) + (r.right && day !== z.f ? 1 : 0); (s.subOld = s.subOld || {})[r.k] = dayNo(day); delete s.subSeen; got(s, r.sub + '|' + r.step, subOk(z), day, true); d.sn = (d.sn || 0) + 1; d.sok = (d.sok || 0) + (r.right ? 1 : 0); d.sec += r.sec || 0;
      sodate(s, r.sub, r, day, was >= 0 && od, od); if (was >= 0) v.miss.splice(was, 1); if (!r.right && !r.probe) v.miss = v.miss.concat(key).slice(-20); if (l[v.at] === r.step) { v.last = v.last.concat(r.right ? 1 : 0).slice(-10); if (!r.probe) v.at = T.nao.level(v, v.at, l.length - 1, r.right, r); }   // 続けて外れたら1つ前の種類へ、続けて合ったら次の種類へ（naoshi.js）
      if (!r.probe) { T.nao.done(s, r.sub + '|' + key, r.right, day, r.k); if (!r.right) T.nao.later(s, r.sub, r.step, r.k); }
      e = Math.round(e); T.gain(s.hero, e); T.fuseAdd(s.hero, { right: r.right, quit: r.quit }); return e;
    };
    // 戦い（ボス以外）で、mixEvery 問に1問だけ出す ほかの教科。出さないときは ''。教科は順番に回す
    C.mixSub = function (s) { var l = C.subOn(s), w = T.nao.tick(s); s.mix = (s.mix || 0) + 1; if (w && l.indexOf(w.b) >= 0) return w.b; if (!l.length || s.mix % R.learn.mixEvery) return ''; return l[Math.floor(s.mix / R.learn.mixEvery) % l.length]; };
    // 戦いの画面に大きく出せる、短い問題だけ（問い26字・答え9字まで）。{ b: 教科, id, x }。無ければ null（算数を出す）
    C.mixMake = function (s, rand, plain, day) { var b = C.mixSub(s), z = b && C.subMake(s, b, rand, day, function (x) { return plain(x.q).length <= 26 && x.c.every(function (c) { return plain(c).length <= 9; }); }); if (!z) return null; z.b = b; return z; };
    // 遊べる時間（matomete.js）の戦いの1手：問題は出さず、ボスのランプだけ、合った時と同じに進める。たまごは「解いた問題の数」なので、紙の丸つけ・なおすの時に進み（C.subDone）、ここでは進めない
    C.himaMark = function (s, B) { if (B) B.hk = 1; if (B && B.lamp) T.bossAnswer(B, true); };
    C.subFight = function (s, B, r, day) { var e = C.subDone(s, r, day); C.thinkLog(s, B, r, day); if (B.lamp) T.bossAnswer(B, r.right); B.ask = (B.ask || 0) + 1; return e; };   // 戦いの中の ほかの教科（この手番の問題は解いた、と数える）
    // よける は、続けて dodgeRow 回まで。その次は書いて受ける（ちがっても「雑」と同じ軽さ。よけるより損にしない）
    // ---- 2章からの頼みごと（town.json の tale）。s.tale＝w どの章か・i 何個目の頼みか・on 引き受けたか・n 進んだ数 ----
    // 今の様子を返す。phase＝wait 次の頼みはレベル lv から・hear 話を聞く・do 進めている・report 知らせに行く・over 全部終わった。1章と、全部のボスの後は null
    C.tale = function (s) {
      var w = s.hero.won, c = A.tale.list[w - 1]; if (!c || w >= ORDER.length) return null; if (!s.tale || s.tale.w !== w) s.tale = { w: w, i: 0, on: false, n: 0 };
      var q = s.tale, a = c.asks[q.i], lv = 0; if (a && a.small && C.adv(s)) a = a.small; lv = T.cap(s.hero) - R.learn.lvPerStep + q.i * A.tale.step; return { chap: c, ask: a, lv: lv, n: q.n, phase: !a ? 'over' : !q.on ? (T.eff(s.hero) < lv ? 'wait' : 'hear') : q.n < a.n ? 'do' : 'report' };
    };
    // ---- 中ボス（town.json の tale の mid と mid2、数字は rules.json の chu） ---- 章に1〜3体、順番に出る。大ボスの扉は止めない（戦わなくても先へ進める）。s.chu＝{ 章: 勝った数 }（章は倒した大ボスの数で数える。前からの記録の1は「1体目に勝った」）
    C.mids = function (w) { var c = w ? A.tale.list[w - 1] : A.tale.one; return c && c.mid ? [c.mid].concat(c.mid2 || []) : []; };
    C.chuFix = function (s) { if (s.chu != null && (typeof s.chu !== 'object' || Array.isArray(s.chu))) s.chu = {}; };   // 章ごとの記録を持てない形（1・true・字）は、空から
    C.chuN = function (s, w) { var v = (s.chu || {})[w]; return !v ? 0 : typeof v === 'number' && v % 1 === 0 && v > 0 && v <= Math.max(3, C.mids(w).length) ? v : 1; };   // 勝った数。おかしな形（字の'1'・true・大きすぎる数）は「1体目に勝った」と読む
    C.midKey = function (s) { var x = C.midX(s), w = s.hero.won, k = x ? x.i : C.chuN(s, w); return (x ? x.w : w) + (k ? '_' + k : '') + (x && x.late ? 'o' + w : ''); };   // 見た話・「やめておく」の印（s.seen）の名前。追って来た子は、章ごとに別の印（前の章で「やめておく」でも、また案内する）
    // 終わった章で、まだ戦っていない中ボス（本人 2027-01-01「次からの章で順次分けて出して」）。chu.lateFrom の章（倒した大ボスの数）から後の分を、古い章から順に。1つの章に出る数と、出るレベル（章の始めから何レベル上がったら）は chu.late。s.chul＝{ w いまの章, n この章で勝った数 }
    C.lateN = function (s) { return s.chul && s.chul.w === s.hero.won ? s.chul.n : 0; };
    C.late = function (s) { for (var v = R.chu.lateFrom; v < s.hero.won; v++) { var k = C.chuN(s, v), m = C.mids(v)[k]; if (m) return { w: v, i: k, m: m, late: 1 }; } return null; };
    // いま会える中ボス { w どの章の子か, i 何体目か, m 中身, late 前の章から追って来た子か }。まだ・全部勝った・無い章は null。この章の子が先。1体目の after＝1章は進んだマスの数、2章からは終わった頼みごとの数。2体目からの lv＝章の始めから何レベル上がったら
    C.midX = function (s) {
      var w = s.hero.won; if (w >= ORDER.length) return null; if (w) C.tale(s); if (s.chuq != null && (s.solve || 0) - s.chuq < R.chu.rest) return null;   // 前の勝ちから chu.rest 問は、章が変わっても、どの子も出ない
      var k = C.chuN(s, w), m = C.mids(w)[k], n = C.lateN(s), up = T.eff(s.hero) - T.cap(s.hero) + R.learn.lvPerStep, V = R.chu.late || [];
      if (m && (k ? up >= m.lv : (w ? s.tale.i : s.clear) >= m.after)) return { w: w, i: k, m: m };
      return n < V.length && up >= V[n] ? C.late(s) : null;
    };
    C.mid = function (s) { var x = C.midX(s); return x && x.m; };
    C.midBattle = function (s) { var x = C.midX(s), m = x && x.m, B = m && C.startBattle(s, C.sotoNode(s), m.id, true); if (!B) return null; B.enemy.s.hp = B.enemy.hp = Math.round(B.enemy.s.hp * R.chu.hp * (m.hp || 1)); ['atk', 'mag'].forEach(function (k) { B.enemy.s[k] = Math.round(B.enemy.s[k] * R.chu.atk * (m.atk || 1)); }); B.mid = { w: x.w, i: x.i, g: 0 }; if (x.late) B.mid.late = 1; return B; };   // g＝終わった遊びの数
    C.midDue = function (B) { return !!B.mid && !B.over && (B.mid.g === 0 || B.mid.g === 1 && B.enemy.hp <= B.enemy.s.hp * R.chu.at); };
    C.midHit = function (B, ok) { var d = Math.min(B.enemy.hp - 1, Math.round(B.enemy.s.hp * R.chu.hit[ok ? 0 : 1])); B.enemy.hp -= d; B.mid.g++; return d; };   // 遊びだけでは たおせない（1は残す）
    C.midOf = function (B) { return C.mids(B.mid.w)[B.mid.i || 0]; };
    C.taleHear = function (s) { s.tale.on = true; s.tale.n = 0; };
    C.taleAdd = function (s, kind) { var t = C.tale(s); if (t && t.phase === 'do' && t.ask.kind === kind) s.tale.n++; };      // 進んだ。ちがう種類の頼みなら何もしない
    C.taleReport = function (s) { if (C.tale(s).phase !== 'report') return 0; var c = Math.round(A.tale.coin * R.tiers.s.coin * C.coinMul(s.hero.lv) * C.mode(s).coin); s.tale.i++; s.tale.on = false; s.tale.n = 0; s.coin += c; return c; };
    // 7大天使（town.json の tale.ten）：その章の大ボスに勝った後に、まだ会っていない天使を順に。絵がそろった分（on）だけ。10章の後は、7人に会ってから終わりの話（fin、印は 10）。s.ten＝最後まで見た印。kami: 1＝紙を1回でも食べさせた子だけ（太陽神のはじまり）
    C.tenDue = function (s) { var t = s.ten || {}, l = A.tale.ten.list.filter(function (x) { return x.on && x.w <= s.hero.won && !t[x.w] && C.kamiOk(s, x); }), f = C.tenFin(); if (!l.length && s.hero.won >= A.tale.ten.pal.w && !t.pal && C.hajime(s)) return [A.tale.ten.pal]; return !l.length && f && s.hero.won >= R.boss.order.length && !t[10] ? [{ w: 10, e: f }] : l; };
    C.hajime = function (s) { return s.friends.filter(function (f) { return A.tale.ten.pal.p[f]; })[0]; };   // はじめに選んだ4体のうち、いっしょにいる子。「昔話の中から飛び出して来た」話（tale.ten.pal、3章の後に1回だけ、印は s.ten.pal）をする
    C.kamiOk = function (s, x) { return x.kami == null || !!x.kami === !!((s.ate || []).length || s.mt); };   // 太陽神に紙を食べさせた事がある子・無い子で、出す話を分ける
    C.tenFin = function () { return A.tale.ten.list.every(function (x) { return x.on; }) ? A.tale.ten.fin : null; };   // 全員の絵がそろうまでは、前の終わりの話（story.fin）
    C.records = function (s) { return [A.tale.first].concat(A.tale.list.map(function (c) { return c.end; })).slice(0, s.hero.won).map(function (e) { return e.filter(function (x) { return x.by === 'rec'; })[0].say; }); };   // 集めた伝説（伝説の本）
    C.mustWrite = function (s) { return !s.opt.free && (s.dodged || 0) >= R.guard.dodgeRow; };
    C.guarded = function (s, dodge) { s.dodged = dodge ? (s.dodged || 0) + 1 : 0; };
    // ---- レース。コインは1回目で合った数で決め、1日の回数をこえたら増えない ----
    C.miniDone = function (s, right, day, V, pre) { var d = s.mini = s.mini && s.mini.d === day ? s.mini : { d: day, n: 0 }, on = pre ? d.n <= V.perDay : d.n < V.perDay, k = on ? Math.min(right, Math.max(0, V.max - (pre || 0))) : 0, c = k * V.coin; if (right) { if (k) C.tane(s, '', day, k); if (!pre) d.n++; } s.coin += c; return { coin: c, left: Math.max(0, V.perDay - d.n) }; };   // ゲームセンター。pre＝同じ回で もう渡した数（途中で もどった続き）。1回と数え直さず、1回の上限（max）は合わせて見る
    // どの遊びを、何回・何秒 遊んだか（本人 2026-12-29「誰もやっていないゲームが複数あると思います」）。s.aso = { 遊び: { n 回数, s 秒, a はじめて遊んだ日, z さいごの日 } }。端末の控えで大人が見る物で、お子さんの画面には出さない
    //   on＝いま始めた時だけ true。同じ遊びの最中は false で、時間だけ足す
    C.asoAdd = function (s, id, day, sec, on) { var m = s.aso = s.aso || {}, a = m[id] = m[id] || { n: 0, s: 0, a: day, z: day }; if (on) a.n++; a.s = Math.round((a.s + sec) * 10) / 10; a.z = day; return a; };
    C.kyoDone = function (s, n, day, g) { if (g && s.kyo && s.kyo.g === g) return 0; var V = R.kyo, d = s.kyo = s.kyo && s.kyo.d === day ? s.kyo : { d: day, n: 0 }, c = n && d.n < V.perDay ? V.coin : 0; if (n) d.n++; if (g) d.g = g; s.coin += c; return c; };   // みんなでバトル（kyo.js）。1問でも解いた子は、全員同じ数のコイン。g＝戦いの番号（同じ戦いで2回もらわない）
    // 続けなかった問題の分のコイン。解いた日の上限（perDay）を通す：その日の分がもう終わっていたら 0、今日の分なら1回と数える。at＝解いた日（2026-1-2 の形）
    C.raceOld = function (s, right, at, day, V) { var p = String(at).split('-'), d = p.length === 3 ? p[0] + '-' + ('0' + p[1]).slice(-2) + '-' + ('0' + p[2]).slice(-2) : ''; if (!right) return 0; if (d === day) return C.raceDone(s, right, day, V).coin; if (s.race && s.race.d === d && s.race.n >= V.perDay) return 0; s.coin += right * V.coin; return right * V.coin; };
    C.raceDone = function (s, right, day, V) { var d = s.race = s.race && s.race.d === day ? s.race : { d: day, n: 0 }, c = d.n < V.perDay ? right * V.coin : 0; if (d.n < V.perDay) C.tane(s, '', day, right || 0); d.n++; s.coin += c; return { coin: c, left: Math.max(0, V.perDay - d.n) }; };
    // ---- 会話の場面（1日1話）。どれを選んだかは残さない。s.kaiwa＝n 場面ごとの回数・d 最後に聞いた日・id その場面・p そのひとこと・ask まだ「やってみた？」と聞いていない・y やってみた数・no まだの数 ----
    // ---- おすすめの設定（学年・年齢を選ぶだけ）。中身は rules.json の osusume。算数・漢字の始める所は、もう決めてある記録では変えない（keep） ----
    C.osusume = function (s, key, calm, Small) {
      if (R.osusume[key] && R.osusume[key].small !== 5) { delete s.hero.mat; delete s.hero.ake; }   // 扉を3日で開けるのは5歳だけ（C.matsu）
      var o = R.osusume[key], keep = !!s.hero.grade && !s.small, cp = function (v) { return v == null ? null : JSON.parse(JSON.stringify(v)); };
      // 小さい子用と小学生用を行き来した時は、前の側（段・毎日の計画・算数と漢字の場所）を s.osK に控え、もどした時に続きからにする（12-28、設定が変わって5歳用の段が消えたため）
      var k0 = s.small ? 'y' + s.small.age : s.hero.grade ? 'g' : '', k1 = o.small ? 'y' + o.small : 'g', old = null, HG = ['grade', 'from', 'base', 'adv', 'now', 'bad', 'run', 'pass', 'up'];
      if (k0 && k0 !== k1) { s.osK = s.osK || {}; s.osK[k0] = { small: cp(s.small), grade: cp(s.grade), hg: HG.reduce(function (h, k) { h[k] = cp(s.hero[k]); return h; }, {}) }; old = s.osK[k1]; }
      if (!keep) { C.setMath(s, o.math, 1); C.setKanji(s, o.kanji, 0); C.initSub(s, o.math); if (o.kana != null) C.setKana(s, o.kana); }
      C.setAns(s, o.ans); s.opt.mode = o.mode; s.opt.len = 0; /* 時間で区切らない（本人 12-27） */ ['slow', 'wait', 'free', 'still', 'low', 'calm'].forEach(function (k) { s.opt[k] = k === 'slow' && !!o.slow || !!calm; }); s.opt.yomi = !!o.yomi; s.opt.noauto = true;   // noauto＝オートのボタンを出さない（だれでも。大人が出せる）
      if (o.school) { s.pack = s.pack || { g: 0, st: {} }; s.pack.g = o.school; }
      if (o.small) { s.small = s.small && s.small.age === o.small ? s.small : Small.start(o.small); (s.san = s.san || {}).on = 0; if (s.small.adv) s.opt.auto = true; if (s.pack) s.pack.g = 0; } else if (s.small) { delete s.small; if (s.san) delete s.san.on; }
      if (old) { if (old.small) s.small = cp(old.small); if (old.grade) s.grade = cp(old.grade); HG.forEach(function (k) { if (old.hg[k] == null) delete s.hero[k]; else s.hero[k] = cp(old.hg[k]); }); }
      return keep || !!old;
    };
    C.kaiwaOver = function (s, day) { return !!s.kaiwa && s.kaiwa.d === day; };
    C.kaiwaNext = function (s, L, day) { var k = s.kaiwa || { n: {} }, best = L[0]; if (k.d === day) return L.filter(function (e) { return e.id === k.id; })[0] || best; L.forEach(function (e) { if ((k.n[e.id] || 0) < (k.n[best.id] || 0)) best = e; }); return best; };   // 聞いた回数が少ない物から。同じ日は同じ話
    C.kaiwaAsk = function (s, day) { return s.kaiwa && s.kaiwa.ask && s.kaiwa.d !== day ? s.kaiwa.p : ''; };
    C.kaiwaTry = function (s, yes) { var k = s.kaiwa; k.ask = 0; if (yes) k.y++; else k.no++; };           // やってみた・まだ で、もらえる物は変えない
    C.kaiwaDone = function (s, e, day, coin) { var k = s.kaiwa = s.kaiwa || { n: {}, y: 0, no: 0 }; if (k.d === day) return 0; k.n[e.id] = (k.n[e.id] || 0) + 1; k.d = day; k.id = e.id; k.p = e.phrase; k.ask = 1; s.coin += coin; return coin; };
    // ---- 短い授業（jugyou/jugyou.js） ---- s.jg＝{ w: くり下がりの引き算をまちがえた日, ask: 案内した日, c: コインを出した日, b: はじめて「数字だけ」でできた日, g: つづけて覚えていた回数, nx: 次に「おぼえているかな」を出す日, l: [日, 何, 解いた数, 1回目に合った数, 最後の問題] }
    //   1本目（kuri）は s.jg そのもの、2本目からは s.jg.m[番号] に同じ形で入る（ask だけは s.jg に1つ）
    C.jgOf = function (s, id, mk) { var j = s.jg; if (!mk) return !j ? null : id === 'kuri' ? j : j.m && j.m[id] || null; j = s.jg = j || {}; if (id === 'kuri') return j; j.m = j.m || {}; return j.m[id] = j.m[id] || {}; };
    // まちがえた問題が、くり下がりのある引き算なら、合う授業の番号（どのけたでも）。くり上がりのある かけ算は kake。文章題は、答え a が「文の中の2つの数の差」の時だけ引き算とみなす
    //   たまごの授業（R.jugyou.hodo。hodoki.js の形）は、同じ所で2回まちがえた時（mc）か、問題を閉じた時（now）だけ w が付く
    C.jgMiss = function (s, q, day, a, now) { var id = C.jgKind(s, q, a), j; if (!id) return id; j = C.jgOf(s, id, 1); if (C.hdOf(id)) { j.mc = j.md === day ? j.mc + 1 : 1; j.md = day; if (j.mc < 2 && !now) return id; } j.w = day; return id; };
    // いま その子に見せてよい授業か。rules.json の hodo から消した授業・学年の設定に合わない授業（k22＝3年生から、かけ算の文章題＝2年生から、ひらがな＝5・6さいだけ）は false。さそい・「先生に きく」・授業の入口の どれも ここを通す（設定を変えた後に、前の記録で開かないように）
    var MOTO = ['kuri', 'hako', 'kake']; R.jugyou.list = R.jugyou.list.filter(function (k) { return MOTO.indexOf(k) >= 0 || (R.jugyou.hodo || {})[k]; });
    C.jgOk = function (s, id) { var H = C.hdOf(id), g = s.pack ? s.pack.g : null; if (H && H.moji) return C.mjOn(s); if (s.small) return false; if (!H) return R.jugyou.list.indexOf(id) >= 0; return !(H.ido && !(g >= 3)) && !(H.bun && !(g >= 2)); };
    C.hdOf = function (id) { return (R.jugyou.hodo || {})[id] || null; };
    // たまごの さそい。1日1回。返す物＝{ id, mode: 'all'（授業）・'check'（次の日と1週間後の1問） } か null。断られたら、次の日にもう一度だけ。それも断られたら、しばらく（hodoOff 日）さそわない
    // ひらがなの授業（H.moji。字が まだ読めない 5・6さいだけ。順番は rules.json に書いた順）。1日1回、①3日後・2週間後の1問 ②新しい字。3日後の1問が まだの字が mojiMax こ あれば、新しい字は出さない。「あとで」でも 次の日にまた さそう（まちがいが元の さそいではないので、休みは作らない）
    C.mjOn = function (s) { return !!(s.small && s.small.age >= 5); };
    C.mjAsk = function (s, day) {
      var L = Object.keys(R.jugyou.hodo || {}).filter(function (k) { return C.hdOf(k).moji; }), x = function (k) { return C.jgOf(s, k) || {}; }, id; if (s.jg && s.jg.hd === day) return null;
      if (id = L.filter(function (k) { return x(k).nx && day >= x(k).nx; }).sort(function (a, b) { var p = x(a), q = x(b); return p.nx < q.nx ? -1 : p.nx > q.nx ? 1 : (p.as || '') < (q.as || '') ? -1 : 1; })[0]) return { id: id, mode: 'check' };
      if (L.filter(function (k) { return x(k).at === 1; }).length >= R.jugyou.mojiMax) return null; id = L.filter(function (k) { return !x(k).at; })[0]; return id ? { id: id, mode: 'all' } : null;
    };
    C.hdAsk = function (s, day) {
      if (C.mjOn(s)) return C.mjAsk(s, day);
      var j = s.jg, L = Object.keys(R.jugyou.hodo || {}).filter(function (k) { return !C.hdOf(k).moji && C.jgOk(s, k); }), g = function (a) { return Math.round((new Date(day + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5); }, f = function (t) { return L.filter(function (k) { var x = C.jgOf(s, k); return x && t(x); })[0]; }, no = function (x) { return !x.no || (x.no.n < 2 ? x.no.d < day : g(x.no.d) >= R.jugyou.hodoOff); }, id; if (!j || s.small || j.hd === day || j.ask === day || j.at0 === day || s.ju && (s.ju.ask === day || s.ju.n && s.ju.n.d === day) || j.hn && j.hn.n > 1 && g(j.hn.d) < R.jugyou.hodoOff) return null;   /* j.hn＝さそい全体で、続けて何回 断られたか。2回続いたら、どの授業も しばらく さそわない */
      if (id = f(function (x) { return x.nx && day >= x.nx && no(x); })) return { id: id, mode: 'check' };
      id = f(function (x) { return !x.nx && (x.w && g(x.w) < 2 || x.no && x.no.n < 2 && x.no.d < day) && no(x) && !(x.l && x.l[0][0] === day); }); return id ? { id: id, mode: 'all' } : null;
    };
    // 見せた時に「断った」と同じ印を先に付ける（n＝何回目か）。解けた時だけ hdDone が消す。だから、断った・途中でやめた・そのまま閉じた の どれでも、次の日に もう一度だけになる
    C.hdShow = function (s, id, day) { var x = C.jgOf(s, id, 1); s.jg.hd = day; x.as = day; if (C.hdOf(id).moji && x.nx && day >= x.nx) x.nx = C.plus(day, 2);   /* 確かめを見せた：途中で閉じても、次は1日あけて。解き終えたら hdDone が上書きする */ x.no = { d: day, n: x.no && x.no.n < 2 ? x.no.n + 1 : 1 }; s.jg.hn = { d: day, n: s.jg.hn && s.jg.hn.n < 2 ? s.jg.hn.n + 1 : 1 }; delete x.w; };
    // 終わった時。r＝Hodoki.play の返す物 { at, sub, clear, n, solo, help, skip }。x.at＝1（実がなった）・2（生まれた）・3（1週間後もできた）。返す物＝{ coin, exp, bonus, step }（step＝今すすんだ所。進まなければ0）
    C.hdDone = function (s, id, r, day, mode) {
      var x = C.jgOf(s, id, 1), H = C.hdOf(id).moji ? R.jugyou.mojiNext : R.jugyou.hodoNext, z = { id: id, mode: mode === 'check' ? 'check' : 'all', n: r.n, ok: r.solo, last: !!r.clear }, c, d = function (n) { var t = new Date(day + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
      if (C.hdOf(id).moji && mode !== 'check') { if (r.sub || r.clear) delete x.sk; else if (r.skip) x.sk = 1; }   // 前に「やめる」で出た。次は、からが1まい われるまで「やめる」を出さない（ホームへは いつでも出られる）
      if (x.at > 1) x.bo = 1; if (s.jg.hn && s.jg.hn.d === day && (r.clear || !r.skip && r.n)) delete s.jg.hn;   /* さそいに こたえて解いた日だけ。休みの間に自分で受けても、休みは そのまま */ if (!r.clear && !x.no) x.no = { d: day, n: 1 };   /* 問題の画面から入って 途中でやめた時も、次の日に もう一度だけ さそう */ if (mode === 'check' && !r.skip && r.n) delete x.no;   /* 最後まで やって解けなかったのは、断ったのではない */ if (!r.n && !r.clear) { if (r.sub) x.sub = r.sub; return { coin: 0, exp: 0, bonus: 0, step: 0 }; } c = C.jgDone(s, z, day); delete x.nx; delete x.sub; z.step = 0;
      if (r.clear) { x.at = mode === 'check' ? Math.min(3, (x.at || 1) + 1) : 1; z.step = x.bo && x.at < 3 ? 0 : x.at; if (x.at > 1) x.bo = 1;   /* bo＝もう生まれた。同じ授業を もう一度受けても、木の実も 仲間も 2回目は出さない */ delete x.no; if (H[x.at - 1]) x.nx = d(mode !== 'check' && r.tasu ? 1 : H[x.at - 1]); /* tasu＝下書きで助けて終わった字は、次の日に もう一度（ひらがな） */ } else if (mode === 'check') x.nx = d(C.hdOf(id).moji ? 2 : 1);   /* ひらがなは1日あける。毎日だと、書けない字1つで ほかの字が出なくなる */ else if (r.sub) x.sub = r.sub;
      return { coin: c, exp: z.exp, bonus: z.bonus, step: z.step };
    };
    // 実から生まれる子（決まった順で、まだ仲間でない子）。みんな仲間なら ''
    C.hdKid = function (s, id) { var x = C.jgOf(s, id, 1); if (x.at > 1) x.bo = 1; if (!x.kid || s.friends.indexOf(x.kid) >= 0 && !x.bo) x.kid = (C.hdOf(id).moji && C.T.eggLeft(s.hero, C.ownKid(s)) <= 0 ? [] : C.hdOf(id).kids).filter(function (k) { return s.friends.indexOf(k) < 0 && (s.hero.egg || {}).id !== k && !Object.keys(s.jg.m || {}).some(function (n) { return n !== id && s.jg.m[n].kid === k; }); })[0] || ''; return x.kid; };
    C.plus = function (day, n) { var t = new Date(day + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
    // もう仲間の子と、授業の木の実から生まれる約束の子。たまごを 配る・数える・えらぶ のどれも、この子たちを外す（同じ子が2人 生まれない・えらべない たまごが残らない）。たまごの分が足りない時は、授業では約束しない（hdKid）
    C.ownKid = function (s) { var m = s.jg && s.jg.m || {}; return s.friends.concat(Object.keys(m).map(function (k) { return m[k].kid; }).filter(function (k) { return k && s.friends.indexOf(k) < 0; })); };
    C.hdBorn = function (s, id) { var x = C.jgOf(s, id, 1); if (!x.kid || s.friends.indexOf(x.kid) >= 0) return ''; s.friends.push(x.kid); s.met[x.kid] = 1; return x.kid; };
    C.jgKind = function (s, q, a) {
      var z = function (t) { return String(t == null ? '' : t).replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); }); }, m, n, x, y, o1, t1, id; q = z(q); if (s.small) return false;
      // かけ算（2〜3けた × 1けた）で、くり上がった数を次のくらいに たす物。文章題は、答えが「文の中の2つの数をかけた数」の時だけ
      // 1けた × 1けた の文章題（2年生から）：答えが 2つの数の積の時だけ。2つの数を たしても同じになる「2と2」は 決められないので外す。1を外すのは「1さらに 4こ」「1人に 4こずつ」のように 1つ分を言う時だけで、「ずつ」「どの〜にも」など まとまりの言葉も要る（「あめが1こ、ガムが2こ、グミが3こ」を かけ算にしない）
      if (R.jugyou.hodo && R.jugyou.hodo.ka1 && s.pack && s.pack.g >= 2 && /[ぁ-んァ-ヶ一-龥]/.test(q.replace(/は[？?]?\s*$/, '')) && !/[×✕+＋−－十百]/.test(q)) { n = z(a).match(/\d+/g);
        // 漢数字・かなの数（一こ・ひとつ・いっこ・ふたり・一人一人）も数字にそろえてから数える。「0から」の0は数えない
        var KN = /一二三四五六七八九/.source, q9 = q.replace(/(^|[^\d])0から/, '$1').replace(/一人一人|一人ひとり|ひとりひとり|ひとり一人/g, '1人').replace(/(ひと|ふた|みっ|よっ|いつ|むっ|なな|やっ|ここの)つ/g, function (_, c) { return ['ひと', 'ふた', 'みっ', 'よっ', 'いつ', 'むっ', 'なな', 'やっ', 'ここの'].indexOf(c) + 1 + 'つ'; }).replace(/(ひと|ふた)(?=り|さら|皿|はこ|箱|ふくろ|袋|くみ|組|れつ|列)/g, function (c) { return c === 'ひと' ? 1 : 2; }).replace(/([12])り/g, '$1人').replace(/いっ(?=こ|個|ぽん|本|ぴき|匹|さつ|冊|かい|回)|いち(?=まい|枚|だい|台)/g, '1').replace(/[一二三四五六七八九](?=\s*(?:つ|人|こ|個|本|枚|まい|皿|さら|箱|はこ|袋|ふくろ|台|列|匹|ぴき|ひき|冊|さつ|日|週|班|組|円|回|まわり))/g, function (c) { return KN.indexOf(c) + 1; });
        t1 = q9.match(/\d+/g) || [];
        // 1つ分の「1」は数えない。答えが2つの数の積なので、3つの数の たし算と まぎれるのは 1・2・3 だけ（1＋2＋3＝2×3）。その時だけ、かけ算の決まった形の文に しぼる：「1人（入れ物・日など）に 2こ（ずつ）。3人では」「1こ 2円・1はこ 2こ入り」。足す言葉がある文と、「1こに 2こ、3本」のような ならべ方は しない
        var zu = /\d\s*にん\s*ずつ|\d\s*(?!少し|すこし)(?:(?!少し|すこし)[^\d、。\sをのとにが]){0,4}\s*ずつ/.test(q9);
        o1 = t1.length === 3 && t1.indexOf('1') >= 0 && (zu || /1\s*(?:さら|皿|はこ|箱|ふくろ|袋|つ|まい|枚|だい|台|れつ|列|人|にん|こ|個|本|ほん|ぴき|匹|さつ|冊|日|週間|はん|班|組|チーム)(?:の\s*[^\d、。に]{1,8})?(?:には|に\s*つき|に|あたり|分で?)\s*、?\s*[^\d、。]{0,12}[2-9]|1\s*(?:さら|皿|はこ|箱|ふくろ|袋|つ|まい|枚|こ|個|本|さつ|冊|人)(?:が|は|分)?\s*[2-9]\s*(?:円|こ入り|個入り|本入り|まい入り|枚入り)/.test(q9));
        if (o1 && t1.slice().sort().join() === '1,2,3') o1 = !/(?:^|[^わ])たし(?:て|ま|た|、|。|$)|(?:^|[^わ])たす|足[しす]|くわえ|加え/.test(q9) && function () {
          var W = { '\u76bf': 'さら', '\u7bb1': 'はこ', '\u888b': 'ふくろ', だい: '台', れつ: '列', にん: '人', はん: '\u73ed', くみ: '組', 枚: 'まい', 個: 'こ', ほん: '本', ぽん: '本' }, w = function (u) { return W[u] || u; }, U = 'さら|\u76bf|はこ|\u7bb1|ふくろ|\u888b|だい|台|れつ|列|人|にん|日|\u9031間|はん|\u73ed|組|くみ|チーム', V = '(円|人|にん|つ|こ|個|本|ほん|ぽん|枚|まい|\u76bf|さら|\u7bb1|はこ|\u888b|ふくろ|台|だい|列|れつ|匹|ぴき|ひき|びき|\u518a|さつ|日|\u73ed|組|[^\\d、。\\sをのとにが]{1,4}?)', E = new RegExp('1\\s*(' + U + '|こ|個|本|まい|枚|さつ|つ(?!の))?\\s*(つの|まいの)?\\s*お?(' + U + ')?(?:\\s*(?:には?|に\\s*つき)\\s*、)?[^\\d、。]{0,16}?\\s*([23])\\s*' + V + '(ずつ|入り|$|[^\\d])'), m = E.exec(q9), k = m && q9.slice(m.index + m[0].length).match(/([23])\s*([^\d、。\s]{1,4})?/), K = m && q9.slice(0, m.index).match(/([23])\s*([^\d、。\s]{1,4})?/), b, kau = m && (m[5] === '円' || m[6] === '入り');
          if (!m || k && (/^\s*と/.test(q9.slice(m.index + m[0].length - (m[6] === 'ずつ' || m[6] === '入り' ? 0 : m[6].length))) || /(?:^|[。、])\s*さらに|[^\d\s]\s+さらに/.test(q9))) return false; b = (k || K || [])[2] || ''; if (!k && !K) return false;
          var isi = /^(?:つ|まい)の$/.test(m[2] || '') || /1\s*(?:つ|まい|枚)の/.test(m[0]), a = w(m[3] || m[1] || ''), same = function (u) { return u && (b.indexOf(u) === 0 || Object.keys(W).some(function (z) { return W[z] === u && b.indexOf(z) === 0; })); }, wa = m[3] ? w(m[3]) : a;
          if (w(m[5]) === wa && !isi) return false;   // 「1はこに 2はこと 3はこ」
          if (isi) return (same(wa) || /^(?:つ|まい|枚)/.test(b)) && !/[23][^\d。]{0,12}と[^\d。]{0,12}[23]/.test(q9);
          return (same(wa) || kau && /^(?:こ|つ)$/.test(wa) && /^(?:こ|個|つ)/.test(b)) && (kau || zu || new RegExp('^(?:' + U + ')$').test(m[1] || m[3] || ''));
        }();
        if (o1) t1.splice(t1.indexOf('1'), 1); x = +t1[0]; y = +t1[1]; if ((o1 || zu || /どの[^。]{1,10}にも/.test(q9)) && !/[一二三四五六七八九](?!番|しょ|緒|度|角|輪)/.test(q9) && t1.length === 2 && x > 1 && x < 10 && y > 1 && y < 10 && x + y !== x * y && n && (n.length === 1 || n.length === 3 && n[0] * n[1] === x * y) && +n[n.length - 1] === x * y) return 'ka1'; }
      // 2けた × 2けた は、アイドルの教室（小3の設定の時だけ）。文章題は、答えが2つの数の積の時だけ
      if (R.jugyou.hodo && R.jugyou.hodo.k22 && s.pack && s.pack.g >= 3) { m = /^\D{0,8}(\d\d)\s*[×✕]\s*(\d\d)\D{0,4}$/.exec(q); n = z(a).match(/\d+/g); t1 = q.match(/\d+/g); if (!m && n && n.length === 1 && t1 && t1.length === 2 && t1[0].length === 2 && t1[1].length === 2 && t1[0] * t1[1] === +n[0]) m = 1; if (m) return 'k22'; }
      m = /^\D{0,8}(\d{2,3})\s*[×✕]\s*(\d)\D{0,4}$/.exec(q) || /^\D{0,8}(\d)\s*[×✕]\s*(\d{2,3})\D{0,4}$/.exec(q); n = z(a).match(/\d+/g); t1 = q.match(/\d+/g); if (t1 && t1.length === 3 && t1.indexOf('1') >= 0) t1.splice(t1.indexOf('1'), 1);   /* 「1こ 13円」の1は数えない */ if (!m && n && n.length === 1 && t1 && t1.length === 2 && t1[0] * t1[1] === +n[0]) m = [0, t1[0], t1[1]];
      if (m) { x = Math.max(m[1], m[2]); y = Math.min(m[1], m[2]); if (x > 999 || x < 11 || y > 9 || y < 2) return false; o1 = Math.floor(x % 10 * y / 10); return o1 || x > 99 && Math.floor(x / 10) % 10 * y > 9 ? 'kake' : false; }
      if (m = /^\D{0,8}(\d{2,4})\s*[−－-]\s*(\d{1,4})\D{0,4}$/.exec(q)) { x = +m[1]; y = +m[2]; if (x < y) return false; }
      else { m = q.match(/\d+/g); n = z(a).match(/\d+/g); if (!m || m.length !== 2 || !n || n.length !== 1) return false; x = Math.max(m[0], m[1]); y = Math.min(m[0], m[1]); if (x - y !== +n[0]) return false; }
      o1 = x % 10 < y % 10; t1 = Math.floor(x / 10) % 10 - o1 < Math.floor(y / 10) % 10; if (!o1 && !t1) { for (; y; x = Math.floor(x / 10), y = Math.floor(y / 10)) if (x % 10 < y % 10) o1 = true; if (!o1) return false; }
      if (R.jugyou.hodo && R.jugyou.hodo.h1 && x > 99 && x < 200 && y > 9 && y < 100 && t1) return o1 && (C.jgOf(s, 'h1') || {}).b ? 'h2' : 'h1';   // 百十なん − 2けた。先に「100から 1回だけ かりる」形
      id = x < 100 || !t1 || o1 && !(C.jgOf(s, 'kuri') || {}).b ? 'kuri' : 'hako'; return id;   // 一のくらいも くり下がる時は、1本目がまだなら1本目から
    };
    C.jgAsk = function (s, day) { var j = s.jg, t = C.atDue(s, day); if (t && !s.ow.ata && !C.hdOf(t.id) && !(j && j.hd === day)) { s.ow.ata = 1; C.jgOf(s, 'kuri', 1).at0 = day;   /* 紙が替わっても残る、案内した日 */ C.juOf(s).yo = day; return t.id; } if (!j || s.small || j.ask === day || j.hd === day || s.ju && s.ju.ask === day) return ''; var id = R.jugyou.list.filter(function (k) { var x = !C.hdOf(k) && C.jgOf(s, k); return x && x.w === day && !(x.l && x.l[0][0] === day); })[0]; if (id) j.ask = day; return id || ''; };   // 案内は1日1回。その日に受けていたら出さない
    // ---- 後回し（先生に きく） ---- 紙の問題を2回まちがえて、合う授業がある時だけ、1まとまりに1回。s.ow.at＝その問題の印、ati＝授業の番号、ata＝戦いの後に誘った。問題は残りに数えたまま、出す順だけ最後（owList）。まとまりが変わったら（次の紙・次の日）消えて、ふつうの残りにもどる
    C.atAble = function (s, x, day) { var o = s.ow, l; if (!C.kamiOn(s) || !o || o.d !== day || o.k !== 'pk' || o.end || o.at || x.like) return ''; l = C.owNow(s, day); return l.length > 1 && l.some(function (q) { return C.owKey(q) === 'pk|' + x.k; }) ? C.jgKind(s, x.q, x.a) || '' : ''; };
    C.atSet = function (s, x, id) { C.juOf(s).yo = s.ow.d; s.ow.at = 'pk|' + x.k; s.ow.ati = id; delete s.pend; };   // まだ解いていない問題のまま。まちがいにも数えない（くわしい記録には残る）
    C.atDue = function (s, day) { var o = s.ow; if (!o || !o.at || o.d !== day || o.end || !C.jgOk(s, o.ati)) return null; var q = C.owNow(s, day).filter(function (q) { return C.owKey(q) === o.at; })[0]; return q ? { q: q, id: o.ati } : null; };
    C.jgDue = function (s, day) { return R.jugyou.list.filter(function (k) { var x = !C.hdOf(k) && C.jgOf(s, k); return x && x.nx && day >= x.nx; })[0] || ''; };   // 「おぼえているかな」の1問を出す授業
    C.jgNext = function (s) { var f = function (t) { return R.jugyou.list.filter(function (k) { return t(C.jgOf(s, k) || {}); })[0]; }; var g = s.pack && s.pack.g || 0, G = R.jugyou.grade; return R.jugyou.list.filter(function (k) { return !C.hdOf(k) && (C.jgOf(s, k) || {}).w; })[0] || R.jugyou.list.filter(function (k) { return !C.hdOf(k) && G[k] && g >= G[k] && !(C.jgOf(s, k) || {}).b; })[0] || R.jugyou.list.filter(function (k) { return !C.hdOf(k) && !(G[k] > g) && !(C.jgOf(s, k) || {}).b; })[0] || ''; };   // 次のおすすめ。まちがえた型 → その学年で習う授業（rules.json の grade）→ まだの授業。上の学年の授業は すすめない
    // 終わった時。返す物＝コイン。見ただけでは0。1回目に合った問題だけ数える。コインは1日1回、「数字だけ」がはじめてできた時の上のせは1度だけ
    C.jgDone = function (s, r, day) {
      var j = C.jgOf(s, r.id || 'kuri', 1), G = R.jugyou, c = 0, d = function (n) { var t = new Date(day + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
      (j.l = j.l || []).unshift([day, r.mode, r.n, r.ok, r.last ? 1 : 0]); j.l = j.l.slice(0, 20);
      if (r.last) { j.g = r.mode === 'check' ? (j.g || 0) + 1 : 0; j.nx = d(G.next[Math.min(j.g, G.next.length - 1)]); delete j.w; } else { delete j.nx; j.g = 0; }
      r.exp = 0; r.bonus = 0; if (j.c !== day) { c = r.ok * G.one; if (c) { j.c = day; r.exp = r.ok * R.learn.exp; T.gain(s.hero, r.exp); } } if (r.last && r.mode !== 'check' && !j.b) { c += r.bonus = G.first; j.b = day; } s.coin += c; return c;   // コインと経験値は、1人で解けた分だけ・1日1回（普通に解いた時と同じ量）。見ただけでは0
    };
    // ---- かけ算道場（dojo/dojo.js） ---- s.dj＝{ st: {段: おぼえたしるし 1〜3}, at: {段: 途中の形}, tm: {段: ④の記録}, nx: {段: 次に確かめる日}, w: 最後に覚えた技の段, g: { d: 日, k: {計算: 1} } その日に経験値が付いた計算, ms: { d: 日, n: 段 } まちがえた九九, ask: 案内した日, l: 記録, mita・setu: 説明を見た }
    C.djOf = function (s) { var j = s.dj = s.dj || {}; ['st', 'at', 'tm', 'nx'].forEach(function (k) { j[k] = j[k] || {}; }); return j; };
    C.djDue = function (s, day) { var j = s.dj; if (!j || !j.nx) return 0; return +Object.keys(j.nx).sort(function (a, b) { return j.nx[a] < j.nx[b] ? -1 : j.nx[a] > j.nx[b] ? 1 : a - b; }).filter(function (n) { return day >= j.nx[n]; })[0] || 0; };
    // 九九（1けた×1けた）の式をまちがえた時に、段を覚えておく。文章題は見ない
    C.djMiss = function (s, q, day) { var m = /^([1-9])×([1-9])=?(?:は)?[？?。]?$/.exec(String(q || '').replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); }).replace(/＝/g, '=').replace(/\s/g, '')); if (!m || s.small) return 0; C.djOf(s).ms = { d: day, n: +m[1] }; return +m[1]; };
    // 戦いの後の案内。1日1回。まちがえた九九の段か、おぼえているかを確かめる日の段
    C.djAsk = function (s, day) { var j = s.dj, n; if (!j || s.small || j.ask === day) return null; if (j.ms && j.ms.d === day && !(j.l || []).some(function (x) { return x[0] === day && x[1] === j.ms.n; })) n = { n: j.ms.n, k: 'miss' }; else if (n = C.djDue(s, day)) n = { n: n, k: 'due' }; if (n) j.ask = day; return n || null; };
    // 1人で答えられた計算の分を、答えた瞬間に付ける（③と確かめだけ。④では呼ばない）。同じ計算は1日1回。返すのは、今回ふえた分
    C.djPay = function (s, n, won, day) { var j = C.djOf(s), o = { exp: 0, coin: 0 }; if (!j.g || j.g.d !== day) j.g = { d: day, k: {} }; (won || []).forEach(function (k) { var x = n + '×' + k; if (j.g.k[x] || j.h5 && j.h5.g && j.h5.g.d === day && j.h5.g.k[x]) return; j.g.k[x] = 1; o.exp += R.learn.exp; o.coin += R.dojo.coin; }); if (o.exp) { T.gain(s.hero, o.exp); s.coin += o.coin; } return o; };
    // 終わった時（やめた時も）。r＝Dojo.play の答え、mode＝'all'・'check'・'time'。経験値とコインは djPay が付けた後なので、ここでは付けない
    C.djDone = function (s, r, mode, day) {
      var j = C.djOf(s), n = r.dan, D = R.dojo, o = { waza: 0 }, d = function (k) { var t = new Date(day + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + k); return t.toISOString().slice(0, 10); };
      if (mode === 'time') { if (r.clear && (!j.tm[n] || r.ms < j.tm[n].ms)) j.tm[n] = { ms: r.ms, one: r.one }; }
      else if (mode === 'check') { if (r.clear) { j.st[n] = Math.min(3, (j.st[n] || 1) + 1); if (j.st[n] < 3) j.nx[n] = d(D.wait[1]); else delete j.nx[n]; } else if (!r.stop) j.nx[n] = d(1); }
      else if (r.clear) { if (!j.st[n]) { j.st[n] = 1; j.w = n; j.nx[n] = d(D.wait[0]); o.waza = n; } if (j.ms && j.ms.n === n) delete j.ms; }
      if ((r.log || []).length || r.clear) { (j.l = j.l || []).unshift([day, n, mode, r.solo, r.help, r.clear ? 1 : 0]); j.l = j.l.slice(0, 40); }
      return o;
    };
    // ---- 10の どうじょう（dojo/ju.js） ---- s.ju＝{ kai: 別の日に合格した数（2で のぼった）, d: 最後に合格した日, at: 途中の見え方, n: { d, c, ok } その日の問題数と「数だけ」でできた数, nx: 次に確かめる日, ck: 確かめに合格した数, g: { d, k } その日に経験値が付いた計算, ms: { d, a, b } くり下がりでまちがえた引き算, ask: 案内した日, yo: 「先生に きく」を選んだ・その案内を出した日（次の紙へ進んでも残る）, mai: 'mai'|'miss'|'off'（おうちの方が選ぶ）, l: 記録, t: 筆算の助けの記録 }
    C.juOf = function (s) { return s.ju = s.ju || {}; };
    C.juMai = function (s) { return s.ju && s.ju.mai || (s.pack && R.ju.mai.indexOf(s.pack.g) >= 0 ? 'mai' : 'miss'); };
    // いま できる事。mode＝'check'（3問の確かめ）・'all'（いつもの分）・''（きょうは無い）、max＝きょう あと何問
    C.juNow = function (s, day) { var j = s.ju || {}, left = R.ju.max - (j.n && j.n.d === day ? j.n.c : 0), kai = j.kai || 0, ok = j.n && j.n.d === day && j.n.ok || []; return { kai: kai, max: left, dekita: ok, mode: j.nx && day >= j.nx ? left < 3 ? '' : 'check' : kai < 2 && j.d !== day && left >= Math.min(3, 5 - ok.length) ? 'all' : '' }; };
    // 引き算の式で、一の位をまちがえた時に覚えておく（くり下がりのある物だけ）。v＝入れた答え、a＝正しい答え。返すのは [上の数, 下の数] か null
    C.juMiss = function (s, q, v, a, day) { if (s.small) return null; var z = function (t) { return String(t == null ? '' : t).replace(/《[^》]*》/g, '').replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); }).replace(/\s/g, ''); }, w = z(q), m = /^[^0-9]*(\d{2,3})[−－-](\d{1,3})(?:は|＝|=)?[□？?]?$/.exec(w) || /^(\d{2,3})から(\d{1,3})を(?:引|ひ)くと(?:いくつ|何)/.exec(w), x, y; if (!m || !/^\d+$/.test(z(v)) || +z(a) !== m[1] - m[2] || z(v) % 10 === z(a) % 10) return null; x = +m[1]; y = +m[2]; if (y > x || x % 10 >= y % 10) return null; C.juOf(s).ms = { d: day, a: x, b: y }; return [x, y]; };
    // 戦いの後の案内。1日1回。きょうもう やった日・授業に誘った日は出さない（授業の案内も、これを出した日は出さない）。子どもが自分で「先生に きく」を選んだ日も出さない（その約束の案内だけが出る）
    C.juAsk = function (s, day) { var j = s.ju || {}, M = C.juMai(s), n, k; if (s.small || M === 'off' || j.ask === day || j.n && j.n.d === day) return null; if (s.jg && (s.jg.ask === day || s.jg.hd === day) || j.yo === day) return null; n = C.juNow(s, day); k = n.mode === 'check' ? 'due' : n.mode !== 'all' ? '' : M === 'mai' ? 'mai' : j.ms && j.ms.d === day ? 'miss' : ''; if (k) C.juOf(s).ask = day; return k || null; };
    // 1問が合った瞬間に1回だけ：問題の数・できた数・合格・ごほうびを、ここ1か所でまとめて書く（途中で閉じても、ずれない）。q＝{ n, lv, solo }。返すのは、今回ふえた経験値とコイン
    // ごほうびは「数だけ」で、1人で、1回目にできた計算だけ。同じ計算は1日1回
    C.juSave = function (s, at, mode, q, day) {
      var j = C.juOf(s), o = { exp: 0, coin: 0 }, d; if (!j.n || j.n.d !== day) j.n = { d: day, c: 0, ok: [] }; j.n.c++; if (mode !== 'check') j.at = at; if (q.lv !== 4 || !q.solo) return o;
      if (mode !== 'check' && j.n.ok.indexOf(q.n) < 0 && j.n.ok.push(q.n) >= 5 && j.d !== day) { j.d = day; j.kai = (j.kai || 0) + 1; if (j.kai === 2) { j.ck = 0; d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + R.ju.wait[0]); j.nx = d.toISOString().slice(0, 10); } }
      if (!j.g || j.g.d !== day) j.g = { d: day, k: {} }; if (j.g.k[q.n]) return o; j.g.k[q.n] = 1; o.exp = R.learn.exp; o.coin = R.ju.coin; T.gain(s.hero, o.exp); s.coin += o.coin; return o;
    };
    // 終わった時（やめた時も）。確かめの次の日にちと、記録の1行（いつもの分の合格は juSave が書いた後）
    C.juDone = function (s, r, mode, day) {
      var j = C.juOf(s), d = function (k) { var t = new Date(day + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + k); return t.toISOString().slice(0, 10); };
      if (mode === 'check') { if (r.clear) { j.ck = (j.ck || 0) + 1; if (j.ck < R.ju.wait.length) j.nx = d(R.ju.wait[j.ck]); else delete j.nx; } else if (!r.stop) j.nx = d(1); }
      if ((r.log || []).length) { (j.l = j.l || []).unshift([day, mode, r.solo, r.help, r.clear ? 1 : 0, r.log.length ? Math.round(r.log.reduce(function (a, e) { return a + e.ms; }, 0) / r.log.length / 1000) : 0]); j.l = j.l.slice(0, 40); }
    };
    // 筆算の助けを使った時。1人で1回目にできた数／答えた計算の数（2つ）を残す
    C.juTasu = function (s, a, b, r, day) { var j = C.juOf(s); (j.t = j.t || []).unshift([day, a, b, (r.log || []).filter(function (e) { return e.solo; }).length, r.ok ? 1 : 0]); j.t = j.t.slice(0, 20); };
    // ---- 小さい子の道場「はこを かぞえる」（dojo/hako5.js） ---- s.dj.h5＝{ st: {1はこの数: 1}, g: { d: 日, k: {} } その日にごほうびが付いた問題, l: 記録 }。技は小学生の道場と同じ物（1〜5）、強さも同じ
    C.h5Of = function (s) { var j = C.djOf(s), h = j.h5 = j.h5 || {}; h.st = h.st || {}; return h; };
    // 1人で1回目に当てた時。経験値は普通の1問、コインは道場と同じ。同じ問題は1日1回（その日に小学生の道場でもらった分も）
    C.h5Pay = function (s, n, k, day) { var h = C.h5Of(s), x = n + '×' + k, o = { exp: 0, coin: 0 }; if (!h.g || h.g.d !== day) h.g = { d: day, k: {} }; if (h.g.k[x] || s.dj.g && s.dj.g.d === day && s.dj.g.k[x]) return o; h.g.k[x] = 1; o.exp = R.learn.exp; o.coin = R.dojo.coin; T.gain(s.hero, o.exp); s.coin += o.coin; return o; };
    C.h5Done = function (s, r, day) { var h = C.h5Of(s), w = 0; if (r.clear && !h.st[r.n]) { h.st[r.n] = 1; s.dj.w = w = r.n; } if (r.solo + r.help || r.clear) { (h.l = h.l || []).unshift([day, r.n, r.solo, r.help, r.clear ? 1 : 0]); h.l = h.l.slice(0, 40); } return { waza: w }; };
    // ---- 漢字（相手の攻撃を 書いて受ける）。J＝kanji.js の load、grade＝s.grade.kanji（1〜。0 のときは 算数の学年と同じ） ----
    C.kGrade = function (s) { return (s.grade && s.grade.kanji) || s.hero.grade || 1; };
    C.kanjiPick = function (s, J, day, last) {
      var g = C.kGrade(s), K = s.hero.kan || {}, l = Object.keys(J).sort(function (a, b) { return J[a].g - J[b].g; }), at = l.map(function (k) { return J[k].g; }).indexOf(g) + (s.grade.from || 0), end = l.map(function (k) { return J[k].g; }).lastIndexOf(g) + 1, cur = l.slice(at, end), prev = l.slice(Math.max(0, at - 160), at);
      while (end < l.length && cur.every(function (k) { return K[k]; })) { end = Math.min(l.length, end + 40); cur = l.slice(at, end); }   // ぜんぶ書いたら、次の学年の字へ
      var k = T.kanjiPick(s.hero, cur, prev, day, G.rng(nextSeed(s)), (s.kanL || []).concat(last || [])); s.kanL = (s.kanL || []).concat(k).slice(-4); return J[k];   // すぐ前の4字は出さない（少し間をあけて思い出す）
    };
    C.kanjiCount = function (J, g) { return Object.keys(J).filter(function (k) { return J[k].g === g; }).length; };
    C.kanjiStat = function (s, J) { var K = s.hero.kan || {}, l = Object.keys(K).filter(function (k) { return J[k]; }); return { n: l.length, good: l.filter(function (k) { return K[k].b >= 2; }).length, weak: l.filter(function (k) { return K[k].b === 0; }), t: sum('t'), o: sum('o'), ct: sum('ct'), co: sum('co'), ot: sum('ot'), oo: sum('oo'), jun: l.filter(function (k) { return K[k].jz > 1; }) }; function sum(a) { return l.reduce(function (v, k) { return v + (K[k][a] || 0); }, 0); } };
    C.setMath = function (s, g, from) { T.setGrade(s.hero, g, from); };
    C.setKanji = function (s, g, from) { var o = s.grade || {}; s.grade = { kanji: g, from: from || 0 }; ['kana', 'word', 'nazo'].forEach(function (k) { if (o[k] != null) s.grade[k] = o[k]; }); };   // from＝その学年の何字目から（0〜）
    var RANK = { good: 'a', ok: 'b', rough: 'c', miss: 'd' };
    // r＝write.js の答え { g, k, peek }。受けた段（engine.js の guard）と 経験値を返す
    // 紙の宿題で書いた字を、「3回できたらマスター」の復習に入れる（全体レビュー12、2026-12-29）。はじめての字は、紙で見たばかりかもしれないので数えず、次の日の復習から。もう復習中の字は、日が来ていて、何も見ずに書けていれば1回分。経験値と問題の数は packDone が入れるので、ここでは足さない
    C.kanjiPaper = function (s, list, day) {
      var t = dayNo(day); C.gotInit(s); list.forEach(function (a) { if (!a.k || a.trace) return; var nw = C.kanjiNew(s, a.k), p; T.kanji(s.hero, { c: a.k, q: RANK[a.g], saw: a.peek || nw, aid: a.aid || a.cue, day: day, noexp: true }); p = s.hero.kan[a.k]; jiMark(p, a, t, true); junMark(p, a, t); if (nw || a.peek || a.g === 'miss') FK.seen(p, t); cued(p, a, a.g !== 'miss' && !a.peek); got(s, 'kj|' + a.k, p.b >= 2, day); });
    };
    C.kanjiDone = function (s, r, day) { if (!r.trace && r.g !== 'miss') C.tane(s, 'kj|' + r.k, day); if (r.trace) { var dt = C.quizDay(s, day), et = R.kanji.exp.c; dt.kn = (dt.kn || 0) + 1; dt.ksec = (dt.ksec || 0) + r.sec; T.gain(s.hero, et); if (r.g !== 'miss' && C.kanjiNew(s, r.k)) (s.hero.kan = s.hero.kan || {})[r.k] = { b: 0, due: dayNo(day) + 1, no: dayNo(day), n: 0, day: day, k: 1 }; else if ((s.hero.kan || {})[r.k]) FK.seen(s.hero.kan[r.k], dayNo(day)); junMark((s.hero.kan || {})[r.k], r, dayNo(day)); if (!r.word) C.owAdd(s, 'kj|' + r.k, false, day); return { rank: r.g === 'miss' ? 'd' : 'c', exp: et }; } W.kanji(s, RANK[r.g]); var a = { c: r.k, q: RANK[r.g], saw: r.peek || C.kanjiNew(s, r.k) && C.fk.sawNew(s, r.k, day), aid: r.aid || r.cue, day: day }, d = C.quizDay(s, day), q = T.kanjiRank(a, s.hero), nw = C.kanjiNew(s, r.k), bd = ((s.hero.kan || {})[r.k] || {}).day, e = (C.gotInit(s), T.kanji(s.hero, a)); if (!r.word) C.owAdd(s, 'kj|' + r.k, q < 'd' && !r.peek, day); jiMark(s.hero.kan[r.k], r, dayNo(day), true); junMark(s.hero.kan[r.k], r, dayNo(day)); cued(s.hero.kan[r.k], r, q < 'd' && !r.peek); got(s, 'kj|' + r.k, s.hero.kan[r.k].b >= 2, day); sodate(s, 'kk', { right: q < 'd', hint: r.peek }, day, false, !!bd && bd !== day); if (!nw) recall(s, r, d, q); d.kn = (d.kn || 0) + 1; d.kok = (d.kok || 0) + (q < 'd' && !r.peek ? 1 : 0); d.ksec = (d.ksec || 0) + r.sec; return { rank: q, exp: e }; };
    // 字の形の苦手（覚えた度合い b とは別）。p.z＝0 安定〜3 とても苦手、p.h＝新しい8回の1回目の結果（a〜d）、p.f＝いちばん新しい くずれた所。お手本を見て書けただけでは、あまり下げない。くずれた字は、覚えていても次の日にまた出す
    function jiMark(p, r, t, kj) {
      var q = RANK[r.raw || r.g]; p.z = Math.max(0, Math.min(3, (p.z || 0) + (r.peek ? { a: -1, b: 0, c: 1, d: 2 } : { a: -2, b: -1, c: 1, d: 2 })[q])); p.h = ((p.h || '') + q).slice(-8); if (r.f) p.f = r.f.t; else if (q < 'c') delete p.f;
      if (p.z && p.b < 3 && p.due > t + 1) p.due = t + 1; if (kj && p.b < 3 && p.z >= 2 && q === 'd' && p.k < R.kanji.sore.max) p.due = t;
    }
    // 書き順の記録（本人 2026-12-30）。合否・段（b）・形の苦手（z）には入れない。p.ot＝見分けられた回数、p.oo＝うち合った、p.jz＝0〜3 書き順をくり返しちがう度合い。r.order が無い時（見分けに自信が無い）は何もしない
    // jz が2以上なら、次の日にまた出し、「字の練習」にも入れる。書き順は 字が書けた後にだけ見せるので、段・コイン・「1回目で正解」は、見せたことを気にしない
    function junMark(p, r, t, ren) {
      if (!p) return; if (r.order != null) { p.ot = (p.ot || 0) + 1; p.oo = (p.oo || 0) + (r.order ? 1 : 0); p.jz = Math.max(0, Math.min(3, (p.jz || 0) + (r.order ? -1 : 1))); if (!p.jz) delete p.jz; else if (!ren && p.jz > 1 && p.b < 3 && p.due > t + 1) p.due = t + 1; }
    }
    // 「字の練習」で、書き順だけが苦手な字を お手本を見て書いた。段・経験値・次に出す日は変えない（その日に もう一度書いても 段は上がらない）
    C.junRen = function (s, r, day) { C.junSaw(s, r.k, day); junMark((s.hero.kan || {})[r.k], r, dayNo(day), true); };
    C.junSaw = function (s, k, day) { var p = (s.hero.kan || {})[k]; if (p) p.no = dayNo(day); };   // お手本を見せた時に呼ぶ（とちゅうで閉じても残る）
    // 1文字で安定した字か（思い出して書けて、形もくずれていない）。安定したら、次からは2〜3文字の言葉で書く。言葉の中でくずれたら z が上がり、1文字の練習に戻る
    C.jiOk = function (s, k) { var p = (s.hero.kan || {})[k]; return !!p && p.b >= 1 && !p.z; };
    C.jiZ = function (s, k) { var p = (s.hero.kan || {})[k]; return p && p.z || 0; };
    // 苦手な字（苦手な順）。J＝kanji.js の load。{ k, z, h, f }
    C.jiWeak = function (s, J) { var K = s.hero.kan || {}; return Object.keys(K).filter(function (k) { return J[k] && (K[k].z || K[k].jz > 1); }).map(function (k) { return { k: k, z: K[k].z || 0, h: K[k].h || '', f: K[k].z ? K[k].f : 'order' }; }).sort(function (a, b) { return b.z - a.z || K[a.k].n - K[b.k].n; }); };
    // 前は苦手だったのに、新しい2回がどちらも書けて、日をあけても書けた字
    C.jiGood = function (s, J) { var K = s.hero.kan || {}; return Object.keys(K).filter(function (k) { return J[k] && !K[k].z && K[k].b >= 2 && /[cd].*[ab][ab]$/.test(K[k].h || ''); }); };
    function wordOf(s, W, J, k, t, r) {                 // k の入った言葉。ほかの漢字は、書いたことがあって苦手でない字だけ
      var K = s.hero.kan, last = s.kanW || [], g = Math.max(C.kGrade(s), J[k].g), l = W.filter(function (w) { return w.g <= g && w.h.indexOf(k) >= 0 && w.h.every(function (c) { return K[c] && !(K[c].z >= 2); }) && last[last.length - 1] !== w.w; }), top = -1e9, best = null;
      l.forEach(function (w) { var v = r() * 2 + w.h.filter(function (c) { return K[c].due <= t; }).length - (last.indexOf(w.w) >= 0 ? 3 : 0); if (v > top) { top = v; best = w; } }); if (best) s.kanW = last.concat(best.w).slice(-8); return best;
    }
    // マスターして、確かめの日もまだの字か。単語の中では、はじめから書いてあり、書かせない（given。本人「3回目正解なら除外」）
    function given(P, k, t) { var p = P && P[k]; return !!p && p.b >= C.fk.DONE && p.due > t; }
    function wordList(s, w, t, me) { var K = s.hero.kan || {}; return { w: w, list: w.x.map(function (x) { return x.kn ? given(s.hero.kana, x.k, t) ? { x: x, given: 1 } : { x: x, first: false, cue: 0 } : given(K, x.k, t) && x.k !== me ? { x: x, given: 1 } : { x: x, first: !K[x.k], cue: C.kanjiCue(s, x), z: C.jiZ(s, x.k) }; }) }; }
    // 次に書く物：{ x: 1文字 } か { kw: 言葉 }
    C.writeNext = function (s, W, J, day, last) {
      var md = C.wordMode(s), t = dayNo(day), r = G.rng(nextSeed(s)), K = s.hero.kan = s.hero.kan || {}, w = null, me;
      if (md && r() < R.kanji.word.next) { var l = Object.keys(K).filter(function (k) { return J[k] && !K[k].wd && C.jiOk(s, k) && k !== last && !given(K, k, t); }); while (l.length && !w) { me = l.splice(Math.floor(r() * l.length), 1)[0]; w = wordOf(s, W, J, me, t, r); } }   // 1文字で書けたばかりの字は、その日のうちに言葉で
      if (w) return { kw: wordList(s, w, t, me) }; if (md === 2 && (w = C.kanjiWord(s, W, J, day))) return { kw: w };
      var x = C.kanjiPick(s, J, day, last); if (md && C.jiOk(s, x.k) && (w = wordOf(s, W, J, x.k, t, r))) return { kw: wordList(s, w, t, x.k) }; return { x: x };
    };
    C.wordFor = function (s, W, J, k, day) { var w = wordOf(s, W, J, k, dayNo(day), G.rng(nextSeed(s))); return w && wordList(s, w, dayNo(day), k); };
    // 穴埋め（思い出して書く）の記録。字ごと kan[字]＝{ t 手がかり無しで出た回数, o うち見ないで書けた, ct・co 手がかり有り }、日ごと kt・ko、直近10回 s.kanR
    function recall(s, r, d, q) { var p = s.hero.kan[r.k], ok = q < 'd' && !r.peek ? 1 : 0, c = r.cue || r.aid ? 'c' : ''; p[c + 't'] = (p[c + 't'] || 0) + 1; p[c + 'o'] = (p[c + 'o'] || 0) + ok; d.kt = (d.kt || 0) + 1; d.ko = (d.ko || 0) + ok; s.kanR = (s.kanR || []).concat(ok).slice(-10); }
    // 手がかりに はじめの何画を見せるか（0＝なし）。まだ思い出せていない字だけに出し、書けたら消す。直近の書けた割合が cue.low より低い間は多めに出す
    // cs＝手がかり付きで書けた。次は手がかり無しで出す（そうしないと「いつも出す」の子が先へ進めない）。まちがえたら、また付ける
    function cued(p, r, ok) { if (!ok) delete p.cs; else if (r.cue) p.cs = 1; }
    C.kanjiCue = function (s, x) { var p = (s.hero.kan || {})[x.k], md = C.ansMode(s); if (md !== 'pick') return 0; var U = R.kanji.cue, l = s.kanR || [], low = l.length >= 6 && l.reduce(function (a, b) { return a + b; }, 0) / l.length < U.low, n = x.s.length; if (!p || n < 3 || p.cs) return 0; var f = p.b === 0 ? (low ? U.more : U.part) : p.b === 1 && low ? U.part : 0; return f ? Math.max(1, Math.floor(n * f)) : 0; };
    // 上の手がかりは「いつも出す」の子だけ。ほかの子は、10秒 書き出せない時に下書きを出す（write.js の hint。本人 2026-12-29）
    // はじめての漢字を、なぞり書きから始めるか。s.grade.nazo：1 なぞりから・0 お手本をまねる・無し＝漢字が2年までの子は なぞりから
    C.nazo = function (s) { var v = s.grade && s.grade.nazo; return v == null ? C.kGrade(s) <= 2 : !!v; };
    C.setNazo = function (s, v) { s.grade.nazo = v ? 1 : 0; };
    // 2〜3文字の言葉（Kanji.words の1つ）。出さないときは null。s.grade.word：0＝出さない、1（無しも同じ）＝書いたことのある字だけでたまに、2＝多め（はじめての字も2つまで。先にお手本を見せる）
    // ---- 答え方（助けの出し方）---- s.ans = { m: 'step'|'self'|'pick', c: { 段や問題: 続けて1回目に合った数 }, ng: 入力で続けてまちがえた数, rest: 選ぶ形で休む残りの問題数 }
    // step＝はじめは選ぶ。できた段は自分で入力。まちがいが続いたら、しばらく選ぶ形にもどす　self＝はじめから入力、漢字もお手本なしから　pick＝いつも選ぶ。数字は rules.json の ask
    C.ansMode = function (s) { return s.ans && s.ans.m || 'step'; };
    C.setAns = function (s, m) { s.ans = s.ans || {}; s.ans.m = m; s.ans.ng = s.ans.rest = 0; };
    C.askIn = function (s, key, one) { var m = C.ansMode(s), a = s.ans || {}; return m === 'self' || m === 'step' && !a.rest && ((a.c || {})[key] || 0) >= (one ? 1 : R.ask.need); };   // one＝写真の問題（1問ずつ覚えている）
    C.askLog = function (s, key, typed, right) {                       // 1問ごとに、1回目の結果を入れる
      var a = s.ans = s.ans || {}, c = a.c = a.c || {}; if (a.rest) a.rest--; c[key] = right ? Math.min(9, (c[key] || 0) + 1) : 0;
      if (typed) { a.ng = right ? 0 : (a.ng || 0) + 1; if (!right) c[key] = 0; if (a.ng >= R.ask.ng) { a.ng = 0; a.rest = R.ask.rest; } }
    };
    C.wordMode = function (s) { var v = s.grade && s.grade.word; return v == null ? 1 : v; };
    C.setWord = function (s, v) { s.grade.word = v; };
    C.kanjiWord = function (s, W, J, day) {
      var md = C.wordMode(s), O = R.kanji.word, K = s.hero.kan || {}, t = dayNo(day), r = G.rng(nextSeed(s)), g = C.kGrade(s), last = s.kanW || [], best = null, top = -1e9; if (!md || r() >= O.rate[md]) return null;
      W.forEach(function (w) {
        var u = w.h, nw = u.filter(function (k) { return !K[k]; }).length; if (nw > O.fresh[md] || u.some(function (k) { return K[k] && K[k].z >= 2; }) || w.g > g || last.indexOf(w.w) >= 0 || u.every(function (k) { return given(K, k, t); })) return;
        var v = r() * 2 + u.filter(function (k) { return K[k] && K[k].due <= t; }).length + (w.g === g ? 0.5 : 0) - nw; if (v > top) { top = v; best = w; }
      }); if (!best) return null; s.kanW = last.concat(best.w).slice(-8);
      return wordList(s, best, t);
    };
    // 1字ずつ、1文字の漢字と同じに記録する。段は言葉ぜんたい、経験値は字の数だけ入る
    C.kanjiWordDone = function (s, r, day) { var e = 0, n = r.list.length; r.list.forEach(function (a) { if (a.kn) return; e += C.kanjiDone(s, { g: a.g, raw: a.raw, f: a.f, k: a.k, trace: a.trace, peek: a.peek, cue: a.cue, aid: a.aid, order: a.order, sec: r.sec / n, word: 1 }, day).exp; if (a.g !== 'miss' && !a.peek && s.hero.kan[a.k]) s.hero.kan[a.k].wd = 1; }); C.owAdd(s, 'kw|' + r.list.map(function (a) { return a.k; }).join(''), RANK[r.g] < 'd' && !r.list.some(function (a) { return a.peek; }), day); var d = C.quizDay(s, day); d.kw = (d.kw || 0) + 1; return { rank: RANK[r.g], exp: e }; };
    // ---- ひらがなの単語。W＝kanji.js の kana。hero.kana[字]＝{ b 覚えた度合い, due, n, day, k, t 見ないで書く番, o うち書けた, ot 書き順を見た数, oo うち合った、w 一度は身についた（別の日にも書けた。まちがえても消さず、復習で出す） } ----
    // s.grade.kana：1＝出す、0＝出さない、無し＝漢字が1年なら出す。基本の45字が全部身につくまでは漢字の代わりに出し、そのあとは復習だけ
    C.kanaOn = function (s) { var v = s.grade && s.grade.kana; return v == null ? C.kGrade(s) === 1 : !!v; };
    C.setKana = function (s, v) { s.grade.kana = v ? 1 : 0; };
    var KANA = 'つしくへのいこりてもうけにとたちそひすせんふるろかきさまらえやゆよみほはなねれわめぬおあむ'.split('');
    C.kanaAll = KANA;
    C.kanaStat = function (s) { var K = s.hero.kana || {}, l = Object.keys(K), sum = function (a) { return l.reduce(function (v, k) { return v + (K[k][a] || 0); }, 0); }; return { all: KANA.length, n: KANA.filter(function (k) { return K[k]; }).length, good: KANA.filter(function (k) { return K[k] && K[k].w; }).length, t: sum('t'), o: sum('o'), ot: sum('ot'), oo: sum('oo'), weak: l.filter(function (k) { return K[k].ot > K[k].oo; }).sort(function (a, b) { return (K[b].ot - K[b].oo) - (K[a].ot - K[a].oo); }) }; };
    C.kanaWord = function (s, W, day, sure) {        // 次の単語。出さないときは null。sure＝出すと決めた後（fuku.js）
      if (!C.kanaOn(s)) return null; var K = s.hero.kana || {}, t = dayNo(day), r = G.rng(nextSeed(s)), st = C.kanaStat(s), end = st.good >= st.all, due = function (k) { return K[k] && K[k].due <= t; }, last = s.kanaW || [];
      if (!sure && !end && r() < R.kanji.kana.mix) return null;   // 覚えている途中も、ときどき漢字を書く
      if (!sure && end && (r() >= R.kanji.kana.review || !Object.keys(K).some(due))) return null;
      var best = null, top = -1e9; W.words.forEach(function (w) {
        var u = w[0].split('').filter(function (k, i, a) { return a.indexOf(k) === i; }), nw = u.filter(function (k) { return !K[k]; }), v; if (u.every(function (k) { return given(K, k, t); })) return; v = r() - Math.max(0, nw.length - R.kanji.kana.fresh) * 5 - (last.indexOf(w[0]) >= 0 ? 6 : 0) - w[0].length * 0.6;
        u.forEach(function (k) { if (due(k)) v += K[k].b ? 1.5 : 2.5; else if (!K[k]) { var i = KANA.indexOf(k); v += i < 0 ? 0.6 : 1.8 - i / KANA.length; } else v -= 0.3; if (K[k] && K[k].jz > 1 && due(k)) v += 1; }); if (v > top) { top = v; best = w; }
      }); if (!best) return null; s.kanaW = last.concat(best[0]).slice(-6);
      var seen = {}; return { word: best[0], pic: best[1], list: best[0].split('').map(function (k) { var x = W.ch[k], f = !K[k] && !seen[k], n = x.s.length; seen[k] = 1; return given(K, k, t) ? { x: x, given: 1 } : { x: x, first: f, cue: C.ansMode(s) === 'pick' && K[k] && K[k].b === 0 && !K[k].cs && n > 2 ? 1 : 0 }; }) };
    };
    C.kanaDone = function (s, r, day) {
      var K = s.hero.kana = s.hero.kana || {}, t = dayNo(day), d = C.quizDay(s, day), w = R.kanji.wait, e; C.gotInit(s); C.owAdd(s, 'kn|' + r.list.map(function (a) { return a.k; }).join(''), r.list.every(function (a) { return a.g !== 'miss' && !a.peek; }), day);
      r.list.forEach(function (a) {
        if (a.trace && !K[a.k]) return; var p = K[a.k] || (K[a.k] = { b: 0, due: t, n: 0 }); if (a.trace) { p.k = p.day === day ? (p.k || 0) + 1 : 1; p.day = day; FK.seen(p, t); junMark(p, a, t); return; } var good = a.g !== 'miss'; p.k = p.day === day ? (p.k || 0) + 1 : 1; p.day = day; p.n++;
        if (!a.first) { p.t = (p.t || 0) + 1; p.o = (p.o || 0) + (good && !a.peek ? 1 : 0); }
        if ((a.peek || !good) && !a.first && p.b > 0) FK.down(p, t); else if (a.first || a.peek || !good) { p.b = 0; p.no = t; p.due = t + (p.k < 4 ? 0 : 1); } else if (a.aid || a.cue || a.raw === 'rough') FK.seen(p, t); else if (FK.ripe(p, w, t)) { FK.up(p, w, t); if (p.b >= R.kanji.kana.good) p.w = 1; } else FK.keep(p, w, t); junMark(p, a, t); cued(p, a, good && !a.peek); got(s, 'kn|' + a.k, p.w, day);   // raw が rough＝読めるが 形が大きくくずれた：まちがいにはせず、次の日にもう一度
      });
      e = Math.round(R.kanji.exp[RANK[r.g]] * ((s.kanaD || {}).d === day && s.kanaD.n >= R.kanji.kana.full ? R.kanji.sameDay : 1)); s.kanaD = { d: day, n: (s.kanaD || {}).d === day ? s.kanaD.n + 1 : 1 }; sodate(s, 'kk', { right: RANK[r.g] < 'd' }, day); T.gain(s.hero, e); d.hn = (d.hn || 0) + 1; d.ksec = (d.ksec || 0) + r.sec; return { rank: RANK[r.g], exp: e };
    };
    function dayNo(d) { return Math.floor(Date.parse(d + 'T00:00:00Z') / 864e5); }
    C.kanjiNew = function (s, k) { return T.kanjiNew(s.hero, k); };
    C.kanjiRank = function (s, r) { return T.kanjiRank({ q: RANK[r.g], c: r.k, saw: r.peek }, s.hero); };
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
    // 武器と防具の値段（rules.json の nedan）。day＝何日分のコインか。敵のコインと同じ式で、レベルといっしょに上がる
    // コインの倍率。敵のコイン・洞窟・物語・値段が、全部これを使う。レベル100までは coinPerFoeLv ずつ、100より上は ゆるく（けた数が増えすぎないように）
    C.coinMul = function (lv) { return 1 + (Math.min(lv, 100) - 1) * R.coinPerFoeLv + Math.max(0, lv - 100) * R.nedan.over; };
    C.nedan = function (it) { var v = R.nedan.base * it.day * C.coinMul(it.lv), u = v < 100 ? 10 : v < 1000 ? 50 : v < 10000 ? 100 : 500; return Math.round(v / u) * u; };
    if (R.level.max > 100) R.items.forEach(function (i) { if (i.hi) { i.l0 = i.lv; i.lv = i.hi; } });   // レベルの上限が999になったら、買えるレベルも広げた方（hi）に替わる
    // 武器の強さ：表には割合だけを書く。p 攻撃・pm まほう・ps すばやさ・pp MP＝買えるレベルの主人公の、素の能力の何割か（レベルの上限や伸び方が変わっても、強さの順と効き目がずれない）
    R.items.forEach(function (i) { if (!i.p) return; var b = G.stats(R, 'hero', i.lv, {}); i.v = Math.round(b.atk * i.p); [['pm', 'mag'], ['ps', 'spd'], ['pp', 'mp']].forEach(function (k) { if (i[k[0]]) i[k[1]] = Math.round(b[k[1]] * i[k[0]]); }); i.txt = i.txt.replace(/\{(\w+)\}/g, function (_, k) { return i[k]; }); });
// 武器のほかの装備：pd ぼうぎょ・pp MP・ps すばやさ＝買えるレベルの素の能力の何割か、g＝守った時に受けるダメージの倍、rate＝res の属性の攻撃を受けた時の倍。v＝店や装備の画面に出す数
    R.items.forEach(function (i) { var q = { a: ['pd', 'def'], h: ['pp', 'mp'], f: ['ps', 'spd'] }[i.k]; if (q) i.v = Math.max(1, Math.round(G.stats(R, 'hero', i.lv, {})[q[1]] * i[q[0]])); else if (i.k !== 'w') i.v = Math.round((1 - (i.g || i.rate)) * 100); });
    // 広げる前のレベル（l0）での数。前から持っている子は、ここから始まる（engine.js の fit）
    R.items.forEach(function (i) { if (!i.l0) return; var b = G.stats(R, 'hero', i.l0, {}), q = { a: ['pd', 'def'], h: ['pp', 'mp'], f: ['ps', 'spd'] }[i.k]; i.lo = {}; if (i.k === 'w') [['p', 'atk', 'v'], ['pm', 'mag', 'mag'], ['ps', 'spd', 'spd'], ['pp', 'mp', 'mp']].forEach(function (k) { if (i[k[0]]) i.lo[k[2]] = Math.round(b[k[1]] * i[k[0]]); }); else if (q) i.lo.v = Math.max(1, Math.round(b[q[1]] * i[q[0]])); });
    C.val = function (s, i) { return G.fit(i, 'v', T.eff(s.hero)); };   // 画面に出す数＝今のレベルで本当に効く数。レベルで買えない決まりは無いので（本人 2027-01-01）、買う前の物も同じ
    R.items.forEach(function (i) { if (i.day) i.coin = C.nedan(i); });
    C.items = function (k) { return R.items.filter(function (i) { return i.k === k && !i.wait && !i.off; }); };   // 並びは表の順。wait＝絵がまだ無い物
    // s.have＝買った武器と服。買った物は残り、いつでも持ち替えられる。?v=74 より前の記録は、今の装備までの物を全部持っていることにする（前は店の順に買う決まりだったため。add＝後から増やした物）
    // s.sb＝装備が6種類になった後の記録。前は「よろい」だったナミノカブト・ダイチノタテを新しい種類へ移し、代わりのよろいを渡す（守りは下がらない）。s.sbn＝お知らせする物
    C.KINDS = ['w', 'h', 'a', 's', 'f', 'o'];
    C.haveInit = function (s) {
      if (!s.have) { var H = s.have = {}, now = G.find(R.items, s.hero.w), A0 = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6']; C.items('w').forEach(function (x) { if (x.id === s.hero.w || !x.add && now && x.v <= now.v) H[x.id] = 1; }); A0.slice(0, A0.indexOf(s.hero.a) + 1).concat(s.hero.a || []).forEach(function (id) { H[id] = 1; }); }
      if (s.sb) return; s.sb = 1; [['a3', 'b1'], ['a4', 'b6']].forEach(function (m) { if (!s.have[m[0]]) return; s.have[m[1]] = 1; s.hero[G.find(R.items, m[0]).k] = m[0]; if (s.hero.a === m[0]) s.hero.a = m[1]; (s.sbn = s.sbn || []).push(m); });
    };
    // 強さの順番。おまもりは、今の章の敵の属性に効く物ほど上
    C.power = function (s, it) { return !it ? -1 : it.k === 'o' ? C.wilds(s).filter(function (m) { return m.type === it.res; }).length : C.val(s, it); };
    C.best = function (s, k) { return C.items(k).filter(function (x) { return C.has(s, x.id); }).reduce(function (a, x) { return !a || C.power(s, x) > C.power(s, a) ? x : a; }, G.find(R.items, s.hero[k])); };   // 持っている物の中で、いちばん強い物（同じなら今の物）
    C.has = function (s, id) { C.haveInit(s); return !!s.have[id]; };
    C.nextItem = function (s, k) {                                  // 店のおすすめ：今より強くて、いま買えるいちばん強い物。買える物が無ければ、次に強い物
      var now = G.find(R.items, s.hero[k]), l = C.items(k).filter(function (x) { return C.power(s, x) > C.power(s, now) && !C.has(s, x.id); }), can = l.filter(function (x) { return C.canBuy(s, x); }); return (k === 'o' ? can.sort(function (a, b) { return C.power(s, a) - C.power(s, b); }) : can)[can.length - 1] || l[0] || null;
    };
    C.canBuy = function (s, it) { return !!it && !C.has(s, it.id) && s.coin >= it.coin; };   // コインが足りれば、レベルに関係なく買える（本人 2027-01-01）
    C.buy = function (s, it) { if (!C.canBuy(s, it)) return false; s.coin -= it.coin; s.have[it.id] = 1; s.hero[it.k] = it.id; return true; };
    C.wear = function (s, it) { if (!C.has(s, it.id)) return false; s.hero[it.k] = it.id; return true; };
    // ---- 道具（rules.json の tools）。数は s.tool、回復薬だけは前からの s.pot ----
    C.tool = function (id) { return G.find(R.tools.list, id); };
    C.toolN = function (s, id) { return id === 'pot' ? s.pot : s.tool && s.tool[id] || 0; };
    function toolAdd(s, id, n) { if (id === 'pot') s.pot += n; else { s.tool = s.tool || {}; s.tool[id] = (s.tool[id] || 0) + n; } }
    C.toolRoom = function (s, id) { var t = C.tool(id); return Math.max(0, Math.min(t.max - C.toolN(s, id), Math.floor(s.coin / t.coin))); };   // いま買える数
    C.buyTool = function (s, id, n) { n = n || 1; if (n < 1 || n > C.toolRoom(s, id)) return false; s.coin -= C.tool(id).coin * n; toolAdd(s, id, n); return true; };
    // 戦いの中で使えるか。だめな時は理由（none＝無い、full＝使わなくてよい・もう効いている）。数の上限は無い。手番も問題もランプも変えない
    // 回復する道具（rate・mp）は1こで1人だけ（本人 2027-01-01）。k＝'hero'|'friend' を渡すと、その1人に使えるか
    function lack(t, u) { return t.rate ? u.hp > 0 && u.hp < u.s.hp : u.mp < (u.s.mp || 0); }
    C.toolWhy = function (s, B, id, k) {
      var t = C.tool(id), l = k ? [B[k]] : [B.hero, B.friend]; if (!C.toolN(s, id)) return 'none';
      return (t.rate || t.mp ? l.some(function (u) { return lack(t, u); }) : t.shield ? !B.shield || B.shield.rate > t.shield : (B.up || 1) < t.up) ? '' : 'full';
    };
    C.toolUse = function (s, B, id, k) {
      var t = C.tool(id), o = {}; if (!k && (t.rate || t.mp)) k = ['hero', 'friend'].filter(function (x) { return lack(t, B[x]); }).sort(function (a, b) { return t.rate ? B[a].hp / B[a].s.hp - B[b].hp / B[b].s.hp : B[a].mp / B[a].s.mp - B[b].mp / B[b].s.mp; })[0];   // 相手を言わなければ、割合の低い方
      if (C.toolWhy(s, B, id, t.rate || t.mp ? k : '')) return null; toolAdd(s, id, -1); (B.tools = B.tools || []).push(id);
      ['hero', 'friend'].forEach(function (x) { var u = B[x], h = u.hp, m = u.mp; if (x === k && t.rate) u.hp = Math.min(u.s.hp, u.hp + Math.round(u.s.hp * t.rate)); if (x === k && t.mp) G.mpAdd(u, Math.round((u.s.mp || 0) * t.mp)); o[x] = [u.hp - h, u.mp - m]; });
      if (t.shield) B.shield = { rate: t.shield, left: 1 }; if (t.up) B.up = t.up; return o;
    };
    // 歩いている時に使う（HP・MPをもどす物だけ）。k＝'hero' か仲間の番号。1こで1人
    C.canTool = function (s, id, k) { var t = C.tool(id); return C.toolN(s, id) > 0 && (k ? [k] : ['hero', s.friend]).some(function (k) { return t.rate ? C.hpOf(s, k) < C.maxHp(s, k) : t.mp ? C.mpOf(s, k) < C.maxMp(s, k) : false; }); };
    C.takeTool = function (s, id, k) {
      var t = C.tool(id), wari = function (k) { return t.rate ? C.hpOf(s, k) / C.maxHp(s, k) : C.mpOf(s, k) / C.maxMp(s, k); }; k = k || (wari(s.friend) < wari('hero') ? s.friend : 'hero'); if (!C.canTool(s, id, k)) return false; toolAdd(s, id, -1);
      if (t.rate) s.hurt[k] = Math.max(0, C.maxHp(s, k) - C.hpOf(s, k) - Math.round(C.maxHp(s, k) * t.rate)); if (t.mp) s.tire[k] = Math.max(0, C.maxMp(s, k) - C.mpOf(s, k) - Math.round(C.maxMp(s, k) * t.mp)); return true;
    };
    // ---- モンスターのごはん（rules.json の food） ---- s.naka[仲間] = { like 好物を見つけたか, n 点, b おなか（無ければ belly.start） }、s.gohan = { 番号: 持っている数 }、s.haraD＝おなかが へった日
    var FD = R.food, BL = FD.belly; function nk(s, id) { s.naka = s.naka || {}; return s.naka[id] = s.naka[id] || { n: 0 }; }
    C.food = function (id) { return id === 'ki' ? FD.ki : G.find(FD.list, id); };
    C.hearts = function (s, id) { var n = ((s.naka || {})[id] || {}).n || 0; return FD.lv.filter(function (v) { return n >= v; }).length; };
    C.belly = function (s, id) { var k = (s.naka || {})[id]; return k && k.b != null ? k.b : BL.start; };
    C.hungry = function (s) { return !!s.friend && C.belly(s, s.friend) <= 0; };
    function hara(s, n) { if (s.friend) nk(s, s.friend).b = Math.max(0, C.belly(s, s.friend) - n); }
    C.haraDay = function (s, day) { if (s.haraD >= day) return; if (s.haraD) hara(s, BL.day); s.haraD = day; };   // 次の日。何日休んでも1回分
    C.gohanN = function (s, id) { var g = s.gohan || {}; return id ? g[id] || 0 : Object.keys(g).reduce(function (n, k) { return n + g[k]; }, 0); };
    C.gohanRoom = function (s) { return Math.max(0, FD.hold - C.gohanN(s)); };
    C.buyGohan = function (s, id) { var f = C.food(id); if (!f || !f.coin || s.coin < f.coin || !C.gohanRoom(s)) return false; s.coin -= f.coin; s.gohan = s.gohan || {}; s.gohan[id] = (s.gohan[id] || 0) + 1; return true; };
    C.kinomi = function (s) { return C.hungry(s) && !C.gohanN(s) && s.coin < Math.min.apply(null, FD.list.map(function (f) { return f.coin; })); };
    C.canEat = function (s, id) { var f = C.food(id); return !!f && !!s.friend && (id === 'ki' ? C.kinomi(s) : C.gohanN(s, id) > 0) && C.belly(s, s.friend) < BL.max; };
    // 連れている仲間が食べ、2人のHP・MPが回復する。返す物：like 好物か、up ハートが増えたか、hearts いまの数、hp・mp 回復したか
    C.eat = function (s, id) {
      if (!C.canEat(s, id)) return null; var f = C.food(id), me = s.friend, was = C.hearts(s, me), k = nk(s, me), like = id !== 'ki' && C.likes(f, me), o; if (id !== 'ki' && --s.gohan[id] <= 0) delete s.gohan[id];
      k.b = Math.min(BL.max, C.belly(s, me) + (f.meal || BL.meal)); if (id !== 'ki') { if (like) k.like = 1; k.n += like ? FD.like : FD.add; }
      o = { like: like, hearts: C.hearts(s, me), up: C.hearts(s, me) > was, full: C.hearts(s, me) === FD.lv.length && was < FD.lv.length, hp: 0, mp: 0 };
      ['hero', me].forEach(function (w) { var H = C.maxHp(s, w), M = C.maxMp(s, w), h = C.hpOf(s, w), m = C.mpOf(s, w); if (f.hp) { s.hurt[w] = Math.max(0, H - h - Math.round(H * f.hp)); if (C.hpOf(s, w) > h) o.hp = 1; } if (f.mp) { s.tire[w] = Math.max(0, M - m - Math.round(M * f.mp)); if (C.mpOf(s, w) > m) o.mp = 1; } }); return o;
    };
    // 親の「おちつけた」（shizu.js）：なかよしが、ごはん1回分ふえる。1日1回まで
    C.homeru = function (s, day) { if (!s.friend || s.homD === day) return null; s.homD = day; var was = C.hearts(s, s.friend); nk(s, s.friend).n += FD.add; var n = C.hearts(s, s.friend); return { hearts: n, max: FD.lv.length, up: n > was }; };
    // ---- 連携わざ（rules.json の renkei） ---- B.ren＝この戦いで使った
    C.renOk = function (s) { return !!s.friend && C.hearts(s, s.friend) >= FD.lv.length && C.belly(s, s.friend) >= R.renkei.belly; };
    C.renUse = function (s, B) { B.ren = 1; hara(s, R.renkei.belly); };   // 使った：この戦いではもう出せず、おなかもへる
    C.canRen = function (s, B) { return C.renOk(s) && !B.ren && !B.fuse && B.hero.hp > 0 && B.friend.hp > 0; };
    C.renMove = function (s, B, who) { var u = B[who], l = C.movesOf(s, who).filter(function (m) { return m.pow && G.mpCost(u.s, m, R) <= u.mp; }), v = function (m) { return m.pow * (m.type ? G.typeRate(R, m.type, B.enemy.type) : 1) * u.s[m.kind === 'magic' ? 'mag' : 'atk']; }; l.sort(function (a, b) { return v(b) - v(a); }); return l[0] ? l[0].id : 'tap'; };   // 2人とも、いま出せるいちばん強い攻撃
    // カートの部品：s.buhin = { 部品の番号: 1 } 持っている物、s.cart = { body, tire, flag, horn } いま車に付けている物（Race.open にそのまま渡す）
    C.hasPart = function (s, id) { return !!(s.buhin && s.buhin[id]); };
    C.buyPart = function (s, p) { var c = R.cart.coin[p.kind]; if (C.hasPart(s, p.id) || s.coin < c) return false; s.coin -= c; (s.buhin = s.buhin || {})[p.id] = 1; return true; };
    C.setPart = function (s, p, on) { if (!C.hasPart(s, p.id)) return false; s.cart = s.cart || {}; if (on) s.cart[p.kind] = p.id; else delete s.cart[p.kind]; return true; };
    // 家具：s.kagu = { 家具の名前: 買った数 }。家（tochi/）が「買った数−置いてある数」だけ置かせるので、置いても減らさない
    C.kaguN = function (s, k) { return s.kagu && s.kagu[k] || 0; };
    C.buyKagu = function (s, k) { var c = R.kagu.coin[k]; if (!c || s.coin < c || C.kaguN(s, k) >= R.kagu.max) return false; s.coin -= c; (s.kagu = s.kagu || {})[k] = C.kaguN(s, k) + 1; return true; };
    C.likes = function (f, id) { var t = mon(id).type; return f.type === t || f.also === t; };   // その子の好物か

    C.buyPot = function (s) { if (s.pot >= R.heal.max || s.coin < R.heal.price) return false; s.coin -= R.heal.price; s.pot++; return true; };

    // ---- たてる ----
    C.homeNeed = function (id) { return R.tiers[mon(id).tier].home; };
    // 家を1けん建てるには、材料のほかに、問題の正解が homeAsk 問いる（ためた石だけで次々に建たないように）。はじめの1けんは いらない。あと何問かを返す
    C.homeLeft = function (s) { return Object.keys(s.homes).length ? Math.max(0, R.homeAsk - (s.ieok || 0)) : 0; };
    C.homeSize = function (s, id) { var n = C.homeNeed(id), g = s.small ? 0 : Math.max(1, Math.min(4, +C.gradeNow(s) || 1)); return n > R.plan.maxHome ? n : Math.min(R.plan.maxHome, n + R.plan.more[g]); };   // 家に積むブロックの数。学年が上がると多い（使う材料は homeNeed のまま）
    // 町の住人（建築系）。戦う相手としては出ないので、家がほしい子が ほかに居ない時に、いまの章までの住人が1体ずつ 家をほしがる。作りかけ→ブロックが足りている子→住んでいる章の順
    C.isSumu = function (id) { return Object.keys(R.wild.build).some(function (c) { return R.wild.build[c].indexOf(id) >= 0; }); };
    C.sumu = function (s) {
      var hf = Object.keys(s.half || {}).filter(function (id) { return !s.homes[id] && !s.beaten[id] && C.isSumu(id); })[0]; if (hf) return hf;   // 作りかけの家は、ほかに家がほしい子（たおしたボスなど）が増えても 消えない
      if (R.monsters.some(function (m) { return s.beaten[m.id] && !s.homes[m.id] && !C.isKid(m.id) && !m.solo; })) return null; var l = [], c = C.chap(s), i, b = R.wild.build;
      for (i = 0; i <= c; i++) l = l.concat((b[i + 1] || []).filter(function (id) { return W.ready(id) && !s.homes[id]; }));
      return l.filter(function (id) { return (s.bag[mon(id).type] || 0) >= C.homeNeed(id); })[0] || l[0] || null;
    };
    C.homeList = function (s) { var u = C.sumu(s); return R.monsters.filter(function (m) { return (s.beaten[m.id] || m.id === u) && !s.homes[m.id] && !C.isKid(m.id) && !m.solo; }); };   // たまごの子は 仲間として いっしょにいるので、家は作らない（家の場所の数も足りない）
    C.canBuild = function (s, id) { return !s.homes[id] && !mon(id).solo && (!!s.beaten[id] || C.sumu(s) === id) && (s.bag[mon(id).type] || 0) >= C.homeNeed(id); };
    C.build = function (s, id, cells) {
      if (!C.canBuild(s, id) || cells.length < C.homeNeed(id)) return false;
      s.bag[mon(id).type] -= C.homeNeed(id); if (Object.keys(s.homes).length) s.ieok = Math.max(0, (s.ieok || 0) - R.homeAsk); s.homes[id] = cells; if (s.friends.indexOf(id) < 0) s.friends.push(id); return true;
    };
    // ---- 設計図（data/rules.json の plan。形づくりと答え合わせは build.js） ----
    C.newPlan = function () { return { lv: 1, run: 0, all: 0, ok: 0, days: {} }; };
    // 学年ごとの はじまりの段まで上げる（1つの学年につき1回だけ。まちがえて下がった子を、また上げない）
    C.planStart = function (s) { var g = s.small ? 0 : Math.max(1, Math.min(4, +C.gradeNow(s) || 1)), p = s.plan, n = R.plan.start[g]; if ((p.g || 0) >= g + 1) return; p.g = g + 1; if (p.lv < n) { p.lv = n; p.run = 0; } };
    C.planSize = function (s, need) { var L = R.plan.levels[s.plan.lv - 1]; return { n: need || L.n, h: L.h }; };   // 見本のブロックの数と高さ。need＝仲間の家の数（無ければ大工さんの仕事）
    // 1つ できたとき。miss＝ちがう所をさわった数＋「次はどこ？」が光った数。1つまでで2つつづけてできれば次の段、半分より多ければ1つ前の段へ。もらえるコインを返す（大工さんの仕事は1日の数だけ）
    C.planDone = function (s, miss, n, day, job) {
      var p = s.plan, P = R.plan, d = p.days[day] = p.days[day] || { n: 0, ok: 0, job: 0 }, one = miss < 2, coin = P.coin[p.lv - 1];
      p.all++; d.n++; if (one) { if (!job || d.job < P.perDay) C.tane(s, '', day); /* 仕事のブロックも、コインと同じ1日の数だけ */ p.ok++; d.ok++; p.run++; } else p.run = 0; if (job && ++d.job > P.perDay) coin = 0; s.coin += coin;
      if (p.run >= P.up && p.lv < P.levels.length) { p.lv++; p.run = 0; } else if (miss * 2 > n && p.lv > 1) p.lv--; return coin;
    };
    C.sample = function (n) {                                       // おてほんの形（2×2を積み、のこりは前にならべる）
      var o = [], z = 0; while (n - o.length >= 4 && z < (n > 26 ? 5 : 4)) { [[1, 1], [2, 1], [1, 2], [2, 2]].forEach(function (p) { o.push([p[0], p[1], z]); }); z++; }
      [[0, 1], [3, 1], [0, 2], [3, 2], [1, 0], [2, 0], [0, 0], [3, 0], [0, 3], [3, 3]].forEach(function (p) { if (o.length < n) o.push([p[0], p[1], 0]); }); return o;
    };
    // ずかん。D＝data/dex.json。st＝0 まだ・1 会った・2 たおした（はじめの仲間は 選ぶときに会っている）、here＝この島で会える、art＝絵がある
    C.dex = function (s, D) {
      var here = C.pool(s).map(function (m) { return m.id; });
      var at = {}; (D.nara || D.order).forEach(function (id, i) { at[id] = i; });
      return D.order.map(function (id, i) {
        var m = mon(id), pet = !!G.find(A.starters, id), weak = Object.keys(R.beats).filter(function (t) { return R.beats[t] === m.type; })[0];
        return { no: ('00' + (i + 1)).slice(-3), id: id, m: m, pet: pet, name: C.nameOf(s, id), txt: (D.ev || {})[id + '_' + C.stage(s, id)] || D.txt[id] || [], here: pet || here.indexOf(id) >= 0, art: pet || m.art === 'done' || m.art === 'egg', egg: m.art === 'egg', st: pet || s.beaten[id] || s.friends.indexOf(id) >= 0 || s.homes[id] ? 2 : s.met[id] ? 1 : 0, win: s.beaten[id] || 0, weak: weak };
      }).sort(function (a, b) { return (at[a.id] == null ? 1e4 : at[a.id]) - (at[b.id] == null ? 1e4 : at[b.id]); });   // 番号（no）は order のまま、見せる順だけ nara
    };
    C.kata = function (t) { return t.replace(/[ぁ-ゖ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) + 96); }); };
    C.dexFind = function (l, q) { q = C.kata(q || ''); return q ? l.filter(function (d) { return d.st && (d.name.indexOf(q) >= 0 || d.m.name.indexOf(q) >= 0); }) : l; };   // 会ったことのある子だけを さがせる
    C.pool = function (s) {                                          // この島で会える子（いまの章まで）
      var c = s ? C.chap(s) : 0; return R.monsters.filter(function (m) { if (C.isBoss(m.id)) return m.art === 'done' && (ORDER.slice(0, c + 1).indexOf(m.id) >= 0 || !!(s && s.beaten[m.id])); var h = W.homeOf(m.id); return W.ready(m.id) && (h < 0 ? W.kind(m.id) === 'special' : h <= c); });
    };
    // ---- レベル100の決まりが できる前の記録を移す（消さない） ----
    // ?v=30 で属性が変わった子。家を作る前だった子どもが また集め直さなくてよいように、その子の家の分だけは 新しい属性のブロックを入れる（1回だけ）
    var MOVED = ['e02', 'e19', 'e21', 'e30', 'x2'];
    C.upgrade = function (s) {
      if (s.cq) { var ec = s.hero && (s.hero.egg = s.hero.egg || { all: 0, wait: 0, rev: 0, day: '', id: '', n: 0 }); if (ec) ec.q = Math.max(ec.q || 0, Math.min(15, (ec.q || (ec.dw || 0) * 3) + (s.cq.n || 0))); delete s.cq; if (ec) delete ec.dw; } if (s.hero && s.hero.egg) s.hero.egg.m = R.egg.hatch;   // 前の版で ためた たまごの問題数を引きつぐ
      // ?v=33 から、男の子の服も女の子と同じ7つ（hero.wear）。前の「ナイト」は鎧、ほかは赤いジャケットにする
      if ((s.ver || 0) < 33) { if ((s.hero.kind || 'boy') === 'boy') s.hero.wear = (s.hero.form == null ? s.hero.lv >= 20 : s.hero.form === 2) ? 'yoroi' : 'fudan'; delete s.hero.form; }
      // ?v=136 から、漢字とひらがなの段は「別の日に3回でマスター」（fuku.js）。前の段（間 1・3・7・14・30日）を写す：3以下は そのまま（3は2へ）、2週間あけても書けた4・5は3。前の版は、段0（漢字は段1も）で「はじめの何画」を見せることがあったので、その分は数えない（空欄に自力で書けた分だけ。Astra3 2026-12-29）
      if ((s.ver || 0) < 35) {
        ['kan', 'kana'].forEach(function (x) { var P = s.hero[x] || {}; Object.keys(P).forEach(function (k) { var p = P[k], b0 = p.b || 0; p.b = b0 > 3 ? 3 : Math.min(2, b0); p.b = Math.min(p.b, Math.max(0, x === 'kana' ? b0 - 1 : p.ct || !p.t ? b0 - 2 : b0)); if (p.b && p.day) { p.a = dayNo(p.day); p.due = Math.min(p.due, p.a + R.kanji.wait[p.b]); if (p.b === 3) p.due = p.a + R.kanji.wait[3]; } }); });
        if (s.pack && s.pack.g === 2 && !s.small && s.grade) { s.grade.kana = 1; s.grade.nazo = 1; }   // 2年生のおすすめ：ひらがなの形と、なぞり書きからの漢字（本人 2026-12-29）
      }
      if (!s.ver) { var need = {}; MOVED.forEach(function (id) { if (s.beaten[id] && !s.homes[id]) { var t = mon(id).type; need[t] = (need[t] || 0) + C.homeNeed(id); } }); Object.keys(need).forEach(function (t) { s.bag[t] = Math.max(s.bag[t] || 0, need[t]); }); }
      s.tire = s.tire || {}; s.grade = s.grade || { kanji: 0 }; TYPES.forEach(function (t) { s.bag[t] = s.bag[t] || 0; }); s.ver = C.VER; C.haveInit(s); s.tool = s.tool || {};
      s.set = s.set || {}; s.boss = s.boss || {}; T.palFix(s.hero, s.friends.filter(C.isKid)); T.petFix(s.hero, s.friends.filter(C.isPet)); if (s.hero.won != null) { T.pushFix(s.hero); C.sodaFix(s); return s; }
      var h = s.hero, lv = h.lv, q = s.quiz.lv || 1, g = T.create(), i; Object.keys(g).forEach(function (k) { if (h[k] == null) h[k] = g[k]; }); h.won = s.clear > C.last ? 1 : 0; h.now = T.top(h); h.exp = h.exp || 0;
      q = q > 5 ? q + 1 : q; for (i = 1; i < q; i++) h.st[i] = { n: 0, last: [], first: Array(R.learn.master.fast.first).fill(1), other: 0, days: [], old: 1 };   // 前の決まりで もう通った段は、身についたことにする
      // レベルは いまの章の上まで（いまの段が まだなら その1つ手前まで）。こえた分は すてずに bank へ
      var top = T.cap(h) - (T.mastered(h, T.top(h)) ? 0 : 1); if (lv > top) { h.bank = h.exp; for (i = top; i < lv; i++) h.bank += G.need(R, i); h.lv = top; h.exp = 0; s.fell = lv; }
      h.know = R.moves.filter(function (m) { return costs(m) && (m.lv || 1) > h.lv && (/^(hi|ku|tu|ka|mi)[23]$/.test(m.id) || (['haikin', 'gattai', 'tenku'].indexOf(m.id) >= 0 && m.lv <= lv)); }).map(function (m) { return m.id; });   // 前に つかえた技は 取り上げない
      delete s.quiz.lv; delete s.quiz.run; return s;
    };
    return C;
  }
  if (typeof module !== 'undefined') module.exports = { make: make }; else root.GameCore = { make: make };
})(this);
