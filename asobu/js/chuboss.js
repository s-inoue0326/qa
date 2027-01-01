// 中ボスの「わざ」（戦いの中に2回はさまる、知っている事を使う短い遊び）。中身は town.json の tale の mid、作りは README「中ボス」
//   Chu.play(P, 何回目か（0・1）, o) … 終わると { ok: 1回もまちがえなかったか }。画面が変わったら null。 o＝{ boss 相手の絵, small 字が読めない子, still 動きを止める, say(文), snd(音), gone() 画面が変わったか }
//   P.k＝jun 順番の石をふむ／muki 船を東西南北へ動かす／ate 体の部分がどの動物かを当てる。遊びを足す時は K に1つ足す
// 決まり：時間の制限なし・まちがえても減る物なし。1回目のまちがいは言葉のヒント、2回目は答えの所が光る（止まらない）。聞く事はいつも声で言う。字は付けたし（5歳は読めない）
(function (root) {
  'use strict';
  var css = '.chu{padding:10px;background:rgba(20,16,40,.86)}.chu .cb{display:flex;flex-direction:column;gap:8px;width:min(96vw,900px,138vh);max-height:100%}.chu .cs{position:relative;width:100%;height:min(58vh,70vw);min-height:180px;border:4px solid #fff;border-radius:18px;overflow:hidden;background:#3a3560 center/cover;box-sizing:border-box}'
    + '.chu .ct{display:flex;align-items:center;gap:10px;background:#fff8e6;border:3px solid #5a3b16;border-radius:16px;padding:8px 12px;color:#2b2340;font-size:22px;font-weight:800;line-height:1.5;min-height:96px;box-sizing:border-box}.chu .ct p{margin:0;flex:1}.chu .ct small{display:block;font-size:20px;color:#b4400c}.chu .cv{flex:none;width:52px;height:52px;padding:0;font-size:24px;background:#fff;border:3px solid #5a3b16}'
    + '.chu .cs *{box-sizing:border-box}.chu .cs button{position:absolute;padding:0;margin:0;background:none;border:0;box-shadow:none;min-width:0;min-height:0;transform:none}.chu .cs img{position:absolute;pointer-events:none;-webkit-user-drag:none}.chu .bz{right:1%;top:2%;height:46%;filter:drop-shadow(0 6px 6px rgba(0,0,0,.35))}'
    + '.chu .st{width:20%;aspect-ratio:1/.95;left:var(--x);bottom:var(--y)}.chu .st .d{left:0;bottom:0;width:100%}.chu .st .a{left:16%;bottom:33%;width:68%}.chu .st.on .d1,.chu .st .d2{visibility:hidden}.chu .st.on .d2{visibility:visible}.chu .hi{animation:chuhi 1s infinite alternate}@media all{.chu.st0 *{animation:none!important;transition:none!important}.chu.st0 .hi{filter:drop-shadow(0 0 10px #ffe14d) brightness(1.2)}}@keyframes chuhi{from{filter:none}to{filter:drop-shadow(0 0 10px #ffe14d) brightness(1.2)}}'
    + '.chu .sl{position:absolute;left:2%;top:4%;display:flex;gap:6px;background:rgba(255,248,230,.94);border-radius:14px;padding:6px 8px}.chu .sl i{position:relative;width:min(9.5vw,11vh,84px);aspect-ratio:.86;border-radius:10px;background:#e6dcc4;font:800 min(2.6vw,2.8vh,20px)/1.1 inherit;color:#2b2340;text-align:center;font-style:normal;display:flex;flex-direction:column;justify-content:flex-end;overflow:hidden}.chu .sl i.on{background:#ffe9a0}.chu .sl i.nx{outline:4px solid #ff9a2b}.chu .sl i img{left:8%;top:0;width:84%}.chu .sl small{display:block;font-size:.62em;line-height:1.1;margin-top:-1px}.chu .sl b{position:relative;background:rgba(255,248,230,.86);font-size:min(2.8vw,3vh,20px);line-height:1.25}'
    + '.chu .go2{align-self:center;min-width:220px;font-size:24px}.chu .mw{display:flex;gap:10px;align-items:center;justify-content:center}.chu .mw .cs{flex:1 1 0}.chu .sd{flex:none;display:flex;flex-direction:column;align-items:center;gap:6px}.chu .sd .bz{position:static;height:min(22vh,150px)}.chu .pd{position:relative;flex:none;width:min(34vw,300px,46vh);aspect-ratio:1}.chu .pd button{position:absolute;width:34%;height:34%;padding:0;margin:0;background:none;border:0;box-shadow:none;min-height:0;min-width:0}.chu .pd img{width:100%;height:100%;pointer-events:none;display:block}'
    + '.chu .bd{position:absolute;left:11%;top:14%;width:78%;height:72%;background:center/100% 100%}.chu .bd img.sh{width:19%;transition:left .45s,top .45s;z-index:3}.chu .bd img.sh.mvr{width:17%;margin:-1.5% 0 0 1%}.chu .bd img.rk{width:15%}.chu .bd img.fu{width:15%}.chu .dr{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800;color:#2b2340;background:rgba(255,248,230,.94);border-radius:10px;padding:1px 8px;font-size:min(4.4vw,4vh,30px);line-height:1.2;transform:translate(-50%,-50%);white-space:nowrap}.chu .dr r-b,.chu .dr ruby{line-height:1.6}'
    + '.chu .nb{position:absolute;left:50%;top:0;height:100%;transform:translateX(-50%)}.chu .nb .nu{position:static;height:100%;display:block;transition:filter .8s}.chu .hm{position:absolute;width:15%;aspect-ratio:1;margin:-7.5% 0 0 -7.5%;border-radius:50%;border:4px dashed #ffe14d;background:rgba(40,28,70,.55);color:#fff;font-weight:800;font-size:min(6vw,6vh,44px);display:flex;align-items:center;justify-content:center;animation:chuhi 1s infinite alternate}.chu .tg{position:absolute;display:flex;align-items:center;gap:4px;background:rgba(255,248,230,.95);border-radius:12px;padding:3px 10px 3px 4px;font-weight:800;font-size:min(3vw,3.2vh,22px);color:#2b2340}.chu .tg img{position:static!important;width:min(9vw,10vh,70px)}.chu .op{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.chu .op button{margin:0;padding:4px;display:flex;flex-direction:column;align-items:center;font-size:18px;background:#fff;color:#2b2340;text-shadow:none;border-color:#5a3b16;min-height:0}.chu .op img{height:min(13vh,17vw,110px);pointer-events:none}.chu .op button.no{opacity:.28}'
    + '.chu .sk{position:absolute;left:5%;top:9%;width:78%;height:80%}.chu .hbs{width:min(15%,10.5vh);aspect-ratio:1;transform:translate(-50%,-50%)!important;z-index:3;min-width:41px}.chu .hbs img{left:0;top:0;width:100%}.chu .hbs b{position:absolute;left:0;right:0;top:50%;transform:translateY(-42%);font-size:min(4vw,3.6vh,28px);line-height:1;color:#2b2340;text-shadow:0 0 3px #fff}.chu .hbs .d2,.chu .hbs.on .d1{visibility:hidden}.chu .hbs.on .d2{visibility:visible}.chu .ln{height:min(2.6%,12px);transform-origin:0 50%;z-index:2;object-fit:fill}.chu .nm2{left:43%;bottom:1%;transform:translateX(-50%);font-size:min(6vw,5.4vh,38px);padding:4px 22px;z-index:5}'
    + '.chu .kz{position:absolute;left:4%;bottom:6%;width:76%;display:flex;flex-wrap:wrap;gap:1.5%;align-items:flex-end}.chu .kz i{position:relative;width:18%;aspect-ratio:1;transition:margin .4s}.chu .kz.many i{width:14.5%}.chu .kz img{left:0;top:0;width:100%;height:100%;object-fit:contain;transition:opacity .5s;filter:drop-shadow(0 3px 2px rgba(40,30,70,.45))}.chu .kz .no img{opacity:0}.chu .kz .us img{opacity:.38}.chu .nu4 button{min-height:min(13vh,96px)}.chu .nu4 b{font-size:min(9vw,7vh,48px);line-height:1.1}.chu .nu4 span{color:#d9485f;font-size:15px;line-height:1;letter-spacing:1px}'
    + '.chu .ck{position:absolute;left:50%;top:50%;height:92%;aspect-ratio:1;transform:translate(-50%,-50%)}.chu .ck img{left:0;top:0;width:100%;height:100%;transition:transform .3s}.chu .ck b{position:absolute;transform:translate(-50%,-50%);font-size:min(5.4vw,4.6vh,34px);line-height:1;color:#2b2340}.chu .ar{width:min(17%,16vh);aspect-ratio:1;bottom:8%}.chu .ar img{left:0;top:0;width:100%;height:100%;transform:rotate(-90deg)}.chu .ar[data-d="1"] img{transform:rotate(90deg)}.chu .cock{left:4%;bottom:6%;width:24%;z-index:4}.chu .cock{filter:drop-shadow(0 0 2px #2b4a6d) drop-shadow(0 0 2px #2b4a6d) drop-shadow(0 5px 5px rgba(0,0,0,.3))}.chu .cs:has(.sk) .bz{top:auto;bottom:14%;right:0;height:38%}'
    + '@media(orientation:landscape){.chu .st{width:15%;left:calc(1% + var(--i)*16.4%);bottom:9%}}@media(max-height:480px){.chu .st{width:13.5%;left:calc(1% + var(--i)*14.2%);bottom:5%}.chu .sd .bz{display:none}.chu{padding:4px}.chu .cb{gap:4px;width:min(96vw,150vh)}.chu .cs{height:56vh}.chu .ct{font-size:17px;min-height:64px;padding:3px 10px}.chu .ct small{font-size:16px}.chu .cv{width:42px;height:42px}.chu .op img{height:15vh}.chu .op button{flex-direction:row;justify-content:center;font-size:16px}.chu .go2{font-size:19px;min-height:44px;padding:4px 16px}}@media(orientation:portrait){.chu .mw{flex-direction:column}.chu .mw .cs{flex:none;width:100%;height:min(62vw,72vh - 240px)}.chu .sd{flex-direction:row;gap:6vw}.chu .sd .bz{height:min(30vw,22vh)}.chu .pd{width:min(48vw,28vh)}}@media(max-width:600px) and (orientation:portrait){.chu .cs{height:78vw}.chu .op{grid-template-columns:1fr 1fr}.chu .ct{font-size:20px}}';
  function el(h) { var d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  function pic(p) { return 'img/' + p + '.webp'; }
  function im(p, c, st) { return '<img class="' + (c || '') + '" src="' + pic(p) + '" alt=""' + (st ? ' style="' + st + '"' : '') + '>'; }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function mix(l, rnd) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor((rnd || Math.random)() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  var DIR = { n: [0, -1, '北', 0, '上'], s: [0, 1, '南', 180, '下'], e: [1, 0, '東', 90, '右'], w: [-1, 0, '西', 270, '左'] };
  // 船の道が、岩に当たらず、ますから出ないか（点検でも使う）。通ったますの並びを返す。だめなら null
  function road(r) { var p = r.at.slice(), o = [p.slice()]; for (var i = 0; i < r.go.length; i++) { var d = DIR[r.go[i]]; p[0] += d[0]; p[1] += d[1]; if (p[0] < 0 || p[0] > 4 || p[1] < 0 || p[1] > 2 || r.iwa.some(function (q) { return q[0] === p[0] && q[1] === p[1]; })) return null; o.push(p.slice()); } return o; }

  // X＝{ w 箱, st 絵の場所, tell(文, 声), miss(), ok() 画面がまだ同じか, tap(所) → 押した物 }
  var K = {
    // 順番の石：はじめに順番を見せ（声でも言う）、覚えたら、まざった石をその順にふむ
    jun: async function (X, r) {
      var n = r.l.length, all = mix(r.l.concat(r.x)), at = [[3, 38], [27, 32], [51, 38], [3, 6], [27, 0], [51, 6]], sl = el('<div class="sl' + (r.yo ? ' noruby' : '') + '"></div>'); X.st.appendChild(sl);
      function row(k, open) { sl.innerHTML = r.l.map(function (p, i) { return '<i class="' + (i < k || open ? 'on' : i === k ? 'nx' : '') + '">' + (i < k || open ? im(p[0]) + '<b>' + p[1] + (p[2] ? '<small>' + p[2] + '</small>' : '') + '</b>' : '<b>' + (i + 1) + '</b>') + '</i>'; }).join(''); }
      var B = all.map(function (p, i) { var b = el('<button class="st" aria-label="' + p[1] + '" style="--i:' + i + ';--x:' + at[i][0] + '%;--y:' + at[i][1] + '%;z-index:' + (2 + (i > 2 ? 2 : 0)) + '">' + im('chu/dai', 'd d1') + im('chu/dai_on', 'd d2') + im(p[0], 'a') + '</button>'); X.st.appendChild(b); b.p = p; b.hidden = true; return b; });
      var jun = r.l.map(function (p) { return p[2] ? (r.yo ? '' : p[1] + 'は、') + p[2] : p[1]; }).join('。') + '。'; X.more = ' ' + jun;   // 出題の間も、🔊で順番を聞き直せる
      row(0, true); X.tell(r.t); await X.next('おぼえた！'); if (!X.live()) return; row(0); B.forEach(function (b) { b.hidden = false; });
      X.tell(r.q); for (var k = 0, bad = 0; k < n;) {
        var b = await X.tap(B.filter(function (b) { return !b.classList.contains('on'); })); if (!b) return;
        if (b.p === r.l[k]) { B.forEach(function (x) { x.classList.remove('hi'); }); b.classList.add('on'); X.snd('put'); X.voice(b.p[2] || b.p[1]); X.pop(b); k++; bad = 0; row(k); X.back(k / n); if (k < n) X.tell(r.q, ''); }
        else { bad++; X.miss(b); row(k); X.hint(bad > 1 ? '光っている 「' + (r.yo ? r.l[k][2] : r.l[k][1]) + '」だよ。' : k ? '「' + (r.yo ? r.l[k - 1][2] : r.l[k - 1][1]) + '」の 次は どれかな？' : '「' + (r.yo ? r.l[0][2] : r.l[0][1]) + '」から 始まるよ。'); if (bad > 1) B.filter(function (x) { return x.p === r.l[k]; })[0].classList.add('hi'); }
      }
      await X.wait(500);
    },
    // 船を動かす：言われた方角の矢印を押す。地図はいつも、北が上・東が右
    muki: async function (X, r) {
      var CX = [11.2, 29.9, 48.9, 67.4, 86], CY = [15.9, 44.9, 74.3], bd = el('<div class="bd" style="background-image:url(' + pic(r.bd || 'chu/masu') + ')">' + r.iwa.map(function (p) { return im(r.rk || 'chu/iwa', 'rk', 'left:' + (CX[p[0]] - 7.5) + '%;top:' + (CY[p[1]] - 15) + '%'); }).join('') + (r.fu ? CY.map(function (y, j) { return CX.map(function (x, i) { return r.iwa.some(function (q) { return q[0] === i && q[1] === j; }) ? '' : im(r.fu, 'fu', 'left:' + (x - 7.5) + '%;top:' + (y - 13) + '%'); }).join(''); }).join('') : '') + im(r.mv || 'ehon/fune', 'sh' + (r.mv ? ' mvr' : '')) + '</div>'), sh = bd.querySelector('.sh'), p = r.at.slice(), hide = r.hide && !X.small;
      var mw = el('<div class="mw"></div>'), pd = el('<div class="pd">' + [['n', 33, 0], ['w', 0, 33], ['e', 66, 33], ['s', 33, 66]].map(function (d) { return '<button data-d="' + d[0] + '" aria-label="矢印" style="left:' + d[1] + '%;top:' + d[2] + '%"><img src="' + pic('chu/ya') + '" alt="" style="transform:rotate(' + DIR[d[0]][3] + 'deg)"></button>'; }).join('') + '</div>');
      var sd = el('<div class="sd"></div>'); X.st.before(mw); mw.appendChild(X.st); mw.appendChild(sd); if (X.bz) sd.appendChild(X.bz); sd.appendChild(pd); X.st.appendChild(bd); X.un = function () { mw.before(X.st); mw.remove(); };
      var SG = {}; [['n', 50, 7], ['s', 50, 93], ['e', 94.5, 50], ['w', 5.5, 50]].forEach(function (d) { SG[d[0]] = el('<div class="dr" style="left:' + d[1] + '%;top:' + d[2] + '%"></div>'); X.st.appendChild(SG[d[0]]); sign(d[0], !hide || d[0] === 'n'); });
      function sign(d, on) { SG[d].innerHTML = '<span>' + (on ? DIR[d][2] : '？') + '</span>'; }
      function face(d) { if (r.nf) return; sh.style.transform = d === 'w' ? 'scaleX(-1)' : d === 'e' ? 'none' : sh.style.transform; } face(r.go[0]);
      function put() { sh.style.left = CX[p[0]] - 9.5 + '%'; sh.style.top = CY[p[1]] - 19 + '%'; } put(); X.tell(r.t); await X.next('わかった！'); if (!X.live()) return; var bs = [].slice.call(pd.querySelectorAll('button'));
      for (var i = 0, bad = 0; i < r.go.length;) {
        var d = r.go[i], c = 1; while (r.n && r.go[i + c] === d) c++;   // r.n＝同じ方角を「2つ」とまとめて言い、1歩ごとに「あと 1つ」と言い直す。r.say＝方角を別の言い方で聞く
        if (!bad) { var cc = r.n && i && r.go[i - 1] === d ? ' あと ' + c + 'つ' : c > 1 ? ' ' + c + 'つ' : '';   // 1歩ごとに、ヒントを消して のこりの数を言い直す
          X.tell(X.small ? DIR[d][4] + 'へ' + cc + ' 進もう！ ' + DIR[d][4] + 'は、' + DIR[d][2] + 'だよ。' : r.say ? r.say[d] + 'へ 進もう！' : DIR[d][2] + 'へ' + cc + ' 進もう！'); } var b = await X.tap(bs); if (!b) return;
        if (b.dataset.d === d) { bs.forEach(function (x) { x.classList.remove('hi'); }); SG[d].classList.remove('hi'); p[0] += DIR[d][0]; p[1] += DIR[d][1]; face(d); put(); X.snd('put'); X.pop(b); sign(d, true); i++; bad = 0; X.back(i / r.go.length); await X.wait(480); if (!X.live()) return; }
        else { bad++; X.miss(b); sign(d, true); X.hint(X.small ? DIR[d][4] + 'の 矢印を おしてね。' : bad > 1 ? DIR[d][2] + 'は、' + DIR[d][4] + 'だよ。' : r.say ? r.say[d] + 'は、' + DIR[d][2] + 'だよ。' : SG[d].textContent === DIR[d][2] ? '光っている 「' + DIR[d][2] + '」の 字は どこかな？' : DIR[d][2] + 'は どちらかな？ 光っている 所だよ。'); Object.keys(SG).forEach(function (k) { SG[k].classList.toggle('hi', k === d); }); if (bad > 1) bs.filter(function (x) { return x.dataset.d === d; })[0].classList.add('hi'); }
      }
      await X.wait(400);
    },
    // 体あて：かげの怪物の、体の部分がどの動物かを当てる。当たるたびに姿が見えてくる
    ate: async function (X, r) {
      var nb = el('<div class="nb">' + im(r.pic, 'nu') + '</div>'), nu = nb.firstChild, op = el('<div class="op"></div>'), n = r.l.length; function lit(v) { nu.style.filter = 'brightness(' + v + ')'; } lit(r.from); X.st.appendChild(nb); X.w.querySelector('.cb').appendChild(op); X.un = function () { op.remove(); };
      if (r.koe) { X.tell(r.koe); X.snd('charge'); await X.next('つぎへ'); if (!X.live()) return; }
      for (var i = 0, bad = 0; i < n;) {
        var q = r.l[i], tag; if (!bad) { tag = el('<div class="hm" style="left:' + q.p[0] + '%;top:' + q.p[1] + '%">？</div>'); nb.appendChild(tag); op.innerHTML = ''; mix(q.o).forEach(function (o) { var b = el('<button>' + im(o[0]) + '<span>' + o[1] + '</span></button>'); b.v = o; op.appendChild(b); }); X.tell(q.q); }
        var bs = [].slice.call(op.children).filter(function (b) { return !b.disabled; }), b = await X.tap(bs); if (!b) return;
        if (b.v === q.o[0]) { X.snd('get'); X.voice(b.v[1]); tag.remove(); tag = el('<div class="tg" style="' + q.at + '">' + im(b.v[0]) + '<span>' + q.n + '</span></div>'); X.st.appendChild(tag); X.pop(tag); i++; bad = 0; lit(r.from + (r.to - r.from) * i / n); X.back(i / n); await X.wait(900); if (!X.live()) return; }
        else { bad++; X.miss(b); b.disabled = true; b.classList.add('no'); X.hint(q.h); if (bad > 1) [].forEach.call(op.children, function (x) { if (x.v === q.o[0]) x.classList.add('hi'); }); }
      }
      await X.wait(600);
    },
    // 星つなぎ：数の順に星を押すと、線がつながって星座になる。形は本物の星座（北が上）。r.step＝2 なら 2、4、6…（字の読めない子は、いつも 1、2、3…）
    hoshi: async function (X, r) {
      if (X.small && r.s) r = Object.assign({}, r, r.s); var sp = X.small ? 1 : r.step || 1, n = r.st.length, sk = el('<div class="sk"></div>'), LN = r.li.map(function (l) { var b = el(im('chu/bou', 'ln')); b.hidden = true; sk.appendChild(b); b.l = l; return b; }); X.st.appendChild(sk);
      var B = r.st.map(function (p, i) { var b = el('<button class="hbs" aria-label="' + (i + 1) * sp + '" style="left:' + p[0] + '%;top:' + p[1] + '%">' + im('chu/hoshi', 'd1') + im('chu/hoshi_on', 'd2') + '<b>' + (i + 1) * sp + '</b></button>'); sk.appendChild(b); return b; });
      function draw() { var w = sk.clientWidth, h = sk.clientHeight; LN.forEach(function (b) { var a = r.st[b.l[0]], c = r.st[b.l[1]], x = (c[0] - a[0]) * w / 100, y = (c[1] - a[1]) * h / 100; b.style.cssText = 'left:' + a[0] + '%;top:' + a[1] + '%;width:' + Math.hypot(x, y) + 'px;transform:translateY(-50%) rotate(' + Math.atan2(y, x) + 'rad)'; }); }
      draw(); addEventListener('resize', draw); X.un = function () { removeEventListener('resize', draw); }; X.tell(X.small && r.ts || r.t);
      for (var k = 0, bad = 0; k < n;) {
        var b = await X.tap(B.filter(function (b) { return !b.classList.contains('on'); })); if (!b) return X.un();
        if (b === B[k]) { B.forEach(function (x) { x.classList.remove('hi'); }); b.classList.add('on'); X.snd('put'); X.pop(b); k++; X.voice(k * sp + (X.small && k < n ? '。 つぎは、' + (k + 1) * sp + 'だよ。' : '')); bad = 0; LN.forEach(function (l) { if (l.l[0] < k && l.l[1] < k) l.hidden = false; }); X.back(k / n); if (k < n) X.tell(X.small && r.ts || r.t, ''); }
        else { bad += X.small ? 2 : 1; X.miss(b); X.hint(bad > 1 ? '光っている 「' + (k + 1) * sp + '」だよ。' : !k ? '「' + sp + '」から 始まるよ。' : (sp > 1 ? sp + 'ずつ ふえるよ。' : '') + '「' + k * sp + '」の 次は いくつかな？'); if (bad > 1) B[k].classList.add('hi'); }
      }
      var g = el('<div class="tg nm2">' + r.n + '</div>'); X.st.appendChild(g); X.snd('get'); X.pop(g); X.tell(r.done); await X.next('つぎへ'); X.un();
    },
    // かず：絵を見て、数を4つから選ぶ。r.all＝全部の数、r.on＝今ある数（残りは、ヒントの時に うすく見える）。r.away＝はじめは全部あり、少しして へる。r.div＝1段目の数（全部の半分）。ヒントで上と下の段を はなして見せる
    kazu: async function (X, r) {
      if (X.small && r.s) r = Object.assign({}, r, { div: 0 }, r.s); var g = el('<div class="kz' + (r.all > 10 ? ' many' : '') + '"></div>'), op = el('<div class="op nu4"></div>'), ans = r.o[0]; X.st.appendChild(g); X.un = function () { op.remove(); };
      for (var i = 0; i < r.all; i++) { var m = el('<i>' + im(r.it) + '</i>'); g.appendChild(m); if (i >= r.on && !r.away) m.className = 'no'; }
      if (r.away) { X.tell(r.t); await X.next('つぎへ'); if (!X.live()) return; [].slice.call(g.children, r.on).forEach(function (m) { m.className = 'no'; }); X.snd('dodge'); }
      X.w.querySelector('.cb').appendChild(op); r.o.slice().sort(function (a, b) { return a - b; }).forEach(function (v) { var b = el('<button aria-label="' + v + '"><b>' + v + '</b>' + (X.small ? '<span>' + '●'.repeat(v) + '</span>' : '') + '</button>'); b.v = v; op.appendChild(b); }); X.tell(r.q);
      for (var bad = 0; ;) {
        var b = await X.tap([].slice.call(op.children).filter(function (b) { return !b.disabled; })); if (!b) return;
        if (b.v === ans) break; bad++; X.miss(b); b.disabled = true; b.classList.add('no'); X.hint(bad > 1 ? '答えは、光っている 「' + ans + '」だよ。' : r.h); [].forEach.call(g.children, function (m, i) { if (m.className === 'no') m.className = 'us'; if (r.div) m.style.marginTop = i >= r.div ? '7%' : ''; }); if (bad > 1) [].forEach.call(op.children, function (x) { if (x.v === ans) x.classList.add('hi'); });
      }
      X.snd('get'); X.back(1); X.pop(b); [].forEach.call(g.children, function (m) { if (!r.away) m.className = ''; }); X.tell(r.done); await X.next('つぎへ');
    },
    // 時計：左右の矢印で針を動かし、言われた時刻に合わせて「これでいい！」。r.at・r.to＝[時, 分]。r.s＝字の読めない子の時刻（ちょうどの時刻だけ）
    tokei: async function (X, r) {
      if (X.small && r.s) r = Object.assign({}, r, r.s); var t = r.at[0] * 60 + r.at[1], to = r.to[0] * 60 + r.to[1], by = r.to[1] ? 30 : 60, ck = el('<div class="ck">' + im('chu/jiban') + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (n) { var a = n * Math.PI / 6; return '<b style="left:' + (50 + 30 * Math.sin(a)) + '%;top:' + (50 - 30 * Math.cos(a)) + '%">' + n + '</b>'; }).join('') + im('chu/bun', 'bn') + im('chu/hari', 'hr') + '</div>'), L = el('<button class="ar" data-d="-1" aria-label="もどす" style="left:3%">' + im('chu/ya') + '</button>'), Rr = el('<button class="ar" data-d="1" aria-label="すすめる" style="left:auto;right:' + (X.bz ? 3 : 3) + '%">' + im('chu/ya') + '</button>'), ok = el('<button class="go go2">これでいい！</button>');
      function put() { ck.querySelector('.hr').style.transform = 'rotate(' + t / 2 + 'deg) scale(.7)'; ck.querySelector('.bn').style.transform = 'rotate(' + t * 6 + 'deg) scale(.66)'; } function name(v) { return Math.floor(v / 60) + '時' + (v % 60 ? '半' : ''); }
      [ck, L, Rr].forEach(function (e) { X.st.appendChild(e); }); X.w.querySelector('.cb').appendChild(ok); X.un = function () { ok.remove(); }; put(); X.tell(r.q);
      for (var bad = 0; ;) {
        var b = await X.tap([L, Rr, ok]); if (!b) return;
        if (b !== ok) { t = Math.max(60, Math.min(12 * 60, t + b.dataset.d * by)); put(); X.snd('put'); X.pop(b); X.tell(r.q, ''); if (bad > 1) { L.classList.toggle('hi', t > to); Rr.classList.toggle('hi', t < to); ok.classList.toggle('hi', t === to); } continue; }
        if (t === to) break; bad++; X.miss(ck); X.hint(bad > 1 ? 'いまは ' + name(t) + 'だよ。光っている 矢印を おしてね。' : r.h); if (bad > 1) { L.classList.toggle('hi', t > to); Rr.classList.toggle('hi', t < to); }
      }
      ok.remove(); L.hidden = Rr.hidden = true; var c = el(im('ehon/niwatori', 'cock')); X.st.appendChild(c); X.snd('get'); X.pop(c); X.back(1); X.tell(r.done); await X.next('つぎへ');
    }
  };
  function play(P, turn, o) {
    if (!document.getElementById('chucss')) { var c = document.createElement('style'); c.id = 'chucss'; c.textContent = css; document.head.appendChild(c); }
    var r = P.l[turn], w = el('<div class="ov mid chu novb' + (o.still ? ' st0' : '') + '"><div class="cb"><div class="cs" style="background-image:url(' + pic(r.bg || P.bg) + ')"></div><div class="ct"><p></p><button class="cv" aria-label="もう一度 聞く">🔊</button></div></div></div>'), st = w.querySelector('.cs'), bz = r.nob ? null : el('<img class="bz" src="' + o.boss + '" alt="">'), miss = 0, last = '', cut = null; if (bz) st.appendChild(bz); document.body.appendChild(w);
    var X = { w: w, st: st, bz: bz, small: o.small, snd: o.snd, voice: o.say, live: function () { return !o.gone() && w.isConnected; }, wait: function (ms) { return wait(ms); },
      tell: function (t, v) { w.querySelector('.ct p').textContent = t; w.querySelector('.ct p').dataset.q = t; last = (v || t) + (X.more || ''); if (v !== '') o.say(X.more && t === r.t ? last : v || t); },
      hint: function (t) { var p = w.querySelector('.ct p'), h = p.querySelector('small'); if (h) h.remove(); h = document.createElement('small'); h.textContent = t; p.appendChild(h); o.say(t); last = (p.dataset.q || '') + ' ' + t + (X.more || ''); },   // 問いは残して、下に足す
      // 押されるまで待つ。画面が変わったら null
      tap: function (l) { return new Promise(function (ok) { var iv = setInterval(function () { if (!X.live()) end(null); }, 300); function on(e) { end(e.currentTarget); } function end(v) { clearInterval(iv); l.forEach(function (b) { b.removeEventListener('click', on); }); ok(v); } l.forEach(function (b) { b.addEventListener('click', on); }); }); },
      next: async function (t) { var b = el('<button class="go go2">' + t + '</button>'); w.querySelector('.cb').appendChild(b); await X.tap([b]); b.remove(); o.snd('tap'); },
      miss: function (b) { miss++; o.snd('put'); if (!o.still && b.animate) b.animate([0, -5, 0].map(function (v) { return { translate: '0 ' + v + 'px' }; }), 260); },
      pop: function (b) { if (!o.still && b.animate) b.animate([{ scale: 1 }, { scale: 1.16 }, { scale: 1 }], 320); },
      back: function (v) { if (bz) { bz.style.transition = 'transform .4s'; bz.style.transform = 'translateX(' + v * 14 + '%) scale(' + (1 - v * 0.12) + ')'; } } };   // 進むほど、相手があとずさりする
    w.querySelector('.cv').addEventListener('click', function () { o.say(last); });
    return K[P.k](X, r).then(function () { var live = X.live(); if (X.un && live) X.un(); w.remove(); return live ? { ok: !miss } : null; }, function (e) { if (X.un) X.un(); w.remove(); throw e; });
  }
  var Chu = { play: play, kinds: Object.keys(K), road: road };
  if (typeof module !== 'undefined') module.exports = Chu; else root.Chu = Chu;
})(typeof self !== 'undefined' ? self : this);
