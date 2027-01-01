// 3・4さい と 5・6さい の冒険に出る1問。字を読めなくても、絵と声で遊べる。1回3問、時間の制限なし、まちがいで減る物なし。
// 問題を作る所（make・next）は画面を使わないので、test/chiisai.js から直接確かめられる
(function (root) {
  'use strict';
  var N = 3, KINDS = ['kazu', 'onaji', 'kotoba'];
  var NUM = ['', 'いち', 'に', 'さん', 'し', 'ご', 'ろく', 'しち', 'はち', 'きゅう', 'じゅう'];
  var THING = ['🍎', '🍓', '🐟', '🚗', '⭐', '🐤', '🍙', '🌷'];
  var SHAPE = ['✈️', '🐘', '🍌', '🚲', '☂️', '🔑', '🐟', '🦋', '✂️', '🐇'];     // 影にしても形で分かる物だけ
  var WORD = [['🍎', 'りんご'], ['🍌', 'ばなな'], ['🐶', 'いぬ'], ['🐱', 'ねこ'], ['🚗', 'くるま'], ['🐟', 'さかな'], ['🌷', 'はな'], ['👟', 'くつ'], ['🐘', 'ぞう'], ['🍙', 'おにぎり'], ['🥚', 'たまご'], ['☂️', 'かさ'], ['🚃', 'でんしゃ'], ['🐰', 'うさぎ'], ['🐸', 'かえる'], ['🍓', 'いちご']];
  var USE = [['あめの ひに つかうのは どれ？', '☂️', ['🍎', '🚗', '🪥']], ['はを みがく ときに つかうのは どれ？', '🪥', ['👟', '⚽', '☂️']], ['そとに でる とき、あしに はくのは どれ？', '👟', ['🎩', '🥄', '🍙']], ['そらを とぶのは どれ？', '✈️', ['🚗', '🚃', '🚲']], ['たべられるのは どれ？', '🍙', ['✂️', '👟', '🔑']], ['かみを きる ときに つかうのは どれ？', '✂️', ['🥄', '🔑', '🪥']], ['みずの なかで およぐのは どれ？', '🐟', ['🚗', '🌷', '👟']], ['よるに、そらに みえるのは どれ？', '🌙', ['🌷', '🍎', '🐘']]];
  var LV = { kazu: 5, onaji: 4, kotoba: 4 };           // それぞれの段の数
  function mix(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function int(a, b, r) { return a + Math.floor(r() * (b - a + 1)); }
  function dots(n) { var h = ''; for (var i = 0; i < n; i++) h += '<i></i>'; return '<b>' + n + '</b><span class="chd">' + h + '</span>'; }
  function near(n, lo, hi, r) { var l = []; for (var i = lo; i <= hi; i++) if (i !== n && Math.abs(i - n) <= 3) l.push(i); return mix(l, r).slice(0, 3); }
  // 1問。{ say 読む文, show 上に出す絵（並び）, op 選ぶ物 [{ h 絵や字, a 正しいか, say 声 }], n 数える数, sh 影にする }
  function make(kind, lv, rand, was) {
    var x; for (var i = 0; i < 20; i++) { x = one(kind, lv, rand); if (x.key !== was) break; } return x;   // 続けて同じ問題を出さない
  }
  // 1文字だけの声は聞きまちがえやすい（「た」が「か」に聞こえて、かさを選び続けた。お子さんの報告 2026-12-29）。初めに、答えに出ない言葉を1つ言う（「ぞ」は、よい言葉が無いので付けない）。WORD の頭の文字を足したら、ここにも足す
  var REI = { り: 'りす', ば: 'ばった', い: 'いす', ね: 'ねずみ', く: 'くま', さ: 'さる', は: 'はと', お: 'おばけ', た: 'たこ', か: 'かに', で: 'でんわ', う: 'うし' };
  function one(kind, lv, r) {
    var a, b, l, t, w;
    if (kind === 'kazu') {
      if (lv < 3) { a = lv === 0 ? int(1, 3, r) : lv === 1 ? int(2, 5, r) : int(5, 10, r); t = mix(THING, r)[0]; l = [a].concat(near(a, 1, lv === 0 ? 4 : lv === 1 ? 5 : 10, r)); return { key: t + a, say: 'いくつ あるかな？', show: Array(a).fill(t), n: a, op: mix(l, r).map(function (n) { return { h: dots(n), a: n === a, say: NUM[n] }; }) }; }
      a = int(1, lv === 3 ? 4 : 6, r); b = int(1, (lv === 3 ? 5 : 10) - a, r); if (lv === 4 && b > 4) b = 4; t = mix(THING, r); l = [a + b].concat(near(a + b, 2, lv === 3 ? 6 : 10, r));
      return { key: a + '+' + b, say: 'あわせて いくつ？', show: Array(a).fill(t[0]).concat(Array(b).fill(t[1])), n: a + b, cut: a, op: mix(l, r).map(function (n) { return { h: dots(n), a: n === a + b, say: NUM[n] }; }) };
    }
    if (kind === 'onaji') {
      l = mix(SHAPE, r);
      if (lv < 2) return { key: l[0], say: lv ? 'この かげは どれ？' : 'おなじのは どれ？', show: [l[0]], sh: lv === 1, op: mix([0, 1, 2, 3], r).map(function (i) { return { h: l[i], a: !i }; }) };
      w = lv === 2 ? [0, 1] : mix([[0, 0, 1], [0, 1, 1], [0, 1, 2]], r)[0]; t = []; for (a = 0; a < w.length * 2 + (lv === 2 ? 1 : w.length - 1); a++) t.push(l[w[a % w.length]]); b = w[a % w.length];   // きまりのある並び
      return { key: t.join(''), say: 'つぎに くるのは どれ？', show: t.concat('？'), op: mix([0, 1, 2, 3], r).map(function (i) { return { h: l[i], a: i === b }; }) };
    }
    if (lv === 1) { w = USE[int(0, USE.length - 1, r)]; return { key: w[0], say: w[0], show: [], op: mix([w[1]].concat(w[2]), r).map(function (h) { return { h: h, a: h === w[1] }; }) }; }
    l = mix(WORD, r); w = l[0]; l = [w].concat(l.slice(1).filter(function (x) { return x[1][0] !== w[1][0]; }).slice(0, 3));
    if (lv === 0) return { key: w[1], say: w[1] + 'は どれ？', show: [], op: mix(l, r).map(function (x) { return { h: x[0], a: x === w, say: x[1] }; }) };
    if (lv === 2) return { key: w[1], say: '「' + w[1][0] + '」で はじまるのは どれ？', yo: REI[w[1][0]] ? REI[w[1][0]] + ' の、' + w[1][0] + '。' + REI[w[1][0]] + ' と おなじ「' + w[1][0] + '」で はじまるのは どれ？' : '', show: [w[1][0]], op: mix(l, r).map(function (x) { return { h: x[0], a: x === w, say: x[1] }; }) };
    return { key: w[1], say: 'この えの なまえは どれ？', show: [w[0]], op: mix(l, r).map(function (x) { return { h: '<em>' + x[1] + '</em>', a: x === w, say: x[1] }; }) };
  }
  // 次の段。3問とも1回目で合えば上へ、1問以下なら下へ
  function next(kind, lv, ok) { return Math.max(0, Math.min(LV[kind] - 1, lv + (ok === N ? 1 : ok < 2 ? -1 : 0))); }
  function start(age) { var v = age >= 5 ? 1 : 0; return adv({ age: age, lv: { kazu: v, onaji: v, kotoba: v }, n: 0 }); }
  // 小さい子も、上の子と同じ冒険で遊ぶ（adv）。戦いの問題だけを、ここの1問にする。数は「あわせて いくつ」（たし算の手前）の段へは進めない。ことばは、選ぶ物が字だけの段（絵の名前）へは、だれも進めない（本人 12-29「そもそも文字読めない」）。3・4さい は「り」で始まる物の段へも進めない
  function max(S, kind) { return kind === 'kazu' ? 2 : kind === 'kotoba' ? (S.age < 5 ? 1 : 2) : LV[kind] - 1; }
  function adv(S) { if (!S.adv) { S.adv = 1; S.lv = S.lv || {}; KINDS.forEach(function (k) { S.lv[k] = Math.min(max(S, k), S.lv[k] || 0); }); } return S; }
  function step(S, kind, ok) { S.lv[kind] = Math.min(max(S, kind), next(kind, S.lv[kind], ok)); }

  // 1問の見た目（問い・絵・選ぶ物）
  function face(x) { return '<div class="chq">' + x.say + '</div><div class="chs' + (x.sh ? ' sh' : '') + (x.n > 5 || x.show.length > 5 ? ' mn' : '') + '">' + x.show.map(function (h, k) { return '<span' + (x.cut === k ? ' class="ct"' : '') + '>' + h + '</span>'; }).join('') + '</div><div class="cho">' + x.op.map(function (p, k) { return '<button data-k="' + k + '">' + p.h + '</button>'; }).join('') + '</div>'; }
  // 答えるまで。1回目で合えば true、直して合えば false、やめたら null。o＝{ say(文), sound(名), wait(ミリ秒)＝やめたら負の数, quit＝やめたら負の数になる約束 }
  async function solve(box, x, o) {
    var B = [].slice.call(box.querySelectorAll('.cho button')), Q = box.querySelector('.chq'), first = true; async function off(ms) { return await o.wait(ms) < 0 || !box.isConnected; }
    while (true) {
      var k = await Promise.race([o.quit, new Promise(function (ok) { B.forEach(function (b, n) { b.onclick = function () { ok(n); }; }); })]); if (k < 0 || !box.isConnected) return null; B.forEach(function (b) { b.onclick = null; });
      if (x.op[k].a) { o.sound('get'); B[k].classList.add('ok'); Q.textContent = 'できた！'; o.say((x.op[k].say ? x.op[k].say + '。' : '') + 'できた！'); if (await off(1500)) { if (!box.isConnected) return null; o.left = true; } return first;   /* 合った後の「もどる」でも、正解は残す。left＝記録してから抜ける */ }
      first = false; B[k].disabled = true; if (o.miss) o.miss();
      if (x.n) {                                 // 数の問題は、いっしょに1つずつ数えてから、もう一度選ぶ
        Q.textContent = 'いっしょに かぞえよう'; o.say('いっしょに かぞえよう'); if (await off(1500)) return null;
        var S = box.querySelectorAll('.chs span'); for (var c = 0; c < S.length; c++) { S[c].classList.add('ck'); S[c].dataset.c = c + 1; o.say(NUM[c + 1]); if (await off(650)) return null; }
        Q.textContent = x.say;
      } else { Q.textContent = 'もう いちど、みてみよう'; o.say('もう いちど、みてみよう'); if (await off(1200)) return null; Q.textContent = x.say; o.say(x.yo || x.say); }
    }
  }
  root.Chiisai = { N: N, KINDS: KINDS, LV: LV, make: make, next: next, start: start, adv: adv, step: step, max: max, face: face, solve: solve };
})(typeof window === 'undefined' ? module.exports : window);
