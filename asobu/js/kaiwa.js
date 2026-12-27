// 会話の場面（1日1話）。中身は data/kaiwa.json。AI・録音・通信は使わない。記録は持たず、終わったことだけを onDone で返す。
// 人の絵：img/kaiwa/{人}_body_{std|sad|joy}.webp と {人}_head_{顔}.webp を重ねる。頭が別なので、うなずく・かたむける・まばたき・口が動く
(function (root) {
  'use strict';
  var HEAD = ['smile', 'smile_t', 'smile_b', 'sad', 'sad_t', 'sad_b', 'joy', 'wow'], BODY = ['std', 'sad', 'joy'], DATA = null;
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function lines(a) { return a.map(esc).join('<br>'); }
  function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pics(who) { return BODY.map(function (b) { return ['b', b, 'img/kaiwa/' + who + '_body_' + b + '.webp']; }).concat(HEAD.map(function (h) { return ['h', h, 'img/kaiwa/' + who + '_head_' + h + '.webp']; })); }
  function ready(url) { return new Promise(function (ok, ng) { var i = new Image(); i.onload = function () { (i.decode ? i.decode() : Promise.resolve()).then(ok, ok); }; i.onerror = function () { ng(new Error(url)); }; i.src = url; }); }

  // 動く人。mood＝今の顔、say(ミリ秒)＝その間 口を動かす
  function actor(box, who, still) {
    box.innerHTML = '<div class="kvb">' + pics(who).map(function (p) { return p[0] === 'b' ? '<img data-b="' + p[1] + '" src="' + p[2] + '" alt="">' : ''; }).join('') + '<div class="kvh">' + pics(who).map(function (p) { return p[0] === 'h' ? '<img data-h="' + p[1] + '" src="' + p[2] + '" alt="">' : ''; }).join('') + '</div></div>';
    box.dataset.who = who; var mood = 'smile', till = 0, open = false, shut = 0, next = Date.now() + 1800, tm;
    function has(k) { return HEAD.indexOf(k) >= 0; }
    function put(sel, k) { Array.prototype.forEach.call(box.querySelectorAll('[data-' + sel + ']'), function (i) { i.classList.toggle('on', i.dataset[sel] === k); }); }
    function draw() {
      var now = Date.now(), k = mood, talk = now < till; box.classList.toggle('tk', talk && !still);
      if (!still) {
        if (talk) { open = !open; if (mood === 'joy') k = 'joy'; else if (mood === 'wow') k = open ? 'wow' : 'smile'; else if (open) k = mood + '_t'; }
        else if (now < shut) k = has(mood + '_b') ? mood + '_b' : mood;
        else if (now > next) { shut = now + 130; next = now + 2200 + Math.random() * 2600; if (has(mood + '_b')) k = mood + '_b'; }
      }
      put('h', k);
    }
    tm = setInterval(function () { if (!box.isConnected) return clearInterval(tm); draw(); }, 130);
    return { mood: function (m) { mood = m; box.dataset.m = m; put('b', m === 'sad' || m === 'joy' ? m : 'std'); draw(); }, say: function (ms) { till = Date.now() + ms; draw(); } };
  }

  // いま、どこまで進んだか。字を読まなくても分かるように絵で出す（[絵, 読み上げソフト用の名前]）
  var STEP = { see: ['👀', '見る'], pick: ['💬', '選ぶ'], think: ['🤔', '考える'], say: ['📣', '言う'], home: ['🏠', 'おしまい'] };
  // 「家の人といっしょに」のときに出す、大人への一言
  var DUO = { see: '文を読んで、絵を指さしてあげてください。', pick: '絵を指さして選べます。どれを選んでも大丈夫です。', say: 'いっしょに言っても、聞くだけでも大丈夫です。' };

  // o＝{ box 画面の入れ物, bg 背景の絵, me 主人公の絵（html）, still 動きを止める設定, ep 場面, ask 前のひとこと（あれば「やってみた？」と聞く）, speak 読み上げボタンを出す, tiny 小さい子用の中身（E.s）, alone 出たらすぐ読む・大人への一言を出さない, duo 家の人といっしょに（考える問いを出さず、大人への一言を出す）, sound(名), onTry(やったか), onDone() → コインの文 }
  // 終わったら true、途中でやめたら false
  async function play(o) {
    var E = o.ep, box = o.box, dead = false, HIRA = o.tiny ? ' noruby kvtn' : '', stop, quit = new Promise(function (ok) { stop = function () { dead = true; root.Yomi.stop(); ok(-1); }; }), steps = ['see', 'pick'].concat(o.duo || o.tiny ? [] : 'think', 'say', 'home');
    box.innerHTML = '<div class="kvs" style="background-image:url(' + o.bg + ')"><div class="kvm">' + o.me + '</div><div class="kva"></div><ol class="kvg">' + steps.map(function (k) { return '<li data-s="' + k + '" aria-label="' + STEP[k][1] + '">' + STEP[k][0] + '</li>'; }).join('') + '</ol><button id="bk" class="bkb"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4 3 12l8 8v-5h10V9H11z"/></svg>もどる</button></div><div class="kvp"><div class="kvn"></div><div class="kvt">' + (o.tiny ? 'まってね' : '準備中…') + '</div><div class="kvd noruby"></div><div class="kvq"></div></div>';
    var q = function (s) { return box.querySelector(s); }, A; q('#bk').addEventListener('click', function () { o.sound('tap'); stop(); });
    await Promise.race([quit, Promise.all(pics(E.who).map(function (p) { return ready(p[2]); }))]); if (dead || !box.isConnected) return false;
    A = actor(q('.kva'), E.who, o.still); var start = (o.tiny || E).see.filter(function (x) { return x[0]; })[0][0]; A.mood(o.ask && !o.tiny ? 'smile' : start);   // 前の日のことを聞く間は、ふつうの顔
    function step(k) { var n = steps.indexOf(k); steps.forEach(function (x, i) { var e = q('[data-s=' + x + ']'); e.className = i < n ? 'dn' : i === n ? 'on' : ''; if (i === n) e.setAttribute('aria-current', 'step'); else e.removeAttribute('aria-current'); }); q('.kvd').textContent = o.duo && !o.alone && DUO[k] ? '家の人へ：' + DUO[k] : ''; }
    // 文を出して、ボタンが押されるまで待つ（出た直後の0.35秒は押しても進まない。2回続けて押して読みとばさないように）。kind＝talk（相手）・narr（ようす）・ask（問い）・say（声に出す）
    function put(kind, html, btns, cls) {
      var t0 = Date.now(); root.Yomi.stop();
      q('.kvp').className = 'kvp k-' + kind + HIRA; q('.kvn').textContent = kind === 'talk' ? (o.tiny || E).name : o.tiny ? { pick: 'どうする？', say: 'いってみよう' }[kind] || '' : { narr: '', ask: '考えてみよう', pick: '君なら、どうする？', say: '声に出して言ってみよう', home: '今日のひとこと', back: 'この前のひとこと' }[kind] || ''; q('.kvt').innerHTML = html; q('.kvp').scrollTop = 0;
      if (kind === 'talk') A.say(Math.min(3200, 300 + q('.kvt').textContent.length * 95));
      var B = q('.kvq'); B.className = 'kvq ' + (cls || ''); B.innerHTML = btns.map(function (b, i) { return '<button data-i="' + i + '" class="' + (!cls && i === btns.length - 1 ? 'go' : '') + '">' + b + '</button>'; }).join('');
      if (o.speak) { var was = q('.kvv'); if (was) was.remove(); var v = document.createElement('button'); v.className = 'vb kvv'; v.dataset.vb = '.kvp'; v.textContent = '🔊'; v.setAttribute('aria-label', '読み上げる'); q('.kvp').appendChild(v); if (o.alone || root.Yomi.auto) root.Yomi.read(q('.kvp')); }   // alone＝1人で聞く小さい子。出たらすぐ、選ぶ物まで順に読む
      return Promise.race([quit, new Promise(function (ok) { Array.prototype.forEach.call(B.querySelectorAll('button'), function (b) { b.addEventListener('click', function () { if (Date.now() - t0 < 350) return; o.sound('tap'); ok(+b.dataset.i); }); }); })]);
    }
    if (o.tiny) return tiny(o.tiny);
    // 小さい子用（E.s）：ひらがなの短い文を1つずつ。大きい絵が出るので、声が出なくても分かる。考える問い・前の日のこと・コインの話はしない
    async function tiny(T) {
      function big(k, pic, t, btns, cls) { return put(k, '<div class="kvx novb">' + pic + '</div>' + esc(t), btns, cls); }
      var NX = '<i class="novb">▶</i>つぎ', i, k, c, rest = mix(T.pick); step('see');
      for (i = 0; i < T.see.length; i++) { if (T.see[i][0]) A.mood(T.see[i][0]); await big(T.see[i][0] ? 'talk' : 'narr', T.see[i][1], T.see[i][2], [NX]); if (dead) return false; }
      var first = T.see.filter(function (x) { return x[0]; }).pop()[0]; step('pick');
      while (true) {
        k = await put('pick', '', rest.map(function (x) { return '<i class="novb">' + x[0] + '</i>' + esc(x[1]); }), 'list'); if (dead) return false;
        c = rest.splice(k, 1)[0]; A.mood(c[2]); k = await big('talk', c[0], c[3], rest.length ? ['<i class="novb">🔁</i>ほかのも', NX] : [NX]); if (dead) return false; if (!rest.length || k === 1) break; A.mood(first);
      }
      A.mood('smile'); step('say'); await big('say', '📣', '「' + T.phrase + '」', ['<i class="novb">😊</i>いえた', '<i class="novb">🤫</i>こころの なかで'], 'two'); if (dead) return false;
      A.mood('joy'); step('home'); o.onDone(); o.sound('win'); await big('talk', '⭐', T.yes, ['<i class="novb">🏠</i>おしまい']); return true;
    }
    if (o.ask) {                                 // 前の日のひとこと。やってみた・まだ のどちらでも、同じように進む
      var y = await put('back', '<b>「' + esc(o.ask) + '」</b><br>使ってみた？', ['やってみた', 'まだ'], 'two'); if (dead) return false; o.onTry(y === 0);
      await put('narr', y === 0 ? 'どうだったか、家の人にも<br>話してみてね。' : '教えてくれてありがとう。<br>使えそうな時に、使ってみよう。', ['次へ']); if (dead) return false;
    }
    step('see'); A.mood(start);
    for (var i = 0; i < E.see.length; i++) { var p = E.see[i]; if (p[0]) A.mood(p[0]); await put(p[0] ? 'talk' : 'narr', lines(p.slice(1)), ['次へ']); if (dead) return false; }
    step('pick'); var rest = mix(E.pick), first = E.see.filter(function (x) { return x[0]; }).pop()[0];
    while (true) {                               // 言い方を選ぶ。ほかの言い方も試せる
      var k = await put('pick', '', rest.map(function (x) { return (x.pic ? '<i class="noruby">' + x.pic + '</i>' : '') + (x.act ? '（' + esc(x.t) + '）' : '「' + esc(x.t) + '」'); }), 'list'); if (dead) return false;
      var c = rest.splice(k, 1)[0]; A.mood(c.face); await put('talk', lines(c.re), ['次へ']); if (dead) return false;
      var g = await put('narr', lines(c.note), rest.length ? ['ほかの言い方も試す', '次へ'] : ['次へ']); if (dead) return false; if (!rest.length || g === 1) break; A.mood(first);
    }
    A.mood('smile'); if (!o.duo) step('think');
    for (i = 0; i < (o.duo ? 0 : E.think.length); i++) {
      var t = E.think[i], n = await put('ask', lines(t.q), t.a.map(function (x) { return esc(x[0]); }), 'list'); if (dead) return false; await put('narr', lines(t.a[n][1]), ['次へ']); if (dead) return false;
    }
    A.mood('smile'); step('say'); await put('say', '<b>「' + esc(E.phrase) + '」</b><div class="kvf">小さい声でもいいよ。</div>', ['言えた', '心の中で'], 'two'); if (dead) return false;
    A.mood('joy'); await put('talk', lines(E.yes), ['次へ']); if (dead) return false; step('home'); var got = o.onDone(); o.sound('win');
    await put('home', '<b>「' + esc(E.phrase) + '」</b><div class="kvf">家の人に聞いてみよう<br>' + esc(E.home) + '</div>' + (got ? '<div class="kvc">' + got + '</div>' : ''), ['もどる']); return true;
  }
  root.Kaiwa = { load: function (v) { return DATA ? Promise.resolve(DATA) : fetch('data/kaiwa.json' + v).then(function (r) { if (!r.ok) throw new Error('kaiwa ' + r.status); return r.json(); }).then(function (j) { return (DATA = j); }); }, play: play };
})(this);
