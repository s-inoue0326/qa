// 町の店の画面と、コインの払い方の練習（?v=75〜）。品物・値段・数は rules.json、買う計算は core.js。ここは見せ方だけ。
// 払い方（Kai）は画面を使わないので、test/mise.js から直接確かめられる。
//   fuku ふくろを同じ数だけ出す（計算なし、5・6さい）／dasu ちょうどの金がくを、コイン3種類（100・10・1。高い物は 1000 や 10000 から）で出す／tsuri おつりはいくら
// まちがえても、コインも品物もへらない。2回ちがったら、店の人がいっしょに出して買える。
(function (root) {
  'use strict';
  var BACK = '<button id="bk">もどる</button>', Kai = {}, COIN = [10000, 1000, 100, 10, 1];
  function int(a, b, r) { return a + Math.floor(r() * (b - a + 1)); }
  // 今の学習の段から、払い方の段 0〜4 を決める。続けて2回外れたら1つ下、続けて5回合ったら1つ上（s.kau.o。もとの段から上下1つまで）
  Kai.base = function (g, L) {                     // g＝s.hero、L＝rules.learn
    var t = +g.now || 1, l = 1; ['1', '2', '3', '4'].forEach(function (k) { if (L.grades[k].indexOf(t) >= 0) l = Math.min(4, +k + 0); }); return l;
  };
  Kai.level = function (s, L) { if (s.small && s.small.adv) return 0; return Math.max(1, Math.min(4, Kai.base(s.hero, L) + (s.kau && s.kau.o || 0))); };
  // 1回の払い。price＝合計、n＝数、one＝1つの値段。返す物 { kind, price, hint（出した合計を見せる）, op 選ぶ物, give 出したコイン, n ふくろの数 }
  Kai.make = function (lv, price, r, small, n) {
    if (lv <= 0) { var z = small && small.lv ? +small.lv.kazu || 0 : 0; return { kind: 'fuku', price: price, n: z === 0 ? int(1, 3, r) : z === 1 ? int(2, 5, r) : int(4, 8, r) }; }
    if (lv <= 2) return { kind: 'dasu', price: price, hint: lv === 1, qty: n || 1 };
    var give = lv === 3 && price % 100 ? Math.ceil(price / 100) * 100 : price < 500 ? 500 : 1000, a = give - price, l = [a]; if (price >= 1000) give = Math.ceil((price + 1) / 1000) * 1000, a = give - price, l = [a];
    [a + 10, a - 10, a + 100, a + 1, a - 1, a + 20, a + 90, a - 100].sort(function () { return r() - 0.5; }).forEach(function (x) { if (l.length < 4 && x > 0 && x < give && l.indexOf(x) < 0) l.push(x); });
    return { kind: 'tsuri', price: price, give: give, a: a, op: l.sort(function (x, y) { return x - y; }), qty: n || 1 };
  };
  Kai.ok = function (q, v) { return v === (q.kind === 'fuku' ? q.n : q.kind === 'dasu' ? q.price : q.a); };
  Kai.coins = function (p) { var i = p >= 10000 ? 0 : p >= 1000 ? 1 : 2; return COIN.slice(i, i + 3); };   // その値段で使う3種類のコイン
  Kai.parts = function (p) { return Kai.coins(p).map(function (c) { var n = Math.floor(p / c); p -= n * c; return n; }); };   // それぞれ何まいずつか
  Kai.done = function (s, good, day) {             // 1回の払いの結果。good＝1回目で合った
    var k = s.kau = s.kau || { o: 0, u: 0, d: 0, day: '', n: 0, ok: 0 }; if (k.day !== day) { k.day = day; k.n = k.ok = 0; } k.n++; if (good) { k.ok++; k.d = 0; if (++k.u >= 5) { k.u = 0; k.o = Math.min(1, k.o + 1); } } else { k.u = 0; if (++k.d >= 2) { k.d = 0; k.o = Math.max(-1, k.o - 1); } } return k;
  };

  // E＝画面の道具（ui.js が渡す）：{ s(), C, R, ART, $, $$, on, el, show, ask, coins, blk, BK, save, log, today, dressUp, at()＝今の画面の番号, done() }
  function make(E0) {
    var E = Ruby.kanaE(E0);   // 小さい子には、店の画面の漢字を全部かなにする
    var C = E.C, R = E.R, $ = E.$, on = E.on, el = E.el;
    function kpic(k) { return 'tochi/kagu/' + k + '.webp?t=3'; }
    function pic(it) { return it.src ? it.src : it.kind ? 'img/cart/' + it.id + '.webp' : it.art ? E.ART.tool.replace('{art}', it.art) : E.ART.item[it.k].replace('{id}', it.id); }
    function small() { return C.adv(E.s()); }
    function say(l) { if (small()) Yomi.say(l); }

    // ---- 払う（お会計） ---- 払えたら true、「もどる」なら false
    function pay(it, price, n) {
      var s = E.s(), q = Kai.make(Kai.level(s, R.learn), price, Math.random, s.small, n), miss = 0, CO = Kai.coins(price), put = [0, 0, 0], bag = 0, was = -1;
      return new Promise(function (ok) {
        var o = el('<div class="ov mid"><div class="panel pay"></div></div>'), p = $('.panel', o); document.body.appendChild(o);
        function fin(v) { o.remove(); if (v && q.kind !== 'fuku') Kai.done(s, !miss, E.today()); ok(v); }
        function head(t) { return '<div class="pyh"><img src="' + pic(it) + '" alt="">' + (n > 1 ? '<b class="noruby">×' + n + '</b>' : '') + '<div class="grow pyq">' + t + '</div></div>'; }
        function sum() { return put[0] * CO[0] + put[1] * CO[1] + put[2] * CO[2]; }
        function tray(l) { return '<div class="pyt">' + (l || '<span class="sub">ここに出す</span>') + '</div>'; }
        function big(c, i, x, hot) { return '<button class="pyc c' + c + (hot ? ' rdy' : '') + '" data-' + x + '="' + i + '" aria-label="' + c + '">' + c + '</button>'; }
        function wrong() { miss++; Sound.play('put'); }
        function draw(msg, mada) {   // mada＝何も出さずに「払う」を押した後。押す所（コイン・ふくろ）を ぜんぶ光らせる
          var h, need = Kai.parts(price), help = miss > 1 || q.hint && price >= 1000;   // 1年は、4けたの金がくをまだ習っていないので、はじめから「何まい」を出す
         
          if (q.kind === 'fuku') {
            h = head('<span data-yo="おなじ かずだけ、ふくろを だそう。"><span class="nwr">同じ数だけ</span> <span class="nwr">出そう</span></span>') + '<div class="pyn novb">' + '<i></i>'.repeat(q.n) + '</div>' + '<div class="pyt fk">' + Array(bag).fill(0).map(function (_, i) { return '<button data-r="' + i + '"' + (help && i >= q.n ? ' class="rdy"' : '') + ' aria-label="もどす"><i></i></button>'; }).join('') + '</div>'
              + (msg ? '<div class="pym">' + msg + '</div>' : '') + '<div class="row c"><button class="pyb' + (mada || help && bag < q.n ? ' rdy' : '') + '" data-f="1" aria-label="ふくろを 1つ 出す"><i></i>＋1</button><button class="go' + (help && bag === q.n ? ' rdy' : '') + (bag ? '' : ' mada') + '" id="pok">はい どうぞ</button>' + BACK + '</div>';
          } else if (q.kind === 'dasu') {
            h = head((n > 1 ? '<div class="sub">1つ ' + price / n + ' を ' + n + 'こ</div>' : '') + '<b class="pyp">' + E.coins(price) + '</b> ちょうど出そう') + tray(CO.map(function (c, i) { return Array(put[i]).fill(0).map(function (_, j) { return big(c, i, 'r', help && j >= need[i]); }).join(''); }).join(''))
              + '<div class="pym">' + (msg || (q.hint || help ? '出した金がく <b>' + sum() + '</b>' : 'コインをおすと 出る')) + '</div><div class="pyr">' + CO.map(function (c, i) { return price < c && !put[i] ? '' : '<div class="' + (mada || help && put[i] < need[i] ? 'rdy' : '') + '">' + big(c, i, 'p') + (help ? '<small>' + need[i] + 'まい</small>' : '') + '</div>'; }).join('') + '</div><div class="row c"><button class="go' + (sum() ? '' : ' mada') + '" id="pok">これで払う</button>' + BACK + '</div>';
          } else {
            h = head((n > 1 ? '<div class="sub">1つ ' + price / n + ' を ' + n + 'こ</div>' : '') + E.coins(q.give) + ' 出した。<b class="pyp">' + price + '</b> の買い物。おつりは？') + (help ? '<div class="pym">' + q.give + ' − ' + price + ' ＝ <b>' + q.a + '</b></div>' : miss ? '<div class="pym">' + (msg || '') + '</div>' : '') + '<div class="pyo">' + q.op.map(function (v) { return '<button data-o="' + v + '" class="' + (help && v === q.a ? 'rdy' : '') + '"' + (v === was || help && v !== q.a ? ' disabled' : '') + '>' + v + '</button>'; }).join('') + '</div><div class="row c">' + BACK + '</div>';
          }
          p.innerHTML = E.kana(h);
          on('#bk', function () { fin(false); }, p);
          on('[data-f]', function () { if (bag < 10) bag++; draw(); }, p);
          on('[data-r]', function (b) { if (q.kind === 'fuku') bag--; else put[+b.dataset.r]--; draw(); }, p);
          on('[data-p]', function (b) { var i = +b.dataset.p; if (put[i] < 12) put[i]++; draw(); }, p);
          on('[data-o]', function (b) { var v = +b.dataset.o; if (Kai.ok(q, v)) return fin(true); was = v; wrong(); draw(price + ' に いくら足すと ' + q.give + ' かな？'); }, p);
          on('#pok', function () {
            var v = q.kind === 'fuku' ? bag : sum(); if (!v) { Sound.play('tap'); var w = q.kind === 'fuku' ? 'ふくろを おして 出そう' : 'コインを おして 出そう'; draw(w, 1); return say(w.replace('出', 'だ') + '。'); } if (Kai.ok(q, v)) return fin(true); wrong(); var m = v < (q.kind === 'fuku' ? q.n : price) ? 'もう少し いるよ' : 'ちょっと 多いよ'; if (miss > 1 && v > (q.kind === 'fuku' ? q.n : price)) m = '光った' + (q.kind === 'fuku' ? 'ふくろ' : 'コイン') + 'を おすと もどるよ'; draw(m + (q.kind === 'fuku' || miss > 1 ? '' : '（出したのは ' + v + '）')); say(m.replace('光った', 'ひかった ') + '。');
          }, p);
        }
        draw(); say('おなじ かずだけ、ふくろを だそう。');
      });
    }

    // ---- 1つの品物 ---- 絵を大きく見せて、買う・持つ
    function mark(d) { return d > 0 ? '<b class="up" data-yo="' + d + ' つよい">▲' + d + '</b>' : d < 0 ? '<b class="dn" data-yo="' + -d + ' よわい">▼' + -d + '</b>' : '<b>＝</b>'; }
    function word(it) { return { a: 'ぼうぎょ', h: 'MP', f: 'すばやさ', s: 'ガードした時の<br>ダメージ', o: (R.types[it.res] || '') + 'の攻撃の<br>ダメージ' }[it.k] || 'こうげき'; }
    function val(it) { return it.k === 's' || it.k === 'o' ? '−' + it.v + '%' : '＋' + C.val(E.s(), it); }
    var PUT = { w: '持つ', s: '持つ', o: '持つ', f: 'はく', h: 'かぶる', a: '着る' };
    async function gear(it, ret) {
      var me = E.at(), back = function () { if (E.at() === me) ret(); };   // 待っている間に店を出ていたら、店の画面へ戻さない
      var s = E.s(), now = GameRules.find(R.items, s.hero[it.k]), has = C.has(s, it.id), on1 = !!now && now.id === it.id, no = s.coin < it.coin, ds = '<img class="msb" src="' + pic(it) + '" alt=""><br><b>' + it.name + '</b>' + (it.txt ? '<div class="sub">' + it.txt + '</div>' : '') + '<div class="msw"><span class="nwr">' + word(it) + '</span><span class="nwr">' + val(it) + '</span>' + (on1 || !now || it.k === 'o' ? '' : ' <span class="nwr">　今より ' + mark(C.val(s, it) - C.val(s, now)) + '</span>') + '</div>' + (it.v > C.val(s, it) ? '<div class="sub">レベルが上がると、もっと強くなる</div>' : '');
      if (on1) return E.ask(ds + '<div class="sub">今、使っている。</div>', ['もどる']);
      if (has) { if (await E.ask(ds, [PUT[it.k], 'もどる'])) return; C.wear(s, it); Sound.play('get'); }
      else {
        if (no) return say(it.name + '。コインが あと ' + (it.coin - s.coin) + 'まい いるよ。'), E.ask(ds + '<div class="msw">' + E.coins(it.coin) + '</div><div class="sub">' + 'コインが あと' + (it.coin - s.coin) + 'まい' + '</div>', ['もどる']);
        if (await E.ask(ds + '<div class="msw">' + E.coins(it.coin) + '</div>', ['買う', 'もどる'])) return; if (!await pay(it, it.coin, 1)) return;
        var old = s.hero[it.k]; if (!C.buy(s, it)) return; Sound.play('win'); E.log('buy', it.id); await E.save();
        if (await E.ask('<img class="msb" src="' + pic(it) + '" alt=""><br><b>' + it.name + '</b>を買った！', ['すぐ' + PUT[it.k], 'しまっておく'])) s.hero[it.k] = old;
      }
      await E.save(); await E.dressUp(); back();
    }
    function tnm(t) { return E.s().small ? t.kn.replace('/', ' ') : t.name; }
    async function tool(t, ret) {
      var me = E.at(), back = function () { if (E.at() === me) ret(); };
      var s = E.s(), n = C.toolN(s, t.id), m = C.toolRoom(s, t.id), ds = '<img class="msb" src="' + pic(t) + '" alt=""><br><b>' + tnm(t) + '</b><div class="sub">' + (s.small ? t.kt.replace(/\//g, ' ') : t.txt.replace(/\//g, '')) + '</div><div class="msw">' + E.coins(t.coin) + '　<span class="nwr">持っている数 ' + n + '／' + t.max + '</span></div>', k = 1;
      if (!m) return E.ask(ds + '<div class="sub">' + (n >= t.max ? 'もう いっぱい持っている' : 'コインが あと' + (t.coin - s.coin) + 'まい') + '</div>', ['もどる']);
      var l = Mise.kosu(m), i = await E.ask(ds, l.map(function (x) { return l.length > 1 ? x + 'こ買う' : '買う'; }).concat('もどる')); if (i >= l.length) return; k = l[i];
      if (!await pay(t, t.coin * k, k) || !C.buyTool(s, t.id, k)) return; Sound.play('get'); E.log('buy', t.id); await E.save(); back();
    }

    // ---- 店 ---- tabs＝並べる棚（w 武器・a 服・t 道具・g ごはん・body tire flag horn カートの部品・k 家具）
    var TAB = { w: '武器', a: 'よろい', h: 'かぶと', s: 'たて', f: 'くつ', o: 'おまもり', t: '道具', g: 'ごはん', body: '色', tire: 'タイヤ', flag: '旗', horn: 'ホーン', k: '家具' }, at = 'w';
    // ごはん：買うと持って歩ける（全部で R.food.hold まで）。連れている仲間に、その場で食べさせてもよい（食べる場面は gohan.js）
    function eater() {
      var s = E.s(), a = E.friendArt(s.friend), n = C.gohanN(s);
      return '<div class="eat"><img src="' + a.idle + '" alt=""' + (a.flip ? ' class="fl"' : '') + '><div class="grow"><b>' + E.esc(C.nameOf(s, s.friend)) + '</b><div class="sub">持っているごはん ' + n + '／' + R.food.hold + '</div></div></div>';
    }
    async function feed(t, ret) {
      var s = E.s(), me = E.at(), a = E.friendArt(s.friend), ds = '<img class="msb" src="' + pic(t) + '" alt=""><br><b>' + t.name + '</b><div class="rcvb">' + E.gohan.heal(t) + '</div><div class="msw">' + E.coins(t.coin) + '</div>';
      if (!C.gohanRoom(s)) return say('ごはんは もう いっぱい もっているよ。'), E.ask(ds + '<div class="sub">ごはんは' + R.food.hold + 'こまで持てるよ。<br>食べたら、また買えるよ。</div>', ['もどる']);
      if (s.coin < t.coin) return say(t.name + '。コインが あと ' + (t.coin - s.coin) + 'まい いるよ。'), E.ask(ds + '<div class="sub">コインが あと' + (t.coin - s.coin) + 'まい</div>', ['もどる']);
      say(t.name + '。'); if (await E.ask(ds, ['買う', 'もどる']) || !await pay(t, t.coin, 1)) return; if (!C.buyGohan(s, t.id)) return; E.log('buy', t.id); await E.save(); if (E.at() !== me) return; Sound.play('get');
      if (C.canEat(s, t.id)) { say('いま、たべる？'); if (!await E.ask('<div class="eas"><img class="ea1' + (a.flip ? ' fl' : '') + '" src="' + a.idle + '" alt=""><img class="ea2" src="' + pic(t) + '" alt=""></div>今、食べる？', ['食べる', '持っておく'])) await E.gohan.eat(t.id); }
      else { say('もって いこう。'); await E.ask('<img class="msb" src="' + pic(t) + '" alt=""><br>おなかがすいたら、あげよう。<div class="sub">「ごはん」のボタンから、いつでもあげられるよ。</div>', ['わかった']); }
      if (E.at() === me) ret();
    }
    // カートの部品：一覧はレースと同じ race/parts.js。買った物は残り、いつでも付けかえられる
    function parts(k) { return RaceParts.list.filter(function (p) { return p.kind === k; }); }
    function pnm(p) { return p.name.replace(/《.*?》/g, ''); }
    function part(p, ret) {
      return new Promise(function (ok) {
        var s = E.s(), me = E.at(), has = C.hasPart(s, p.id), use = !!(s.cart && s.cart[p.kind] === p.id), c = R.cart.coin[p.kind], no = !has && s.coin < c, body = s.cart && s.cart.body, o = el('<div class="ov mid"><div class="panel c"><img class="msb big" src="' + pic(p) + '" alt=""><br><b>' + pnm(p) + '</b><div class="msw">' + (has ? (use ? '車に付いている' : '持っている') : E.coins(c)) + '</div>' + (no ? '<div class="sub">コインが あと' + (c - s.coin) + 'まい</div>' : '') + '<div class="row c">' + (p.kind === 'horn' ? '<button id="toot" class="toot">♪ 鳴らす</button>' : '') + (no ? '' : '<button class="' + (use ? '' : 'go') + '" id="pgo">' + (use ? 'はずす' : has ? '車に付ける' : '買う') + '</button>') + BACK + '</div></div></div>'), b0 = $('#toot', o);
        function toot() { if (b0.disabled) return; var l = RaceParts.horn[p.id]; b0.disabled = true; Sound.notes(l); setTimeout(function () { b0.disabled = false; }, 1000 * Math.max.apply(null, l.map(function (n) { return n[0] + n[2]; }))); }   // 鳴り終わるまで、次は鳴らさない
        document.body.appendChild(o); say(pnm(p) + '。' + (use ? 'いま、くるまに ついているよ。' : no ? 'コインが あと ' + (c - s.coin) + 'まい いるよ。' : '')); if (b0) { on('#toot', toot, o); $('.msb', o).addEventListener('click', toot); } on('#bk', function () { o.remove(); ok(); }, o);
        on('#pgo', async function () {
          o.remove(); if (!has && !await pay(p, c, 1)) return ok(); if (!has && !C.buyPart(s, p)) return ok(); C.setPart(s, p, !use); if (!has) E.log('buy', p.id); await E.save(); Sound.play(has ? 'tap' : 'win'); say(use ? 'はずしたよ。' : 'くるまに つけたよ。レースで みてね。');
          if (!has) await E.ask('<div class="msb2">' + (body && p.kind !== 'body' ? '<img src="img/cart/' + body + '.webp" alt="">' : '') + '<img src="' + pic(p) + '" alt=""></div><b>' + pnm(p) + '</b>を車に付けた！<div class="sub">レースで見てみよう。</div>', ['やったね']);
          if (E.at() === me) ret(); ok();
        }, o);
      });
    }
    // 家具：一覧と絵は tochi/（自分の家）と同じ物。買った数だけ家に置ける。置いても s.kagu の数は減らない
    function kagus() { return TochiCore.LIST.filter(function (k) { return k.buy; }); }
    async function kagu(t, ret) {
      var s = E.s(), me = E.at(), n = C.kaguN(s, t.k), c = R.kagu.coin[t.k], nm = pnm({ name: t.n }), it = { src: kpic(t.k) }, full = n >= R.kagu.max, no = s.coin < c, ds = '<img class="msb big" src="' + it.src + '" alt=""><br><b>' + nm + '</b><div class="msw">' + E.coins(c) + (n ? '　持っている数 ' + n : '') + '</div>';
      say(nm + '。' + (full ? 'もう いっぱい もっているよ。' : no ? 'コインが あと ' + (c - s.coin) + 'まい いるよ。' : ''));
      if (full || no) return E.ask(ds + '<div class="sub">' + (full ? 'もう いっぱい持っている' : 'コインが あと' + (c - s.coin) + 'まい') + '</div>', ['もどる']);
      if (await E.ask(ds, ['買う', 'もどる']) || !await pay(it, c, 1) || !C.buyKagu(s, t.k)) return; Sound.play('win'); E.log('buy', t.k); await E.save(); say('かったよ。じぶんの いえに おけるよ。');
      await E.ask('<div class="msb2"><img src="' + it.src + '" alt=""><img src="img/tochi.webp" alt=""></div><b>' + nm + '</b>を買った！<div class="sub">自分の家に置けるよ。</div>', ['やったね']); if (E.at() === me) ret();
    }
    function shop(o) {
      var s = E.s(), tabs = o.tabs; if (tabs.indexOf(at) < 0) at = tabs[0]; var best = at === 't' || at === 'g' || at === 'k' || R.cart.coin[at] ? null : C.nextItem(s, at), P = E.ART.people[o.who], y = 0;
      E.show('<div class="top"><div class="me shn">' + o.name + '</div><span class="cnt mn">' + E.coins(s.coin) + '</span>' + E.BK + '</div><div class="shw"><div class="msh' + (tabs.length > 2 ? ' m4' : '') + '">' + (P ? '<img src="' + P.idle + '" alt="">' : '') + (tabs.length > 1 ? tabs.map(function (k) { return '<button data-t="' + k + '" class="' + (k === at ? 'on' : '') + '" aria-pressed="' + (k === at) + '"><img src="' + pic(R.cart.coin[k] ? parts(k)[0] : k === 't' ? R.tools.list[0] : GameRules.find(R.items, { w: 'w1', a: 'b1', h: 'a3', s: 'a4', f: 'f1', o: 'o1' }[k])) + '" alt="">' + TAB[k] + '</button>'; }).join('') : '<div class="grow">' + (at === 'g' ? eater() : o.say) + '</div>') + '</div><div class="scr"><div class="in2">' + (at === 'g' ? '<div class="ghs">' + E.gohan.card() + '</div>' : '') + '<div class="mss">' + (at === 'k' ? kagus().map(function (t) { var n = C.kaguN(s, t.k); return '<button class="msi" data-k="' + t.k + '"><img src="' + kpic(t.k) + '" alt=""><span class="nm2">' + pnm({ name: t.n }) + '</span><span class="mft">' + E.coins(R.kagu.coin[t.k]) + '</span>' + (n ? '<i class="bd">' + n + '</i>' : '') + '</button>'; }) : R.cart.coin[at] ? parts(at).map(function (p) { var has = C.hasPart(s, p.id), use = s.cart && s.cart[at] === p.id; return '<button class="msi' + (use ? ' use' : has ? ' has' : '') + '" data-p="' + p.id + '"><img src="' + pic(p) + '" alt=""><span class="nm2">' + pnm(p) + '</span><span class="mft">' + (use ? '付いている' : has ? '持っている' : E.coins(R.cart.coin[at])) + '</span></button>'; }) : at === 't' ? R.tools.list.map(function (t) {
        var n = C.toolN(s, t.id); return '<button class="msi" data-g="' + t.id + '"><img src="' + pic(t) + '" alt=""><span class="nm2">' + tnm(t) + '</span><span class="mft">' + E.coins(t.coin) + '</span>' + (n ? '<i class="bd">' + n + '</i>' : '') + '</button>';
      }) : at === 'g' ? R.food.list.map(function (t) { return '<button class="msi" data-f="' + t.id + '"><img src="' + pic(t) + '" alt=""><span class="nm2">' + t.name + '</span><span class="mft">' + E.coins(t.coin) + '</span>' + E.gohan.heal(t) + (C.gohanN(s, t.id) ? '<b class="gnb noruby">×' + C.gohanN(s, t.id) + '</b>' : '') + (((s.naka || {})[s.friend] || {}).like && C.likes(t, s.friend) ? '<b class="glv noruby" aria-label="好物">♥</b>' : '') + '</button>'; }) : C.items(at).filter(function (x) { return x.id !== 'w0'; }).map(function (it) {
        var has = C.has(s, it.id), use = s.hero[at] === it.id; return '<button class="msi' + (use ? ' use' : has ? ' has' : '') + (best && best.id === it.id && C.canBuy(s, it) ? ' best' : '') + '" data-i="' + it.id + '"><img src="' + pic(it) + '" alt="" loading="lazy"><span class="nm2">' + it.name.replace(/ノ(?=.{2})|ワラ(?=ボ)/, '$&<wbr>') + '</span><span class="mft">' + (use ? '使っている' : has ? '持っている' : E.coins(it.coin)) + '</span>' + (use || has || s.coin >= it.coin ? '' : '<span class="ato"><i style="width:' + Math.floor(s.coin / it.coin * 100) + '%"></i><b>あと ' + (it.coin - s.coin) + '</b></span>') + (it.type || it.res ? '<i class="tp">' + E.blk(it.type || it.res) + '</i>' : '') + '</button>';
      })).join('') + '</div></div></div></div>');
      function again() { y = $('.scr') ? $('.scr').scrollTop : 0; shop(o); if ($('.scr')) $('.scr').scrollTop = y; var m = $('.mss'); if (m) { m.classList.add('hold'); setTimeout(function () { m.classList.remove('hold'); }, 450); } }   // 続けて押した指が、下の品物まで届かないように
      on('#bk', function () { E.done(); }); on('[data-t]', function (b) { at = b.dataset.t; shop(o); say(TAB[at] + '。'); });
      on('[data-i]', function (b) { gear(GameRules.find(R.items, b.dataset.i), again); }); on('[data-g]', function (b) { tool(C.tool(b.dataset.g), again); }); on('[data-k]', function (b) { kagu(TochiCore.KEY[b.dataset.k], again); }); on('.mss [data-p]', function (b) { part(RaceParts.get(b.dataset.p), again); }); on('[data-f]', function (b) { feed(C.food(b.dataset.f), again); });
      var ep = $('.eap .on'); if (ep) ep.parentNode.scrollLeft = ep.offsetLeft - ep.parentNode.offsetLeft - (ep.parentNode.clientWidth - ep.offsetWidth) / 2;   // 選んだ子が見える所まで送る
      var u = $('.msi.best') || $('.msi.use'); if (u && u.offsetTop > $('.scr').clientHeight * 0.7) $('.scr').scrollTop = u.offsetTop - $('.scr').clientHeight * 0.4;
    }
    // 道具を選ぶ（戦いの中・歩いている時）。l＝[{ id, off 使えない理由の短い言葉 }]。選んだ id か null
    // 戦いで「道具」を1つも持っていない時に、わけを絵と声で見せる（本人 2027-01-01「買ってるのに ないと いってます」）
    function dame() {
      var s = E.s(), sm = !!s.small, im = function (x) { return '<span class="dmi"><img src="' + x + '" alt=""></span>'; };
      return new Promise(function (ok) {
        var o = el('<div class="ov mid"><div class="panel dam"><h2>' + (sm ? 'どうぐを もって いないよ' : '道具を 持っていないよ') + '</h2><p>' + (sm ? 'まちの どうぐやさんで かえるよ' : '町の道具屋さんで買えるよ') + '</p><div class="dml">' + (E.ART.people && E.ART.people.mise ? im(E.ART.people.mise.idle) : '') + im(pic(C.tool('pot'))) + '</div><div class="row c"><button id="bk" class="go">' + (sm ? 'わかった' : '分かった') + '</button></div></div></div>');
        document.body.appendChild(o); if (Yomi.ok() && s.opt.sound) Yomi.say('どうぐを 1つも もって いないよ。まちの どうぐやさんで かえるよ。'); on('#bk', function () { o.remove(); ok(); }, o);
      });
    }
    // 回復の道具 id を、だれに使うか選ぶ。l＝[{ k, n 名前, src 絵, fl 向き, v 今, max }]。満タンの人は押せない、少ない方が光る。棒の うすい所＝使った後
    function dare(id, l) {
      var s = E.s(), sm = !!s.small, t = C.tool(id), q = t.rate || t.mp, nm = t.mp ? 'MP' : 'HP', can = l.filter(function (u) { return u.v < u.max; }).sort(function (a, b) { return a.v / a.max - b.v / b.max; }), top = can[0] && can[0].k;
      return new Promise(function (ok) {
        var o = el('<div class="ov mid"><div class="panel dam dar"><h2><img src="' + pic(t) + '" alt="">' + (sm ? 'だれに つかう？' : 'だれに使う？') + '</h2><div class="drl">' + l.map(function (u) {
          var full = u.v >= u.max, a = Math.min(u.max, u.v + Math.round(u.max * q)), p = function (v) { return Math.round(v / u.max * 100) + '%'; };
          return '<button class="drb' + (u.k === top ? ' best' : '') + '" data-u="' + u.k + '"' + (full ? ' disabled' : '') + '><img src="' + u.src + '" alt=""' + (u.fl ? ' class="fl"' : '') + '><b>' + E.esc(u.n) + '</b><span class="drh' + (t.mp ? ' drmp' : '') + (u.v / u.max < .3 ? ' lo' : '') + '"><i class="af" style="width:' + p(a) + '"></i><i style="width:' + p(u.v) + '"></i></span><small>' + (full ? (sm ? 'まんタン' : '満タン') : nm + ' ' + u.v + '→' + a) + '</small></button>';
        }).join('') + '</div><div class="row c">' + BACK + '</div></div></div>');
        document.body.appendChild(o); if (Yomi.ok() && s.opt.sound) Yomi.say('だれに つかう？'); function fin(v) { o.remove(); ok(v); } on('#bk', function () { fin(null); }, o); on('[data-u]', function (b) { fin(b.dataset.u); }, o);
      });
    }
    function wb(x) { return x.split('/').map(function (q) { return '<s>' + q + '</s>'; }).join(E.s().small ? ' ' : ''); }   // 「/」の所だけで折る（語の途中で折らない）
    function pick(l) {
      var sm = !!E.s().small;
      return new Promise(function (ok) {
        var o = el('<div class="ov mid"><div class="panel pck"><h2>' + (sm ? 'どうぐを つかう' : '道具を使う') + '</h2><div class="mss">' + l.map(function (x) { var t = C.tool(x.id); return '<button class="msi" data-g="' + t.id + '"' + (x.off ? ' disabled' : '') + '><img src="' + pic(t) + '" alt=""><span class="nm2"><span>' + wb(sm ? t.kn : t.name.replace('の木', 'の/木')) + '</span></span><span class="mft"><span>' + (x.off || wb(sm ? t.kt : t.txt)) + '</span></span><i class="bd">' + C.toolN(E.s(), t.id) + '</i></button>'; }).join('') + '</div><div class="row c">' + BACK + '</div></div></div>');
        document.body.appendChild(o); function fin(v) { o.remove(); ok(v); } on('#bk', function () { fin(null); }, o); on('[data-g]', function (b) { fin(b.dataset.g); }, o);
      });
    }
    return { shop: shop, pick: pick, dame: dame, dare: dare, pay: pay, hearts: E.gohan.row5 };
  }
  // まとめ買いの数。買える数 m に合わせて 1・3・5・10（3に足りない時は 1・2）
  var api = { make: make, Kai: Kai, kosu: function (m) { return m < 3 ? [1, 2].slice(0, m) : [1, 3, 5, 10].filter(function (x) { return x <= m; }); } }, Mise = api;
  if (typeof module !== 'undefined') module.exports = api; else root.Mise = api;
})(this);
