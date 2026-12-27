// 問いの文の点検（教科）。node asobu/test/toi.js … 用語だけの問い・途中で切れた問い・ほぼ同じ選ぶ物・問いの中に答えがある書き分け問題を見つける
// 付け足したら、答えを見せずに別の人（か別の Claude）に解いてもらう：node asobu/test/toi.js blind 出力.txt 答え.json
var Q = require('../js/kyouka.js'), fs = require('fs'), bad = 0, all = [], seen = {}, W = { kk01: 1, kk02: 1, kk05: 1, kk33: 1, kk12: 1, kk24: 1 };   // W＝字や記号の書き分けを問う段
function ng(t, x) { bad++; console.log('NG ' + t + '：' + x.id + ' ' + x.q + ' 〔' + x.c.join('／') + '〕'); }
Q.ids.forEach(function (id) { for (var i = 0; i < 1500; i++) { var y = Q.make(id, Math.random), k = id + y.k; if (seen[k]) continue; seen[k] = 1; all.push({ id: id, g: Q.grade[id], q: Q.plain(y.q), c: y.c.map(Q.plain), a: Q.plain(y.a) }); } });
all.forEach(function (x) {
  if (/主語|述語|修飾語|見出し|共通する部分|熟語は|「(だれ|何|どう|どんな)[^」]*」(は|が)/.test(x.q)) ng('用語だけで聞いている', x);
  if (!/[？。]$|□.*$/.test(x.q)) ng('文が終わっていない', x);
  if (!/^sa/.test(x.id) && /[一-龥ぁ-んァ-ヶ]は？$/.test(x.q) && !/(何|どれ|どう)/.test(x.q) && !/(ことばは|言葉は|物は|のは|速さは|道具は|気持ちは|答えは|しるしは|しごとは|□は|数は|字は|大きさは|面積は|工夫は|うごくのは|なのは|所は|こわいものは|なかまは|ことわざは|名前は|正体は|方位は)？$/.test(x.q)) ng('何を答えるか言っていない', x);
  if (x.id === 'kk01' && x.q.indexOf('「' + x.a + '」') >= 0) ng('問いに答えが書いてある', x);
  var s = x.c.map(function (c) { return c.replace(/[がはをにのでへ]$/, ''); }); if (!W[x.id] && s.some(function (c, i) { return s.indexOf(c) !== i; })) ng('選ぶ物がほぼ同じ', x);
});
if (process.argv[2] === 'blind') { fs.writeFileSync(process.argv[3], all.map(function (x, i) { return (i + 1) + '（' + x.g + '年） ' + x.q + '　A ' + x.c[0] + '　B ' + x.c[1] + '　C ' + x.c[2]; }).join('\n')); fs.writeFileSync(process.argv[4], JSON.stringify(all)); }
console.log(all.length + '問', bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
