// 面（あそぶ場所）：どの遊びにも 4つずつ。ここは 面の名前の表・世界の色と かざりの表・それを置く部品。面ごとの しかけ（決まりのちがい）は 各遊びの men() と *_core.js
//   足し方：MEN に1行（id・名前・世界 w）→ 遊びの men(m, i) で しかけを足す → 絵は img/men/遊び_面.webp（README の「面」）
//   はじめの面（w の無い物）は、遊びが もともと持っている景色。世界の立体は m/men.glb（作り方は men.py）と レースの props を使い回す。選んだ時に 初めて読む
(function (root) {
  'use strict';
  var MEN = {
    bowl: [{ id: 'nami', n: 'なみの レーン' }, { id: 'kori', n: 'こおりの レーン', w: 'yuki' }, { id: 'kashi', n: 'おかしの レーン', w: 'okashi' }, { id: 'uchu', n: 'うちゅうの レーン', w: 'uchu' }],
    rhythm: [{ id: 'matsuri', n: 'おまつり' }, { id: 'umi', n: 'なみの はま', w: 'umi' }, { id: 'yuki', n: 'ゆきの まち', w: 'yuki' }, { id: 'uchu', n: 'ロケット はっしゃ', w: 'uchu' }],
    beat: [{ id: 'kaji', n: 'でんせつの つるぎ', w: 'kazan' }, { id: 'hosi', n: 'いんせき シールド', w: 'aurora' }, { id: 'sippo', n: 'ドラゴンの しっぽ', w: 'jungle' }, { id: 'hitomi', n: 'やみの ひとみ', w: 'yoru' }, { id: 'kage', n: 'かげの きょじん', w: 'yami' }],   // 5つとも 別の遊び（beat.js）
    dig: [{ id: 'sora', n: 'そらの しま' }, { id: 'sabaku', n: 'さばくの オアシス', w: 'sabaku' }, { id: 'yuki', n: 'こおりの みさき', w: 'yuki' }, { id: 'uchu', n: 'ほしの かけら', w: 'uchu' }],
    paint: [{ id: 'minato', n: 'みなとの ひろば' }, { id: 'sakura', n: 'さくらの いけ', w: 'sakura' }, { id: 'kashi', n: 'クッキーの いた', w: 'okashi' }, { id: 'uchu', n: 'いんせきの ほし', w: 'uchu' }],
    rail: [{ id: 'midori', n: 'みどりの しま' }, { id: 'yuki', n: 'ゆきの くに', w: 'yuki' }, { id: 'sabaku', n: 'さばくの くに', w: 'sabaku' }, { id: 'kashi', n: 'おかしの くに', w: 'okashi' }],
    koro: [{ id: 'oka', n: 'おかの うえ' }, { id: 'umi', n: 'なみの はま', w: 'umi' }, { id: 'yuki', n: 'ゆきの たに', w: 'yuki' }, { id: 'uchu', n: 'ふわふわ うちゅう', w: 'uchu' }],
    cook: [{ id: 'cake', n: 'ケーキやさん' }, { id: 'pizza', n: 'ピザやさん' }, { id: 'pan', n: 'パンケーキやさん' }, { id: 'cookie', n: 'クッキーやさん' }],
    dash: [{ id: 'sora', n: 'そらの みち' }, { id: 'jungle', n: 'ジャングル ジャンプ', w: 'jungle' }, { id: 'yuki', n: 'こおりの さか', w: 'yuki' }, { id: 'uchu', n: 'うちゅう ぐるりん', w: 'uchu' }, { id: 'eto', n: 'じゅうにしの とびら', w: 'sakura' }],
    golf: [{ id: 'shima', n: 'しまめぐり' }, { id: 'kashi', n: 'おかしの コース', w: 'okashi' }, { id: 'kazan', n: 'かざんの コース', w: 'kazan' }, { id: 'uchu', n: 'うちゅう コース', w: 'uchu' }],
    picnic: [{ id: 'hiroba', n: 'みどりの ひろば' }, { id: 'umi', n: 'うみの はま', w: 'umi' }, { id: 'yuki', n: 'つるつる こおり', w: 'yuki' }, { id: 'yoru', n: 'よるの もり', w: 'yoru' }],
    sora: [{ id: 'ao', n: 'あおい うみ' }, { id: 'sakura', n: 'さくらの しま', w: 'sakura' }, { id: 'yuki', n: 'こおりの うみ', w: 'yuki' }, { id: 'hoshi', n: 'ほしぞら', w: 'uchu' }],
    yuki: [{ id: 'hiroba', n: 'ゆきの ひろば' }, { id: 'yoru', n: 'よるの もり', w: 'yoru' }, { id: 'suna', n: 'すなの はま', w: 'umi' }, { id: 'kashi', n: 'わたあめの くに', w: 'okashi' }]
  };
  // 世界：sky 空の上・まん中・下、fog、sea 海、foam 波、top・top2 地面、side 地面の横、hemi 光 [上, 下]、big・mid・low 置く物 [名前, 大きさ]、air 空にうく物、fall 降る物
  var WORLD = {
    yuki: { sky: ['#6fa4ee', '#dcecff', '#b9d6f5'], fog: '#dcecff', sea: '#86bfe8', foam: '#e6f6ff', top: '#f4faff', top2: '#dfeefc', side: '#a9c3e4', hemi: ['#ffffff', '#b9cbe8'], main: [['igloo', 1]], big: [['iceberg', 1], ['igloo', 1.1]], mid: [['snowtree', 1], ['snowtree', 0.8], ['snowman', 1]], low: [['icicle', 0.8], ['icicle', 0.6]], air: [['cloud', 1]], fall: 'yuki' },
    okashi: { sky: ['#ff9fc6', '#ffe6d2', '#ffd3e6'], fog: '#ffe3dc', sea: '#ffb9d3', foam: '#ffe9f2', top: '#ffd9e6', top2: '#fff0d2', side: '#c98a5b', hemi: ['#fffaf2', '#e2bccb'], main: [['cakehouse', 1]], big: [['cakehouse', 1], ['cookiehouse', 1], ['icehouse', 0.9]], mid: [['candytree', 1], ['cane', 1], ['candytree', 0.8]], low: [['puddingrock', 0.7], ['macaron', 0.8], ['cookie', 0.7]], air: [['cloud', 1]] },
    uchu: { sky: ['#171345', '#4a3a94', '#2a2168'], fog: '#4a3a94', sea: '#241c5c', foam: '#7f74d6', top: '#c3c6e6', top2: '#aeb2d8', side: '#6f74a6', hemi: ['#f4f0ff', '#8d86c9'], night: true, main: [['rocket', 1]], big: [['rocket', 1.1], ['moon', 1.5]], mid: [['moon', 0.9], ['ufo', 0.8]], low: [['moon', 0.45], ['suisho', 1]], air: [['planet', 1.5], ['planet2', 1.2], ['hoshi', 1], ['ufo', 0.9]], fall: 'hoshi' },
    umi: { sky: ['#27aee8', '#d8f6ff', '#5fd0ec'], fog: '#d8f6ff', sea: '#2cc0dd', foam: '#c9f7ff', top: '#ffe6ad', top2: '#ffdb97', side: '#e0b272', hemi: ['#ffffff', '#d8c49c'], main: [['castle', 1]], big: [['castle', 1.5], ['palm', 1.2]], mid: [['palm', 1], ['parasol', 1], ['palm', 0.9]], low: [['shell', 1], ['coral', 0.8]], air: [['cloud', 1]] },
    sabaku: { sky: ['#5fb7ea', '#ffe9bd', '#ffd894'], fog: '#ffe9bd', sea: '#edc67d', foam: '#f8dca4', top: '#ffdf9c', top2: '#f7cf83', side: '#d59a55', hemi: ['#fff8e8', '#d8b27c'], main: [['pyramid', 1]], big: [['pyramid', 1], ['mesa', 1.2], ['hut', 0.9]], mid: [['cactus', 1], ['palm', 1], ['cactus', 0.8]], low: [['stone', 0.6], ['dry', 0.8]], air: [['cloud', 0.8]] },
    sakura: { sky: ['#7cc3ff', '#ffe9f2', '#ffd3e2'], fog: '#ffe9f2', sea: '#7fd0ee', foam: '#ffe3ee', top: '#a6e08a', top2: '#94d67a', side: '#b98b5e', hemi: ['#fffafc', '#d8c0c8'], main: [['sakura', 1]], big: [['sakura', 1.2], ['hut', 0.8]], mid: [['sakura', 1], ['sakura2', 1], ['lamp', 0.9]], low: [['flower', 0.8], ['bush', 0.7]], air: [['cloud', 1]], fall: 'sakura' },
    kazan: { sky: ['#6a3b6e', '#ffb27a', '#e2725a'], fog: '#f0a07c', sea: '#ff7a3c', foam: '#ffd06a', top: '#a58a86', top2: '#94797a', side: '#5e4652', hemi: ['#fff0e2', '#b0787a'], main: [['kazan', 1]], big: [['kazan', 1], ['mesa', 1.1]], mid: [['youganseki', 1.1], ['dry', 1.2]], low: [['youganseki', 0.6], ['stone', 0.5]], air: [['cloud', 0.9]], fall: 'hinoko' },
    jungle: { sky: ['#2f9fc4', '#d2f7c4', '#8fdc8a'], fog: '#c4efb8', sea: '#3cb08a', foam: '#a8f0c4', top: '#7fce68', top2: '#6dbf5a', side: '#8a5f3a', hemi: ['#fdfff0', '#9fc08a'], main: [['jungle', 1]], big: [['jungle', 1.3], ['kazan', 0.7]], mid: [['jungle', 1], ['jungle', 0.8], ['hana', 1.2]], low: [['fern', 1.1], ['hana', 0.8], ['fern', 0.8]], air: [['cloud', 0.9]] },
    yami: { sky: ['#2a1140', '#a03a6a', '#4a1f5a'], fog: '#8a3562', sea: '#35164a', foam: '#c06a9a', top: '#9c8fb8', top2: '#a99cc4', side: '#4a3568', hemi: ['#fff0fa', '#9a78a8'], night: true, main: [['suisho', 1]], big: [['mesa', 1.1], ['kazan', 0.9]], mid: [['suisho', 1.6], ['yorutree2', 1]], low: [['suisho', 1], ['youganseki', 0.5]], air: [['hoshi', 0.7], ['cloud', 0.7]], fall: 'hinoko' },
    yoru: { sky: ['#1c2358', '#5b5fa8', '#3a3f86'], fog: '#5b5fa8', sea: '#2d3a7c', foam: '#7f8fd6', top: '#6fae8e', top2: '#62a082', side: '#4b4470', hemi: ['#eef0ff', '#7f7fb8'], night: true, main: [['obakehouse', 1]], big: [['obakehouse', 1], ['yorutree', 1.2]], mid: [['yorutree', 1], ['yorutree2', 1], ['lamp', 1]], low: [['kabocha', 0.7], ['kinoko', 0.8]], air: [['hoshi', 0.6], ['cloud', 0.8]], fall: 'hoshi' }
  };
  WORLD.aurora = Object.assign({}, WORLD.yuki, { sky: ['#0e1b4d', '#3fa8a0', '#24507f'], fog: '#3f8f98', sea: '#173a68', foam: '#7fd8d0', top: '#c9dcf4', top2: '#b4cbe9', side: '#6f8fc0', hemi: ['#eafcff', '#7f9ccc'], night: true, air: [['hoshi', 0.7], ['cloud', 0.7]], fall: 'hoshi' });   // オーロラの 雪の国
  Object.keys(WORLD).forEach(function (k) { WORLD[k].id = k; });

  // 立体を読む：名前 → 形。同じ名前は あとの物が勝つ
  function models(X) { return Promise.all(['../race/m/props.glb', '../race/m/props2.glb', '../race/m/props3.glb', 'men'].map(X.load)).then(function (l) { return Object.assign.apply(null, [{}].concat(l)); }); }
  // 置く場所 at＝{ main: 正面の いちばん大きい物, big: [[x, y, z, 向き, 大きさ]…], mid, low, air } に、世界の物を 順番に置く。同じ形は まとめて描く
  function deco(X, P, w, at) {
    var by = {}, g = new X.T3.Group(); ['main', 'big', 'mid', 'low', 'air'].forEach(function (k) { var l = w[k] || []; if (l.length) (at[k] || []).forEach(function (v, i) { var q = l[i % l.length]; (by[q[0]] = by[q[0]] || []).push([v[0], v[1], v[2], v[3] || 0, (v[4] || 1) * q[1]]); }); });
    Object.keys(by).forEach(function (n) { if (!P[n]) return console.error('形が無い: ' + n); g.add(X.many(P[n], by[n])); }); return g;
  }
  // 降る物（雪・花びら・火の粉）と 星：四角い つぶ。c＝まわりに出す まん中（カメラの近く）
  var FALL = { yuki: { n: 90, c: ['#ffffff'], s: 0.24, v: -1.6 }, sakura: { n: 60, c: ['#ffb3cd', '#ffd9e6'], s: 0.26, v: -1.1 }, hinoko: { n: 46, c: ['#ffd06a', '#ff8a3d'], s: 0.2, v: 1.4 }, hoshi: { n: 300, c: ['#ffffff', '#ffe9a0', '#bfe3ff'], s: 2.4, star: true } };
  function fall(X, kind, size) {
    var f = FALL[kind], T3 = X.T3, p = new Float32Array(f.n * 3), c = new Float32Array(f.n * 3), g = new T3.BufferGeometry(), col = new T3.Color(), i, R = size || 26, seed = 11; function rn() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }
    for (i = 0; i < f.n; i++) { if (f.star) { var a = rn() * 6.283, e = 0.05 + Math.pow(rn(), 1.7) * 1.1, r = 190; p[i * 3] = Math.cos(a) * Math.cos(e) * r; p[i * 3 + 1] = Math.sin(e) * r; p[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r; } else { p[i * 3] = (rn() - 0.5) * 2 * R; p[i * 3 + 1] = rn() * R; p[i * 3 + 2] = (rn() - 0.5) * 2 * R; } col.set(f.c[i % f.c.length]); c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
    g.setAttribute('position', new T3.BufferAttribute(p, 3)); g.setAttribute('color', new T3.BufferAttribute(c, 3)); var m = new T3.Points(g, new T3.PointsMaterial({ size: f.s, vertexColors: true, fog: false, transparent: true, opacity: f.star ? 0.95 : 0.9, depthWrite: false })), t = 0; m.frustumCulled = false; if (f.star) m.renderOrder = -5;
    return { m: m, star: !!f.star, tick: function (dt) { var q = X.cam.position; if (f.star) { m.position.set(q.x, Math.min(q.y, 6) - 12, q.z); return; } if (X.still) return; t += dt; var a = g.attributes.position; for (var i = 0; i < f.n; i++) { var y = a.getY(i) + f.v * dt * (1 + i % 3 * 0.3); if (y < 0) y += R; if (y > R) y -= R; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(t * 0.8 + i) * dt * 0.5); } a.needsUpdate = true; m.position.set(Math.round(q.x / R) * R, q.y - R * 0.55, q.z - R * 0.85); }, end: function () { g.dispose(); m.material.dispose(); } };
  }
  // 色の ぬりかえ：形 p の頂点の色を、色あいごとに 別の色へ（明るさの ちがいは残す）。to＝{ green, brown, gray, blue, red, any: 色 }。新しい形を返す（使い終わったら .g.dispose()）
  function recolor(X, p, to) {
    var T3 = X.T3, g = p.g.clone(), a = p.g.attributes.color, n = a.count, c = new T3.Color(), h = {}, kind = [], sum = {}, cnt = {}, i, out = new Float32Array(n * 3), k, q = {};
    for (i = 0; i < n; i++) { c.setRGB(a.getX(i), a.getY(i), a.getZ(i)); c.getHSL(h, T3.SRGBColorSpace); var d = h.h * 360, v = h.l; k = h.s < 0.16 || v > 0.97 ? 'gray' : d >= 68 && d < 170 ? 'green' : d >= 14 && d < 68 ? 'brown' : d >= 170 && d < 290 ? 'blue' : 'red'; k = to[k] ? k : to.any ? 'any' : ''; kind.push(k); if (k) { sum[k] = (sum[k] || 0) + v; cnt[k] = (cnt[k] || 0) + 1; } }
    Object.keys(sum).forEach(function (k) { q[k] = new T3.Color(to[k]); });
    for (i = 0; i < n; i++) { k = kind[i]; c.setRGB(a.getX(i), a.getY(i), a.getZ(i)); if (k) { c.getHSL(h, T3.SRGBColorSpace); var r = Math.pow(h.l / (sum[k] / cnt[k]), 1.6); c.copy(q[k]).multiplyScalar(r * 0.84); } out[i * 3] = Math.min(1, c.r); out[i * 3 + 1] = Math.min(1, c.g); out[i * 3 + 2] = Math.min(1, c.b); }
    g.setAttribute('color', new T3.BufferAttribute(out, 3)); return { g: g, m: p.m };
  }
  // X.mesh で作った物 h の形を さしかえる（w が null なら もとの形）。to は recolor と同じ。作った形は つぎの さしかえ・おわりで捨てる
  function tint(X, h, to) { h.traverse(function (o) { if (!o.isMesh) return; if (!o.geo0) o.geo0 = o.geometry; if (o.geometry !== o.geo0) { o.geometry.dispose(); X.menT = (X.menT || []).filter(function (g) { return g !== o.geometry; }); } o.geometry = to ? recolor(X, { g: o.geo0 }, to).g : o.geo0; if (to) (X.menT = X.menT || []).push(o.geometry); }); }
  // 遊びから使う：await Men.set(X, m, at, 消す物[])。m.w が無ければ もとの景色にもどして null、あれば 世界の表を返す（色は 遊びの側で 地面などに塗る）
  function set(X, m, at, base, size) {
    var sc = X.scene; if (!X.men0) X.men0 = { bg: X.$('canvas').style.background, fog: sc.fog, a: X.hemi.color.getHex(), b: X.hemi.groundColor.getHex(), i: X.sun.intensity };
    var no = X.menNo = (X.menNo || 0) + 1;   // 読んでいる間に もどった・別の面にした時は、あとから届いた景色を置かない
    return (m.w ? models(X) : Promise.resolve(null)).then(function (P) {
      if (no !== X.menNo) return new Promise(function () {});
      clear(X); var o = X.men0, w = m.w && WORLD[m.w]; (base || []).forEach(function (b) { b.visible = !w; });
      if (!w) { X.$('canvas').style.background = o.bg; sc.fog = o.fog; X.hemi.color.setHex(o.a); X.hemi.groundColor.setHex(o.b); X.sun.intensity = o.i; return null; }
      X.sky(w.sky[0], w.sky[1], w.sky[2]); sc.fog = o.fog ? new X.T3.Fog(w.fog, o.fog.near, o.fog.far) : null; X.hemi.color.set(w.hemi[0]); X.hemi.groundColor.set(w.hemi[1]); X.sun.intensity = o.i * (w.night ? 0.8 : 1);
      X.menG = deco(X, P, w, at || {}); sc.add(X.menG); if (w.fall && size !== 0 && (FALL[w.fall].star || !X.level || !X.level())) {  X.menF = fall(X, w.fall, size); sc.add(X.menF.m); } return Object.assign({ P: P }, w);
    });
  }
  function clear(X) { if (X.menG) { X.scene.remove(X.menG); X.menG.traverse(function (o) { if (o.isInstancedMesh) o.dispose(); }); X.menG = null; } if (X.menF) { X.scene.remove(X.menF.m); X.menF.end(); X.menF = null; } }
  function drop(X) { X.menNo = (X.menNo || 0) + 1; if (X.scene) clear(X); X.men0 = null; (X.menT || []).forEach(function (g) { g.dispose(); }); X.menT = null; if (X.sun) { X.sun.intensity = 2.4; X.hemi.color.set('#ffffff'); X.hemi.groundColor.set('#c9c0b0'); } }
  root.Men = { MEN: MEN, WORLD: WORLD, set: set, tint: tint, recolor: recolor, drop: drop, deco: deco, models: models };
  if (typeof module !== 'undefined') module.exports = root.Men;
})(typeof window !== 'undefined' ? window : globalThis);
