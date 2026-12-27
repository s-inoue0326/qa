// 見守り（js/mimamori.js と ../../seicho/ima.js）の計算の点検。画面は開かない。通しの点検は project-files ゲーム/見守り/ の t2.js
var A = require('assert'), M = require('../js/mimamori.js'), I = require('../../seicho/ima.js'), D = '2026-12-27', NAME = 'てんけんの名前';
var s = { v: 1, hero: { name: NAME, kind: 'girl', lv: 3, grade: 2 }, clear: 1, friend: 'x', quiz: { all: 5, days: {} }, pack: { g: 2, st: { a: { 0: { r: 1, n: 1 }, 2: { r: 0, n: 2 } } }, own: { b: 1 } } }; s.quiz.days[D] = { n: 5, ok: 2, play: 61.4 };
var P = [{ id: 'a', d: D, g: 2, t: '題', q: [['q'], null, ['q'], ['q']] }, { id: 'b', d: D, g: 2, t: '題2', q: [['q']] }, { id: 'c', d: D, g: 2, t: '見ていない', q: [['q']] }];
var ma = function (t, w, ok, o) { return Object.assign({ t: t, b: 'ma', st: 1, q: 'q', a: '1', w: w, ok: ok, c: ['1', '2'], see: {} }, o); }, list = []; for (var i = 0; i < 260; i++) list.push(ma(i, [], 1));
var k = M.kid('main', s, list, D, { k: 'g2', packs: P });
A(JSON.stringify(k).indexOf(NAME) < 0, '名前を送らない'); A.strictEqual(k.list.length, 250); A.strictEqual(k.cut, 10); A.strictEqual(k.list[249].t, 259); A.strictEqual(k.play, 61); A.deepStrictEqual(k.cnt, { n: 5, ok: 2 });
A.deepStrictEqual(k.packs.map(function (p) { return [p.id, p.n, p.did, p.ok]; }), [['a', 3, 2, 1], ['b', 1, 0, 0]], '宿題：形のおかしい問は数えず、その子の物だけ'); A.strictEqual(M.kid('p2', { v: 1, hero: {} }, [], D, {}).new, 1);
// 印と、続けて外している所
var it = function (e) { return M.item(e); }; A.deepStrictEqual([ma(1, [], 1), ma(1, ['2'], 1), ma(1, [], 1, { h: 1 }), ma(1, ['2'], 0), ma(1, [], 0, { e: 1 }), ma(1, ['2'], 1, { ts: 1 })].map(it).map(I.mark), ['o', 'd', 'd', 'x', 's', 's']);
A.deepStrictEqual([{ g: 'good' }, { g: 'miss' }, { g: 'good', pk: 1 }].map(function (e) { return I.mark(it(Object.assign({ t: 1, b: 'kj', k: '森' }, e))); }), ['o', 'x', 'd']);
var name = function () { return '単元'; }, R = function (l) { return I.runs(l.map(it), name).map(function (u) { return [u.name, u.run]; }); };
A.deepStrictEqual(R([ma(1, ['2'], 1), ma(2, ['2'], 1)]), [], '2問では出さない'); A.deepStrictEqual(R([ma(1, ['2'], 1), ma(2, ['2'], 0), ma(3, [], 0, { e: 1 }), ma(4, ['2'], 1)]), [['単元', 3]]); A.deepStrictEqual(R([ma(1, ['2'], 1), ma(2, ['2'], 1), ma(3, ['2'], 1), ma(4, [], 1)]), [], '合ったら消える');
var kn = function (t, g) { return { t: t, b: 'kn', w: 'ねこ', l: [{ k: 'ね', g: g, od: 1 }, { k: 'こ', g: 'good', od: 1 }] }; }; A.deepStrictEqual(R([kn(1, 'miss'), kn(2, 'miss'), kn(3, 'miss')]), [['「ね」を書く', 3]]);
// 人ごとにまとめる。いま＝4分以内・開いている・選ばれている子
var N = 1e12, f = function (dev, day, ago, open, now, kids) { return { ms: N - ago * 6e4, open: open, d: { dev: dev.replace('d', '00000000000'), name: 'iPad', day: day, now: now, where: '戦い', kids: kids } }; }, kid = function (id, key, o) { return Object.assign({ id: id, k: key, list: [], cut: 0, packs: [], cnt: {}, at: 1 }, o); };
var L = I.people([f('d1', D, 2, 1, 'p2', [kid('main', 'g3'), kid('p2', 'g2'), kid('p3', '', { new: 1 })]), f('d1', '2026-12-26', 900, 0, '', [kid('main', 'g3')]), f('d2', D, 8, 1, 'main', [kid('main', 'g1')]), f('d3', D, 3, 0, 'main', [kid('main', 'g1')]), f('d3', D, 9, 1, 'main', [kid('main', 'g1')])], N);
A.deepStrictEqual(L.map(function (p) { return [p.key.replace('00000000000', 'd'), p.on, p.days.length]; }), [['d1|p2', 2, 1], ['d2|main', 1, 1], ['d1|main', 0, 2], ['d3|main', 0, 1]]);
A.deepStrictEqual(I.guess(L, [{ n: 'A', k: 'g3' }, { n: 'B', k: 'g1' }, { n: 'C', k: 'g2' }]), { '000000000001|p2': 'C', '000000000001|main': 'A' }, '同じ設定の記録が2つある時は、当てない');
// 知らない形・命令の字は、数や字に直る
var X = '<img src=x onerror=alert(1)>', bad = I.clean({ ms: 1, open: 1, d: { dev: '0123456789ab', day: D, where: X, kids: [{ id: 'main', cnt: { n: X }, cut: X, lv: X, packs: [{ g: X, n: 3, did: X }, null], list: [null, { b: 'kn', l: X }, { b: 'ma', st: X, h: X, w: X }] }, { id: X }, null] } }), K = bad.d.kids[0];
A.strictEqual(bad.d.kids.length, 1); A.deepStrictEqual([K.cnt.n, K.cut, K.lv, K.packs[0].g, K.packs[0].did, K.list[1].h, K.list[1].st], [0, 0, 0, 0, 0, 0, 0]); A.deepStrictEqual([K.list[0].l, K.list[1].w], [[], []]); A.strictEqual(I.clean({ d: { dev: X, day: D } }), null); A.strictEqual(I.clean(null), null);
// 画面の題名は、決めた言葉だけを送る
var tl = function (t) { return M.title({ cloneNode: function () { return { textContent: t, querySelectorAll: function () { return []; } }; } }); }; A.strictEqual(tl('今日の問題'), '今日の問題'); A.strictEqual(tl('てんけんの名前の家'), '');
console.log('mimamori: 全部OK');
