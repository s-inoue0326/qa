// 親のリモコンの受け口（2026-12-28、本人依頼）。親の画面（/qa/enkaku/）で押した合図を数秒おきに受け取り、戦いの途中でもすぐ効かせる。
// ・止める：ochi.js の静かな画面。・終わる時間：画面の上に、赤が減る丸い時計。赤が無くなったら、今の戦いか問題が終わった所で「これから ○○だよ」の画面にして、声でも言う
// ・終わる時間は、親が手で入れた時だけ動く（自動の時間制限は作らない。本人の決定「遊ぶ長さは時間で区切らない」のまま）
// ・合図は端末に残す（localStorage の kids_rimo）。開き直しても、電波が切れても、時計は続く。夜の終わり（yoru.js）が先に来たら、そちらに任せる
// ・子どもの画面には、だれが止めたか・なぜ止めたかを書かない
// ・受け口は、中継の リモコン.gs の enSig。鍵は ../hikae/ と同じ。b＝呼び鈴（ある時だけ）：親が押した時に鳴るだけの、中身の無い合図。鳴ったら、すぐ中継へ見に行く
(function (root) {
  'use strict';
  var KEY = 'kids_rimo', MIN = 60000, HARD = 2.5 * MIN, LAST = 3 * MIN, SOFT = 20000, DAY = 4;   // HARD＝戦い・問題・レース・ゲームセンター・モンスターの家作りで、区切りが来なくても終わる長さ（この後の、終わりの部屋の約30秒を入れて3分）。LAST＝最後の画面までの締め切り。SOFT＝そのほか（地図・家など、いつ止めても困らない所）。DAY＝終わりの画面が自動で消える、次の朝の時
  // 終わりの画面が消える時刻：その日の次の朝4時（つづけるを押し忘れても、次の日は遊べる）
  function morning(t) { var d = new Date(t); if (d.getHours() >= DAY) d.setDate(d.getDate() + 1); d.setHours(DAY, 0, 0, 0); return d.getTime(); }
  // いまの合図 g と時刻 t から、何をするか。{ stop: 止める時刻まで, over: 終わりの時刻を過ぎた時間（まだなら -1）, left: 残り, all: 全体 }
  function view(g, t) {
    var o = { stop: g.stop > t ? g.stop : 0, over: -1, left: 0, all: 0 }, e = g.end ? g.at || t : g.until || 0; if (!e || t >= morning(e)) return o;
    if (t >= e) o.over = t - e; else if (g.until) { o.left = e - t; o.all = Math.max(MIN, e - (g.from || t)); } return o;
  }
  // 終わりに出す言葉。「ほいくえんの じゅんび」→「これから ほいくえんの じゅんびだよ」。空欄は「おしまいだよ」だけ（昼に1回 終わるだけの時もあるので、「きょうは」は付けない）
  function words(g) { var w = String(g.say || '').replace(/[<>&"'\n♪]/g, '').trim().slice(0, 20); return w ? 'これから ' + w + (/[だよねう！]$/.test(w) ? '' : 'だよ') : 'おしまいだよ'; }
  function kind(w) { return /ごはん|ご飯|おやつ|ひるめし|夕食|朝食/.test(w) ? 'gohan' : /ふろ|風呂/.test(w) ? 'furo' : /ねる|寝|ふとん/.test(w) ? 'neru' : /じゅんび|準備|えん|園|がっこう|学校|でかけ|出かけ/.test(w) ? 'kaban' : 'ie'; }
  // 赤い所の形（12時の所から、時計回りに減る）。p＝残りの割合
  function pie(p) { if (p >= 0.999) return 'M50 10a40 40 0 1 1-.01 0z'; if (p <= 0) return ''; var a = 2 * Math.PI * p; return 'M50 50V10A40 40 0 ' + (p > 0.5 ? 1 : 0) + ' 0 ' + (50 - 40 * Math.sin(a)).toFixed(2) + ' ' + (50 - 40 * Math.cos(a)).toFixed(2) + 'z'; }
  var X = { view: view, words: words, kind: kind, pie: pie, morning: morning };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Rimocon = X;

  // ---- ここから画面 ----
  var D = document, R = D.documentElement, O = null, H = null, me = null, G = read(), busy = false, bad = 0, next = 0, hand = Date.now(), tm = null, box = null, heya = null, back = null, waits = [], told = '', bell = '', es = null, held = 0;
  function read() { try { var g = JSON.parse(localStorage.getItem(KEY)); return g && typeof g === 'object' ? g : { n: 0 }; } catch (e) { return { n: 0 }; } }
  function write() { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) {} }
  function el(h) { var d = D.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  function night() { return !!(root.Yoru && root.Yoru.on()); }
  function say(t) { if (G.vol === 'off') return; if (root.Yomi && root.Yomi.say) root.Yomi.say(t, true); }   // さわっても切れない声で（本人 2026-12-29「急に終わって怒った」。1分前の知らせが、遊んでいる手で切れていた）
  // 呼びに来た時の声（もうすぐ おしまい）。画面が変わったり、ほかの声が重なったりして切れたら、その声が終わってから もう一度言う。20秒まで
  function call1(t) {
    var till = Date.now() + 20000, now1 = function () { return [G.until, G.end, G.stop, G.say].join(); }, g0 = now1(); if (G.vol === 'off' || !root.Yomi || !root.Yomi.say) return;
    (function go(n) { Promise.resolve(root.Yomi.say(t, true)).then(function (ok) { if (ok !== false || n > 3 || !root.Yomi.ok()) return; (function wait() { if (Date.now() > till || box || G.vol === 'off' || now1() !== g0) return;   /* 待つ間に、親が時間を変えた・止めた時は言わない */ if (D.hidden || root.Yomi.busy && root.Yomi.busy()) return void setTimeout(wait, 400); go(n + 1); })(); }); })(0);
  }
  var css = '#rmt{position:fixed;z-index:97;left:0;top:0;width:68px;height:68px;pointer-events:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35));transform-origin:50% 0}#rmt.big{animation:rmb 3.4s ease-in-out}@keyframes rmb{0%,70%{left:calc(50vw - 34px);top:30vh;transform:scale(3.4)}100%{transform:none}}#rmt.last{animation:rml 1s ease-in-out infinite alternate}@keyframes rml{to{transform:scale(1.18)}}#rmt svg{display:block;width:100%;height:100%}#rmt b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:900 24px/1 "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;color:#1c1a17;-webkit-text-stroke:5px #fff;paint-order:stroke fill}#rmt.yn b{flex-direction:column}#rmt.yn b::before,#rmt.yn b::after{font-size:12px;line-height:1.1;-webkit-text-stroke-width:4px}#rmt.yn b::before{content:"あと"}#rmt.yn b::after{content:"分"}#rmt.near circle{fill:#ffe14d;stroke:#b3120b;stroke-width:7}'
    + '.rmp{position:fixed;inset:0;z-index:2147483000;margin:0;padding:max(16px,env(safe-area-inset-top)) 16px max(16px,env(safe-area-inset-bottom));box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;visibility:visible;background:#fff3d6;color:#3a2a18;text-align:center;touch-action:none;-webkit-user-select:none;user-select:none;font-family:"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;animation:rmi .9s ease-out}@keyframes rmi{from{opacity:0}}.rmw{position:relative;display:flex;flex-direction:column;align-items:center;gap:2vh}.rmw>svg{width:min(44vh,60vw,380px);height:auto}.rmp p{margin:0;font-size:clamp(28px,min(8vw,9vh),68px);font-weight:900;line-height:1.35;word-break:keep-all;overflow-wrap:anywhere}'
    + '.rmp.ki{background:#0b1526;color:#f6ecd2;justify-content:flex-start;padding-top:max(5vh,env(safe-area-inset-top))}.rmp.ki .rmw>svg{width:min(17vh,30vw,170px);background:#f6ecd2;border-radius:24%;padding:10px;box-sizing:border-box}.rmp.ki .rmw>.rmc{background:none;padding:0;width:min(20vh,34vw,200px)}.rmp.ki p{font-size:clamp(24px,min(6.4vw,5.6vh),52px);text-shadow:0 2px 6px #060b16}.rmp.ki button{opacity:.8}'
    + '.rmu{display:flex;align-items:center;gap:10px;padding:2px 18px 2px 8px;border-radius:16px;background:#fff8e6;color:#14285e;font-size:clamp(18px,min(4.6vw,3.4vh),30px)}.rmu img{width:max(56px,min(12vh,110px));height:max(56px,min(12vh,110px))}.rmp.ow1{padding:0}.rmp.ow1 .rmw>svg,.rmp.ow1 .rmw>p{display:none}.rmp.ow1 .rmw{position:absolute;z-index:8;left:calc(12px + env(safe-area-inset-left));bottom:calc(12px + env(safe-area-inset-bottom))}.rmp.ow1 .rma{z-index:8;opacity:.85}'
    + '.rmp .rmv,.rmp .rma{font:800 20px/1.2 inherit;font-family:inherit;border:3px solid #3a2a18;border-radius:16px;background:#fff;color:#3a2a18;min-height:52px;min-width:70px;margin:0;padding:4px 16px;box-shadow:none}.rmp .rmv svg{width:34px;height:34px;display:block;margin:auto}.rmp .rma{position:absolute;right:calc(12px + env(safe-area-inset-right));bottom:calc(12px + env(safe-area-inset-bottom));font-size:15px;min-height:46px;border-width:2px;padding:4px 14px}html.rmx body{visibility:hidden}body:has(.szl) #rmt{visibility:hidden}@media(max-aspect-ratio:1/1){.rmp.ow1 .rmw{bottom:auto;top:calc(12px + env(safe-area-inset-top))}.rmp.ow1 .rma{bottom:auto;top:calc(12px + env(safe-area-inset-top))}}@media(max-height:480px){.rmw{gap:1vh}.rmp.ki .rmw{flex-direction:row;gap:14px}#rmt{width:54px;height:54px}#rmt b{font-size:20px}}@media(prefers-reduced-motion:reduce){#rmt,.rmp{animation:none!important}}@media print{#rmt,.rmp{display:none!important}}';
  var ART = {
    kaban: '<path d="M38 34v-8q0-12 22-12t22 12v8" fill="none" stroke="#3a2a18" stroke-width="7"/><rect x="18" y="32" width="84" height="72" rx="16" fill="#f2b632" stroke="#3a2a18" stroke-width="5"/><path d="M18 58q42 26 84 0" fill="none" stroke="#3a2a18" stroke-width="5"/><rect x="51" y="62" width="18" height="18" rx="4" fill="#fff" stroke="#3a2a18" stroke-width="5"/>',
    gohan: '<path d="M40 18q-7 8 0 15M60 14q-7 8 0 15M80 18q-7 8 0 15" fill="none" stroke="#b08a5a" stroke-width="5" stroke-linecap="round"/><path d="M24 58q4-22 36-22t36 22z" fill="#fff" stroke="#3a2a18" stroke-width="5"/><path d="M14 58h92q-2 34-30 42H44Q16 92 14 58z" fill="#d9534a" stroke="#3a2a18" stroke-width="5" stroke-linejoin="round"/><path d="M42 100h36v8H42z" fill="#a83a33" stroke="#3a2a18" stroke-width="5"/>',
    furo: '<path d="M40 20q-7 8 0 15M60 16q-7 8 0 15M80 20q-7 8 0 15" fill="none" stroke="#7aa9c9" stroke-width="5" stroke-linecap="round"/><path d="M12 56h96v14q0 30-26 34H38Q12 100 12 70z" fill="#fff" stroke="#3a2a18" stroke-width="5" stroke-linejoin="round"/><path d="M12 56q12-10 24 0t24 0 24 0 24 0v12H12z" fill="#7cc4ee" stroke="#3a2a18" stroke-width="5" stroke-linejoin="round"/>',
    neru: '<path d="M82 12a24 24 0 1 0 20 34A20 20 0 0 1 82 12z" fill="#ffd84d" stroke="#3a2a18" stroke-width="5" stroke-linejoin="round"/><rect x="10" y="70" width="100" height="34" rx="10" fill="#8fa8ea" stroke="#3a2a18" stroke-width="5"/><rect x="16" y="54" width="36" height="24" rx="10" fill="#fff" stroke="#3a2a18" stroke-width="5"/>',
    ie: '<path d="M12 60 60 16l48 44" fill="none" stroke="#3a2a18" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 54v50h72V54L60 22z" fill="#ffd98a" stroke="#3a2a18" stroke-width="5" stroke-linejoin="round"/><rect x="48" y="70" width="24" height="34" fill="#a5673a" stroke="#3a2a18" stroke-width="5"/>'
  };
  // 置き場所：ボタン・太陽神・体力の板に重ならない所を選ぶ（場面で変わる）。いまの所が空いていれば動かさない
  var HUD = 'h1,h2,button,input,select,a,.ygi,.ygp,.hpx,#hpx,.todo,.loot,#mm,.vs,.stat,.qz,.panel', SPOT = [[0.5, 4], [0.4, 4], [0.6, 4], [0.3, 4], [0.7, 4], [0.98, 4], [0.5, 80], [0.35, 80], [0.65, 80], [0.02, 120], [0.98, 120], [0.02, 200], [0.98, 200], [0.98, 280], [0.98, -4], [0.02, -4], [0.5, -4]], at = -1, seen = 0;
  function box1(e) { if (!/^H[12]$/.test(e.tagName)) return e.getBoundingClientRect(); var g = D.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }   // 見出しは、字のある所だけ
  function room() {
    if (Date.now() - seen < 900 || tm.classList.contains('big')) return; seen = Date.now(); var W = root.innerWidth, h = root.innerHeight, z = tm.offsetWidth, ov = [].some.call(D.querySelectorAll('.ov,.tc-ov'), function (o) { return o.offsetWidth; }), B = [].map.call(D.querySelectorAll(ov ? '.ov>*,.tc-ov>*' : HUD), function (e) { return tm.contains(e) || e.classList.contains('panel') && !ov && e.offsetWidth > W * 0.9 ? null : box1(e); }).filter(function (b) { return b && b.width && b.height && (ov || b.width * b.height < W * h * 0.4); });   // 板（.ov）が出ている間は、その板だけをよける（下は暗く、押せない）
    function top(i) { return SPOT[i][1] < 0 ? h - z + SPOT[i][1] : SPOT[i][1]; }   // 負の数は、下から
    function hit(i) { var x = SPOT[i][0] * (W - z), y = top(i); return y + z > h ? 1e9 : B.reduce(function (n, b) { return n + Math.max(0, Math.min(x + z, b.right) - Math.max(x, b.left)) * Math.max(0, Math.min(y + z, b.bottom) - Math.max(y, b.top)); }, 0); }
    var best = at < 0 ? 0 : at, n = hit(best); for (var i = 0; n > 0 && i < SPOT.length; i++) { var k = hit(i); if (k < n) { n = k; best = i; } } at = best; tm.style.left = SPOT[at][0] * (W - z) + 'px'; tm.style.top = SPOT[at][1] < 0 ? 'calc(' + top(at) + 'px - env(safe-area-inset-bottom))' : 'calc(' + SPOT[at][1] + 'px + env(safe-area-inset-top))';
  }
  // 赤が減る丸い時計。入れてすぐは、まん中に大きく出してから上へ（字を読まなくても気づくように）
  // おやすみの時刻（yoru.js）の1時間前からも、同じ時計を1つだけ出す（本人 2026-12-28「残り時間が1時間前からわかるように」）。親が入れた時間と両方ある時は、先に終わる方
  function clock(v) {
    var y = root.Yoru && root.Yoru.nokori ? root.Yoru.nokori() : 0, yn = y > 0 && v.over < 0 && (!v.left || y < v.left); if (y < 0) v = { left: 0 }; else if (yn) v = { left: y, all: 60 * MIN };
    if (!v.left || night() || box) { if (tm) tm.remove(); tm = null; return; } var id = yn ? 'yoru' : G.until + '_', m = Math.ceil(v.left / MIN);
    if (!tm || !tm.isConnected) { tm = el('<div id="rmt" role="img"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" fill="#fff" stroke="#3a2a18" stroke-width="5"/><path fill="#e2382f"/></svg><b></b></div>'); D.body.appendChild(tm); at = -1; seen = 0; room(); } else room();
    if (tm.dataset.k !== id) { tm.dataset.k = id; tm.classList.toggle('yn', yn); if (!yn && G.big !== G.until) { G.big = G.until; write(); tm.classList.remove('big'); void tm.offsetWidth; tm.classList.add('big'); setTimeout(function () { if (tm) tm.classList.remove('big'); }, 3500); } }
    var p = pie(v.left / v.all), a = tm.querySelector('path'), b = tm.querySelector('b'); if (a.getAttribute('d') !== p) a.setAttribute('d', p); if (b.textContent !== String(m)) { b.textContent = m; tm.setAttribute('aria-label', 'あと' + m + 'ぷん'); }
    tm.classList.toggle('near', yn && m <= 10);
    if (v.left <= MIN) { tm.classList.add('last'); if (told !== id) { told = id; if (!yn && v.left > 5000 && !root.Owari) say('あと 1ぷんだよ。'); } } else tm.classList.remove('last');
  }
  // 字と絵の1枚。終わりの画面と、遊べる時間の外の画面で同じ形。pic＝絵、h＝字、w＝声
  function page(id, pic, h, w) {
    var b = el('<div id="' + id + '" class="rmp ov novb noruby' + (root.Ki ? ' ki' : '') + '" role="dialog" aria-label="おしまい"><div class="rmw">' + pic + '<p>' + h + '</p><button class="rmv noic" aria-label="声で聞く"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z" fill="#3a2a18"/><path d="M16 8q3 4 0 8M19 5q5 7 0 14" fill="none" stroke="#3a2a18" stroke-width="2" stroke-linecap="round"/></svg></button></div><button class="rma noic">おうちの方へ</button></div>');
    ['pointerdown', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'click'].forEach(function (k) { b.addEventListener(k, function (e) { e.stopPropagation(); if (k === 'touchmove' && e.cancelable) e.preventDefault(); }, { passive: false }); });
    b.querySelector('.rmv').addEventListener('click', function () { (root.Yoru && Yoru.on() && Yoru.say || say)(heya && b === box ? heya.words() : w + '。'); }); return b;
  }
  function art(w) { return '<svg viewBox="0 0 120 120" aria-hidden="true">' + ART[kind(String(w || ''))] + '</svg>'; }
  function mate() { var a = O.pal && O.pal() || null; if (a) return a; try { var m = JSON.parse(localStorage.getItem('kids_neka')) || {}; return m.pal ? { n: m.n || '', idle: m.pal, joy: m.pal, flip: m.flip } : null; } catch (e) { return null; } }
  // おしまいの場面（owari.js）。同じ終わりで開き直した時は、仲間が席に着いた所から
  function scene(b, w, t0) { var late = G.owDone !== t0 && Date.now() >= t0 + LAST, old = late || G.owDone === t0; if (late) { G.owDone = t0; write(); }   // late＝3分を過ぎてから初めて開いた：席に着いた所を見せ、声で伝えてから暗くする
    b.classList.remove('ki'); b.classList.add('ow1'); heya = root.Owari.lay(b, { k: kind(String(G.say || '')), w: w, pal: mate(), say: say, old: old, late: late, tsu: old ? null : tsu(), until: t0 + LAST, fin: function () { G.owDone = t0; write(); } }); }   // タッチ3回が済んだら、開き直しても もう一度はしない
  // 途中の家がある時（ui.js の tsuzuki）
  function tsu() { try { var t = O.tsu && O.tsu(); return t ? { pic: t.pic, w: 'つづきは あとで！', say: 'おうちは、ちゃんと とってあるよ。つづきは、あとで つくろうね。' } : null; } catch (e) { console.error(e); return null; } }
  X.nokori = function () { var v = view(G, Date.now()); return PIPE || PIANO && free() ? 0 : v.left ? v.left : v.over >= 0 ? -1 : 0; };   // 親が入れた終わりまで（ms）。0＝入れていない、-1＝過ぎた
  // 終わりの前：夕焼けの濃さ（色をぬるのは yoru.js）と、仲間が呼びに来る番
  X.dusk = function () { if (!root.Owari || PIPE || PIANO && free()) return 0; var v = view(G, Date.now()); return v.left ? root.Owari.dusk(v.left, v.all) : 0; };
  function call(v) {   // 「おしまい」を押した時も、先に1回だけ呼びに来る
    if (!root.Owari || !v.left && !(G.end && v.over >= 0) || night() || D.querySelector('.kr,.kre,.talk,.szl')) return; var n = v.left ? root.Owari.turn(v.left, v.all) : 1, id = (G.until || G.at) + '_' + n; if (n < 0 || G.owv === id) return; G.owv = id; write();
    root.Owari.visit(mate(), kind(String(G.say || '')), String(G.say || '').replace(/[<>&"'\n♪]/g, '').trim(), n, call1);
  }
  function lock() {
    if (box) return; var w = words(G), t0 = G.end ? G.at : G.until, b = box = page('rme', art(G.say), w.replace(/ /g, '<wbr>\u3000'), w); if (root.Owari) scene(b, w, t0); else if (root.Ki) root.Ki.lay(b, function () { return 0.2 + (Date.now() - t0) / (60 * MIN); });
    if (root.Ochi && Ochi.on()) Ochi.close(); if (tm) tm.remove(); tm = null; if (root.Yomi) Yomi.stop(); try { back = O.stop(); } catch (e) { back = null; console.error(e); } O.put();
    b.querySelector('.rma').addEventListener('click', function () { root.Kagi.ask().then(function (ok) { if (ok && box) { G.end = 0; G.until = 0; write(); tick(); } }); });
    R.appendChild(b); setTimeout(function () { if (box === b) R.classList.add('rmx'); }, 1500); if (!heya) say(w + '。'); report();
  }
  function open() { if (!box) return; if (heya) heya.end(); heya = null; R.classList.remove('rmx'); box.remove(); box = null; if (root.Yomi) Yomi.stop(); if (back) back(); back = null; var l = waits; waits = []; l.forEach(function (f) { f(); }); report(); }
  // ピアノのページ：ほかと同じように終わる。親が「ピアノは開ける」を選んだ時（言葉の最後に ♪ が付く）だけ、終わりの時刻の後も使える（本人 2026-12-28）。外と通信できないページなので、合図は uketori.html（data-m="pipe"）が受け取る
  var self = D.currentScript, MODE = self && self.dataset.m || '', PIANO = MODE === 'piano', PIPE = MODE === 'pipe';
  function free() { return /♪$/.test(G.say || ''); }
  // まだ待っている時に、「これが できたら おしまい」を1回だけ伝える（ui.js の machi）。いつも false
  function machi() { var k = G.until || G.at; if (O.machi && G.mcv !== k && O.machi()) { G.mcv = k; write(); } return false; }
  function calm(over) { return over >= (/[bqrmkd]/.test(O.place()) || O.mid && O.mid() ? HARD : SOFT) || O.ready(Date.now() - hand); }
  // だれかがピアノのページを開いている間は、モンタマの音を「とても小さい」まで下げる（本人 2026-12-31。ピアノはマイクで音を聞くため）。設定は書きかえない
  // ほかの iPad：ピアノの中の見えない枠（uketori.html）が st='piano' と知らせ、中継が q:1 を返す。同じ iPad：localStorage の kids_pia に、開いている間だけ時刻を書く
  // 小さいままにしない：q が来なくなれば40秒、同じ iPad なら6秒で、必ず元へもどる（閉じた・画面を消した・通信が切れた時）
  var PK = 'kids_pia', PW = 40000, pq = 0, pw = 0, pin = false; try { pin = PIPE && root.parent !== root && /\/piano\//.test(root.parent.location.pathname); } catch (e) {}
  function pia(t) {
    if (PIPE) return; if (PIANO) { if (t - pw > 2000) { pw = t; try { localStorage.setItem(PK, String(t)); } catch (e) {} } return; }
    if (!root.Sound || !root.Sound.setDuck) return; var a = 0; try { a = +localStorage.getItem(PK) || 0; } catch (e) {} root.Sound.setDuck(Math.abs(t - pq) < PW || Math.abs(t - a) < 6000);
  }
  if (PIANO) root.addEventListener('pagehide', function () { pw = Date.now() + 3000; try { localStorage.removeItem(PK); } catch (e) {} });
  if (PIANO) root.addEventListener('pageshow', function () { pw = 0; });
  function tick() {
    if (D.hidden || !O || PIPE) return; var t = Date.now(); pia(t); var v = view(G, t); if (PIANO && free()) { v.over = -1; v.left = 0; } once(); once2();
    if (root.Ochi) { if (v.stop && !box && !night()) { if (held && held !== G.stop && Ochi.on()) { held = 0; Ochi.close(); } if (!Ochi.on()) { held = G.stop; var od = G.sOpen === G.stop; G.sOpen = G.stop; write(); Ochi.open('oya', v.stop, od); report(); } } else if (!G.stop && held) { held = 0; Ochi.close(); report(); } }
    praise();
    if (box) { if (!box.isConnected) R.appendChild(box); if (v.over < 0) open(); else if (night()) { box.style.display = 'none'; } else box.style.display = ''; return; }
    clock(v); call(v); if (v.over >= 0 && !night() && !(root.Ochi && Ochi.on()) && !D.querySelector('.kgi') && (calm(v.over) || machi()) && (!root.Owari || !G.end || v.over > 5000)) lock();
  }
  // 1回だけ入れる物：音・おやすみの時刻
  function once() {
    if (G.volAt && G.volAt !== G.volDone && O.save()) { G.volDone = G.volAt; write(); O.vol(G.vol, G.vt); }
    if (G.yAt && G.yAt !== G.yDone && root.Yoru && root.Yoru.set) { G.yDone = G.yAt; write(); var o = {}; if ('yend' in G) o.end = G.yend; if ('yopen' in G) o.open = G.yopen; if (G.ytoday) o.today = G.ytoday; if (!root.Yoru.set(o)) { delete o.today; root.Yoru.set(o); } }   // 日がちがう「今日だけ」は、外して入れ直す
  }
  function once2() {
    if ('waku' in G && root.Yoru && root.Yoru.until) { var w = JSON.stringify(G.waku); if (w !== G.wDone) { G.wDone = w; write(); var W = { waku: G.waku ? { d: G.waku.d } : 0 }; if (G.waku && G.waku.now) W.ynow = G.waku.now; if (!root.Yoru.set(W)) { delete W.ynow; root.Yoru.set(W); } } }   // 遊べる時間（朝・昼・夕方）
    if (G.shiAt && G.shiAt !== G.shDone && G.shi !== 'good') { G.shDone = G.shiAt; write(); if (Date.now() - G.shiAt < 2 * MIN && !box && !(root.Ochi && Ochi.on()) && root.Neka && root.Neka.call) root.Neka.call(G.shi); }   // しせいの声かけ（neka.js）
  }
  // 「おちつけた」（shizu.js）。暗い画面が閉じてから出す。ハートは、記録のあるページ（あそぶ）で増やす。外のページで出した時は、あそぶページにもどった時に増やす（G.hePd）
  function praise() {
    if (G.shi === 'good' && G.shiAt && G.shiAt !== G.shDone) {
      if (Date.now() - G.shiAt > 10 * MIN) { G.shDone = G.shiAt; write(); } else if (!box && !night() && root.Shizu && !(root.Ochi && Ochi.on()) && !(root.Neka && Neka.on()) && !D.querySelector('.kgi') && O.place() !== 't' && (!O.heart || O.save())) {
        if (O.good) O.good(G.shiAt); G.shDone = G.shiAt; var d = new Date(G.shiAt + 324e5).toISOString().slice(0, 10), h = null; if (G.heD !== d) { G.heD = d; if (O.heart) h = O.heart(d); else G.hePd = d; write(); Shizu.homeru(Object.assign({ stop: O.stop, none: !!O.heart && !h }, h || pal())); } else write();
      }
    }
    if (G.hePd && O.heart && O.save() && O.place() !== 't') { var p = G.hePd; delete G.hePd; write(); if (p === new Date(Date.now() + 324e5).toISOString().slice(0, 10)) O.heart(p); }   // その日のうちだけ
  }
  function pal() { try { var m = JSON.parse(localStorage.getItem('kids_neka')) || {}; return { pic: m.pal, flip: m.flip }; } catch (e) { return {}; } }
  // 子どもが「つづきから」を選んだ。中継に残っている同じ合図では、もう止めない
  X.go = function () { G.skip = held || G.stop; if (!held || held === G.stop) G.stop = 0; held = 0; write(); if (tm) tm.remove(); tm = null; report(); };
  X.say = say;
  // 遊べる時間の外の画面。yoru.js が、切れ目で保存して止めた後に呼ぶ。next＝次に遊べる時刻（ms）。返すのは、閉じる関数
  X.out = function (next) {
    var d = new Date(next), t = d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2), t0 = Date.now(), n = new Date(root.Yoru.now()), am = d.toDateString() === n.toDateString() ? '' : 'あした ', w = 'つぎは ' + am + d.getHours() + 'じ' + (d.getMinutes() ? d.getMinutes() + 'ふん' : '') + 'から あそべるよ', a = d.getHours() % 12 * 30 + d.getMinutes() / 2, m = d.getMinutes() * 6, tk = '';
    for (var i = 0; i < 12; i++) tk += '<path d="M60 14v' + (i % 3 ? 5 : 10) + '" transform="rotate(' + i * 30 + ' 60 60)"/>';
    var o = page('rmo', '<svg class="rmc" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" fill="#fff8e6" stroke="#cdbf86" stroke-width="5"/><g stroke="#3a2a18" stroke-width="4" stroke-linecap="round">' + tk + '</g><g fill="none" stroke="#3a2a18" stroke-linecap="round"><path d="M60 62V34" stroke-width="8" transform="rotate(' + a + ' 60 60)"/><path d="M60 62V20" stroke-width="5" transform="rotate(' + m + ' 60 60)"/></g><circle cx="60" cy="60" r="5" fill="#e2382f"/></svg>', am + '<b>' + t + '</b> から<wbr>\u3000あそべるよ', w);
    (function put(n) { var x = O && tsu(); if (x) o.querySelector('.rmw>p').insertAdjacentHTML('afterend', '<div class="rmu"><img src="' + x.pic + '" alt=""><b>' + (am ? '☀️ つづきは あした' : 'つづきは あとで') + '</b></div>'); else if (n < 20) setTimeout(function () { if (o.isConnected) put(n + 1); }, 500); })(0);   // 建てかけの家。開き直した直後は、記録が読めるまで待つ
    o.querySelector('.rma').addEventListener('click', function () { root.Yoru.adult(); });   // 今だけ開ける・枠をやめる
    var un = root.Ki ? root.Ki.lay(o, function () { return (Date.now() - t0) / Math.max(MIN, next - t0); }) : null; R.appendChild(o); return function () { if (un) un(); o.remove(); };   // 声は yoru.js が言う
  };
  // ---- 受け取る ----
  function state() { if (PIPE) return view(G, Date.now()).stop ? 'stop' : pin ? 'piano' : 'o'; return night() ? (Yoru.why && Yoru.why() === 'waku' ? 'waku' : 'yoru') : box ? 'end' : root.Ochi && Ochi.on() ? 'stop' : root.Tsurai && O.save && Tsurai.near(O.save(), Date.now()) ? 'tasuke' : O.place(); }
  function report() { next = 0; setTimeout(ask, 50); }
  // 音・しせい・時刻の設定の印。「おしまい」のまま これが変わった合図は、終わりの時刻を引きつぐ。変わっていない「おしまい」は、もう一度押した物なので、新しく数える
  function aux() { return JSON.stringify([G.vol, G.vt, G.volAt, G.yAt, G.shiAt, G.waku, G.os]); }
  // 「教えた」の印（oshi.js）。os＝問題の一覧（変わった時と、1時間ごとに送る）、taught＝親が付けた印を当てる。ここで失敗しても、止める合図は止めない
  var osW = '', osT = 0;
  function list() { try { var l = O.os ? O.os() : null; return l ? JSON.stringify(l) : ''; } catch (e) { console.error(e); return ''; } }
  function taught() { try { return !!(G.os && O.mark && O.mark(G.os)); } catch (e) { console.error(e); return false; } }
  async function ask() {
    if (busy || D.hidden || !H || Date.now() < next) return; busy = true; var again = false;
    try {
      if (!await H.cred()) { next = Date.now() + 5 * MIN; return; } me = me || await H.me(); var w = list(), q = { dev: me.id, n: G.n || 0, st: state(), b: bell ? 0 : 1 }; if (w && (w !== osW || Date.now() - osT > 60 * MIN)) q.os = JSON.parse(w); var r = await H.call('enSig', [q]); bad = 0; pq = r && r.q ? Date.now() : 0; if (q.os) { osW = w; osT = Date.now(); }
      if (r && r.g && r.g.n !== G.n) { var e0 = G.end ? G.at : 0, m0 = aux(); ['stop', 'until', 'from', 'end', 'vol', 'vt', 'say', 'yend', 'yopen', 'ytoday', 'waku', 'shi', 'shiAt', 'volAt', 'yAt', 'os', 'at', 'n'].forEach(function (k) { if (k in r.g) G[k] = r.g[k]; else delete G[k]; }); if (e0 && G.end && aux() !== m0 && G.at >= e0 && G.at - e0 < 10 * MIN && morning(G.at) === morning(e0)) G.at = e0;   /* 「おしまい」の後に音量などを変えても、終わりの時刻は最初に押した時のまま（3分を延ばさない） */ if (G.stop && G.stop === G.skip) G.stop = 0; write(); tick(); again = true; } else if (r && !r.g && r.n !== G.n) { G.n = r.n; write(); }
      if (taught()) again = true;
      if (r && r.b && r.b !== bell) ring(r.b); next = again ? 0 : Date.now() + (Date.now() - hand < 2 * MIN || G.until || G.stop || box ? 5000 : 10000);   // 呼び鈴（ntfy.sh）は、つながっていても鳴らない事がある（12-28、送る側が 403 で断られた）。あてにせず、いつも短い間で見に行く
    } catch (e) { bad++; next = Date.now() + (/KEY_NG|使えない操作/.test(e && e.message) ? 10 * MIN : Math.min(60000, 5000 * bad)); } finally { busy = false; } if (again) setTimeout(ask, 30);
  }
  function ring(b) { if (!/^[0-9a-z]{24,60}$/.test(b) || !root.EventSource) return; bell = b; if (es) es.close(); es = new EventSource('https://ntfy.sh/mb' + b + '/sse'); es.onmessage = function () { next = 0; ask(); }; }
  // o＝{ save(): 今の記録, put(): 保存, stop(): 止めて元へ戻す関数を返す, ready(ms): 止めてよい切れ目か, place(): していた所, vol(値, とても小さいか), heart(日): なかよしのハートを1回ふやして { pic, flip, hearts, max, up } を返す（その日の2回目は null） }
  X.start = function (o) {
    O = o; D.head.appendChild(el('<style>' + css + '</style>')); window.addEventListener('pointerdown', function () { hand = Date.now(); }, true); tick(); setInterval(tick, 500);
    root.addEventListener('storage', function (e) { if (e.key === KEY) { G = read(); tick(); } });   // 別のタブや uketori.html が受け取った分
    D.addEventListener('visibilitychange', function () { if (!D.hidden) { G = read(); next = 0; setTimeout(ask, 300); tick(); } }); (function look(n) { H = PIANO ? null : root.Hikae || null; if (PIANO) return; if (!H) { if (n) setTimeout(function () { look(n - 1); }, 1000); return; } setInterval(ask, 1000); })(30);
  };
  // あそぶページの外で開くページ（ピアノ・レース・家など。<script data-m="solo">）では、自分で始める。止める画面（ochi.js）と鍵（hikae.js）も、ここで読む
  if (MODE === 'solo' || PIANO || PIPE) root.addEventListener('load', function () {
    var v = (/\?.*$/.exec(self.src) || [''])[0], dir = self.src.replace(/js\/rimocon\.js.*$/, ''), nul = function () { return null; }, load = function (u) { return new Promise(function (ok) { var x = D.createElement('script'); x.src = u + v; x.onload = x.onerror = ok; D.head.appendChild(x); }); };
    var stop = function () { var C = root.Clock && root.Clock.pause ? root.Clock : null, was = C && C.paused; if (C && !was) C.pause(true); D.querySelectorAll('audio,video').forEach(function (a) { a.pause(); }); return function () { if (C && !was) C.pause(false); }; };
    Promise.all([root.Ochi || PIPE || load(dir + 'js/ochi.js'), root.Yasu || PIPE || load(dir + 'js/yasu.js'), root.Ki || PIPE || load(dir + 'js/ki.js'), root.Shizu || PIPE || load(dir + 'js/shizu.js'), root.Owari || PIPE || load(dir + 'js/owari.js'), PIANO || root.Hikae || load(dir + '../hikae/hikae.js')]).then(function () { if (root.Ochi) Ochi.start({ save: nul, put: nul, stop: stop, move: function () { return false; }, busy: night, mins: function () { return 0; }, place: function () { return 'o'; } }); X.start({ save: nul, put: nul, stop: stop, ready: function (q) { return q > 2000; }, place: function () { return 'o'; }, vol: nul }); if (root.Yoru && Yoru.again) Yoru.again(); });
  });
  X.on = function () { return !!box; }; X.mate = mate;   // mate＝いっしょに遊んでいる仲間の絵（夜の終わりの部屋 yoru.js も使う）
  X.free = free; X.keep = function () { return PIANO && free(); }; X.pic = function (w) { return '<svg viewBox="0 0 120 120" aria-hidden="true">' + ART[kind(w)] + '</svg>'; };   // free＝終わった後もピアノを使ってよいか（親が選んだ時だけ）、pic＝次にする事の絵
  // 次の問題や紙の前で聞く。終わりの時刻を過ぎていたら、終わりの画面を出し、また遊べる時に続きへ進む約束を返す
  X.turn = function () { if (!O || PIANO && free() || night()) return null; if (!box && view(G, Date.now()).over < 0) return null; var p = new Promise(function (ok) { waits.push(ok); }); lock(); return p; };
})(typeof window === 'undefined' ? globalThis : window);
