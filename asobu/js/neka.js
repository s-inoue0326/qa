// 寝かせたままでは遊べない・姿勢の声かけ（2026-12-28、本人依頼「立てるか傾けないとプレイできないように。寝かせるのは禁止」）
// ・机や床に平らに置いたまま（机から起こした角度が 20度より小さい）が5秒続いたら、遊びを止める。25度まで起こすと、続きから
// ・寝ころんで顔の上に持つ時は、画面が下を向く（角度が 90度より大きい）ので止めない。首の角度・顔の近さは、傾きでは分からない
// ・傾きを読む許可（iPad の Safari だけ）が無いと、許可するまで遊べない。大人は暗証番号で「今日だけ」開けられる。傾きの部品が無い・値が来ない端末は止めない
// ・字を書いている途中は、手が止まるまで待つ。夜の画面・親のリモコンの終わり・静かに止める画面（ochi.js）・暗証番号の画面が出ている間は隠れる
// ・Neka.call('near'｜'back'｜'lie')＝親のリモコンの「しせい」。だれが押したか・どうやって分かったかは、画面に書かない
// ・あそぶページは ui.js が Neka.start を呼ぶ。外のページ（ピアノ・レース・家など）は <script data-m="solo"> で自分で始める。切る設定（s.opt.noshi）と仲間の絵は、localStorage の kids_neka で外のページへ渡す
(function (root) {
  'use strict';
  var K = { lie: 20, up: 25, sec: 5, rest: 0.6, lost: 3, wrote: 20, call: 9 };   // lie＝これより寝ていたら平ら、up＝ここまで起こしたら続きから、sec＝止めるまでの秒、rest＝起こした後に待つ秒、lost＝値が来ない時に開ける秒、wrote＝書く手が止まってからの秒、call＝声かけの長さの秒
  // 平らな時間 z.t を数える。tilt＝机から起こした角度（読めない時は null）。持ち直すと2倍の早さで減る
  function lying(z, tilt, dt) { z.t = tilt == null ? 0 : tilt < K.lie ? (z.t || 0) + dt : Math.max(0, (z.t || 0) - dt * 2); return z.t >= K.sec; }
  // 起こした時間 z.u を数える。値が来なくなった時も、しばらくしたら開ける
  function raised(z, tilt, dt) { if (tilt == null) { z.n = (z.n || 0) + dt; return z.n >= K.lost; } z.n = 0; z.u = tilt >= K.up ? (z.u || 0) + dt : 0; return z.u >= K.rest; }
  var X = { K: K, lying: lying, raised: raised };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Neka = X;

  // ---- ここから画面 ----
  var D = document, O = null, U = null, at = 0, hear = false, Z = {}, box = null, back = null, wrote = 0, was = 0, asking = false, KEY = 'kids_neka', self = D.currentScript;
  var css = '.nk{position:fixed;inset:0;z-index:95;margin:0;padding:max(12px,env(safe-area-inset-top)) 12px max(12px,env(safe-area-inset-bottom));box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:#fff3d6;color:#2b2340;text-align:center;touch-action:none;-webkit-user-select:none;user-select:none;font-family:"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif}.nk.of{display:none}'
    + '.nk h2{display:block;margin:0;font-size:clamp(26px,min(6.4vw,7vh),46px);line-height:1.35;font-weight:900;color:inherit;text-align:center}.nk p{margin:0;font-size:clamp(18px,min(3.4vw,4.2vh),26px);line-height:1.5;font-weight:700}.nk span{white-space:nowrap}.nk .nks{display:flex;align-items:flex-end;justify-content:center;gap:12px;width:100%}.nk .nks img{width:min(24vw,170px);max-height:28vh;object-fit:contain}.nk .nks svg{width:min(62vw,60vh,460px);height:auto;display:block}.nk .nks.two{align-items:center}.nk .nks.two svg{width:min(38vw,44vh,320px)}.nk .nks.two .ar{width:min(9vw,60px)}'
    + '.nk button{font:800 22px/1.2 "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;border:3px solid #2b2340;border-radius:16px;background:#fff;color:#2b2340;min-height:60px;min-width:120px;margin:0;padding:8px 22px;box-shadow:none}.nk button.go{background:#ffd84d;font-size:28px;min-height:72px;min-width:200px}.nk .nka{position:absolute;right:calc(12px + env(safe-area-inset-right));bottom:calc(12px + env(safe-area-inset-bottom));font-size:15px;min-height:46px;min-width:0;border-width:2px;padding:4px 14px}'
    + '.nk .nkp{background:#fff;border:3px solid #2b2340;border-radius:18px;padding:16px;max-width:560px;text-align:left}.nk .nkp p{font-size:18px;margin:0 0 12px}.nk .nkp div{display:flex;gap:10px;flex-wrap:wrap}.nk .nkp button{font-size:18px;min-height:54px}@media(max-height:480px){.nk{gap:6px}.nk .nks svg{width:min(44vw,58vh)}.nk .nks.two svg{width:min(34vw,50vh)}.nk button.go{min-height:56px;font-size:24px}.nk .nkp p{font-size:15px;margin:0 0 8px}}@media print{.nk{display:none!important}}';
  // 横から見た絵。線が iPad で、本物の傾きに合わせて動く。緑が、遊べる角度（25度〜75度）
  var FLAT = '<svg viewBox="0 0 240 150" aria-hidden="true"><path d="M20 126 L128.8 75.3 A120 120 0 0 0 51 10 Z" fill="#9fdc8c"/><rect x="8" y="128" width="224" height="12" rx="4" fill="#a9713d"/><g data-r transform="rotate(0 20 124)"><rect x="20" y="116" width="150" height="12" rx="6" fill="#2b2340"/><rect x="30" y="113" width="130" height="6" rx="2" fill="#4db3ff"/></g><path d="M206 108 Q214 76 192 50 M182 63 L191 47 L206 56" fill="none" stroke="#2f9e44" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ALLOW = '<svg viewBox="0 0 240 170" aria-hidden="true"><rect x="10" y="14" width="220" height="142" rx="18" fill="#f1f1f4" stroke="#b9b9c4" stroke-width="3"/><rect x="42" y="36" width="156" height="9" rx="4" fill="#c4c4ce"/><rect x="62" y="54" width="116" height="9" rx="4" fill="#d6d6de"/><rect x="22" y="92" width="90" height="46" rx="12" fill="#dcdce3"/><rect x="42" y="111" width="50" height="8" rx="4" fill="#b4b4c0"/><rect x="128" y="92" width="90" height="46" rx="12" fill="#ffd84d" stroke="#ff8a1f" stroke-width="6"/><text x="173" y="124" font-size="26" font-weight="800" text-anchor="middle" fill="#2b2340">許可</text></svg>';
  // 姿勢の絵（横から）。k＝near 顔が近い／back 背中が丸い／lie 寝ころんでいる／ok よい形
  function man(k) {
    var L = 'fill="none" stroke-linecap="round" stroke-linejoin="round"', leg = '<path d="M46 96H78V126" ' + L + ' stroke="#3d4f9e" stroke-width="15"/>', chair = '<path d="M24 52V126M24 106H66M64 106V126" ' + L + ' stroke="#a9713d" stroke-width="6"/>', desk = '<path d="M90 88H156M148 90V126" ' + L + ' stroke="#a9713d" stroke-width="7"/>', pad = '<path d="M116 83 130 52" ' + L + ' stroke="#2b2340" stroke-width="9"/><path d="M112.5 81 126 51" ' + L + ' stroke="#4db3ff" stroke-width="3"/>';
    function head(x, y, r) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ')"><circle r="17" fill="#ffd9b3" stroke="#2b2340" stroke-width="3"/><path d="M-17 2A17 17 0 0 1 12-12Q2-6-6-5-8 4-12 11-17 8-17 2z" fill="#4a3222"/><circle cx="9" cy="0" r="2.3" fill="#2b2340"/><path d="M6 8q4 2 6-1" ' + L + ' stroke="#2b2340" stroke-width="2.4"/></g>'; }
    function body(d) { return '<path d="' + d + '" ' + L + ' stroke="#ff8a3d" stroke-width="21"/>'; } function arm(d) { return '<path d="' + d + '" ' + L + ' stroke="#ffd9b3" stroke-width="8"/>'; }
    var g = k === 'near' ? chair + leg + body('M44 92Q46 70 60 62') + head(99, 45, 12) + desk + pad + arm('M62 66 96 82') : k === 'back' ? chair + leg + body('M46 92Q28 64 58 54') + head(80, 50, 42) + desk + '<path d="M100 82H140" ' + L + ' stroke="#2b2340" stroke-width="9"/>' + arm('M58 62 100 80') : k === 'lie' ? '<path d="M8 122H152" ' + L + ' stroke="#a9713d" stroke-width="7"/><rect x="8" y="88" width="38" height="28" rx="12" fill="#cfe0ff" stroke="#8fa8ea" stroke-width="3"/><path d="M92 106 116 78 134 110" ' + L + ' stroke="#3d4f9e" stroke-width="15"/>' + body('M54 104H92') + head(34, 80, 30) + '<path d="M78 90 84 58" ' + L + ' stroke="#2b2340" stroke-width="9"/>' + arm('M56 98 76 84') : chair + leg + body('M44 92V62') + head(48, 34, 0) + desk + pad + arm('M46 68 92 82') + '<path d="M72 36H116M80 28 72 36 80 44M108 28 116 36 108 44" ' + L + ' stroke="#2f9e44" stroke-width="5"/>';
    return '<svg viewBox="0 0 160 134" aria-hidden="true">' + (k === 'ok' ? '<rect x="2" y="2" width="156" height="130" rx="16" fill="#e3f7da" stroke="#2f9e44" stroke-width="4"/>' : '<rect x="2" y="2" width="156" height="130" rx="16" fill="#fff" stroke="#c9bfae" stroke-width="3"/>') + '<g transform="translate(6 7) scale(.93)">' + g + '</g>' + (k === 'ok' ? '<circle cx="140" cy="20" r="11" fill="#fff" stroke="#2f9e44" stroke-width="6"/>' : '<path d="M130 11 148 29M148 11 130 29" fill="none" stroke="#d8342c" stroke-width="7" stroke-linecap="round"/>') + '</svg>';
  }
  var ARROW = '<svg class="ar" viewBox="0 0 60 60" aria-hidden="true"><path d="M6 30H50M34 12 52 30 34 48" fill="none" stroke="#2f9e44" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var SAY = { near: ['あれ、かおが <span>ちかいよ</span>', 'iPadから、<span>すこし</span> <span>はなれよう</span>', 'あれ、かおが ちかいよ。アイパッドから、すこし はなれよう。'], back: ['あれ、せなかが <span>まるいよ</span>', 'せなかを <span>ピンと</span> <span>のばそう</span>', 'あれ、せなかが まるいよ。せなかを、ピンと のばそう。'], lie: ['おきて <span>すわろう</span>', 'すわると、<span>くびが</span> <span>らくだよ</span>', 'おきて すわろう。すわると、くびが らくだよ。'] };

  var IOS = navigator.maxTouchPoints > 1 && 'ongesturestart' in root;   // 許可を聞くのは iPad・iPhone だけ。パソコンの Chrome なども同じ関数を持ち、聞かずに断る事がある（そこで止めない）
  function mem(v) { try { if (v) { localStorage.setItem(KEY, JSON.stringify(v)); return v; } var o = JSON.parse(localStorage.getItem(KEY)); return o && typeof o === 'object' ? o : {}; } catch (e) { return v || {}; } }
  function el(h) { var d = D.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  function day() { return new Date(Date.now() + 324e5).toISOString().slice(0, 10); }
  function free() { return mem().pass === day(); }
  function heard(e) { if (e.beta == null || e.gamma == null) return; var u = root.Shisei.up(e.beta, e.gamma), t = Date.now(), k = t - at > 1500 || !U ? 1 : 0.2; U = k === 1 ? u : U.map(function (v, i) { return v + (u[i] - v) * k; }); at = t; }
  function listen(v) { if (hear === v) return; hear = v; root[v ? 'addEventListener' : 'removeEventListener']('deviceorientation', heard); if (!v) { U = null; Z = {}; } }
  function tilt() { return !U || Date.now() - at > 1500 ? null : root.Shisei.pose(U, false).tilt; }
  function off() { return O.off() || free(); }
  // 先に出ている画面に譲る間。隠すだけで、止めた物はそのまま
  function hidden() { return !!(root.Yoru && root.Yoru.on() || root.Rimocon && root.Rimocon.on() || root.Ochi && root.Ochi.on() || root.Shizu && root.Shizu.on() || D.querySelector('.kgi,.kr,.kre')); }
  function writing() { return !!D.querySelector('.wr,.mm.op,.yb') && Date.now() - wrote < K.wrote * 1000; }
  function pal(k) { var a = O.pal(k); return a && a.src ? '<img src="' + String(a.src).replace(/["<>&]/g, '') + '" alt=""' + (a.flip ? ' style="transform:scaleX(-1)"' : '') + '>' : ''; }
  function say(t) { if (root.Yomi) root.Yomi.stop(); O.say(t); }
  function open(k, h) {
    close(true); box = el('<div class="nk novb noruby" role="dialog">' + h + '</div>'); box.dataset.k = k; if (!back) try { back = O.stop() || function () {}; } catch (e) { console.error(e); back = function () {}; }
    ['pointerdown', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'click'].forEach(function (n) { box.addEventListener(n, function (e) { e.stopPropagation(); if (n === 'touchmove' && e.cancelable && !e.target.closest('.nkp')) e.preventDefault(); }, { passive: false }); });
    D.body.appendChild(box); return box;
  }
  function close(keep) { if (box) box.remove(); box = null; Z = {}; if (!keep && back) { var f = back; back = null; if (root.Yomi) root.Yomi.stop(); try { f(); } catch (e) { console.error(e); } } }
  function kind() { return box ? box.dataset.k : ''; }
  function draw(t) { var g = box.querySelector('[data-r]'); if (g && t != null) g.setAttribute('transform', 'rotate(' + -Math.max(0, Math.min(90, t)).toFixed(1) + ' 20 124)'); }
  function adult() { var b = box.querySelector('.nka'); if (b) b.addEventListener('click', function () { root.Kagi.ask().then(function (ok) { if (ok && box) panel(); }); }); }
  var AB = '<button class="nka noic">おうちの方へ</button>';

  function flat() {
    var o = open('flat', '<h2>iPadを <span>たてると、</span><span>つづきが</span> <span>できるよ</span></h2><div class="nks">' + pal() + FLAT + '</div><p>みどりの ところまで <span>おこしてね</span></p>' + AB); adult(); draw(tilt()); O.sound('get'); say('アイパッドを たてると、つづきが できるよ。'); return o;
  }
  function gate() {
    var no = root.Shisei.state() === 'no', o = open(no ? 'no' : 'ask', no
      ? '<h2>おうちの ひとを <span>よんでね</span></h2><div class="nks">' + pal() + '</div><p>おうちの ひとと いっしょに <span>はじめよう</span></p><button class="go noic" data-a="p">おうちの方へ</button>'
      : '<h2>「許可」を おすと、<span>はじまるよ</span></h2><div class="nks">' + pal() + ALLOW + '</div><p>つぎに でる がめんで、<span><b>「許可」</b>を</span> <span>おしてね</span></p><button class="go noic" data-a="y">いいよ</button>' + AB);
    adult(); if (!no) o.querySelector('.nks').addEventListener('click', ask); o.querySelector('.go').addEventListener('click', function () { if (no) return root.Kagi.ask().then(function (ok) { if (ok && box) panel(); }); ask(); });
    say(no ? 'おうちの ひとを、よんでね。' : 'いいよ を おして、つぎに でる がめんで、きょか を おしてね。');
  }
  // 必ず、指で押した時の中から呼ぶ
  function ask() { if (asking) return; asking = true; root.Shisei.ask().then(function (r) { asking = false; if (r === 'on') { if (/^(ask|no)$/.test(kind())) close(); } else if (r === 'no' && box) gate(); }); }
  function panel() {
    /*ADULT*/
    var st = root.Shisei.state(), o = open('oya', '<div class="nkp"><p>' + (st === 'no' ? '傾きを読む許可が「キャンセル」になっています。Safariを完全に閉じて開き直すと、もう一度「許可」を選べます。' : st === 'ask' ? '傾きを読む許可がまだありません。「もどる」→「いいよ」→「許可」の順に押すと、始まります。' : 'iPadを机や床に平らに寝かせたままでは、遊べない決まりです。スタンドやカバーで25度くらいまで起こすと、続きから始まります。') + '</p><p>この決まりをずっと切る時は、「おうちの方へ」→「姿勢と目の休憩」で「出さない」を選びます（先に「今日だけ このまま遊ぶ」を押すと、そこへ進めます）。</p><div><button class="noic" data-a="t">今日だけ このまま遊ぶ</button><button class="noic" data-a="b">もどる</button></div></div>');
    o.querySelector('[data-a=t]').addEventListener('click', function () { var m = mem(); m.pass = day(); mem(m); close(); }); o.querySelector('[data-a=b]').addEventListener('click', function () { if (st === 'on') flat(); else gate(); });
    /*END*/
  }
  // 親のリモコンから。出せない時（夜・終わり・暗い画面の間、はじめの画面、ほかの板が出ている時）は false
  X.call = function (k) {
    if (!O || !SAY[k] || D.hidden || hidden() || box || !O.play()) return false; var w = SAY[k], o = open('call', '<h2>' + w[0] + '</h2><div class="nks two">' + man(k) + ARROW + man('ok') + '</div><p>' + w[1] + '</p>' + (pal() ? '<div class="nks">' + pal() + '</div>' : '')); O.sound('get'); say(w[2]);
    setTimeout(function () { if (box === o) { o.querySelector('h2').innerHTML = 'つづきを <span>やろう！</span>'; } }, (K.call - 1.5) * 1000); setTimeout(function () { if (box === o) close(); }, K.call * 1000); return true;
  };
  X.on = function () { return !!box; }; X.info = function () { return { k: kind(), tilt: tilt(), t: Z.t || 0 }; }; X.man = man;

  function tick() {
    var n = Date.now(), dt = Math.min(1, (n - was) / 1000); was = n; if (D.hidden || !O) return; var st = root.Shisei.state(), k = kind(), hid = hidden();
    if (box && !box.isConnected) D.body.appendChild(box); if (box) box.classList.toggle('of', hid); if (hid) { Z = {}; return; } if (k === 'call' || k === 'oya') return;
    if (off() || !O.play()) { listen(false); if (box) close(); return; }
    if (st === 'ask' || st === 'no') { if (IOS && k !== st && !asking && !root.Shisei.info().asking) gate(); return; } if (k === 'ask' || k === 'no') { close(); k = ''; }
    listen(st === 'on'); var t = tilt(); if (k === 'flat') { draw(t); if (raised(Z, t, dt)) { O.sound('friend'); close(); } } else if (lying(Z, t, dt) && !writing()) flat();
  }
  // o＝{ off(): 切ってあるか, play(): 遊んでいる間か, stop(): 止めて元へ戻す関数を返す, pal(): 仲間の絵, say(文), sound(音) }
  X.start = function (o) { O = o; D.head.appendChild(el('<style>' + css + '</style>')); ['pointerdown', 'pointermove', 'pointerup'].forEach(function (k) { root.addEventListener(k, function (e) { if (e.buttons || k !== 'pointermove') wrote = Date.now(); }, { passive: true, capture: true }); }); root.Shisei.look(); was = Date.now(); setInterval(tick, 250); };
  // あそぶページから、外のページへ渡す物
  X.tell = function (v) { var m = mem(); if (m.off === v.off && m.pal === v.pal && m.flip === v.flip) return; m.off = v.off; m.pal = v.pal; m.flip = v.flip; mem(m); };
  if (self && self.dataset.m === 'solo') root.addEventListener('load', function () {
    var v = (/\?.*$/.exec(self.src) || [''])[0], dir = self.src.replace(/js\/neka\.js.*$/, ''), load = function (u) { return new Promise(function (ok) { var x = D.createElement('script'); x.src = u + v; x.onload = x.onerror = ok; D.head.appendChild(x); }); };
    (root.Shisei ? Promise.resolve() : load(dir + 'js/shisei.js')).then(function () { if (!root.Shisei) return; X.start({ off: function () { return !!mem().off; }, play: function () { return true; }, pal: function () { var m = mem(); return m.pal ? { src: m.pal, flip: m.flip } : null; }, say: function (t) { if (root.Yomi && root.Yomi.say) root.Yomi.say(t); }, sound: function () {},
      stop: function () { var C = root.Clock && root.Clock.pause ? root.Clock : null, p = C && C.paused; if (C && !p) C.pause(true); var sub = D.querySelector('.rc,.mi'), q = '.rc-ov,.mi-ov', key = function (n) { root.dispatchEvent(new KeyboardEvent(n, { key: 'p' })); }, had = sub && sub.querySelector(q), pz = null; if (sub && !had) { key('keydown'); key('keyup'); pz = sub.querySelector(q); }   /* レースとゲームセンターは、中の一時停止も（ui.js の halt と同じ） */
        var l = [].filter.call(D.querySelectorAll('audio,video'), function (a) { return !a.paused; }); l.forEach(function (a) { a.pause(); }); return function () { var go = pz && pz.isConnected && pz.querySelector('.go'); if (C && !p) C.pause(false); if (go) go.click(); l.forEach(function (a) { var r = a.play(); if (r && r.catch) r.catch(function () {}); }); }; } }); });
  });
})(typeof window === 'undefined' ? globalThis : window);
