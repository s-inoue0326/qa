// 家族の街を、歩くマップの町の東に置く（2026-12-29 本人「シムシティっぽく、実際のゲームと繋いで」「続けばヒトが増えて都市になるように」→見本で「この形で作る」）。決まりは README「歩いて行ける 家族の街」
// ・建物は shuukan.js が持つ中継の返事 v.l（[土地の番号, 種類, 進み 0〜7, _, モンスター, だれ]）だけから決まる。ここには何も記録しない（見た数 kids_machi だけ）
// ・街は足すだけ。土地は m 軒目ごとに外へ広がり（GRID）、古い建物ほど階がふえ（floors）、人・車・街灯がふえる。へらない・こわれない
// ・街が無い端末では、マップは前のまま（extend が元の表をそのまま返す）
(function (root) {
  'use strict';
  var WEEK = 7, W0 = 32, X0 = 34, Y0 = 31, UP = { ie: 1, mise: 1, pan: 1, gakko: 1, ie2: 1, tosho: 1, mansion: 1, byoin: 1, tokei: 1 };
  // 土地の広がり方［横の数、上の段、下の段］。入口（y34・35）の上と下から始まる。段の番号は、入口のすぐ上が 0
  var GRID = [[3, 0, 1], [3, 0, 2], [3, -1, 2], [4, -1, 2], [5, -1, 2], [5, -1, 3], [6, -1, 3], [6, -1, 4], [7, -1, 4], [7, -1, 5]], SPOT = [], END = [];
  GRID.forEach(function (g) { var a = []; for (var c = 0; c < g[0]; c++) for (var j = g[1]; j <= g[2]; j++) if (!SPOT.some(function (p) { return p[0] === c && p[1] === j; })) a.push([c, j]); a.sort(function (p, q) { return p[0] + Math.abs(p[1] - 0.4) * 1.1 - q[0] - Math.abs(q[1] - 0.4) * 1.1; }); SPOT = SPOT.concat(a); END.push(SPOT.length); });
  var RANK = [[0, 'むら'], [2, 'まち'], [5, 'おおきな まち'], [10, 'とし'], [20, 'だいとし']];
  var NAME = { ie: 'いえ', mise: 'おみせ', kouen: 'こうえん', eki: 'えき', pan: 'パンやさん', ike: 'いけ', gakko: 'がっこう', ie2: 'いえ', hatake: 'はたけ', tosho: 'としょかん', mansion: 'マンション', fusha: 'ふうしゃ', byoin: 'びょういん', tokei: 'とけいだい', shiro: 'おしろ' };
  function grid(m) { for (var i = 0; i < END.length - 1 && m > END[i];) i++; return GRID[i]; }
  // 古い順に i 番目の建物の階の段（1〜3）。n＝建った数
  function floors(k, i, n) { var a = n - 1 - i; return !UP[k] ? 1 : a >= 10 ? 3 : a >= 4 ? 2 : 1; }
  function rank(n) { var r = 0; RANK.forEach(function (x, i) { if (n >= x[0]) r = i; }); return r; }
  // 人口：できた分（建った数＋今の建物の進み）が進むほど、ふえ方も大きくなる
  function people(n, p) { var t = n + p; return Math.round(5 + 10 * t + 6 * t * t); }
  // 中継の返事 → 街の形。建物が1つも無ければ null
  function town(v) {
    if (!v || !v.l || !v.l.length) return null; var l = v.l.slice().sort(function (a, b) { return a[0] - b[0]; }), n = 0, i = 0, L = [], G = grid(l.length); l.forEach(function (e) { if (e[2] >= WEEK) n++; });
    l.forEach(function (e, q) { var z = SPOT[q % SPOT.length], ok = e[2] >= WEEK, o = { q: e[0], k: NAME[e[1]] ? e[1] : 'ie', x: X0 + z[0] * 5, y: Y0 + z[1] * 5, c: z[0], j: z[1], ok: ok, e: Math.max(0, Math.min(6, e[2] | 0)), mon: ok && e[4] || '', dad: e[5] === 'dad', fam: e[5] === 'fam' }; o.f = ok ? floors(o.k, i++, n) : 0; L = L.filter(function (a) { return a.x !== o.x || a.y !== o.y; }); L.push(o); });   // 49軒より先は、いちばん古い所を建てかえる
    var p = v.fam && +v.fam.p || 0; return { l: L, n: n, r: rank(n), pop: people(n, p), g: G, x1: X0 - 2 + G[0] * 5 + 1, y0: Y0 - 2 + G[1] * 5, y1: Y0 - 2 + (G[2] + 1) * 5 + 1 };
  }
  function isRoad(t, x, y) { if (x === 31) return y === 34 || y === 35 ? 'h' : ''; if (!t || x < 32 || x > t.x1 || y < t.y0 || y > t.y1) return ''; var h = (y - 24) % 5 < 2, v = (x - 32) % 5 < 2; return h && v ? 'x' : h ? 'h' : v ? 'v' : ''; }
  // field.json の表 F に街を足した、新しい表
  function extend(F, t) {
    if (!t) return F; var W = t.x1 + 7, at = {}; t.l.forEach(function (o) { at[o.x + ',' + o.y] = 1; });
    var rows = F.rows.map(function (r, y) { var s = r.slice(0, 31), last = r[31]; if (y === 34 || y === 35) s += '='; else s += y === 33 ? '.' : y >= 30 && y <= 40 ? 'h' : last;   // y33 は人口の看板（通れない）
      for (var x = 32; x < W; x++) { if (isRoad(t, x, y)) s += '='; else if (x <= t.x1 && y >= t.y0 && y <= t.y1) { var i = (x - 34) % 5, j = (y - 26) % 5; s += at[(x - i) + ',' + (y - j)] ? '.' : (i + j) % 2 ? '*' : '.'; } else s += last; } return s; });
    var ev = t.l.map(function (o) { var b = [], x, y; for (y = 0; y < 3; y++) for (x = 0; x < 3; x++) if (x !== 1 || y !== 2) b.push([o.x + x, o.y + y]); return { id: 'shu' + o.q, kind: 'shu', o: o, at: [o.x + 1, o.y + 2], block: b }; }); ev.push({ id: 'shukan', kind: 'shu', at: [31, 33], pop: t.pop });
    return Object.assign({}, F, { rows: rows, w0: W0, ev: F.ev.concat(ev), safe: (F.safe || []).concat([[28, 34, 31, 35], [32, t.y0, t.x1, t.y1]]), town: t });
  }
  var X = { town: town, extend: extend, isRoad: isRoad, floors: floors, rank: rank, people: people, grid: grid, SPOT: SPOT, RANK: RANK, NAME: NAME };
  if (typeof module !== 'undefined') { module.exports = X; return; }
  root.ShuMap = X;

  // ---- 絵 ---- img/shumap/（作り方は README）。1マス128点。a.json＝名前→[幅, 高さ, 足もとの横, 足もとの縦]
  var IM = {}, SIZE = null, V = '', PIC = 'img/shumap/', tm = 0;
// 絵は列に並べて、1度に1枚ずつ・間を0.03秒あけて読み始める。読んでいる途中の物は2枚まで（街の中で再開した時に、古い iPad でまとめて読んで止まらないように）
  var Q = [], busy = 0, pt = 0;
  function pump() { if (pt || busy > 1 || !Q.length) return; pt = setTimeout(function () { pt = 0; var f = Q.shift(); if (f) f(); pump(); }, 30); }
  function img(u) {
    var i = IM[u]; if (i) return i.ok ? i : null; i = IM[u] = new Image();
    Q.push(function () {
      var open = true, t = setTimeout(function () { i.onload = i.onerror = null; i.src = ''; lost(); }, 15000); busy++; function end() { if (!open) return; open = false; clearTimeout(t); busy--; pump(); }   // 15秒たっても来ない絵は、読むのをやめて、後でもう1回
      function lost() { end(); setTimeout(function () { delete IM[u]; if (/-k\.webp|road|dash/.test(u)) soon(); }, 4000); }
      i.onload = function () { clearTimeout(t); t = setTimeout(end, 3000); (i.decode ? i.decode() : Promise.resolve()).catch(function () { }).then(function () { i.ok = 1; end(); if (/-k\.webp|road|dash/.test(u)) soon(); }); };
      i.onerror = lost; i.src = u;
    }); pump(); return null;
  }
  function soon() { clearTimeout(tm); tm = setTimeout(function () { X.rev++; }, 250); }   // 影と道が届いたら、まとめて1回だけ描き直す
  function part(k) { return SIZE && SIZE[k] ? img(PIC + k + '.webp' + V) : null; }
  function name(o) { return o.ok ? o.k + (o.f > 1 ? 'u' + o.f : '') : o.k + '_' + o.e; }
  function put(g, k, x, y, B) { var i = part(k), q, s; if (!i) return null; q = SIZE[k]; s = B / 128; g.drawImage(i, x - q[2] * s, y - q[3] * s, q[0] * s, q[1] * s); return q; }
  X.rev = 0;   // 絵が届くたびにふえる。地面の下絵（walk.js の bed）を描き直す合図
  // 道・影を、地面の絵に足す（tiles.js の A.floor から）
  X.floor = function (t, g, B, x0, y0, x1, y1) {
    var R = part('road'), H = part('dashh'), U = part('dashv'), x, y, k, C = 0.32; if (x1 < 31) return;
    for (y = y0; y <= y1; y++) for (x = Math.max(31, x0); x <= x1; x++) if (isRoad(t, x, y)) {
      var a = !isRoad(t, x - 1, y) && x > 32 || x === 32 && y !== 34 && y !== 35 ? C : 0, b = isRoad(t, x + 1, y) ? 0 : C, c = isRoad(t, x, y - 1) ? 0 : C, d = isRoad(t, x, y + 1) ? 0 : C, w = 1 - a - b, h = 1 - c - d; g.fillStyle = 'rgba(40,46,62,.55)'; g.fillRect((x + a - (a ? 0.05 : 0) - x0) * B, (y + c - (c ? 0.05 : 0) - y0) * B, (w + (a || b ? 0.05 : 0)) * B + 0.5, (h + (c || d ? 0.05 : 0)) * B + 0.5);
      if (R) g.drawImage(R, a * 128, c * 128, w * 128, h * 128, (x + a - x0) * B, (y + c - y0) * B, w * B + 0.5, h * B + 0.5); else { g.fillStyle = '#a9a29c'; g.fillRect((x + a - x0) * B, (y + c - y0) * B, w * B, h * B); }
    }
    for (y = y0 - 1; y <= y1; y++) for (x = Math.max(31, x0 - 1); x <= x1; x++) { k = isRoad(t, x, y); if (k === 'h' && (y - 24) % 5 === 0 && H && x > 31) g.drawImage(H, (x + 0.25 - x0) * B, (y + 0.9 - y0) * B, B * 0.5, B * 0.2); if (k === 'v' && (x - 32) % 5 === 0 && U) g.drawImage(U, (x + 0.9 - x0) * B, (y + 0.25 - y0) * B, B * 0.2, B * 0.5); }
  };
  X.shade = function (t, g, B, x0, y0, x1, y1) {
    if (x1 < 31) return; t.l.forEach(function (o) { if (o.x > x1 + 1 || o.x + 9 < x0 || o.y > y1 + 6 || o.y + 4 < y0) return; var k = name(o), i = SIZE && SIZE[k] && img(PIC + k + '-k.webp' + V), q = SIZE && SIZE[k], s = B / 128; if (!i) return; g.save(); g.globalAlpha = 0.3; g.translate((o.x + 1.5 - x0) * B, (o.y + 2.75 - y0) * B); g.transform(1, 0, -0.34, 0.5, 0, 0); g.drawImage(i, -(q[2] + 32) * s, -(q[3] + 32) * s + 0.2 * B, (q[0] + 64) * s, (q[1] + 64) * s); g.restore(); });
  };
  // E＝{ V, still(), hero() → [x, y], face(モンスターの番号) → 絵, faces() → [{ src, z, flip, ok, rest }], people: [絵…], tree(g, 名前, x, y, B, 大きさ) }
  X.make = function (E) {
    var T = null, KEY = null, L = [], cars = [], last = 0, M = {}; V = E.V || '';
    (function get(n) { fetch(PIC + 'a.json' + V).then(function (r) { return r.json(); }).then(function (j) { SIZE = j; soon(); }).catch(function () { if (n < 20) setTimeout(function () { get(n + 1); }, 4000); }); })(0);
    var tq = 0, seen = -1, lv = null;
    function kept() { try { return JSON.parse(localStorage.getItem('kids_machi')) || {}; } catch (e) { return {}; } }
    function keep(o) { try { localStorage.setItem('kids_machi', JSON.stringify(Object.assign(kept(), o))); } catch (e) { } }
    // 街が前と変わったか。変わっていたら、マップを作り直す
    function key(v) { return v ? JSON.stringify([v.l, v.fam && v.fam.p]) : ''; }
    M.kawatta = function (v) { if (v === lv) return false; lv = v; return key(v) !== KEY; };   // 街を歩いている間に、親が「できた」を付けたか
    M.set = function (v) { var k = key(v); lv = v; if (k === KEY) return false; KEY = k; T = town(v); if (T) { var p = +kept().p || 0; if (T.pop < p) T.pop = p; else keep({ p: T.pop }); }   // 親が「できた」を取り消しても、人口はへらさない
      walkers(); seen = -1; return true; };
    M.map = function (F) { return extend(F, T); }; M.get = function () { return T; };
// 建物の絵の先読み。たて・よことも画面の少し外まで来た物だけを、近い順に0.15秒に1軒ずつ（古い iPad で、まとめて読んで止まらないように）
    function ahead(h, now) {
      if (!SIZE || now < tq || Q.length > 3) return; tq = now + 150; var b = null, bd = 1e9; T.l.forEach(function (o) { var x = Math.abs(o.x + 1.5 - h[0]), y = Math.abs(o.y + 1.5 - h[1]); if (x > 16 || y > 14 || x + y >= bd || !SIZE[name(o)] || IM[PIC + name(o) + '.webp' + V]) return; bd = x + y; b = o; }); if (!b) return;
      ['road', 'dashh', 'dashv', 'akari'].forEach(part); var k = name(b); part(k); img(PIC + k + '-k.webp' + V);
    }
    // 住んでいる人・モンスター・車を決める。人は1軒ごとに階の数だけ（同時に見えるのは画面の中だけなので、絵は出会った時に読む）
    function walkers() {
      L = []; cars = []; if (!T) return; var ok = T.l.filter(function (o) { return o.ok; }), n = 0, P = E.people.length, i;
      ok.forEach(function (o, a) { for (i = 0; i < Math.min(3, o.f + (T.r > 2 ? 1 : 0)); i++) L.push({ o: o, u: E.people[(o.q * 7 + i * 5) % P], v: 0.55 + (o.q * 3 + i * 7) % 5 * 0.09, p: (o.q * 5.3 + i * 5.1) % 14, r: (o.q + i) % 2 ? 1 : -1, z: 2 }); if (o.mon) L.push({ o: o, m: o.mon, v: 0.4 + a % 4 * 0.08, p: a * 3.7 % 14, r: a % 2 ? -1 : 1, z: 1.5 }); });
      T.l.forEach(function (o) { if (!o.ok) L.push({ o: o, u: E.daiku, v: 0.6, p: 4, r: 1, z: 2 }); });   // 建てかけの所の大工さん
      n = Math.min(8, ok.length < 2 ? 0 : 1 + (ok.length >> 2)); for (i = 0; i < n; i++) { var b = SPOT[(i * 5 + 1) % Math.min(SPOT.length, T.g[0] * (T.g[2] - T.g[1] + 1))]; if (cars.some(function (c) { return c.x === X0 + b[0] * 5 && c.y === Y0 + b[1] * 5; })) continue; cars.push({ x: X0 + b[0] * 5, y: Y0 + b[1] * 5, c: i % 3, s: i * 4.3, v: 1.5 + i % 3 * 0.3 }); }
    }
    // 土地のまわりを1周する道の上の場所。d＝角からの長さ、a＝土地のふちからの はみ出し。足もとの [横, 縦, 横の向き, 縦の向き]
    function ring(o, d, ax, up, dn) { var w = 3 + ax * 2, h = 3 + up + dn, c = 2 * (w + h); d = ((d % c) + c) % c; var l = o.x - ax, r = o.x + 3 + ax, t = o.y - up, b = o.y + 3 + dn; return d < h ? [l, t + d, 0, 1] : d < h + w ? [l + d - h, b, 1, 0] : d < 2 * h + w ? [r, b - (d - h - w), 0, -1] : [r - (d - 2 * h - w), t, -1, 0]; }
    // 画面の近くにいる人・車・街灯。walk.js の extras の形で返す
    M.extras = function () {
      var out = [], now = performance.now(), dt = Math.min(0.1, (now - last) / 1000), h = E.hero(), st = E.still(), p; last = now; if (!T || !h || h[0] < 18) return out; ahead(h, now);
      function far(x, y) { return Math.abs(x - h[0]) > 12 || Math.abs(y - h[1]) > 12; }
      L.forEach(function (a) {
        if (far(a.o.x + 1.5, a.o.y + 1.5)) return; if (!st) a.p += dt * a.v * a.r; p = ring(a.o, a.p, 0.22, 0.1, 0.18); var f = a.m ? E.face(a.m) : { idle: a.u }, q = f && img(f.idle); if (!q) return; var dx = p[2] * a.r;
        out.push({ img: q, x: p[0] - 0.5, y: p[1] - 0.9, size: a.z, dy: st ? 0 : -Math.abs(Math.sin(a.p * 5)) * 0.05, flip: dx ? f.flip ? dx > 0 : dx < 0 : false });
      });
      cars.forEach(function (c) {
        if (far(c.x + 1.5, c.y + 1.5)) return; var p, z = ring(c, c.s + 1.5, 0.55, 0.35, 1.12); if (!st && !(Math.abs(z[0] - h[0] - 0.5) < 1.5 && Math.abs(z[1] - h[1] - 0.8) < 1.3)) c.s += dt * c.v; p = ring(c, c.s, 0.55, 0.35, 1.12);   // 主人公が前にいたら待つ
        out.push({ x: p[0] - 0.5, y: p[1] - 0.92, size: 2, draw: function (g, X1, Y1, B) { var k = p[2] ? 'car' + c.c : (p[3] > 0 ? 'carv' : 'carb') + c.c, q = SIZE && SIZE[k], im = part(k), s = B / 128; if (!im) return true; g.fillStyle = 'rgba(20,30,40,.28)'; g.fillRect(X1 - q[0] * s / 2 + B * 0.05, Y1 - B * 0.12, q[0] * s, B * 0.17); g.save(); g.translate(X1, Y1); if (p[2] > 0) g.scale(-1, 1); g.drawImage(im, -q[0] * s / 2, -q[1] * s, q[0] * s, q[1] * s); g.restore(); return true; } });
      });
      if (T.r > 0) T.l.forEach(function (o) { if (o.ok && !far(o.x, o.y)) out.push({ x: o.x - 0.66, y: o.y + 2.13, size: 1, draw: function (g, X1, Y1, B) { var i = part('akari'), q = SIZE && SIZE.akari, s = B / 128; if (i) g.drawImage(i, X1 - q[0] * s / 2, Y1 - q[1] * s, q[0] * s, q[1] * s); return true; } }); });   // 歩道の角
      return out;
    };
    // 建物と、建てかけの所。出来事の見た目（ui.js の LOOK.shu）
    M.look = function (e) { var o = e.o; return { size: 4.5, draw: function (g, x, y, B) { return draw(o, g, x, y + 0.08 * B, B); } }; };
    function draw(o, g, x, y, B) {
      var k = name(o), q = SIZE && SIZE[k], b = SIZE && SIZE[o.k], H = !b ? 5 : o.ok ? q[3] / 128 : 3 + (b[1] / 128 - 3) * (o.e + 0.4) / WEEK, h = E.hero(), ura = h && h[0] >= o.x - 1 && h[0] <= o.x + 3 && h[1] < o.y && h[1] > o.y - 4, hid = q && h && !(o.k === 'kouen' || o.k === 'ike' || o.k === 'hatake') && h[0] >= o.x && h[0] <= o.x + 2 && h[1] < o.y && h[1] + 0.9 > o.y + 3 - H; if (hid) g.globalAlpha = 0.28;   // 建物のうらへ回った時は、すかして主人公を見せる
      if (!part(k)) { g.fillStyle = 'rgba(120,90,50,.35)'; g.fillRect(x - 1.5 * B, y - 3 * B, 3 * B, 3 * B); } else put(g, k, x, y, B);
      if (o.ok && o.k === 'kouen') { E.tree(g, 't1', x + 0.7 * B, y - 1.4 * B, B, 1.05); E.tree(g, 't0', x - 0.9 * B, y - 1.8 * B, B, 0.8); } g.globalAlpha = 1;
      if (!o.fam || o.ok) return true; var f = E.faces(); if (!f.length) return true; var t = Math.max(1.5 * B, y - (ura ? 2.15 : Math.min(2.5, H)) * B); return function () { bubble(g, x, t, B, f); };
    }
    // だれが できたか。✓＝できた、点線の丸＝これから、パラソル＝お休み。人ごとの日数は出さない
    function bubble(g, X1, Y, B, f) {
      var n = f.length, z = Math.min(0.8, 4.6 / n), w = B * (z * n / 2 + 0.05), h = B * 1.02, r = B * 0.16; g.save(); g.fillStyle = '#fff8e6'; g.strokeStyle = '#5a3216'; g.lineWidth = Math.max(3, B * 0.07); g.lineJoin = 'round';
      g.beginPath(); g.moveTo(X1 - w + r, Y - h); g.lineTo(X1 + w - r, Y - h); g.quadraticCurveTo(X1 + w, Y - h, X1 + w, Y - h + r); g.lineTo(X1 + w, Y - r); g.quadraticCurveTo(X1 + w, Y, X1 + w - r, Y); g.lineTo(X1 + B * 0.16, Y); g.lineTo(X1, Y + B * 0.2); g.lineTo(X1 - B * 0.16, Y); g.lineTo(X1 - w + r, Y); g.quadraticCurveTo(X1 - w, Y, X1 - w, Y - r); g.lineTo(X1 - w, Y - h + r); g.quadraticCurveTo(X1 - w, Y - h, X1 - w + r, Y - h); g.closePath(); g.stroke(); g.fill();
      f.forEach(function (o, i) {
        var q = img(o.src), cx = X1 + (i - (n - 1) / 2) * z * B, cy = Y - h * 0.5, s = B * z * o.z, bx = cx + B * z * 0.3, by = cy + B * 0.27, R = B * 0.16;
        if (q) { g.save(); g.beginPath(); g.rect(cx - z * B * 0.62, Y - h, z * B * 1.24, h); g.clip(); g.globalAlpha = o.ok ? 1 : 0.5; g.translate(cx, Y - B * 0.06); if (o.flip) g.scale(-1, 1); g.drawImage(q, -s / 2, -s * 0.95, s, s * q.naturalHeight / q.naturalWidth); g.restore(); }
        if (o.rest) { g.font = B * 0.34 + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText('⛱️', bx, by); return; }
        g.beginPath(); g.arc(bx, by, R, 0, 7); g.fillStyle = o.ok ? '#2f9e44' : '#fff'; g.fill(); g.lineWidth = B * 0.035; g.strokeStyle = o.ok ? '#fff' : '#a89f8a'; g.setLineDash(o.ok ? [] : [B * 0.06, B * 0.05]); g.stroke(); g.setLineDash([]); if (o.ok) { g.beginPath(); g.moveTo(bx - R * 0.45, by); g.lineTo(bx - R * 0.1, by + R * 0.35); g.lineTo(bx + R * 0.5, by - R * 0.38); g.strokeStyle = '#fff'; g.lineWidth = B * 0.055; g.stroke(); }
      }); g.restore();
    }
    // 街へ入った時、前に見た時から建物がふえていたら1回だけ [絵, 字]。見た数は、この端末だけの kids_machi
    M.news = function () {
      if (!T || T.n === seen) return null; seen = T.n; var d = kept(); if (!(d.n >= 0)) d = { n: T.n, r: T.r, a: 1 }; else if (T.n <= d.n) return null; else d = { n: T.n, r: T.r, up: T.r > d.r }; keep({ n: T.n, r: T.r }); if (d.a) return null;
      var o = T.l.filter(function (x) { return x.ok; }).pop(); return [o ? PIC + name(o) + '.webp' + V : '', d.up ? RANK[T.r][1] + 'に なったよ！' : 'たてものが できたよ！'];
    };
    M.icon = function () { var o = T && T.l.filter(function (x) { return x.ok; }).pop(); return o ? PIC + name(o) + '.webp' + V : ''; };
    return M;
  };
})(typeof window === 'undefined' ? globalThis : window);
