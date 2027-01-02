// おぼえた表（A4）：漢字・ひらがな・計算の種類が、今どこまで来たかの一覧（本人 2026-12-29「何をマスターしたか、シートで分かるように」）。数えるのは fuku.js の sheet、紙の部品は a4.js
// しるし：濃いマスに白い字＝マスター（別の日に3回）、●＝できた回数（1〜2）、点なしの枠＝れんしゅう中、うすい字＝これから。白黒の紙でも見分けられるように、形と濃さで分ける
(function (root) {
  'use strict';
  var DARK = '#2b2340', SOFT = '#c9c0b2';
  function top(x) { return x.b >= 3; }
  function cell(P, x, y, w, h, c, ruby) {
    var K = root.A4.kit, t = top(c), on = c.b >= 0; P.box(x + 2, y + 2, w - 4, h - 4, { f: t ? DARK : '#fff', s: on ? DARK : '#e2d8c5', lw: c.now ? 9 : on ? 3 : 2, r: 8 });
    P.text(c.k, x, y + (h - w) / 2 - 1, w, w * 0.56, { al: 'c', b: on, c: t ? '#fff' : on ? DARK : SOFT, noruby: true });
    if (on && !t) for (var i = 0; i < c.b; i++) { P.g.beginPath(); P.g.arc(x + w / 2 + (i - (c.b - 1) / 2) * 15, y + h - 13, 5, 0, 7); P.g.fillStyle = DARK; P.g.fill(); }
    if (t) { P.g.fillStyle = '#fff'; P.text('★', x, y + h - 27, w, 15, { al: 'c', c: '#fff', noruby: true }); }
  }
  async function grid(P, l, n) { var K = root.A4.kit, w = K.IW / n, h = w * 1.18; for (var i = 0; i < l.length; i += n) await P.put(h, function (y) { l.slice(i, i + n).forEach(function (c, j) { cell(P, K.L + j * w, y, w, h, c); }); }); }
  async function draw(P, D) {
    var K = root.A4.kit, L = K.L, IW = K.IW; await P.head('おぼえた表', '自分の力で、別の日に3回できたらマスターです。', 300);
    var B = []; if (D.kj.length) B.push(['マスターした漢字', D.kjTop, '字'], ['練習中の漢字', D.kjGo, '字']); if (D.kn.length) B.push(['ひらがな', D.knTop, '字']); if (D.ma.length) B.push(['計算の種類', D.maTop, 'こ']);
    if (B.length) { var bw = (IW - 16 * (B.length - 1)) / B.length; await P.put(166, function (y) { B.forEach(function (b, i) { var x = L + i * (bw + 16); P.box(x, y, bw, 150, { f: '#fff6df', s: K.LINE }); P.text(b[0], x, y + 10, bw, 26, { al: 'c' }); P.text(b[1] + b[2], x, y + 66, bw, 50, { al: 'c', b: 1, noruby: true }); }); }); }
    if (D.now.length) { var t = '今日マスターした字：' + D.now.join('・'), h = P.high(t, IW, 36, { b: 1 }); await P.put(h + 6, function (y) { P.text(t, L, y, IW, 36, { b: 1, c: K.GO }); }); }
    // しるしの説明
    await P.put(84, function (y) { var x = L; [[{ k: '字', b: 3 }, 'マスター'], [{ k: '字', b: 2 }, 'あと1回'], [{ k: '字', b: 1 }, 'あと2回'], [{ k: '字', b: 0 }, '練習中'], [{ k: '字', b: -1 }, 'これから'], [{ k: '字', b: 1, now: 1 }, '太い枠＝今日 進んだ']].forEach(function (m) { cell(P, x, y + 6, 56, 66, m[0]); P.text(m[1], x + 62, y + 14, 420, 26, { c: K.SUB }); x += 62 + P.wide + 30; }); });
    if (D.ma.length) {
      await P.head('計算', '', 160);
      for (var m of D.ma) await P.put(62, function (y) {
        P.text(m.n, L, y + 4, IW * 0.5, 30); for (var i = 0; i < 3; i++) { P.g.beginPath(); P.g.arc(L + IW * 0.55 + i * 46, y + 32, 15, 0, 7); P.g.lineWidth = 3; P.g.strokeStyle = DARK; P.g.fillStyle = i < m.b ? DARK : '#fff'; P.g.fill(); P.g.stroke(); }
        P.text(top(m) ? '★ マスター' : m.b > 0 ? 'あと' + (3 - m.b) + '回' : '練習中', L + IW * 0.66, y + 6, IW * 0.18, 28, { b: top(m), c: top(m) ? K.GO : DARK }); var ok = m.l.reduce(function (a, b) { return a + b; }, 0); P.text('最近 ' + m.l.length + '問中 ' + ok + '問', L + IW * 0.82, y + 8, IW * 0.18, 25, { al: 'r', c: K.SUB }); P.line(L, y + 60, L + IW, y + 60, '#e2d8c5');
      });
      if (D.weak.length) { var w = '今、多めに練習している計算：' + D.weak.join('、'), wh = P.high(w, IW, 30); await P.put(wh + 10, function (y) { P.text(w, L, y + 6, IW, 30); }); }
    }
    if ((D.nig || []).length) {   // 1回目に まちがえた物と、いまの段
      await P.head('まちがえた所と、いま', '1回目に まちがえた物は、日をあけて3回できるまで、受ける番に出ます。', 200);
      for (var z of D.nig) await P.put(54, function (y) {
        P.text({ kn: 'ひらがな', kt: 'ことば', ku: '九九' }[z.ty], L, y + 6, IW * 0.14, 25, { c: K.SUB }); P.text(z.n, L + IW * 0.15, y + 3, IW * 0.38, 30, { b: 1, noruby: true }); for (var i = 0; i < 3; i++) { P.g.beginPath(); P.g.arc(L + IW * 0.55 + i * 46, y + 27, 14, 0, 7); P.g.lineWidth = 3; P.g.strokeStyle = DARK; P.g.fillStyle = i < z.b ? DARK : '#fff'; P.g.fill(); P.g.stroke(); }
        P.text(top(z) ? '★ マスター' : z.b > 0 ? 'あと' + (3 - z.b) + '回' : '練習中', L + IW * 0.66, y + 4, IW * 0.16, 27, { b: top(z), c: top(z) ? K.GO : DARK }); P.text('まちがい ' + z.m + '回', L + IW * 0.82, y + 6, IW * 0.18, 25, { al: 'r', c: K.SUB }); P.line(L, y + 52, L + IW, y + 52, '#e2d8c5');
      });
    }
    for (var g of D.kj) { await P.head(g.g + '年生で習う漢字', 'マスター ' + g.top + '字／' + g.of + '字', 200); await grid(P, g.l, 20); }
    if (D.kn.length) { await P.head('ひらがな', 'マスター ' + D.knTop + '字／' + D.kn.length + '字', 200); await grid(P, D.kn, 15); }
  }
  async function make(D, o) {
    var K = root.A4.kit, d = D.day.split('-'), P = K.Paper({ ruby: o.ruby, foot: D.day.replace(/-/g, '/'), by: '' }), pages = await P.run(async function (p) { await p.put(64, function (y) { p.text((o.name ? o.name + 'さん　' : '') + +d[1] + '月' + +d[2] + '日', K.L, y, K.IW, 34, { al: 'r', noruby: true }); }); await draw(p, D); });
    return { pages: pages, blob: await K.pdf(pages) };
  }
  // 印刷のボタン。o＝{ name, ruby, get(): fuku.js の sheet }。紙は先に作っておく（iPad は、押してすぐでないと印刷の画面が開かない）
  var url = '';
  function mount(box, o) {
    if (!box) return; box.innerHTML = '<b>おぼえた表（A4）</b><p class="sub">マスターした漢字・ひらがな・計算と、あと何回かの一覧です。</p><div class="row" style="margin:8px 0;flex-wrap:wrap"><button data-ob>表を作る</button><button data-op hidden>印刷する</button></div><div class="a4p"></div>'; var a = box.querySelector('[data-ob]'), p = box.querySelector('[data-op]'), f = null;
    a.addEventListener('click', async function () {
      a.disabled = true; a.textContent = '作っています…'; try {
        var D = await o.get(), v = await make(D, o); if (!a.isConnected) return;   // 作っている間に、別のお子さんへ切りかわった
         var O = root.A4.out; await O.put(v.pages, 'oboe'); if (!a.isConnected) return; f = new File([v.blob], 'おぼえた表_' + D.day + '.pdf', { type: 'application/pdf' }); if (url) URL.revokeObjectURL(url); var q = box.querySelector('.a4p'); q.innerHTML = '';
        v.pages.forEach(function (b, i) { var m = new Image(); m.alt = (i + 1) + 'ページ'; m.src = url = URL.createObjectURL(b); q.appendChild(m); }); p.hidden = false; a.textContent = '作り直す';
      } catch (e) { console.error(e); a.textContent = '作れませんでした。もう一度'; } a.disabled = false;
    });
    p.addEventListener('click', function () { var O = root.A4.out; O.mark(); if (root.navigator.standalone && O.can(f)) O.share(f); else O.paper(f, 'oboe'); });
  }
  root.Oboe = { draw: draw, make: make, mount: mount };
})(this);
