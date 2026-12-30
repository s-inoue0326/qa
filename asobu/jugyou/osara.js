// かけ算の意味の 短い授業「おなじ かずずつ くばろう」（1つ分×いくつ分。約1分）。声と絵だけで進む。絵の部品は js/kakezu.js（fig・html）を そのまま使う
// Osara.play({ box, au, koe, dir, at, onAt(次の番号), sound(名前), img(名前) }) → { clear, at, log }
// 3つ：0＝いっしょに（客が見えている。1さら作って、みんなの分をならべる） 1＝ひとりで（数だけで作る。できたら客が来る） 2＝合う絵をえらぶ
// 決まり：順番は 1つ分→いくつ分（1つ分＝だいだい、いくつ分＝青）。作っている間は ぜんぶの数を言わない。ベルを押すまで合否を出さない
//   適当に押しても終わらない：1 は まちがい2回で うすい絵が出て、できても 別の数で もう1回。3回つづいたら「つづきは とっておくね」（at は そのまま）
//   責めない：赤い×・ゆれ・大きい音は無し。いまの数を言って、のせた物は そのまま残す
(function (root) {
  'use strict';
  var CSS = '.os{position:absolute;inset:0;overflow:hidden;display:flex;flex-direction:column;gap:8px;padding:8px 12px max(12px,env(safe-area-inset-bottom));background:#f9d9dc center bottom/cover;color:#2b2340;font-weight:700}.os button{font:inherit;color:inherit;touch-action:manipulation}'
    + '.os-h{flex:none;display:flex;align-items:center;justify-content:space-between}.os-x,.os-r,.os-b{border:3px solid #4a3a2a;border-radius:14px;background:#fff8e6;box-shadow:0 4px 0 rgba(0,0,0,.4);min-height:48px;padding:4px 16px;font-size:19px}.os-n{display:flex;gap:10px;padding-right:8px}.os-n b{font-size:34px;line-height:1;color:#fff;-webkit-text-stroke:2px #4a3a2a}.os-n .on{color:#ffcf2e}.os-n .now{transform:scale(1.25)}'
    + '.os-q{flex:none;display:flex;align-items:center;gap:12px;background:#fff;border:3px solid #4a3a2a;border-radius:16px;padding:8px 12px;min-height:104px}.os-r{flex:none;font-size:26px;padding:4px 12px}.os-t{flex:1;min-width:0;word-break:keep-all}.os-k{font-size:clamp(28px,5vmin,44px);line-height:1.2;font-weight:800}.os-k b,.os-k i{white-space:nowrap;font-style:normal}.os-s{font-size:clamp(18px,2.8vmin,25px);line-height:1.35}.os-m{flex:none;width:92px}.os-m .kzh{margin:0}.os i{font-style:normal;white-space:nowrap}.os .kz1{color:#c2410c}.os .kz2{color:#0b57b0}'
    + '.os-g{flex:1 1 0;min-height:0;position:relative}.os-c{position:absolute}.os-p{position:absolute;left:0;right:0;bottom:0;aspect-ratio:1}.os-p .kzf{inset:0}.os-i{position:absolute;left:12%;width:76%;top:0;aspect-ratio:1;overflow:hidden;transition:transform .35s,opacity .3s;transform-origin:50% 90%}.os-i img{position:absolute;width:200%;left:-50%;bottom:-8.6%;pointer-events:none}.os-i.no{opacity:0;transform:translateY(-14px)}.os-i.ha{transform:rotate(-9deg)}.os-i.ya{animation:osy .45s ease-out 2}@keyframes osy{50%{transform:translateY(-10%)}}'
    + '.os-c .kzc{transition:opacity .2s}.os-c.us .kzc{opacity:.4;pointer-events:none}.os-c .gh{opacity:.35}.os-p{transition:transform .18s}.os-c.hi .os-p{transform:scale(1.13);z-index:2}.os-c.ov .kzb{filter:grayscale(1) brightness(.82)}.os-c .om{filter:grayscale(1) brightness(.9)}.os-c.ov .os-p{animation:osv .7s ease-in-out infinite alternate}@keyframes osv{to{transform:translateY(7px)}}'
    + '.os-d{flex:none;display:flex;align-items:center;justify-content:center;gap:14px;height:140px;background:#fff8e6;border:3px solid #4a3a2a;border-radius:18px;padding:8px 12px}.os-d:empty{visibility:hidden}.os-y{flex:1;display:grid;grid-template-columns:repeat(8,minmax(0,72px));justify-content:center;gap:2px}.os-y.pl{grid-template-columns:repeat(3,minmax(0,116px));gap:6px}.os .os-a{position:relative;border:0;background:none;padding:0;min-width:0;min-height:44px;touch-action:none;aspect-ratio:1}.os-a>*{pointer-events:none}.os-a img{width:100%;display:block}.os-a.up>*{opacity:.25}.os-a .kzh{margin:0;display:block}.os-a .kzc{width:100%}'
    + '.os-b{flex:none;background:#ff8a1f;border-color:#7a3600;color:#fff!important;text-shadow:0 2px 0 #7a3600;font-size:23px;min-height:76px;padding:6px 18px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.2}.os-b span{font-size:36px;text-shadow:none}.os-b.lit{animation:osb .8s ease-in-out infinite alternate}@keyframes osb{to{transform:scale(1.07)}}.os-go{position:fixed;z-index:200;pointer-events:none;transform:translate(-50%,-60%)}.os-go img{width:100%;display:block}.os-go .kzh{margin:0;display:block}.os-go .kzc{width:100%}'
    + '.os-l{position:absolute;inset:0;display:grid;gap:10px;align-content:center;justify-content:center}.os .os-l button{display:flex;align-items:center;justify-content:center;border:4px solid #4a3a2a;border-radius:16px;background:#fff8e6;box-shadow:0 4px 0 rgba(0,0,0,.4);padding:6px;min-width:0}.os-l .ok{outline:6px solid #1c7a3e}.os-l .no{border-style:dashed}.os-l .kzh{margin:0 auto;display:flex;flex-wrap:wrap;justify-content:center;gap:0 6px}.os-l .kzc{margin-top:-16%;flex:none}.os-hd{position:absolute;z-index:5;font-size:54px;pointer-events:none;line-height:1;filter:drop-shadow(0 2px 2px rgba(0,0,0,.45))}'
    + '@media(max-width:480px){.os{padding:6px 8px 12px}.os-y{grid-template-columns:repeat(4,minmax(0,58px))}.os-m{width:76px}.os-q{gap:8px;padding:6px 8px;min-height:112px}.os-d{gap:8px;padding:8px;height:146px}.os-b{padding:6px 12px;font-size:20px}}'
    + '@media(max-height:480px) and (orientation:landscape){.os{display:grid;grid-template:auto auto minmax(0,1fr)/minmax(0,1fr) 40%;gap:6px 10px;padding:6px 10px}.os-h{grid-area:1/2}.os-q{grid-area:2/2;min-height:92px;padding:4px 8px;gap:8px}.os-g{grid-area:1/1/4/2}.os-d{grid-area:3/2;height:auto;padding:6px 8px}.os-y{grid-template-columns:repeat(4,minmax(0,50px))}.os-y.pl{grid-template-columns:repeat(3,minmax(0,70px))}.os.er{grid-template:auto minmax(0,1fr)/34% minmax(0,1fr)}.er .os-h{grid-area:1/1;align-items:flex-start}.er .os-q{grid-area:1/2;min-height:72px}.er .os-g{grid-area:2/1/3/3}.os-k{font-size:25px}.os-s{font-size:16px}.os-m{width:66px}.os-x{min-height:44px;font-size:17px}.os-b{font-size:18px;padding:4px 12px}}';
  var SAY = {}, AU = {}, GO = null, MU = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
  var KID = ['k022', 'k001', 'k061', 'k025', 'k006', 'k099'], TSU = [[3, 4], [4, 3], [5, 3], [3, 5]], ERA = [[5, 2], [2, 4], [6, 2], [2, 5], [4, 2]];
  function kz(h, n) { return { ireru: 'さら', mono: 'いちご', hitotsu: h, ikutsu: n, tani: 'こ', kazoe: 'まい', kiku: 'zenbu' }; }
  // 文と声。o.koe＝1つの紙にまとめた見本の時（{say, mp3}）
  function load(o) {
    if (GO) return GO; var u = function (n) { return fetch((o.dir || '') + n + (o.v || '')).then(function (r) { if (!r.ok) throw new Error(n + ' ' + r.status); return r; }); };
    GO = (o.koe ? Promise.resolve(o.koe) : u('osa.json').then(function (r) { return r.json(); })).then(function (a) {
      return Promise.all(a.say.map(function (x) { SAY[x[0]] = x[1]; return (a.mp3 ? Promise.resolve(new Blob([Uint8Array.from(atob(a.mp3[x[0]]), function (c) { return c.charCodeAt(0); })], { type: 'audio/mpeg' })) : u('koe/osa/' + x[0] + '.mp3').then(function (r) { return r.blob(); }).then(function (b) { return new Blob([b], { type: 'audio/mpeg' }); })).then(function (b) { AU[x[0]] = URL.createObjectURL(b); }).catch(function (e) { console.error(e); }); }));
    }); GO.catch(function () { GO = null; }); return GO;
  }
  function unlock(a) { a.src = MU; var p = a.play(); if (p && p.catch) p.catch(function () {}); }

  function play(o) {
    var res = { clear: false, at: Math.min(2, o.at || 0), log: [] }, dead = false, over, au = o.au || new Audio(), box = o.box, S = o.sound || function () {}, img = o.img || function (n) { return '../img/' + n + '.webp'; }, T = 0, last = [], cells = [], G, D, idle = 0, SP = root.OSSP || 1;
    if (!document.getElementById('oscss')) { var c = document.createElement('style'); c.id = 'oscss'; c.textContent = CSS; document.head.appendChild(c); } Kakezu.css();
    box.innerHTML = '<div class="os novb noic noruby"><div class="os-h"><button class="os-x">✕ やめる</button><div class="os-n" role="img" aria-label="あと いくつか"></div></div><div class="os-q"><button class="os-r" aria-label="もう1かい きく">🔊</button><div class="os-t"><div class="os-k"></div><div class="os-s" aria-live="polite"></div></div><div class="os-m"></div></div><div class="os-g"></div><div class="os-d"></div></div>';
    var W = box.firstChild; W.style.backgroundImage = 'url(' + img('bg/okashi_n') + ')'; G = $('.os-g'); D = $('.os-d');
    $('.os-x').onclick = function () { end(); }; $('.os-r').onclick = function () { if (last.length) say.apply(null, last); }; var ro = root.ResizeObserver ? new ResizeObserver(lay) : null; if (ro) ro.observe(G);   /* 下の箱の高さが変わっても、客の並びを合わせる */
    function $(s) { return W.querySelector(s); }
    function end() { if (dead) return; dead = true; T++; au.pause(); clearTimeout(idle); if (ro) ro.disconnect(); document.querySelectorAll('.os-go').forEach(function (e) { e.remove(); }); box.innerHTML = ''; over(res); }
    function wait(ms) { return new Promise(function (ok) { setTimeout(function () { if (!dead) ok(); }, ms / SP); }); }
    function paint(t) { return t.replace(/いま (\d)こ/, 'いま <b class="kz1">$1こ</b>').replace(/ぜんぶ (?=\d)/, 'ぜんぶ\u00a0').replace(/ だね/, '\u00a0だね').replace(/(\d)こずつ/g, '<b class="kz1">$1こずつ</b>').replace(/(\d)まい/g, '<b class="kz2">$1まい</b>').replace(/(\d) × (\d)/g, '<i><b class="kz1">$1</b> × <b class="kz2">$2</b></i>'); }
    // 声をつなげて言う。画面の文も同じ。新しい声が来たら前の声は止まる。言い終わったら解ける（声が出ない端末でも、文の長さだけ待って進む）
    async function say() {
      var l = [].slice.call(arguments), t = ++T; last = l; $('.os-s').innerHTML = paint(l.map(function (x, i) { return (SAY[x] || '') + (l[i - 1] === 'ima' && x[0] === 'm' ? '。' : ''); }).join(' ').replace(/ (?=に しよう|は、|だよ)/g, ''));
      for (var i = 0; i < l.length; i++) { await new Promise(function (ok) { var k = SP > 1 ? 0 : setTimeout(ok, 1500 + (SAY[l[i]] || '').length * 260); if (SP > 1) return setTimeout(ok, 30); var f = function () { clearTimeout(k); ok(); }; if (!AU[l[i]]) return; au.onended = f; au.src = AU[l[i]]; var p = au.play(); if (p && p.catch) p.catch(function () {}); }); if (t !== T || dead) return; }
    }
    // さわっている間の短い数え声（文は変えない・いまの案内も消さない）
    function kazoe(n) { T++; if (SP > 1 || !AU[n]) return; au.onended = null; au.src = AU[n]; var p = au.play(); if (p && p.catch) p.catch(function () {}); }
    function nav() { $('.os-n').innerHTML = [0, 1, 2].map(function (i) { return '<b class="' + (i < res.at ? 'on' : i === res.at ? 'now' : '') + '">★</b>'; }).join(''); }
    function dai(h, n) { $('.os-k').innerHTML = paint(h + 'こずつ' + (n ? '　' + n + 'まい' : '')); }
    function mihon(h) { $('.os-m').innerHTML = h ? Kakezu.html(kz(h, 1), { max: 92 }) : ''; $('.os-m').style.display = h ? '' : 'none'; }

    // ---- 客と おさらの場所 ----
    function lay() { var w = G.clientWidth, h = G.clientHeight - 14, n = cells.length, r = { s: 0, c: 1 }, g = 8; if (!n) return; for (var c = n === 3 ? 3 : 1; c <= n; c++) { var q = Math.ceil(n / c), s = Math.min((w - (c - 1) * g) / c, (h - (q - 1) * g) / q / 1.5, 230); if (s >= r.s) r = { s: s, c: c }; } var q2 = Math.ceil(n / r.c), H = r.s * 1.5; cells.forEach(function (e, i) { e.d.style.width = r.s + 'px'; e.d.style.height = H + 'px'; e.d.style.left = (w - r.c * r.s - (r.c - 1) * g) / 2 + i % r.c * (r.s + g) + 'px'; e.d.style.top = 7 + Math.max(0, (h - q2 * H - (q2 - 1) * g) / 2) + Math.floor(i / r.c) * (H + g) + 'px'; e.F.fit(); }); }
    function seats(n, h, show) {
      G.innerHTML = ''; cells = []; var k0 = Math.floor(Math.random() * KID.length);
      for (var i = 0; i < n; i++) (function (i) { var d = document.createElement('div'), e = { d: d, k: KID[(k0 + i) % KID.length] }; d.className = 'os-c'; d.innerHTML = '<div class="os-i' + (show ? '' : ' no') + '"><img alt="" src="' + img('kid/' + e.k + '_1_idle') + '"></div><div class="os-p"></div>'; G.appendChild(d); e.m = d.firstChild; new Image().src = img('kid/' + e.k + '_1_joy'); e.F = Kakezu.fig(d.lastChild, kz(h, 1), { max: 1, n: 0, fill: 0, tap: function () { if (e.tap) e.tap(); } }); cells.push(e); })(i); lay();
    }
    function kao(e, f) { var m = e.m.firstChild; m.src = img('kid/' + e.k + '_1_' + f); m.style.cssText = f === 'joy' ? 'width:266%;left:-83%;bottom:-11%' : ''; }
    // 山から つまむ・おす。f が true を返したら 置けた
    function tane(b, f) {
      var id = null, g, x0, y0; function mv(e) { g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px'; } function drop() { id = null; if (g) g.remove(); g = null; b.classList.remove('up'); }
      b.addEventListener('pointerdown', function (e) { if (id !== null || b.style.visibility) return; e.preventDefault(); id = e.pointerId; x0 = e.clientX; y0 = e.clientY; try { b.setPointerCapture(id); } catch (z) {} g = document.createElement('div'); g.className = 'os-go'; g.innerHTML = b.innerHTML; g.style.width = b.clientWidth * 1.2 + 'px'; document.body.appendChild(g); mv(e); b.classList.add('up'); hand(); });
      b.addEventListener('pointermove', function (e) { if (e.pointerId === id && g) mv(e); });
      b.addEventListener('pointerup', function (e) { if (e.pointerId !== id) return; var r = G.getBoundingClientRect(), t = Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) < 14; drop(); if (t || e.clientX > r.left - 20 && e.clientX < r.right + 20 && e.clientY > r.top - 20 && e.clientY < r.bottom + 10) f(b); });
      b.addEventListener('pointercancel', drop); b.addEventListener('click', function (e) { if (e.detail === 0) f(b); });
    }
    // しばらく さわらない時：手の絵が 山→おさらへ動いて見せ、案内をもう一度
    function hand(from, to, ids, ms) {
      clearTimeout(idle); var h = $('.os-hd'); if (h) h.remove(); if (!from) return;
      idle = setTimeout(function () { if (dead || !from.isConnected) return; var a = W.getBoundingClientRect(), p = from.getBoundingClientRect(), q = to.getBoundingClientRect(), e = document.createElement('div'); e.className = 'os-hd'; e.textContent = '👆'; W.appendChild(e); var X = function (r) { return r.left - a.left + r.width / 2 - 20 + 'px'; }, Y = function (r) { return r.top - a.top + r.height * .55 + 'px'; }; e.style.left = X(p); e.style.top = Y(p); if (e.animate) e.animate([{ left: X(p), top: Y(p) }, { left: X(p), top: Y(p), offset: .25 }, { left: X(q), top: Y(q), offset: .85 }, { left: X(q), top: Y(q) }], { duration: 1700, iterations: 3 }).onfinish = function () { hand(from, to, ids, 7000); }; if (ids) say.apply(null, ids); }, (ms || 9000) / SP);
    }
    // 1つでも のせたら、少し待って「できたら ベルを おしてね」。数が合ったかは 言わない（うすい絵に そろえた時だけ すぐ言う）
    function bel(ms) { hand(); if (ms) idle = setTimeout(function () { if (!dead) say('bell'); }, ms / SP); }
    function bell(f) { var b = document.createElement('button'), t0 = Date.now(); b.className = 'os-b'; b.innerHTML = '<span>🔔</span>できた'; b.onclick = function () { if (Date.now() - t0 < 500 / SP) return; t0 = Date.now(); hand(); f(); }; D.appendChild(b); return b; }

    // ① 1つ分を作る。返す物＝まちがえた回数。us＝はじめての所：手の絵を早めに出す
    function hitotsu(h, ids, us) {
      return new Promise(function (ok) {
        D.innerHTML = ''; var e = cells[0], k = 0, ng = 0, off = [], ghost = false, y = document.createElement('div'), b; y.className = 'os-y'; D.appendChild(y); e.F.set(1);
        e.tap = function () { if (!k) return; off.pop().style.visibility = ''; k--; S('tap'); put(); };
        for (var i = 0; i < 8; i++) { var s = document.createElement('button'); s.className = 'os-a'; s.setAttribute('aria-label', 'いちご'); s.innerHTML = '<img alt="" draggable="false" src="' + img('kakezu/ichigo') + '">'; y.appendChild(s); tane(s, function (s) { if (k > 7 || s.style.visibility) return; s.style.visibility = 'hidden'; off.push(s); k++; S('put'); put(); kazoe('ko' + k); }); }
        // うすい絵：足りない分は うすく、多い分は そのまま。並び方は できあがりの形に そろう
        function put() { e.F.fill(0, ghost ? Math.max(k, h) : k); if (ghost) e.d.querySelectorAll('.kzm').forEach(function (m, i) { m.classList.toggle('gh', i >= k); m.classList.toggle('om', i >= h); }); b.classList.toggle('lit', k > 0); if (k) bel(!ghost ? 4500 : k === h ? 700 : 0); else hand(y.querySelector('.os-a:not([style*=hidden])') || y, e.d, ids); }
        b = bell(function () {
          if (k === h) { S('get'); e.tap = null; D.innerHTML = ''; return ok(ng); }
          ng++; res.log.push(['h', h, k]); S('tap'); e.m.classList.add('ha'); setTimeout(function () { e.m.classList.remove('ha'); }, 1300); if (ng > 1) ghost = true; put();
          if (!k) say('mada', 'nose'); else if (ng > 1) say(k > h ? 'ooi' : 'usui'); else say('ima', 'ko' + k, 'zu' + h, 'shiyo');
        }); put(); say.apply(null, ids); hand(y.firstChild, e.d, us ? null : ids, us ? 2600 : 6500);
      });
    }
    // ② 同じ おさらを ならべる。きまった場所はなく、左から順に出る。さいごの おさらを さわると へる
    function ikutsu(h, n, ids, us) {
      return new Promise(function (ok) {
        D.innerHTML = ''; var k = 1, ng = 0, ghost = false, y = document.createElement('div'), b, s; y.className = 'os-y pl'; D.appendChild(y);
        cells.forEach(function (e, i) { e.tap = function () { if (i !== k - 1 || k < 2) return; k--; S('tap'); put(); }; });
        for (var j = 0; j < 3; j++) { var t = document.createElement('button'); t.className = 'os-a'; t.setAttribute('aria-label', 'おさら'); t.innerHTML = Kakezu.html(kz(h, 1), { max: 128 }); y.appendChild(t); tane(t, function () { if (k >= cells.length) return; k++; S('put'); put(); kazoe('ma' + k); }); s = s || t; }   // 山のおさらは へらない
        function put() { cells.forEach(function (e, i) { var on = i < k, g = ghost && i < n && !on; e.F.set(on || g ? 1 : 0); if (on || g) e.F.fill(0, h); e.d.classList.toggle('us', !!g); e.d.classList.toggle('ov', ghost && on && i >= n); }); b.classList.toggle('lit', k > 1); if (k > 1) bel(!ghost ? 4500 : k === n ? 700 : 0); else hand(s, cells[1].d, ids); }
        b = bell(function () {
          if (k === n) { S('get'); cells.forEach(function (e) { e.tap = null; }); D.innerHTML = ''; return ok(ng); }
          ng++; res.log.push(['i', n, k]); S('tap'); cells.forEach(function (e, i) { if (i >= k && i < n) { e.m.classList.add('ha'); setTimeout(function () { e.m.classList.remove('ha'); }, 1300); } }); if (ng > 1) ghost = true; put();
          if (ng > 1) say(k > n ? 'ooi' : 'usui'); else say('ima', 'ma' + k, 'ma' + n, 'shiyo');
        }); put(); mihon(0); say.apply(null, ids); hand(s, cells[1].d, us ? null : ids, us ? 4200 : 6500);
      });
    }
    // できあがり：客が来て、1さらずつ光る。ぜんぶの数と式は、ここで はじめて出す
    async function dekita(h, n, id) {
      cells.forEach(function (e, i) { if (i < n) { e.m.classList.remove('no'); kao(e, 'joy'); } }); D.innerHTML = ''; mihon(0); await wait(350);
      var m = /で、ぜんぶ (\d+)こ/.exec(SAY[id]); $('.os-k').innerHTML = paint(h + ' × ' + n) + (m ? ' ＝ ' + m[1] : ''); var p = say(id); for (var i = 0; i < n; i++) { cells[i].d.classList.add('hi'); await wait(330); cells[i].d.classList.remove('hi'); } await p; await wait(250); S('win'); cells.forEach(function (e, i) { if (i < n) e.m.classList.add('ya'); }); await say('kue'); await wait(300);
    }
    async function issho() { var h = 2, n = 3; nav(); dai(h); mihon(h); seats(n, h, true); say('os0'); await wait(3300); await hitotsu(h, ['zu2', 'nose'], true); await wait(200); dai(h, n); await ikutsu(h, n, ['min'], true); await dekita(h, n, 'x23'); return true; }
    async function hitori() {
      var l = TSU.slice().sort(function () { return Math.random() - .5; });
      for (var i = 0; i < 3; i++) {
        var h = l[i][0], n = l[i][1], a, b; nav(); dai(h, n); mihon(0); seats(6, h, false); D.innerHTML = ''; await say(i ? 'chigau' : 'kondo', 'zu' + h, 'ma' + n);
        a = await hitotsu(h, ['zu' + h, 'nose']); b = await ikutsu(h, n, ['ma' + n, 'fuya']); await dekita(h, n, 'x' + h + n); if (a + b < 2) return true;   // まちがい1回までは 自分の力。2回からは うすい絵を使ったので、別の数で もう1回
      }
      return false;
    }
    async function erabu() {
      var l = ERA.slice().sort(function () { return Math.random() - .5; });
      for (var i = 0; i < 3; i++) {
        var h = l[i][0], n = l[i][1], L = [[h, n], [n, h], [h, n + 1]].sort(function () { return Math.random() - .5; }); nav(); dai(h, n); mihon(0); cells = []; D.innerHTML = ''; D.style.display = 'none'; G.innerHTML = '<div class="os-l"></div>'; var d = G.firstChild;
        W.classList.add('er'); L.forEach(function (x) { var b = document.createElement('button'); b.setAttribute('aria-label', x[0] + 'こずつ ' + x[1] + 'まい'); b.innerHTML = Kakezu.html(kz(x[0], x[1]), { max: 200 }); d.appendChild(b); }); era(); addEventListener('resize', era);
        if (i) say('chigau', 'zu' + h, 'ma' + n, 'dore'); else say('zu' + h, 'ma' + n, 'dore'); last = ['zu' + h, 'ma' + n, 'dore'];
        var v = await new Promise(function (ok) { var t0 = Date.now(); [].forEach.call(d.children, function (b, j) { b.onclick = function () { if (Date.now() - t0 > 700 / SP) ok(j); }; }); }), x = L[v]; [].forEach.call(d.children, function (b) { b.onclick = null; });
        if (x[0] === h && x[1] === n) { S('get'); d.children[v].classList.add('ok'); $('.os-k').innerHTML = paint(h + ' × ' + n); await say('y' + h + n); removeEventListener('resize', era); D.style.display = ''; W.classList.remove('er'); return true; }
        res.log.push(['e', h + 'x' + n, x.join('x')]); S('tap'); d.children[v].classList.add('no'); await say('sore', 'zu' + x[0], 'ma' + x[1], 'dayo'); await wait(200);
        L.forEach(function (q, j) { if (q[0] === h && q[1] === n) d.children[j].classList.add('ok'); }); await say('zu' + h, 'ma' + n, 'kore'); await wait(700); removeEventListener('resize', era); D.style.display = ''; W.classList.remove('er');
      }
      return false;
      // 札の大きさ：おさらは3つの札とも同じ大きさ（大きさで えらばせない）。入る中で いちばん大きく
      function era() {
        var w = G.clientWidth, H = G.clientHeight, d = G.querySelector('.os-l'), O = { s: 0 }; if (!d) return;
        [1, 3].forEach(function (c) { var a = Math.min(w / c - 12, 640), b = (H - 10 - (3 / c - 1) * 10) / (3 / c); for (var s = 20; s < 170; s++) if (L.every(function (x) { var k = Math.min(x[1], Math.floor((a - 14) / (s + 6))); return k && Math.ceil(x[1] / k) * s * .84 + 22 <= b; }) && s > O.s) O = { s: s, c: c, a: a, b: b }; });
        var h2 = Math.min(O.b, 34 + O.s * .84 * Math.max.apply(null, L.map(function (x) { return Math.ceil(x[1] / Math.floor((O.a - 14) / (O.s + 6))); }))); d.style.gridTemplateColumns = 'repeat(' + O.c + ',' + O.a + 'px)';
        [].forEach.call(d.children, function (e, j) { var k = Math.floor((O.a - 14) / (O.s + 6)), n = L[j][1]; if (n === 4 && k === 3) k = 2; e.style.height = h2 + 'px'; e.firstChild.style.width = Math.min(k, n) * (O.s + 6) + 'px'; [].forEach.call(e.firstChild.children, function (c) { c.style.width = c.style.height = O.s + 'px'; }); });
      }
    }
    var P = new Promise(function (ok) { over = ok; });
    (async function () {
      while (!dead) {
        var ok = await [issho, hitori, erabu][res.at](); if (dead) return;
        if (!ok) { await say('mata'); return end(); }
        res.at++; if (o.onAt) o.onAt(res.at); nav(); if (res.at > 2) { res.clear = true; S('win'); D.innerHTML = ''; mihon(0); $('.os-k').textContent = '🎉'; seats(3, 3, true); cells.forEach(function (e) { e.F.set(1); e.F.fill(0, 3); kao(e, 'joy'); e.m.classList.add('ya'); }); await say('owa'); await wait(500); return end(); }
      }
    })();
    return P;
  }
  root.Osara = { play: play, load: load, unlock: unlock, kz: kz };
})(window);
