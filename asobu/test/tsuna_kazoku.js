// 思い出の絵を家族で足す所（js/tsunagari.js）の計算。node asobu/test/tsuna_kazoku.js
var bad = 0, ck = function (k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok ' : 'NG ', k, ok ? '' : JSON.stringify(a)); };
global.window = global; global.location = { search: '?tsuna=1' }; var sent = [], mode = 'ok', back = { o: 23, m: 0 }, link = true;
global.Hikae = { cred: async function () { return link; }, me: async function () { return { id: 'aaaaaaaaaaaa' }; }, call: async function (f, a) { sent.push([f, a[0]]); if (mode !== 'ok') throw new Error(mode); return Object.assign({}, back, { m: Math.max(back.m, a[0].n) }); } };
var T = require('../js/tsunagari.js'), saves = 0, mk = function (n) { return { tane: n, hero: { won: 0 } }; };
(async function () {
  link = false; var s = mk(100); T.link(s, function () { saves++; }, 'main'); await T.kazoku(); ck('つながっていない端末は 送らない', [sent.length, T.kakera().n], [0, 0]); s.tane = 112; ck('自分の分だけで動く', T.kakera(), { n: 1, left: 8 });
  link = true; s = mk(100); T.link(s, function () { saves++; }, 'p1'); s.tane = 100; await T.kazoku(); ck('送る物は 番号と数だけ', sent[0], ['tsKake', { dev: 'aaaaaaaaaaaa', who: 'p1', n: 0 }]); ck('家族の分が足される', T.kakera(), { n: 2, left: 7 }); s.tane = 107; ck('自分が解くと すぐふえる', T.kakera(), { n: 3, left: 10 });
  var n = sent.length; await T.kazoku(); ck('1分は 送り直さない', sent.length, n); s.tane = 90; s.tsuna.f.m = 7; ck('前の控えへ戻しても 減らない', T.kakera().n, 3);
  mode = 'NG_FN'; var s2 = mk(0); T.link(s2, function () {}, 'main'); await new Promise(function (ok) { setTimeout(ok, 20); }); n = sent.length; var s3 = mk(5); T.link(s3, function () {}, 'main'); await T.kazoku(); ck('中継に無い時は 静かに休む', [sent.length, T.kakera().n, s3.tsuna.f === undefined], [n, 0, true]); console.log(bad ? 'NG ' + bad : 'OK');
})();
