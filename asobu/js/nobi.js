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
  function part(t) { return t % 10 ? { p: t % 10, k: Math.min(9, Math.floor(t / 10)), name: NAME[t % 10], kind: KIND[Math.min(9, Math.floor(t / 10))][0], lv: t * 10 } : null; }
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
        var x = n(a[w], m, f), y = n(b[w], m, f); if (x <= y || x > 6) return; var v = (6 - x) * 10 + i + (w === 'friend' ? 3 : 0); if (!best || v > best.v) best = { v: v, who: w, m: m, id: f.id, flv: f.s.lv, from: L, a: x, b: y };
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
    3: function (k) { return '<circle cx="50" cy="42" r="46" fill="' + KIND[k][2] + '" stroke="' + KIND[k][1] + '" stroke-width="2.500" opacity=".5"/><g opacity=".7">' + mo(k, 50, 36, 32) + '</g>'; },
    5: function (k) { return ring(k, 56, 14, 2.2, true); },
    1: function (k) { return ring(k, 45, 10.5, 2.6) + mo(k, 50, 102.5, 4.5) + mo(k, 17, 99, 4) + mo(k, 83, 99, 4); }
  }, FRONT = {
    2: function (k) { return [[8, 30], [93, 40], [3, 62], [97, 70], [24, 4], [80, 8]].map(function (p, i) { return mo(k, p[0], p[1], 4.2, 'nbf', i * 0.45); }).join(''); },
    6: function (k) { return mo(k, -8, 46, 9, 'nbb') + mo(k, 108, 46, 9, 'nbb', 0.8); },
    9: function (k) { return mo(k, 36, -5, 5.5) + mo(k, 64, -5, 5.5) + mo(k, 50, -10, 8.5); }
  };
  // 仲間の絵の後ろ・前に重ねる物。only＝その部品だけ
  function svg(F, o, only) { var h = [7, 8, 3, 5, 1, 2, 6, 9].filter(function (p) { return F[p] && p in o && (!only || only === p); }).map(function (p) { return '<g class="nbp" data-p="' + p + '">' + F[p](o[p]) + '</g>'; }).join(''); return h && '<svg viewBox="0 0 100 100" aria-hidden="true">' + h + '</svg>'; }
  X.back = function (lv) { var h = svg(BACK, parts(lv)); return h && '<i class="nbd ura">' + h + '</i>'; };
  X.front = function (lv) { var h = svg(FRONT, parts(lv)); return h && '<i class="nbd">' + h + '</i>'; };
  X.wrap = function (lv, img, cls) { return '<div class="nbw ' + (cls || '') + '">' + X.back(lv) + img + X.front(lv) + '</div>'; };
  // かざりの小さな絵（そろいの並び・「次は」に使う）。on が無ければ影
  X.icon = function (p, k, on) {
    var c = KIND[k], g = { 1: '<g transform="translate(0 -72) scale(1 1.200)">' + ring(k, 38, 14, 5) + '</g>' + mo(k, 50, 58, 12), 2: mo(k, 26, 32, 14) + mo(k, 72, 26, 11) + mo(k, 60, 72, 16), 3: mo(k, 50, 50, 40), 4: [0, 60, 120, 180, 240, 300].map(function (a) { return '<path d="M50 34 44 8 56 8Z" transform="rotate(' + a + ' 50 50)" fill="' + c[1] + '" stroke="' + c[3] + '" stroke-width="2"/>'; }).join('') + mo(k, 50, 50, 15), 5: '<g transform="translate(0 -44)">' + ring(k, 43, 24, 5, true) + ring(k, 24, 11, 5) + '</g>', 6: mo(k, 25, 50, 21) + mo(k, 75, 50, 21), 7: '<path d="M22 88H78L88 8H12Z" fill="' + c[1] + '" stroke="' + c[3] + '" stroke-width="3"/><path d="M40 82H60L64 12H36Z" fill="' + c[2] + '"/>', 8: '<g transform="translate(50 50) scale(.8)">' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return '<path d="M-4-18-9-58H9L4-18Z" transform="rotate(' + i * 45 + ')" fill="' + c[1] + '" stroke="' + c[3] + '" stroke-width="3"/>'; }).join('') + '</g>', 9: mo(k, 22, 60, 17) + mo(k, 78, 60, 17) + mo(k, 50, 40, 24) }[p];
    return '<svg class="nbi' + (on ? '' : ' of') + '" viewBox="0 0 100 100" aria-hidden="true">' + g + '</svg>';
  };
  // 技のきらめき（40〜）：仲間の技が当たった所から、しるしが飛び出す
  X.burst = function (box, c, lv) {
    var k = parts(lv)[4]; if (k == null || T.still) return; var z = c[2] * 0.13;
    for (var i = 0; i < 7; i++) (function (i) { var a = (i / 7 * 2 + 0.1) * Math.PI, d = document.createElement('i'); d.className = 'nbx'; d.style.cssText = 'left:' + (c[0] - z) + 'px;top:' + (c[1] - z) + 'px;width:' + z * 2 + 'px;height:' + z * 2 + 'px'; d.innerHTML = '<svg viewBox="-1.200 -1.200 2.400 2.400">' + mo(k, 0, 0, 1) + '</svg>'; box.appendChild(d); var x = Math.cos(a) * c[2] * 0.62, y = Math.sin(a) * c[2] * 0.5; T.anim(d, [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'translate(' + x + 'px,' + y + 'px) scale(1.1)', opacity: 1, offset: 0.55 }, { transform: 'translate(' + x * 1.25 + 'px,' + (y + c[2] * 0.3) + 'px) scale(.5)', opacity: 0 }], 800).then(function () { d.remove(); }); })(i);
  };
  var HIT = '<svg class="nbh" viewBox="-1.100 -1.100 2.200 2.200" aria-hidden="true"><path d="M0-1 .25-.4 .8-.7 .5-.12 1 .2 .4 .25 .4 .9 0 .45-.5 .85-.35 .2-1 .1-.45-.2-.7-.8-.2-.45Z"/></svg>';
  // くらべる絵。o＝{ d: diff の答え, a: 攻める子の絵, at: 攻撃の絵, flip, f: 相手の絵, fk: たおれた絵, bg, an: 攻める子の名前, fn: 相手の名前 }
  X.vs = function (o) {
    var d = o.d, row = function (t, n, c) { return '<div class="nbn ' + c + '"><b>' + t + '</b><span>' + HIT.repeat(n) + '</span><em>' + n + '<small>かい</small></em></div>'; };
    return '<div class="nbv" style="background-image:url(' + o.bg + ')"><img class="me' + (o.flip ? ' flip' : '') + '" src="' + o.a + '" alt=""><img class="fo" src="' + o.f + '" alt=""></div><div class="nbt">' + o.fn + '<small>（レベル' + d.flv + '）</small>を<wbr><span style="white-space:nowrap">「' + d.m.name + '」</span>で<wbr>たおすまで</div>' + row('レベル' + d.from, d.a, 'old') + row('今', d.b, 'now');
  };
  // vs の動き。とばしても（閉じても）よい。2.5秒ほど
  X.play = async function (box, o, snd) {
    var q = function (x) { return box.querySelector(x); }, all = function (x) { return [].slice.call(box.querySelectorAll(x)); }, live = function () { return box.isConnected; }, d = o.d, me = q('.me'), fo = q('.fo'), dx = o.flip ? -1 : 1;
    var A = all('.old .nbh'), B = all('.now .nbh'), N = [q('.old em'), q('.now em')]; A.concat(B, N).forEach(function (x) { x.style.opacity = 0; }); if (!T.still) await T.wait(250);
    for (var i = 0; i < A.length; i++) { if (!live()) return; A[i].style.opacity = 1; T.anim(A[i], [{ transform: 'scale(.4)' }, { transform: 'none' }], 90); await T.wait(90); } N[0].style.opacity = 1; await T.wait(260);
    for (i = 0; i < B.length; i++) {
      if (!live()) return; me.src = o.at; snd(i === B.length - 1 ? 'big' : 'hit'); T.anim(me, [{ translate: '0' }, { translate: '55%' }, { translate: '0' }], 300); await T.wait(130); if (!live()) return; B[i].style.opacity = 1; T.anim(B[i], [{ transform: 'scale(2)' }, { transform: 'none' }], 160); T.anim(fo, [0, 7, -6, 0].map(function (v) { return { translate: v + '%' }; }), 170); await T.wait(210); me.src = o.a;
    }
    if (!live()) return; fo.src = o.fk; N[1].style.opacity = 1; T.anim(N[1], [{ transform: 'scale(2.200)' }, { transform: 'none' }], 280); snd('friend'); T.anim(me, [{ translate: '0' }, { translate: '0 -14%' }, { translate: '0' }], 380);
  };
  // 10ごとの絵：仲間と、増えたかざり・9つのそろい
  X.show = function (lv, img) {
    var t = ten(lv), w = part(t), o = parts(lv), h = Math.min(9, Math.floor(lv / 100)); for (var p = 1, l = ''; p <= 9; p++) l += '<i class="' + (p <= t % 10 ? 'on' : p === t % 10 + 1 ? 'nx' : '') + (w && p === w.p ? ' new' : '') + '">' + (p <= t % 10 + 1 ? X.icon(p, h, p <= t % 10) : '？') + '</i>';
    return '<div class="nbs">' + X.wrap(lv, img) + '</div><div class="nbl">' + l + '</div>';
  };
  // 影から光って出る。5秒まで
  X.come = async function (box, lv, snd) {
    var w = part(ten(lv)), g = [].slice.call(box.querySelectorAll('.nbp[data-p="' + (w && w.p) + '"]')), ic = box.querySelector('.nbl .new svg'), wr = box.querySelector('.nbw'), im = box.querySelector('.nbw img'); var od = w && parts(lv - 10)[w.p], F = w && (BACK[w.p] || FRONT[w.p]); g.forEach(function (x) { if (od == null) x.style.opacity = 0; else x.innerHTML = F(od); });   // 100から先は、前の形から替わる
    if (ic) ic.classList.add('of');
    if (!T.still) await T.wait(500); if (!box.isConnected) return; snd('charge'); await T.anim(im, [{ filter: 'brightness(1)' }, { filter: 'brightness(3.500)' }], 700, { easing: 'ease-in' }); if (!box.isConnected) return;
    snd('friend'); g.forEach(function (x) { x.style.opacity = ''; x.innerHTML = F(w.k); T.anim(x, [{ opacity: 0 }, { opacity: 1 }], 500); }); T.anim(im, [{ filter: 'brightness(3.500)' }, { filter: 'brightness(1)' }], 600); if (w && w.p === 4) X.burst(wr, [wr.clientWidth / 2, wr.clientHeight / 2, wr.clientWidth * 1.1], lv); if (ic) { ic.classList.remove('of'); T.anim(ic, [{ transform: 'scale(1.900)' }, { transform: 'none' }], 450); }
  };
  var CSS = '.ov>.panel.nbo:has(>.vb)>.ah{padding:0;min-height:0}.nbo .ah>b:first-child{display:block;padding:8px 52px}.nbd{position:absolute;inset:0;pointer-events:none;z-index:2}.nbd.ura{z-index:-1}.nbd svg{width:100%;height:100%;display:block;overflow:visible}.nbf{animation:nbf 2.7s linear infinite}@keyframes nbf{0%,100%{opacity:.25;transform:translateY(3px)}50%{opacity:1;transform:translateY(-3px)}}.nbb{animation:nbb 1.6s ease-in-out infinite alternate}@keyframes nbb{from{transform:translateY(-4px)}to{transform:translateY(4px)}}.nbr{animation:nbr 24s linear infinite}@keyframes nbr{to{transform:rotate(360deg)}}.still .nbd *,.paused .nbd *{animation:none}.u[data-out="1"] .nbd{display:none}'
    + '.nbx{position:absolute;z-index:6;pointer-events:none}.nbx svg{width:100%;height:100%;display:block}.nbw{position:relative;z-index:0;width:min(50vw,34vh,270px);aspect-ratio:1}.nbw>img{position:relative;width:100%;height:100%;object-fit:contain;display:block}.nbs{display:grid;place-items:center;padding:40px 0 30px;margin:6px 0 10px;border-radius:16px;overflow:hidden;background:#2f2a5c}'
    + '.nbl{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:5px;max-width:560px;margin:0 auto 10px}.nbl i{aspect-ratio:1;display:grid;place-items:center;border:2px dashed #b8ab90;border-radius:10px;background:#efe6d2;color:#8d8068;font-style:normal;font-size:18px}.nbl i.on{border:2px solid #c99a2e;background:#3b356e}.nbl i.new{outline:3px solid #ffc93c}.nbi{width:84%;height:84%;display:block;overflow:visible}.nbi.of{filter:brightness(0);opacity:.55}.nbl .on .nbi.of{opacity:.9}'
    + '.nbv{position:relative;display:flex;justify-content:space-around;align-items:flex-end;height:min(27vh,210px);margin:8px 0;border-radius:14px;overflow:hidden;background-size:cover;background-position:50% 80%}.nbv img{height:88%;aspect-ratio:1;object-fit:contain;margin-bottom:5px}.nbv .me.flip{transform:scaleX(-1)}.nbt{font-size:18px;margin:4px 0}.nbn{display:grid;grid-template-columns:5.2em minmax(0,1fr) 3.2em;align-items:center;gap:8px;max-width:480px;margin:4px auto;padding:4px 10px;border-radius:12px;background:#ece3d0}.nbn b{font-size:17px;text-align:left;white-space:nowrap}.nbn span{display:flex;gap:3px}.nbn em{white-space:nowrap;font-style:normal;font-size:24px;font-weight:800}.nbn small{font-size:15px}.nbn.now{background:#ffe48a;outline:3px solid #e0a51e}.nbh{width:30px;height:30px}.nbh path{fill:#8d8475;stroke:#5a5346;stroke-width:.12}.now .nbh path{fill:#ff7a2c;stroke:#8a2c08}.nbq{display:flex;align-items:center;justify-content:center;gap:8px;font-size:17px}.nbq .nbi{width:38px;height:38px;flex:none}.nbk{font-size:18px;margin:4px 0}.nbk b{color:#a8480c}@media(max-height:560px){.nbo .ah>b:first-child{padding:2px 52px}.nbo.panel{padding-top:6px;padding-bottom:6px}.nbo .ah{margin-bottom:6px!important}.nbw{width:29vh}.nbk{margin:0}.nbl{margin-bottom:2px!important}.nbt{margin:0}.nbs{padding:22px 0 18px;margin:2px 0 6px}.nbv{height:22vh;margin:3px 0}.nbn{margin:3px auto;padding:2px 10px}.nbl{max-width:400px}}';
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
})(typeof window === 'undefined' ? globalThis : window);
