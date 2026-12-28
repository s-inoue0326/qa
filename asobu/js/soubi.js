// 装備の画面：主人公のまわりの6つの場所（武器・よろい・かぶと・たて・くつ・おまもり）。押すと、持っている物から選んで替えられる
//   Soubi.make(E).open(k)＝その場所を開いた形で出す。E は mise.js と同じ部品。持ち物・着けかえは core.js の C.has・C.wear（s.hero[種類]）
//   「おすすめを着ける」1回で、持っている物の中のいちばん強い物が全部の場所にそろう（字が読めなくても使えるように）
(function (root) {
  'use strict';
  var SLOT = [['w', '武器', '攻撃'], ['h', 'かぶと', 'MP'], ['a', 'よろい', '守り'], ['s', 'たて', 'ガード'], ['f', 'くつ', '速さ'], ['o', 'おまもり', '属性']];
  // 何も着けていない場所の形（うすい絵）
  var P = { w: 'M52 6l6 6-32 34-9 9-5-5-6 6-4-4 6-6-5-5 9-9z', h: 'M12 40V28a20 20 0 0 1 40 0v12h6v8H6v-8zM29 10h6v24h-6z', a: 'M20 8l-14 8 5 16 7-3v27h28V29l7 3 5-16-14-8a12 9 0 0 1-24 0z', s: 'M32 5l24 7v20c0 14-11 22-24 28C19 54 8 46 8 32V12z', f: 'M18 6h20v32l18 8v12H18z', o: 'M22 18L32 4l10 14h6v40H16V18z' };
  var CSS = '.sbw{max-width:760px;margin:0 auto;display:grid;gap:12px}.sbg{display:grid;grid-template-columns:1fr 1.25fr 1fr;grid-template-rows:repeat(3,auto);gap:10px;align-items:stretch}.sbh{grid-area:1/2/4/3;position:relative;border:3px solid #2b2340;border-radius:20px;background:radial-gradient(circle at 50% 40%,#fff9d8,#ffd98a 70%);display:grid;place-items:end center;overflow:hidden;min-height:250px}.sbh img{width:142%;max-width:none;height:96%;object-fit:contain;position:absolute;bottom:2%;left:-37%}'
    + '.sbs{position:relative;display:grid;justify-items:center;align-content:center;gap:1px;min-height:112px;min-width:0;padding:6px 4px;background:#fffaf0;border:3px solid #b9ad97;border-radius:18px;font-size:16px;line-height:1.200}.sbs.on{border-color:#ff8a1c;background:#fff0c2;box-shadow:0 0 0 3px #ffb84d}.sbs img,.sbs svg{width:min(78px,72%);aspect-ratio:1;object-fit:contain}.sbs svg{fill:#ddd2bd;padding:9px;box-sizing:border-box}.sbs b{font-size:17px;white-space:nowrap}.sbl .nm2{word-break:keep-all;overflow-wrap:anywhere;font-size:14px;letter-spacing:-.03em}.ef{white-space:nowrap}.sbh #osu{position:absolute;left:50%;transform:translateX(-50%);top:10px;white-space:nowrap;min-height:56px;font-size:20px;padding:6px 14px;box-shadow:0 0 0 4px #fff,0 6px 0 4px #a85a00}.sbfly{position:fixed;z-index:9;pointer-events:none;object-fit:contain}.sbs.nw::after,.sbl .up::after{content:"";position:absolute;right:4px;top:4px;width:16px;height:16px;border-radius:50%;background:#e8392c;border:2px solid #fff}'
    + '.ef{font-size:14px;font-weight:800;color:#fff;border-radius:11px;padding:0 9px;line-height:22px;background:#c9402c}.ef.a{background:#3a7d4f}.ef.h{background:#2f6fd8}.ef.s{background:#6a4fc0}.ef.f{background:#c07a12}.ef.o{background:#b13a7a}'
    + '.sbl{display:grid;grid-template-columns:repeat(auto-fill,minmax(124px,1fr));gap:10px}.sbl .msi img{width:84px;height:84px}.sbl .ef{display:inline-block}.sbt{display:flex;align-items:center;gap:10px;font-size:20px;font-weight:800}.sbt .grow{flex:1}.sbt button{min-height:52px;font-size:19px;white-space:nowrap}.sbn{grid-column:1/-1;text-align:center;font-size:18px;padding:16px;background:#fffaf0;border:3px dashed #b9ad97;border-radius:16px}'
    + '@media(max-width:480px){.sbg{gap:7px}.sbs{min-height:88px;font-size:14px;padding:3px}.sbs img,.sbs svg{width:50px}.sbs b{font-size:15px}.sbs .ef{font-size:12px;padding:0 6px;line-height:20px}.sbh{min-height:210px}.sbl{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.sbl .msi img{width:66px;height:66px}.sbl .nm2{font-size:13px}.sbl .ef{font-size:13px;padding:0 5px}.sbh #osu{font-size:15px;padding:4px 7px;min-height:50px}.sbt{font-size:17px;margin:-4px 0 -8px}.sbt{font-size:18px}.sbt button{font-size:17px;padding:4px 10px}}'
    + '@media(min-width:900px),(max-height:480px) and (min-width:560px){.sbw{max-width:1080px;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);align-items:start}}@media(max-height:480px) and (min-width:560px){.sbg{gap:6px}.sbs{min-height:82px;font-size:12px;padding:3px}.sbs img,.sbs svg{width:46px}.sbs b{font-size:13px}.sbs .ef{font-size:11px;line-height:17px;padding:0 5px}.sbh{min-height:0}.sbl{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.sbl .msi img{width:52px;height:52px}.sbl .nm2{font-size:13px}.sbl .ef{font-size:12px;padding:0 4px;line-height:18px}.sbh #osu{font-size:14px;padding:4px 6px;min-height:46px;top:8px}.sbt{font-size:15px}.sbt button{min-height:44px;font-size:15px;padding:2px 8px}}';
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  function make(E) {
    var C = E.C, R = E.R, M = {}, at = 'w';
    function pic(it) { return (E.ART.item[it.k] || E.ART.item.a).replace('{id}', it.id); }
    function it(k) { var id = E.s().hero[k]; return id ? GameRules.find(R.items, id) : null; }
    function own(k) { return C.items(k).filter(function (x) { return C.has(E.s(), x.id); }); }
    function best(k) { return C.best(E.s(), k); }
    function up(k) { var b = best(k); return b && C.power(E.s(), b) > C.power(E.s(), it(k)) ? b : null; }   // もっと強い物を持っている時だけ、それ
    // 効き目の札。場所ごとに1つだけ
    function ef(x) { var k = x.k, v = C.val(E.s(), x), t = k === 'w' ? 'こうげき＋' + v : k === 'a' ? 'ぼうぎょ＋' + v : k === 'h' ? 'MP＋' + v : k === 'f' ? 'すばやさ＋' + v : k === 's' ? 'ガード＋' + v + '%' : E.blk(x.res) + 'に強い'; return '<span class="ef ' + k + '">' + t + '</span>'; }
    M.ef = ef; M.pic = pic;
    M.open = function (k) {
      var s = E.s(), h = E.hero(); at = k || at; var l = own(at).sort(function (a, b) { return C.power(s, b) - C.power(s, a); }), top = up(at), now = it(at), more = SLOT.some(function (z) { return up(z[0]); });
      var sc = E.$('.sbw') && E.$('.scr'), y = sc ? sc.scrollTop : 0; E.show('<div class="top"><div class="me shn">装備</div>' + E.BK + '</div><div class="scr"><div class="in2 sbw"><div class="sbg"><div class="sbh"><img src="' + (h.stand || h.idle) + '" alt="">' + (more ? '<button class="go" id="osu" data-yo="いちばん つよいのを つける">✨ おすすめ</button>' : '') + '</div>' + SLOT.map(function (z, i) {
        var x = it(z[0]), none = !x || x.id === 'w0'; return '<button class="sbs' + (z[0] === at ? ' on' : '') + (up(z[0]) ? ' nw' : '') + '" data-z="' + z[0] + '" style="grid-area:' + ((i >> 1) + 1) + '/' + (i % 2 ? 3 : 1) + '">' + (none ? '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="' + P[z[0]] + '"/></svg>' : '<img src="' + pic(x) + '" alt="">') + '<b>' + z[1] + '</b>' + (none ? '' : ef(x)) + '</button>'; }).join('') + '</div>'
        + '<div class="sbw" style="grid-template-columns:minmax(0,1fr);margin:0;width:100%"><div class="sbt"><span class="grow">' + SLOT.filter(function (z) { return z[0] === at; })[0][1] + '</span>' + '</div><div class="sbl">' + (l.length ? l.map(function (x) { return '<button class="msi' + (now && now.id === x.id ? ' use' : '') + (top && top.id === x.id ? ' up' : '') + '" data-i="' + x.id + '">' + (x.id === 'w0' ? '<svg viewBox="0 0 64 64" width="84" height="84" fill="#ddd2bd"><path d="' + P.w + '"/></svg>' : '<img src="' + pic(x) + '" alt="">') + '<span class="nm2">' + x.name.replace(/ノ|ワラ/, '$&<wbr>') + '</span>' + ef(x) + '</button>'; }).join('') : '<div class="sbn">まだ持っていないよ。<br>' + (at === 'f' || at === 'o' ? '道具屋さん' : '武器とよろいの店') + 'で買えるよ。</div>') + '</div></div></div></div>');
      if (y) E.$('.scr').scrollTop = y;
      E.on('#bk', function () { E.back(); });
      E.on('[data-z]', function (b) { M.open(b.dataset.z); Yomi.say(SLOT.filter(function (z) { return z[0] === b.dataset.z; })[0][1]); });
      E.on('[data-i]', function (b) { var x = GameRules.find(R.items, b.dataset.i); if (now && now.id === x.id || !C.wear(E.s(), x)) return Yomi.say(x.name); done([at], 'get', x.name + 'を つけた。'); });
      E.on('#osu', function () { done(SLOT.map(function (z) { return z[0]; }).filter(function (k) { var b = up(k); return b && C.wear(E.s(), b); }), 'win', 'いちばん つよい そうびに なった。'); });
    };
    // 着けた後：保存→（女の子は）絵を作り直す→画面を出し直す→着けた物が主人公へ飛び、よろこぶ
    async function done(ks, snd, say) {
      var me = E.at(); E.play(snd); await E.save(); await E.dressUp(); if (E.at() !== me) return;
      M.open(at); Yomi.say(say); var h = E.$('.sbh img'), H = E.hero(), still = h.src; if (H.joy) { h.src = H.joy; setTimeout(function () { if (h.isConnected) h.src = still; }, 1400); }
      if (E.T.still) return; var t = E.$('.sbh').getBoundingClientRect();
      ks.forEach(function (k, i) { var b = E.$('.sbs[data-z="' + k + '"] img'); if (!b) return; var f = b.getBoundingClientRect(), c = b.cloneNode(); c.className = 'sbfly'; c.style.cssText = 'left:' + f.left + 'px;top:' + f.top + 'px;width:' + f.width + 'px;height:' + f.height + 'px'; E.$('.sbw').appendChild(c);
        c.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + (t.left + t.width / 2 - f.left - f.width / 2) + 'px,' + (t.top + t.height * .62 - f.top - f.height / 2) + 'px) scale(.6)', opacity: .2 }], { duration: 420, delay: i * 90, easing: 'ease-in', fill: 'both' }).onfinish = function () { c.remove(); }; });
      E.T.anim(h, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.6)', offset: .5 }, { filter: 'none' }], 500 + ks.length * 90);
    }
    return M;
  }
  root.Soubi = { make: make, SLOT: SLOT };
})(this);
