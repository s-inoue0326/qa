// 短い授業（声と動く絵）。いっしょに（1段ごとに たずねる）→ じぶんで3問 → おしまい。いつも同じ流れで、1本で1つのことだけ。
// Jugyou.play({ box: 画面いっぱいの箱, dir: このフォルダの場所, v: '?v=…', mode: 'all'（ふつう）か 'check'（次の日の1問）, fast: 先に1問ためせる・とばせる, sound(名), say(文)＝声が出ない時の代わり, onDone(結果) → 終わりに出すごほうびの文 })
//   終わったら結果 { mode, n: 解いた数, ok: 1回目に合った数, last: 最後の「数字だけ」が1回目に合った, w: [まちがえた答え] }、途中でやめたら null
// 決まり（README「短い授業」）：声と同じ所だけを動かす／たとえ話をしない／音楽と飾りの動きは無し／ながめるだけの所を作らず、1つ言ったら1つたずねて、答えるまで待つ／「わからない」をいつも選べる／「もう1かい」をいつも出す／まちがえても減らない・責めない／見るだけではコインを出さない
// 保存・通信・ゲームのことは何も知らない。声は jugyou/koe/（VOICEVOX:九州そら。表記を消さない）
(function (root) {
  'use strict';
  var L = null, M = null, AU = {}, SAY = {}, DONE = {}, KIT = {};   // DONE＝読みこんだ授業、KIT＝2本目からの授業の中身（<番号>.js が入れる）
  var CSS = '.jg{position:absolute;inset:0;display:grid;grid-template:"h h" auto "b b" minmax(0,1fr) "t c" auto "k k" auto/auto minmax(0,1fr);background:#eef3f7;color:#2b2340;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);font-weight:700}'
    + '.jg button{font:inherit;min-height:56px;padding:6px 18px;border:3px solid #4a3a2a;border-radius:12px;background:#fff8e6;color:#2b2340;box-shadow:0 4px 0 rgba(43,28,12,.45);font-size:20px;text-shadow:none}.jg button.go{background:#ff8a1f;border-color:#7a3600;color:#fff;font-size:26px;min-height:68px;padding:8px 34px;text-shadow:0 2px 0 #b85400}.jg button[hidden]{display:none}.jg button:disabled{opacity:.45;box-shadow:none}'
    + '.jgh{grid-area:h;display:flex;align-items:center;gap:8px;padding:8px 10px 4px}.jgh ol{display:flex;flex:1;min-width:0;gap:6px;margin:0;padding:0;list-style:none;justify-content:center}.jgh li{display:flex;align-items:center;gap:4px;padding:5px 10px;border-radius:12px;background:#dbe3ea;color:#5b6472;font-size:16px;white-space:nowrap}.jgh li i{font-style:normal;font-size:20px}.jgh li.on{background:#2b2340;color:#fff}.jgh li.dn{background:#bfe3c2;color:#22512a}.jgh li.dn i::after{content:"✓"}.jgh .few li:first-child{display:none}.jgh li.dn i{font-size:0}.jgh li.dn i::after{font-size:18px}'
    + '.jgb{grid-area:b;position:relative;min-height:0;display:flex;flex-direction:column;align-items:center;margin:4px 12px;background:#fff;border:3px solid #c9d3dc;border-radius:16px;overflow:hidden}.jge{flex:none;font-size:clamp(34px,7.4vmin,64px);line-height:1.25;padding-top:6px;letter-spacing:.04em;white-space:nowrap;min-height:1.35em}.jge b{display:inline-block;min-width:1.6em;border-bottom:5px solid #ff8a1f;text-align:center;color:#c24a00}.jgb svg{flex:1;min-height:0;width:100%}'
    + '.jge i{font-style:normal}.jge i.t,.jgb text.t{color:#b34700;fill:#b34700}.jge i.o,.jgb text.o{color:#1463ad;fill:#1463ad}.jgb text{font-weight:800;fill:#2b2340}.jgb .mid{text-anchor:middle}.cu{transition:transform .6s ease-in-out,opacity .4s}.jg.cut .cu{transition:none}.cu circle{fill:#4aa8ff;stroke:#174a7c;stroke-width:1.6}.cu path{fill:#a9d5ff;stroke:#174a7c;stroke-width:1.4}.cu text{font-size:17px;fill:#fff;stroke:#174a7c;stroke-width:3;paint-order:stroke;text-anchor:middle}.cu.x{opacity:.6}.sl{fill:none;stroke:#8b97a3;stroke-width:2.5;stroke-dasharray:5 4}.bg{fill:#ffe3c2;stroke:#b34700;stroke-width:3}.tg{fill:#b34700}.jgb text.tn{fill:#fff;font-size:17px;text-anchor:middle}.lit{fill:none;stroke:#e0195a;stroke-width:5}.jgw{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);white-space:nowrap;font-size:20px;background:#fff3bf;border-radius:12px;padding:6px 16px 10px;overflow:hidden}.jgw i{position:absolute;left:0;bottom:0;height:5px;width:100%;background:#ff8a1f;transform-origin:0 0;animation:jgw linear both}@keyframes jgw{to{transform:scaleX(0)}}.hit{fill:#fff;opacity:0;cursor:pointer}.jgte{pointer-events:none;animation:jgte .8s ease-in-out infinite alternate}@keyframes jgte{to{transform:translateY(-16px)}}.jgq .dk{font-size:19px!important;background:#e9eef3}'
    + '.jgt{grid-area:t;align-self:end;position:relative;width:clamp(96px,19vmin,170px);aspect-ratio:350/470;margin:0 0 4px 12px}.jgt img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 0;visibility:hidden}.jgt img.on{visibility:visible}'
    + '.jgc{grid-area:c;align-self:center;padding:6px 14px 6px 8px;min-width:0;display:flex;flex-direction:column;gap:10px}.jgs{background:#fff;border:3px solid #4a3a2a;border-radius:16px;padding:10px 16px;font-size:clamp(19px,3.3vmin,30px);line-height:1.45;min-height:3.5em;display:flex;align-items:center;word-break:keep-all;overflow-wrap:anywhere}.jgq{display:flex;gap:12px;flex-wrap:wrap;justify-content:center;width:100%}.jgn{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2;white-space:nowrap}.jgq:empty{display:none}.jgq .br{display:none;flex-basis:100%;height:0}.jgq button{font-size:32px;min-height:66px;min-width:min(92px,28%)}.jgq button.no{opacity:.35}'
    + '.jgk{grid-area:k;display:flex;gap:12px;flex-wrap:wrap;justify-content:center;align-items:center;align-content:center;padding:4px 12px 14px;min-height:78px}.jgp{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;width:100%;max-width:560px}.jgp button{min-width:0;padding:0;font-size:28px}.jg .jgp button[data-n=x]{font-size:17px;white-space:nowrap;padding:0}.jgp .w3{grid-column:span 3;font-size:24px;min-height:56px}'
    + '.jg0{position:absolute;inset:0;z-index:3;background:#eef3f7;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:16px;text-align:center;overflow:auto}.jg0 h2{margin:0;font-size:clamp(26px,5.4vmin,44px)}.jg0 img{height:min(30vh,250px)}.jg0 .pl{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;font-size:20px}.jg0 .pl span{background:#fff;border:3px solid #c9d3dc;border-radius:14px;padding:8px 14px}.jg0 .pl i{font-style:normal;display:block;font-size:34px;line-height:1.2}.jg0 .rw{font-size:26px}.jg0 .row2{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}.jg small.cr{color:#4f5866;font-size:13px;font-weight:600}'
    + '@media(max-width:560px){.jgh li{padding:5px 8px;font-size:14px}.jgh li span{display:none}.jgh li.on span{display:inline}.jg button{font-size:18px;padding:6px 12px}.jgt{width:84px;margin-left:6px}.jgk{padding-bottom:10px}.jg0{gap:12px;padding:12px}.jg0 img{height:22vh}.jg0 .pl{font-size:16px;gap:8px}.jg0 .pl span{padding:4px 10px}.jg0 .pl i{font-size:26px}}'
    + '.jgb.big{justify-content:center}.jgb.big .jge{font-size:clamp(44px,11vmin,100px)}.jgb.big svg{display:none}.jg .jgp button[data-ok]{white-space:nowrap;padding:0}'
    + '@media(orientation:portrait) and (min-height:900px){.jgk{min-height:236px}}'
    + '@media(orientation:landscape) and (min-height:621px){.jgq .br{display:block}.jgs{min-height:5.1em}.jgk{align-self:end}.jg{grid-template:"h h" auto "b t" auto "b c" auto "b k" minmax(0,1fr)/minmax(0,1fr) minmax(0,38%)}.jgt{justify-self:center;height:clamp(150px,30vh,240px);width:auto;margin:0}.jgc{padding:6px 14px}.jgb{margin-bottom:14px}.jgb.big .jge{font-size:min(12vmin,8.4vw)}}'
    + '@media(orientation:landscape) and (max-height:620px){.jg{grid-template:"h h" auto "b c" minmax(0,1fr) "b k" auto/minmax(0,1fr) minmax(0,42%)}.jgt{display:none}.jgh{padding:4px 10px 0}.jgk{min-height:0;flex-wrap:wrap;gap:8px;padding-bottom:8px}.jg button{min-height:46px;font-size:17px}.jgp .w3{font-size:18px;min-height:46px}.jgp button{font-size:22px}.jgs{padding:6px 12px;font-size:17px}.jgc{gap:6px}.jgq button{font-size:24px;min-width:70px;min-height:46px}.jg0{gap:8px}.jg0 img{height:22vh}.jg0:has(.jgr)>img{display:none}.jg0 .pl i{font-size:24px;display:inline}.jge{font-size:30px}}';
  // 筆算の形（2本目から。hako.js・kake.js が使う）
  var COL = '.jge.col{display:grid;grid-template-columns:repeat(4,1.15em);justify-items:center;align-items:center;line-height:1.14;padding:4px 10px 6px;letter-spacing:0;font-size:clamp(30px,6.6vmin,56px)}.jge.col i,.jge.col s{font-style:normal;text-decoration:none;position:relative}.jge.col .h,.jgb text.h{color:#1f7a3d;fill:#1f7a3d}.jge.col .up{font-size:.5em;height:1.5em;line-height:1.5em;color:#c2185b}.jge.col .cx::after{content:"";position:absolute;left:-.12em;right:-.12em;top:50%;height:.09em;background:#c2185b;transform:rotate(-32deg)}.jge.col hr{grid-column:1/5;width:100%;margin:2px 0;border:0;border-top:4px solid #2b2340}.jge.col u{text-decoration:none;min-width:.96em;min-height:1.14em;text-align:center;border-radius:8px;border:3px solid transparent}.jge.col .hl{background:#ffd84d;border-radius:8px;box-shadow:0 0 0 .1em #ffd84d}.jge.col u.h{color:#2b2340}.jge.col u.now{background:#fff3bf;border-color:#ff8a1f}';
  var T0 = { kuri: 'くりさがりの ひき算', hako: '3けたの ひき算', kake: 'かけ算の ひっ算' };   // 題名
  var STEP = [['two', '✋', 'いっしょに'], ['one', '✏️', 'じぶんで'], ['end', '🏁', 'おしまい']];
  var BEAT = root.JGT || 1200;   // 答えを押してから「そうです」までの間（ミリ秒）。JGT は点検を早く流す時だけ
  function rg(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  // ---- 声 ---- 1つの audio を使い回す（iPad は、さわった時に1回鳴らした物だけが、あとから自分で鳴らせる）
  // 授業の番号（o.id）ごとに、文 <番号>.json・声 koe_<番号>.json と koe/<番号>/・中身 <番号>.js。1本目の kuri だけは kuri.json・koe.json・koe/ で、中身はこのファイルの中。文の share は、1本目と同じ文と声を使う番号
  function load(o) {
    var D = o.dir, v = o.v || '', id = o.id || 'kuri', get = function (u) { return fetch(D + u + v).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r; }); }, json = function (u) { return get(u).then(function (r) { return r.json(); }); };
    var c = DONE[id] = DONE[id] || { AU: {}, SAY: {}, M: {} }, own = id !== 'kuri';
    return Promise.all([json(id + '.json'), json(own ? 'koe_' + id + '.json' : 'koe.json'), own ? json('kuri.json') : 0, own ? json('koe.json') : 0, own && !KIT[id] ? new Promise(function (ok, ng) { var x = document.createElement('script'); x.src = D + id + '.js' + v; x.onload = ok; x.onerror = function () { x.remove(); ng(new Error(id)); }; document.head.appendChild(x); }) : 0]).then(function (a) {
      var l = a[0].say.map(function (x) { return [x, a[1], own ? 'koe/' + id + '/' : 'koe/']; }); if (own) a[2].say.forEach(function (x) { if (a[0].share.indexOf(x[0]) >= 0) l.push([x, a[3], 'koe/']); });
      L = a[0]; M = c.M; AU = c.AU; SAY = c.SAY; l.forEach(function (y) { var x = y[0]; M[x[0]] = y[1][x[0]]; SAY[x[0]] = [x[0], x[1].replace(/(\d+の|\d+[がは]|きいろい) /g, '$1\u00a0').replace(/ × /g, '\u00a0×\u00a0')]; });   // 「10の ぼう」「1が 5こ」が、行のさかいで切れないように
      return Promise.all(l.map(function (y) { var n = y[0][0]; return c.AU[n] ? 0 : get(y[2] + n + '.mp3').then(function (r) { return r.arrayBuffer(); }).then(function (b) { c.AU[n] = { a: b }; }).catch(function (e) { console.error(e); }); }));   // 声が1つ読めなくても、字と絵で進む
    });
  }

  // 声の場所。ゲームの中では、全体の音量と「小さい」「とても小さい」に合わせた大きさにする（clock.js の koeData）
  function src(n) { var x = AU[n]; if (!x) return ''; if (root.Sound && root.Sound.koeData) return (AU[n] = root.Sound.koeData(x.a, x.u ? x : null)).u; if (!x.u) x.u = URL.createObjectURL(new Blob([x.a], { type: 'audio/mpeg' })); return x.u; }

  // ---- アメの絵 ---- 10こ入りの ふくろ と、ばらのアメ。st＝{ t: はじめの ふくろの数, o: はじめの ばらの数（5まで）, br: ふくろを1つ あけたか, g: わたす数（空の丸を出す）, tk: わたした数, pk: のこりを つめて ならべる }。形は st だけで決まる（もう1かい も、st を戻すだけ）
  // 数はいつも字でも出す（覚えておかなくてよいように）。たずねている間は、答えになる所だけ「？」にする（B.ask）
  var NS = 'http://www.w3.org/2000/svg';
  // さわる所を 指の絵で見せる（声が聞こえなくても分かるように）。hako.js・kake.js も使う
  root.JGte = function (g, x, y) { var t = document.createElementNS(NS, 'text'); t.setAttribute('x', x); t.setAttribute('y', y); t.setAttribute('font-size', 58); t.setAttribute('class', 'jgte'); t.textContent = '👆'; g.appendChild(t); };
  function Board(svg) {
    var cu = [], bags = [], out = [], B = { st: null }, q = '';   // out＝わたした アメの番号（わたした順）
    function mk(n, a, p, t) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; (p || svg).appendChild(e); return e; }
    function bagAt(i) { return [14 + i % 3 * 100, 48 + Math.floor(i / 3) * 122]; }
    function all() { return B.st.o + (B.st.br ? 10 : 0); }
    B.loose = function () { return all() - B.st.tk; }; B.bags = function () { return B.st.t - (B.st.br ? 1 : 0); };
    function num(c) { return c[1] === 'o' ? c[2] : B.st.br && c[1] === B.st.t - 1 ? B.st.o + c[2] : -1; }   // ばらの中の何番目か（ふくろの中なら −1）
    function rank(n) { var k = 0; for (var i = 0; i < n; i++) if (out.indexOf(i) < 0) k++; return k; }        // のこりの中の何番目か
    function spot(n) {                           // ばらの場所。はじめの ばらは1段目、あけた10こは その下の2段（3こに10こふえた、が見えるように）。st.pk＝のこりを つめて ならべる
      var i = B.st.pk ? rank(n) : n < B.st.o ? n : 5 + n - B.st.o; return [348 + i % 5 * 33, 68 + Math.floor(i / 5) * 38, 1];
    }
    function slot(m) { return [552 + m % 3 * 36, 68 + Math.floor(m / 3) * 38, 1, 1]; }
    function at(c) { var n = num(c); if (n < 0) { var p = bagAt(c[1]), k = c[2]; return [p[0] + 15 + k % 5 * 15.5, p[1] + 34 + Math.floor(k / 5) * 21, .62]; } var m = out.indexOf(n); return m < 0 ? spot(n) : slot(m); }
    B.set = function (st) {
      B.st = Object.assign({ br: 0, g: 0, tk: 0, pk: 0 }, st); q = ''; out = []; svg.setAttribute('viewBox', '0 0 660 300'); svg.setAttribute('preserveAspectRatio', 'xMidYMin meet'); svg.innerHTML = ''; cu = []; bags = [];
      mk('path', { d: 'M322 12V288M522 12V288', stroke: '#c9d3dc', 'stroke-width': 3 }); B.ht = mk('text', { 'class': 't', x: 16, y: 32, 'font-size': 25 }); B.ho = mk('text', { 'class': 'o', x: 338, y: 32, 'font-size': 25 }); B.hk = mk('text', { x: 532, y: 32, 'font-size': 18 }); B.sl = mk('g', {});
      for (var i = 0; i < B.st.t; i++) { var p = bagAt(i), g = mk('g', { 'class': 'bag' }); bags.push(g); mk('path', { 'class': 'bg', d: 'M' + (p[0] + 34) + ' ' + p[1] + 'h24l-5 12q35 2 35 24v34q0 12-12 12h-60q-12 0-12-12v-34q0-22 35-24z' }, g); mk('rect', { 'class': 'tg', x: p[0] + 20, y: p[1] + 74, width: 52, height: 24, rx: 8 }, g); mk('text', { 'class': 'tn', x: p[0] + 46, y: p[1] + 92 }, g, '10こ'); }
      for (i = 0; i < B.st.t; i++) for (var k = 0; k < 10; k++) add(i, k); for (k = 0; k < B.st.o; k++) add('o', k); B.over = mk('g', {}); B.hot = mk('g', {}); B.move();
    };
    function add(i, k) { var g = mk('g', { 'class': 'cu' }); mk('path', { d: 'M-9 0l-6-6v12zM9 0l6-6v12z' }, g); mk('circle', { r: 11 }, g); cu.push([g, i, k, mk('text', { y: 6 }, g, '')]); }
    function head() { B.ht.textContent = 'ふくろ ' + (q.indexOf('t') >= 0 ? '？' : B.bags() + 'つ'); B.ho.textContent = 'ばら ' + (q.indexOf('o') >= 0 ? '？' : B.loose() + 'こ'); B.hk.textContent = B.st.tk ? 'わたした ' + B.st.tk + 'こ' : B.st.g ? 'わたす ' + B.st.g + 'こ' : ''; }
    B.ask = function (k) { q = k || ''; head(); }; B.asked = function () { return q; };   // 'o'＝ばら、't'＝ふくろ、'ot'＝両方
    B.move = function (d) {
      Object.assign(B.st, d || {}); for (var n = all() - 1; out.length < B.st.tk; n--) if (out.indexOf(n) < 0) out.push(n);   // どれを わたすか決めていない分は、うしろから
      B.sl.innerHTML = ''; for (var m = B.st.tk; m < B.st.g; m++) mk('circle', { 'class': 'sl', cx: slot(m)[0], cy: slot(m)[1], r: 13 }, B.sl);
      cu.forEach(function (c) { var p = at(c); c[0].style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px) scale(' + p[2] + ')'; c[0].setAttribute('class', p[3] ? 'cu x' : 'cu'); }); bags.forEach(function (g, i) { g.style.display = B.st.br && i === B.st.t - 1 ? 'none' : ''; }); B.count(0); head();
    };
    // さわった所に いちばん近い アメを、1つ わたす
    B.give = function (e) {
      var m = svg.getScreenCTM().inverse(), x = e.clientX * m.a + m.e, y = e.clientY * m.d + m.f, best = -1, bd = 1e9; for (var n = 0; n < all(); n++) if (out.indexOf(n) < 0) { var p = spot(n), d = Math.pow(p[0] - x, 2) + Math.pow(p[1] - y, 2); if (d < bd) { bd = d; best = n; } }
      if (best < 0) return; out.push(best); B.move({ tk: out.length });
    };
    B.count = function (k) { cu.forEach(function (c) { var n = num(c), i = n < 0 || out.indexOf(n) >= 0 ? 99 : rank(n); c[3].textContent = i < k ? i + 1 : ''; }); };   // のこりのアメに、1から番号を付ける
    // 目じるし。声に出した所だけを、赤い線でかこむ
    var AREA = { bags: function () { var n = B.bags(); return n ? [8, 42, Math.min(3, n) * 100 + 2, n > 3 ? 230 : 112] : [0, 0, 0, 0]; }, bag: function () { var p = bagAt(B.bags() - 1); return [p[0] - 5, p[1] - 6, 104, 112]; }, loose: function () { var x = 0, y = 0, t = 999; for (var n = 0; n < all(); n++) if (out.indexOf(n) < 0) { var p = spot(n); x = Math.max(x, p[0]); y = Math.max(y, p[1]); t = Math.min(t, p[1]); } return x ? [328, t - 22, x - 305, y - t + 44] : [0, 0, 0, 0]; }, slot: function () { var n = B.st.g; return [532, 46, Math.min(3, n) * 36 + 6, Math.ceil(n / 3) * 38 + 6]; } };
    B.lit = function () { B.over.innerHTML = ''; Array.prototype.forEach.call(arguments, function (k) { var a = AREA[k](); if (a[2] > 10) mk('rect', { 'class': 'lit', x: a[0], y: a[1], width: a[2], height: a[3], rx: 12 }, B.over); }); };
    // さわれる所を1つ出す。小さいアメを1つずつねらわなくてよいように、かたまりごと さわれる
    B.tap = function (k, f, te) { B.hot.innerHTML = ''; if (!k) return; mk('rect', { 'class': 'hit', 'data-tap': k, x: k === 'bags' ? 0 : 324, y: 36, width: k === 'bags' ? 320 : 196, height: 262 }, B.hot).addEventListener('click', f); if (te) root.JGte(B.hot, k === 'bags' ? 110 : 420, 150); };
    return B;
  }

  function play(o) {
    var box = o.box, dead = false, held = false, rep = false, told = 0, skip = false, quietAt = Date.now(), au = new Audio(), quit, ends = new Promise(function (ok) { quit = function () { dead = true; au.pause(); au.removeAttribute('src'); ok('quit'); }; });
    if (!document.getElementById('jgcss')) { var c = document.createElement('style'); c.id = 'jgcss'; c.textContent = CSS; document.head.appendChild(c); }
    box.innerHTML = '<div class="jg noruby novb noic"><div class="jgh"><ol>' + STEP.map(function (x) { return '<li data-s="' + x[0] + '"><i>' + x[1] + '</i><span>' + x[2] + '</span></li>'; }).join('') + '</ol><button data-x>やめる</button></div><div class="jgb"><div class="jge"></div><svg role="img" aria-label="アメの絵"></svg></div><div class="jgt">' + ['sensei', 'sensei_t', 'sensei_joy'].map(function (n, i) { return '<img data-f="' + i + '" class="' + (i ? '' : 'on') + '" src="' + o.dir + n + '.webp" alt="">'; }).join('') + '</div><div class="jgc"><div class="jgs"></div></div><div class="jgk"></div></div>';
    var W = box.firstChild, $ = function (q) { return W.querySelector(q); }, B = Board($('svg')), K = null, S = function (n) { if (o.sound) o.sound(n); }, now = null, last = '', joy = false;
    function gone() { if (!dead && !box.isConnected) quit(); return dead; }
    // 「やめる」は1回きく（まちがえて さわっても消えないように）。きいている間は、声も時間も止める
    $('[data-x]').addEventListener('click', function () {
      if ($('.jgy')) return; S('tap'); var was = held; if (now) hold(true); held = true; var d = card('<h2>やめる？</h2><div class="row2"><button class="go" data-y="0">▶ つづける</button><button data-y="1">✕ やめる</button></div>'); d.classList.add('jgy');
      Array.prototype.forEach.call(d.querySelectorAll('button'), function (b) { b.addEventListener('click', function () { S('tap'); if (b.dataset.y === '1') return quit(); d.remove(); if (was) held = true; else hold(false); }); });
    });
    // 時間を待つ。「とめる」の間は進まない
    function wait(ms) { if (root.JGT) ms = Math.min(ms, root.JGT); return Promise.race([ends, new Promise(function (ok) { var t = 0, a = Date.now(), k = setInterval(function () { var n = Date.now(); if (!held && !document.hidden) t += Math.min(n - a, 200); a = n; if (gone() || t >= ms) { clearInterval(k); ok(); } }, 40); })]); }
    function face(i) { if (joy && !i) i = 2; Array.prototype.forEach.call(W.querySelectorAll('.jgt img'), function (m, j) { m.classList.toggle('on', j === i); }); }
    var FT = setInterval(function () { if (gone()) return clearInterval(FT); var t = now && !held && M[now.no] ? M[now.no].m[Math.floor(now.at() * 10)] === '1' : false; face(t ? 1 : 0); }, 70);
    // 1つの文を言う。cue＝[[文のどこまで来たら（0〜1）, すること], …]。声と絵を同じ時に動かすため、時間は声の進み方で見る。声が出ない時は、文の長さの時間で進む
    function say(no, cue, txt) {
      if (no[0] !== 'n') last = no; $('.jgs').dataset.no = no; var len = M[no].s, t0 = 0, a0 = Date.now(), real = false, i = 0, end = false; skip = false; cue = cue || []; $('.jgs').textContent = txt || SAY[no][1]; hold(false);
      now = { no: no, at: function () { return real ? au.currentTime : t0; } }; var me = now;
      if (AU[no]) { if (root.Sound && root.Sound.koeUse) root.Sound.koeUse(au, function () { return src(no); }); else au.src = src(no); au.onplaying = function () { if (me === now) real = true; }; au.onended = function () { if (me === now) end = true; }; sound(); } else if (o.say) o.say(SAY[no][1]);
      return Promise.race([ends, new Promise(function (ok) {
        var k = setInterval(function () {
          var n = Date.now(); if (!held && !document.hidden) t0 += Math.min(n - a0, 200) / 1000; a0 = n; if (gone() || me !== now) { clearInterval(k); return ok('cut'); } if (skip) { end = true; au.pause(); }
          var t = real ? au.currentTime : t0; while (i < cue.length && (end || t >= cue[i][0] * len)) cue[i++][1]();
          if (end || t0 > len * (real ? 2 : 1.05) + .3) { clearInterval(k); while (i < cue.length) cue[i++][1](); if (me === now) { now = null; quietAt = Date.now(); } ok(); }
        }, 50);
      })]);
    }
    function pic(on) { $('.jgb').classList.toggle('big', !on); }   // 絵を出すか、数字だけを大きく出すか
    // 声を鳴らす。端末が「さわるまで鳴らさない」と断った時は、そこで止めて「おとを だす」を出す（字が読めない子が、声なしで進んでしまわないように）
    function sound() { var p = au.play(); if (p && p.catch) p.catch(function (e) { if (e.name !== 'NotAllowedError' || !now || gone() || $('.jgn')) return; held = true; var b = document.createElement('button'); b.className = 'go jgn'; b.textContent = '🔊 おとを だす'; b.addEventListener('click', function () { b.remove(); hold(false); }); $('.jgb').appendChild(b); }); }
    // 言い終わるまで待つ所。とちゅうで「もう1かい きく」を押したら、言い直しが終わるまで進まない
    async function tell(no, cue, txt) { var r; told++; do { rep = false; r = await say(no, cue, txt); } while (r === 'cut' && rep && !gone()); told--; return r; }
    function away() { if (gone()) return document.removeEventListener('visibilitychange', away); if (document.hidden) au.pause(); else if (now && !held && AU[now.no]) sound(); }
    document.addEventListener('visibilitychange', away); W.addEventListener('pointerdown', function () { quietAt = Date.now(); });
    function hush() { now = null; au.pause(); }
    function hold(v) { held = v; if (now && AU[now.no]) { if (v) au.pause(); else if (au.paused && au.src) sound(); } var b = $('[data-h]'); if (b) b.innerHTML = v ? '▶ つづける' : '⏸\uFE0F とめる'; }
    function step(k, few) { $('.jgh ol').classList.toggle('few', !!few); var n = STEP.findIndex(function (x) { return x[0] === k; }); STEP.forEach(function (x, i) { $('[data-s=' + x[0] + ']').className = i < n ? 'dn' : i === n ? 'on' : ''; }); }
    function eq(a, b, z, typing) { if (K) return K.eq(a, b, z, typing); $('.jge').innerHTML = '<i class="t">' + Math.floor(a / 10) + '</i><i class="o">' + a % 10 + '</i> − ' + b + ' ＝ <b>' + (z == null ? '　' : typeof z === 'number' ? '<i class="t">' + Math.floor(z / 10) + '</i><i class="o">' + z % 10 + '</i>' : z) + '</b>'; }
    // 「かんがえて みよう」は出すが、答えは はじめから押せる（本人 12-29「考えてみてねの時もボタンを押せる方が早い」、12-30「音声は届かない」＝声の終わりを待たせない）。前の画面の2度押しだけ防ぐ
    function think(bs) {
      Array.prototype.forEach.call(bs, function (b) { b.disabled = true; }); setTimeout(function () { quietAt = Date.now(); Array.prototype.forEach.call(bs, function (b) { b.disabled = false; }); }, root.JGT ? 60 : 500);
    }
    // 押す物を出して、押されるのを待つ
    function press(sel, html, ok) { $(sel).innerHTML = html; if (sel === '.jgq') think($(sel).querySelectorAll('button'));
      return Promise.race([ends, new Promise(function (f) { Array.prototype.forEach.call($(sel).querySelectorAll('button'), function (b) { b.addEventListener('click', function () { if (gone()) return; S('tap'); f(b.dataset.v); }); }); })]); }

    // 場面を順に流す。まちがえた時の見せ直しで使う。「とめる」「もう1かい」は、ここで いつも出す
    async function roll(l, a, b) {
      var i = 0, jump = 0; B.set(l[0][1]); eq(a, b);
      $('.jgk').innerHTML = '<button data-r>↩ もう1かい</button><button data-h>⏸\uFE0F とめる</button><button data-f>⏩ すすむ</button>'; susumu();
      // もう1かい：今の場面の頭から。場面が始まってすぐ（1.5秒まで）なら、1つ前から
      $('[data-r]').addEventListener('click', function () { S('tap'); jump = now && now.at() < 1.5 && i > 0 ? -1 : 0; again = true; hush(); held = false; }); $('[data-h]').addEventListener('click', function () { S('tap'); hold(!held); });
      var again = false;
      while (i < l.length) {
        W.classList.add('cut'); B.set(l[i][1]); eq(a, b); void W.offsetWidth; await new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); }); W.classList.remove('cut');
        again = false; await say(l[i][0], l[i][2], l[i][3]); if (gone()) return; if (again) { i = Math.max(0, i + jump); continue; } await wait(l[i][3] ? 200 : 700); if (gone()) return; if (again) { i = Math.max(0, i + jump); continue; } i++;
      }
    }

    // ---- いっしょに ---- さわるまで待つ。声が終わって12秒さわらなければ、もう一度 言う（2回まで。cue＝その時に指す所）。それでも さわらなければ、help があれば「わからない」と同じに助ける
    function nudge(no, p, cue, help) {
      var done = false, n = 0, f, h = new Promise(function (ok) { f = ok; }), k = setInterval(function () { if (done || gone()) return clearInterval(k); if (now || held || document.hidden || Date.now() - quietAt < 12000) return; quietAt = Date.now(); if (n++ < 2) say(no, cue); else { clearInterval(k); if (help) f('?'); } }, 500);
      return Promise.race([p, h]).then(function (v) { done = true; clearInterval(k); return v; });
    }
    // いまの文を さいごまで進める（声を待たなくてよい。絵の動きは 終わりの形になる）
    function susumu() { $('button[data-f]').addEventListener('click', function () { if (held) hold(false); if (now) { S('tap'); skip = true; } }); }
    function again() { S('tap'); if (told) { rep = true; hush(); } else if (last) say(last); }
    function repeat() { $('.jgk').innerHTML = '<div class="jgq"></div><button data-r disabled>🔊 もう1かい きく</button><button data-f>⏩ すすむ</button>'; susumu(); var b = $('[data-r]'); setTimeout(function () { b.disabled = false; }, 500); b.addEventListener('click', again); }   // 前の画面のボタンの2度押しで動かないよう、すこし待つ
    // 1つ たずねて、答えるまで待つ。ちがう時・「わからない」の時は、why（絵で見せる）のあと、同じことを もう1回だけ聞く。返す物：1回で合ったか
    async function ask(no, list, right, yes, why, cue) {
      var qk = B.asked(); for (var n = 0; n < 2; n++) {
        B.ask(qk); say(no, cue); var v = await nudge(no, press('.jgq', list.map(function (x) { return '<button data-v="' + x + '">' + x + '</button>'; }).join('') + '<i class="br"></i><button class="dk" data-v="?">🤔 わからない</button>'), cue, !n); if (gone()) return false; hush();
        Array.prototype.forEach.call(W.querySelectorAll('.jgq button'), function (b) { b.disabled = true; b.classList.toggle('no', b.dataset.v !== v); });
        await wait(v === '?' ? 300 : BEAT); if (gone()) return false;
        if (v === right) { S('get'); B.ask(); await tell(yes); await wait(1000); $('.jgq').innerHTML = ''; B.lit(); return !n; }
        $('.jgq').innerHTML = ''; await why(); if (gone()) return false; await wait(500); B.count(0); if (!n) { await tell('re'); if (gone()) return false; }
      }
      B.ask(); B.lit(); return false;
    }
    // のこりのアメに番号を付けながら、声に出して数える
    async function count(n) { for (var k = 1; k <= n && !gone(); k++) { B.count(k); await tell('n' + k, 0, k + 'こ'); await wait(160); } }
    function openBag(no) { return nudge(no, Promise.race([ends, new Promise(function (ok) { B.tap('bags', function () { B.tap(); hush(); S('put'); B.lit(); B.move({ br: 1 }); B.ask('o'); ok(); }, true); })]), [[0, function () { B.lit('bags'); }]]); }
    function give(n, no) { return nudge(no, Promise.race([ends, new Promise(function (ok) { B.tap('loose', function (e) { if (B.st.tk >= n) return; B.lit(); B.ask('o'); B.give(e); var k = B.st.tk; if (k >= n) B.tap(); say('n' + k, 0, k + 'こ わたしました。' + (k < n ? 'あと ' + (n - k) + 'こ。' : '')).then(function () { if (k >= n) { B.move({ pk: 1 }); ok(); } }); }, true); })]), [[0, function () { B.lit('loose'); }]]); }
    // 1問を、いっしょに解く。文は1つずつ。返す物：1回で合わなかった所の数
    async function guide(p, a, b) {
      if (K) return K.guide(p, a, b);
      var T = Math.floor(a / 10), O = a % 10, M = O + 10, z = a - b, L = M - b, miss = 0, r; eq(a, b); W.classList.add('cut'); B.set({ t: T, o: O }); void W.offsetWidth; W.classList.remove('cut'); repeat();
      async function part(q) { if (!gone() && !await q) miss++; return gone(); }
      await tell(p + '1', [[0, function () { B.lit('bags', 'loose'); }]]); if (gone()) return; await wait(500);
      await tell(p + '2', [[0, function () { B.lit('bags'); }]]); if (gone()) return; await wait(500);
      await tell(p + '2b', [[0, function () { B.lit('loose'); }]]); if (gone()) return; await wait(700); B.lit();
      await tell(p + '3', [[.4, function () { B.move({ g: b }); B.lit('slot'); }]]); if (gone()) return; await wait(500);
      await tell('x3', [[0, function () { B.lit('bags'); }]]); if (gone()) return; await wait(500);
      if (await part(ask(p + '4', ['たりる', 'たりない'], 'たりない', p + '4y', function () { return tell(p + '4n', [[0, function () { B.lit('slot'); }], [.38, function () { B.lit('loose'); }], [.7, function () { B.lit('loose', 'slot'); }]]); }, [[0, function () { B.lit('loose'); }]]))) return;
      say('x4', [[.2, function () { if (!B.st.br) B.lit('bags'); }]]); await openBag('x4'); if (gone()) return; await wait(900);
      if (await part(ask('x5', [O, 10, M].map(function (x) { return x + 'こ'; }), M + 'こ', p + '5y', function () { B.ask(); return tell(p + '5n'); }, [[.3, function () { B.lit('loose'); }]]))) return;
      await tell('x6'); if (gone()) return; await wait(300); say(p + '6', [[.1, function () { if (!B.st.tk) B.lit('loose'); }]]); await give(b, p + '6'); if (gone()) return; await wait(700);
      if (await part(ask('x7', [L, b, M].sort(function (x, y) { return x - y; }).map(function (x) { return x + 'こ'; }), L + 'こ', p + '7y', async function () { B.lit(); await tell('x7n'); await count(L); }, [[.3, function () { B.lit('loose'); }]]))) return; B.ask('t');
      if (await part(ask('x8', [T - 1 + 'つ', T + 'つ'], T - 1 + 'つ', p + '8y', function () { B.ask(); return tell(p + '8n'); }, [[0, function () { B.lit('bags'); }]]))) return;
      if (await part(ask('x9', [z - 10, z, z + 10].map(function (x) { return x + 'こ'; }), z + 'こ', p + '9y', function () { return tell(p + '9n', [[0, function () { B.lit('bags'); }], [.35, function () { B.lit('loose'); }], [.7, function () { B.lit('bags', 'loose'); }]]); }, [[0, function () { B.lit('bags', 'loose'); }]]))) return;
      await tell(p + '0', [[.7, function () { eq(a, b, z); }]]); if (gone()) return; await wait(700); return miss;
    }
    function start(a, b) { return K ? K.start(a, b) : { t: Math.floor(a / 10), o: a % 10 }; }   // はじめの絵
    async function two() {
      step('two'); B.set(start(L.two[0][0], K && K.z ? L.two[0][1] : undefined)); eq(L.two[0][0], L.two[0][1]); repeat(); await tell('g1'); if (gone()) return;
      var m = await guide('a', L.two[0][0], L.two[0][1]); if (gone()) return; await tell('z1'); if (gone()) return; if (SAY.z2) { await tell('z2'); if (gone()) return; }
      if (m > 1) { await wait(400); await tell('bb'); if (gone()) return; await guide('b', L.two[1][0], L.two[1][1]); if (gone()) return; }   // 2か所より多く つまずいたら、数を変えて もう1問いっしょに
      await press('.jgk', '<button class="go" data-v="n">つぎへ ▶</button>');
    }

    // ---- じぶんで ---- help＝2 アメをさわれる・1 みるだけ・0 数字だけ
    function make(i, used) { if (K) return K.make(i, used); var a, b, n = 0; do { var o1 = rg(1, 5); b = rg(o1 + 1, 9); a = (i === 0 ? rg(2, 3) : rg(3, 6)) * 10 + o1; } while (n++ < 60 && (used.some(function (u) { return u[0] % 10 === a % 10 && u[1] === b || a - b === u[0] - u[1]; }) || L.two.some(function (u) { return u[0] === a && u[1] === b; }))); used.push([a, b]); return [a, b]; }
    function free(b) { if (K) return K.free(b); if (!B.st.br) B.tap('bags', function () { S('put'); B.move({ br: 1 }); B.ask('ot'); free(b); }); else B.tap('loose', function (e) { if (B.st.tk < b) { S('put'); B.give(e); } }); }   // 数は「？」にして、自分で数える
    // all＝筆算の くり上がりの小さい ますも、順に書く（K.pad がある授業だけ）
    async function answer(a, b, all) {
      var v = '', pad = null, add = function (n) { return n === 'x' ? K ? v.slice(1) : v.slice(0, -1) : v.length >= (K ? K.max : 2) ? v : K ? n + v : v + n; }; eq(a, b, null, 1); if (K && K.pad) pad = K.pad(all); $('.jgk').innerHTML = '<div class="jgp">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(function (n) { return '<button data-n="' + n + '">' + n + '</button>'; }).join('') + '<button data-r aria-label="もう1かい きく">🔊</button><button data-n="x">けす</button><button class="w3 go" data-ok disabled>これで いい</button></div>';
      $('.jgp [data-r]').addEventListener('click', again); return Promise.race([ends, new Promise(function (ok) {
        Array.prototype.forEach.call(W.querySelectorAll('.jgp [data-n]'), function (k) { k.addEventListener('click', function () { S('tap'); var n = k.dataset.n; if (pad) { pad.add(n); v = pad.val(); } else { v = add(n); eq(a, b, v || null, 1); } $('[data-ok]').disabled = !v; }); });
        $('[data-ok]').addEventListener('click', function () { if (!v) return; hush(); Array.prototype.forEach.call(W.querySelectorAll('.jgp button'), function (x) { x.disabled = true; }); ok(+v); });
      })]);
    }
    async function demo(a, b, v) {               // まちがえた時：同じ問題を、アメで やって見せる。責める言葉・まちがいの音は出さない
      if (K) { pic(1); return roll(K.demo(a, b, v), a, b); }
      var z = { t: Math.floor(a / 10), o: a % 10, g: b }, y = Object.assign({ br: 1 }, z), w = Object.assign({}, y, { tk: b, pk: 1 }), n = z.o + 10 - b, l = [
        [v === a - b + 10 ? 'm1' : 'm0', z, []], ['d0', z, [[0, function () { B.lit('loose'); }]]], ['d1', z, [[0, function () { B.lit('bag'); }], [.4, function () { B.lit(); B.move({ br: 1 }); }], [.7, function () { B.lit('loose'); }]]], ['d2', y, [[0, function () { B.lit('bags'); }]]], ['d3', y, [[0, function () { B.lit('loose'); }]]]];
      function cnt(k) { return ['n' + k, w, [[0, function () { B.count(k); }]], 'のこりは、' + k + 'こ']; } function out(k) { return ['n' + k, Object.assign({}, y, { tk: k - 1 }), [[0, function () { B.move({ tk: k }); }]], k + 'こ わたしました。']; } for (var k = 1; k <= b; k++) l.push(out(k)); l.push(['x7n', w, [[0, function () { B.lit('loose'); }]]]); for (k = 1; k <= n; k++) l.push(cnt(k));
      l.push(['d4', w, [[.2, function () { B.lit('bags'); }], [.6, function () { B.lit('bags', 'loose'); }]]]); pic(1); await roll(l, a, b);
    }
    async function solve(a, b, help, intro, good) {    // 返す物：1回目に合ったか
      pic(help); W.classList.add('cut'); B.set(start(a, b)); void W.offsetWidth; W.classList.remove('cut'); if (help === 2) free(b); if (intro) say(intro); else hush();
      var v = await answer(a, b, help > 0), z = K && K.z ? K.z(a, b) : a - b; if (gone()) return false; await wait(BEAT); if (gone()) return false; if (v === z) { S('get'); joy = true; await say(good || (help ? 'ok' : 'ok3')); joy = false; if (gone()) return false; await wait(500); return true; }
      R.w.push(a + (K && K.op || '-') + b + '=' + v); await demo(a, b, v); if (gone()) return false; pic(help); B.lit(); B.count(0); if (K) K.again(help); B.ask(K ? 'hto' : 'ot'); say('d5');   // 答え直す時は、数を「？」にもどす（数字だけの問題は、数字だけにもどす）
      v = await answer(a, b, true); if (gone()) return false;
      if (v === z) { S('get'); await say('ok'); } else { eq(a, b, z); await say('d6'); } if (gone()) return false; await wait(500); return false;
    }
    var R = { id: o.id || 'kuri', mode: o.mode || 'all', n: 0, ok: 0, last: false, w: [] };
    async function solo(from) {
      step('one'); var used = [], i, r; for (i = from || 0; i < 3; i++) { var x = make(i, used); if (i === 0) { if (K) B.set(start(x[0], x[1])); eq(x[0], x[1]); pic(0); $('.jgk').innerHTML = ''; repeat(); await tell('q0'); if (gone()) return; } r = await solve(x[0], x[1], 2 - i, 'q' + (i + 1)); if (gone()) return; R.n++; if (r) R.ok++; if (i === 2) R.last = r; }
      if (!R.last) { x = make(2, used); r = await solve(x[0], x[1], 0, 'q4'); if (gone()) return; R.n++; if (r) R.ok++; R.last = r; }   // 「数字だけ」でつまずいたら、見せ直しの後に、数を変えてもう1問。1人で解けたかを、ここで確かめる
   
    }
    function card(h) { var d = document.createElement('div'); d.className = 'jg0'; d.innerHTML = h; W.appendChild(d); return d; }
    var CR = '<small class="cr">声 VOICEVOX:九州そら</small>', IM = '<img src="' + o.dir + 'sensei.webp" alt="">';
    async function finish(no, more) {
      step('end'); hush(); var gift = o.onDone ? o.onDone(R) : '', d = card('<h2>おしまい！</h2><img src="' + o.dir + (R.last ? 'sensei_joy' : 'sensei') + '.webp" alt=""><div>' + (R.mode === 'check' ? (R.last ? 'おぼえて いました。' : 'また いっしょに みましょう。') : R.last ? 'すうじだけで とけました。' : '3もん おわりました。') + '</div>' + (gift ? '<div class="rw">' + gift + '</div>' : '') + '<div class="row2"><button class="go" data-v="ok">おわる</button></div>' + CR);
      S('win'); var b = d.querySelector('button'), p = Promise.race([ends, new Promise(function (ok) { b.addEventListener('click', function () { S('tap'); ok(); }); })]); (async function () { await wait(700); if (gone() || !d.isConnected) return; if (await say(no) !== 'cut' && more && !gone()) say(more); })(); await p;
    }
    async function run() {
      var chk = R.mode === 'check', L0 = T0[o.id || 'kuri'], d = card('<h2>' + (chk ? 'おぼえているかな？' : L0) + '</h2>' + IM + '<div class="pl">' + (chk ? '<span><i>✏️</i>1もん</span><span><i>🏁</i>おしまい</span>' : '<span><i>✋</i>いっしょに 1もん</span><span><i>✏️</i>じぶんで 3もん</span><span><i>🏁</i>おしまい</span>') + '</div><div class="row2"><button class="go" data-v="go" disabled>じゅんび中</button>' + (o.fast && !chk ? '<button data-v="try" disabled>さきに 2もん とく</button>' : '') + '<button data-v="x">やめる</button></div>' + CR);
      var g = d.querySelector('[data-v=go]'), v, ready = load(o).then(function () { if (KIT[o.id]) { K = KIT[o.id]({ COL: COL, W: W, $: $, S: S, L: L, rg: rg, ends: ends, tell: tell, say: say, wait: wait, gone: gone, hush: hush, ask: ask, nudge: nudge, repeat: repeat, count: count }); B = K.board($('.jgb svg')); W.classList.add(o.id); } g.textContent = '▶ はじめる'; Array.prototype.forEach.call(d.querySelectorAll('button'), function (b) { b.disabled = false; }); }, function (e) { console.error(e); g.textContent = 'よみこめません'; });
      v = await Promise.race([ends, new Promise(function (ok) { Array.prototype.forEach.call(d.querySelectorAll('button'), function (b) { b.addEventListener('click', function () { S('tap'); if (b.dataset.v !== 'x') { au.src = src('n1'); au.muted = true; var p = au.play(); if (p && p.catch) p.catch(function () {}); au.muted = false; au.pause(); } ok(b.dataset.v); }); }); })]);
      if (gone() || v === 'x') return null; d.remove(); var x;
      if (chk) { step('one', 1); pic(0); repeat(); x = make(2, []); await tell('c1'); if (gone()) return null; R.last = await solve(x[0], x[1], 0); if (gone()) return null; R.n = 1; R.ok = R.last ? 1 : 0; await finish(R.last ? 'cy' : 'cn'); return R; }
      if (v === 'try') {                         // もう分かっている子は、いっしょに解く所をとばして数字だけの2問へ。まちがえたら、いっしょにやる
        step('one', 1); pic(0); repeat(); x = make(1, []); await tell('r1'); if (gone()) return null; if (await solve(x[0], x[1], 0, 0, 'ok')) { if (gone()) return null; R.n = R.ok = 1; x = make(2, [x]); R.last = await solve(x[0], x[1], 0, 'q3'); if (gone()) return null; R.n = 2; if (R.last) R.ok = 2; await finish(R.last ? 'f1' : 'f0'); return R; } if (gone()) return null; pic(1);
      }
      await two(); if (gone()) return null; await solo(); if (gone()) return null; await finish(R.last ? 'f1' : 'f0', 'f2'); return R;
    }
    return run().catch(function (e) { console.error(e); return null; }).then(function (r) { dead = true; clearInterval(FT); hush(); return r; });
  }
  root.Jugyou = { play: play, load: load, KIT: KIT };
})(window);
