// 見本の画面：図を見る → 長いブロックを選んで置く → ゆらして確かめる → モンスターが入る → 本物で作って看板にする
(function () {
  'use strict';
  var K = window.Kumu, T = window.GM_THREE.THREE, $ = function (i) { return document.getElementById(i); }, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function E(u) { return (window.IMG || {})[u] || u; }   // 絵を1つにまとめた時は そこから
  function F(s) { return s.replace(/([一-龠々]+)《(.+?)》/g, '<ruby>$1<rt>$2</rt></ruby>'); }
  function yomi(s) { return s.replace(/[一-龠々]+《(.+?)》/g, '$1'); }
  var COL = { 1: '#ffd36b', 2: '#6cc7a1', 3: '#f0925a', 4: '#7aa8ec' }, G = [0.55, 0.42];
  var IC = {
    mawasu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.5-5.8"/><path d="M20 2v5h-5"/></svg>',
    modosu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h10a6 6 0 0 1 0 12H8"/><path d="M8 3L3 8l5 5"/></svg>',
    hazusu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="14" width="18" height="7" rx="1.5"/><path d="M12 11V2M8 6l4-4 4 4"/></svg>',
    yure: '<svg viewBox="0 0 30 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 20V9l6-5 6 5v11z"/><path d="M4 8q-3 4 0 8M26 8q3 4 0 8"/></svg>',
    foto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/></svg>',
    tsugi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 5l7 7-7 7"/></svg>'
  };

  /* ---- 場面 ---- */
  var R = new T.WebGLRenderer({ canvas: $('c'), antialias: true }); R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  var S = new T.Scene(); S.background = new T.Color('#9fd8f5'); S.fog = new T.Fog('#c9ebf7', 22, 46); var cam = new T.PerspectiveCamera(36, 1, 0.1, 80);
  S.add(new T.HemisphereLight('#ffffff', '#9ab88a', 2.1)); var sun = new T.DirectionalLight('#fff3da', 2.3); sun.position.set(-5, 10, 7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); ['left', 'bottom'].forEach(function (k) { sun.shadow.camera[k] = -7; }); ['right', 'top'].forEach(function (k) { sun.shadow.camera[k] = 7; }); sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.03; S.add(sun);
  function mat(c, m) { return new T.MeshLambertMaterial({ color: c, map: m || null }); }
  function add(g, m, x, y, z, p) { var o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (p || S).add(o); return o; }
  function tex(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
  var ground = add(new T.CircleGeometry(60, 40).rotateX(-Math.PI / 2), mat('#8ccf62'), 0, -0.02, 0); ground.castShadow = false;
  (function () {   // まわりの けしき：四角い丘と木
    var r = 7, i; function rnd() { r = (r * 16807) % 2147483647; return r / 2147483647; }
    for (i = 0; i < 26; i++) { var a = i / 26 * 6.283 + rnd() * 0.2, d = 11 + rnd() * 9, x = Math.sin(a) * d, z = Math.cos(a) * d, h = 1 + rnd() * 1.2; if (z > 4) continue; add(new T.BoxGeometry(0.5, h, 0.5), mat('#9a6a3c'), x, h / 2, z); var s = 1.7 + rnd(); add(new T.BoxGeometry(s, s, s), mat(rnd() > 0.5 ? '#5fae4b' : '#74bf57'), x, h + s / 2, z); }
    for (i = 0; i < 9; i++) { var q = -1.6 + i * 0.4; add(new T.BoxGeometry(6 + rnd() * 7, 2 + rnd() * 3.5, 4), mat('#a6d98a'), Math.sin(q) * 34, 0.8, -Math.cos(q) * 34); }
    for (i = 0; i < 7; i++) { var p = add(new T.BoxGeometry(1.5, 0.06, 0.8), mat('#e6d3a8'), 0, 0.0, 5.2 + i * 1.1); p.castShadow = false; }
  })();
  var grain = tex(256, 64, function (c, w, h) { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (var i = 0; i < 13; i++) { c.strokeStyle = 'rgba(90,50,20,' + (0.05 + (i * 7 % 5) * 0.022) + ')'; c.lineWidth = 1 + i % 3; c.beginPath(); var y = i * 5 + 2; c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + 5 * Math.sin(i), w * 0.6, y - 4, w, y + 2); c.stroke(); } });
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  var GEO = {}; [1, 2, 3, 4].forEach(function (n) {   // 角を丸くした木のブロック
    var b = 0.07, w = n / 2 - 0.015 - b, h = 0.5 - 0.01 - b, s = new T.Shape(); s.moveTo(-w, -h); s.lineTo(w, -h); s.lineTo(w, h); s.lineTo(-w, h); s.closePath();
    var g = new T.ExtrudeGeometry(s, { depth: 1 - 0.03 - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 1 }); g.translate(0, 0, -(1 - 0.03 - b * 2) / 2); var u = g.attributes.uv, p = g.attributes.position; for (var i = 0; i < u.count; i++) u.setXY(i, p.getX(i) * 0.5, p.getY(i) * 0.8 + p.getZ(i) * 0.8); GEO[n] = g;
  });
  var MAT = {}; [1, 2, 3, 4].forEach(function (n) { MAT[n] = mat(COL[n], grain); });
  function put(m, b, W, D) { m.position.set(b.x - W / 2 + (b.r ? 0.5 : b.n / 2), b.y + 0.5, b.z - D / 2 + (b.r ? b.n / 2 : 0.5)); m.rotation.y = b.r ? Math.PI / 2 : 0; }

  var deco = new T.Group(), mark = new T.Group(); S.add(deco, mark);
  var ie = new T.Group(), plot = new T.Group(), ghostAll = new T.Group(); S.add(ie, plot, ghostAll);
  var gm = new T.MeshBasicMaterial({ transparent: true, opacity: 0.55, color: '#fff' }), gh = new T.Mesh(GEO[1], gm); gh.visible = false; S.add(gh);
  var mon = new T.Sprite(new T.SpriteMaterial({ transparent: true, alphaTest: 0.3 })); mon.center.set(0.5, 0.03); S.add(mon); var TX = {}; K.LIST.forEach(function (o) { ['idle', 'joy'].forEach(function (k) { var t = new T.TextureLoader().load(E(o.id + '_smile_' + k + '.webp'), wake); t.colorSpace = T.SRGBColorSpace; TX[o.id + k] = t; }); });

  /* ---- 状態 ---- */
  var drag = null;
  var cur = 0, O, keep = [], kans = [], hist = [], list, sel, dir, tool, fin = {}, anim = null, busy = false, won = false, kan = null;
  var v = { yaw: G[0], pit: G[1], d: 12, y: 1.3 }, to = null, monAt = { x: -3.2, z: 2.6, h: 0, joy: false };
  function left(n) { return (O.tray[n] || 0) - list.filter(function (b) { return b.n === n; }).length; }
  function start(i, fresh) {
    if (list) keep[cur] = list;
    cur = i; O = K.LIST[i]; list = fresh ? [] : keep[i] || []; hist = []; drag = null; if (kan) kan.visible = false; kan = fresh ? null : kans[i] || null; if (kan) kan.visible = true;  dir = 0; tool = 'oku'; anim = null; busy = won = false; sel = +Object.keys(O.tray)[0]; ie.rotation.set(0, 0, 0); mon.material.map = TX[O.id + 'idle']; mon.material.needsUpdate = true; monAt = { x: -O.W / 2 - 0.5 - O.big * 0.5, z: O.D / 2 + 0.9, h: 0 }; deco.clear(); mark.clear();
    plot.clear(); var W = O.W, D = O.D, base = add(new T.BoxGeometry(W + 0.5, 0.1, D + 0.5), mat('#d9c194'), 0, -0.06, 0, plot); base.castShadow = false;
    var lm = new T.LineBasicMaterial({ color: '#a98a55' }), pt = []; for (var x = 0; x <= W; x++) pt.push(new T.Vector3(x - W / 2, 0.005, -D / 2), new T.Vector3(x - W / 2, 0.005, D / 2)); for (var z = 0; z <= D; z++) pt.push(new T.Vector3(-W / 2, 0.005, z - D / 2), new T.Vector3(W / 2, 0.005, z - D / 2)); plot.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(pt), lm));
    var fl = tex(256, 96, function (c) { c.fillStyle = '#2f7fe0'; c.font = '900 58px sans-serif'; c.textAlign = 'center'; c.fillText('▲ まえ', 128, 68); }), f = new T.Mesh(new T.PlaneGeometry(1.7, 0.64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: fl, transparent: true, depthWrite: false })); f.position.set(0, 0.03, D / 2 + 0.75); plot.add(f);
    ghostAll.clear(); if (O.ghost) O.ans.forEach(function (b) { var m = new T.Mesh(GEO[b.n], new T.MeshBasicMaterial({ color: COL[b.n], transparent: true, opacity: 0.38, depthWrite: false })); m.add(new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(b.n - 0.08, 0.92, 0.92)), new T.LineBasicMaterial({ color: '#2b2350', transparent: true, opacity: 0.6 }))); put(m, b, W, D); ghostAll.add(m); });
    view(G[0], G[1]); draw(); say(O.say);
  }
  function rebuild() { ie.clear(); mark.clear(); list.forEach(function (b, i) { var m = add(GEO[b.n], MAT[b.n], 0, 0, 0, ie); put(m, b, O.W, O.D); m.userData.i = i; }); ghostAll.children.forEach(function (m, i) { var a = O.ans[i]; m.visible = !won && !K.cells(a).every(function (c) { return K.map(list)[c.join()] != null; }); }); wake(); }
  var last = ''; function say(s) { last = s; $('say').innerHTML = F(s); if (touched) koe(); }
  var touched = false; addEventListener('pointerdown', function () { touched = true; }, true);   // 字が読めない子のために、押した後は 自動で読む
  $('kiku').onclick = koe; function koe() { try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(yomi(last)); u.lang = 'ja-JP'; u.rate = 0.95; speechSynthesis.speak(u); } catch (e) { /* 声が無い端末 */ } }

  /* ---- 3つの図 ---- */
  var ZU = [['mae', 'まえ', 0, 0.02], ['yoko', 'みぎ', Math.PI / 2, 0.02], ['ue', 'うえ', 0, 1.5]], look = '';
  function zu() {
    if (O.free) { $('zu').innerHTML = ''; return; }
    var now = K.views(list, O.D), H = 0; O.ans.forEach(function (b) { H = Math.max(H, b.y + 1); }); $('zu').innerHTML = ZU.map(function (z) { return '<button data-z="' + z[0] + '" class="' + (K.same(O.want[z[0]], now[z[0]]) ? 'ok' : '') + (look === z[0] ? ' see' : '') + '" aria-label="' + z[1] + 'から見る"><b>' + z[1] + '</b><canvas width="240" height="184"></canvas><i></i></button>'; }).join('');
    [].forEach.call($('zu').children, function (el) {
      var k = el.dataset.z, c = el.querySelector('canvas').getContext('2d'), w = k === 'yoko' ? O.D : O.W, h = k === 'ue' ? O.D : H, s = Math.min(228 / w, 172 / h, 58), ox = (240 - w * s) / 2, oy = (184 - h * s) / 2, x, y;
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var q = x + ',' + y, wnt = O.want[k][q], has = now[k][q], X = ox + x * s, Y = k === 'ue' ? oy + y * s : oy + (h - 1 - y) * s; c.fillStyle = wnt ? O.hint && has ? '#2f7fe0' : '#a9cbf5' : '#efe9dc'; if (O.hint && has && !wnt) c.fillStyle = '#e0312f'; c.fillRect(X, Y, s, s); c.strokeStyle = '#fffaf0'; c.lineWidth = 5; c.strokeRect(X, Y, s, s); }
      el.onclick = function () { var z = ZU.filter(function (z) { return z[0] === k; })[0]; if (look === k) view(G[0], G[1]); else { view(z[2], z[3]); look = k; } zu(); };
    });
  }
  function view(yaw, pit) { look = ''; to = { yaw: yaw, pit: pit }; wake(); }

  /* ---- 下の道具 ---- */
  function btn(a, h, c, off) { return '<button data-a="' + a + '" class="' + (c || '') + '"' + (off ? ' disabled' : '') + '>' + h + '</button>'; }
  function dai() {
    if (won) { $('dai').innerHTML = btn('tsugi', IC.tsugi + '<span>' + F('次《つぎ》の 注文《ちゅうもん》') + '</span>', 'go') + btn('foto', IC.foto + '<span>' + F('本物《ほんもの》で 作《つく》って とる') + '</span>') + (O.free ? btn('tsuzuki', IC.hazusu + 'もっと つむ') : '') + btn('mou', IC.modosu + 'もう1回'); }
    else {
      var all = Object.keys(O.tray).every(function (n) { return left(+n) === 0; }) || O.free && list.length > 1;
      $('dai').innerHTML = Object.keys(O.tray).map(function (n) { n = +n; var s = ''; for (var i = 1; i < n; i++) s += '<path d="M' + (i * 18 + 1) + ' 4v14" stroke="#0003" stroke-width="2"/>'; return btn('p' + n, '<svg viewBox="0 0 ' + (n * 18 + 2) + ' 22"><rect x="1" y="1" width="' + n * 18 + '" height="20" rx="4" fill="' + COL[n] + '" stroke="#2b2350" stroke-width="2"/>' + s + '</svg><span>×' + left(n) + '</span>', 'p' + (tool === 'oku' && sel === n ? ' on' : ''), busy || !left(n)); }).join('') + '<hr>' + btn('mawasu', IC.mawasu + 'まわす', '', busy) + btn('hazusu', IC.hazusu + 'はずす', tool === 'hazusu' ? 'on' : '', busy || !list.length) + btn('modosu', IC.modosu + '1つ もどす', '', busy || !hist.length) + btn('yure', IC.yure + 'ゆらす', all ? 'go' : '', busy || !all);
    }
    [].forEach.call($('dai').children, function (b) { if (b.dataset.a) b.onclick = function () { act(b.dataset.a); }; });
  }
  function kao() { $('kao').innerHTML = K.LIST.map(function (o, i) { return '<button class="' + (i === cur ? 'on' : '') + (fin[i] ? ' done' : '') + '" aria-label="' + o.name + 'の注文"><img src="' + E(o.id + '_smile_idle.webp') + '" alt="">' + (o.free ? 'じゆう' : '★★★'.slice(0, i + 1)) + '</button>'; }).join(''); [].forEach.call($('kao').children, function (b, i) { b.onclick = function () { if (i !== cur) start(i); }; }); }
  function draw() { rebuild(); zu(); dai(); kao(); }
  function act(a) {
    if (a[0] === 'p') { sel = +a[1]; tool = 'oku'; dai(); }
    else if (a === 'mawasu') { dir = 1 - dir; tool = 'oku'; if (O.D < 2) say('ここは 細《ほそ》いから、よこ向《む》きだけだよ。'); hover(null, 0, true); dai(); }
    else if (a === 'hazusu') { tool = tool === 'hazusu' ? 'oku' : 'hazusu'; gh.visible = false; if (tool === 'hazusu') say('はずす ブロックを おしてね。'); dai(); wake(); }
    else if (a === 'modosu') { list = hist.pop(); tool = 'oku'; if (!left(sel)) next(); draw(); }
    else if (a === 'yure') test();
    else if (a === 'tsugi') start((cur + 1) % K.LIST.length); else if (a === 'mou') start(cur, true); else if (a === 'tsuzuki') { won = false; anim = null; deco.clear(); mon.material.map = TX[O.id + 'idle']; monAt = { x: -O.W / 2 - 0.5 - O.big * 0.5, z: O.D / 2 + 0.9, h: 0 }; draw(); view(G[0], G[1]); say(O.say); } else if (a === 'foto') $('foto').click();
  }

  /* ---- 置く ---- */
  var ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0), mouse = new T.Vector2(), at = null;
  function save() { hist.push(list.slice()); if (hist.length > 60) hist.shift(); list = list.slice(); }
  function next() { var n = Object.keys(O.tray).filter(function (n) { return left(+n) > 0; })[0]; if (n) sel = +n; return !!n; }
  // 指の近くで、今のブロックが 落ちずに置ける所をさがす（空中の見本や、うしろの だんを 押しても そこへ置ける）
  function px(x, y, z) { var p = new T.Vector3(x - O.W / 2, y, z - O.D / 2).project(cam); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight, p.z]; }
  // 見えている面（土地のマス・ブロックの上の面）を押したら、そのマスの上に置く
  function face(X, Y) {
    mouse.set(X / innerWidth * 2 - 1, -Y / innerHeight * 2 + 1); ray.setFromCamera(mouse, cam); var h = ray.intersectObjects(ie.children, false)[0], p, y = 0, best = null; if (h) { if (h.face.normal.y < 0.5) return null; p = h.point; y = Math.round(p.y); } else { p = ray.ray.intersectPlane(plane, new T.Vector3()); if (!p) return null; }
    var fx = p.x + O.W / 2, fz = p.z + O.D / 2, cx = Math.floor(fx), cz = Math.floor(fz); if (cx < 0 || cz < 0 || cx >= O.W || cz >= O.D) return null;
    function go(r) { for (var i = 0; i < sel; i++) { var b = { n: sel, x: cx - (r ? 0 : i), y: 0, z: cz - (r ? i : 0), r: r }, q = K.rest(list, b, [O.W, O.D]); if (b.x < 0 || b.z < 0 || !q.ok || q.y !== y || y > 5) continue; b.y = y; var c = Math.abs(b.x + (r ? 0.5 : sel / 2) - fx) + Math.abs(b.z + (r ? sel / 2 : 0.5) - fz); if (!best || c < best.c) best = { b: b, c: c, ok: true }; } }
    go(O.D < 2 ? 0 : dir); if (!best && O.D >= 2 && (dir ? O.D : O.W) < sel) go(1 - dir); return best;
  }
  function near(X, Y) {
    if (!left(sel)) return null; var see = O.ghost ? null : face(X, Y); if (see) return see;
    if (!left(sel)) return null; var best = null, m = K.map(list), one = px(O.W / 2, 1, O.D / 2), two = px(O.W / 2, 2, O.D / 2), cell = Math.max(24, Math.hypot(one[0] - two[0], one[1] - two[1]));
    function go(r) {
      for (var z = 0; z + (r ? sel : 1) <= O.D; z++) for (var x = 0; x + (r ? 1 : sel) <= O.W; x++) {
        var b = { n: sel, x: x, y: 0, z: z, r: r }, s = K.rest(list, b, [O.W, O.D]); if (!s.ok || s.y > 5) continue; b.y = s.y;
        var A = px(x + 0.5, s.y + 0.5, z + 0.5), B = px(x + (r ? 0.5 : sel - 0.5), s.y + 0.5, z + (r ? sel - 0.5 : 0.5)), dx = B[0] - A[0], dy = B[1] - A[1], k = Math.max(0, Math.min(1, ((X - A[0]) * dx + (Y - A[1]) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(A[0] + dx * k - X, A[1] + dy * k - Y), c = d + Math.hypot((A[0] + B[0]) / 2 - X, (A[1] + B[1]) / 2 - Y) * 0.25;
        if (d > cell * 1.05) continue; if (O.ghost && !O.ans.some(function (a) { return a.n === sel && a.x === x && a.y === s.y && a.z === z; })) c += cell * 0.6; if (!best || c < best.c - 0.5) best = { b: b, c: c, ok: true };
      }
    }
    go(O.D < 2 ? 0 : dir); if (!best) { if (O.D >= 2 && (dir ? O.D : O.W) < sel) go(1 - dir); } return best;
  }
  function pick(e, lift) {
    mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY - (lift || 0)) / innerHeight * 2 + 1); ray.setFromCamera(mouse, cam); var h = ray.intersectObjects(ie.children, false)[0], p;
    if (h) { p = h.point.clone().addScaledVector(h.face.normal.clone().transformDirection(h.object.matrixWorld), h.face.normal.y > 0.5 ? 0 : 0.4); return { i: h.object.userData.i, p: p }; }
    p = ray.ray.intersectPlane(plane, new T.Vector3()); return p && Math.abs(p.x) < O.W / 2 + 0.7 && Math.abs(p.z) < O.D / 2 + 0.7 ? { p: p } : null;
  }
  function hover(e, lift, keep) { if (!keep) at = e ? [e.clientX, e.clientY - (lift || 0)] : null; var s = at && tool === 'oku' && !busy && !won ? near(at[0], at[1]) : null; gh.visible = !!s; if (s) { gh.geometry = GEO[sel]; put(gh, s.b, O.W, O.D); gm.color.set('#ffffff'); } wake(); return s; }
  var C = $('c');
  C.addEventListener('pointerdown', function (e) {
    if (busy) return; if (drag) { drag.dead = true; gh.visible = false; wake(); return; }                                 // 2本目の指が来たら、置かない
    C.setPointerCapture(e.pointerId); var on = !won && (tool === 'hazusu' ? pick(e, 0) : hover(e, 0) || pick(e, 0)); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, put: !!on, lift: e.pointerType === 'touch' ? 26 : 0, moved: false };
  });
  C.addEventListener('pointermove', function (e) {
    if (!drag) { if (e.pointerType === 'mouse' && !busy) hover(e, 0); return; } if (e.pointerId !== drag.id || drag.dead) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 12) drag.moved = true;
    if (drag.put) { if (drag.moved) hover(e, drag.lift); } else { to = null; if (look) { look = ''; zu(); } v.yaw -= dx * 0.008; v.pit = Math.max(0.02, Math.min(1.5, v.pit + dy * 0.006)); drag.x = e.clientX; drag.y = e.clientY; wake(); }
  });
  C.addEventListener('pointercancel', function (e) { if (drag && e.pointerId === drag.id) drag = null; gh.visible = false; wake(); });
  C.addEventListener('pointerup', function (e) {
    if (!drag || e.pointerId !== drag.id) return; var d = drag; drag = null; if (d.dead || !d.put || busy || won) return;
    if (tool === 'hazusu') { var q = pick(e, 0); if (!q || q.i == null) return; if (!K.free(list, q.i)) { say('上《うえ》に のっている ブロックから はずそう。'); return; } save(); sel = list[q.i].n; list.splice(q.i, 1); tool = 'oku'; draw(); return; }   // 1つ はずしたら「置く」に もどる
    var s = hover(e, d.moved ? d.lift : 0); if (!s) { if (list.length && !left(sel)) say('その 長《なが》さは もう ないよ。'); else say('ここには おけないよ。「まわす」か、ちがう 長《なが》さを ためしてね。'); return; }
    save(); list.push(s.b); gh.visible = false; if (!left(sel) && !next()) check(); if (!still) { var y = s.b.y + 0.5; anim = { t: 0, f: function (t) { var m = ie.children[list.length - 1]; if (m) m.position.y = y + Math.max(0, 1 - t / 0.16) * 0.7; return t < 0.16; } }; } draw();
  });
  function check() { if (O.free) return; var bad = wrong(); say(bad.length ? 'ぜんぶ つかったね。図《ず》と ちがう ところは ないかな？' : '図《ず》と 同《おな》じ！「ゆらす」で、くずれないか ためそう。'); }
  function wrong() { var now = K.views(list, O.D); return ZU.filter(function (z) { return !K.same(O.want[z[0]], now[z[0]]); }).map(function (z) { return z[0]; }); }

  /* ---- ゆらして確かめる ---- */
  function test() {
    var bad = O.free ? [] : wrong(); if (bad.length) { say('「' + ZU.filter(function (z) { return z[0] === bad[0]; })[0][1] + '」の 図《ず》と ちがうよ。図《ず》を おすと、そこから 見《み》られるよ。'); bad.forEach(function (k) { $('zu').querySelector('[data-z=' + k + ']').classList.add('bad'); }); return; }
    var id = K.parts(list), n = Math.max.apply(null, id) + 1, sm = K.seams(list).filter(function (q) { return O.strict || q.far; }), sp = ie.children.map(function (m) { return m.position.clone(); }); busy = true; gh.visible = false; dai(); view(G[0], 0.3); say('ゆれるぞ……！');
    var mid = []; for (var k = 0; k < n; k++) { var c = 0, s = [0, 0]; list.forEach(function (b, i) { if (id[i] === k) { c++; s[0] += sp[i].x; s[1] += sp[i].z; } }); mid.push([s[0] / c, s[1] / c]); }
    anim = { t: 0, f: function (t) {
      var a = Math.sin(t * 17) * 0.07 * Math.min(1, t * 2) * (still ? 0.3 : 1);
      if (!sm.length || n === 1) { var e = Math.max(0, 1 - Math.max(0, t - 1.6) * 2); ie.children.forEach(function (m, i) { m.position.set(sp[i].x + a * e * (0.3 + sp[i].y * 0.45), sp[i].y, sp[i].z); }); if (t < 2.2) return true; ie.children.forEach(function (m, i) { m.position.copy(sp[i]); }); if (sm.length) weak(); else win(); return false; }
      var o = Math.max(0, Math.min(1, (t - 1) * 1.2)); ie.children.forEach(function (m, i) { var p = id[i], q = mid[p], L = Math.hypot(q[0], q[1]) || 1, fall = o * o * (sp[i].y - 0.5), u = o * (0.5 + sp[i].y * 0.75); m.position.set(sp[i].x + a * (p % 2 ? 1 : -1) * (0.3 + sp[i].y * 0.5) * (1 - o) + q[0] / L * u, sp[i].y - fall, sp[i].z + q[1] / L * u); m.rotation.z = sp[i].y > 1 ? -Math.sign(q[0] || 1) * o * (1 - o) * 1.2 : 0; }); if (t < 3.4) return true; weak(true); return false;
    } };
    wake();
  }
  // たてに そろった つぎ目を 黄色く見せる
  function weak(out) {
    busy = false; draw(); K.seams(list).filter(function (q) { return O.strict || q.far; }).forEach(function (q) { var m = new T.Mesh(new T.BoxGeometry(q.d[0] ? 0.12 : 1.08, 1.7, q.d[0] ? 1.08 : 0.12), new T.MeshBasicMaterial({ color: '#ffe100', depthTest: false, transparent: true, opacity: 0.8 })); m.renderOrder = 5; m.position.set(q.x - O.W / 2 + (q.d[0] ? 1 : 0.5), q.y + 1, q.z - O.D / 2 + (q.d[0] ? 0.5 : 1)); mark.add(m); });
    say(out ? 'わかれちゃった！ 黄色《きいろ》い 所《ところ》は、つぎ目《め》が たてに そろっているよ。上《うえ》の ブロックで またいで みよう。' : 'おしい！ 黄色《きいろ》い 所《ところ》は、つぎ目《め》が たてに そろって 弱《よわ》いよ。だんごとに つぎ目《め》を ずらそう。'); wake();
  }
  function kazari() {   // できた家に、モンスターが 屋根や旗を のせる
    if (O.free) return; var top = 0; O.ans.forEach(function (b) { top = Math.max(top, b.y + 1); });
    if (cur === 1) { var w = O.W / 2 + 0.35, d = O.D + 0.7, s = new T.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(0, 1.35); s.closePath(); var g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1 }); g.translate(0, 0, -d / 2); add(g, mat('#d9533f'), 0, top + 0.06, 0, deco); add(new T.BoxGeometry(0.5, 1, 0.5), mat('#8a5a30'), 1.1, top + 1, -0.4, deco); return; }
    (cur === 0 ? [[-1, 0], [1, 0]] : [[-1.5, -1], [1.5, -1], [-1.5, 1]]).forEach(function (p, i) { add(new T.BoxGeometry(0.09, 1.1, 0.09), mat('#8a5a30'), p[0], top + 0.55, p[1], deco); var s = new T.Shape(); s.moveTo(0, 0); s.lineTo(0.75, 0.27); s.lineTo(0, 0.54); s.closePath(); add(new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }), mat(['#e0503f', '#2f7fe0', '#ff8a1f'][i]), p[0] + 0.04, top + 0.55, p[1], deco); });
  }
  function win() {
    won = true; busy = false; fin[cur] = true; gh.visible = false; draw(); say(cur === 0 ? 'わあ、とおれた！ ありがとう！' : O.free ? 'くずれなかったよ！ もっと 高《たか》く できるかな？' : 'びくとも しない！ ありがとう！'); mon.material.map = TX[O.id + 'joy']; mon.material.needsUpdate = true; view(G[0] - 0.25, 0.3); var from = { x: monAt.x, z: monAt.z }, tx = cur === 0 ? 0 : -O.W / 2 + 0.4, tz = O.D / 2 + (cur === 0 ? 1.4 : 1.2); kazari(); anim = { t: 0, f: function (t) { var k = Math.min(1, t / 0.9); monAt.x = from.x + (tx - from.x) * k; monAt.z = from.z + (tz - from.z) * k; if (cur === 0 && t > 0.9) { var u = Math.min(1, (t - 0.9) / 1.6); monAt.z = tz - Math.sin(u * Math.PI) * 3.2; } monAt.h = still ? 0 : Math.abs(Math.sin(t * 7)) * (cur === 0 && t < 2.5 ? 0.12 : 0.4) * (t < 3.1 ? 1 : 0); deco.position.y = still ? 0 : Math.max(0, 1 - t / 0.5) * 3; return t < 3.14; } }; wake();
  }

  /* ---- 本物の写真を、家の横の看板にする（この画面の中だけ。どこにも送らない） ---- */
  function sign(im) {
    if (kan) S.remove(kan); kan = new T.Group(); var a = Math.min(1.5, Math.max(0.66, im.width / im.height)), w = a > 1 ? 2.3 : 2.3 * a, h = w / a, t = tex(512, Math.round(512 / a), function (c, x, y) { var s = Math.max(x / im.width, y / im.height); c.drawImage(im, (x - im.width * s) / 2, (y - im.height * s) / 2, im.width * s, im.height * s); });
    add(new T.BoxGeometry(0.16, 1.2, 0.16), mat('#8a5a30'), -w / 3, 0.6, 0, kan); add(new T.BoxGeometry(0.16, 1.2, 0.16), mat('#8a5a30'), w / 3, 0.6, 0, kan); add(new T.BoxGeometry(w + 0.25, h + 0.25, 0.14), mat('#b57a42'), 0, 1 + h / 2, 0, kan); var p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t })); p.position.set(0, 1 + h / 2, 0.08); kan.add(p); kan.position.set(O.W / 2 + 1.75, 0, 0.9); kan.rotation.y = 0.1; S.add(kan); kans[cur] = kan; view(0.12, 0.2); say('本物《ほんもの》で 作《つく》った 家《いえ》が、町《まち》の 看板《かんばん》に なったよ！');
  }
  $('foto').onchange = function (e) { var f = e.target.files[0]; if (!f) return; var u = URL.createObjectURL(f), im = new Image(); im.c0 = cur; im.onload = function () { if (won && cur === im.c0) sign(im); URL.revokeObjectURL(u); }; im.onerror = function () { say('この 写真《しゃしん》は ひらけなかったよ。べつの 写真《しゃしん》を えらんでね。'); }; im.src = u; e.target.value = ''; };

  /* ---- 描く（動いている間だけ） ---- */
  var run = false, was = 0, hold = 0; function wake() { if (!run) { run = true; was = performance.now(); requestAnimationFrame(loop); } }
  function size() { R.setSize(innerWidth, innerHeight, false); wake(); } addEventListener('resize', size);
  function loop(n) {
    var dt = Math.min(0.05, (n - was) / 1000), go = false; was = n;
    if (to) { var k = still ? 1 : 1 - Math.exp(-dt * 7), dy = to.yaw - v.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); v.yaw += dy * k; v.pit += (to.pit - v.pit) * k; if (Math.abs(dy) + Math.abs(to.pit - v.pit) < 0.003) { v.yaw = to.yaw; v.pit = to.pit; to = null; } else go = true; }
    if (anim) { var a = anim; a.t += dt; if (a.f(a.t)) go = true; else if (anim === a) { anim = null; go = true; } else go = true; }
    var tall = innerWidth <= 820 && !(innerHeight <= 500 && innerWidth >= 560), W = innerWidth, H = innerHeight, zb = $('zu').getBoundingClientRect(), sb = $('say').parentNode.getBoundingClientRect(), db = $('dai').getBoundingClientRect(); if (tall) $('zu').style.top = sb.bottom + 8 + 'px'; else $('zu').style.top = '';
    var x0 = 0, x1 = tall ? W : zb.left - 8, y0 = tall ? sb.bottom + 8 + zb.height + 6 : sb.bottom + 4, y1 = db.top - 6, wide = kan ? 9.4 : O.big > 1.5 ? (O.free ? 9.8 : 8.8) : 7.6, f = Math.tan(cam.fov * Math.PI / 360), cy = won ? (cur === 1 ? 2.75 : 2.2) : 1.7, hi = won ? (cur === 1 ? 7.4 : 6) : 5.4;
    var d = Math.max(hi / 2 / f * H / (y1 - y0), wide / 2 / f * H / (x1 - x0)) + 1; if (!$('zu').firstChild) { x1 = W; if (tall) y0 = sb.bottom + 8; } cam.aspect = W / H; cam.setViewOffset(W, H, W / 2 - (x0 + x1) / 2, H / 2 - (y0 + y1) / 2, W, H); if (hold !== d) { hold = hold ? hold + (d - hold) * Math.min(1, dt * 6) : d; if (Math.abs(hold - d) < 0.01) hold = d; else go = true; } d = hold; cam.position.set(Math.sin(v.yaw) * Math.cos(v.pit) * d, cy + Math.sin(v.pit) * d, Math.cos(v.yaw) * Math.cos(v.pit) * d); var ax = kan ? 0.7 : O.big > 1.5 ? -0.95 : -0.5; cam.position.x += Math.cos(v.yaw) * ax; cam.position.z -= Math.sin(v.yaw) * ax; cam.lookAt(Math.cos(v.yaw) * ax, cy, -Math.sin(v.yaw) * ax);
    S.fog.near = d + 9; S.fog.far = d + 34; mon.position.set(monAt.x, monAt.h, monAt.z); mon.scale.set(O.big, O.big, 1); R.render(S, cam); if (go) requestAnimationFrame(loop); else run = false;
  }
  start(0); size();  window.Mihon = { put: function (l) { l.forEach(function (b) { list.push(b); }); if (Object.keys(O.tray).every(function (n) { return !left(+n); })) check(); draw(); }, weak: function () { return mark.children.length; }, at: function (x, z, y) { var p = new T.Vector3(x - O.W / 2, y || 0, z - O.D / 2).project(cam); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; }, start: start, now: function () { return { n: list.length, won: won, busy: busy, list: list }; }, act: act };
})();
