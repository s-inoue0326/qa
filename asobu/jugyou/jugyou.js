// 短い授業（声と動く絵）。みる → いっしょに → じぶんで3問 → おしまい。いつも同じ流れで、1本で1つのことだけ。
// Jugyou.play({ box: 画面いっぱいの箱, dir: このフォルダの場所, v: '?v=…', mode: 'all'（ふつう）か 'check'（次の日の1問）, fast: 先に1問ためせる・とばせる, sound(名), say(文)＝声が出ない時の代わり, onDone(結果) → 終わりに出すごほうびの文 })
//   終わったら結果 { mode, n: 解いた数, ok: 1回目に合った数, last: 最後の「数字だけ」が1回目に合った, w: [まちがえた答え] }、途中でやめたら null
// 決まり（README「短い授業」）：声と同じ所だけを動かす／たとえ話をしない／音楽と飾りの動きは無し／「とめる」「もう1かい」をいつも出す／まちがえても減らない・責めない／見るだけではコインを出さない
// 保存・通信・ゲームのことは何も知らない。声は jugyou/koe/（VOICEVOX:九州そら。表記を消さない）
(function (root) {
  'use strict';
  var L = null, M = null, AU = {}, SAY = {};
  var CSS = '.jg{position:absolute;inset:0;display:grid;grid-template:"h h" auto "b b" minmax(0,1fr) "t c" auto "k k" auto/auto minmax(0,1fr);background:#eef3f7;color:#2b2340;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);font-weight:700}'
    + '.jg button{font:inherit;min-height:56px;padding:6px 18px;border:3px solid #4a3a2a;border-radius:12px;background:#fff8e6;color:#2b2340;box-shadow:0 4px 0 rgba(43,28,12,.45);font-size:20px;text-shadow:none}.jg button.go{background:#ff8a1f;border-color:#7a3600;color:#fff;font-size:26px;min-height:68px;padding:8px 34px;text-shadow:0 2px 0 #b85400}.jg button[hidden]{display:none}.jg button:disabled{opacity:.45;box-shadow:none}'
    + '.jgh{grid-area:h;display:flex;align-items:center;gap:8px;padding:8px 10px 4px}.jgh ol{display:flex;flex:1;min-width:0;gap:6px;margin:0;padding:0;list-style:none;justify-content:center}.jgh li{display:flex;align-items:center;gap:4px;padding:5px 10px;border-radius:12px;background:#dbe3ea;color:#5b6472;font-size:16px;white-space:nowrap}.jgh li i{font-style:normal;font-size:20px}.jgh li.on{background:#2b2340;color:#fff}.jgh li.dn{background:#bfe3c2;color:#22512a}.jgh li.dn i::after{content:"✓"}.jgh .few li:nth-child(-n+2){display:none}.jgh li.dn i{font-size:0}.jgh li.dn i::after{font-size:18px}'
    + '.jgb{grid-area:b;position:relative;min-height:0;display:flex;flex-direction:column;align-items:center;margin:4px 12px;background:#fff;border:3px solid #c9d3dc;border-radius:16px;overflow:hidden}.jge{flex:none;font-size:clamp(34px,7.4vmin,64px);line-height:1.25;padding-top:6px;letter-spacing:.04em;white-space:nowrap;min-height:1.35em}.jge b{display:inline-block;min-width:1.6em;border-bottom:5px solid #ff8a1f;text-align:center;color:#c24a00}.jgb svg{flex:1;min-height:0;width:100%}'
    + '.jgb text{font-weight:800;fill:#2b2340;text-anchor:middle}.cu{transition:transform .55s ease-in-out,opacity .4s}.jg.cut .cu{transition:none}.cu rect{stroke:#2b2340;stroke-width:1.6}.cu.a rect{fill:#ff9a3d}.cu.b rect{fill:#4aa8ff}.cu.x rect{fill:#e3e3ea;stroke:#9a97a8;stroke-dasharray:4 3}.lit{fill:none;stroke:#e0195a;stroke-width:5;rx:10}.tapme{fill:#fff3a8;stroke:#e0195a;stroke-width:4;stroke-dasharray:10 7}.hit{fill:#fff;opacity:0;cursor:pointer}'
    + '.jgt{grid-area:t;align-self:end;position:relative;width:clamp(96px,19vmin,170px);aspect-ratio:350/470;margin:0 0 4px 12px}.jgt img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 0;visibility:hidden}.jgt img.on{visibility:visible}'
    + '.jgc{grid-area:c;align-self:center;padding:6px 14px 6px 8px;min-width:0;display:flex;flex-direction:column;gap:10px}.jgs{background:#fff;border:3px solid #4a3a2a;border-radius:16px;padding:10px 16px;font-size:clamp(19px,3.3vmin,30px);line-height:1.45;min-height:3.5em;display:flex;align-items:center;word-break:keep-all;overflow-wrap:anywhere}.jgq{display:flex;gap:12px;justify-content:center;width:100%}.jgn{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2;white-space:nowrap}.jgq:empty{display:none}.jgq button{font-size:30px;min-width:min(92px,28%)}.jgq button.no{opacity:.35}'
    + '.jgk{grid-area:k;display:flex;gap:12px;flex-wrap:wrap;justify-content:center;align-items:center;align-content:center;padding:4px 12px 14px;min-height:78px}.jgp{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;width:100%;max-width:560px}.jgp button{min-width:0;padding:0;font-size:28px}.jgp [data-n=x]{font-size:18px}.jgp .w3{grid-column:span 3;font-size:24px;min-height:56px}'
    + '.jg0{position:absolute;inset:0;z-index:3;background:#eef3f7;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:16px;text-align:center;overflow:auto}.jg0 h2{margin:0;font-size:clamp(26px,5.4vmin,44px)}.jg0 img{height:min(30vh,250px)}.jg0 .pl{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;font-size:20px}.jg0 .pl span{background:#fff;border:3px solid #c9d3dc;border-radius:14px;padding:8px 14px}.jg0 .pl i{font-style:normal;display:block;font-size:34px;line-height:1.2}.jg0 .rw{font-size:26px}.jg0 .row2{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}.jg small.cr{color:#4f5866;font-size:13px;font-weight:600}'
    + '@media(max-width:560px){.jgh li{padding:5px 8px;font-size:14px}.jgh li span{display:none}.jgh li.on span{display:inline}.jg button{font-size:18px;padding:6px 12px}.jgt{width:84px;margin-left:6px}.jgk{padding-bottom:10px}.jg0{gap:12px;padding:12px}.jg0 img{height:22vh}.jg0 .pl{font-size:16px;gap:8px}.jg0 .pl span{padding:4px 10px}.jg0 .pl i{font-size:26px}}'
    + '.jgb.big{justify-content:center}.jgb.big .jge{font-size:clamp(44px,11vmin,100px)}.jgb.big svg{display:none}.jg .jgp button[data-ok]{white-space:nowrap;padding:0}'
    + '@media(orientation:portrait) and (min-height:900px){.jgk{min-height:236px}}'
    + '@media(orientation:landscape) and (min-height:621px){.jgs{min-height:5.1em}.jgk{align-self:end}.jg{grid-template:"h h" auto "b t" auto "b c" auto "b k" minmax(0,1fr)/minmax(0,1fr) minmax(0,38%)}.jgt{justify-self:center;height:clamp(150px,30vh,240px);width:auto;margin:0}.jgc{padding:6px 14px}.jgb{margin-bottom:14px}.jgb.big .jge{font-size:min(12vmin,8.4vw)}}'
    + '@media(orientation:landscape) and (max-height:620px){.jg{grid-template:"h h" auto "b c" minmax(0,1fr) "b k" auto/minmax(0,1fr) minmax(0,42%)}.jgt{display:none}.jgh{padding:4px 10px 0}.jgk{min-height:0;flex-wrap:wrap;gap:8px;padding-bottom:8px}.jg button{min-height:46px;font-size:17px}.jgp .w3{font-size:18px;min-height:46px}.jgp button{font-size:22px}.jgs{padding:6px 12px;font-size:17px}.jgc{gap:6px}.jgq button{font-size:24px;min-width:70px}.jg0{gap:8px}.jg0 img{height:22vh}.jg0 .pl i{font-size:24px;display:inline}.jge{font-size:30px}}';
  var STEP = [['see', '👀', 'みる'], ['two', '✋', 'いっしょに'], ['one', '✏️', 'じぶんで'], ['end', '🏁', 'おしまい']];
  function rg(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  // ---- 声 ---- 1つの audio を使い回す（iPad は、さわった時に1回鳴らした物だけが、あとから自分で鳴らせる）
  function load(o) {
    var D = o.dir, v = o.v || '', get = function (u) { return fetch(D + u + v).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r; }); };
    return Promise.all([get('kuri.json'), get('koe.json')].map(function (p) { return p.then(function (r) { return r.json(); }); })).then(function (a) {
      L = a[0]; M = a[1]; L.say.forEach(function (x) { SAY[x[0]] = [x[0], x[1].replace(/(\d+の|\d+[がは]) /g, '$1\u00a0')]; });   // 「10の ぼう」「1が 5こ」が、行のさかいで切れないように
     
      return Promise.all(L.say.map(function (x) { return AU[x[0]] ? 0 : get('koe/' + x[0] + '.mp3').then(function (r) { return r.blob(); }).then(function (b) { AU[x[0]] = URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' })); }).catch(function (e) { console.error(e); }); }));   // 声が1つ読めなくても、字と絵で進む
    });
  }

  // ---- ブロックの絵 ---- st＝{ t: 10のぼうの数, o: はじめからある1の数, br: くずしたか, tk: とった数, mg: のこりを合わせたか }。形は st だけで決まる（もう1かい も、st を戻すだけ）
  var NS = 'http://www.w3.org/2000/svg', C = 23, G = 31;
  function Board(svg) {
    var cu = [], B = { st: null }, T0 = 0;
    function mk(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; }
    // 1つ1つのブロックの場所。i＝何本目、k＝その中の何こ目
    function at(st, i, k) {
      if (i === 'o') { var j = st.mg ? k + 10 - st.tk : k, r = Math.floor(j / 5); return st.mg ? [352 + j % 5 * G, 70 + r * G, 1] : [352 + k % 5 * G, 176 + Math.floor(k / 5) * G, 1]; }
      if (!(st.br && i === T0 - 1)) return [34 + i * (T0 > 6 ? 32 : 44), 52 + k * C, 1];
      if (k >= 10 - st.tk) { var q = 9 - k; return [540 + q % 3 * G, 70 + Math.floor(q / 3) * G, 0]; } return [352 + k % 5 * G, 70 + Math.floor(k / 5) * G, 1];
    }
    B.set = function (st) {
      B.st = Object.assign({ br: 0, tk: 0, mg: 0 }, st); T0 = B.st.t; svg.setAttribute('viewBox', '0 0 660 300'); svg.innerHTML = ''; cu = [];
      mk('path', { d: 'M326 14V286', stroke: '#c9d3dc', 'stroke-width': 3 }); mk('text', { x: 160, y: 34, 'font-size': 22 }).textContent = '10の ぼう'; mk('text', { x: 426, y: 34, 'font-size': 22 }).textContent = '1'; B.tray = mk('text', { x: 584, y: 34, 'font-size': 20, opacity: 0 }); B.tray.textContent = 'とった';
      for (var i = 0; i < B.st.t; i++) for (var k = 0; k < 10; k++) add(i, k, 'a'); for (k = 0; k < B.st.o; k++) add('o', k, 'b'); B.over = mk('g', {}); B.hot = mk('g', {}); B.move();
    };
    function add(i, k, c) { var g = mk('g', { 'class': 'cu ' + c }); mk('rect', { width: C, height: C, rx: 4 }, g); cu.push([g, i, k, c]); }
    B.move = function (d) { Object.assign(B.st, d || {}); cu.forEach(function (c) { var p = at(B.st, c[1], c[2]); c[0].style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)'; c[0].setAttribute('class', 'cu ' + c[3] + (p[2] ? '' : ' x')); }); B.tray.setAttribute('opacity', B.st.tk ? 1 : 0); };
    // 目じるし。声に出した所だけを、赤い線でかこむ
    var AREA = { bars: function () { return [24, 44, B.st.t * 44 - (B.st.br ? 44 : 0) + 2, 248]; }, bar: function () { return [28 + (B.st.t - 1) * 44, 44, 36, 246]; }, one1: function () { return [30, 48, 32, 238]; }, ones: function () { return [344, 168, Math.min(5, B.st.o) * G + 8, Math.ceil(B.st.o / 5) * G + 10]; }, ten: function () { return [344, 62, 5 * G + 8, 2 * G + 10]; }, left: function () { var n = 10 - B.st.tk; return [344, 62, Math.min(5, n) * G + 8, Math.ceil(n / 5) * G + 10]; }, sum: function () { var n = 10 - B.st.tk + B.st.o; return [344, 62, Math.min(5, n) * G + 8, Math.ceil(n / 5) * G + 10]; }, took: function () { return [532, 62, 3 * G + 8, Math.ceil(B.st.tk / 3) * G + 10]; } };
    B.lit = function () { B.over.innerHTML = ''; Array.prototype.forEach.call(arguments, function (k) { var a = AREA[k](); if (a[2] > 10) mk('rect', { 'class': 'lit', x: a[0], y: a[1], width: a[2], height: a[3], rx: 10 }, B.over); }); };
    // さわれる所を1つ出す。小さいブロックを1つずつねらわなくてよいように、かたまりごと さわれる
    B.tap = function (k, f) { B.hot.innerHTML = ''; if (!k) return; var a = AREA[k](), h = mk('rect', { 'class': 'hit', 'data-tap': k, x: k === 'bars' ? 8 : a[0] - 8, y: a[1] - 14, width: k === 'bars' ? 300 : a[2] + 16, height: a[3] + 28 }, B.hot); h.addEventListener('click', f); };
    return B;
  }

  function play(o) {
    var box = o.box, dead = false, held = false, rep = false, told = 0, quietAt = Date.now(), au = new Audio(), quit, ends = new Promise(function (ok) { quit = function () { dead = true; au.pause(); au.removeAttribute('src'); ok('quit'); }; });
    if (!document.getElementById('jgcss')) { var c = document.createElement('style'); c.id = 'jgcss'; c.textContent = CSS; document.head.appendChild(c); }
    box.innerHTML = '<div class="jg noruby novb noic"><div class="jgh"><ol>' + STEP.map(function (x) { return '<li data-s="' + x[0] + '"><i>' + x[1] + '</i><span>' + x[2] + '</span></li>'; }).join('') + '</ol><button data-x>やめる</button></div><div class="jgb"><div class="jge"></div><svg role="img" aria-label="ブロックの絵"></svg></div><div class="jgt">' + ['sensei', 'sensei_t', 'sensei_joy'].map(function (n, i) { return '<img data-f="' + i + '" class="' + (i ? '' : 'on') + '" src="' + o.dir + n + '.webp" alt="">'; }).join('') + '</div><div class="jgc"><div class="jgs"></div></div><div class="jgk"></div></div>';
    var W = box.firstChild, $ = function (q) { return W.querySelector(q); }, B = Board($('svg')), S = function (n) { if (o.sound) o.sound(n); }, now = null, last = '', joy = false;
    function gone() { if (!dead && !box.isConnected) quit(); return dead; }
    $('[data-x]').addEventListener('click', function () { S('tap'); quit(); });
    // 時間を待つ。「とめる」の間は進まない
    function wait(ms) { return Promise.race([ends, new Promise(function (ok) { var t = 0, a = Date.now(), k = setInterval(function () { var n = Date.now(); if (!held && !document.hidden) t += Math.min(n - a, 200); a = n; if (gone() || t >= ms) { clearInterval(k); ok(); } }, 40); })]); }
    function face(i) { if (joy && !i) i = 2; Array.prototype.forEach.call(W.querySelectorAll('.jgt img'), function (m, j) { m.classList.toggle('on', j === i); }); }
    var FT = setInterval(function () { if (gone()) return clearInterval(FT); var t = now && !held && M[now.no] ? M[now.no].m[Math.floor(now.at() * 10)] === '1' : false; face(t ? 1 : 0); }, 70);
    // 1つの文を言う。cue＝[[文のどこまで来たら（0〜1）, すること], …]。声と絵を同じ時に動かすため、時間は声の進み方で見る。声が出ない時は、文の長さの時間で進む
    function say(no, cue, txt) {
      if (no[0] !== 'n') last = no; $('.jgs').dataset.no = no; var len = M[no].s, t0 = 0, a0 = Date.now(), real = false, i = 0, end = false; cue = cue || []; $('.jgs').textContent = txt || SAY[no][1]; hold(false);
      now = { no: no, at: function () { return real ? au.currentTime : t0; } }; var me = now;
      if (AU[no]) { au.src = AU[no]; au.onplaying = function () { if (me === now) real = true; }; au.onended = function () { if (me === now) end = true; }; sound(); } else if (o.say) o.say(SAY[no][1]);
      return Promise.race([ends, new Promise(function (ok) {
        var k = setInterval(function () {
          var n = Date.now(); if (!held && !document.hidden) t0 += Math.min(n - a0, 200) / 1000; a0 = n; if (gone() || me !== now) { clearInterval(k); return ok('cut'); }
          var t = real ? au.currentTime : t0; while (i < cue.length && (end || t >= cue[i][0] * len)) cue[i++][1]();
          if (end || t0 > len * (real ? 2 : 1.05) + .3) { clearInterval(k); while (i < cue.length) cue[i++][1](); if (me === now) { now = null; quietAt = Date.now(); } ok(); }
        }, 50);
      })]);
    }
    function pic(on) { $('.jgb').classList.toggle('big', !on); }   // 絵を出すか、数字だけを大きく出すか
    // 声を鳴らす。端末が「さわるまで鳴らさない」と断った時は、そこで止めて「おとを だす」を出す（字が読めない子が、声なしで進んでしまわないように）
    function sound() { var p = au.play(); if (p && p.catch) p.catch(function (e) { if (e.name !== 'NotAllowedError' || !now || gone() || $('.jgn')) return; held = true; var b = document.createElement('button'); b.className = 'go jgn'; b.textContent = '🔊 おとを だす'; b.addEventListener('click', function () { b.remove(); hold(false); }); $('.jgb').appendChild(b); }); }
    // 言い終わるまで待つ所。とちゅうで「もう1かい きく」を押したら、言い直しが終わるまで進まない
    async function tell(no, cue) { var r; told++; do { rep = false; r = await say(no, cue); } while (r === 'cut' && rep && !gone()); told--; return r; }
    function away() { if (gone()) return document.removeEventListener('visibilitychange', away); if (document.hidden) au.pause(); else if (now && !held && AU[now.no]) sound(); }
    document.addEventListener('visibilitychange', away); W.addEventListener('pointerdown', function () { quietAt = Date.now(); });
    function hush() { now = null; au.pause(); }
    function hold(v) { held = v; if (now && AU[now.no]) { if (v) au.pause(); else if (au.paused && au.src) sound(); } var b = $('[data-h]'); if (b) b.innerHTML = v ? '▶ つづける' : '⏸\uFE0F とめる'; }
    function step(k, few) { $('.jgh ol').classList.toggle('few', !!few); var n = STEP.findIndex(function (x) { return x[0] === k; }); STEP.forEach(function (x, i) { $('[data-s=' + x[0] + ']').className = i < n ? 'dn' : i === n ? 'on' : ''; }); }
    function eq(a, b, z) { $('.jge').innerHTML = a + ' − ' + b + ' ＝ <b>' + (z == null ? '　' : z) + '</b>'; }
    // 押す物を出して、押されるのを待つ
    function press(sel, html, ok) { $(sel).innerHTML = html; return Promise.race([ends, new Promise(function (f) { Array.prototype.forEach.call($(sel).querySelectorAll('button'), function (b) { b.addEventListener('click', function () { if (gone()) return; S('tap'); f(b.dataset.v); }); }); })]); }

    // ---- みる ---- 1つの文が1つの場面。before＝その場面の始めの形（「もう1かい」で戻る所）
    function scenes(a, b) {
      var T = Math.floor(a / 10), O = a % 10, z = { t: T, o: O }, y = { t: T, o: O, br: 1 }, w = { t: T, o: O, br: 1, tk: b };
      return [
        ['g1', z, []], ['g2', z, []], ['s1', z, []], ['s2', z, [[.1, function () { B.lit('one1'); }]]], ['s3', z, [[0, function () { B.lit('bars'); }], [.38, function () { B.lit('ones'); }], [.68, function () { B.lit('bars', 'ones'); }]]],
        ['s4', z, [[.3, function () { B.lit('ones'); }]]], ['s5', z, [[0, function () { B.lit('bar'); }], [.36, function () { B.lit(); B.move({ br: 1 }); }], [.62, function () { B.lit('ten'); }]]],
        ['s6', y, [[0, function () { B.lit('bars'); }]]], ['s7', y, [[0, function () { B.lit('ten'); }], [.36, function () { B.lit(); B.move({ tk: b }); }], [.72, function () { B.lit('left'); }]]],
        ['s8', w, [[0, function () { B.lit('left', 'ones'); }], [.45, function () { B.lit(); B.move({ mg: 1 }); }], [.72, function () { B.lit('sum'); }]]],
        ['s9', { t: T, o: O, br: 1, tk: b, mg: 1 }, [[0, function () { B.lit('bars'); }], [.36, function () { B.lit('sum'); }], [.66, function () { B.lit(); eq(a, b, a - b); }]]]
      ];
    }
    // 場面を順に流す。「さきへ」でとばしたら true。「とめる」「もう1かい」は、ここで いつも出す
    async function roll(l, a, b, fast) {
      var i = 0, jump = 0; eq(a, b); B.set(l[0][1]);
      $('.jgk').innerHTML = '<button data-r>↩ もう1かい</button><button data-h>⏸\uFE0F とめる</button>' + (fast ? '<button data-n>⏭ さきへ</button>' : '');
      // もう1かい：今の場面の頭から。場面が始まってすぐ（1.5秒まで）なら、1つ前から
      $('[data-r]').addEventListener('click', function () { S('tap'); jump = now && now.at() < 1.5 && i > 0 ? -1 : 0; again = true; hush(); held = false; }); $('[data-h]').addEventListener('click', function () { S('tap'); hold(!held); }); if ($('[data-n]')) $('[data-n]').addEventListener('click', function () { S('tap'); i = 99; hush(); held = false; });
      var again = false;
      while (i < l.length) {
        W.classList.add('cut'); B.set(l[i][1]); eq(a, b); void W.offsetWidth; await new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); }); W.classList.remove('cut');
        again = false; await say(l[i][0], l[i][2]); if (gone()) return; if (again) { i = Math.max(0, i + jump); continue; } if (i > 90) return true; await wait(650); if (gone()) return; if (again) { i = Math.max(0, i + jump); continue; } i++;
      }
    }
    async function see() {
      step('see'); if (await roll(scenes(L.see[0], L.see[1]), L.see[0], L.see[1], o.fast) || gone()) return; var r = await press('.jgk', '<button data-v="r">↩ もう1かい</button><button class="go" data-v="n">つぎへ ▶</button>'); if (r === 'r') return see();
    }

    // ---- いっしょに ---- さわるまで待つ。声が終わって12秒さわらなければ、もう一度 言う（2回まで）
    function nudge(no, p) { var done = false, n = 0, k = setInterval(function () { if (done || gone() || n > 1) return clearInterval(k); if (!now && !document.hidden && Date.now() - quietAt > 12000) { n++; quietAt = Date.now(); say(no); } }, 500); return p.then(function (v) { done = true; clearInterval(k); return v; }); }
    function again() { S('tap'); if (told) { rep = true; hush(); } else if (last) say(last); }
    function repeat() { $('.jgk').innerHTML = '<div class="jgq"></div><button data-r disabled>🔊 もう1かい きく</button>'; var b = $('[data-r]'); setTimeout(function () { b.disabled = false; }, 500); b.addEventListener('click', again); }   // 前の画面のボタンの2度押しで動かないよう、すこし待つ
    async function choose(no, list, right, cue) { say(no, cue); var v = await nudge(no, press('.jgq', list.map(function (x) { return '<button data-v="' + x + '">' + x + '</button>'; }).join(''))); if (gone()) return false; hush(); Array.prototype.forEach.call(W.querySelectorAll('.jgq button'), function (b) { b.disabled = true; b.classList.toggle('no', b.dataset.v !== right); }); S(v === right ? 'get' : 'tap'); return v === right; }
    function breakIt(no) { return nudge(no, Promise.race([ends, new Promise(function (ok) { B.tap('bars', function () { B.tap(); hush(); S('put'); B.lit(); B.move({ br: 1 }); ok(); }); })])); }
    function takeAll(n, no) { return nudge(no, Promise.race([ends, new Promise(function (ok) { B.lit('ten'); B.tap('ten', function () { if (B.st.tk >= n) return; B.move({ tk: B.st.tk + 1 }); say('n' + B.st.tk, 0, B.st.tk + 'こ　とりました（' + n + 'こ とる）').then(function () { if (B.st.tk >= n) ok(); }); if (B.st.tk >= n) { B.lit(); B.tap(); } }); })])); }
    async function two() {
      step('two'); var a = L['try'][0], b = L['try'][1], T = Math.floor(a / 10), O = a % 10, z = a - b, r; eq(a, b); B.set({ t: T, o: O }); repeat();
      await tell('t1'); if (gone()) return; say('t2', [[0, function () { B.lit('ones'); }], [.42, function () { if (!B.st.br) B.lit('bars'); }]]); await breakIt('t2'); if (gone()) return; await wait(700);
      r = await choose('t3', [T - 1 + '本', T + '本'], T - 1 + '本'); if (gone()) return; B.lit('bars'); await tell(r ? 't3y' : 't3n'); if (gone()) return; $('.jgq').innerHTML = ''; B.lit();
      say('t4'); await takeAll(b, 't4'); if (gone()) return; await wait(500);
      r = await choose('t5', [10 - b, 10 - b + O, b].map(String), String(10 - b + O), [[.45, function () { B.lit('left', 'ones'); }]]); if (gone()) return; B.lit(); B.move({ mg: 1 }); await tell(r ? 't5y' : 't5n', [[.5, function () { B.lit('sum'); }]]); if (gone()) return; $('.jgq').innerHTML = '';
      B.lit('bars', 'sum'); r = await choose('t6', [z - 10, z, z + 10].map(String), String(z)); if (gone()) return; eq(a, b, z); await tell(r ? 't6y' : 't6n', r ? [] : [[0, function () { B.lit('bars'); }]]); if (gone()) return; $('.jgq').innerHTML = ''; B.lit();
      await press('.jgk', '<button class="go" data-v="n">つぎへ ▶</button>');
    }

    // ---- じぶんで ---- help＝2 ブロックをさわれる・1 みるだけ・0 数字だけ
    function make(i, used) { var a, b, n = 0; do { var o1 = rg(1, 6); b = rg(o1 + 1, 9); a = (i === 0 ? rg(2, 3) : rg(3, 6)) * 10 + o1; } while (n++ < 60 && (used.some(function (u) { return u[0] % 10 === a % 10 && u[1] === b || a - b === u[0] - u[1]; }) || a === L.see[0] && b === L.see[1] || a === L['try'][0] && b === L['try'][1])); used.push([a, b]); return [a, b]; }
    function free(b) { if (!B.st.br) B.tap('bars', function () { S('put'); B.lit(); B.move({ br: 1 }); free(b); }); else B.tap('ten', function () { if (B.st.tk < b) { S('put'); B.move({ tk: B.st.tk + 1 }); } }); }
    async function answer(a, b) {
      var v = ''; eq(a, b); $('.jgk').innerHTML = '<div class="jgp">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(function (n) { return '<button data-n="' + n + '">' + n + '</button>'; }).join('') + '<button data-r aria-label="もう1かい きく">🔊</button><button data-n="x">けす</button><button class="w3 go" data-ok disabled>これで いい</button></div>';
      $('.jgp [data-r]').addEventListener('click', again); return Promise.race([ends, new Promise(function (ok) {
        Array.prototype.forEach.call(W.querySelectorAll('.jgp [data-n]'), function (k) { k.addEventListener('click', function () { S('tap'); var n = k.dataset.n; v = n === 'x' ? v.slice(0, -1) : v.length < 2 ? v + n : v; eq(a, b, v || null); $('[data-ok]').disabled = !v; }); });
        $('[data-ok]').addEventListener('click', function () { if (!v) return; hush(); Array.prototype.forEach.call(W.querySelectorAll('.jgp button'), function (x) { x.disabled = true; }); ok(+v); });
      })]);
    }
    async function demo(a, b, v) {               // まちがえた時：同じ問題を、ブロックで やって見せる。責める言葉・まちがいの音は出さない
      var z = { t: Math.floor(a / 10), o: a % 10 }, y = Object.assign({ br: 1 }, z), w = Object.assign({ tk: b }, y); pic(1);
      await roll([
        [v === a - b + 10 ? 'm1' : 'm0', z, []], ['d1', z, [[.1, function () { B.lit('bar'); }], [.6, function () { B.lit(); B.move({ br: 1 }); }]]], ['d2', y, [[0, function () { B.lit('bars'); }]]],
        ['d3', y, [[0, function () { B.lit('ten'); }], [.5, function () { B.lit(); B.move({ tk: b }); }]]], ['d4', w, [[0, function () { B.lit('left', 'ones'); }], [.4, function () { B.lit(); B.move({ mg: 1 }); }], [.9, function () { B.lit('bars', 'sum'); }]]]
      ], a, b);
    }
    async function solve(a, b, help, intro, good) {    // 返す物：1回目に合ったか
      pic(help); W.classList.add('cut'); B.set({ t: Math.floor(a / 10), o: a % 10 }); void W.offsetWidth; W.classList.remove('cut'); if (help === 2) free(b); if (intro) say(intro); else hush();
      var v = await answer(a, b), z = a - b; if (gone()) return false; if (v === z) { S('get'); joy = true; await say(good || (help ? 'ok' : 'ok3')); joy = false; if (gone()) return false; await wait(500); return true; }
      R.w.push(a + '-' + b + '=' + v); await demo(a, b, v); if (gone()) return false; say('d5'); v = await answer(a, b); if (gone()) return false;
      if (v === z) { S('get'); await say('ok'); } else { eq(a, b, z); await say('d6'); } if (gone()) return false; await wait(500); return false;
    }
    var R = { mode: o.mode || 'all', n: 0, ok: 0, last: false, w: [] };
    async function solo(from) {
      step('one'); var used = [], i, r; for (i = from || 0; i < 3; i++) { var x = make(i, used); if (i === 0) { eq(x[0], x[1]); pic(0); $('.jgk').innerHTML = ''; repeat(); await tell('q0'); if (gone()) return; } r = await solve(x[0], x[1], 2 - i, 'q' + (i + 1)); if (gone()) return; R.n++; if (r) R.ok++; if (i === 2) R.last = r; }
    }
    function card(h) { var d = document.createElement('div'); d.className = 'jg0'; d.innerHTML = h; W.appendChild(d); return d; }
    var CR = '<small class="cr">声 VOICEVOX:九州そら</small>', IM = '<img src="' + o.dir + 'sensei.webp" alt="">';
    async function finish(no, more) {
      step('end'); hush(); var gift = o.onDone ? o.onDone(R) : '', d = card('<h2>おしまい！</h2><img src="' + o.dir + (R.last ? 'sensei_joy' : 'sensei') + '.webp" alt=""><div>' + (R.mode === 'check' ? (R.last ? 'おぼえて いました。' : 'また いっしょに みましょう。') : R.last ? '数字だけで とけました。' : '3もん おわりました。') + '</div>' + (gift ? '<div class="rw">' + gift + '</div>' : '') + '<div class="row2"><button class="go" data-v="ok">おわる</button></div>' + CR);
      S('win'); var b = d.querySelector('button'), p = Promise.race([ends, new Promise(function (ok) { b.addEventListener('click', function () { S('tap'); ok(); }); })]); (async function () { await wait(700); if (gone() || !d.isConnected) return; if (await say(no) !== 'cut' && more && !gone()) say(more); })(); await p;
    }
    async function run() {
      var chk = R.mode === 'check', d = card('<h2>' + (chk ? 'おぼえているかな？' : 'くりさがりの ひき算') + '</h2>' + IM + '<div class="pl">' + (chk ? '<span><i>✏️</i>1もん</span><span><i>🏁</i>おしまい</span>' : '<span><i>👀</i>みる</span><span><i>✋</i>いっしょに</span><span><i>✏️</i>じぶんで 3もん</span><span><i>🏁</i>おしまい</span>') + '</div><div class="row2"><button class="go" data-v="go" disabled>じゅんび中</button>' + (o.fast && !chk ? '<button data-v="try" disabled>さきに 2もん とく</button>' : '') + '<button data-v="x">やめる</button></div>' + CR);
      var g = d.querySelector('[data-v=go]'), v, ready = load(o).then(function () { g.textContent = '▶ はじめる'; Array.prototype.forEach.call(d.querySelectorAll('button'), function (b) { b.disabled = false; }); }, function (e) { console.error(e); g.textContent = 'よみこめません'; });
      v = await Promise.race([ends, new Promise(function (ok) { Array.prototype.forEach.call(d.querySelectorAll('button'), function (b) { b.addEventListener('click', function () { S('tap'); if (b.dataset.v !== 'x') { au.src = AU.n1 || ''; au.muted = true; var p = au.play(); if (p && p.catch) p.catch(function () {}); au.muted = false; au.pause(); } ok(b.dataset.v); }); }); })]);
      if (gone() || v === 'x') return null; d.remove(); var x;
      if (chk) { step('one', 1); pic(0); repeat(); x = make(2, []); await tell('c1'); if (gone()) return null; R.last = await solve(x[0], x[1], 0); if (gone()) return null; R.n = 1; R.ok = R.last ? 1 : 0; await finish(R.last ? 'cy' : 'cn'); return R; }
      if (v === 'try') {                         // もう分かっている子は、見る所をとばして数字だけの2問へ。まちがえたら、はじめから見る
        step('one', 1); pic(0); repeat(); x = make(1, []); await tell('r1'); if (gone()) return null; if (await solve(x[0], x[1], 0, 0, 'ok')) { if (gone()) return null; R.n = R.ok = 1; x = make(2, [x]); R.last = await solve(x[0], x[1], 0, 'q3'); if (gone()) return null; R.n = 2; if (R.last) R.ok = 2; await finish(R.last ? 'f1' : 'f0'); return R; } if (gone()) return null; pic(1);
      } else { step('see'); }
      await see(); if (gone()) return null; await two(); if (gone()) return null; await solo(); if (gone()) return null; await finish(R.last ? 'f1' : 'f0', 'f2'); return R;
    }
    return run().catch(function (e) { console.error(e); return null; }).then(function (r) { dead = true; clearInterval(FT); hush(); return r; });
  }
  root.Jugyou = { play: play, load: load };
})(window);
