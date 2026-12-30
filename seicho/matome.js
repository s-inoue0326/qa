// 1日のまとめ（2026-12-28、本人依頼「一日の終わりの内容を、開きやすい画像で、夫婦に送る」）。きょうだい全員の今日を、スマホで開いて3秒で分かる縦長の画像1枚にする。
// 作るのは、つけっぱなしのPCが夜に開く /qa/seicho/#auto（page.js）。画像は中継の mtPut で本人のドライブに預け、メールで送るのは別のプログラム（まとめ便.gs）。公開の場所には置かない。
// ・載せるのは：解いた数、やった本とページ、「ほめるなら」（前はできなかったのに、今日は一人でできた物）。きょうだいを比べない（順位・色分けの点数を出さない）
// ・「気にかけてほしいこと」は、全員の中から多くて1つ。無い日は「何もしなくて大丈夫」と書く（親の手間を増やさないため）
(function (root) {
  'use strict';
  var W = 1080, FONT = '"Hiragino Maru Gothic ProN","BIZ UDPGothic","Hiragino Sans","Noto Sans JP","Yu Gothic UI",system-ui,sans-serif', INK = '#1d2433', SUB = '#5b6577', G = '#1f8a4c', YO = '日月火水木金土';
  var SM = { kazu: 'かず', onaji: 'おなじ形', kotoba: 'ことば', ten: '点つなぎ', musubi: '線むすび', meiro: '迷路' }, SJ = { ma: '計算', kk: '国語', ri: '理科', sh: '社会', en: '英語' };
  function no(d) { return Math.floor(Date.parse(d + 'T00:00:00Z') / 864e5); }
  function plain(t) { return String(t == null ? '' : t).replace(/《[^》]*》/g, ''); }
  function cut(t, n) { t = plain(t).trim(); if (t.length > n) t = t.replace(/（[^）]*）$/, ''); return t.length > n ? t.slice(0, n - 1) + '…' : t; }

  // ---- 1人分の今日 ---- x＝{ v: 記録, days: { 日: 1問ごとの記録 }, at: 控えが届いた時こく（'12/28 19:58' の形、この端末なら ''） }、r＝Seicho.make の返り、KB＝kabe.js
  // 解いた数は、答えた問題と書いた字。「べつの もんだい」で飛ばした物・答えていない物・始める所を調べる問題は数えない
  function one(x, r, day, KB) {
    var l = x.days[day] || [], n = 0, os = 0, self = {}, kinds = {}, m = +day.slice(5, 7) + '/' + +day.slice(8), M = KB.make(x.days, day), books = {}, bl = [];
    l.forEach(function (e) { if (e.ts || e.sk || e.b !== 'kj' && e.b !== 'kn' && e.b !== 'sm' && !e.ok && !(e.w || []).length) return; n++; var k = e.b === 'kj' || e.b === 'kn' ? '書いた字' : e.b === 'sm' ? SM[e.st] || 'かず' : e.b === 'pk' ? '紙の問題' : SJ[e.b] || '問題'; if (k) kinds[k] = (kinds[k] || 0) + 1; if (e.os) { os++; return; } if (e.b === 'sm' && e.ok) self[k] = (self[k] || 0) + 1; });
    if (M.now.length) delete kinds['紙の問題'];   // 紙は、半分より多く解いた日に1枚と数える（前の紙の復習を1問しただけの日は「紙の問題 1」と出す）
    M.now.forEach(function (f) { var k = f.book ? plain(f.bk.t).replace(/[ 　]+/g, '') : 'プリント', b = books[k]; if (!b) bl.push(b = books[k] = { t: k, pg: [], n: 0 }); b.n++; if (f.pg && b.pg.indexOf(f.pg) < 0) b.pg.push(f.pg); });
    var ne = (x.v.neL || []).filter(function (e) { return e && e.d === day; })[0] || {};   // 早寝の答え（neru.js）。今朝の答えで、寝たのはゆうべ
    // ほめるなら：今日できるようになった単元が先、次に「前はできなかった→今日は一人で」。同じ物は1つだけ
    var good = [], seen = {}, nn = 0, add = function (t) { t = cut(t, 14); if (t === 'もんだい') { nn++; return; } if (t && !seen[t]) { seen[t] = 1; good.push(t); } };
    r.got.forEach(function (g) { if (g.day === day) add(g.b === 'kj' || g.b === 'kn' ? '「' + g.id + '」の字' : g.name); });
    M.bloom.forEach(function (e) { add(e.q); }); r.back.forEach(function (b) { if (b.day !== day || b.b === 'pk') return; add(b.b === 'kj' || b.b === 'kn' ? '「' + b.t + '」の字' : KB.label({ q: b.t, a: '', pt: b.t }).q); });
    if (nn) good.push('前にまちがえた問題 ' + nn + '問');   // 題名の無い紙の問題は、短い呼び名が「もんだい」になる（kabe.js の label）。それでは伝わらないので、数でまとめる
    var one1 = Object.keys(self).sort(function (a, b) { return self[b] - self[a]; })[0]; if (!good.length && one1) add(one1 + ' ' + self[one1] + '問');   // 小さい子の問題は「前はできなかった」を数えていないので、手助けなしでできた物を出す
    return { name: x.v.hero.name, n: n, os: os, books: bl, paper: M.now.length, kinds: Object.keys(kinds).map(function (k) { return [k, kinds[k]]; }).sort(function (a, b) { return b[1] - a[1]; }), good: good,
      late: !n && !!x.at && x.at.split(' ')[0] !== m ? x.at : '', ne: ne.k || '', chk: ne.c && !ne.v ? 1 : 0, weak: (r.weak || [])[0] || null, may: (r.osu || []).filter(function (u) { return u.may && u.day === day; })[0] || null, dip: r.dips[0] || null };
  }
  // 気にかけてほしいこと。多くて1つ。今夜できること（寝る時こく）が先。勉強の方は土曜だけで、週ごとに子を回す
  function care(K, day) {
    var s = K.filter(function (k) { return k.ne === 'c'; })[0]; if (s) return { t: s.name + 'さんは「ゆうべ布団に入ったのは10時より後」と答えました。', d: '今夜は、少し早めに布団へ誘ってみてください。' };
    // 「教わりながら」の単元が、日をまたいで5問続けて まちがい無しになった日に1回だけ（kiroku.js の teach）
    var m = K.filter(function (k) { return k.may; })[0]; if (m) return { h: '一人でできたかも', t: m.name + 'さんは「' + cut(m.may.name, 16) + '」を、別々の日に、ヒントもまちがいも無しで5問続けて解きました。', d: '今は、一人でできた数に入れていません。一人で解いていたら、Claude にそう伝えてください。次から数に入れます。' };
    if ((no(day) + 4) % 7 !== 6) return null;   // 勉強の話は土曜だけ。毎晩出すと、親の宿題のようになるため
    var l = []; K.forEach(function (k) { if (!k.n) return; if (k.weak && k.weak.bad >= 3) l.push({ t: k.name + 'さんは「' + cut(k.weak.name, 16) + '」を練習中です（最近' + k.weak.of + '問のうち、一人でできたのは' + (k.weak.of - k.weak.bad) + '問）。', d: 'ゲームがまた出すので、見守るだけで大丈夫です。' }); else if (k.dip) l.push({ t: k.name + 'さんは「' + cut(k.dip.name, 16) + '」を少し忘れかけています。', d: 'また出てくるので、見守るだけで大丈夫です。' }); });
    return l.length ? l[Math.floor(no(day) / 7) % l.length] : null;
  }
  // 早寝の抜き打ちチェック（neru.js の c）で、親の返事を待っている分。子どもに見えると抜き打ちにならないので、画像には出さず、本人あてのメールの字だけに出す
  var NE = { a: '9時より前', b: '9時から10時の間', c: '10時より後' };
  function check(K) { return K.filter(function (k) { return k.chk && NE[k.ne]; }).map(function (k) { return k.name + 'さんは「ゆうべ布団に入ったのは' + NE[k.ne] + '」と答えました。合っていますか？'; }).join('\n'); }
  // メールの字だけの部分（画像が出ない時も、これで分かる）
  function ok(K) { return !K.some(function (k) { return k.n; }) ? '今日の記録はありません。遊んでいなければ、このままで大丈夫です。' : K.some(function (k) { return k.late; }) ? '届いた分では、気になることはありません。' : '今日は、何もしなくて大丈夫です。'; }
  function text(K, c, day) { return K.map(function (k) { return k.name + 'さん：' + (k.n ? k.n + '問' + (k.os ? '（うち、おうちの人と一緒に ' + k.os + '問）' : '') + (k.paper ? '、紙' + k.paper + '枚' : '') + (k.good.length ? '。ほめるなら（今日、一人でできた）' + k.good.slice(0, 3).join('、') : '') : '今日の記録はありません' + (k.late ? '（' + k.late + ' まで届いています）' : '')); }).concat([c ? (c.h || '気にかけてほしいこと') + '：' + c.t + c.d : ok(K)]).join('\n'); }

  // ---- 絵 ----
  var g;
  function font(z) { g.font = '700 ' + z + 'px ' + FONT; }
  function wide(t, z) { font(z); return g.measureText(t).width; }
  function put(t, x, y, z, c, al) { font(z); g.textAlign = al || 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = c || INK; g.fillText(t, x, y); }
  function fit(t, w, z) { var a = wide(t, z); return a > w ? Math.floor(z * w / a) : z; }
  function box(x, y, w, h, r, f, s, lw) { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = lw || 3; g.stroke(); } }
  // 行に分ける。行の頭に「、。）」などが来ないようにする
  function wrap(t, w, z) { font(z); var l = [], s = ''; Array.from(t).forEach(function (c) { if (g.measureText(s + c).width > w && !/[、。」）？！…]/.test(c)) { l.push(s); s = c; } else s += c; }); if (s) l.push(s); return l; }
  function flower(x, y, r) { for (var i = 0; i < 6; i++) { g.beginPath(); g.arc(x + Math.cos(i * Math.PI / 3) * r * 0.62, y + Math.sin(i * Math.PI / 3) * r * 0.62, r * 0.42, 0, 7); g.fillStyle = '#f0609a'; g.fill(); } g.beginPath(); g.arc(x, y, r * 0.42, 0, 7); g.fillStyle = '#ffd24a'; g.fill(); }
  async function load(u) { var im = new Image(); im.src = u; try { await im.decode(); return im; } catch (e) { return null; } }
  // 絵のまわりの透明な所を除いて、高さ h・下の線 y に立たせる
  function stand(im, cx, y, h, mw) {
    if (!im) return; var c = document.createElement('canvas'), q = c.getContext('2d'), w = c.width = im.naturalWidth, H = c.height = im.naturalHeight, x0 = w, x1 = 0, y0 = H, y1 = 0; q.drawImage(im, 0, 0); var d = q.getImageData(0, 0, w, H).data;
    for (var j = 0; j < H; j++) for (var i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 20) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
    if (x1 < x0) return; var k = Math.min(h / (y1 - y0 + 1), mw / (x1 - x0 + 1)); g.imageSmoothingQuality = 'high'; g.drawImage(im, x0, y0, x1 - x0 + 1, y1 - y0 + 1, cx - (x1 - x0 + 1) * k / 2, y - (y1 - y0 + 1) * k, (x1 - x0 + 1) * k, (y1 - y0 + 1) * k);
  }
  function chips(l, x, y, w, z, f, c) { var X = x; l.every(function (t) { var q = wide(t, z) + 40; if (X + q > x + w) return X === x ? (box(X, y, w, z + 30, 16, f), put(t, X + 20, y + z + 9, fit(t, w - 40, z), c), false) : false; box(X, y, q, z + 30, 16, f); put(t, X + 20, y + z + 9, z, c); X += q + 14; return true; }); }

  // やった本とページ（1冊1行、2行まで。3冊目からは2行目にまとめる）。紙が無い日は、解いた種類
  function rows(k) {
    if (!k.books.length) return k.kinds.length ? [k.kinds.slice(0, 4).map(function (e) { return e[0] + ' ' + e[1]; }).join('　')] : [];
    var l = k.books.map(function (b) { return b.t + (b.pg.length ? ' ' + b.pg.slice(0, 4).join('・') + (b.pg.length > 4 ? 'ページほか' : '') + (b.pg.length > 4 ? '' : 'ページ') : ' ' + b.n + '枚'); }); return l.length > 2 ? [l[0], l[1] + '　ほか' + (l.length - 2) + '冊'] : l;
  }
  // K＝one の返りの並び、im＝主人公の絵の並び。書きながら高さを決めるので、1回目は測るだけ、2回目に描く
  function paint(K, c, day, im) {
    var y = 0, P = 40, w = W - P * 2; g.fillStyle = '#f4f5f7'; g.fillRect(0, 0, W, 4000);
    put('今日のまとめ', P + 4, 92, 60); put(+day.slice(5, 7) + '月' + +day.slice(8) + '日（' + YO[(no(day) + 4) % 7] + '）', W - P - 4, 90, 42, SUB, 'right'); y = 126;
    K.forEach(function (k, i) {
      var on = k.n > 0, bk = rows(k), up = bk.length > 1 ? 46 : 0, h = !on ? 180 : (k.good.length ? 416 : 240) + up, tx = P + 236, tw = w - 236 - 30; box(P, y, w, h, 34, '#fff', '#dfe3ea', 3); g.save(); if (!on) g.globalAlpha = 0.45; stand(im[i], P + 118, y + (on ? 216 + up / 2 : 156), on ? 206 : 126, 200); g.restore();
      if (!on) { put(k.name + 'さん', tx, y + (k.late ? 60 : 72), fit(k.name + 'さん', tw, 46)); put('今日の記録はありません', tx, y + (k.late ? 112 : 124), 38, SUB); if (k.late) put(k.late + ' まで届いています', tx, y + 154, 34, SUB); y += h + 24; return; }
      put(k.name + 'さん', tx, y + 68, fit(k.name + 'さん', tw, 48));
      var X = tx; [['' + k.n, 64, INK], ['問', 42, SUB]].concat(k.paper ? [[' 紙', 42, SUB], ['' + k.paper, 64, INK], ['枚', 42, SUB]] : []).forEach(function (a) { put(a[0], X, y + 146, a[1], a[2]); X += wide(a[0], a[1]) + 8; });
      bk.forEach(function (t, j) { put(t, tx, y + 204 + j * 46, fit(t, tw, 34), SUB); });
      if (k.good.length) { var Y = y + up + 232; box(P + 24, Y, w - 48, 160, 24, '#e4f5ea'); flower(P + 66, Y + 42, 22); put('ほめるなら', P + 104, Y + 55, 38, G); put('今日、一人でできたもの', P + 322, Y + 54, 32, SUB); chips(k.good.slice(0, 5), P + 48, Y + 76, w - 96, 40, '#fff', INK); }
      y += h + 24;
    });
    if (c) { var l1 = wrap(c.t, w - 72, 42), l2 = wrap(c.d, w - 72, 36), H = 100 + l1.length * 56 + l2.length * 50 + 24; box(P, y, w, H, 34, '#fff3cf', '#f0b400', 5); put(c.h || '気にかけてほしいこと', P + 36, y + 62, 36, '#7a5200'); l1.forEach(function (s, i) { put(s, P + 36, y + 122 + i * 56, 42); }); l2.forEach(function (s, i) { put(s, P + 36, y + 122 + l1.length * 56 + i * 50, 36, SUB); }); y += H; }
    else { var q = K.some(function (k) { return k.n; }), o = ok(K).match(/[^。]+。/g), z = q ? 44 : 38; box(P, y, w, 66 + o.length * 54, 34, q ? '#e4f5ea' : '#e9ecf1'); o.forEach(function (s, i) { put(s, W / 2, y + 75 + i * 54, z, q ? G : SUB, 'center'); }); y += 66 + o.length * 54; }
    return y + P;
  }
  // l＝[{ x, r, pic: 主人公の絵の場所 }] → { jpg: base64, text, n: 合計の問題数 }。だれの記録も無ければ null
  async function make(l, day, KB) {
    if (!l.length) return null; var K = l.map(function (a) { return one(a.x, a.r, day, KB); }), c = care(K, day), im = await Promise.all(l.map(function (a) { return load(a.pic); })), cv = document.createElement('canvas'); cv.width = W; cv.height = 10; g = cv.getContext('2d');
    var h = Math.ceil(paint(K, c, day, [])); cv.height = h; g = cv.getContext('2d'); paint(K, c, day, im); return { jpg: cv.toDataURL('image/jpeg', 0.88).split(',')[1], w: W, h: h, text: text(K, c, day), chk: check(K), n: K.reduce(function (a, k) { return a + k.n; }, 0), kids: K.length };
  }
  var X = { one: one, check: check, care: care, text: text, make: make }; if (typeof module !== 'undefined') module.exports = X; else root.Matome = X;
})(typeof window !== 'undefined' ? window : this);
