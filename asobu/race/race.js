// レースの画面・操作・音をまとめる部品。使い方は README.md。
//   Race.open({ who: 'boy' または 'girl_<服>_<髪>', quiz: function () { return { q, a, c } }, onAnswer: function (問題, 1回目で合ったか, { again }) {}, onResult: function (結果) { return 'ごほうびの ことば'; } }).then(function (結果の一覧) {})
// 保存はしない。あそぶページの Sound・Bgm・Pad があれば使い、無ければ音なし・自分の入力だけで動く
(function (root) {
  'use strict';
  var BASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, ''), VER = (document.currentScript && (document.currentScript.src.match(/\?.*$/) || [''])[0]) || '';
  var COURSES = [['shima', 'みどりの しま'], ['yuki', 'よるの ゆきやま']], LEVELS = ['やさしい', 'ふつう', 'むずかしい'];
  var NAME = { unicorn: 'ユニコーン', phoenix: 'フェニックス', ghost: 'フワフワン', grass: 'ハッパッパ', ice: 'カチコチン', metal: 'ガッチン', water: 'ジャブジャブン', boy: 'おとこのこ', girl: 'おんなのこ' };
  var ITEM = { rocket: 'ロケット', boulder: 'ゴロゴロブロック', toy: 'つみき', shield: 'バリア' };
  var SVG = { pause: '<svg viewBox="0 0 24 24" fill="#2b2340"><rect x="4" y="3" width="6" height="18" rx="1.5"/><rect x="14" y="3" width="6" height="18" rx="1.5"/></svg>', star: '<svg viewBox="0 0 24 24" fill="#ffd84a"><path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 18l-6.3 3.5L7 14.3 1.8 9.3l7.1-.9z"/></svg>', left: '<svg viewBox="0 0 24 24"><path d="M17 3v18L4 12z"/></svg>', right: '<svg viewBox="0 0 24 24"><path d="M7 3v18l13-9z"/></svg>' };
  // 曲は自作。さいごの1周は 速くする
  var BARS = 'C: c5 - e5 g5 - e5 g5 c6|G: b5 - g5 - d5 - g5 b5|Am: a5 - c6 a5 e5 - a5 c6|F: c6 - a5 - f5 - a5 -|C: g5 . g5 e5 c5 - e5 g5|G: d5 - g5 b5 d6 - b5 g5|F: a5 - f5 a5 c6 - a5 f5|G: g5 - - - b5 - d6 -|F: c6 - a5 f5 a5 - c6 -|G: b5 - g5 d5 g5 - b5 -|Em: g5 - b5 g5 e5 - g5 b5|Am: c6 - b5 a5 e5 - - .|F: f5 a5 c6 a5 f5 a5 c6 -|G: g5 b5 d6 b5 g5 b5 d6 -|C: c6 - g5 - e5 - g5 -|G: b5 - a5 - g5 - d5 -';
  function songs() { var B = root.Bgm; if (B && B.SONG && !B.SONG.race) { B.SONG.race = { bpm: 160, style: 'drive', drum: 'rock', bars: BARS }; B.SONG.race2 = { bpm: 180, style: 'drive', drum: 'rock', bars: BARS }; } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  // 問題を、答えの入った1つの式にする
  function full(q) { if (/□/.test(q.q)) return q.q.replace('□', q.a).replace(/\s*□は？$/, ''); if (/いくつ/.test(q.q)) return q.q.replace('いくつ', ' ' + q.a + ' ').replace(/？$/, '').replace(/\s+/g, ' '); if (/\s*は？$/.test(q.q)) return q.q.replace(/\s*は？$/, ' ＝ ' + q.a); return q.q + ' → ' + q.a; }
  function script(u, has) { return has() ? Promise.resolve() : new Promise(function (ok, ng) { var s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = function () { s.remove(); ng(new Error('読めない: ' + u)); }; document.head.appendChild(s); }); }
  function css() { if (document.getElementById('rc-css')) return Promise.resolve(); return new Promise(function (ok, ng) { var l = document.createElement('link'); l.id = 'rc-css'; l.rel = 'stylesheet'; l.href = BASE + 'race.css' + VER; l.onload = ok; l.onerror = function () { l.remove(); ng(new Error('race.css が読めない')); }; document.head.appendChild(l); }); }
  function parts() { return Promise.all([css(), script(BASE + 'core.js' + VER, function () { return root.RaceCore; }), script(BASE + 'view.js' + VER, function () { return root.RaceView; }), script(BASE + '../../game/gm3d_lib.js', function () { return root.GM_THREE; })]); }

  function open(opt) {
    opt = opt || {}; var S = { course: opt.course || 'shima', level: opt.level == null ? 0 : opt.level, assist: opt.assist !== false, who: opt.who || 'boy' }, done = [], maps = {}, dead = false, view = null, g = null, mode = 'menu', last = 0, acc = 0, raf = 0, gen = 0, timers = [];
    var el = document.createElement('div'); el.className = 'rc'; el.innerHTML = '<canvas></canvas><div class="rc-load">よみこみちゅう…</div>'; document.body.appendChild(el);
    var $ = function (q) { return el.querySelector(q); }, SND = root.Sound, BGM = root.Bgm, song0 = BGM && BGM.want ? BGM.want() : null, field0 = root.Pad ? root.Pad.field : null, finish;
    function snd(k) { if (SND) SND.play(k); } function bgm(n) { if (BGM) BGM.play(n); }
    function later(f, ms) { var id = setTimeout(f, ms); timers.push(id); return id; } function clear() { timers.forEach(clearTimeout); timers = []; }

    // ---- エンジンと効果の音（部品の Sound と同じ音の口を使う） ----
    var eng = null, bell = 0;
    function engine(on) { var G = SND && SND.on && SND.ctx && SND.ctx(); if (eng) { try { eng.g.gain.setTargetAtTime(0, eng.G.currentTime, 0.05); eng.o.stop(eng.G.currentTime + 0.3); eng.p.stop(eng.G.currentTime + 0.3); } catch (e) {} eng = null; } if (!on || !G || G.state !== 'running') return; var o = G.createOscillator(), p = G.createOscillator(), f = G.createBiquadFilter(), n = G.createGain(); o.type = 'sawtooth'; p.type = 'square'; f.type = 'lowpass'; f.frequency.value = 420; n.gain.value = 0; o.connect(f); p.connect(f); f.connect(n); n.connect(G.destination); o.start(); p.start(); eng = { G: G, o: o, p: p, f: f, g: n }; }
    function hum(k) { if (!eng) return; var t = eng.G.currentTime, h = 46 + k.v * 3.1 + (k.boost > 0 ? 26 : 0); eng.o.frequency.setTargetAtTime(h, t, 0.06); eng.p.frequency.setTargetAtTime(h * 0.502, t, 0.06); eng.f.frequency.setTargetAtTime(300 + k.v * 14, t, 0.1); eng.g.gain.setTargetAtTime(0.028, t, 0.1); }
    function beep(f, d, v, f2) { var G = SND && SND.on && SND.ctx && SND.ctx(); if (!G || G.state !== 'running') return; var o = G.createOscillator(), n = G.createGain(), t = G.currentTime; o.type = 'square'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); n.gain.setValueAtTime(v || 0.07, t); n.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(n); n.connect(G.destination); o.start(t); o.stop(t + d + 0.02); }

    // ---- 入力：画面のスティックとボタン、キーボード、本物のコントローラー ----
    var I = { x: 0, brake: false, b: false, a: false }, KEY = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowDown: 'd', s: 'd', ArrowUp: 'u', w: 'u', ' ': 'A', Enter: 'A', z: 'A', x: 'B', Shift: 'B', Escape: 'P', p: 'P' }, key = {}, stick = 0, stickBrake = false, touchB = false, gp = {}, gx = 0;
    function onKey(e) {
      var k = KEY[e.key] || KEY[(e.key || '').toLowerCase()]; if (!k) return; e.preventDefault(); e.stopPropagation(); var on = e.type === 'keydown'; if (on && e.repeat) return; key[k] = on; if (on) pressed(k); if (on) SND && SND.unlock();
    }
    function pressed(k) {                                                        // レース中はそのまま使い、選ぶ画面では わくを動かす
      if (k === 'P') return pause(); var o = $('.rc-ov'); if (!o) { if (k === 'A') I.a = true; return; }
      var l = [].slice.call(o.querySelectorAll('button')), c = o.querySelector('.rc-cur'); if (!c) { c = o.querySelector('.go') || l[0]; if (c) c.classList.add('rc-cur'); if (k !== 'A') return; }
      if (k === 'A') return c && c.click(); if (k === 'B') { var b = o.querySelector('[data-back]'); return b && b.click(); }
      var R = c.getBoundingClientRect(), best = null, bd = 1e9; l.forEach(function (b) { if (b === c) return; var q = b.getBoundingClientRect(), dx = q.left + q.width / 2 - R.left - R.width / 2, dy = q.top + q.height / 2 - R.top - R.height / 2, a = k === 'l' ? -dx : k === 'r' ? dx : k === 'd' ? dy : -dy, s = k === 'l' || k === 'r' ? Math.abs(dy) : Math.abs(dx); if (a < 6) return; if (a + s * 2.5 < bd) { bd = a + s * 2.5; best = b; } });
      if (best) { c.classList.remove('rc-cur'); best.classList.add('rc-cur'); best.scrollIntoView({ block: 'nearest' }); }
    }
    // Pad（あそぶページの部品）がある間は、ボタンの読み取りを そちらに任せず、ここで読む
    function pad() {
      var l = navigator.getGamepads ? [].filter.call(navigator.getGamepads(), function (q) { return q && q.connected; }) : [], n = {}, p = l.filter(function (q) { return q.buttons.some(function (b) { return b.pressed; }) || Math.abs(q.axes[0] || 0) > 0.3; })[0] || l[0]; if (!p) { gx = 0; gp = {}; return; }
      var v = function (i) { return !!(p.buttons[i] && p.buttons[i].pressed); }, x = p.axes[0] || 0, y = p.axes[1] || 0, m = root.Pad && root.Pad.map && root.Pad.map[p.id], a = m == null ? 0 : m;
      n.A = v(a); n.B = v(1 - a) || v(5) || v(7) || v(4) || v(6); n.l = v(14) || x < -0.5; n.r = v(15) || x > 0.5; n.u = v(12) || y < -0.6; n.d = v(13) || y > 0.6; n.P = v(9) || v(8); gx = v(14) ? -1 : v(15) ? 1 : Math.abs(x) > 0.16 ? x : 0;
      Object.keys(n).forEach(function (k) { if (n[k] && !gp[k]) { el.classList.add('rc-gp'); pressed(k); } }); gp = n;
    }
    function input() { var x = (key.r ? 1 : 0) - (key.l ? 1 : 0) || gx || stick, r = { steer: x, brake: !!(key.d || (gp.d && !gx) || stickBrake), drift: !!(key.B || gp.B || touchB), item: I.a }; I.a = false; return r; }
    function release() { key = {}; stick = 0; stickBrake = false; touchB = false; I.a = false; var k = $('.rc-knob'), s = $('.rc-stick'), r = $('.rc-ring'); if (k) k.style.transform = ''; if (s) s.classList.remove('on'); if (r) r.style.transform = ''; }
    function touch() {
      var s = $('.rc-stick'), k = $('.rc-knob'), r = $('.rc-ring'), id = null, ox = 0, oy = 0;
      s.addEventListener('pointerdown', function (e) { e.preventDefault(); el.classList.remove('rc-gp'); if (id != null) return; id = e.pointerId; try { s.setPointerCapture(id); } catch (x) {} var q = r.getBoundingClientRect(), cx = q.left + q.width / 2, cy = q.top + q.height / 2; if (Math.hypot(e.clientX - cx, e.clientY - cy) < q.width * 0.62) { ox = cx; oy = cy; } else { ox = e.clientX; oy = e.clientY; r.style.transform = 'translate(' + (ox - cx) + 'px,' + (oy - cy) + 'px)'; } s.classList.add('on'); move(e); });   // 輪の外をさわったら、輪がそこへ来る
      function move(e) { if (e.pointerId !== id) return; var m = r.offsetWidth * 0.36, dx = Math.max(-1, Math.min(1, (e.clientX - ox) / m)), dy = Math.max(-1, Math.min(1, (e.clientY - oy) / m)); stick = Math.abs(dx) < 0.12 ? 0 : dx; stickBrake = dy > 0.75 && Math.abs(dx) < 0.5; k.style.transform = 'translate(' + dx * m + 'px,' + dy * m * 0.8 + 'px)'; }
      s.addEventListener('pointermove', move); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { s.addEventListener(n, function (e) { if (e.pointerId !== id) return; id = null; stick = 0; stickBrake = false; k.style.transform = ''; r.style.transform = ''; s.classList.remove('on'); }); });
      var a = $('.rc-a'), b = $('.rc-b'); a.addEventListener('pointerdown', function (e) { e.preventDefault(); el.classList.remove('rc-gp'); SND && SND.unlock(); I.a = true; });
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); el.classList.remove('rc-gp'); touchB = true; try { b.setPointerCapture(e.pointerId); } catch (x) {} }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { b.addEventListener(n, function () { touchB = false; }); });
      $('.rc-ps').addEventListener('click', pause);
    }

    // ---- 選ぶ画面 ----
    function ov(html, cls) { off(); var o = document.createElement('div'); o.className = 'rc-ov ' + (cls || ''); o.innerHTML = html; el.appendChild(o); o.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { SND && SND.unlock(); snd('tap'); } }); if (root.Pad) root.Pad.field = null; return o; }
    function off() { var o = $('.rc-ov'); if (o) o.remove(); }
    function row(n, k, l, v) { return '<div class="rc-row"><span>' + n + '</span><div>' + l.map(function (x) { return '<button data-' + k + '="' + x[0] + '" class="' + (String(x[0]) === String(v) ? 'on' : '') + '" aria-pressed="' + (String(x[0]) === String(v)) + '">' + x[1] + '</button>'; }).join('') + '</div></div>'; }
    function menu() {
      mode = 'menu'; engine(false); bgm('town'); hud(false); prepare();
      var o = ov('<div class="rc-tt rc-out"><span>ブロック</span> <span>カート</span></div><div class="rc-pn">' + (opt.pick ? opt.pick.map(function (p) { return row(p.n, 'p-' + p.k, p.list, p.get()); }).join('') : '') + row('コース', 'c', COURSES, S.course) + row('あいて', 'v', LEVELS.map(function (n, i) { return [i, n]; }), S.level) + row('ハンドル', 'h', [[1, 'おたすけ'], [0, 'じぶんで']], S.assist ? 1 : 0) + '<p class="rc-hint">もんだいが でたら、こたえの もんを くぐろう。<br>せいかいで スピード アップ！</p><div class="rc-c">' + (opt.solo ? '' : '<button data-back>もどる</button>') + '<button class="go" data-go>スタート</button></div></div>', 'pick');
      o.addEventListener('click', function (e) {
        var b = e.target.closest('button'), d = b && b.dataset, p; if (!b) return;
        if (d.go != null) return start(); if (d.back != null) return close();
        if (d.c) S.course = d.c; else if (d.v) S.level = +d.v; else if (d.h) S.assist = d.h === '1'; else (opt.pick || []).forEach(function (q) { if (b.hasAttribute('data-p-' + q.k)) { p = q.set(b.getAttribute('data-p-' + q.k)); if (p) S.who = p; } });
        [].forEach.call(b.parentNode.children, function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); if (d.c || p) prepare();
      });
    }
    function cast() { var l = ['unicorn', 'phoenix', 'ghost', 'grass', 'ice', 'metal', 'water'], i, j, x; for (i = l.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); x = l[i]; l[i] = l[j]; l[j] = x; } return [S.who].concat(l.slice(0, 5)); }
    function quiz() { var q = null; try { q = opt.quiz && opt.quiz(); } catch (e) {} return q && q.c && q.c.length >= 2 ? q : null; }
    var ready = null, seen = '';
    // コースとキャラを読む。前と同じ物は読み直さない
    function prepare() {
      var my = ++gen, k = S.course, ids = cast(); wait(true);
      ready = (maps[k] ? Promise.resolve(maps[k]) : fetch(BASE + 'm/' + k + '.json' + VER).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })).then(function (J) { maps[k] = J; if (my !== gen) return; return (seen === k ? Promise.resolve() : view.course(k, J).then(function () { seen = k; })).then(function () { if (my === gen) return view.racers(ids); }).then(function () { if (my !== gen || dead) return; view.reset(); g = root.RaceCore.make({ course: J, racers: ids, level: S.level, assist: S.assist, quiz: quiz }); drawMap(); wait(false); }); });
      ready.catch(function () { if (my !== gen || dead) return; seen = ''; wait(false); var o = ov('<div class="rc-pn"><h2>よみこめなかったよ</h2><p class="rc-hint">インターネットを たしかめてね。</p><div class="rc-c"><button data-back>やめる</button><button class="go">もういちど</button></div></div>', 'mid'); o.querySelector('.go').onclick = menu; o.querySelector('[data-back]').onclick = close; });
      return ready;
    }
    function wait(on) { var w = $('.rc-load'); if (on && !w) { w = document.createElement('div'); w.className = 'rc-load'; w.textContent = 'よみこみちゅう…'; el.insertBefore(w, $('.rc-hud')); w.style.background = 'rgba(40,90,150,.55)'; } else if (!on && w) w.remove(); }

    // ---- レース ----
    function hud(on) {
      var h = $('.rc-hud'); if (h) h.remove(); if (!on) return; h = document.createElement('div'); h.className = 'rc-hud'; var pics = Object.keys(ITEM).map(function (k) { return '<img data-i="' + k + '" alt="' + ITEM[k] + '" src="' + BASE + 'm/icon_' + k + '.webp' + VER + '">'; }).join('');   // 絵は先に全部読んでおく
      h.innerHTML = '<div class="rc-rank rc-out"></div><div class="rc-info"><span class="rc-lap"></span><span class="rc-star">' + SVG.star + '<b>0</b></span></div><canvas class="rc-map" width="264" height="264"></canvas><button class="rc-ps" aria-label="とめる">' + SVG.pause + '</button><div class="rc-q off"><b></b><div><i></i><i></i><i></i></div></div><div class="rc-msg rc-out" role="status"></div><div class="rc-warn rc-out"></div><div class="rc-touch"><div class="rc-stick"><div class="rc-ring">' + SVG.left + SVG.right + '<div class="rc-knob"></div></div></div><button class="rc-b"><strong>B</strong><em>ドリフト</em></button><button class="rc-a">' + pics + '<strong>A</strong><em>アイテム</em></button></div><div class="rc-item">' + pics + '</div>';
      var o = $('.rc-ov'); el.insertBefore(h, o); touch(); mx = $('.rc-map').getContext('2d'); hudOld = {};
    }
    var mx = null, mp = null, hudOld = {};
    function drawMap() { var P = maps[S.course].p, a = 1e9, b = -1e9, c = 1e9, d = -1e9; P.forEach(function (p) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[2]); d = Math.max(d, p[2]); }); var s = 226 / Math.max(b - a, d - c); mp = { s: s, x: 132 - (a + b) / 2 * s, y: 132 - (c + d) / 2 * s }; }
    function minimap() {
      if (!mx) return; var P = maps[S.course].p; mx.clearRect(0, 0, 264, 264); mx.lineJoin = 'round'; mx.beginPath(); P.forEach(function (p, i) { mx[i ? 'lineTo' : 'moveTo'](p[0] * mp.s + mp.x, p[2] * mp.s + mp.y); }); mx.closePath(); mx.strokeStyle = 'rgba(43,35,64,.85)'; mx.lineWidth = 24; mx.stroke(); mx.strokeStyle = '#fff8e6'; mx.lineWidth = 13; mx.stroke();
      g.gates.forEach(function (G) { var q = g.T.at(G.s); mx.fillStyle = '#7a52c4'; mx.fillRect(q.x * mp.s + mp.x - 7, q.z * mp.s + mp.y - 7, 14, 14); });
      g.karts.slice().reverse().forEach(function (k) { mx.beginPath(); mx.arc(k.x * mp.s + mp.x, k.z * mp.s + mp.y, k.me ? 13 : 9, 0, 7); mx.fillStyle = root.RaceView.paint(k.id); mx.fill(); mx.lineWidth = k.me ? 5 : 3; mx.strokeStyle = k.me ? '#fff' : '#2b2340'; mx.stroke(); });
    }
    function msg(t, cls, sec) { var m = $('.rc-msg'); if (!m) return; m.className = 'rc-msg rc-out ' + (cls || ''); m.style.setProperty('--d', (sec || 1.6) + 's'); m.innerHTML = t; void m.offsetWidth; m.classList.add('show'); }
    function set(k, v, f) { if (hudOld[k] !== v) { hudOld[k] = v; f(v); } }
    function draw() {                                                           // 変わった所だけ書き直す
      var k = g.me, G = g.gates.filter(function (x) { return x.q; })[0]; set('rank', k.rank, function (v) { var r = $('.rc-rank'); r.innerHTML = v + '<small>い</small>'; r.className = 'rc-rank rc-out r' + v; void r.offsetWidth; r.classList.add('pop'); });
      set('lap', g.lap(), function (v) { $('.rc-lap').textContent = v === g.laps ? 'さいごの しゅう' : v + 'しゅうめ'; }); set('star', k.stars, function (v) { $('.rc-star b').textContent = v; });
      set('q', G ? G.q : null, function (Q) { var q = $('.rc-q'); q.classList.toggle('off', !Q); if (Q) { q.querySelector('b').textContent = Q.q.q; [].forEach.call(q.querySelectorAll('i'), function (i, n) { i.textContent = Q.c[n] || ''; }); } }); if (G) set('lane', Math.max(0, Math.min(2, Math.round(k.o / root.RaceCore.R.lanes) + 1)), function (v) { [].forEach.call($('.rc-q').querySelectorAll('i'), function (i, n) { i.classList.toggle('at', n === v); }); });
      var it = k.item ? k.roll > 0 ? root.RaceCore.ITEMS[Math.floor(k.roll * 12) % 4] : k.item : ''; set('item', it, function (v) { [].forEach.call(el.querySelectorAll('[data-i]'), function (m) { m.classList.toggle('see', m.dataset.i === v); }); }); set('has', !!k.item + '' + (k.roll > 0), function () { $('.rc-a').classList.toggle('has', !!k.item); $('.rc-a').classList.toggle('roll', k.roll > 0); });
      set('drift', k.drift ? k.lv + 1 : touchB ? 0.5 : 0, function (v) { $('.rc-b').className = 'rc-b' + (v === 0.5 || v === 1 ? ' hold' : v === 2 ? ' l1' : v === 3 ? ' l2' : ''); });
      if (!V2) minimap(); V2 = (V2 + 1) % 3;
    }
    var V2 = 0, dash = 0;
    function start() {
      var my = gen; (ready || prepare()).then(function () { if (my !== gen || dead) return; off(); clear(); release(); bgm(null); g = root.RaceCore.make({ course: maps[S.course], racers: g.karts.map(function (k) { return k.id; }), level: S.level, assist: S.assist, quiz: quiz }); view.reset(); g.gates.forEach(function (G) { view.ask(G.k, G.q && G.q.c); }); hud(true); mode = 'count'; if (root.Pad) root.Pad.field = FIELD; events(); draw(); minimap(); engine(true); dash = 0; count(3); }, function () {});
    }
    var cd = 0, cn = 0;
    function count(n) { cn = n; cd = 0.95; msg(n, 'cnt', 0.95); beep(392, 0.16); }
    function counting(dt) { cd -= dt; if (cd > 0) return; if (cn > 1) return count(cn - 1); mode = 'race'; g.go(dash); msg('スタート！', 'ok', 1.1); beep(784, 0.45); bgm('race'); }
    var FIELD = { dir: function () {}, a: function () {}, b: function () {}, x: function () {}, y: function () {}, plus: function () {} };   // Pad が、レース中に ほかの画面を動かさないようにする
    function events() {
      g.events.forEach(function (e) {
        var me = g.me; if (e.t === 'ask') view.ask(e.gate, e.c);
        else if (e.t === 'answer') { view.mark(e.gate, e.q.c, e.q.a); if (e.ok) { msg('せいかい！<small>' + esc(full(e.q)) + '</small>', 'ok', 1.8); snd('friend'); view.burst(me.x, me.y + 1, me.z, ['#ffd84a', '#fff8ea', '#ff8a1f'], 24, 6); } else { msg('<small>こたえは</small>' + esc(full(e.q)), 'ng', 2.6); snd('put'); } if (opt.onAnswer) try { opt.onAnswer(e.q, e.ok && !e.again, { again: e.again, ok: e.ok, pick: e.pick }); } catch (x) {} }
        else if (e.t === 'boost') { if (/drift|pad|start/.test(e.why)) snd('dodge'); }
        else if (e.t === 'star') beep(880 + e.n * 30, 0.1, 0.05, 1320 + e.n * 40); else if (e.t === 'box') { if (e.k === 0) snd('get'); var q = g.T.pos(e.s, e.o); view.burst(q.x, q.y, q.z, ['#48c6e8', '#ff6fa5', '#fff8ea'], 10, 5); }
        else if (e.t === 'item') snd('heal'); else if (e.t === 'use' && e.k === 0) { snd(e.item === 'shield' ? 'guard' : e.item === 'rocket' ? 'dodge' : 'hit'); }
        else if (e.t === 'hit') { var h = g.karts[e.k]; if (e.k === 0) { snd('big'); view.shake(0.5); } else if (e.by === 0) { snd('hit'); msg('<small>あたった！</small>', 'ok', 0.9); } view.burst(h.x, h.y, h.z, ['#ffd84a', '#ffffff', '#ff6f61'], 14, 5); }
        else if (e.t === 'block') { if (e.k === 0) { snd('guard'); msg('<small>まもった！</small>', 'ok', 0.9); } } else if (e.t === 'break') { var w = g.T.pos(e.s, e.o); view.burst(w.x, w.y, w.z, e.item === 'toy' ? ['#e8483f', '#2f86e8', '#ffc62e'] : ['#8e8698', '#a79fb2'], 12, 5); }
        else if (e.t === 'charge') beep(e.lv > 1 ? 990 : 660, 0.09, 0.045); else if (e.t === 'jump') snd('dodge'); else if (e.t === 'land') snd('put'); else if (e.t === 'wall') snd('put'); else if (e.t === 'bump') { if (g.time - bell > 1) { bell = g.time; snd('put'); } }
        else if (e.t === 'lap') { var lastLap = e.lap === g.laps; msg(lastLap ? 'さいごの 1しゅう！' : e.lap + 'しゅうめ', 'ok', 1.5); snd('win'); if (lastLap) bgm('race2'); }
        else if (e.t === 'goal' && e.k === 0) goal();
      }); g.events.length = 0;
    }
    function goal() { mode = 'goal'; release(); engine(false); bgm(null); snd('friend'); view.confetti(g.me); msg('ゴール！', 'ok top', 2.2); $('.rc-touch').style.display = 'none'; $('.rc-q').classList.add('off'); later(function () { bgm('win'); }, 900); later(result, 2600); }
    function result() {
      var r = g.result(), gift = null, miss = {}, l; r.course = S.course; r.level = S.level; done.push(r); if (opt.onResult) try { gift = opt.onResult(r); } catch (e) {} hud(false); r.log.forEach(function (x) { if (!x.ok) miss[x.q.q] = x.q; }); l = Object.keys(miss).map(function (k) { return '<li>' + esc(full(miss[k])) + '</li>'; });
      var o = ov('<div class="rc-pn"><h2>' + (r.rank === 1 ? '1い！ やったね！' : r.rank <= 3 ? r.rank + 'い！ すごい！' : r.rank + 'い。ゴール できたね！') + '</h2><div class="rc-res"><ol>' + r.order.map(function (id, i) { var me = id === S.who; return '<li class="' + (me ? 'me' : '') + '"><b>' + (i + 1) + 'い</b><i style="background:' + root.RaceView.paint(id) + '"></i>' + (me ? 'あなた' : NAME[id]) + '</li>'; }).join('') + '</ol><div class="rc-st"><p>せいかい</p><strong>' + r.right + ' もん</strong><p>' + r.total + 'もんの うち</p>' + (gift ? '<p>' + esc(gift) + '</p>' : '') + '<p>タイム ' + Math.floor(r.time / 60) + 'ふん ' + Math.floor(r.time % 60) + 'びょう</p>' + (l.length ? '<p class="rc-re">もういちど みてみよう</p><ul>' + l.join('') + '</ul>' : '') + '</div></div><div class="rc-c"><button data-back>' + (opt.solo ? 'えらびなおす' : 'おわる') + '</button><button class="go">もう1かい</button></div></div>');
      o.querySelector('.go').onclick = menu; o.querySelector('[data-back]').onclick = opt.solo ? menu : close;
    }
    function pause() {
      if (mode === 'pause') return resume(); if (mode !== 'race' && mode !== 'count') return; var was = mode; mode = 'pause'; release(); engine(false); if (BGM) BGM.hush(true);
      var o = ov('<div class="rc-pn"><h2>ちょっと きゅうけい</h2><p class="rc-hint">ひだりの まるで まがる。A で アイテム。<br>B を おしながら まがって、はなすと ダッシュ！</p><div class="rc-c"><button data-quit>やめる</button><button data-re>さいしょから</button><button class="go" data-back>つづける</button></div></div>', 'mid');
      resume = function () { off(); mode = was; engine(true); if (BGM) BGM.hush(false); if (root.Pad) root.Pad.field = FIELD; last = 0; }; o.querySelector('.go').onclick = resume;
      o.querySelector('[data-re]').onclick = function () { if (BGM) BGM.hush(false); start(); }; o.querySelector('[data-quit]').onclick = function () { if (BGM) BGM.hush(false); menu(); };
    }
    var resume = function () {};
    function frame(ms) {
      if (dead) return; raf = requestAnimationFrame(frame); pad(); var dt = last ? Math.min(0.1, (ms - last) / 1000) : 0; if (last) view.pace(ms - last); last = ms; tick(dt);
    }
    function tick(dt) {
      if (!g || !view.ok || mode === 'pause') return; if (mode === 'count') { if ((I.a || key.A || gp.A || touchB) && cn === 1) dash = 1; I.a = false; counting(dt); if (view) view.draw(g, dt, 'race'); return; }
      if (mode === 'race' || mode === 'goal') { acc += dt; var inp = mode === 'race' ? input() : {}; while (acc >= 1 / 60) { acc -= 1 / 60; g.step(1 / 60, inp); inp.item = false; events(); } if (mode === 'race') { hum(g.me); draw(); } }
      view.draw(g, dt, mode === 'menu' ? 'menu' : mode === 'goal' ? 'goal' : 'race');
    }
    function size() { view.size(el.clientWidth, el.clientHeight); } function hidden() { if (document.hidden) pause(); }
    function close() {
      if (dead) return; dead = true; gen++; clear(); engine(false); cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKey, true); window.removeEventListener('resize', size); window.removeEventListener('blur', release); document.removeEventListener('visibilitychange', hidden); if (view) view.close(); el.remove(); if (root.Pad) root.Pad.field = field0; if (BGM) { BGM.hush(false); BGM.play(song0); } finish(done);
    }
    var api = { S: S, el: el, get g() { return g; }, get view() { return view; }, get mode() { return mode; }, tick: tick, close: close, stop: function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () {}); frame = function () {}; } }; Race.now = api;   // 点検で使う
    songs(); var ret = new Promise(function (ok) { finish = ok; });
    parts().then(function () {
      if (dead) return; view = root.RaceView.make($('canvas'), BASE, VER); $('canvas').addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (mode === 'race' || mode === 'count') pause(); }); view.still = !!opt.still || (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches); size();
      window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true); window.addEventListener('resize', size); window.addEventListener('blur', release); document.addEventListener('visibilitychange', hidden); $('.rc-load').remove(); menu(); raf = requestAnimationFrame(frame);
    }).catch(function (e) { if (root.console) console.error(e); if (dead) return; el.innerHTML = '<div class="rc-ov mid"><div class="rc-pn"><h2>レースを ひらけなかったよ</h2><div class="rc-c"><button class="go">もどる</button></div></div></div>'; el.querySelector('button').onclick = close; });
    return ret;
  }
  var Race = root.Race = { open: open, full: full };
})(window);
