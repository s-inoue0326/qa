// まだ使っていないボタンを、使う場面で1つだけ教える（本人 2026-12-30「やっているゲームなのに使われていないボタンや機能があれば、それは解説、使うように流してあげて」）
// 長い説明の画面は出さない。使える場面で、そのボタンが光る＋指の絵＋短い文と声 → 使えたら終わり。遊びは止めない
// 決まり：
//   ・できた子（use が呼ばれた子）には、もう出さない。教える前に自分で使った子にも出さない
//   ・1回に1つ。前の1つから GAP 分は、つぎを出さない。同じ物は1日1回まで
//   ・押さなかったら だまって消える（SEC 秒）。1回目は次の日、2回目からは REST 日あける
//   ・字が読めない子のために、光る所・指・声だけでも分かるようにする
// 記録：s.tk = { 名前: { n: 使った回数, f: はじめて使った日, sh: 出した回数, d: 最後に出した日, nx: つぎに出してよい日, by: 教えて できたら1 } }
//   n は教える前から数える（使われているかを、あとで控えから確かめるため）
// 足し方：WHAT に1行 → 使える場面で show(名前, 光らせるボタン) → 使えた所で use(名前)
(function (root) {
  'use strict';
  var Tsukau = { GAP: 5, SEC: 10, REST: 3 };
  // t＝小学生の文、k＝小さい子の文（かな）、y＝声、ok＝できた時の文（[文, かな]。無ければ出さない）、hold＝押したままの指
  Tsukau.WHAT = {
    run: { t: '押したまま/歩くと 速い！', k: 'おしたまま/あるくと はやい！', y: 'ここを おしたまま あるくと、はやく はしれるよ。', ok: ['速い！', 'はやい！'], hold: 1 },
    eat: { t: 'おなかが すいた！/ごはんを あげよう', k: 'おなかが すいた！/ごはんを あげよう', y: 'おなかが すいたみたい。ここを おして、ごはんを あげよう。', y1: 'おなかが すいたみたい。おにぎりを 1つ もらったよ。ここを おして、あげてみよう。' },
    ren: { y: 'ふたりで いっしょに こうげき！ ここを おしてみよう。' },   // 戦いの「2人で こうげき！」。見本は futari.js の demo
    kou: { y: 'この あいてに つよい こが いるよ。ここを おすと、なかまを こうたい できるよ。' },   // 戦いの「交代」。見本は koutai.js の demo
    dg3: { y: 'ここを おすと、まちへ かえれるよ。' },   // 地図の「町へ行く」
    dg2: { y: 'ここを おすと、つかえるよ。' },   // 道具のお知らせ（dougu.js）の後、道具を選ぶ画面で光らせる
    eat2: { y: 'これを おすと、たべるよ。' }
  };
  function plus(day, n) { return new Date(Date.parse(day + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  Tsukau.rec = function (s, id) { var k = s.tk = s.tk || {}; return k[id] = k[id] || { n: 0 }; };
  Tsukau.due = function (s, id, day) { var r = (s.tk || {})[id]; return !r || !r.n && !(r.nx > day); };
  Tsukau.used = function (s, id, day, by) { var r = Tsukau.rec(s, id); r.n++; if (r.n === 1) { r.f = day; if (by) r.by = 1; } return r.n; };
  Tsukau.shown = function (s, id, day) { var r = Tsukau.rec(s, id); r.sh = (r.sh || 0) + 1; r.d = day; r.nx = plus(day, r.sh > 1 ? Tsukau.REST : 1); };
  // 何度も出す物（戦いのボタン）：続けて OK 回できるまで、出るたびに見本を出す。できた後も WASURE 日 使わなければ、また出す（本人 2026-12-31「都度出すなり」）
  Tsukau.OK = 3; Tsukau.WASURE = 14;
  Tsukau.mada = function (s, id, day) { var r = (s.tk || {})[id]; return !r || (r.c || 0) < Tsukau.OK || plus(r.u, Tsukau.WASURE) <= day; };
  Tsukau.kekka = function (s, id, day, ok) { var r = Tsukau.rec(s, id); if (ok) { r.c = (r.c || 0) + 1; r.u = day; } else if ((r.c || 0) < Tsukau.OK) r.c = 0; };   // できるようになった後は、まちがえても見本にもどさない
  root.Tsukau = Tsukau; if (typeof module !== 'undefined') module.exports = Tsukau; if (!root.document) return;

  var css = document.createElement('style'); css.textContent = '.tk-on{box-shadow:0 0 0 4px #fff,0 0 0 9px #ff5b86!important;animation:tk-p .8s ease-in-out infinite alternate;z-index:6}@keyframes tk-p{to{box-shadow:0 0 0 4px #fff,0 0 0 17px rgba(255,91,134,.55)}}'
    + '.tk-h{position:absolute;left:66%;top:76%;width:46px;line-height:0;pointer-events:none;z-index:7;filter:drop-shadow(0 2px 2px rgba(0,0,0,.45));animation:tk-t 1s ease-in-out infinite}.tk-h svg{width:100%;height:auto;display:block}.abxy .tk-h{left:-42px;top:16%;animation-name:tk-l}.abxy .tk-h svg{transform:rotate(90deg)}@keyframes tk-l{0%,100%{transform:translate(-14px,0)}45%,60%{transform:none}}.abxy .tk-h.hold{animation-name:tk-o;animation-duration:2.4s}.tk-pd:not(.on) span{color:#ff5b86!important;animation:tk-a .5s ease-in-out infinite alternate}.tk-pd:not(.on) .knob{animation:tk-k 2.4s ease-in-out infinite}@keyframes tk-a{to{opacity:.45}}@keyframes tk-k{0%,12%,100%{transform:none}30%,88%{transform:translate(38%,0)}}.tk-b s{text-decoration:none;display:inline-block}@keyframes tk-t{0%,100%{transform:translate(8px,14px)}45%,60%{transform:none}}@keyframes tk-o{0%,100%{transform:translate(-16px,0)}18%,82%{transform:scale(.94)}}'
    + '.tk-b{position:absolute;right:12px;z-index:5;max-width:min(300px,62vw);background:#fffaf0;color:#2b2340;border:3px solid #ff5b86;border-radius:16px;padding:8px 14px;font-size:20px;font-weight:800;line-height:1.5;word-break:keep-all;pointer-events:none;display:flex;align-items:center;gap:8px}.tk-b img{width:46px;height:46px;object-fit:contain;flex:none}.tk-b img.fl{transform:scaleX(-1)}.tk-b.ok{border-color:#2fae5a;font-size:26px}'
    + '.tk-b.dgb{border-color:#f0a020;bottom:12px;right:auto;left:50%;transform:translateX(-50%);width:max-content;max-width:94%;gap:10px}.tk-b.dgb img{width:76px;height:76px}.tk-b.dgb .dgi{display:flex;flex-direction:column;align-items:center;flex:none;line-height:1;font-style:normal;font-size:40px;color:#ff5b86}.tk-b.dgb .dgi img{width:48px;height:48px}.dgi b{font-size:26px;line-height:1}.tk-b s{text-decoration:none;display:inline-block}.arena .tk-b.dgb{bottom:auto;top:62px}.arena:has(.dgb) .ygi,.fld:has(.dgb) .ygi{visibility:hidden}@media(max-width:480px){.arena:has(.dgb) .tmb{visibility:hidden}}@media(max-height:480px){.tk-b.dgb img{width:52px;height:52px}.fld .tk-b.dgb{max-width:260px;font-size:15px}.fld .tk-b.dgb .dgi{font-size:26px}.fld .tk-b.dgb .dgi img{width:30px;height:30px}.dgi b{font-size:20px}}@media(max-width:480px){.tk-b.dgb img{width:56px;height:56px}}'
    + '.msi .tk-h{left:78%;top:84%}#tl .tk-h{left:-38px;top:2px;animation-name:tk-l}#tl .tk-h svg{transform:rotate(90deg)}.mpb .tk-h{left:12px;top:-50px;animation-name:tk-u}.mpb .tk-h svg{transform:rotate(180deg)}@keyframes tk-u{0%,100%{transform:translate(0,-14px)}45%,60%{transform:none}}.pck .mft>span,.pck .nm2>span{text-align:center}.pck .msi s{text-decoration:none;display:inline-block}@media(max-width:480px){.msi .tk-h{left:0;top:32px;width:34px}#tl .tk-h{left:-21px;top:10px;width:28px}.tk-b{font-size:17px;padding:5px 10px;max-width:58vw}.tk-b img{width:36px;height:36px}}@media(max-height:480px){.tk-b{font-size:16px;padding:4px 10px;max-width:46vw}.tk-b img{width:34px;height:34px}}.tk-s .tk-on,.tk-s .tk-h,.tk-s .tk-pd span,.tk-s .tk-pd .knob{animation:none!important}.tk-s .tk-h{transform:none}';
  document.head.appendChild(css);

  // E＝{ s(), day(), save(), el, box() ふきだしを置く箱, pal() 仲間の絵 { src, flip }, still() 動きを止める設定か, free(出している間か) ほかの話や問題が出ていないか, play(音) }
  var HAND = '<svg viewBox="0 0 52 66"><path d="M17 34V9a5 5 0 0 1 10 0v17l12 3c4 1 6 4 5 8l-3 13c-1 4-4 6-8 6H22c-3 0-5-1-7-4L5 38c-2-4 3-8 7-5z" fill="#fff" stroke="#2b2340" stroke-width="3.4" stroke-linejoin="round"/></svg>';   // 指の絵はレース（race.js の FG）と同じ形
  Tsukau.make = function (E) {
    var M = {}, now = null, last = -1e12, held = false, run = 0, walk = 0, stepAt = 0;
    function say(t) { var Y = root.Yomi; if (Y && Y.auto) Y.say(t); }
    function off() { if (!now) return; clearTimeout(now.t); if (now.b) now.b.classList.remove('tk-on'); if (now.h) now.h.remove(); if (now.d) now.d.classList.remove('tk-pd'); if (now.p) now.p.remove(); now = null; document.documentElement.classList.remove('tk-s'); }
    function lit(id, b, w) { now = { id: id, b: b, h: E.el('<i class="tk-h noruby' + (w.hold ? ' hold' : '') + '" aria-hidden="true">' + HAND + '</i>') }; if (getComputedStyle(b).position === 'static') b.style.position = 'relative'; b.classList.add('tk-on'); b.appendChild(now.h); if (w.hold && (now.d = document.querySelector('.pad'))) now.d.classList.add('tk-pd'); document.documentElement.classList.toggle('tk-s', !!E.still()); }
    function bub(t, ok) { var a = E.pal(), p = E.el('<div class="tk-b novb' + (ok ? ' ok' : '') + '">' + (a ? '<img src="' + a.src + '" alt=""' + (a.flip ? ' class="fl"' : '') + '>' : '') + '<span>' + t.split('/').map(function (q) { return '<s>' + q + '</s>'; }).join(' ') + '</span></div>'), x = E.box(), q = document.querySelector('.abxy'); x.appendChild(p); var X0 = x.getBoundingClientRect(), Q = q && q.getBoundingClientRect(), low = innerHeight <= 480; p.style.bottom = (Q && !low ? X0.bottom - Q.top + 14 : 12) + 'px'; if (Q && low) p.style.right = X0.right - Q.left + 48 + 'px'; /* 低い横向きの画面では、主人公にかからないように、ボタンの左の下へ */ return p; }
    // 太陽神の小さい顔が、短い文と声で知らせる（道具のお知らせ dougu.js）。o＝{ box 置く箱, src 顔の絵, t 文, y 声, ic 品物や場所の絵の HTML（無くてよい）, b 光らせるボタン（無くてよい）, sec 出す秒 }。押さなければ だまって消える
    M.tell = function (o) {
      off(); if (o.b) lit('dg', o.b, {}); else now = { id: 'dg' }; var me = now, left = o.sec || Tsukau.SEC, p = me.p = E.el('<div class="tk-b dgb novb"><img src="' + o.src + '" alt="">' + (o.ic || '') + '<span>' + o.t.split('/').map(function (q) { return '<s>' + q + '</s>'; }).join(' ') + '</span></div>'); o.box.appendChild(p); E.play('put');
      var Y0 = o.box.getBoundingClientRect().bottom, up = [innerHeight > 480 && innerWidth < 1100 && document.querySelector('.fld .abxy'), document.querySelector('.fld #bkp')].filter(function (x) { return x && x.offsetWidth; }).map(function (x) { return Y0 - x.getBoundingClientRect().top + 14; }); var td = innerWidth <= 480 && innerHeight > 480 && !(o.b && o.b.closest('#hpx')) && document.querySelector('.fld .todo'); if (td) { p.style.bottom = 'auto'; p.style.top = td.getBoundingClientRect().bottom - o.box.getBoundingClientRect().top + 6 + 'px'; /* 細い画面は上へ：主人公にかからないように */ } else if (up.length) p.style.bottom = Math.max.apply(null, up) + 'px';   // 十字キーとボタン・「さっきの場所へもどる」に重ねない
      setTimeout(function () { var Y = root.Yomi; if (now === me && Y && Y.ok() && E.s().opt.sound) Y.say(o.y); }, 500);   // 字が読める子にも声で知らせる（音を消している時は出さない）
      (function tick() { me.t = setTimeout(function () { if (now !== me) return; if (!p.isConnected || o.b && !o.b.isConnected || --left <= 0) return off(); tick(); }, 1000); })();
    };
    M.on = function (id) { if (now && !(now.b || now.p).isConnected) off(); /* 画面が変わって消えた物 */ return !!now && (!id || now.id === id); };
    M.off = off;
    M.due = function (id) { return Tsukau.due(E.s(), id, E.day()); };
    M.can = function (id) { return !now && M.due(id) && Date.now() - last > Tsukau.GAP * 6e4 && E.free(); };
    // ボタン b を光らせて教える。出したら true
    M.show = function (id, b, first) {
      var w = Tsukau.WHAT[id]; if (!b || !b.getClientRects().length || !M.can(id)) return false; last = Date.now(); lit(id, b, w); now.p = bub(E.s().small ? w.k : w.t); say(first && w.y1 || w.y); Tsukau.shown(E.s(), id, E.day()); E.save();
      var me = now, left = Tsukau.SEC; (function tick() { me.t = setTimeout(function () { if (now !== me) return; if (!b.isConnected || !E.free(true) || --left <= 0) return off(); tick(); }, 1000); })(); return true;
    };
    // 続きの1か所を光らせるだけ（ごはんの画面の中など）。日数や回数には数えない
    M.point = function (id, b) { var w = Tsukau.WHAT[id]; if (!b) return; off(); lit(id, b, w); setTimeout(function () { if (now && now.b === b) say(w.y); }, 700); };
    // 使えた。教えている最中なら、できたことを短く知らせる
    M.use = function (id) {
      var by = M.on(id), w = Tsukau.WHAT[id], first = Tsukau.used(E.s(), id, E.day(), by || ((E.s().tk || {})[id] || {}).d === E.day()) === 1; if (by) { off(); if (w.ok) { var p = bub(w.ok[E.s().small ? 1 : 0], true); setTimeout(function () { p.remove(); }, 1600); E.play('get'); say(w.ok[1]); } } if (id === 'eat' && M.on('eat2')) off(); if (first) E.save(); return first;
    };
    // ---- 走る：10歩つづけて ふつうに歩いた時に教える。押したまま4歩で「使えた」
    M.held = function (v) { held = v; run = 0; };
    M.step = function (b, auto) {
      var t = Date.now(); if (t - stepAt > 1500) walk = 0; stepAt = t; if (auto) return; if (held) { walk = 0; if (++run === 4) M.use('run'); return; } if (++walk >= 10) M.show('run', b);
    };
    return M;
  };
})(typeof window !== 'undefined' ? window : globalThis);
