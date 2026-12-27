// 姿勢と目の見守り（2026-12-27、本人依頼「子供が首を傾けて使っています。姿勢も目も悪くなるし、首も痛めちゃう」）
// ・iPad の傾き（deviceorientation）から「平らに置いている」「左右に傾いている」が続いたことに気づき、区切りのよい所で1回だけ知らせる。直ると仲間がよろこぶ。
// ・分かるのは iPad の傾きだけ。首の角度は分からない（iPad がまっすぐでも、首をかしげていることはある）。カメラは使わない。傾きの値は残さず、日ごとの秒数だけを記録に持つ。
// ・30分に1回、20秒、遠くを見る休憩（文部科学省・日本眼科医会の目安）。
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
  function due(z, r, k, now, K) { if (k !== 'flat' && k !== 'side' || r[k] < K[k + 'Sec'] || z.n >= K.max) return ''; return now - (z.at || 0) >= K.gap * 60000 * Math.pow(2, z.miss || 0) ? k : ''; }
  function shown(z, now, fixed) { z.n++; z.at = now; z.miss = fixed ? 0 : (z.miss || 0) + 1; }
  // 目：画面を見ていた秒数。away 分より長く離れたら、休んだとみなして0から
  function look(z, now, K) { var g = now - (z.ea || 0); if (g < 0 || g >= K.away * 60000) { z.eu = 0; z.el = 0; } else z.eu = (z.eu || 0) + Math.min(g, 3000) / 1000; z.ea = now; return z.eu; }
  function eyeDue(z, K) { return (z.eu || 0) >= K.eye * 60 + (z.el || 0); }
  function rested(z, now) { z.eu = 0; z.el = 0; z.ea = now; count(z, 'eye', 1); }
  function later(z, K) { z.el = (z.eu || 0) - K.eye * 60 + K.later * 60; z.ep = 1; }
  var X = { up: up, pose: pose, judge: judge, fresh: fresh, count: count, run: run, due: due, shown: shown, look: look, eyeDue: eyeDue, rested: rested, later: later };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Shisei = X;

  // ---- ここから画面 ----
  var O = null, K = null, U = null, at = 0, R = {}, now = '', P = null, busy = false, hear = false, state = 'none', KEY = '';   // state：none 傾きを測れない端末／ask まだ許可が無い／on 測れる／no 断られた
  var css = '.kr{z-index:90}.kr .panel{max-width:560px;text-align:center}.kr h2{margin:2px 0 6px;font-size:28px;line-height:1.35}.kr p{margin:4px 0 10px;font-size:20px;line-height:1.55}.krs{display:flex;align-items:flex-end;justify-content:center;gap:6px;margin:0 0 8px}.krs svg{width:min(62%,300px);height:auto;display:block}.krs img{width:min(32%,150px);max-height:26vh;object-fit:contain}.kr button{min-width:104px;min-height:56px}.krs img.fl{transform:scaleX(-1)}'
    + '.kre{z-index:90;background:#0d1330;color:#fff;align-items:center;flex-direction:column;justify-content:center;gap:14px;text-align:center;transition:background 1.2s}.kre .krx{max-width:640px;padding:0 12px;transition:opacity 1.2s}.kre h2{font-size:34px;margin:0 0 8px;line-height:1.35}.kre p{font-size:21px;line-height:1.7;margin:0}.kre img{height:min(26vh,190px);max-width:60vw;object-fit:contain}.kre img.fl{transform:scaleX(-1)}.krf{display:flex;align-items:flex-end;justify-content:center;gap:10px}.krf img{height:auto;width:min(22vw,130px)}.kre .krf svg{width:min(60vw,400px);height:auto}.krn{white-space:nowrap}.kre.dk{background:#05070f}.kre.dk .krx{opacity:.16}.kre.dn{background:#fff3c4;color:#2b2340}.kre button{min-height:52px}'
    + '@media(max-height:480px){.kr h2{font-size:22px}.kr p{font-size:17px;margin:2px 0 6px}.krs svg{width:min(40%,210px)}.krs img{max-height:32vh}.kre{gap:6px}.kre .krf svg{width:200px}.krf img{width:72px}.kre h2{font-size:26px;margin:0}.kre p{font-size:17px;line-height:1.5}.kre img{height:22vh}}@media(max-width:420px){.kr h2{font-size:24px}.kr p{font-size:18px}.kre h2{font-size:28px}}';
  function el(h) { var d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }
  function sleep(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function land() { var a = typeof root.orientation === 'number' ? root.orientation : root.screen && screen.orientation ? screen.orientation.angle : 0; return Math.abs(a) % 180 === 90; }
  function hearing(e) { if (e.beta == null || e.gamma == null) return; var u = up(e.beta, e.gamma), t = Date.now(), k = t - at > 1500 || !U ? 1 : 0.2; U = k === 1 ? u : U.map(function (v, i) { return v + (u[i] - v) * k; }); at = t; }
  function listen(v) { if (hear === v) return; hear = v; root[v ? 'addEventListener' : 'removeEventListener']('deviceorientation', hearing); if (!v) { U = null; now = ''; P = null; R = {}; } }
  function off(k) { var s = O.save(); return !s || !!s.opt[k]; }
  function read() { if (!U || Date.now() - at > 3000) { now = ''; P = null; return ''; } P = pose(U, land()); return now = judge(P, K); }

  // ---- 許可（iPad だけ）---- Safari は、許可を Safari を閉じるまで覚えている（WebKit の作り。端末には残らない）。だから、開き直した時は黙って確かめ、無い時だけ聞く
  function E() { return root.DeviceOrientationEvent; }
  function got(r) { state = r === 'granted' ? 'on' : 'no'; if (state === 'on') { var z = O.save() && O.save().karada; if (z) z.no = 0; } return state; }
  function silent() { var e = E(); if (!e) return; if (typeof e.requestPermission !== 'function') { state = 'on'; return; } state = 'ask'; try { e.requestPermission().then(got, function () {}); } catch (x) {} }
  // 必ず、指で押した時の中から呼ぶ
  function request() { var e = E(), s = O.save(), z = fresh(s, O.day()); z.asked = O.day(); try { return e.requestPermission().then(function (r) { if (got(r) === 'no') z.no = (z.no || 0) + 1; O.put(); return state; }, function () { return state; }); } catch (x) { return Promise.resolve(state); } }
  function mayAsk() { var s = O.save(), z = s && s.karada || {}; return state === 'ask' && !!s && !off('noshi') && z.asked !== O.day() && (z.no || 0) < K.no; }

  function pal(joy) { var a = O.pal(); return '<img class="' + (a.flip ? 'fl' : '') + '" src="' + (joy ? a.joy : a.idle) + '" alt="">'; }
  function say(t) { if (O.voice()) return O.say(t); return Promise.resolve(false); }
  // 横から見た絵（平ら）：線が iPad、緑が「よい角度」。前から見た絵（左右）：点線が「まっすぐ」。どちらも本物の傾きに合わせて動く
  var FLAT = '<svg viewBox="0 0 240 150" aria-hidden="true"><path d="M20 128 L167.4 80.1 A155 155 0 0 0 108.9 1 Z" fill="#bfe8b0"/><path d="M196 108 Q204 76 184 50 M174 62 L183 48 L197 58" fill="none" stroke="#2f9e44" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><rect x="8" y="128" width="224" height="12" rx="4" fill="#a9713d"/><g data-r="0" transform="rotate(0 20 124)"><rect x="20" y="116" width="150" height="12" rx="6" fill="#2b2340"/><rect x="30" y="114" width="130" height="5" rx="2" fill="#4db3ff"/></g></svg>';
  function side() {                                // 今の画面の向きに合わせて、縦長・横長を替える
    var L = root.innerWidth > root.innerHeight, x = L ? 47 : 64, y = L ? 39 : 22, w = L ? 146 : 112, h = L ? 112 : 146;
    return '<svg viewBox="0 0 240 190" aria-hidden="true"><g data-r="1" transform="rotate(0 120 95)"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="12" fill="#2b2340"/><rect x="' + (x + (L ? 11 : 9)) + '" y="' + (y + (L ? 9 : 11)) + '" width="' + (L ? 118 : 94) + '" height="' + (L ? 94 : 118) + '" rx="4" fill="#4db3ff"/><circle cx="' + (L ? 185 : 120) + '" cy="' + (L ? 95 : 160) + '" r="5" fill="#8b84a8"/></g><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="12" fill="none" stroke="#2f9e44" stroke-width="6" stroke-dasharray="12 9"/></svg>';
  }
  // 次に出る iPad の許可の画面の略図。どちらを押すかを、字が読めなくても分かるように光らせる
  var ALLOW = '<svg viewBox="0 0 240 170" aria-hidden="true"><rect x="10" y="14" width="220" height="142" rx="18" fill="#f1f1f4" stroke="#b9b9c4" stroke-width="3"/><rect x="42" y="36" width="156" height="9" rx="4" fill="#c4c4ce"/><rect x="62" y="54" width="116" height="9" rx="4" fill="#d6d6de"/><rect x="22" y="92" width="90" height="46" rx="12" fill="#dcdce3"/><rect x="42" y="111" width="50" height="8" rx="4" fill="#b4b4c0"/><rect x="128" y="92" width="90" height="46" rx="12" fill="#ffd84d" stroke="#ff8a1f" stroke-width="6"/><text x="173" y="124" font-size="26" font-weight="800" text-anchor="middle" fill="#2b2340">許可</text></svg>';
  function draw(o) { var g = o.querySelector('[data-r]'); if (!g || !P) return; g.setAttribute('transform', g.dataset.r === '1' ? 'rotate(' + Math.max(-80, Math.min(80, P.roll)).toFixed(1) + ' 120 95)' : 'rotate(' + -Math.max(0, Math.min(90, P.tilt)).toFixed(1) + ' 20 124)'); }

  // 姿勢の声かけ。直ると自分で閉じる。「あとで」でいつでも閉じられる。まちがい・減点・コインは無い
  function notice(k) {
    var sm = O.small(), F = k === 'flat', t = F ? 'iPadを ななめに 立てよう' : 'iPadを まっすぐに しよう', p = F ? (sm ? 'みどりの ところまで おこしてね' : '緑の所まで 起こすと、首が楽になるよ') : (sm ? 'てんてんに ぴったり あわせてね' : '点線に合わせて、頭も まっすぐにしてね');
    var o = el('<div class="ov mid kr novb"><div class="panel noruby" role="dialog"><h2>' + (sm ? t.replace('立てよう', 'たてよう') : t) + '</h2><div class="krs">' + pal(false) + (F ? FLAT : side()) + '</div><p>' + p + '</p><button class="krl">あとで</button></div></div>');
    if (!sm) o.querySelector('.panel').classList.remove('noruby');
    return new Promise(function (ok) {
      var since = 0, end = false, tm = setInterval(function () {
        if (!o.isConnected) return fin(false); if (end) return; read(); draw(o); if (now !== 'ok') { since = 0; return; } since = since || Date.now(); if (Date.now() - since < 900) return;
        end = true; o.querySelector('h2').textContent = 'できた！ ありがとう！'; o.querySelector('p').textContent = sm ? 'その かっこう、いいね！' : 'その持ち方、いいね！'; o.querySelector('.krs img').src = O.pal().joy; o.querySelector('.krl').style.visibility = 'hidden'; O.sound('friend'); say('できた！ ありがとう！'); setTimeout(function () { fin(true); }, 2000);
      }, 100);
      function fin(v) { clearInterval(tm); o.remove(); ok(v); }
      o.querySelector('.krl').addEventListener('click', function () { if (end) return; O.hush(); O.sound('tap'); fin(false); });
      document.body.appendChild(o); read(); draw(o); O.sound('get'); say(t.replace('iPad', 'アイパッド').replace('立てよう', 'たてよう') + '。');
    });
  }

  // 目の休憩。画面を見る理由を作らないため、始まったら暗くし、残りの秒は出さない。終わりは音と明るさで知らせる
  var FAR = '<svg viewBox="0 0 300 120" aria-hidden="true"><rect width="300" height="120" rx="14" fill="#7cc7f5"/><circle cx="246" cy="30" r="15" fill="#ffe14d"/><path d="M0 92 L62 40 L112 84 L160 34 L232 92 L300 62 V120 H0Z" fill="#4e8f5b"/><path d="M0 104 Q80 86 160 102 T300 98 V120 H0Z" fill="#79c267"/><path d="M4 4H296V116H4ZM150 4V116" fill="none" stroke="#fff" stroke-width="8"/></svg>';
  async function rest() {
    var sm = O.small(), z = fresh(O.save(), O.day()), may = !sm && !z.ep, o = el('<div class="ov kre novb' + (sm ? ' noruby' : '') + '"><div class="krx"><div class="krf">' + pal(false) + FAR + '</div><h2>' + (sm ? 'とおくを みよう' : '遠くを見よう') + '</h2><p>' + (sm ? 'まどの そとや、へやの いちばん とおい ところを みてね。<br>おとが なったら、もどって きてね。' : '窓の外や、部屋のいちばん<span class="krn">遠い所を見てね。</span><br>20秒で音が鳴って、画面が明るくなるよ。') + '</p></div>' + (may ? '<button class="krl">あと' + K.later + '分だけ</button>' : '') + '</div>'), put = false, b = o.querySelector('.krl'), skip, gone = new Promise(function (ok) { skip = ok; });
    document.body.appendChild(o); O.sound('get'); if (b) b.addEventListener('click', function () { if (o.classList.contains('dk')) return; put = true; O.hush(); O.sound('tap'); later(z, K); o.remove(); skip(); });
    await Promise.race([gone, Promise.all([say('めの きゅうけいだよ。まどの そとや、へやの いちばん とおい ところを、みてね。おとが なったら、もどって きてね。'), sleep(4500)]), sleep(14000)]);
    if (put || !o.isConnected) return put ? 'later' : ''; if (b) b.remove(); o.classList.add('dk'); var t0 = Date.now(), half = false;
    while (Date.now() - t0 < K.rest * 1000) { await sleep(200); if (!o.isConnected) return ''; if (!half && Date.now() - t0 > K.rest * 500) { half = true; say('あと はんぶん。とおくを みててね。'); } }
    o.classList.remove('dk'); o.classList.add('dn'); o.querySelector('.krx').innerHTML = pal(true) + '<h2>' + 'おかえり！' + '</h2><p>' + (sm ? 'めが やすまったね。' : '目が 休まったね。') + '</p>'; O.sound('friend'); rested(z, Date.now()); z.ep = 0; await Promise.all([say('おかえり！ つづきを やろう。'), sleep(1800)]); o.remove(); return 'done';
  }

  // はじめの1回だけ、何が出るかを先に伝える。押した時に、iPad の許可の画面が出る
  function first() {
    var sm = O.small(), o = el('<div class="ov mid kr novb"><div class="panel' + (sm ? ' noruby' : '') + '" role="dialog"><h2>' + (sm ? 'iPadの もちかたを みまもるよ' : 'iPadの持ち方を見守るよ') + '</h2><div class="krs">' + pal(true) + ALLOW + '</div><p>' + (sm ? 'つぎに でる がめんで、<b>「許可」</b>を おしてね' : '次に出る画面で、<b>「許可」</b>を押してね') + '</p><div class="row c"><button class="go krg">' + 'いいよ' + '</button><button class="krl">あとで</button></div></div></div>');
    return new Promise(function (ok) {
      var tm = setInterval(function () { if (!o.isConnected) fin(); }, 300); function fin() { clearInterval(tm); o.remove(); ok(); }
      o.querySelector('.krg').addEventListener('click', function () { O.hush(); O.sound('tap'); var z = fresh(O.save(), O.day()); z.told = 1; request(); fin(); });
      o.querySelector('.krl').addEventListener('click', function () { O.hush(); O.sound('tap'); var z = fresh(O.save(), O.day()); z.asked = O.day(); z.no = (z.no || 0) + 1; O.put(); fin(); });
      document.body.appendChild(o); say('アイパッドの もちかたを、みまもるよ。つぎに でる がめんで、きょか を おしてね。');
    });
  }

  async function step() {
    if (busy || !O) return; var s = O.save(); if (!s || !s.friend || document.hidden) return; var t = Date.now(), z = fresh(s, O.day()), key = O.id(); if (key !== KEY) { KEY = key; R = {}; }
    listen(state === 'on' && !off('noshi')); look(z, t, K);
    if (hear) { var k = read(); if (k) count(z, k, 1); run(R, k, 1, K); }
    var what = !off('nome') && eyeDue(z, K) ? 'eye' : hear ? due(z, R, now, t, K) : ''; if (!what && mayAsk() && !z.told) what = 'first'; if (!what) return;
    if (!O.ready(what === 'eye' && z.eu >= (K.eye + K.wait) * 60 + (z.el || 0))) return;   // wait 分すぎても区切りが来ない時は、家やダンジョンで手が止まった所でもよい
    busy = true; var un = O.stop(); try {
      if (what === 'eye') await rest(); else if (what === 'first') await first(); else { var ok = await notice(what); shown(z, Date.now(), ok); R = {}; } z.ea = Date.now();
    } catch (e) { console.error(e); } finally { document.querySelectorAll('.kr,.kre').forEach(function (x) { x.remove(); }); un(); busy = false; O.put(); }
  }
  // o＝{ K: rules.json の karada, save(): 今の記録, id(), day(), put(): 保存, ready(急ぎか): 出してよいか, stop(): 止めて、元へ戻す関数を返す, small(), pal(), voice(), say(文), hush(), sound(音) }
  X.start = function (o) {
    O = o; K = o.K; document.head.appendChild(el('<style>' + css + '</style>')); silent(); setInterval(step, 1000);
    // Safari を閉じた後など、許可が切れている時：「あそぶ」などを押した時に、1日1回だけ聞く（説明は、はじめの1回だけ）
    root.addEventListener('click', function (e) { if (e.isTrusted && e.target.closest && e.target.closest('#go,.chm [data-p],.nms [data-n]') && O.save() && (O.save().karada || {}).told && mayAsk()) request(); }, true);
  };
  X.state = function () { return state; }; X.request = function () { if (state === 'ask') return request(); return Promise.resolve(state); }; X.info = function () { return { now: now, pose: P, run: R, state: state, busy: busy }; };
})(typeof window === 'undefined' ? globalThis : window);
