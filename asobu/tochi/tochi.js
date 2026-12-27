// 自分の土地：ブロックを置いて、自分の家を作って、中を歩く。負けも時間の制限も無い。計算は core.js、絵は view.js、歩く部分は ../js/aruku3d.js
//   Tochi.open({ data: 前の記録（無ければ null）, small: 5・6さいか, still, who: 歩く人（asobu/aruku/w_<名前>.glb の名前）, onSave: function (記録の文字) {} }).then(function () { もどった })
// 保存は onSave を呼ぶだけ（変えて0.4秒後と、閉じる時・画面を隠した時）。あそぶページの Sound・Bgm・Pad・Ruby・Yomi があれば使う
(function (root) {
  'use strict';
  var ME = document.currentScript, BASE = (ME && ME.src || '').replace(/[^/]*$/, ''), VER = (ME && (ME.src.match(/\?.*$/) || [''])[0]) || '';
  function F(s) { var on = !root.Ruby || root.Ruby.on !== false; return String(s).replace(/([一-龥々]+)《([^》]+)》/g, on ? '<ruby>$1<rt>$2</rt></ruby>' : '$1'); }
  function kana(s) { return String(s).replace(/[一-龥々]+《([^》]+)》/g, '$1').replace(/<[^>]*>/g, ''); }
  function script(u, k) { return root[k] ? Promise.resolve() : new Promise(function (ok, ng) { var s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = function () { s.remove(); ng(new Error('読めない: ' + u)); }; document.head.appendChild(s); }); }
  function css() { if (document.getElementById('tc-css')) return Promise.resolve(); return new Promise(function (ok, ng) { var l = document.createElement('link'); l.id = 'tc-css'; l.rel = 'stylesheet'; l.href = BASE + 'tochi.css' + VER; l.onload = ok; l.onerror = function () { l.remove(); ng(new Error('tochi.css')); }; document.head.appendChild(l); }); }
  function parts() { return Promise.all([css(), script(BASE + '../../game/gm3d_lib.js', 'GM_THREE'), script(BASE + '../js/aruku3d.js' + VER, 'Aruku3D').catch(function (e) { console.error(e); }), script(BASE + 'core.js' + VER, 'TochiCore').then(function () { return script(BASE + 'view.js' + VER, 'TochiView'); })]); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ic(p, o) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"' + (o || '') + '>' + p + '</svg>'; }
  var I = {
    put: ic('<path d="M12 9.5l7 3.6v5.6l-7 3.6-7-3.6v-5.6z" fill="#ffb84d"/><path d="M5 13.1l7 3.6 7-3.6M12 16.7v5.6"/><path d="M12 1.5v5M9.6 4.4L12 6.8l2.4-2.4"/>'),
    cut: ic('<path d="M13.5 9.5L4 19l2 2 9.5-9.5" fill="#c98a4b"/><path d="M8 4c5-2 10 1 13 9-3-3-6-4.5-8.5-4.5z" fill="#c3c9d6"/>'),
    turn: ic('<path d="M19.5 12a7.5 7.5 0 1 1-2.5-5.600"/><path d="M17.5 2.5v4.5H13"/><path d="M9.5 13l3-3 3 3v3h-6z" fill="#ffb84d"/>'),
    undo: ic('<path d="M8 4L3.5 8.5 8 13"/><path d="M4 8.5h9.5a5.5 5.5 0 0 1 0 11H8"/>'),
    walk: ic('<path d="M7 3.5c2.5 0 3.5 2.5 3.200 5.200L9.600 12H6L5 8.200C4.5 5.5 5 3.5 7 3.5zM6.200 14.200h3.300l-.3 2a1.600 1.600 0 0 1-3 0z" fill="currentColor" stroke="none"/><path d="M17 7.5c-2.5 0-3.5 2.5-3.200 5.200l.6 3.300H18l1-3.800c.5-2.700 0-4.700-2-4.700zM17.800 18.200h-3.300l.3 2a1.600 1.600 0 0 0 3 0z" fill="currentColor" stroke="none"/>'),
    moon: ic('<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" fill="#ffd84d"/>'), sun: ic('<circle cx="12" cy="12" r="4.5" fill="#ffb02e"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.700 1.700M17.300 17.300L19 19M19 5l-1.700 1.700M6.700 17.300L5 19"/>'),
    inside: ic('<path d="M4 11.5V20h16v-8.5"/><path d="M4 11.5h16" stroke-dasharray="2 3.400"/><path d="M12 3v5M9.5 5.5L12 3l2.5 2.5"/><rect x="8" y="14.5" width="4" height="5.5" fill="#ffb84d"/>'),
    trash: ic('<path d="M4 6.5h16M9 6V3.5h6V6M6 6.5l1 14h10l1-14M10 10.5v6M14 10.5v6"/>'), l: ic('<path d="M19 12H5M11 6l-6 6 6 6"/>'), r: ic('<path d="M5 12h14M13 6l6 6-6 6"/>'), u: ic('<path d="M12 19V5M6 11l6-6 6 6"/>'), d: ic('<path d="M12 5v14M6 13l6 6 6-6"/>'),
    ccw: ic('<path d="M4.5 12a7.5 7.5 0 1 0 2.5-5.600"/><path d="M6.5 2.5v4.5H11"/>'), cw: ic('<path d="M19.5 12a7.5 7.5 0 1 1-2.5-5.600"/><path d="M17.5 2.5v4.5H13"/>'), plus: ic('<path d="M12 5v14M5 12h14"/>'), minus: ic('<path d="M5 12h14"/>'), home: ic('<path d="M3.5 11.5L12 4l8.5 7.5M6 10v10h12V10"/>')
  };

  function open(opt) {
    opt = opt || {}; var el = document.createElement('div'), dead = false, finish; el.className = 'tc noruby novb'; el.innerHTML = '<canvas></canvas><div class="tc-load">' + F('読《よ》みこみ中《ちゅう》…') + '</div>'; document.body.appendChild(el);
    var $ = function (q) { return el.querySelector(q); }, $$ = function (q) { return [].slice.call(el.querySelectorAll(q)); }, SND = root.Sound, BGM = root.Bgm, field0 = root.Pad ? root.Pad.field : null, song0 = BGM && BGM.want ? BGM.want() : null; if (root.Pad) root.Pad.field = null;
    var C, T3, W, V, ren, scene, cam, raf = 0, last = 0, tool = 'put', grp = 'ie', pick = 9, day = true, cap = 0, A = null, need = 2, saveT = 0, msgT = 0, body = null, lv = 0, slow = 0;
    var RATIO = [1.5, 1.15, 0.85], K = { x: 0, y: 1, z: 1, a: 0.5, p: 0.72, d: 21 }, G0 = Object.assign({}, K), goal = null;                               // K＝建てる時のカメラ（見ている所・まわり・かたむき・遠さ）
    function snd(k) { if (SND) { SND.unlock(); SND.play(k); } }
    function say(s) { var Y = root.Yomi; if (Y && Y.ok() && (opt.small || Y.auto)) Y.say(kana(s)); }
    function msg(s, ms) { var m = $('.tc-msg'); m.innerHTML = F(s); m.classList.add('on'); clearTimeout(msgT); msgT = setTimeout(function () { m.classList.remove('on'); }, ms || 2200); if (opt.small) say(s); }
    function store(now) { clearTimeout(saveT); saveT = 0; if (now) { if (opt.onSave) opt.onSave(W.pack(), { blocks: W.blocks, kagu: W.kagu }); } else saveT = setTimeout(function () { store(true); }, 400); }
    function flush() { if (saveT) store(true); }
    function hid() { if (document.hidden && W) flush(); last = 0; }

    // ---- 画面 ----
    function ui() {
      var t = function (k, n, c) { return '<button data-t="' + k + '" class="' + (c || '') + '">' + I[k] + '<span>' + F(n) + '</span></button>'; }, m = function (k, n) { return '<button data-c="' + k + '" aria-label="' + n + '">' + I[k] + '</button>'; }, h = document.createElement('div'); h.innerHTML =
        '<div class="tc-top"><button data-x="day" aria-label="夜にする"></button><button data-x="in" class="tc-hid" aria-label="中を見る">' + I.inside + '</button><button data-x="new" class="tc-hid" aria-label="まっさらにする">' + I.trash + '</button><button data-x="walk" class="tc-go"></button><button data-x="back">もどる</button></div>'
        + '<div class="tc-tool">' + t('put', '置《お》く') + t('cut', 'こわす', 'cut') + t('turn', '向《む》き') + '<button data-x="undo">' + I.undo + '<span>' + F('1つもどす') + '</span></button></div>'
        + '<div class="tc-cam">' + m('ccw', '左へまわす') + m('u', '奥へ') + m('cw', '右へまわす') + m('l', '左へ') + m('home', 'はじめの向き') + m('r', '右へ') + m('minus', '遠く') + m('d', '手前へ') + m('plus', '近く') + '</div>'
        + '<div class="tc-bar"><div class="tc-tab">' + C.GROUPS.map(function (g) { return '<button data-g="' + g.k + '">' + F(g.n) + '</button>'; }).join('') + '</div><div class="tc-pal"></div></div><div class="tc-msg"></div>';
      while (h.firstChild) el.appendChild(h.firstChild);
      $$('[data-t]').forEach(function (b) { b.addEventListener('click', function () { tool = b.dataset.t; snd('tap'); marks(); say({ put: 'おく', cut: 'こわす', turn: 'むきを かえる' }[tool]); }); });
      $$('[data-g]').forEach(function (b) { b.addEventListener('click', function () { grp = b.dataset.g; snd('tap'); pal(); marks(); }); });
      $$('[data-x]').forEach(function (b) { b.addEventListener('click', function () { snd('tap'); DO[b.dataset.x](); }); });
      $$('[data-c]').forEach(function (b) { b.addEventListener('pointerdown', function (e) { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) {} held = b.dataset.c; if (held === 'home') { goal = Object.assign({}, G0); held = ''; } need = 2; }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) { b.addEventListener(k, function () { held = ''; }); }); b.addEventListener('contextmenu', function (e) { e.preventDefault(); }); });
      pal(); marks();
    }
    var held = '', pics = {};
    function photo() {                                                          // 選ぶボタンの絵を、同じ立体から作る
      var s = new T3.Scene(), c = new T3.OrthographicCamera(-0.88, 0.88, 0.88, -0.88, 0.1, 20), n = 112; c.position.set(3.2, 3.3, 4.6); c.lookAt(0, 0, 0); ren.setPixelRatio(1); ren.setSize(n, n, false);
      C.LIST.forEach(function (b) { var g = V.item(b.id); s.add(g); ren.render(s, c); var o = document.createElement('canvas'); o.width = o.height = n; o.getContext('2d').drawImage(ren.domElement, 0, 0); pics[b.id] = o; s.remove(g); g.children.forEach(function (m) { m.geometry.dispose(); }); });
    }
    function pal() {
      var p = $('.tc-pal'); p.innerHTML = ''; C.LIST.filter(function (b) { return b.g === grp; }).forEach(function (b) { var x = document.createElement('button'); x.dataset.b = b.id; x.appendChild(pics[b.id]); var n = document.createElement('span'); n.innerHTML = F(b.n); x.appendChild(n); x.setAttribute('aria-label', kana(b.n)); x.addEventListener('click', function () { pick = b.id; tool = 'put'; snd('tap'); say(b.n); marks(); }); p.appendChild(x); });
      p.scrollLeft = 0; $$('.tc-pal span').forEach(function (n) { var w = n.scrollWidth, m = n.parentNode.clientWidth - 4; if (w > m) n.style.transform = 'scale(' + m / w + ')'; });
    }
    function marks() {
      $$('[data-t]').forEach(function (b) { b.classList.toggle('on', b.dataset.t === tool); }); $$('[data-g]').forEach(function (b) { b.classList.toggle('on', b.dataset.g === grp); }); $$('[data-b]').forEach(function (b) { b.classList.toggle('on', +b.dataset.b === pick && tool === 'put'); });
      $('[data-x="undo"]').disabled = !W.steps(); $('[data-x="in"]').classList.toggle('on', !!cap); $('[data-x="day"]').innerHTML = day ? I.moon : I.sun; $('[data-x="walk"]').innerHTML = A ? I.put + '<span>' + F('建《た》てる') + '</span>' : I.walk + '<span>' + F('歩《ある》く') + '</span>'; $('[data-x="walk"]').hidden = !root.Aruku3D; el.classList.toggle('walk', !!A);
    }
    function ask(q, l) { return new Promise(function (ok) { var o = document.createElement('div'); o.className = 'tc-ov'; o.innerHTML = '<div><p>' + F(q) + '</p><div class="c">' + l.map(function (t, i) { return '<button data-i="' + i + '"' + (i ? '' : ' class="go"') + '>' + F(t) + '</button>'; }).join('') + '</div></div>'; el.appendChild(o); [].forEach.call(o.querySelectorAll('button'), function (b) { b.addEventListener('click', function () { snd('tap'); o.remove(); ok(+b.dataset.i); }); }); if (opt.small) say(q); }); }
    var DO = {
      undo: function () { var r = W.undo(); if (r.ok) { snd('dodge'); r.cells.slice(0, 1).forEach(function (c) { V.flash(c[0], c[1], c[2], '#8fe0ff'); }); done(); } },
      day: function () { day = !day; V.day(day); need = 2; marks(); if (!day && !hasLamp()) msg('ランプを置《お》くと、明《あか》るくなるよ。', 3000); },
      in: function () { cap = !cap ? C.BASE + 2 : cap === C.BASE + 2 && tallest() > C.BASE + 5 ? C.BASE + 5 : 0; V.cap(cap); need = 2; marks(); msg(cap ? '上《うえ》を かくして、中《なか》を見《み》ているよ。' : '全部《ぜんぶ》 見《み》えるよ。'); },
      new: async function () { if (await ask('全部《ぜんぶ》かたづけて、まっさらな土地《とち》にする？<br>（すぐなら「1つもどす」で もどせるよ）', ['かたづけない', 'かたづける']) !== 1 || dead) return; W.clear(); snd('big'); done(); },
      walk: function () { if (A) stand(); else stroll(); }, back: function () { close(); }
    };
    function hasLamp() { for (var i = 0; i < W.a.length; i++) { var b = C.BY[W.a[i] >> 2]; if (b && b.lamp) return true; } return false; }
    function tallest() { for (var i = W.a.length - 1; i >= 0; i--) if (W.a[i]) return Math.floor(i / (C.W * C.D)); return 0; }
    function done() { marks(); need = 2; store(); }

    // ---- 置く・こわす・向きを変える ----
    var why = { space: 'そこには置《お》けないよ。', out: '土地《とち》の外《そと》には置《お》けないよ。', body: '自分《じぶん》が立《た》っている所《ところ》だよ。', full: 'ブロックは、ここまで。<br>いらない所《ところ》を こわすと、また置《お》けるよ。', kagu: '家具《かぐ》は、ここまで。<br>いらない物《もの》を こわすと、また置《お》けるよ。', floor: 'これより下《した》は ほれないよ。', none: '' };
    function no(w, c) { snd('guard'); if (c) V.flash(c[0], c[1], c[2], '#ff5a4d'); need = 2; if (w === 'none') w = tool === 'turn' ? '' : w; if (why[w]) msg(why[w]); else if (tool === 'turn') msg('家具《かぐ》と やねの向《む》きを変《か》えられるよ。'); }
    function touch(px, py) {
      var c = A ? A.camera : cam, r = el.getBoundingClientRect(), v = new T3.Vector3((px - r.left) / r.width * 2 - 1, -(py - r.top) / r.height * 2 + 1, 0.5).unproject(c), o = c.position, d = v.sub(o).normalize(), h = W.ray([o.x + C.W / 2, o.y + C.BASE, o.z + C.D / 2], [d.x, d.y, d.z], tool === 'cut', cap); if (!h) return;
      if (A && Math.hypot(h.cell[0] - 15.5 - A.player.x, h.cell[2] - 15.5 - A.player.z) > 9) return msg('もう少《すこ》し 近《ちか》くへ行《い》こう。'); var q = h.cell, R;
      if (tool === 'put') {
        var b = C.BY[pick], n = q.map(function (x, i) { return x + h.n[i]; }); if (b.tall && h.n[1] < 0) n[1]--; if (cap && n[1] >= cap) return no('space');
        var f = Math.abs(d.x) > Math.abs(d.z) ? (d.x > 0 ? 3 : 1) : (d.z > 0 ? 2 : 0); R = W.put(n[0], n[1], n[2], pick, f, body); if (!R.ok) return no(R.why, n); snd('put'); V.flash(n[0], n[1], n[2], '#ffffff', b.tall ? 2 : 1);
      } else if (tool === 'cut') { R = W.cut(q[0], q[1], q[2]); if (!R.ok) return no(R.why, q); snd('dig'); V.puff(q[0], q[1], q[2], root.TochiView.puff(R.id), 7); } else { R = W.turn(q[0], q[1], q[2]); if (!R.ok) return no(R.why, q); snd('tap'); V.flash(q[0], q[1], q[2], '#ffd84d'); }
      done();
    }

    // ---- 指：1本でなぞる＝まわす、2本＝近づける・動かす、ちょんとさわる＝置く ----
    var P = {}, two = null, moved = false;
    function pts() { return Object.keys(P).map(function (k) { return P[k]; }); }
    function down(e) { if (A || dead) return; P[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; try { e.target.setPointerCapture(e.pointerId); } catch (x) {} var l = pts(); if (l.length === 1) moved = false; else { moved = true; two = mid(l); } goal = null; }
    function mid(l) { return { x: (l[0].x + l[1].x) / 2, y: (l[0].y + l[1].y) / 2, d: Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y) }; }
    function pan(dx, dy) { var s = Math.sin(K.a), c = Math.cos(K.a); K.x = clamp(K.x + dx * c + dy * s, -16, 16); K.z = clamp(K.z - dx * s + dy * c, -16, 16); need = 2; }
    function move(e) {
      var p = P[e.pointerId]; if (!p) return; var dx = e.clientX - p.x, dy = e.clientY - p.y, l; if (!moved && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 12) return; if (!moved) { moved = true; dx = dy = 0; } p.x = e.clientX; p.y = e.clientY; l = pts();
      if (l.length === 1) { K.a -= dx * 0.008; K.p = clamp(K.p + dy * 0.006, 0.12, 1.5); } else { var m = mid(l), k = K.d / el.clientHeight * 0.95; pan(-(m.x - two.x) * k, -(m.y - two.y) * k); K.d = clamp(K.d * two.d / Math.max(20, m.d), 7, 46); two = m; } need = 2;
    }
    function up(e) { var p = P[e.pointerId]; if (!p) return; delete P[e.pointerId]; if (pts().length === 1) return; if (e.type === 'pointerup' && !moved) touch(p.x0, p.y0); }
    function wheel(e) { if (A) return; e.preventDefault(); K.d = clamp(K.d * (1 + e.deltaY * 0.001), 7, 46); need = 2; }

    // ---- 歩く（../js/aruku3d.js）。建てる所へ もどる時は、立っている所を見る ----
    async function stroll() {
      if (cap) { cap = 0; V.cap(0); } var s = spot(); var who = await man(); if (dead || A) return; var bx = document.createElement('div'); bx.className = 'tc-pad'; el.appendChild(bx);
      A = root.Aruku3D.make({ canvas: $('canvas'), el: bx, ren: ren, scene: scene, solidAt: W.solidAt, start: s, yaw: K.a, who: who, still: opt.still, dist: 6.5, dead: -6, onFall: function (p) { p.back(); }, onTap: touch, on: function () { return !$('.tc-ov'); } }); A.box = bx;
      body = function (x, y, z) { var q = A.player; x -= C.W / 2; y -= C.BASE; z -= C.D / 2; return q.x + 0.3 > x && q.x - 0.3 < x + 1 && q.z + 0.3 > z && q.z - 0.3 < z + 1 && q.y + 1.7 > y && q.y < y + 1; }; marks(); if (!el.dataset.w) { el.dataset.w = 1; msg('歩《ある》きながら、さわった所《ところ》にも置《お》けるよ。', 3500); }
    }
    // 歩く人の立体。無い服の時は いつもの服、それも読めなければ 人なしで歩く
    var men = null; function man() { return men = men || [opt.who, /girl/.test(opt.who || '') ? 'girl_fudan_bob' : 'boy_fudan'].filter(Boolean).reduce(function (p, n) { return p.then(function (r) { return r || glb(BASE + '../aruku/w_' + n + '.glb'); }); }, Promise.resolve(null)).then(function (r) { if (!r) men = null; return r; }); }
    function glb(u) { return new Promise(function (ok) { new root.GM_THREE.GLTFLoader().load(u, function (g) { var r = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(function (m) { if (m.isMesh) r[m.name] = { g: m.geometry, m: m.matrixWorld.clone() }; }); ok(r); }, null, function () { ok(null); }); }); }
    function stand() { var q = A.player; K.x = q.x; K.z = q.z; K.y = clamp(q.y + 1, 0, 12); A.box.remove(); A.close(); A = null; body = null; shut(); size(); marks(); need = 2; }
    function spot() { var l = []; for (var x = -16; x < 16; x++) for (var z = -16; z < 16; z++) for (var y = -1; y < 15; y++) if (W.solidAt(x, y - 1, z) && !W.solidAt(x, y, z) && !W.solidAt(x, y + 1, z)) { l.push([Math.hypot(x + 0.5 - K.x, z + 0.5 - K.z) + Math.abs(y) * 2 + (W.solidAt(x, y + 2, z) ? 1 : 0), x + 0.5, y, z + 0.5]); break; } l.sort(function (a, b) { return a[0] - b[0]; }); return l.length ? l[0].slice(1) : [0.5, 16, 0.5]; }
    var opened = [];
    function shut() { opened.forEach(function (d) { V.door(d[0], d[1], d[2], false); }); opened = []; }
    function doors() { var q = A.player, X = Math.floor(q.x + 16), Z = Math.floor(q.z + 16), Y = Math.floor(q.y + 0.1) + C.BASE; for (var x = X - 1; x <= X + 1; x++) for (var z = Z - 1; z <= Z + 1; z++) { var b = W.info(x, Y, z); if (b && b.door && V.door(x, Y, z, true)) { opened.push([x, Y, z]); snd('tap'); } } opened = opened.filter(function (d) { if (Math.hypot(d[0] - 15.5 - q.x, d[2] - 15.5 - q.z) < 1.9) return true; V.door(d[0], d[1], d[2], false); return false; }); }

    // ---- 1コマ ----
    function size() { if (!ren) return; ren.setPixelRatio(Math.min(root.devicePixelRatio || 1, RATIO[lv])); ren.setSize(el.clientWidth, el.clientHeight, false); cam.aspect = el.clientWidth / Math.max(1, el.clientHeight); cam.updateProjectionMatrix(); need = 2; }
    function place() { var r = Math.cos(K.p) * K.d; cam.position.set(K.x + Math.sin(K.a) * r, K.y + Math.sin(K.p) * K.d, K.z + Math.cos(K.a) * r); cam.lookAt(K.x, K.y - (cam.aspect < 1 ? 0.8 : 1.2) * K.d / 21, K.z); }
    function frame(ms) { if (dead) return; raf = requestAnimationFrame(frame); var dt = last ? Math.min(0.05, (ms - last) / 1000) : 0.016; last = ms; if (!root.Tochi.hold) step(dt); }
    function step(dt) {
      if (document.hidden) return; V.flush(); if (V.tick(dt)) need = 2;
      if (A) { if (!$('.tc-ov')) A.step(dt); doors(); V.flush(); A.draw(dt); need = 0; return; }
      if (held) { var v = K.d * dt * 0.7; if (held === 'ccw') K.a -= dt * 1.7; else if (held === 'cw') K.a += dt * 1.7; else if (held === 'plus') K.d = clamp(K.d * (1 - dt * 1.3), 7, 46); else if (held === 'minus') K.d = clamp(K.d * (1 + dt * 1.3), 7, 46); else pan(held === 'l' ? -v : held === 'r' ? v : 0, held === 'u' ? -v : held === 'd' ? v : 0); need = 2; }
      if (goal) { var k = opt.still ? 1 : Math.min(1, dt * 8), far = 0; Object.keys(goal).forEach(function (n) { var w = goal[n] - K[n]; if (n === 'a') w = Math.atan2(Math.sin(w), Math.cos(w)); K[n] += w * k; far += Math.abs(w); }); if (far < 0.02) goal = null; need = 2; }
      if (!need) return; need--; place(); ren.render(scene, cam);                 // 動いていない間は 描かない（電池と熱のため）
      slow = dt > 0.03 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 45 && lv < 2) { lv++; slow = 0; size(); }
    }

    function close() { if (dead) return; flush(); dead = true; if (A) A.close(); cancelAnimationFrame(raf); clearTimeout(msgT); root.removeEventListener('resize', size); document.removeEventListener('visibilitychange', hid); root.removeEventListener('pagehide', flush); if (V) V.free(); if (ren) { ren.dispose(); if (ren.forceContextLoss) ren.forceContextLoss(); } el.remove(); if (root.Pad) root.Pad.field = field0; if (BGM && song0) BGM.play(song0); root.Tochi.now = null; finish(); }

    var over = new Promise(function (ok) { finish = ok; });
    root.Tochi.now = { close: close, flush: flush, el: el, step: step, touch: touch, K: K, walk: function () { return A; }, get W() { return W; }, get V() { return V; }, get cam() { return cam; }, draw: function () { need = 2; step(0.001); } };
    return parts().then(function () {
      if (dead) return over; C = root.TochiCore; T3 = root.GM_THREE.THREE; W = C.make(opt.data || null);
      if (W.broken) throw new Error('土地の記録が読めない'); if (!opt.data) { var w = W; W = C.make(); W.stamp(C.start()); W = C.make(W.pack()); w = null; }   // はじめの土地は「もどす」の対象にしない
      var cv = $('canvas'); ren = new T3.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); scene = new T3.Scene(); cam = new T3.PerspectiveCamera(45, 1, 0.1, 260);
      V = root.TochiView.make(T3, scene); photo(); V.use(W); ui(); if (el.clientWidth < el.clientHeight) { K.d = G0.d = 25; } size();
      cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', wheel, { passive: false }); cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      root.addEventListener('resize', size); document.addEventListener('visibilitychange', hid); root.addEventListener('pagehide', flush); if (BGM) BGM.play('build'); $('.tc-load').remove(); raf = requestAnimationFrame(frame); msg('さわった所《ところ》に ブロックが置《お》けるよ。', 3500); return over;
    }).catch(function (e) { dead = true; cancelAnimationFrame(raf); el.remove(); if (root.Pad) root.Pad.field = field0; root.Tochi.now = null; throw e; });
  }
  root.Tochi = { open: open, now: null, hold: false };
})(window);
