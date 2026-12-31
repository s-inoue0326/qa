// 宿題の紙の判定：前に使った紙か・その子にはかんたんすぎる紙か。決まりだけを置く（画面・記録には触らない）。
// 紙の中身は、写真を読んだ Claude が返す「印刷された問題の並び」(src)。文は残さず、短い数字の列（fp）に変えて、この端末だけに置く
(function (root) {
  'use strict';
  var LOW = 2;                                   // 学校の学年より、これ以上 下の紙は使えない（1つ下は、復習の宿題があるので通す）
  function hash(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36); }
  // 1問を、読み取りの小さなちがい（全角・空白・句読点・ふりがな）に強い形にする。数が2つ以上なら、数の並びだけを見る
  function key(t) {
    t = String(t).normalize('NFKC').replace(/《[^》]*》/g, '').replace(/^\s*(?:[(\[]?\d{1,2}[)\].、:]|[①-⑳])\s*/, ''); var n = t.match(/\d+(?:\.\d+)?/g) || [];
    if (n.length > 1) return n.join(',') + (/^[\d.\s+\-−×x*÷/()=□?]+$/i.test(t) ? (t.match(/[+\-−×x*÷/]/gi) || []).join('').replace(/[x*]/gi, '×').replace(/-/g, '−').replace(/\//g, '÷') : ''); return n.join('') + t.replace(/[^ぁ-んァ-ヶ一-龥々a-z]/gi, '').slice(0, 14);
  }
  function fp(src) { var o = []; (src || []).forEach(function (t) { var k = key(t); if (k.length < 2) return; k = hash(k); if (o.indexOf(k) < 0) o.push(k); }); return o; }
  // 並ぶ順番も同じ問題の数（最長共通部分列）。別の計算の紙でも、同じ式はよく混ざるので、順番まで見る
  function row(a, b) { var p = b.map(function () { return 0; }).concat(0); a.forEach(function (x) { var d = 0; b.forEach(function (y, i) { var u = p[i + 1]; p[i + 1] = x === y ? d + 1 : Math.max(u, p[i]); d = u; }); }); return p[b.length]; }
  // 同じ紙か。順番も同じ問題が 多い方の55%以上（3つ以上）、または 少ない方の9割以上（5つ以上。紙の一部だけを撮ったとき）。読む順番が変わっても、8割以上が同じ問題なら同じ紙
  function same(a, b) {
    a = a || []; b = b || []; var n = a.filter(function (x) { return b.indexOf(x) >= 0; }).length, r = row(a, b), lo = Math.min(a.length, b.length), hi = Math.max(a.length, b.length); if (!n) return false; if (hi < 3) return n === hi && lo === hi;
    return r >= 3 && r / hi >= 0.55 || r >= 5 && r / lo >= 0.9 || n >= 3 && n / hi >= 0.8;
  }
  // 紙の中身の印（問いの字ぜんぶとページ番号）。これが同じなら同じ面。中身が短すぎて 見分けにならない紙（「めいろを しよう」だけ など）は ''
  function men(src, pg) { var t = (src || []).map(function (x) { return String(x).normalize('NFKC').replace(/《[^》]*》/g, '').replace(/\s/g, ''); }).filter(Boolean).join('|'); return t.length < 12 && !(t.match(/\d+/g) || [])[1] ? '' : hash(t) + t.length.toString(36) + (pg ? ':' + pg : ''); }
  // 同じ紙と言い切れるか：2 言い切れる・1 似ている（止めずに通す）・0 ちがう。pa・pb＝印刷されたページ番号（無ければ空）。同じ式を並べかえた計算の紙を、前の紙とまちがえて注意しないため
  function wari(a, b) { var hi = Math.max((a || []).length, (b || []).length); return hi ? row(a, b) / hi : 0; }
  function tashika(a, b, pa, pb, ma, mb) { if (ma && ma === mb) return 2; if (!same(a, b)) return 0; var r = row(a, b), lo = Math.min(a.length, b.length), hi = Math.max(a.length, b.length); if (pa && pb) return String(pa) === String(pb) ? r / hi >= 0.55 ? 2 : 1 : r === hi && hi > 4 ? 1 : 0; return hi >= 3 && r / hi >= 0.8 || r >= 5 && r / lo >= 0.9 ? 2 : 1; }
  // 字の重なり（2字ずつ）が3割以上か。5歳の紙を、中継に見くらべてもらうかどうかだけに使う（ゆるい）
  function nita(a, b) { var g = function (l) { var t = (l || []).join('').normalize('NFKC').replace(/[\s、。.,]/g, ''), o = [], i; for (i = 0; i < t.length - 1; i++) if (o.indexOf(t.slice(i, i + 2)) < 0) o.push(t.slice(i, i + 2)); return o; }, x = g(a), y = g(b); return x.filter(function (k) { return y.indexOf(k) >= 0; }).length >= 0.3 * Math.min(x.length, y.length); }
  function easy(kid, paper) { return !!kid && !!paper && paper <= kid - LOW; }   // kid＝学校の学年（0＝小学生でない・まだ聞いていない）、paper＝紙の学年（0＝分からない）
  // 前に使った紙の中から、同じ物の番号を返す。used＝[番号]（その子が食べた紙）、all＝{ 番号: fp }
  function find(f, used, all) { return used.filter(function (i) { return all[i] && same(all[i], f); }).pop() || ''; }
  // ---- 裏のAIの判定（中継の toJudge）---- 前の紙と比べて、同じ紙か・この子にはかんたんすぎるかを聞く。渡すのは、紙の問題の字と、前の紙の1回目の正解の割合だけ（名前・端末の番号は入れない）
  // own＝{ 番号: 食べた時刻 }、st＝s.pack.st、packs＝問題のまとまり、srcs＝{ 番号: 印刷された問題の字 }（この端末だけに残す）
  function past(own, st, packs, srcs) {
    return Object.keys(own).sort(function (a, b) { return own[b] - own[a]; }).map(function (id) {
      var k = packs.filter(function (p) { return p.id === id; })[0], z, l; if (!k) return null; z = st[id] || {}; l = Object.keys(z); return { id: id, t: k.t, g: k.g, n: k.n || k.q.length, did: l.length, ok: l.length ? Math.round(l.filter(function (i) { return !z[i].w; }).length / l.length * 100) : -1, src: (srcs[id] || []).slice(0, 20), q: srcs[id] ? [] : k.q.filter(Boolean).slice(0, 6).map(function (x) { return String(x[0]).replace(/《[^》]*》/g, '').slice(0, 40); }) };
    }).filter(Boolean).slice(0, 8);
  }
  // AIの返事を、画面の決まりに変える。同じ紙は1回目から。かんたんすぎる紙は、続いた時だけ（RUN 枚目から）。run＝その前に続けて食べた、かんたんな紙の数
  function verdict(r, run) { return !r ? '' : r.same ? 'same' : r.easy && run + 1 >= RUN ? 'raku' : ''; }
  var RUN = 2;
  // 「53 − 17 は？」「(3) 53-17=」のような、式だけの問題を '53−17' の形にする。ちがえば ''
  function eq(t) { var m = /^\s*(?:[(\[]\d{1,2}[)\]]|[①-⑳]|\d{1,2}[.、:](?!\d))?\s*(\d+)\s*([+\-−–x×*÷\/])\s*(\d+)\s*(?:[=]\s*[□_]?|は)?\s*\??\s*$/i.exec(String(t).replace(/^\s*[①-⑳]/, '').normalize('NFKC')); return m ? +m[1] + ({ '+': '＋', '-': '−', '−': '−', '–': '−', 'x': '×', 'X': '×', '*': '×', '×': '×', '÷': '÷', '/': '÷' })[m[2]] + +m[3] : ''; }
  // ゲームが印刷した紙（dasu.js の「問題を出す」）か。list＝[{ t, l: [[型, 役, 問い, 答え…]] }]、src＝写真に印刷されていた問題。式の6割以上（4つ以上）が同じなら、その紙を返す。答えまで残っている紙だけ
  function mine(list, src) { var f = (src || []).map(eq).filter(Boolean); return (list || []).filter(function (p) { if (!p.l[0] || p.l[0].length < 7) return false; var k = p.l.map(function (x) { return eq(x[2]); }).filter(Boolean), n = k.filter(function (x) { return f.indexOf(x) >= 0; }).length; return n >= 4 && n / k.length >= 0.6 && n / f.length >= 0.6; }).pop() || null; }
  var Hantei = { nita: nita, men: men, tashika: tashika, wari: wari, past: past, verdict: verdict, fp: fp, same: same, easy: easy, find: find, key: key, eq: eq, mine: mine, LOW: LOW };
  if (typeof module !== 'undefined') module.exports = Hantei; else root.Hantei = Hantei;
})(this);
