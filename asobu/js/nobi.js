// レベルが上がった時の喜び（本人 2026-12-29「進化の後の、レベルアップの喜びをどうやって演出するかが問題」）。能力や問題数は変えない。見せるだけ
//   1ごと：前は4回の攻撃でたおした相手が、今は3回。実際の戦いの計算（C.startBattle・GameRules.damage）で、本当に回数が変わった相手だけを出す
//   10ごと：仲間に光のかざりが1つ増える。9つで1そろい。100ごとに形と色が変わり、前のかざりは 次の形が来るまで残る（減る物は無い）
//   s.nobi＝{ t: 見せ終わった10ごとの番号, g: その時の「できたブロック」の数 }
(function (root) {
  'use strict';
  // 玉の名前・体への照り返しの色。HAVE＝絵のある属性（img/tama/<属性>.webp、横に12こま）
  var NAME = { hi: '火の玉', mi: '水の玉', li: '光の玉', ku: '草の玉', tu: '土の玉', ka: 'かみなりの玉', ya: 'やみの玉', kz: '風の玉', do: 'どくの玉', te: '鉄の玉' }, HAVE = { hi: '#ff8a3c', mi: '#6fd0ff', li: '#ffe27a', ku: '#8fe04a', tu: '#c79a5e', ka: '#ffb92e', ya: '#9a6cf0', kz: '#8ff0cf', do: '#c05be0', te: '#a9bccd' };
  // [レベル, 玉の大きさ…]。仲間の絵の何％か。数も大きさも へらない。4つ目からは 頭の後ろを回る
  var STEP = [[10, 15], [20, 18], [30, 22, 15], [40, 22, 18], [50, 22, 22], [60, 22, 22, 15], [70, 22, 22, 18], [80, 26, 22, 18], [90, 30, 22, 22], [120, 30, 22, 22, 15], [150, 30, 26, 22, 18], [180, 30, 26, 26, 18], [210, 30, 30, 26, 22], [240, 30, 30, 26, 22, 15], [270, 30, 30, 26, 22, 18], [300, 30, 30, 26, 22, 22], [350, 30, 30, 30, 22, 22], [400, 30, 30, 30, 26, 22], [450, 30, 30, 30, 26, 22, 15], [500, 30, 30, 30, 26, 22, 18], [550, 30, 30, 30, 26, 22, 22], [600, 30, 30, 30, 26, 26, 22], [650, 30, 30, 30, 26, 26, 26], [700, 30, 30, 30, 26, 26, 26, 15], [750, 30, 30, 30, 26, 26, 26, 18], [800, 30, 30, 30, 26, 26, 26, 22], [850, 30, 30, 30, 26, 26, 26, 26], [900, 30, 30, 30, 30, 26, 26, 26], [950, 30, 30, 30, 30, 30, 26, 26], [999, 30, 30, 30, 30, 30, 30, 30]];
  function at(lv) { for (var i = 0; i < STEP.length && STEP[i][0] <= lv; ) i++; return i; }   // 何番目の段か（0＝まだ玉が無い）
  function balls(lv) { var i = at(lv); return i ? STEP[i - 1].slice(1) : []; }
  // 段 i（1〜）で変わる物：n＝何番目の玉か、add＝ふえた（ちがえば大きくなった）
  function part(i) { var b = STEP[i - 1], a = i > 1 ? STEP[i - 2].slice(1) : [], n = 0; if (!b) return null; b = b.slice(1); while (a[n] === b[n]) n++; return { lv: STEP[i - 1][0], n: n, add: b.length > a.length, all: b.length }; }
  function next(lv) { return part(at(lv) + 1); }

  // 前のレベルとくらべて、たおすまでの回数がへった相手をさがす。無ければ null
  function diff(C, G, R, s, lv0) {
    var c = JSON.parse(JSON.stringify(s)), best = null, now = s.hero.lv; c.log = []; c.hurt = {}; c.tries = {}; delete c.keepB;
    var foes = Object.keys(s.beaten || {}).filter(function (id) { return s.beaten[id] && G.find(R.monsters, id) && !C.isBoss(id); }).slice(-24); if (!foes.length || !s.friend) return null;
    // 全部のボスの後は、相手もいっしょに育つ。「レベル14の◯◯」のように、相手のレベルをそろえて くらべる
    var foe = foes.map(function (id) { var b = C.startBattle(c, 9, id, true); return { id: id, s: b.enemy.s, type: b.enemy.type }; });
    function at(lv) { c.hero.lv = lv; c.hero.exp = c.hero.bank = c.hero.push = 0; return { hero: C.heroStats(c), friend: C.friendStats(c, s.friend) }; }
    var b = at(now), mv = { hero: C.movesOf(s, 'hero'), friend: C.movesOf(s, 'friend') };
    function n(st, m, f) { var d = G.damage(R, st, m, f.s, f.type) * G.weaponRate(R, st, m, f.type); return Math.ceil(f.s.hp / d); }
    for (var L = lv0; L >= Math.max(1, lv0 - 9) && !best; L--) {
      var a = at(L); ['friend', 'hero'].forEach(function (w) { mv[w].filter(function (m) { return m.pow; }).forEach(function (m) { foe.forEach(function (f, i) {
        var x = n(a[w], m, f), y = n(b[w], m, f); if (x <= y || x > 6) return; var v = (6 - x) * 10 + i + (w === 'friend' ? 25 : 0); if (!best || v > best.v) best = { v: v, who: w, m: m, id: f.id, flv: f.s.lv, from: L, a: x, b: y };
      }); }); });
    }
    return best;
  }
  var X = { balls: balls, part: part, next: next, at: at, diff: diff, NAME: NAME, STEP: STEP }; if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Nobi = X; var T = root.Clock;

  // ---- 玉の絵 ----（重くならないように、動くのは位置と不透明度だけ。前と後ろに同じ玉を置き、体の横を通る時に入れかわる）
  function ty(t) { return HAVE[t] ? t : 'li'; }
  X.src = function (t) { return 'img/tama/' + ty(t) + '.webp'; }; X.name = function (t) { return NAME[ty(t)]; };
  function ball(t, z) { z = z / 0.586; return '<b class="otm" style="width:' + z + '%;margin:' + -z / 2 + '% 0 0 ' + -z / 2 + '%"><b style="background-image:url(' + X.src(t) + ')"></b></b>'; }
  // o＝{ no: かくす玉の番号, top: はじめに右のはしに置く玉の番号 }
  function layer(lv, t, front, o) {
    o = o || {}; var z = balls(lv), a = Math.min(3, z.length), h = z.map(function (v, i) { var hi = i >= a; if (i === o.no || hi && front) return ''; var k = hi ? i - a : i, m = hi ? z.length - a : a, d = hi ? 9 : 6.5, p = (k - (o.top == null || o.top >= a !== hi ? 0 : hi ? o.top - a : o.top) + m) % m / m; if (!hi && a > 2 && o.top >= a) p = (p + 0.85) % 1; return '<i data-n="' + i + '" class="' + (hi ? 'otmh' : front ? 'otmf' : 'otmb') + '" style="animation-delay:' + -(p * d).toFixed(2) + 's">' + ball(t, v) + '</i>'; }).join('');
    return h && '<i class="nbd' + (front ? '' : ' ura') + '">' + h + '</i>';
  }
  X.back = function (lv, t, o) { return layer(lv, t, 0, o); };
  // 前の玉と、体への照り返し（src＝立っている絵の形に切りぬく）
  X.front = function (lv, t, src, flip, o) { var n = balls(lv).length; return (n && src ? '<i class="otmg' + (flip ? ' fl' : '') + '" style="-webkit-mask-image:url(' + src + ');mask-image:url(' + src + ');--c:' + HAVE[ty(t)] + '"></i>' : '') + layer(lv, t, 1, o); };
  X.wrap = function (lv, t, src, flip, cls, o) { return '<div class="nbw ' + (cls || '') + '">' + X.back(lv, t, o) + '<img class="mi' + (flip ? ' flip' : '') + '" src="' + src + '" alt="">' + X.front(lv, t, /_(idle|foe)/.test(src) ? src : '', flip, o) + '</div>'; };
  function hop(el, n) { return T.anim(el, [{ transform: 'none' }, { transform: 'scale(1.05,.93)', offset: 0.16 }, { transform: 'translateY(-' + (n || 15) + '%) scale(.97,1.04)', offset: 0.52, easing: 'ease-in' }, { transform: 'scale(1.04,.95)', offset: 0.88 }, { transform: 'none' }], 520, { easing: 'ease-out' }); }
  var HIT = '<svg class="nbh" viewBox="-1.100 -1.100 2.200 2.200" aria-hidden="true"><path d="M0-1 .25-.4 .8-.7 .5-.12 1 .2 .4 .25 .4 .9 0 .45-.5 .85-.35 .2-1 .1-.45-.2-.7-.8-.2-.45Z"/></svg>';
  // くらべる絵。o＝{ d: diff の答え, a: 攻める子の絵, at: 攻撃の絵, flip, f: 相手の絵, fk: たおれた絵, bg, an: 攻める子の名前, fn: 相手の名前 }
  X.vs = function (o) {
    var d = o.d, row = function (t, n, c, m) { return '<div class="nbn ' + c + '"><b>' + t + '</b><span>' + HIT.repeat(n) + HIT.replace('nbh', 'nbh no').repeat(m) + '</span><em>' + n + '<small>かい</small></em></div>'; }, im = d.who === 'friend' ? X.wrap(o.lv, o.t, o.a, o.flip, 'me') : '<div class="nbw me"><img class="mi' + (o.flip ? ' flip' : '') + '" src="' + o.a + '" alt=""></div>';
    return '<div class="nb2"><div class="nbv" style="background-image:url(' + o.bg + ')">' + im + '<div class="nbw fo"><img src="' + o.f + '" alt=""></div></div><div><div class="nbt">' + o.fn + '<small>（レベル' + d.flv + '）</small>を<wbr><span style="white-space:nowrap">「' + d.m.name + '」</span>で<wbr>たおすまで</div>' + row(d.from === o.lv - 1 ? '前' : 'レベル' + d.from, d.a, 'old', 0) + row('今', d.b, 'now', d.a - d.b) + '</div></div>';
  };
  // vs の動き。とばしても（閉じても）よい。2.5秒ほど
  X.play = async function (box, o, snd) {
    var q = function (x) { return box.querySelector(x); }, all = function (x) { return [].slice.call(box.querySelectorAll(x)); }, live = function () { return box.isConnected; }, me = q('.me'), mi = q('.mi'), fo = q('.fo'), fi = q('.fo img');
    var A = all('.old .nbh'), B = all('.now .nbh:not(.no)'), O = all('.now .no'), N = [q('.old em'), q('.now em')]; A.concat(B, O, N).forEach(function (x) { x.style.opacity = 0; }); if (!T.still) await T.wait(250);
    for (var i = 0; i < A.length; i++) { if (!live()) return; A[i].style.opacity = 1; T.anim(A[i], [{ transform: 'scale(.4)' }, { transform: 'none' }], 90); await T.wait(100); } N[0].style.opacity = 1; await T.wait(300);
    for (i = 0; i < B.length; i++) {
      if (!live()) return; mi.src = o.at; snd(i === B.length - 1 ? 'big' : 'hit'); T.anim(me, [{ transform: 'none' }, { transform: 'translateX(55%)' }, { transform: 'none' }], 300); await T.wait(130); if (!live()) return; B[i].style.opacity = 1; T.anim(B[i], [{ transform: 'scale(2)' }, { transform: 'none' }], 160); T.anim(fo, [0, 7, -6, 0].map(function (v) { return { transform: 'translateX(' + v + '%)' }; }), 170); await T.wait(210); mi.src = o.a;
    }
    if (!live()) return; fi.src = o.fk; N[1].style.opacity = 1; O.forEach(function (x) { x.style.opacity = 1; T.anim(x, [{ transform: 'scale(1.800)' }, { transform: 'none' }], 350); }); T.anim(N[1], [{ transform: 'scale(2.200)' }, { transform: 'none' }], 280); snd('friend');
    for (i = 0; i < 2 && live(); i++) await hop(me, 10);
  };
  // 玉が ふえる・大きくなる時の絵。o＝{ lv, t: 属性, a: 立つ絵, joy: 喜ぶ絵, flip, bg, rest: 下の文 }。はじめは前の段の玉が回っている
  X.show = function (o) { var i = at(o.lv), w = part(i); return '<div class="nb2"><div class="nbs" style="background-image:url(' + o.bg + ')">' + X.wrap(i > 1 ? STEP[i - 2][0] : 1, o.t, o.a, o.flip, '', w && !w.add ? { top: w.n } : null) + '</div><div>' + o.rest + '</div></div>'; };
  // 跳ぶ → 胸から玉が生まれて、弧をえがいて回る列に入る → もう一度跳ぶ。3秒ほど。とばせる
  X.come = async function (box, o, snd) {
    var w = part(at(o.lv)), wr = box.querySelector('.nbs .nbw'), tx = box.querySelector('.nbk'), live = function () { return box.isConnected; }, put = function (q) { wr.querySelectorAll('.nbd,.otmg').forEach(function (x) { x.remove(); }); wr.insertAdjacentHTML('afterbegin', X.back(o.lv, o.t, q)); wr.insertAdjacentHTML('beforeend', X.front(o.lv, o.t, o.a, o.flip, q)); }, face = function (k) { wr.querySelector('.mi').src = o[k]; wr.classList.toggle('joy', k === 'joy'); };
    if (T.still) return put(); if (tx) tx.style.opacity = 0; await T.wait(500); if (!live()) return; face('joy'); snd('charge'); await hop(wr); if (!live()) return;
    // 大きくなる時：回っている その玉が、その場でふくらむ（新しい玉が来たように見せない）
    if (!w.add) {
      var zb = balls(o.lv)[w.n], za = STEP[at(o.lv) - 2][w.n + 1]; snd('friend'); wr.querySelectorAll('[data-n="' + w.n + '"] .otm').forEach(function (x) { x.style.width = zb / 0.586 + '%'; x.style.margin = -zb / 1.172 + '% 0 0 ' + -zb / 1.172 + '%'; T.anim(x, [{ transform: 'scale(' + (za / zb).toFixed(2) + ')' }, { transform: 'scale(' + (za / zb * 0.8).toFixed(2) + ')', offset: 0.18 }, { transform: 'scale(1.9)', offset: 0.55 }, { transform: 'scale(1.75)', offset: 0.72 }, { transform: 'none' }], 1300, { easing: 'ease-in-out' }); });
      await T.wait(750); if (!live()) return; if (tx) { tx.style.opacity = ''; T.anim(tx, [{ transform: 'scale(1.300)' }, { transform: 'none' }], 300); } snd('win'); await T.wait(450); if (!live()) return; await hop(wr, 18); if (live()) face('a'); return;
    }
    put({ no: w.n }); snd('friend');
    var hi = w.n >= 3, e = hi ? [58, -32] : [56, 5.5], z = balls(o.lv)[w.n], fr = [], d = document.createElement('i'); d.className = 'nbd'; d.innerHTML = '<i>' + ball(o.t, z) + '</i>'; wr.appendChild(d);
    for (var i = 0; i <= 12; i++) { var u = i / 12, v = u * u * (3 - 2 * u), a = Math.PI * (1.05 - 1.05 * v), r = v; fr.push({ transform: 'translate(' + (Math.cos(a) * 24 * Math.sin(Math.PI * u) + e[0] * r).toFixed(1) + '%,' + (e[1] * r - Math.sin(Math.PI * u) * 62).toFixed(1) + '%) scale(' + (u < 0.35 ? 0.1 + u / 0.35 * 1.2 : 1.3 - (u - 0.35) / 0.65 * 0.38).toFixed(2) + ')', opacity: Math.min(1, u * 8) }); }
    await T.anim(d.firstChild, fr, 1000); if (!live()) return; put({ top: w.n }); if (tx) { tx.style.opacity = ''; T.anim(tx, [{ transform: 'scale(1.300)' }, { transform: 'none' }], 300); } snd('win'); await hop(wr, 18); if (live()) face('a');
  };
  X.word = function (w, t) { return w.add ? w.all === 1 ? X.name(t) + 'が うまれた！' : X.name(t) + 'が ' + w.all + 'つに ふえた！' : next(w.lv) ? X.name(t) + 'が 大きく なった！' : '全部の ' + X.name(t) + 'が そろった！'; };
  // 次に玉が変わるレベルと、あといくつか（丸）
  X.say = function (lv, t) { var n = next(lv); return !n ? '' : 'あと' + (n.lv - lv) + '、レベルが あがると、' + X.name(t) + 'が ' + (n.add ? 'ふえる' : '大きくなる') + 'よ！'; };
  X.ahead = function (lv, t) { var n = next(lv); if (!n) return ''; var d = n.lv - lv, c = at(lv), was = c ? STEP[c - 1][0] : 0, k = Math.floor((lv - was) / (n.lv - was) * 10); for (var i = 0, o = ''; i < 10; i++) o += '<i class="' + (i < k ? 'on' : '') + '"></i>'; return '<div class="nbq"><span class="nbi">' + ball(t, 74) + '</span><div>' + '<div class="nbo2">' + o + '</div>' + 'あと <b>' + d + '</b> で、' + X.name(t) + 'が ' + (n.add ? 'ふえる' : '大きくなる') + '！</div></div>'; };
  function orbit(name, cy, rx, ry, tilt, dir, vis) { for (var i = 0, o = ''; i <= 24; i++) { var a = i / 24 * 2 * Math.PI * dir, s = Math.sin(a), x = Math.cos(a) * rx, on = vis == null ? 1 : +(i < 12) === vis || i === 24 && vis === 1 ? 1 : 0; o += (i / 0.24).toFixed(2) + '%{transform:translate(' + x.toFixed(1) + '%,' + (cy + s * ry - x * tilt).toFixed(1) + '%) scale(' + (vis == null ? 0.9 + s * 0.08 : 0.92 + s * 0.2).toFixed(3) + ')' + (vis == null ? '' : ';opacity:' + on) + '}' + (vis != null && (i === 11 || i === 23) ? ((i + 0.98) / 0.24).toFixed(2) + '%{opacity:' + on + '}' : ''); } return '@keyframes ' + name + '{' + o + '}'; }
  var CSS = '.ov>.panel.nbo:has(>.vb)>.ah{padding:0;min-height:0}.nbo .ah>b:first-child{display:block;padding:8px 52px}.nbd,.nbd>i{position:absolute;inset:0;pointer-events:none}.nbd{z-index:2}.nbd.ura{z-index:-1}.u .nbd{transform:scale(.8);transform-origin:50% 88%}.otm{position:absolute;left:50%;top:50%;aspect-ratio:1;overflow:hidden}.otm>b{position:absolute;left:0;top:0;width:1200%;height:100%;background-size:100% 100%;animation:otm 1s steps(12) infinite}@keyframes otm{to{transform:translateX(-100%)}}.otmf{animation:otmf 6.5s linear infinite}.otmb{animation:otmb 6.5s linear infinite}.otmh{animation:otmh 9s linear infinite}.still .nbd *,.paused .nbd *{animation-play-state:paused}.u[data-out="1"] .nbd,.u[data-out="1"] .otmg{display:none}'
    + orbit('otmf', 17, 56, 14, 0.2, 1, 1) + orbit('otmb', 17, 56, 14, 0.2, 1, 0) + orbit('otmh', -20, 58, 26, 0.2, -1)
    + '.otmg{position:absolute;inset:0;z-index:1;pointer-events:none;-webkit-mask-size:contain;mask-size:contain;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:center;mask-position:center;background:radial-gradient(ellipse 60% 42% at 50% 88%,var(--c),transparent);opacity:.42}.otmg.fl{transform:scaleX(-1)}.u .otmg{display:none}.u:has(img[data-p=idle].on) .otmg{display:block}.nbw{position:relative;z-index:0;width:var(--z);aspect-ratio:1}.nbw>img{position:relative;width:100%;height:100%;object-fit:contain;display:block}.nbs{--z:min(50vw,36vh,300px);display:flex;justify-content:center;align-items:flex-end;height:calc(var(--z)*1.55);padding-bottom:calc(var(--z)*.12);margin:6px 0 10px;border-radius:16px;overflow:hidden;background-size:cover;background-position:50% 85%}'
    + '.nbi{position:relative;width:62px;height:62px;flex:none}.nbi .otm{filter:saturate(.6) opacity(.5)}.nbi .otm>b{animation:none}'
    + '.nbo .ah>b:first-child{color:#c2480a;font-size:27px}.nbv{--z:min(21vh,170px);position:relative;display:flex;justify-content:space-around;align-items:flex-end;height:calc(var(--z)*1.42);margin:8px 0;border-radius:14px;overflow:hidden;background-size:cover;background-position:50% 80%}.nbv .nbw{margin-bottom:calc(var(--z)*.17)}.nbw>.flip{transform:scaleX(-1)}.nbw>img[src*="/kid/"]:not([src*="_idle"]):not([src*="_foe"]){transform-origin:50% 95.3%;transform:scale(1.4)}.nbw>img.flip[src*="/kid/"]:not([src*="_idle"]):not([src*="_foe"]){transform:scale(-1.4,1.4)}.nbt{font-size:18px;margin:4px 0}.nbn{display:grid;grid-template-columns:5.2em minmax(0,1fr) 3.2em;align-items:center;gap:8px;max-width:480px;margin:4px auto;padding:4px 10px;border-radius:12px;background:#ece3d0}.nbn b{font-size:17px;text-align:left;white-space:nowrap}.nbn span{display:flex;gap:3px}.nbn em{white-space:nowrap;font-style:normal;font-size:24px;font-weight:800}.nbn small{font-size:15px}.nbn.now{background:#ffe48a;outline:3px solid #e0a51e}.nbh{width:30px;height:30px}.nbh path{fill:#8d8475;stroke:#5a5346;stroke-width:.12}.now .nbh path{fill:#ff7a2c;stroke:#8a2c08}.now .no path{fill:none;stroke:#a8772c;stroke-width:.1;stroke-dasharray:.25 .17}.nbq{display:flex;align-items:center;justify-content:center;gap:12px;font-size:17px;margin-top:8px}.nbq .nbi{width:62px;height:62px;flex:none}.nbo2{display:flex;gap:4px;justify-content:center;margin-bottom:3px}.nbo2 i{width:13px;height:13px;border-radius:50%;border:2px solid #a8772c;background:#fff}.nbo2 i.on{background:#ffb52c}.nbq b{color:#c2480a;font-size:22px}.nbk{font-size:23px;font-weight:800;color:#a8480c;margin:4px 0}@media(max-width:480px){.nbv{--z:min(21vh,32vw);height:min(30vh,52vw);justify-content:space-between;padding:0 18px}.nbo .ah>b:first-child{font-size:22px}}@media(max-height:560px){.u .nbd{transform:translateY(-13%) scale(.8)}.nbo.panel{padding-top:6px;padding-bottom:6px}.nbo .ah{margin-bottom:6px!important}.nbo .ah>b:first-child{padding:6px 52px;font-size:23px}.nbs{--z:35vh;margin:2px 0 6px}.nbk{margin:0}.nb2{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:center}.nbv{--z:29vh;margin:3px 0}.nbt{margin:0}.nbq{margin-top:2px}.nbq .nbi{width:40px;height:40px}}';
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
})(typeof window === 'undefined' ? globalThis : window);
