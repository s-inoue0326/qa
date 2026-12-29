// 連れて歩く仲間の立体：後ろからついて来る・立ち止まると主人公を見る・息をする・なでると喜ぶ。立体が無い子は、今の絵を同じ動きで動かす。使い方は README.md「連れて歩く仲間」
// 形の記録（nakama/<番号>_<姿>.bin。はじめの4バイト＝見出しの長さ、見出しの JSON、点、三角、作り方は project-files の rittai.py）：b＝骨 [名前, 親の番号, x, y, z]、c＝色、p＝点 x,y,z（1/1000、int16。見出しには数だけ）、g＝点の [骨, 色, 続く数]、i＝三角（uint16。同じく）。どれも z が上・-y が前。
// 1体が1回の描画で済む（全部の骨を1つの網目にまとめる）。明かりは自分で付けるので、明かりの無い場面でも立体に見える
(function (root) {
  'use strict';
  var TALL = 1.3, memo = {};                                                     // TALL＝立っている高さ（主人公は1.7）。体の長い子は、長さも見て小さくする
  function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  // 形を読む。無い・読めない・4秒たっても来ない時は null（その時は絵で出す）。一度 来なかったら、30秒は 新しい子を読みに行かず すぐ絵で出す（回線が悪い時に、体の無いモンスターを 毎回4秒 待たせない）
  var rest = 0;
  function open(b) { var n = new DataView(b).getUint32(0, true), d = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); if (d.v !== 1 || b.byteLength !== 4 + n + (d.p + d.i) * 2) return null; var np = d.p; d.p = new Int16Array(b, 4 + n, np); d.i = new Uint16Array(b, 4 + n + np * 2, d.i); return d; }
  function load(u) {
    if (!u || !memo[u] && Date.now() < rest) return Promise.resolve(null); var m = memo[u] = memo[u] || fetch(u).then(function (r) { return r.ok ? r.arrayBuffer().then(open) : null; }).catch(function (e) { delete memo[u]; return null; }), end = false; m.then(function () { end = true; });
    return Promise.race([m, new Promise(function (go) { setTimeout(function () { if (!end) { if (memo[u] === m) delete memo[u]; rest = Date.now() + 30000; } go(null); }, 4000); })]);
  }

  function material(T3) {
    var m = new T3.MeshBasicMaterial({ vertexColors: true });
    m.onBeforeCompile = function (s) {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNk;').replace('#include <project_vertex>', '#include <project_vertex>\nvNk = mvPosition.xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vNk;').replace('#include <color_fragment>', '#include <color_fragment>\nvec3 nk = normalize(cross(dFdx(vNk), dFdy(vNk))); vec3 up = (viewMatrix * vec4(0., 1., 0., 0.)).xyz, sun = normalize((viewMatrix * vec4(-.45, .55, .7, 0.)).xyz);\ndiffuseColor.rgb *= .70 + .20 * dot(nk, up) + .26 * max(0., dot(nk, sun));');
    }; return m;
  }
  function body(T3, d, tall) {
    var at = function (x, y, z) { return [-x, z, y]; }, n = d.p.length / 3, P = new Float32Array(n * 3), K = new Float32Array(n * 3), S = new Uint16Array(n * 4), G = new Float32Array(n * 4), col = d.c.map(function (c) { return new T3.Color(c); }), i, j, k = 0, hi = 0, long = 0;
    for (i = 0; i < n; i++) { var q = at(d.p[i * 3] / 1000, d.p[i * 3 + 1] / 1000, d.p[i * 3 + 2] / 1000); P.set(q, i * 3); hi = Math.max(hi, q[1]); long = Math.max(long, Math.abs(q[0]), Math.abs(q[2])); }
    d.g.forEach(function (g) { for (j = 0; j < g[2]; j++, k++) { col[g[1]].toArray(K, k * 3); S[k * 4] = g[0]; G[k * 4] = 1; } });
    var g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('color', new T3.BufferAttribute(K, 3)); g.setAttribute('skinIndex', new T3.BufferAttribute(S, 4)); g.setAttribute('skinWeight', new T3.BufferAttribute(G, 4)); g.setIndex(new T3.BufferAttribute(d.i, 1));
    var bs = d.b.map(function () { return new T3.Bone(); }), by = {}, pos = d.b.map(function (b) { return at(b[2], b[3], b[4]); });
    d.b.forEach(function (b, x) { var p = b[1], o = p < 0 ? [0, 0, 0] : pos[p]; bs[x].position.set(pos[x][0] - o[0], pos[x][1] - o[1], pos[x][2] - o[2]); bs[x].userData = bs[x].position.clone(); by[b[0]] = bs[x]; if (p >= 0) bs[p].add(bs[x]); });
    var mt = material(T3), m = new T3.SkinnedMesh(g, mt); m.frustumCulled = false; m.add(bs[0]); m.updateMatrixWorld(true); m.bind(new T3.Skeleton(bs)); var sc = (tall || TALL) / Math.max(hi, long * 1.45); if (d.b.length < 6) sc *= 0.72; m.scale.setScalar(sc);   // 骨が少ない＝はじめの、四角いブロック1つの姿
    return { m: m, by: by, mt: mt, h: hi * sc, s: sc, one: d.b.length < 6 };
  }
  // 絵を立てた仲間（立体が無い子）
  function card(T3, tx, tall) { var mt = new T3.SpriteMaterial({ map: tx.idle, transparent: true, alphaTest: 0.3 }), m = new T3.Sprite(mt); m.center.set(0.5, 0.04); return { m: m, mt: mt, h: tall || 1.35 }; }

  // o＝{ T3, data（load の答え。null なら絵）, tx: { idle, joy }（絵。w＝横／縦の割合）, still: 落ち着いた動き, tall: 高さ（無ければ 立体は 1.3、絵は 1.35。連れて歩く仲間は ookisa.js の姿ごとの高さ） }
  // 返す物：o＝場面に足す物、tick(dt, { x, y, z, floor, look: [x, z] 見る相手, joy: 喜ぶ残り秒, k: 大きさの倍率（家の中で小さくする時） }) → まだ動いているか、tint(色)、h＝背の高さ、close()
  function make(o) {
    var T3 = o.T3, g = new T3.Group(), B = o.data ? body(T3, o.data, o.tall) : card(T3, o.tx, o.tall), by = B.by || {}, soft = o.still ? 0.45 : 1, t = Math.random() * 9, ph = 0, yaw = 0, go = 0, was = null, stop = 0, nod = 0, blink = 2;
    var c = document.createElement('canvas'); c.width = c.height = 32; var x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 3, 16, 16, 15); gr.addColorStop(0, 'rgba(25,18,50,.5)'); gr.addColorStop(0.7, 'rgba(25,18,50,.34)'); gr.addColorStop(1, 'rgba(25,18,50,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    var st = new T3.CanvasTexture(c), sm = new T3.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), sg = new T3.PlaneGeometry(1, 1), sh = new T3.Mesh(sg, sm); sg.rotateX(-Math.PI / 2); g.add(sh, B.m);
    function rot(n, x, y, z) { var b = by[n]; if (b) b.rotation.set(x || 0, y || 0, z || 0); }
    function show(n, on, sy) { var b = by[n]; if (b) b.scale.set(on ? 1 : 0.001, on ? sy == null ? 1 : sy : 0.001, on ? 1 : 0.001); }
    function tick(dt, p) {
      var dx = was ? p.x - was[0] : 0, dz = was ? p.z - was[1] : 0, K = p.k || 1, v = dt > 0 ? Math.min(9, Math.hypot(dx, dz) / dt) : 0; if (!was || Math.hypot(dx, dz) > 2) v = 0; was = [p.x, p.z]; t += dt; go += (Math.min(1, v / 3.2) - go) * Math.min(1, dt * 10); if (go < 0.02) go = 0;
      if (v > 0.4) { stop = 0; var w = Math.atan2(-dx, -dz); yaw = wrap(yaw + wrap(w - yaw) * Math.min(1, dt * 9)); } else stop += dt;
      var see = 0; if (p.look && stop > 0.35) { var a = Math.atan2(-(p.look[0] - p.x), -(p.look[1] - p.z)), df = wrap(a - yaw); if (Math.abs(df) > 0.75) yaw = wrap(yaw + df * Math.min(1, dt * 3.5)); see = clamp(df, -0.75, 0.75); } nod += (see - nod) * Math.min(1, dt * 6);
      ph += dt * (4 + v * 2.1); var S = Math.sin(ph), joy = p.joy > 0 ? Math.min(1, p.joy * 2) : 0, br = Math.sin(t * 2.4), hop = joy * Math.abs(Math.sin(t * 8)) * 0.24 * soft, L = go * 0.62, up = 0, sq = 0;
      if (B.by && !B.one) {
        up = go * Math.abs(S) * 0.055 * soft + hop; sq = br * 0.012 * (1 - go);
        rot('fL', S * L); rot('rR', S * L); rot('fR', -S * L); rot('rL', -S * L); rot('legL', S * L); rot('legR', -S * L); rot('armL', -S * L * 0.8 + joy * 1.3, 0, 0); rot('armR', S * L * 0.8 + joy * 1.3, 0, 0);
        rot('body', go * 0.05, 0, S * go * 0.05 * soft); rot('head', -go * 0.04 + br * 0.018 - joy * 0.16, nod * 0.85, Math.sin(t * 0.9) * 0.03 * (1 - go)); rot('tail', 0, Math.sin(t * (joy ? 15 : 3 + go * 6)) * (0.12 + joy * 0.35 + go * 0.12), 0); rot('earL', 0, 0, Math.max(0, Math.sin(t * 1.3) - 0.93) * 3); rot('earR', 0, 0, -Math.max(0, Math.sin(t * 1.3 + 2) - 0.93) * 3);
        ['fL', 'fR', 'rL', 'rR', 'legL', 'legR'].forEach(function (n, i) { var b = by[n]; if (b) b.position.y = b.userData.y + Math.max(0, (i % 3 === 0 ? 1 : -1) * Math.cos(ph)) * 0.05 * go; });
      } else if (B.by) {                                                         // 四角い子は、ぴょんと跳ねて進む
        var J = Math.abs(S); up = go * J * 0.26 * soft + hop; sq = go * (J - 0.5) * 0.16 * soft + br * 0.018 * (1 - go); rot('root', -go * 0.10 * Math.cos(ph * 2) * soft, nod * 0.8, 0);
      }
      if (B.by) {
        blink -= dt; if (blink < -0.13) blink = 2 + Math.random() * 3; show('e_normal', !joy || !by.e_happy, blink < 0 ? 0.12 : joy && !by.e_happy ? 0.3 : 1); show('e_happy', !!joy); show('m_smile', !joy || !by.m_open); show('m_open', !!joy); ['e_ko', 'e_hurt', 'm_o', 'm_wavy'].forEach(function (n) { show(n, false); });
        B.m.rotation.y = yaw; B.m.scale.set(B.s * K * (1 - sq * 0.5), B.s * K * (1 + sq), B.s * K * (1 - sq * 0.5));
      } else {                                                                   // 絵：歩くと跳ねて左右に傾く、止まると息をする
        var tx = joy ? o.tx.joy : o.tx.idle; B.mt.map = tx; up = go * Math.abs(S) * 0.15 * soft + hop; sq = go * (Math.abs(S) - 0.5) * 0.12 * soft + br * 0.022 * (1 - go); B.mt.rotation = S * go * 0.09 * soft; B.m.scale.set(B.h * K * tx.w * (1 - sq * 0.7), B.h * K * (1 + sq), 1);
      }
      B.m.position.set(p.x, p.y + up, p.z); var f = p.floor == null ? p.y : p.floor, hgt = p.y + up - f; sh.position.set(p.x, f + 0.025, p.z); sh.scale.setScalar(Math.max(0.5, (B.one ? 1.15 : B.by ? Math.max(1.35, B.h * K * 0.85) : Math.max(1.35, B.h * K * 0.72)) - hgt * 0.5)); return go > 0 || joy > 0;
    }
    return { o: g, tick: tick, h: B.h, tint: function (c) { B.mt.color.set(c); }, fade: function (v) { var tr = !B.by || v < 1; if (B.mt.transparent !== tr) { B.mt.transparent = tr; B.mt.needsUpdate = true; } B.mt.alphaTest = v < 1 || B.by ? 0 : 0.3; B.mt.opacity = v; sm.opacity = v; }, tris: o.data ? o.data.i.length / 3 : 2, close: function () { if (B.m.geometry && o.data) B.m.geometry.dispose(); if (B.m.skeleton) B.m.skeleton.dispose(); B.mt.dispose(); sm.dispose(); sg.dispose(); st.dispose(); } };
  }
  root.Nakama3d = { load: load, make: make };
})(window);
