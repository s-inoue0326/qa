// 紙を解き終えた後の、少しの復習（js/furi.js）の計算：node asobu/test/furi.js
var fs = require('fs'), J = function (n) { return JSON.parse(fs.readFileSync(__dirname + '/../data/' + n + '.json', 'utf8')); }, P = require('../js/pack.js'), F = require('../js/furi.js'), R = J('rules'), C = require('../js/core.js').make(R, require('../js/engine.js'), J('town'), require('../js/kyouka.js')), D = '2027-01-02', bad = 0;
function ok(n, v, x) { if (!v) bad++; console.log((v ? 'ok ' : 'NG ') + n + (v || x == null ? '' : ' ' + JSON.stringify(x))); }
function ka(a, b) { var v = a * b; return [a + ' × ' + b + ' は？', String(v), String(v + 10), String(v - 10), '九九']; } function ji(i) { return ['「山' + i + '」の よみは？', 'やま' + i, 'かわ', 'うみ', '読み']; }
function mk(q, more) { P.set({ v: 1, packs: [{ id: 'p270102a', d: D, g: 2, t: '今日', q: q }].concat(more || []) }); C.packs = P.all; var s = C.newSave(1); C.initSub(s, 2); s.hero.grade = 2; s.friend = 'p1'; s.pack = { g: 2, st: {} }; C.owDay(s, D); return s; }
function an(s, k, r, like) { var x = { sub: 'pk', step: k.split(':')[0], k: k, right: r, sec: 9 }; if (like) x.like = like; C.subDone(s, x, D); }
function toku(s, ng) { for (var i = 0, l; (l = C.owNow(s, D)).length && i < 99; i++) { var k = l[0].p.id + ':' + l[0].i; an(s, k, !(ng[k] > 0 && ng[k]--)); } }   // 今日の分を解き終える。ng＝{ 問題: まちがえる回数 }
function nita(p, i) { return !!P.like(p, i, Math.random); } function st(s) { return F.start(s, D, C.packOf(s), R.pack, nita, Math.random); } function ks(f) { return f.l.map(function (q) { return q.k.split(':')[1] + (q.y ? 'y' : ''); }); }
var K4 = [ka(2, 3), ka(4, 5), ka(6, 7), ka(8, 9), ka(3, 7)], s = mk(K4), f, n0;
toku(s, { 'p270102a:1': 1 }); f = st(s); ok('1問まちがえて、出し直しで合った：もう2回出たので、類題だけ', ks(f).join() === '1y', ks(f));
s = mk(K4); toku(s, {}); f = st(s); ok('まちがいが無い日は、類題を2問', f.l.length === 2 && f.l.every(function (q) { return q.y; }), ks(f));
s = mk(K4); toku(s, { 'p270102a:0': 2, 'p270102a:1': 2, 'p270102a:2': 1, 'p270102a:3': 1, 'p270102a:4': 1 }); f = st(s); ok('たくさん まちがえても、3問の分まで。多く まちがえた物が先', f.l.length === 3 && ks(f).slice(0, 2).sort().join() === '0y,1y', ks(f));
s = mk([ji(1), ji(2), ji(3)]); toku(s, { 'p270102a:0': 1 }); f = st(s); ok('類題が作れない問題だけで、まちがえた物は もう2回出た：合っていた物を もう1回ずつ', f.l.length && f.l.every(function (q) { return !q.y && q.k !== 'p270102a:0'; }), ks(f));
s = mk([ji(1)]); toku(s, { 'p270102a:0': 2 }); f = st(s); ok('出せる物が1つも無い：復習なしで、区切りへ進める', f && f.l.length === 0);
s = mk(K4); s.pack.st.p270102a = {}; toku(s, {}); s.pack.st.p270102a[1].m = D; s.pack.st.p270102a[1].w = 1; f = st(s); ok('まだ1回しか出ていない まちがいは、その問題と類題を1回ずつ', ks(f).join() === '1,1y', ks(f));
// 閉じて開き直しても、続きから。終わった後に もう一度たずねても、作り直さない
F.toita(s); s = JSON.parse(JSON.stringify(s)); f = st(s); ok('閉じて開き直しても、続きから', f.n === 1 && F.now(s, D) === f); F.toita(s); ok('終わり', st(s).n === st(s).l.length); ok('次の日には残らない', !F.now(s, '2027-01-03'));
// 復習で まちがえても、今日の分は ふえない（終わらなくならない）・1日2回まで
var over = 0, nobi = 0, max = 0; for (var t = 0; t < 400; t++) {
  var q = [], n = 1 + t % 8, ng = {}, c = {}, i; for (i = 0; i < n; i++) { q.push(Math.random() < 0.3 ? ji(i) : ka(2 + i, 3 + t % 5)); if (Math.random() < 0.5) ng['p270102a:' + i] = 1 + (Math.random() < 0.4 ? 1 : 0); }
  s = mk(q); toku(s, ng); f = st(s); max = Math.max(max, f.l.length); while (f.n < f.l.length) { var z = f.l[f.n], a = z.k.split(':'), x = z.y && P.like(C.packOf(s)[0], +a[1], Math.random); an(s, z.k, Math.random() < 0.5, x && x.q); F.toita(s); } Object.keys(s.kq.c).forEach(function (k) { if (s.kq.c[k] > R.pack.cap) over++; }); if (C.owDay(s, D).left || C.owNow(s, D).length) nobi++;
}
ok('復習のせいで、同じ問題が1日2回をこえない', !over, over); ok('復習で まちがえても、今日の分は ふえない', !nobi, nobi); ok('多くても6問', max <= 6, max);
// 先に紙で解いてから撮った紙だけの日は、付けない。まざった日は、画面で解いた紙の分だけ
s = mk(K4); toku(s, { 'p270102a:1': 1 }); F.maru(s, 'p270102a', D); ok('丸つけ済みの紙だけなら、今までどおり', st(s) === null);
s = mk(K4, [{ id: 'p270102b', d: D, g: 2, t: '二', q: [ka(5, 5), ka(5, 6)] }]); var id = s.ow.p, ot = id === 'p270102a' ? 'p270102b' : 'p270102a'; C.owJoin(s, D, ot); var g = {}; g[ot + ':0'] = 1; g[id + ':0'] = 1; toku(s, g); F.maru(s, ot, D); f = st(s); ok('まざった日は、画面で解いた紙の まちがいだけ', f.l.length === 1 && f.l[0].k === id + ':0', f.l);
// その後に もう1枚食べたら、新しく まちがえた分だけ
s = mk(K4); toku(s, { 'p270102a:1': 1 }); f = st(s); while (f.n < f.l.length) F.toita(s); s.ow.end = 1; P.set({ v: 1, packs: [{ id: 'p270102a', d: D, g: 2, t: '今日', q: K4 }, { id: 'p270102c', d: D, g: 2, t: '三', q: [ka(7, 5), ka(7, 6)] }] }); C.owEat(s, D, 'p270102c'); toku(s, { 'p270102c:1': 1 }); f = st(s); ok('もう1枚の後は、新しく まちがえた分だけ', f.l.map(function (q) { return q.k; }).join() === 'p270102c:1', f.l);
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
