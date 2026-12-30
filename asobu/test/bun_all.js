// ゲームが作る文章題の ひな形を全部出して、まちがえた時に計算メモが誘うか（取りこぼし）、誘わなくてよい物で誘わないか（出しすぎ）を見る。画面は使わない
//   node asobu/test/bun_all.js
var S = require('../js/memo_sasoi.js'), Q = require('../js/quiz.js'), bad = 0, seed = 7, r = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, miss = {}, n = 0, st, i;
var ok = function (t, y, v) { if (!y) bad++; console.log((y ? 'ok ' : 'NG ') + t + (y ? '' : ' ' + JSON.stringify(v))); };
for (st = 1; st <= Q.MAX; st++) for (i = 0; i < 1500; i++) {
  var x = Q.vary(st, Q.make(st, r), r), t = String(x.q).replace(/《[^》]*》/g, ''); if (!/^s/.test(x.f || '') || (t.match(/\d+/g) || []).length < 2 || /がい数|時/.test(t) || /\//.test(t + x.a) || st === 35) continue;   // 場面のある文章題だけ。時こく・分数・およその数・角度は、筆算や丸の出番でない
  n++; if (!S.read(t) && !S.bun(t, x.a)) miss[t.replace(/[\d.]+/g, '#')] = st + ' ' + t + ' → ' + x.a;
}
ok('ひな形から出した文章題 ' + n + '問で、取りこぼしが無い', n > 1000 && !Object.keys(miss).length, Object.values(miss).slice(0, 12));
[['1日に 5ページ読む。4日で何ページ？', '20ページ', 'e'], ['5こと1こ。合わせて何こ？', '6こ', 'e'], ['12こ入りが 3箱。全部で何こ？', '36こ', 'k'], ['1はこに ケーキが 5こずつ 入《はい》っています。同《おな》じ はこが 4はこ あります。ケーキは ぜんぶで 何《なん》こですか？', '20こ', 'e'], ['47こを 6人で同じ数ずつ分ける。1人何こで、いくつあまる？', '7こ あまり5こ', 'e'], ['56こを 7人で分ける。1人何こ？', '8こ', 'e'], ['バスに 8人。3人のって、2人おりた。今何人？', '9人', 'e'], ['1こ 30円のあめを 4こ買って、200円出しました。おつりは何円？', '80円', 'k'],
  ['「読む」の 読みは 何？', 'よむ', ''], ['1mは 何cm？', '100cm', ''], ['3m 20cmは 何cm？', '320cm', ''], ['5＋3は いくつ？', '8', ''], ['47 − 3 は？', '44', ''], ['「三」は 何画？', '3', ''], ['3時の 2つ前の 絵は 何？', 'さる', '']].forEach(function (c) { var v = S.bun(c[0], c[1]); ok(c[0], v === c[2], v); });
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
