// 道具のお知らせ（本人 2027-01-01「アイテムを買った方がいいよとか、そろそろアイテム使わないとダメージが、とか、ライオンがアナウンスするとか」）
// 太陽神の小さい顔が、短い文と声で「使おう」「買っておこう」と言い、押すボタンが光る。数は rules.json の dougu
// 決まり：
//   ・使える道具を持っている時だけ「使おう」と言う。戦い1回で、同じ種類は1回・全部で2回まで
//   ・続けて no 回 使わなかったら、rest 回の戦いは だまる（あぶない時だけは出す）。1度でも使えば、もとにもどる
//   ・「買おう」は町の中だけ。前のお知らせから gap 分は出さない。回復の薬が few こより少なく、買えるコインがある時だけ
//   ・言い方は3つを順番に替える。むりに買わせる・急がせる言い方はしない（「今だけ」「買わないと負ける」など）
// 記録：s.dg = { i: 言い方の番, no: 続けて使わなかった数, r: だまる戦いの残り, n: 出した数, u: 出して使った数, kd・kk: 町と道で出した日と、種類ごとの回数 }
(function (root) {
  'use strict';
  var D = {
    // [小学生の文, 小さい子の文, 声]。/ は行の切れ目
    SAY: {
      abu: [['あぶない！/回復薬を 使おう', 'あぶない！/くすりを つかおう', 'あぶない！ HPが あと すこし。ひかっている どうぐを おして、くすりを つかおう。'], ['たおれそうだ！/今、薬の出番だ', 'たおれそう！/くすりを つかおう', 'たおれそうだよ！ いま くすりを つかおう。どうぐの ボタンを おしてね。'], ['HPが あと少し！/薬で 回復しよう', 'HPが すこし！/くすりを つかおう', 'HPが もう すこししか ないよ。くすりで かいふく しよう。']],
      hp: [['HPが へってきた/そろそろ 薬を使おう', 'げんきが へったよ/くすりを つかおう', 'HPが へってきたよ。そろそろ くすりを つかおう。'], ['薬は、とっておかず/今 使っていいんだよ', 'くすり つかって/いいんだよ', 'くすりは、いま つかって いいんだよ。ひかっている ボタンを おしてね。'], ['次の攻撃の前に/回復しておこう', 'いまのうちに/げんきに なろう', 'つぎの こうげきの まえに、かいふく しておこう。']],
      mamo: [['大技が 来る！/守りの木の実を 使おう', 'すごいのが くる！/きのみで まもろう', 'おおわざが くるよ！ まもりの きのみで、ダメージを はんぶんに しよう。']],
      mp: [['MPが 少ない/まほうの水を 使おう', 'まほうの ちからが/すくないよ', 'MPが すくないよ。まほうの みずを つかうと、また わざが だせるよ。']],
      chi: [['強い相手だ！/力の木の実を 使おう', 'つよい あいてだ！/きのみを つかおう', 'つよい あいてだ！ ちからの きのみを つかうと、つぎの こうげきが つよくなるよ。']],
      kau0: [['薬が 1つもないよ/道具屋で 買っておこう', 'くすりが ないよ/おみせで かおう', 'くすりが 1つも ないよ。まちの どうぐやさんで、かっておこう。'], ['出かける前に/薬を 用意しよう', 'くすりを かってから/おでかけしよう', 'おでかけの まえに、どうぐやさんで くすりを よういしよう。']],
      kau: [['薬は あと{n}こ/買い足しておこう', 'くすりは あと{n}こ/もっと かっておこう', 'くすりは あと {n}こ。どうぐやさんで、かいたして おこう。'], ['たくさん 持っていくと/安心だよ', 'くすりが いっぱい/あると あんしん', 'くすりを たくさん もっていくと、あんしんだよ。']],
      // 町の仕組み（本人 2027-01-01「街のシステム、宿があったり、回復したり…子供は分かっていないと思うので、都度、ライオンがアナウンス」）。行く所には、地図の上に印が立つ（ui.js の SHIRU）
      yado: [['宿屋さんで 休もう/HPも MPも 満タンになるよ', 'やどやさんで ねよう/げんきに なるよ', 'つかれて いるね。まちの やどやさんで やすむと、HPも MPも まんタンに なるよ。やじるしの ところへ いこう。'], ['休んでから/出かけよう', 'ねてから/おでかけしよう', 'やどやさんで やすんでから、おでかけ しよう。コインが たりない ときは、ただで とまれるよ。']],
      modoru: [['HPか MPが 少ないよ/地図から 町へもどって 休もう', 'つかれたね/ちずから まちへ かえろう', 'つかれて きたね。ひかっている ちずの ボタンから、まちへ かえって やすもう。'], ['町の宿屋さんで/休むと 元気になるよ', 'まちで ねると/げんきに なるよ', 'まちの やどやさんで やすむと、げんきに なるよ。ひかっている ちずの ボタンを おしてね。']],
      buki: [['もっと強い 装備が/買えるよ', 'つよい ぶきや よろいが/かえるよ', 'コインが たまったね。まちの おみせで、もっと つよい ぶきや よろいが かえるよ。やじるしの ところへ いこう。']],
      kab: [['仲間が 助けてくれた！/次は たおれる前に 薬を使おう', 'なかまが たすけてくれた！/くすりも つかってね', 'HPが 0に なったから、なかまが たすけて くれたよ。つぎは、たおれる まえに くすりを つかおう。']],
      kab0: [['仲間が 助けてくれた！/薬が あると もっと安心', 'なかまが たすけてくれた！/くすりを かっておこう', 'HPが 0に なったから、なかまが たすけて くれたよ。まちの どうぐやさんで、くすりを かっておくと あんしんだよ。']],
      aruku: [['HPが 少ないよ/薬を 使おう', 'げんきが すくないよ/くすりを つかおう', 'HPが すくないよ。ひかっている くすりを おして、かいふく しよう。'], ['次の戦いの前に/回復しておこう', 'たたかう まえに/げんきに なろう', 'つぎの たたかいの まえに、くすりで かいふく しておこう。']]
    },
    WHY: { kab: ['pot', 'big'], abu: ['pot', 'big'], hp: ['pot', 'big'], mamo: ['mamori'], mp: ['mizu'], chi: ['chikara'] }
  };
  function rec(s) { return s.dg = s.dg || { i: 0, no: 0, r: 0, n: 0, u: 0 }; }
  function low(B) { return ['hero', 'friend'].reduce(function (n, k) { var u = B[k]; return u && u.hp > 0 ? Math.min(n, u.hp / u.s.hp) : n; }, 1); }
  D.kusuri = function (C, s) { return C.toolN(s, 'pot') + C.toolN(s, 'big'); };
  // 戦いの中：いま知らせる事 { k: 種類, id: すすめる道具 } か null。hard＝ボス・強い相手
  D.ima = function (C, R, s, B, hard) {
    var K = R.dougu, q = rec(s), did = B.dg || [], l = low(B), k, id; if (did.length >= 2) return null;
    function ok(k) { if (did.indexOf(k) >= 0 || k === 'hp' && did.indexOf('abu') >= 0) return ''; var a = D.WHY[k].filter(function (t) { return !C.toolWhy(s, B, t); }); return l < K.abu && a.indexOf('big') >= 0 ? 'big' : a[0] || ''; }
    if ((B.saved || 0) > (B.dgk || 0) && did.indexOf('kab') < 0 && did.indexOf('kab0') < 0) { B.dgk = B.saved; return (id = ok('kab')) ? { k: 'kab', id: id } : D.kusuri(C, s) ? null : { k: 'kab0', id: '' }; }   // 倒れて、仲間に助けられた すぐ後
    if (l < K.abu && (id = ok('abu'))) return { k: 'abu', id: id };
    if (q.r > 0) return null;
    if (l < K.low && (id = ok('hp'))) return { k: 'hp', id: id };
    if (hard && B.next === 'big' && (id = ok('mamo'))) return { k: 'mamo', id: id };
    if (B.hero.s.mp && B.hero.mp / B.hero.s.mp < K.mp && (id = ok('mp'))) return { k: 'mp', id: id };
    if (hard && !B.turn && !(B.tools || []).length && (id = ok('chi'))) return { k: 'chi', id: id };
    return null;
  };
  // 町・歩いている時：いま知らせる事。mati＝町の中か、t＝いまの時刻（ミリ秒）、last＝前に出した時刻
  D.soto = function (C, R, s, mati, t, last, day) {
    var K = R.dougu; if (!s.friend || last && t - last < K.gap * 6e4) return null;
    var q = rec(s), kai = function (k) { return !(q.kd === day && (q.kk || {})[k] >= K.kai); }, tired = C.tired(s);
    if (!mati) { var w = ['hero', s.friend].some(function (k) { return C.hpOf(s, k) < C.maxHp(s, k) * K.low; }) && ['pot', 'big'].some(function (id) { return C.canTool(s, id); }) ? { k: 'aruku' } : null; return w || (tired && kai('modoru') ? { k: 'modoru' } : null); }
    if (tired) return kai('yado') ? { k: 'yado', go: 'inn' } : null;
    var n = D.kusuri(C, s), k = n ? 'kau' : 'kau0'; if (n < K.few && C.toolRoom(s, 'pot') > 0) return kai(k) ? { k: k, n: n, go: 'dougu' } : null;
    return kai('buki') && !(q.kd === day && (q.kk || {}).buki) && ['w', 'a', 'h', 's'].some(function (t) { return C.canBuy(s, C.nextItem(s, t)); }) ? { k: 'buki', go: 'shop' } : null;
  };
  // 文を1つ選んで、番を進める。返す物 { t 文, y 声 }
  D.bun = function (s, w, small) { var q = rec(s), l = D.SAY[w.k], a = l[q.i % l.length], f = function (x) { return x.replace('{n}', w.n); }; q.i = (q.i + 1) % 60; return { t: f(a[small ? 1 : 0]), y: f(a[2]) }; };
  D.kazu = function (s, k, day) { var q = rec(s); if (q.kd !== day) { q.kd = day; q.kk = {}; } q.kk[k] = (q.kk[k] || 0) + 1; };   // 町と道のお知らせを出した。同じ種類は1日 kai 回まで（装備は1回）。道の「薬を使おう」は数えない
  D.dasu = function (s, B, w) { (B.dg = B.dg || []).push(w.k); rec(s).n++; };
  D.tsukau = function (s, B) { var q = rec(s); if ((B.dg || []).length && !B.dgu) { B.dgu = 1; q.u++; } q.no = q.r = 0; };
  // 戦いが終わった時に1回。知らせたのに使わなかった戦いが続いたら、しばらくだまる
  D.owari = function (R, s, B) { var q = rec(s), K = R.dougu; if (B.dgo) return; B.dgo = 1; if ((B.dg || []).length && !B.dgu) { if (++q.no >= K.no) { q.no = 0; q.r = K.rest; } } else if (q.r > 0) q.r--; };
  root.Dougu = D; if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
