// 画面。ルールの計算は engine.js / core.js、絵の場所は data/art.json、話は data/town.json。ここには数字を書かない。
(function () {
  'use strict';
  var app = document.getElementById('app'), R, A, ART, DEX, C, s, T = Clock, V = '?v=30', GIRL = null, KIDS = [], shots = {}, scene = 0, rested = false;
  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
  function $(q, p) { return (p || app).querySelector(q); }
  function $$(q, p) { return Array.prototype.slice.call((p || app).querySelectorAll(q)); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function show(html) { scene++; Bgm.hush(false); Pad.field = null; Pad.clear(); if (walk) { walk.stop(); walk = null; } T.clear(); $$('.ov', document.body).forEach(function (o) { o.remove(); }); app.innerHTML = html; app.className = s && s.opt.still ? 'still' : ''; return scene; }
  function on(q, f, p) { $$(q, p).forEach(function (b) { b.addEventListener('click', function (e) { Sound.unlock(); Sound.play('tap'); f(b, e); }); }); }
  function blk(t) { return '<span class="blk" style="background-image:url(' + Pixel.tile(t) + ')"></span>'; }
  // 保存できたか（true / false）を返す。できない間は、画面が変わっても上に赤い帯を出しておく
  function save() { return GameSave.put(s).then(function () { warn(false); return true; }, function (e) { console.error(e); warn(true); return false; }); }
  function warn(bad) {
    var w = document.getElementById('warn'); document.documentElement.classList.toggle('bad', bad); if (!bad) { if (w) w.remove(); return; } if (w) return;
    w = el('<div id="warn"><span>ほぞん できて いないよ。<br>おうちの ひとに みせてね。</span><button>もういちど</button></div>'); $('button', w).addEventListener('click', function () { save(); }); document.body.appendChild(w);
  }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function log(k, n, x) { s.log.push({ t: Date.now(), k: k, n: n, s: Math.round(s.playSec), x: x }); if (s.log.length > 400) s.log.shift(); }
  // 押したまま画面が変わったら、指を離したときの「おした」は無かったことにする（スティックを押したまま戦いに入ると、下の答えを押してしまうため）
  // あとから重なった ふきだし（.ov）も同じ。押し始めたときに無かったものは、押したことにしない
  var downAt = 0, downOv = []; document.addEventListener('pointerdown', function () { downAt = scene; downOv = $$('.ov', document.body); }, true);
  document.addEventListener('click', function (e) { var ov = e.target.closest && e.target.closest('.ov'); if (e.isTrusted && e.detail && (downAt !== scene || (ov && downOv.indexOf(ov) < 0))) { e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('pointerdown', Sound.unlock, true); document.addEventListener('touchend', Sound.unlock, true);

  // ---- 絵 ----
  function isGirl() { return !!s && s.hero.kind === 'girl'; }
  function combo(h) { return h.wear + '_' + h.hair; }
  function girlPic(k, h) { return (k === 'dance' ? ART.girl.dance.src : ART.girl[k]).replace('{c}', combo(h || s.hero)); }
  // 女の子の絵（服・髪・武器を重ねた物）を作っておく。服や武器が変わったら呼ぶ。作れないときは男の子の絵で続ける
  async function dressUp() {
    var h = s.hero, old = GIRL, k = isGirl() ? combo(h) + '_' + h.w : ''; if ((old ? old.k : '') === k) return;
    var a = null; if (k) try { a = await Promise.race([Dress.make(h.wear, h.hair, h.w), new Promise(function (ok, ng) { setTimeout(function () { ng(new Error('dress timeout')); }, 8000); })]); } catch (e) { console.error(e); }
    if (GIRL !== old || (isGirl() ? combo(s.hero) + '_' + s.hero.w : '') !== k) return dressUp();   // 作っている間に また変わった
    GIRL = a && { k: k, of: [h.wear, h.hair, h.w], a: Object.assign({}, a, { leg: Dress.LEG[h.wear], lay: ART.girl.lay, body: ART.girl.body, dance: girlPic('dance') }) };
    if (old) { Object.keys(old.a).forEach(function (x) { if (x === 'dance' && a && a.dance === old.a.dance) return; delete shots[old.a[x]]; delete shots[old.a[x] + '#']; }); if (Dress.free) Dress.free.apply(Dress, old.of); }
  }
  function dancer() { return '<i class="dnc"></i>'; }
  function dance(d, u) { var D = ART.girl.dance, kf = []; d.style.backgroundImage = 'url(' + u + ')'; d.style.backgroundSize = D.cols * 100 + '% ' + D.rows * 100 + '%'; for (var i = 0; i <= D.n; i++) { var j = i % D.n; kf.push({ backgroundPosition: j % D.cols / (D.cols - 1) * 100 + '% ' + Math.floor(j / D.cols) / (D.rows - 1) * 100 + '%', easing: 'step-end' }); } return T.anim(d, kf, D.n * D.ms, { iterations: Infinity, easing: 'linear' }); }
  function heroArt() { return GIRL && isGirl() ? GIRL.a : boyArt(); }
  function boyArt() { var f = ART.hero.forms[0], h = s ? s.hero : { lv: 1, w: 'w1' }, o = {}; ART.hero.forms.forEach(function (x) { if (h.lv >= x.lv) f = x; }); Object.keys(f).forEach(function (k) { o[k] = typeof f[k] === 'string' ? f[k].replace('{w}', h.w) : f[k]; }); return o; }   // レベルで姿、もっている武器で絵が変わる
  function kidPic(id, st, p) { return ART.kid[p].replace('{id}', id).replace('{s}', st); }   // たまごから生まれる子。st＝姿 1〜3
  function eggPic(t, n) { return ART.egg.src.replace('{t}', t).replace('{n}', n); }
  function monArt(id) {
    if (C.isKid(id)) { var st = s && C.stage(s, id) || 1, k = function (p) { return kidPic(id, st, p); }; return { wild: k('idle'), smile: k('idle'), attack: k('attack'), joy: k('joy'), hit: k('hit'), ko: k('ko'), lay: 1, wd: 1 }; }
    var o = {}, m = ART.monster; ['wild', 'attack', 'smile', 'joy', 'intro', 'ko'].forEach(function (k) { o[k] = m[k].replace('{id}', id); }); return o;
  }
  function friendArt(id) { var a = ART.starters[id]; if (a) return { idle: a.idle, attack: a.attack, hit: a.idle, joy: a.joy, out: a.ko, lay: a.lay, flip: false, mouth: a.mouth }; a = monArt(id); return { idle: a.smile, attack: a.attack, hit: a.hit || a.wild, joy: a.joy, out: a.ko, lay: a.lay, wd: a.wd, flip: true }; }
  function load(list) { return Promise.all(list.map(function (u) { return shots[u] || (shots[u] = new Promise(function (ok) { var i = new Image(); i.onload = i.onerror = function () { (i.decode ? i.decode() : Promise.resolve()).then(ok, ok); }; i.src = u; shots[u + '#'] = i; })); })); }
  function unit(cls, a, style) { return '<div class="u idle ' + cls + (a.flip ? ' flip' : '') + (a.lay ? ' lay' : '') + (a.wd ? ' wd' : '') + '" style="' + style + '"><div class="in' + (a.body ? ' bd" style="--ox:' + (3.1 + a.body[0] * 93.8) + '%;--oy:' + a.body[1] * 100 + '%;--tx:' + (46.9 - a.body[0] * 93.8) + '%;--z:' + a.body[3] : '') + '">' + ['idle', 'attack', 'hit', 'joy', 'out', 'guard', 'dodge'].filter(function (k) { return a[k]; }).map(function (k) { return '<img data-p="' + k + '" class="' + (k === 'idle' ? 'on' : '') + '" src="' + a[k] + '" alt="">'; }).join('') + '</div></div>'; }
  function pose(u, p) { var im = $$('img', u), h = im.filter(function (i) { return i.dataset.p === p; })[0]; if (h) im.forEach(function (i) { i.classList.toggle('on', i === h); }); return !!h; }   // その動きの絵が無ければ何もしない

  // ---- 話・たずねる箱 ----
  function talk(pages, img, name) {
    return new Promise(function (ok) {
      if (!pages || !pages.length) return ok(); var i = 0, o = el('<div class="ov"><div class="panel talk">' + (name ? '<b class="spk">' + esc(name) + '</b>' : '') + '<div class="tx"></div><span class="nx">▼ つぎ</span></div></div>');
      if (img) o.classList.add('pic'), $('.panel', o).before(el('<img class="who" src="' + img + '" alt="" style="bottom:calc(20px + 7.2em);width:min(46vw,34vh)">'));
      function put() { $('.tx', o).innerHTML = pages[i].map(esc).join('<br>'); } put(); var t0 = Date.now();
      o.addEventListener('click', function () { if (Date.now() - t0 < 250) return; t0 = Date.now(); Sound.unlock(); Sound.play('tap'); if (++i < pages.length) put(); else { o.remove(); ok(); } });
      document.body.appendChild(o);
    });
  }
  // いろの じゃんけんの輪。やじるしの さきの いろに つよい。me＝なかま、foe＝あいて の いろに しるしを つける
  function wheel(me, foe) {
    var ks = Object.keys(R.beats), k = ks[0], o = [], i; for (i = 0; i < ks.length; i++) { o.push(k); k = R.beats[k]; }
    function at(i, r) { var a = (i / o.length * 2 - 0.5) * Math.PI; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; }
    return '<div class="whl"><svg viewBox="0 0 100 100" aria-hidden="true">' + o.map(function (x, i) {
      var a = at(i + 0.27, 36), b = at(i + 0.66, 36), g = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
      return '<path class="' + (x === me && R.beats[x] === foe || x === foe && R.beats[x] === me ? 'on' : '') + '" transform="translate(' + (a[0] + b[0]) / 2 + ' ' + (a[1] + b[1]) / 2 + ') rotate(' + g + ')" d="M-8 -2.200H1V-6L9 0L1 6V2.200H-8Z"/>';
    }).join('') + '</svg>' + o.map(function (x, i) { var c = at(i, 36), w = x === me && x === foe ? 'おなじ' : x === me ? 'なかま' : x === foe ? 'あいて' : ''; return '<span class="wt' + (w ? ' on' : '') + '" style="left:' + c[0] + '%;top:' + c[1] + '%">' + blk(x) + '<b>' + R.types[x] + '</b>' + (w ? '<i>' + w + '</i>' : '') + '</span>'; }).join('') + '</div>';
  }
  // つよい相手に いどむ前の ひとこと。つよい いろの なかまを もっているのに 連れていなければ、かえられると伝える
  function tip(id) {
    var w = strong(C.mon(id).type); if (!w) return ''; var have = C.mon(s.friend).type !== w && s.friends.some(function (f) { return C.mon(f).type === w; });
    return '<div class="tip">' + blk(C.mon(id).type) + ' には ' + blk(w) + ' ' + R.types[w] + 'が つよい！' + (have ? '<br>しまで なかまを かえられるよ。' : '') + '</div>';
  }
  function strong(type) { return Object.keys(R.beats).filter(function (t) { return R.beats[t] === type; })[0]; }   // その いろに つよい いろ
  function ask(html, btns, cls) {
    return new Promise(function (ok) {
      var o = el('<div class="ov mid"><div class="panel ' + (cls || '') + '"><div class="ah" style="font-size:22px;text-align:center;margin-bottom:14px">' + html + '</div><div class="row c">' + btns.map(function (b, i) { return '<button data-i="' + i + '" class="' + (i ? '' : 'go') + '">' + b + '</button>'; }).join('') + '</div></div></div>');
      $$('button[data-i]', o).forEach(function (b) { b.addEventListener('click', function () { Sound.unlock(); Sound.play('tap'); o.remove(); ok(+b.dataset.i); }); }); document.body.appendChild(o);
    });
  }
  function once(k, pages, img) { if (s.seen[k]) return Promise.resolve(); s.seen[k] = 1; save(); return talk(pages, img); }

  // ---- なまえを きめる（カタカナの ならび。スイッチでも同じ形で使える） ----
  var KANA = ['アイウエオ', 'カキクケコ', 'サシスセソ', 'タチツテト', 'ナニヌネノ', 'ハヒフヘホ', 'マミムメモ', 'ヤユヨー・', 'ラリルレロ', 'ワヲンッャ'];
  var DAK = { 'カ': 'ガ', 'キ': 'ギ', 'ク': 'グ', 'ケ': 'ゲ', 'コ': 'ゴ', 'サ': 'ザ', 'シ': 'ジ', 'ス': 'ズ', 'セ': 'ゼ', 'ソ': 'ゾ', 'タ': 'ダ', 'チ': 'ヂ', 'ツ': 'ヅ', 'テ': 'デ', 'ト': 'ド', 'ハ': 'バ', 'ヒ': 'ビ', 'フ': 'ブ', 'ヘ': 'ベ', 'ホ': 'ボ', 'バ': 'パ', 'ビ': 'ピ', 'ブ': 'プ', 'ベ': 'ペ', 'ボ': 'ポ', 'ウ': 'ヴ' };
  var SMA = { 'ア': 'ァ', 'イ': 'ィ', 'ウ': 'ゥ', 'エ': 'ェ', 'オ': 'ォ', 'ヤ': 'ャ', 'ユ': 'ュ', 'ヨ': 'ョ', 'ツ': 'ッ' };
  function back(m, k) { Object.keys(m).forEach(function (a) { if (m[a] === k) k = a; }); return k; }
  function naming(title, now, base, quit) {       // quit＝やめられる（やめたときは null）
    return new Promise(function (ok) {
      var v = now, cells = [4, 9].map(function (e) { var h = ''; for (var r = 0; r < 5; r++) for (var c = e; c > e - 5; c--) h += '<button data-k="' + KANA[c][r] + '">' + KANA[c][r] + '</button>'; return '<div>' + h + '</div>'; }).join('');   // ア〜ナ と ハ〜ワ。せまい画面では上下にならべる
      var o = el('<div class="ov mid"><div class="panel"><h2 style="text-align:center">' + title + '</h2><div class="nm"></div><div class="kana">' + cells + '</div><div class="row c kb"><button data-a="dk">ガ・パ</button><button data-a="sm">ちいさく</button><button data-a="bs">1つ けす</button>' + (base ? '<button data-a="rs">もとの なまえ</button>' : '') + (quit ? '<button data-a="no">やめる</button>' : '') + '<button data-a="ok" class="go">きめた</button></div></div></div>');
      function put() { $('.nm', o).textContent = v || '　'; $('[data-a=ok]', o).disabled = !v.replace(/[・ー]/g, ''); } put();
      o.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return; Sound.play('tap'); var k = b.dataset.k, a = b.dataset.a, z = v.slice(-1), h = v.slice(0, -1);
        if (k && v.length < 8) v += k; else if (a === 'bs') v = h; else if (a === 'rs') v = base;
        else if (a === 'dk' && z) v = h + (DAK[z] || (back(DAK, back(DAK, z)))); else if (a === 'sm' && z) v = h + (SMA[z] || back(SMA, z));
        else if (a === 'ok' || a === 'no') { o.remove(); return ok(a === 'ok' ? v : null); } put();
      }); document.body.appendChild(o);
    });
  }

  // ---- はじめの画面 ----
  function title() {
    var st = s && s.friend, h = heroArt();
    show('<div class="scr title px" style="background-image:url(' + Pixel.field() + ')"><h1>ツギテ<br>アイランド</h1><div class="cast" style="image-rendering:auto"><img class="he" src="' + h.joy + '" alt=""><img src="' + ART.starters.p1.joy + '" alt=""><img src="' + ART.starters.p2.joy + '" alt=""></div><div class="row c gos"><button class="go" id="go">' + (st ? 'つづきから' : 'はじめる') + '</button>' + (st || KIDS.length ? '<div class="panel kid">' + (st ? esc(s.hero.name) + ' レベル' + s.hero.lv : 'あたらしい こ') + '</div><button id="who">べつの こが あそぶ</button>' : '') + '</div></div>'); on('#who', who);
    Bgm.play('title'); on('#go', async function () { if (!st) return opening(); if (!s.seen.intro) { await intro(); s.seen.intro = 1; } field(); });
  }
  // だれが あそぶかを えらぶ。記録は1人ずつ別（save.js）
  async function who() {
    KIDS = await GameSave.all(); var L = KIDS.filter(function (k) { return k.id !== GameSave.id(); }), free = ['main', 'p2', 'p3', 'p4'].filter(function (i) { return i !== GameSave.id() && !KIDS.some(function (k) { return k.id === i; }); })[0];
    var i = await ask('だれが あそぶ？<br><span class="sub">いまは ' + (s.friend ? esc(s.hero.name) + ' レベル' + s.hero.lv : 'あたらしい こ') + '</span>', ['このまま'].concat(L.map(function (k) { return esc(k.v.hero.name) + ' レベル' + k.v.hero.lv; }), free ? ['あたらしい こ'] : []), 'list'); if (!i) return;
    var k = L[i - 1]; GameSave.use(k ? k.id : free); s = k ? k.v : C.newSave(Date.now()); rested = false; fix(s); apply(); await dressUp(); title();
  }
  function intro() { return Story.play(A.story.intro, { mon: monArt, sample: C.sample, boy: boyArt().idle, girl: girlPic('stand'), pets: ['p1', 'p2'].map(function (p) { return ART.starters[p].joy; }) }); }
  async function opening() {
    await intro(); s.seen.intro = 1; await kise(true); s.hero.name = await naming('きみの なまえは？', s.hero.name); await save();
    var pick = null; show('<div class="scr"><div class="in2"><h2 class="c" style="text-align:center">いっしょに いく なかまは？</h2><div class="pick">' + A.starters.map(function (f) { return '<button data-f="' + f.id + '"><img src="' + ART.starters[f.id].idle + '" alt=""><br>' + f.name + '<br><span class="sub">' + blk(f.type) + ' ' + R.types[f.type] + '</span></button>'; }).join('') + '</div><div class="row c" style="margin-top:20px"><button class="go" id="ok" disabled>この こに する</button></div></div></div>');
    on('[data-f]', function (b) { pick = b.dataset.f; $$('[data-f]').forEach(function (x) { x.classList.toggle('on', x === b); }); $('#ok').disabled = false; });
    on('#ok', async function () { s.friend = pick; s.friends = [pick]; log('start', 0); await save(); field(); });
  }

  // ---- 歩く画面（マップの形・出来事は data/field.json、歩く動きは walk.js） ----
  var KIND = { battle: 'たたかう', dig: 'ほる', build: 'たてる', boss: 'ボス' }, FM, FA0, walk = null, PIC = {}, posAt = 0, quiet = 0;   // quiet＝前の戦いから歩いた数
  function bags() { return '<div class="bags">' + C.TYPES.map(function (t) { return '<span class="cnt">' + blk(t) + s.bag[t] + '</span>'; }).join('') + '</div>'; }
  function canShop() { return ['w', 'a'].some(function (k) { return C.canBuy(s, C.nextItem(s, k)); }); }
  function coins(n) { return '<img class="ci" src="' + ART.item.coin + '" alt="コイン">' + n; }
  function pots(n) { return '<img class="ci" src="' + ART.item.pot + '" alt="くすり">' + n; }
  function img(u) { return shots[u + '#']; }
  function isDone(e) { if (e.kind === 'chest') return !!s.open[e.id]; if (e.node == null) return false; if (e.node === C.last && s.clear > C.last) return C.door(s).end; return e.node < s.clear || (e.kind === 'battle' && e.node === s.clear && !!s.run[e.node] && s.run[e.node].i > e.i); }
  function foeOf(e) { return e.node === C.last ? C.bossId(s) : A.nodes[e.node].foes[e.i]; }
  function homesOn() { return Object.keys(s.homes).slice(0, FM.F.plots.length).map(function (id, i) { return { id: id, p: FM.F.plots[i] }; }); }
  function fieldState() { var h = homesOn(), x = []; FM.F.plots.forEach(function (p, i) { if (h[i]) [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (d) { x.push([p[0] + d[0], p[1] + d[1]]); }); }); return { done: isDone, extra: x, hide: hidden }; }
  function hidden(e) { return FM.F.foes === 'hidden' && e.kind === 'battle' && !e.show && !isDone(e); }
  function restPos() { var id = s.rest || (s.warp.w2 ? 'w2' : 'w1'), e = FM.F.ev.filter(function (x) { return x.id === id; })[0], p = e && [e.at[0], e.at[1] + 1]; return p && FM.free(p[0], p[1], FM.solids(fieldState())) ? p : FM.F.start.slice(); }   // 負けたときに もどる所
  function propOf(k) { return PIC[k] || (PIC[k] = FieldArt.prop(k, k === 'mine' ? ['ku', 'tu'].map(function (t) { return img(Pixel.tile(t)); }) : null)); }
  function homePic(id) { var k = 'h' + id + s.homes[id].length, c; if (PIC[k]) return PIC[k]; c = document.createElement('canvas'); Pixel.home(c, s.homes[id], C.mon(id).type, true); return (PIC[k] = c); }
  var PET = function () { return A.starters.filter(function (f) { return f.id !== s.friends[0]; })[0].id; };
  var LOOK = {                                   // 出来事の見た目
    battle: function (e, hx) { if (hidden(e)) return null; var id = foeOf(e), d = isDone(e), a = monArt(id); return { img: img(d ? a.smile : a.wild), size: C.isBoss(id) ? 3.4 : 2, dy: C.isBoss(id) ? 0.75 : 0, flat: C.isBoss(id), live: true, flip: hx > (d ? e.after : e.at)[0] + 0.5 }; },
    dig: function () { return { img: propOf('mine'), pixel: true }; },
    build: function (e) { return { img: propOf('sign'), pixel: true, gate: { img: propOf('gate'), pixel: true, gate: true } }; },
    chest: function (e) { return { img: propOf(isDone(e) ? 'boxopen' : 'box'), pixel: true }; },
    rest: function () { return { img: propOf('inn'), pixel: true }; },
    shop: function () { return { img: propOf('shop'), pixel: true }; },
    warp: function (e) { return { img: propOf(s.warp[e.id] ? 'warp' : 'warpoff'), pixel: true }; },
    person: function (e, hx) { return { img: img(ART.people[e.who].idle), size: 2.2, live: true, flip: hx < e.at[0] + 0.5 }; },
    talk: function (e, hx) { return e.art === 'pet' ? { img: img(ART.starters[PET()].idle), size: 1.5, live: true, flip: hx < e.at[0] + 0.5 } : { img: propOf('sign'), pixel: true }; }
  };
  var EV = {                                     // 出来事の中身。べんきょうの もんだい などは、ここに1つ足して field.json に置く
    battle: async function (e) {
      var n = e.node, nd = A.nodes[n], id = foeOf(e), first = e.i === 0;
      if (isDone(e)) { await talk(e.talk, monArt(id).smile); if (n < s.clear && nd.kind !== 'boss' && await ask(esc(C.nameOf(s, id)) + 'と<br>また しょうぶする？', ['やめる', 'しょうぶ！']) === 1) { log('in', n); await iris(); if (await battle(n, [id], 0, true) === 'win') { await save(); field(); } } return; }
      if (hidden(e)) await startle();
      if (A.story[n + 1]) await once('n' + n, A.story[n + 1], nd.kind === 'boss' ? monArt(id).wild : null);
      if (nd.kind === 'boss') { var dr = C.door(s); if (!dr.open) return talk([['おしろの とびらは', 'まだ しまって いるよ。']].concat(s.hero.lv < dr.cap - 1 ? [['もんだいを たくさん といて', 'レベル' + dr.cap + 'に なると ひらくよ。']] : dr.why === 'tomorrow' ? [['あした また 3もん', 'とけたら ひらくよ。']] : dr.why ? [['さいごの 10もんの うち', '1かいで あたり ' + dr.hit + 'もん。'], ['8もん あたるように', 'ゆっくり といて みよう。']] : [['あと すこし！', 'レベル' + dr.cap + 'に なると ひらくよ。']]), monArt(id).wild); await once('lamp', A.story.lamp); }
      if (e.show && await ask((nd.kind === 'boss' ? 'ボスの ' : 'つよい ') + esc(C.nameOf(s, id)) + 'だ！' + tip(id) + (C.tired(s) ? (tip(id) ? '' : '<br>') + 'げんきが へって いるよ。<br>' : tip(id) ? '' : '<br>') + 'たたかう？', ['たたかう！', 'まだ']) === 1) return;
      if (first) log('in', n); var D = s.run[n] || (s.run[n] = { i: 0, foes: nd.foes.slice() }); if (nd.kind === 'boss') D.foes = [id]; D.i = e.i; save(); await iris();
      if (await battle(n, D.foes, e.i) !== 'win') return; quiet = 0; if (n < s.clear) done(n); else field();
    },
    dig: async function (e) { var n = e.node; if (n === s.clear) await once('n' + n, A.story[n + 1]); log('in', n); dig(n); },
    build: async function (e) { var n = e.node; if (n === s.clear) await once('n' + n, A.story[n + 1]); log('in', n); island(n); },
    chest: async function (e) { if (s.open[e.id]) return talk([['からっぽだよ。']]); s.open[e.id] = 1; var o = ''; Object.keys(e.give).forEach(function (t) { s.bag[t] += e.give[t]; o += blk(t) + ' ＋' + e.give[t]; }); Sound.play('win'); walk.refresh(); save(); await ask('ブロックを みつけた！<br>' + o, ['やったー！']); put(); },
    rest: async function (e) { if (await ask('ここで やすむ？', ['やすむ', 'やめる'])) return; s.rest = e.id; C.heal(s); Sound.play('heal'); hud(); toast('げんきに なった！'); return save(); },
    job: function () { return job(); },
    train: async function () { if (await ask('とっくんを する？<br>もんだいを ' + R.boss.train.n + 'つ とくよ。', ['する', 'また あとで'])) return; keepPos(); train(); },
    shop: async function (e) { var p = A.people[e.who], a = ART.people[e.who]; await once('shop', p.says[0][1], a && a.joy); keepPos(); shop(); },
    warp: async function (e) {
      var hurt = Object.keys(s.hurt).some(function (k) { return s.hurt[k] > 0; }); s.rest = e.id; if (hurt) { C.heal(s); Sound.play('heal'); hud(); toast('げんきに なった！'); } save();
      var l = FM.F.ev.filter(function (x) { return x.kind === 'warp' && x.id !== e.id && s.warp[x.id]; }); if (!l.length) return hurt ? null : talk([['ワープの いしだ。', 'ほかの いしへ とべるよ。'], ['まだ ほかの いしを', 'みつけて いないよ。']]);
      var i = await ask((hurt ? 'げんきに なった！<br>' : '') + 'どこへ とぶ？', ['やめる'].concat(l.map(function (x) { return x.name; })), 'list'); if (!i) return; var a = l[i - 1].at; s.pos = [a[0], a[1] + 1]; Sound.play('dodge'); await save(); field();
    },
    person: async function (e) { var p = A.people[e.who], a = ART.people[e.who], l = p.says.filter(function (x) { return x[0] <= s.clear; }).pop()[1]; await talk(l, s.clear >= 4 && a.joy || a.idle, p.name); if (p.then) return EV[p.then](e); },   // then＝店や もんだいなど、話のあとに始めること
    talk: function (e) { return talk(e.talk, e.art === 'pet' ? ART.starters[PET()].idle : null); }
  };
  // 体力（げんき）の表示、おどろき、画面をとじる動き
  function hud() { var o = $('#hpx'); if (o) o.innerHTML = [['hero', heroArt().idle], [s.friend, friendArt(s.friend).idle]].map(function (x) { var r = C.hpOf(s, x[0]) / C.maxHp(s, x[0]); return '<div><span class="fc' + (x[0] === 'hero' ? ' he' : '') + '"><img src="' + x[1] + '" alt=""></span><div class="bar' + (r < R.tired ? ' low' : '') + '"><i style="width:' + r * 100 + '%"></i></div></div>'; }).join('') + '<div class="mo"><span class="cnt">' + coins(s.coin) + '</span>' + (s.pot ? '<button id="pt" aria-label="くすり">' + pots(s.pot) + '</button>' : '') + '</div>' + eggNow(); on('#pt', drink); }
  function eggNow() { var e = C.egg(s); return e ? '<div class="egh"><img src="' + eggPic(e.type, Math.min(4, e.n)) + '" alt="たまご"><span>あと ' + e.left + 'もん</span></div>' : ''; }
  async function drink() { if (walk && !walk.idle()) walk.release(); if (!C.canPot(s)) return ask('げんき いっぱいだよ。<br>くすりは とっておこう。', ['わかった']); if (await ask('くすりを のむ？<br>ふたりとも げんきに なるよ。', ['のむ', 'やめる'])) return; C.usePot(s); Sound.play('heal'); hud(); toast('げんきに なった！'); return save(); }
  function startle() { $$('.toast').forEach(function (x) { x.remove(); }); var d = el('<div class="bang">！</div>'), f = $('.fld'), q = f.getBoundingClientRect(), p = walk.pos(), a = walk.screen(p[0], p[1]), b = walk.screen(p[0], p[1] - 1); f.appendChild(d); d.style.left = a[0] - q.left + 'px'; d.style.top = Math.max(16, a[1] - q.top - (a[1] - b[1]) * 1.45 - d.offsetHeight) + 'px'; Sound.play('charge'); return T.anim(d, [{ transform: 'translate(-50%,0) scale(.3)' }, { transform: 'translate(-50%,-14px) scale(1.25)', offset: 0.35 }, { transform: 'translate(-50%,-8px) scale(1)' }], 520).then(function () { d.remove(); }); }
  function iris() { var d = el('<div class="iris"><i></i></div>'); var f = $('.fld'); if (!f) return; f.appendChild(d); return T.anim($('i', d), [{ width: '160vmax', height: '160vmax' }, { width: '0', height: '0' }], 380, { fill: 'forwards', easing: 'ease-in' }); }
  async function meet(m) { await startle(); await iris(); if (await battle(m.n, [m.id], 0, true) === 'win') { quiet = 0; await save(); field(); } }
  function put() { var b = $('#bg'); if (!b) return; b.innerHTML = bags(); b.classList.add('on'); clearTimeout(b.t); b.t = setTimeout(function () { b.classList.remove('on'); }, 2600); }
  var DO = { battle: 'モンスターに あおう', boss: 'ボスに あおう', road: 'きいろい みちを すすもう', dig: 'いわを ほろう', build: 'おうちを たてよう' }, ARR = '<svg viewBox="0 0 24 24"><path d="M12 4l9 14H3z" fill="currentColor"/></svg>';
  function goalKind() { var g = FM.goal(fieldState()); return g && hidden(g) ? 'road' : A.nodes[Math.min(s.clear, C.last)].kind; }
  function tune() { Bgm.play(FM.safe(s.pos[0], s.pos[1]) ? 'town' : 'field'); }
  function field() {
    if (!FM.free(s.pos[0], s.pos[1], FM.solids(fieldState()))) s.pos = restPos();   // 何かで通れない所にいたら、休む所へ
    FM.F.ev.forEach(function (e) { if (e.kind === 'warp' && Math.abs(e.at[0] - s.pos[0]) + Math.abs(e.at[1] - s.pos[1]) <= 3) s.warp[e.id] = 1; });
    tune(); var last = A.nodes.length - 1, h = heroArt(), fa = friendArt(s.friend), us = [h.idle, fa.idle, ART.starters[PET()].idle].concat(C.TYPES.map(Pixel.tile), FM.F.ev.filter(function (e) { return e.kind === 'person'; }).map(function (e) { return ART.people[e.who].idle; })), home = homesOn().map(function (x) { return { img: homePic(x.id), x: x.p[0], y: x.p[1] + 1, dx: 0.5, dy: 0.25, size: 2.5, flat: true }; });
    A.nodes.forEach(function (n) { (n.foes || []).forEach(function (id) { var a = monArt(id); us.push(a.wild, a.smile); }); });
    us.push(monArt(C.bossId(s)).wild, monArt(C.bossId(s)).smile); var me = show('<div class="top"><div class="me">' + esc(s.hero.name) + ' <span>レベル' + s.hero.lv + '</span><div class="bar exp"><i style="width:' + Math.min(100, s.hero.exp / C.need(s) * 100) + '%"></i></div></div><button id="ov">ちず</button><button id="isl"' + (C.homeList(s).some(function (m) { return C.canBuild(s, m.id); }) ? ' class="bdg"' : '') + '>しま</button><button id="dic">ずかん</button><button id="set">せってい</button></div>'
      + '<div class="fld"><canvas id="fd"></canvas><div class="todo">' + (C.door(s).end ? 'すきに あるいて いいよ' : '<span>つぎは</span> ' + (goalKind() === 'boss' ? doorText() : DO[goalKind()])) + '</div><div id="hpx"></div><div id="bg">' + bags() + '</div><div class="pad">' + ['up', 'left', 'right', 'down'].map(function (d) { return '<span data-d="' + d + '">' + ARR + '</span>'; }).join('') + '<i class="knob"></i></div><div class="abxy">' + [['x', 'ちず'], ['y', 'しま'], ['a', 'はなす'], ['b', 'はしる']].map(function (x) { return '<button data-k="' + x[0] + '"><b>' + x[0].toUpperCase() + '</b><small>' + x[1] + '</small></button>'; }).join('') + '</div></div>');
    hud(); on('#isl', function () { keepPos(); island(); }); on('#dic', function () { dic('mon'); }); on('#set', setting); on('#ov', overview);
    var ready = load(us).then(function () {
      if (me !== scene) return; var run = 0, town = FM.safe(s.pos[0], s.pos[1]);
      function act(f) { run++; Promise.resolve(f()).catch(function (x) { console.error(x); }).then(function () { run--; }); }
      walk = Walk.start({ canvas: $('#fd'), map: FM, art: FA0, pos: s.pos, state: fieldState, hero: { img: img(h.idle), leg: h.leg, body: h.body }, friend: { img: img(fa.idle), flip: fa.flip }, extras: function () { return home; },
        actor: function (e, hx) { return LOOK[e.kind](e, hx); }, onHero: function (x, y) { ['#hpx', '#bg'].forEach(function (q) { var b = $(q); if (!b) return; b.classList.toggle('thin', x + 26 > b.offsetLeft && x - 26 < b.offsetLeft + b.offsetWidth && y > b.offsetTop && y - 70 < b.offsetTop + b.offsetHeight); }); },   // 主人公が重なっている間は、板をすかす
        foot: function () { return document.documentElement.classList.contains('gp') ? 0 : 1; }, busy: function () { return run > 0 || T.paused || !!document.querySelector('.ov'); },
        onMove: function (p) {
          s.pos = p; FM.F.ev.forEach(function (e) { if (e.kind === 'warp' && !s.warp[e.id] && Math.abs(e.at[0] - p[0]) + Math.abs(e.at[1] - p[1]) <= 3) { s.warp[e.id] = 1; s.rest = e.id; Sound.play('heal'); toast('ワープの いしが ひかった！'); } });
          if (Date.now() - posAt > 2500) { posAt = Date.now(); save(); }
          var in1 = FM.safe(p[0], p[1]); if (in1 !== town) { town = in1; tune(); toast(in1 ? 'まちだ！ モンスターは でないよ。' : 'ここからは モンスターが でるよ！'); }
          quiet++; if (in1 || (!s.clear && !(s.run[0] && s.run[0].i)) || FM.F.foes !== 'hidden' || FM.F.ev.some(function (e) { return (e.kind === 'warp' || (e.node != null && !isDone(e))) && Math.abs(e.at[0] - p[0]) + Math.abs(e.at[1] - p[1]) <= 2; })) return;
          var z = FM.zone(p[1]), m = z && C.meet(s, FM.tile(p[0], p[1]), quiet, z); if (m) { act(function () { return meet(m); }); return false; }
        },
        onEvent: function (e) { Sound.unlock(); Sound.play('tap'); act(function () { return EV[e.kind](e); }); } });
      // スティック：まん中からの向きで歩く。指が外へ出ても、はなすまで つづく。まん中へもどすと止まる
      var pad = $('.pad'), knob = $('.knob'), pid = null, cur = null;
      function dir(d) { if (d === cur) return; if (cur) walk.release(cur); cur = d; if (d) walk.press(d); }
      function tilt(e) {
        var r = pad.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, n = Math.hypot(x, y), m = r.width * 0.3, k = n > m ? m / n : 1; knob.style.transform = 'translate(' + x * k + 'px,' + y * k + 'px)';
        var side = Math.abs(x) * (cur === 'left' || cur === 'right' ? 1.35 : 1) > Math.abs(y) * (cur === 'up' || cur === 'down' ? 1.35 : 1); dir(n < r.width * 0.1 ? null : side ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down');   // ななめで ふらつかないよう、今の向きを少し ひいきする
      }
      pad.addEventListener('pointerdown', function (e) { if (!walk || pid !== null) return; e.preventDefault(); pid = e.pointerId; try { pad.setPointerCapture(pid); } catch (x) {} pad.classList.add('on'); tilt(e); });
      pad.addEventListener('pointermove', function (e) { if (e.pointerId === pid && walk) tilt(e); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) { pad.addEventListener(k, function (e) { if (e.pointerId !== pid) return; pid = null; pad.classList.remove('on'); knob.style.transform = ''; if (walk) dir(null); }); });
      var go = function (q) { return function () { if (!run && !T.paused) $(q).click(); }; };
      Pad.field = { dir: function (d) { if (walk) dir(d); }, a: function () { if (!run && !walk.act()) toast('ここには なにも ないよ。'); }, b: function (v) { if (walk) walk.run(v); }, x: go('#ov'), y: go('#isl'), plus: go('#set') };
      $$('.abxy button').forEach(function (b) { var k = b.dataset.k;
        b.addEventListener('pointerdown', function (e) { e.preventDefault(); Sound.unlock(); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) {} Pad.press(k, true); });
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { b.addEventListener(n, function () { if (!b.classList.contains('on')) return; b.classList.remove('on'); Pad.press(k, false); }); });
      });
    });
    return Promise.all([ready, save()]).then(async function () {
      if (me !== scene) return; if (!await tellAll(me)) return 'end'; if (s.fell) { delete s.fell; save(); await talk(A.story.fell.map(function (p) { return p.map(function (l) { return l.replace('{lv}', s.hero.lv); }); })); if (me !== scene) return 'end'; } if (s.clear > last && s.told !== s.hero.won) { var w = s.hero.won, pg = w === 1 && !s.ended ? A.story.end : []; s.told = w; s.ended = true; save(); if (pg.length) { await talk(pg, monArt(R.boss.order[w - 1]).smile); if (me !== scene) return 'end'; } await talk(C.door(s).end ? A.story.fin : A.story.next, monArt(C.bossId(s)).wild); return 'end'; }
      if (s.clear >= last && C.door(s).open && s.gate !== s.hero.won) { s.gate = s.hero.won; save(); Sound.play('win'); return talk(A.story.gate, monArt(C.bossId(s)).wild); }
      if (!s.seen.walk) return once('walk', A.story.walk); if (!s.seen.adv && (s.clear || (s.run[0] && s.run[0].i))) return once('adv', A.story.adv); if (canShop() && s.warp.w2) return once('craft', A.story.craft);
    });
  }
  function keepPos() { save(); }
  function toast(t) { var f = $('.fld'); if (!f) return; $$('.toast').forEach(function (x) { x.remove(); }); var d = el('<div class="toast">' + t + '</div>'); f.appendChild(d); setTimeout(function () { d.remove(); }, 2200); }
  function overview() {
    var o = el('<div class="ov mid"><div class="panel mp"><div class="mapv"><canvas></canvas></div><button class="go">とじる</button></div></div>'), h = heroArt(), g = FM.goal(fieldState()), m = homesOn().map(function (x) { return { img: homePic(x.id), x: x.p[0] + 0.5, y: x.p[1] + 1, size: 2.4 }; });
    FM.F.ev.forEach(function (e) { if (e.kind === 'warp' && s.warp[e.id]) m.push({ img: propOf('warp'), x: e.at[0], y: e.at[1], size: 1.6 }); if (g === e) { var a = LOOK[e.kind](e, 0) || { img: propOf('spot'), pixel: true }; m.push({ img: a.img, x: e.at[0], y: e.at[1], size: a.pixel ? 2 : 3.6, goal: true }); } });
    m.push({ img: img(h.idle), x: s.pos[0], y: s.pos[1], size: 4.8, at: h.body }); Walk.overview($('canvas', o), FM, FA0, m); $('button', o).addEventListener('click', function () { Sound.play('tap'); o.remove(); }); document.body.appendChild(o); var v = $('.mapv', o); v.scrollTop = v.scrollHeight * s.pos[1] / FM.h - v.clientHeight / 2;
  }
  async function done(n) {
    C.clearNode(s, n); log('clear', n); await save(); if (await field() !== 'end' && T.active > 600 && !rested) { rested = true; if (await ask('10ぷん あそんだよ。<br>きょうは ここまでに する？', ['おしまい', 'もうすこし']) === 0) bye(); }
  }
  async function bye() { var ok = await save(); Bgm.play('title'); show('<div class="scr title px" style="background-image:url(' + Pixel.field(true) + ')"><h1>また あそぼう</h1><div class="cast" style="image-rendering:auto"><img src="' + friendArt(s.friend)[C.isKid(s.friend) ? 'idle' : 'joy'] + '" alt=""' + (friendArt(s.friend).flip ? ' class="fl"' : '') + '></div><div class="panel c" style="text-align:center">' + (ok ? 'ほぞん したよ。<br>とじても だいじょうぶ。' : 'まだ ほぞん できて いないよ。<br>とじないで まってね。') + '<br><button id="bk" style="margin-top:10px">まだ あそぶ</button></div></div>'); on('#bk', function () { field(); }); }

  // ---- たたかう ----
  async function battle(n, foes, idx, wild) {         // wild＝急に出会った相手・もういちどの しょうぶ（マスの進み方は変わらない）
    var id = foes[idx], boss = C.isBoss(id), B = C.startBattle(s, n, id, wild), HA = heroArt(), FA = friendArt(s.friend), MA = monArt(id), type = C.mon(id).type, ftype = C.mon(s.friend).type; s.met[id] = 1; save();
    await load([MA.wild, MA.attack, MA.ko, HA.idle, HA.attack, HA.hit, HA.joy, HA.guard, HA.dodge, HA.ko, HA.dance, FA.idle, FA.attack, FA.joy, FA.out].concat(boss ? [MA.intro] : []).filter(Boolean));
    var bg = ART.battleBg || Pixel.field(boss), k = Pixel;
    var fusing = C.fuseGauge(s) != null,   // 戦いのとちゅうで進化したときは、進化の場面を見てから（次の戦いから）
       girl = isGirl(), FP = fusing ? [ART.fuse.join, ART.fuse.hit].concat(girl ? [Dress.stand(s.hero.wear, s.hero.hair).replace('_stand', '_body')] : []).map(function (u) { return u.replace('{id}', s.friend).replace('{g}', girl ? '_girl' : ''); }) : null, AT = (girl ? ART.fuse.girl : ART.fuse).hero;    // FP＝合体の動きの絵。重いので、ゲージが半分たまってから読む（gauge）
    var me = show('<div class="arena" style="background-image:url(' + bg + ')">'
      + '<div class="plate" id="pE"><b></b><div class="bar foe"><i></i></div>' + (boss ? '<div class="lmp">' + LAMP.repeat(R.boss.need) + '</div>' : '') + '</div><div class="say" id="say"></div>'
      + unit('hero', { idle: HA.idle, attack: HA.attack, hit: HA.hit, joy: HA.joy, guard: HA.guard, dodge: HA.dodge, out: HA.ko, lay: HA.lay, body: HA.body }, '') + unit('friend', FA, '') + unit('foe' + (boss ? ' boss' : ''), { idle: MA.wild, attack: MA.attack, hit: MA.wild, joy: MA.joy, out: MA.ko }, '')
      + '<div class="plate" id="pH"><b></b><div class="bar"><i></i></div></div><div class="plate" id="pF"><b></b><div class="bar"><i></i></div>' + (C.fuseGauge(s) != null ? '<div class="fg"><i></i></div>' : '') + '</div>'
      + '<button id="ps" style="position:absolute;z-index:12;left:10px;top:10px;min-height:48px;padding:2px 14px">❚❚ とめる</button></div><div class="cmd"></div>');
    Bgm.play(null); var ar = $('.arena'), cmd = $('.cmd'), U = { hero: $('.u.hero'), friend: $('.u.friend'), enemy: $('.u.foe') }, P = { hero: $('#pH'), friend: $('#pF'), enemy: $('#pE') }, say = $('#say'), busy = true, HU = U.hero, FU = U.friend, FZ = null;
    function place() {
      if (me !== scene) return; var w = ar.clientWidth, h = ar.clientHeight, a = Math.min(h * 0.55, w * 0.33), e = Math.min(h * (boss ? 0.68 : 0.56), w * (boss ? 0.45 : 0.38)), base = h * 0.8, pw = Math.min(w * 0.29, 240);
      function set(u, x, z, y) { u.style.cssText = 'left:' + x + 'px;top:' + (y - z) + 'px;width:' + z + 'px;height:' + z + 'px'; }
      if (FZ && FZ !== HU) set(FZ, Math.max(0, w * 0.27 - a / 2), a, base);
      set(HU, Math.max(w * 0.02, a * 0.2), a, base - h * 0.02); set(FU, w * 0.32, a * 0.82, base); set(U.enemy, w - e - w * 0.03, e, base + (boss ? e * 0.13 : 0));
      P.hero.style.cssText = 'left:' + (w * 0.02) + 'px;bottom:6px;width:' + pw + 'px'; P.friend.style.cssText = 'left:' + (w * 0.02 + pw + 6) + 'px;bottom:6px;width:' + pw + 'px';
      P.enemy.style.cssText = 'right:' + (w * 0.03) + 'px;bottom:6px;width:' + Math.min(w * 0.34, 330) + 'px'; var ps = $('#ps'), low = base - h * 0.02 - a * 1.34 < 62, st = Math.max(10, base - e - 48); ps.style.left = low ? 'auto' : '10px'; ps.style.right = low ? '10px' : 'auto'; say.style.right = (low && st < 66 ? ps.offsetWidth + 22 : w * 0.03) + 'px';   // とびはねた主人公が とめる に届く画面では、とめる を右へ
      say.style.top = st + 'px'; fit();
    }
    function over(b) { var r = document.createRange(); r.selectNodeContents(b); return r.getBoundingClientRect().width > b.getBoundingClientRect().width + 0.05; }   // 1px未満のはみ出しでも「…」になるので、小数まで見る
    function fit() { ['hero', 'friend', 'enemy'].forEach(function (k) { var b = $('b', P[k]), z = 17; b.classList.remove('two'); b.style.fontSize = z + 'px'; while (over(b) && z > 13) b.style.fontSize = (--z) + 'px'; if (over(b)) b.classList.add('two'); }); }   // 長い名前は字を小さくし、それでも入らなければ2行にする
    place(); var ro = new ResizeObserver(place); ro.observe(ar);
    function names() { $('b', P.hero).textContent = s.hero.name; $('b', P.friend).innerHTML = blk(ftype) + ' ' + esc(C.nameOf(s, s.friend)); $('b', P.enemy).innerHTML = blk(type) + ' ' + esc(C.nameOf(s, id)); fit(); }
    function bars(X) { ['hero', 'friend', 'enemy'].forEach(function (k) { var u = X[k], r = u.hp / u.s.hp, b = $('.bar', P[k]); $('i', b).style.width = r * 100 + '%'; if (k !== 'enemy') b.classList.toggle('low', r < 0.35); }); gauge(); }
    function gauge() { var g = $('.fg', P.friend); if (g) { if (FP && C.fuseGauge(s) >= 0.5) load(FP); var v = B.fuse ? B.fuse.left / R.fuse.turns : C.fuseGauge(s); $('i', g).style.width = v * 100 + '%'; g.classList.toggle('full', v >= 1); } }   // 合体のゲージ。合体中は のこりの手番
    function lamps() { $$('.lmp svg', P.enemy).forEach(function (v, i) { v.classList.toggle('on', i < B.lamp.ok); }); }
    function saying() { if (B.skip) { say.style.display = ''; say.className = 'say'; say.textContent = 'ぐうぐう… ねむって いるよ'; return; } var x = B.next; say.style.display = ''; say.className = 'say' + (x === 'big' ? ' big' : x === 'charge' ? ' chg' : ''); say.textContent = x === 'big' ? 'おおわざが くる！' : x === 'charge' ? 'ちからを ためるぞ' : 'こうげき するぞ'; }
    function center(u) { return [u.offsetLeft + u.offsetWidth / 2, u.offsetTop + u.offsetHeight / 2, u.offsetWidth]; }
    function num(who, txt, cls, sub) { var c = center(U[who]), d = el('<div class="num ' + (cls || '') + '">' + txt + (sub ? '<span class="t">' + sub + '</span>' : '') + '</div>'); ar.appendChild(d); d.style.left = Math.max(10, Math.min(ar.clientWidth - d.offsetWidth - 6, c[0] - d.offsetWidth / 2)) + 'px'; d.style.top = (cls === 'dg' && (ar.clientHeight < 320 || c[1] - c[2] * 0.95 < 76) ? ar.clientHeight * 0.62 : Math.max(76, c[1] - c[2] * (cls === 'dg' ? 0.95 : 0.35))) + 'px'; T.anim(d, [{ transform: 'translateY(16px) scale(.6)' }, { transform: 'translateY(-14px) scale(1.1)', offset: 0.35 }, { transform: 'translateY(-18px) scale(1)' }], 750).then(function () { d.remove(); }); }
    function shake(who, big) { var d = big ? 5 : 3; pose(U[who], 'hit'); T.anim(U[who], [0, -d, d, -d, d, 0].map(function (v) { return { transform: 'translateX(' + v + '%)' }; }), 280).then(function () { if (!B.over && U[who].dataset.out !== '1') pose(U[who], 'idle'); }); }
    function slash(who, big) { var c = center(U[who]), z = c[2] * (big ? 1.15 : 0.85), d = el('<svg class="slash" viewBox="0 0 100 100"><path d="M8 82Q46 60 92 10Q66 70 8 82z" fill="#fff" stroke="#ffd22e" stroke-width="3"/></svg>'); d.style.cssText = 'left:' + (c[0] - z / 2) + 'px;top:' + (c[1] - z / 2) + 'px;width:' + z + 'px;height:' + z + 'px'; ar.appendChild(d); T.anim(d, [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1)', offset: 0.4 }, { opacity: 0, transform: 'scale(1.15)' }], 260, { keep: true }).then(function () { d.remove(); }); }
    async function moveName(t) { var d = el('<div class="mv">' + t + '</div>'); ar.appendChild(d); await T.wait(330); T.wait(260).then(function () { d.remove(); }); }
    async function lunge(u, dx, ms) { await T.anim(u, [{ transform: 'none' }, { transform: 'translateX(' + (-Math.sign(dx) * Math.min(Math.abs(dx) * 0.12, 18)) + 'px)', offset: 0.3 }, { transform: 'translateX(' + dx + 'px)' }], ms, { fill: 'forwards', easing: 'ease-in' }); }
    function home(u, dx) { u.getAnimations && u.getAnimations().forEach(function (a) { if (a.effect && a.effect.getTiming().fill === 'forwards') a.cancel(); }); T.anim(u, [{ transform: 'translateX(' + dx + 'px)' }, { transform: 'none' }], 200); }
    function gy(u) { return u.offsetTop + u.offsetHeight * 0.96; }
    function magic(from, t, lv) { var u = U[from], m = FA.mouth || ART.monster.mouth, b = center(U.enemy); return Fx.play(ar, { type: t, lv: lv, a: [u.offsetLeft + u.offsetWidth * (FA.flip ? 1 - m[0] : m[0]), u.offsetTop + u.offsetHeight * m[1]], b: b, gy: gy(U.enemy) }); }   // 仲間のわざ：口から出る
    function burst(who, big) { Fx.hit(ar, { type: type, lv: big ? 3 : 1, b: center(U[who]), gy: gy(U[who]) }); }   // 敵のこうげき：敵の色に合ったしるし
    function foeDown() { var u = U.enemy; T.wait(120).then(function () { Sound.play('put'); }); u.dataset.out = '1'; u.classList.remove('idle'); u.classList.add('out'); pose(u, 'out'); return T.wait(480); }   // 負けた敵：目がバッテンになって たおれる
    var shld = null;
    function shieldUp() { if (shld) return; var w = ar.clientWidth, h = ar.clientHeight, z = Math.min(h * 0.56, w * 0.32); U.friend.style.marginLeft = -w * 0.09 + 'px'; shld = el('<div class="shield" style="width:' + z + 'px;height:' + z * 1.16 + 'px;left:' + (w * 0.52 - z / 2) + 'px;top:' + (h * 0.82 - z * 1.16) + 'px">' + Pixel.SHIELD + '</div>'); ar.appendChild(shld); Sound.play('guard'); return T.anim(shld, [{ transform: 'translateY(40%) scale(.5)' }, { transform: 'translateY(-6%) scale(1.08)', offset: 0.7 }, { transform: 'none' }], 260); }
    function shieldDown() { if (shld) { var d = shld; shld = null; U.friend.style.marginLeft = ''; T.anim(d, [{ opacity: 1 }, { opacity: 0 }], 200, { keep: true }).then(function () { d.remove(); }); } }
    function rate(a, b) { return GameRules.typeRate(R, a, b); }

    // ---- 合体 ---- 絵の動き（ART.fuse）。女の子は、つながるまで いまの服の絵を下に敷く。絵が読めないときは 仲間の色の光を まとう。合体中は U.hero と U.friend が同じ1人を指す
    function frame(i, n) { var F = ART.fuse; i.style.backgroundPosition = n % F.cols / (F.cols - 1) * 100 + '% ' + Math.floor(n / F.cols) / (F.rows - 1) * 100 + '%'; }
    async function reel(i, n, at, from) { for (var k = T.still ? n - 1 : from || 0; k < n; k++) { frame(i, k); if (at) at(k); await T.wait(1000 / ART.fuse.fps); } if (T.still && at) for (k = 0; k < n - 1; k++) at(k); }
    async function gattai() {
      busy = true; say.style.display = 'none'; cmd.innerHTML = '<div class="hd"><span class="grow">' + esc(C.nameOf(s, s.friend)) + 'と がったい！</span></div>'; Sound.play('charge'); gauge();
      if (FP) await load(FP); var ok = FP && FP.every(function (u) { return shots[u + '#'].naturalWidth; }), F = ART.fuse; moveName('がったい！');
      if (ok) {
        await Promise.all([HU, FU].map(function (u) { return T.anim(u, [{ filter: 'brightness(1)' }, { filter: 'brightness(9)' }], 380); })); if (me !== scene) return;   // 光に つつまれてから、ブロックに分かれる
        var z = 175, bx = 'width:' + z + '%;height:' + z + '%;left:' + (50 - (1 - AT[0]) * z) + '%;top:' + (96 - AT[1] * z) + '%;background-size:' + F.cols * 100 + '% ' + F.rows * 100 + '%';
        FZ = el('<div class="u fz">' + (girl ? '<i class="on base"></i>' : '') + FP.slice(0, 2).map(function (u, i) { return '<i class="rl' + (i ? '' : ' on') + '" style="background-image:url(' + u + ');' + bx + '"></i>'; }).join('') + '</div>'); ar.appendChild(FZ); HU.classList.add('gone2'); FU.classList.add('gone2'); place();
        var g = F.girl, base = $('.base', FZ), gw = 300 / 360 * g.size * z, gh = 320 / 360 * g.size * z; if (base) base.style.cssText = 'transform:none;width:' + gw + '%;height:' + gh + '%;background-image:url(' + FP[2] + ');background-size:400% 200%;top:' + (96 - (AT[1] - g.foot) * z - gh * Dress.BODY_AT[1]) + '%';
        T.anim(FZ, [{ filter: 'brightness(9)' }, { filter: 'brightness(1)' }], 420);   // 光ったまま、分かれる所（F.from）から始める
        await reel($('.rl', FZ), F.n[0], function (k) { if (base) { var t = Math.min(1, Math.max(0, (k - g.move[0]) / (g.move[1] - g.move[0]))), x = g.x0 + (g.x1 - g.x0) * t * t * (3 - 2 * t); base.style.left = 50 - (x - AT[0]) * z - gw * Dress.BODY_AT[0] + '%'; base.classList.toggle('on', k <= g.until); } if (k === 12 || k === 18) Sound.play('put'); if (k === 26) Sound.play('win'); }, F.from[s.friend]);
      } else {
        pose(HU, 'joy'); var a = center(HU), b = center(FU); await T.anim(FU, [{ transform: 'none', filter: 'brightness(1)' }, { transform: 'translate(' + (a[0] - b[0]) + 'px,-10%) scale(.2)', filter: 'brightness(5)' }], 700, { easing: 'ease-in', keep: true }); if (me !== scene) return;
        FU.classList.add('gone2'); FZ = HU; HU.classList.add('aura', 't-' + ftype); Sound.play('win'); await T.anim(HU, [{ transform: 'none' }, { transform: 'scale(1.18)' }, { transform: 'none' }], 500); pose(HU, 'idle');
      }
      if (me !== scene) return; U.hero = U.friend = FZ; gauge();
    }
    async function ungattai() {
      if (!FZ) return; var z = FZ; FZ = null; U.hero = HU; U.friend = FU; HU.classList.remove('gone2', 'aura'); FU.classList.remove('gone2'); if (z !== HU) z.remove(); pose(HU, 'idle'); pose(FU, 'idle'); gauge();
      await T.anim(FU, [{ transform: 'translateX(-60%) scale(.5)', filter: 'brightness(4)' }, { transform: 'none', filter: 'brightness(1)' }], 260);
    }
    // ひっさつわざ。e＝['hero','fuse',ダメージの合計,回数]
    async function finisher(e) {
      var mv = GameRules.find(R.fuse.list, s.friend).move, F = ART.fuse, at = FZ === HU ? null : F.at[s.friend], n = e[3], left = e[2], c = center(U.hero), f = center(U.enemy), up = rate(ftype, type) > 1; await moveName(mv.name);
      function hit(i) { var d = i === n - 1 ? left : Math.round(e[2] / n); left -= d; if (i) $$('.num', ar).forEach(function (x) { x.remove(); }); Sound.play('big'); shake('enemy', true); num('enemy', d, up ? 'up' : '', up ? 'ばつぐん！' : ''); foeHp = Math.max(B.lamp && B.lamp.ok < B.lamp.need ? 1 : 0, foeHp - d); $('.bar i', P.enemy).style.width = Math.max(0, foeHp / B.enemy.s.hp * 100) + '%'; }
      if (at) {
        var a = $$('.rl', FZ), z = 1.75 * c[2], foe = F.foe[s.friend] || F.foe._, dx = f[0] - (AT[0] - foe) * z - c[0], k = 0;
        await T.anim(FZ, [{ transform: 'none' }, { transform: 'translate(' + dx / 2 + 'px,-22%)' }, { transform: 'translateX(' + dx + 'px)' }], 300, { fill: 'forwards' }); frame(a[1], 0); a[0].classList.remove('on'); a[1].classList.add('on');
        await reel(a[1], F.n[1], function (x) { if (at.indexOf(x) >= 0 && k < n) hit(k++); }); if (me !== scene) return; a[1].classList.remove('on'); a[0].classList.add('on'); home(FZ, dx);
      } else for (var i = 0; i < n; i++) { pose(U.hero, 'attack'); await Fx.play(ar, { type: ftype, lv: 3, a: [c[0], c[1]], b: f, gy: gy(U.enemy) }); hit(i); await T.wait(260); pose(U.hero, 'idle'); }
      if (mv.shield) { num('hero', 'まもり', 'heal', 'かべが できた！'); await T.wait(400); } if (mv.slow) { num('enemy', boss ? 'よろり' : 'ぐうぐう', 'dn', boss ? 'よわく なった！' : 'つぎは おやすみ'); await T.wait(400); }
      await T.wait(260);
    }

    async function party(ev, X) {            // 主人公と仲間の動き。X＝その手が終わったときの状態
      for (var i = 0; i < ev.length; i++) {
        var e = ev[i], who = e[0]; if (who === 'enemy' || me !== scene) continue;
        if (e[1] === 'fuse') { await finisher(e); continue; }
        var m = GameRules.find(R.moves, e[1]), u = U[who]; pose(u, 'attack');
        if (!m.pow) {                          // げんき・まもり・ねむりなど、ダメージの ない技
          await moveName(m.name); Sound.play(m.shield ? 'guard' : m.up ? 'charge' : 'heal');
          if (m.heal) ['hero', 'friend'].forEach(function (k) { if (B[k].hp > 0) { num(k, '＋', 'heal', 'げんき'); B2hp(k, m.heal); } }); else if (m.shield) ['hero', 'friend'].forEach(function (k) { if (B[k].hp > 0) num(k, 'まもり', 'heal', 'いたくない！'); }); else if (m.up) num(who, 'パワー', 'up', 'つぎが つよい！'); else if (m.skip) num('enemy', e[2] === 'skip' ? 'ぐうぐう' : 'きかない', e[2] === 'skip' ? 'dn' : '', e[2] === 'skip' ? 'ねむった！' : 'ボスは ねない'); else if (m.revive) { var dn = ['hero', 'friend'].filter(function (k) { return U[k].dataset.out === '1'; })[0] || who; num(dn, '＋', 'heal', 'おきた！'); if (U[dn].dataset.out === '1') { U[dn].dataset.out = ''; U[dn].classList.remove('out'); U[dn].classList.add('idle'); pose(U[dn], 'idle'); } $('.bar i', P[dn]).style.width = m.revive * 100 + '%'; }
          await T.wait(450); pose(u, 'idle'); continue;
        }
        if (m.cost) await moveName(m.name);
        var c = center(u), f = center(U.enemy), dx = f[0] - c[0] - f[2] * 0.42, big = m.cost >= 3;
        if (m.type) { await T.anim(u, [{ transform: 'none' }, { transform: 'translateX(12%)' }, { transform: 'none' }], 160); await magic(who, m.type, m.cost >= 5 ? 3 : m.cost ? 2 : 1); }
        else if (m.kind === 'magic') await magic(who, 'ka', m.cost >= 5 ? 3 : 2);
        else { await lunge(u, dx, 260); slash('enemy', big); for (var z = 1; z < m.cost - 1; z++) { await T.wait(110); slash('enemy', z % 2); Sound.play('hit'); } }
        var rt = rate(m.type, type); Sound.play(m.cost ? 'big' : 'hit'); shake('enemy', m.cost); num('enemy', e[2], rt > 1 ? 'up' : rt < 1 ? 'dn' : '', rt > 1 ? 'ばつぐん！' : rt < 1 ? 'いまいち' : ''); foeHp = Math.max(B.lamp && B.lamp.ok < B.lamp.need ? 1 : 0, foeHp - e[2]); $('.bar i', P.enemy).style.width = Math.max(0, foeHp / B.enemy.s.hp * 100) + '%';
        await T.wait(170); if (!m.type && m.kind !== 'magic') home(u, dx); await T.wait(170); pose(u, 'idle');
      }
    }
    function B2hp(k, h) { var u = B[k], v = Math.min(u.s.hp, u.hp + Math.round(u.s.hp * h)); $('.bar i', P[k]).style.width = v / u.s.hp * 100 + '%'; }
    function timing() {                      // よける：わが かさなったら おす
      return new Promise(function (ok) {
        say.style.display = 'none'; var q = C.dodgeTime(s, B), len = q[0] + Math.random() * (q[1] - q[0]), w = q[2], t0 = T.now, o = el('<div class="tim"><b>まるが かさなったら おす！</b><div class="rg"><i></i><u></u></div></div>'), u = $('u', o), end = false; ar.appendChild(o); cmd.innerHTML = '<div class="hd"><span class="grow">よく みてね…</span></div>';
        function hot() { return Math.abs(T.now - t0 - len) <= w; }
        function fin(j) { if (end) return; end = true; T.onFrame = null; cmd.removeEventListener('pointerdown', tap); document.removeEventListener('keydown', key); o.remove(); ok(j); }
        function tap(e) { if (T.paused || (e.target.closest && e.target.closest('#ps'))) return; e.preventDefault(); if ((T.now - t0) / len < 0.5) return; fin(hot()); }   // まるが大きいうちの連打は数えない
        function key(e) { if (e.key === ' ' || e.key === 'Enter') tap(e); }
        T.onFrame = function () { if (me !== scene) return fin(false); var p = (T.now - t0) / len; u.style.transform = 'scale(' + Math.max(0.55, 2.6 - 1.6 * p) + ')'; var h = hot(); if (h !== o.classList.contains('hot')) { o.classList.toggle('hot', h); $('i', o).textContent = h ? 'おす' : ''; if (h) { $('b', o).textContent = 'いまだ！'; Sound.play('get'); } } if (T.now - t0 > len + w) fin(false); };
        o.addEventListener('pointerdown', tap); cmd.addEventListener('pointerdown', tap); document.addEventListener('keydown', key);
      });
    }
    function defend() {                      // 攻撃のたびに、よけるか うけるかを えらぶ
      return new Promise(function (ok) {
        T.speed(1); if (B.next !== 'big') { say.style.display = ''; say.className = 'say'; say.textContent = 'こうげき するぞ！'; }
        cmd.innerHTML = '<div class="hd"><span class="grow">くるぞ！ どうする？</span></div><div class="g4 g2"><button data-g="dodge"><span class="in1"><span class="ic">' + Pixel.DODGE + '</span><span>よける</span></span><small>せいこうで いたくない</small></button><button data-g="guard"><span class="in1"><span class="ic">' + Pixel.SHIELD + '</span><span>うける</span></span><small>いたいのが はんぶん</small></button></div>';
        on('[data-g]', function (b) { $$('button', cmd).forEach(function (x) { x.disabled = true; }); ok(b.dataset.g); }, cmd);
      });
    }
    function leave() { if (!B.over) C.keepHp(s, B); C.unfuse(s, B); quiet = 0; ro.disconnect(); field(); return 'left'; }
    async function foeTurn(ev, act) {
      var hits = ev.filter(function (e) { return e[0] === 'enemy'; }); if (!hits.length) return; var u = U.enemy;
      if (hits[0][1] === 'sleep') { say.style.display = ''; say.className = 'say'; say.textContent = 'ぐうぐう…'; await T.wait(500); return; }
      if (hits[0][1] === 'charge') { Sound.play('charge'); say.style.display = ''; say.className = 'say chg'; say.textContent = 'ググググ…'; await T.anim(u, [{ transform: 'none', filter: 'brightness(1)' }, { transform: 'scale(1.12)', filter: 'brightness(1.5)' }, { transform: 'scale(1.04)', filter: 'brightness(1.2)' }], 620); return; }
      var big = hits[0][1] === 'big', tg = hits.length > 1 ? 'friend' : hits[0][3], c = center(u), f = center(U[tg]), dx = f[0] - c[0] + c[2] * 0.4; pose(u, 'attack'); say.style.display = 'none';
      if (big) { await T.anim(u, [{ transform: 'none' }, { transform: 'scale(1.18)' }], 200); }
      await lunge(u, dx, big ? 300 : 260);
      hits.forEach(function (h) {
        var k = h[3], d = h[2];
        if (act.def === 'dodge' && d === 0) { Sound.play('dodge'); num(k, 'よけた！', 'dg'); pose(U[k], 'dodge') || pose(U[k], 'joy'); T.anim(U[k], [{ transform: 'none' }, { transform: 'translate(3%,-34%) rotate(-14deg)', offset: 0.3 }, { transform: 'translate(3%,-34%) rotate(-14deg)', offset: 0.6 }, { transform: 'none' }], 760).then(function () { if (!B.over) pose(U[k], 'idle'); }); }
        else { if (act.def === 'guard') { Sound.play('guard'); if (k === 'hero') T.wait(420).then(function () { if (!B.over && U.hero.dataset.out !== '1') pose(U.hero, 'idle'); }); if (shld) T.anim(shld, [{ transform: 'none' }, { transform: 'translateX(-9%) rotate(-3deg)' }, { transform: 'none' }], 240); num(k, d, 'dn', 'ガード！'); } else { Sound.play(big ? 'big' : 'hit'); num(k, d, k === 'friend' && rate(type, C.mon(s.friend).type) > 1 ? 'up' : '', act.def === 'dodge' ? 'おしい！' : k === 'friend' && rate(type, C.mon(s.friend).type) > 1 ? 'ばつぐん！' : ''); slash(k, big); burst(k, big); shake(k, big); } }
      });
      if (big && act.def !== 'dodge') T.anim(ar, [0, -5, 5, -4, 3, 0].map(function (v) { return { transform: 'translate(' + v + 'px,' + (-v / 2) + 'px)' }; }), 300);
      bars(B); await T.wait(260); home(u, dx); pose(u, 'idle'); await T.wait(act.def === 'dodge' ? 540 : 240);
      if (FZ && (B.hero.hp <= 0 || B.friend.hp <= 0)) await ungattai();
      ['hero', 'friend'].forEach(function (k) { if (B[k].hp <= 0 && U[k].dataset.out !== '1') { U[k].dataset.out = '1'; U[k].classList.add('out'); U[k].classList.remove('idle'); pose(U[k], 'out'); num(k, 'ヘトヘト', 'dn'); } });
    }
    // 手をえらぶ
    function kira(n) { var o = ''; for (var i = 0; i < R.kira.max; i++) o += '<span class="' + (i < n ? 'on' : '') + '">' + Pixel.KIRA + '</span>'; return '<span class="kira" aria-label="キラ ' + n + '">' + o + '</span>'; }
    function choose(who, ki, first) {
      return new Promise(function (ok) {
        var list = C.movesOf(s, who).map(function (m) { var c = m.cost || 0; return { id: m.id, n: m.name, br: m.br, ic: m.type ? blk(m.type) : '', d: eff(m), rt: m.type && m.pow ? rate(m.type, type) : 1, c: c, off: c > ki }; }), fb = null;
        if (who === 'hero' && B.fuse && !B.fuse.used && B.fuse.left > 0 && B.friend.hp > 0) { var fm = B.fuse.move; if (list.length > 4) list.shift(); list.unshift({ id: 'fuse', n: fm.name, br: fm.br, ic: blk(ftype), d: 'ひっさつわざ！', rt: Math.max(1, rate(ftype, type)), c: 0, hot: true }); }   // 合体中に1回だけ
        if (who === 'hero' && fusing && C.canFuse(s, B)) { fb = el('<button class="fub">がったい！</button>'); ar.appendChild(fb); fb.addEventListener('click', function () { Sound.unlock(); Sound.play('get'); $$('button', cmd).forEach(function (x) { x.disabled = true; }); fin('gattai'); }); }
        function fin(v) { if (fb) fb.remove(); ok(v); }
        cmd.innerHTML = '<div class="hd"><span class="grow">' + (who === 'hero' ? esc(s.hero.name) : esc(C.nameOf(s, s.friend))) + 'は どうする？</span>' + (first && !boss ? '<button data-x>にげる</button>' : '') + kira(ki) + '</div><div class="g4' + (list.length > 4 ? ' m5' : list.length === 3 ? ' m3' : '') + '">' + list.map(function (m) { return '<button data-m="' + m.id + '"' + (m.off ? ' disabled' : '') + (m.hot ? ' class="hot"' : '') + '>' + (m.rt > 1 ? '<i class="rt up">ばつぐん！</i>' : m.rt < 1 ? '<i class="rt dn">いまいち</i>' : '') + '<span class="in1">' + m.ic + '<span' + (m.n.length > 7 && m.n.indexOf('ノ') < 0 ? ' class="ln"' : '') + '>' + (m.br ? m.n.slice(0, m.br) + '<wbr>' + m.n.slice(m.br) : m.n.replace(/ノ(?=.{3})/, 'ノ<wbr>')) + '</span></span><small>' + (m.c ? Pixel.KIRA + '×' + m.c + ' ' : '') + (m.d || (m.c ? power(GameRules.find(R.moves, m.id)) : 'キラ ＋1')) + '</small></button>'; }).join('') + '</div>';
        T.speed(1); on('[data-m]', function (b) { $$('button', cmd).forEach(function (x) { x.disabled = true; }); fin(b.dataset.m); }, cmd); on('[data-x]', function () { $$('button', cmd).forEach(function (x) { x.disabled = true; }); fin('run'); }, cmd);
      });
    }
    ar.addEventListener('click', function (e) { if (busy && !e.target.closest('button') && !$('.tim', ar)) T.speed(3); });
    cmd.addEventListener('click', function (e) { if (busy && !e.target.closest('button') && !$('.tim', ar)) T.speed(3); });   // ボタンを押した指では早送りしない
    on('#ps', async function () { if (T.paused) return; T.pause(true); Bgm.hush(true); var r = await ask('とまって いるよ' + (C.mon(s.friend).type && type ? wheel(C.mon(s.friend).type, type) + '<div class="sub">やじるしの さきに つよいよ</div>' : ''), ['つづける', 'もどる']); Bgm.hush(!!$('.qz,.qs', cmd)); if (me !== scene) return; T.pause(false); if (r === 1) leave(); });

    names(); bars(B); say.style.display = 'none'; cmd.innerHTML = '<div class="hd"><span class="grow">' + esc(C.nameOf(s, id)) + 'が あらわれた！</span></div>' + (foes.length > 1 ? '<div class="sub" style="color:#d9cff2">' + (idx + 1) + 'ひきめ ／ ' + foes.length + 'ひき</div>' : '');
    if (boss) { var bi = el('<div class="tim" style="background:rgba(30,16,60,.82)"><img src="' + MA.intro + '" alt="" style="width:min(80%,60vh)"><b>ボス ' + esc(C.nameOf(s, id)) + '</b></div>'); ar.appendChild(bi); Sound.play('charge'); await T.anim($('img', bi), [{ transform: 'scale(.7)' }, { transform: 'scale(1)' }], 1500); bi.remove(); }
    else { Sound.play('get'); await T.anim(U.enemy, [{ transform: 'translateX(60%)' }, { transform: 'none' }], 420); await T.wait(300); }
    await once('quiz', A.story.quiz); if (me !== scene) return 'left'; if (!await solve()) return 'left'; Bgm.play(boss ? 'boss' : 'battle');
    async function solve() {                 // 手番ごとの もんだい。ボスでは、1回目で合うと ランプが つく
      var L = B.lamp, more = L && L.asked < L.max, first = !B.ask;
      await quizBox(cmd, { step: C.askStep(s, B), easy: !boss, head: L && L.ok >= L.need ? 'ランプが ぜんぶ ついた！' : more ? 'ランプを つけよう！ ' + (L.asked + 1) + '／' + L.max : 'もんだいを といて こうげき！', done: function (r) {
        var ok0 = L && L.ok, e = C.quizDone(s, B, n, r, wild, today()), gz = gauge(), lit = L && B.lamp.ok > ok0; save(); if (L) { lamps(); if (lit) { var v = $$('.lmp svg', P.enemy)[B.lamp.ok - 1]; T.anim(v, [{ transform: 'scale(1)' }, { transform: 'scale(2.2)' }, { transform: 'scale(1)' }], 500); } }
        return { exp: e, say: lit ? 'ランプが ついた！' + (B.lamp.ok >= B.lamp.need ? ' ボスが よわった！' : '') : 'こうげき できるよ！', pic: first ? kira(B.kira) : '', ms: first ? 900 : 600 };
      } }); return me === scene;
    }
    var foeHp = B.enemy.hp;
    while (!B.over) {
      if (me !== scene) return 'left'; saying(); shieldDown(); if (B.hero.hp > 0) pose(U.hero, 'idle'); busy = false; if (B.ask <= B.turn && !await solve()) return 'left'; var act = { just: false }, ki = B.kira;
      if (B.hero.hp > 0) { if (fusing && C.canFuse(s, B)) { await once('fuse', A.story.fuse); if (me !== scene) return 'left'; } act.hero = await choose('hero', B.kira, true); if (act.hero === 'gattai') { if (C.fuse(s, B)) { save(); await gattai(); if (me !== scene) return 'left'; saying(); busy = false; } act.hero = await choose('hero', B.kira, true); } if (act.hero === 'run') return leave(); ki = C.kiraAfter(B, act.hero); } else act.hero = 'tap';
      if (me !== scene) return 'left';
      if (B.friend.hp > 0 && !s.opt.auto && s.clear && !s.seen.type && C.mon(s.friend).type && type) {   // はじめの1回だけ、いろの じゃんけんを 絵で見せる
        s.seen.type = 1; save(); await ask('いろの じゃんけん' + wheel(C.mon(s.friend).type, type) + '<div class="sub">やじるしの さきに つよいよ。<br>つよい いろだと ばつぐん！</div>', ['わかった']); if (me !== scene) return 'left';
      }
      if (B.friend.hp > 0) act.friend = s.opt.auto ? C.autoFriend(s, B, ki) : await choose('friend', ki, B.hero.hp <= 0); else act.friend = 'tap'; if (act.friend === 'run') return leave();
      if (me !== scene) return 'left'; busy = true; if (B.next !== 'big') say.style.display = 'none'; cmd.innerHTML = '<div class="hd"><span class="grow">いけー！</span>' + kira(ki) + '</div><div class="sub" style="color:#d9cff2">がめんを さわると はやく なるよ</div>';
      var seed = C.nextSeed(s), n0 = B.log.length, pre = C.step(C.copy(B), act, seed); foeHp = B.enemy.hp;
      await party(pre.log[n0], pre); if (me !== scene) return 'left';
      if (pre.over !== 'win' && B.next !== 'charge' && !pre.log[n0].some(function (e) { return e[1] === 'sleep'; })) {
        await once('def', A.story.def); act.def = await defend(); if (me !== scene) return 'left';
        if (act.def === 'dodge') act.just = await timing(); else { cmd.innerHTML = ''; if (B.hero.hp > 0) pose(U.hero, 'guard'); await shieldUp(); } if (me !== scene) return 'left';
      }
      C.step(B, act, seed); bars(B); await foeTurn(B.log[n0], act); if (me !== scene) return 'left'; if (FZ && (B.over || !B.fuse || B.fuse.left <= 0)) { await ungattai(); if (me !== scene) return 'left'; }
    }
    C.keepHp(s, B); quiet = 0; busy = false; ro.disconnect(); say.style.display = 'none'; shieldDown(); T.speed(1);
    if (B.over === 'win') {
      var g = C.win(s, n, id, wild, B); if (B.lamp) { s.boss[id] = { ok: B.lamp.ok, n: B.lamp.asked, win: 1 }; log('boss', id); } if (!wild) { if (idx + 1 < foes.length) s.run[n] = { i: idx + 1, foes: foes }; else C.clearNode(s, n); } save();
      Bgm.play(null); await foeDown(); if (me !== scene) return 'left'; Sound.play('win'); T.wait(420).then(function () { if (me === scene) Bgm.play('win'); }); var dn = HA.dance && B.hero.hp > 0 && !T.still && img(HA.dance).naturalWidth; if (dn) { var DB = ART.girl.dance.body, di = el(dancer()), z = DB[2] * 100; di.style.cssText = 'width:' + z + '%;height:' + z + '%;left:' + (50 - DB[0] * z) + '%;top:' + (HA.body[1] * 100 - DB[1] * z) + '%'; $('.in', U.hero).appendChild(di); U.hero.classList.remove('idle'); U.hero.classList.add('dan'); dance(di, HA.dance); }
      ['hero', 'friend'].forEach(function (k) { if (B[k].hp > 0 && !(dn && k === 'hero')) { pose(U[k], 'joy'); T.anim(U[k], [{ transform: 'none' }, { transform: 'translateY(-14%)' }, { transform: 'none' }, { transform: 'translateY(-14%)' }, { transform: 'none' }], 700); } });
      await T.wait(750); if (me !== scene) return 'left';
      cmd.innerHTML = '<div class="hd"><span class="grow">' + esc(C.nameOf(s, id)) + 'に かった！</span></div><div class="row c" style="flex:1;font-size:22px;gap:20px"><span class="cnt">' + blk(g.type) + ' ＋' + g.mat + '</span><span class="cnt">' + coins('＋' + g.coin) + '</span>' + (g.pot ? '<span class="cnt">' + pots('＋1') + '</span>' : '') + '<button class="go" id="nx">' + (idx + 1 < foes.length ? 'つぎへ' : 'やったー！') + '</button></div>';
      await new Promise(function (ok) { on('#nx', ok, cmd); }); await grew(g.lv0); return 'win';
    }
    var dim = B.lamp && B.lamp.ok < B.lamp.need && (B.hero.hp > 0 || B.friend.hp > 0); if (B.lamp) s.boss[id] = { ok: B.lamp.ok, n: B.lamp.asked }; var lost = C.lose(s, n, wild, B); if (wild) log('wild', null, id); else log('lose', n, id); C.heal(s); s.pos = restPos(); Bgm.play(null); Sound.play('lose'); cmd.innerHTML = '<div class="hd"><span class="grow">' + (dim ? 'ランプが たりなかった…' : 'やられちゃった…') + '</span></div>'; await save(); await T.wait(1100); if (me !== scene) return 'left';
    await talk([dim ? ['ランプが ' + B.lamp.ok + 'こ ついたよ。', 'ぜんぶで ' + B.lamp.need + 'こ いるんだ。'] : ['やられちゃった…', 'やすんで げんきに なろう。']].concat(lost ? [['コインを ' + lost + 'まい', 'おとしちゃった。']] : [], wild || B.lamp ? [] : [['つぎは すこし', 'らくに なるよ。']])); if (me !== scene) return 'left'; await grew(B.lv0); if (B.lamp && await ask('とっくんを する？<br>つぎの ボスが すこし<br>らくに なるよ。', ['する', 'また あとで']) === 0) { train(); return 'lose'; } field(); toast('げんきに なった！'); return 'lose';
  }

  // もんだいの箱（戦いと とっくん）。考える間は音楽を小さくする。まちがえたら、こたえを絵で見てから もういちど
  // o = { step: 段, x: 前にまちがえた もんだい（無ければ新しく作る）, easy: 「やさしく する」を出す, head: 上の文, ok: 合ったときに足す絵, slow: 合ったあとの間 }
  function quizBox(cmd, o) {
    return new Promise(function (ok) {
      C.settle(s); var rnd = Math.random, lv = o.step, x, r = { step: o.step, right: true, eased: false, fast: false }, t0 = T.active, one = t0;
      function put(l) {
        T.speed(1); one = T.active; cmd.innerHTML = '<div class="hd"><span class="grow">' + (r.right ? o.head : 'もういちど やってみよう') + '</span>' + (o.easy && lv > 1 && r.right && !r.eased ? '<button data-e>やさしく する</button>' : '') + '</div><div class="qz">' + x.q + '</div><div class="g4 g3">' + l.map(function (c) { return '<button data-q="' + c + '">' + c + '</button>'; }).join('') + '</div>';
        on('[data-e]', function () { lv--; r.eased = true; make(); $('.hd .grow', cmd).textContent = 'やさしい もんだいに したよ'; }, cmd);
        on('[data-q]', async function (b) {
          $$('button', cmd).forEach(function (y) { y.disabled = true; });
          if (b.dataset.q === x.a) { r.sec = Math.min(180, T.active - t0); r.k = x.k; b.classList.add('hot'); Sound.play('get'); var up = o.done(r); $('.hd', cmd).innerHTML = '<span class="grow">' + (r.right ? '' : 'できたね！ ') + up.say + '</span>'; $('.qz', cmd).innerHTML = 'せいかい！ <small class="xp">けいけん ＋' + up.exp + '</small> ' + (up.pic || ''); await T.wait(up.ms); return ok(r); }
          if (r.right && T.active - one < 2) r.fast = true; r.right = false; r.sec = Math.min(180, T.active - t0); r.k = x.k; C.pend(s, r, today()); save();
          cmd.innerHTML = '<div class="hd"><span class="grow">いっしょに かぞえよう</span></div><div class="qs">' + see(x.see) + '<div>' + (x.see.t === 'mul' ? x.see.n[0] + 'が ' + x.see.n[1] + 'こ<br>' : '') + 'こたえは <b>' + x.a + '</b></div></div><div class="row c rt"><button class="go" data-n>もういちど</button></div>'; on('[data-n]', function () { put(Quiz.shuffle(x.c, rnd)); }, cmd);
        }, cmd);
      }
      function make() { x = Quiz.make(lv, rnd); put(x.c); }
      Bgm.hush(true); if (o.x) { x = o.x; put(x.c); } else make();
    }).then(function (r) { Bgm.hush(false); return r; });
  }
  function see(v) {                        // 5こ×2れつ＝10の かたまりで見せる。かけざんは、同じ数の かたまりを ならべる
    var a = v.n[0], b = v.n[1], all = v.t === 'mul' ? a * b : a + b, size = v.t === 'mul' ? a : 10, o = '', i;
    for (i = 0; i < all; i++) o += (i % size ? '' : (i ? '</span>' : '') + '<span class="tf">') + '<i class="' + (v.t === 'mul' ? (Math.floor(i / size) % 2 ? 'b' : '') : i < a ? '' : v.t === 'sub' ? 'x' : 'b') + '"></i>';
    return '<div class="dt' + (all > 20 ? ' sm' : '') + '" style="--n:' + Math.min(5, size) + '">' + o + '</span></div>';
  }

  // ---- たまご・しんか ----
  // ためてある知らせ（s.news）を順に見せ、待っている たまごが あれば えらんでもらう。画面が変わったら false
  async function tellAll(me) {
    var was = s.friend + C.stage(s, s.friend); while (s.news && s.news.length) { var x = s.news.shift(); save(); await ({ egg: found, hatch: hatch, grow: grow })[x.k](x.id); if (x.k === 'grow' && x.id === s.friend) was = ''; if (me !== scene) return false; hud(); }
    var l = C.T.eggChoice(s.hero, s.friends); if (!l.length) { if (was === s.friend + C.stage(s, s.friend)) return true; field(); return false; }   // 連れている子の絵が変わったら、歩く画面を かき直す
    var i = await ask((l.length > 1 ? 'どっちの たまごを<br>あたためる？' : 'この たまごを<br>あたためよう！'), l.map(function (e) { return '<img src="' + eggPic(e.type, 0) + '" alt=""><span>' + blk(e.type) + ' ' + R.types[e.type] + '</span>'; }), 'nw egs');
    C.T.eggWarm(s.hero, l[i].id); Sound.play('get'); save(); if (me !== scene) return false; if (was !== s.friend + C.stage(s, s.friend)) { field(); return false; } hud(); return true;
  }
  function found() { Sound.play('get'); var l = C.T.eggChoice(s.hero, s.friends); return talk(A.story.egg, eggPic(l.length ? l[0].type : 'hi', 0)); }
  // 絵の動きが おわってから ボタンを出す
  function stage(html, txt, btns, play) {
    var p = ask('<div class="stg2">' + html + '</div><div class="stx">' + txt + '</div>', btns, 'nw'), o = $$('.ov', document.body).pop(); o.classList.add('wt2');
    play(o).then(function () { o.classList.remove('wt2'); }); return p;
  }
  async function hatch(id) {
    var t = C.mon(id).type, at = ART.egg.at, z = at[2] * 100; await load([4, 5, 6].map(function (n) { return eggPic(t, n); }).concat(kidPic(id, C.stage(s, id), 'idle')));
    var i = await stage('<img class="e0" src="' + eggPic(t, 4) + '" alt=""><span class="e1"><img src="' + eggPic(t, 5) + '" alt=""><img class="by fl" src="' + kidPic(id, C.stage(s, id), 'idle') + '" alt="" style="width:' + z + '%;height:' + z + '%;left:' + (at[0] * 100 - z / 2) + '%;top:' + (at[1] * 100 - z * 0.953) + '%"><img src="' + eggPic(t, 6) + '" alt=""></span>',
      '<b>' + esc(C.nameOf(s, id)) + 'が うまれた！</b><br>' + blk(t) + ' ' + R.types[t] + 'の なかまだよ。', ['いっしょに いく', 'あとで'], async function (o) {
        var e = $('.e0', o); for (var n = 0; n < 3; n++) { Sound.play('dig'); await T.anim(e, [0, -9, 9, -6, 0].map(function (v) { return { transform: 'rotate(' + v + 'deg)' }; }), 330); await T.wait(160); }
        $('.stg2', o).classList.add('op'); Sound.play('friend'); await T.anim($('.by', o), [{ transform: 'scaleX(-1) translateY(30%)' }, { transform: 'scaleX(-1) translateY(-12%)', offset: 0.6 }, { transform: 'scaleX(-1)' }], 600);
      });
    if (i === 0) { s.friend = id; save(); }
  }
  async function grow(id) {
    var st = C.stage(s, id), a0 = kidPic(id, Math.max(1, st - 1), 'idle'), a1 = kidPic(id, st, 'idle'); await load([a0, a1]);
    await stage('<img class="g0 fl" src="' + a0 + '" alt=""><img class="g1 fl" src="' + a1 + '" alt="">', '<b>' + esc(C.nameOf(s, id)) + 'が しんかした！</b><br>' + (C.fuseKid(s, id) ? 'ゲージが たまると<br>「がったい」できるよ！' : 'つよく なったよ。<br>もう 1かい しんかするよ！'), ['やったー！'], async function (o) {
      var a = $('.g0', o), b = $('.g1', o); Sound.play('charge'); await T.anim(a, [{ filter: 'brightness(1)', transform: 'scaleX(-1)' }, { filter: 'brightness(4)', transform: 'scaleX(-1) scale(.9)' }, { filter: 'brightness(9)', transform: 'scaleX(-1) scale(1.12)' }], 1100, { keep: true });
      $('.stg2', o).classList.add('op'); Sound.play('friend'); await T.anim(b, [{ filter: 'brightness(9)', transform: 'scaleX(-1) scale(1.12)' }, { filter: 'brightness(1)', transform: 'scaleX(-1)' }], 700, { keep: true });
    });
  }
  // ---- レベル・わざ・とっくん ----
  var LAMP = '<svg viewBox="0 0 20 24"><path d="M7 4a3 3 0 0 1 6 0" fill="none" stroke="#5b3a1d" stroke-width="2"/><path class="gl" d="M4 7h12v13H4z" stroke="#4a2f16" stroke-width="1.500"/><path d="M3 5h14v3H3zM3 19h14v3H3z" fill="#8a5a2c"/></svg>';
  function eff(m) { return m.heal ? 'げんきに なる' : m.shield ? 'まもりの かべ' : m.up ? 'つぎが つよい' : m.skip ? 'あいてが ねむる' : m.revive ? 'なかまを おこす' : ''; }
  function power(m) { return 'つよさ ' + (m.pow <= 10 ? 1 : m.pow < 25 ? 2 : m.pow < 35 ? 3 : m.pow < 50 ? 4 : m.pow < 70 ? 5 : 6); }
  function doorText() { var d = C.door(s); return d.open ? 'ボスに あおう' : s.hero.lv < d.cap - 1 ? 'レベル' + d.cap + 'を めざそう' : d.why === 'tomorrow' ? 'あした また 3もん' : d.why === 'more' ? '1かいで あたり ' + d.hit + '／8' : 'レベル' + d.cap + 'まで あと ' + (d.cap - s.hero.lv); }
  // 戦いや とっくんのあと：上がったレベルと おぼえた技を知らせる
  async function grew(lv0) {
    var l = C.learned(s, lv0); if (s.hero.lv <= lv0) return; Sound.play('win');
    var i = await ask('<b>レベル ' + s.hero.lv + 'に なった！</b>' + (l.length ? '<br>あたらしい わざを おぼえた！<div class="lrn">' + l.map(function (m) { return '<div>' + (m.type ? blk(m.type) + ' ' : '') + m.name + ' <small>' + (eff(m) || power(m)) + '　' + (C.kin(s, 'hero').indexOf(m.who) >= 0 ? esc(s.hero.name) : esc(C.nameOf(s, s.friend))) + '</small></div>'; }).join('') + '</div>' : ''), l.length ? ['やったー！', 'わざを えらぶ'] : ['やったー！']); if (i === 1) return new Promise(function (ok) { moves('hero', ok); });
  }
  // もっていく わざを えらぶ（4つまで）。きほんの技は いつも使える
  function moves(who, back, od) {
    var l = C.known(s, who), set = C.setOf(s, who).map(function (m) { return m.id; }), l0 = l, auto = !s.set[C.setKey(s, who)], bs = C.basic(s, who);
    od = od || set; l = l0.filter(function (m) { return od.indexOf(m.id) >= 0; }).concat(l0.filter(function (m) { return od.indexOf(m.id) < 0; }));   // ひらいた ときに もっている わざを 上に（おすたびに ならびが かわらないように od で おぼえる）
    show('<div class="top"><div class="me" style="font-size:22px">わざを えらぶ</div><button id="bk">もどる</button></div><div class="scr"><div class="in2"><div class="tabs">' + [['hero', esc(s.hero.name)], ['friend', esc(C.nameOf(s, s.friend))]].map(function (x) { return '<button data-w="' + x[0] + '" class="' + (x[0] === who ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div><div class="row mvh"><span class="grow">もっていく わざ <b>' + set.length + '</b>／' + R.slots + '</span><button id="au"' + (auto ? ' style="background:#ffd84d"' : '') + '>おまかせ</button></div><div class="mvl"><div class="panel mvb"><div>' + (bs.type ? blk(bs.type) + ' ' : '') + bs.name + '</div><div class="sub">いつも つかえるよ。キラ ＋1</div></div>'
      + l.map(function (m) { var o = set.indexOf(m.id) >= 0; return '<button data-m="' + m.id + '" class="panel mvb' + (o ? ' on' : '') + '" aria-pressed="' + o + '"><div>' + (m.type ? blk(m.type) + ' ' : '') + m.name + '</div><div class="sub">' + (eff(m) || power(m)) + '　' + Pixel.KIRA + '×' + m.cost + '</div></button>'; }).join('') + '</div></div></div>');
    on('#bk', function () { save(); back(); }); on('[data-w]', function (b) { moves(b.dataset.w, back); }); on('#au', function () { C.pickMoves(s, who, null); save(); keep(function () { moves(who, back); }); });
    on('[data-m]', function (b) { var i = set.indexOf(b.dataset.m); if (i >= 0) { if (set.length < 2) return T.anim(b, [0, -5, 5, 0].map(function (v) { return { transform: 'translateX(' + v + 'px)' }; }), 200); set.splice(i, 1); } else if (set.length >= R.slots) return ask('もてるのは ' + R.slots + 'つまで。<br>どれかを はずしてね。', ['わかった']); else set.push(b.dataset.m); Sound.play('tap'); C.pickMoves(s, who, set); save(); keep(function () { moves(who, back, od); }); });
  }
  // とっくん：まちがえた もんだいを5つ。おわると、つぎの ボスの げんきが 少しへる
  async function train() {
    var lv0 = s.hero.lv, n = R.boss.train.n, l = s.hero.miss.slice(-n).reverse(), a = ART.people.sensei, me = show('<div class="top"><div class="me" style="font-size:22px">とっくん</div><button id="bk">やめる</button></div><div class="dojo" style="background-image:url(' + Pixel.field() + ')"><img src="' + a.idle + '" alt=""><div class="plate dj"></div></div><div class="cmd"></div>'), cmd = $('.cmd');
    on('#bk', function () { field(); }); Bgm.play('town');
    for (var i = 0; i < n; i++) {
      $('.dj').textContent = (i + 1) + 'もんめ ／ ' + n + 'もん'; var p = l[i] && l[i].split('|'), st = p ? +p[0] : C.T.top(s.hero), x = p && Quiz.again(st, p[1], Math.random);
      await quizBox(cmd, { step: st, x: x, head: p ? 'まえに まちがえた もんだい' : 'あたらしい もんだい', done: function (r) { var e = C.quizDone(s, null, 0, r, true, today()); save(); return { exp: e, say: 'その ちょうし！', ms: 700 }; } }); if (me !== scene) return;
    }
    C.T.trained(s.hero); log('train'); await save(); $('.dojo img').src = a.joy; Sound.play('win'); if (me !== scene) return;
    await ask('とっくん おわり！' + (C.door(s).end ? '' : '<br>つぎの ボスが すこし<br>らくに なったよ。'), ['やったー！']); if (me !== scene) return; await grew(lv0); field();
  }

  // ---- ほる ----
  function dig(n) {
    var D = s.dig[n] || (s.dig[n] = { w: C.wall(s), hp: null, got: [] }), w = D.w, got = D.got, hp = D.hp || (D.hp = w.map(function () { return 2; })), left = C.digMax - got.length;   // とちゅうで もどっても つづきから ほれる
    show('<div class="scr"><div class="in2"><div class="row"><h2 class="grow">ブロックを ほろう！</h2><button id="bk">もどる</button></div><div class="row" style="margin-top:8px"><span class="grow" id="lf"></span><span id="gt" style="min-height:32px"></span></div><div class="wall">' + w.map(function (t, i) { return '<button data-i="' + i + '" aria-label="' + R.types[t] + '" style="background-image:url(' + Pixel.tile(t) + ')"></button>'; }).join('') + '</div><div class="panel c" style="text-align:center" id="hint"></div></div></div>');
    var pool = C.homeList(s).sort(function (a, b) { return C.homeNeed(a.id) - C.homeNeed(b.id); });
    function want() { var b = Object.assign({}, s.bag), i, k; got.forEach(function (t) { b[t]++; }); for (i = 0; i < pool.length; i++) { k = C.homeNeed(pool[i].id) - b[pool[i].type]; if (k > 0) return [pool[i], k]; b[pool[i].type] -= C.homeNeed(pool[i].id); } return null; }   // つぎに おうちを たてられそうな こ
    function put() { $('#lf').textContent = 'あと ' + left + 'こ ほれるよ'; $('#gt').innerHTML = got.map(blk).join(' '); var x = want(), m = x && x[0]; if (!m) { $('#hint').textContent = 'すきな いろを ほろう。'; return; } $('#hint').innerHTML = esc(C.nameOf(s, m.id)) + 'の おうち<br>' + blk(m.type) + ' あと ' + x[1] + 'こ'; } put();
    $$('[data-i]').forEach(function (b) { var h = hp[+b.dataset.i]; if (h === 1) b.classList.add('cr'); if (h <= 0) { b.classList.add('gone'); b.disabled = true; } });
    $$('[data-i]').forEach(function (b) { b.addEventListener('pointerdown', function () {
      var i = +b.dataset.i; if (!left || hp[i] <= 0) return; Sound.unlock(); hp[i]--; Sound.play('dig'); T.anim(b, [{ transform: 'scale(1)' }, { transform: 'scale(.86)' }, { transform: 'scale(1)' }], 130);
      if (hp[i] > 0) { b.classList.add('cr'); save(); return; } b.classList.remove('cr'); b.classList.add('gone'); b.disabled = true; got.push(w[i]); left--; Sound.play('get'); put();
      if (left) save(); else { got.forEach(function (t) { s.bag[t]++; }); $('#bk').disabled = true; C.clearNode(s, n); save(); ask('ブロックを 6こ ゲット！<br>' + got.map(blk).join(' '), ['やったー！']).then(function () { done(n); }); }
    }); });
    on('#bk', function () { field(); });
  }

  // ---- しま（おうち・なかま・つくる） ----
  function island(n) {
    var bl = C.homeList(s).sort(function (a, b) { return C.homeNeed(a.id) - C.homeNeed(b.id); });
    show('<div class="top"><div class="me" style="font-size:22px">' + (n != null ? 'おうちを たてよう' : 'きみの しま') + '</div><button id="mv">わざ</button><button id="ks">きせかえ</button><button id="bk">もどる</button>' + '</div><div class="scr"><div class="in2"><div style="background:#234f68;border-radius:12px;padding:8px;margin-bottom:14px">' + bags() + '</div>'
      + (bl.length ? '<h2>おうちが ほしい こ</h2><div class="cards">' + bl.map(function (m) { var k = C.homeNeed(m.id), h = s.bag[m.type]; return '<div class="card"><img src="' + monArt(m.id).wild + '" alt=""><div>' + esc(C.nameOf(s, m.id)) + '</div><div>' + blk(m.type) + ' ' + Math.min(h, k) + ' ／ ' + k + '</div><button data-b="' + m.id + '"' + (C.canBuild(s, m.id) ? ' style="background:#ffd84d"' : ' disabled') + '>' + (C.canBuild(s, m.id) ? 'たてる！' : 'あと ' + (k - h) + 'こ') + '</button></div>'; }).join('') + '</div>' : '')
      + '<h2 style="margin-top:20px">いまの そうび</h2><div class="cards">' + ['w', 'a'].map(function (k) { var it = GameRules.find(R.items, s.hero[k]); return '<div class="card"><img src="' + ART.item[k].replace('{id}', it.id) + '" alt=""><div>' + it.name + '</div><div class="sub">' + (k === 'a' ? 'まもり' : 'こうげき') + ' ＋' + it.v + '</div></div>'; }).join('') + '</div><p class="sub" style="color:inherit">あたらしい そうびは、まちの おみせで かえるよ。</p>'
      + '<h2 style="margin-top:20px">なかま</h2><div class="cards">' + s.friends.map(function (f) { var a = friendArt(f), h = s.homes[f]; return '<div class="card' + (f === s.friend ? ' on' : '') + '">' + (h ? '<canvas data-h="' + f + '"></canvas>' : '') + '<img src="' + a.idle + '" alt=""' + (a.flip ? ' class="fl"' : '') + '><div>' + blk(C.mon(f).type) + ' ' + esc(C.nameOf(s, f)) + '</div>' + (C.isKid(f) ? '<div class="sub">' + (C.fuseKid(s, f) ? 'がったい できる！' : C.toEvolve(s, f) ? 'しんかまで あと ' + C.toEvolve(s, f) + 'もん' : 'べつのひに とくと しんか！') + '</div>' : '') + '<button data-f="' + f + '"' + (f === s.friend ? ' disabled' : '') + '>' + (f === s.friend ? 'いっしょに いるよ' : 'いっしょに いく') + '</button><button data-r="' + f + '">なまえを かえる</button></div>'; }).join('') + '</div></div></div>' + (n != null && n >= s.clear ? '<div class="ft"><button class="go" id="fin">つぎへ すすむ</button></div>' : ''));
    $$('canvas[data-h]').forEach(function (c) { Pixel.home(c, s.homes[c.dataset.h], C.mon(c.dataset.h).type, true); });
    on('#bk', function () { field(); }); on('#mv', function () { moves('hero', function () { island(n); }); }); on('#ks', async function () { await kise(); island(n); }); on('#fin', async function () { if (bl.some(function (m) { return C.canBuild(s, m.id); }) && await ask('おうちを たてられるよ。<br>たてないで すすむ？', ['たてる', 'すすむ']) === 0) return; done(n); });
    on('[data-b]', function (b) { build(b.dataset.b, n); });
    on('[data-f]', function (b) { s.friend = b.dataset.f; save(); keep(function () { island(n); }); }); on('[data-r]', async function (b) { var f = b.dataset.r; await rename(f); keep(function () { island(n); }); });
  }
  // ---- おみせ（コインで かう） ----
  function shop() {
    var p = A.people.mise, a = ART.people.mise;
    show('<div class="top"><div class="me" style="font-size:22px">おみせ</div><span class="cnt mn">' + coins(s.coin) + '</span><button id="bk">もどる</button></div><div class="scr"><div class="in2">' + (a ? '<div class="row" style="margin-bottom:12px"><img src="' + a.idle + '" alt="" style="width:110px"><div class="panel grow">なにを かう？</div></div>' : '')
      + '<div class="cards">' + ['w', 'a'].map(function (k) { var it = C.nextItem(s, k), now = GameRules.find(R.items, s.hero[k]); if (!it) return '<div class="card"><img src="' + ART.item[k].replace('{id}', now.id) + '" alt="">' + now.name + '<br>さいきょう！</div>'; var lk = s.hero.lv < it.lv, no = s.coin < it.coin; return '<div class="card"><img src="' + ART.item[k].replace('{id}', it.id) + '" alt=""><div>' + it.name + '</div><div class="sub">' + (k === 'a' ? 'まもり' : 'こうげき') + ' ＋' + (it.v - now.v) + '</div><div class="cnt">' + coins(it.coin) + '</div><button data-c="' + it.id + '"' + (lk || no ? ' disabled' : ' style="background:#ffd84d"') + '>' + (lk ? 'レベル' + it.lv + 'から' : no ? 'あと ' + (it.coin - s.coin) + 'まい' : 'かう') + '</button></div>'; }).join('')
      + '<div class="card"><img src="' + ART.item.pot + '" alt=""><div>くすり</div><div class="sub">げんきが はんぶん もどる</div><div class="cnt">' + coins(R.heal.price) + '</div><button id="bp"' + (s.pot >= R.heal.max || s.coin < R.heal.price ? ' disabled' : ' style="background:#ffd84d"') + '>' + (s.pot >= R.heal.max ? 'もう いっぱい' : s.coin < R.heal.price ? 'あと ' + (R.heal.price - s.coin) + 'まい' : 'かう') + '</button><div class="sub">もっている かず ' + s.pot + '</div></div></div></div></div>');
    on('#bk', function () { field(); }); on('#bp', function () { if (C.buyPot(s)) { Sound.play('get'); log('buy', 'h1'); save(); keep(shop); } });
    on('[data-c]', async function (b) { var it = GameRules.find(R.items, b.dataset.c); if (await ask(it.name + 'を かう？<br>' + coins(it.coin), ['かう', 'やめる'])) return; if (C.buy(s, it)) { Sound.play('win'); log('buy', it.id); await save(); await dressUp(); shop(); } });
  }
  function keep(f) { var y = $('.scr').scrollTop; f(); $('.scr').scrollTop = y; }
  async function rename(id) { var b = C.mon(id).name, v = await naming('なまえを つけてね', C.nameOf(s, id), b); if (v === b) delete s.names[id]; else s.names[id] = v; return save(); }
  // つくりかたを えらぶ。はじめは おてほんを まねる（せっけいず）を すすめる
  async function build(id, n) { await once('home', A.story.home, monArt(id).wild); var w = await ask('どうやって つくる？', ['せっけいずを まねる', 'じぶんで かんがえる']); building(id, n, w ? null : draft(C.homeNeed(id))); }
  function draft(need) { var k = C.planKind(s, need); return Plan.make(GameRules.rng(C.nextSeed(s)), k.n, k.kind); }
  // だいくさんの しごと（せっけいずの れんしゅう。材料は いらない）
  async function job() { var d = s.plan.days[today()], left = R.plan.perDay - (d ? d.job : 0); if (await ask('せっけいずの しごとを する？' + '<br>' + (left > 0 ? 'コインは きょう あと ' + left + 'かい' : 'きょうの コインは おしまい'), ['する', 'また あとで'])) return; building(null, null, draft()); }
  // plan＝せっけいず（無ければ じゆう）。id が無いときは だいくさんの しごと
  function building(id, n, plan) {
    var view = !!plan && plan.kind === 'view', need = id ? C.homeNeed(id) : plan.n, t = id ? C.mon(id).type : C.TYPES[s.plan.all % C.TYPES.length], fix = plan ? plan.fix : [], cells = fix.slice(), a = id ? monArt(id) : { wild: ART.people.daiku.idle, joy: ART.people.daiku.joy }, tries = 0, hint2 = false, wrong = null, erase = false, turned = false, V0 = { a: 0, tilt: 0, lift: 60, fix: fix, mark: view }, SA = 0, up = false, full = null;
    show('<div class="top"><div class="me" style="font-size:19px">' + (id ? esc(C.nameOf(s, id)) + 'の おうち' : 'せっけいずの しごと') + '</div><button id="bk">やめる</button></div><div class="scr"><div class="in2 bl' + (plan ? ' pl' : '') + (view ? ' v' : '') + '"><div class="pw"><canvas class="plot"></canvas><img class="hm" src="' + a.wild + '" alt="">' + (plan ? '<div class="smp' + (view ? ' v3' : plan.kind === 'turn' ? ' tw' : '') + '"><canvas></canvas>' + (plan.kind === 'view' ? '' : '<b>みほん' + (plan.kind === 'turn' ? '<br>むきが ちがうよ' : '') + '</b>') + '</div>' : '<div class="wish"></div>') + '<i class="ptr">▼</i><button id="tn">' + Pixel.TURN + 'まわす</button><button id="tp"></button></div><div class="sd"><div class="slots"></div><p id="lf"></p><div class="row"><button class="go" id="ok">できた！</button><button id="un">1つ もどす</button><button id="er">けす</button>' + (plan ? '<button id="hi">' + (view ? 'ヒント' : 'みほんを まわす') + '</button>' : '<button id="sm">おまかせ</button>') + '</div></div></div></div>');
    var cv = $('.plot');
    function put() {                             // のこりは 空のわくで見せる。ぜんぶ うまったら なかまが よろこび、できた！が はずむ
      $('#tp').textContent = up ? 'ななめから' : 'うえから'; Object.assign(V0, Pixel.room(cv, $('.smp'), $('#tn'), $('#tp'), view)); Pixel.home(cv, cells, t, false, V0); var k = need - cells.length, h = ''; for (var i = 0; i < need; i++) h += i < fix.length ? '<span class="blk gry"></span>' : i < cells.length ? blk(t) : '<span class="blk no"></span>'; $('.slots').innerHTML = h;
      $('#lf').textContent = wrong || (erase ? 'けす ブロックを さわってね。' : k ? (view ? '3つの えと おなじに つんでね。' : (plan ? 'みほんを まねてね。あと ' : 'すきな かたちで いいよ。あと ') + k + 'こ') : plan ? '「できた！」を おしてね。' : 'おうちが できたよ！'); $('#lf').classList.toggle('ng', !!wrong); $('#un').disabled = $('#er').disabled = cells.length <= fix.length; if ($('#er').disabled) erase = false; $('#er').classList.toggle('on', erase); cv.classList.toggle('del', erase); $('.ptr').style.display = plan || cells.length || up ? 'none' : ''; $('.ptr').style.setProperty('--py', Pixel.mid(cv, V0) - 46 + 'px');
      if (full !== !k) { full = !k; $('.bl').classList.toggle('full', full); if (!plan) { $('.hm').src = k ? a.wild : a.joy; $('.wish').textContent = k ? 'おうち ほしいな' : 'やったー！'; if (full) Sound.play('get'); } }
    }
    function sample(ok) { if (!plan) return; var c = $('.smp canvas'); if (plan.kind === 'view' && !hint2) Pixel.plans(c, Plan.views(plan.cells), t, ok); else Pixel.home(c, plan.cells, t, false, { a: SA, hi: Math.max.apply(null, plan.cells.map(function (c) { return c[2] + 1; })) }); }
    put(); sample(); if (plan) once('plan_' + plan.kind, A.story['plan_' + plan.kind], a.wild);
    var me = scene, ro = new ResizeObserver(function () { if (me !== scene) return ro.disconnect(); put(); sample(); }); ro.observe(cv);
    function nudge(q) { T.anim($(q), [0, -6, 6, -4, 0].map(function (v) { return { transform: 'translateX(' + v + 'px)' }; }), 260); }
    function place(e) { if (!erase && cells.length >= need) return nudge('#ok'); var r = cv.getBoundingClientRect(), p = Pixel.pickCol(cv, cells, e.clientX - r.left - cv.clientLeft, e.clientY - r.top - cv.clientTop, V0); if (!p) return; var z = cells.filter(function (c) { return c[0] === p[0] && c[1] === p[1]; }).length; if (erase) { for (var i = cells.length - 1; i >= fix.length; i--) if (cells[i][0] === p[0] && cells[i][1] === p[1] && cells[i][2] === z - 1) { cells.splice(i, 1); wrong = null; erase = false; Sound.play('tap'); return put(); } return nudge('.plot'); }
      if (z >= Pixel.MAXZ) return nudge('.plot'); wrong = null; Sound.unlock(); Sound.play('put'); cells.push([p[0], p[1], z]); put(); if (z === 1 && !turned) { turned = true; hint(); } }
    var drag = null; cv.addEventListener('pointerdown', function (e) { if (drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, a: V0.a, mv: false }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
    cv.addEventListener('pointermove', function (e) { if (!drag || e.pointerId !== drag.id) return; var d = e.clientX - drag.x; if (!drag.mv && Math.hypot(d, e.clientY - drag.y) < 12) return; if (!drag.mv) { drag.mv = true; turned = true; goal = aim = null; drag.x = e.clientX; d = 0; } V0.a = drag.a - d / cv.clientWidth * Math.PI; draw(); });
    cv.addEventListener('pointerup', function (e) { if (!drag || e.pointerId !== drag.id) return; var m = drag.mv; drag = null; if (m) put(); else place(e); }); cv.addEventListener('pointercancel', function () { drag = null; });
    function hint() { [0, 500].forEach(function (d) { T.wait(d).then(function () { if (me === scene) T.anim($('#tn'), [{ transform: 'none' }, { transform: 'translateY(-12px) scale(1.12)' }, { transform: 'none' }], 420); }); }); }   // はじめて2段つんだら「まわす」を はずませて知らせる
    // まわす：ちょんと押すと 90度だけ、押しつづけると はなすまで、ゆっくり回る。絵を指でなぞっても回る。うえから も、なめらかに かたむける
    var Q = Math.PI / 2, held = false, goal = null, aim = null, tick = 0, down = 0;
    function draw() { Pixel.home(cv, cells, t, false, V0); }
    function spin() { if (tick) return; var last = 0; tick = requestAnimationFrame(function go(ms) {
      tick = 0; if (me !== scene) return; var dt = last ? Math.min(0.05, (ms - last) / 1000) : 0.016, w = (up ? 1 : 0) - V0.tilt; last = ms;
      if (held || goal !== null) { V0.a += dt * 1.5; if (!held && V0.a >= goal) { V0.a = goal; goal = null; } }
      if (w) V0.tilt = Math.abs(w) < dt * 2.2 ? (up ? 1 : 0) : V0.tilt + (w > 0 ? 1 : -1) * dt * 2.2;
      if (aim) { V0.a = aim.a + (aim.b - aim.a) * (up ? V0.tilt : 1 - V0.tilt); if (V0.tilt === (up ? 1 : 0)) aim = null; }
      if (held || goal !== null || V0.tilt !== (up ? 1 : 0)) { draw(); tick = requestAnimationFrame(go); } else put();
    }); }
    function quarter() { var o = view && up ? Q / 2 : 0; aim = null; goal = (Math.floor(((goal === null ? V0.a : goal) + o + 0.02) / Q) + 1) * Q - o; spin(); }   // 図の「うえ」と向きを合わせるため、うえからのときは 45度ずらす
    var tn = $('#tn'); tn.addEventListener('pointerdown', function (e) { turned = true; held = true; aim = null; down = Date.now(); try { tn.setPointerCapture(e.pointerId); } catch (x) {} spin(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) { tn.addEventListener(k, function () { if (!held) return; held = false; if (Date.now() - down < 280) quarter(); }); });
    tn.addEventListener('contextmenu', function (e) { e.preventDefault(); }); on('#tn', function (b, e) { if (!e.detail) { turned = true; quarter(); } }); on('#tp', function () { up = !up; if (view) { goal = null; aim = { a: V0.a, b: up ? Math.round((V0.a + Q / 2) / (4 * Q)) * 4 * Q - Q / 2 : Math.round((V0.a + Q / 2) / Q) * Q }; } put(); spin(); });
    on('#un', function () { if (cells.length > fix.length) cells.splice(cells.length - 1, 1); wrong = null; put(); }); on('#er', function () { erase = !erase; put(); }); on('#sm', function () { cells = C.sample(need); erase = false; put(); }); on('#bk', function () { if (id) island(n); else field(); });
    // ヒント：みほんが ゆっくり ひとまわりする。うえ・まえ・よこの えのときは、りったいの みほんに かわる
    on('#hi', function () { if (SA) return; hint2 = true; $('.smp').classList.remove('v3'); $('.bl').classList.remove('v'); put(); sample(); $('#hi').disabled = true; var last = 0; requestAnimationFrame(function go(ms) { if (me !== scene) return; SA += last ? Math.min(0.05, (ms - last) / 1000) * 1.2 : 0.01; last = ms; if (SA >= Math.PI * 2) { SA = 0; $('#hi').disabled = false; return sample(); } sample(); requestAnimationFrame(go); }); });
    async function judge() {                     // せっけいずと くらべる。答えは見せず、ちがう数だけ知らせる
      tries++; var c = Plan.check(plan, cells); if (!c.miss) return true; Sound.play('guard'); wrong = plan.kind === 'view' ? 'あかい わくの えと ちがうよ。' : 'あと ' + c.miss + 'こ、ばしょが ちがうよ。'; put(); if (plan.kind === 'view' && !hint2) sample(c.ok); nudge('.smp');
      if (id && tries % 3 === 0 && await ask('むずかしい？', ['もういちど', 'じぶんで かんがえる']) === 1) { C.planMiss(s); save(); building(id, n, null); } return false;
    }
    on('#ok', async function () {
      if (cells.length < need) return nudge('.slots'); if (plan && !await judge()) return; if (id && !C.build(s, id, cells)) return;
      var gain = plan ? C.planDone(s, tries, hint2, today(), !id) : 0, was = plan && '<div class="same">せっけいずと おなじ！' + (gain ? ' ' + coins('＋' + gain) : '') + '</div>'; log(id ? 'home' : 'job', id || plan.kind); await save();
      if (!id) { put(); Sound.play('win'); $('.hm').src = a.joy; T.anim(cv, [{ transform: 'none' }, { transform: 'scale(1.04)' }, { transform: 'none' }], 500); var again = await ask(was, ['もう 1つ', 'おしまい']); if (again) return field(); return building(null, null, draft()); }
      show('<div class="scr title px" style="background-image:url(' + Pixel.field() + ')"><h1 style="font-size:clamp(30px,7vw,60px)">' + esc(C.nameOf(s, id)) + 'が<br>なかまに なった！</h1>' + (was || '') + '<div class="cast" style="image-rendering:auto"><canvas class="hs"></canvas><img src="' + a.joy + '" alt="" class="fl" style="width:44%"></div><div class="row c"><button class="go" id="tg">いっしょに いく</button><button id="nm">なまえを つける</button><button id="lt">しまへ</button></div></div>');
      Pixel.home($('canvas'), cells, t, true); Sound.play('friend'); T.anim($('.cast img'), [0, -12, 0, -12, 0].map(function (v) { return { transform: 'translateY(' + v + '%) scaleX(-1)' }; }), 1100);
      on('#tg', function () { s.friend = id; save(); island(n); }); on('#lt', function () { island(n); }); on('#nm', async function () { await rename(id); $('h1').innerHTML = esc(C.nameOf(s, id)) + 'が<br>なかまに なった！'; });
    });
  }

  // ---- きせかえ（男の子・女の子、服、髪）。first＝はじめて遊ぶとき ----
  function kise(first) {
    return new Promise(function (ok) {
      var h = s.hero, dan = !T.still, was = null;
      show('<div class="top"><div class="me" style="font-size:22px">' + (first ? 'どっちで あそぶ？' : 'きせかえ') + '</div>' + (first ? '' : '<button id="bk">もどる</button>') + '</div><div class="kise"><div class="stg" style="background-image:url(' + Pixel.field() + ')"><div class="big"></div><button id="dn"></button></div><div class="scr"><div class="who2">' + [['boy', 'おとこのこ'], ['girl', 'おんなのこ']].map(function (x) { return '<button data-w="' + x[0] + '"><i style="background-image:url(' + (x[0] === 'boy' ? boyArt().idle : girlPic('stand')) + ')"></i>' + x[1] + '</button>'; }).join('') + '</div><div id="kb"></div></div></div>' + (first ? '<div class="ft"><button class="go" id="kok">これで いく</button></div>' : ''));
      var big = $('.big'), kb = $('#kb'), me = scene, now = '';
      function btns(k, L) { return L.map(function (x) { var t = Object.assign({}, h); t[k] = x.id; return '<button data-k="' + k + '" data-v="' + x.id + '" class="' + (h[k] === x.id ? 'on' : '') + '"><i style="background-image:url(' + girlPic('stand', t) + ')"></i>' + x.n + '</button>'; }).join(''); }
      function fig() {                           // 大きな姿。おどりの絵が届くまでは、立っている絵を出しておく
        var g = isGirl(), u = g ? girlPic('stand') : boyArt().joy, d = g && dan; now = u + d; $('#dn').style.display = g && !T.still ? '' : 'none'; $('#dn').textContent = dan ? 'とまる' : 'おどる';
        big.innerHTML = '<img src="' + u + '" alt="">'; if (d) { var my = now, q = girlPic('dance'); if (was && was !== q) { delete shots[was]; delete shots[was + '#']; } was = q; load([q]).then(function () { if (me !== scene || my !== now || !img(q).naturalWidth) return; big.innerHTML = dancer(); dance($('.dnc', big), q); }); }
      }
      function put() {
        $$('[data-w]').forEach(function (b) { b.classList.toggle('on', b.dataset.w === h.kind); }); fig();
        kb.innerHTML = isGirl() ? '<h2>ふく</h2><div class="ks">' + btns('wear', Dress.OUTFITS) + '</div><h2>かみがた</h2><div class="ks hr">' + btns('hair', Dress.HAIRS) + '</div>' : '<div class="panel c">レベルが あがると<br>すがたが かわるよ。</div>';
        on('[data-k]', function (b) { h[b.dataset.k] = b.dataset.v; save(); put(); }, kb);
      }
      async function out() { if (me !== scene) return; $$('.top button,.ft button').forEach(function (b) { b.disabled = true; }); await save(); await dressUp(); ok(); }
      on('[data-w]', function (b) { h.kind = b.dataset.w; save(); put(); }); on('#dn', function () { dan = !dan; fig(); }); on('#bk', out); on('#kok', out); put();
    });
  }

  // ---- ずかん（モンスター・わざ） ----
  var dexQ = '', LENS = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/></svg>';
  function dexPic(d) {                           // 会っていない子は影だけ。絵がまだ無い子は「？」
    if (!d.art) return '<i class="q">？</i>'; var a = d.pet ? { smile: ART.starters[d.id].joy } : monArt(d.id);
    return '<i class="pw2"><img loading="lazy" class="' + (d.st ? '' : 'hid') + (d.pet ? ' pet' : '') + '" src="' + (d.st === 1 ? a.wild : a.smile) + '" alt=""></i>';
  }
  // 1ぴきずつの ページ。まえ・つぎで めくれる（さがしているときは、見つかった子の中で）
  function page(id) {
    var l = C.dexFind(C.dex(s, DEX), dexQ), i = l.findIndex(function (d) { return d.id === id; }), d = l[i], nm = d.st && d.name !== d.m.name, T1 = R.types;
    var info = !d.st ? '<p>' + (d.egg ? 'たまごから うまれるよ。<br>もんだいを とくと みつかるよ。' : !d.art ? 'どんな すがたかな？<br>おたのしみに！' : d.here ? 'まだ あって いないよ。<br>この しまを あるいて さがそう。' : 'この しまには いないよ。<br>どこに いるのかな？') + '</p>'
      : '<div class="tg"><span>' + blk(d.m.type) + ' ' + T1[d.m.type] + '</span><span>' + R.roles[d.m.role].name + 'が とくい</span>' + (d.m.tier === 'B' ? '<span>ボス</span>' : '') + '</div><p>' + d.txt.join('<br>') + '</p><div class="sub">' + (nm ? 'もとの なまえ： ' + d.m.name + '<br>' : '') + (d.st === 2 ? blk(d.weak) + ' ' + T1[d.weak] + 'に よわいよ<br>' : 'かつと よわい いろが わかるよ<br>') + (d.win ? 'かった かず： ' + d.win + 'かい' : '') + (s.friends.indexOf(d.id) >= 0 ? (d.win ? '・' : '') + 'なかまだよ' : '') + '</div>';
    var o = el('<div class="ov mid"><div class="panel dxp"><div class="pic">' + dexPic(d) + '</div><div class="tx"><small>No.' + d.no + '</small><h2>' + (d.st ? esc(d.name) : '？？？') + '</h2>' + info + (d.st === 2 ? '<button data-g="nm">なまえを かえる</button>' : '') + '</div><div class="row c nv"><button data-g="-1"' + (i ? '' : ' disabled') + '>まえ</button><button data-g="x" class="go">とじる</button><button data-g="1"' + (i < l.length - 1 ? '' : ' disabled') + '>つぎ</button></div></div></div>');
    document.body.appendChild(o); on('[data-g]', async function (b) { var g = b.dataset.g; o.remove(); if (g === 'x') return; if (g !== 'nm') return page(l[i + +g].id); await rename(id); dexQ = ''; keep(function () { dic('mon'); }); page(id); }, o);
  }
  function dic(tab) {
    var body;
    if (tab === 'mon') {
      var all = C.dex(s, DEX), l = C.dexFind(all, dexQ), near = all.filter(function (d) { return d.here; }), got = function (a) { return a.filter(function (d) { return d.st; }).length; };
      body = '<div class="dxh"><div>みつけた <b>' + got(all) + '</b>／' + all.length + '<span>この しまは <b>' + got(near) + '</b>／' + near.length + '</span></div><button id="dq">' + LENS + (dexQ ? esc(dexQ) : 'なまえで さがす') + '</button>' + (dexQ ? '<button id="dz">けす</button>' : '') + '</div>'
        + (l.length ? '<div class="dex">' + l.map(function (d) { return '<button data-n="' + d.id + '">' + dexPic(d) + '<small>No.' + d.no + '</small><span' + (d.st && d.name.length > 7 ? ' class="lg"' : '') + '>' + (d.st ? esc(d.name) : '？？？') + '</span></button>'; }).join('') + '</div>' : '<div class="panel" style="text-align:center">みつからなかったよ。<br>あった ことの ある こだけ<br>さがせるよ。</div>');
    }
    else if (tab === 'move') {
      var pow = function (m) { return eff(m) || power(m); }, cost = function (m) { return m.cost ? 'キラを ' + m.cost + 'こ つかう' : 'キラが 1こ たまる'; };
      var one = function (m) { var lk = (m.lv || 1) > s.hero.lv && (s.hero.know || []).indexOf(m.id) < 0; return '<div class="panel"' + (lk ? ' style="opacity:.65"' : '') + '><div>' + (m.type ? blk(m.type) + ' ' : '') + m.name + '</div><div class="sub">' + pow(m) + '<br>' + (lk ? 'レベル' + m.lv + 'で おぼえる' : cost(m)) + '</div></div>'; };
      var ft = C.mon(s.friend).type;
      body = '<div class="row c" style="margin-bottom:10px"><button class="go" id="mv">もっていく わざを えらぶ</button></div><h2>' + esc(s.hero.name) + 'の わざ</h2><div class="mvl">' + R.moves.filter(function (m) { return m.who === 'hero' || m.who === 'all'; }).map(one).join('') + '</div><h2 style="margin-top:16px">' + esc(C.nameOf(s, s.friend)) + 'の わざ</h2><div class="mvl">' + R.moves.filter(function (m) { return m.who === ft || m.who === 'friend'; }).map(one).join('') + '</div><h2 style="margin-top:16px">ほかの なかまの わざ</h2><div class="mvl">' + R.moves.filter(function (m) { return m.type && m.who !== ft; }).map(one).join('') + '</div>';
    } else body = '<div class="panel whp" style="font-size:20px"><h2>いろの じゃんけん</h2>' + wheel(C.mon(s.friend).type) + '<div>' + Object.keys(R.beats).map(function (t) { return '<p style="margin:10px 0">' + blk(t) + ' ' + R.types[t] + ' は ' + blk(R.beats[t]) + ' ' + R.types[R.beats[t]] + 'に つよい</p>'; }).join('') + '</div></div>';
    show('<div class="top"><div class="me" style="font-size:22px">ずかん</div><button id="bk">もどる</button></div><div class="scr"><div class="in2"><div class="tabs">' + [['mon', 'モンスター'], ['move', 'わざ'], ['type', 'つよい いろ']].map(function (x) { return '<button data-t="' + x[0] + '" class="' + (x[0] === tab ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' + body + '</div></div>');
    on('#bk', function () { field(); }); on('#mv', function () { moves('hero', function () { dic('move'); }); }); on('[data-t]', function (b) { dic(b.dataset.t); }); on('[data-n]', function (b) { page(b.dataset.n); }); on('#dz', function () { dexQ = ''; dic('mon'); }); on('#dq', async function () { var v = await naming('さがす なまえを いれてね', dexQ, null, true); if (v !== null) { dexQ = v; dic('mon'); } });
  }

  // ---- せってい ----
  function setting() {
    var MD = Object.keys(R.mode).map(function (k) { return '<button data-md="' + k + '" class="opt" style="' + (s.opt.mode === k ? 'background:#ffd84d' : '') + '">' + R.mode[k].name + '</button>'; }).join('');
    var L = [['slow', 'よける あいず', 'ゆっくり', 'はやい', 'むずかしいでは つかえないよ'], ['auto', 'なかまの わざ', 'おまかせ', 'じぶんで'], ['still', 'えの うごき', 'とめる', 'うごく'], ['bgm', 'おんがく', 'あり', 'なし'], ['sound', 'おと', 'あり', 'なし']];
    show('<div class="top"><div class="me" style="font-size:22px">せってい</div><button id="bk">もどる</button></div><div class="scr"><div class="in2"><div class="panel"><div class="row mdr" style="margin:8px 0"><span class="grow kp">むずかしさ</span>' + MD + '</div>' + L.map(function (x) { return '<div class="row" style="margin:8px 0"><span class="grow kp">' + x[1] + (x[4] ? '<br><span class="sub">' + x[4] + '</span>' : '') + '</span>' + [true, false].map(function (v) { return '<button data-o="' + x[0] + '" data-v="' + (v ? 1 : '') + '"' + (x[0] === 'slow' && s.opt.mode === 'hard' ? ' disabled' : '') + ' class="opt" style="' + (s.opt[x[0]] === v ? 'background:#ffd84d' : '') + '">' + x[v ? 2 : 3] + '</button>'; }).join('') + '</div>'; }).join('') + '</div><div class="row c" style="margin-top:16px">' + (Object.keys(s.opt.pad).length ? '<button id="pd">コントローラーの Aを きめなおす</button>' : '') + '<button id="st">おはなしを みる</button><button id="ad">おうちの ひとへ</button></div><div id="ab"></div></div></div>');
    on('#bk', function () { field(); }); on('[data-md]', function (b) { s.opt.mode = b.dataset.md; save(); setting(); }); on('[data-o]', function (b) { s.opt[b.dataset.o] = !!b.dataset.v; apply(); Sound.unlock(); Bgm.refresh(); save(); setting(); });
    on('#pd', function () { s.opt.pad = {}; apply(); save(); ask('つぎに ボタンを おすと<br>もういちど きくよ。', ['わかった']).then(setting); });
    on('#st', async function () { await intro(); tune(); }); on('#ad', function () { $('#ab').innerHTML = adult(); backup(); on('#rs', async function () { if (await ask('ぜんぶ きえちゃうよ。<br>ほんとうに いい？', ['やめる', 'けして はじめる']) === 1) { try { await GameSave.clear(); } catch (e) { return ask('けせなかったよ。<br>もういちど ためしてね。', ['わかった']); } s = C.newSave(Date.now()); fix(s); await dressUp(); warn(false); apply(); title(); } }); });
  }
  /*ADULT*/
  function study() {
    var q = s.quiz, k = Object.keys(q.days).filter(function (d) { return q.days[d].n; }).sort().slice(-7), pc = function (a, b) { return b ? Math.round(a / b * 100) + '%' : '−'; };
    if (!q.all) return '<p>算数の問題の記録は、まだありません。</p>';
    return '<b>算数の問題（' + esc(s.hero.name) + 'さん）</b><p>レベル' + s.hero.lv + '、いまの段：' + C.T.top(s.hero) + '「' + R.learn.steps[C.T.top(s.hero) - 1] + '」　これまで ' + q.all + '問、1回目で正解 ' + pc(q.ok, q.all) + '、2秒未満で外した ' + pc(q.fast, q.all) + '</p><div class="adw"><table class="ad"><tr><th>日</th><th>問題</th><th>1回目<br>で正解</th><th>1分<br>あたり</th><th>問題の<br>時間</th><th>別の日に<br>また正解</th></tr>' + k.map(function (d) { var o = q.days[d], play = Math.max(o.play, o.sec); return '<tr><td>' + d.slice(5).replace('-', '/') + '</td><td>' + o.n + '</td><td>' + pc(o.ok, o.n) + '</td><td>' + (o.n / Math.max(play, 1) * 60).toFixed(1) + '問</td><td>' + pc(o.sec, play) + '</td><td>' + (o.re ? pc(o.reOk, o.re) + '（' + o.re + '問）' : '−') + '</td></tr>'; }).join('') + '</table></div><p class="sub">問題の時間＝遊んだ時間のうち、問題を考えていた割合<br>別の日にまた正解＝前に出た問題が別の日にまた出て、1回目で合った割合</p>' + steps();
  }
  function steps() {                               // 段ごとの身につき方、ボスの扉、ボスの正答
    var h = s.hero, top = C.T.top(h), M = R.learn.master, d = C.door(s), sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
    return '<b>段ごとの身につき方</b><div class="adw"><table class="ad"><tr><th>段</th><th>最近10問で<br>1回目に正解</th><th>別の日の<br>正解</th><th>ボス</th></tr>' + R.learn.steps.slice(0, top).map(function (n, i) { var x = h.st[i + 1], b = s.boss[R.boss.order[i]]; return '<tr><td style="white-space:normal">' + (i + 1) + ' ' + n + '</td><td>' + (!x || !x.last.length ? (x && x.old ? '前の記録で合格' : '−') : sum(x.last) + '／' + x.last.length) + '</td><td>' + (x ? x.other : 0) + '</td><td>' + (b ? b.ok + '／8' + (b.win ? ' 勝ち' : '') : h.won > i ? '勝ち' : '−') + '</td></tr>'; }).join('') + '</table></div><p class="sub">ボスの扉は、レベル' + d.cap + 'になり、いまの段が身につくと開きます（最近10問で' + M.ok + '問以上を1回目で正解し、別の日にも' + M.otherDay + '問正解。はじめの10問で9問合えば、別の日は待ちません）。ボスは12問中8問を1回目で合うと倒せます。' + (d.end ? 'すべてのボスに勝ちました。' : d.open ? 'いまは開いています。' : d.why === 'tomorrow' ? 'いまは、別の日にあと' + (M.otherDay - (h.st[top] ? h.st[top].other : 0)) + '問の正解を待っています。' : d.why === 'more' ? 'いまは、この段の練習中です。' : 'いまは、レベルがあと少し足りません。') + '</p>';
  }
  function adult() {
    var n = {}, L = s.log, f = function (v) { return Math.floor(v / 60) + '分' + ('0' + Math.round(v % 60)).slice(-2) + '秒'; }, inAt = {};
    L.forEach(function (e) { if (e.k === 'in' && inAt[e.n] == null) inAt[e.n] = e.s; if (typeof e.n === 'number') { n[e.n] = n[e.n] || { lose: 0, again: 0 }; if (e.k === 'lose') n[e.n].lose++; if (e.k === 'in') n[e.n].again++; if (e.k === 'clear' && n[e.n].t == null && inAt[e.n] != null) n[e.n].t = e.s - inAt[e.n]; } });
    return '<div class="panel" style="margin-top:16px;font-weight:400;font-size:16px"><b>おうちの方へ</b><p>遊んだ時間の合計：' + f(s.playSec) + '　進んだマス：' + s.clear + '／' + A.nodes.length + '</p>' + study() + (s.plan.all ? '<b>設計図をまねる練習（空間を思い浮かべる力）</b><p>いまの段：' + s.plan.lv + '／' + R.plan.levels.length + '　これまで ' + s.plan.all + '回、ヒントなしの1回目で正解 ' + Math.round(s.plan.ok / s.plan.all * 100) + '%</p>' : '') + '<table class="ad"><tr><th>マス</th><th>かかった時間</th><th>負け</th><th>入った回数</th></tr>' + A.nodes.map(function (x, i) { var o = n[i]; return '<tr><td>' + (i + 1) + ' ' + KIND[x.kind] + '</td><td>' + (o && o.t != null ? f(o.t) : '−') + '</td><td>' + (o ? o.lose : '−') + '</td><td>' + (o ? o.again : '−') + '</td></tr>'; }).join('') + '</table><p>時間がとても長いマスが、手の止まった所の目安です。記録はこの端末の中にあり、勉強アプリの記録とは別です。端末やブラウザの設定で、長く開かないと消えることがあります。</p><p id="hk">控えの状態を確かめています…</p><p style="margin:0 0 28px"><a href="../hikae/" style="display:inline-flex;align-items:center;min-height:46px;padding:6px 18px;border:2px solid #8795a3;border-radius:10px;background:#fff;color:#1c2733;text-decoration:none">控えを見る・つなぐ</a></p><button id="rs">記録を消して最初から</button></div>';
  }
  function backup() {                            // 端末の控え（../hikae/）の状態を出す
    var H = window.Hikae, put = function (t) { var e = $('#hk'); if (e) e.textContent = t; };
    if (!H) return put('控えの部品を読めませんでした。');
    var day = function (t) { var d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); };
    H.status().then(function (a) { put('自動の控え：' + (!a.link ? 'まだつながっていません。端末がこわれると記録は戻せません。' : a.at ? '最後は ' + day(a.at) + ' です。' : a.err ? 'まだ1回も送れていません。' : 'つながっています。まもなく1回目を送ります。') + (a.link && a.err ? '前回（' + day(a.err.at) + '）は送れませんでした：' + a.err.t + '。' : '')); }).catch(function () { put('控えの状態を読めませんでした。'); });
  }
  /*END*/
  function fix(s) {                              // 歩くマップができる前の記録にも、足りない欄を足す（消さない）
    if (!s.run || s.run.foes) s.run = s.run ? { [s.run.n]: { i: s.run.i, foes: s.run.foes } } : {}; if (!s.dig || s.dig.w) s.dig = s.dig ? { [s.dig.n]: { w: s.dig.w, hp: s.dig.hp, got: s.dig.got } } : {};   // いちばん古い試作の形
    s.open = s.open || {}; s.warp = s.warp || {}; s.hurt = s.hurt || {}; s.met = s.met || {}; s.opt.mode = R.mode[s.opt.mode] ? s.opt.mode : s.opt.hard ? 'hard' : 'normal'; delete s.opt.hard; s.coin = s.coin || 0; s.pot = s.pot || 0; s.quiz = s.quiz && s.quiz.days ? s.quiz : C.newQuiz(); C.upgrade(s); C.settle(s); s.plan = s.plan && s.plan.days ? s.plan : C.newPlan(); s.opt.bgm = s.opt.bgm !== false; s.hero.kind = s.hero.kind || 'boy'; [['wear', Dress.OUTFITS, Dress.FIRST.o], ['hair', Dress.HAIRS, Dress.FIRST.h]].forEach(function (x) { if (!x[1].some(function (y) { return y.id === s.hero[x[0]]; })) s.hero[x[0]] = x[2]; }); Object.keys(s.run).forEach(function (n) { if (n < s.clear) delete s.run[n]; });
    if (!s.pos) { var e = FM.F.ev.filter(function (x) { return x.node === s.clear - 1; }).pop(), sol = FM.solids({ done: function (x) { return x.node < s.clear; } }), l = e ? [[0, 0], [0, 1], [-1, 0], [1, 0], [0, -1]].map(function (d) { return [e.at[0] + d[0], e.at[1] + d[1]]; }).filter(function (p) { return FM.free(p[0], p[1], sol); }) : []; s.pos = l[0] || FM.F.start.slice(); }
  }
  function apply() { Pad.map = s.opt.pad = s.opt.pad || {}; Pad.onMap = function () { save(); }; Sound.on = s.opt.sound; Bgm.on = s.opt.bgm; Bgm.refresh(); T.still = s.opt.still; }

  // ---- はじめ ----
  var get = function (f) { return fetch(f + V).then(function (r) { if (!r.ok) throw new Error(f); return r.json(); }); };
  Promise.all([get('data/rules.json'), get('data/town.json'), get('data/art.json'), GameSave.all(), get('data/field.json'), get('data/dex.json')]).then(function (a) {
    R = a[0]; A = a[1]; ART = a[2]; DEX = a[5]; C = GameCore.make(R, GameRules, A); KIDS = a[3]; if (KIDS.some(function (k) { return k.v.v !== 1; })) throw new Error('save version'); var now = KIDS.slice().sort(function (x, y) { return (y.v.at || 0) - (x.v.at || 0); })[0]; if (now) GameSave.use(now.id); s = now ? now.v : C.newSave(Date.now()); a[4].ev = a[4].ev.filter(function (e) { return e.kind !== 'person' || ART.people[e.who]; }); FM = GameField.make(a[4]); FA0 = FieldArt.build(a[4]); fix(s); apply();   // 記録が無いときだけ新しく始める。読めないときは下の catch へ（上書きしない）
    var last = 0; setInterval(function () { var n = T.active; if (n > last && s.friend) { var p = Math.min(3, n - last); s.playSec += p; C.quizDay(s, today()).play += p; } last = n; }, 1000);
    return dressUp().then(title);
  }).catch(function (e) { app.innerHTML = '<div class="panel" style="margin:20vh auto;max-width:480px;text-align:center">よみこめなかったよ。<br>きろくは けして いないよ。<br><button class="go" id="re" style="margin-top:12px">もういちど</button></div>'; $('#re').addEventListener('click', function () { location.reload(); }); console.error(e); });
})();
