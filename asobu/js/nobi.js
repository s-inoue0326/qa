// レベルが上がった時の喜び（本人 2026-12-29「進化の後の、レベルアップの喜びをどうやって演出するかが問題」）。能力や問題数は変えない。見せるだけ
//   1ごと：前は4回の攻撃でたおした相手が、今は3回。実際の戦いの計算（C.startBattle・GameRules.damage）で、本当に回数が変わった相手だけを出す
//   10ごと：仲間に光のかざりが1つ増える。9つで1そろい。100ごとに形と色が変わり、前のかざりは 次の形が来るまで残る（減る物は無い）
//   s.nobi＝{ t: 見せ終わった10ごとの番号, g: その時の「できたブロック」の数 }
(function (root) {
  'use strict';
  var NAME = ['', '光の輪', '光のつぶ', '大きなしるし', '技のきらめき', '二重の輪', 'おともの光', '光の柱', '光のすじ', '光のかんむり'];
  // 100ごとの形：[名前, 色, 明るい色, ふちの色]
  var KIND = [['ブロック', '#ffc93c', '#fff1b8', '#8a5a00'], ['葉っぱ', '#5fce52', '#d9ffc9', '#1f6a24'], ['しずく', '#4fb4ff', '#dff3ff', '#15589e'], ['ほのお', '#ff8a2c', '#ffe59a', '#a8320c'], ['花', '#ff8fc4', '#ffe6f3', '#a8326e'], ['雪', '#a9e6ff', '#ffffff', '#3a7fa8'], ['月', '#b592ff', '#efe4ff', '#5a35a8'], ['いなずま', '#ffe02e', '#ffffff', '#a86a00'], ['太陽', '#ff6a4a', '#ffe0a8', '#99250e'], ['宝石', '#ff5fd0', '#ffe3fa', '#8a1c78']];
  function ten(lv) { return Math.floor(lv / 10); }
  // 持っているかざり：部品の番号 → 形の番号
  function parts(lv) { var h = Math.floor(lv / 100), d = ten(lv) % 10, o = {}, p; for (p = 1; p <= 9; p++) if (p <= d || h) o[p] = Math.min(9, p <= d ? h : h - 1); return o; }
  // 10ごとの番号 t（1〜99）で増える物。100ちょうどは大ボスの番なので無い
  function part(t) { return t % 10 ? { p: t % 10, k: Math.min(9, Math.floor(t / 10)), name: NAME[t % 10], kind: KIND[Math.min(9, Math.floor(t / 10))][0], full: (t > 10 ? KIND[Math.min(9, Math.floor(t / 10))][0] + 'の' : '') + NAME[t % 10], lv: t * 10 } : null; }
  function next(lv) { var t = ten(lv) + 1; return part(t) || part(t + 1); }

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
  var X = { parts: parts, part: part, next: next, diff: diff, ten: ten, NAME: NAME, KIND: KIND }; if (typeof module !== 'undefined') { module.exports = X; return; }
  root.Nobi = X; var T = root.Clock;

  // ---- 絵 ----（ぼかしは使わない。古い iPad で重くならないように、動くのは不透明度と位置だけ）
  var P = [
    function (c) { return '<path d="M0-1 .87-.5 .87.5 0 1-.87.5-.87-.5Z" fill="' + c[1] + '"/><path d="M0-1 .87-.5 0 0-.87-.5Z" fill="' + c[2] + '" stroke="none"/><path d="M-.87-.5 0 0 .87-.5M0 0V1" fill="none"/>'; },
    function (c) { return '<path d="M-.7.8C-1-.3-.1-1 .9-.9 1 .2.3 1-.7.8Z" fill="' + c[1] + '"/><path d="M-.7.8.4-.4" fill="none"/>'; },
    function (c) { return '<path d="M0-1C.5-.3.8 0 .8.35A.75.65 0 0 1-.8.35C-.8 0-.5-.3 0-1Z" fill="' + c[1] + '"/><circle cx="-.25" cy=".35" r=".2" fill="' + c[2] + '" stroke="none"/>'; },
    function (c) { return '<path d="M.1-1C.2-.4.8-.2.75.4.7.9.3 1 0 1-.4 1-.8.8-.75.3-.7-.1-.4-.1-.4-.5-.1-.4 0-.6.1-1Z" fill="' + c[1] + '"/><path d="M0 .1C.3.4.4.9 0 .9-.4.9-.3.4 0 .1Z" fill="' + c[2] + '" stroke="none"/>'; },
    function (c) { return [0, 72, 144, 216, 288].map(function (a) { return '<ellipse cx="0" cy="-.6" rx=".36" ry=".42" transform="rotate(' + a + ')" fill="' + c[1] + '"/>'; }).join('') + '<circle r=".3" fill="' + c[2] + '"/>'; },
    function (c) { return [0, 60, 120].map(function (a) { return '<path d="M0-1V1M-.28-.8 0-.5 .28-.8M-.28.8 0 .5 .28.8" transform="rotate(' + a + ')" fill="none" stroke="' + c[3] + '" stroke-width=".42"/>'; }).join('') + [0, 60, 120].map(function (a) { return '<path d="M0-1V1M-.28-.8 0-.5 .28-.8M-.28.8 0 .5 .28.8" transform="rotate(' + a + ')" fill="none" stroke="' + c[2] + '" stroke-width=".2"/>'; }).join(''); },
    function (c) { return '<path d="M.35-.95A1 1 0 1 0 .95.35 .8 .8 0 0 1 .35-.95Z" fill="' + c[1] + '"/>'; },
    function (c) { return '<path d="M.25-1-.65.15H-.05L-.3 1 .7-.25H.1Z" fill="' + c[1] + '"/>'; },
    function (c) { for (var i = 0, o = ''; i < 8; i++) o += '<path d="M-.2-.62 0-1 .2-.62Z" transform="rotate(' + i * 45 + ')" fill="' + c[1] + '"/>'; return o + '<circle r=".56" fill="' + c[2] + '"/>'; },
    function (c) { return '<path d="M-.55-.75H.55L1-.2 0 1-1-.2Z" fill="' + c[1] + '"/><path d="M-1-.2H1M-.4-.2 0 1 .4-.2 0-.75Z" fill="none"/>'; }];
  function mo(k, x, y, r, cls, d) { var c = KIND[k]; return '<g transform="translate(' + x + ' ' + y + ')"><g class="' + (cls || '') + '"' + (d ? ' style="animation-delay:-' + d + 's"' : '') + '><g transform="scale(' + r + ')" stroke="' + c[3] + '" stroke-width="' + (r > 9 ? 0.09 : 0.16) + '" stroke-linejoin="round" stroke-linecap="round">' + P[k](c) + '</g></g></g>'; }
  function ring(k, rx, ry, w, dash) { var c = KIND[k]; return '<ellipse cx="50" cy="92" rx="' + rx + '" ry="' + ry + '" fill="none" stroke="' + c[3] + '" stroke-width="' + (w + 1.4) + '" opacity=".55"/><ellipse cx="50" cy="92" rx="' + rx + '" ry="' + ry + '" fill="none" stroke="' + c[1] + '" stroke-width="' + w + '"' + (dash ? ' stroke-dasharray="7 4"' : '') + '/><ellipse cx="50" cy="92" rx="' + rx + '" ry="' + ry + '" fill="none" stroke="' + c[2] + '" stroke-width="' + w * 0.35 + '"/>'; }
  var BACK = {
    7: function (k) { var c = KIND[k]; return '<linearGradient id="nbc' + k + '" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="' + c[1] + '" stop-opacity=".75"/><stop offset="1" stop-color="' + c[2] + '" stop-opacity="0"/></linearGradient><path class="nbg" d="M16 92A34 8 0 0 0 84 92L88-22H12Z" fill="url(#nbc' + k + ')"/>'; },
    8: function (k) { for (var i = 0, o = ''; i < 12; i++) o += '<path d="M-3-34-5.500-60H5.500L3-34Z" transform="rotate(' + i * 30 + ')" fill="' + KIND[k][2] + '" stroke="' + KIND[k][1] + '" stroke-width="1"/>'; return '<g transform="translate(50 44)" opacity=".8"><g class="nbr">' + o + '</g></g>'; },
    3: function (k) { return '<circle cx="50" cy="42" r="46" fill="' + KIND[k][2] + '" stroke="' + KIND[k][1] + '" stroke-width="2.500" opacity=".5"/><g opacity=".45">' + mo(k, 50, 36, 28) + '</g>'; },
    5: function (k) { return ring(k, 56, 14, 2.2, true); },
    1: function (k) { return ring(k, 45, 10.5, 2.6) + mo(k, 50, 102.5, 4.5) + mo(k, 17, 99, 4) + mo(k, 83, 99, 4); }
  }, FRONT = {
    4: function (k) { var c = KIND[k]; return [[95, 14, -35], [104, 28, -8], [98, 86, 30]].map(function (p) { return '<g transform="translate(' + p[0] + ' ' + p[1] + ') rotate(' + p[2] + ')"><path d="M-15-1.500 0-2.500V2.500Z" fill="' + c[2] + '" stroke="' + c[1] + '" stroke-width=".8"/></g>' + mo(k, p[0], p[1], 4.5); }).join(''); },
    2: function (k) { return [[8, 30], [93, 40], [3, 62], [97, 70], [24, 4], [80, 8]].map(function (p, i) { return mo(k, p[0], p[1], 4.2, 'nbf', i * 0.45); }).join(''); },
    6: function (k) { return mo(k, -2, 46, 8.5, 'nbb') + mo(k, 102, 46, 8.5, 'nbb', 0.8); },
    9: function (k) { return mo(k, 36, -5, 5.5) + mo(k, 64, -5, 5.5) + mo(k, 50, -10, 8.5); }
  };
  // 仲間の絵の後ろ・前に重ねる物。only＝その部品だけ（番号の並び）
  function svg(F, o, only) { var h = [7, 8, 3, 5, 1, 2, 4, 6, 9].filter(function (p) { return F[p] && p in o && (!only || only.indexOf(p) >= 0); }).map(function (p) { return '<g class="nbp" data-p="' + p + '">' + F[p](o[p]) + '</g>'; }).join(''); return h && '<svg viewBox="0 0 100 100" aria-hidden="true">' + h + '</svg>'; }
  X.back = function (lv, only) { var h = svg(BACK, parts(lv), only); return h && '<i class="nbd ura">' + h + '</i>'; };
  X.front = function (lv, only) { var h = svg(FRONT, parts(lv), only); return h && '<i class="nbd">' + h + '</i>'; };
  X.wrap = function (lv, img, cls, only) { return '<div class="nbw ' + (cls || '') + '">' + X.back(lv, only) + img + X.front(lv, only) + '</div>'; };
  // かざりの小さな絵（そろいの並び・「次は」に使う）。on が無ければ影
  X.icon = function (p, k, on) {
    var c = KIND[k], g = { 1: '<g transform="translate(0 -72) scale(1 1.200)">' + ring(k, 38, 14, 5) + '</g>' + mo(k, 50, 58, 12), 2: mo(k, 26, 32, 14) + mo(k, 72, 26, 11) + mo(k, 60, 72, 16), 3: mo(k, 50, 50, 40), 4: [0, 60, 120, 180, 240, 300].map(function (a) { return '<path d="M50 34 44 8 56 8Z" transform="rotate(' + a + ' 50 50)" fill="' + c[1] + '" stroke="' + c[3] + '" stroke-width="2"/>'; }).join('') + mo(k, 50, 50, 15), 5: '<g transform="translate(0 -44)">' + ring(k, 43, 24, 5, true) + ring(k, 24, 11, 5) + '</g>', 6: mo(k, 25, 50, 21) + mo(k, 75, 50, 21), 7: [[-26, 34], [0, 0], [26, 34]].map(function (v) { return '<path d="M' + (44 + v[0] * 0.7) + ' 74 ' + (43 + v[0]) + ' ' + (8 + v[1] * 0.4) + 'H' + (57 + v[0]) + 'L' + (56 + v[0] * 0.7) + ' 74Z" fill="' + c[2] + '" stroke="' + c[1] + '" stroke-width="3"/>'; }).join('') + '<g transform="translate(0 -12)">' + ring(k, 40, 11, 5) + '</g>', 8: '<g transform="translate(50 50) scale(.8)">' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return '<path d="M-4-18-9-58H9L4-18Z" transform="rotate(' + i * 45 + ')" fill="' + c[1] + '" stroke="' + c[3] + '" stroke-width="3"/>'; }).join('') + '</g>', 9: mo(k, 22, 60, 17) + mo(k, 78, 60, 17) + mo(k, 50, 40, 24) }[p];
    return '<svg class="nbi' + (on === 2 ? ' ol' : on ? '' : ' of') + '" viewBox="0 0 100 100" aria-hidden="true">' + g + '</svg>';
  };
  // 技のきらめき（40〜）：仲間の技が当たった所から、しるしが飛び出す
  X.burst = function (box, c, lv) { var k = parts(lv)[4]; if (k != null) fly(box, c, k); };
  function fly(box, c, k) {
    if (T.still) return; var z = c[2] * 0.13;
    for (var i = 0; i < 7; i++) (function (i) { var a = (i / 7 * 2 + 0.1) * Math.PI, d = document.createElement('i'); d.className = 'nbx'; d.style.cssText = 'left:' + (c[0] - z) + 'px;top:' + (c[1] - z) + 'px;width:' + z * 2 + 'px;height:' + z * 2 + 'px'; d.innerHTML = '<svg viewBox="-1.200 -1.200 2.400 2.400">' + mo(k, 0, 0, 1) + '</svg>'; box.appendChild(d); var x = Math.cos(a) * c[2] * 0.62, y = Math.sin(a) * c[2] * 0.5; T.anim(d, [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'translate(' + x + 'px,' + y + 'px) scale(1.1)', opacity: 1, offset: 0.55 }, { transform: 'translate(' + x * 1.25 + 'px,' + (y + c[2] * 0.3) + 'px) scale(.5)', opacity: 0 }], 800).then(function () { d.remove(); }); })(i);
  }
  var HIT = '<svg class="nbh" viewBox="-1.100 -1.100 2.200 2.200" aria-hidden="true"><path d="M0-1 .25-.4 .8-.7 .5-.12 1 .2 .4 .25 .4 .9 0 .45-.5 .85-.35 .2-1 .1-.45-.2-.7-.8-.2-.45Z"/></svg>';
  // くらべる絵。o＝{ d: diff の答え, a: 攻める子の絵, at: 攻撃の絵, flip, f: 相手の絵, fk: たおれた絵, bg, an: 攻める子の名前, fn: 相手の名前 }
  X.vs = function (o) {
    var d = o.d, row = function (t, n, c, m) { return '<div class="nbn ' + c + '"><b>' + t + '</b><span>' + HIT.repeat(n) + HIT.replace('nbh', 'nbh no').repeat(m) + '</span><em>' + n + '<small>かい</small></em></div>'; }, im = '<img class="mi' + (o.flip ? ' flip' : '') + '" src="' + o.a + '" alt="">';
    return '<div class="nb2"><div class="nbv" style="background-image:url(' + o.bg + ')">' + (d.who === 'friend' ? X.wrap(o.lv, im, 'me', [1, 2, 5, 6, 9]) : '<div class="nbw me">' + im + '</div>') + '<div class="nbw fo"><img src="' + o.f + '" alt=""></div></div><div><div class="nbt">' + o.fn + '<small>（レベル' + d.flv + '）</small>を<wbr><span style="white-space:nowrap">「' + d.m.name + '」</span>で<wbr>たおすまで</div>' + row(d.from === o.lv - 1 ? '前' : 'レベル' + d.from, d.a, 'old', 0) + row('今', d.b, 'now', d.a - d.b) + '</div></div>';
  };
  // vs の動き。とばしても（閉じても）よい。2.5秒ほど
  X.play = async function (box, o, snd) {
    var q = function (x) { return box.querySelector(x); }, all = function (x) { return [].slice.call(box.querySelectorAll(x)); }, live = function () { return box.isConnected; }, me = q('.me'), mi = q('.mi'), fo = q('.fo'), fi = q('.fo img');
    var A = all('.old .nbh'), B = all('.now .nbh:not(.no)'), O = all('.now .no'), N = [q('.old em'), q('.now em')]; A.concat(B, O, N).forEach(function (x) { x.style.opacity = 0; }); if (!T.still) await T.wait(250);
    for (var i = 0; i < A.length; i++) { if (!live()) return; A[i].style.opacity = 1; T.anim(A[i], [{ transform: 'scale(.4)' }, { transform: 'none' }], 90); await T.wait(100); } N[0].style.opacity = 1; await T.wait(300);
    for (i = 0; i < B.length; i++) {
      if (!live()) return; mi.src = o.at; snd(i === B.length - 1 ? 'big' : 'hit'); T.anim(me, [{ transform: 'none' }, { transform: 'translateX(55%)' }, { transform: 'none' }], 300); await T.wait(130); if (!live()) return; B[i].style.opacity = 1; T.anim(B[i], [{ transform: 'scale(2)' }, { transform: 'none' }], 160); T.anim(fo, [0, 7, -6, 0].map(function (v) { return { transform: 'translateX(' + v + '%)' }; }), 170); await T.wait(210); mi.src = o.a;
    }
    if (!live()) return; fi.src = o.fk; N[1].style.opacity = 1; O.forEach(function (x) { x.style.opacity = 1; T.anim(x, [{ transform: 'scale(1.800)' }, { transform: 'none' }], 350); }); T.anim(N[1], [{ transform: 'scale(2.200)' }, { transform: 'none' }], 280); snd('friend'); fly(q('.nbv'), [fo.offsetLeft + fo.offsetWidth / 2, fo.offsetTop + fo.offsetHeight / 2, fo.offsetWidth * 1.3], parts(o.lv)[4] || 0);
    for (i = 0; i < 2 && live(); i++) await T.anim(me, [{ transform: 'none' }, { transform: 'translateY(-9%)' }, { transform: 'none' }], 340);
  };
  // 10ごとの絵：仲間と、増えたかざり・9つのそろい
  X.show = function (lv, img, rest) {
    var t = ten(lv), d = t % 10, w = part(t), h = Math.min(9, Math.floor(lv / 100)); for (var p = 1, l = ''; p <= 9; p++) l += '<i class="' + (p <= d ? 'on' : p === d + 1 ? 'nx' : h ? 'od' : '') + (w && p === w.p ? ' new' : '') + '">' + (p <= d ? X.icon(p, h, 1) : p === d + 1 ? X.icon(p, h) : h ? X.icon(p, h - 1, 2) : '？') + '</i>';   // 100から先の、まだ替わっていない所は、今つけている前の形を出す（へったように見せない）
    return '<div class="nb2"><div class="nbs' + (!h && d < 3 ? ' few' : d === 9 ? ' al' : '') + '">' + X.wrap(lv, img) + '</div><div><div class="nbl">' + l + '</div>' + rest + '</div></div>';
  };
  // 影から光って出る。5秒まで。at＝攻撃の絵（40の「技のきらめき」で使う）
  X.come = async function (box, lv, snd, at) {
    var w = part(ten(lv)), g = [].slice.call(box.querySelectorAll('.nbp[data-p="' + (w && w.p) + '"]')), ic = box.querySelector('.nbl .new svg'), wr = box.querySelector('.nbs .nbw'), im = wr.querySelector('img'), tx = box.querySelector('.nbk'), od = w && parts(lv - 10)[w.p], F = w && (BACK[w.p] || FRONT[w.p]), live = function () { return box.isConnected; }, mid = function () { return [wr.clientWidth / 2, wr.clientHeight / 2, wr.clientWidth * 1.1]; };
    g.forEach(function (x) { if (od == null) x.style.opacity = 0; else x.innerHTML = F(od); }); if (ic) ic.classList.add('of'); if (tx) tx.style.opacity = 0;   // 100から先は、前の形から替わる
    if (!T.still) await T.wait(400); if (!live()) return; snd('charge'); await T.anim(im, [{ filter: 'brightness(1)' }, { filter: 'brightness(3.500)' }], 700, { easing: 'ease-in' }); if (!live()) return;
    snd('friend'); g.forEach(function (x) { x.style.opacity = ''; x.innerHTML = F(w.k); T.anim(x, [{ opacity: 0 }, { opacity: 1 }], 500); }); if (tx) { tx.style.opacity = ''; T.anim(tx, [{ transform: 'scale(1.300)' }, { transform: 'none' }], 300); } if (ic) { ic.classList.remove('of'); T.anim(ic, [{ transform: 'scale(1.900)' }, { transform: 'none' }], 450); } await T.anim(im, [{ filter: 'brightness(3.500)' }, { filter: 'brightness(1)' }], 500);
    if (w.p === 4) for (var i = 0, a = im.src; i < 3 && live(); i++) { im.src = at; snd('hit'); X.burst(wr, mid(), lv); await T.anim(wr, [{ transform: 'none' }, { transform: 'translateX(12%)' }, { transform: 'none' }], 420); im.src = a; await T.wait(120); }
    else if (w.p === 9) { var L = [].slice.call(box.querySelectorAll('.nbl i')); for (i = 0; i < 9 && live(); i++) { T.anim(L[i], [{ transform: 'none' }, { transform: 'translateY(-9px) scale(1.250)' }, { transform: 'none' }], 300); snd('tap'); await T.wait(95); } if (!live()) return; snd('win'); fly(wr, mid(), w.k); var c = box.querySelector('.nbc'); if (c) T.anim(c, [{ transform: 'scale(1.600)' }, { transform: 'none' }], 350); for (i = 0; i < 2 && live(); i++) { await T.anim(wr, [{ transform: 'none' }, { transform: 'translateY(-12%)' }, { transform: 'none' }], 380); if (!i) fly(wr, mid(), w.k); } }
  };
  // 次のかざりの影と、あといくつか（丸）
  X.say = function (lv) { var n = next(lv), d = n && n.lv - lv; return !n ? '' : d > 10 ? 'レベル' + n.lv + 'からは、' + n.kind + 'だよ！' : 'あと' + d + '、レベルが あがると、かざりが ' + (n.k ? 'かわる' : 'ふえる') + 'よ！'; };
  X.ahead = function (lv) { var n = next(lv); if (!n) return ''; var d = n.lv - lv; for (var i = 0, o = ''; i < 10; i++) o += '<i class="' + (i < 10 - d ? 'on' : '') + '"></i>'; return '<div class="nbq">' + X.icon(n.p, n.k) + '<div>' + (d > 10 ? '' : '<div class="nbo2">' + o + '</div>') + (d > 10 ? 'レベル <b>' + n.lv + '</b> からは、' + n.kind + '！' : 'あと <b>' + d + '</b> で、かざりが' + (n.k ? 'かわる' : 'ふえる') + '！') + '</div></div>'; };
  var CSS = '.ov>.panel.nbo:has(>.vb)>.ah{padding:0;min-height:0}.nbo .ah>b:first-child{display:block;padding:8px 52px}.nbd{position:absolute;inset:0;pointer-events:none;z-index:2}.nbd.ura{z-index:-1}.nbd svg{width:100%;height:100%;display:block;overflow:visible}.nbf{animation:nbf 2.7s linear infinite}@keyframes nbf{0%,100%{opacity:.25;transform:translateY(3px)}50%{opacity:1;transform:translateY(-3px)}}.nbb{animation:nbb 1.6s ease-in-out infinite alternate}@keyframes nbb{from{transform:translateY(-4px)}to{transform:translateY(4px)}}.nbr{animation:nbr 24s linear infinite}@keyframes nbr{to{transform:rotate(360deg)}}.still .nbd *,.paused .nbd *{animation:none}.u[data-out="1"] .nbd{display:none}'
    + '.nbx{position:absolute;z-index:6;pointer-events:none}.nbx svg{width:100%;height:100%;display:block}.nbw{position:relative;z-index:0;width:var(--z);aspect-ratio:1}.nbw>img{position:relative;width:100%;height:100%;object-fit:contain;display:block}.nbs{--z:min(50vw,33vh,260px);display:grid;place-items:center;padding:calc(var(--z)*.27) 0 calc(var(--z)*.17);margin:6px 0 10px;border-radius:16px;overflow:hidden;background:#2f2a5c}'
    + '.nbs.few{--z:min(60vw,40vh,320px);padding-top:calc(var(--z)*.08)}.nbl{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:5px;max-width:560px;margin:0 auto 10px}.nbl i{aspect-ratio:1;display:grid;place-items:center;border:2px dashed #b8ab90;border-radius:10px;background:#efe6d2;color:#8d8068;font-style:normal;font-size:18px}.nbl i.on{border:2px solid #c99a2e;background:#3b356e}.nbl i.new{outline:3px solid #ffc93c}.nbi{width:84%;height:84%;display:block;overflow:visible}.nbi.of{filter:brightness(0);opacity:.55}.nbl .on .nbi.of{opacity:.9}.nbl i.od{border:2px solid #8f86b8;background:#6a6494}.nbi.ol{opacity:.6}'
    + '.nbo .ah>b:first-child{color:#c2480a;font-size:27px}.nbv{--z:min(21vh,170px);position:relative;display:flex;justify-content:space-around;align-items:flex-end;height:calc(var(--z)*1.42);margin:8px 0;border-radius:14px;overflow:hidden;background-size:cover;background-position:50% 80%}.nbv .nbw{margin-bottom:calc(var(--z)*.17)}.nbw>.flip{transform:scaleX(-1)}.nbw>img[src*="/kid/"]:not([src*="_idle"]):not([src*="_foe"]){transform-origin:50% 95.3%;transform:scale(1.4)}.nbw>img.flip[src*="/kid/"]:not([src*="_idle"]):not([src*="_foe"]){transform:scale(-1.4,1.4)}.nbt{font-size:18px;margin:4px 0}.nbn{display:grid;grid-template-columns:5.2em minmax(0,1fr) 3.2em;align-items:center;gap:8px;max-width:480px;margin:4px auto;padding:4px 10px;border-radius:12px;background:#ece3d0}.nbn b{font-size:17px;text-align:left;white-space:nowrap}.nbn span{display:flex;gap:3px}.nbn em{white-space:nowrap;font-style:normal;font-size:24px;font-weight:800}.nbn small{font-size:15px}.nbn.now{background:#ffe48a;outline:3px solid #e0a51e}.nbh{width:30px;height:30px}.nbh path{fill:#8d8475;stroke:#5a5346;stroke-width:.12}.now .nbh path{fill:#ff7a2c;stroke:#8a2c08}.now .no path{fill:none;stroke:#a8772c;stroke-width:.1;stroke-dasharray:.25 .17}.nbc{font-size:26px;font-weight:800;color:#c2480a}.nbq{display:flex;align-items:center;justify-content:center;gap:12px;font-size:17px;margin-top:8px}.nbq .nbi{width:62px;height:62px;flex:none}.nbo2{display:flex;gap:4px;justify-content:center;margin-bottom:3px}.nbo2 i{width:13px;height:13px;border-radius:50%;border:2px solid #a8772c;background:#fff}.nbo2 i.on{background:#ffb52c}.nbq b{color:#c2480a;font-size:22px}.nbk{font-size:18px;margin:4px 0}.nbk b{color:#a8480c}@media(max-width:480px){.nbv{--z:min(21vh,32vw);height:min(30vh,52vw);justify-content:space-between;padding:0 18px}.nbo .ah>b:first-child{font-size:22px}}@media(max-height:560px){.nbo.panel{padding-top:6px;padding-bottom:6px}.nbo .ah{margin-bottom:6px!important}.nbo .ah>b:first-child{padding:6px 52px;font-size:23px}.nbs{--z:41vh;margin:2px 0 6px}.nbs.few{--z:46vh}.nbk{margin:0}.nbl{max-width:400px;margin-bottom:2px}.nb2{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:center}.nbv{--z:29vh;margin:3px 0}.nbt{margin:0}.nbq{margin-top:2px}.nbq .nbi{width:40px;height:40px}.nbc{font-size:21px}.arena .nbp[data-p="1"],.arena .nbp[data-p="5"]{transform:translateY(-15px)}}';
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
})(typeof window === 'undefined' ? globalThis : window);
