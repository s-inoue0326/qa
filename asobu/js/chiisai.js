// 小さい子の入口（3・4さい）と、5・6さい の冒険に出る1問。字を読めなくても、絵と声で遊べる。1回3問、時間の制限なし、まちがいで減る物なし。
// 問題を作る所（make・next）は画面を使わないので、test/chiisai.js から直接確かめられる
(function (root) {
  'use strict';
  var N = 3, KINDS = ['kazu', 'onaji', 'kotoba'];
  var NUM = ['', 'いち', 'に', 'さん', 'し', 'ご', 'ろく', 'しち', 'はち', 'きゅう', 'じゅう'];
  var THING = ['🍎', '🍓', '🐟', '🚗', '⭐', '🐤', '🍙', '🌷'];
  var SHAPE = ['✈️', '🐘', '🍌', '🚲', '☂️', '🔑', '🐟', '🦋', '✂️', '🐇'];     // 影にしても形で分かる物だけ
  var WORD = [['🍎', 'りんご'], ['🍌', 'ばなな'], ['🐶', 'いぬ'], ['🐱', 'ねこ'], ['🚗', 'くるま'], ['🐟', 'さかな'], ['🌷', 'はな'], ['👟', 'くつ'], ['🐘', 'ぞう'], ['🍙', 'おにぎり'], ['🥚', 'たまご'], ['☂️', 'かさ'], ['🚃', 'でんしゃ'], ['🐰', 'うさぎ'], ['🐸', 'かえる'], ['🍓', 'いちご']];
  var USE = [['あめの ひに つかうのは どれ？', '☂️', ['🍎', '🚗']], ['はを みがく ときに つかうのは どれ？', '🪥', ['👟', '⚽']], ['そとに でる とき、あしに はくのは どれ？', '👟', ['🎩', '🥄']], ['そらを とぶのは どれ？', '✈️', ['🚗', '🚃']], ['たべられるのは どれ？', '🍙', ['✂️', '👟']], ['かみを きる ときに つかうのは どれ？', '✂️', ['🥄', '🔑']], ['みずの なかで およぐのは どれ？', '🐟', ['🚗', '🌷']], ['よるに、そらに みえるのは どれ？', '🌙', ['🌷', '🍎']]];
  var LV = { kazu: 5, onaji: 4, kotoba: 4 };           // それぞれの段の数
  function mix(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function int(a, b, r) { return a + Math.floor(r() * (b - a + 1)); }
  function dots(n) { var h = ''; for (var i = 0; i < n; i++) h += '<i></i>'; return '<b>' + n + '</b><span class="chd">' + h + '</span>'; }
  function near(n, lo, hi, r) { var l = []; for (var i = lo; i <= hi; i++) if (i !== n && Math.abs(i - n) <= 3) l.push(i); return mix(l, r).slice(0, 2); }
  // 1問。{ say 読む文, show 上に出す絵（並び）, op 選ぶ物 [{ h 絵や字, a 正しいか, say 声 }], n 数える数, sh 影にする }
  function make(kind, lv, rand, was) {
    var x; for (var i = 0; i < 20; i++) { x = one(kind, lv, rand); if (x.key !== was) break; } return x;   // 続けて同じ問題を出さない
  }
  function one(kind, lv, r) {
    var a, b, l, t, w;
    if (kind === 'kazu') {
      if (lv < 3) { a = lv === 0 ? int(1, 3, r) : lv === 1 ? int(2, 5, r) : int(5, 10, r); t = mix(THING, r)[0]; l = [a].concat(near(a, 1, lv === 0 ? 3 : lv === 1 ? 5 : 10, r)); return { key: t + a, say: 'いくつ あるかな？', show: Array(a).fill(t), n: a, op: mix(l, r).map(function (n) { return { h: dots(n), a: n === a, say: NUM[n] }; }) }; }
      a = int(1, lv === 3 ? 4 : 6, r); b = int(1, (lv === 3 ? 5 : 10) - a, r); if (lv === 4 && b > 4) b = 4; t = mix(THING, r); l = [a + b].concat(near(a + b, 2, lv === 3 ? 6 : 10, r));
      return { key: a + '+' + b, say: 'あわせて いくつ？', show: Array(a).fill(t[0]).concat(Array(b).fill(t[1])), n: a + b, cut: a, op: mix(l, r).map(function (n) { return { h: dots(n), a: n === a + b, say: NUM[n] }; }) };
    }
    if (kind === 'onaji') {
      l = mix(SHAPE, r);
      if (lv < 2) return { key: l[0], say: lv ? 'この かげは どれ？' : 'おなじのは どれ？', show: [l[0]], sh: lv === 1, op: mix([0, 1, 2], r).map(function (i) { return { h: l[i], a: !i }; }) };
      w = lv === 2 ? [0, 1] : mix([[0, 0, 1], [0, 1, 1], [0, 1, 2]], r)[0]; t = []; for (a = 0; a < w.length * 2 + (lv === 2 ? 1 : w.length - 1); a++) t.push(l[w[a % w.length]]); b = w[a % w.length];   // きまりのある並び
      return { key: t.join(''), say: 'つぎに くるのは どれ？', show: t.concat('？'), op: mix([0, 1, 2], r).map(function (i) { return { h: l[i], a: i === b }; }) };
    }
    if (lv === 1) { w = USE[int(0, USE.length - 1, r)]; return { key: w[0], say: w[0], show: [], op: mix([w[1]].concat(w[2]), r).map(function (h) { return { h: h, a: h === w[1] }; }) }; }
    l = mix(WORD, r); w = l[0]; l = [w].concat(l.slice(1).filter(function (x) { return x[1][0] !== w[1][0]; }).slice(0, 2));
    if (lv === 0) return { key: w[1], say: w[1] + 'は どれ？', show: [], op: mix(l, r).map(function (x) { return { h: x[0], a: x === w, say: x[1] }; }) };
    if (lv === 2) return { key: w[1], say: '「' + w[1][0] + '」で はじまるのは どれ？', show: [w[1][0]], op: mix(l, r).map(function (x) { return { h: x[0], a: x === w, say: x[1] }; }) };
    return { key: w[1], say: 'この えの なまえは どれ？', show: [w[0]], op: mix(l, r).map(function (x) { return { h: '<em>' + x[1] + '</em>', a: x === w, say: x[1] }; }) };
  }
  // 次の段。3問とも1回目で合えば上へ、1問以下なら下へ
  function next(kind, lv, ok) { return Math.max(0, Math.min(LV[kind] - 1, lv + (ok === N ? 1 : ok < 2 ? -1 : 0))); }
  function start(age) { var v = age >= 5 ? 1 : 0; return adv({ age: age, lv: { kazu: v, onaji: v, kotoba: v }, n: 0 }); }
  // 5・6さい は、上の子と同じ冒険で遊ぶ（adv）。戦いの問題だけを、ここの1問にする。数は「あわせて いくつ」（たし算の手前）の段へは進めない
  var TOP = { kazu: 2 };
  function adv(S) { if (S.age >= 5 && !S.adv) { S.adv = 1; S.lv.kazu = Math.min(TOP.kazu, S.lv.kazu); } return S; }
  function max(S, kind) { return S.adv && TOP[kind] != null ? TOP[kind] : LV[kind] - 1; }
  function step(S, kind, ok) { var v = next(kind, S.lv[kind], ok); S.lv[kind] = S.adv && TOP[kind] != null ? Math.min(TOP[kind], v) : v; }

  // 終わったあとの、家でできる遊び（画面の外へつなげる）
  var HOME = { kazu: ['おさらを いっしょに かぞえてみよう', 'くつを いっしょに かぞえてみよう', 'かいだんを かぞえながら のぼってみよう'], onaji: ['おなじ いろの ものを さがしてみよう', 'くつしたの おなじ ペアを さがそう', 'まるい ものを さがしてみよう'], kotoba: ['すきな えほんを いっしょに よもう', 'いえに ある ものの なまえを いいあおう', 'きょう たのしかった ことを はなそう'] };

  // 1問の見た目（問い・絵・選ぶ物）
  function face(x) { return '<div class="chq">' + x.say + '</div><div class="chs' + (x.sh ? ' sh' : '') + (x.n > 5 || x.show.length > 5 ? ' mn' : '') + '">' + x.show.map(function (h, k) { return '<span' + (x.cut === k ? ' class="ct"' : '') + '>' + h + '</span>'; }).join('') + '</div><div class="cho">' + x.op.map(function (p, k) { return '<button data-k="' + k + '">' + p.h + '</button>'; }).join('') + '</div>'; }
  // 答えるまで。1回目で合えば true、直して合えば false、やめたら null。o＝{ say(文), sound(名), wait(ミリ秒)＝やめたら負の数, quit＝やめたら負の数になる約束 }
  async function solve(box, x, o) {
    var B = [].slice.call(box.querySelectorAll('.cho button')), Q = box.querySelector('.chq'), first = true; async function off(ms) { return await o.wait(ms) < 0 || !box.isConnected; }
    while (true) {
      var k = await Promise.race([o.quit, new Promise(function (ok) { B.forEach(function (b, n) { b.onclick = function () { ok(n); }; }); })]); if (k < 0 || !box.isConnected) return null; B.forEach(function (b) { b.onclick = null; });
      if (x.op[k].a) { o.sound('get'); B[k].classList.add('ok'); Q.textContent = 'できた！'; o.say((x.op[k].say ? x.op[k].say + '。' : '') + 'できた！'); if (await off(1500)) return null; return first; }
      first = false; B[k].disabled = true;
      if (x.n) {                                 // 数の問題は、いっしょに1つずつ数えてから、もう一度選ぶ
        Q.textContent = 'いっしょに かぞえよう'; o.say('いっしょに かぞえよう'); if (await off(1500)) return null;
        var S = box.querySelectorAll('.chs span'); for (var c = 0; c < S.length; c++) { S[c].classList.add('ck'); S[c].dataset.c = c + 1; o.say(NUM[c + 1]); if (await off(650)) return null; }
        Q.textContent = x.say;
      } else { Q.textContent = 'もう いちど、みてみよう'; o.say('もう いちど、みてみよう'); if (await off(1200)) return null; Q.textContent = x.say; o.say(x.say); }
    }
  }

  // o＝{ box, kind, lv, speak 声を出す, still, sound(名), pet 終わりの絵 }。3問終わったら { ok 1回目で合った数 }、途中でやめたら null
  async function play(o) {
    var box = o.box, stop, quit = new Promise(function (ok) { stop = function () { root.Yomi.stop(); ok(-1); }; }), good = 0, was = '', wait = function (ms) { return Promise.race([quit, new Promise(function (ok) { setTimeout(ok, ms); })]); };
    var say = function (t) { if (o.speak) root.Yomi.say(t); };
    for (var i = 0; i < N; i++) {
      var x = root.Chiisai.make(o.kind, o.lv, Math.random, was); was = x.key;
      box.innerHTML = '<div class="cht"><button id="bk" class="bkb"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4 3 12l8 8v-5h10V9H11z"/></svg>もどる</button><span class="chp" aria-label="' + N + '問のうち' + (i + 1) + '問目">' + [0, 1, 2].map(function (k) { return '<i class="' + (k < i ? 'dn' : k === i ? 'on' : '') + '"></i>'; }).join('') + '</span>' + (o.speak ? '<button id="vo" aria-label="もう一度読む">🔊</button>' : '<span class="chn"></span>') + '</div>' + face(x);
      box.querySelector('#bk').addEventListener('click', function () { o.sound('tap'); stop(); }); if (o.speak) box.querySelector('#vo').addEventListener('click', function () { say(x.say); }); say(x.say);
      var hit = await solve(box, x, { say: say, sound: o.sound, wait: wait, quit: quit }); if (hit === null) return null; if (o.each) o.each(x, hit); if (hit) good++;
    }
    var h = HOME[o.kind][Math.floor(Math.random() * 3)]; o.sound('win');
    box.innerHTML = '<div class="che"><div class="chq">おしまい！ よく できました</div><img src="' + o.pet + '" alt=""><div class="chh"><span>おうちの ひとと</span>' + h + '</div><button class="go" id="ok">つぎへ</button></div>'; say('おしまい！よくできました。' + h);
    await new Promise(function (ok) { box.querySelector('#ok').addEventListener('click', function () { o.sound('tap'); ok(); }); }); return { ok: good };
  }
  root.Chiisai = { N: N, KINDS: KINDS, LV: LV, make: make, next: next, start: start, adv: adv, step: step, max: max, face: face, solve: solve, play: play };
})(typeof window === 'undefined' ? module.exports : window);
