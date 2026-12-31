// 学校の宿題（紙に書いて、学校へ出す物）の決まりと、その画面の部品（本人 2026-12-29）。取り込みページ（toru/）とあそぶページ（ui.js）の両方で使う
// 流れ：紙に全部書く → 撮る → 太陽神が食べる → にた問題を q 問だけ → 次の日と1週間後に1問ずつ。撮る・食べる・解くは、ほかの紙と同じ仕組みで、ちがうのは「出す問題の数」と「おしまいの画面」だけ
// 宿題の答えは見せない（出すのは、にた問題だけ）。数字と育つ子は、下の K の1か所（q＝にた問題の数、more＝2枚目からの1枚ごとの数、next・week＝何日後にもう1問か、grow＝姿が変わる日の数、kid・name＝育つ子。専用の子ができたら替える）
// s.gk = { n: 宿題をした日の数（育つ子の育ち）, d: 最後に育った日, h: [{ d: 食べた日, l: [まとまりの番号], q: { 番号: [出す問題] }, r: [次の日の分, 1週間後の分]（{ d, k }）, e: 解き終わった }] }
(function (root) {
  'use strict';
  var node = typeof module !== 'undefined', K = { q: 3, more: 1, next: 1, week: 7, grow: [5, 25], kid: 'k084', name: 'ノミミ' };
  function no(d) { return Math.floor(Date.parse(d + 'T00:00:00Z') / 864e5); }
  function box(s) { return s.gk = s.gk || { n: 0, d: '', h: [] }; }
  function of(s, id) { return ((s.gk || {}).h || []).filter(function (g) { return g.l.indexOf(id) >= 0; })[0] || null; }   // この紙が入っている宿題。学校の宿題でなければ null
  function red(s, id) { var g = of(s, id); return !!(g && g.R && g.R[id]); }
  function st(s, id, i) { return ((s.pack && s.pack.st || {})[id] || {})[i]; }
  function live(p) { return p.q.map(function (x, i) { return x ? i : -1; }).filter(function (i) { return i >= 0; }); }
  // 紙の始め・まん中・終わりから、散らして選ぶ（宿題は、後ろほど むずかしい事が多い）
  function pick(l, n) { if (l.length <= n) return l.slice(); if (n === 1) return [l[Math.floor(l.length / 2)]]; return Array.from({ length: n }, function (_, i) { return l[Math.round(i * (l.length - 1) / (n - 1))]; }); }
  // 紙 p を、今日の学校の宿題に入れる。何ページもある時は、2枚目から more 問ずつ
  // red＝丸つけの終わった紙（先生の × が付いた問題と同じ種類が、先頭に並んでいる）。前から順に出す
  // 出してよい問題。後から読めたページと重なった物は外す。like＝数を変えて出す所（冒険）なら、数を変えられる計算は残す
  function yoi1(p, i, like) { return !p.fam || !P().hit(p, p.q[i]) || !!like && !!P().like(p, i, Math.random); }
  // 出す直前の判定（その日の分・途中でやめた物・もう一度出す物・冒険・復習は、全部ここを通る）。今読めている全部のページで見る。丸つけずみの紙と、もう端末に無い紙は、そのまま
  function fuse(s, id) { var g = of(s, id); return !g || g.R && g.R[id] ? null : P().all().filter(function (x) { return x.id === id && x.fam; })[0] || null; }
  function dase(s, id, i, like) { var p = fuse(s, id); return !p || !p.q[i] || yoi1(p, i, like); }
  // 画面に出す問題 x（{ k, q, a, see }。残しておいた物・数を変えた物も）を、番号ではなく中身で見る。出す所は ui.js の quizBox1（gkGate）
  // ok1＝問いと答えが、今読めている紙と重なっていないか。sui＝考え方が重なっていたら、決まった文にした x。kae＝どうしても この番号を出す時（最後に残した1問）に、計算なら数を変える
  function ok1(s, x) { var p = x && x.k && fuse(s, String(x.k).split(':')[0]); return !p || !P().hit(p, [x.q, x.a]); }
  function sui(s, x) { var p = x && x.k && fuse(s, String(x.k).split(':')[0]), l = p && x.see && x.see.t === 'how' && x.see.lines; return l ? Object.assign({}, x, { see: { t: 'how', lines: [H1([x.q, x.a, '', '', l.join('。')], P().fams(p))] } }) : x; }
  function kae(s, x) { if (ok1(s, x)) return x; var a = String(x.k).split(':'); return P().like(fuse(s, a[0]), +a[1], Math.random) || x; }
  function H1(x, fam) { return yoi(x, { fam: fam, c: words(fam) }) ? x[4] : kangae(x[0]); }
  // 同じ宿題の中で、もう選んだ問題（全ページ）と同じ計算・同じ言葉か。コインが2回付かないように、選ぶ時に外す
  function kagi(x) { var l = sums(x[0]), q = quo(x[0]); if (!l.length) l = q.length ? q : KQ.test(bare(x[0])) ? kotoba(x[0]) : []; return l.length ? l : [bare(x[0])]; }
  function yoiN(p, red) { return live(p).filter(function (i) { return red || yoi1(p, i); }); }
  // packs＝端末にある紙。新しいページを足した時、前のページでまだ解いていない問題が重なったら、まだ使っていない問題に替えるか、数を減らす（問題と番号は、いつも1対1。出す時に ほかの問題や数へ替えない）。全部外れて0問になる時だけは、1問残す
  function add(s, p, day, red, packs) {
    var b = box(s), g = of(s, p.id); if (g) return g; g = b.h[b.h.length - 1]; if (!g || g.d !== day || g.e) { g = { d: day, l: [], q: {}, r: [] }; b.h.push(g); }
    var n = g.l.length ? K.more : K.q; var used = function (me) { var l = []; (packs || []).forEach(function (x) { if (x.id !== me && g.l.indexOf(x.id) >= 0 && g.q[x.id]) g.q[x.id].forEach(function (i) { if (x.q[i]) l = l.concat(kagi(x.q[i])); }); }); return l; }, sara = function (x) { var u = used(x.id); return yoiN(x).filter(function (i) { return !kagi(x.q[i]).some(function (k) { return u.indexOf(k) >= 0; }); }); };
    if (red) { var u0 = used(p.id), r0 = live(p).filter(function (i) { return !kagi(p.q[i]).some(function (k) { return u0.indexOf(k) >= 0; }); }); }
    g.q[p.id] = red ? r0.slice(0, n) : pick(sara(p), n); (packs || []).forEach(function (x) { if (g.l.indexOf(x.id) < 0 || g.R && g.R[x.id]) return; var ok = yoiN(x), l = g.q[x.id], o = l.filter(function (i) { return st(s, x.id, i) || ok.indexOf(i) >= 0; }); if (o.length < l.length) { ok = sara(x); g.q[x.id] = o; g.q[x.id] = o.concat(pick(ok.filter(function (i) { return o.indexOf(i) < 0 && !kagi(x.q[i]).some(function (k) { return g.q[p.id].some(function (j) { return kagi(p.q[j]).indexOf(k) >= 0; }); }); }), l.length - o.length)); } }); if (red) (g.R = g.R || {})[p.id] = 1; g.l.push(p.id); if (!g.l.some(function (id) { return g.q[id].length; })) g.q[p.id] = pick(live(p), 1); b.h = b.h.filter(function (x) { return no(day) - no(x.d) < 90; }); return g;
  }
  // まだ解いていない、その日の分
  function mita(z) { return !!z.v && z.v === z.d; }   // いちばん新しい1回が、お手本を見て書いた物
  // day を渡すと、復習でお手本を見て書いた問題（z.v。まだ自分で書けていない）も、次の日に もう一度出す
  function rest(s, g, day) {
    var o = [], did = 0; g.l.forEach(function (id) { g.q[id].forEach(function (i) { var z = st(s, id, i); if (!z || z.q && z.r < 1) o.push([id, i]); else did = 1; }); }); var ok = o.filter(function (x) { return dase(s, x[0], x[1]); }); o = ok.length || did ? ok : o.slice(0, 1);   // 全部外れて、まだ1問も解いていない時だけは、1問残す（0問で終わらせない）
    g.r.forEach(function (x) { var a = x && x.k.split(':'), z = a && st(s, a[0], a[1]); if (z && (z.q && z.r < 1 || mita(z) && z.v < day) && dase(s, a[0], +a[1]) && !o.some(function (y) { return y.join(':') === x.k; })) o.push([a[0], +a[1]]); }); return o;   // 途中でやめた復習の1問
  }
  // その日の分を今日解き終わった（g.f）なら、復習は次の日から。
  // 今日が復習の日なら、どちらの復習か（0＝次の日、1＝1週間後）。ちがえば -1。1週間あいたら、2つを1問にまとめる
  function turn(s, g, day) { var t = no(day) - no(g.d); return t < K.next || g.f === day || rest(s, g, day).length ? -1 : t >= K.week ? g.r[1] || g.r[0] && g.r[0].d === day ? -1 : 1 : g.r[0] ? -1 : 0; }
  // 復習で出す1問：まちがえた物 → まだ出していない にた問題 → 前に出した物。packs＝端末にある紙
  function target(s, g, day, packs) {
    if (turn(s, g, day) < 0) return null; var had = g.r[0] && g.r[0].k, l = []; g.l.forEach(function (id) { var p = packs.filter(function (x) { return x.id === id; })[0]; if (p) yoiN(p, g.R && g.R[id]).forEach(function (i) { var z = st(s, id, i); l.push({ id: id, i: i, v: id + ':' + i === had ? 3 : z && (z.w && z.r < 1 || mita(z)) ? 0 : !z ? 1 : 2 }); }); });
    return l.sort(function (a, b) { return a.v - b.v; })[0] || null;
  }
  // 今日出す問題 [[番号, 0 その日の分／1 復習]]。1問ずつなので、にた問題が残っていても ふえない
  function due(s, p, day, packs) { var g = of(s, p.id), t; if (!g) return []; if ((t = rest(s, g, day)).length) return t.filter(function (x) { return x[0] === p.id; }).map(function (x) { return [x[1], g.r.some(function (y) { return y && y.k === x.join(':'); }) ? 1 : 0]; }); t = target(s, g, day, packs); return t && t.id === p.id ? [[t.i, 1]] : []; }
  // 1問答える前に呼ぶ（正誤を書き込む前。途中でやめた時も）。復習の1問なら、番号を決めて残す。途中でやめても、同じ1問が続きから出る（rest）
  function mark(s, id, i, day, packs) { var g = of(s, id), t = g && target(s, g, day, packs); if (g && rest(s, g, day).some(function (x) { return x[0] === id && x[1] === +i; })) g.f = day; if (t && t.id === id && t.i === +i) g.r[turn(s, g, day)] = { d: day, k: id + ':' + i }; }
  // 今日の宿題の「にた問題」が、いくつ中いくつ目か。{ at, n }
  function count(s, id) { var g = of(s, id), n = 0; if (!g) return null; g.l.forEach(function (k) { n += g.q[k].length; }); return { at: Math.min(n, n - rest(s, g).length + 1), n: n }; }
  // 解き終わった。育つのは1日1回。{ n 今の数, up 姿が変わった, add 今日の分で育った }。解き終わった宿題が無ければ null。前の日の残りを解き終わった時も育つ
  function end(s, day) { var b = box(s), l = b.h.filter(function (g) { return !g.e && !rest(s, g).length; }), a, rd; if (!l.length) return null; rd = l.every(function (g) { return g.l.every(function (id) { return g.R && g.R[id]; }); }); l.forEach(function (g) { g.e = 1; }); a = b.d !== day; if (a) { b.n++; b.d = day; } a = { n: b.n, add: a, up: a && K.grow.indexOf(b.n) >= 0 }; if (rd) a.red = true; return a; }
  // 育ち：f 今の姿 1〜3、at・of いくつ中いくつ、left あと何回（最後の姿は 0）
  function look(n) { var f = 1 + K.grow.filter(function (x) { return n >= x; }).length, a = f > 1 ? K.grow[f - 2] : 0, z = K.grow[f - 1]; return z == null ? { f: 3, at: 1, of: 1, left: 0 } : { f: f, at: n - a, of: z - a, left: z - n }; }
  // ---- 宿題の答えを見せない ---- 出す前の紙（丸つけずみでない紙）だけ。中継（toHide_）と頼み文だけにまかせず、端末でも確かめる
  // 計算の紙（6割以上が「6×7」の形）は、AIの問題を使わず、けたや くり上がりをそろえて端末で作る。紙に出た数の組（kumi。6×7 なら 7×6・42÷7・42÷6 も同じ組）は使わない
  // ほかの紙は、AIの問題から、紙と同じ組・同じ文・同じ数の文章題・同じ言葉の問題を外す。考え方も、問いと答えに無い数や紙の言葉があれば、決まった文にする
  // 紙に出た組と言葉は、まとまりの fam に残す。後で出す時は、pack.js の make・like・easy が、ほかのページの分も合わせて（fams）、この hit で確かめる。確かめる所を、ほかに増やさない
  function P() { return node ? require('./pack.js') : root.Pack; } function H() { return node ? require('./hantei.js') : root.Hantei; }
  function nz(t) { return String(t == null ? '' : t).replace(/《[^》]*》/g, '').replace(/^\s*(?:[(（]\s*[0-9０-９]{1,2}\s*[)）]|[0-9０-９]{1,2}\s*(?:[)）、:：]|[.．]\s))/, '|').replace(/[①-⑳㉑-㉟㊱-㊿❶-❿⓪]/g, '|').normalize('NFKC').replace(/\s/g, '').replace(/[−–‐]/g, '-').replace(/[x✕*]/gi, '×').replace(/\//g, '÷').replace(/[○◯▢_]/g, '□'); }
  var EQ = /\d+(?:\.\d+)?(?:[+\-×÷]\d+(?:\.\d+)?)+/g, ANA = /(\d+|□)([+\-×÷])(\d+|□)=(\d+)/g;
  // 文の中にある計算を、組にして全部拾う。「3＋□＝10」は □ を解いてから。3つ以上の計算は、となりどうしに分けて見る
  function sums(t) {
    t = nz(t); var o = [], a; ANA.lastIndex = 0; (t.match(EQ) || []).forEach(function (k) { var y = k.split(/([+\-×÷])/), i; for (i = 0; i + 2 < y.length; i += 2) o.push(/\./.test(y[i] + y[i + 2]) ? y[i] + y[i + 1] + y[i + 2] : P().kumi(+y[i], y[i + 1], +y[i + 2])); });
    while (a = ANA.exec(t)) if (/□/.test(a[1] + a[3])) { var c = +a[4], b = a[1] === '□' ? +a[3] : +a[1], x = a[2] === '+' ? c - b : a[2] === '×' ? c / b : a[1] === '□' ? a[2] === '-' ? c + b : c * b : a[2] === '-' ? b - c : b / c; if (/^□.□$/.test(a[1] + a[2] + a[3]) || !isFinite(x)) continue; o.push(a[1] === '□' ? P().kumi(x, a[2], b) : P().kumi(b, a[2], x)); }
    return o;
  }
  function bare(t) { return nz(t).replace(/[|。、？?「」『』]/g, ''); } function nums(t) { return (nz(t).match(/\d+(?:\.\d+)?/g) || []).sort().join(); } function quo(t) { return (nz(t).match(/「[^」]+」/g) || []).map(function (x) { return x.slice(1, -1); }); }
  var KJ = /[一-龥々]/, KQ = /読|よ[みむん]|漢字|かん字|かんじ|書|か[くき](?:かた|と|？|\?|$)|ひらがな|送り/;
  // 聞かれている言葉だけにする：「はるを かんじで かくと？」→ [はる]
  function kotoba(t) { return bare(t).replace(/(?:読|よ)(?:みましょう|みますか|みなさい|むでしょう|むか|もう|む)|(?:書|か)(?:きましょう|きますか|きなさい|くでしょう|くと|くか|こう|く)(?![ぁ-ん])|なおし(?:ましょう|なさい|て)?|(?:読み|よみ|書き|かき)(?:がな|仮名|かた|方)?|(?:ひらがな|カタカナ|漢字|かん字|かんじ|送りがな|おくりがな|ことば|言葉|文字|字)(?:で|に|を)?|(?:つぎ|次)の|[—―]+の?|線の|(?:何|なん|なに|どう)と?/g, '|').split('|').map(function (y) { return y; }).map(function (y, i, l) { return i && /^[のをはがにで]+$/.test(y) ? '' : i < l.length - 1 ? y.replace(/(.)[をはのが]$/, '$1') : y; }).filter(Boolean); }
  function kami(src) {
    var k = { fam: [], w: [], n: [], c: [] }; src.forEach(function (x) { var l = sums(x), t = bare(x), q = quo(x); l.forEach(function (f) { if (k.fam.indexOf(f) < 0) k.fam.push(f); }); k.c = k.c.concat(q); if (l.length) return; if (t) k.w.push(t); if (!q.length && !/\d/.test(t)) k.c = k.c.concat(kotoba(x)); t = nums(x); if (/,/.test(t)) k.n.push(t); }); return k;
  }
  // 紙と同じ問題か。x＝[問い, 答え, …]。漢字の問題は、聞く字も答えの字も、紙の言葉と くらべる
  function onaji(x, k) {
    var t = bare(x[0]), q = quo(x[0]), l = sums(x[0]), a = bare(x[1]); if (k.c.some(function (w) { return q.indexOf(w) >= 0 || !/^\d+$/.test(w) && w === a; }) || l.some(function (f) { return k.fam.indexOf(f) >= 0; })) return true;
    if (k.w.some(function (w) { return w === t || w.length >= 8 && t.indexOf(w) >= 0; }) || !l.length && k.n.indexOf(nums(x[0])) >= 0) return true;
    if (!KQ.test(t)) return false; var b = q.concat(q.length ? [] : kotoba(x[0]), /^\d+$/.test(a) ? [] : [a]), L1 = function (y) { return y.length > 1 || KJ.test(y); };   // 漢字の問題は、聞く言葉か答えが、紙の言葉に ふくまれていても（その反対も）同じと見る。かな1字は、同じ時だけ
    return k.c.some(function (w) { return b.some(function (y) { return w === y || L1(w) && L1(y) && (w.indexOf(y) >= 0 || y.indexOf(w) >= 0); }); });
  }
  // まとまりの fam（紙に出た組。言葉は「」を付けて残す）と くらべる。x＝[問い, 答え, …]
  function hit(x, fam) { return onaji(x, { fam: fam, w: [], n: [], c: words(fam) }); }
  function words(fam) { return fam.filter(function (t) { return t[0] === '「'; }).map(function (t) { return t.slice(1); }); }
  // AIの考え方を使ってよいか：漢字でなく、出てくる数が全部 問いか答えにあり、紙の計算も言葉も出てこない
  function yoi(x, k) {
    var h = nz(x[4]), ok = nums(x[0]).split(',').concat(nums(x[1]).split(','), '1', '10'); if (!bare(h) || KQ.test(bare(x[0])) || quo(x[0]).length || /□[はが=]/.test(h)) return false;
    return !(h.match(/\d+(?:\.\d+)?/g) || []).some(function (n) { return ok.indexOf(n) < 0; }) && !sums(h).some(function (f) { return k.fam.indexOf(f) >= 0; }) && !k.c.some(function (w) { return h.indexOf(w) >= 0; });
  }
  // 考え方の決まった文（紙の式も、答えの数も書かない）。m＝[a, 記号, b]
  function kangae(q) {
    var m = /^\|?(\d+)([+\-×÷])(\d+)(?:は|=)/.exec(nz(q)); if (!m) return KQ.test(bare(q)) ? 'その 字《じ》や ことばを、ほかの どこで 見《み》たか 思《おも》い出《だ》してみよう。' : /\d/.test(nz(q)) ? '分《わ》かっている 数《かず》と、聞《き》かれている ことを さがして、何算《なにざん》に なるか 考《かんが》えよう。' : '問題《もんだい》の 文《ぶん》を、もう一度《いちど》 ゆっくり 読《よ》んでみよう。'; var a = +m[1], b = +m[3], up = m[2] === '+' ? a % 10 + b % 10 > 9 : a % 10 < b % 10;
    if (m[2] === '×') return b > 9 && a > 9 ? b + 'を、' + (b - b % 10) + (b % 10 ? 'と ' + b % 10 + 'に 分《わ》けて かけて、たすよ。' : 'の まとまりで かけるよ。') : a + 'を ' + b + '回《かい》 たした 数《かず》と 同《おな》じだよ。';
    if (m[2] === '÷') return a % b ? b + 'の だんで、' + a + 'に いちばん 近《ちか》くて、' + a + 'より 小《ちい》さい 数《かず》を さがすよ。のこりが あまり。' : b + 'の だんで、' + a + 'に なる 数《かず》を さがすよ。';
    if (a < 20 && b < 10 && (m[2] === '-' || a < 10)) return m[2] === '+' ? up ? '大《おお》きい 数《かず》を 先《さき》に 10に して、のこりを たすよ。' : a + 'から ' + b + 'つ 先《さき》へ 数《かぞ》えるよ。' : a === 10 ? b + 'と いくつで 10に なるかな？' : up ? a + 'を 10と ' + a % 10 + 'に 分《わ》けて、10から ' + b + 'を ひくよ。のこりと ' + a % 10 + 'を たすよ。' : a + 'から ' + b + 'つ もどって 数《かぞ》えるよ。';
    return m[2] === '+' ? '一《いち》の 位《くらい》から じゅんに たすよ。' + (up ? '10に なったら、となりの 位《くらい》へ 1 くり上《あ》げるよ。' : '') : '一《いち》の 位《くらい》から じゅんに ひくよ。' + (up ? 'ひけない 時《とき》は、となりの 位《くらい》から 10 もらうよ。' : '');
  }
  // 計算の紙の にた問題を作る。紙の問題が1つ2つでも、3問は作る。同じ大きさで作れない時に、少しだけ先の数にするのは pack.js の like
  function tsukuru(eqs, fam, n) {
    fam = fam.slice(); var l = [], had = {}, r = Math.random, W = { '＋': 1, '−': 1, '×': 1, '÷': 1 }, e = pick(eqs, Math.min(n, 12)); for (var j = 0; e.length < 3; j++) e.push(e[j]); e.forEach(function (t) {
      var m = /^(\d+)([＋−×÷])(\d+)$/.exec(t), a = +m[1], op = m[2], b = +m[3], x, y, i, k; if (!W[op] || op === '−' && a < b || op === '÷' && !b) return;
      var seed = { id: 'x', fam: fam, q: [[a + ' ' + op + ' ' + b + ' は？', op === '÷' ? Math.floor(a / b) + (a % b ? ' あまり ' + a % b : '') : String(op === '＋' ? a + b : op === '−' ? a - b : a * b), '', '', '']] };
      for (i = 0; i < 40 && !y; i++) { x = P().like(seed, 0, r); if (!x) break; if (!had[x.q]) y = x; }
      if (y) { had[y.q] = 1; m = /^(\d+) (.) (\d+)/.exec(y.q); fam.push(P().kumi(+m[1], m[2], +m[3])); k = y.c.filter(function (t) { return t !== y.a; }); l.push([y.q, y.a, k[0], k[1], kangae(y.q), k[2] || '']); }
    }); return l;
  }
  // 中継の返事 r → 出してよい問題だけの返事。並びのそろった e・m も合わせる（q の後に extra）。紙の問題が1つも読めなかった時は、くらべられないので空で返し、読み直させる（loose＝読み直した後。日記や作文のように、問題の無い宿題もあるので通す。ただし、計算・漢字・数の出る問いは、紙と同じかもしれないので出さない）
  // soto＝同じ回に撮った、ほかの学校の宿題の紙の問題（読めている分）。その紙の組と言葉も出さない
  function kakusu(r, loose, soto) {
    if (r.red) return r; var src = (Array.isArray(r.src) ? r.src : []).filter(function (x) { return bare(x); }), Q = Array.isArray(r.q) ? r.q : [], X = Array.isArray(r.extra) ? r.extra : [], e = [], m = [], o = Object.assign({}, r, { q: [], extra: [], zu: null }), k = kami(src), kk = soto && soto.length ? kami(src.concat(soto)) : k, eqs = src.map(function (x) { return H().eq(String(x).replace(/^\s*[①-⑳㉑-㉟㊱-㊿❶-❿⓪]/, '')); }).filter(Boolean), l;
    if (!src.length && !loose) { o.e = []; o.m = []; return o; } o.fam = k.fam.slice(0, 80).concat(k.c.filter(function (t, i) { return t.length <= 38 && k.c.indexOf(t) === i; }).slice(0, 60).map(function (t) { return '「' + t; }));
    if (eqs.length && eqs.length >= src.length * 0.6 && (l = tsukuru(eqs, kk.fam, r.n || eqs.length)).length) { o.q = l.map(function (x) { return x.slice(0, 5); }); o.e = l.map(function (x) { return x[5]; }); o.m = l.map(function () { return (r.m || [])[0] || ''; }); o.n = l.length; o.skip = 0; return o; }
    Q.concat(X).forEach(function (x, i) { if (!Array.isArray(x) || onaji(x, kk) || !src.length && (KQ.test(bare(x[0])) || quo(x[0]).length || /\d|字|[木金水火土人手糸口日月][へべ]ん|かんむり|つくり|[一二三四五六七八九十百]\s*(?:[たひかわ＋−×÷]|と)/.test(nz(x[0]) + nz(x[1])))) return; x = x.slice(); if (!yoi(x, kk)) x[4] = kangae(x[0]); (i < Q.length ? o.q : o.extra).push(x); e.push((r.e || [])[i] || ''); m.push((r.m || [])[i] || ''); });
    if (Array.isArray(r.e)) o.e = e; if (Array.isArray(r.m)) o.m = m; o.n = Math.min(r.n || Q.length, o.q.length + o.extra.length); return o;
  }
  // 見直しの番号：紙の番号の形だけ（中継の欄に、答えや文が入っていても出さない）
  function bango(t, n) { t = String(t || '').trim(); var m = /^[(（]?([①-⑳]|[0-9０-９]{1,2})[)）.．]?$/.exec(t); return m && +m[1].normalize('NFKC') >= 1 && +m[1].normalize('NFKC') <= Math.max(1, n || 20) ? t : ''; }
  var Gakkou = { K: K, kakusu: kakusu, hit: hit, dase: dase, ok: ok1, kae: kae, how: H1, sui: sui, bango: bango, of: of, red: red, add: add, rest: rest, due: due, mark: mark, count: count, end: end, look: look, first: function (s) { return !(s && s.gk && s.gk.h.length); } };

  // ---- 画面の部品 ---- base＝画像の置き場（toru からは '../'）
  if (!node) {
    var CSS = '.gkp{background:#fff8e6;border:5px solid #4a3a2a;border-radius:20px;width:min(100%,900px);margin:auto;padding:16px 22px 20px;box-sizing:border-box;font-weight:700;color:#2b2340;text-align:center}'
      + '.gkt{display:flex;align-items:center;gap:12px;margin-bottom:14px}.gkt>img{width:92px;height:92px;object-fit:contain;flex:none;margin:0}.gkt>div{flex:1;min-width:0;background:#fff;border:4px solid #4a3a2a;border-radius:16px;padding:10px 16px 8px;font-size:25px;line-height:1.7;text-align:left}.gkt>div,.gkw span{word-break:keep-all;overflow-wrap:anywhere}'
      + '.gkp .gkv{flex:none;width:56px;height:56px;min-height:0;padding:0;border:4px solid #4a3a2a;border-radius:14px;background:#fff;font-size:27px;box-shadow:0 4px 0 rgba(40,30,20,.45)}.gkp rt{font-size:.44em;letter-spacing:-.09em}'
      + '.gkc{display:grid;grid-template-columns:1fr 1fr;gap:18px}.gkp .gkw{display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:0;font:inherit;color:inherit;background:#fff;border:5px solid #4a3a2a;border-radius:18px;box-shadow:0 6px 0 rgba(40,30,20,.45);padding:0;overflow:hidden;text-shadow:none}'
      + '.gkw i{display:flex;align-items:flex-end;justify-content:center;height:190px;background:#ffe9cf}.gkw i img{height:164px;width:auto;margin:0 0 8px;object-fit:contain}.gkw b{display:block;font-size:30px;line-height:1.55;padding:6px 4px 4px;color:#fff;background:#d96a00}.gkw+.gkw i{background:#d8eefb}.gkw+.gkw b{background:#1f77b4}.gkw span{display:block;font-size:19px;line-height:1.7;padding:6px 6px 8px}'
      + '.gkp .gkb{display:block;margin:16px auto 0;width:auto;max-width:100%;background:#d96a00;color:#fff;border:5px solid #4a3a2a;border-radius:16px;font:inherit;font-size:28px;line-height:1.5;padding:8px 34px 6px;box-shadow:0 6px 0 rgba(40,30,20,.45);text-shadow:none}'
      + '.gks{position:relative;width:min(100%,440px);margin:0 auto;background:#fdfdf8;border:3px solid #9aa3b5;box-shadow:0 6px 14px rgba(0,0,0,.25)}.gks svg,.gks img{display:block;width:100%;height:auto}.gks>b{position:absolute;left:50%;top:0;transform:translate(-50%,-50%);background:#d96a00;color:#fff;border:3px solid #4a3a2a;border-radius:10px;padding:0 12px;font-size:19px}.gks.sha{width:max-content;max-width:100%}.gks.sha img{width:auto;max-width:100%;max-height:calc(100vh - 390px);min-height:120px}.gkq{width:min(86%,230px);align-self:center}.ov>.gkp{margin:64px auto auto}.gki{position:relative}.gki>u{position:absolute;border:6px solid #ff9d1f;border-radius:18px;background:rgba(255,216,74,.2);mix-blend-mode:multiply}'
      + '.gkd{display:flex;justify-content:center;gap:12px;margin-top:12px}.gkd u{width:18px;height:18px;border-radius:50%;background:#d9cdb4;border:3px solid #4a3a2a}.gkd .on{background:#d96a00}'
      + '.gkg{background:#eaf5dc;border:4px solid #4a3a2a;border-radius:16px;padding:10px 14px 8px}.gkg>div{display:grid;grid-template-columns:1fr 1.15fr 1.4fr;align-items:end}.gkg>div img{object-fit:contain;max-width:100%;margin:0}.gkg>div span{display:block;font-size:20px;line-height:1.7}.gkg .kage{filter:brightness(0);opacity:.55}.gkg p{margin:4px 0 0;font-size:21px;line-height:1.8}'
      + '.gkh{display:flex;gap:5px;margin-top:8px}.gkh u{flex:1;height:24px;border:3px solid #4a3a2a;border-radius:6px;background:#fff}.gkh .on{background:#ffb52e}.gkh .new{background:#ff6a2b}.gkz{display:flex;flex-wrap:wrap;gap:2px 16px;justify-content:center;margin-top:8px;font-size:20px;line-height:1.7}.gkz b{background:#ffe08a;border-radius:12px;padding:0 12px}'
      + '@media(max-width:560px){.gks.sha img{max-height:calc(100vh - 440px)}.ov>.gkp{margin-top:56px}.gks>b{font-size:15px;padding:0 8px;border-width:2px}.gkp{padding:10px 10px 14px;border-width:4px}.gkt{gap:8px;margin-bottom:10px}.gkt>img{width:58px;height:58px}.gkt>div{font-size:19px;padding:8px 10px 6px;border-width:3px}.gkp .gkv{width:48px;height:48px;font-size:22px}.gkc{gap:10px}.gkw i{height:128px}.gkw i img{height:112px}.gkw b{font-size:20px}.gkw span{font-size:15px;line-height:1.75}.gkp .gkb{font-size:22px;padding:8px 18px 6px}.gkg{padding:8px}.gkg>div span,.gkg p{font-size:16px}.gkg>div>span>img{zoom:.72}.gkh{gap:3px}.gkh u{height:20px;border-width:2px;border-radius:4px}.gkz{font-size:16px}}'
      + '@media(max-height:480px){.gkq{width:56px}.gkg p{line-height:1.45}.gkp .gkd{margin-top:3px}.gkd u{width:12px;height:12px}.gkg img[src*=taiyo]{height:84px!important;zoom:1!important}.gkg .gks{width:112px}.ov>.gkp{width:calc(100% - 190px)}.gks>b{left:auto;right:-14px;transform:translateY(-50%);font-size:10px;padding:0 5px;border-width:2px;border-radius:6px}.ov>.gkp{margin-top:auto}.gks.sha{width:100%;max-width:560px;height:calc(100vh - 170px);min-height:110px;overflow:hidden}.gks.sha img{width:100%;max-height:none}.gkp{padding:8px 12px 10px;border-width:4px}.gkt{margin-bottom:6px}.gkt>img{width:46px;height:46px}.gkt>div{font-size:18px;line-height:1.6;padding:4px 12px 2px;border-width:3px}.gkp .gkv{width:44px;height:44px;font-size:20px}.gkw i{height:92px}.gkw i img{height:82px}.gkw b{font-size:20px;padding:2px}.gkw span{font-size:14px;line-height:1.7;padding:2px 4px 4px}.gkp .gkb{font-size:19px;margin-top:8px;padding:4px 22px 3px}.gks{width:min(100%,30vh + 60px)}.gkd{margin-top:6px}.gkg{padding:4px 10px}.gkg>div>span>img{zoom:.45}.gkg>div span,.gkg p{font-size:14px;line-height:1.6;margin:0}.gkh{margin-top:2px}.gkh u{height:14px;border-width:2px}.gkz{font-size:14px;margin-top:2px}}';
    var R = function (t) { return t.replace(/([一-龥々]+)《([^》]+)》/g, '<ruby>$1<rt>$2</rt></ruby>'); }, YO = function (t) { return t.replace(/([一-龥々]+)《([^》]+)》/g, '$2'); };
    var kid = function (f, b) { return (b || '') + 'img/kid/' + K.kid + '_' + f + '.webp'; };
    // 絵のまわりの、すき間を切り落とす（絵ごとに すき間がちがい、大きさがそろわないため）
    var trim = function (im) {
      return (im.decode ? im.decode() : Promise.resolve()).then(function () {
        var W = im.naturalWidth, H = im.naturalHeight, c = document.createElement('canvas'), g, d, a = W, b = H, e = 0, f = 0, x, y; if (!W || !H) return; c.width = W; c.height = H; g = c.getContext('2d'); g.drawImage(im, 0, 0); d = g.getImageData(0, 0, W, H).data;
        for (y = 0; y < H; y += 2) for (x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 40) { if (x < a) a = x; if (x > e) e = x; if (y < b) b = y; if (y > f) f = y; } if (e <= a) return;
        var k = document.createElement('canvas'); k.width = e - a + 2; k.height = f - b + 2; k.getContext('2d').drawImage(c, -a, -b); im.src = k.toDataURL(); return im.decode && im.decode();
      }).catch(function (er) { console.error(er); }).then(function () { im.style.visibility = ''; });
    };
    // 1枚の画面。o＝{ say 文（漢字《かんじ》）, face 顔, html, b 下のボタンの字, dot 点, base }。返すのは箱。b を押すと ok。声は 🔊 と、出した時に1回（o.auto）
    var page = function (o) {
      if (!document.getElementById('gkcss')) { var c = document.createElement('style'); c.id = 'gkcss'; c.textContent = CSS; document.head.appendChild(c); }
      var e = document.createElement('div'); e.className = 'gkp noruby'; e.innerHTML = '<div class="gkt"><img data-tr alt="" src="' + kid(look(o.n || 0).f + '_' + (o.face || 'idle'), o.base) + '"><div>' + R(o.say) + '</div><button class="gkv novb" aria-label="もう一度《いちど》聞く">🔊</button></div>'.replace('《いちど》', '') + (o.html || '') + (o.b ? '<button class="gkb" data-gk>' + R(o.b) + '</button>' : '') + (o.dot != null ? '<div class="gkd" aria-hidden="true">' + [0, 1, 2].map(function (i) { return '<u' + (i === o.dot ? ' class="on"' : '') + '></u>'; }).join('') + '</div>' : '');
      e.querySelectorAll('img[data-tr]').forEach(function (m) { m.style.visibility = 'hidden'; trim(m); }); var talk = function () { if (root.Yomi && Yomi.ok()) Yomi.say(YO(o.voice || o.say)); }; e.querySelector('.gkv').onclick = function () { setTimeout(talk, 0); }; if (o.auto) setTimeout(talk, 60); if (o.b && o.ok) e.querySelector('[data-gk]').onclick = o.ok; return e;
    };
    // 子どもの字（線で描く）と、作り物の宿題の紙。w＝いくつ書いてあるか
    var G = { 1: 'M9 2L10 27', 2: 'M3 8C4 0 17 0 15 9C14 16 6 20 3 26L17 25', 4: 'M11 2L2 18L18 17M13 11L13 28', 5: 'M15 3L6 3L5 13C16 9 18 26 4 26', 6: 'M13 2C3 9 1 27 9 27C18 27 16 14 5 17', 9: 'M15 7C10 -1 1 5 4 11C8 17 15 11 15 6C15 14 14 21 11 27', 7: 'M3 4L16 3C12 12 9 19 8 27' };
    var sheet = function (w, more) {
      var Q = [[23, 48, 71], [35, 27, 62], [46, 19, 65], [58, 36, 94]]; return '<svg viewBox="0 0 440 330" aria-hidden="true"><g fill="#333"><text x="18" y="34" font-size="20">たしざんの ひっさん</text><path d="M18 44H422" stroke="#999" stroke-width="1.5"/>' + Q.map(function (q, i) {
        var x = 52 + i % 2 * 205, y = 62 + (i >> 1) * 132; return '<text x="' + (x - 34) + '" y="' + (y + 22) + '" font-size="19">' + '①②③④'[i] + '</text><g font-size="27"><text x="' + (x + 36) + '" y="' + (y + 26) + '" letter-spacing="6">' + q[0] + '</text><text x="' + (x + 36) + '" y="' + (y + 58) + '" letter-spacing="6">' + q[1] + '</text><text x="' + (x + 4) + '" y="' + (y + 58) + '">＋</text></g><path d="M' + (x + 2) + ' ' + (y + 67) + 'h84" stroke="#333" stroke-width="2.4"/>'
          + (w > i ? '<g fill="none" stroke="#4b4f5c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' + String(q[2]).split('').map(function (c, j) { return '<path d="' + G[c] + '" transform="translate(' + (x + 36 + j * 21) + ' ' + (y + 74 + (j ? 1.5 : 0)) + ') rotate(' + (j ? 3 : -3) + ')"/>'; }).join('') + '</g>' : '');
      }).join('') + '</g>' + (more || '') + '</svg>';
    };
    var REI = '<b>れい</b>';
    Object.assign(Gakkou, { kid: kid, trim: trim, page: page, ruby: R,
      // 入口：どっちの紙か。go(1 学校の宿題／0 ほかの勉強)
      iri: function (o) {
        var e = page(Object.assign({ say: '今日《きょう》は どっちの 紙《かみ》を ' + root.Taiyo.r + 'に 食《た》べさせる？', voice: 'きょうは どっちの かみを、' + root.Taiyo.y + 'に たべさせる？ がっこうの しゅくだい。それとも、ほかの べんきょう。', face: 'joy', html: '<div class="gkc"><button class="gkw novb" data-k="1"><i><img data-tr alt="" src="' + kid(look(o.n || 0).f + '_idle', o.base) + '"></i><b>' + R('学校《がっこう》の 宿題《しゅくだい》') + '</b><span>' + K.name + R('が 大《おお》きく 育《そだ》つ') + '<br>' + R('丸《まる》つけずみの 紙《かみ》も こっち') + '</span></button><button class="gkw novb" data-k="0"><i><img data-tr alt="" src="' + (o.base || '') + 'img/egg/hi_1.webp"></i><b>' + R('ほかの 勉強《べんきょう》') + '</b><span>' + R('たまごが かえる') + '<br>' + R('ドリルや 問題集《もんだいしゅう》は こっち') + '</span></button></div>' }, o));
        e.querySelectorAll('.gkw').forEach(function (b) { b.onclick = function () { o.go(+b.dataset.k); }; }); return e;
      },
      // はじめの日だけの案内。k＝0 書く・1 撮る・2 食べさせる
      annai: function (k, o) {
        return page(Object.assign([
          { say: 'まず、宿題《しゅくだい》を 紙《かみ》に ぜんぶ 書《か》こう。', html: '<div class="gks">' + sheet(3, '<rect x="280" y="262" width="66" height="44" rx="8" fill="#ffd84a" fill-opacity=".35" stroke="#ff9d1f" stroke-width="4" stroke-dasharray="8 6"/>') + REI + '</div>', b: '書《か》けたよ。写真《しゃしん》を とる' },
          { say: '紙《かみ》が ぜんぶ 入《はい》るように、写真《しゃしん》を とってね。', html: '<div class="gks">' + sheet(4, '<path d="M8 40V8H48M392 8H432V40M432 290V322H392M48 322H8V290" fill="none" stroke="#ff9d1f" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>') + REI + '</div>', b: 'カメラを ひらく' },
          { say: root.Taiyo.r + 'が 食《た》べたら、にた 問題《もんだい》が 少《すこ》しだけ 出《で》るよ。', html: '<div class="gkg"><div style="grid-template-columns:1fr 1fr"><span><img data-tr alt="" src="' + (o.base || '') + 'img/taiyo/eat1.webp" style="height:150px"></span><div class="gks gkq">' + sheet(4) + '</div></div><p>' + R('本物《ほんもの》の 紙《かみ》は なくならないよ') + '</p></div>', b: 'ヤギに 食《た》べさせる' }][k], { dot: k }, o));
      },
      // 出す前の見直し。at＝{ n: 紙の問題番号, b: [左, 上, 幅, 高さ]（0〜1）}、img＝撮った紙。答えは見せず、まちがいとも言い切らない
      minaosu: function (at, img, o) {
        var n = bango(at.n, o && o.n), q = at.b, h = '<div class="gks sha"><div class="gki">' + (img ? '<img src="' + img + '" alt="">' : '') + (q ? '<u style="left:' + q[0] * 100 + '%;top:' + q[1] * 100 + '%;width:' + q[2] * 100 + '%;height:' + q[3] * 100 + '%"></u>' : '') + '</div></div>';
        var e = page(Object.assign({ say: (n ? n + 'を' : 'ここを') + ' もう一度《いちど》 見《み》てみよう。合《あ》っていたら、そのままで いいよ。かえる 時《とき》は、紙《かみ》に 書《か》いてね。', html: h, b: '見《み》たよ' }, o, { n: o && o.gk || 0 })); // 横長の画面では、紙を大きくして、囲んだ所を まん中に出す
        var m = e.querySelector('.gki img'), mid = function () { var c = m.closest('.gks'), n = m.parentNode, H = m.clientHeight, h = c.clientHeight; if (q && H > h + 2) n.style.transform = 'translateY(' + -Math.max(0, Math.min(H - h, (q[1] + q[3] / 2) * H - h / 2)) + 'px)'; }; if (m) { m.onload = mid; setTimeout(mid, 60); } return e;
      },
      // 育つ子。w＝end() の返事（無ければ、今の様子だけ）
      sodatsu: function (n, w, base) {
        var v = look(n), up = w && w.up, f = v.f, L = up ? { f: f, at: 1, of: 1 } : v, im = function (k, h, t, dark) { return '<span><img data-tr alt="" class="' + (dark ? 'kage' : '') + '" src="' + kid(k, base) + '" style="height:' + h + 'px"><span>' + R(t) + '</span></span>'; };
        return '<div class="gkg"><div' + (f === 1 ? ' style="grid-template-columns:1fr 1.2fr"' : f === 3 ? ' style="grid-template-columns:1fr 1.15fr 1.4fr"' : '') + '>' + (f === 1 ? im('1_joy', 92, '今《いま》') + im('2_idle', 138, 'つぎの 姿《すがた》', 1) : f === 2 ? im('1_idle', 92, 'はじめ') + im('2_joy', 138, '今《いま》') + im('3_idle', 180, 'つぎの 姿《すがた》', 1) : im('1_idle', 92, 'はじめ') + im('2_idle', 138, '前《まえ》') + im('3_joy', 180, '今《いま》')) + '</div>'
          + '<div class="gkh" style="display:flex">' + Array.from({ length: L.of }, function (_, i) { return '<u class="' + (i < L.at ? w && w.add && i === L.at - 1 ? 'new' : 'on' : '') + '"></u>'; }).join('') + '</div><p>' + R(up ? K.name + 'が 大《おお》きくなった！' : v.left ? '宿題《しゅくだい》 あと ' + v.left + '回《かい》で 大《おお》きくなる' : '宿題《しゅくだい》を した日《ひ》 ' + n + '日《にち》！') + '</p></div>';
      },
      owari: function (w, o) {
        return page(Object.assign({ n: w.n, say: w.red ? 'できた！ 返《かえ》ってきた 紙《かみ》で 練習《れんしゅう》 できたね。' : 'できた！ 紙《かみ》は ランドセルに 入《い》れてね。', face: 'joy', html: Gakkou.sodatsu(w.n, w, o && o.base) + '<div class="gkz"><span>' + R('にた 問題《もんだい》が また 出《で》るよ') + '</span><b>' + R('明日《あした》 1問《もん》') + '</b><b>' + R('1週間後《しゅうかんご》 1問《もん》') + '</b></div>' }, o));
      }
    });
  }
  if (node) module.exports = Gakkou; else root.Gakkou = Gakkou;
})(this);
