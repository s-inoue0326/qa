// めずらしい宝箱（金・銀・銅。本人 2026-12-30「レアっぽい宝箱がダッシュで横切る、追いかけさせる、バレたら逃げる」「この形で作る」）
// 冒険の地図（絵 img/mezura/）と、3Dの遊び（立体 img/hako/ko.glb の色ちがい）に、不規則に出る。追いかけて捕まえると1問、解くと開く
// 決まり
//  ・だいたい every 問 解くごとに1回。戦いや問題をさけた時は、次の1回が早く来るだけ（早めた分は、その次が遅くなる）。さけるほど得、にはしない
//  ・さけたから出た、と分かる言葉や合図は出さない。何色が出るかも、さけた事では変わらない
//  ・逃げるのは 銅1・銀2・金3回まで。その後か 20秒で必ず止まる＝追えば必ず捕まえられる。残り時間は見せない
//  ・開けなくても、まちがえても、持ち物は減らない。つらい合図が出ている日（tsurai.js）は出さない
//  ・自分の家では出さない（建てるじゃまになる。お子さんの声 12-30）
// s.mz ＝ { n あと何問で出るか, y この数になったら横切るだけ, d 早めた分 }、s.mzs ＝ { 日: { nige, modoru, deta, tuka, aita, half, mata, nogasu } }（14日分。効いたかを比べるため）
(function (root) {
  'use strict';
  var DEF = { every: [4, 8], saku: [1, 3], debt: 8, yoko: 0.5, omo: { kin: 1, gin: 3, dou: 6 }, ko: { kin: 18, gin: 10, dou: 7 }, coin: { kin: 3, gin: 1, dou: 0.5 }, exp: { kin: 30, gin: 10, dou: 5 }, nige: { kin: 3, gin: 2, dou: 1 }, run: 20, matsu: 45, hanasu: 12, mae: [6, 16] };
  var X = { K: DEF }, NA = { kin: 'きんの', gin: 'ぎんの', dou: 'どうの' }, KC = { kin: ['#ffe45a', '#fff6c0', '#ffc21a'], gin: ['#7fb0f5', '#c4dcff', '#a9caff'], dou: ['#ffc39a', '#ffe2cc'] }, KI = { kin: 26, gin: 15, dou: 5 };
  function K() { return X.K || DEF; }
  function ri(a, r) { return a[0] + Math.floor(r() * (a[1] - a[0] + 1)); }
  // ---- いつ出るか ---- s.mz＝n あと何問・y 横切るだけの時・d 早めた分の合計・l そのうち、まだ解いて返していない分。返し終わるまで（l より下へは）、さけても早まらない＝解かずに何度も呼べない
  function refill(s, r) { r = r || Math.random; var d = Math.min(K().debt, s.mz && s.mz.d || 0), n = ri(K().every, r) + d; return s.mz = { n: n, y: r() < K().yoko ? Math.max(1, Math.floor(n / 2)) : -1, d: 0, l: d }; }
  function st(s, r) { return s.mz && typeof s.mz.n === 'number' ? s.mz : refill(s, r); }
  X.kazoe = function (s, r) { var m = st(s, r); if (m.n > 0) m.n--; if (m.l > 0) m.l--; return m.n; };                     // 1問 答えた
  X.saketa = function (s, k, d, r) { X.log(s, k, d); var m = st(s, r), c = Math.min(Math.max(0, Math.min(m.n - (m.l || 0), K().debt - (m.d || 0))), ri(K().saku, r || Math.random)); m.n -= c; m.d += c; if (m.y >= m.n) m.y = -1; return m.n; };   // さけた（k＝nige にげた・modoru もどった）
  X.deru = function (s, r) { var m = st(s, r); return m.n <= 0 ? 'hon' : m.n === m.y ? 'yoko' : ''; };
  X.sunda = function (s, how, r) { if (how === 'yoko') st(s).y = -1; else if (how === 'aita' || how === 'nogasu') refill(s, r); else { st(s).n = s.mz.l = 2; s.mz.y = -1; } };   // aita 開いた・nogasu 追いかけなかった（取らないなら それでよい。すぐには また来ない。本人 2026-12-31）。ほか（またね）＝また2問後に
  X.log = function (s, k, d) { var a = s.mzs = s.mzs || {}, x; Object.keys(a).sort().slice(0, -13).forEach(function (z) { if (z !== d) delete a[z]; }); x = a[d] = a[d] || {}; x[k] = (x[k] || 0) + 1; };
  X.iro = function (r) { var o = K().omo, t = o.kin + o.gin + o.dou, v = (r || Math.random)() * t; return v < o.kin ? 'kin' : v < o.kin + o.gin ? 'gin' : 'dou'; };
  X.ko = function (k, half) { var n = K().ko[k]; return half ? Math.ceil(n / 2) : n; };   // 3Dの遊びの中身（ブロック）
  // 冒険の地図の中身。base＝敵1体分のコイン（core.js の C.mezu）。half＝2問目で開いた
  X.nakami = function (k, half, base) { var h = half ? 0.5 : 1; return { coin: Math.max(1, Math.round(base * K().coin[k] * h)), exp: Math.ceil(K().exp[k] * h) }; };
  X.na = function (k) { return NA[k]; };

  // ---- 宝箱の動き ---- 横切る → うろうろ → 近づくと逃げる → 疲れて止まる → 捕まる。動く場所は b（地図 or 3D）が持つ
  //  b＝{ far() 主人公までの遠さ, yoko() 横切る道を決める（無ければ false）, uro(), nige(), mv(dt, 速さ種類) 着いたら true, see, near, toru, act(動き, 1回だけ), muku(dt) 主人公を見る, tsuku(dt) 捕まってそばへ, draw… }
  function ko(o, b, kind, only) {
    var k = { st: '', t: 0, n: 0, run: 0, all: 0, ho: 0 /* 近づかないままの秒 */, kie: 0, kind: kind, b: b };
    k.set = function (v) {
      k.st = v; k.t = 0;
      if (v === 'yoko') { b.act('hashiru'); o.fuki('いいもの もってるよ！', 2.2); o.sound('charge'); }
      if (v === 'aruku') { b.uro(); b.act('hashiru'); }
      if (v === 'nige') { k.n++; b.nige(); b.act('hashiru'); o.fuki(['あっ、見つかった！', 'まだ まだー！', 'ひゃー！'][k.n - 1] || 'ひゃー！', 1.2); o.sound('dodge'); }
      if (v === 'yasumu') { b.act('tomaru', 1); o.fuki('はあ はあ…', 1.2); }
      if (v === 'tukare') { b.act('tanomu'); o.fuki('もう はしれないよー', 4); }
      if (v === 'tukamari') { b.act('tomaru', 1); o.fuki('つかまっちゃった！', 1.2); o.sound('get'); if (b.soba) b.soba(); }
      if (v === 'aita') b.act('yorokobi', 1);
      if (v === 'iu') b.act('tomaru', 1);
      if (v === 'kaeru') { b.nige(); b.act('hashiru'); }
    };
    k.on = function () { return !/^(aita|iu|kaeru|toi)$/.test(k.st); };
    k.tick = function (dt) {
      k.t += dt; if (/aruku|nige|yasumu|tukare/.test(k.st)) k.all += dt; var far = b.far(); if (far < k.fr - 0.001) k.yo = 0.5; else if (far > k.fr + 0.001) k.yo = 0; else k.yo = Math.max(0, (k.yo || 0) - dt); var yoru = /yasumu|tukare/.test(k.st) && k.yo > 0; k.fr = far; if (/aruku|yasumu|tukare/.test(k.st)) { if (!yoru) k.ho += dt; } else if (k.st !== 'kaeru') k.ho = 0;   // yoru＝止まっている宝箱へ近づいている＝追っている間は数えない。地図の場所はマス単位で、遠さが縮むのは1マスに1コマだけなので、縮んでから0.5秒は近づいている途中と見る
        // 追われて逃げている時（nige）だけ 0 に戻る。にげた後の休み（yasumu）で はなれていれば、放っておいた秒に数える
     
      if (k.st === 'yoko') { if (b.mv(dt, 7)) { if (only) { k.set('kaeru'); } else k.set('aruku'); } else if (k.t > 6) k.set(only ? 'kaeru' : 'aruku'); }
      else if (k.st === 'aruku') { if (b.mv(dt, 1.7) || k.t > 5) { k.t = 0; b.uro(); } if (far < b.see) k.set('nige'); else if (k.all > K().matsu) { k.why = 'nogasu'; k.set('kaeru'); } }
      else if (k.st === 'nige') { k.run += dt; if (b.mv(dt, 10.5) || k.t > 1.25) k.set(k.n >= K().nige[kind] || k.run > K().run ? 'tukare' : 'yasumu'); }
      else if (k.st === 'yasumu') { k.run += dt; b.muku(dt); if (k.run > K().run) k.set('tukare'); else if (k.t > 0.5 && far < b.near) k.set('nige'); }
      else if (k.st === 'tukare') { b.muku(dt); if (far < b.toru && b.ii()) k.set('tukamari'); else if (k.t > K().matsu) { k.why = 'nogasu'; o.fuki('また あとでね！', 1.6); k.set('kaeru'); } }
      else if (k.st === 'tukamari') { if (b.tsuku) b.tsuku(dt); else b.muku(dt); if (k.t > 1) { k.st = 'toi'; o.toi(k); } }
      else if (k.st === 'aita') { if (k.t > 3.2) k.kie = Math.min(1, k.kie + dt * 3); }
      else if (k.st === 'iu') { b.muku(dt); if (k.t > 1.5) k.set('kaeru'); }
      else if (k.st === 'kaeru') { if (b.mv(dt, 9) || k.t > 1.2) k.kie = Math.min(1, k.kie + dt * 3); }
      return k.kie < 1;
    };
    return k;
  }

  // ---- 出し入れの係 ---- 地図も 3Dも同じ物を使う。
  //  o＝{ s(), day(), save(), can() いま出してよいか, toi(kind)→Promise { ok, half } か { quit }, give(kind, half)→{ coin, exp }（冒険の地図）か { ko }（3D）, coin コインの絵, sound(音), say(文), host() 吹き出しを入れる所, base(kind)→Promise(b)（出せなければ null）, still }
  X.kakari = function (o) {
    var k = null, F = null, W = null, wt = 0, need = ri(K().mae, Math.random), busy = false, ft = 0, iv = 0, last = 0, off = false, free0 = 0;
    function E(c, h) { var e = document.createElement('div'); e.className = c + ' novb noruby'; e.innerHTML = h || ''; e.hidden = true; return e; }
    function fuki(t, sec, img, no) { if (!F) return; F.innerHTML = (img ? '<img src="' + img + '" alt="">' : '') + '<span>' + t + '</span>'; F.t = t; ft = t ? sec || 3 : 0; if (t && !no) o.say(t.replace(/<br>/g, ' ')); }
    function drop() { clearInterval(iv); if (k) k.b.close(); k = null; [F, W].forEach(function (e) { if (e) e.remove(); }); F = W = null; wt = 0; need = ri(K().mae, Math.random); }
    function end(how) { X.sunda(o.s(), how); o.save(); drop(); }
    function start() {
      var only = X.deru(o.s()) === 'yoko', kind = X.iro(); busy = true;
      Promise.resolve(o.base(kind)).catch(function (e) { console.error(e); return null; }).then(function (b) {
        busy = false; if (off || !b) { wt = off ? 0 : need - 4; if (b) b.close(); return; } if (!o.can() || !b.yoko()) { b.close(); wt = need - 4; return; }   // 走れる広さが無い所では、少し後で もういちど
        F = E('mz-f'); W = E('mz-w', '<i></i><img src="img/mezura/ue_' + kind + '.webp" alt="">'); o.host().append(F, W); last = performance.now(); iv = setInterval(function () { if (performance.now() - last > 300 && F) F.hidden = W.hidden = true; }, 150);
        k = ko({ fuki: fuki, sound: o.sound, toi: toi }, b, kind, only); k.only = only; k.set('yoko'); if (!only) X.log(o.s(), 'deta', o.day());
      });
    }
    function toi(c) {
      busy = true; if (F) F.hidden = W.hidden = true; X.log(o.s(), 'tuka', o.day()); o.save();
      Promise.resolve(o.toi(c.kind)).catch(function (e) { console.error(e); return null; }).then(function (r) {
        busy = false; if (off || k !== c) return; last = performance.now();
        if (r && r.ok) { var n = o.give(c.kind, r.half); X.log(o.s(), r.half ? 'half' : 'aita', o.day()); X.sunda(o.s(), 'aita'); o.save(); c.b.naka(n.ko || 1); c.done = 1; c.set('aita'); fuki('あいた！ ありがとう！<br>' + (n.ko ? '<img src="img/hako/buro.webp" alt="">ざいりょう ＋' + n.ko + 'こ' : '<img src="' + o.coin + '" alt="">コイン ＋' + n.coin + '<br>けいけんち ＋' + n.exp), 3.2, '', true); o.say('あいた！ ありがとう！ ' + (n.ko ? 'ざいりょうが、' + n.ko + 'こ。' : 'コインが、' + n.coin + 'まい。けいけんちが、' + n.exp + '。')); o.sound('win'); }
        else { X.log(o.s(), 'mata', o.day()); X.sunda(o.s(), 'mata'); o.save(); c.done = 1; c.set('iu'); fuki(r && r.fast ? 'つぎは ゆっくり よんでね。またね！' : 'またね！', 1.6); }
      });
    }
    function place() {
      var v = k.b.at(), h = o.host().getBoundingClientRect(), w = h.width, H = h.height, x = v.x - h.left, y = v.y - h.top, out = v.out || x < -20 || x > w + 20 || y < 0 || y > H + 40, m;
      F.hidden = !(ft > 0) || out; if (!F.hidden) { m = F.offsetWidth / 2 + 8; F.style.left = Math.max(m, Math.min(w - m, x)) + 'px'; var fh = F.offsetHeight, fx = Math.max(m, Math.min(w - m, x)), y2 = v.y2 - h.top, me = v.me, ue = y - fh, warui = ue < 60 || me && Math.abs(fx - (me[0] - h.left)) < F.offsetWidth / 2 + 16 && ue < me[2] - h.top - 6 && y > me[1] - h.top + 10;
        F.style.top = (warui && y2 + fh + 12 < H - 8 ? y2 + fh + 12 : Math.max(fh + 60, y)) + 'px'; }   // 上がせまい・主人公にかぶる時は、足もとの下に出す（宝箱と主人公の顔をかくさない）
      W.hidden = !(out && /aruku|nige|yasumu|tukare/.test(k.st)); if (W.hidden) return;
      var dx = x - w / 2, dy = y - H / 2; if (v.out) { dx = -dx; dy = Math.abs(dy) + H * 0.3; } var a = Math.atan2(dy, dx), q = Math.min((w / 2 - 54) / Math.max(0.01, Math.abs(Math.cos(a))), (H / 2 - 100) / Math.max(0.01, Math.abs(Math.sin(a))));
      W.style.left = w / 2 + Math.cos(a) * q + 'px'; W.style.top = Math.max(110, Math.min(H - 230, H / 2 + Math.sin(a) * q)) + 'px'; W.style.setProperty('--a', a + 'rad');
    }
    // 追いかけずに hanasu 秒たった＝取らない、と見て、敵が出るのを止めない（前は、放っておくと2分近く敵が出なかった。2026-12-31）
    function hotte() { return !!k && !k.only && !k.done && (k.st === 'kaeru' || /aruku|yasumu|tukare/.test(k.st) && k.ho > (K().hanasu || 12)); }
    return X.ima = {   // X.ima＝今の係（点検が見る）
      // 毎コマ。free＝いま新しく出してよい場面か
      tick: function (dt, free) {
        last = performance.now(); if (off || busy) return; dt = Math.min(0.05, dt);
        if (!k) { if (!free || !X.deru(o.s())) return; wt += dt; if (wt > need && o.can()) start(); return; }
        if (k.b.kawari && k.b.kawari()) return drop();
        if (!k.tick(dt)) { if (k.done) return drop(); if (k.only) return end('yoko'); X.log(o.s(), k.why || 'nogasu', o.day()); return end('nogasu'); }
        if (ft > 0) ft -= dt; k.b.tick(dt, k); place();
      },
      on: function () { return !!k && !k.only && k.on() && !hotte(); }, tuka: function () { return !!k && /^(tukamari|toi)$/.test(k.st); }, get busy() { return busy; }, get ko() { return k; }, now: function () { need = 0; }, ex: function () { return k && k.b.ex ? k.b.ex(k) : []; },
      end: function () { if (!off && hotte()) { X.log(o.s(), 'nogasu', o.day()); X.sunda(o.s(), 'nogasu'); o.save(); } else if (!off && k && k.only) { X.sunda(o.s(), 'yoko'); o.save(); } off = true; drop(); }   // 放っておいて戦いになった時も「追いかけなかった」＝すぐには また来ない
    };
  };

  // ---- 冒険の地図（マスの上を走る）---- m＝{ M 地図, sol(), W 歩く画面, ok(x, y) 入ってよいマスか }
  var memo = {};
  function pic(u) { return memo[u] || (memo[u] = new Promise(function (ok, ng) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { delete memo[u]; ng(new Error(u)); }; i.src = u; })); }
  X.chizu = function (kind, m, ver) {
    return pic('img/mezura/' + kind + '.webp' + (ver || '')).then(function (im) {
      var b = { x: 0, y: 0, see: 3.4, near: 2.8, toru: 1.45, pic: im }, way = [], cur = '', ct = 0, dir = [1, 0], pop = 0, P = [], acc = 0, tm = 0, sol = m.sol(), n0 = 0;
      function hero() { return m.W.pos(); }
      function ok(x, y) { return m.M.free(x, y, sol) && m.ok(x, y); }
      // 今いるマスから行けるマスを、近い順に
      function flood(x, y, max, no) { var q = [[x, y, null, 0]], seen = {}, i, c; seen[x + ',' + y] = 1; for (i = 0; i < q.length; i++) { c = q[i]; if (c[3] >= max) continue; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var a = c[0] + d[0], e = c[1] + d[1], z = a + ',' + e; if (seen[z] || no && no(a, e) || !ok(a, e)) return; seen[z] = 1; q.push([a, e, c, c[3] + 1]); }); } return q; }
      function trace(c) { var l = []; while (c && c[2]) { l.unshift([c[0], c[1]]); c = c[2]; } return l; }
      function me() { return [Math.round(b.x), Math.round(b.y)]; }
      b.far = function () { var h = hero(); return Math.hypot(h[0] - b.x, h[1] - b.y); };
      b.ii = function () { return m.W.idle() || b.far() < 1.2; };
      // 横切る：主人公から歩いて行けて、画面の中に見える所を、左右のどちらかから
      b.yoko = function () {
        var h = hero(), v = m.see(), i, a, l, c, s, best = null, mie = function (c) { return Math.abs(c[0] - h[0]) <= v[0] && h[1] - c[1] <= v[1] && c[1] - h[1] <= v[2]; }, q = flood(h[0], h[1], 12).filter(function (c) { return mie(c) && Math.hypot(c[0] - h[0], c[1] - h[1]) > 1.9; }); if (q.length < 6) return false;
        // 2回さがす：反対側まで横切れる道 → 無ければ（せまい道）、見える所を走る道
        for (s = 0; s < 2 && !best; s++) for (i = 0; i < 24; i++) { a = q[Math.floor(Math.random() * q.length)]; if (!s && Math.abs(a[0] - h[0]) < 2) continue; l = flood(a[0], a[1], 11, function (x, y) { return Math.hypot(x - h[0], y - h[1]) < 1.2; }).filter(function (c) { return c[3] >= 4 && mie(c) && Math.hypot(c[0] - h[0], c[1] - h[1]) > 1.9 && (s || Math.sign(c[0] - h[0]) === -Math.sign(a[0] - h[0])); }); if (!l.length) continue; c = l[Math.floor(Math.random() * l.length)]; if (!best || c[3] > best.c[3]) best = { a: a, c: c }; }
        if (!best) return false; b.x = best.a[0]; b.y = best.a[1]; way = trace(best.c); return true;
      };
      b.uro = function () { var p = me(), q = flood(p[0], p[1], 4), c = q[Math.floor(Math.random() * q.length)]; way = trace(c); };
      b.nige = function () { var p = me(), h = hero(), best = null; flood(p[0], p[1], 9, function (x, y) { return Math.hypot(x - h[0], y - h[1]) < 1.1; }).forEach(function (c) { var v = Math.hypot(c[0] - h[0], c[1] - h[1]) * 2 - Math.abs(c[3] - 7) * 0.6 + Math.random(); if (c[2] && (!best || v > best.v)) best = { v: v, c: c }; }); way = best ? trace(best.c) : []; };
      b.mv = function (dt, v) { v *= 0.8; var left = dt * v; while (left > 0) { if (!way.length) return true; var t = way[0], dx = t[0] - b.x, dy = t[1] - b.y, d = Math.hypot(dx, dy); if (d < 0.001) { way.shift(); continue; } dir = [dx || dir[0] * 0.01, dy]; var a = Math.min(left, d); b.x += dx / d * a; b.y += dy / d * a; left -= a; if (a === d) { b.x = t[0]; b.y = t[1]; way.shift(); } } return false; };
      b.act = function (n) { if (cur !== n) { cur = n; ct = 0; } };
      // 捕まえたら、主人公と仲間に重ならない となりのマスへ（主人公が 歩き終わって同じマスに来た時も）
      b.soba = function () { var h = hero(), n = m.tomo ? m.tomo() : null, l = [[1, 0], [-1, 0], [1, 1], [-1, 1], [0, 1]].map(function (d) { return [h[0] + d[0], h[1] + d[1]]; }).filter(function (c) { return m.M.free(c[0], c[1], sol) && !(n && n[0] === c[0] && n[1] === c[1]); }); way = l.length ? [l[0]] : []; };
      b.tsuku = function (dt) { var h = hero(); if (!way.length && m.W.idle() && Math.hypot(h[0] - b.x, h[1] - b.y) < 0.8) b.soba(); b.mv(dt, 9); }; b.muku = function () {}; b.naka = function (n) { n0 = n; };
      b.tick = function (dt, k) {
        ct += dt; tm += dt; pop = Math.min(1, pop + dt * 5); var hs = /yoko|nige|kaeru/.test(k.st), R = Math.random; acc += dt * KI[kind] * (hs ? 1.2 : k.st === 'aita' && k.t > 0.3 && k.t < 1.4 ? 2 : 0.45);
        while (acc > 1) { acc--; var u = k.st === 'aita', a = R() * 6.28; P.push({ x: b.x + (R() - 0.5) * 0.9, y: b.y, z: u ? 0.8 : 0.15 + R() * 1.05, vx: u ? Math.sin(a) * 0.8 : 0, vz: u ? 2.2 + R() * 1.2 : 0.35 + R() * 0.3, g: u ? 4 : 0, s: (0.44 + R() * 0.36) * (kind === 'kin' ? 1.15 : 1), l: 0.7 + R() * 0.5, t: 0, i: Math.floor(R() * 4) }); }
        P = P.filter(function (p) { p.t += dt; p.vz -= p.g * dt; p.x += p.vx * dt; p.z += p.vz * dt; return p.t < p.l; });
      };
      b.ex = function (k) { return [{ x: b.x, y: b.y, draw: function (g, X0, Y0, B) {
        var S = 1.95 * B * Math.max(0.01, (pop < 1 ? 0.4 + 0.6 * pop : 1) * (1 - k.kie)), r, i, fl = false; if (cur === 'hashiru') { r = dir[1] < 0 && Math.abs(dir[1]) > Math.abs(dir[0]) ? 1 : 0; i = Math.floor(ct / 0.4 * 6 * (k.st === 'aruku' ? 0.6 : 1)) % 6; fl = dir[0] < 0; } else if (cur === 'tanomu') { r = 2; i = Math.floor(ct / 1.6 * 6) % 6; } else if (cur === 'yorokobi') { r = 3; i = Math.min(3, Math.floor(ct / 0.16)); } else { r = 3; i = 4; }
        g.fillStyle = 'rgba(20,40,20,.28)'; g.beginPath(); g.ellipse(X0, Y0, S * 0.27, S * 0.085, 0, 0, 7); g.fill(); g.save(); g.translate(X0, Y0); if (fl) g.scale(-1, 1); g.drawImage(im, i * 200, r * 200, 200, 200, -S / 2, -S * 0.862, S, S); g.restore();
        P.forEach(function (p) { var z = p.s * B * Math.sin(Math.PI * p.t / p.l), px = X0 + (p.x - b.x) * B, py = Y0 + (p.y - b.y) * B - p.z * B; g.drawImage(im, 1000 + p.i % 2 * 100, 600 + (p.i >> 1) * 100, 100, 100, px - z / 2, py - z / 2, z, z); });
        return 1;
      } }]; };
      b.at = function () { var q = m.W.screen(b.x, b.y), u = m.W.screen(b.x, b.y - 1.55); var h = hero(), f = m.W.screen(b.x, b.y), t = m.W.screen(h[0], h[1] - 1.6), e = m.W.screen(h[0], h[1]); return { x: u[0], y: u[1], y2: f[1], me: [t[0], t[1], e[1]], out: false }; };
      b.close = function () { P = []; };
      return b;
    });
  };

  // ---- 3Dの遊び ---- basho()＝aida.js と同じ { T3, scene, cam, p, w }、glb＝読んだ宝箱の子
  var ENV = typeof WeakMap === 'undefined' ? null : new WeakMap();
  // 金属に うつりこむ景色（明るい窓・空・地面）。描く道具（ren）ごとに1回だけ作る
  function env(T3, ren) {
    if (ENV.get(ren)) return ENV.get(ren); var S = new T3.Scene(), own = []; function box(c, x, y, z, w, h, d, k, bk) { var m = new T3.Mesh(new T3.BoxGeometry(w, h, d), new T3.MeshBasicMaterial({ color: new T3.Color(c).multiplyScalar(k || 1), side: bk ? T3.BackSide : T3.FrontSide })); m.position.set(x, y, z); S.add(m); own.push(m); }
    box('#8fa3b8', 0, 0, 0, 40, 40, 40, 1, true); box('#ffffff', 0, 18, 0, 26, 1, 26, 1.6); box('#6d6a52', 0, -18, 0, 38, 1, 38); box('#ffffff', -16, 4, 10, 2, 22, 5, 7); box('#ffffff', 14, 6, 14, 2, 18, 3, 6); box('#ffffff', 4, 2, -18, 5, 24, 2, 6); box('#ffffff', -6, 8, 18, 3, 14, 2, 6); box('#38465a', 17, -4, -4, 2, 20, 16); box('#38465a', -17, -6, -8, 2, 16, 14);
    var g = new T3.PMREMGenerator(ren), e = g.fromScene(S, 0.02).texture; g.dispose(); own.forEach(function (m) { m.geometry.dispose(); m.material.dispose(); }); ENV.set(ren, e); return e;
  }
  var IRO = { kin: { lid: '#ffbe2e', box: '#ffb01e', deep: '#8a4408', obi: '#b01228', em: '#d08a00', ru: 0.24, kr: '#ffb400' }, gin: { lid: '#b3bbc7', box: '#b0b8c4', deep: '#4c515c', obi: '#2458c4', em: '#6c717b', ru: 0.18, kr: '#8fb8ff' }, dou: { lid: '#e07a45', box: '#dc7440', deep: '#8a3a1c', obi: '#14705f', em: '#a04520', ru: 0.32, kr: '#ff8a4a' } };
  var ISHI = { kin: [[0, .27, .8, .1, 0, 1.2], [-.24, .27, .8, .066, 1, 1.2], [.24, .27, .8, .066, 1, 1.2], [0, .43, .43, .12, 0], [0, .26, .05, .1, 0, -1.2], [-.24, .26, .05, .066, 1, -1.2], [.24, .26, .05, .066, 1, -1.2], [.555, .2, .43, .09, 0, 0, 1], [-.555, .2, .43, .09, 0, 0, 1]], gin: [[0, .26, .05, .09, 2, -1.2], [0, .27, .8, .09, 2, 1.2]], dou: [] };
  var MAWARI = [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3], [0.3, 0.3], [0.3, -0.3], [-0.3, 0.3], [-0.3, -0.3]];
  X.rittai = function (kind, basho, glb) {
    var B = basho(); if (!B || !B.p || !glb || !root.Aruku3D || !ENV) return Promise.resolve(null);
    var T3 = B.T3, p = B.p; if (!michi()) return Promise.resolve(null);
    var c = IRO[kind], own = [], b = { x: 0, y: 0, z: 0, yaw: 0, see: 4.2, near: 3.8, toru: 1.9 }, o = new T3.Group(), body = glb.scene.clone(true), mx = new T3.AnimationMixer(body), cl = {}, now = null, TU = { value: 0 }, MT = [], big = 1.35, go = null, v = new T3.Vector3(), pop = 0, sd = 1, ren = null, naka = null, acc = 0;
    function hold(m) { own.push(m); return m; }
    function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
    function metal(cx, r, em, k) { var m = hold(new T3.MeshStandardMaterial({ color: cx, metalness: 1, roughness: r, envMapIntensity: 0.9, emissive: em, emissiveIntensity: k })); MT.push(m); return m; }
    var MM = { lid: metal(c.lid, c.ru, c.em, 0.55), box: metal(c.box, c.ru, c.em, 0.55), obi: metal(c.obi, 0.34, '#000000', 0.55), deep: hold(new T3.MeshLambertMaterial({ color: c.deep })) }; MM.obi.metalness = 0.55;
    // つやの帯が、ふたと箱の上をななめに流れる
    [MM.lid, MM.box].forEach(function (m) { m.onBeforeCompile = function (s) { s.uniforms.tu = TU; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMz;').replace('#include <project_vertex>', '#include <project_vertex>\nvMz=(modelMatrix*vec4(transformed,1.)).xyz-vec3(modelMatrix[3]);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMz;uniform float tu;').replace('#include <opaque_fragment>', 'float bq=abs(fract((vMz.x+vMz.z*1.25+vMz.y*1.1)*.32-tu)-.5);outgoingLight+=(diffuseColor.rgb*.85+.16)*(smoothstep(.095,.06,bq)+.6*smoothstep(.02,.0,abs(bq-.125)))*.75;\n#include <opaque_fragment>'); }; });
    body.traverse(function (m) { if (!m.isMesh) return; var q = m.material, k = { coral: 'lid', sea: 'box', gold: 'obi', deep: 'deep' }[q.name]; if (k) { MM[k].side = q.side; m.material = MM[k]; } else m.material = hold(new T3.MeshLambertMaterial({ color: q.color, vertexColors: !!q.vertexColors, side: q.side })); m.frustumCulled = false; });
    // ふたの宝石
    var lid = body.getObjectByName('lid'), GI = hold(new T3.IcosahedronGeometry(1, 0)), GW = hold(new T3.CylinderGeometry(1.3, 1.42, 0.7, 8)), SM = ['#e8103c', '#0fa3e8', '#1c6bf0'].map(function (x) { var m = hold(new T3.MeshStandardMaterial({ color: x, metalness: 0.45, roughness: 0.1, envMapIntensity: 1.2, emissive: x, emissiveIntensity: 0.22, flatShading: true })); MT.push(m); return m; });
    if (lid) ISHI[kind].forEach(function (i) { var q = new T3.Group(), w = new T3.Mesh(GW, MM.box); w.rotation.set(i[5] || 0, 0, i[6] ? Math.PI / 2 : 0); q.add(new T3.Mesh(GI, SM[i[4]]), w); q.scale.set(i[3], i[3], i[3] * 0.9); q.position.set(i[0], i[1], i[2]); lid.add(q); });
    o.add(body); o.scale.setScalar(0.001); o.position.set(p.x, p.y, p.z); B.scene.add(o); glb.animations.forEach(function (a) { cl[a.name] = mx.clipAction(a); });
    var sh = root.Aruku3D.shade(T3, { get x() { return b.x; }, get y() { return b.y; }, get z() { return b.z; }, under: function () { return b.y; } }); sh.m.visible = false; B.scene.add(sh.m);
    // 光の粒：立体の星。60個を1回で描く
    var KR = (function () {
      var gs = [[1, .2, .2], [.2, 1, .2], [.2, .2, 1]].map(function (s) { var g = new T3.OctahedronGeometry(1, 0); g.scale(s[0], s[1], s[2]); return g; }), P = [], N = [], M = 60, L = [], nx = 0, d = new T3.Object3D(), i; gs.forEach(function (g) { P.push.apply(P, g.attributes.position.array); N.push.apply(N, g.attributes.normal.array); g.dispose(); });
      var ge = hold(new T3.BufferGeometry()), me; ge.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); ge.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); me = new T3.InstancedMesh(ge, hold(new T3.MeshLambertMaterial({ color: '#ffffff', emissive: c.kr, emissiveIntensity: 0.18 })), M); me.frustumCulled = false; d.scale.setScalar(0.0001); d.updateMatrix(); for (i = 0; i < M; i++) { me.setColorAt(i, new T3.Color('#fff')); me.setMatrixAt(i, d.matrix); } B.scene.add(me);
      return { me: me, add: function (x, y, z, vx, vy, vz, s, l, cc, g) { var i = nx++ % M; L[i] = { x: x, y: y, z: z, vx: vx, vy: vy, vz: vz, s: s, l: l, t: 0, g: g || 0, r: Math.random() * 3 }; me.setColorAt(i, new T3.Color(cc)); me.instanceColor.needsUpdate = true; },
        tick: function (dt) { for (var i = 0; i < M; i++) { var q = L[i], s = 0; if (q) { q.t += dt; if (q.t >= q.l) L[i] = null; else { q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; s = q.s * Math.sin(Math.PI * Math.min(1, q.t / q.l)); d.position.set(q.x, q.y, q.z); d.rotation.set(0, look() + Math.sin(q.r + q.t * 3) * 0.5, q.t * 1.6); } } d.scale.setScalar(Math.max(0.0001, s)); d.updateMatrix(); me.setMatrixAt(i, d.matrix); } me.instanceMatrix.needsUpdate = true; } };
    })(); KR.me.onBeforeRender = function (r) { ren = r; };
    function look() { var a = B.cam.position; return Math.atan2(p.x - a.x, p.z - a.z); }                 // カメラから主人公への向き
    // でこぼこの地面（にっぽん）：まわり0.3マスの中でいちばん高い所を足もとにして、1段ずつとびこえる。前は 段のそばを全部よけて、にっぽんでは150か所のうち8か所でしか出られなかった（2026-12-31）
    function floor(x, z, y) {
      var u = null, i, h; for (i = 0; i < 9; i++) { h = p.under(x + MAWARI[i][0], y + 1.15, z + MAWARI[i][1], 3); if (h == null) { if (!i) return null; } else if (u == null || h > u) u = h; }
      return Math.abs(u - y) > 1.1 || !p.free(x, u + 0.02, z) || B.yoke && B.yoke().some(function (h) { return Math.hypot(h.x - x, h.z - z) < 1.1; }) ? null : u;
    }
    function hashi(x, y, z, a, max) { var l = 0, u, nx, nz; while (l < max) { nx = x + Math.sin(a) * 0.4; nz = z + Math.cos(a) * 0.4; u = floor(nx, nz, y); if (u == null) break; x = nx; z = nz; y = u; l += 0.4; } return { x: x, y: y, z: z, l: l }; }
    b.far = function () { return Math.hypot(p.x - b.x, p.z - b.z) + Math.max(0, Math.abs(p.y - b.y) - 1.2) * 2; };
    b.ii = function () { return p.on !== false; };
    // 横切れる道をさがす。無い所では、立体を作る前に やめる（せまい所で 何度も作って重くしないように）
    function michi() {
      if (p.on === false) return null; var f = look(), tate = B.cam.aspect < 0.8, best = null; [4.5, 5.5, 6.5, 3.5].forEach(function (d) { [1, -1].forEach(function (s) { var m = hashi(p.x, p.y, p.z, f, d), a, q; if (m.l < d - 0.5) return; a = hashi(m.x, m.y, m.z, f + s * Math.PI / 2, 8); q = hashi(m.x, m.y, m.z, f - s * Math.PI / 2, tate ? 1.8 : 4); var w = a.l + q.l + Math.random() * 2; if (a.l > 2.5 && q.l > 0.8 && (!best || w > best.w)) best = { w: w, a: a, q: q }; }); });
      return best;
    }
    b.yoko = function () {
      var best = michi(); if (!best) return false; b.x = best.a.x; b.y = best.a.y; b.z = best.a.z; go = best.q; b.yaw = Math.atan2(go.x - b.x, go.z - b.z); return true;
    };
    b.uro = function () { for (var i = 0, h; i < 8; i++) { h = hashi(b.x, b.y, b.z, Math.random() * 6.28, 3 + Math.random() * 2); if (h.l > 1.5) { go = h; return; } } go = { x: b.x, z: b.z }; };
    b.nige = function () { var f = look(), best = null, i, a, h, w; for (i = 0; i < 24; i++) { a = i * Math.PI / 12; h = hashi(b.x, b.y, b.z, a, 10); w = Math.hypot(h.x - p.x, h.z - p.z) + Math.min(5, Math.hypot(b.x + Math.sin(a) * 2 - p.x, b.z + Math.cos(a) * 2 - p.z)) * 1.5 + 5 * Math.cos(a - f); if (h.l > 2 && (!best || w > best.w)) best = { w: w, h: h }; } go = best ? best.h : { x: b.x, z: b.z }; };
    function turn(a, dt, s) { b.yaw = wrap(b.yaw + wrap(a - b.yaw) * (1 - Math.exp(-dt * s))); }
    b.mv = function (dt, s) { if (!go) return true; var dx = go.x - b.x, dz = go.z - b.z, d = Math.hypot(dx, dz), l, u; if (d < 0.15) return true; turn(Math.atan2(dx, dz), dt, 14); l = Math.min(d, s * dt); u = floor(b.x + dx / d * l, b.z + dz / d * l, b.y); if (u == null) return true; b.x += dx / d * l; b.z += dz / d * l; b.y += (u - b.y) * (1 - Math.exp(-dt * 16)); return false; };
    b.muku = function (dt) { turn(Math.atan2(p.x - b.x, p.z - b.z), dt, 9); };
    // 捕まえた後は、主人公のとなり（カメラから見て横）へ
    b.soba = function () { var f = look(); go = null; [1, -1].some(function (s) { var x = p.x + Math.cos(f) * 1.6 * s * -1 + Math.sin(f) * 0.7, z = p.z + Math.sin(f) * 1.6 * s + Math.cos(f) * 0.7, u = floor(x, z, p.y); if (u == null || Math.abs(u - p.y) > 0.3) return false; go = { x: x, y: u, z: z }; return true; }); };
    b.tsuku = function (dt) { if (go) { var f = Math.min(1, dt * 7); b.x += (go.x - b.x) * f; b.z += (go.z - b.z) * f; b.y += (go.y - b.y) * f; } var a = B.cam.position; turn(Math.atan2(a.x - b.x, a.z - b.z), dt, 9); };
    b.act = function (n, one) { var a = cl[n]; if (!a || now === a && !one) return; a.reset(); a.setLoop(one ? T3.LoopOnce : T3.LoopRepeat, one ? 1 : Infinity); a.clampWhenFinished = true; a.play(); if (now && now !== a) now.crossFadeTo(a, 0.12, false); now = a; };
    b.naka = function (n) {   // 中に、もらえるブロックが見える（多いほど山が高い）
      naka = new T3.Group(); var g = hold(new T3.BoxGeometry(0.17, 0.17, 0.17)), l = ['#c4604a', '#a94a38', '#d9826a'].map(function (x) { return hold(new T3.MeshLambertMaterial({ color: x })); });
      [[-.3, .5, .08], [0, .5, .12], [.3, .5, .06], [-.15, .52, -.1], [.17, .52, -.1], [-.1, .66, .04], [.13, .66, .02], [-.34, .52, -.14], [.36, .52, -.12], [.01, .8, .02]].slice(0, Math.max(3, Math.min(10, Math.round(n * 0.6)))).forEach(function (q, i) { var m = new T3.Mesh(g, l[i % 3]); m.position.set(q[0], q[1] + 0.04, q[2]); m.rotation.set(i * 0.5, i * 0.9, i * 0.3); naka.add(m); }); naka.scale.setScalar(0.01); body.add(naka);
    };
    b.kawari = function () { var n = basho(); return !n || n.p !== p || n.scene !== B.scene || n.w !== B.w; };
    b.tick = function (dt, k) {
      var hs = /yoko|nige|kaeru/.test(k.st), R = Math.random, i, co = KC[kind], s; pop = Math.min(1, pop + dt * 4); mx.update(dt); TU.value = (TU.value + dt * 0.6) % 1; MT.forEach(function (m) { if (m.envMapRotation) m.envMapRotation.y += dt * 1.1; });
      big += ((/yoko|aruku|nige|yasumu/.test(k.st) ? 1.35 : 1) - big) * Math.min(1, dt * 6); s = big * pop * (1 - k.kie); o.position.set(b.x, b.y, b.z); o.rotation.y = b.yaw; o.scale.setScalar(Math.max(0.001, s)); sh.m.visible = s > 0.3; sh.tick(); if (naka) naka.scale.setScalar(Math.min(1, Math.max(0.01, (k.t - 0.25) * 4)));
      if (s > 0.5) { acc += dt * KI[kind] * (hs ? 1.5 : 0.8); while (acc > 1) { acc--; var a = R() * 6.28, q = 0.52 * s, cc = co[Math.floor(R() * co.length)]; if (k.st === 'aita') { if (k.t > 0.35 && k.t < 1.5) for (i = 0; i < 3; i++) { a = R() * 6.28; KR.add(b.x, b.y + 0.6, b.z, Math.sin(a) * (0.6 + R()), 2.6 + R() * 1.5, Math.cos(a) * (0.6 + R()), 0.07 + R() * 0.07, 1.1, cc, 4.5); } } else KR.add(b.x + Math.sin(a) * q, b.y + (0.2 + R() * 0.95) * s, b.z + Math.cos(a) * q, (R() - 0.5) * 0.5, 0.35 + R() * 0.5, (R() - 0.5) * 0.5, (0.1 + R() * 0.1) * (kind === 'kin' ? 1.15 : 1.05), 0.8 + R() * 0.6, cc); } }
      KR.tick(dt);
    };
    b.at = function () { v.set(b.x, b.y + (naka ? 2 : 1.35 * big), b.z).project(B.cam); var u = v.z > 1; var x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; v.set(b.x, b.y, b.z).project(B.cam); return { x: x, y: y, y2: (1 - v.y) / 2 * innerHeight, out: u }; };
    b.close = function () { mx.stopAllAction(); B.scene.remove(o, sh.m, KR.me); KR.me.dispose(); sh.close(); own.forEach(function (m) { m.dispose(); }); };
    // 出る前に、見えない大きさで1回描かせておく（うつりこみの用意と、色の計算の用意で、出た瞬間に止まらないように）
    return new Promise(function (ok) { var n = 0; (function f() { if (b.kawari() || ++n > 90) { b.close(); return ok(null); } if (!ren) return setTimeout(f, 60); try { var e = env(T3, ren); MT.forEach(function (m) { m.envMap = e; m.needsUpdate = true; }); } catch (x) { console.error(x); } setTimeout(function () { ok(b); }, 500); })(); });
  };

  if (typeof module !== 'undefined') { module.exports = X; return; }
  var CSS = '@media(max-height:660px){.qd .panel:has(.kzbt) .hk-k b{display:none}}.mzs{display:block}@media(max-height:660px){.mzs{display:inline-block;margin-right:18px}}.mz-f{position:absolute;z-index:6;transform:translate(-50%,-100%);background:#fff8e6;color:#2b2340;border:4px solid #4a3a2a;border-radius:14px;padding:5px 14px;font:800 clamp(17px,2.4vw,22px)/1.45 "Hiragino Maru Gothic ProN","Hiragino Sans","BIZ UDPGothic","Noto Sans JP",system-ui,sans-serif;text-align:center;white-space:nowrap;pointer-events:none}.mz-f img{width:32px;vertical-align:middle;margin-right:6px}.mz-f[hidden],.mz-w[hidden]{display:none}body>.mz-f,body>.mz-w{position:fixed;z-index:60}'
    + '.mz-w{position:absolute;z-index:6;width:62px;height:62px;margin:-31px;border-radius:50%;background:#fff8e6;border:4px solid #4a3a2a;display:grid;place-items:center;pointer-events:none}.mz-w img{width:44px}.mz-w i{position:absolute;inset:-22px;transform:rotate(var(--a))}.mz-w i::before{content:"";position:absolute;right:0;top:50%;margin-top:-10px;border:10px solid transparent;border-left:14px solid #4a3a2a;border-right:0}'
    + '.mzp img{height:min(150px,24vh);display:block;margin:0 auto 6px}.ov .mzp{animation:mzp .7s steps(1)}@keyframes mzp{0%,99%{pointer-events:none}}';
  var e = document.createElement('style'); e.textContent = CSS; document.head.appendChild(e);
  root.Mezura = X;
})(typeof window === 'undefined' ? globalThis : window);
