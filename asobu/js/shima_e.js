// 理科・社会の島（mini/ の nihon・sekai・machi・kusa・hosi・kazan）へ、本編と宿題から つなぐ（本人の依頼 2026-12-29）。作りと決まりは README「島への さそい」
//  1) 宿題から：理科・社会の紙を ぜんぶ解き終わった時に、同じ中身の島へ さそう。紙の印 tan（中継が付ける）を見る。印の無い紙は、題名が はっきりしている時だけ。合う島が無ければ 何も出さない
//  2) 冒険の途中で：少し解いて地図へ戻った時に、旅人が さそう。門の「きょうの1つ」（mini/susume.js）と同じ島だけ。週3回まで、2回つづけて ことわったら 1週間 休む
//  3) 覚えたか：島で見た事を、次の日からと 7日後からに 1問ずつ、地図で聞く。1日1問。宿題の数・コイン・強さには入れない。答えは親の画面（seicho/）に数で出る
//  どの子も同じ流れで、変わるのは 言葉と問いだけ。記録：s.she = { d さいごに さそった日, w [さそった日], no つづけて ことわった数, f 宿題から ただで入った日, p {紙: 1}, l [[島, 見た日, 問い, 次の日 1/0, その日, 1週間後 1/0, その日]] }
(function (root) {
  'use strict';
  var KEEP = 40, WEEK = 3, ID = ['nihon', 'sekai', 'machi', 'kusa', 'hosi', 'kazan'];
  var TAN = { kigou: 'machi', todofuken: 'nihon', sekai: 'sekai', shokubutsu: 'kusa', hoshi: 'hosi', kazan: 'kazan' };
  // 印の無い紙の題名。漢字の練習などに出る同じ言葉（「都道府県の漢字」は国語）では さそわない
  var NAME = [[/地図記号|町たんけん|四方位/, 'machi'], [/都道府県/, 'nihon'], [/世界の国|国旗/, 'sekai'], [/植物の(体|つくり|育ち)|こん虫|昆虫/, 'kusa'], [/星座|月と星|夏の星|冬の星/, 'hosi'], [/火山|大地の(つくり|変化)/, 'kazan']], NOT = /漢字|かんじ|書き|読み|ローマ字|計算|文章題|作文/;
  // [名前, 宿題の後（小学生）, 冒険の途中：3年から, 1・2年（生活科の言葉）, 小さい子（かなだけ）]
  var T = {
    machi: ['ちずきごう タウン', '宿題《しゅくだい》に 出《で》てきた 地図記号《ちずきごう》を さがして 歩《ある》ける 町《まち》が あるよ。', '地図記号《ちずきごう》を さがして 歩《ある》ける 町《まち》が あるよ。', '町《まち》たんけんに 行《い》こう。どんな お店《みせ》や たてものが あるかな。', 'まちを あるいて みよう。どんな たてものが あるかな。'],
    nihon: ['にっぽん アイランド', '宿題《しゅくだい》に 出《で》てきた 都道府県《とどうふけん》を、本当《ほんとう》に 歩《ある》いて みよう。', '日本《にほん》の 地図《ちず》の 上《うえ》を 歩《ある》ける 島《しま》が あるよ。', '日本《にほん》の いろいろな 町《まち》を 歩《ある》いて みよう。', 'にほんを あるいて みよう。しんかんせんも はしって いるよ。'],
    sekai: ['せかい アイランド', '宿題《しゅくだい》に 出《で》てきた 世界《せかい》の 国《くに》を、歩《ある》いて みよう。', '世界《せかい》の 国《くに》を 歩《ある》ける 島《しま》が あるよ。', '世界《せかい》の いろいろな 国《くに》の 人《ひと》に 会《あ》いに 行《い》こう。', 'せかいの いろいろな くにへ いって みよう。'],
    kusa: ['しょくぶつ アイランド', '宿題《しゅくだい》に 出《で》てきた 植物《しょくぶつ》や 虫《むし》を、小《ちい》さく なって 見《み》に 行《い》こう。', '小《ちい》さく なって、植物《しょくぶつ》の 中《なか》を 歩《ある》いて みよう。', '小《ちい》さく なって、そだてて いる 花《はな》の 中《なか》を 見《み》に 行《い》こう。', 'ちいさく なって、おはなの なかに はいって みよう。'],
    hosi: ['ほしぞら アイランド', '宿題《しゅくだい》に 出《で》てきた 星《ほし》を、歩《ある》いて つなごう。', '星《ほし》を ふんで、星座《せいざ》を つなげる 島《しま》が あるよ。', '星《ほし》を ふんで、星座《せいざ》を つなげる 島《しま》が あるよ。', 'ほしを ふんで、つないで みよう。'],
    kazan: ['かざん アイランド', '宿題《しゅくだい》に 出《で》てきた 火山《かざん》に、のぼって みよう。', '火山《かざん》に のぼって、マグマを 見《み》に 行《い》こう。', '火山《かざん》に のぼって、マグマを 見《み》に 行《い》こう。', 'かざんに のぼって、マグマを みに いこう。']
  };
  // 小さい子の問い（声と絵で選ぶ）。先頭が正しい物。町と世界は、島の中の記号・国旗から作る
  var KID = { ten: ['あしが 6ぽんの むしは どれ？', '🐞', '🕷️', '🐌', '🐟'], kumo: ['あしが 8ほんの いきものは どれ？', '🕷️', '🐞', '🐌', '🐦'], ha: ['おひさまの ひかりを うける、はっぱは どれ？', '🍃', '🌸', '🍎', '🐞'], hana: ['みが できる まえに さくのは どれ？', '🌸', '🍃', '🍄', '🪨'], mi: ['なかに たねが あるのは どれ？', '🍎', '🍃', '🌸', '🪨'] };
  function no(d) { return Math.round(Date.parse(d + 'T00:00:00Z') / 864e5); }
  function bare(t) { return String(t).replace(/《[^》]*》/g, ''); }
  function mix(l, r) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor((r || Math.random)() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  function rec(s) { var m = s.she = s.she || {}; m.w = m.w || []; m.p = m.p || {}; m.l = m.l || []; return m; }
  var S = { ID: ID, T: T, WEEK: WEEK, rec: rec };
  // 紙に合う島。無ければ ''
  S.of = function (p) {
    if (!p) return ''; if (p.tan) return TAN[p.tan] || ''; if (p.ka && !/^(rika|shakai|seikatsu)$/.test(p.ka)) return '';
    var t = bare(p.t || ''); if (NOT.test(t)) return ''; for (var i = 0; i < NAME.length; i++) if (NAME[i][0].test(t)) return NAME[i][1]; return '';
  };
  // 今日 解き終わった紙 l のうち、まだ さそっていない物。{ id 島, p [紙] }
  S.paper = function (s, l) { var m = rec(s), id = '', out = []; l.forEach(function (p) { var k = m.p[p.id] ? '' : S.of(p); if (k && (!id || k === id)) { id = k; out.push(p); } }); return id ? { id: id, p: out } : null; };
  // ただで入れるか：1回目で合った数が半分以上で、今日まだ使っていない（当てずっぽう・撮り足しで 入り放題に しない）
  S.free = function (s, day) { var o = s.ow || {}; return o.d === day && o.n > 0 && (o.n - (o.x || 0)) * 2 >= o.n && rec(s).f !== day; };
  // 冒険の途中で さそうか。k＝門の「きょうの1つ」、done＝もう遊んだ、n＝今日解いた数、min＝何問から
  S.due = function (s, day, k, done, n, min) {
    if (ID.indexOf(k) < 0 || done || n < min) return ''; var m = rec(s), t = no(day); if (m.d === day) return '';
    if (m.no >= 2 && m.d && t - no(m.d) < 7) return ''; return m.w.filter(function (d) { return t - no(d) < 7; }).length >= WEEK ? '' : k;
  };
  S.saso = function (s, day, yes, l) { var m = rec(s); m.d = day; if (l) l.forEach(function (p) { m.p[p.id] = 1; }); else m.w = m.w.concat(day).slice(-7); m.no = yes ? 0 : (m.no || 0) + (l ? 0 : 1); var k = Object.keys(m.p); k.slice(0, -60).forEach(function (x) { delete m.p[x]; }); };
  // 宿題の文に出た記号の名前から、町で先に さがす記号（多くて3つ）。P＝MachiCore.P
  S.kigou = function (l, P) {
    var t = l.map(function (p) { return (p.q || []).map(function (x) { return x ? bare(x[0] + ' ' + x[1]) : ''; }).join(' '); }).join(' ');
    return Object.keys(P).filter(function (k) { var n = bare(P[k][0]); return (n.length > 1 ? n === '小・中学校' ? ['小学校', '中学校', n] : n === '寺'+'院' ? ['寺院', 'お寺'] : [n] : []).some(function (x) { return t.indexOf(x) >= 0; }); }).slice(0, 3);
  };
  // 島で3つ以上見つけるたびに来る。q＝その回に見た事の問い（mini/omoi.js）、ks＝見つけた物、G＝{ svg(記号), ks 記号の全部 }。同じ日の同じ島は 1つだけ残す
  S.saw = function (s, id, q, ks, day, small, G, r) {
    var l = rec(s).l, now = l.filter(function (y) { return y[0] === id && y[1] === day; })[0], z = null, R = r || Math.random; if (now && now[2].n >= 6) return;
    function pick(a) { return a[Math.floor(R() * a.length)]; }
    if (small) {
      if (id === 'machi' && G && ks.length) { var k = pick(ks), w = mix(G.ks.filter(function (x) { return x !== k && (G.near(k)).indexOf(x) < 0; }), R).slice(0, 3); z = { q: '「' + G.name(k) + '」の きごうは どれ？', o: [k].concat(w).map(G.svg) }; }
      else if (id === 'sekai') { var h = q.filter(function (x) { return x.flag; }); if (h.length) { h = pick(h); z = { q: '「' + kana(h.a) + '」の こっきは どれ？', f: [h.flag].concat(mix(Array.apply(null, Array(36)).map(function (_, i) { return i + 1; }).filter(function (x) { return x !== h.flag; }), R).slice(0, 3)) }; } }
      else if (id === 'kusa') { var a = ks.filter(function (x) { return KID[x]; }); if (a.length) { a = KID[pick(a)]; z = { q: a[0], o: a.slice(1), e: 1 }; } }
    } else { q = q.filter(function (x) { return x.g !== 'mono' && x.w.filter(function (v, i) { return v !== x.a && x.w.indexOf(v) === i; }).length >= 3; }); if (q.length) { var x = pick(q); z = { q: x.q, a: [x.a].concat(mix(x.w.filter(function (v, i) { return v !== x.a && x.w.indexOf(v) === i; }), R).slice(0, 3)), full: x.full }; if (x.pic) z.pic = x.pic; if (x.flag) z.flag = x.flag; } }
    if (!z) return; z.n = ks.length; if (now) now[2] = z; else { l.push([id, day, z]); if (l.length > KEEP) l.splice(0, l.length - KEEP); } return z;
  };
  function kana(t) { return String(t).replace(/[一-龥々]+《([^》]+)》/g, '$1'); }
  // 今日 聞く1つ。1週間後の分が先（待つと おそくなる）。i＝3 次の日・5 1週間後
  S.ask = function (s, day) {
    var l = rec(s).l, t = no(day), i, y; if (l.some(function (y) { return y[4] === day || y[6] === day; })) return null;
    for (i = 0; i < l.length; i++) { y = l[i]; if (y[2] && y[4] && !y[6] && t - no(y[1]) >= 7 && t - no(y[4]) >= 3) return { y: y, i: 5 }; }
    for (i = 0; i < l.length; i++) { y = l[i]; if (y[2] && !y[4] && t > no(y[1])) return t - no(y[1]) > 6 ? { y: y, i: 5 } : { y: y, i: 3 }; }   // しばらく来なかった子は、1週間後の分だけ
    return null;
  };
  S.done = function (a, day, ok) { a.y[a.i] = ok ? 1 : 0; a.y[a.i + 1] = day; if (a.i === 5) { if (!a.y[4]) { a.y[3] = -1; a.y[4] = '-'; } a.y[2] = 0; } };   // 聞き終わったら、問いは残さない（記録を小さく）
  // 親の画面：[次の日 合った, 聞いた, 1週間後 合った, 聞いた] を島ごとと合計で
  S.sum = function (s) { var o = { all: [0, 0, 0, 0], id: {} }; (s.she && s.she.l || []).forEach(function (y) { var a = o.id[y[0]] = o.id[y[0]] || [0, 0, 0, 0]; [[3, 0], [5, 2]].forEach(function (z) { if (y[z[0]] === 0 || y[z[0]] === 1) [a, o.all].forEach(function (b) { b[z[1]] += y[z[0]]; b[z[1] + 1]++; }); }); }); return o; };

  // E＝部品（s・el・on・esc・kana・play・who・say）。kana は「漢字《かんじ》」を ふりがなにする
  S.make = function (E) {
    function pop(h, cls) { var o = E.el('<div class="ov mid"><div class="panel jj she' + (cls || '') + '">' + h + '</div></div>'); document.body.appendChild(o); return o; }
    function says(t) { return '<div class="jj-t"><img src="' + E.who() + '" alt=""><div>' + t + '</div></div>'; }
    function flag(k) { var i = k - 1; return '<i class="she-f" role="img" aria-label="国旗" style="background-position:' + i % 6 * 20 + '% ' + Math.floor(i / 6) * 20 + '%"></i>'; }
    // さそう。hw＝宿題から、ks＝宿題の記号の絵。行くなら true
    function saso(id, hw, g, ks) {
      var sm = !!E.s().small, t = T[id], f = sm ? E.esc : E.kana, x = t[sm ? 4 : hw ? 1 : g >= 3 ? 2 : 3], i = sm ? 'いって みる？' : '行《い》ってみる？';
      return new Promise(function (ok) {
        var o = pop(says(f(x + i)) + '<div class="she-p"><img src="mini/img/' + id + '.webp" alt=""><b>' + E.esc(t[0]) + '</b></div>' + (ks && ks.length ? '<div class="she-k"><span>' + f('今日《きょう》の 宿題《しゅくだい》の 記号《きごう》') + '</span>' + ks.map(function (s) { return '<i>' + s + '</i>'; }).join('') + '</div>' : '') + '<div class="row c"><button class="go" data-j="1" data-ic="▶">' + f(sm ? 'いって みる' : '行《い》ってみる') + '</button><button data-j="0">' + f(sm ? 'また こんど' : 'また今度《こんど》') + '</button></div>');
        var t0 = Date.now(); E.on('[data-j]', function (b) { if (Date.now() - t0 < 500) return; o.remove(); ok(b.dataset.j === '1'); }, o);
      });
    }
    // 覚えたかの1問。1回だけ選び、合っても ちがっても 同じように答えを見せる
    function quiz(a) {
      var sm = !!E.s().small, z = a.y[2], f = sm ? E.esc : E.kana, l = z.a || z.o || z.f, n = mix(l.map(function (_, i) { return i; })), t = T[a.y[0]][0], pic = !!(z.o || z.f);
      return new Promise(function (ok) {
        var o = pop(says(E.esc(t) + f(sm ? 'の こと、おぼえてる？' : 'の 事《こと》、覚《おぼ》えてる？')) + '<h2>' + f(z.q) + '</h2>' + (z.pic ? '<div class="she-q">' + z.pic + '</div>' : z.flag ? '<div class="she-q">' + flag(z.flag) + '</div>' : '') + '<div class="she-a' + (pic ? ' pic' : '') + '">' + n.map(function (i, j) { return '<button data-j="' + i + '"' + (pic ? ' aria-label="' + (j + 1) + 'ばんめの え"' : '') + '>' + (z.o ? '<span' + (z.e ? ' class="e"' : '') + '>' + z.o[i] + '</span>' : z.f ? flag(z.f[i]) : f(z.a[i])) + '</button>'; }).join('') + '</div><div class="she-s" role="status"></div>'), t0 = Date.now(), end = false;
        E.on('[data-j]', function (b) {
          if (end || Date.now() - t0 < 700) return; end = true; o.firstChild.classList.add('dn'); var good = b.dataset.j === '0', say = o.querySelector('.she-s'), t1; o.querySelectorAll('[data-j]').forEach(function (x) { x.disabled = true; x.classList.toggle('ok', x.dataset.j === '0'); x.classList.toggle('ng', x === b && !good); }); E.play(good ? 'win' : 'put');
          var w = good ? (sm ? 'おぼえて いたね！' : '覚《おぼ》えて いたね！') : sm ? 'こたえは、これだよ。' : '答《こた》えは、これだよ。'; say.innerHTML = '<b>' + f(w) + '</b>' + (z.full && !sm ? '<p>' + E.kana(z.full) + '</p>' : '') + '<div class="row c"><button class="go" data-n data-ic="⭕">' + (sm ? 'わかった' : 'わかった') + '</button></div>'; if (sm) E.say(w);
          t1 = Date.now(); E.on('[data-n]', function () { if (Date.now() - t1 < 400) return; o.remove(); ok(good); }, o); say.scrollIntoView({ block: 'nearest' });
        }, o);
      });
    }
    return { saso: saso, quiz: quiz };
  };
  root.ShimaE = S; if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
