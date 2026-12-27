// はかって キッチンの決まり（注文の作り方と 合っているか）。画面を知らない。数字と文は ここだけで変える
(function (root) {
  'use strict';
  //  1つの注文＝{ t: 場所（pour 入れる／weigh のせる／bake 焼く／cut 切る）, say 注文の文, goal, tools: [[ボタンの文字, 足す数]…], max, hint, full 答えの文 }
  var STEP = ['pour', 'weigh', 'bake', 'cut'], CAKES = 3;
  // 面（お店）：注文の言葉を おきかえる。長い言葉を 先に
  var MEN = [null, [['牛乳《ぎゅうにゅう》', 'トマトソース'], ['いちご', 'サラミ'], ['チョコの つぶ', 'コーンの つぶ'], ['さとう', 'チーズ'], ['ケーキ', 'ピザ']], [['いちご', 'ブルーベリー'], ['チョコの つぶ', 'ナッツ'], ['ケーキ', 'パンケーキ']], [['いちご', 'マシュマロ'], ['ケーキ', 'クッキー']]];
  function word(s, mi) { (MEN[mi || 0] || []).forEach(function (w) { s = s.split(w[0]).join(w[1]); }); return s; }
  function make(lv, rnd, mi) {
    rnd = rnd || Math.random; function int(a, b) { return a + Math.floor(rnd() * (b - a + 1)); } function pick(l) { return l[Math.floor(rnd() * l.length)]; } var half = rnd() < 0.5, used = {}, low = lv === 'a' || lv === 'k';   // k＝はじめて（5までの数を数えて のせる）
    function LdL(v) { return (v >= 10 ? Math.floor(v / 10) + 'L' : '') + (v % 10 ? v % 10 + 'dL' : ''); }
    function kg(v) { return (v >= 1000 ? Math.floor(v / 1000) + 'kg' : '') + (v % 1000 ? v % 1000 + 'g' : ''); }
    function fun(m) { return m + '分《' + ('2579'.indexOf(m % 10) < 0 ? 'ぷん' : 'ふん') + '》'; }   // 10分は ぷん、5分は ふん
    function hm(m) { m = (m + 720) % 720; var h = Math.floor(m / 60) || 12; return h + '時《じ》' + (m % 60 ? fun(m % 60) : ''); }
    function span(m) { return (m >= 60 ? Math.floor(m / 60) + '時間《じかん》' : '') + (m % 60 ? fun(m % 60) : ''); }
    var DO = {
      pour: {
        k: function () { var v = int(1, 5); return { say: '牛乳《ぎゅうにゅう》を カップ ' + v + 'つ分《ぶん》 入《い》れよう', goal: v, max: 10, big: 0, tools: [['カップ1つ', 1]], hint: '線《せん》を 下《した》から 1つずつ 数《かぞ》えてみよう', full: 'カップ ' + v + 'つ分《ぶん》' }; },
        a: function () { var x = int(1, 6), y = int(2, 9 - x); return { say: '牛乳《ぎゅうにゅう》を カップ ' + x + 'つ分《ぶん》と ' + y + 'つ分《ぶん》 入《い》れよう', goal: x + y, max: 10, big: 0, tools: [['カップ1つ', 1]], hint: x + 'つ分《ぶん》と ' + y + 'つ分《ぶん》を 合《あ》わせると、いくつ分《ぶん》かな', full: x + ' ＋ ' + y + ' ＝ ' + (x + y) }; },
        b: function () { var v = half ? int(11, 19) : pick([int(11, 19), int(4, 9)]), dl = v < 10 || rnd() < 0.6; return { say: '牛乳《ぎゅうにゅう》を ' + (dl ? v + 'dL' : LdL(v)) + ' 入《い》れよう', goal: v, max: 20, big: 10, tools: [['1L', 10], ['1dL', 1]], hint: '1L ＝ 10dL だよ', full: v < 10 ? v + 'dL' : v + 'dL ＝ ' + LdL(v) }; },
        c: function () { var v = int(6, 19), ml = v < 11 || rnd() < 0.6; if (v === 10) v = 12; return { say: '牛乳《ぎゅうにゅう》を ' + (ml ? v * 100 + 'mL' : '1L' + (v - 10) * 100 + 'mL') + ' 入《い》れよう', goal: v, max: 20, big: 10, tools: [['5dL', 5], ['1dL', 1]], hint: '1L ＝ 1000mL、1dL ＝ 100mL だよ', full: v * 100 + 'mL ＝ ' + LdL(v) }; },
        d: function () { var v = pick([int(3, 9), int(11, 19)]); return { say: '牛乳《ぎゅうにゅう》を ' + (v / 10) + 'L 入《い》れよう', goal: v, max: 20, big: 10, tools: [['5dL', 5], ['1dL', 1]], hint: '0.1L ＝ 1dL だよ', full: v / 10 + 'L ＝ ' + LdL(v) }; }
      },
      weigh: {
        k: function () { var v = int(2, 7); return { say: 'いちごを ' + v + 'こ のせよう', goal: v, max: 12, tools: [['1こ', 1]], hint: '1こずつ ゆびさして 数《かぞ》えてみよう', full: 'いちご ' + v + 'こ' }; },
        a: function () { var v = int(1, 4) * 10 + int(1, 6); return { say: 'いちごを ' + v + 'こ のせよう', goal: v, max: 60, tools: [['10こ入《い》り', 10], ['1こ', 1]], hint: v + 'の 中《なか》に、10は いくつ あるかな', full: v + 'は 10が ' + Math.floor(v / 10) + 'こと 1が ' + v % 10 + 'こ' }; },
        b: function () { var h = int(1, 4), z = rnd() < 0.5, t = z ? 0 : int(1, 4), o = z ? int(1, 5) : pick([0, int(1, 4)]), v = h * 100 + t * 10 + o; return { say: 'チョコの つぶを ' + v + 'こ のせよう', goal: v, max: 600, tools: [['100こ入《い》り', 100], ['10こ入《い》り', 10], ['1こ', 1]], hint: v + 'の 中《なか》に、100は いくつ、10は いくつ あるかな', full: v + 'は 100が ' + h + 'こ、10が ' + t + 'こ、1が ' + o + 'こ' }; },
        c: function () { var v = pick([int(6, 19), int(21, 39)]) * 50, g = v > 1000 && rnd() < 0.6; return { say: '粉《こな》を ' + (v > 1000 && !g ? kg(v) : v + 'g') + ' のせよう', goal: v, max: 3000, tools: [['1kg', 1000], ['500g', 500], ['100g', 100], ['50g', 50]], hint: '1kg ＝ 1000g だよ', full: v > 1000 ? v + 'g ＝ ' + kg(v) : v + 'g' }; },
        d: function () { var x = int(12, 48) * 10, y = int(12, 48) * 10; return { say: '粉《こな》' + x + 'gと さとう' + y + 'gを 合《あ》わせた重《おも》さを のせよう', goal: x + y, max: 1500, tools: [['500g', 500], ['100g', 100], ['50g', 50], ['10g', 10]], hint: x + ' ＋ ' + y + ' を 考《かんが》えよう', full: x + 'g ＋ ' + y + 'g ＝ ' + (x + y) + 'g' }; }
      },
      //  now 時計がさす時刻（分）。set＝針を動かして合わせる（1年）。ほかは「何分 焼くか」をタイマーに入れる
      bake: {
        k: function () { var v = int(2, 6); return { easy: true, now: 0, say: 'ケーキを ' + fun(v) + ' 焼《や》こう', goal: v, max: 10, tools: [['1分《ぷん》', 1]], hint: 'オーブンの 数字《すうじ》を 見《み》てみよう', full: fun(v), span: span }; },
        a: function () { var h = int(2, 11), m = rnd() < 0.6 ? 30 : 0; return { set: true, now: 0, say: '時計《とけい》を ' + h + '時《じ》' + (m ? '半《はん》' : '') + 'に 合《あ》わせて 焼《や》こう', goal: h * 60 + m, max: 719, tools: [['1時間《じかん》', 60], ['30分《ぷん》', 30]], hint: m ? '半《はん》は、長《なが》い針《はり》が 6を さすよ' : 'ちょうどの時《とき》は、長《なが》い針《はり》が 12を さすよ', full: h + '時《じ》' + (m ? '半《はん》は、短《みじか》い針《はり》が ' + h + 'と ' + (h + 1) + 'の 間《あいだ》、長《なが》い針《はり》が 6' : 'は、短《みじか》い針《はり》が ' + h + '、長《なが》い針《はり》が 12') }; },
        b: function () { var n = int(1, 11) * 60 + int(0, 3) * 10, v = int(1, 5 - n % 60 / 10) * 10; return timer(n, v, [['10分《ぷん》', 10], ['5分《ふん》', 5]]); },
        c: function () { var a = int(5, 11) * 5, v = 60 - a + int(1, 5) * 5; return timer(int(1, 10) * 60 + a, v, [['10分《ぷん》', 10], ['5分《ふん》', 5]]); },
        d: function () { var a = int(3, 11) * 5, v = 60 + 60 - a + int(1, 4) * 5; if (v % 60 === 0) v += 5; return timer(int(1, 9) * 60 + a, v, [['1時間《じかん》', 60], ['10分《ぷん》', 10], ['5分《ふん》', 5]]); }
      },
      //  n 切る数、m のせる数。pre＝もう切ってある（同じ大きさの分数）。答えは「切る数×100＋のせる数」
      cut: {
        k: function () { var o = part(int(1, 3), 4, ''); o.pre = 4; o.say = 'ケーキを ' + o.m + 'こ お皿《さら》に のせよう'; o.hint = 'お皿《さら》の ケーキを 数《かぞ》えてみよう'; o.full = 'ケーキ ' + o.m + 'こ'; return o; },
        a: function () { var n = pick([2, 4, 3, 4]); return part(1, n, n === 2 ? 'ケーキの 半分《はんぶん》を お皿《さら》に のせよう' : 'ケーキを 同《おな》じ大《おお》きさ ' + n + 'つに 切《き》って、1つ のせよう'); },
        b: function () { var n = pick([2, 3, 4, 4, 8]); return part(1, n); },
        c: function () { var n = pick([3, 4, 5, 6, 8]), m = int(2, n - 1); return part(m, n); },
        d: function () { var p = pick([[1, 2, 6], [1, 2, 8], [1, 3, 6], [2, 3, 6], [1, 4, 8], [3, 4, 8], [2, 3, 9], [1, 3, 9], [3, 5, 10], [2, 5, 10], [1, 2, 10]]), o = part(p[0], p[1]); o.pre = p[2]; o.hint = p[2] + 'こに 切《き》れているよ。' + p[1] + 'つの まとまりに 分《わ》けて 考《かんが》えよう'; o.full = p[0] + '/' + p[1] + ' ＝ ' + p[2] / p[1] * p[0] + '/' + p[2]; return o; }
      }
    };
    function timer(n, v, tools) { var to = n + v, over = n % 60 + v > 60; return { now: n, say: hm(to) + 'に 焼《や》き上《あ》がるように、タイマーを 合《あ》わせよう', goal: v, max: 175, tools: tools, hint: over ? 'まず 次《つぎ》の 「○時《じ》ちょうど」まで 何分《なんぷん》かな' : '時計《とけい》の 長《なが》い針《はり》は、数字《すうじ》1つで 5分《ふん》', full: hm(n) + 'から ' + hm(to) + 'までは ' + span(v), span: span }; }
    function part(m, n, say) { return { m: m, n: n, say: say || 'ケーキの {' + m + '/' + n + '} を お皿《さら》に のせよう', goal: n * 100 + m, half: low && n === 2, hint: !low ? '分数《ぶんすう》の 下《した》の 数字《すうじ》は、同《おな》じ大《おお》きさに 切《き》る数《かず》だよ' : n === 2 ? '残《のこ》りと お皿《さら》が 同《おな》じ大《おお》きさに なるように 分《わ》けよう' : 'まず、切《き》る数《かず》を 注文《ちゅうもん》と 同《おな》じに しよう', full: !low ? m + '/' + n + 'は、' + n + 'つに 切《き》った ' + m + 'つ分《ぶん》' : n === 2 ? '半分《はんぶん》は、2つに 切《き》った 1つ分《ぶん》' : n + 'つに 切《き》った 1つ分《ぶん》' }; }
    var G = { lv: lv, STEP: STEP, CAKES: CAKES, orders: [], span: span };
    for (var c = 0; c < CAKES; c++) STEP.forEach(function (t) { var o, k = 0; do { o = DO[t][lv](); } while (used[t + o.say] && k++ < 40); used[t + o.say] = true; ['say', 'hint', 'full'].forEach(function (k) { o[k] = word(o[k], mi); }); o.t = t; o.cake = c; G.orders.push(o); });
    // 合っていれば 0、少なければ -1、多ければ 1。分数は 同じ大きさなら 切り方がちがってもよい（1年の「○つに 切って」は 切る数も見る）
    G.judge = function (o, v) { if (o.t !== 'cut') return v === o.goal ? 0 : v < o.goal ? -1 : 1; var n = Math.floor(v / 100), m = v % 100; if (low && !o.half && n !== o.n) return n < o.n ? -1 : 1; var d = m * o.n - o.m * n; return d === 0 ? 0 : d < 0 ? -1 : 1; };
    return G;
  }
  root.CookCore = { make: make, word: word, MEN: MEN, STEP: STEP, CAKES: CAKES };
})(typeof window === 'undefined' ? globalThis : window);
