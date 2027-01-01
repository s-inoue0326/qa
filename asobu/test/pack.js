// 写真から作った問題（js/pack.js）の点検と、足す道具
//   node asobu/test/pack.js                              … 決まりの点検（出し方・記録・こわれた中身）
//   node asobu/test/pack.js check <packs.json>           … 中身の点検（形・ふりがな・計算の答え）
//   node asobu/test/pack.js add <新しい.json> <packs.json> … { g, t, q: […] }（まとめて [ … ] も可）を点検し、番号と日付を付けて足す。60日より前の物は外す
var fs = require('fs'), P = require('../js/pack.js'), Ruby = require('../js/ruby.js'), bad = 0;
function ng(m) { bad++; console.log('NG', m); }
function kan(t) { var m = []; Ruby.parse(t.replace(/[一-龥々]+《[^》]*》/g, '・'), m); return m.join(''); }
var calc = P.calc;
function check(j) {
  var n = 0, sure = 0, ids = {}; if (!j || j.v !== 1 || !Array.isArray(j.packs)) return ng('packs.json の形');
  if (P.clean(j).length !== j.packs.length) ng('id・日付・学年・題名の形がちがうまとまりがある'); j.packs.forEach(function (p) {
    if (ids[p.id]) ng('同じ番号 ' + p.id); ids[p.id] = 1; if (P.len(p.t) > P.LONG.t) ng('題名が長い ' + p.t); if (kan(p.t)) ng('ふりがなが無い ' + kan(p.t) + '｜' + p.t);
    var qs = {}; p.q.forEach(function (x, i) { var w = P.why(x), at = p.id + ':' + i + ' '; n++; if (w) return ng(at + w); if (qs[x[0]]) ng(at + '同じ問い ' + x[0]); qs[x[0]] = 1; x.forEach(function (t) { if (kan(t)) ng(at + 'ふりがなが無い ' + kan(t) + '｜' + t); }); var c = calc(x); if (c === false) ng(at + '答えがちがう ' + x[0] + x[1]); if (c) sure++; });
  });
  console.log(j.packs.length + 'まとまり ' + n + '問（計算で答えを確かめた ' + sure + '問。残りは読んで確かめる）');
}
function add(a, f) {
  var l = [].concat(JSON.parse(fs.readFileSync(a, 'utf8'))), j = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { v: 1, packs: [] }, now = new Date(Date.now() + 9 * 3600e3), d = now.toISOString().slice(0, 10), old = new Date(now - 60 * 864e5).toISOString().slice(0, 10), key = 'p' + d.slice(2).replace(/-/g, '');
  l.forEach(function (p) { var u = j.packs.filter(function (x) { return x.id.slice(0, 7) === key; }).map(function (x) { return x.id.charCodeAt(7); }), c = u.length ? Math.max.apply(null, u) + 1 : 97; if (c > 122) throw new Error('1日26まで'); j.packs.push({ id: key + String.fromCharCode(c), d: d, g: p.g, t: p.t, q: p.q }); });
  j.packs = j.packs.filter(function (p) { return p.d >= old; }); check(j); if (bad) return console.log('直してから、もう一度。ファイルは変えていない'); 
  fs.writeFileSync(f, '{"v":1,"packs":[\n' + j.packs.map(function (p) { return '{"id":' + JSON.stringify(p.id) + ',"d":"' + p.d + '","g":' + p.g + ',"t":' + JSON.stringify(p.t) + ',"q":[\n' + p.q.map(function (x) { return JSON.stringify(x); }).join(',\n') + ']}'; }).join(',\n') + '\n]}\n');
}
function self() {
  var J = function (n) { return JSON.parse(fs.readFileSync(__dirname + '/../data/' + n + '.json', 'utf8')); }, G = require('../js/engine.js'), C = require('../js/core.js').make(J('rules'), G, J('town'), require('../js/kyouka.js')), s = C.newSave(1), rnd = G.rng(5), is = function (k, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) ng(k + ' ' + JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); };
  var q = function (a) { return [a + ' ＋ 1 は？', String(a + 1), String(a), String(a + 2), 'かぞえる']; }, D = { v: 1, packs: [{ id: 'p260101a', d: '2026-01-01', g: 2, t: 'たし算', q: [q(1), ['こわれた'], q(3)] }, { id: 'p260102a', d: '2026-01-02', g: 3, t: 'x', q: [q(5)] }, { id: 'bad', d: '2026-01-02', g: 2, t: 'x', q: [q(5)] }, null] };
  P.set(D); C.packs = P.all; is('だめなまとまりを落とす', P.all().map(function (p) { return p.id; }), ['p260101a', 'p260102a']); is('こわれた中身', [P.clean(null), P.clean({ v: 2 }), P.clean({ v: 1, packs: {} })], [null, null, null]); is('<を通さない', !!P.why(['<b>', '1', '2', '3', 'x']), true); is('同じ選択肢', !!P.why(['a', '1', '1', '3', 'x']), true);
  var due = function (d) { return C.packDue(s, d).map(function (x) { return x.i; }); }, go = function (i, ok, d) { var c = s.coin, x = P.make(P.all()[0], i, rnd); is('答えが選択肢にある', x.c.indexOf(x.a) >= 0 && x.c.length, 4); C.subDone(s, { sub: 'pk', step: 'p260101a', k: x.k, right: ok, sec: 3 }, d); return s.coin - c; };
  C.initSub(s, 2); is('学年が無いと出ない', due('2026-01-05'), []); for (var i = 0; i < 5; i++) if (C.subNext(s, '2026-01-05') === 'pk') ng('学年なしで出た'); s.pack = { g: 2, st: {} }; is('その学年だけ・こわれた問題はとばす', due('2026-01-05'), [0, 2]);
  is('紙の日は、残っている間ずっと紙の問題', [1, 2, 3, 4].map(function () { return C.subNext(s, '2026-01-05') === 'pk'; }), [true, true, true, true]);
  is('まちがえるとコインなし', go(0, false, '2026-01-05'), 0); is('まちがいは次の日に', due('2026-01-05'), [2]); is('答えを見た日はコインなし', go(0, true, '2026-01-05'), 0); is('答えを見た日は数えない', s.pack.st.p260101a[0].r, 0); is('次の日に出る', due('2026-01-06'), [2, 0]);
  is('別の日に確かめ', due('2026-01-06'), [2, 0]); is('次の日に合うとコイン', go(0, true, '2026-01-06'), 5); is('同じ日にもう一度はコインなし', go(0, true, '2026-01-06'), 0); is('同じ日は1回に数える', s.pack.st.p260101a[0].r, 1); go(2, true, '2026-01-06'); is('別の日にもう一度', due('2026-01-09'), [2, 0]); C.subDone(s, { sub: 'pk', step: 'p260101a', k: 'p260101a:2', right: true, ezu: 1, sec: 3 }, '2026-01-08'); is('ヒントを見て合った日は、終わりにしない', due('2026-01-09').indexOf(2) >= 0, true); go(0, true, '2026-01-09'); go(2, true, '2026-01-09'); is('全部終わり', due('2026-02-09'), []); is('結果', C.packCount(s, P.all()[0]), { n: 2, did: 2, ok: 2, miss: [0] });
  C.pend(s, { sub: 'pk', step: 'p260101a', k: 'p260101a:0', right: false, sec: 1 }, '2026-02-10'); C.settle(s); is('合う前にやめたら まちがい', due('2026-02-10'), [0]); P.set({ v: 1, packs: [] }); is('問題が外れても動く', [due('2026-02-11'), C.subNext(s, '2026-02-11') !== 'pk'], [[], true]);
  var one = function (q, a, w, v) { return P.hide([q, a, w || 'x', v || 'y', 'z']); };
  [['「古い 車」の「古い」の 読みは どれですか。', 'ふるい', '「古《》い 車」の「古《》い」の 読みは どれですか。'], ['「鳥《とり》が 鳴《な》く」の「鳥」の 読みは？', 'とり', '「鳥《》が 鳴《な》く」の「鳥《》」の 読みは？'], ['「古い」を ひらがなで 書くと？', 'ふるい', '「古《》い」を ひらがなで 書くと？'], ['「車で 行く」の 車の 読みは？', 'くるま', '「車《》で 行く」の 車《》の 読みは？'], ['「図《と》書《しょ》」の 読み方は？', 'としょ', '「図《》書《》」の 読み方は？'],
    ['「外」は 何と 読む？', 'そと', '「外《》」は 何と 読む？'], ['外の 読みは？', 'そと', '外《》の 読みは？'], ['「ka」は 何と 読む？', 'か', '「ka」は 何と 読む？'], ['本を 12ページ 読みました。あと 何ページ？', '8ページ', '本を 12ページ 読みました。あと 何ページ？'], ['公園で お話を よみました。だれが いましたか。', 'いもうと', '公園で お話を よみました。だれが いましたか。']
  ].forEach(function (z) { is('読みを問う字だけ ふりがなを付けない', one(z[0], z[1])[0], z[2]); });
  is('漢字を書く問題は選ぶ物に付けない', one('「とり」を 漢字で 書くと？', '鳥《とり》', '島', '馬').slice(0, 4), ['「とり」を 漢字で 書くと？', '鳥《》', '島《》', '馬《》']); is('画数の選ぶ物はそのまま', one('漢字の「川」は 何画？', '3画', '4画', '5画').slice(1, 4), ['3画', '4画', '5画']);
  var KQ = require('../js/kyouka.js'); is('空の《》の見え方', [KQ.ruby('「古《》い」'), KQ.plain('「古《》い」')], ['「<span class="noruby">古</span>い」', '「古い」']);
  is('計算の確かめ', [calc(['37 ＋ 48 は？', '85']), calc(['37 ＋ 48 は？', '75']), calc(['17 ÷ 5 は？', '3 あまり 2']), calc(['17 ÷ 5 は？', '2 あまり 7']), calc(['「川」は？', '3'])], [true, false, true, false, null]);
  // 4つめの選択肢：e → 近い数 → 同じ聞き方の問題の答え。もう1つの正解になりそうな時は3つのまま（本人 2026-12-28「4択に」）
  var F4 = function (l, e, i) { var p = P.clean({ v: 1, packs: [{ id: 'p260101a', d: '2026-01-01', g: 2, t: 'x', q: l, e: e }] })[0], x = P.make(p, i || 0, rnd), t = P.make(p, i || 0, rnd, 3); is('もとの3つだけ', t.c.length, 3); if (new Set(x.c).size !== x.c.length || x.c.indexOf(x.a) < 0) ng('4択の重なり ' + x.c); return x.c.filter(function (c) { return t.c.indexOf(c) < 0; }); };
  is('4つめ：e があれば それ', F4([['37 ＋ 48 は？', '85', '75', '86', 'x']], ['715']), ['715']); is('4つめ：e が答えと同じなら使わない', F4([['37 ＋ 48 は？', '85', '75', '86', 'x']], ['85']), ['95']); is('4つめ：e の数が合わなければ使わない', F4([['37 ＋ 48 は？', '85', '75', '86', 'x']], ['715', '1']), ['95']);
  is('4つめ：単位と形をそろえる', [F4([['17 ÷ 5 は？', '3 あまり 2', '2 あまり 7', '3 あまり 1', 'x']]), F4([['6 × 2.1 は？', '12.6', '1.26', '126', 'x']]), F4([['ぜんぶで 何《なん》まい？', '9まい', '8まい', '10まい', 'x']]), F4([['2/8 ＋ 1/8 は？', '3/8', '3/16', '2/8', 'x']])], [['4 あまり 2'], ['12.7'], ['11まい'], ['4/8']]);
  is('4つめ：正解が2つになりそうな聞き方は3つのまま', [F4([['12の 約数《やくすう》は どれ？', '4', '5', '7', 'x']]), F4([['10より 大きい 数は？', '12', '8', '5', 'x']])], [[], []]);
  var KJ = [['「開店《かいてん》」の「開」の 読みは？', 'かい', 'へい', 'もん', 'x'], ['「終点《しゅうてん》」の「終」の 読みは？', 'しゅう', 'とう', 'ふゆ', 'x'], ['「大きい」の 反対《はんたい》は？', '小さい', '長い', '広い', 'x']]; is('4つめ：同じ聞き方の問題の答え', [F4(KJ, null, 0), F4(KJ, null, 1), F4(KJ, null, 2)], [['しゅう'], ['かい'], []]);
  is('4つめ：漢字を問う時は ふりがなを付けない', F4([['「とり」を 漢字《かんじ》で 書くと？', '鳥《とり》', '島《とり》', '馬《とり》', 'x']], ['烏《とり》']), ['烏《》']);
  var two = function (id) { return { id: id, d: '2026-12-27', g: 1, t: 'かず', q: [q(1), q(2), q(3)] }; }, s2 = C.newSave(2), DD = '2026-12-27'; s2.pack = { g: 1, st: {} };
  P.set({ v: 1, packs: [two('t261227aaaaaa'), two('p261227a')] }); is('2回作ったまとまりは、端末に残っていても出さない', C.packDue(s2, DD).length, 3);
  P.set({ v: 1, packs: [two('t261227aaaaaa'), two('t261227bbbbbb')] }); is('同じ問題は1つに数える', [C.packDue(s2, DD).length, C.owNow(s2, DD).length], [3, 3]);
}
var a = process.argv; if (a[2] === 'check') check(JSON.parse(fs.readFileSync(a[3], 'utf8'))); else if (a[2] === 'add') add(a[3], a[4]); else self();
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
