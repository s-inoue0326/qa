// たばほどき：ふういんされた わざを、くり下がりの ひき算（23−8 の形）で解く。先に筆算で考え、玉はその確かめに使う
// 本人 2026-12-29「ボールを適当に押し続けると答えにたどり着いてしまう。計算の部分を強調して」→ 玉はさわっても動かない。筆算に正しい数を入れた時だけ、玉がまとめて動く
// 本人 2026-12-29「授業のたびに仲間が増えるのは やりすぎ」「木に実がなって、落ちて、そこからモンスターが生まれ、復習で成長する、のような形で」→ ごほうびは「なかまの木」の実（Hodoki.tree）
//   at 0＝授業（3問で から3まい。sub＝割れた数。0＝1歩ずつ、1＝ばらの玉をかくして3歩、2＝筆算だけ（メモに書く）。「ひっさんだけで」を選んだ子は1問）→ 実がなる
//   at 1＝3日後の1問 → 実が落ちて仲間が生まれる、at 2＝2週間後の1問 → 成長。日にちは「3回できたらマスター」（js/fuku.js）の数え方と同じ。まちがえても実は落ちない・かれない
//   同じ歩で3回まちがえたら 答えを見せて いっしょにやる。その問題では からは割れず、数をかえて もう一度。3問たすけが要ったら、続きは取っておく＝適当に押しても進まない
// 使い方：Hodoki.play({ box, dir, v, koe, at, sub, mon（なかまの絵 idle・joy・attack）, kd, fx, bg, sound, au, onAt(at, sub), saku（さくせんで選んだ物 ps4・ps5。復習の日に そのボタンが光る）, must（true＝1まい われるまで「やめる」を出さない。前に1回とばした時） }) → { at, sub, clear（この回ができた）, solo, help, log, skip（「やめる」で出た） }　絵・声・音の出し方は shugyou.js の kit と同じ物
//         Hodoki.tree({ 同じ物, ki（木の絵）, baby（生まれる仲間の絵 [1の姿, 2の姿]）, stage: 1＝実がなる・2＝ねて色づく・3＝落ちて生まれる・4＝成長・0＝そのまま（cur：今の形 1〜4）・6＝復習の日（色がうすくなった）, moto: まえから できる物の数（初めから付いている実）, usui: もう うすくなっている（2回目からは、うすくなる所を見せない） }) → おわり
//         Hodoki.plan({ 同じ物 }) → さくせん { p }（失敗したら null）。週に1回、仲間が わけを話し、「忘れていたら どうするか」を1つだけ選ぶ
// solo＝助けなしで解いた問題の数、help＝答えを見せた数、log＝[問題, 歩, 入れた数]、memo＝メモを開いたか。計算メモ（../js/memo.js）があれば、問題の間だけ使える
(function (root) {
  'use strict';
  var CSS = '.hd{background:#58ad5a center top/132px}.hd .bgi{position:absolute;max-width:none;pointer-events:none;-webkit-mask-image:linear-gradient(#000 90%,transparent);mask-image:linear-gradient(#000 90%,transparent)}.hd .mn{flex:1;min-height:0;position:relative;display:flex;font-size:inherit}.hd .fd{flex:1;min-width:0;width:100%;height:100%;display:block;overflow:visible;position:relative;pointer-events:none}.hd .top{position:absolute;z-index:2;left:10px;top:10px;display:flex;gap:8px;align-items:center;background:none;color:inherit}.hd .top button{min-height:46px;padding:4px 12px;font-size:17px}.hd .wl{display:flex;gap:5px;padding:5px 6px;border-radius:10px;background:#4a3320}.hd .wl i{width:22px;height:20px;border-radius:6px;box-shadow:inset 0 -5px 0 rgba(0,0,0,.18),inset 0 3px 0 rgba(255,255,255,.35)}.hd .wl i.no{background:rgba(255,255,255,.16)!important;box-shadow:none}'
    + '.hd .hs{position:absolute;z-index:2;background:#fffdf6;border:4px solid #4a3a2a;border-radius:18px;box-shadow:0 5px 0 rgba(0,0,0,.35);display:block}.hd .hs{overflow:visible}.hd .hs g.dim{opacity:.45}.hd .hs .ng1{animation:hdf .35s ease-out}@keyframes hdf{from{opacity:0}}.hd .hs .now{animation:hdn .9s ease-in-out infinite alternate}@keyframes hdn{from{fill:#fff3c4;stroke:#ffb52e}to{fill:#ffe07a;stroke:#d9480f}}'
    + '.hd .cl{position:relative;z-index:1;flex:none;display:flex;flex-direction:column;height:clamp(326px,40vh,380px)}.hd .sgs{flex-wrap:wrap}.hd .sgq{display:none;flex:0 0 100%;text-align:center;font-size:30px;line-height:1.1;color:#1463ad}.mm-on .hd:not(.al) .sgq{display:block}.hd .sgt{flex:1;min-width:0;text-align:center}.hd .sgt span{display:block}.hd .sgt em{display:block;font-style:normal;font-size:.84em;line-height:1.3;color:#8a4b00;word-break:keep-all}.hd .sgt em:empty{display:none}.hd .sgt em.eq{color:#c2261b;font-size:1em}.hd.al .sgt span{font-size:30px;line-height:1.15;color:#1463ad}.hd .hs [data-c]{cursor:pointer}.hd .dk.in .k1,.hd .dk.in .k2,.hd .dk.in .bz{display:none}.hd .bg2{opacity:0}.hd .yk{position:absolute;left:0;right:0;bottom:0;background-size:100% 100%}.hd .nm{position:absolute;left:14px;top:-17px;padding:1px 14px;border-radius:12px;border:3px solid #4a3a2a;color:#fff;font-size:18px;line-height:1.35;margin:0;min-height:0;max-width:none;letter-spacing:normal}.hd .nm:empty{display:none}.hd .dk{position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden;background:linear-gradient(rgba(12,11,38,.9),rgba(12,11,38,.55));opacity:0}.hd .dk img{position:absolute}.hd .dk .k1{left:-14%;top:-3%;width:min(82%,760px)}.hd .dk .k2{right:-14%;top:-5%;width:min(82%,760px)}.hd .dk .bz{top:3%;height:min(40%,300px);visibility:hidden}.hd .dk .kg{left:0;top:3%;width:min(66%,480px);visibility:hidden}.hd .dk i{position:absolute;inset:0;background:#cfc6ff;opacity:0}.hd.mu [data-x]{visibility:hidden}.hd .sgs:has(.sgt span:empty){visibility:hidden}.hd .sgt b{display:inline-block;min-width:1.35em;padding:3px 4px;margin-bottom:3px;border-radius:9px;cursor:pointer}.hd .sgt b.on{background:#ffe07a}.mm-on .hd .cl{height:auto}.hd .sgp.p1{grid-template-columns:repeat(5,minmax(0,1fr))}.hd .sgk{min-height:0;gap:9px;padding:10px 12px 14px;align-content:flex-start}.hd .sgk .sgp{max-width:none;padding:0 max(0px,calc(50% - 280px))}.hd .sgp [data-n=b]{grid-column:span 2}.hd .sgk [data-g]{min-height:66px;font-size:23px;min-width:min(230px,44%);padding:4px 10px}.sg.hd .sgk .hp{flex:1 1 0;max-width:260px;font-size:19px;min-height:52px;padding:4px 6px;white-space:nowrap}.hd .sgk.wt{opacity:.45;pointer-events:none}.hd .mv{transition:transform .45s ease-in-out,opacity .3s}.sg.hd .sgk .lit{animation:hdl .8s ease-in-out infinite alternate}@keyframes hdl{to{box-shadow:0 0 0 7px rgba(255,216,77,.8)}}'
    + '.kt{position:absolute;inset:0;overflow:hidden;background:#58ad5a;touch-action:none;-webkit-user-select:none;user-select:none;font-weight:700}.kt .bgi{position:absolute;max-width:none}.kt svg{position:absolute;inset:0;width:100%;height:100%}.kt .ng{position:absolute;inset:0;background:#0b1440;opacity:0;pointer-events:none}.kt .kb{position:absolute;left:12px;right:12px;bottom:14px;display:flex;flex-direction:column;align-items:center;gap:10px}.kt .kb p{margin:0;box-sizing:border-box;width:min(100%,620px);background:#fff;border:3px solid #4a3a2a;border-radius:16px;padding:10px 14px;font-size:clamp(19px,3.4vmin,28px);line-height:1.4;text-align:center;color:#2b2340;word-break:keep-all;min-height:calc(2.8em + 26px);display:flex;align-items:center;justify-content:center}.kt .kb button{font:inherit;font-size:23px;min-height:62px;padding:6px 32px;border:3px solid #7a3600;border-radius:14px;background:#ff8a1f;color:#fff;box-shadow:0 4px 0 rgba(0,0,0,.5)}.kt .mc{display:flex;gap:4px;align-items:center;background:#4a3320;border-radius:14px;padding:5px 8px;color:#ffe9b0}.kt .mc span{overflow:hidden;width:clamp(58px,11vmin,84px);height:clamp(54px,10.2vmin,78px);border-radius:10px;position:relative;background:rgba(255,255,255,.2)}.kt .mc span.on{opacity:1;background:#ffd84d}.kt .mc span:not(.on):not(.ok) img{filter:brightness(0) invert(1);opacity:.55}.kt .mc img{position:absolute;left:15%;top:9%;width:70%;height:74%;object-fit:contain}.kt .mc .mo img{transform:scale(1.75) translateY(-3px)}.kt .mc b{position:absolute;right:1px;bottom:0;font-size:clamp(17px,3vmin,24px);line-height:1.1;filter:drop-shadow(0 0 1px #2b1a08) drop-shadow(0 0 1px #2b1a08)}@media(max-height:480px){.kt .kb{left:54%;top:0;bottom:0;justify-content:center}}'
    + '.pl{display:flex;flex-direction:column}.pl svg{position:relative;inset:auto;flex:1 1 0;min-height:0;width:100%;height:auto}.pl .fu{animation:plf 1.1s ease-in-out infinite alternate;transform-origin:452px 170px}@keyframes plf{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}.pl .pb{position:relative;flex:none;padding:6px 14px 16px;display:flex;flex-direction:column;align-items:center;gap:12px}.pl h3{margin:0;color:#fff;background:#4a3320;border-radius:12px;padding:4px 16px;font-size:clamp(17px,2.7vmin,24px)}.pl p{margin:6px 0 0;position:relative;box-sizing:border-box;width:min(100%,680px);min-height:calc(2.7em + 24px);display:flex;align-items:center;justify-content:center;background:#fff;border:3px solid #4a3a2a;border-radius:16px;padding:9px 16px;font-size:clamp(20px,3.5vmin,30px);line-height:1.35;color:#2b2340;text-align:center;word-break:keep-all}.pl .pq{display:flex;gap:12px;flex-wrap:wrap;justify-content:center;width:min(100%,680px);min-height:166px;align-content:flex-start}.pl .pq button{font:inherit;color:#2b2340}.pl .pq [data-v]{flex:1 1 max(41%,150px);min-height:84px;display:flex;align-items:center;justify-content:center;gap:8px;padding:6px 10px;background:#fff8e6;border:4px solid #4a3a2a;border-radius:18px;box-shadow:0 5px 0 rgba(43,28,12,.5);font-size:clamp(18px,2.9vmin,25px);line-height:1.25;word-break:keep-all;text-align:left}.pl .pq .on{background:#ffe07a;border-color:#d9480f}.pl .pq i{font-style:normal;font-size:38px;line-height:1}.pl .pq .ok{font-size:24px;min-height:62px;padding:6px 36px;border:3px solid #7a3600;border-radius:14px;background:#ff8a1f;color:#fff;box-shadow:0 4px 0 rgba(0,0,0,.5)}.sk{box-sizing:border-box;flex:1 0 100%;word-break:keep-all;display:flex;flex-direction:column;align-items:center;background:#fffdf6;border:4px solid #4a3a2a;border-radius:18px;padding:6px 16px;color:#2b2340;font-size:clamp(19px,3.2vmin,27px);line-height:1.3}.sk span{display:flex;align-items:center;gap:10px}.sk b{color:#d9480f;line-height:1}@media(orientation:landscape){.pl{flex-direction:row}.pl .pb{width:46%;justify-content:center}}@media(max-height:480px){.pl .pb{gap:5px;padding:6px 10px}.pl p{font-size:17px;padding:4px 10px;margin:0}.pl .pq{gap:7px;min-height:128px}.pl .pq [data-v]{min-height:62px;font-size:16px}.pl .pq .ok{min-height:48px;font-size:19px}.pl .pq i{font-size:28px}}'
    + 'body:has(.sg.hd) .mm:not(.op) .mb{display:none}.te{position:absolute;z-index:9;left:0;top:0;font-size:58px;line-height:1;pointer-events:none;filter:drop-shadow(0 3px 2px rgba(0,0,0,.45));will-change:transform}.hd .sgs .do{flex:none;display:grid;place-items:center;width:58px;height:58px;border-radius:50%;background:#ffe9a8;border:3px solid #4a3a2a;font-size:34px;line-height:1;font-style:normal}'
    + '.hd .sgs:has(.tg){flex-wrap:nowrap}.sg.hd .sgs .tg{flex:none;width:60px;min-height:60px;padding:0;font-size:28px;animation:hdn .8s ease-in-out infinite alternate}'
    + '@media(max-width:480px){.hd .sgk [data-g]{font-size:18px;min-height:56px}.hd .top button{font-size:16px}.sg.hd .sgk .hp{font-size:17px}}@media(max-width:480px) and (max-height:700px) and (orientation:portrait){.hd .cl{height:300px}.hd.al .sgt span{font-size:24px}.hd .sgs{font-size:18px;padding-top:5px;padding-bottom:5px}.hd .sgk{gap:6px;padding:6px 8px}.hd .sgp{gap:6px}.sg.hd .sgp button,.sg.hd .sgk .hp{min-height:46px}}'
    + '@media(orientation:landscape){.sg.hd:not(.x){display:flex;flex-direction:row}.hd .cl{width:34%;height:auto;justify-content:center}.hd .sgs{min-height:4.9em}.hd .sgk [data-g]{min-width:90%}.hd .sgp,.hd .sgp.p1{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-height:480px){.sg.hd .sgk .hp{font-size:15px;min-height:44px}.hd .sgk [data-g]{min-height:48px;font-size:18px}.hd .top button{min-height:44px;font-size:15px}.mm-on .hd:not(.al) .sgq{display:none}.hd.al .sgt span{font-size:18px}.hd .sgt b{padding:0 3px;margin:0;line-height:1.15}.sg.hd .sgs{font-size:15px;min-height:4.4em}}@media(prefers-reduced-motion:reduce){.hd *{animation:none!important}}';
  // ばらの数と ひく数。声（a・c・d・f）を この組だけ作ってある。10−8 と はじめの ばらが同じ数になる組は入れない
  // 答えの一の位は 3〜9 に ちらす（同じ数を入れ続けて当たらないように。Astra3 2026-12-29）
  var SET = [[1, 8], [2, 9], [3, 9], [1, 7], [3, 8], [4, 8], [2, 6], [2, 5], [1, 4], [3, 5], [4, 5]];
  function rg(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  // まちがいの形：10＝十の位を へらし忘れ、rev＝小さい方から ひいた、one＝一の位だけ、ほか＝もう一度
  function kind(q, v) { return v === q.z + 10 ? 'he' : v === q.t * 10 + q.b - q.o ? 'hr' : Math.floor(v / 10) === q.t - 1 ? 'hi' : 'g0'; }

  // 外から止める：stop()＝時計も声も止めて画面を消す、pause(名前, 止めるか)＝確認の札が出ている間だけ 声を止める
  var NOW = null, HOLD = {};
  function held() { for (var k in HOLD) return true; return false; }
  function koe(au) { if (held()) { if (NOW) NOW.p = 1; return; } return au.play(); }   // 止めている間は鳴らさない。解けた時に、その時の声を鳴らす
  function stop() { var n = NOW; NOW = null; HOLD = {}; if (n) n.end(); }
  function pause(k, y) { if (y) HOLD[k] = 1; else delete HOLD[k]; if (!NOW || !y && held()) return; if (y) { if (!NOW.au.paused) { NOW.p = 1; NOW.au.pause(); } } else if (NOW.p) { NOW.p = 0; var q = NOW.au.play(); if (q && q.catch) q.catch(function () {}); } }
  function play(o) {
    var B0 = o.les && o.les.kara ? 3 - o.les.kara : 0;   /* les.kara＝からの数（短い授業は2まい） */ var K = root.Shugyou.kit, mk = K.mk, tr = K.tr, dead = false, au = o.au || new Audio(), res = { at: Math.max(0, Math.min(2, o.at || 0)), sub: o.at ? 0 : Math.max(B0, Math.min(2, o.sub || 0)), clear: false, n: 0, solo: 0, help: 0, log: [] }, S = function (n) { if (o.sound) o.sound(n); }, over, last = '', want = '', mute = false, quick = false, seen = [], Memo = o.les ? null : root.Memo, AL = o.les && o.les.al || {}, cast = o.cast, HT = o.les && o.les.kami || 318, NT = !!(o.les && o.les.tama === false);   /* kami＝紙の高さ、tama: false＝黒い たまごを出さない（教室の絵と質感が合わないため。本人 2026-12-30） */   // AL＝場面の文を 授業ごとに言いかえる表、cast＝仲間モンスターの かわりに立つ人たち（idol.js）
    if (!o.au) root.Shugyou.unlock(au); var ld = Promise.all([root.Shugyou.load(o), o.les && o.les.ready(o)]); ld.catch(function () {});
    if (!document.getElementById('sgcss')) { var c = document.createElement('style'); c.id = 'sgcss'; c.textContent = K.css; document.head.appendChild(c); } if (!document.getElementById('hdcss')) { c = document.createElement('style'); c.id = 'hdcss'; c.textContent = CSS; document.head.appendChild(c); }
    var W = document.createElement('div'); W.className = 'sg hd' + (o.les ? ' ' + (o.les.cls || 'mo') : ''); if (o.les) { c = document.getElementById('mjcss'); if (!c) { c = document.createElement('style'); c.id = 'mjcss'; document.head.appendChild(c); } c.textContent = o.les.css || root.Moji.css; }   // 授業ごとに中身がちがうので、開くたびに入れかえる
    W.innerHTML = (o.bgf ? '<div class="yk"></div>' : '') + '<img class="bgi" alt="">' + (o.bg2 ? '<img class="bgi bg2" alt="" src="' + o.bg2 + '">' : '') + '<div class="mn"><div class="top"><button data-x>🚪 やめる</button><div class="wl" aria-label="のこりの から"><i style="background:#8a86c4"></i><i style="background:#9a6be0"></i><i style="background:#e08cff"></i></div></div><svg class="fd" role="img" aria-label="黒い たまごと なかま"></svg><svg class="hs" viewBox="-16 -6 236 290" role="img" aria-label="ひっ算"></svg>' + (o.les ? '<div class="mj"></div>' : '') + '</div><div class="cl"><div class="sgs">' + (cast ? '<b class="nm"></b>' : '') + '<button data-r aria-label="もう1かい きく">🔊</button><div class="sgt"><span></span><em class="eq"></em><em class="hn"></em></div></div><div class="sgk"></div></div>'; o.box.innerHTML = ''; o.box.appendChild(W);
    var $ = function (q) { return W.querySelector(q); }, svg = $('.fd'), hs = $('.hs'); hs.style.visibility = 'hidden'; if (cast) cast.tag($('.nm'));
    var end = new Promise(function (ok) { over = function () { if (dead) return; memo(null); if (Memo) Memo.quiet = null; dead = true; if (cast) cast.end(); clearInterval(mt); au.pause(); K.on(null); root.removeEventListener('resize', fit); if (ro) ro.disconnect(); document.removeEventListener('visibilitychange', vis); W.remove(); ok(res); }; });
    NOW = { end: over, au: au };
    var mt = setInterval(function () { if (Memo) memoBtn(); }, 250);   // メモは、メモの側のボタンでも閉じる
    function vis() { if (document.hidden) au.pause(); } document.addEventListener('visibilitychange', vis);
    if (Memo) Memo.quiet = function () { return !au.paused && !au.ended; };
    K.on(function (n) { if (n === want && !dead) speak(n); });
    function say(no, sub) { no = AL[no] || no; last = no; $('.sgt span').textContent = K.say[no] || ''; $('.eq').textContent = sub || ''; $('.hn').textContent = ''; speak(no); }
    // 助言は 問題の下の行に足す。問題の文は消さない（本人 2026-12-29「もう一度考えよう だけだと、何の問題か分からない」）
    function hint(no) { no = AL[no] || no; var nm = cast && K.say[no] && cast.name(no); $('.hn').textContent = nm ? nm + '「' + K.say[no] + '」' : K.say[no] || ''; speak(no, true); }   // 名札は 上の問題の文の人のまま
    function speak(no, hin) { no = AL[no] || no; if (cast) cast.talk(no, au, hin); if (root.Yomi && Yomi.stop) Yomi.stop(); want = no; if (!K.au[no]) return; want = ''; K.oto(au, K.au[no]); var p = koe(au); if (p && p.catch) p.catch(function (e) { if (e.name === 'NotAllowedError') mute = true; }); }
    W.addEventListener('pointerup', function () { if (mute) { mute = false; if (last) speak(last); } }); $('[data-r]').addEventListener('click', function () { if (E && E.re) E.re(); else if (last) speak(last); });
    function run(ms, f) { if (root.SGT) ms = Math.min(ms, root.SGT); return new Promise(function (ok) { var t0 = 0, z = 0; (function go(n) { if (dead) return; if (n) { t0 = t0 || n; if (held()) { z = z || n; return requestAnimationFrame(go); } if (z) { t0 += n - z; z = 0; } var k = Math.min(1, (n - t0) / ms); f(k); if (k >= 1) return ok(); } requestAnimationFrame(go); })(0); }); }
    function wait(ms) { return run(ms, function () {}); }
    // 声を言い終わるまで待つ。画面にさわっても先へ進まない（本人 2026-12-29「タッチすると矢印がどんどん先に進む」）。tap＝よろこびの一言だけは、さわれば先へ
    function heard(tap) { if (root.SGT) return wait(root.SGT); return new Promise(function (ok) { var t = 0, go = false, f = function () { if (tap && t > 300) go = true; }; W.addEventListener('pointerup', f); var k = setInterval(function () { if (dead) return clearInterval(k); if (held()) return; t += 50; if (!go && (t < 1000 || o.les && want && t < 8000 || !au.paused && !au.ended && t < (o.les && !o.les.ji ? 6500 : 4000) || au.paused && t < 1600)) return; clearInterval(k); W.removeEventListener('pointerup', f); ok(); }, 50); }); }
    // 指の絵が さわる所を見せる（音が聞こえなくても・字が読めなくても 何をするか分かるように。本人 2026-12-30「絵で見て、絵で伝えるベースに」）。get()＝画面の点 [[x, y]…]、drag＝なぞって動く、無ければ 1つずつ「とん」と押す。答えの場所だけを さす使い方は しない
    var tn = 0; function te(get, ms, drag) {
      var me = ++tn, old = $('.te'); if (old) old.remove(); if (!get) return; if (root.SGT) return;
      (async function () { var t0 = Date.now(), hit = 0, dn = function () { hit = Date.now(); var x = $('.te'); if (x) x.remove(); }; W.addEventListener('pointerdown', dn); try { for (;;) {
        while (Date.now() - Math.max(t0, hit) < ms) { await wait(120); if (me !== tn) return; } var l = get(), h = hit, b = W.getBoundingClientRect(); if (!l || !l.length) { t0 = Date.now(); continue; }
        var f = document.createElement('div'); f.className = 'te'; f.textContent = '👆'; W.appendChild(f); var at = function (x, y, z) { f.style.transform = 'translate(' + (x - b.left - 28) + 'px,' + (y - b.top - 4) + 'px) scale(' + (z || 1) + ')'; }, off = function () { return me !== tn || h !== hit || !f.isConnected; };
        if (drag) { await run(300, function () { at(l[0][0], l[0][1], 1.15); }); if (!off()) await run(drag, function (k) { var p = l[Math.min(l.length - 1, Math.floor(k * l.length))]; at(p[0], p[1], .95); }); } else for (var i = 0; i < l.length && !off(); i++) { var p = l[Math.max(0, i - 1)], q = l[i]; await run(i ? 420 : 60, function (k) { at(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, 1.12); }); await run(420, function (k) { at(q[0], q[1], 1.12 - .27 * Math.sin(k * Math.PI)); }); }
        if (f.isConnected) f.remove(); if (me !== tn) return; t0 = Date.now() + (l.length > 1 ? 2500 : 800);
      } } finally { W.removeEventListener('pointerdown', dn); } })();
    }
    function mid(s) { return function () { return [].map.call(W.querySelectorAll(s), function (e) { var r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * .58]; }); }; }
    function sign(t) { var e = $('.sgs .do'); if (!e) { e = document.createElement('i'); e.className = 'do'; $('.sgs').insertBefore(e, $('.sgs').firstChild); } e.textContent = t; }   // いま する事の絵：👀 見る・👆 さわる・✏️ 書く
    // 声が終わるのを待たせない（音は補助）。「つぎへ」は すぐ出す
    async function tell(no, sub, again) { say(no, sub); for (;;) { await wait(1000); if (W.out || await ask([['r', '🔊 もう1かい'], ['n', '▶ つぎへ', 'go']]) === 'n' || W.out) return; speak(no); if (again) await again(); } }
    function none() { te(); $('.sgk').innerHTML = ''; }
    function ask(l) { if (o.les && !o.les.ji) sign('👆'); te(mid('.sgk .go'), o.les && !o.les.ji ? 1500 : 7000); var f = K.fresh(), tm = o.les && !o.les.ji && setTimeout(function () { if (!dead && !W.out) speak('mjo'); }, res.log.asked ? 6000 : 0); res.log.asked = 1;   /* 字が読めない子には「オレンジの ボタンを おしてね」を声で（はじめは すぐ、あとは 6びょう まよった時） */ return new Promise(function (ok) { $('.sgk').innerHTML = l.map(function (x) { return '<button class="' + (x[2] || '') + '" data-g="' + x[0] + '">' + x[1] + '</button>'; }).join(''); $('.sgk').querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () { if (f()) return; clearTimeout(tm); none(); S('tap'); ok(b.dataset.g); }); }); }); }
    $('[data-x]').addEventListener('click', function () { if (res.clear || W.out || W.ck) return; W.out = true; S('tap'); none(); memo(null); if (o.les) $('.mj').style.visibility = 'hidden'; res.skip = true; leave('ka'); });

    // ---- 計算メモ ---- 問題の間だけ .cl に data-memo（README「ほかの画面でメモを使う」）。紙を開くと、場面と筆算の上が白い紙になり、問題は下の箱に出る
    function memo(q) { if (!Memo) return; Memo.open(false); $('.cl').dataset.memo = q ? q.a + ' − ' + q.b : ''; var e = $('.sgq'); if (e) e.remove(); if (q) { e = document.createElement('div'); e.className = 'sgq'; e.textContent = q.a + '−' + q.b; $('.sgs').insertBefore(e, $('.sgs').firstChild); } }
    function shiki() { $('.sgt span').innerHTML = st.q.a + '−' + st.q.b + ' ＝ ' + ['ten', 'one'].map(function (c) { return '<b data-c="' + c + '"' + (st.sel === c ? ' class="on"' : '') + '>' + (st.v[c] || '□') + '</b>'; }).join(''); }   // 紙が筆算をかくしている間も、入れた数が見えるように
    function openMemo() { if (!Memo || !Memo.now) return; var v = !Memo.now.o; Memo.open(v); if (v) res.memo = 1; if (v && st && st.now === 'all') { if (st.sel !== 'one' && st.sel !== 'ten') st.sel = st.v.one && !st.v.ten ? 'ten' : 'one'; st.was = ''; card(); shiki(); } memoBtn(); }   // 紙が赤いますを かくすので、入れる先も ⌫ の戻り先も 答えのますだけに（st.was を必ず消す）
    function memoBtn() { var b = $('[data-n=e]'); var t = Memo.now && Memo.now.o ? '✕ とじる' : '✏️ メモ'; if (b && b.textContent !== t) b.textContent = t; }

    // ---- 場面 ---- 幅600以上。上に なかまと番人、下の段の左に筆算（いちばん大きい）、右に玉の台
    var hop = cast ? 0 : 16, P, A = {}, wall = res.at ? 1 : 3 - res.sub, hibi = 0, me = 'idle', st = null;
    function each(m, f) { for (var k in m) f(k, m[k]); }
    function im(u, x, y, w, g, h) { return mk('image', { href: u, x: x, y: y, width: w, height: h || w, preserveAspectRatio: h ? 'none' : 'xMidYMid' }, g); }
    function fit() { var r = svg.getBoundingClientRect(); if (!r.width || !r.height) return; var a = r.width / r.height, w = Math.max(600, 590 * a), h = w / a; if (P && Math.abs(P.w - w) < 4 && Math.abs(P.h - h) < 4) return; P = { w: w, h: h, s: r.height / h, g: h - HT - 18, x: w / 2 - 300, y: h - HT - 6 }; build(); }
    // 森の絵（1600×1000、道は高さの78%あたり）を、道が なかまの足もとに来る大きさで置く
    function ground() { var b = W.getBoundingClientRect(), r = svg.getBoundingClientRect(), k = r.height / P.h, g = r.top - b.top + (P.g + 6) * k, i = $('.bgi'), z = o.bgs || [1.6, .8], h = Math.max(g / z[1], b.width / z[0]), hw = h * z[0], x = r.left - b.left + r.width / 2 - hw / 2;   /* bgs＝[横÷縦, 床の線の高さ]。教室の時は、下のあいた所に 床だけの絵 bgf を敷く */ if (i.getAttribute('src') !== o.bg) i.src = o.bg; var yk = $('.yk'); if (yk) { yk.style.backgroundImage = 'url("' + o.bgf + '")'; yk.style.top = g + 'px'; } else W.style.backgroundImage = 'url("' + K.fx(o, 'yuka') + '")'; i.style.height = h + 'px'; i.style.width = hw + 'px'; i.style.top = g - h * z[1] + 'px'; i.style.left = (x > 0 ? 0 : Math.max(b.width - hw, x)) + 'px'; var i2 = $('.bg2'); if (i2) i2.style.cssText = i.style.cssText + ';opacity:' + (i2.style.opacity || 0); W.style.backgroundPosition = 'center ' + (g + h * .2) + 'px'; hs.dataset.k = k; seat(); }
    // 筆算の紙の場所。ふつうは左（右に玉の台）、筆算だけの時（lid 2）は まん中
    function seat() { var k = +hs.dataset.k, mj = $('.mj'), w, z; if (mj) { mj.style.left = (P.x + 6) * k + 'px'; mj.style.top = P.y * k + 'px'; mj.style.transform = 'scale(' + k + ')'; return; } w = st && st.lid > 1; z = w ? 1.16 : 1; hs.style.left = (w ? P.x + 300 - 144 * z : P.x + 6) * k + 'px'; hs.style.top = (P.y + 318 * (1 - z)) * k + 'px'; hs.style.height = 318 * z * k + 'px'; hs.style.width = 288 * z * k + 'px'; }
    function build() {
      var fx = A.fx; svg.setAttribute('viewBox', '0 0 ' + P.w + ' ' + P.h); svg.innerHTML = ''; ground();
      var z = P.z = Math.min(430, P.w * .68, (P.g - 4) / .86), f = z / 512, bx = P.bx = P.w - z + 6 - Math.max(0, (P.w - 600) * .3), by = P.g - 4 - z * .86; A.wb = mk('g', {}, svg); A.gb = mk('g', {}, svg); if (res.at) im(K.fx(o, 'mino_2'), bx + 56 * f, by + 104 * f, 400 * f, A.gb); else { im(K.fx(o, 'mino_1'), bx + 126 * f, by + 220 * f, 260 * f, A.gb); mk('ellipse', { cx: bx + 256 * f, cy: by + 438 * f, rx: 140 * f, ry: 18 * f, fill: '#24361a', opacity: .4 }, A.wb); } A.w = mk('g', {}, svg);
      // 授業＝大魔王の黒い たまご（から3まい）。復習の日は からが無く、木から おりた実だけ
      A.d = res.at ? { set: function () {}, ware: function () {}, push: function (k) { A.gb.style.transform = k >= 1 ? '' : 'translateX(' + 8 * Math.sin(k * Math.PI * 3) * (1 - k) + 'px)'; } } : K.baria(o, A.wb, A.w, bx, by, z, true); if (upY) up(upY); A.me = mk('g', {}, svg); A.m = {}; if (cast) cast.build(A.me, P, K); else each(o.mon, function (k, u) { A.m[k] = im(u, Math.max(6, P.x), P.g - 140, 156, A.me); });
      A.z = mk('g', {}, svg); P.k = .86; P.tx = P.x + 594 - (P.x + 596) * P.k; P.ty = P.y + 298 - (P.y + 316) * P.k; A.bd = mk('g', { transform: 'translate(' + P.tx + ',' + P.ty + ') scale(' + P.k + ')' }, svg); A.dai = im(K.fx(o, 'dai2'), P.x + 266, P.y - 4, 330, A.bd, 320); A.t = mk('g', {}, A.bd); A.fx = fx || mk('g', {}); svg.appendChild(A.fx); A.bd.style.visibility = 'hidden'; if (st) board(true); if (NT) [A.wb, A.gb, A.w, A.fx].forEach(function (e) { e.style.display = 'none'; }); draw();
    }
    function draw() { if (!P) return; function v(m, on) { each(m, function (k, e) { e.style.visibility = k === on ? 'visible' : 'hidden'; }); } v(A.m, me); if (cast) cast.face(me === 'joy'); A.d.set(wall, hibi); W.querySelectorAll('.wl i').forEach(function (e, i) { e.className = i < 3 - wall ? 'no' : ''; if (i < B0) e.style.display = 'none'; }); }
    function text(t, x, y, z) { return mk('text', { x: x, y: y, 'font-size': z, fill: '#ffe14d', stroke: '#3a1d6e', 'stroke-width': z / 6, 'paint-order': 'stroke', 'stroke-linejoin': 'round' }, A.fx, t); }

    // ---- 玉の台 ---- st.ph：0＝はじめ、1＝1たばを ばらの方へ、2＝ひく数だけ うった、3＝ばらを まとめた。lid＝1：ばらの玉にふた、2：玉の台ごと出さない。玉は1こずつ数えさせず、いつも まとめて動く
    var UP = 34;
    function bxy(i) { return [P.x + 284 + i * 56, P.y + 92]; }
    function oxy(i, row) { return [P.x + 462 + i % 5 * 27, P.y + 46 + row * 30]; }
    function hole(k) { var hy = [0, [.33, .20], [.36, .22], [.40, .25]][wall || 1]; return [P.bx + P.z * .29 + k % 5 * P.z * .105, P.g - 4 - P.z * hy[Math.floor(k / 5)]]; }
    function inn(p) { return [(p[0] - P.tx) / P.k, (p[1] - P.ty) / P.k]; }   // 場面の場所 → 台の中の場所
    function taba(g) { im(K.fx(o, 'ita'), -2, -2, 55, g, 137); for (var k = 0; k < 10; k++) tr(K.ball(g, o, 25), 13 + k % 2 * 24, 15 + Math.floor(k / 2) * 26); [41, 93].forEach(function (y) { im(K.fx(o, 'obi'), -3, y - 28, 56, g); }); }
    // still＝大きさが変わって作り直した時（動かさずに 今の形で置く）
    function board(still) {
      var q = st.q, i, g; A.t.innerHTML = ''; A.T = []; A.o = []; A.x = [];
      for (i = 0; i < q.t; i++) { g = mk('g', { 'class': 'mv' }, A.t); taba(g); A.T.push(g); } for (i = 0; i < q.o; i++) { g = mk('g', { 'class': 'mv' }, A.t); K.ball(g, o, UP - 6); A.o.push(g); } for (i = 0; i < 10; i++) { g = mk('g', { 'class': 'mv' }, A.t); K.ball(g, o, UP - 6); A.x.push(g); }
      A.lid = mk('g', { 'class': 'mv' }, A.t); im(K.fx(o, 'futa'), P.x + 438, P.y + 14, 150, A.lid, 284);
      place(); if (!still) S('get');
      if (!still && st.lid === 1) { A.lid.style.opacity = 0; tr(A.lid, 0, -110); setTimeout(function () { if (!dead && st && st.lid === 1) { S('put'); place(); } }, 900); }   // ばらを見せてから ふたが下りる（「かくれるよ」を動きで）
    }
    function place() {
      seat(); A.bd.style.visibility = st.lid > 1 ? 'hidden' : '';
      var q = st.q, r = 10 - q.b, op = st.ph >= 1 && (st.open || st.ph >= 2);
      A.T.forEach(function (g, i) { var m = i === q.t - 1 && st.ph >= 1, p = m ? [P.x + 492, P.y + 92] : bxy(i); tr(g, p[0], p[1]); g.style.opacity = m && op ? 0 : 1; });
      A.o.forEach(function (g, i) { var p = oxy(st.ph >= 3 ? r + i : i, st.ph >= 3 ? Math.floor((r + i) / 5) + 2 : 0); tr(g, p[0], p[1]); });
      // ほどいた10こ：左から5こずつ2だん。うしろの「ひく数」こが とんで行く
      A.x.forEach(function (g, i) { var sh = i >= r, p = sh && st.ph >= 2 ? inn(hole(i - r)) : oxy(i, Math.floor(i / 5) + 2); tr(g, p[0], p[1], sh && st.ph >= 2 ? P.z / 512 * 1.35 / P.k : 1); g.style.opacity = !op ? 0 : sh && st.ph < 2 ? .35 : 1; });
      A.lid.style.opacity = st.lid ? 1 : 0; tr(A.lid, 0, st.lid ? 0 : -24);
      A.z.innerHTML = ''; for (var k = 0; k < q.b; k++) { var p = hole(k); im(K.fx(o, 'kubomi_' + (res.at ? 1 : 3)), p[0] - P.z * .05, p[1] - P.z * .05, P.z * .1, A.z); }
    }
    function shake(l) { return run(600, function (k) { l.forEach(function (g) { g.style.filter = k < 1 ? 'brightness(' + (1.15 + .35 * Math.sin(k * 19)) + ')' : ''; }); }); }
    // 1たばを ばらの方へ
    async function pass() { if (st.ph < 1) { st.ph = 1; place(); S('put'); await wait(550); } }
    // ひく数だけ いっぺんに うつ
    async function volley() { await pass(); st.open = true; place(); await wait(420); st.ph = 2; me = 'attack'; draw(); place(); S('put'); await wait(470); hibi = 1; draw(); splash(P.bx + P.z * .48, P.g - P.z * .22, 1.5); S('win'); run(260, A.d.push); await wait(380); hibi = 2; me = 'idle'; draw(); place(); }
    async function join() { st.ph = 3; place(); S('put'); await wait(500); }
    function clear() { st = null; if (o.les && !cast) $('.mj').style.visibility = 'hidden'; A.t.innerHTML = A.z.innerHTML = ''; A.bd.style.visibility = hs.style.visibility = 'hidden'; memo(null); }
    function splash(x, y, z) { var g = mk('g', {}, A.fx), l = [0, 1, 2, 3, 4, 5].map(function (i) { return mk('image', { href: K.fx(o, 'ate_' + o.kd + '_' + i), x: -110, y: -110, width: 220, height: 220 }, g); }); tr(g, x, y, z); run(420, function (k) { var n = Math.min(5, Math.floor(k * 6)); l.forEach(function (e, i) { e.style.visibility = i === n ? 'visible' : 'hidden'; }); }).then(function () { g.remove(); }); }

    // ---- 筆算 ---- st.v＝入れた数 { s：十の位の新しい数, m：一の位の上の10, r：10から ひいた のこり, one：一の位の答え, ten：十の位の答え }、now＝いま考えるます（a・s・c・d・f・ten・all）
    // いま使う数を 赤い四角で囲む（本人 2026-12-29「13が どこか分かりにくい」「1と3は どこから」）。考えない位は うすくする。all＝筆算だけ：ますを さわって選ぶ（st.sel）。上の3つは仮のメモで、採点しない
    var CELL = { r: [130, 0, 58, 40, 32, 34], m: [130, 44, 58, 42, 78, 36], s: [54, 44, 56, 42, 78, 38], one: [126, 216, 62, 62, 268, 58], ten: [52, 216, 60, 62, 268, 58] };
    function card() {
      var q = st.q, v = st.v, n = st.now, all = n === 'all', sel = all ? st.sel : { c: 'r', d: 'one', f: 'one', s: 's', ten: 'ten' }[n], br = v.s != null, m = all ? v.m : br ? 10 : '', gh = (all && st.fl > 1 || st.fl === 2) && !v.m, he = all && st.fl > 1 && !v.s   /* 流れの間は、わたした10と、十の位が へる事も見せる（へった後の数は書かない） */, tn = n === 's' || n === 'ten', on = n === 'a' || n === 'c' || n === 'd' || n === 'f', RED = '#d3203f';
      function T(x, y, z, t, c, a) { return t === '' || t == null ? '' : '<text x="' + x + '" y="' + y + '" font-size="' + z + '" text-anchor="middle" fill="' + (c || '#2b2340') + '"' + (a ? ' opacity="' + a + '"' : '') + '>' + t + '</text>'; }
      function C(k, t, show) { var c = CELL[k]; return (sel === k || show ? '<rect x="' + c[0] + '" y="' + c[1] + '" width="' + c[2] + '" height="' + c[3] + '" rx="9" stroke-width="4" ' + (sel === k ? 'class="now" fill="#fff3c4" stroke="#ffb52e"' : 'fill="#fffdf6" stroke="' + (k === 'one' || k === 'ten' ? '#b3a684' : '#e58a98') + '" stroke-dasharray="7 6"') + '/>' : '') + T(c[0] + c[2] / 2, c[4], c[5] - (String(t).length > 1 && k !== 'm' ? 6 : 0), t, k === 'one' || k === 'ten' ? '#1d6b2f' : RED, k === 'm' && v.r != null && !all ? .5 : 0); }
      function F(y, h) { return '<rect x="123" y="' + y + '" width="72" height="' + h + '" rx="12" fill="none" stroke="' + RED + '" stroke-width="5"/>'; }
      function cut(x, y, w, h) { return '<path d="M' + x + ' ' + (y + h) + 'l' + w + ' ' + -h + '" stroke="' + RED + '" stroke-width="5" stroke-linecap="round"/>'; }
      hs.innerHTML = '<g class="' + (on ? 'dim' : '') + '">' + C('s', v.s, all) + (all || n === 's' ? T(82, 37, 17, 'のこり', RED) : '') + (he ? T(82, 78, 34, '？', RED) : '') + T(82, 140, 60, q.t) + (he || br && v.s !== '' ? cut(60, 97, 44, 44) : '') + C('ten', v.ten, true) + '</g>'
        + '<g class="' + (tn ? 'dim' : '') + '">' + (on ? '<rect x="119" y="-2" width="80" height="208" rx="12" fill="#fff6d2"/>' : '') + C('r', v.r, all) + C('m', m, all) + (gh ? T(157, 78, 36, 10, RED, all ? .85 : 1) : '') + (all && !v.r ? T(159, 27, 15, 'のこり', '#d98a94') : '') + (v.r != null && v.r !== '' && m ? cut(136, 50, 46, 30) : '') + T(157, 140, 60, q.o, n === 'f' ? RED : '') + T(157, 197, 60, q.b, '', n === 'd' ? .35 : 0) + C('one', v.one, true)
        + (st.fl === 1 || st.big && n === 'd' ? '' : n === 'a' ? F(92, 53) + F(149, 53) : n === 'c' ? F(42, 46) + F(149, 53) : n === 'd' ? F(-3, 45) + F(92, 53) : n === 'f' ? F(42, 103) : '') + '</g>' + T(26, 192, 48, '−') + '<path d="M10 209H202" stroke="#2b2340" stroke-width="5" stroke-linecap="round"/>'
        + (all ? [['r', 118, -6, 102, 48], ['m', 118, 42, 102, 104], ['s', -16, -6, 134, 152], ['one', 118, 206, 102, 78], ['ten', -16, 206, 134, 78]].map(function (h) { return '<rect data-c="' + h[0] + '" x="' + h[1] + '" y="' + h[2] + '" width="' + h[3] + '" height="' + h[4] + '" fill="transparent"/>'; }).join('') : '');
      if (st.fl) hs.innerHTML += yaji(st.fl, all || st.big);
      hs.dataset.q = q.a + '-' + q.b; hs.dataset.now = n || ''; hs.dataset.sel = all ? sel : ''; hs.style.visibility = '';
    }
    // 「なぜ 10の位から かりるか」の流れ（本人 2026-12-29）：1＝ばらだけだと まけちゃう（青）、2＝十の位が10を わたして たすける、3＝その10が たたかう（赤）、4＝のこりと はじめのばらを 合わせる（緑）
    // tag＝言葉も出す（筆算だけの時。1つずつの時は、右に玉の台があるので 言葉は下の箱に出す）。答えの数は書かない
    function yaji(n, tag) {
      var B = '#1f6fd6', R = '#d3203f', G = '#1d7a34', s = '';
      function A(d, c, on, h, ten) { return '<g' + (on ? ' class="ng1"' : ' opacity=".6"') + '><path d="' + d + '" fill="none" stroke="#fffdf6" stroke-width="11" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="5.5" stroke-linecap="round"' + (ten ? ' stroke-dasharray="9 9"' : '') + '/><path d="' + h + '" fill="none" stroke="' + c + '" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></g>'; }
      function L(x, y, t, c, on, ue) { if (!tag) t = t.slice(1); var w = t.length * 14 + 10; return tag || ue ? '<g' + (on ? ' class="ng1"' : '') + '><rect x="' + x + '" y="' + (y - 13) + '" width="' + w + '" height="26" rx="8" fill="' + c + '" stroke="#fff" stroke-width="2.5"/><text x="' + (x + w / 2) + '" y="' + (y + 5) + '" font-size="14" text-anchor="middle" fill="#fff">' + t + '</text></g>' : ''; }
      // まけちゃう＝上の ばらから 下の数へ、青い点線。最後まで残す（本人 2026-12-29 の手書き）。赤い矢印の内がわを通して、交わらせない
      if (n === 1 || tag) s += A('M184 118Q208 138 187 164', B, true, 'M184 149L185 167L201 162', true); if (tag || n === 1) s += L(216, 150, '①まけちゃう', B, n === 1);
      if (n === 2 || tag && n > 2) s += A('M104 116Q116 112 126 94', R, n === 2, 'M112 95L127 92L130 107') + L(-20, 122, '②たすける', R, n === 2, true);
      if (n === 3 || tag && n > 3) s += (tag && n === 3 ? '<rect x="123" y="42" width="72" height="46" rx="12" fill="none" stroke="' + R + '" stroke-width="5"/><rect x="123" y="149" width="72" height="53" rx="12" fill="none" stroke="' + R + '" stroke-width="5"/>' : '') + A('M199 62Q240 112 203 180', R, n === 3, 'M200 163L202 182L219 172') + L(216, 78, '③たたかう', R, n === 3);
      function M(x, y, w, h) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="11" fill="none" stroke="' + G + '" stroke-width="5"/>'; }
      return n === 4 && tag ? s + '<g class="ng1">' + M(127, -3, 64, 46) + M(134, 93, 46, 54) + M(123, 213, 68, 68) + '</g>' + L(202, 248, '④あわせる', G, true) : s;
    }
    function make() { var s, t, k, i = 0; do { s = SET[rg(0, SET.length - 1)]; t = rg(2, 3); k = s.join(); } while (seen.indexOf(k) >= 0 && i++ < 90); seen.push(k); if (seen.length > 8) seen.shift(); return { t: t, o: s[0], b: s[1], a: t * 10 + s[0], z: t * 10 + s[0] - s[1] }; }

    // ---- 数を入れる ---- one＝1けたは押した時に決まる。まちがえた後は少しの間 押せない（つづけて押して当てる事を防ぐ）
    function pad(two) { var f = K.fresh(); return new Promise(function (ok) { var s = '', k = $('.sgk'); k.innerHTML = '<div class="sgp' + (two ? '' : ' p1') + '">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(function (n) { return '<button data-n="' + n + '">' + n + '</button>'; }).join('') + (two ? '<button data-n="b" aria-label="けす">⌫</button>' : '') + '</div>' + (two ? '<button class="hp" data-n="m">✋ たすけて</button>' : '') + (Memo ? '<button class="hp" data-n="e"></button>' : '') + (two ? '<button class="go hp" data-n="k">できた</button>' : ''); if (Memo) memoBtn();
      function lit() { shiki(); card(); $('[data-n=k]').classList.toggle('lit', !!(st.v.one && st.v.ten)); }
      // 筆算だけ：始めは一の位の答え。ますを さわれば、どこからでも入れられる（本人 2026-12-29「10の位から入力するのはハードルが高すぎる」）
      hs.onclick = $('.sgt').onclick = two ? function (e) { var c = e.target.dataset && e.target.dataset.c; if (!c) return; S('tap'); st.sel = c; st.was = ''; lit(); } : null; if (two) lit();
      k.onclick = function (e) { var b = e.target.closest('button'), n = b && b.dataset.n, c = st.sel, v = st.v; if (!n || f()) return; S('tap'); if (n === 'e') return openMemo(); function done(x) { k.onclick = hs.onclick = $('.sgt').onclick = null; none(); ok(x); } if (n === 'm') return done('m'); if (!two) return done(+n); if (n === 'k') { if (v.one && v.ten) done(+(v.ten + v.one)); return; }
        if (n === 'b') { if (!v[c] && v[st.was]) st.sel = st.was; delete v[st.sel]; lit(); return; } st.was = c; if (c === 'm' || c === 'r') { v[c] = (v[c] && v[c].length < 2 ? v[c] : '') + n; if (c === 'm' && v.m.length > 1) st.sel = 'one'; } else { v[c] = n; st.sel = c === 's' ? 'm' : c === 'one' && !v.ten ? 'ten' : c === 'ten' && !v.one ? 'one' : c; } lit(); }; }); }
    // kazu＝見せると 玉を数えて答えられる歩。見せた時点で「いっしょに やった問題」にして、バリアは割らない（別の数で もう一度）
    // 1歩：文→数→合えば進む。1回目のまちがい＝言葉、2回目＝玉で見せる、3回目＝答えを見せて いっしょに（st.help）
    // まちがえた時：指の絵が、いま使う数を順にさして見せる（言葉のヒントを読まなくても、どこを見るか分かる）
    function yubi(n) { var l = { a: [[157, 115], [157, 178]], c: [[157, 65], [157, 178]], d: [[157, 20], [157, 115]], f: [[157, 65], [157, 115], [157, 178]], s: [[82, 115]], ten: [[82, 115]] }[n]; if (l) te(function () { var m = hs.getScreenCTM(); return m && l.map(function (p) { return [p[0] * m.a + m.e, p[1] * m.d + m.f]; }); }, 700); }
    async function step(x) {
      for (var n = 1; !W.out; n++) {
        st.now = x.now; st.fl = { b: 2, c: 3, d: st.big && 4, e: st.big && 5 }[x.id] || 0; card(); if (n === 1) { say(x.say, x.sub); if (st.big) $('.sgt span').textContent = '①②③④⑤'['abcde'.indexOf(x.id)] + ' ' + K.say[x.say]; } var v = x.ab ? await ask([['1', '⭕ ひける'], ['0', '✖ ひけない']]) : await pad(); if (W.out) return; if (String(v) === String(x.z)) break;
        res.log.push([st.q.a + '-' + st.q.b, x.id, v]); S('no'); st.miss = 1; /* 「ひける？」も3回目で見せて進む（must の間に出られなくならないように） */ if (n >= 3) { st.help = true; st.big = false; hint('g2h'); if (x.show) await x.show(); break; } if (st.big && n > 1) { st.big = false; st.lid = 0; place(); } var h = n === 1 && !x.ab ? x.h && x.h(v) || 'g0' : x.h2 || 'g1'; hint(h); if ((n > 1 || x.ab) && x.show) { if (x.kazu) st.help = true; await x.show(); } $('.sgk').classList.add('wt'); await wait(900); $('.sgk').classList.remove('wt'); yubi(x.now);
      }
      te(); if (x.key) { st.v[x.key] = x.z; if (x.key === 's') st.now = 'c'; } card(); S('get'); if (st.help) await wait(700);
    }
    function lift() { if (!st.big && st.lid) { st.lid = 0; place(); } }
    // 1まい目：1歩ずつ（ほかの問題で つまずいた時の「いっしょに」も これ）
    async function small(q, big) {
      st.big = big; if (big) { st.lid = 2; place(); }   // big＝「たすけて」：大きい筆算に矢印をのこしながら、①〜⑤を順に聞く（本人 2026-12-29）。2回まちがえた所から 玉の台も出す
      await step({ id: 'a', now: 'a', ab: true, z: 0, say: 'a' + q.o + q.b, h2: 'ha', show: function () { return shake(A.o); } }); if (W.out) return; st.now = 'a'; st.fl = 1; card(); await tell('na' + q.o + q.b); if (W.out) return;
      await tens(q); if (W.out) return; await wait(150);
      await step({ id: 'c', now: 'c', key: 'r', z: 10 - q.b, say: 'c' + q.b, sub: '10が ' + q.b + 'と たたかうよ', kazu: true, show: async function () { st.open = true; place(); await wait(500); } }); if (W.out) return; if (!st.big) { st.lid = 1; place(); } await wait(350); await volley(); if (W.out) return;   // ばらに ふたをしてから うつ。残りの玉は、足し算が できた後に見せる（数えて答えないように）
      await step({ id: 'd', now: 'd', key: 'one', z: 10 - q.b + q.o, say: 'd' + q.o + q.b, sub: '10 − ' + q.b + ' ＝ ' + (10 - q.b), h: function (v) { return v === 10 - q.b || v === q.o ? 'hd' : ''; }, kazu: true, show: async function () { lift(); await shake(A.o.concat(A.x.slice(0, 10 - q.b))); } }); if (W.out) return; lift(); await join();
      await last10(q); if (W.out || res.mato) return;
      // 作業で終わらせない：使ったのは小さい計算だけ、と ふり返る（本人 2026-12-29「足し算引き算ができれば、桁の増えた計算もできると理解できるように」）
      res.mato = 1; st.now = ''; st.fl = 0; card(); await wait(400); await tell('ma', [['10−' + q.b, 10 - q.b], [10 - q.b + '＋' + q.o, 10 - q.b + q.o], [q.t + '−1', q.t - 1]].map(function (x) { return x.join('＝').split('').join('\u2060'); }).join('　'));
    }
    // 100がふえても同じ：筆算だけで解けた後に1問。いま解いた筆算を見れば、同じ計算だと気づける。採点しない
    async function omake(q) {
      var z = q.z + 100, l = [z, z + 10, q.z].sort(function () { return Math.random() - .5; }), s = '1' + q.a + '−' + q.b + ' ＝ ？'; W.classList.remove('al'); memo(null); st.now = ''; st.fl = 0; card(); say('om', s);
      for (;;) { var v = +await ask(l.map(function (x) { return [x, x]; })); if (W.out) return; if (v === z) break; S('no'); l = l.filter(function (x) { return x !== v; }); hint('oh'); }
      S('get'); say('oy', '1' + q.a + '−' + q.b + ' ＝ ' + z); await wait(300); await heard();
    }
    async function tens(q) { await step({ id: 'b', now: 's', key: 's', z: q.t - 1, say: 'b' + q.t, h: function () { return 'hb'; }, kazu: true, show: pass }); if (!W.out) await pass(); }
    async function last10(q) { if (W.out) return; await step({ id: 'e', now: 'ten', key: 'ten', z: q.t - 1, say: 'e2', h: function (v) { return v === q.t ? 'he' : ''; }, kazu: true, show: function () { return shake(A.T.slice(0, q.t - 1)); } }); }
    // 2まい目：ばらは ふたの中。10−8 と 2と3 を、頭の中（かメモ）で いっぺんに。合ったら ふたが開いて 確かめられる
    async function half(q) { await tens(q); if (W.out) return; await step({ id: 'f', now: 'f', key: 'one', z: 10 - q.b + q.o, say: 'f' + q.o + q.b, sub: '10と ' + q.o + 'で ' + (10 + q.o), h: function (v) { return v === 10 - q.b ? 'hf' : v === q.b - q.o ? 'hr' : ''; }, kazu: true, show: async function () { lift(); st.open = true; place(); await wait(500); } }); if (W.out) return; lift(); await volley(); await join(); await last10(q); }
    // 3まい目：筆算だけ。1回まちがえたら どこかを言葉で。2回目か「たすけて」で いっしょに（その後、別の問題）
    async function whole(q) {
      W.classList.add('al');
      // メモの紙は自分からは開かない（本人 2026-12-29「手書きのメモを開かずに さっと計算できるように」）。筆算の上の赤い ますが 仮のメモ。書きたい子には「メモ」を光らせておく
      // 「たすけて」か 2回目のまちがい：矢印を1つずつ出しながら、順に聞く（small の big）。その後、別の問題を1人で
      for (var n = 1, v; ; n++) { st.now = 'all'; st.sel = 'one'; st.was = ''; delete st.v.one; delete st.v.ten; card(); shiki(); if (n === 1) { last = res.at ? 'kr' : quick ? 'h6' : 'i3'; $('.eq').textContent = ''; hint(last); } var p = pad(true); if (n < 3) { var b = $('[data-n=' + (o.saku === 'ps4' || n > 1 ? 'm' : 'e') + ']'); if (b) b.classList.add('lit'); }   /* さくせんで決めた方を 光らせる。まちがえた後は「たすけて」 */ v = await p; if (W.out) return; if (Memo && v === q.z) Memo.open(false); if (v === q.z) break;
        res.log.push([q.a + '-' + q.b, 'all', v]); st.miss = 1; if (v !== 'm') S('no'); if (v === 'm' || st.maz) { st.help = true; if (Memo) Memo.open(false); W.classList.remove('al'); st.v = {}; st.now = ''; st.fl = 0; say('hz'); card(); await heard(); if (!W.out) await small(q, true); return; } st.maz = 1; st.fl = 4; card(); hint(last = kind(q, v)); $('.sgk').classList.add('wt'); await wait(900); $('.sgk').classList.remove('wt'); }
      st.v = { s: q.t - 1, one: q.z % 10, ten: q.t - 1 }; st.now = ''; card(); S('get'); lift(); await wait(350); if (W.out) return; await volley(); await join();
    }
    // 字の授業（moji.js）：場面・たまご・木は同じで、1まい分の中身だけ替える
    var E = o.les && { tell: tell, te: te, mid: mid, sign: sign, cast: cast, say_: function () { return $('.sgt span'); }, eq: function (t) { $('.eq').textContent = t; }, wt: async function (ms) { $('.sgk').classList.add('wt'); await wait(ms); $('.sgk').classList.remove('wt'); }, mk: mk, S: S, say: say, voice: speak, hint: hint, heard: heard, wait: wait, run: run, ask: ask, none: none, fresh: K.fresh, box: $('.mj'), fx: function (n) { return K.fx(o, n); }, out: function () { return W.out || dead; }, again: function () { if (last) speak(last); }, miss: function (v) { res.log.push([v]); },
      hit: function (n) { me = 'attack'; hibi = Math.min(2, n); draw(); splash(P.bx + P.z * .48, P.g - P.z * .3, 1.3); run(260, A.d.push); wait(420).then(function () { if (!W.ck) { me = 'idle'; draw(); } }); } };
    async function les() { hibi = 0; me = 'idle'; draw(); E.at = res.at; E.sub = quick ? 2 : res.sub; var ok = await o.les.one(E); if (W.out || dead) return; res.n++; if (ok === 'h') { res.help++; res.tasu = 1; } else if (ok) { res.tasu = 0; if (res.at || quick || !B0 || res.sub > B0) res.solo++; } else res.help++; E.none();   /* 'h'＝助けて進んだ（moji.js） */ if (!cast) E.box.style.visibility = 'hidden'; return ok; }
    async function one() { if (E) return les(); var q = make(), k = quick || res.at ? 3 : res.sub + 1; hibi = 0; me = 'idle'; draw(); W.classList.remove('al'); st = { q: q, v: {}, ph: 0, lid: k - 1, now: '' }; board(); memo(q); card(); await wait(350); if (W.out) return; await (k === 1 ? small : k === 2 ? half : whole)(q); if (W.out) return; if (k === 3 && !st.help && !res.at) { await omake(q); if (W.out) return; } res.n++; st.now = ''; card(); if (st.help) res.help++; else { if (!st.miss) res.solo++; say(st.miss ? 'y1' : 'y2'); await wait(900); } return !st.help; }
    function dais() { if (cast) { $('.mj').style.visibility = 'hidden'; cast.big(true); } }   // 紙をしまって、人を大きく
    async function crack() { if (NT) { W.ck = true; S('win'); wall--; hibi = 0; clear(); draw(); await wait(500); if (!res.at && res.sub < 3) W.ck = false; return; } W.ck = true; me = 'attack'; S('win'); splash(P.bx + P.z * .45, P.g - P.z * .3, 2); wall--; hibi = 0; clear(); draw(); var h = text(res.at || cast ? '' : 'バリバリッ！', P.bx + P.z * .44, P.g - P.z * .3, 54); await run(950, function (k) { A.d.ware(k); svg.style.transform = k < .3 ? 'translate(' + Math.sin(k * 90) * 6 * (1 - k * 3) + 'px,0)' : ''; }); h.remove(); me = 'idle'; draw(); if (!res.at && res.sub < 3) W.ck = false; }
    // ---- 出会い ---- 本人 2026-12-29「空が暗くなって、曇って稲妻がピカピカ。大魔王の影がヒュッと通る。体の一部のような物を落として、それが楕円の黒い卵」。1つの会話ごとに止まり、どこかを1回さわるか 右の ▶ で 次の会話へ（本人 2027-01-01「一回タッチするだけで全部話が飛ぶのはもったいない」）
    // 初めの3回（o.mita が 3より小さい間）は、絵の動きが終わって、文が出てから1.5秒たつまで 次へ進まない。4回目からは、さわると その会話の絵だけ 早送り
    // こわがらせない：影だけ・ほえない・ねらって来ない。光は2回だけで、1秒以上あける（強い点滅にしない。端末の「動きを減らす」では光らせない）
    // k＝1で 画面の上の外、0で 地面。高さは毎回 今の画面から出す（途中で画面を回しても ずれない）
    var hajimete = !(o.mita >= 3);
    function tsugi(t0) {   /* t0＝その文が出た時。絵が動いている間に読めているので、そこから数える */
      if (root.SGT) return wait(root.SGT); var s = $('.sgs'), b = null, t = t0 ? Date.now() - t0 : 0, go = false, f = K.fresh();
      return new Promise(function (ok) {
        function tap(e) { var x = e.target.closest('button'); if (b && !f() && (!x || x === b)) go = true; } W.addEventListener('click', tap);
        var k = setInterval(function () { if (dead) return clearInterval(k); if (held()) return; t += 50; if (!b && (!hajimete || t >= 1500)) { b = document.createElement('button'); b.className = 'go tg'; b.setAttribute('aria-label', 'つぎへ'); b.innerHTML = '▶'; s.appendChild(b); } if (!go && !W.out) return; clearInterval(k); W.removeEventListener('click', tap); if (b) b.remove(); if (!W.out) S('tap'); ok(); }, 50);
      });
    }
    var upY = 0; function up(k) { upY = k; var y = -(P.h + 60) * k; [A.wb, A.gb, A.w].forEach(function (e) { tr(e, 0, y); }); }
    async function deai() {
      var d = document.createElement('div'), cut = false, calm = root.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches; d.className = 'dk'; if (o.bg2) d.classList.add('in'); d.innerHTML = '<img class="k1" alt=""><img class="k2" alt=""><img class="bz" alt=""><img class="kg" alt=""><i></i>'; var e = function (c) { return d.querySelector(c); }; [['.k1', 'kumo1'], ['.k2', 'kumo2'], ['.bz', 'inazuma'], ['.kg', 'kage']].forEach(function (x) { e(x[0]).src = K.fx(o, x[1]); }); W.insertBefore(d, $('.cl')); up(1);
      function skip(e) { if (!hajimete && !e.target.closest('button')) cut = true; } W.addEventListener('pointerup', skip);
      function go(ms, f) { if (root.SGT) ms = Math.min(ms, root.SGT); return new Promise(function (ok) { var t0 = 0, z = 0; (function g(t) { if (dead) return; if (t) { t0 = t0 || t; if (held()) { z = z || t; return requestAnimationFrame(g); } if (z) { t0 += t - z; z = 0; } var k = cut || W.out ? 1 : Math.min(1, (t - t0) / ms); f(k); if (k >= 1) return ok(); } requestAnimationFrame(g); })(0); }); }
      var bt = 0; function tell(x) { cut = false; bt = Date.now(); if (!W.out) say(x); }
      function kumo(k) { if (o.bg2) { $('.bg2').style.opacity = k; $('.yk').style.filter = 'brightness(' + (1 - .24 * k) + ') saturate(' + (1 - .3 * k) + ')'; return; } var q = 1 - Math.pow(1 - k, 2); d.style.opacity = Math.min(1, k * 1.3); e('.k1').style.transform = 'translateX(' + -105 * (1 - q) + '%)'; e('.k2').style.transform = 'translateX(' + 105 * (1 - q) + '%)'; }
      function pika(k, x) { if (calm) k = 1; e('i').style.opacity = k < 1 ? .55 * Math.pow(1 - k, 2) : 0; e('.bz').style.visibility = k < .55 ? 'visible' : 'hidden'; e('.bz').style.left = x; }
      kumo(0); if (!cast) await go(700, function (k) { tr(A.me, -(cast ? 460 : 300) * (1 - k), -hop * Math.abs(Math.sin(k * 12))); }); tell('h8'); await go(1300, kumo);
      if (!cut && !W.out) S('kami'); await go(650, function (k) { pika(k, '12%'); }); await go(900, function () {}); if (!W.out) await tsugi(bt);
      // 2回目の光の中を、影が ヒュッと通る
      tell('h9'); if (!W.out) S('kami'); var g = e('.kg'); g.style.visibility = 'visible'; await go(1700, function (k) { var w = d.clientWidth, z = g.clientWidth, q = Math.min(1, k * 1.45); pika(Math.min(1, k * 1.7), '66%'); g.style.transform = 'translate(' + (w - (w + z) * q) + 'px,' + 30 * Math.sin(q * 3.1) + 'px) skewX(10deg)'; }); g.style.visibility = 'hidden';   /* 影が通りすぎて、次の会話で たまごが落ちる（文と絵を合わせる） */
      if (!W.out) await tsugi(bt); tell('h10'); await go(620, function (k) { up(1 - k * k); }); up(0); if (!W.out) S('put'); await go(500, function (k) { A.d.push(k); svg.style.transform = k < 1 && !cast ? 'translateY(' + 7 * Math.sin(k * 25) * (1 - k) + 'px)' : ''; });
      A.d.push(1); await go(700, function (k) { kumo(1 - k); }); d.remove(); W.removeEventListener('pointerup', skip); if (!W.out) await tsugi(bt); if (o.onMita && !W.out) o.onMita();
    }
    async function leave(no) { dais(); say(no); me = 'joy'; draw(); await run(900, function (k) { tr(A.me, -(cast ? 460 : 300) * k, -hop * Math.abs(Math.sin(k * 14))); }); await heard(true); over(); }

    root.addEventListener('resize', fit); var ro = root.ResizeObserver ? new ResizeObserver(function () { fit(); }) : null; if (ro) ro.observe(svg); fit();
    (async function () {
      if (cast && !NT && !res.at && res.sub <= B0) up(1);   // たまごは まだ無い（絵を待つ間に 影だけ見えないように）
      try { await ld; } catch (e) { console.error(e); return over(); }
      if (dead) return; if (o.les && o.les.hello && !res.at && res.sub <= B0) { if (!NT) up(1); say(o.les.hello); await tsugi(); if (NT && o.onMita && !W.out) o.onMita(); if (W.out) return; } if (res.at) W.querySelector('.wl').style.display = 'none'; if (o.must) W.classList.add('mu'); if (!res.at && res.sub <= B0) { if (!NT) await deai(); if (W.out) return; say(E ? 'mjh' : 'h0'); if (o.les && o.les.toi) $('.eq').innerHTML = '<span style="color:#1463ad">' + o.les.toi + '</span>'; } else { say(res.at ? 'kb2' : E ? 'mjh' : 'h0'); await run(800, function (k) { tr(A.me, -(cast ? 460 : 300) * (1 - k), -hop * Math.abs(Math.sin(k * 12))); }); }
      if (E && !res.at && !o.les.quick) { await heard(); if (W.out) return; await ask([['1', '▶ はじめる', 'go']]); } else if (!res.at) quick = await ask(o.les && o.les.quick || [['1', '👣 1つずつ', 'go'], ['2', '🔢 ひっさんだけで']]) === '2'; else await heard(); if (W.out) return; var bad = 0;
      for (;;) {
        if (!E && !quick && !res.at && res.sub < 2) { say(res.sub ? 'i2h' : 'i1h'); await heard(true); if (W.out) return; }
        var ok = await one(), ms = st && st.miss; if (W.out || dead) return;
        if (!ok) { await wait(500); clear(); hibi = 0; draw(); if (++bad >= (res.at ? E ? 1 : 2 : 3)) return leave(res.at > 1 ? 'x0b' : res.at ? 'z3' : 'z1');   /* 復習の日も「たすけて」の後に もう1問。助けを使った事を 罰にしない */ say(E ? 'mjg' : 'gn'); await heard(); if (W.out) return; continue; }
        bad = 0; var hit = ms; if (!res.at) { res.sub = quick ? 3 : res.sub + 1; if (o.onAt && res.sub < 3) o.onAt(0, res.sub); } if (quick) wall = 1; await crack(); W.classList.remove('mu'); if (W.out) return; if (res.at || res.sub > 2) break; say(res.sub === 1 ? 't6' : 'k7'); await heard(true); if (W.out) return;
      }
      res.at++; res.sub = 0; res.clear = true; if (o.onAt) o.onAt(res.at, 0); $('.top').style.visibility = 'hidden'; dais(); me = 'joy'; draw(); say(res.at === 1 ? 'u1' : hit ? 'y1' : 'y2'); await run(1300, function (k) { A.gb.style.transform = 'translateY(' + -26 * Math.abs(Math.sin(k * 9)) + 'px)'; }); await heard(); over();
    })().catch(function (e) { console.error(e); over(); });
    root.HD_ = { st: function () { return st; }, wall: function () { return wall; }, res: res };   // 点検用
    return end;
  }
  // ---- なかまの木 ---- 木は今ある「休みの木」の絵1本。実がなる → ゲームを休んで ねると色づく → 1問で 落ちて生まれる → 1問で 成長。下の4つの絵で、今どこか・次は何かを 字が読めなくても分かるように
  function tree(o) {
    var K = root.Shugyou.kit, mk = K.mk, tr = K.tr, n = o.stage, au = o.au || new Audio(), dead = false, S = function (x) { if (o.sound) o.sound(x); }, W = document.createElement('div'); W.className = 'kt';
    if (!document.getElementById('hdcss')) { var c = document.createElement('style'); c.id = 'hdcss'; c.textContent = CSS; document.head.appendChild(c); }
    W.innerHTML = '<img class="bgi" alt="" src="' + o.bg + '"><svg role="img" aria-label="なかまの木"></svg><div class="ng"></div><div class="kb"><p>&nbsp;</p><div class="mc">' + [[K.fx(o, 'mino_1'), ''], [K.fx(o, 'mino_2'), '🌙'], [o.baby[0], '✏️'], [o.baby[1], '✏️']].slice(0, o.mc3 ? 3 : 4).map(function (x, i) { return (i ? '▸' : '') + '<span class="' + (i > 1 ? 'mo ' : '') + (i + 1 === (n === 6 ? 2 : n) ? 'on' : i + 1 < n && n < 5 || n === 6 && !i ? 'ok' : '') + '"><img src="' + x[0] + '" alt=""><b>' + x[1] + '</b></span>'; }).join('') + '</div><button style="visibility:hidden">🚶 すすむ</button></div>'; o.box.innerHTML = ''; o.box.appendChild(W);
    var svg = W.querySelector('svg'), P, A = {};
    function run(ms, f) { if (root.SGT) ms = Math.min(ms, root.SGT); return new Promise(function (ok) { var t0 = 0, z = 0; (function go(t) { if (dead) return; if (t) { t0 = t0 || t; if (held()) { z = z || t; return requestAnimationFrame(go); } if (z) { t0 += t - z; z = 0; } var k = Math.min(1, (t - t0) / ms); f(k); if (k >= 1) return ok(); } requestAnimationFrame(go); })(0); }); }
    var want = ''; K.on(function (x) { if (x === want && !dead) say(x); });   // まだ読みこんでいない声は、とどいた時に言う
    function say(x) { W.querySelector('p').textContent = K.say[x] || ''; want = x; if (K.au[x]) { want = ''; K.oto(au, K.au[x]); var p = koe(au); if (p && p.catch) p.catch(function () {}); } } function heard() { return run(400, function () {}).then(function () { return new Promise(function (ok) { var t = 0, i = setInterval(function () { if (dead) return clearInterval(i); if (held()) return; t += 60; if (root.SGT || t > 9000 || !want && (au.paused && t > 300 || au.ended)) { clearInterval(i); ok(); } }, 60); }); }); }
    // 場面は 600×600 の中に木。下の字の箱の分だけ上へ
    function build() { var r = W.getBoundingClientRect(), kb = W.querySelector('.kb').getBoundingClientRect(), sd = r.height < 481, H = sd ? r.height : kb.top - r.top, k = Math.min((sd ? kb.left - r.left : r.width) / 600, H / 610), w = (sd ? kb.left - r.left : r.width) / k, h = r.height / k, x = w / 2 - 300, y = H / k - 600; P = { x: x, y: y, w: w }; svg.setAttribute('viewBox', '0 0 ' + r.width / k + ' ' + h); svg.innerHTML = ''; var g = (y + 545) * k, b = W.querySelector('.bgi'), bh = Math.max(g / .8, r.width / 1.6, 10); b.style.height = bh + 'px'; b.style.width = bh * 1.6 + 'px'; b.style.top = g - bh * .8 + 'px'; b.style.left = (r.width - bh * 1.6) / 2 + 'px'; W.style.background = '#58ad5a url("' + K.fx(o, 'yuka') + '") center/132px';
      mk('image', { href: o.ki, x: x - 20, y: y - 40, width: 640, height: 640 }, svg); var ms = o.moto || 0; SL.forEach(function (q, i) { if (i === 2) return; var g = mk('g', {}, svg), e = im(K.fx(o, i < ms ? 'mino_2' : 'mino_1'), i < ms ? 132 : 104, g); at(g, q); e.style.filter = i < ms ? 'hue-rotate(' + [70, 180][i] + 'deg)' : 'brightness(0) invert(1)'; if (i >= ms) e.style.opacity = .6; }); A.sl = im(K.fx(o, 'mino_1'), 104, mk('g', {}, svg)); at(A.sl.parentNode, F); A.sl.style.filter = 'brightness(0) invert(1)'; A.kr = im(K.fx(o, 'mino_3'), 110, mk('g', {}, svg)); at(A.kr.parentNode, F);
      A.f = mk('g', {}, svg); A.f1 = im(K.fx(o, 'mino_1'), 150, A.f); A.f2 = im(K.fx(o, 'mino_2'), 190, A.f); A.k = im(o.baby[0], 104, A.f); A.k.style.filter = 'brightness(0)'; A.o = mk('g', {}, svg); im(K.fx(o, 'mino_3'), 230, A.o); A.m1 = mk('g', {}, svg); im(o.baby[0], 330, A.m1); A.m2 = mk('g', {}, svg); im(o.baby[1], 430, A.m2); A.fx = mk('g', {}, svg); show(); }
    function im(u, z, g) { return mk('image', { href: u, x: -z / 2, y: -z / 2, width: z, height: z }, g); }
    var SL = [[150, 262], [238, 168], [452, 250], [352, 150], [296, 84]], F = SL[2], G = [330, 484], cur = n <= 1 ? 0 : n, pale = false;   // F＝実のなる枝、G＝落ちる所
    // cur：0＝まだ、1＝かたい実、2＝色づいた、3＝1の姿、4＝2の姿
    function show() { function v(e, on, z) { e.style.opacity = on ? z || 1 : 0; } v(A.f, cur === 1 || cur === 2); v(A.f1, cur === 1); v(A.f2, cur === 2); v(A.k, 0); v(A.sl, cur === 0, .6); v(A.kr, cur > 2); A.f2.style.filter = pale ? 'saturate(.2) brightness(1.35)' : ''; v(A.o, cur === 3 && A.sp); v(A.m1, cur === 3); v(A.m2, cur === 4); at(A.f, F); at(A.o, [G[0], G[1] - 4]); at(A.m1, [G[0], G[1] - 78]); at(A.m2, [G[0], G[1] - 128]); }
    function at(g, p, z) { tr(g, P.x + p[0], P.y + p[1], z || 1); }
    function splash(p, z) { var g = mk('g', {}, A.fx), l = [0, 1, 2, 3, 4, 5].map(function (i) { return im(K.fx(o, 'ate_' + o.kd + '_' + i), 220, g); }); at(g, p, z); run(480, function (k) { var m = Math.min(5, Math.floor(k * 6)); l.forEach(function (e, i) { e.style.visibility = i === m ? 'visible' : 'hidden'; }); }).then(function () { g.remove(); }); }
    var ng = W.querySelector('.ng'), sw = function (k) { return Math.sin(k * 14) * (1 - k); };
    return new Promise(function (ok) {
      function fin() { if (dead) return; dead = true; K.on(null); root.removeEventListener('resize', build); au.pause(); W.remove(); ok(); } root.addEventListener('resize', build); NOW = { end: fin, au: au };
      root.Shugyou.load(o).then(async function () {
        cur = n === 6 ? 2 : n === 1 ? 0 : n - 1; if (!n) cur = o.cur || 1; pale = n === 3 || !n && cur === 2; build();
        // 初めから2つ：もう できる物の実（おまけではなく、本当に できた物を数える）。のこりは白い かげ
        if (n === 6 && o.usui) { pale = true; show(); W.querySelector('.mc .on img').style.filter = 'saturate(.2) brightness(1.35)'; say('y6'); }
        else if (n === 6) { W.querySelector('.mc .on img').style.filter = 'saturate(.2) brightness(1.35)'; await run(500, function () {}); await run(1100, function (k) { A.f2.style.filter = 'saturate(' + (1 - .8 * k) + ') brightness(' + (1 + .35 * k) + ')'; }); pale = true; show(); say('y6'); }
        if (n === 1) { if (o.moto) { say('y5'); await heard(); } cur = 1; show(); at(A.f, [150, 640], .5); say('x1'); S('put'); await run(900, function (k) { var e = 1 - Math.pow(1 - k, 3); at(A.f, [150 + (F[0] - 150) * e, 640 + (F[1] - 640) * e - 90 * Math.sin(k * 3.14)], .5 + .5 * k); }); S('get'); await run(700, function (k) { at(A.f, [F[0], F[1] + 9 * sw(k)]); }); await heard(); say('x1b'); }
        if (n === 2) { say('x2'); await run(900, function (k) { ng.style.opacity = .72 * k; }); cur = 2; show(); at(A.f, F, .8); await run(700, function () {}); S('get'); await run(900, function (k) { ng.style.opacity = .72 * (1 - k); at(A.f, F, .8 + .2 * k + .06 * sw(k)); }); await heard(); say('x2b'); }
        if (n === 3) { say('y7'); await run(900, function (k) { A.f2.style.filter = 'saturate(' + (.2 + .8 * k) + ') brightness(' + (1.35 - .35 * k) + ')'; at(A.f, F, 1 + .12 * Math.sin(k * 3.14)); }); pale = false; S('get'); await heard(); say('x3'); await run(900, function (k) { at(A.f, [F[0] + 9 * Math.sin(k * 40), F[1]]); }); await run(520, function (k) { at(A.f, [F[0] + (G[0] - F[0]) * k, F[1] + (G[1] - F[1]) * k * k]); }); S('win'); A.sp = 1; cur = 3; show(); splash([G[0], G[1] - 20], 2); await run(800, function (k) { at(A.m1, [G[0], G[1] - 78 - 120 * Math.sin(k * 3.14)], .6 + .4 * k); }); await run(700, function (k) { at(A.m1, [G[0], G[1] - 78 - 16 * Math.abs(Math.sin(k * 9))]); }); }
        if (n === 4) { say('x4'); await run(900, function (k) { at(A.m1, [G[0] + 6 * Math.sin(k * 50), G[1] - 78], 1 + .15 * k); A.m1.style.filter = 'brightness(' + (1 + 3 * k) + ')'; }); S('win'); A.m1.style.filter = ''; cur = 4; show(); splash([G[0], G[1] - 60], 2.6); await run(900, function (k) { at(A.m2, [G[0], G[1] - 128 - 30 * Math.abs(Math.sin(k * 9))], .7 + .3 * Math.min(1, k * 3)); }); }
        if (!n) say(cur > 2 ? 'x0b' : 'x0'); var b = W.querySelector('button'), f = K.fresh(); b.style.visibility = ''; if (o.les) heard().then(function () { return run(1500, function () {}); }).then(function () { want = 'mjo'; if (K.au.mjo) { want = ''; K.oto(au, K.au.mjo); var q = koe(au); if (q && q.catch) q.catch(function () {}); } }); b.addEventListener('click', function () { if (f()) return; S('tap'); fin(); });
      }).catch(function (e) { console.error(e); fin(); });
    });
  }
  // ---- さくせん（もし〜なら、〜する） ---- 仲間が 木の前で わけを話し（3日後の1問で生まれる→でも 忘れるかも）、子どもが選ぶのは1つだけ。選んだ物は 3日後に もう一度言い、その問題では そのボタンが光る
  // 本人 2026-12-29「これが何の目的かよくわかんないです」（前は「どう なれたら うれしい？」から3つ選ばせていた）→ 何のための場面かを始めに言い、1枚の画面だけ見ても分かる文にする
  var PL = [['ps4', '✋'], ['ps5', '📝']];
  // show＝前に決めた さくせん { p } を見せるだけ（復習の日の はじめ）
  // 今は無い さくせん（前の版で選んだ物）は 見せない。選んでいない物を「きめた」と言わないため
  function planOk(p) { return !!p && PL.some(function (x) { return x[0] === p.p; }); }
  function plan(o) {
    if (o.show && !planOk(o.show)) return Promise.resolve(null);
    var K = root.Shugyou.kit, mk = K.mk, au = o.au || new Audio(), W = document.createElement('div'), S = function (x) { if (o.sound) o.sound(x); }, dead = false, want = '', cut = null, v = o.show ? o.show.p : ''; W.className = 'kt pl'; css();
    W.innerHTML = '<img class="bgi" alt="" src="' + o.bg + '"><svg viewBox="0 0 600 600" preserveAspectRatio="xMidYMax meet" role="img" aria-label="なかまの木と なかま"></svg><div class="pb"><h3>🥚 なかまが うまれる さくせん</h3><p></p><div class="pq"></div></div>'; o.box.innerHTML = ''; o.box.appendChild(W);
    var q = function (x) { return W.querySelector(x); }, svg = q('svg'), im = function (u, x, y, w) { return mk('image', { href: u, x: x, y: y, width: w, height: w }, svg); };
    im(o.ki, -20, -40, 640); im(K.fx(o, o.show ? 'mino_2' : 'mino_1'), 362, 160, 180).setAttribute('class', 'fu'); im(o.mon.idle, 20, 372, 200);
    // 森の道を 木の根もとに合わせる（tree と同じ）
    function fit() { var r = W.getBoundingClientRect(), e = svg.getBoundingClientRect(); if (!r.width) return; var g = e.bottom - r.top - Math.min(e.width, e.height) * .09, h = Math.max(g / .8, r.width / 1.6, 10), i = q('.bgi'); i.style.height = h + 'px'; i.style.width = h * 1.6 + 'px'; i.style.top = g - h * .8 + 'px'; i.style.left = (r.width - h * 1.6) / 2 + 'px'; W.style.background = '#58ad5a url("' + K.fx(o, 'yuka') + '") center/132px'; }
    var ro = root.ResizeObserver ? new ResizeObserver(fit) : null; if (ro) ro.observe(svg); root.addEventListener('resize', fit); fit();
    K.on(function (x) { if (x === want && !dead) voice(x); });
    function voice(x) { want = x; if (!K.au[x]) return; want = ''; K.oto(au, K.au[x]); var p = koe(au); if (p && p.catch) p.catch(function () {}); }
    function say(x) { q('p').textContent = K.say[x] || ''; voice(x); }
    // 言い終わるか、画面にさわるまで待つ
    function heard() { return new Promise(function (ok) { var t = 0, i; cut = function () { if (t > 400) t = 1e6; }; i = setInterval(function () { t += 60; if (dead || root.SGT && t > root.SGT || t > 11000 || !want && t > 700 && (au.paused || au.ended)) { clearInterval(i); cut = null; ok(); } }, 60); }); }
    W.addEventListener('pointerup', function () { if (cut) { S('tap'); cut(); } });
    function pick() { q('.pq').innerHTML = PL.map(function (x) { return '<button data-v="' + x[0] + '"><i>' + x[1] + '</i><span>' + K.say[x[0]] + '</span></button>'; }).join('') + '<button class="ok" style="visibility:hidden">これに する</button>'; return tap(function (b, ok) { if (b.className === 'ok') { S('put'); return ok(); } S('tap'); v = b.dataset.v; W.querySelectorAll('[data-v]').forEach(function (x) { x.classList.toggle('on', x === b); }); q('.ok').style.visibility = ''; voice(v); }); }
    function tap(go) { var f = K.fresh(), B = q('.pq'); return new Promise(function (ok) { B.onclick = function (e) { var b = e.target.closest('button'); if (!b || f()) return; go(b, function () { B.onclick = null; ok(); }); }; }); }
    function end() { dead = true; K.on(null); au.pause(); if (ro) ro.disconnect(); root.removeEventListener('resize', fit); W.remove(); }
    return root.Shugyou.load(o).then(async function () {
      if (!o.show) { q('.pq').innerHTML = '<button class="ok">▶ つぎへ</button>'; say('pl1'); await heard(); say('pl2'); await heard(); say('pl3');   /* つぎへ＝画面のどこをさわっても進む */ await pick(); S('win'); }
      var c = PL.filter(function (x) { return x[0] === v; })[0] || PL[0]; v = c[0];
      q('.pq').innerHTML = '<div class="sk"><span>' + K.say.qf + '</span><b>▼</b><span><i>' + c[1] + '</i>' + K.say[v] + '</span></div><button class="ok">🚶 すすむ</button>'; var t = tap(function (b, ok) { S('tap'); ok(); });
      if (o.show) (async function () { say('pr'); await heard(); if (!dead) voice('qf'); await heard(); if (!dead) voice(v); })(); else say('qz'); await t; end(); return { p: v };
    }).catch(function (e) { console.error(e); end(); return null; });
  }
  function css() { if (!document.getElementById('hdcss')) { var c = document.createElement('style'); c.id = 'hdcss'; c.textContent = CSS; document.head.appendChild(c); } }
  root.Hodoki = { stop: stop, pause: pause, play: play, tree: tree, plan: plan, planOk: planOk, kind: kind, SET: SET };
})(window);
