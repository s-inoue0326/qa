// 本スターファーム：読んだ本の話をすると、本からモンスターが出てくる。育てて、勝ち抜き戦で戦う（本人の依頼 2026-12-27。説明は README「本スターファーム」）
// 計算は honmon_core.js、本の記録と写真は hon.js（ここは s.hm と、kids_hon の talk だけを書く）、本の情報集めと会話は中継の 本スター.gs（hoInfo・hoTalk・hoBorn）
// 決まり：
//   ・あいまいな話・具体的でない話では、モンスターは出てこない（本人の決定 2026-12-28）。足りない時は「もう一度説明する」、それでも本の話になっていない時は「読み直し」をたのむ。しからない・点数は見せない
//   ・読んでいるのに出てこない時は、おうちの人が確かめて出せる（上の「おうちの人」）
//   ・本の数の目標・連続日数・きょうだいとの比べ・コインは付けない
//   ・話の相手がAIであることを、いつも画面に出す。話した言葉はこの端末だけに残し（本のページで大人も読める）、名前は送らない
// HonMon.make(X)：X は ui.js の部品 → { farm, meet(本), has(本) }
(function (root) {
  'use strict';
  var K = root.HonCore, T = root.Clock, BOOK = ['だれ・何', '中身', '思ったこと'], ICON = ['❤️', '💪', '🔮', '🛡️', '👟'], VISIT = 5, MISS = 2, LOGMAX = 14, WAIT = 12000;
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function b64(u) { u = new Uint8Array(u); for (var s = '', i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }
  // 手で書いた線を、読んでもらうための白い絵にする
  function ink(L) { var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 900; c.height = 600; x.fillStyle = '#fff'; x.fillRect(0, 0, 900, 600); x.lineWidth = 9; x.lineCap = x.lineJoin = 'round'; L.forEach(function (l) { x.beginPath(); l.forEach(function (p, i) { x[i ? 'lineTo' : 'moveTo'](p[0] * 3, p[1] * 3); }); if (l.length < 2) x.lineTo(l[0][0] * 3 + 1, l[0][1] * 3); x.stroke(); }); return c.toDataURL('image/jpeg', 0.8).split(',')[1]; }

  root.HonMon = { make: function (X) {
    var $ = X.$, el = X.el, on = X.on, esc = X.esc, now = null;
    function S() { return K.of(X.s()); }
    function pic(m) { return X.pic(m.k, m.s || K.stage(m)); }
    function face(k, z, p, x) { return '<span class="hm-z"><img class="z' + z + '" src="' + X.pic(k, z)[p] + '" alt=""' + (x || '') + '></span>'; }   // 小さく見せる絵。まわりの空きが姿ごとにちがうので、大きさをそろえる
    function type(k) { return X.mon(k).type; }
    function ty(k) { return X.blk(type(k)); }
    function kinds() { return X.kinds(); }
    function head(t, r) { return '<div class="top"><div class="me" style="font-size:22px">' + t + '</div>' + (r || '') + X.BK + '</div>'; }
    function bar(m) { var top = Math.max(60, Math.ceil(Math.max(m.st[0] / 3, m.st[1], m.st[2], m.st[3], m.st[4]) / 20) * 20); return '<div class="hm-st">' + K.ST.map(function (n, i) { return '<span>' + ICON[i] + ' ' + n + (i === m.f ? '<em>得意</em>' : '') + '</span><div class="bar"><i style="width:' + Math.min(100, m.st[i] / (i ? 1 : 3) / top * 100) + '%"></i></div><b>' + m.st[i] + '</b>'; }).join('') + '</div>'; }
    function hearts(m) { var n = K.heart(m, X.today()); return '<span class="hm-h" aria-label="元気 ' + n + '">' + '💛'.repeat(n) + '🤍'.repeat(K.HEART - n) + '</span>'; }
    function guard() { if (X.paper()) { X.ask('特訓と勝ち抜き戦は、<br>宿題を食べさせてからだよ。', ['わかった']); return true; } return false; }

    // ---- ファーム ----
    function farm() {
      now = null; var h = S(), l = h.l.slice().reverse(), me = X.show(head('本スターファーム') + '<div class="arena hm-f" style="background-image:url(' + X.bg('honfarm') + ')">' + (l.length ? '' : '<div class="ky-t">読んだ本の話をすると、<br>本からモンスターが出てくるよ。</div>') + l.slice(0, 5).map(function (m, i) { var q = [[50, 31], [18, 31], [82, 31], [34, 47], [66, 47]][i]; return '<button class="noic hm-m" data-m="' + m.i + '" style="left:' + q[0] + '%;bottom:' + (q[1] - 26) + '%;z-index:' + (q[1] > 40 ? 2 : 3) + ';--d:' + (i * 0.37) + 's">' + face(m.k, m.s || K.stage(m), 'smile') + '<b>' + esc(m.n) + '</b></button>'; }).join('') + '</div>'
        + '<div class="hm-b"><div class="row c"><button class="go" id="hmn" data-ic="📖">本からよび出す</button><button class="go hm-c" id="hmc" data-ic="🏆"' + (l.length ? '' : ' disabled') + '>勝ち抜き戦</button></div>' + (l.length ? '<div class="hm-l">' + l.map(function (m) { return '<button class="noic" data-m="' + m.i + '">' + face(m.k, m.s || K.stage(m), 'smile', ' loading="lazy"') + '<span>' + esc(m.n) + '</span></button>'; }).join('') + '</div>' : '') + '</div>');
      X.bgm('town'); on('#bk', function () { X.home(); }); on('#hmn', books); on('#hmc', function () { if (!guard()) cup(); }); on('[data-m]', function (b) { card(h.l.filter(function (m) { return m.i === b.dataset.m; })[0]); }); return me;
    }
    // まだモンスターが出ていない本から選ぶ
    function books() {
      var l = X.hon.of(X.s()).l.filter(function (b) { return !K.byBook(X.s(), b[0]); }).reverse().slice(0, 60);
      X.show(head('どの本の話をする？') + '<div class="scr hon-s"><div class="in2"><div class="row c" style="margin-bottom:16px"><button class="' + (l.length ? '' : 'go') + '" id="hms" data-ic="📷">新しい本を本だなにしまう</button></div><div class="hm-g">' + l.map(function (b, i) { return '<button class="noic" data-b="' + i + '"><i style="background:' + b[3] + '">📖</i><small>' + X.date(b[1]) + '</small></button>'; }).join('') + '</div></div></div>');
      var me = X.scene(); on('#bk', farm); on('#hms', function () { X.shelf(); }); on('[data-b]', function (b) { meet(l[+b.dataset.b], farm); });
      l.reduce(function (p, b, i) { return p.then(function () { if (X.scene() === me) return X.data(b).then(function (v) { var q = $('[data-b="' + i + '"]'); if (X.scene() === me && q && v && v.img) { q.firstChild.style.background = 'url(' + X.url(v.img) + ') center/cover'; q.firstChild.textContent = ''; } if (q && v && v.talk) q.insertAdjacentHTML('beforeend', '<em>話の途中</em>'); }); }); }, Promise.resolve());
    }

    // ---- 1体のページ ----
    function card(m) {
      var a = pic(m), n = K.heart(m, X.today()); X.show(head(esc(m.n)) + '<div class="scr hm-s"><div class="in2 hm-p"><div class="hm-i" style="background-image:url(' + X.bg('honfarm') + ')">' + face(m.k, m.s || K.stage(m), 'smile') + '</div><div><h2>' + ty(m.k) + ' ' + esc(m.n) + '</h2>' + (m.t ? '<p class="hm-t">📖『<span class="noruby">' + esc(m.t) + '</span>』から出てきた</p>' : '') + (m.q ? '<p class="hm-q">「' + X.kana(m.q) + '」</p>' : '') + bar(m) + '<p class="hm-w">本の技 <b>' + esc(m.w) + '</b></p></div></div>'
        + '<div class="in2"><h2 class="c">特訓 ' + hearts(m) + '</h2>' + (n ? '<div class="hm-k">' + K.ST.map(function (t, i) { return '<button data-t="' + i + '" data-ic="' + ICON[i] + '">' + t + '</button>'; }).join('') + '</div><p class="c sub">問題を' + K.ASK + '問解くと、選んだ力がのびる。</p>' : '<p class="c">今日はたくさんがんばった！ また明日、特訓しよう。</p>') + '<div class="row c"><button data-r data-ic="🏷️">名前を変える</button></div></div></div>');
      on('#bk', farm); on('[data-t]', function (b) { if (!guard()) train(m, +b.dataset.t); }); on('[data-r]', async function () { var v = await X.naming('名前を決めよう', m.n); if (v) { m.n = v; X.save(); card(m); } });
    }
    async function train(m, i) {
      var a = pic(m), me = X.show('<div class="arena" style="background-image:url(' + X.bg('honfarm') + ')"><div class="plate hm-tp">' + ICON[i] + ' ' + K.ST[i] + 'の特訓<div class="hm-d">' + '<i></i>'.repeat(K.ASK) + '</div></div><button id="bt" class="bkb">' + X.BKI + '</button></div><div class="cmd"></div>'), ar = $('.arena'), u = el(X.unit('hm-u', { idle: a.smile, attack: a.attack, joy: a.joy, lay: 1, wd: 1, flip: true }, '')), pts = 0, did = 0; ar.appendChild(u);
      X.bgm('cave'); on('#bt', async function () { if (await X.ask('特訓をやめる？<div class="sub">解いた分は、残らないよ。</div>', ['つづける', 'もどる']) === 1 && me === X.scene()) card(m); });
      while (did < K.ASK) { var r = await X.quiz($('.cmd'), K.ST[i] + 'の特訓'); if (me !== X.scene()) return; if (!r) continue; did++; pts += r.pts; $('.hm-d').children[did - 1].className = 'on'; X.pose(u, r.pts ? 'attack' : 'idle'); if (r.pts) root.Sound.play('hit'); await T.wait(500); if (me !== X.scene()) return; X.pose(u, 'idle'); }
      var z = K.train(m, i, pts, X.today()); X.save(); X.pose(u, 'joy'); root.Sound.play('win'); await X.ask('<b>' + esc(m.n) + '</b><br>' + (z.up ? K.ST[i] + 'が <b class="hm-up">＋' + z.up + '</b>！' : 'よくがんばった！ 次は、もっとのびるよ。'), ['次へ']); if (me !== X.scene()) return; if (z.now > z.was) await grow(m, z.was); if (me === X.scene()) card(m);
    }
    async function grow(m, was) {
      var a = X.pic(m.k, was), b = pic(m), o = el('<div class="ov mid hm-o"><div class="hm-g2"><img src="' + a.smile + '" alt=""><img class="n" src="' + b.joy + '" alt=""></div></div>'); await X.load([b.joy]); document.body.appendChild(o); root.Sound.play('charge'); await wait(900); o.classList.add('on'); root.Sound.play('get'); await wait(1100); o.remove(); await X.ask('<b>' + esc(m.n) + '</b>の姿が変わった！<br>全部の力がのびた！', ['やったー！']);
    }

    // ---- 本の話をする ----
    async function meet(b, back) {
      var got = K.byBook(X.s(), b[0]); if (got) return card(got);
      back = back || farm; now = b; var v = await X.data(b) || {}, log = v.talk || [], lit = v.lit || [0, 0, 0], title = v.title || '', n = 0, busy = false, img = v.img && b64(v.img), u = v.img ? X.url(v.img) : '', ask = '', info = v.info || null, fit = v.fit || 'none', look, miss = v.miss || 0, re = !!v.re, par = 0, me;
      me = X.show(head('本の話をしよう', '<button id="hmo" class="hm-pa" data-ic="👪">おうちの人</button>') + '<div class="hm-tk"><div class="hm-v" style="--c:' + b[3] + '"><div class="hm-bk"><div class="hm-gl"></div>' + (u ? '<img src="' + u + '" alt="本の表紙">' : '<span>📖</span>') + '<i class="hm-e"></i></div><div class="hm-li">' + BOOK.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</div></div><div class="hm-x"><div class="hm-ai">本の中の声は、AIが話しています</div><div class="hm-say" aria-live="polite"></div><div class="hm-in"></div></div></div>');
      X.bgm('title'); on('#bk', function () { back(); }); on('#hmo', unlock); light();
      if (!await X.linked()) return family(X.online() ? '' : '電波が無いみたい。');
      // 本の情報は、1冊に1回だけネットで調べて覚えておく。話しているうちに届くので、始まりは待たせない（だめでも、話だけで進む）
      look = info || !img ? null : X.call('hoInfo', [{ img: img }]).then(function (r) { if (!r || typeof r.found !== 'number') return; info = { found: r.found, by: String(r.by || ''), about: String(r.about || ''), src: (r.src || []).filter(function (u) { return /^https:\/\//.test(u); }) }; if (!title && r.title) title = r.title; return keep(); }).catch(function (e) { console.error(e); });
      if (me !== X.scene()) return; if (re) return reread('おかえり！ また会えて、うれしいよ。'); if (log.length) { ask = log[log.length - 1].next || '続きを聞かせて。'; say('待っていたよ！', X.kana(ask)); input(); } else { say('……だれか、そこにいるの？<br>ぼくは、この本の中にいるよ。', ''); send({}); }

      function light() { [].forEach.call(document.querySelectorAll('.hm-li span'), function (s, i) { s.classList.toggle('on', !!lit[i]); }); var g = $('.hm-bk'); if (g) g.style.setProperty('--g', lit.filter(Boolean).length); }
      function say(a, q) { $('.hm-say').innerHTML = (a ? '<p>' + a + '</p>' : '') + (q ? '<p class="q">' + q + '</p>' : '');  }
      function thinking() { $('.hm-in').innerHTML = '<div class="hm-th"><i></i><i></i><i></i> 聞いているよ</div>'; }
      // 答え方は、手で書く か 文字を打つ。どちらでも同じ
      function input(pad) {
        var h = $('.hm-in'); h.innerHTML = '<div class="tabs"><button class="noic' + (pad ? ' on' : '') + '" data-p="1">✏️ 手で書く</button><button class="noic' + (pad ? '' : ' on') + '" data-p="0">⌨️ 文字を打つ</button></div>' + (pad ? '<div class="hon-d hm-pd"></div>' : '<textarea maxlength="300" rows="3" placeholder="ここに書いてね"></textarea>') + '<div class="row c">' + (pad ? '<button data-u data-ic="↩️">1つ戻す</button>' : '') + '<button data-h data-ic="🔀">ちがう聞き方にして</button><button class="go" data-ok data-ic="💬" disabled>話す</button></div>';
        var ok = $('[data-ok]', h), P = pad && X.hon.pad($('.hm-pd', h), function (l) { ok.disabled = $('[data-u]', h).disabled = !l.length; }), tx = $('textarea', h); if (tx) tx.addEventListener('input', function () { ok.disabled = !tx.value.trim(); });
        on('[data-p]', function (q) { input(q.dataset.p === '1'); }, h); on('[data-u]', function () { P.undo(); }, h); on('[data-h]', function () { send({ help: 1 }); }, h); on('[data-ok]', function () { send(pad ? { ink: ink(P.lines) } : { t: tx.value.trim() }); }, h);
      }
      async function send(a) {
        if (busy) return; busy = true; thinking(); var r = null, why = ''; if (look && (a.t || a.ink)) await Promise.race([look, wait(WAIT)]); if (me !== X.scene() || par) return;
        try { r = await X.call('hoTalk', [{ img: img ? [img] : [], title: title, g: X.grade(), log: log.slice(-LOGMAX).map(function (z) { return { q: z.q, a: z.a }; }), ask: ask, a: a, lit: lit, info: info && info.found ? info : null, last: n >= VISIT - 1 }]); } catch (e) { console.error(e); why = String(e.message); } busy = false; if (me !== X.scene() || par) return;
        if (!r) return family(/LIMIT/.test(why) ? '今日は、たくさんお話ししたね。' : /NOLINK|KEY_NG|NOKEY|CREDIT|そのような|使えない|unknown|つながって/i.test(why) ? '' : '声が、うまく届かなかったみたい。', !/LIMIT/.test(why) && function () { thinking(); send(a); });
        if (r.title) title = r.title; if (r.fit && r.fit !== 'none') fit = r.fit;
        if (r.care) { log.push({ q: ask, a: a.t || r.heard || '' }); await keep(); $('.hm-say').innerHTML = '<p>' + X.kana(r.say) + '</p>'; $('.hm-in').innerHTML = '<div class="row c"><button class="go" data-n data-ic="⭕">わかった</button></div>'; return on('[data-n]', function () { back(); }); }
        if (a.t || a.ink) { n++; log.push({ q: ask, a: a.t || r.heard || '（読めなかった）', next: r.q }); } else if (log.length) log[log.length - 1].next = r.q;
        lit = lit.map(function (v, i) { return v || r.lit[i] ? 1 : 0; }); light(); ask = r.q; await keep(); if (me !== X.scene()) return;
        if (lit.every(Boolean)) { say(X.kana(r.say), ''); $('.hm-in').innerHTML = ''; root.Sound.play('get'); return born(); }
        if (n >= VISIT) {
          miss++; if (r.re || miss >= MISS) { re = true; await keep(); return me === X.scene() && reread(X.kana(r.say)); }
          await keep(); if (me !== X.scene()) return; say(X.kana(r.say), 'もう少しで出られそう！ だれが・何をして・どうなったかを、まとめて教えて。'); $('.hm-in').innerHTML = '<div class="row c"><button data-n data-ic="⏰">また今度</button><button class="go" data-m1 data-ic="💬">もう一度説明する</button></div>'; on('[data-m1]', function () { whole(!!a.ink); }); return on('[data-n]', function () { back(); });
        }
        say((a.ink && r.heard ? '<small>「<span class="noruby">' + esc(r.heard) + '</span>」だね。</small><br>' : '') + X.kana(r.say), X.kana(r.q)); input(!!a.ink);
      }
      // もう一度、はじめから終わりまでを1つにまとめて話す。うまく言えれば、1回で出てくる
      function whole(pad) { n = 0; ask = '本《ほん》のはじめから終《お》わりまでを教《おし》えて。だれが、何《なに》をして、どうなった？ あなたは、どう思《おも》った？'; say('', X.kana(ask)); input(pad); }
      // 話が本の話になっていない時は、読み直しをたのむ。読んできたら、まとめて話すところから
      function reread(t) {
        say(t, 'この本を、もう一度読んできてくれる？ 読んだら、また教えてね。ここで待っているよ。'); $('.hm-in').innerHTML = '<div class="row c"><button data-n data-ic="📖">読み直してくる</button><button class="go" data-r1 data-ic="🙋">読み直してきたよ</button></div>';
        on('[data-n]', function () { back(); }); on('[data-r1]', async function () { re = false; miss = 0; await keep(); if (me === X.scene()) whole(); });
      }
      // 読んでいるのに出てこない時に、おうちの人が出す
      async function unlock() {
        if (par || !await X.grown() || me !== X.scene() || par) return; if (await X.ask('この本を読んだと分かったら、<br>モンスターを出せます。', ['まだ出さない', 'モンスターを出す']) !== 1 || me !== X.scene() || par) return;
        par = 1; lit = [1, 1, 1]; light(); say('おうちの人が、教えてくれたよ！', ''); $('.hm-in').innerHTML = ''; await keep(); if (me === X.scene()) born(!log.length);
      }
      function keep() { return X.put(b, { talk: log, lit: lit, title: title, info: info, fit: fit, miss: miss, re: re ? 1 : 0, par: par }).catch(function (e) { console.error(e); }); }
      // AIの声が使えない時は、おうちの人に話す。大人が確かめて、同じように出てくる
      function family(why, again) {
        say(why, 'おうちの人に、この本の話をしてあげて。'); $('.hm-in').innerHTML = '<ul class="hm-u2"><li>だれ（何）が出てくる本？</li><li>どんなことがあった？ 何が分かった？</li><li>あなたは、どう思った？</li></ul><div class="row c">' + (again ? '<button data-a data-ic="🔄">もう一度</button>' : '') + '<button class="go" data-g data-ic="👪">話を聞いた（大人の人）</button></div>';
        on('[data-a]', function () { again(); }); on('[data-g]', async function () { if (await X.grown() && me === X.scene()) { par = 1; lit = [1, 1, 1]; light(); await keep(); if (me === X.scene()) born(true); } });
      }
      async function born(home) {
        var have = {}, z, r = null, L; S().l.forEach(function (m) { have[m.k] = 1; }); L = kinds().filter(function (k) { return !have[k.id]; }); if (!L.length) L = kinds();
        if (!home) { try { r = await X.call('hoBorn', [{ title: title, g: X.grade(), log: log.slice(-LOGMAX).map(function (q) { return { q: q.q, a: q.a }; }), list: L.map(function (k) { return [k.id, k.name, X.txt(k.id)]; }) }]); } catch (e) { console.error(e); } if (me !== X.scene()) return; }
        z = r && L.filter(function (k) { return k.id === r.id; })[0] || K.pick(L, b[0]); var m = K.born(X.s(), z, { b: b[0], t: title, n: r && r.name || z.name, q: r && r.line, w: r && r.skill || '本の力', f: r ? r.fav : K.hash(b[0]) % 5 }); await X.save(); if (me === X.scene()) await out(m, u, b); if (me === X.scene()) card(m);
      }
    }
    // 本が開いて、モンスターが飛び出す
    async function out(m, u, b) {
      var a = pic(m), o = el('<div class="ov mid hm-o"><div class="hm-op" style="--c:' + b[3] + '"><div class="hm-ry"></div><div class="hm-pg"></div><div class="hm-cv">' + (u ? '<img src="' + u + '" alt="">' : '') + '</div><img class="hm-mo" src="' + a.joy + '" alt=""></div></div>'); await X.load([a.joy, a.smile]); document.body.appendChild(o); root.Sound.play('charge'); await wait(700); o.classList.add('on'); await wait(700); root.Sound.play('win'); await wait(1500);
      var p = el('<div class="hm-nm"><h2>' + ty(m.k) + ' ' + esc(m.n) + '</h2>' + (m.q ? '<p>「' + X.kana(m.q) + '」</p>' : '') + '<p class="sub">得意な力：' + ICON[m.f] + ' ' + K.ST[m.f] + '</p><button class="go" data-ic="🤝">ファームへ</button></div>'); o.appendChild(p); await new Promise(function (ok) { $('button', p).addEventListener('click', function () { root.Sound.play('tap'); ok(); }); }); o.remove();
    }

    // ---- 勝ち抜き戦 ----
    function rank(r) { return K.RANK[r][0] === '名人' ? '名人戦' : K.RANK[r][0] + 'ランク'; }
    function rival(r, m) { var P = ['kodomo', 'hana', 'gaka', 'pati', 'yukiko', 'shonin', 'tsuri', 'yado', 'daiku', 'mise', 'hoshi', 'kajiya', 'tabi', 'hiko', 'dougu', 'sencho', 'gohan', 'kagu', 'kenshi', 'sensei', 'osa']; return 'img/people/' + P[(r * 3 + m) % P.length] + '_'; }
    function cup() {
      var h = S(), done = h.r >= K.RANK.length, r = Math.min(h.r, K.RANK.length - 1); if (h.f && !done) return ring();
      X.show(head('勝ち抜き戦') + '<div class="scr hm-cu" style="background-image:url(' + X.bg('stajiamu') + ')"><div class="hm-rk noruby">' + K.RANK.map(function (q, i) { return '<i class="' + (i < h.r ? 'ok' : i === h.r ? 'on' : '') + '">' + (i < h.r ? '🏆' : q[0]) + '</i>'; }).join('') + '</div>' + (done ? '<div class="panel c"><h2>🏆 名人になった！</h2><p>全部の相手に勝ったよ。もう一度、好きな子たちで いどめるよ。</p><button class="go" data-re data-ic="🔄">はじめから</button></div>'
        : '<h2 class="hm-h2">' + rank(r) + '</h2><div class="hm-rv">' + [0, 1, 2].map(function (i) { return '<div class="' + (i < h.m ? 'ok' : i === h.m ? 'on' : '') + '"><img src="' + rival(r, i) + (i < h.m ? 'joy' : 'idle') + '.webp" alt=""><b>' + (i < h.m ? '勝ち' : (i + 1) + '人目') + '</b></div>'; }).join('') + '</div><div class="row c"><button class="go" data-go data-ic="⚔️">いどむ</button></div>') + '</div>');
      X.bgm('town'); on('#bk', farm); on('[data-go]', function () { choose(); }); on('[data-re]', function () { h.r = h.m = h.x = 0; X.save(); cup(); });
    }
    // 相手の3体を見てから、出す子と順番を決める
    function choose() {
      var h = S(), n = Math.min(K.TEAM, h.l.length), fo = K.foes(h.r, h.m, h.x, kinds(), n), l = h.l.slice().sort(function (a, b) { return sum(b) - sum(a); }), pk = [];
      function sum(m) { return m.st[0] / 3 + m.st[1] + m.st[2] + m.st[3] + m.st[4]; }
      X.show(head('だれを出す？') + '<div class="scr hm-s"><div class="in2"><div class="hm-fo"><img src="' + rival(h.r, h.m) + 'idle.webp" alt="">' + fo.map(function (f) { return '<div>' + face(f.k, f.s, 'wild') + '' + ty(f.k) + ' ' + f.n + '<small>' + (f.st[1] >= f.st[2] ? '近くが得意' : '遠くが得意') + '</small></div>'; }).join('') + '</div><div class="hm-l2">' + l.map(function (m) { return '<button class="noic" data-m="' + m.i + '"><u></u>' + face(m.k, m.s || K.stage(m), 'smile', ' loading="lazy"') + '' + ty(m.k) + ' ' + esc(m.n) + '<small>' + (m.st[1] >= m.st[2] ? '近くが得意' : '遠くが得意') + '</small></button>'; }).join('') + '</div></div></div><div class="hm-b"><div class="row c"><button class="go" id="hmg" data-ic="⚔️" disabled>勝負！</button></div></div>');
      function put() { [].forEach.call(document.querySelectorAll('.hm-l2 [data-m]'), function (b) { var i = pk.indexOf(b.dataset.m); b.classList.toggle('on', i >= 0); b.firstChild.textContent = i < 0 ? '' : i + 1; }); $('#hmg').disabled = pk.length !== n; }
      on('#bk', cup); on('[data-m]', function (b) { var i = pk.indexOf(b.dataset.m); if (i >= 0) pk.splice(i, 1); else if (pk.length < n) pk.push(b.dataset.m); put(); }); if (h.l.length <= n) pk = l.map(function (m) { return m.i; }); put();
      on('#hmg', function () { if (X.late()) return X.ask('もうすぐ夜だ。<br>勝負は、また明日にしよう。', ['わかった']); h.f = K.start(pk.map(function (i) { return h.l.filter(function (m) { return m.i === i; })[0]; }), fo, type); X.save(); ring(true); });
    }

    // 試合の画面。B は毎回そのまま残すので、閉じても同じ所から続く
    async function ring(first) {
      var h = S(), B = h.f, r = h.r, U = [], base = 0, beats = X.beats, me = X.show('<div class="arena hm-a" style="background-image:url(' + X.bg('stajiamu') + ')"><div class="hm-cam"></div><div class="plate hm-p0"></div><div class="plate hm-p1"></div><div class="hm-ms"></div><button id="bt" class="bkb">' + X.BKI + '</button></div><div class="cmd"></div>'), ar = $('.arena'), cam = $('.hm-cam'), cmd = $('.cmd'), dead = function () { return me !== X.scene(); };
      on('#bt', async function () { T.pause(true); var i = await X.ask('もどる？<div class="sub">試合は、この続きから始められるよ。</div>', ['つづける', 'もどる', '試合をやめる']); if (dead()) return; T.pause(false); if (i === 1) farm(); if (i === 2) { delete h.f; X.save(); cup(); } });
      function size(w) { return Math.min(ar.clientHeight * 0.62, ar.clientWidth * 0.42) * [1.4, 1.2, 1][K.act(B, w).s - 1 || 0]; }   // 小さい姿は まわりの空きが多いので、大きめに出す
      function place() { if (dead()) return ro.disconnect(); var w = ar.clientWidth, H = ar.clientHeight, c = w * (B.far ? 0.23 : 0.33); base = H * 0.95; U.forEach(function (u, i) { if (!u) return; var s = size(i); u.style.cssText = 'width:' + s + 'px;height:' + s + 'px;top:' + (base - s) + 'px;left:' + ((i ? w - c : c) - s / 2) + 'px;transition:left .45s'; }); }
      function put(w) { var m = K.act(B, w), a = pic(m), u = el(X.unit(w ? 'foe' : '', { idle: w ? a.wild : a.smile, attack: a.attack, hit: a.hit, joy: a.joy, out: a.ko, lay: 1, wd: 1, flip: !w }, '')); if (U[w]) U[w].remove(); U[w] = u; cam.appendChild(u); place(); hud(); root.Sound.play('put'); return T.anim(u, [{ opacity: 0, transform: 'translateY(-30%)' }, { opacity: 1, transform: 'none' }], 320); }
      function hud() { [0, 1].forEach(function (w) { var m = K.act(B, w), l = w ? B.fo : B.me; $('.hm-p' + w).innerHTML = '<b>' + ty(m.k) + ' ' + esc(m.n) + '</b><div class="bar' + (w ? ' foe' : m.hp < m.st[0] * 0.3 ? ' low' : '') + '"><i style="width:' + m.hp / m.st[0] * 100 + '%"></i></div><div class="hm-gu">' + '<i class="on"></i>'.repeat(Math.floor(B.g[w])) + '<i></i>'.repeat(K.MAXG - Math.floor(B.g[w])) + '</div><div class="hm-ba">' + l.map(function (q) { return q.hp ? '●' : '○'; }).join('') + '</div>'; }); }
      function msg(t) { $('.hm-ms').textContent = t; }
      var ro = new ResizeObserver(place); ro.observe(ar); X.bgm(r > 4 ? 'boss' : 'battle'); await X.load([0, 1].reduce(function (l, w) { var a = pic(K.act(B, w)); return l.concat(w ? a.wild : a.smile, a.attack, a.hit); }, [])); if (dead()) return;
      if (first) await intro(); if (dead()) return; await put(1); await put(0); if (dead()) return;
      if (!X.s().seen.hm) { X.s().seen.hm = 1; X.save(); await X.talk([['相手をたおすと勝ち。', '間合いは2つ。近い技は「近い」時、遠い技は「遠い」時だけ使える。'], ['黄色い玉が、技を使う力。守ったり動いたりすると、早くたまる。'], ['玉が8つたまると「本の技」！', '相手がかまえたら「守る」がおすすめだ。']]); if (dead()) return; }
      while (!dead()) {
        var c = await pick(), z = null; if (dead() || !c) return; if (c.k in K.COST) { var q = await X.quiz(cmd, act(0, c.k)); if (dead()) return; if (!q) continue; c.pts = q.pts; } cmd.innerHTML = ''; z = await move(0, c); if (dead()) return; if (z === 'win') return over(true); if (z) { X.save(); continue; }
        await T.wait(350); if (dead()) return; var k = K.think(B, Math.random); z = await move(1, { k: k, pts: Math.random() < 0.88 ? 2 : 0 }); if (dead()) return; if (z === 'lose') return over(false); X.save();
      }
      async function intro() { var o = el('<div class="hm-vs"><img src="' + rival(r, h.m) + 'idle.webp" alt=""><b>' + rank(r) + ' 第' + (h.m + 1) + '試合</b></div>'); ar.appendChild(o); root.Sound.play('charge'); await T.wait(1500); o.remove(); }
      function act(w, k) { return k === 'near' ? '体当たり' : k === 'far' ? K.FAR[type(K.act(B, w).k)] : K.act(B, w).w; }
      function pick() {
        return new Promise(function (ok) {
          var sw = B.me.map(function (m, i) { return i; }).filter(function (i) { return i !== B.a && B.me[i].hp; }), k = B.far ? 'far' : 'near'; msg(K.ready(B) ? '相手が大技をかまえている！' : B.far ? '間合い：遠い' : '間合い：近い'); $('.hm-ms').classList.toggle('dg', K.ready(B));
          function dots(n) { return '<small class="hm-gu">' + '<i class="on"></i>'.repeat(n) + '</small>'; }
          function b(id, ic, t, n, ok2) { return '<button class="noic" data-k="' + id + '"' + (ok2 ? '' : ' disabled') + '><span>' + ic + ' ' + esc(t) + '</span>' + (n ? dots(n) : '') + '</button>'; }
          cmd.innerHTML = '<div class="hm-cm">' + b(k, B.far ? '🔮' : '💥', act(0, k), 3, K.can(B, 0, k)) + b('book', '📖', K.act(B, 0).w, 8, K.can(B, 0, 'book')) + b('move', B.far ? '👣' : '↩️', B.far ? '近づく' : 'はなれる', 0, true) + b('guard', '🛡️', '守る', 0, true) + (sw.length ? b('swap', '🔁', '交代', 0, true) : '') + '</div>';
          on('[data-k]', async function (q) { var id = q.dataset.k; if (id !== 'swap') return ok({ k: id }); cmd.innerHTML = '<div class="hm-cm">' + sw.map(function (i) { return '<button class="noic" data-s="' + i + '"><span>' + face(B.me[i].k, B.me[i].s || K.stage(B.me[i]), 'smile') + ' ' + esc(B.me[i].n) + '</span></button>'; }).join('') + '<button data-n data-ic="back">もどる</button></div>'; on('[data-s]', function (y) { ok({ k: 'swap', to: +y.dataset.s }); }, cmd); on('[data-n]', function () { pick().then(ok); }, cmd); }, cmd);
        });
      }
      async function move(w, c) {
        var m = K.act(B, w), d = K.act(B, 1 - w), name = c.k in K.COST ? act(w, c.k) : '', x = K.go(B, w, c.k, { pts: c.pts, to: c.to, beats: beats }), u = U[w], v = U[1 - w], s = size(1 - w), z = size(w); $('.hm-ms').classList.remove('dg');
        if (c.k === 'swap') { msg(m.n + '、交代！'); await put(w); }
        else if (c.k === 'move') { msg(m.n + 'は ' + (B.far ? 'はなれた' : '近づいた')); place(); root.Sound.play('tap'); hud(); await T.wait(620); }
        else if (c.k === 'guard') { msg(m.n + 'は 身を守っている'); root.Sound.play('guard'); hud(); await T.anim(u, [{ filter: 'none' }, { filter: 'brightness(1.5)' }, { filter: 'none' }], 520); }
        else {
          msg(m.n + 'の ' + name + '！'); if (!X.still()) cam.classList.add(w ? 'z1' : 'z0'); X.pose(u, 'attack'); var A = [u.offsetLeft + z * (w ? 0.25 : 0.75), u.offsetTop + z * 0.62], P = [v.offsetLeft + s / 2 + (x.miss ? (w ? -1 : 1) * s * 0.5 : 0), v.offsetTop + s * 0.65, s * 0.8];
          if (c.k === 'near') { await T.anim(u, [{ transform: 'none' }, { transform: 'translateX(' + (w ? 14 : -14) + '%)', offset: 0.4 }, { transform: 'translateX(' + (w ? -45 : 45) + '%)' }], 420); if (dead()) return; if (!x.miss) root.Fx.hit(cam, { type: type(m.k), lv: 2, b: P, gy: base }); }
          else { if (c.k === 'book') root.Sound.play('charge'); if (x.miss) await T.wait(420); else await root.Fx.play(cam, { type: type(m.k), lv: c.k === 'book' ? 3 : 2, a: A, b: P, gy: base }); }
          if (dead()) return; cam.classList.remove('z0', 'z1'); if (x.miss) { root.Sound.play('guard'); msg(w ? 'さっと よけた！' : 'おしい！ 当たらなかった'); hud(); await T.wait(700); }
          else { root.Sound.play(c.k === 'book' ? 'big' : 'hit'); X.pose(v, 'hit'); hud(); var f = el('<div class="hm-n">' + x.dmg + '</div>'); f.style.left = v.offsetLeft + s / 2 + 'px'; f.style.top = v.offsetTop + s * 0.36 + 'px'; cam.appendChild(f); msg(x.guard ? '守りで へらした！' : x.times > 1 ? '相性ばつぐん！' : x.times < 1 ? '相性がよくない…' : '命中！'); await T.anim(v, [0, -5, 5, -5, 5, 0].map(function (q) { return { transform: 'translateX(' + q + '%)' }; }), 320); await T.wait(420); f.remove(); if (dead()) return; if (d.hp) X.pose(v, 'idle'); }
          X.pose(u, 'idle');
        }
        var e = K.next(B); if (!e) return ''; X.pose(v, 'out'); v.classList.add('out'); msg(d.n + 'は たおれた'); root.Sound.play(w ? 'guard' : 'win'); await T.wait(1100); if (dead() || e === 'win' || e === 'lose') return e; await X.load([pic(K.act(B, 1 - w)).attack]); await put(1 - w); return e;
      }
      async function over(win) {
        var m = h.m, up = K.end(X.s(), win); X.save(); X.pose(U[win ? 0 : 1], 'joy'); X.bgm(win ? 'win' : 'town'); cmd.innerHTML = ''; root.Sound.play('win');
        await X.ask(win ? '<img class="hm-rw" src="' + rival(r, m) + 'joy.webp" alt=""><b>' + (up ? '🏆 ' + rank(r) + ' 優勝！' : '勝った！') + '</b>' + (up ? '' : '<div class="sub">あと' + (3 - h.m) + '回勝つと優勝</div>') : '<b>いい勝負だった！</b><div class="sub">特訓して、もう一度いどもう。相手も同じところで待っているよ。</div>', ['次へ']); if (!dead()) cup();
      }
    }
    return { farm: farm, meet: meet, has: function (b) { return K.byBook(X.s(), b[0]); } };
  } };
})(this);
