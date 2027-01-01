// 店・道具・コインの払い方の点検。node asobu/test/mise.js
var fs = require('fs'), P = __dirname + '/../', J = function (f) { return JSON.parse(fs.readFileSync(P + f, 'utf8')); }, G = require('../js/engine.js'), bad = 0;
function ng(m) { bad++; console.log('NG ' + m); }
// 小さい子の店の、漢字→かな
(function () { var K = require('../js/ruby.js').kana; [['2人のHP 回復！', 'ふたりのHP かいふく！'], ['<i>1人</i>の', '<i>ひとり</i>の'], ['3人で買う', '3にんでかう'], ['<img alt="薬">道具', '<img alt="薬">どうぐ']].forEach(function (x) { if (K(x[0]) !== x[1]) ng('かな ' + x[0] + ' → ' + K(x[0])); }); })();
var R = J('data/rules.json'), A = J('data/town.json'), C = require('../js/core.js').make(R, G, A, require('../js/kyouka.js')), Kai = require('../js/mise.js').Kai, r = G.rng(7), i, s;

// 払い方：どの段でも、答えがちょうど1つあり、出せるコインだけで払える
var prices = {}; R.items.forEach(function (x) { if (x.coin) prices[x.coin] = 1; }); R.tools.list.forEach(function (t) { [1, 2, 3, 5, 10].forEach(function (n) { prices[t.coin * n] = 1; }); }); (R.food ? R.food.list : []).forEach(function (x) { if (x.coin) prices[x.coin] = 1; }); Object.keys(R.kagu.coin).forEach(function (k) { prices[R.kagu.coin[k]] = 1; }); Object.keys(R.cart.coin).forEach(function (k) { prices[R.cart.coin[k]] = 1; });
Object.keys(prices).map(Number).forEach(function (p) {
  for (var lv = 0; lv <= 4; lv++) for (i = 0; i < 300; i++) {
    var z = i % 5, q = Kai.make(lv, p, r, { lv: { kazu: z } }, 1);
    if (lv === 0) { if (q.kind !== 'fuku' || q.n < 1 || q.n > 8 || !Kai.ok(q, q.n) || Kai.ok(q, q.n + 1)) ng('ふくろ ' + p); continue; }
    if (q.kind === 'dasu') { var k = Kai.parts(p), cc = Kai.coins(p); if (k[0] * cc[0] + k[1] * cc[1] + k[2] * cc[2] !== p || k.some(function (x) { return x > 12; }) || !Kai.ok(q, p) || Kai.ok(q, p + 1)) ng('ちょうど ' + p); }
    else if (q.give <= p || q.a !== q.give - p || q.op.length !== 4 || new Set(q.op).size !== 4 || q.op.filter(function (v) { return Kai.ok(q, v); }).length !== 1 || q.op.some(function (v) { return v <= 0 || v % 1; })) ng('おつり ' + p + JSON.stringify(q));
    if (q.kind === 'tsuri' && p % 100 === 0 && q.give % 500) ng('おつり：ちょうど出せるのに多く出している ' + p + '→' + q.give);
  }
});
// 段の上げ下げ：今の学習の段から上下1つまで。5・6さい はいつも計算なし
s = C.newSave(1); s.hero.now = 1; if (Kai.level(s, R.learn) !== 1) ng('1年の段'); s.hero.now = R.learn.grades[3][3]; if (Kai.level(s, R.learn) !== 3) ng('3年の段');
for (i = 0; i < 20; i++) Kai.done(s, false, 'd'); if (Kai.level(s, R.learn) !== 2) ng('下がるのは1つまで'); for (i = 0; i < 30; i++) Kai.done(s, true, 'd'); if (Kai.level(s, R.learn) !== 4) ng('上がるのは1つまで'); s.small = { adv: 1, lv: { kazu: 0 } }; if (Kai.level(s, R.learn) !== 0) ng('5・6さい に計算');

// 買う・持ち替える
s = C.newSave(2); s.coin = 1e5; if (!C.buy(s, G.find(R.items, 'w12')) || s.hero.w !== 'w12' || C.val(s, G.find(R.items, 'w12')) !== G.find(R.items, 'w12').lo.v) ng('コインがあれば、低いレベルでも買える'); s = C.newSave(2); s.coin = G.find(R.items, 'w12').coin - 1; if (C.buy(s, G.find(R.items, 'w12'))) ng('コインが足りないのに買えた'); s.coin = 1e5; s.hero.lv = R.level.max; var c = s.coin; if (!C.buy(s, G.find(R.items, 'w16')) || s.coin !== c - G.find(R.items, 'w16').coin || s.hero.w !== 'w16') ng('買う'); if (C.buy(s, G.find(R.items, 'w16')) || s.coin !== c - G.find(R.items, 'w16').coin) ng('同じ物を2回買えた');
if (!C.wear(s, G.find(R.items, 'w0')) || s.hero.w !== 'w0' || !C.wear(s, G.find(R.items, 'w16')) || C.wear(s, G.find(R.items, 'w5'))) ng('持ち替え'); if (C.nextItem(s, 'w').id !== 'w12') ng('おすすめ');
s = C.newSave(3); delete s.have; s.hero.w = 'w3'; s.hero.a = 'a3'; C.upgrade(s); if (['w0', 'w13', 'w14', 'w1', 'w2', 'w7', 'w3', 'a1', 'a2', 'a3'].some(function (x) { return !s.have[x]; }) || s.have.w15 || s.have.w8 || s.have.a4) ng('前の記録の引きつぎ ' + Object.keys(s.have));
// 武器の強さは、レベルの順に必ず上がり、前からある武器の間に入る
var W = C.items('w'), top = 0; W.forEach(function (x, j) { if (j && (x.v < W[j - 1].v || x.lv < W[j - 1].lv)) ng('武器の順 ' + x.id); if (x.day > 2.5) return; if (x.coin < top) ng('値段の順 ' + x.id); top = x.coin; });
// レベルの上限が999になった時：買えるレベルが順に広がり、値段は5けたまで
(function () { var R9 = J('data/rules.json'); R9.level.max = 999; var C9 = require('../js/core.js').make(R9, G, A, require('../js/kyouka.js')), W9 = C9.items('w'); W9.forEach(function (x, j) { if (j && x.lv < W9[j - 1].lv || x.coin > 99999) ng('999の武器 ' + x.id + ' ' + x.lv + ' ' + x.coin); }); if (W9[W9.length - 1].lv < 900) ng('999まで広がっていない'); if (process.argv[2] === 'hyou') R9.items.forEach(function (x) { if (x.coin) console.log('| ' + [x.name, G.find(R.items, x.id).lv, x.lv, x.coin, x.day || '半日もかからない'].join(' | ') + ' |'); }); })();
[1, 15, 50, 100].forEach(function (l) { var t = C.newSave(1); t.coin = 1e6; t.hero.lv = l; if (C.innFee(t) !== 6 + l) ng('宿代 ' + l + ' ' + C.innFee(t)); });
// 値段：その時いちばんよい物が、レベル8からは 1日にかせぐコイン（nedan.base）の1.5日分より安くならない。はした金で買えない（本人 2026-12-28）
R.items.forEach(function (x) { if (x.lv >= 8 && x.coin < (x.day === 1.2 ? 1.1 : 1.45) * R.nedan.base * C.coinMul(x.lv)) ng('安すぎる ' + x.id + ' ' + x.coin); if (x.coin && x.coin > 30 && !x.day) ng('day が無い ' + x.id); }); if (W[W.length - 1].id !== 'w12') ng('いちばん強い武器が変わった');

// 道具：手番・問題・ランプを変えない、数の上限なし、回復は1こで1人だけ、外れても力の木の実は残る、掛け合わせない
s = C.newSave(4); s.friend = 'p1'; s.friends = ['p1']; s.hero.lv = 20; s.tool = { big: 3, mizu: 2, mamori: 5, chikara: 5 }; s.pot = 3; var bs = C.bossId(s), B = C.startBattle(s, 7, bs, false), L = JSON.stringify(B.lamp), t0 = B.turn;
if (C.toolUse(s, B, 'big')) ng('満タンで使えた'); B.hero.hp = 5; B.hero.mp = 0; if (!C.toolUse(s, B, 'big') || B.hero.hp !== B.hero.s.hp || s.tool.big !== 2) ng('大きな回復薬'); if (!C.toolUse(s, B, 'mizu') || !(B.hero.mp > 0)) ng('まほうの水'); if (C.toolWhy(s, B, 'chikara')) ng('3つ目が使えない'); B.hero.hp = B.friend.hp = 5; s.tool.big = 2; C.toolUse(s, B, 'big', 'friend'); if (B.hero.hp !== 5 || B.friend.hp !== B.friend.s.hp) ng('1こで1人'); if (C.toolUse(s, B, 'big', 'friend') || s.tool.big !== 1) ng('満タンの人に使えた'); C.toolUse(s, B, 'big', 'hero'); if (B.hero.hp !== B.hero.s.hp) ng('主人公に使う'); s.tool.big = 2;
if (JSON.stringify(B.lamp) !== L || B.turn !== t0 || B.log.length) ng('道具で手番かランプが変わった'); B = C.startBattle(s, 7, bs, false); B.hero.mp = B.friend.mp = 0; s.tool.mizu = 2; C.toolUse(s, B, 'mizu', 'hero'); if (B.friend.mp || !B.hero.mp) ng('MPも1人'); B.hero.mp = 0; if (!C.toolUse(s, B, 'mizu', 'hero')) ng('MPの物を2つ目');
B = C.startBattle(s, 0, 'e01', true); B.enemy.hp = B.enemy.s.hp = 1e6; B.ask = 99; C.toolUse(s, B, 'chikara'); if (C.toolUse(s, B, 'chikara')) ng('力の木の実を重ねた'); C.step(B, { hero: 'tap', friend: 'tap', miss: true }, 5); if (B.up !== 1.25) ng('外れて力がへった'); var h = B.enemy.hp; if (h !== 1e6) ng('外れたのに当たった'); C.step(B, { hero: 'tap', friend: 'tap' }, 5); if (B.up || B.enemy.hp >= h) ng('力の木の実');
B.up = 1.5; if (C.toolUse(s, B, 'chikara')) ng('技より弱い力で上書き'); B.shield = null; C.toolUse(s, B, 'mamori'); if (!B.shield || B.shield.rate !== 0.5 || B.shield.left !== 1) ng('守りの木の実');
s.tool.mizu = 1; s.hurt.hero = 50; s.hurt.p1 = 7; s.tire.hero = 9; if (!C.takeTool(s, 'big', 'hero') || s.hurt.hero || s.hurt.p1 !== 7) ng('歩いて回復'); if (!C.takeTool(s, 'mizu') || s.tire.hero >= 9) ng('歩いてMP'); if (C.canTool(s, 'mamori')) ng('歩いて守り');
s.coin = R.tools.list.filter(function (t) { return t.id === 'mizu'; })[0].coin + 40; s.pot = R.heal.max; if (C.buyTool(s, 'pot', 1)) ng('持てる数'); s.tool.mizu = 0; if (!C.buyTool(s, 'mizu', 1) || C.buyTool(s, 'mizu', 1) || s.coin !== 40) ng('道具を買う');
// ごはん：強さは変わらない、1日の数、好物、ハートはへらない、コインが足りなければ何も起きない
s = C.newSave(3); s.friend = 'p1'; s.friends = ['p1']; s.coin = 1000; var st0 = JSON.stringify([C.heroStats(s), C.friendStats(s, 'p1'), s.hero.exp]), last = 0, dd; if (R.food.list.reduce(function (l, f) { return l.concat(f.type, f.also || []); }, []).sort().join() !== C.TYPES.slice().sort().join()) ng('どの属性にも好物が1つ');
var K = R.food, u, wild = function () { return C.startBattle(s, 1, 'e11', true); };
s.gohan = null; for (i = 0; i < K.hold; i++) if (!C.buyGohan(s, i % 2 ? 'g3' : 'g0')) ng('ごはんを買う'); dd = s.coin; if (C.buyGohan(s, 'g0') || s.coin !== dd || C.gohanN(s) !== K.hold) ng('持てる数をこえた');
if (C.belly(s, 'p1') !== K.belly.start || !C.canEat(s, 'g3') || C.canRen(s, { hero: { hp: 1 }, friend: { hp: 1 } })) ng('はじめは半分で、食べられて、連携わざは出ない'); s.naka = { p1: { n: 0, b: K.belly.max } }; if (C.canEat(s, 'g3')) ng('満タンで食べられる'); s.naka.p1.b--; if (!C.canEat(s, 'g3')) ng('少しすいたのに食べられない');
for (dd = 0; C.gohanN(s); dd++) { s.naka = s.naka || { p1: { n: 0 } }; s.naka.p1.b = 0; s.hurt.hero = 50; u = C.eat(s, C.gohanN(s, 'g3') ? 'g3' : 'g0'); if (!u || C.belly(s, 'p1') !== K.belly.meal || !u.hp || s.hurt.hero >= 50) ng('食べる・回復 ' + dd); if (C.hearts(s, 'p1') < last) ng('ハートがへった'); last = C.hearts(s, 'p1'); }
if (last !== K.lv.length || JSON.stringify([C.heroStats(s), C.friendStats(s, 'p1'), s.hero.exp]) !== st0) ng('ごはんで強さが変わった・ハートがたまらない ' + last);
// おなか：次の日は1回分だけ（何日休んでも）、0より下がらない、ハートはへらない
s.haraD = null; C.haraDay(s, '2027-01-05'); u = C.belly(s, 'p1'); C.haraDay(s, '2027-01-05'); C.haraDay(s, '2027-01-03'); if (C.belly(s, 'p1') !== u) ng('同じ日・前の日にへった'); C.haraDay(s, '2027-02-01'); if (C.belly(s, 'p1') !== u - K.belly.day) ng('次の日のおなか'); for (i = 0; i < 9; i++) C.haraDay(s, '2027-03-0' + (i + 1)); if (C.belly(s, 'p1') !== 0 || !C.hungry(s) || C.hearts(s, 'p1') !== last) ng('おなかの下限・ハート');
// 木の実：おなかが0・ごはんなし・買えるコインなしの時だけ。ハートは増えない
s.coin = 500; if (C.eat(s, 'ki')) ng('コインがあるのに木の実'); s.coin = 1; u = C.eat(s, 'ki'); if (!u || u.up || C.belly(s, 'p1') !== K.ki.meal || C.eat(s, 'ki') || s.coin !== 1) ng('木の実'); if (C.buyGohan(s, 'g0') || s.coin !== 1) ng('コイン不足のごはん');
// 連携わざ：1回の戦いで1回、おなかが0なら出ない、倍率は大きい1つだけ、ためた力は残る
var bb = wild(); if (!C.canRen(s, bb)) ng('連携わざが出ない'); bb.ren = 1; if (C.canRen(s, bb)) ng('2回出せる'); delete bb.ren; s.naka.p1.b = 0; if (C.canRen(s, bb)) ng('おなかがすいたまま出せる'); s.naka.p1.b = 4;
var dmg = function (o, act) { var B2 = JSON.parse(JSON.stringify(bb)); B2.enemy.hp = B2.enemy.s.hp = 99999; Object.assign(B2, o); G.step(R, B2, Object.assign({ hero: C.renMove(s, B2, 'hero'), friend: C.renMove(s, B2, 'friend') }, act), function () { return .5; }); return [99999 - B2.enemy.hp, B2]; }, h0 = dmg({}, {})[0], h1 = dmg({}, { ren: R.renkei.hit })[0], h2 = dmg({ up: 1.8, tame: 2 }, { ren: R.renkei.hit }), h3 = dmg({ gk: 1.2 }, { ren: R.renkei.hit })[0];
if (!h0 || Math.abs(h1 / h0 - R.renkei.hit) > .08 || h2[0] !== h1 || h3 !== h1 || h2[1].up !== 1.8 || h2[1].tame !== 2 || h2[1].hero.mp < bb.hero.mp) ng('連携わざの倍率', h0, h1, h2[0], h3, h2[1].up);

// カートの部品：一覧はレースと同じ物。値段と絵があり、買った物は残り、付けはずしできる
require('../race/parts.js'); var RP = globalThis.RaceParts, fs2 = require('fs'); RP.list.forEach(function (p) { if (!R.cart.coin[p.kind]) ng('値段が無い ' + p.id); [p.id].forEach(function (n) { if (!fs2.existsSync(__dirname + '/../img/cart/' + n + '.webp')) ng('部品の絵 ' + n); }); if (p.kind === 'horn' && !RP.horn[p.id]) ng('ホーンの音 ' + p.id); });
s = C.newSave(3); s.coin = 41; var pt = RP.get('w_kin'); if (C.setPart(s, pt, true) || !C.buyPart(s, pt) || s.coin !== 1 || C.buyPart(s, pt) || !C.setPart(s, pt, true) || s.cart.tire !== 'w_kin' || C.buyPart(s, RP.get('aka')) || !C.setPart(s, pt, false) || s.cart.tire || !C.hasPart(s, 'w_kin')) ng('カートの部品');

// 家具：一覧は家（tochi/）と同じ物。値段と絵がそろい、買った数だけふえて、max で止まる
var TK = require('../tochi/core.js').LIST.filter(function (k) { return k.buy; }); if (TK.map(function (k) { return k.k; }).sort().join() !== Object.keys(R.kagu.coin).sort().join()) ng('家具の値段と一覧がちがう'); TK.forEach(function (k) { if (!fs2.existsSync(__dirname + '/../tochi/kagu/' + k.k + '.webp')) ng('家具の絵 ' + k.k); });
s = C.newSave(3); s.coin = 1000; for (i = 0; i < 12; i++) C.buyKagu(s, 'kuma'); if (s.kagu.kuma !== R.kagu.max || s.coin !== 1000 - 30 * R.kagu.max) ng('家具の数'); s.coin = 29; if (C.buyKagu(s, 'sofa') || C.buyKagu(s, 'naiyo') || s.coin !== 29) ng('家具が買えてしまう');

// 装備の6種類：効き目・前の記録の移しかえ・いちばん強い物
s = C.newSave(4); C.haveInit(s); s.hero.lv = 40; var b0 = C.heroStats(s); [['a', 'def', 'b5'], ['h', 'mp', 'k5'], ['f', 'spd', 'f4']].forEach(function (z) { var t = JSON.parse(JSON.stringify(s)); t.hero[z[0]] = z[2]; if (!(C.heroStats(t)[z[1]] > b0[z[1]])) ng('装備が効かない ' + z[2]); });
[['s2', 'b', 'hi', 0.94], ['', 'b', 'hi', 1], ['s2', 'dodge', 'hi', 1]].forEach(function (z) { var hit = function (sh) { var t = JSON.parse(JSON.stringify(s)); if (sh) t.hero.s = sh; t.hero.lv = 40; t.friend = 'p1'; t.friends = ['p1']; var B = C.startBattle(t, 0, 'e01'); B.friend.hp = 0; B.enemy.s.atk = 5000; B.hero.hp = B.hero.s.hp = 1e6; B.next = 'normal'; B.ask = 9; B = C.step(B, { hero: 'atk', friend: 'tap', guard: z[1], miss: true }, 7); return 1e6 - B.hero.hp; }, r = hit(z[0]) / hit(''); if (Math.abs(r - z[3]) > 0.01) ng('たて ' + z + ' ' + r); });
s = C.newSave(5); delete s.have; delete s.sb; s.hero.a = 'a4'; s.hero.lv = 40; C.haveInit(s); if (s.hero.a !== 'b6' || s.hero.s !== 'a4' || s.hero.h !== 'a3' || !s.have.b1 || !s.have.a2 || s.sbn.length !== 2) ng('かぶと・たての移しかえ ' + JSON.stringify(s.hero)); if (C.items('a').filter(function (x) { return x.id === 'b6'; })[0].v < 20 || C.items('a').filter(function (x) { return x.id === 'b1'; })[0].v < 10) ng('代わりのよろいが弱い');
// 前の記録のどの形でも、持ち物も守りも減らない。2回目は何も変わらない
['a1', 'a2', 'a3', 'a4', 'a5', 'a6'].forEach(function (id, n) { [0, 1, 2].forEach(function (h) { var t = C.newSave(6), old = [2, 4, 10, 20, 32, 46][n], all = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'].slice(0, h === 2 ? 6 : n + 1), b; delete t.sb; delete t.have; t.hero.a = id; if (h) { t.have = { w0: 1 }; all.forEach(function (x) { t.have[x] = 1; }); } C.haveInit(t); if (all.some(function (x) { return !t.have[x]; })) ng('持ち物が減った ' + id + h); var v = C.items('a').filter(function (x) { return x.id === t.hero.a; })[0]; if (!v || v.v < old) ng('守りが下がった ' + id + h); b = JSON.stringify(t); C.haveInit(t); if (JSON.stringify(t) !== b) ng('2回目に変わった ' + id + h); }); });
s = C.newSave(7); C.haveInit(s); s.hero.a = s.hero.h = s.hero.s = s.hero.o = 'zzz'; if (!(C.heroStats(s).def > 0) || !(C.heroStats(s).mp > 0)) ng('知らない番号で落ちる');
C.KINDS.forEach(function (k) { var l = C.items(k); if (l.length < 8) ng('少ない ' + k); l.forEach(function (x, i) { if (!require('fs').existsSync(__dirname + '/../../game/items/' + x.id + '_v3.webp') && x.id !== 'w0') ng('絵が無い ' + x.id); if (k !== 'w' && k !== 'o' && i && x.v < l[i - 1].v) ng('順番 ' + x.id); }); });
// たて・おまもりは割合なので、レベルで変わらない。買えるレベルを広げた物（hi）を前から持っている記録：広げる前の数から始まり、下がらずに上がって、買えるレベルで全部の数になる。画面の数（C.val）は、本当に効く数と同じ
R.items.filter(function (x) { return x.l0 && x.k !== 's' && x.k !== 'o'; }).forEach(function (x) { var p = 0, t = C.newSave(8), n; C.haveInit(t); if (G.fit(x, 'v', x.l0) !== x.lo.v || !(x.lo.v < x.v)) ng('持っているだけで急に強い ' + x.id); for (n = x.l0; n <= R.level.max; n++) { var v = G.fit(x, 'v', n); if (v < p) ng('レベルが上がって弱くなる ' + x.id + ' ' + n); p = v; } if (p !== x.v) ng('全部の数にならない ' + x.id); if (C.val(t, x) !== G.fit(x, 'v', t.hero.lv)) ng('店の数 ' + x.id); t.have[x.id] = 1; t.hero.lv = x.l0; if (C.val(t, x) !== x.lo.v) ng('画面の数 ' + x.id); });
console.log(bad ? 'NG ' + bad + '件' : 'OK 店・道具・払い方（武器 ' + (W.length - 1) + '本、値段 ' + Object.keys(prices).length + '通り）'); process.exit(bad ? 1 : 0);
