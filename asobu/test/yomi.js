// node asobu/test/yomi.js … おんどくの文と部品の点検（音声認識は模型）
var fs = require('fs'), D = JSON.parse(fs.readFileSync(__dirname + '/../data/yomi.json', 'utf8')).texts, bad = 0; require('../js/yomi.js'); var Y = globalThis.GameYomi;
function ok(c, m) { if (!c) { bad++; console.log('NG', m); } }
function n(a) { return a.filter(Boolean).length; }
var ids = {};
D.forEach(function (t) {
  ok(!ids[t.id], '同じID ' + t.id); ids[t.id] = 1;
  var disp = t.s.map(function (x) { return x[0]; }).join(''); ok(!/[一-鿿]/.test(disp), t.id + ' 画面に漢字'); ok(n(Y.match(t, disp)) === t.s.length, t.id + ' かなのまま');
  Object.keys(t.k).forEach(function (k) { var s = disp.split(t.k[k]).join(k); ok(n(Y.match(t, s)) === t.s.length, t.id + ' ' + s); });   // 漢字が1種類まざったとき
  var all = disp; Object.keys(t.k).forEach(function (k) { if (all.indexOf(t.k[k]) >= 0) all = all.split(t.k[k]).join(k); }); ok(n(Y.match(t, all)) === t.s.length, t.id + ' 漢字まじり ' + all);
  ok(n(Y.match(t, 'こんにちは今何時ですかテレビを見ています')) === 0, t.id + ' 関係ない話'); D.forEach(function (u) { if (u !== t) ok(n(Y.match(t, u.s.map(function (x) { return x[0]; }).join(''))) < t.s.length / 2, t.id + ' と ' + u.id + ' が似すぎ'); });
});
[2, 3].forEach(function (g) { ok(D.filter(function (t) { return t.g === g; }).length >= 6, g + '年の数'); });
ok(Y.pick(D, 3, {}).id === 'g3_01' && Y.pick(D, 3, { g3_01: 1 }).id === 'g3_02', 'つぎの文');
var plan = [], open = 0; function R() {} R.prototype.start = function () { var me = this, p = plan.shift() || []; open++; setTimeout(function () { p.forEach(function (v) { if (me.x) return; v.error ? me.onerror({ error: v.error }) : me.onresult({ results: [[{ transcript: v }]] }); }); if (!me.x) me.stop(); }, 5); }; R.prototype.stop = function () { if (this.x) return; this.x = 1; open--; var me = this; setTimeout(function () { me.onend(); }, 1); }; globalThis.webkitSpeechRecognition = R;
function run(p, done) { plan = p; var c = 0, e = 0; return new Promise(function (k) { Y.listen(D[1], done, { change: function () { c++; }, end: function (r) { e++; setTimeout(function () { r.c = c; r.e = e; k(r); }, 30); } }); }); }
(async function () {
  var r = await run([['大きな犬が'], ['公園で', '公園でボールを'], ['追いかけています']]); ok(r.full && r.e === 1 && r.c === 4 && open === 0, 'だまって切れても続きから ' + JSON.stringify(r));
  r = await run([['大きな犬が'], [], []]); ok(!r.full && n(r.done) === 2 && r.got && open === 0, 'とちゅうまで'); r = await run([['公園でボールを追いかけています']], r.done); ok(r.full, '読みなおしで のこりだけ');
  r = await run([[{ error: 'not-allowed' }]]); ok(r.code === 'not-allowed' && !r.got && r.e === 1, 'マイクを断られた'); r = await run([]); ok(!r.got && !r.code && r.e === 1, '無音');
  console.log(bad ? 'NG ' + bad + '件' : 'OK 全部合格（' + D.length + '文）'); process.exit(bad ? 1 : 0);
})();
