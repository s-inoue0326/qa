// 壁に貼る紙「のびるビル」。食べさせた宿題の紙1枚（問題集の1ページ）が、ビルの1階になる。1人1日 A4 1枚で、前の日までの階も入るので、毎日貼りかえればよい。
// 見た瞬間に「昨日より のびた」「どの本の どのページをやったか」が分かるための紙。ここで問題は解かせない（問題と答えの一覧も載せない）。
// 点数・まちがいの数・まだできない問題の中身は書かない（きょうだいも見る場所に貼るため）。読むのは kiroku.js の記録（b:'pk'）だけ。
(function (root) {
  'use strict';
  var A4 = root.A4, K4 = A4 && A4.kit, W = 1680, H = 2376, INK = '#2b2340', GO = '#e06a00', FLOORS = 10;   // FLOORS＝1とうの階の数（Claude 案）
  var FLOWER = ['#f0609a', '#8a6be0', '#f08a3c', '#3aa0d8'];
  // 本が分からない紙（プリントなど）の色と絵。問題の形から決める
  var PRINT = { 'math': ['#2a78c8', '#ffd95a', 'けいさん'], 'kanji': ['#d6453d', '#ffe9b8', 'かんじ'], 'other': ['#3a9a68', '#e3f6e8', 'なし'] };
  var EMBLEM = { 'かんじ': '字', 'ことば': 'あ', 'さんすう': '123', 'こくご': '文', 'りか': '🔬', 'しゃかい': '🌏', 'えいご': 'ABC', 'どうぶつ': '🐾', 'のりもの': '🚗', 'ほし': '★', 'はな': '🌼', 'ひと': '☺' };
  var CALC = /^\s*(\d+(?:\.\d+)?)\s*([＋−×÷])\s*(\d+(?:\.\d+)?)\s*(?:(?:の\s*答え)?は[？?]?|＝\s*[□？?]?)?\s*$/;
  function bare(t) { return String(t).replace(/《[^》]*》/g, ''); }
  // 式なら [, 左, 記号, 右]。半角の記号は全角にそろえてから見る
  function calc(t) { return CALC.exec(bare(t).replace(/[+]/g, '＋').replace(/[-–ー]/g, '−').replace(/[x*]/g, '×').replace(/[\/]/g, '÷').replace(/=/g, '＝')); }

  // ---- 記録 → ビルと花 ----
  function used(e) { return e.b === 'pk' && !e.sim && !e.ts && e.q && e.ok; }
  function has(list) { return (list || []).some(used); }
  // ビルを建て始める日。12・3・6・9月の1日に新しい町にする（控えの記録は120日分なので、親の画面とお子さんの画面で同じビルになる長さ）
  function from(day) { var y = +day.slice(0, 4), m = +day.slice(5, 7), s = m - m % 3; if (!s) { s = 12; y--; } return y + '-' + ('0' + s).slice(-2) + '-01'; }
  function kindOf(l) { var n = { 'math': 0, 'kanji': 0, 'other': 0 }; l.forEach(function (e) { n[calc(e.q) ? 'math' : /漢字|かん字|読み|画数/.test(bare(e.q)) && !/[0-9０-９]/.test(e.a) ? 'kanji' : 'other']++; }); return ['math', 'kanji', 'other'].sort(function (a, b) { return n[b] - n[a]; })[0]; }
  // 花に付ける短い言葉。式はそのまま、漢字は「」の中か答え。長い物は題名
  function label(e) { var c = calc(e.q), m = /「([^」]+)」/.exec(bare(e.q)), a = bare(e.a), t; if (c) return c[1] + c[2] + c[3] + '＝' + a; t = m && (/[一-龥]/.test(m[1]) || !/[一-龥]/.test(a)) ? m[1] : a; return t.length <= 6 ? t : e.pt || t; }
  function color(k) { for (var n = 0, i = 0; i < k.length; i++) n = (n * 31 + k.charCodeAt(i)) >>> 0; return n % FLOWER.length; }
  // days＝{ 日: 記録 }。階 floors＝[{ day, bk, pg, t, book }]（その紙の問題を半分より多く解いた日に建つ。残った問題を次の日に解いても、建った日は動かさない）。
  // bloom＝前にまちがえて、今日は1回目に自分でできた問題。garden＝前の日までに咲いた花の色。buds＝今日咲くのを待つ つぼみの数（多くても2。いくつまちがえたかは見せない）
  function make(days, day) {
    var P = {}, S = {}, seq = 0, bloom = [], garden = [], buds = 0; Object.keys(days).filter(function (d) { return d >= from(day) && d <= day; }).sort().forEach(function (d) {
      (days[d] || []).slice().sort(function (a, b) { return a.t - b.t; }).forEach(function (e) {
        if (e.b !== 'pk' || e.sim || e.ts || !e.q) return; var miss = (e.w || []).length > 0, s = S[e.k] = S[e.k] || {}, id = String(e.k).split(':')[0], p = P[id];
        if (miss) { s.miss = d; } else if (e.ok && !e.h && s.miss) { s.miss = ''; if (!s.done) { s.done = 1; if (d === day) bloom.push({ t: label(e), c: color(e.k) }); else garden.push(color(e.k)); } }
        if (!e.ok) return; if (!p) p = P[id] = { l: [], q: {}, n: {} }; if (!p.q[e.k]) { p.q[e.k] = 1; p.l.push(e); (p.n[d] = p.n[d] || { n: 0, at: seq++ }).n++; } if (e.pt) p.t = e.pt; if (e.bk) p.bk = e.bk; if (e.pg) p.pg = e.pg;
      });
    });
    Object.keys(S).forEach(function (k) { if (S[k].miss === day) buds++; });
    var floors = Object.keys(P).map(function (k) { var p = P[k], v = PRINT[kindOf(p.l)], c = 0, d = Object.keys(p.n).filter(function (d) { c += p.n[d].n; return c * 2 > p.l.length; })[0]; return { day: d, at: p.n[d].at, bk: p.bk || { id: '', t: p.t || 'プリント', c: v[0], c2: v[1], s: v[2] }, pg: p.pg || '', t: p.t || 'プリント', book: !!p.bk }; }).sort(function (a, b) { return a.day < b.day ? -1 : a.day > b.day ? 1 : a.at - b.at; });
    var B = []; floors.forEach(function (f) { var b = B[B.length - 1]; if (!b || b.length >= FLOORS) B.push(b = []); b.push(f); });
    return { floors: floors, now: B.pop() || [], old: B, today: floors.filter(function (f) { return f.day === day; }), bloom: bloom.slice(0, 2), garden: garden.slice(-6), buds: Math.min(2, buds) };
  }

  // ---- 絵の部品 ----
  var P, g;
  function mix(c, d, t) { var p = function (s) { return [1, 3, 5].map(function (i) { return parseInt(s.substr(i, 2), 16); }); }, a = p(c), b = p(d); return '#' + a.map(function (v, i) { return ('0' + Math.round(v + (b[i] - v) * t).toString(16)).slice(-2); }).join(''); }
  function dark(c, t) { return mix(c, '#000000', t); }
  function light(c, t) { return mix(c, '#ffffff', t); }
  function text(t, x, y, z, c, al) { g.font = '800 ' + z + 'px ' + K4.FONT; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.fillStyle = c || INK; g.fillText(t, x, y); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; }
  function wide(t, z) { g.font = '800 ' + z + 'px ' + K4.FONT; return g.measureText(t).width; }
  function fit(t, w, z) { return Math.min(z, w / wide(t, 100) * 100); }
  // ふりがな付きの言葉を、箱のまん中に入れる。空白の所だけで行を分け（3行まで）、いちばん大きい字になる分け方を選ぶ
  function words(t, x, y, w, h, z) {
    var a = String(t).split(/[ 　]+/).filter(Boolean), k = { b: 1 }, best = null; for (var m = 0; m < 1 << Math.min(a.length - 1, 8); m++) {
      var l = [a[0] || '']; for (var i = 1; i < a.length; i++) if (m >> (i - 1) & 1) l.push(a[i]); else l[l.length - 1] += ' ' + a[i]; if (l.length > 3) continue;
      var wd = 0, ht = 0; l.forEach(function (r) { ht += P.high(r, 9999, 50, k); wd = Math.max(wd, P.wide); }); var q = Math.min(z, 50 * w / wd, 50 * h / ht); if (!best || q > best.z + 0.5) best = { z: q, l: l };
    }
    var n = best.l.map(function (r) { return P.high(r, 9999, best.z, k); }), top = y + (h - n.reduce(function (s, v) { return s + v; }, 0)) / 2; best.l.forEach(function (r, i) { P.text(r, x, top, w + 9, best.z, { b: 1, al: 'c' }); top += n[i]; });
  }
  function poly(a, f, s, lw) { g.beginPath(); a.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); g.fillStyle = f; g.fill(); if (s) { g.strokeStyle = s; g.lineWidth = lw || 4; g.lineJoin = 'round'; g.stroke(); g.lineJoin = 'miter'; } }
  function disc(x, y, r, c) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); }
  function star(x, y, r) { var a = []; for (var i = 0; i < 10; i++) { var t = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; a.push([x + Math.cos(t) * q, y + Math.sin(t) * q]); } poly(a, '#f2a900'); }
  function emblem(k, x, y, z, c) {
    if (k === 'けいさん') return [['＋', -1, -1], ['−', 1, -1], ['×', -1, 1], ['÷', 1, 1]].forEach(function (e) { text(e[0], x + e[1] * z * 0.26, y + e[2] * z * 0.26, z * 0.5, c); });
    if (EMBLEM[k]) return text(EMBLEM[k], x, y + z * 0.03, fit(EMBLEM[k], z * 1.05, z * 0.86), c); for (var i = 0; i < 4; i++) P.line(x - z * 0.3, y - z * 0.3 + i * z * 0.2, x + z * 0.3, y - z * 0.3 + i * z * 0.2, c, z * 0.07);
  }
  function cover(b, x, y, w, h) { P.box(x, y, w, h, { f: b.c, s: dark(b.c, 0.35), lw: w * 0.04, r: w * 0.06 }); disc(x + w / 2, y + h / 2, w * 0.4, b.c2); emblem(b.s, x + w / 2, y + h / 2, w * 0.56, dark(b.c, 0.3)); }
  // 本：色と絵は表紙から決めた物（bk）。表紙の写真は使わない
  function book(b, x, y, w) {
    var h = w * 1.3, d = w * 0.16, i;
    poly([[x + w, y], [x + w + d, y + d * 0.6], [x + w + d, y + h + d * 0.6], [x + w, y + h]], '#fffaf0', '#b9ab92'); poly([[x, y + h], [x + w, y + h], [x + w + d, y + h + d * 0.6], [x + d, y + h + d * 0.6]], '#f1e8d6', '#b9ab92'); for (i = 1; i < 5; i++) P.line(x + w + d * i / 5, y + d * 0.6 * i / 5, x + w + d * i / 5, y + h + d * 0.6 * i / 5, '#d8cdb8', 2);
    P.box(x, y, w, h, { f: b.c, s: dark(b.c, 0.35), lw: 6, r: w * 0.05 }); P.box(x, y, w * 0.1, h, { f: dark(b.c, 0.22), r: w * 0.04 }); P.box(x + w * 0.16, y + h * 0.05, w * 0.79, h * 0.32, { f: '#fff', r: w * 0.04 });
    words(b.t, x + w * 0.18, y + h * 0.05, w * 0.75, h * 0.32, w * 0.19); disc(x + w * 0.55, y + h * 0.68, w * 0.27, b.c2); emblem(b.s, x + w * 0.55, y + h * 0.68, w * 0.4, dark(b.c, 0.3));
  }
  function page(x, y, w, h, t, c, lone) {
    var k = w * 0.2, s = dark(c, 0.25), i; poly([[x, y], [x + w - k, y], [x + w, y + k], [x + w, y + h], [x, y + h]], '#fff', s, 6); poly([[x + w - k, y], [x + w - k, y + k], [x + w, y + k]], light(c, 0.55), s, 5); for (i = 0; i < 2; i++) P.line(x + w * 0.14, y + h * (0.1 + i * 0.08) + 8, x + w * (i ? 0.8 : 0.62), y + h * (0.1 + i * 0.08) + 8, '#cfc6b4', 6);
    if (t) { text(t, x + w / 2, y + h * (lone ? 0.53 : 0.52), fit(t, w * 0.8, h * 0.42)); if (lone) text('ページ', x + w / 2, y + h * 0.84, fit('ページ', w * 0.72, 60)); } else for (i = 0; i < 4; i++) P.line(x + w * 0.16, y + h * (0.36 + i * 0.14), x + w * 0.84, y + h * (0.36 + i * 0.14), '#cfc6b4', 7);
  }
  // ビルの1階。今日の階は濃く、窓に明かり。白黒で刷っても本を見分けられるように、絵ごとに模様を変える
  function floor(f, x, y, w, h, now) {
    var b = f.bk, c = now ? b.c : light(b.c, 0.45), d = w * 0.17, e = d * 0.5, ln = now ? dark(b.c, 0.45) : mix(b.c, '#808080', 0.35), pc = light(c, 0.28), i, q;
    poly([[x + w, y], [x + w + d, y - e], [x + w + d, y - e + h], [x + w, y + h]], dark(c, 0.22), ln, 5); poly([[x, y], [x + w, y], [x + w + d, y - e], [x + d, y - e]], light(c, 0.35), ln, 5); poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], c, ln, 5);
    g.save(); g.beginPath(); g.rect(x + 4, y + h * 0.1, w - 8, h * 0.9 - 3); g.clip(); if (/けいさん|さんすう/.test(b.s)) for (i = -h; i < w; i += 44) P.line(x + i, y + h, x + i + h, y, pc, 12); else if (/かんじ|こくご|ことば/.test(b.s)) for (i = 0; i < w; i += 40) for (q = 0; q < h; q += 40) disc(x + i + q / 40 % 2 * 20, y + q + 22, 7, pc); g.restore(); P.box(x + 3, y + 3, w - 6, h * 0.09, { f: light(c, 0.35), r: 2 });
    var ww = h * 0.46, wy = y + h * 0.28; [x + w * 0.045, x + w * 0.955 - ww].forEach(function (X) { P.box(X, wy, ww, ww, { f: now ? '#fff3a6' : '#eaf4fb', s: ln, lw: 5, r: h * 0.05 }); P.line(X + ww / 2, wy, X + ww / 2, wy + ww, ln, 4); P.line(X, wy + ww / 2, X + ww, wy + ww / 2, ln, 4); });
    var pw = w - ww * 2 - w * 0.15, px = x + (w - pw) / 2, ez = h * 0.46, tx = px + h * 0.12 + ez * 0.9, tw = px + pw - tx - h * 0.06; P.box(px, y + h * 0.17, pw, h * 0.72, { f: '#fff', s: ln, lw: 4, r: h * 0.1 }); cover(b, px + h * 0.12, y + h * 0.3, ez * 0.82, ez);
    if (f.pg) { var z = fit(f.pg, tw - wide('ページ', h * 0.25) - h * 0.05, h * 0.56), nw = wide(f.pg, z), X = tx + (tw - nw - wide('ページ', h * 0.25) - h * 0.05) / 2; text(f.pg, X, y + h * 0.545, z, INK, 'left'); text('ページ', X + nw + h * 0.05, y + h * 0.6, h * 0.25, INK, 'left'); } else words(f.t, tx, y + h * 0.17, tw, h * 0.7, h * 0.36);
  }
  function small(f, x, y, w, h) { var c = f.bk.c, d = w * 0.17, e = d * 0.5, ln = dark(c, 0.4); poly([[x + w, y], [x + w + d, y - e], [x + w + d, y - e + h], [x + w, y + h]], dark(c, 0.22), ln, 3); poly([[x, y], [x + w, y], [x + w + d, y - e], [x + d, y - e]], light(c, 0.35), ln, 3); poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], c, ln, 3); for (var i = 0; i < 4; i++) P.box(x + w * (0.09 + i * 0.22), y + h * 0.25, w * 0.15, h * 0.5, { f: '#fff3a6', r: 3 }); }
  function stem(x, y, r) { P.line(x, y, x, y + r * 2.5, '#3c9a4a', r * 0.18); g.fillStyle = '#4fb35e'; g.beginPath(); g.ellipse(x + r * 0.45, y + r * 1.8, r * 0.5, r * 0.2, -0.5, 0, 7); g.fill(); }
  function flower(x, y, r, c) { stem(x, y, r); for (var i = 0; i < 6; i++) disc(x + Math.cos(i * Math.PI / 3) * r * 0.62, y + Math.sin(i * Math.PI / 3) * r * 0.62, r * 0.42, c); disc(x, y, r * 0.42, '#ffd24a'); }
  function bud(x, y, r, c) { stem(x, y, r); g.beginPath(); g.ellipse(x, y - r * 0.1, r * 0.42, r * 0.62, 0, 0, 7); g.fillStyle = c; g.fill(); g.beginPath(); g.ellipse(x, y + r * 0.3, r * 0.46, r * 0.36, 0, 0, Math.PI); g.fillStyle = '#4fb35e'; g.fill(); }
  // 絵を読み、まわりの透明な所を除いた範囲を調べる。読めなければ、絵なしで作る
  async function load(u) {
    if (!u) return null; var im = new Image(); im.src = u; try { await im.decode(); } catch (e) { return null; } var c = document.createElement('canvas'), q = c.getContext('2d'), w = c.width = im.naturalWidth, h = c.height = im.naturalHeight, x0 = w, x1 = 0, y0 = h, y1 = 0; q.drawImage(im, 0, 0); var d = q.getImageData(0, 0, w, h).data;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return x1 < x0 ? null : { c: c, b: [x0, y0, x1 - x0 + 1, y1 - y0 + 1] };
  }
  function pic(I, x, y, h) { if (!I) return; g.imageSmoothingQuality = 'high'; g.drawImage(I.c, I.b[0], I.b[1], I.b[2], I.b[3], x, y, I.b[2] * h / I.b[3], h); }

  // ---- 1枚 ----
  function draw(D) {
    var M = D.M, GY = 2165, hF = 146, tw = 620, tx = 290, i, n = M.now.length, full = n >= FLOORS, d = D.day.split('-').map(Number);
    g.fillStyle = '#dff1d3'; g.beginPath(); g.moveTo(80, GY + 10); g.quadraticCurveTo(W / 2, GY - 130, W - 80, GY + 10); g.quadraticCurveTo(W / 2, GY + 230, 80, GY + 10); g.fill();
    poly([[tx - 30, GY], [tx + tw + 30, GY], [tx + tw + 135, GY - 62], [tx + 75, GY - 62]], '#e6dcc6', '#a4977d', 5); poly([[tx - 30, GY], [tx + tw + 30, GY], [tx + tw + 30, GY + 30], [tx - 30, GY + 30]], '#c9bda2', '#a4977d', 5);
    for (i = n; i < FLOORS; i++) P.box(tx + 6, GY - (i + 1) * hF + 5, tw - 12, hF - 10, { s: '#c9d3dc', lw: 4, d: [16, 16] });   // これから建つ階
    M.now.forEach(function (f, i) { floor(f, tx, GY - (i + 1) * hF, tw, hF, f.day === D.day); });
    var y = GY, run = []; M.now.forEach(function (f) { var r = run[run.length - 1]; if (!r || r.day !== f.day) run.push(r = { day: f.day, n: 0 }); r.n++; });
    run.forEach(function (r) { var h = r.n * hF, on = r.day === D.day; P.line(tx - 26, y - 10, tx - 26, y - h + 10, on ? GO : '#8aa0b2', on ? 14 : 8); if (on) { P.box(tx - 202, y - h / 2 - 42, 162, 84, { f: GO, r: 42 }); text('きょう', tx - 121, y - h / 2 + 2, 46, '#fff'); } else text(+r.day.slice(8) + '日', tx - 112, y - h / 2, 52, '#5d7488'); y -= h; });
    var top = GY - n * hF; pic(D.im[0], tx + tw * 0.42, top - tw * 0.045 - 330, 330); if (full) { P.line(tx + tw + 40, top - 40, tx + tw + 40, top - 250, '#75592c', 10); poly([[tx + tw + 44, top - 250], [tx + tw + 140, top - 205], [tx + tw + 44, top - 160]], GO, '#a84c00', 5); }
    var ttl = full && M.today.length ? '1とう かんせい！' : M.today.length ? 'きょうは ' + M.today.length + 'かい のびた！' : 'きょうも がんばった！'; text(ttl, 84, 165, fit(ttl, 1060, 160), GO, 'left'); text(d[1] + '月' + d[2] + '日', W - 84, 120, 46, INK, 'right'); text(D.name + 'さん', W - 84, 182, fit(D.name + 'さん', 400, 46), INK, 'right');
    // きょうやった本とページ
    var X = 1070, Y = 300, cw = 526, G = [], at = {}; M.today.forEach(function (f) { var k = f.book ? f.bk.id : 'p' + f.bk.c, q = at[k]; if (!q) G.push(q = at[k] = { b: f.bk, book: f.book, l: [] }); q.l.push(f); });
    var fh = M.bloom.length ? 148 + M.bloom.length * 160 : 0, room = (M.old.length ? 1620 : 1780) - Y - fh, show = G.slice(0, 4), ch = Math.min(410, room / Math.max(1, show.length) - 28); show.forEach(function (q) { card(q, X, Y, cw, ch); Y += ch + 28; });
    if (fh) { P.box(X, Y, cw, fh - 28, { f: '#fff6fa', s: '#e889b2', lw: 6, r: 36 }); text('できるように なった！', X + cw / 2, Y + 62, fit('できるように なった！', cw - 50, 60), '#b0246a'); M.bloom.forEach(function (e, i) { var y = Y + 155 + i * 160, c = FLOWER[e.c]; bud(X + 58, y, 34, c); text('➜', X + 122, y + 20, 56, '#8a7a60'); flower(X + 196, y, 38, c); if (/[一-龥]/.test(e.t)) words(e.t, X + 250, y - 45, cw - 268, 130, 70); else text(e.t, X + 258, y + 30, fit(e.t, cw - 280, 70), INK, 'left'); }); }
    // 完成したビル（新しい2とう）・花だん・仲間
    M.old.slice(-2).forEach(function (b, i) { var x = 1080 + i * 240; b.forEach(function (f, j) { small(f, x, GY - 30 - (j + 1) * 36, 170, 36); }); star(x + 95, GY - 30 - b.length * 36 - 46, 34); });
    var fl = M.garden.concat(M.bloom.map(function (e) { return e.c; })); fl.forEach(function (c, i) { flower(130 + i * 95, GY + 78 + i % 2 * 22, 30, FLOWER[c]); }); for (i = 0; i < M.buds; i++) bud(130 + (fl.length + i) * 95, GY + 86 + i % 2 * 20, 28, FLOWER[(i + 2) % 4]);
    if (M.old.length > 1) pic(D.im[1], 1000, GY - 10, 200); else pic(D.im[1], M.old.length ? 1330 : 1200, GY - 190, 300);
  }
  function card(q, X, Y, w, h) {
    var n = q.l.length, b = q.b, i; P.box(X, Y, w, h, { f: '#fff', s: b.c, lw: 8, r: 36 }); if (!q.book) { var pw = h * 0.5; page(X + 34, Y + (h - pw * 1.3) / 2, pw, pw * 1.3, '', b.c); disc(X + 34 + pw * 0.5, Y + h / 2 + pw * 0.12, pw * 0.36, b.c2); emblem(b.s, X + 34 + pw * 0.5, Y + h / 2 + pw * 0.12, pw * 0.5, dark(b.c, 0.3)); words(q.l[0].t, X + pw + 60, Y + 24, w - pw - 82, h - (n > 1 ? 130 : 48), 66); if (n > 1) text('ほか ' + (n - 1) + 'まい', X + pw + 60 + (w - pw - 82) / 2, Y + h - 62, 48); return; }
    var bw = Math.min(h * 0.56, 230), sx = X + 30 + bw * 1.24, rw = X + w - 22 - sx, sw, sh, pg = q.l.map(function (f) { return f.pg; }); book(b, X + 30, Y + (h - bw * 1.4) / 2, bw);
    if (n < 3) { sw = Math.min(rw, h * 0.5) * (n > 1 ? 0.74 : 1); sh = sw * 1.32; pg.forEach(function (t, i) { page(n > 1 ? sx + i * (rw - sw) : sx + (rw - sw) / 2, n > 1 ? Y + 30 + i * (h - 60 - sh) : Y + (h - sh) / 2, sw, sh, t, b.c, n < 2); }); return; }
    sh = (h - 62) / 2; sw = Math.min(sh / 1.2, (rw - 12) / 2); for (i = 0; i < Math.min(n, 4); i++) { var px = sx + (rw - sw * 2 - 12) / 2 + i % 2 * (sw + 12), py = Y + 25 + Math.floor(i / 2) * (sh + 12); if (i === 3 && n > 4) text('＋' + (n - 3), px + sw / 2, py + sh / 2, fit('＋' + (n - 3), sw, 60)); else page(px, py, sw, sh, pg[i], b.c); }
  }

  // 紙に出す主人公と仲間の絵（v＝その子の記録、art＝data/art.json、C＝core.js、base＝asobu までの道）
  function pics(v, art, C, base) {
    var h = v.hero, D = root.Dress, st = C.stage(v, v.friend) || 1, a = art.starters[v.friend], f = C.isKid(v.friend) || a && st > 1 ? art.kid.joy.replace('{id}', v.friend).replace('{s}', st) : a ? a.joy : art.monster.joy.replace('{id}', v.friend);
    return [h.kind === 'girl' ? art.girl.stand.replace('{c}', D.key({ o: h.wear, h: h.hair })) : art.hero.joy.replace('{o}', D.BOY).replace('{w}', 'w0'), f].map(function (u) { return base + u; });
  }
  // days＝{ 日: 記録 }、o＝{ day, name, pics }。その日に宿題の紙を解いていなければ null
  async function sheet(days, o) {
    if (!has(days[o.day])) return null; var M = make(days, o.day), D = { M: M, day: o.day, name: o.name, im: await Promise.all([0, 1].map(function (i) { return load(o.pics && o.pics[i]); })) }, paper = K4.Paper({ ruby: true, foot: '', by: '', bare: 1 }), pages = await paper.run(async function (p) { P = p; g = p.g; draw(D); });
    return { pages: pages, blob: await K4.pdf(pages), M: M };
  }
  var Kabe = { make: make, label: label, from: from, pics: pics, sheet: sheet, has: has };
  if (typeof module !== 'undefined') module.exports = Kabe; else root.Kabe = Kabe;
})(typeof window !== 'undefined' ? window : this);
