// 計算メモの「さそい」：メモの使い方が分からない子に、手本を見せて、筆算のマスを出し、鉛筆を光らせる。慣れたら自分で消える（本人依頼 2026-12-28）
// 書いた物は採点しない。書かずに答えても、減る物は無い。筆算を書くと楽になる問題だけで出す（need）
// 足場は3段で減らす：0＝紙を開いて手本を見せ、問題の数字を入れたマスを出す → 1＝空のマスだけ → 2＝鉛筆が光るだけ → 出さない。計算の種類（＋ − × ÷ 文章題）ごとに別々に数える
// 手本は、いつも別の数の「れい」で見せる（いまの問題の答えを見せないため）
// 数字は rules.json の memo。記録は s.ms = { 種類: { n: 書いて合った数, r: 書かずに続けて合った数, w: 続けて外れた数, d: 手本を最後まで見せた数, t: 手本を始めた数, c: 続けて自分で閉じた数, m: まちがえた後、マスを出しておく残りの問題数, off: 1＝もう出さない } }
// 画面とのつなぎ：memo.js が Memo.look で知らせる。答えの結果は ui.js の note1 が Sasoi.done で知らせる
(function (root) {
  'use strict';
  function len(n) { return String(n).length; }
  // 途中で くり上がり・くり下がりがあるか
  function carry(a, b, s) { for (var k = 0; a || b; a = Math.floor(a / 10), b = Math.floor(b / 10)) { k = s > 0 ? a % 10 + b % 10 + k > 9 : a % 10 - b % 10 - k < 0; if (k) return true; } return false; }
  // 書いた方が楽な計算か。0を取って1けたどうしになる物（120 − 50、30 × 4）や、くり上がりの無い2けたは、出さない
  function need(a, op, b) {
    if (op === '−' && b > a) return false; if (op === '×') { if (a < 2 || b < 2) return false; while (a % 10 === 0) a /= 10; while (b % 10 === 0) b /= 10; return Math.max(a, b) > 9; }
    if (op === '÷') return b > 1 && a >= b && (a / b >= 10 && String(a / b).replace(/0+$/, '').length > 1 || a % b > 0);
    while (a && b && a % 10 === 0 && b % 10 === 0) { a /= 10; b /= 10; } if (op === '＋') return Math.max(a, b) > 9 && carry(a, b, 1); return a > 19 && carry(a, b, -1);
  }
  // 問題の文 → { op, a, b }。筆算の形にできない文章題は op＝'文'。書かなくてよい物・小数や分数は null
  function read(t) {
    t = String(t).replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); });
    var m = /^[^0-9]*(\d+)\s*([＋+−－\-×÷])\s*(\d+)\s*(?:は|＝|=)?\s*[□？?]?\s*$/.exec(t), a, b, op;
    if (/□\s*\d/.test(t)) m = null; if (m) { op = { '+': '＋', '-': '−', '－': '−' }[m[2]] || m[2]; a = +m[1]; b = +m[3]; if (len(a) > 4 || len(b) > 4 || !need(a, op, b)) return null; return { op: op, a: a, b: b }; }
    if (m = /^(\d+)から\s*(\d+)を\s*(?:引|ひ)くと\s*(?:いくつ|何)/.exec(t)) return len(m[1]) < 5 && need(+m[1], '−', +m[2]) ? { op: '−', a: +m[1], b: +m[2] } : null;
    if ((m = root.Yajirushi && Yajirushi.shiki1(t)) && +m[2] > 9) return need(+m[1], '×', +m[2]) ? { op: '×', a: +m[1], b: +m[2] } : null;   // 「85×13を 計算しよう。」。2けたをかける時だけ（×1けたは今までどおり）
    if (/[＋×÷＝□.／\/]|\d\s*[−\-]\s*\d|時|読|漢字|画|年|月/.test(t) || !/(何|なん|いくつ|いくら|どれだけ)/.test(t)) return null;
    m = t.match(/\d+/g) || []; if (m.length !== 2 || len(m[0]) > 4 || len(m[1]) > 4) return null; a = Math.max(+m[0], +m[1]); b = Math.min(+m[0], +m[1]); 
    op = /ずつ|倍/.test(t) ? (/分け|わけ/.test(t) ? '÷' : '×') : /引|ひく|のこ|残|ちがい|(いくつ|いくら)(たす|足す)/.test(t) ? '−' : /合わせ|あわせ|全部|ぜんぶ|みんなで|ふえ/.test(t) ? '＋' : '';   // 何算かは、書くと楽な問題かを見分けるためだけに使う（子どもには教えない）
    return (op ? need(a, op, b) : need(a, '＋', b) || need(a, '−', b)) ? { op: '文', a: +m[0], b: +m[1] } : null;
  }
  // 文章題か。文の字では決めない（「読む」を国語と間違えた。Astra3 2026-12-30）：問題の中の数を全部使って計算すると、正しい答えになる物。紙（写真）の問題も同じ
  // 'e'＝九九や20までの数で、丸や絵にかける物、'k'＝それより大きい数、''＝文章題でない。答えも何算かも、子どもには見せない
  function bun(t, a) {
    var fix = function (v) { return String(v == null ? '' : v).replace(/《[^》]*》/g, '').replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); }).replace(/(\d),(?=\d{3})/g, '$1'); }, N = /\d+(?:\.\d+)?/g, near = function (x, y) { return Math.abs(x - y) < 1e-6; };
    t = fix(t); a = fix(a); if (/[＋+*×÷＝=□]|\d時\s*\d+分|分[後前]|\d、\s*\d+\s*(?:、|の\s*(?:うち|中))|\d\s*[−\-\/／]\s*\d/.test(t + a) || !/何|なん|いくつ|いくら|どれだけ|[？?]\s*$/.test(t)) return ''; var l = (t.match(N) || []).map(Number), v = (a.match(N) || []).map(Number), am = /あまり|余り/.test(a) && v.length === 2; if (am && l.length > 2) l = l.filter(function (n) { return n !== 1; }); if (l.length < 2 || l.length > 4 || v.length !== (am ? 2 : 1)) return '';
    var hit = function (n) { if (n.length === 1) return near(n[0], v[0]); for (var i = 0; i < n.length; i++) for (var j = 0; j < n.length; j++) if (i !== j) { var r = n.filter(function (x, k) { return k !== i && k !== j; }), x = n[i], y = n[j]; if (i < j && (hit(r.concat(x + y)) || hit(r.concat(x * y))) || x >= y && hit(r.concat(x - y)) || y && hit(r.concat(x / y))) return true; } return false; };
    var g = l.filter(function (n) { return n > 1; }), q = g.length === 2 && Math.max(g[0], g[1]) / Math.min(g[0], g[1]), kiri = !am && /ずつ|乗|のれ|のる|入る|はいる/.test(t) && q % 1 > 0 && (v[0] === Math.ceil(q) || v[0] === Math.floor(q));   // kiri＝「3人ずつ 乗ると 何台いる」のように、あまりの分を切り上げる・切りすてる問題
    if (kiri) return Math.max(g[0], g[1]) <= 100 && Math.min(g[0], g[1]) < 11 && v[0] < 11 ? 'e' : 'k';
    if (am ? !(l.length === 2 && near(v[0] * l[1] + v[1], l[0]) || l.length === 2 && near(v[0] * l[0] + v[1], l[1])) : !hit(l) && !(l.length > 2 && l.some(function (q, i) { return hit(l.filter(function (z, k) { return k !== i; })); }))) return '';   // 「2人合わせて」のように、使わない数が1つ まじる物も
    var w = l.filter(function (n) { return n > 1; }), all = w.concat(v), ku = w.length === 2 && (near(w[0] * w[1], v[0]) ? w : [Math.min(w[0], w[1]), v[0]]);   // ku＝かけ算・わり算の時の、2つの かける数
    return all.every(function (n) { return n % 1 === 0 && n <= 20; }) || ku && (am || near(w[0] * w[1], v[0]) || near(Math.max(w[0], w[1]), ku[0] * ku[1])) && ku.every(function (n) { return n % 1 === 0 && n < 11; }) ? 'e' : 'k';
  }
  // 式がそのまま出ている問題だけ（数字ボタンの筆算 hissan.js 用。書かなくてよい計算も返す）
  function lit(t) {
    t = String(t).replace(/《[^》]*》/g, '').replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); }); var m = /^[^0-9]*(\d{1,4})\s*([＋+−－\-×])\s*(\d{1,4})\s*(?:は|＝|=)?\s*[□？?]?\s*$/.exec(t);
    if (m) return { op: { '+': '＋', '-': '−', '－': '−' }[m[2]] || m[2], a: +m[1], b: +m[3] }; m = /^(\d{1,4})から\s*(\d{1,4})を\s*(?:引|ひ)くと\s*(?:いくつ|何)/.exec(t); return m ? { op: '−', a: +m[1], b: +m[2] } : null;
  }
  // 2けた×2けたは、べつに数える。2けた×1けたに慣れた子にも、4段のますは はじめから出す（本人 2026-12-30「点線の四角いマスの数、行の件」）。手本を見た数は引きつぐ
  function shu(p) { return p.op === '×' && p.a > 9 && p.b > 9 ? '××' : p.op; }
  function box(s, op) { s.ms = s.ms || {}; var o = op === '××' && s.ms['×'] || {}; return s.ms[op] = s.ms[op] || { n: 0, r: 0, w: 0, d: o.d || 0, c: 0, t: o.t || 0 }; }
  function step(z, R) { return z.off ? 3 : Math.min(2, Math.floor(z.n / R.per)); }
  function show(z, R) { var st = step(z, R); return z.m > 0 ? Math.min(1, st) : st; }   // 1回でも まちがえた後は、マスをしばらく戻す（本人 2026-12-28「必要な場合は枠をちゃんと追加」）
  // 1問の、はじめての答えの結果。used＝メモに書いた
  function count(z, good, used, R) {
    if (good) { z.w = 0; if (z.m) z.m--; if (used) { z.n++; z.r = 0; } else z.r++; if (z.n >= R.per * 3 || z.r >= R.free) z.off = 1; return z; }
    z.r = 0; z.m = R.mid; if (++z.w < R.back) return z; z.w = 0; z.c = 0;
    if (z.off) { delete z.off; z.n = 0; z.d = Math.min(z.d, R.demo - 1); z.t = 0; } else z.n = Math.max(0, (step(z, R) - 1) * R.per); return z;   // 続けて外れたら、足場を1段もどす。もう出していなかった子には、手本からもう一度
  }
  function norm(p) { return p.op === '×' && p.a < 10 && p.b > 9 ? { op: p.op, a: p.b, b: p.a } : p; }   // 4 × 23 は、23 × 4 の筆算で
  // 上の小さい枠の段の数。3けた×1けたは2段（本人の書きこみ 2026-12-28：467×9 の 54 を、5は百の上・4は十の上に書き、くり上がりの6とたす）。3けたのひき算も、もらった後にまた1へるので2段
  function tiers(p) { return p.op === '−' || len(p.a) > 2 && p.op === '×' && p.b < 10 ? 2 : 1; }
  // 右から i 列目の上に置く、メモのますの数。ひき算は 一の位に2段（10と、ひいた残り）・いちばん左は1段（本人 2026-12-29）。数字ボタンの筆算も、手書きの紙も同じ
  function ups(p, i) { var c = Math.max(len(p.a), len(p.b)); return i >= c || !i && p.op !== '−' ? 0 : p.op === '−' && i === c - 1 ? 1 : tiers(p); }
  // 手本の中身。[{ say, at: 指でさす列, put: [書く物] }]。書く物＝{ c: 右から何列目, y: 行（up＝上の小さい数、ans＝答え）, r: 1＝上の2段目, t: 数 } か { cut: 列 }（上の数を1本線で消す）
  // 言葉は、ゲームのヒント（hint.js）・学校とそろえる：一のくらい・十のくらい・くり下げる・くり上げる
  function lesson(a, op, b) {
    var x = a % 10, y = b % 10, p = Math.floor(a / 10), q = Math.floor(b / 10), v = op === '×' ? x * b : x + y, k = Math.floor(v / 10), w = op === '×' ? b * p : p + q;
    if (op === '−') return [{ say: 'れいを 見《み》てね。一《いち》のくらいから。' + x + 'から ' + y + 'は ひけないね。', at: 0, put: [] }, { say: '十《じゅう》のくらいから 1 くり下《さ》げる。' + p + 'は ' + (p - 1) + 'に なるよ。', put: [{ cut: 1 }, { c: 1, y: 'up', t: p - 1 }] }, { say: '一《いち》のくらいの 上《うえ》に 10と かくよ。', put: [{ c: 0, y: 'up', t: 10 }] }, { say: (x ? '10と ' + x + 'で ' + (x + 10) + '。' : '') + (x + 10) + ' ひく ' + y + 'は ' + (x + 10 - y) + '。', put: [{ c: 0, y: 'ans', t: x + 10 - y }] }, { say: '十《じゅう》のくらいは、' + (p - 1) + ' ひく ' + q + 'で ' + (p - 1 - q) + '。', put: [{ c: 1, y: 'ans', t: p - 1 - q }] }];
    if (op === '×' && a > 99) {
      var h = Math.floor(a / 100), m = p % 10, u = b * m, s = u % 10 + k, up = Math.floor(u / 10), c2 = Math.floor(s / 10), T = b * h + up + c2;
      return [{ say: 'れいを 見《み》てね。一《いち》のくらいから。' + b + ' かける ' + x + 'は ' + v + '。', at: 0, put: [] }, { say: v % 10 + 'を かいて、' + k + 'を 十《じゅう》のくらいの 上《うえ》に かくよ。', put: [{ c: 0, y: 'ans', t: v % 10 }, { c: 1, y: 'up', t: k }] },
        { say: 'つぎは 十《じゅう》のくらい。' + b + ' かける ' + m + 'は ' + u + '。', at: 1, put: [] }, { say: up + 'を 百《ひゃく》のくらいの 上《うえ》、' + u % 10 + 'を 十《じゅう》のくらいの 上《うえ》に かくよ。', put: [{ c: 2, y: 'up', t: up }, { c: 1, y: 'up', r: 1, t: u % 10 }] },
        { say: '十《じゅう》のくらいの 上《うえ》を たすよ。' + u % 10 + ' たす ' + k + 'は ' + s + '。' + (c2 ? s % 10 + 'を かいて、' + c2 + 'は 百《ひゃく》のくらいの 上《うえ》へ。' : ''), put: [{ c: 1, y: 'ans', t: s % 10 }].concat(c2 ? [{ c: 2, y: 'up', r: 1, t: c2 }] : []) },
        { say: '百《ひゃく》のくらいは、' + b + ' かける ' + h + 'で ' + b * h + '。上《うえ》の ' + up + (c2 ? 'と ' + c2 : '') + 'も たして ' + T + '。', at: 2, put: [{ c: 2, y: 'ans', t: T % 10 }].concat(T > 9 ? [{ c: 3, y: 'ans', t: Math.floor(T / 10) }] : []) }];
    }
    return [{ say: 'れいを 見《み》てね。一《いち》のくらいから。' + (op === '×' ? b + ' かける ' + x : x + ' たす ' + y) + 'は ' + v + '。', at: 0, put: [] }, { say: v % 10 + 'を かくよ。', put: [{ c: 0, y: 'ans', t: v % 10 }] }, { say: '十《じゅう》のくらいに ' + k + ' くり上《あ》げる。', put: [{ c: 1, y: 'up', t: k }] }, { say: '十《じゅう》のくらいは、' + (op === '×' ? b + ' かける ' + p : p + ' たす ' + q) + 'で ' + w + '。くり上《あ》げた ' + k + 'も たして ' + (w + k) + '。', put: [{ c: 1, y: 'ans', t: w + k }] }];
  }
  var EX = { '＋': [[27, 15], [38, 24], [46, 28]], '−': [[43, 18], [52, 38], [61, 24]], '×': [[23, 4], [16, 3], [14, 5]], '×3': [[358, 7], [276, 8]] };
  function calc(e, op) { return op === '＋' ? e[0] + e[1] : op === '−' ? e[0] - e[1] : e[0] * e[1]; }
  function example(p, low) { p = norm(p); var l = EX[p.op === '×' && tiers(p) > 1 && !low ? '×3' : p.op]; return l.filter(function (e) { return calc(e, p.op) !== calc([p.a, p.b], p.op) && e[0] !== p.a; })[0] || l[0]; }   // いまの問題と 同じ数・同じ答えの例は使わない。low＝上の枠が2段入らない せまい紙では、2けたの例
  // マスの置き場所。w・h＝紙の大きさ、tl＝鉛筆の列が左上（ちがえば右下）。広げる・下への丸いボタン（右の端。低い紙では横ならび）と、手本の文の所（cap）をよけた2通りのうち、大きく置ける方
  // 2けた×2けたより大きいかけ算は、途中の段が2通り（本人 2026-12-30「2桁同士だとマスが足りない」。53×84 を 12・20・24・40 と4段で書いていた）：
  //   k＝1（はじめの形）かけ算を1つずつ書く。段の数＝けた×けた（2けた同士なら4段）／k＝2 学校の形。段の数＝下の数のけた数
  // どちらの形でも ますの大きさと場所は同じなので、書いた後に切りかえても 字がずれない。段が全部入らない せまい紙では、足りない ますを出さずに白い紙のまま（null）
  function grid(w, h, tl, p, n, k, res) {   // res＝下に空けておく高さ（「答えは 数字の ボタンで」の1行）
    n = n || tiers(p); var two = p.op === '×' && Math.min(p.a, p.b) > 9, dan = two ? k === 2 ? len(p.b) : len(p.a) * len(p.b) : 0, big = two ? len(p.a) * len(p.b) : 0, ub = two ? .1 : .02 + .58 * n, cols = two ? len(p.a) + len(p.b) : Math.max(len(p.a), len(p.b)) + 1, rows = 3 + big + ub + (two ? .12 : 0), lo = h < 300, bw = 272, bh = 74, zs = tl === 'zs', low = two ? (zs ? (res ? 23 : 27) : res ? 26 : 30) : res ? 28 : 34;   // tl：true＝道具が左上、false＝右下、'zs'＝小さいスマホ（memo.js の size が決める。道具は紙の上の外で、h は その下だけの高さ）
    var fit = function (cap) { var l = zs ? [[6, 5, w - 6, h - 5]] : tl ? [[bw, 6, w - (lo ? 236 : 62), h - 6 - cap], lo ? [6, bh, w - 6, h - 62] : [6, bh, w - 62, h - 6 - cap]] : [[6, 6 + cap, w - bw, h - 6], lo ? [6, 62, w - 6, h - bh] : [6, 6 + cap, w - 62, h - bh]]; return l.map(function (r) { var g = { r: r, c: Math.min(110, (r[2] - r[0]) / cols, (r[3] - r[1] - (res || 0)) / rows) }; naka(g); g.t = g.c * (1 - Math.min(.4, Math.abs(g.x + Math.floor(g.c) * cols / 2 - w / 2) / w * 2.5)); return g; }).sort(function (x, y) { return y.t - x.t; })[0]; };
    // 筆算は紙の左右の真ん中へ（本人 2026-12-30「左が近すぎて解きにくい。紙の中心に」）。道具に当たる時だけ、当たらない所までよける。真ん中から遠くなる置き方は、ますが少し大きくても選ばない（上の t）
    function naka(g) { var r = g.r, c = Math.floor(g.c), W = c * cols, H = c * rows + (res || 0), y = Math.round((r[1] + r[3] - H) / 2), a = r[0], b = r[2]; if (!zs && !lo) { a = tl && y < bh ? bw : 6; b = !tl && y + H > h - bh ? w - bw : w - 62; } g.x = Math.round(Math.max(a, Math.min(b - W, (w - W) / 2))); g.y = y; }
    var g = fit(lo ? 0 : 56); if (two && g.c < 48) g = fit(0); if (g.c < low) { if (two && k === 2 && big > dan) { big = dan; rows = 3.22 + big; g = fit(0); } if (g.c < low) return n > 1 && !two ? grid(w, h, tl, p, 1, k, res) : null; }   // 段が多い時は、言葉の場所（cap）も ますに使う
    naka(g); var c = Math.floor(g.c), x = g.x, y = g.y, Y = { up: y, a: y + c * ub, b: y + c * (ub + 1), line: y + c * (ub + 2) }; Y.ans = Y.line + (two ? c * (dan + .12) : 0); return { c: c, n: n, k: k === 2 ? 2 : 1, dan: dan, both: big > len(p.b), cols: cols, two: two, x: x, y: y, Y: Y, h: two ? Y.ans + c - y : c * rows, at: function (i) { return x + c * (cols - 1 - i); } };
  }
  // 一言が入る形をえらぶ。そのままで入らなければ、ますを少し小さくして、下に1行あける（段の数を かえても ますが動かないように、いつも4段の方で決める）
  function yohaku(w, h, G) { var f = Math.min(18, Math.max(13, G.c * .24)); return G.y + G.h + f * 1.3 <= h || G.x > 145; }
  function gridN(w, h, tl, p, k, kyp) { var a = grid(w, h, tl, p, 0, 1), j = a ? 1 : k; a = a || grid(w, h, tl, p, 0, k); return a && kyp && !yohaku(w, h, a) && grid(w, h, tl, p, 0, j, 20) && grid(w, h, tl, p, 0, k, 20) || grid(w, h, tl, p, 0, k); }
  var X = { gridN: gridN, yohaku: yohaku, bun: bun, tiers: tiers, norm: norm, show: show, need: need, read: read, step: step, shu: shu, count: count, lesson: lesson, example: example, grid: grid, box: box, lit: lit, ups: ups };
  if (typeof module !== 'undefined') { module.exports = X; return; }

  // ---- 画面 ----
  var NS = 'http://www.w3.org/2000/svg', CSS = '.mm .kt text{font-weight:800;text-anchor:middle;fill:#7f8fb8;font-family:inherit}.mm .kt rect{fill:rgba(255,255,255,.75);stroke:#a9bbdc;stroke-width:2;stroke-dasharray:5 5;rx:8}.mm .kt .up{stroke-dasharray:3 4}.mm .kt .cy{fill:#ffe3bf;stroke:#e8901a}.mm .kt .bdn{fill:#2b2440}.mm .kt line{stroke:#5b6a94;stroke-width:4;stroke-linecap:round}.mm .kt.ex text{fill:#5b6a94}.mm .kt .ko{fill:#fff3c4;stroke:#d98a00;stroke-width:3;stroke-dasharray:none}.mm .kt .kot{fill:#9a5b00}.mm .kt line.sum{stroke-width:7}.mm .kt.ex .tag{fill:#d9480f}.mm .kt.ex .bg{fill:#fff3dc;stroke:#f59f00;stroke-width:3;stroke-dasharray:none}.mm .kt polyline{fill:none;stroke:#d9480f;stroke-width:5;stroke-linecap:round;stroke-linejoin:round}.mm.see .kt,.mm.see .sasc{display:none}.mm .kt .here{fill:#fff0b8;stroke:#ff8a1f;stroke-width:4;stroke-dasharray:none;animation:sash .7s ease-in-out infinite alternate}@keyframes sash{to{fill:#ffd84d}}.mm .kt .pt{animation:sasf .7s ease-in-out infinite alternate}@keyframes sasf{to{transform:translateY(8px)}}'
    + '.mm.mbar.mkt .sayb.sayb{position:absolute;left:100%;right:auto;top:50%;bottom:auto;margin:-20px 0 0 14px;animation-name:sast}.mm.mbar.mks .sayb.sayb{display:none}@keyframes sast{to{transform:translateX(10px)}}.mm.mbar.mkt.mkq .sayb.sayb{left:auto;right:100%;margin:-20px 10px 0 0;animation-name:sasq}@keyframes sasq{to{transform:translateX(-8px)}}@media(max-width:599px),(max-height:500px){.mm.mbar.mkt.mkq .sayb.sayb{display:none}}'   // 答えの枠の横のボタンは、右からさす（上からだと問題の字にかぶる）
    + '.mm .sasu{display:none;position:absolute;right:68px;top:8px;padding:3px 14px;border-radius:12px;background:#fff;border:3px solid #5b6a94;color:#2b2440;font-weight:900;font-size:28px;line-height:1.25;white-space:nowrap;pointer-events:none;z-index:2}.mm.op .sasu.on{display:block}.mm.zl .sasu{top:66px;right:8px;font-size:22px}.mm.zs .sasu{top:4px}'
    + '.mm .sasc{position:absolute;left:10px;right:66px;bottom:4px;text-align:center;font-weight:800;font-size:20px;line-height:1.25;color:#2b2440;pointer-events:none}.mm:not(.tl) .sasc{bottom:auto;top:4px}.mm.zl .sasc,.mm:not(.op) .sasc{display:none}.mm.zl.op.eka .sasc{display:block;bottom:auto;left:10px;right:10px;top:68px;font-size:18px}@media(max-height:480px) and (orientation:landscape){.mm.zl.op.eka .sasc{left:264px;right:176px;top:10px;font-size:17px}}.mm.op .sasc.sasc.wa{display:block;background:#fff3c4;border:3px solid #d98a00;border-radius:12px;padding:5px 8px 3px;z-index:3}.mm.zl.op .sasc.sasc.wa{bottom:auto;top:4px;left:8px;right:8px}.mm .sasc rt{font-size:10px}'
    + '.mm.sas:not(.op) [data-m=p]{background:#ffd84d;animation:sasg 1.1s ease-in-out infinite alternate}@keyframes sasg{from{box-shadow:0 3px 0 rgba(0,0,0,.4),0 0 0 0 rgba(255,216,77,.9)}to{box-shadow:0 3px 0 rgba(0,0,0,.4),0 0 0 12px rgba(255,216,77,.35)}}.mm .sayb{display:none;order:-1;align-self:center;font-size:40px;line-height:1;pointer-events:none;animation:sasy .7s ease-in-out infinite alternate}.mm.sas:not(.op) .sayb{display:block}@keyframes sasy{from{transform:translateX(0)}to{transform:translateX(var(--sx))}}.mm.mbar .sayb{position:absolute;left:50%;bottom:100%;margin-left:-20px;animation-name:sasu}@keyframes sasu{from{transform:none}to{transform:translateY(-8px)}}.mm.sst [data-m=p],.mm.sst .sayb,.mm.sst .kt *{animation:none!important}';
  // 数字の書き方（たて1・よこ0.62の箱）。s＝かどのある線
  var D = { 0: [[[.36, 0], [.1, .15], [0, .5], [.1, .87], [.32, 1], [.53, .87], [.62, .5], [.53, .15], [.36, 0]]], 1: [[[.31, 0], [.31, 1]]], 2: [[[.03, .22], [.14, .04], [.34, 0], [.54, .1], [.57, .3], [.42, .56], [0, 1], 's'], [[0, 1], [.62, 1]]], 3: [[[.05, .1], [.3, 0], [.54, .12], [.5, .36], [.25, .46]], [[.25, .46], [.54, .56], [.6, .78], [.4, .98], [.15, .98], [0, .86]]], 4: [[[.36, 0], [0, .66], [.62, .66], 's'], [[.44, .36], [.44, 1]]], 5: [[[.1, .04], [.05, .46], 's'], [[.05, .46], [.32, .38], [.58, .54], [.58, .8], [.36, 1], [.02, .9]], [[.1, .03], [.56, .03]]], 6: [[[.44, 0], [.12, .35], [.01, .7], [.16, .97], [.42, .98], [.58, .76], [.42, .54], [.16, .56], [.03, .72]]], 7: [[[.02, .24], [.02, .03], [.6, .03], [.26, 1], 's']], 8: [[[.54, .12], [.32, 0], [.09, .12], [.16, .36], [.46, .56], [.58, .78], [.34, 1], [.06, .82], [.16, .56], [.46, .36], [.54, .12]]], 9: [[[.54, .2], [.32, 0], [.06, .16], [.1, .42], [.36, .5], [.54, .2]], [[.54, .2], [.5, .65], [.36, 1]]] };
  function curve(l) { if (l[l.length - 1] === 's') return dense(l.slice(0, -1)); if (l.length < 3) return dense(l); var o = []; for (var i = 0; i < l.length - 1; i++) { var a = l[i - 1] || l[i], b = l[i], c = l[i + 1], d = l[i + 2] || c; for (var k = 0; k < 6; k++) { var t = k / 6; o.push([0, 1].map(function (j) { return .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); })); } } o.push(l[l.length - 1]); return o; }
  function dense(l) { var o = [l[0]]; for (var i = 1; i < l.length; i++) for (var k = 1; k <= 6; k++) o.push([0, 1].map(function (j) { return l[i - 1][j] + (l[i][j] - l[i - 1][j]) * k / 6; })); return o; }
  function strokes(t, x, y, h) { var l = String(t).split(''), w = h * .62, g = h * .16, x0 = x - (l.length * w + (l.length - 1) * g) / 2, o = []; l.forEach(function (c, i) { D[c].forEach(function (s) { o.push(curve(s).map(function (p) { return [x0 + i * (w + g) + p[0] * h, y + p[1] * h]; })); }); }); return o; }

  // H＝ui.js とのつなぎ、cur＝いまの問題、run＝手本の番号（変わったら止まる）、seen＝もう誘った問題（ポーズや解き直しの後に、手本や紙を出し直さない）
  var fuda = null, H = null, B = null, E = null, kt = null, cap = null, cur = null, run = 0, auto = false, shape = '', seen = {}, again = {};   // again＝はじめの答えが外れて、これからメモを開く問題
 
  function mk(t, a, p) { var e = document.createElementNS(NS, t); Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); (p || kt).appendChild(e); return e; }
  function word(t, x, y, z, c) { var e = mk('text', { x: x, y: y + z * .36, 'font-size': z }); if (c) e.setAttribute('class', c); e.textContent = t; return e; }
  function dress(el) {
    if (E === el) return; E = el; var c = document.createElement('style'), f = document.createElement('span'), P = el.querySelector('.mp'); c.textContent = CSS; document.head.appendChild(c); kt = document.createElementNS(NS, 'g'); kt.setAttribute('class', 'kt'); P.querySelector('svg').prepend(kt);
    cap = document.createElement('div'); cap.className = 'sasc'; P.appendChild(cap); fuda = document.createElement('div'); fuda.className = 'sasu'; P.appendChild(fuda); f.className = 'sayb'; f.setAttribute('aria-hidden', 'true'); el.querySelector('.mb').appendChild(f);
    P.addEventListener('pointerdown', function (e) { stop(); here(false); point(e); }, true);   // 書き始めたら、手本も「ここから」も そこで終わる
  }
  // wa＝ことわるわけ。せまい紙でも、かならず見せる
  function tell(t, wa) { cap.classList.toggle('wa', !!wa); cap.innerHTML = (t || '').replace(/([一-龥]+)《([^》]+)》/g, '<ruby>$1<rt>$2</rt></ruby>'); }
  function size() { var m = Memo.now; return m && m.w && (m.n === 2 || !m.l.length) ? { w: m.w, h: m.h, tl: m.zs ? 'zs' : E.classList.contains('tl') } : null; }
  // マスを描く。full＝数字も入れる
  function cells(p, full, ex) {
    p = norm(p); var z = size(), G = z && gridN(z.w, z.h, z.tl, p, ex ? 1 : kata(), !ex && !!B && !!B.querySelector('.kyp')), i, u, d; kt.textContent = ''; kt.setAttribute('class', 'kt' + (ex ? ' ex' : '')); if (!G) return null; var c = G.c, rows = [['a', p.a], ['b', p.b]];
    if (ex) { mk('rect', { 'class': 'bg', x: G.x - 5, y: G.y - 5, width: c * G.cols + 10, height: G.h + 10 }); word('れい', G.x + c * .5, G.Y.a + c * .5, c * .36, 'tag'); }
    for (i = 0; i < G.cols; i++) { if ((i || p.op === '−') && i < G.cols - 1 && !G.two && (!ex || G.n > 1)) for (u = 0; u < Math.min(G.n, ups(p, i)); u++) mk('rect', { 'class': p.op === '×' ? 'up cy' : 'up', x: G.at(i) + c * .15, y: G.Y.a - c * .58 * (u + 1), width: c * .7, height: c * .54 }); for (d = 0; d <= G.dan; d++) mk('rect', { 'class': (d === G.dan && G.two ? 'an ko' : 'an') + (i || d ? '' : ' one'), x: G.at(i) + 3, y: (d === G.dan ? G.Y.ans : G.Y.line + c * d) + 5, width: c - 6, height: c - 8 }); }
    if (G.two && G.x > 62) word('答え', G.x - 30, G.Y.ans + c / 2, 20, 'kot');
    rows.forEach(function (r) { var t = String(r[1]).split('').reverse(); for (var i = 0; i < G.cols - 1; i++) { if (full) { if (t[i]) word(t[i], G.at(i) + c / 2, G.Y[r[0]] + c / 2, c * .72); } else if (!G.two || i < t.length) mk('rect', { x: G.at(i) + 3, y: G.Y[r[0]] + 3, width: c - 6, height: c - 6 }); } });
    word(p.op, G.x + c / 2, G.Y.b + c / 2, c * .6); [G.Y.line].concat(G.two ? [G.Y.ans] : []).forEach(function (y) { mk('line', { x1: G.x, y1: y, x2: G.x + c * G.cols, y2: y, 'class': G.two && y === G.Y.ans ? 'sum' : '' }); }); return G;
  }
  // 紙に書いた数は、答えにならない。数字のボタンで答える問題では、答えのマスの すぐ下でそう言う（お子さん 2026-12-30「0と書いたのに 9になってます」）
  function note(G) { if (!G || !B || !B.querySelector('.kyp')) return; var z = size(), y = G.y + G.h, f = Math.min(18, Math.max(13, G.c * .24)); if (y + f * 1.3 > z.h) { if (G.x > 145) ['答えは 数字の', 'ボタンで 入れてね'].forEach(function (t, i) { word(t, G.x / 2, G.Y.ans + (G.two ? -40 : 6) + i * 20, 15, 'bdn'); }); return; } var P = E.querySelector('.mp').getBoundingClientRect(), L = P.width, x = G.x + f * 8.2;
    [].forEach.call(E.querySelectorAll('button'), function (b) { var q = b.getBoundingClientRect(); if (q.width && q.top - P.top < y + f * 1.4 && q.bottom - P.top > y) L = Math.min(L, q.left - P.left > P.width / 3 ? q.left - P.left : L); });   // 下の道具に当たる時は、左へよける
    word('答えは 数字の ボタンで 入れてね', L - 8 - f * 8.2 > f * 8.2 ? Math.min(x, L - 8 - f * 8.2) : x, y + f * .85, f, 'bdn'); }
  // 答えのマスに書き始めたら、数字のボタンの方の いま入るますを はねさせる
  function point(e) { var b = B && B.querySelector('.kyd .on'); if (!b || !b.animate || H.still() || !kt) return; if ([].some.call(kt.querySelectorAll(kt.querySelector('.ko') ? '.ko' : '.an'), function (r) { var q = r.getBoundingClientRect(); return e.clientX > q.left && e.clientX < q.right && e.clientY > q.top && e.clientY < q.bottom; })) b.animate([{ transform: 'none' }, { transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 500, iterations: 2 }); }
  // 「ここから書く」：一の位の答えのマスを光らせ、指でさす。1画目で消える
  function here(on) { if (on && root.MemoYubi && MemoYubi.on) return; var f = kt.querySelector('.one'), o = kt.querySelector('.pt'), w; if (o) o.remove(); if (!f) return; f.classList.toggle('here', on); if (on) { w = +f.getAttribute('width'); word('👆', +f.getAttribute('x') + w * .6, +f.getAttribute('y') + w * .7, w * .5, 'pt'); } }
  // 上の小さいますから書き始めた線は、赤（本人 2026-12-29「メモの字は赤」）
  function red(q) { return !!kt && !(cur && cur.demo) && [].some.call(kt.querySelectorAll('.up'), function (r) { var x = +r.getAttribute('x'), y = +r.getAttribute('y'); return q[0] >= x - 4 && q[1] >= y - 4 && q[0] <= x + +r.getAttribute('width') + 4 && q[1] <= y + +r.getAttribute('height') + 4; }); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function aim(f, x, y) { f.setAttribute('x', x); f.setAttribute('y', y + f.getAttribute('font-size') * .9); f.setAttribute('visibility', 'visible'); kt.appendChild(f); }
  // 指が1本の線を書く。動きを止める設定では、書き終わった形をすぐ出す
  function trace(l, me, f) {
    var e = mk('polyline', { points: '' }), t0 = 0, ms = 90 + l.length * 26, put = function (n) { e.setAttribute('points', l.slice(0, n).map(function (p) { return p.join(','); }).join(' ')); }; if (H.still()) { put(l.length); return wait(250); }
    return new Promise(function (ok) { (function go(t) { if (me !== run || !e.isConnected) return ok(); t0 = t0 || t; var n = Math.max(1, Math.min(l.length, 1 + Math.floor((t - t0) / ms * l.length))); put(n); aim(f, l[n - 1][0], l[n - 1][1]); if (n >= l.length) return ok(); requestAnimationFrame(go); })(performance.now()); });
  }
  // 1文を読む。'ok'＝読めた、'mute'＝声が出ていない（2秒たっても話し始めない）、'cut'＝ほかの声に替わった（読み上げのボタンなど）
  function voice(t) {
    var off = false, dumb = new Promise(function (ok) { setTimeout(function () { var y = root.speechSynthesis; if (!off && (!y || !y.speaking && !y.pending)) ok('mute'); }, 2000); });
    return Promise.race([dumb, Yomi.say(t.replace(/[一-龥]+《([^》]+)》/g, '$1')).then(function (r) { off = true; return r ? 'ok' : 'cut'; })]);
  }
  async function demo(p) {
    var me = ++run, c = cur, z = H.box(shu(p)), e = example(p), ls = lesson(e[0], p.op, e[1]), mute = !root.Yomi || !Yomi.ok() || !H.sound(), G, f, i, j, q, k, w, r, t0, vo; c.demo = true; if (Memo.dan) Memo.dan(0); kt.textContent = '';
    await wait(700); for (i = 0; i < 100 && me === run && root.Yomi && Yomi.busy(); i++) await wait(200);   // 問題の読み上げが終わるのを待つ
    if (me !== run) return; G = cells({ op: p.op, a: e[0], b: e[1] }, true, true); if (G && p.op === '×' && e[0] > 99 && G.n < 2) { e = example(p, true); ls = lesson(e[0], p.op, e[1]); G = cells({ op: p.op, a: e[0], b: e[1] }, true, true); } if (!G) return endDemo(); f = word('👆', 0, 0, Math.round(Math.min(56, G.c * .6))); f.setAttribute('visibility', 'hidden'); z.t = (z.t || 0) + 1; H.save();
    for (i = 0; i < ls.length; i++) {
      t0 = Date.now(); vo = mute ? null : voice(ls[i].say); tell(ls[i].say); if (ls[i].at != null && !H.still()) aim(f, G.at(ls[i].at) + G.c * .5, G.Y.b + G.c * .84); await wait(500);
      for (j = 0; j < ls[i].put.length; j++) { k = ls[i].put[j]; w = k.cut != null ? [dense([[G.at(k.cut) + G.c * .74, G.Y.a + G.c * .16], [G.at(k.cut) + G.c * .26, G.Y.a + G.c * .84]])] : strokes(k.t, G.at(k.c) + G.c / 2, k.y === 'up' ? G.Y.a - G.c * (.58 * (k.r || 0) + .53) : G.Y.ans + G.c * .2, k.y === 'up' ? G.c * .44 : G.c * .62); for (q = 0; q < w.length; q++) { if (me !== run) return; await trace(w[q], me, f); await wait(110); } }
      if (ls[i].put.length) f.setAttribute('visibility', 'hidden');   // 書いた数を、指でかくさない
      r = vo ? await vo : 'mute'; if (me !== run) return; if (r === 'cut') return endDemo(true); if (r === 'mute') mute = true;
      await wait(Math.max(1100, mute ? 1200 + ls[i].say.replace(/《[^》]*》/g, '').length * 100 - (Date.now() - t0) : 0)); if (me !== run) return;   // 1文ごとに、見て考える間をおく。声が無い時は、文を読む時間
    }
    z.d++; endDemo(); me = run; c.ask = true; tell('つぎは きみの ばん。ここから かいてね。'); if (!mute) voice('つぎは、きみの ばん。ここから、かいてね。'); await wait(8000); if (me === run && c.ask) { c.ask = false; tell(''); }
  }
  // keep＝ほかの声が読み始めた時。その声は止めない
  function endDemo(keep) { run++; cur.demo = false; tell(''); if (root.Yomi && !keep) Yomi.stop(); shape = ''; paint(); H.save(); }
  // 途中の段の形（子どもごと）。はじめは1つずつの段。「だん」のボタンで替えた時だけ変わり、次の問題でも同じ（s.mdan＝2 が学校の形）
  function kata() { return H.s().mdan === 2 ? 2 : 1; }
  // 学校の形にすると答えの段が上へ動くので、その下に もう字がある時は替えない（字だけが取り残されるため。Astra3 2026-12-30）
  function kae() {
    if (!cur || cur.demo || !cur.G || !cur.G.both) return; var G = cur.G, c = cur, me, low = G.Y.line + G.c * (len(norm(cur.p).b) + 1.25);
    if (kata() === 1 && cur.M.l.some(function (l) { var y = l.map(function (q) { return q[1]; }); return Math.max.apply(null, y) > low; })) { c.ask = true; me = ++run; tell('下《した》の だんの 字《じ》を けすと、かえられるよ。', true); setTimeout(function () { if (me === run && c.ask) { c.ask = false; tell(''); } }, 3500); return; }
    if (kata() === 2) delete H.s().mdan; else H.s().mdan = 2; H.save(); shape = ''; paint();
  }
  // 紙が下へずれて、上の数が見えない時：式を小さな札で上に出しておく（本人の写真 2026-12-30。13×46 の「13」が切れていた）
  function ue(v) { if (!fuda) return; var G = cur && !cur.demo && cur.G, on = !!G && (v.y > G.Y.a + G.c * .2 || v.x > G.x + G.c); fuda.classList.toggle('on', on); if (on) fuda.textContent = cur.p.a + ' ' + cur.p.op + ' ' + cur.p.b; }
  function paint() {                             // いまの問題のマス
    if (!cur || cur.demo) return; var z = size(), p = cur.p, k = p && E.classList.contains('op') && z ? [cur.k, cur.st, z.w, z.h, z.tl, kata()].join() : 'no'; if (k === shape) return; shape = k; kt.textContent = ''; cur.G = null; if (fuda) fuda.classList.remove('on');
    if (k !== 'no' && (cur.st < 2 || cur.f2) && '＋−×'.indexOf(p.op) >= 0) { cur.G = cells(p, cur.st === 0 || cur.f2); note(cur.G); if (!cur.st && !cur.M.l.length) here(true); }
    if (Memo.dan) Memo.dan(cur.G && cur.G.two && cur.G.both ? cur.G.k : 0); if (Memo.tasuke) Memo.tasuke(!!(root.Yajirushi && Yajirushi.now) && cur.M.k.indexOf(Yajirushi.now.k) >= 0);
    if (cur.M.l.length && Memo.tint) Memo.tint();
  }
  function stop() { if (!cur) return; if (cur.demo) endDemo(); else if (cur.ask) { cur.ask = false; run++; if (root.Yomi) Yomi.stop(); tell(''); } }
  // memo.js から：問題が画面にある間、置き直すたびに呼ばれる。M が無ければ、問題が消えた
  function look(el, M, b) {
    if (!H || !H.s()) return; if (!M) { stop(); cur = null; shape = ''; return; } dress(el); B = b;
    if (!M.o) { var tl = el.classList.contains('tl'), yb = el.classList.contains('mkq') ? '👉' : el.classList.contains('mkt') ? '👈' : el.classList.contains('mbar') ? '👇' : tl ? '👈' : '👉', sy = el.querySelector('.sayb'); if (sy.textContent !== yb) sy.textContent = yb; el.style.setProperty('--sx', tl ? '10px' : '-10px'); }   // 指の向き：ボタンの場所に合わせて、閉じている間はいつも見直す
    if (!cur || cur.M !== M) {
      stop(); shape = ''; var R = H.R(), q = H.on() ? read(M.k) : null, z = q && H.box(shu(q)), st = z ? show(z, R) : 3, k2 = !q && H.on() && root.Yajirushi && Yajirushi.shiki1(M.k), f2 = !!q && shu(q) === '××' || !!k2 && +k2[2] > 9, p = st > 2 && !f2 ? null : q || { op: '×', a: +k2[1], b: +k2[2] }, was = auto; auto = false;
      cur = { M: M, k: M.k, q: q, p: p, st: st, f2: f2, done: false };                              // q＝数える問題（もう出さない子でも数え、続けて外れたら戻す）、p＝さそう問題、f2＝2けたをかける計算（20 × 30 のように 書かなくてよい物も。数えず、さそわない）。慣れた後も、紙を開けば いつも式とますを出す（本人 2026-12-31「式だけマスに書いて出す」。前は4問書いて合うと式が、その後 ますも消え、ボス戦の 85×13 で白い紙になった）
      el.classList.toggle('sas', !!p && st < 3); el.classList.toggle('sst', H.still()); el.classList.remove('eka');
      if (was && M.o && !M.l.length && st > 0) Memo.open(false);                            // さそいで開いた紙は、要らない問題では閉じる
      if (p && st === 0 && !seen[M.k] && (b.matches('.cmd') || b.closest('.qd')) && z.c < R.shut && !M.l.length) { seen[M.k] = 1; auto = true; if (!M.o) Memo.open(true); if (z.d < R.demo && (z.t || 0) < R.demo * 2 && EX[p.op] && !cur.demo) demo(p); }
      else if (was && M.o) auto = true;
      if (again[M.k]) retry(1200);
    }
    paint();
  }
  // 自分で鉛筆を押した時：紙を閉じる子には、続けて2回で、もう勝手に開かない
  function tap(open) {
    if (cur && cur.e) { if (open) H.box('絵').c = 0; else { stop(); if (auto && !Memo.now.l.length) H.box('絵').c++; } auto = false; H.save(); return; }
    if (!cur || !cur.p) return; if (cur.st > 2) return void (auto = false); if (open) H.box(shu(cur.p)).c = 0; else { stop(); if (auto && !Memo.now.l.length) H.box(shu(cur.p)).c++; } auto = false; H.save(); }
  // ui.js の note1 から：1問の はじめての答え
  // 「絵で ヒント」（kakezu.js）が出ている問題では、紙を自分から開かない。まちがえた後は、そちらの絵が先に出る
  function ezu() { return !!document.querySelector('.cmd [data-kz],.cmd .kzin'); }
  function done(good, a) {   // a＝正しい答え（文章題かを見分けるためだけに使う）
    var w = cur && !cur.q && !cur.done && H && H.on() && bun(cur.k, a); if (w) { cur.done = true; if (good) { stop(); delete again[cur.k]; } else if (!seen[cur.k] && !ezu()) { again[cur.k] = w; retry(1500); } return; }
    if (!cur || !cur.q || cur.done || !H) return; cur.done = true; stop(); if (good) delete seen[cur.k]; count(H.box(shu(cur.q)), good, cur.M.l.length > 1, H.R()); if (!good) { again[cur.k] = 1; retry(1500); } }
  // まちがえた後：メモを開いて、筆算のマスを出す（本人 2026-12-29「計算のメモも使えるように促し、また表示する」）。1問に1回だけ。続けて自分で閉じる子には開かず、鉛筆を光らせるだけ
  function retry(ms) {
    var c = cur; setTimeout(function () {
      if (cur !== c || !again[c.k] || Memo.now !== c.M || E.classList.contains('see') || !E.classList.contains('s')) return; var w = again[c.k]; delete again[c.k]; seen[c.k] = 1; if (!c.q && ezu()) return; if (!c.q) { c.e = 1; E.classList.add('eka'); if (H.box('絵').c < H.R().shut) sasou((w === 'k' ? '絵《え》や 計算《けいさん》を' : '丸《まる》や 絵《え》を') + ' かいて、もう1回《かい》 かんがえよう。'); return; } var z = H.box(shu(c.q)); if (!c.M.l.length) remark(c, z); if (z.c < H.R().shut) sasou('メモに かいて、もう1回《かい》 かんがえよう。');
    }, ms);
  }
  function remark(c, z) { c.p = c.q; c.st = Math.min(2, show(z, H.R())); shape = ''; E.classList.add('sas'); if (Memo.oki) Memo.oki(); paint(); }   // oki＝後から指が出る時も、指の分の間を空けて置き直す
  // メモを開いて、言葉と声でさそう（短い授業からも使う）
  function sasou(t) {
    if (!cur || !E || cur.demo) return; var c = cur, me = ++run, n = 0; if (!c.M.o) { auto = true; Memo.open(true); } c.ask = true; tell(t);
    (function go() { if (me !== run) return; if (Memo.busy() && n++ < 40) return void setTimeout(go, 200); if (root.Yomi && Yomi.ok() && H.sound()) Yomi.say(t.replace(/[一-龥]+《([^》]+)》/g, '$1')); })(); setTimeout(function () { if (me === run && c.ask) { c.ask = false; tell(''); } }, 6000);
  }
  root.Sasoi = { start: function (h) { H = h; if (root.MemoYubi) MemoYubi.start(h); h.box = function (op) { return box(h.s(), op); }; }, look: look, tap: tap, done: done, sasou: sasou, lit: lit, ups: ups, norm: norm, red: red, kae: kae, ue: ue, get now() { return cur; } };
})(typeof window === 'undefined' ? globalThis : window);
