// モンスターの強さ・顔ぶれの点検と、新しい子の置き場所さがし。決まりは README「モンスターの出し方・レア・伝説」
// 点検： node asobu/test/tsuyosa.js asobu [rules.json]
// 置き場所： node asobu/test/tsuyosa.js asobu --add 属性 得意 体格（例 kz spd m）[rules.json] → どの章の どの順番に足せるか
var path = require('path'), d = path.resolve(process.argv[2] || 'asobu'), add = process.argv[3] === '--add' ? process.argv.slice(4) : null, alt = add ? add[3] : process.argv[3];
var R = require(alt ? path.resolve(alt) : d + '/data/rules.json'), G = require(d + '/js/engine.js'), C = require(d + '/js/core.js').make(R, G, require(d + '/data/town.json')), W = C.W, D = R.wild, K = D.cast, n = 0, ng = 0;
function ok(t, v) { n++; if (!v) { ng++; console.log('NG', t); } }
var M = {}, T = 'zsml', KEY = ['hp', 'atk', 'def', 'spd', 'mag'], BASE = Object.keys(R.types).slice(0, 5); R.monsters.forEach(function (m) { M[m.id] = m; });
function here(c) { return (D.home[c] || []).filter(function (id) { return M[id]; }); }                  // まだ入っていない子（絵がこれから）は とばす
function count(l, f) { var o = {}; l.forEach(function (id) { var v = M[id][f]; o[v] = (o[v] || 0) + 1; }); return o; }
if (add) {
  var x = { type: add[0], role: add[1], tier: add[2] }; if (!R.types[x.type] || !R.roles[x.role] || T.indexOf(x.tier) < 0) { console.log('属性 ' + Object.keys(R.types) + '、得意 ' + Object.keys(R.roles) + '、体格 z s m l で書く'); process.exit(1); }
  var l = []; for (var c = 1; c <= 10; c++) {
    var h = here(c), N = D.home[c].length + 1, t = (count(h, 'type')[x.type] || 0) + 1, r = (count(h, 'role')[x.role] || 0) + 1, b = (count(h, 'tier').l || 0) + (x.tier === 'l' ? 1 : 0), why = [];
    if (N > K.n[1]) why.push('いっぱい'); if (t / N > K.type) why.push('同じ属性が多い'); if (r / N > K.role) why.push('同じ得意が多い'); if (b / N > K.big) why.push('大きい子が多い');
    var at = D.home[c].filter(function (id) { return M[id] && T.indexOf(M[id].tier) <= T.indexOf(x.tier); }).length; l.push({ c: c, ok: !why.length, s: N / 26 + t / N * 2 + r / N, t: c + '章の ' + (at + 1) + '番目（いま' + (N - 1) + '体、同じ属性' + (t - 1) + '・同じ得意' + (r - 1) + '）' + (why.length ? ' × ' + why.join('・') : '') });
  }
  var gone = [].concat.apply([], Object.keys(D.home).map(function (k) { return D.home[k]; })).filter(function (id) { return !M[id]; }).length; if (gone) console.log('注意：home に番号だけある子が ' + gone + '体。属性・得意・順番に数えていないので、その子たちが monsters に入った rules.json で見る');
  l.sort(function (a, b) { return b.ok - a.ok || a.s - b.s; }).forEach(function (o) { console.log(o.t); }); process.exit(0);
}
// 1体ずつ：合計5.00・得意が1.12・幅は0.88〜1.12。だれかだけ強い子を作らない
R.monsters.forEach(function (m) {
  if (m.id[0] !== 'k') return; var s = m.st || {}, v = KEY.map(function (k) { return s[k]; });
  ok(m.name + ' 属性・得意・体格', R.types[m.type] && R.roles[m.role] && T.indexOf(m.tier) >= 0); ok(m.name + ' 能力の合計は5.00', Math.abs(v.reduce(function (a, b) { return a + b; }, 0) - 5) < 0.001); ok(m.name + ' 得意が1.12', s[m.role] === 1.12); ok(m.name + ' 幅は0.88〜1.12', v.every(function (y) { return y >= 0.88 && y <= 1.12; }));
  var g = R.egg.list.filter(function (e) { return e.id === m.id; })[0]; ok(m.name + ' たまごの一覧と同じ属性', g && g.type === m.type); ok(m.name + ' 伝説の印', !!(g && g.legend) === (W.kind(m.id) === 'legend')); ok(m.name + ' だけの技', G.find(R.own.list, m.id) || G.find(R.fuse.list, m.id)); ok(m.name + ' 出る所が決まっている', W.homeOf(m.id) >= 0 || W.kind(m.id) || g && g.gift);
});
// もらえる子：たまごにも出会いにも出ない。1回だけ仲間になる
R.egg.list.filter(function (e) { return e.gift; }).forEach(function (e) {
  var s = C.newSave(3), q = C.newSave(4), own = R.egg.list.filter(function (x) { return !x.gift && !x.legend; }).map(function (x) { return x.id; }); s.friend = 'p1'; s.friends = ['p1']; q.friends = own.slice(1); q.hero.egg = { all: 9, wait: 1, rev: 0, day: '', id: '', n: 0 };
  ok(e.id + ' 仲間になる', C.morau(s, e.gift) === e.id && s.friends.indexOf(e.id) === 1 && s.news.length === 1 && C.friendStats(s, e.id).hp > 0); ok(e.id + ' 1回だけ', C.morau(s, e.gift) === '' && s.friends.length === 2 && s.news.length === 1);
  ok(e.id + ' たまごから出ない', C.T.eggChoice(q.hero, q.friends).every(function (x) { return x.id !== e.id; }) && C.T.eggLeft(q.hero, own) <= 0); ok(e.id + ' 草むらに出ない', W.homeOf(e.id) < 0);
}); ok('知らない言葉では何も起きない', C.morau(C.newSave(5), 'xx') === '');
// 章ごと：数・属性・得意・体格のかたより、小さい子から大きい子の順
for (c = 1; c <= 10; c++) {
  h = here(c); N = h.length; t = count(h, 'type'); r = count(h, 'role'); b = count(h, 'tier'); var all = D.home[c].length, full = N === all, top = Object.keys(t).sort(function (a, z) { return t[z] - t[a]; })[0];
  ok(c + '章の数 ' + all, all >= K.n[0] && all <= K.n[1]); if (!full) console.log(c + '章：まだ入っていない子が' + (all - N) + '体。割合は全員そろってから見る');
  if (full) { ok(c + '章の属性 ' + top + t[top] + '/' + N, t[top] / N <= K.type); ok(c + '章の得意 ' + JSON.stringify(r), Object.keys(R.roles).every(function (k) { return r[k] >= K.each && r[k] / N <= K.role; })); ok(c + '章の大きい子 ' + (b.l || 0) + '/' + N, (b.l || 0) / N <= K.big); BASE.forEach(function (k) { ok(c + '章に ' + R.types[k] + 'が居る', t[k] >= K.main); }); }
  ok(c + '章は小さい子から', h.every(function (id, i) { return !i || T.indexOf(M[h[i - 1]].tier) <= T.indexOf(M[id].tier); }));
  // 敵としての強さ（たおれにくさ×攻撃の重さ）は、章の中の順番だけで決まる
  D.home[c].forEach(function (id, i) { if (!M[id]) return; var q = W.rate(c - 1, id), B = W.build(M[id]), E = D.even, f = D.fit[c - 1]; ok(M[id].name + ' の強さ', Math.abs(q.hp * q.atk * B.hp * B.atk / (f * f) - (E.from + (E.to - E.from) * i / (all - 1))) < 0.001); });
}
// 仲間として：同じレベルなら、能力の合計の差は小さい（1〜4の姿とも）
[20, 50, 90].forEach(function (lv, i) { var a = R.monsters.filter(function (m) { return m.id[0] === 'k'; }).map(function (m) { var s = G.stats(R, 'friend', lv, { role: m.role, st: m.st }); return s.hp / 4 + s.atk + s.def + s.spd + s.mag; }), lo = Math.min.apply(null, a), hi = Math.max.apply(null, a); ok('仲間 Lv' + lv + ' の差 ' + (hi / lo).toFixed(2) + '倍', hi / lo < 1.2); if (!i) console.log('仲間の能力の合計の差（Lv' + lv + '）', (hi / lo).toFixed(2) + '倍'); });
// お客さん：進んだ記録でも、前の章の まだ会っていない子に会える。会った子は お客さんで来ない
var s = C.newSave(5); s.friend = 'p1'; s.friends = ['p1']; s.clear = 8; s.hero.won = 6; s.hero.lv = 62; s.met = {}; s.beaten = {}; var last = here(1).slice(-1)[0]; for (c = 1; c <= 6; c++) here(c).forEach(function (id) { if (id !== last) s.met[id] = 1; });
var rd = G.rng(9), hit = 0; for (var i = 0; i < 300; i++) if (W.pick(s, { c: 6, i: 2, tile: ',' }, rd) === last) hit++; ok('お客さんが来る ' + hit, hit > 5 && hit < 60); s.met[last] = 1;
// 同じ子ばかりにしない：章の子にほとんど会った後の80回で、45種類より多く、30体より多く はじめて会い、同じ子は平均6回まで
[0, 1, 4, 9].forEach(function (c) { var K = 0, N = 0, X = 0; for (var k = 0; k < 40; k++) { var r = G.rng(k + 1), q = C.newSave(5), u = {}, nw = {}; q.friend = 'p1'; q.friends = ['p1']; q.clear = 8; q.hero.won = c; q.hero.lv = c * 10 + 7; q.met = {}; for (var j = 1; j <= c + 1; j++) here(j).forEach(function (x, z) { if (z % 8) q.met[x] = 1; }); for (var i = 0; i < 80; i++) { var x = k % 2 ? C.huntFoe(q, r) : W.pick(q, { c: c, i: 2, tile: ',' }, r); if (!q.met[x]) nw[x] = 1; q.met[x] = 1; u[x] = (u[x] || 0) + 1; } K += Object.keys(u).length / 40; N += Object.keys(nw).length / 40; X += Math.max.apply(null, Object.keys(u).map(function (y) { return u[y]; })) / 40; } ok('章' + (c + 1) + ' 種類' + K + ' はじめて' + N + ' 同じ子' + X, K > 45 && N > 25 && X < 6); var cv = C.caveFoes(q, G.rng(3)); ok('ダンジョンの顔ぶれ ' + cv.length, cv.length >= 10); });
ok('会った子は来ない', !W.guests(s, 6).length); ok('1章には お客さんが居ない', !W.guests(C.newSave(1), 0).length);
console.log(n + '件中 NG ' + ng); process.exit(ng ? 1 : 0);
