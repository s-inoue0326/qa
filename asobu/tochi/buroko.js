// 町と庭のブロックの子。保存と配布は今までの1問に任せ、ここでは受け取った数だけを覚える。
(function (root) {
  'use strict';
  var reach = 2.9, reachY = 2.6;
  var kinds = ['ita', 'ishi', 'renga', 'maruta', 'yuki', 'suna'];
  var names = { ita: '木《き》', renga: 'れんが' };
  function name(b) { return (names[b.k] || b.n) + 'の ブロック'; }

  // [x, z, 終点のx, 終点のz]。町では道（±18）と区画の間の草地。
  var garden = [[3.5, 7, 3.5, 10], [-4.5, 7, -4.5, 10], [7, 0, 7, 3], [-7, -2, -7, 1]];
  var town = [[-5.8, 20, -5.8, 23.5], [6, 23.5, 6, 26], [-6, -23.5, -6, -20], [6, -23.5, 6, -20],
    [-13, 18, -9, 18], [9, 18, 13, 18], [-12, -18, -8, -18], [8, -18, 12, -18]];
  function blockedPath(p, solid) {
    if (!solid || Math.abs(p[1]) < 16) return false;
    for (var x = Math.floor(p[0] - 0.6); x <= p[2] + 0.6; x++)
      for (var z = Math.floor(p[1] - 0.6); z <= p[3] + 0.6; z++)
        if (solid(x, 0, z) || solid(x, 1, z)) return true;
    return false;
  }
  function clear(C, W, path) {
    for (var x = Math.floor(path[0] - 0.8); x <= Math.floor(path[2] + 0.8); x++) {
      for (var z = Math.floor(path[1] - 0.7); z <= Math.floor(path[3] + 0.7); z++) {
        if (!W.solidAt(x, -1, z)) return false;
        for (var y = C.BASE; y < C.H; y++) {
          var id = W.id(x + 16, y, z + 16);
          if (!id) continue;
          return false;
        }
      }
    }
    return true;
  }
  function place(f, C, W, other, solid) {
    var paths = f.town ? town : garden.concat(town), start = paths.indexOf(f.path);
    for (var i = 1; i <= paths.length; i++) {
      var p = paths[(start + i) % paths.length];
      if (other.indexOf(p) >= 0 || blockedPath(p, solid) || p === f.path || Math.abs(p[1]) < 16 && !clear(C, W, p)) continue;
      f.path = p; f.x = p[0]; f.z = p[1]; f.dir = 1; f.alongX = p[0] !== p[2]; return true;
    }
    return false;
  }

  // 胴は棚の立体そのもの。顔・手・くつは同じ画材で色をまとめ、関節だけを動かす。
  function model(T, V, b) {
    var K = V.kit, g = new T.Group(), body = V.item(b.id), parts = new T.Group(), hands = [], feet = [];
    g.add(body, parts);
    function piece(draw) {
      var out = new K.Out();
      draw(function (x, y, z, w, h, d, c) {
        var rgb = K.rgb(c);
        K.F.forEach(function (face) {
          var l = face.l * 0.72 + 0.28;
          out.face(face.v.map(function (v) {
            return [x + (v[0] - 0.5) * w, y + (v[1] - 0.5) * h, z + (v[2] - 0.5) * d];
          }), 1, rgb, [l, l, l, l], [0, 0, 0, 0]);
        });
      });
      var m = new T.Mesh(K.geo(out), K.M); parts.add(m); return m;
    }
    var ink = '#39263a', milk = '#fff6d9', boot = '#874730';
    piece(function (box) {
      [-1, 1].forEach(function (s) {
        box(s * 0.21, 0.06, 0.51, 0.235, 0.32, 0.08, milk);
        box(s * 0.19, 0.05, 0.55, 0.145, 0.24, 0.09, ink);
        box(s * 0.19 - 0.03, 0.115, 0.598, 0.067, 0.075, 0.016, '#ffffff');
        box(s * 0.33, -0.13, 0.516, 0.15, 0.075, 0.045, '#ff9075');
        box(s * 0.097, -0.137, 0.52, 0.056, 0.058, 0.045, ink);
      });
      box(0, -0.18, 0.52, 0.15, 0.055, 0.045, ink);
      box(0, 0.565, 0, 0.07, 0.16, 0.075, '#437f42');
    });
    [-1, 1].forEach(function (s) {
      var leaf = piece(function (box) { box(0, 0, 0, s > 0 ? 0.27 : 0.19, 0.105, 0.19, s > 0 ? '#9ad64e' : '#51b472'); });
      leaf.rotation.z = s * 0.48; leaf.position.set(s * 0.115, 0.67, 0);
      var hand = piece(function (box) {
        box(0, -0.09, 0, 0.13, 0.24, 0.14, boot);
        box(0, -0.23, 0.035, 0.21, 0.2, 0.23, milk);
      });
      hand.position.set(s * 0.55, -0.06, 0); hand.rotation.z = s * 0.38; hands.push(hand);
      var foot = piece(function (box) {
        box(0, 0.18, 0, 0.14, 0.22, 0.15, milk);
        box(0, 0.085, 0.055, 0.26, 0.17, 0.365, boot);
      });
      foot.position.x = s * 0.26; feet.push(foot);
    });
    return { g: g, parts: parts, pose: function (s, flinch) {
      for (var i = 0; i < 2; i++, s = -s) {
        hands[i].rotation.x = s * 0.7 - flinch;
        feet[i].position.setY(-0.76 + Math.max(0, s) * 0.12).setZ(s * 0.15);
      }
    } };
  }

  // 札の場所は頭上が第一候補。端では内側へ、ほかの札やボタンにかかる時だけ横か上下へよける。
  function fit(cx, top, w, h, width, height, avoid) {
    var x = Math.max(5, Math.min(width - w - 5, cx - w / 2)), best, cost = Infinity;
    function tryAt(a, y) {
      a = Math.round(Math.max(5, Math.min(width - w - 5, a)));
      y = Math.round(Math.max(5, Math.min(height - h - 5, y)));
      var d = Math.abs(x - a) + Math.abs(y - top) * 1.35;
      if (d >= cost || avoid.some(function (r) {
        return a < r.right + 4 && a + w > r.left - 4 && y < r.bottom + 5 && y + h > r.top - 4;
      })) return;
      cost = d; best = { left: a, top: y, right: a + w, bottom: y + h };
    }
    tryAt(x, top);
    if (best) return best;
    avoid.forEach(function (r) {
      tryAt(x, r.top - h - 5); tryAt(x, r.bottom + 6);
      tryAt(r.left - w - 5, top); tryAt(r.right + 5, top);
    });
    if (!best) avoid.forEach(function (r) {
      tryAt(5, r.bottom + 6); tryAt(width - w - 5, r.bottom + 6);
    });
    return best;
  }

  function run(o) {
    var T = o.T3, el = o.el, opt = o.opt, so = o.SO, C = o.C, kids = [], next = 0, dirty = true;
    var v = new T.Vector3(), blocks = [], avoid, layout = '', dead = false, asking = false;
    function text(s) { return opt.small ? o.kana(s) : o.F(s); }
    function hide(f) { f.m.g.visible = false; f.tag.hidden = true; }
    function remove(f) {
      o.scene.remove(f.m.g); f.tag.remove();
      f.m.g.traverse(function (m) { if (m.geometry) m.geometry.dispose(); });
    }
    function paths(f) { return kids.filter(function (k) { return k && k !== f; }).map(function (k) { return k.path; }); }
    function badge(f, box) {
      var t = f.tag;
      if (box) {
        f.on = box.on;
        t.innerHTML = '<span>あと' + (box.per - box.on) + ' ' + '●'.repeat(box.on) + '○'.repeat(box.per - box.on) + '</span><i><b></b></i>';
      } else {
        t.innerHTML = '<span>' + text(name(f.b)) + '</span><i><b></b></i>';
        var mix = document.createElement('canvas'), x = mix.getContext('2d');
        mix.width = mix.height = 64;
        ['renga', 'maruta', 'c_ao'].forEach(function (k, i) {
          x.drawImage(o.copy(C.KEY[k].id), [12, 0, 24][i], i ? 24 : 0, 40, 40);
        });
        mix.title = 'どのブロックにも つかえるよ'; t.insertBefore(mix, t.firstChild);
      }
      t.insertBefore(o.copy(f.b.id), t.firstChild); f.bar = t.lastChild;
      if (o.te) t.insertAdjacentHTML('beforeend', '<u>' + o.te + '</u>');
    }
    function spawn(isTown, last, other, box) {
      var f = { buro: true, town: isTown, path: last && last.path, hp: so.HP, p: {}, n: 0, t: 0, hit: 0, y: 0 };
      if (!place(f, C, o.land(), paths(last), o.solid)) return null;
      f.special = !!box;
      if (box) f.b = C.KEY[box.k];
      else do { f.b = C.KEY[kinds[next++ % kinds.length]]; } while (last && f.b === last.b || other && f.b === other.b);
      f.m = model(T, o.V, f.b);
      var t = f.tag = document.createElement('div');
      t.className = 'tc-buro'; badge(f, box);
      hide(f); el.appendChild(t); o.scene.add(f.m.g); return f;
    }
    function layoutKey() {
      return el.className + el.clientWidth + ',' + el.clientHeight + ',' + el.style.getPropertyValue('--ob') +
        Array.prototype.map.call(el.querySelectorAll('.tc-msg.on,.lt,.ar-l.on,.tc-q:not([hidden]),.tc-bed:not([hidden])'), function (e) { return e.className + e.textContent; }).join();
    }
    function obstacles() {
      var key = layoutKey();
      if (key !== layout) {
        layout = key; blocks = [];
        el.querySelectorAll('.tc-top,.tc-tool,.tc-bar,.tc-r4open,.tc-r4area,.tc-q,.tc-bed,.ar-s,.ar-b,.obi,.ygi.ob,.tc-msg.on,.lt-b,.ar-l.on').forEach(function (b) {
          var r = b.getBoundingClientRect();
          if (r.width && r.height && root.getComputedStyle(b).visibility !== 'hidden') blocks.push(r);
        });
        var hm = document.getElementById && document.getElementById('end'), hr = hm && hm.getBoundingClientRect();   // 左上の「ホーム」は、この画面の外（あそぶページ）に置いてある
        if (hr && hr.width && root.getComputedStyle(hm).visibility !== 'hidden') { var er = el.getBoundingClientRect(); blocks.push({ left: hr.left - er.left, top: hr.top - er.top, right: hr.right - er.left, bottom: hr.bottom - er.top, width: hr.width, height: hr.height }); }
      }
      return blocks.slice();
    }
    // 家の向こうにいる時、屋根や壁の上に札だけを出さない。
    function blocked(f, eye, lift) {
      if (!o.solid) return false;
      var dx = eye.x - f.x, dy = eye.y + lift - 1.25, dz = eye.z - f.z;
      var n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) * 2);
      for (var i = 1; i < n; i++) {
        var t = i / n;
        if (o.solid(Math.floor(f.x + dx * t), Math.floor(1.25 + dy * t), Math.floor(f.z + dz * t), true)) return true;
      }
      return false;
    }
    function label(f, cam, near) {
      var tag = f.tag, a = f.m.g.position, w = el.clientWidth, h = el.clientHeight;
      v.set(a.x, a.y + 0.88, a.z).project(cam);
      if (Math.abs(v.x) > 1.06 || Math.abs(v.y) > 1 || v.z > 1 || v.z < -1 || f.die || blocked(f, cam.position, 0)) { tag.hidden = true; return; }
      if (!avoid) avoid = obstacles();
      var height = near ? 49 : 38, at = fit((v.x + 1) * w / 2, (1 - v.y) * h / 2 - height, near ? 190 : 148, height, w, h, avoid);
      tag.hidden = !at; if (!at) return;
      avoid.push(at); tag.style.transform = 'translate(' + Math.round(at.left) + 'px,' + at.top + 'px)';
      tag.classList.toggle('chika', near); f.near = near; f.bar.hidden = !near || f.special; f.bar.firstChild.style.width = f.hp * 100 / so.HP + '%';
    }
    function drop(f, n, q) {
      var a = o.seen(f.x, 1.15, f.z), b = o.seen(q.x, q.y + 1.3, q.z);
      function fly(e, dx, dy, ms) {
        e.className = 'tc-kakera'; e.style.left = a[0] + 'px'; e.style.top = a[1] + 'px'; el.appendChild(e);
        if (!opt.still && e.animate) e.animate([{ transform: 'translate(-50%,-50%)' },
          { transform: 'translate(' + (dx / 2 - 10) + 'px,-72px)', offset: 0.45 },
          { transform: 'translate(' + dx + 'px,' + dy + 'px)', opacity: 0 }], { duration: ms, fill: 'both' });
        setTimeout(function () { e.remove(); }, ms);
      }
      var plus = document.createElement('strong'); plus.textContent = '＋' + n;
      if (!opt.still) for (var i = -1; i <= 1; i++) fly(o.copy(f.special ? C.KEY.ita.id : f.b.id), b[0] - a[0] + i * 16, b[1] - a[1], 520 + i * 70);
      fly(plus, -16, -92, 940);
    }
    function loot(items, at) {
      if (!items.length || dead) return;
      if (root.Loot) return root.Loot.play(items, { from: at, box: el, still: opt.still });
      o.msg(items.map(function (x) { return x.name + ' ＋' + x.n; }).join('<br>'));
    }
    function item(b, n, title) { return { img: o.copy(b.id).toDataURL(), name: text(title || b.n), n: n, snd: 'item' }; }
    function welcome(up, boxes, material, at) {
      var list = [];
      if (up) list.push(material ? item(material, up, name(material)) : item(C.KEY.renga, up, 'ブロック'));
      Object.keys(boxes || {}).forEach(function (k) { if (C.KEY[k]) list.push(item(C.KEY[k], boxes[k])); });
      return loot(list, at);
    }
    function hit(q) {
      var best = null, dist = reach;
      kids.forEach(function (f) {
        if (!f || f.die || !f.m.g.visible || Math.abs(q.y) >= reachY) return;
        var d = Math.hypot(q.x - f.x, q.z - f.z);
        if (d < dist && !blocked(f, q, 1.25)) { dist = d; best = f; }
      });
      return best;
    }
    async function fight(f, toi, q) {
      if (dead || asking || hit(q) !== f) return;
      if (o.onHit) o.onHit();
      asking = true;
      var r;
      try { r = await toi({ teki: 1 }); } finally { asking = false; }
      if (dead || !r || r.quit || r.photo) return;
      // 5問ごとの特別な材料は、実際に届いた数を棚にも反映する。最後の1問なら合計と並べる。
      if (r.n > 0 && opt.nextBox && opt.arrivals) {
        f.boxes = opt.arrivals(); opt.next = opt.nextBox();
        Object.keys(f.boxes).forEach(function (k) { opt.have[k] = (opt.have[k] || 0) + f.boxes[k]; });
        o.refresh();
      }
      return answer(f, r, q);
    }
    function answer(f, r, q) {
      if (f.special) {
        if (r.n) drop(f, r.n, q);
        if (f.boxes) welcome(0, f.boxes);
        f.boxes = null; f.hit = 0.25;
        o.snd(r.n ? 'get' : 'tap'); return;
      }
      var end = so.hurt(f, r.ok ? 2 : 1, q);
      if (r.n > 0) { f.n += r.n; drop(f, r.n, q); }
      o.snd(end && f.n ? 'win' : 'hit');
      if (!end) { if (f.boxes) welcome(0, f.boxes); f.boxes = null; return; }
      if (!f.n) {
        f.hp = so.HP; f.p.wait = f.die = 0;
        return o.msg('もう1回《かい》 たたかおう');
      }
      f.back = Date.now() + f.p.wait * 1000;
      o.select(f.b);
      return new Promise(function (done) { f.done = done; });
    }
    function finish(f, q) {
      hide(f);
      if (!f.done) return;
      f.done(); f.done = null;
      if (!dead) welcome(f.n, f.boxes, f.b, q && o.seen(q.x, q.y + 1.35, q.z));
    }
    function pose(f, q, dt, d) {
      var g = f.m.g, near = d < 4.8, walk = d >= reach && !f.hit && !f.die && !opt.still;
      if (walk) {
        var axis = f.alongX ? 'x' : 'z', i = f.alongX ? 0 : 1;
        f.t += dt; f[axis] += f.dir * dt * 0.48;
        if (f[axis] >= f.path[i + 2] || f[axis] <= f.path[i]) f.dir = -f.dir;
      }
      var yaw = !walk && near ? Math.atan2(q.x - f.x, q.z - f.z) : f.alongX ? f.dir * Math.PI / 2 : f.dir > 0 ? 0 : Math.PI;
      var turn = yaw - g.rotation.y;
      g.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (walk || opt.still ? 1 : Math.min(1, dt * 7));
      f.hit = Math.max(0, f.hit - dt);
      var u = opt.still ? 0 : Math.sin(f.hit * Math.PI * 2), s = walk ? Math.sin(f.t * 6) : 0;
      g.position.set(f.x + (f.kx || 0) * u * 0.06, 0.76 + Math.abs(s) * 0.055 + u * 0.2, f.z + (f.kz || 0) * u * 0.06);
      g.rotation.z = s * 0.055; g.rotation.x = -u * 0.29; f.m.pose(s, u);
      if (!f.die) return;
      f.die += dt;
      if (opt.still || f.die >= 1.45) return finish(f, q);
      var spin = Math.min(1, Math.max(0, (f.die - 0.25) / 0.65)), fly = Math.max(0, (f.die - 0.96) / 0.49);
      g.rotation.y = yaw + spin * Math.PI * 2 + fly * 2; f.m.parts.visible = spin < 0.5;
      g.position.x += (q.x - f.x) * fly; g.position.z += (q.z - f.z) * fly;
      g.position.y += spin * 0.56 + Math.sin(spin * Math.PI) * 0.7 + Math.sin(fly * Math.PI) * 0.6 + q.y * fly;
      g.scale.setScalar(1 - fly * 0.9);
    }
    function tick(A, dt) {
      if (dead) return;
      if (!A) { kids.forEach(function (f) { if (f && (f.done || f.m.g.visible)) finish(f); }); return; }
      if (asking) return;
      var q = A.player, projected = false; avoid = null;
      var box = opt.nextBox && opt.nextBox();
      for (var i = 0; i < (box ? 3 : 2); i++) {
        var f = kids[i], other = kids[1 - i], special = i === 2 && box;
        if (special && f && f.b.k !== box.k) {
          var previous = f;
          f = kids[i] = spawn(false, previous, null, box);
          remove(previous);
        }
        if (special && f && f.on !== box.on) badge(f, box);
        if (!f || f.back && !f.done && Date.now() >= f.back) {
          if (f) remove(f);
          f = kids[i] = spawn(i === 1, f, other, special); if (!f) continue;
        } else if (dirty && !f.die && (Math.abs(f.path[1]) < 16 ? !clear(C, o.land(), f.path) : blockedPath(f.path, o.solid))) place(f, C, o.land(), paths(f), o.solid);
        var d = Math.hypot(q.x - f.x, q.z - f.z);
        if (f.die && !f.done || d > 18) { if (f.done || f.m.g.visible) finish(f); continue; }
        f.m.g.visible = true;
        pose(f, q, dt, d);
        if (!projected) { A.camera.updateMatrixWorld(); projected = true; }
        label(f, A.camera, d < reach && Math.abs(q.y) < reachY);
      }
      dirty = false;
    }
    // 画面の (px, py) が ブロックの子の体の上か
    function over(px, py) {
      return kids.some(function (f) {
        if (!f || f.die || !f.m.g.visible || f.tag.hidden) return false;
        var a = f.m.g.position, p = o.seen(a.x, a.y, a.z), q = o.seen(a.x, a.y + 0.8, a.z);
        return Math.hypot(p[0] - px, p[1] - py) < Math.max(44, Math.abs(p[1] - q[1]) * 1.25);
      });
    }
    function close() { dead = true; kids.forEach(function (f) { if (f) { finish(f); remove(f); } }); kids.length = 0; }
    return { tick: function (A, dt) {
      try { tick(A, dt); } catch (e) { close(); console.error(e); }
    }, hit: hit, over: over, fight: fight, welcome: welcome, close: close, changed: function () { dirty = true; layout = ''; }, kids: kids };
  }
  root.TochiBuro = { run: run };
  if (typeof module !== 'undefined') module.exports = root.TochiBuro;
})(typeof window === 'undefined' ? globalThis : window);
