// 紙の「なおす」で、まちがえた1問の下に出すヒント（授業の絵と言葉を、その問題の数字で）。画面の流れ・保存・点数には触らない
// 本人の相談 2026-12-31：授業のさそいは断られる。→ 授業と呼ばず、直す時に ①どこを見るかの絵 ②そのまま自動で、一の位から答えまで通して いっしょに解く。
// 本人の指摘 2027-01-01：「ヒントを見ている時点でわからないんだから、1の位だけを見て できるって なるわけがない」→ 1つの位だけで切らない・続きのボタンを押させない。AI は使わず、端末の中で すぐ作る
// NaoshiHint.miru(q, a, k) … q＝問い、a＝正しい答え、k＝書いた答え。まちがいの形と、使う部品を返す（合う部品が無い時は null＝今までのヒントのまま）
//   { t: 'hiku'｜'tasu'｜'kake', x, y, z: 答え, kata: まちがいの形, i: 見る位（0＝一の位）, say: 1行の文, jugyou: 同じまちがいが続いた時に出す授業 }
//   kata：gyaku 小さい方から引いた／heru となりから借りた1を へらし忘れた／agaru となりへ送る1を たし忘れた／shirushi たす・ひくの取りちがえ／tashita かけ算の文で 2つの数を たした／hitotsu 1つ分 多い・少ない／kurai ある位の計算ちがい／kazoe そのほかのかけ算
// NaoshiHint.itte(r) … ①の絵（HTML）。答えの数は書かない
// NaoshiHint.zenbu(r) … ②の後の絵。さいごまで書いた筆算・数え終わった皿（答えの数が見える）
// NaoshiHint.tsuzuki(r, 箱, o) … ②。たし算・ひき算は 位の部屋（kurai.js）で 一の位から答えまで、かけ算は 1つ分ずつ、最後の皿は 1つずつ数えて 答えまで。終わったら true（とちゅうで とじたら false）。o＝{ KY, tap, ok, ng, wait(ミリ秒) }
(function (root) {
  'use strict';
  var IRO = ['#d9480f', '#1d8a3c', '#1f6fd0'], RED = '#d3203f', AO = '#1f6fd6', NA = ['1', '10', '100'];
  function han(t) { return String(t == null ? '' : t).normalize('NFKC').replace(/《[^》]*》/g, '').replace(/[−–‐ー]/g, '-').replace(/[✕xX*]/g, '×').replace(/(\d),(?=\d{3})/g, '$1'); }
  function kazu(t) { var l = han(t).match(/\d+/g); return l ? +l[l.length - 1] : null; }   // 「4×3＝7こ」のような式つきは、最後の数
  function d(n, i) { return Math.floor(n / Math.pow(10, i)) % 10; }
  // 借りる位の表。kari[i]＝i の位が となりから借りる、kashi[i]＝i の位が1つ貸している
  function hyou(x, y) { var K = [], S = [0], i, L = String(x).length; for (i = 0; i < L; i++) { K[i] = d(x, i) - S[i] < d(y, i); S[i + 1] = K[i] ? 1 : 0; } return { kari: K, kashi: S }; }
  function okuri(x, y) { var U = [], C = [0], i, L = String(x + y).length; for (i = 0; i < L; i++) { U[i] = d(x, i) + d(y, i) + C[i] > 9; C[i + 1] = U[i] ? 1 : 0; } return { okuru: U, kita: C }; }
  function keta(f, L) { var n = 0; for (var i = 0; i < L; i++) n += f(i) * Math.pow(10, i); return n; }
  function chigau(v, z, L) { for (var i = 0; i < L; i++) if (d(v, i) !== d(z, i)) return i; return L - 1; }
  function shiki(q) { var t = han(q).replace(/\s/g, ''), m = /^\D{0,8}(\d{1,3})([-+])(\d{1,3})(?:は|=|の答えは)?[□?]?$/.exec(t); return m ? { x: +m[1], o: m[2], y: +m[3] } : null; }
  // かけ算の文：「1さらに 4こ … 3さら」「4こずつ … 3さら」だけ。1つ分が どちらか はっきり決まらない文は null
  function bun(q, z) {
    var t = han(q).replace(/\s/g, ''), n, m, one, t2, l = (t.match(/\d+/g) || []).map(Number); m = /(\d+)(こ|個|ひき|匹|まい|枚|ほん|本|にん|人|さつ|冊|円)ずつ/.exec(t); n = /1(さら|皿|はこ|箱|ふくろ|袋|つ|まい|枚|だい|台|れつ|列)(?:の\D{1,8})?に[^\d。]{0,12}(\d+)(こ|個|ひき|匹|まい|枚|ほん|本|にん|人|さつ|冊)/.exec(t);
    one = m ? +m[1] : n ? +n[2] : 0; if (!one) return null; if (l[0] === 1 && l.length === 3) l.shift(); if (l.length !== 2) return null; l.splice(l.indexOf(one), 1); t2 = t.replace((m || n)[0], function (x) { return x.replace(/\d/g, '#'); });   /* 「3まいずつ 3人に」の「3まい」を、いくつ分の方と まちがえない */
    return one > 0 && one < 10 && l[0] > 1 && l[0] < 10 && one * l[0] === z ? { x: one, y: l[0], tani: (m ? m[2] : n[3]), ire: (new RegExp(l[0] + /(さら|皿|はこ|箱|ふくろ|袋|つ|まい|枚|だい|台|れつ|列|人|にん)/.source).exec(t2) || [])[1] || 'つ' } : null;
  }
  function miru(q, a, k) {
    var s = shiki(q), z = kazu(a), v = kazu(k), r, H, L, i; if (z == null || v == null || v === z) return null;
    if (s && s.o === '-' && s.x < 20 && s.y < 10 && s.x % 10 < s.y) return null;   // 13 − 5 の形は、今ある「10のわく」の絵の方で（kurai.js では作らない）
    if (s && s.o === '-' && s.x > 10 && s.x < 1000 && s.x - s.y === z && z >= 0) {
      H = hyou(s.x, s.y); L = String(s.x).length; r = { t: 'hiku', x: s.x, y: s.y, z: z, H: H, jugyou: s.x > 99 ? H.kari[0] ? 'hiku3-2' : 'hiku3-1' : 'kuri' }; var aru = H.kari.indexOf(true);
      if (v === s.x + s.y) { r.kata = 'shirushi'; r.i = 0; r.say = 'この しるしは「ひく」。へらして みよう。'; }
      else if (aru >= 0 && d(v, aru) !== d(z, aru) && v === keta(function (j) { return Math.abs(d(s.x, j) - d(s.y, j)); }, L)) { r.kata = 'gyaku'; r.i = aru; var ue = d(s.x, aru) - H.kashi[aru]; r.say = ue + 'から ' + d(s.y, aru) + 'は ひけない。となりから 10 かりて、ひこう。'; if (!d(s.x, aru + 1) && aru + 2 < L) { r.zero = 1; r.say = 'となりは 0。もう 1つ となりから かりよう。'; } }
      else if (aru >= 0 && keta(function (j) { return (d(s.x, j) - d(s.y, j) + 10) % 10; }, L) % 1000 === v || H.kashi.some(function (b, j) { return b && j < L && v - z === Math.pow(10, j); })) { r.kata = 'heru'; r.i = H.kashi.map(function (b, j) { return b && j < L && d(v, j) !== d(z, j); }).indexOf(true); if (r.i < 0) r.i = aru + 1; r.say = d(s.x, r.i) + 'は、1つ かしたから ' + (d(s.x, r.i) - 1) + 'だよ。'; if (!d(s.x, r.i)) { r.kata = 'kurai'; } }
      else r.kata = 'kurai';
      if (r.kata === 'kurai') { r.i = chigau(v, z, L); r.say = H.kari[r.i] && !kyu(r, r.i) ? NA[r.i] + 'の くらいを もう 1かい。まず 10から ひこう。' : NA[r.i] + 'の くらいを もう 1かい ひいて みよう。'; }
      return r;
    }
    if (s && s.o === '+' && s.x + s.y === z && Math.max(s.x, s.y) > 10 && z < 1000) {
      H = okuri(s.x, s.y); L = String(z).length; r = { t: 'tasu', x: s.x, y: s.y, z: z, H: H, jugyou: '' }; i = H.okuru.indexOf(true);
      if (v === Math.abs(s.x - s.y)) { r.kata = 'shirushi'; r.i = 0; r.say = 'この しるしは「たす」。あわせて みよう。'; }
      else if (i >= 0 && H.kita.some(function (b, j) { return b && z - v === Math.pow(10, j); })) { r.kata = 'agaru'; r.i = chigau(v, z, L) - 1; if (r.i < 0) r.i = i; r.say = '10こ できたら、となりへ 1つ おくろう。'; }
      else { r.kata = 'kurai'; r.i = chigau(v, z, L); r.say = NA[r.i] + 'の くらいを もう 1かい たして みよう。'; }
      return r;
    }
    if (r = bun(q, z)) {
      r.t = 'kake'; r.z = z; r.i = 0; r.jugyou = 'osara'; r.kata = v === r.x + r.y ? 'tashita' : Math.abs(v - z) === r.x ? 'hitotsu' : 'kazoe';
      r.say = (/人|にん/.test(r.ire) ? 'ひとり' : '1' + r.ire) + 'に ' + r.x + r.tani + '。それが ' + r.y + r.ire + '。ぜんぶ 数えよう。'; return r;
    }
    return null;
  }
  // ---- 絵 ----
  function T(x, y, z, t, c) { return '<text x="' + x + '" y="' + y + '" font-size="' + z + '" text-anchor="middle" fill="' + (c || '#2b2340') + '">' + t + '</text>'; }
  function ya(x0, y0, x1, y1, cx, cy, c) { var a = Math.atan2(y1 - cy, x1 - cx), P = function (k, t) { return (x1 - 15 * k * Math.cos(a) - t * Math.sin(a)).toFixed(1) + ' ' + (y1 - 15 * k * Math.sin(a) + t * Math.cos(a)).toFixed(1); }; return '<path d="M' + x0 + ' ' + y0 + 'Q' + cx + ' ' + cy + ' ' + P(.8, 0) + '" fill="none" stroke="' + c + '" stroke-width="5"/><path d="M' + P(0, 0) + 'L' + P(1, 9.5) + 'L' + P(1, -9.5) + 'Z" fill="' + c + '" stroke="' + c + '" stroke-width="2" stroke-linejoin="round"/>'; }
  function hikaru(x, y, w, h) { return '<rect class="now" x="' + (x - w / 2) + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="13" fill="#fff0a8" stroke="#ffb52e" stroke-width="5"/>'; }
  // 0 の位が 10かりて 1つ貸した所は 9 と書く（10から ひく形にしない）
  function kyu(r, i) { return r.H.kari[i] && r.H.kashi[i] && !d(r.x, i); }
  // かりた位の 計算の道すじ（授業 hiku3.js と同じ。本人 2027-01-01「10−8、残り2、4+2、これがわかるように」）：下の数から10へ 青い矢印 → 10を消して 上に のこり → のこりと 上の数を 点線で囲む。x＝位の横の場所、u＝上の数（1つ貸した後）
  function michi(r, i, x, usui) {
    var ks = r.H.kashi[i], u = d(r.x, i) - (ks ? 1 : 0), Y = ks ? 26 : 62, n = 10 - d(r.y, i), o = '<g' + (usui ? ' opacity=".45"' : '') + '>' + ya(x + 22, 188, x + 28, Y - 8, x + 66, (180 + Y) / 2, AO) + '</g>';
    return o + (u ? '<path d="M' + (x - 25) + ' ' + (Y + 3) + 'l50 -34" stroke="' + RED + '" stroke-width="5" stroke-linecap="round"/>' + T(x, Y - 39, 36, n, RED) + '<rect x="' + (x - 34) + '" y="' + (Y - 72) + '" width="68" height="' + (ks ? 118 : 150) + '" rx="13" fill="none" stroke="' + RED + '" stroke-width="4" stroke-dasharray="10 7"/>' : '');
  }
  function hissan(r) {
    var L = String(Math.max(r.x, r.y, r.t === 'tasu' ? r.z : 0)).length, X = function (i) { return 110 + (L - 1 - i) * 100; }, W = 60 + L * 100, o = '', i = r.i, H = r.H, memo = r.kata === 'kurai' && r.t === 'hiku' && H.kari[i] && !kyu(r, i), W2 = W + (memo ? 170 : 0), f, j;
    if (r.kata === 'shirushi') o += hikaru(38, 150, 58, 58);
    if (r.kata === 'gyaku') o += '<rect class="now" x="' + (X(r.zero ? i + 2 : i + 1) - 32) + '" y="82" width="64" height="60" rx="30" fill="none" stroke="' + RED + '" stroke-width="5" stroke-dasharray="10 7"/><g class="in">' + ya(X(r.zero ? i + 2 : i + 1) + 18, 72, X(r.zero ? i + 1 : i) - 30, 46, (X(i) + X(i + 1)) / 2 - (r.zero ? 100 : 0) - 6, 34, RED) + T(X(r.zero ? i + 1 : i), 58, 38, 10, RED) + '</g>';
    if (r.kata === 'heru') o += '<rect class="now" x="' + (X(i) - 27) + '" y="24" width="54" height="46" rx="10" fill="#fff0a8" stroke="#ffb52e" stroke-width="5"/>' + T(X(i), 58, 38, d(r.x, i) - 1, RED) + (i ? '<g opacity=".8">' + ya(X(i) + 34, 48, X(i - 1) - 30, 48, (X(i) + X(i - 1)) / 2, 26, RED) + T(X(i - 1), 58, 38, 10, RED) + '</g>' : '');
    if (r.kata === 'agaru') o += '<g class="in">' + ya(X(i) - 16, 72, X(i + 1) + 26, 48, (X(i) + X(i + 1)) / 2, 30, RED) + '<rect class="now" x="' + (X(i + 1) - 23) + '" y="24" width="46" height="46" rx="10" fill="#fff0a8" stroke="#ffb52e" stroke-width="5"/>' + T(X(i + 1), 59, 34, 1, RED) + '</g>';
    if (r.kata === 'kurai') { o += '<rect x="' + (X(i) - 44) + '" y="' + (memo ? H.kashi[i] ? -52 : -16 : 74) + '" width="88" height="' + (memo ? H.kashi[i] ? 286 : 250 : 160) + '" rx="14" fill="#fff4c2" stroke="#ffb800" stroke-width="5"/>'; if (memo) { f = d(r.x, i) - H.kashi[i]; o += T(X(i), H.kashi[i] ? 26 : 62, 36, 10, RED) + (H.kashi[i] ? T(X(i), 62, 36, f, RED) : '') + '<rect x="' + (W + 4) + '" y="36" width="160" height="' + (f ? 156 : 64) + '" rx="14" fill="#eaf3ff" stroke="' + AO + '" stroke-width="2.5"/>' + T(W + 84, 82, 38, '<tspan fill="' + RED + '">10</tspan> − ' + d(r.y, i)) + (f ? T(W + 84, 128, 28, 'のこり <tspan font-size="38" fill="' + RED + '">' + (10 - d(r.y, i)) + '</tspan>') + T(W + 84, 176, 38, '<tspan fill="' + (H.kashi[i] ? RED : IRO[i]) + '">' + f + '</tspan> ＋ <tspan fill="' + RED + '">' + (10 - d(r.y, i)) + '</tspan>') : ''); } }
    for (j = 0; j < L; j++) { if (j < String(r.x).length) o += T(X(j), 132, 56, d(r.x, j), IRO[j]); if (j < String(r.y).length) o += T(X(j), 200, 56, d(r.y, j)); }
    if (r.kata === 'heru' || memo && H.kashi[i]) o += '<path d="M' + (X(i) - 24) + ' 136l48 -46" stroke="' + RED + '" stroke-width="6" stroke-linecap="round"/>';
    if (r.kata === 'kurai' && r.t === 'hiku' && H.kashi[i] && !memo) o += T(X(i), 62, 36, d(r.x, i) ? d(r.x, i) - 1 : 9, RED) + '<path d="M' + (X(i) - 24) + ' 136l48 -46" stroke="' + RED + '" stroke-width="6" stroke-linecap="round"/>';
    if (memo) o += michi(r, i, X(i));
    if (r.kata === 'gyaku' && !r.zero) o += ya(X(i) + 22, 188, X(i) + 28, 56, X(i) + 66, 126, AO);   // 10と8をつなぐ：まず ここを計算する（本人 2026-12-31）
    f = memo ? H.kashi[i] ? 56 : 20 : 0; return '<svg viewBox="0 ' + -f + ' ' + W2 + ' ' + (236 + f) + '" role="img">' + o + T(38, 196, 46, r.t === 'hiku' ? '−' : '＋') + '<path d="M14 220H' + (W - 6) + '" stroke="#2b2340" stroke-width="5" stroke-linecap="round"/></svg>';
  }
  // かけ算：お皿を ぜんぶ出す。n＝数え終わった皿の数（0＝まだ）。下の数は「ここまで」。最後の皿は、中の玉に つづきの番号を1つずつ付ける。m＝その番号を付け終わった玉の数（ぜんぶ付いたら、皿の下に ぜんぶの数）
  function osara(r, n, m) {
    var o = '', s = 118, c = r.y > 5 ? Math.ceil(r.y / 2) : r.y, R = Math.ceil(r.y / c), W = c * (s + 14) + 14, h = s + 44, i, j, x, y, q = r.x > 6 ? 3 : r.x > 4 ? 3 : r.x > 1 ? 2 : 1, z = q === 3 ? 25 : 32;
    for (i = 0; i < r.y; i++) {
      x = 14 + (i % c) * (s + 14); y = 8 + Math.floor(i / c) * h; var on = n && i === n - 1; o += '<g' + (on ? ' class="in"' : '') + '><ellipse cx="' + (x + s / 2) + '" cy="' + (y + s / 2 + 5) + '" rx="' + s / 2 + '" ry="' + (s / 2 - 5) + '" fill="#b9c3cc"/><ellipse cx="' + (x + s / 2) + '" cy="' + (y + s / 2) + '" rx="' + s / 2 + '" ry="' + (s / 2 - 5) + '" fill="#fff" stroke="' + (on ? '#ff8a1f' : '#9aa6b0') + '" stroke-width="' + (on ? 7 : 3) + '"/>';
      for (j = 0; j < r.x; j++) { var rows = Math.ceil(r.x / q), row = Math.floor(j / q), inr = Math.min(q, r.x - row * q), px = x + s / 2 + (j % q - (inr - 1) / 2) * z, py = y + s / 2 + (row - (rows - 1) / 2) * z; o += '<circle cx="' + px + '" cy="' + py + '" r="' + (z / 2 - 2) + '" fill="url(#nhr)" stroke="#8f1d1d" stroke-width="2"/>'; if (on && i === r.y - 1 && j < m) o += '<text x="' + px + '" y="' + (py + z * .2) + '" font-size="' + z * .56 + '" text-anchor="middle" fill="#fff" stroke="#7a1010" stroke-width="3" paint-order="stroke">' + (r.x * i + j + 1) + '</text>'; }
      if (n && i < n) o += T(x + s / 2, y + s + 30, 34, i === r.y - 1 && m !== r.x ? '' : r.x * (i + 1), '#c2410c'); o += '</g>';
    }
    return '<svg viewBox="0 0 ' + W + ' ' + (R * h + (n ? 0 : -28)) + '" role="img"><defs><radialGradient id="nhr" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#ffc0b0"/><stop offset=".45" stop-color="#ee4b3a"/><stop offset="1" stop-color="#b71c1c"/></radialGradient></defs>' + o + '</svg>';
  }
  // ②が終わった後の絵：筆算を さいごまで書いた形（かりた印・新しい数・答え）。かけ算は 数え終わった皿
  function zenbu(r) {
    if (r.t === 'kake') return osara(r, r.y, r.x); var tasu = r.t === 'tasu', H = r.H, L = String(Math.max(r.x, r.y, r.z)).length, X = function (i) { return 110 + (L - 1 - i) * 100; }, W = 60 + L * 100, o = '', j, n, top = 8;
    for (j = 0; j < L; j++) {
      n = d(r.x, j) - (tasu ? 0 : H.kashi[j]) + (!tasu && H.kari[j] ? 10 : 0); if (j < String(r.x).length) o += T(X(j), 132, 56, d(r.x, j), IRO[j]); if (j < String(r.y).length) o += T(X(j), 200, 56, d(r.y, j)); if (j < String(r.z).length) o += T(X(j), 280, 56, d(r.z, j), IRO[j]);
      if (tasu && H.kita[j]) o += T(X(j), 62, 34, 1, RED); if (!tasu && j < String(r.x).length && n !== d(r.x, j)) o += (!H.kari[j] || H.kashi[j] ? T(X(j), 62, 36, d(r.x, j) ? d(r.x, j) - 1 : 9, RED) : '') + (H.kari[j] && (d(r.x, j) || !H.kashi[j]) ? T(X(j), H.kashi[j] ? 26 : 62, 36, 10, RED) : '') + (!H.kashi[j] ? '' : '<path d="M' + (X(j) - 24) + ' 136l48 -46" stroke="' + RED + '" stroke-width="6" stroke-linecap="round"/>');
      if (!tasu && H.kari[j] && j < String(r.x).length && !kyu(r, j)) { o += michi(r, j, X(j), 1); if (d(r.x, j) - H.kashi[j]) top = Math.max(top, H.kashi[j] ? 52 : 16); }   // 授業と同じ書き方：貸した位は 1へらした数、借りた位は その上に 10
    }
    return '<svg viewBox="0 ' + -top + ' ' + W + ' ' + (292 + top) + '" role="img">' + o + T(38, 196, 46, tasu ? '＋' : '−') + '<path d="M14 220H' + (W - 6) + '" stroke="#2b2340" stroke-width="5" stroke-linecap="round"/></svg>';
  }
  function itte(r) { return r.t === 'kake' ? osara(r, 0) : hissan(r); }
  // r.mita＝答えに つながる所まで見た（位の部屋で1つでも進んだ・かけ算は最後の数まで出た）。見た時点で o.mita を呼ぶ（書く前に閉じても残るように）
  async function tsuzuki(r, box, o) {
    function mi() { if (r.mita) return; r.mita = true; if (o.mita) o.mita(); }
    if (r.t !== 'kake') { var K = root.Kurai; if (!K || !K.plan(r.x, r.t === 'hiku' ? '-' : '+', r.y)) return false; var v = await K.open({ a: r.x, o: r.t === 'hiku' ? '-' : '+', b: r.y, KY: o.KY, owari: '答《こた》えを 書《か》く', tap: o.tap, ok: function () { mi(); o.ok(); }, ng: o.ng }); if (v.done || v.at > 0) mi(); r.kv = { k: { a: r.x, o: r.t === 'hiku' ? '-' : '+', b: r.y }, v: v }; return v.done; }   /* r.kv＝位の部屋で数えた数・つづきの場所。問題の箱（ui.js の quizBox1）が、ふつうのヒントと同じ受け取り方（uke）で引きつぐ */   // 1つでも合った時に その場で残す（答えが見えた後にホームへ もどっても、見た事が残る）
    for (var i = 1; i <= r.y; i++) { box.innerHTML = osara(r, i); o.tap(); await o.wait(i === r.y ? 700 : 1300); if (!box.isConnected) return false; }
    for (i = 1; i <= r.x; i++) { if (i === r.x) mi(); box.innerHTML = osara(r, r.y, i); o.tap(); await o.wait(i === r.x ? 900 : 520); if (!box.isConnected) return false; } o.ok(); return true;
  }
  // ゲームの「なおす」（ui.js の mtFix）で、問題の箱の前に出す札。絵（どこを見るか）を見て「自分で なおす」か、何も押さなければ そのまま自動で「いっしょに」＝答えまで通す（続きのボタンは無い）
  //   o＝{ q 問題の文, KY, tap, ok, ng, wait, hold() 止めている間か, mita() 答えに つながる所まで見た時 }。返す物：true＝いっしょに見た（直した点は 0.5）、false＝自分で（すぐ閉じた時も）
  var CSS = '.mtf+.cmd.cmd.nhc{display:flex;flex-direction:column;align-items:stretch;gap:6px;flex:none;height:auto;max-height:none;color:#2b2340}.mtf:has(+.nhc) .mt-f>div:last-child{display:none}.nhc .nh-c{background:#fffdf6;border:4px solid #4a3a28;border-radius:18px;padding:8px 12px;display:flex;flex-direction:column;gap:2px}.nhc .nh-q{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 16px;font-size:clamp(18px,3.4vmin,28px);font-weight:800;text-align:center;word-break:keep-all}.nhc .nh-s{margin:0;text-align:center;font-weight:800;font-size:clamp(17px,3.2vmin,26px);line-height:1.5;word-break:keep-all}.nhc .nh-e{display:flex;justify-content:center}.nhc .nh-e svg{width:100%;max-height:min(31vh,330px)}.nhc .nh-e text{font-weight:800}.nhc .nh-b{display:grid;grid-template-columns:1fr 1fr;gap:10px}.nhc .nh-b.one{grid-template-columns:1fr}.nhc .nh-b button{position:relative;overflow:hidden;min-height:58px;font-size:20px}.nhc .now{animation:nhn .9s ease-in-out infinite alternate}@keyframes nhn{to{opacity:.55}}@media(max-height:480px) and (orientation:landscape){.nhc .nh-c{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:0 12px;padding:4px 10px}.nhc .nh-e{grid-column:1;grid-row:1/3}.nhc .nh-e svg{max-height:38vh}.nhc .nh-b button{min-height:48px;font-size:17px}}';
  function fuda(cmd, r, o) {
    var d = root.document, c = d.getElementById('nhcss'), B, left = 6000, tm, owa = false, hi = Date.now(); if (!c) { c = d.createElement('style'); c.id = 'nhcss'; c.textContent = CSS; d.head.appendChild(c); } cmd.classList.add('nhc');
    function say(t) { cmd.querySelector('.nh-s').innerHTML = o.KY(t.replace(/数え/g, '数《かぞ》え').replace(/数(?!《)/g, '数《かず》').replace(/書/g, '書《か》').replace(/見/g, '見《み》')).replace(/([。？！])(?=.)/g, '$1<br>'); }
    cmd.innerHTML = '<div class="nh-c"><div class="nh-q"><span>' + o.q + '</span></div><p class="nh-s"></p><div class="nh-e">' + itte(r) + '</div></div><div class="nh-b"><button data-h="0">✏️ 自分で なおす</button><button data-h="1" class="go">👀 いっしょに 見る</button></div>'; say(r.say); B = cmd.querySelector('.nh-b');
    return new Promise(function (ok) {
      function end(v) { owa = true; clearInterval(tm); B.onclick = null; cmd.classList.remove('nhc'); cmd.innerHTML = ''; ok(v); }
      async function miseru() {
        clearInterval(tm); B.onclick = null; var E = cmd.querySelector('.nh-e'); if (r.t !== 'kake') B.style.visibility = 'hidden'; else { B.className = 'nh-b one'; B.innerHTML = '<button data-h="0">✏️ 自分で なおす</button>'; B.onclick = function (e) { if (e.target.closest('button')) { o.tap(); end(!!r.mita); } }; }   // かけ算は 絵が自分で進むので、考えている途中でも 自分で なおすへ もどれる
        if (r.t === 'kake') say(r.x + r.tani + 'ずつ ふえるよ。いっしょに 数えよう。');
        var z = await tsuzuki(r, E, o); if (owa || !cmd.isConnected) return; if (z) E.innerHTML = zenbu(r); say(z ? 'さいごまで 見たね。こたえを 書こう。' : r.mita ? 'まだ とちゅうだよ。つづきは、ヒントで 見られるよ。' : 'こたえを 書こう。');
        B.className = 'nh-b one'; B.innerHTML = '<button data-h="2" class="go">✏️ こたえを かく</button>'; B.style.visibility = ''; B.onclick = function (e) { if (e.target.closest('button')) { o.tap(); end(!!r.mita); } };
      }
      B.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; o.tap(); if (b.dataset.h === '0') return end(false); miseru(); };
      tm = setInterval(function () { var n = Date.now(); if (!cmd.isConnected || !cmd.querySelector('.nh-b')) return clearInterval(tm); if (!o.hold()) left -= Math.min(300, n - hi); hi = n; if (left <= 0) miseru(); }, 100);
    });
  }
  var X = { fuda: fuda, miru: miru, itte: itte, zenbu: zenbu, tsuzuki: tsuzuki };
  if (typeof module !== 'undefined' && module.exports) module.exports = X; else root.NaoshiHint = X;
})(typeof window === 'undefined' ? globalThis : window);
