// ミニゲームの入れ物。遊びを1つずつ別のファイルにして、ここが 画面・読みこみ・問題・入力・音・重さの調整を受け持つ。使い方は README.md
//   Mini.open({ who, art: { idle, joy }, grade: 1〜4, still, only: 遊びのid（選ぶ画面を出さない）, onAnswer: function (問題, 1回目で合ったか, { pick, sec }) {}, onResult: function (結果) { return 'ごほうびの ことば'; } }).then(function (結果の一覧) {})
// 保存はしない。あそぶページの Sound・Bgm・Pad・Ruby があれば使う
(function (root) {
  'use strict';
  var ME = document.currentScript, BASE = (ME && ME.src || '').replace(/[^/]*$/, ''), VER = (ME && (ME.src.match(/\?.*$/) || [''])[0]) || '';
  // 遊びの一覧。足すときは、ここに1行と、id.js（Mini.add で登録）を置く。libs は先に読む部品 [ファイル, 読めたかを見る名前]
  var LIST = [
    { id: 'bowl', n: 'ブロック ボウリング', s: '10をつくる計算《けいさん》・かけ算《ざん》', libs: [['lib/cannon.js', 'CANNON'], ['bowl_core.js', 'BowlCore']] },
    { id: 'rhythm', n: 'とびとび太鼓《だいこ》', s: '2とび・5とび・九九《くく》をリズムで', libs: [['rhythm_core.js', 'RhythmCore']] },
    { id: 'dig', n: '宝《たから》ほりアイランド', s: '地図《ちず》を読《よ》む・場所《ばしょ》を覚《おぼ》える', libs: [['dig_core.js', 'DigCore']] },
    { id: 'paint', n: 'いろぬり広場《ひろば》', s: 'たて × よこ ＝ 広《ひろ》さ・九九《くく》', libs: [['paint_core.js', 'PaintCore']] },
    { id: 'rail', n: 'すごろく鉄道《てつどう》', s: 'お金《かね》を数《かぞ》える・はらう・おつり', libs: [['rail_core.js', 'RailCore']] },
    { id: 'koro', n: 'なぞって ころころ', s: '10をつくる・100をつくる・九九《くく》', libs: [['koro_core.js', 'KoroCore']] },
    { id: 'cook', n: 'はかって キッチン', s: 'かさ・重《おも》さ・時間《じかん》・分数《ぶんすう》', libs: [['cook_core.js', 'CookCore']] },
    { id: 'dash', n: 'ドッカン ダッシュ', s: 'きまりを見《み》つける・数《かず》のならび', libs: [['dash_core.js', 'DashCore']] },
    { id: 'golf', n: 'ピタッと ゴルフ', s: '数《かず》の大《おお》きさ・あと いくつ', libs: [['golf_core.js', 'GolfCore']] }
  ];
  var made = {};
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function F(s) { var on = !root.Ruby || root.Ruby.on !== false; return String(s).replace(/([一-龥々]+)《([^》]+)》/g, on ? '<ruby>$1<rt>$2</rt></ruby>' : '$1'); }   // 「漢字《かんじ》」を ふりがなに
  function script(u, k) { return root[k] ? Promise.resolve() : new Promise(function (ok, ng) { var s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = function () { s.remove(); ng(new Error('読めない: ' + u)); }; document.head.appendChild(s); }); }
  function css() { if (document.getElementById('mi-css')) return Promise.resolve(); return new Promise(function (ok, ng) { var l = document.createElement('link'); l.id = 'mi-css'; l.rel = 'stylesheet'; l.href = BASE + 'mini.css' + VER; l.onload = ok; l.onerror = function () { l.remove(); ng(new Error('mini.css')); }; document.head.appendChild(l); }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function open(opt) {
    opt = opt || {}; var results = [], dead = false, G = null, raf = 0, last = 0, stop = false, timers = [], finish, gen = 0;
    var el = document.createElement('div'); el.className = 'mi'; el.innerHTML = '<canvas></canvas><div class="mi-hud"></div><div class="mi-load">' + F('読《よ》みこみ中《ちゅう》…') + '</div>'; document.body.appendChild(el);
    var $ = function (q) { return el.querySelector(q); }, SND = root.Sound, BGM = root.Bgm, song0 = BGM && BGM.want ? BGM.want() : null, field0 = root.Pad ? root.Pad.field : null; if (root.Pad) root.Pad.field = null;
    var X = { el: el, $: $, F: F, esc: esc, clamp: clamp, opt: opt, base: BASE, ver: VER, still: !!opt.still, grade: opt.grade || 1, hud: $('.mi-hud') };

    // ---- 時間：止めている間と、画面を隠している間は 進まない ----
    X.later = function (f, ms) { var t = { at: X.now + ms / 1000, f: f, g: gen }; timers.push(t); return t; }; X.now = 0;
    X.wait = function (ms) { return new Promise(function (ok) { X.later(ok, ms); }); };
    function frame(ms) { if (dead) return; raf = requestAnimationFrame(frame); var dt = Math.min(0.05, (ms - last) / 1000); last = ms; if (!root.Mini.hold) step(dt, ms); }
    function step(dt) {
      if (document.hidden) return; if (stop) return pad(); X.now += dt; for (var i = 0; i < timers.length; i++) if (X.now >= timers[i].at) { var t = timers.splice(i--, 1)[0]; if (t.g === gen) t.f(); }
      pad(); if (G && G.tick) G.tick(dt); particles(dt); if (G && ren && !root.Mini.blind) { ease(dt); ren.render(scene, cam); }   // 大きさを変えると絵が消えるので、描く前に
    }
    X.step = step;

    // ---- 絵（three.js） ----
    var T3, ren, scene, cam, mat, cache = {}, cube, dots = [], nextDot = 0, NDOT = 160;
    function gl() {
      if (ren) return; T3 = X.T3 = root.GM_THREE.THREE; ren = new T3.WebGLRenderer({ canvas: $('canvas'), antialias: true, alpha: true, powerPreference: 'high-performance' }); ren.setClearColor(0, 0); scene = X.scene = new T3.Scene(); cam = X.cam = new T3.PerspectiveCamera(50, 1, 0.3, 420);
      X.hemi = new T3.HemisphereLight('#ffffff', '#c9c0b0', 2.7); X.sun = new T3.DirectionalLight('#fff2dd', 2.4); X.sun.position.set(-0.5, 1, 0.6); mat = X.mat = new T3.MeshLambertMaterial({ vertexColors: true });
      cube = new T3.InstancedMesh(new T3.BoxGeometry(1, 1, 1), new T3.MeshBasicMaterial(), NDOT); cube.frustumCulled = false; var c = new T3.Color(); for (var i = 0; i < NDOT; i++) { cube.setColorAt(i, c); dots.push({ life: 0 }); } size(); root.addEventListener('resize', size);
    }
    // 重さ：1コマが長い状態が続いたら、細かさを下げる（戻さない）
    var RATIO = [1.5, 1.15, 0.85], lv = 0, slow = 0; function size() { if (!ren) return; X.w = el.clientWidth; X.h = el.clientHeight; ren.setPixelRatio(Math.min(root.devicePixelRatio || 1, RATIO[lv])); ren.setSize(X.w, X.h, false); cam.aspect = X.w / Math.max(1, X.h); cam.updateProjectionMatrix(); if (G && G.size) G.size(); }
    function ease(dt) { slow = dt > 0.027 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 45 && lv < 2) { lv++; slow = 0; size(); } }
    X.level = function () { return lv; };
    X.load = function (n) { var u = /\//.test(n) ? BASE + n : BASE + 'm/' + n + '.glb' + VER; return cache[u] || (cache[u] = new Promise(function (ok, ng) { new root.GM_THREE.GLTFLoader().load(u, function (g) { var o = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(function (m) { if (m.isMesh) o[m.name] = { g: m.geometry, m: m.matrixWorld.clone() }; }); ok(o); }, null, ng); }).catch(function (e) { delete cache[u]; throw e; })); };
    X.mesh = function (p, m) { var x = new T3.Mesh(p.g, m || mat), h = new T3.Group(); x.applyMatrix4(p.m); h.add(x); return h; };
    // 同じ物をたくさん置く：list＝[x, y, z, 向き, 大きさ]
    X.many = function (p, list, m) { var im = new T3.InstancedMesh(p.g, m || mat, list.length), M = new T3.Matrix4(), q = new T3.Quaternion(), e = new T3.Euler(), a = new T3.Vector3(), s = new T3.Vector3(); list.forEach(function (v, i) { M.compose(a.set(v[0], v[1], v[2]), q.setFromEuler(e.set(0, v[3] || 0, 0)), s.setScalar(v[4] || 1)).multiply(p.m); im.setMatrixAt(i, M); }); im.computeBoundingSphere(); return im; };
    X.pic = function (url, h) { return new Promise(function (ok) { var im = new Image(); im.onload = function () { var t = new T3.Texture(im); t.colorSpace = T3.SRGBColorSpace; t.needsUpdate = true; var s = new T3.Sprite(new T3.SpriteMaterial({ map: t, transparent: true, alphaTest: 0.05 })); s.scale.set(h * im.width / im.height, h, 1); s.center.set(0.5, 0.06); ok(s); }; im.onerror = function () { ok(null); }; im.src = url; }); };
    var shTex; X.shadow = function (w, d) { if (!shTex) { var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 3, 32, 32, 31); g.addColorStop(0, 'rgba(30,20,50,.5)'); g.addColorStop(1, 'rgba(30,20,50,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); shTex = new T3.CanvasTexture(c); } var m = new T3.Mesh(new T3.PlaneGeometry(w, d), new T3.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.rotation.x = -Math.PI / 2; return m; };
    X.sky = function (a, b, c) { $('canvas').style.background = 'linear-gradient(' + a + ' 0%,' + b + ' 48%,' + (c || b) + ' 100%)'; };
    // 小さいブロックの つぶ
    X.dot = function (x, y, z, vx, vy, vz, s, col, life, g) { if (!cube) return; var d = dots[nextDot]; d.x = x; d.y = y; d.z = z; d.vx = vx; d.vy = vy; d.vz = vz; d.s = s; d.life = d.max = life; d.g = g == null ? 12 : g; cube.setColorAt(nextDot, new T3.Color(col)); cube.instanceColor.needsUpdate = true; nextDot = (nextDot + 1) % NDOT; };
    X.PARTY = ['#ffd84a', '#ff6fa5', '#48c6e8', '#6bcb57', '#ff8f2a'];
    X.burst = function (x, y, z, n, v, cs) { cs = cs || X.PARTY; for (var i = 0; i < n; i++) X.dot(x + (Math.random() - 0.5), y + Math.random() * 0.6, z + (Math.random() - 0.5), (Math.random() * 2 - 1) * v, (0.6 + Math.random()) * v, (Math.random() * 2 - 1) * v, 0.12 + Math.random() * 0.12, cs[i % cs.length], 0.9 + Math.random() * 0.8); };
    var M4, Q4, E4, P4, S4; function particles(dt) { if (!cube) return; if (!M4) { M4 = new T3.Matrix4(); Q4 = new T3.Quaternion(); E4 = new T3.Euler(); P4 = new T3.Vector3(); S4 = new T3.Vector3(); } dots.forEach(function (d, i) { if (d.life > 0) { d.life -= dt; d.vy -= d.g * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; } M4.compose(P4.set(d.x || 0, d.y || 0, d.z || 0), Q4.setFromEuler(E4.set((d.life || 0) * 6, (d.life || 0) * 5, 0)), S4.setScalar(d.life > 0 ? d.s * Math.min(1, d.life / d.max * 2) : 0)); cube.setMatrixAt(i, M4); }); cube.instanceMatrix.needsUpdate = true; }

    // ---- 音 ----
    X.snd = function (k) { if (SND) SND.play(k); }; X.bgm = function (n) { if (BGM) BGM.play(n); };
    X.ctx = function () { var c = SND && SND.on && SND.ctx && SND.ctx(); return c && c.state === 'running' ? c : null; };
    X.tone = function (f, d, v, type, f2, at) { var c = X.ctx(); if (!c) return; var o = c.createOscillator(), g = c.createGain(), t = at || c.currentTime; o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.02); };
    var nb; X.noise = function (d, v, hz, at, q) { var c = X.ctx(); if (!c) return; if (!nb) { nb = c.createBuffer(1, c.sampleRate, c.sampleRate); var x = nb.getChannelData(0); for (var i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; } var s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), t = at || c.currentTime; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q || 0.8; s.buffer = nb; s.loop = true; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); s.stop(t + d + 0.02); };

    // ---- 読み上げ：右上のボタンで、いま出ている札・問題・選ぶ物を 順番に読む（読んでいる物に わくが付く）。もう一度 押すと止まる ----
    //  読まない物＝data-mute の付いた所（答えが分かってしまう絵など）。声は VOICE（共通の部品 js/yomi.js があれば それ、無ければ 端末の声を直接）
    var Y = root.Yomi, VOICE = Y || { ok: function () { return !!(root.speechSynthesis && root.SpeechSynthesisUtterance); }, say: function (s, end) { var u = new SpeechSynthesisUtterance(s); u.lang = 'ja-JP'; u.rate = 0.9; u.onend = u.onerror = end; VOICE.u = u; speechSynthesis.speak(u); }, stop: function () { speechSynthesis.cancel(); } };
    var UNITS = { mL: 'ミリリットル', dL: 'デシリットル', kg: 'キログラム', L: 'リットル', g: 'グラム' }, saying = 0, lit = null;
    function words(n) {   // 画面の物を 読む文に：ふりがなは読まず漢字で渡す。数だけ別の読み（1人・2人）は 声が正しく読む
      if (n.nodeType === 3) return n.nodeValue; if (n.nodeType !== 1 || /^(RT|RP|STYLE|CANVAS)$/.test(n.tagName) || n.dataset.mute != null || n.getAttribute('aria-hidden') === 'true') return ''; var a = n.getAttribute('aria-label'); if (a && n.tagName !== 'BUTTON') return a + '、'; if (n.tagName === 'BR') return '。'; if (n.tagName === 'svg') return '';
      var t = [].map.call(n.childNodes, words).join(''), c = String(n.className); if (n.tagName === 'EM' && n.closest('.ds-l')) return ''; if (/ds-i/.test(c)) return t + '、';   // 差の数は ヒントなので、ならびと いっしょには読まない
      return t + (/^(P|DIV|H2|LI|SMALL|BUTTON)$/.test(n.tagName) || /mi-q/.test(c) || n.tagName === 'B' && n.closest('.mi-games') ? '。' : '');
    }
    function clean(s) { return s.replace(/(\d+(?:\.\d+)?)\s*(mL|dL|kg|L|g)(?![a-z])/g, function (m, a, b) { return a + UNITS[b]; }).replace(/(\d+)\/(\d+)/g, '$2分の$1').replace(/(\d+)／(\d+)/g, '$2のうち $1').replace(/(\d)〜(?=\d)/g, '$1から').replace(/[＋+]/g, ' たす ').replace(/[−]/g, ' ひく ').replace(/[×]/g, ' かける ').replace(/[＝=]/g, ' は ').replace(/□|？(?=\s*(＝|は|$))/g, ' なに ').replace(/([^\x00-\x7f])\s+(?=[^\x00-\x7f])/g, '$1').replace(/[。、\s]*。[。、\s]*/g, '。').replace(/([！？])[。、]+/g, '$1').replace(/、。/g, '。').replace(/^[。、\s]+/, '').trim(); }
    function seen(e) { return e && e.isConnected && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'; }
    function parts() {
      var o = $('.mi-ov'), l = [], add = function (e, pre) { if (!seen(e)) return; var s = clean((pre || '') + words(e)); if (/[^。、\s]/.test(s)) l.push({ s: s, e: e }); };
      if (o) { var p = o.querySelector('.mi-pn') || o; if (o.querySelector('.mi-games')) { o.querySelectorAll('[data-g]').forEach(function (b) { add(b); }); return l; }
        [].slice.call(p.children).sort(function (a, b) { return (a.matches('.mi-row') ? 1 : 0) - (b.matches('.mi-row') ? 1 : 0); }).forEach(function (c) { if (c.matches('.mi-c')) return; if (c.matches('.mi-row')) { var n = c.querySelector('.on'); add(c.firstElementChild); if (n) add(n, 'いまは、'); return; } var b = c.querySelectorAll('button'); if (!b.length) return add(c); b.forEach(function (x) { if (!x.disabled) add(x); }); }); return l; }
      if (G && G.say) { var g = G.say(); if (g) return [].concat(g).map(function (x) { return typeof x === 'string' ? { s: clean(F(x).replace(/<rt>.*?<\/rt>/g, '').replace(/<br>/g, '。').replace(/<[^>]*>/g, '')), e: X.hud } : { s: clean(words(x)), e: x }; }); }
      ['.ck-g', '.ko-g', '.ds-b', '.dg-top', '.ry-n', '.mi-tip'].forEach(function (s) { add($(s)); }); if (!l.length && X.lead) l.push({ s: clean(X.lead), e: X.hud }); return l;
    }
    function quiet() { saying++; if (lit) lit.classList.remove('mi-lit'); lit = null; var b = $('.mi-vo'), was = b && b.classList.contains('on'); if (b) b.classList.remove('on'); try { VOICE.stop(); } catch (e) {} if (BGM && BGM.hush && b && was) BGM.hush(stop); }
    function read() {
      var on = $('.mi-vo').classList.contains('on'); quiet(); if (on) return; var l = parts(), my = saying, i = 0; if (!l.length) return; $('.mi-vo').classList.add('on'); if (BGM && BGM.hush) BGM.hush(true);
      if (Y) return Y.say(l.map(function (q) { return { t: q.s, el: q.e.tagName === 'BUTTON' ? q.e : null }; })).then(function () { if (my === saying) quiet(); });   // 光らせる・画面をさわると止める は 部品がする
      (function next() {
        if (dead || my !== saying) return; if (lit) lit.classList.remove('mi-lit'); lit = null; var q = l[i++]; if (!q || !seen(q.e)) return quiet(); if (q.e.tagName === 'BUTTON') { lit = q.e; lit.classList.add('mi-lit'); if (lit.scrollIntoView) lit.scrollIntoView({ block: 'nearest' }); }
        var once = false, go = function () { if (once) return; once = true; clearTimeout(tm); setTimeout(next, 180); }, tm = setTimeout(go, 4000 + q.s.length * 350); try { VOICE.say(q.s, go); } catch (e) { quiet(); }   // 終わりの知らせが来ない端末のために、長さから見て 先へ進む
      })();
    }
    X.parts = parts; X.quiet = quiet; (function () { if (!VOICE.ok()) return; var b = document.createElement('button'); b.className = 'mi-vo'; b.setAttribute('aria-label', '読み上げ'); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l6 5V4L7 9z" fill="#2b2340"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 5.6a9 9 0 0 1 0 12.8" fill="none" stroke="#2b2340" stroke-width="2.2" stroke-linecap="round"/></svg>'; ['pointerdown', 'pointerup', 'touchstart', 'mousedown'].forEach(function (k) { b.addEventListener(k, function (e) { e.stopPropagation(); }); }); b.onclick = function (e) { e.stopPropagation(); b.blur(); read(); }; el.appendChild(b); })();

    // ---- 入力：キーボードと本物のコントローラー。選ぶ画面では わくを動かし、遊んでいる間は G.btn(k, 押したか) へ ----
    var KEY = { ArrowLeft: 'l', ArrowRight: 'r', ArrowDown: 'd', ArrowUp: 'u', Enter: 'A', ' ': 'A', z: 'A', x: 'B', Escape: 'P', p: 'P' }, gp = {}, amap = {}, key = {}; X.held = function (k) { return !!(key[k] || gp[k]); };
    function press(k, on) {
      if (on && SND) SND.unlock(); if (on && k === 'P') return pause(); var o = $('.mi-ov'); if (!o) { if (G && G.btn) G.btn(k, on); return; } if (!on) return;
      var l = [].slice.call(o.querySelectorAll('button:not([disabled])')), c = o.querySelector('.mi-cur'); if (!c || c.disabled) { if (c) c.classList.remove('mi-cur'); c = o.querySelector('.go') || l[0]; if (c) c.classList.add('mi-cur'); if (k !== 'A' || o.querySelector('[data-i]:not([disabled])')) return; }
      if (k === 'A') return Date.now() - o.made < 300 ? null : c && c.click(); if (k === 'B') { var b = o.querySelector('[data-back]'); return b && b.click(); }
      var R = c.getBoundingClientRect(), best = null, bd = 1e9; l.forEach(function (b) { if (b === c) return; var q = b.getBoundingClientRect(), dx = q.left + q.width / 2 - R.left - R.width / 2, dy = q.top + q.height / 2 - R.top - R.height / 2, a = k === 'l' ? -dx : k === 'r' ? dx : k === 'd' ? dy : -dy, s = k === 'l' || k === 'r' ? Math.abs(dy) : Math.abs(dx); if (a < 6) return; if (a + s * 2.5 < bd) { bd = a + s * 2.5; best = b; } });
      if (best) { c.classList.remove('mi-cur'); best.classList.add('mi-cur'); best.scrollIntoView({ block: 'nearest' }); }
    }
    function onKey(e) { var k = KEY[e.key] || KEY[(e.key || '').toLowerCase()]; if (!k) return; e.preventDefault(); e.stopPropagation(); var on = e.type === 'keydown'; if (on && e.repeat) return; key[k] = on; press(k, on); }
    root.addEventListener('keydown', onKey, true); root.addEventListener('keyup', onKey, true);
    function pad() {
      var l = navigator.getGamepads ? [].filter.call(navigator.getGamepads(), function (q) { return q && q.connected; }) : [], n = {}, p = l.filter(function (q) { return q.buttons.some(function (b) { return b.pressed; }) || Math.abs(q.axes[0] || 0) > 0.5; })[0] || l[0]; if (!p) { gp = {}; return; }
      var v = function (i) { return !!(p.buttons[i] && p.buttons[i].pressed); }, x = p.axes[0] || 0, y = p.axes[1] || 0, m = root.Pad && root.Pad.map && root.Pad.map[p.id]; if (m == null) { m = amap[p.id]; if (m == null && $('.mi-ov') && (v(0) || v(1))) m = amap[p.id] = v(1) ? 1 : 0; } m = m || 0;
      n.A = v(m); n.B = v(1 - m); n.l = v(14) || x < -0.5; n.r = v(15) || x > 0.5; n.u = v(12) || y < -0.5; n.d = v(13) || y > 0.5; n.P = v(9) || v(8); var o = gp; gp = n; Object.keys(n).forEach(function (k) { if (n[k] !== !!o[k]) press(k, n[k]); });
    }

    // ---- 選ぶ画面・知らせ ----
    X.off = function () { var o = $('.mi-ov'); if (o) o.remove(); };
    X.ov = function (html, cls) { X.off(); quiet(); key = {}; var o = document.createElement('div'); o.className = 'mi-ov ' + (cls || ''); o.innerHTML = F(html); o.made = Date.now(); el.appendChild(o); o.addEventListener('click', function (e) { if (Date.now() - o.made < 300 && e.isTrusted) { e.stopPropagation(); return; } if (e.target.closest('button')) { if (SND) SND.unlock(); X.snd('tap'); } }, true); return o; };   // 出てすぐは受けない（前の画面の連打で 押してしまわないように）
    X.row = function (n, k, l, v) { return '<div class="mi-row"><span>' + n + '</span><div' + (l.length > 5 ? ' class="w"' : '') + '>' + l.map(function (x) { var on = String(x[0]) === String(v); return '<button data-k="' + k + '" data-v="' + x[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + x[1] + '</button>'; }).join('') + '</div></div>'; };
    // 遊びの最初の画面：rows＝[[見出し, 名前, [[値, 文字]…]]…]、S＝選んだ値を入れる所
    X.menu = function (t, lead, rows, S) {
      X.lead = F(lead).replace(/<rt>.*?<\/rt>/g, '').replace(/<br>/g, '。').replace(/<[^>]*>/g, '');
      return new Promise(function (ok) { X.hud.innerHTML = ''; var o = X.ov('<div class="mi-pn"><h2>' + t + '</h2>' + rows.map(function (r) { return X.row(r[0], r[1], r[2], S[r[1]]); }).join('') + '<p>' + lead + '</p><div class="mi-c"><button data-back>もどる</button><button class="go">スタート</button></div></div>');
        o.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || e.isTrusted && Date.now() - o.made < 300) return; if (b.dataset.k) { S[b.dataset.k] = b.dataset.v; [].forEach.call(b.parentNode.children, function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); if (G && G.pick) G.pick(S); } else if (b.dataset.back != null) (opt.only ? close : hub)(); else { X.off(); X.hud.innerHTML = '<button class="mi-ps" aria-label="止める"><svg viewBox="0 0 24 24" fill="#2b2340"><rect x="4" y="3" width="6" height="18" rx="1.5"/><rect x="14" y="3" width="6" height="18" rx="1.5"/></svg></button>'; $('.mi-ps').onclick = pause; ok(); } }); });
    };
    X.msg = function (h, cls, sec) { var m = $('.mi-msg'); if (m) m.remove(); m = document.createElement('div'); m.className = 'mi-msg mi-out show ' + (cls || ''); m.style.setProperty('--d', (sec || 1.6) + 's'); m.innerHTML = F(h); m.setAttribute('role', 'status'); el.appendChild(m); m.addEventListener('animationend', function () { m.remove(); }); };
    X.tip = function (h) { var m = $('.mi-tip'); if (m) m.remove(); if (!h) return; m = document.createElement('div'); m.className = 'mi-tip'; m.innerHTML = F(h); X.hud.appendChild(m); };
    // ---- 問題：時間は計らない。q＝{ q: 式, a, c: 3つ, lead: 場面の文, pic: まちがえたときに見せる絵（HTML）, see: 記録とプリント用の絵（js/quiz.js と同じ形）, full: 答えの入った式, step, k }。1回目で合ったら true ----
    X.ask = function (q, log) {
      return new Promise(function (ok) {
        var t0 = Date.now(), over = false, my = gen, o = X.ov('<div class="mi-pn mi-ask">' + (q.lead ? '<p class="mi-lead">' + q.lead + '</p>' : '') + '<b class="mi-q">' + F(esc(q.q)) + '</b><div class="mi-ans">' + q.c.map(function (c, i) { return '<button data-i="' + i + '">' + F(esc(c)) + '</button>'; }).join('') + '</div><p class="mi-say" role="status">ゆっくり考《かんが》えていいよ</p><div class="mi-see"></div><div class="mi-c"></div></div>', 'low'), b = [].slice.call(o.querySelectorAll('[data-i]'));
        b.forEach(function (x, i) { x.onclick = function () {
          if (over || dead || my !== gen) return; over = true; var good = q.c[i] === q.a, say = o.querySelector('.mi-say'); if (log) log.push({ q: q, ok: good, pick: q.c[i] });
          b.forEach(function (y, j) { y.disabled = true; y.classList.remove('mi-cur'); y.classList.toggle('ok', q.c[j] === q.a); y.classList.toggle('ng', j === i && !good); }); X.snd(good ? 'friend' : 'put');
          if (opt.onAnswer && !q.mute) try { opt.onAnswer(q, good, { ok: good, pick: q.c[i], sec: Math.round((Date.now() - t0) / 1000) }); } catch (e) { console.error(e); }
          say.className = 'mi-say ' + (good ? 'ok' : 'ng'); say.innerHTML = good ? F('正解《せいかい》！') : F('答《こた》えは ' + esc(q.full || q.q + ' ' + q.a)); if (good) return X.later(function () { X.off(); ok(true); }, 800);
          if (q.pic) o.querySelector('.mi-see').innerHTML = q.pic; o.made = Date.now(); o.querySelector('.mi-c').innerHTML = F('<button class="go">次《つぎ》へ</button>'); o.querySelector('.mi-c .go').onclick = function () { X.off(); ok(false); };
        }; });
      });
    };
    X.near = function (n, d) { var c = [n]; d.slice().sort(function () { return Math.random() - 0.5; }).forEach(function (x) { if (c.length < 3 && n + x >= 0 && c.indexOf(n + x) < 0) c.push(n + x); }); return c.sort(function () { return Math.random() - 0.5; }).map(String); };
    // 終わりの「N問のうちM問」。2人のときは分けて書く（コインは1人目の分だけなので）
    X.score = function (log, two) {
      function part(w) { var l = log.filter(function (x) { return !!x.q.two === w; }); return l.length + '問《もん》のうち ' + l.filter(function (x) { return x.ok; }).length + '問《もん》'; }
      return two ? '1回目《かいめ》で正解《せいかい》：1人《ひとり》目《め》 ' + part(false) + '、2人《ふたり》目《め》 ' + part(true) + '<br>（コインは 1人《ひとり》目《め》の分《ぶん》）' : '問題《もんだい》 ' + part(false) + '正解《せいかい》';
    };
    // 途中まで：いまの回で 1回目に合った数（コインの数え方と同じ）。「やめる」で 途中の分も渡す。あそぶページの「おわる」からは X.sofar() を見て渡し、X.close() で閉じる
    X.sofar = function () { var l = X.log; return !l || !G ? 0 : G.part ? G.part(l) : l.filter(function (x) { return x.ok && !x.q.two; }).length; };
    function leave() { var n = X.sofar(); X.log = null; if (n && opt.onResult) { var r = { right: n, part: true }; results.push(r); try { opt.onResult(r); } catch (e) { console.error(e); } } (opt.only ? close : hub)(); }
    // 終わりの画面：もう1回なら true
    X.result = function (t, body, r) {
      results.push(r); X.log = null; var g = ''; if (opt.onResult) try { g = opt.onResult(r) || ''; } catch (e) { console.error(e); }
      return new Promise(function (ok) { X.tip(''); var m = $('.mi-msg'); if (m) m.remove(); var o = X.ov('<div class="mi-pn"><h2>' + t + '</h2>' + body + (g ? '<p><b>' + esc(g) + '</b></p>' : '') + '<div class="mi-c"><button data-back>' + (opt.only ? '終《お》わる' : 'ほかの遊《あそ》び') + '</button><button class="go">もう1回《かい》</button></div></div>'); o.querySelector('.go').onclick = function () { X.off(); ok(true); }; o.querySelector('[data-back]').onclick = opt.only ? close : hub; });
    };
    function pause() {
      var ask = $('.mi-ov'); if (stop || !G || ask && !ask.classList.contains('low') || !$('.mi-ps')) return; stop = true;   // 問題の途中でも止められる。問題は よけておいて、つづけるで 元にもどす
      if (ask) { ask.remove(); var a = X.ov('<div class="mi-pn"><h2>ひと休《やす》み</h2><div class="mi-c"><button data-end>やめる</button><button class="go" data-back>つづける</button></div></div>'); a.querySelector('.go').onclick = function () { X.off(); ask.made = Date.now(); el.appendChild(ask); stop = false; }; a.querySelector('[data-end]').onclick = function () { stop = false; leave(); }; return; }
      if (BGM) BGM.hush && BGM.hush(true); if (G.pause) G.pause(true); var o = X.ov('<div class="mi-pn"><h2>ひと休《やす》み</h2><div class="mi-c"><button data-end>やめる</button><button class="go" data-back>つづける</button></div></div>');
      o.querySelector('.go').onclick = function () { X.off(); stop = false; if (BGM && BGM.hush) BGM.hush(false); if (G && G.pause) G.pause(false); }; o.querySelector('[data-end]').onclick = function () { stop = false; if (BGM && BGM.hush) BGM.hush(false); leave(); };
    }
    function onHide() { if (document.hidden && !$('.mi-ov')) pause(); } document.addEventListener('visibilitychange', onHide);

    function wait(on) { $('.mi-load').style.display = on ? '' : 'none'; }
    function drop() { quiet(); gen++; X.log = null; X.lead = ''; timers = []; if (G && G.end) G.end(); G = null; X.hud.innerHTML = ''; var m = $('.mi-msg'); if (m) m.remove(); if (scene) { scene.traverse(function (o) { if (o.isInstancedMesh && o !== cube) o.dispose(); if (o.isSprite && o.material.map) { o.material.map.dispose(); o.material.dispose(); } }); while (scene.children.length) scene.remove(scene.children[0]); } }
    function hub() {
      drop(); wait(false); X.bgm('town'); var o = X.ov('<div class="mi-hub"><h2 class="mi-out">ゲームセンター</h2><div class="mi-games">' + LIST.map(function (g) { return '<button data-g="' + g.id + '"><img src="' + BASE + 'img/' + g.id + '.webp' + VER + '" alt=""><span><b>' + F(g.n) + '</b>' + F(g.s) + '</span></button>'; }).join('') + '</div><div class="mi-c">' + (opt.solo ? '' : '<button data-back>もどる</button>') + '</div></div>');
      $('canvas').style.background = 'linear-gradient(#4bb3f5,#bfeaff)'; if (ren) { ren.clear(); }
      o.querySelectorAll('[data-g]').forEach(function (b) { b.onclick = function () { play(b.dataset.g); }; }); if (!opt.solo) o.querySelector('[data-back]').onclick = close;
    }
    function play(id) {
      var g = LIST.filter(function (x) { return x.id === id; })[0]; drop(); X.off(); wait(true); var my = gen;
      return Promise.all([script(BASE + '../../game/gm3d_lib.js', 'GM_THREE')].concat(g.libs.map(function (l) { return script(BASE + l[0] + VER, l[1]); }), made[id] ? [] : [script(BASE + id + '.js' + VER, 'mini_' + id)])).then(function () {
        if (dead || my !== gen) return; gl(); scene.add(X.hemi, X.sun, cube); cam.clearViewOffset(); cam.fov = 50; return made[id](X);
      }).then(function (o) { if (dead || my !== gen) return; G = X.G = o; size(); wait(false); o.start(); }).catch(function (e) { console.error(e); if (dead || my !== gen) return; wait(false); var o = X.ov('<div class="mi-pn"><h2>読《よ》みこめなかった</h2><p>インターネットのつながりを確《たし》かめてください。</p><div class="mi-c"><button data-back>もどる</button><button class="go">もう一度《いちど》</button></div></div>'); o.querySelector('.go').onclick = function () { play(id); }; o.querySelector('[data-back]').onclick = opt.only ? close : hub; });
    }
    function close() { if (dead) return; quiet(); dead = true; drop(); cancelAnimationFrame(raf); root.removeEventListener('resize', size); root.removeEventListener('keydown', onKey, true); root.removeEventListener('keyup', onKey, true); document.removeEventListener('visibilitychange', onHide); if (ren) { ren.dispose(); if (ren.forceContextLoss) ren.forceContextLoss(); } el.remove(); if (BGM) { if (BGM.hush) BGM.hush(false); BGM.play(song0); } if (root.Pad) root.Pad.field = field0; root.Mini.now = null; finish(results); }
    X.close = close; root.Mini.now = X;
    raf = requestAnimationFrame(function (m) { last = m; frame(m); });
    css().then(function () { return opt.only ? play(opt.only) : hub(); }).catch(function (e) { console.error(e); close(); });
    return new Promise(function (ok) { finish = ok; });
  }
  root.Mini = { open: open, list: LIST, add: function (id, f) { made[id] = f; root['mini_' + id] = true; } };
})(window);
