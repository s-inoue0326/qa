// 画面。ルールの計算は engine.js / core.js、絵の場所は data/art.json、話は data/town.json。ここには数字を書かない。
(function () {
  'use strict';
  var app = document.getElementById('app'), R, A, ART, DEX, KAN, WORDS, ALLK, KW, ALLW, C, s, T = Clock, V = '?v=248', GIRL = null, KIDS = [], shots = {}, scene = 0, rested = false, NM = [], OWN = '';   // NM＝名前の一覧、OWN＝この端末を使う子の記録（namae.js の own）
  // 夜の終わり（yoru.js）。古い index.html のままで読まれていない時は、何もしない代わりを使う
  var Yoru = window.Yoru || { on: function () { return false; }, late: function () { return false; }, turn: function () { return null; }, start: function () {}, adult: function () {} };
  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
  function $(q, p) { return (p || app).querySelector(q); }
  function $$(q, p) { return Array.prototype.slice.call((p || app).querySelectorAll(q)); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function show(html) { if (MZ) { MZ.end(); MZ = null; } scene++; Yomi.stop(); Bgm.hush(false); Pad.field = null; Pad.clear(); if (walk) { walk.stop(); walk = null; } if (dun) { dun.stop(); dun = null; } T.clear(); $$('.ov', document.body).forEach(function (o) { o.remove(); }); if (SH) SH.shut(); app.innerHTML = html; app.className = s && s.opt.still ? 'still' : ''; quit = null; var tl = /^<div class="scr title (ttl|fine)/.test(html); if (s && !tl) delete s.live; endBtn(!!(s && s.friend) && !tl); return scene; }
  function on(q, f, p) { $$(q, p).forEach(function (b) { b.addEventListener('click', function (e) { Sound.unlock(); Sound.play('tap'); f(b, e); }); }); }
  // 数字・かなの入力ボタン（osu.js）。指が重なっても、少しずれても入る。決定だけは離した時
  function push(q, f, p) { if (!window.Osu) return on(q, f, p); Osu.on($$(q, p), function (b) { Sound.unlock(); Sound.play('tap'); f(b); }, function (b) { return b.dataset.y === '決定' && !b.dataset.nx || b.dataset.kn === '決定'; }); }
  // 「もどる」（1つ前の画面へ）。どの画面でも右上の同じ所・同じ見た目。「おわる」はゲームを終わる時だけ
  var BKI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4 3 12l8 8v-5h10V9H11z"/></svg>もどる', BK = '<button id="bk" class="bkb">' + BKI + '</button>';
  // ---- 「ホーム」（家の絵）のボタン ---- どの画面でも（レースとゲームセンターの上でも）左上の同じ所に出し、はじめの画面へもどる。はじめの画面と、終わりの画面では出さない
  // quit＝その画面を途中でやめるときに、記録へ入れておく物（戦い・レース・ゲームセンター）。show で消える
  var endB = null, quit = null;
  function endBtn(v) {
    if (!endB) { endB = el('<button id="end" aria-label="はじめの画面へ"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 12h3v8h5v-6h4v6h5v-8h3z"/></svg>ホーム</button>'); endB.addEventListener('click', function (e) { e.stopPropagation(); Sound.unlock(); Sound.play('tap'); endAsk(); }); document.body.appendChild(endB); }
    document.documentElement.classList.toggle('eb', v);
  }
  // 今の画面を止める（レースとゲームセンターは、その中の一時停止も）。返すのは、元へ戻す関数。画面が替わっていたら、戻しても何もしない
  function halt() {
    var me = scene, was = T.paused, sub = document.querySelector('.mi,.rc'), pz = null, o, hs;
    if (sub) { o = sub.querySelector('.mi-ov,.rc-ov'); if (sub.querySelector('.mi-ps') && (!o || o.classList.contains('low')) || sub.classList.contains('rc') && !o) window.dispatchEvent(new KeyboardEvent('keydown', { key: 'p' })); pz = sub.querySelector('.mi-ov,.rc-ov'); if (pz === o) pz = null; window.dispatchEvent(new KeyboardEvent('keyup', { key: 'p' })); }
    if (!was) T.pause(true); hs = Bgm.hush(true); var dk = DJX ? 'h' + ++DJK : '', dp = function (y) { if (!dk) return; if (y) DJH[dk] = 1; else delete DJH[dk]; [window.Dojo, window.Ju, window.Hodoki, window.Osara].forEach(function (X) { if (X) X.pause(dk, y); }); }; dp(true);
    return function () { var go; dp(false); if (me !== scene) return; if (!was) T.pause(false); Bgm.hush(hs); if (pz && pz.isConnected && (go = pz.querySelector('.go'))) go.click(); };
  }
  async function endAsk() {
    if (document.querySelector('.endp')) return; var me = scene, back = halt(), i = await ask('<svg class="esv" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 12h3v8h5v-6h4v6h5v-8h3z"/></svg><br>はじめの画面へ もどる？<div class="sub">' + (quit && quit.say || 'ここまでの記録は、残るよ。') + '</div>', ['まだ遊ぶ', 'もどる'], 'endp');
    if (me !== scene) return; if (i === 1) return stopAll(); back();
  }
  async function stopAll() {
    if (quit) try { quit.f(); } catch (e) { console.error(e); } AU = null; T.pause(false); var kept = await save(); if (kept) { title(); news(1); } else await bye(); [window.Mini, window.Race, window.Tochi, window.Kyo].forEach(function (X) { if (X && X.now) { try { X.now.close(); } catch (e) { console.error(e); } X.now = null; } }); Bgm.hush(false); Bgm.play('title');
  }
  // ---- まちがえて更新しても、していた所の続きから ---- s.live＝いま開いている画面の途中（1つだけ）。画面が変わると show で消える。戻し方は resume
  function home() { delete s.live; save(); title(); }   // 自分で やめた・最後まで できた
  function live(o) { o.v = V; if (SOTO) o.so = SOTO; s.live = o; return save(); }
  function blk(t) { return '<span class="blk" style="background-image:url(' + Pixel.stone(t) + ')"></span>'; }
  // 保存できたか（true / false）を返す。できない間は、画面が変わっても上に赤い帯を出しておく
  function save() { OBI.tick(); if (s && s.hero && s.hero.lim) C.matsu(s, today()); return GameSave.put(s).then(function () { warn(false); return true; }, function (e) { console.error(e); warn(true); return false; }); }
  function warn(bad) {
    var w = document.getElementById('warn'); document.documentElement.classList.toggle('bad', bad); if (!bad) { if (w) w.remove(); return; } if (w) return;
    w = el('<div id="warn"><span>保存できていません。<br>おうちの人に見せてください。</span><button>もう一度</button></div>'); $('button', w).addEventListener('click', function () { save(); }); document.body.appendChild(w);
  }
  function today(t) { var d = t ? new Date(t) : new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function log(k, n, x) { s.log.push({ t: Date.now(), k: k, n: n, s: Math.round(s.playSec), x: x }); if (s.log.length > 400) s.log.shift(); }
  // 押したまま画面が変わったら、指を離したときの「おした」は無かったことにする（スティックを押したまま戦いに入ると、下の答えを押してしまうため）
  // あとから重なった ふきだし（.ov）も同じ。押し始めたときに無かったものは、押したことにしない
  var downAt = 0, downOv = []; document.addEventListener('pointerdown', function () { downAt = scene; downOv = $$('.ov', document); }, true);
  document.addEventListener('click', function (e) { var ov = e.target.closest && e.target.closest('.ov'); if (e.isTrusted && e.detail && (downAt !== scene || (ov && downOv.indexOf(ov) < 0))) { e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('pointerdown', Sound.unlock, true); document.addEventListener('touchend', Sound.unlock, true);

  // 下に引いて起きる「再読み込み」を止める。CSS の overscroll-behavior だけでは Safari で止まらないので、これ以上 上へ送れない所で下へ引いた指の動きを止める
  var ty = 0, tx = 0; document.addEventListener('touchstart', function (e) { ty = e.touches[0].clientY; tx = e.touches[0].clientX; }, { passive: true, capture: true });
  document.addEventListener('touchmove', function (e) {
    if (e.touches.length > 1 || !e.cancelable) return; var dy = e.touches[0].clientY - ty, dx = e.touches[0].clientX - tx, n = e.target; if (dy <= 0 || dy < Math.abs(dx)) return;
    for (; n && n.nodeType === 1; n = n.parentElement) if (n.scrollTop > 0) return; e.preventDefault();
  }, { passive: false, capture: true });

  // ---- 絵 ----
  function isGirl() { return !!s && s.hero.kind === 'girl'; }
  function combo(h) { return Dress.key({ o: h.wear, h: h.hair }); }
  // 気持ちをしずめる画面（shizu.js）に出す、いまの主人公と仲間の絵
  function whoArt(a) { var t = C.stage(s, s.friend) < 2 && ART.starters[s.friend], U = function (p) { return p ? new URL(p, location.href).href : ''; }, g = isGirl(), b = g && U(Dress.stand(s.hero.wear, s.hero.hair).replace('_stand', '_body')); return { h: g ? { idle: b, joy: b, c: 0.62, cell: { idle: 0, joy: 4 } } : { idle: U(boyPic('idle')), joy: U(boyPic('joy')), c: 0.68 }, p: { idle: U(a.idle), joy: U(a.joy || a.idle), sleep: U(t && (t.sleep || t.nemu)), flip: !!a.flip } }; }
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
  function boyPic(k, w) { return ART.hero[k].replace('{o}', Dress.BOY).replace('{w}', w || 'w0'); }
  function boyArt(bare) { var o = {}, w = bare || !s ? 'w0' : s.hero.w; Object.keys(ART.hero).forEach(function (k) { if (k !== '_') o[k] = typeof ART.hero[k] === 'string' ? boyPic(k, w) : ART.hero[k]; }); o.leg = Dress.boyLeg(Dress.BOY); return o; }   // もっている武器で絵が変わる。bare＝武器なし
  function dancePic() { return isGirl() ? girlPic('dance') : boyPic('dance'); }
  function plainArt() { return isGirl() ? { idle: girlPic('stand'), joy: girlPic('stand') } : boyArt(true); }   // 戦い以外の場面（題・着がえ・ステータス）では、男の子も女の子も武器を持たない
  // その絵の子の立体（nakama/<番号>_<姿>.bin）。無い子（建築系など）は空文字＝今までどおり絵で出す
  function rittai(u) { var m = /(?:^|\/)(k\d+|p[1-4])_([123])_/.exec(u) || /b_pet_(phoenix|unicorn)_([123])_/.exec(u); return m ? 'nakama/' + ({ phoenix: 'p1', unicorn: 'p2' }[m[1]] || m[1]) + '_' + m[2] + '.bin?r=1' : ''; }
  function kidPic(id, st, p) { return ART.kid[p].replace('{id}', id).replace('{s}', st); }   // たまごから生まれる子。st＝姿 1〜3
  function eggTop() { var e = s.hero.egg || {}, l = C.T.eggChoice({ egg: { wait: e.wait, id: '' } }, C.ownKid(s).concat(e.id || [])); return eggPic(l.length ? l[0].type : 'hi', 0); }   // つぎに えらぶ たまごの絵（あたためている子がいる間も出せる）
  // 倒した敵が たまごを落とす：相手の所から とび出して、手前（仲間の側）へ ころがる。c＝相手のまんなか [x, y, 幅]、gy＝地面の高さ
  async function eggFall(ar, c, gy, off, t) {
    var z = c[2] * 0.42, up = gy - z - (c[1] - z / 2), d = el('<img class="egf" src="' + (t === 't' ? eggPic('ot', 0) : eggTop()) + '" alt="たまご" style="left:' + (c[0] - z * 1.7) + 'px;top:' + (gy - z) + 'px;width:' + z + 'px;height:' + z + 'px">'); await load([d.src]); if (off()) return; ar.appendChild(d); Sound.play('put');
    await T.anim(d, [{ transform: 'translate(' + z * 1.2 + 'px,' + -up + 'px) scale(.2)', opacity: 0 }, { transform: 'translate(' + z * .8 + 'px,' + -up * 1.5 + 'px) scale(1) rotate(50deg)', opacity: 1, offset: .3 }, { transform: 'translateX(' + z * .3 + 'px) rotate(20deg)', offset: .6 }, { transform: 'translate(' + z * .12 + 'px,-22%) rotate(8deg)', offset: .78 }, { transform: 'none' }], 900); if (off()) return;
    Sound.play('friend'); if (Yomi.ok()) Yomi.say(t === 't' ? 'おたのしみの たまごを おとしたよ！' : 'たまごを おとしたよ！'); await T.anim(d, [0, -10, 10, -10, 0].map(function (v) { return { transform: 'rotate(' + v + 'deg)' }; }), 500);
  }
  function eggPic(t, n) { return ART.egg.src.replace('{t}', t).replace('{n}', n); }
  function foeArt(id) { return monArt(id, true); }   // 敵として出るときの絵。たまごの子は、章が進むと育った姿で出る（rules.json の wild.stage）
  function bossArt(id) { var o = foeArt(id), b = ART.boss; ['wild', 'attack', 'joy', 'ko'].forEach(function (k) { o[k] = b[k].replace('{id}', id); }); return o; }   // 戦いの中のボスだけ、大きい絵（900×900）。仲間になった後・図鑑は、ほかの子と同じ絵と大きさ
  function monArt(id, foe) {
    if (C.isKid(id)) return kidArt(id, foe && s ? C.W.stage(C.chap(s), id) : s && C.stage(s, id) || 1, foe);
    var o = {}, m = ART.monster; ['wild', 'attack', 'smile', 'joy', 'intro', 'ko'].forEach(function (k) { o[k] = m[k].replace('{id}', id); }); return o;
  }
  // 仲間の絵。st＝姿（書かなければ、今の姿）。はじめの仲間は、1の姿だけ右向きの別の絵（art.json の starters）。2と3の姿は、たまごの子と同じ形（img/kid/、左向き）
  function friendArt(id, st) { var o = friendArt0(id, st), h = s && s.ya && s.ya.g && s.ya.g[id]; o.st = C.evolves(id) ? st || s && C.stage(s, id) || 1 : 0; if (h) o.hk = h; return o; }   // hk＝星の光（yasu.js）
  function friendArt0(id, st) {
    var a = ART.starters[id]; st = st || s && C.stage(s, id) || 1; if (a && st < 2) return { idle: a.idle, attack: a.attack, hit: a.hit || a.idle, joy: a.joy, out: a.ko, lay: a.lay, flip: false, mouth: a.mouth };
    a = a || C.isKid(id) ? kidArt(id, st) : monArt(id); return { idle: a.smile, attack: a.attack, hit: a.hit || a.wild, joy: a.joy, out: a.ko, lay: a.lay, wd: a.wd, flip: true };
  }
  function kidArt(id, st, foe) { var k = function (p) { return kidPic(id, st, p); }; return { wild: k(foe ? 'foe' : 'idle'), smile: k('idle'), attack: k('attack'), joy: k('joy'), hit: k('hit'), ko: k('ko'), lay: 1, wd: 1, st: st }; }
  function scenery(k) { return 'img/bg/' + (k || ART.bg.title) + '.webp'; }   // 背景の絵。どのマスでどれを使うかは art.json の bg
  // 絵を読む。どれか1枚の返事が来なくても、待つのは MATU まで（来ないと、地図が暗くなったまま戦いが始まらず、何もできなかった。2027-01-01）。間に合わなかった絵・読めなかった絵は覚えておかず、次に使う時にもう一度取りに行く。返すのは、そろわなかった絵の一覧
  var MATU = 5000;
  function load(list) {
    return Promise.all(list.map(function (u) {
      return shots[u] || (shots[u] = new Promise(function (ok) { var i = new Image(); function bad() { if (shots[u + '#'] === i) delete shots[u]; ok(u); } var tm = setTimeout(bad, MATU); i.onerror = function () { clearTimeout(tm); bad(); }; i.onload = function () { clearTimeout(tm); tm = setTimeout(function () { ok(); }, 2000); (i.decode ? i.decode() : Promise.resolve()).catch(function () {}).then(function () { clearTimeout(tm); ok(); }); }; i.src = u; shots[u + '#'] = i; }));
    })).then(function (l) { return l.filter(Boolean); });
  }
  function unit(cls, a, style) { return '<div class="u idle ' + cls + (a.flip ? ' flip' : '') + (a.lay ? ' lay' : '') + (a.wd ? ' wd' : '') + '" style="' + style + '"><div class="in' + (a.body ? ' bd" style="--ox:' + (3.1 + a.body[0] * 93.8) + '%;--oy:' + a.body[1] * 100 + '%;--tx:' + (46.9 - a.body[0] * 93.8) + '%;--z:' + a.body[3] : '') + '">' + (cls === 'friend' && window.Nobi ? Nobi.back(s.hero.lv, C.mon(s.friend).type) : '') + ['idle', 'attack', 'hit', 'joy', 'out', 'guard', 'dodge'].filter(function (k) { return a[k]; }).map(function (k) { return '<img data-p="' + k + '" class="' + (k === 'idle' ? 'on' : '') + '" src="' + a[k] + '" alt="">'; }).join('') + (a.hk && window.Yasu ? Yasu.glow(a.hk) : '') + (cls === 'friend' && window.Nobi ? Nobi.front(s.hero.lv, C.mon(s.friend).type, a.idle, a.flip) : '') + '</div></div>'; }
  function pose(u, p) { var im = $$('img', u), h = im.filter(function (i) { return i.dataset.p === p; })[0]; if (h) im.forEach(function (i) { i.classList.toggle('on', i === h); }); return !!h; }   // その動きの絵が無ければ何もしない

  // ---- 話・たずねる箱 ----
  // ok3＝1 なら物語の会話：「つぎへ」の矢印が付き、1つの会話を Story.min だけは見せる（story.js の okuri）
  function talk(pages, img, name, cls, ok3) {
    return new Promise(function (ok) {
      if (!pages || !pages.length) return ok(); var i = 0, o = el('<div class="ov"><div class="panel talk ' + (cls || '') + '">' + (name ? '<b class="spk">' + esc(name) + '</b>' : '') + '<div class="tx"></div><span class="nx">▼</span></div></div>');
      if (img) o.classList.add('pic'), $('.panel', o).before(el('<img class="who" src="' + img + '" alt="" style="bottom:calc(20px + 7.2em);width:min(46vw,34vh)">'));
      function put() { $('.tx', o).innerHTML = '<span>' + pages[i].map(esc).join('<br>') + '</span>'; } put(); var t0 = Date.now();
      if (ok3) { $('.panel', o).classList.add('okp'); document.body.appendChild(o); var k3 = Story.okuri(o, function () { if (++i < pages.length) { put(); k3.hajime(); } else { o.remove(); if (ok3 === 2) k3.owari(); ok(); } }, { box: $('.panel', o) }); return k3.hajime(); }
      o.addEventListener('click', function () { if (Date.now() - t0 < 250) return; t0 = Date.now(); Sound.unlock(); Sound.play('tap'); if (++i < pages.length) put(); else { o.remove(); ok(); } });
      document.body.appendChild(o);
    });
  }
  // 属性の相性の図。やじるしの先に強い。輪は rules.json の beats から作る（5つの輪・カゼとドクとテツの輪・光と闇）。me＝仲間、foe＝相手
  // 戦いの中では、2体に関係のある輪だけを大きく出す（10個を一度に見せない）。foe が無い時は、もう会った属性の輪を全部出す
  function wheel(me, foe) {
    var left = Object.keys(R.beats), rings = [], seen = C.typesSeen(s).concat(me || [], foe || []), k, o;
    while (left.length) { k = left[0]; o = []; do { o.push(k); left.splice(left.indexOf(k), 1); k = R.beats[k]; } while (left.indexOf(k) >= 0); rings.push(o); }
    rings = rings.filter(function (o) { return foe ? o.indexOf(me) >= 0 || o.indexOf(foe) >= 0 : o.some(function (x) { return seen.indexOf(x) >= 0; }); });
    if (foe && rings.length > 1) return pair([me, foe], me, foe, 'この2つには、強い・弱いがない', '　');   // 別の組どうし。図は出さず、一言だけ
    return rings.map(function (o) { return o.length > 2 ? ring(o, me, foe) : pair(o, me, foe, '互いに強い', ' ⇔ '); }).join('') + (foe && rings[0].length > 2 ? '<div class="sub">矢印の先に強い</div>' : '');
  }
  function ring(o, me, foe) {
    function at(i, r) { var a = (i / o.length * 2 - 0.5) * Math.PI; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; }
    return '<div class="whl' + (o.length < 5 ? ' w3' : '') + '"><svg viewBox="0 0 100 100" aria-hidden="true">' + o.map(function (x, i) {
      var a = at(i + 0.27, 36), b = at(i + 0.66, 36), g = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
      return '<path class="' + (x === me && R.beats[x] === foe || x === foe && R.beats[x] === me ? 'on' : '') + '" transform="translate(' + (a[0] + b[0]) / 2 + ' ' + (a[1] + b[1]) / 2 + ') rotate(' + g + ')" d="M-8 -2.200H1V-6L9 0L1 6V2.200H-8Z"/>';
    }).join('') + '</svg>' + o.map(function (x, i) { var c = at(i, 36), w = who2(x, me, foe); return '<span class="wt' + (w ? ' on' : '') + '" style="left:' + c[0] + '%;top:' + c[1] + '%">' + blk(x) + '<b>' + R.types[x] + '</b>' + (w ? '<i>' + w + '</i>' : '') + '</span>'; }).join('') + '</div>';
  }
  function who2(x, me, foe) { return x === me && x === foe ? '同じ' : x === me ? '仲間' : x === foe ? '相手' : ''; }
  function pair(o, me, foe, txt, mid) { return '<div class="wh2">' + o.map(function (x) { var w = who2(x, me, foe); return '<span class="' + (w ? 'on' : '') + '">' + blk(x) + ' ' + R.types[x] + (w ? '（' + w + '）' : '') + '</span>'; }).join(mid) + '<div>' + txt + '</div></div>'; }
  // つよい相手に いどむ前の ひとこと。つよい いろの なかまを もっているのに 連れていなければ、かえられると伝える
  function tip(id) {
    var w = strong(C.mon(id).type); if (!w) return ''; var have = C.mon(s.friend).type !== w && s.friends.some(function (f) { return C.mon(f).type === w; });
    return '<div class="tip">' + blk(C.mon(id).type) + ' には ' + blk(w) + ' ' + R.types[w] + 'が強い！' + (have ? '<br>「しま」で仲間をかえられる。' : '') + '</div>';
  }
  function strong(type) { return Object.keys(R.beats).filter(function (t) { return R.beats[t] === type; })[0]; }   // その いろに つよい いろ
  function ask(html, btns, cls) {
    return new Promise(function (ok) {
      var o = el('<div class="ov mid"><div class="panel ' + (cls || '') + '"><div class="ah" style="font-size:22px;text-align:center;margin-bottom:14px">' + html + '</div><div class="row c">' + btns.map(function (b, i) { return '<button data-i="' + i + '" class="' + (i ? '' : 'go') + '">' + b + '</button>'; }).join('') + '</div></div></div>');
      $$('button[data-i]', o).forEach(function (b) { b.addEventListener('click', function () { Sound.unlock(); Sound.play('tap'); o.remove(); ok(+b.dataset.i); }); }); document.body.appendChild(o);
    });
  }
  // 「あと◯問 正解すると、できるよ」。字が読めなくても分かるように、絵と、うまっていく丸で見せる
  function matte(img, k, N, say) { for (var i = 0, o = ''; i < N; i++) o += '<i class="' + (i < N - k ? 'on' : '') + '"></i>'; return ask('<img class="iwa" src="' + img + '" alt=""><div class="dgp">' + o + '</div>問題にあと <b>' + k + '問</b> 正解すると、<br>' + say, ['わかった']); }
  function tell(k) { return C.adv(s) && A.story[k + 's'] || A.story[k]; }   // 小さい子には、漢字を書く話をしない（town.json の story の「3s」）
  function densetsu(id, im) { return window.Densetsu ? Densetsu.start(id, { small: !!s.small, still: !!s.opt.still, img: im || '' }) : Promise.resolve(); }   // その世界に はじめて来た時だけ、伝説（densetsu.js）
  function once(k, pages, img) { if (s.seen[k]) return Promise.resolve(); s.seen[k] = 1; save(); return talk(pages, img); }

  // ---- なまえを きめる（カタカナの ならび。スイッチでも同じ形で使える） ----
  var KANA = ['アイウエオ', 'カキクケコ', 'サシスセソ', 'タチツテト', 'ナニヌネノ', 'ハヒフヘホ', 'マミムメモ', 'ヤユヨー・', 'ラリルレロ', 'ワヲンッャ'];
  var DAK = { 'カ': 'ガ', 'キ': 'ギ', 'ク': 'グ', 'ケ': 'ゲ', 'コ': 'ゴ', 'サ': 'ザ', 'シ': 'ジ', 'ス': 'ズ', 'セ': 'ゼ', 'ソ': 'ゾ', 'タ': 'ダ', 'チ': 'ヂ', 'ツ': 'ヅ', 'テ': 'デ', 'ト': 'ド', 'ハ': 'バ', 'ヒ': 'ビ', 'フ': 'ブ', 'ヘ': 'ベ', 'ホ': 'ボ', 'バ': 'パ', 'ビ': 'ピ', 'ブ': 'プ', 'ベ': 'ペ', 'ボ': 'ポ', 'ウ': 'ヴ' };
  var SMA = { 'ア': 'ァ', 'イ': 'ィ', 'ウ': 'ゥ', 'エ': 'ェ', 'オ': 'ォ', 'ヤ': 'ャ', 'ユ': 'ュ', 'ヨ': 'ョ', 'ツ': 'ッ' };
  function back(m, k) { Object.keys(m).forEach(function (a) { if (m[a] === k) k = a; }); return k; }
  function naming(title, now, base, quit) {       // quit＝やめられる（やめたときは null）
    return new Promise(function (ok) {
      var v = now, cells = [4, 9].map(function (e) { var h = ''; for (var r = 0; r < 5; r++) for (var c = e; c > e - 5; c--) h += '<button data-k="' + KANA[c][r] + '">' + KANA[c][r] + '</button>'; return '<div>' + h + '</div>'; }).join('');   // ア〜ナ と ハ〜ワ。せまい画面では上下にならべる
      var o = el('<div class="ov mid"><div class="panel mojip"><h2 style="text-align:center">' + title + '</h2><div class="nm"></div><div class="kana">' + cells + '</div><div class="row c kb"><button data-a="dk">ガ・パ</button><button data-a="sm">小文字</button><button data-a="bs">1文字消す</button>' + (base ? '<button data-a="rs">元の名前</button>' : '') + (quit ? '<button data-a="no" class="bkb">' + BKI + '</button>' : '') + '<button data-a="ok" class="go">決定</button></div></div></div>');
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
  function title() { KWS = true; if (s && s.liveK) { s.live = s.liveK; delete s.liveK; }   // 紙がまだの日に家へ入っていた間、取っておいた続き（ieBtn）。家の中で閉じた・撮る画面へ行った時も、ここでもどる
    if (window.Jiji) jijiGet(); if (s) C.neNow(s, today());
    SOTO = null; if (s && s.live && s.live.k === 'kyo' && !(Date.now() - s.live.t < 600000)) delete s.live;   // みんなでバトルの続きは、10分まで（次の日に、だれもいない所へ行かないように）
    AU = null;                                   // はじめの画面から入り直したら、オートは必ず切れている
    if (ASOBI && s && s.friend) return asobi();
    var st = s && s.friend, h = plainArt(), fin = allDone(); Memo.back(s && s.memo); if (fin && C.adv(s) && window.Hikae) Hikae.run(3).catch(function () {});   // 今日の分が終わったら、すぐ控えを送る（5さいの次の日の計画に使う）
    show('<div class="scr title ttl"><h1><img src="' + ART.top.logo + '" alt="' + ART.top.name + '"></h1><div class="act' + (T.still ? ' still' : '') + '"><img class="pt" src="' + ART.top.pets + '" alt=""><img class="kd" src="' + ART.top.kids + '" alt=""></div><div class="gos">' + (st ? '<div class="kid"><i><img class="' + (isGirl() ? 'gi' : 'he') + '" src="' + h.idle + '" alt=""></i><b>' + whose() + '</b></div><div class="fam"></div>' : '') + '<button class="go" id="go" aria-label="あそぶ' + (LIVE[((s || {}).live || {}).k] ? '（' + LIVE[s.live.k] + '）' : st && s.cave && !s.cave.over ? '（ダンジョンの途中から）' : '') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l16 9-16 9z"/></svg><span>あそぶ</span></button>' + (fin ? '<div class="dne"><b>今日の分は できた！</b></div>' : '') + '<div class="sb1">' + (s && s.small ? window.Matomete ? '<button id="tr5" aria-label="できた 紙を 撮る">' + Matomete.toru5(1) + '</button>' : '' : '<button id="tr">📷 宿題を食べさせる</button>') + '</div></div><div class="sumi">' + (asks() ? '<button id="who">だれが遊ぶ？</button>' : '<button id="ot">おうちの方へ</button>') + (pianoOn() ? '<button id="pn">🎹 ピアノ</button>' : '') + '</div></div>'); on('#who', whoBtn); on('#ot', parents); on('#tr', toToru); on('#tr5', toToru); if (s && s.small && window.Matomete) Matomete.css(); lead(); packBtn(); if (shuOn()) try { shu().title(); } catch (e) { console.error(e); } Promise.race([Pack.load(packBtn), new Promise(function (ok) { setTimeout(ok, 1200); })]).then(function () { if (st && Yomi.auto && !TSAID && !$('.kwo') && $('.title:not(.nmt) #go')) { TSAID = 1; Yomi.say($('.gos>.go').id === 'tr' ? '「しゅくだいを たべさせる」を おすと、しゃしんを とれるよ。' : $('#go').classList.contains('hw') ? 'しゅくだいの つづきから、はじめよう。' : '「あそぶ」を おすと、はじまるよ。'); } });   // 字が読めない子に、開いた時の1回だけ声で知らせる
    on('#pn', async function () { if (await neru()) return; Sound.play('tap'); if (window.Shisei) await Shisei.tsuzuke(); await save(); location.href = 'piano/#m'; });
    Bgm.play('title'); on('#go', async function () { if (!st) return opening(NM.filter(function (x) { return x.id === GameSave.id(); })[0]); if (await neru()) return; if (kugiriTome()) return kugiriShow(s.ow, s.furi); if (needPaper()) return toToru(); if (s.small && window.Matomete) { await Yomu.load(); await soak(); if (mtNext()) return matomeru(); } if (shuOn()) { Sound.unlock(); var sid = scene; try { await shu().scene(); } catch (e) { console.error(e); } if (sid !== scene) return; } if (allDone()) { s.ow.go = 1; await save(); } if (!s.live && hwLeft()) return homework(); if (!s.seen.intro) { await intro(); s.seen.intro = 1; if (s.seen.fast) { for (var nm = null; !nm;) { if (await kise(true) === false) { delete s.seen.intro; return title(); } nm = await naming('名前を決めよう', s.hero.name, null, true); } s.hero.name = nm; delete s.seen.fast; await save(); } } if (!s.hero.grade) await course(); resume(); });
  }
  // ピアノの練習（piano/）への入口。ピアノを習っている子のiPadにだけ出す＝この端末でピアノのページを1回でも使った時（GameSave.piano が見る。お試しの分も数える）。コインや経験値は付けない。練習なので、紙を食べさせる前でも行ける
  function pianoOn() { return !!(s && s.friend && !s.small && GameSave.piano && GameSave.piano()); }
  var TSAID = 0;
  // 短い授業（jugyou/）。画面の上に重ねて出し、終わったら今の画面へもどる。解く練習ではなく「分かっていなかった事が分かる」ための物なので、紙を食べさせる前でも受けられる
  var JGN = { kuri: ['🍬', 'ふくろを あける', '23 − 8'], h1: ['🥚', '100から かりる', '127 − 54'], h2: ['🥚', '2回 かりる', '131 − 57'], ka1: ['🍪', 'かけ算の 文', '4 × 3'], k22: ['🏫', '2けた × 2けた', '34 × 26'], hako: ['📦', 'はこを あける', '135 − 62'], kake: ['🍭', 'くり上がりを たす', '163 × 4'] };
  async function jugyou(id) { if (s.small) return;   // 小学生の計算の授業なので、小さい子には出さない
    if (document.querySelector('.jgo')) return; Sound.unlock(); Sound.play('tap'); if (id && !C.jgOk(s, id)) return; var due = id ? '' : C.jgDue(s, today()); id = id || due;
    if (!id) { var nx = C.jgNext(s), L = R.jugyou.list.filter(function (k) { return !C.hdOf(k); }).sort(function (a, b) { return (b === nx) - (a === nx); }), i = await ask('どの じゅぎょうに する？', L.map(function (k) { return '<span class="jgl"><i>' + JGN[k][0] + '</i><b>' + JGN[k][2] + '</b><small>' + JGN[k][1] + '</small>' + ((C.jgOf(s, k) || {}).b ? '<em>✓ できた</em>' : k === nx ? '<em class="n">⭐ おすすめ</em>' : '') + '</span>'; }).concat('やめる'), 'jgp0'); if (!L[i]) return; id = L[i]; }
     var nt = window.Yoru && Yoru.turn && Yoru.turn(); if (nt) await nt;
    if (C.hdOf(id)) return hodo(id, 'all');
    var o = el('<div class="ov jgo" style="padding:0;background:#eef3f7"></div>'), r = null, mu = Bgm.want(), yo = Yomi.auto, back = function () { o.remove(); Yomi.auto = yo; Bgm.play(mu); }; document.body.appendChild(o); Bgm.play(null); Yomi.auto = false; Yomi.stop();   // 先生の声だけにする
    try { if (!window.Jugyou) await new Promise(function (ok, ng) { var x = document.createElement('script'); x.src = 'jugyou/jugyou.js' + V; x.onload = ok; x.onerror = function () { x.remove(); ng(new Error('jugyou')); }; document.head.appendChild(x); });
      r = await Jugyou.play({ box: o, dir: 'jugyou/', v: V, id: id, mode: due ? 'check' : 'all', fast: !!(s.pack && s.pack.g >= 3 || (C.jgOf(s, id) || {}).b), sound: function (n) { Sound.play(n); }, say: function (t) { if (Yomi.ok()) Yomi.say(t); }, onDone: function (x) {
        // 解けた分のごほうび。コインと、経験値の線がのびる所を見せる（レベルが上がる時は、ここで上がる）
        var lv = s.hero.lv, a = C.bar(s).p, c = C.jgDone(s, Object.assign(x, { id: id }), today()), up = s.hero.lv > lv; log('jugyou', id + ' ' + x.mode, x.ok + '/' + x.n); save(); if (!c) return '';
        return '<div class="jgr">' + (x.bonus ? '<b>🎉 ボーナス！</b>' : '') + '<div>' + coins('＋' + c) + '</div><div class="jgx"><span><ruby>経験値<rt>けいけんち</rt></ruby> ＋' + x.exp + '</span><i><u style="--a:' + (up ? 0 : a * 100) + '%;--b:' + C.bar(s).p * 100 + '%"></u></i>' + (up ? '<b>レベル ' + s.hero.lv + ' に あがった！</b>' : '') + '</div></div>';
      } }); askedAt = T.active;   // 授業の時間は「しばらく問題に答えていない」に数えない
    } catch (e) { console.error(e); back(); await ask('授業を読みこめませんでした。<br>もう一度試してください。', ['わかった']); return null; }
    await T.wait(400); back(); if (r && r.last) await atAgain(id); return r;   // 「おわる」の2度押しが、下の画面のボタンに当たらないように
  }
  // H.ido＝アイドルの教室（2けた×2けた、kake22.js。小3の設定の時だけ）。黒い たまごも 木の実も 出さず、終わったら コインと経験値
  // たまごの授業（jugyou/hodoki.js＋hiku3.js）。黒い たまごの からを、数字の力で割る形。「じゅぎょう」とは言わない。mode＝'all'（いっしょに→ひとりで）・'check'（次の日と1週間後の、ひとりで1問）
  // 終わったら：後回しの問題があれば その問題へ、無ければ 地図へもどる（止まっていた宿題は、残りに そのまま ある）
  function idoCast(I) { return Idol.cast({ img: function (n) { return I('idol/' + n); }, kao: { Kc7: 'joy', Kd3: 'joy', Kd4: 'joy', Kd5: 'joy', Kh1: 'x', Kh3: 'x', Kh6: 'x', Kc8: 'x', Km1: 'x', Iy1: 'joy', Iy2: 'joy' } }); }   // 文の番号ごとの顔
  async function hodo(id, mode) {
    if (document.querySelector('.jgo')) return null; var H = C.hdOf(id); if (!H || !C.jgOk(s, id)) return null; var x = C.jgOf(s, id, 1), a = plainArt(), f = friendArt(s.friend), o = el('<div class="ov jgo" style="padding:0;background:#58ad5a"></div>'), mu = Bgm.want(), yo = Yomi.auto, r = null, au = new Audio(), I = function (n) { return 'img/' + n + '.webp' + V; }, kid = C.hdKid(s, id), wk, w0 = false;
    var L = null, B = function () { L = L || (H.moji ? Moji.lesson(H.moji, { tame: mode !== 'check' && !x.sub }) : H.ido ? Kake22.lesson() : Hiku3.lesson({ kata: H.kata })); return { box: o, dir: 'jugyou/', v: V, at: mode === 'check' ? Math.min(2, x.at || 1) : 0, sub: mode === 'check' ? 0 : x.sub || 0, les: L, must: !!H.moji && mode !== 'check' && !!x.sk, ido: H.ido, cast: H.ido ? idoCast(I) : null, bg2: H.ido && I('bg/kyoshitsu_n'), bgf: H.ido && I('bg/kyoshitsu_y'), bgs: H.ido && [1, .55], mon: { idle: f.idle, joy: f.joy || f.idle, attack: f.attack || f.joy || f.idle }, ki: I('ki/ki5'), baby: H.ido ? [] : [I('kid/' + (kid || H.kids[0]) + '_1_idle'), I('kid/' + (kid || H.kids[0]) + '_2_joy')], bg: I(H.ido ? 'bg/kyoshitsu' : 'bg/mori'), kd: 'mi', au: au, still: T.still, mita: s.omi || 0, onMita: function () { s.omi = (s.omi || 0) + 1; save(); }, fx: function (n) { return I('bannin/' + n); }, sound: function (n) { Sound.play({ put: 'dig', kami: 'big', no: 'dodge' }[n] || n); }, onAt: function (at, sub) { if (mode !== 'check' && !at && sub) { x.sub = sub; save(); } } }; };
    var back = function () { DJX = null; quit = null; au.pause(); o.remove(); if (window.Hodoki) Hodoki.stop(); if (window.Osara) Osara.stop(); Yomi.auto = yo; Bgm.play(mu); askedAt = T.active; };   // 終わり・ホーム・夜の終わり・リモコンの どの道でも、ここを1回だけ通る（中の時計と声も止まる）
    Sound.unlock(); document.body.appendChild(o); Bgm.play(null); Yomi.auto = false; Yomi.stop(); quit = { say: 'できた ところは、残るよ。', f: back }; DJH = {}; DJX = back;
    try {
      if (H.bun) {   // かけ算の文章題（osara.js。おかしの お店）。たまごも木も出さず、終わったら コインと経験値
        await script('jugyou/osara.js' + V); Osara.stop(); for (var ok1 in DJH) Osara.pause(ok1, true); Osara.unlock(au); await Osara.load({ dir: 'jugyou/', v: V }); if (!o.isConnected) return null;
        r = await Osara.play({ box: o, dir: 'jugyou/', v: V, au: au, img: I, at: mode === 'check' ? 1 : x.sub || 0, check: mode === 'check', sound: function (n) { Sound.play(n); }, onAt: function (n) { if (mode !== 'check' && n < 2) { x.sub = n; save(); } } }); if (r) r.sub = !r.clear && r.at === 1 ? 1 : 0;
      } else {
      await script('jugyou/shugyou.js' + V); await script('jugyou/hodoki.js' + V); if (H.ido) { await script('jugyou/idol.js' + V); await script('jugyou/kake22.js' + V); } else await script('jugyou/' + (H.moji ? 'moji.js' : 'hiku3.js') + V); Hodoki.stop();   /* 前に ほかの遊びで止めた理由が残っていても、空から始める */ for (var hk in DJH) Hodoki.pause(hk, true); Shugyou.unlock(au); await Shugyou.load(B()); if (!o.isConnected) return null; r = await Hodoki.play(B());
      }
    } catch (e) { console.error(e); back(); if (H.moji && Yomi.ok()) Yomi.say('いまは つながらないよ。また あとでね。'); await ask(H.moji ? 'いまは つながらないよ。<br>また あとでね。' : '読みこめませんでした。<br>もう一度試してください。', ['わかった']); return null; }
    if (!o.isConnected) return null; if (!r) { back(); return null; } var lv0 = s.hero.lv, z = C.hdDone(s, id, r, today(), mode), nk = ''; log('hodo', id + ' ' + mode, (r.clear ? 'できた ' : r.skip ? 'やめた ' : 'とちゅう ') + r.solo + '/' + r.n); if (z.step === 2) nk = C.hdBorn(s, id); await save();
    if (o.isConnected && z.step && z.step < 3 && kid) try { await Hodoki.tree(Object.assign(B(), { stage: z.step === 1 ? 1 : 3, mc3: true })); } catch (e) { console.error(e); }
    if (!o.isConnected) return null; back(); if (nk) await joined(nk, H.moji ? 'きのみから うまれた こだよ。' : '木の実から 生まれた子だよ。'); if (z.coin) await prize({ coin: z.coin }); if (s.hero.lv > lv0) await grew(lv0, true); if (r.clear && mode !== 'check') await atAgain(id); return r;
  }
  // たまごの さそい。地図に着いた時、1日1回だけ。問題の画面も、問題の話も出さない。断ったら、次の日に もう一度だけ
  async function hdNudge(me) {
    var h = !AU && s.seen.walk && !Yoru.late() && C.hdAsk(s, today()); if (!h) return; C.hdShow(s, h.id, today()); save(); var f = friendArt(s.friend), im = function (u, z, st) { return '<img src="' + u + '" alt="" style="height:' + z + 'px;width:auto;' + (st || '') + '">'; }, ck = h.mode === 'check', ido = C.hdOf(h.id).ido, bun = C.hdOf(h.id).bun, mj = C.hdOf(h.id).moji;   // mj＝字が読めない子：かなだけで、声でも言う
    if (mj && Yomi.ok() && !Yomi.auto) Yomi.say(ck ? 'きのみの いろが、うすく なってきたよ。いっしょに みに いこう！' : 'くろい たまごが、おちているよ。いっしょに みに いこう！');
    var i = await ask(bun ? '<div style="position:relative;width:min(100%,420px);aspect-ratio:2.47;margin:0 auto 8px;overflow:hidden;border:3px solid #4a3a2a;border-radius:14px;background:url(img/bg/okashi_n.webp' + V + ') center 60%/cover">' + [1, 2, 3].map(function (n) { return '<span style="position:absolute;bottom:6%;left:' + (n * 31 - 27) + '%;width:26%"><img src="img/kakezu/sara.webp' + V + '" alt="" style="display:block;width:100%"><img src="img/kakezu/cookie.webp' + V + '" alt="" style="position:absolute;left:29%;top:20%;width:42%"></span>'; }).join('') + '</div>' + (ck ? 'おかしの お店に、<br>また お客さんが 来たよ！' : 'おかしの お店が <span style="white-space:nowrap">いそがしいんだって。</span><br>お客さんに くばるのを 手つだう？') : ido ? '<div style="position:relative;width:min(100%,420px);aspect-ratio:2.47;margin:0 auto 8px;overflow:hidden;border:3px solid #4a3a2a;border-radius:14px;background:url(img/bg/kyoshitsu.webp' + V + ') center 30%/cover">' + ['taichi_joy', 'beni_joy'].map(function (n, i) { return '<img src="img/idol/' + n + '.webp' + V + '" alt="" style="position:absolute;top:0;left:' + (i ? 72 : 25) + '%;height:178%;width:auto;max-width:none;transform:translateX(-50%)">'; }).join('') + '</div>' + (ck ? 'アイドルの 教室で、<br>みんなが まっているよ！' : 'アイドルの 学校から<br>「教室に 来て！」だって。') : '<div style="display:flex;align-items:flex-end;justify-content:center;gap:10px">' + im(f.joy || f.idle, 120, f.flip ? 'transform:scaleX(-1)' : '') + im('img/bannin/' + (ck ? 'mino_2' : 'kara_3') + '.webp' + V, 104, ck ? 'filter:saturate(.35) brightness(1.2)' : '') + '</div>' + (mj ? ck ? 'きのみの いろが うすく なってきたよ。<br>いっしょに みに いこう！' : 'くろい たまごが おちているよ。<br>いっしょに みに いこう！' : ck ? '木の実の 色が うすく なってきたよ。<br>いっしょに 見に いこう！' : '黒い たまごが 落ちているよ。<br>いっしょに 見に いこう！'), [(bun ? '🍪 お店へ 行く' : ido ? '🏫 教室へ 行く' : (ck ? '🌳' : '🥚') + (mj ? ' いっしょに いく' : ' いっしょに 行く')), 'あとで']); if (mj) Yomi.stop();
    if (me !== scene) return 1; if (i !== 0) return; var hr = await hodo(h.id, h.mode); if (hr && me === scene) field();   /* ホームなどで止めた時は null。 連れている仲間とコインを、地図に出し直す */ return 1;
  }
  // 後回しにした問題に、授業の後で もう一度。1人で解けたら、ふつうの宿題と同じに数える（経験値・コイン・太陽神）
  async function atAgain(id) {
    var d = C.atDue(s, today()), x = d && d.id === id && Pack.make(d.q.p, d.q.i, Math.random); if (!x) return;
    var o = el('<div class="ov mid qd"><div class="panel"><div class="lk"><span>さっきの 問題</span></div><div class="cmd"></div></div></div>'); document.body.appendChild(o);
    await quizBox($('.cmd', o), { sub: 'pk', step: d.q.p.id, x: x, alt: '今は やめる', head: '先生と やった やり方で、解いてみよう', done: function (r) { var e = C.subDone(s, r, today()); save(); return { exp: e, big: r.right, say: r.right ? '🎉 後回しの問題が できた！' : 'できた！', ms: 1500 }; } }); o.remove();
  }
  // 戦いに勝った後、その日にくり下がりの引き算をまちがえていたら、1日1回だけ授業に誘う
  async function jgNudge() { if (s.small) return; var id = C.jgAsk(s, today()); if (!id) return; save(); if (await ask((C.atDue(s, today()) ? '後回しにした 問題の' : 'さっきの ' + (id === 'kake' ? 'かけ算' : 'ひき算') + 'の') + ' やり方を、<br>先生が 見せてくれるよ。<div class="sub">5分くらい。とちゅうで やめられるよ</div>', ['🧑‍🏫 じゅぎょうを 見る', 'あとで']) === 0) await jugyou(id); return 1; }
  // かけ算道場（dojo/）。先生＝町の「知恵の先生」から入る。授業と同じ扱いで、紙を食べさせる前でも練習できる（本人 2026-12-30）。小さい子（s.small）には、同じ道場で「はこを かぞえる」（dojo/hako5.js、字なし）を出す（本人 2026-12-30）。n＝この段から、mode＝'check'（おぼえているかの3問）
  var DJX = null, DJK = 0, DJH = {}, DJE = null;
  // 夜の終わりで閉じた時も、呼んだ所（町の先生・戦いの後）へもどす。もどさないと、時間をのばした後に町で歩けない（Astra3 hako5_r1、12-30）。「ホーム」でやめた時は、もどさない
  function dojo(n, mode) { if (document.querySelector('.jgo')) return Promise.resolve(); return new Promise(function (ok, ng) { DJE = ok; dojo1(n, mode).then(ok, ng); }); }
  async function dojo1(n, mode) { var tiny = !!s.small, need = function (k, f) { return window[k] ? Promise.resolve() : new Promise(function (ok, ng) { var x = document.createElement('script'); x.src = 'dojo/' + f + V; x.onload = ok; x.onerror = function () { x.remove(); ng(new Error(f)); }; document.head.appendChild(x); }); }; Sound.unlock(); var nt = window.Yoru && Yoru.turn && Yoru.turn(); if (nt) await nt;
    var j = C.djOf(s), o = el('<div class="ov jgo" style="padding:0;background:#c98d52 url(dojo/img/haikei.webp' + V + ') 12% 62%/cover"></div>'), mu = Bgm.want(), yo = Yomi.auto, a = plainArt(), B = { box: o, dir: 'dojo/', v: V, me: { idle: a.idle, joy: a.joy || a.idle }, sound: function (k) { Sound.play({ put: 'dig', ok: 'get' }[k] || k); } }, back = function () { DJX = null; quit = null; o.remove(); Yomi.auto = yo; Bgm.play(mu); askedAt = T.active; };
    document.body.appendChild(o); Bgm.play(null); Yomi.auto = false; Yomi.stop();
    DJH = {}; var gone = false, Q = { say: 'できた ところは、残るよ。', f: function () { gone = true; DJX = null; Yomi.auto = yo; if (window.Dojo) Dojo.close(); } }; quit = Q;   // 「ホーム」でやめた時
    DJX = function () { var f = quit && quit.dj ? quit : Q; f.f(); back(); if (DJE) DJE(); };   // 夜の終わりで閉じる時
    var one = async function (n, mode) {
      var lv = s.hero.lv, me = scene; quit = { dj: 1, say: 'できた ところは、残るよ。', f: function () { var r = out && out(); Q.f(); if (r) { C.djDone(s, r, mode, today()); log('dojo', n + ' ' + mode, r.solo + '/' + (r.solo + r.help)); } } };
      var out = null, P = { exp: 0, coin: 0 }, pay = function (g) { P.exp += g.exp; P.coin += g.coin; }, r = await Dojo.play(Object.assign({ out: function (f) { out = f; }, dan: n, mode: mode, at: j.at[n], done: !!j.st[n], got: !!j.g && j.g.d === today() && [1, 2, 3, 4, 5, 6, 7, 8, 9].every(function (k) { return j.g.k[n + '×' + k]; }), best: j.tm[n], times: j.st[n] || 1, pay: function (k) { pay(C.djPay(s, n, [k], today())); save(); }, save: function (x) { if (x) j.at[n] = x; else delete j.at[n]; save(); } }, B)), g; if (gone || me !== scene) return; quit = Q; g = C.djDone(s, r, mode, today()); askedAt = T.active; log('dojo', n + ' ' + mode + (r.clear ? ' ok' : ''), r.solo + '/' + (r.solo + r.help)); await save();
      if (P.exp) await ask('経験値 ＋' + P.exp + '　' + coins('＋' + P.coin) + '<div class="sub">1人で 答えられた<br>計算の 分だよ</div>', ['わかった']);
      if (g.waza) await ask('戦いで「' + R.dojo.waza[n - 1] + '」が 使えるよ！' + (s.set.hero && s.set.hero.indexOf('dj' + n) < 0 ? '<div class="sub">「ステータス」の「技を選ぶ」で 入れてね</div>' : ''), ['やったー！']);
      if (s.hero.lv > lv) await grew(lv, true); if (r.next) { nt = window.Yoru && Yoru.turn && Yoru.turn(); if (nt) await nt; if (gone) return; await one(n, r.next); }
    };
    // 小さい子の1回分。記録とごほうびは、当てた瞬間と終わりに書く。見せるのは、まき物の絵と技の名前と、もらったコイン
    var one5 = async function (n) {
      var lv = s.hero.lv, me = scene, out = null, P = { exp: 0, coin: 0 }; quit = { dj: 1, say: 'もらった ものは、のこるよ。', f: function () { var r = out && out(); Q.f(); if (r) { C.h5Done(s, r, today()); log('hako', n, r.solo + '/' + (r.solo + r.help)); } } };
      var r = await Hako5.play(Object.assign({ n: n, out: function (f) { out = f; }, pay: function (k) { var g = C.h5Pay(s, n, k, today()); P.exp += g.exp; P.coin += g.coin; save(); } }, B)), g; if (gone || me !== scene) return; quit = Q; g = C.h5Done(s, r, today()); askedAt = T.active; log('hako', n + (r.clear ? ' ok' : ''), r.solo + '/' + (r.solo + r.help)); await save();
      if (g.waza || P.coin) await ask((g.waza ? '<div style="display:flex;justify-content:center;align-items:center;gap:10px;margin-bottom:6px"><img src="dojo/img/maki.webp' + V + '" alt="" style="width:min(30vw,150px,20vh)"><img src="' + heroArt().attack + '" alt="" style="width:min(34vw,170px,24vh)"></div><b style="font-size:1.3em">' + R.dojo.waza[n - 1] + '</b><br>あたらしい わざだよ！' : 'できたね！') + (P.coin ? '<div style="margin-top:8px">' + coins('＋' + P.coin) + '</div>' : ''), ['やったー！']);
      if (s.hero.lv > lv) await grew(lv, true);
    };
    try { await need('Dojo', 'dojo.js'); if (tiny) await need('Hako5', 'hako5.js');
      if (gone) return; Dojo.open(); for (var hk in DJH) Dojo.pause(hk, true);   // 読み込みの間に止められていたら、止めたまま始める
      while (tiny) { n = await Hako5.home(Object.assign({ st: C.h5Of(s).st }, B)); if (!n) { await T.wait(300); return back(); } await one5(n); if (gone) return; nt = window.Yoru && Yoru.turn && Yoru.turn(); if (nt) await nt; if (gone) return; }
      if (!j.mita) { if (await Dojo.annai(B)) j.setu = 1; j.mita = 1; save(); }
      if (!n && (n = C.djDue(s, today()))) mode = 'check';
      for (;;) {
        if (n === 'a') { j.setu = 1; save(); await Dojo.annai(B); } else if (n) await one(n, mode || 'all'); if (gone) return;
        nt = window.Yoru && Yoru.turn && Yoru.turn(); if (nt) await nt; if (gone) return; mode = ''; n = await Dojo.home(Object.assign({ st: j.st, half: j.at, obi: j.tm, setu: j.setu }, B)); if (!n) break;
      }
    } catch (e) { console.error(e); if (gone) return; back(); await ask('道場を読みこめませんでした。<br>もう一度試してください。', ['わかった']); return; }
    await T.wait(300); back();
  }
  async function djNudge() { if (s.small) return; var x = C.djAsk(s, today()); if (!x) return; save(); if (await ask(x.k === 'due' ? x.n + 'の段を、おぼえているかな？<div class="sub">3問だけだよ</div>' : 'かけ算の ' + x.n + 'の段を、<br>道場で 練習しない？<div class="sub">とちゅうで やめても、続きから できるよ</div>', ['🥋 道場へ 行く', 'あとで']) === 0) await dojo(x.n, x.k === 'due' ? 'check' : 'all'); }
  // 10の どうじょう（dojo/ju.js）。「10から ひく」を1日10問まで。入口は かけ算道場と同じ「知恵の先生」と、1日1回の案内
  function juLoad() { return window.Ju ? Promise.resolve() : new Promise(function (ok, ng) { var x = document.createElement('script'); x.src = 'dojo/ju.js' + V; x.onload = ok; x.onerror = function () { x.remove(); ng(new Error('ju')); }; document.head.appendChild(x); }); }
  // 画面を重ねて f(B, 終わったか) を動かす。「ホーム」・夜の終わりで急に閉じても、声・タイマーを残さない。問題の途中（筆算の助け）でも使うので、前の「やめる時」の動きは残して、もどす
  async function juRoom(f) {
    if (s.small || document.querySelector('.jgo')) return null; Sound.unlock(); var nt = window.Yoru && Yoru.turn && Yoru.turn(); if (nt) await nt;
    var o = el('<div class="ov jgo" style="padding:0;background:#c98d52 url(dojo/img/haikei.webp' + V + ') center 62%/cover"></div>'), mu = Bgm.want(), yo = Yomi.auto, a = plainArt(), was = quit, gone = false, me = scene, X = { out: null, gone: function () { return gone || me !== scene; } }, back = function () { DJX = null; quit = was; o.remove(); Yomi.auto = yo; Bgm.play(mu); askedAt = T.active; };
    DJH = {}; var Q = { say: 'できた ところは、残るよ。', f: function () { if (gone) return; var e = X.out; X.out = null; gone = true; DJX = null; Yomi.auto = yo; if (e) e(); if (window.Ju) Ju.close(); if (was && was.f) was.f(); } }; quit = Q; DJX = function () { Q.f(); back(); };
    document.body.appendChild(o); Bgm.play(null); Yomi.auto = false; Yomi.stop(); X.B = { box: o, dir: 'dojo/', v: V, me: { idle: a.idle, joy: a.joy || a.idle }, sound: function (k) { Sound.play({ put: 'dig', ok: 'get' }[k] || k); } };
    try { await juLoad(); if (X.gone()) return null; Ju.open(); for (var hk in DJH) Ju.pause(hk, true); var v = await f(X); if (X.gone()) return null; X.out = null; await T.wait(200); if (X.gone()) return null; back(); return v; }
    catch (e) { console.error(e); if (X.gone()) return null; X.out = null; if (window.Ju) Ju.close(); back(); await ask('道場を読みこめませんでした。<br>もう一度試してください。', ['わかった']); return null; }
  }
  // 筆算の助け：くり下がりの一の位を、10の箱で1つずつ。終わったら true（最後まで やった）
  function juTasuke(a, b) { return juRoom(async function (X) { var st = null, fin = function (r) { if (r && (r.log || []).length) { C.juTasu(s, a, b, r, today()); log('ju', 'tasuke ' + a + '-' + b, r.ok ? 'ok' : 'stop'); save(); } }, L = []; X.out = function () { fin({ ok: false, log: L }); }; st = await Ju.tasuke(Object.assign({ a: a, b: b, kotae: function (e) { L.push(e); } }, X.B)); if (X.gone()) return false; X.out = null; fin(st); return st.ok; }); }
  // dy＝始めた日。とちゅうで日付がかわっても、始めた日の分として最後まで数える
  function juDojo(go) { return juRoom(async function (X) {
    for (;;) {
      var j = C.juOf(s), n = C.juNow(s, today()), ta = j.ms && [j.ms.a, j.ms.b], v = go ? n.mode && (n.mode === 'check' ? 'ch' : 'ju') : ''; go = 0;
      if (!v) v = await Ju.home(Object.assign({ kai: n.kai, kyou: !n.mode && (n.max < 3 || j.d === today()), due: n.mode === 'check', ta: ta && Ju.can(ta[0], ta[1]) ? ta : null }, X.B)); if (X.gone() || !v) return;
      if (v === 'ta') { var L = []; X.out = function () { if (L.length) C.juTasu(s, ta[0], ta[1], { ok: false, log: L }, today()); }; var h = await Ju.tasuke(Object.assign({ a: ta[0], b: ta[1], kotae: function (e) { L.push(e); } }, X.B)); if (X.gone()) return; X.out = null; if (h.log.length) C.juTasu(s, ta[0], ta[1], h, today()); if (h.ok) delete j.ms; await save(); continue; }
      var dy = today(); n = C.juNow(s, dy); if (!n.mode) continue; var mode = n.mode, P = { exp: 0, coin: 0 }, lv = s.hero.lv, now = null, end = function (r) { C.juDone(s, r, mode, dy); log('ju', mode + (r.clear ? ' ok' : ''), r.solo + '/' + (r.solo + r.help)); };
      X.out = function () { var r = now && now(); if (r) { r.stop = true; end(r); } };
      var r = await Ju.play(Object.assign({ mode: mode, at: j.at, max: n.max, kai: n.kai, out: function (f) { now = f; }, dekita: n.dekita.slice(), save: function (at, q) { var g = C.juSave(s, at, mode, q, dy); P.exp += g.exp; P.coin += g.coin; save(); } }, X.B)); if (X.gone()) return; X.out = null; end(r); await save();
      if (P.exp) await ask('経験値 ＋' + P.exp + '　' + coins('＋' + P.coin) + '<div class="sub">1人で できた<br>計算の 分だよ</div>', ['わかった']); if (X.gone()) return;
      if (s.hero.lv > lv) await grew(lv, true); if (X.gone()) return; var nt = window.Yoru && Yoru.turn && Yoru.turn(); if (nt) await nt; if (X.gone()) return;
    }
  }); }
  function juCan(p) { return p[0] > 10 && p[0] < 1000 && Math.floor(p[0] / 10) % 10 > 0; }   // Ju.can と同じ（ju.js を読む前に決めるため）
  async function juNudge() { if (s.small) return; var k = C.juAsk(s, today()); if (!k) return; save(); if (await ask('<img alt="" src="img/kawatta/ju.webp' + V + '" style="display:block;margin:0 auto 8px;max-width:min(100%,300px);max-height:30vh;border-radius:12px">' + (k === 'due' ? '「10から ひく」を、<br>おぼえているかな？' : k === 'miss' ? 'ひき算が 楽になる<br>「10の どうじょう」に 行かない？' : 'きょうの<br>「10の どうじょう」に 行く？') + '<div class="sub">' + (k === 'due' ? '3問だけだよ' : '10問まで。とちゅうで やめても、続きから できるよ') + '</div>', ['📦 行く', 'あとで']) === 0) await juDojo(1); return 1; }
  // 今日の分が全部できた。はじめの画面はいつもと同じで、「できた！」の印だけを足す（別の「おしまい」の画面は出さない）
  function allDone() { if (!s || !s.friend) return false; var o = s.ow; return !!(o && o.end && o.d === today() && !C.owPaper(s, today()) && !mine()); }
  // その日の紙（宿題・課題・問題集）を食べさせるまで、遊びを始めない（小学生だけ。本人の決定 12-28「絶対」）。s.km＝{ d: 食べさせた日, why: 'oya'＝大人が紙なしで開けた }
  // まだ解いていない紙が残っている時だけは「宿題を始める」から遊べる（解き終わったら、また紙が要る）。読めない時・電波の無い時も開けない。開けられるのは大人（おうちの方へ）だけ。小さい子・大人の記録は止めない。止める所は title の「あそぶ」・resume・field の3つ
  function papery() { if (!s || !s.friend || s.small || s.oya || !s.opt || s.opt.nokami) return false; var x = NM.filter(function (y) { return y.id === GameSave.id(); })[0]; return !!(s.pack && s.pack.g || x && /^g\d$/.test(x.k)); }   // 紙を食べさせて遊ぶ子（小学生）か
  function needPaper() {
    if (!papery()) return false;
    var J = mine(); if (!(J && (Yomu.left() || Yomu.of('ok').some(function (p) { return !p.own; }))) && kugiriTome()) return true; if (s.km && s.km.d === today() || J && (Yomu.left() || Yomu.of('ok').some(function (p) { return !p.own; }))) return false; if (hima()) return false; return !paperLeft();   // 前の日の紙の残りを今日直して もらった時間は、今日の紙が無くても遊べる。前の日の残り時間だけでは、始められない
  }
  function fed(why) { if (!s || s.km && s.km.d === today()) return; s.km = { d: today(), why: why || '' }; save(); }
  document.addEventListener('visibilitychange', function () { if (document.hidden || !s || document.querySelector('.ov,.talk')) return; if ($('#fd') && !(inEv && inEv()) && needPaper() || $('.ttl:not(.nmt) #tr') && !!$('.kmn') !== needPaper()) title(); });   // 前の日から開いたままの時
  // 残っている宿題があるか。数えるのは、食べた紙・届いた紙で、まだ解いていない物だけ。前の日の紙のまちがい直し（復習）しか無い日は、k が 'free' のまま＝宿題は無い（復習は、ふだんの戦いにまざって出る）
  function hwLeft() { return !!mine() || paperLeft(); }
  function paperLeft() { if (!s.pack) return false; var o = C.owDay(s, today()); return o.end ? !!C.owPaper(s, today()) : o.k === 'pk' && C.owNow(s, today()).length > 0; }
  function hwOld() { var o = s.ow, p = !mine() && o && o.k === 'pk' && !o.end && C.packOf(s).filter(function (q) { return q.id === o.p; })[0]; return !!p && !p.hon && p.d < today(); }   // 前の日からの紙の残りか（今日の宿題に見えないように、ボタンの字を変える）
  // 小学生の大きいボタンは「宿題を食べさせる」1つ（本人の希望）。残っている宿題がある日は、同じ場所が「宿題の続き」になる。宿題がない日は、下の小さいボタンで今までどおり遊べる。はじめての子と、宿題のない小さい子は「あそぶ」のまま
  // 「冒険へ出る」ボタンの絵。その子の主人公と仲間が草原にいる絵で、字が読めなくても分かるようにする（12-27 本人）。冒険へ出るボタンには、どの画面でもこれを付ける
  function boken() { var h = plainArt(), a = friendArt(s.friend); return '<i class="bkn" aria-hidden="true" style="background-image:url(' + scenery('kusa') + ')"><img class="' + (isGirl() ? 'gi' : 'he') + '" src="' + h.idle + '" alt=""><img class="fr' + (a.flip ? ' fl' : '') + '" src="' + a.idle + '" alt=""></i>'; }
  var LMI = '';
  function leadMi() {                            // はじめの画面を開いたまま、読み直しが始まった・終わった（電波がもどった等）時は、ボタンと案内を出し直す
    var g = $('.title:not(.nmt) .gos'); if (!g || !s || !s.friend || s.small || !$('#tr', g)) return; if (LMI !== leadK()) lead();
  }
  function leadK() { return scene + '|' + needPaper() + '|' + !!(mine() && Yomu.left()) + '|' + hwLeft(); }
  function lead() {
    var g = $('.title:not(.nmt) .gos'), go = $('#go'), tr = $('#tr'), hw, L; if (g && go && s && s.friend && s.small && !$('.bkn', go)) go.insertAdjacentHTML('beforeend', boken()); if (!g || !go || !tr || !s || !s.friend || s.small) return;
    LMI = leadK(); var nd = needPaper(); hw = !nd && hwLeft() && !himaGo(); L = (s.live || {}).k; var big = hw || !nd && (allDone() || s.km && s.km.d === today()) ? go : tr, sml = big === go ? tr : go;
    var kd = $('.fam', g); if (kd) kd.after(big); else g.prepend(big); big.classList.add('go'); $('.sb1', g).prepend(sml); sml.classList.remove('go'); go.classList.toggle('hw', hw);
    var dn = $('.dne', g); if (dn && !allDone()) dn.remove();   // 紙が端末から読める前は、残りがあっても「できた」に見える。読めた後に合わせる
    var kn = $('.kmn', g); var tm = nd && kugiriTome(); go.hidden = nd && !tm; g.classList.toggle('tome', tm); if (kn) kn.remove();   // 区切りの後は「あそぶ」も出す。押すと、区切りの画面（次に何をするかの絵）へもどる
     if (nd) { var mk = Yomu.job() && Yomu.job().w === GameSave.id() ? Yomu.of('ng').filter(Yomu.matsu) : [], ml = mk.some(function (p) { return p.lim; }); big.after(el('<div class="kmn' + (mk.length ? ' mada' : tm ? ' tm' : '') + '">' + (mk.length ? '撮った写真 ' + mk.length + 'まいは、とってあるよ。<br>' + (ml ? '明日 モンタマを開くと、読むよ。' : 'あとで、また読むね。') : '宿題や問題集の紙を食べさせると、<br>冒険が始まるよ！') + '</div>')); }
    else if (mine() && Yomu.left()) { big.after(el('<div class="kmn mada">今、紙を 読んでいるよ。</div>')); }   // 待っていた写真を、自動で読み直している間（始まり・終わりは、下の leadMi が見て出し直す）
    $('span', go).textContent = !hw ? 'あそぶ' : L && L !== 'pk' && L !== 'battle' ? '続きから' : hwOld() ? '前の宿題の続き' : s.pack && s.ow && s.ow.d === today() && s.ow.n ? '宿題の続き' : '宿題を始める'; if (hw) { go.dataset.ic = '📝'; if ($('.bkn', go)) $('.bkn', go).remove(); } else if (!$('.bkn', go)) go.insertAdjacentHTML('afterbegin', boken()); if (!nd && himaGo()) $('span', go).appendChild(el('<small>' + mtFun() + '</small>'));
  }
  // その日の紙をまだ食べさせていない時も、自分の家にだけは入れる（本人 2027-01-01 のカード「紙がまだでも家は入れる」）。歩く・建てるはできて、ブロックは問題と引きかえ（zaiPop。前の紙の問題が残っていれば それ、無ければ紙を撮る）。家を出ると、はじめの画面へもどる（field の needPaper）
  // 途中の遊び（戦いなど）の続きは s.liveK に取っておき、家を出た時にもどす（EV.tochi）
  function ieBtn() {
    var g = $('.title:not(.nmt) .gos'), b = $('#ie'), can = !!(g && ieOk() && needPaper()); if (b && !can) b.remove(); if (!can || b) return;
    b = el('<button id="ie"><img src="img/tochi.webp" alt="">自分の家</button>'); $('.sb1', g).prepend(b); b.addEventListener('click', function () { ieGo(b); });
  }
  function ieOk() { return !!(s && s.friend && s.seen.intro && s.hero.grade); }   // 自分の家に入れる子か（冒険を始めている子）
  async function ieGo(b) {
      if (b.disabled) return; b.disabled = true; var me = scene; try { Sound.unlock(); Sound.play('tap'); if (await neru()) return; if (Yoru.late()) return await talk([['もうすぐ おやすみの 時間だよ。', 'また あとで あそぼうね。']]); if (me !== scene) return;
      var e = FM.F.ev.filter(function (x) { return x.kind === 'tochi'; })[0]; if (s.live && s.live.k !== 'tochi') s.liveK = s.live; show('<div class="scr"></div>'); var m2 = scene; await EV.tochi(e); if (m2 === scene) title(); } finally { b.disabled = false; }
  }
  // 宿題が無い日に、記録から作った紙を子どもが自分で出す（dasu.js）。小学1〜3年だけ。宿題が残っている間と、夜は出さない
  function dasuBtn() {
    var g = $('.title:not(.nmt) .gos'), b = $('#ds'), can = !!(g && s && s.friend && !s.small && !s.oya && s.pack && s.pack.g >= 1 && s.pack.g <= 3 && !hwLeft() && needPaper()); if (b && !can) b.remove(); if (!can || b) return;
    b = el('<button id="ds" data-ic="🖨️">問題を出す<small>紙が無い時</small></button>'); $('.sb1', g).prepend(b); b.addEventListener('click', async function () { if (await neru()) return; Sound.unlock(); Sound.play('tap'); Dasu.open({ s: s, kid: GameSave.id(), day: today(), save: save, tap: function () { Sound.play('tap'); }, close: function () { if ($('.ttl')) title(); } }); });
  }
  var HELD = null;                               // 読み直す前に出ていた、まだ答えていない問題。続きの1問目で同じ問題を出す（メモもそのまま残る）
  Sasoi.start({ s: function () { return s; }, R: function () { return R.memo; }, save: function () { save(); }, still: function () { return !!s.opt.still; }, sound: function () { return s.opt.sound !== false; }, on: function () { return !s.small && s.hero.grade >= R.memo.grade; } });   // 計算メモの使い方のさそい（memo_sasoi.js）
  Yajirushi.start({ s: function () { return s; }, save: function () { save(); }, KY: KY, still: function () { return !!s.opt.still; }, tap: function () { Sound.play('tap'); }, ok: function () { Sound.play('get'); }, ng: function () { Sound.play('put'); }, say: function (t) { if (s.opt.sound !== false && Yomi.ok()) Yomi.say(t.replace(/[一-龥]+《([^》]+)》/g, '$1')); }, quiet: function () { if (Yomi.ok()) Yomi.stop(); } });
  Memo.keep = function (m) { if (!s) return; if (m) s.memo = m; else delete s.memo; save(); };
  async function resume(back) { if (await neru()) return;   // back＝新しい版に替わって、遊びの続きへ戻る時
    if (needPaper() && mine() && await owDone()) return; if (furiMada() && await owDone()) return; if (kugiriTome()) return kugiriShow(s.ow, s.furi); if (needPaper()) return title();   // 食べている間に全部読み終わって、どれも宿題にならなかった時は、だまってはじめの画面へ戻さず、わけを知らせる（めいろの紙なら始める）
    if (C.adv(s) && s.small.mv) return advStart(); if (back === true) KWS = false; if (await kawatta()) return;
    if (back !== true && introDue()) { var im = scene; await intro(); if (im !== scene) return; }   // 冒険は、「あそぶ」・名前・宿題・紙の丸つけの どこから始めても、必ずここを通る
    var L = s.live; HELD = L && L.q ? { k: L.k, q: L.q } : null; if (s.cave && !s.cave.over) return dungeon(); if (!L) return field();
    if (L.k === 'san') return san(); if (L.k === 'pk') { await Yomu.load(); delete s.live; quiet = 0; return field(); } if (L.k === 'train') return train(L); if (L.k === 'dig' && s.dig[L.n]) return dig(L.n); if (L.k === 'build' && !(L.id && s.homes[L.id])) return building(L.id, L.n, L.plan, L.cells);
    if (L.k === 'kyo' && !(Date.now() - L.t < 600000)) { delete s.live; return field(); } if (L.k === 'kyo') { show('<div class="scr"></div>'); return kyo(); }
    if (L.k === 'mini' || L.k === 'race' || L.k === 'tochi') { var e = FM.F.ev.filter(function (x) { return x.kind === L.k; })[0]; if (e) { show('<div class="scr"></div>'); return EV[L.k](e, L); } }
    if (L.k === 'battle' && L.v === V && (L.wild || L.n >= s.clear || (L.n === C.last && C.door(s).open && L.foes[L.idx || 0] === C.bossId(s)))) {   // 2章からの大ボスは、進んだ数（clear）がもう大ボスのマスを越えているので、別に見る
      SOTO = L.so || null;   // 版が変わっていたら、計算が合わないことがあるので 戦いの前から
      if (await battle(L.n, L.foes, L.idx, L.wild, L.B) !== 'win') return; quiet = 0; if (SOTO) SOTO.got = C.sotoWin(s, SOTO.b); if (!L.wild && L.n < s.clear) return done(L.n); await save();
    }
    return field();
  }
  var LIVE = { battle: '戦いの途中から', san: '3問だけの途中から', pk: '宿題の途中から', train: '特訓の途中から', dig: '石ほりの途中から', build: '家作りの途中から', mini: 'せかいの とびらから', race: 'レースから', tochi: '自分の家から', kyo: 'みんなでバトルから' };
  // ---- 写真から作った問題（宿題など。中身は pack.js、どれを出すかは core.js の C.packDue） ----
  function packBtn() {                           // タイトルの入口。届いた問題が残っているときだけ出す
    var g = $('.title:not(.nmt) .gos'), b = $('#pk'), n; if (EAT && s && /^yomu/.test(EAT)) return void feedNow(); if (EAT && s && Pack.all().length) return void feed(); late(); if (g && s && !s.friend) return fastBtn(g); if (!g || !s) return; lead(); dasuBtn(); ieBtn(); if (b) b.remove(); if (needPaper() || himaGo()) return; if (!s.pack || !C.packOf(s).length) return;   // 宿題が出るのは、この端末で撮った紙と、学校の学年が同じ紙だけ。学年のちがう紙（きょうだいの紙）も、学年が分からない子にも、知らせも出さない
    papers().forEach(function (p) { TOLD[GameSave.id() + p.id] = 1; });
    n = s.pack ? C.owDay(s, today()).end ? nextN() : s.ow.k === 'pk' ? s.ow.left : 0 : 0; if (s.pack && !n) return;                    // 今日の問題は、ボタンにしないで、太陽神の絵と残りの数だけを見せる（「あそぶ」を押すと、その問題が出る）
    var go = $('#go'), nt = s.pack ? 'あと' + n + '問' : '宿題が届いた！', in1 = go.classList.contains('hw'); if (in1) $('span', go).appendChild(el('<small>' + nt + '</small>'));   // 数は、押すボタンの中に書く（lead が字を入れ直すので、二重にはならない）
    $('.sb1', g).before(el('<div id="pk" class="tyg"><img src="' + TY.obi(hiN()) + '" alt="">' + (in1 ? '' : '<b>' + nt + '</b>') + '</div>'));
  }
  // だれの宿題か。名前のボタンがあればその名前、無ければ主人公の名前（どちらも端末の中だけ）
  function whose() { var x = NM.filter(function (y) { return y.id === GameSave.id(); })[0]; return '<span class="noruby">' + esc(x ? x.n : s.hero.name) + '</span>'; }
  // まだデータが無い端末に、使う子（名前のボタン）と同じ学年の宿題が届いている時：1回押すと1問目まで進む。主人公や名前は、後で決める（s.seen.fast）。だれが使うか分からない端末には出さない
  function fastBtn(g) {
    var kid = NM.filter(function (x) { return x.id === GameSave.id(); })[0], kg = kid ? +(/^g(\d)$/.exec(kid.k) || [])[1] || 0 : 0;
    if ($('#pk') || !kg || !Pack.all().some(function (p) { return !p.w && p.g === kg; })) return; var b = el('<button id="pk">宿題を始める</button>'); g.insertBefore(b, g.firstChild);
    b.addEventListener('click', async function () {
      Sound.unlock(); Sound.play('tap'); var me = scene;
      C.osusume(s, 'g' + kg, !!kid.c, Chiisai); s.friend = A.starters[0].id; s.friends = [s.friend]; s.seen.fast = 1; log('start', 0); apply(); gradeSet(); await dressUp(); await save(); if (me === scene) homework();
    });
  }
  // 前の版（?v=248 まで）で作って、届け忘れた問題（draft）。ここから食べられるようにする
  function late() { var here = '.title:not(.nmt) .gos', g = $(here); if (g && !$('#lt')) Pack.get('draft').then(function (d) { if (!d || !d.q || !d.q.length || g !== $(here) || $('#lt')) return; var b = el('<button id="lt">作った問題が 残っています<small>押すと、食べて始まる（' + d.q.length + '問）</small></button>'); b.addEventListener('click', async function () { b.disabled = true; var D = today(), id = 't' + D.slice(2).replace(/-/g, '') + ('00000' + Math.floor(Math.random() * 16777216).toString(16)).slice(-6); await Pack.add({ id: id, d: D, g: d.g, t: QuizKyouka.plain(d.t || '').slice(0, 24) || '宿題', q: d.q }); await Pack.put('draft', null); EAT = id; feed(); }); g.insertBefore(b, g.firstChild); }).catch(function () {}); }
  // 宿題を撮るページへ。だれの宿題か（記録の番号）を渡す。学校の学年は、紙の判定に使うので、まだなら先に聞く
  async function toToru() {
    var me = scene; if (!s.friend) return ask('先に「はじめる」で、仲間を選んでね。', ['わかった']); if (navigator.onLine === false) return ask('電波が つながっていないよ。<br>おうちの人に 言ってね。', ['わかった']); gradeSet(); if (!s.pack && !s.small && await year(true) === null) return; await save(); if (me !== scene) return; var x = NM.filter(function (y) { return y.id === GameSave.id(); })[0]; Namae.pick({ id: GameSave.id(), k: x && x.k, g: s.small ? 0 : s.pack && s.pack.g || 0 }); location.href = 'toru/#w=' + GameSave.id();   // # にも入れる（カメラの間に、スマホがページを閉じてしまっても分かるように）
  }
  // 名前のボタンの子の、学校の学年（g1〜g4）。分かっていれば、学年は聞かず、記録の学年も合わせる
  // 学年を後から変えた時（外から・設定の画面）は、名前のボタンの側の学年も合わせる。合わせないと、次の gradeSet で前の学年にもどる
  async function nameFit(calm) {
    var id = GameSave.id(), k = s.small ? s.small.age >= 5 ? 'y5' : 'y3' : s.pack && s.pack.g ? 'g' + s.pack.g : ''; if (!R.osusume[k] || !NM.some(function (x) { return x.id === id && (x.k !== k || calm != null && !!x.c !== !!calm); })) return;
    var l = NM.map(function (x) { return x.id === id ? Object.assign({}, x, { k: k, c: calm != null ? !!calm : x.c }) : x; }); try { await Namae.put(l); NM = l; } catch (e) { console.error(e); }
  }
  function gradeSet() { var x = NM.filter(function (y) { return y.id === GameSave.id(); })[0], g = x && +(/^g(\d)$/.exec(x.k) || [])[1] || 0; if (!g || s.small) return; if (!s.pack) s.pack = { g: g, st: {} }; else s.pack.g = g; }
  var ASOBI = null;                              // 取り込みページから来た（../#asobi=種類&lv=段）。撮った紙と同じ種類の、指で遊ぶ遊びを始める（yubi.js）
  async function year(any) { var me = scene, i = await ask('学校では何年生？<div class="sub">その学年の宿題の問題が出る。</div>', [1, 2, 3, 4, 5, 6].map(function (g) { return g + '年生'; }).concat(any ? ['小学生ではない'] : []), 'yr'); if (me !== scene) return null; s.pack = { g: (i + 1) % 7, st: {} }; await save(); return me === scene ? s.pack.g : null; }
  // 取り込んだ直後：撮る前に選んだ子（&w=）のデータで、そのまま食べて始める。w が無い（ほかの端末で撮った）ときは、だれが食べるかを選ぶ
  async function feed() {
    var a = String(EAT).split('&w='), id = a[0], w = a[1], P, L, i = 0, k, me = scene; EAT = false; P = Pack.all().filter(function (p) { return p.id === id; })[0] || Pack.all().slice().sort(function (a, b) { return a.d < b.d ? 1 : -1; })[0];
    try { L = (await GameSave.all()).filter(function (x) { return x.v.friend && (w ? x.id === w : OWN && OWN !== '*' ? x.id === OWN : !x.v.small && !x.v.oya); }).sort(function (a, b) { return (b.v.at || 0) - (a.v.at || 0); }); } catch (e) { console.error(e); return packBtn(); } if (me !== scene || !L.length) return packBtn();
    var nm = function (x) { var n = NM.filter(function (y) { return y.id === x.id; })[0]; return n ? '<span class="noruby">' + esc(n.n) + '</span>' : esc(x.v.hero.name) + ' レベル' + x.v.hero.lv; }; if (L.length > 1) { i = await ask('だれが食べる？<div class="sub">選ぶと、すぐ始まります。</div>', L.map(nm).concat('今はやめる'), 'list'); if (me !== scene) return; if (i >= L.length) return packBtn(); }
    k = L[i]; if (k.id !== GameSave.id()) { await swap(k, L); me = scene; }
    s.pack = s.pack || { g: P.g, st: {} }; (s.pack.own = s.pack.own || {})[P.id] = Date.now(); await save(); if (me !== scene) return;   // 学年の設定がちがっても、この子に出す。いちばん先に出す
    C.owEat(s, today(), P.id); if (C.owNow(s, today()).length) homework(); else packBtn();
  }
  async function swap(k, L) { KIDS = L; GameSave.use(k.id); s = k.v; rested = false; await copyOld(s); fix(s); apply(); await dressUp(); title(); }   // その子の記録に替える
  // 撮ってすぐ来た（../#yomu=1&w=記録の番号）。読み終わるのを待たずに、食べて始める（読むのは yomikomi.js）
  async function feedNow() {
    var was = EAT, w = String(EAT).split('&w=')[1], me = scene, L, k, J; EAT = false; J = await Yomu.load(); L = await GameSave.all(); k = L.filter(function (x) { return x.id === w && x.v.friend; })[0]; if (me !== scene) { EAT = was; return packBtn(); }   // 待つ間に画面が替わったら、替わった先でやり直す
    if (!J || !k || J.w !== w) return packBtn();
    if (w !== GameSave.id()) await swap(k, L); homework(null, J);
  }
  // 読めた紙を、撮った子の宿題に入れる。ゲームのほかの画面にいる間も、裏で入れておく（消えないように）
  // 早く寝た次の日は少し強い（neru.js）。その日はじめて「あそぶ」を押した時に、1回だけ聞く。画面が変わったら true
  function neOpt() { var a = friendArt(s.friend), st = C.stage(s, s.friend) < 2 && ART.starters[s.friend], o = { joy: a.joy, idle: a.idle, nemu: st && st.nemu, flip: a.flip, name: esc(C.nameOf(s, s.friend)), coin: ART.item.coin, small: !!s.small, tap: function () { Sound.unlock(); Sound.play('tap'); } }; return o; }
  // おうちの人が確かめた知らせ（s.neT）を、1回だけ出す
  var NTL = 0;
  async function neTell() { var z = s, t = s && s.neT; if (!t || !window.Neru || NTL || Yoru.on()) return; NTL = 1; try { Sound.play(t.v === 'y' ? 'get' : 'tap'); await Neru.told(neOpt(), t.v, t.c); if (z.neT === t) delete z.neT; if (z === s) await save(); } finally { NTL = 0; } }   // 「わかった」を押すまでは、残しておく
  async function neru() {
    var d = today(), me = scene; C.neNow(s, d); await neTell(); if (me !== scene) return true; if (!window.Neru || !Neru.live() || !C.neDue(s, d)) return false;
    var o = neOpt(), k = await Neru.ask(o); if (me !== scene) return true; var r = C.neSet(s, k, d); await save(); if (me !== scene) return true; if (r.coin) Sound.play('get'); await Neru.show(o, r); return me !== scene;
  }
  // 撮った時の「これでいい」で確定している（本人 12-28）。読めた紙は、聞き直さずに入れる
  function claim() {
    var J = Yomu.job(), n = 0; if (!J || J.all || !s || !s.friend || GameSave.id() !== J.w) return; Yomu.of('ok').forEach(function (p) { var k; if (p.own || p.sk && !window.Gakkou) return; if (p.m5) { p.own = 1; return; } k = Pack.all().filter(function (x) { return x.id === p.id; })[0]; if (!k) return; s.pack = s.pack || { g: s.small ? 0 : k.g, st: {} }; (s.pack.own = s.pack.own || {})[p.id] = Date.now(); if (p.jd) s.pack.ez = p.jd.easy ? (s.pack.ez || 0) + 1 : 0; p.own = 1; TOLD[GameSave.id() + p.id] = 1; n++; });   // 学年の設定がちがっても、この子に出す
    if (n) { fed(); save(); Yomu.keep(); }
  }
  var EAT = false, AUTO = false;                 // AUTO＝読めた問題を見て「食べさせる」を押したばかりなので、「紙をあげる」はもう聞かない
  // EAT＝取り込みページから来た（../#taberu=番号&w=記録の番号）。問題が出せるようになったら、そのまま始める
  // まだ食べていない、新しい宿題の紙（s.ate＝食べたまとまりの番号）
  function papers() { var l = []; C.packDue(s, today()).forEach(function (q) { if (q.o === 0 && (s.ate || []).indexOf(q.p.id) < 0 && l.indexOf(q.p) < 0) l.push(q.p); }); return l; }
  // モンスターが紙をガブッと食べて、力がわいて、問題が始まる。押すまで始まらない。食べ終わったら true（絵は taberu.js）
  async function eat(L, n, img) {              // img＝撮った紙の写真（まだ読んでいる途中。n は 0）
    var fa = { idle: TY.src('kie'), attack: TY.src('aku0'), mouth: [0.59, 0.467], front: 1 }, soft = s.opt.calm || s.opt.low, lv = s.live, me = show('<div class="top"><div class="me" style="font-size:22px">宿題が届いた！</div>' + BK + '</div><div class="dojo tbd" style="background-image:url(' + scenery() + ')"></div><div class="cmd tbc"></div>'), cmd = $('.cmd'), t = Taberu.put($('.tbd'), { idle: fa.idle, open: fa.attack, flip: fa.flip, wd: fa.wd, mouth: fa.mouth || ART.monster.mouth, front: fa.front, still: T.still, img: img }), m = $('.tbm', t.el), sx = fa.flip ? 'scaleX(-1) ' : '', dx = fa.flip ? -1 : 1, i;
    var say = function (a, b) { cmd.innerHTML = '<div class="hd"><span class="grow">' + a + '</span></div><div class="tbt">' + b + '</div>'; }, gone = function () { return me !== scene; };
    on('#bk', home); TY.sora($('.tbd'), 0); load(['aku0', 'aku3'].map(TY.src)); Bgm.play('study'); if (lv) s.live = lv;   // 戦いの途中で紙を足しても、食べた後に続きへもどれるように（show が消す）
    var au = AUTO; AUTO = false; say('火が 消えて、ねむいよ…。その紙、食べたいな。', au ? '<p>本物の紙は、なくならないよ。</p>' : '<button class="go" id="ag"><i class="tbi">' + Taberu.SHEET + '</i>紙をあげる</button><p>' + (s.opt.calm ? '5秒くらい、紙を食べるまねをする。大きな音は出ない。<br>' : '') + '本物の紙は、なくならないよ。</p>');
    await new Promise(function (ok) { if (au) T.wait(900).then(ok); else on('#ag', ok); }); if (gone()) return false;
    say(L.slice(0, 2).map(function (p) { return KY(p.t); }).join('、') || '宿題', '<p>いただきます！</p>'); t.open(true); t.motsu(); if (!T.still) await T.wait(420); if (gone()) return false;
    for (i = 1; i <= 2; i++) {                   // 1口目・2口目：体を引いて、とびつく
      t.open(true); await T.anim(m, [{ transform: sx + 'none' }, { transform: sx + 'translateX(-9%) scale(1.06,.94)' }].map(function (k) { k.transform = k.transform.replace('scaleX(-1) none', 'scaleX(-1)'); return k; }), 330, { fill: 'forwards' }); if (gone()) return false;
      t.say('ガブッ！'); t.eat(i / 3); Sound.play(soft ? 'put' : 'dig'); t.face(TY.src(i === 1 ? 'aku0' : 'aku3')); t.open(false); TY.sora($('.tbd'), i); await T.anim(m, [{ transform: sx + 'translateX(-9%) scale(1.06,.94)' }, { transform: sx + 'translateX(15%) scale(1.16)', offset: .35 }, { transform: sx + 'scale(1)' }], 460, { fill: 'forwards' }); if (gone()) return false; t.say('');
    }
    t.open(true); await T.wait(380); if (gone()) return false;
    if (s.opt.calm || T.still) { t.eat(1); t.say('ガブッ！'); Sound.play('put'); await T.wait(700); }   // 落ち着いて遊べる設定・動きを止める設定では、画面を包む口は出さない
    else {                                       // 3口目：ブロックの歯の大きな口が、画面ごとガブッ
      var J = Taberu.jaw(t.el), Z = ['translateY(-105%)', 'translateY(105%)'], cl = function (a, b, ms, e) { return Promise.all(J.map(function (j, k) { return T.anim(j, [{ transform: a ? 'none' : Z[k] }, { transform: b ? 'none' : Z[k] }], ms, { fill: 'forwards', easing: e }); })); };
      await cl(0, 1, 210, 'cubic-bezier(.7,0,1,.6)'); if (gone()) return false; t.eat(1); t.say('ガブッ！！'); Sound.play(soft ? 'put' : 'big'); T.anim($('.tbd'), [0, 9, -7, 5, -3, 0].map(function (y) { return { transform: 'translateY(' + y + 'px)' }; }), 300); await T.wait(620); if (gone()) return false; t.say(''); t.open(false); await cl(1, 0, 260, 'ease-out'); if (gone()) return false; J.forEach(function (j) { j.remove(); });
    }
    t.face(TY.src('aku3')); TY.sora($('.tbd'), 3); t.say(''); Sound.play(soft ? 'get' : 'charge'); say('ごちそうさま！ 火が ともった！', n ? '<p class="tbn">問題が ' + n + '問 出てくるよ！</p><p>解くたびに、火が ふえて、明るくなるよ。</p>' : '<p class="tbn">' + TY.n + 'が 紙を 読んでいるよ！</p><p>読めたら、宿題の問題が 出てくるよ。</p>'); (s.ate = s.ate || []).push.apply(s.ate, L.map(function (p) { return p.id; })); s.ate = s.ate.slice(-60); save();
    if (!s.opt.calm && !T.still) { var r = el('<div class="tbr"></div>'); t.el.insertBefore(r, t.el.firstChild); T.anim(r, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.3)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(20deg)', offset: .3 }, { opacity: .8, transform: 'translate(-50%,-50%) scale(1.05) rotate(50deg)' }], 1700, { fill: 'forwards' }); T.anim(m, [{ transform: sx + 'scale(1)' }, { transform: sx + 'scale(1.22)', offset: .25 }, { transform: sx + 'scale(1.12)' }], 600, { fill: 'forwards' }); }
    await T.wait(1700); return !gone();
  }
  // ---- 宿題と冒険 ---- 紙を食べたら、今までの冒険の続き（地図・ダンジョン・戦いの途中）へ出る。地図では、数歩あるくと宿題のモンスターが出て、その戦いの問題が紙の問題になる。全部解くと終わり。宿題のための別の画面は作らない（本人 12-27・12-29「同じゲームに揃えて」）
  // 撮ったばかりの紙（yomikomi.js）は、読み終わるまでの間、その子の段の計算で先に戦い、読めた紙から順に足す
  // told＝電波を待っている紙（知らせ済み）。それだけの時は、宿題が無いのと同じに扱う。HOLD＝ほかの子の記録を直している間
  var HOLD = 0, MHW = null;   // MHW＝モンスターハウスに払って、保存できたか まだ分からない子（tochi の monsterHouse）
  function mine() { var J = Yomu.job(); return J && !J.all && s && !HOLD && J.w === GameSave.id() && Yomu.list().some(function (p) { return !p.told || p.st !== 'ng'; }) ? J : null; }
  function eaten(J) { var o = s.ow; return !!(o && o.k === 'pk' && !o.end && o.d === today() && J.p.some(function (p) { return p.in && (o.p === p.id || (o.b || []).indexOf(p.id) >= 0); })); }
  // 宿題がまだある（読んでいる途中の紙、判定で止まった紙の知らせも）
  function hwOn() { if (!s || !s.friend) return false; if (mine()) return true; return !!s.pack && !C.owOver(s, today()) && !C.owDay(s, today()).end && s.ow.k === 'pk' && C.owNow(s, today()).length > 0; }
  function advOk() { return s.hero.grade && s.seen.intro; }   // 冒険を始めている子
  // 読めた紙を、遊びを止めずに宿題へ足す（撮る→食べる→遊ぶ の一本道。本人 12-28「撮影の戻り物やめてください」）。窓は出さず、地図にいる時だけ短く知らせる。問題を解いている間は待ち、次の問題から宿題に替わる
  // QB＝今出ている問題の箱（quizBox が入れる）。まとまりが端末から読めない紙は、残した写真からもう一度読む
  // TOJI＝まちがえたまま 問題を閉じた時（もどる・にげる）に1回だけ呼ぶ。たまごの授業のさそいの元になる（core.js の jgMiss の now）
  var QB = null, SOAK = null, TOJI = null;
  function tojiru() { var f = TOJI; TOJI = null; if (f) f(); }
  function solving() { return !!(QB && QB.isConnected); }
  function more1() { return !!mine() && Yomu.of('ok').some(function (p) { return !p.in; }); }
  function soak() { return SOAK || (solving() || !advOk() || !more1() ? Promise.resolve() : SOAK = (function w(n) { return soak1().then(function () { if (n && !solving() && more1()) return w(n - 1); }); })(9).catch(function (e) { console.error(e); }).then(function () { SOAK = null; })); }
  function kaita1(p) { return !!p.sk || !!p.mk && Array.isArray(p.mt) && p.mt.some(function (o) { return o.st !== -1; }); }   // 紙に答えを書いた物：学校の宿題と、「できた！」で撮って、書いた答えが1つでも読めた紙
  async function soak1() {
    var J = mine(), D = today(), n0, got, n, l = Yomu.of('ok').filter(function (p) { return !p.in; }), has = function (p) { return !!p.m5 || Pack.all().some(function (k) { return k.id === p.id; }); }; if (!l.every(has)) { await Pack.own(); if (mine() !== J || solving()) return; }
    claim(); n0 = eaten(J) ? C.owNow(s, D).length : 0; n = 0; l = l.filter(kaita1).concat(l.filter(function (p) { return !kaita1(p); }));   // 答えを書いた紙が先（core.js の owSaki）
    l.forEach(function (p) { if (p.in || p.st !== 'ok' || p.sk && !window.Gakkou) return; if (!p.own || !has(p)) { p.own = 0; return Yomu.redo(p); } got = eaten(J); if (p.sk && !s.small) C.gk.add(s, Pack.all().filter(function (k) { return k.id === p.id; })[0], D, p.raw && p.raw.red, Pack.all()); if (s.small) ; else if (kaita1(p)) { if (got) C.owSaki(s, D, p.id); else { (s.pack.sa = s.pack.sa || {})[p.id] = D; C.owEat(s, D, p.id); } } else if (got || C.owSaNokori(s, D)) C.owJoin(s, D, p.id); else C.owEat(s, D, p.id); p.in = 1; n++; (s.ate = s.ate || []).push(p.id); }); s.ate = (s.ate || []).slice(-60);
    save(); Yomu.keep(); goatPut(true); if (n && $('#fd')) { Sound.play('get'); if (s.small) toast('かみを たべたよ！ ごちそうさま！'); else toast('紙が 読めたよ！ ' + (C.gk.of(s, s.ow.p) ? 'にた問題が ' : '宿題の問題が ') + Math.max(0, C.owNow(s, D).length - n0) + '問！'); var g = $('.todo'); if (g) g.innerHTML = hwGoal(); if (!s.small) setTimeout(function () { if ($('#fd') && !$('.ov')) miru(); }, 700); }
  }
  // 本の絵。表紙の色と、題名だけで描く（表紙の写真は使わない）
  function bookPic(b) { return '<svg viewBox="0 0 60 72" aria-hidden="true"><rect x="4" y="4" width="52" height="64" rx="5" fill="' + (b ? b.c : '#fff') + '" stroke="#14285e" stroke-width="4"/>' + (b ? '<rect x="4" y="4" width="11" height="64" fill="' + b.c2 + '"/><rect x="21" y="18" width="28" height="12" rx="2" fill="#fff"/>' : '<path d="M14 20h32M14 32h32M14 44h22" stroke="#8a94b5" stroke-width="4"/>') + '</svg>'; }
  // 宿題の始まり。id＝この紙から（届いた紙）、J＝撮ったばかりの紙
  async function homework(id, J) { if (await neru()) return; var me = scene; await Yomu.noko(GameSave.id()); if (me !== scene) return;   // 直しかけの紙を、どの道から来ても読む
    var D = today(), q, u, i, L; if (!J && !id) { await Yomu.load(); if (me !== scene) return; J = mine(); }
    if (!J && !id && s.hero.grade && !hima() && (mtNext() || mtNaosu())) { C.owDay(s, D); return matomeru(); }   // 前に丸つけした紙が、直しかけ：その続きから
    if (J) {
      C.owDay(s, D); if (!J.ate) { J.ate = 1; Yomu.keep(); L = Yomu.list()[0]; u = L && await Yomu.img(L).catch(function () { return ''; }); if (u) { i = new Image(); i.src = u; await i.decode().catch(function () { u = ''; }); } if (me !== scene) return; AUTO = true; if (!await eat([], 0, u || undefined)) return; if (u) URL.revokeObjectURL(u); me = scene; }   // 食べるのは、撮った後の1回だけ。読めているかは待たない
    } else {
      gradeSet(); if (!s.pack) { if (await year() === null) return; if (!C.owNow(s, D).length) { await ask('今は、解く問題がないよ。', ['わかった']); return home(); } }
      if (id || C.owDay(s, D).end) C.owEat(s, D, id); q = C.owNow(s, D); L = papers().filter(function (p) { return p.id === s.ow.p; }); if (!q.length) return home(); if (L.length) { if (!await eat(L, q.length)) return; me = scene; } if (!hwOld()) fed();   // 前の日の残りだけでは、今日の紙を食べさせた事にしない
     
    }
    if (!s.hero.grade) { i = NM.filter(function (x) { return x.id === GameSave.id(); })[0]; if (i && R.osusume[i.k]) { C.osusume(s, i.k, !!i.c, Chiisai); apply(); } else await course(); if (me !== scene) return; }   // 学年がまだの記録も、冒険の前に決める
    if (!s.seen.intro) { s.seen.intro = 1; delete s.seen.fast; }   // 宿題から始めた子も、そのまま冒険へ（話は飛ばす。主人公は、冒険の中で選び直せる）
    if (s.live && s.live.k !== 'battle' && s.live.k !== 'build') delete s.live; await save(); if (J && me === scene && (mtNext() || mtMada() || !hima() && mtNaosu())) return matomeru(); quiet = 0; if (J && (me !== scene || await owDone())) return; resume();
  }
  // ---- 紙でまとめて解いてから遊ぶ ---- 部品は matomete.js（本人 2026-12-30「見本の形で作る」）。撮る前に「できた！」を選んだ紙（p.mk）だけ。食べた後：待つ → 丸つけ → 読めない字を聞く → なおす → できた数だけ遊べる
  // 遊べる時間（s.mt.left）がある間は、どの遊びでも問題を出さない（hima）。終わったら、今の戦いの後で「なおす」か おしまい。みんなでバトル・特訓・授業は、もともと問題をする所なので、問題のまま（時間も減らさない）
  function mtLeft() { return window.Matomete && s && s.mt && s.mt.d === today() ? Matomete.left(s) : 0; }   // 前の日に余った時間は、今日 紙の問題を1つ解くまで使えない（宿題なしで始められないように）。解くと、その分に足される
  function hima() { return mtLeft() > 0; }
  // 紙が なくなった時に遊んでいた物は、きりのいい所まで問題なしで続ける（本人 2026-12-31「区切りはきりのいいタイミング」）。戦いは B.hm、レースは走る前に決まるので ここは使わない
  //   KT＝続けてよい残り秒。とびらの遊びは1回の結果まで・洞窟は その階の終わりまで・島や海は1回の終わりか、長くて KTL 秒まで。終わりの無い遊びで のばし続けられないように、KTL 秒まで。次の回を始める時は、いつもの問題
  var KT = 0, KTW = null, KTL = 300; function himaA() { return hima() || KT > 0 && KTW === GameSave.id() || in3() || kara(); }   // KTW＝だれの分か（子を替えたら引きつがない）
  // たまごの「あと◯問」を出してよいか。数は問題を解いた時だけ減るので、問題の出ない間は出さない。字・読み上げ・声の どれも、必ずここで決める（小2の子「6問が減らない」2026-12-31）
  function eggShow() { return !himaA(); }
  // 自分の家（外の世界・地下・海・旅も）は、いつでも入れる。代わりに、ブロックや宝箱の中身は 紙の時間でも 問題と引きかえ（zaiPop。本人 2027-01-01「3D をやるだけなら無料」「材料は問題と代替」）。家にいる間、紙の時間は減らない（mtTick）
  // とびらの3Dの遊び（島・海・グライダーなど、歩き回れて、宝箱から逃げ続けられる物）は、紙の時間がある時だけ（本人 2026-12-31「3D は宝箱から逃げ続ければ縛りが効かなくなります」「紙前提にした方がいい」）。
  //   入口は mon3 の1か所（mini.js の opt.san）。中では、問題も宝箱も出さない（himaA）。時間が切れたら、きりのいい所まで（KT）→ 残して外へ（soto3）。小さい子・大人の記録・「紙なし」の設定は、今までどおり
  function kami3() { return !!s && !!s.friend && !HOLD && papery(); }
  function in3() { if (!s || !(window.Mini && Mini.now && (Mini.SAN || {})[Mini.now.id])) return false; return kami3(); }
  function tome3() { return kami3() && !hima(); }
  // 入ってよければ true。だめなら、紙を解くと入れる事を絵で見せる。返す物：false もどる・'kami' 紙へ・'bouken' 冒険へ
  function mon3(pic, mini) {
    if (!tome3()) return Promise.resolve(true); KT = 0; $$('.mt-na', document.body).forEach(function (x) { x.remove(); });   // 「きりの いい 所まで」の帯は、もう入れない画面では消す
    if (!window.Matomete) return new Promise(function (ok) { var o = el('<div class="ov mid mt-3"><div class="panel"><p>まだ 読みこめていないよ。<br>少し まってから、もう一度 おしてね。</p><div class="cmd"><button class="go" data-m3="">もどる</button></div></div></div>'); document.body.appendChild(o); $('button', o).onclick = function () { o.remove(); ok(false); }; });   // 紙の部品が無い時は、紙の時間も無い
    Matomete.css(); var nao = !!(mtNext() || mtNaosu() || mtMada());
    return new Promise(function (ok) {
      var o = el('<div class="ov mt-3">' + mtBox('紙を 解くと 入れるよ', '<div class="mt-c one"><div class="mt-3e"><i>' + Matomete.kami(1) + '</i><b>▶</b><img src="' + pic + '" alt=""></div><div class="mt-2"><button class="mt-b" data-m3="kami"><i>' + (nao ? Matomete.kami(1) : '<b class="mt-cam" aria-hidden="true">📷</b>') + '</i><span>' + (nao ? '紙の つづき' : '紙を 解いて 撮る') + '</span></button><button class="mt-b" data-m3="bouken"><i><img src="img/machi.webp" alt=""></i><span>冒険に 行く</span></button></div>' + (mini ? '<button class="mt-b s" data-m3="">ほかの 遊び</button>' : '') + '</div>') + '</div>');
      document.body.appendChild(o); mtSay('かみを とくと、はいれるよ。'); $$('[data-m3]', o).forEach(function (b) { b.addEventListener('click', function () { Sound.unlock(); Sound.play('tap'); o.remove(); ok(b.dataset.m3 || false); }); });
    });
  }
  function kami3E() { return mtNext() || mtNaosu() || mtMada() ? matomeru(true) : toToru(); }
  function obi3(t, sita) { Matomete.css(); $$('.mt-na', document.body).forEach(function (x) { x.remove(); }); var o = el('<div class="mt-na' + (sita ? ' s' : '') + '" role="status">' + Matomete.kami() + '<span>' + t + '</span></div>'); document.body.appendChild(o); setTimeout(function () { o.remove(); }, 6000); }
  // 時間が切れた後：島や海は長くても KTL 秒で、残してから外へ。問題や えらぶ画面の途中では閉めない
  var te3 = 0;
  function soto3(d) {
    if (!in3() || hima()) { te3 = 0; return; } var m = Mini.now;
    te3 = KT > 0 ? 0 : te3 + d; if (!(KT > 0) && m.kiri && m.kiri(te3 > 30)) { te3 = 0; deta3(); }
  }
  function deta3() { KT = 0; if (s.live && s.live.sn) { delete s.live.sn; save(); } if (window.Matomete) { obi3('つづきは のこって いるよ。紙を 解くと、つづきが できるよ', 1); mtSay('つづきは のこっているよ。かみを とくと、つづきが できるよ。'); }
  }
  function himaGo() { return hima() && !mtNext(); }   // はじめの画面の大きいボタンが「あそぶ（あと 7ふん）」になる時
  function mtP(f) { return window.Matomete && s ? (mine() ? Yomu.list() : []).concat(HOLD ? [] : Yomu.nokoL(GameSave.id())).filter(function (p) { return p.mk && !!p.m5 === !!s.small && f(p); }) : []; }   // m5＝5歳くらいの子の面。nokoL＝前に撮って、直しかけの紙
  function mtNext() { return mtP(function (p) { return !p.md && p.st === 'ok' && p.in; })[0]; }
  function mtMada() { return mtP(function (p) { return !p.md && (p.st === 'wait' || p.st === 'ok' && !p.in); }).length > 0; }
  function mtNaosu() { return mtP(function (p) { return p.md === 2 && p.mt && Matomete.ato(p.mt).length; })[0]; }
  function mtX(p) { return p.m5 || p.pass ? null : { p: Pack.page(p.raw && p.raw.pg) || '' }; }   // 問いの中身でも同じ面かを見る紙
  // 親のリモコンから届いた本の登録（kyoka.js）を、記録へ写す
  var KHN = '';
  function mtHon() { if (!window.Kyoka || HOLD || !s || s.small || !s.pack || !s.pack.g) return; var l = Pack.hons(), k = GameSave.id() + ':' + l.length + ':' + (l[0] || {}).id + ':' + s.pack.g; if (k === KHN) return; KHN = k; if (Kyoka.take(s, l.map(Kyoka.read).filter(Boolean), s.pack.g)) save(); }
  // 本ごとの「何ページまで撮ったか」（nanpe.js）を記録へ。1分に1回、まとまりか答えが増えた時だけ
  var PJT = 0; function pjHon() { if (!window.Nanpe || HOLD || !s || s.small || !s.pack || !s.pack.g || Date.now() - PJT < 60000) return; PJT = Date.now(); var me = s; Pack.get('jun').catch(function () {}).then(function (j) { if (me !== s || HOLD) return; if (Nanpe.take(s, Pack.all(), j)) save(); }).catch(function (e) { console.error(e); }); }
  function mtGive(id, l, p) { if (window.Furi && s.pack && !s.small) Furi.maru(s, p.id, today()); mtHon(); var t0 = s.mt && s.mt.top, i0 = id, a, r; id = Matomete.moto(s, id, p.men, l, mtX(p)); a = Matomete.give(s, id, l, p.men, mtX(p), 1); Matomete.musubu(s, i0, id); r = window.Kyoka ? Kyoka.azu(s, id, p, a, today(), i0) : a; if (r) s.mt.d = today(); else if (a) { if (t0) s.mt.top = t0; else delete s.mt.top; } C.palMen(s, r, Matomete.MEN, today()); return r; }   // 預かる時も、時間を足す時と同じ面の番号（moto）を使う。ここで初めて 前の面と同じと分かった紙も、撮り直しとして預かる（i0＝元の番号）。預かっただけの時は、火の数も、前の日の残りも そのまま。d＝時間をもらった日・紙の問題を直した日（mtLeft。上限に届いた紙で 足す時間が0でも、直した日は使える）
  function mtSay(t) { if (s.opt.sound && Yomi.ok()) Yomi.say(t); }
  // 戦いの外で、紙で解いた問題を燃やす場面（ミニゲームの始め。本人 2026-12-31「ミニゲームもお願いします」。宝箱では燃やさない）。pic＝光が入る物の絵（主人公）。燃やす問題が無い時は、何も出さずに通す。はじめの3回は最後まで見せ、その後は さわると早送り
  async function moyaPop(pic, big) {
    var me = scene, q, o, b, p, w, h; if (!await tomaruMade(me)) return false; q = tokiQ(); if (!q) return true;
    var mita = 0; o = el('<div class="ov moy novb" style="background:rgba(24,20,52,.86)"><div class="moyb" style="position:absolute;inset:0"><img class="moyk" src="' + TY.obi(hiN()) + '" alt="" style="position:absolute"><img class="moyp" src="' + pic + '" alt="" style="position:absolute;left:50%;bottom:' + (big ? 13 : 17) + '%;height:' + (big ? 'min(46%,72vw)' : 'min(30%,46vw)') + ';transform:translateX(-50%)"></div></div>');
    document.body.appendChild(o); b = $('.moyb', o); p = $('.moyp', b); var yg = $$('.ygi'); yg.forEach(function (g) { g.style.visibility = 'hidden'; }); on('.moyb', function () { if (mitaN('moya') >= Story.kai) T.speed(3); }, o); w = b.clientWidth; h = b.clientHeight; var z = Math.min(h * 0.4, w * (w < h ? 0.62 : 0.42)), k = $('.moyk', b); k.style.cssText += ';width:' + z * 0.5 + 'px;height:' + z * 0.5 + 'px;object-fit:contain;left:' + (w / 2 - z * 0.72) + 'px;top:' + (w < h ? Math.max(84, h * 0.12) : h * 0.06) + 'px'; if (Yomi.ok() && (s.small || Yomi.auto)) Yomi.say('紙で といた 問題だ！');
    try { await TY.moyasu({ box: b, z: z, q: KY(q[0]), kao: k, load: load, me: function () { return me === scene && o.isConnected; }, snd: function (k) { Sound.unlock(); Sound.play(s.opt.calm && k === 'charge' ? 'put' : k); }, from: [w * 0.86, h * 0.62], to: [[w / 2, h * 0.68]], hit: function () { p.style.transform = 'none'; p.style.left = Math.round((w - p.offsetWidth) / 2) + 'px'; T.anim(p, [{ transform: 'none', filter: 'brightness(1)' }, { transform: 'translateY(-14%) scale(1.06)', filter: 'brightness(1.7)', offset: 0.4 }, { transform: 'none', filter: 'brightness(1)' }], 600); } }); mita = 1; } catch (x) { console.error(x); } finally { T.speed(1); if (mita && me === scene && o.isConnected) mitaT('moya'); o.remove(); yg.forEach(function (g) { g.style.visibility = ''; }); } return me === scene;
  }
  // 「ホーム」の確認などで止まっている間は、上に重ねる画面を出さずに待つ（先に出すと、確認のボタンがかくれて もどれない）。false＝場面が替わった
  async function tomaruMade(me) { while (me === scene && (T.paused || document.querySelector('.endp'))) await new Promise(function (ok) { setTimeout(ok, 150); }); return me === scene; }
  // 今日 紙で解いて合っていた問題の文を、1つ（同じ物が続かないように、順番に）。無ければ null
  function tokiL() {
    var k = s.toki && s.toki.d === today() ? s.toki.l : [], P = k.length ? Pack.all() : []; return k.map(function (x) { var a = x.split(':'), p = P.filter(function (y) { return y.id === a[0]; })[0], q = p && p.q[a[1]]; return q && String(q[0]).length < 110 ? [String(q[0]), String(q[1])] : null; }).filter(Boolean);
  }
  function tokiQ() {
    var l = s.mt ? tokiL() : []; if (!l.length) return null; s.mt.mo = ((s.mt.mo || 0) + 1) % l.length; return l[s.mt.mo];
  }
  // 遊べる残りは、お子さんの画面と声に分で出さない（本人 2027-01-01「何分とかは教えていませんし、理解していません」）。太陽の火の数（1〜9）に合わせた言葉だけ。分は親のリモコンで見る
  function mtFun() { var h = Matomete.hi(s); return h > 6 ? '光 いっぱい' : h > 3 ? '光 はんぶん' : '光 すこし'; }
  // 本の登録に無い紙（kyoka.js）：時間を預かっている事を知らせ、近くにいる時は暗証番号で付ける。1回の起動で、同じ数なら1回だけ聞く。true＝付いた
  var KMN = '';
  async function mtMati(again) {
    var n = window.Kyoka && !s.small ? Kyoka.mati(s) : 0, me = scene, k = GameSave.id() + ':' + n; if (!n || !again && KMN === k) return false; KMN = k; mtSay('おうちの ひとに みてもらうと、たいようが もっと ひかるよ。');
    var r = await ask('<img src="' + TY.src('tomoru') + '" alt="" style="height:min(26vh,150px);display:block;margin:0 auto 8px">おうちの人に 紙を 見てもらうと、<br>太陽が もっと 光るよ！', ['👪 おうちの人に 見せる', 'あとで']); if (r !== 0 || me !== scene || !await otona() || me !== scene) return false; Kyoka.tukeru(s, today()); await save(); goatPut(true); toast('太陽の 光が ふえたよ！'); return true;
  }
  async function matomeru(naosu) {
    var lv = s.live, p, r, P = { show: function (h) { var m = show(h); if (lv) s.live = lv; return m; } }; Matomete.css();
    while ((p = naosu && mtNaosu() || mtNext() || !hima() && mtNaosu()) || mtMada()) {
      r = p ? await mtKami(p, P, naosu) : await mtMatsu(P); if (r === false) return; if (r === 'end') return title(); if (r === 'go') break; naosu = false;
    }
    if (r !== 'go') { var m1 = scene; await mtMati(); if (m1 !== scene) return; }
    if (r !== 'go' && Yomu.of('same').some(function (x) { return x.dp; })) { var me = scene; if (await chui(true)) { if (me !== scene) return; if (mtMada()) return matomeru(); } }   // 同じページだった紙は、遊び始める前に知らせる
    if (lv) s.live = lv; await save(); quiet = 0; return resume();
  }
  function mtBox(h, body) { return '<div class="mt-s" style="background-image:url(' + scenery() + ')"><div class="mt-h' + (h ? '' : ' no') + '"><b>' + h + '</b></div><div class="mt-m">' + body + '</div></div>'; }
  function mtPush(a) { return new Promise(function (ok) { on('[data-mt]', function (b) { Sound.unlock(); Sound.play('tap'); ok(a ? b.dataset.mt : +b.dataset.mt); }); }); }
  // 読む間：前にまちがえた問題を解いて待つか、先に遊ぶかを、子どもが選ぶ。読めたら、自分から丸つけへ進む
  async function mtMatsu(P) {
    if (s.small) {                               // 字が読めない子：太陽神の絵と、▶ だけ
      var hit5 = 0, k5 = 0, me5 = P.show(mtBox('', '<div class="mt-c one"><img class="mt-y" src="' + TY.src('eat1') + '" alt="' + TY.n + 'が 紙を 読んでいる"><button class="mt-b b5 s" data-mt="2" aria-label="先に 遊ぶ">' + Matomete.play5() + '</button></div>')); mtSay('かみを よんでいるよ。まってもいいし、さきに あそんでも いいよ。'); on('[data-mt]', function () { Sound.unlock(); Sound.play('tap'); hit5 = 1; });
      while (mtMada() && !mtNext() && !hit5) { await T.wait(400); if (me5 !== scene) return false; if (!T.still && $('.mt-y')) $('.mt-y').src = TY.src('eat' + (1 + ++k5 % 2)); } return hit5 ? 'go' : true;
    }
    var z = !hima() && kamiAny(true), hit = null, me = P.show(mtBox(TY.n + 'が 紙を 読んでいるよ', '<div class="mt-c one"><img class="mt-y" src="' + TY.src('eat1') + '" alt=""><p>読めたら、丸つけを するよ</p>' + (z ? '<button class="mt-b" data-mt="1">前の 問題を 解いて 待つ</button>' : '') + '<button class="mt-b s" data-mt="2">先に 遊ぶ</button></div>')), i = 0;
    mtSay('かみを よんでいるよ。よめたら、まるつけを するよ。'); on('[data-mt]', function (b) { Sound.unlock(); Sound.play('tap'); hit = +b.dataset.mt; });
    while (mtMada() && !mtNext() && !hit) { await T.wait(400); if (me !== scene) return false; if (!T.still && $('.mt-y')) $('.mt-y').src = TY.src('eat' + (1 + ++i % 2)); }
    if (hit === 2) return 'go'; if (hit === 1) { await kamiPop(); if (me !== scene) return false; } return true;
  }
  function mtToru() { window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); }); location.href = 'toru/#w=' + GameSave.id(); }
  function mtMen5() { var g = s.mt && s.mt.g || {}, D = 't' + today().slice(2).replace(/-/g, ''); return Object.keys(g).filter(function (k) { return k.indexOf(D) === 0; }).map(function (k) { return g[k] >= Matomete.MEN ? 1 : 0; }); }   // 今日の面ごとの、全部できたか
  // 5歳くらいの子の1面：絵と声だけ。青い点線の所は、紙で直して、もう1回撮る（同じ番号の面になるので、ふえた分だけ時間が足される）。直すのは子どもが選ぶ。見せたら p.md＝1 で終わり
  async function mtKami5(p, P) {
    var l = p.mt, me = scene, u = '', im = null, i, r, ng, tg, tu = ''; if (!l) { p.md = 1; Yomu.keep(); return true; }
    u = await Yomu.img(p).catch(function () { return ''; }); if (u) { im = new Image(); im.src = u; await im.decode().catch(function () { im = null; }); } if (me !== scene) return false;
    var photo = function (side) { me = P.show(mtBox('', (im ? '<div class="mt-p"><div class="mt-i"></div></div>' : '') + side)); if (im) { $('.mt-i').appendChild(im); Matomete.fit($('.mt-p'), im); } }, mark = function (o, now) { var e = im && Matomete.mark(o.st === -1 ? { st: 0, b: o.b } : o, now); if (e) $('.mt-i').appendChild(e); }, side = function (b) { return '<div class="mt-c">' + Matomete.men5(mtMen5()) + Matomete.obi5(mtLeft()) + b + '</div>'; }, fin = function (v) { if (u) URL.revokeObjectURL(u); if (tu) URL.revokeObjectURL(tu); return v; };
    if (!p.mp) {
      photo(side('')); mtSay('まるつけ するよ。'); await T.wait(700); if (me !== scene) return fin(false);
      for (i = 0; i < l.length; i++) { mark(l[i]); if (l[i].st === 1) Sound.play('get'); await T.wait(Math.max(200, Math.min(500, 5000 / l.length))); if (me !== scene) return fin(false); }
      p.mp = 1; mtGive(p.id, l, p); log('kami5', l.length, 'ok' + Matomete.ok(l)); Yomu.keep(); await save(); await T.wait(600); if (me !== scene) return fin(false);
    }
    mtGive(p.id, l, p); ng = Matomete.ato(l).length; tg = mtP(function (x) { return x !== p && !x.md && x.st === 'ok' && x.in; })[0]; if (tg) { tu = await Yomu.img(tg).catch(function () { return ''; }); if (me !== scene) return fin(false); }
    photo(side((ng ? '<button class="mt-b b5" data-mt="2" aria-label="紙で 直して、もう1回 撮る">' + Matomete.toru5(0) + '</button>' : '') + '<button class="mt-b b5' + (ng ? ' s' : '') + '" data-mt="1" aria-label="' + (tg ? '次の 紙' : '遊ぶ') + '">' + (tg ? Matomete.tugi5(tu) : Matomete.play5()) + '</button>' + (ng || tg ? '' : '<button class="mt-b b5 s" data-mt="3" aria-label="つぎの 紙を 撮る">' + Matomete.toru5(null) + '</button>'))); l.forEach(function (o) { mark(o, true); });
    if (!ng) Sound.play('win'); mtSay(ng ? 'まるが ' + Matomete.ok(l) + 'こ！ あおい てんてんの ところを、かみで なおして、もういちど とると、もっと あそべるよ。' : 'ぜんぶ まる！ やったね。' + (tg ? 'つぎの かみを みよう。' : 'いっぱい あそべるよ。'));
    r = await mtPush(); fin(); if (me !== scene) return false; p.md = 1; Yomu.keep(); await save(); if (r > 1) { mtToru(); return false; } return true;
  }
  // 1枚の丸つけ。false＝ほかの画面へ替わった。'go'＝先に遊ぶ。'end'＝今日は おしまい（直していない分は p.md＝2 で残り、次に始めた時に ここへ もどる）
  async function mtKami(p, P, naosu) {
    if (p.m5) return mtKami5(p, P);
    var id = p.id, l = p.mt, pk = Pack.all().filter(function (k) { return k.id === id; })[0], me = scene, u, im = null, i, o, r, add, full;
    if (!l || !pk) { p.md = 1; Yomu.keep(); if (l || p.kl || p.raw && !Array.isArray(p.raw.mk)) return true; await ask('紙に 書いた 答えが、見つからなかったよ。<br>ゲームで 解こう！', ['わかった']); return me === scene; }
    u = await Yomu.img(p).catch(function () { return ''; }); if (u) { im = new Image(); im.src = u; await im.decode().catch(function () { im = null; }); } if (me !== scene) return false; full = Matomete.full(l);
    var photo = function (h, side) { me = P.show(mtBox(h, (im ? '<div class="mt-p"><div class="mt-i"></div></div>' : '') + (side || ''))); if (im) { $('.mt-i').appendChild(im); Matomete.fit($('.mt-p'), im); } return me; }, mark = function (o, now) { var e = im && Matomete.mark(o, now); if (e) $('.mt-i').appendChild(e); };
    var fin = function (v) { if (u) URL.revokeObjectURL(u); return v; };
    if (!p.mp) {
      photo('丸つけ するよ', im ? '' : '<div class="mt-c one"><img class="mt-y" src="' + TY.src('tomoru') + '" alt=""></div>'); mtSay('まるつけ するよ。'); await T.wait(700);
      for (i = 0; i < l.length; i++) { mark(l[i]); if (l[i].st === 1) Sound.play('get'); await T.wait(Math.max(130, Math.min(340, 6000 / l.length))); if (me !== scene) return fin(false); }
      await T.wait(800); if (me !== scene) return fin(false);
      // はっきり読めない字は、×にしないで本人に聞く
      var yo = function (o, t) { return esc(String(t).replace(/\|/g, /あまり/.test(o.c) ? ' あまり ' : '、')); };
      for (i = 0; i < l.length; i++) if ((o = l[i]).st === 2) {
        var c = [o.k, o.alt].filter(function (t, j, a) { return t && a.indexOf(t) === j; }), cr = Matomete.hiro(im, o, l);
        me = P.show(mtBox('この字、よく 読めなかったよ', '<div class="mt-c one kiku"><p><small>もんだい</small>' + KY(String(pk.q[o.i][0]).replace(/\s*は?[？?]\s*$/, '')) + '</p>' + cr + '<div class="mt-nq">' + Matomete.naka(im, o.b) + '<p>なんて 書いた？</p></div><div class="mt-o' + (c.some(function (t) { return t.length > 4 && t.length < 11; }) ? ' lg' : '') + '">' + c.map(function (t, j) { return '<button class="mt-b" data-mt="' + j + '">' + yo(o, t) + '</button>'; }).join('') + '<button class="mt-b s" data-mt="9">ほかの 答え</button></div></div>')); mtSay('この じ、よく よめなかったよ。' + (cr ? 'オレンジの しかくの なか、' : '') + 'なんて かいた？'); r = await mtPush(); if (me !== scene) return fin(false); Matomete.kiita(o, r === 9 ? null : c[r]);
      }
      p.mp = 1; mtRec(p, pk); log('kami', l.length, 'ok' + Matomete.ok(l) + ' mada' + l.filter(function (o) { return o.st === -1; }).length + l.filter(function (o) { return o.st === 0; }).slice(0, 5).map(function (o) { return ' ' + String(o.k || '').slice(0, 14) + '>' + String(o.c).slice(0, 14); }).join(''));   // まちがいに見えた答えは「読んだ字>正しい答え」も残す（読みまちがいを後で調べるため。端末の記録だけ）
    }
    mtRec(p, pk); mtGive(id, l, p); Yomu.keep(); await save(); if (me !== scene) return fin(false);
    while (Matomete.ato(l).length) {
      if (!naosu) {
        var at = Matomete.ato(l).length, can = hima(), fu = Matomete.fue(l, Matomete.had(s, id, p.men, l, mtX(p))) > 0 || !can && !!s.mt && s.mt.left > 0, ov = !can && Matomete.done(l) > 0; photo(at < l.length ? 'ここまで できた！' : '紙が 読めたよ', '<div class="mt-c"><div class="mt-r">' + Matomete.tenHtml(l) + (can || !Matomete.done(l) ? Matomete.gauge(can ? mtLeft() : 0, can ? Math.max(full, mtLeft()) : full) : '') + '</div>' + Matomete.legend(l) + '<p>あと ' + at + '問 できると、' + (fu ? 'もっと 遊べるよ' : '100てんに 近づくよ') + '</p><button class="mt-b" data-mt="1">' + (l.some(function (o) { return o.st === 0 && !o.f; }) ? 'なおす' : '続きを 解く') + '</button>' + (can || ov ? '<button class="mt-b s" data-mt="' + (can ? 2 : 3) + '">' + (can ? '先に 遊ぶ' : '今日は おしまい') + '</button>' : '') + '</div>'); l.forEach(function (o) { mark(o, true); });
        mtSay('あと ' + at + 'もん できると、' + (fu ? 'もっと あそべるよ。' : 'ひゃくてんに ちかづくよ。')); r = await mtPush(); if (me !== scene) return fin(false); if (r === 2 && !hima()) continue; if (r > 1) { p.md = 2; Yomu.keep(); fin(); return r === 2 ? 'go' : 'end'; }
      }
      naosu = false; if (await mtFix(p, pk, im, P, full) === false) return fin(false); me = scene;
    }
    p.md = 1; Yomu.keep(); await save(); var nk = mtLeft();   // 20分を使い切った紙を直し終えた時は 0。「遊べる」と言わず、おしまいへ
    me = P.show(mtBox('ぜんぶ できた！', '<div class="mt-c one"><img class="mt-y" src="' + TY.src('tomoru') + '" alt=""><div class="mt-r">' + Matomete.tenHtml(l) + (nk ? Matomete.gauge(nk, nk) : '') + '</div>' + (nk ? '<p>計算の 問題は お休み。<br>ガードの 字は 書こう！</p>' : '') + '<button class="mt-b" data-mt="1">' + (nk ? '遊ぶ！' : 'おわり') + '</button></div>')); Sound.play('win'); mtSay('ぜんぶ できたね。' + (nk ? 'あそべるよ。' : '')); await mtPush(); fin(); return me === scene && (nk && !hima() ? 'end' : true);   // 画面を開いたまま日が変わった時は、はじめの画面から
  }
  // 紙で合っていた問題を「解いた」にする（同じ問題が紙に2つある時は、両方合っていたら）。まちがいは、直した時に1回だけ数える
  // s.toki＝{ d: 日, l: ['まとまり:番号'] }：今日 紙の上で合っていた問題（燃やす場面 tokiL が使う）。画面で解いた物・直した物は入れない
  function mtRec(p, pk) {
    var tk = s.toki && s.toki.d === today() ? s.toki : s.toki = { d: today(), l: [] }, su = Matomete.sumi(s, p.id, p.mt, p.men, mtX(p)).map(function (i) { return p.mt[i].i; });
    p.mt.forEach(function (o) {
      if (o.st !== 1 || o.rc || p.mt.some(function (x) { return x.i === o.i && x.st !== 1; })) return; p.mt.forEach(function (x) { if (x.i === o.i) x.rc = 1; }); var kk = p.id + ':' + o.i; if (tk.l.indexOf(kk) < 0) tk.l.push(kk); if (tk.l.length > 60) tk.l.shift(); if (su.indexOf(o.i) >= 0) return C.packSumi(s, p.id, o.i, today(), Matomete.motoR(s, p.id, p.mt, p.men, mtX(p), o, function (k) { return Pack.all().filter(function (q) { return q.id === k; })[0]; })); var z = s.pack && s.pack.st[p.id] && s.pack.st[p.id][o.i]; if (z && (z.d === today() || z.r > 0)) return;
      var x = Pack.make(pk, o.i, Math.random); Yajirushi.now = null; note1(null, { b: 'pk', st: p.id, x: x, h: 0, sec: 0, wk: 0 }, null); C.subDone(s, { sub: 'pk', step: p.id, k: x.k, right: true, sec: 0, mt: 1 }, today());
    }); Yomu.keep(); goatPut(true);
  }
  // なおす：ふだんの問題の箱（絵で ヒント・矢印・メモつき）。もどる（あとで）を押したら true のまま前の画面へ
  async function mtFix(p, pk, im, P, full) {
    var l = p.mt, a, o, x, r, cr, hr = '', me2, me = P.show('<div class="top"><div class="me" style="font-size:22px">なおそう！</div><img class="mt-tk" alt="書いた 答え" hidden></div><div class="dojo mtf" style="background-image:url(' + scenery() + ')"></div><div class="cmd"></div>'), cmd = $('.cmd'), bar = function (plus) { $('.mtf').innerHTML = '<div class="mt-f">' + (hr ? '<div><span><span style="white-space:nowrap">まえの</span> <span style="white-space:nowrap">答え</span></span>' + hr + '</div>' : '') + '<div>' + Matomete.tenHtml(l) + Matomete.gauge(mtLeft(), Math.max(full, mtLeft())) + (plus ? '<span class="mt-plus">時間が ふえたよ！</span>' : '') + '</div></div>'; }; Bgm.play('study');
    // 「先生に きく」で後回しにした時の、次の問題：この紙の、ほかの残りだけ（ほかの紙の問題にしない）。無ければ null＝後回しのボタンは出ない。go＝本当に替える時（書いた答えの写真も替える）
    function tugi(q, go) {
      var c = +String(q.k).split(':')[1], n = Matomete.ato(l).filter(function (y) { return y.i !== c && !y.at; })[0]; if (!n) return null; if (go) { l.forEach(function (y) { if (y.i === c) y.at = 1; }); Yomu.keep(); cr = n.st === 0 ? Matomete.crop(im, n.b) : ''; hr = n.st === 0 ? Matomete.hiro(im, n, l) : ''; bar(); $('.mt-tk').hidden = !cr; if (cr) $('.mt-tk').src = cr; }
      return { id: p.id, x: Pack.make(pk, n.i, Math.random), h: n.st === 0 ? 'もう1かい 考えよう' : '紙の 問題' };
    }
    while ((a = Matomete.ato(l)).length) {
      o = a.filter(function (y) { return !y.at; })[0] || a[0];   // at＝「先生に きく」で後回しにした問題は、最後に
       x = Pack.make(pk, o.i, Math.random); cr = o.st === 0 ? Matomete.crop(im, o.b) : ''; hr = o.st === 0 ? Matomete.hiro(im, o, l) : ''; bar(); $('.mt-tk').hidden = !cr; if (cr) $('.mt-tk').src = cr; me2 = o.st === 0 ? 'なおそう！' : '続きを 解こう！'; $('.top .me').textContent = me2 + ' あと ' + a.length + ' もん';
      var nr = o.st === 0 && !o.nh && window.NaoshiHint ? NaoshiHint.miru(x.q, o.c, o.k) : null;   // まちがえた形に合う、授業と同じ絵のヒント（naoshi_hint.js）。nh＝いっしょに見た問題（直した点は 0.5）
      if (nr) { var nv = await NaoshiHint.fuda(cmd, nr, { q: KY(x.q), KY: KY, tap: function () { Sound.play('tap'); }, ok: function () { Sound.play('get'); }, ng: function () { Sound.play('put'); }, wait: T.wait, hold: function () { return !!document.querySelector('.ov') || document.hidden; }, mita: function () { o.nh = 1; Yomu.keep(); } }); if (me !== scene) return false; if (nv && !o.nh) { o.nh = 1; Yomu.keep(); } }
      r = await quizBox(cmd, { sub: 'pk', step: p.id, x: x, quit: true, kv: nr && nr.kv ? Object.assign({ q: x.k }, nr.kv) : null, nh: function (k) { k = String(k).split(':'); return l.some(function (y) { return y.i === +k[1] && y.nh; }); }, head: o.st === 0 ? 'もう1かい 考えよう' : '紙の 問題', tugi: tugi, done: function (r) {
        var kk = String(r.k || x.k).split(':'), ki = kk[0] === p.id ? +kk[1] : -1, own = r.right && !r.hint && !r.ezu && !r.kzd && !l.some(function (y) { return y.i === ki && y.nh; }), w = l.some(function (y) { return y.i === ki && y.st === 0 && !y.f; }), e, add;   // ki＝本当に答えた問題（「先生に きく」で、箱の中の問題が替わる事がある）
        if (ki !== o.i) l.forEach(function (y) { if (y.i === o.i) y.at = 1; }); if (w) C.pend(s, Object.assign({}, r, { sub: 'pk', right: false }), today());
        e = C.subDone(s, Object.assign({}, r, { mt: 1 }, w ? { right: false } : {}), today()); if (w || !r.right) mtSumi('pk|' + (r.k || x.k));   // 紙でまちがえた物は、直しても「1回目で できた」には数えず、次の日に もう1回だけ出す（今日は もう出さない）
        var n0 = a.length; Matomete.nao(l, ki, own ? 1 : 0.5); add = mtGive(p.id, l, p); if (s.mt && Matomete.ato(l).length < n0) s.mt.d = today(); Yomu.keep(); save(); bar(add > 0); var nk = Matomete.ato(l).length; $('.top .me').textContent = nk ? me2 + ' あと ' + nk + ' もん' : 'ぜんぶ できた！'; if (add > 0) T.anim($('.mtf .mt-g'), [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], 500); return { exp: e, say: own ? '正解！' : 'できた！', ms: 900 };
      } }); if (me !== scene) return false; if (!r) return true;
    }
    return true;
  }
  function mtSumi(k) { for (var i = 0; i < 4 && s.ow && s.ow.rt && s.ow.rt.indexOf(k) >= 0; i++) C.owAdd(s, k, false, today()); }
  // 遊んだ秒だけ減らす（1秒ごと）。はじめの画面・丸つけ・問題を解いている間・もともと問題をする所では減らさない
  var MTE = false;
  function mtKae() { if (!s || !s.mt || s.mt.v || HOLD || s.small) return; var a = Matomete.kae(s, today().slice(2).replace(/-/g, ''), function (id) { var p = (mine() ? Yomu.list() : []).concat(Yomu.nokoL(GameSave.id())).filter(function (x) { return x.id === id && x.mt; })[0]; return p && p.mt; }); if (a && s.mt.d === today()) { toast('太陽の 光が ふえたよ！'); mtSay('たいようの ひかりが ふえたよ。'); goatPut(true); } save(); }   // 1面10分への切りかえ（1回だけ）
  // 線や丸で答える紙（p.kl＝できた数の一覧。yomikomi.js の kaita）の時間。丸つけの画面は出さず、食べた後に そのまま足す。1枚に1回だけ（p.ky）
  function mtKaki() {
    if (!window.Matomete || !s || HOLD || s.small || !s.friend || !mine()) return; var a = 0, w = 0, k = 0;
    Yomu.list().forEach(function (p) { if (!p.kl || p.ky || !(p.st === 'play' || p.st === 'ok' && p.in)) return; var n = mtGive(p.id, p.kl, { men: p.men || '', m5: 1, pass: p.pass, bk: p.bk, raw: p.raw, pg: p.pg, pgs: p.pgs, hb: p.hb, hk: p.hk, kn: p.kn }); p.ky = 1; k++; a += n; w += p.st === 'play' ? Matomete.ato(p.kl).length : 0; log('kaki', p.kl.length, 'ok' + Matomete.ok(p.kl) + ' ' + n); if (!p.in) { p.in = 1; (s.ate = (s.ate || []).slice(-59)).push(p.id); } });
    if (!k) return; fed(); if (a) delete s.mt.end; Yomu.keep(); save(); var t = w ? 'まだの 所を 直して、もう一度 撮ると、ふえるよ' : '';
    if (a || t) toast(a ? '太陽の 光が ふえたよ！' + (t ? '<br>' + t : '') : t); if (a || t) mtSay((a ? 'たいようの ひかりが ふえたよ！' : '') + (t ? 'まだの ところを なおして、もういちど とると、ふえるよ。' : '')); goatPut(true); if (window.Kyoka && Kyoka.mati(s)) setTimeout(function () { if (s && !HOLD && spot() === 't' && !document.querySelector('.ov')) mtMati(); }, 800);
  }
  function mtFuru() { if (s.mt && s.mt.end && s.mt.d !== today()) { delete s.mt.end; save(); } }   // 前の日の「時間が終わった」は、次の日には持ちこさない
  function mtTick(d) {
    if (!window.Matomete || !s) return; mtHon(); pjHon(); mtKae(); mtKaki(); if (hima()) {
      KT = 0; askedAt = T.active; var a = s.mt.left; if (window.Tochi && Tochi.now || $('.title,.mt-s,.mtf,.tbd') || document.querySelector('.jgo,.ov.qd,.kgi') || s.live && /^(kyo|san|train)$/.test(s.live.k)) return;
      if (Matomete.use(s, d)) { s.mt.end = 1; KT = in3() || s.live && s.live.k === 'mini' || dun && $('.cvt') ? KTL : 0; KTW = GameSave.id(); save(); if ($('#hpx')) hud(); if (in3()) obi3('紙が なくなったよ。きりの いい 所まで 遊べるよ'); toast('紙が なくなったよ。いまの ' + (s.live && s.live.k === 'battle' ? '戦い' : '遊び') + 'は さいごまで 遊べるよ'); mtSay('かみが なくなったよ。'); } else if (a > 60 && s.mt.left <= 60) { toast('もうすこしで 紙が なくなるよ'); mtSay('もうすこしで かみが なくなるよ。'); }
      if (Math.floor(a / 60) !== Math.floor(s.mt.left / 60)) { goatPut(true); save(); } return;
    }
    if (KT > 0 && KTW !== GameSave.id()) KT = 0;
    if (KT > 0) { KT = Math.max(0, KT - d); askedAt = T.active; } if (in3()) { askedAt = T.active; soto3(d); return; } if (KT) return;
    mtFuru(); if (s.mt && s.mt.end && !MTE && !(MZ && MZ.tuka()) && $('#fd') && !(window.Mini && Mini.now) && !(window.Tochi && Tochi.now) && gapOk(true)) { MTE = true; owDone().catch(function (e) { console.error(e); }).then(function () { MTE = false; }); }
  }
  // 時間が終わった後の区切り。まだ直していない問題があれば、直してまた遊べる。無ければ、いつもの「おしまい」（owDone の続き）へ
  async function mtOwatta() {
    var p = mtNaosu(), me = scene, r; if (await mtMati(true)) return false; if (me !== scene) return true; if (!p) return mtKoko(); delete s.mt.end; save(); var fu = Matomete.fue(p.mt, Matomete.had(s, p.id, p.men, p.mt, mtX(p))) > 0; Matomete.css(); mtSay('じかんが おわったよ。' + (fu ? 'まだの もんだいを とくと、また あそべるよ。' : ''));
    r = await ask('時間が 終わったよ。<div class="sub">まだの 問題が ' + Matomete.ato(p.mt).length + '問 あるよ。' + (fu ? '<br>解くと、また 遊べるよ。' : '') + '</div>', [p.mt.some(function (o) { return o.st === 0 && !o.f; }) ? 'なおす' : '続きを 解く', '今日は おしまい']); if (me !== scene) return true; if (r) title(); else await matomeru(true); return true;
  }
  // 直す問題はもう無く、ほかの問題が残っている時：小さくなった紙が消え、「問題を 解いて つづける」か「紙を もっと 解く」を子どもが選ぶ（本人 2026-12-31「紙がなくなった→問題を解いて続ける？がわかるように」）。選ぶまで s.mt.end を残すので、読み直しても同じ画面に戻る。ほかの問題も無ければ、いつもの「おしまい」へ
  async function mtKoko() {
    var o = C.owDay(s, today()), lv = s.live, me, r; if (o.end || !o.left) { delete s.mt.end; save(); return false; } Matomete.css();
    if (s.small) {                               // 字が読めない子：紙→カメラ か ▶（続きは、いつもの絵の問題）
      me = show(mtBox('', '<div class="mt-c one">' + Matomete.men5(mtMen5()) + Matomete.obi5(0) + '<button class="mt-b b5" data-mt="2" aria-label="紙を もっと 解く">' + Matomete.toru5(1) + '</button><button class="mt-b b5 s" data-mt="1" aria-label="問題を 解いて つづける">' + Matomete.play5() + '</button></div>')); if (lv) s.live = lv; await save(); if (me !== scene) return true;
      mtSay('かみが なくなったよ。かみを もっと やって しゃしんを とると、また もんだいなしで あそべるよ。'); r = await mtPush(); if (me !== scene) return true; if (r === 2) { await save(); mtToru(); return true; } delete s.mt.end; await save(); resume(); return true;
    }
    me = show(mtBox('紙が なくなったよ', '<div class="mt-c one"><div class="mt-ko"><i>' + Matomete.kami() + '</i>' + Matomete.kami() + '</div><p>どうする？</p><div class="mt-2"><button class="mt-b" data-mt="1"><i>' + Matomete.toi() + '</i><span>問題を 解いて つづける</span></button><button class="mt-b" data-mt="2"><i>' + Matomete.kami(1) + '</i><span>紙を もっと 解く</span></button></div></div>')); if (lv) s.live = lv; await save(); if (me !== scene) return true;
    if (!T.still) T.anim($('.mt-ko>svg'), [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.35)', opacity: 1, offset: .75 }, { transform: 'scale(0)', opacity: 0 }], 1600, { fill: 'forwards' }); else $('.mt-ko>svg').style.visibility = 'hidden';
    mtSay('かみが なくなったよ。もんだいを といて、つづける？ かみを もっと とくと、また もんだいなしで あそべるよ。'); r = await mtPush(); if (me !== scene) return true;
    if (r === 2) { await save(); mtToru(); return true; } delete s.mt.end; await save(); resume(); return true;
  }
  // 撮った紙が、点つなぎ・めいろだった時。宿題が無くなった切れ目に、同じ種類の遊びを始める（宿題を解いた子には、遊ぶかを聞く）。始めたら true。途中だった戦いは消さずに残し、終わったら続きから
  // 知らせ済みの紙（told。電波を待っている）は残して、つながったら読む
  async function kamiOwari() { if (Yomu.list().some(function (p) { return p.st === 'wait' || Yomu.matsu(p); })) Yomu.list().filter(function (p) { return !p.told && p.st !== 'wait' && !Yomu.matsu(p); }).forEach(Yomu.out); else await Yomu.end(); }
  async function yubiKami() {
    var me = scene, J = mine(), pl = J && Yomu.of('play').filter(function (p) { return !p.kl; })[0], KP = s.live && s.live.k === 'battle' ? s.live : null, a; if (!pl) return false;
    if (eaten(J) && await ask('点つなぎや めいろの紙も、あるよ。', ['遊ぶ', '今日はおしまい']) !== 0) { if (me === scene) { await kamiOwari(); goatPut(true); } return me !== scene; } if (me !== scene) return true;
    a = { k: pl.raw.kind, lv: pl.raw.lv == null ? null : Math.min(Yubi.LV[pl.raw.kind] - 1, +pl.raw.lv) }; if (J.ate) a.ate = 1;
    await kamiOwari(); if (me !== scene) return true;
    ASOBI = a; if (!KP) delete s.live; asobi(); if (KP) { s.live = KP; save(); } return true;
  }
  var NOPE = { same: 'この紙は、もう食べたよ。別の紙を撮ってね！', easy: 'この紙は、もうらくらくだね。いまの学年の紙を撮ってね！', raku: 'かんたんな紙が続いているよ。きみなら、もう少しむずかしい紙もできるよ！' };
  // 食べられない紙（同じ紙・かんたんすぎる紙）の注意。撮った紙の写真と、困った顔の太陽神の絵で見せる。責める言葉・減点は無い。返事：pass 大人が通す・'' 続ける
  async function kora(l, back) {
    var t = l.map(function (p) { return NOPE[p.st]; }).filter(function (x, i, a) { return a.indexOf(x) === i; }); return await sorry(l[0], t.join('<br>') + '<div class="sub">この紙は、今日の宿題には入らないよ。</div>', [back, '大人の方：今回は通す']) ? 'pass' : '';
  }
  // 同じページをもう一度撮った時（本人 2026-12-31「同じページを取ったらエラーが出るように」「ペナルティがあるような警告を」）：前の写真と今の写真を並べて知らせる。警告に書くのは、本当に起きる事だけ（時間は ふえない・親のリモコンに回数が出る）
  // s.onj＝[{ t 時刻, p ページ }]（30まで）。同じ回に2枚入っただけの時（dp.kai）は、うっかりなので数えない。返事：pass 大人が通す・toru 別のページを撮る・'' 続ける
  var ONW = 7 * 864e5;
  async function onaji(l) {
    var me = scene, n = 0, a = '', b = '', i, p = l.filter(function (x) { return !x.dp.kai; })[0] || l[0], kai = !!p.dp.kai, sm = !!s.small, m = /^t\d\d(\d\d)(\d\d)/.exec(p.dp.id), t, w, say;
    l.forEach(function (x) { if (x.dp.kai || x.onc) return; x.onc = 1; s.onj = (s.onj || []).concat({ t: Date.now(), p: x.raw && Pack.page(x.raw.pg) || 0 }).slice(-30); }); n = (s.onj || []).filter(function (x) { return Date.now() - x.t < ONW; }).length; Yomu.keep(); await save();
    a = kai ? await Yomu.img({ rid0: p.dp.rid }).catch(function () { return ''; }) : await Yomu.maeno(p.dp.id) || ''; b = await Yomu.img(p).catch(function () { return ''; }); var fin = function () { [a, b].forEach(function (u) { if (/^blob:/.test(u)) URL.revokeObjectURL(u); }); }; if (me !== scene) { fin(); return ''; }
    t = kai ? '同じ ページが、2まい あったよ' : 'この ページは、もう 撮ったよ';
    w = kai ? '数えるのは、1まい分だけだよ。' : (p.mk ? '同じ ページでは、遊べる時間は ふえないよ。' : '同じ ページは、宿題に 数えないよ。') + '<br>' + (n > 1 ? 'これで ' + n + '回目。おうちの人の 画面に のこったよ。' : 'くり返すと、おうちの人に 伝わるよ。');
    say = kai ? 'おなじ ページが、2まい あったよ。かぞえるのは、1まいだけだよ。' : 'この ページは、もう とったよ。' + (p.mk ? 'おなじ ページでは、じかんは ふえないよ。' : 'おなじ ページは、かぞえないよ。') + (n > 1 ? 'おうちの ひとの がめんに、のこったよ。' : 'くりかえすと、おうちの ひとに つたわるよ。') + 'べつの ページを、とってね。';
    var ph = function (u, c, x) { return '<figure class="onf' + (x ? ' x' : '') + '">' + (u ? '<img src="' + u + '" alt="">' : '<i></i>') + (x && !kai ? '<b>✕</b>' : '') + (sm ? '' : '<figcaption>' + c + '</figcaption>') + '</figure>'; };
    Sound.play(kai ? 'put' : 'gu'); mtSay(say); if (window.Matomete) Matomete.css();
    i = await ask('<div class="onj' + (kai ? '' : n > 1 ? ' l2' : ' l1') + '"><div class="onp">' + ph(a, kai ? '1まい目' : 'まえ' + (m ? '（' + +m[1] + '月' + +m[2] + '日）' : '')) + '<span aria-hidden="true">＝</span>' + ph(b, kai ? '2まい目' : 'いま', true) + '</div>' + (sm ? '' : '<div class="ont">' + t + '</div>') + (sm ? kai ? '' : '<div class="onw" aria-hidden="true">⚠</div>' : '<div class="onw">' + (kai ? '' : '⚠ ') + w + '</div>') + '</div>', sm && window.Matomete ? kai ? [Matomete.play5(), '大人の方：今回は通す'] : [Matomete.toru5(null), Matomete.play5(), '大人の方：今回は通す'] : kai ? ['わかった', '大人の方：今回は通す'] : ['別の ページを 撮る', 'わかった', '大人の方：今回は通す'], 'list onk' + (sm ? ' b5' : '')); fin(); if (kai) i++; return i === 2 ? 'pass' : i === 0 ? 'toru' : '';
  }
  async function sorry(p, t, b) {
    var me = scene, i, u = p.st === 'book' ? '' : await Yomu.img(p).catch(function () { return ''; }); if (me !== scene) { if (u) URL.revokeObjectURL(u); return 0; }
    i = await ask('<div class="kora">' + (p.st === 'book' ? bookPic(p.bk) : '<img class="kog" src="' + TY.src('komari') + '" alt="">' + (u ? '<span class="kop"><img src="' + u + '" alt="撮った紙">' + (Yomu.matsu(p) ? '' : '<b>✕</b>') + '</span>' : '')) + '</div>' + t, b, 'list'); if (u) URL.revokeObjectURL(u); return i;
  }
  // 紙の知らせ。全部読み終わってから、手が止まる切れ目で1回だけ（本人 12-28「ゲームの途中、読み込みが終わったタイミングで」）：地図・戦いの技を選ぶ所・レースとゲームセンターのメニュー・家やダンジョンで手が止まった時。撮影の画面へは移さない
  // 読めなかった紙は、写真から自動でやり直した後（yomikomi.js）でだけ知らせる。now＝切れ目を待たない（宿題の残りが無い時）。出したら true
  var KORA = false;
  async function chui(now) {
    if (KORA || !s || !mine() || Yomu.left() || Yomu.of('ok').some(function (p) { return !p.in; })) return false;
    var bad = Yomu.bad(), no = bad.filter(function (p) { return NOPE[p.st]; }), on1 = no.filter(function (p) { return p.st === 'same' && p.dp; }), ng = Yomu.of('ng').filter(function (p) { return !p.told; }), l = on1.length ? on1 : no.length ? no : ng.filter(function (p) { return p.dead; }); if (!l.length) l = ng.filter(function (p) { return p.re; }); if (!l.length) l = ng; if (!l.length && !Yomu.of('ok').length && !Yomu.of('play').length) l = Yomu.of('book').slice(0, 1);
    if (!l.length || !now && !(gapOk(true) || $('.arena') && nightOk(1500) && Date.now() - touched > 1500 && !T.paused)) return false;
    KORA = true; var st0 = l.map(function (p) { return p.st + (p.ver || 0); }), me = scene, pl = !!$('#fd'), h, p = l[0], r, go = false, tr = false; if (!pl) { T.pause(true); h = Bgm.hush(true); } var ura = p.st === 'ng' ? $('.tbn') : null, ut = ura && ura.nextElementSibling; [ura, ut].forEach(function (e) { if (e) e.style.visibility = 'hidden'; });   // 「読んでいるよ」「読めたら 出てくるよ」を、読めない知らせの後ろに残さない
    try {
      if (on1.length) { r = await onaji(l); tr = r === 'toru'; r = r === 'pass'; if (r) go = await otona(); }
      else if (no.length) { r = await kora(l, 'わかった') === 'pass'; if (r) go = await otona(); }
      else if (p.st === 'book') await sorry(p, '「' + esc(p.bk.t) + '」の表紙を おぼえたよ！<div class="sub">今度は、中のページを 食べさせてね。</div>', ['わかった']);
      else if (p.dead) { var mn = Yomu.of('ng').filter(Yomu.matsu).length; await sorry(p, s.small ? (p.lim ? 'きょうは、もう かみを よめないよ。' : 'いまは、かみを よめないよ。') + '<div class="sub">しゃしん ' + mn + 'まいは、とってあるよ。<br>' + (p.lim ? 'あした ひらくと、よむよ。' : 'あとで、また よむね。') + '</div>' : (p.lim ? 'きょうは、もう 紙を読めないよ。' : 'いまは、紙を読めないよ。') + '<div class="sub">撮った写真 ' + mn + 'まいは、とってあるよ。<br>' + (p.lim ? '明日 モンタマを開くと、読むよ。' : 'あとで、また読むね。') + '</div>', ['わかった']); }
      else if (p.re) go = await sorry(p, s.small ? 'まだ かみを よめていないよ。<div class="sub">しゃしんは、のこっているよ。あとで、また よむね。</div>' : 'まだ 紙を読めていないよ。<div class="sub">撮った写真は、残っているよ。電波が つながったら、また読むね。</div>', [s.small ? 'もういちど たべさせる' : 'もう1回 食べさせる', 'わかった']) === 0;
      else go = await sorry(p, s.small ? (l.length > 1 ? l.length + 'まいの かみの' : 'この かみの') + ' じが、よめなかったよ。' : (l.length > 1 ? l.length + 'まいの紙の' : 'この紙の') + '字が、うまく読めなかったよ。', s.small ? ['もういちど たべさせる', 'この かみは やめる'] : ['もう1回 食べさせる', 'この紙は やめる']) === 0;
      if (!pl && me === scene) { T.pause(false); Bgm.hush(h); } if (me !== scene) return true; if (go) [ura, ut].forEach(function (e) { if (e) e.style.visibility = ''; });
      if (go) { await Yomu.again(no.length > 0, l); return true; } if (r) return true;
      // 電波の失敗・1日に読める数の上限は、写真を残して、読めるようになった時に読む（yomikomi.js の soon）。前は上限の時に写真ごと消していた（お子さんの報告 2026-12-31）
      var now0 = Yomu.list(); l.forEach(function (p, i) { if (now0.indexOf(p) < 0 || p.st + (p.ver || 0) !== st0[i]) return; if (Yomu.matsu(p)) p.told = 1; else Yomu.drop(p); });   // 知らせを出している間に読み直しが始まった紙・読めた紙は、そのまま
      await Yomu.keep(); if (tr) { await save(); mtToru(); await new Promise(function () {}); } if (!Yomu.list().length) await Yomu.end(); if (me !== scene) return true; goatPut(true);
      // 最後の紙をあきらめた時は、宿題が無いのと同じ。戦いの途中でも、はじめの画面へ（戦いの続きは残す）。まだ知らせていない紙があれば、それを先に知らせる。めいろ・点つなぎの紙が残っていれば、それを始める
      if (needPaper() && !Yomu.bad().some(function (p) { return !p.told; })) { if (await yubiKami()) return true; var lv = s.live; title(); if (lv) { s.live = lv; save(); } }
      return true;
    } finally { KORA = false; }
  }
  // 大人の方の確認（暗証番号。kagi.js）
  function otona() { Sound.unlock(); return Kagi.ask(); }
  // ---- 今日の分の太陽神 ---- 画面のすみの小さい顔。解くたびに火がともり、紙で遊べる時間の間は へると消える。数え方は core.js の C.ow…、絵と背景の明るさは taiyo.js
  var TY = window.Taiyo;
  function hiN() { return hima() ? Matomete.hi(s) : C.owHi(s, today()); }
  // 夕方からの暗さ（yoru.js）と重ねて見えにくくならないように、その間は 半分までしか暗くしない
  function sora() { var a = $('.arena'); if (a) TY.sora(a, document.documentElement.classList.contains('yr1') ? Math.max(5, hiN()) : hiN()); }
  function goat(box, cls) {
    var o = C.owDay(s, today()); if (o.end || !box) return; load([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(TY.obi)); sora();
    box.appendChild(el('<div class="ygi ' + (cls || '') + '"><img alt=""><b></b></div>')); goatPut(true);
  }
  // 数と形を今の記録に合わせる。残り3問から、数と声で知らせる
  function goatPut(first) {
    if (!s || !$('.ygi')) return; var o = C.owDay(s, today()), k = hiN(), J = mine(); sora(); if (hima()) return $$('.ygi').forEach(function (g) { var t = mtFun(); if (g.dataset.yn === t && g.dataset.yk === 'h' + k) return; g.dataset.yn = t; g.dataset.yk = 'h' + k; $('img', g).src = TY.obi(k); $('b', g).innerHTML = (g.classList.contains('gd') ? '<small>太陽の</small>' : '') + t; g.classList.toggle('soon', mtLeft() <= 60); }); if (J && !eaten(J) && (!s.small || Yomu.left()) && !(o.k === 'pk' && o.left)) return $$('.ygi').forEach(function (g) { $('img', g).src = TY.obi(3); $('b', g).textContent = 'もぐもぐ…'; g.dataset.yn = ''; }); $$('.ygi').forEach(function (g) {
      var was = g.dataset.yk, n = g.dataset.yn, im = $('img', g), b = $('b', g); if (n === String(o.left) && was === String(k)) return; g.dataset.yk = k; g.dataset.yn = o.left; im.src = TY.obi(k); b.innerHTML = (g.classList.contains('gd') ? '<small>今日の宿題</small>' : '') + goatSay(o); g.classList.toggle('soon', o.left <= R.owari.soon);
      if (first === true) return; T.anim(im, [{ transform: 'none' }, { transform: 'scale(1.18,.86)', offset: .3 }, { transform: 'scale(.86,1.16)', offset: .65 }, { transform: 'none' }], 460); if (+n > o.left && o.left && o.left <= R.owari.soon) { Sound.play('put'); T.anim(b, [{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], 700); if (Yomi.ok()) Yomi.say(o.left === 1 ? 'さいごの 1もん' : 'あと ' + o.left + 'もん'); }
    });
  }
  // 今日の分が終わっていれば、太陽神が空へのぼる終わりの画面を出して true。戦いの途中では呼ばない（勝ってから）
  async function owDone() { if (!s || !s.friend) return false; mtKaki(); if (mtNext() && !KORA) { await matomeru(); return true; } if (hima()) return false; mtFuru(); if (s.mt && s.mt.end && await mtOwatta()) return true; if (mine()) {
      if (!advOk() || KORA) return false; var me = scene; await soak(); if (me !== scene) return true;
      while (mine()) {                           // 宿題の残りが無くなってから、食べられなかった紙の知らせ・点つなぎの紙・おしまい の順
        if (Yomu.left() || Yomu.of('ok').some(function (p) { return !p.in; }) || C.owNow(s, today()).length && !needPaper()) return false;   // 今日の紙がまだ1枚も入っていない日は、前の日の復習が残っていても、先に知らせる
        await miru(); if (me !== scene) return true;
        if (await chui(true)) { if (me !== scene) return true; continue; } if (KORA) return false;
        if (await yubiKami()) return true; if (me !== scene) return true; if (!mine()) break; await kamiOwari(); goatPut(true);
      } if (needPaper()) { title(); return true; }
    } var o = C.owDay(s, today()); if (o.end || o.left) return false; if (Pack.out(o.p)) { delete s.ow; fed(); await save(); return false; }   // 出すのをやめた紙（pack.js の OUT）は、解き終わったのではない
    if (!await furiGo()) return true; await owEnd(); return true; }
  // 解かずに撮った紙を解き終えた後の、少しの復習（furi.js）。true＝区切りの画面（owEnd）へ進む。false＝ほかの画面へ替わった・もどった（残りは s.furi にあり、次に「あそぶ」を押すと続きから）
  function furiNita(p, i) { return !!Pack.like(p, i, Math.random); }
  function furiMada() { var f = window.Furi && papery() && !KORA ? Furi.now(s, today()) : null; return !!f && !f.ok && !s.ow.end && !s.ow.left; }
  async function furiGo() {
    if (!window.Furi || !window.Matomete || !papery() || (R.pack.furi.g || []).indexOf(s.pack && s.pack.g) < 0 || HOLD || nextN() || Furi.kami(s).some(function (id) { return C.gk.of(s, id); })) return true;
    var f = Furi.start(s, today(), C.packOf(s).filter(function (y) { return !C.gk.of(s, y.id); }), R.pack, furiNita, Math.random), me, q, a, p, x, v, z, r; if (!f || f.n >= f.l.length) return true; Matomete.css(); Furi.css(); await save();
    me = show(mtBox('あと すこし！', '<div class="mt-c one"><img class="mt-y" src="' + TY.src('kotae') + '" alt="">' + Furi.michi(f, 1) + '<p>' + (f.l.length - f.n) + '問 復習したら、<br>次の 紙を 撮ろう！</p><button class="mt-b" data-mt="1">復習 する</button></div>'));
    mtSay((f.n ? '' : 'かみの もんだい、ぜんぶ とけたね！ ') + 'あと ' + (f.l.length - f.n) + 'もん ふくしゅうしたら、つぎの かみを とろう。'); await mtPush(); if (me !== scene) return false;
    me = show('<div class="top"><div class="me" style="font-size:22px">復習</div></div><div class="dojo mtf" style="background-image:url(' + scenery() + ')"></div><div class="cmd"></div>'); Bgm.play('study');
    var cmd = $('.cmd'), bar = function (now) { $('.mtf').innerHTML = '<div class="mt-f"><div>' + Furi.michi(f, now) + '</div></div>'; }, P = function (k) { return C.packOf(s).filter(function (y) { return y.id === k; })[0]; };
    while (f.n < f.l.length) {
      bar(1); q = f.l[f.n]; a = q.k.split(':'); p = P(a[0]); v = Tochu.get('furi'); z = v && v.n === f.n && v.q && v.q.x && v.q.x.k === q.k && tochuQ(v);
      if (!z) { x = p && p.q[a[1]] ? q.y ? likeL({ p: p, i: +a[1] }) : Pack.make(p, +a[1], Math.random) : null; if (!x) { Furi.toita(s); save(); continue; } z = { b: 'pk', id: p.id, x: x, h: q.y ? '数字を変えた問題' : p.q[a[1]] && (s.pack.st[a[0]] || {})[a[1]] && s.pack.st[a[0]][a[1]].w ? '前にまちがえた問題' : '紙の問題を もう一度' }; }
      r = await quizBox(cmd, { sub: 'pk', step: z.id, x: z.x, quit: true, head: z.h, tc: tochuBox('furi', f.n, z, v && z === v.q && v.w), done: function (r) { var e = C.subDone(s, r, today()); Furi.toita(s); Tochu.del('furi'); save(); bar(); return { exp: e, say: r.right ? '正解！' : 'できた！', ms: 700 }; } });
      if (me !== scene) return false; if (!r) { title(); return false; }
    }
    log('furi', f.l.length); return true;
  }
  // 次に食べる紙の、まだ解いていない問題の数
  function nextN() { var p = C.owPaper(s, today()); return p ? C.packDue(s, today()).filter(function (q) { return q.o === 0 && q.p.id === p; }).length : 0; }
  var HOUSE = '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true" style="vertical-align:-5px;margin-right:6px"><path d="M12 3 2 12h3v8h5v-6h4v6h5v-8h3z"/></svg>';
  // 紙を解き終えた後の区切りの画面（絵は Astra3、2027-01-02）：解いた紙 → カメラ → 太陽神。大きいボタンは「カメラを ひらく」1つ
  // 「冒険へもどる」は rules.json の pack.furi.modoru の1か所で決める：0＝外す（本人の決定 2027-01-02。次の紙を食べさせるまで「あそぶ」もこの画面へもどる＝kugiriTome）／1＝小さく残す
  // 行き止まりにしない（本人 2027-01-02「区切りの画面から家などへ必ず移れるように」）：「自分の家」（入れる子だけ）と「はじめの画面へ」を、いつも絵のボタンで出す
  async function kugiriShow(o, fr, np) {
    var m0 = scene, ids = [o.p].concat(o.b || []), p, bk, pg = 0, jun, g2 = s.pack.g === 2, RB = QuizKyouka.ruby;
    if (window.Nanpe) { if (!HOLD) { jun = await Pack.get('jun').catch(function () {}); if (m0 !== scene) return; Nanpe.take(s, Pack.all(), jun || []); } p = C.packOf(s).filter(function (x) { return ids.indexOf(x.id) >= 0 && x.bk; }).sort(function (a, b) { return ids.indexOf(b.id) - ids.indexOf(a.id); })[0]; bk = p ? Nanpe.of(s, p.bk.id) : null; if (bk && !bk.owari) pg = bk.tsugi || 0; }
    var ya = '<svg viewBox="0 0 50 50" aria-hidden="true"><path d="M4 17h20V6l22 19-22 19V33H4z" fill="#ffb52b" stroke="#703c17" stroke-width="4" stroke-linejoin="round"/></svg>';
    var cam = '<svg viewBox="0 0 112 96" aria-hidden="true" stroke="#213758" stroke-width="6"><path d="M8 30q0-8 8-8h16l9-13h30l9 13h16q8 0 8 8v48q0 9-9 9H17q-9 0-9-9z" fill="#66ceff" stroke-linejoin="round"/><path d="M11 60h90v16q0 8-7 8H18q-7 0-7-8z" fill="#3797da" stroke="none"/><circle cx="56" cy="53" r="27" fill="white"/><circle cx="56" cy="53" r="15" fill="#2365ad"/><circle cx="51" cy="48" r="5" fill="white" stroke="none"/><circle cx="90" cy="34" r="5" fill="#ffdf58" stroke-width="3"/></svg>';
    var n = o.ok + (fr && fr.d === today() && fr.n || 0), mo = !np && R.pack.furi.modoru;
    show('<div class="scr title fine yge kgpaper" style="background-image:url(' + scenery(ART.bg.end) + ')"><div class="panel ygp"><b>' + (n ? n + (g2 ? 'もん' : RB('問《もん》')) + ' できた！' : 'できたね！') + '</b><h2 class="ygb">' + (g2 ? 'つぎの かみを とろう' : RB('次《つぎ》の 紙《かみ》を 撮《と》ろう')) + '</h2><div class="kgflow" aria-hidden="true"><i>' + Matomete.kami(0) + '</i>' + ya + cam + ya + '<img src="' + TY.src('tomoru') + '" alt=""></div>' + (pg ? '<strong>' + pg + ' ページ</strong>' : '') + '<button class="go noic" id="cam">' + cam + 'カメラを ひらく</button><div class="kgsub">' + (mo ? '<button id="mo">' + boken() + '冒険へもどる</button>' : '') + (ieOk() ? '<button id="kie"><i class="kgpi"><img src="img/tochi.webp" alt=""></i>自分の家へ</button>' : '') + '<button id="fin"><i class="kgpi lg"><img src="' + ART.top.logo + '" alt=""></i>はじめの画面へ</button></div></div></div>');
    Bgm.play('title'); if (np !== undefined) Sound.play('win'); on('#cam', toToru); on('#fin', function () { title(); }); on('#mo', owAgain); on('#kie', ieGo);
    mtSay('できたね！ ' + (pg ? pg + 'ページを ' : 'つぎの かみを ') + 'カメラで とって、' + TY.y + 'に たべさせよう。');
  }
  // 区切りの後、次の紙を食べさせるまで遊びを始めない（「冒険へもどる」を外した時だけ）。「続けて遊べる」（s.ow.go。おうちの方の設定でも、終わった後に「あそぶ」を押した印でも）では ぬけない。止めないのは、大人が「紙なしで始める」を押した日（fr.oya）と、紙で遊べる時間がある間だけ
  // 復習の付かない日（先に紙で解いた紙だけの日など）も、今日 出せる問題が もう1つも無ければ、同じ画面で次の紙をさそう（kara。同じ問題を3回 出さないため）
  function kugiriTome() {
    if (!R.pack.furi || R.pack.furi.modoru || !papery() || !s.ow || s.ow.d !== today() || !s.ow.end || hima() || C.owPaper(s, today())) return false;
    var f = window.Furi && Furi.now(s, today()); return f && f.ok ? !f.oya : kara() && !(s.km && s.km.d === today() && s.km.why === 'oya');
  }
  function kugiriOya() { var f = window.Furi && Furi.now(s, today()); if (f && f.ok) f.oya = 1; else s.km = { d: today(), why: 'oya' }; save(); }   // 大人が「紙なしで始める」を押した
  async function owEnd() {
    var m0 = scene; await news(1); if (m0 !== scene) return;
    var o = C.owDay(s, today()), go = o.go, sm = !!s.small, nx = nextN(), cv = s.cave && !s.cave.over, np, sk = sm ? null : C.gk.end(s, today()); AU = null; o.end = 1; var fr = window.Furi && !sm && !sk && !nx && Furi.now(s, today()); if (fr) fr.ok = 1; np = needPaper();   // np＝前の日の残りが終わった。続きは、今日の紙を食べさせてから
    await save(); if (!nx && window.Hikae) setTimeout(function () { Hikae.run(1).catch(function () {}); }, 1500); log('owari', o.ok + '/' + o.N); await load([TY.src('tomoru')]);
    if (fr) { if (m0 === scene) await kugiriShow(o, fr, np); return; }
    var bm = sm ? null : C.door(s).end ? null : C.bossId(s), me = show('<div class="scr title fine px yge' + (T.still ? ' nomo' : '') + '" style="background-image:url(' + scenery(ART.bg.end) + ')"><h1>' + (o.k !== 'pk' ? '今日の分、できた！' : nx ? '1つ できた！' : sk ? 'にた問題、できた！' : '宿題、全部できた！') + '</h1><div class="ygs"><img src="' + TY.src('tomoru') + '" alt=""></div><div class="ygp"></div></div>'), im = $('.ygs img'), i, c = s.opt.calm || T.still; TY.sora($('.yge'), 9); Bgm.play('title'); Sound.play('win');
    if (Yomi.ok()) Yomi.say(o.ok + 'もん、できたね。' + (nx ? 'つぎの しゅくだいも、あるよ。' : 'きょうの ぶんは、できたよ。'));
    await T.wait(900); if (me !== scene) return;
    if (c) await T.anim(im, [{ opacity: 1 }, { opacity: 0 }], 900, { fill: 'forwards' });
    else { await T.anim(im, [0, -9, 0, -9, 0].map(function (y) { return { transform: 'translateY(' + y + '%)' }; }), 900); if (me !== scene) return; var up = T.anim(im, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-45%)', opacity: 1, offset: .5 }, { transform: 'translateY(-130%)', opacity: 0 }], 2100, { fill: 'forwards' }); await up; }
    if (me !== scene) return; $('.ygs').remove();
    if (sk) {                                    // 学校の宿題のおしまい（gakkou.js）：紙はランドセルへ・育つ子・次はいつ出るか
      var gr = Gakkou.ruby, bt = '<div class="row c gke">' + (nx ? '<button class="go" id="mo" data-ic="📝">' + gr('次《つぎ》の 宿題《しゅくだい》を 始《はじ》める') + '<small style="display:block">あと' + nx + gr('問《もん》') + '</small></button>' : np ? '<button class="go" id="cam">📷 ' + gr('宿題《しゅくだい》を 食《た》べさせる') + '</button>' : '<button class="go" id="mo">' + boken() + '<span>' + gr('冒険《ぼうけん》へ もどる') + '</span>' + '</button>') + '<button id="fin">' + HOUSE + gr('はじめの 画面《がめん》へ') + '</button>' + (np ? '' : '<button id="cam">📷 ' + gr('ほかの 紙《かみ》も 食《た》べさせる') + '</button>') + '</div>', gp = Gakkou.owari(sk, { auto: Yomi.ok() && s.opt.sound }); $('h1').remove(); $('.ygp').textContent = ''; $('.ygp').appendChild(gp); gp.insertAdjacentHTML('beforeend', bt + '<div class="prt"></div>'); Sound.play(sk.up ? 'win' : 'get');
      on('#fin', function () { title(); }); on('#mo', owAgain); on('#cam', toToru); printOn(); return;
    }
    $('.ygp').innerHTML = '<div class="panel c"><b class="ygb">' + (nx ? '次の宿題が あるよ！' : '今日の分は できた！') + '</b><div class="svn"><span><b>' + o.ok + '</b>問 できた</span>' + (o.w ? '<span>モンスター <b>' + o.w + '</b><ruby>体<rt>たい</rt></ruby></span>' : '') + '</div>' + (o.dr ? '<div class="sub">むずかしい' + o.dr + '問は、また明日。</div>' : '') + (nx ? '<div class="row c"><button class="go" id="mo" data-ic="📝">宿題を始める<small style="display:block">あと' + nx + '問</small></button></div>' : '<div class="ygn">' + (bm ? '<img src="' + monArt(bm).wild + '" alt="">' : '<img src="' + friendArt(s.friend).joy + '" alt="">') + '<span>続きは、ちゃんと残っているよ。<br>' + (cv ? '次は、<b>ダンジョンの続き</b>から！' : bm ? '次は、<b>' + esc(C.nameOf(s, bm)) + '</b>が待っている！' : 'また明日、遊ぼうね！') + '</span></div>') + '<div class="prt"></div><div class="row c"><button' + (nx || np ? '' : ' class="go"') + ' id="fin">' + HOUSE + 'はじめの画面へ</button>' + (!sm && o.k === 'pk' ? (np ? '<button class="go" id="cam">📷 宿題を食べさせる</button>' : '<button id="cam">📷 次のページを撮る</button>') : '') + (nx || np ? '' : '<button id="mo">' + (sm ? 'もう' + C.owQuota(s) + '問やる' : boken() + '冒険へもどる') + '</button>') + (go && !np ? '<button id="fr">まだ遊ぶ</button>' : '') + '</div></div>';
    on('#fin', function () { title(); }); on('#mo', owAgain); on('#fr', resume); on('#cam', toToru); printOn();
  }
  // 出す前の見直し：中継が「もう一度見た方がよい所」を付けた紙（p.raw.me）だけ、1か所ずつ、2か所まで。答えは見せない。1枚につき1回
  var MIRU = false;
  async function miru() {
    var J = mine() || Yomu.job(), me = scene, l, i, k, p, u; if (MIRU || !window.Gakkou || !J || J.all || J.w !== GameSave.id() || solving()) return; l = Yomu.list().filter(function (p) { return p.sk && p.in && p.raw && Array.isArray(p.raw.me) && (p.mi || 0) < Math.min(2, p.raw.me.length); }); if (!l.length) return; MIRU = true;
    try { for (i = 0; i < l.length; i++) { p = l[i]; u = await Yomu.img(p).catch(function () { return ''; }); for (k = p.mi || 0; k < Math.min(2, p.raw.me.length) && me === scene; k++) await new Promise(function (ok) { var o = el('<div class="ov mid" style="overflow:auto;background:rgba(30,24,50,.72)"></div>'), t = setInterval(function () { if (!o.isConnected) fin(); }, 300), fin = function () { clearInterval(t); o.remove(); ok(); }; o.appendChild(Gakkou.minaosu(p.raw.me[k], u, { auto: Yomi.ok() && s.opt.sound, n: p.raw.n, gk: s.gk && s.gk.n, ok: function () { Sound.play('tap'); p.mi = k + 1; Yomu.keep(); fin(); } })); document.body.appendChild(o); }); if (u) URL.revokeObjectURL(u); } } finally { MIRU = false; }
  }
  async function owAgain() { if (!s.small && !C.owPaper(s, today())) { C.owDay(s, today()).go = 1; await save(); return resume(); } C.owMore(s, today()); await save(); if (s.ow.k === 'pk') return homework(); resume(); }
  // ---- 「3問だけ」（1年の算数）。1回押すと最初の1問が出て、3問で終わる（中身は san.js） ----
  async function san() { if (s.small) { delete s.live; return field(); }   // 小さい子には出さない（字を読む問題なので）
    var S = San.next(s, today()), lv0 = s.hero.lv, fa = friendArt(s.friend), me, cmd, r, used = []; if (!S) return home();
    me = show('<div class="top"><div class="me" style="font-size:22px">3問だけ</div>' + BK + '</div><div class="dojo snb" style="background-image:url(' + scenery() + ')"><div class="snp"></div><div class="snf"></div></div><div class="cmd"></div>'); cmd = $('.cmd'); on('#bk', home); live({ k: 'san' }); Bgm.play('study');
    do {
      var n = s.san && s.san.now ? s.san.now.n : 0, held = HELD && HELD.k === 'san' && HELD.q.step === S.id, x = held ? HELD.q.x : null, left = San.N - n; for (var t = 0; !held && t < 30; t++) { x = San.make(S.id, n, Math.random); if (used.indexOf(x.k) < 0 && used.indexOf(x.f) < 0) break; } used.push(x.k); if (x.f) used.push(x.f);   // 3問の中で、同じ問題・同じ聞き方を出さない
     
      $('.snp').innerHTML = [0, 1, 2].map(function (i) { return '<i class="' + (i < n ? 'y' : i === n ? 'n' : '') + '"></i>'; }).join('') + '<b>' + (left > 1 ? 'あと' + left + '問で終わり' : 'これで最後') + '</b>' + (Yomi.ok() ? '<button class="vb" data-vb=".snp" aria-label="のこりの数を読む">🔊</button>' : ''); $('.snf').innerHTML = x.fig || '<img class="' + (fa.flip ? 'fl' : '') + '" src="' + fa.idle + '" alt="">'; $('.snf').classList.toggle('no', !x.fig);
      on('[data-p]', function (g) { var b = $('.cmd [data-q="' + g.dataset.p + '"]'); if (b && !b.disabled) b.click(); }, $('.snf'));
      r = await quizBox(cmd, { sub: 'q3', step: S.id, x: x, head: S.name, lost: 'おしい！ いっしょに見てみよう', done: function (r) { var e = C.subDone(s, r, today()); save(); return { exp: e, say: r.end ? '3問できた！' : 'その調子！', ms: 800 }; } }); if (me !== scene) return;
    } while (!r.end);
    log('san', S.id); delete s.live; await save(); if (me !== scene) return; $('.snp').innerHTML = '<i class="y"></i><i class="y"></i><i class="y"></i><b>終わり！</b>'; $('.snf').innerHTML = '<img class="' + (fa.flip ? 'fl' : '') + '" src="' + fa.joy + '" alt="">'; $('.snf').classList.add('no'); Sound.play('win');
    prize({ coin: R.san.coin }); var more = San.next(s, today()), i = await ask('<b>おしまい！ 3問できた！</b><br>' + coins('＋' + R.san.coin), ['つづきから遊ぶ'].concat(more ? ['もう3問'] : [], ['今日は終わり'])); if (me !== scene) return; await grew(lv0); if (i === 1 && more) return san(); home(); if (!i && $('#go')) $('#go').click();
  }
  // 大人だけが進めるように、暗証番号を聞く。合っていれば true
  async function grown() { var me = scene, ok = await otona(); return me === scene && ok; }
  // はじめの画面の「おうちの方へ」。データ・名前・使う子を替える所は、ここだけ（子どもの画面には出さない）
  // 本人 12-28「パット見でわかりにくい。リモコンも足して」：一番上に親のリモコン、次に絵と短い言葉のタイル、入／切のスイッチ、めったに使わない物は「そのほか」。大人の画面なので、ふりがなは付けない
  async function parents() {
    if (!await grown()) return; var me = scene; KIDS = await GameSave.all(); if (me !== scene) return;
    var two = roster().length > 1, km = $('#tr') && s.friend && !s.small && !s.oya && s.pack && s.pack.g, np = km && needPaper(), was = !!s.opt.nokami;   // km＝紙を食べさせてから遊ぶ決まり（小学生の、はじめの画面だけ）
    var DO = { nashi: function () { if (kugiriTome()) kugiriOya(); fed('oya'); title(); }, kodomo: whoseGame, namae: namesSet, data: who, toru: function () { location.href = 'toru/'; }, rimo: openRimo };
    var s0 = s, lm = s && s.hero && s.hero.lim;   // きょうだいを追い越さない決まり（enkaku.js の limit）
    var tile = function (k, ic, t, sub) { return '<button class="oyt noic" data-go="' + k + '"><i aria-hidden="true">' + ic + '</i><b>' + t + '</b><small>' + sub + '</small></button>'; };
    var o = el('<div class="ov mid"><div class="panel oya noruby novb" role="dialog" aria-label="おうちの方へ"><div class="oyh"><h2>おうちの方へ</h2><button class="noic" data-go="">とじる</button></div>' + rimoBtn()
      + (np ? '<button class="oyn noic" data-go="nashi"><i aria-hidden="true">🔓</i><b>今日は紙なしで始める</b></button>' : '')
      + '<div class="oyg">' + tile('namae', '🧒', '名前と学年', NM.length ? '直す' : '入れる') + tile(two ? 'kodomo' : 'data', '👦👧', '遊ぶ子', two ? 'ほかの子に変える' : 'ほかの記録・新しく') + tile('toru', '📄', '宿題の記録', '取り込みも') + (s && s.friend ? tile('kami', '🖨️', '壁に貼る紙', '今日の分を印刷') + tile('osie', OshiE.PIC, '教えた問題', 'しるしを付ける・外す') : '') + '</div><div class="prt"></div>'
      + (km ? '<div class="oys"><button class="noic" id="oysw" role="switch"><b>紙を食べさせてから遊ぶ</b><span class="osw"><em></em><i></i></span></button><p></p></div>' : '')
      + (two || lm ? '<details class="oyo"><summary>そのほか</summary>' + (two ? '<button class="noic" data-go="data">ほかの記録に変える・新しく始める</button>' : '') + (lm ? '<button class="noic" id="oylim">レベル' + lm + 'で止まる決まりを外す</button>' : '') + '</details>' : '') + '</div></div>');
    function sw() { var b = $('#oysw', o), y = !s.opt.nokami; if (!b) return; b.setAttribute('aria-checked', y); $('em', b).textContent = y ? 'する' : 'しない'; $('.oys p', o).textContent = y ? 'その日の宿題の紙を撮るまで、冒険を始められません（宿題が残っている日は、始められます）。' : '紙を撮らなくても、冒険を始められます。'; }
    on('#oylim', async function (b) {   // レベル・たまった経験値・ボスの勝ち数は、変えない
      if (await ask('<span class="noruby">レベル' + lm + 'で止まる決まりを外しますか？<div class="sub">相手のレベルを気にせず、先へ進めるようになります。<br>親のリモコンで相手が決まっている間は、次に相手のレベルが届くと、また元に戻ります。先に「決めない」を選んでください。</div></span>', ['やめる', '外す'], 'novb') !== 1 || me !== scene || s !== s0 || s.hero.lim !== lm) return; Enkaku.limOff(s, GameSave.id()); if (await save()) b.remove();
    }, o);
    sw(); on('#oysw', function () { s.opt.nokami = !s.opt.nokami; save(); sw(); }, o);
    on('[data-go]', async function (b) { var k = b.dataset.go; if (k === 'rimo') return openRimo(); if (k === 'osie') return OshiE.list(); if (k === 'kami') { b.disabled = true; await printOn($('.prt', o)); b.disabled = false; if (o.isConnected && !$('.prt button', o)) $('.prt', o).textContent = '今日は、まだ解いた問題がありません。'; return; } o.remove(); if (!!s.opt.nokami !== was) await save(); if (me !== scene) return; if (k) return DO[k](); if (!!s.opt.nokami !== was) title(); }, o);
    ['', np ? 'nashi' : null, two ? 'kodomo' : null, 'namae', 'data', 'toru'].filter(function (k) { return k !== null; }).forEach(function (k, i) { var b = $('[data-go="' + k + '"]', o); if (b) b.dataset.i = i; });   // 点検（test/）が、前と同じ番号で押せるように
    document.body.appendChild(o);
  }
  // 親のリモコン（../enkaku/）を開くボタン。開けるのは、勉強アプリにつないだ端末（親のスマホ）だけ。お子さんの端末には親の鍵が無いので、開かずに、どこで開くかだけを伝える（鍵は、ここでは読まない・残さない）
  function oyaPhone() { return !!(window.Hikae && (Hikae.full && Hikae.full() || Hikae.rimo && Hikae.rimo())); }
  function rimoBtn() { return '<button class="oyr noic" data-go="rimo"><svg viewBox="0 0 40 60" aria-hidden="true"><rect x="7" y="2" width="26" height="56" rx="8" fill="#fff" stroke="#0f3d7a" stroke-width="3"/><circle cx="20" cy="14" r="6" fill="#e0392b"/><g fill="#1f6fd0"><circle cx="14" cy="29" r="3.4"/><circle cx="26" cy="29" r="3.4"/><circle cx="14" cy="39" r="3.4"/><circle cx="26" cy="39" r="3.4"/></g><rect x="12" y="47" width="16" height="5" rx="2.5" fill="#f2b705"/></svg><span><b>親のリモコン</b><small>' + (oyaPhone() ? 'ゲームを止める・終わる時間を決める' : '親のスマホで開きます') + '</small></span><u aria-hidden="true">' + (oyaPhone() ? '▶' : '') + '</u></button>'; }
  async function openRimo() { if (oyaPhone()) { await save(); location.href = '../enkaku/'; return; } await ask('<span class="noruby">この端末では、親のリモコンは開きません。<div class="sub">お子さんが操作できないようにするためです。<br>勉強アプリを使っている、お父さん・お母さんのスマホで、モンタマの「おうちの方へ」から開いてください。</div></span>', ['わかった'], 'novb'); }
  // 記録を替える（おとな向け）。替えたら、この端末を使う子の記録として覚える。前の記録は残る
  async function who() {
    var me = scene; KIDS = await GameSave.all(); var cur = GameSave.id(), L = KIDS.filter(function (k) { return k.id !== cur; }), all = OWN === '*' && NM.length, free = !all && Namae.IDS.filter(function (i) { return i !== cur && !KIDS.some(function (k) { return k.id === i; }) && !NM.some(function (x) { return x.id === i; }); })[0];
    var i = await ask('どのデータで遊ぶ？<br><span class="sub">今は ' + (s.friend ? kname(cur, s) : '新しいデータ') + '。変えても、消えません。</span>', ['もどる'].concat(L.map(function (k) { return kname(k.id, k.v); }), free ? ['新しく始める'] : []), 'list'); if (!i || me !== scene) return;
    var k = L[i - 1], id = k ? k.id : free, from = s.oya && OWN && OWN !== '*' ? OWN : cur; try { if (!(k && k.v.oya) && from !== id) await bind(from, id); } catch (e) { console.error(e); return ask('保存できませんでした。<br>もう一度押してください。', ['わかった']); } await open1(id, k && k.v); home0();
  }
  // 大人の記録（v.oya）は、開いている間だけ。使う子の記録は替えないので、次に開いた時は子どもの記録で始まる。子どもの一覧には出さない
  function kname(id, v) { var n = NM.filter(function (y) { return y.id === id; })[0]; return (n ? '<span class="noruby">' + esc(n.n) + '</span>' : esc(v.hero.name)) + ' レベル' + v.hero.lv; }
  // 記録 a を使っていた子が、記録 b を使うようにする。b がほかの子の物なら、入れかえる
  async function bind(a, b) {
    if (OWN === '*') return; var l = NM.map(function (x) { return Object.assign({}, x, { id: x.id === a ? b : x.id === b ? a : x.id }); }); if (l.length) await Namae.put(l); await Namae.setOwn(b); NM = l; OWN = b;
  }
  async function open1(id, v) { GameSave.use(id); s = v || C.newSave(Date.now()); HOLD = 0; rested = soon = false; await copyOld(s); fix(s); apply(); await dressUp(); }   // 記録を1つ開く。無ければ新しい記録
  // ---- 名前のボタン（中身と置き場所は namae.js。名前は端末の中だけ） ----
  // 選ぶ物の一覧。名前のボタンを作っていなくても、記録が2人分以上あれば、その記録から選ぶ
  // 1人1台が基本。名前を入れていない端末に記録が2つ以上ある時は、最後に遊んだ物を使う（ほかの記録は消さず、「おうちの方へ」から開ける）。使う子（OWN）が決まっていれば、開いた時に聞かずに、その子で始める。asks＝「だれが遊ぶ？」を聞く端末か
  function asks() { return OWN === '*' || !OWN && roster().length > 1; }
  async function whoBtn() { var me = scene; KIDS = await GameSave.all(); if (me === scene) home0(); }
  function home0() { if (OWN === '*' && roster().length) names(); else if (asks()) whoseGame(); else title(); }
  function roster() { if (NM.length) return NM; var l = KIDS.filter(function (k) { return k.v.friend && !k.v.oya; }); return l.length > 1 ? l.map(function (k) { return { n: k.v.hero.name + ' レベル' + k.v.hero.lv, id: k.id }; }) : []; }
  // だれが遊ぶ？（起動した時は、必ずここから）。go＝'toru' なら、選んだ子で取り込みページへ
  function names(go) {
    AWAY = 0; var RO = roster(), me = show('<div class="scr title ttl nmt"><h1><img src="' + ART.top.logo + '" alt="' + ART.top.name + '"></h1><div class="act' + (T.still ? ' still' : '') + '"><img class="pt" src="' + ART.top.pets + '" alt=""><img class="kd" src="' + ART.top.kids + '" alt=""></div><div class="gos"><div class="nmq">' + (go ? 'だれの宿題？' : 'だれが遊ぶ？') + '</div><div class="nms">' + RO.map(function (x, i) { return '<button data-n="' + i + '" class="noruby n' + i + '"><i class="novb">' + Namae.MARK[i % 4] + '</i><b>' + esc(x.n) + '</b></button>'; }).join('') + '</div><div class="sb1">' + (go ? '<button id="no" class="bkb">' + BKI + '</button>' : '<button id="ot">おうちの方へ</button>') + '</div></div></div>'); Bgm.play('title'); Pack.load(function () {});
    on('[data-n]', async function (b) {
      if (me !== scene) return; me = -1; var x = RO[+b.dataset.n], L; try { L = await GameSave.all(); } catch (e) { console.error(e); me = scene; return ask('記録を読めませんでした。<br>もう一度押してください。', ['わかった']); }
      KIDS = L; var v = (L.filter(function (k) { return k.id === x.id; })[0] || {}).v; await open1(x.id, v);
      if (!s.friend) return opening(x); if (go) return toToru(); if (s.small) return resume(); title();   // 小さい子は、字が読めなくても進めるように、すぐ冒険へ。ほかの子は、何で始めるか（宿題・3問だけ・つづき）は、次の画面で選ぶ
    });
    on('#no', function () { names(); }); on('#ot', parents);
  }
  // この端末は、だれの物か（最初の1回と、大人が替える時だけ）。l＝リンクから来た名前の一覧。l が無ければ、今の名前か記録から選ぶ
  function whoseGame(l) {
    var RO = l || roster(), me = show('<div class="scr title ttl nmt own"><h1><img src="' + ART.top.logo + '" alt="' + ART.top.name + '"></h1><div class="act' + (T.still ? ' still' : '') + '"><img class="pt" src="' + ART.top.pets + '" alt=""><img class="kd" src="' + ART.top.kids + '" alt=""></div><div class="gos"><div class="nmq">これは、だれのゲーム？</div><div class="nms">' + RO.map(function (x, i) { return '<button data-n="' + i + '" class="noruby n' + i % 4 + '"><i class="novb">' + Namae.MARK[i % 4] + '</i><b>' + esc(x.n) + '</b></button>'; }).join('') + '</div><div class="sb1"><button id="ot">おうちの方へ</button></div></div></div>'); Bgm.play('title');
    on('#ot', async function () {
      if (!await grown()) return; var i = await ask('おうちの方へ<div class="sub">使う子を1人選ぶと、次からは、すぐその子で始まります。</div>', ['もどる', '1台を何人かで使う', '名前と学年を直す'], 'list'); if (me !== scene || !i) return; if (i === 2) return namesSet(l);
      try { if (l) { NM = Namae.place(l, (await GameSave.all()).map(function (k) { return k.id; })); await Namae.put(NM); } await Namae.setOwn('*'); OWN = '*'; } catch (e) { console.error(e); return ask('保存できませんでした。<br>もう一度押してください。', ['わかった']); } names();
    });
    on('[data-n]', async function (b) { if (me !== scene) return; var x = RO[+b.dataset.n]; if (await ask('<span class="noruby">' + esc(x.n) + '</span> のゲームにする？<div class="sub">次からは、すぐ始まるよ。</div>', ['はい', '選び直す'])) return; if (me === scene) owner(RO, x, !!l); });
  }
  // x をこの端末を使う子に決めて、始める。まだ記録と結んでいない時に、だれの物か分からない記録があれば、続きにするかを聞く（勝手に決めない・消さない）
  async function owner(l, x, link) {
    var me = scene, L, k, fit = false; try { L = await GameSave.all(); } catch (e) { console.error(e); return ask('記録を読めませんでした。<br>もう一度押してください。', ['わかった']); } if (me !== scene) return;
    if (!x.id) {
      var R0 = L.filter(function (y) { return y.v.friend && !y.v.oya && !l.some(function (z) { return z.id === y.id; }); }); R0.sort(function (y, z) { return (z.id === OWN) - (y.id === OWN) || (z.v.at || 0) - (y.v.at || 0); }); if (R0.length) { var i = await ask('前に遊んだデータがあるよ。続きから遊ぶ？', R0.map(function (y) { return '続きから　' + esc(y.v.hero.name) + ' レベル' + y.v.hero.lv; }).concat('新しく始める'), 'list'); if (me !== scene) return; k = R0[i]; }
      if (k) { x.id = k.id; var g = +x.k[1], sm = k.v.small ? k.v.small.age >= 5 ? 'y5' : 'y3' : ''; if (x.k[0] === 'y' ? sm !== x.k : sm || !k.v.pack || k.v.pack.g !== g) { fit = !await ask('<span class="noruby">' + esc(x.n) + '</span> に合わせる？<div class="sub">今は ' + (sm ? R.osusume[sm].name : (k.v.pack && k.v.pack.g || k.v.hero.grade || 1) + '年生') + ' の設定。<br>合わせると ' + R.osusume[x.k].name + ' の設定。<br>レベルと仲間は、そのまま。</div>', ['合わせる（おすすめ）', '今のまま']); if (me !== scene) return; if (fit && !await otona()) fit = false; if (me !== scene) return; } }
    }
    var was = GameSave.id(), at = l.indexOf(x), nl = l; try {
      if (link) nl = Namae.place(l, L.map(function (y) { return y.id; })); var id = nl[at].id; k = L.filter(function (y) { return y.id === id; })[0];
      if (fit) { HOLD = 1; GameSave.use(id); await copyOld(k.v); fix(k.v); C.osusume(k.v, x.k, x.c, Chiisai); await GameSave.put(k.v); }
      if (link) await Namae.put(nl); await Namae.setOwn(id); if (link) NM = nl; OWN = id;
    } catch (e) { console.error(e); GameSave.use(was); HOLD = 0; return ask('保存できませんでした。<br>前の記録は消えていません。<br>もう一度押してください。', ['わかった']); }
    KIDS = await GameSave.all(); await open1(id, k && k.v); if (!s.friend) return opening(NM.filter(function (y) { return y.id === id; })[0]); home0();
  }
  // しばらく閉じていた時も、起動した時と同じに、だれが遊ぶかを確かめる。戦いや問題の途中では聞かず、地図などにもどった時に聞く
  ['visibilitychange', 'pageshow'].forEach(function (k) { (k === 'pageshow' ? window : document).addEventListener(k, function () { if (!document.hidden && s && s.friend && !HOLD && GameSave.check) GameSave.check(s); }); });   // ほかの画面で進んでいたら、開き直す
  var AWAY = 0, hid = 0; document.addEventListener('visibilitychange', function () { if (document.hidden) hid = Date.now(); else if (R && hid && Date.now() - hid >= R.away * 60e3) AWAY = 1; });
  async function awayAsk() {
    if (AWAY && s.oya && OWN && OWN !== '*' && !document.hidden) { AWAY = 0; await save(); return location.reload(); }   // 大人の記録を開いたまま時間がたったら、使う子の記録にもどす
    if (AWAY && !asks()) AWAY = 0; if (!AWAY || document.hidden || !roster().length || $$('.ov,.talk', document.body).length) return; if ($('.nst')) return; if ($('.ttl')) return home0(); if (!$('#fd')) return;
    AWAY = 0; var me = scene, x = roster().filter(function (y) { return y.id === GameSave.id(); })[0], i = await ask('だれが遊ぶ？', [x ? '<span class="noruby">' + esc(x.n) + '</span>' : 'このまま', 'ほかの子']); if (i !== 1 || me !== scene) return; await save(); KIDS = await GameSave.all(); home0();
  }
  // 閉じると記録が消える開き方なら、始める前に大人へ知らせる
  async function fleetAsk() { FLEET = await GameSave.fleeting(); if (FLEET) await ask('おうちの方へ<br>この開き方だと、記録が残りません<div class="sub">Safariの「プライベート」で開いているようです。<br>閉じると、レベルも名前のボタンも消えます。<br>Safariを「プライベート」ではない画面に変えて、<br>そこで開き直してください。</div>', ['わかった']); }
  var FLEET = false;
  // 名前のボタンを作る・直す（おとな向け）。l＝リンクから来た一覧。今ある記録は消さず、だれの物かを結ぶだけ
  async function namesSet(l) {
    var KS = Object.keys(R.osusume).filter(function (k) { return R.osusume[k].name; }), L = (await GameSave.all()).filter(function (k) { return k.v.friend; }), old = NM, row = (l || NM).map(function (x) { var o = old.filter(function (y) { return y.n === x.n; })[0]; return { n: x.n, k: x.k, c: x.c, id: x.id || o && o.id }; }), md = function (t) { var d = new Date(t); return t ? '、' + (d.getMonth() + 1) + '/' + d.getDate() + 'に保存' : ''; }, me;
    function opt(v, now, t) { return '<option value="' + v + '"' + (v === now ? ' selected' : '') + '>' + t + '</option>'; }
    function draw() {
      if (!row.length) row.push({ n: '', k: 'g1', c: false });
      me = show('<div class="top"><div class="me" style="font-size:22px">名前のボタン</div>' + BK + '</div><div class="scr nst novb"><div class="in2">' + (FLEET ? '<p class="nsl"><b>この開き方だと、名前のボタンは残りません。</b>Safariの「プライベート」ではない画面で、開き直してください。</p>' : '') + (L.length ? '<p class="nsl">今ある' + L.length + '人分のデータは、消えません。だれの物かを「データ」で選んでください。前に決めた設定も、今のままです（変える時は「設定」の「おすすめの設定を選ぶ」）。</p>' : '') + row.map(function (x, i) {
        return '<div class="panel" data-r="' + i + '"><div class="nsh"><i>' + Namae.MARK[i] + '</i><input class="nsn" maxlength="' + Namae.LEN + '" value="' + esc(x.n) + '" placeholder="名前" aria-label="名前" autocomplete="off"><button data-x="' + i + '">消す</button></div><label>学年・年齢<select data-s="k">' + KS.map(function (k) { return opt(k, x.k, R.osusume[k].name); }).join('') + '</select></label><label>落ち着いて遊べる設定<select data-s="c">' + opt('1', x.c ? '1' : '', 'あり') + opt('', x.c ? '1' : '', 'なし') + '</select></label><label>データ<select data-s="id">' + opt('', x.id || '', '新しく始める') + L.map(function (k) { return opt(k.id, x.id || '', esc(k.v.hero.name) + ' レベル' + k.v.hero.lv + md(k.v.at)); }).join('') + '</select></label></div>'; }).join('')
        + '<div class="row c">' + (row.length < Namae.MAX ? '<button id="pl">1人増やす</button>' : '') + '<button class="go" id="ok">これで決定</button></div><p class="sub">名前は、この端末の中だけに置きます。字が苦手な子には、ひらがながおすすめです。</p><label class="nsp">もらったリンクを、ここに貼っても入ります<input id="pa" autocomplete="off" aria-label="リンクを貼る"></label></div></div>');
      $$('[data-r]').forEach(function (b) { var x = row[+b.dataset.r]; $('.nsn', b).addEventListener('input', function (e) { x.n = e.target.value; }); $$('select', b).forEach(function (e) { e.addEventListener('change', function () { var k = e.dataset.s; x[k] = k === 'c' ? !!e.value : e.value; }); }); });
      $('#pa').addEventListener('input', function (e) { var g = Namae.parse(e.target.value, KS); if (g) { row = g; draw(); } });
      on('[data-x]', function (b) { row.splice(+b.dataset.x, 1); draw(); }); on('#pl', function () { row.push({ n: '', k: 'g1', c: false }); draw(); }); on('#bk', home0); on('#ok', done);
    }
    async function done() {
      var g = Namae.clean(row, KS), ids = g.map(function (x) { return x.id; }).filter(Boolean), rest = L.filter(function (k) { return ids.indexOf(k.id) < 0; });
      if (!g.length || g.length < row.length) return ask('名前が空の所があります。<br>書くか、「消す」を押してください。', ['わかった']);
      if (ids.some(function (x, i) { return ids.indexOf(x) !== i; })) return ask('同じデータを、2人が使っています。<br>「データ」を選び直してください。', ['わかった']);
      if (rest.length && await ask('だれの物か決めていないデータがあります。<div class="sub">' + rest.map(function (k) { return esc(k.v.hero.name) + ' レベル' + k.v.hero.lv; }).join('<br>') + '<br>消えずに残ります。後からでも選べます。</div>', ['もどって選ぶ', 'このまま決定']) !== 1) return;
      // 5・6さい の子が、1年生の問題の記録を使っている時など：年に合う問題へ変えるか、ここで聞く（レベル・仲間・コインは変わらない）
      var fit = {}, nmk = function (v) { return v.small ? v.small.age >= 5 ? 'y5' : 'y3' : 'g'; };
      for (var q = 0; q < g.length; q++) {
        var y = g[q], rec = L.filter(function (z) { return z.id === y.id; })[0]; if (!rec || old.some(function (z) { return z.id === y.id; }) || nmk(rec.v) === (y.k[0] === 'y' ? y.k : 'g')) continue;
        if (await ask('<span class="noruby">' + esc(y.n) + '</span><br>問題を変える？<div class="sub">今は ' + (rec.v.small ? R.osusume[nmk(rec.v)].name : (rec.v.hero.grade || 1) + '年生') + ' の問題。<br>変えると ' + R.osusume[y.k].name + ' の問題。<br>レベルは そのまま。</div>', ['変える（おすすめ）', '今のまま']) !== 1) fit[y.id] = 1; if (me !== scene) return;
      }
      if (me !== scene) return; var was = GameSave.id(); g = Namae.place(g, (await GameSave.all()).map(function (k) { return k.id; }));
      try {
        for (var i = 0; i < g.length; i++) {        // 今ある記録を結ぶだけなら、設定も中身も触らない。もう名前が付いている子の学年・年齢や「落ち着いて」を変えた時だけ、おすすめの設定を入れ直す
          var x = g[i], k = L.filter(function (y) { return y.id === x.id; })[0]; if (!k || !fit[x.id] && !old.some(function (y) { return y.id === x.id && (y.k !== x.k || !y.c !== !x.c); })) continue;
          HOLD = 1; GameSave.use(x.id); await copyOld(k.v); fix(k.v); C.osusume(k.v, x.k, x.c, Chiisai); await GameSave.put(k.v);
        }
        await Namae.put(g);
      } catch (e) { console.error(e); GameSave.use(was); HOLD = 0; return ask('保存できませんでした。<br>前の記録は消えていません。<br>もう一度押してください。', ['わかった']); }
      NM = g; KIDS = await GameSave.all(); var a = KIDS.filter(function (k) { return k.id === g[0].id; })[0]; if (g.length === 1 || OWN && OWN !== '*' && !g.some(function (x) { return x.id === OWN; })) { OWN = g.length === 1 ? g[0].id : ''; await Namae.setOwn(OWN); } if (OWN && OWN !== '*') a = KIDS.filter(function (k) { return k.id === OWN; })[0]; await open1(OWN && OWN !== '*' ? OWN : g[0].id, a && a.v); home0();
    }
    draw();
  }
  // 学年をえらぶ（算数と漢字の両方に入る）。くわしい始め方は「おうちの方へ」で、教科ごとに変えられる
  function course(back) { return osusume(true, back); }
  // おすすめの設定：学年・年齢を選ぶだけで、問題の始める所・助けの出し方・遊ぶ長さなどがまとめて入る（中身は rules.json の osusume）。first＝はじめて（やめられない）。やめたら null
  function osusume(first, back) {
    return new Promise(function (ok) {
      var calm = !!s.opt.calm, K = ['g1', 'g2', 'g3', 'g4', 'y5', 'y3'], o = el('<div class="ov mid"><div class="panel osu"><div class="ah">だれが遊ぶ？<div class="sub">あとで変えられるよ。</div></div><div class="row cl"><span class="grow kp">落ち着いて遊べる設定<br><span class="sub">音を小さく、動きを止める。敵は聞いてから出る。急がなくていい。</span></span><button class="opt" data-c="1">あり</button><button class="opt" data-c="">なし</button></div><div class="list">' + K.map(function (k) { return '<button data-g="' + k + '"><b>' + R.osusume[k].name + '</b><small>' + R.osusume[k].about + '</small></button>'; }).join('') + '</div>' + (first && !back ? '' : '<div class="row c"><button data-x="1" class="bkb">' + BKI + '</button></div>') + '</div></div>');
      function put() { $$('[data-c]', o).forEach(function (b) { b.style.background = !!b.dataset.c === calm ? '#ffd84d' : ''; }); } put();
      on('[data-c]', function (b) { calm = !!b.dataset.c; put(); }, o); on('[data-x]', function () { o.remove(); ok(null); }, o);
      on('[data-g]', async function (b) { o.remove(); var keep = C.osusume(s, b.dataset.g, calm, Chiisai); apply(); await save(); await nameFit(calm); ok({ keep: keep, o: R.osusume[b.dataset.g], calm: calm }); }, o); document.body.appendChild(o);
    });
  }
  // 設定から選び直す。学年が変わるので、大人の確認をしてから（12-28、お子さんの端末で5・6さい が1年生に変わっていた）。ok＝確認が済んでいる
  async function osusumeSet(ok) {
    if (ok !== true && !await grown()) return; var me = scene, r = await osusume(); if (!r || me !== scene) return; soon = false;
    await ask('<b>' + r.o.name + '</b>のおすすめにした。<div class="sub">' + (r.o.small ? r.o.about : r.keep ? '問題の始める所と、これまでの記録は、今のまま。' : r.o.about) + (r.calm ? '<br>音と動きは、落ち着いた形。' : '') + '</div>', ['わかった']); if (me !== scene) return; if (C.adv(s)) field(); else setting();
  }
  // ---- 指で遊ぶ遊び（点つなぎ・数の線結び・迷路）。撮った紙から来た時と、ゲームセンターから。中身は yubi.js ----
  function asobi() { var a = ASOBI; ASOBI = null; if (!s.small) fed(); if (C.adv(s)) { s.small.kami = { k: a.k, lv: a.lv, n: 0, d: today() }; save(); } return smallPlay(a.k, a.lv, a.ate); }
  // lv＝撮った紙のむずかしさ（取り込みページから来た時だけ。その回だけ使う）
  async function smallPlay(k, lv, ate) {
    var S = s.small || (s.yubi = s.yubi || { age: 7, lv: {}, n: 0 }), fa = friendArt(s.friend), me = show('<div class="chi noruby" style="background-image:url(' + scenery('kusa') + ')"></div>'), v = lv != null ? lv : Yubi.level(S, k), t0 = s.playSec; Bgm.play('town');
    var r = await Yubi.play(Object.assign(ikkai(S, k, v), { box: $('.chi'), kind: k, lv: v, speak: Yomi.ok(), sound: function (n) { Sound.unlock(); Sound.play(n); }, pet: fa.joy, me: fa.idle, still: T.still, each: function (x, ok, m) { delete S.yt; note2(k, x, ok, m); }, eat: ate ? null : { idle: fa.idle, open: fa.attack, flip: fa.flip, wd: fa.wd, mouth: fa.mouth || ART.monster.mouth, still: T.still } })); C.asoAdd(s, k, today(), Math.max(0, s.playSec - t0), true); if (me !== scene) return;
    if (r) { S.lv[k] = Yubi.next(k, v, r.ok); S.n++; log('small', k, r.ok); if (s.small) for (var i = 0; i < 3; i++) C.owAdd(s, 'sm|' + S.n + i, true, today()); await save(); if (me !== scene || await owDone()) return; } if (s.live && s.live.k === 'battle') resume(); else if (C.adv(s)) field(); else title();
  }
  // お話を見た回数（s.mita＝{ 話の名前: 最後まで見た回数 }、お子さんごと）。Story.kai 回までは、1場面に1.5秒かける（本人 2027-01-01「初めの何回かは見せたい」）
  function mitaN(k) { return (s.mita || {})[k] || 0; }
  function mitaT(k, g) { g = g || s; (g.mita = g.mita || {})[k] = Math.min(9, ((g.mita || {})[k] || 0) + 1); }
  function ohanashi(k, list, o) { var g = s; return Story.play(list, Object.assign({ n: mitaN(k) }, o)).then(function (all) { if (all) { mitaT(k, g); if (k === 'intro') g.mitaD = today(); if (g === s) save(); } return all; }); }
  // 始まりの物語を、冒険を始める時（resume）にもう一度見せるか：最後まで見た日が Story.kai 日になるまで、1日1回（本人 2027-01-01「何回か起動すれば見た」「毎回すぐ見せる必要はない」）
  function introDue() { return !!s.seen.intro && (!s.den || Story.min > 0 && mitaN('intro') < Story.kai && s.mitaD !== today()); }
  function intro() { s.den = 1; var n = maou(); return ohanashi('intro', tell('intro').map(function (x) { return Object.assign({}, x, { say: x.say.map(function (l) { return l.replace('{maou}', n); }) }); })); }   // den＝新しい始まりの物語（大魔王の登場。名前は rules.json の d10 の1か所。文の {maou} に入る）を見た印。前から遊んでいる子には無いので、冒険を始める時に必ず見せる
  async function opening(kid) {                  // kid＝名前のボタンから来た子。設定は決まっているので聞かない
    if (kid) { C.osusume(s, kid.k, kid.c, Chiisai); apply(); }
    await intro(); s.seen.intro = 1; var at = 0, nm;           // 0 主人公 → 1 だれが遊ぶか → 2 名前 → 3 仲間。「もどる」で1つ前へ
    while (at < 4) {
      if (at === 0) { if (await kise(true) === false) return asks() ? home0() : title(); at = kid ? 2 : 1; }
      else if (at === 1) at = await course(true) ? 2 : 0;
      else if (at === 2 && C.adv(s)) at = 3;   // 小さい子は、字を打つ所をとばす
      else if (at === 2) { nm = await naming(kid ? 'ゲームの中の名前を決めよう' : '名前を決めよう', s.hero.name, null, true); if (nm) s.hero.name = nm; at = nm ? 3 : kid ? 0 : 1; }
      else at = await firstPal(true) ? 4 : C.adv(s) ? (kid ? 0 : 1) : 2;
    }
    await save(); log('start', 0); await save(); field();
  }
  // 前は小さい子の入口で遊んでいた子の、冒険のはじまり
  async function advStart() { await intro(); do { if (await kise(true) === false) return title(); } while (!await firstPal(true)); delete s.small.mv; await save(); field(); }
  function firstPal(back) { return new Promise(function (ok) {
    var pick = null; show('<div class="top"><div class="me" style="font-size:22px">仲間を選ぼう</div>' + (back ? BK : '') + '</div><div class="scr"><div class="in2"><div class="pick">' + A.starters.map(function (f) { return '<button data-f="' + f.id + '"><img src="' + ART.starters[f.id].idle + '" alt=""><br>' + f.name + '<br><span class="sub">' + blk(f.type) + ' ' + R.types[f.type] + '</span></button>'; }).join('') + '</div><div class="row c" style="margin-top:20px"><button class="go" id="ok" disabled>決定</button></div></div></div>');
    if (Yomi.auto) Yomi.say('さいしょの なかまを えらぼう。すきな こを おして、けってい を おしてね。'); on('[data-f]', function (b) { pick = b.dataset.f; $$('[data-f]').forEach(function (x) { x.classList.toggle('on', x === b); }); $('#ok').disabled = false; }); on('#bk', function () { ok(false); });
    on('#ok', function () { if (!pick) return; s.friend = pick; if (s.small && s.small.mv) s.friends = [pick]; else if (s.friends.indexOf(pick) < 0) s.friends.push(pick); ok(true); });
  }); }

  // ---- 歩く画面（マップの形・出来事は data/field.json、歩く動きは walk.js） ----
  var KIND = { battle: '戦う', dig: 'ほる', build: '建てる', boss: 'ボス' }, FM, FA0, walk = null, dun = null, DG, PIC = {}, posAt = 0, quiet = 0, soon = false, AU = null;   // soon＝「あと◯分で、おしまい」を知らせたか、quiet＝前の戦いから歩いた数、AU＝オート中（{ n: 前に止まってから解いた数 }。開き直すと切れる）
  function bags() { return '<div class="bags">' + C.typesSeen(s).map(function (t) { return '<span class="cnt">' + blk(t) + s.bag[t] + '</span>'; }).join('') + '</div>'; }
  function canShop() { return ['w', 'a'].some(function (k) { return C.canBuy(s, C.nextItem(s, k)); }); }
  function coins(n) { return '<img class="ci" src="' + ART.item.coin + '" alt="コイン">' + n; }
  function pots(n) { return '<img class="ci" src="' + ART.item.pot + '" alt="回復薬">' + n; }
  var IE = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" stroke="#4a2f18" stroke-width="2" stroke-linejoin="round"><path d="M5 14h22v15H5z" fill="#ffe6b0"/><path d="M2 15 16 3l14 12z" fill="#e8553c"/><path d="M13 20h7v9h-7z" fill="#8a5a30"/></svg>');   // 家の印
  // もらった物を、飛び出す絵で見せる（loot.js）。g＝{ coin, pot, bag: { 属性: 数 } }。何に使うかの絵も付ける
  function got3(g) {
    var l = Object.keys(g.bag || {}).map(function (t) { return { img: Pixel.stone(t), n: g.bag[t], name: R.types[t] + 'の石', use: 'モンスターの家', uimg: IE, snd: 'stone' }; });
    return l.concat([{ img: ART.item.coin, n: g.coin || 0, name: 'コイン', use: 'お店で買う', uimg: ART.people.mise.idle, snd: 'coin' }, { img: ART.item.pot, n: +g.pot || 0, name: '回復薬', use: 'HPを回復', snd: 'item' }]);
  }
  function prize(g, o) { return Loot.play(got3(g), Object.assign({ still: T.still }, o || {})); }
  function img(u) { return shots[u + '#']; }
  function isDone(e) { if (e.kind === 'chest') return !!s.open[e.id]; if (e.node == null) return false; if (e.node === C.last && s.clear > C.last) return C.door(s).end; return e.node < s.clear || (e.kind === 'battle' && e.node === s.clear && !!s.run[e.node] && s.run[e.node].i > e.i); }
  function foeOf(e) { return e.node === C.last ? C.bossId(s) : C.stand(s, e.node, e.i); }
  function homesOn() { return Object.keys(s.homes).slice(0, FM.F.plots.length).map(function (id, i) { return { id: id, p: FM.F.plots[i] }; }); }
  function fieldState() { var h = homesOn(), x = []; FM.F.plots.forEach(function (p, i) { if (h[i]) [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (d) { x.push([p[0] + d[0], p[1] + d[1]]); }); }); return { done: isDone, extra: x, hide: hidden, wait: waits, aim: aim }; }
  // 頼みごと（2章から）の行き先。undefined＝いつもの行き先（次のマス）、null＝決まった場所が無い（外で戦う・問題を解く）
  function midArt(id) { return C.isKid(id) || id === 'isonade' ? kidArt(id, 3, true) : foeArt(id); }   // 中ボスの絵。たまごの子は最後の姿
  function midGo() { return s.seen['chx' + C.midKey(s)] ? null : C.mid(s); }   // 「やめておく」を選んだ中ボスは、案内だけやめる（地図には居るので、いつでも戦える）
  function aim() {
    if (midGo()) return FM.F.ev.filter(function (e) { return e.kind === 'chu'; })[0];
    var t = C.tale(s); if (!t || t.phase === 'over' || t.phase === 'wait') return undefined;
    var ev = function (f) { return FM.F.ev.filter(f)[0]; }; if (t.phase !== 'do') return ev(function (e) { return e.kind === 'guest'; });
    return t.ask.kind === 'find' ? ev(function (e) { return e.kind === 'found'; }) : t.ask.kind === 'cave' ? ev(function (e) { return e.kind === 'cave'; }) : null;
  }
  function lostPut() { var t = C.tale(s), l = FM.F.ev.filter(function (e) { return e.kind !== 'found'; }); if (t && t.phase === 'do' && t.ask.kind === 'find') l.push({ id: 'lost', kind: 'found', at: t.ask.at }); var m = C.mid(s); l = l.filter(function (e) { return e.kind !== 'chu'; }); if (m) l.push({ id: 'chu', kind: 'chu', at: m.at, mon: m.art || m.id }); FM.F.ev = l; }   // 中ボスは会える間だけ。探し物の箱は、頼まれている間だけ置く
  function goalText() {
    var cb = midGo(); if (cb) return esc(cb.n) + 'がいる！';
    var t = C.tale(s), p; if (t && (t.phase === 'over' || t.phase === 'wait' && C.door(s).open)) t = null; if (!t) return goalKind() === 'boss' ? doorText() : (p = FM.goal(fieldState())) && waits(p) ? 'モンスターと話そう' : DO[goalKind()]; p = A.people[guest()].name;
    return t.phase === 'hear' ? p + 'の話を聞こう' : t.phase === 'report' ? p + 'に知らせよう' : t.phase === 'wait' ? C.bar(s).gift ? '問題を解いて ごほうびをもらおう' : 'レベル' + t.lv + 'で次の頼みごと' : esc(t.ask.goal) + (t.ask.n > 1 ? ' ' + t.n + '／' + t.ask.n : '');
  }
  // 言い伝え（den、巻物の印）と 本当の話（hon、石の印）。印と色を分けて、混ざらないようにする
  // e＝動く絵のお話（js/story.js）。ある章は、文だけの箱の代わりに これを見せる（本人 2026-12-29「文字だけだとイメージがつかない」）。{hero}・{pal} は今の主人公と はじめの仲間の絵
  function eKey(e) { var t = e.map(function (x) { return x.say.join(''); }).join(), h = 0; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 1e9; return 'e' + h.toString(36); }   // 話の名前（中の文ぜんぶから決まる）。始まりが同じでも、続きが違えば別の話
  function ehon(e, k, land, key) { var h = { '{hero}': heroArt().idle, '{pal}': friendArt(C.hajime(s) || s.friends[0]).idle }; return ohanashi(key || eKey(e), e.map(function (x) { return x.ac ? Object.assign({}, x, { ac: x.ac.map(function (a) { return h[a.i] ? Object.assign({}, a, { i: h[a.i] }) : a; }) }) : x; }), { tag: k, land: land, voice: s.opt.sound && !document.hidden }).then(function () { Bgm.play('field'); }); }
  function lore(pages, k, e) { if (pages && e) return ehon(e, k, landOf()); return pages ? talk(pages, null, k === 'hon' ? '本当の話' : '言い伝え', 'lo ' + k) : Promise.resolve(); }
  // 伝説の合言葉（town.json の key）：城の扉の前で、聞いた言い伝えを思い出して選ぶ。遊びの動きなので、コイン・正答率・記録に入れない。まちがえたら、言い伝えをもう一度見て選び直す
  async function aikotoba(key, w) {   // w は loreOf と同じ
    for (var i = 0, me = scene; i < key.length; i++) for (;;) {
      var k = key[i], l = k.o.map(function (_, n) { return n; }); for (var n = l.length - 1; n > 0; n--) { var j = Math.floor(Math.random() * (n + 1)), t = l[n]; l[n] = l[j]; l[j] = t; }
      var a = await ask('<div class="sub">伝説の合言葉' + (key.length > 1 ? ' ' + (i + 1) + '／' + key.length : '') + '</div>' + k.q.map(esc).join('<br>'), l.map(function (n) { return (k.p ? aikPic(k.p[n]) : '') + '<span>' + esc(k.o[n]) + '</span>'; }).concat(loreOf(w, 'e', k.src).length ? ['👀 もう一度、お話を見る'] : []), 'aik'); if (me !== scene) return false; if (a === l.length) { await again(k.src); if (me !== scene) return false; i--; break; }
      if (!l[a]) { Sound.play('get'); break; } await talk([['おしい！ 聞いた話を', '思い出してみよう。']]); if (me !== scene) return false; await again(k.src); if (me !== scene) return false;
    }
    Sound.play('win'); toast('合言葉が合った！'); return true;
    function again(src) { var e = loreOf(w, 'e', src); return lore(loreOf(w, src || 'den'), src || 'den', e.length ? e : null); }
  }
  // 合言葉の答えの絵
  function aikPic(p) { return '<img src="img/' + p + '.webp" alt="">'; }   // 方角の絵は、いつも地図と同じ向き（北が上、東が右）
  function landOf(w) { if (w == null) w = s.hero.won; return (w ? A.tale.list[w - 1] || {} : A.tale.one).land; }   // w＝どの章の話か（無ければ、いまの章）
  function loreOf(w, k, src) { return w ? A.tale.list[w - 1].asks.reduce(function (o, a) { return o.concat(k !== 'e' ? a[k] || [] : !a[src || 'den'] ? [] : src === 'hon' && a.eh || a.e || []); }, []) : A.tale.one[k] || []; }   // その章で聞いた話（w＝何番目の大ボスか、0から。k＝den か hon。e＝動く絵のお話、src＝どちらの話の絵か）
  // 話す人ごとに分かれた話（town.json の tale の end・first）。by＝boss・rec 伝説の本・sensei・pal 最初の仲間・空は地の文
  // 天使の話の文。小さい子は ss、{maou} は大魔王の名前
  function maou() { var n = C.mon(R.boss.order[9]).name; return C.adv(s) ? n.replace('大魔王', 'だいまおう') : n; }
  // 場面の hj：1＝はじめの4体の だれかがいる子だけ、0＝いない子だけ
  function tenSay(e) { return e.filter(function (x) { return C.kamiOk(s, x) && (x.hj == null || !!x.hj === !!C.hajime(s)); }).map(function (x) { return Object.assign({}, x, { say: (C.adv(s) ? x.ss : x.say).map(function (l) { return l.replace('{maou}', maou()); }) }); }); }
  // 1回に1話だけ。印は見終わってから付けるので、途中で閉じたら、次に地図へ来た時にもう一度出る
  async function tenshi(me) { var x = C.tenDue(s)[0]; if (!x) return true; var k = x.k || x.w, p = x.p && x.p[C.hajime(s)]; await ehon(tenSay(p ? x.e.map(function (y) { return y.by === 'p' ? Object.assign({}, y, p) : y; }) : x.e), '', null, 'ten' + k); if (me !== scene) return false; (s.ten = s.ten || {})[k] = 1; save(); if (k === 10) await sonogo(); return me === scene; }
  // 全部の大ボスの後の案内（また うで試しに来る）。ワスレールの結末（fin）がある時は、それを見た後に出す
  function sonogo() { var d = C.door(s); return talk(d.end ? A.story.goku : A.story.mata.map(function (p) { return p.map(function (l) { return l.replace('{lv}', d.cap); }); }), d.end ? null : monArt(C.bossId(s)).wild); }
  async function scenes(list, boss) {
    for (var i = 0; i < list.length; i++) { var x = list[i], me = scene, f = s.friends[0]; await talk(x.say, x.by === 'boss' ? monArt(boss).smile : x.by === 'sensei' ? ART.people.sensei.idle : x.by === 'pal' ? friendArt(f).idle : null, x.by === 'boss' ? C.nameOf(s, boss) : x.by === 'rec' ? '伝説の本' : x.by === 'sensei' ? A.people.sensei.name : x.by === 'pal' ? C.nameOf(s, f) : '', '', i < list.length - 1 ? 1 : 2); if (me !== scene) return; }
  }
  function hidden(e) { return e.kind === 'join' ? s.friends.indexOf(e.mon) >= 0 : FM.F.foes === 'hidden' && e.kind === 'battle' && !e.show && !isDone(e) && !waits(e); }
  function waits(e) { return !!(s.fled && s.fled[e.id]) && !isDone(e); }   // 一度逃げた、道の決まった敵。見える姿でその場に立ち、話しかけるまで始まらない（道は1本なので、勝つまで先へは行けない）
  // 戦いから逃げた時。しばらくは敵を出さない（s.fl＝逃げた場所と、それから歩いた数。C.meetEase に渡す）。道の決まった敵なら、見える姿で待たせる。知らせる文 [画面, 声] を返す（ボスは空）
  function ran(n, i, wild) {
    if (!wild && A.nodes[n].kind === 'boss') return ''; s.fl = { at: s.pos.slice(), n: 0 }; if (window.Mezura) Mezura.saketa(s, 'nige', today()); var e = !wild && FM.F.ev.filter(function (x) { return x.kind === 'battle' && x.node === n && x.i === i; })[0];
    if (!e || isDone(e)) return wild ? ['うまくにげた！', 'うまくにげた！ しばらくは出てこないよ。'] : ''; (s.fled = s.fled || {})[e.id] = 1; return ['モンスターが待っているよ', 'モンスターが待っているよ。話しかけると、戦えるよ。'];
  }
  function ranSay(t) { if (!t) return; toast(t[0]); if (Yomi.auto) { HUSH = Date.now() + 4000; Yomi.say(t[1]); } }   // 目的の文の読み上げが、この声を途中で切らないように、読んだことにする
  function innPos() { var e = FM.F.ev.filter(function (x) { return x.who === 'yado'; })[0], p = e && [e.at[0], e.at[1] + 1]; return p && FM.free(p[0], p[1], FM.solids(fieldState())) ? p : restPos(); }   // やられたときは 宿屋の前
  function restPos() { var id = s.rest || (s.warp.w2 ? 'w2' : 'w1'), e = FM.F.ev.filter(function (x) { return x.id === id; })[0], p = e && [e.at[0], e.at[1] + 1]; return p && FM.free(p[0], p[1], FM.solids(fieldState())) ? p : FM.F.start.slice(); }   // 負けたときに もどる所
  function skin() { var l = ART.map.skins; return l[(C.chap(s)) % l.length]; }   // 章ごとの景色（art.json の map）
  function bgOf(n) { if (SOTO && SOTO.b) return { mori: 'mori', yama: 'yama', umi: 'umi_n', hana: 'sakura_n' }[SOTO.b]; var c = C.chap(s), k = skin(); return !c ? ART.bg.at[n] : k + (A.nodes[n].kind === 'boss' ? '_b' : '_n'); }   // 戦いの背景。2章からは、その章の景色
  function guest() { var l = ART.map.guests; return l[C.chap(s) % l.length]; }   // 町に来ているお客さん（章ごとに替わる）
  function scape(f) { var me = scene; return f().catch(function (x) { console.error(x); if (me !== scene) return new Promise(function () {}); return ask('景色の絵を読めませんでした。<br>電波を確かめてください。', ['もう一度']).then(function () { return scape(f); }); }); }   // 地図の絵が読めないと歩けないので、読めるまで聞く
  function propOf(k) { return PIC[k] || (PIC[k] = FieldArt.prop(k)); }
  function homePic(id) { var k = 'h' + id + s.homes[id].length, c; if (PIC[k]) return PIC[k]; c = document.createElement('canvas'); Pixel.home(c, s.homes[id], C.mon(id).type, true); return (PIC[k] = c); }
  // 町や道で話す仲間。まだ仲間でない子から順に（1人目＝0、2人目＝1）
  var PET = function (i) { var l = A.starters.filter(function (f) { return f.id !== s.friends[0]; }).sort(function (a, b) { return s.friends.indexOf(a.id) - s.friends.indexOf(b.id); }); return l[(i || 0) % l.length].id; }, petOf = function (e) { return PET(e.id === 'pet2' ? 1 : 0); };
  // レースとゲームセンターの途中を、2秒ごとと、画面が隠れる時に書きとめる。部品に snap（途中の形）が無い間は、当たった数だけを残す
  // いま遊んでいる物の名前（ミニゲームの一覧にいる時は 空）。1秒ごとに C.asoAdd へ足す。1つを始めてから離れるまでが1回
  var ASO = '', ASOS = null; function asoNow() { return window.Mini && Mini.now ? Mini.now.id || '' : window.Race && Race.now && document.querySelector('.rc') ? 'race' : window.Tochi && Tochi.now ? 'tochi' : ''; }
  //  人数や場所をえらぶ間・始める前の問題・ひと休み・おわった後の画面は、遊んだ時間に入れない（同じ遊びの中なら 回数も増やさない）
  function asoYaru(k) { return k === 'race' ? /^(count|race)$/.test(Race.now.mode) : k === 'tochi' || !!(Mini.now.yaru && Mini.now.yaru()); }
  function asoTick(p) { var k = asoNow(); if (k && !asoYaru(k)) { if (ASO !== k) ASO = ''; return; } if (k) C.asoAdd(s, k, today(), p, k !== ASO || ASOS !== s); ASO = k; ASOS = s; }
  var peek = null; document.addEventListener('visibilitychange', function () { if (document.hidden && peek) peek(); }); window.addEventListener('pagehide', function () { if (peek) peek(); });
  function mtHide() { if (!HOLD && hima()) save(); }   // 遊べる時間の残り秒は、画面を閉じる時にも残す（分が変わる時だけだと、最大1分もどる）
  document.addEventListener('visibilitychange', function () { if (document.hidden) mtHide(); }); window.addEventListener('pagehide', mtHide);
  function watch(k, now, got) {
    var me = scene, was = '', my = peek = function () { if (me !== scene || peek !== my) { if (peek === my) peek = null; clearInterval(t); return; } var X = now(), o, j; if (X && X.snap && !X.snap()) { if (s.live && s.live.sn) { delete s.live.sn; s.live.got = 0; was = ''; save(); } return; } o = { k: k, got: got(), sn: X && X.snap ? X.snap() : null }, j = JSON.stringify(o); if (j !== was) { was = j; live(o); } };
    var t = setInterval(my, 2000); my();
  }
  // 小さい子が走る前に答える1問（chiisai.js の、絵と声の問題）。同じ絵・数える・ことば を順に。ことばは、声が出る時だけで、字を読む段（「り」で始まる・名前の字）は出さない（本人 2026-12-28「計算、文字がそもそも読めないのでやめて」）
  var RSK = 0, RSW = {};
  function rcSmall() {
    var S = s.small, ks = ['onaji', 'kazu', s.opt.sound && Yomi.auto && Yomi.ok() ? 'kotoba' : 'onaji'], kind = ks[RSK++ % 3], lv = Math.max(0, Math.min(Chiisai.max(S, kind), S.lv[kind] || 0)); if (kind === 'kotoba') lv = Math.min(1, lv);
    var x = Chiisai.make(kind, lv, Math.random, RSW[kind]), c = x.op.map(function (o) { return kind === 'kazu' ? /^<b>(\d+)/.exec(o.h)[1] : o.h; }); RSW[kind] = x.key;
    return { small: kind, lv: lv, k: x.key, x: x, say: x.say, q: x.show.join('') || x.key, c: c, a: c[x.op.findIndex(function (o) { return o.a; })] };
  }
  // レースの前の紙の問題を、冒険と同じ問題の箱で1問出す（race.js の opt.box）。記録・ヒント・手書き・メモ・後回しは、ふだんの問題と同じ。返す物：{ ok: 1回目で合ったか }、もどるなら null。close() で途中でも閉じる
  // メダルは「1回目で合った」印。まちがえて もどった問題（raceMiss）を後で合わせた時も付かないので、わけを言う（本人のお子さん 2026-12-30「1問目は合っていたはず」）。丸には、解けた印の ✓ が付く（.mdlr i.ng）
  var NAOTA = '合っているよ。メダルは 1回目で 合った時だよ';
  var BUH = '<b class="buh">小さく 分けた問題</b>';   // スマホで紙を開いている間も出す見出し（memo.js の .buh）
  // 1回目で合うと・2回目で合うと もらえる物の絵（本人 2027-01-01「1回で当たったら・2回目だと、を分かりやすく」）。剣＝攻撃が当たる、ランプ＝ボスのランプ、星＝経験値（1つが、解き直しの分）、コイン＝紙の問題のコイン。もらえる数は ここでは決めない（rules.json と C.packDone）
  function tokuE(k) { return k === 'lamp' ? '<u class="tkl on">' + LAMP + '</u>' : '<img class="' + k + '" alt="" src="' + { ken: 'img/ehon/ken.webp', hosi: 'img/shizu/hosi.webp', coin: '../game/items/coin.webp' }[k.split(' ')[0]] + '">'; }
  function tokuL(t, n) { return n > 1 ? (t.weak ? ['ken s'] : []).concat('hosi') : (t.hit ? ['ken'] : []).concat(t.lamp ? ['lamp'] : [], ['hosi', 'hosi'], t.coin ? ['coin'] : []); }
  function tokuC(t, n) { return '<span class="t' + n + '" role="img" aria-label="' + (n > 1 ? '2回目でも、' + (t.weak ? '弱い攻撃が当たって、' : '') + '経験値がもらえる' : '1回目で合うと、' + (t.hit ? '攻撃が当たって、' : '') + (t.lamp ? 'ランプがついて、' : '') + '経験値が2倍' + (t.coin ? '、コインももらえる' : '')) + '"><b>' + n + '<small>回目</small></b>' + tokuL(t, n).map(tokuE).join('') + '</span>'; }
  // もらえた分。weak＝2回目に数字を入れて合い、弱い攻撃が当たる時（小さい剣）。e＝入った経験値、c＝入ったコイン
  function tokuG(t, right, e, c) { return '<div class="tkg">' + (right && t.hit ? tokuE('ken') : t.weak ? tokuE('ken s') : '') + (right && t.lamp ? tokuE('lamp') : '') + (e ? '<span>' + tokuE('hosi') + (right ? tokuE('hosi') : '') + '<b>＋' + e + '</b></span>' : '') + (c ? '<span>' + tokuE('coin') + '<b>＋' + c + '</b></span>' : '') + '</div>'; }
  var TSUZU = 'さっき まちがえた 問題の 続きだよ。';
  var MOU = '<svg class="moui" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.2-5.100" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><path d="M20.500 2.500v7h-7z" fill="currentColor"/></svg>';   // 「もう1かい」の 回る矢印
  // 遊ぶ前の問題の上の一言。メダルが足りても、残りの問題は解いてから始まるので、「メダル2枚で始まる」とだけ書かず、残りの問題の数を言う。last＝最後のやさしい問題、k＝残りの問題、left＝足りないメダル
  function medalSay(last, k, left, name) { return last ? 'あと少しで、' + name + '！' : k > 0 ? 'あと' + k + '問で、' + name + '！' : left > 0 ? 'メダル あと' + left + '枚で、' + name + '！' : 'もうすぐ、' + name + '！'; }
  function medalLk(o, last, k, left, name, mk) { $('.lk', o).innerHTML = '<span>' + medalSay(last, k, left, name) + '</span>' + mk.map(function (v) { return '<i class="' + ['', 'on', 'ng'][v] + '"></i>'; }).join('') + (!last && k > 0 && left > 0 ? '<small>メダルが あと' + left + '枚 いるよ</small>' : ''); }   // 足りない枚数は、丸のとなり（上の行に続けると、細い箱の右で切れる）
  function raceBox(a) {
    var me = scene, q = a.q, o = el('<div class="ov mid qd"><div class="panel"><div class="lk mdlr"></div><div class="cmd"></div></div></div>'), cmd = $('.cmd', o), P;
    function row(m) { var left = a.need - m.filter(function (v) { return v === 1; }).length; medalLk(o, a.again > R.owari.redo + 1, m.filter(function (v) { return !v; }).length, left, 'レースが 始まる', m); }
    function tc(w) { return { wr: w, miss: a.miss, next: function (z) { z.x.sub = 'pk'; z.x.step = z.id; a.swap(z.x); return tc(false); } }; }
    async function run() {
      if (suX(q) && kara()) return { ok: true };   // やり直しで、どれも2回解いて 出せる物が無い：3回目は出さず、そこで通す
      if (a.from && !a.w && !await maeHow(cmd, { x: a.from })) return null; if (me !== scene) return null; if (a.from && !a.w) await kazukae(cmd, a.from, q); if (me !== scene) return null;
      var r = await quizBox(cmd, { sub: 'pk', step: q.step, x: q, tc: tc(a.w || !a.again && raceMiss(q)), kaku: true, rei: a.again > 1, quit: !a.duo, alt: a.duo ? 'やめる' : '', head: q.bu ? BUH : a.again ? 'もう一度' : hwOn() ? '宿題の問題' : '紙の問題', done: function (r) { var e = C.subDone(s, r, today()), m = a.marks.slice(), own = r.right && !r.mite; a.done(own); save(); m[a.at] = own ? 1 : 2; row(m); if (own) T.anim($$('.lk i', o)[a.at], [{ transform: 'translateY(-26px) scale(1.6)' }, { transform: 'none' }], 450); return { exp: e, say: own ? '正解！ 前へ 進むよ' : r.right ? 'できた！' : NAOTA, ms: own || r.right ? 800 : 2000 }; } });
      return r ? { ok: !!r.right && !r.mite } : null;   // r.mite＝お手本を見て書いた漢字（冒険の遊ぶ前のメダルと同じ数え方）
    }
    document.body.appendChild(o); row(a.marks); if (!a.duo) Tochu.mamoru(o, '[data-z]');
    P = run().then(function (v) { o.remove(); return me === scene ? v : new Promise(function () {}); }); P.close = function () { if (QB === cmd) QB = null; o.remove(); }; return P;
  }
  // レースの途中で残っている問題（race.js の _to・_tc）のうち、1回目で合った数。続きの最後に渡すので、途中でやめた時のコインからは引く（二重に渡さない）
  function raceSlot(f) { var b = s.raceBest || {}, d = new Date(), t = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); return ['_to', '_tc'].reduce(function (n, k) { var o = b[k]; return !o || !f(o.d === t && o.sm === !!s.small, k) ? n : n + (o.cup && o.cup.log || []).concat(o.log || []).filter(function (x) { return x.ok && !x.again && !x.w; }).length; }, 0); }
  // 前にまちがえたまま もどった紙の問題か（まだ書きとめ中＝s.pend、または 書きとめた後＝z.q）。どの入口で解き直しても、1回目の正解にはしない
  function pendOf(x) { var p = s.pend; return !!p && p.k === x.k && (p.like || '') === (x.like ? x.q : ''); }   // 書きとめ中の問題と同じ1問か。数字を変えた問題は、番号が同じでも別の問題
  function raceMiss(q) { if (q.sub !== 'pk') return false; if (s.pend && s.pend.sub === 'pk' && pendOf(q)) return true; var a = String(q.k).split(':'), z = s.pack && s.pack.st && s.pack.st[a[0]] && s.pack.st[a[0]][a[1]]; return !!(z && z.q === 1 && z.d === today()); }
  function raceKept() { return raceSlot(function (go) { return go; }); }
  // 続けなかった分（日が変わった・年の設定が変わった）：続きには使えないので、合っていた分のコインを、次に来た時に渡して消す
  function raceOld(e) { var ks = [], day = '', n = raceSlot(function (go, k) { if (!go) ks.push(k); return !go; }); if (!ks.length) return; ks.forEach(function (k) { day = s.raceBest[k].d || day; delete s.raceBest[k]; }); n = C.raceOld(s, n, day, today(), e); save(); if (n) toast('前の問題の分　コイン ＋' + n); }
  function payOld(e, L) { if (!L.sn && L.got) { C[e.kind + 'Done'](s, L.got, today(), e); L.got = 0; } }   // 途中へ戻せない版：答えた分のコインを先に渡して、入口から
  var LOOK = {                                   // 出来事の見た目
    battle: function (e, hx) { if (hidden(e)) return null; var id = foeOf(e), d = isDone(e), a = foeArt(id); return { img: img(d ? a.smile : a.wild), size: C.isBoss(id) ? 3.4 : 2, dy: C.isBoss(id) ? 0.25 : 0, flat: C.isBoss(id), live: true, flip: hx > (d ? e.after : e.at)[0] + 0.5 }; },
    dig: function () { return { img: propOf('mine'), pixel: true }; },
    build: function (e) { return { img: propOf('sign'), pixel: true, gate: { img: propOf('gate'), pixel: true, gate: true } }; },
    chest: function (e) { return { img: propOf(isDone(e) ? 'boxopen' : 'box'), pixel: true }; },
    rest: function () { return { img: propOf('inn'), pixel: true }; },
    shop: function (e) { if (e.who === 'mise') return { img: propOf('shop'), pixel: true, tag: KANBAN.mise[3], tagY: 0.62 }; var q = img(YATAI + e.who + '.webp'); q.u = 128; q.dn = 36; return { img: q, pixel: true, tag: KANBAN[e.who][3], tagY: 0.95 }; },   // 市場の屋台は、1枚の絵（作り方は README「町の店」）
    cave: function () { return { img: propOf('cave'), pixel: true }; },
    race: function () { return { img: propOf('race'), pixel: true }; },
    mini: function () { if (!window.Mon) return { img: propOf('mini'), pixel: true }; Mon.load(V); return { img: propOf('mini'), pixel: true, size: 3, draw: function (g, x, y, B, time, still, far) { return Mon.draw(g, x, y, B, { time: time, still: still, far: far, id: Mon.kyou(s, today()), v: V, yaji: !s.seen.mon }); } }; },   // 大きい門（mon.js）。読めるまでは前の門
    tochi: function () { return { img: img('img/tochi.webp'), size: 2.6 }; },
    michi: function () { return { img: img('img/michi.webp'), size: 1.7 }; },
    shu: function (e) { return e.o ? SMAP.look(e) : { img: propOf('sign'), pixel: true, tag: 'まちの ひと ' + e.pop + 'にん', tagY: 0.02 }; },   // 家族の街の建物と、入口の人口の看板（shu_map.js）
    hondana: function () { var q = img('img/shu/tosho.webp'); q.u = 160; q.dn = 40; return { img: q, pixel: true, tag: KANBAN.hondana[3], tagY: 0.4 }; },
    yasumi: function () { if (!yaOn()) return null; var n = yasu().wait(), q = img('img/ki/ki5.webp'); q.u = 225; q.dn = 66; return { img: q, pixel: true, tag: n ? '★ ' + n + 'こ' : 'やすみのき', tagY: 0.5 }; },   // 実がなっている時は、札が数にかわる
    warp: function (e) { return { img: propOf(s.warp[e.id] ? 'warp' : 'warpoff'), pixel: true }; },
    person: function (e, hx) { return { img: img(ART.people[e.who].idle), size: 2.2, live: true, flip: hx < e.at[0] + 0.5 }; },
    guest: function (e, hx) { return { img: img(ART.people[guest()].idle), size: 2.2, live: true, flip: hx < e.at[0] + 0.5 }; },
    join: function (e, hx) { return hidden(e) ? null : { img: img(ART.starters[e.mon].idle), size: 1.5, live: true, flip: hx < e.at[0] + 0.5 }; },
    found: function () { return { img: propOf('box'), pixel: true }; },
    chu: function (e, hx) { return { img: img(midArt(e.mon).wild), size: 3, live: true, flip: hx > e.at[0] + 0.5 }; },   // 中ボス
    tsuna: function (e) { var q = Tsuna.look(e); return { img: img(q.src), size: q.size }; },   // 世界のつながり（js/tsunagari.js、見本）
    talk: function (e, hx) { return e.art === 'pet' ? { img: img(ART.starters[petOf(e)].idle), size: 1.5, live: true, flip: hx < e.at[0] + 0.5 } : { img: propOf('sign'), pixel: true }; }
  };
  var HR = [];                                   // レースで、さっき出した紙の問題の番号
  var EV = {                                     // 出来事の中身。べんきょうの もんだい などは、ここに1つ足して field.json に置く
    battle: async function (e) {
      var n = e.node, nd = A.nodes[n], id = foeOf(e), first = e.i === 0;
      if (isDone(e)) { await talk(e.talk, foeArt(id).smile); if (n < s.clear && nd.kind !== 'boss' && await ask(esc(C.nameOf(s, id)) + 'と<br>もう一度勝負する？', ['やめる', '勝負！']) === 1) { log('in', n); await iris(); if (await battle(n, [id], 0, true) === 'win') { await save(); field(); } } return; }
      if (nd.kind === 'boss' && C.door(s).open && s.gate !== s.hero.won && s.clear >= A.nodes.length - 1) return field();   // 地図にいる間に扉が開いた時も、扉の案内と合言葉を先に
      if (hidden(e) && !s.opt.calm) await startle();
      if (A.story[n + 1]) await once('n' + n, tell(n + 1), nd.kind === 'boss' ? monArt(id).wild : null);
      if (nd.kind === 'boss') { var dr = C.door(s); if (!dr.open) return talk([['城の扉は', 'まだ閉じている。']].concat(dr.wait ? [['扉の向こうで', 'ボスが眠っている。'], ['起きるまで', 'コインを集めて待とう。']] : dr.lv < dr.cap - 1 ? [['問題を解いて', C.bar(s).gift ? '進むと開く。' : 'レベル' + dr.cap + 'になると開く。']] : dr.why === 'kami' ? [['紙の問題を あと' + dr.left + '問', '1回目で正解すると開く。']] : dr.why === 'tomorrow' ? [['明日また3問', '正解すれば開く。']] : dr.why ? [['最近の10問のうち', '1回目で正解 ' + dr.hit + '問。'], ['8問正解をめざして', '落ち着いて解こう。']] : [['あと少し！', C.bar(s).gift ? '問題を解くと開く。' : 'レベル' + dr.cap + 'になると開く。']]), monArt(id).wild); await once('lamp', A.story.lamp); }
      if ((e.show || waits(e)) && await ask((nd.kind === 'boss' ? 'ボスの ' : e.show ? '強い ' : '') + esc(C.nameOf(s, id)) + 'だ！' + tip(id) + (C.tired(s) ? (tip(id) ? '' : '<br>') + 'HPかMPが減っている。<br>' : tip(id) ? '' : '<br>') + '戦う？' + dgAsk(), ['戦う！', 'やめておく']) === 1) return;
      if (first) log('in', n); var D = s.run[n] || (s.run[n] = { i: 0, foes: nd.foes.slice() }); if (nd.kind === 'boss') D.foes = [id]; D.i = e.i; save(); await iris();
      if (await battle(n, D.foes, e.i) !== 'win') return; quiet = 0; if (n < s.clear) done(n); else field();
    },
    shu: async function (e) {   // 家族の街。何の建物か・だれが住んでいるか・どうすると育つか
      var o = e.o, t = FM.F.town, N = ShuMap.NAME, a; if (!o) return talk([['かぞくの まちだよ。', '今は「' + ShuMap.RANK[t.r][1] + '」。'], ['すんでいる 人は ' + t.pop + '人。', '「できた」が 集まると、ふえるよ。']], ART.people.daiku.idle);
      if (!o.ok) return talk([[N[o.k] + 'を 建てているよ。', '家族の「できた」が 入ると、高くなるよ。']], ART.people.daiku.joy); if (!o.mon || !C.mon(o.mon)) return talk([['ここは ' + N[o.k] + 'だよ。', o.dad ? 'お父さんの 勉強で できたよ。' : 'みんなの「できた」で できたよ。']], ART.people.daiku.joy);
      a = friendArt(o.mon, 1); await talk([['ここに すんでいるよ。', '来てくれて ありがとう！']], a.joy || a.idle, C.nameOf(s, o.mon));
    },
    dig: async function (e) {
      var n = e.node, k = C.digLeft(s, n), N = R.digNeed; if (n === s.clear) await once('n' + n, tell(n + 1));
      if (k) return matte(propOf('mine').toDataURL(), k, N, 'またほれるよ。');
      log('in', n); dig(n);
    },
    build: async function (e) { var n = e.node; if (n === s.clear) await once('n' + n, tell(n + 1)); log('in', n); island(n); },
    chest: async function (e) { if (s.open[e.id]) return talk([['空っぽだ。']]); s.open[e.id] = 1; var o = ''; Object.keys(e.give).forEach(function (t) { s.bag[t] += e.give[t]; o += blk(t) + ' ＋' + e.give[t]; }); Sound.play('win'); walk.refresh(); save(); prize({ bag: e.give }); await ask('石を見つけた！<br>' + o, ['やったー！']); put(); },
    rest: function (e) { s.rest = e.id; return EV.inn(FM.F.ev.filter(function (x) { return x.kind === 'person' && A.people[x.who].then === 'inn'; })[0]); },   // 宿の建物も、宿屋の人と同じ
    inn: async function (e) {                     // 宿屋：コインで全回復。足りないときは ただ
      tk().off(); SHIRU = null;
      var c = C.innFee(s), p = A.people[e.who], a = ART.people[e.who]; if (!C.weary(s)) return talk([['HPもMPも満タンですね。', '気をつけて行ってらっしゃい！']], a.joy, p.name);
      if (await ask((c ? 'ひと晩 ' + coins(c) + ' で泊まる？<div class="sub">持っているコイン ' + s.coin + '</div>' : 'コインが足りないようだ。<br>今日はただで泊めてあげよう！'), ['泊まる', 'やめる'])) return;
      C.stay(s); var d = el('<div class="nite"></div>'); $('.fld').appendChild(d); await T.anim(d, [{ opacity: 0 }, { opacity: 1 }], 500, { keep: true, fill: 'forwards' }); Sound.play('heal'); await T.wait(700); hud(); await save(); await T.anim(d, [{ opacity: 1 }, { opacity: 0 }], 500, { keep: true }); d.remove(); toast('HPとMPが全回復した！');
    },
    cave: async function (e) {                    // ダンジョン。とちゅうで閉じても、続きから入れる
      if (s.clear < e.from) return talk(e.talk); await once('cave', A.story.cave); var go = s.cave && !s.cave.over, i = await ask(go ? '前の続きから始める？<div class="sub">地下' + s.cave.f + '階</div>' : 'ダンジョンに入る？' + (C.weary(s) ? '<div class="sub">HPが減っている。</div>' : ''), go ? ['続きから', '新しく入る', 'やめる'] : ['入る', 'やめる']);
      if (i === (go ? 2 : 1)) return; if (!go || i === 1) { var l = C.caveFoes(s, Math.random); s.cave = DG.start({ seed: C.nextSeed(s), foes: l, friend: C.mon(s.friend).type, hp: C.hpOf(s, 'hero') / C.maxHp(s, 'hero'), mode: s.opt.mode, qfew: C.adv(s) }); s.cave.lv0 = s.hero.lv; s.cave.at = e.id; log('cave', 1); }
      await save(); Sound.play('charge'); await iris(); dungeon();
    },
    race: async function (e, L, back) { if (!L && !await maeKami()) return;              // レース（race/ の部品）。問題に1回目で合った数だけコイン。back＝ゲームセンターの一覧から来た時、終わったら戻る所
      var d = s.race && s.race.d === today() ? s.race.n : 0, left = Math.max(0, e.perDay - d), lv0 = s.hero.lv; if (L) { if (!L.sn) L.got = Math.max(0, (L.got || 0) - raceSlot(function () { return true; })); payOld(e, L); } if (!L || !L.sn) raceOld(e); if (!L && !back && await ask('レースに出る？' + (hima() ? '' : '<div class="sub">走る前に' + (hwOn() && kamiAny(true) ? '宿題を' : '') + '4問。1回目で正解すると、1問 ' + coins(e.coin) + '<br>' + (left ? 'コインは今日あと' + left + '回' : '今日のコインは終わり（練習はできる）') + '</div>'), ['出る', 'やめる'])) return;
      if (!window.Race) { toast('準備中…'); await new Promise(function (ok, ng) { var x = document.createElement('script'); x.src = 'race/race.js?r=55'; x.onload = ok; x.onerror = function () { x.remove(); ng(new Error('race')); }; document.head.appendChild(x); }).catch(function () {}); if (!window.Race) return ask('レースを読みこめませんでした。<br>もう一度試してください。', ['わかった']); }
      function quiz(kind) { if (hima()) return null; C.eggFin(s); var lg = kind != null, hz = kamiAny(lg, HR) || kamiAny(lg); if (hz) { HR.push(hz.x.k); if (HR.length > 4) HR.shift(); hz.x.sub = 'pk'; hz.x.step = hz.id; return hz.x; } if (C.kamiOn(s)) return null; if (s.small) return rcSmall();    // 小さい子は、計算も字を読む問題も出さない。kind が無い時（1台を分ける対戦の小さい枠）は、短い紙の問題だけ
        if (kind === 'sub') { var bs = C.subOn(s), b = bs.length && bs[s.raceSub = ((s.raceSub || 0) + 1) % bs.length], y = b && C.subMake(s, b, Math.random, today(), function (x) { return QuizKyouka.plain(x.q).length <= 30 && x.c.every(function (c) { return QuizKyouka.plain(c).length <= 9; }); }); if (y) { y.x.sub = b; y.x.step = y.id; return y.x; } }   // ほかの教科を1問（出すことにした教科を順番に）
        var k = C.askStep(s, null, today(), fresh-- > 0), x; for (var i = 0; i < 40; i++) { x = C.maMake(s, k, Math.random, today(), 1).x; if (x.q.length <= 22 && x.c.every(function (c) { return c.length <= 8; })) break; if (i % 8 === 7) k = C.easier(s, k); } x.step = k; return x; }   // 箱に大きく出せる 短い問題だけ
      log('race', 1); keepPos(); var me = scene, got = Math.max(L && L.sn && L.got || 0, raceKept()), gone = false; quit = { get say() { var X = window.Race && Race.now; return X && X.vs && X.vs.on ? '相手とのつながりも切れるよ。' : 'ここまでの記録は、残るよ。'; }, f: function () { var n = got - raceSlot(function () { return true; }); if (window.Race && Race.now && Race.now.tell) Race.now.tell('home'); gone = true; if (n > 0) C.raceDone(s, n, today(), e); peek = null; delete s.live; } }; watch('race', function () { return window.Race && Race.now; }, function () { return got; }); await Race.open({ pass: R.owari.pass, redo: R.owari.redo, box: s.small ? null : raceBox, again: function (q, n, last) { if (s.small) return rcSmall(); if (q.sub !== 'pk') return null; C.eggFin(s); var z = maeRedo({ id: q.step, x: q }, last, n === R.owari.redo); if (!z) return null; z.x.sub = 'pk'; z.x.step = z.id; return z.x; }, kaku: function (q) { if (!R.owari.kaku || s.opt.nokaku || !Pack.hissan || !Pack.hissan(q) || !window.Memo || !Memo.wrote || !Memo.now || Memo.wrote()) return false; Memo.open(true); return true; },
        yomu: yomuKit(), okawari: { n: function () { return s.okw && s.okw.n || 0; }, use: function (end) { var o = s.okw; if (!o || !(o.n > 0)) return; o.t = (o.t || 0) + (end ? 0 : 1); if (end || o.t > 3) { o.n--; o.t = 0; } save(); } }, missed: raceMiss, free: hima, old: function () { var n = raceSlot(function (go) { return !go; }); got = Math.max(0, got - n); if (s.live) s.live.got = got; raceOld(e); },   // 日が変わった分は raceOld が渡す。ホームへ出る時に もう一度渡さないよう、got からも引く
        cart: s.cart || {}, store: { get: function (k) { return s.raceBest && s.raceBest[k]; }, set: function (k, v) { (s.raceBest = s.raceBest || {})[k] = v; save(); } }, from: L && L.sn, who: isGirl() ? 'girl_' + combo(s.hero) : 'boy_' + Dress.BOY, still: s.opt.still, small: !!s.small, quiz: quiz, grade: +(s.pack && s.pack.g) || C.gradeNow(s), get kata() { return s.small || C.kamiOn(s) ? 0 : +(s.pack && s.pack.g) || C.gradeNow(s); },   // 学年は設定の学年（gradeNow は冒険の算数で今いる段なので、1年になることがある）。小学生は「形」の1問も紙の問題
       
        onAnswer: function (q, first, info) { if (first && !(info && info.again)) got++; if (info && info.box) return; if (s.pend) C.settle(s); if (q.small) { if (!(info && info.again === true)) { var g1 = info ? !!info.ok : !!first; note2(q.small, q.x, g1); C.quizDone(s, null, 0, { small: q.small, lv: q.lv, k: q.k, right: g1, sec: Math.min(60, info && info.sec || 4) }, true, today()); save(); } return; } if (q.step) q.kr = note1(q.kr, { b: q.sub, st: q.step, x: q, sec: info && info.sec }, info && !info.ok ? info.pick : null); if (info && info.again || !q.step) return; if (q.sub) { C.subDone(s, { sub: q.sub, cnt: info && info.w ? 1 : 0, step: q.step, k: q.k, like: q.like && q.q, right: !!first, sec: Math.min(60, info && info.sec || 4), fast: false }, today()); save(); return; } C.quizDone(s, null, 0, { step: q.step, k: q.k, right: !!first, eased: false, sec: Math.min(60, info && info.sec || 4), fast: false }, true, today()); save(); },
        onRun: function (u) { if (gone) return; log('raceRun', u.run, [u.course, u.form, u.why, '問題' + u.ask, 'ほか' + u.etc, '答え' + u.ans, 'コマ' + u.fps, '遅' + u.slow, '段' + u.lv, u.more].join(' ').trim()); save(); },   // 区切りごとに1行：走った秒・問題の画面の秒・そのほかの秒・答えた数
        onResult: function (r) { if (gone) return ''; if (r.finished) log('raceEnd', Math.round(r.time || 0), (r.course || r.cup || '') + ' ' + (r.rank || 0) + '位'); if (r.oka) { save(); return ''; } var n = r.log.filter(function (x) { return x.ok && !x.again && !x.w; }).length, g = !n && r.free ? { coin: 0 } : C.raceDone(s, n, today(), e); got = raceKept(); if (s.live) s.live.got = got; save(); prize({ coin: g.coin }); return g.coin ? 'コイン ＋' + g.coin : n ? '今日のコインは もう終わり' : ''; } });
      if (me !== scene) return; peek = null; delete s.live; await save(); await grew(lv0); return back && me === scene ? back() : field();
    },
    mini: async function (e, L) {             // せかいの とびら（mini/ の部品）。入る前の確かめは出さない（一覧の「もどる」で出られる。本人 12-28 に作り直し）。遊びの中の問題に1回目で合った数だけコイン
      var jump = '', lv0 = s.hero.lv, a = plainArt(); if (L) payOld(e, L); if (!L && !await maeKami()) return;
      if (!window.Mini) { toast('準備中…'); await new Promise(function (ok, ng) { var x = document.createElement('script'); x.src = 'mini/mini.js?m=86'; x.onload = ok; x.onerror = function () { x.remove(); ng(new Error('mini')); }; document.head.appendChild(x); }).catch(function () {}); if (!window.Mini) return ask('ゲームを読みこめませんでした。<br>もう一度試してください。', ['わかった']); }
      log('mini', 1); s.seen.mon = 1; keepPos(); var me = scene, got = 0; quit = { say: 'ここまでの記録は、残るよ。', f: function () { var X = window.Mini && Mini.now; if (X && X.sofar) got = X.sofar(); var pre = X && X.snap && X.snap().paid; try { if (X && X.noko) X.noko(); } catch (x) { console.error(x); } if (got) C.miniDone(s, got, today(), e, pre); peek = null; delete s.live; } }; watch('mini', function () { return window.Mini && Mini.now; }, function () { var X = window.Mini && Mini.now; return X && X.sofar ? X.sofar() : got; }); if (L && L.sn) got = L.got || 0; await Mini.open({ status: status3d, aida: aida, pay: function () { return mae('ゲームが始まる', true); }, kami: s.small ? null : kamiPop, hima: himaA, san: { tome: tome3, deta: deta3, mon: function (id) { return mon3('mini/img/' + id + '.webp', true).then(function (y) { if (y === 'kami' || y === 'bouken') { jump = y; if (window.Mini && Mini.now) Mini.now.close(); } return y === true; }); } }, toi: s.small ? toiPop : null, noko: noko('asobi'), yomu: yomuKit(), aso: { a: function () { return s.aso = s.aso || {}; }, m: function () { return s.asoS = s.asoS || {}; }, day: function () { return today(); }, save: save }, kura: { d: s.kura, save: function (d) { s.kura = d; save(); } }, more: FM.F.ev.some(function (x) { return x.kind === 'race'; }) ? [{ id: 'race', n: 'ブロック カート', s: 'レース', at: 1 }] : null, onMore: function (id) { jump = id; }, umiIe: true, from: L && L.sn, who: isGirl() ? 'girl_' + combo(s.hero) : 'boy_' + Dress.BOY, art: { idle: a.idle, joy: a.joy }, small: !!s.small, me: GameSave.id(), grade: s.small ? 0 : +(s.pack && s.pack.g) || C.gradeNow(s), gradeNow: s.small ? null : function () { return +(s.pack && s.pack.g) || C.gradeNow(s); }, still: s.opt.still,
        onAnswer: function (q, first, info) { askedAt = T.active; if (first && !q.two) got++; if (!q.step || s.small) return; q.kr = note1(q.kr, { st: q.step, x: q, sec: info.sec }, first ? null : info.pick); C.quizDone(s, null, 0, { step: q.step, k: q.k, right: !!first, eased: false, sec: Math.min(60, info.sec || 4), fast: false, same: true }, true, today()); save(); },   // same＝遊びが作った式なので、冒険の段の上げ下げには数えない
        onRide: function (k) { if (C.morau(s, k)) save(); },   // 遊びの中で乗り物に乗った（'shin'＝新幹線）。仲間になる場面は、地図にもどった時（s.news）
        onResult: function (r) { KT = 0; var g = C.miniDone(s, r.right, today(), e, r.pre); got = 0; if (s.live) { s.live.got = 0; delete s.live.sn; } save(); prize({ coin: g.coin }); return g.coin ? 'コイン ＋' + g.coin : r.right ? '今日のコインは もう終わり' : ''; } });
      if (me !== scene) return; peek = null; delete s.live; await save(); await grew(lv0); if (me === scene && jump === 'kami') { field(); return kami3E(); } if (me === scene && jump === 'umiie') return EV.tochi(FM.F.ev.filter(function (x) { return x.kind === 'tochi'; })[0], { go: 'umi' });   // コースの海（mini の onMore('umiie')）から、家を建てられる海へ
      if (jump === 'race' && me === scene) return EV.race(FM.F.ev.filter(function (x) { return x.kind === 'race'; })[0], null, function () { return EV.mini(e); }); field();
    },
    tochi: async function (e, L) { // 自分の家（tochi/ の部品）。入る・建てる・歩く時は、問題もメダルも要らない。材料を集める時に問題を出す（本人 12-28、zaiPop）。作った物は s.tochi.d に1人ずつ残る（old＝かたづけた土地、bad＝読めなかった記録）。ベッドで休むと、ただで全回復
      if (!window.Tochi) { toast('準備中…'); await new Promise(function (ok, ng) { var x = document.createElement('script'); x.src = 'tochi/tochi.js?t=64'; x.onload = ok; x.onerror = function () { x.remove(); ng(new Error('tochi')); }; document.head.appendChild(x); }).catch(function () {}); if (!window.Tochi) { await ask('家を読みこめませんでした。<br>もう一度試してください。', ['わかった']); return L ? field() : undefined; } }
      if (!L || L.mi) { var m0 = scene; await densetsu('tochi', 'img/tochi.webp'); if (m0 !== scene) return; }
      var FO = {}, UP = 0, lv1 = { v: s.hero.lv }; log('tochi', 1); if (!L || !L.at) keepPos(); var me = scene, bad = null, RE = null, put = function (o) { s.tochi = Object.assign(s.tochi || {}, o); save(); }, fa = friendArt(s.friend); live({ k: 'tochi' }); quit = { say: '作った物は、残るよ。', f: function () { if (window.Tochi && Tochi.now) Tochi.now.flush(); } };
      function chooseBox(k) {
        if (!C.zaiChoose(s, k, today())) return false;
        save(); return true;
      }
      var monsterHouse = {
        read: function () { return s.tochi && s.tochi.mh; },
        buy: function (used) {
          if (!C.mhBuy(s, used)) return null;
          var w = MHW = { s: s, id: GameSave.id() };
          w.p = C.mhKeep(function () { return HOLD || GameSave.id() !== w.id ? false : save(); }, function () { return w.s === s; }).then(function (ok) { if (MHW === w) MHW = null; return ok; });
          return w.p;
        },
        wait: function () { return MHW && MHW.s === s ? MHW.p : null; },   // 払って、まだ保存できたか分からない間だけ。家を出て戻っても続く
        next: function () { return C.mhNext(s); },
        join: function () { return C.mhJoin(s, save); },
        total: function (used) { return C.bricks(s, used); },
        art: function (id) { return friendArt(id); }
      };
      function decorate(town, i, slot, attach, left) {
        return C.decorate(s, town, i, slot, attach, left, save);
      }
      function exchange(k, love, index, left) {
        var undo = C.exchange(s, k, love, index, left);
        if (!undo) return null;
        s.seen.dk_trade = 1; save();
        return function () { if (!undo()) return false; save(); return true; };
      }
      function arrivals() {
        var l = {}, n = C.zaiBox(s);
        for (var i = s.zaiHome || 0; i < n; i++) { var z = C.zaiAt(i, s); l[z.k] = (l[z.k] || 0) + z.n; }
        s.zaiHome = s.zaiSeen = n; return l;
      }
      try { RE = await Tochi.open({ seen: s.seen || (s.seen = {}), saveSeen: save, face: heroArt().idle, arrivals: arrivals, chooseBox: chooseBox, boxMenu: function () { return C.zaiMenu(today()); }, nextBox: function () { return C.zaiNext(s, today()); }, status: status3d, aida: aida, go: L && L.go, mura: true, iri: L && L.iri ? { hole: 'img/michi.webp', who: heroArt().idle } : null, kami: s.small ? null : kamiPop, pool: function (used) { var n = C.bricks(s, used); UP = C.brickUp(s); save(); return n; }, more: function () { return UP; }, toi: zaiPop, chiri: C.chiriDone ? chiriPop : null, toru: function () { return toToru(); }, per: R.zai.brick.per, at: L && L.at, got: L && L.got, soto: { gift: Object.keys(R.soto.gift).reduce(function (o, b) { o[b] = R.soto.gift[b].k; return o; }, {}), foes: function (b) { return FO[b] = FO[b] || C.sotoFoes(s, b).map(function (id) { var u = foeArt(id).wild; return { id: id, img: u, d3: rittai(u) }; }); }, has: function (b) { return !!C.sotoBox(s, b, today(), true); }, open: function (b) { var g = C.sotoBox(s, b, today()); save(); return g; }, fight: !!s.friend, calm: s.opt.calm, win: function (b, id, B) { var g = C.sotoKo(s, b, id, B, today()), o = { bag: {}, coin: g.coin }; o.bag[g.type] = g.mat; delete FO[b]; save(); g.loot = got3(o).filter(function (v) { return v.n > 0; }); return g; }, news: function () { return eggHere(lv1); }, kagu: function () { return s.kagu || {}; } }, chika: { d: s.tochi && s.tochi.u, day: s.tochi && s.tochi.ud, now: today(), gem: function (B) { var g = C.chikaGem(s, B); save(); return g; }, onSave: function (d, day) { put({ u: d, ud: day }); }, onBad: function () { var x = [].concat(s.tochi.ux || []); if (x.indexOf(s.tochi.u) < 0) x.push(s.tochi.u); put({ ux: x.slice(-3) }); } }, tabi: { d: s.tochi && s.tochi.tb || {}, get now() { return today(); }, take: function (B, k, n, fin) { var r = C.tabiGem(s, B, k, n); put({ tb: fin() }); return r; }, gift: function (k, n, d) { var r = C.tabiGift(s, k, n); put({ tb: d }); return r; }, onSave: function (d) { put({ tb: d }); } }, umi: { ie: { d: s.tochi && s.tochi.w, onSave: function (d) { put({ w: d }); }, onBad: function () { var x = [].concat(s.tochi.wx || []); if (x.indexOf(s.tochi.w) < 0) x.push(s.tochi.w); put({ wx: x.slice(-3) }); } }, day: today(), got: s.tochi && s.tochi.k && s.tochi.k.d === today() ? s.tochi.k.l.slice() : [], gem: function (B, i) { var g = C.umiGem(s, B, i, today()); save(); return g; }, box: function () { return !!C.sotoBox(s, 'soko', today(), true); }, open: function (B) { if (!B || !(B.n > 0)) return null; var g = C.sotoBox(s, 'soko', today()); save(); return g; } }, data: s.tochi && s.tochi.d, old: s.tochi && s.tochi.old, have: Object.assign({}, s.kagu, C.zaiHave(s)), next: C.zaiNext(s, today()), news: C.zaiBox(s) > (s.zaiHome || 0), small: !!s.small, still: s.opt.still, who: isGirl() ? 'girl_' + combo(s.hero) : 'boy_' + Dress.BOY, pal: { idle: fa.idle, joy: fa.joy, flip: fa.flip, st: fa.st, d3: rittai(fa.idle) }, town: { monsterHouse: monsterHouse, day: today(), decorate: decorate, exchange: exchange, gift: function (g) { var z = C.zaiGift(s, g); if (g) save(); return z; }, d: s.tochi && (s.tochi.m2 || s.tochi.m), fresh: !(s.tochi && s.tochi.m2), power: C.machi(s), rule: R.machi, tane: function () { return s.tane || 0; }, lv: s.small ? 0 : Math.max(1, Math.min(4, +C.gradeNow(s) || 1)), people: function (k) { return ART.people[k]; }, onSave: function (m) { put({ m2: m }); } /* 前の形の町 s.tochi.m は書きかえない。古い版で開いても、2つの町が混ざらない */ }, onRest: function () { C.heal(s); save(); return 'HPとMPが全回復《ぜんかいふく》した！'; }, onOld: function (d, x) { var o = { old: d }; if (x) o.olds = [x].concat(s.tochi && s.tochi.olds || []).slice(0, 5); put(o); }, onSave: function (d, n) { put({ d: d, n: n.blocks + n.kagu }); } }); } catch (x) { console.error(x); bad = x; }
      if (me !== scene) return; var lk = s.liveK; delete s.live; delete s.liveK; if (lk) s.live = lk; if (RE && RE.go === 'mura') { var mi = FM.F.ev.filter(function (x) { return x.kind === 'michi'; })[0]; if (mi) s.pos = mi.out.slice(); } await save(); if (bad && await ask('家を読みこめませんでした。<br>作った物は、消えていません。', bad.broken ? ['もどる', '新しい家で始める'] : ['わかった']) === 1) { put({ bad: [].concat(s.tochi.bad || [], s.tochi.d), d: null }); if (lk) s.liveK = lk; return EV.tochi(e); } if (me === scene) lk || needPaper() ? title() : field();
    },
    michi: async function () { if (!s.opt.still) await iris(); return EV.tochi(FM.F.ev.filter(function (x) { return x.kind === 'tochi'; })[0], { go: 'michi', mi: 1 }); },   // 村の広場の 地下の道の入口。歩いて家の地下へ出る（道は tochi/naka.js の MICHI）
    hondana: function () { keepPos(); HNF = 1; return hon().open(); },   // 本だな（hon.js）
    yasumi: function () { if (yaOn()) return yasu().open(); },   // 休みの木（yasu.js）
    kaiwa: async function () { var tiny = C.adv(s);                           // 会話の場面（js/kaiwa.js、中身は data/kaiwa.json）。1日1話。話を開いたときに読みこむ
      var over = C.kaiwaOver(s, today()), pick = tiny ? (over ? 2 : 1) : await ask(over ? '今日の話は終わったよ。<br>もう一度聞く？<div class="sub">コインは1日1回</div>' : '「こんな時、君ならどうする？」<br>ちょっと聞いてくれる？<div class="sub">3分くらいの話</div>', over ? ['やめておく', '1人で聞く', '家の人といっしょに'] : ['1人で聞く', '家の人といっしょに', 'あとで']), duo = pick === (over ? 2 : 1); if (pick === (over ? 0 : 2)) return;
      if (!tiny) toast('準備中…'); var me = scene, K = null; try { if (!window.Kaiwa) await new Promise(function (ok, ng) { var x = document.createElement('script'); x.src = 'js/kaiwa.js' + V; x.onload = ok; x.onerror = function () { x.remove(); ng(new Error('kaiwa')); }; document.head.appendChild(x); }); K = await Kaiwa.load(V); } catch (x) { console.error(x); } if (me !== scene) return;
      if (!K) return ask('話を読みこめませんでした。<br>もう一度試してください。', ['わかった']);
      var E = C.kaiwaNext(s, K.list, today()), a = plainArt(); log('kaiwa', E.id); keepPos(); me = show('<div class="kvw"></div>'); Bgm.play('town');
      try { await Kaiwa.play({ box: $('.kvw'), bg: scenery('kusa'), me: unit('', { idle: a.idle, body: a.body }, ''), still: s.opt.still, duo: duo, alone: tiny, tiny: tiny && E.s, speak: Yomi.ok(), ep: E, ask: C.kaiwaAsk(s, today()), sound: function (k) { Sound.unlock(); Sound.play(k); }, onTry: function (y) { C.kaiwaTry(s, y); save(); }, onDone: function () { var c = C.kaiwaDone(s, tiny && E.s ? { id: E.id, phrase: E.s.phrase } : E, today(), K.coin); save(); prize({ coin: c }); return c ? coins('＋' + c) : ''; } }); } catch (x) { console.error(x); if (me === scene) await ask('話を読みこめませんでした。<br>もう一度試してください。', ['わかった']); }
      if (me !== scene) return; await save(); if (me !== scene) return; field();
    },
    job: function () { return job(); },
    train: async function () {
      if (s.small) { var pc = function (h, t) { return '<span style="display:flex;flex-direction:column;align-items:center;gap:4px">' + h + t + '</span>'; }, im = function (f) { return '<img alt="" src="dojo/img/' + f + '.webp' + V + '" style="height:76px;width:auto">'; }, tj5 = await ask('どっちを する？', [pc('<span style="display:flex;align-items:center;gap:2px">' + im('mon2') + im('hakof') + '</span>', 'はこを かぞえる'), pc('<span style="font-size:58px;line-height:76px">💪</span>', 'とっくん'), 'また今度']); if (tj5 === 2) return; if (tj5 === 0) { var hm = scene; await dojo(); if (hm === scene) { keepPos(); field(); } return; } keepPos(); return train(); }
      if (!s.small && !s.oya) { var ad = C.atDue(s, today()), aj = await ask(ad ? '後回しにした 問題の やり方を、<br>教えようか？' : '何を する？', ['🧑‍🏫 じゅぎょうを 見る', ad ? '💪 別の 問題で 特訓' : '💪 特訓', C.djDue(s, today()) ? '🥋 かけ算道場（おぼえているかな）' : '🥋 かけ算道場', C.juNow(s, today()).mode === 'check' ? '📦 10の どうじょう（おぼえているかな）' : '📦 10の どうじょう（10から ひく）', 'また今度']); if (aj === 4) return; if (aj === 2 || aj === 3) { var dm = scene; await (aj === 2 ? dojo() : juDojo()); if (dm === scene) { keepPos(); field(); } return; } if (aj === 0) { var am = scene; await jugyou(ad ? ad.id : ''); if (am === scene) await owDone(); return; } }
      if (!s.small && C.jiWeak(s, KAN).length && !C.kamiOn(s)) { var tj = await ask('どちらの特訓をする？', ['問題', '字の練習', 'また今度']); if (tj === 0) { keepPos(); return train(); } if (tj === 1) { keepPos(); ji(); } return; } if (await ask('特訓をする？<br>問題を' + R.boss.train.n + '問解く。', ['する', 'また今度'])) return; keepPos(); train(); },
    shop: async function (e) { var p = A.people[e.who], a = ART.people[e.who]; await once('shop_' + e.who, p.says[0][1], a && a.joy); keepPos(); shop(e.who); },
    warp: async function (e) {
      var hurt = C.weary(s), ok = C.stoneHeal(s), left = C.stoneLeft(s), t = ok ? 'HPとMPが全回復した！' : hurt ? '石は休んでいる。<br>あと' + left + '問解くと、また回復できる。' : ''; s.rest = e.id; if (ok) { Sound.play('heal'); hud(); toast(t); } save();
      var l = FM.F.ev.filter(function (x) { return x.kind === 'warp' && x.id !== e.id && s.warp[x.id]; }); if (!l.length) return ok ? null : hurt ? ask(t, ['わかった']) : talk([['ワープ石だ。', 'ほかのワープ石へ移動できる。'], ['ほかのワープ石は', 'まだ見つけていない。']]);
      var i = await stones(e, l, t); if (!i) return; leap(l[i - 1]); Sound.play('dodge'); await save(); field();
    },
    tsuna: function (e) { return talk(Tsuna.text[e.k]); },
    person: async function (e) { if (window.Tsuna && Tsuna.on && e.who === 'tabi') { await talk(Tsuna.says('machi'), ART.people.tabi.joy, A.people.tabi.name); return Tsuna.picture({ still: s.opt.still, say: s.small }); } var p = A.people[e.who], a = ART.people[e.who], l = p.says.filter(function (x) { return x[0] <= s.clear; }).pop()[1]; await talk(l, s.clear >= 4 && a.joy || a.idle, p.name); if (p.then) return EV[p.then](e); },   // then＝店や もんだいなど、話のあとに始めること
    guest: async function () {                    // 町のお客さん。2章からは頼みごとを話す。無い時は、いつもの話
      var t = C.tale(s), w = guest(), a = ART.people[w], nm = A.people[w].name; if (!t || t.phase === 'over' || t.phase === 'wait') return EV.person({ who: w });
      var ba = t.ask.kind === 'cave' ? [['場所は、地図に', '名前を出しておいたよ。']] : [];   // どこか分からなかった
      if (t.phase === 'hear') { await talk(t.ask.say.concat(ba), a.idle, nm); await lore(t.ask.den, 'den', t.ask.e); C.taleHear(s); Sound.play('get'); await save(); return field(); }
      if (t.phase === 'do') { await talk(t.ask.say.slice(-1).concat([[t.ask.goal + '。'].concat(t.ask.n > 1 ? ['あと' + (t.ask.n - t.n) + '回だ。'] : [])], ba), a.idle, nm); return lore(t.ask.den, 'den', t.ask.e); }
      await talk(t.ask.done, a.joy, nm); await lore(t.ask.hon, 'hon', t.ask.eh || t.ask.e); var c = C.taleReport(s); Sound.play('win'); await save(); hud(); prize({ coin: c }); await ask('お礼をもらった！<br>' + coins('＋' + c), ['やったー！']); field();
    },
    chu: async function (e) {                     // 中ボス：どんな相手か（絵のお話）→ 戦う？ → 戦い
      var x = C.midX(s), m = x && x.m, a = midArt(e.mon), k = 'chu' + C.midKey(s), me = scene; if (!m) return; load([a.wild, a.attack, a.ko, a.hit].filter(Boolean)); /* 話の間に、戦いの絵を先に取る */ if (!s.seen[k]) { if (x.late) { await talk([['まだ勝っていない', '相手が、追いかけて', '来た！']], a.wild, ''); if (me !== scene) return; } await ehon(m.e, m.tag, landOf(x.w)); if (me !== scene) return; s.seen[k] = 1; save(); }
      await talk(m.say, a.wild, m.n); if (me !== scene || await ask('中ボス<br><b>' + esc(m.n) + '</b>と 戦う？<div class="sub">HPとMPを全回復してから始まる。</div>', ['戦う！', 'やめておく'])) { if (me === scene) { s.seen['chx' + C.midKey(s)] = 1; await save(); field(); } return; } delete s.seen['chx' + C.midKey(s)]; C.heal(s); log('chu', s.hero.won); await iris();
      if (await battle(C.sotoNode(s), [m.id], 0, true, function () { return C.midBattle(s); }) === 'win') { await save(); field(); }
    },
    found: async function () { var t = C.tale(s); Sound.play('win'); await talk(t.ask.found); C.taleAdd(s, 'find'); await save(); field(); },
    record: async function () {                   // 町長：集めた伝説を読み返す
      var l = C.records(s); if (!l.length || await ask('「伝説の本」を読む？<div class="sub">' + l.length + '／' + R.boss.order.length + 'こ</div>', ['読む', 'やめる'])) return; for (var i = 0; i < l.length; i++) await talk(l[i], null, '伝説の本 ' + (i + 1), 'lo den');
    },
    talk: function (e) { return talk(e.talk, e.art === 'pet' ? ART.starters[petOf(e)].idle : null); },
    join: async function (e) {                    // はじめに選ばなかった仲間に会う。問題を解くと仲間になる。もう遊んでいる子も、後から足した仲間に会えるように
      if (s.friends.indexOf(e.mon) >= 0) return; var a = ART.starters[e.mon], nm = esc(C.nameOf(s, e.mon)), n = 0, lv0 = s.hero.lv, me; await talk(e.talk, a.idle);
      if (await ask(nm + 'といっしょに<br>' + (hima() ? '旅をする？' : '問題を' + e.n + '問 解く？<div class="sub">全部できたら、仲間になってくれる。</div>'), [hima() ? 'はい' : '解く', 'また今度']) !== 0) return;
      me = show('<div class="top"><div class="me" style="font-size:22px">' + nm + '</div>' + BK + '</div><div class="dojo" style="background-image:url(' + scenery() + ')"><img src="' + a.idle + '" alt=""><div class="plate dj"></div></div><div class="cmd"></div>'); var cmd = $('.cmd'); on('#bk', field); Bgm.play('study');
      while (n < e.n && !hima() && !kara()) { $('.dj').textContent = 'あと' + (e.n - n) + '問'; await quizBox(cmd, { step: C.askStep(s, null, today(), fresh-- > 0), head: 'いっしょに解こう', done: function (r) { var x = C.quizDone(s, null, 0, r, true, today()); save(); return { exp: x, say: 'その調子！', ms: 700 }; } }); if (me !== scene) return; n++; }
      s.friends.push(e.mon); log('join', e.mon); await save(); if (me !== scene) return; $('.dojo img').src = a.joy; await joined(e.mon, 'これから、いっしょに旅をする。'); await grew(lv0); if (me === scene) field();
    }
  };
  // 体力（げんき）の表示、おどろき、画面をとじる動き
  // 主人公と仲間の、顔とHP・MP（冒険の左上と、家のまわり・島に載せる表示が同じ物を使う）
  function whoNow() { return [['hero', heroArt().idle], [s.friend, friendArt(s.friend).idle]].map(function (x) { var r = C.hpOf(s, x[0]) / C.maxHp(s, x[0]); return { img: x[1], he: x[0] === 'hero', hp: r, mp: C.mpOf(s, x[0]) / Math.max(1, C.maxMp(s, x[0])), low: r < R.tired }; }); }
  function goatSay(o) { return hima() ? mtFun() : o.left === 1 ? '最後の1問' : o.left ? 'あと' + o.left + '問' : '全部できた！'; }
  // 家のまわり・島に載せる表示（js/obi.js）。無い記録・まだ始めていない記録では、何も出さない
  var OBI = Obi.make({ read: function () { var o = C.owDay(s, today()); return { lv: s.hero.lv, coin: coins(s.coin), more: [naka().row(1)], who: whoNow(), goat: o.end ? null : { img: TY.obi(hiN()), n: hima() ? mtFun() : o.left, t: goatSay(o), soon: hima() ? mtLeft() <= 60 : o.left <= R.owari.soon } }; } });
  // ボタンと見出しの、いまの仲間の小さい絵。絵のまわりの空きは子によって違うので、体の大きさを見て わくいっぱいに寄せる
  function palFace() { return '<i class="stf plf" aria-hidden="true"><img src="' + friendArt(s.friend).idle + '" alt=""></i>'; }
  function faceFit() {
    $$('.plf img').forEach(function (m) { m.decode().then(function () {
      var n = 64, c = document.createElement('canvas'), g = c.getContext('2d'), W = m.parentNode.clientWidth, H = m.parentNode.clientHeight, z = Math.min(W, H), x0 = n, y0 = n, x1 = 0, y1 = 0, i, d; c.width = c.height = n; g.drawImage(m, 0, 0, n, n); d = g.getImageData(0, 0, n, n).data;
      for (i = 0; i < n * n; i++) if (d[i * 4 + 3] > 40) { var x = i % n, y = i / n | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
      if (!z || x1 <= x0) return; var k = 0.94 * Math.min(W / (x1 - x0), H / (y1 - y0)) * n / z; m.style.transform = 'translate(' + (0.5 - (x0 + x1) / 2 / n) * z * k + 'px,' + (0.5 - (y0 + y1) / 2 / n) * z * k + 'px) scale(' + k + ')';
    }).catch(function () {}); });
  }
  function status3d(el, o) { return s && s.friend ? OBI.put(el, o) : null; }
  function hud() { var o = $('#hpx'), q = $('#prf'), i = q && q.querySelector('.bar.exp i'); if (i) { q.querySelector('b').textContent = s.hero.lv; i.style.width = C.bar(s).p * 100 + '%'; } /* 地図の左上のレベルと経験値の線も、今の数に */ if (o) o.innerHTML = Obi.bars(whoNow()) + '<div class="mo"><span class="cnt">' + coins(s.coin) + '</span>' + (bagN() ? '<button id="pt" aria-label="回復の道具">' + pots(bagN()) + '</button>' : '') + '</div>' + naka().row() + eggNow() + '<div id="lim" hidden></div>'; on('#pt', drink); on('#nk', gohan); on('#hpx [data-egh]', eggSee); leftPut(); }
  function naka() { return NK = NK || Gohan.make({ s: function () { return s; }, C: C, R: R, ART: ART, $: $, $$: $$, el: el, on: on, esc: esc, show: show, ask: ask, coins: coins, BK: BK, save: save, log: function (k, n, x) { log(k, n, x); if (k === 'eat') tk().use('eat'); }, first: function () { return !((s.tk || {}).eat || {}).n; }, T: T, play: function (k) { Sound.unlock(); Sound.play(k); }, friendArt: friendArt, hero: function () { return heroArt(); }, now: function () { return scene; }, unit: unit, back: field }); }
  // ---- まだ使っていないボタンを、使う場面で教える（js/tsukau.js。走る・ごはん。カートのドリフトは race/ の側） ----
  var KOU = null, kouSt = null; function kt() { return KOU = KOU || Koutai.make({ s: function () { return s; }, C: C, el: el, on: on, esc: esc, blk: blk, friendArt: function (id) { return friendArt(id, (kouSt || {})[id]); }, play: function (k) { Sound.unlock(); Sound.play(k); } }, T); }   // 戦いの中の交代（koutai.js）
  var TK = null; function tk() { return TK = TK || Tsukau.make({ s: function () { return s; }, day: today, save: save, el: el, box: function () { return $('.fld') || document.body; }, pal: function () { if (!s.friend) return null; var a = friendArt(s.friend); return { src: a.idle, flip: a.flip }; }, still: function () { return T.still || s.opt.still; }, free: function (on) { return !T.paused && !AU && !(inEv && inEv()) && !document.querySelector('.ov,.talk,.ask') && (on || !(window.Yomi && Yomi.busy())); }, play: function (k) { Sound.play(k); } }); }
  // ごはん：戦って おなかが へった仲間がいて、まだ1回も あげていない時。1つも持っていなければ、はじめの1つ（おにぎり）を渡す（お子さん1人に1回だけ）
  // 道具のお知らせ（js/dougu.js）：太陽神の小さい顔が「使おう」「買っておこう」と言う。歩いている時は、前のお知らせから間をあける
  var dgAt = 0, dgK = '', SHIRU = null;
  // 行く所の印（地図の上）：地面の輪と、はずむ矢印。1分か、着いたら消える
  function shiruEx() {
    var e = SHIRU; if (!e) return []; if (Date.now() > e.t || Math.abs(e.x - s.pos[0]) + Math.abs(e.y - s.pos[1]) <= 1) { SHIRU = null; return []; }
    return [{ x: e.x, y: e.y, draw: function (g, X, Y, B, time, still) { return function () {
      var p = still ? 0.5 : (time * 0.8) % 1, y = Y - B * 1.8 - (still ? 0 : Math.abs(Math.sin(time * 3.2)) * B * 0.35), z = B * 0.42; g.save(); g.lineWidth = B * 0.1; g.strokeStyle = 'rgba(255,91,134,' + (1 - p).toFixed(2) + ')'; g.beginPath(); g.ellipse(X, Y, B * (0.5 + p), B * (0.25 + p * 0.5), 0, 0, 7); g.stroke();
      g.fillStyle = '#ff5b86'; g.strokeStyle = '#fff'; g.lineWidth = B * 0.12; g.lineJoin = 'round'; g.beginPath(); g.moveTo(X - z * 0.45, y - z * 2); g.lineTo(X + z * 0.45, y - z * 2); g.lineTo(X + z * 0.45, y - z); g.lineTo(X + z, y - z); g.lineTo(X, y + z * 0.2); g.lineTo(X - z, y - z); g.lineTo(X - z * 0.45, y - z); g.closePath(); g.stroke(); g.fill(); g.restore();
    }; } }];
  }
  // 行く所の絵と、今いる所からの向き（字が読めなくても、どっちへ行けばよいか分かるように）
  function dgIc(id) {
    var e = FM.F.ev.filter(function (x) { return x.id === id; })[0]; if (!e) return ''; var x = e.at[0] - s.pos[0], y = e.at[1] - s.pos[1]; SHIRU = { x: e.at[0], y: e.at[1], t: Date.now() + 6e4 };
    return '<i class="dgi noruby" aria-hidden="true">' + (id === 'inn' ? '🛏️' : '<img src="' + (id === 'dougu' ? ART.item.pot : KANBAN.mise[2]) + '" alt="">') + (Math.abs(x) + Math.abs(y) > 1 ? '<b>' + (Math.abs(x) >= Math.abs(y) ? x > 0 ? '➡' : '⬅' : y > 0 ? '⬇' : '⬆') + '\uFE0E</b>' : '') + '</i>';
  }
  function dgSoto(mati) {
    if (AU || T.paused || !s.friend || document.querySelector('.toast,.ov') || mati && !dgMise() || tk().on() || Yomi.busy()) return; var w = Dougu.soto(C, R, s, mati, Date.now(), dgAt, today()); if (!w) return; dgAt = Date.now(); if (w.k !== 'aruku') Dougu.kazu(s, w.k, today()); dgK = w.k; save();
    var x = Dougu.bun(s, w, s.small); tk().tell({ box: $('.fld'), src: TY.obi(9), t: x.t, y: x.y, ic: w.go ? dgIc(w.go) : '', b: w.k === 'aruku' ? $('#pt') : w.k === 'modoru' ? $('.abxy [data-k=x]') : null });
  }
  function dgMise() { return FM.F.ev.some(function (e) { return e.kind === 'shop' && e.who === 'dougu' && Math.abs(e.at[0] - s.pos[0]) + Math.abs(e.at[1] - s.pos[1]) <= 20; }); }   // 道具屋の近くにいるか
  // 強い相手の前：持っている薬の数を絵で見せる。少なければ「買ってからでもいいよ」
  function dgAsk() {
    if (!s.clear || !s.friend) return ''; var n = Dougu.kusuri(C, s), few = n < R.dougu.few;
    return '<div class="dga"><img src="' + TY.obi(9) + '" alt=""><div>' + (n ? pots(n) + '<br>' : '') + (s.small ? few ? 'くすりを かってからでも いいよ。' : 'あぶない ときは、くすりを つかおう。' : few ? (n ? '薬が 少ないよ。' : '薬が 1つもないよ。') + '買ってからでも いいよ。' : 'あぶない時は、薬を使おう。') + '</div></div>';
  }
  function tkEat(me) {
    if (!s.friend || !s.clear || C.belly(s, s.friend) > 3 || !tk().due('eat')) return false;
    (function wait(n) { setTimeout(function () { if (me !== scene || !walk || !n) return; if (!walk.idle() || !tk().can('eat')) return wait(n - 1); var g = !C.gohanN(s); if (g && s.tk && s.tk.gift) return; if (!tk().show('eat', $('.abxy [data-k=y]'), g)) return wait(n - 1); if (g) { s.gohan = { g0: 1 }; Tsukau.rec(s, 'gift').n = 1; save(); } }, 800); })(40); return true;
  }
  function gohan() { keepPos(); var t = !((s.tk || {}).eat || {}).n; tk().off(); naka().open(); if (t && C.gohanN(s) && C.belly(s, s.friend) < R.food.belly.max) { var l = $$('[data-e]'), g = l.filter(function (b) { return C.likes(C.food(b.dataset.e), s.friend); })[0] || l[0]; tk().point('eat2', g); } }   // ごはんの画面。地図のYボタンと、左上の おなか・ハートから開く
  // 地図の左上の たまご（本人 12-30「卵は出たらどこで確認できますか」「わかりやすいように」）：あたためている たまご＋あと何問（数字と丸）、下に まっている たまごを 1つずつ並べる。1つも無い時は うすい絵。押すと大きく見える（eggSee）
  function eggDots(n) { for (var i = 0, o = ''; i < R.egg.hatch; i++) o += '<i class="' + (i < n ? 'on' : '') + '"></i>'; return '<span class="egd" aria-hidden="true">' + o + '</span>'; }
  function eggWait() { var n = (s.hero.egg || {}).wait || 0, o = ''; while (n-- > 0) o += '<img src="' + eggTop() + '" alt="">'; return o; }
  function eggNow() {
    var e = C.egg(s), w = eggWait(), n = (s.hero.egg || {}).wait || 0; if (!e && !w && !C.T.eggLeft(s.hero, C.ownKid(s))) return '';
    return '<button class="egh' + (e || w ? '' : ' no') + '" data-egh aria-label="' + (e ? eggShow() ? 'たまご。あと' + e.left + '問で生まれる' : 'たまご。問題を解くと生まれる' : w ? 'あたためる たまごを えらべる' : 'たまごは ない。戦いに勝つと、たまに落ちる') + (n ? '。まっている たまご ' + n + 'こ' : '') + '">' + (e ? '<span class="egm"><img src="' + eggPic(e.type, Math.min(4, e.n)) + '" alt=""><span>' + (!eggShow() ? '' : '<span><i class="ega">あと </i><b>' + e.left + '</b>問</span>') + eggDots(e.n) + '</span></span>' : w ? '' : '<span class="egm"><img src="' + eggPic('hi', 0) + '" alt=""><span>勝つと<br>たまに 出る</span></span>') + (w ? '<span class="egw">' + w + '<b>' + n + 'こ</b></span>' : '') + '</button>';
  }
  // 洞窟の中の小さい印：あたためている たまごが かえるまでの数。次の たまごが いつ落ちるかは出さない（本人 12-31）。さわると くわしく出る
  function eggAto() { var e = C.egg(s); return e ? e.left : 0; }
  // 問題の箱の上に出す「たまご あと◯問」。was＝解く前の数。減ったら、その場で動いて見える
  function eggLk(was) { var n = eggShow() ? eggAto() : 0, e = C.egg(s); return n ? '<span class="lke' + (e ? '' : ' no') + (was && n < was ? ' pop' : '') + '"><img src="' + eggPic(e ? e.type : 'hi', e ? Math.min(4, e.n) : 0) + '" alt="たまご">あと<b>' + n + '</b>問</span>' : ''; }
  function eggCave0() {
    var e = C.egg(s), n = eggAto(); if (!n) return '';
    return '<button class="ceg' + (e ? '' : ' no') + '" aria-label="' + (!eggShow() ? 'たまご' : 'たまご。あと' + n + '問で生まれる') + '"><img src="' + eggPic(e ? e.type : 'hi', e ? Math.min(4, e.n) : 0) + '" alt="">' + (!eggShow() ? '' : 'あと<b>' + n + '</b>問') + '</button>';
  }
  async function eggSee() {
    var e = C.egg(s), w = eggWait(), n = (s.hero.egg || {}).wait || 0, hm = !eggShow(), t = e ? hm ? '問題を 解くと、<br>生まれるよ' : '問題を あと <b>' + e.left + '問</b><br>解くと、生まれるよ' : w ? '地図を歩くと、あたためられるよ' : '戦いに勝つと、たまに<br>敵が落とすよ';
    if (s.small && Yomi.ok()) Yomi.say((e ? hm ? 'もんだいを とくと、うまれるよ。' : 'あと ' + e.left + 'もんで うまれるよ。' : w ? 'ちずを あるくと、あたためられるよ。' : 'たたかいに かつと、たまに てきが おとすよ。') + (n ? 'まっている たまごは ' + n + 'こ だよ。' : ''));
    await ask('<div class="egb">' + (e ? '<img src="' + eggPic(e.type, Math.min(4, e.n)) + '" alt="たまご">' + eggDots(e.n) : w ? '' : '<img class="no" src="' + eggPic('hi', 0) + '" alt="">') + '<div>' + t + '</div>' + (w ? '<div class="egbw"><span>' + w + '</span><small>まっている たまご <b>' + n + 'こ</b></small></div>' : '') + '</div>', [s.small ? 'とじる' : '閉じる'], 'egs2');
  }
  var CURE = ['pot', 'big', 'mizu'];   // 歩いている時に使える道具
  function bagN() { return CURE.reduce(function (n, id) { return n + C.toolN(s, id); }, 0); }
  function dareL(t, h, f, fk) { var a = heroArt(), b = friendArt(s.friend), v = function (k, n, a, u) { return { k: k, n: n, src: a.idle, fl: a.flip, v: t.mp ? u.mp : u.hp, max: t.mp ? u.s.mp || 1 : u.s.hp }; }; return [v('hero', s.hero.name, a, h), v(fk, C.nameOf(s, s.friend), b, f)]; }   // 薬を使う相手の一覧（mise.js の dare）
  async function drink() {
    if (walk && !walk.idle()) walk.release(); var l = CURE.filter(function (id) { return C.toolN(s, id); }); if (!l.some(function (id) { return C.canTool(s, id); })) return ask('HPは満タンだ。<br>道具は取っておこう。', ['わかった']);
    var id = await mise().pick(l.map(function (id) { return { id: id, off: C.canTool(s, id) ? '' : '満タン' }; })); if (!id) return; var u = function (k) { return { hp: C.hpOf(s, k), mp: C.mpOf(s, k), s: { hp: C.maxHp(s, k), mp: C.maxMp(s, k) } }; }, k = await mise().dare(id, dareL(C.tool(id), u('hero'), u(s.friend), s.friend)); if (!k || !C.takeTool(s, id, k)) return; Sound.play('heal'); hud(); toast((k === 'hero' ? s.hero.name : C.nameOf(s, k)) + 'の' + (C.tool(id).mp ? 'MP' : 'HP') + 'が回復した！'); return save();
  }
  function startle() { $$('.toast').forEach(function (x) { x.remove(); }); var d = el('<div class="bang">！</div>'), f = $('.fld'), q = f.getBoundingClientRect(), p = walk.pos(), a = walk.screen(p[0], p[1]), b = walk.screen(p[0], p[1] - 1); f.appendChild(d); d.style.left = a[0] - q.left + 'px'; d.style.top = Math.max(16, a[1] - q.top - (a[1] - b[1]) * 1.45 - d.offsetHeight) + 'px'; Sound.play('charge'); return T.anim(d, [{ transform: 'translate(-50%,0) scale(.3)' }, { transform: 'translate(-50%,-14px) scale(1.25)', offset: 0.35 }, { transform: 'translate(-50%,-8px) scale(1)' }], 520).then(function () { d.remove(); }); }
  function iris() { var d = el('<div class="iris"><i></i></div>'); var f = $('.fld'); if (!f) return; f.appendChild(d); return T.anim($('i', d), [{ width: '160vmax', height: '160vmax' }, { width: '0', height: '0' }], 380, { fill: 'forwards', easing: 'ease-in' }); }
  function quick() { if (AU) T.speed(2.5); }   // オート中は演出を短くする
  // 宿題がある間の「次にすること」。町の人の頼みごと・ボスの扉があれば、旅の方を出す（残りの問題数は太陽神の下に出ている。頼みごとも、宿題を解きながら戦えば進む）。
  // 前は宿題だけを出していて、頼みごとに気づけず、先へ進む感じがしなかった（2026-12-28）
  function tabiGoal() { if (!advOk() || C.door(s).end) return ''; var t = C.tale(s); return (t && /hear|do|report/.test(t.phase)) || C.door(s).open && s.clear >= C.last ? '<span>旅</span> ' + goalText() : ''; }
  function hwGoal() { var J = mine(), g = J && !eaten(J) && Yomu.left() ? '' : tabiGoal(); if (g) return g; if (hima()) return '<span>冒険</span> ' + (FM.safe(s.pos[0], s.pos[1]) ? '町の外で モンスターを探そう' : 'モンスターを探そう'); return '<span>宿題</span> ' + (J && !eaten(J) && Yomu.left() ? '紙を読んでいるよ' : FM.safe(s.pos[0], s.pos[1]) ? '町の外で モンスターを探そう' : 'モンスターを探そう'); }
  // 宿題がある間に出会った時。冒険の子は、ふだんの戦い（battle）のまま、出る問題だけが紙の問題になる
  // 進もうとして何回も止まった時の助け手（tsurai.js。数え方もそちら）。出したら true＝この敵とは戦わない
  async function tasuke() { var X = window.Tsurai, me = scene; if (!X || !X.tome || !X.tome(s, Date.now(), today())) return false; try { await X.help({ KY: KY, say: function (t) { if (s.opt.sound && Yomi.ok()) Yomi.say(t); } }); } catch (e) { console.error(e); return false; } return me === scene; }
  // ---- 合間の「きれいに かこう」---- 戦いの後に、抜き打ちで言葉を1つ きれいに書く（画面 kirei/kirei.js、いつ・どの言葉か kirei/erabu.js、数 rules.json の kirei）。学校の学年が合う子だけ。小さい子・大人の記録・オート中は出さない
  function kireiOn() { return !!window.KireiE && !!R.kirei && !!s && !!s.friend && !s.small && !s.oya && !AU && !!s.pack && R.kirei.g.indexOf(+s.pack.g) >= 0; }
  function kireiN() { if (kireiOn()) KireiE.kazoe(s, today(), R.kirei); }
  // 出してよい区切りか：夜の終わり・つらい合図・しずめる画面の後（mezuCan）、仲間がかばった戦いの後、紙の丸つけが待っている時は、出さない
  function kireiCan() { return kireiOn() && mezuCan() && !(s.saved && s.saved.d === today() && Date.now() - s.saved.t < R.kirei.kabau * 60000) && !needPaper() && !mtNext() && !document.querySelector('.ov,.talk') && KireiE.deru(s, today(), Date.now(), R.kirei); }
  // 部品は、次に出そうな戦いの間に裏で読んでおく（読み終わるのを待たせない）。読めない・古い物がまざる時は出さず、次の戦いでまた試す
  var KRT = null, KRP = null, KRV = 2;   // KRV＝部品の形の番号（erabu・han・kirei の V、kiroku の kireiV）。ui.js とやりとりの形を変えたら、5つとも上げる。?v= の上げ忘れなどで古い物がまざったら、出さない
  function kireiYomu() {
    if (KRT || KRP || !kireiOn() || !(window.Kanji && Kanji._ && Kanji._.clean && window.Kiroku && Kiroku.kireiV === KRV && KireiE.V === KRV) || s.kr && s.kr.d === today() && (s.kr.n >= R.kirei.n || s.kr.w > 1)) return;
    KRP = Promise.race([new Promise(function (ok, no) { setTimeout(function () { no(new Error('kirei おそい')); }, 30000); }), Promise.all([fetch('kirei/ten.json' + V).then(function (r) { if (!r.ok) throw new Error('ten ' + r.status); return r.json(); }), script('kirei/han.js' + V), script('kirei/kirei.js' + V), kireiCss()])]).then(function (l) {
      var T = Han.load(l[0]); KireiE.L.forEach(function (x) { x[0].split('').forEach(function (c) { if (!T[c] || !T[c].s.length || !T[c].s.every(function (z) { return z.length > 1 && z.every(function (p) { return p[0] >= 0 && p[0] <= 109 && p[1] >= 0 && p[1] <= 109; }); }) || !(Han.box(l[0].list[c].map(Kanji.unpack)).m > 5)) throw new Error('ten に無い字 ' + c); }); }); if (Kirei.V !== KRV || Han.V !== KRV) throw new Error('kirei 部品'); KRT = { T: T, H: Han, K: Kirei }; }).catch(function (e) { console.error(e); if (!window.Han) delete SCR['kirei/han.js' + V]; if (!window.Kirei) delete SCR['kirei/kirei.js' + V]; if (KRC && !KRC.ok) { KRC.l.remove(); KRC = null; } }).then(function () { KRP = null; });
  }
  async function kireiGo() {
    if (!KRT || !kireiCan()) return; var me = scene, K = R.kirei, back = null, nt = Yoru.turn() || Rimocon.turn(); if (nt) { await nt; if (me !== scene || !kireiCan()) return; }
    window.Han = KRT.H; window.Kirei = KRT.K;   // 確かめた部品に もどす（時間切れの後に、古い物が遅れて届いて 置きかわる事がある）
    try {   // ここから画面を出すまで、間をあけない（ホームの確認や「止める」と重ならないように）。失敗しても、時計は必ず もどし、冒険へ進む
      var d = today(), w = KireiE.erabu(s, d, K), a = friendArt(s.friend), id = GameSave.id(), sv = s, e = null; Object.assign(w, KireiE.miru(w.w[w.n], KRT.T[w.w[w.n]].s)); KireiE.hajime(s, w, d, Date.now(), K); var kaki = KireiE.kaki(s, d); save(); back = halt();   // 書いている間は、遊べる時間も止める
      await Kirei.play({ el: document.body, cls: 'ov novb noruby', T: KRT.T, w: w, pal: { idle: a.idle, joy: a.joy || a.idle }, still: !!s.opt.still, sound: function (k) { Sound.unlock(); Sound.play(k); },
        kaita: function (l) { if (s !== sv || me !== scene) return; kaki(l); save(); e = Kiroku.kirei(id, d, w, l, e); } });   // 1字ごとに残す
    } catch (x) { console.error(x); } finally { if (back) back(); }
  }
  var KRC = null; function kireiCss() { if (KRC) return KRC.p; var l = document.createElement('link'), c = KRC = { l: l, ok: false }; l.rel = 'stylesheet'; l.href = 'kirei/kirei.css' + V; c.p = new Promise(function (ok, no) { l.onload = function () { c.ok = true; ok(); }; l.onerror = function () { no(new Error('kirei.css')); }; }); document.head.appendChild(l); return c.p; }
  async function hwMeet(m) { var me = scene; await soak(); if (!s.small) await miru(); if (me !== scene || await owDone()) return; return meet(m); }
  async function meet(m) {
    var mt = scene; if (!AU && await tasuke()) { quiet = 0; ran(0, 0, true); return; } if (mt !== scene) return;
    if (s.opt.calm && !AU && await ask(esc(C.nameOf(s, m.id)) + 'を見つけた。<br>戦う？', ['戦う', '通りすぎる'])) { quiet = 0; ran(0, 0, true); return; }   // 敵の出方「聞いてから」：先に知らせて、選べる
    kireiYomu(); quick(); if (!s.opt.calm) await startle(); await iris(); if (await battle(m.n, [m.id], 0, true) === 'win') { quiet = 0; kireiN(); await save(); var mg = scene; await gate('f'); if (mg === scene) await kireiGo(); if (mg === scene) field(); } }
  function put() { var b = $('#bg'); if (!b) return; b.innerHTML = bags(); b.classList.add('on'); clearTimeout(b.t); b.t = setTimeout(function () { b.classList.remove('on'); }, 2600); }
  var DO = { battle: 'モンスターを探そう', boss: 'ボスにいどもう', road: '黄色い道を進もう', dig: '岩をほろう', build: '家を建てよう' }, ARR = '<svg viewBox="0 0 24 24"><path d="M12 4l9 14H3z" fill="currentColor"/></svg>';
  function goalKind() { var g = FM.goal(fieldState()); return g && hidden(g) ? 'road' : A.nodes[Math.min(s.clear, C.last)].kind; }
  function tuneAt(p) { var z = FM.zone(p[1]); return FM.safe(p[0], p[1]) ? 'town' : z && z.bgm || 'field'; }   // 曲は場所で替わる（field.json の zones の bgm）
  function tune() { Bgm.play(tuneAt(s.pos)); }
  // 画面のスティックと A・B・X・Y。w＝動かす相手（walk か ダンジョン）、F＝ボタンの働き
  function sticks(w, F) {
    // スティック：まん中からの向きで歩く。指が外へ出ても、はなすまで つづく。まん中へもどすと止まる
    var pad = $('.pad'), knob = $('.knob'), pid = null, cur = null;
    function dir(d) { if (d === cur) return; if (cur) w.release(cur); cur = d; if (d) w.press(d); }
    function tilt(e) {
      var r = pad.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, n = Math.hypot(x, y), m = r.width * 0.3, k = n > m ? m / n : 1; knob.style.transform = 'translate(' + x * k + 'px,' + y * k + 'px)';
      var side = Math.abs(x) * (cur === 'left' || cur === 'right' ? 1.5 : 1) > Math.abs(y) * (cur === 'up' || cur === 'down' ? 1.5 : 1); dir(n < r.width * (cur ? 0.12 : 0.17) ? null : side ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down');   // ななめで ふらつかないよう、今の向きを少し ひいきする
    }
    pad.addEventListener('pointerdown', function (e) { if (walk !== w && dun !== w || pid !== null) return; e.preventDefault(); pid = e.pointerId; try { pad.setPointerCapture(pid); } catch (x) {} pad.classList.add('on'); tilt(e); });
    pad.addEventListener('pointermove', function (e) { if (e.pointerId === pid) tilt(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) { pad.addEventListener(k, function (e) { if (e.pointerId !== pid) return; pid = null; pad.classList.remove('on'); knob.style.transform = ''; dir(null); }); });
    Pad.field = Object.assign({ dir: dir }, F);
    $$('.abxy button').forEach(function (b) { var k = b.dataset.k;
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); Sound.unlock(); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) {} Pad.press(k, true); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { b.addEventListener(n, function () { if (!b.classList.contains('on')) return; b.classList.remove('on'); Pad.press(k, false); }); });
    });
  }
  function padHtml(names) { return '<div class="pad">' + ['up', 'left', 'right', 'down'].map(function (d) { return '<span data-d="' + d + '">' + ARR + '</span>'; }).join('') + '<i class="knob"></i></div><div class="abxy">' + names.map(function (x) { return '<button data-k="' + x[0] + '"><b>' + x[0].toUpperCase() + '</b><i aria-hidden="true">' + Eoto.find(x[1]) + '</i><small>' + x[1] + '</small></button>'; }).join('') + '</div>'; }
  var GOAL = '', HUSH = 0;   // HUSH＝この時までは、目的の文を読まずに読んだことにする
  // 問題の正解で、自分の家の特別な材料が届いた時の知らせ（core.js の C.zai…）。戦いから地図へもどった時に1回。遊びは止めない
  var ZN = 0; function zaiNews() {
    var n = C.zaiBox(s), old = s.zaiSeen || 0; clearTimeout(ZN); if (n <= old || !$('.fld')) return; if (document.querySelector('.ov,.talk,.toast')) { ZN = setTimeout(zaiNews, 900); return; } s.zaiSeen = n; save(); var l = []; for (var i = Math.max(old, n - 3); i < n; i++) l.push(C.zaiAt(i, s));
    toast('<div class="zai">' + l.map(function (z) { return '<span><img src="tochi/kagu/' + z.k + '.webp" alt="">×' + z.n + '</span>'; }).join('') + '</div>家の材料が 手に入った！', 4200); Sound.play('get'); if (Yomi.auto) Yomi.say(l[l.length - 1].name + 'が、てにはいったよ。おうちで つかえるよ。');
  }
  var MZ = null;   // 地図の めずらしい宝箱（mezura.js）
  var SOTO = null;                               // 外の世界（tochi/soto.js）から戦いに来た時の、もどる場所
  // 右下の丸いボタンの Y。上にも「仲間」があるので、ごはんの画面（gohan）ができたら「ごはん」になる（本人 12-28）
  function canEat() { return typeof gohan === 'function'; }
  function field() {
    if (needPaper() && kugiriTome()) return kugiriShow(s.ow, s.furi);   // 紙を解き終えた後は、どこから来ても区切りの画面へ
    KT = 0; C.haraDay(s, today()); C.matsu(s, today());
    if (needPaper() && !(mine() && Yomu.bad().some(function (p) { return !p.told; }))) return mine() && Yomu.of('play').some(function (p) { return !p.kl; }) ? yubiKami() : s.ow && s.ow.d === today() && s.ow.k === 'pk' && s.ow.n && !s.ow.end ? owEnd() : title();   // 前の日の残りを今解き終わった時は、「できた！」を見せてから
    if (SOTO) { var so = SOTO, te = FM.F.ev.filter(function (x) { return x.kind === 'tochi'; })[0]; if (te) { var sm = show('<div class="scr" style="background:url(' + scenery('kusa') + ') center/cover"></div>'); if (s.news && s.news.length || C.T.eggChoice(s.hero, C.ownKid(s)).length) return tellAll(sm).then(function (ok) { if (ok && sm === scene) { SOTO = null; EV.tochi(te, so); } }); SOTO = null; return EV.tochi(te, so); } SOTO = null; }   // 落とした たまご・かえった子は、家へもどる前に見せる（家には たまごを見せる所が無いので、出ていないように見えた。本人 12-28）
    clearTimeout(ZN); ZN = setTimeout(zaiNews, 1100);
    if (s.opt.noauto) AU = null;
    GOALAT = Date.now() + 1000; if (Yomi.auto) setTimeout(function () { var g = $('.todo'), t = g && g.textContent; if (t && t !== GOAL && !document.querySelector('.ov')) { GOAL = t; if (Date.now() > HUSH) Yomi.read(g); } }, 900);   // 次にすることが変わったら、声で言う
    if (s.pos[0] >= 24 && s.pos[0] <= 26 && s.pos[1] >= 30 && s.pos[1] <= 33) s.pos = [25, 34];   // 前の門の前で終えた子は、大きい門の正面へ
    kazokuMachi(); lostPut(); if (window.Tsuna && Tsuna.on) { Tsuna.link(s, save, GameSave.id()); Tsuna.map(FM.F); Tsuna.css(); } if (!FM.free(s.pos[0], s.pos[1], FM.solids(fieldState()))) s.pos = s.pos[0] > 30 ? [29, 35] : restPos();   // 何かで通れない所にいたら、休む所へ
    FM.F.ev.forEach(function (e) { if (e.kind === 'warp' && Math.abs(e.at[0] - s.pos[0]) + Math.abs(e.at[1] - s.pos[1]) <= 3) s.warp[e.id] = 1; });
    lostKid(); tune(); var last = A.nodes.length - 1, h = heroArt(), fa = friendArt(s.friend), us = [h.idle].concat(window.Tsuna ? Tsuna.pics() : [], ['img/tochi.webp', 'img/michi.webp', 'img/shu/tosho.webp', 'img/ki/ki5.webp', fa.idle, ART.starters[PET()].idle, ART.starters[PET(1)].idle, ART.starters.p3.idle, ART.starters.p4.idle, ART.people[guest()].idle]).concat(C.TYPES.map(Pixel.tile), FM.F.ev.filter(function (e) { return e.kind === 'person'; }).map(function (e) { return ART.people[e.who].idle; }), FM.F.ev.filter(function (e) { return e.kind === 'shop' && e.who !== 'mise'; }).map(function (e) { return YATAI + e.who + '.webp'; })), home = homesOn().map(function (x) { return { img: homePic(x.id), x: x.p[0], y: x.p[1] + 1, dx: 0.5, dy: 0.25, size: 2.5, flat: true }; });
    A.nodes.forEach(function (n, j) { (n.foes || []).forEach(function (id, i) { var a = foeArt(C.stand(s, j, i)); us.push(a.wild, a.smile); }); });
    if (C.mid(s)) us.push(midArt(C.mid(s).art || C.mid(s).id).wild); us.push(monArt(C.bossId(s)).wild, monArt(C.bossId(s)).smile); var me = show('<div class="top"><div class="me mbt" id="prf"><small><span class="mnm">' + esc(s.hero.name) + ' </span><span>レベル<b>' + s.hero.lv + '</b></span></small><div class="bar exp"><i style="width:' + C.bar(s).p * 100 + '%"></i></div></div><button id="stt"><i class="stf" aria-hidden="true"><img src="' + plainArt().idle + '" alt=""></i>ステータス</button><button id="ov">地図</button><button id="isl"' + (C.homeList(s).some(function (m) { return C.canBuild(s, m.id); }) ? ' class="bdg"' : '') + '>' + palFace() + '仲間</button><button id="dic">図鑑</button><button id="set">設定</button></div>'
      + '<div class="fld"><canvas id="fd"></canvas><div class="kan' + (s.back ? ' up' : '') + '"></div><div class="todo">' + (hwOn() ? hwGoal() : C.door(s).end ? '自由に歩こう' : '<span>次は</span> ' + goalText()) + '</div><div id="hpx"></div><div id="bg">' + bags() + '</div>' + padHtml([['x', '地図'], ['y', canEat() ? 'ごはん' : '仲間'], ['a', '話す'], ['b', '走る']]) + (s.back ? '<button id="bkp">' + boken() + '<span>さっきの場所へ<br>もどる</span></button>' : '') + (s.opt.noauto ? '' : '<button id="au">オート</button>') + '<button id="kyb" hidden>' + KYI + 'みんなで</button><div id="iss" hidden></div>' + '<div class="aub"><button id="ax" class="go">自分でやる</button><span></span></div></div>');
    faceFit(); kyoBtn(); goat($('.fld'), 'gf'); hud(); on('#stt,#prf', function () { keepPos(); status(field); }); backOff(me); on('#isl', function () { keepPos(); ISL = 'a'; PEEK = null; island(); }); on('#dic', function () { dic('mon'); }); on('#set', setting); on('#ov', overview); on('#bkp', goBack);
    var ready = Promise.all([load(us), scape(function () { return FieldArt.use(skin(), V); }).then(function (n) { if (FA0.skin !== n) { FA0.skin = n; PIC = {}; } })]).then(function () {
      if (me !== scene) return; var mite = 0, run = 0, soto = 0 /* 町を出てからの歩数 */, town = FM.safe(s.pos[0], s.pos[1]); inEv = function () { return run > 0; }; if (MZ) MZ.end(); var mzT = performance.now(); MZ = null;
      function act(f) { run++; Promise.resolve(f()).catch(function (x) { console.error(x); }).then(function () { run--; }); }
      walk = Walk.start({ canvas: $('#fd'), map: FM, art: FA0, pos: s.pos, state: fieldState, hero: { img: img(h.idle), leg: h.leg, body: h.body }, friend: { img: img(fa.idle), flip: fa.flip, st: fa.st }, extras: function () { var l = home.concat(FM.F.town ? SMAP.extras() : [], window.Issho ? Issho.extras() : []), n = performance.now(); if (!MZ || !walk) return l.concat(shiruEx()); MZ.tick((n - mzT) / 1000, run === 0 && !FM.safe(s.pos[0], s.pos[1])); mzT = n; return l.concat(MZ.ex(), shiruEx()); },
        actor: function (e, hx) { return LOOK[e.kind](e, hx); }, onHero: function (x, y) { ['#hpx', '#bg'].forEach(function (q) { var b = $(q); if (!b) return; b.classList.toggle('thin', x + 26 > b.offsetLeft && x - 26 < b.offsetLeft + b.offsetWidth && y > b.offsetTop && y - 70 < b.offsetTop + b.offsetHeight); }); },   // 主人公が重なっている間は、板をすかす
        foot: function () { return document.documentElement.classList.contains('gp') ? 0 : 1; }, busy: function () { return run > 0 || T.paused || !!document.querySelector('.ov'); },
        onMove: function (p) {
          s.pos = p; if (window.Issho) Issho.step(p); kanban(me); if (s.seen.adv) tk().step($('.abxy [data-k=b]'), !!AU); FM.F.ev.forEach(function (e) { if (e.kind === 'warp' && !s.warp[e.id] && Math.abs(e.at[0] - p[0]) + Math.abs(e.at[1] - p[1]) <= 3) { s.warp[e.id] = 1; s.rest = e.id; Sound.play('heal'); toast('ワープ石が光った！'); } });
          if (Date.now() - posAt > 2500) { posAt = Date.now(); save(); }
          if (p[0] > 31 && FM.F.town) { machiNews(); if (!mite) { mite = 1; shu().mite(); } if (!document.querySelector('.toast') && !Yomi.busy() && SMAP.kawatta(shuOn() ? shu().data() : null)) { act(function () { if (me === scene) field(); }); return false; } } else mite = 0;   // 街へ入るたびに新しい「できた」を聞き、ふえていたら街と人数を作り直す（お知らせの札や声の途中では、しない）
          var in1 = FM.safe(p[0], p[1]); tune(); if (in1 !== town) { town = in1; if (hwOn() && $('.todo')) $('.todo').innerHTML = hwGoal(); toast(in1 ? '町に着いた。ここは安全！' : 'モンスターが出るぞ！'); }
          if (s.fl && ++s.fl.n >= R.meet.flee.long) delete s.fl; var ez = C.meetEase(s.fl, p), hw = hwOn() || hima(), near = function () { return FM.F.ev.some(function (e) { return (/^(warp|cave|race|mini|tochi|michi|shop|rest|yasumi|hondana)$/.test(e.kind) || (e.node != null && !isDone(e))) && Math.abs(e.at[0] - p[0]) + Math.abs(e.at[1] - p[1]) <= 2; }); };
          dgSoto(in1); soto = in1 ? 0 : soto + 1; if (hw && in1) return; quiet++; if (in1 || (!hw && !s.clear && !(s.run[0] && s.run[0].i)) || FM.F.foes !== 'hidden' || near()) return; if (MZ && MZ.on()) { quiet = Math.min(quiet, R.meet.gap); return; }   // めずらしい宝箱を追っている間は、敵は出ない
         
          var z = FM.zone(p[1]), m = z && C.meet(s, FM.tile(p[0], p[1]), quiet, z, !!AU, hw && R.meet.hw.max, ez, soto >= R.meet.hw.step && T.active - askedAt >= R.meet.hw.sec && (hw || !!kamiAny(true))); if (m) { act(function () { return hw ? hwMeet(m) : meet(m); }); return false; }   // 宿題がある間も、間かくと相手はふだんの冒険と同じ。町の中では出ず、町の中の歩数も数えない。今日の分が終わった後も、紙のある小学生には、1分で復習の1問（まちがえた問題・類題）を持って来る（問題をせずに遊び続けないように。本人 12-28）
        },
        onLook: function () { kanban(me); },
        onEvent: function (e) { Sound.unlock(); Sound.play('tap'); act(function () { return Yoru.late() && /^(race|mini|tochi|michi|cave|kaiwa)$/.test(e.kind) ? talk(Yoru.then() === 'waku' ? [['もうすぐ おやすみの 時間だよ。', 'また あとで あそぼうね。']] : s.small ? [['もう よるに なるよ。', 'また あした あそぼうね。']] : [['もうすぐ 夜だ。', 'また明日、遊ぼう。']]) : EV[e.kind](e); }); } });   // 夜の終わりの3分前からは、長い遊びを始めない
      issho(me); nowAt = ''; kanban(me); tk().off(); if (!tkEat(me)) naka().sign(walk, function () { return me === scene && walk; });
      MZ = mezura(function (k) { return Mezura.chizu(k, { M: FM, W: walk, sol: function () { var st = fieldState(), o = FM.solids(st); FM.F.ev.forEach(function (e) { if (hidden(e)) FM.blocksOf(e, st).forEach(function (p) { o[FM.key(p[0], p[1])] = 1; }); }); return o; } /* 見えない 決まった敵の所と、その向こうへは行かない（追いかけて、思わぬ戦いにならないように） */, ok: function (x, y) { return !FM.safe(x, y) && !!FM.zone(y); }, see: function () { var a = walk.screen(0, 0), b = walk.screen(1, 1), c = $('#fd'); var q = c.clientHeight / Math.abs(b[1] - a[1]) / 2; return [c.clientWidth / Math.abs(b[0] - a[0]) / 2 - 0.8, Math.min(4, q - 1.2), Math.min(2.6, q - 1.6)]; }, tomo: function () { return walk.tomo ? walk.tomo() : null; } }, V); }, function () { return $('.fld') || document.body; }, function () { return me === scene && run === 0 && !document.querySelector('.ov,.talk,.toast') && !FM.safe(s.pos[0], s.pos[1]) && !(FM.F.ev.some(function (e) { return e.node != null && !isDone(e) && Math.abs(e.at[0] - s.pos[0]) + Math.abs(e.at[1] - s.pos[1]) <= 2; })); }, function (k) { return new Promise(function (ok, ng) { act(function () { var lv0 = s.hero.lv; return mezuToi(k).then(function (r) { ok(r); return owari1(r, lv0); }, ng); }); }); });
      // 今日の最後の1問だった時は、歩くのを止めたまま（run）宝箱が開くのを見せて、そのまま おしまいへ
      async function owari1(r, lv0) { await new Promise(function (f) { setTimeout(f, 0); }); var w = me === scene && C.owDay(s, today()), up = !!(r && r.ok) && s.hero.lv > lv0, ow = !!w && !(w.end || w.left && !(mine() && !C.owNow(s, today()).length)); if (me === scene && r && r.ok) hud(); if (me !== scene || !ow && !up) return; /* up＝宝箱の経験値でレベルが上がった：開くのを見せてから知らせる */ var W0 = walk, iv = setInterval(function () { if (me === scene) W0.egaku(); else clearInterval(iv); }, 16); await T.wait(r && r.ok ? 3400 : 1800); clearInterval(iv); if (up && me === scene) { await grew(lv0, true); save(); if (me === scene) hud(); } if (ow && me === scene) await owDone(); }
      var go = function (q) { return function () { if (!run && !T.paused) $(q).click(); }; };
      sticks(walk, { a: function () { if (!run && !walk.act()) toast('ここには何もない。'); }, b: function (v) { if (walk) walk.run(v || !!AU); tk().held(v); }, x: go('#ov'), y: canEat() ? function () { if (!run && !T.paused) gohan(); } : go('#isl'), plus: go('#set') });
      on('#au', async function () { if (await ask('オートにする？<div class="sub">主人公が、かってに歩いて戦う。<br>「自分でやる」で、いつでも止まる。</div>', ['やめる', 'オートにする']) !== 1 || me !== scene || !walk) return; AU = { n: 0 }; autoOn(); }); on('#ax', function () { AU = null; walk.release(); walk.run(false); $('.fld').classList.remove('aut'); }); if (AU) autoOn();
      function autoOn() { $('.fld').classList.add('aut'); walk.run(true); autoPut(); autoGo(me); }
    });
    return Promise.all([ready, save()]).then(async function () {
      if (me !== scene) return; if (!await tellAll(me)) return 'end'; await news(); if (me !== scene) return 'end'; await newSoubi(); if (me !== scene) return 'end'; if (await owDone()) return 'end'; if (!await limit(me)) return 'end'; if (await hdNudge(me)) return 'end'; if (s.fell) { delete s.fell; save(); await talk(A.story.fell.map(function (p) { return p.map(function (l) { return l.replace('{lv}', s.hero.lv); }); })); if (me !== scene) return 'end'; } if (s.clear > last && s.told !== s.hero.won) { var w = s.hero.won, no = R.boss.order.length, pg = w < 2 ? (s.ended || !w ? [] : A.tale.list[0].e ? A.tale.first.filter(function (x) { return x.by; }) : A.tale.first) : w > no ? [] : A.tale.list[w - 2].end; s.told = w; s.ended = true; save(); await scenes(pg, R.boss.order[w - 1]); if (me !== scene) return 'end'; var mita = (s.ten || {})[10]; if (!await tenshi(me)) return 'end'; if (w >= no) { if (w === no && !C.tenFin()) await talk(A.story.fin); if (me === scene && (mita || !C.tenFin())) await sonogo(); } else { var nl = w && A.tale.list[w - 1]; if (nl && nl.e) { await ehon(nl.e, '', nl.land); if (me !== scene) return 'end'; } if (w) await talk(nl.open, ART.people[guest()].idle); if (me !== scene) return 'end'; if (w < 2) await talk(A.story.next, monArt(C.bossId(s)).wild); } return 'end'; }
      if (C.tenDue(s).length) { if (!await tenshi(me)) return 'end'; if (!(s.clear >= last && C.door(s).open && s.gate !== s.hero.won)) return 'end'; }   // 城の扉が開いている時は、続けて扉の案内と合言葉へ
      if (s.clear >= last && C.door(s).open && s.gate !== s.hero.won) { Sound.play('win'); var bn = R.boss.order.indexOf(C.bossId(s)), gp = bn ? A.tale.list[bn - 1] : A.tale.one, bi = monArt(C.bossId(s)).wild; await talk(A.story.gate, bi); if (me !== scene) return 'end'; if (!s.hero.won) { if (gp.start) await ehon(gp.start, '', gp.land); if (me !== scene) return 'end'; await lore(gp.den, 'den', gp.e); } if (me !== scene) return 'end'; await talk(gp.gate, bi, C.nameOf(s, C.bossId(s))); if (me !== scene) return 'end'; if (bn && gp.e) { await lore([1], 'den', loreOf(bn, 'e')); if (me !== scene) return 'end'; } if (!await aikotoba(gp.key, bn)) return 'end'; s.gate = s.hero.won; save(); return; }
      var tf = window.Tsuna && Tsuna.fresh(); if (tf) { Sound.play('win'); await ask(tf.h, ['やった！']); if (me !== scene) return 'end'; }
      if (!s.seen.walk) return once('walk', A.story.walk); if (!s.seen.adv && (s.clear || (s.run[0] && s.run[0].i))) return once('adv', A.story.adv); if (canShop() && s.warp.w2) return once('craft', A.story.craft);
    });
  }
  // 前は「よろい」だったかぶと・たてが新しい種類になった時の、1回だけのお知らせ（代わりのよろいは C.haveInit が渡してある）
  async function newSoubi() {
    var l = s.sbn; if (!l) return; delete s.sbn; save(); Sound.play('win'); var it = function (id) { return GameRules.find(R.items, id); }, im = function (x) { return '<img class="nsi" src="' + ART.item[x.k].replace('{id}', x.id) + '" alt="">'; };
    for (var i = 0; i < l.length; i++) { var a = it(l[i][0]), b = it(l[i][1]); await ask('<div class="nsr">' + im(a) + '<b>＋</b>' + im(b) + '</div><b>' + a.name + '</b>は<br>「' + (a.k === 'h' ? 'かぶと' : 'たて') + '」になった！<div class="sub">新しいよろいも、もらった！<br>両方 着けられるよ。</div>', ['やったね']); }
  }
  // ---- みんなでバトル ---- iPad を1人1台 持ちよって、同じ敵と戦う（中身は kyo.js、つなぐのは mini/heya.js）。中継につながっている端末にだけ、地図にボタンを出す
  var KYI = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="7" r="4"/><circle cx="17" cy="8" r="3.4"/><path d="M1 21v-3a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v3zM16.5 21v-3c0-1.9-.6-3.6-1.700-5H18a5 5 0 0 1 5 5v3z"/></svg>';
  function kyoBtn() { var b = $('#kyb'), H = window.Hikae; if (!b) return; on('#kyb', function () { if (inEv && inEv()) return; keepPos(); kyo(); }); if (H && H.cred) Promise.resolve(H.cred()).then(function (c) { if (c) b.hidden = false; }, function () {}); }
  var SCR = {}; function script(u) { return SCR[u] = SCR[u] || new Promise(function (ok, ng) { var x = document.createElement('script'); x.src = u; x.onload = ok; x.onerror = function () { x.remove(); delete SCR[u]; ng(new Error(u)); }; document.head.appendChild(x); }); }
  // 見た目だけの番号（みんなでバトル・いっしょの せかい）。名前・レベルは入れない。ほかの端末から来た知らない番号は、はじめの物にする
  function has(l, id) { return l.some(function (x) { return x.id === id; }); }
  function fr(w) { return w && typeof w.f === 'string' && C.mon(w.f) ? w.f : 'p1'; }
  function stOf(v) { return v === 2 || v === 3 ? v : 1; }
  function mePic() { var h = s.hero; return { h: isGirl() ? 1 : 0, o: h.wear, a: h.hair, w: h.w, f: s.friend, s: C.stage(s, s.friend) || 1 }; }
  function heroPic(w) { w = w || {}; if (w.h) { var o = has(Dress.OUTFITS, w.o) ? w.o : Dress.FIRST.o, a = has(Dress.HAIRS, w.a) ? w.a : Dress.FIRST.h; return { o: o, a: a, idle: girlPic('stand', { wear: o, hair: a }), body: ART.girl.body, leg: Dress.LEG[o] }; } var k = has(R.items, w.w) ? w.w : 'w0'; return { idle: boyPic('idle', k), attack: boyPic('attack', k), joy: boyPic('joy', k), body: ART.hero.body, leg: Dress.boyLeg(Dress.BOY) }; }
  function palPic(w) { var id = fr(w); return C.evolves(id) && !C.isPet(id) ? (function (a) { return { idle: a.smile, attack: a.attack, hit: a.hit, joy: a.joy, out: a.ko, lay: 1, wd: 1, flip: true, st: a.st }; })(kidArt(id, stOf(w.s))) : friendArt(id, stOf(w.s)); }
  // ---- いっしょの せかい ---- 同じ家で遊んでいる子の姿を、地図に重ねる（中身は issho.js）。中継につながっている端末だけ。大人が「出さない」にできる
  function issho(me) {
    if (!window.Issho) return; Issho.start({ me: Object.assign(mePic(), { w: 'w0' }) /* 武器は進み具合が分かるので送らない */, hero: function (w) { var a = heroPic(w); if (w.h) a.make = Dress.make(a.o, a.a, has(R.items, w.w) ? w.w : 'w0').then(function (x) { return x.idle; }); return a; }, pal: palPic, map: FM, state: fieldState, here: function () { return me === scene && walk && !T.paused && !document.hidden ? walk.pos() : null; }, ev: function () { return !!(inEv && inEv()); }, play: function () { return !!document.querySelector('.mi,.rc'); }, off: function () { return !s || !!s.opt.nohoka || Yoru.on(); }, sound: function (k) { Sound.play(k); }, chip: function () { return me === scene ? $('#iss') : null; },
      link: function () { var H = window.Hikae; return H && H.cred ? Promise.resolve(H.cred()).then(function (c) { return !!c; }, function () { return false; }) : Promise.resolve(false); }, script: function () { return window.Heya ? Promise.resolve() : script('mini/heya.js' + V); } }); Issho.step(s.pos);
  }
  async function kyo(re) {                       // re＝「もう1回」の時（始まりの話を出さない）
    if (Yoru.late()) { await talk(Yoru.then() === 'waku' ? [['もうすぐ おやすみの 時間だよ。', 'また あとで あそぼうね。']] : s.small ? [['もう よるに なるよ。', 'また あした あそぼうね。']] : [['もうすぐ 夜だ。', 'また明日、遊ぼう。']]); return field(); } if (needPaper()) return title();
    var me = scene; toast('準備中…'); try { if (!window.Heya) await script('mini/heya.js' + V); if (!window.Koe) await script('js/koe.js' + V); if (!window.Kyo) await script('js/kyo.js' + V); } catch (e) { console.error(e); } if (me !== scene) return;
    if (!window.Heya || !window.Koe || !window.Kyo) { await ask('読みこめませんでした。<br>もう一度試してください。', ['わかった']); return field(); }
    if (!re) { await densetsu('kyo', scenery('shiro')); if (me !== scene) return; }
    AU = null; var lv0 = s.hero.lv, c = C.chap(s);
    Kyo.open({ V: V, el: el, on: on, ask: ask, show: show, load: load, unit: unit, pose: pose, blk: blk, coins: coins, BK: BK, BKI: BKI, mouth: ART.monster.mouth, bg: scenery(c ? skin() + '_n' : 'kusa'), scene: function () { return scene; }, live: live, quit: function (q) { quit = q; }, back: function () { delete s.live; field(); }, unlive: function () { delete s.live; save(); }, boken: boken, again: async function () { delete s.live; if (await owDone()) return; show('<div class="scr"></div>'); kyo(true); }, fresh: async function () { if (Fresh.look) Fresh.look(); live({ k: 'kyo', t: Date.now() }); if (!await gate('l') && s.live && s.live.k === 'kyo') delete s.live; }, grew: function () { var a = lv0; lv0 = s.hero.lv; return save().then(function () { return grew(a); }); },
      log: function (n) { log('kyo', n); }, fr: fr, koe: function (n, by) { log('koe', n, by); }, kind: function (id) { return C.mon(fr({ f: id })).type; }, name: function (id) { return esc(C.nameOf(s, C.mon(id) ? id : 'k152')); }, met: function (id) { if (C.mon(id)) s.met[id] = 1; }, done: function (n, k) { var g = C.kyoDone(s, n, today(), k); save(); return g; },
      me: mePic, myHero: heroArt, heroPic: heroPic, palPic: palPic,
      foePic: function (f) { return C.isKid(f.id) ? kidArt(f.id, stOf(f.s), true) : foeArt(C.mon(f.id) ? f.id : 'k152'); },
      foes: function (n) { var l = Quiz.shuffle(C.wilds(s).map(function (m) { return m.id; }).filter(function (id) { return id !== s.friend; }), Math.random); return Array.from({ length: n }, function (_, i) { var id = l[i % l.length]; return { id: id, s: C.isKid(id) ? C.W.stage(c, id) : 1 }; }); },
      quiz: quiz1 });
  }
  // 1問。自分の学年・宿題から出す（みんなでバトル・本スターファーム）。pts＝攻撃の強さ（2・1・0）
  async function quiz1(cmd, name) {
    var z = packAsk(advOk() && hwOn()) || C.mixMake(s, Math.random, QuizKyouka.plain, today()), b = z && z.b, r = await quizBox(cmd, { sub: b || undefined, x: z ? z.x : undefined, step: z ? z.id : C.askStep(s, null, today(), fresh-- > 0), head: z && z.h || (b ? C.SUBS[b] || '宿題' : name || 'みんなでバトル'), lost: 'おしい！ いっしょに見てみよう', done: function (r) {
      var e = r.sub ? C.subDone(s, r, today()) : C.quizDone(s, null, 0, r, true, today()); save(); return { exp: e, say: r.right ? '当たった！' : 'できた！', ms: 600, big: r.right }; } });
    if (r) { var h = C.hitOf(s, {}, r); r.pts = h.miss ? 0 : h.weak ? 1 : 2; } return r;
  }
  // ---- オート ---- 歩く・敵に会う・技を選ぶ・休む を任せ、問題と漢字だけを自分でする。ボス・強い敵・ほる・建てる の前では進まず、その場で練習を続ける
  function autoPut() { var e = $('.aub span'); if (e) e.innerHTML = 'オート中　<span class="nb">あと' + Math.max(0, R.meet.auto.n - AU.n) + '問でひと休み</span>'; }
  function autoTo() {                            // 次に歩く所。見えない敵が次の目的地なら、そこへ。そうでなければ、近くの敵の出る所を行き来する
    var p = walk.pos(), g = FM.goal(fieldState()), sol = FM.solids(fieldState()), l = [], x, y; if (g && hidden(g)) return [g.at, g];
    for (y = 0; y < FM.h; y++) for (x = 0; x < FM.w; x++) if (FM.free(x, y, sol) && !FM.safe(x, y) && FM.zone(y) && R.meet.rate[FM.tile(x, y)]) l.push([x, y, Math.abs(x - p[0]) + Math.abs(y - p[1])]);
    l = l.filter(function (q) { return q[2] > 3; }).sort(function (a, b) { return a[2] - b[2]; }).slice(0, 24); while (l.length) { var q = l.splice(Math.floor(Math.random() * l.length), 1)[0], w = FM.path(p, q, sol), z = w[w.length - 1]; if (z && z[0] === q[0] && z[1] === q[1]) return [q, null]; } return null;
  }
  async function autoGo(me) {
    while (AU && me === scene && walk) {
      await new Promise(function (ok) { setTimeout(ok, 200); }); if (!AU || me !== scene || !walk) return;
      if (T.paused || document.querySelector('.ov,.talk,.iris') || !walk.idle()) continue;
      if (AU.n >= R.meet.auto.n) { var k = AU.n; AU.n = 0; await save(); if (await ask(k + '問解いた！<br>少し目を休めよう。' + (goalKind() === 'road' || C.door(s).end ? '' : '<div class="sub">次は「' + goalText() + '」<br>先へは、自分で歩こう。</div>'), ['続ける', '自分でやる'])) { if (me === scene) $('#ax').click(); return; } if (me !== scene) return; autoPut(); continue; }
      if (C.tired(s)) { var c = C.stay(s); hud(); Sound.play('heal'); toast('宿屋で休んだ。' + (c ? 'コイン −' + c : '')); await save(); continue; }
      var t = autoTo(); if (!t) { toast('ここは自分で歩こう。'); $('#ax').click(); return; } walk.go(t[0][0], t[0][1], t[1]);
    }
  }
  // ---- 1日に遊ぶ長さ（設定）---- 戦いや問題の途中では止めない。地図に戻った時に知らせる
  function left() { return null;   // 時間で区切らない（本人 12-27：問題数で区切る）。今ある記録の len も効かない
    if (!s.opt.len) return null; return (s.opt.len + (s.more && s.more.d === today() ? s.more.m : 0)) * 60 - C.quizDay(s, today()).play; }   // 残りの秒。決めていなければ null
  function leftPut() { var e = $('#lim'), v = left(); if (!e) return; e.hidden = v === null; if (v === null) return; e.textContent = v > 0 ? '今日はあと' + Math.ceil(v / 60) + '分' : '今日はここまで'; if (v > 0 && v <= 180 && !soon) { soon = true; toast('あと' + Math.ceil(v / 60) + '分で、今日はおしまい。'); } }
  async function limit(me) {                      // 時間が来ていたら知らせる。続けるなら true
    var v = left(); if (v === null || v > 0) return true; AU = null;
    if (await ask('今日はここまで。<br>続きは残っているよ。<div class="sub">もう少し遊ぶ時は、家の人と決めよう。</div>', ['おわる', 'あと5分']) === 1) { s.more = { d: today(), m: Math.ceil(C.quizDay(s, today()).play / 60) - s.opt.len + 5 }; soon = false; await save(); if (me === scene) field(); return false; }
    if (me === scene) await bye(); return false;
  }
  function keepPos() { save(); }
  function toast(t, ms) { var m = document.querySelector('.ov .mapv'), f = m ? m.closest('.ov') : $('.fld'); if (!f) return;   // 地図を開いている間は、地図の上に出す（下の画面に出すと、うらにかくれる）
    document.querySelectorAll('.toast').forEach(function (x) { x.remove(); }); var d = el('<div class="toast">' + t + '</div>'); f.appendChild(d); setTimeout(function () { d.remove(); }, ms || 2200); }
  // ワープ石の行き先を、地図の番号で選ぶ。選んだ番号（1〜）、やめたら 0
  function stones(e, l, t) {
    return new Promise(function (ok) {
      var pos = function (x) { return 'left:' + (x.at[0] + 0.5) / mapW() * 100 + '%;top:' + (x.at[1] + 0.5) / FM.h * 100 + '%'; };
      var o = el('<div class="ov mid"><div class="panel"><div style="font-size:19px;text-align:center;margin-bottom:10px">' + (t ? '<span class="sub">' + t + '</span><br>' : '') + 'どこへ移動する？</div><div class="wpl"><div class="stn"><canvas></canvas><span class="pin me" style="' + pos(e) + '">今ここ</span>' + l.map(function (x, i) { return '<button class="pin" data-i="' + (i + 1) + '" aria-label="' + x.name + 'へ" style="' + pos(x) + '">' + (i + 1) + '</button>'; }).join('') + '</div><div>' + l.map(function (x, i) { return '<button class="nm" data-i="' + (i + 1) + '"><b>' + (i + 1) + '</b>' + x.name + '</button>'; }).join('') + '<button data-i="0" class="go">やめる</button></div></div></div></div>');
      Walk.overview($('canvas', o), FM, FA0, homesOn().map(function (x) { return { img: homePic(x.id), x: x.p[0] + 0.5, y: x.p[1] + 1, size: 2.4 }; }));
      $$('[data-i]', o).forEach(function (b) { b.addEventListener('click', function () { Sound.unlock(); Sound.play('tap'); o.remove(); ok(+b.dataset.i); }); }); document.body.appendChild(o);
    });
  }
  // 地図の「ここ」（今いる所）と「次」（次に行く所）。石や名札より手前に出し、重なる名札は横か上下へずらす（12-27 本人「どこにいるかわからない」＝主人公の絵が名札の下にかくれていた）
  function koko(o, g) {
    var box = $('.mapi', o), W = box.clientWidth, H = box.clientHeight, up = 92, w = 32, q, n;
    $$('.mpm,.mpg', o).forEach(function (x) { x.remove(); }); $$('.mpw span', o).forEach(function (x) { x.style.transform = x.style.visibility = ''; });
    function at(p, y) { return [(Math.min(p[0], mapW() - 1.5) + 0.5) / mapW() * W, (p[1] + y) / FM.h * H]; }
    function put(e, p) { e.style.left = p[0] + 'px'; e.style.top = p[1] + 'px'; box.appendChild(e); }
    var a = at(s.pos[0] >= mapW() ? [31, 35] : s.pos, 0.6), e = el('<div class="mpm" aria-label="今ここ"><i><img class="' + (isGirl() ? 'gi' : 'he') + '" src="' + plainArt().idle + '" alt=""></i><b class="noruby">ここ</b><u></u></div>'); put(e, a);
    if (g) { q = at(g.at, 0); n = el('<div class="mpg" aria-label="次に行く所"><svg viewBox="0 0 40 34"><path d="M4 4h32L20 30z"/></svg></div>'); put(n, q); }
    if (T.still) box.classList.add('still');
    // 顔を出す所：ふつうは上。上のふちに近い時や、次の印と重なる時は、下か、少し横へ。とがった先は、いつも足もとを指す
    var v = $('.mapv', o), G = q && [q[0] - 18, q[1] - 38, q[0] + 18, q[1] + 6], B = null, dn = false, dx = 0;
    [0, 1].forEach(function (d) { [0, 16, -16, 30, -30].forEach(function (x) { var k = [a[0] + x - w, d ? a[1] + 12 : a[1] - up, a[0] + x + w, d ? a[1] + up : a[1] - 12], c = d * 10 + Math.abs(x) + (k[0] < 0 || k[2] > W ? 900 : 0) + (k[1] < 0 || k[3] > H ? 900 : 0) + (G && k[0] < G[2] && k[2] > G[0] && k[1] < G[3] && k[3] > G[1] ? 300 : 0); if (!B || c < B[4]) { B = k.concat(c); dn = !!d; dx = x; } }); });
    if (dn) e.classList.add('dn'); dx += Math.max(0, 2 - B[0]) + Math.min(0, W - 2 - B[2]); e.style.setProperty('--dx', dx + 'px'); v.scrollTop = (B[1] + B[3]) / 2 - v.clientHeight / 2;
    // 名札が印にかくれない・かくさないように、いちばん近い空いた所へ
    var hit = [[a[0] + dx - w, Math.min(a[1] - 8, B[1]) - 8, a[0] + dx + w, Math.max(a[1] + 8, B[3])]], bx = box.getBoundingClientRect(), move = []; if (G) hit.push(G);
    function cut(r) { return hit.some(function (k) { return r[0] < k[2] && r[2] > k[0] && r[1] < k[3] && r[3] > k[1]; }); }
    $$('.mpw span', o).forEach(function (t) { var c = t.getBoundingClientRect(), r = [c.left - bx.left, c.top - bx.top, c.right - bx.left, c.bottom - bx.top]; move.push([t, r, cut(r)]); });
    move.forEach(function (m) { if (!m[2]) hit.push(m[1]); });
    move.forEach(function (m) {
      if (!m[2]) return; var r = m[1], best = null;
      for (var y = -90; y <= 90; y += 6) for (var x = -96; x <= 96; x += 6) { var z = [r[0] + x, r[1] + y, r[2] + x, r[3] + y], l = Math.abs(x) + Math.abs(y); if (z[0] >= 0 && z[2] <= W && z[1] >= 0 && z[3] <= H && (!best || l < best[2]) && !cut(z)) best = [x, y, l, z]; }
      if (best) { m[0].style.transform = 'translate(' + best[0] + 'px,' + best[1] + 'px)'; hit.push(best[3]); } else m[0].style.visibility = 'hidden';   // 置く所が無い時は、名札だけ消す（石は残る）
    });
  }
  // ---- 飛ぶ前に聞く・飛んだ後にもどる ---- 小さい子が、地図の「町へ行く」や石をまちがえて押し、何度も町へ飛んでいた（12-27 本人）
  // s.back＝飛ぶ前の場所 { p: [x, y], r: その時の休む所 }。使うか、次に飛ぶまで残る。町の中から また町へ飛んだ時は、町へ来る前の場所のまま
  function leap(e) {
    var p = s.pos.slice(); if (!s.back || !FM.safe(p[0], p[1])) s.back = { p: p, r: s.rest || null };
    s.pos = [e.at[0], e.at[1] + 1]; s.rest = e.id;
  }
  async function sureFly(e, tw) {
    var nm = e === tw ? '町' : e.name, w = ask('<img class="fqi" src="' + (e === tw ? 'img/machi.webp' : propOf('warp').toDataURL()) + '" alt=""><br>' + nm + 'へ行く？', ['行く', 'やめる'], 'flyq'), b = $$('.flyq button[data-i]', document);
    b.forEach(function (x) { x.disabled = true; }); setTimeout(function () { b.forEach(function (x) { x.disabled = false; }); }, 600);   // 続けて2回押した時に、そのまま飛ばないように
    if (s.small || Yomi.auto) Yomi.say(nm + 'へ いく？'); var i = await w; Yomi.stop(); return i === 0;
  }
  // 「さっきの場所へもどる」は、出しっ放しにしない（本人 12-28）。歩ける時間で R.modoru.sec 秒たつか、飛んだ先で問題や戦いを始めたら消す。話・問題・ポーズの間は数えない
  function backOff(me) {
    if (!s.back) return; var iv = setInterval(function () {
      if (me !== scene || !s.back) return clearInterval(iv); if (document.hidden || T.paused || (inEv && inEv()) || document.querySelector('.ov,.talk')) return;
      s.back.t = (s.back.t || 0) + 1; if (s.back.t < R.modoru.sec) return; clearInterval(iv); delete s.back; save(); var b = $('#bkp'), k = $('.kan'); if (b) b.remove(); if (k) k.classList.remove('up');
    }, 1000);
  }
  async function goBack() {
    var b = s.back, me = scene; if (!b) return; delete s.back; Sound.play('charge'); if (!T.still) await iris(); if (me !== scene) { s.back = b; return; } if (FM.free(b.p[0], b.p[1], FM.solids(fieldState()))) s.pos = b.p.slice(); if (b.r) s.rest = b.r; Sound.play('dodge'); await save(); if (me === scene) field();
  }
  // この仕組みができる前に、まちがえて町へもどっていた小さい子へ：1回だけ、話の続きの手前へもどれるようにする（前の場所は残っていないので、次の相手の少し手前）
  function lostKid() {
    if (!s.small || s.back || s.seen.bk) return; s.seen.bk = 1; if (!FM.safe(s.pos[0], s.pos[1])) return;
    var g = FM.F.ev.filter(function (e) { return e.node != null && !isDone(e); }).sort(function (a, b) { return a.node - b.node || (a.i || 0) - (b.i || 0); })[0], w = g ? FM.path(s.pos, g.at, FM.solids(fieldState())) : [], q = w[w.length - 4]; if (q && !FM.safe(q[0], q[1])) s.back = { p: q.slice(), r: null };
  }
  function overview() {
    var gm = dgK === 'modoru' && (tk().on('dg') || C.tired(s) && Date.now() - dgAt < 12e4);   // 「町へもどって休もう」から来た時は、「町へ行く」を光らせる
    var tw = FM.F.ev.filter(function (e) { return e.id === 'w2'; })[0], hm = FM.F.ev.filter(function (e) { return e.kind === 'tochi'; })[0], far = tw && Math.abs(tw.at[0] - s.pos[0]) + Math.abs(tw.at[1] - s.pos[1]) > 3;   // 町へは、石をまだ見つけていなくても、いつでも帰れる（12-27 本人「街に戻りがない」）。先へ進む道は、道をふさぐ敵と建てる所で決まるので、話の順番は変わらない
    var o = el('<div class="ov mid"><div class="panel mp"><div class="mapv"><div class="mapi"><canvas></canvas></div></div><div class="mpb">' + (far ? '<button class="go" data-t><img src="img/machi.webp" alt="">町へ行く</button>' : '') + (hm ? '<button class="go" data-h><img src="img/tochi.webp" alt="">家に帰る</button>' : '') + '<button data-x>もどる</button></div></div></div>'), g = FM.goal(fieldState()), m = homesOn().map(function (x) { return { img: homePic(x.id), x: x.p[0] + 0.5, y: x.p[1] + 1, size: 2.4 }; });
    var W = [], fly = async function (e) { if (!await sureFly(e, tw) || !o.isConnected) return; o.remove(); var me = scene; Sound.play('charge'); if (!T.still) await iris(); if (me !== scene) return; leap(e); if (e === tw) dgAt = 0; /* 町へ着いたら、すぐ宿を教えられる */ Sound.play('dodge'); await save(); if (me === scene) field(); };
    FM.F.ev.forEach(function (e) { if (e.kind === 'warp') W.push(e); if (g === e && e.kind !== 'cave' || e.kind === 'chu') { var a = LOOK[e.kind](e, 0) || { img: propOf('spot'), pixel: true }; m.push({ img: a.img, x: e.at[0], y: e.at[1], size: a.pixel ? 2 : 3.6, goal: g === e }); } });
    Walk.overview($('canvas', o), FM, FA0, m); $('[data-x]', o).addEventListener('click', function () { Sound.play('tap'); o.remove(); }); if (far) $('[data-t]', o).addEventListener('click', function () { tk().off(); fly(tw); }); if (far && gm) setTimeout(function () { if (o.isConnected) tk().point('dg3', $('[data-t]', o)); }, 60); if (hm) $('[data-h]', o).addEventListener('click', function () { o.remove(); Sound.play('tap'); EV.tochi(hm, { iri: 1, mi: 1 }); });
    // 見つけたワープ石は、押すとすぐ飛べる。まだの石は影にして、歩いて見つけてもらう
    W.forEach(function (e) {
      var ok = s.warp[e.id] || e === tw, b = el('<button class="mpw' + (ok ? '' : ' no') + '" style="left:' + (e.at[0] + 0.5) / mapW() * 100 + '%;top:' + (e.at[1] + 0.5) / FM.h * 100 + '%"><span>' + (ok ? e.name : '？') + '</span></button>'), c = propOf(ok ? 'warp' : 'warpoff'), d = document.createElement('canvas');
      d.width = c.width; d.height = c.height; d.getContext('2d').drawImage(c, 0, 0); b.insertBefore(d, b.firstChild); $('.mapi', o).appendChild(b);
      b.addEventListener('click', function () { if (ok) return fly(e); Sound.play('tap'); toast('まだ行けない。歩いて見つけよう！'); });
    });
    // ダンジョンの入口。中ボスがいる間は「次」の印がそちらへ付くので、いつも名札を出し、頼まれている間は頼んだ人の顔も付ける
    FM.F.ev.forEach(function (e) {
      if (e.kind !== 'cave' || s.clear < e.from) return; var t = C.tale(s), on = t && t.phase === 'do' && t.ask.kind === 'cave', b = el('<button class="mpw mpc" style="left:' + (e.at[0] + 0.5) / mapW() * 100 + '%;top:' + (e.at[1] + 0.5) / FM.h * 100 + '%"><span>' + (on ? '<img src="' + ART.people[guest()].idle + '" alt="">' : '') + 'ダンジョン</span></button>'), c = propOf('cave'), d = document.createElement('canvas');
      d.width = c.width; d.height = c.height; d.getContext('2d').drawImage(c, 0, 0); b.insertBefore(d, b.firstChild); $('.mapi', o).appendChild(b);
      b.addEventListener('click', function () { Sound.play('tap'); toast('ダンジョンは、ここだよ。歩いて行こう！', 3500); if (Yomi.auto) Yomi.say('ダンジョンは、ここだよ。あるいて いこう！'); });
    });
    if (FM.F.town && s.clear > 3) { var mi = SMAP.icon(), q = el('<button class="mpw mpk" style="left:100%;top:' + 35.6 / FM.h * 100 + '%">' + (mi ? '<img src="' + mi + '" alt="">' : '') + '<span>家族の街</span></button>'); $('.mapi', o).appendChild(q); q.addEventListener('click', function () { Sound.play('tap'); toast('町の右の道を、ずっと行くと着くよ', 3500); if (Yomi.auto) Yomi.say('かぞくの まちは、まちの みぎの みちを、ずっと いくと つくよ。'); }); }   // 家族の街の入口（街そのものは、地図の右の外）
    document.body.appendChild(o); var v = $('.mapv', o); v.scrollTop = v.scrollHeight * s.pos[1] / FM.h - v.clientHeight / 2; koko(o, g);
    if (window.ResizeObserver) { var z0 = '', ro = new ResizeObserver(function () { if (!o.isConnected) return ro.disconnect(); var z = v.clientWidth + 'x' + v.clientHeight + $$('.mpw span', o).map(function (x) { return x.offsetWidth + '.' + x.offsetHeight; }); if (z !== z0) { z0 = z; koko(o, g); } }); ro.observe(v); $$('.mpw span', o).forEach(function (x) { ro.observe(x); }); }   // ふりがなやボタンの絵が後から付いたり、向きを変えたりして大きさが変わったら、置き直す
  }
  async function done(n) {
    C.clearNode(s, n); log('clear', n); await save(); await field();
  }
  // 戦いの中に出す、宿題の1問。戦いの画面に大きく出せる短い問題だけ（長い問題は「今日の問題」で出す）。無ければ null
  // long＝宿題がある間の戦い。長い問題も、先頭から順に出す
  // long＝長い文も出せる画面。skip＝さっき出したばかりで、続けて出さない問題の番号
  // 短い箱（レースなど）に入る問題か。読みが答えになる字の印《》は、レースの箱では出せない
  function packFit(x) { return !!Quiz.formK(x) && !/《》/.test(x.q + x.c.join('')) && QuizKyouka.plain(x.q).length <= 26 && x.c.every(function (c) { return QuizKyouka.plain(c).length <= 9; }); }
  function skHead(q) { var c = C.gk.count(s, q.p.id); return q.re ? '前の宿題の にた問題' : '宿題の にた問題 ' + c.at + '／' + c.n; }   // 学校の宿題（gakkou.js）
  function packAsk(long, skip) {
    for (var l = C.karui(s, C.owNow(s, today()), today()), i = 0, x; i < l.length; i++) { x = C.gk.of(s, l[i].p.id) ? Pack.make(l[i].p, l[i].i, Math.random) : dasuX(l[i]); if (x && !(skip && skip.indexOf(x.k) >= 0) && (long || packFit(x))) return { b: 'pk', id: l[i].p.id, x: x, h: s.ow.at === C.owKey(l[i]) ? '後回しにした問題' : s.ow.rt.indexOf(C.owKey(l[i])) >= 0 ? 'もう一度、この問題！' : C.gk.of(s, l[i].p.id) ? skHead(l[i]) : l[i].re ? '前にまちがえた問題' : '' }; }
    return null;
  }
  // 今日 出せる紙の問題が、もう1つも無い（どれも2回解いて、類題も作れない）。遊びは 紙の時間と同じ「問題なし」で進め、止めない。今日の分は そこで終わり、次の紙の区切りへ
  function kara() { return !!s && !!s.friend && C.kamiNai(s, today()); }
  // 並び（C.owNow・C.kamiMore）の1つから、実際に出す問題を作る。今日2回解いた物は、数を変えた類題だけ。作れなければ null
  function dasuX(q, karu) { var x = q.like && (karu ? Pack.like(q.p, q.i, Math.random) : likeL(q)); return x || (C.kamiSu(s, q.p, q.i, today()) ? !q.like && Pack.like(q.p, q.i, Math.random) || null : Pack.make(q.p, q.i, Math.random)); }
  // 数を変えた問題。時間のかかった問題の次（C.karui）は、いくつか作って いちばん軽い数にする
  function likeL(q) { var x = Pack.like(q.p, q.i, Math.random), n, y; if (x && s.omo && s.omo.d === today()) for (n = 0; n < 12; n++) { y = Pack.like(q.p, q.i, Math.random); if (y && Karuku.omosa(y.q, y.a) < Karuku.omosa(x.q, x.a)) x = y; } return x; }
  // 小学生に出す、次の紙の問題。宿題の残り→まちがえた問題→類題。紙が無い子・小さい子は null（ゲームが用意した問題のまま）
  function kamiAny(long, skip) {
    if (!s || !C.kamiOn(s)) return null; var z = packAsk(long, skip), l, i, x, q; if (z) return z;
    for (l = C.karui(s, C.kamiMore(s, today(), Math.random), today()), i = 0; i < l.length; i++) { q = l[i]; x = dasuX(q); if (x && !(skip && skip.indexOf(x.k) >= 0) && (long || packFit(x))) return { b: 'pk', id: q.p.id, x: x, h: !q.like ? '前にまちがえた問題' : x.like ? '数字を変えた問題' : '紙の問題を もう一度' }; }
    return null;   // 短い箱に入る物が無い時も、2回をこえて出さない
  }
  // 飛ぶ遊び（グライダー）の合間の1問：1人で解ける短い問題だけ。前に自分で解けた物と、宿題の残りの軽い物を、かわりばんこに（はじめの1問と、「もどる」で抜けた後は、前に解けた物から）。抜けた問題は その日は持って来ない・抜けるほど軽くする（本人 12-30「もどります」）。3けた×2けたのような重い筆算や、まちがえたままの問題は出さない（本人 12-30。飛ぶ遊びの途中で 543×58 が出ていた）
  var AIZ = null;   // 箱が来る時に見つけてあった1問。開ける時に ほかが見つからなければ これを出す
  function kamiKaru() {
    if (!s || !C.kamiOn(s)) return null; var A = aiN(), K = Math.max(1.5, R.karumi.max - A.n * 1.5), last = s.kq && s.kq.last;
    function st(p, i) { return (s.pack.st[p.id] || {})[i]; }
    function ok(x, S) { var q = x && QuizKyouka.plain(x.q), w; if (!x || S && S.w && S.r < 1 || q.length > 40 || /[×÷]\s*[0-9０-９]{2}/.test(q) || A.k.indexOf(x.k) >= 0 || raceMiss({ sub: 'pk', k: x.k }) || C.gk.ok && !C.gk.ok(s, x)) return false; w = Karuku.omosa(x.q, x.a); if (w != null && w > K) return false; if (w != null && /[＋−×÷]/.test(q)) return true; if (!S || !(S.r > 0)) return false; if (w != null) return true;   // 計算の形でない物は、前に自分で解けた物だけ
      var n = (q.normalize('NFKC').match(/\d+(\.\d+)?/g) || []); return !A.n && n.filter(function (v) { return +v > 9; }).length < 3 && !/\d\.\d/.test(n.join(' ')) && !(n.some(function (v) { return +v > 99; }) && n.filter(function (v) { return +v > 9; }).length > 1) && !n.some(function (v, i) { return +v > 9 && n.some(function (z, j) { return j > i && +z > 9 && +v * +z === +String(x.a).normalize('NFKC').replace(/[^\d.]/g, ''); }); }) && !/\d{3}\s*÷/.test(q.normalize('NFKC')); }
    function hiku(l, h) { for (var i = 0, q, x; i < l.length; i++) { q = l[i]; x = dasuX(q, true); if (ok(x, st(q.p, q.i)) && x.k !== last) return { b: 'pk', id: q.p.id, x: x, h: h(q, x) }; } return null; }
    function shuku() { return hiku(C.owNow(s, today()), function (q) { return C.gk.of(s, q.p.id) ? skHead(q) : ''; }) || hiku(C.kamiMore(s, today(), Math.random), function (q, x) { return x.like ? '数字を変えた問題' : '紙の問題を もう一度'; }); }
    var l = []; C.packOf(s).forEach(function (p) { if (!C.gk.of(s, p.id)) p.q.forEach(function (x, i) { var S = st(p, i); if (x && S && S.r > 0) l.push({ p: p, i: i, v: Math.random() }); }); }); l.sort(function (a, b) { return a.v - b.v; });
    function mae() { return hiku(l, function (q, x) { return x.like ? '数字を変えた問題' : '紙の問題を もう一度'; }); }
    function dasu() { return A.n || !(A.c % 2) ? mae() || shuku() : shuku() || mae(); }
    var r = dasu(); if (!r && last) { last = ''; r = dasu(); } return r;   // 直前と同じ物は、ほかに 1つも無い時だけ
  }
  // きょうの合間の1問。c＝答えた数、n＝続けて「もどる」で抜けた数、k＝抜けた問題
  function aiN() { var a = s.aiN; return a && a.d === today() ? a : s.aiN = { d: today(), c: 0, n: 0, k: [] }; }
  // 選ぶ札の場所 ans に「わかった！」だけを出す（計算メモを開くなどで札の場所が変わったら、いっしょに動く。画面から外れていても、時間が来れば open() は必ず呼ぶ）。押すか cap 秒たつと open()。札は open() の後に、その場でめくれて出る。十字キーなどで、かくれた札が押された時も「わかった！」と同じ
  function waku(ans, cap, open) {
    var b = el('<button type="button" class="wkr novb"><i>💡</i>わかった！</button>'), end = false, ro = null, fit = function () { if (!b.isConnected) return; var h = Math.max(56, Math.min(92, ans.offsetHeight)), w = Math.min(340, ans.offsetWidth * 0.86); b.style.cssText = 'left:' + (ans.offsetLeft + (ans.offsetWidth - w) / 2) + 'px;top:' + (ans.offsetTop + Math.max(0, (ans.offsetHeight - h) / 2)) + 'px;width:' + w + 'px;height:' + h + 'px'; }, off = function (e) { e.stopPropagation(); e.preventDefault(); go(); };
    function go() { if (end) return; end = true; b.remove(); window.removeEventListener('resize', fit); if (ro) ro.disconnect(); ans.removeEventListener('click', off, true); if (ans.isConnected) { Sound.play('tap'); [].forEach.call(ans.querySelectorAll('button'), function (x, i) { T.anim(x, [{ transform: 'rotateX(90deg)' }, { transform: 'none' }], 160 + i * 60); }); } open(); }
    ans.after(b); b.addEventListener('click', off); fit(); requestAnimationFrame(fit); window.addEventListener('resize', fit); if (window.ResizeObserver) { ro = new ResizeObserver(fit); ro.observe(ans); [].forEach.call(ans.parentNode.children, function (x) { if (x !== b) ro.observe(x); }); } ans.addEventListener('click', off, true);   // 札の大きさは「何枚目か」の決まり（nth-child）で決まるので、札の並びの中には入れない
    T.wait(cap * 1000).then(go); return go;
  }
  // 冒険の fuse と同じ決まり（C.readWait・C.readLog）。レース・ミニゲームの opt.yomu に渡す。again＝やり直しの何回目か（2・3 は、もう一度読んでもらうので、別の問題として数える）
  function yomuKit() {
    if (s.small) return null; var text = function (q) { return QuizKyouka.plain(q.q); }, kaki = function (q) { return Yomi.guard(text(q), (q.c || []).map(QuizKyouka.plain)).mute; }, len = function (q) { return text(q).length; }, key = function (q, n) { return (q.sub || 'ma') + '|' + (q.k || q.q) + (n > 1 ? '|' + n : ''); }; return {
      wait: function (q, n) { return n > 1 || q.cf || kaki(q) ? null : C.readWait(s, key(q, n), text(q), today()); }, pace: function (q) { return C.readPace(s, len(q)); }, look: function (q) { return C.thinkMode(s) === 'off' || !!q.cf || kaki(q) || C.readLook(text(q)); }, waku: waku,
      log: function (q, right, sec, n) { C.readLog(s, key(q, n), len(q), right, sec, today()); save(); },
      say: function (q, box) { return !s.opt.sound || !Yomi.ok() ? null : Yomi.say([{ t: Yomi.guard(q.q, q.c).q, el: box }]); },
      form: function (q) { return !q.cf && C.ansMode(s) !== 'pick' && (q.sub === 'pk' || C.readType(s, today())) ? Quiz.formK(q) : null; }, typed: Quiz.typed, same: Quiz.same };
  }
  // 途中で もどった時の続き（tochu.js）。残した問題 q が、まだ解く物なら それを、解き終わっていれば 次の問題を返す。ow＝宿題の残りから出した問題
  function owHas(x) { return C.owNow(s, today()).some(function (w) { return x.k === w.p.id + ':' + w.i; }); }
  // この問題 x は、今日もう2回解いた元の形か（数を変えた物・学校の宿題の にた問題は ちがう）。まちがえて とじた続き（s.pend）は、同じ1回のうち
  function suX(x) { var a = String(x && x.k).split(':'), p = x && !x.like && !C.gk.of(s, a[0]) && Pack.all().filter(function (y) { return y.id === a[0]; })[0]; return !!p && !pendOf(x) && C.kamiSu(s, p, +a[1], today()); }
  function tochuQ(v) { var q = v && v.q; return q && Pack.all().some(function (p) { return p.id === q.id; }) && (!q.ow || owHas(q.x)) && (!C.gk.ok || C.gk.ok(s, q.x)) && !suX(q.x) ? q : null; }
  // 紙の問題 z を、途中を残しながら出す時の形：k＝残す名前、n＝そこまでに解けた数。まちがえた後に もどっても、「1回目で正解」にはしない
  function tochuBox(k, n, z, w, S) { var v = Object.assign({}, S, { n: n, q: { b: 'pk', id: z.id, x: z.x, h: z.h, ow: z.ow != null ? z.ow : owHas(z.x) }, w: w ? 1 : 0 }); Tochu.put(k, v); return { wr: v.w, miss: function () { v.w = 1; Tochu.put(k, v); }, next: function (z2) { return tochuBox(k, n, z2, 0, S); } }; }
  // ミニゲームの途中（mini.js の X.noko）を、遊びごとに その日だけ残す
  function noko(k) { function all() { return Tochu.get(k) || {}; } return { get: function (id) { return all()[id] || null; }, put: function (id, f) { var a = all(); a[id] = f; Tochu.put(k, a); }, del: function (id) { var a = all(); if (!a[id]) return; delete a[id]; Tochu.put(k, a); } }; }
  // 遊びの途中で、紙の問題を1問だけ、画面の上に重ねて出す部品（ミニゲーム・自分の家が使う）。記録・太陽神の数・読み上げ・メモは、ふだんの問題と同じ。返す物 { ok: 1回目で合ったか }、紙が無い子は null
  // 同じ問題で「もどる」が続いた時の助け：2回もどった後の3回目からは、絵の ヒントを 開いて出す（分からなくて閉じている事が多い。12-30 の小2の記録）。待ち時間は短くしない・3回目も「もどる」で閉じられる
  //   数は、途中の問題と いっしょに残す（m＝もどった回数、mk＝その問題の番号）。答えたら Tochu.del で消える
  function modoN(v) { return v && v.q && v.q.x && v.mk === v.q.x.k && v.m || 0; }
  function modoAdd(nm) { var v = Tochu.get(nm), k; if (!v || !v.q || !v.q.x) return; k = v.q.x.k; v.m = modoN(v) + 1; v.mk = k; Tochu.put(nm, v); }
  async function kamiPop(a) {   // a.stop＝「もどる」を付ける。もどったら { quit: true }（問題は tochu.js が残し、次に同じ問題から）。紙ができて遊べる時間の間は出さない（hm）
    if (himaA() && !(a && (a.mz || a.ie))) return { ok: true, hm: true };   // a.ie＝自分の家の注文（お礼に部品がもらえる）。   // a.mz＝自分で追いかけて つかまえた宝箱。紙の時間でも、自分で解いて開ける
    var me = scene, st = a && a.stop, nm = a && a.karu ? 'aida' : 'kami', v = st && Tochu.get(nm), z = v && tochuQ(v) || (a && a.karu ? kamiKaru() || AIZ : kamiAny(true)), o, r, q; if (a && a.karu && z && raceMiss({ sub: 'pk', k: z.x.k })) { Tochu.del(nm); v = null; z = kamiKaru() || AIZ; if (z && raceMiss({ sub: 'pk', k: z.x.k })) z = null; } if (!z) return null; o = el('<div class="ov mid qd"><div class="panel">' + (a && a.hako ? hakoTop(a.img) : '<div class="lk"><span>紙の問題</span></div>') + '<div class="cmd"></div></div></div>'); document.body.appendChild(o);
    q = { sub: 'pk', step: z.id, x: z.x, quit: !!st, head: z.h || '考えてみよう', done: function (r) { var e = C.subDone(s, r, today()); save(); return { exp: e, say: r.right ? '正解！' : 'できた！', ms: 600 }; } }; if (a && a.mz) q.mz = a.mz; if (st) { var mo = v && z === v.q ? modoN(v) : 0; q.tc = tochuBox(nm, 0, z, v && z === v.q && v.w, mo ? { m: mo, mk: z.x.k } : null); q.tasuke = mo >= R.aida.tasuke && z.x.k; Tochu.mamoru(o, '[data-z]'); }
    r = await quizBox($('.cmd', o), q); o.remove(); if (st && (r || q.mz && q.mz.lose === 1)) Tochu.del(nm); else if (st && me === scene) modoAdd(nm); if (!r && st && me === scene && !(a && a.mz) && window.Mezura) { Mezura.saketa(s, 'modoru', today()); save(); } return me !== scene ? null : r ? { ok: !!r.right } : st ? { quit: true } : null;
  }
  // 小さい子の、遊びの途中の1問（mini.js の X.toi）。字を読む問いの代わりに、絵と声の問題を重ねて出す。返す物 { ok }、やめたら { quit: true }
  async function toiPop() {
    var me = scene, o = el('<div class="ov mid qd"><div class="panel"><div class="cmd"></div></div></div>'), r; document.body.appendChild(o);
    try { r = await smallBox($('.cmd', o), { quit: true, done: function (r) { var e = C.quizDone(s, null, 0, r, true, today()); save(); return { exp: e, say: r.right ? 'せいかい！' : 'できた！', ms: 600 }; } }); } finally { o.remove(); } return me !== scene ? null : r ? { ok: !!r.right } : { quit: true };
  }
  // 自分の家の材料集めと 外の戦い（B＝その相手の記録）（本人 12-28「材料収集の時は問題を解かせてください」）。1問だけ重ねて出す。小学生は紙、5・6さい はゲームの問題（大人の記録と「紙なし」の設定も）。返す物 { ok: 1回目で合ったか }、やめたら null、紙が1枚も無い小学生は { photo: true }
  var signQuestion = false;
  async function zaiPop(B) {
    if (!B || !B.machi) return zaiQuestion(B);
    signQuestion = true;
    try { return await zaiQuestion(B); } finally { signQuestion = false; }
  }
  async function zaiQuestion(B) {
    var me = scene, z, o, cmd, q, r, k, done1 = [], m; await soak(); if (me !== scene) return null; if (B && B.atsu) B = null;   // 紙の時間でも 問題と引きかえ。紙で合った分は、1回目の正解として ブロックが もう ふえている（C.solved）
    // 今日もう数えた問題は後に回す（解いても ふえないため）。それしか無い時は出す
    var v = Tochu.get('zai'), old = !s.small && tochuQ(v); if (!old) for (z = kamiAny(true), m = 0; z && m < 12 && C.taneHas(s, 'pk|' + z.x.k, today()) && z.h !== '数字を変えた問題'; m++) { done1.push(z.x.k); k = kamiAny(true, done1); if (!k) break; z = k; }
    if (old) z = old; if (!z && !s.small && !s.oya && !s.opt.nokami) return { photo: true };
    k = z && z.x.k.split(':'); m = k && ((s.pack.st[k[0]] || {})[k[1]] || {}).m === today() && z.h !== '数字を変えた問題';   // m＝今日まちがえた問題。答えを見てすぐの やり直しでは ふやさない
    o = el('<div class="ov mid qd"><div class="panel"><div class="cmd"></div></div></div>'); cmd = $('.cmd', o); document.body.appendChild(o);
    q = { quit: true, head: z && z.h || (B && B.machi ? '町の 問題' : B && B.teki ? 'モンスターに こうげき！' : B ? '問題を 解こう' : '材料を 集めよう'), done: function (r) { if (m) r.same = true; if (B) { if (!r.quit) B.n = (B.n || 0) + 1; } var before = s.machiOk, e = r.sub ? C.subDone(s, r, today()) : C.quizDone(s, null, 0, r, true, today()); if (B && B.machi && s.machiOk !== before) B.credit(); else save(); return { exp: e, say: r.right ? '正解！' : 'できた！', ms: 600 }; } }; if (z) { q.sub = 'pk'; q.step = z.id; q.x = z.x; q.tc = tochuBox('zai', 0, z, old && v.w); Tochu.mamoru(o, '[data-z]'); } else if (!s.small) q.step = C.askStep(s, null, today());
    try { r = await (s.small && !C.adv(s) ? smallBox(cmd, q) : quizBox(cmd, q)); } finally { o.remove(); } if (r) Tochu.del('zai'); return me === scene && r ? { ok: !!r.right } : null;
  }
  // 旅先（栃木・タイ）の材料の1問：地図・名物・国旗・方角（tochi/chiri.js。本人 2026-12-29「少しずつまとめる」）。どの子も同じ流れで、小さい子は 声と絵だけの形。返す物は zaiPop と同じ
  async function chiriPop(B, land) {
    var me = scene, r = await TochiChiri.ask({ land: land, d: s.chiri = s.chiri || {}, day: today(), small: !!s.small, voice: Yomi.ok() && (s.small || Yomi.auto), F: KY, say: function (t) { Yomi.say(t); }, snd: function (k) { Sound.unlock(); Sound.play(k); } }); if (!r || me !== scene) return null;
    askedAt = T.active; B.n = (B.n || 0) + 1; C.chiriDone(s, r, today()); save(); return { ok: r.right };
  }
  // ---- 宿題が残っている間の、レース・ゲームセンター（本人 12-28）---- 全部終わるまで止めるのではなく、遊ぶ前に少しずつ解く
  // レースは、元からある走る前の4問が紙の問題（EV.race の quiz）。ゲームセンターは、遊ぶ前に R.owari.mae 問
  // 読めた紙があれば、先に宿題へ足す
  // おわびの「もう1回」（本人 2026-12-30「1回だけは2回できるように、それがわかるように」）。at＝その時の記録（s.log の時こく）を持っている子にだけ、1回だけ渡す。名前や端末の番号は書かない。今日コインがもらえるレースの回数も1回もどす
  var OKW = { id: 'r1230', at: 1798586448783 }, okwT = 0;
  async function okwTell() {
    if (!s || !s.friend || s.oya) return; if ((!s.okw || s.okw.id !== OKW.id) && s.log.some(function (e) { return e.t === OKW.at; })) { s.okw = { id: OKW.id, n: 1, t: 0 }; if (s.race && s.race.d === today() && s.race.n > 0) s.race.n--; save(); }
    if (!s.okw || !(s.okw.n > 0) || s.okw.say || document.hidden || spot() !== 'f' || !restful() || !walk.idle()) { okwT = 0; return; } if (++okwT < 2) return;
    s.okw.say = 1; save(); var me = scene; if (s.opt.sound && Yomi.ok()) Yomi.say('レースが カクカクして、ごめんね。レースを もう1回 できるよ。おまけの 1回は、問題なしで 走れるよ');
    var i = await ask('<img src="race/m/form_rocket.webp" alt="" style="height:min(150px,24vh);display:block;margin:0 auto 6px">レースを もう1回 できるよ！<div class="sub">カクカクして、ごめんね。<br>おまけの1回は、問題なしで走れるよ。</div>', ['レースへ', '後で'], 'okwp'); if (me !== scene) return; if (window.Yomi) Yomi.stop();
    if (!i) { var e = FM.F.ev.filter(function (x) { return x.kind === 'race'; })[0]; if (e) { keepPos(); EV.race(e, null, function () { field(); }); } }
  }
  async function maeKami() { var me = scene; await soak(); return me === scene; }
  // 問題を解くことが、遊ぶ代金（本人 12-28）。1問で「遊びメダル」が1枚、そろったら始まる。お店のコインとは別で、数は残さない（先にためて、後で遊んでばかりにしない）。any＝ゲームセンターの1回ごと（mini.js の opt.pay。宿題が終わった後も払う）
  // 遊んでよければ true。「やめる」なら false。紙を読んでいる間は、まちがえた問題など kamiAny の順
  // 遊ぶ前の合格（本人 2026-12-28 17:49「適当に答えても当たる。2問以上正解しないと進ませない。足りなければ残りをやり直し」）：1回目で合った数が owari.pass より少なければ、外れた問題だけを、解き方を見せてからもう一度
  // 途中の形 S＝{ n: この回で終わった数, r: 1回目で合った数, mk: メダル4つの印（1＝合った・2＝外れた）, ng: 外れた問題, rd: やり直しの回, l: やり直す問題 }。もどっても続きから（tochu.js）
  // owari.redo 回やり直しても足りない時は、最後にやさしい問題を出して、それで通す（いつまでも遊べない子を作らない）
  function maeRedo(w, easy, part) {                     // もう一度出す問題：計算は同じ形で数字を変える。ほかは、選ぶ物の並びを変える（正解の場所は必ず動く）
    var i = +String(w.x.k).split(':')[1], p = Pack.all().filter(function (v) { return v.id === w.id; })[0], x = easy ? Pack.easy(w.x, Math.random, p) : part && Pack.part(w.x, p, Math.random) || p && Pack.like(p, i, Math.random), c, k; if (x) return { b: 'pk', id: w.id, x: x, h: easy ? 'やさしい問題' : x.bu ? BUH : '数字を変えた問題', ow: false };   // part＝やり直しの最後の回：66×17 なら 66×7
    if (!w.x.like && suX(w.x)) return kamiAny(true, [w.x.k]);   // 数を変えられない問題は、2回で終わり。代わりに ほかの問題。それも無ければ null（やり直しは そこまで）
    x = JSON.parse(JSON.stringify(w.x)); c = x.c.slice(); if (easy && c.length > 2) { k = c.filter(function (v) { return v !== x.a; }); c = [x.a, k[Math.floor(Math.random() * k.length)]]; } for (i = 0; i < 20; i++) { k = Quiz.shuffle(c, Math.random); if (k.indexOf(x.a) !== w.x.c.indexOf(x.a)) break; } x.c = k; return { b: 'pk', id: w.id, x: x, h: 'もう一度', ow: false };
  }
  function kazukae(cmd, a, b) { return window.Kazukae ? Kazukae.play(cmd, a, b, { T: T, KY: KY, snd: function () { Sound.play('tap'); } }) : null; }   // 考え方の後、前の数が次の問題の数へ入れかわる所（kazukae.js）
  function maeHow(cmd, w) {                       // やり直しの前に、外れた問題の解き方を見せる（レースも同じ）。学校の宿題で、後から読めた紙と重なる物は見せずに進む（gakkou.js）
    if (C.gk.ok) { w.x = C.gk.sui(s, w.x); if (!C.gk.ok(s, w.x)) return Promise.resolve(true); }
    return new Promise(function (ok) { cmd.innerHTML = '<div class="hd"><span class="grow">さっきの問題の 考え方</span><button data-z class="zbk">' + BKI + '</button></div><div class="qs col"><div class="qz">' + KY(w.x.q) + '</div>' + miseru(w.x) + '<div>答えは <b>' + KY(w.x.a) + '</b></div></div><div class="row c"><button class="go" data-n>解いてみる</button></div>'; on('[data-n]', function () { Sound.play('tap'); ok(true); }, cmd); on('[data-z]', function () { ok(false); }, cmd); });
  }
  // 小さい子の、遊ぶ前の問題（きょうだいと同じ流れにする。本人 2026-12-29「ゲームの内容は同じ」）：絵と声の問題を同じ数だけ。1回目で合った数が足りなければ、外れた分をもう一度（別の問題）。redo 回やっても足りない時は、それで通す
  async function maeS() {
    var me = scene, O = R.owari, v = Tochu.get('maes'), S = v && v.mk ? v : { r: 0, mk: Array(O.mae).fill(0), rd: 0 }, need = Math.min(O.pass, O.mae), o = el('<div class="ov mid qd"><div class="panel"><div class="lk mdlr"></div><div class="cmd"></div></div></div>'), i, r;
    document.body.appendChild(o); Tochu.mamoru(o, '[data-z]'); $$('.toast').forEach(function (x) { x.hidden = true; });
    var row = function () { $('.lk', o).innerHTML = '<span class="noruby">' + 'もんだいを ' + S.mk.length + 'つ とこう！</span>' + S.mk.map(function (m) { return '<i class="' + ['', 'on', 'ng'][m] + '"></i>'; }).join(''); };
    row(); if (Yomi.ok()) { Yomi.say('もんだいを ' + S.mk.filter(function (m) { return !m; }).length + 'つ とこう！'); await T.wait(2200); if (me !== scene) { o.remove(); return false; } }   // 声が、問題の声に消されないように待つ
    for (;;) {
      i = S.mk.indexOf(0); if (i < 0) { if (S.r >= need || S.rd >= O.redo) break; S.rd++; S.mk = S.mk.map(function (m) { return m === 2 ? 0 : m; }); continue; }
      row(); r = await quizBox($('.cmd', o), { quit: true, done: function (r) { var e = C.quizDone(s, null, 0, r, true, today()); S.mk[i] = r.right ? 1 : 2; if (r.right) S.r++; Tochu.put('maes', S); save(); row(); if (r.right) T.anim($$('.lk i', o)[i], [{ transform: 'translateY(-26px) scale(1.6)' }, { transform: 'none' }], 450); return { exp: e, say: r.right ? 'メダル ゲット！' : 'できた！', ms: 800 }; } });
      if (me !== scene || !r) { o.remove(); return false; }
    }
    $('.cmd', o).innerHTML = '<div class="wz st a noruby"><b>スタート！</b></div>'; Yomi.say('スタート！'); Tochu.del('maes'); Sound.play('win'); await T.wait(1000); o.remove(); return me === scene;
  }
  // 3Dの歩く遊びの途中で、間があいた時の1問（js/aida.js）。小学生は紙、5・6さい はゲームの問題
  function hakoTop(img) { return '<div class="hk-k"><i><img src="' + (img || HAKO) + '" alt=""><u>？</u></i><b>' + KY('問題《もんだい》の 答《こた》えが、かぎだよ！') + '</b></div>'; }
  async function aidaPop(hako, karu, mz, img) {   // karu＝飛ぶ遊び（グライダー）だけ：軽い1問（kamiKaru）。ほかは 今までどおり
    if (!s.small && !karu) return kamiPop({ stop: 'もどる', hako: hako, mz: mz, img: img });
    if (!s.small) { var a0 = T.active; return kamiPop({ stop: 'もどる', hako: hako, karu: true }).then(function (r) { if (!r) return r; var A = aiN(), v = Tochu.get('aida'), k = v && v.q && v.q.x.k; if (r.quit) { A.n++; if (k) A.k.push(k); Tochu.del('aida'); log('nige', k || '', Math.round(T.active - a0)); } else { A.c++; A.n = 0; } save(); return r; }); }   // nige＝問題が出てから「もどる」までの秒（見ないで抜けたか）
    var me = scene, o = el('<div class="ov mid qd"><div class="panel">' + (hako ? hakoTop(img) : '') + '<div class="cmd"></div></div></div>'), r; document.body.appendChild(o); Tochu.mamoru(o, '[data-z]');
    try { r = await quizBox($('.cmd', o), { quit: true, done: function (r) { var e = C.quizDone(s, null, 0, r, true, today()); save(); return { exp: e, say: r.right ? '正解！' : 'できた！', ms: 600 }; } }); } finally { o.remove(); }
    if (!r && !mz && me === scene && window.Mezura) { Mezura.saketa(s, 'modoru', today()); save(); }
    return me !== scene ? null : r ? { ok: !!r.right } : { quit: true };
  }
  var HAKO = 'img/hako/ue.webp';
  // ---- めずらしい宝箱（js/mezura.js、本人 2026-12-30）---- 捕まえた後：開けるか「またね」かは、子が決める。開けるなら1問（まちがえたら ヒント、また まちがえたら 答えを見て、数を変えた2問目。合えば開く。o.mz）
  // 自分で追いかけて つかまえた宝箱：自分で問題を解くと開く。紙の時間でも同じで、太陽神は手伝わない（本人 2026-12-31「自分から追いかけて、自分で問題を解く。取らないなら取らないで OK」）
  async function mezuToi(kind) {
    var me = scene, small = !!s.small, img = 'img/mezura/ue_' + kind + '.webp', na = { kin: '金《きん》の', gin: '銀《ぎん》の', dou: '銅《どう》の' }[kind], L = small ? [Mezura.na(kind) + ' たからばこを、つかまえた！', 'もんだいを とくと、あくよ。'] : [na + ' 宝箱《たからばこ》を、つかまえた！', '問題《もんだい》を 1問《もん》 解《と》くと、開《あ》くよ。'], sub = small ? 'なかみは、あけるまで ひみつ' : '中身《なかみ》は、開《あ》けるまで ひみつ。ふつうの 宝箱《たからばこ》より 多《おお》いよ。';
    if (!await tomaruMade(me)) return null; if (Yomi.ok() && (small || Yomi.auto)) Yomi.say(L.join(' '));
    var i = await ask('<img src="' + img + '" alt="">' + KY(L[0]) + '<br>' + KY(L[1]) + '<div class="sub">' + KY(sub) + '</div>', ['あける', 'またね'], 'mzp'); if (window.Yomi) Yomi.stop(); if (me !== scene) return null; if (i) return { quit: true, sugu: true };
    var mz = { m: 0 }, r = await aidaPop(true, 0, mz, img); if (me !== scene || !r) return null; return r.quit ? { quit: true, fast: mz.lose === 2 } : { ok: true, half: !!mz.q2 };
  }
  // 答えを見せる時の式（分かる時だけ）。「4こが 3つ分　4 × 3 ＝ 12」
  function mezuShiki(x, kz) { var m = String(x.q).match(/^\s*(\d+)\s*([＋−×÷])\s*(\d+)\s*(?:は？|＝\s*[□？])$/); var b = function (h) { return '<span class="mzs">' + h + '</span>'; }; return kz && kz.kiku === 'zenbu' ? b(KY(kz.hitotsu + (kz.tani || 'こ') + 'が ' + kz.ikutsu + 'つ分《ぶん》')) + b(kz.hitotsu + ' × ' + kz.ikutsu + ' ＝ ' + kz.hitotsu * kz.ikutsu) : m && !(x.see && x.see.t === 'how' && x.see.lines.join('').indexOf(m[1] + ' ' + m[2]) >= 0) ? b(m[1] + ' ' + m[2] + ' ' + m[3] + ' ＝ ' + KY(x.a)) : ''; }
  // 2問目：同じ計算の 数を変えた物。作れない問題（文章題・漢字など）は、同じ紙の中の 答え方が同じで近い問題 → ほかの紙の問題。{ id, x } か null
  function mezu2(x) {
    var a = String(x.k).split(':'), p = Pack.all().filter(function (q) { return q.id === a[0]; })[0], i, y, l = [], kt = function (z) { var k = Quiz.kaku(z); return (window.Kakezu && Kakezu.of(z) ? 'e' : '') + (k ? k.t : Quiz.formK(z) ? 'n' : 'c'); }, t = kt(x), G = C.gk, yoi = function (z) { return z && z.q !== x.q && z.a !== x.a && (!G.ok || G.ok(s, z)); };
    if (p) {
      for (i = 0; i < 12; i++) { y = Pack.like(p, +a[1], Math.random); if (!y) break; if (yoi(y)) return { id: p.id, x: y }; }
      p.q.forEach(function (q, j) { if (q && j !== +a[1] && (C.gk.of(s, p.id) || !C.kamiSu(s, p, j, today()))) l.push(j); }); l.sort(function (b, c) { return Math.abs(b - a[1]) - Math.abs(c - a[1]); });
      for (i = 0; i < l.length; i++) { y = Pack.make(p, l[i], Math.random); if (yoi(y) && kt(y) === t) return { id: p.id, x: y }; }
    }
    y = kamiAny(true, [x.k]); return y && yoi(y.x) ? { id: y.id, x: y.x } : null;
  }
  function mezuCan() { return !!window.Mezura && !!R.mezura && !!s && !!s.friend && !s.oya && !AU && !Yoru.late() && !(window.Tsurai && (Tsurai.soft(s, today()) || Tsurai.hot(s, Date.now()))) && !(Array.isArray(s.kimo) && s.kimo.slice(-3).some(function (e) { return e && e.w && Date.now() - e.t < 600000; })) && (!!s.small || !!kamiAny(true)); }
  function mezura(base, host, can, toi, d3) {   // d3＝3Dの遊び：中身はブロックのまま。冒険の地図はコインと経験値（本人 2027-01-01）
    if (!window.Mezura || !R.mezura) return null; Mezura.K = R.mezura;
    return Mezura.kakari({ s: function () { return s; }, day: today, save: save, can: function () { return mezuCan() && can(); }, toi: toi || mezuToi, give: function (k, half) { return d3 ? { ko: C.hako(s, Mezura.ko(k, half)) } : C.mezu(s, Mezura, k, half); }, coin: ART.item.coin, sound: function (k) { Sound.unlock(); Sound.play(k); }, say: function (t) { if (Yomi.ok() && (s.small || Yomi.auto)) Yomi.say(t); }, host: host, base: base });
  }
  // 遊び id の「問題の間」を見る物。s.aida＝{ 日: { id: [遊んだ秒, 答えた数, いちばん長い間, もどった回数, { 問題の番号: もどった回数 }] } }、3日分（前と後を比べるため）。4つ目と5つ目は、もどった時だけ付く
  function modoLog(id, nm) { var a = s.aida = s.aida || {}, d = today(), x, v = s.small ? null : Tochu.get(nm), k = v && v.mk; a[d] = a[d] || {}; x = a[d][id] = a[d][id] || [0, 0, 0]; x[3] = (x[3] || 0) + 1; x[4] = x[4] || {}; if (k && (x[4][k] || Object.keys(x[4]).length < 20)) x[4][k] = (x[4][k] || 0) + 1; save(); }
  function aida(id) {
    if (!window.Aida || !R.aida || !s || !s.friend) return null;
    var osu = id === 'sora', A0 = Aida.make({ id: id, osu: osu, K: R.aida, still: T.still, ago: function () { return T.active - askedAt; }, can: function () { return !himaA() && (!!s.small || !!(osu ? AIZ = kamiKaru() : kamiAny(true))); }, nige: function () { var e = s.log.filter(function (x) { return x.k === 'nige' && x.n === 'hako' && Date.now() - x.t < 36e5; }).pop(); if (e) e.x = (e.x || 1) + 1; else log('nige', 'hako', 1); save(); },   /* 箱にさわらなかった */ ask: async function (h) { var r = await aidaPop(h, osu); if (r && r.quit) modoLog(id, osu ? 'aida' : 'kami'); return r; }, sound: function (k) { Sound.unlock(); Sound.play(k); }, say: function (t) { if (Yomi.ok() && (s.small || Yomi.auto)) Yomi.say(t); },
      hako: HAKO, yubi: 'img/shizu/yubi.webp', aku: 'img/hako/aku.webp', zai: 'img/hako/buro.webp', give: function () { var n = C.hako(s); save(); return n; }, dasu: function (from, n) { setTimeout(function () { if (!from.isConnected) return; Loot.play([{ img: 'img/hako/buro.webp', n: n, name: 'ブロック', use: KY('家《いえ》を 建《た》てる'), snd: 'item' }], { from: from.offsetWidth ? from : null, box: window.Tochi && Tochi.now && Tochi.now.el || null, still: T.still }); }, T.still ? 0 : 250); }   /* ふたが開いてから */, glb: 'img/hako/ko.glb',
      stat: function (k, t, n, g) {
        var a = s.aida = s.aida || {}, d = today(), x; Object.keys(a).sort().slice(0, -2).forEach(function (z) { if (z !== d) delete a[z]; });
        a[d] = a[d] || {}; x = a[d][k] = a[d][k] || [0, 0, 0]; x[0] += Math.round(t); x[1] += n; x[2] = Math.max(x[2], Math.round(g)); save();
      } });
    // 問題の付いた宝箱は、自分で追いかけてつかまえる 金・銀・銅だけ（本人 2026-12-31「自分から宝箱は追いかける、金銀銅だけ」）。いつもの箱（A0）は、寄って来ない（free をいつも false で渡す）。扉など、進む所の1問（A0.now）は箱ではないので、今までどおり出す
    // 来る時：いつもの箱と同じ、最後の答えから R.aida.sec 秒。来たのに つかまえなかった時は modoru 秒あける。自分の家と紙の時間は出さない。グライダーは走る地面が無いので出ない（数えもしない）
    var on1 = false, glb = null, fr = false, ato = T.active, m3 = id === 'ie' || osu ? null : mezura(function (k) { return (glb ? Promise.resolve(glb) : HakoKo.load('img/hako/ko.glb')).then(function (g) { glb = g; return A0.basho ? Mezura.rittai(k, A0.basho, g) : null; }); }, function () { return document.body; }, function () { return fr && !himaA(); }, function (k) { on1 = true; return mezuToi(k).then(function (r) { on1 = false; return r; }, function (e) { on1 = false; throw e; }); }, true), t1 = A0.tick, e1 = A0.end;
    A0.tick = function (dt, free, kakusu, te) {
      if (on1) return true; fr = !!free; if (m3 && !kakusu) { if (m3.on()) ato = T.active; else if (s.mz && s.mz.n > 0 && !himaA() && T.active - Math.max(askedAt, ato - R.aida.sec + R.aida.modoru) > R.aida.sec) s.mz.n = 0; m3.tick(dt, fr && !!A0.basho); }
      return on1 || t1.call(A0, dt, false, kakusu, te);
    };
    A0.end = function () { if (m3) m3.end(); e1.call(A0); }; A0.mz = m3; return A0;
  }
  async function mae(name, any) {
    if (hima()) return moyaPop(heroArt().idle, true);   // 紙の時間は、問題なし。紙で解いた問題を1つ燃やして始まる
    var me = scene, N = R.owari.mae, i, z, o, cmd, r, n, tk = any ? 'mini' : 'mae', v = Tochu.get(tk) || { n: 0 }, wait = function () { return !!mine() && Yomu.left() > 0; };
    if (s.small && any) return maeS(); if (!any && !await maeKami()) return false; if (s.small || !advOk() || !any && !hwOn() || !kamiAny(true)) return true; n = hwOn() ? C.owNow(s, today()).length : 0; if (!any && !n && !wait() && !v.l) return true; if (!any && !wait()) N = Math.min(N, n + (v.mk ? v.mk.length : v.n));
    var S = v.mk ? { n: v.n, r: v.r, mk: v.mk, ng: v.ng, rd: v.rd, l: v.l } : { n: 0, r: 0, mk: [], ng: [], rd: 0, l: null }, need = Math.min(R.owari.pass, N), end = function () { o.remove(); return false; };
    o = el('<div class="ov mid qd"><div class="panel"><div class="lk mdlr"></div><div class="cmd"></div></div></div>'); cmd = $('.cmd', o); document.body.appendChild(o); $$('.toast').forEach(function (x) { x.hidden = true; }); var row = function () { medalLk(o, S.rd > R.owari.redo, (S.l ? S.l.length : N) - S.n, need - S.r, name, Array.apply(null, Array(N)).map(function (_, j) { return S.mk[j] || 0; })); };
    Tochu.mamoru(o, '[data-z]');   // もどるを押すと「つづきは のこるよ」と聞く
    for (var nai = false;;) {   // nai＝出せる問題が もう無い。そこで通す
      var last = S.rd > R.owari.redo, len = S.l ? S.l.length : N;
      for (i = S.n; i < len; i++) {
        var w = S.l && S.l[i], j = w ? w.j : i, old = i === S.n && (w ? v.q : tochuQ(v)); row(); if (w && !old) { if (!await maeHow(cmd, w)) return end(); if (me !== scene) return end(); }
        z = old || (w ? maeRedo(w, last, S.rd === R.owari.redo) : kamiAny(true)); if (!z) { nai = true; break; } if (w && !old) { await kazukae(cmd, w.x, z.x); if (me !== scene) return end(); } var tc = tochuBox(tk, i, z, old && v.w, S); v = {};
        r = await quizBox(cmd, { sub: 'pk', step: z.id, x: z.x, tc: tc, kaku: true, rei: !!w, quit: true, head: z.h || (n ? '宿題の問題' : '紙の問題'), done: maeDone(j, i) });
        if (me !== scene || !r) return end();
      }
      if (S.r >= need || last || nai || !S.ng.length) break;
      S = { n: 0, r: S.r, mk: S.mk, ng: [], rd: S.rd + 1, l: S.ng }; Tochu.put(tk, S); v = {}; row(); Sound.play('tap'); if (!await maeAgain()) return end(); if (me !== scene) return end();
    }
    cmd.innerHTML = '<div class="wz st a"><b>スタート！</b><span>' + (S.r ? 'メダルが' + S.r + '枚 そろった！' : 'さいごまで がんばった！') + '</span></div>'; Tochu.del(tk); Sound.play('win'); await T.wait(1000); o.remove(); if (me !== scene) return false; goatPut(true); return true;
    function maeDone(j, i) {   // q＝実際に出した問題（quizBox1 の o）。「後で」や、紙と重なって替わった時も、やり直しには画面に出した方を残す
      return function (r, q) { var e = C.subDone(s, r, today()); save(); var own = r.right && !r.mite; if (own) S.r++; else S.ng.push({ id: q.step, x: q.x, j: j, mi: r.right ? 1 : 0 }); S.mk[j] = own ? 1 : 2; S.n = i + 1; Tochu.put(tk, S); row(); if (own) T.anim($$('.lk i', o)[j], [{ transform: 'translateY(-26px) scale(1.6)' }, { transform: 'none' }], 450); return { exp: e, say: own ? 'メダルを1枚 ゲット！' : r.right ? 'できた！' : NAOTA, ms: own || r.right ? 800 : 2000 }; };
    }
    function maeAgain() {
      return new Promise(function (ok) { cmd.innerHTML = '<div class="hd"><span class="grow">もう少し！</span><button data-z>もどる</button></div><div class="qz lg">' + KY('1回目で 合ったのは ' + S.r + '問。' + need + '問 合ったら 始まるよ。') + '</div><div class="urg">' + KY((S.l.some(function (q) { return q.mi; }) ? 'のこりの ' : 'まちがえた ') + S.l.length + '問の 考え方《かた》を見て、もう一度 やってみよう。') + '</div><div class="row c"><button class="go" data-n>考え方を 見る</button></div>'; on('[data-n]', function () { ok(true); }, cmd); on('[data-z]', function () { ok(false); }, cmd); });
    }
  }
  // 終わりの画面。「残った」ことは、宝箱に今日の分が入って ふたが閉まり、緑の丸に印が付く絵で見せる（字を読まなくても分かるように）
  async function bye() {
    var ok = await save(), D = C.quizDay(s, today()), f = friendArt(s.friend), G = [C.TYPES[0], C.TYPES[1], C.TYPES[2]].map(function (t) { return '<i style="background-image:url(' + Pixel.tile(t) + ')"></i>'; }).join('');
    show('<div class="scr title fine px' + (ok ? '' : ' ng') + (T.still ? ' nomo' : '') + '" style="background-image:url(' + scenery(ART.bg.end) + ')"><h1>' + (ok ? 'ここまで残したよ' : 'まだ残せていない') + '</h1><div class="svb"><img src="' + (ok ? f.joy : f.idle) + '" alt=""' + (f.flip ? ' class="fl"' : '') + '><div class="box">' + (ok ? G : '') + '<svg viewBox="0 0 120 100" aria-hidden="true"><rect x="8" y="46" width="104" height="48" rx="4" fill="#a8622a" stroke="#4a2a12" stroke-width="5"/><path d="M8 66h104" stroke="#4a2a12" stroke-width="4"/><g class="lid"><path d="M8 46V26q0-14 14-14h76q14 0 14 14v20z" fill="#c67a35" stroke="#4a2a12" stroke-width="5"/></g><rect x="50" y="38" width="20" height="22" rx="3" fill="#ffd84d" stroke="#4a2a12" stroke-width="4"/></svg><b class="ckm">' + (ok ? '<svg viewBox="0 0 24 24"><path d="M5 12.500l5 5L19.500 7" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>' : '！') + '</b></div></div><div class="panel c">'
      + (ok ? '<div class="svn"><span>レベル <b>' + s.hero.lv + '</b></span><span>' + coins(s.coin) + '</span>' + (D.n ? '<span>今日は <b>' + D.n + '</b>問</span>' : '') + '</div>画面を閉じても大丈夫。<div class="prt"></div>' : 'まだ閉じないで、<br>「もう一度残す」を押してね。') + '<div class="row c">' + (ok ? '<button id="hm">はじめの画面へ</button>' : '<button class="go" id="rt">もう一度残す</button>') + '<button id="bk">まだ遊ぶ</button></div></div></div>');
    Bgm.play('title'); if (ok) { Sound.play('win'); printOn(); } on('#bk', resume); on('#hm', title); on('#rt', bye);
  }

  // 今日の復習の、次の1つ（fuku.js）。無ければ null。計算の種類の記録は、はじめの1回だけ、今までの1問ごとの記録から作る
  async function fukuSeed() { if (!s.msS && C.kamiOn(s)) { var h = s; try { var D = await Kiroku.since(GameSave.id(), new Date(Date.now() - 120 * 864e5).toISOString().slice(0, 10)); if (h === s) C.fk.seed(s, D, Kiroku.sum); } catch (e) { console.error(e); } } }
  async function fukuNext(lastKan, te) {   // te＝手書きだけ（計算の復習は出さない）
    await fukuSeed(); var left = C.owNow(s, today()), st = s.pack && s.pack.st || {}; return C.fk.next(s, { KAN: KAN, WORDS: WORDS, KW: KW, packs: Pack.all(), Pack: Pack, day: today(), rand: Math.random, last: lastKan, te: te, ok: function (p, i) { return !!(st[p.id] || {})[i] && !left.some(function (w) { return w.p.id === p.id && w.i === i; }); } });
  }
  function sawJi(k) { C.fk.saw(s, k, today()); save(); }   // 書く画面で字の形を見せた（その日は段が上がらない）
  // おぼえた表（oboe.js）に渡す物
  function oboe() { return fukuSeed().then(function () { return C.fk.sheet(s, KAN, KW, today()); }); }

  // ---- たたかう ----
  function teller() { return Yomi.ok() ? function (t) { Yomi.say(t); } : null; }
  function logWord(r) { r.list.forEach(function (a) { if (!a.kn) note4('kanji', GameSave.id(), today(), KAN[a.k], a, a.first, Oshi.key(r)); }); }
  // 字の練習：苦手な字を3つ。動くお手本を見て書く→その字の入った言葉を、思い出して書く。敵も時間制限も無い
  async function ji() { if (s.small) return field();
    var lv0 = s.hero.lv, l = C.jiWeak(s, KAN).slice(0, 3), a = ART.people.sensei, up = 0, me = show('<div class="top"><div class="me" style="font-size:22px">字の練習</div><button id="bk">やめる</button></div><div class="dojo" style="background-image:url(' + scenery() + ')"><img src="' + a.idle + '" alt=""><div class="plate dj"></div></div><div class="cmd"></div>'); on('#bk', function () { field(); }); Bgm.play('study');
    var o = function (x) { return Object.assign({ saw: sawJi, all: ALLK, T: T, play: Sound.play, unlock: Sound.unlock, tell: teller(), head: 'じの れんしゅう', aim: 'ゆっくりで いいよ' }, x); };
    for (var i = 0; i < l.length; i++) {
      $('.dj').textContent = (i + 1) + 'つ目／' + l.length; var x = KAN[l[i].k], jo = l[i].f === 'order', r = await Write.ask(o({ x: x, first: true, again: true, saw: jo ? function (k) { C.junSaw(s, k, today()); save(); } : sawJi })); if (me !== scene) return;
      note4('kanji', GameSave.id(), today(), x, r, false); if (jo) C.junRen(s, r, today()); else C.kanjiDone(s, r, today()); await save(); if (r.g !== 'miss' && !r.miss) up++; if (r.g === 'miss') continue;
      var w = C.wordFor(s, WORDS, KAN, x.k, today()); if (!w) continue; r = await Write.ask(o({ list: w.list, word: w.w })); if (me !== scene) return; logWord(r); C.kanjiWordDone(s, r, today()); await save();
    }
    log('ji', l.length); await save(); $('.dojo img').src = a.joy; Sound.play('win'); if (me !== scene) return; await ask('練習終わり！' + (up ? '<br>' + up + 'つ、うまく書けた。' : '<br>また明日、書いてみよう。'), ['やったー！']); if (me !== scene) return; await grew(lv0); field();
  }
  // 戦いの途中でプログラムが失敗しても、「いけー！」のまま止まらないようにする。地図へもどし、減ったHPやコインはそのまま、相手とはまた会える
  function battle(n, foes, idx, wild, B0) {
    delete s.back; var me0 = scene; return battle1(n, foes, idx, wild, B0).catch(function (x) { console.error(x); log('err', String(x && x.message).slice(0, 80)); if (me0 !== scene && !$('.arena')) return 'left'; AU = null; T.speed(1); quiet = 0; delete s.live; var mo = function () { field(); return 'left'; }; return save().then(mo, mo); });
  }
  async function battle1(n, foes, idx, wild, B0) {         // wild＝急に出会った相手・もういちどの しょうぶ（マスの進み方は変わらない）
    if (typeof B0 === 'function') B0 = B0();   // 中ボスの支度。ここで失敗しても、battle() が地図へもどす
    var id = foes[idx], boss = C.isBoss(id), ne0 = C.neNow(s, today()), B = B0 ? C.copy(B0) : C.startBattle(s, n, id, wild), mid = B.mid ? C.midOf(B) : null, HA = heroArt(), FA = friendArt(s.friend, (B.fs || {})[s.friend]), MA = boss ? bossArt(id) : mid ? midArt(mid.art || id) : foeArt(id), rk = boss || mid ? '' : C.W.kind(id), fnm = mid ? mid.n : C.nameOf(s, id), gs = !B0 && !boss && !rk && (C.W.guests(s, C.chap(s)).indexOf(id) >= 0 ? '前' : C.W.ahead(s, C.chap(s)).indexOf(id) >= 0 ? '先' : ''), type = C.mon(id).type, ftype = C.mon(s.friend).type; s.met[id] = 1; if (hima()) B.hm = 1; B.kabau = 1; C.neHit(s, B, id); var pw = !B0 && window.Shizu && Shizu.power(); if (pw) { B.pw = { d: new Date().toDateString(), u: B.up || 0 }; B.up = Math.max(B.up || 0, R.shizu.up); } else if (B.pw && B.pw.d !== new Date().toDateString()) { if (B.up === R.shizu.up) B.up = B.pw.u; delete B.pw; }   /* ふしぎな玉のパワー（shizu.js）：最初に当たる攻撃1回だけ */
    if (!B0) C.kiro(s, today(), 'b'); if (!B0 && boss && B.lamp && s.keepB && s.keepB.id === id) { B.lamp.ok = B.lamp.asked = Math.min(s.keepB.ok, B.lamp.need); B.enemy.hp = Math.max(1, Math.round(B.enemy.s.hp * s.keepB.hp)); if (s.keepB.ren) B.ren = 1; } save();   // s.keepB＝途中でやめたボスの、ついたランプと残りのHP（続きから戦う）
    var me1 = scene, mada = await load([scenery(bgOf(n)), MA.wild, MA.attack, MA.ko, MA.hit, HA.idle, HA.attack, HA.hit, HA.joy, HA.guard, HA.dodge, HA.ko, HA.dance, FA.idle, FA.attack, FA.joy, FA.out].concat(boss ? [MA.intro] : []).filter(Boolean)); if (me1 !== scene) return 'left'; if (mada.length) log('mada', mada.length, mada[0].slice(-60));   // そろわない絵があっても始める。mada＝どの絵が来なかったか（控えで見る）
    function fudaF() { return '<b></b><div class="hpn"></div><div class="bar"><i></i></div><div class="bar mp"><i></i></div>' + (C.fuseGauge(s) != null ? '<div class="fg"><i></i></div>' : '') + naka().hts(s.friend); }
    function fpOf() { return [ART.fuse.join, ART.fuse.hit].concat(girl ? [Dress.stand(s.hero.wear, s.hero.hair).replace('_stand', '_body')] : [boyPic('idle'), ART.fuse.join.replace('{g}', '_girl')]).map(function (u) { return u.replace('{id}', s.friend).replace('{g}', girl ? '_girl' : ''); }); }
    var bg = scenery(bgOf(n)), k = Pixel;
    var fusing = C.fuseGauge(s) != null,   // 戦いのとちゅうで進化したときは、進化の場面を見てから（次の戦いから）
       girl = isGirl(), FP = fusing ? fpOf() : null, AT = (girl ? ART.fuse.girl : ART.fuse).hero;    // FP＝合体の動きの絵。重いので、ゲージが半分たまってから読む（gauge）
    var me = show('<div class="arena' + (boss ? ' bs' : '') + (FA.st > 2 ? ' hg' : '') + '" style="background-image:url(' + bg + ')">'
      + '<div class="plate" id="pE"><b></b><div class="bar foe"><i></i></div>' + (boss ? '<div class="lmp">' + LAMP.repeat(R.boss.need) + '</div>' : '') + '</div><div class="say" id="say"></div>'
      + unit('hero', { idle: HA.idle, attack: HA.attack, hit: HA.hit, joy: HA.joy, guard: HA.guard, dodge: HA.dodge, out: HA.ko, lay: HA.lay, body: HA.body }, '') + unit('friend', FA, '') + unit('foe' + (boss ? ' boss' : ''), { idle: MA.wild, attack: MA.attack, hit: MA.hit || MA.wild, joy: MA.joy, out: MA.ko, lay: MA.lay, wd: MA.wd }, '')
      + '<div class="plate" id="pH"><b></b><div class="hpn"></div><div class="bar"><i></i></div><div class="bar mp"><i></i></div></div><div class="plate" id="pF">' + fudaF() + '</div>'
      + '<button id="ps">❚❚ ポーズ</button><button id="bt" class="bkb">' + (boss ? BKI : 'にげる') + '</button></div><div class="cmd"></div>');
    goat($('.arena'), 'ybt');
    var mid0 = mid && B.mid.s; if (mid) B.mid.s = 1; function keep() { return live({ k: 'battle', n: n, foes: foes, idx: idx, wild: !!wild, au: !!AU, B: C.copy(B) }); } keep();   // 手番の始めごとに書きとめる
    Bgm.play(null); var ar = $('.arena'), cmd = $('.cmd'), U = { hero: $('.u.hero'), friend: $('.u.friend'), enemy: $('.u.foe') }, P = { hero: $('#pH'), friend: $('#pF'), enemy: $('#pE') }, say = $('#say'), busy = true, HU = U.hero, FU = U.friend, FZ = null;
    // ボスは大きく：上のボタンの下から、HPの札の上まで（低い画面では、ボタンの左で上から下まで）。絵ごとに余白がちがうので、体の範囲（art.json の boss.box ［左,上,右,下］の割合）で合わせる
    function bossAt(w, h, base) {
      var b = ART.boss.box[id], low = h < 300, top = low ? 6 : w < 520 ? 98 : 64, foot = low ? Math.min(h * 0.92, h - P.enemy.offsetHeight + 4) : Math.min(base + h * 0.06, h - P.enemy.offsetHeight - 10), z = Math.min((foot - top) / (b[3] - b[1]), w * (low ? 0.36 : w < h * 1.3 ? 0.6 : 0.52) / (b[2] - b[0])), r = low ? w - $('#bt').offsetWidth - $('#ps').offsetWidth - 40 : w * 0.985;
      return { x: r - b[2] * z, y: foot - b[3] * z + z, z: z };
    }
    function place() {
      if (me !== scene) return; var w = ar.clientWidth, h = ar.clientHeight, a = Math.min(h * 0.55, w * 0.33) * (boss && h >= 300 ? 0.88 : 1), e = Math.min(h * 0.56, w * 0.38), base = h * 0.8, pw = Math.min(w * 0.29, 240), bz;
      // 仲間と敵は、主人公の見える背たけに合わせて、姿ごとに大きくする（ookisa.js）。上のボタン・となりの子・画面の端に ぶつかる分だけ おさえる
      var bx = function (k) { var i = shots[k + '#']; return i && Ookisa.box(i) || [0.15, 0.25, 0.85, 0.953]; }, hb = bx(HA.idle), tl = a * (hb[3] - hb[1]) * (HA.body ? HA.body[3] : 1), up = base - (h < 300 ? 8 : 60), fb = bx(FA.idle), mb = bx(MA.wild), hm = Math.max(w * 0.02, a * 0.2) + a * 0.5, fz, ex, room;
      var fit1 = function (u, b, st, was) { var i = shots[u + '#'], z = i && Ookisa.size(i, st, 'sen', tl) || was; return Math.min(z, up / (b[3] - b[1])); };
      if (!boss) { e = Math.min(Math.max(e, fit1(MA.wild, mb, MA.st, e)), w * 0.4 / (mb[2] - mb[0]));   // 敵は、今までより小さくはしない
        ex = w * 0.97 - mb[2] * e; }
      function set(u, x, z, y) { u.style.cssText = 'left:' + x + 'px;top:' + (y - z) + 'px;width:' + z + 'px;height:' + z + 'px'; }
      if (FZ && FZ !== HU) set(FZ, Math.max(0, w * 0.27 - a / 2), a, base);
      set(HU, Math.max(w * 0.02, a * 0.2), a, base - h * 0.02); if (!boss) set(U.enemy, ex, e, base + e * 0.047 - 14);
      bz = boss ? bossAt(w, h, base) : null; room = (boss ? bz.x + ART.boss.box[id][0] * bz.z : ex + mb[0] * e) - hm - w * 0.01; fz = fit1(FA.idle, fb, FA.st, a * 0.82); var bk = boss && h >= 300 && fz * (fb[2] - fb[0]) > room * 1.05, all = boss ? bz.x + ART.boss.box[id][0] * bz.z + w * 0.02 : 0; fz = Math.min(fz, (bk ? all : Math.max(room, a * 0.5)) / (fb[2] - fb[0]));   // hm＝主人公のまん中。そこから 相手の手前までが、仲間の場所
      var fw = (fb[2] - fb[0]) * fz, fx = Math.max(hm, Math.min(w * (boss ? h < 300 ? 0.2 : 0.25 : 0.32) + a * 0.41 - fw / 2, hm + room - fw)); var hx = Math.max(w * 0.02, a * 0.2), hq = function (v) { return hx + a * (HA.body ? 0.5 + (v - HA.body[0]) * 0.938 * HA.body[3] : v); }, hr = hq(hb[2]) + w * 0.005; fx = Math.max(fx, Math.min(hm + room - fw, hr)); if (!boss && hr > fx) set(HU, hx - Math.min(hr - fx, Math.max(0, hq(hb[0]) - w * 0.02)), a, base - h * 0.02); if (bk) fx = Math.max(w * 0.01, Math.min(hm - fw * 0.4, all - fw)); set(FU, fx - (FA.flip ? 1 - fb[2] : fb[0]) * fz, fz, base + fz * 0.047 - 10 - (bk ? tl * 0.62 : 0)); HU.style.zIndex = boss ? 4 : 3;   // 大きい仲間は、主人公の後ろに立つ。しっぽなどが長い子は、入るだけ右へよけ、足りない分は主人公が左へよける。bk＝ボスが大きくて横に入らない時は、1段おくに立つ
      P.hero.style.cssText = 'left:' + (w * 0.02) + 'px;bottom:6px;width:' + pw + 'px'; P.friend.style.cssText = 'left:' + (w * 0.02 + pw + 6) + 'px;bottom:6px;width:' + pw + 'px';
      P.enemy.style.cssText = 'right:' + (w * 0.03) + 'px;bottom:6px;width:' + Math.min(w * 0.34, 330) + 'px'; if (boss) { set(U.enemy, bz.x, bz.z, bz.y); e = h; } var ps = $('#ps'), low = base - h * 0.02 - a * 1.34 < 62, st = Math.max(10, base - e - 48); var btw = $('#bt').offsetWidth + 18; if (w < 520 && st < 66) st = 62; ps.style.left = low ? 'auto' : '78px'; ps.style.right = low ? btw + 'px' : 'auto'; say.style.right = (st < 62 ? btw + (low ? ps.offsetWidth + 10 : 0) + 4 : w * 0.03) + 'px';   // とびはねた主人公が とめる に届く画面では、とめる を右へ
      say.style.top = st + 'px'; fit();
    }
    function over(b) { var r = document.createRange(); r.selectNodeContents(b); return r.getBoundingClientRect().width > b.getBoundingClientRect().width + 0.05; }   // 1px未満のはみ出しでも「…」になるので、小数まで見る
    function fit() { ['hero', 'friend', 'enemy'].forEach(function (k) { var b = $('b', P[k]), z = 17; b.classList.remove('two'); b.style.fontSize = z + 'px'; while (over(b) && z > 13) b.style.fontSize = (--z) + 'px'; if (over(b)) b.classList.add('two'); }); }   // 長い名前は字を小さくし、それでも入らなければ2行にする
    place(); var ro = new ResizeObserver(place); ro.observe(ar); mada.forEach(function (u) { var i = shots[u + '#']; if (i && !i.naturalWidth) i.addEventListener('load', place); });   /* 遅れて来た絵で、大きさを決め直す */
    function names() { $('b', P.hero).textContent = s.hero.name + ' Lv' + s.hero.lv; $('b', P.friend).innerHTML = blk(ftype) + ' ' + esc(C.nameOf(s, s.friend)) + (B.gk ? Neru.mark('a') : ne0 === 'c' ? Neru.mark('c') : ''); $('b', P.enemy).innerHTML = blk(type) + ' ' + esc(fnm) + ' <span>Lv' + B.enemy.s.lv + '</span>'; fit(); }
    function bars(X) { ['hero', 'friend', 'enemy'].forEach(function (k) { var u = X[k], r = u.hp / u.s.hp, b = $('.bar', P[k]); $('i', b).style.width = r * 100 + '%'; if (k !== 'enemy') { b.classList.toggle('low', r < 0.35); $('.hpn', P[k]).textContent = 'HP ' + u.hp + '／' + u.s.hp; mpBar(k, X); } }); gauge(); }
    function gauge() { var g = $('.fg', P.friend); if (g) { if (FP && C.fuseGauge(s) >= 0.5) load(FP); var v = B.fuse ? B.fuse.left / R.fuse.turns : C.fuseGauge(s); $('i', g).style.width = v * 100 + '%'; g.classList.toggle('full', v >= 1); } }   // 合体のゲージ。合体中は のこりの手番
    function lamps() { $$('.lmp svg', P.enemy).forEach(function (v, i) { v.classList.toggle('on', i < B.lamp.ok); }); }
    function saying() { P.enemy.dataset.yo = B.skip ? 'ねむっている' : { big: '大わざが来る！', charge: '力をためている', sup: 'ようすを見ている' }[B.next] || ''; /* スマホの縦の大ボスで「2人で」が出ている間だけ、名前の所に出す（index.html） */ if (B.skip) { say.style.display = ''; say.className = 'say'; say.textContent = '眠っている…'; return; } var x = B.next; say.style.display = ''; say.className = 'say' + (x === 'big' ? ' big' : x === 'charge' ? ' chg' : ''); say.textContent = x === 'big' ? '大技が来る！' : x === 'charge' ? '力をためている' : '様子を見ている'; if (!/^(big|charge|sup)$/.test(x)) say.style.display = 'none'; }   // ふつうの攻撃の時は何も出さない
    function center(u) { return [u.offsetLeft + u.offsetWidth / 2, u.offsetTop + u.offsetHeight / 2, u.offsetWidth]; }
    // 「もう1かい！」の印は 顔に重ねない：頭の上。上に入らない低い画面では、いちばん上の段の、ホームのボタンと太陽神の間。＋18＝動きの終わりに 18px 上がるため
    function mouAt(who, d) {
      var u = U[who], h = d.offsetHeight, w = d.offsetWidth, y = u.offsetTop - h - 4, x = u.offsetLeft + u.offsetWidth / 2 - w / 2, g = $('.ygi'), m = $('.tmb');
      if (y < 60) { y = 8; x = 140; if (g && g.offsetWidth) x = Math.max(66, Math.min(x, g.getBoundingClientRect().left - ar.getBoundingClientRect().left - w - 8)); }
      else if (m && m.getBoundingClientRect().bottom > y) x = Math.max(x, 78);
      d.style.left = Math.max(14, Math.min(ar.clientWidth - w - 14, x)) + 'px'; d.style.top = y + 18 + 'px';
    }
    function num(who, txt, cls, sub) { var c = center(U[who]), d = el('<div class="num ' + (cls || '') + '">' + txt + (sub ? '<span class="t">' + sub + '</span>' : '') + '</div>'); ar.appendChild(d); d.style.left = Math.max(10, Math.min(ar.clientWidth - d.offsetWidth - 6, c[0] - d.offsetWidth / 2)) + 'px'; d.style.top = (cls === 'dg' && (ar.clientHeight < 320 || c[1] - c[2] * 0.95 < 76) ? ar.clientHeight * 0.62 : Math.max(76, c[1] - c[2] * (cls === 'dg' ? 0.95 : 0.35))) + 'px'; if (cls === 'mou') (function f() { if (!d.isConnected) return; mouAt(who, d); requestAnimationFrame(f); })();   /* 問題の箱が縮んだ直後は、立つ所が動くので 追いかける */ T.anim(d, [{ transform: 'translateY(16px) scale(.6)' }, { transform: 'translateY(-14px) scale(1.1)', offset: 0.35 }, { transform: 'translateY(-18px) scale(1)' }], 750).then(function () { d.remove(); }); }
    function shake(who, big) { var d = big ? 5 : 3; pose(U[who], 'hit'); T.anim(U[who], [0, -d, d, -d, d, 0].map(function (v) { return { transform: 'translateX(' + v + '%)' }; }), 280).then(function () { if (!B.over && U[who].dataset.out !== '1') pose(U[who], 'idle'); }); }
    function slash(who, big) { if (who === 'enemy' && s.hero.w === 'w0') return punch(who, big); var c = center(U[who]), z = c[2] * (big ? 1.15 : 0.85), d = el('<svg class="slash" viewBox="0 0 100 100"><path d="M8 82Q46 60 92 10Q66 70 8 82z" fill="#fff" stroke="#ffd22e" stroke-width="3"/></svg>'); d.style.cssText = 'left:' + (c[0] - z / 2) + 'px;top:' + (c[1] - z / 2) + 'px;width:' + z + 'px;height:' + z + 'px'; ar.appendChild(d); T.anim(d, [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1)', offset: 0.4 }, { opacity: 0, transform: 'scale(1.15)' }], 260, { keep: true }).then(function () { d.remove(); }); }
    function punch(who, big) { var c = center(U[who]), z = c[2] * (big ? 0.95 : 0.7), d = el('<svg class="slash" viewBox="0 0 100 100"><path d="M50 4L60 32L88 14L72 42L98 52L70 60L84 90L56 70L44 97L38 68L8 82L28 56L2 44L32 38L18 10L42 30Z" fill="#fff" stroke="#ffb21f" stroke-width="4" stroke-linejoin="round"/></svg>'); d.style.cssText = 'left:' + (c[0] - z / 2) + 'px;top:' + (c[1] - z / 2) + 'px;width:' + z + 'px;height:' + z + 'px'; ar.appendChild(d); T.anim(d, [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1)', offset: 0.35 }, { opacity: 0, transform: 'scale(1.2)' }], 260, { keep: true }).then(function () { d.remove(); }); }   // 素手のときの当たり
    async function moveName(t) { var d = el('<div class="mv">' + t + '</div>'); ar.appendChild(d); await T.wait(330); T.wait(260).then(function () { d.remove(); }); }
    async function lunge(u, dx, ms) { await T.anim(u, [{ transform: 'none' }, { transform: 'translateX(' + (-Math.sign(dx) * Math.min(Math.abs(dx) * 0.12, 18)) + 'px)', offset: 0.3 }, { transform: 'translateX(' + dx + 'px)' }], ms, { fill: 'forwards', easing: 'ease-in' }); }
    function home(u, dx) { u.getAnimations && u.getAnimations().forEach(function (a) { if (a.effect && a.effect.getTiming().fill === 'forwards') a.cancel(); }); T.anim(u, [{ transform: 'translateX(' + dx + 'px)' }, { transform: 'none' }], 200); }
    function gy(u) { return u.offsetTop + u.offsetHeight * 0.96; }
    function magic(from, t, lv) { var u = U[from], m = FA.mouth || ART.monster.mouth, b = center(U.enemy); return Fx.play(ar, { type: t, lv: lv, a: [u.offsetLeft + u.offsetWidth * (FA.flip ? 1 - m[0] : m[0]), u.offsetTop + u.offsetHeight * m[1]], b: b, gy: gy(U.enemy) }); }   // 仲間のわざ：口から出る
    function burst(who, big) { Fx.hit(ar, { type: type, lv: big ? 3 : 1, b: center(U[who]), gy: gy(U[who]) }); }   // 敵のこうげき：敵の色に合ったしるし
    function foeDown() { var u = U.enemy; T.wait(120).then(function () { Sound.play('put'); }); u.dataset.out = '1'; u.classList.remove('idle'); u.classList.add('out'); pose(u, 'out'); return T.wait(480); }   // 負けた敵：目がバッテンになって たおれる
    // 受けたとき：盾の絵は出さない。攻撃が当たった瞬間だけ、受けた子のまわりに透明な円が短く出る。きれいに書けたほど はっきり。「絵の動きを止める」と「落ち着いて」では、広がらず うすく
    // たて・おまもりが効いた時に、その絵が主人公の前に光って出る
    function gearPop(id, up) { var x = GameRules.find(R.items, id); if (!x) return; var c = center(U.hero), z = c[2] * 0.42, d = el('<img class="slash" src="' + ART.item[x.k].replace('{id}', id) + '" alt="">'); d.style.cssText = 'left:' + (c[0] + c[2] * 0.12) + 'px;top:' + Math.max(4, c[1] - z / 2 - up * z * 0.9) + 'px;width:' + z + 'px;height:' + z + 'px;filter:drop-shadow(0 0 8px #ffe98a)'; ar.appendChild(d); T.anim(d, [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1.15)', offset: 0.2 }, { opacity: 1, transform: 'none', offset: 0.75 }, { opacity: 0, transform: 'none' }], 900).then(function () { d.remove(); }); }
    function guardRing(k, q) {
      var c = center(U[k]), z = c[2] * 1.12, soft = T.still || s.opt.calm, d = el('<div class="grg" style="left:' + (c[0] - z / 2) + 'px;top:' + (c[1] - z / 2) + 'px;width:' + z + 'px;height:' + z + 'px"></div>'), o = (q === 'a' ? 1 : q === 'b' ? 0.8 : 0.55) * (soft ? 0.5 : 1); ar.appendChild(d);
      T.anim(d, soft ? [{ opacity: 0 }, { opacity: o, offset: 0.3 }, { opacity: 0 }] : [{ opacity: 0, transform: 'scale(.72)' }, { opacity: o, transform: 'scale(1)', offset: 0.22 }, { opacity: o * 0.8, transform: 'scale(1.02)', offset: 0.6 }, { opacity: 0, transform: 'scale(1.1)' }], soft ? 620 : 460, { keep: true }).then(function () { d.remove(); });
    }
    function rate(a, b) { return GameRules.typeRate(R, a, b); }

    // ---- 仲間の交代（koutai.js、決まりは core.js の C.swap） ---- B.fs＝戦いが始まった時の姿の段。戦いの間に進化しても、進化の場面を見るまでは前の姿のまま（選ぶ画面・開き直した後も）
    if (!B.fs) { B.fs = {}; s.friends.forEach(function (id) { B.fs[id] = C.stage(s, id); }); } kouSt = B.fs;
    async function koutai(id) {
      var a = friendArt(id, B.fs[id]); busy = true; await load([a.idle, a.attack, a.joy, a.out, a.hit].filter(Boolean)); if (me !== scene || B.over || !C.swap(s, B, id)) return false; keep();   // 記録は、替わったその時に残す（閉じても、替わった子のまま続く）
      await kt().out(FU); if (me !== scene) return false; FA = a; ftype = C.mon(id).type; fusing = C.fuseGauge(s) != null; FP = fusing ? fpOf() : null; ar.classList.toggle('hg', FA.st > 2);
      var nu = el(unit('friend', FA, '')); FU.replaceWith(nu); FU = U.friend = nu; P.friend.innerHTML = fudaF(); names(); bars(B); place(); if (B.friend.hp > 0) pose(FU, 'joy'); moveName(esc(C.nameOf(s, id)) + (s.small ? '、いけ！' : '、行け！')); await kt().iri(FU); if (me !== scene) return false; pose(FU, 'idle'); busy = false; return true;
    }

    // ---- 合体 ---- 絵の動き（ART.fuse）。つながるまでは、いまの服の絵を下に敷き、飛んでくるブロックだけの絵（_girl の前半）を重ねる。男の子は、つながった後に男の子の絵へ替える。絵が読めないときは 仲間の色の光を まとう。合体中は U.hero と U.friend が同じ1人を指す
    function frame(i, n) { var F = ART.fuse; i.style.backgroundPosition = n % F.cols / (F.cols - 1) * 100 + '% ' + Math.floor(n / F.cols) / (F.rows - 1) * 100 + '%'; }
    async function reel(i, n, at, from) { for (var k = T.still ? n - 1 : from || 0; k < n; k++) { frame(i, k); if (at) at(k); await T.wait(1000 / ART.fuse.fps); } if (T.still && at) for (k = 0; k < n - 1; k++) at(k); }
    async function gattai() {
      busy = true; say.style.display = 'none'; cmd.innerHTML = '<div class="hd"><span class="grow">' + esc(C.nameOf(s, s.friend)) + 'と合体！</span></div>'; Sound.play('charge'); gauge();
      var F = ART.fuse, f0 = F.from[s.friend]; if (FP) await load(FP); if (me !== scene) return; var ok = FP && Number.isInteger(f0) && f0 >= 0 && f0 < F.n[0] && FP.every(function (u) { return shots[u + '#'].naturalWidth; }); moveName('合体！');
      if (ok) {
        await Promise.all([HU, FU].map(function (u) { return T.anim(u, [{ filter: 'brightness(1)' }, { filter: 'brightness(9)' }], 380); })); if (me !== scene) return;   // 光に つつまれてから、ブロックに分かれる
        var z = 175, bx = 'width:' + z + '%;height:' + z + '%;left:' + (50 - (1 - AT[0]) * z) + '%;top:' + (96 - AT[1] * z) + '%;background-size:' + F.cols * 100 + '% ' + F.rows * 100 + '%';
        FZ = el('<div class="u fz">' + '<i class="on base"></i>' + FP.slice(0, 2).map(function (u, i) { return '<i class="rl' + (i ? '' : ' on') + '" style="background-image:url(' + u + ');' + bx + '"></i>'; }).join('') + '</div>'); ar.appendChild(FZ); HU.classList.add('gone2'); FU.classList.add('gone2'); place();
        var g = F.girl, base = $('.base', FZ), gw = 300 / 360 * g.size * z, gh = 320 / 360 * g.size * z; if (base) base.style.cssText = 'transform:none;width:' + gw + '%;height:' + gh + '%;background-image:url(' + FP[2] + ');background-size:' + (girl ? '400% 200%' : '100% 100%') + ';top:' + (96 - (AT[1] - g.foot) * z - gh * Dress.BODY_AT[1]) + '%';
        T.anim(FZ, [{ filter: 'brightness(9)' }, { filter: 'brightness(1)' }], 420);   // 光ったまま、分かれる所（F.from）から始める
        await reel($('.rl', FZ), F.n[0], function (k) { if (base) { var t = Math.min(1, Math.max(0, (k - g.move[0]) / (g.move[1] - g.move[0]))), x = g.x0 + (g.x1 - g.x0) * t * t * (3 - 2 * t); base.style.left = 50 - (x - AT[0]) * z - gw * Dress.BODY_AT[0] + '%'; base.classList.toggle('on', k <= g.until); if (!girl) $('.rl', FZ).style.backgroundImage = 'url(' + FP[k <= g.until ? 3 : 0] + ')'; } if (k === 12 || k === 18) Sound.play('put'); if (k === 26) Sound.play('win'); }, f0);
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
      function hit(i) { var d = i === n - 1 ? left : Math.round(e[2] / n); left -= d; if (i) $$('.num', ar).forEach(function (x) { x.remove(); }); Sound.play('big'); shake('enemy', true); num('enemy', d, up ? 'up' : '', up ? '効果ばつぐん！' : ''); foeHp = GameRules.foeLeft(R, B, foeHp, d); $('.bar i', P.enemy).style.width = Math.max(0, foeHp / B.enemy.s.hp * 100) + '%'; }
      if (at) {
        var a = $$('.rl', FZ), z = 1.75 * c[2], foe = F.foe[s.friend] || F.foe._, dx = f[0] - (AT[0] - foe) * z - c[0], k = 0;
        await T.anim(FZ, [{ transform: 'none' }, { transform: 'translate(' + dx / 2 + 'px,-22%)' }, { transform: 'translateX(' + dx + 'px)' }], 300, { fill: 'forwards' }); frame(a[1], 0); a[0].classList.remove('on'); a[1].classList.add('on');
        await reel(a[1], F.n[1], function (x) { if (at.indexOf(x) >= 0 && k < n) hit(k++); }); if (me !== scene) return; a[1].classList.remove('on'); a[0].classList.add('on'); home(FZ, dx);
      } else for (var i = 0; i < n; i++) { pose(U.hero, 'attack'); await Fx.play(ar, { type: ftype, lv: 3, a: [c[0], c[1]], b: f, gy: gy(U.enemy) }); hit(i); await T.wait(260); pose(U.hero, 'idle'); }
      if (mv.shield) { num('hero', '守り', 'heal', 'ダメージ軽減'); await T.wait(400); } if (mv.slow) { num('enemy', boss ? '弱った！' : '動けない！', 'dn'); await T.wait(400); }
      await T.wait(260);
    }

    async function party(ev, X, ren) {            // 主人公と仲間の動き。X＝その手が終わったときの状態。ren＝連携わざ
      if (ren) { mpBar('hero', X); mpBar('friend', X); await naka().show({ ar: ar, U: U, pose: pose, center: center, type: ftype, gy: gy(U.enemy), d: ev.filter(function (e) { return (e[0] === 'hero' || e[0] === 'friend') && e[2] > 0; }).map(function (e) { return e[2]; }), live: function () { return me === scene; }, hit: function (d) { var up = rate(ftype, type) > 1; Sound.play('big'); shake('enemy', true); num('enemy', d, up ? 'up' : '', up ? '効果ばつぐん！' : '2人の力！'); foeHp = GameRules.foeLeft(R, B, foeHp, d); $('.bar i', P.enemy).style.width = Math.max(0, foeHp / B.enemy.s.hp * 100) + '%'; } }); return; }
      for (var i = 0, mou = false; i < ev.length; i++) {
        var e = ev[i], who = e[0]; if (who === 'enemy' || e[1] === 'kabau' || e[1] === 'lamp' || me !== scene) continue;
        if (e[1] === 'miss') { if (!mou) { mou = true; await again1(who); } continue; }
        if (e[1] === 'fuse') { await finisher(e); continue; }
        var m = GameRules.find(R.moves, e[1]), u = U[who]; pose(u, 'attack');
        if (!m.pow) {                          // げんき・まもり・ねむりなど、ダメージの ない技
          await moveName(m.name); Sound.play(m.shield ? 'guard' : m.up ? 'charge' : 'heal');
          if (m.heal) e[3].forEach(function (h) { num(h[0], '＋' + h[1], 'heal', '回復'); B2hp(h[0], m.heal); }); else if (m.cover) num(who, 'かばう！', 'heal', '攻撃を引き受ける'); else if (m.shield) ['hero', 'friend'].forEach(function (k) { if (B[k].hp > 0) num(k, '守り', 'heal', 'ダメージ軽減'); }); else if (m.up) num(who, 'パワーアップ', 'up', '次の攻撃'); else if (m.skip) num('enemy', e[2] === 'skip' ? '動けない！' : 'きかない', e[2] === 'skip' ? 'dn' : ''); else if (m.revive) { var dn = ['hero', 'friend'].filter(function (k) { return U[k].dataset.out === '1'; })[0] || who; num(dn, '復活！', 'heal'); if (U[dn].dataset.out === '1') { U[dn].dataset.out = ''; U[dn].classList.remove('out'); U[dn].classList.add('idle'); pose(U[dn], 'idle'); } $('.bar i', P[dn]).style.width = m.revive * 100 + '%'; }
          await T.wait(450); pose(u, 'idle'); continue;
        }
        mpBar(who, X); if (paid(m)) await moveName(m.name);
        var c = center(u), f = center(U.enemy), dx = f[0] - c[0] - f[2] * 0.42, big = m.pow >= 26, hits = Math.min(4, 1 + Math.floor(m.pow / 24));
        if (m.type) { await T.anim(u, [{ transform: 'none' }, { transform: 'translateX(12%)' }, { transform: 'none' }], 160); await magic(who, m.type, tier(m)); }
        else if (m.kind === 'magic') await magic(who, 'li', tier(m));
        else { await lunge(u, dx, 260); slash('enemy', big); for (var z = 1; z < hits; z++) { await T.wait(110); slash('enemy', z % 2); Sound.play('hit'); } }
        var tmh = e[3] === 'tame'; if (tmh) { U.hero.classList.remove('tmd'); big = true; T.anim(ar, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.5)', offset: 0.25 }, { filter: 'brightness(1)' }], 450); }   // ためた力が当たった手ごたえ
        var rt = rate(m.type, type); if (rt === 1 && !m.type && m.kind !== 'magic' && who === 'hero' && B.hero.s.wt && R.beats[B.hero.s.wt] === type) rt = 2; Sound.play(big ? 'big' : 'hit'); shake('enemy', big); num('enemy', e[2], (rt > 1 ? 'up' : rt < 1 ? 'dn' : '') + (tmh ? ' tmn' : ''), tmh ? 'ためた力！' : pw === true ? 'パワーアップ！' : rt > 1 ? '効果ばつぐん！' : rt < 1 ? '効果いまひとつ' : ''); foeHp = GameRules.foeLeft(R, B, foeHp, e[2]); pw = 0; delete B.pw; $('.bar i', P.enemy).style.width = Math.max(0, foeHp / B.enemy.s.hp * 100) + '%';
        await T.wait(170); if (!m.type && m.kind !== 'magic') home(u, dx); await T.wait(170); pose(u, 'idle');
      }
    }
    function tier(m) { return m.pow >= 55 ? 3 : m.pow >= 26 ? 2 : 1; }                    // わざの見た目の大きさ
    function mpBar(k, X) { var u = (X || B)[k], b = $('.bar.mp i', P[k]); if (b) b.style.width = u.mp / Math.max(1, u.s.mp) * 100 + '%'; }
    // 問題をまちがえた番：「はずれ」「ミス！」とは出さない（本人 2026-12-30）。相手には当てず、ねらい直して、2人のうち もう1人が そばではげます。強くなる・ためる の印は出さない（tameru.js の「ためる」と まちがえないように）
    async function again1(who) {
      var u = U[who], k = who === 'hero' ? 'friend' : 'hero', v = B[k].hp > 0 && U[k]; Sound.play('put'); num(who, MOU + 'もう1かい！', 'mou');
      if (v) T.anim(v, [{ transform: 'none' }, { transform: 'translateY(-12%)' }, { transform: 'none' }, { transform: 'translateY(-7%)' }, { transform: 'none' }], 620);
      await T.anim(u, [{ transform: 'none' }, { transform: 'translateX(9%)', offset: 0.35 }, { transform: 'translateX(9%)', offset: 0.6 }, { transform: 'none' }], 700); await T.wait(200);
    }
    function B2hp(k, h) { var u = B[k], v = Math.min(u.s.hp, u.hp + Math.round(u.s.hp * h)); $('.bar i', P[k]).style.width = v / u.s.hp * 100 + '%'; }
    // よける（時間の制限なし）：攻撃が来る所を先に見せ、ほかの所を選ぶ。待っていても何も起きない
    function pickSafe() {
      return new Promise(function (ok) {
        say.style.display = 'none'; var bad = Math.floor(Math.random() * 3), t0 = Date.now();
        cmd.innerHTML = '<div class="hd"><span class="grow">赤い所はあぶない！</span></div><div class="sfn">どこによける？ ゆっくりでいいよ。</div><div class="sfe">' + ['左', 'まん中', '右'].map(function (n, i) { return '<button data-sf="' + i + '" class="' + (i === bad ? 'ng' : '') + '"><i aria-hidden="true">' + (i === bad ? '💥' : '👣') + '</i>' + n + '</button>'; }).join('') + '</div>';
        T.onFrame = function () { if (me !== scene) fin(false); };
        function fin(j) { T.onFrame = null; ok(j); }
        on('[data-sf]', function (b) { if (T.paused || Date.now() - t0 < 350) return; fin(+b.dataset.sf !== bad); }, cmd);   // 前の画面からの続けて押しは数えない
      });
    }
    function timing() {                      // よける：わが かさなったら おす
      if (s.opt.wait) return pickSafe();
      return new Promise(function (ok) {
        say.style.display = 'none'; var q = C.dodgeTime(s, B), len = q[0] + Math.random() * (q[1] - q[0]), w = q[2], t0 = T.now, o = el('<div class="tim"><b>円が重なったらタップ！</b><div class="rg"><i></i><u></u></div></div>'), u = $('u', o), end = false; ar.appendChild(o); cmd.innerHTML = '<div class="hd"><span class="grow">よけるタイミングをねらえ！</span></div>';
        function hot() { return Math.abs(T.now - t0 - len) <= w; }
        function fin(j) { if (end) return; end = true; T.onFrame = null; cmd.removeEventListener('pointerdown', tap); document.removeEventListener('keydown', key); o.remove(); ok(j); }
        function tap(e) { if (T.paused || (e.target.closest && e.target.closest('#ps,#bt'))) return; e.preventDefault(); if ((T.now - t0) / len < 0.5) return; fin(hot()); }   // まるが大きいうちの連打は数えない
        function key(e) { if (me !== scene) return document.removeEventListener('keydown', key); if (e.key === ' ' || e.key === 'Enter') tap(e); }
        T.onFrame = function () { if (me !== scene) return fin(false); var p = (T.now - t0) / len; u.style.transform = 'scale(' + Math.max(0.55, 2.6 - 1.6 * p) + ')'; var h = hot(); if (h !== o.classList.contains('hot')) { o.classList.toggle('hot', h); $('i', o).textContent = h ? 'タップ' : ''; if (h) { $('b', o).textContent = '今だ！'; Sound.play('get'); } } if (T.now - t0 > len + w) fin(false); };
        o.addEventListener('pointerdown', tap); cmd.addEventListener('pointerdown', tap); document.addEventListener('keydown', key);
      });
    }
    // うけた結果の ことば。漢字を書く画面と、そのあとの攻撃の間で 同じ物を見せる
    function per(v) { return v ? Math.round(v * 100) + '%' : '0'; }
    function guardWord(q) { var v = R.guard[q]; return v >= 1 ? { t: 'つぎは ガード！', s: 'ダメージを うける', c: 'd' } : q === 'c' ? { t: 'すこし ガード', s: 'ダメージ ' + per(v), c: 'c' } : { t: q === 'a' ? 'すごい ガード！' : 'ガード せいこう！', s: 'ダメージ ' + per(v) + (q === 'a' ? '・MP かいふく' : ''), c: 'a' }; }
    function result(w) { cmd.innerHTML = '<div class="wz st ' + w.c + '"><b>' + w.t + '</b><span>' + w.s + '</span></div>'; }
    // 単語を読み上げる（端末の声。音を消しているときと、声の無い端末では出さない）
    function speaker(w) { return Yomi.ok() ? function () { Yomi.say(w); } : null; }
    // 相手の攻撃：漢字を1字書いて受ける（下のボタンで「よける」に替えられる）。engine.js に渡す { guard, just } を返す
    async function defend() {
      var hb = himaB(); if (hb && C.adv(s)) return { guard: 'b', nq: 1 };   // hb＝紙で もらった時間の戦い。計算などの問題は出さず、受ける番の漢字・ひらがなだけ、ふだんと同じ決まりで書く（本人 2026-12-31「手書きはあったほうがいい」「戦いの攻撃」）
      if (C.restQ(s, B, 'grd', rk === 'legend')) { save(); return { guard: R.rest.guard, nq: 1 }; }
      T.speed(1); var fin = !hb && !C.adv(s) && hwFin(), hold5 = C.adv(s) || fin, fk = !hold5 && C.kamiOn(s) ? await fukuNext(lastKan, hb) : null; if (me !== scene) return null; var only = !hold5 && !fk && C.kamiOn(s);   // fk＝今日の復習（漢字・ひらがな・計算）。only＝復習が終わったので、紙の問題で受ける
      var wd = fk ? fk.wd : only || hold5 ? null : C.kanaWord(s, KW, today()), nx = fk ? fk.nx || {} : wd || only || hold5 ? {} : C.writeNext(s, WORDS, KAN, today(), lastKan), kw = nx.kw, x = nx.x, big = B.next === 'big', mv = GameRules.foeMove(R, B, B.next), dm = R.guard; if (x) lastKan = x.k;
      say.style.display = ''; say.className = 'say' + (big ? ' big' : ''); say.textContent = (mv ? mv.name : big ? '大技' : '攻撃') + '！'; Sound.play('charge'); await T.anim(U.enemy, [{ transform: 'none' }, { transform: 'scale(1.07)' }, { transform: 'none' }], 420); if (me !== scene) return null;
      if (C.adv(s)) { var g5 = await smallBox(cmd, { done: function (r) { var e = C.quizDone(s, null, 0, r, true, today()); xpQ += e; save(); return { exp: e, say: r.right ? 'ガードできた！' : '少しガードできた', ms: 600, big: r.right }; } }); return g5 && me === scene ? { guard: g5.right ? 'a' : 'c' } : null; }
      // 宿題がある間：漢字を書く代わりに、紙の問題で受ける（宿題の数をふやさない）
      if (fin) return { guard: 'b', nq: 1 }; var hw7 = fk || hb ? null : hwq(), hz = fk ? fk.z || null : hb ? null : hw7 || kamiAny(true); if (fk) C.fk.did(s, today(), fk.t, !!x && C.kanjiNew(s, x.k));   if (only && !hz) return { guard: 'b', nq: 1 };   // 復習の漢字は、宿題がある間も書く（攻撃＝宿題、受ける＝復習。本人 2026-12-29）
      if (hz) {
        if (hw7) hwWas = true; var g7 = await quizBox(cmd, { sub: 'pk', step: hz.id, x: hz.x, noe: !!B.lamp, alt: C.mustWrite(s) ? '' : 'よける', head: hz.h || '答えて ガード！', done: function (r) { var e = C.subDone(s, r, today()); xpQ += e; save(); return { exp: e, say: r.right ? 'ガードできた！' : '少しガードできた', ms: 600, big: r.right }; } }); if (me !== scene) return null;
        C.guarded(s, !g7); hwFin(); return g7 ? { guard: g7.right ? 'a' : 'c' } : { guard: 'dodge', just: await timing() };
      }
      // なぞりも外れた：この1回は書かずに、できている計算で受ける。その次は、また なぞりから
      var wt = wd ? 'kn' : 'kj'; if (C.wm(s, wt) > 2) { s.wm[wt] = 2; if (hb) { save(); return { guard: 'b', nq: 1 }; } var g6 = await quizBox(cmd, { step: C.askStep(s, B.lamp ? null : B, today(), true), head: 'ガードしよう', done: function (r) { var e = C.quizDone(s, null, 0, r, true, today()); xpQ += e; save(); return { exp: e, say: r.right ? 'ガードできた！' : '少しガードできた', ms: 600, big: r.right }; } }); return g6 && me === scene ? { guard: g6.right ? 'b' : 'c' } : null; }
      var nz = !wd && x && C.kanjiNew(s, x.k) && C.nazo(s) && !C.trace(s, wt), tr = nz || C.trace(s, wt), must = C.mustWrite(s), ez = must || tr || C.wm(s, wt) > 0, soft = function (q) { return ez && q === 'd' ? 'c' : tr ? 'b' : q; };   // tr＝なぞり書き（続けて外れた子）
      Bgm.hush(true); var r = await Write.ask({ saw: sawJi, x: x, trace: tr, hint: R.kanji.hint, first: x && C.kanjiNew(s, x.k), hide: !wd && C.ansMode(s) === 'self', cue: x && C.kanjiCue(s, x), tell: teller(), list: wd ? wd.list : kw && kw.list, word: kw && kw.w, pic: wd && wd.pic, say: wd && speaker(wd.word), all: wd ? ALLW : ALLK, T: T, play: Sound.play, unlock: Sound.unlock, big: big, head: 'てきの ' + (mv ? mv.name : big ? 'おおわざ' : 'こうげき') + '！', aim: tr ? 'なぞって ガード！' : must ? 'こんどは かいて ガード！' : wd ? 'きれいに かいて ガード！' : 'じぶんで かいて ガード！', rule: tr ? [['かけた', per(dm.b), 'b'], ['もう1かい', per(dm.c), 'c']] : [['きれい', per(dm.a), 'a'], ['かけた', per(dm.b), 'b'], ['ヒント', per(dm.c), 'c'], ['もう1かい', per(dm[soft('d')]), 'd']], alt: must ? '' : 'よける', after: function (g, pk) { return guardWord(soft(!x ? { good: 'a', ok: 'b', rough: 'c', miss: 'd' }[g] : C.kanjiRank(s, { g: g, k: x.k, peek: pk }))); } }); Bgm.hush(false); if (me !== scene) return null;
      C.guarded(s, r.g === 'alt'); if (r.g === 'alt') return { guard: 'dodge', just: await timing() };
      if (!nz) C.wrote(s, wt, r, tr); if (tr) { r.trace = r.peek = true; (r.list || []).forEach(function (a) { a.trace = a.peek = true; }); }
      if (wd) note4('kana', GameSave.id(), today(), wd, r); else if (kw) logWord(r); else note4('kanji', GameSave.id(), today(), x, r, C.kanjiNew(s, x.k)); var k = wd ? C.kanaDone(s, r, today()) : kw ? C.kanjiWordDone(s, r, today()) : C.kanjiDone(s, r, today()); if (k.rank === 'a' || k.rank === 'b') C.taleAdd(s, 'kanji'); xpK += k.exp; save(); goatPut(); return { guard: soft(k.rank), word: !!kw };
    }
    // 途中で終わる：勝ちや負けが決まったあとの演出中なら、その結果を先に記録へ入れる
    var G1 = null, L1 = null, hwWas = false;   // hwWas＝この戦いで宿題の問題を出した
    function take() { if (G1) return G1; delete s.live; G1 = C.win(s, n, id, wild, B); C.kiro(s, today(), 'w'); if (B.hk) { C.kiro(s, today(), 'wh'); if (!B.aut) C.eggKachi(s, today()); } G1.egg = B.hk && B.aut ? '' : C.eggDrop(s, id, today()); if (hwWas) s.ow.w = (s.ow.w || 0) + 1; if (B.lamp) { s.boss[id] = { ok: B.lamp.ok, n: B.lamp.asked, win: 1 }; log('boss', id); } if (!wild) { if (idx + 1 < foes.length) s.run[n] = { i: idx + 1, foes: foes }; else C.clearNode(s, n); } return G1; }
    function drop() { if (L1) return L1.n; delete s.live; if (B.flee) { C.flee(s, B); log('flee', null, id); C.keepHp(s, B); L1 = { n: 0 }; return 0; } if (B.lamp) s.boss[id] = { ok: B.lamp.ok, n: B.lamp.asked }; L1 = { n: C.lose(s, n, wild, B, id) }; if (wild) log('wild', null, id); else log('lose', n, id); C.heal(s); s.pos = innPos(); return L1.n; }
    quit = { get say() { return B.over || B.flee ? 'ここまでの記録は、残るよ。' : 'この戦いの途中から、<br>また続けられるよ。'; }, f: function () { ro.disconnect(); if (G1 || L1) return; if (B.over === 'win') { C.keepHp(s, B); take(); } else if (B.over || B.flee) drop(); quiet = 0; } };
    function keepBoss() { if (B.lamp) s.keepB = { id: id, ok: B.lamp.ok, hp: B.enemy.hp / B.enemy.s.hp, ren: B.ren }; }
    function hard() { if (!AU && (misses >= R.takibi.miss || B.saved >= 2)) Takibi.mark(); }   // うまくいかない戦いの後（にげた時も）は、地図でたき火
    function leave() { tojiru(); hard(); Dougu.owari(R, s, B); if (!B.over) { C.keepHp(s, B); keepBoss(); } C.unfuse(s, B); quiet = 0; ro.disconnect(); var t = ran(n, idx, wild); field(); ranSay(t); return 'left'; }
    // HPが0になった時：仲間が前へ出てかばい、2人とも回復して、同じ戦いが続く（数は rules.json の kabau）
    async function kabau(up) {
      var f = center(FU), h = center(HU), dx = h[0] - f[0] + h[2] * 0.35; cmd.innerHTML = '<div class="wz st a"><b>' + esc(C.nameOf(s, s.friend)) + 'がかばった！</b><span>HPが回復！ 続けて戦おう！</span></div>'; Sound.play('guard');
      await T.anim(FU, [{ transform: 'none' }, { transform: 'translate(' + dx / 2 + 'px,-18%)', offset: 0.5 }, { transform: 'translateX(' + dx + 'px)' }], 420, { fill: 'forwards' }); if (me !== scene) return; pose(FU, 'joy'); guardRing('hero', 'a'); Sound.play('heal');
      num('hero', '＋' + up[0], 'heal', '回復'); num('friend', '＋' + up[1], 'heal', '回復'); bars(B); await T.wait(1300); if (me !== scene) return; home(FU, dx); pose(FU, 'idle'); pose(HU, 'idle'); s.saved = { d: today(), n: (s.saved && s.saved.d === today() ? s.saved.n : 0) + 1, t: Date.now() };   // s.saved＝今日かばった回数（問題をやさしくする合図に使える）
    }
    async function foeTurn(ev, act) {
      var hits = ev.filter(function (e) { return e[0] === 'enemy'; }), sv = ev.filter(function (e) { return e[1] === 'kabau'; })[0]; if (!hits.length) return; var u = U.enemy;
      if (hits[0][1] === 'sleep') { say.style.display = ''; say.className = 'say'; say.textContent = '眠っている…'; await T.wait(500); return; }
      if (hits[0][1] === 'sup') { var sm = GameRules.find(R.moves, hits[0][2]); say.style.display = 'none'; pose(u, 'joy'); await moveName(sm.name); Sound.play(sm.heal ? 'heal' : sm.shield ? 'guard' : 'charge'); num('enemy', sm.heal ? '＋' + hits[0][3] : sm.shield ? '守り' : 'パワーアップ', sm.heal ? 'heal' : 'up', sm.heal ? '回復' : ''); foeHp = B.enemy.hp; bars(B); await T.wait(650); pose(u, 'idle'); return; }
      if (hits[0][1] === 'charge') { Sound.play('charge'); say.style.display = ''; say.className = 'say chg'; say.textContent = 'ググググ…'; await T.anim(u, [{ transform: 'none', filter: 'brightness(1)' }, { transform: 'scale(1.12)', filter: 'brightness(1.5)' }, { transform: 'scale(1.04)', filter: 'brightness(1.2)' }], 620); return; }
      var mv = GameRules.find(R.moves, hits[0][4]), big = hits[0][1] === 'big', tg = hits.length > 1 ? 'friend' : hits[0][3], c = center(u), f = center(U[tg]), dx = f[0] - c[0] + c[2] * 0.4; pose(u, 'attack'); say.style.display = 'none'; if (mv) await moveName(mv.name);
      if (big) { await T.anim(u, [{ transform: 'none' }, { transform: 'scale(1.18)' }], 200); }
      await lunge(u, dx, big ? 300 : 260);
      hits.forEach(function (h) {
        var k = h[3], d = h[2]; if (k === 'hero' && d && B.hero.s.res === B.enemy.type) gearPop(s.hero.o, 1); if (h[5]) { num('enemy', h[5], 'up', 'はね返した！'); slash('enemy', false); foeHp = B.enemy.hp; }
        if (act.guard === 'dodge' && act.just) { Sound.play('dodge'); num(k, d, 'dg', 'よけた！'); pose(U[k], 'dodge') || pose(U[k], 'joy'); T.anim(U[k], [{ transform: 'none' }, { transform: 'translate(3%,-34%) rotate(-14deg)', offset: 0.3 }, { transform: 'translate(3%,-34%) rotate(-14deg)', offset: 0.6 }, { transform: 'none' }], 760).then(function () { if (!B.over) pose(U[k], 'idle'); }); }
        else { var gd = act.guard && act.guard < 'd'; if (gd) { Sound.play('guard'); if (k === 'hero') T.wait(420).then(function () { if (!B.over && U.hero.dataset.out !== '1') pose(U.hero, 'idle'); }); guardRing(k, act.guard); if (k === 'hero' && B.hero.s.gd) gearPop(s.hero.s, 0); num(k, d, 'dn', d ? 'ガード！' : 'かんぺきガード！'); } else { Sound.play(big ? 'big' : 'hit'); num(k, d, k === 'friend' && rate(type, C.mon(s.friend).type) > 1 ? 'up' : '', act.guard === 'dodge' ? 'おしい！' : k === 'friend' && rate(type, C.mon(s.friend).type) > 1 ? '効果ばつぐん！' : ''); slash(k, big); burst(k, big); shake(k, big); } }
      });
      if (big && !(act.guard && act.guard < 'd')) T.anim(ar, [0, -5, 5, -4, 3, 0].map(function (v) { return { transform: 'translate(' + v + 'px,' + (-v / 2) + 'px)' }; }), 300);
      if (sv) { var low = C.copy(B); low.hero.hp = Math.max(0, B.hero.hp - sv[2][0]); low.friend.hp = Math.max(0, B.friend.hp - sv[2][1]); bars(low); } else bars(B); await T.wait(260); home(u, dx); pose(u, 'idle'); await T.wait(act.guard ? 760 : 240);
      if (sv) await kabau(sv[2]);
      if (FZ && (B.hero.hp <= 0 || B.friend.hp <= 0)) await ungattai();
      ['hero', 'friend'].forEach(function (k) { if (B[k].hp <= 0 && U[k].dataset.out !== '1') { U[k].dataset.out = '1'; U[k].classList.add('out'); U[k].classList.remove('idle'); pose(U[k], 'out'); num(k, 'たおれた', 'dn'); } });
    }
    var missed = false, misses = 0, renNow = false;                         // 前の攻撃が はずれた
    // ちからをためる（js/tameru.js）。ためた力は B.tame に残り、次に正解した攻撃で使う
    async function tame() {
      var K = R.tame, k = boss ? K.boss : K.n; T.speed(1); cmd.innerHTML = '<div class="hd"><span class="grow">まるに合わせて、ゆっくり いきをしよう</span></div>'; Bgm.hush(true);
      var r = await Tameru.run({ box: ar, T: T, n: k.breath, sec: K.in, out: K.out, pic: boss ? $('img', U.friend).src : HA.idle, live: function () { return me === scene; }, say: function (t) { if (s.opt.sound && Yomi.ok()) Yomi.say(t); }, play: Sound.play }); if (me !== scene) return; Bgm.hush(false); if (!r) return;
      B.tamed = 1; B.tame = k.hit; keep(); save(); U.hero.classList.add('tmd'); pose(U.hero, 'joy'); Sound.play('big'); num('hero', 'ちからが たまった！', 'up', '次の攻撃'); await T.wait(900); pose(U.hero, 'idle');
    }
    // 手をえらぶ
    function tlN() { return R.tools.list.reduce(function (n, t) { return n + C.toolN(s, t.id); }, 0); }   // 持っている道具の数
    function choose(who, first) {
      return new Promise(function (ok) {
        var fb = null, tb = null, rb = null, u = B[who], list = C.movesOf(s, who).map(function (m) { var c = GameRules.mpCost(u.s, m, R), t = m.type || (who === 'hero' && m.kind !== 'magic' ? u.s.wt : ''); return { id: m.id, n: m.name, br: m.br, ic: m.type ? blk(m.type) : '<i class="mic" aria-hidden="true">' + (m.heal ? '💚' : m.kind === 'magic' ? '✨' : '⚔️') + '</i>', d: m.pow ? '威力 ' + m.pow : eff(m), rt: m.pow && t ? (m.type ? rate(t, type) : R.beats[t] === type ? 1.25 : 1) : 1, c: c, off: c > u.mp }; });
        if (who === 'hero' && B.fuse && !B.fuse.used && B.fuse.left > 0 && B.friend.hp > 0) { var fm = B.fuse.move; if (list.length > 4) list.splice(1, 1); list.unshift({ id: 'fuse', n: fm.name, br: fm.br, ic: blk(ftype), d: '必殺技 威力 ' + fm.pow, rt: Math.max(1, rate(ftype, type)), c: 0, hot: true }); }   // 合体中に1回だけ
        if (who === 'hero' && fusing && C.canFuse(s, B)) { fb = el('<button class="fub">合体！</button>'); ar.appendChild(fb); fb.addEventListener('click', function () { Sound.unlock(); Sound.play('get'); $$('button', cmd).forEach(function (x) { x.disabled = true; }); fin('gattai'); }); }
        if (who === 'hero' && Tameru.can(B, R.tame)) { tb = Tameru.button(function () { Sound.unlock(); Sound.play('get'); $$('button', cmd).forEach(function (x) { x.disabled = true; }); fin('tame'); }, boss || missed || B.hero.hp < B.hero.s.hp * 0.4); ar.appendChild(tb); }   // ふだんは小さい印だけ。ボス・はずれた後・HPが少ない時は大きく
        if (who === 'hero' && C.canRen(s, B)) { rb = naka().btn(U, !!fb); ar.appendChild(rb); rb.addEventListener('click', function () { Sound.unlock(); Sound.play('get'); $$('button', cmd).forEach(function (x) { x.disabled = true; }); fin('renkei'); }); var RB = rb, see = function () { return naka().fu.demo(ar, U, RB); }; naka().fu.help(RB, function () { tk().off(); see(); }); if (first && !au() && !setsu && Tsukau.mada(s, 'ren', today())) { setsu = true; Tsukau.shown(s, 'ren', today()); save(); see().then(function () { if (RB.isConnected && me === scene) tk().point('ren', RB); }); } }   // 連携わざ：ハートが全部たまって、おなかがすいていない時に1回
        var kb = null, ko; if (C.swapOk(s, B)) (function () {
          var tip = C.swapTip(s, B), foe = { src: MA.wild, hit: MA.hit, flip: U.enemy.classList.contains('flip') }; kb = kt().btn(tip); ar.appendChild(kb); ko = new ResizeObserver(function () { if (kb && kb.isConnected) kt().put(kb, P.friend, P.enemy); }); ko.observe(P.friend); ko.observe(ar); kt().put(kb, P.friend, P.enemy); P.friend.classList.add('ko-on');
          var go = async function () { if (T.paused || !kb || kb.dataset.go) return; Sound.unlock(); Sound.play('tap'); kb.dataset.go = 1; tk().off(); var V = $('.ko-d,.fu-v', ar); if (V) V.click(); cmd.inert = ar.inert = true; var id = await kt().pick(B, foe); cmd.inert = ar.inert = false; if (me !== scene || B.over) return; if (!id) { if (kb) delete kb.dataset.go; return; } $$('button', cmd).forEach(function (x) { x.disabled = true; }); kesu(); Tsukau.kekka(s, 'kou', today(), true); tk().use('kou'); if (await koutai(id)) ok(choose(who, false)); else if (me === scene) ok(choose(who, false)); };
          kb.addEventListener('click', go); P.friend.onclick = go;
          // この相手に強い子がいるのに替え方を知らない子へ：見本は1日1回、あとは光る印だけ（遊びを止めない）。ほかの説明と同じ戦いでは出さない
          if (tip && first && !au() && !setsu && Tsukau.mada(s, 'kou', today()) && Tsukau.rec(s, 'kou').d !== today()) { setsu = true; Tsukau.shown(s, 'kou', today()); save(); kt().demo(ar, s.friend, tip, foe).then(function () { if (kb && kb.isConnected && !kb.dataset.go && me === scene) tk().point('kou', kb); }); }
        })();
        function kesu() { if (tk().on('dg')) tk().off(); if (kb) { ko.disconnect(); if (tk().on('kou')) tk().off(); var W = $('.ko-d', ar); if (W) W.click(); kb.remove(); kb = null; P.friend.onclick = null; P.friend.classList.remove('ko-on'); } if (rb) { tk().off(); var V = $('.fu-v', ar); if (V) V.click(); if (rb.q) rb.q.remove(); rb.remove(); } if (fb) fb.remove(); if (tb) tb.remove(); } function fin(v) { kesu(); ok(v); }
        cmd.innerHTML = '<div class="hd"><span class="grow">' + (who === 'hero' ? esc(s.hero.name) : esc(C.nameOf(s, s.friend))) + 'は<span class="dsu">どうする？</span></span>' + (who === 'hero' ? '<button id="tl" aria-label="道具"' + (tlN() ? '' : ' class="usu"') + '><img src="' + ART.item.pot + '" alt=""><span>道具</span><i class="tln noruby">' + tlN() + '</i></button>' : '') + '<span class="mpn">MP ' + u.mp + '<small>／' + u.s.mp + '</small></span></div><div class="g4' + (list.length > 4 ? ' m5' : list.length === 3 ? ' m3' : '') + '">' + list.map(function (m) { return '<button data-m="' + m.id + '"' + (C.adv(s) ? ' data-yo="' + esc(m.n) + '"' : '') + (m.off ? ' disabled' : '') + (m.hot ? ' class="hot"' : '') + '>' + (m.rt > 1 ? '<i class="efb up noruby">効果ばつぐん</i>' : m.rt < 1 ? '<i class="efb dn noruby">いまひとつ</i>' : '') + '<span class="in1">' + m.ic + '<span' + (m.n.length > 7 && m.n.indexOf('ノ') < 0 ? ' class="ln"' : '') + '>' + (m.br ? m.n.slice(0, m.br) + '<wbr>' + m.n.slice(m.br) : m.n.replace(/ノ(?=.{3})/, 'ノ<wbr>')) + '</span></span><small class="ms">' + m.d + (m.hot ? '' : '<b' + (m.off ? ' class="no"' : '') + '>MP ' + m.c + '</b>') + '</small></button>'; }).join('') + '</div>';
        T.speed(1); on('[data-m]', function (b) { $$('button', cmd).forEach(function (x) { x.disabled = true; }); fin(b.dataset.m); }, cmd); on('#tl', async function () {
          var hint = DW; DW = null; tk().off(); if (!tlN()) return mise().dame();   // 持っていない時も押せて、わけが絵と声で出る
          var pk = mise().pick(R.tools.list.map(function (t) { var w = C.toolWhy(s, B, t.id); return { id: t.id, no: w === 'none', off: w === 'none' ? s.small ? 'もって いない' : '持っていない' : w ? t.rate || t.mp ? s.small ? 'まんタン' : '満タン' : s.small ? 'つかっているよ' : '使用中' : '' }; }).sort(function (a, b) { return a.no - b.no; })); if (hint) tk().point('dg2', document.querySelector('.pck [data-g="' + hint.id + '"]')); var id = await pk; tk().off(); if (!id || me !== scene || B.over) return; var t = C.tool(id), k = ''; if (t.rate || t.mp) { k = await mise().dare(id, dareL(t, B.hero, B.friend, 'friend')); if (!k || me !== scene || B.over) return; } var r = C.toolUse(s, B, id, k); if (!r) return; Dougu.tsukau(s, B); keep(); save(); Sound.play(t.shield ? 'guard' : t.up ? 'charge' : 'heal');
          ['hero', 'friend'].forEach(function (k) { if (t.rate && r[k][0]) num(k, '＋' + r[k][0], 'heal', '回復'); else if (t.mp && r[k][1]) num(k, '＋' + r[k][1], 'heal', 'MP'); else if (t.shield) num(k, '守り', 'heal', 'ダメージ軽減'); else if (t.up && k === 'hero') num(k, 'パワーアップ', 'up', '次の攻撃'); }); bars(B); kesu(); ok(choose(who, first));
        }, cmd);
        // 道具のお知らせ：使うとよい道具を持っている時だけ、太陽神が言って、道具のボタンが光る（ほかの説明が出ている時は出さない）
        var DW = null; if (who === 'hero' && !au() && !tk().on() && !setsuNow() && (DW = Dougu.ima(C, R, s, B, boss || !!mid || !!rk))) { var dx = Dougu.bun(s, DW, s.small); Dougu.dasu(s, B, DW); keep(); save(); tk().tell({ box: ar, src: TY.obi(9), t: dx.t, y: dx.y, b: DW.id ? $('#tl', cmd) : null, sec: 15 }); }
        function setsuNow() { return !!$('.fu-v,.ko-d', ar); }
        on('[data-x]', function () { $$('button', cmd).forEach(function (x) { x.disabled = true; }); fin('run'); }, cmd);
      });
    }
    ar.addEventListener('click', function (e) { if (busy && !moe && !e.target.closest('button') && !$('.tim', ar) && !cmd.classList.contains('yom')) T.speed(3); });
    cmd.addEventListener('click', function (e) { if (busy && !moe && !e.target.closest('button') && !$('.tim', ar) && !cmd.classList.contains('yom')) T.speed(3); });   // ボタンを押した指では早送りしない
    if (AU && !boss) { var am = el('<button id="am" class="go">自分でやる</button>'); ar.appendChild(am); am.addEventListener('click', function () { AU = null; T.speed(1); Sound.play('tap'); am.remove(); }); }   // オートの戦いを止める。次の技から自分で選ぶ
    on('#ps', async function () { if (T.paused) return; T.pause(true); Bgm.hush(true); var r; do { r = await ask('ポーズ中' + (C.mon(s.friend).type && type ? wheel(C.mon(s.friend).type, type) : ''), ['つづける', 'ステータス']); if (r === 1) { r = -1; await status(null, { hero: [B.hero.hp, B.hero.mp], friend: [B.friend.hp, B.friend.mp] }); } } while (r === -1 && me === scene); Bgm.hush(!!$('.qz,.qs', cmd)); if (me !== scene) return; T.pause(false); });
    on('#bt', async function () { if (T.paused || B.over) return; T.pause(true); var hs = Bgm.hush(true), r = await ask(boss ? '戦いをやめて、もどる？' : 'にげる？<div class="sub">解いた問題は、残るよ。</div>', ['戦う', boss ? 'もどる' : 'にげる']); if (me !== scene) return; T.pause(false); Bgm.hush(hs); if (r === 1 && !B.over) leave(); });

    names(); bars(B); place(); say.style.display = 'none'; cmd.innerHTML = '<div class="hd"><span class="grow">' + (B0 && !(mid && !mid0) ? '続きから！' : esc(fnm) + 'が現れた！') + '</span></div>' + (foes.length > 1 ? '<div class="sub" style="color:#d9cff2">' + (idx + 1) + '体目／' + foes.length + '体</div>' : '');
    if (mid && !mid0) await T.wait(900); else if (B0) { lamps(); if (B.fuse && B.fuse.left > 0) { await gattai(); if (me !== scene) return 'left'; } else await T.wait(500); }
    else if (boss) { var bi = el('<div class="tim" style="background:rgba(30,16,60,.82)"><img src="' + MA.intro + '" alt="" style="width:min(80%,60vh)"><b>ボス ' + esc(C.nameOf(s, id)) + '</b></div>'); ar.appendChild(bi); Sound.play('charge'); await T.anim($('img', bi), [{ transform: 'scale(.7)' }, { transform: 'scale(1)' }], 1500); bi.remove(); }
    else if (rk) await rareIn();
    else { Sound.play('get'); if (gs) { var gb = el('<div class="rbn guest">' + gs + 'の島から来た！</div>'); ar.appendChild(gb); T.anim(gb, [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .85 }, { opacity: 0 }], 1700).then(function () { gb.remove(); }); }   // 前の島の、まだ会っていない子
      if (hwq()) { var hg = el('<div class="hgo"><b>バトル<br>スタート！</b></div>'); ar.appendChild(hg); T.anim(hg, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)', offset: .25 }, { opacity: 1, transform: 'scale(1)', offset: .8 }, { opacity: 0, transform: 'scale(1)' }], 1100).then(function () { hg.remove(); }); } await T.anim(U.enemy, [{ transform: 'translateX(60%)' }, { transform: 'none' }], 420); await T.wait(gs ? 1400 : 300); }
    // レア・特別・伝説の子が出たとき：光の中から出て、札で知らせる
    async function rareIn() {
      var w = RANK[rk], c = center(U.enemy), z = c[2] * 1.5, d = el('<div class="rry ' + rk + '" style="left:' + (c[0] - z / 2) + 'px;top:' + (c[1] - z / 2) + 'px;width:' + z + 'px;height:' + z + 'px"></div>'), b = el('<div class="rbn ' + rk + '">' + w + '</div>'); ar.appendChild(d); ar.appendChild(b); Sound.play('charge');
      T.anim(d, [{ opacity: 0, transform: 'scale(.3) rotate(0)' }, { opacity: 1, transform: 'scale(1) rotate(60deg)', offset: 0.5 }, { opacity: 0, transform: 'scale(1.2) rotate(120deg)' }], 1900).then(function () { d.remove(); });
      await T.anim(U.enemy, [{ filter: 'brightness(0)', transform: 'scale(.8)' }, { filter: 'brightness(0)', transform: 'scale(1)', offset: 0.6 }, { filter: 'brightness(1)', transform: 'none' }], 1000); Sound.play('friend'); await T.wait(900); b.remove();
    }
    if (!C.adv(s)) await once('quiz', A.story.quiz); if (me !== scene) return 'left'; Bgm.play(boss ? 'boss' : 'battle'); var lastKan = '';
    // 宿題がある間の戦い：この戦いの問題は、攻撃も受ける時も紙から出す。途中で全部終わったら、問題を足さず、次の攻撃で必ず倒せる
    // 紙で解いてある問題を1つ、太陽神が燃やして力にする。1回の戦いで1回だけ（はじめの攻撃）。記録には数えない
    var moe = false;   // 紙が燃える所を見せている間（はじめの3回は、さわっても早送りしない）
    async function moyasu() {
      var q = B.mo || !$('.ygi img', ar) ? null : tokiQ(); if (!q) return; B.mo = 1; busy = true; moe = mitaN('moya') < Story.kai; T.speed(1); cmd.innerHTML = '<div class="hd"></div>'; var g = $('.ygi', ar), l = ['hero', 'friend'].filter(function (k) { return B[k].hp > 0; }); 
      try { await TY.moyasu({ box: ar, q: KY(q[0]), kao: $('img', g), load: load, me: function () { return me === scene; }, snd: function (k) { Sound.play(s.opt.calm && k === 'charge' ? 'put' : k); }, from: center(U.enemy), to: l.map(function (k) { var c = center(U[k]); return [c[0], c[1], c[2]]; }), hit: function (i) { var u = U[l[i]]; pose(u, 'joy'); T.anim(u, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.7)', offset: 0.3 }, { filter: 'brightness(1)' }], 700); } }); if (me === scene) mitaT('moya'); } catch (x) { console.error(x); } finally { moe = false; } if (me === scene) { l.forEach(function (k) { pose(U[k], 'idle'); }); }
    }
    function himaB() { return hima() || !!B.hm || !!mtNext() || kara(); }   // 戦いの間に できた紙が読めたら、その紙の問題は ここでは出さず、戦いの後の丸つけへ。B.hm＝遊べる時間のうちに始めた戦い。時間が終わっても、この戦いは問題なしで最後まで
    function hwq() { return !himaB() && !boss && advOk() && hwOn() && C.owNow(s, today()).length ? packAsk(true) : null; }
    function hwFin() { if (!hwWas || C.owNow(s, today()).length || Yomu.left() || more1()) return false; B.enemy.hp = Math.min(1, B.enemy.hp); if (B.mid) B.mid.g = 2; return true; }
    // 地図の敵との戦いが長くならないように：rules.json の meet.most 問に答えたら、次の攻撃で必ず倒せる（12-30。1体に8問・約6分かかっていた）。読まずに押したまちがいは数えない
    function tari() { return !boss && !!wild && (B.qs || 0) >= (R.meet.most || 5) + (mid ? R.chu.more : 0); }   // 受ける番の問題も数える
    function owari5() { if (!tari()) return false; B.enemy.hp = Math.min(1, B.enemy.hp); if (B.mid) B.mid.g = 2; return true; }
    async function solve(use) { gotH = '';
      if (owari5()) { foeHp = B.enemy.hp; bars(B); Sound.play('charge'); T.speed(1); cmd.innerHTML = '<div class="wz st a"><b>とどめだ！</b><span>敵は もう ふらふら。' + (B.friend.hp > 0 ? esc(C.nameOf(s, s.friend)) + 'が、最後の攻撃！' : '最後の攻撃！') + '</span></div>'; await T.wait(800); return me === scene ? {} : null; }
      if (himaB()) { var nt = Yoru.turn() || Rimocon.turn(); if (nt) await nt; if (me !== scene) return null; await moyasu(); if (me !== scene) return null; B.hm = 1; B.qs = (B.qs || 0) + 1; C.himaMark(s, B); if (window.Mezura) Mezura.kazoe(s); B.ask = (B.ask || 0) + 1; if (B.lamp) lamps(); save(); T.speed(1); return {}; }
      if (hwFin() && use.some(function (m) { return m && m.pow; })) { Sound.play('charge'); T.speed(1); cmd.innerHTML = '<div class="wz st a"><b>とどめだ！</b><span>宿題の問題は、全部できた！</span></div>'; await T.wait(800); return me === scene ? {} : null; }
      if (!C.restQ(s, B, 'atk', rk === 'legend')) return solve1(use); save(); Sound.play('charge'); T.speed(1); cmd.innerHTML = '<div class="wz st a"><b>ひらめいた！</b><span>問題なしで当たる！</span></div>'; await T.wait(800); return me === scene ? {} : null;   // 何回かに1回は 問題なし（数は rules.json の rest）
    }
    async function solve1(use) {                 // わざを選んだあとの もんだい。1回目で合えば当たる。ボスでは ランプもつく。当たり方（C.hitOf の物。{}＝当たる、miss＝外れる、weak＝弱く当たる）を返す。画面が変わったら null
      function hitBy(r) { if (renNow && r.again) return { miss: true }; return r.again && use.some(function (m) { return m && m.id === 'fuse'; }) ? { miss: true } : C.hitOf(s, B, r); }   // 合体のひっさつわざは1回だけなので、直した時は使わずに残す
      var L = B.lamp, more = L && L.asked < L.max, hit = use.some(function (m) { return m && m.pow; }), nf = C.nextForm(s, B, today()), hz = hwq(), z = hz || kamiAny(true) || (boss || nf.type ? null : packAsk() || C.mixMake(s, Math.random, QuizKyouka.plain, today())), mx = z && z.b; if (hz) hwWas = true; var r = await quizBox(cmd, { fight: B, sub: mx || undefined, x: z ? z.x : undefined, step: z ? z.id : C.askStep(s, B, today(), fresh-- > 0 || C.weak(s, B)), boss: boss, head: !boss && z && z.h || (mx && mx !== 'pk' ? C.SUBS[mx] : L && L.ok >= L.need ? 'ランプは全部ついた！' : more ? 'ランプをつけろ！ ' + (L.asked + 1) + '／' + L.max : (renNow ? [{ name: R.renkei.name[ftype] }] : use.filter(Boolean)).map(function (m) { return m.name; }).join('＋|').split('|').map(function (x) { return '<span class="nb">' + x + '</span>'; }).join('<wbr>')), flow: [renNow ? naka().fu.pic(U) : (hit ? '当たる' : 'できる') + (more ? '＋ランプ！' : '！')], toku: renNow ? null : { hit: hit, lamp: !!more }, lost: 'もう1かい！ いっしょに見よう', done: function (r) {
        var ok0 = L && L.ok, e = r.sub ? C.subFight(s, B, r, today()) : C.quizDone(s, B, n, r, wild, today()), lit = L && B.lamp.ok > ok0; xpQ += e; gotH = tokuG({}, r.right, e, r.coin); C.paceAdd(s, today(), au(), r.right && !r.hint && !r.eased); if (au()) AU.n++; if (!r.hasty) B.qs = (B.qs || 0) + 1; gauge(); save(); if (L) { lamps(); if (lit) { var v = $$('.lmp svg', P.enemy)[B.lamp.ok - 1]; T.anim(v, [{ transform: 'scale(1)' }, { transform: 'scale(2.2)' }, { transform: 'scale(1)' }], 500); } }
        return { exp: e, weak: hit && !r.right && !!hitBy(r).weak, say: !r.right ? hitBy(r).weak ? '弱い攻撃が当たる！' : r.hasty ? 'よく読めば当たるよ！' : '次の1問で ねらおう！' : lit ? 'ランプがついた！' + (B.lamp.ok >= B.lamp.need ? ' ボスが弱った！' : '') : hit ? '当たった！' : 'できた！', ms: 700, big: r.right };
      } }); if (hz) hwFin(); return me === scene ? hitBy(r) : null;
    }
    // もらった経験値と、次のレベルまで。経験値は問題と漢字に答えた分（勝っても負けても入る）
    function expBox() {
      C.gift(s); var bar = C.bar(s), left = bar.gift ? bar.left : bar.left - (s.hero.bank || 0), dr = C.door(s), up = s.hero.lv > lvS, gf = C.ieNow() ? 0 : (s.hero.gifts || 0) - gfS;
      return '<div class="xpb"><div class="xpt"><span>経験値</span><b>＋' + (xpQ + xpK) + '</b><small>問題 ' + xpQ + (xpK ? '　漢字 ' + xpK : '') + '</small></div><div class="bar exp"><i style="width:' + expS * 100 + '%"></i></div><div class="xpn">' + (up ? '<b class="up">レベルアップ！</b> ' : '') + (gf > 0 ? '<b class="up">ごほうび！ コイン ＋' + gf + (s.hero.giftF ? '・' + s.hero.giftF : '') + '</b> ' : '') + (left > 0 && !dr.open ? '<span class="nb">' + (bar.gift ? '次のごほうび' : 'レベル' + (s.hero.lv + 1)) + 'まで、あと <b>' + left + '</b></span>' : dr.open ? 'ボスに勝とう！' : '問題に正解するとレベルアップ') + '</div></div>';
    }
    function fillExp() { var i = $('.xpb .bar i', cmd), to = C.bar(s).p * 100; if (T.still) { i.style.width = to + '%'; return; } var a = i.style.width; i.style.width = to + '%'; T.anim(i, s.hero.lv > lvS || (s.hero.gifts || 0) > gfS ? [{ width: a }, { width: '100%', offset: 0.5 }, { width: '0%', offset: 0.501 }, { width: to + '%' }] : [{ width: a }, { width: to + '%' }], 900); }
    // ふしぎな玉のパワー（shizu.js）：しずめる画面と同じ輪が、2人の足もとから上がる。輪の奥の半分は体の後ろ、手前の半分は体の前
    async function powerUp() {
      Sound.play('charge'); if (s.opt.sound && Yomi.ok()) Yomi.say('パワーアップ！'); cmd.innerHTML = '<div class="hd"><span class="grow">パワーアップ！</span></div><div class="sub" style="color:#fff">さいしょに当たる わざが、強くなるよ</div>';
      ['hero', 'friend'].forEach(function (k) { if (B[k].hp <= 0) return; pose(U[k], 'joy'); var c = center(U[k]), z = c[2] * 0.8; [0, 1].forEach(function (f) { var d = el('<img src="' + Shizu.src('img/shizu/wa.webp') + '" alt="" style="position:absolute;pointer-events:none;z-index:' + (f ? 4 : 1) + ';left:' + (c[0] - z / 2) + 'px;top:' + (gy(U[k]) - z * 0.3) + 'px;width:' + z + 'px;' + (f ? 'clip-path:inset(50% 0 0 0)' : '') + '">'); ar.appendChild(d); T.anim(d, [{ opacity: 0, transform: 'none' }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.75 }, { opacity: 0, transform: 'translateY(-330%)' }], 1300).then(function () { d.remove(); }); }); });
      await T.wait(1350); if (me === scene) ['hero', 'friend'].forEach(function (k) { if (B[k].hp > 0) pose(U[k], 'idle'); });
    }
    function au() { return !!AU && !boss && !mid; }   // ボス戦は、オート中でも自分で選ぶ
    var setsu = false;   // 説明の見本は、1回の戦いで1つだけ
    var gotH = '', foeHp = B.enemy.hp, lvS = s.hero.lv, expS = C.bar(s).p, gfS = s.hero.gifts || 0, xpQ = 0, xpK = 0;
    if (pw) { await powerUp(); if (me !== scene) return 'left'; }
    // 中ボスのわざ：知っている事を使う短い遊び（chuboss.js）。始まりと、HPが半分になった時の2回。終わると敵のHPがへる
    async function waza() {
      busy = true; say.style.display = 'none'; var g = B.mid.g; await moveName(esc(mid.n) + 'の わざ！'); if (me !== scene) return; Bgm.play('boss');
      var r = await Chu.play(mid.play, g, { boss: MA.wild, small: C.adv(s), still: T.still, say: function (t) { if (s.opt.sound && Yomi.ok()) Yomi.say(t); }, snd: function (k) { Sound.unlock(); Sound.play(k); }, gone: function () { return me !== scene; } }); if (!r || me !== scene) return;
      var d = C.midHit(B, r.ok); foeHp = B.enemy.hp; keep(); cmd.innerHTML = '<div class="hd"><span class="grow">' + esc(mid.ok[g]) + '</span></div>'; if (s.opt.sound && Yomi.ok()) Yomi.say(mid.ok[g]); Sound.play('big'); shake('enemy', true); num('enemy', d, 'up', r.ok ? 'かんぺき！' : 'きいた！'); bars(B); await T.wait(1100);
    }
    while (!B.over && !B.flee) {                 // B.flee＝早い間違いが続いて、敵が逃げる（core.js の thinkLog）
      if (me !== scene) return 'left'; var todo = owari5(); if (!todo && mid && C.midDue(B)) { keep(); await waza(); if (me !== scene) return 'left'; } saying(); if (B.hero.hp > 0) pose(U.hero, 'idle'); busy = false; keep(); var act = {};   // todo＝決めた数の問題に答えた。技は選ばず、仲間のとどめで終わる（回復や守りの技を選んで、6問目へ進まないように）
      if (todo) { act.todome = 1; act.hero = C.renMove(s, B, 'hero'); act.friend = C.renMove(s, B, 'friend'); } else if (B.hero.hp > 0) { if (fusing && !au() && C.canFuse(s, B)) { await once('fuse', A.story.fuse); if (me !== scene) return 'left'; } if (au()) { B.aut = 1; if (s.live && s.live.B) { s.live.B.aut = 1; save(); } } act.hero = au() ? C.autoPick(s, B, 'hero') : await choose('hero', true); if (act.hero === 'gattai') { if (C.fuse(s, B)) { keep(); await gattai(); if (me !== scene) return 'left'; saying(); busy = false; } act.hero = await choose('hero', true); } while (act.hero === 'tame') { await tame(); if (me !== scene) return 'left'; act.hero = await choose('hero', true); if (act.hero === 'gattai') { if (C.fuse(s, B)) { keep(); await gattai(); if (me !== scene) return 'left'; saying(); busy = false; } act.hero = await choose('hero', true); } } if (act.hero === 'run') return leave(); if (act.hero === 'renkei') { act.ren = R.renkei.hit; act.hero = C.renMove(s, B, 'hero'); act.friend = C.renMove(s, B, 'friend'); } } else act.hero = 'tap'; U.hero.classList.toggle('tmd', !!B.tame);
      if (me !== scene) return 'left';
      if (!todo && B.friend.hp > 0 && !s.opt.auto && s.clear && !s.seen.type && (R.beats[C.mon(s.friend).type] === type || R.beats[type] === C.mon(s.friend).type)) {   // はじめの1回だけ、属性の相性を 絵で見せる（強い・弱いがある2体の時）
        s.seen.type = 1; save(); await ask('属性の相性' + wheel(C.mon(s.friend).type, type) + '<div class="sub">強い技なら「効果ばつぐん」！</div>', ['わかった']); if (me !== scene) return 'left';
      }
      if (act.ren || todo) { /* 2人のわざは、もう決まっている */ } else if (B.friend.hp > 0) act.friend = au() ? C.autoPick(s, B, 'friend') : s.opt.auto ? C.autoFriend(s, B) : await choose('friend', B.hero.hp <= 0); else act.friend = 'tap'; if (act.friend === 'run') return leave();
      if (me !== scene) return 'left'; T.speed(1); renNow = !!act.ren; if (renNow) { pose(U.hero, 'attack'); pose(U.friend, 'attack'); naka().fu.wait(U, true); } var ht = await solve([['hero', act.hero], ['friend', act.friend]].map(function (z) { return B[z[0]].hp > 0 ? z[1] === 'fuse' && B.fuse ? B.fuse.move : C.movesOf(s, z[0]).filter(function (m) { return m.id === z[1]; })[0] : null; })); if (ht === null) return 'left'; if (renNow) { naka().fu.wait(U, false); if (B.flee) { Tsukau.kekka(s, 'ren', today(), false); renNow = false; pose(U.hero, 'idle'); pose(U.friend, 'idle'); } } if (B.flee) break; if (!(B.ask > B.turn)) { B.ask = B.turn + 1; B.free = (B.free || 0) + 1; }   // 問題なしで当たる番（宿題が終わった後の「とどめだ！」など）も、1手に数える。数えないと、C.step が止める
       Object.assign(act, ht); if (act.ren) Tsukau.kekka(s, 'ren', today(), !act.miss); var renMiss = act.ren && act.miss; if (renMiss) { delete act.ren; pose(U.hero, 'idle'); pose(U.friend, 'idle'); } if (act.ren) { C.renUse(s, B); tk().use('ren'); save(); } renNow = false; var ok1 = !ht.miss; missed = !ok1; if (missed) misses++; busy = true; if (au()) { B.aut = 1; quick(); } if (B.next !== 'big') say.style.display = 'none'; cmd.innerHTML = '<div class="hd"><span class="grow">' + (act.weak === R.think.hit.again ? 'いけー！ 弱い攻撃' : ok1 ? 'いけー！' : MOU + 'もう1かい ねらおう！') + '</span></div>' + gotH + '<div class="sub" style="color:#d9cff2">画面をタップすると早送り</div>';
      var seed = C.nextSeed(s), n0 = B.log.length, pre = C.step(C.copy(B), Object.assign({ guard: 'b' }, act), seed); foeHp = B.enemy.hp;
      await party(pre.log[n0], pre, !!act.ren); if (renMiss && me === scene && !au() && !pre.over && !tari() && C.canRen(s, B)) await naka().fu.nokoru(ar, U); if (act.ren && me === scene) { var hitN = function (l) { return l.reduce(function (a, e) { return a + ((e[0] === 'hero' || e[0] === 'friend') && e[2] > 0 ? e[2] : 0); }, 0); }, non = Object.assign({ guard: 'b' }, act); delete non.ren; await naka().fu.cmp(ar, hitN(C.step(C.copy(B), non, seed).log[n0] || []), hitN(pre.log[n0]), U); }   /* 同じ攻撃を、ふつうに出した時の数と並べる */ if (me !== scene) return 'left';
      if (pre.over !== 'win' && (B.next === 'normal' || B.next === 'big') && !pre.log[n0].some(function (e) { return e[1] === 'sleep'; })) {
        if (!C.adv(s)) await once('def', A.story.def); if (me !== scene) return 'left'; var sv0 = s.solve, gd = tari() ? { guard: 'b' } : await defend(); if (gd && !tari() && !gd.nq && gd.guard !== 'dodge') { B.qs = (B.qs || 0) + 1; if (!s.small && !himaB() && s.solve === sv0) C.eggAsk(s, { right: true, hint: 1 }, today()); }   // 紙・計算で受けた時は、C.solved がもう数えている
         if (gd) delete gd.nq; if (!gd || me !== scene) return 'left'; Object.assign(act, gd); result(act.guard === 'dodge' ? act.just ? { t: 'よけた！', s: 'ダメージ ' + per(R.guard.dodge), c: 'a' } : { t: 'よけられなかった', s: 'ダメージを うける', c: 'd' } : guardWord(act.guard));
        if (act.guard < 'd') { if (B.hero.hp > 0) pose(U.hero, 'guard'); } if (au()) quick(); if (me !== scene) return 'left';
      }
      C.step(B, act, seed); U.hero.classList.toggle('tmd', !!B.tame); bars(B); await foeTurn(B.log[n0], act); if (me !== scene) return 'left'; if (!hwWas && Karuku.tired(s, B, today(), R.karuku)) { foeHp = B.enemy.hp; bars(B); num('enemy', 'ふらふら…', 'dn'); shake('enemy', false); keep(); await T.wait(700); if (me !== scene) return 'left'; } if (B.log[n0].some(function (e) { return e[1] === 'lamp'; })) { keep(); await grew(B.lv0); if (me !== scene) return 'left'; var lk = await ask('ランプが<b>' + B.lamp.ok + '個</b>ついた！<div class="sub">ついたランプは、そのまま。<br>あと' + (B.lamp.need - B.lamp.ok) + '個で、ボスが弱る。</div>', ['続ける', '特訓をする']); if (me !== scene) return 'left'; if (lk) { C.keepHp(s, B); keepBoss(); C.unfuse(s, B); quiet = 0; ro.disconnect(); await save(); train(); return 'left'; } lamps(); } if (FZ && (B.over || !B.fuse || B.fuse.left <= 0)) { await ungattai(); if (me !== scene) return 'left'; }
    }
    hard(); Dougu.owari(R, s, B);
    C.keepHp(s, B); quiet = 0; busy = false; ro.disconnect(); say.style.display = 'none'; T.speed(1); if (au()) quick();
    if (B.over === 'win') {
      var g = take(); if (boss) delete s.keepB; save();
      Bgm.play(null); await foeDown(); if (me !== scene) return 'left'; Sound.play('win'); T.wait(420).then(function () { if (me === scene) Bgm.play('win'); }); var dn = HA.dance && B.hero.hp > 0 && !T.still && img(HA.dance).naturalWidth; if (dn) { var DB = ART.girl.dance.body, di = el(dancer()), z = DB[2] * 100; di.style.cssText = 'width:' + z + '%;height:' + z + '%;left:' + (50 - DB[0] * z) + '%;top:' + (HA.body[1] * 100 - DB[1] * z) + '%'; $('.in', U.hero).appendChild(di); U.hero.classList.remove('idle'); U.hero.classList.add('dan'); dance(di, HA.dance); }
      ['hero', 'friend'].forEach(function (k) { if (B[k].hp > 0 && !(dn && k === 'hero')) { pose(U[k], 'joy'); T.anim(U[k], [{ transform: 'none' }, { transform: 'translateY(-14%)' }, { transform: 'none' }, { transform: 'translateY(-14%)' }, { transform: 'none' }], 700); } });
      await T.wait(750); if (me !== scene) return 'left'; if (g.egg) { cmd.innerHTML = '<div class="tbt"><p class="tbn">' + (g.egg === 't' ? 'おたのしみのたまごを落とした！' : 'たまごを落とした！') + '</p></div>'; await eggFall(ar, center(U.enemy), U.enemy.offsetTop + U.enemy.offsetHeight, function () { return me !== scene; }, g.egg); if (me !== scene) return 'left'; }
      cmd.innerHTML = '<div class="hd"><span class="grow">' + esc(fnm) + 'に勝った！' + (g.egg ? g.egg === 't' ? '<br>おたのしみのたまごを落とした！' : '<br>たまごを落とした！' : '') + '</span></div>' + expBox() + '<div class="row c wnr">' + (g.egg ? '<span class="cnt"><img class="egc" src="' + (g.egg === 't' ? eggPic('ot', 0) : eggTop()) + '" alt="たまご"> ＋1</span>' : '') + '<button class="go" id="nx">' + (idx + 1 < foes.length ? '次へ' : 'やったー！') + '</button></div>';
      var bag = {}; bag[g.type] = g.mat; $('#nx').style.visibility = 'hidden'; fillExp(); T.speed(1); await prize({ bag: bag, coin: g.coin, pot: g.pot }, { from: U.enemy, box: ar, keep: 1, big: boss || !!rk }); if (me !== scene) return 'left'; $('#nx').style.visibility = '';   // もらった物を見てから、次へ
      await new Promise(function (ok) { on('#nx', ok, cmd); if (au()) T.wait(1300).then(ok); }); if (me !== scene) return 'left'; await grew(g.lv0); if (me === scene && !au()) { if (!await juNudge() && me === scene && !await jgNudge() && me === scene) await djNudge(); } if (me === scene && mid) await talk(mid.win, MA.joy, mid.n); if (me !== scene) return 'left'; return 'win';
    }
    if (B.flee) {
      AU = null; drop(); var rt = ran(n, idx, wild); Bgm.play(null); await save(); say.style.display = 'none'; cmd.innerHTML = '<div class="hd"><span class="grow">' + esc(fnm) + 'は にげてしまった！</span></div>'; Sound.play('dodge'); U.enemy.classList.remove('idle'); await T.anim(U.enemy, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(-12%)', opacity: 1, offset: 0.25 }, { transform: 'translateX(160%)', opacity: 0 }], 700); U.enemy.style.visibility = 'hidden'; await T.wait(500); if (me !== scene) return 'left';
      await talk([['問題を読む前に', '答えを押したみたい。'], ['ゆっくり読んで答えると、', '攻撃が当たるよ。']]); if (me !== scene) return 'left'; await grew(B.lv0); field(); if (rt && !wild) ranSay(['モンスターが もどってきたよ', 'モンスターが もどってきたよ。はなしかけると、たたかえるよ。']); return 'lose';
    }
    var dim = B.lamp && B.lamp.ok < B.lamp.need && (B.hero.hp > 0 || B.friend.hp > 0); AU = null; var lost = drop(); Bgm.play(null); Sound.play('lose'); cmd.innerHTML = '<div class="hd"><span class="grow">' + (dim ? 'ランプが足りなかった…' : '力つきてしまった…') + '</span></div>'; await save(); await T.wait(1100); if (me !== scene) return 'left'; Bgm.play('lose');
    await talk([dim ? ['ランプが ' + B.lamp.ok + '個ついた。', '全部で' + B.lamp.need + '個必要だ。'] : ['力つきてしまった…', '宿屋で目が覚めた。']].concat(lost ? [['コインを' + lost + '枚', '落としてしまった。']] : [], wild || B.lamp ? [] : [['次は少し', '楽になる。']])); if (me !== scene) return 'left'; await grew(B.lv0); if (B.lamp && await ask('特訓をする？<br>次のボスが少し<br>楽になる。', ['する', 'また今度']) === 0) { train(); return 'lose'; } field(); toast('HPとMPが全回復した！'); return 'lose';
  }

  // ---- ダンジョン（決まりは dungeon.js、絵と動きは cave.js） ----
  // こちらが1回動くと敵も1回動く。問題は つぎの階への扉で5問（どこで解いてもよい）。解くとHPがもどり、扉が開くと その階で拾った物が自分の物になる
  // いちばん奥の階では、特別な子に会えることがある（決まりは wild.js の pick）
  async function caveRare(st) {
    if (st.f !== R.dungeon.floors || !st.foes.length) return; var id = C.W.pick(s, { c: C.chap(s), i: C.foeIdx(s, 0), tile: 'cave' }, GameRules.rng(C.nextSeed(s))); if (!C.W.kind(id)) return;
    var f = st.foes[0], a = foeArt(id); f.id = id; f.hp = f.max = R.dungeon.hits[C.mon(id).tier] || R.dungeon.hits.m; await load([a.wild, a.attack, a.ko]); T.wait(1500).then(function () { if (s.cave === st) toast('奥に ' + RANK[C.W.kind(id)] + 'の気配がする…'); });
  }
  function dungeon() {
    var st = s.cave, h = heroArt(), fa = friendArt(s.friend), run = 0, me, W, ids = st.pool, us = [h.idle, h.attack, h.ko, fa.idle].filter(Boolean).concat(C.TYPES.map(Pixel.stone)); st.type = C.mon(s.friend).type; ids.concat(st.foes.map(function (f) { return f.id; })).forEach(function (id) { var a = foeArt(id); us.push(a.wild, a.attack, a.ko); });
    st.kabau = 1; st.foes.forEach(function (f) { s.met[f.id] = 1; }); Bgm.play('cave');
    me = show('<div class="top cvt"><div class="me"><b class="fl2"></b><div class="bar"><i></i></div></div><span class="hpt"></span><button id="qa">問題</button><button id="out" class="bkb">' + BKI + '</button></div><div class="fld cv"><canvas id="fd"></canvas><div class="todo"></div><canvas id="mm" aria-label="地図"></canvas><button class="mmx" hidden>とじる</button><div class="loot"></div>' + padHtml([['x', '地図'], ['y', '薬'], ['a', '攻撃'], ['b', '走る']]) + '</div>');
    // 宿題が残っているのに、問題の無い時間（ポーズ中は数えない）が rules.json の meet.hw.sec 秒続いたら、敵が来て1問。子どもには秒を見せない
    var qt = T.active; function due() { if (himaA()) { qt = T.active; return false; } var d = C.owDay(s, today()); return d.left > 0 && !d.end && T.active - qt >= (R.meet.hw.sec || 60); }
    var hm0 = himaA();   // 紙の時間・「あと すこし」に入った時と終わった時は、左上（扉・たまご）を出し直す
    (function tick() { setTimeout(function () { if (me !== scene) return; if (himaA() !== hm0) { hm0 = !hm0; put(); } if (W && dun === W && W.tick) W.tick(); tick(); }, 500); })();
    function maxHp() { return C.maxHp(s, 'hero'); }
    function put() {                           // HP・階・扉までの数・拾った物
      var p = Math.max(0, st.hp), m = maxHp(); s.hurt.hero = Math.round(m * (1 - p)); $('.fl2').textContent = '地下' + st.f + '階'; $('.cvt .bar').classList.toggle('low', p < R.tired); $('.cvt .bar i').style.width = p * 100 + '%'; $('.hpt').textContent = 'HP ' + Math.max(st.over === 'lose' ? 0 : 1, Math.round(m * p)) + '／' + m;
      $('.todo').innerHTML = (st.open ? '扉が開いた！' : himaA() ? '扉を さがそう' : '扉まで あと' + DG.need(st) + '問') + '<span class="kgs">' + kagi() + '</span>'; $('#qa').disabled = st.open || himaA(); $('.loot').innerHTML = coins(st.coin + st.now.coin) + (s.pot ? ' ' + pots(s.pot) : '') + eggCave0(); on('.ceg', function () { act(eggSee); }); $$('.abxy [data-k=y]').forEach(function (b) { b.disabled = !s.pot; });
    }
    function kagi() { return Array.apply(null, Array(DG.keys(st))).map(function (_, i) { return '<i class="' + (i < st.q ? 'on' : '') + '"></i>'; }).join(''); }
    function act(f) { if (run) return; run++; return Promise.resolve(f()).catch(function (x) { console.error(x); }).then(function (v) { run--; return v; }); }
    // 扉・敵・宝箱の問題。1問ごとに教科が変わる。まちがえても減る物は無く、解き直せば進む
    // u＝敵か宝箱の1問だけ { say(1回目で合ったか) → 言葉, use(1回目で合ったか) → 起きたこと }。無ければ、扉が開くまで続ける。返すのは起きたこと（やめたら空）
    async function questions(u) {
      var ev = [];
      if (himaA()) { if (u) ev = u.use({ right: true, hm: 1 }); else while (!st.open) DG.asked(st, true); put(); save(); Sound.play(st.open ? 'win' : 'heal'); W.redraw(); return ev; }
      var o = el('<div class="ov mid qd"><div class="panel"><div class="lk"></div><div class="cmd"></div></div></div>'), cmd = $('.cmd', o); document.body.appendChild(o);
      $$('.toast').forEach(function (x) { x.remove(); });
      while (u || !st.open) {
        $('.lk', o).innerHTML = '<span>扉のカギ</span>' + kagi() + eggLk(); var q = st.ask, en = eggAto(), x, r;   // 出した問題は、やめても変わらない（教科を選りごのみできないように）
        var kd = !q && kamiAny(true); if (kd) { q = { b: 'pk', id: kd.id, k: kd.x.k, x: kd.x }; st.ask = q; save(); }
        if (!q) { var z, b = C.subNext(s, today()), w = b === 'pk' && C.owNow(s, today())[0]; if (w) { q = { b: b, id: w.p.id }; x = Pack.make(w.p, w.i, Math.random); } else if (b === 'ma') { z = C.maMake(s, C.askStep(s, null, today(), fresh-- > 0), Math.random, today()); q = { b: b, id: z.step }; x = z.x; } else { z = C.subMake(s, b, Math.random, today()); q = { b: b, id: z.id }; x = z.x; } q.k = x.k; q.x = x; st.ask = q; save(); } else x = q.x || (q.b === 'ma' ? Quiz.again(q.id, q.k, Math.random) : QuizKyouka.again(q.id, q.k, Math.random));
        if (!x) { st.ask = null; continue; }
        r = await quizBox(cmd, { fight: u && u.fight, lost: u && u.fight && 'もう1かい！ いっしょに見よう', sub: q.b === 'ma' ? undefined : q.b, step: q.id, x: x, keep: st.ask, quit: true, head: q.b === 'ma' ? '算数' : q.b === 'pk' ? '紙の問題' : C.SUBS[q.b], done: function (r) { var e = r.sub ? C.subDone(s, r, today()) : C.quizDone(s, null, 0, r, true, today()); st.ask = null; var was = st.open; if (u) ev = u.use(r); else DG.asked(st, r.right); put(); $('.lk', o).innerHTML = '<span>扉のカギ</span>' + kagi() + eggLk(en); save(); Sound.play(st.open ? 'win' : 'heal'); return { exp: e, say: st.open && !was ? '扉が開いた！' : u ? u.say(r) : 'カギが1つ開いた！ HPも回復', ms: 900 }; } });
        if (me !== scene) return []; if (!r && u && u.quit) ev = u.quit(); if (!r || u) break;
      }
      o.remove(); qt = T.active; if (st.open && await owDone()) return []; W.redraw(); return ev;
    }
    // 敵へ攻撃した時・宝箱を開ける時の1問。歩いている間は出さない
    function ask1(u) { act(function () { return questions(u); }).then(function (ev) { if (me !== scene || dun !== W) return; put(); if (ev && ev.length) W.play(ev); }); }
    // kita＝敵の方から来た（子が進もうとして止まった）。続けて止まった時は、助け手（tsurai.js）が出て、敵は仲間が追いはらう。部品が無ければ今までどおり
    async function foeAsk(n, kita) { var B = {}, how; if (kita && await act(tasuke)) { if (me === scene && dun === W) { var e0 = DG.chase(st, n); qt = T.active; put(); save(); W.play(e0); } return; } if (me !== scene || dun !== W) return; ask1({ quit: function () { var e = DG.chase(st, n); if (e.length) { Sound.play('dodge'); toast(esc(C.nameOf(s, s.friend)) + 'が 追いはらってくれた！'); } save(); return e; }, fight: B, use: function (r) { if (r.hm) { how = 'good'; return DG.strike(st, n, how); } C.thinkLog(s, B, r, today()); how = B.flee ? 'flee' : r.right ? 'good' : r.hasty ? 'miss' : 'fix'; return DG.strike(st, n, how); }, say: function () { return { good: '強い攻撃が当たる！', fix: '攻撃が当たる！', miss: 'もう1かい ねらおう！', flee: 'モンスターがにげた！' }[how]; } }); }
    function box() { if (st.open) return W.play(DG.open(st)); ask1({ say: function () { return '宝箱が開いた！'; }, use: function (r) { return DG.open(st, r.right); } }); }
    async function door(t) {
      if (t === 'D' && himaA()) { await questions(); return toast('扉が開いた！'); } if (t === 'D') { if (await ask('扉にはカギが ' + DG.need(st) + 'つかかっている。<br>問題を解いて開けよう。', ['解く', 'あとで'])) return; return questions(); }
      if (await ask(st.f >= R.dungeon.floors ? '奥から光がもれている。<br>進む？' : '階段がある。<br>地下' + (st.f + 1) + '階へ下りる？', ['進む', 'まだ'])) return;
      KT = 0; var last = DG.down(st) === 'clear'; await iris(); if (me !== scene) return; if (last) return over(); var d = $('.iris'); if (d) d.remove(); await caveRare(st); if (me !== scene) return; st.foes.forEach(function (f) { s.met[f.id] = 1; }); W.floor(); put(); await save(); await gate(); if (me !== scene) return; if (s.mt && s.mt.end && await owDone()) return; toast('地下' + st.f + '階');
    }
    async function over() {                    // おわり：クリア・力つきた・帰る
      var why = st.over, E = DG.end(st), lv0 = st.lv0, ev = FM.F.ev.filter(function (x) { return x.id === st.at; })[0], o = ''; if (why === 'clear') { E.coin += Math.round(ev.clear.coin * C.coinMul(s.hero.lv) * C.mode(s).coin); E.bag[st.type] = (E.bag[st.type] || 0) + ev.clear.mat; }
      s.coin += E.coin; s.pot = Math.min(R.heal.max, s.pot + E.pot); Object.keys(E.bag).forEach(function (k) { s.bag[k] += E.bag[k]; o += ' ' + blk(k) + '＋' + E.bag[k]; }); log('cave', E.floor, why || 'out'); s.caves = (s.caves || 0) + (why === 'clear' ? 1 : 0); var tl = C.tale(s), got = why === 'clear' && tl && tl.phase === 'do' && tl.ask.kind === 'cave' ? tl.ask.found : null; if (got) C.taleAdd(s, 'cave'); s.cave = null; if (why === 'lose') { C.heal(s); s.pos = innPos(); } await save(); if (me !== scene) return;
      if (why === 'lose') { Bgm.play(null); Sound.play('lose'); await T.wait(700); Bgm.play('lose'); await talk([['力つきてしまった…', '宿屋で目が覚めた。']].concat(E.lost ? [['拾ったコインを' + E.lost + '枚', '落としてしまった。']] : [])); }
      else { if (why) { Bgm.play('win'); } prize(E, { big: !!why }); await ask((why ? '<b>ダンジョンをクリアした！</b><br>' : '外へ出た。<br>') + coins('＋' + E.coin) + (E.pot ? ' ' + pots('＋' + E.pot) : '') + o, [why ? 'やったー！' : 'わかった']); }
      if (me !== scene) return; if (got) { await talk(got); if (me !== scene) return; } await grew(lv0); field();   // grew は「技を選ぶ」の画面に替わることがあるので、scene は見ない
    }
    goat($('.fld'), 'gd'); put(); on('#qa', function () { act(questions); }); on('#out', function () { act(async function () { if (await ask('外へ出る？' + (!st.open && (st.now.coin || Object.keys(st.now.bag).length) ? '<div class="sub">拾った物は、全部<br>持って帰れるよ。</div>' : ''), ['つづける', '外へ出る'])) return over(); }); });
    return Promise.all([load(us), scape(function () { return FieldArt.useCave(V); })]).then(function () {
      if (me !== scene) return; W = dun = Cave.start({ canvas: $('#fd'), mini: $('#mm'), D: DG, st: st, art: FieldArt, hero: { img: img(h.idle), attack: img(h.attack), ko: h.ko && img(h.ko), lay: h.lay, leg: h.leg, body: h.body }, friend: { img: img(fa.idle), flip: fa.flip, st: fa.st }, get maxHp() { return maxHp(); },
        foe: function (id) { var a = foeArt(id); return PIC['f' + id] || (PIC['f' + id] = { wd: a.wd, img: img(a.wild), attack: img(a.attack), ko: img(a.ko), hp: GameRules.stats(R, 'enemy', C.foeLv(s, Math.min(s.clear, C.last - 1), false), { tier: C.mon(id).tier, role: C.mon(id).role, st: C.mon(id).st }).hp }); },
        prop: function (k, t) { var n = k === 'box' ? 'box' : k === 'coin' ? 'coin' : k === 'pot' ? 'pots' : 'mats', key = n + (n === 'mats' ? t : ''); return PIC[key] || (PIC[key] = FieldArt.prop(n, t ? [img(Pixel.stone(t))] : null)); },
        due: due, busy: function () { return run > 0 || T.paused || !!document.querySelector('.ov'); },
        onTurn: function (ev) { ev.forEach(function (e) { if (e.t === 'spawn') s.met[e.id] = 1; if (e.t === 'kabau') { Sound.play('heal'); toast(esc(C.nameOf(s, s.friend)) + 'がかばった！ HPが回復！'); } if (e.t === 'get') { Sound.play('get'); toast(e.k === 'coin' ? 'コインを' + e.n + '枚拾った！' : e.k === 'pot' ? '回復薬を拾った！' : R.types[e.type] + 'の石を' + e.n + '個拾った！'); } else if (e.t === 'down') { toast(esc(C.nameOf(s, e.id)) + 'を倒した！ コイン ＋' + e.coin); } }); put(); if (!st.over && ev.some(function (e) { return e.t === 'down' && e.egg; })) { save(); act(function () { return eggCave(me); }).then(function () { if (me === scene && dun === W) W.redraw(); }); return; } if (Date.now() - posAt > 2500) { posAt = Date.now(); save(); } },
        onMap: function (v) { $('.mmx').hidden = !v; }, onDoor: function (t) { act(function () { return door(t); }); }, onAsk: foeAsk, onBox: box, onOver: function () { act(over); } });
      Object.keys(PIC).forEach(function (k) { if (/^f[a-z]\d/.test(k)) delete PIC[k]; });
      on('.mmx', function () { W.map(false); }); $('#mm').addEventListener('pointerdown', function (e) { e.preventDefault(); W.map(false); }); var go = function (f) { return function () { if (!run && !T.paused && !document.querySelector('.ov')) f(); }; };
      sticks(W, { a: go(function () { W.act(); }), b: function (v) { if (dun === W) W.run(v); }, x: go(function () { W.map(); }), y: go(function () { if (!s.pot) return toast('回復薬を持っていない。'); if (st.hp >= 1) return toast('HPは満タンだ。'); if (!W.pot()) return; s.pot--; Sound.play('heal'); put(); toast('HPが回復した！'); }), plus: go(function () { $('#out').click(); }) });
      return densetsu('cave', scenery('yama')).then(function () { if (me === scene) return once('cavein2', A.story.cavein2); });
    }).catch(function (x) { console.error(x); });
  }

  // もんだいの箱（戦いと とっくん）。考える間は音楽を小さくする。まちがえたら、こたえを絵で見てから もういちど
  // 算数は、ヒントを3段階で見られる（中身 hint.js、箱 hintbox.js）。まちがえたら、答えより先にヒントを出す。答えを見せるのは、③まで解いてもまだ合わないときだけ
  // 紙の問題は、ボス（o.boss）・ボスの守りでも、はじめからヒントのボタンを出す（ヒントを見るために わざと まちがえていた。本人 2027-01-01）。押しても まちがいに数えず、ランプも体力も へらない。
  // 始める所の調べ（o.test）と、ゲームが作る算数のボスだけは出さない。使った記録は s.hint（Hint.log）
  // o = { step: 段, x: 前にまちがえた もんだい（無ければ新しく作る）, head: 上の文, ok: 合ったときに足す絵, slow: 合ったあとの間 }
  var fresh = 3;   // 開いてすぐの3問は、必ずできる段から出す（C.askStep の warm）
  function quizBox(cmd, o) { delete s.back; return quizBox1(cmd, o).then(function (r) { QB = TOJI = null; if (r && window.Mezura) Mezura.kazoe(s); if (r) C.eggFin(s); return soak().then(function () { return r; }); }, function (e) { QB = TOJI = null; throw e; }); }   // 解いている間は宿題を足さず、答え終わったら、次の問題を選ぶ前に足す（soak）
  // 学校の宿題：後から読めた紙と重なる問題は、出さずに ほかの問題へ（gakkou.js）。残しておいた問題も、やり直しも、どの入口からでも ここを通る。今日の分の最後に残した1問だけは、同じ番号のまま（計算なら数を変えて）出す。替えないと、今日の分が終わらないため
  function gkGate(o) {
    var G = C.gk, bad, z, i; if (!G.ok) return; o.x = G.sui(s, o.x); if (G.ok(s, o.x)) return;
    if (!owHas(o.x)) for (bad = [o.x.k], i = 0; i < 12 && (z = kamiAny(true, bad)); i++) { if (G.ok(s, z.x)) { o.step = z.id; o.x = G.sui(s, z.x); o.re = false; o.rei = 0; if (!o.boss && !o.fight) o.head = z.h || '紙の問題'; if (o.tc) o.tc = o.tc.next(z); return; } bad.push(z.x.k); }
    o.x = G.kae(s, o.x);
  }
  // 同じ問題は、どこから来ても 元の形で1日2回まで（ここが最後の関所）。とどいていたら、数を変えた類題 → ほかの問題。丸つけの「なおす」（o.tugi）は、紙に書いた その問題を直す所なので そのまま
  function suGate(o) {
    if (o.tugi || !suX(o.x)) return; var a = String(o.x.k).split(':'), p = Pack.all().filter(function (y) { return y.id === a[0]; })[0], x = Pack.like(p, +a[1], Math.random), z = x ? { id: p.id, x: x, h: '数字を変えた問題' } : kamiAny(true, [o.x.k]); if (!z) return;
    o.step = z.id; o.x = z.x; o.re = false; o.rei = 0; if (!o.boss && !o.fight) o.head = z.h || '紙の問題'; if (o.tc) o.tc = o.tc.next(z);
  }
  function quizBox1(cmd, o) {
    var nt = Yoru.turn() || Rimocon.turn(); if (nt) return nt.then(function () { return quizBox1(cmd, o); }); QB = cmd;   // 夜の終わりの時刻を過ぎていたら、次の問題は出さない（yoru.js）。親が入れた終わりの時間も同じ（rimocon.js）
    if (C.adv(s)) { HELD = null; return smallBox(cmd, o); }   // 3〜6さい は字が読めない（本人 12-29）。どこから来た、どんな問題（紙・漢字・算数）でも、ここで必ず 声と絵の問題に替える
    var hq = HELD && s.live && s.live.k === HELD.k && HELD.q; HELD = null; if (hq && !(o.sub === 'pk' && Kiroku.kof(o.x) !== Kiroku.kof(hq.x))) { o.sub = hq.sub; o.step = hq.step; o.x = hq.x; }
    if (o.sub !== 'pk' && o.sub !== 'q3' && !o.test) { var kz = kamiAny(true); if (kz) { o.sub = 'pk'; o.step = kz.id; o.x = kz.x; o.re = false; if (!o.boss && !o.fight) o.head = kz.h || '紙の問題'; } }   // 小学生には、ゲームが用意した問題を出さない（本人 12-28）。ここ1か所で替える
    if (o.sub === 'pk' && !o.test) { gkGate(o); suGate(o); }
    // 助け手が出た日の残りは、いつもの問題を選ぶ形で（o.pic 1）。助け手を呼んだ問題は、はじめから絵で（o.pic 2）。数え方・問題の順は、ふつうの日と同じ（tsurai.js）
    if (window.Tsurai && o.sub === 'pk' && !o.test && !o.probe && Tsurai.soft(s, today())) { o.pic = Tsurai.hard(s, Tsurai.key(o.x), today()) ? 2 : 1; o.rei = 1; }
    if (o.sub === 'pk' && !hq && !o.test && !o.probe && !o.boss && !o.noe && !o.rei && Karuku.on(s, today())) { var rz = Karuku.rei(s, Pack.all(), o.x, Pack, Math.random, function (p, i) { return C.owNow(s, today()).some(function (w) { return w.p.id === p.id && w.i === i; }); }); if (rz) return Karuku.show(cmd, rz, KY, o.quit ? '<button data-z class="zbk">' + (o.tc ? BKI : 'あとで') + '</button>' : '').then(function (y) { Sound.play('tap'); if (y === false) return null; o.rei = 1; return cmd.isConnected ? quizBox1(cmd, o) : new Promise(function () {}); }); }   // 紙の問題で続けて外れた後は、先に「れい」（karuku.js）
    if (o.tc && !o.tc.wr && o.sub === 'pk' && pendOf(o.x)) { o.tc.wr = 1; o.tc.miss(); }   // ほかの入口（前の問題・遊びの途中・家）で まちがえて もどった問題も、「1回目で正解」にはしない
    return new Promise(function (ok) {
      var wr = o.tc && o.tc.wr, kp = wr && pendOf(o.x); if (!kp) C.settle(s);   // まちがえた後に もどった問題の続き：書きとめた まちがいは そのまま持ち、解けた時に1回だけ数える（kp）。もう数えた後なら、2回目は数えない（r.cnt。core.js の packDone）
      var nf = o.fight ? C.nextForm(s, o.fight, today()) : {}, agn = o.fight && !o.boss && C.thinkMode(s) === 'norm', soft2 = agn && C.ansMode(s) !== 'pick', lock = 0; if (o.boss) ; else if (nf.help) o.head = '考えよう'; else if (nf.type) o.head = 'よく読もう';   // nf＝てきとうに押した後・続けてまちがえた後の、問題の形（core.js の nextForm）。soft2＝空欄の後の2回目も数字を入れる（合えば弱い攻撃）。lock＝次を押せない秒数
      var rnd = Math.random, lv = o.step, x, r = { sub: o.sub, probe: o.probe, step: o.step, right: !(o.tc && o.tc.wr), eased: false, fast: false, fight: !!o.fight, hint: o.keep && o.keep.h || (o.nh && o.x && o.nh(o.x.k) ? 1 : 0) || (window.Tsurai && o.sub === 'pk' && o.x && Tsurai.hard(s, Tsurai.key(o.x), today()) ? 1 : 0), cnt: wr && !kp ? 1 : 0 }, t0 = T.active, one = t0, t1 = t0, q1 = t0, KZ = null, H = null, YA = false, hs, note = '', back = null, kr = null;   // note＝問題の下に出す一言、back＝「数字を変えて もう一度」の印
      // ヒントを開く。自分で押したときは①②だけ。③（いっしょに解く）は、2回まちがえてから。miss＝2回目のまちがい（③から開く）
      // 2けた×2けたは、3段階のヒントの代わりに、矢印で1手ずつ進む箱（yajirushi.js）を開く。メモの「たすけ」からも同じ箱（どちらも hint を通し、使った事を hs に残す）。経験値・攻撃は減らさず、「自分だけで できた」にだけ数えない
      function yaji(lost) { var y = Yajirushi.of(x); if (!y) return null; mitaE(); T.speed(1); y.lost = lost; return Yajirushi.open(y).then(function (v) { save(); return v; }); }
      function newHs(how) { hs = { t: Date.now(), st: H && H.zu ? 'zu' : lv, k: x.k, lv: 0, how: how, m: 0, g: 0, ok: 0, x: 0 }; }
      // ヒントを見て もどったら、入れかけの数は必ず空にする（残すと「2」の後の 82 が 28、「1」の後の 1・4・4 が 1144 になる）。問題のボタン・メモの「たすけ」・これから足す入り口の どれから開いても通るよう、hint() の中で呼ぶ。筆算の赤いメモと、数えた位の うすい数は残る
      function kazuKara() { var n = FM && cmd.nyu; if (!n || !n.V) return; n.V.forEach(function (_, i) { n.V[i] = ''; }); n.at = 0; if (window.Hissan) Hissan.wipe(HV.v); if (cmd.kakiN) cmd.kakiN(); }
      function hint(miss, kara) { var go = onaji(); return hint0(miss, kara).then(function (v) { if (go()) kazuKara(); return v; }); }
      function onaji() { var b = cmd.ban; return function () { return cmd.isConnected && cmd.ban === b; }; }   // ヒントを開いた時と同じ問題の箱か（同じ箱が次の問題に替わった後に、新しい入力を消さない）
      function hint0(miss, kara) {   // kara＝この段から開く（もどるが続いた時は、図の段）
        if (!hs) newHs('ask'); if (YA) return yaji(miss && (o.lost || 'おしい！ いっしょに考えよう')).then(function (v) { hs.lv = Math.max(hs.lv, v.done ? 3 : 2); hs.m = v.m; hs.done = v.done; if (!r.right) keepMiss(); if (o.keep) { o.keep.hs = hs; save(); } }); var ym = H.max, max = ym || (hs.x > 1 ? 3 : 2);
        var o2 = { x: x, h: H, lv: hs.lv, m: hs.m, done: hs.done, max: max, at: miss ? (ym || (H.zu && hs.x < 3 && hs.lv < 2 ? 2 : 3)) : Math.min(max, Math.max(kara || 1, H.zu && !H.show1 ? 2 : 1, hs.lv)), lost: miss && (o.lost || 'おしい！ いっしょに考えよう'), KY: KY, tap: function () { Sound.play('tap'); }, ok: function () { Sound.play('get'); }, ng: function () { Sound.play('put'); }, say: H.zu ? kzKoe : null }; if (H.zu) mitaE();
        hs.lv = Math.max(hs.lv, o2.at); seenHint(); T.speed(1); 
        var KR = kr1(); function hako() { o2.kurai = !!KR; return HintBox.open(o2).then(function (v) { if (!v.kurai) return v; hs.m = v.m; return kurai(); }); }
        function kurai() { hs.lv = 3; return heya(KR, { mae: !!H.show1 }).then(function (v) { hs.m += v.m; if (!v.mae) note = heyaN(v); if (v.mae) { o2.at = 1; o2.lost = ''; o2.lv = 3; o2.m = hs.m; o2.done = hs.done; return hako(); } return { lv: 3, m: hs.m, done: hs.done || v.done }; }); }
        return (KR && (o2.at > 1 || KR.tugi) ? kurai() : hako()).then(function (v) { if (H.zu && Yomi.ok()) Yomi.stop(); hs.lv = v.lv; hs.m = v.m; hs.done = v.done || ym && !!miss; seenHint(); });
      }
      // たし算・ひき算の 大きい絵（kurai.js）が使えるなら、その数。学校の宿題の式が そのまま出る物は使わない
      function kr1() { var k = window.Kurai && H && H.zu && H.y && Kurai.of(H.y.k); if (!k && window.Kurai && o.kv && o.kv.q === x.k) return Object.assign({ kura: false, tugi: 1 }, o.kv.k);   /* 「134−58の答えは？」のように 式だけを読めない時も、「なおす」の札で見た部屋の つづきから */ return k && !(H.fam && Zu.deru([k.a + (k.o === '-' ? ' − ' : ' ＋ ') + k.b], H.fam, Pack.kumi)) ? Object.assign(k, { kura: /^(chigai|hiku|kumi)$/.test(H.zu) }) : null; }
      // まちがえた後の小さい問い。たし算・ひき算は、まちがえた位だけを 大きい絵で。ほかは、問いに絵を付けて出す
      async function toi1(an, v) { var k = !an.fig && kr1(); if (!k) { if (!an.fig && !(KZ && an.kiku)) an.fig = Naoshi.fig(an, H.y || x, H); return fill(an).then(function () { deki(an.a, 1); }); } var z = await heya(k, {}); if (hs) hs.m += z.m; an.n = heyaN(z); }
      // 位の部屋（kurai.js）は、いつも一の位から いちばん上の位まで 続ける。1回目のまちがいの後だけ 1つの部屋で終わっていて、その数だけを答えに入れていた（本人 2027-01-01「1回目のヒントだと右側しか出てこない」）
      // 数え終わった位の数は r.oita（右から何けた目: 数）に持ち、答えの箱に うすく出す。途中で とじたら、次は続きから（r.kat）
      async function heya(k, o1) {
        katId(k); return uke(k, await Kurai.open(Object.assign({}, k, { KY: KY, at: r.kat.at, tap: function () { Sound.play('tap'); }, ok: function () { Sound.play('get'); }, ng: function () { Sound.play('put'); } }, o1)));
      }
      function katId(k) { var id = k.a + k.o + k.b; if (!r.kat || r.kat.id !== id) { r.kat = { id: id, at: 0 }; r.oita = {}; } }
      // 位の部屋から もどった時の受け取り（けたの数・数えた位・とちゅうの数・つづきの場所）。「なおす」の札（naoshi_hint.js）で見た時も、ここを通す
      function uke(k, v) {
        katId(k); var A = String(k.o === '-' ? k.a - k.b : k.a + k.b), n = 0; r.kat.at = v.done ? 0 : v.at;
        var an = QuizKyouka.plain(x.a).match(/\d+(?:\.\d+)?/g), same = !!an && an.length === 1 && an[0] === A; v.ans.forEach(function (c, i) { if (c === '') return; deki(c); if (i < A.length) { n++; if (same) r.oita[i] = c; } });
        if (same) r.ket = A.length;
        v.nokori = A.length - n; return v;
      }
      function heyaN(v) { return v.done ? '数《かぞ》えた 数《かず》を、ぜんぶ 入《い》れよう。' : v.ans.some(function (c) { return c !== ''; }) ? 'まだ とちゅう。つづきは ヒントで。' : ''; }
      // かけ算の文章題（1けた）の、絵を指で動かすヒント（kakezu.js）。いつでも押せて、経験値・攻撃は減らさない。記録には h:1 を残し、「自分だけで できた」には数えない（別の日に また出る）
      function KZD() { return KZ.kiku === 'zenbu' ? 'ぜんぶの 数《かず》を 入《い》れよう。' : 'いま かぞえた 数《かず》を 入《い》れよう。'; }
      // まちがえたら一言を声でも言う。25秒さわらなければ、ヒントのボタンを目立たせて、声で1回だけ さそう（親に聞く前に、自分で気づけるように）
      var kzY = false;   // 時計（cmd.kzT）は箱に持たせる。同じ箱で次の問題になったら、前の問題の分は start() で止める。s.kzs＝今日 絵を見た問題（もどって続きから答えても、「自分だけで できた」にしない）
      function kzKoe(t) { if (s.opt.sound && Yomi.ok()) Yomi.say(t); }
      function yobu() {
        clearTimeout(cmd.kzT); if (note && !r.right) kzKoe(note); if (kzY || r.kzd) return;
        var f = function () { clearTimeout(cmd.kzT); cmd.kzT = setTimeout(function () { var b = $$('.kzbt,.kzin', cmd); if (kzY || !cmd.isConnected || !b.length || document.querySelector('.kzo,.hbx')) return; if (document.hidden || document.querySelector('.mm-on') || window.Memo && Memo.wrote() || cmd.classList.contains('hold')) return f(); kzY = true; b.forEach(function (e) { e.classList.add('yobu'); }); kzKoe(YA ? 'こまったら、矢印《やじるし》で ヒントを おしてね。' : H && H.zu === 'yomu' ? 'こまったら、ヒントを おしてね。' : 'こまったら、絵《え》で ヒントを おしてね。'); }, 25000); };
        if (cmd.kzf === undefined) cmd.addEventListener('pointerdown', function () { if (cmd.kzf) cmd.kzf(); }); cmd.kzf = function () { if (!kzY) f(); }; f();
      }
      function mitaE() { clearTimeout(cmd.kzT); kzY = true; r.ezu = 1; if (x.k) { if (!s.kzs || s.kzs.d !== today()) s.kzs = { d: today(), k: [] }; if (s.kzs.k.indexOf(x.k) < 0) s.kzs.k.push(x.k); save(); } }
      function ezu(kara) { mitaE(); T.speed(1); return Kakezu.open({ modo: kara && '問題《もんだい》へ もどる', x: x, kz: KZ, KY: KY, tap: function () { Sound.play('tap'); }, ok: function () { Sound.play('get'); }, say: kzKoe }).then(function (v) { if (Yomi.ok()) Yomi.stop(); if (v.done) r.kzd = 1; save(); }); }
      function seenHint() { if (!r.right) return keepMiss(); if (!H.zu) r.hint = hs.lv; if (o.keep) { if (!H.zu) o.keep.h = hs.lv; o.keep.hs = hs; save(); } }   // 扉の問題は、「あとで」や読み込み直しのあとも、ヒントを見たことを覚えておく
      function hlog(done) { if (!hs) return null; var h = { t: hs.t, st: hs.st, k: hs.k, lv: hs.lv, how: hs.how, x: hs.x, m: hs.m, g: hs.g, ok: done ? 1 : 0 }; return h; }
      function keepMiss() { if (o.keep) delete o.keep.hs; if (o.tc) o.tc.miss(); r.hlog = hlog(false); if (x.like) r.like = x.q; if (!r.cnt) C.pend(s, r, today()); save(); }
      // 答え方：数字を入力する（FM）か、選ぶか。できた問題の言葉の答えは、思いうかべてから選択肢を開く（HID）
      var FM = null, HID = false, key = null, first1 = true, rdy = false, waited = false, opened = 0, wk = 0, koe = false;   // rdy・waited・opened＝「わかった！」で答えの札を出したか、出した時こく（fuse）
      // 紙の問題（pk）は、紙と同じように、はじめから数字を自分で入れる（本人 2026-12-28「紙の問題を4択にする必要はない」）。まちがえても選ぶ形にしない。数で答えられない問題だけ、選ぶ形で出す
      // 紙の漢字の問題（本人 12-28）：「漢字は？」は指で書く、「よみは？」は ひらがなを入れる。KK＝その形（quiz.js の kaku）。お手本の線が無い字と、ほかの聞き方は、選ぶ形のまま
      var KK = null, wrt = false, trc = false, KME = 0, KKZ = 0;   // wrt＝書く画面を1回は自分から開いた、trc＝次は うすい線をなぞる
      function kaku1() { var k = pk1 && C.ansMode(s) !== 'pick' ? Quiz.kaku(x) : null; return k && k.t === 'ji' && !k.ks.every(function (c) { return KAN[c]; }) ? null : k; }
      var pk1 = o.sub === 'pk'; function form1() { return pk1 ? Quiz.formK(x) : Quiz.form(x); }
      // 紙の漢字の問題で、文の中に答えの字が見えている（写せる）時は、出した時に「見た」と残す。書かずに もどっても、選ぶ形でも、その日は段が上がらない
      function mieru() { var q = o.sub === 'pk' && !s.small && Quiz.kaku(x); if (q && q.t === 'ji') q.ks.forEach(function (k) { if ((q.pre + q.post).indexOf(k) >= 0) sawJi(k); }); }
      function how() { key = o.sub === 'pk' ? x.k : o.sub ? o.sub + lv : lv; var on1 = o.test ? C.ansMode(s) === 'self' : nf.type || C.askIn(s, key, o.sub === 'pk'); FM = on1 || pk1 && C.ansMode(s) !== 'pick' ? form1() : null; if (o.pic) FM = null; KK = FM || o.pic ? null : kaku1(); wrt = trc = false; mieru(); HID = on1 && !FM && !KK && !!o.sub && !x.only; first1 = true; }
      function log1(right) { if (!first1) return; first1 = false; kzKazu(right); if (!o.test && !FM && !KK && !HID) C.readLog(s, rk(), QuizKyouka.plain(x.q).length, right && !r.hint, T.active - q1, today()); if (!o.test) C.askLog(s, key, !!(FM || KK), right && !r.hint && !r.ezu && !r.eased); }
      function rec(miss, e) { kr = note1(kr, { b: o.sub, st: lv, x: x, h: r.hint || (r.ezu ? 1 : 0), r: !!back || !!o.re, sec: Math.min(180, T.active - t1), wk: Math.min(180, wk), ts: o.test, e: e, ho: T.ho(t1) < 0 ? 0 : 1 }, miss); }   // A4のふりかえり用に、1問ずつ残す（kiroku.js）
      // 早さを見る：問題が出てから答えるまでが C.fastSec より短いか（ヒントを見ていた間も数えるので、読んだ子は早いことにならない）。空欄つきの問題は、空欄で一度読んでいるので短くする
      function fast() { if (KK && KK.t === 'ji') return false; return !o.test && T.active - q1 < C.fastSec(s, QuizKyouka.plain(x.q).length, !!(FM || KK)) * (r.help ? 0.6 : 1); }
      // まちがえた後の数秒は、答えのボタンを押せない（問題と考え方を見る時間）。下の線が短くなる
      function hold() { if (!lock) return; var n = lock * 1000, b = el('<div class="hld"><i></i></div>'); lock = 0; cmd.classList.add('hold'); cmd.appendChild(b); T.anim(b.firstChild, [{ transform: 'none' }, { transform: 'scaleX(0)' }], n); T.wait(n).then(function () { b.remove(); cmd.classList.remove('hold'); }); }
      // 問題の箱の「もどる」：どの場面（問題・もう一度・考え方・空いている所）にも いつも同じ右上に出す（本人の依頼 2026-12-28「戻れない、やめれない」）
      function zb() { return o.quit || o.alt ? '<button data-z' + (o.alt ? '' : ' class="zbk"') + '>' + (o.alt || (o.tc ? BKI : 'あとで')) + '</button>' : ''; }
      function zOn() { on('[data-z]', function () { tojiru(); cmd.classList.remove('yom'); if (hs && r.right && !o.keep) { Hint.log(s, hlog(false)); save(); } if (o.alt && s.live) delete s.live.q; ok(null); }, cmd); }
      // 「先生に きく」：後回しにしたら true（この箱のまま次の問題へ）。b＝きかない時のボタンの字
      async function sensei(at, b) {
        cmd.innerHTML = '<div class="hd"><span class="grow">この問題、先生に きく？</span>' + (o.quit ? zb() : '') + '</div><div class="qs atq"><div>' + KY(x.q) + '</div><p>' + (o.fight ? '戦いの 後で' : '町の 知恵の先生の 所で') + '、じゅぎょうが あるよ。<br>後回しに できるのは 1回だけ。</p></div><div class="row c rt"><button class="go" data-at="1">🧑‍🏫 先生に きく</button><button data-at="0">' + b + '</button></div>'; if (o.quit) zOn();
        var ch = await new Promise(function (go) { on('[data-at]', function (b) { Sound.play('tap'); go(b.dataset.at === '1'); }, cmd); }); if (!cmd.isConnected || !ch) return false;
        C.atSet(s, x, at); if (s.live) delete s.live.q; log('atode', x.k); save(); var kz2 = o.tugi ? o.tugi(x, true) : kamiAny(true); ok(quizBox1(cmd, Object.assign({}, o, { tc: o.tc && o.tc.next(kz2), sub: 'pk', step: kz2.id, x: kz2.x, re: false, rei: 0, head: kz2.h || 'さっきのは 後で。次の 問題', lost: undefined }))); return true;
      }
      // nokosu＝ヒント・先生の画面から もどった時：入れかけの かなと「だれが」は残し、数は必ず空にする（kazuKara）
      function put(l, nokosu) {
        if (!nokosu) cmd.nyu = null; else kazuKara();
        if (cmd.classList.contains('yom')) { cmd.classList.remove('yom'); rdy = false; }   // 「わかった！」の前にヒントを見てもどった時・「よける」の後の次の問題：箱を描き直すので、ボタンも出し直す
        var IRS = Zu.iros(l);   // 「赤青黄」のように 色の名前だけで選ぶ問題は、ボタンに色の箱も出す
        T.speed(1); one = T.active; cmd.innerHTML = '<div class="hd"><span class="grow">' + (o.mz && o.mz.q2 && !o.mz.m ? KY('2問目《もんめ》') : r.right ? o.head : 'もう一度！') + '</span>' + (YA ? '<button data-i class="kzbt">' + KY('矢印《やじるし》で ヒント') + '</button>' : H ? H.zu ? '<button data-i class="kzbt"><img src="img/kakezu/blk.webp" alt="">' + (H.zu === 'yomu' ? 'ヒント' : KY('絵《え》で ヒント')) + '</button>' : '<button data-i>ヒント</button>' : '') + (KZ ? '<button data-kz class="kzbt"><img src="img/kakezu/blk.webp" alt="">' + KY('絵《え》で ヒント') + '</button>' : '') + (x.say && window.speechSynthesis ? '<button data-v>英語を聞く</button>' : '') + (r.atb ? '<button data-sen class="senb noic">🧑‍🏫 ' + KY('先生《せんせい》に きく') + '</button>' : '') + zb() + (o.flow && r.right && !r.help && !x.kz ? '<div class="flw">' + (o.toku ? tokuC(tk1(), 1) + tokuC(tk1(), 2) : '<span class="y"><i>○</i><b>' + o.flow[0] + '</b></span>') + '</div>' : o.toku && !r.right ? '<div class="flw tk2">' + tokuC(tk1(), 2) + '</div>' : '') + '</div><div class="qz' + (QuizKyouka.plain(x.q).length > 16 ? ' lg' : '') + '">' + (KZ && r.ezu ? Kakezu.color(x.q, KZ, KY) : H && H.iro && r.ezu ? Zu.color(x.q, H, KY) : KY(x.q)) + (H && H.kai ? '<i class="kai ' + H.kai + '" aria-hidden="true"><b></b><b></b><b></b><b></b></i>' : '') + '</div>' + (note === TSUZU ? '<div class="urg" role="status">' + KY(note) + '</div>' : note ? '<div class="qn' + (r.right ? r.mada ? ' hlp mda' : r.help || x.kz || r.tsk ? ' hlp' : ' sim' : '') + (KZ && (!r.right || x.kz) ? ' kzno' : '') + '"><span>' + KY(note) + '</span></div>' : '') + (KME === 2 && r.right ? '<div class="kzmi">' + Kakezu.html(KZ, { max: innerHeight < 700 ? 74 : KZ.ikutsu > 5 ? 96 : 124, yoko: innerWidth < 560 && innerHeight >= 700 ? 3 : 5 }) + '</div>' : '') + (KZ && !r.right && !r.kzd ? '<button class="kzin" data-kz>' + Kakezu.html(KZ, { max: 58 }) + '<b>' + KY('絵《え》を 指《ゆび》で 動《うご》かす') + '</b></button>' : '') + (FM ? keys() : KK ? KK.t === 'ji' ? '<button class="go rdq" data-wr>指で書く</button>' : kana() : HID ? '<button class="go rdq" data-h>答えを選ぶ</button>' : '') + '<div class="g4 g3' + (l.length === 2 ? ' two' : '') + (FM || KK || HID ? ' gone' : '') + (l.some(function (c) { return QuizKyouka.plain(c).length > 4; }) ? ' sm' : l.some(function (c) { c = QuizKyouka.plain(c); return c.length > 2 && !/^[\d.\/]+$/.test(c); }) ? ' md' : '') + (l.some(function (c) { return QuizKyouka.plain(c).length > 9; }) ? ' xs' : '') + (IRS ? ' irs' : '') + '">' + l.map(function (c, j) { return '<button data-q="' + esc(c) + '">' + (IRS ? '<span class="irt">' + IRS[j].map(function (v) { return '<i style="background:' + v + '"></i>'; }).join('') + '</span>' : '') + '<span>' + KY(c) + '</span></button>'; }).join('') + '</div>';   // span＝送りがな（走る）が、漢字と別の行に割れないように
        if (FM) keysOn(); else if (KK && KK.t === 'yomi') kanaOn(); on('[data-wr]', function (b) { if (!cmd.classList.contains('hold')) { Sound.play('tap'); wr1(b); } }, cmd); on('[data-h]', function (b) { HID = false; b.remove(); $('.g4', cmd).classList.remove('gone'); }, cmd);
        narabe(); if (KZ || YA || H && H.zu) yobu(); zOn(); on('[data-i]', function () { var go = onaji(); hint(false).then(function () { if (go()) put(l, 1); }); }, cmd); if (r.atb) on('[data-sen]', function () { Sound.play('tap'); var go = onaji(); sensei(r.atb, 'もどる').then(function (g) { if (!g && go()) put(l, 1); }); }, cmd); on('[data-kz]', function () { Sound.play('tap'); var go = onaji(); ezu().then(function () { if (r.kzd && !r.right) note = KZD(); if (go()) put(l, 1); }); }, cmd); on('[data-v]', function () { try { speechSynthesis.cancel(); var w = new SpeechSynthesisUtterance(x.say); w.lang = 'en-US'; w.rate = 0.85; speechSynthesis.speak(w); } catch (e) {} }, cmd);
        on('[data-q]', function (b) { answer(b.dataset.q, b); }, cmd); hold(); fuse(); if (KK && KK.t === 'ji' && !wrt) { wrt = true; wr1($('[data-wr]', cmd)); }
      }
      function tk1() { return Object.assign({ weak: !r.right && o.toku && o.toku.hit && agn && !!FM && !!r.blank && !!hs && hs.x < 2 && !r.hasty, coin: o.sub === 'pk' && !s.small && !x.bu && C.packTada(s, x.k, today()) }, o.toku); }
      function rk() { return (o.sub || 'ma') + '|' + x.k; }
      // 横向きでは、一言（.qn）を上の段（.hd）の中へ入れて、右のボタンと横に並べる。重ねて置かないので、一言が何行になっても、ボタンが いくつ増えても、重ならない（段の方が高くなる）。縦向きでは、もとどおり問題の下
      function narabe() {
        var q = $('.qn:not(.sim)', cmd), h = $('.hd', cmd), z = $('.qz', cmd); if (!q || !h || !z || !cmd.isConnected) return; var yoko = innerWidth > innerHeight;
        if (yoko && q.parentNode !== h) h.insertBefore(q, h.firstChild); else if (!yoko && q.parentNode === h) z.after(q);
      }
      function mijika(t) { var l = String(t).split('。').filter(Boolean), e = l.map(function (v) { return /[＝→]/.test(v); }).lastIndexOf(true), k = e < 0 ? '' : (e && !/\d.*[＝→]/.test(l[e]) ? l[e - 1] + '。' : '') + l[e], p = /^(.{1,3}?(?:《[^》]*》)?の.{1,8}?)：/.exec(t); return k && l.length > 1 && t.replace(/《[^》]*》/g, '').length > 18 ? (p && k.indexOf(p[0]) < 0 ? p[0] : '') + k : t; }   // 小さい問いの後に残す一言：式（＝・→）のある文だけにする。「いくつ？ → 27」のように前の文が要る物は、2つ残す。式が無ければ、そのまま
      if (window.ResizeObserver) new ResizeObserver(function () { narabe(); }).observe(cmd);
      // はじめは問題だけ。「わかった！」を押すと答えの札が出る（C.readWait）。1問に1回だけ
      function fuse() {
        if (rdy || o.pic || o.test || FM || KK || HID || !r.right || cmd.classList.contains('hold')) return; rdy = true;
        var t = QuizKyouka.plain(x.q), W = Yomi.guard(t, x.c).mute ? null : C.readWait(s, rk(), t, today()), g = $('.g4', cmd), end = false; if (!W || !g) return;
        cmd.classList.add('yom'); waku(g, W.cap, function () { end = true; if (g.parentNode !== cmd) return; cmd.classList.remove('yom'); waited = true; opened = T.active; wk = T.active - t1; Yomi.stop(); });   // g が箱に無い＝前の問題の時間切れなので、何もしない
        if (koe || Yomi.auto || !W.voice || !s.opt.sound || !Yomi.ok()) return;
        koe = true; T.wait(120).then(function () { if (end || g.parentNode !== cmd) return; var q = Yomi.units(cmd).filter(function (z) { return z.el && z.el.classList && z.el.classList.contains('qz'); }); if (q.length) Yomi.say(q); });
      }
      // 2けたどうし・3けたと1けた からの計算は、計算メモに書くまで答えを受け付けない（本人 2026-12-28 17:49）。まちがいには数えず、入れた答えも残す。書いた物が正しいかは見ない。大人が切れる（s.opt.nokaku）
      function noMemo() { return !!R.owari.kaku && !s.opt.nokaku && Pack.hissan(x) && !!window.Memo && !!Memo.wrote && !!Memo.now && !Memo.wrote() && !(HP && FM && (Hissan.used(HV.v) || !Hissan.kuri(HP))); }
      function urge() { var q = $('.urg', cmd); if (!q) { q = el('<div class="urg" role="status"></div>'); $('.qz', cmd).after(q); } q.innerHTML = KY('メモに 書《か》いて 計算《けいさん》してから、答《こた》えよう。'); Sound.play('guard'); if (HP && FM && HV.again) HV.again(); if (HP && FM) q.innerHTML = KY('筆算《ひっさん》の 赤《あか》い ますか、メモに 書《か》いてから、答《こた》えよう。'); else Memo.open(true); T.anim(q, [{ transform: 'scale(1.12)' }, { transform: 'none' }], 300); if (Yomi.ok()) Yomi.say(HP && FM ? '筆算の 赤い ますか、メモに 書いてから、答えよう。' : 'メモに 書いて 計算してから、答えよう。'); }
      // ヒントの中で「できた！」になった数（1つの位の数・小さい問いの答え）を、そのまま答えに入れた時は、まちがいに数えない（「合っていたのに まちがいになった」。本人 2027-01-01）。1つの数に1回だけ。2回目からは いつもの助けへ進む
      function deki(a, toi) { var n = String(a == null ? '' : QuizKyouka.plain(String(a))).match(/\d+(?:\.\d+)?/g); if (n && n.length === 1) { r.dk = r.dk || {}; r.dk[+n[0]] = r.dk[+n[0]] || 1; if (toi) r.dt = +n[0]; } }   // dt＝小さい問いの答え（答えの一部とは かぎらないので「合っているよ」と言わない）
      function tochu(v) { var n = QuizKyouka.plain(String(v)).match(/\d+(?:\.\d+)?/g), a = QuizKyouka.plain(x.a).match(/\d+(?:\.\d+)?/g); if (!r.dk || !n || n.length !== 1 || !a || a.length !== 1 || QuizKyouka.plain(String(v)).replace(n[0], '') !== QuizKyouka.plain(x.a).replace(a[0], '') || +n[0] === +a[0] || r.dk[+n[0]] !== 1) return false; r.dk[+n[0]] = 2; return true; }
      async function answer(v, b) {
          if (cmd.classList.contains('hold') || cmd.classList.contains('yom') || waited && T.active - opened < 0.25) return; var quick = fast();   // 開いた瞬間に当たった指は、答えにしない
          if (o.kaku && noMemo()) return urge();
          $$('button', cmd).forEach(function (y) { y.disabled = true; }); if (s.live) delete s.live.q;
          if (FM ? Quiz.same(v, x.a) : Quiz.pick(v, x.a, x.q)) { TOJI = null; if (r.right && quick) r.early = true; if (!r.right && FM && r.blank && hs && hs.x < 2 && agn) r.again = 1; if (!KKZ) { log1(r.right); rec(null); } KKZ = 0; r.sec = T.sec(t0); r.k = x.k; if (x.like) r.like = x.q; if (x.bu) r.bu = 1; if (hs) Hint.log(s, hlog(true)); delete r.hlog; if (H && !H.zu) Hint.after(s, back, lv, x.k, r.right && !r.hint); $$('.qn,.urg', cmd).forEach(function (e) { e.remove(); }); b.classList.add('hot'); Sound.play('get'); var up = o.done(r, o); goatPut(); $('.hd', cmd).innerHTML = '<span class="grow' + (up.big ? ' hit' : '') + '">' + up.say + '</span>'; $('.qz', cmd).innerHTML = (r.right ? '正解！' : 'できた！') + (o.toku ? tokuG(Object.assign({ weak: up.weak }, o.toku), r.right, up.exp, r.coin) : up.exp ? ' <small class="xp">経験値 ＋' + up.exp + '</small>' : ''); await T.wait(up.ms); return ok(r); }
          if (tochu(v)) { if (window.Hissan) Hissan.wipe(HV.v); try { kr = Kiroku.ans(kr, GameSave.id(), today(), { b: o.sub, st: lv, x: x, r: !!o.re, sec: T.sec(t1), tn: 1 }, v); } catch (e) { console.error(e); } var dn = +QuizKyouka.plain(String(v)).match(/\d+(?:\.\d+)?/)[0]; if (dn === r.dt) { note = dn + 'は とちゅうの 数《かず》。つづきを 考《かんが》えよう。'; if (Yomi.ok()) Yomi.say(dn + 'は とちゅうの かず。つづきを かんがえよう。'); } else { note = 'その 数《かず》は 合《あ》っているよ。でも、まだ とちゅう。ぜんぶの 数《かず》を 入《い》れよう。'; if (Yomi.ok()) Yomi.say('そのかずは あっているよ。でも、まだ とちゅう。ぜんぶの かずを いれよう。'); } Sound.play('tap'); return put(x.c); }
          if (window.Tsurai && FM && o.sub === 'pk' && !o.test && !o.probe) { var tw = Tsurai.typed(s, v, x, Date.now(), today()); if (tw) { mada(v); if (tw > 1) return tasuke(); r.mada = 1; note = '数字《すうじ》を、もう1回《かい》 入《い》れてね。'; if (Yomi.ok()) Yomi.say('すうじを、もう いっかい いれてね。'); Sound.play('tap'); return put(x.c); } }   // でたらめな数字は、まちがいに数えない
          if (r.right) { if (T.active - one < 2) r.fast = true; if (quick) r.hasty = true; } r.right = false; var s0 = s; var x0 = x; TOJI = o.test ? null : function () { if (s === s0) { C.jgMiss(s, x0.q, today(), x0.a, true); save(); } }; if (window.Hissan) Hissan.wipe(HV.v); if (o.fight) lock = C.waitSec(s, r); log1(false); rec(v); if (o.test) return ok(r); if (o.sub === 'pk' && window.Tsurai && Tsurai.soft(s, today())) FM = null; else if (soft2 && H && (!hs || hs.x < 1) || nf.type) FM = form1(); else if (FM && !pk1 && C.ansMode(s) !== 'self') FM = null;   // 「少しずつ」では、まちがえたら選ぶ形で助ける
          r.sec = T.sec(t0); r.k = x.k; if (x.like) r.like = x.q; if (x.bu) r.bu = 1;
          // おまけの問題は、1回外れたら答えと考え方を見せて終わる（宿題の足を止めない）
          if (o.probe) { delete r.hlog; o.done(r, o); Sound.play('put'); cmd.innerHTML = '<div class="hd"><span class="grow">考え方を見てみよう</span></div>' + q0(x) + '<div class="qs">' + miseru(x) + '<div>答えは <b>' + KY(x.a) + '</b></div></div><div class="row c rt"><button class="go" data-n>次へ</button></div>'; on('[data-n]', function () { ok(r); }, cmd); return; }
          // めずらしい宝箱の1問（o.mz）：1回目のまちがいは いつものヒントで もう一度。2回目は 答えと考え方を見せて、数を変えた（無ければ 同じ紙の似た）2問目へ。2問目が合えば 開く（中身は半分）。2問目も2回外れたら、答えを見せて おわり。出てすぐ（1秒未満）に押して外れた時は、そこで おわり
          if (o.mz) {
            var mz = o.mz, mn = ++mz.m, x2 = null; if (!FM && !KK && T.active - Math.max(one, opened) < 1) { mz.lose = 2; keepMiss(); Sound.play('put'); return ok(null); }
            if (mn > 1) {
              if (!mz.q2) x2 = mezu2(x); if (!x2) mz.lose = 1; note = ''; keepMiss(); if (!x2 || x2.x.k !== x.k) { if (s.pend) { s.pend.quit = false; C.settle(s); } else if (r.cnt) C.subDone(s, r, today()); save(); }   /* この問題は ここで終わり＝途中でやめたのではなく、まちがいとして今日の分に数える（今日もう一度 出る） */ Sound.play('put');
              cmd.innerHTML = '<div class="hd"><span class="grow">' + (x2 ? '見てみよう' : 'いっしょに見てみよう') + '</span>' + (x2 && o.quit ? zb() : '') + '</div>' + q0(x) + '<div class="qs' + (KZ ? ' col' : '') + '">' + (KZ ? Kakezu.html(KZ, { max: 74 }) : '') + see(x.see) + '<div>' + mezuShiki(x, KZ) + '答えは <b>' + KY(x.a) + '</b></div></div><div class="row c rt"><button class="go" data-n>' + (x2 ? KY('2問目《もんめ》へ') : 'わかった') + '</button></div>'; if (x2) zOn();
              on('[data-n]', function () {
                if (cmd.classList.contains('hold')) return; if (!x2) return ok(null); Sound.play('tap'); mz.q2 = 1; mz.m = 0; if (x2.x.k === x.k) { if (o.tc) o.tc.wr = 1; }   // 数を変えた物は、同じ問題の続き＝「まちがえた後に できた」と1回だけ数える
                ok(quizBox1(cmd, Object.assign({}, o, { tc: !o.tc || x2.x.k === x.k ? o.tc : o.tc.next(x2), step: x2.id, x: x2.x, re: false, rei: 1, head: '2問目《もんめ》', lost: undefined })));
              }, cmd); lock = 1; hold(); return;
            }
            // 絵のヒントが無い問題の1回目：その問題の考え方の1行を、ヒントに出す（答えが書いてある時は、いつもの一言）
            var h1 = !H && !KZ && !x.kz && x.see && x.see.t === 'how' && String(x.see.lines[0] || ''); if (h1 && QuizKyouka.plain(h1).indexOf(QuizKyouka.plain(x.a)) < 0) { r.blank = 1; keepMiss(); Sound.play('put'); note = 'ヒント：' + h1; put(FM || KK ? x.c : x.c.filter(function (c) { return c !== v; })); return; }
          }
          if (H || YA) { if (!hs) newHs('miss'); hs.x++; }
          var jt = !o.boss && !r.jut && C.juMiss(s, x.q, v, x.a, today()); if (jt) r.jn = (r.jn || 0) + 1;   // くり下がりの一の位を まちがえた回数（十の位だけの まちがいは数えない）
          // 2けた×2けた：頭の中だけで計算させる小さい問題は はさまない（本人 2026-12-30「メモもないので、頭の中で計算するには難しすぎ」）。1回目は もう一度、2回目から矢印の箱
          if (YA && hs.x < 2) { r.blank = 1; keepMiss(); Sound.play('put'); note = 'もう1かい！ まよったら「矢印《やじるし》で ヒント」を おしてね。'; put(x.c); return; }
          // 1回目のまちがい：途中を1つ空欄にした小さい問題をはさんで、もう一度 自分で（naoshi.js）。作れない問題は、見直す所の一言だけ
          if (H && hs.x < 2) { keepMiss(); note = H.miss ? H.miss(v) : Hint.miss(lv, x, v); Sound.play('put'); var an = r.help ? null : H.ask && H.ask(v) || (H.max ? null : Naoshi.blank(H.y || x, H, note)); if (H.fam && an && Zu.deru([an], H.fam, Pack.kumi)) an = null; if (H.fam && Zu.deru([note], H.fam, Pack.kumi)) note = 'もう一度《いちど》、ゆっくり 計算《けいさん》してみよう。'; if (r.help) r.blank = 1; if (an) { note = an.m; await toi1(an, v); if (!cmd.isConnected) return; r.blank = 1; note = mijika(an.n); } put(x.c); return; }
          // かけ算の文章題：1回目は、何を数えるかの一言と絵のボタン。2回目は、絵を開いて いっしょに動かす（1問に1回だけ）
          if (KZ && !r.blank) { r.blank = 1; keepMiss(); note = Kakezu.miss(KZ, v); Sound.play('tap'); put(x.c); return; }
          if (KZ && !r.kzd && !r.kza) { r.kza = 1; keepMiss(); lock = 0; note = Kakezu.miss(KZ, v); await ezu(); if (r.kzd) note = KZD(); if (cmd.isConnected) put(x.c); return; }
          // 言葉の問題の1回目：答えを1文字だけ空欄にして見せ、選んだ物を1つ減らして もう一度。答えの説明は2回目から
          if (!H && !o.boss && !r.blank && !x.only) { r.blank = 1; keepMiss(); Sound.play('put'); var mj = Naoshi.moji(x.a, x.c); note = x.kz ? Quiz.kzNote(x.kz, 1) : mj && KK ? '「' + mj + '」の □も 考えて、全部《ぜんぶ》 入れよう。' : mj ? '答えは「' + mj + '」。□に入る字は？' : 'もう一度、問題をよく見てみよう。'; put(x.c.filter(function (c) { return c !== v; })); return; }
          // 紙の問題は、2回まちがえたら「先生に きく」のボタンを、絵のヒントのボタンの となりに出す（入力も ヒントも ふさがない。押すまで何も起きない）
          var at0 = !r.atb; if (H && !r.atb && pk1 && !o.boss && !quick && (!o.tugi || o.tugi(x))) r.atb = C.atAble(s, x, today());
          // くり下がりのある引き算で、一の位を続けてまちがえた時：10の箱で、一の位だけを一緒に（1問に1回。dojo/ju.js）。答えは出さず、同じ問題へもどる。位の部屋（kr1）が使える問題では はさまない：一の位だけで終わるので（本人 2027-01-01）
          if (jt && r.jn > 1 && !kr1() && juCan(jt)) { r.jut = 1; keepMiss(); lock = 0; T.speed(1); var jo = await juTasuke(jt[0], jt[1]); if (!cmd.isConnected) return; note = !jo ? '' : jt[0] < 20 ? '今《いま》 出《だ》した 数《かず》を 入《い》れよう。' : '一の位《くらい》は ' + (10 + jt[0] % 10 - jt[1] % 10) + 'だったね。十の位《くらい》は、1へって いるよ。'; put(x.c); return; }
          // 絵を最後まで見た後の2回目のまちがい：答えを見せる前に、「先生に きく」を選べる画面を1回はさむ
          if (at0 && r.atb && hs.done) { keepMiss(); note = 'もう1かい やって みよう。先生《せんせい》にも きけるよ。'; put(x.c); return; }
          if ((H || YA) && !hs.done && hs.x < 4) { note = ''; lock = 0; await hint(true); if (cmd.isConnected) put(Quiz.shuffle(x.c, rnd)); return; }
          // 絵のヒントが無い紙の問題で2回まちがえて、合う授業がある時（絵のヒントがある問題は、上の「先生に きく」ボタン）：答えを見る前に、後回しにして先生に聞ける（C.atAble。1まとまりに1回。読まずに押した時は誘わない）。後回しにしたら、この箱のまま次の問題へ
          var at = !r.atb && pk1 && !o.boss && !quick && (!o.tugi || o.tugi(x)) && C.atAble(s, x, today()); if (at && (await sensei(at, '💡 考え方を 見る') || !cmd.isConnected)) return;
          if (hs) hs.g = 1; note = ''; keepMiss();
          cmd.innerHTML = '<div class="hd"><span class="grow">' + (o.lost || '考え方を見てみよう') + '</span>' + (o.quit ? zb() : '') + '</div>' + q0(x) + '<div class="qs' + (KZ ? ' col' : '') + '">' + (KZ ? Kakezu.html(KZ, { max: 74 }) : '') + miseru(x) + '<div>' + (x.see.t === 'mul' ? x.see.n[0] + 'を ' + x.see.n[1] + '回 たすよ<br>' : '') + '答えは <b>' + KY(x.a) + '</b></div></div><div class="row c rt"><button class="go" data-n>もう一度</button></div>'; if (o.quit) zOn(); on('[data-n]', function () { if (!cmd.classList.contains('hold')) put(Quiz.shuffle(x.c, rnd)); }, cmd); hold();
      }
      // でたらめに入れた数字。まちがい（w）ではなく z に残す
      function mada(v) { if (window.Hissan) Hissan.wipe(HV.v); try { kr = Kiroku.ans(kr, GameSave.id(), today(), { b: o.sub, st: lv, x: x, r: !!o.re, sec: Math.min(180, T.active - t1), z: 1 }, v); } catch (e) { console.error(e); } }
      // 助け手（tsurai.js）を出す。休む・絵をさわる・やさしい1問は、全部その画面の中だけで、何も書きとめない。終わったら、同じ箱の同じ問題へ もどる（書きとめ中の まちがい s.pend・r.right・宿題の残りは、そのまま）。もどった問題は、絵があれば先に絵、その後は選ぶ形で
      async function tasuke() {
        clearTimeout(cmd.kzT); Yomi.stop(); Tsurai.came(s, Tsurai.key(x), Date.now(), today()); save(); if (window.Rimocon && Rimocon.report) Rimocon.report(); log('tasuke', x.k);
        await Tsurai.help({ n: s.tsu.n - 1, q: x.q, x: Tsurai.easy(s, C.packOf(s), Pack.make, Math.random, today(), x), KY: KY, say: Rimocon.say, tap: function () { Sound.play('tap'); }, ok: function () { Sound.play('get'); }, stat: function (a) { s.tsu.g[a] = (s.tsu.g[a] || 0) + 1; save(); } });
        if (!cmd.isConnected) return; o.pic = 2; o.rei = 1; r.hint = r.hint || 1; FM = KK = null; HID = false; note = ''; if (KZ && !r.ezu) await ezu(); if (cmd.isConnected) put(x.c);
      }
      // 写すだけの問題を、全部の数を聞く形に替えた物（x.kz）：数の札で「1つ分は？」と聞かず、はじめに絵を指で作る（kakezu.js）。「もどる」で いつでも問題へ
      function kzE(k) { return KZ && k ? '<div class="kzu">' + Kakezu.html(Object.assign({}, KZ, { kiku: k }), { max: 74 }) + '</div>' : ''; }
      // かけ算の文を そろえる（kakezu.js の bun。s.kzb.n＝ヒント無しで合った数で、もとの文へもどしていく）。まとまり（Pack）の文は変えない。学校へ出す宿題は そのまま
      function kzN() { return s.kzb && s.kzb.n || 0; }
      function kzHi() { if (!s.kzb || s.kzb.d !== today() || !s.kzb.m) s.kzb = { n: kzN(), d: today(), k: s.kzb && s.kzb.d === today() && s.kzb.k || [], m: [], o: s.kzb && s.kzb.d === today() && s.kzb.o || 0 }; return s.kzb; }   // 今日の分。k＝数えた問題、m＝自分から開いた絵を見た問題（もどって続きから答えても残る）
      // n を動かすのは ここだけ：1つの問題は1日に1回（もどって続きから答えても、数え直さない）。ヒント・絵を見て合った時は動かさない。o＝前の問題は合った（次は、絵を自分から開かない）
      function kzKazu(right) {
        if (!KZ || KZ.kiku !== 'zenbu' || o.sub !== 'pk') return; var b = kzHi(); b.o = right ? 1 : 0; if (b.k.indexOf(x.k) >= 0) return save();
        b.k.push(x.k); if (!right || !(r.ezu || r.hint || b.m.indexOf(x.k) >= 0 || r.help)) b.n = Kakezu.susumu(b.n, right); save();
      }
      function soroe() { var b = KZ && o.sub === 'pk' && !C.gk.of(s, x.k.split(':')[0]) && Kakezu.bun(x, KZ, Kakezu.dan(kzN())); if (b) { x = Object.assign({}, x, { q: b }); KZ = Kakezu.of(x); } KME = !KZ || o.sub !== 'pk' || C.gk.of(s, x.k.split(':')[0]) ? 0 : KZ.ni && Kakezu.miseruka(x, KZ) ? 1 : Kakezu.dan(kzN()) > 1 ? 0 : b && KZ.kiku === 'zenbu' && KZ.mono && Kakezu.dan(kzN()) === 0 ? 1 : Kakezu.miseruka(x, KZ) ? 2 : 0; }
      // 文を そろえた問題は、紙のプリントと同じ形で始める（kakekami.js）。KME：1＝絵が全部見えていて、□を3つ上から／2＝答えだけ入れる。絵は、数えられる大きさで はじめから全部見える（紙の形に できない文・「いくつ分」だけを聞く文も、ここ。「1つ分の数」と「いくつ分」を2つとも聞く文は、いつも1で□2つ）／0＝もとの文だけ（絵はボタンの中）
      // 3つ目の□が はじめから合えば、その答えで正解。外れてから合った時は、まちがいを1回残してから正解。1・2つ目で外れた時は、正解でも次の段へ数えない（絵を見た時と同じ）
      async function kzKami() {
        rdy = koe = true; put(x.c); T.speed(1);   // 後ろの箱では「わかった！」と読み上げを始めない
        var v = await Kakekami.open({ kz: KZ, KY: KY, at: cmd, koe: !!s.opt.sound, miss: kzHazu, kimari: kzKimari, tap: function () { Sound.play('tap'); }, ok: function () { Sound.play('get'); }, say: kzKoe }); if (Yomi.ok()) Yomi.stop(); log('kz', x.k + ':p:' + (v.done ? 1 : 0) + v.m.join('')); if (!cmd.isConnected) return; q1 = T.active; rdy = koe = false;
        if (!v.done) { KME = 2; note = x.kz ? Quiz.kzNote(x.kz) : ''; return put(x.c); }   // もどっても、絵は見えたまま
        q1 -= 60; answer(x.a, $('button', cmd));
      }
      // さいごの□が合ったら、式や名前を見せる前に 正解を残す（見せている間に箱が消えても、なくならない。answer では もう残さない）
      function kzKimari() { if (s.live) delete s.live.q; KKZ = 1; q1 = T.active - 60; log1(r.right); rec(null); }
      // 外れた時に、その場で残す（途中で読み込み直しても消えない。ふつうの箱でまちがえた時と同じ：同じ問題は出し直さず、まちがい1件だけが残る）。i＝何番目の□
      function kzHazu(i, v) {
        if (i < 2) { mitaE(); if (kzHi().m.indexOf(x.k) < 0) s.kzb.m.push(x.k); return save(); }
        if (!r.right) return; if (s.live) delete s.live.q; r.right = false; r.blank = 1; log1(false); rec(v + Kakezu.tan(KZ.tani, v)); r.sec = T.sec(t0); r.k = x.k; if (x.like) r.like = x.q; keepMiss();
      }
      async function kzAsk(kara) { put(x.c); if (KZ) { if (kara) mitaE(); if (kzHi().m.indexOf(x.k) < 0) s.kzb.m.push(x.k); save(); T.speed(1); var v = await Kakezu.open({ modo: kara && '問題《もんだい》へ もどる', x: x, kz: KZ, KY: KY, tap: function () { Sound.play('tap'); }, ok: function () { Sound.play('get'); }, say: kzKoe }); if (Yomi.ok()) Yomi.stop(); log('kz', x.k + ':e:' + (v.done ? 1 : 0)); if (!cmd.isConnected) return; } note = Quiz.kzNote(x.kz); q1 = T.active; put(x.c); }
      // 空欄を1つうめる。まちがえた後は HintBox.mashi（並びがかわる、次は自分で数を入れる）。まちがいには数えない
      function fill(an) {
        return new Promise(function (go) {
          cmd.innerHTML = '<div class="hd"><span class="grow">' + (r.hasty ? 'ゆっくり読んでみよう' : an.q.indexOf('□') >= 0 ? '空いている所をうめよう' : '先に、ここを考えよう') + '</span>' + (o.quit ? zb() : '') + '</div><div class="q0">' + KY(x.q) + '</div>' + kzE(an.kiku) + (an.fig ? '<div class="zuf">' + HintBox.pic(an.fig, KY) + '</div>' : '') + '<div class="qz' + (an.q.length > 16 ? ' lg' : '') + '">' + KY(an.q) + '</div><div class="qn' + (!note ? ' sim' : r.right ? ' hlp' : '') + '">' + KY(note) + '</div><div class="g4 g3' + (an.c.some(function (c) { return QuizKyouka.plain(c).length > 6; }) ? ' sm sik' : '') + (an.c.length === 2 ? ' two' : '') + '">' + Quiz.shuffle(an.c, rnd).map(function (c) { return '<button data-b="' + esc(c) + '"><span>' + KY(c) + '</span></button>'; }).join('') + '</div>'; narabe(); if (o.quit) zOn();
          on('[data-b]', function (b) { if (cmd.classList.contains('hold') || HintBox.matsu(b)) return; if (b.dataset.b === an.a) { b.classList.add('hot'); return dekita(); } ng(b.dataset.b); HintBox.mashi(b.parentNode, an.a, mz, { KY: KY, tap: function () { Sound.play('tap'); }, ng: ng, ok: dekita }, b); }, cmd); hold();
          var mz = 0; function ng(v) { mz++; Sound.play('put'); if (an.h) { $('.qn', cmd).className = 'qn hlp'; $('.qn', cmd).innerHTML = KY(an.h(v)); log('kz', x.k + ':' + an.kiku + ':' + QuizKyouka.plain(v)); } }
          function dekita() { $$('button', cmd).forEach(function (y) { y.disabled = true; }); Sound.play('tap'); $('.qz', cmd).innerHTML = KY(an.n); setTimeout(go, 700); }
        });
      }
      // 紙の漢字を、文の□に指で書く（write.js）。お手本を見ずに書けたら正解、「みる」を使ったらヒントを見た正解。外れたら その場でなぞって直し、「できた」（1回目は まちがい）。なぞっても形にならなければ、もう一度なぞる。その次は先へ進む
      async function wr1(b) {
        var l = KK.ks.map(function (c) { return KAN[c]; }), one1 = l.length < 2, w = { pre: KK.pre, yomi: KK.yomi, post: KK.post };
        var g = await Write.ask({ saw: function (k) { if (!trc && r.right) C.mitaSet(s, x.k, today(), 1); sawJi(k); }, x: one1 ? Object.assign({}, l[0], w) : null, list: one1 ? null : l.map(function (v) { return { x: v, cue: 0 }; }), word: w, trace: trc, all: ALLK, tell: teller(), T: T, play: Sound.play, unlock: Sound.unlock, head: 'かみの もんだい', aim: trc ? 'なぞって おぼえよう' : 'かんじで かこう', alt: 'もどる' });
        if (g.g === 'alt' || !cmd.isConnected || !b.isConnected) return; if (g.ex) { one += g.ex; t0 += g.ex; t1 += g.ex; q1 += g.ex; }   // 書き順を見ていた間は、問題を解く時間に入れない
        var ls = g.list || [g], bad = g.g === 'miss' || ls.some(function (v) { return v.miss; });
        if (!trc) { C.kanjiPaper(s, ls, today()); save(); }   // 書けた字も、書けなかった字も、次の日からの復習に入れる
        if (!bad && !trc && r.right && C.mitaOf(s, x.k, today())) r.hint = Math.max(1, r.hint);   // 1回目の正解に数えるかは packDone が決める
        if (bad && r.right) { r.right = false; r.sec = T.sec(t0); r.k = x.k; log1(false); rec('（書けなかった）'); keepMiss(); }
        if (g.g === 'miss' && !trc) { trc = true; note = 'うすい線《せん》を なぞって 書《か》いてみよう。'; return put(x.c); }
        answer(x.a, b);
      }
      // ひらがなのボタン（紙の「よみは？」）。五十音の表の並び。゛゜と小さい字は、最後に入れた字を変える
      function kana() {
        var K = ['わらやまはなたさかあ', 'をり゛みひにちしきい', 'んるゆむふぬつすくう', 'ーれ゜めへねてせけえ', '小ろよもほのとそこお'];
        return '<div class="kyp"><div class="kyd"><output class="knv"></output><button class="er" data-kn="消す">消す</button><button class="go" data-kn="決定">決定</button></div><div class="kna">' + K.join('').split('').map(function (k) { return '<button data-kn="' + k + '"' + ('゛゜小ー'.indexOf(k) >= 0 ? ' class="mk"' : '') + '>' + (k === '小' ? 'ゃっ' : /[゛゜]/.test(k) ? '<svg viewBox="0 0 24 24" role="img" aria-label="' + (k === '゛' ? 'てんてん' : 'まる') + '"><path d="' + (k === '゛' ? 'M6 7l5 8M13 4l5 8' : 'M12 6a6 6 0 1 0 .01 0z') + '"/></svg>' : k) + '</button>'; }).join('') + '</div></div>';
      }
      function kanaOn() {
        var v = cmd.nyu && cmd.nyu.v || '', out = $('.knv', cmd), SM = 'あぁいぃうぅえぇおぉつっやゃゆゅよょわゎ', MK = { '゛': ['かきくけこさしすせそたちつてとはひふへほう', 'がぎぐげござじずぜぞだぢづでどばびぶべぼゔ'], '゜': ['はひふへほ', 'ぱぴぷぺぽ'] };
        function draw() { cmd.nyu = { v: v }; out.textContent = v || '　'; $('[data-kn="決定"]', cmd).disabled = $('[data-kn="消す"]', cmd).disabled = !v; }
        function turn(k) {                      // もう一度押すと、もとの字にもどる
          var c = v.slice(-1), i, base = c; if (!c) return;
          if (k === '小') { i = SM.indexOf(c); if (i >= 0) v = v.slice(0, -1) + SM[i % 2 ? i - 1 : i + 1]; return; }
          Object.keys(MK).forEach(function (m) { i = MK[m][1].indexOf(c); if (i >= 0) base = MK[m][0][i]; }); i = SM.indexOf(base); if (i % 2 > 0) base = SM[i - 1]; i = MK[k][0].indexOf(base); if (i >= 0) v = v.slice(0, -1) + (MK[k][1][i] === c ? base : MK[k][1][i]);
        }
        push('[data-kn]', function (b) {
          if (cmd.classList.contains('hold')) return; var k = b.dataset.kn; if (k === '決定') return v && answer(KK.ok(v) ? x.a : v, b);
          if (k === '消す') v = v.slice(0, -1); else if ('゛゜小'.indexOf(k) >= 0) turn(k); else if (v.length < 9) v += k; Sound.play('tap'); draw();
        }, cmd); draw();
      }
      // 数字のボタン。答えの形（「あまり」「cm」など）は先に出しておき、数字だけ入れる
      var HV = {}, HP = null;   // 筆算（hissan.js）の中身。まちがえた後も、赤いメモは残す
      function keys() {
        HP = window.Hissan && FM.length === 2 && !FM.who && !FM[0].trim() && !FM[1].trim() ? Hissan.of(QuizKyouka.plain(x.q)) : null;
        var dot = /\d\.\d/.test(x.q + x.c.join()), K = dot ? ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '.', '消す', '決定'] : ['1', '2', '3', '4', '5', '消す', '6', '7', '8', '9', '0', '決定'];
        return '<div class="kyp"><div class="kyd' + (FM.who ? ' kyw' : '') + '">' + (FM.who ? '<div class="kyn">' + FM.nm.map(function (t, i) { return '<button data-w="' + i + '">' + KY(esc(t)) + '</button>'; }).join('') + '</div>' + (FM.mid ? '<span>' + KY(FM.mid) + '</span>' : '') : '') + (HP ? Hissan.html(HP) : FM.map(function (t, i) { return (t.trim() ? '<span>' + KY(esc(t.trim()).replace(/^時$/, '時《じ》').replace(/^分$/, '分《ふん》')) + '</span>' : '') + (i < FM.length - 1 ? '<button data-f="' + i + '" aria-label="答えの数"></button>' : ''); }).join('')) + '</div><div class="kyg' + (dot ? ' dot' : '') + '">' + K.map(function (k) { return '<button data-y="' + k + '"' + (k === '決定' ? ' class="go"' : k === '消す' ? ' class="er"' : '') + '>' + k + '</button>'; }).join('') + '</div></div>';
      }
      function keysOn() {
        var N0 = cmd.nyu, V = N0 && N0.V && N0.V.length === FM.length - 1 ? N0.V : FM.slice(1).map(function () { return ''; }), at = N0 && N0.V === V ? N0.at : 0, full = function (t) { return /^\d+(\.\d+)?$/.test(t); }, okb = function () { return $('[data-y="決定"]', cmd); }, hz = null;
        function draw() { cmd.nyu = { V: V, at: at, who: FM.at }; $$('[data-f]', cmd).forEach(function (b, i) { b.textContent = V[i] || '　'; b.classList.toggle('on', i === at); if (ket()) { b.classList.add('ket'); b.innerHTML = Array.from({ length: Math.max(r.ket, V[i].length) }, function (_, j) { return '<s' + (V[i][j] ? ' class="ari"' : '') + '>' + (V[i][j] || (r.oita && r.oita[r.ket - 1 - j] != null ? '<u>' + r.oita[r.ket - 1 - j] + '</u>' : '')) + '</s>'; }).join(''); } }); if (HP && r.oita) $$('.hsn [data-hs^=a]', cmd).forEach(function (e) { var c = r.oita[e.dataset.hs.slice(1)]; if (c != null) e.dataset.u = c; }); var g = okb(); $$('[data-w]', cmd).forEach(function (b, i) { b.classList.toggle('on', i === FM.at); }); g.disabled = !full(V[at]) || !!FM.who && FM.at < 0; var nx = V.some(function (t, i) { return i !== at && !full(t); }); g.dataset.nx = nx ? '1' : ''; g.textContent = nx ? '次' : '決定'; }
        // r.oita＝位の部屋で数えた数。答えの箱（筆算は 答えのます）の その位に うすく出す（「55、4」のように、数えた1つだけを答えにしていた。2027-01-01）
        // 位の部屋を最後まで見た後は、答えの箱を 位の数だけ ならべる。1つだけ入れて「決定」を押しても、まちがいにせず、空いた箱を知らせる（本人 12-31「62なのに 6と言った」）
        function ket() { return r.ket > 1 && !HP && FM.length === 2; }
        // 位の部屋を見た後は、けたの数が合う時だけ 答え合わせをする（筆算・「だれが」の問題でも）。足りない・多い数は、まちがいに数えず 入れ直し
        function awanai() { return r.ket > 0 && FM.length === 2 && V[0].length !== r.ket; }
        function press(k) {
          if (cmd.classList.contains('hold')) return;
          if (k === '決定') { if (!full(V[at]) || FM.who && FM.at < 0) return; if (awanai()) { if (HP) hz.kara(); else { V[0] = ''; draw(); } var ak = $(HP ? '.hsn .a.on' : ket() ? '.ket s' : '[data-f]', cmd); if (ak) T.anim(ak, [{ transform: 'none' }, { transform: 'scale(1.35)', background: '#ffd84d' }, { transform: 'none' }], 700); return Sound.play('put'); } var n = V.findIndex(function (t) { return !full(t); }); if (n >= 0) { at = n; return draw(); } return answer(Quiz.typed(FM, V), okb()); }
          if (hz) { if (T.paused) return; hz.press(k); return Sound.play('tap'); }
          if (k === '消す') V[at] = V[at].slice(0, -1); else if (V[at].length < 9 && !(k === '.' && (!V[at] || V[at].indexOf('.') >= 0))) V[at] = V[at] === '0' && k !== '.' ? k : V[at] + k;
          Sound.play('tap'); draw();
        }
        if (FM.who) { FM.at = N0 && N0.V === V && N0.who >= 0 ? N0.who : -1; on('[data-w]', function (b) { if (cmd.classList.contains('hold')) return; FM.at = +b.dataset.w; Sound.play('tap'); draw(); }, cmd); }
        on('[data-f]', function (b) { at = +b.dataset.f; draw(); }, cmd); push('[data-y]', function (b) { press(b.dataset.y); }, cmd); if (HP) { if (HV.k !== x.k) HV = { k: x.k, v: {} }; hz = Hissan.on($('.hsn', cmd), HP, HV.v, function () { if (hz) V[0] = hz.value(); draw(); }); V[0] = hz.value(); HV.again = hz.again; if (V[0]) hz.again(); } draw();
        var box = $('.kyp', cmd); cmd.kakiN = function () { if (!box.isConnected) return; at = 0; if (HP) hz.kara(); else draw(); };   // kazuKara の後に、いま出ている箱を描き直す
        document.addEventListener('keydown', function kd(e) {     // キーボードでも入れられる
          if (!box.isConnected) return document.removeEventListener('keydown', kd); if (T.paused || document.querySelector('.ov:not(.qd)')) return;
          var k = /^[0-9.]$/.test(e.key) ? e.key : e.key === 'Backspace' ? '消す' : '', b = k && $('[data-y="' + k + '"]', cmd); if (b && !b.disabled) { e.preventDefault(); press(k); }
        });
      }
      // 絵のヒントを出せなかった算数の問題の番号（新しい物から60こ）。多い形から zu.js に型を足す（README「紙の問題の、絵で ヒント」）
      function yomu1() { var p = Pack.all().filter(function (p) { return p.fam && x.k.indexOf(p.id + ':') === 0; })[0], F = p && Pack.fams(p), h = Zu.yomu(x); if (h && F && Zu.moreru(h, F, Pack.kumi)) h = Zu.yomu(x, true); if (h) h.fam = F || null; return h; }   // どの型にも合わない問題でも、ヒントのボタンは必ず出す（本人 12-30「なんでヒントないんですか」）
      function zunashi() { if (!Zu.hoshii(x) || !x.k) return; var l = s.zun = (s.zun || []).filter(function (k) { return k !== x.k; }); l.push(x.k); if (l.length > 60) l.shift(); }
      // 紙の問題の 絵のヒントを決める。ボスは「テスト」なので はじめは出さず、1回まちがえた後（ランプは もう付かない）に、ここで決めて ふつうの問題と同じ助けを出す
      function enoH() { KZ = !H && !o.test && !o.probe && window.Kakezu ? Kakezu.of(x) : null; if (o.mz && o.mz.q2 && !o.mz.m) note = '2問目《もんめ》が 合《あ》えば、宝箱《たからばこ》が 開《あ》くよ。' + (KZ ? '「絵《え》で ヒント」を 見《み》ても いいよ。' : ''); if (o.sub === 'pk' && !H && !KZ && !o.test && !o.probe) { H = Zu.of(x); if (!H) zunashi(); else { var pz = Pack.all().filter(function (p) { return p.fam && x.k.indexOf(p.id + ':') === 0; })[0]; H.fam = pz ? Pack.fams(pz) : null; if (pz && Zu.moreru(H, H.fam, Pack.kumi)) H = null; } if (!H) H = yomu1(); } }
      function start() { cmd.ban = {}; if (o.test) OS.done(s); else OS.ask(s, Kiroku.kof(x), x.q && QuizKyouka.plain(x.q)); if (s.live && !o.test && !o.probe) { s.live.q = JSON.parse(JSON.stringify({ sub: o.sub, step: lv, x: x })); save(); } kr = null; t1 = T.active; H = o.sub || o.test || o.boss ? null : Hint.make(lv, x); KME = KKZ = 0; KZ = null; if (o.sub === 'pk' || !o.boss && !o.noe) enoH(); soroe(); clearTimeout(cmd.kzT); if (cmd.kzf) cmd.kzf = null; if (s.kzs && s.kzs.d === today() && s.kzs.k.indexOf(x.k) >= 0) r.ezu = 1; Yajirushi.reset(); Yajirushi.now = o.test || o.probe || (o.boss || o.noe) && o.sub !== 'pk' || !Yajirushi.of(x) ? null : { k: x.q, f: function () { return hint(false); } }; YA = !!Yajirushi.now; hs = H && o.keep && o.keep.hs || H && H.zu && kp && s.pend && s.pend.hlog && s.pend.hlog.k === x.k && Object.assign({}, s.pend.hlog) || null; how(); q1 = T.active;
        if (o.pic === 2 && KZ) { put(x.c); return void ezu().then(function () { if (cmd.isConnected) put(x.c); }); }   // 助け手を呼んだ問題が もどってきた時：はじめから絵で
        if (KME === 1 && r.right) { o.tasuke = 0; return kzKami(); } var jun = x.kz && x.kz.kiku === 'zenbu' && r.right && !o.test && !(KZ && s.kzb && s.kzb.d === today() && s.kzb.o); if (o.tasuke && o.tasuke === x.k) return hiraku(jun); if (jun && KME === 2) note = Quiz.kzNote(x.kz); else if (jun) return kzAsk(); if (!nf.help || !H || H.zu || YA) return put(x.c); var an = Naoshi.blank(x, H);   // 続けてまちがえた子には、答える前に途中を1つうめる
        r.help = 1; r.hint = Math.max(1, r.hint); note = H.look; if (!an) return put(x.c); toi1(an, '').then(function () { if (!cmd.isConnected) return; note = an.n; q1 = T.active; put(x.c); }); }
      // 同じ問題で2回もどった後：いつもの問題を出してから、絵の ヒントを 自分から開く。絵が作れない型は、考え方の1行目（答えが書いてある時は出さない）
      function hiraku(jun) {
        o.tasuke = 0; if (jun) return kzAsk(true);   /* 順に聞く かけ算は、1回目から絵が開く形（kzAsk）と同じ */ if (!KZ && !H && !YA) { var g = x.see && x.see.t === 'how' && x.see.lines && x.see.lines[0], P = function (t) { return QuizKyouka.plain(String(t)).replace(/[\s　]/g, ''); }, n = P(x.a).match(/^\d+/); if (g && !(n ? (P(g).match(/\d+/g) || []).indexOf(n[0]) >= 0 : P(g).indexOf(P(x.a)) >= 0)) { note = g; r.tsk = 1; r.hint = Math.max(1, r.hint); kzKoe(g); } return put(x.c); }
        put(x.c); if (H && !hs) newHs('modo'); (KZ ? ezu(true) : hint(false, H && H.show1 ? 1 : 2)).then(function () { if (!cmd.isConnected) return; if (KZ && r.kzd && !r.right) note = KZD(); put(x.c); });   // 間をあけずに開く（待つ間に答えたり もどったりすると、答えの後の画面に重なる）
      }
      function make() {
        back = o.sub || o.test || o.boss ? null : Hint.due(s); x = back && Quiz.similar(back.st, back.k, rnd); note = ''; if (x && nf.type && !Quiz.form(x)) x = null;
        if (x) { lv = r.step = back.st; note = 'さっきと同じ考え方で解ける問題だよ。'; } else { back = null; var m = C.maMake(s, lv, rnd, today(), !!(o.boss || o.test)); x = m.x; lv = r.step = m.step; for (var i = 0; nf.type && !Quiz.form(x) && i < 40; i++) x = Quiz.make(lv, rnd); } start();
      }
      Bgm.hush(true); if (o.x) { x = o.x; if (wr) note = TSUZU; if (o.kv && o.kv.q === x.k) note = heyaN(uke(o.kv.k, o.kv.v)) || note; start(); } else make();
    }).then(function (r) { Bgm.hush(false); return r; });
  }
  // 5・6さい の1問（数える・かたち・ことば。chiisai.js）。どの画面でも、算数や漢字の代わりに出る。返す物は quizBox と同じ形
  // 指で線を引く1問（てんつなぎ・かずつなぎ・めいろ）。広い所がいるので、戦いの上に画面いっぱいで出す。「べつの もんだい」で、いつもの4択へ（まちがいには数えない）
  function kamiS() { var k = s.small.kami; if (k && k.d === today() && k.n < 6) return k; var S = s.small, D = S.kd = S.kd || {}, l = S.age >= 5 ? Pack.chi() : [], p = l.filter(function (x) { return (D[x.id] || 0) < 3; })[0]; return p ? { id: p.id, k: p.k, lv: Yubi.KINDS.indexOf(p.k) < 0 ? null : Math.min(Yubi.LV[p.k] - 1, Math.max(p.lv, Yubi.level(S, p.k) - 1)) } : null; }   // 今日撮った紙と同じ種類の問題。6問できるまでは、2問に1回出す。その後は、親のリモコンから届いた紙（Pack.chi、1ページ3問、新しい日からページの順）。段は、その子の今の段より2つ以上は下げない
  function kamiN(P) { if (!P) return; if (!P.id) { P.n++; return; } var D = s.small.kd, l = Pack.chi(); D[P.id] = (D[P.id] || 0) + 1; Object.keys(D).forEach(function (i) { if (!l.some(function (x) { return x.id === i; })) delete D[i]; }); }
  // 1回でできたごほうび（点つなぎ・かずつなぎ、本人 2027-01-02）。数は rules.json の learn.ikkai。S.yt＝まちがえたまま閉じた問題 { k 種類, lv 段, x 問題, d 日 }。その日のうちは同じ問題を、コインなしで出す（開き直しても「1回で」には もどらない）
  function ytOf(S, kind) { var y = S.yt; return y && y.d === today() && (!kind || y.k === kind) ? y : null; }
  function ikkai(S, kind, lv) { var n = C.ikCoin(kind), y = ytOf(S, kind); return { coin: n, tame: !(S.ik && S.ik[kind]), was1: n && y ? y.x : null, lost: function (x) { S.yt = { k: kind, lv: lv, x: x, d: today() }; save(); }, won: function () { C.ikGet(s, S, kind); save(); } }; }
  async function yubiBox(cmd, o, kind, P) {                  // P＝撮った紙（その紙の種類を出す番の時だけ）
    var S = s.small, Y = ytOf(S, kind), lv = Y ? Y.lv : P && P.lv != null ? P.lv : Yubi.level(S, kind), ip = null, t0 = T.active, w = el('<div class="ov yov noruby novb' + (T.still ? ' still' : '') + '" style="background-image:url(' + scenery('kusa') + ')"><div class="yov1"></div><button data-z>べつの もんだい</button></div>'); if (o.flow && /fu-p/.test(o.flow[0])) w.appendChild(el('<div class="fu-b">' + o.flow[0] + '</div>')); /* 2人で こうげき：何のための問題かを、すみの絵で（futari.js） */ document.body.appendChild(w); Bgm.hush(true); T.speed(1); OS.ask(s, kind, SMN[kind]);
    var p = Yubi.one(Object.assign(ikkai(S, kind, lv), { box: $('.yov1', w), kind: kind, lv: lv, speak: Yomi.ok(), sound: function (n) { Sound.unlock(); Sound.play(n); }, me: friendArt(s.friend).idle, pet: friendArt(s.friend).joy, still: T.still, demo: !(S.fl && S.fl[kind]), each: function (x, ok, m) { seen = x; ip = m; note2(kind, x, ok, Object.assign({ lv: lv, sc: Math.round(T.sec(t0)), ho: T.ho(t0) < 0 ? 0 : 1 }, m)); } })), seen = null, skip = false; on('[data-z]', function () { skip = true; p.stop(); }, w);
    var hit = await p; Yomi.stop(); Bgm.hush(false); w.remove(); if (hit === null) { if (skip && !seen) { delete S.yt; note3(kind, lv, Math.round(T.sec(t0))); if (!P) { C.smallSkip(s, kind, today()); save(); } } return null; } kamiN(P); delete S.yt;
    var r = { small: kind, lv: lv, k: kind, coin: ip && ip.ip ? C.ikCoin(kind) : 0, right: hit, eased: false, fast: false, hint: 0, sec: T.sec(t0) }; return smallEnd(cmd, o, r);
  }
  async function smallEnd(cmd, o, r) {
    var up = o.done(r, o); cmd.innerHTML = '<div class="hd"><span class="grow' + (up.big ? ' hit' : '') + '">' + up.say + '</span></div><div class="qz">' + (r.right ? '⭐' : '👍') + (o.toku ? tokuG(o.toku, r.right, up.exp, r.coin) : (up.exp ? ' <small class="xp">経験値 ＋' + up.exp + '</small>' : '') + (r.coin ? tokuG({}, r.right, 0, r.coin) : '')) + '</div>'; await T.wait(up.ms); return r;
  }
  async function smallBox(cmd, o) {
    // 種類は、毎日の計画（keikaku.js）の割合で混ぜる。撮った紙がある日は、2問に1回、紙と同じ種類。戦いの外のせまい所は、4択の3つだけ
    var S = s.small, wide = !o.quit && !!$('.arena'), yt = wide && ytOf(S), P = wide && !yt && kamiS() && (S.y = (S.y || 0) + 1) % 2 === 0 ? kamiS() : null, kind = yt ? yt.k : P ? P.k : Keikaku.next(S, wide ? null : Keikaku.PICK);
    if (Yubi.KINDS.indexOf(kind) >= 0) { var me = scene, z = await yubiBox(cmd, o, kind, P); if (z || me !== scene) return z; if (P && P.id) kamiN(P); P = null; kind = Keikaku.next(S, Keikaku.PICK); }   // 「べつの もんだい」を押したら、4択へ
    if (kind === 'kotoba' && !Yomi.sure()) kind = 'onaji';   // ことばの問題は、声が出ないと答えられない
    var lv = Math.max(0, Math.min(Chiisai.max(S, kind), S.lv[kind] || 0)), x = Chiisai.make(kind, lv, Math.random, S.was), r = { small: kind, lv: lv, k: x.key, right: true, eased: false, fast: false, hint: 0 }, t0 = T.active, talk = Yomi.ok(), stop, quit = new Promise(function (ok) { stop = function () { Yomi.stop(); ok(-1); }; });
    S.was = x.key; OS.ask(s, x.key, SMN[kind]); Bgm.hush(true); T.speed(1); var say = function (t) { if (talk) Yomi.say(t); };
    cmd.innerHTML = '<div class="chb noruby novb k' + kind + '"><div class="chx">' + (o.quit ? '<button data-z class="zbk">' + BKI + '</button>' : '') + (talk ? '<button data-s aria-label="もう一度読む">🔊</button>' : '') + '</div>' + (o.toku && Chiisai.face(x).indexOf('⭐') < 0 ? '<div class="flw tks">' + tokuC(o.toku, 1) + tokuC(o.toku, 2) + '</div>' : '') + '<div class="chc">' + Chiisai.face(x) + '</div></div>'; var box = $('.chb', cmd);
    on('[data-z]', stop, cmd); on('[data-s]', function () { say(x.yo || x.say); }, cmd); say(x.yo || x.say);
    var hit = await Chiisai.solve(box, x, { say: say, sound: function (n) { Sound.play(n); }, miss: function () { var tk = $('.tks .t1', cmd); if (tk) tk.remove(); }, quit: quit, wait: function (ms) { return Promise.race([quit, T.wait(ms)]); } }); Bgm.hush(false); if (hit === null) return null; if (P && P.id) kamiN(P); note2(kind, x, hit, { lv: lv, sc: Math.round(T.sec(t0)), ho: T.ho(t0) < 0 ? 0 : 1 });
    r.right = hit; r.sec = T.sec(t0); return smallEnd(cmd, o, r);
  }
  var OS = null;   // 「教えた」の印（oshi.js・oshi_e.js）。問題を出した時に OS.ask、くわしい記録を残した時に OS.note
  var askedAt = 0;   // 最後に問題に答えた時（遊んでいる秒）。冒険・レース・洞窟・ミニゲームの、どこの答えもここを通る
  // 問題の無い間に、どこで遊んでいたか（夕方の比べで「どこに居たか分からない」が残ったため、2026-12-29）。60秒以上あいたら log に { k: 'aki', n: '場所と秒', x: 秒 } を1行。180秒ごとに区切る（とちゅうで閉じても残る）。画面には出さない
  //   場所＝もんだい・じゅぎょう・レース・ミニゲーム（mi:名前）・自分の家（ie）・上に出ている画面（ov:名前）・いまの場面（地図・戦い・洞窟など）
  var dokoS = {}, dokoN = 0, dokoA = 0;
  function dokoAsobi() {
    var q = document.querySelector('.jgo'), l, p; if (q) return 'jugyou'; if (document.querySelector('.ov.qd')) return 'toi'; if (document.querySelector('.rc')) return 'race'; if (window.Mini && Mini.now) return 'mi:' + (Mini.now.id || 'erabu'); if (window.Tochi && Tochi.now) return 'ie';
    l = document.querySelectorAll('body > .ov'); if (l.length) { l = l[l.length - 1]; p = l.querySelector('.panel'); return 'ov:' + ((p && p.className.replace(/\b(panel|noruby|novb)\b/g, '').trim() || l.className.replace(/\b(ov|mid)\b/g, '').trim()).split(/\s+/)[0] || '?'); }
    return (scene && scene.className || app.firstElementChild && app.firstElementChild.className || '?').split(/\s+/)[0] || '?';
  }
  function dokoTick(d) {
    var end = dokoA !== askedAt; if (end || dokoN >= 180) { if (dokoN >= 60) log('aki', Object.keys(dokoS).sort(function (a, b) { return dokoS[b] - dokoS[a]; }).slice(0, 4).map(function (k) { return k + ' ' + Math.round(dokoS[k]); }).join('、'), Math.round(dokoN)); dokoS = {}; dokoN = 0; dokoA = askedAt; }
    var k = dokoAsobi(); dokoS[k] = (dokoS[k] || 0) + d; dokoN += d; if (s && s.friend) { C.kiro(s, today(), 't', k.replace(/^(mi|ov):.*/, '$1'), d); if (hima()) C.kiro(s, today(), 'h', null, d); } if (window.Yame) Yame.tick(k, d);
  }
  function note1(e, o, miss) { askedAt = T.active; if (miss != null && o.x) { C.jgMiss(s, o.x.q, today(), o.x.a); C.djMiss(s, o.x.q, today()); C.juMiss(s, o.x.q, miss, o.x.a, today()); } if (!e && (!o.b || o.b === 'ma' || o.b === 'pk')) Sasoi.done(miss == null, o.x && o.x.a); if (!o.b || o.b === 'ma' || o.b === 'pk') Yajirushi.jibun(o.x, miss == null, !!e); if (!e && o.b === 'pk' && !o.pt) { var k = String(o.x.k).split(':'), p = Pack.all().filter(function (q) { return q.id === k[0]; })[0]; if (p) o = Object.assign({ pt: p.t, m: p.m && p.m[k[1]] || '', bk: p.bk, pg: p.pg }, o); } if (s.osn && s.osn.tk) o.tk = 1; try { e = Kiroku.ans(e, GameSave.id(), today(), o, miss); OS.note(e, o.x ? Kiroku.kof(o.x) : '', o.x && QuizKyouka.plain(o.x.q), o.sec); return e; } catch (x) { console.error(x); return e; } }
  var SMN = { kazu: 'かず', onaji: 'おなじ', kotoba: 'ことば', ten: 'てんつなぎ', musubi: 'かずつなぎ', meiro: 'めいろ' };
  function note2(kind, x, ok, m) { askedAt = T.active; OS.note(Kiroku.small(GameSave.id(), today(), kind, x, ok, m), [x && x.key || kind].concat(Yubi.KINDS.indexOf(kind) >= 0 ? kind : []), SMN[kind] || 'もんだい', m && m.sc); }   // 小さい子の問題。m＝段と秒
  function note4(f) { askedAt = T.active; var a = [].slice.call(arguments, 1), x = a[2]; OS.note(Kiroku[f].apply(Kiroku, a), a[5] || Oshi.key(a[3], x.k), f === 'kana' ? x.pic + ' ' + x.word : '漢字「' + (x.pre || '') + x.k + (x.post || '') + '」', a[3] && a[3].sec); }   // 漢字（kanji）・ひらがな（kana）を書いた時
  function note3(kind, lv, sec) { Kiroku.small(GameSave.id(), today(), kind, {}, 0, { lv: lv, sc: sec, sk: 1 }); }   // 「べつの もんだい」で飛ばした物（毎日の計画だけに使う。ふりかえりや印刷には出さない）
  // 今日の問題を子どもが自分で印刷するボタン（insatsu.js）。今日1問も解いていなければ何も出ない
  // 宿題が残っている間は出さない（1日1枚にまとめるため）。紙の問題を解いた日は「壁に貼る紙」（kabe.js）、ほかの日は「今日の問題」（insatsu.js）
  function printOn(box) { if (!box && (hwLeft() || s.pack && nextN())) return; return A4.printBtn(box || $('.prt'), { kid: GameSave.id(), day: today(), pics: Kabe.pics(s, ART, C, ''), name: s.hero.name, small: !!s.small, unit: function () { return ''; }, subs: C.SUBS, Quiz: Quiz }); }
  // □と○が いっしょに出る時は、同じ大きさの絵にする（字のままだと、端末によって○が小さい）。字は残すので、読み上げは変わらない
  function KATA(h) { var a = /[□▢]/.test(h), b = /[○◯]/.test(h), c = /△/.test(h); return a + b + c < 2 ? h : h.replace(/[□▢○◯△]/g, function (k) { return '<span class="zk ' + (/[□▢]/.test(k) ? 's' : k === '△' ? 't' : 'c') + '">' + k + '</span>'; }); }
  function q0(x) { return '<div class="q0 qk">' + KY(x.q) + '</div>'; }   // 考え方の画面にも、もとの問題を出す（本人 2026-12-29「少し理解できない問題です」）
  function KY(t) { return KATA(QuizKyouka.ruby(t)); }   // 教科の問題の「漢字《かんじ》」を ふりがなにする
  function miseru(x) { return Yajirushi.kaki(x) || see(x.see); }   // 考え方。2けた×2けたは、書きこまれた筆算（yajirushi.js）
  function see(v) {                        // 5こ×2れつ＝10の かたまりで見せる。かけざんは、同じ数の かたまりを ならべる
    if (v.t === 'how') return '<div class="how">' + v.lines.map(function (l) { return '<p>' + KY(l).replace(/(?:\d+[＋－−×÷])+\d+＝\d+。?/g, '<span class="sk">$&</span>') + '</p>'; }).join('') + '</div>';
    var a = v.n[0], b = v.n[1], all = v.t === 'mul' ? a * b : a + b, size = v.t === 'mul' ? a : 10, o = '', i;
    for (i = 0; i < all; i++) o += (i % size ? '' : (i ? '</span>' : '') + '<span class="tf">') + '<i class="' + (v.t === 'mul' ? (Math.floor(i / size) % 2 ? 'b' : '') : i < a ? '' : v.t === 'sub' ? 'x' : 'b') + '"></i>';
    return '<div class="dt' + (all > 20 ? ' sm' : '') + '" style="--n:' + Math.min(5, size) + '">' + o + '</span></div>';
  }

  // ---- たまご・しんか ----
  // ためてある知らせ（s.news）を順に見せ、待っている たまごが あれば えらんでもらう。画面が変わったら false
  async function tellAll(me) {
    var was = s.friend + C.stage(s, s.friend), nw = s.news && s.news.length; if (nw) Bgm.play('evolve'); while (s.news && s.news.length) { var x = s.news.shift(); save(); await ({ egg: found, tano: tano, hatch: hatch, grow: grow, legend: joined, gift: gifted, got: built })[x.k](x.id); if (x.k === 'grow' && x.id === s.friend) was = ''; if (me !== scene) return false; hud(); } if (nw) tune();
    var l = C.T.eggChoice(s.hero, C.ownKid(s)); if (!l.length) { if (was === s.friend + C.stage(s, s.friend)) return true; field(); return false; }   // 連れている子の絵が変わったら、歩く画面を かき直す
    var i = await ask((l.length > 1 ? 'どちらのたまごを<br>あたためる？' : 'このたまごを<br>あたためよう！'), l.map(function (e) { return '<img src="' + eggPic(e.type, 0) + '" alt=""><span>' + blk(e.type) + ' ' + R.types[e.type] + '</span>'; }), 'nw egs');
    C.T.eggWarm(s.hero, l[i].id); Sound.play('get'); save(); if (me !== scene) return false; if (was !== s.friend + C.stage(s, s.friend)) { field(); return false; } hud(); return true;
  }
  // 家の外の戦いのあと、その場で見せる知らせ：上がったレベル・落ちた たまご・かえった子・進化・あたためる たまご。画面は変えない。連れている子の絵が変わったら、新しい絵を返す
  async function eggHere(lv) {
    var me = scene, was = s.friend + C.stage(s, s.friend), l, i, x, a; if (lv.v < s.hero.lv) { i = lv.v; lv.v = s.hero.lv; await grew(i, true); } if (me !== scene) return null;
    if (s.news && s.news.length) Bgm.play('evolve'); while (s.news && s.news.length) { x = s.news.shift(); save(); await ({ egg: found, tano: tano, hatch: hatch, grow: grow, legend: joined, gift: gifted, got: built })[x.k](x.id); if (me !== scene) return null; }
    l = C.T.eggChoice(s.hero, C.ownKid(s)); if (l.length) { i = await ask((l.length > 1 ? 'どちらのたまごを<br>あたためる？' : 'このたまごを<br>あたためよう！'), l.map(function (e) { return '<img src="' + eggPic(e.type, 0) + '" alt=""><span>' + blk(e.type) + ' ' + R.types[e.type] + '</span>'; }), 'nw egs'); C.T.eggWarm(s.hero, l[i].id); Sound.play('get'); save(); }
    if (me !== scene) return null; Bgm.play('build'); if (was === s.friend + C.stage(s, s.friend)) return null; a = friendArt(s.friend); return { idle: a.idle, joy: a.joy, flip: a.flip };
  }
  // 洞窟で敵が たまごを落とした時に、その場で見せる：ひろった知らせと、あたためる たまご。ほかの知らせ（かえった・進化）は、今までどおり地図にもどってから
  async function eggCave(me) {
    var t = (s.news || []).slice(-1)[0]; if (t && t.k === 'tano') { await tano(t.id); if (me !== scene) return; var i1 = s.news.indexOf(t); if (i1 >= 0) s.news.splice(i1, 1); hud(); return save(); }
    await found('drop'); if (me !== scene) return; var i0 = (s.news || []).findIndex(function (x) { return x.k === 'egg' && x.id === 'drop'; }); if (i0 >= 0) s.news.splice(i0, 1); save();   // 見せ終わってから1つだけ消す（見ている途中で閉じても、地図にもどった時にもう一度知らせる）
    var l = C.T.eggChoice(s.hero, C.ownKid(s)); if (!l.length) return save(); var i = await ask((l.length > 1 ? 'どちらのたまごを<br>あたためる？' : 'このたまごを<br>あたためよう！'), l.map(function (e) { return '<img src="' + eggPic(e.type, 0) + '" alt=""><span>' + blk(e.type) + ' ' + R.types[e.type] + '</span>'; }), 'nw egs');
    if (me !== scene) return; C.T.eggWarm(s.hero, l[i].id); Sound.play('get'); return save();
  }
  function found(by) { Sound.play('get'); return talk(by === 'drop' ? A.story.eggDrop : A.story.egg, eggTop()); }
  // 絵の動きが おわってから ボタンを出す
  function kn(h) { return s.small ? Ruby.kana(h) : h; }   // 小さい子には かなだけで出す
  function stage(html, txt, btns, play) {
    var p = ask('<div class="stg2">' + html + '</div><div class="stx">' + kn(txt) + '</div>', btns.map(kn), 'nw'), o = $$('.ov', document.body).pop(); o.classList.add('wt2');
    play(o).then(function () { o.classList.remove('wt2'); }); return p;
  }
  async function hatch(id) {
    var t = C.mon(id).type, at = ART.egg.at, z = at[2] * 100; await load([4, 5, 6].map(function (n) { return eggPic(t, n); }).concat(kidPic(id, C.stage(s, id), 'idle')));
    var i = await stage('<img class="e0" src="' + eggPic(t, 4) + '" alt=""><span class="e1"><img src="' + eggPic(t, 5) + '" alt=""><img class="by fl" src="' + kidPic(id, C.stage(s, id), 'idle') + '" alt="" style="width:' + z + '%;height:' + z + '%;left:' + (at[0] * 100 - z / 2) + '%;top:' + (at[1] * 100 - z * 0.953) + '%"><img src="' + eggPic(t, 6) + '" alt=""></span>',
      '<b>' + esc(C.nameOf(s, id)) + 'が生まれた！</b><br>' + blk(t) + ' ' + R.types[t] + '属性の仲間だ。', ['連れて行く', '今はいい'], async function (o) {
        var e = $('.e0', o); for (var n = 0; n < 3; n++) { Sound.play('dig'); await T.anim(e, [0, -9, 9, -6, 0].map(function (v) { return { transform: 'rotate(' + v + 'deg)' }; }), 330); await T.wait(160); }
        $('.stg2', o).classList.add('op'); Sound.play('friend'); await T.anim($('.by', o), [{ transform: 'scaleX(-1) translateY(30%)' }, { transform: 'scaleX(-1) translateY(-12%)', offset: 0.6 }, { transform: 'scaleX(-1)' }], 600);
      });
    if (i === 0) { s.friend = id; save(); }
  }
  // おたのしみの たまご：その場でひらく。中身は もう持ち物に入っている（C.tano）。仲間がかえる たまごとは、絵（ot）も言葉も分ける
  async function tano(id) {
    var k = /^k:/.test(id) && TochiCore.KEY[id.slice(2)], c = /^c:/.test(id) && +id.slice(2), f = !k && !c && C.food(id), src = k ? 'tochi/kagu/' + k.k + '.webp' : c ? ART.coin : ART.tool.replace('{art}', f.art), nm = k ? '<b>' + k.n.replace(/《.*?》/g, '') + '</b>が出た！<br>自分の家に置けるよ。' : c ? '<b>コイン' + c + '枚</b>が出た！' : '<b>' + f.name + '</b>が出た！<br>仲間が食べるごはんだよ。';
    await load([4, 5, 6].map(function (n) { return eggPic('ot', n); }).concat(src));
    await stage('<img class="e0" src="' + eggPic('ot', 4) + '" alt=""><span class="e1"><img src="' + eggPic('ot', 5) + '" alt=""><img class="by" src="' + src + '" alt="" style="width:44%;height:44%;left:28%;top:14%"><img src="' + eggPic('ot', 6) + '" alt=""></span>', '<small>おたのしみのたまご</small><br>' + nm, ['やったー！'], async function (o) {
      var e = $('.e0', o); for (var n = 0; n < 2; n++) { Sound.play('dig'); await T.anim(e, [0, -9, 9, -6, 0].map(function (v) { return { transform: 'rotate(' + v + 'deg)' }; }), 330); await T.wait(120); }
      $('.stg2', o).classList.add('op'); Sound.play('win'); await T.anim($('.by', o), [{ transform: 'translateY(55%) scale(.5)' }, { transform: 'translateY(-12%) scale(1.1)', offset: 0.6 }, { transform: 'none' }], 600);
    });
  }
  function gifted(id) { return joined(id, 'これから、いっしょに旅をする。'); }   // もらえる子（C.morau）
  async function joined(id, t) { var a = friendArt(id); await load([a.idle]); if (await stage('<img class="fl" src="' + a.idle + '" alt="">', '<b>' + esc(C.nameOf(s, id)) + 'が仲間になった！</b><br>' + (t || '伝説のモンスターだ。'), ['連れて行く', '今はいい'], function () { Sound.play('friend'); return T.wait(500); }) === 0) { s.friend = id; save(); } }   // 伝説の子に勝った
  async function grow(id) {
    var st = C.stage(s, id), p0 = C.isPet(id) && st < 3, a0 = p0 ? friendArt(id, 1).idle : kidPic(id, Math.max(1, st - 1), 'idle'), a1 = kidPic(id, st, 'idle'), z0 = p0 ? 'none' : 'scaleX(-1)'; await load([a0, a1]);   // z0＝向き。はじめの仲間の1の姿だけ、元から右向き
    await stage('<img class="g0' + (p0 ? '' : ' fl') + '" src="' + a0 + '" alt=""><img class="g1 fl" src="' + a1 + '" alt="">', '<b>' + esc(C.nameOf(s, id)) + 'が進化した！</b><br>' + (C.fuseKid(s, id) ? 'ゲージがたまると<br>「合体」できる！' : (C.ownMove(s, id) ? (st > 2 ? '技も強くなった！' : '新しい技を覚えた！') + '<br class="pt"><span style="white-space:nowrap">「' + C.ownMove(s, id).name + '」</span>' : '強くなった。') + (st < 3 ? '<br>あと1回進化する！' : '')), ['やったー！'], async function (o) {
      var a = $('.g0', o), b = $('.g1', o); Sound.play('charge'); await T.anim(a, [{ filter: 'brightness(1)', transform: z0 }, { filter: 'brightness(4)', transform: (p0 ? '' : z0) + ' scale(.9)' }, { filter: 'brightness(9)', transform: (p0 ? '' : z0) + ' scale(1.12)' }], 1100, { keep: true });
      $('.stg2', o).classList.add('op'); Sound.play('friend'); await T.anim(b, [{ filter: 'brightness(9)', transform: 'scaleX(-1) scale(1.12)' }, { filter: 'brightness(1)', transform: 'scaleX(-1)' }], 700, { keep: true });
    });
  }
  // ---- レベル・わざ・とっくん ----
  var LAMP = '<svg viewBox="0 0 20 24"><path d="M7 4a3 3 0 0 1 6 0" fill="none" stroke="#5b3a1d" stroke-width="2"/><path class="gl" d="M4 7h12v13H4z" stroke="#4a2f16" stroke-width="1.500"/><path d="M3 5h14v3H3zM3 19h14v3H3z" fill="#8a5a2c"/></svg>';
  function pct(v) { return Math.round(v * 100) + '%'; }
  function paid(m) { return !!(m.mp || m.mpr); }
  function eff(m) { return m.heal ? 'HP' + pct(m.heal) + '回復' : m.cover ? '仲間をかばう' : m.back ? '攻撃をはね返す' : m.shield ? 'ダメージ' + pct(m.shield) + 'に' : m.up ? '次の攻撃' + m.up + '倍' : m.skip ? '相手が' + m.skip + '回休み' : m.revive ? '仲間を復活' : ''; }
  function power(m) { return '威力 ' + m.pow; }
  function doorText() { var d = C.door(s); return d.open ? 'ボスにいどもう' : d.wait ? '問題を解いて ごほうびをもらおう' : d.lv < d.cap - 1 ? s.hero.lv < d.lv || C.bar(s).gift ? '問題を解いて進もう' : 'レベル' + d.cap + 'をめざそう' : d.why === 'kami' ? '1回目で正解 あと' + d.left + '問' : d.why === 'tomorrow' ? '明日また3問' : d.why === 'more' ? '1回目で正解 ' + d.hit + '／8' : C.bar(s).gift ? 'あと少しで扉が開く' : 'レベル' + d.cap + 'まであと' + (d.cap - s.hero.lv); }
  // 戦いや とっくんのあと：上がったレベルと おぼえた技を知らせる
  async function grew(lv0, here) {   // here＝技を選ぶ画面へは行かず、知らせるだけ（家の外の戦い。画面を変えると、もどれなくなる）
    var l = C.learned(s, lv0); if (s.hero.lv <= lv0) return; Sound.play('win');
    var S = l.map(function (m) { return C.moveState(s, m); }), P = here ? [] : S.filter(function (x) { return x.own && !x.on; });   // P＝自分で選んだ組に、まだ入っていない技
    await nobi(lv0); if (!l.length) return;
    var i = await ask((l.length ? '新しい技を覚えた！<div class="lrn">' + l.map(function (m, k) { return '<div>' + (m.type ? blk(m.type) + ' ' : '') + m.name + ' <small>' + (eff(m) || power(m)) + '　' + esc(S[k].who === 'hero' ? s.hero.name : C.nameOf(s, s.friend)) + '</small><small class="lst">' + (S[k].on ? '戦いで使えるよ！' : S[k].own ? 'まだ使う技に入っていない' : 'おまかせでは今の技のまま') + '</small></div>'; }).join('') + '</div>' + (P.length ? 'この技を使う？' : S.some(function (x) { return !x.on; }) ? '<div class="sub">ステータスの「技を選ぶ」で入れかえられる</div>' : '') : ''), P.length ? ['入れかえる', '今のまま'] : ['やったー！']);
    if (P.length && i === 0) return new Promise(function (ok) { moves(P[0].who, ok, null, l.map(function (m) { return m.id; })); });
  }
  // レベルが上がった時の絵（js/nobi.js）。10ごとは仲間のかざりが増え、ほかは「前は4回→今は3回」。ボタンは始めから出ているので、すぐ閉じられる
  async function nobi(lv0) {
    var lv = s.hero.lv, N = window.Nobi, v = s.nobi = s.nobi || { t: 0, g: 0 }, i = N.at(lv), big = i > v.t, F = friendArt(s.friend), t = C.mon(s.friend).type, snd = function (k) { Sound.play(k); }, bg = scenery(bgOf(Math.min(s.clear, A.nodes.length - 1))), h, d, o, b, p, q, say = 'レベル' + lv + 'に なったよ！';
    if (big) {
      var g = Object.keys(C.gotInit(s)).length, n = v.t ? g - v.g : g, w = N.word(N.part(i), t); v.t = i; v.g = g; save(); say += w;
      b = { lv: lv, t: t, a: F.idle, joy: F.joy || F.idle, flip: F.flip, bg: bg, rest: '<div class="nbk">' + w + '</div>' + (n > 0 ? '<div class="sub">できるようになったことが、' + n + '個ふえたよ。</div>' : '') + N.ahead(lv, t) }; h = N.show(b);
    } else {
      d = N.diff(C, GameRules, R, s, lv0); if (d) { var fa = foeArt(d.id), me = d.who === 'hero' ? heroArt() : F; o = { d: d, lv: lv, t: t, a: me.idle, at: me.attack, flip: d.who !== 'hero' && F.flip, f: fa.wild || fa.idle, fk: fa.ko, bg: bg, fn: esc(C.nameOf(s, d.id)) }; say += 'まえは' + d.a + 'かい。いまは' + d.b + 'かいで たおせるよ！'; }
      say += N.say(lv, t); h = (o ? N.vs(o) : '<div class="nbs" style="background-image:url(' + bg + ')">' + N.wrap(lv, t, F.idle, F.flip) + '</div>') + N.ahead(lv, t);
    }
    await load([F.idle, F.attack, F.joy, N.src(t)].concat(o ? [o.a, o.at, o.f, o.fk] : []).filter(Boolean)); p = ask('<b>レベル ' + lv + 'になった！</b>' + h, ['やったー！'], 'nbo'); q = $('.nbo', document); if (Yomi.ok() && (s.small || Yomi.auto)) Yomi.say(say); if (big) N.come(q, b, snd); else if (o) N.play(q, o, snd); await p;
  }
  // もっていく わざを えらぶ（4つまで）。きほんの技は いつも使える
  function moves(who, back, od, nw) {   // nw＝今おぼえた技のid。上に出して NEW を付ける。主人公の技は「ステータス」、仲間の技は「仲間」から開く。2人の切りかえは、技をおぼえた時だけ出す
    var l = C.known(s, who), set = C.setOf(s, who).map(function (m) { return m.id; }), l0 = l, auto = !s.set[C.setKey(s, who)], bs = C.basic(s, who);
    nw = nw || []; od = od || set.concat(nw); l = l0.filter(function (m) { return od.indexOf(m.id) >= 0; }).concat(l0.filter(function (m) { return od.indexOf(m.id) < 0; }));   // ひらいた ときに もっている わざを 上に（おすたびに ならびが かわらないように od で おぼえる）
    show('<div class="top"><div class="me" style="font-size:22px">技を選ぶ</div>' + BK + '</div><div class="scr"><div class="in2">' + (nw.length ? '<div class="tabs">' + [['hero', esc(s.hero.name)], ['friend', esc(C.nameOf(s, s.friend))]].map(function (x) { return '<button data-w="' + x[0] + '" class="' + (x[0] === who ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' : '<h2 class="mvn">' + esc(who === 'hero' ? s.hero.name : C.nameOf(s, s.friend)) + '</h2>') + '<div class="row mvh"><span class="grow">戦いで使う技 <b>' + set.length + '</b>／' + R.slots + '</span><button id="au"' + (auto ? ' style="background:#ffd84d"' : '') + '>おまかせ</button></div><div class="mvl"><div class="panel mvb"><div>' + (bs.type ? blk(bs.type) + ' ' : '') + bs.name + '</div><div class="sub">' + power(bs) + '　MP 0（いつも使える）</div></div>'
      + l.map(function (m) { var o = set.indexOf(m.id) >= 0; return '<button data-m="' + m.id + '" class="panel mvb' + (o ? ' on' : '') + '" aria-pressed="' + o + '"><div>' + (m.type ? blk(m.type) + ' ' : '') + m.name + (nw.indexOf(m.id) >= 0 ? ' <b class="nwb">NEW</b>' : '') + '</div><div class="sub">' + (m.txt || '') + '<br><b>' + (eff(m) || power(m)) + '　MP ' + C.cost(s, who, m) + '</b></div></button>'; }).join('') + '</div></div></div>');
    on('#bk', function () { save(); back(); }); on('[data-w]', function (b) { moves(b.dataset.w, back, null, nw); }); on('#au', function () { C.pickMoves(s, who, null); save(); keep(function () { moves(who, back, null, nw); }); });
    on('[data-m]', function (b) { var i = set.indexOf(b.dataset.m); if (i >= 0) { if (set.length < 2) return T.anim(b, [0, -5, 5, 0].map(function (v) { return { transform: 'translateX(' + v + 'px)' }; }), 200); set.splice(i, 1); } else if (set.length >= R.slots) return ask('選べるのは' + R.slots + 'つまで。<br>どれかを外してください。', ['わかった']); else set.push(b.dataset.m); Sound.play('tap'); C.pickMoves(s, who, set); save(); keep(function () { moves(who, back, od, nw); }); });
  }
  // とっくん：まちがえた もんだいを5つ。おわると、つぎの ボスの げんきが 少しへる
  async function train(L) {
    var lv0 = s.hero.lv, n = R.boss.train.n, l = L ? L.l : C.missNext(s, n, today()), a = ART.people.sensei, me = show('<div class="top"><div class="me" style="font-size:22px">特訓</div>' + BK + '</div><div class="dojo" style="background-image:url(' + scenery() + ')"><img src="' + a.idle + '" alt=""><div class="plate dj"></div></div><div class="cmd"></div>'), cmd = $('.cmd');
    on('#bk', function () { field(); }); Bgm.play('study');
    for (var i = L ? L.i : 0; i < n; i++) {
      live({ k: 'train', i: i, l: l });
      $('.dj').textContent = (i + 1) + '問目／' + n + '問'; var p = l[i] && l[i].split('|'), st = p ? +p[0] : C.askStep(s, null, today(), fresh-- > 0), nw = p && (i >= n - 2 || C.asked(s, p[1], today()) > 1) && Quiz.similar(st, p[1], Math.random), x = nw || p && Quiz.again(st, p[1], Math.random);   // 終わりの2問は、数字を変えた同じ種類の問題
      await quizBox(cmd, { step: st, x: x, re: !!p, head: nw ? '数字を変えた問題' : p ? '前にまちがえた問題' : '新しい問題', done: function (r) { r.same = !!p && !nw; var e = C.quizDone(s, null, 0, r, true, today()); save(); return { exp: e, say: 'その調子！', ms: 700 }; } }); if (me !== scene) return;
    }
    C.T.trained(s.hero); delete s.live; log('train'); await save(); $('.dojo img').src = a.joy; Sound.play('win'); if (me !== scene) return;
    await ask('特訓終わり！' + (C.door(s).end ? '' : '<br>次のボスが少し<br>楽になった。'), ['やったー！']); if (me !== scene) return; await grew(lv0); field();
  }

  // ---- ほる ----
  function dig(n) {
    var D = C.digStart(s, n); if (!D) return field(); var w = D.w, got = D.got, hp = D.hp || (D.hp = w.map(function () { return 2; })), left = C.digMax - got.length;   // とちゅうで もどっても つづきから ほれる
    show('<div class="top"><div class="me" style="font-size:22px">石をほろう！</div>' + BK + '</div><div class="scr"><div class="in2"><div class="row" style="margin-top:8px"><span class="grow" id="lf"></span><span id="gt" style="min-height:32px"></span></div><div class="wall">' + w.map(function (t, i) { return '<button data-i="' + i + '" aria-label="' + R.types[t] + '" style="background-image:url(' + Pixel.tile(t) + ')"></button>'; }).join('') + '</div><div class="panel c" style="text-align:center" id="hint"></div></div></div>');
    var pool = C.homeList(s).sort(function (a, b) { return C.homeNeed(a.id) - C.homeNeed(b.id); });
    function want() { var b = Object.assign({}, s.bag), i, k; got.forEach(function (t) { b[t]++; }); for (i = 0; i < pool.length; i++) { k = C.homeNeed(pool[i].id) - b[pool[i].type]; if (k > 0) return [pool[i], k]; b[pool[i].type] -= C.homeNeed(pool[i].id); } return null; }   // つぎに おうちを たてられそうな こ
    function put() { $('#lf').textContent = 'あと ' + left + '個ほれる'; $('#gt').innerHTML = got.map(blk).join(' '); var x = want(), m = x && x[0]; if (!m) { $('#hint').textContent = '好きな色をほろう。'; return; } $('#hint').innerHTML = esc(C.nameOf(s, m.id)) + 'の家<br>' + blk(m.type) + ' あと' + x[1] + '個'; } put();
    $$('[data-i]').forEach(function (b) { var h = hp[+b.dataset.i]; if (h === 1) b.classList.add('cr'); if (h <= 0) { b.classList.add('gone'); b.disabled = true; } });
    $$('[data-i]').forEach(function (b) { b.addEventListener('pointerdown', function () {
      var i = +b.dataset.i; if (!left || hp[i] <= 0) return; Sound.unlock(); hp[i]--; Sound.play('dig'); T.anim(b, [{ transform: 'scale(1)' }, { transform: 'scale(.86)' }, { transform: 'scale(1)' }], 130);
      if (hp[i] > 0) { b.classList.add('cr'); save(); return; } b.classList.remove('cr'); b.classList.add('gone'); b.disabled = true; got.push(w[i]); left--; Sound.play('get'); put();
      if (left) save(); else { got.forEach(function (t) { s.bag[t]++; }); $('#bk').disabled = true; delete s.live; C.clearNode(s, n); save(); ask('石を6個手に入れた！<br>' + got.map(blk).join(' '), ['やったー！']).then(function () { done(n); }); }
    }); });
    on('#bk', function () { field(); }); live({ k: 'dig', n: n });
  }

  // ---- しま（おうち・なかま・つくる） ----
  // 「仲間」は2つに分ける。a＝仲間（今いっしょの子を大きく1体。ほかの子を押すと、同じ形で見くらべられる）、b＝家（家作りの相手と、建てた家）。家作りの途中（n がある）は b だけ
  var ISL = 'a', PEEK = null;
  function tabs2() { return '<div class="tabs"><button data-tb="a"' + (ISL === 'a' ? ' class="on"' : '') + '>仲間</button><button data-tb="b"' + (ISL === 'b' ? ' class="on"' : '') + '>家と石</button></div>'; }
  // 進化の流れ（前の姿 → 今の姿 → まだの姿は影）。進化の場面は1回しか出ないので、仲間の画面と図鑑で いつでも見返せるようにする
  function evoLine(id) {
    if (!C.evolves(id)) return ''; var st = C.stage(s, id);
    return '<div class="evl">' + [1, 2, 3].map(function (n) { var a = friendArt(id, n), c = (a.flip ? 'fl' : '') + (n > st ? ' hid' : ''); return (n > 1 ? '<i aria-hidden="true">▶</i>' : '') + '<span' + (n === st ? ' class="on"' : '') + '><img src="' + a.idle + '" alt=""' + (c ? ' class="' + c + '"' : '') + '>' + '</span>'; }).join('') + '</div>';
  }
  function pals() {
    var now = s.friend, id = PEEK && s.friends.indexOf(PEEK) >= 0 ? PEEK : now, m = C.mon(id), a = friendArt(id), same = id === now, ms, ev = '';
    s.friend = id; ms = C.movesOf(s, 'friend').slice(0, 3); s.friend = now;                          // ほかの子の技も、その子を連れた時の形で出す
    var st = function (f) { var u = C.friendStats(s, f); return { atk: Math.max(u.atk, u.mag), def: u.def, spd: u.spd, hp: u.hp, mp: u.mp }; }, u = st(id), w = st(now), top = { atk: 0, def: 0, spd: 0 };   // こうげき＝武器と魔法の、強い方
    s.friends.forEach(function (f) { var z = st(f); Object.keys(top).forEach(function (q) { top[q] = Math.max(top[q], z[q]); }); });
    var hp = same ? C.hpOf(s, id) : u.hp, mp = same ? C.mpOf(s, id) : u.mp, bar = function (c, v, x) { return '<div class="bar' + c + '"><i style="width:' + Math.round(100 * v / Math.max(1, x)) + '%"></i></div>'; };
    if (C.evolves(id)) {   // 育つ分が足りて日数だけ足りない時は「いつ・何をすると」進化するかを書く（「あと1日」だけでは、待てばよいのか分からなかった）
      var v = R.egg.evolve[C.stage(s, id) - 1], p = (s.hero.pal || {})[id] || { n: 0, d: 0 }, q = v && Math.max(0, v.n - p.n), d = v && Math.max(0, v.days - (p.d || 0));
      ev = '<div class="ple">' + (v ? (q || !d ? '<span>進化まで <b>' + (q ? '考えると のびるよ' : 'もうすぐ！') + '</b></span>' : '<span><b>' + (d > 1 ? 'あと' + d + '日、いっしょに問題を解くと 進化！' : (p.last === today() ? '明日、' : '') + 'いっしょに1問解くと 進化！') + '</b></span>') + bar(' exp', Math.min(1, p.n / v.n) * 0.7 + Math.min(1, (p.d || 0) / v.days) * 0.3, 1) : '<span>最後の姿まで進化した！</span>') + '</div>' + evoLine(id);
    }
    show('<div class="top"><div class="me ttl">' + palFace() + '<div>仲間<small>いっしょに冒険する子</small></div></div>' + BK + '</div><div class="scr"><div class="in2">' + tabs2()
      + '<div class="panel pal"><div class="plp' + (same ? ' two' : '') + '" style="background-image:url(' + scenery() + ')">' + (same ? '<img class="plh0' + (isGirl() ? ' gi' : '') + '" src="' + plainArt().idle + '" alt="">' : '') + '<img src="' + a.idle + '" alt=""' + (a.flip ? ' class="fl"' : '') + '>' + (a.hk && window.Yasu ? Yasu.glow(a.hk) : '') + '</div><div class="pls"><h2>' + blk(m.type) + ' ' + esc(C.nameOf(s, id)) + ' <small>レベル' + s.hero.lv + '</small></h2>' + (C.hearts(s, id) ? mise().hearts(id) : '')
      + '<div class="plh"><span>HP</span>' + bar('', hp, u.hp) + '<b>' + hp + '</b><span>MP</span>' + bar(' mp', mp, u.mp) + '<b>' + mp + '</b></div><div class="plt">'
      + [['atk', '⚔️', 'こうげき'], ['def', '🛡️', 'まもり'], ['spd', '👟', 'はやさ']].map(function (x) { var c = u[x[0]] - w[x[0]]; return '<span><i aria-hidden="true">' + x[1] + '</i>' + x[2] + '</span>' + bar(' st', u[x[0]], top[x[0]]) + '<b>' + u[x[0]] + (same || !c ? '' : c > 0 ? '<em class="up">▲<small>上がる</small></em>' : '<em class="dn">▼<small>下がる</small></em>') + '</b>'; }).join('') + '</div>' + ev
      + '<div class="plm">' + ms.map(function (x) { return '<span>' + blk(x.type || m.type) + x.name + '</span>'; }).join('') + '</div><div class="row plb">' + (same ? '<b class="pln">いっしょにいるよ</b>' : '<button class="go" id="gt">いっしょに行く</button>') + (same ? '<button id="mv">技を選ぶ</button>' : '') + '<button id="rn">名前を変える</button></div></div></div>'
      + (s.friends.length > 1 ? '<div class="plg novb">' + s.friends.map(function (f) { var b = friendArt(f); return '<button data-f="' + f + '" class="' + (f === id ? 'on' : '') + (f === now ? ' me' : '') + '"><img src="' + b.idle + '" alt=""' + (b.flip ? ' class="fl"' : '') + '><span>' + esc(C.nameOf(s, f)) + '</span></button>'; }).join('') + '</div>' : '') + '</div></div>');
    faceFit(); on('#bk', function () { field(); }); on('#mv', function () { moves('friend', island); }); on('[data-tb]', function (b) { ISL = b.dataset.tb; island(); });
    on('[data-f]', function (b) { PEEK = b.dataset.f; keep(pals); }); on('#gt', async function () { s.friend = id; await save(); Sound.play('get'); keep(pals); }); on('#rn', async function () { await rename(id); keep(pals); });
  }
  function island(n) {
    if (n == null && ISL === 'a') { Bgm.play('build'); return pals(); }
    Bgm.play('build');
    var wt = C.homeLeft(s);
    var bl = C.homeList(s).sort(function (a, b) { return C.homeNeed(a.id) - C.homeNeed(b.id); });
    show('<div class="top"><div class="me" style="font-size:22px">' + (n != null ? '家' : '仲間') + '</div>' + BK + '</div><div class="scr"><div class="in2">' + (n == null ? tabs2() : '') + '<div style="background:#234f68;border-radius:12px;padding:8px;margin-bottom:14px">' + bags() + '</div>'
      + (bl.length ? '<h2>家がほしいモンスター</h2><div class="cards">' + bl.map(function (m) { var k = C.homeNeed(m.id), h = s.bag[m.type]; return '<div class="card">' + (half(m.id) ? '<canvas data-hf="' + m.id + '"></canvas>' : '') + '<img src="' + monArt(m.id).wild + '" alt=""><div>' + esc(C.nameOf(s, m.id)) + '</div><div>' + blk(m.type) + ' ' + Math.min(h, k) + ' ／ ' + k + '</div><button data-b="' + m.id + '"' + (!C.canBuild(s, m.id) ? ' disabled' : wt ? '' : ' style="background:#ffd84d"') + '>' + (!C.canBuild(s, m.id) ? 'あと ' + (k - h) + '個' : wt ? '問題 あと ' + wt + '問' : half(m.id) ? '続きから' : '建てる！') + '</button></div>'; }).join('') + '</div>' : '')
      + (Object.keys(s.homes).length ? '<h2 style="margin-top:20px">建てた家</h2><div class="cards">' + s.friends.filter(function (f) { return s.homes[f]; }).map(function (f) { var a = friendArt(f); return '<div class="card"><canvas data-h="' + f + '"></canvas><img src="' + a.idle + '" alt=""' + (a.flip ? ' class="fl"' : '') + '><div>' + esc(C.nameOf(s, f)) + '</div></div>'; }).join('') + '</div>' : bl.length ? '' : '<div class="panel">今は、家がほしいモンスターはいないよ。</div>') + '</div></div>' + (n != null && n >= s.clear ? '<div class="ft"><button class="go" id="fin">次へ進む</button></div>' : ''));
    $$('canvas[data-hf]').forEach(function (c) { var h = half(c.dataset.hf); Pixel.home(c, h.cells, C.mon(c.dataset.hf).type, false, { fix: h.plan ? h.plan.fix : [] }); });
    $$('canvas[data-h]').forEach(function (c) { Pixel.home(c, s.homes[c.dataset.h], C.mon(c.dataset.h).type, true); });
    on('#bk', function () { field(); }); on('#fin', async function () { if (!wt && bl.some(function (m) { return C.canBuild(s, m.id); }) && await ask('家を建てられる。<br>建てずに進む？', ['建てる', '進む']) === 0) return; done(n); });
    on('[data-b]', function (b) { if (wt) return matte(monArt(b.dataset.b).wild, wt, R.homeAsk, '家を建てられるよ。'); build(b.dataset.b, n); });
    on('[data-tb]', function (b) { ISL = b.dataset.tb; PEEK = null; island(); });
  }
  // ---- ステータス ----
  // u＝engine.js の stats。cur＝[今のHP, 今のMP]（無ければ満タンの数だけ）
  function table(u, cur) { return '<div class="stt">' + Object.keys(R.statNames).map(function (k) { return '<div><span>' + R.statNames[k] + '</span><b>' + (cur && k === 'hp' ? cur[0] + '<small>／' + u[k] + '</small>' : cur && k === 'mp' ? cur[1] + '<small>／' + u[k] + '</small>' : u[k]) + '</b></div>'; }).join('') + '</div>'; }
  // 解いた内容で のびた分（主人公だけ）。まだ のびていない物は出さない
  function sodaHtml(u) {
    var D = R.sodachi, up = C.T.sodachi(s.hero), l = D ? Object.keys(D.by).filter(function (k) { return u[k] - Math.round(u[k] / (up[k] || 1)) > 0; }) : []; if (!l.length) return '';
    return '<div class="soda"><b>学んで のびた分</b>' + l.map(function (k) { return '<span>' + D.by[k].from + ' → ' + R.statNames[k] + ' <b>＋' + (u[k] - Math.round(u[k] / up[k])) + '</b></span>'; }).join('') + '</div>';
  }
  // back＝もどる先。now を渡すと、戦いの上に重ねて見せる（now＝今のHPとMP。閉じるまで待つ）
  function status(back, now) {
    var h = s.hero, it = function (k) { return GameRules.find(R.items, h[k]); }, tp = function (t) { return t ? blk(t) + ' ' + R.types[t] + '属性' : 'なし'; };
    function card(id) {
      var me = id === 'hero', m = me ? null : C.mon(id), u = me ? C.heroStats(s) : C.friendStats(s, id), a = me ? plainArt() : friendArt(id), cur = now ? now[me ? 'hero' : id === s.friend ? 'friend' : ''] : me || id === s.friend ? [C.hpOf(s, id), C.mpOf(s, id)] : null, ms = me || id === s.friend ? C.movesOf(s, me ? 'hero' : 'friend') : [];
      return '<div class="panel stc' + (me ? ' my' : '') + '"><div class="stp"><img src="' + a.idle + '" alt=""' + (a.flip ? ' class="fl"' : me ? ' class="' + (isGirl() ? '' : 'he2') + '"' : '') + '></div>' + (me ? '<div class="sth"><h2>' : '<div class="grow"><h2>') + esc(me ? h.name : C.nameOf(s, id)) + ' <small>レベル' + h.lv + '</small></h2><div class="sub">' + (me ? (h.lv >= R.level.max ? 'いちばん上のレベル！' : (C.bar(s).gift ? '次のごほうびまで' : '次のレベルまで') + '経験値 ' + C.bar(s).left) : tp(m.type) + '　' + R.roles[m.role].name + 'が得意' + (C.isKid(id) ? '　進化 ' + C.stage(s, id) + '／3' : '')) + '</div>' + (me ? '</div><div class="grow stg3">' : '') + table(u, cur) + (me ? sodaHtml(u) : '')
        + (me ? '<div class="steq">' + C.KINDS.filter(it).map(function (k) { var z = it(k); return '<div>' + (z.id === 'w0' ? '' : '<img src="' + ART.item[k].replace('{id}', z.id) + '" alt="">') + '<span>' + z.name.replace('ノ', 'ノ<wbr>') + '<small>' + (k === 'o' ? R.types[z.res] + 'に強い' : { w: 'こうげき', a: 'ぼうぎょ', h: 'MP', f: 'すばやさ', s: 'ガード' }[k] + ' ＋' + C.val(s, z) + (k === 's' ? '%' : '')) + (z.type ? '・' + R.types[z.type] : '') + '</small></span></div>'; }).join('') + '</div>' : '') + (ms.length ? '<div class="stm">' + ms.map(function (x) { return '<span>' + (x.type ? blk(x.type) : '') + x.name + ' <small>' + (eff(x) || power(x)) + '・MP ' + C.cost(s, me ? 'hero' : 'friend', x) + '</small></span>'; }).join('') + '</div>' : '') + '</div></div>';
    }
    var html = '<div class="top"><div class="me" style="font-size:22px">ステータス</div>' + BK + '</div><div class="scr"><div class="in2 stl' + (now ? '' : ' st1') + '">' + (now ? '' : '<div class="stq"><button id="sbb">装備</button><button id="mv">技を選ぶ</button><button id="ks">' + (isGirl() ? '着がえ' : '主人公') + '</button></div>') + card('hero') + (now ? card(s.friend) : '<div class="panel lp" id="lp"><h2>できたブロック</h2><p>数えています…</p></div>') + '<div class="panel sub">こうげき：技と武器の威力　ぼうぎょ：受けるダメージを減らす　まほう：魔法の威力　すばやさ：よけるタイミングが広がる</div></div></div>';
    if (now) return new Promise(function (ok) { var o = el('<div class="ov sto">' + html + '</div>'); document.body.appendChild(o); on('#bk', function () { Sound.play('tap'); o.remove(); ok(); }, o); });
    show(html); power2($('#lp'));
    on('#bk', back); on('#sbb', function () { soubi('w', function () { status(back); }); }); on('#mv', function () { moves('hero', function () { status(back); }); }); on('#ks', async function () { await kise(); status(back); });
  }
  function weakData(full) { var d = new Date(); d.setDate(d.getDate() - 90); return Kiroku.since(GameSave.id(), d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2)).then(function (l) { return Bunseki.make(l, { unit: function (b, st) { return (full ? unitFull : unitName)(b, st).replace(/けた$/, 'けたの計算'); }, sum: Kiroku.sum, kata: function (q) { return Dasu.na(C.fk.tani(q)); } }); }); }
  function unitName(b, st) { return unitFull(b, st).replace(/（\d年）|^[12]年 /, ''); }   // 学年は、子どもが見る所には出さない
  function unitFull(b, st) { if (b === 'pk') { var k = C.packs().filter(function (p) { return p.id === st; })[0]; return '宿題：' + (k ? k.t : '写真の問題'); } if (b === 'q3') { var z = San.find(st); return (z && z.more ? '2年 ' : '1年 ') + (z ? z.unit : '算数'); } return ((b === 'ma' ? R.learn.steps[st - 1] : QuizKyouka.name[st] && C.SUBS[b] + '：' + QuizKyouka.name[st]) || C.SUBS[b] || '問題'); }
  // できたブロック：一人でできるようになった物が、1つずつ積み上がる（計算は seicho.js）。減らない。できなかった数・きょうだいとの比べ・続けた日数は出さない
  function growOpt() { return { C: C, R: R, K: QuizKyouka, San: San, sum: Kiroku.sum, today: today() }; }
  function gBlock(b, id, nw) { return '<button class="gb g' + b + (nw ? ' nw' : '') + '" data-gb="' + esc(b + '|' + id) + '" aria-label="' + esc(Seicho.label(b, id, growOpt())) + '">' + gIn(b, id) + '</button>'; }
  function gIn(b, id) { var p = Seicho.pic(b, id); return (p ? '<i class="gbi" aria-hidden="true">' + p + '</i>' : '') + esc(Seicho.short(b, id)); }
  // 声で読む文。漢字は、漢字の問題と同じ読みと文で（1字だけだと、端末の声が別の読みをすることがある）
  function gSay(k) { var i = k.indexOf('|'), b = k.slice(0, i), id = k.slice(i + 1), w = b === 'kj' && KAN && KAN[id]; return w ? w.pre + w.yomi + w.post + '、の、' + w.yomi : b === 'kn' ? id : b === 'ma' && !Seicho.pic(b, id) ? Seicho.short(b, id) : Seicho.label(b, id, growOpt()); }
  function gDone(k) { return gSay(k) + (/^k[jn]\|/.test(k) ? '。かけるように なったよ。' : '。できるように なったよ。'); }
  function gName(k) { var i = k.indexOf('|'), b = k.slice(0, i), id = k.slice(i + 1); return b === 'kj' || b === 'kn' ? '「' + esc(id) + '」が書ける' : esc(Seicho.label(b, id, growOpt())); }
  function power2(box) {
    if (!box) return; var put = function (h) { if (box.isConnected) box.innerHTML = '<h2>できたブロック</h2>' + h; };
    Kiroku.since(GameSave.id(), '0').then(function (days) {
      var r = Seicho.make(s, days, growOpt()), n = r.got.length, b = r.back.slice(-3).reverse(), u = r.now, pip = ''; for (var i = 0; i < 10; i++) pip += '<i class="' + (i < u.best ? 'y' : '') + '"></i>';
      var say = Yomi.ok() ? '<button class="gbv" id="gbv" aria-label="できたブロックを読み上げる">🔊</button>' : ''; put('<div class="gbh"><p class="gbn">' + (n ? '<b>' + n + '</b>個つんだ！' + (r.got.some(function (g) { return g.w === 0; }) ? '<small><i class="st"></i>新しいブロック</small>' : '') : '一人でできるようになると、<br>ブロックが1つ増えるよ。') + '</p>' + say + '</div><div class="gbt noruby novb">' + r.got.map(function (g) { return gBlock(g.b, g.id, g.w === 0); }).join('') + '</div>'
        + (u.s !== 'got' ? '<div class="gbx"><span class="gb no">' + (Seicho.pic('ma', u.id) ? '<i class="gbi" aria-hidden="true">' + Seicho.pic('ma', u.id) + '</i>' : '') + esc(u.short) + '</span><div><b>' + (u.s === 'wait' ? '別の日にもできたら、つめる！' : u.best >= 6 ? 'もうすぐつめる！' : '次のブロック') + '</b><div class="gbp">' + pip + '</div></div></div>' : '<div class="gbx"><span class="gb no">？</span><b>ボスに勝つと、<br>次のブロックが出るよ</b></div>')
        + (b.length ? '<p class="gbu"><b>パワーアップ！</b> 前はむずかしかったけど、<br>一人でできた</p><div class="gbl">' + b.map(function (x) { return '<span>' + esc(x.t.replace(/ は？$/, '')) + '</span>'; }).join('') + '</div>' : ''));
      on('[data-gb]', function (e) { var g = r.got.filter(function (x) { return x.key === e.dataset.gb; })[0]; ask('<b data-yo="' + esc(gDone(g.key)) + '">' + gName(g.key) + '</b>' + (g.day ? '<br>' + +g.day.slice(5, 7) + '月' + +g.day.slice(8) + '日にできた！' : ''), ['もどる']); if (Yomi.ok() && !Yomi.auto) Yomi.say(gDone(g.key)); }, box);
      // 🔊：新しいブロック（無ければ、いちばん上のブロック）を光らせながら読み、次のブロックまで
      on('#gbv', function () {
        Sound.unlock(); var N = r.got.filter(function (g) { return g.w === 0; }), l = [{ t: n ? n + 'こ、つんだよ。' : 'ひとりで できるように なると、ブロックが ひとつ ふえるよ。', el: box.querySelector('.gbn') }];
        if (n) l.push({ t: N.length ? 'あたらしい ブロックは、' : 'いちばん うえの ブロックは、' }); (N.length ? N.slice(-5).reverse() : r.got.slice(-1)).forEach(function (g) { l.push({ t: gSay(g.key), el: box.querySelector('[data-gb="' + CSS.escape(g.key) + '"]') }); });
        l.push({ t: u.s === 'got' ? 'ボスに かつと、つぎの ブロックが でるよ。' : 'つぎの ブロックは、' + gSay('ma|' + u.id), el: box.querySelector('.gbx') }); if (b.length) l.push({ t: 'パワーアップ！ まえは むずかしかったけど、ひとりで できた ものが あるよ。', el: box.querySelector('.gbu') }); Yomi.say(l);
      }, box);
    }).catch(function (e) { console.error(e); put('<p>記録を読めませんでした。</p>'); });
  }
  function built(k) { Sound.play('win'); var i = k.indexOf('|'); return ask('<div class="gbt one noruby novb">' + gBlock(k.slice(0, i), k.slice(i + 1), true) + '</div><b data-yo="' + esc(gDone(k)) + '">「' + gName(k) + '」が<br>できるようになった！</b><br>ブロックが1つ増えた！', ['やったー！']); }
  // ---- おみせ（コインで かう） ----
  // 棚・品物・払い方は js/mise.js
  var MI = null;
  // 休みの木（yasu.js）。遊んでいない間だけ、星の実が育つ。大人の記録では出さない
  var YA = null; function yasu() { return YA = YA || Yasu.make({ s: function () { return s; }, K: R.yasu, now: function () { return Yoru.now ? Yoru.now() : Date.now(); }, still: function () { return !!s.opt.still; }, save: save, sound: function (k) { Sound.unlock(); Sound.play(k); }, pic: friendArt, name: function (f) { return esc(C.nameOf(s, f)); }, close: function () { var b = $('#ys'); if (b) { b.outerHTML = yaBtn(); on('#ys', function () { yasu().open(); }); } } }); }
  function yaOn() { return !!(window.Yasu && R.yasu && s && s.friend && !s.oya); }
  function yaBtn() { if (!yaOn()) return ''; var n = yasu().wait(); return '<button id="ys"' + (n ? ' class="on"' : '') + ' data-ic="">' + Yasu.fruit() + (s.small ? ' おやすみの き' : ' 休みの木') + (n ? '<b>' + n + '</b>' : '') + '</button>'; }
  // 家族のきょう・しゅうかんの街（shuukan.js）。親がリモコンで習慣を始めた家族がいる時だけ、.fam に列が出る。大人の記録では出さない
  var SH = null; function shu() { return SH = SH || Shu.make({ s: function () { return s; }, $: $, on: on, show: show, BK: BK, at: function () { return scene; }, home: title, pic: friendArt, stage: function () { return C.stage(s, s.friend) || 1; }, v: V, still: function () { return !!s.opt.still; }, sound: function (k) { Sound.play(k); }, say: function (t, self) { if (Yomi.ok() && s.opt.sound !== false && (!self || Yomi.auto || s.small)) Yomi.say(t); }, free: function () { return !!$('.title:not(.nmt) .fam') && !document.querySelector('.ov,.jgo,.fko') && !document.hidden && !(window.Yoru && (Yoru.late() || Yoru.on && Yoru.on())); }, day: function () { return Math.floor((Date.now() + 324e5) / 864e5); }, dad: window.Ben ? function (d, h) { Sound.play('tap'); Ben.open(d, { el: el, on: on, esc: esc, pic: h, say: Yomi.auto && Yomi.ok() ? function (t) { Yomi.say(t); } : null }); } : null }); }
  // 家族の街を、歩くマップの町の東に足す（shu_map.js）。建物の様子が変わった時だけ、マップを作り直す。F00＝街の無い、もとの表
  var SMAP = null, F00 = null; function mapW() { return FM.F.w0 || FM.w; }
  function kazokuMachi() {
    if (!window.ShuMap || !window.Shu) return; if (!F00) F00 = Object.assign({}, FM.F, { ev: FM.F.ev.slice() });
    SMAP = SMAP || ShuMap.make({ V: V, still: function () { return !!T.still; }, hero: function () { return walk && walk.pos(); }, face: function (id) { return C.mon(id) ? friendArt(id, 1) : null; }, faces: function () { return shu().faces(); }, daiku: ART.people.daiku.idle, people: Object.keys(ART.people).filter(function (k) { return ART.people[k] && ART.people[k].idle && ['osa', 'sensei', 'yado', 'mise', 'dougu', 'gohan', 'buhin', 'kagu'].indexOf(k) < 0; }).map(function (k) { return ART.people[k].idle; }), tree: function (g, k, x, y, B, z) { FieldArt.put(g, FieldArt.now, k, x, y, B, z); } });
    if (!SMAP.set(shuOn() ? shu().data() : null)) return; var F = SMAP.map(Object.assign({}, F00, { ev: F00.ev.slice() })), sk = FA0 && FA0.skin; FM = GameField.make(F); FA0 = FieldArt.build(F); FA0.skin = sk;
  }
  function machiNews() { var n = SMAP.news(); if (!n) return; Sound.play('win'); toast((n[0] ? '<img src="' + n[0] + '" alt="" style="display:block;height:110px;margin:0 auto 4px">' : '') + n[1], 4200); if (Yomi.auto) { HUSH = Date.now() + 4000; Yomi.say('かぞくの まちに、' + n[1]); } }
  function shuOn() { return !!(window.Shu && window.ShuMachi && s && s.friend && !s.oya); }
  var HNF = 0;   // 1＝町の本だなから開いた（閉じたら、はじめの画面でなく町へもどる）
  var HN = null; function hon() { return HN = HN || Hon.make({ s: function () { return s; }, at: function () { return scene; }, $: $, $$: $$, on: on, el: el, show: show, ask: ask, BK: BK, save: save, today: today, friendArt: friendArt, esc: esc, kana: KY, home: function () { return HNF ? (HNF = 0, field()) : title(); }, grown: otona, call: function (f, a) { return Hikae.call(f, a); }, reach: reach, farm: function (hx) { return !window.HonMon || s.small && s.small.age < 5 ? null : honmon(hx); } }); }   // 読んだ本の本だな（hon.js）
  function reach() { return navigator.onLine === false ? Promise.resolve(null) : Promise.resolve(window.Hikae && Hikae.cred ? Hikae.cred() : null).catch(function () { return null; }); }   // 中継を使えるか（電波があり、つながっている端末）
  // 本スターファーム（honmon.js）へ渡す部品。hx＝本の記録と写真（hon.js）
  function honmon(hx) {
    var ks = R.egg.list.filter(function (e) { return !e.legend && !e.gift; }).map(function (e) { return Object.assign({}, C.mon(e.id), e.st ? { st: e.st } : {}); });
    return HonMon.make({ s: function () { return s; }, scene: function () { return scene; }, $: $, el: el, on: on, esc: esc, kana: function (t) { return KY(esc(t)); }, show: show, ask: ask, talk: talk, load: load, unit: unit, pose: pose, blk: blk, BK: BK, BKI: BKI, save: save, today: today, beats: R.beats,
      still: function () { return !!s.opt.still; }, mon: C.mon, kinds: function () { return ks; }, txt: function (id) { return [].concat(DEX.txt[id] || '').join(''); }, bg: scenery, bgm: function (n) { Bgm.play(n); }, naming: function (t, v) { return naming(t, v, null, true); }, grown: otona, quiz: quiz1, late: Yoru.late, paper: needPaper,
      pic: function (id, n) { var k = function (p) { return kidPic(id, n, p); }; return { wild: k('foe'), smile: k('idle'), attack: k('attack'), joy: k('joy'), hit: k('hit'), ko: k('ko') }; },
      online: function () { return navigator.onLine !== false; }, linked: function () { return Promise.resolve(window.Hikae && Hikae.cred ? Hikae.cred() : null).catch(function () { return null; }); }, call: function (f, a) { return Hikae.call(f, a); },
      grade: function () { return Math.max(1, Math.min(6, +(s.pack && s.pack.g) || +C.gradeNow(s) || 1)); }, home: hx.shelf, shelf: hx.shelf, hon: { of: hx.of, pad: hx.pad, cover: hx.cover, fill: hx.fill }, small: function () { return !!s.small; }, data: hx.data, put: hx.put, url: hx.url, date: hx.date });
  }
  var NK = null;
  var SB = null;
  function soubi(k, back) { SBK = back || field; SB = SB || Soubi.make({ s: function () { return s; }, at: function () { return scene; }, dressUp: dressUp, C: C, R: R, ART: ART, $: $, on: on, show: show, BK: BK, blk: blk, save: save, T: T, hero: function () { return heroArt(); }, play: function (n) { Sound.unlock(); Sound.play(n); }, back: function () { SBK(); } }); SB.open(k); }   // 装備の画面
  var SBK = null;
  function mise() { return MI = MI || Mise.make({ s: function () { return s; }, at: function () { return scene; }, C: C, R: R, ART: ART, $: $, $$: $$, friendArt: friendArt, esc: esc, on: on, el: el, show: show, ask: ask, coins: coins, blk: blk, BK: BK, save: save, log: log, today: today, dressUp: dressUp, gohan: naka(), done: function () { field(); } }); }
  // 目の前に来ると下に出る札：[名前, 何をする所か, 絵（場所か絵文字）, 屋根の札（ひらがな）]。「話す」で開く相手（walk.near）と、いつも同じ物を出す
  // 声は、読み上げが自動の時だけ、同じ所は1回だけ（途中で切れた時は、次に来た時にもう1回まで）。SAID＝読んだ回数、9＝最後まで読んだ
  var KANBAN = {
    mise: ['武器とよろいの店', '剣やよろい、かぶと、たてが買える', '../game/items/w3_v3.webp', 'ぶきのみせ'], dougu: ['道具屋さん', '薬や、くつ、おまもりが買える', '../game/items/h1_v3.webp', 'どうぐのみせ'], gohan: ['仲間のごはん屋さん', '仲間のごはんが買える', '../game/items/h3_v3.webp', 'ごはんのみせ'],
    buhin: ['カートの部品屋さん', '車の色やタイヤが買える', 'img/cart/aka.webp', 'カートのぶひん'], kagu: ['家具屋さん', '家に置く物が買える', 'tochi/kagu/sofa.webp?t=3', 'かぐのみせ'],
    mini: ['世界のとびら', 'いろいろな世界で遊べる', '🌀'], race: ['カートのレース', '車で競走できる', '🏁'], rest: ['宿屋さん', '休むと元気になる', '🛏️'], tochi: ['自分の家', '家を作って遊べる', 'img/tochi.webp'], hondana: ['わたしの本だな', '読んだ本をならべて見られる', '📚', '📚 ほんだな'], yasumi: ['休みの木', '休むと育つ、星の実が取れる', '⭐'], michi: ['家への近道', '地下を通って、自分の家に行ける', 'img/michi.webp'], shu: ['家族の街', '「できた」が集まると、人がふえる', '🏙️']
  }, SAID = {}, nowAt = '', GOALAT = 0;
  // 家族の街にいる間は、下の札に人口をいつも出す（看板の札は、左上の板のうらに入るため）。入口の看板の前だけ、何をするとふえるかも書く
  function machiFuda(F, sign) { return ['家族の街 <span class="kjn">街の人 ' + F.pop + '人</span>', sign ? KANBAN.shu[1] : '', KANBAN.shu[2], 0, 'かぞくの まち。人が ' + F.pop + '人 すんでいるよ。' + (sign ? '「できた」が あつまると、ふえるよ。' : '')]; }
  function kanban(me) {
    var b = $('.kan'), e = walk && walk.near(), k = e ? e.kind === 'shop' ? e.who : e.kind : '', K = KANBAN[k], F = FM.F.town, inM = F && s.pos[0] > 31; if ((inM || k === 'shu' && F) && (!K || k === 'shu')) { K = machiFuda(F, !!e && !e.o); k = e && !e.o ? 'shu' : 'shu2'; } if (!K) k = ''; if (!b || k === nowAt) return;
    nowAt = k; b.classList.toggle('on', !!k); if (!K) return; var yo = K[4] || K[0] + '。' + K[1] + 'よ。'; b.dataset.yo = yo;
    b.innerHTML = (/webp/.test(K[2]) ? '<img src="' + K[2] + '" alt="">' : '<i aria-hidden="true">' + K[2] + '</i>') + '<div><b>' + K[0] + '</b>' + (K[1] ? '<span>' + K[1] + '</span>' : '') + '</div>';
    if (!Yomi.auto || SAID[k] > 1) return;
    (function wait(ms) { setTimeout(function () {                 // 「次は〇〇」や、ほかの声が終わるまで待つ
      if (me !== scene || nowAt !== k || SAID[k] > 1 || AU) return; if (Yomi.busy() || Date.now() < GOALAT || document.querySelector('.ov,.talk')) return wait(500);
      SAID[k] = (SAID[k] || 0) + 1; Yomi.say(yo).then(function (ok) { if (ok) SAID[k] = 9; });
    }, ms); })(600);
  }
  var YATAI = 'img/map/yatai_', SHOP = { mise: { name: '武器とよろいの店', tabs: ['w', 'a', 'h', 's'] }, dougu: { name: '道具屋', tabs: ['t', 'f', 'o'], say: '何を買う？' }, gohan: { name: 'ごはん屋', tabs: ['g'] }, buhin: { name: '部品屋', tabs: ['body', 'tire', 'flag', 'horn'] }, kagu: { name: '家具屋', tabs: ['k'], say: '家に置く物を買おう' } };
  function shop(who) { Bgm.play('shop'); mise().shop(Object.assign({ who: who }, SHOP[who])); }
  function keep(f) { var y = $('.scr').scrollTop; f(); $('.scr').scrollTop = y; }
  async function rename(id) { var b = C.mon(id).name, v = await naming('名前をつけよう', C.nameOf(s, id), b); if (v === b) delete s.names[id]; else s.names[id] = v; return save(); }
  // つくりかたを えらぶ。はじめは おてほんを まねる（せっけいず）を すすめる
  // 途中の家。s.half＝{ モンスターの番号（設計図の仕事は job）: { plan, cells, d: 最後にさわった日 } }。「もどる」・宿題の紙・次の日でも消えず、同じ所から建てられる。できた時と、はじめから建て直す時だけ消す
  function half(id) { return (s.half || {})[id || 'job'] || null; }
  function halfPut(id, plan, cells, d) { var k = id || 'job', f = plan ? plan.fix.length : 0; if (cells && cells.length > f) (s.half = s.half || {})[k] = { plan: plan || null, cells: cells.slice(), d: d || today() }; else if (s.half) delete s.half[k]; }
  function halfType(id) { return id ? C.mon(id).type : C.typesSeen(s)[s.plan.all % C.typesSeen(s).length]; }
  function tateru() { return !!$('.bl .plot'); }   // 今、家を建てているか。終わりの時刻が来ても、できるまで待つ（夜と昼の枠は5分、親のリモコンは3分で必ず終わる）
  // 今日の途中の家を、終わりの部屋と夜の画面で見せる（字が読めなくても、消えていないと分かるように）。無ければ null
  function tsuzuki() {
    if (!s || !s.friend || !s.half) return null; var D = today(), L = s.live && s.live.k === 'build' ? s.live.id || 'job' : '', k = Object.keys(s.half).filter(function (x) { return s.half[x].d === D; }), h; if (!k.length) return null; k = k.indexOf(L) >= 0 ? L : k[k.length - 1]; h = s.half[k];
    var c = document.createElement('canvas'); Pixel.home(c, h.cells, halfType(k === 'job' ? null : k), false, { fix: h.plan ? h.plan.fix : [], hi: 0.6 + Math.max.apply(null, h.cells.map(function (z) { return z[2] + 1; })) }); return { pic: c.toDataURL() };
  }
  // 終わりの時刻まで（ms）。夜と親のリモコンの、先に来る方。0＝決まっていない（か、まだ1時間より前）、-1＝もう過ぎた
  // 返すのは { l: 残り, y: 夜（か昼の枠）の方が先か }
  function nokori() { var y = window.Yoru && Yoru.nokori ? Yoru.nokori() : 0, r = window.Rimocon && Rimocon.nokori ? Rimocon.nokori() : 0; return { l: y && r ? Math.min(y, r) : y || r, y: !!y && (!r || y <= r) }; }
  // 建て始める前に：終わりが近い時は、先に知らせて選んでもらう。建ててよければ true
  async function maniau() {
    var q = nokori(), l = q.l, y = q.y && Yoru.then() === 'yoru'; if (!l || l > R.plan.owari * 60000) return true; var a = y ? '明日' : '後で', p = '<img class="iwa" src="' + ART.people.daiku.idle + '" alt="">';
    if (l < 0) { await ask(p + '今は、もう 終わりの 時間だよ。<br>家は、' + a + ' 建てよう。', ['わかった']); return false; }
    return await ask(p + 'もうすぐ 終わりの 時間だよ。<br>できあがらなくても、続きは ' + a + ' 建てられるよ。', ['建てる', y ? '明日にする' : 'また後で']) === 0 && (nokori().l >= 0 || maniau());   // 迷っている間に過ぎたら、もう始めない
  }
  // 仲間の家は、見本（設計図）をまねて建てるだけ（本人 2026-12-30）。どうやって建てるかは聞かない
  async function build(id, n) { var me = scene, h = half(id); if (!await maniau() || me !== scene) return; if (h) return building(id, n, h.plan, h.cells); await once('home', A.story.home, monArt(id).wild); if (me !== scene || nokori().l < 0 && !await maniau()) return; building(id, n, draft(C.homeSize(s, id))); }
  function draft(need) { C.planStart(s); var k = C.planSize(s, need); return Plan.make(GameRules.rng(C.nextSeed(s)), k.n, k.h); }
  // だいくさんの しごと（せっけいずの れんしゅう。材料は いらない）
  async function job() { var d = s.plan.days[today()], left = R.plan.perDay - (d ? d.job : 0); if (await ask('設計図の仕事をする？' + '<br>' + (left > 0 ? 'コインは今日あと' + left + '回' : '今日のコインは終わり'), ['する', 'また今度']) || !await maniau()) return; var h = half(); building(null, null, h ? h.plan : draft(), h && h.cells); }
  var SWAY = false;
  // plan＝見本。old＝途中の家（前の版の、見本が無い家・向きちがい・3つの図の家も、置いた分を残して続きの見本を作る）。id が無いときは だいくさんの しごと
  // 見本と家は、いつも同じ向き。どちらをなぞっても、両方がいっしょに回る。見本の光っているわくが、次に置く所。見本に無い所には置けない
  function building(id, n, plan, old) {
    if (!plan || old) plan = Plan.fit(GameRules.rng(C.nextSeed(s)), plan, old || [], Math.max(id ? C.homeSize(s, id) : 4, (old || []).length));   // 学年を下げても、置いた分は減らさない
    var need = plan.n, t = halfType(id), cells = old ? old.slice() : [], a = id ? monArt(id) : { wild: ART.people.daiku.idle, joy: ART.people.daiku.joy }, miss = 0, wrong = false, turned = false, V0 = { a: 0, tilt: 0, fix: [] }, up = false, goT = null, told = false, full = null, fin = false, HI = Math.max.apply(null, plan.cells.map(function (c) { return c[2] + 1; })); V0.hi = HI + 0.6;   // 低い見本ほど、しき地を大きく出す
    show('<div class="top"><div class="me" style="font-size:19px">' + (id ? esc(C.nameOf(s, id)) + 'の家' : '設計図の仕事') + '</div>' + BK + '</div><div class="scr"><div class="in2 bl pl"><div class="pw"><canvas class="plot"></canvas><img class="hm" src="' + a.wild + '" alt=""><div class="smp"><canvas></canvas><b>見本</b></div><div class="nz"><i aria-hidden="true">👆</i>なぞる<span>と回る</span></div><button id="tn">' + Pixel.TURN + '回す</button><button id="tp"></button></div><div class="sd"><div class="slots"></div><p id="lf"></p><div class="row"><button class="go" id="ok">できた！</button><button id="hi">次はどこ？</button></div></div></div></div>');
    var cv = $('.plot'), sv = $('.smp canvas'), nx = null;
    function put() {                             // のこりは 空のわくで見せる。ぜんぶ うまったら なかまが よろこび、できた！が はずむ
      $('#tp').textContent = up ? 'ななめから' : '上から'; Object.assign(V0, Pixel.room(cv, $('.smp'), $('#tn'), $('#tp'))); nx = Plan.next(plan, cells); if (nx) (nx = nx.slice()).k = 'in'; draw(); if (s.live && s.live.k === 'build' && JSON.stringify(s.live.cells) !== JSON.stringify(cells)) { s.live.cells = cells.slice(); halfPut(id, plan, cells); save(); } var k = need - cells.length, h = ''; for (var i = 0; i < need; i++) h += i < cells.length ? blk(t) : '<span class="blk no"></span>'; $('.slots').innerHTML = h; $('.slots').classList.toggle('many', need > 16);
      $('#lf').textContent = wrong ? '光る所に置こう。' : k ? '見本と同じ形に積もう。あと' + k + '個' : '「できた！」を押そう。'; $('#lf').classList.toggle('ng', wrong); $('#hi').disabled = !k;
      if (full !== !k) { full = !k; $('.bl').classList.toggle('full', full); $('.hm').src = k ? a.wild : a.joy; if (full) { Sound.play('get'); say('できたよ！「できた」を おそう。'); } }
    }
    if (!old) halfPut(id); else halfPut(id, plan, cells); live({ k: 'build', id: id, n: n, plan: plan, cells: cells.slice() }); put(); once('plan_see', A.story.plan_see, a.wild).then(function () { if (me === scene && nx) { say('みほんと おなじ かたちに、つもう。'); idle(); } });
    function say(w) { if (Yomi.auto && Yomi.ok()) Yomi.say(w); }
    var me = scene, ro = new ResizeObserver(function () { if (me !== scene) return ro.disconnect(); put(); }); ro.observe(cv);
    function nudge(q) { T.anim($(q), [0, -6, 6, -4, 0].map(function (v) { return { transform: 'translateX(' + v + 'px)' }; }), 260); }
    function place(p, e) {   // p＝さわった時に光った所（回っている途中でも、光った所に置く）
      if (cells.length >= need) return nudge('#ok'); if (!p) return draw(); Sound.unlock();
      if (!Plan.can(plan, p)) { miss++; wrong = true; Sound.play('guard'); nudge('.plot'); put(); say('ひかっている ところに、おこう。'); return show1(); }
      wrong = false; Sound.play('put'); cells.push([p[0], p[1], p[2]]); $('.nz').classList.add('off'); put(); seen(p, 'in'); wait1(function () { if (V0.gh && V0.gh.k === 'in') { V0.gh = null; draw(); } }, 650); idle(); if (!told && Pixel.hidden(cv, cells, V0)) { told = true; $('.nz').classList.toggle('off', V0.tilt > 0.3); hint('#tp'); } else if (p[2] === 1 && !turned) { turned = true; hint('#tn'); } }
    // 次に置く所を、しき地の上でも光らせる：ちがう所をさわった時・「次はどこ？」・15秒 手が止まった時。はじめて建てる時の1つ目は、さわる前から光らせて やり方を見せる
    var it = null, first = !s.plan.all && !cells.length;
    function show1() { if (!nx) return; clearTimeout(wt); seen(nx.slice(0, 3), 'put'); if (Pixel.hidden(cv, cells, V0)) hint('#tp'); idle(); }
    function idle() { clearTimeout(it); if (nx) it = setTimeout(function () { if (me !== scene) return; if (V0.gh || drag || demo || document.querySelector('.ov,.talk')) return idle(); first = false; show1(); }, first ? 1500 : 15000); }
    var drag = null, wt = 0; function wait1(f, ms) { clearTimeout(wt); wt = setTimeout(function () { if (me === scene) f(); }, ms); }
    function seen(c, k) { if (c) c.k = k; V0.gh = c; draw(); }   // 置く所のしるし（かげになる所でも見える）
    // 光っている箱は、上の面や まん中をさわっても 正しい（床だけが当たりだと、箱をさわった子が「ちがう」になる）。光っていない時も、見本のとおりの列なら そちらを先に取り、外れた時だけ 箱の所を見る
    function spot(e) { if (cells.length >= need) return null; var r = cv.getBoundingClientRect(), x = e.clientX - r.left - cv.clientLeft, y = e.clientY - r.top - cv.clientTop, p = Pixel.pickCol(cv, cells, x, y, V0), z, g = V0.gh, lit = nx && g && g.k === 'put' && g[0] === nx[0] && g[1] === nx[1], b = nx && Pixel.pickCol(cv, (lit ? cells.filter(function (c) { return c[0] === nx[0] && c[1] === nx[1]; }) : cells).concat([nx]), x, y, V0), N = b && b[0] === nx[0] && b[1] === nx[1] ? nx.slice(0, 3) : null; if (N && lit) return N; if (!p) return N; z = cells.filter(function (c) { return c[0] === p[0] && c[1] === p[1]; }).length; p = [p[0], p[1], z]; return N && !Plan.can(plan, p) ? N : z < Pixel.MAXZ ? p : null; }
    // さわると、入る所が光る。そのまま放すと置く。12px より動かしたら 回すだけで、置かない（見本は、回すだけ）。よこ＝まわる、たて＝ななめから 真上まで
    [cv, sv].forEach(function (el) { el.addEventListener('pointerdown', function (e) { if (drag && (drag.el === el || el === sv)) return; if (demo) { demo = 0; goT = 0; aim = { a: V0.a, b: 0, k: 0 }; spin(); } drag = { id: e.pointerId, x: e.clientX, y: e.clientY, a: V0.a, t: V0.tilt, el: el, mv: false }; try { el.setPointerCapture(e.pointerId); } catch (x) {} clearTimeout(wt); if (el === cv) seen(drag.c = spot(e), 'put'); });
    el.addEventListener('pointermove', function (e) { if (!drag || e.pointerId !== drag.id) return; if (!drag.mv) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 12) return; drag.mv = turned = true; goal = aim = goT = null; drag.a = V0.a; drag.t = V0.tilt; V0.gh = null; drag.x = e.clientX; drag.y = e.clientY; $('.nz').classList.add('off'); } V0.a = drag.a - (e.clientX - drag.x) / el.clientWidth * Math.PI; V0.tilt = Math.max(0, Math.min(1, drag.t + (e.clientY - drag.y) / el.clientHeight * 1.8)); draw(); });
    function drop(e, no) { if (!drag || e.pointerId !== drag.id) return; var d = drag; drag = null; V0.gh = null; if (!d.mv) return no || d.el === sv ? draw() : place(d.c, d); up = V0.tilt > 0.6; if (V0.tilt > 0.3) told = true; if (V0.tilt > 0.9 || V0.tilt < 0.08) { goT = up ? 1 : 0; spin(); } put(); idle(); }
    el.addEventListener('pointerup', function (e) { drop(e); }); ['pointercancel', 'lostpointercapture'].forEach(function (k) { el.addEventListener(k, function (e) { drop(e, true); }); }); });
    function hint(q) { [0, 500].forEach(function (d) { T.wait(d).then(function () { if (me === scene) T.anim($(q), [{ transform: 'none' }, { transform: 'translateY(-12px) scale(1.12)' }, { transform: 'none' }], 420); }); }); }   // はじめて2段つんだら「回す」、かくれて置けない所ができたら「上から」を はずませる
    // まわす：ちょんと押すと 90度だけ、押しつづけると はなすまで、ゆっくり回る。絵を指でなぞっても回る。うえから も、なめらかに かたむける
    var Q = Math.PI / 2, held = false, goal = null, aim = null, tick = 0, down = 0, demo = 0;
    function draw() { $('.bl').classList.toggle('ue', V0.tilt > 0.6); Pixel.home(cv, cells, t, false, V0); Pixel.home(sv, plan.cells, t, false, { a: V0.a, tilt: V0.tilt, hi: HI, gh: nx }); }   // ue＝上から見ている間は、仲間の絵と ふきだしを かくす（しき地に かさなるため）
    function spin() { if (tick) return; var last = 0; tick = requestAnimationFrame(function go(ms) {
      tick = 0; if (me !== scene) return; var dt = last ? Math.min(0.05, (ms - last) / 1000) : 0.016, w = goT === null ? 0 : goT - V0.tilt; last = ms;
      if (held || goal !== null) { V0.a += dt * 1.5; if (!held && V0.a >= goal) { V0.a = goal; goal = null; } }
      if (w) V0.tilt = Math.abs(w) < dt * 2.2 ? goT : V0.tilt + (w > 0 ? 1 : -1) * dt * 2.2; if (goT === V0.tilt) goT = null;
      if (aim) { aim.k = Math.min(1, aim.k + dt * 1.8); V0.a = aim.a + (aim.b - aim.a) * aim.k; if (aim.k === 1) aim = null; }
      if (held || goal !== null || goT !== null || aim) { draw(); tick = requestAnimationFrame(go); } else put();
    }); }
    function quarter() { goal = (Math.floor(((goal === null ? V0.a : goal) + 0.02) / Q) + 1) * Q; spin(); }
    var tn = $('#tn'); tn.addEventListener('pointerdown', function (e) { turned = true; held = true; aim = null; demo = 0; down = Date.now(); try { tn.setPointerCapture(e.pointerId); } catch (x) {} spin(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) { tn.addEventListener(k, function () { if (!held) return; held = false; if (Date.now() - down < 280) quarter(); }); });
    tn.addEventListener('contextmenu', function (e) { e.preventDefault(); }); on('#tn', function (b, e) { if (!e.detail) { turned = true; quarter(); } }); on('#tp', function () { demo = 0; told = true; up = !up; goT = up ? 1 : 0; $('.nz').classList.add('off'); put(); spin(); });
    // はじめて開いた時だけ、ゆっくり上から のぞいて もどる（回せると分かるように）。さわったら そこで止まる
    if (!SWAY && !T.still) (function begin() { if (me !== scene || turned || drag || cells.length) return; if (document.querySelector('.ov,.talk')) return void setTimeout(begin, 400); SWAY = true; demo = 1; var t0 = 0; requestAnimationFrame(function go(ms) { if (me !== scene || !demo) return; t0 = t0 || ms; var k = Math.min(1, (ms - t0) / 2600), y = Math.sin(k * Math.PI); V0.tilt = y * y * 0.6; V0.a = Math.sin(k * Math.PI * 2) * 0.35; if (k === 1) { demo = 0; V0.a = V0.tilt = 0; return put(); } draw(); requestAnimationFrame(go); }); })();
    on('#hi', function () { miss++; show1(); say('ここに おこう。'); });
    on('#bk', function () { if (!id) return field(); ISL = 'b'; island(n); });   // 開き直した後の「もどる」でも、続きのある「家と石」へ
    on('#ok', async function () {
      if (cells.length < need) return nudge('.slots'); if (fin) return; fin = true; if (id && !C.build(s, id, cells)) { fin = false; return; } halfPut(id); delete s.live;   // できた物が、読み直した時に「途中」へ戻らないように、2つとも同じ保存の前に消す
      var gain = C.planDone(s, miss, need, today(), !id), was = '<div class="same">設計図と同じ！' + (gain ? ' ' + coins('＋' + gain) : '') + '</div>'; log(id ? 'home' : 'job', id || 'see'); await save();
      if (!id) { put(); Sound.play('win'); $('.hm').src = a.joy; T.anim(cv, [{ transform: 'none' }, { transform: 'scale(1.04)' }, { transform: 'none' }], 500); var again = await ask(was, ['もう1つ', 'もどる']); if (again || !await maniau()) return field(); return building(null, null, draft()); }
      show('<div class="scr title px" style="background-image:url(' + scenery() + ')"><h1 style="font-size:clamp(30px,7vw,60px)">' + kn(esc(C.nameOf(s, id)) + 'が<br>仲間になった！') + '</h1>' + kn(was) + '<div class="cast" style="image-rendering:auto"><canvas class="hs"></canvas><img src="' + a.joy + '" alt="" class="fl" style="width:44%"></div><div class="row c"><button class="go" id="tg">' + kn('連れて行く') + '</button><button id="nm">' + kn('名前をつける') + '</button><button id="lt">もどる</button></div></div>');
      Pixel.home($('canvas'), cells, t, true); Sound.play('friend'); T.anim($('.cast img'), [0, -12, 0, -12, 0].map(function (v) { return { transform: 'translateY(' + v + '%) scaleX(-1)' }; }), 1100);
      on('#tg', function () { s.friend = id; save(); island(n); }); on('#lt', function () { island(n); }); on('#nm', async function () { await rename(id); $('h1').innerHTML = kn(esc(C.nameOf(s, id)) + 'が<br>仲間になった！'); });
    });
  }

  // ---- きせかえ（男の子・女の子、服、髪）。first＝はじめて遊ぶとき ----
  function kise(first) {
    return new Promise(function (ok) {
      var h = s.hero, dan = !T.still, was = null;
      show('<div class="top"><div class="me" style="font-size:22px">' + (first ? '主人公を選ぼう' : '主人公') + '</div>' + BK + '</div><div class="kise"><div class="stg" style="background-image:url(' + scenery() + ')"><div class="big"></div><button id="dn"></button></div><div class="scr"><div class="who2">' + [['boy', '男の子'], ['girl', '女の子']].map(function (x) { return '<button data-w="' + x[0] + '"><i style="background-image:url(' + (x[0] === 'boy' ? boyArt(true).idle : girlPic('stand')) + ')"></i>' + x[1] + '</button>'; }).join('') + '</div><div id="kb"></div></div></div>' + (first ? '<div class="ft"><button class="go" id="kok">決定</button></div>' : ''));
      var big = $('.big'), kb = $('#kb'), me = scene, now = '';
      function btns(k, L) { return L.map(function (x) { var t = Object.assign({}, h); t[k] = x.id; return '<button data-k="' + k + '" data-v="' + x.id + '" class="' + (h[k] === x.id ? 'on' : '') + '"><i style="background-image:url(' + girlPic('stand', t) + ')"></i>' + x.n + '</button>'; }).join(''); }
      function fig() {                           // 大きな姿。おどりの絵が届くまでは、立っている絵を出しておく
        var u = isGirl() ? girlPic('stand') : boyPic('joy'), d = dan; now = u + d; $('#dn').style.display = !T.still ? '' : 'none'; $('#dn').textContent = dan ? '止まる' : '踊る';
        big.innerHTML = '<img src="' + u + '" alt="">'; if (d) { var my = now, q = dancePic(); if (was && was !== q) { delete shots[was]; delete shots[was + '#']; } was = q; load([q]).then(function () { if (me !== scene || my !== now || !img(q).naturalWidth) return; big.innerHTML = dancer(); dance($('.dnc', big), q); }); }
      }
      function put() {
        $$('[data-w]').forEach(function (b) { b.classList.toggle('on', b.dataset.w === h.kind); }); fig();
        if (h.wear === 'yoroi') h.yoroi = 1;     // 鎧は選ぶ服に並べない。前から着ている記録だけは、ほかの服に着がえた後も戻せるように残す
        kb.innerHTML = !isGirl() ? '' : '<h2>服</h2><div class="ks">' + btns('wear', Dress.OUTFITS.filter(function (x) { return x.id !== 'yoroi' || h.yoroi; })) + '</div>' + (h.wear !== 'yoroi' ? '<h2>髪型</h2><div class="ks hr">' + btns('hair', Dress.HAIRS) + '</div>' : '');
        on('[data-k]', function (b) { h[b.dataset.k] = b.dataset.v; save(); put(); }, kb);
      }
      if (first && Yomi.auto) Yomi.say('しゅじんこうを えらぼう。えらんだら、したの おおきな ボタンを おしてね。'); async function out() { if (me !== scene) return; $$('.top button,.ft button').forEach(function (b) { b.disabled = true; }); await save(); await dressUp(); ok(); }
      on('[data-w]', function (b) { h.kind = b.dataset.w; save(); put(); }); on('#dn', function () { dan = !dan; fig(); }); on('#bk', first ? function () { ok(false); } : out); on('#kok', out); put();
    });
  }

  // ---- ずかん（モンスター・わざ） ----
  var dexQ = '', LENS = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/></svg>';
  var RANK = { rare: 'レアモンスター', special: '特別なモンスター', legend: '伝説のモンスター' };
  // まだ会っていない子の手がかり。会い方は rules.json の wild
  function clue(d) {
    var W = R.wild, k = C.W.kind(d.id), x = W.special.list.filter(function (t) { return t.id === d.id; })[0], L = C.legend(s);
    if (!d.art) return 'どんな姿だろう？<br>お楽しみに！';
    if ((R.egg.list.filter(function (e) { return e.id === d.id; })[0] || {}).gift === 'shin') return 'にっぽん アイランドで<br>新幹線に乗ると会える。';
    if (k === 'legend') return L && L.id === d.id && L.unlocked ? 'おさらいを続けると<br>姿を現す。' : 'ボスに勝ち続けると<br>うわさが聞けるらしい。';
    if (x) return x.by === 'place' ? x.v === 'cave' ? 'ダンジョンの奥で<br>会えるかもしれない。' : '花の上を歩くと<br>会えるかもしれない。' : x.by === 'fix' ? '前に間違えた問題を<br>解き直すと会える。' : x.by === 'kanji' ? '漢字をたくさん書くと<br>会える。' : '勉強した日が増えると<br>会える。';
    if (C.isSumu(d.id)) return (d.here ? '町の住人。' : '先の島の、町の住人。') + '<br>家を建てると、仲間になる。';   // 建築系は 歩いていても会えない
    var saki = C.W.ahead(s, C.chap(s)).indexOf(d.id) >= 0; return saki || C.W.guests(s, C.chap(s)).indexOf(d.id) >= 0 ? (saki ? '先' : '前') + 'の島の子。<br>ときどき、この島にも来る。' + (d.egg ? '<br>たまごからも生まれる。' : '') : !d.here ? 'この島にはいない。<br>どこにいるのだろう？' + (d.egg ? '<br>たまごからも生まれる。' : '') : k === 'rare' ? 'めったに会えない。<br>この島のどこかにいる。' : 'まだ会っていない。<br>この島を歩いて探そう。' + (d.egg ? '<br>たまごからも生まれる。' : '');
  }
  // 伝説の子：ボスに勝つと影が出て、おさらいがそろうと いつでも いどめる
  function legendBox() {
    var L = C.legend(s); if (!L || !L.unlocked) return ''; var a = foeArt(L.id);
    return '<div class="panel lgd"><i class="pw2"><img class="hid" src="' + a.wild + '" alt=""></i><div class="grow"><b>伝説のモンスター</b><div class="sub">' + (L.open ? '姿を現した！<br>負けても、また挑める。' : '前に習った問題を、1回目で<span class="nb">あと ' + (L.need - L.have) + '問</span>正解すると現れる。') + '</div><div class="bar exp"><i style="width:' + L.have / L.need * 100 + '%"></i></div></div>' + (L.open ? '<button class="go" id="lgo">いどむ</button>' : '') + '</div>';
  }
  async function legendGo() { var L = C.legend(s); if (!L || !L.open || await ask('伝説のモンスターに<br>いどむ？<div class="sub">HPとMPを全回復してから始まる。</div>', ['いどむ', 'やめる'])) return; C.heal(s); if (await battle(0, [L.id], 0, true) === 'win') { await save(); field(); } }
  function isPal(d) { return s.friends.indexOf(d.id) >= 0; }   // 図鑑の中で、もう いっしょにいる子の しるし
  function dexPic(d) {                           // 会っていない子は影だけ。絵がまだ無い子は「？」
    if (!d.art) return '<i class="q">？</i>'; var up = d.pet && C.stage(s, d.id) > 1, a = up ? { smile: friendArt(d.id).idle } : d.pet ? { smile: ART.starters[d.id].joy } : monArt(d.id, d.egg && s.friends.indexOf(d.id) < 0);   // 仲間でない子は、いま会う時の姿で見せる
    return '<i class="pw2"><img loading="lazy" class="' + (d.st ? '' : 'hid') + (d.pet && !up ? ' pet' : '') + '" src="' + (d.st === 1 ? a.wild : a.smile) + '" alt=""></i>';
  }
  // 1ぴきずつの ページ。まえ・つぎで めくれる（さがしているときは、見つかった子の中で）
  function page(id) {
    var l = C.dexFind(C.dex(s, DEX), dexQ), i = l.findIndex(function (d) { return d.id === id; }), d = l[i], nm = d.st && d.name !== d.m.name, T1 = R.types;
    var info = !d.st ? '<p>' + clue(d) + '</p>'
      : '<div class="tg">' + (isPal(d) ? '<span class="nkm">仲間</span>' : d.egg || d.pet || C.W.kind(d.id) === 'legend' ? '<span class="mda">まだ仲間ではない</span>' : '<span class="mda">会っただけ</span>') + '<span>' + blk(d.m.type) + ' ' + T1[d.m.type] + '</span><span>' + R.roles[d.m.role].name + 'が得意</span>' + (d.m.tier === 'B' ? '<span>ボス</span>' : '') + (RANK[C.W.kind(d.id)] ? '<span class="rk">' + RANK[C.W.kind(d.id)] + '</span>' : '') + (d.pet || d.m.tier === 'B' || isPal(d) ? '' : '<span>敵の強さ <b>' + C.W.power(d.id, C.chap(s)) + '</b></span>') + '</div><p>' + d.txt.join('<br>') + '</p><div class="sub">' + (nm ? '元の名前：' + d.m.name + '<br>' : '') + (d.st === 2 ? blk(d.weak) + ' ' + T1[d.weak] + 'に弱い<br>' : '勝つと弱点がわかる<br>') + (d.win ? (isPal(d) ? '勝った回数：' : '倒した数：') + d.win + '回' : 'まだ倒していない') + '</div>' + (isPal(d) ? evoLine(d.id) : '');
    var o = el('<div class="ov mid"><div class="panel dxp"><div class="pic">' + dexPic(d) + '</div><div class="tx"><small>No.' + d.no + '</small><h2>' + (d.st ? esc(d.name) : '？？？') + '</h2>' + info + (d.st === 2 ? table(isPal(d) ? C.friendStats(s, d.id) : C.dexStats(s, d.m)).replace('class="stt', 'class="stt sm') : '') + (d.st === 2 ? '<button data-g="nm">名前を変える</button>' : '') + '</div><div class="row c nv"><button data-g="-1"' + (i ? '' : ' disabled') + '>前</button><button data-g="x" class="go">もどる</button><button data-g="1"' + (i < l.length - 1 ? '' : ' disabled') + '>次</button></div></div></div>');
    document.body.appendChild(o); on('[data-g]', async function (b) { var g = b.dataset.g; o.remove(); if (g === 'x') return; if (g !== 'nm') return page(l[i + +g].id); await rename(id); dexQ = ''; keep(function () { dic('mon'); }); page(id); }, o);
  }
  function dic(tab) {
    var body;
    if (tab === 'mon') {
      var all = C.dex(s, DEX), l = C.dexFind(all, dexQ), near = all.filter(function (d) { return d.here; }), got = function (a) { return a.filter(function (d) { return d.st; }).length; };
      body = legendBox() + '<div class="dxh"><div>見つけた <b>' + got(all) + '</b>／' + all.length + '<span>この島は <b>' + got(near) + '</b>／' + near.length + '</span><span class="nkc">仲間 <b>' + all.filter(isPal).length + '</b></span></div><button id="dq">' + LENS + (dexQ ? esc(dexQ) : '名前で探す') + '</button>' + (dexQ ? '<button id="dz">消す</button>' : '') + '</div>'
        + (l.length ? '<div class="dex">' + l.map(function (d) { return '<button data-n="' + d.id + '"' + (isPal(d) ? ' class="nkp"' : '') + '>' + (isPal(d) ? '<em class="nkm">仲間</em>' : '') + dexPic(d) + '<small>No.' + d.no + '</small><span' + (d.st && d.name.length > 7 ? ' class="lg"' : '') + '>' + (d.st ? esc(d.name) : '？？？') + '</span></button>'; }).join('') + '</div>' : '<div class="panel" style="text-align:center">見つからなかった。<br>会ったことのある<br>モンスターだけ探せる。</div>');
    }
    else if (tab === 'move') {
      var pow = function (m) { return '<b>' + (eff(m) || power(m)) + '　MP ' + C.cost(s, m.who === 'hero' || m.who === 'all' ? 'hero' : 'friend', m) + '</b>' + (m.txt && !m.dojo ? '<br>' + m.txt : ''); };
      var one = function (m) { var lk = m.dojo ? !(s.dj && s.dj.st && s.dj.st[m.dojo]) : (m.lv || 1) > s.hero.lv && (s.hero.know || []).indexOf(m.id) < 0; if (m.dojo) C.djMoves(s); return '<div class="panel"' + (lk ? ' style="opacity:.65"' : '') + '><div>' + (m.type ? blk(m.type) + ' ' : '') + m.name + '</div><div class="sub">' + (m.dojo ? 'かけ算道場、' + m.dojo + 'の段' + (lk ? 'で覚える' : '') + '<br>' : lk ? 'レベル' + m.lv + 'で覚える<br>' : '') + pow(m) + '</div></div>'; };
      var ft = C.mon(s.friend).type;
      body = '<div class="row c" style="margin-bottom:10px"><button class="go" id="mv">戦いで使う技を選ぶ</button></div><h2>' + esc(s.hero.name) + 'の技</h2><div class="mvl">' + R.moves.filter(function (m) { return (m.who === 'hero' || m.who === 'all') && !(m.dojo && s.small); }).map(one).join('') + '</div><h2 style="margin-top:16px">' + esc(C.nameOf(s, s.friend)) + 'の技</h2><div class="mvl">' + [C.ownMove(s, s.friend)].filter(Boolean).concat(R.moves.filter(function (m) { return m.who === ft || m.who === 'friend'; })).map(one).join('') + '</div><h2 style="margin-top:16px">ほかの属性の技</h2><div class="mvl">' + R.moves.filter(function (m) { return m.type && m.who !== ft && !m.own && C.typesSeen(s).indexOf(m.type) >= 0; }).map(one).join('') + '</div>';
    } else body = '<div class="panel whp" style="font-size:20px"><h2>属性の相性</h2>' + wheel(C.mon(s.friend).type) + '<div>' + C.typesSeen(s).map(function (t) { return '<p style="margin:10px 0">' + blk(t) + ' ' + R.types[t] + ' は ' + blk(R.beats[t]) + ' ' + R.types[R.beats[t]] + 'に強い<br><small>' + R.beatsWhy[t] + '</small></p>'; }).join('') + '</div></div>';
    show('<div class="top"><div class="me ttl"><i class="stf dcf" aria-hidden="true">📖</i><div>図鑑<small>会ったモンスターの本</small></div></div>' + BK + '</div><div class="scr dxs"><div class="in2"><div class="tabs">' + [['mon', 'モンスター'], ['move', '技'], ['type', '属性']].map(function (x) { return '<button data-t="' + x[0] + '" class="' + (x[0] === tab ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' + body + '</div></div>');
    on('#bk', function () { field(); }); on('#mv', function () { moves('hero', function () { dic('move'); }); }); on('[data-t]', function (b) { dic(b.dataset.t); }); on('[data-n]', function (b) { page(b.dataset.n); }); on('#lgo', legendGo); on('#dz', function () { dexQ = ''; dic('mon'); }); on('#dq', async function () { var v = await naming('探す名前を入れてください', dexQ, null, true); if (v !== null) { dexQ = v; dic('mon'); } });
  }

  // はじめの仲間を選び直す：絵を押すだけで、すぐ連れている仲間が替わる。レベル・持ち物・前の仲間・たまごの子は、そのまま
  function repick() {
    show('<div class="top"><div class="me" style="font-size:22px">仲間を選ぼう</div>' + BK + '</div><div class="scr"><div class="in2"><div class="pick">' + A.starters.map(function (f) { var a = friendArt(f.id); return '<button data-f="' + f.id + '" class="' + (f.id === s.friend ? 'on' : '') + '"><img src="' + a.idle + '" alt=""' + (a.flip ? ' class="fl"' : '') + '><div>' + esc(C.nameOf(s, f.id)) + '</div>' + (f.id === s.friend ? '<div class="sub">今の仲間</div>' : '') + '</button>'; }).join('') + '</div><p class="sub" style="text-align:center">絵を押すと、その子と行ける。<br>レベルも、前の仲間も、そのまま。</p></div></div>');
    on('#bk', setting); on('[data-f]', async function (b) { var id = b.dataset.f; if (id !== s.friend) { C.starter(s, id); Sound.play('get'); await save(); } field(); toast(esc(C.nameOf(s, id)) + 'と いっしょに行こう！'); });
  }

  // ---- せってい ----
  // ---- 今日のニュース（js/jiji.js）---- 少し解いて地図へ戻った時に、旅人が話しに来る。min＝何問で来るか（省くと rules.json の owari.jiji）
  // 終わりの画面の前（owEnd）と、ホームで はじめの画面へ戻った時（stopAll）は、1問でも解いていれば来る。1日1回。話が無い・読めない日は、何もしない
  var JJ = null, JT = 0, JP = null;
  function jiji() { return JJ = JJ || Jiji.make({ s: function () { return s; }, $: $, on: on, el: el, esc: esc, kana: KY, save: save, today: today, play: Sound.play, who: function () { return ART.people.tabi.idle; } }); }
  function jijiGet() { if (Date.now() - JT < 12e5 || JT && s && (jiji().today() || {}).d === today()) return; JT = Date.now(); JP = Jiji.load(); }   // 今日の分が まだ届いていなければ、20分あけて読み直す
  // ---- 変わった所のお知らせ（js/kawatta.js、一覧は data/kawatta.js）---- 遊び始め（「あそぶ」「宿題を始める」・紙を食べさせた後）に、遊んだ日で2日だけ。どの始め方も resume を通るので、出すのはそこ1か所
  // 始めて10分たっていない子（変わる前を知らない）・大人の記録・新しい版に替わって続きへ戻った時には出さない。画面が替わっていたら true
  var KWT = null;
  function kwt() { return KWT = KWT || Kawatta.make({ s: function () { return s; }, el: el, esc: esc, kana: KY, save: save, today: today, play: Sound.play, on: function () { return Yomi.ok(); }, auto: function () { return s.opt.sound && Yomi.ok(); }, say: function (l) { return Yomi.say(l, true); }, hush: function () { Yomi.stop(); }, still: function () { return !!s.opt.still; }, pal: function () { var a = s.friend ? friendArt(s.friend) : null; return a && { src: a.joy || a.idle, flip: a.flip }; } }); }
  var KWS = true;                                // 遊び始めか。はじめの画面を出した時に真、遊び始めたら偽（おしまいの画面から戻った時・遊んでいる間に宿題が届いた時には、お知らせを出さない）
  async function kawatta() { var st = KWS; KWS = false; if (!st || !window.Kawatta || !s.friend || s.oya || s.playSec < 600 || Yoru.late()) return false; var me = scene; Sound.unlock(); try { var hc = window.Houkoku && window.Hikae && Hikae.cred ? await Promise.race([Hikae.cred(), new Promise(function (ok) { setTimeout(ok, 800); })]) : null; Kawatta.can.houkoku = function () { return !!hc; }; Kawatta.can.kyo = function () { return !!hc; }; Kawatta.can.piano = function () { return pianoOn() && GameSave.kyoku(); }; Kawatta.can.toshi = function () { return !!(s.clear > 3 && window.ShuMap && shuOn() && ShuMap.town(shu().data())); }; Kawatta.can.kou = function () { return s.friends.length > 1; }; Kawatta.can.fam = function () { return !!SH && SH.has(); };   // 声で知らせるボタンは、つないだ端末にだけ出る
    if (me !== scene) return true; await kwt().run(); } catch (e) { console.error(e); } return me !== scene; }   // お知らせで失敗しても、遊びは始める
  async function news(min) {
    if (!window.Jiji || !s || !s.friend || s.oya || s.opt.nojiji) return; jijiGet();   // nojiji＝親が「出さない」にした（enkaku/）
    var d = C.quizDay(s, today()), n = d.n + (d.sn || 0) + (d.kn || 0), x; min = min || (s.small ? R.owari.jiji5 : R.owari.jiji); if (n < min || s.jiji && s.jiji.d === today() || Yoru.late() || document.querySelector('.jj')) return;
    var me = scene; await Promise.race([JP, new Promise(function (ok) { setTimeout(ok, 2000); })]); if (me !== scene || document.querySelector('.jj')) return;   // 待つ間に、設定や戦いへ移っていたら出さない
    x = jiji().due(n, min); if (x) { log('jiji', x.id); await jiji().meet(x); }
  }
  function setting() {
    var MD = Object.keys(R.mode).map(function (k) { return '<button data-md="' + k + '" class="opt" style="' + (s.opt.mode === k ? 'background:#ffd84d' : '') + '">' + R.mode[k].name + '</button>'; }).join('');
    var L = [['slow', 'よける合図', 'ゆっくり', '速い', '「むずかしい」では使えない'], ['wait', 'よけ方', '場所を選ぶ', '円に合わせる', '場所を選ぶ時は、急がなくていい'], ['free', 'よける回数', '何回でも', '続けて2回', '「続けて2回」の時は、次は漢字を書いて受ける'], ['auto', '仲間の技', 'おまかせ', '自分で選ぶ'], ['still', '絵の動き', '止める', '動く'], ['ruby', 'ふりがな', 'あり', 'なし'], ['yomi', '読み上げ', '出たら すぐ', '押した時だけ', '🔊を押すと、いつでも声で読む'], ['bgm', '音楽', 'あり', 'なし'], ['sound', '効果音', 'あり', 'なし'], ['low', '音の大きさ', '小さい', 'ふつう'], ['calm', '敵の出方', '聞いてから', '急に出る']];
    show('<div class="top"><div class="me" style="font-size:22px">設定</div>' + BK + '</div><div class="scr"><div class="in2"><div class="row c" style="margin:4px 0 12px"><button id="os">おすすめの設定（おうちの方）</button><button id="sr">はじめの仲間を選び直す</button>' + (!s.small && San.on(s) && !C.kamiOn(s) && San.next(s, today()) ? '<button id="san">3問だけ やる</button>' : '') + '</div><div class="panel"><div class="row mdr" style="margin:8px 0"><span class="grow kp">むずかしさ</span>' + MD + '</div>' + L.map(function (x) { return '<div class="row mdr" style="margin:8px 0"><span class="grow kp">' + x[1] + (x[4] ? '<br><span class="sub">' + x[4] + '</span>' : '') + '</span>' + [true, false].map(function (v) { return '<button data-o="' + x[0] + '" data-v="' + (v ? 1 : '') + '"' + (x[0] === 'slow' && s.opt.mode === 'hard' ? ' disabled' : '') + ' class="opt" style="' + (!!s.opt[x[0]] === v ? 'background:#ffd84d' : '') + '">' + x[v ? 2 : 3] + '</button>'; }).join('') + '</div>'; }).join('') + '<div class="row c"><button id="ofx">音を直す</button><button id="cm">落ち着いて遊べる設定にする</button></div></div><div class="row c" style="margin-top:16px">' + (Object.keys(s.opt.pad).length ? '<button id="pd">コントローラーのAを決め直す</button>' : '') + (window.Jiji && jiji().last() ? '<button id="jj">ニュースをもう一度</button>' : '') + (window.Kawatta && kwt().any() ? '<button id="kwa">変わった所をもう一度</button>' : '') + '<button id="st">物語を見る</button><button id="ad">おうちの方へ</button></div><div id="ab"></div></div></div>');
    on('#bk', function () { if ($('.adx')) setting(); else field(); }); on('[data-md]', function (b) { s.opt.mode = b.dataset.md; save(); setting(); }); on('[data-o]', function (b) { s.opt[b.dataset.o] = !!b.dataset.v; apply(); if (b.dataset.v && /^(bgm|sound)$/.test(b.dataset.o)) Sound.renew(); else Sound.unlock(); Bgm.refresh(); save(); setting(); });
    $('#ofx').addEventListener('click', async function () {     // 音を直す。切っていた音楽・効果音も入れて試し、終わりに、前の設定へもどせるようにする
      var me = scene, old = { sound: s.opt.sound, bgm: s.opt.bgm, low: s.opt.low, tiny: !!s.opt.tiny }, more = '<div class="sub">それでも聞こえない時は、このページを閉じて、開き直してね。続きから遊べるよ。</div>';
      s.opt.sound = s.opt.bgm = true; apply(); var ok = await Sound.fix(), i = await ask(ok ? '音を鳴らしたよ。聞こえた？<div class="sub">聞こえない時は、音量のボタンで大きくしてみよう。</div>' : '音を始められなかった。', ok ? ['聞こえた', 'まだ聞こえない'] : ['もう一度']); if (!ok) i = 1;
      if (i === 1) { s.opt.low = false; apply(); ok = await Sound.fix(); await ask((ok ? '音を大きくして、もう一度鳴らしたよ。' : 'もう一度試したけれど、音を始められなかった。') + more, ['わかった']); }
      if (['sound', 'bgm', 'low', 'tiny'].some(function (k) { return !!old[k] !== !!s.opt[k]; }) && await ask('音の設定が変わったよ。<br>このままにする？', ['このまま', '前の設定にもどす']) === 1) { Object.assign(s.opt, old); apply(); }
      await save(); if (me === scene) setting();
    });
    on('#os', function () { osusumeSet(); }); on('#sr', repick); on('#san', san); on('#cm', async function () { if (await ask('音を小さく、絵の動きを止める。<br>敵は聞いてから出る。<br>よける時は、急がなくていい。<br>何回でも、よけていい。', ['変える', 'やめる'])) return; ['slow', 'wait', 'free', 'still', 'low', 'calm'].forEach(function (k) { s.opt[k] = true; }); apply(); save(); setting(); });
    on('#pd', function () { s.opt.pad = {}; apply(); save(); ask('次にボタンを押すと<br>もう一度聞きます。', ['わかった']).then(setting); });
    on('#jj', function () { jiji().show(jiji().last()); }); on('#kwa', function () { kwt().again(); }); on('#st', async function () { await intro(); tune(); }); on('#ad', async function () { if (!await grown()) return; ADOPEN = {};   // 設定の下に足すのでなく、画面をまるごと替える（下に足すと、押しても変わらないように見えた）
      try { $('#ab').innerHTML = adult(); backup(); courseOn(); } catch (e) { $('#ab').innerHTML = ''; console.error(e); return ask('開けませんでした。<div class="sub">' + esc(e.message) + '</div>', ['わかった']); }
      $('.in2').classList.add('adx'); $('.top .me').textContent = 'おうちの方へ'; $('.scr').scrollTop = 0; }); }
  function resetOn() { on('#rs', async function () { if (await ask('記録が全部消えます。<br>本当に消しますか？', ['やめる', '消して始める']) === 1) { try { await GameSave.clear(); await Kiroku.clear(GameSave.id()); } catch (e) { return ask('消せませんでした。<br>もう一度試してください。', ['わかった']); } s = C.newSave(Date.now()); Enkaku.limOff(s, GameSave.id()); fix(s); await dressUp(); warn(false); apply(); title(); } });
  }
  /*ADULT*/
  function juHtml() {
    var j = s.ju || {}, n = C.juNow(s, today()), M = C.juMai(s), md = function (d) { return d.slice(5).replace('-', '/'); };
    return '<p>「10から ひく」（10−8 など）を、絵にさわる・見る・ふたをする・数だけ、の順に、絵を減らしながら練習します。1日10問まで、5分くらいです。町の「知恵の先生」からいつでも入れます。指を使ってもよく、まちがえても減る物はありません。</p><div class="row" style="margin:8px 0"><span style="min-width:8em">さそい方</span>' + [['mai', '毎日1回'], ['miss', 'つまずいた日だけ'], ['off', 'さそわない']].map(function (x) { return '<button class="opt" data-jm="' + x[0] + '"' + (M === x[0] ? ' style="background:#ffd84d"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div><p class="sub">戦いに勝った後に、1日1回だけ声をかけます。お子さんは「あとで」で断れます。</p><p class="sub">毎日1回：身につくまで、毎日声をかけます。<br>つまずいた日だけ：くり下がりの引き算をまちがえた日に、声をかけます。<br>さそわない：声はかけません。先生からは入れます。</p><p class="sub">絵なしの5問が1人でできた日が2日になったら、毎日のさそいは終わりです。その後は、3日後と2週間後に3問だけ確かめます。</p><p class="sub">宿題の引き算の式を2回まちがえた時の助け（10この箱の絵）は、どれを選んでいても出ます。</p>'
      + '<p>いま：' + (n.kai >= 2 ? '「10から ひく」は、のぼりました' + (j.nx ? '（次の確かめ ' + md(j.nx) + '）' : '（確かめも終わり）') : '絵なしの5問が1人でできた日は ' + n.kai + '日（あと' + (2 - n.kai) + '日で のぼります）') + '</p>'
      + ((j.l || []).length ? '<table class="ad"><tr><th>日</th><th>内容</th><th>絵なしで1人で</th><th>助けあり</th><th>1問の時間</th></tr>' + j.l.slice(0, 8).map(function (x) { return '<tr><td>' + md(x[0]) + '</td><td>' + (x[1] === 'check' ? '後の日の3問' : 'いつもの分') + (x[4] ? '（合格）' : '') + '</td><td>' + x[2] + '問</td><td>' + x[3] + '問</td><td>' + x[5] + '秒</td></tr>'; }).join('') + '</table>' : '')
      + ((j.t || []).length ? '<b>宿題で止まった時の助け</b><table class="ad"><tr><th>日</th><th>式</th><th>1人でできた計算</th></tr>' + j.t.slice(0, 6).map(function (x) { return '<tr><td>' + md(x[0]) + '</td><td>' + x[1] + '−' + x[2] + '</td><td>' + x[3] + '／' + (x[1] % 10 ? 2 : 1) + (x[4] ? '' : '（とちゅうで やめた）') + '</td></tr>'; }).join('') + '</table>' : '') + '<p class="sub">先生の声：VOICEVOX:九州そら</p>';
  }
  function dojoHtml() {
    if (s.small) { var h5 = (s.dj || {}).h5 || {}, hs5 = h5.st || {}; return '<p>町の「知恵の先生」から入れます。箱の中のモンスターをさわって数え、同じ箱を増やし、ふたの中の数を当てます（10まで、字は出ません）。経験値とコインは、1人で1回目に当てた時だけ付きます（同じ問題は1日1回）。</p><p>できた箱：' + ([1, 2, 3, 4, 5].filter(function (n) { return hs5[n]; }).map(function (n) { return n + 'こ入り'; }).join('・') || 'まだ') + '</p>' + ((h5.l || []).length ? '<table class="ad"><tr><th>日</th><th>箱</th><th>1人で</th><th>助けあり</th></tr>' + h5.l.slice(0, 8).map(function (x) { return '<tr><td>' + x[0].slice(5).replace('-', '/') + '</td><td>' + x[1] + 'こ入り' + (x[4] ? '（できた）' : '') + '</td><td>' + x[2] + '問</td><td>' + x[3] + '問</td></tr>'; }).join('') + '</table>' : ''); }
    var j = s.dj || {}, st = j.st || {}, M = { all: '通し', check: '後の日の3問', time: 'タイム' };
    return '<p>町の「知恵の先生」から入れます。1つの段を、のぼり（読む）・くだり（絵を見て選ぶ）・ばらばら（絵なしで答える）の3つで通します。通した3日後と、その2週間後に3問だけ確かめます。経験値とコインは、絵なしで1人で答えられた計算にだけ付きます（同じ計算は1日1回）。</p><table class="ad"><tr><th>段</th><th>おぼえたしるし</th><th>次の確かめ</th><th>タイム</th></tr>' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { var t = (j.tm || {})[n], x = (j.nx || {})[n]; return '<tr><td>' + n + '</td><td>' + (st[n] ? '●'.repeat(st[n]) + '○'.repeat(3 - st[n]) : (j.at || {})[n] ? 'とちゅう' : 'まだ') + '</td><td>' + (x ? x.slice(5).replace('-', '/') : '') + '</td><td>' + (t ? Math.round(t.ms / 1000) + '秒' : '') + '</td></tr>'; }).join('') + '</table>'
      + ((j.l || []).length ? '<table class="ad"><tr><th>日</th><th>段</th><th>内容</th><th>1人で</th><th>助けあり</th></tr>' + j.l.slice(0, 8).map(function (x) { return '<tr><td>' + x[0].slice(5).replace('-', '/') + '</td><td>' + x[1] + '</td><td>' + M[x[2]] + (x[5] ? '（できた）' : '') + '</td><td>' + x[3] + '問</td><td>' + x[4] + '問</td></tr>'; }).join('') + '</table>' : '');
  }
  function jugyouHtml() {
    var l = [].concat.apply([], R.jugyou.list.map(function (k) { return ((C.jgOf(s, k) || {}).l || []).map(function (x) { return x.concat(k); }); })).sort(function (a, b) { return a[0] < b[0] ? 1 : -1; });
    return '<p>はじめの画面の「算数の じゅぎょう」から受けられます。授業は3本です（くり下がりのある引き算の 2けた−1けた・3けた−2けた と、くり上がりのある 3けた×1けた）。先生が1つずつたずねながら1問いっしょに解き、そのあと1人で3問解きます。まちがえても減る物はなく、見ただけではコインは出ません。</p><p>このほかに、同じ所で2回まちがえた時などに、地図で1日1回だけ短い授業にさそいます（' + [['h1', '百いくつ−2けた＝黒い たまご'], ['ka1', 'かけ算の文章題＝おかしの お店'], ['k22', '2けた×2けた＝アイドルの教室で3年生の設定だけ']].filter(function (x) { return C.hdOf(x[0]); }).map(function (x) { return x[1]; }).join('、') + '）。断っても減る物はありません。</p>' + (l.length ? '<table class="ad"><tr><th>日</th><th>内容</th><th>1回目で正解</th><th>数字だけの<br>問題</th></tr>' + l.slice(0, 7).map(function (x) { return '<tr><td>' + x[0].slice(5).replace('-', '/') + '</td><td>' + JGN[x[5]][2] + (x[1] === 'check' ? '（後の日の1問）' : '') + '</td><td>' + x[3] + '／' + x[2] + '問</td><td>' + (x[4] ? 'できた' : 'まだ') + '</td></tr>'; }).join('') + '</table>' : '<p>まだ受けていません。</p>') + '<p class="sub">先生の声：VOICEVOX:九州そら</p>';
  }
  function kakuHtml() {
    return '<div class="row" style="margin:8px 0"><span style="min-width:8em">計算メモに書いてから答える</span>' + [['', 'する'], ['1', 'しない']].map(function (x) { return '<button class="opt" data-kd="nokaku" data-v="' + x[0] + '"' + (!!s.opt.nokaku === !!x[0] ? ' style="background:#ffd84d"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div><p class="sub">「する」の間は、ゲームセンターなどで遊ぶ前の問題で、2けたどうし・3けたと1けた からの計算は、メモに何か書くまで答えを決められません。紙のノートで計算する日は「しない」にしてください。書いた計算が正しいかどうかは見ていません。</p><p class="sub">遊ぶ前の' + R.owari.mae + '問は、1回目で' + R.owari.pass + '問以上合うと始まります。足りない時は、まちがえた問題の考え方を見てから、やり直します。</p>';
  }
  function kimoHtml() {
    var bt = function (k, n) { return '<div class="row" style="margin:8px 0"><span style="min-width:8em">' + n + '</span>' + [['', 'する'], ['1', 'しない']].map(function (x) { return '<button class="opt" data-kd="' + k + '" data-v="' + x[0] + '"' + (!!s.opt[k] === !!x[0] ? ' style="background:#ffd84d"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>'; }, st = Shisei.state();
    return Ochi.html(s)
      + bt('nofuri', 'ふり回しに気づく') + '<p class="sub">「しない」にすると、「ひとやすみ」の画面は出ません。「する」の間は、楽しくてふった時にも出ます（気持ちが分かるわけではありません）。すぐに戻した時は、しばらく出しません。動きの値は残しません。' + (st === 'on' ? '' : '<br><b>今は、動きを読む許可がないので働いていません。</b>「姿勢と目の休憩」の所で許可できます。') + '</p>';
  }
  function bodyHtml() {                            // 「おうちの方へ」の見出し1つ分
    var z = s.karada && s.karada.t || {}, st = Shisei.state(), l = Object.keys(z).sort().slice(-7), m = function (v) { return Math.round((v || 0) / 60) + '分'; }, bt = function (k, n) { return '<div class="row" style="margin:8px 0"><span style="min-width:8em">' + n + '</span>' + [['', '出す'], ['1', '出さない']].map(function (x) { return '<button class="opt" data-kd="' + k + '" data-v="' + x[0] + '"' + (!!s.opt[k] === !!x[0] ? ' style="background:#ffd84d"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>'; };
    return bt('noshi', '持ち方の決まり') + '<p class="sub">iPadを机や床に平らに寝かせたまま（' + Neka.K.lie + '度より低い角度）が' + Neka.K.sec + '秒続くと、遊びが止まります。' + Neka.K.up + '度くらいまで起こすと、続きから始まります。左右に傾けたまま30秒ほど続いた時は、戦いや問題の区切りで「まっすぐにしよう」と知らせます（1日' + R.karada.max + '回まで）。傾きを読む許可が無い間は、許可するまで遊べません。分かるのはiPadの傾きだけで、首の角度や顔の近さは分かりません。カメラは使いません。</p>'
      + (st === 'on' ? '' : '<p>' + (st === 'ask' ? '今は、傾きを読む許可がありません。Safariを完全に閉じると、許可は切れます。</p><div class="row" style="margin:0 0 20px"><button id="kdp">許可する</button></div>' : st === 'no' ? '傾きを読む許可が「キャンセル」になっています。Safariを完全に閉じて開き直すと、もう一度選べます。</p>' : 'この端末では、傾きを読めません。</p>')) + bt('nome', '目の休憩') + '<p class="sub">' + R.karada.eye + '分続けて画面を見ると、' + R.karada.rest + '秒、遠くを見る休憩が入ります（文部科学省の目安）。飛ばすボタンはありません。画面を暗くして、離れた壁に貼った紙の絵を声で聞き、後で選んで答えます。目と画面は30cm以上はなします。</p><div class="row" style="margin:8px 0"><span style="min-width:8em">壁に貼った紙</span>' + [0, 1, 2, 3, 4].map(function (n) { return '<button class="opt" data-kk="' + n + '"' + (Shisei.kami() === n ? ' style="background:#ffd84d"' : '') + '>' + (n ? n + '番' : 'まだ無い') + '</button>'; }).join('') + '</div><p class="sub"><a href="tooku/" target="_blank" rel="noopener">紙を開いて印刷する</a>（A4で1枚。番号は紙の右下）。遊ぶ所から2〜3m離れた壁に貼ります。「まだ無い」の間は、部屋の中の物を3つさがす休憩になります。並びを覚えたら、番号のちがう紙に替えてください。</p>'
      + (l.length ? '<table class="ad"><tr><th>日</th><th>平ら</th><th>左右に<br>傾き</th><th>よい</th><th>目の<br>休憩</th></tr>' + l.map(function (d) { var t = z[d]; return '<tr><td>' + d.slice(5).replace('-', '/') + '</td><td>' + m(t.flat) + '</td><td>' + m(t.side) + '</td><td>' + m(t.ok) + '</td><td>' + (t.eye || 0) + '回</td></tr>'; }).join('') + '</table>' : '');
  }
  function study() {
    var q = s.quiz, k = Object.keys(q.days).filter(function (d) { return q.days[d].n; }).sort().slice(-7), pc = function (a, b) { return b ? Math.round(a / b * 100) + '%' : '−'; };
    if (!q.all) return '<p>算数の問題の記録は、まだありません。</p>';
    return '<b>算数の問題（' + esc(s.hero.name) + 'さん）</b><p>レベル' + s.hero.lv + '、いまの段：' + '「' + R.learn.steps[C.T.top(s.hero) - 1] + '」　これまで ' + q.all + '問、1回目で正解 ' + pc(q.ok, q.all - (q.os || 0)) + '、2秒未満で外した ' + pc(q.fast, q.all) + '</p><div class="adw"><table class="ad"><tr><th>日</th><th>問題</th><th>1回目<br>で正解</th><th>1分<br>あたり</th><th>問題の<br>時間</th><th>別の日に<br>また正解</th></tr>' + k.map(function (d) { var o = q.days[d], play = Math.max(o.play, o.sec); return '<tr><td>' + d.slice(5).replace('-', '/') + '</td><td>' + o.n + '</td><td>' + pc(o.ok, o.n - (o.osn || 0)) + '</td><td>' + (o.n / Math.max(play, 1) * 60).toFixed(1) + '問</td><td>' + pc(o.sec, play) + '</td><td>' + (o.re ? pc(o.reOk, o.re) + '（' + o.re + '問）' : '−') + '</td></tr>'; }).join('') + '</table></div><p class="sub">問題の時間＝遊んだ時間のうち、問題を考えていた割合<br>別の日にまた正解＝前に出た問題が別の日にまた出て、1回目で合った割合</p>' + steps();
  }
  function kaiwaHtml() {                           // 会話の場面。家で話すきっかけに
    var k = s.kaiwa; if (!k || !k.p) return '<b>町の子との会話</b><p>広場にいる「町の子」に話しかけると、「こんな時、何と言う？」を考える3分ほどの話が、1日1つ聞けます。</p>';
    return '<b>町の子との会話</b><p>最近のひとこと：「' + esc(k.p) + '」（' + k.d.slice(5).replace('-', '/') + '）</p><p class="sub">正解・不正解はなく、どれを選んだかも記録していません。画面の中の練習だけで、ふだんの生活でも使えるようになるという証拠は弱いので、家での会話につなげるのがおすすめです。例えば「今日はどんな話だった？」と聞いてみてください。使っているのを見かけたら、「そう言ってくれて助かった」と、その場で伝えてあげてください。</p>';
  }
  function paceHtml() {                            // オートと自分で歩いた時の比べ（最近7日）
    var p = C.pace(s, 7); if (!p[0].n) return '';
    return '<b>オートと、自分で歩いた時の比べ（最近7日）</b><table class="ad"><tr><th></th><th>戦いの<br>問題</th><th>10分<br>あたり</th><th>1回目<br>で正解</th></tr>' + p.map(function (x, i) { return '<tr><td>' + (i ? '自分で' : 'オート') + '</td><td>' + x.n + '問</td><td>' + (x.sec >= 60 ? (x.n / x.sec * 600).toFixed(1) + '問' : '−') + '</td><td>' + (x.n ? Math.round(x.ok / x.n * 100) + '%' : '−') + '</td></tr>'; }).join('') + '</table><p class="sub">オートで問題が増えても、1回目の正解が大きく下がっていたら、急いで答えています。その時は、自分で歩く方がおすすめです。「自分で」の時間には、家作りやお店の時間も入ります。</p>';
  }
  function steps() {                               // 段ごとの身につき方、ボスの扉、ボスの正答
    var h = s.hero, top = C.T.top(h), road = C.T.list(h), w0 = h.won + 1 + (h.adv || 0) - road.length, M = R.learn.master, mw = C.matsu(s, today()), d = C.door(s), sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
    return '<b>段ごとの身につき方</b><div class="adw"><table class="ad"><tr><th>段</th><th>最近10問で<br>1回目に正解</th><th>別の日の<br>正解</th><th>ボス</th></tr>' + road.map(function (k, i) { var n = R.learn.steps[k - 1], x = h.st[k], b = s.boss[R.boss.order[w0 + i]] || s.boss[R.boss.old[w0 + i]]; return '<tr><td style="white-space:normal">' + n + '</td><td>' + (!x || !x.last.length ? (x && x.old ? '前の記録で合格' : '−') : sum(x.last) + '／' + x.last.length) + '</td><td>' + (x ? x.other : 0) + '</td><td>' + (b ? b.ok + '／8' + (b.win ? ' 勝ち' : '') : h.won > w0 + i ? '勝ち' : '−') + '</td></tr>'; }).join('') + '</table></div><p class="sub">ボスの扉は、レベル' + d.cap + 'になり、この章で段が1つ以上身につくと開きます（最近10問で' + M.ok + '問以上を1回目で正解し、別の日にも' + M.otherDay + '問正解。はじめの10問で9問合えば、別の日は待ちません）。ボスは12問中8問を1回目で合うと倒せます。' + (d.end ? 'すべてのボスに勝ちました。' : d.open ? 'いまは開いています。' : d.why === 'tomorrow' ? 'いまは、別の日にあと' + (M.otherDay - (h.st[top] ? h.st[top].other : 0)) + '問の正解を待っています。' : d.why === 'more' ? 'いまは、この段の練習中です。' : d.wait ? 'いまは、追い越さない相手が レベル' + (d.cap + 1) + 'になるのを待っています（相手がいない時は、はじめの画面の「おうちの方へ」→「そのほか」で外せます）。' + (mw ? (s.hero.mat && s.hero.mat.a ? 'あと' : s.hero.limd === today() ? '相手のレベルが動かなければ、あと' : '今日は まだ、相手のレベルを確かめられていません。確かめられないままでも、あと') + mw + '日で扉が開きます。' : '') : 'いまは、レベルがあと少し足りません。') + '</p>';
  }
  function neHtml() {                              // 早く寝たという答えと、確かめるボタン（スマホの ../enkaku/ と同じ物）
    var l = (s.neL || []).slice(-7).reverse(), A = { a: '9時より前', b: '9時から10時', c: '10時より後', d: 'ねむれなかった・分からない' }, V = { y: '合っていた', n: 'ちがった', u: '分からない' }; if (!l.length) return '';
    return '<div class="adr"><b>ふとんに入った時こくの答え</b>' + l.map(function (x) { var t = new Date(x.d + 'T12:00:00'); t.setDate(t.getDate() - 1); return '<p>' + (t.getMonth() + 1) + '/' + t.getDate() + 'の夜：' + A[x.k] + (x.v ? '（' + V[x.v] + '）' : '') + '</p>' + (x.k === 'a' && !x.v ? '<div class="row">' + [['y', '合っている'], ['n', 'ちがう'], ['u', '分からない']].map(function (v) { return '<button class="opt" data-nj="' + x.d + v[0] + '">' + v[1] + '</button>'; }).join('') + '</div>' : ''); }).join('') + '<p class="sub">「合っている」でコイン＋' + R.neru.chk.ok + '、「ちがう」でコイン−' + -R.neru.chk.ng + '。小さい子の問題の記録では、減りません。少しのずれは「合っている」にしてください。次に遊び始めた時に、お子さんに伝わります。</p></div>';
  }
  function adult() {
    var n = {}, L = s.log, f = function (v) { return Math.floor(v / 60) + '分' + ('0' + Math.round(v % 60)).slice(-2) + '秒'; }, inAt = {};
    L.forEach(function (e) { if (e.k === 'in' && inAt[e.n] == null) inAt[e.n] = e.s; if (typeof e.n === 'number') { n[e.n] = n[e.n] || { lose: 0, again: 0 }; if (e.k === 'lose') n[e.n].lose++; if (e.k === 'in') n[e.n].again++; if (e.k === 'clear' && n[e.n].t == null && inAt[e.n] != null) n[e.n].t = e.s - inAt[e.n]; } });
    // いちばん上に「おすすめの設定」、よく使う3つ、あとは見出しを押すと開く。開いている見出しは ADOPEN に覚える
    var AMD = { step: 'はじめは選ぶ形とお手本つき。できてきたら、自分で書く・入力する形へ。', self: 'はじめから自分で入力。困ったら、自分で「ヒント」を押す。', pick: 'いつも選ぶ形。漢字の手がかりも出す。' }, RQD = { many: '戦いのたびに、毎回出る。', norm: '10回に1〜2回は、問題なしで進む。', few: '10回に2〜5回は、問題なしで進む。' };
    function ro(t, b, d) { return '<div class="adr"><b>' + t + '</b><div class="row">' + b + '</div><p class="sub">' + d + '</p></div>'; }
    function fold(k, t, h) { return '<details class="adf" data-f="' + k + '"' + (ADOPEN[k] ? ' open' : '') + '><summary>' + t + '</summary><div>' + h + '</div></details>'; }
    return '<div class="panel noruby adp">' + rimoBtn() + '<div class="adn">' + whose() + 'さんの設定</div><button class="go" id="os2">おすすめの設定を選ぶ<small>学年・年齢を選ぶだけ。あとは全部決まります</small></button>'
      + ro('助けの出し方', [['step', '少しずつ減らす'], ['self', 'はじめから自分で'], ['pick', 'いつも出す']].map(function (x) { return '<button class="opt" data-am="' + x[0] + '"' + (C.ansMode(s) === x[0] ? ' style="background:#ffd84d"' : '') + '>' + x[1] + '</button>'; }).join(''), AMD[C.ansMode(s)])
      + ro('問題の回数', [['many', '多め'], ['norm', 'ふつう'], ['few', '少なめ']].map(function (x) { return '<button class="opt" data-rq="' + x[0] + '"' + (C.restMode(s) === x[0] ? ' style="background:#ffd84d"' : '') + '>' + x[1] + '</button>'; }).join(''), RQD[C.restMode(s)])
      + ro('オートのボタン', [['1', '出さない'], ['', '出す']].map(function (x) { return '<button class="opt" data-kd="noauto" data-v="' + x[0] + '"' + (!!s.opt.noauto === !!x[0] ? ' style="background:#ffd84d"' : '') + '>' + x[1] + '</button>'; }).join(''), '「出す」にすると、主人公がひとりで進むボタンが、地図に出ます。')
      + ro('ほかの子の姿', [['', '出す'], ['1', '出さない']].map(function (x) { return '<button class="opt" data-kd="nohoka" data-v="' + x[0] + '"' + (!!s.opt.nohoka === !!x[0] ? ' style="background:#ffd84d"' : '') + '>' + x[1] + '</button>'; }).join(''), '家のほかの iPad で同じ時に遊んでいる子が、地図に見えます。進み具合・敵・宝箱は、1人ずつ別のままです。「出さない」にすると、この子の姿も、ほかの子に見えません。')
      + ro('今日の分が終わったら', [[0, 'ゲームも終わる'], [1, '続けて遊べる']].map(function (x) { return '<button class="opt" data-og="' + x[0] + '"' + (!!(s.ow && s.ow.go) === !!x[0] ? ' style="background:#ffd84d"' : '') + '>' + x[1] + '</button>'; }).join(''), '今日の分は、紙の宿題の問題数です。紙が無い日は' + R.owari.free + '問。まちがえた問題は、もう一度出ます。')
      + '<div class="adr"><b>夜の終わりの時刻</b><div class="row"><button id="yoru">時刻を見る・変える</button></div><p class="sub">時刻が来ると、続きを残して、夜の画面になります。「今夜だけ長くする」もここから。</p></div>'
      + ro('早く寝た次の日は、少し強い', [[0, 'する'], [1, 'しない']].map(function (x) { return '<button class="opt" data-ne="' + x[0] + '"' + (!!s.opt.noneru === !!x[0] ? ' style="background:#ffd84d"' : '') + '>' + x[1] + '</button>'; }).join(''), 'その日はじめて遊ぶ時に、ふとんに入った時こくを1回聞きます。21時より前なら、その日だけ攻撃が少し強くなります。おそい日も、何も減りません。') + neHtml()
      + '<a class="adl" href="../seicho/">成長を見る</a>'
      + fold('start', '算数・漢字などの、始める所', courseHtml()) + fold('pack', '宿題と「3問だけ」', packHtml() + sanHtml()) + fold('look', 'ふりかえりの紙（A4）と、弱点', '<div id="obo"></div><div id="a4"></div><div id="dsr"></div><div id="wk"></div>')
      + (window.Ochi ? fold('kimo', '強くふった時の記録', kimoHtml()) : '')
      + fold('jugyou', '短い授業', jugyouHtml())
      + (s.small ? fold('dojo', '道場「はこを かぞえる」', dojoHtml()) : fold('dojo', 'かけ算道場', dojoHtml()) + fold('ju', '10の どうじょう（引き算）', juHtml()))
      + fold('kaku', '遊ぶ前の問題', kakuHtml())
      + fold('body', '姿勢と目の休憩', bodyHtml())
      + fold('rec', 'くわしい記録', '<p>遊んだ時間の合計：' + f(s.playSec) + '　進んだマス：' + s.clear + '／' + A.nodes.length + '</p>' + paceHtml() + study() + kanaHtml() + kanjiHtml() + (s.plan.all ? '<b>設計図をまねる練習（空間を思い浮かべる力）</b><p>いまの段：' + s.plan.lv + '／' + R.plan.levels.length + '　これまで ' + s.plan.all + '回、ほとんどまちがえずにできた ' + Math.round(s.plan.ok / s.plan.all * 100) + '%</p>' : '') + '<table class="ad"><tr><th>マス</th><th>かかった時間</th><th>負け</th><th>入った回数</th></tr>' + A.nodes.map(function (x, i) { var o = n[i]; return '<tr><td>' + (i + 1) + ' ' + KIND[x.kind] + '</td><td>' + (o && o.t != null ? f(o.t) : '−') + '</td><td>' + (o ? o.lose : '−') + '</td><td>' + (o ? o.again : '−') + '</td></tr>'; }).join('') + '</table><p>時間がとても長いマスが、手の止まった所の目安です。記録はこの端末の中にあり、勉強アプリの記録とは別です。端末やブラウザの設定で、長く開かないと消えることがあります。</p>') + fold('talk', '町の子との会話', kaiwaHtml())
      + fold('data', '控え・記録を消す', '<p id="hk">控えの状態を確かめています…</p><p style="margin:0 0 28px"><a href="../hikae/" style="display:inline-flex;align-items:center;min-height:46px;padding:6px 18px;border:2px solid #8795a3;border-radius:10px;background:#fff;color:#1c2733;text-decoration:none">控えを見る・つなぐ</a></p><button id="rs">記録を消して最初から</button><p class="sub">音楽の一部はGeminiで作成</p><p class="sub">ひらがなと漢字の線のデータ：KanjiVG（© Ulrich Apel、<a href="https://kanjivg.tagaini.net/" target="_blank" rel="noopener">kanjivg.tagaini.net</a>、CC BY-SA 3.0。線の点を減らして使っています）</p>') + '</div>';
  }
  var ADOPEN = {};
  // どこから始めるか。算数と漢字を別々に決める。遊ぶ画面には学年を出さない
  function courseHtml() {
    var h = s.hero, g = h.grade || 0, k = C.kGrade(s), row = function (n, a) { return '<div class="row" style="margin:8px 0"><span style="min-width:5em">' + n + '</span>' + a + '</div>'; };
    var bt = function (w, now) { return C.GRADES.map(function (x) { return '<button class="opt" data-' + w + '="' + x + '"' + (x === now ? ' style="background:#ffd84d"' : '') + '>' + x + '年</button>'; }).join(''); }, sel = function (id, l, now) { return '<select id="' + id + '" aria-label="始める所">' + l.map(function (t, i) { return '<option value="' + i + '"' + (i === now ? ' selected' : '') + '>' + QuizKyouka.plain(t) + '</option>'; }).join('') + '</select>'; };
    var from = [['はじめから', 0], ['3分の1から', 1 / 3], ['3分の2から', 2 / 3]], N = C.kanjiCount(KAN, k), at = s.grade.from || 0;
    return row('算数', bt('mg', g)) + (g ? row('', sel('mf', R.learn.grades[g].map(function (n) { return R.learn.steps[n - 1] + 'から'; }), (h.from || 1) - 1)) : '') + '<div class="row" style="margin:8px 0"><button id="ck">算数の始める所を問題で調べる</button></div>' + row('漢字', bt('kg', k)) + row('', sel('kf', from.map(function (x) { return x[0]; }), Math.round(at / N * 3)))
      + row('はじめての漢字', [['1', 'なぞり書きから'], ['0', 'お手本をまねる']].map(function (x) { return '<button class="opt" data-nz="' + x[0] + '"' + (C.nazo(s) === !!+x[0] ? ' style="background:#ffd84d"' : '') + '>' + x[1] + '</button>'; }).join(''))
      + row('ひらがな', '<button class="opt" data-kn="1"' + (C.kanaOn(s) ? ' style="background:#ffd84d"' : '') + '>出す</button><button class="opt" data-kn="0"' + (C.kanaOn(s) ? '' : ' style="background:#ffd84d"') + '>出さない</button>')
      + row('漢字の言葉（2〜3文字）', ['出さない', '時々まぜる', '多め'].map(function (x, i) { return '<button class="opt" data-wd="' + i + '"' + (C.wordMode(s) === i ? ' style="background:#ffd84d"' : '') + '>' + x + '</button>'; }).join(''))
      + Object.keys(C.SUBS).map(function (b) { var v = s.sub[b], l = C.subIds(b); return row(C.SUBS[b], sel('s_' + b, ['出さない'].concat(l.map(function (i) { return QuizKyouka.grade[i] + '年 ' + QuizKyouka.name[i] + ' から'; })), v.on ? v.at + 1 : 0)); }).join('')
      + '<p class="sub">国語・理科・社会・英語は、ダンジョンの扉を開ける問題で、算数と順番に出ます。10問中8問を1回目で合うと、次の段へ進みます。</p>' + subHtml()
      + '<p class="sub">上の学年を選べば予習、下の学年を選べば復習になります。変えても、レベル・仲間・これまでの記録はそのままです。遊ぶ画面に学年は出ません。</p>';
  }
  function sanHtml() {                            // 「3問だけ」の結果。算数の、どこから始めるかの目安
    if (s.small) return ''; var r = s.san && s.san.r || {}, G1 = R.learn.grades[1], n = San.sets.filter(function (x) { return r[x.id]; }).length, f = San.from(s, G1), on1 = San.on(s), bt = function (v, t) { return '<button class="opt" data-sn="' + v + '"' + (on1 === !!v ? ' style="background:#ffd84d"' : '') + '>' + t + '</button>'; };
    return '<b>3問だけ（算数を、易しい所から少しずつ）</b><div class="row" style="margin:8px 0">' + bt(1, '出す') + bt(0, '出さない') + '</div><p class="sub">「設定」の「3問だけ やる」を押すと、すぐ最初の1問が出て、3問で終わります。易しい単元から順に、1年の分が' + San.sets.length + '回分です。計算が3問ともできるようになると、2年の算数へ少しずつ進みます。算数の学年が1年か2年のときは、はじめから出ます。</p>'
      + (n ? '<table class="ad"><tr><th>単元</th><th style="white-space:nowrap">1回目に正解</th><th>日</th></tr>' + San.sets.concat(San.more.filter(function (x) { return r[x.id]; })).map(function (x) { var z = r[x.id]; return '<tr><td style="white-space:normal">' + x.unit + '</td><td>' + (z ? z.ok + '／' + San.N : 'まだ') + '</td><td style="white-space:nowrap">' + (z ? z.d.slice(5).replace('-', '/') : '') + '</td></tr>'; }).join('') + '</table>'
        + (f ? '<p>ここまでの結果では、計算は<b>「' + R.learn.steps[G1[f - 1] - 1] + '」</b>から始めるのがおすすめです。</p><div class="row" style="margin:8px 0">' + (s.hero.grade === 1 && (s.hero.from || 1) === f ? '<span>今、ここから始める設定です。</span>' : '<button id="snfm">算数をここから始める</button>') + '</div>' : f === 0 ? '<p>ここまでの計算の単元は、3問とも1回目に正解しています。</p>' : '')
        + '<p class="sub">3問だけの結果なので、目安です。4つから選ぶ形では、分からなくても4回に1回は当たります。3問そろわなかった単元は、別の日に、数字を変えてもう一度出ます。</p>' : '<p class="sub">まだ始めていません。解いた分だけ、ここに結果が出ます。</p>');
  }
  function subHtml() {                            // 教科ごとの、段の正解の割合
    var S = s.subSt || {}, l = []; Object.keys(C.SUBS).forEach(function (b) { C.subIds(b).forEach(function (i) { if (S[i]) l.push('<tr><td>' + C.SUBS[b] + '</td><td style="white-space:normal">' + QuizKyouka.grade[i] + '年 ' + QuizKyouka.name[i] + '</td><td>' + S[i].ok + '／' + S[i].n + '</td></tr>'); }); });
    return l.length ? '<table class="ad"><tr><th>教科</th><th>段</th><th>1回目に正解</th></tr>' + l.join('') + '</table>' : '';
  }
  function packHtml() {                           // 写真から作った問題：学校の学年と、まとまりごとの結果
    var g = s.pack ? s.pack.g : 0, l = C.packOf(s).slice(0, 10), txt = function (t) { return esc(QuizKyouka.plain(t)); };
    return '<b>宿題の問題（写真から作った問題）</b><div class="row" style="margin:8px 0"><span style="min-width:5em">学校の学年</span><select id="pg" aria-label="学校の学年">' + ['出さない', 1, 2, 3, 4, 5, 6].map(function (x, i) { return '<option value="' + i + '"' + (i === g ? ' selected' : '') + '>' + (i ? x + '年' : x) + '</option>'; }).join('') + '</select></div>'
      + (l.length ? '<table class="ad"><tr><th>日</th><th>問題</th><th style="white-space:nowrap">解いた</th><th style="white-space:nowrap">できた</th></tr>' + l.map(function (p) { var c = C.packCount(s, p); return '<tr><td style="white-space:nowrap">' + p.d.slice(5).replace('-', '/') + '</td><td style="white-space:normal">' + txt(p.t) + (c.miss.length ? '<div class="sub">まちがえた：' + c.miss.slice(0, 5).map(function (i) { return txt(p.q[i][0]); }).join('／') + '</div>' : '') + '</td><td style="white-space:nowrap">' + c.did + '／' + c.n + '</td><td>' + c.ok + '／' + c.n + '</td></tr>'; }).join('') + '</table>' : g ? '<p>この学年の問題は、まだ届いていません。</p>' : '')
      + '<p class="sub">写真やPDFの宿題・問題集から作った問題です。はじめの画面の「宿題を食べさせる」で足せます。はじめの画面の「あそぶ」を押した時と、ダンジョンの扉に出ます。1回目で合った問題は別の日にもう一度出て、また合えば終わりです。まちがえた問題は、別の日に、1回目で合うまで出ます。</p>'
      + '<p class="sub">今日の分は、撮った紙の問題数です。前の日にまちがえた問題も、' + R.owari.back + '問まで足します。新しい宿題が届くと、終わった後でもまた遊べます。</p>';
  }
  function courseOn() {
    $('#pg').addEventListener('change', function (e) { s.pack = s.pack || { g: 0, st: {} }; s.pack.g = +e.target.value; nameFit(); re(); });
    Object.keys(C.SUBS).forEach(function (b) { $('#s_' + b).addEventListener('change', function (e) { var n = +e.target.value; C.setSub(s, b, n ? n - 1 : s.sub[b].at, n > 0); re(); }); });
    on('[data-og]', function (b) { (s.ow = s.ow || {}).go = +b.dataset.og; re(); }); on('[data-sn]', function (b) { (s.san = s.san || {}).on = +b.dataset.sn; re(); }); on('#snfm', function () { C.setMath(s, 1, San.from(s, R.learn.grades[1])); re(); });
    $$('.adf').forEach(function (d) { d.addEventListener('toggle', function () { ADOPEN[d.dataset.f] = d.open; }); }); on('#os2', function () { osusumeSet(true); });
    on('[data-kk]', function (b) { Shisei.kami(+b.dataset.kk); re(); }); on('[data-kd]', function (b) { s.opt[b.dataset.kd] = !!b.dataset.v; re(); }); on('[data-jm]', function (b) { C.juOf(s).mai = b.dataset.jm; re(); }); on('#kdp', function () { Shisei.request().then(function () { if ($('#kdp')) re(); }); });
    var re = function () { save(); var y = $('.scr').scrollTop; $('#ab').innerHTML = adult(); backup(); courseOn(); $('.scr').scrollTop = y; };
    on('.adp .oyr', openRimo); on('#yoru', function () { Yoru.adult(); }); on('[data-ne]', function (b) { s.opt.noneru = b.dataset.ne === '1'; C.neNow(s, today()); save(); re(); }); on('[data-nj]', async function (b) { if (!await grown()) return; C.neJudge(s, b.dataset.nj.slice(0, 10), b.dataset.nj.slice(10)); save(); re(); });
    on('[data-mg]', function (b) { C.setMath(s, +b.dataset.mg, 1); re(); }); on('[data-kg]', function (b) { C.setKanji(s, +b.dataset.kg, 0); re(); }); on('[data-kn]', function (b) { C.setKana(s, +b.dataset.kn); re(); }); on('[data-rq]', function (b) { s.restQ = { m: b.dataset.rq }; re(); }); on('[data-am]', function (b) { C.setAns(s, b.dataset.am); re(); }); on('[data-nz]', function (b) { C.setNazo(s, +b.dataset.nz); re(); }); on('[data-wd]', function (b) { C.setWord(s, +b.dataset.wd); re(); }); on('#ck', check); resetOn();
    var a = $('#mf'), b = $('#kf'); if (a) a.addEventListener('change', function () { C.setMath(s, s.hero.grade, +a.value + 1); re(); }); b.addEventListener('change', function () { var g = C.kGrade(s); C.setKanji(s, g, Math.round(C.kanjiCount(KAN, g) * b.value / 3)); re(); }); paper(); weakHtml($('#wk')); jiPics();
  }
  // その日の問題を A4 にまとめる（a4.js）。段の名前に学年が入っている物は、子どもも読む紙なので外す
  function paper() {
    Dasu.adult($('#dsr'), { s: s, kid: GameSave.id() });
    A4.mount($('#a4'), { kid: GameSave.id(), name: s.hero.name, ruby: s.opt.ruby, Quiz: Quiz, ink: function (k) { var x = KAN[k] || KW.ch[k]; return x && x.s; },
      unit: unitName, oboe: oboe }); Oboe.mount($('#obo'), { name: s.hero.name, ruby: s.opt.ruby, get: oboe, day: today() });
  }
  // 弱点の分析（おとな向け）。90日分の1問ごとの記録から
  // 形がくずれやすい字：どこがくずれるかと、はじめのころ→今 の実際の字（1問ごとの記録から）
  var JF = { small: '字が小さい', less: '線が足りない、またはつながる', more: '線が多い', short: '線が短い', long: '線が長い', pos: '線の場所がずれる', tilt: '線の傾き', form: '曲がり方', order: '書き順' }, JR = { a: '◎', b: '○', c: '△', d: '・' };
  function jiHtml() {
    var l = C.jiWeak(s, KAN).slice(0, 8), g = C.jiGood(s, KAN); if (!l.length && !g.length) return '';
    var row = function (k, t) { return '<tr><td class="kw" style="font-size:24px">' + k + '</td><td data-jk="' + k + '" style="white-space:nowrap"></td><td style="white-space:normal">' + t + '<div class="sub">' + ((s.hero.kan[k] || {}).h || '').split('').map(function (q) { return JR[q]; }).join(' ') + '</div></td></tr>'; };
    return '<b>形がくずれやすい字</b><table class="ad"><tr><th>字</th><th>はじめ → 今</th><th>様子</th></tr>' + l.map(function (w) { return row(w.k, (JF[w.f] || '全体の形') + (w.z >= 2 ? '（多めに出しています）' : '')); }).join('') + g.slice(-4).map(function (k) { return row(k, '<b>書けるようになってきた</b>'); }).join('') + '</table><p class="sub">◎きれい ○書けた △くずれた ・もう少し（右が新しい）。どれも、教える前の1回目の結果です。</p>';
  }
  function jiPics() {
    if (!document.querySelector('[data-jk]')) return; var d = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10), draw = function (e) { return '<svg viewBox="0 0 109 109" width="56" height="56" style="background:#fff;border:1px solid #b9ab90;border-radius:6px;vertical-align:middle">' + e.map(function (l) { return '<polyline points="' + Kanji.unpack(l).map(function (p) { return p.join(','); }).join(' ') + '" fill="none" stroke="#2b2340" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'; }).join('') + '</svg>'; };
    Kiroku.since(GameSave.id(), d).then(function (D) { var I = {}; Object.keys(D).sort().forEach(function (k) { D[k].sort(function (a, b) { return a.t - b.t; }).forEach(function (e) { if (e.b === 'kj' && e.ink) (I[e.k] = I[e.k] || []).push(e.ink); }); }); document.querySelectorAll('[data-jk]').forEach(function (td) { var l = I[td.dataset.jk]; td.innerHTML = !l ? '−' : draw(l[0]) + (l.length > 1 ? ' → ' + draw(l[l.length - 1]) : ''); }); }).catch(function (e) { console.error(e); });
  }
  // 親が「合っていた」にした問題を、くわしい記録と紙の印に当てる（oshi.js の naoDue・naoDone）。1つずつ。記録に書けてから覚えるので、途中で閉じても次に続きから当たる
  var naoB = false;
  async function naoshita(m) {
    var v = s, id = GameSave.id(), l = OS.naoDue(s, m), c = 0; if (naoB || HOLD || !l.length) return; naoB = true;
    try { for (var d of l) { var e = await Kiroku.nao(id, d.t, d.on); if (s !== v || GameSave.id() !== id) return; OS.naoDone(s, m, d, e); c++; } } catch (x) { console.error(x); } finally { naoB = false; if (c && s === v) keepAll(); }
  }
  function weakHtml(box) {
    if (!box) return; var pc = function (v) { return v == null ? '−' : Math.round(v * 100) + '%'; }, md = function (d) { return +d.slice(5, 7) + '/' + +d.slice(8); };
    weakData(true).then(function (r) {
      if (!box.isConnected) return; if (!r.n) return box.innerHTML = '<b>弱点の分析</b><p class="sub">問題を解くと、にがてな所と、何度もまちがえる問題がここに出ます。</p>';
      var U = r.units.filter(function (u) { return !u.few; }), few = r.units.length - U.length, A = r.again.slice(0, 12), H = r.habits;
      box.innerHTML = '<b>弱点の分析（最近90日）</b>' + (U.length && U[0].now < 0.8 ? '<p>いま一番つまずいているのは<b>「' + QuizKyouka.plain(U[0].name) + '」</b>です。下の「学習の始める所」や特訓で、ここを少し多めに。</p>' : '') + '<p>問題を解いた' + r.days + '日で ' + r.n + '問。1回目に自分で正解 ' + pc(r.ok / r.n) + '、ヒントや解き直しで正解 ' + pc(r.d / r.n) + '、とちゅうまで ' + pc(r.x / r.n) + '</p>'
        + (U.length ? '<div class="adw"><table class="ad wkt"><tr><th>にがてな順</th><th>最近10問で<br>1回目に正解</th><th>その前の<br>10問</th><th class="wks">答えるまで</th><th>問題数</th></tr>' + U.slice(0, 12).map(function (u) { return '<tr><td style="white-space:normal">' + QuizKyouka.plain(u.name) + '</td><td><span class="wkb"><i style="width:' + Math.round(u.now * 100) + '%"></i></span>' + pc(u.now) + '</td><td>' + pc(u.was) + (u.up == null ? '' : u.up >= 3 ? ' ↑' : u.up <= -3 ? ' ↓' : '') + '</td><td class="wks">' + (u.s ? Math.round(u.s) + '秒' : '−') + '</td><td>' + u.n + (u.easy ? '<br><small>やさしくした ' + u.easy + '回</small>' : '') + '</td></tr>'; }).join('') + '</table></div>' : '')
        + (few ? '<p class="sub">まだ5問たまっていない段（' + few + 'つ）は、たまたまの影響が大きいので出していません。</p>' : '')
        + (A.length ? '<p style="margin-bottom:4px"><b>2回以上まちがえて、最後も1回目では正解できなかった問題</b></p><ul class="wkl">' + A.map(function (a) { var p = Object.keys(a.pick).sort(function (x, y) { return a.pick[y] - a.pick[x]; })[0]; return '<li>' + esc(QuizKyouka.plain(a.q)) + '　答え ' + esc(QuizKyouka.plain(a.a)) + '<small>' + a.n + '回出て ' + a.miss + '回まちがい' + (p != null ? '・えらんだ答え「' + esc(QuizKyouka.plain(p)) + '」' : '') + '・' + md(a.day) + '</small></li>'; }).join('') + '</ul>' : '<p class="sub">2回以上まちがえたまま残っている問題はありません。</p>')
        + (H.length ? '<p style="margin-bottom:4px"><b>まちがえ方のくせ（目安）</b></p><ul class="wkl">' + H.map(function (h) { return '<li>' + h.name + '<small>選べた ' + h.n + '回のうち ' + h.pick + '回。' + h.tip + '</small></li>'; }).join('') + '</ul>' : '')
        + '<p class="sub">10問の割合は、1〜2問のちがいで10〜20%動きます。↑↓は<span style="white-space:nowrap">3問以上</span>変わった時だけ付けています。選ぶ形では、分からずに選んで当たることもあります。自分で入力する形に変わると、割合はいったん下がりやすくなります。</p>'
        + ((r.taught || []).length ? '<p style="margin-bottom:4px"><b>おうちの人と一緒に解いた問題</b><br><span class="sub">最近90日。一人でできた数には入れていません。</span></p><ul class="wkl">' + r.taught.slice(0, 6).map(function (t) { return '<li>' + esc(QuizKyouka.plain(t.name).replace(/ /g, '')) + ' <span style="display:inline-block">' + t.n + '問</span></li>'; }).join('') + '</ul>' : '');
    }).catch(function (e) { console.error(e); if (box.isConnected) box.innerHTML = '<b>弱点の分析</b><p class="sub">記録を読めませんでした。</p>'; });
  }
  // 問題で調べる：1段3問ずつ。3問とも合えば上へ、そうでなければ下へ。経験値や記録には入れない
  async function check() {
    var i = await ask('どの学年から調べる？', C.GRADES.map(function (g) { return g + '年生'; }).concat('やめる'), 'list'); if (i >= C.GRADES.length) return;
    var V = C.T.checkStart(C.GRADES[i]), n = 0, me = show('<div class="top"><div class="me" style="font-size:22px">始める所を調べる</div>' + BK + '</div><div class="dojo" style="background-image:url(' + scenery() + ')"><img src="' + ART.people.sensei.idle + '" alt=""><div class="plate dj"></div></div><div class="cmd"></div>'), cmd = $('.cmd'); on('#bk', setting);
    while (!V.done) { var right = 0; for (var q = 0; q < 3; q++) { $('.dj').textContent = ++n + '問目'; var r = await quizBox(cmd, { step: V.step, test: true, head: '問題', done: function () { return { exp: 0, say: '次へ', ms: 350 }; } }); if (me !== scene) return; if (r.right) right++; } C.T.checkNext(V, right); }
    var j = await ask('調べ終わりました。<div class="sub">おすすめは ' + V.grade + '年生の<br>「' + R.learn.steps[R.learn.grades[V.grade][V.from - 1] - 1] + '」からです。</div>', ['ここから始める', '今のまま']); if (me !== scene) return; if (!j) { C.setMath(s, V.grade, V.from); await save(); } setting();
  }
  function kanaHtml() {
    var c = C.kanaStat(s); if (!c.n) return '';
    return '<b>ひらがな</b><p>書いた字 ' + c.n + '／' + c.all + '字、うち別の日にも書けた字 ' + c.good + '字</p><p>' + (c.t ? 'お手本を見ないで書けた割合：' + Math.round(c.o / c.t * 100) + '%（' + c.o + '／' + c.t + '字）<br>' : '') + (c.ot ? '書き順が合っていた割合：' + Math.round(c.oo / c.ot * 100) + '%（' + c.oo + '／' + c.ot + '字）' : '') + '</p>' + (c.weak.length ? '<p>書き順をまちがえた字：<span class="kw">' + c.weak.slice(0, 20).join(' ') + '</span></p>' : '') + '<p class="sub">絵を見て、2〜4文字の単語を書いて受けます。' + c.all + '字が全部、別の日にも書けるようになると、復習だけになります。</p>';
  }
  function kanjiHtml() {
    var c = C.kanjiStat(s, KAN); if (!c.n) return '<p>漢字の記録は、まだありません。</p>';
    return '<b>漢字</b><p>書いた漢字 ' + c.n + '字、うち何日かあけても書けた字 ' + c.good + '字</p>' + (c.t + c.ct ? '<p>穴埋めで、お手本を見ないで書けた割合：' + (c.t ? Math.round(c.o / c.t * 100) + '%（' + c.o + '／' + c.t + '回）' : 'まだ') + (c.ct ? '、はじめの数画を手がかりに出した時は ' + Math.round(c.co / c.ct * 100) + '%（' + c.co + '／' + c.ct + '回）' : '') + '</p>' : '') + (c.ot ? '<p>書き順が合っていた割合：' + Math.round(c.oo / c.ot * 100) + '%（' + c.oo + '／' + c.ot + '回）' + (c.jun.length ? '<br>書き順をくり返しちがえた字：<span class="kw">' + c.jun.slice(0, 20).join(' ') + '</span>' : '') + '</p>' : '') + (c.weak.length ? '<p>もう一度練習する字：<span class="kw">' + c.weak.slice(0, 20).join(' ') + '</span></p>' : '') + jiHtml() + '<p class="sub">はじめての字は動く書き順をまねて書き、次からは文の□を読みだけで思い出して書きます。1文字で書けるようになった字は、2〜3文字の言葉で出ます。読めない字になったときは、直す所を1つだけ伝えて、うすい線をなぞってもう1回書きます。形がくずれやすい字は、多めに出ます。攻撃を受ける番に、1日' + R.fuku.day + '回まで出ます。お手本もヒントも見ずに書けたら、3日後、2週間後にまた出て、3回できたらマスターです（2か月後に1回だけ確かめます）。まちがえた時は1回分もどって、次の日に出ます。10秒書き出せない時は1画目、20秒で全部の線をうすく見せます。見せた字は受けるダメージが増え、マスターの回数には入りません。75〜90%書けるくらいが、ちょうどよい難しさの目安です。<br>書き順がちがっても、読める字なら合格です。合格の後に、ちがう所を1つだけ動く線で見せます。くり返しちがう字は、次の日や「字の練習」に出ます。続けて書いた字や、人によって順番が分かれる字では、何も言いません。<br>字の見分けは機械の目安です。まちがいの判定は甘めにしてあり、きれいさはゲームのダメージだけに使います。</p>';
  }
  function backup() {                            // 端末の控え（../hikae/）の状態を出す
    var H = window.Hikae, put = function (t) { var e = $('#hk'); if (e) e.textContent = t; };
    if (!H) return put('控えの部品を読めませんでした。');
    var day = function (t) { var d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); };
    H.status().then(function (a) { put('自動の控え：' + (!a.link ? 'まだつながっていません。端末がこわれると記録は戻せません。' : a.at ? '最後は ' + day(a.at) + ' です。' : a.err ? 'まだ1回も送れていません。' : 'つながっています。まもなく1回目を送ります。') + (a.link && a.err ? '前回（' + day(a.err.at) + '）は送れませんでした：' + a.err.t + '。' : '')); }).catch(function () { put('控えの状態を読めませんでした。'); });
  }
  /*END*/
  // 記録の形を変える前に、写しを1つ残す。残せないうちは、形を変えずに やり直してもらう
  async function copyOld(s) {
    while (s.friend && (s.ver || 0) < C.VER) { try { return await GameSave.keep(s); } catch (e) { console.error(e); await ask('前の記録の写しを作れませんでした。<br>記録は消えていません。<div class="sub">端末の空きを確かめて、<br>もう一度試してください。</div>', ['もう一度']); } }
  }
  function fix(s) {                              // 歩くマップができる前の記録にも、足りない欄を足す（消さない）
    if (window.Enkaku && Enkaku.lims && s.hero) Enkaku.lims(s, GameSave.id());   // 追い越さない数字を、端末の置き場所から写す
    if (OS) OS.sync(s);   // 端末に届いている「教えた」の設定（fukugen.js）。記録を開いた時に写す
    if (s.opt && s.seen && !s.seen.noau) { s.seen.noau = 1; s.opt.noauto = true; }   // オートのボタンは、だれにも初めから出さない（本人 12-28「一旦非表示で」）。前から遊んでいる記録も1回だけ「出さない」にする。大人が「おうちの方へ」か親のリモコンで出せる
    if (!s.km) s.km = { d: s.at && today(s.at) === today() ? today() : '' };   // この決まりが入った日に もう遊んでいた子は、次の日から
    if (s.opt) { s.opt.len = 0; delete s.more; }   // 時間では区切らない
    if (!s.run || s.run.foes) s.run = s.run ? { [s.run.n]: { i: s.run.i, foes: s.run.foes } } : {}; if (!s.dig || s.dig.w) s.dig = s.dig ? { [s.dig.n]: { w: s.dig.w, hp: s.dig.hp, got: s.dig.got } } : {};   // いちばん古い試作の形
    C.chuFix(s); s.open = s.open || {}; s.warp = s.warp || {}; s.hurt = s.hurt || {}; s.met = s.met || {}; s.opt.mode = R.mode[s.opt.mode] ? s.opt.mode : s.opt.hard ? 'hard' : 'normal'; delete s.opt.hard; s.coin = s.coin || 0; s.pot = s.pot || 0; s.quiz = s.quiz && s.quiz.days ? s.quiz : C.newQuiz(); C.upgrade(s); C.gotInit(s); if (!s.sub) C.initSub(s, s.hero.grade || 1); C.settle(s); s.plan = s.plan && s.plan.days ? s.plan : C.newPlan(); var lb = s.live && s.live.k === 'build' && s.live.cells ? s.live : null, lp = lb && lb.plan; if (lb && !(s.half || {})[lb.id || 'job'] && !(s.homes || {})[lb.id] && lb.cells.length > (lp ? lp.fix.length : 0) && (lb.id || lp)) (s.half = s.half || {})[lb.id || 'job'] = { plan: lp || null, cells: lb.cells.slice(), d: today(s.at || Date.now()) };   // 途中の家を残す決まりの前の版で、建てかけだった分も残す
    s.opt.bgm = s.opt.bgm !== false; s.opt.ruby = s.opt.ruby !== false; C.advFix(s); s.hero.kind = s.hero.kind || 'boy'; [['wear', Dress.OUTFITS, Dress.FIRST.o], ['hair', Dress.HAIRS, Dress.FIRST.h]].forEach(function (x) { if (!x[1].some(function (y) { return y.id === s.hero[x[0]]; })) s.hero[x[0]] = x[2]; }); Object.keys(s.run).forEach(function (n) { if (n < s.clear) delete s.run[n]; });
    if (!s.pos) { var e = FM.F.ev.filter(function (x) { return x.node === s.clear - 1; }).pop(), sol = FM.solids({ done: function (x) { return x.node < s.clear; } }), l = e ? [[0, 0], [0, 1], [-1, 0], [1, 0], [0, -1]].map(function (d) { return [e.at[0] + d[0], e.at[1] + d[1]]; }).filter(function (p) { return FM.free(p[0], p[1], sol); }) : []; s.pos = l[0] || FM.F.start.slice(); }
  }
  function apply() { Pad.map = s.opt.pad = s.opt.pad || {}; Pad.onMap = function () { save(); }; Sound.on = s.opt.sound; if (!s.opt.low) delete s.opt.tiny; Sound.low = Bgm.small = !!s.opt.low; Sound.setTiny(s.opt.tiny); Sound.mute = !!(s.rmv || s.rmk) && !s.opt.bgm && !s.opt.sound; GameSave.vol(!s.opt.bgm && !s.opt.sound ? 'off' : s.opt.tiny ? 'tiny' : s.opt.low ? 'low' : 'norm');   /* ピアノのページ（piano/oto.js）が読む */
    Bgm.level(); Bgm.on = s.opt.bgm; Sound.session(); Bgm.refresh(); T.still = s.opt.still; Ruby.on = s.opt.ruby; Yomi.auto = !!s.opt.yomi; }

  // ---- 開いたままの画面を、新しい版に替える（見に行く・開き直すのは koushin.js）---- 替えるのは、はじめの画面・終わりの画面・地図で止まっている時・小さい子の入口だけ
  var inEv = null, TOLD = {}, finger = 0, touched = 0; ['pointerdown', 'pointerup', 'pointercancel'].forEach(function (k) { window.addEventListener(k, function () { finger = k === 'pointerdown' ? 1 : 0; touched = Date.now(); }, true); });
  // 遊びの途中の区切り。新しい版があれば、ここで替わって、続き（s.live か s.cave）から始まる
  function gate(c) { return s.friend ? Fresh.gate({ c: c || 'l', k: GameSave.id() }) : Promise.resolve(false); }   // c＝もどる所（l＝s.live の続き、f＝地図）
  function lobby() { return document.querySelector('.mi .mi-hub') || !document.querySelector('.rc [data-re]') && document.querySelector('.rc .rc-pn [data-help]'); }   // ゲームセンターの一覧・レースを選ぶ画面（data-re があるのは、レース中の一時停止）
  function spot() { return lobby() ? 'm' : $('.ttl') ? 't' : $('.fine:not(.ng)') ? 'e' : $('.che') ? 's' : walk && $('#fd') ? 'f' : ''; }
  function restful(hurry) { if (Yoru.on()) return spot() === 't';   // 夜の画面の間は、下がはじめの画面なら替えてよい
                                                 // hurry＝長く待っている時。指が離れて止まった所なら、すぐ替える
    var k = spot(); if (!k || A4.busy() || finger || T.paused || document.querySelector(k === 'm' ? '.ov,.talk,.iris' : '.ov,.talk,.iris,.mi,.rc') || document.getElementById('warn') || (!hurry && !AU && Date.now() - touched < 1500)) return false; if (k !== 'f') return true; if (inEv && inEv()) return false; return AU ? 2 : walk.idle();   // 2＝続けて見なくてよい（オートは、すぐ次の敵に会う）
  }
  // ---- 親の画面（../enkaku/）から送られた変更（受け取るのは enkaku.js）---- 入れるのは、新しい版に替えるのと同じ、区切りのよい所だけ
  function remote() {
    Enkaku.start({ osi: function () { if (s && !HOLD && OS.sync(s)) keepAll(); }, rest: function () { return spot() === 't' && !document.querySelector('.ov,.talk,.iris'); }, C: C, Small: Chiisai, snd: Sound.info, save: function () { return s; }, id: function () { return GameSave.id(); }, all: function () { return GameSave.all(); }, put: save, putOf: GameSave.putOf, ready: function (hurry, c) { return !!(s && s.friend) && (Enkaku.once(c) && !!AU || !$('.nmt') && spot() !== 'm' && !(spot() === 't' && s.live) && !!restful(hurry)); },   // オートを止めるだけの時は、戦いの途中でも待たない
      shown: function (c) {                        // 今の画面を、変わった記録で描き直す
        if (Enkaku.once(c)) { if (!AU) return; var b = $('#am') || $('#ax'); if (b) b.click(); AU = null; if (spot() === 'f') toast('自分で歩けるよ！'); return; }   // 「自分でやる」を押したのと同じ
        if (c.ne) { if (spot() === 't') title(); if (!/u$/.test(c.ne)) { if (spot() === 'f') hud(); neTell(); } return; } if (c.undo && Enkaku.has(s, c.undo) && Enkaku.has(s, c.undo).c.ne) { if (spot() === 't') title(); if (spot() === 'f') hud(); toast('コインが もとに もどったよ。'); return; } if (c.os || c.undo) nameFit(c.os && 'calmset' in c ? c.calmset : null);
        if (Enkaku.tama(c)) { var k0 = spot(); if (k0 === 'f') { AU = null; field(); } if (/^[jcrz]\d/.test(c.friend)) { goatPut(true); if (c.friend[0] === 'j' || c.friend[0] !== 'r' && Kyoka.fue > 0) toast('太陽の 光が ふえたよ！'); } return k0 === 't' ? title() : undefined; }   // 地図に着くと tellAll が「たまごを見つけた！」と、あたためるたまごを出す
        apply(); soon = false; var k = spot(), a = c.austop || s.opt.noauto ? null : AU, only = c.austop || c.o_noauto && Object.keys(c).length === 1, m = Enkaku.haya(c) && Object.keys(c).length === 1 ? '' : only ? AU ? '自分で歩けるよ！' : '' : c.first && s.friend === c.first || c.friend && !Enkaku.haya(c) ? C.nameOf(s, s.friend) + 'が、いっしょに行くよ！' : c.coin > 0 ? 'コイン ＋' + c.coin + ' が、とどいた！' : '遊び方が、少し変わったよ！';
        if (k === 't') return title(); if (k === 'f' || k === 's') { AU = a; field(); if (m) toast(esc(m)); }
      } });
  }
  // ---- 姿勢と目の見守り（js/shisei.js）---- 問題や戦いの途中では出さない。出してよい所：地図で止まっている時・終わりの画面・レースとゲームセンターのメニュー。late＝目の休憩を長く待っている時は、家とダンジョンで手が止まった所でも。夜の画面・夜の終わりの3分前から・「もうすぐ夜」のお知らせの間は出さない（yoru.js）
  function gapOk(late) {
    if (Yoru.on() || Yoru.late() || document.querySelector('.ov,.talk,.iris,.nk,#yrs') || document.getElementById('warn') || finger || T.paused || inEv && inEv() && !document.querySelector('.rc,.mi,.tc')) return false; var still = Date.now() - touched, q;
    if (q = document.querySelector('.rc')) { var r = window.Race && Race.now; return !!r && /^(menu|end)$/.test(r.mode) && !(r.vs && r.vs.on) && !(r.pt && r.pt.on) && !!q.querySelector('.rc-ov') && still > 800; }
    if (q = document.querySelector('.mi')) return !!q.querySelector('.mi-hub') && still > 800; if (q = document.querySelector('.tc')) return late && !q.querySelector('.tc-ov') && still > 2000;
    if (dun && $('.cvt')) return late && still > 2000; return !$('.ttl') && !!restful(still > 1500);
  }
  function mimamoru() {
    Shisei.start({ K: R.karada, save: function () { return Yoru.on() ? null : s; }, id: function () { return GameSave.id(); }, day: today, put: save, ready: gapOk, play: function () { return document.documentElement.classList.contains('eb') && !Ochi.on() && !Rimocon.on() && !(window.Shizu && Shizu.on()) && !document.querySelector('.ttl,.adx,.endp,.kgi,.nk,.nwv,.iris,.kr,.kre,#yrs') && !(T.paused && !document.querySelector('.rc,.mi')); }, small: function () { return !!s.small; }, pal: function () { return friendArt(s.friend); }, voice: function () { return s.opt.sound && Yomi.ok(); }, say: function (t) { return Yomi.say(t); }, hush: function () { Yomi.stop(); }, sound: function (k) { Sound.play(k); },
      stop: function () { var me = scene; T.pause(true); var h = Bgm.hush(true); return function () { if (me === scene) { T.pause(false); Bgm.hush(h); } }; } });
  }
  // ---- 寝かせたままでは遊べない（js/neka.js）---- 遊んでいる間はいつでも。はじめの画面と「おうちの方へ」では止めない。大人の記録（s.oya）は止めない
  function nekasu() {
    var off = function () { return !s || !!s.opt.noshi || !!s.oya; };
    Neka.start({ off: function () { var v = off(), a = s && s.friend ? friendArt(s.friend) : null; if (s && s.friend) Neka.tell({ off: v, pal: a.idle ? new URL(a.idle, location.href).href : '', flip: !!a.flip }); if (s && s.friend && window.Shizu) Shizu.tell(whoArt(a)); return v; }, play: function () { return !!s && !!s.friend && document.documentElement.classList.contains('eb') && !document.querySelector('.adx,.endp'); }, stop: function () { Yomi.stop(); return halt(); }, pal: function () { var a = s && s.friend ? friendArt(s.friend) : null; return a && { src: a.idle, flip: a.flip }; }, say: function (t) { if (s.opt.sound && Yomi.ok()) return Yomi.say(t); }, sound: function (k) { Sound.play(k); } });
  }
  // ---- たき火のひと休み（js/takibi.js）---- 地図で止まっている時だけ
  function takibi() {
    Takibi.start({ K: R.takibi, eye: function () { return s.small || s.opt.nome || !s.karada ? null : R.karada.eye - (s.karada.eu || 0) / 60; }, save: function () { return Yoru.on() ? null : s; }, put: save, ready: function () { return !document.querySelector('.rc,.mi,.tc,.kr,.kre') && !Ochi.on() && !Rimocon.on() && !Shisei.info().busy && gapOk(); }, pics: function () { return [heroArt().idle, friendArt(s.friend).idle || friendArt(s.friend).joy]; }, voice: function () { return s.opt.sound && Yomi.ok(); }, say: function (t) { return Yomi.say(t); }, hush: function () { Yomi.stop(); }, sound: function (k) { Sound.play(k); },
      stop: function () { var me = scene; T.pause(true); var h = Bgm.hush(true); return function () { if (me === scene) { T.pause(false); Bgm.hush(h); } }; } });
  }
  // ---- しずかに止める（js/ochi.js）---- iPad を強く振った時に、どの場面でも止めて暗くする。していた所は記録のために短い記号で渡す
  function ochitsuku() {
    if (!window.Ochi) return; Ochi.start({ more: function () { return { a: $('.ttl') ? 'ttl' : dokoAsobi(), q: Math.round(T.active - askedAt) }; }, save: function () { return s; }, put: save, stop: function () { Yomi.stop(); return halt(); }, move: function () { return !!window.Shisei && Shisei.state() === 'on'; }, busy: function () { return Yoru.on() || !!document.querySelector('.kr,.kre,.nk'); }, mins: function () { return Math.round(T.active / 60); },
      place: doko });
  }
  function doko() { var q = function (x) { return document.querySelector(x); }; return q('.ttl') ? 't' : q('.rc') ? 'r' : q('.mi') ? 'm' : q('.tc') ? 'h' : s.live && s.live.k === 'kyo' ? 'k' : q('.cmd .qz,.cmd .qs,.chb,.yov,.wr') ? 'q' : q('.arena') ? 'b' : dun ? 'd' : q('.fld') ? 'f' : 'o'; }
  // ---- やめた時の記録（js/yame.js）---- 閉じた時刻・場所・きっかけだけ。画面には出さない
  function yameta() {
    if (window.Yame) Yame.start({ save: function () { return s; }, id: function () { return GameSave.id(); }, put: save, place: function () { return $('.ttl') ? 'ttl' : dokoAsobi(); }, since: function () { return Math.round(T.active - askedAt); }, mins: function () { return Math.round(T.active / 60); } });
  }
  // ---- 親のリモコン（js/rimocon.js）---- 止める・終わる時間・音。どの場面でも効く
  function rimocon() {
    Rimocon.start({ os: function () { return s ? { w: GameSave.id(), l: OS.board(s, today()) } : null; }, mark: function (m) { var o = {}, w = s && GameSave.id() + ':'; if (!s) return false; Object.keys(m).forEach(function (k) { if (!k.indexOf(w)) o[k.slice(w.length)] = m[k]; }); naoshita(o); if (!OS.far(s, o)) return false; keepAll(); OshiE.draw(); return true; }, mid: tateru, machi: machi, tsu: tsuzuki, save: function () { return s; }, put: keepAll, ready: nightOk, stop: function () { Yomi.stop(); return halt(); }, place: function () { return s ? doko() : 't'; },
      pal: function () { if (!s || !s.friend) return null; var a = friendArt(s.friend), t = ART.starters[s.friend]; return { n: s.friend, idle: a.idle, joy: a.joy || a.idle, sleep: C.stage(s, s.friend) < 2 && t && (t.sleep || t.nemu) || '', flip: a.flip }; },
      good: function (t) { if (s && Ochi.good(s, t)) save(); },   // 「しずめる」の記録に、おちつけたまでの秒を足す（ochi.js）
      heart: function (d) { var r = s && C.homeru(s, d), a = r && friendArt(s.friend); if (!r) return null; keepAll(); return Object.assign(r, { pic: a.joy || a.idle, flip: a.flip }); },
      vol: function (v, tiny) { var o = s.opt; if (v === 'off') s.rmk = 1; else delete s.rmk; if (v === 'off') { if (o.bgm || o.sound) s.rmv = { b: !!o.bgm, s: !!o.sound }; o.bgm = o.sound = false; } else { if (!o.bgm && !o.sound) { var w = s.rmv || { b: true, s: true }; o.bgm = w.b; o.sound = w.s; } delete s.rmv; o.low = v === 'low'; o.tiny = o.low && tiny ? (tiny === 2 ? 2 : 1) : false; } apply(); save(); } });
  }
  // ---- 困った事を声で知らせる（js/houkoku.js）---- どの画面でも。止め方は「しずかに止める」と同じ
  function shiraseru() {
    if (!window.Houkoku) return; Houkoku.start({ ver: V.slice(3), save: function () { return s; }, id: function () { return GameSave.id(); }, stop: function () { Yomi.stop(); return halt(); }, place: function () { return s ? doko() : 't'; }, hear: function () { return !s || !!s.opt.sound; },
      names: async function () { return (await Namae.load(Object.keys(R.osusume))).map(function (x) { return x.n; }); },
      more: function () { var m = window.Mini && Mini.now && Mini.now.id || '', l = s && s.live && s.live.k || ''; return { mini: String(m).slice(0, 20), live: String(l).slice(0, 20), pos: s && s.pos || null, snd: Sound.info(), min: Math.round(T.active / 60), auto: !!AU }; } });
  }
  // ---- 夜の終わり（js/yoru.js）---- 止めてよい切れ目か。q＝最後にさわってからの時間（ms）。戦いは技を選ぶ所、問題はその問題が終わった所（quizBox）、レースとゲームセンターは選ぶ画面。どれも無ければ、yoru.js が5分後に止める
  function nightOk(q) {
    if (q < 1200 || A4.busy() || document.querySelector('.ov,.talk,.iris')) return false; var r = document.querySelector('.rc'), m = document.querySelector('.mi'), t = document.querySelector('.tc');
    if (r) { var X = window.Race && Race.now; return !!X && /^(menu|end)$/.test(X.mode); } if (m) return !!m.querySelector('.mi-hub'); if (t) return q > 2000 && !t.querySelector('.tc-ov');
    if (tateru()) return false; if ($('.arena')) return !!$('.cmd .g4 [data-m]'); if ($('.qz,.wp,.wb,.tim,.chb,.tbt,.chq,.yb')) return false; return q > 2000 && !(inEv && inEv());
  }
  // 終わりの時刻が来たのに、まだ待っている時に1回だけ（yoru.js・rimocon.js が呼ぶ）。知らせたら true
  var MACHI = 0; function machi() { if (!s || !tateru()) return false; if (Date.now() - MACHI < 600000) return true; MACHI = Date.now();   /* 夜とリモコンの終わりが重なっても1回 */ var o = el('<div class="mcb" role="status"><i>🏠</i>この <ruby>家<rt>いえ</rt></ruby>が できたら、おしまいだよ</div>'); document.body.appendChild(o); setTimeout(function () { o.remove(); }, 8000); if (s.opt.sound && Yomi.ok()) Yomi.say('この おうちが できたら、おしまいだよ。', true); return true; }
  function night() {
    Yoru.start({ machi: machi, tsu: tsuzuki, tree: function () { return !!(window.Yasu && s && s.friend && !s.oya); }, tip: function () { return !!(s && s.friend && !s.opt.noneru); }, free: function () { return !!(s && s.oya); }, ready: nightOk, voice: function () { return !!(s && s.opt.sound); },
      pal: function () { return s && s.friend && C.stage(s, s.friend) < 2 && ART.starters[s.friend] && ART.starters[s.friend].nemu || ''; },
      stop: function () { if (DJX) DJX(); return keepAll(); } });
  }
  async function keepAll() { if (peek) peek(); if (window.Tochi && Tochi.now) Tochi.now.flush(); if (!s || !s.friend) return true; if ($('.fld')) keepPos(); return save(); }   // 途中の物（家のブロック・地図の場所）も残す
  function refresh() {
    Fresh.start({ now: +V.slice(3), ready: restful, back: function () { var k = spot(); return { c: k === 'f' && AU ? 'a' : k === 'm' ? 'l' : k, k: s.friend ? GameSave.id() : '' }; },
      leave: async function (b) { var k = b && (b.c === 'l' || b.c === 'f') ? 'f' : spot(), o = el('<div class="ov mid nwv"><div class="panel" style="text-align:center">ゲームが新しくなるよ！<div class="sub">少しだけ待ってね。</div></div></div>'); document.body.appendChild(o); if ((k === 'f' || k === 's') && !await save()) { o.remove(); return false; } await new Promise(function (ok) { setTimeout(ok, 900); }); return true; } });
    // 新しく届いた宿題も、開き直さずに出す。はじめの画面はボタンで、地図は止まっている時に1回だけ聞く（Pack.load は5分に1回だけネットを見る）
    setInterval(async function () {
      if (document.hidden || !s || !s.friend) return; var k = spot(); if (k === 't' && !document.querySelector('.ov')) { var ids = function () { return Pack.all().map(function (p) { return p.id; }).join(); }, was = ids(); late(); return void Pack.load(function () { if (ids() !== was && spot() === 't' && !document.querySelector('.ov')) { was = ids(); packBtn(); } }); } if (k !== 'f') return; await Pack.load(function () {});
      var l = s.pack ? papers().filter(function (p) { return !TOLD[GameSave.id() + p.id]; }) : []; if (!l.length || spot() !== 'f' || !restful() || !walk.idle()) return; l.forEach(function (p) { TOLD[GameSave.id() + p.id] = 1; }); var me = scene, i = await ask('新しい宿題が届いた！<div class="sub">' + KY(l[0].t) + '</div>', ['今やる', '後でやる'], 'nwp'); if (!i && me === scene) { keepPos(); homework(l[0].id); }
    }, 20000);
  }

  // ---- はじめ ----
  var CAME = Fresh.came();
  var get = function (f) { return fetch(f + V).then(function (r) { if (!r.ok) throw new Error(f); return r.json(); }); };
  (window.Fukugen ? Fukugen.boot() : Promise.resolve()).then(function () { return GameSave.heal && GameSave.heal(); }).then(function () { return Promise.all([get('data/rules.json'), get('data/town.json'), get('data/art.json'), GameSave.all(), get('data/field.json'), get('data/dex.json'), get('data/kanji.json'), get('data/kana.json'), get('data/words.json')]); }).then(function (a) {
    KAN = Kanji.load(a[6]); ALLK = Object.keys(KAN).map(function (k) { return KAN[k].s; }); KW = Kanji.kana(a[7]); WORDS = Kanji.words(a[8], KAN, KW.ch); ALLW = Object.keys(KW.ch).map(function (k) { return KW.ch[k].s; });
    R = a[0]; A = a[1]; ART = a[2]; DEX = a[5]; C = GameCore.make(R, GameRules, A, QuizKyouka); C.ieNow = function () { return signQuestion ? 'machi' : (window.Tochi && Tochi.now || SOTO) ? 'ie' : false; };   /* 家のブロックと材料は、家にいる間の正解だけで増える（core.js の C.tane） */ OS = Oshi.make(C); OS.on = function (e, on) { e.ids.forEach(function (k) { Kiroku.mark(k, on, e.au); }); }; OS.us = function (v) { return v === s && !HOLD && window.Fukugen ? Fukugen.osi(GameSave.id()) : null; }; document.addEventListener('tasuke', function () { if (s) OS.help(s); }); C.hintLog = Hint.log; C.packs = Pack.all; Pack.dare = function () { return GameSave.all().then(function (l) { return l.reduce(function (g, k) { var v = k.v; return !v || v.v !== 1 || !v.friend || v.oya ? g : v.small ? g | 1 : v.pack && v.pack.g ? g | 1 << v.pack.g : g; }, 0); }); };   /* 大人が届けた紙の受け取り（pack.js の sync）：この端末で遊ぶ子の学年。大人の記録は数えない */ C.kyou = function () { return today(); }; C.San = San; C.Quiz = Quiz; San.init(R.learn.steps, R.learn.grades[2], Quiz); DG = GameDungeon.make(R, GameRules, C.mon); DG.tama = function (st, f) { C.kiro(s, today(), 'cv'); if (himaA()) C.eggKachi(s, today(), true); return C.eggDrop(s, f.id, today()); }; DG.coin = function (id) { return R.tiers[C.mon(id).tier].coin * C.coinMul(s.hero.lv) * C.mode(s).coin; }; KIDS = a[3]; if (KIDS.some(function (k) { return k.v.v !== 1; })) throw new Error('save version'); var now = CAME && KIDS.filter(function (k) { return k.id === CAME.k; })[0] || KIDS.slice().sort(function (x, y) { return (y.v.at || 0) - (x.v.at || 0); })[0]; if (now) GameSave.use(now.id); s = now ? now.v : C.newSave(Date.now()); a[4].ev = a[4].ev.filter(function (e) { return e.kind !== 'person' || ART.people[e.who]; }); FM = GameField.make(a[4]); FA0 = FieldArt.build(a[4]); return copyOld(s);
  }).then(function () {
    fix(s); apply(); Yomu.kid = async function (w) { return w === GameSave.id() && !HOLD ? s : ((await GameSave.all()).filter(function (x) { return x.id === w; })[0] || {}).v; }; Yomu.on(function () { soak(); var g = $('.fld') && $('.todo'); if (g && hwOn()) g.innerHTML = hwGoal(); goatPut(true); }); setInterval(function () { soak(); chui(); leadMi(); }, 1000);
    if (/^#yomu=/.test(location.hash)) { EAT = 'yomu' + location.hash.slice(7); history.replaceState(null, '', location.pathname + location.search); } else if (/^#taberu/.test(location.hash)) { EAT = location.hash.slice(8) || 'new'; history.replaceState(null, '', location.pathname + location.search); }   // 記録が無いときだけ新しく始める。読めないときは下の catch へ（上書きしない）
    var as = /^#asobi=(\w+)(?:&lv=(\d))?/.exec(location.hash); if (as && Yubi.KINDS.indexOf(as[1]) >= 0) ASOBI = { k: as[1], lv: as[2] == null ? null : Math.min(Yubi.LV[as[1]] - 1, +as[2]) }; if (as) history.replaceState(null, '', location.pathname + location.search);
    var last = 0; setInterval(function () { var n = T.active; if (n > last && s.friend) { var p = Math.min(3, n - last); s.playSec += p; C.quizDay(s, today()).play += p; C.paceSec(s, today(), !!AU, p); leftPut(); try { mtTick(p); } catch (x) { console.error(x); } try { asoTick(p); } catch (x) { console.error(x); } try { dokoTick(p); } catch (x) { console.error(x); } } last = n; awayAsk(); okwTell().catch(function (x) { console.error(x); }); }, 1000);
    Kiroku.trim(GameSave.id()); Kiroku.naosuAsa(); return dressUp();
  }).then(async function () {
    OshiE.start({ O: OS, s: function () { return s; }, day: today, save: save, play: function (n) { Sound.play(n); }, say: function (w) { if (s.opt.sound && Yomi.ok()) Yomi.say(w); } }); night(); refresh(); remote(); mimamoru(); nekasu(); ochitsuku(); rimocon(); yameta(); shiraseru(); takibi(); if (!EAT) Yomu.load().then(function () { return s && Yomu.noko(GameSave.id()); }).then(soak).catch(function (e) { console.error(e); }); var KS = Object.keys(R.osusume), l = Namae.parse(location.hash, KS); window.addEventListener('hashchange', function () { if (/namae=/.test(location.hash)) location.reload(); });   // 開いているページに、リンクが来たとき
    try { NM = await Namae.load(KS); OWN = await Namae.own(); if (NM.length && OWN && OWN !== '*' && !NM.some(function (y) { return y.id === OWN; })) OWN = ''; if (!OWN && NM.length === 1) OWN = NM[0].id; if (!OWN && !NM.length) { var pn = KIDS.filter(function (k) { return k.v.friend; }), pl = pn.filter(function (k) { return !k.v.oya; }).sort(function (a, b) { return (b.id === GameSave.id()) - (a.id === GameSave.id()) || (b.v.at || 0) - (a.v.at || 0); }); if (pn.length > 1 && pl.length) { OWN = pl[0].id; await Namae.setOwn(OWN); } } } catch (e) { console.error(e); } if (!Namae.now()) await fleetAsk(); if (!l) {
      // 新しい版に自動で替わった時：選んだ子のまま、元の所へもどる（だれが遊ぶかは聞き直さない）
      // 宿題の途中なら、紙の問題が端末から読めるまで少し待つ（待たないと、地図に宿題のモンスターが出ない）
      if (CAME && /^[lfa]$/.test(CAME.c) && !EAT && s.friend && GameSave.id() === CAME.k && s.pack) await Promise.race([Promise.all([Yomu.load(), new Promise(function (ok) { var h = function () { if (!s.ow || !s.ow.p || C.packOf(s).some(function (p) { return p.id === s.ow.p; })) ok(); }; Pack.load(h).then(ok, ok); h(); })]), new Promise(function (ok) { setTimeout(ok, 4000); })]);
      if (CAME && CAME.c === 'l' && !EAT && s.friend && GameSave.id() === CAME.k && (s.live || s.cave && !s.cave.over)) { resume(true); toast('新しくなった！'); return; }   // 遊びの途中の区切りで替わった時
      if (CAME && !EAT && s.friend && GameSave.id() === CAME.k) { if (CAME.c === 's' && s.small) return resume(true); if ((CAME.c === 'f' || CAME.c === 'a') && s.hero.grade && !C.owOver(s, today())) { if (CAME.c === 'a') AU = { n: 0 }; field(); toast('新しくなった！'); return; } }
      var w = Namae.now(), t = location.hash === '#dare=toru', RO = roster(), x, go1 = async function (id) { await open1(id, (KIDS.filter(function (k) { return k.id === id; })[0] || {}).v); }; if (t) history.replaceState(null, '', location.pathname + location.search); Namae.pick(null);
      if (OWN && OWN !== '*' && !(EAT && EAT.indexOf('&w=') > 0)) { await go1(OWN); return t ? (title(), toToru()) : title(); }   // 使う子が決まっている端末は、聞かずに、その子で始める
      if (t) return RO.length ? names('toru') : (title(), toToru()); if (!RO.length || EAT && EAT.indexOf('&w=') > 0) return title();
      x = w && RO.filter(function (y) { return y.id === w.id; })[0]; if (!x) return home0();
      await go1(x.id); return !s.friend ? opening(x) : title();   // w がある＝取り込みページからもどった時だけ。選んだ子のまま（ここで消すので、次に開いた時はまた選ぶ）
    }
    history.replaceState(null, '', location.pathname + location.search);   // 名前を、アドレスに残さない
    if (NM.length && OWN && OWN !== '*') { await open1(OWN, (KIDS.filter(function (k) { return k.id === OWN; })[0] || {}).v); return home0(); }   // もう決まっている端末でリンクを開いても、作り直さない
    if (NM.length) return home0(); return l.length === 1 ? owner(l, l[0], true) : whoseGame(l);
  }).catch(function (e) { app.innerHTML = '<div class="panel" style="margin:20vh auto;max-width:480px;text-align:center">読みこめませんでした。<br>記録は消えていません。<br><button class="go" id="re" style="margin-top:12px">もう一度</button></div>'; $('#re').addEventListener('click', function () { location.reload(); }); console.error(e); });
})();
