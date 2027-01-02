// 小さい子の入口の、指で線を引く遊び3つ：ten 点つなぎ（見本と同じ形）、musubi 数の線結び＋数字なぞり、meiro 迷路。
// 問題は毎回自動で作る（make は画面を使わない。test/yubi.js で確かめる）。字を読めなくても、声と絵で進む。時間の制限なし、まちがいで減る物なし。1回3問。
// 使い方：Yubi.play({ box, kind, lv, speak, sound(名), pet 喜ぶ絵, me いつもの絵, eat 紙を食べる絵の中身（taberu.js の put に渡す物。無ければ出さない）, still }) → { ok 手助けなしでできた数 }。やめたら null
// 1問だけ：Yubi.one({ box, kind, lv, speak, sound, me（迷路で動かす絵）, still, demo 指の手本を見せる, was 前の問題 }) → true／false／null
// 1回でできたごほうび（点つなぎ・かずつなぎだけ）：coin＝1回でできた時のコインの数（無ければ、札もごほうびも出さない）、tame＝やる前に動く見本を見せる、was1＝前にまちがえたまま閉じた問題（同じ問題を、コインなしで出す）、
//   lost(問題)＝はじめてまちがえた時、won()＝1回でできた時（すぐ呼ぶ）、each(問題, できたか, { ip 1回でできたら1, ms まちがえた数 })。できたか（true／false）の決まりは、前と同じ
// なぞりだけ使う：new Yubi.Trace([[[x,y]…]…画ごとの点], { w, h 点の枠の大きさ, r 指のずれを許す幅 })。draw(svg,W,H)・down・move・up・done を持つ
(function (root) {
  'use strict';
  var N = 3, KINDS = ['ten', 'musubi', 'meiro'], LV = { ten: 10, musubi: 6, meiro: 10 };
  var NUM = ['', 'いち', 'に', 'さん', 'し', 'ご', 'ろく', 'しち', 'はち', 'きゅう', 'じゅう', 'じゅういち', 'じゅうに', 'じゅうさん', 'じゅうよん', 'じゅうご', 'じゅうろく', 'じゅうなな', 'じゅうはち', 'じゅうきゅう', 'にじゅう'];
  var THING = ['🍎', '🍓', '🐟', '🚗', '🐤', '🍙', '🌷', '🥕', '🍩', '⚽', '🐸'], FOOD = ['🍎', '🍙', '🍓', '🍌', '🍩'];
  // 星（⭐）は数える物に入れない（上の札の、もらえる星とまぎれるため）
  function int(a, b, r) { return a + Math.floor(r() * (b - a + 1)); }
  function mix(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ================ 問題を作る ================
  // ---- 点つなぎ ---- 点は n×n。線は、となりの点どうしの短い線（e＝'小さい番号-大きい番号'）に分けて持つ。長い線を1回で引いても、点ごとに引いても同じになる
  // 名前のある形（自作）。[名前, 折れ線…]
  var KATA = {
    1: [['やま', [[0, 2], [1, 1], [2, 2]]], ['たに', [[0, 0], [1, 1], [2, 0]]], ['かど', [[0, 0], [0, 2], [2, 2]]], ['かど', [[0, 0], [2, 0], [2, 2]]]],
    2: [['さんかく', [[0, 2], [1, 1], [2, 2], [0, 2]]], ['さんかく', [[0, 0], [0, 2], [2, 2], [0, 0]]], ['しかく', [[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]]], ['しかく', [[0, 1], [1, 1], [1, 2], [0, 2], [0, 1]]], ['だいや', [[1, 0], [2, 1], [1, 2], [0, 1], [1, 0]]]],
    3: [['おうち', [[0, 1], [1, 0], [2, 1], [2, 2], [0, 2], [0, 1], [2, 1]]], ['てがみ', [[0, 0], [2, 0], [2, 2], [0, 2], [0, 0], [1, 1], [2, 0]]], ['はた', [[0, 2], [0, 0], [1, 0], [1, 1], [0, 1]]], ['ふね', [[1, 1], [1, 0], [2, 1], [0, 1], [1, 2], [2, 1]]], ['りぼん', [[0, 0], [2, 2], [2, 0], [0, 2], [0, 0]]]]
  };
  function key(a, b) { return a < b ? a + '-' + b : b + '-' + a; }
  function units(a, b, n) {                      // 点a→点b を、短い線に分ける。まっすぐ（たて・横・ななめ）でなければ null
    var ax = a % n, ay = (a - ax) / n, bx = b % n, by = (b - bx) / n, dx = bx - ax, dy = by - ay, k = Math.max(Math.abs(dx), Math.abs(dy)), l = []; if (!k || dx && dy && Math.abs(dx) !== Math.abs(dy)) return null;
    for (var i = 0; i < k; i++) l.push(key(a + i * (dx / k + dy / k * n), a + (i + 1) * (dx / k + dy / k * n))); return l;
  }
  // 段ごとの、線の数（点をまたぐ長い線も1本）。0〜4は3×3、5〜7は4×4、8〜9は5×5の点
  var SEN = { 3: [4, 5], 4: [5, 7], 5: [6, 8], 6: [8, 10], 7: [10, 12], 8: [8, 10], 9: [11, 13] };
  function ten(lv, r) {
    var n = lv >= 8 ? 5 : lv >= 5 ? 4 : 3, e = {}, name = '', at = function (p) { return p[1] * n + p[0]; }, walk = [];
    function add(a, b) { var u = units(a, b, n), f = u.some(function (k) { return !e[k]; }); u.forEach(function (k) { e[k] = 1; }); walk.push([a, b]); return f; }
    var L = KATA[lv];
    if (lv === 0) { var a = int(0, 8, r), c = []; for (var b = 0; b < 9; b++) { var u = units(a, b, n); if (u) c.push(b); } add(a, c[int(0, c.length - 1, r)]); }
    else if (L && (lv < 3 || r() < 0.6)) { var k = L[int(0, L.length - 1, r)]; name = k[0]; for (var i = 1; i < k[1].length; i++) add(at(k[1][i - 1]), at(k[1][i])); }
    else {
      var want = int(SEN[lv][0], SEN[lv][1], r), cur = int(0, n * n - 1, r), seen = [cur], dir = 0, m = 0;
      for (var g = 0; g < 400 && m < want; g++) {
        var to = int(0, n * n - 1, r), uu = units(cur, to, n), d = uu && (to - cur) / uu.length; if (!uu || Math.abs(d) === Math.abs(dir) || uu.some(function (q) { return e[q]; })) continue;
        add(cur, to); m++; dir = d; cur = to; seen.push(to); if (r() < 0.25) { cur = seen[int(0, seen.length - 1, r)]; dir = 0; }
      }
      var xs = {}, ys = {}; Object.keys(e).forEach(function (q) { q.split('-').forEach(function (v) { xs[v % n] = 1; ys[Math.floor(v / n)] = 1; }); }); if (Object.keys(xs).length < 3 || Object.keys(ys).length < 3 || m < want) return ten(lv, r);
    }
    return { key: Object.keys(e).sort().join(), n: n, e: Object.keys(e).sort(), name: name, walk: walk };
  }
  // ---- 数の線結び ---- 左に絵のまとまり（a）、右に数字（b）。t＝最後になぞる数字。[数字の数, いちばん小さい数, 大きい数]
  // 絵も数字も4つずつで、全部つながる（本人 2027-01-01。絵を1つ余らせた ?v=224 は「全部つながっていない」と見えた）。どの数にも1つちがいの数を入れて、数えないと決まらないようにする
  var RANGE = [[2, 1, 3], [4, 1, 5], [4, 2, 10], [4, 6, 13], [4, 11, 16], [4, 11, 20]];
  function musubi(lv, r) {
    var g = RANGE[lv], all = [], a, b, th = mix(THING, r).slice(0, g[0]); for (var i = g[1]; i <= g[2]; i++) all.push(i);
    do a = mix(all, r).slice(0, g[0]); while (lv && !a.every(function (v) { return a.indexOf(v - 1) >= 0 || a.indexOf(v + 1) >= 0; }));
    b = mix(a, r); if (b.join() === a.join()) b.push(b.shift());
    return { key: a.slice().sort().join(), a: a, b: b, th: th, dots: lv === 0, t: b[int(0, b.length - 1, r)] };
  }
  // ---- 迷路 ---- 形は自作の10こ。いちばん遠い2ますを、始まりと終わりにする
  function el(x, y, a, b, rx, ry) { return Math.hypot((x - a) / rx, (y - b) / ry) <= 1; }
  var MASK = {
    maru: function (x, y) { return Math.hypot(x, y) <= 1.04; }, heart: function (x, y) { y = -y * 1.15 + 0.15; x *= 1.15; var q = x * x + y * y - 1; return q * q * q - x * x * y * y * y <= 0.02; },
    ouchi: function (x, y) { return y < -0.1 ? Math.abs(x) <= (y + 1.12) * 1.15 : Math.abs(x) <= 0.78; }, kinoko: function (x, y) { return y < 0.15 ? Math.hypot(x, (y - 0.15) * 0.85) <= 1.02 : Math.abs(x) <= 0.45; },
    sakana: function (x, y) { return Math.hypot((x + 0.25) / 0.8, y / 0.72) <= 1 || x > 0.35 && Math.abs(y) <= (x - 0.2) * 1.1; },
    neko: function (x, y) { return el(x, y, 0, 0.2, 1.02, 0.82) || y < 0 && y > -1.02 && Math.abs(Math.abs(x) - 0.66) <= (y + 1.06) * 0.42; }, kumo: function (x, y) { return el(x, y, -0.55, 0.3, 0.5, 0.66) || el(x, y, 0, -0.1, 0.6, 0.92) || el(x, y, 0.56, 0.25, 0.48, 0.72); },
    fune: function (x, y) { return y > 0.25 ? Math.abs(x) <= 1.02 - (y - 0.25) * 0.55 : y > 0 ? Math.abs(x) <= 0.3 : Math.abs(x) <= (y + 1.1) * 0.85; }, kame: function (x, y) { return el(x, y, -0.15, -0.05, 0.86, 0.9) || el(x, y, 0.76, 0.1, 0.3, 0.42) || y > 0.4 && (Math.abs(x + 0.6) <= 0.2 || Math.abs(x - 0.3) <= 0.2); },
    kaban: function (x, y) { return y > -0.45 ? Math.abs(x) <= 1.02 : Math.abs(x) <= 0.62 && (y < -0.7 || Math.abs(x) >= 0.3); }
  };
  // 段ごとの、ますの数（形で切りぬく前）。4〜7 は形の中を通る長い迷路で、5歳は4から（紙の「むずかしい」に近い）。8〜9 は、ますを増やすだけでなく、行き止まりまで遠い ちがう道（FUKA ます以上）が多い物を選ぶ＝先を見て決める力がいる
  var MASU = [6, 12, 24, 48, 110, 150, 200, 260, 340, 430], FUKA = [3, 3, 3, 3, 3, 3, 3, 3, 9, 12], MZ = 34;
  // o＝{ W, H 絵を置ける広さ（px） }。ますは、指で通れる大きさ（MZ）より小さくしない
  function meiro(lv, r, o) {
    var W = o && o.W || 760, H = o && o.H || 800, sh = lv >= 4; if (sh) { W = Math.min(W, H * 1.35); H = Math.min(H, W * 1.35); } var z = Math.max(MZ, Math.sqrt(W * H / MASU[lv])), w = Math.max(2, Math.round(W / z)), h = Math.max(2, Math.round(H / z)), L = [], x;
    while (w * MZ > W && w > 2) w--; while (h * MZ > H && h > 2) h--; if (!lv && w * h > 9) { w = Math.min(w, 3); h = Math.min(h, 3); } sh = sh && w > 7 && h > 7;
    // 何回か作り、正しい道が長すぎず短すぎず、まよう分かれ道が多い物を選ぶ
    for (var i = 0; i < (lv < 2 ? 1 : lv < 8 ? 14 : 30); i++) { x = hore(w, h, sh ? mix(Object.keys(MASK), r)[0] : '', lv, r); x.pt = x.way + Math.min(8, x.trap) * 0.06 - Math.max(0, x.way - 0.5) * 2; L.push(x); } return L.sort(function (a, b) { return b.pt - a.pt; })[0];
  }
  function hore(w, h, sh, lv, r) {
    var on = [], c, n = w * h, i, j; for (i = 0; i < n; i++) on[i] = !sh || MASK[sh](((i % w) + 0.5) / w * 2 - 1, (Math.floor(i / w) + 0.5) / h * 2 - 1);
    function near(i) { var x = i % w, l = []; if (x > 0) l.push(i - 1); if (x < w - 1) l.push(i + 1); if (i >= w) l.push(i - w); if (i + w < n) l.push(i + w); return l.filter(function (q) { return on[q]; }); }
    var best = [], tag = {}; for (i = 0; i < n; i++) if (on[i] && !tag[i]) { c = [i]; tag[i] = 1; for (j = 0; j < c.length; j++) near(c[j]).forEach(function (q) { if (!tag[q]) { tag[q] = 1; c.push(q); } }); if (c.length > best.length) best = c; } for (i = 0; i < n; i++) on[i] = false; best.forEach(function (i) { on[i] = true; });   // はなれ島は使わない
    var open = {}, seen = {}, st = [best[int(0, best.length - 1, r)]]; seen[st[0]] = 1;
    while (st.length) { c = st[lv > 3 && r() < 0.07 ? int(0, st.length - 1, r) : st.length - 1]; var l = near(c).filter(function (q) { return !seen[q]; }); if (!l.length) { st.splice(st.indexOf(c), 1); continue; } j = l[int(0, l.length - 1, r)]; open[key(c, j)] = 1; seen[j] = 1; st.push(j); }
    function go(c) { return near(c).filter(function (q) { return open[key(c, q)]; }); }
    function far(s) { var D = {}; D[s] = 0; var q = [s]; for (var k = 0; k < q.length; k++) go(q[k]).forEach(function (z) { if (D[z] === undefined) { D[z] = D[q[k]] + 1; q.push(z); } }); return { D: D, at: q[q.length - 1] }; }
    var s = far(best[0]).at, f = far(s), g = f.at, D = far(g).D, trap = 0, on1 = {}, p = s; if (s % w > g % w) { i = s; s = g; g = i; D = f.D; p = s; }   // 左から右へ
    while (p !== g) { on1[p] = 1; p = go(p).filter(function (q) { return D[q] < D[p]; })[0]; } on1[g] = 1;
    function deep(c, from, k) { return k <= 0 || go(c).some(function (q) { return q !== from && deep(q, c, k - 1); }); }
    Object.keys(on1).forEach(function (c) { c = +c; if (c !== g) go(c).forEach(function (q) { if (!on1[q] && deep(q, c, FUKA[lv])) trap++; }); });   // FUKA より深く入ってしまう、ちがう道の数
    return { key: s + '>' + g + Object.keys(open).join(), w: w, h: h, on: on, open: open, s: s, g: g, D: D, len: D[s], sh: sh, trap: trap, way: D[s] / best.length, food: FOOD[int(0, FOOD.length - 1, r)], near: near };
  }
  var MAKE = { ten: ten, musubi: musubi, meiro: meiro };
  function make(kind, lv, r, was, o) { var x; for (var i = 0; i < 20; i++) { x = MAKE[kind](lv, r, o); if (x.key !== was) break; } return x; }
  // 3問とも手助けなしなら次の段、1問以下なら前の段
  function next(kind, lv, ok) { return Math.max(0, Math.min(LV[kind] - 1, lv + (ok === N ? 1 : ok < 2 ? -1 : 0))); }
  // その子の今の段。まだ遊んでいなければ、年から決める
  function level(S, kind) {
    if (kind === 'meiro' && S.age >= 5 && !S.m2) { S.m2 = 1; S.lv.meiro = 4; }   // 迷路の段を作り直した（?v=78）。前の段の記録は、短い迷路の物なので使わない
    var v = S.lv[kind]; return v == null ? (S.age >= 5 ? kind === 'musubi' ? 2 : kind === 'ten' ? 3 : 1 : 0) : Math.max(0, Math.min(LV[kind] - 1, v));
  }
  // 案内の文。n＝何問か。答えは書かない。声で15秒まで（test/yubi.js が長さを見る）
  function dot(c) { return '<circle r="13" fill="' + (c || '#27407a') + '"/>'; }
  var AN = {
    ten: { t: 'てんつなぎ', m: [dot(), dot(), dot()], goal: 'みほんと おなじ かたちを、Nつ かこう。せんが ぜんぶ かけたら できあがり。', how: 'てんを ゆびで おさえて、つぎの てんまで うごかしてね。' },
    musubi: { t: 'かずつなぎ', m: ['<g transform="translate(-13 0) scale(.62)"><g transform="translate(-6 0)"><circle r="17" fill="#ff5a4d" stroke="#2b2340" stroke-width="3"/></g><g transform="translate(38 0)"><circle r="17" fill="#ff5a4d" stroke="#2b2340" stroke-width="3"/></g></g>', '', '<rect x="-22" y="-24" width="44" height="48" rx="8" fill="#fff3cf" stroke="#c98a1b" stroke-width="3"/><text y="13" text-anchor="middle" font-size="36" font-weight="900" fill="#14285e">2</text>'], goal: 'えを かぞえて、おなじ かずの すうじと つなごう。Nかい できたら おしまい。', how: 'えを ゆびで おさえて、すうじまで せんを ひいてね。' },
    meiro: { t: 'めいろ', m: ['kid', '', 'apple'], goal: 'なかまを、ごはんまで つれていこう。めいろを Nつ とおれたら おしまい。', how: 'なかまを ゆびで おさえて、みちを なぞってね。いきどまりなら、もどろう。' }
  };
  function annai(kind, n) { var a = AN[kind]; return a && { id: kind, t: a.t, te: { k: 'nazoru', m: a.m }, goal: a.goal.replace(/N(つ|かい)/, function (_, w) { return n + w; }), how: a.how }; }
  var api = { N: N, annai: annai, KINDS: KINDS, LV: LV, NUM: NUM, make: make, next: next, level: level, max: function (S, kind) { return LV[kind] - 1; }, units: units };
  if (typeof module !== 'undefined') { module.exports = api; return; }
  root.Yubi = api;

  // ================ 画面 ================
  var NS = 'http://www.w3.org/2000/svg';
  function E(p, n, a, t) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; p.appendChild(e); return e; }
  function pts(l) { return l.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function emo(p, t, x, y, z, a) { var e = E(p, 'text', { x: x, y: y, dy: '.36em', 'text-anchor': 'middle', 'font-size': z }, t); for (var k in a || {}) e.setAttribute(k, a[k]); return e; }
  // 遊びの部品の決まり：draw(svg,W,H) 描く（大きさが変わったら呼び直す）、down(p) つかめたら true、move(p)、up(p)、route() 手本の指の道、finish(問の終わり)・help(手助けした)・ng(まちがい) は殻が入れる

  // ---- 点つなぎ ----
  var CORE = 0.2;   // ちがう点に「行った」と見る近さ（点と点の間の何割か）。点の絵（0.11）より少し外まで
  function Ten(x) { this.x = x; this.got = {}; this.miss = 0; this.at = null; this.st = null; this.fr = 0; }
  Ten.prototype = {
    say: 'みほんと おなじ かたちを、ゆびで かいてね', q: 'おなじ かたちを かこう',
    draw: function (S, W, H) {
      var g = this, n = g.x.n, wide = W > H, z = wide ? Math.min(H - 12, (W - 30) / 2) : Math.min(W - 12, (H - 24) / 2), m = wide ? z : Math.min(z, (H - z - 24)), pad = 0.17;
      if (!wide) { m = Math.min(W - 12, (H - 24) * 0.44); z = Math.min(W - 12, H - 24 - m); }
      var A = wide ? [(W - z * 2 - 18) / 2, (H - z) / 2] : [(W - m) / 2, 6], B = wide ? [A[0] + z + 18, A[1]] : [(W - z) / 2, m + 18];
      function pos(o, k) { return function (i) { return [o[0] + k * (pad + (1 - pad * 2) * (i % n) / (n - 1)), o[1] + k * (pad + (1 - pad * 2) * Math.floor(i / n) / (n - 1))]; }; }
      var pa = pos(A, m), pb = g.P = pos(B, z), sp = g.sp = z * (1 - pad * 2) / (n - 1), sm = m * (1 - pad * 2) / (n - 1);
      E(S, 'rect', { x: A[0], y: A[1], width: m, height: m, rx: 16, fill: '#fff3cf', stroke: '#c98a1b', 'stroke-width': 3 }); E(S, 'rect', { x: B[0], y: B[1], width: z, height: z, rx: 16, fill: '#fff', stroke: '#7d8aa5', 'stroke-width': 3 });
      var ma = E(S, 'g', { stroke: '#8a4300', 'stroke-width': Math.max(5, sm * 0.1), 'stroke-linecap': 'round' }); g.mg = ma; g.ink = E(S, 'g', { stroke: '#e8543f', 'stroke-width': Math.max(7, sp * 0.12), 'stroke-linecap': 'round' });
      g.live = E(S, 'line', { stroke: '#ffb52e', 'stroke-width': Math.max(7, sp * 0.12), 'stroke-linecap': 'round', visibility: 'hidden' });
      g.ln = function (p, k, o) { var v = k.split('-'), a = o(+v[0]), b = o(+v[1]); return E(p, 'line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], 'data-k': k }); };
      g.x.e.forEach(function (k) { g.ln(ma, k, pa); }); Object.keys(g.got).forEach(function (k) { g.ln(g.ink, k, pb); }); g.dots = [];
      for (var i = 0; i < n * n; i++) { var a = pa(i), b = pb(i); E(S, 'circle', { cx: a[0], cy: a[1], r: Math.max(5, sm * 0.08), fill: '#3a2a1a' }); g.dots.push(E(S, 'circle', { cx: b[0], cy: b[1], r: Math.max(8, sp * 0.11), fill: '#27407a' })); }
    },
    hit: function (p, k) { var g = this, best = -1, d = g.sp * k; for (var i = 0; i < g.x.n * g.x.n; i++) { var q = dist(g.P(i), p); if (q < d) { d = q; best = i; } } return best; },
    lit: function () { var g = this; g.dots.forEach(function (c, i) { c.setAttribute('fill', i === g.at ? '#e8543f' : '#27407a'); }); },
    down: function (p) { var i = this.hit(p, 0.5); if (i < 0) return false; this.at = i; this.st = null; this.drew = false; this.lit(); this.move(p); return true; },
    move: function (p) {
      var g = this, i = g.hit(p, 0.3), a = g.P(g.at); if (i === g.at) g.back(); else if (i >= 0 && !g.link(i) && dist(g.P(i), p) < g.sp * CORE) g.pass(i); a = g.P(g.at); var L = g.live; if (dist(a, p) < g.sp * 0.15) return L.setAttribute('visibility', 'hidden'); L.setAttribute('x1', a[0]); L.setAttribute('y1', a[1]); L.setAttribute('x2', p[0]); L.setAttribute('y2', p[1]); L.setAttribute('visibility', 'visible');
    },
    link: function (i) { var g = this, u = units(g.at, i, g.x.n); if (!u || u.some(function (k) { return g.x.e.indexOf(k) < 0; })) return false; if (g.st) g.stray(); u.forEach(function (k) { if (g.got[k]) return; g.got[k] = 1; g.drew = true; g.ln(g.ink, k, g.P); g.sound('put'); }); g.at = i; g.lit(); return true; },
    full: function () { return Object.keys(this.got).length === this.x.e.length; },
    // 「1回でできたか」だけに使う、通りすぎたまちがい。ちがう点の まん中（CORE）まで行って、①そこから先へ進んだ ②べつの ちがう点へも行った ③そのまま はなした、のどれかで1つ。
    // 点のそばを かすっただけ・1度だけ気づいて もとの点へもどった時は、まちがいにしない。できたか（ok）・手がかりを出す回数（miss）には数えない
    pass: function (i) { if (this.full()) return; if (this.st && this.st[1] !== i) this.stray(); this.st = [this.at, i]; },
    back: function () { if (this.st && this.fr++) this.stray(); this.st = null; },
    stray: function () { var s = this.st; this.st = null; if (this.oops()) { this.gray(s); this.mihon(); } },
    gray: function (s) { var g = this, a = g.P(s[0]), b = g.P(s[1]), l = E(g.ink, 'line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: '#9aa3b5', class: 'ybf' }); setTimeout(function () { l.remove(); }, 900); },
    mihon: function () { var g = this; g.tell('もう いちど、みほんを みてみよう'); g.mg.classList.add('ybm'); setTimeout(function () { g.mg.classList.remove('ybm'); }, 1300); },
    up: function (p) {
      var g = this, i = g.cut ? -1 : g.hit(p, 0.45); g.live.setAttribute('visibility', 'hidden'); var bad = i >= 0 && i !== g.at && !g.link(i) ? [g.at, i] : null; if (bad && g.drew && dist(g.P(i), p) > g.sp * 0.3) bad = null;   // 合った線の先へ、少し行きすぎて はなしただけ
      g.at = null; g.lit();   // できたか（ok）は、指をはなした所の点だけを見る。通りすぎた点は、まちがいにしない
      if (g.full()) return g.finish(g.miss <= (g.x.e.length > 4 ? 1 : 0), (g.x.name ? g.x.name + '！' : '') + 'できた！');
      if (!bad) { if (g.st && !g.cut) g.stray(); return; } g.st = null; g.miss++; g.oops(); g.gray(bad);
      if (g.miss % 3) g.mihon(); else { g.help(); g.tell('ひかる せんを かいてみよう'); g.hint(); }
    },
    left: function () { var g = this; return g.x.e.filter(function (k) { return !g.got[k]; }); },
    hint: function () { var g = this, k = g.left()[0]; if (!k) return; [].forEach.call(g.mg.children, function (l) { l.classList.toggle('ybh', l.dataset.k === k); }); var l = g.ln(g.ink, k, g.P); l.setAttribute('class', 'ybg'); setTimeout(function () { l.remove(); }, 6000); g.hand(); },
    route: function () { var k = this.left()[0]; return k ? k.split('-').map(function (i) { return this.P(+i); }, this) : []; }
  };

  // ---- 数の線結び ----
  function Musubi(x) { this.x = x; this.ok = {}; this.miss = 0; this.from = null; }
  Musubi.prototype = {
    say: 'かぞえて、おなじ かずと、せんで つなごう', q: 'おなじ かずと つなごう',
    draw: function (S, W, H) {
      var g = this, k = g.x.a.length, m = 6, gap = 8, rh = (H - m * 2 - gap * (k - 1)) / k, cw = W * 0.56, kb = g.x.b.length, rb = (H - m * 2 - gap * (kb - 1)) / kb, nw = Math.min(W * 0.24, rb * 1.5), nx = W - m - nw; g.A = []; g.B = []; g.it = []; g.box = [];
      g.ink = E(S, 'g', { stroke: '#e8543f', 'stroke-width': 8, 'stroke-linecap': 'round' }); g.live = E(S, 'line', { stroke: '#ffb52e', 'stroke-width': 8, 'stroke-linecap': 'round', visibility: 'hidden' });
      g.x.a.forEach(function (n, i) {
        var y = m + i * (rh + gap), iw = cw - 14, ih = rh - 10, best = null; g.box[i] = E(S, 'rect', { x: m, y: y, width: cw, height: rh, rx: 14, fill: '#fff', stroke: '#7d8aa5', 'stroke-width': 3 });
        [5, 10].forEach(function (c) { var ro = Math.ceil(n / c), sp = c === 5 && n > 10 ? 0.35 : 0, z = Math.min(iw / Math.min(c, Math.max(n, 3)), ih / (ro + sp)); if (!best || z > best.z) best = { c: c, z: z, ro: ro, sp: sp }; });   // 5こずつ。10をこえる所に、すき間を入れる
        var z = Math.min(best.z, 110), c = best.c, x0 = m + cw / 2 - z * Math.min(c, n) / 2, y0 = y + rh / 2 - z * (best.ro + best.sp) / 2, L = [];
        for (var j = 0; j < n; j++) { var v = E(S, 'g', {}), px = x0 + z * (j % c + 0.5), py = y0 + z * (Math.floor(j / c) + 0.5 + (j >= 10 ? best.sp : 0)); v.bg = E(v, 'circle', { cx: px, cy: py, r: z * 0.5, fill: '#ffe14d', visibility: 'hidden' }); emo(v, g.x.th[i], px, py, z * 0.78); v.p = [px, py, z]; L.push(v); } g.it.push(L);
        g.A.push([m + cw + 2, y + rh / 2]); E(S, 'circle', { cx: m + cw + 2, cy: y + rh / 2, r: 10, fill: '#27407a' });
      });
      g.x.b.forEach(function (n, i) { var rh = rb, y = m + i * (rh + gap), cy = y + rh / 2; E(S, 'rect', { x: nx, y: y, width: nw, height: rh, rx: 14, fill: '#fff3cf', stroke: '#c98a1b', 'stroke-width': 3 }); var z = Math.min(rh * (g.x.dots ? 0.6 : 0.8), (nw - 24) / (n > 9 ? 1.3 : 0.75)); emo(S, n, nx + nw / 2 + 4, g.x.dots ? cy - rh * 0.12 : cy, z, { 'font-weight': 900, fill: '#14285e' }); if (g.x.dots) for (var j = 0; j < n; j++) E(S, 'circle', { cx: nx + nw / 2 + (j - (n - 1) / 2) * nw * 0.24, cy: cy + rh * 0.32, r: nw * 0.08, fill: '#d8431f' }); g.B.push([nx - 2, cy]); E(S, 'circle', { cx: nx - 2, cy: cy, r: 10, fill: '#27407a' }); });
      g.rh = [rh, rb]; g.gap = gap; g.m = m; g.cr = m + cw; g.nl = nx; g.W = W; Object.keys(g.ok).forEach(function (i) { g.tie(+i, g.ok[i]); }); S.appendChild(g.ink); S.appendChild(g.live);
    },
    tie: function (i, j) { var a = this.A[i], b = this.B[j]; return E(this.ink, 'line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }); },
    row: function (p, s) { return Math.max(0, Math.min((s ? this.x.b : this.x.a).length - 1, Math.floor((p[1] - this.m + this.gap / 2) / (this.rh[s ? 1 : 0] + this.gap)))); },
    side: function (p) { return p[0] < this.cr + 26 ? 0 : p[0] > this.nl - 26 ? 1 : -1; },
    // となりの札との さかい目（札の高さの15%まで）で はなした時は、そのとなりが合っていれば、そちらと見る（指のふるえを、まちがいにしない）
    edge: function (p, s, t, f) { var g = this, h = g.rh[s], y = p[1] - g.m - t * (h + g.gap), n = y < h * 0.15 ? t - 1 : y > h * 0.85 ? t + 1 : t, l = s ? g.x.b : g.x.a; return n !== t && n >= 0 && n < l.length && !g.used(s, n) && l[n] === (s ? g.x.a : g.x.b)[f[1]] ? n : t; },
    used: function (s, i) { var o = this.ok; return s ? Object.keys(o).some(function (k) { return o[k] === i; }) : o[i] != null; },
    down: function (p) { var s = this.side(p), i = this.row(p, s); if (s < 0 || this.used(s, i)) return false; this.from = [s, i]; this.tori = {}; this.sound('tap'); this.move(p); return true; },
    // 札のまん中（数字・絵の中心）を通ったか。線のはしの点や、札のふちを かすっただけでは数えない
    naka: function (p) { var g = this, f = g.from, s = 1 - f[0], t, h, w, c, x0; if (g.side(p) !== s) return; t = g.row(p, s); h = g.rh[s]; w = s ? g.W - g.m - (g.nl) : g.cr - g.m; x0 = s ? g.nl : g.m; c = [x0 + w / 2, g.m + t * (h + g.gap) + h / 2]; if (Math.abs(p[0] - c[0]) < w * 0.3 && Math.abs(p[1] - c[1]) < h * 0.3) g.tori[t] = 1; },
    sagasu: function () { this.oops(); },
    move: function (p) { this.naka(p); var a = (this.from[0] ? this.B : this.A)[this.from[1]], L = this.live; L.setAttribute('x1', a[0]); L.setAttribute('y1', a[1]); L.setAttribute('x2', p[0]); L.setAttribute('y2', p[1]); L.setAttribute('visibility', 'visible'); },
    up: async function (p) {
      var g = this, f = g.from, s = g.side(p), t = g.row(p, s); g.live.setAttribute('visibility', 'hidden'); g.from = null; if (g.cut || s < 0 || s === f[0]) return; t = g.edge(p, s, t, f); if (g.used(s, t)) return; var i = f[0] ? t : f[1], j = f[0] ? f[1] : t;
      if (g.x.a[i] === g.x.b[j] && Object.keys(g.tori).filter(function (k) { return +k !== t; }).length > 1) g.sagasu();   // はなす前に、ちがう札のまん中を2つ以上 通った（上から なぞって さがした）：つながるが、「1回で」には数えない
      if (g.x.a[i] === g.x.b[j]) { g.ok[i] = j; g.tie(i, j); g.sound('put'); if (Object.keys(g.ok).length === g.x.b.length) return g.finish(g.miss <= (g.x.b.length > 3 ? 1 : 0), NUM[g.x.a[i]] + '。ぜんぶ つながった！'); return g.tell(NUM[g.x.a[i]]); }
      g.miss++; g.oops(); var l = g.tie(i, j); l.setAttribute('stroke', '#9aa3b5'); l.setAttribute('class', 'ybf'); setTimeout(function () { l.remove(); }, 900); await g.count(i);
    },
    count: async function (i) {                  // いっしょに1つずつ数える。さわると、とばせる
      var g = this, n = g.x.a[i]; g.busy = true; g.skip = false; g.tell('いっしょに かぞえよう', true); var gone = await g.wait(1500) < 0;
      for (var c = 0; c < n && !gone && !g.skip; c++) { var v = g.it[i][c], q = v.p; v.bg.setAttribute('visibility', 'visible'); var b = E(v, 'text', { x: q[0] + q[2] * 0.3, y: q[1] + q[2] * 0.45, 'text-anchor': 'middle', 'font-size': Math.max(13, q[2] * 0.42), 'font-weight': 900, fill: '#d8431f', stroke: '#fff', 'stroke-width': 4, 'paint-order': 'stroke' }, c + 1); b.setAttribute('class', 'ybn'); g.tell(NUM[c + 1], true); gone = await g.wait(700) < 0; }
      if (gone) return; if (!g.skip) { g.tell(NUM[n] + ' だね', true); if (await g.wait(1200) < 0) return; } g.it[i].forEach(function (v) { v.bg.setAttribute('visibility', 'hidden'); var b = v.querySelector('.ybn'); if (b) b.remove(); }); g.busy = false; g.tell(g.q);
    },
    hint: function () { this.hand(); },
    // 答えまで見せるのは、いちばんやさしい段だけ。ほかは「横へ線を引く」動きだけを見せる
    route: function () { var g = this, x = g.x, i = x.a.findIndex(function (_, k) { return g.ok[k] == null; }); return i < 0 ? [] : [g.A[i], x.dots ? g.B[x.b.indexOf(x.a[i])] : [g.A[i][0] + (g.B[0][0] - g.A[i][0]) * 0.8, g.A[i][1]]]; }
  };

  // ---- なぞり ---- 道にそって進んだ所まで色が付く。外れても、はなしても、続きから
  var DIGIT = {   // 学校で習う書き順。100×140 の枠
    0: ['M50 10C20 10 14 45 14 70C14 95 20 130 50 130C80 130 86 95 86 70C86 45 80 10 50 10'], 1: ['M50 10V130'], 2: ['M18 40C20 20 34 10 50 10C70 10 82 22 82 42C82 70 40 95 16 130H86'],
    3: ['M20 30C24 16 36 10 50 10C68 10 78 22 78 38C78 56 64 66 46 66C68 66 84 78 84 98C84 118 68 130 48 130C30 130 18 120 14 106'], 4: ['M58 10L14 92H90', 'M66 58V130'],
    5: ['M26 12L22 62C30 55 40 50 52 50C74 50 86 66 86 88C86 114 70 130 48 130C30 130 18 122 14 108', 'M26 12H80'], 6: ['M70 10C40 30 16 60 16 92C16 116 30 130 50 130C70 130 84 116 84 96C84 76 70 64 52 64C34 64 20 76 16 92'],
    7: ['M18 12V42', 'M18 12H84C66 50 52 90 48 130'], 8: ['M76 26C70 14 60 10 50 10C32 10 22 22 22 36C22 54 40 62 52 68C70 77 84 84 84 102C84 120 70 130 50 130C30 130 16 120 16 102C16 84 32 76 48 68C64 60 78 52 78 36C78 32 77 29 76 26'],
    9: ['M82 40C80 20 68 10 50 10C30 10 18 24 18 42C18 62 32 74 48 74C68 74 82 60 82 40C82 78 74 108 60 130']
  };
  function sample(d, dx) { var p = document.createElementNS(NS, 'path'), l = []; p.setAttribute('d', d); var L = p.getTotalLength(), n = Math.ceil(L / 2); for (var i = 0; i <= n; i++) { var q = p.getPointAtLength(L * i / n); l.push([q.x + dx, q.y]); } return l; }
  function digits(n) { var L = [], w = 0; String(n).split('').forEach(function (c) { var x = w; if (c === '1') x -= 22; DIGIT[c].forEach(function (d) { L.push(sample(d, x)); }); w = x + (c === '1' ? 78 : 100) + 14; }); return { s: L, w: w - 14, h: 140 }; }
  function Trace(s, o) { this.s = s; this.o = o || {}; this.k = 0; this.i = 0; this.on = false; }
  Trace.prototype = {
    say: 'すうじを、ゆびで なぞろう', q: 'ゆびで なぞろう',
    draw: function (S, W, H) {
      var g = this, w = g.o.w || 109, h = g.o.h || 109, z = Math.min((W - 40) / w, (H - 30) / h), G = E(S, 'g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', transform: 'translate(' + (W - w * z) / 2 + ' ' + (H - h * z) / 2 + ') scale(' + z + ')' }); g.z = z; g.ox = (W - w * z) / 2; g.oy = (H - h * z) / 2; g.G = G;
      g.s.forEach(function (l) { E(G, 'polyline', { points: pts(l), stroke: '#dfe5f2', 'stroke-width': 20 }); }); g.s.forEach(function (l) { E(G, 'polyline', { points: pts(l), stroke: '#8fa0c4', 'stroke-width': 2.5, 'stroke-dasharray': '1 6' }); }); g.ink = g.s.map(function () { return E(G, 'polyline', { stroke: '#e8543f', 'stroke-width': 13 }); }); g.st = E(G, 'circle', { r: 9, fill: '#2f9e57', stroke: '#fff', 'stroke-width': 2.5, class: 'ybs' }); g.put();
    },
    put: function () { var g = this; g.ink.forEach(function (e, k) { var l = k < g.k ? g.s[k] : k === g.k && g.i ? g.s[k].slice(0, g.i + 1) : []; e.setAttribute('points', pts(l)); }); if (g.k >= g.s.length) return g.st.remove(); var p = g.s[g.k][g.i]; g.st.setAttribute('cx', p[0]); g.st.setAttribute('cy', p[1]); },
    un: function (p) { return [(p[0] - this.ox) / this.z, (p[1] - this.oy) / this.z]; },
    down: function (p) { if (this.k >= this.s.length || dist(this.un(p), this.s[this.k][this.i]) > (this.o.r || 17) * 1.7) return false; this.on = true; this.move(p); return true; },
    move: function (p) {
      var g = this, r = g.o.r || 17, u = g.un(p), l = g.s[g.k]; if (!g.on) return; for (var j = Math.min(l.length - 1, g.i + 12); j > g.i; j--) if (dist(u, l[j]) < r) { g.i = j; break; }
      if (g.i >= l.length - 3) { g.k++; g.i = 0; g.on = false; g.sound('put'); g.put(); if (g.k >= g.s.length) g.finish(true, g.o.end || 'じょうずに かけた！'); return; } g.put();   // 1画おわったら、いったん指をはなして次の画へ
    },
    up: function () { this.on = false; },
    hint: function () { this.hand(); },
    route: function () { var g = this; return g.k < g.s.length ? g.s[g.k].slice(g.i).filter(function (_, i) { return i % 4 === 0; }).map(function (p) { return [p[0] * g.z + g.ox, p[1] * g.z + g.oy]; }) : []; }
  };

  var TINT = { maru: '#fff1bf', heart: '#ffe0e6', ouchi: '#ffe8cf', kinoko: '#ffe3d6', sakana: '#d9f0fb', neko: '#fdeccd', kumo: '#e4effb', fune: '#dfeefb', kame: '#dff3d4', kaban: '#f0e4d3' };
  // ---- 迷路 ---- 仲間を指で連れていく。かべに当たっても、止まるだけ
  function Meiro(x, img) { this.x = x; this.idle = x.len > 12 ? 25000 : 12000; this.slow = 40000 + x.len * 800; this.t = [x.s]; this.img = img; this.low = x.len; this.when = Date.now(); this.hn = 0; }
  Meiro.prototype = {
    say: 'ごはんの ところまで、ゆびで つれていってね', q: 'ごはんまで つれていこう',
    draw: function (S, W, H) {
      var g = this, x = g.x, z = g.z = Math.min((W - 16) / x.w, (H - 16) / x.h), ox = g.ox = (W - z * x.w) / 2, oy = g.oy = (H - z * x.h) / 2, i, d = '', D = ''; g.P = function (i) { return [ox + z * (i % x.w + 0.5), oy + z * (Math.floor(i / x.w) + 0.5)]; };
      for (i = 0; i < x.w * x.h; i++) if (x.on[i]) {
        var X = i % x.w, a = ox + z * X, b = oy + z * Math.floor(i / x.w); E(S, 'rect', { x: a - 0.5, y: b - 0.5, width: z + 1, height: z + 1, fill: x.sh ? TINT[x.sh] : '#eaf6d8' });
        if (X === x.w - 1 || !x.on[i + 1]) D += 'M' + (a + z) + ' ' + b + 'v' + z; else if (!x.open[key(i, i + 1)]) d += 'M' + (a + z) + ' ' + b + 'v' + z; if (i + x.w >= x.w * x.h || !x.on[i + x.w]) D += 'M' + a + ' ' + (b + z) + 'h' + z; else if (!x.open[key(i, i + x.w)]) d += 'M' + a + ' ' + (b + z) + 'h' + z; if (X === 0 || !x.on[i - 1]) D += 'M' + a + ' ' + b + 'v' + z; if (i < x.w || !x.on[i - x.w]) D += 'M' + a + ' ' + b + 'h' + z;
      }
      g.foot = E(S, 'g', {}); g.tr = E(S, 'polyline', { fill: 'none', stroke: '#ffb52e', 'stroke-width': z * 0.34, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); E(S, 'path', { d: d, fill: 'none', stroke: '#2f7a4a', 'stroke-width': Math.max(4, Math.min(12, z * 0.1)), 'stroke-linecap': 'round' }); E(S, 'path', { d: D, fill: 'none', stroke: '#1c5733', 'stroke-width': Math.max(6, Math.min(14, z * 0.14)), 'stroke-linecap': 'round' });
      var q = g.P(x.g); g.ring = E(S, 'circle', { cx: q[0], cy: q[1], r: z * 0.46, fill: '#fff', stroke: '#e8543f', 'stroke-width': Math.max(2, z * 0.06) }); g.eat = emo(S, x.food, q[0], q[1], z * 0.68, { class: 'ybs' }); g.halo = E(S, 'circle', { r: z * 0.44, fill: '#fff', stroke: '#ffb52e', 'stroke-width': Math.max(2, z * 0.05) }); g.me = E(S, 'image', { href: g.img, width: z, height: z }); g.put();
    },
    put: function () { var g = this, l = g.t.map(g.P), p = l[l.length - 1]; g.tr.setAttribute('points', pts(l)); g.me.setAttribute('x', p[0] - g.z * 0.5); g.me.setAttribute('y', p[1] - g.z * 0.54); g.halo.setAttribute('cx', p[0]); g.halo.setAttribute('cy', p[1]); },
    cell: function (p) { var a = Math.floor((p[0] - this.ox) / this.z), b = Math.floor((p[1] - this.oy) / this.z); return a < 0 || b < 0 || a >= this.x.w || b >= this.x.h || !this.x.on[b * this.x.w + a] ? -1 : b * this.x.w + a; },
    down: function (p) { var g = this, c = g.cell(p), i = g.t.indexOf(c), q = g.P(g.t[g.t.length - 1]), by = dist(p, q) < Math.max(g.z * 1.3, 46); if (i < 0 && !by) return false; if (!by && i >= 0 && i < g.t.length - 1) { g.t = g.t.slice(0, i + 1); g.put(); } g.go = true; g.move(p); return true; },   // 通った所をさわると、そこまでもどる。仲間のすぐ近くなら、もどさずに続き（指が少しずれただけで、長い道が消えないように）
    move: function (p) {
      var g = this, x = g.x, c = g.cell(p), n = g.t[g.t.length - 1], go = function (n) { return x.near(n).filter(function (q) { return x.open[key(n, q)]; }); }; if (c === n || !g.go) return;
      // 道にそって4ます先までで、指にいちばん近いますへ進む。指が道から少し外れても、角をななめに切っても、ついてくる。行けるのは道のつながった所だけで、指が1ます以上はなれた所へは動かない
      var v = null, m = g.z, d = dist(g.P(n), p) - g.z * 0.05, q = [[n]]; for (var i = 0; i < q.length; i++) { var l = q[i], e = l[l.length - 1], k = dist(g.P(e), p); if (i && k < d && k < m) { m = k; v = l.slice(1); } if (l.length < 5) go(e).forEach(function (w) { if (l.indexOf(w) < 0) q.push(l.concat(w)); }); } if (!v) return;
      v.forEach(function (q) { var k = g.t.indexOf(q); if (k >= 0) g.t = g.t.slice(0, k + 1); else g.t.push(q); }); n = g.t[g.t.length - 1]; if (x.D[n] < g.low) { g.low = x.D[n]; g.when = Date.now(); g.foot.innerHTML = ''; } g.put(); if (n === x.g) { g.go = false; g.eat.remove(); g.ring.remove(); g.finish(!g.hn, 'とうちゃく！ いただきます！'); }
    },
    up: function () { this.go = false; },
    tick: function () { if (Date.now() - this.when > this.slow) { this.when = Date.now(); this.hn++; this.help(); this.tell('あしあとの ほうへ いってみよう'); this.hint(); } },   // 40秒（長い迷路は1分あまり）、先へ進めていなければ、足あとを出す
    hint: function () { var g = this, l = g.way().slice(0, g.x.len > 12 ? 9 : 5); g.foot.innerHTML = ''; l.slice(1).forEach(function (i) { var p = g.P(i); emo(g.foot, '👣', p[0], p[1], g.z * 0.42); }); g.hand(); },
    way: function () { var g = this, x = g.x, c = g.t[g.t.length - 1], l = [c]; while (c !== x.g) { c = x.near(c).filter(function (q) { return x.open[key(l[l.length - 1], q)] && x.D[q] < x.D[l[l.length - 1]]; })[0]; l.push(c); } return l; },
    route: function () { return this.way().slice(0, this.x.len > 12 ? 3 : 5).map(this.P); }
  };

  // 終わったあとの、家でできる遊び（画面の外へつなげる）
  var HOME = { ten: ['つみきで、おなじ かたちを つくってみよう', 'おうちの なかの、しかくい ものを さがそう', 'かみに かたちを かいて、まねっこ しよう'], musubi: ['おさらを、かぞえながら ならべてみよう', 'かいだんを、かぞえながら のぼってみよう', 'くつしたは ぜんぶで いくつかな？'], meiro: ['かみに めいろを かいて、みせあいっこ しよう', 'おうちの なかを、あんないして みよう', 'おさんぽの みちを おもいだしてみよう'] };

  // 紙をモンスターにあげる（taberu.js）。押すまで始まらない
  async function eat(o, wait, tell, quit) {
    o.box.innerHTML = '<div class="cht"><span class="chn"></span><button id="bk" class="bkb"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4 3 12l8 8v-5h10V9H11z"/></svg>もどる</button></div><div class="chq">その かみ、たべたい！</div><div class="yt"></div><button class="go yg" id="ag"><i class="tbi">' + root.Taberu.SHEET + '</i>あげる</button>'; o.box.querySelector('#bk').addEventListener('click', quit);
    var t = root.Taberu.put(o.box.querySelector('.yt'), o.eat), b = o.box.querySelector('#ag'); tell('おなかが すいた！ その かみ、たべたい！ したの ボタンを おしてね');
    if (await wait(new Promise(function (ok) { b.addEventListener('click', ok); })) < 0) return -1; b.disabled = true; tell('いただきます！'); t.chew(true); for (var i = 1; i <= 3; i++) { if (await wait(520) < 0) return -1; t.eat(i / 3); o.sound('put'); } if (await wait(350) < 0) return -1;
    t.chew(false); t.face(o.pet); tell('ごちそうさま！ さあ、あそぼう！'); o.sound('get'); var r = await wait(1900); t.off(); return r;
  }
  // 声・待つ・やめる をまとめた物。play と one で使う
  function stage(o) {
    var box = o.box, stop, quit = new Promise(function (ok) { stop = function () { root.Yomi.stop(); ok(-1); }; }), vt = 0, c = {
      wait: function (x) { return Promise.race([quit, typeof x === 'number' ? new Promise(function (ok) { setTimeout(ok, x); }) : x]).then(function (v) { return v === -1 || !box.isConnected ? -1 : 1; }); },
      out: function () { o.sound('tap'); stop(); }, stop: stop,
      voice: function (t) { clearTimeout(vt); if (o.speak) vt = setTimeout(function () { if (box.isConnected) root.Yomi.say(t); }, 90); },   // 指をはなした時の click が声を止めるので、少し後に話す
      tell: function (t) { var q = box.querySelector('.chq'); if (q && t.length < 22) q.textContent = t; c.voice(t); }
    };
    quit.then(function () { clearTimeout(vt); }); return c;
  }
  // 始まりの案内（annai.js）。その遊びを初めて見る時（と14日あいた時）だけ、やること・うごかしかたを声と指の手本で見せる。見せたら 1、出さなければ 0、やめたら -1
  async function guide(kind, n, c) {
    var A = root.Annai, b = annai(kind, n); if (!b || !A || !A.first(b.id)) return 0;
    var r = await c.wait(A.start({ id: b.id, t: b.t, te: b.te, goal: b.goal, how: b.how, back: c.out })); if (r > 0) return 1; A.stop(); [].forEach.call(document.querySelectorAll('.an-own'), function (e) { e.remove(); }); return -1;
  }
  // 1問だけ遊ぶ（戦いの問題の窓など。幅320・高さ300くらいから）。手助けなしでできたら true、手助けありなら false、やめたら（箱が消えたら）null。
  // kind は ten・musubi・meiro と、数字なぞりだけの suji。せまい箱では、指で押せる大きさになるよう段を下げる。やめる時は、返りの .stop() か、箱を消す
  function one(o) {
    var c = stage(o), p = one1(o, c); p.stop = c.stop; return p;
  }
  async function one1(o, c) {
    var gd = await guide(o.kind, 1, c); if (gd < 0 || !o.box.isConnected) return null;
    var b = o.box.getBoundingClientRect(), H = b.height - 50, lv = Math.max(0, Math.min((LV[o.kind] || LV.musubi) - 1, o.lv || 0)), g, x;
    if (o.kind === 'musubi' && H < 380) lv = Math.min(lv, H < 300 ? 2 : 3); if (o.kind === 'ten' && H < 260) lv = Math.min(lv, 4);
    if (o.kind === 'suji') { var a = RANGE[lv], n = int(a[1], a[2], Math.random), D = digits(n); g = new Trace(D.s, { w: D.w, h: D.h, end: NUM[n] + '。じょうずに かけた！' }); }
    else { x = o.was1 || make(o.kind, lv, Math.random, o.was, { W: Math.min(980, b.width) - 16, H: H - 16 }); g = o.kind === 'ten' ? new Ten(x) : o.kind === 'meiro' ? new Meiro(x, o.me) : new Musubi(x); }
    if (ipOn(o, g) && o.tame && !o.was1 && (await misete(o, c, '') < 0 || !o.box.isConnected)) return null;
    var p = scene(o, c, g, '<div class="yh" style="--yz:' + Math.round(Math.max(14, Math.min(26, b.width * 0.044))) + 'px"><div class="chq">' + g.q + '</div>' + (o.speak ? '<button id="vo" class="novb" aria-label="もう一度聞く">🔊</button>' : '') + '</div>', !!o.demo || lv === 0, gd, x, !!o.was1); if (o.each && x) p.then(function (v) { if (v !== null) o.each(x, v, ipOf(g)); }); return p;
  }
  var BACK = '<div class="cht"><button id="bk" class="bkb"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4 3 12l8 8v-5h10V9H11z"/></svg>もどる</button>';
  async function play(o) {
    var box = o.box, good = 0, was = '', R = [], c = stage(o), wait = c.wait, voice = c.voice;
    var n0 = (root.Yoru && root.Yoru.turn() || root.Rimocon && root.Rimocon.turn()); if (n0 && await wait(n0) < 0) return null;   // 夜の終わりの時刻を過ぎていたら、紙も案内も出さない
    if (o.eat && root.Taberu && await eat(o, wait, voice, c.out) < 0) return null; if (root.Annai) box.innerHTML = ''; var gd = await guide(o.kind, N, c); if (gd < 0) return null;
    for (var i = 0; i < N; i++) {
      var nt = (root.Yoru && root.Yoru.turn() || root.Rimocon && root.Rimocon.turn()); if (nt && await wait(nt) < 0) return null;   // 夜の終わりの時刻を過ぎていたら、次の問題は出さない
      var B0 = box.getBoundingClientRect(), w1 = !i && o.was1, x = w1 || api.make(o.kind, o.lv, Math.random, was, { W: Math.min(980, B0.width - 28) - 16, H: B0.height - 150 }), fine = true, L = o.kind === 'ten' ? [new Ten(x)] : o.kind === 'meiro' ? [new Meiro(x, o.me)] : [new Musubi(x), 0]; was = x.key;
      for (var k = 0; k < L.length; k++) {
        if (!L[k]) { var D = digits(x.t); L[k] = new Trace(D.s, { w: D.w, h: D.h, end: NUM[x.t] + '。じょうずに かけた！' }); }
        if (!i && !k && ipOn(o, L[k]) && o.tame && !w1 && await misete(o, c, BACK + '<span class="chn"></span></div>') < 0) return null;
        var r = await scene(o, c, L[k], BACK + '<span class="chp" aria-label="' + N + '問のうち' + (i + 1) + '問目">' + [0, 1, 2].map(function (n) { return '<i class="' + (n < i ? 'dn' : n === i ? 'on' : '') + '"></i>'; }).join('') + '</span>' + (o.speak ? '<button id="vo" aria-label="もう一度聞く">🔊</button>' : '<span class="chn"></span>') + '</div><div class="chq">' + L[k].q + '</div>', !i, gd && !i && !k, x, !k && !!w1); if (r === null) return null; fine = fine && r;
      }
      var ip = ipOf(L[0]); R.push(ip ? ip.ip : 0); if (o.each) o.each(x, fine, ip); if (fine) good++;
    }
    var h = HOME[o.kind][Math.floor(Math.random() * 3)]; o.sound('win');
    box.innerHTML = '<div class="che"><div class="chq">おしまい！ よく できました</div>' + (ipOn(o, L[0]) ? '<div class="ycr">' + R.map(function (v) { return '<span>' + HOSI + (v ? coins(o.coin) : '') + '</span>'; }).join('') + '</div>' : '') + '<img src="' + o.pet + '" alt=""><div class="chh"><span>おうちの ひとと</span>' + h + '</div><button class="go" id="ok">つぎへ</button></div>'; voice('おしまい！よくできました。' + h);
    await new Promise(function (ok) { box.querySelector('#ok').addEventListener('click', function () { o.sound('tap'); ok(); }); }); return { ok: good };

  }
  // ---- 1回でできたごほうび ---- 絵は、ゲームのコインと星（立体）。字と音が無くても分かるように、札の動きだけで見せる
  var HOSI_SRC = 'img/shizu/hosi.webp', HOSI = '<img class="yhs" src="' + HOSI_SRC + '" alt="">', COIN_SRC = '../game/items/coin.webp', HANERU = [{ transform: 'none' }, { transform: 'translateY(-10px) scale(1.18)' }, { transform: 'none' }];
  function coins(n) { var s = ''; for (var i = 0; i < n; i++) s += '<img class="ycn" src="' + COIN_SRC + '" alt="">'; return s; }
  function ipOn(o, g) { return !!o.coin && (g instanceof Ten || g instanceof Musubi); }
  function ipOf(g) { return g && g.ip ? { ip: g.ip.lost ? 0 : 1, ms: g.miss } : undefined; }
  // やる前の動く見本。上（左）＝1回でつなぐ→コインと星。下（右）＝まちがえる→コインは行ってしまい、つなぎ直して星。終わっても2つとも残るので、止まった絵だけでも くらべられる。「あそぶ」で始まる（いつでも押せる）。やめたら -1
  async function misete(o, c, head) {
    var box = o.box, ten = o.kind === 'ten', go = false, ok = null; box.innerHTML = head + '<div class="ymi' + (o.still ? ' still' : '') + '"><svg viewBox="0 0 320 190"></svg><svg viewBox="0 0 320 190"></svg></div><button class="go yg ymg">▶ あそぶ</button>'; if (box.querySelector('#bk')) box.querySelector('#bk').addEventListener('click', c.out);
    var D = ten ? [[45, 42], [165, 42], [45, 148], [165, 148]] : [[92, 52], [92, 138], [150, 52], [150, 138]], GOOD = ten ? [[0, 2], [2, 3]] : [[0, 3], [1, 2]], BAD = ten ? [0, 1] : [0, 2], V = [].map.call(box.querySelectorAll('.ymi svg'), function (S) { return { S: S }; });
    function put(v) {
      var S = v.S; S.innerHTML = ''; E(S, 'rect', { x: 3, y: 3, width: 314, height: 184, rx: 18, fill: '#fff8e6', stroke: '#c98a1b', 'stroke-width': 4 });
      if (ten) GOOD.forEach(function (l) { var a = D[l[0]], b = D[l[1]]; E(S, 'line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: '#d9a860', 'stroke-width': 16, 'stroke-linecap': 'round', opacity: 0.55 }); });
      else { emo(S, '🍎', 30, 52, 32); emo(S, '🍎', 66, 52, 32); emo(S, '🍎', 48, 138, 32); [1, 2].forEach(function (n, i) { E(S, 'rect', { x: 156, y: 22 + i * 86, width: 48, height: 60, rx: 10, fill: '#fff3cf', stroke: '#c98a1b', 'stroke-width': 3 }); emo(S, n, 180, 52 + i * 86, 42, { 'font-weight': 900, fill: '#14285e' }); }); }
      v.ink = E(S, 'g', { 'stroke-width': 9, 'stroke-linecap': 'round' }); D.forEach(function (p) { E(S, 'circle', { cx: p[0], cy: p[1], r: 9, fill: '#27407a' }); });
      v.coin = E(S, 'g', { class: 'ymc' }); for (var i = 0; i < o.coin; i++) E(v.coin, 'image', { href: COIN_SRC, x: 218 + i * 22, y: 24, width: 50, height: 50 }); v.hosi = E(S, 'image', { href: HOSI_SRC, x: 224, y: 92, width: 72, height: 72, class: 'ymh' });
    }
    // 1本引く。wrong＝灰色の点線で残す
    async function hiku(v, l, wrong) {
      var a = D[l[0]], b = D[l[1]], L = E(v.ink, 'line', { x1: a[0], y1: a[1], x2: a[0], y2: a[1], stroke: wrong ? '#9aa3b5' : '#e8543f' }), h = o.still ? null : emo(v.S, '👆', a[0], a[1] + 24, 46, { class: 'ybp' });
      for (var k = o.still ? 20 : 1; k <= 20; k++) { var x = a[0] + (b[0] - a[0]) * k / 20, y = a[1] + (b[1] - a[1]) * k / 20; L.setAttribute('x2', x); L.setAttribute('y2', y); if (h) { h.setAttribute('x', x); h.setAttribute('y', y + 24); if (await mate(38) < 0) return -1; } }
      if (h) h.remove(); if (wrong) L.setAttribute('stroke-dasharray', '3 15'); return 1;
    }
    async function mate(ms) { return await c.wait(ms) < 0 || go ? -1 : 1; }
    async function mawasu() {
      for (;;) {
        V.forEach(put); for (var i = 0; i < 2; i++) { var v = V[i]; if (!o.still && await mate(600) < 0) return; if (i) { if (await hiku(v, BAD, true) < 0) return; v.coin.classList.add('no'); if (!o.still && await mate(900) < 0) return; } for (var l of GOOD) if (await hiku(v, l) < 0) return; if (!i) v.coin.classList.add('pyon'); v.hosi.classList.add('pyon'); if (!o.still && await mate(900) < 0) return; }
        if (o.still || await mate(5000) < 0) return;
      }
    }
    c.voice('いっかいで つなげたら、コインも もらえるよ。まちがえても、ほしは もらえるよ。'); var end = new Promise(function (r) { ok = r; }); box.querySelector('.ymg').addEventListener('click', function () { go = true; o.sound('tap'); ok(1); }); mawasu(); var r = await c.wait(end); go = true; return r;
  }
  // 1つの場面。x＝問題、lost＝まちがえた後の続き（コインなし）。head＝上に置く物、demo＝はじめに指の手本を見せる。終わったら、手助けなしでできたか（true／false）。やめたら null。mute＝案内を聞いたばかりなので、始めの声を出さない
  async function scene(o, c, g, head, demo, mute, x, lost) {
    var box = o.box, wait = c.wait, voice = c.voice, tell = c.tell; box.innerHTML = head + '<div class="yb"><svg></svg></div>';
    var S = box.querySelector('.yb svg'), W = 0, H = 0, id = null, pen = false, last = null, touched = Date.now(), helped = false, fin, over = new Promise(function (ok) { fin = ok; }), ended = false, hands = 0;
    var n = ipOn(o, g) ? o.coin : 0, tr = null; if (n) { g.ip = { lost: !!lost }; tr = document.createElement('div'); tr.className = 'ypr' + (lost ? ' no' : ''); tr.setAttribute('aria-hidden', 'true'); tr.innerHTML = '<span class="ypc">' + coins(n) + '</span><span class="yps">' + HOSI + '</span>'; var hd = box.querySelector('.chp') || box.querySelector('.yh').lastChild; hd.parentNode.insertBefore(tr, hd.nextSibling); }
    // はじめてのまちがい：コインは つぎの問題へ はねて行き（影だけ残る）、星は「これは もらえるよ」と はねる。もう減らない。はじめてなら true
    g.oops = function () { if (!g.ip || g.ip.lost || ended) return false; g.ip.lost = true; if (o.lost && x) o.lost(x); [].forEach.call(tr.querySelectorAll('.ypc img'), function (e, i) { ugoku(e, [{ transform: 'none', filter: 'none', opacity: 1 }, { transform: 'translate(10px,-26px) rotate(40deg)', filter: 'none', opacity: 1, offset: 0.35 }, { transform: 'translate(130px,6px) rotate(300deg)', filter: 'none', opacity: 0 }], 800, i * 90); }); tr.classList.add('no'); ugoku(tr.querySelector('.yps img'), HANERU, 600, 700); return true; };
    function ugoku(e, k, ms, wait) { if (!o.still && e && e.animate) e.animate(k, { duration: ms, delay: wait || 0, easing: 'ease-in-out', fill: 'backwards' }); }
    if (box.querySelector('#bk')) box.querySelector('#bk').addEventListener('click', c.out); if (o.speak) box.querySelector('#vo').addEventListener('click', function () { if (!g.busy) voice(g.say); });
    g.sound = function (k) { o.sound(k); if (k === 'put' && g.ip) ugoku(tr.querySelector(g.ip.lost ? '.yps' : '.ypc'), HANERU, 420); }; g.wait = wait; g.tell = function (t) { if (!ended) tell(t); }; g.help = function () { helped = true; g.oops(); }; g.finish = function (ok, t) { if (ended) return; ended = true; drop(); fin({ ok: ok && !helped, t: t }); };
    g.hand = function () {                     // 手本の指。道をなぞって見せる
      drop(); var R = g.route(); if (R.length < 2) return; var h = emo(S, '👆', 0, 0, 54, { class: 'ybp' }), len = [0]; for (var j = 1; j < R.length; j++) len.push(len[j - 1] + dist(R[j], R[j - 1])); var me = ++hands, t0 = Date.now(), ms = Math.max(1100, len[len.length - 1] * 5);
      (function f() { if (me !== hands || !h.isConnected) return; var v = (Date.now() - t0) / ms; if (v > 2.4) return drop(); v = o.still ? 1 : Math.min(1, v % 1.2); var d = v * len[len.length - 1], j = 1; while (j < R.length - 1 && len[j] < d) j++; var u = (d - len[j - 1]) / ((len[j] - len[j - 1]) || 1); h.setAttribute('x', R[j - 1][0] + (R[j][0] - R[j - 1][0]) * u); h.setAttribute('y', R[j - 1][1] + (R[j][1] - R[j - 1][1]) * u + 26); requestAnimationFrame(f); })();
    };
    function drop() { hands++; [].forEach.call(S.querySelectorAll('.ybp'), function (e) { e.remove(); }); }
    function size() { var b = S.parentNode.getBoundingClientRect(); if (!b.width || ended || Math.abs(b.width - W) < 2 && Math.abs(b.height - H) < 2) return; W = b.width; H = b.height; S.setAttribute('viewBox', '0 0 ' + W + ' ' + H); id = null; g.from = null; g.go = g.on = false; if (g.at != null) g.at = null; g.st = null; if (g.busy) g.skip = true; S.innerHTML = ''; g.draw(S, W, H); }
    size(); var ro = new ResizeObserver(size); ro.observe(S.parentNode);
    function at(e) { var b = S.getBoundingClientRect(); return [(e.clientX - b.left) * W / (b.width || W), (e.clientY - b.top) * H / (b.height || H)]; }   // 画面ごと縮められた時（kakudai.js）も、指の所に合わせる
    S.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });   // 押したまま動かしても、ページを動かさない・拡大しない
    S.addEventListener('pointerdown', function (e) {
      e.preventDefault(); touched = Date.now(); drop(); if (ended) return; if (g.busy) { g.skip = true; return; } if (e.pointerType === 'pen') pen = true; else if (pen && e.pointerType === 'touch') return; if (id !== null) return;
      var p = at(e); if (g.down(p)) { id = e.pointerId; last = p; try { S.setPointerCapture(id); } catch (x) {} }   // つかめる所に置いた指だけを見る（先に手のひらが触れていてもよい）
    });
    S.addEventListener('pointermove', function (e) { if (e.pointerId !== id || ended) return; touched = Date.now(); var p = at(e), n = Math.max(1, Math.ceil(dist(p, last) / 6)); for (var j = 1; j <= n && !ended && id !== null; j++) g.move([last[0] + (p[0] - last[0]) * j / n, last[1] + (p[1] - last[1]) * j / n]); last = p; });
    function up(e) { if (e.pointerId !== id) return; id = null; touched = Date.now(); g.cut = e.type !== 'pointerup'; if (!ended) g.up(g.cut ? last : at(e)); } S.addEventListener('pointerup', up); S.addEventListener('pointercancel', up);
    root.__yubi = g; if (!mute) voice(g.say); if (demo) setTimeout(function () { if (S.isConnected && !ended && Date.now() - touched > 1000) g.hand(); }, 1500);
    var tm = setInterval(function () { if (!S.isConnected) return clearInterval(tm); if (document.hidden) { touched = Date.now(); if (g.when) g.when = touched; return; } if (ended || g.busy || id !== null) return; if (Date.now() - touched > (g.idle || 12000)) { touched = Date.now(); voice(g.say); g.hand(); } else if (g.tick) g.tick(); }, 1000);
    var z = null; if (await wait(over.then(function (v) { z = v; })) < 0) { clearInterval(tm); ro.disconnect(); return null; } clearInterval(tm);
    var one = g.ip && !g.ip.lost; o.sound(one ? 'coin' : 'get'); box.querySelector('.chq').textContent = 'できた！'; voice(one ? 'いっかいで できた！ コインも もらったよ！' : z.t); S.parentNode.classList.add('ok'); if (g.ip) owari(one); var w = await wait(one ? Math.max(2800, o.after || 0) : o.after || 2000);
    // できた時。1回でできたら、コインと星が大きく飛び出して、仲間が喜ぶ。まちがえた後でも、星が1つ はねる
    function owari(one) {
      var d = document.createElement('div'), s = ''; if (one) { for (var i = 0; i < 10; i++) s += '<img class="yih" style="--a:' + (i * 36 + 18) + 'deg" src="' + HOSI_SRC + '" alt="">'; tr.classList.add('no'); if (o.won) o.won(); }
      d.className = 'yiw' + (one ? ' one' : '') + (o.still ? ' still' : ''); d.setAttribute('aria-hidden', 'true'); d.innerHTML = one ? '<div class="yic">' + s + coins(n) + '</div>' + (o.pet ? '<img class="yip" src="' + o.pet + '" alt="">' : '') : '<div class="yic">' + HOSI + '</div>'; S.parentNode.appendChild(d);
    } ro.disconnect(); return w < 0 ? null : z.ok;
  }
  api.play = play; api.one = one; api.Ten = Ten; api.Musubi = Musubi; api.Trace = Trace; api.digits = digits;
})(typeof window === 'undefined' ? globalThis : window);
