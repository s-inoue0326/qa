// モンスターハウス専用の広場。同じ描画先を使い、広場にいる間は町を描かない。
(function (root) {
  'use strict';
  // 仲間5体を1枚の絵にまとめ、歩く場所と向きだけを動かす。
  function walkers(T, ids, art) {
    var paper = document.createElement('canvas'), unit = 192, count = ids.length, disposed = false;
    paper.width = unit * count; paper.height = unit;
    var ctx = paper.getContext('2d'), tex = new T.CanvasTexture(paper), g = new T.BufferGeometry();
    var pos = new T.BufferAttribute(new Float32Array(count * 12), 3), uv = [], faces = [], flip = [];
    tex.colorSpace = T.SRGBColorSpace;
    ids.forEach(function (id, i) {
      var data = art(id), image = new Image(), k = 4 * i;
      flip.push(data.flip);
      var a = (i + 0.01) / count, b = (i + 0.99) / count;
      uv.push(a,0,b,0,b,1,a,1);
      faces.push(k,k+1,k+2,k,k+2,k+3);
      image.onload = function () {
        if (disposed) return;
        var scale = (unit - 6) / Math.max(image.width, image.height);
        var w = image.width * scale, h = image.height * scale;
        ctx.drawImage(image, unit * i + (unit - w) / 2, unit - h, w, h);
        tex.needsUpdate = true;
      };
      image.src = data.idle;
    });
    g.setAttribute('position', pos);
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(faces);
    var color = new T.BufferAttribute(new Float32Array(count * 12).fill(1), 3), lit = false;
    g.setAttribute('color', color);
    var mesh = new T.Mesh(g, new T.MeshBasicMaterial({ map: tex, vertexColors: true, alphaTest: 0.35, side: T.DoubleSide }));
    mesh.frustumCulled = false;
    mesh.walk = function (clock, camera, dan, arrival, night) {
      // 足元は街灯の色、顔は明るめ。昼夜の切り替え時だけ同じ絵の頂点色を変える。
      var warm = dan === 5 && !!night;
      if (warm !== lit) {
        lit = warm;
        for (var k = 0; k < color.count; k++) {
          if (!lit) color.setXYZ(k,1,1,1);
          else if (k % 4 < 2) color.setXYZ(k,1.16,0.81,0.52);
          else color.setXYZ(k,1.34,1.08,0.84);
        }
        color.needsUpdate = true;
      }
      var right = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      var front = 10 + root.TochiMachi.MONSTER_HOUSE.radii[dan];
      for (var i = 0; i < count; i++) {
        var t = clock * 0.65 + i * 2, x = 10, z = front - 2.4;
        if (!i) x += Math.sin(t) * (dan === 1 ? 1.6 : 2.3);
        else {
          x += (i % 2 ? -1 : 1) * (i < 3 ? 2.6 : 1.6) + Math.sin(t) * 0.9;
          z = i < 3 ? front - 4.3 : 6.7;
        }
        if (i === count - 1 && arrival < 1) {
          var approach = Math.min(1, arrival * 1.6);
          var along = Math.max(0, (arrival - 0.625) / 0.375);
          var lane = i < 3 ? along : Math.max(0, (along - 0.8) * 5);
          x = 10 + (x - 10) * lane;
          z = front + 2 - 4.4 * approach + (z - front + 2.4) * along;
        }
        var y = 0.03 + Math.abs(Math.sin(t * 9)) * 0.13;
        if (dan >= 4 && z > 8 && z < 14) y += 0.42 * Math.sin(Math.PI * (z - 8) / 6);
        var width = (Math.cos(t) < 0) !== !!flip[i] ? -1 : 1;
        for (var j = 0; j < 4; j++) {
          var dx = (j === 1 || j === 2 ? 1 : -1) * width;
          pos.setXYZ(4*i+j, x + right.x * dx, y + (j >= 2 ? 2 : 0), z + right.z * dx);
        }
      }
      pos.needsUpdate = true;
    };
    mesh.free = function () { disposed = true; tex.dispose(); g.dispose(); mesh.material.dispose(); };
    return mesh;
  }

  function open(o) {
    var T = o.T, V = o.view, I = o.icons, model = o.model, rule = o.rule, el = o.el;
    var scene = new T.Scene(), camera = new T.PerspectiveCamera(46, 1, 0.1, 140);
    var panel = document.createElement('div'), night = !V.isDay, wasDay = V.isDay;
    var house, garden, stack, pals, state, time = 0, locked = false, gone = false, flying, arrival = 1;
    var yaw = 0.16, target = yaw, inside = false, zoom = 0, drag, tip, voice;
    var plot = root.TochiMachi.MONSTER_HOUSE;
    panel.className = 'tc-mh';
    panel.innerHTML = '<header><button data-mh="back">' + I.l + 'まち</button><b>' + plot.n +
      '</b><button data-mh="day"></button></header>' +
      '<div class="tc-mh-stock">' + I.put + '<strong></strong><span></span></div>' +
      '<button data-mh="inside"></button><div class="tc-mh-foot"><div class="tc-mh-tip"><i></i><span></span><button data-mh="voice" aria-label="もういちど きく">' + I.yomi + '</button></div>' +
      '<div class="tc-mh-sign"><div></div><progress></progress><button data-mh="solve"></button></div></div>';
    var find = function (q) { return panel.querySelector(q); };
    var back = find('[data-mh=back]'), enter = find('[data-mh=inside]'), light = find('[data-mh=day]');
    var solve = find('[data-mh=solve]'), sign = find('.tc-mh-sign'), stock = find('strong'), hint = find('.tc-mh-tip');
    var reader = find('[data-mh=voice]');
    reader.hidden = !root.Yomi || !root.Yomi.ok();
    function speak() {
      if (voice && !reader.hidden) root.Yomi.say(voice);
    }
    reader.onclick = speak;
    function tell(words, icon, auto, src) {
      hint.hidden = !words;
      voice = words;
      hint.querySelector('span').textContent = words;
      var stamp = hint.querySelector('i');
      stamp.innerHTML = I[icon] || I.dome;
      if (src) { var pic = new Image(); pic.src = src; stamp.replaceChildren(pic); }
      if (auto) speak();
    }
    function lesson() {
      if (state.dan < rule.stages && !o.left()) return tell('ブロックが なくても、とくと そだつよ！', 'dome', true);
      if (!state.q) return tell('1もん とくと、てもちの ブロックを ' + Math.min(o.left(), rule.perAnswer) + 'こ つむよ！', 'atsu', true);
      var left = rule.perStage - state.q % rule.perStage;
      if (left === 1 && model.next && model.next()) return tell('あと 1もん とくと、なかまが くるよ！', 'walk', true, model.art(model.next()).idle);
      if (!state.dan) return tell('あと ' + left + 'もん とくと、ドームが できるよ！', 'dome', true);
      if (!o.seen.dk_mhIn && !inside) return tell('なかへ を おすと、ドームに はいれるよ。', 'walk', true);
      if (state.dan === rule.stages && !o.seen.dk_mhNight && !night) return tell('つきを おすと、あかりが つくよ。', 'moon', true);
      if (state.dan < rule.stages && !o.seen.dk_mhGrow) return tell('あと ' + left + 'もん とくと、もっと おおきく なるよ！', 'dome', true);
      tell('');
    }
    function update() {
      stock.textContent = o.left();
      find('.tc-mh-stock span').textContent = 'つんだ ' + state.use + 'こ';
      var done = state.dan >= rule.stages, q = state.q % rule.perStage;
      sign.firstChild.textContent = done ? '5だん　かんせい！' : (state.dan + 1) + 'だんめ　あと ' + (rule.perStage - q) + 'もん';
      var bar = find('progress');
      bar.max = rule.perStage; bar.value = done ? rule.perStage : q;
      solve.hidden = done || inside;
      var price = Math.min(o.left(), rule.perAnswer);
      solve.innerHTML = I.atsu + (state.q ? 'もう1もん' : '1もん とく') + '<small>−' + price + 'こ</small>';
      sign.hidden = inside;
      enter.hidden = !state.dan;
      enter.innerHTML = (inside ? I.dome : I.walk) + (inside ? 'そとへ' : 'なかへ');
      light.innerHTML = night ? I.sun : I.moon;
      light.setAttribute('aria-label', night ? 'ひるにする' : 'よるにする');
      panel.dataset.dan = state.dan;
      panel.dataset.q = state.q;
    }
    function lock(value) {
      locked = value;
      [back, solve, enter, light].forEach(function (b) { b.disabled = value; });
      if (value) drag = null;
    }
    function sky() {
      V.day(!night);
      var color = night ? '#172352' : '#a0e5ff';
      scene.background = new T.Color(color);
      scene.fog = new T.Fog(color, 43, 92);
    }
    function remove(mesh) { if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); } }
    // n＝手元のブロックで積んだ数。1段目ができるまでは、手元が無くても 解いた分だけ壁が高くなる
    function pile(n) {
      remove(stack); stack = null;
      var all = state.dan ? n : Math.max(n, state.q * rule.perAnswer);
      if (all) { stack = V.monsterStack(state.dan, n, all); scene.add(stack); }
    }
    function clear() {
      remove(garden); remove(stack); stack = null;
      if (house) V.unlot(house);
      if (pals) { scene.remove(pals); pals.free(); pals = null; }
    }
    function build() {
      clear();
      state = Object.assign({ q: 0, dan: 0, use: 0, stack: 0, pal: [] }, model.read());
      garden = V.monsterGarden(state.dan); scene.add(garden);
      house = V.monsterHouse(state.dan);
      if (house) scene.add(house);
      pile(state.stack);
      if (state.pal.length) { pals = walkers(T, state.pal, model.art); scene.add(pals); }
      update();
    }
    function position(dt) {
      var aspect = el.clientWidth / Math.max(1, el.clientHeight), radius = plot.radii[state.dan];
      var easing = o.still ? 1 : 1 - Math.exp(-dt * 6);
      yaw += (target - yaw) * easing;
      zoom += ((inside ? 1 : 0) - zoom) * easing;
      var wide = Math.min(1.18, aspect), span = state.dan ? radius : 7;
      var distance = span * Math.max(3.7, 2.96 / wide);
      var angle = 0.32 + (state.dan ? 0 : 0.17);
      var h = state.dan ? radius * 0.44 : 1.2;
      var y = h + distance * Math.sin(angle), d = distance * Math.cos(angle);
      camera.aspect = aspect; camera.fov = 46 + zoom * 25;
      camera.position.set(10 + Math.sin(yaw) * d * (1 - zoom), y + (2.45 - y) * zoom,
        10 + Math.cos(yaw) * d * (1 - zoom) + (radius - 1.1) * zoom);
      camera.lookAt(10 - Math.sin(yaw) * 6 * zoom, h + (1.45 - h) * zoom, 10 + (radius - 1.1 - Math.cos(yaw) * 6) * zoom);
      if (aspect < 0.85) camera.setViewOffset(el.clientWidth, el.clientHeight, 0, el.clientHeight * 0.046 * (1 - zoom), el.clientWidth, el.clientHeight);
      else camera.clearViewOffset();
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    }
    function finish(result) {
      flying = null;
      delete panel.dataset.flight;
      var stage = result.dan !== state.dan;
      if (stage) build();
      else { state = Object.assign({ stack: 0 }, model.read()); pile(state.stack); update(); }
      o.snd(stage ? 'win' : 'get');
      if (result.join) {
        tell('なかまが ひっこして きたよ！', 'walk', true, model.art(result.join).joy);
        arrival = o.still ? 1 : 0;
        if (arrival < 1) { panel.dataset.arrival = '1'; return; }
      } else if (stage) tell(result.dan + 'だんめが できたよ！', 'dome', true);
      else if (result.take < rule.perAnswer) tell('ブロックが たりなくても すすめるよ！', 'put', true);
      else if (result.q === 1) lesson();
      else if (result.q % rule.perStage === rule.perStage - 1) lesson();
      else tell(result.take + 'こ つんだよ！', 'many');
      lock(false);
    }
    function fly(result) {
      var bits = [];
      if (!result.take || o.still) {
        pile(state.stack + result.take); finish(result); return;
      }
      for (var i = 0; i < result.take; i++) {
        var bit = o.block();
        bit.className = 'tc-mh-bit';
        panel.appendChild(bit); bits.push(bit);
      }
      flying = { bits: bits, t: 0, result: result, landed: 0 };
      panel.dataset.flight = result.take;
      tell(result.take + 'こ つむよ！', 'put');
    }
    function moveBlocks(dt) {
      var f = flying, rect = stock.getBoundingClientRect(), landed = 0;
      f.t += dt;
      f.bits.forEach(function (bit, i) {
        var u = Math.min(1, (f.t - i * 0.065) / 0.79);
        if (u >= 1) { bit.remove(); landed++; return; }
        bit.hidden = u < 0;
        if (u < 0) return;
        var p = new T.Vector3().fromArray(V.monsterBlock(state.dan, state.stack + i)).project(camera);
        var x = rect.left + ((1 + p.x) * el.clientWidth / 2 - rect.left) * u;
        var y = rect.bottom + ((1 - p.y) * el.clientHeight / 2 - rect.bottom) * u - Math.sin(u * Math.PI) * 65;
        bit.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%) scale(' + (1 - u * 0.55) + ')';
      });
      if (f.landed !== landed) { f.landed = landed; pile(state.stack + landed); }
      if (landed === f.bits.length) finish(f.result);
    }
    async function question() {
      if (locked || gone || inside) return;
      var ticket = model.ticket(), result, reply;
      if (ticket == null) return;
      lock(true);
      target = 0;
      var active = true;
      try {
        reply = await o.toi({ machi: true, credit: function () {
          if (gone || !active || result) return;
          result = o.credit(ticket);
        } });
      } catch (error) {
        console.error(error);
        if (!result) return tell('もういちど おしてね。', 'atsu', true);
      } finally {
        active = false;
        if (!gone && !result) lock(false);
      }
      if (gone) return;
      if (!result) {
        if (reply) tell(reply.ok ? 'おなじ もんだいは 1にち 1かいだよ。' : '1かいめで あうと つめるよ。', 'atsu', true);
        else lesson();
        return;
      }
      if (result.dan === 2 && result.q === 2 * rule.perStage) o.learned('mhGrow');
      stock.textContent = o.left();
      fly(result);
    }
    solve.onclick = question;
    enter.onclick = function () {
      if (locked) return;
      inside = !inside; target = 0;
      if (inside) o.learned('mhIn');
      o.snd('tap'); update(); lesson();
    };
    light.onclick = function () {
      if (locked) return;
      night = !night;
      if (night && state.dan === rule.stages) o.learned('mhNight');
      sky(); update(); lesson();
    };
    panel.onpointerdown = function (e) {
      if (locked || e.target.closest('button')) return;
      drag = { id: e.pointerId, x: e.clientX, start: target };
      panel.setPointerCapture(e.pointerId);
    };
    panel.onpointermove = function (e) {
      if (!drag || drag.id !== e.pointerId) return;
      var turn = (e.clientX - drag.x) * 0.007;
      target = Math.max(-1.2, Math.min(1.2, drag.start + (inside ? turn : -turn)));
    };
    panel.onpointerup = panel.onpointercancel = function () { drag = null; };
    function close() {
      if (gone) return;
      gone = true; clear(); V.day(wasDay);
      panel.remove(); el.classList.remove('tc-mh-open');
    }
    back.onclick = function () { if (!locked) { close(); o.leave(); } };
    function step(dt) {
      if (gone) return;
      position(dt);
      if (flying) moveBlocks(dt);
      if (arrival < 1) {
        arrival = Math.min(1, arrival + dt / 1.9);
        if (arrival === 1) { delete panel.dataset.arrival; lock(false); }
      }
      if (!o.still) time += dt;
      if (pals) pals.walk(time, camera, state.dan, arrival, night);
      o.renderer.render(scene, camera);
    }
    el.classList.add('tc-mh-open'); el.appendChild(panel);
    build(); sky(); lesson(); step(0);
    return { step: step, close: close };
  }
  root.TochiMonsterHouse = { open: open, walkers: walkers };
})(window);
