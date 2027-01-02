// 写真から作った問題（宿題・課題・問題集）。別の枝 claude/asobu-packs の packs.json を読む。画面・記録には触らない（記録は core.js の C.pack…）。
// 読んだ物は端末に残し（IndexedDB の kids_pack）、通信が無い日も使う。形のおかしい問題は、ここで落とす
// 取り込みページ（toru/）で作った問題は、この端末の「mine」に入れ、つないだ端末なら本人のドライブを通してほかの端末にも届く（GitHub には載らない）
// packs.json = { v: 1, packs: [{ id: 'p261226a', d: '2026-12-26', g: 学年, t: '題名', n: 紙に印刷された問題の数（無ければ0）, q: [[問い, 答え, ちがう答え, ちがう答え, 考え方], …] }] }  漢字には《よみ》を付ける
// まとまりに e（q と同じ並びの文字の列）があれば、それが4つめの選択肢。無い物は four() がここで足す（4択：本人 2026-12-28）。q の1問は5つのまま（中継と、前に取りこんだ物が、その形）
(function (root) {
  'use strict';
  var URL = 'https://raw.githubusercontent.com/s-inoue0326/qa/claude/asobu-packs/packs.json', DB = 'kids_pack', LONG = { q: 70, a: 12, how: 60, t: 24 }, G = [], M = [], L = G, raw = '', at = 0, KEEP = 60, OUT = ['t261226e37c8e', 'p261227a', 'p261227b', 't26122749f629', 't991231a11c3a'];   // OUT＝もう出さないまとまり（試した見本・同じ紙から2回作った物・うまく読めていなかった紙。端末に残った写しも、ここで外す）。最後の1つは問題でなく、大人の方の暗証番号（kagi.js の ID）
  function Qz() { return root.Quiz || (typeof require === 'function' ? require('./quiz.js') : null); }
  function len(t) { return String(t).replace(/《[^》]*》/g, '').length; }
  // 1問の形を見る。だめな理由（文）か '' を返す
  function why(x) {
    if (!Array.isArray(x) || x.length !== 5 || x.some(function (t) { return typeof t !== 'string' || !t.trim() || /[<>]/.test(t); })) return '形がちがう';
    var c = x.slice(1, 4); if (c.some(function (t, i) { return c.indexOf(t) !== i; })) return '同じ選択肢がある';
    if (len(x[0]) > LONG.q) return '問いが長い'; if (c.some(function (t) { return len(t) > LONG.a; })) return '選択肢が長い'; return len(x[4]) > LONG.how ? '考え方が長い' : '';
  }
  // どの本の何ページか（本人 12-28）。bk＝{ id, t 短い呼び名, c・c2 表紙の色, s 絵の種類, p 全ページ数 }、pg＝"24" か "24-25"。形がちがえば付けない。本の名前が入るので、公開の packs.json には書かない（端末とドライブだけ）
  var SORT = ['けいさん', 'かんじ', 'ことば', 'さんすう', 'こくご', 'りか', 'しゃかい', 'えいご', 'どうぶつ', 'のりもの', 'ほし', 'はな', 'ひと', 'なし'];
  function book(b) {
    if (!b || !/^b[0-9a-f]{8}$/.test(b.id) || typeof b.t !== 'string') return null; var t = b.t.replace(/[<>]/g, '').trim().slice(0, 14), c = function (x, d) { return /^#[0-9a-f]{6}$/i.test(x) ? x.toLowerCase() : d; }; if (!t) return null;
    var o = { id: b.id, t: t, c: c(b.c, '#4a90d9'), c2: c(b.c2, '#ffd84d'), s: SORT.indexOf(b.s) < 0 ? 'なし' : b.s }; if (b.p >= 1 && b.p <= 999 && b.p % 1 === 0) o.p = b.p; return o;
  }
  function page(t) { var m = String(t == null ? '' : t).normalize('NFKC').replace(/[〜~–—ー−・,]/g, '-').match(/^\s*[pP]?\.?\s*(\d{1,3})(?:\s*-\s*(\d{1,3}))?\s*$/); return m ? m[1] + (m[2] ? '-' + m[2] : '') : ''; }
  // 問いの文の直し。答えがいくつもある問いは「どれ？」と聞く（選ぶ物の中では1つ。quiz.js の many）。日本の字でない「计」が混じる事がある。全角の数（１４・３．０）は半角にそろえる（数を入れるボタンの「.」・答えの形・計算の確かめが、半角の数を見て決まるため）
  function han(t) { var Q = Qz(); return Q && Q.han ? Q.han(t) : t; }
  function naosu(x) { x = x.map(function (t) { return han(t.replace(/计/g, '計')); }); var Q = Qz(); if (Q && Q.many && Q.many(x[0]) && !/どれ|どっち|どちら|えら|選/.test(x[0])) x[0] = x[0].replace(/([はを])\s*[？?]\s*$/, '$1 どれ？'); return x; }
  // 教科 ka と話題 tan（中継が付ける。前の紙・古い中継には無い）。似た内容の島への案内に使う
  var KA = ['kokugo', 'sansu', 'rika', 'shakai', 'seikatsu', 'eigo'], TAN = ['kigou', 'todofuken', 'sekai', 'shokubutsu', 'hoshi', 'kazan'];
  // 読んだ物から、使える問題だけを残す。問題の番号 i は、もとの並びのまま（記録とずれないように）
  function clean(j) {
    var seen = {}; if (!j || j.v !== 1 || !Array.isArray(j.packs)) return null;
    return j.packs.filter(function (p) { var ok = p && OUT.indexOf(p.id) < 0 && /^(p\d{6}[a-z]|t\d{6}[0-9a-f]{6})$/.test(p.id) && !seen[p.id] && /^\d{4}-\d\d-\d\d$/.test(p.d) && p.g >= 1 && p.g <= 6 && typeof p.t === 'string' && p.t && !/[<>]/.test(p.t) && Array.isArray(p.q); if (ok) seen[p.id] = 1; return ok; })
      .map(function (p) { var o = { id: p.id, d: p.d, g: p.g, t: p.t, w: !!p.w, n: +p.n || 0, q: p.q.map(function (x) { if (why(x)) return null; x = naosu(x); return why(x) ? null : x; }) }, b = book(p.bk), g = page(p.pg); if (Array.isArray(p.e) && p.e.length === p.q.length) o.e = p.e.map(function (t) { return typeof t === 'string' && !/[<>]/.test(t) && len(t) <= LONG.a ? han(t.trim()) : ''; }); if (b) o.bk = b; if (g) o.pg = g; kz(o, p.z); if (Array.isArray(p.zu) && p.zu.length === p.q.length) o.zu = p.zu.map(function (t) { return typeof t === 'string' && /^[\d@+\-*\/;]{3,40}$/.test(t) ? t : ''; }); if (Array.isArray(p.fam)) o.fam = p.fam.filter(function (t) { return typeof t === 'string' && t.length < 40; }).slice(0, 140); if (KA.indexOf(p.ka) >= 0) o.ka = p.ka; if (TAN.indexOf(p.tan) >= 0) o.tan = p.tan; if (Array.isArray(p.m) && p.m.length === p.q.length) o.m = p.m.map(function (t) { return typeof t === 'string' ? t.replace(/[<>]/g, '').slice(0, 12) : ''; }); return o; }).filter(function (p) { return p.q.some(Boolean); });
  }
  // 答えが問題の文に書いてある問題を、最後は計算で終わる形に替える（quiz.js の kaite）。替えた印は o.z[番号]。替えられない物は使わない（null）。前に替えた物をもう一度通す時は、付いていた印を引きつぐ
  function kz(o, old) {
    var Q = Qz(), z = {}, n = function (v, t) { return v % 1 === 0 && v > 0 && v <= t; }, w = function (t) { return typeof t === 'string' && t.length < 10 && !/[<>]/.test(t); }; if (!Q || !Q.kaite) return;
    o.q = o.q.map(function (x, i) { var y = x && old && old[i], k; if (y && n(y.hitotsu, 12) && n(y.ikutsu, 9) && [y.ireru, y.mono, y.tani, y.kazoe].every(w)) z[i] = y; k = x && !z[i] && Q.kaite(x); if (!k) return x; if (k.drop || why(k.x)) return null; z[i] = k.z; if (o.e) o.e[i] = k.e; return k.x; }); if (Object.keys(z).length) o.z = z;
  }
  // 「37 ＋ 48 は？」の形なら、計算して答えを確かめる。確かめられない形は null
  function calc(x) {
    var m = x[0].match(/^([\d.\s＋−×÷()（）]+)\s*(?:は？|＝\s*[□？])$/), v; if (!m) return null; var e = m[1].replace(/＋/g, '+').replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/').replace(/（/g, '(').replace(/）/g, ')');
    try { v = Function('return (' + e + ')')(); } catch (er) { return null; } var a = x[1].match(/^(\d+)\s*あまり\s*(\d+)$/), d = e.match(/^\s*(\d+)\s*\/\s*(\d+)\s*$/); if (a) return !!d && +a[1] * +d[2] + +a[2] === +d[1] && +a[2] < +d[2]; return /^[\d.]+$/.test(x[1]) ? Math.abs(v - x[1]) < 1e-9 : null;
  }
  // 読みや漢字を問う問題で、ふりがなが答えを教えてしまわないように、その字に空の《》を付ける（空＝ふりがなを付けない）
  // 読みの問題＝答えが全部かなで、「…の 読みは」「何と 読む」「ひらがなで」の形。「本を 12ページ 読みました」の文章題は入らない
  function hide(x) {
    var KJ = '一-龥々', out = x[0].replace(/「[^」]*」/g, '「」'), y = x.slice(), bare = function (t, in1) { return t.replace(new RegExp('([' + KJ + ']+)(《[^》]*》)?', 'g'), function (m, k) { return !in1 || k.split('').some(function (c) { return in1.indexOf(c) >= 0; }) ? k + '《》' : m; }); };
    if (/^[ぁ-んァ-ヶー・\s]+$/.test(x[1]) && /(読み|よみ)(方|かた|がな)?[\s、]*[はをがでの]|(何|なん|どう)と?[\s、]*(読|よ)(む|み)|ひらがな[\s、]*(で|に)/.test(out)) {
      var near = out.replace(/《[^》]*》/g, '').match(new RegExp('([' + KJ + '][' + KJ + 'ぁ-ん]*?)[\\s、]*[のを][\\s、]*(?:読み|よみ|ひらがな)')), quo = (x[0].replace(/《[^》]*》/g, '').match(/「[^」]*」/g) || []).filter(function (s) { return new RegExp('[' + KJ + ']').test(s); }).pop(), aim = near && !/^漢字/.test(near[1]) ? near[1] : quo;
      if (aim) y[0] = bare(y[0], aim); else if (quo !== undefined || !/「」/.test(out)) y[0] = bare(y[0]);
    } else if (/漢字|かん字/.test(out) && !/[0-9０-９]|画$/.test(x[1])) [1, 2, 3, 5].forEach(function (i) { if (y[i]) y[i] = bare(y[i]); });
    return y;
  }
  // 4つめの選択肢。まとまりの e → 数の答えなら近い数 → ことばの答えなら、同じ聞き方のほかの問題の答え。もう1つの正解になるおそれがある物は足さない（'' ＝3つのまま）
  function four(p, i) {
    var x = p.q[i], Q = Qz(), c = x.slice(1, 4), a = x[1], ok = function (t) { return t && !c.some(function (y) { return y === t || len(y) === len(t) && y.replace(/《[^》]*》/g, '') === t.replace(/《[^》]*》/g, '') || Q && Q.pick(y, t, x[0]); }); }, e = p.e && p.e[i]; if (ok(e)) return e; if (!Q) return '';
    var bare = function (t) { return t.replace(/《[^》]*》/g, ''); }, q = bare(x[0]);
    if (/\d/.test(a)) {
      var N = function (t) { return +(t.match(/\d+(?:\.\d+)?/) || [0])[0]; }, w = Q.dochi && Q.dochi({ q: x[0], a: a, c: c }), m, v, big;
      if (w) { v = w.who.filter(function (t) { return t !== w.who.filter(function (z) { return a.indexOf(z) === 0; })[0]; })[0] || ''; return c.map(function (t) { return v + a.slice(a.search(/\d/)).replace(/\d+(\.\d+)?/, N(t)); }).filter(ok)[0] || ''; }   // どちらが いくつ：ちがう方の名前と、まちがいの数
      if (c.every(function (t) { return /^\d+$/.test(t); }) && (m = /(?:いちばん|いち番|一番|一ばん|1番|1ばん|もっとも|最も)\s*(大きい|おおきい|小さい|ちいさい)/.exec(q))) { big = /大|お/.test(m[1]); if (c.every(function (t) { return big ? N(t) <= N(a) : N(t) >= N(a); })) return [10, 2, 1, 3, 20].map(function (d) { return String(+a + (big ? -d : d)); }).filter(function (t) { return +t > 0 && t.length === a.length && ok(t); })[0] || ''; return ''; }
      if ((m = /^[□▢]\s*([＋−×])\s*[○◯]\s*＝\s*(\d+)/.exec(q)) && (v = a.match(/\d+/g) || []).length === 2) return [[1, 1], [1, 0], [0, 1], [2, 0]].map(function (d) { return [+v[0] + d[0], +v[1] + d[1]]; }).filter(function (p2) { return (m[1] === '＋' ? p2[0] + p2[1] : m[1] === '−' ? p2[0] - p2[1] : p2[0] * p2[1]) !== +m[2]; }).map(function (p2) { var k = 0; return a.replace(/\d+/g, function () { return p2[k++]; }); }).filter(ok)[0] || '';
      if (Q.ichi(q)) return '';   // 点や小数・単位の付いた数の大小：近い数が、本当の正解になってしまう
      if (/[どいず]れ(?!だけ|くらい|ぐらい|ほど)|どちら|どっち|正しい|ただしい|まちがっ|約数|倍数|ぐう数|き数|偶数|奇数|より\s*(大き|おおき|小さ|ちいさ)|以上|以下|未満/.test(q)) return '';
      var cm = /\d,\d{3}/.test(a); if (cm) a = a.replace(/(\d),(?=\d{3})/g, '$1');   // 1,050 は1つの数として近い数を作り、点を付け直す
      var n = a.match(/\d+(?:\.\d+)?/g), l = Q.many(x[0]) ? [] : Q.more(a), hi = /^(1[3-9]|[2-9]\d)(時|じ|月|がつ)/; if (n.length === 1 && /^\d{2,}$/.test(n[0]) && +n[0] > 19) l = [-10, 10].map(function (d) { return +n[0] + d; }).filter(function (v) { return v > 0; }).map(function (v) { return a.replace(n[0], v); }).concat(l);
      if (cm) l = l.map(function (t) { return t.replace(/\d{4,}/g, function (m) { return m.replace(/\B(?=(\d{3})+$)/g, ','); }); });
      return l.filter(function (t) { return ok(t) && !(hi.test(t) && !hi.test(a)) && !(/^[6-9]\d(分|ふん|ぷん|秒|びょう)/.test(t) && /^[1-5]?\d\D/.test(a)); })[0] || '';
    }
    var ask = function (t) { return bare(t).replace(/「[^」]*」/g, '「」').replace(/\s/g, ''); }, aim = function (t) { return (bare(t).match(/「[^」]*」/g) || []).join(); }, kana = function (t) { return /^[ぁ-んァ-ヶー]+$/.test(bare(t)); }, end = function (t) { var m = /[一-龥々]([ぁ-ん]+)$/.exec(bare(t)); return m ? m[1] : ''; }, me = ask(x[0]);
    if (!aim(x[0]) || /仲間|なかま|同じ|おなじ|似た|にた/.test(q)) return ''; for (var k = 1; k < p.q.length; k++) { var y = p.q[(i + k) % p.q.length], b = y && y[1]; if (y && ok(b) && ask(y[0]) === me && aim(y[0]) !== aim(x[0]) && kana(a) === kana(b) && end(a) === end(b) && Math.abs(len(a) - len(b)) < 2 && !/\d/.test(b)) return b; }
    return '';
  }
  // only3＝もとの3つだけで作る（中継の toCheck は、選択肢が3つの問題だけを受け取る）
  // 学校の宿題で、後から読めた別のページと重なった問題は、選ぶ時（gakkou.js の yoi1）に外す。ここでは問題を替えず、考え方だけ、ほかのページの分まで合わせて見る
  function make(p, i, r, only3) {
    var x = p && p.q[i], K; if (!x) return null;
    if (!only3 && p.fam && (K = Gk())) { x = x.slice(); x[4] = K.how(x, fams(p)); }
    var e = only3 ? '' : four(p, i); x = hide(e ? x.concat(e) : x); var c = x.slice(1, 4); if (e) c.push(x[5]); for (var n = c.length - 1; n > 0; n--) { var j = Math.floor(r() * (n + 1)), t = c[n]; c[n] = c[j]; c[j] = t; } var o = { k: p.id + ':' + i, q: x[0], a: x[1], c: c, see: { t: 'how', lines: [x[4]] } }; if (p.zu && p.zu[i]) o.zu = p.zu[i]; if (p.z && p.z[i]) o.kz = Object.assign({ kiku: 'zenbu' }, p.z[i]); return o; }

  // 類題：「37 ＋ 48 は？」の形なら、けた数・くり上がりやくり下がり・あまりの有る無しをそろえて、数だけ変える。作れない形は null（同じ問題をもう一度出す）。記録は、もとの問題の番号に付く
  // 1つの計算を、たし算・ひき算、かけ算・わり算の「組」にする（6×7・7×6・42÷7 は同じ組）。学校の宿題（gakkou.js）で、紙に出た組を出さないため
  function kumi(a, op, b) { var pr = /[×÷]/.test(op), v = op === '＋' || op === '+' ? [a, b, a + b] : op === '×' ? [a, b, a * b] : op === '÷' ? a % b || !b ? null : [b, a / b, a] : [b, a - b, a]; return v ? (pr ? '×' : '+') + Math.min(v[0], v[1]) + ',' + Math.max(v[0], v[1]) + ',' + v[2] : '÷' + a + ',' + b; }
  // 学校の宿題（fam の付いた まとまり）で出してはいけない組と言葉。同じ頃（7日のうち）に撮った、ほかのページの分も合わせる。ふつうの紙は空
  function fams(p) { if (!p || !p.fam) return []; var f = p.fam.slice(), t = p.d ? Date.parse(p.d) : Date.now(); L.forEach(function (x) { if (x !== p && x.fam && Math.abs(Date.parse(x.d) - t) < 8 * 864e5) f = f.concat(x.fam); }); return f; }
  function Gk() { return typeof module !== 'undefined' ? require('./gakkou.js') : root.Gakkou; }
  function hit(p, x) { if (!p.fam) return false; var f = fams(p), K = Gk(); return !!K && f.length > 0 && K.hit(x, f); }
  // 学校の宿題では、紙に出た組を使わない。九九の全部のように、同じ大きさの組が残っていない時は、少しだけ先の数（10〜12をかける・商が10〜12・十の位を足す）にし、そこからは広げない
  function like(p, i, r) {
    var x = p && p.q[i], m = x && calc(x) === true && x[0].match(/^(\d+)(\s*)([＋−×÷])(\s*)(\d+)(\s*(?:は？|＝\s*[□？]))$/); if (!m) return null;
    var A = +m[1], B = +m[5], op = m[3], am = x[1].match(/^(\d+)(\s*あまり\s*)(\d+)$/), a, b, v, w, t, l = function (n) { return String(n).length; }, any = function (n) { var lo = l(n) < 2 ? 2 : Math.pow(10, l(n) - 1); return lo + Math.floor(r() * (Math.pow(10, l(n)) - lo)); }, up = function (c, d) { for (var o = '', k = 0; c || d || k; c = Math.floor(c / 10), d = Math.floor(d / 10)) { k = op === '＋' ? c % 10 + d % 10 + k > 9 ? 1 : 0 : c % 10 - d % 10 - k < 0 ? 1 : 0; o += k; } return o; };
    var F = p.fam && fams(p), zero = F && op === '÷' && A < B && B < 10 && (am || !A);   // 0÷5 は 0÷ほかの数、8÷9（商が0）は 商が0の形のまま
    if (l(A) > 4 || l(B) > 4 || op === '÷' && (!B || A < B && !zero)) return null; var n9 = function () { return 2 + Math.floor(r() * 8); }, n12 = function () { return 10 + Math.floor(r() * 3); }, on = function (n) { return n > 9 && n < 13; }, C1 = Math.floor(A / B), saki = F && (op === '×' ? A < 10 && on(B) || B < 10 && on(A) : op === '÷' && B < 10 && on(C1)), z;
    for (t = 0; t < (F ? 600 : 400); t++) {
      b = any(B); a = op === '÷' ? any(Math.floor(A / B)) * b + (am && +am[3] ? 1 + Math.floor(r() * (b - 1)) : 0) : any(A); z = saki || t >= 400; if (zero) { b = t < 400 || A ? n9() : n12(); a = A ? 1 + Math.floor(r() * (b - 1)) : 0; } else if (z && op === '×') { a = n9(); b = n12(); if (A > 9 && B < 10) { var sw = a; a = b; b = sw; } } else if (z && op === '÷') { b = saki ? n9() : B; a = b * n12() + (am && +am[3] ? 1 + Math.floor(r() * (b - 1)) : 0); } else if (z) { b = B; a = A + 10 * (1 + Math.floor(r() * 2)); }
      if (op === '−' && a <= b || !z && (l(a) !== l(A) || (op === '＋' || op === '−') && up(a, b) !== up(A, B) || F && op === '−' && A < 20 && B < 10 && a > 19) || a === A && b === B || F && F.indexOf(kumi(a, op, b)) >= 0) continue;
      v = op === '＋' ? a + b : op === '−' ? a - b : op === '×' ? a * b : Math.floor(a / b); w = a % b; break;
    }
    if (v == null) return null; var ans = function (q, s) { return am ? q + am[2] + s : String(q); }, c = [ans(v, w)], cand = am ? [[v + 1, w], [v - 1, w], [v, w + 1], [v, w - 1], [v + 2, w]] : op === '×' ? [[v + b], [v - b], [v + a], [v + 10], [v - 10]] : op === '÷' ? [[v + 1], [v - 1], [v + 2], [v + 3]] : [[v + 10], [v - 10], [v + 1], [v - 1], [v + 2]];
    while (c.length < 4 && cand.length) { var y = cand.splice(Math.floor(r() * cand.length), 1)[0]; if (y[0] < 0 || am && (y[1] < 0 || y[1] >= b) || c.indexOf(ans(y[0], y[1])) >= 0) continue; c.push(ans(y[0], y[1])); }
    if (c.length < 3) return null; for (var n = c.length - 1; n > 0; n--) { var j = Math.floor(r() * (n + 1)); t = c[n]; c[n] = c[j]; c[j] = t; }
    return { k: p.id + ':' + i, like: 1, q: a + m[2] + op + m[4] + b + m[6], a: ans(v, w), c: c, see: { t: 'how', lines: [a + ' ' + op + ' ' + b + ' ＝ ' + ans(v, w)] } };
  }

  // 筆算を書いた方がよい計算か：2けたどうし・3けたと1けた から（けたを合わせて4つ以上）。式だけの問題を見る（文章題は、どう計算するかが決められないので見ない）
  function hissan(x) { var m = String(x && x.q).replace(/《[^》]*》/g, '').replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); }).match(/^\s*(?:(?:筆算|計算)[^\d]*)?(\d+)\s*[＋−－×÷+\-]\s*(\d+)\s*(?:(?:は|＝|=)\s*[□？?]?|[をの]\s*(?:筆算|計算|答え)[^\d]*)?\s*$/); return !!m && m[1].length + m[2].length >= 4; }
  // 同じ計算の、1けたのやさしい問題（遊ぶ前のやり直しの最後）。式でない問題は null
  function easy(x, r, p) {
    var m = String(x.q).match(/^(\d+)(\s*)([＋−×÷])(\s*)(\d+)(\s*(?:は？|＝\s*[□？]))$/), n = function (a, b) { return a + Math.floor(r() * (b - a + 1)); }, a, b, v, c = []; if (!m) return null;
    if (m[3] === '＋') { a = n(1, 5); b = n(1, 4); v = a + b; } else if (m[3] === '−') { b = n(1, 4); v = n(1, 5); a = b + v; } else { a = n(2, 5); b = n(2, 3); v = a * b; if (m[3] === '÷') { v = a; a = v * b; } }
    if (p && p.fam) { var F = fams(p), t = 0, op = m[3]; while (F.indexOf(kumi(a, op, b)) >= 0) { if (++t > 60) return null; b = n(1, 5); if (op === '＋') { a = t < 20 ? n(1, 5) : 10; v = a + b; } else if (op === '−') { a = t < 20 ? b + n(1, 5) : 10 + b; v = a - b; } else { v = t < 20 ? n(2, 5) : 10; b++; a = op === '×' ? b : v * b; if (op === '×') { b = v; v = a * b; } } } }   // 学校の宿題に出た組は使わず、無くなったら 10 を使う
    [v - 1, v + 1, v + 2, v + 3].forEach(function (k) { if (k > 0 && c.length < 3) c.push(String(k)); }); c.splice(Math.floor(r() * 4), 0, String(v)); return { k: x.k, like: 1, q: a + m[2] + m[3] + m[4] + b + m[6], a: String(v), c: c, see: { t: 'how', lines: [a + ' ' + m[3] + ' ' + b + ' ＝ ' + v] } };
  }

  // 元の計算の一部だけの、小さい問題（遊ぶ前のやり直しの2回目。本人 2026-12-30）：66×17 → 66×7、467×9 → 67×9、47＋38 → 7＋8、72−38 → 12−8。分けられない式（わり算・九九・11の倍数の一部など）は null
  // bu＝一部だけの印。合っても、元の問題は「できた」に数えない（core.js の packDone・kiroku.js）
  function part(x, p, r) {
    var m = String(x && x.q).match(/^(\d+)(\s*)([＋−×])(\s*)(\d+)(\s*(?:は？|＝\s*[□？]))$/), a, b, op, n, v, c = [], w, F; if (!m) return null; a = +m[1]; b = +m[5]; op = m[3];
    var top = function (n) { return Math.pow(10, String(n).length - 1); }, ds = function (n) { return String(n).split('').reverse().map(Number).filter(function (d) { return d > 1; })[0]; };
    if (op === '×') {
      if (a > 9 && b > 9) { if (ds(b)) b = ds(b); else if (ds(a)) a = ds(a); else return null; }   // 2けたどうし：片方を、一の位（0か1なら次の位）だけにする
      else if (a > 9) a = a % top(a) > 1 ? a % top(a) : Math.floor(a / top(a)); else if (b > 9) b = b % top(b) > 1 ? b % top(b) : Math.floor(b / top(b)); else return null;
      if (a < 2 || b < 2) return null; v = a * b; w = [b, a, 10];
    } else {
      n = top(Math.max(a, b)); if (n < 10) return null; a %= n; b %= n; if (op === '−' && a < b) a += n; if (a < 1 || b < 1 || a === b && op === '−' || a === +m[1] && b === +m[5]) return null;   // 上の位を取る。引けない時は、借りてきた形（12−8）
      v = op === '＋' ? a + b : a - b; w = [1, 10, 2];
    }
    F = p && p.fam ? fams(p) : []; if (F.indexOf(kumi(a, op, b)) >= 0) return null;   // 学校の宿題に出た組は使わない
    // 選ぶ形の札：答えより小さい札の数（0〜3）も、並びも、毎回ばらばら（何番目に大きいかで当てられないように）
    r = r || Math.random; var lo = [], hi = [], pick = function (t, g) { for (var j = 0, k; j < w.length + 6 && t.length < 3; j++) { k = v + g * (j < w.length ? w[j] : j - w.length + 3); if (k > 0 && t.indexOf(String(k)) < 0) t.push(String(k)); } }; pick(lo, -1); pick(hi, 1);
    n = Math.min(lo.length, Math.floor(r() * 4)); c = lo.slice(0, n).concat(hi.slice(0, 3 - n), String(v)); for (n = c.length - 1; n > 0; n--) { var j = Math.floor(r() * (n + 1)), t = c[n]; c[n] = c[j]; c[j] = t; }
    return { k: x.k, like: 1, bu: 1, q: a + m[2] + op + m[4] + b + m[6], a: String(v), c: c, see: { t: 'how', lines: [a + ' ' + op + ' ' + b + ' ＝ ' + v] } };
  }

  function db(mode, f) {
    return new Promise(function (ok, ng) {
      var q = indexedDB.open(DB, 1); q.onupgradeneeded = function () { q.result.createObjectStore('p'); }; q.onerror = function () { ng(q.error); };
      q.onsuccess = function () { var d = q.result, t = d.transaction('p', mode), r = f(t.objectStore('p')); t.oncomplete = function () { d.close(); ok(r.result); }; t.onerror = t.onabort = function () { d.close(); ng(t.error); }; };
    });
  }
  function take(t) { var l = null; try { l = clean(JSON.parse(t)); } catch (e) {} if (!l) return false; G = l; raw = t; mix(); return true; }
  // 小さい子に届いた紙（親のリモコンから。yomikomi.js の chii）：字の問題は持たず、「どの種類の、どの段か」だけ。題が chi5:種類:段。宿題の並び（L）には絶対に入れない＝どの子にも字の問題として出ない
  var CH = [], HT = [], CHI = /^chi5:(ten|musubi|meiro|kazu|onaji|kotoba):(\d)$/;
  // 1冊を少しずつ届けた紙（toru/hon.js）：日付の所に「9・1日のページ数・本の番号2けた-ページ4けた」を入れて送る（中継を変えずに、順番と1日の量を運ぶため）。ここで、ふつうの日付（番号の年月日）と hon＝{ b 本, n 1日のページ数, i 何ページ目 } に直す
  var HON = /^9([1-9])(\d\d)-(\d\d)-(\d\d)$/;
  function hon(p) { var m = HON.exec(p.d); return m ? Object.assign({}, p, { d: '20' + p.id.slice(1, 7).replace(/(..)(..)(..)/, '$1-$2-$3'), hon: { b: m[2], n: +m[1], i: +(m[3] + m[4]) } }) : p; }
  function mix() { var l = G.concat(M).map(hon); L = l.filter(function (p) { return !/^chi\d/.test(p.t); }); HT = l.filter(function (p) { return /^chi5:hon:/.test(p.t); }); CH = l.filter(function (p) { return CHI.test(p.t); }).map(function (p) { var m = CHI.exec(p.t); return { id: p.id, d: p.d, k: m[1], lv: +m[2], i: p.hon ? p.hon.i : 0 }; }).sort(function (a, b) { return a.i || b.i ? a.i - b.i : a.d !== b.d ? (a.d < b.d ? 1 : -1) : a.id < b.id ? 1 : -1; }); }
  // ---- 取り込みページで作った分。mine＝{ v: 1, packs, sent: { 番号: 1 } }（sent＝ドライブに送ってある、またはそこから来た） ----
  function rd(k) { return db('readonly', function (s) { return s.get(k); }); }
  function wr(k, v) { return db('readwrite', function (s) { return s.put(v, k); }); }
  var REV = '';                                    // 前に確かめた物と同じなら、確かめ直さない（20秒ごとに来るので、紙が何百枚もあると古い iPad で引っかかる）
  function own() { return rd('mine').then(function (o) { o = o && o.v === 1 ? o : { v: 1, packs: [], sent: {} }; var r = o.rev ? o.rev + o.packs.length : ''; if (r && r === REV) return o; REV = r; M = clean(o) || []; mix(); return o; }); }
  function put(f) {                                // 読んで→変えて→書く、を1つの取引でする（2つの画面が同時に書いても消えない）
    var out; return db('readwrite', function (s) { var q = s.get('mine'); q.onsuccess = function () { var o = q.result && q.result.v === 1 ? q.result : { v: 1, packs: [], sent: {} }, d = new Date(Date.now() - KEEP * 864e5).toISOString().slice(0, 10); f(o); o.packs = o.packs.filter(function (p) { if (okuri(p) && !o.sent[p.id]) return true; return HON.test(p.d) ? Date.parse(hon(p).d) > Date.now() - 300 * 864e5 : p.d >= d; }); o.rev = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); s.put(o, 'mine'); out = o; }; return q; }).then(function () { REV = out.rev + out.packs.length; M = clean(out) || []; mix(); return out; });
  }
  function add(l, sent) { return put(function (o) { [].concat(l).forEach(function (p) { if (!o.packs.some(function (x) { return x.id === p.id; })) o.packs.push(p); if (sent) o.sent[p.id] = 1; }); }); }
  // 知っている本。表紙を撮った物（books）と、届いたまとまりに付いている物。新しく使った順
  async function books() { var l = [], put = function (b) { b = book(b); if (b && !l.some(function (x) { return x.id === b.id; })) l.push(b); }, k = await rd('books').catch(function () {}) || []; await own().catch(function () {}); M.slice().sort(function (a, b) { return a.d < b.d ? 1 : -1; }).forEach(function (p) { if (p.bk) put(p.bk); }); k.slice().reverse().forEach(put); return l.slice(0, 12); }
  async function addBook(b) { b = book(b); if (!b) return null; var k = (await rd('books').catch(function () {}) || []).filter(function (x) { return x.id !== b.id; }); k.push(b); await wr('books', k.slice(-30)); return b; }
  function setBook(id, b) { b = book(b); return put(function (o) { o.packs.forEach(function (p) { if (p.id === id) { if (b) p.bk = b; else delete p.bk; } }); }); }
  // ---- 大人が届けた紙を、必ず全部届ける（2027-01-02、Astra3 の指摘）----
  // 中継の一覧は60こまで（README）。1度に80ページ送ると、古い方が一覧から落ちて、iPadが番号を知らないまま届かない。中継は変えず、送る側と受ける側だけで確かめる
  //   送る側：まだ だれも受け取っていない紙は、1度に ZEN こ（1人分は IMA こ）まで。残りは この端末に置いたまま（消さない・読み直さない）、受け取りを見てから続きを送る
  //   受ける側：送る側が「受け取りを ください」（題 chi5:tano）を出していれば、持っている紙の番号を書いた「受け取り」（題 chi5:uke）を、紙と同じ道（toSave）で返す。中身が変わった時だけ
  //   一覧から落ちたのに受け取りの無い紙は、新しい番号で送り直す（番号の新しい順でも、送った順でも、一覧の上に来る）。受ける側は、中身が同じ紙を2つ入れない（had）
  //   題が chi5: なので、この仕組みを知らない版でも、宿題としては出ない（mix が外す）
  // mine の oku＝{ 番号: { at 送った時, n 送った回数, i 今の番号, l: [使った番号], u だれかが受け取った } }、had＝{ 同じ中身で入れなかった番号: 持っている番号 }、tano＝{ i 番号, at }、dai＝分けて送った時、sig＝前に返した受け取りの印
  var IMA = 32, ZEN = 44, TANO = 20, MATA = 36e5;
  function okuri(p) { return !p.w && /^t/.test(p.id) && !/^chi5:(hon|uke|tano)(:|$)/.test(p.t); }   // 大人が届けた紙（子どもが自分で撮った紙 w・本の登録・下の2つは ちがう）
  function mato(p) { return /^chi\d/.test(p.t) ? 1 : 1 << p.g; }   // だれの分か：5歳＝1、小学生＝学年の印
  function atara() { var d = new Date(), z = function (n) { return ('0' + n).slice(-2); }; return 't' + z(d.getFullYear() % 100) + z(d.getMonth() + 1) + z(d.getDate()) + Array.from(crypto.getRandomValues(new Uint8Array(3)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function kyou() { var d = new Date(), z = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }
  // 受け取りの紙。1問に番号を12こ（選択肢は12字まで・同じ物は置けない、という紙の決まりに合わせる）。はじめの1問は、端末・時こく・だれの分か
  function ukeMake(dev, g, l, at) {
    var q = [['うけとりの しるし', dev, 'j' + at.toString(36), 'g' + g.toString(36), '-']], i, a; l = l.slice(-348).map(function (x) { return x.slice(1); });
    for (i = 0; i < l.length; i += 12) { a = l.slice(i, i + 12); q.push([a.slice(0, 5).join(' '), a[5] || 'x1', a[6] || 'x2', a[7] || 'x3', a.slice(8).join(' ') || '-']); } return { id: atara(), d: kyou(), g: 1, t: 'chi5:uke', n: 1, q: q };
  }
  // 届いている受け取りを、端末ごとに いちばん新しい1つだけ読む
  function ukes(o) {
    var D = {}; o.packs.forEach(function (p) { if (p.t !== 'chi5:uke' || !p.q[0]) return; var h = p.q[0], v = { dev: h[1], at: parseInt(h[2].slice(1), 36) || 0, g: parseInt(h[3].slice(1), 36) || 0, l: {} }; if (D[v.dev] && D[v.dev].at >= v.at) return;
      p.q.slice(1).forEach(function (x) { if (x) (x.join(' ').match(/\d{6}[0-9a-f]{6}/g) || []).forEach(function (i) { v.l['t' + i] = 1; }); }); D[v.dev] = v; }); return Object.keys(D).map(function (k) { return D[k]; });
  }
  // 次に送る物を決める。list＝中継の今の一覧。返事：send 送る紙・mada まだ送れずに待つ紙・uke 送ったが まだ だれも受け取っていない紙・tano 受け取りを頼むか
  // me＝この端末。自分の受け取りは数えない（自分は もちろん全部持っている）
  function kime(o, list, now, me) {
    var D = ukes(o).filter(function (v) { return v.dev !== me; }), O = o.oku = o.oku || {}, wait = [], again = [], fly = 0, T = {}, r = { send: [], mada: [], uke: 0, tano: false };
    o.packs.forEach(function (p) {
      if (!okuri(p)) return; var e = O[p.id], k = mato(p), ok; if (!e || !e.n) { if (!o.sent[p.id]) wait.push(p); return; } ok = function (v) { return e.l.some(function (i) { return v.l[i]; }); }; if (D.some(ok)) e.u = 1;
      var tari = D.some(function (v) { return v.g & k && !ok(v) && v.at > e.at + 6e5; });   // tari＝その子のいる端末が、送った後に開いたのに、まだ持っていない
      if (D.length && list.indexOf(e.i) < 0 && now - e.at > MATA * e.n * e.n && (!e.u || tari)) again.push(p); if (!e.u && (D.length || now - e.at < 864e5)) {   // 受け取りが まだ1度も来た事が無い間（iPadを開いていない・中継が受け取りを通さない）は、1日たった分を数えず、次の日に続きを送る。落ちた分は、受け取りが来てから送り直す
        fly++; T[k] = (T[k] || 0) + 1; }
    });
    again.slice(0, 10).forEach(function (p) { r.send.push(p); });
    wait.forEach(function (p) { var k = mato(p); if (fly >= ZEN || (T[k] || 0) >= IMA) return r.mada.push(p); fly++; T[k] = (T[k] || 0) + 1; r.send.push(p); });
    r.uke = fly; if (r.mada.length) o.dai = now; r.tano = (r.mada.length > 0 || fly >= TANO || now - (o.dai || 0) < 45 * 864e5) && !(o.tano && (list.indexOf(o.tano.i) >= 0 || now - o.tano.at < MATA)); return r;
  }
  // 1枚送る。送り直しは新しい番号で。番号は、送る前に書いておく（送った直後に閉じても、自分の紙として入れ直さない）
  function okuru1(H, p) {
    if (!okuri(p)) return H.call('toSave', [p]).then(function () { return put(function (x) { x.sent[p.id] = 1; }); }); var i = p.id;
    return put(function (x) { var O = x.oku = x.oku || {}, e = O[p.id]; if (e && e.l.length) { i = e.yo || (e.yo = atara()); if (e.l.indexOf(i) < 0) e.l.push(i); } else O[p.id] = O[p.id] || { at: 0, n: 0, i: i, l: [] }; })
      .then(function () { return H.call('toSave', [i === p.id ? p : Object.assign({}, p, { id: i }, /^chi\d/.test(p.t) ? { q: [p.q[0].slice(0, 4).concat('もと ' + p.id)] } : null)]); }).then(function () { return put(function (x) { var e = x.oku[p.id]; x.sent[p.id] = 1; e.at = Date.now(); e.n++; e.i = i; delete e.yo; if (e.l.indexOf(i) < 0) e.l.push(i); }); });
  }
  // 同じ紙か（a＝持っている紙、b＝届いた紙）。5歳の紙は、種類と段だけで中身がどれも同じなので、送り直しに書いてある「もとの番号」で見る（2ページ目を、同じ紙と まちがえて捨てないように）
  function moto(p) { var m = /^もと (t\d{6}[0-9a-f]{6})$/.exec(p.q[0] && p.q[0][4] || ''); return m ? m[1] : p.id; }
  function onaji(a, b) { if (/^chi\d/.test(b.t)) return /^chi\d/.test(a.t) && moto(a) === moto(b); return a.g === b.g && a.t === b.t && a.d === b.d && JSON.stringify(a.q) === JSON.stringify(b.q); }
  // 届いた紙を入れる。中身が同じ大人の紙をもう持っていれば入れず、番号だけ覚える
  function ireru(l) { return put(function (o) { var H = o.had = o.had || {}; l.forEach(function (p) { if (o.packs.some(function (x) { return x.id === p.id; })) return; var z = okuri(p) && o.packs.filter(function (x) { return okuri(x) && onaji(x, p); })[0]; if (z) { H[p.id] = z.id; return; } o.packs.push(p); o.sent[p.id] = 1; }); }); }
  function shitteru(o) { var k = Object.assign({}, o.had); o.packs.forEach(function (p) { k[p.id] = 1; }); Object.keys(o.oku || {}).forEach(function (i) { o.oku[i].l.forEach(function (j) { k[j] = 1; }); }); if (o.tano) k[o.tano.i] = 1; (o.my || []).forEach(function (i) { k[i] = 1; }); return k; }
  // ほかの端末と合わせる。つないでいない端末では何もしない。返事：up 送った数・down 受け取った数・mada まだ送らずに待っている紙・uke 受け取りを待っている紙
  // 受け取る → 受け取りを返す → 送る、の順。どこで閉じても、次に開いた時に続きから（1枚ずつ書き残す）。2つの画面で同時には動かさない
  function sync() { var L = root.navigator && root.navigator.locks; return L ? L.request('kids_pack_sync', sync1) : sync1(); }
  async function sync1() {
    var H = root.Hikae, c = H && await H.cred(), o, a, ids, i, l, up = 0, down = 0, K = root.Kagi, r, g, me, sig; if (!c) return null; me = H.me ? (await H.me()).id : '';
    a = await H.call('toList', []); o = await own(); if (K && a.indexOf(K.ID) >= 0 && K.old()) H.call('toGet', [[K.ID]]).then(function (l) { if (l && l[0]) K.take(l[0].kagi); }).catch(function () {});   // 大人の方の暗証番号（kagi.js）も、同じ道で届く
    l = shitteru(o); ids = a.filter(function (i) { return OUT.indexOf(i) < 0 && !l[i]; }); for (i = 0; i < ids.length; i += 10) { l = clean({ v: 1, packs: await H.call('toGet', [ids.slice(i, i + 10)]) }) || []; down += l.length; if (l.length) o = await ireru(l); }
    // 受け取りを返す（お子さんの記録がある端末だけ。Pack.dare は ui.js が入れる）
    if (Pack.dare && o.packs.some(function (p) { return p.t === 'chi5:tano'; }) && (g = await Pack.dare())) {
      l = Object.keys(o.had || {}); l = o.packs.filter(okuri).map(function (p) { return p.id; }).concat(l); sig = me + g + '|' + l.length + '|' + l.slice(-1); if (l.length && sig !== o.sig) try { i = ukeMake(me, g, l, Date.now()); await H.call('toSave', [i]); await put(function (x) { x.sig = sig; x.sent[i.id] = 1; x.packs = x.packs.filter(function (p) { return !(p.t === 'chi5:uke' && p.q[0] && p.q[0][1] === me); }).concat([i]); x.my = (x.my || []).concat([i.id]).slice(-60); }); } catch (e) { console.error(e); }
    }
    for (o = await own(), l = o.packs, i = 0; i < l.length; i++) if (!o.sent[l[i].id] && !okuri(l[i])) { await okuru1(H, l[i]); up++; }
    await put(function (x) { r = kime(x, a, Date.now(), me); }); for (i = 0; i < r.send.length; i++) { await okuru1(H, r.send[i]); up++; }
    if (r.tano) try { i = { id: atara(), d: kyou(), g: 1, t: 'chi5:tano', n: 1, q: [['1と 2では、大きいのは どれ？', '2', '1', '0', '受け取りの しるしを ください。']] }; await H.call('toSave', [i]); await put(function (x) { x.tano = { i: i.id, at: Date.now() }; }); } catch (e) { console.error(e); }   // しるしが送れなくても、紙は もう届いている
    try { if (r.mada.length || r.uke >= TANO) localStorage.setItem('toru_oku', String(r.mada.length || 0)); else localStorage.removeItem('toru_oku'); } catch (e) {}   // 親のリモコンが、続きがあるかを見る印（enkaku/pdf.js）
    return { up: up, down: down, mada: r.mada.length, uke: r.uke };
  }
  // 端末の写し→ネットの順に読む。ページは待たない。中身が変わったら tell を呼ぶ。5分以内は読み直さない
  function load(tell) {
    if (Date.now() - at < 300000) return own().then(tell, function () {}); at = Date.now();
    (function w(n) { if (root.Hikae) sync().then(function (r) { if (r && r.down) tell(); }).catch(function () {}); else if (n) setTimeout(function () { w(n - 1); }, 1000); })(8);   // 控えの部品（hikae.js）は後から読まれる
    return own().then(function (o) { if (o.packs.length) tell(); }).catch(function () {}).then(function () { return raw ? 0 : rd('main').then(function (t) { if (t && !raw && take(t)) tell(); }).catch(function () {}); }).then(function () { return fetch(URL, { cache: 'no-cache' }); })
      .then(function (r) { if (!r.ok) throw new Error('packs ' + r.status); return r.text(); }).then(function (t) { if (t !== raw && take(t)) { tell(); return wr('main', t); } }).catch(function () { at = 0; });
  }
  var Pack = { out: function (id) { return OUT.indexOf(id) >= 0; }, load: load, clean: clean, why: why, make: make, like: like, hit: hit, fams: fams, kumi: kumi, easy: easy, part: part, hissan: hissan, hide: hide, all: function () { return L; }, chi: function () { return CH; }, hons: function () { return HT; }, set: function (j) { G = clean(j) || []; mix(); }, len: len, LONG: LONG, calc: calc, add: add, book: book, page: page, SORT: SORT, books: books, addBook: addBook, setBook: setBook, sync: sync, okuri: { kime: kime, ukes: ukes, ukeMake: ukeMake, IMA: IMA, ZEN: ZEN }, dare: null, own: own, get: rd, put: wr, mod: function (k, f) { var out; return db('readwrite', function (s) { var q = s.get(k); q.onsuccess = function () { out = f(q.result); s.put(out, k); }; return q; }).then(function () { return out; }); }, del: function (k) { return db('readwrite', function (s) { return s.delete(k); }); } };
  if (typeof module !== 'undefined') module.exports = Pack; else root.Pack = Pack;
})(this);
