// 「問題を出す」：宿題が無い日に、これまでの記録から 1枚10問の紙（A4）を作って印刷する。
// 上半分（plan・report）は計算だけで、画面にも記録にも触らない（node で点検できる）。下半分（draw・open）が紙と画面。
// 考え方：① 最近の正解と まちがいを型ごとに見る（読まずに押した早い答えは数えない）② まちがいが続く型は、半分を1段やさしい型にする
//         ③ 前にできた型を、日をあけて、数を変えて もう一度出す ④ まだ練習していない型を2問だけ入れて、練習した型とくらべる
// 印刷した紙は s.ds に残す（最後の12枚。{ id, t: 題名, d: 日, l: [[型, 役, 問い, 答え, ちがう答え, ちがう答え, 考え方]] }）。食べさせた時に、この紙だと分かれば、印刷した問題をそのまま出す（yomikomi.js・hantei.js の mine）
(function (root) {
  'use strict';
  var node = typeof module !== 'undefined', Hantei = node ? require('./hantei.js') : root.Hantei;
  var FAST = 2, KEEP = 12, FULL = 4, DAILY = 2, STALE = 3;   // FAST＝これより早い答えは数えない（秒）／残す紙の数／答えまで残す紙の数／1日の枚数／解いていない紙を、同じ紙のまま出し直す日数
  function rg(a, b, r) { return a + Math.floor(r() * (b - a + 1)); }
  // 型。g＝習う学年、easy＝1段やさしい型、low＝やさしくする時だけに使う、late＝冬の後に習う（記録に出てくるまで、比べる問題には使わない）
  var T = {
    m10: { g: 1, n: '10をつくる', mk: function (r) { return [rg(1, 9, r), '⑩', 0]; } },
    a1: { low: 1, g: 1, n: '1けたの たし算（くり上がりなし）', mk: function (r) { var a = rg(1, 8, r); return [a, '＋', rg(1, 9 - a, r)]; } },
    a1u: { g: 1, n: 'くり上がりの たし算', easy: 'a1', mk: function (r) { var a = rg(3, 9, r); return [a, '＋', rg(11 - a, 9, r)]; } },
    s1: { low: 1, g: 1, n: '10までの ひき算', mk: function (r) { var a = rg(5, 10, r); return [a, '−', rg(2, a - 1, r)]; } },
    s1d: { g: 1, n: 'くり下がりの ひき算', easy: 's1', mk: function (r) { var a = rg(11, 17, r); return [a, '−', rg(a - 9, 9, r)]; } },
    a2: { low: 1, g: 2, n: '2けたの たし算（くり上がりなし）', easy: 'a1u', mk: function (r) { var a = rg(1, 8, r), b = rg(1, 9 - a, r), c = rg(1, 7, r); return [c * 10 + a, '＋', rg(1, 8 - c, r) * 10 + b]; } },
    a2u: { g: 2, n: '2けたの たし算（くり上がり）', easy: 'a2', mk: function (r) { var a = rg(2, 9, r), b = rg(11 - a, 9, r), c = rg(1, 6, r); return [c * 10 + a, '＋', rg(1, 8 - c, r) * 10 + b]; } },
    s2: { low: 1, g: 2, n: '2けたの ひき算（くり下がりなし）', easy: 's1d', mk: function (r) { var a = rg(2, 9, r), c = rg(3, 9, r); return [c * 10 + a, '−', rg(1, c - 1, r) * 10 + rg(1, a - 1, r)]; } },
    s2d: { g: 2, n: '2けたの ひき算（くり下がり）', easy: 's1d', mk: function (r) { var a = rg(1, 7, r), c = rg(3, 9, r); return [c * 10 + a, '−', rg(1, c - 2, r) * 10 + rg(a + 1, 9, r)]; } },
    a100: { g: 2, n: 'たして 100をこえる たし算', easy: 'a2u', mk: function (r) { var a = rg(35, 98, r), b = rg(Math.max(101 - a, 24), 98, r); return [a, '＋', b]; } },
    s32d: { g: 2, n: '3けた−2けた（くり下がり）', easy: 's2d', mk: function (r) { var a, b; do { a = rg(111, 178, r); b = rg(24, 98, r); } while (a % 10 >= b % 10 || Math.floor(a / 10) % 10 > Math.floor(b / 10)); return [a, '−', b]; } },
    m25: { g: 2, n: '九九（2〜5の段）', mk: function (r) { return [rg(2, 5, r), '×', rg(3, 9, r)]; } },
    m69: { g: 2, n: '九九（6〜9の段）', easy: 'm25', mk: function (r) { return [rg(6, 9, r), '×', rg(3, 9, r)]; } },
    d1: { g: 3, n: 'わり算', easy: 'm69', mk: function (r) { var b = rg(3, 9, r); return [b * rg(3, 9, r), '÷', b]; } },
    dr: { g: 3, n: 'あまりのある わり算', easy: 'd1', mk: function (r) { var b = rg(3, 9, r); return [b * rg(2, 9, r) + rg(1, b - 1, r), '÷', b]; } },
    a3u: { g: 3, n: '3けたの たし算', easy: 'a100', mk: function (r) { var a, b; do { a = rg(125, 799, r); b = rg(115, 998 - a, r); } while (a % 10 + b % 10 < 10); return [a, '＋', b]; } },
    s3d: { g: 3, n: '3けたの ひき算', easy: 's32d', mk: function (r) { var a, b; do { a = rg(311, 998, r); b = rg(115, a - 101, r); } while (a % 10 >= b % 10); return [a, '−', b]; } },
    m21: { low: 1, g: 3, n: '2けた×1けた（くり上がりなし）', easy: 'm69', mk: function (r) { var b = rg(2, 4, r), k = Math.floor(9 / b); return [rg(1, k, r) * 10 + rg(1, k, r), '×', b]; } },
    m21u: { g: 3, n: '2けた×1けた（くり上がり）', easy: 'm21', mk: function (r) { var a, b; do { a = rg(13, 98, r); b = rg(3, 9, r); } while (a % 10 * b < 10); return [a, '×', b]; } },
    m31u: { g: 3, n: '3けた×1けた（くり上がり）', easy: 'm21u', mk: function (r) { var a, b; do { a = rg(113, 498, r); b = rg(3, 9, r); } while (a % 10 * b < 10 || a % 10 === 0); return [a, '×', b]; } },
    m22: { g: 3, n: '2けた×2けた', easy: 'm21u', late: 1, mk: function (r) { return [rg(12, 49, r), '×', rg(12, 39, r)]; } }
  }, ORDER = Object.keys(T);
  // 進む順番（本人 2027-01-02「学習要領の順番をベースに、各々でカスタム」）。学年の中身は小学校学習指導要領（平成29年告示）、学年の中の並びは Claude 案。まだできていない型のうち、いちばん手前を練習する
  var PATH = ['m10', 'a1', 'a1u', 's1', 's1d', 'a2', 'a2u', 'a100', 's2', 's2d', 's32d', 'm25', 'm69', 'm21', 'm21u', 'm31u', 'm22', 'a3u', 's3d', 'd1', 'dr'], michi = function (a, b) { return PATH.indexOf(a) - PATH.indexOf(b); };
  // 問いの文から型を決める。「53 − 17 は？」「53−17＝」のような式だけの問題と「8に いくつ たすと 10？」。ほかは ''
  function kata(q) {
    var t = String(q).normalize('NFKC').replace(/《[^》]*》/g, ''), m = /^\s*(\d)\s*に\s*(いくつ|何).*10\s*\??\s*$/.exec(t); if (m) return 'm10';
    var e = Hantei.eq(q); if (!e) return ''; m = /^(\d+)([＋−×÷])(\d+)$/.exec(e); var a = +m[1], b = +m[3], u = a % 10, v = b % 10;
    if (m[2] === '＋') return a > 99 || b > 99 ? a < 1000 && b < 1000 ? 'a3u' : '' : a + b > 99 ? 'a100' : a < 10 && b < 10 ? a + b > 9 ? 'a1u' : 'a1' : u + v > 9 ? 'a2u' : 'a2';
    if (m[2] === '−') return a > 999 || b > a ? '' : a <= 10 ? 's1' : a < 19 && b < 10 && u < v ? 's1d' : a < 100 ? u < v ? 's2d' : 's2' : b < 100 ? u < v || Math.floor(a / 10) % 10 < Math.floor(b / 10) ? 's32d' : '' : 's3d';
    if (m[2] === '×') { if (a < 10 && b > 9) { var z = a; a = b; b = z; } return a < 10 ? a > 5 ? 'm69' : a > 1 ? 'm25' : '' : b < 10 ? a < 100 ? a % 10 * b > 9 || Math.floor(a / 10) * b > 9 ? 'm21u' : 'm21' : a < 1000 ? 'm31u' : '' : a < 100 && b < 100 ? 'm22' : ''; }
    return !b || b > 9 || a / b >= 10 ? '' : a % b ? 'dr' : 'd1';
  }
  // 「教わりながら」の単元（oshi.js）だけで使う種類。T に入れると、復習や10問の紙でも作って出してしまうので、名前と見分けだけを持つ
  var EX = { m32: '3けた×2けた' };
  function tani(q) { var k = kata(q), m; if (k) return k; m = /^(\d+)×(\d+)$/.exec(Hantei.eq(q) || ''); return m && [m[1].length, m[2].length].sort().join('') === '23' && +m[1] > 9 && +m[2] > 9 && !/^0/.test(m[1]) && !/^0/.test(m[2]) ? 'm32' : ''; }
  function na(k) { return T[k] ? T[k].n : EX[k] || ''; }
  function solve(a, op, b) { return op === '＋' ? a + b : op === '−' ? a - b : a * b; }
  // [型, 役, 問い, 答え, ちがう答え, ちがう答え, 考え方]
  function one(k, role, r) {
    var x = T[k].mk(r), a = x[0], op = x[1], b = x[2], n, w;
    if (op === '⑩') return [k, role, a + 'に いくつ たすと 10？', String(10 - a), String(11 - a), String(a === 9 ? 3 : 9 - a), a + ' ＋ ' + (10 - a) + ' ＝ 10'];
    if (op === '÷') { n = Math.floor(a / b); w = a % b; var f = function (p, s) { return w ? p + ' あまり ' + s : String(p); }; return [k, role, a + ' ÷ ' + b + ' は？', f(n, w), f(n + 1, w), f(n - 1, w), b + ' × ' + n + ' ＝ ' + b * n + (w ? '、' + a + ' − ' + b * n + ' ＝ ' + w : '')]; }
    n = solve(a, op, b); var d = op === '×' ? b : n > 19 ? 10 : 1; return [k, role, a + ' ' + op + ' ' + b + ' は？', String(n), String(n + d), String(n - d > 0 ? n - d : n + 2 * d), how(a, op, b, n)];
  }
  function how(a, op, b, n) {
    var u = a % 10, v = b % 10; if (op === '×') return a < 10 ? a + 'が ' + b + 'つ分' : b < 10 ? String(a).split('').map(function (c, i, l) { return +c ? +c * Math.pow(10, l.length - 1 - i) + '×' + b + '＝' + +c * Math.pow(10, l.length - 1 - i) * b : ''; }).filter(Boolean).join('、') : a + '×' + v + '＝' + a * v + '、' + a + '×' + (b - v) + '＝' + a * (b - v);
    if (op === '＋') return u + v > 9 ? '一の位は ' + u + '＋' + v + '＝' + (u + v) + '。1 くり上がる' : a + ' ＋ ' + b + ' ＝ ' + n;
    return u < v ? a > 19 ? '一の位は 10 かりて ' + (u + 10) + '−' + v + '＝' + (u + 10 - v) : '10 − ' + b + ' ＝ ' + (10 - b) + '、' + (10 - b) + ' ＋ ' + u + ' ＝ ' + n : a + ' − ' + b + ' ＝ ' + n;
  }
  function gap(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); }

  // 確認：型ごとの、1回目に自分でできたか。days＝Kiroku.since の形、sum＝Kiroku.sum
  function look(days, sum) {
    var S = {}, W = {}, seen = {}; Object.keys(days).sort().forEach(function (d) {
      sum(days[d], function () { return ''; }).qs.forEach(function (q) {
        seen[key(q.q)] = d; if (q.s && q.s < FAST) return; var k = kata(q.q), ok = q.mark === 'o' ? 1 : 0; if (k) return void (S[k] = S[k] || { l: [], ds: {}, d: '' }, S[k].l.push(ok), S[k].d = d, ok && (S[k].ds[d] = 1));
        if (word(q)) W[key(q.q)] = { q: q.q, a: q.a, c: q.c, ok: ok, d: d };
      });
    });
    Object.keys(S).forEach(function (k) { var x = S[k], t = x.l.slice(-10), f = x.l.slice(-5), n = function (l) { return l.filter(Boolean).length; }; x.n = x.l.length; x.miss = t.length - n(t); x.rate = n(t) / t.length; x.bad5 = f.length - n(f); x.fin = f.length === 5 && n(f) >= 4 && Object.keys(x.ds).length > 1; });   // fin＝もうできる（最近5問のうち4問、2つの日に正解）
    return { S: S, W: Object.keys(W).map(function (k) { return W[k]; }).filter(function (w) { return !w.ok; }).sort(function (a, b) { return a.d < b.d ? 1 : -1; }), seen: seen };
  }
  function key(q) { return Hantei.eq(q) || String(q).normalize('NFKC').replace(/《[^》]*》|[\s、。?!「」]/g, ''); }
  // 紙に印刷しても、それだけで解ける漢字・ことばの問題（絵・図・選ぶ物が無いと解けない物は入れない）
  function word(q) { var t = String(q.q).replace(/《[^》]*》/g, ''); return !q.fg && /読み|よみ|読む|漢字|かん字|ひらがな|反対|はんたい/.test(t) && !/どれ|どちら|どっち|次の|正しい|まちが|何画|絵|図|仲間|なかま/.test(t) && t.length <= 34 && !/\d/.test(q.a) && String(q.a).replace(/《[^》]*》/g, '').length <= 8 && (q.c || []).length > 2; }

  // 修正と反映：10問を決める。o＝{ g 学年, days, sum, past: s.ds, day, r 乱数 } → { l: 10問, main, cmp }
  function plan(o) {
    var L = look(o.days, o.sum), S = L.S, r = o.r, lo = Math.max(1, o.g - 1), past = o.past || [], inG = function (k) { return T[k].g >= lo && T[k].g <= o.g; }, pool = ORDER.filter(inG), out = [], used = {};
    past.forEach(function (p) { p.l.forEach(function (x) { used[key(x[2])] = 1; }); }); Object.keys(L.seen).forEach(function (k) { if (gap(L.seen[k], o.day) < 7) used[k] = 1; });   // 前の紙と、この1週間に解いた式は使わない
    var weak = pool.filter(function (k) { return S[k] && S[k].n >= 3 && !S[k].fin && S[k].rate < 0.85; }).sort(michi), fresh = pool.filter(function (k) { return (!S[k] || !S[k].fin) && !T[k].late && !T[k].low && weak.indexOf(k) < 0; }).sort(michi), top = fresh.filter(function (k) { return T[k].g === o.g; });
    var main = weak[0] || top[0] || fresh[0] || (o.g > 2 ? 'm31u' : 's32d'), next = [weak[1], top.filter(function (k) { return k !== main; })[0], fresh.filter(function (k) { return k !== main; })[0], T[main].easy].concat(pool).filter(function (k) { return k && k !== main && inG(k); })[0];
    var ease = S[main] && S[main].bad5 >= 3 && T[main].easy && inG(T[main].easy) ? T[main].easy : '';
    // 反映：前にできた型を、2日より後に。前の紙で練習した型を先に、古い順
    var tr = {}; past.forEach(function (p) { p.l.forEach(function (x) { if (x[1] === 'm') tr[x[0]] = 1; }); });
    var back = pool.filter(function (k) { return S[k] && k !== main && k !== next && k !== ease && S[k].rate >= 0.6 && gap(S[k].d, o.day) >= 2; }).sort(function (a, b) { return (tr[b] || 0) - (tr[a] || 0) || T[b].g - T[a].g || (S[a].d < S[b].d ? -1 : 1); });
    // 比べる型：3枚続けて同じ型を使い、練習には回さない
    var lastC = past.map(function (p) { return p.l.filter(function (x) { return x[1] === 'c'; }).map(function (x) { return x[0]; })[0]; }).filter(Boolean), c = lastC[lastC.length - 1], run = 0; for (var i = lastC.length - 1; i >= 0 && lastC[i] === c; i--) run++;
    var free = function (k) { return k && T[k] && inG(k) && [main, next, ease, back[0], back[1]].indexOf(k) < 0 && !T[k].late && !T[k].low && !tr[k]; }, cmp = free(c) && run < 3 ? c : pool.filter(function (k) { return free(k) && !(S[k] && S[k].fin) && k !== c; }).sort(function (a, b) { return T[b].g - T[a].g || (S[a] ? S[a].n : 0) - (S[b] ? S[b].n : 0); })[0] || '';
    function add(k, role, n) { for (var j = 0; j < n; j++) for (var t = 0; t < 300; t++) { var x = one(k, role, r), z = key(x[2]); if (used[z] && t < 250 || out.some(function (y) { return y[2] === x[2]; })) continue; used[z] = 1; out.push(x); break; } }
    var W = L.W.filter(function (w) { return !past.slice(-2).some(function (p) { return p.l.some(function (x) { return x[2] === w.q; }); }); }).slice(0, 2);
    if (back[0]) add(back[0], 'b', 1); if (back[1]) add(back[1], 'b', 1); if (ease) add(ease, 'e', 2); add(main, 'm', ease ? 2 : 4); if (W.length < 2) add(next, 'm', 2 - W.length); if (cmp) add(cmp, 'c', 2);
    W.forEach(function (w) { var c2 = w.c.filter(function (x) { return x !== w.a; }); out.push(['w', 'w', w.q, w.a, c2[0], c2[1], '前に まちがえた問題']); }); if (out.length < 10) add(main, 'm', Math.min(2, 10 - out.length)); if (out.length < 10) add(next, 'm', 10 - out.length); if (out.length < 10) add(main, 'm', 10 - out.length);
    return { l: out.slice(0, 10), main: main, next: next, ease: ease, cmp: cmp, back: back.slice(0, 2) };
  }
  // 解いた数（紙の題名 pt と、問いで合わせる）
  function solved(p, days, sum) { var K = {}; p.l.forEach(function (x, i) { K[key(x[2])] = i; }); var o = {}; Object.keys(days).sort().forEach(function (d) { sum(days[d].filter(function (e) { return e.b === 'pk' && e.pt === p.t && !e.sim; }), function () { return ''; }).qs.forEach(function (q) { var i = K[key(q.q)]; if (i != null && o[i] == null) o[i] = q.mark === 'o' ? 1 : 0; }); }); return o; }
  // 大人向け：紙ごとの できた数を、練習した型と、比べるための型に分ける
  function report(past, days, sum) { return (past || []).map(function (p) { var o = solved(p, days, sum), z = { d: p.d, t: p.t, m: [0, 0], b: [0, 0], c: [0, 0], n: Object.keys(o).length }; p.l.forEach(function (x, i) { if (o[i] == null) return; var k = x[1] === 'e' || x[1] === 'w' ? 'm' : x[1]; z[k][1]++; z[k][0] += o[i]; }); z.main = p.l.filter(function (x) { return x[1] === 'm'; }).map(function (x) { return T[x[0]].n; }).filter(function (n, i, l) { return l.indexOf(n) === i; }); return z; }); }
  // 記録に残す形。古い紙は、問いだけにする
  function keep(past, p) { return (past || []).filter(function (x) { return x.id !== p.id; }).concat(p).slice(-KEEP).map(function (x, i, l) { return i < l.length - FULL ? Object.assign({}, x, { l: x.l.map(function (y) { return y.slice(0, 3); }) }) : x; }); }
  var Dasu = { T: T, kata: kata, tani: tani, na: na, one: one, look: look, plan: plan, solved: solved, report: report, keep: keep, key: key, DAILY: DAILY };
  if (node) { module.exports = Dasu; return; } root.Dasu = Dasu;

  // ---- 紙 ---- list＝10問、o＝{ t 題名, day, ans 答えのページも付けるか }
  function print1(q) { return Hantei.eq(q) ? q.replace(/\s*は？$/, ' ＝') : q; }
  async function draw(P, list, o) {
    var K = root.A4.kit, L = K.L, IW = K.IW, w = (IW - 24) / 2, h = 380; await P.put(150, function (y) { P.text(o.t, L, y, IW * 0.6, 50, { b: 1 }); P.text('名前', L + IW * 0.56, y + 14, 90, 30, { c: K.SUB }); P.line(L + IW * 0.56 + 90, y + 66, L + IW, y + 66, K.SUB, 3); P.text('ひっ算は、空いている所に書こう。', L, y + 84, IW, 28, { c: K.SUB }); });
    for (var i = 0; i < list.length; i += 2) await P.put(h + 16, function (y) { list.slice(i, i + 2).forEach(function (x, c) { var X = L + c * (w + 24), e = Hantei.eq(x[2]); P.box(X, y, w, h, { s: K.LINE }); P.text('(' + (i + c + 1) + ')', X + 18, y + 22, 80, 32, { c: K.SUB, b: 1, noruby: true }); P.text(print1(x[2]), X + 96, y + 14, w - 116, e ? 54 : 42, { b: 1, noruby: !!e }); P.text('答え', X + w - 400, y + h - 78, 90, 30, { c: K.SUB }); P.line(X + w - 306, y + h - 24, X + w - 26, y + h - 24, K.SUB, 3); }); });
    if (!o.ans) return; await P.next(); await P.put(120, function (y) { P.text('答え', L, y, IW * 0.4, 56, { b: 1 }); P.text(o.t, L + IW * 0.4, y + 16, IW * 0.6, 30, { al: 'r', c: K.SUB }); });
    for (i = 0; i < list.length; i++) await P.put(128, function (y) { var x = list[i]; P.text('(' + (i + 1) + ')', L, y + 26, 80, 32, { c: K.SUB, b: 1, noruby: true }); P.text(print1(x[2]), L + 90, y + 16, 520, 40, { noruby: true }); P.text(x[3], L + 620, y + 12, 300, 48, { b: 1, noruby: true }); P.text(x[6] || '', L + 930, y + 14, IW - 930, 28, { c: K.SUB }); P.line(L, y + 118, L + IW, y + 118, K.LINE, 2); });
  }
  Dasu.sheet = async function (list, o) { var K = root.A4.kit, P = K.Paper({ ruby: true, foot: o.foot || '', by: '' }), pages = await P.run(function (p) { return draw(p, list, o); }); return { pages: pages, blob: await K.pdf(pages) }; };

  // ---- 画面 ---- o＝{ s 記録, kid 番号, day, save, tap 音, close 閉じた後 }。印刷は、押した時にすぐ呼ばないと iPad で開かないので、紙を先に作ってから「印刷する」を出す
  Dasu.open = async function (o) {
    var s = o.s, box = document.createElement('div'), shut = false, f = null, p = null, url = ''; box.className = 'ov mid dsu'; box.innerHTML = '<div class="panel"><div class="dsp"></div><div class="dst"><b>問題を 作っているよ…</b><p></p></div><div class="row c"><button class="go" data-p hidden>印刷する</button><button data-d data-ic="📄" hidden>PDFを残す</button><button data-x>もどる</button></div></div>'; document.body.appendChild(box);
    var $ = function (q) { return box.querySelector(q); }, say = function (b, t) { $('.dst b').textContent = b; $('.dst p').innerHTML = t || ''; }, O = root.A4.out, out = function () { O.mark(); if (!p.p) { p.p = 1; s.ds = keep(s.ds, p); o.save(); } $('[data-d]').hidden = false; box.classList.add('dso'); say('紙が出たら、えんぴつで 解こう。', '解き終わったら「宿題を食べさせる」で 写真をとってね。'); };
    $('[data-x]').addEventListener('click', function () { o.tap(); shut = true; box.remove(); if (url) URL.revokeObjectURL(url); o.close(); });
    $('[data-p]').addEventListener('click', function () { if (root.navigator.standalone && O.can(f)) O.share(f); else O.paper(f); out(); }); $('[data-d]').addEventListener('click', function () { if (O.can(f)) O.share(f); else O.down(f); out(); });
    try {
      var from = new Date(Date.parse(o.day) - 60 * 864e5).toISOString().slice(0, 10), days = await root.Kiroku.since(o.kid, from), sum = root.Kiroku.sum, l = s.ds || [], last = l[l.length - 1], did = last ? Object.keys(solved(last, days, sum)).length : 0, again = last && last.l[0].length > 3 && did < last.l.length / 2 && gap(last.d, o.day) <= STALE, n = l.filter(function (x) { return x.d === o.day; }).length;
      if (!again && n >= DAILY) return say('今日は もう ' + DAILY + 'まい 出したよ。', 'つづきは また明日。');
      if (again) p = last; else { var d = o.day.split('-'), t = '問題の紙 ' + +d[1] + '月' + +d[2] + '日 その' + (n + 1); p = { id: 'k' + o.day.replace(/-/g, '') + (n + 1), t: t, d: o.day, l: plan({ g: s.pack.g, days: days, sum: sum, past: l, day: o.day, r: Math.random }).l }; }
      var v = await Dasu.sheet(p.l, { t: p.t }); if (shut) return; await O.put(v.pages); if (shut) return; f = new File([v.blob], p.t.replace(/ /g, '_') + '.pdf', { type: 'application/pdf' }); var im = new Image(); im.alt = '印刷する紙'; url = im.src = URL.createObjectURL(v.pages[0]); $('.dsp').appendChild(im); $('[data-p]').hidden = false;
      if (again) say('この紙が まだ のこっているよ。', 'なくした時は、同じ紙を もう一度 出せるよ。'); else say('10問の紙が できたよ！', '');
    } catch (e) { console.error(e); if (!shut) say('紙を 作れなかったよ。', 'もう一度 押してね。'); }
  };
  // 「おうちの方へ」に出す、紙ごとの結果
  Dasu.adult = async function (box, o) {
    if (!box) return; var days = await root.Kiroku.since(o.kid, new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10)), all = (o.s.ds || []).slice(), at = {}; Object.keys(days).sort().forEach(function (d) { days[d].forEach(function (e) { if (e.pt && !at[e.pt]) at[e.pt] = d; }); });
    // 親のリモコンから印刷した紙（enkaku/kami/mondai.json）も、解いてあれば入れる
    if (Object.keys(at).some(function (t) { return /^(算数 10問|たしかめ) その/.test(t); })) try { (await (await fetch('../enkaku/kami/mondai.json')).json()).forEach(function (p) { if (at[p.t]) all.push({ id: p.id, t: p.t, d: at[p.t], l: p.l }); }); } catch (e) { console.error(e); }
    all.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; }); if (!all.length || !box.isConnected) return; var l = report(all, days, root.Kiroku.sum); var c = function (v) { return '<td style="white-space:nowrap">' + (v[1] ? v[1] + '問中 ' + v[0] + '問' : '－') + '</td>'; };
    box.innerHTML = '<b>「問題を出す」の紙の結果</b><table class="ad"><tr><th>紙</th><th>練習した問題</th><th>前にできた問題</th><th>練習していない問題</th></tr>' + l.reverse().map(function (z) { return '<tr><td>' + z.t.replace('問題の紙 ', '') + (z.n ? '' : '<div class="sub">まだ解いていない</div>') + '<div class="sub">' + z.main.join('、') + '</div></td>' + c(z.m) + c(z.b) + c(z.c) + '</tr>'; }).join('') + '</table><p class="sub">1回目に自分で正解した数です。練習した問題だけが増えていれば、練習のききめが出ている目安になります。1枚10問なので、3枚ぐらい続けて見てください。</p>';
  };
})(typeof window !== 'undefined' ? window : this);
