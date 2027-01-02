// モンスターハウス専用の広場。同じ描画先を使い、広場にいる間は町を描かない。
(function (root) {
  'use strict';
  // 仲間の絵は まわりの空きが広い。体のある所だけを探す（広場でも名札でも、体が小さくならないように）
  function body(image) {
    var c = document.createElement('canvas'), n = 64, x0 = n, y0 = n, x1 = 0, y1 = 0;
    c.width = c.height = n;
    var ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0, n, n);
    var d = ctx.getImageData(0, 0, n, n).data;
    for (var i = 0; i < n * n; i++) if (d[i * 4 + 3] > 40) {
      var x = i % n, y = i / n | 0;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1);
    }
    if (x1 <= x0) { x0 = y0 = 0; x1 = y1 = n; }
    var u = image.width / n, v = image.height / n;
    return [x0 * u, y0 * v, (x1 - x0) * u, (y1 - y0) * v];
  }
  function badge(src) {
    var c = document.createElement('canvas'), image = new Image();
    c.width = c.height = 116;
    image.onload = function () {
      var b = body(image), k = 112 / Math.max(b[2], b[3]);
      c.getContext('2d').drawImage(image, b[0], b[1], b[2], b[3], 58 - b[2] * k / 2, 58 - b[3] * k / 2, b[2] * k, b[3] * k);
    };
    image.src = src;
    return c;
  }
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
        var b = body(image), scale = (unit - 6) / Math.max(b[2], b[3]), w = b[2] * scale, h = b[3] * scale;
        ctx.drawImage(image, b[0], b[1], b[2], b[3], unit * i + (unit - w) / 2, unit - h, w, h);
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
    mesh.walk = function (clock, camera, arrival, night) {
      // 足元は街灯の色、顔は明るめ。昼夜の切り替え時だけ同じ絵の頂点色を変える。
      var warm = !!night;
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
      var front = 10 + root.TochiMachi.MONSTER_HOUSE.radius;
      for (var i = 0; i < count; i++) {
        var t = clock * 0.65 + i * 2, x = 10, z = front - 2.4;
        if (!i) x += Math.sin(t) * 2.3;
        else {
          x += (i % 2 ? -1 : 1) * (i < 3 ? 2.6 : 1.6) + Math.sin(t) * 0.9;
          z = i < 3 ? front - 4.3 : 6.7;
        }
        if (i === count - 1 && arrival < 1) {
          var approach = Math.min(1, arrival * 1.6);
          var along = Math.max(0, (arrival - 0.625) / 0.375);
          var lane = i < 3 ? along : Math.max(0, (along - 0.8) * 5);
          x = 10 + (x - 10) * lane;
          z = front + 7 - 9.4 * approach + (z - front + 2.4) * along;
        }
        var y = 0.03 + Math.abs(Math.sin(t * 9)) * 0.13;
        if (z > 8 && z < 14) y += 0.42 * Math.sin(Math.PI * (z - 8) / 6);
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

  // 建つ前（足りない・たまった）→ 1回だけ払う → 下から伸びる → 仲間が1体ずつ引っ越して来る。
  // 払いと引っ越しは、見せる前に model が保存する。途中で閉じても、飛ばしても、結果は同じ。
  function open(o) {
    var T = o.T, V = o.view, I = o.icons, model = o.model, rule = o.rule, el = o.el, plot = root.TochiMachi.MONSTER_HOUSE;
    var scene = new T.Scene(), camera = new T.PerspectiveCamera(46, 1, 0.1, 140);
    var panel = document.createElement('div'), night = !V.isDay, wasDay = V.isDay;
    var house, garden, pals, grow, state, time = 0, busy = false, gone = false, moving = false, arrival = 1, pause = 0, wait = 0, LONG = 6.5;
    var yaw = 0.16, target = yaw, inside = false, zoom = 0, near = 0, drag, voice;
    panel.className = 'tc-mh' + (o.still ? ' still' : '');
    panel.innerHTML = '<header><button data-mh="back">' + I.l + 'まち</button><b>' + plot.n +
      '</b><button data-mh="day"></button></header>' +
      '<div class="tc-mh-stock"><i></i><strong></strong></div><button data-mh="inside"></button>' +
      '<div class="tc-mh-foot"><div class="tc-mh-tip"><i></i><span></span><button data-mh="voice" aria-label="もういちど きく">' + I.yomi + '</button></div>' +
      '<div class="tc-mh-sign"><div class="tc-mh-need"><i></i><progress></progress><i>' + I.dome + '</i></div><div class="tc-mh-left"></div>' +
      '<div class="tc-mh-pals"></div><button data-mh="gather"></button><button data-mh="build"></button></div></div>' +
      '<button data-mh="skip">' + I.skip + 'とばす</button>' +
      '<div class="tc-mh-pay" hidden><div><div class="tc-mh-price"><span><i></i><b>' + rule.price + 'こ</b></span><em>' + I.r + '</em><span><i class="d">' + I.dome + '</i></span></div>' +
      '<p></p><button data-mh="no">' + I.x + 'まだ</button><button data-mh="yes">' + I.dome + 'たてる</button></div></div>';
    var find = function (q) { return panel.querySelector(q); }, key = function (k) { return find('[data-mh=' + k + ']'); };
    var back = key('back'), enter = key('inside'), light = key('day'), gather = key('gather'), make = key('build'), skip = key('skip'), yes = key('yes');
    var sign = find('.tc-mh-sign'), stock = find('strong'), hint = find('.tc-mh-tip'), pay = find('.tc-mh-pay'), reader = key('voice');
    [find('.tc-mh-stock i'), find('.tc-mh-need i'), find('.tc-mh-price i')].forEach(function (i) { i.appendChild(o.block()); });
    reader.hidden = !root.Yomi || !root.Yomi.ok();
    reader.onclick = function () { if (voice) say(voice); };
    function say(words) { if (!reader.hidden) root.Yomi.say(words); }
    function tell(words, icon, src) {
      hint.hidden = !words;
      voice = words;
      hint.querySelector('span').textContent = words;
      var stamp = hint.querySelector('i');
      stamp.innerHTML = I[icon] || I.dome;
      if (src) stamp.replaceChildren(badge(src));
      if (words) say(words);
    }
    function lesson() {
      var left = rule.price - o.left();
      if (!state) return left > 0 ? tell('ブロックを あと ' + left + 'こ あつめると、モンスターの いえが たつよ！', 'atsu') :
        tell('ブロックが たまったよ！ たてるを おしてね。', 'dome');
      if (!o.seen.dk_mhIn && !inside) return tell('なかへ を おすと、いえに はいれるよ。', 'walk');
      if (!o.seen.dk_mhNight && !night) return tell('つきを おすと、あかりが つくよ。', 'moon');
      if (!state.pal.length) return tell('なかまが ふえると、ひっこして くるよ！', 'walk');
      tell('');
    }
    function update() {
      var n = o.left(), left = Math.max(0, rule.price - n), bar = find('progress'), list = find('.tc-mh-pals');
      stock.textContent = n;
      bar.max = rule.price; bar.value = Math.min(n, rule.price);
      find('.tc-mh-need').hidden = !!state;
      find('.tc-mh-left').textContent = state ? 'かんせい！' : left ? 'あと ' + left + 'こ' : 'たてられるよ！';
      gather.hidden = !!state || !left;
      gather.innerHTML = I.atsu + 'あつめる';
      make.hidden = !!state || left > 0;
      make.innerHTML = I.dome + 'たてる';
      sign.hidden = inside || !!grow;
      skip.hidden = !grow;
      enter.hidden = !state || !!grow;
      enter.innerHTML = (inside ? I.dome : I.walk) + (inside ? 'そとへ' : 'なかへ');
      light.innerHTML = night ? I.sun : I.moon;
      light.setAttribute('aria-label', night ? 'ひるにする' : 'よるにする');
      // 引っ越して来た仲間の顔。まだの所は、空いた まる
      list.hidden = !state;
      list.innerHTML = '';
      if (state) for (var i = 0; i < rule.pals; i++) {
        var spot = document.createElement('i');
        if (state.pal[i]) { spot.className = 'on'; spot.appendChild(badge(model.art(state.pal[i]).idle)); }
        list.appendChild(spot);
      }
      panel.dataset.state = grow ? 'grow' : state ? 'done' : left ? 'short' : 'ready';
      panel.dataset.pals = state ? state.pal.length : 0;
    }
    function sky() {
      V.day(!night);
      var color = night ? '#172352' : '#a0e5ff';
      scene.background = new T.Color(color);
      scene.fog = new T.Fog(color, 48, 100);
    }
    function clear() {
      if (garden) { scene.remove(garden); garden.geometry.dispose(); garden = null; }
      if (grow) { scene.remove(grow.ring); grow.ring.geometry.dispose(); grow.bits.forEach(function (b) { b.el.remove(); }); grow = null; }
      if (house) { V.unlot(house); house = null; }
      people([]);
    }
    function people(ids) {
      if (pals) { scene.remove(pals); pals.free(); pals = null; }
      if (ids.length) { pals = walkers(T, ids, model.art); scene.add(pals); }
    }
    function build() {
      clear();
      state = model.read() || null;
      garden = V.monsterGarden(!!state); scene.add(garden);
      house = state ? V.monsterHouse() : V.monsterGhost(); scene.add(house);
      if (state) people(state.pal);
      update();
    }
    function position(dt) {
      var aspect = el.clientWidth / Math.max(1, el.clientHeight), easing = o.still ? 1 : 1 - Math.exp(-dt * 6);
      yaw += (target - yaw) * easing;
      zoom += ((inside ? 1 : 0) - zoom) * easing;
      near += ((grow ? 1 : 0) - near) * (o.still ? 1 : 1 - Math.exp(-dt * 1.6));
      // 大きく見せるため、低い所から見上げぎみに、横はばが ほぼいっぱいになる近さで見る
      // 縦長の画面は、離れすぎると手前の丘がかぶる。28までで止めて、写す広さで合わせる
      var far = 27.2 / Math.min(1, aspect), angle = 0.15 - near * 0.05, distance = Math.min(28, far);
      var h = 5.7 + near * 0.6, y = h + distance * Math.sin(angle), d = distance * Math.cos(angle);
      camera.aspect = aspect; camera.fov = (360 / Math.PI * Math.atan(0.4245 * far / distance)) * (1 - zoom) + 71 * zoom;
      camera.position.set(10 + Math.sin(yaw) * d * (1 - zoom), y + (2.45 - y) * zoom,
        10 + Math.cos(yaw) * d * (1 - zoom) + (plot.radius - 1.1) * zoom);
      camera.lookAt(10 - Math.sin(yaw) * 6 * zoom, h + (1.45 - h) * zoom, 10 + (plot.radius - 1.1 - Math.cos(yaw) * 6) * zoom);
      if (aspect < 0.85) camera.setViewOffset(el.clientWidth, el.clientHeight, 0, el.clientHeight * 0.05 * (1 - zoom), el.clientWidth, el.clientHeight);
      else camera.clearViewOffset();
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    }
    // 下から伸びる。見えている上のはしにブロックの輪を置き、手元のブロックが そこへ飛ぶ
    function rise() {
      build();
      grow = { t: 0, next: 0, bits: [], show: V.monsterRise(house), ring: V.monsterRing(), left: o.left() };
      scene.add(grow.ring);
      update();
      tell('どんどん のびるよ！', 'dome');
      if (o.still) return finish();
      raise(0);
    }
    function raise(dt) {
      var g = grow;
      g.t += dt;
      var u = Math.min(1, g.t / LONG), y = plot.height * (u < 0.5 ? 2 * u * u * 0.9 + 0.1 * u : 1 - 0.9 * 2 * (1 - u) * (1 - u) - 0.1 * (1 - u));
      g.show(y); g.ring.rise(y); g.ring.visible = y < plot.height - 0.4;
      stock.textContent = Math.round(g.left + rule.price * (1 - u));
      if (u < 0.93 && g.t >= g.next) {
        g.next = g.t + 0.11;
        var bit = { el: o.block(), t: 0, a: g.bits.n = (g.bits.n || 0) + 1 };
        bit.el.className = 'tc-mh-bit'; panel.appendChild(bit.el); g.bits.push(bit);
        if (bit.a % 3 === 1) o.snd('put');
      }
      var from = find('.tc-mh-stock').getBoundingClientRect(), base = panel.getBoundingClientRect(), n = g.bits.n;
      g.bits = g.bits.filter(function (b) {
        b.t += dt;
        var v = b.t / 0.75, side = (b.a * 7 % 11 / 10 - 0.5) * 1.7;
        if (v >= 1) { b.el.remove(); return false; }
        var scale = g.ring.scale.x, p = new T.Vector3(10 + Math.sin(side) * plot.radius * scale, y + 0.7, 10 + Math.cos(side) * plot.radius * scale).project(camera);
        var x0 = from.right - base.left + 28, y0 = (from.top + from.bottom) / 2 - base.top;   // 手元の数を隠さないように、札の右から出す
        // 先に下へ、後から横へ。左へ行く時も札を横切らない
        var x = x0 + ((1 + p.x) * el.clientWidth / 2 - x0) * v * v * v, z = y0 + ((1 - p.y) * el.clientHeight / 2 - y0) * v;
        b.el.style.transform = 'translate(' + x + 'px,' + z + 'px) translate(-50%,-50%) scale(' + (1 - v * 0.35) + ')';
        return true;
      });
      g.bits.n = n;
      if (u >= 1) finish();
    }
    function finish() {
      if (!grow) return;
      build();
      o.snd('win');
      tell('かんせい！ モンスターの いえが できたよ！', 'dome');
      come(1.8);
    }
    // まだ来ていない仲間が1体ずつ歩いて来る。来るたびに model.join が保存する。動かさない設定では、はじめから いる
    function come(after) {
      moving = !o.still; pause = after;
      if (moving) return;
      while (model.join());
      state = model.read(); people(state.pal); update();
    }
    function move() {
      var id = model.join();
      if (!id) { moving = false; lesson(); return; }
      state = model.read(); people(state.pal); update();
      o.snd('get');
      tell('なかまが ひっこして きたよ！', 'walk', model.art(id).joy);
      arrival = 0;
    }
    function ask(open) {
      pay.hidden = !open;
      clearTimeout(wait);
      if (!open) return;
      var n = o.left();
      offer('てもち ' + n + ' → ' + (n - rule.price) + 'こ', I.dome + 'たてる', 'ブロックを ' + rule.price + 'こ つかって たてるよ。いい？');
    }
    // 続けて押した指で払わないように、出すたびに0.9秒 押せない。前に出した時の待ちは、必ず消してから始める
    function offer(line, label, voice) {
      pay.querySelector('p').textContent = line;
      yes.innerHTML = label;
      yes.disabled = true;
      clearTimeout(wait);
      wait = setTimeout(function () { yes.disabled = false; }, 900);
      say(voice);
    }
    function can() { return !busy && !grow && pay.hidden; }
    make.onclick = function () { if (can() && !state && o.left() >= rule.price) { o.snd('tap'); ask(true); } };
    key('no').onclick = function () { if (!busy) { o.snd('tap'); ask(false); } };
    // 保存できたのを見てから建て始める。できなければ何も減らさず、同じ窓で「もういちど」
    yes.onclick = async function () {
      if (pay.hidden || yes.disabled || grow || busy) return;
      busy = true; yes.disabled = key('no').disabled = true; pay.dataset.wait = 1;
      var result = null;
      try { result = await o.buy(); } catch (error) { console.error(error); result = { ng: 1 }; }
      busy = false; key('no').disabled = false; delete pay.dataset.wait;
      if (gone) return;
      update();
      if (result && result.ng) {
        o.snd('dodge');
        return offer('ブロックは へっていないよ', I.redo + 'もういちど', 'うまく できなかったよ。ブロックは へっていないよ。もういちど おしてね。');
      }
      ask(false);
      if (result) { target = 0.16; rise(); } else build();
    };
    gather.onclick = async function () {
      if (!can()) return;
      busy = true;
      try { await o.gather(); } catch (error) { console.error(error); } finally { busy = false; }
      if (!gone) { update(); lesson(); }
    };
    skip.onclick = function () { finish(); };
    enter.onclick = function () {
      if (!can()) return;
      inside = !inside; target = 0;
      if (inside) o.learned('mhIn');
      o.snd('tap'); update(); if (!moving) lesson();
    };
    light.onclick = function () {
      if (!can()) return;
      night = !night;
      if (night && state) o.learned('mhNight');
      sky(); update(); if (!moving) lesson();
    };
    panel.onpointerdown = function (e) {
      if (!can() || e.target.closest('button')) return;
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
      gone = true; clearTimeout(wait); clear(); V.day(wasDay);
      panel.remove(); el.classList.remove('tc-mh-open');
    }
    back.onclick = function () {
      if (busy) return;
      if (!pay.hidden) return ask(false);
      close(); o.leave();
    };
    function step(dt) {
      if (gone) return;
      position(dt);
      if (grow) raise(dt);
      else if (moving) {
        if (pause > 0) pause -= dt;
        else if (arrival < 1) arrival = Math.min(1, arrival + dt / 2.6);
        else move();
      }
      if (!o.still) time += dt;
      if (pals) pals.walk(time, camera, pause > 0 ? 1 : arrival, night);
      o.renderer.render(scene, camera);
    }
    el.classList.add('tc-mh-open'); el.appendChild(panel);
    build(); sky();
    // 建った後に仲間が増えていたら、開いた時に来る
    lesson();
    if (state && model.next()) come(2.5);
    step(0);
    return { step: step, close: close };
  }
  root.TochiMonsterHouse = { open: open, walkers: walkers };
})(window);
