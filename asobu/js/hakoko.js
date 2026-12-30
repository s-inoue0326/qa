// 宝箱の子（本人 2026-12-29「宝箱に目と手足が生えてるやつが、ちょこちょこ走ってきて、助けて開けて、みたいな感じ」）。js/aida.js が使う。
// 3Dの遊びの地面を本当に走って来て、主人公の前（カメラから見て 主人公のむこう側・少し横）で止まり、主人公を見て頼む。平らな絵を重ねない（足が地面に着かず、主人公に重なって不自然だった）
//   make(B, g, still)  B＝遊びの側が渡す場所 { T3, scene, cam, p（Aruku3D の体。p.under・p.free を使う） }、g＝読んだ GLB { scene, animations }
//   tick(dt)＝毎コマ、at()＝頭の上の画面の場所 [x, y, 箱の高さpx]、st＝'hashiru'→'tomaru'→'tanomu'、yorokobi()＝開いて喜ぶ、close()
(function (root) {
  'use strict';
  var RUN = 4.3, NEAR = 3.2, TALL = 1.15, memo = {};
  function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function load(u) { return memo[u] || (memo[u] = new Promise(function (ok) { new root.GM_THREE.GLTFLoader().load(u, ok, null, function (e) { console.error(e); delete memo[u]; ok(null); }); })); }
  function make(B, g, still) {
    var T3 = B.T3, p = B.p, v = new T3.Vector3(), o = new T3.Group(), body = g.scene.clone(true), mx = new T3.AnimationMixer(body), cl = {}, now = null, own = [], k = { st: '', x: 0, y: 0, z: 0, yaw: 0 }, to = null, t = 0, pop = 1, lost = 0;
    body.traverse(function (m) { if (m.isMesh) { var q = m.material; m.material = new T3.MeshLambertMaterial({ color: q.color, vertexColors: !!q.vertexColors, side: q.side }); own.push(m.material); m.frustumCulled = false; } }); o.add(body); B.scene.add(o);
    g.animations.forEach(function (a) { cl[a.name] = mx.clipAction(a); });
    var sh = root.Aruku3D.shade(T3, { get x() { return k.x; }, get y() { return k.y; }, get z() { return k.z; }, under: function () { return k.y; } }); B.scene.add(sh.m);
    function act(n, once) { k.st = n; t = 0; var a = cl[n]; if (!a) return; a.reset(); a.setLoop(once ? T3.LoopOnce : T3.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = true; a.play(); if (now && now !== a) now.crossFadeTo(a, 0.12, false); now = a; }
    // 立てる高さ。床が無い・段が高い所は null。泳いでいる時など 床が遠い所は、主人公と同じ高さに うかぶ
    var fly = false, ura = 0, mawa = 0;
    function hito(x, z) { return !!B.yoke && B.yoke().some(function (h) { return Math.hypot(h.x - x, h.z - z) < 1.1; }); }   // 立っている人や仲間（B.yoke が返す {x, z}）とは 重ならない
    function floor(x, z, y) { if (hito(x, z)) return null; if (fly) return p.free(x, p.y, z) ? p.y : null; var u = p.under(x, y + 1.15, z, 3); return u == null || Math.abs(u - y) > 1.1 || !p.free(x, u + 0.02, z) ? null : u; }
    function look() { var a = B.cam.position; return Math.atan2(p.x - a.x, p.z - a.z); }   // カメラから主人公への向き
    // 主人公の前の 立てる所をさがし、そこへ まっすぐ走れる いちばん遠い所から始める
    // B.hashi（自分の家）：建てている所を ふさがないように、画面の左右のはしに近い 立てる所で、少し奥（スティックやボタンに かからない所）で待つ（お子さんの声「箱がじゃまで、家が建てられません」12-30）。無ければ いつもの前
    function hashi() {
      var f = look(), best = null, n = 0; [2.6, 3.4, 4.2, 5, 5.8].forEach(function (r) { [0.3, 0.45, 0.6, 0.85, 1.1, 1.35].forEach(function (b) { [b, -b].forEach(function (a) {
        var x = p.x + Math.sin(f + a) * r, z = p.z + Math.cos(f + a) * r, y = floor(x, z, p.y), w, e; if (y == null) return; v.set(x, y + 0.5, z).project(B.cam); w = Math.abs(v.x); if (v.z > 1 || w > 0.86 || w < 0.55 || Math.abs(v.y) > 0.75 || hid(x, y + 0.6, z)) return;
        e = Math.abs(w - 0.7) + Math.max(0, -0.06 - v.y) * 1.5 + Math.max(0, v.y) * 1.2; if (!best || e < best.e) best = { e: e, v: 9, n: 0, x: x, y: y, z: z, to: [x, z] }; }); }); }); return best;
    }
    function plan() {
      var h0 = B.hashi && hashi(); if (h0) return h0;
      var f = look(), d0 = p.under(p.x, p.y + 0.1, p.z, 24), best = null; fly = d0 == null || p.y - d0 > 1.6;
      (B.cam.aspect < 0.8 ? [0.68, -0.68, 0.5, -0.5] : [0.72, -0.72, 0.5, -0.5]).concat([0.95, -0.95, 1.25, -1.25, 1.7, -1.7]).forEach(function (a) {
        if (best && best.v > 3.5) return; var tx = p.x + Math.sin(f + a) * NEAR, tz = p.z + Math.cos(f + a) * NEAR, ty = floor(tx, tz, p.y); if (ty == null) return; v.set(tx, ty + 0.5, tz).project(B.cam); var pen = Math.abs(v.x) > 0.72 || v.z > 1 || hid(tx, ty + 0.6, tz) ? 7 : 0;   // 止まる所が 画面のはしに かくれない方を選ぶ
        var sg = a < 0 ? -1 : 1; [a * 0.6, a * 1.4, a, sg * 1.2, sg * 1.57, sg * 2].forEach(function (b) { var x = tx, z = tz, y = ty, n = 0, u; while (n < 9) { var nx = x + Math.sin(f + b) * 0.17, nz = z + Math.cos(f + b) * 0.17; u = floor(nx, nz, y); if (u == null || Math.hypot(nx - p.x, nz - p.z) < 1.2) break; x = nx; z = nz; y = u; n += 0.17; } if (!best || n - pen > best.v + 0.5) best = { v: n - pen, n: n, x: x, y: y, z: z, to: [tx, tz] }; });
      }); return best;
    }
    // カメラから見て、かべや木のうしろに かくれるか
    function hid(x, y, z) { var c = B.cam.position, d, m, S = p.o && p.o.solidAt || B.solidAt; if (!S) return false; d = new T3.Vector3(x - c.x, y - c.y, z - c.z); m = d.length(); d.divideScalar(m); return !!root.Aruku3D.cast(S, c, d, m - 0.3); }
    function start() { var b = plan(); if (!b) return false; k.x = b.x; k.y = b.y; k.z = b.z; to = b.to; pop = b.n < 2.5 ? 0 : 1; k.yaw = Math.atan2(to[0] - k.x, to[1] - k.z); act('hashiru'); put(); return true; }
    function put() { var s = pop < 1 ? 1 - Math.pow(1 - pop, 3) : 1; o.position.set(k.x, k.y + (pop < 1 ? Math.sin(pop * Math.PI) * 0.5 : 0), k.z); o.scale.setScalar(Math.max(0.01, s)); o.rotation.y = k.yaw; }
    function turn(a, dt, v) { k.yaw = wrap(k.yaw + wrap(a - k.yaw) * (1 - Math.exp(-dt * v))); }
    k.tick = function (dt) {
      dt = Math.min(dt, 0.05); t += dt; pop = Math.max(0, Math.min(1, pop + dt * (kie ? -2.8 : 2.6)));
      if (kie) { put(); mx.update(dt); return; }
      if (k.st === 'hashiru') {
        var dx = to[0] - k.x, dz = to[1] - k.z, d = Math.hypot(dx, dz), s = Math.min(d, RUN * dt * (d < 1 ? 0.75 : 1)); if (d > 0.02) turn(Math.atan2(dx, dz), dt, 12);
        if (d > 0.06) { var nx = k.x + dx / d * s, nz = k.z + dz / d * s, u = floor(nx, nz, k.y); if (u == null && !fly) { u = p.under(nx, k.y + 0.6, nz, 2); if (u != null && Math.abs(u - k.y) > 0.6) u = null; }   // さくの角などに 少しかするだけなら、止まらずに通る
          if (u == null || Math.hypot(nx - p.x, nz - p.z) < 1.1) { lost += dt; act_stop(); } else { k.x = nx; k.z = nz; k.y += (u - k.y) * (1 - Math.exp(-dt * 16)); } } else act_stop();
      } else {
        turn(Math.atan2(p.x - k.x, p.z - k.z), dt, 9); if (k.st === 'tomaru' && t > 0.5) act('tanomu');
        var far = Math.hypot(p.x - k.x, p.z - k.z); if (k.st === 'tanomu' && t > 0.6 && !mawa && far < 5 && (ura = kage() ? ura + dt : 0) > 1.2 && p.on !== false) { ura = -3; mawa = 1; chase(far); }   // 主人公が歩いて行っても、追いかけない（本人 12-30「宝箱から逃げます」）。ボタンや主人公の かげに 入った時だけ、よける（1回だけ。ゆっくり通りすぎる時に、何度も前へ回り込まない）
        k.tooi = far > 14 || Math.abs(p.y - k.y) > 6;   // はなれたら aida.js が帰す
      }
      mx.update(still ? dt * 0.6 : dt); put(); sh.tick();
    };
    function act_stop() { act('tomaru', true); }
    // カメラから見て、主人公より手前に来た（ボタンに重なる）・主人公の真うしろに かくれた
    function kage() { var f = look(), x = k.x - p.x, z = k.z - p.z, a = x * Math.sin(f) + z * Math.cos(f), b = Math.abs(x * Math.cos(f) - z * Math.sin(f)); return a < -0.7 || a > 0 && b < 0.4; }
    function chase(far) { var b = plan(); if (!b) return; if (far > 9 || Math.abs(p.y - k.y) > 1.1 || !line(b.to)) { k.x = b.x; k.y = b.y; k.z = b.z; pop = 0; } to = b.to; act('hashiru'); }
    function line(q) { var x = k.x, y = k.y, z = k.z, d = Math.hypot(q[0] - x, q[1] - z), n = Math.ceil(d / 0.17), i, u; for (i = 1; i <= n; i++) { u = floor(k.x + (q[0] - k.x) * i / n, k.z + (q[1] - k.z) * i / n, y); if (u == null || Math.hypot(k.x + (q[0] - k.x) * i / n - p.x, k.z + (q[1] - k.z) * i / n - p.z) < 1.15) return false; y = u; } return true; }
    k.yorokobi = function () { act('yorokobi', true); };
    k.hane = function () { if (k.st !== 'yorokobi' && pop >= 1) pop = 0.45; };   // さわった返事に、ぴょんと はずむ
    var kie = false; k.chijimu = function () { kie = true; };   // 小さくなって 帰る
    k.see = function (v) { o.visible = sh.m.visible = v; if (fly) sh.m.visible = false; };
    function scr(y) { v.set(k.x, k.y + y, k.z).project(B.cam); return [(v.x + 1) / 2, (1 - v.y) / 2, v.z]; }
    k.at = function () { var a = scr(TALL), b = scr(0), h = v.set(p.x, p.y, p.z).project(B.cam).x; return { left: a[0] < (h + 1) / 2, x: a[0], y: a[1], y0: b[1], out: a[2] > 1 || a[0] < 0 || a[0] > 1 || b[1] > 1.12 || b[1] < 0 }; };
    k.close = function () { mx.stopAllAction(); B.scene.remove(o, sh.m); sh.close(); own.forEach(function (m) { m.dispose(); }); };
    return start() ? k : (k.close(), null);
  }
  root.HakoKo = { load: load, make: make };
})(window);
