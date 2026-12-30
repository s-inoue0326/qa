// 紙の問題の「絵で ヒント」（js/zu.js）の点検。 node asobu/test/zu.js
// ①式の問題の総当たり ②文章題：数・答え・型の総当たり（絵の長さ・ブロックの数が、答えと合うか）③出してはいけない文 ④2回計算する問題の材料
var Z = require('../js/zu.js'), Naoshi = require('../js/naoshi.js'), Ruby = require('../js/ruby.js'), bad = 0, seen = {}, N = 0;
function ng(k, t) { if ((seen[k] = (seen[k] || 0) + 1) > 4) return; bad++; console.log('NG', k, t); }
function X(q, a, zu) { a = String(a); var m = /^([^\d]*)(\d+)(.*)$/.exec(a), c = m ? [a, m[1] + (+m[2] + 1) + m[3], m[1] + (+m[2] + 10) + m[3], m[1] + (+m[2] + 2) + m[3]] : [a, 'x']; return { k: 't1:0', q: q, a: a, c: c, zu: zu }; }
function tani(t) { return t.replace(/《[^》]*》/g, ''); }
function nums(t) { return (tani(String(t)).match(/\d+/g) || []).map(Number); }
function su(n) { return n[2] * 100 + n[1] * 10 + n[0]; }
// 1つの絵・文の決まり
function look(k, x, z, h) {
  N++; if (!h) return ng(k, '絵が無い ' + x.q); var all = JSON.stringify([h.look, h.say, h.show, h.show1 || 0, h.steps]); if (/undefined|NaN|null|-\d/.test(all.replace(/"s":-1/g, ''))) ng(k, 'おかしな値 ' + all.slice(0, 300));
  // ①②の文・絵に、答えの数を書かない（問いにある数・位の名前の 1/10/100・くり返しの 10 は別）
  var pic = function (s) { return s ? s.t === 'blk' || s.t === 'frame' || s.t === 'rods' || s.t === 'rows' || s.t === 'shikaku' ? [] : [].concat(s.all || '', s.hot || '', s.post || '', (s.p || []).map(function (p) { return p[1]; }), s.l ? s.l.map(function (y) { return y.t ? pic(y).join(' ') : y; }) : []) : []; };
  var front = [h.look, h.say].concat(pic(h.show), pic(h.show1)).join(' '), has = nums(x.q); if (z > 1 && [10, 100].indexOf(z) < 0 && has.indexOf(z) < 0 && nums(front).indexOf(z) >= 0 && !(z < 10 && h.steps.some(function (s) { return nums(s.q).indexOf(z) >= 0; }))) ng(k, '①②に答え ' + z + '：' + x.q + ' ' + front);
  [h.show, h.show1].forEach(function (s) { if (s && s.t === 'tape' && s.p.some(function (p) { return !(p[0] > 0); })) ng(k, '帯の長さ ' + JSON.stringify(s)); });
  // ③：選ぶ物が正しい・式の答えが合う
  h.steps.forEach(function (s, i) { if (s.c.indexOf(s.a) < 0 || s.c.length < 2 || new Set(s.c).size !== s.c.length) ng(k, '選ぶ物 ' + JSON.stringify(s)); var m = /(?:^|[：。、は])\s*(\d+) ([＋−×÷]) (\d+)(?:。いくつ？| は？)/.exec(tani(s.q)); if (m && !/くり上がり/.test(s.q)) { var v = { '＋': +m[1] + +m[3], '−': m[1] - m[3], '×': m[1] * m[3], '÷': m[1] / m[3] }[m[2]]; if (nums(s.a)[0] !== v) ng(k, '式 ' + s.q + s.a); } });
  h.steps.forEach(function (s) { if (z > 12 && has.indexOf(z) < 0 && !/下ろして/.test(s.n) && nums(s.n).indexOf(z) >= 0) ng(k, '③のそえ書きに答え ' + z + '：' + x.q); });
  if (h.steps[h.steps.length - 1].a !== x.a) ng(k, '最後が もとの答えでない ' + x.q);
  // まちがえた時：一言と小さな問い。答えの数を言わない
  x.c.concat(X('', '7').c, String(has[0] + has[1])).forEach(function (c) { if (c === x.a) return; var t = h.miss(c); if (!t || /undefined|NaN|null/.test(t)) ng(k, '一言 ' + c + '→' + t + '｜' + x.q); if (z > 12 && z !== 100 && has.indexOf(z) < 0 && nums(t).indexOf(z) >= 0) ng(k, '一言に答え ' + t); var b = h.ask && h.ask(c) || Naoshi.blank(h.y, h, t); if (b && (b.c.indexOf(b.a) < 0 || /undefined|NaN/.test(JSON.stringify(b)))) ng(k, '小さな問い ' + JSON.stringify(b)); });
  [h.look, h.say, h.miss(x.c[1])].concat(h.steps.map(function (s) { return s.q + s.n; })).forEach(function (t) { var no = []; if (Ruby.parse) Ruby.parse(t, no); if (no.length) ng('ふりがな', no.join() + '｜' + t); });
}
function same(k, h, a, o, b) { // ブロックの絵の数が、式と合うか
  var s = h.show; if (s.t !== 'blk') return; if (o === '+') { if (su(s.l[0].n) !== a || su(s.l[1].n) !== b) ng(k, 'ブロック ' + JSON.stringify(s)); return; }
  var l = s.l[0]; if (su(l.n) !== a || su(l.x) !== b || l.n.some(function (n, i) { return l.x[i] > n || n < 0; }) || l.k.some(function (n, i) { return n && (n > l.n[i] || l.x[i] > n); })) ng(k, 'ブロック ' + a + o + b + JSON.stringify(s));
}
var a, b, h, x, i;
// ① 式
for (a = 1; a <= 999; a += a < 130 ? 1 : 7) for (b = 1; b <= 999; b += b < 30 ? 1 : 13) {
  if (a + b < 1999) { x = X(a + ' ＋ ' + b + ' は？', a + b); look('式＋', x, a + b, h = Z.of(x)); if (h) same('式＋', h, a, '+', b); }
  if (a > b) { x = X(a + ' － ' + b + ' は？', a - b); look('式−', x, a - b, h = Z.of(x)); if (h) same('式−', h, a, '-', b); }
  if (a > 1 && b > 1 && (b < 100 || a < 100)) { x = X(a + ' × ' + b + ' ＝ □', a * b); look('式×', x, a * b, h = Z.of(x)); if (h && h.show.t === 'shikaku' && h.show.a.reduce(function (u, v) { return u + v; }) * h.show.b.reduce(function (u, v) { return u + v; }) !== a * b) ng('式×', '四角 ' + x.q); }
  if (b > 1 && b < 10 && a % b === 0 && a / b > 1 && a < 1000) { x = X(a + ' ÷ ' + b + ' は？', a / b); look('式÷', x, a / b, Z.of(x)); }
  if (b > 1 && b < 10 && a % b && a > b && a / b < 10) { x = { k: 't:1', q: a + ' ÷ ' + b + ' は？', a: Math.floor(a / b) + ' あまり ' + a % b, c: [] }; x.c = [x.a, Math.floor(a / b) + 1 + ' あまり ' + a % b, Math.floor(a / b) + ' あまり ' + (a % b + 1)]; if (!Z.of(x)) ng('あまり', x.q); }
}
// ② 文章題。場面はここで作った物（本物の宿題の文は使わない）
var F = [
  ['nokori', '-', 'きっぷが Aまい あります。Bまい くばりました。のこりは 何まいですか。', 'まい'], ['nokori', '-', 'とりが Aわ います。そのうち Bわが とんで いきました。のこった とりは なんわですか。', 'わ'], ['nokori', '-', 'A分の えいがを 見ています。B分 たちました。えいがは のこり 何分ありますか。', '分'],
  ['chigai', '-', '青い石が Aこ、白い石が Bこ あります。どちらが 何こ 多いですか。', 'こ', '青い石が '], ['chigai', '-', '白い石が Bこ、青い石が Aこ あります。ちがいは なんこですか。', 'こ'], ['chigai', '-', '姉は A回、妹は B回 とびました。姉は 妹より 何回 多く とびましたか。', '回'],
  ['hiku', '-', 'Aより B 小さい かずは？', ''], ['hiku', '-', 'はじめ Aこ ありました。のこりが Bこの とき、なんこ たべましたか。', 'こ'], ['hiku', '-', 'のこりを Bこに します。Aこの うち 何こ とりますか。', 'こ'],
  ['awase', '+', '赤い糸が A本、青い糸が B本 あります。あわせて 何本ですか。', '本'], ['awase', '+', 'カードを Aまい もっています。Bまい もらうと、ぜんぶで 何まいに なりますか。', 'まい'], ['awase', '+', '大人が A人、子どもが B人 います。みんなで なん人？', '人'],
  ['tasu', '+', 'Aより B 大きい かずは？', ''], ['tasu', '+', 'いけに かめが います。Aひき 出て、Bひき のこりました。はじめは なんひき いましたか。', 'ひき']
];
F.forEach(function (f, j) { for (a = 1; a <= 999; a += a < 40 ? 1 : 17) for (b = 1; b <= 999; b += b < 20 ? 1 : 23) {
  if (f[1] === '-' && a <= b) continue; var z = f[1] === '-' ? a - b : a + b; if (z > 998) continue; x = X(f[2].replace('A', a).replace('B', b), (f[4] || '') + z + f[3]); h = Z.of(x);
  var ops = [f[1] === '-' ? a - b : -1, a + b, a * b, Math.max(a, b) / Math.min(a, b)].filter(function (v) { return v === z; }).length; if (f[1] === '+') ops = [a + b, a * b].filter(function (v) { return v === z; }).length + (Math.abs(a - b) === z ? 1 : 0) + (Math.max(a, b) / Math.min(a, b) === z ? 1 : 0);
  if (!f[4] && /^(hiku|tasu)$/.test(f[0]) && !/^Aより/.test(f[2])) { if (h) ng('材料なしで式を決めた', x.q); x.zu = a + f[1] + b; h = Z.of(x); ops = 1; }   // はっきり聞いていない文は、材料がある時だけ
  if (/^Aより/.test(f[2])) ops = 1;
  if (ops > 1) { if (h) ng('2通り', x.q + h.zu); continue; } look('文' + j, x, z, h); if (!h) continue; if (/^(chigai|hiku)$/.test(h.zu) && /のこり|のこっ|とった|へった/.test(h.look + h.say)) ng('くらべる問題で引く言い方', x.q + h.say); if (h.zu !== f[0]) ng('型', f[0] + '≠' + h.zu + ' ' + x.q); same('文' + j, h, a, f[1], b);
  var s = h.show1; if (s.t === 'tape' && (f[1] === '-' ? s.p[0][0] !== b || s.p[1][0] !== z || s.p[1][1].indexOf('？') : s.p[0][0] !== a || s.p[1][0] !== b)) ng('帯', x.q + JSON.stringify(s)); if (s.t === 'tape2' && (s.p[0][0] !== a || s.p[1][0] !== b)) ng('くらべる帯', x.q);
} });
for (a = 2; a < 400; a += 3) for (b = 2; b < 13; b++) {
  x = X('1さつ ' + a + '円の ノートを ' + b + 'さつ かいます。ぜんぶで 何円ですか。', a * b + '円'); if (Z.of(x)) ng('材料なしのかけ算', x.q); x.zu = a + '*' + b; h = Z.of(x); look('かける', x, a * b, h); if (h && (h.zu !== 'kakeru' || h.show1.p.length !== b || h.show1.p[0][1] !== String(a))) ng('かける', x.q); x.zu = b + '*' + a; if (a !== b && Z.of(x)) ng('かける順がちがう材料', x.q);
  if (a < 100) [['この まめを、' + b + '人に 同じ 数ずつ 分けます。1人分は 何こですか。', 'こ'], ['この まめを、' + b + 'こずつ ふくろに 入れます。何ふくろ できますか。', 'ふくろ']].forEach(function (v) { ['', a * b + '/' + b, a * b + ':' + b].forEach(function (z) { if (Z.of(X(a * b + v[0], a + v[1], z))) ng('わり算の文章題', a * b + v[0]); }); });
}
for (a = 0; a < 3; a++) for (b = 1; b < 11; b++) for (i = 0; i < 10; i++) { var z = a * 100 + b * 10 + i; if (z > 998 || !b) continue; x = X((a ? '100を ' + a + 'こ、' : '') + '10を ' + b + 'こ' + (i ? '、1を ' + i + 'こ' : '') + ' あつめた かずは？', z); h = Z.of(x); look('あつめる', x, z, h); if (h && su(h.show.l[0].n) !== z) ng('あつめる', x.q); }
[['6 － 2 ＋ 5 は？', 9], ['8 ＋ 7 － 6 は？', 9], ['10－9＋7＝', 8]].forEach(function (v) { look('3つの数', X(v[0], v[1]), v[1], Z.of(X(v[0], v[1]))); });
// ③ 出してはいけない（数が多い・答えと合わない・帯では表せない）
[['まえから 8番目に います。うしろに 5人 います。ぜんぶで 何人ですか。', '13人'], ['木が 7本 1れつに あります。木と 木の あいだは いくつですか。', '6こ'], ['3人が 5こ、2人が 4こ もらいます。ぜんぶで 何こですか。', '23こ'], ['□＋○＝10に あてはまる かずの くみは？', '□が3、○が7'], ['12 ＋ 5 は？', '18'], ['6人が 4人乗りの ボートに 乗ります。全員が 乗るには 何そう いりますか。', '2そう'], ['あめが 12こ あります。5こ たべました。のこりは なんこですか。', '8こ'], ['午前8時から 3時間後は 何時ですか。', '午前11時'],
  ['「木」の よみは？', 'き'], ['2年生が 30人 います。男の子は 14人です。女の子は 何人ですか。', '16人'], ['4この いすが 2れつ あります。いすは いくつ？', '8こ'], ['えんぴつを 4本ずつ 2人に くばります。なん本 いりますか。', '2本'], ['3.5 ＋ 2 は？', '5.5'], ['12こは 4この 何倍ですか。', '3倍'], ['1/4 と 2/4 を あわせると？', '3/4'], ['7の つぎの つぎの かずは？', '9'], ['5cm 3mm は 何mm？', '53mm']]
  .forEach(function (v) { if (Z.of(X(v[0], v[1]))) ng('出してはいけない', v[0] + ' ' + JSON.stringify(Z.of(X(v[0], v[1])).zu)); });
// 言葉から式を当てない：レビューで まちがった式・ちがう絵を教えてしまった文。材料なしでも、答えと たまたま合う材料が付いても、出さない（3つ目が材料）
[['みかんが 6こずつ 入った ふくろが 3つ。半分 食べた のこりは 何こですか。', '9こ', '6+3'], ['おり紙 12まいの 半分を 使い、3まい もらいました。のこりは 何まいですか。', '9まい', '12-3'], ['おり紙が 12まい。ふたりに 3まいずつ あげました。のこりは 何まいですか。', '6まい', '12-3'], ['100mの リレーを します。1チームに 4人 います。同じ 長さを 走ると、それぞれ 何m 走りますか。', '25m', '100/4'], ['24人の 子どもが います。4人で 一つの 班を 作ると、何班 できますか。', '6班', '24/4'], ['色紙 24まいを 4人の グループで 同じ 数に 分けます。ひとり分は、何まいですか。', '6まい', '24/4'], ['あめ 18こに 12こ 足し、6こずつ ふくろに 入れます。何ふくろ できますか。', '5ふくろ', '18+12;@1/6'], ['あめが 12こ あります。1人 3こで、9こ くばりました。のこりは 何こですか。', '3こ', '12-9'], ['1ダースの えんぴつと、5本の ペンが あります。ぜんぶで 何本ですか。', '17本', '12+5'], ['赤い 花が 12本 あります。白い 花は 赤より 4本 少なく、黄色い 花は 白と 同じ 数です。白と 黄色を 合わせて 何本ですか。', '16本', '12+4']]
  .forEach(function (v) { if (Z.of(X(v[0], v[1])) || Z.of(X(v[0], v[1], v[2]))) ng('言葉から式を当てない', v[0]); });
[['赤が 12本、白が 5本 残りました。残りは 赤が なん本 多いですか。', '7本'], ['赤い 花が 12本、白い 花が 5本 のこりました。のこった 花は 赤が 何本 おおかったですか。', '7本'], ['赤い 花が 12本、白い 花が 5本 のこりました。のこった 花の 数は、赤と 白で 何本 はなれて いますか。', '7本'], ['赤が 12本、白が 5本。のこった 花は、白が 何本 すくなければ よいですか。', '7本'], ['赤が 12本、白が 5本 残りました。残りは 白が いくつ 少ないですか。', '7本'], ['赤い 花が 12本、白い 花が 5本 残りました。残りの 数の ちがいは 何本ですか。', '7本'], ['白は 赤より 4本 少ないです。赤は 12本です。あわせて 何本ですか。', '16本'], ['赤が 12本、白が 5本 残りました。残りは ぜんぶで 何本ですか。', '17本'], ['6人が 4人乗りの ボートに 乗ります。全員が 乗るには 何そう いりますか。', '2そう'], ['あめが 12こ あります。2回 3こ たべました。のこりは 何こですか。', '6こ'], ['姉は 12こ、妹は 姉より 3こ 少ないです。あわせて 何こですか。', '21こ'], ['3人の 子と 5この いすが あります。ぜんぶで 何こですか。', '8こ'], ['おり紙が 12まい。3まいずつ くばりました。のこりは 何まいですか。', '9まい'], ['のこりは 何こですか。4こ たべました。12こ ありました。', '8こ']].forEach(function (v) { if (Z.of(X(v[0], v[1]))) ng('はっきり決まらない文', v[0]); });
x = X('赤い 花が 12本、白い 花が 5本 残りました。残りの 数の ちがいは 何本ですか。', '7本', '12-5'); h = Z.of(x); look('重なる言葉', x, 7, h); if (h && (h.zu !== 'hiku' || /へった|とった|のこり/.test(JSON.stringify([h.look, h.say, h.show1])))) ng('重なる言葉', h.zu + h.look + h.say);
x = X('赤が 12本、白が 5本 のこりました。のこった 花は 赤が 何本 おおかったですか。', '7本', '12-5'); h = Z.of(x); if (h && /へった|とった|のこり/.test(JSON.stringify([h.look, h.say, h.show1]))) ng('重なる言葉（材料）', h.look);
look('びき', X('いぬが 5ひき います。6ぴき 来ると、ぜんぶで 何びきですか。', '11ぴき'), 11, Z.of(X('いぬが 5ひき います。6ぴき 来ると、ぜんぶで 何びきですか。', '11ぴき')));
x = X('1こ 120円の りんご 3こと、1こ 80円の みかん 2こを 買います。全部で 何円ですか。', '520円', '120*3;80*2;@1+@2'); h = Z.of(x); look('2つ出して足す', x, 520, h); if (h && !/①と ②の/.test(h.say)) ng('2つ出して足す', h.say);
// 学校の宿題から作った問題：紙に出た式が、絵のヒントに出るなら出さない
// 1つずつ ならべる絵：単位がちがう量は ならべない（赤2m・青15cm が 2ます・15ますになって、長い方が短く見える）
[['えんぴつが 2ダース、ペンが 4本 あります。どちらが 多いですか。', 'えんぴつ', 0], ['赤い テープが 2m、青い テープが 15cm あります。どちらが 長いですか。', '赤い テープ', 0], ['ジュースが 3dL、水が 1L あります。どちらが 多いですか。', '水', 0], ['赤い テープが 7cm、青い テープが 5cm あります。どちらが 長いですか。', '赤い テープ', 1], ['ノートが 7さつ、ペンが 4本 あります。どちらが 多いですか。', 'ノート', 1]].forEach(function (v) { var x = X(v[0], v[1]), h = Z.of(x) || Z.yomu(x), j = JSON.stringify(h || {}); if (!h || (j.indexOf('"mono"') >= 0 || !!(h.show1 && h.show1.m)) !== !!v[2]) ng('単位のちがう量', v[0] + j); });
{ var PF = require('../js/pack.js'), y1 = Z.of(X('1こ 120円の パンを 4こ かって、500円 出しました。おつりは いくらですか。', '20円', '120*4;500-@1')); if (!Z.moreru(y1, [PF.kumi(120, '×', 4)], PF.kumi) || Z.moreru(y1, [PF.kumi(130, '×', 4)], PF.kumi)) ng('宿題の答えを出さない', ''); if (!Z.moreru(Z.of(X('47 × 36 は？', 1692)), [PF.kumi(7, '×', 6)], PF.kumi)) ng('四角の中の式', '');
  var bl = Naoshi.blank({ k: '37-29', q: '37 − 29 は？', a: '8', c: ['8', '9', '18', '7'] }, null, ''); if (!bl || !Z.deru([bl], [PF.kumi(37, '−', 20)], PF.kumi) || Z.deru([bl], [PF.kumi(37, '−', 25)], PF.kumi)) ng('小さい問いの中の宿題の式', JSON.stringify(bl)); if (!Z.deru([{ q: '6 × □ ＝ 42', a: '7', n: '' }], [PF.kumi(6, '×', 7)], PF.kumi)) ng('□をうめた式', '');
  x = X('赤い はこが 3はこ、白い はこが 2はこ あります。どの はこにも みかんが 4こ 入って います。みかんは 全部で 何こですか。', '20こ', '3+2;4*@1'); h = Z.of(x); look('同じ数の はこ', x, 20, h); if (h && (h.show.l[1].p.length !== 5 || h.show.l[1].p[0][1] !== '4')) ng('同じ数の はこ', JSON.stringify(h.show));
  var GK = require('../js/gakkou.js'), gk = GK.kakusu({ red: false, src: ['1こ 120円の パンを 4こ 買いました。'], n: 1, q: [['a', 'b', 'c', 'd', 'e']], zu: ['120*4;500-@1'] }, true); if (gk.zu) ng('宿題の紙の材料は使わない', JSON.stringify(gk.zu)); }
// ④ 材料（zu）つき：文に無い数・つながらない式・答えちがいは使わない
var Q = '1こ 120円の パンを 4こ かって、500円 出しました。おつりは いくらですか。'; look('2回', X(Q, '20円', '120*4;500-@1'), 20, Z.of(X(Q, '20円', '120*4;500-@1')));
['120*4', '120*4;500-@2', '120*4;600-@1', '500-480', '120+4;500-@1', 'alert(1)', '500-@1;120*4', '120*4;500-120', '@1+1', ''].forEach(function (z) { if (Z.of(X(Q, '20円', z))) ng('材料', z); });
// ⑤ 文の全体が形に合う時だけ：つなぐ・分ける
for (a = 1; a <= 24; a++) for (b = 1; b <= 24; b++) [['ジュースが A本、コップが Bこ あります。コップ 1こに 1本ずつ 入れると、' + (a > b ? 'ジュース' : 'コップ') + 'は 何' + (a > b ? '本' : 'こ') + ' あまりますか。', a > b ? '本' : 'こ'], ['いすが Aこ、子どもが B人 います。1人に 1こずつ くばると、' + (a > b ? '子ども' : 'いす') + 'は 何' + (a > b ? '人' : 'こ') + ' たりませんか。', a > b ? '人' : 'こ']].forEach(function (f) {
  x = X(f[0].replace('A', a).replace('B', b), Math.abs(a - b) + f[1]); h = Z.of(x); if (a === b || Math.max(a, b) > 20) { if (h && h.zu === 'kumi') ng('つなぐ：出さない数', x.q); return; } look('つなぐ', x, Math.abs(a - b), h); if (h && (h.zu !== 'kumi' || h.show1.l[0][0] !== a || h.show1.l[1][0] !== b)) ng('つなぐ', x.q + JSON.stringify(h.show1)); if (h && !h.steps[0].a.replace(/ /g, '').match('^' + Math.max(a, b) + '−' + Math.min(a, b) + '$')) ng('つなぐ式', h.steps[0].a);
});
for (a = 2; a < 400; a += 3) for (b = 1; b < a; b += 7) [['兄と 弟で 石を Aこ あつめました。兄は Bこです。弟は なんこですか。'], ['兄と 弟で 石を Aこ ひろいました。そのうち Bこは 弟の 分です。兄の 分は 何こですか。']].forEach(function (f) { x = X(f[0].replace('A', a).replace('B', b), a - b + 'こ'); h = Z.of(x); look('分ける', x, a - b, h); if (h) same('分ける', h, a, '-', b); });
[['ペンが 5本、紙が 8まい あります。1本に 2まいずつ くばると、紙は 何まい あまりますか。', '3まい'], ['ペンが 5本、紙が 8まい あります。1本に 1まいずつ くばると、ペンは 何本 あまりますか。', '3本'], ['ペンが 5本、紙が 8まい あります。1人に 1まいずつ くばると、紙は 何まい あまりますか。', '3まい'], ['ペンが 5本、紙が 8まい あります。1本に 1まいずつ くばると、紙は 何まい いりますか。', '3まい'], ['赤い ペンが 5本、紙が 8まい、のりが 2こ あります。1本に 1まいずつ くばると、紙は 何まい あまりますか。', '3まい'], ['ペンが 5本、紙が 8まい あります。2まい すてました。1本に 1まいずつ くばると、紙は 何まい あまりますか。', '3まい'], ['ペンが 5本、紙が 8まい あります。1本に 1まいずつ くばると、紙は 何まい たりませんか。', '3まい'], ['兄と 弟で 石を 16こ あつめました。兄は 7こです。兄は なんこですか。', '9こ'], ['兄と 弟で 石を 16こずつ あつめました。兄は 7こです。弟は なんこですか。', '9こ'], ['兄と 弟で 石を 16こ あつめました。兄は 7さいです。弟は なんこですか。', '9こ'], ['兄と 弟で 石を 16こ あつめました。姉は 7こです。弟は なんこですか。', '9こ'], ['兄と 弟と 姉で 石を 16こ あつめました。兄は 7こです。弟は なんこですか。', '9こ']].forEach(function (v) { h = Z.of(X(v[0], v[1])); if (h) ng('形に合わない文', v[0] + h.zu); });
x = X('ジュースが 7本、コップが 11こ あります。コップ 1こに 1本ずつ 入れると、コップは 何こ あまりますか。', '4こ', '11-7'); h = Z.of(x); look('材料1回', x, 4, h); if (!h || h.zu !== 'kumi') ng('材料つき', h && h.zu);
// ⑥ 型に合わない問題：式を作らず、文を分けるだけ。答えは見せない
[['3人が 5こ、2人が 4こ もらいます。ぜんぶで 何こですか。', '23こ', '3×5と 2×4を たして 23こ。', '3×5と 2×4を たして □こ。'], ['木が 7本 1れつに あります。木と 木の あいだは いくつですか。', '6こ', '木の数より 1 少ない。', ''], ['□＋○＝10に あてはまる かずの くみは？', '□が3、○が7', '3と7で10。', ''], ['7の つぎの つぎの かずは？', '9', '7、8、9と 数える。', '7、8、□と 数える。'], ['4こ あります。4こ もらい、4こ 食べました。何こ ありますか。', '4こ', '4＋4−4で 4こ。', '']].forEach(function (v) { x = X(v[0], v[1]); x.see = { t: 'how', lines: [v[2]] }; if (Z.of(x)) ng('型あり', v[0]); h = Z.yomu(x); if (!h) return ng('yomu', v[0]); var j = h.show.l[0]; if (v[3] ? j !== v[3] : !/かいてみよう/.test(j)) ng('yomu 考え方', v[0] + j); if (h.show1.w.concat(h.show1.k).join('').replace(/\s/g, '') !== v[0].replace(/\s/g, '')) ng('yomu 文', JSON.stringify(h.show1)); if (!/何|いくつ|□|かずは/.test(h.show1.k)) ng('yomu 聞かれている所', h.show1.k); [h.look, h.say].concat(h.show.l, h.miss('1')).forEach(function (t) { var no = []; if (Ruby.parse) Ruby.parse(t, no); if (no.length) ng('ふりがな', no.join() + t); }); h = Z.yomu(x, true); if (!/かいてみよう/.test(h.show.l[0])) ng('yomu 考え方なし', ''); });
if (Z.yomu(X('「木」の よみは？', 'き')) || Z.yomu({ k: 'a', q: '3この 漢字は？', a: '木', c: ['木', '本'] })) ng('yomu 漢字', '');
{ var PK = require('../js/pack.js'), P = PK.clean({ v: 1, packs: [{ id: 't261230aaaaaa', d: '2026-12-30', g: 3, t: 'おつり', q: [[Q, '20円', '380円', '30円', 'じゅんに 考えよう。'], [Q, '20円', '380円', '30円', 'じゅんに 考えよう。']], zu: ['120*4;500-@1', '<b>'] }] }), mk = P && P[0] && PK.make(P[0], 0, Math.random), m2 = mk && PK.make(P[0], 1, Math.random); if (!mk || (Z.of(mk) || {}).zu !== 'kasane' || m2.zu) ng('まとまりの材料が 問題まで届く', JSON.stringify([mk, m2])); }
if (Z.color('はとが 45わ、すずめが 45わ', { iro: [45, 45] }, function (t) { return t; }).match(/zu[12]/g).join() !== 'zu1,zu2') ng('色', '');
console.log(bad ? 'NG ' + bad : 'OK ' + N + '問'); process.exit(bad ? 1 : 0);
