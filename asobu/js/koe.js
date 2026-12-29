// 声でつなぐバリア：みんなでバトル（kyo.js）の最後の大将が、3回 はるバリア。となりの子と声で話さないと、開き方が分からない（本人 2026-12-29、リビングに全員そろって遊ぶ時のため）
//   ①伝える：弱点の絵は1人の画面だけ、押すボタンは ほかの子の画面だけ　②聞き返す：弱点が石にかくれ、形しか分からない。石をたたくと色が見える　③せーの：全員が同時に押す
// 決まり
//  ・問題のとちゅうで割りこまない。1問終えた子から、バリアの前に集まる。2人そろったら始まり、あとから来た子も入れる。だれを待っているかは書かない
//  ・20秒たっても1人なら、自分の仲間（モンスター）が相手になる。45秒で仲間が助け舟、90秒で必ず開く。話せない日も、1人でも、止まらない
//  ・始まる前に「画面は ひみつ、声で 伝えてね」を絵と声で1回（B.himitsu）。バリアの間も小さい絵で出す。のぞいても何も起きない（本人 12-29）
//  ・正解のボタンは、聞く子みんなの画面にある。後から来た子も同じ
//  ・②で「石をさわった」の知らせより先に押した分は数えない（形が合っていれば「何色？」と案内し、知らせが届いたら、もう1回 押してもらう）
//  ・押しまちがえても、玉がはね返るだけ。だれがまちがえたかは出さない。声は録らない（マイクは使わない）
//  ・役は、戦いごと・バリアごとに入れ替わる。5歳も同じ役（絵と声だけで分かる）
//  ・親の端末は無い：始まりの札（S）は、集まっている中で番号のいちばん小さい端末が出す。開いた数（kyo.js の K.o）は増えるだけなので、知らせが落ちても合う
// Koe.make(X, o)：kyo.js が使う。Koe.Core＝計算だけ（点検は test/koe.js）
(function (root) {
  'use strict';
  var WAIT = 20000, HELP = 45000, END = 90000, KATA = { t: '三角', m: '丸', s: '四角' }, YOMI = { t: 'さんかく', m: 'まる', s: 'しかく' }, IRO = { r: 'あかい', b: 'あおい', y: 'きいろい' }, IRO1 = { r: 'あか', b: 'あお', y: 'きいろ' };
  function rng(h) { var x = parseInt(h, 16) || 1; return function (n) { x = (x * 1103515245 + 12345) & 0x7fffffff; return (x >> 8) % n; }; }
  function mix(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = r(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // 札 S { i: 何枚目(0〜2), n: 出し直した回数, w: いる子, s: 種 } から、役と絵を決める。どの端末でも同じになる。g＝戦いの番号
  function plan(S, g) {
    var r = rng(S.s), k = S.i + 1, w = S.w, all = [], a = (parseInt(g, 16) + S.i) % w.length, P = { k: k, tell: w.length > 1 ? w[a] : '', tg: 'tms'[r(3)] + 'rby'[r(3)] };
    't m s'.split(' ').forEach(function (x) { ['r', 'b', 'y'].forEach(function (c) { if (x + c !== P.tg) all.push(x + c); }); });
    var twin = all.filter(function (x) { return x[0] === P.tg[0]; }), rest = all.filter(function (x) { return x[0] !== P.tg[0]; });
    // その子の画面に出すボタン4つ。弱点のボタンは、聞く子みんなにある（3人の時に「無い子」がいると、何を押してもはね返る事になるため）。②では、同じ形の色ちがいを必ずまぜる
    P.ops = function (id) { var q = rng(S.s.slice(0, 4) + (id || '0').slice(-2)), e = mix(rest, q); if (k === 2) return mix([P.tg].concat(mix(twin, q)[0], e.slice(0, 2)), q); return mix([P.tg].concat(mix(all, q).slice(0, 3)), q); };
    return P;
  }
  // 札の新しさ：先の札ほど、同じなら回数が多いほど、同じなら種の字の小さい方
  function newer(a, b) { return !b || a.i > b.i || a.i === b.i && (a.n > b.n || a.n === b.n && a.s < b.s); }
  function good(S, ids) { return !!S && (S.i === 0 || S.i === 1 || S.i === 2) && S.n > 0 && S.n < 1000 && S.n % 1 === 0 && /^[0-9a-f]{6}$/.test(S.s) && Array.isArray(S.w) && S.w.length > 0 && S.w.length <= 4 && S.w.every(function (v, j) { return ids.indexOf(v) >= 0 && S.w.indexOf(v) === j; }); }
  // 札を出し直すか。l＝いま集まっている子（小さい順）、ms＝自分が来てからの時間、lone＝ほかにだれもいない戦い
  function deal(S, i, l, ms, lone) {
    if (!l.length) return false; if (!S || S.i !== i) return l.length > 1 || lone || ms > WAIT;
    if (S.w.some(function (v) { return l.indexOf(v) < 0; })) return l.length > 1 || lone || ms > WAIT;   // 役の子が いなくなった
    return l.length > S.w.length && (S.w.length === 1 || i === 2);   // 1人で始めた所へ だれか来た・③は全員で押す
  }
  var Core = { plan: plan, newer: newer, good: good, deal: deal, WAIT: WAIT, END: END }; if (typeof module !== 'undefined') { module.exports = Core; return; }

  var T = root.Clock, ORB = ['hi', 'mi', 'li'], RING = 7;
  // o：{ K, g, id, ids(), arena(), foe(), cmd(), me()＝自分の番号, unit(番号)→[x, y], pal＝仲間の絵, direct(番号), tell(), settle(), dead(), hex(), base(), face(番号)＝{hero, pal, flip, c, mark, name}, call([番号])＝その子を はねさせる }
  function make(X, o) {
    var K = o.K, R = {}, S = null, here = 0, inAt = 0, sAt = 0, pend = 0, late = 0, who = '', hopAt = 0, told = 0, see = 0, tap = [0, 0], hot = {}, seq = 0, ring = null, busy = false, B = {}, done = null, hinted = 0, shut = false, slow = 1, V = X.V, last = '';
    function src(k) { return 'img/koe/' + k + '.webp' + V; }
    X.load('tr tb ty mr mb my sr sb sy tg mg sg hi mi li ng ok'.split(' ').map(src));
    function say(t, hard) { last = t; if (root.Yomi && (Yomi.auto || hard)) Yomi.say(t); }
    function ready() { return o.ids().filter(function (id) { return !K.off[id] && (id === o.id ? here === K.o + 1 : R[id] && R[id].r === K.o + 1); }).sort(); }
    // 教える相手。まだ問題の子も入れる（来た子だけを出すと、だれを待っているかが分かってしまう）
    function others() { return o.ids().filter(function (id) { return id !== o.id && !K.off[id]; }); }
    function lone() { return o.ids().filter(function (id) { return !K.off[id]; }).length < 2; }

    // ---- 大将のまわりを回る玉 ----
    function orbs() {
      if (ring || o.dead() || !o.foe()) return; var a = o.arena(), l = []; for (var i = 0; i < RING; i++) { var e = document.createElement('i'); e.className = 'koe-o'; e.style.backgroundImage = 'url(' + src(ORB[K.o]) + ')'; a.appendChild(e); l.push(e); }
      var me = ring = { i: K.o, l: l, out: 0 }, t0 = 0, f0 = 0; root.Sound.play('charge');
      (function go(n) {
        if (o.dead() || me.gone) return; var E = o.foe(); if (E && n - f0 > 30) {
          f0 = n; t0 = T.still ? 0 : n; var w = E.offsetWidth, x = E.offsetLeft + w / 2, y = E.offsetTop + w * 0.6, z = Math.min(w * 0.3, 110), p = me.out ? Math.min(1, (n - me.out) / 700) : 0;
          l.forEach(function (e, j) { var r = j / RING * 6.283 + t0 / 2100, s = Math.sin(r), q = 1 + p * 1.6; e.style.width = e.style.height = z + 'px'; e.style.transform = 'translate3d(' + (x + w * 0.52 * Math.cos(r) * q - z / 2) + 'px,' + (y + w * 0.24 * s * q - p * w * 0.5 - z / 2) + 'px,0) scale(' + (0.86 + s * 0.2) + ')'; e.style.zIndex = s > 0 ? 6 : 2; e.style.opacity = 1 - p; e.style.backgroundPosition = ((j * 5 + (t0 / 90 | 0)) % 12) / 11 * 100 + '% 0'; });
          if (p >= 1) { me.gone = 1; l.forEach(function (e) { e.remove(); }); return; }
        } requestAnimationFrame(go);
      })(performance.now());
    }
    // 開いた：玉が飛びちる
    function burst() { if (!ring) return; ring.out = performance.now(); ring = null; if (o.dead()) return; big('バリアが あいた！'); if (here) { root.Sound.play('win'); say('バリアが あいた！'); } }   // 問題を聞いている子には、声をかぶせない
    function big(t) { var g = document.createElement('div'); g.className = 'hgo ky-m'; g.innerHTML = '<b>' + t + '</b>'; o.arena().appendChild(g); T.anim(g, [{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'scale(1)', offset: 0.2 }, { opacity: 1, transform: 'scale(1)', offset: 0.8 }, { opacity: 0 }], 1300, { fill: 'forwards', keep: true }).then(function () { g.remove(); }); }

    // ---- 端末どうし ----
    function open(by) { if (K.o !== (S ? S.i : K.o) && by !== 'end') return; var n = S ? S.w.length : 1; if (!K.open(here - 1, true)) return; if (X.koe) X.koe(n, by || ''); o.tell(); B.sync(); o.settle(); }
    B.pack = function () { return { r: here, s: S, v: see, p: [tap[0], tap[1], hot[o.id] ? Date.now() - hot[o.id] : 0] }; };
    B.hear = function (id, m) {
      if (!m || typeof m !== 'object') return; var q = R[id] || (R[id] = { r: 0, v: 0, p: 0 }), p = Array.isArray(m.p) ? m.p : [0, 0]; q.r = m.r | 0; q.v = m.v | 0;
            if (good(m.s, o.ids()) && m.s.i === K.o && newer(m.s, S)) take({ i: m.s.i, n: m.s.n, w: m.s.w.slice(), s: m.s.s });
      if (S && q.v === key() && B.P.tell === id && !B.seen) {   // 石をさわった。この知らせより先に押した分は数えない（当てずっぽうと見分けられないため）。押していた子には、もう1回 選んでもらう
        B.seen = 1; if (here && pend === key()) { if (busy) late = 1; else again(); }   // 玉が飛んでいる間なら、もどってから言う
      }
      if (S && p[0] === key() && p[1] > 0 && p[1] > q.p) { q.p = p[1]; hot[id] = Date.now() - Math.max(0, Math.min(60000, p[2] | 0)); together(); }   // ③を押した
    };
    B.left = function (id) { if (R[id]) R[id].r = 0; };
    function key() { return S ? (S.i + 1) * 0x1000000 + parseInt(S.s, 16) : 0; }
    function take(s) { S = s; B.P = plan(S, o.g); B.seen = 0; see = 0; pend = late = 0; told = 0; hot = {}; tap = [0, tap[1]]; sAt = Date.now(); hinted = 0; if (here) draw(); }
    // ③：全員の「押した」が、短い間にそろったか。中継だけの時は遅れて届くので、長めに見る
    function span() { var far = S && S.w.some(function (id) { return id !== o.id && !o.direct(id); }); return (far ? 5000 : 2000) * (hinted ? 2 : 1); }
    function together() { if (!S || S.i !== 2 || K.o !== 2) return; var t = S.w.map(function (id) { return hot[id] || 0; }); if (t.every(Boolean) && Math.max.apply(null, t) - Math.min.apply(null, t) <= span()) shoot(true).then(function () { open('w'); }); }
    var coolT = 0;
    B.tick = function () {
      if (o.dead()) return; if (here && here <= K.o) return B.sync();   // どの道で「開いた」を知っても、必ず先へ進む
      if (!here || shut) return; var l = ready(), ms = Date.now() - inAt;
      if (l[0] === o.id && deal(S, K.o, l, ms, lone())) { take({ i: K.o, n: (S && S.i === K.o ? S.n : 0) + 1, w: l, s: o.hex() }); o.tell(); }
      if (S && S.i === K.o && !hinted && Date.now() - sAt > HELP * slow) { hinted = 1; draw(); }
      if (S && S.i === K.o && S.w.length > 1 && S.i < 2 && B.P.tell === o.id && others().join() !== who) draw();   // いる子が ふえた・へった
      if (S && S.i === 1 && B.P.tell === o.id && see !== key() && !told && Date.now() - sAt > 10000) { told = 1; var st = o.cmd().querySelector('.koe-e'); if (st) st.classList.add('yure'); say(yobi(others()) + 'に、いろを きかれたら、いしを さわってね。'); }
      if (who && Date.now() - hopAt > 4000) { hopAt = Date.now(); o.call(who.split(',')); }   // 相手は、戦いの絵の中でも ときどき はねる
      if (ms > END * slow) { slow = 0.4; return open('end'); }   // 話せない日も、必ず進む。1回こうなったら、次からは早めに助ける
      if (S && S.i === 2 && hot[o.id] && Date.now() - hot[o.id] > span() + 300 && K.o === 2) { hot = {}; tap[0] = 0; root.Sound.play('tap'); draw(); if (S.w.length > 1) { note('もう1回、声を そろえよう！'); say('もういっかい、せーので おそう！'); } }
    };
    // 画面と数を合わせる。バリアが要る時は玉を出し、開いていたら飛ばす
    B.sync = function () { if (o.dead()) return; if (ring && ring.i < K.o) { burst(); } if (done && here && here <= K.o) { here = 0; var f = done; done = null; f(); } if (!ring && K.up() && o.foe() && o.boss()) orbs(); };

    // ---- 自分の画面 ----
    // 1問終えた子が来る所。開くまで返らない
    B.gate = function () { var cs = o.cmd().style; cs.minHeight = cs.maxHeight = '';   // 前の問題が広げた枠を、もとにもどす（戦いの絵が小さいままになる）
      here = K.o + 1; inAt = Date.now(); if (S && S.i !== K.o) S = null; else if (S && S.w.indexOf(o.id) < 0 && ready().length < 2) S = null; B.sync(); draw(); o.tell(); return new Promise(function (k) { done = k; }); };
    B.close = function () { shut = true; here = 0; if (done) { var f = done; done = null; f(); } };
    function pal(t) { return '<img class="koe-p" src="' + o.pal + '" alt=""><span class="koe-t">' + t + '</span>'; }
    // だれが だれに：相手の主人公と仲間の絵を、その子の色のわくで見せる（本人 12-29）。戦いの絵の中でも、その子が はねる
    function you(l) { return '<div class="koe-w">' + l.map(function (id) { var f = o.face(id); return '<i style="--c:' + f.c + '"><img src="' + f.hero + '" alt=""><img class="koe-w2' + (f.flip ? ' fl' : '') + '" src="' + f.pal + '" alt=""></i>'; }).join('') + '</div>'; }
    // 声での呼び方。同じ仲間を連れた子が2人いる時は、わくの色を足す
    function yobi(l) { var IW = ['あかい わくの ', 'あおい わくの ', 'みどりの わくの ', 'むらさきの わくの '], al = o.ids(), nm = al.map(function (id) { return o.face(id).name; }); return l.map(function (id) { var i = al.indexOf(id); return (nm.indexOf(nm[i]) !== nm.lastIndexOf(nm[i]) ? IW[i] : '') + nm[i] + 'の こ'; }).join('と、'); }
    var HI = '<img class="koe-x" src="' + src('ng') + '" alt="画面は ひみつ">';
    // 戦いの前に1回：画面は見せない（×）、声で伝える（○）。さわるか、少し待つと始まる
    B.himitsu = function () {
      var l = o.ids().filter(function (id) { return id !== o.id && !K.off[id]; }); if (!l.length) return Promise.resolve();
      var a = o.face(o.id), b = o.face(l[0]); function two(k) { return '<div class="koe-2"><img src="' + a.hero + '" alt=""><img class="koe-2m" src="' + src(k) + '" alt=""><img class="fl" src="' + b.hero + '" alt=""></div>'; }
      o.cmd().innerHTML = '<div class="koe-hi novb"><div>' + two('ng') + '<b>画面は ひみつ！</b></div><div>' + two('ok') + '<b>声で 伝えよう！</b></div><button data-himitsu="1">わかった！</button></div>'; say('ひみつの さくせんだよ。がめんは、みせないでね。こえで、つたえてね！');
      return new Promise(function (k) { var f = function () { if (k) { var g = k; k = null; g(); } }; o.cmd().querySelector('[data-himitsu]').onclick = function () { root.Sound.play('tap'); f(); }; T.wait(12000).then(f); });
    };
    function ops(id) { return '<div class="koe-k">' + B.P.ops(id).map(function (k) { return '<button data-koe="' + k + '" aria-label="' + IRO[k[1]] + KATA[k[0]] + '"><img src="' + src(k) + '" alt=""></button>'; }).join('') + '</div>'; }
    function note(t) { var e = o.cmd().querySelector('.koe-t'); if (e) e.textContent = t; }
    function draw() {
      if (o.dead() || !here) return; var c = o.cmd(), P = B.P, them = [], mine = o.id, solo = S && S.w.length === 1, h = '', v = '', t, w = '', x = '';
      if (!S || S.i !== K.o || solo && S.w[0] !== mine) { h = pal('バリアだ！<small>「バリアだよー！」って 呼んでみよう</small>'); v = 'バリアだ！ バリアだよーって、よんでみよう！'; }   // 1人で始めた子の札に、答えが見えないように
      else if (P.k === 3) { h = pal(solo ? 'いくよ、せーの！' : 'みんなで いっしょに 押そう！'); v = solo ? 'いくよ、せーの！' : 'みんなで いっしょに おそう！ だれかが、せーのって いってね。'; x = '<button class="koe-s" data-seno="1"><i style="background-image:url(' + src('li') + ')"></i>せーの！</button>'; }
      else if (P.tell === mine) {
        them = others(); var kumo = P.k === 2 && see !== key(), y = them.length ? yobi(them) + 'に、' : ''; t = (them.length > 1 ? 'この子たちに' : 'この子に') + (kumo ? '、形を 教えて！<small class="koe-i">色を 聞かれたら、石を さわってね</small>' : P.k === 2 ? '、色も 教えて！' : '、声で 教えて！'); v = kumo ? y + 'かたちを、こえで おしえてね！' : P.k === 2 ? y + 'いろも、こえで おしえてね！' : y + 'この えを、こえで おしえてね！';
        h = '<span class="koe-t">' + t + '</span>' + HI; w = you(them); x = '<button class="koe-e' + (kumo ? ' ishi' + (told ? ' yure' : '') : '') + '"' + (kumo ? ' data-ishi="1" aria-label="石を さわる"' : ' disabled aria-label="弱点の絵"') + '><img src="' + src(kumo ? P.tg[0] + 'g' : P.tg) + '" alt=""></button>';
      } else {
        var full = IRO[P.tg[1]] + YOMI[P.tg[0]], kiku = P.k === 2 && solo && !see && !hinted;
        if (solo || hinted) { t = kiku ? '「' + YOMI[P.tg[0]] + 'だよ！」' : '「' + full + 'を おして！」'; v = kiku ? YOMI[P.tg[0]] + 'だよ！ いろは、きいろい ボタンで きいてね。' : full + 'を おしてね！'; h = pal(t) + (kiku ? '<button class="koe-q" data-nani="1">何色？</button>' : ''); }
        else { them = [P.tell]; h = '<span class="koe-t">この子に 聞こう！<small>「どれを 押すの？」</small></span>' + HI; w = you(them); v = yobi(them) + 'に、どれを おすのか、きいてみてね！'; }
        x = ops(mine);
      }
      who = them.join(); hopAt = Date.now(); h = w + '<div class="koe-h">' + h + '</div>' + x;
      c.innerHTML = '<div class="koe novb' + (w ? ' ai' : '') + '">' + h + '</div>'; o.call(them); if (v) say(v); var hd = c.querySelector('.koe-h'); if (root.Yomi && Yomi.ok && Yomi.ok()) { var b = document.createElement('button'); b.className = 'koe-v'; b.textContent = '🔊'; b.setAttribute('aria-label', 'もう1回 聞く'); hd.appendChild(b); b.onclick = function () { say(last, 1); }; }
      c.querySelectorAll('[data-koe]').forEach(function (b) { b.onclick = function () { press(b.dataset.koe); }; });
      var i = c.querySelector('[data-ishi]'); if (i) i.onclick = function () { see = key(); root.Sound.play('hit'); draw(); o.tell(); };
      var q = c.querySelector('[data-nani]'); if (q) q.onclick = function () { see = key(); draw(); };
      var s = c.querySelector('[data-seno]'); if (s) s.onpointerdown = s.onclick = function () { if (hot[o.id] || busy) return; hot[o.id] = Date.now(); tap = [key(), Math.max(tap[1] + 1, Date.now() % 1e9)]; s.classList.add('on'); root.Sound.play('tap'); o.tell(); together(); };
    }
    // 玉を1つ撃つ。合わない時は、はね返る
    function shoot(ok) {
      var a = o.arena(), E = o.foe(); if (busy || !E) return Promise.resolve(); busy = true; var u = o.unit(), z = Math.min(E.offsetWidth * 0.34, 90), x = E.offsetLeft + E.offsetWidth * (ok ? 0.5 : 0.06), y = E.offsetTop + E.offsetHeight * 0.5, e = document.createElement('i'); e.className = 'koe-o'; e.style.cssText = 'z-index:9;width:' + z + 'px;height:' + z + 'px;background-image:url(' + src('li') + ')'; a.appendChild(e); root.Sound.play('put');
      function p(px, py) { return 'translate(' + (px - z / 2) + 'px,' + (py - z / 2) + 'px)'; } var k = [{ transform: p(u[0], u[1]) }, { transform: p((u[0] + x) / 2, Math.min(u[1], y) - 40) }, { transform: p(x, y) }];
      return T.anim(e, k, 460, { keep: true }).then(function () { if (ok || o.dead()) return; root.Sound.play('hit'); return T.anim(e, [{ transform: p(x, y), opacity: 1 }, { transform: p(x * 0.7, y - 70), opacity: 1 }, { transform: p(x * 0.45, y + 60), opacity: 0 }], 520, { keep: true }); }).then(function () { e.remove(); busy = false; });
    }
    function again() { note('色を 聞いて、もう1回 押そう！'); say(yobi([B.P.tell]) + 'に、いろを きいて、もういっかい おしてね！'); }
    function press(k) {
      if (busy || !S || K.o !== S.i || !here) return; var P = B.P, id = key(), solo = S.w.length === 1, known = P.k !== 2 || hinted || (solo ? see === id : B.seen), ok = k === P.tg && known; if (solo && S.w[0] !== o.id) return; var iro = !known && k[0] === P.tg[0];
      if (iro) { pend = id; root.Sound.play('tap'); note('この子に、「何色？」と 聞こう！'); if (!solo) o.call([P.tell]); return say((solo ? '' : yobi([P.tell]) + 'に、') + 'なにいろか、きいてみよう！'); }   // 形は合っている。玉は撃たない（はね返ると、色がちがうと思ってしまう）
      shoot(ok).then(function () { if (o.dead() || key() !== id || !here) return; if (ok) return open('w'); if (late) { late = 0; return again(); } note(solo ? 'もう1回 やってみよう！' : 'この子に、もう1回 聞こう！'); if (!solo) o.call([P.tell]); say(solo ? 'もういっかい やってみよう！' : yobi([P.tell]) + 'に、もういっかい きいてみよう！'); });
    }
    return B;
  }
  root.Koe = { make: make, Core: Core };
})(typeof window === 'undefined' ? globalThis : window);
