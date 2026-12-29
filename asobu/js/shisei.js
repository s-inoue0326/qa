// 姿勢と目の見守り（2026-12-27、本人依頼「子供が首を傾けて使っています。姿勢も目も悪くなるし、首も痛めちゃう」）
// ・iPad の傾き（deviceorientation）から「左右に傾いている」が続いたことに気づき、区切りのよい所で1回だけ知らせる。平らに置いている時に遊びを止めるのは neka.js（ここは、許可を持つ・時間を数えるだけ）
// ・分かるのは iPad の傾きだけ。首の角度は分からない（iPad がまっすぐでも、首をかしげていることはある）。カメラは使わない。傾きの値は残さず、日ごとの秒数だけを記録に持つ。
// ・30分に1回、20秒、遠くを見る休憩（文部科学省・日本眼科医会の目安）。画面と問題は tooku.js
// 数字は rules.json の karada。いつ出してよいかは ui.js（ready）が決める。
(function (root) {
  'use strict';
  var RAD = Math.PI / 180;
  // 重力と反対の向きを、画面から見た向きで返す（W3C の Z-X'-Y'' の回し方）。x＝縦向きの画面の右、y＝上、z＝画面の手前
  function up(b, g) { b *= RAD; g *= RAD; return [-Math.sin(g) * Math.cos(b), Math.sin(b), Math.cos(g) * Math.cos(b)]; }
  // u＝up の値、land＝横向きの画面か。tilt＝机から起こした角度（0 平ら・90 まっすぐ立つ）、roll＝左右の傾き（右回りが＋）
  // 横向きは左右どちら向きでも、上になっている方を上とみなす（画面は自動で回るため）
  function pose(u, land) {
    var x = land ? -u[1] : u[0], y = land ? u[0] : u[1]; if (y < 0) { x = -x; y = -y; }
    return { tilt: Math.acos(Math.max(-1, Math.min(1, u[2]))) / RAD, roll: Math.atan2(-x, y) / RAD };
  }
  // flat 平ら／side 左右／ok よい／'' どちらでもない（間の角度・画面が下向き）。平らに近い時は、左右の角度に意味が無いので見ない
  function judge(p, K) {
    if (p.tilt > 100) return ''; if (p.tilt < K.flat) return 'flat'; var r = Math.abs(p.roll); if (p.tilt >= K.see && r > K.side) return 'side'; return p.tilt >= K.flatOk && (p.tilt < K.see || r < K.sideOk) ? 'ok' : '';
  }
  function fresh(s, day) { var z = s.karada = s.karada || {}; z.t = z.t || {}; if (z.d !== day) { z.d = day; z.n = 0; z.miss = 0; var l = Object.keys(z.t).sort(); while (l.length > 14) delete z.t[l.shift()]; } return z; }
  function count(z, k, v) { var t = z.t[z.d] = z.t[z.d] || { flat: 0, side: 0, ok: 0, eye: 0 }; t[k] = (t[k] || 0) + v; }
  // 続いた時間。よくなると2倍の早さで減る（少し持ち直しただけでは消えない、長くは残さない）
  function run(r, k, dt, K) { ['flat', 'side'].forEach(function (x) { r[x] = k === x ? Math.min(K[x + 'Sec'], (r[x] || 0) + dt) : k ? Math.max(0, (r[x] || 0) - dt * 2) : r[x] || 0; }); return r; }
  // いま知らせるか。1日 max 回まで。直らなかった時は、次までの間を2倍ずつ空ける
  function due(z, r, k, now, K) { if (k !== 'side' || r[k] < K[k + 'Sec'] || z.n >= K.max) return ''; return now - (z.at || 0) >= K.gap * 60000 * Math.pow(2, z.miss || 0) ? k : ''; }
  function shown(z, now, fixed) { z.n++; z.at = now; z.miss = fixed ? 0 : (z.miss || 0) + 1; }
  // 目：画面を見ていた秒数。away 分より長く離れたら、休んだとみなして0から
  function look(z, now, K) { var g = now - (z.ea || 0); if (g < 0 || g >= K.away * 60000) { z.eu = 0; z.el = 0; } else z.eu = (z.eu || 0) + Math.min(g, 3000) / 1000; z.ea = now; return z.eu; }
  function eyeDue(z, K) { return (z.eu || 0) >= K.eye * 60 + (z.el || 0); }
  function rested(z, now) { z.eu = 0; z.el = 0; z.ea = now; count(z, 'eye', 1); }
  var X = { up: up, pose: pose, judge: judge, fresh: fresh, count: count, run: run, due: due, shown: shown, look: look, eyeDue: eyeDue, rested: rested };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Shisei = X;

  // ---- ここから画面 ----
  var O = null, K = null, U = null, at = 0, R = {}, now = '', P = null, busy = false, hear = false, state = 'none', KEY = '';   // state：none 傾きを測れない端末／ask まだ許可が無い／on 測れる／no 断られた
  var css = '.kr{z-index:90}.kr .panel{max-width:560px;text-align:center}.kr h2{margin:2px 0 6px;font-size:28px;line-height:1.35}.kr p{margin:4px 0 10px;font-size:20px;line-height:1.55}.krs{display:flex;align-items:flex-end;justify-content:center;gap:6px;margin:0 0 8px}.krs svg{width:min(62%,300px);height:auto;display:block}.krs img{width:min(32%,150px);max-height:26vh;object-fit:contain}.kr button{min-width:104px;min-height:56px}.krs img.fl{transform:scaleX(-1)}'
    + '@media(max-height:480px){.kr h2{font-size:22px}.kr p{font-size:17px;margin:2px 0 6px}.krs svg{width:min(40%,210px)}.krs img{max-height:32vh}}@media(max-width:420px){.kr h2{font-size:24px}.kr p{font-size:18px}}';
  function el(h) { var d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  function land() { var a = typeof root.orientation === 'number' ? root.orientation : root.screen && screen.orientation ? screen.orientation.angle : 0; return Math.abs(a) % 180 === 90; }
  function hearing(e) { if (e.beta == null || e.gamma == null) return; var u = up(e.beta, e.gamma), t = Date.now(), k = t - at > 1500 || !U ? 1 : 0.2; U = k === 1 ? u : U.map(function (v, i) { return v + (u[i] - v) * k; }); at = t; }
  function listen(v) { if (hear === v) return; hear = v; root[v ? 'addEventListener' : 'removeEventListener']('deviceorientation', hearing); if (!v) { U = null; now = ''; P = null; R = {}; } }
  function off(k) { var s = O.save(); return !s || !!s.opt[k]; }
  function read() { if (!U || Date.now() - at > 3000) { now = ''; P = null; return ''; } P = pose(U, land()); return now = judge(P, K); }

  // ---- 許可（iPad だけ）---- Safari は、許可を Safari を閉じるまで覚えている（WebKit の作り。端末には残らない）。だから、開き直した時は黙って確かめ、無い時だけ聞く
  function E() { return root.DeviceOrientationEvent; }
  function got(r) { return state = r === 'granted' ? 'on' : 'no'; }
  var looked = false; function silent() { var e = E(); if (!e || looked) return; looked = true; if (typeof e.requestPermission !== 'function') { state = 'on'; return; } var no = function () { if (state === 'none') state = 'ask'; }; setTimeout(no, 1500); try { e.requestPermission().then(got, no); } catch (x) { no(); } }
  // 必ず、指で押した時の中から呼ぶ。許可が無い時の画面は neka.js（許可するまで遊べない）
  var asking = false;
  function request() { var e = E(), end = function () { asking = false; return state; }; asking = true; try { return e.requestPermission().then(got, function () {}).then(end); } catch (x) { return Promise.resolve(end()); } }

  function pal(joy) { var a = O.pal(); return '<img class="' + (a.flip ? 'fl' : '') + '" src="' + (joy ? a.joy : a.idle) + '" alt="">'; }
  function say(t) { if (O.voice()) return O.say(t); return Promise.resolve(false); }
  // 前から見た絵：点線が「まっすぐ」。本物の傾きに合わせて動く
  function side() {                                // 今の画面の向きに合わせて、縦長・横長を替える
    var L = root.innerWidth > root.innerHeight, x = L ? 47 : 64, y = L ? 39 : 22, w = L ? 146 : 112, h = L ? 112 : 146;
    return '<svg viewBox="0 0 240 190" aria-hidden="true"><g data-r="1" transform="rotate(0 120 95)"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="12" fill="#2b2340"/><rect x="' + (x + (L ? 11 : 9)) + '" y="' + (y + (L ? 9 : 11)) + '" width="' + (L ? 118 : 94) + '" height="' + (L ? 94 : 118) + '" rx="4" fill="#4db3ff"/><circle cx="' + (L ? 185 : 120) + '" cy="' + (L ? 95 : 160) + '" r="5" fill="#8b84a8"/></g><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="12" fill="none" stroke="#2f9e44" stroke-width="6" stroke-dasharray="12 9"/></svg>';
  }
  function draw(o) { var g = o.querySelector('[data-r]'); if (g && P) g.setAttribute('transform', 'rotate(' + Math.max(-80, Math.min(80, P.roll)).toFixed(1) + ' 120 95)'); }

  // 左右の傾きの声かけ。まっすぐにすると自分で閉じる。閉じるボタンは無い（本人 2026-12-28）。値が来ない時（2秒）と、HOLD 秒たった時は、自分で閉じる（画面の向きを固定した iPad を横に持つと、いつまでも「まっすぐ」にならないため）
  var HOLD = 40;
  function notice() {
    var sm = O.small(), o = el('<div class="ov mid kr novb"><div class="panel" role="dialog"><h2>iPadを まっすぐに しよう</h2><div class="krs">' + pal(false) + side() + '</div><p>' + (sm ? 'てんてんに ぴったり あわせてね' : '点線に合わせて、頭も まっすぐにしてね') + '</p></div></div>');
    if (sm) o.querySelector('.panel').classList.add('noruby');
    return new Promise(function (ok) {
      var since = 0, lost = 0, end = false, t0 = performance.now(), tm = setInterval(function () {
        if (!o.isConnected) return fin(false); if (end) return; read(); draw(o); var t = Date.now(); if (!P) lost = lost || t; else lost = 0; if (lost && t - lost > 2000 || performance.now() - t0 > HOLD * 1000) return fin(false); if (now !== 'ok' && now !== 'flat') { since = 0; return; } since = since || t; if (t - since < 900) return;
        end = true; o.querySelector('h2').textContent = 'できた！ ありがとう！'; o.querySelector('p').textContent = sm ? 'その かっこう、いいね！' : 'その持ち方、いいね！'; o.querySelector('.krs img').src = O.pal().joy; O.sound('friend'); say('できた！ ありがとう！'); setTimeout(function () { fin(true); }, 2000);
      }, 100);
      function fin(v) { clearInterval(tm); o.remove(); ok(v); }
      document.body.appendChild(o); read(); draw(o); O.sound('get'); say('アイパッドを、まっすぐに しよう。');
    });
  }

  // 目の休憩（画面と問題は tooku.js）。kami＝壁に貼った紙の番号（0＝まだ無い）
  X.kami = function (v) { var k = 'kids_tooku', o = {}; try { o = JSON.parse(localStorage.getItem(k)) || {}; if (v !== undefined) { o.n = v; localStorage.setItem(k, JSON.stringify(o)); } } catch (e) {} var n = o.n === undefined ? K && K.kami || 0 : o.n; return n >= 0 && n <= root.Tooku.SHEET.length ? n | 0 : 0; };
  // 進まないまま何度も開き直した時：固まったとみなして外す。休んだ事にはせず、LATE 分たったら、また出す
  var LATE = 5;
  function late(z) { z.eu = Math.max(z.eu || 0, K.eye * 60); z.el = z.eu + LATE * 60 - K.eye * 60; return ''; }
  // from＝開き直した後の続きか
  async function rest(from) {
    var z = fresh(O.save(), O.day()), c = { n: X.kami(), small: O.small(), rest: K.rest, last: z.q || [], voice: O.voice, say: say, sound: O.sound, pal: pal }, T = root.Tsuzuki, b = from && T && T.back('me'), done = false, st = null; if (from && !b) return late(z);
    if (b) c.from = b.v; if (T) { c.keep = function (v, p) { st = v; T.put('me', v, p, K.away); }; c.fin = function () { done = true; T.del('me'); rested(z, Date.now()); z.q = c.last; O.put(); }; } if (root.Kagi) c.adult = function () { return root.Kagi.ask(); };
    if (from && O.hush) O.hush(); var r; try { r = await root.Tooku.rest(c); } catch (e) { if (T) T.del('me'); late(z); throw e; } if (r === 'done') { if (!done) { rested(z, Date.now()); z.q = c.last; } } else if (st && st.adult) { T.del('me'); z.eu = 0; z.el = 0; } return r;
  }

  // 休憩の途中で、この見守りが無い別のページ（ピアノなど）へ行く前に呼ぶ。続きがあれば出して、終わるまで待つ
  X.tsuzuke = async function () {
    if (busy || !O || !O.save() || off('nome') || !root.Tsuzuki || !root.Tsuzuki.has('me')) return; busy = true; var un = O.stop();
    try { await rest(true); } catch (e) { console.error(e); } finally { document.querySelectorAll('.kre').forEach(function (x) { x.remove(); }); un(); busy = false; O.put(); }
  };
  async function step() {
    if (busy || !O) return; var s = O.save(); if (!s || !s.friend || document.hidden) return; var t = Date.now(), z = fresh(s, O.day()), key = O.id(); if (key !== KEY) { KEY = key; R = {}; }
    listen(state === 'on' && !off('noshi')); look(z, t, K);
    if (hear) { var k = read(); if (k) count(z, k, 1); run(R, k, 1, K); }
    // 休憩の途中で開き直していたら、遊び始めた所で、残りから出す（区切りを待たない。物語の話や問題の窓が出ていたら、その上に出す）
    var T = root.Tsuzuki, from = !!T && T.has('me'); if (from && off('nome')) { T.del('me'); from = false; } if (from && !(O.play ? O.play() : O.ready(true))) return;
    var what = from || !off('nome') && eyeDue(z, K) ? 'eye' : hear ? due(z, R, now, t, K) : ''; if (!what) return;
    if (!from && !O.ready(what === 'eye' && z.eu >= (K.eye + K.wait) * 60 + (z.el || 0))) return;   // wait 分すぎても区切りが来ない時は、家やダンジョンで手が止まった所でもよい
    busy = true; var un = O.stop(); try {
      if (what === 'eye') await rest(from); else { var ok = await notice(); shown(z, Date.now(), ok); R = {}; } z.ea = Date.now();
    } catch (e) { console.error(e); } finally { document.querySelectorAll('.kr,.kre').forEach(function (x) { x.remove(); }); un(); busy = false; O.put(); }
  }
  // o＝{ K: rules.json の karada, save(): 今の記録, id(), day(), put(): 保存, ready(急ぎか): 出してよいか, play(): 遊び始めているか（続きを出してよいか。省くと ready(true)）, stop(): 止めて、元へ戻す関数を返す, small(), pal(), voice(), say(文), hush(), sound(音) }
  X.start = function (o) {
    O = o; K = o.K; document.head.appendChild(el('<style>' + css + '</style>')); silent(); setInterval(step, 1000);
    // Safari を閉じた後など、許可が切れている時：「あそぶ」などを押した時に聞く（はじめの1回は、neka.js が説明してから）
    root.addEventListener('click', function (e) { if (e.isTrusted && state === 'ask' && e.target.closest && e.target.closest('#go,.nms [data-n]') && O.save() && !off('noshi') && (O.save().karada || {}).told) request(); }, true);
  };
  X.state = function () { return state; }; X.look = silent; X.ask = X.request = function () { if (state === 'ask') return request().then(function (v) { var s = O && O.save(); if (s && v === 'on') { fresh(s, O.day()).told = 1; O.put(); } return v; }); return Promise.resolve(state); }; X.info = function () { return { now: now, pose: P, run: R, state: state, busy: busy, asking: asking }; };
})(typeof window === 'undefined' ? globalThis : window);
