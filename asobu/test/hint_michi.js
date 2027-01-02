// まちがえた後の「小さい問い」が、もとの答えへ つながるか。 node asobu/test/hint_michi.js [まとまりの JSON・フォルダ…]
// 2027-01-02：「3こから 5こに ふえた」で「5の1つ前の数は？」と聞き、行き止まりになった。文が正しいかだけを見る点検では、見つからなかった。
// 決まり：小さい問いは、(1) 答えが もとの答えと同じ (2) 下の MICHI（答えへ行く道だと、人が1つずつ読んで確かめた形）のどれか。知らない形は NG＝読んで確かめてから MICHI に足す
var R = '../js/'; [['QuizKyouka', 'kyouka'], ['Ruby', 'ruby'], ['Kakezu', 'kakezu'], ['Kurai', 'kurai'], ['Hint', 'hint']].forEach(function (v) { global[v[0]] = require(R + v[1] + '.js'); });
var Q = require(R + 'quiz.js'), N = require(R + 'naoshi.js'), Z = require(R + 'zu.js'), T = {}, bad = {}, n = 0, sd = 1, rnd = function () { sd = sd * 16807 % 2147483647; return sd / 2147483647; };
var MICHI = `N × N は？（N × N の N倍）
N × N ＝ N ＋ □
N × N ＝ N。N × N ＝ N ＋ □
N × N ＝ N。Nまで あといくつ？
N × N ＝ □
N ÷ N ＝ □
N − N ＝ N。Nを引くには、あと □を引く
N − N ＝ □
N ＋ N ＝ □
NLは 何dL？
NLは、NdLが Nつ分。何dL？
Ncmは、Nmmが Nこ分。何mm？
Ncmは、Nmmが Nつ分。何mm？
Nkgは 何g？
Nkgは、Ngが Nつ分。何g？
Nkmは 何m？
Nkmは、Nmが Nつ分。何m？
Nmは 何cm？
Nmは、Ncmが Nつ分。何cm？
Nから Nを引いた のこりは？ N − N は？
Nが Nこで いくつ？
Nが Nつで いくつ？
Nに いくつ たすと N？
Nの中に、Nは いくつ分入る？
Nは どっち？
Nは、Nが Nこ。N − N は？
Nは、Nが Nこ。N ＋ N は？
Nを Nと いくつに分ける？ N ＝ N ＋ □
N倍すると、Nは何こふえる？
N分でN時間。N − N は？
N分は 何秒？
N分は、N秒が Nつ分。何秒？
N回転の角は 何度？
N時間は 何分？
N時間は、N分が Nつ分。何分？
「？」を 出す 式は、どちらかな？
どの式で計算する？
一の位：N − N は？
一の位：N ＋ N は？
一の位：Nから Nは引けない。上の位から Nもらって N。N − N は？
一直線の角は 何度？
代金は N × N。いくら？
先に Nを作ろう。N ＋ □ ＝ N
全体の数は どれ？
分子の計算：N − N は？
分子の計算：N ＋ N は？
十の位：N − N は？
十の位：N ＋ N は？
十の位：N ＋ N ＋ N（くり上がり） は？
十の位：Nから Nは引けない。上の位から Nもらって N。N − N は？
十の位：Nから、くり下げた Nを引くと？
十の位：Nに、くり上がった Nをたすと？
十の位：Nは Nへって N。N − N は？
十の位：Nは Nへって N。Nから Nは引けない。上の位から Nもらって N。N − N は？
十の位：Nは、上の位から Nもらって N。下の位に Nわたして N。N − N は？
百の位：N − N は？
百の位：N ＋ N は？
百の位：N ＋ N ＋ N（くり上がり） は？
百の位：Nは Nへって N。N − N は？
答えを 出す 式は、どちらかな？
長いはりは、N分から N分進む。N ＋ N は？
長方形の面積 ＝ たて □ よこ`.split('\n');
function pl(t) { return String(t).replace(/《[^》]*》/g, ''); }
function kata(t) { return pl(t).replace(/\d+/g, 'N'); }
function one(x, b) {
  n++; if (!b) return; var k = kata(b.q); T[k] = 1; var go = function (w) { (bad[w + '：' + k] = bad[w + '：' + k] || []).push(pl(x.q) + '（' + x.a + '）→ ' + pl(b.q) + '（' + b.a + '）'); };
  if (b.c.indexOf(b.a) < 0) go('選ぶ物に答えが無い'); if (/の(1つ前|次)の数は/.test(b.q)) return go('行き止まり');
  if ((pl(b.a).match(/\d+/) || [b.a])[0] !== (pl(x.a).match(/\d+/) || [x.a])[0] && MICHI.indexOf(k) < 0) go('知らない形');
}
for (var i = 0; i < 22000; i++) { var st = 1 + i % 44, x = Q.make(st, rnd), h = Hint.make(st, x); x.c.forEach(function (v) { if (v !== x.a) one(x, N.blank(x, h, Hint.miss(st, x, v))); }); }
// 絵の向き：「何こ ふえた・あと何こ・かくれている・ちがい」を聞く話に、とった形（点線）の絵を出したら NG（2027-01-02「1こから 4こに ふえた」に、4こから 1こ とった絵が出ていた）
// 「11 − 2 は？」のように、引き算そのものを聞いている時の 点線の絵は よい
function totta(f) { return !!f && (f.t === 'frame' && f.cut > 0 || f.t === 'rods' && f.b > 0 || f.t === 'blk' && f.l.some(function (o) { return (o.x || []).some(Boolean); })); }
function muki(x, h, b) {
  var t = pl(x.q); if (!/(?:なん|何|いく)[^、。\d]{0,3}(?:ふえ|増え)(?:た|ま)|あと(?:なん|何|いく)|かくれている|ちがいは|どちらが、?\s*(?:なん|何)/.test(t) || /\d+\s*[＋−×÷－]\s*\d+/.test(t) || h.zu === 'kasane') return;
  [['ヒントの絵', h.show], ['まちがえた後の絵', b && !/\d ?− ?(?:\d|□)/.test(b.q) && (b.fig || N.fig(b, h.y || x, h))]].forEach(function (v) { if (totta(v[1])) (bad['絵の向き：' + v[0]] = bad['絵の向き：' + v[0]] || []).push(t + ' ' + JSON.stringify(v[1])); });
}
function kami(x) { var h = Z.of(x); if (!h || Kakezu.of(x)) return; x.c.forEach(function (v) { if (v === x.a) return; var b = h.ask && h.ask(v) || (h.max ? null : N.blank(h.y || x, h, h.miss ? h.miss(v) : '')); one(x, b); muki(x, h, b); }); }
function X(q, a, u, zu) { return { k: 't1:0', q: q, a: a + u, c: [a + u, a + 1 + u, a + 2 + u, a + 10 + u], zu: zu, see: { t: 'how', lines: ['かんがえよう。'] } }; }
for (var a = 1; a < 31; a++) for (var b = 0; b < 31; b++) {
  kami(X(a + ' ＋ ' + b + ' は？', a + b, '', a + '+' + b)); kami(X('りんごが ' + a + 'こ あります。' + b + 'こ もらいました。ぜんぶで なんこですか。', a + b, 'こ', a + '+' + b)); if (b > a) continue;
  ['りんごが ' + a + 'こ あります。' + b + 'こ たべました。のこりは なんこですか。', '★が ' + b + 'こから ' + a + 'こに ふえました。なんこ ふえましたか。', 'あかい はなが ' + a + 'こ、しろい はなが ' + b + 'こ あります。ちがいは なんこですか。', '●が ' + b + 'こ あります。あと なんこ ふえると ' + a + 'こに なりますか。', 'ひよこが ' + a + 'こ います。' + b + 'こ 見えています。かくれているのは なんこ？'].forEach(function (q) { kami(X(q, a - b, 'こ', a + '-' + b)); }); kami(X(a + ' － ' + b + ' は？', a - b, '', a + '-' + b));
}
if (process.argv[2]) { process.argv = process.argv.slice(0, 2).concat(process.argv.slice(2)); require('./hint_zenbu.js').forEach(function (v) { kami(v.x); }); }
if (process.env.KATA) Object.keys(T).forEach(function (k) { console.log(k); });
Object.keys(bad).forEach(function (k) { console.log('NG', k, bad[k].length + '件', bad[k][0]); }); console.log(Object.keys(bad).length ? 'NG' : 'OK', n + '組', Object.keys(T).length + 'の形'); process.exit(Object.keys(bad).length ? 1 : 0);
