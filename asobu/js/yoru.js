// 夜になる見た目と、夜の終わり（2026-12-27、本人依頼「夜になるとゲーム自体が夜になっていき、20時にはプレイできないように」。2026-12-28「18時に睡眠モードに入るように」で、終わりの初めの値を 18:00 に）
// ・終わりの2時間前から、画面の上に色を1枚重ねて、夕焼け→夜へ少しずつ暗くする（動きは付けない。古い iPad でも軽い）
// ・10分前と3分前に絵と声で知らせ、時刻が来たら、今の1問や戦いの切れ目で保存して、夜の画面にする。切れ目が来なくても、5分後には必ず止める
// ・遊んでいる途中で夜になった時は、夜の画面の前に、親のリモコンの「おしまい」と同じ部屋（owari.js の X.lay。仲間に ばいばい→タッチ3回→暗くなる）を1回だけ見せる（2026-12-29、本人依頼「急に終わると怒る。徐々に終わるように」）。夜になってから開いた時・昼間の枠の終わり・親の画面が出ている時は、部屋は出さない。5分後に必ず止める決まりは変えず、部屋の締め切りにする
// ・朝になったら自分で開く。大人は、暗証番号を入れると「今夜だけ長くする」「時刻を変える」ができる。大人の記録（s.oya）は止めない
// ・どのページでも、このファイルを1つ読むだけで効く。<script data-m="…"> main＝あそぶページ（ui.js が Yoru.start を呼ぶ）／cam＝宿題を撮るページ（色を重ねない・開き直さない）／無し＝ほかの遊びのページ
// ・時刻は日本時間で数える（端末の「地域と時刻」を変えても同じ）。端末の時計が、ページの届いた時刻と15分よりずれていたら、届いた時刻の方を使う
// ・遊べる時間の枠（2026-12-28、本人依頼「朝昼晩で計6個、開始と終了を設定できるように」）：waku がある端末は、枠の中だけ遊べる。最後の枠の終わりから、次の日の最初の枠までが夜。昼間の枠の外は、夜ではない画面（Yoru.start の out）
// ・手元で点検する時（127.0.0.1・localhost）は働かない。働かせるには localStorage の kids_yoru に { "test": 1 } を入れる
(function (root) {
  'use strict';
  var MIN = 60000, DAY = 1440 * MIN, JST = 540 * MIN;
  var K = { end: 1080, open: 360, dusk: 120, full: 30, soon: [10, 3], call: [5, 1], hard: 5, heya: 0.5, ends: [1020, 1050, 1080, 1110, 1140, 1170, 1200, 1230, 1260], opens: [300, 360, 420], early: 240, light: 420 };   // 分。end 終わる（18:00）、open 朝に開く、dusk 何分前から暮れ始めるか、full 何分前に夜になりきるか、soon お知らせ、call 夜の前に仲間が呼びに来る（owari.js がある時は、soon の札の代わり）、heya 部屋に使う長さ（区切りを待つのは hard からこの分を引いた所まで）、hard 必ず止めるまで、early 枠の始まりはこの時刻から、light この時刻からは夜と言わない
  // now の時の様子。c＝大人が決めた物 { end, open, off: 止めない, ext: 今日だけ変えた終わりの時刻（ms） }
  // left＝終わりまで（ms。0以下＝夜。止めない時は Infinity）、stop＝終わる時刻、next＝次に開く時刻、dark＝0（昼）〜1（夜）
  // why＝今 遊べない理由（'yoru' 夜、'waku' 昼間の枠の外、'' 遊べる）、then＝次に止まった時の理由
  function state(now, c) {
    c = c || {}; var w = waku(c.waku); if (w) return slot(now, c, w); var e = K.ends.indexOf(c.end) < 0 ? K.end : c.end, o = K.opens.indexOf(c.open) < 0 ? K.open : c.open, d0 = Math.floor((now + JST) / DAY) * DAY - JST, m = (now - d0) / MIN, early = m < o;
    var from = d0 + e * MIN - (early ? DAY : 0), next = d0 + o * MIN + (early ? 0 : DAY), stop = c.ext > next - DAY && c.ext <= next ? c.ext : from;   // 今日だけの時刻は、早くもできる（親のリモコンの「今日だけ 17:00」）
    var l = c.off || stop >= next ? Infinity : stop - now; return { from: from, next: next, stop: stop, left: l, why: l > 0 ? '' : 'yoru', then: 'yoru', dark: early ? 1 : Math.max(0, Math.min(1, (m - (e - K.dusk)) / (K.dusk - K.full))) };
  }
  // ---- 遊べる時間の枠 ---- {"d":[[360,480],null,[960,1080]]}＝朝・昼・夕方の［始まり, 終わり］（0時からの分。使わない枠は null）。早い順で、重ならないこと。形がちがえば null
  function waku(o) {
    var d = o && o.d, l = []; if (!Array.isArray(d) || d.length > 3) return null;
    for (var i = 0; i < d.length; i++) { var a = d[i]; if (a === null) continue; if (!Array.isArray(a) || a.length !== 2 || a[0] % 1 !== 0 || a[1] % 1 !== 0 || a[0] < K.early || a[1] > 1440 || a[1] <= a[0] || l.length && a[0] < l[l.length - 1][1]) return null; l.push([a[0], a[1]]); }
    return l.length ? l : null;
  }
  // 枠がある時の様子。c.ext＝その日の最後の終わり（早くすれば、それより後の枠は無くなる）、c.nw＝［から, まで］今だけ開けた間（ms）。from・next はその日の最後の終わりと次の日の始まりでなく、止まる時刻と次に開く時刻
  function slot(now, c, w) {
    var d0 = Math.floor((now + JST) / DAY) * DAY - JST, m = (now - d0) / MIN, a = w[0][0], z = w[w.length - 1][1], l = [], i, all = [], opens = [];
    for (i = -1; i < 3; i++) (function (d) {
      var x = c.ext > d + a * MIN && c.ext <= d + DAY + a * MIN ? c.ext : 0; opens.push(d + a * MIN);
      w.forEach(function (v, j) { var s = d + v[0] * MIN, e = d + v[1] * MIN; if (x) e = j === w.length - 1 && x > e ? x : Math.min(e, x); if (e > s) l.push([s, e]); });
    })(d0 + i * DAY);
    if (c.nw && c.nw[1] > c.nw[0]) l.push(c.nw.slice()); l.sort(function (p, q) { return p[0] - q[0]; });
    l.forEach(function (v) { var t = all[all.length - 1]; if (t && v[0] <= t[1]) t[1] = Math.max(t[1], v[1]); else all.push(v); });
    for (i = 0; i < all.length - 1 && all[i + 1][0] <= now; i++);
    // その日の最後の枠の後は夜。ただし、まだ明るい間（7時〜17時）は、枠が無くても夜とは言わない
    function why(t, next) { var h = ((t + JST) % DAY) / MIN; return opens.indexOf(next) >= 0 && (h >= K.ends[0] || h < K.light) ? 'yoru' : 'waku'; }
    var stop = all[i][1], next = all[i + 1] ? all[i + 1][0] : stop + DAY, e = Math.max(z, K.ends[0]), left = stop - now;
    return { from: stop, next: next, stop: stop, left: left, why: left > 0 ? '' : why(now, next), then: why(stop, next), dark: m < Math.min(a, K.light) ? 1 : Math.max(0, Math.min(1, (m - (e - K.dusk)) / (K.dusk - K.full))) };
  }
  function mix(a, b, t) { return a + (b - a) * t; }
  // 重ねる色（上・下）。はじめは夕焼けの色、あとから紺色。全体＝画面の全部（字や問題の板にもかかるので、うすく。濃さは 0.3 まで）、景色＝背景の絵だけ（濃く）
  var ALL = [[0, [255, 150, 60, 0], [255, 190, 110, 0]], [0.4, [240, 96, 48, 0.12], [255, 160, 80, 0.08]], [0.65, [92, 44, 110, 0.18], [120, 60, 100, 0.13]], [1, [10, 14, 64, 0.3], [14, 20, 70, 0.22]]],
    VIEW = [[0, [255, 140, 50, 0], [255, 180, 90, 0]], [0.4, [236, 78, 40, 0.42], [255, 150, 60, 0.26]], [0.65, [92, 34, 120, 0.52], [150, 60, 110, 0.38]], [1, [6, 12, 92, 0.66], [8, 20, 96, 0.52]]];
  function sky(d, view) {
    if (d <= 0) return null; var P = view ? VIEW : ALL, i = 1; while (P[i][0] < d) i++; var a = P[i - 1], b = P[i], t = (d - a[0]) / (b[0] - a[0]);
    return [1, 2].map(function (k) { return a[k].map(function (v, j) { return j === 3 ? +mix(v, b[k][j], t).toFixed(3) : Math.round(mix(v, b[k][j], t)); }); });
  }
  // '2026-12-28/1110' を、延ばす時刻（ms）へ。0＝取り消し、null＝形か日がちがう
  function today(t, n, next) { var m = /^(\d{4}-\d\d-\d\d)\/(\d{1,4})$/.exec(t || ''), v = m && +m[2], d0 = Math.floor((n + JST) / DAY) * DAY - JST; if (!m || v > 1440 || new Date(n + JST).toISOString().slice(0, 10) !== m[1]) return null; return v === 0 ? 0 : v === 1440 ? next : d0 + v * MIN; }
  function hm(m) { return Math.floor(m / 60) + ':' + ('0' + m % 60).slice(-2); }
  var X = { K: K, state: state, sky: sky, hm: hm, today: today, waku: waku, calc: calc };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Yoru = X;

  // ---- ここから画面 ----
  var D = document, H = D.documentElement, me = D.currentScript, MODE = me && me.dataset.m || '', DIR = (me && me.src || '').replace(/js\/yoru\.js.*$/, ''), KEY = 'kids_yoru', O = null, off = +mem('kids_yoff') || 0, box = null, on = false, tint = null, was = '', told = {}, touched = 0, finger = false, waits = [], lamp = false, busy = false, asked = 0, dirty = false, retry = 0, shown = 0, kind = '', day = 0, shut = null, chg = 0;
  function mem(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) {} return null; }   // 開き直しても、このタブの間だけ覚えておく物
  // v＝2：終わりの初めの値が18時になってからの設定。それより前に端末で決めた「毎日の終わり」「止めない」は、本人の「18時に」の方を優先して使わない
  function read() { try { var c = JSON.parse(localStorage.getItem(KEY)) || {}; if (c.v !== 2) { delete c.end; delete c.off; } return c; } catch (e) { return {}; } }
  function write(o) { var a = end1(), c = Object.assign(read(), o, { v: 2 }); try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { console.error(e); } if (end1() !== a) chg = Date.now(); tick(); }
  function end1() { var s = state(now(), read()); return s.stop + '/' + (s.left === Infinity); }   // 終わりの時刻が変わった時だけ、待つ5分を数え直す（朝の時刻だけを変えても延びない）
  var LOCAL = /^(127\.0\.0\.1|localhost)$/.test(root.location.hostname);
  function live() { return !root.PianoTameshi && (!LOCAL || !!read().test); }   // PianoTameshi＝大人の「お試し」（piano/tameshi.js）
  function now() { return Date.now() + off; }
  function free() { try { return !!(O && O.free && O.free()); } catch (e) { return false; } }
  function st() { var s = live() ? state(now(), read()) : { left: Infinity, dark: 0, why: '', then: '', next: 0 }; if (MODE === 'cam' && s.left <= 0 && mem('kids_ycam') === String(s.stop)) { s.left = Infinity; s.why = ''; } if (s.why === 'waku' && root.Rimocon && Rimocon.keep && Rimocon.keep()) { s.left = Infinity; s.why = ''; } return s; }   // kids_ycam＝大人が確認を通して「紙を撮る」を選んだ夜。撮るページだけ開く（このタブ・今夜だけ。ゲームは夜のまま）
  // 端末の時計を、ページの届いた時刻（同じサーバーの Date）とくらべる。15分までのずれは、端末の時計のまま
  function clock() {
    if (Date.now() - asked < 5 * MIN && Date.now() >= asked) return; asked = Date.now(); var t0 = Date.now(); if (!live()) return;
    fetch(root.location.pathname + '?t=' + t0, { method: 'HEAD', cache: 'no-store' }).then(function (r) { if (Date.now() - t0 > 20000) return; var d = r.ok && Date.parse(r.headers.get('date') || ''); if (!d) return; var g = d - Date.now(); off = Math.abs(g) > 15 * MIN ? g : 0; mem('kids_yoff', off); asked = Date.now(); tick(); }, function () {});
  }
  function el(h) { var d = D.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  function say(t) {
    if (O && O.voice && !O.voice()) return Promise.resolve(); if (root.Yomi && Yomi.say) { X.talk = true; try { return Yomi.say(t, true); } finally { X.talk = false; } }   // 夜の画面の間は、ここからの声だけを通す（yomi.js）
    if (!root.speechSynthesis || !root.SpeechSynthesisUtterance) return Promise.resolve();
    return new Promise(function (ok) { try { var u = new SpeechSynthesisUtterance(t); u.lang = 'ja-JP'; u.rate = 0.9; if (!root.Sound) u.volume = 0.5; u.onend = u.onerror = ok; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { ok(); } });
  }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  var MOON = '<svg class="yrm" viewBox="0 0 100 100" aria-hidden="true"><path d="M44 8h28v8h8v8h8v44h-8v12h-8v8H34v-8H22v-8h20v-8h12V56h8V28h-8v-8H44z" fill="#ffe58a"/><path d="M62 28h6v28h-6zM54 56h8v8h-8z" fill="#f6cf5a"/></svg>';
  var css = '#yrt{position:fixed;inset:0;z-index:2147483000;pointer-events:none}'
    + '#yrs{position:fixed;z-index:2147483001;left:50%;top:calc(84px + env(safe-area-inset-top));transform:translateX(-50%);display:flex;align-items:center;gap:12px;padding:6px 22px 6px 12px;border-radius:18px;background:#16205c;color:#fff;border:3px solid #ffe58a;font:800 24px/1.3 "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;pointer-events:none;box-shadow:0 4px 0 rgba(0,0,0,.35);white-space:nowrap}#yrs svg{width:54px;height:54px;flex:none}#yrs small{display:block;font-size:17px;font-weight:700;color:#dfe5ff}'
    + '#yrb{position:fixed;inset:0;z-index:2147483002;margin:0;padding:0;display:block;overflow:hidden;color:#fff;font-family:"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;text-align:center;background:linear-gradient(#0a1038,#1c2a6e 62%,#33407f);touch-action:none;-webkit-user-select:none;user-select:none}#yrb.in{animation:yrin 1.6s ease-out}@keyframes yrin{from{opacity:0}to{opacity:1}}'
    + '#yrb.hi{color:#14285e;background:linear-gradient(#bfe3ff,#e4f3ff 62%,#fff3d6)}.hi .yrc{top:calc(12vh + env(safe-area-inset-top));gap:16px}.hi .yrc span{color:#14285e}'
    + '.yrw{position:absolute;inset:0;width:100%;height:100%}.yrc{position:absolute;left:0;right:0;top:calc(7vh + env(safe-area-inset-top));display:flex;flex-direction:column;align-items:center;gap:8px;padding:0 12px}.yrc .yrm{width:min(17vh,150px);height:min(17vh,150px)}.yrc b{font-size:clamp(28px,min(8vw,6.4vh),58px);line-height:1.25;font-weight:900}.yrc em{font-style:normal;font-weight:800;color:#ffe58a;font-size:clamp(17px,min(4.4vw,3.2vh),28px);line-height:1.4}.yrc span{font-size:clamp(20px,min(5vw,3.8vh),34px);line-height:1.4;font-weight:700;color:#dfe5ff}'
    + '#yrb button{font:700 18px/1.25 "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;min-height:48px;padding:6px 16px;border-radius:14px;border:2px solid rgba(255,255,255,.55);background:rgba(10,16,56,.72);color:#eef1ff;margin:0;box-shadow:none}#yrb .yrv{width:64px;height:56px;padding:0;font-size:28px;margin-top:2px}#yrb .yra{position:absolute;right:calc(12px + env(safe-area-inset-right));bottom:calc(12px + env(safe-area-inset-bottom));font-size:16px}'
    + '.yrx{display:flex;align-items:center;gap:10px;padding:2px 18px 2px 8px;border-radius:16px;background:#fff8e6;color:#14285e}.yrx img{width:max(56px,min(12vh,110px));height:max(56px,min(12vh,110px))}.yrc .yrx b{font-size:clamp(18px,min(4.6vw,3.4vh),30px)}.yrp{position:absolute;left:50%;bottom:9vh;width:min(86vw,62vh,560px);aspect-ratio:560/250;transform:translateX(-50%)}.yrp img{position:absolute;max-width:none}.yrp .yrap{width:46%;left:4%;bottom:24%}.yrp .yrbp{width:46%;right:4%;bottom:24%}.yrp .yrcp{width:54%;left:23%;bottom:3%}.yrp svg{position:absolute;left:0;bottom:0;width:100%}.yrp.tr .yrap{left:-3%}.yrp.tr .yrbp{right:-3%}.yrp.tr{width:min(84vw,62vh,560px)}.yrp i{position:absolute;font:900 clamp(20px,4vh,38px)/1 sans-serif;color:#cfd8ff;font-style:normal}'
    + '#yrh{position:fixed;inset:0;z-index:2147483002;margin:0;padding:0;display:block;overflow:hidden;color:#fff;font-family:"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;text-align:center;touch-action:none;-webkit-user-select:none;user-select:none;animation:yrin .9s ease-out}#yrh>button{position:absolute;z-index:8;bottom:calc(12px + env(safe-area-inset-bottom));font:800 15px/1.2 "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;min-height:46px;margin:0;padding:4px 14px;border:2px solid #3a2a18;border-radius:16px;background:#fff;color:#3a2a18;box-shadow:none;opacity:.85}#yrh>.yrv{left:calc(12px + env(safe-area-inset-left));width:68px;height:60px;font-size:30px;padding:0}#yrh.out{pointer-events:none}#yrh.out .owt,#yrh.out>button{opacity:0!important;transition:opacity .3s!important}#yrh>.yra{right:calc(12px + env(safe-area-inset-right))}#yrh>.ow.dim~button{opacity:.4;transition:opacity 15s}@media(max-aspect-ratio:1/1){#yrh>button{bottom:auto;top:calc(12px + env(safe-area-inset-top))}}'
    + '.yrd{position:fixed;inset:0;z-index:2147483003;display:flex;align-items:center;justify-content:center;background:rgba(4,8,30,.66);padding:10px;box-sizing:border-box;font-family:"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif}.yrd>div{background:#fff8e6;color:#14285e;border:4px solid #14285e;border-radius:18px;padding:14px 18px;max-width:560px;width:100%;max-height:100%;overflow:auto;box-sizing:border-box;text-align:center;font-size:18px;line-height:1.5}.yrd h2{font-size:22px;margin:0 0 6px;line-height:1.35}.yrd h3{font-size:18px;margin:12px 0 4px;text-align:left}.yrd p{margin:0 0 4px;font-size:16px}.yrg{display:flex;flex-wrap:wrap;gap:8px}'
    + '.yrd button{font:700 18px/1.2 "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;min-height:48px;min-width:64px;padding:6px 12px;margin:0;border:3px solid #14285e;border-radius:12px;background:#fff;color:#14285e;box-shadow:none}.yrd button.y{background:#ffd84d}.yrd .z{margin-top:14px;justify-content:center}'
    + '@media(max-width:560px){#yrs{font-size:20px;padding:4px 14px 4px 8px;gap:8px}#yrs svg{width:42px;height:42px}#yrs small{font-size:15px}}@media(max-height:480px){#yrs{top:calc(54px + env(safe-area-inset-top))}.yrc{top:4vh;gap:2px;right:44%}.yrp{left:73%;width:min(48vw,86vh);bottom:22vh}.yrd h3{margin-top:6px}.yrd button{min-height:44px}}@media print{#yrt,#yrs,#yrb,#yrh,.yrd{display:none!important}}';
  // 景色だけにかける色（--y1・--y2）。歩く画面では、主人公のまわりが明るい（ランタン。--lx・--ly は主人公のいる所）。はじめの画面は、星と月を出す
  var STAR = "url(\"data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="420" height="300" fill="#fff"><path d="M30 40h4v4h-4zM120 90h3v3h-3zM210 30h5v5h-5zM300 110h3v3h-3zM380 50h4v4h-4zM70 170h3v3h-3zM170 200h4v4h-4zM260 180h3v3h-3zM350 230h5v5h-5zM20 260h4v4h-4zM140 280h3v3h-3zM400 160h3v3h-3z"/></svg>') + "\")";
  // 明かりの板は小さく作って10倍に広げる（画面の9倍の板を持つと、古い iPad のメモリを使いすぎるため）
  css += '.yrl body{visibility:hidden}.yr1 .fld,.yr1 .arena,.yr1 .dojo,.yr1 .ttl,.yr1 .chi,.yr1 .kvw,.yr1 .ky-l{isolation:isolate}.yr1 .fld::after{content:"";position:absolute;left:35%;top:35%;width:30%;height:30%;will-change:transform;pointer-events:none;background:radial-gradient(circle at 50% 50%,rgba(255,214,120,.1) 0,rgba(255,190,90,.06) 9px,var(--y1) 33px);transform:translate3d(var(--lx,0px),var(--ly,0px),0) scale(10)}'
    + '.yr1 .arena::before,.yr1 .dojo::before,.yr1 .ttl::before,.yr1 .chi::before,.yr1 .kvw::before,.yr1 .ky-l::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(var(--y1),var(--y2))}.yr1 .act img{filter:brightness(var(--yb))}'
    + '.yr1 .fld>.todo,.yr1 .fld>#hpx,.yr1 .fld>#bg,.yr1 .fld>.toast,.yr1 .fld>#mm,.yr1 .fld>.loot{z-index:1}.yoru .ttl::before{background:' + STAR + ' 0 0/420px 300px,linear-gradient(var(--y1),var(--y2))}';
  H.appendChild(el('<style>' + css + '</style>'));

  function rgba(c) { return 'rgba(' + c + ')'; }
  function paint(d) {
    var q = Math.round(d * 90) / 90, big = !!D.querySelector('.rc,.mi,.tc') || MODE === '', c = MODE === 'cam' ? null : sky(q), v = c && sky(q, true), k = c ? c.join('|') + big : ''; if (k === was) return; was = k; H.classList.toggle('yr1', !!c); H.classList.toggle('yoru', !!c && d > 0.6); if (!c) { if (tint) tint.remove(); tint = null; return; }
    if (big) c = c.map(function (x) { return x.slice(0, 3).concat(+(x[3] * 1.35).toFixed(3)); });   // 立体の遊び（レース・ゲームセンター・家）は、景色だけを分けられないので、全体を少し濃く
    H.style.setProperty('--y1', rgba(v[0])); H.style.setProperty('--y2', rgba(v[1])); H.style.setProperty('--yb', (1 - 0.34 * d).toFixed(2));
    if (!tint) { tint = D.createElement('div'); tint.id = 'yrt'; H.appendChild(tint); } tint.style.background = 'linear-gradient(' + rgba(c[0]) + ',' + rgba(c[1]) + ')'; if (!lamp) { lamp = true; requestAnimationFrame(follow); }
  }
  // 明かりを主人公に合わせる。色の板を動かすだけで、描き直さない
  var lx = 0, ly = 0;
  function follow() {
    if (!tint) { lamp = false; return; } requestAnimationFrame(follow); var W = root.Walk && Walk.now, f = W && W.canvas && W.canvas.isConnected && W.canvas.parentNode; if (!f || !W.lit) return; var x = Math.round(W.lit[0] - W.canvas.clientWidth / 2), y = Math.round(W.lit[1] - W.canvas.clientHeight / 2 - 30);
    if (x !== lx || y !== ly || f.dataset.yl !== '1') { lx = x; ly = y; f.dataset.yl = '1'; f.style.setProperty('--lx', x + 'px'); f.style.setProperty('--ly', y + 'px'); }
  }
  function soon(n, w) {                             // 10分前・3分前のお知らせ。遊びは止めない。さわる所の邪魔もしない
    var o = D.getElementById('yrs'), a = n === 0, y = w !== 'waku', t = y ? (a ? 'もうすぐ よるだよ' : 'もう よるに なるよ') : a ? 'もうすぐ おやすみの じかん' : 'もう おやすみの じかん'; if (o) o.remove(); o = el('<div id="yrs" role="status">' + (y ? MOON : '') + '<div>' + t + '<small>' + (a ? 'あと すこしで おしまい' : 'いまの ぶんで おしまい') + '</small></div></div>');
    H.appendChild(o); setTimeout(function () { o.remove(); }, 9000); if (!(root.speechSynthesis && speechSynthesis.speaking) && !D.querySelector('.jgo')) say(t + (a ? '。あと すこしで、おしまい。' : '。いまの ぶんで、おしまい。'));   // 問題を読んでいる途中なら、声は重ねない
  }

  function calls(w) { return w !== 'waku' && root.Owari && Owari.visit ? K.call : K.soon; }
  function mate() { return root.Rimocon && Rimocon.mate ? Rimocon.mate() : null; }
  function tell(n, w) { if (calls(w) === K.soon) return soon(n, w); Owari.visit(mate(), 'ie', '', n, function (t) { if (!(root.speechSynthesis && speechSynthesis.speaking) && !D.querySelector('.jgo')) say(t); }); }

  // ---- おしまいの部屋（owari.js）---- 夜の画面の前に1回だけ。部屋も「夜の画面が出ている間」に数える（on）ので、下の遊び・問題・親の画面は動かない
  var heya = null, hush = null;
  // 部屋に使える長さ（ms）。0＝出さない
  function room() {
    var s = st(); if (MODE === 'cam' || s.why !== 'yoru' || !root.Owari || !Owari.lay || root.Rimocon && Rimocon.on && Rimocon.on() || root.Ochi && Ochi.on && Ochi.on() || mem('kids_yheya') === String(s.stop)) return 0;
    var r = K.hard * MIN - Math.min(-s.left, Date.now() - chg); return r >= 5000 ? r : 0;
  }
  function part() { if (heya) heya.end(); heya = null; if (hush) { if (root.Bgm && Bgm.hush) Bgm.hush(hush.v); hush = null; } }   // 部屋を片づける
  // 部屋を出す。暗くなり始めたら（または、親が延ばして部屋が片づいたら）終わる
  function lay(ms) {
    var s = st(), b = el('<div id="yrh" class="ov novb noruby" role="dialog" aria-label="おしまい"><button class="yrv noic" aria-label="声で聞く">🔊</button><button class="yra noic">おうちの方へ</button></div>'); mem('kids_yheya', String(s.stop));
    kind = 'yoru'; shown = s.next; day = Math.floor((now() + JST) / DAY); on = true; guard(b); box = b; H.appendChild(b); ['yrs', 'owv'].forEach(function (i) { var x = D.getElementById(i); if (x) x.remove(); });
    still(true); if (root.Yomi && Yomi.stop) Yomi.stop(); if (root.Bgm && Bgm.hush) hush = { v: Bgm.hush(true) }; setTimeout(function () { H.classList.toggle('yrl', on); }, 900);
    return new Promise(function (ok) {
      var t = 0, end = function () { clearTimeout(t); clearInterval(look); ok(); }, look = setInterval(function () { if (box !== b) end(); }, 200);
      heya = Owari.lay(b, { k: 'ie', w: 'きょうは おしまいだよ', pal: mate(), say: say, tsu: tsu(), until: Date.now() + ms, fin: function () { t = setTimeout(end, 15000); } });
    });
  }

  // 途中の家がある時（ui.js の tsuzuki）。部屋の始めと夜の画面で「つづきは あした」を絵と声で見せる
  function tsu() { try { var t = O && O.tsu && O.tsu(); return t ? { pic: t.pic, w: '☀️ つづきは あした！', say: 'おうちは、ちゃんと とってあるよ。つづきは、あした つくろうね。' } : null; } catch (e) { console.error(e); return null; } }

  // ---- 夜の画面 ----
  var WORLD = (function () {
    var s = '', i, x, y, z, q = 7; function r() { q = (q * 16807) % 2147483647; return q / 2147483647; }
    for (i = 0; i < 70; i++) { x = Math.round(r() * 1000); y = Math.round(r() * 560); z = r() > 0.82 ? 6 : r() > 0.5 ? 4 : 3; s += '<rect x="' + x + '" y="' + y + '" width="' + z + '" height="' + z + '" fill="' + (z === 6 ? '#ffeeb0' : '#cdd7ff') + '" opacity="' + (0.45 + r() * 0.5).toFixed(2) + '"/>'; }
    return '<svg class="yrw" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + s
      + '<path d="M0 1000V760h60v-30h90v-30h110v30h80v30h90v30h120v-30h70v-40h120v-30h110v40h80v30h70v240z" fill="#18235f"/><path d="M0 1000V850h110v-30h140v-20h500v20h130v30h120v150z" fill="#111a4a"/>'
      + '<g><path d="M90 850v-60h20v-20h20v-20h40v20h20v20h20v60z" fill="#0c1338"/><rect x="138" y="800" width="24" height="24" fill="#ffd96b"/><path d="M800 830v-50h18v-18h18v-16h36v16h18v18h18v50z" fill="#0c1338"/><rect x="842" y="790" width="22" height="22" fill="#ffd96b"/></g></svg>';
  })();
  var QUILT = '<svg viewBox="0 0 560 130" aria-hidden="true"><path d="M16 130V52h20V32h40V20h408v12h40v20h20v78z" fill="#4c62c9"/><path d="M16 74V52h20V32h40V20h408v12h40v20h20v22h-20V54h-40V42H76v12H36v20z" fill="#eef2ff"/><g fill="#6d83e6"><path d="M76 74h36v36H76zM192 62h36v36h-36zM332 62h36v36h-36zM448 74h36v36h-36z"/></g><g fill="#ffe58a"><path d="M144 78h16v16h-16zM272 74h16v16h-16zM400 78h16v16h-16z"/></g></svg>';
  function clk(t) { var m = Math.round((t + JST) % DAY / MIN); return (Math.floor((t + JST) / DAY) > Math.floor((now() + JST) / DAY) ? 'あした ' : '') + Math.floor(m / 60) + 'じ' + (m % 60 ? m % 60 + (/[2579]$/.test(m % 60) ? 'ふん' : 'ぷん') : ''); }
  // 昼間の枠の外の画面。あそぶページでは Yoru.start の out が出す画面を使い、これは それが無い時と、読みこむ前だけ
  function rest(next) {
    var g = DIR + '../game/b_pet_', b = el('<div id="yrb" class="hi ov novb noruby" role="dialog" aria-label="おやすみの時間"><div class="yrc"><b>おやすみの じかん</b><span>つぎは ' + clk(next) + 'から</span></div><div class="yrp"><img class="yrap" src="' + g + 'phoenix_1_sleep.webp" alt=""><img class="yrbp" src="' + g + 'unicorn_1_sleep.webp" alt="">' + QUILT + '</div><button class="yra noic">おうちの方へ</button></div>');
    return b;
  }
  function build(anim) {
    if (kind === 'waku') return guard(rest(shown)); var x = tsu(), p = O && O.pal && O.pal() || '', g = DIR + '../game/b_pet_';   // p＝目をとじた相棒の絵（ある子だけ）。まん中で、いっしょに眠る
    var b = el('<div id="yrb" class="ov novb noruby' + (anim ? ' in' : '') + '" role="dialog" aria-label="夜">' + WORLD + '<div class="yrc">' + MOON + '<b>よるに なったよ</b><span>また あした あそぼうね</span>' + (x ? '<div class="yrx"><img src="' + x.pic + '" alt=""><b>☀️ つづきは あした</b></div>' : '') + (tip() ? '<em>はやく ねると、あしたは すこし つよく なれるよ</em>' : '') + (O && O.tree && O.tree() && !x ? '<em>ねている あいだに、ほしの みが そだつよ</em>' : '') + (root.speechSynthesis ? '<button class="yrv noic" aria-label="声で聞く">🔊</button>' : '') + '</div><div class="yrp' + (p ? ' tr' : '') + '"><img class="yrap" src="' + g + 'phoenix_1_sleep.webp" alt=""><img class="yrbp" src="' + g + 'unicorn_1_sleep.webp" alt="">' + (p ? '<img class="yrcp" src="' + p + '" alt="">' : '') + QUILT + '<i style="left:25%;top:4%">z</i><i style="right:8%;top:-4%">Z</i></div><button class="yra noic">おうちの方へ</button></div>'); return guard(b);
  }
  function guard(b) {
    ['pointerdown', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'click'].forEach(function (k) { b.addEventListener(k, function (e) { e.stopPropagation(); if (k === 'touchmove' && e.cancelable) e.preventDefault(); }, { passive: false }); });
    var v = b.querySelector('.yrv'); if (v) v.addEventListener('click', function () { say(heya ? heya.words() : bye()); }); b.querySelector('.yra').addEventListener('click', function () { X.adult(); }); return b;
  }
  function tip() { return !!(O && O.tip && O.tip()); }   // 早く寝た次の日は少し強い（neru.js）。寝る前のここで伝える
  function bye() { if (kind === 'waku') return 'おやすみの じかんだよ。つぎは、' + clk(shown) + 'から、あそべるよ。' + (tsu() ? 'おうちの つづきは、' + (/あした/.test(clk(shown)) ? 'あした' : 'あとで') + ' つくろうね。' : ''); return 'よるに なったよ。きょうは おしまい。また あした、あそぼうね。' + (tsu() ? 'おうちの つづきは、あした つくろうね。' : '') + (tip() ? 'はやく ねると、あしたは すこし つよく なれるよ。' : '') + (O && O.tree && O.tree() ? 'ねている あいだに、ほしの みが そだつよ。' : ''); }
  function close() { part(); if (box) box.remove(); box = null; var f = shut; shut = null; if (f) try { f(); } catch (e) { console.error(e); } }
  function show(anim) {
    var s = st(); close(); kind = s.why || 'yoru'; shown = s.next; if (!on) day = Math.floor((now() + JST) / DAY); on = true;
    var out = O && O.out || root.Rimocon && Rimocon.out; if (kind === 'waku' && out) try { shut = out(shown) || function () {}; } catch (e) { console.error(e); } if (!shut) { box = build(anim); H.appendChild(box); } setTimeout(function () { H.classList.toggle('yrl', on); }, anim ? 1700 : 0);   // yrl＝下の絵をかくして、描かせない
    var n = D.getElementById('yrs'); if (n) n.remove(); still(true); }
  var held = false; function still(v) { if (!root.Clock || !Clock.pause) return; if (v) { if (!Clock.paused) { held = true; Clock.pause(true); } } else if (held) { held = false; Clock.pause(false); } }   // ほかの板が止めていた時は、もどさない
  function hide() { if (!on) return; on = dirty = false; H.classList.remove('yrl'); close(); still(false); if (root.Yomi) Yomi.stop(); var l = waits; waits = []; l.forEach(function (f) { f(); }); }
  // 夜の画面にして、保存し、声で知らせてから、開き直す（遊びを全部止めて、電池を使わない形で朝を待つ）。保存できない時・電波が無い時は、上から重ねたままにして、30秒おきにやり直す
  async function lock() {
    if (on || busy) return; busy = true; dirty = MODE !== 'cam'; var ms = room(), old = null; if (!ms) show(true);
    try { if (ms) {                                 // 保存は、部屋を出したらすぐ。失敗しても部屋は進め、後で leave がやり直す
        var kp = Promise.resolve().then(keep).catch(function (e) { console.error(e); }); try { await lay(ms); } catch (e) { console.error(e); } await kp; if (!on) return;   // 途中で延ばされた
        if (box && box.id === 'yrh') { var h = heya; old = box; old.classList.add('out'); heya = box = null; show(true); setTimeout(function () { if (h) h.end(); old.remove(); }, 1700); }   // 部屋の上に、夜の画面をゆっくり重ねる
      } else await keep(); await Promise.race([Promise.all([say(bye()), wait(2500)]), wait(12000)]); } catch (e) { console.error(e); } finally { busy = false; } return leave();
  }
  function keep() { if (MODE === 'main' && !O) return Promise.resolve(false); return O && O.stop ? Promise.race([O.stop(), wait(8000)]) : Promise.resolve(true); }
  // 今、このページを開けるか。開けないのに開き直すと、夜の画面でなく「ページを開けません」になる
  function reach() { return Promise.race([fetch(root.location.pathname + '?t=' + Date.now(), { method: 'HEAD', cache: 'no-store' }).then(function (r) { return r.ok; }, function () { return false; }), wait(6000)]); }
  async function leave() {                       // 同じ夜に開き直すのは1回だけ（時計のずれなどで、くり返さないため）
    var k = String(st().stop); if (!on || busy || !dirty || D.querySelector('.yrd')) return; if (mem('kids_yre') === k) { dirty = false; return; } busy = true; retry = Date.now() + 30000;
    try { if (await keep() === true && await reach() && on && !D.querySelector('.yrd')) { mem('kids_yre', k); if (MODE === '' && root === root.top) root.location.replace(DIR); else root.location.reload(); await wait(9000); } } catch (e) { console.error(e); } finally { busy = false; }
  }
  // 朝になったら、1回だけ開き直す（はじめの画面が前の日のままなので）。できなければ、そのまま夜の画面だけを外す
  async function morning() { if (busy) return; busy = true; try { for (var i = 0; i < 3 && MODE !== 'cam' && await keep() === true; i++) if (!await reach()) await wait(3000); else { root.location.reload(); await wait(9000); break; } } catch (e) { console.error(e); } finally { busy = false; } hide(); }
  // まだ待っている時に、「これが できたら おしまい」を1回だけ伝える（ui.js の machi）。いつも false
  function machi(k) { k += '_m'; if (O && O.machi && !told[k] && O.machi()) told[k] = 1; return false; }
  function calm(hard) { if (hard) return true; if (finger || root.Rimocon && Rimocon.on && Rimocon.on()) return false;   // 親の「おしまい」の部屋を、途中で切らない
    var q = Date.now() - touched; return O && O.ready ? O.ready(q) : q > 20000; }
  function tick() {
    if (D.hidden) return; var s = st(), f = free(); paint(Math.max(s.dark, root.Rimocon && Rimocon.dusk ? Rimocon.dusk() : 0));   /* 親が入れた終わりの前も、夕焼けにする（owari.js） */
    if (s.left > 0 || f) { if (on && !f && now() >= shown && (kind === 'yoru' || Math.floor((now() + JST) / DAY) !== day)) return void morning(); hide(); var L = calls(s.then); if (!f) L.forEach(function (m, i) { var k = s.stop + '_' + i; if (s.left <= m * MIN && !told[k] && !D.querySelector('.kr,.kre')) { told[k] = 1; if (!(L[i + 1] && s.left <= L[i + 1] * MIN)) tell(i, s.then); } }); return; }   // .kr・.kre＝持ち方のお知らせと目の休憩（shisei.js）。出ている間は待って、閉じてから知らせる
    if (on) { if (s.why !== kind || s.next !== shown) show(false); if (box && !box.isConnected) H.appendChild(box); still(true); if (dirty && Date.now() >= retry) leave(); return; } if (!busy && !D.querySelector('.yrd') && (calm(Math.min(-s.left, Date.now() - chg) >= (K.hard - (room() ? K.heya : 0)) * MIN) || machi(s.stop))) lock();
  }

  // ---- 大人の方 ---- 入口の暗証番号は kagi.js
  function sheet(h, f) { var o = el('<div class="yrd ov novb noruby"><div role="dialog">' + h + '</div></div>'); ['pointerdown', 'touchstart', 'touchmove'].forEach(function (k) { o.addEventListener(k, function (e) { e.stopPropagation(); }, { passive: true }); }); o.addEventListener('click', function (e) { e.stopPropagation(); var b = e.target.closest('button'); if (b) f(b, o); }); H.appendChild(o); return o; }
  X.adult = async function () {
    if (D.querySelector('.yrd') || !await Kagi.ask()) return;
    var c, s, o = sheet('', function (b) {
      var k = b.dataset.k, v = +b.dataset.v; if (k === 'x') { o.remove(); if (root.Sound && Sound.unlock) Sound.unlock(); return tick(); }
      s = state(now(), read()); if (k === 'nw') { write({ nw: v ? [now(), Math.max(now(), s.stop) + v * MIN] : 0 }); return draw(); } if (k === 'wz') { write({ waku: 0, ext: 0, nw: 0 }); return draw(); } if (k === 'cam') { mem('kids_ycam', String(s.stop)); o.remove(); if (MODE === 'cam') return tick(); root.location.href = DIR + 'toru/'; return; } if (k === 'end') write(v ? { end: v, off: 0, ext: 0 } : { off: 1, ext: 0 }); else if (k === 'open') write({ open: v, ext: 0 }); else write({ ext: v < 0 ? 0 : v ? Math.min(s.next, Math.max(now(), s.from) + v * MIN) : s.next }); draw();
    });
    function row(k, l, f) { return '<div class="yrg">' + l.map(function (x) { return '<button class="noic' + (f(x[0]) ? ' y' : '') + '" data-k="' + k + '" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>'; }
    function drawW(w) {                          // 遊べる時間の枠がある時。枠を変えるのは、親のリモコンから
      var y = o.firstChild.scrollTop, t = new Date(s.stop + JST); o.firstChild.innerHTML = '<h2>遊べる時間</h2><p><b>' + w.map(function (v) { return hm(v[0]) + '〜' + hm(v[1]); }).join('　') + '</b><br>' + (s.left > 0 ? '今は遊べます（' + hm(t.getUTCHours() * 60 + t.getUTCMinutes()) + ' まで）' : '今は遊べない時間です（次は ' + clk(s.next).replace('あした', '明日').replace('じ', '時').replace(/[ふぷ]ん/, '分') + 'から）') + '<br>時間を変えるのは、親のリモコンから。</p>'
        + (s.left <= 0 ? '<h3>宿題を入れる</h3><div class="yrg"><button class="noic" data-k="cam">宿題の紙を撮る</button></div>' : '') + '<h3>今だけ長くする</h3>' + row('nw', [[30, '30分'], [60, '1時間']].concat(c.nw && c.nw[1] > now() ? [[0, 'とりけす']] : []), function () { return false; })
        + '<h3>この端末だけ、枠をやめる</h3><div class="yrg"><button class="noic" data-k="wz">' + (c.off ? '枠をやめる' : '毎日 ' + hm(X.end()) + ' の終わりにもどす') + '</button></div><div class="yrg z"><button class="noic y" data-k="x">閉じる</button></div>'; o.firstChild.scrollTop = y;
    }
    function draw() {
      c = read(); s = state(now(), c); var w = waku(c.waku); if (w) return drawW(w); var e = c.off ? 0 : K.ends.indexOf(c.end) < 0 ? K.end : c.end, p = K.opens.indexOf(c.open) < 0 ? K.open : c.open, x = s.stop !== s.from, t = new Date(s.stop + JST), y = o.firstChild.scrollTop;
      o.firstChild.innerHTML = '<h2>夜の終わりの時刻</h2><p><b>' + (c.off ? '止めません（暗くはなります）' : s.stop >= s.next ? '今夜は、朝まで止めません' : (x ? '今夜は ' : '毎日 ') + hm(t.getUTCHours() * 60 + t.getUTCMinutes()) + ' に終わり、朝 ' + hm(p) + ' に開きます') + '</b><br>この端末だけの設定です。</p>'
        + (s.left <= 0 ? '<h3>明日の宿題を入れる</h3><div class="yrg"><button class="noic" data-k="cam">宿題の紙を撮る</button><span style="font-size:16px;align-self:center">ゲームは夜のまま</span></div>' : '')
        + (c.off ? '' : '<h3>今夜だけ長くする</h3>' + row('ext', [[30, '30分'], [60, '1時間'], [0, '朝まで']].concat(x ? [[-1, 'いつもの時刻にもどす']] : []), function (v) { return v === 0 && s.stop >= s.next; }))
        + '<h3>毎日の終わり</h3>' + row('end', K.ends.map(function (m) { return [m, hm(m)]; }).concat([[0, '止めない']]), function (v) { return v === e; }) + '<h3>朝に開く時刻</h3>' + row('open', K.opens.map(function (m) { return [m, hm(m)]; }), function (v) { return v === p; }) + '<div class="yrg z"><button class="noic y" data-k="x">閉じる</button></div>'; o.firstChild.scrollTop = y;
    } draw();
  };

  // あそぶページから。o＝{ out(next): 昼間の枠の外の画面を出し、閉じる関数を返す（next＝次に遊べる時刻 ms。出ている間に next が変われば、閉じてからもう一度呼ぶ）, free(): 止めない記録か, ready(さわってからの ms): 今が切れ目か, stop(): 途中を残して保存（できたら true）, pal(): 目をとじた相棒の絵, voice(): 声を出してよいか }
  X.start = function (o) { O = o; if (on) show(false); tick(); };
  X.end = function () { var c = read(); return K.ends.indexOf(c.end) < 0 ? K.end : c.end; };   // 毎日の終わり（分）
  // 親のリモコン（../enkaku/）から。受け取るのは enkaku.js。変えたら true、形がちがえば何も変えずに false
  // end＝毎日の終わり（分。K.ends のどれか。0＝止めない）、open＝朝に開く時刻（分。K.opens のどれか）、today＝その日だけの終わり '2026-12-28/1110'（日／分。毎日の終わりより早くてもよい。1440＝朝まで、0＝取り消し。日がちがえば入れない）
  // waku＝遊べる時間の枠 {"d":[[360,480],[720,780],[960,1080]]}（0＝枠をやめる）。枠がある間は、end・open は覚えるだけで使わず、today は最後の枠の終わりになる
  // ynow＝今からその時刻まで開ける '2026-12-28/870'（日／分。1440＝24時、0＝取り消し。過ぎた時刻・ちがう日は入れない）
  X.set = function (o) { var w = calc(o, read(), now()); if (w) write(w); return !!w; };
  // c に o を入れると変わる物。形がちがえば null
  function calc(o, c, n) {
    var w = {}, t; if (!o || !Object.keys(o).length || !Object.keys(o).every(function (k) { return ['end', 'open', 'today', 'waku', 'ynow'].indexOf(k) >= 0; })) return null;
    if ('end' in o) { if (o.end !== 0 && K.ends.indexOf(o.end) < 0) return null; if (o.end) { w.end = o.end; w.off = 0; } else w.off = 1; }
    if ('open' in o) { if (K.opens.indexOf(o.open) < 0) return null; w.open = o.open; }
    // y＝今からの時刻（ms）。過ぎた時刻・ちがう日は null。ほかの項目と一緒に届いた時は、その分だけ入れない
    var y = 'ynow' in o ? today(o.ynow, n, Math.floor((n + JST) / DAY) * DAY - JST + DAY) : null; if (y && y <= n) y = null; if ('ynow' in o && y === null && Object.keys(o).length === 1) return null;
    var l0 = waku(c.waku), l = l0; if ('waku' in o) { l = o.waku ? waku(o.waku) : null; if (o.waku && !l) return null; if (JSON.stringify(l) !== JSON.stringify(l0)) { w.waku = l ? { d: l } : 0; w.ext = 0; w.nw = 0; } }   // 同じ値がもう一度届いても、延ばした分は消さない
    if (!l) {
      var s0 = state(n, c), long = !l0 && s0.stop >= s0.next, e0 = K.ends.indexOf(c.end) < 0 ? K.end : c.end; if ('end' in o && (c.off ? o.end : o.end !== e0)) w.ext = 0;
      if ('open' in o && long && !('ext' in w)) w.ext = state(n, Object.assign({}, c, w)).next;
            var s1 = state(n, Object.assign({}, c, w, { ext: 0 })), g = state(n, Object.assign({}, c, w)); if ('ynow' in o && !('today' in o) && y !== null) { if (!y) w.ext = 0; else if (g.left !== Infinity && y > g.stop) w.ext = Math.min(y, s1.next); }   // 枠が無い時の「今から開ける」は、今日だけ延ばすのと同じ
      if ('today' in o) { t = today(o.today, n, s1.next); if (t === null || t && t <= s1.next - DAY) return null; w.ext = t; }   // 朝に開くより前の時刻には、できない
      return w;
    }
    if ('today' in o) { var m = (n + JST) % DAY / MIN, a = l[0][0], b = n - m * MIN - (m < a ? DAY : 0) + a * MIN; t = today(o.today, n, b + DAY); if (t === null || t && t <= b) return null; w.ext = t; if (t && c.nw && c.nw[1] > t && !('nw' in w)) w.nw = c.nw[0] < t ? [c.nw[0], t] : 0; }   // 早くした時は、前に「今から」で開けた分も、そこで終わる
    if (y !== null) w.nw = y ? [n, y] : 0;
    return w;
  }
  // 今の値。stop＝今夜の終わり（ms。止めない時は 0）、today＝今日だけ変えている終わり（分。無ければ 0、朝まで＝1440）
  // 枠がある時：waku＝［［始まり, 終わり］…］、end・open＝その日の最後の終わりと最初の始まり
  X.get = function () { var c = read(), n = now(), w = waku(c.waku); if (w) return getW(c, n, w); var s = state(n, c), d0 = Math.floor((n + JST) / DAY) * DAY - JST, x = !c.off && s.stop !== s.from; return { end: c.off ? 0 : X.end(), open: K.opens.indexOf(c.open) < 0 ? K.open : c.open, off: c.off ? 1 : 0, stop: s.left === Infinity ? 0 : s.stop, today: !x ? 0 : s.stop >= s.next ? 1440 : Math.round((s.stop - d0) / MIN) }; };
  function getW(c, n, w) {
    var m = (n + JST) % DAY / MIN, a = w[0][0], z = w[w.length - 1][1], d = n - m * MIN - (m < a ? DAY : 0), x = c.ext > d + a * MIN && c.ext <= d + DAY + a * MIN ? c.ext : 0;
    return { end: z, open: a, off: 0, stop: x > d + z * MIN ? x : Math.max.apply(0, w.map(function (v) { var e = d + v[1] * MIN; return x ? (d + v[0] * MIN < x ? Math.min(e, x) : 0) : e; })), today: !x ? 0 : x === d + DAY + a * MIN ? 1440 : Math.round((x - Math.floor((n + JST) / DAY) * DAY + JST) / MIN), waku: w, ynow: c.nw && c.nw[1] > n ? c.nw[1] : 0 };
  }
  // 今 遊べない理由（'yoru'・'waku'。遊べる時は ''）、次に遊べる時刻（遊べない時だけ）、いつまで遊べるか（遊べる時だけ。止まらない時は 0）。ms
  X.why = function () { return free() ? '' : st().why; };
  X.next = function () { return X.why() ? st().next : 0; };
  X.until = function () { var s = st(); return free() || s.why || s.left === Infinity ? 0 : s.stop; };
  X.then = function () { return st().then || 'yoru'; };                       // 次に止まる時の理由。昼間の枠の終わりなら 'waku'（「また明日」と言わないため）
  X.again = function () { if (on && kind === 'waku') show(false); };           // 昼間の枠の外の画面を、後から読みこんだ部品（rimocon.js・ki.js）の絵に替える
  X.say = say;                                                                // out の画面から声を出す時は、これを使う（夜の画面の間、yomi.js はほかの声を止めている）
  X.nokori = function () { var l = st().left; return on || free() || l > 60 * MIN ? 0 : l > 0 ? l : -1; };   // 終わりの1時間前から、残り（ms）。上の赤い時計（rimocon.js）が使う。それより前・夜・止めない時は 0。過ぎて、切れ目を待つ間は -1
  X.then = function () { var s = st(); return s.why || s.then; };                 // 今度（か今）止まるのは、夜（'yoru'）か昼の枠の終わり（'waku'）か
  X.heya = function () { return !!heya; };                                    // おしまいの部屋が出ているか（on も true）
  X.on = function () { return on; };                                          // 夜の画面が出ているか（clock.js が音を止めるのにも使う）
  X.late = function () { return !free() && st().left <= K.soon[1] * MIN; };    // 新しい遊びを始めない時間か
  // 問題を出す前に呼ぶ。終わりの時刻を過ぎていたら、夜の画面にして待つ（大人が延ばしたら、そこから続く）
  X.turn = function () { if (!on && (free() || st().left > 0)) return null; var p = new Promise(function (ok) { waits.push(ok); }); lock(); return p; };
  ['pointerdown', 'pointerup', 'pointercancel'].forEach(function (k) { root.addEventListener(k, function () { finger = k === 'pointerdown'; touched = Date.now(); if (finger) mark(); }, true); });
  root.addEventListener('keydown', mark, true);
  // 休みの木（yasu.js）のために、最後にさわった時刻と、1時間より長くさわらなかった間を残す。夜の画面・紙を撮るページは数えない
  function mark() { if (on || MODE === 'cam' || D.querySelector('.yrd')) return; try { var n = now(), k = JSON.parse(localStorage.getItem('kids_yasu')) || {}; if (k.t && n - k.t < 10000 && n >= k.t) return; if (k.t && n - k.t >= 60 * MIN) k.r = (k.r || []).concat([[k.t, n]]).slice(-12); k.t = n; localStorage.setItem('kids_yasu', JSON.stringify(k)); } catch (e) {} }
  X.now = now; X.touch = mark;                     // touch＝コントローラーで遊んでいる時に pad.js が呼ぶ
  if (st().left <= 0) show(false);               // 夜に開いた時は、読みこむ前から夜の画面
  tick(); clock(); setInterval(tick, 1000); setInterval(clock, 10 * MIN); D.addEventListener('visibilitychange', function () { if (!D.hidden) { asked = 0; tick(); clock(); } }); root.addEventListener('pageshow', tick);
})(typeof window === 'undefined' ? globalThis : window);
