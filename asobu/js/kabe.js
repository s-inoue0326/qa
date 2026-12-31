// 壁に貼る紙「のびるビル」。食べさせた宿題の紙1枚（問題集の1ページ）が、ビルの1階になる。1人1日 A4 1枚で、前の日までの階も入るので、毎日貼りかえればよい。
// 見た瞬間に「昨日より のびた」「どの本の どのページをやったか」が分かるための紙。ここで問題は解かせない（問題と答えの一覧も載せない）。
// 点数・まちがいの数・まだできない問題の中身は書かない（きょうだいも見る場所に貼るため）。読むのは kiroku.js の記録（b:'pk'）だけ。
(function (root) {
  'use strict';
  var A4 = root.A4, K4 = A4 && A4.kit, W = 1680, H = 2376, INK = '#2b2340', GO = '#b84a00', FLOORS = 10;   // FLOORS＝1とうの階の数（Claude 案）
  var FLOWER = ['#f0609a', '#8a6be0', '#f08a3c', '#3aa0d8'];
  // 本が分からない紙（プリントなど）の色と絵。問題の形から決める
  var PRINT = { 'math': ['#62b4e4', '#fff0a8', 'けいさん'], 'kanji': ['#f08a94', '#fff0d8', 'かんじ'], 'other': ['#74c293', '#e3f6e8', 'なし'] };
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
  // できるようになった問題の、短い問い（q）と答え（a）。前は答えが空の箱、今は答えが入る。問いは式か「」の中。長い物は題名。答えが長い時は ''（はなまるで見せる）
  function label(e) { var c = calc(e.q), m = /「([^」]+)」/.exec(bare(e.q)), a = bare(e.a), q = c ? c[1] + c[2] + c[3] : m && m[1].length <= 6 ? m[1] : bare(e.pt || 'もんだい'); return { q: q, a: a.length <= 6 ? a : '' }; }
  function color(k) { for (var n = 0, i = 0; i < k.length; i++) n = (n * 31 + k.charCodeAt(i)) >>> 0; return n % FLOWER.length; }
  // その日の入る週（月曜から）・月の、はじめと終わりの日
  function span(day, kind) {
    var d = day.split('-').map(Number), f = function (y, m, n) { var t = new Date(Date.UTC(y, m, n)); return t.toISOString().slice(0, 10); }, w = (new Date(Date.UTC(d[0], d[1] - 1, d[2])).getUTCDay() + 6) % 7; if (kind === 'w') return [f(d[0], d[1] - 1, d[2] - w), f(d[0], d[1] - 1, d[2] - w + 6)]; if (kind === 'm') return [f(d[0], d[1] - 1, 1), f(d[0], d[1], 0)]; return [day, day];
  }
  // days＝{ 日: 記録 }、a〜b＝まとめる日。階 floors＝[{ day, bk, pg, t, book, now }]（その紙の問題を半分より多く解いた日に建つ。残った問題を次の日に解いても、建った日は動かさない）。now＝a〜b に建った階
  // town＝10階ずつのビル [{ l: 階, i: 何番目か, full }]。a〜b に建った階があるビルと、今 建てているビルだけ
  // bloom＝前にまちがえて、a〜b の間に 1回目で自分でできた問題（新しい順）。garden＝それより前に咲いた花の色。まだできない問題は、数も中身も紙に出さない。did＝a〜b に1問でも解いた紙
  function make(days, a, b) {
    b = b || a; var P = {}, S = {}, seq = 0, bloom = [], garden = []; Object.keys(days).filter(function (d) { return d >= from(b) && d <= b; }).sort().forEach(function (d) {
      (days[d] || []).slice().sort(function (a, b) { return a.t - b.t; }).forEach(function (e) {
        if (e.b !== 'pk' || e.sim || e.ts || !e.q) return; var miss = (e.w || []).length > 0, s = S[e.k] = S[e.k] || {}, id = String(e.k).split(':')[0], p = P[id];
        if (e.os) ; /* 「教えた」の印：花は、1人でできた時に咲く */ else if (miss) { s.miss = d; } else if (e.ok && !e.h && s.miss) { s.miss = ''; if (!s.done) { s.done = 1; if (d >= a) bloom.unshift(Object.assign({ c: color(e.k) }, label(e))); else garden.push(color(e.k)); } }
        if (!e.ok) return; if (!p) p = P[id] = { l: [], q: {}, n: {}, d: {} }; p.d[d] = 1; if (!p.q[e.k]) { p.q[e.k] = 1; p.l.push(e); (p.n[d] = p.n[d] || { n: 0, at: seq++ }).n++; } if (e.pt) p.t = e.pt; if (e.bk) p.bk = root.Pack && Pack.honOf && Pack.honOf(id) || e.bk; if (e.pg) p.pg = e.pg;
      });
    });
    var floors = Object.keys(P).map(function (k) { var p = P[k], v = PRINT[kindOf(p.l)], c = 0, d = Object.keys(p.n).filter(function (d) { c += p.n[d].n; return c * 2 > p.l.length; })[0]; return { day: d, now: d >= a, did: Object.keys(p.d).some(function (d) { return d >= a; }), at: p.n[d].at, bk: p.bk || { id: '', t: p.t || 'プリント', c: v[0], c2: v[1], s: v[2] }, pg: p.pg || '', t: p.t || (v[2] === 'なし' ? 'プリント' : v[2]), book: !!p.bk }; }).sort(function (a, b) { return a.day < b.day ? -1 : a.day > b.day ? 1 : a.at - b.at; });
    var B = []; floors.forEach(function (f, i) { if (i % FLOORS === 0) B.push({ l: [], i: B.length }); var x = B[B.length - 1]; x.l.push(f); x.full = x.l.length >= FLOORS; });
    return { floors: floors, all: B, town: B.filter(function (x, i) { return i === B.length - 1 || x.l.some(function (f) { return f.now; }); }), now: floors.filter(function (f) { return f.now; }), did: floors.filter(function (f) { return f.did; }), bloom: bloom, garden: garden };
  }
  // 本ごとに、a〜b にやったページをまとめる
  function books(l) { var G = [], at = {}; l.forEach(function (f) { var k = f.book ? f.bk.id : 'p' + f.bk.c, q = at[k]; if (!q) G.push(q = at[k] = { b: f.bk, book: f.book, l: [] }); q.l.push(f); }); return G; }
  function nums(l) { var n = {}; l.forEach(function (f) { var m = (f.pg.match(/\d+/g) || []).map(Number); if (m.length === 2 && /[-–〜~]/.test(f.pg) && m[1] > m[0] && m[1] - m[0] < 9) for (var i = m[0]; i <= m[1]; i++) n[i] = 1; else m.forEach(function (x) { n[x] = 1; }); }); return Object.keys(n).map(Number).sort(function (a, b) { return a - b; }); }
  // ページの書き方。続いている所だけ「〜」にする（やっていないページまで、やったように見せない）。[1行目, 2行目]
  function range(l) { var n = nums(l), r = [], t; if (!n.length) return ['', '']; n.forEach(function (x) { var q = r[r.length - 1]; if (q && q[1] === x - 1) q[1] = x; else r.push([x, x]); }); t = r.map(function (q) { return q[0] === q[1] ? '' + q[0] : q[0] + (q[1] - q[0] > 1 ? '〜' : '・') + q[1]; }).join('・'); return t.length <= 7 ? [t, 'ページ'] : [n.length + 'ページ', n[0] + '〜' + n[n.length - 1] + ' の中']; }

  // ---- 絵の部品 ----
  var P, g;
  function mix(c, d, t) { var p = function (s) { return [1, 3, 5].map(function (i) { return parseInt(s.substr(i, 2), 16); }); }, a = p(c), b = p(d); return '#' + a.map(function (v, i) { return ('0' + Math.round(v + (b[i] - v) * t).toString(16)).slice(-2); }).join(''); }
  function dark(c, t) { return mix(c, '#000000', t); }
  function light(c, t) { return mix(c, '#ffffff', t); }
  function text(t, x, y, z, c, al) { g.font = '800 ' + z + 'px ' + K4.FONT; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.fillStyle = c || INK; g.fillText(t, x, y); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; }
  function wide(t, z) { g.font = '800 ' + z + 'px ' + K4.FONT; return g.measureText(t).width; }
  function fit(t, w, z) { return Math.min(z, w / wide(t, 100) * 100); }
  // ふりがな付きの言葉を、箱のまん中に入れる。空白の所と、長い言葉の「の・と・を・より」の後だけで行を分け（3行まで）、いちばん大きい字になる分け方を選ぶ
  function words(t, x, y, w, h, z, noruby) {
    var a = [], k = { b: 1, noruby: noruby }, best = null; String(t).split(/[ 　]+/).filter(Boolean).forEach(function (s, i) { (s.length > 6 ? s.split(/(?<=の|と|を|×|より)(?=[^のとを]{2})/) : [s]).forEach(function (u, j) { a.push((i && !j ? ' ' : '') + u); }); }); for (var m = 0; m < 1 << Math.min(a.length - 1, 8); m++) {
      var l = [a[0] || '']; for (var i = 1; i < a.length; i++) if (m >> (i - 1) & 1) l.push(a[i].trim()); else l[l.length - 1] += a[i]; if (l.length > 3) continue;
      var wd = 0, ht = 0; l.forEach(function (r) { ht += P.high(r, 9999, 50, k); wd = Math.max(wd, P.wide); }); var q = Math.min(z, 50 * w / wd, 50 * h / ht); if (!best || q > best.z + 0.5) best = { z: q, l: l };
    }
    var n = best.l.map(function (r) { return P.high(r, 9999, best.z, k); }), top = y + (h - n.reduce(function (s, v) { return s + v; }, 0)) / 2; best.l.forEach(function (r, i) { P.text(r, x, top, w + 9, best.z, { b: 1, al: 'c', noruby: noruby }); top += n[i]; });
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
    var ww = h * 0.36, wy = y + h * 0.33; [x + w * 0.045, x + w * 0.955 - ww].forEach(function (X) { P.box(X, wy, ww, ww, { f: now ? '#fff3a6' : '#eaf4fb', s: ln, lw: 5, r: h * 0.05 }); P.line(X + ww / 2, wy, X + ww / 2, wy + ww, ln, 4); P.line(X, wy + ww / 2, X + ww, wy + ww / 2, ln, 4); });
    var pw = w - ww * 2 - w * 0.13, px = x + (w - pw) / 2, ez = h * 0.46, tx = px + h * 0.12 + ez * 0.9, tw = px + pw - tx - h * 0.16; P.box(px, y + h * 0.17, pw, h * 0.72, { f: '#fff', s: ln, lw: 4, r: h * 0.1 }); if (f.book) cover(b, px + h * 0.12, y + h * 0.3, ez * 0.82, ez); else { page(px + h * 0.12, y + h * 0.28, ez * 0.84, ez * 1.08, ' ', b.c); }
    if (f.pg) { var z = fit(f.pg, tw - wide('ページ', h * 0.25) - h * 0.05, h * 0.56), nw = wide(f.pg, z), X = tx + (tw - nw - wide('ページ', h * 0.25) - h * 0.05) / 2; text(f.pg, X, y + h * 0.545, z, INK, 'left'); text('ページ', X + nw + h * 0.05, y + h * 0.6, h * 0.25, INK, 'left'); } else words(f.t, tx, y + h * 0.17, tw, h * 0.7, h * 0.36);
  }
  function small(f, x, y, w, h) { var c = f.bk.c, d = w * 0.17, e = d * 0.5, ln = dark(c, 0.4); poly([[x + w, y], [x + w + d, y - e], [x + w + d, y - e + h], [x + w, y + h]], dark(c, 0.22), ln, 3); poly([[x, y], [x + w, y], [x + w + d, y - e], [x + d, y - e]], light(c, 0.35), ln, 3); poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], c, ln, 3); for (var i = 0; i < 4; i++) P.box(x + w * (0.09 + i * 0.22), y + h * 0.25, w * 0.15, h * 0.5, { f: '#fff3a6', r: 3 }); }
  function stem(x, y, r) { P.line(x, y, x, y + r * 2.5, '#3c9a4a', r * 0.18); g.fillStyle = '#4fb35e'; g.beginPath(); g.ellipse(x + r * 0.45, y + r * 1.8, r * 0.5, r * 0.2, -0.5, 0, 7); g.fill(); }
  function garden(M, x0, x1, y, r) { var l = M.garden.concat(M.bloom.map(function (e) { return e.c; })), n = Math.min(l.length, Math.floor((x1 - x0) / (r * 2.6))); l.slice(-n).forEach(function (c, i) { flower(x0 + r + i * r * 2.6, y + i % 2 * r * 0.7, r, FLOWER[c]); }); }
  function flower(x, y, r, c) { stem(x, y, r); for (var i = 0; i < 6; i++) disc(x + Math.cos(i * Math.PI / 3) * r * 0.62, y + Math.sin(i * Math.PI / 3) * r * 0.62, r * 0.42, c); disc(x, y, r * 0.42, '#ffd24a'); }
  function bud(x, y, r, c) { stem(x, y, r); g.beginPath(); g.ellipse(x, y - r * 0.1, r * 0.42, r * 0.62, 0, 0, 7); g.fillStyle = c; g.fill(); g.beginPath(); g.ellipse(x, y + r * 0.3, r * 0.46, r * 0.36, 0, 0, Math.PI); g.fillStyle = '#4fb35e'; g.fill(); }
  // 絵を読み、まわりの透明な所を除いた範囲を調べる。読めなければ、絵なしで作る
  async function load(u) {
    if (!u) return null; var im = new Image(); im.src = u; try { await im.decode(); } catch (e) { return null; } var c = document.createElement('canvas'), q = c.getContext('2d'), w = c.width = im.naturalWidth, h = c.height = im.naturalHeight, x0 = w, x1 = 0, y0 = h, y1 = 0; q.drawImage(im, 0, 0); var d = q.getImageData(0, 0, w, h).data;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return x1 < x0 ? null : { c: c, b: [x0, y0, x1 - x0 + 1, y1 - y0 + 1] };
  }
  // 白い子・黄色い子も白黒の紙で消えないように、まわりに濃いふちを付ける
  function pic(I, x, y, h) {
    if (!I) return; g.imageSmoothingQuality = 'high'; var o = Math.max(2, h * 0.013); if (!I.s) { I.s = document.createElement('canvas'); I.s.width = I.c.width; I.s.height = I.c.height; var q = I.s.getContext('2d'); q.drawImage(I.c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#3a3344'; q.fillRect(0, 0, I.s.width, I.s.height); }
    for (var i = 0; i < 12; i++) g.drawImage(I.s, I.b[0], I.b[1], I.b[2], I.b[3], x + Math.cos(i * Math.PI / 6) * o, y + Math.sin(i * Math.PI / 6) * o, I.b[2] * h / I.b[3], h); g.drawImage(I.c, I.b[0], I.b[1], I.b[2], I.b[3], x, y, I.b[2] * h / I.b[3], h);
  }

  // まだ来ていない子：ふちごと薄くする（ふちが無いと、白い子は紙で消える）
  function ghost(I, x, y, h) { var c = document.createElement('canvas'), k = g, w = I.b[2] * h / I.b[3]; c.width = w + 20; c.height = h + 20; g = c.getContext('2d'); pic(I, 10, 10, h); g = k; g.globalAlpha = 0.5; g.drawImage(c, x - 10, y - 10); g.globalAlpha = 1; }

  // 家のプリンターは白黒専用（Brother HL-L2375DW）。色だけに頼らず、濃さ・模様・形でも見分けられるようにする（点検は 紙_*.jpg を白黒にして見る）
  // 前→今：答えが空で ひびの入った灰色のブロックが、答えの入った、花の咲く光るブロックに変わる。字が読めなくても分かるように、形と色で見せる
  function block(x, y, w, h, c, now, e) {
    var d = Math.min(w, h) * 0.13, f = now ? '#ffe066' : '#85858f', ln = now ? '#8a5a00' : '#3f3f48', i, t; if (now) for (i = 0; i < 5; i++) { if (i === 2) continue; t = -Math.PI / 2 + (i - 2) * 0.42; P.line(x + (w + d) / 2 + Math.cos(t) * w * 0.5, y - d - 8 + Math.sin(t) * h * 0.06, x + (w + d) / 2 + Math.cos(t) * w * 0.62, y - d - 8 + Math.sin(t) * h * 0.2, '#e08a00', 11); }
    poly([[x + w, y], [x + w + d, y - d], [x + w + d, y + h - d], [x + w, y + h]], dark(f, 0.2), ln, 5); poly([[x, y], [x + w, y], [x + w + d, y - d], [x + d, y - d]], light(f, 0.45), ln, 5); poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], f, ln, 5);
    if (now) flower(x + (w + d) / 2, y - d * 0.5 - h * 0.3, h * 0.12, c);
    else { g.strokeStyle = '#24242c'; g.lineWidth = 8; g.lineJoin = 'round'; [[[1, 0.26], [0.93, 0.2], [0.93, 0.08], [0.86, 0]], [[0, 0.74], [0.09, 0.8], [0.1, 0.92], [0.18, 1]], [[1, 0.8], [0.93, 0.86], [0.9, 1]]].forEach(function (l) { g.beginPath(); l.forEach(function (p, i) { if (i) g.lineTo(x + w * p[0], y + h * p[1]); else g.moveTo(x + w * p[0], y + h * p[1]); }); g.stroke(); }); g.lineJoin = 'miter'; }
    if (!now) P.box(x + w * 0.1, y + h * 0.11, w * 0.7, h * 0.3, { f: '#d9d9de', r: 8 });
    words(e.q, x + w * (now ? 0.08 : 0.15), y + h * 0.1, w * (now ? 0.84 : 0.6), h * 0.34, h * 0.26, true);   // 問いの漢字には ふりがなを付けない（読みの問題では、それが答えになる）
    var lg = now && e.a.length > 3 ? 0.07 : 0.16, bx = x + w * lg, by = y + h * 0.46, bw = w * (1 - lg * 2), bh = h * 0.44; if (!now) return P.box(bx + bw * 0.14, by, bw * 0.72, bh, { f: '#fff', s: '#3f3f48', lw: 5, d: [12, 9], r: 10 });
    P.box(bx, by, bw, bh, { f: '#fff', s: GO, lw: 6, r: 12 }); if (e.a) text(e.a, bx + bw / 2, by + bh * 0.53, fit(e.a, bw * 0.88, bh * 0.82), GO); else { g.strokeStyle = GO; g.lineWidth = 9; g.beginPath(); g.arc(bx + bw / 2, by + bh / 2, bh * 0.32, 0, 7); g.stroke(); }
  }
  function change(e, x, y, w, h) { var a = w * 0.36, b = w * 0.42, bh = h * 0.6, by = y + h * 0.36, m = by + bh * 0.52, ax = x + a + w * 0.055, z = w * 0.075; block(x, by + bh * 0.1, a, bh * 0.9, '', false, e); poly([[ax, m - z * 0.5], [ax + z * 0.7, m - z * 0.5], [ax + z * 0.7, m - z], [ax + z * 1.5, m], [ax + z * 0.7, m + z], [ax + z * 0.7, m + z * 0.5], [ax, m + z * 0.5]], GO); block(x + w - b - w * 0.055, by, b, bh, FLOWER[e.c], true, e); }
  // 同じ問いは1つだけにする
  function uniq(l) { var s = {}; return l.filter(function (e) { var k = e.q + '|' + e.a; return s[k] ? false : s[k] = 1; }); }

  function ground(y, h) { g.fillStyle = '#dff1d3'; g.beginPath(); g.moveTo(80, y); g.quadraticCurveTo(W / 2, y - h * 0.55, W - 80, y); g.quadraticCurveTo(W / 2, y + h, 80, y); g.fill(); }
  function base(x, y, w) { var k = w / 620; poly([[x - 30 * k, y], [x + w + 30 * k, y], [x + w + 135 * k, y - 62 * k], [x + 75 * k, y - 62 * k]], '#e6dcc6', '#a4977d', 5 * k + 1); poly([[x - 30 * k, y], [x + w + 30 * k, y], [x + w + 30 * k, y + 30 * k], [x - 30 * k, y + 30 * k]], '#c9bda2', '#a4977d', 5 * k + 1); }
  function head(t, sub, D) { text(t, 84, 165, fit(t, 1060, 160), GO, 'left'); text(sub, W - 84, 120, fit(sub, 460, 46), INK, 'right'); if (D.name) text(D.name + 'さん', W - 84, 182, fit(D.name + 'さん', 400, 46), INK, 'right'); }
  function md(d) { return +d.slice(5, 7) + '月' + +d.slice(8) + '日'; }
  // 完成したビルに住む仲間。ビルの番号で決めるので、毎日・毎週・毎月の紙で同じ子がいる
  function live(D, b) { var l = D.pals; return l.length ? l[b.i % l.length] : null; }

  // 屋上に並ぶ子：主人公、その子の相棒（はじめに選べる4体のだれか。毎日いる）、10階まで積んだビルなら引っ越してきた仲間。y＝足もと、h＝主人公の高さ。幅 w に入らなければ、同じ割合で小さくする
  function crew(D, live, x, w, y, h) {
    var l = [[D.hero, 1], [D.mate, 0.8], [live, 0.62]].filter(function (a) { return a[0]; }).map(function (a) { return { I: a[0], h: h * a[1], w: a[0].b[2] * h * a[1] / a[0].b[3] }; }), gap = h * 0.08, all = l.reduce(function (n, a) { return n + a.w; }, gap * (l.length - 1)), k = Math.min(1, w / all), X = x + (w - all * k) / 2;
    l.forEach(function (a) { pic(a.I, X, y - a.h * k, a.h * k); a.x = X + a.w * k / 2; a.y = y - a.h * k; X += (a.w + gap) * k; }); return live ? l[l.length - 1] : null;
  }

  // ---- 1日 ----
  function drawDay(D) {
    var M = D.M, GY = 2165, hF = 146, tw = 620, tx = 290, i, B = M.all[M.all.length - 1], n = B.l.length, old = M.all.slice(0, -1); ground(GY + 10, 220); base(tx, GY, tw);
    for (i = n; i < FLOORS; i++) P.box(tx + 6, GY - (i + 1) * hF + 5, tw - 12, hF - 10, { s: '#c9d3dc', lw: 4, d: [16, 16] });   // これから建つ階
    B.l.forEach(function (f, i) { floor(f, tx, GY - (i + 1) * hF, tw, hF, f.now); });
    var y = GY, run = []; B.l.forEach(function (f) { var r = run[run.length - 1]; if (!r || r.day !== f.day) run.push(r = { day: f.day, n: 0 }); r.n++; });
    run.forEach(function (r) { var h = r.n * hF, on = r.day === D.a; P.line(tx - 26, y - 10, tx - 26, y - h + 10, on ? GO : '#8aa0b2', on ? 14 : 8); if (on) { P.box(tx - 202, y - h / 2 - 42, 162, 84, { f: GO, r: 42 }); text('きょう', tx - 121, y - h / 2 + 2, 46, '#fff'); } else text(+r.day.slice(8) + '日', tx - 112, y - h / 2, 52, '#5d7488'); y -= h; });
    var top = GY - n * hF; var nw = crew(D, B.full ? live(D, B) : null, tx + 14, tw + 80, top - tw * 0.045, 330); if (nw && M.now.length) { var bx = Math.min(nw.x, 930), by = nw.y - 26; P.box(bx - 118, by - 112, 236, 112, { f: '#fff', s: INK, lw: 5, r: 26 }); poly([[nw.x - 16, by - 4], [nw.x + 16, by - 4], [nw.x, by + 22]], '#fff'); P.line(nw.x - 16, by, nw.x, by + 22, INK, 5); P.line(nw.x + 16, by, nw.x, by + 22, INK, 5); text('ひっこして', bx, by - 78, 40, INK); text('きたよ！', bx, by - 32, 40, INK); }
    head(B.full && M.now.length ? '1とう かんせい！' : M.now.length ? 'きょうは ' + M.now.length + 'かい のびた！' : 'きょうも がんばった！', md(D.a), D);
    // きょうやった本とページ、できるようになった問題
    var X = 1070, Y = 300, cw = 526, G = books(M.now.length ? M.now : M.did).slice(0, 6), bl = uniq(M.bloom).slice(0, G.length > 2 ? 1 : 2), ch1 = bl.length > 1 ? 300 : 340, fh = bl.length ? 100 + bl.length * ch1 + 28 : 0, room = (old.length ? 1600 : 1780) - Y - fh, ch = Math.min(G.length < 3 && !bl.length ? 520 : 410, room / Math.max(1, G.length) - 28);
    G.forEach(function (q) { card(q, X, Y, cw, ch); Y += ch + 28; });
    if (fh) { P.box(X, Y, cw, fh - 28, { f: '#fffaf0', s: '#ffb400', lw: 8, r: 36 }); text('できるように なった！', X + cw / 2, Y + 56, fit('できるように なった！', cw - 50, 60), '#a84c00'); bl.forEach(function (e, i) { change(e, X + 26, Y + 78 + i * ch1, cw - 40, ch1); }); }
    // 完成したビル（新しい2とう）と、そこに住む仲間。建てているビルの いちばん上には、次に住む仲間を薄く出す（ここまで積むと来る）
    old.slice(-2).forEach(function (b, i) { var x = 1080 + i * 250; b.l.forEach(function (f, j) { small(f, x, GY - 30 - (j + 1) * 33, 165, 33); }); pic(live(D, b), x + 40, GY - 30 - 330 - 122, 118); });
    if (!B.full && n < 8 && live(D, B)) { ghost(live(D, B), tx + 30, GY - FLOORS * hF - 172, 170); text('10かいまで つむと', tx + 250, GY - FLOORS * hF - 112, 42, '#3f5262', 'left'); text('ひっこして くるよ', tx + 250, GY - FLOORS * hF - 56, 42, '#3f5262', 'left'); } garden(M, 110, 1500, GY + 62, 32);
  }
  // ---- 1週間・1か月 ---- 同じビルを、少しずつ引いて見る。週は階のページまで見え、月は町になる
  function drawTown(D) {
    var M = D.M, week = D.span === 'w', T = M.town.slice(-24), n = T.length, rows = week ? (n > 4 ? 2 : 1) : n > 12 ? 3 : n > 4 ? 2 : 1, cols = Math.ceil(n / rows), y0 = 290, y1 = 1470, rh = (y1 - y0) / rows, cw = (W - 200) / Math.max(cols, week ? 2 : 3), big = week && n < 5, bw = Math.min(cw * (big ? 0.76 : 0.62), big ? 520 : 250), ph = Math.min(rh * 0.24, 230), hF = Math.min(110, (rh - ph - 70) / FLOORS, big ? 110 : bw * 0.3), k = 0;
    for (var r = 0; r < rows; r++) {
      var m = Math.min(cols, n - k), gy = y0 + rh * (r + 1) - 40, x0 = (W - m * cw) / 2; ground(gy + 14, week ? 170 : 130); for (var c = 0; c < m; c++, k++) {
        var b = T[k], x = x0 + c * cw + (cw - bw * 1.17) / 2, top = gy - b.l.length * hF; base(x, gy, bw); if (!b.full) for (var i = b.l.length; i < FLOORS; i++) P.box(x + 4, gy - (i + 1) * hF + 3, bw - 8, hF - 6, { s: '#c9d3dc', lw: 3, d: [12, 12] });
        b.l.forEach(function (f, i) { if (big) floor(f, x, gy - (i + 1) * hF, bw, hF, f.now); else small(f.now ? f : Object.assign({}, f, { bk: Object.assign({}, f.bk, { c: light(f.bk.c, 0.5) }) }), x, gy - (i + 1) * hF, bw, hF); });
        if (k === n - 1) crew(D, b.full ? live(D, b) : null, x - bw * 0.05, bw * 1.25, top - bw * 0.04, ph); else pic(live(D, b), x + bw * 0.55 - ph * 0.45, top - bw * 0.04 - ph, ph);
      }
    }
    var done = T.filter(function (b) { return b.full; }).length; head(week ? '1しゅうかんで ' + M.now.length + 'かい！' : +D.a.slice(5, 7) + '月の まち', week ? md(D.a) + '〜' + md(D.b) : done ? done + 'とう かんせい' : D.a.slice(0, 4) + '年', D);
    garden(M, 130, W - 130, y1 + 4, 16);
    // やった本とページ。全部の本を出す（4つまで1段、5つからは2段）
    var G = books(M.did).sort(function (a, b) { return b.l.length - a.l.length; }).slice(0, 8), bl = uniq(M.bloom).slice(0, 3), Y = 1530, per = G.length > 4 ? Math.ceil(G.length / 2) : G.length, two = G.length > 4, gw = Math.min(700, (W - 168 - 24 * (per - 1)) / Math.max(1, per)), gh = two ? 170 : bl.length ? 330 : 420;
    G.forEach(function (q, i) {
      var c = i % per, row = Math.floor(i / per), m = row ? G.length - per : per, X = (W - m * gw - 24 * (m - 1)) / 2 + c * (gw + 24), y = Y + row * (gh + 16), z = two ? 84 : Math.min(gw * 0.3, 130), t = q.book ? range(q.l) : [q.l.length + 'まい', '']; if (!t[0]) t = [q.l.length + 'まい', ''];
      P.box(X, y, gw, gh, { f: '#fff', s: q.b.c, lw: 8, r: 32 }); var nh = two ? 62 : 96, by = y + nh + (gh - nh - z * 1.3) / 2 - 6 - (/の中/.test(t[1]) && !two ? 30 : 0), rx = X + 22 + z * 1.25, rw = gw - z * 1.25 - 40; words(q.book ? String(q.b.t).replace(/[ 　]+/g, '') : 'プリント', X + 16, y + 10, gw - 32, nh - 8, two ? 42 : 54, true);
      if (q.book) cover(q.b, X + 22, by, z, z * 1.3); else page(X + 22, by, z, z * 1.3, '', q.b.c); var cy = by + z * 0.65; if (/の中/.test(t[1]) && !two) { text(t[0], rx + rw / 2, cy, fit(t[0], rw, 84)); text(t[1], X + gw / 2, y + gh - 34, fit(t[1], gw - 50, 46)); } else if (t[1]) { text(t[0], rx + rw / 2, cy - (two ? 16 : 26), fit(t[0], rw, two ? 58 : 84)); text(t[1], rx + rw / 2, cy + (two ? 30 : 46), fit(t[1], rw, two ? 32 : 44)); } else text(t[0], rx + rw / 2, cy, fit(t[0], rw, two ? 58 : 84));
    });
    // できるようになった問題
    if (!bl.length) return; Y = 1910; P.box(84, Y, W - 168, 400, { f: '#fffaf0', s: '#ffb400', lw: 8, r: 36 }); text('できるように なった！', W / 2, Y + 50, 60, '#a84c00'); var cw2 = (W - 200) / 3; bl.forEach(function (e, i) { change(e, W / 2 + (i - bl.length / 2) * cw2 + 38, Y + 62, cw2 - 76, 320); });
  }
  function card(q, X, Y, w, h) {
    var n = q.l.length, b = q.b, i; P.box(X, Y, w, h, { f: '#fff', s: b.c, lw: 8, r: 36 }); if (!q.book) { var pw = h * 0.5; page(X + 34, Y + (h - pw * 1.3) / 2, pw, pw * 1.3, '', b.c); disc(X + 34 + pw * 0.5, Y + h / 2 + pw * 0.12, pw * 0.36, b.c2); emblem(b.s, X + 34 + pw * 0.5, Y + h / 2 + pw * 0.12, pw * 0.5, dark(b.c, 0.3)); words(q.l[0].t, X + pw + 60, Y + 24, w - pw - 82, h - (n > 1 ? 130 : 48), 66); if (n > 1) text('ほか ' + (n - 1) + 'まい', X + pw + 60 + (w - pw - 82) / 2, Y + h - 62, fit('ほか ' + (n - 1) + 'まい', w - pw - 100, 48)); return; }
    var bw = Math.min(h * 0.56, 230), sx = X + 30 + bw * 1.24, rw = X + w - 22 - sx, sw, sh, pg = []; q.l.forEach(function (f) { var m = f.pg.match(/^(\d+)[-–〜~](\d+)$/); if (m && +m[2] - m[1] === 1) pg.push(m[1], m[2]); else pg.push(f.pg); }); n = pg.length; book(b, X + 30, Y + (h - bw * 1.4) / 2, bw);
    if (n < 3) { sw = Math.min(rw, h * 0.5) * (n > 1 ? 0.74 : 1); sh = sw * 1.32; pg.forEach(function (t, i) { page(n > 1 ? sx + i * (rw - sw) : sx + (rw - sw) / 2, n > 1 ? Y + 30 + i * (h - 60 - sh) : Y + (h - sh) / 2, sw, sh, t, b.c, n < 2); }); return; }
    if (n < 5) { sh = (h - 62) / 2; sw = Math.min(sh / 1.2, (rw - 12) / 2); pg.forEach(function (t, i) { page(sx + (rw - sw * 2 - 12) / 2 + i % 2 * (sw + 12), Y + 25 + Math.floor(i / 2) * (sh + 12), sw, sh, t, b.c); }); return; }
    var c = 2, rh = Math.min(62, (h - 84) / Math.ceil(n / c)); pg.forEach(function (t, i) { text(t, sx + rw * (i % c + 0.5) / c, Y + 26 + rh * (Math.floor(i / c) + 0.5), fit(t, rw / c - 14, rh * 0.86)); }); text('ページ', sx + rw / 2, Y + h - 38, 38);
  }

  // 「アオ」は、名前を付けていない記録の初めの名前なので、紙には出さない
  // 紙に出す絵 { hero, mate, pals }（v＝その子の記録、art＝data/art.json、C＝core.js、base＝asobu までの道）。mate＝相棒：はじめに選べる4体のうち、いちばん多くの問題をいっしょに解いた子（同じなら先に仲間になった子）を、今の姿で。先頭の子にしないのは、あとから足した ミナモ・シササ を選び直したお子さんがいるため。pals＝相棒のほかの、仲間になった順に12体まで（連れて行く仲間を変えても、ビルに住む子は変わらない）
  function pics(v, art, C, base) {
    var h = v.hero, D = root.Dress, l = (v.friends && v.friends.length ? v.friends : [v.friend]).filter(Boolean), num = function (id) { return ((h.pal || {})[id] || {}).n || 0; }, mate = l.filter(function (id) { return art.starters[id]; }).reduce(function (a, b) { return !a || num(b) > num(a) ? b : a; }, ''), pal = function (id) { var st = C.stage(v, id) || 1, a = art.starters[id]; return base + (C.isKid(id) || a && st > 1 ? art.kid.joy.replace('{id}', id).replace('{s}', st) : a ? a.joy : art.monster.joy.replace('{id}', id)); };
    return { hero: base + (h.kind === 'girl' ? art.girl.stand.replace('{c}', D.key({ o: h.wear, h: h.hair })) : art.hero.joy.replace('{o}', D.BOY).replace('{w}', 'w0')), mate: mate ? pal(mate) : '', pals: l.filter(function (id) { return id !== mate; }).slice(0, 12).map(pal) };
  }
  // その日に出す紙の種類。ふだんは1日、日曜は1週間、月の終わりの日は1か月（どの日も1人1枚のまま、だんだんまとまる）
  function kind(day) { return span(day, 'm')[1] === day ? 'm' : span(day, 'w')[1] === day ? 'w' : 'd'; }
  // days＝{ 日: 記録 }、o＝{ day, span: 'd'・'w'・'m', name, pics }。その間に宿題の紙を解いていなければ null
  async function sheet(days, o) {
    var k = o.span || 'd', r = span(o.day, k); if (r[1] > o.day) r[1] = o.day; if (!Object.keys(days).some(function (d) { return d >= r[0] && d <= r[1] && has(days[d]); })) return null; var p0 = o.pics || {}, M = make(days, r[0], r[1]), im = await Promise.all([p0.hero, p0.mate].concat(p0.pals || []).map(load)), D = { M: M, a: r[0], b: r[1], span: k, name: o.name === 'アオ' ? '' : o.name, hero: im[0], mate: im[1], pals: im.slice(2).filter(Boolean) };
    var paper = K4.Paper({ ruby: true, foot: '', by: '', bare: 1 }), pages = await paper.run(async function (p) { P = p; g = p.g; (k === 'd' ? drawDay : drawTown)(D); }); return { pages: pages, blob: await K4.pdf(pages), M: M };
  }
  var Kabe = { make: make, kind: kind, label: label, from: from, span: span, pics: pics, sheet: sheet, has: has };
  if (typeof module !== 'undefined') module.exports = Kabe; else root.Kabe = Kabe;
})(typeof window !== 'undefined' ? window : this);
