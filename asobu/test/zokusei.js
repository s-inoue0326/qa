// 属性（rules.json の types・beats・typesNew）と、属性ごとの技の点検。node asobu/test/zokusei.js
// 属性を足した時は、必ずこれを通す。強い・弱いの数、技の数と強さ、名前の重なり、足した属性の子が ほかの子と同じくらい勝てるかを見る
var d = require('path').join(__dirname, '..'), R = JSON.parse(JSON.stringify(require(d + '/data/rules.json'))), G = require(d + '/js/engine.js'), A = require(d + '/data/town.json'), bad = 0;
function ok(t, v, x) { if (!v) { bad++; console.log('NG', t, x === undefined ? '' : x); } }
var K = Object.keys(R.types), base = R.typesNew.list, old = K.filter(function (t) { return base.indexOf(t) < 0; });
// 1. 相性：どの属性も、強い相手が1つ・弱い相手が1つ
K.forEach(function (t) { ok('強い相手がいる', R.types[R.beats[t]] && R.beats[t] !== t, t); ok('強い理由がある', R.beatsWhy[t], t); ok('弱い相手は1つ', K.filter(function (x) { return R.beats[x] === t; }).length === 1, t); });
// 2. 技：属性ごとに14（攻撃11・助ける技3）。覚えるレベル・威力・MPは、どの属性も同じ
var line = function (t) { return R.moves.filter(function (m) { return m.who === t && m.pow; }).map(function (m) { return [m.lv, m.pow, m.mp || 0, m.stat || ''].join(); }).join(' '); };
K.forEach(function (t) { var l = R.moves.filter(function (m) { return m.who === t; }); if (base.indexOf(t) >= 0) ok('技は14', l.length === 14, t); ok('攻撃の並びが同じ', line(t) === line('tu'), t); l.forEach(function (m) { ok('技の属性', !m.pow || m.type === t, m.id); ok('助ける技のレベル', m.pow || [1, 14, 34, 56].indexOf(m.lv) >= 0, m.id); }); });
var nm = R.moves.map(function (m) { return m.name; }), id = R.moves.map(function (m) { return m.id; }); ok('技の名前が重ならない', new Set(nm).size === nm.length); ok('技の印が重ならない', new Set(id).size === id.length); nm.forEach(function (n) { ok('技の名前は9字まで', n.length <= 9 || /ノ/.test(n), n); });
// 3. 強さ：見本の子（どれも同じ能力）を属性ごとに作って、同じ敵と戦わせる
K.forEach(function (t) { R.monsters.push({ id: 'T' + t, name: t, tier: 'm', type: t, role: 'atk', art: 'done', st: { hp: 1, atk: 1, def: 1, spd: 1, mag: 1 } }); });
var C = require(d + '/js/core.js').make(R, G, A);
function run(t, foe, lv) { var w = 0, n = 60, turn = 0; for (var i = 0; i < n; i++) { var s = C.newSave(900 + i), r = G.rng(7 + i); s.friends = ['p1', 'T' + t]; s.friend = 'T' + t; s.hero.lv = lv; s.hero.won = Math.floor((lv - 1) / 10); s.hero.w = 'w1'; s.clear = 8; var B = C.startBattle(s, 2, 'T' + foe, true); while (!B.over && B.turn < 60) { B.ask = B.turn + 1; C.step(B, { hero: 'tap', friend: C.autoFriend(s, B), guard: 'bbccd'[Math.floor(r() * 5)], miss: r() > 0.7 }, C.nextSeed(s)); } if (B.over === 'win') w++; turn += B.turn; } return [w / n, turn / n]; }
[8, 35, 65].forEach(function (lv) {
  var o = {}; K.forEach(function (t) { var sum = 0, tn = 0; K.forEach(function (f) { var x = run(t, f, lv); sum += x[0]; tn += x[1]; }); o[t] = [sum / K.length, tn / K.length]; });
  console.log('レベル' + lv + '：' + K.map(function (t) { return R.types[t] + ' 勝ち' + Math.round(o[t][0] * 100) + '% ' + o[t][1].toFixed(1) + '回'; }).join('｜'));
  var mn = Math.min.apply(null, old.map(function (t) { return o[t][1]; })), mx = Math.max.apply(null, old.map(function (t) { return o[t][1]; })); base.forEach(function (t) { ok('足した属性の強さが、前からの属性の幅に入る（レベル' + lv + '）', o[t][1] >= mn * 0.93 && o[t][1] <= mx * 1.07, t + ' ' + o[t][1].toFixed(1) + ' 幅 ' + mn.toFixed(1) + '〜' + mx.toFixed(1)); });
});
// 4. 前からの記録：足した属性は、会うまで並べない。持ち物の数は消えない
(function () { var s = C.newSave(1); delete s.bag.kz; delete s.bag.do; delete s.bag.te; s.bag.hi = 5; C.upgrade(s); ok('持ち物を0から足す', s.bag.kz === 0 && s.bag.hi === 5); ok('会うまで出さない', C.typesSeen(s).join() === old.join()); s.met.Tdo = 1; ok('会ったら出す', C.typesSeen(s).join() === old.concat('do').join()); s.bag.te = 1; ok('拾ったら出す', C.typesSeen(s).length === old.length + 2); })();
// 5. たまごの絵がある属性だけ、たまごから出る
R.egg.list.forEach(function (x) { ok('たまごの絵がある', x.legend || require('fs').existsSync(d + '/img/egg/' + x.type + '_0.webp'), x.id + ' ' + x.type); });
// 6. どの属性にも、好きな食べ物がある
K.forEach(function (t) { ok('好物がある', R.food.list.some(function (f) { return C.likes(f, 'T' + t); }), t); });
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
