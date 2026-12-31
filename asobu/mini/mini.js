// ミニゲームの入れ物。遊びを1つずつ別のファイルにして、ここが 画面・読みこみ・問題・入力・音・重さの調整を受け持つ。使い方は README.md
//   Mini.open({ who, art: { idle, joy }, grade: 1〜4, still, only: 遊びのid（選ぶ画面を出さない）, onAnswer: function (問題, 1回目で合ったか, { pick, sec }) {}, onResult: function (結果) { return 'ごほうびの ことば'; } }).then(function (結果の一覧) {})
// 保存はしない。あそぶページの Sound・Bgm・Pad・Ruby があれば使う
(function (root) {
  'use strict';
  var ME = document.currentScript, BASE = (ME && ME.src || '').replace(/[^/]*$/, ''), VER = (ME && (ME.src.match(/\?.*$/) || [''])[0]) || '';
  // 遊びの一覧。足すときは、ここに1行と、id.js（Mini.add で登録）を置く。libs は先に読む部品 [ファイル, 読めたかを見る名前]
  var LIST = [
    { id: 'nihon', n: 'にっぽん アイランド', s: '日本《にほん》を 歩《ある》いて 都道府県《とどうふけん》・方角《ほうがく》', k: '日本《にほん》を たんけん', libs: [['../js/teki3d.js', 'Teki3D'], ['shima_teki.js', 'ShimaTeki'], ['nihon_map.js', 'NihonMap'], ['nihon_core.js', 'NihonCore'], ['nihon_sen.js', 'NihonSen'], ['norimono.js', 'Norimono'], ['omoi.js', 'Omoi'], ['wa.js', 'ShimaWa'], ['shima_base.js', 'ShimaBase'], ['../js/aruku3d.js', 'Aruku3D'], ['chizu.js', 'ChizuIsle']] },
    { id: 'sekai', n: 'せかい アイランド', s: '世界《せかい》を 歩《ある》いて 国《くに》・国旗《こっき》・大陸《たいりく》', k: '世界《せかい》を たんけん', libs: [['../js/teki3d.js', 'Teki3D'], ['shima_teki.js', 'ShimaTeki'], ['sekai_map.js', 'SekaiMap'], ['nihon_core.js', 'NihonCore'], ['sekai_core.js', 'SekaiCore'], ['sekai_hito.js', 'SekaiHito'], ['norimono.js', 'Norimono'], ['omoi.js', 'Omoi'], ['wa.js', 'ShimaWa'], ['shima_base.js', 'ShimaBase'], ['../js/aruku3d.js', 'Aruku3D'], ['chizu.js', 'ChizuIsle']] },
    { id: 'kusa', n: 'しょくぶつ アイランド', s: '小《ちい》さく なって 根《ね》・くき・葉《は》・虫《むし》の 体《からだ》', k: '草《くさ》と 虫《むし》を たんけん', libs: [['../js/teki3d.js', 'Teki3D'], ['shima_teki.js', 'ShimaTeki'], ['kusa_core.js', 'KusaCore'], ['omoi.js', 'Omoi'], ['wa.js', 'ShimaWa'], ['shima_base.js', 'ShimaBase'], ['../js/aruku3d.js', 'Aruku3D']] },
    { id: 'hosi', n: 'ほしぞら アイランド', s: '星《ほし》の 地図《ちず》を 歩《ある》いて 星座《せいざ》を つなごう', k: '星《ほし》を ふんで つなごう', libs: [['../js/teki3d.js', 'Teki3D'], ['shima_teki.js', 'ShimaTeki'], ['hosi_data.js', 'HosiData'], ['hosi_core.js', 'HosiCore'], ['hosi_hiko.js', 'HosiHiko'], ['omoi.js', 'Omoi'], ['wa.js', 'ShimaWa'], ['shima_base.js', 'ShimaBase'], ['../js/aruku3d.js', 'Aruku3D']] },
    { id: 'machi', n: 'ちずきごう タウン', s: '町《まち》を 歩《ある》いて 地図記号《ちずきごう》・方角《ほうがく》', k: '町《まち》を たんけん', libs: [['../js/teki3d.js', 'Teki3D'], ['shima_teki.js', 'ShimaTeki'], ['machi_core.js', 'MachiCore'], ['omoi.js', 'Omoi'], ['wa.js', 'ShimaWa'], ['shima_base.js', 'ShimaBase'], ['../js/aruku3d.js', 'Aruku3D']] },
    { id: 'kazan', n: 'かざん アイランド', s: '火山《かざん》を のぼって マグマ・溶岩《ようがん》・石《いし》の ひみつ', k: '火山《かざん》に のぼろう', libs: [['../js/teki3d.js', 'Teki3D'], ['shima_teki.js', 'ShimaTeki'], ['kazan_core.js', 'KazanCore'], ['magma.js', 'Magma'], ['omoi.js', 'Omoi'], ['wa.js', 'ShimaWa'], ['shima_base.js', 'ShimaBase'], ['../js/aruku3d.js', 'Aruku3D']] },
    { id: 'shima', n: 'ぼうけん アイランド', s: '3Dの島《しま》を 歩《ある》いて 宝《たから》さがし', k: '島《しま》を たんけん', libs: [['../js/teki3d.js', 'Teki3D'], ['shima_teki.js', 'ShimaTeki'], ['shima_core.js', 'ShimaCore'], ['heya_core.js', 'HeyaCore'], ['shima_heya.js', 'ShimaHeya'], ['shima_base.js', 'ShimaBase'], ['../js/aruku3d.js', 'Aruku3D']] },
    { id: 'shima2', n: 'ゆきの アイランド', s: 'すべる氷《こおり》・てんびん・雪《ゆき》の つみき', k: 'ゆきの 島《しま》を たんけん', libs: [['../js/teki3d.js', 'Teki3D'], ['shima_teki.js', 'ShimaTeki'], ['shima2_core.js', 'Shima2Core'], ['heya_core.js', 'HeyaCore'], ['shima_heya.js', 'ShimaHeya'], ['shima_base.js', 'ShimaBase'], ['../js/aruku3d.js', 'Aruku3D']] },
    { id: 'shima3', n: 'きょうりゅうの アイランド', s: '化石《かせき》・時計《とけい》・たまごの なぞ', k: '恐竜《きょうりゅう》の 島《しま》を たんけん', libs: [['../js/teki3d.js', 'Teki3D'], ['shima_teki.js', 'ShimaTeki'], ['shima3_core.js', 'Shima3Core'], ['heya_core.js', 'HeyaCore'], ['shima_heya.js', 'ShimaHeya'], ['shima_base.js', 'ShimaBase'], ['../js/aruku3d.js', 'Aruku3D']] },
    { id: 'shima4', n: 'うみの アイランド', s: '水《みず》の 道《みち》・光《ひかり》・宝《たから》の 地図《ちず》', k: '海《うみ》の 島《しま》を たんけん', libs: [['../js/teki3d.js', 'Teki3D'], ['shima_teki.js', 'ShimaTeki'], ['shima4_core.js', 'Shima4Core'], ['heya_core.js', 'HeyaCore'], ['shima_heya.js', 'ShimaHeya'], ['shima_base.js', 'ShimaBase'], ['../js/aruku3d.js', 'Aruku3D']] },
    { id: 'umi', n: 'うみの なかの ぼうけん', s: '海《うみ》に もぐって 6つの コース・深海《しんかい》の 生《い》き物《もの》', k: '海《うみ》の 中《なか》を およごう', libs: [['umi_core.js', 'UmiCore'], ['heya_core.js', 'HeyaCore'], ['shima_heya.js', 'ShimaHeya'], ['../js/aruku3d.js', 'Aruku3D']] },
    { id: 'sora', n: 'すいすい グライダー', s: '見《み》えている 島《しま》の 旗《はた》まで 飛《と》ぶ', k: 'しまの はたまで とぼう', libs: [['../js/aruku3d.js', 'Aruku3D']] },
    { id: 'yuki', n: 'ごろごろ 雪《ゆき》だるま', s: '雪玉《ゆきだま》を ころがして 長《なが》さを そろえる', k: '雪玉《ゆきだま》を ころがそう', libs: [['yuki_core.js', 'YukiCore'], ['../js/aruku3d.js', 'Aruku3D']] },
    { id: 'beat', n: '伝説《でんせつ》の ビート', s: '合図《あいず》を 聞《き》いて リズムに のる・5つの 冒険《ぼうけん》', k: 'リズムに あわせて タッチ', libs: [['beat_core.js', 'BeatCore']] },
    { id: 'bowl', n: 'ブロック ボウリング', s: '10をつくる計算《けいさん》・かけ算《ざん》', k: 'ボールを ころがそう', libs: [['lib/cannon.js', 'CANNON'], ['bowl_core.js', 'BowlCore']] },
    { id: 'rhythm', n: 'とびとび太鼓《だいこ》', s: '2とび・5とび・九九《くく》をリズムで', k: 'たいこに のったら タッチ', libs: [['rhythm_core.js', 'RhythmCore']] },
    { id: 'dig', n: '宝《たから》ほりアイランド', s: '地図《ちず》を読《よ》む・場所《ばしょ》を覚《おぼ》える', k: '宝《たから》を さがそう', libs: [['dig_core.js', 'DigCore']] },
    { id: 'paint', n: 'いろぬり広場《ひろば》', s: 'たて × よこ ＝ 広《ひろ》さ・九九《くく》', k: 'ひろく ぬろう', libs: [['paint_core.js', 'PaintCore']] },
    { id: 'rail', n: 'すごろく鉄道《てつどう》', s: 'お金《かね》を数《かぞ》える・はらう・おつり', k: 'お店《みせ》を かおう', libs: [['rail_core.js', 'RailCore']] },
    { id: 'koro', n: 'なぞって ころころ', s: '10をつくる・100をつくる・九九《くく》', k: 'おなじ いろを つなごう', libs: [['koro_core.js', 'KoroCore']] },
    { id: 'cook', n: 'はかって キッチン', s: 'かさ・重《おも》さ・時間《じかん》・分数《ぶんすう》', k: 'ケーキを つくろう', libs: [['cook_core.js', 'CookCore']] },
    { id: 'dash', n: 'ドッカン ダッシュ', s: 'きまりを見《み》つける・ならび', k: 'つぎは どの とびら？', libs: [['dash_core.js', 'DashCore']] },
    { id: 'golf', n: 'ピタッと ゴルフ', s: '数《かず》の大《おお》きさ・あと いくつ', k: '旗《はた》まで いくつ？', libs: [['golf_core.js', 'GolfCore']] },
    { id: 'picnic', n: 'あつめて ピクニック', s: 'みんなで 同時《どうじ》に・数《かず》をつくる・九九《くく》', k: 'たべものを あつめよう', libs: [['picnic_core.js', 'PicnicCore'], ['heya.js', 'Heya']] }
  ];
  var made = {};
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function F(s) { var on = !root.Ruby || root.Ruby.on !== false; return String(s).replace(/([一-龥々]+)《([^》]+)》/g, on ? '<ruby>$1<rt>$2</rt></ruby>' : '$1'); }   // 「漢字《かんじ》」を ふりがなに
  var going = {}; function script(u, k) { return root[k] ? Promise.resolve() : going[u] || (going[u] = new Promise(function (ok, ng) { var s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = function () { s.remove(); ng(new Error('読めない: ' + u)); }; document.head.appendChild(s); }).finally(function () { delete going[u]; })); }   // 説明の間に先に読み始めた物を、二重に読まない
  function css() { if (document.getElementById('mi-css')) return Promise.resolve(); return new Promise(function (ok, ng) { var l = document.createElement('link'); l.id = 'mi-css'; l.rel = 'stylesheet'; l.href = BASE + 'mini.css' + VER; l.onload = ok; l.onerror = function () { l.remove(); ng(new Error('mini.css')); }; document.head.appendChild(l); }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function open(opt) {
    opt = opt || {}; var results = [], dead = false, G = null, raf = 0, last = 0, stop = false, timers = [], finish, gen = 0;
    var el = document.createElement('div'); el.className = 'mi'; el.innerHTML = '<canvas></canvas><div class="mi-hud"></div><div class="mi-load">' + '<span>' + F('読《よ》みこみ中《ちゅう》…') + '</span>' + '</div>'; document.body.appendChild(el);
    var $ = function (q) { return el.querySelector(q); }, SND = root.Sound, BGM = root.Bgm, song0 = BGM && BGM.want ? BGM.want() : null, field0 = root.Pad ? root.Pad.field : null; if (root.Pad) root.Pad.field = null;
    var X = { el: el, $: $, F: F, esc: esc, clamp: clamp, opt: opt, base: BASE, dir: BASE, ver: VER, still: !!opt.still, grade: opt.grade || 1, hud: $('.mi-hud') };

    // ---- 時間：止めている間と、画面を隠している間は 進まない ----
    X.later = function (f, ms) { var t = { at: X.now + ms / 1000, f: f, g: gen }; timers.push(t); return t; }; X.now = 0;
    X.wait = function (ms) { return new Promise(function (ok) { X.later(ok, ms); }); };
    function frame(ms) { if (dead) return; raf = requestAnimationFrame(frame); var dt = Math.min(0.05, (ms - last) / 1000); last = ms; if (!root.Mini.hold) step(dt, ms); }
    // 3Dの遊び（SAN）の番：どの道から入っても、ここ1か所で止める（Astra3 12-31）。紙の時間が無ければ、始めていた1回だけは続けてよく（長さは ui.js の KT）、選ぶ画面・読みこみの後・次の1回では外へ出す
    var monT = 0, monK = 0, kai = 1, kek = false;   // kai＝何回目か、monK＝紙の時間がある時に始めた回
     function monban(dt) {
      if ((monT -= dt) > 0) return; monT = 0.3; if (!opt.san || !SAN[X.id] || !opt.san.tome()) return; if (kek || kamiW || paying || !G) return;
      if (!yaru && !X.st) { tome(X.id, X.kept); return; } if (!yaru || monK !== kai) { leave(); opt.san.deta(); }   // X.st＝「つづきから」を押して 読みこんでいる間も、leave が続きを置き直す
    }
    function step(dt) { monban(dt);
      if (document.hidden) return; if (stop) { unhand(); return pad(); } X.now += dt; for (var i = 0; i < timers.length; i++) if (X.now >= timers[i].at) { var t = timers.splice(i--, 1)[0]; if (t.g === gen) t.f(); }
      pad(); if (G && G.tick) G.tick(dt); if (X.menF) X.menF.tick(dt); guide(dt); particles(dt); if (G && ren && !root.Mini.blind) { ease(dt); ren.render(scene, cam); }   // 大きさを変えると絵が消えるので、描く前に
    }
    X.step = step;

    // ---- 絵（three.js） ----
    var T3, ren, scene, cam, mat, cache = {}, cube, dots = [], nextDot = 0, NDOT = 160;
    function gl() {
      if (ren) return; T3 = X.T3 = root.GM_THREE.THREE; ren = new T3.WebGLRenderer({ canvas: $('canvas'), antialias: true, alpha: true, powerPreference: 'high-performance' }); ren.setClearColor(0, 0); scene = X.scene = new T3.Scene(); cam = X.cam = new T3.PerspectiveCamera(50, 1, 0.3, 420);
      X.hemi = new T3.HemisphereLight('#ffffff', '#c9c0b0', 2.7); X.sun = new T3.DirectionalLight('#fff2dd', 2.4); X.sun.position.set(-0.5, 1, 0.6); mat = X.mat = new T3.MeshLambertMaterial({ vertexColors: true });
      cube = new T3.InstancedMesh(new T3.BoxGeometry(1, 1, 1), new T3.MeshBasicMaterial(), NDOT); cube.frustumCulled = false; var c = new T3.Color(); for (var i = 0; i < NDOT; i++) { cube.setColorAt(i, c); dots.push({ life: 0 }); } size(); root.addEventListener('resize', size); if (root.visualViewport) root.visualViewport.addEventListener('resize', size);
    }
    // 重さ：1コマが長い状態が続いたら、細かさを下げる（戻さない）
    var RATIO = [1.5, 1.15, 0.85], lv = 0, slow = 0; function size() { if (!ren) return; X.w = el.clientWidth; X.h = el.clientHeight; el.style.setProperty('--vh', X.h + 'px'); ren.setPixelRatio(Math.min(root.devicePixelRatio || 1, RATIO[lv])); ren.setSize(X.w, X.h, false); cam.aspect = X.w / Math.max(1, X.h); cam.updateProjectionMatrix(); if (G && G.size) G.size(); }
    function ease(dt) { slow = dt > 0.027 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 45 && lv < 2) { lv++; slow = 0; size(); if (G && G.low) G.low(lv); if (X.menF && !X.menF.star) X.menF.m.visible = false; } }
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
    X.tone = function (f, d, v, type, f2, at) { var c = X.ctx(); if (!c) return; if (SND.low) v *= SND.LOW; var o = c.createOscillator(), g = c.createGain(), t = at || c.currentTime; o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.02); };
    var nb; X.noise = function (d, v, hz, at, q) { var c = X.ctx(); if (!c) return; if (SND.low) v *= SND.LOW; if (!nb) { nb = c.createBuffer(1, c.sampleRate, c.sampleRate); var x = nb.getChannelData(0); for (var i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; } var s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), t = at || c.currentTime; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q || 0.8; s.buffer = nb; s.loop = true; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); s.stop(t + d + 0.02); };

    // ---- 読み上げ：右上のボタンで、いま出ている札・問題・選ぶ物を 順番に読む（読んでいる物に わくが付く）。もう一度 押すと止まる ----
    //  読まない物＝data-mute の付いた所（答えが分かってしまう絵など）。声は VOICE（共通の部品 js/yomi.js があれば それ、無ければ 端末の声を直接）
    var Y = root.Yomi, VOICE = Y || { ok: function () { return !!(root.speechSynthesis && root.SpeechSynthesisUtterance); }, say: function (s, end) { var u = new SpeechSynthesisUtterance(s); u.lang = 'ja-JP'; u.rate = 0.9; u.onend = u.onerror = end; VOICE.u = u; speechSynthesis.speak(u); }, stop: function () { speechSynthesis.cancel(); } };
    var UNITS = { mL: 'ミリリットル', dL: 'デシリットル', kg: 'キログラム', L: 'リットル', g: 'グラム' }, saying = 0, lit = null;
    function words(n) {   // 画面の物を 読む文に：ふりがなは読まず漢字で渡す。数だけ別の読み（1人・2人）は 声が正しく読む
      if (n.nodeType === 3) return n.nodeValue; if (n.nodeType !== 1 || /^(RT|RP|STYLE|CANVAS)$/.test(n.tagName) || n.dataset.mute != null || n.getAttribute('aria-hidden') === 'true') return ''; var a = n.getAttribute('aria-label'); if (a && n.tagName !== 'BUTTON') return a + '、'; if (n.tagName === 'BR') return '。'; if (n.tagName === 'svg') return '';
      var t = [].map.call(n.childNodes, words).join(''), c = String(n.className); if (n.tagName === 'EM' && n.closest('.ds-l')) return ''; if (/ds-i/.test(c)) return t + '、';   // 差の数は ヒントなので、ならびと いっしょには読まない
      return t + (/^(P|DIV|H2|H3|LI|SMALL|BUTTON)$/.test(n.tagName) || /mi-q|to-m/.test(c) || /^(B|EM)$/.test(n.tagName) && n.closest('.mi-games,.su') && !n.closest('.to-m') ? '。' : '');
    }
    function clean(s) { return s.replace(/(\d+(?:\.\d+)?)\s*(mL|dL|kg|L|g)(?![a-z])/g, function (m, a, b) { return a + UNITS[b]; }).replace(/(\d+)\/(\d+)/g, '$2分の$1').replace(/(\d+)／(\d+)/g, '$2のうち $1').replace(/(\d)〜(?=\d)/g, '$1から').replace(/[＋+]/g, ' たす ').replace(/[−]/g, ' ひく ').replace(/[×]/g, ' かける ').replace(/[＝=]/g, ' は ').replace(/□/g, ' なに ').replace(/(^|[\d＝=＋+−×、\s])？(?=\s*(＝|は|。|$))/g, '$1 なに ').replace(/([^\x00-\x7f])\s+(?=[^\x00-\x7f])/g, '$1').replace(/[。、\s]*。[。、\s]*/g, '。').replace(/([！？])[。、]+/g, '$1').replace(/、。/g, '。').replace(/^[。、\s]+/, '').trim(); }
    function seen(e) { return e && e.isConnected && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'; }
    function parts() {
      var o = $('.mi-ov'), l = [], add = function (e, pre) { if (!seen(e)) return; var s = clean((pre || '') + words(e)); if (/[^。、\s]/.test(s)) l.push({ s: s, e: e }); };
      if (o) { var p = o.querySelector('.mi-pn') || o; if (o.querySelector('.su:not([hidden])')) { o.querySelectorAll('.su-n,.su-t,.su h3,.su-r button').forEach(function (b) { add(b); }); return l; } if (o.querySelector('.mi-games')) { o.querySelectorAll('.to-d .on,.mi-games [data-g],.mi-games [data-x]').forEach(function (b) { add(b); }); return l; }
        [].slice.call(p.children).sort(function (a, b) { return (a.matches('.mi-row') ? 1 : 0) - (b.matches('.mi-row') ? 1 : 0); }).forEach(function (c) { if (c.matches('.mi-c')) return; if (c.matches('.mi-row')) { var n = c.querySelector('.on'); add(c.firstElementChild); if (n) add(n, 'いまは、'); return; } var b = c.querySelectorAll('button'); if (!b.length) return add(c); b.forEach(function (x) { if (!x.disabled && !p.classList.contains('yom')) add(x); }); }); return l; }   // 札を出す前は、答えの札を読まない

      if (S0 && +S0.n > 1 && X.who >= 0 && G && !G.free) l.push({ s: (X.who + 1) + '人目の番。', e: $('.pt-s>div.on') || X.hud });
      if (G && G.say) { var g = G.say(); if (g) return l.concat([].concat(g).map(function (x) { return typeof x === 'string' ? { s: clean(F(x).replace(/<rt>.*?<\/rt>/g, '').replace(/<br>/g, '。').replace(/<[^>]*>/g, '')), e: X.hud } : { s: clean(words(x)), e: x }; })); }
      ['.ck-g', '.ko-g', '.ds-b', '.dg-top', '.ry-n', '.mi-tip'].forEach(function (s) { add($(s)); }); if (l.length && !$('.mi-tip') && yukas[0] && yukas[0].t) l.push({ s: yukas[0].t, e: X.hud }); if (!l.length && X.lead) l.push({ s: clean(X.lead), e: X.hud }); return l;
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
    X.read = function () { var b = $('.mi-vo'); if (b && !dead && !stop && !b.classList.contains('on')) read(); }; X.parts = parts; X.quiet = quiet; (function () { if (!VOICE.ok()) return; var b = document.createElement('button'); b.className = 'mi-vo'; b.setAttribute('aria-label', '読み上げ'); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l6 5V4L7 9z" fill="#2b2340"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 5.6a9 9 0 0 1 0 12.8" fill="none" stroke="#2b2340" stroke-width="2.2" stroke-linecap="round"/></svg>'; ['pointerdown', 'pointerup', 'touchstart', 'mousedown'].forEach(function (k) { b.addEventListener(k, function (e) { e.stopPropagation(); }); }); b.onclick = function (e) { e.stopPropagation(); b.blur(); read(); }; el.appendChild(b); })();

    // ---- 入力：キーボードと本物のコントローラー。選ぶ画面では わくを動かし、遊んでいる間は G.btn(k, 押したか) へ ----
    var KEY = { ArrowLeft: 'l', ArrowRight: 'r', ArrowDown: 'd', ArrowUp: 'u', Enter: 'A', ' ': 'A', z: 'A', x: 'B', Escape: 'P', p: 'P' }, gp = {}, amap = {}, key = {}; X.held = function (k) { return !!(key[k] || gp[k]); };
    function press(k, on, no, side) {
      if (on && SND) SND.unlock(); if (on && k === 'P') return pause(); var o = $('.mi-ov'); if (!o) { if (G && G.btn) G.btn(k, on, no, side); return; } if (!on) return;
      var l = [].slice.call(o.querySelectorAll('button:not([disabled])')).filter(function (x) { return x.getClientRects().length; }), c = o.querySelector('.mi-cur'); if (!c || c.disabled || !c.getClientRects().length) { if (c) c.classList.remove('mi-cur'); c = o.querySelector('.go') || l[0]; if (c) c.classList.add('mi-cur'); if (k !== 'A' || o.querySelector('[data-i]:not([disabled])')) return; }
      if (k === 'A') return Date.now() - o.made < 300 ? null : c && c.click(); if (k === 'B') { var b = o.querySelector('[data-back]'); return b && b.click(); }
      var R = c.getBoundingClientRect(), best = null, bd = 1e9; l.forEach(function (b) { if (b === c) return; var q = b.getBoundingClientRect(), dx = q.left + q.width / 2 - R.left - R.width / 2, dy = q.top + q.height / 2 - R.top - R.height / 2, a = k === 'l' ? -dx : k === 'r' ? dx : k === 'd' ? dy : -dy, s = k === 'l' || k === 'r' ? Math.abs(dy) : Math.abs(dx); if (a < 6) return; if (a + s * 2.5 < bd) { bd = a + s * 2.5; best = b; } });
      if (best) { c.classList.remove('mi-cur'); best.classList.add('mi-cur'); best.scrollIntoView({ block: 'nearest' }); }
    }
    function onKey(e) { var k = KEY[e.key] || KEY[(e.key || '').toLowerCase()]; if (!k) return; e.preventDefault(); e.stopPropagation(); var on = e.type === 'keydown'; if (on && e.repeat) return; key[k] = on; press(k, on); }
    root.addEventListener('keydown', onKey, true); root.addEventListener('keyup', onKey, true);
    // コントローラーは 何台でも。1台を まわして使う時は どれでも動く。人数分つながっている時は、番の人の物だけが動く（X.who）。G.btn の3つ目＝何台目か、4つ目＝左右どちら側か
    //  左右の Joy-Con が1つにまとまった時は、左右を2人で分けて持てるように、右のスティックでも動き、L・R のボタンも 決定になる
    var pads = {}, woke = {}; function pad() {
      var l = X.pads = navigator.getGamepads ? [].filter.call(navigator.getGamepads(), function (q) { return q && q.connected; }) : [], ov = $('.mi-ov'), n1 = S0 ? +S0.n : 1, now = {}, all = {}, lock = !ov && n1 > 1 && l.length >= n1 && G && !G.free && woke[l[X.who].index]; 
      l.forEach(function (p, no) {
        var v = function (i) { return !!(p.buttons[i] && p.buttons[i].pressed); }, x = p.axes[0] || 0, y = p.axes[1] || 0, x2 = p.axes[2] || 0, y2 = p.axes[3] || 0, m = root.Pad && root.Pad.map && root.Pad.map[p.id], n = {}, o = pads[p.index] || {}; if (m == null) { m = amap[p.id]; if (m == null && ov && (v(0) || v(1))) m = amap[p.id] = v(1) ? 1 : 0; } m = m || 0;
        n.A = v(m) || v(4) || v(5) || v(6) || v(7); n.B = v(1 - m); n.l = v(14) || x < -0.5 || x2 < -0.5; n.r = v(15) || x > 0.5 || x2 > 0.5; n.u = v(12) || y < -0.5 || y2 < -0.5; n.d = v(13) || y > 0.5 || y2 > 0.5; n.P = v(9) || v(8); now[p.index] = n; var side = v(5) || v(7) || v(m) || Math.abs(x2) > 0.5 || Math.abs(y2) > 0.5 ? 1 : 0;
        Object.keys(n).forEach(function (k) { if (n[k]) woke[p.index] = true; if (lock && no !== X.who && k !== 'P') return; all[k] = all[k] || n[k]; if (n[k] !== !!o[k]) press(k, n[k], no, side); });
        // 1台を 左右で2人が持つ遊び（G.half）：左と右の「押した」を 別々に見る（同時に押しても 2人とも入る）
        n.hL = v(4) || v(6) || v(12) || v(13) || v(14) || v(15) || Math.abs(x) > 0.5 || Math.abs(y) > 0.5; n.hR = v(0) || v(1) || v(2) || v(3) || v(5) || v(7) || Math.abs(x2) > 0.5 || Math.abs(y2) > 0.5; if (G && G.half && !ov && !stop) { if (n.hL && !o.hL) G.half(0, no); if (n.hR && !o.hR) G.half(1, no); }
      }); pads = now; gp = all;
    }

    // ---- 人数（1〜4人）と、1人ずつの学年。S.n＝人数、S.lv・S.l1〜l3＝学年。前の人数と2人目からの学年は この端末がおぼえる ----
    X.NIN = ['1人《ひとり》目《め》', '2人《ふたり》目《め》', '3人《さんにん》目《め》', '4人《よにん》目《め》']; X.COL = ['#ff7a1a', '#2f7dff', '#16a05a', '#b04fd8']; X.LV = [['k', 'はじめて'], ['a', '1年《ねん》'], ['b', '2年《ねん》'], ['c', '3年《ねん》'], ['d', '4年《ねん》']];
    var TEAM = 'mini-team', S0 = null; function memo(v) { try { if (v) localStorage.setItem(TEAM, JSON.stringify(v)); else return JSON.parse(localStorage.getItem(TEAM)) || {}; } catch (e) { return {}; } }
    X.small = !!opt.small;   // 5・6さい（計算を出さない）：問題だけが ちがう。人数・場所・遊び方・つづきからは 小学生と同じ（本人 2026-12-29）。画面は読み上げる
    // 学年は 選ばせない（本人の依頼 2026-12-28）。1人目＝あそぶページの設定の学年（opt.grade／gradeNow）から始めて、遊びごとに 正誤で上げ下げした段（opt.me のお子さんごとに おぼえる。上は 設定の学年+1まで）。2人目から＝前の時の段、はじめてなら 1人目の設定と同じ
    var LVK = 'mini-lv', HOUR = 36e5; function lvm(v) { var a = {}, k = opt.me || '-'; try { a = JSON.parse(localStorage.getItem(LVK)) || {}; } catch (e) {} if (v) { a[k] = v; try { localStorage.setItem(LVK, JSON.stringify(a)); } catch (e) {} } v = a[k]; return v && v.g === X.grade && v.l ? v : { g: X.grade, l: {} }; }
    X.team = function (S) { S.men = 0; var g = X.small || opt.grade === 0 ? 'k' : 'abcd'.charAt(clamp(X.grade, 1, 4) - 1), m = memo(), l = m.l || [], w = lvm().l[X.pid]; S.lv = g !== 'k' && w && /^[abcd]$/.test(w.lv) ? w.lv : g; S.n = X.n0 = (X.small ? '' : X.n0 || kept(m)) || '1'; for (var i = 1; i < 4; i++) S['l' + i] = !X.small && /^[kabcd]$/.test(l[i]) ? l[i] : g; return S; };   // 5・6さいの端末では、何人目でも 計算の無い段（前の人の段は 引きつがない）
    // 人数：1回 選んだら おぼえて、もう聞かない（場所を選ぶ画面の「かえる」で変えられる）。端末には1時間だけ（次の日に、前の日の人数で始まらないように）
    function kept(m) { return /^[1-4]$/.test(m.n) && Math.abs(Date.now() - m.t) < HOUR ? String(m.n) : ''; } X.nOk = !!kept(memo()); function putN(n) { X.n0 = String(n); X.nOk = true; var m = memo(); m.n = +n; m.t = Date.now(); memo(m); }
    X.rows = function () { return [['人数《にんずう》', 'n', [1, 2, 3, 4].map(function (i) { return [String(i), i + ['', '人《ひとり》', '人《ふたり》', '人《さんにん》', '人《よにん》'][i], '<i class="mi-hito">' + X.COL.slice(0, i).map(function (c) { return '<u style="--c:' + c + '"></u>'; }).join('') + '</i>']; })]]; };   // 3つ目＝絵（字が読めなくても 人数が分かる）
    X.lv = function (S, i) { return i ? S['l' + i] : S.lv; };
    // 1回遊ぶごとに、その人の正誤のならびで 次の段を決める：5問つづけて合えば1つ上、2問つづけて外れて 半分も合わなければ1つ下
    X.next = function (lv, l) { var o = 'abcd', i = o.indexOf(lv), n = l.length, up = n > 4 && l.slice(-5).every(Boolean), dn = n > 3 && !l[n - 1] && !l[n - 2] && l.filter(Boolean).length * 2 < n; return i < 0 ? lv : o.charAt(clamp(i + (up ? 1 : dn ? -1 : 0), 0, 3)); };
    // 2人目から：だれが来るか分からないので、「はじめて」（計算の無い段）まで下がり、5問つづけて合えば 1年へ上がる。3問より多くて 1つも合わなければ 2つ下
    X.next2 = function (lv, l) { var y = X.next(lv, l), dn = y < lv || lv === 'a' && l.length > 3 && !l[l.length - 1] && !l[l.length - 2] && l.filter(Boolean).length * 2 < l.length, o = 'kabcd'; if (lv === 'k') return l.length > 4 && l.slice(-5).every(Boolean) ? 'a' : 'k'; return dn ? o.charAt(Math.max(0, o.indexOf(lv) - (l.some(Boolean) ? 1 : 2))) : y; };
    function hits(log, i) { return log.filter(function (x) { return !(x.q && x.q.kami) && (x.q ? x.q.w || 0 : x.who || 0) === i; }).map(function (x) { return !!(x.q ? x.ok : x.gold); }); }
    function adapt(log) {
      if (X.small || !S0 || !log) return; for (var i = 1; i < +S0.n; i++) S0['l' + i] = X.next2(S0['l' + i], hits(log, i)); if (+S0.n > 1) { var m = memo(); m.l = ['', S0.l1, S0.l2, S0.l3]; memo(m); }
      var h = hits(log, 0), v = lvm(), w = v.l[X.id] || { a: [] }, up = 'abcd'.charAt(clamp(X.grade, 0, 3)); if (S0.lv === 'k' || !h.length) return; w.a = (w.lv === S0.lv || !w.lv ? w.a : []).concat(h.map(Number)).slice(-8); var y = X.next(S0.lv, w.a); if (y > up) y = S0.lv; if (y !== S0.lv) w.a = []; S0.lv = w.lv = y; v.l[X.id] = w; lvm(v);
    }
    // ゲームの始め：人数と、だれから始めるか（つづきからの時は 前のまま）
    X.begin = function (S, st) { X.u = yomi && yomi.u || Date.now().toString(36) + Math.random().toString(36).slice(2, 6); yomi = null; kai++; if (!opt.san || !opt.san.tome()) monK = kai; kek = false; S0 = S; var n = +S.n; return { n: n, st: st != null ? st : n > 1 ? Math.floor(Math.random() * n) : 0 }; };
    X.who = 0; X.turn = function (i, sec) { X.who = i; if (!S0 || +S0.n < 2) return; el.querySelectorAll('.pt-s>div').forEach(function (d, k) { d.classList.toggle('on', k === i); }); X.msg('<i class="mi-no" style="--c:' + X.COL[i] + '">' + (i + 1) + '</i> ' + X.NIN[i] + 'の番《ばん》', 'ok dg', sec || 1.3); };
    // 点の札：v＝1人ずつの点、u＝点の言葉（★ など）、tail＝うしろに付ける物
    X.heads = function (v, u, tail) { var h = X.$('.pt-s'), n = v.length; if (!h) { h = document.createElement('div'); h.className = 'pt-s'; X.hud.appendChild(h); } h.classList.toggle('many', n > 2); h.innerHTML = v.map(function (x, i) { return '<div class="' + (n > 1 && i === X.who ? 'on' : '') + '" style="--c:' + X.COL[i] + '">' + (n > 1 ? '<i class="mi-no">' + (i + 1) + '</i>' : '') + '<b>' + x + '</b><small>' + F(typeof u === 'function' ? u(i) : u) + '</small></div>'; }).join('') + (tail || ''); return h; };
    X.mine = function (q, i) { q.w = i; q.two = i > 0; return q; };                     // だれの問題か（2人目からは 記録とコインに入れない）
    X.stars = function (log, i) { return log.filter(function (x) { return x.ok && (x.q.w || 0) === i; }).length; };
    // 3〜4人と、学年のちがう2人の時の おたのしみルーレット：年の差があっても だれでも勝つことがあるように、後ろの人ほど 大きい数が出やすい
    X.wheel = function (v) { var hi = Math.max.apply(null, v), u = Math.max(1, Math.round((hi - Math.min.apply(null, v)) / 4)); return v.map(function (x) { return x < hi ? [0, u, 2 * u, hi - x + 2 * u] : [0, u, u, 2 * u]; }); };   // いちばんの人が勝つのは だいたい半分弱、いちばん後ろの人でも 6回に1回（test/wheel.js）
    X.spin = function (v, u) {
      var w = X.wheel(v), ord = v.map(function (_, i) { return i; }).sort(function (a, b) { return v[a] - v[b] || a - b; }), add = v.map(function () { return null; });
      return new Promise(function (ok) {
        var o = X.ov('<div class="mi-pn mi-whl"><h2>おたのしみルーレット</h2><div>' + v.map(function (x, i) { return '<p style="--c:' + X.COL[i] + '" data-r="' + i + '"><i class="mi-no">' + (i + 1) + '</i><span>' + x + u + '</span><b>＋？</b></p>'; }).join('') + '</div><div class="mi-c"><button class="go"></button></div></div>'), go = o.querySelector('.go'), k = 0, busy = false;
        function next() { busy = false; o.made = Date.now(); if (k >= ord.length) { go.innerHTML = F('結果《けっか》を 見《み》る'); go.disabled = false; return; } go.disabled = false; go.innerHTML = F('<i class="mi-no" style="--c:' + X.COL[ord[k]] + '">' + (ord[k] + 1) + '</i> が まわす！'); o.querySelectorAll('[data-r]').forEach(function (p) { p.classList.toggle('on', +p.dataset.r === ord[k]); }); }
        go.onclick = function () { if (busy) return; if (k >= ord.length) { X.off(); return ok(add); } busy = true; go.disabled = true; var i = ord[k++], b = o.querySelector('[data-r="' + i + '"] b'), c = 0, last = Math.floor(Math.random() * w[i].length); (function f() { var stopNow = c > 11, j = stopNow ? last : c % w[i].length; b.innerHTML = '＋' + w[i][j] + F(u); X.tone(500 + j * 90, 0.05, 0.08, 'triangle'); if (stopNow) { add[i] = w[i][last]; b.classList.add('f'); X.snd('get'); return X.later(next, 350); } c++; X.later(f, 55 + c * 12); })(); };
        next();
      });
    };
    // 終わり：o＝{ game, t 1人の時の題名, medal, v 1人ずつの点, u 点の言葉, sub 1人ずつの一言, more 下に足す文, right, total, … }。もう1回なら true
    X.done = async function (o) {
      var n = o.v.length, v = o.v.slice(), add = n > 2 || n === 2 && X.lv(S0, 0) !== X.lv(S0, 1) ? await X.spin(v, o.u) : null, sum = v.map(function (x, i) { return x + (add ? add[i] : 0); }), hi = Math.max.apply(null, sum), win = sum.map(function (x, i) { return i; }).filter(function (i) { return sum[i] === hi; }), t = n < 2 ? o.t : win.length === n ? '引《ひ》き分《わ》け！' : win.map(function (i) { return X.NIN[i]; }).join('と ') + 'の勝《か》ち！'; if (n > 1) { X.who = win[0]; X.snd('friend'); }
      var h = '<div class="bw-res">' + sum.map(function (x, i) { return '<div class="' + (n > 1 && win.indexOf(i) >= 0 ? 'win' : '') + '" style="border-color:' + X.COL[i] + '">' + (n > 1 ? '<i class="mi-no" style="--c:' + X.COL[i] + '">' + (i + 1) + '</i>' : '<span>' + o.medal + '</span>') + (o.sub ? '<span class="s">' + o.sub[i] + '</span>' : '') + (add ? '<span class="s">' + v[i] + '＋' + add[i] + '</span>' : '') + '<b>' + x + o.u + '</b></div>'; }).join('') + '</div><p>' + (o.more || '') + (n > 1 && o.total !== 0 ? (o.more ? '<br>' : '') + '（コインは 1人《ひとり》目《め》の分《ぶん》）' : '') + '</p>';
      o.score = o.v[0]; delete o.t; return X.result(t, h, o);
    };
    // つづきから：遊びが 区切りごとに X.mark({…}) で途中を置く。外から X.snap() で読み、Mini.open({ from }) で戻す（遊びは X.re を見て、そこから始める）
    //  yomi＝「つづきから」を押して、遊びが始まるまで（読みこみ中）の 前の分。この間に出ても、前の分が そのまま残る。残した続きを消すのは、終わりの画面（X.result）と「はじめから」だけ
    var yomi = null; X.mark = function (o) { yomi = null; X.st = JSON.parse(JSON.stringify(o)); if (X.st && !X.st.log) X.st.log = JSON.parse(JSON.stringify(X.log || [])); };
    X.snap = function () { if (X.kept || X.from || yomi) return X.kept || X.from || yomi; return G && X.id && X.st ? { id: X.id, u: X.u, small: X.small, S: Object.assign({}, G.S), st: X.st, right: X.sofar(), paid: Math.max(0, -(X.base || 0)), n: X.res0 && JSON.stringify(X.st) === X.res0 ? X.resN : 0 } : { id: null }; };   // 選ぶ画面・終わりの画面では id が null。「はじめから／つづきから」を選ぶまでは、前の分をそのまま返す

    // 途中で「もどる」「ホーム」を押した時の続き（本人の依頼 2026-12-28）：遊びごとに opt.noko（get(id)・put(id, f)・del(id)。その日だけ）へ置き、次に同じ遊びを押すと「つづきから」。
    //  そこまでの分のコインは もどる時に渡すので、渡した数を paid に書き、続きでは その分を引く（X.base がマイナス）。
    //  n＝前の「つづきから」から 区切りが1つも進まないまま もどった回数。1回以上なら、つづきからでも 問題を解いてから始める（同じ所を ただで何度も遊べないように）。1人1台で つながっている時は 残さない
    function sunda(u) { return !!(u && opt.noko && opt.noko.sunda && opt.noko.sunda(u)); }   // u＝回の番号。同じ記録を2つの画面で開いて、もう片方で終わりまで遊んだ回なら true（続きを置き直さない・もう一度は払わない）
    function nokoOk() { try { var f; if (!opt.noko || G && G.net) return null; f = X.kept || X.from || X.snap(); return f && f.id && f.st && !sunda(f.u) ? f : null; } catch (e) { console.error(e); return null; } }   // ここで失敗しても、もどるは止めない
    X.noko = function () { var k = X.kept || X.from, f = nokoOk(); if (!f) return false; if (!k) f = Object.assign({}, f, { paid: (f.paid || 0) + f.right - Math.max(0, X.base || 0), right: 0, n: yomi ? 0 : JSON.stringify(f.st) === X.res0 ? (f.n || 0) + 1 : 0 }); try { opt.noko.put(f.id, f); } catch (e) { return false; } return true; };
    function nokoGet(id) { try { return opt.noko && opt.noko.get(id) || null; } catch (e) { return null; } }
    function nokoDel(id, u) { try { if (opt.noko) opt.noko.del(id, u); } catch (e) {} }

    // ---- 選ぶ画面・知らせ ----
    // 指でさわった中で1回だけ 声の口を開けておく（iPad の Safari は、はじめの声が さわった直後でないと 出ないことがあるため。音は出ない）
    var woken = false; function wake() { if (woken || !VOICE.ok()) return; woken = true; try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'ja-JP'; speechSynthesis.speak(u); } catch (e) {} }
    X.off = function () { var o = $('.mi-ov'); if (o) o.remove(); };
    X.ov = function (html, cls) { X.off(); quiet(); key = {}; var o = document.createElement('div'); o.className = 'mi-ov ' + (cls || ''); o.innerHTML = F(html); o.made = Date.now(); el.appendChild(o); if (X.small && !o.querySelector('.mi-hub,.an')) X.later(function () { if (o.isConnected && !stop) X.read(); }, 500); o.addEventListener('click', function (e) { if (Date.now() - o.made < 300 && e.isTrusted) { e.stopPropagation(); return; } if (e.target.closest('button')) { if (SND) SND.unlock(); wake(); X.snd('tap'); } }, true); return o; };   // 出てすぐは受けない（前の画面の連打で 押してしまわないように）
    X.row = function (n, k, l, v) { return '<div class="mi-row" data-r="' + k + '"><span>' + n + '</span><div' + (l.length > 5 ? ' class="w"' : '') + '>' + l.map(function (x) { var on = String(x[0]) === String(v); return '<button data-k="' + k + '" data-v="' + x[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + (x[2] || '') + x[1] + '</button>'; }).join('') + '</div></div>'; };
    // 遊びの最初の画面：rows＝[[見出し, 名前, [[値, 文字]…]]…]、S＝選んだ値を入れる所
    //  順番（本人の決定 2026-12-28）：説明（setsumei。一覧で押した時）→ 人数など → 場所 → 問題（opt.pay）→ 遊び。学年の行は出さない。人数は おぼえていれば聞かないので、選ぶ物が無い遊びは この画面ごと出ない
    X.menu = function (t, lead, rows, S, more) { yaru = kek = false;   // more＝[[名前, 言葉, 押した時, 問題の前に聞く事（Promise。false＝もどる）]]：もう1つの遊び方のボタン（隠して出る。使えると分かった時に 遊びの側が hidden を外す）
      X.lead = F(lead).replace(/<rt>.*?<\/rt>/g, '').replace(/<br>/g, '。').replace(/<[^>]*>/g, ''); more = more || []; S0 = S;
      rows = rows.filter(function (r) { return !/^l[v1-3]$/.test(r[1]) && !(X.small && r[3] === 'toi'); });   // r[3]＝'toi' は 問題の中身を選ぶ行（いくつとび）。5・6さいには出さない
       var nin = rows.some(function (r) { return r[1] === 'n'; }), re = function (S1) { Object.keys(S).forEach(function (k) { if (S1 && S1[k] != null) S[k] = S1[k]; }); if (X.small) S.lv = S.l1 = S.l2 = S.l3 = 'k'; if (G && G.pick) G.pick(S); };
      if (X.small) X.nOk = false; if (nin && X.nOk) S.n = X.n0;   // 5・6さいは、前の人数のまま始めず 毎回たしかめる（字で「かえる」に気づけないので）
      function go() { return new Promise(function (ok) { X.hud.innerHTML = ''; X.off(); if (nin) putN(S.n); pay(function () { psb(); ok(); }, function () { (opt.only ? close : hub)(); }); }); }
      function basho(top, all) { return where(S, top, nin && function () { menu(true).then(top.ok); }).then(function (y) { return !y ? all() : naka(S).then(go); }); }
      function menu(force) {
        var l = rows.filter(function (r) { return r[1] !== 'n' || force || !X.nOk || more.length; }), top = { ok: null }; if (!l.length && !more.length) return new Promise(function (ok) { top.ok = ok; basho(top, null).then(ok); });
        return new Promise(function (ok) {
          top.ok = ok; top.back = true; X.hud.innerHTML = ''; var o = X.ov('<div class="mi-pn"><h2>' + t + '</h2>' + l.map(function (r) { return X.row(r[0], r[1], r[2], S[r[1]]); }).join('') + '<p>' + lead + '</p><div class="mi-c"><button data-back data-bk>もどる</button>' + more.map(function (m) { return '<button' + (m.on ? '' : ' hidden') + ' data-m="' + m[0] + '">' + m[1] + '</button>'; }).join('') + '<button class="go">スタート</button></div></div>');
          function nin1() { rows.forEach(function (r) { var e = r[3] === 'nin' && o.querySelector('[data-r="' + r[1] + '"]'); if (e) e.hidden = +S.n < 2; }); } nin1();   // r[3]＝'nin' は 2人からの時だけ 出す行
          more.forEach(function (m) { o.querySelector('[data-m="' + m[0] + '"]').onclick = function (e) { e.stopPropagation(); X.off(); (m[3] ? m[3]() : Promise.resolve(true)).then(function (y) { if (!y) return menu(force).then(ok); pay(m[2], function () { menu(force).then(ok); }); }); }; });
          o.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || e.isTrusted && Date.now() - o.made < 300) return; if (b.dataset.k) { S[b.dataset.k] = b.dataset.v; if (X.small) X.tell(b.innerHTML); [].forEach.call(b.parentNode.children, function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); nin1(); if (G && G.pick) G.pick(S); } else if (b.dataset.back != null) (opt.only ? close : hub)(); else if (b.classList.contains('go')) { X.off(); if (nin) putN(S.n); basho(top, function () { return menu(force || l.some(function (r) { return r[1] === 'n'; })); }).then(ok); } });
        });
      }
      var f = X.from; X.from = null; if (!f || !f.st || X.small && !(f.small && f.S && f.S.lv === 'k')) return menu();
      X.kept = f; return new Promise(function (ok) {   // つづきから（問題は 前に解いてあるので 出さない）
        X.hud.innerHTML = ''; var S1 = Object.assign({}, S), o = X.ov('<div class="mi-pn"><h2>' + t + '</h2><p>前《まえ》の つづきから できるよ</p><div class="mi-c"><button data-back data-bk>もどる</button><button data-new>はじめから</button><button class="go">つづきから</button></div></div>');
        o.querySelector('.go').onclick = function () { (f.n > 0 ? pay : function (go) { if (!tome(X.id, f)) go(); })(function () { X.kept = null; yomi = f; re(f.S); X.re = JSON.parse(JSON.stringify(f.st)); X.st = f.st; X.res0 = JSON.stringify(f.st); X.resN = 0; X.base = -(f.paid || 0); X.off(); men(S).then(function () { psb(); ok(); }); }, function () { (opt.only ? close : hub)(); }); };
        o.querySelector('[data-bk]').onclick = function () { X.kept = f; X.noko(); if (opt.only) return close(); was = ''; X.id = null; hub(); X.tobira(f.id); X.kept = f; }; o.querySelector('[data-new]').onclick = function () { X.kept = X.re = X.st = null; nokoDel(f.id, f.u); X.base = f.right || 0; re(S1); X.off(); menu().then(ok); };
      });
    };
    // ---- 面（あそぶ場所）：遊びが men(面, 番号) を持っていれば、始める前に 絵で選ぶ。はじめから 全部えらべる。終わりまで遊んだ面には はなまる（この端末がおぼえる）。表と景色は men.js ----
    var GOT = 'mini-men', menNow = -1, HANA = '<svg class="mi-hana" viewBox="0 0 60 60" aria-label="はなまる"><path d="M30 4c6-5 14 0 13 7 7-1 13 7 8 13 6 4 4 14-3 15 2 7-6 13-13 9-3 7-13 7-15 0-7 4-15-3-12-10-7-2-8-12-1-15-4-7 3-14 10-12 0-7 8-11 13-7z" fill="#fff" stroke="#ff4d4d" stroke-width="4" stroke-linejoin="round"/><path d="M30 20a10 10 0 1 1-10 10c0-9 6-15 14-15" fill="none" stroke="#ff4d4d" stroke-width="4" stroke-linecap="round"/></svg>';
    function got(v) { try { if (v) localStorage.setItem(GOT, JSON.stringify(v)); else return JSON.parse(localStorage.getItem(GOT)) || {}; } catch (e) { return {}; } } X.menGot = got; var menW = false;
    function menL() { return G && G.men && root.Men && Men.MEN[X.id] || null; }
    function men(S) {   // 選んだ面の景色と しかけにする。読めなかったら はじめの面で遊ぶ
      var l = menL(); if (!l) return Promise.resolve(); S.men = clamp(Math.floor(+S.men) || 0, 0, l.length - 1); if (menNow === S.men) return Promise.resolve(); var my = gen, i = S.men; menW = true; wait(true);
      return Promise.race([Promise.resolve(G.men(l[i], i)), new Promise(function (_, ng) { setTimeout(function () { ng(new Error('men: おそい')); }, 15000); })]).catch(function (e) { console.error(e); S.men = i = 0; return G && G.men(l[0], 0); }).then(function () { if (dead || my !== gen) return new Promise(function () {}); menW = false; menNow = i; yukas.forEach(function (m) { m.step(); }); wait(false); });
    }
    var yukas = []; X.setMen = men;
    // 床の絵：w 幅、q {row, deep, stand}。読めなかった時は 空の入れ物。put(x, y, z, 倍率) と step(名前) を持つ
    X.yuka = function (w, q) { var T = X.T3, m = root.Yuka && root.MiniBun ? Yuka.make(T, null, w, q) : new T.Object3D(); m.put = function (x, y, z, s) { m.position.set(x, y, z); m.scale.setScalar(s || 1); return m; }; m.step = function (n) { var y = m.set && MiniBun.yuka(X.id, X.small, n); if (m.set) m.set(y); m.t = y ? y.t : ''; return m; }; yukas.push(m); return m; };
    function where(S, top, nin) {   // top.back＝もどるで 1つ前の画面へ（false を返す）。無ければ 一覧へ。nin＝人数を変える時（小さいボタンを出す）
      var l = menL(); if (!l) return Promise.resolve(true); var d = got()[X.id] || [], nx = l.findIndex(function (_, i) { return !d[i]; }); if (nx < 0) nx = (+S.men + 1) % l.length;
      return new Promise(function (ok) {
        X.hud.innerHTML = ''; var o = X.ov('<div class="mi-pn mi-men"><h2>どこで あそぶ？</h2><div class="mi-ml noic">' + l.map(function (m, i) { return '<button data-m="' + i + '" class="' + (i === nx ? 'nx' : '') + '"><img src="' + BASE + 'img/men/' + X.id + '_' + m.id + '.webp' + VER + '" alt=""><span>' + m.n + '</span>' + (d[i] ? HANA : '') + '</button>'; }).join('') + '</div><div class="mi-c"><button data-back data-bk>もどる</button>' + (nin ? '<button class="mi-nin" data-nin>' + X.rows()[0][2][+S.n - 1][2] + X.rows()[0][2][+S.n - 1][1] + 'で あそぶ<b>かえる</b></button>' : '') + '</div></div>'); if (nin) o.querySelector('[data-nin]').onclick = function () { X.off(); nin(); };
        o.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { S.men = +b.dataset.m; X.off(); men(S).then(function () { ok(true); }); }; });
        o.querySelector('[data-bk]').onclick = function () { if (top.back && !X.kept) { X.off(); return ok(false); } (opt.only ? close : hub)(); };
      });
    }
    function hanamaru() { var l = menL(), g, d; if (!l || !G.S) return ''; g = got(); d = g[X.id] || []; if (d[+G.S.men]) return ''; for (var i = 0; i < l.length; i++) d[i] = d[i] ? 1 : 0; d[+G.S.men] = 1; g[X.id] = d; got(g); return '<p class="mi-hm">' + HANA + (d.every(Boolean) ? 'ぜんぶの ばしょに はなまる！' : '「' + l[+G.S.men].n + '」に はなまる！') + '</p>'; }
    // 遊びの説明（やること・うごかしかたを、手本と声で。部品は ../js/annai.js、文は bun.js）。文の無い遊びは、そのまま始まる
    function talk(id, S) { var g = tiles().filter(function (x) { return x.id === id; })[0], b = g && root.MiniBun && MiniBun.of(g.id, X.small, S ? +S.n || 1 : 1, S); return b && root.Annai ? { id: g.id + (X.small ? '_k' : ''), me: opt.me, t: g.n, nin: root.Tobira ? Tobira.row(g.id, X.small) : '', img: BASE + 'img/' + g.id + '.webp' + VER, dou: root.MiniDouga && !(/^shima/.test(g.id) && !X.small && !opt.kami) && !(S && (MiniBun.KAWARU[g.id] || []).indexOf(+S.men) >= 0) ? MiniDouga.of(g.id, X.small, BASE, function (t) { return MiniBun.chi(g.id, S, t); }) : null, te: b.te, goal: b.goal, how: b.how, more: b.more, ov: X.ov, F: F, still: X.still, ato: opt.only ? 'もどる' : 'ほかを みる' } : null; }
    // 一覧で押した時：説明を見て、やるかどうかを決める。3回遊んだ遊びは すぐ始まる
    // 3Dの遊び（SAN）は、opt.san があれば紙の時間がある時だけ（ui.js の mon3）。だめな時は一覧の上に わけを出して true。f＝前の続き（なくさずに置いておく）
    function tome(id, f) { if (!opt.san || !SAN[id] || !opt.san.tome()) return false; if (f && f.st) { X.from = f; X.noko(); X.from = null; } if (!$('.mi-hub')) hub(); if (X.tobira) X.tobira(id); quiet(); Promise.resolve(opt.san.mon(id)).catch(function (e) { console.error(e); }); return true; }
    function setsumei(id, force, more) { if (!more && !force && tome(id)) return; var q = talk(id, { n: X.n0 || 1 }), my = gen; if (!q) return more ? (erabu(id, doko), opt.onMore(id), close()) : play(id); if (!more && (force || !Annai.known(q))) load(LIST.filter(function (x) { return x.id === id; })[0]).catch(function () {}); return Annai.kime(q, force).then(function (y) { if (dead || my !== gen) return; if (y) return more ? (erabu(id, doko), opt.onMore(id), close()) : play(id); if (opt.only) return close(); var f = X.kept; hub(); X.kept = f; }); }
    // 場所で する事が変わる遊び（MiniBun.KAWARU の 面の番号）は、そこを選んだ時に その場所の説明も1回だけ
    function naka(S) { var q = root.MiniBun && (MiniBun.KAWARU[X.id] || []).indexOf(+S.men) >= 0 ? talk(X.id, S) : null, my = gen; if (!q) return Promise.resolve(); q.id += '_' + S.men; return Annai.naka(q).then(function (y) { if (dead || my !== gen) return new Promise(function () {}); if (!y) { (opt.only ? close : hub)(); return new Promise(function () {}); } }); }
    // ひと休みの「あそびかた」：札を見せて、ひと休みの画面 o へもどる
    function howto(o) { var b = o.querySelector('[data-an]'), q = b && G && talk(X.id, G.S); if (!b) return; if (!q) { b.remove(); return; } b.onclick = function () { o.remove(); Annai.again(q).then(function () { if (dead) return; o.made = Date.now(); el.appendChild(o); }); }; }
    X.play0 = function () { psb(); }; X.yaru = function () { return yaru && !stop && !dead; }; X.erabi = function () { yaru = kek = false; };   // yaru＝遊んでいる最中か（遊んだ秒を足してよいか）。始まり＝psb（X.menu で選び終わった時・X.play0）、終わり＝X.result の2か所だけで決め、遊びの mode は見ない。X.menu の後に まだ選ぶ画面がある遊び（海）は、そこで X.erabi() を呼び、始まったら X.play0()
    var yaru = false; function psb() { paid = false; yaru = true; X.hud.innerHTML = '<button class="mi-ps" aria-label="止める"><svg viewBox="0 0 24 24" fill="#2b2340"><rect x="4" y="3" width="6" height="18" rx="1.5"/><rect x="14" y="3" width="6" height="18" rx="1.5"/></svg></button>'; $('.mi-ps').onclick = function () { pause(); }; if (!talk(X.id, G && G.S)) return; var b = document.createElement('button'); b.className = 'mi-as'; b.setAttribute('aria-label', 'あそびかた'); b.innerHTML = '<svg viewBox="0 0 24 24"><rect x="1.5" y="4" width="21" height="16" rx="3.5" fill="#d6336c"/><path d="M9.5 8.2v7.6l6.6-3.8z" fill="#fff"/></svg>あそびかた'; b.onclick = function (e) { e.stopPropagation(); b.blur(); mite(); }; $('.mi-ps').after(b); }
    // 遊んでいる最中に「あそびかた」を見直す（本人 2026-12-28）：押すと 遊びが止まって すぐ説明が出る。「つづける」で その続きから。問題や えらぶ画面の途中なら、それは よけておいて 元にもどす
    function mite() {
      var ask = $('.mi-ov'), q = G && talk(X.id, G.S); if (stop || !q || kamiW || ask && !ask.classList.contains('low') || !$('.mi-ps')) return; stop = true; quiet(); if (ask) ask.remove(); if (BGM && BGM.hush) BGM.hush(true); if (G.pause) G.pause(true); if (SND) SND.unlock(); X.snd('tap');
      Annai.again(q).then(function () { if (dead) return; if (ask) { ask.made = Date.now(); el.appendChild(ask); } stop = false; if (BGM && BGM.hush) BGM.hush(false); if (G && G.pause) G.pause(false); });
    }
    X.msg = function (h, cls, sec) { var m = $('.mi-msg'); if (m) m.remove(); m = document.createElement('div'); m.className = 'mi-msg mi-out show ' + (cls || ''); m.style.setProperty('--d', (sec || 1.6) + 's'); m.innerHTML = F(h); m.setAttribute('role', 'status'); el.appendChild(m); m.addEventListener('animationend', function () { m.remove(); }); };
    // ---- 指の手本（5・6さい）：字を読まなくても 次にする事が分かるように、指の絵と声で見せる ----
    //  G.guide() が いま する事を返す：{ k 種類, el 押す物 か at [x, y] か path [[x, y], …]（画面の画素）, say 読む文, late: true なら はじめから出さず 止まった時だけ }。無ければ null
    //  once: true＝答えが見えてしまう手本なので、はじめの1回だけ。答えは教えない（数が合ったかどうかで 指す所を変えない）
    //  その種類が はじめての時は すぐ、2回目からは 6秒 手が止まった時だけ出す。さわると消える
    X.px = function (x, y, z) { var v = new T3.Vector3(x, y, z).project(cam); return [(v.x + 1) / 2 * X.w, (1 - v.y) / 2 * X.h]; };
    X.tell = function (s) { if (!s || !VOICE.ok()) return; quiet(); s = clean(F(s).replace(/<rt>.*?<\/rt>/g, '').replace(/<[^>]*>/g, '')); if (Y) Y.say([{ t: s, el: null }]); else VOICE.say(s, function () {}); };
    var hd = null, idle = 0, known = {}, said = {}, HAND = '<svg viewBox="0 0 48 60"><path d="M17 34V9a5 5 0 0 1 10 0v17l12 3c4 1 6 4 5 8l-3 13c-1 4-4 6-8 6H22c-3 0-5-1-7-4L5 38c-2-4 3-8 7-5z" fill="#fff" stroke="#2b2340" stroke-width="3" stroke-linejoin="round"/></svg>';
    function mid(e) { var r = e.getBoundingClientRect(), q = el.getBoundingClientRect(); return [r.left + r.width / 2 - q.left, r.top + r.height * 0.45 - q.top]; }
    function unhand() { if (hd) hd.e.remove(); hd = null; }
    function goal() {
      var o = $('.mi-ov'), b; if (!o) return G && G.guide ? G.guide() : null; if (o.querySelector('[data-end],.mi-hub')) return null; if (o.querySelector('.mi-men')) return { k: 'men', el: o.querySelector('.nx'), late: true, say: 'あそびたい ところを おしてね' }; if (o.querySelector('[data-new]')) return { k: 'tsuzuki', el: o.querySelector('.go'), late: true, say: 'つづきから できるよ' }; if (o.querySelector('[data-bk]')) return X.st ? null : G && G.mode && G.mode() === 'menu' && o.querySelector('.go') ? { k: 'start', el: o.querySelector('.go'), late: true, say: o.querySelector('[data-k=n]') ? 'なんにんで あそぶ？ えらんだら、スタートを おしてね' : 'スタートを おしてね' } : null;
      b = o.querySelector('.rl-coins button:not([disabled])'); if (b) return { k: 'pay', path: [mid(b), mid(o.querySelector('.go'))], late: true };
      b = [].slice.call(o.querySelectorAll('[data-i]:not([disabled])')); if (b.length) return X.still ? null : { k: 'ask', path: b.map(mid), late: true };   // 答えは教えない：3つを 順になでるだけ
      b = o.querySelector('.go:not([disabled])'); return b ? { k: 'go', el: b, late: true } : null;
    }
    function guide(dt) {
      if (!X.small) return; idle += dt; if ($('.mi-vo.on')) idle = Math.min(idle, 4); var g = null; try { g = goal(); } catch (e) { console.error(e); } if (g && (g.once && known[g.k] || !g.el && !g.at && !(g.path && g.path.length))) g = null; if (!g) { unhand(); idle = Math.min(idle, 3); return; }
      if (hd && hd.k !== g.k) { unhand(); idle = 0; } if (idle < (known[g.k] || g.late ? 6 : 0.9)) return;
      var p = g.path || [g.el ? mid(g.el) : g.at]; if (!hd) { hd = { k: g.k, t: 0, e: document.createElement('div') }; hd.e.className = 'mi-hand'; hd.e.innerHTML = HAND; el.appendChild(hd.e); if (g.say && !(X.now - said[g.k] < 8)) { said[g.k] = X.now; X.tell(g.say); } }
      hd.t += dt; var n = p.length, sec = n > 1 ? Math.max(1.3, n * 0.45) : 1.1, u = hd.t % (sec + 0.7), a = Math.min(1, u / sec), x, y, s = 1; if (X.still) a = 0;
      if (n > 1) { var f = a * (n - 1), i = Math.min(n - 2, Math.floor(f)), r = f - i; x = p[i][0] + (p[i + 1][0] - p[i][0]) * r; y = p[i][1] + (p[i + 1][1] - p[i][1]) * r; } else { x = p[0][0]; y = p[0][1]; if (!X.still) { s = 1 + 0.22 * Math.abs(Math.cos(a * Math.PI)); } }
      hd.e.style.transform = 'translate(' + (x - 24).toFixed(1) + 'px,' + (y - 6).toFixed(1) + 'px) scale(' + s.toFixed(3) + ')'; hd.e.style.opacity = !X.still && n > 1 && u > sec + 0.35 ? 0 : 1;
    }
    X.nudge = function (k) { known[k] = false; idle = 0; };
    function touched() { if (hd) known[hd.k] = true; else { var g = X.small && goal(); if (g) known[g.k] = true; } unhand(); idle = 0; } el.addEventListener('pointerdown', touched, true);
    X.tip = function (h) { var m = $('.mi-tip'); if (m) m.remove(); if (!h) return; m = document.createElement('div'); m.className = 'mi-tip'; m.innerHTML = F(h); X.hud.appendChild(m); };
    // ---- 問題：時間は計らない。q＝{ q: 式, a, c: 4つ, lead: 場面の文, pic: まちがえたときに見せる絵（HTML）, see: 記録とプリント用の絵（js/quiz.js と同じ形）, full: 答えの入った式, step, k }。1回目で合ったら true ----
    // 遊びの途中の問い。小学生の1人目には、宿題（紙）の問題を かわりに出す（本人の依頼 2026-12-28）：opt.kami() → 解き終わったら { ok }、出せる紙が無ければ null（その時は 今までの問い）。記録とコインは opt.kami の側がする
    var kamiW = false;
    X.ask = function (q, log) {
      if (!opt.kami || X.small || (q.two || q.w > 0) && !(opt.hima && opt.hima())) return X.ask0(q, log); var my = gen; quiet(); X.off(); kamiW = true;   // 待つ間は「もどる」と ひと休みを止める（紙の画面が 上に出ている）
      return Promise.resolve().then(function () { return opt.kami({ id: X.id, stop: 'もどる' }); }).catch(function (e) { console.error(e); return null; }).then(function (r) { kamiW = false; if (dead || my !== gen) return new Promise(function () {}); if (r && r.quit) { leave(); return new Promise(function () {}); }   // 問題の「もどる」：一覧へ。問題は tochu.js が、遊びは noko が残す
        if (!r) return X.ask0(q, log); if (log) log.push({ q: { k: 'kami', step: null, w: q.w, two: q.two, kami: true, hm: r.hm }, ok: !!r.ok }); return !!r.ok; });
    };
    // 問題だけを先に見せる（冒険・レースと同じ決まり。opt.yomu＝{ wait, pace, look, waku, log, say }、無ければ何もしない）：はじめは「わかった！」だけを出し、押すと答えの札が出る。罰や時計は見せない
    // o＝問題の箱、box＝問題の文、w＝何人目（0 から）、n＝同じ問題の何回目の答えか（1 から）、q.mieru＝札を見ないと考えられない（はじめから出す）。返す物の shut＝まだ押せない、done(合ったか)＝答えを数える（問題が出てからの秒で、読まずに押したかを見る）。2人目からの答えは 記録に入れない
    X.yomu = function (q, o, box, w, n) {
      var lead = o.querySelector('.mi-lead'), Y0 = !X.small && !(w && S0 && X.lv(S0, w) === 'k') && opt.yomu, t = Date.now(), r = { shut: false, done: function () {} }, W = null, z = { q: clean((lead ? words(lead) + '。' : '') + words(box)), c: (q.c || []).map(function (c) { return String(c).replace(/《[^》]*》/g, ''); }), k: q.k || clean((lead ? words(lead) + '。' : '') + q.q) + '|' + (q.a || ''), sub: 'mini' }, ans = o.querySelector('.mi-ans'); if (!Y0) return r;
      r.done = function (ok) { if (!w) try { Y0.log(z, ok, (Date.now() - t) / 1000, n || 1); } catch (e) { console.error(e); } };
      try { W = q.mieru || !ans || n > 1 ? null : w ? Y0.look(z) ? null : { cap: 45 } : Y0.wait(z, 1); } catch (e) { console.error(e); } if (!W) return r;
      r.shut = true; var pn = o.querySelector('.mi-pn'), my = gen; pn.classList.add('yom'); if (W.voice) { quiet(); try { Y0.say(z, box); } catch (e) {} }
      Y0.waku(ans, W.cap, function () { r.shut = false; r.at = Date.now(); pn.classList.remove('yom'); if (!dead && my === gen) quiet(); }); return r;
    };
    // 小さい子（5・6さい、3・4さい）には、字を読んで選ぶ問いを出さない（本人 12-29）。数だけで選べる物のほかは、絵と声の1問（opt.toi）に替える。返す物 { ok }、やめた時は { quit: true }、出せない時は null
    X.toi = function () {
      if (!opt.toi) return Promise.resolve(null); var my = gen; quiet(); X.off(); kamiW = true;
      return Promise.resolve().then(opt.toi).catch(function (e) { console.error(e); return null; }).then(function (r) { kamiW = false; return dead || my !== gen ? new Promise(function () {}) : r; });
    };
    X.ji = function (c) { return /[ぁ-んァ-ヶ一-龥a-zA-Z]/.test(String(c).replace(/<[^>]*>/g, '').replace(/《[^》]*》/g, '').replace(/[円こ個]$/, '')); };   // 字を読まないと選べない札か
    X.ask0 = function (q, log) {
      if (X.small && !(q.w > 0) && !q.two && q.c.some(X.ji)) return X.toi().then(function (r) { if (r && r.quit) { leave(); return new Promise(function () {}); } return !!(r && r.ok); });   // 「やめる」は、小学生の紙の問題と同じで、一覧へもどる
      return new Promise(function (ok) {
        var t0 = Date.now(), over = false, my = gen, o = X.ov('<div class="mi-pn mi-ask">' + (S0 && +S0.n > 1 && q.w != null ? '<i class="mi-no mi-w" style="--c:' + X.COL[q.w] + '" aria-label="' + (q.w + 1) + '人目の番">' + (q.w + 1) + '</i>' : '') + (q.lead ? '<p class="mi-lead">' + q.lead + '</p>' : '') + '<b class="mi-q">' + F(esc(q.q)) + '</b><div class="mi-ans' + (function (m) { return m > 3 && m < 6 ? ' mi-w4' : m >= 6 ? ' mi-wl' : ''; })(Math.max.apply(null, q.c.map(function (c) { return String(c).replace(/《[^》]*》/g, '').length; }))) + '">' + q.c.map(function (c, i) { return '<button data-i="' + i + '">' + F(esc(c)) + '</button>'; }).join('') + '</div><p class="mi-say" role="status">ゆっくり考《かんが》えていいよ</p><div class="mi-see"></div><div class="mi-c"></div></div>', 'low'), b = [].slice.call(o.querySelectorAll('[data-i]')), yo = X.yomu(q, o, o.querySelector('.mi-q'), q.w || (q.two ? 1 : 0));
        b.forEach(function (x, i) { x.onclick = function () {
          if (over || yo.shut || yo.at && Date.now() - yo.at < 350 || dead || my !== gen) return; over = true; var good = q.c[i] === q.a; yo.done(good); var say = o.querySelector('.mi-say'); if (log) log.push({ q: q, ok: good, pick: q.c[i] });
          b.forEach(function (y, j) { y.disabled = true; y.classList.remove('mi-cur'); y.classList.toggle('ok', q.c[j] === q.a); y.classList.toggle('ng', j === i && !good); }); X.snd(good ? 'friend' : 'put');
          if (opt.onAnswer && !q.mute) try { opt.onAnswer(q, good, { ok: good, pick: q.c[i], sec: Math.round((Date.now() - t0) / 1000) }); } catch (e) { console.error(e); }
          say.className = 'mi-say ' + (good ? 'ok' : 'ng'); say.innerHTML = good ? F('正解《せいかい》！') : F('答《こた》えは ' + esc(q.full || q.q + ' ' + q.a)); if (good) return X.later(function () { X.off(); ok(true); }, 800);
          if (q.pic) o.querySelector('.mi-see').innerHTML = q.pic; o.made = Date.now(); o.querySelector('.mi-c').innerHTML = F('<button class="go">次《つぎ》へ</button>'); o.querySelector('.mi-c .go').onclick = function () { X.off(); ok(false); };
        }; });
      });
    };
    X.near = function (n, d) { var c = [n]; d.slice().sort(function () { return Math.random() - 0.5; }).concat([1, -1, 2, -2, 3]).forEach(function (x) { if (c.length < 4 && n + x >= 0 && c.indexOf(n + x) < 0) c.push(n + x); }); return c.sort(function () { return Math.random() - 0.5; }).map(String); };
    // 終わりの「N問のうちM問」。2人のときは分けて書く（コインは1人目の分だけなので）
    X.score = function (log, two) {
      var km = log.filter(function (x) { return x.q.kami; }).length; var hm = log.filter(function (x) { return x.q.hm; }).length; log = log.filter(function (x) { return !x.q.kami; }); km -= hm; if (hm && !km && !log.length) return ''; if (km && !log.length) return '紙《かみ》の問題《もんだい》を ' + km + '問《もん》 といた！';   // 紙の分の 正解とコインは、紙の側が知らせている
      function part(w) { var l = log.filter(function (x) { return !!x.q.two === w; }); return l.length + '問《もん》のうち ' + l.filter(function (x) { return x.ok; }).length + '問《もん》'; }
      return two ? '1回目《かいめ》で正解《せいかい》：1人《ひとり》目《め》 ' + part(false) + '、2人《ふたり》目《め》 ' + part(true) + '<br>（コインは 1人《ひとり》目《め》の分《ぶん》）' : '問題《もんだい》 ' + part(false) + '正解《せいかい》';
    };
    // 途中まで：いまの回で 1回目に合った数（コインの数え方と同じ）。「やめる」で 途中の分も渡す。あそぶページの「おわる」からは X.sofar() を見て渡し、X.close() で閉じる
    X.sofar = function () { if (G && sunda(yomi ? yomi.u : X.st && X.u)) return 0; if (yomi) return yomi.right || 0; var l = (X.log || 0) && X.log.filter(function (x) { return !x.q || !x.q.kami; }), b = X.base || 0; return !l || !G ? Math.max(0, b) : Math.max(0, b + (G.part ? G.part(l) : l.filter(function (x) { return x.ok && !x.q.two; }).length)); };
    function leave() { if (stop) { stop = false; if (BGM && BGM.hush) BGM.hush(false); } if (G && G.keep && !yomi && X.st) try { G.keep(); } catch (e) { console.error(e); } var n = X.sofar(), pre = Math.max(0, -(X.base || 0)); X.noko(); X.log = X.st = null; X.base = 0; if (n && opt.onResult) { var r = { right: n, part: true, pre: pre }; results.push(r); try { opt.onResult(r); } catch (e) { console.error(e); } } (opt.only ? close : hub)(); }
    // 終わりの画面：もう1回なら true
    X.result = function (t, body, r) {
      var km = (r.log || []).filter(function (x) { return x.q && x.q.kami; }); r.right = Math.max(0, r.right - km.filter(function (x) { return x.ok; }).length); if (r.total) r.total = Math.max(0, r.total - km.length);   // 紙の問題の コインと記録は opt.kami の側が付けた（二重に渡さない）
      nokoDel(X.id, X.u); yaru = false; kek = true; r.pre = Math.max(0, -(X.base || 0)); if (X.base) { r.right = Math.max(0, r.right + X.base); if (r.total) r.total = Math.max(r.right, r.total + X.base); X.base = 0; } results.push(r); adapt(r.log); X.log = X.st = null; var g = ''; if (opt.onResult) try { g = opt.onResult(r) || ''; } catch (e) { console.error(e); } var hm = hanamaru();
      return new Promise(function (ok) { X.tip(''); var m = $('.mi-msg'); if (m) m.remove(); var zw = r.zw != null ? r.zw : root.Densetsu ? Densetsu.clear(r.game, X.small) : '', o = X.ov('<div class="mi-pn"><h2>' + t + '</h2>' + (zw ? '<p class="mi-dn">' + F(zw) + '</p>' : '') + body + (g ? '<p><b>' + esc(g) + '</b></p>' : '') + hm + '<div class="mi-c"><button data-back data-bk>もどる</button><button class="go">' + (r.again || 'もう1回《かい》') + '</button></div></div>'); o.querySelector('.go').onclick = function () { pay(function () { X.off(); ok(true); }); }; o.querySelector('[data-back]').onclick = opt.only ? close : hub; });
    };
    // 右上の「もどる」：1つ前の画面へ。遊びの途中では1回だけ聞く（あそぶページ全体と 同じ場所・同じ見た目・同じ言葉）
    (function () { var b = document.createElement('button'), pushed = 0; b.className = 'mi-bk'; b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M11 4 3 12l8 8v-5h10V9H11z" fill="#12406b"/></svg>もどる'; ['pointerdown', 'pointerup', 'touchstart', 'mousedown'].forEach(function (k) { b.addEventListener(k, function (e) { e.stopPropagation(); }); }); b.onclick = function (e) { e.stopPropagation(); b.blur(); var o = $('.mi-ov'), nw = Date.now(); if (kamiW || paying || nw - pushed < 600 || o && nw - o.made < 500 && !o.classList.contains('low')) return; pushed = nw; var t = o && (o.querySelector('[data-bk]') || o.querySelector('[data-end]')); if (SND) SND.unlock(); X.snd('tap'); if (menW) return yomi ? leave() : (opt.only ? close : hub)(); if (t) return t.click(); if (G) return pause(true); if (!opt.only) hub(); else close(); }; el.appendChild(b); if (opt.solo) el.classList.add('solo'); })();
    function pause(q) {
      var ask = $('.mi-ov'); if (stop || !G || ask && !(q === true || ask.classList.contains('low')) || !$('.mi-ps')) return; stop = true;   // 問題の途中でも止められる。問題は よけておいて、つづけるで 元にもどす
      if (ask) { ask.remove(); var a = X.ov('<div class="mi-pn"><h2>' + (q ? 'もどる？' : 'ひと休《やす》み') + '</h2>' + (nokoOk() ? '<p>つづきは のこるよ</p>' : '') + '<div class="mi-c"><button data-end>もどる</button><button data-an>あそびかた</button><button class="go" data-back>つづける</button></div></div>'); howto(a); a.querySelector('.go').onclick = function () { X.off(); ask.made = Date.now(); el.appendChild(ask); stop = false; }; a.querySelector('[data-end]').onclick = function () { stop = false; leave(); }; return; }
      if (BGM) BGM.hush && BGM.hush(true); if (G.pause) G.pause(true); var o = X.ov('<div class="mi-pn"><h2>' + (q ? 'もどる？' : 'ひと休《やす》み') + '</h2>' + (nokoOk() ? '<p>つづきは のこるよ</p>' : '') + '<div class="mi-c"><button data-end>もどる</button><button data-an>あそびかた</button><button class="go" data-back>つづける</button></div></div>');
      howto(o); o.querySelector('.go').onclick = function () { X.off(); stop = false; if (BGM && BGM.hush) BGM.hush(false); if (G && G.pause) G.pause(false); }; o.querySelector('[data-end]').onclick = function () { stop = false; if (BGM && BGM.hush) BGM.hush(false); leave(); };
    }
    function onHide() { if (document.hidden && !kamiW && !$('.mi-ov')) pause(); } document.addEventListener('visibilitychange', onHide);

    // 遊ぶ前に払う（あそぶページの opt.pay が問題を出す）。true で始まる。1回の遊びに1回で、ためられない。払ったのに まだ始まっていない時（待ち合わせから もどった時）は、もう1回は出さない
    var paying = false, paid = false;
    function pay(go, no) { if (X.id && tome(X.id, X.kept)) return; if (!opt.pay || paid) return go(); if (paying) return; var my = gen; paying = true; Promise.resolve(opt.pay()).catch(function (e) { console.error(e); return true; }).then(function (y) { paying = false; if (dead || my !== gen) return; if (!y) return no(); paid = true; go(); }); }
    function wait(on) { $('.mi-load').style.display = on ? '' : 'none'; }
    function drop() { if (X.id) was = X.id; quiet(); gen++; yomi = null; paid = yaru = kek = false; menW = false; X.log = X.st = X.re = X.kept = X.res0 = null; X.resN = 0; X.base = 0; X.id = null; X.who = 0; S0 = null; X.lead = ''; timers = []; if (G && G.end) G.end(); yukas.splice(0).forEach(function (m) { if (m.free) m.free(); }); G = null; menNow = -1; if (root.Men) Men.drop(X); X.hud.innerHTML = ''; var m = $('.mi-msg'); if (m) m.remove(); if (scene) { scene.traverse(function (o) { if (o.isInstancedMesh && o !== cube) o.dispose(); if (o.isSprite && o.material.map) { o.material.map.dispose(); o.material.dispose(); } }); while (scene.children.length) scene.remove(scene.children[0]); } }
    // 一覧：ミニゲーム＋ほかの所の遊び（opt.more＝[{ id, n, s, at 何番目 }]。押すと 閉じてから opt.onMore(id)）
    function tiles() { var l = LIST.slice(); (opt.more || []).forEach(function (m) { l.splice(m.at || 0, 0, { id: m.id, n: m.n, s: m.s, more: true }); }); return l; }
    function hanas(id) { var l = root.Men && Men.MEN[id], d = got()[id] || []; return l && d.some(Boolean) ? '<i class="mi-hs" aria-label="はなまる ' + d.filter(Boolean).length + 'こ">' + l.map(function (_, i) { return '<b class="' + (d[i] ? 'on' : '') + '"></b>'; }).join('') + '</i>' : ''; }
    // せかいの とびら：とびらを1つ えらぶと、その中の遊びだけが出る（tobira.js）。さいごに開けた とびらは お子さんごとに おぼえる
    var toK = 'mini-to' + (opt.me ? ':' + opt.me : '');
    function toGet() { try { return localStorage.getItem(toK); } catch (e) { return null; } }
    function toPut(k) { try { localStorage.setItem(toK, k); } catch (e) {} }
    function wake() { return root.Tobira ? Tobira.wake(tiles()) : [{ k: 'all', n: '', c: '#cfc8ee', d: '#3b2f77', l: tiles() }]; }
    function fuda(id) { return opt.san && SAN[id] && opt.san.tome() && root.Matomete ? '<i class="to-km" aria-label="紙を解くと入れる">' + Matomete.kami(1) + '</i>' : ''; }   // 紙の時間が無い時の印
    function tile(g) {
      var q = root.Annai && root.MiniBun && MiniBun.of(g.id, X.small, 1), m = root.Tobira ? Tobira.mark(g.id, X.small) : '';
      return '<div class="to-g"><button data-' + (g.more ? 'x' : 'g') + '="' + g.id + '"><i class="to-p"><img src="' + BASE + 'img/' + g.id + '.webp' + VER + '" alt="">' + fuda(g.id) + m + hanas(g.id) + '</i><span><b>' + F(g.n) + '</b><small>' + F(opt.small && g.k || g.s) + '</small></span></button>' + (q ? '<button class="to-q" data-q="' + g.id + '"' + (g.more ? ' data-m2' : '') + ' aria-label="' + g.n.replace(/《[^》]*》/g, '') + 'の せつめい">？</button>' : '') + '</div>';
    }
    // 1枚目（susume.js）：きょうの1つ・前に遊んだ物・ほかの とびら。opt.aso＝{ a() 遊んだ記録, m() すすめた記録, day(), save() }。無ければ、これまでどおり とびらの一覧だけ
    var was = '', sec0 = 0, zenbu = false, ima = null, doko = 'zenbu'; function SU() { return opt.aso && root.Susume || null; } function secOf(id) { var a = SU() && opt.aso.a()[id]; return a ? a.s : 0; }
    function erabu(p, w) { if (!ima) return; var e = { d: opt.aso.day(), t: Date.now(), s: ima.s, m: ima.m, p: p, w: w }; ima = null; try { Susume.note(opt.aso.m(), e); opt.aso.save(); } catch (x) { console.error(x); } }
    var KAO = [['1', 'また やりたい', '#ffd84d', '<path d="M30 66q20 26 40 0z" fill="#fff" stroke="#2b2340" stroke-width="5" stroke-linejoin="round"/><path d="M26 42q7-10 14 0M60 42q7-10 14 0" fill="none" stroke="#2b2340" stroke-width="6" stroke-linecap="round"/>'], ['2', 'ふつう', '#a9e08f', '<path d="M34 68h32" stroke="#2b2340" stroke-width="6" stroke-linecap="round"/><circle cx="34" cy="42" r="6" fill="#2b2340"/><circle cx="66" cy="42" r="6" fill="#2b2340"/>'], ['3', 'もう いいかな', '#a9c8f5', '<path d="M34 72q16-14 32 0" fill="none" stroke="#2b2340" stroke-width="6" stroke-linecap="round"/><circle cx="34" cy="44" r="6" fill="#2b2340"/><circle cx="66" cy="44" r="6" fill="#2b2340"/>']];
    function kansou(id) {   // はじめて ためした後に1回だけ。もどる＝答えなくてよい（次に遊んだ後に また聞く）
      var g = tiles().filter(function (x) { return x.id === id; })[0], o = X.ov('<div class="mi-pn su-k"><h2>どうだった？</h2><img src="' + BASE + 'img/' + id + '.webp' + VER + '" alt=""><div class="su-f">' + KAO.map(function (k) { return '<button data-f="' + k[0] + '"><svg viewBox="0 0 100 100" aria-hidden="true"><rect x="6" y="6" width="88" height="88" rx="24" fill="' + k[2] + '" stroke="#2b2340" stroke-width="5"/>' + k[3] + '</svg>' + k[1] + '</button>'; }).join('') + '</div><button data-bk>もどる</button></div>');
      o.querySelectorAll('[data-f]').forEach(function (b) { b.onclick = function (e) { if (e.isTrusted && Date.now() - o.made < 400) return; X.snd('get'); try { Susume.kao(opt.aso.m(), g.id, +b.dataset.f); opt.aso.save(); } catch (x) { console.error(x); } hub(); }; }); o.querySelector('[data-bk]').onclick = function () { hub(); };
    }
    function susume(q) {
      var by = {}; tiles().forEach(function (g) { by[g.id] = g; }); function im(g) { return '<i class="to-p"><img src="' + BASE + 'img/' + g.id + '.webp' + VER + '" alt="">' + fuda(g.id) + (root.Tobira ? Tobira.mark(g.id, X.small) : '') + '</i>'; } var p = q.p && by[q.p.id];
      return '<div class="su">' + (p ? '<button class="su-n" data-h="' + p.id + '" data-v="' + q.p.k + '">' + im(p) + '<span><em>' + (q.p.k === 'mada' ? 'きょうの ふしぎな とびら' : 'ひさしぶりの とびら') + '</em><b>' + F(p.n) + '</b><small>' + F(X.small && p.k || p.s) + '</small><u>あけてみる</u></span></button>' : '<p class="su-t">つぎの ふしぎな とびらは、あした ひらくよ</p>')
        + (q.l.length ? '<h3>もう一回《いっかい》 やる？</h3>' : '') + '<div class="su-r">' + q.l.map(function (id) { var g = by[id]; return '<button data-h="' + id + '" data-v="mae"' + (g.more ? ' data-m2' : '') + '>' + im(g) + '<b>' + F(g.n) + '</b></button>'; }).join('') + '<button data-mo><i class="su-d">' + wake().slice(0, 3).map(function (w) { return '<img src="' + BASE + 'img/' + w.l[0].id + '.webp' + VER + '" alt="">'; }).join('') + '</i><b>ほかの とびら</b></button></div></div>';
    }
    function hub() {
      drop(); var w0 = was, U = SU(), S1 = null; was = ''; wait(false); X.bgm('town'); if (w0 && U) try { if (Susume.back(opt.aso.m(), w0, opt.aso.day(), secOf(w0) - sec0, secOf(w0))) return kansou(w0); } catch (x) { console.error(x); }
      try { if (U) { var m0 = opt.aso.m(), a0 = opt.aso.a(), pk = U.kyou(m0, a0, opt.aso.day()); S1 = { p: pk, l: U.mae(m0, a0, tiles().map(function (g) { return g.id; }), 4) }; ima = { s: pk ? pk.id : '', m: S1.l }; } } catch (x) { console.error(x); S1 = null; }
      var W = wake(), o = X.ov('<div class="mi-hub"><h2 class="mi-out">世界《せかい》の とびら</h2>' + (S1 ? susume(S1) : '') + '<div class="to-z">' + (W.length > 1 ? '<div class="to-d" style="--n:' + W.length + '">' + W.map(function (w) { return '<button data-to="' + w.k + '" style="--c:' + w.c + ';--d:' + w.d + '"><i><img src="' + BASE + 'img/' + w.l[0].id + '.webp' + VER + '" alt="">' + (w.e || '') + '</i><b>' + w.n + '</b></button>'; }).join('') + '</div>' : '')
        + W.map(function (w) { return '<div class="mi-games n' + w.l.length + '" data-w="' + w.k + '" style="--c:' + w.c + '" hidden>' + w.l.map(tile).join('') + '</div>'; }).join('') + '</div><div class="mi-c">' + (opt.solo ? '' : '<button data-back data-bk>もどる</button>') + '</div></div>', 'to-ov');
      function men1(z) { if (!S1) return; zenbu = z; o.querySelector('.su').hidden = z; o.querySelector('.to-z').hidden = !z; o.scrollTop = 0; }
      function akeru(k, tap) {
        if (!W.some(function (w) { return w.k === k; })) k = W[0].k; if (tap) { quiet(); toPut(k); }
        o.querySelectorAll('[data-to]').forEach(function (b) { var on = b.dataset.to === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        o.querySelectorAll('[data-w]').forEach(function (d) { d.hidden = d.dataset.w !== k; d.classList.toggle('pop', !!tap && !X.still && !d.hidden); }); if (tap) o.scrollTop = 0;
        if (tap && X.small) X.tell(W.filter(function (w) { return w.k === k; })[0].n);
      }
      X.tobira = function (id) { var w = W.filter(function (x) { return x.l.some(function (g) { return g.id === id; }); })[0]; if (w) { men1(true); akeru(w.k); } };   // その遊びの とびらを開ける（点検でも使う）
      akeru(toGet()); $('canvas').style.background = 'linear-gradient(#2a1a6e,#5b57d6 55%,#8fd6ff)'; if (ren) { ren.clear(); }
      o.querySelectorAll('[data-to]').forEach(function (b) { b.onclick = function () { akeru(b.dataset.to, true); }; });
      function osu(q, f) { o.querySelectorAll('[' + q + ']').forEach(function (b) { b.onclick = function () { doko = 'zenbu'; toPut(b.closest('[data-w]').dataset.w); f(b.getAttribute(q), b); }; }); }
      osu('data-g', function (id) { var k = X.kept && X.kept.id === id || nokoGet(id); if (k) play(id); else setsumei(id); }); osu('data-q', function (id, b) { setsumei(id, true, b.dataset.m2 != null); }); osu('data-x', function (id) { setsumei(id, false, true); }); if (!opt.solo) o.querySelector('[data-back]').onclick = function () { if (S1 && zenbu) { quiet(); return men1(false); } erabu('', ''); close(); };
      men1(zenbu); if (S1) { o.querySelectorAll('[data-h]').forEach(function (b) { b.onclick = function () { var id = b.dataset.h, more = b.dataset.m2 != null, k = !more && nokoGet(id); doko = b.dataset.v; if (k) play(id); else setsumei(id, b.dataset.v === 'mada', more); }; }); o.querySelector('[data-mo]').onclick = function () { quiet(); men1(true); if (X.small) X.tell('ほかの とびら。すきな とびらを えらんでね'); }; if (X.small && !zenbu) X.later(function () { if (o.isConnected && !stop && !zenbu) X.read(); }, 500); }
    }
    function load(g) { return Promise.all([script(BASE + '../../game/gm3d_lib.js', 'GM_THREE')].concat(g.libs.map(function (l) { return script(BASE + l[0] + VER, l[1]); }), made[g.id] ? [] : [script(BASE + g.id + '.js' + VER, 'mini_' + g.id)])); }
    function play(id, keep) {
      if (tome(id, keep ? X.from : X.kept && X.kept.id === id ? X.kept : null)) return Promise.resolve();
      var g = LIST.filter(function (x) { return x.id === id; })[0]; var kf = keep ? X.from : X.kept && X.kept.id === id ? X.kept : nokoGet(id); X.from = null; erabu(id, doko); drop(); was = ''; sec0 = secOf(id); X.from = kf; X.pid = id; if (opt.gradeNow) X.grade = opt.gradeNow() || X.grade; X.off(); wait(true); var my = gen;
      return load(g).then(function () {
        if (dead || my !== gen) return; gl(); scene.add(X.hemi, X.sun, cube); cam.clearViewOffset(); cam.fov = 50; return made[id](X);
      }).then(function (o) { if (dead || my !== gen) return; G = X.G = o; X.id = id; size(); if (lv && o.low) o.low(lv); wait(false); o.start(); }).catch(function (e) { console.error(e); if (dead || my !== gen) return; wait(false); var o = X.ov('<div class="mi-pn"><h2>読《よ》みこめなかった</h2><p>インターネットのつながりを確《たし》かめてください。</p><div class="mi-c"><button data-back data-bk>もどる</button><button class="go">もう一度《いちど》</button></div></div>'); o.querySelector('.go').onclick = function () { X.from = kf; play(id, true); }; o.querySelector('[data-back]').onclick = opt.only ? close : hub; });
    }
    function close() { if (dead) return; quiet(); dead = true; drop(); cancelAnimationFrame(raf); root.removeEventListener('resize', size); if (root.visualViewport) root.visualViewport.removeEventListener('resize', size); root.removeEventListener('keydown', onKey, true); root.removeEventListener('keyup', onKey, true); document.removeEventListener('visibilitychange', onHide); if (ren) { ren.dispose(); if (ren.forceContextLoss) ren.forceContextLoss(); } el.remove(); if (BGM) { if (BGM.hush) BGM.hush(false); BGM.play(song0); } if (root.Pad) root.Pad.field = field0; root.Mini.now = null; finish(results); }
    X.kiri = function (f) { if (dead || !G || !yaru || kamiW || paying || !f && (stop || $('.mi-ov'))) return false; X.off(); leave(); return true; };   // f＝図鑑や ひと休みを 開いたままでも 閉める   // 遊びの途中で区切る（続きは noko に残る）
    X.close = close; X.hub = function () { (opt.only ? close : hub)(); }; root.Mini.now = X;
    raf = requestAnimationFrame(function (m) { last = m; frame(m); });
    Promise.all([css()].concat([['men.js', 'Men'], ['bun.js', 'MiniBun'], ['tobira.js', 'Tobira'], ['susume.js', 'Susume'], ['douga/douga.js', 'MiniDouga'], ['../js/annai.js', 'Annai'], ['../js/yuka.js', 'Yuka']].map(function (l) { return script(BASE + l[0] + VER, l[1]).catch(function (e) { console.error(e); }); })))   // 案内や面が読めなくても、遊びは始められる
    .then(function () { var f = opt.from; if (f && LIST.some(function (g) { return g.id === f.id; })) { X.from = f; return play(f.id, true); } return opt.only ? setsumei(opt.only) : hub(); }).catch(function (e) { console.error(e); close(); });
    return new Promise(function (ok) { finish = ok; });
  }
  // 歩き回れて、間の1問（aida.js の宝箱）から逃げ続けられる遊び。小学生は、紙の時間がある時だけ（README「3Dの遊びは紙の時間だけ」）。歩く遊びを足したら、ここにも足す
  var SAN = {}; 'nihon sekai kusa hosi machi kazan shima shima2 shima3 shima4 umi sora yuki'.split(' ').forEach(function (k) { SAN[k] = 1; });
  root.Mini = { SAN: SAN, open: open, list: LIST, add: function (id, f) { made[id] = f; root['mini_' + id] = true; } };
})(window);
