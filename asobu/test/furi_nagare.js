// 復習→区切りの流れ（ui.js の furiGo・furiMada）を、画面なしで通す：node asobu/test/furi_nagare.js　　見た目は見ない
var fs = require('fs'), U = fs.readFileSync(__dirname + '/../js/ui.js', 'utf8'), J = function (n) { return JSON.parse(fs.readFileSync(__dirname + '/../data/' + n + '.json', 'utf8')); }, D = '2027-01-02', bad = 0;
function ok(n, v, x) { if (!v) bad++; console.log((v ? 'ok ' : 'NG ') + n + (v || x == null ? '' : ' ' + JSON.stringify(x))); }
var src = U.slice(U.indexOf('  function furiNita('), U.indexOf('  // 次に食べる紙の、まだ解いていない問題の数')); if (src.length < 500) { console.log('NG furiGo が見つからない'); process.exit(1); }
var Pack = require('../js/pack.js'), R = J('rules'), C = require('../js/core.js').make(R, require('../js/engine.js'), J('town'), require('../js/kyouka.js')), Furi = require('../js/furi.js'), tk = {};
function ka(a, b) { var v = a * b; return [a + ' × ' + b + ' は？', String(v), String(v + 10), String(v - 10), '九九']; }
function part(ans, x) {        // ans(問題, 何問目) → true 正解・false まちがい・null もどる・'kae' 画面が替わる
  var E = { window: { Furi: Furi, Matomete: 1 }, Furi: Furi, Matomete: { css: function () {}, cam: function () { return '<svg></svg>'; } }, KORA: false, HOLD: 0, scene: 1, s: x, R: R, C: C, Pack: Pack, log: [], out: [], seen: [] };
  Furi.css = function () {}; global.Matomete = E.Matomete; var el = { innerHTML: '' };
  var f = new Function('E', 'var window=E.window,Furi=E.Furi,Matomete=E.Matomete,KORA=E.KORA,HOLD=E.HOLD,s=E.s,R=E.R,C=E.C,Pack=E.Pack,scene=1,TY={src:function(){return""}},Bgm={play:function(){}},Tochu=E.Tochu;'
    + 'function papery(){return !s.small}function nextN(){return E.next||0}function today(){return "' + D + '"}async function save(){}function show(h){E.out.push(h);return ++scene}function title(){E.out.push("TITLE");scene++}function mtBox(h,b){return h+b}function mtSay(t){E.seen.push(t)}async function mtPush(){return 1}function scenery(){return""}function $(){return E.el}function log(){}function likeL(q){return Pack.like(q.p,q.i,Math.random)}function tochuQ(v){return v.q}function tochuBox(k,n,z,w){var v={n:n,q:{id:z.id,x:z.x,h:z.h},w:w?1:0};E.Tochu.put(k,v);return {miss:function(){v.w=1;E.Tochu.put(k,v)}}}'
    + 'async function quizBox(c,o){var a=E.ans(o,E.n=(E.n||0)+1);E.q=(E.q||[]).concat([[o.x.k,o.x.like?1:0,o.x.q]]);if(a==="kae"){scene++;return null}if(a===null)return null;var r={sub:"pk",step:o.step,k:o.x.k,right:a,sec:9};if(o.x.like)r.like=o.x.q;o.done(r);return r}\n' + src + '\nreturn {go:furiGo,mada:furiMada}');
  E.Tochu = { get: function (k) { return tk[k] || null; }, put: function (k, v) { tk[k] = JSON.parse(JSON.stringify(v)); }, del: function (k) { delete tk[k]; } }; E.el = el; E.ans = ans; E.f = f(E); return E;
}
function mk(ng) { Pack.set({ v: 1, packs: [{ id: 'p270102a', d: D, g: 2, t: '今日', q: [ka(2, 3), ka(4, 5), ka(6, 7), ka(8, 9)] }] }); C.packs = Pack.all; tk = {}; var s = C.newSave(1), l, i; C.initSub(s, 2); s.hero.grade = 2; s.friend = 'p1'; s.pack = { g: 2, st: {} }; for (i = 0; (l = C.owNow(s, D)).length && i < 50; i++) C.subDone(s, { sub: 'pk', step: l[0].p.id, k: l[0].p.id + ':' + l[0].i, right: !(ng[l[0].i] && ng[l[0].i]--), sec: 9 }, D); return s; }
(async function () {
  var s = mk({ 0: 1, 1: 1 }), E = part(function () { return true; }, s), r = await E.f.go(); ok('まちがい2問：類題2問を解いて、区切りへ進む', r === true && E.q.length === 2 && s.furi.n === 2, [r, E.q]); ok('始める前に、あと何問かを声で言う', /あと 2もん/.test(E.seen[0]), E.seen); ok('もう1度 来ても、復習は出ない', await E.f.go() === true && E.q.length === 2);
  s = mk({ 0: 1, 1: 1 }); E = part(function (o, n) { return n === 2 ? null : true; }, s); r = await E.f.go(); ok('2問目で もどる：はじめの画面へ', r === false && E.out.slice(-1)[0] === 'TITLE' && s.furi.n === 1); var q2 = E.q[1]; ok('続きが残っている', E.f.mada() === true); s = JSON.parse(JSON.stringify(s)); E = part(function () { return false; }, s); ok('開き直しても、続きが残っている', E.f.mada() === true); r = await E.f.go(); ok('続きの1問だけ。出るのは同じ問題', r === true && E.q.length === 1 && E.q[0][2] === q2[2], [E.q, q2]); ok('終わった後も、今日の分は0のまま', C.owDay(s, D).left === 0);
  s = mk({ 2: 1 }); E = part(function () { return 'kae'; }, s); ok('途中で別の画面へ替わったら、区切りを出さない', await E.f.go() === false && s.furi.n === 0);
  s = mk({ 2: 1 }); E = part(function () { return true; }, s); E.next = 3; ok('次の紙がまだある時は、復習しない（先に次の紙）', await E.f.go() === true && !E.q && !s.furi);
  s = mk({ 2: 1 }); s.small = { age: 5 }; E = part(function () { return true; }, s); ok('小さい子には出さない', await E.f.go() === true && !E.q);
  s = mk({ 2: 1 }); E = part(function () { return true; }, s); Furi.start(s, D, C.packOf(s), R.pack, function () { return true; }, Math.random); s.furi.l.unshift({ k: 'p999999z:0', y: 1 }); r = await E.f.go(); ok('紙が見つからない問題は、とばして進む', r === true && s.furi.n === s.furi.l.length);
  s = mk({ 2: 1 }); E = part(function () { return true; }, s); await E.f.go(); s.ow.end = 1; ok('区切りの後は、続きの印が残らない', !E.f.mada());
  console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log('NG', e.stack); process.exit(1); });
