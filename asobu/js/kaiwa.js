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
        if (talk) { open = !open; if (mood === 'joy' || mood === 'wow') k = open ? mood : 'smile'; else if (open) k = mood + '_t'; }
        else if (now < shut) k = has(mood + '_b') ? mood + '_b' : mood;
        else if (now > next) { shut = now + 130; next = now + 2200 + Math.random() * 2600; if (has(mood + '_b')) k = mood + '_b'; }
      }
      put('h', k);
    }
    tm = setInterval(function () { if (!box.isConnected) return clearInterval(tm); draw(); }, 130);
    return { mood: function (m) { mood = m; box.dataset.m = m; put('b', m === 'sad' || m === 'joy' ? m : 'std'); draw(); }, say: function (ms) { till = Date.now() + ms; draw(); } };
  }

  // o＝{ box 画面の入れ物, bg 背景の絵, me 主人公の絵（html）, still 動きを止める設定, ep 場面, ask 前のひとこと（あれば「やってみた？」と聞く）, sound(名), onTry(やったか), onDone() → コインの文 }
  // 終わったら true、途中でやめたら false
  async function play(o) {
    var E = o.ep, box = o.box, dead = false; await Promise.all(pics(E.who).map(function (p) { return ready(p[2]); })); if (!box.isConnected) return false;
    box.innerHTML = '<div class="kvs" style="background-image:url(' + o.bg + ')"><div class="kvm">' + o.me + '</div><div class="kva"></div><button id="bk">やめる</button></div><div class="kvp"><div class="kvn"></div><div class="kvt"></div><div class="kvq"></div></div>';
    var q = function (s) { return box.querySelector(s); }, A = actor(q('.kva'), E.who, o.still), stop; var quit = new Promise(function (ok) { stop = function () { dead = true; ok(-1); }; });
    q('#bk').addEventListener('click', function () { o.sound('tap'); stop(); }); A.mood(E.see.filter(function (x) { return x[0]; })[0][0]);
    // 文を出して、ボタンが押されるまで待つ。kind＝talk（相手）・narr（ようす）・ask（問い）・say（声に出す）
    function put(kind, html, btns, cls) {
      q('.kvp').className = 'kvp k-' + kind; q('.kvn').textContent = kind === 'talk' ? E.name : { narr: '', ask: '考えてみよう', pick: '君なら、どうする？', say: '声に出して言ってみよう', home: '今日のひとこと', back: 'この前のひとこと' }[kind] || ''; q('.kvt').innerHTML = html; q('.kvp').scrollTop = 0;
      if (kind === 'talk') A.say(Math.min(3200, 300 + q('.kvt').textContent.length * 95));
      var B = q('.kvq'); B.className = 'kvq ' + (cls || ''); B.innerHTML = btns.map(function (b, i) { return '<button data-i="' + i + '" class="' + (cls ? '' : i ? '' : 'go') + '">' + b + '</button>'; }).join('');
      return Promise.race([quit, new Promise(function (ok) { Array.prototype.forEach.call(B.querySelectorAll('button'), function (b) { b.addEventListener('click', function () { o.sound('tap'); ok(+b.dataset.i); }); }); })]);
    }
    if (o.ask) {                                 // 前の日のひとこと。やってみた・まだ のどちらでも、同じように進む
      var y = await put('back', '<b>「' + esc(o.ask) + '」</b><br>使ってみた？', ['やってみた', 'まだ'], 'two'); if (dead) return false; o.onTry(y === 0);
      await put('narr', y === 0 ? 'どうだったか、家の人にも<br>話してみてね。' : '教えてくれてありがとう。<br>使えそうな時に、使ってみよう。', ['次へ']); if (dead) return false;
    }
    for (var i = 0; i < E.see.length; i++) { var p = E.see[i]; if (p[0]) A.mood(p[0]); await put(p[0] ? 'talk' : 'narr', lines(p.slice(1)), ['次へ']); if (dead) return false; }
    var rest = mix(E.pick), first = E.see.filter(function (x) { return x[0]; }).pop()[0];
    while (true) {                               // 言い方を選ぶ。ほかの言い方も試せる
      var k = await put('pick', '', rest.map(function (x) { return x.act ? '（' + esc(x.t) + '）' : '「' + esc(x.t) + '」'; }), 'list'); if (dead) return false;
      var c = rest.splice(k, 1)[0]; A.mood(c.face); await put('talk', lines(c.re), ['次へ']); if (dead) return false;
      var g = await put('narr', lines(c.note), rest.length ? ['次へ', 'ほかの言い方も試す'] : ['次へ']); if (dead) return false; if (g !== 1) break; A.mood(first);
    }
    A.mood('smile');
    for (i = 0; i < E.think.length; i++) {
      var t = E.think[i], n = await put('ask', lines(t.q), t.a.map(function (x) { return esc(x[0]); }), 'list'); if (dead) return false; await put('narr', lines(t.a[n][1]), ['次へ']); if (dead) return false;
    }
    A.mood('smile'); await put('say', '<b>「' + esc(E.phrase) + '」</b>', ['言えた', '心の中で'], 'two'); if (dead) return false;
    A.mood('joy'); await put('talk', lines(E.yes), ['次へ']); if (dead) return false; var got = o.onDone(); o.sound('win');
    await put('home', '<b>「' + esc(E.phrase) + '」</b><div class="kvf">家の人に聞いてみよう<br>' + esc(E.home) + '</div>' + (got ? '<div class="kvc">' + got + '</div>' : ''), ['おしまい']); return true;
  }
  root.Kaiwa = { load: function (v) { return DATA ? Promise.resolve(DATA) : fetch('data/kaiwa.json' + v).then(function (r) { if (!r.ok) throw new Error('kaiwa ' + r.status); return r.json(); }).then(function (j) { return (DATA = j); }); }, play: play };
})(this);
