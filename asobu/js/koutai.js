// 戦いの中で、仲間を交代する（本人 2026-12-31「バトル中に仲間のモンスターを変更できるように。それもわかりやすく」）
//   btn() 仲間の札の角の「交代」。札ごと押せる。この相手に強い子がいる時は、その子の顔が出て光る／pick() だれと替わるかを選ぶ画面／demo() 短い動く見本「押す → 子を選ぶ → 入れかわる」／iri() 入れかわりの動き
// 計算と決まりは core.js の C.swap…（番も問題の数も使わない）。README「戦いの中の交代」
(function (root) {
  'use strict';
  var TE = 'img/shizu/yubi.webp', STAR = 'img/chu/hoshi_on.webp', NP = 6;   // NP＝1画面に出す数
  var YA = '<svg class="ko-y" viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="#2b2340" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18H36M28 9L37 18L28 26"/><path d="M39 32H12M20 23L11 32L20 41"/></g><g fill="none" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"><path stroke="#ffe14d" d="M9 18H36M28 9L37 18L28 26"/><path stroke="#8ff0c8" d="M39 32H12M20 23L11 32L20 41"/></g></svg>';
  var CSS = '.ko-b{position:absolute;z-index:9;display:flex;align-items:center;gap:3px;min-width:48px;min-height:46px;height:46px;padding:0 9px 0 5px;border-radius:23px;background:#2f6fd8;color:#fff;border:3px solid #fff;box-shadow:0 0 0 3px #2b2340;font-size:17px;font-weight:800;line-height:1;white-space:nowrap}.ko-b .ko-y{width:34px;height:34px;flex:none}.ko-b>img{width:42px;height:42px;flex:none;object-fit:contain;margin:-6px -2px 0 0}.ko-b>img.fl{transform:scaleX(-1)}.ko-b.tip{background:#ff7a1a;animation:ko-p .9s ease-in-out infinite alternate}@keyframes ko-p{to{box-shadow:0 0 0 3px #2b2340,0 0 0 10px rgba(255,225,77,.75)}}.still .ko-b.tip{animation:none;box-shadow:0 0 0 3px #2b2340,0 0 0 7px #ffe14d}'
    + '.plate.ko-on{cursor:pointer;border-color:#2f6fd8}@media(max-width:480px),(max-height:480px) and (orientation:landscape){.ko-b>span{display:none}.ko-b{padding:0 4px}.ko-b.tip{padding:0 4px;min-width:52px;justify-content:center}.ko-b.tip>img{margin:-6px 0 0}.ko-b .ko-y{width:32px;height:32px}.ko-b.tip .ko-y{position:absolute;right:-9px;top:-10px;width:28px;height:28px}.ko-d .ko-b>span{display:inline}.ko-d .ko-b.tip .ko-y{position:static;width:34px;height:34px}}'
    + '.panel.ko{width:min(100%,680px);max-width:none;display:flex;flex-direction:column;gap:10px;max-height:100%;overflow:auto}.ko-h{display:flex;align-items:center;justify-content:center;gap:10px;font-size:22px;font-weight:800;line-height:1.3}.ko-h img{width:64px;height:64px;object-fit:contain;flex:none}.ko-h .fl,.ko-c .fl{transform:scaleX(-1)}.ko-c .kz,.ko-b>.kz{transform:scale(-1.6,1.6)!important;transform-origin:50% 96%}.ko-b.tk-on{z-index:9}.ko-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}'
    + '.ko-c{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;padding:26px 6px 8px;min-height:0;border-radius:18px;background:#fffaf0;font-size:17px;line-height:1.2}.ko-c.up{background:#ffe9b8;border-color:#e0672b}.ko-c>img{width:min(100%,150px);height:min(24vw,136px);margin:-14px 0 -6px;object-fit:contain;object-position:50% 100%}.ko-c .nm3{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:800}.ko-c .bar{width:88%;height:11px}.ko-e{position:absolute;left:50%;top:-4px;transform:translateX(-50%);display:flex;align-items:center;gap:2px;font-size:15px;font-weight:800;font-style:normal;line-height:1.4;padding:1px 10px;border-radius:11px;border:2px solid var(--line);white-space:nowrap;background:#ff7a1a;color:#fff;text-shadow:0 1px 0 #8a3500}.ko-e.dn{background:#c9d3e6;color:#33415e;text-shadow:none}.ko-e img{width:22px;height:22px;object-fit:contain}'
    + '.ko-f{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}@media(max-width:480px){.ko-g{gap:12px 7px}.ko-c{font-size:14px;padding:22px 3px 6px}.ko-e{font-size:12px;padding:1px 6px}.ko-h{font-size:18px}.ko-h img{width:48px;height:48px}.ko-f{flex-wrap:nowrap;gap:8px}.ko-f button{font-size:16px;padding:4px 10px}}'
    + '@media(max-height:480px) and (orientation:landscape){.panel.ko{gap:5px;width:min(100%,760px);padding:6px 12px}.ko-h{font-size:17px;gap:6px}.ko-h img{width:36px;height:36px}.ko-g{grid-template-columns:repeat(6,minmax(0,1fr));gap:7px}.ko-c{padding:22px 2px 5px;font-size:13px}.ko-c>img{height:min(27vh,104px)}.ko-e{font-size:11px;padding:1px 5px}.ko-f button{min-height:44px;font-size:16px;padding:2px 16px}}'
    + '.ko-d{position:absolute;inset:0;z-index:14;display:grid;place-items:center;background:rgba(24,12,46,.55);cursor:pointer}.ko-d>div{position:relative;width:min(94%,460px);aspect-ratio:2/1;max-height:92%;border:5px solid #fff;border-radius:22px;overflow:hidden;background-size:cover;background-position:50% 100%;box-shadow:0 0 0 4px #2b2340}.ko-d .m{position:absolute;object-fit:contain;object-position:50% 100%}.ko-d .fl{scale:-1 1}.ko-d .fl.kz{scale:-1.6 1.6;transform-origin:50% 96%}.ko-d .p,.ko-d .n{left:12%;bottom:5%;width:36%;height:64%}.ko-d .n{opacity:0}.ko-d .f{right:6%;bottom:5%;width:36%;height:68%}.ko-d .s{right:-2%;bottom:-3%;width:52%;height:98%;opacity:0}.ko-d .ko-b{left:14%;top:9%;font-size:17px;gap:3px;padding:0 9px 0 5px;animation:none;pointer-events:none}.ko-d .te{width:18%;left:25%;top:22%}';
  if (root.document) { var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }

  // E＝{ s(), C, el, on, esc, play, friendArt, blk, mise()（HPの棒などは ui.js の形） }、T＝時計
  function make(E, T) {
    var M = {}, C = E.C;
    function small() { return !!E.s().small; }
    function word() { return small() ? 'こうたい' : '交代'; }
    function face(id, cls) { var a = E.friendArt(id); return '<img src="' + a.idle + '" alt="" class="' + (cls || '') + (a.flip ? ' fl' : '') + (a.flip && a.st === 1 ? ' kz' : '') + '">'; }   // kz＝四角いブロックの子は、絵の中で小さいので大きくする
    // 仲間の札の右上の角に置く。tip＝すすめる子の番号（無ければ ''）
    M.btn = function (tip) { return E.el('<button class="ko-b' + (tip ? ' tip' : '') + '" data-ic="" data-yo="なかまを こうたい" aria-label="仲間を交代">' + (tip ? face(tip) : '') + YA + '<span>' + word() + '</span></button>'); };
    M.put = function (b, plate) { var w = plate.parentNode.clientWidth, x = plate.offsetLeft + plate.offsetWidth - b.offsetWidth + 6; b.style.left = Math.max(6, Math.min(w - b.offsetWidth - 6, x)) + 'px'; b.style.top = plate.offsetTop - b.offsetHeight + 2 + 'px'; };
    // だれと替わるか。強い子から順に6体ずつ。選んだ番号か null
    M.pick = function (B, foe) {
      return new Promise(function (ok) {
        var s = E.s(), l = C.swapList(s, B), at = 0, k = small(), o = E.el('<div class="ov mid"><div class="panel ko" role="dialog"><div class="ko-h"><img src="' + foe.src + '" alt="" class="' + (foe.flip ? 'fl' : '') + '"><span>' + (k ? 'だれと こうたいする？' : 'だれと交代する？') + '</span>' + '</div><div class="ko-g"></div><div class="ko-f"></div></div></div>');
        function fin(v) { o.remove(); ok(v); }
        function put() {
          o.querySelector('.ko-g').innerHTML = l.slice(at, at + NP).map(function (x) {
            return '<button class="ko-c' + (x.rt > 1 ? ' up' : '') + '" data-id="' + x.id + '" data-ic="" data-yo="' + E.esc(C.nameOf(s, x.id)) + (x.rt > 1 ? '。この あいてに つよい' : x.rt < 1 ? '。この あいてに よわい' : '') + '">' + (x.rt > 1 ? '<i class="ko-e"><img src="' + STAR + '" alt="">' + (k ? 'つよい！' : '強い！') + '</i>' : x.rt < 1 ? '<i class="ko-e dn">▼' + (k ? 'よわい' : '弱い') + '</i>' : '') + face(x.id) + '<span class="nm3">' + E.blk(C.mon(x.id).type) + ' ' + E.esc(C.nameOf(s, x.id)) + '</span><span class="bar' + (x.hp < x.max * 0.35 ? ' low' : '') + '"><i style="width:' + Math.round(x.hp / x.max * 100) + '%"></i></span></button>';
          }).join('');
          o.querySelector('.ko-f').innerHTML = '<button id="kox">' + (k ? 'もどる' : 'もどる') + '</button>' + (l.length > NP ? '<button id="kon" data-ic="🐾">' + (k ? 'ほかの こ' : 'ほかの子') + ' <span class="noruby">' + (Math.floor(at / NP) + 1) + '／' + Math.ceil(l.length / NP) + '</span></button>' : '');
          var t0 = Date.now(); E.on('.ko-c', function (b) { if (Date.now() - t0 > 250) fin(b.dataset.id); }, o); E.on('#kox', function () { fin(null); }, o); E.on('#kon', function () { at = at + NP < l.length ? at + NP : 0; put(); }, o);   // 前の画面からの続けて押しは数えない
        }
        put(); document.body.appendChild(o);
      });
    };
    // 見本：「交代」を押す → 仲間が入れかわる → 相手に大きく当たる。さわると終わる。a・b＝今の子と替わる子、foe＝相手の絵
    M.demo = async function (ar, a, b, foe) {
      var soft = T.still || E.s().opt.calm, stop = false, V = E.el('<div class="ko-d noruby" role="img" aria-label="なかまを こうたいする みほん"><div style="background-image:' + (ar.style.backgroundImage || '').replace(/"/g, "'") + '"><img class="m s" src="' + STAR + '" alt=""><img class="m f' + (foe.flip ? ' fl' : '') + '" src="' + foe.src + '" alt="">' + face(a, 'm p') + face(b, 'm n') + '<img class="m te" src="' + TE + '" alt=""></div></div>'), D = V.firstChild, $ = function (q) { return D.querySelector(q); }, B2 = M.btn(b);
      D.insertBefore(B2, $('.te')); function live() { return !stop && V.isConnected && ar.isConnected; } V.addEventListener('click', function () { stop = true; V.remove(); }); ar.appendChild(V);
      if (!soft) T.anim($('.te'), [{ transform: 'translate(40%,50%)' }, { transform: 'none', offset: .7 }, { transform: 'none' }], 650, { fill: 'forwards' });
      await T.wait(700); if (!live()) return V.remove(); E.play('tap'); if (!soft) T.anim(B2, [{ transform: 'none' }, { transform: 'scale(.88)' }, { transform: 'none' }], 240); await T.wait(380); if (!live()) return V.remove(); $('.te').remove();
      E.play('dodge'); T.anim($('.p'), soft ? [{ opacity: 1 }, { opacity: 0 }] : [{ translate: '0 0', opacity: 1 }, { translate: '-150% 0', opacity: 1 }], 360, { fill: 'forwards', easing: 'ease-in' }); await T.wait(360); if (!live()) return V.remove();
      T.anim($('.n'), soft ? [{ opacity: 0 }, { opacity: 1 }] : [{ translate: '-150% 0', opacity: 1 }, { translate: '4% -12%', opacity: 1, offset: .7 }, { translate: '0 0', opacity: 1 }], 480, { fill: 'forwards' }); E.play('friend'); await T.wait(900); if (!live()) return V.remove();
      $('.n').src = E.friendArt(b).attack; if (!soft) T.anim($('.n'), [{ translate: '0 0', opacity: 1 }, { translate: '45% 0', opacity: 1 }], 220, { fill: 'forwards' }); await T.wait(200); if (!live()) return V.remove(); $('.f').src = foe.hit || foe.src; E.play('big');
      T.anim($('.s'), soft ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1.12)', offset: .6 }, { opacity: 1, transform: 'none' }], 300, { fill: 'forwards' }); await T.wait(1000); V.remove();
    };
    // 入れかわり：今の子が後ろへ走って出る（out）／新しい子が跳んで入る（iri）
    M.out = function (u) { E.play('dodge'); return T.still ? Promise.resolve() : T.anim(u, [{ transform: 'none' }, { transform: 'translateX(-230%)' }], 380, { fill: 'forwards', easing: 'ease-in' }); };
    M.iri = function (u) { E.play('friend'); return T.still ? Promise.resolve() : T.anim(u, [{ transform: 'translateX(-230%)' }, { transform: 'translate(6%,-16%)', offset: .65 }, { transform: 'none', offset: .85 }, { transform: 'translateY(-6%)', offset: .93 }, { transform: 'none' }], 620); };
    return M;
  }
  root.Koutai = { make: make };
})(typeof window !== 'undefined' ? window : globalThis);
