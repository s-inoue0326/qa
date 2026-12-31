// かけ算の文章題を、紙のプリントと同じ形で出す
//   絵ははじめから全部見せる。文は短く区切り、□を上から順に3つうめる（1まいの おさらに □こずつ → おさらは □まい → ぜんぶで □こ）
//   「1つ分」「いくつ分」とは言わない。外れても「ちがう」と言わず、絵のどこを見るかを光らせる。2回外れたら数えて見せて、次へ進む。ぜんぶの数だけは、教えずに たし算の形まで見せる
// kz.ni（「1つ分の数」と「いくつ分」を2つとも答える問題）は、□が上の2つだけ
// Kakekami.open({ kz, KY, tap, ok, say, koe（九九の声を出すか）, at（問題の箱）, miss(何番目, 入れた数), kimari（さいごの□が合った時。すぐ呼ぶ）}) → Promise { done, m: [1つ目で外れた回数, 2つ目, 3つ目] }。絵は kakezu.js
(function (root) {
  'use strict';
  function open(o) {
    css(); yomi(); return new Promise(function (ok) {
      var kz = o.kz, ni = !!kz.ni, KY = o.KY || function (t) { return t; }, sr = /^お?(?:さら|\u76bf)$/.test(kz.ireru), I = sr ? 'おさら' : kz.ireru, M = Kakezu.na(kz), u = kz.tani, N = [kz.hitotsu, kz.ikutsu, kz.hitotsu * kz.ikutsu], at = 0, v = '', miss = [0, 0, 0], busy = false, tm = [], R = { done: false, m: miss };
      var d = document.createElement('div'); d.className = 'ov mid kko'; d.innerHTML = '<div class="panel kkp novb"><div class="kkt"><button data-kk="end">もどる</button></div><div class="kkg"></div><div class="kkl">'
        + line(0, ['1' + Kakezu.kzo(kz) + 'の', I + 'に', M + 'は'], Kakezu.tan(u, N[0]) + 'ずつ。') + line(1, [I + 'は'], Kakezu.kzo(kz) + ' あります。') + (ni ? '' : line(2, [M + 'は', 'ぜんぶで'], Kakezu.tan(u, N[2]) + '。'))
        + '</div><div class="kkw" aria-live="polite"></div><div class="kkk">' + ['1', '2', '3', '4', '5', '消す', '6', '7', '8', '9', '0', '決定'].map(function (k) { return '<button data-k="' + k + '"' + (k === '決定' ? ' class="go"' : '') + '>' + (k === '消す' ? 'けす' : k === '決定' ? 'きめる' : k) + '</button>'; }).join('') + '</div></div>';
      document.body.appendChild(d); var F = Kakezu.fig(d.querySelector('.kkg'), kz, {}), C = [].slice.call(d.querySelectorAll('.kkg .kzc')), W = d.querySelector('.kkw');
      d.querySelectorAll('.kkk button').forEach(function (b) { b.addEventListener('click', function () { press(b.dataset.k); }); }); d.querySelector('[data-kk=end]').addEventListener('click', end); root.addEventListener('resize', mawasu); go(0); if (o.koe) yoi(N[0], N[1]);
      var iv = o.at ? setInterval(function () { if (!o.at.isConnected) end(); }, 400) : 0;   // 問題の箱が消えたら（通信対戦が切れた時など）、いっしょに閉じる
      function line(i, l, z) { var e = l.pop(); return '<p data-i="' + i + '">' + l.map(function (w) { return '<span>' + w + '</span>'; }).join('') + '<span>' + e + '<b class="kkb k' + i + '"></b>' + z + '</span></p>'; }
      function box(i) { return d.querySelector('.kkb.k' + i); }
      function ato(f, ms) { tm.push(setTimeout(function () { if (d.isConnected) f(); }, ms)); }
      function end() { tm.forEach(clearTimeout); clearInterval(iv); root.removeEventListener('resize', mawasu); if (koe.a) { koe.a.onplaying = null; koe.p = false; koe.a.pause(); } if (!d.isConnected) return; F.off(); d.remove(); ok(R); }
      function mark(f) { C.forEach(function (c, i) { c.classList.toggle('kkon', f(i)); c.querySelectorAll('.kknum').forEach(function (e) { e.remove(); }); }); }
      function num(c, t, m) { var e = document.createElement('i'); e.className = 'kknum' + (m ? ' m' : ''); e.textContent = t; if (m) { e.style.left = parseFloat(m.style.left) + parseFloat(m.style.width) * .5 + '%'; e.style.top = parseFloat(m.style.top) + parseFloat(m.style.width) * .46 + '%'; } c.appendChild(e); }
      function go(i) { at = i; v = ''; busy = false; W.innerHTML = ''; mark(function () { return false; }); d.querySelectorAll('.kkl p').forEach(function (p, k) { p.className = k === i ? 'on' : k < i ? 'z' : ''; }); d.querySelector('.kkp').dataset.at = i; draw(); if (o.say) o.say([I + (sr ? ' 1まいに、' : ' 1つに、') + M + 'は いくつずつ？', I + 'は いくつ？', M + 'は ぜんぶで いくつ？'][i]); }
      function draw() { box(at).textContent = v; d.querySelector('[data-k="決定"]').disabled = !v; d.querySelector('[data-k="消す"]').disabled = !v; }
      function press(k) {
        if (busy) return; if (o.tap) o.tap(); if (k === '消す') v = v.slice(0, -1); else if (k === '決定') return v && kime(); else if (v.length < 2) v = v === '0' ? k : v + k; draw(); if (at < 2 && v) kime();   // はじめの2つは1けたなので、押したら決まる
      }
      function kime() {
        busy = true; if (+v === N[at]) { box(at).classList.add('ok'); if (at > 1 || ni && at) { R.done = true; if (o.kimari) o.kimari(); return ni ? namae() : shiki(); } if (o.ok) o.ok(); return ato(function () { go(at + 1); }, 450); }
        miss[at]++; if (o.miss) o.miss(at, v); miru();
      }
      // 3つとも合った：「3 × 2 ＝ 6」を大きく出し、「さん・にが・ろく」の声に合わせて 3→2→6 と光らせる（押した所で すぐ鳴らす。iPad は、押してから間があくと声が出ない）
      function shiki() {
        var a = N[0], b = N[1], w = wake(a, b), A = o.koe ? koe(a, b) : null, k = KOTAE[a - 1][b - 1] * 10, f = 80 + (k - 310) * (w[0].length / ((w[0] + w[1]).length || 2)), z = document.createElement('div'); clearShow();
        z.className = 'kkf'; z.innerHTML = [[a, w[0], '1'], ['×'], [b, w[1], '2'], ['＝'], [N[2], w[2], '3']].map(function (v) { return v.length < 2 ? '<b class="s">' + v[0] + '</b>' : '<span class="f f' + v[2] + '"><b>' + v[0] + '</b><small>' + v[1] + '</small></span>'; }).join('');
        d.querySelector('.kkk').replaceWith(z); d.querySelector('.kkp').classList.add('shi'); d.querySelector('.kkl p.on').className = 'z';
        function on(i) { z.querySelectorAll('.f').forEach(function (e, j) { e.classList.toggle('on', j === i); }); if (i === 0) mark(function (c) { return !c; }); else if (i === 1) { mark(function () { return true; }); C.forEach(function (c, j) { num(c, j + 1); }); } else { mark(function () { return false; }); d.querySelector('.kkg').classList.add('zen'); } }
        on(0); var hajime = function () { if (hajime.z) return; hajime.z = true; ato(function () { on(1); }, f); ato(function () { on(2); }, k); ato(end, k + 1900); };   // 声が鳴り出した時から数える。鳴らない時は、0.6秒で始める
        if (A && A.paused === false && A.readyState > 2) hajime(); else if (A) { A.onplaying = hajime; ato(hajime, 600); } else hajime();
      }
      // 「1つ分の数」と「いくつ分」を聞く問題（kz.ni）：2つ合ったら、入れた数に その名前を付けて見せる。ぜんぶの数は聞かれていないので出さない
      function namae() {
        var z = document.createElement('div'), T = ['1つ分《ぶん》の 数《かず》', 'いくつ分《ぶん》']; clearShow(); z.className = 'kkf ni'; z.innerHTML = [0, 1].map(function (i) { return '<span class="f f' + (i + 1) + '"><small>' + KY(T[i]) + '</small><b>' + N[i] + '</b></span>'; }).join('');
        d.querySelector('.kkk').replaceWith(z); d.querySelector('.kkp').classList.add('shi'); d.querySelector('.kkl p.on').className = 'z'; if (o.say) o.say(T[0] + 'は ' + N[0] + '、' + T[1] + 'は ' + N[1] + '。');
        function on(i) { z.querySelectorAll('.f').forEach(function (e, j) { e.classList.toggle('on', j === i); }); mark(function (c) { return i || !c; }); if (i) C.forEach(function (c, j) { num(c, j + 1); }); }
        on(0); ato(function () { on(1); }, 1800); ato(end, 4200);
      }
      function clearShow() { W.innerHTML = ''; }
      // 外れた時：見る所を光らせて、いっしょに数える。1・2つ目は、2回目で数を入れて先へ。3つ目は 4＋4＋4 まで見せる
      function miru() {
        v = ''; draw(); var i = at, n = i === 0 ? N[0] : N[1], ms = Math.max(170, 380 - n * 20), last = i < 2 && miss[i] > 1 && !(ni && i), t = '';
        if (i === 0) { mark(function (k) { return !k; }); ookiku(C[0], true); var ms0 = C[0].querySelectorAll('.kzm'); say(I + ' 1' + Kakezu.kzo(kz) + 'の 中《なか》だけ、かぞえよう。'); for (var a = 0; a < n; a++) (function (a) { ato(function () { num(C[0], a + 1, ms0[a]); if (o.tap) o.tap(); }, 500 + a * ms); })(a); }
        else { mark(function () { return false; }); say(i === 1 ? I + 'を かぞえよう。' : ''); for (var b = 0; b < n; b++) (function (b) { ato(function () { C[b].classList.add('kkon'); if (i === 1) num(C[b], b + 1); else { num(C[b], N[0]); C[b].lastChild.classList.add('z'); t += (b ? ' ＋ ' : '') + N[0]; W.innerHTML = '<b class="kkta">' + t + '</b>'; osameru(W.firstChild); } if (o.tap) o.tap(); }, 500 + b * ms); })(b); }
        ato(function () { if (i === 0) { mark(function () { return false; }); ookiku(C[0], false); } if (last) { v = String(N[i]); draw(); box(i).classList.add('ok'); return ato(function () { go(i + 1); }, 900); } v = ''; draw(); busy = false; }, (i ? 700 : 1300) + n * ms);
      }
      function osameru(e) { var w = e.getBoundingClientRect().width, m = W.clientWidth - 8; if (w > m) e.style.fontSize = Math.floor(parseFloat(getComputedStyle(e).fontSize) * m / w * 10) / 10 + 'px'; }   // 長いたし算は、1行に入る大きさにする
      // 数える1つ目だけを大きく見せる（小さい画面でも、1こずつ数えられるように）。数え終わったら もとの大きさ
      function ookiku(c, on) {
        d.querySelector('.kkg').classList.toggle('ooki', on); c.classList.toggle('kkz', on); if (!on) { c.style.transform = ''; return; }
        var G = d.querySelector('.kkg').getBoundingClientRect(), r = c.getBoundingClientRect(), z = c.querySelector('.kzm').offsetWidth || 1, k = Math.max(1, Math.min(48 / z, G.height * .96 / r.height, G.width * .96 / r.width));
        c.style.setProperty('--n', z * .34 + 'px'); c.style.transform = 'translate(' + (G.left + G.width / 2 - r.left - r.width / 2) + 'px,' + (G.top + G.height / 2 - r.top - r.height / 2) + 'px) scale(' + k + ')';
      }
      // 画面を回した時は、大きさを決め直す
      function mawasu() { if (!d.isConnected) return root.removeEventListener('resize', mawasu); var c = d.querySelector('.kkz'), e = W.querySelector('.kkta'); if (e) { e.style.fontSize = ''; osameru(e); } if (c) { c.style.transition = 'none'; c.style.transform = ''; F.fit(); ookiku(c, true); c.style.transition = ''; } }
      function say(s) { W.innerHTML = KY(s); if (o.say && s) o.say(s); }
    });
  }
  // さいごの式と、九九の声（かけ算道場と同じ声 dojo/koe/k<1つ分><いくつ分>.mp3・同じ読み dojo/kuku.json）。声が出なくても、字と光る順で分かる
  // KOTAE＝声の中で、答えの「ろく」が始まる時刻（100分の1秒。声を作り直したら測り直す）。IDX＝読みの、はじめの数の分
  var KOTAE = [[124,110,130,115,110,120,122,120,116],[115,115,113,97,79,82,94,97,77],[142,122,124,105,109,115,116,102,95],[128,114,94,87,94,97,102,94,92],[115,75,85,78,74,88,101,76,49],[138,86,103,92,95,104,110,93,46],[140,101,111,104,110,112,114,108,101],[139,91,101,98,91,103,109,55,48],[123,71,80,85,73,83,96,79,74]], IDX = [/^いん/, /^に/, /^(さ(?=ざ)|さぶ|さん)/, /^し/, /^(ごっ|ご)/, /^(ろっ|ろく)/, /^しち/, /^(はっ|はち)/, /^く/], YOMI = null;
  function yomi() { if (!YOMI) { YOMI = []; try { fetch('dojo/kuku.json').then(function (r) { return r.json(); }).then(function (j) { YOMI = j.yomi || []; }).catch(function () { YOMI = null; }); } catch (e) { YOMI = null; } } }
  function wake(a, b) { var t = YOMI && YOMI[a - 1] && YOMI[a - 1][b - 1], s = t && t.split(' '), m = s && IDX[a - 1].exec(s[0]); return m ? [m[0], s[0].slice(m[0].length), s[1]] : ['', '', '']; }   // 「さんにが ろく」→ さん・にが・ろく
  function koeSrc(a, b) { return 'dojo/koe/k' + a + b + '.mp3'; }
  // ゲームの中では、全体の音量と「小さい」「とても小さい」に合わせた大きさの声にする（clock.js の koe）。koe.w＝用意している間、koe.p＝用意ができたら鳴らす
  function yoi(a, b) { try { var A = koe.a = koe.a || new Audio(), u = koeSrc(a, b), Z = root.Sound && root.Sound.koe ? root.Sound : null, k = u + (Z ? Z.koeVol() : ''); if (koe.u !== k) { koe.u = k; A.preload = 'auto'; koe.w = koe.p = false; if (Z) { koe.w = true; Z.koe(A, u, function () { koe.w = false; if (koe.p) { koe.p = false; A.play().catch(function () {}); } }); } else A.src = u; } return A; } catch (e) { return null; } }   // 開いた時に読んでおく
  function koe(a, b) { var A = yoi(a, b); if (!A) return null; try { if (koe.w) koe.p = true; else if (A.currentTime) A.currentTime = 0; var p = A.play(); if (p && p.catch) p.catch(function () {}); } catch (e) { return null; } return A; }
  var put = false;
  function css() {
    if (put) return; put = true; var s = document.createElement('style'); s.textContent = '.kko{background:rgba(20,16,40,.72)}.kko .kkp{max-width:900px;width:96vw;height:min(96vh,860px);max-height:96vh;display:flex;flex-direction:column;gap:6px;overflow:hidden;padding:10px 16px;position:relative}.kkt{position:absolute;right:12px;top:8px;z-index:3}.kkt button{min-height:42px;font-size:16px;padding:3px 14px}.kkg{flex:1 1 0;min-height:90px;position:relative;background:#e9f0d6;border-radius:12px}'
      + '.kkl{display:grid;gap:4px;justify-content:center}.kkl p{margin:0;display:flex;flex-wrap:wrap;align-items:center;gap:2px 16px;font-size:clamp(20px,3vw,30px);font-weight:700;line-height:1.3;padding:3px 10px;border-radius:12px;color:#2b2340}.kkl span{white-space:nowrap;display:inline-flex;align-items:center;gap:8px}.kkb{display:inline-grid;place-items:center;width:1.9em;height:1.5em;border:3px solid #9cc7de;border-radius:8px;background:#fff;font-size:1.15em;line-height:1}.kkl p.on .kkb{border-color:#ff8a1f;box-shadow:0 0 0 5px #ffe0a8}.kkl .kkb.ok{border-color:#3fa650;color:#1d6b2b;background:#eefaf0}.kkl p:not(.on):not(.z){opacity:.72}'
      + '.kkw{min-height:1.7em;text-align:center;font-size:clamp(18px,2.6vw,24px);font-weight:700;color:#7a3a00}.kkta{display:inline-block;white-space:nowrap;font-size:1.25em;color:#c2410c}.kkk{display:grid;grid-template-columns:repeat(6,1fr);gap:7px}.kkk button{min-height:54px;font-size:26px;padding:0}.kkk button[data-k="消す"],.kkk button[data-k="決定"]{font-size:19px}.kkg .kzc.kkon::after{content:"";position:absolute;inset:0;border:5px solid #ff8a1f;border-radius:16px;pointer-events:none}.kkg .kzc.kkon[data-t=sara]::after{top:34%}.kkg .kzc.kkon[data-t=hako]::after{top:23%}'
      + '.kkg.zen{background:#fff3c4;box-shadow:inset 0 0 0 6px #ff8a1f}@media(min-width:700px) and (min-height:600px){.shi .kknum{font-size:24px}}.kkf{display:flex;align-items:center;justify-content:center;gap:clamp(6px,1.6vw,18px);min-height:115px;color:#2b2340}.kkf .f{display:grid;justify-items:center;min-width:2.6em;padding:4px 10px;border:4px solid #e3d8bd;border-radius:14px;background:#fff;font-weight:800;line-height:1.1}.kkf .f b{font-size:clamp(34px,6vw,54px)}.kkf .f small{font-size:clamp(17px,2.6vw,25px);min-height:1.2em;white-space:nowrap}.kkf .s{font-size:clamp(28px,5vw,44px)}.kkf .f1{color:#c2410c}.kkf .f2{color:#0b57b0}.kkf .on{border-color:#ff8a1f;background:#fff3c4;box-shadow:0 0 0 5px #ffe0a8}.kknum{position:absolute;right:2px;top:2px;z-index:3;min-width:1.5em;height:1.5em;border-radius:1em;background:#0b57b0;color:#fff;font-weight:800;font-size:18px;line-height:1.5;font-style:normal;text-align:center;pointer-events:none}.kkg .kzc[data-t=sara] .kknum:not(.m){top:29%}.kkg .kzc[data-t=hako] .kknum:not(.m){top:18%}.kknum.z{background:#c2410c}.kknum.m{right:auto;background:#c2410c;font-size:15px}'
      + '.kkg .kzc{transition:transform .25s}.kkg.ooki .kzc:not(.kkz){opacity:.18}.kkz{z-index:5}.kkz .kknum.m{font-size:var(--n,18px)}@media(min-width:561px) and (min-height:481px){.kkg .kzf{left:96px;right:96px}}@media(max-width:560px),(max-height:480px){.kknum:not(.m){font-size:13px;right:-3px;top:-3px}.kkg .kzc[data-t=sara] .kknum:not(.m){top:20%}.kkg .kzc[data-t=hako] .kknum:not(.m){top:14%}.kkg .kzc.kkon::after{border-width:3px}}@media(max-width:560px){.kko{padding:4px}.kko .kkp{padding:8px 8px 10px;width:100%}.kkl{justify-content:stretch}.kkl p{gap:2px 9px;font-size:20px;padding:2px 4px}.kkk button{min-height:50px}.kkk button[data-k="消す"],.kkk button[data-k="決定"]{font-size:15px;white-space:nowrap}.kkg{margin-top:46px}}@media(max-width:560px) and (max-height:700px){.kkg{margin-top:42px}.kkk button{min-height:44px}.kkl{gap:1px}.kkl p{font-size:18px;padding:1px 4px}.kko .kkp{gap:4px;height:98vh;max-height:98vh;padding:6px 8px}.kkt{top:4px}.kkt button{min-height:36px}}@media(max-height:480px) and (orientation:landscape){.kko{padding:3px}.kko .kkp{max-width:none;height:98vh;max-height:98vh;display:grid;grid-template-columns:42% minmax(0,1fr);grid-template-rows:auto 1fr auto;padding:6px 10px;gap:4px 12px}.kkg{grid-row:1/4;grid-column:1;min-height:0}.kkl{grid-column:2;margin-top:44px;justify-content:start}.kkl p{font-size:19px;gap:2px 9px;padding:1px 6px}.kkw{grid-column:2;font-size:17px}.kkk,.kkf{grid-column:2;gap:5px}.kkf .f{min-width:0;padding:2px 8px}.kkk button{min-height:46px;font-size:21px}}@media(max-height:380px) and (orientation:landscape){.kkl{margin-top:38px;gap:0}.kkl p{font-size:16px;padding:0 4px}.kkk{gap:4px}.kkk button{min-height:40px;font-size:19px}.kkk button[data-k="消す"],.kkk button[data-k="決定"]{font-size:13px;white-space:nowrap}}';
    document.head.appendChild(s);
  }
  root.Kakekami = { open: open };
})(this);
