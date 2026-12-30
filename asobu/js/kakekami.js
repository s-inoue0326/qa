// かけ算の文章題を、紙のプリントと同じ形で出す
//   絵ははじめから全部見せる。文は短く区切り、□を上から順に3つうめる（1まいの おさらに □こずつ → おさらは □まい → ぜんぶで □こ）
//   「1つ分」「いくつ分」とは言わない。外れても「ちがう」と言わず、絵のどこを見るかを光らせる。2回外れたら数えて見せて、次へ進む。ぜんぶの数だけは、教えずに たし算の形まで見せる
// Kakekami.open({ kz, KY, tap, ok, say, at（問題の箱）, miss(何番目, 入れた数) }) → Promise { done, m: [1つ目で外れた回数, 2つ目, 3つ目] }。絵は kakezu.js
(function (root) {
  'use strict';
  function open(o) {
    css(); return new Promise(function (ok) {
      var kz = o.kz, KY = o.KY || function (t) { return t; }, sr = /さら/.test(kz.ireru), I = sr ? 'おさら' : kz.ireru, M = Kakezu.na(kz), u = kz.tani, N = [kz.hitotsu, kz.ikutsu, kz.hitotsu * kz.ikutsu], at = 0, v = '', miss = [0, 0, 0], busy = false, tm = [], R = { done: false, m: miss };
      var d = document.createElement('div'); d.className = 'ov mid kko'; d.innerHTML = '<div class="panel kkp novb"><div class="kkt"><button data-kk="end">もどる</button></div><div class="kkg"></div><div class="kkl">'
        + line(0, ['1' + (sr ? 'まいの' : 'つの'), I + 'に', M + 'は'], u + 'ずつ。') + line(1, [I + 'は'], (sr ? 'まい' : 'つ') + ' あります。') + line(2, [M + 'は', 'ぜんぶで'], u + '。')
        + '</div><div class="kkw" aria-live="polite"></div><div class="kkk">' + ['1', '2', '3', '4', '5', '消す', '6', '7', '8', '9', '0', '決定'].map(function (k) { return '<button data-k="' + k + '"' + (k === '決定' ? ' class="go"' : '') + '>' + (k === '消す' ? 'けす' : k === '決定' ? 'きめる' : k) + '</button>'; }).join('') + '</div></div>';
      document.body.appendChild(d); var F = Kakezu.fig(d.querySelector('.kkg'), kz, {}), C = [].slice.call(d.querySelectorAll('.kkg .kzc')), W = d.querySelector('.kkw');
      d.querySelectorAll('.kkk button').forEach(function (b) { b.addEventListener('click', function () { press(b.dataset.k); }); }); d.querySelector('[data-kk=end]').addEventListener('click', end); go(0);
      var iv = o.at ? setInterval(function () { if (!o.at.isConnected) end(); }, 400) : 0;   // 問題の箱が消えたら（通信対戦が切れた時など）、いっしょに閉じる
      function line(i, l, z) { var e = l.pop(); return '<p data-i="' + i + '">' + l.map(function (w) { return '<span>' + w + '</span>'; }).join('') + '<span>' + e + '<b class="kkb k' + i + '"></b>' + z + '</span></p>'; }
      function box(i) { return d.querySelector('.kkb.k' + i); }
      function ato(f, ms) { tm.push(setTimeout(function () { if (d.isConnected) f(); }, ms)); }
      function end() { tm.forEach(clearTimeout); clearInterval(iv); if (!d.isConnected) return; F.off(); d.remove(); ok(R); }
      function mark(f) { C.forEach(function (c, i) { c.classList.toggle('kkon', f(i)); c.querySelectorAll('.kkn').forEach(function (e) { e.remove(); }); }); }
      function num(c, t, m) { var e = document.createElement('i'); e.className = 'kkn' + (m ? ' m' : ''); e.textContent = t; if (m) { e.style.left = parseFloat(m.style.left) + parseFloat(m.style.width) * .28 + '%'; e.style.top = parseFloat(m.style.top) + parseFloat(m.style.width) * .25 + '%'; } c.appendChild(e); }
      function go(i) { at = i; v = ''; busy = false; W.innerHTML = ''; mark(function () { return false; }); d.querySelectorAll('.kkl p').forEach(function (p, k) { p.className = k === i ? 'on' : k < i ? 'z' : ''; }); d.querySelector('.kkp').dataset.at = i; draw(); if (o.say) o.say([I + (sr ? ' 1まいに、' : ' 1つに、') + M + 'は 何こずつ？', I + 'は いくつ？', M + 'は ぜんぶで いくつ？'][i]); }
      function draw() { box(at).textContent = v; d.querySelector('[data-k="決定"]').disabled = !v; d.querySelector('[data-k="消す"]').disabled = !v; }
      function press(k) {
        if (busy) return; if (o.tap) o.tap(); if (k === '消す') v = v.slice(0, -1); else if (k === '決定') return v && kime(); else if (v.length < 2) v = v === '0' ? k : v + k; draw(); if (at < 2 && v) kime();   // はじめの2つは1けたなので、押したら決まる
      }
      function kime() {
        busy = true; if (+v === N[at]) { box(at).classList.add('ok'); if (at > 1) R.done = true; if (o.ok) o.ok(); return ato(function () { if (at < 2) go(at + 1); else end(); }, at < 2 ? 450 : 900); }
        miss[at]++; if (o.miss) o.miss(at, v); miru();
      }
      // 外れた時：見る所を光らせて、いっしょに数える。1・2つ目は、2回目で数を入れて先へ。3つ目は 4＋4＋4 まで見せる
      function miru() {
        v = ''; draw(); var i = at, n = i === 0 ? N[0] : N[1], ms = Math.max(170, 380 - n * 20), last = i < 2 && miss[i] > 1, t = '';
        if (i === 0) { mark(function (k) { return !k; }); var ms0 = C[0].querySelectorAll('.kzm'); say(I + ' 1' + (sr ? 'まい' : 'つ') + 'の 中《なか》だけ、かぞえよう。'); for (var a = 0; a < n; a++) (function (a) { ato(function () { num(C[0], a + 1, ms0[a]); if (o.tap) o.tap(); }, 500 + a * ms); })(a); }
        else { mark(function () { return false; }); say(i === 1 ? I + 'を かぞえよう。' : ''); for (var b = 0; b < n; b++) (function (b) { ato(function () { C[b].classList.add('kkon'); if (i === 1) num(C[b], b + 1); else { num(C[b], N[0]); C[b].lastChild.classList.add('z'); t += (b ? ' ＋ ' : '') + N[0]; W.innerHTML = '<b class="kks">' + t + '</b>'; } if (o.tap) o.tap(); }, 500 + b * ms); })(b); }
        ato(function () { if (last) { v = String(N[i]); draw(); box(i).classList.add('ok'); return ato(function () { go(i + 1); }, 900); } v = ''; draw(); busy = false; }, 700 + n * ms);
      }
      function say(s) { W.innerHTML = KY(s); if (o.say && s) o.say(s); }
    });
  }
  var put = false;
  function css() {
    if (put) return; put = true; var s = document.createElement('style'); s.textContent = '.kko{background:rgba(20,16,40,.72)}.kko .kkp{max-width:900px;width:96vw;height:min(96vh,860px);max-height:96vh;display:flex;flex-direction:column;gap:6px;overflow:hidden;padding:10px 16px;position:relative}.kkt{position:absolute;right:12px;top:8px;z-index:3}.kkt button{min-height:42px;font-size:16px;padding:3px 14px}.kkg{flex:1 1 0;min-height:90px;position:relative;background:#e9f0d6;border-radius:12px}'
      + '.kkl{display:grid;gap:4px;justify-content:center}.kkl p{margin:0;display:flex;flex-wrap:wrap;align-items:center;gap:2px 16px;font-size:clamp(20px,3vw,30px);font-weight:700;line-height:1.3;padding:3px 10px;border-radius:12px;color:#2b2340}.kkl span{white-space:nowrap;display:inline-flex;align-items:center;gap:8px}.kkb{display:inline-grid;place-items:center;width:1.9em;height:1.5em;border:3px solid #9cc7de;border-radius:8px;background:#fff;font-size:1.15em;line-height:1}.kkl p.on .kkb{border-color:#ff8a1f;box-shadow:0 0 0 5px #ffe0a8}.kkl .kkb.ok{border-color:#3fa650;color:#1d6b2b;background:#eefaf0}.kkl p:not(.on):not(.z){opacity:.72}'
      + '.kkw{min-height:1.7em;text-align:center;font-size:clamp(18px,2.6vw,24px);font-weight:700;color:#7a3a00}.kks{font-size:1.25em;color:#c2410c}.kkk{display:grid;grid-template-columns:repeat(6,1fr);gap:7px}.kkk button{min-height:54px;font-size:26px;padding:0}.kkk button[data-k="消す"],.kkk button[data-k="決定"]{font-size:19px}.kkg .kzc.kkon::after{content:"";position:absolute;inset:0;border:5px solid #ff8a1f;border-radius:16px;pointer-events:none}.kkg .kzc.kkon[data-t=sara]::after{top:34%}.kkg .kzc.kkon[data-t=hako]::after{top:23%}'
      + '.kkn{position:absolute;right:2px;top:2px;z-index:3;min-width:1.5em;height:1.5em;border-radius:1em;background:#0b57b0;color:#fff;font:800 18px/1.5 inherit;font-style:normal;text-align:center;pointer-events:none}.kkg .kzc[data-t=sara] .kkn:not(.m){top:29%}.kkg .kzc[data-t=hako] .kkn:not(.m){top:18%}.kkn.z{background:#c2410c}.kkn.m{right:auto;background:#c2410c;font-size:15px}'
      + '@media(max-width:560px),(max-height:480px){.kkn.m{font-size:11px;margin-top:5%}}@media(max-width:560px){.kko{padding:4px}.kko .kkp{padding:8px 8px 10px;width:100%}.kkl{justify-content:stretch}.kkl p{gap:2px 9px;font-size:20px;padding:2px 4px}.kkk button{min-height:50px}.kkk button[data-k="消す"],.kkk button[data-k="決定"]{font-size:15px;white-space:nowrap}.kkg{margin-top:46px}}@media(max-height:480px) and (orientation:landscape){.kko{padding:3px}.kko .kkp{max-width:none;height:98vh;max-height:98vh;display:grid;grid-template-columns:42% minmax(0,1fr);grid-template-rows:auto 1fr auto;padding:6px 10px;gap:4px 12px}.kkg{grid-row:1/4;grid-column:1;min-height:0}.kkl{grid-column:2;margin-top:44px;justify-content:start}.kkl p{font-size:19px;gap:2px 9px;padding:1px 6px}.kkw{grid-column:2;font-size:17px}.kkk{grid-column:2;gap:5px}.kkk button{min-height:46px;font-size:21px}}';
    document.head.appendChild(s);
  }
  root.Kakekami = { open: open };
})(this);
