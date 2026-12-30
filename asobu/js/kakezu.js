// かけ算の文章題を、絵と指で分かるようにする部品（入れ物と、中の物）。保存・点数には触らない。戦いの問題の箱・道場・授業で同じ物を使う
// kz ＝ { ireru: 'さら'・'ふくろ'・'はこ' など, mono: 'いちご' など（分からなければ ''）, hitotsu: 1つ分 1〜9, ikutsu: いくつ分 1〜9, tani: 'こ', kazoe: 'まい', kiku: 'hitotsu'｜'ikutsu'｜'zenbu' }
// Kakezu.of(x)            … 問題 x から kz を作る（x.kz があればそれ。無ければ文から読む）。答えと合わない・読めない時は null
// Kakezu.html(kz, o)      … 動かない絵（文字列）。問題の文の下などに入れる。o.max＝1つの大きさの上限 px
// Kakezu.fig(箱, kz, o)   … 動かせる絵。o.max＝並べる場所の数（はじめに決め、数が増えても場所は動かない）, o.n＝はじめに出す数, o.tap(i)
//                            返す物：set(n) 出す数を変える／mark(i) その1つだけ目立たせる（-1 で消す）／num(i, 字) 青い番号／fill(i, 数) 中の数を変える／el(i)／fit()／off()
// Kakezu.miss(kz, 答え)   … まちがえた時の一言。何をするかまで言う。答えの数は言わない
// Kakezu.open({ x, kz, KY, tap(), ok(), say(文) }) … 指で動かすヒント。閉じたら { done: 最後まで動かした }
// 決まり：順番はいつも ①1つ分 ②いくつ分 ③ぜんぶ。1つ分＝だいだい、いくつ分＝青（問題の文の数も同じ色）。答えの数は書かない。1画面に、する事は1つ。まちがえても、ゆれ・大きい音を出さない
// 絵は img/kakezu/（作り方は test/kakezu_e.py）。点検は test/kakezu.js・kakezu_play.js
(function (root) {
  'use strict';
  var me = root.document && document.currentScript, BASE = me ? me.src.replace(/js\/kakezu\.js.*$/, 'img/kakezu/') : 'img/kakezu/', VER = me && (/\?.*$/.exec(me.src) || [''])[0] || '';
  // 入れ物 → [絵, 縦横の比（高さ÷幅）, 中の物を置く所 左・上・幅・高さ（1ますの %）, 数え方]
  var BOX = { sara: [0.63, 15, 26, 70, 56], hako: [0.74, 11, 32, 78, 54], fukuro: [1.05, 17, 39, 66, 54], kumi: [0.73, 14, 24, 72, 60] };
  var IRE = [[/ふくろ|袋/, 'fukuro', 'ふくろ', 'つ'], [/さら|皿/, 'sara', 'おさら', 'まい'], [/はこ|箱|ケース/, 'hako', 'はこ', 'つ']];
  var MONO = [[/あめ|飴|キャンディ/, 'ame'], [/いちご|苺/, 'ichigo'], [/みかん/, 'mikan'], [/りんご/, 'ringo'], [/ケーキ/, 'cake'], [/クッキー|ビスケット/, 'cookie'], [/どんぐり/, 'donguri'], [/おにぎり/, 'onigiri'], [/チョコ/, 'choco'], [/花|^お?はな$/, 'hana'], [/えんぴつ|鉛筆/, 'enpitsu'], [/ボール|玉/, 'ball'], [/子ども|こども|人|ひと/, 'hito']];
  // 文の中の、数える物の名前。「りんごが 4こずつ」「あめを 1ふくろに 6こずつ」のように、1つ分の数のすぐ前にある物だけを拾う。
  // 物が2種類（みかんと りんご）・「だけ」「それぞれ」の文・名前がはっきりしない時は ''（ブロックの絵で見せる。ちがう物の絵を出さない）
  var MEI = [/((?:わた|水)?あめ玉?|飴|キャンディ)/, /(いちご|苺)/, /(みかん)/, /(りんご)/, /(ケーキ)/, /(クッキー|ビスケット)/, /(どんぐり)/, /(おにぎり)/, /(チョコ(?:レート)?)/, /(お?花)/, /(えんぴつ|鉛筆)/, /(ビー玉|ボール)/];
  function pick(t, h, n) {
    if (/だけ|それぞれ/.test(t) || MONO.filter(function (r) { return r[1] !== 'hito' && r[0].test(t.replace(/あめ玉|ビー玉/g, function (w) { return w === 'ビー玉' ? 'ボール' : 'あめ'; })); }).length > 1) return '';
    var g = []; MEI.forEach(function (r) { var m = new RegExp('(^|.)' + r.source + '[がをはも、]{1,2}(?:(?:1|どの)(?:まいの|つの)?(?:お?さら|ふくろ|はこ|箱|れつ|列|まい|つ)(?:に|にも)、?)?(?:' + h + '(?!\\d)|' + n + '(?:まい|つ|こ)の(?:お?さら|ふくろ|はこ|箱)に)').exec(t); if (m && !/^(わた|水)/.test(m[2]) && !/[とや]/.test(m[1]) && !(/^[ァ-ヶ]/.test(m[2]) && /[ァ-ヶー]$/.test(m[1]))) g.push(m[2]); });
    if (g.length !== 1) return '';
    // 1つ分の数は1回だけ（「2こと ガムが 2こ」「トマトも 2こずつ」は、物が2種類。「6こと6こです」のような くり返しは1回と見る）
    var U = '(?:こ|個|本|ほん|まい|枚|つぶ)', s = t.replace(new RegExp('(' + h + U + ')(?:と\\1)+(?!ずつ)', 'g'), '$1'); if ((s.match(new RegExp('(?:^|\\D)' + h + U + '(?!の)', 'g')) || []).length > (h === n ? 2 : 1) || new RegExp('(?:^|\\D)' + h + U + '(?:ずつ)?[とや]').test(s)) return '';
    // 聞いている文に、この物と入れ物のほかの物（「ガムは ぜんぶで」）があれば、決めない
    var q = t.split('。').filter(function (z) { return /何|なん|いくつ/.test(z); }).pop() || ''; q = q.replace(new RegExp('(?:' + g[0] + '|「[^」]*」|お?さら|ふくろ|はこ|箱|れつ|列|1つ分の数|いくつ分)(?:の数)?[はがをも]?', 'g'), '/');
    return /[ぁ-んァ-ヶー\u4e00-\u9fff](?:の数|[はがをも])/.test(q) ? '' : g[0];
  }
  function find(L, t) { return L.filter(function (r) { return r[0].test(t || ''); })[0]; }
  function ire(kz) { return find(IRE, kz.ireru) || [0, 'kumi', kz.ireru || '1つ分', '']; }
  function mono(kz) { var m = find(MONO, kz.mono); return m ? m[1] : 'blk'; }
  function nm(kz) { return ire(kz)[1] === 'kumi' ? 'わ' : ire(kz)[2]; }                       // 声と文に使う、入れ物の名前。決まった絵が無い時は「わ」
  function mn(kz) { return find(MONO, kz.mono) ? kz.mono : 'ブロック'; }
  function per(kz) { return nm(kz) + (ire(kz)[1] === 'sara' ? ' 1まい' : ' 1つ'); }
  function naka(kz) { return per(kz) + (ire(kz)[1] === 'sara' ? 'に のっている ' : 'に 入《はい》っている ') + (find(MONO, kz.mono) ? mn(kz) : '物《もの》'); }   // 「1つ分」の言いかえ
  function cnt(kz, n) { return ire(kz)[1] === 'sara' ? n + 'まい' : n + 'つ'; }
  function src(n) { return BASE + n + '.webp' + VER; }
  function img(n, c, st) { return '<img class="' + c + '" src="' + src(n) + '" alt="" draggable="false"' + (st ? ' style="' + st + '"' : '') + '>'; }

  // ---- 文から読む ----
  function plain(t) { return String(t).replace(/《[^》]*》/g, '').replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); }).replace(/\s+/g, ''); }
  function good(k) { var i = function (n) { return n % 1 === 0 && n >= 1 && n <= 9; }; return k && i(k.hitotsu) && i(k.ikutsu) && /^(hitotsu|ikutsu|zenbu)$/.test(k.kiku) ? k : null; }
  function want(k) { return k.kiku === 'hitotsu' ? k.hitotsu : k.kiku === 'ikutsu' ? k.ikutsu : k.hitotsu * k.ikutsu; }
  function num(v) { var m = /\d+/.exec(plain(v)); return m ? +m[0] : NaN; }
  function of(x) {
    if (!x || !x.q) return null; if (x.kz) return good(x.kz) && num(x.a) === want(x.kz) ? x.kz : null;
    var t = plain(x.q), m = /^(\d)[×x](\d)(?:は？?|＝[□？])?$/.exec(t), k; if (m) return done({ ireru: '', mono: '', hitotsu: +m[1], ikutsu: +m[2], tani: 'こ', kazoe: 'つ', kiku: 'zenbu' });
    if (/のこり|残り|ちがい|おつり|わけ|分け|あと|もらう|もらい|たべ|食べ|あまり/.test(t)) return null;
    var C = 'おさら|さら|\u76bf|ふくろ|\u888b|はこ|箱|ケース|れつ|列|組|かご|たば', U = '(こ|個|本|ほん|ひき|びき|ぴき|まい|枚|人|さつ|台|だい|つぶ)', h = 0, u = 'こ', n = 0, a;
    if ((a = new RegExp('(\\d+)' + U + 'ずつ').exec(t))) { h = +a[1]; u = a[2]; }
    else if ((a = /(\d+)(?:＋\1)+(?!\d)/.exec(t))) { h = +a[1]; n = a[0].split('＋').length; }
    else if ((a = new RegExp('(\\d+)' + U + '(?:と\\1\\2)+').exec(t))) { h = +a[1]; u = a[2]; n = a[0].split('と').length; }
    else if ((a = new RegExp('(?:どの|1(?:' + C + '|まい|つ))[^。]*?に[はも]?[^。0-9]*?(\\d+)' + U).exec(t))) { h = +a[1]; u = a[2]; }
    var b = new RegExp('(?:' + C + ')[がをは]?([2-9])(?!\\d)(?:まい|枚|つ|こ|はこ|組)').exec(t) || new RegExp('(?:^|\\D)([2-9])(?:まい|枚|つ|こ)の(?:' + C + ')').exec(t), l = t.match(new RegExp('(\\d+)(?:' + C + ')', 'g')) || [], c = new RegExp(C).exec(t);
    if (b) { if (n && n !== +b[1]) return null; n = +b[1]; } else l.forEach(function (s) { if (parseInt(s, 10) !== 1) n = n || parseInt(s, 10); });
    if (!h || !n || !c) return null;
    // うその絵を出さない：順番の言葉（1まい目・2まい目）、ほかの数、入れ物が2種類（1はこに 2れつ）がある文は、読めない事にする
    if (/(?:まい|枚|つ|こ|個|はこ|箱|番|さら|ふくろ)[目め]/.test(t) || (t.match(/\d+/g) || []).some(function (s) { return +s !== 1 && +s !== h && +s !== n; }) || h !== 1 && new RegExp('(?:^|[^\\d])1' + U + '(?![にの]|あた)').test(t)) return null;
    if ([/さら|\u76bf/, /ふくろ|\u888b/, /はこ|箱/, /ケース/, /れつ|列/, /組/, /かご/, /たば/].filter(function (e) { return e.test(t); }).length > 1) return null;
    if (futatsu(t, h, U, n, C)) return null;
    var q = t.split(/[。]/).filter(function (s) { return /何|なん|いくつ/.test(s); }).pop() || '', kk = /ぜんぶ|全部|みんな|あわせて/.test(q) ? 'zenbu' : /1つ分|1まい分/.test(q) ? 'hitotsu' : /いくつ分/.test(q) ? 'ikutsu' : /ずつ/.test(q) ? 'hitotsu' : new RegExp('(?:何|なん)(?:' + C + '|つ分)|(?:' + C + ')[はが](?:何|なん|いくつ)').test(q) ? 'ikutsu' : '';
    return done({ ireru: c[0], mono: !K.e ? '' : u === '人' ? '人' : pick(t, h, n), hitotsu: h, ikutsu: n, tani: u, kazoe: '', kiku: kk });
    function done(z) { return good(z) && num(x.a) === want(z) ? z : null; }   // 答えと合わない時は、読みちがいなので出さない
  }
  // 物が2種類の文か。文の中の数（1と、「2この いくつ分」の数は のぞく。「6こと 6こ」「3＋3＋3」は1回）が3つ以上・「ずつ」の付く数が2回・それぞれ・「あめと ガムを 2こずつ」。どの数を聞かれているか決められないので、絵を出さない
  function futatsu(t, h, U, n, C) {
    var v = /(\d+)[^\d。、]{0,3}[のが]「?いくつ分/.exec(t); if (v && +v[1] !== h) return true;   // 「1この いくつ分」が、読んだ1つ分とちがう
    if (h !== 1 && /[をがは]1(?:つ|こ|個|本|ぽん|ぴき|まい|枚|さつ|台|だい)(?![にのがぶ分]|あた)/.test(t)) return true;   // 「りんごを 2こ、パンを 1つ」
    // 「ふくろが 3つ…3つの ふくろに」「…ふくろ 3つで」は、同じ数の言い直し。「赤い ふくろが 3つ、青い ふくろが 3つ」は別の物なので、文や区切りの始まりにある時だけ
    var W = '(?:まい|枚|つ|こ|はこ|組)', m = 0; t = t.replace(new RegExp('(^|[。、])(?:((?:' + C + ')[がをは]?)' + n + '(?=' + W + ')|' + n + '(?=' + W + 'の(?:' + C + ')))', 'g'), function (z, a, c) { return m++ ? a + (c || '') : z; });
    var s = t.replace(/\d+[^\d。、]{0,3}[のが](?=「?いくつ分)/g, '').replace(new RegExp('(\\d+' + U + ')(?:と\\1)+', 'g'), '$1').replace(/(\d+)(?:＋\1)+/g, '$1'), T = '[^ひおるくすつうむにのはがをも。、\\d]と[^。、\\d]{1,8}[をが]', N = h + U;
    return (s.match(/\d+/g) || []).filter(function (v) { return +v !== 1; }).length > (h === 1 ? 1 : 2) || (t.match(/\d[^\d。、]{0,3}ずつ/g) || []).length > 1 || /それぞれ/.test(t) || new RegExp(T + '[^。、\\d]{0,8}' + N).test(s) || new RegExp(N + '(?:ずつ)?[^。、\\d]{0,6}' + T).test(s);
  }
  // 問題の文の数に色を付ける。KY（ふりがな）の前に印を入れ、後で色に替える
  function color(q, kz, KY) {
    var W = 'まい|枚|つ|はこ|箱|さら|ふくろ|\u888b|れつ|列|組';
    return KY(String(q).replace(/(\d+)(?=(\s*(?:《[^》]*》)?)([^\d\s]{0,3}))/g, function (d, _, s, a) {
      var h = +d === kz.hitotsu, i = +d === kz.ikutsu, w = new RegExp('^(' + W + ')').test(a) && !/^[^。、]*ずつ/.test(a); if (d === '1' && !/ずつ/.test(a)) return d;
      return h && !(i && w) && !(w && !/^まい|^枚/.test(a)) ? '\uE001' + d + '\uE003' : i ? '\uE002' + d + '\uE003' : h ? '\uE001' + d + '\uE003' : d;
    })).replace(/\uE001/g, '<b class="kz1">').replace(/\uE002/g, '<b class="kz2">').replace(/\uE003/g, '</b>');
  }

  // ---- 絵 ----
  // 中の物の並べ方。同じ数は、いつも同じ並び
  function rows(n) { return n <= 3 ? [n] : n === 4 ? [2, 2] : n === 5 ? [3, 2] : n === 6 ? [3, 3] : n === 7 ? [4, 3] : n === 8 ? [4, 4] : n === 9 ? [3, 3, 3] : [5, 5]; }
  function items(kz, n) {
    var b = BOX[ire(kz)[1]], r = rows(n), w = Math.max.apply(null, r), sz = Math.min(b[3] / w, b[4] / r.length, 36), z = sz * (/ame|enpitsu/.test(mono(kz)) ? 0.86 : 1), o = '', k = 0; if (!n) return '';   // あめは、となりと つながって見えないよう 間をあける
    r.forEach(function (c, j) { for (var i = 0; i < c; i++, k++) o += img(mono(kz), 'kzm', 'left:' + (b[1] + b[3] / 2 + (i - c / 2) * sz + (sz - z) / 2).toFixed(1) + '%;top:' + (b[2] + b[4] / 2 + (j - r.length / 2) * sz + (sz - z) / 2).toFixed(1) + '%;width:' + z.toFixed(1) + '%'); });
    return o;
  }
  function cell(kz, n) { var t = ire(kz)[1], h = BOX[t][0] * 100, w = h > 100 ? 1e4 / h : 100; return img(t, 'kzb', 'width:' + w.toFixed(1) + '%;left:' + ((100 - w) / 2).toFixed(1) + '%') + '<span class="kzi">' + items(kz, n) + '</span>' + (t === 'fukuro' ? img('fukuro_mae', 'kzb kzr', 'width:' + w.toFixed(1) + '%;left:' + ((100 - w) / 2).toFixed(1) + '%') : ''); }
  function html(kz, o) {
    css(); var n = kz.ikutsu, c = n <= 5 ? n : Math.ceil(n / 2), s = ''; for (var i = 0; i < n; i++) s += '<span class="kzc">' + cell(kz, kz.hitotsu) + '</span>';
    return '<div class="kzh novb" role="img" aria-label="' + nm(kz) + 'が ' + cnt(kz, n) + '" style="grid-template-columns:repeat(' + c + ',minmax(0,' + (o && o.max || 92) + 'px))">' + s + '</div>';
  }
  function best(W, H, n) { var r = { s: 0, c: 1 }; for (var c = 1; c <= n; c++) { var g = 6, s = Math.min((W - (c - 1) * g) / c, (H - (Math.ceil(n / c) - 1) * g) / Math.ceil(n / c)); if (s > r.s) r = { s: s, c: c }; } return r; }
  function fig(box, kz, o) {
    css(); o = o || {}; var max = o.max || kz.ikutsu || 1, L = [], n = 0, d = document.createElement('div'), ro = null; d.className = 'kzf novb'; box.appendChild(d);
    function fit() { var W = d.clientWidth, H = d.clientHeight; if (!W || !H) return; var b = best(W, H, max), s = Math.min(b.s, o.big || 260), rn = Math.ceil(max / b.c), g = 6; L.forEach(function (e, i) { var y = Math.floor(i / b.c), x = i % b.c; e.style.width = e.style.height = s + 'px'; e.style.left = (W - b.c * s - (b.c - 1) * g) / 2 + x * (s + g) + 'px'; e.style.top = (H - rn * s - (rn - 1) * g) / 2 + y * (s + g) + 'px'; }); }
    function add(i) { var e = document.createElement(o.tap ? 'button' : 'div'); if (o.tap) { e.type = 'button'; e.setAttribute('aria-label', nm(kz) + ' ' + (i + 1)); e.addEventListener('click', function () { o.tap(i); }); } e.className = 'kzc'; e.innerHTML = cell(kz, o.fill == null ? kz.hitotsu : o.fill); d.appendChild(e); L[i] = e; }
    var F = {
      set: function (k) { k = Math.max(0, Math.min(max, k)); while (L.length < k) add(L.length); while (L.length > k) d.removeChild(L.pop()); n = k; fit(); return n; },
      mark: function (i) { L.forEach(function (e, j) { e.classList.toggle('kzon', i === j); }); },
      num: function (i, t) { var e = L[i], b = e && e.querySelector('.kzn'); if (!e) return; if (!b) { b = document.createElement('i'); b.className = 'kzn'; e.appendChild(b); } b.textContent = t; },
      fill: function (i, k) { if (L[i]) L[i].querySelector('.kzi').innerHTML = items(kz, k); },
      el: function (i) { return L[i]; }, fit: fit, get n() { return n; }, off: function () { if (ro) ro.disconnect(); d.remove(); }
    };
    if (root.ResizeObserver) { ro = new ResizeObserver(fit); ro.observe(d); } F.set(o.n == null ? kz.ikutsu : o.n); return F;
  }

  // ---- まちがえた時の一言 ----
  function miss(kz, v) {
    var n = num(v), h = kz.hitotsu, i = kz.ikutsu, all = h * i, I = nm(kz), M = mn(kz), go = kz.kiku === 'hitotsu' ? naka(kz) + 'を、指《ゆび》で かぞえよう。' : kz.kiku === 'ikutsu' ? I + 'を、指《ゆび》で 1つずつ かぞえよう。' : I + 'に ' + M + 'を 入《い》れて、同《おな》じ ' + I + 'を ならべよう。';
    if (h !== i && kz.kiku === 'hitotsu' && n === i) return n + 'は、' + I + 'の 数《かず》だよ。' + go;
    if (h !== i && kz.kiku === 'ikutsu' && n === h) return n + 'は、' + naka(kz) + 'の 数《かず》だよ。' + go;
    if (kz.kiku !== 'zenbu' && n === all) return n + 'は、' + (find(MONO, kz.mono) ? M + ' ' : '') + 'ぜんぶの 数《かず》だよ。' + go;
    if (kz.kiku === 'zenbu' && n === h + i && n !== all) return h + 'と ' + i + 'を たすと、' + I + 'の 数《かず》も まざるよ。' + go;
    return go;
  }

  // ---- 指で動かすヒント ----
  function open(o) {
    css(); return new Promise(function (ok) {
      var kz = o.kz, KY = o.KY || function (t) { return t; }, I = nm(kz), M = mn(kz), h = kz.hitotsu, n = kz.ikutsu, u = find(MONO, kz.mono) && kz.tani || 'こ', d = document.createElement('div'), F = null, at = 0, R = { done: false }, busy = 0;
      var ST = kz.kiku === 'hitotsu' ? [erabu, kazoeru, owari] : kz.kiku === 'ikutsu' ? [ireru, narabeta, owari] : [ireru, fuyasu, shiki, owari];
      d.className = 'ov mid kzo'; d.innerHTML = '<div class="panel kzp"><div class="kzt"><b class="grow"></b><button data-kz="end">もどる</button></div><div class="kzq">' + color(o.x.q, kz, KY) + '</div><div class="kzs">' + ['hitotsu', 'ikutsu', 'zenbu'].map(function (k, i) { return '<span class="s' + (i + 1) + (k === kz.kiku ? ' ask' : '') + '"><i>' + '①②③'[i] + '</i>' + ['1つ分', 'いくつ分', 'ぜんぶ'][i] + (k === kz.kiku ? '<small>きかれている 所</small>' : '') + '</span>'; }).join('') + '</div><div class="kzg"></div><div class="kzw" aria-live="polite"></div><div class="kzd"></div></div>';
      document.body.appendChild(d); var G = q('.kzg'), W = q('.kzw'), D = q('.kzd');
      q('[data-kz=end]').addEventListener('click', end); go(0);
      function q(s) { return d.querySelector(s); }
      function end() { if (o.tap) o.tap(); if (F) F.off(); d.remove(); document.querySelectorAll('.kzgo').forEach(function (e) { e.remove(); }); ok(R); }
      function iro(t) { return KY(t).replace(/\[1:(\d)\]/g, '<b class="kz1">$1</b>').replace(/\[2:(\d)\]/g, '<b class="kz2">$1</b>'); }   // [1:6] ＝1つ分の色、[2:4] ＝いくつ分の色（KY は < を字にするので、後から色を付ける）
      function say(t, soft) { W.innerHTML = '<span>' + iro(t) + '</span>'; W.classList.toggle('soft', !!soft); if (o.say) o.say(t.replace(/\[\d:(\d)\]/g, '$1')); }
      function go(i) { at = i; q('.kzt b').textContent = i < ST.length - 1 ? 'あと ' + (ST.length - 1 - i) + 'つで おしまい' : 'できた！'; if (F) { F.off(); F = null; } G.innerHTML = D.innerHTML = ''; ST[i](); }
      function lit(i) { [1, 2, 3].forEach(function (k) { q('.s' + k).classList.toggle('on', k === i); }); }
      function btn(t, f, c) { var b = document.createElement('button'); b.className = c || 'go'; b.innerHTML = iro(t); b.addEventListener('click', function () { if (Date.now() < busy) return; if (o.tap) o.tap(); f(b); }); D.appendChild(b); return b; }
      function next() { if (o.ok) o.ok(); busy = Date.now() + 500; go(at + 1); }
      function big(c) { var b = document.createElement('output'); b.className = 'kzk ' + c; b.textContent = '0'; G.appendChild(b); return b; }

      // ① 1つ分だけ入れる。自分で「できた」を押すまで進まない。入れすぎたら、中の物をさわると出せる
      function ireru() {
        lit(1); var k = 0, off = [], c = big('c1'), p = document.createElement('div'); F = fig(G, kz, { max: 1, n: 1, fill: 0, tap: function () { if (k) { k--; off.pop().style.visibility = ''; put(); if (o.tap) o.tap(); } } });
        p.className = 'kzl'; p.setAttribute('role', 'group'); D.appendChild(p); for (var i = 0; i < 10; i++) tama(p, function (b) { if (k > 8 || b.style.visibility) return false; k++; off.push(b); b.style.visibility = 'hidden'; put(); return true; });   // さわった物が、山から なくなる
        function put() { F.fill(0, k); c.textContent = k; }
        btn('できた', function () { if (k === h) return next(); say('いま ' + k + u + '。' + per(kz) + 'は ' + h + u + 'だよ。' + (k < h ? 'あと ' + (h - k) + u + ' 入《い》れよう。' : I + 'を さわって ' + (k - h) + u + ' 出《だ》そう。'), true); });
        say(per(kz) + 'に、' + M + 'を ' + h + u + ' 入《い》れよう。'); put();
      }
      // 山から1つ。おしても、つまんで運んでもよい
      function tama(p, f) {
        var b = document.createElement('button'), x0, y0, g = null, id = null; b.type = 'button'; b.className = 'kzy'; b.setAttribute('aria-label', M); b.innerHTML = img(mono(kz), ''); p.appendChild(b);
        b.addEventListener('pointerdown', function (e) { if (id !== null) return; e.preventDefault(); id = e.pointerId; x0 = e.clientX; y0 = e.clientY; try { b.setPointerCapture(id); } catch (z) {} g = b.firstChild.cloneNode(); g.className = 'kzgo'; g.style.width = b.firstChild.clientWidth * 1.25 + 'px'; mv(e); document.body.appendChild(g); b.classList.add('up'); });
        b.addEventListener('pointermove', function (e) { if (e.pointerId === id) mv(e); });
        b.addEventListener('pointerup', function (e) { if (e.pointerId !== id) return; var r = G.getBoundingClientRect(), tap = Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) < 14; drop(); if (tap || e.clientY < r.bottom && e.clientY > r.top - 30) { if (f(b) && o.tap) o.tap(); } });
        b.addEventListener('pointercancel', drop); b.addEventListener('click', function (e) { if (e.detail === 0 && f(b) && o.tap) o.tap(); });   // キーボード・コントローラー
        function mv(e) { if (g) { g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px'; } } function drop() { id = null; if (g) g.remove(); g = null; b.classList.remove('up'); }
      }
      // ② 同じ物を ふやす。1つふやすたびに、足し算が1つのびる
      function fuyasu() {
        lit(2); var k = 1, c = big('c2'), s = document.createElement('div'); s.className = 'kze'; F = fig(G, kz, { max: n <= 3 ? 4 : n <= 5 ? 6 : 9, n: 1, tap: function (i) { if (k > 1 && i === k - 1) { k--; put(); if (o.tap) o.tap(); } } });
        D.appendChild(s); btn('＋ ' + I + 'を ふやす', function () { if (k < (n <= 3 ? 4 : n <= 5 ? 6 : 9)) { k++; put(); } }, 'kzf1');
        btn('できた', function () { if (k === n) return next(); say('いま ' + I + 'は ' + cnt(kz, k) + '。もんだいは ' + cnt(kz, n) + 'だよ。' + (k < n ? 'ふやそう。' : 'さいごの ' + I + 'を さわって へらそう。'), true); });
        function put() { F.set(k); F.mark(k - 1); for (var i = 0; i < k; i++) F.num(i, i + 1); c.textContent = k; s.innerHTML = new Array(k + 1).join('x').split('').map(function () { return '<b class="kz1">' + h + '</b>'; }).join(' ＋ '); }
        say('同《おな》じ ' + I + 'を ' + cnt(kz, n) + 'に しよう。'); put();
      }
      // ③ 式をえらぶ。数を たしてしまう まちがいと、くらべる
      function shiki() {
        lit(3); F = fig(G, kz, {}); for (var i = 0; i < n; i++) F.num(i, i + 1); say('[1:' + h + ']' + u + 'ずつが [2:' + n + ']つ分。式《しき》は どっち？');
        var L = [['×', 1]].concat(h === 2 && n === 2 ? [] : [['＋', 0]]); if ((h + n) % 2) L.reverse();
        L.forEach(function (v) { btn('[1:' + h + '] ' + v[0] + ' [2:' + n + ']', function (b) { if (v[1]) return next(); b.disabled = true; say(h + ' ＋ ' + n + 'だと、' + M + 'と ' + I + 'を たす ことに なるよ。もう1つの 式《しき》を おそう。', true); }, 'kzx'); });
      }
      // 「1つ分」を聞かれた時：入れ物を1つ えらんで、その中だけを数える
      function erabu() { lit(1); F = fig(G, kz, { tap: function () { if (Date.now() < busy) return; if (o.tap) o.tap(); next(); } }); say('きかれているのは、' + naka(kz) + 'の 数《かず》。' + I + 'を 1つ さわろう。'); }
      function kazoeru() {
        lit(1); var k = 0, c = big('c1'); F = fig(G, kz, { max: 1, n: 1 }); c.textContent = '';
        F.el(0).querySelectorAll('.kzm').forEach(function (m) { m.classList.add('tch'); m.addEventListener('click', function () { if (m.dataset.on) return; m.dataset.on = 1; k++; m.classList.add('hit'); var t = document.createElement('i'); t.className = 'kzn n1'; t.textContent = k; t.style.left = parseFloat(m.style.left) + parseFloat(m.style.width) * 0.3 + '%'; t.style.top = parseFloat(m.style.top) + parseFloat(m.style.width) * 0.3 + '%'; F.el(0).appendChild(t); if (o.tap) o.tap(); }); });
        btn('できた', function () { if (k === h) return next(); say('まだ さわっていない ' + M + 'が あるよ。', true); }); say(naka(kz) + 'を、1つずつ さわって かぞえよう。');
      }
      function narabeta() {
        lit(2); var k = 0, on = {}; F = fig(G, kz, { tap: function (i) { if (on[i]) return; on[i] = 1; k++; F.num(i, k); if (o.tap) o.tap(); } });
        btn('できた', function () { if (k === n) return next(); say('まだ さわっていない ' + I + 'が あるよ。', true); }); say('きかれているのは、' + I + 'の 数《かず》。1つずつ さわって かぞえよう。');
      }
      function owari() {
        R.done = true; lit(kz.kiku === 'hitotsu' ? 1 : kz.kiku === 'ikutsu' ? 2 : 3); var a = kz.kiku === 'zenbu'; F = fig(G, kz, a ? {} : kz.kiku === 'hitotsu' ? { max: 1, n: 1 } : {}); if (a) for (var i = 0; i < n; i++) F.num(i, i + 1);
        if (a) { var s = document.createElement('div'); s.className = 'kze'; s.innerHTML = '<span class="nw">' + new Array(n + 1).join('x').split('').map(function () { return '<b class="kz1">' + h + '</b>'; }).join(' ＋ ') + '</span><span class="nw">＝ <b class="kz1">' + h + '</b> × <b class="kz2">' + n + '</b></span>'; D.appendChild(s); }
        btn('もんだいに 答《こた》える', end); say(a ? h + 'を ' + n + '回《かい》 たすのと、' + h + ' × ' + n + 'は 同《おな》じだよ。ぜんぶの 数《かず》を 答《こた》えよう。' : kz.kiku === 'hitotsu' ? 'いま かぞえた 数《かず》が「1つ分《ぶん》」。もんだいに 答《こた》えよう。' : 'いま かぞえた 数《かず》が「いくつ分《ぶん》」。もんだいに 答《こた》えよう。');
      }
    });
  }

  var put1 = false;
  function css() {
    if (put1 || !root.document) return; put1 = true; var s = document.createElement('style'); s.textContent =
      '.kz1{color:#c2410c}.kz2{color:#0b57b0}.kzh{display:grid;justify-content:center;gap:6px;margin:6px auto;max-width:100%}.kzc{position:relative;display:block;aspect-ratio:1;padding:0;margin:0;border:0;background:none;box-shadow:none;min-width:0;min-height:0;border-radius:14px}.kzb{position:absolute;left:0;bottom:0;pointer-events:none}.kzi{position:absolute;inset:0}.kzm{position:absolute;aspect-ratio:1;object-fit:contain;pointer-events:none}.kzr{z-index:1}'
      + '.kzf{position:absolute;inset:4px}.kzf .kzc{position:absolute;touch-action:manipulation}.kzf .kzon{outline:4px solid #1f7ae0;outline-offset:-1px;background:rgba(31,122,224,.10)}.kzn{position:absolute;right:0;top:0;z-index:2;min-width:1.5em;height:1.5em;border-radius:1em;background:#0b57b0;color:#fff;font:800 clamp(14px,2.2vw,20px)/1.5 inherit;font-style:normal;text-align:center;pointer-events:none}.kzn.n1{right:auto;background:#c2410c}'
      + '.kzo{background:rgba(20,16,40,.72)}.kzo .kzp{max-width:820px;height:min(92vh,820px);max-height:92vh;display:flex;flex-direction:column;gap:8px;overflow:hidden}.kzt{display:flex;align-items:center;gap:8px;font-size:clamp(17px,2.4vw,22px);color:var(--gob,#b85400)}.kzt .grow{flex:1}.kzt button{min-height:44px;font-size:17px;padding:4px 16px}.kzp:has(>.vb) .kzt{padding-right:56px}.kzq{font-size:clamp(18px,2.7vw,25px);line-height:1.7;text-align:center;font-weight:700}.kzq .kz1,.kzq .kz2{font-size:1.25em}'
      + '.kzs{display:flex;gap:6px}.kzs span{flex:1;position:relative;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:0 5px;border:3px solid #d9c9a6;border-radius:10px;padding:3px 4px;font-weight:800;font-size:clamp(15px,2.2vw,20px);line-height:1.35;color:#6b5d4c;background:#fff}.kzs i{font-style:normal}.kzs small{flex-basis:100%;text-align:center;font-size:.68em;line-height:1.25}.kzs .ask{border-style:dashed;border-color:#4a3a2a;color:#2b2340}.kzs .on{color:#fff;border-color:transparent}.kzs .s1.on{background:#c2410c}.kzs .s2.on{background:#0b57b0}.kzs .s3.on{background:#4a3a7a}'
      + '.kzg{flex:1 1 0;min-height:110px;position:relative;background:#e9f0d6;border-radius:12px}.kzk{position:absolute;left:10px;top:6px;z-index:3;font-size:clamp(34px,6vw,58px);font-weight:800;line-height:1;pointer-events:none}.kzk.c1{color:#c2410c}.kzk.c2{color:#0b57b0}.kzw{min-height:2.9em;display:grid;place-items:center;text-align:center;font-size:clamp(19px,2.8vw,26px);font-weight:700;line-height:1.45}.kzw.soft{color:#7a3a00}.kzd{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center}.kzd button{min-height:56px;font-size:clamp(18px,2.6vw,24px);padding:4px 22px}.kzd .kzx{flex:1;max-width:240px;font-size:clamp(26px,4.4vw,38px)}.kze{flex-basis:100%;display:flex;flex-wrap:wrap;justify-content:center;gap:0 10px;font-size:clamp(20px,3.4vw,30px);font-weight:800;line-height:1.3;min-height:1.3em}.kze .nw{white-space:nowrap}'
      + '.kzl{flex-basis:100%;display:grid;grid-template-columns:repeat(10,minmax(0,64px));justify-content:center;gap:2px}.kzd .kzy{min-width:0;min-height:44px;padding:0;border:0;background:none;box-shadow:none;touch-action:none;aspect-ratio:1}.kzy img{width:100%;display:block;pointer-events:none}.kzy.up img{opacity:.25}.kzgo{position:fixed;z-index:200;transform:translate(-50%,-60%);pointer-events:none}.kzm.tch{pointer-events:auto;cursor:pointer}.kzm.hit{filter:brightness(.82)}'
      + '@media(max-width:560px){.kzl{grid-template-columns:repeat(5,minmax(0,58px))}.kzo{padding:6px}.kzo .kzp{padding:10px 8px}}'
      + '@media(max-width:560px) and (max-height:720px) and (orientation:portrait){.kzo .kzp{height:97vh;max-height:97vh;gap:5px;padding:6px 8px}.kzq{font-size:17px;line-height:1.55}.kzg{min-height:80px}.kzw{font-size:18px;line-height:1.4;min-height:0}.kzd{gap:5px}.kzd button{min-height:46px}.kzl{grid-template-columns:repeat(5,minmax(0,46px))}}'
      + '@media(max-height:480px) and (orientation:landscape){.kzo{padding:4px}.kzo .kzp{max-width:none;height:96vh;max-height:96vh;padding:6px 10px;display:grid;grid-template-columns:46% minmax(0,1fr);grid-template-rows:auto auto auto minmax(0,1fr) auto;gap:4px 10px}.kzt{grid-column:2;grid-row:1;font-size:15px;min-height:46px}.kzt button{min-height:36px}.kzq{grid-column:2;grid-row:2;font-size:15px;line-height:1.5}.kzs{grid-column:2;grid-row:3}.kzs span{font-size:13px;border-width:2px;padding:1px 2px}.kzg{grid-column:1;grid-row:1/6;min-height:0}.kzw{grid-column:2;grid-row:4;font-size:17px;min-height:0}.kzd{grid-column:2;grid-row:5;gap:4px}.kzd button{min-height:44px;font-size:17px;padding:2px 14px}.kzl{grid-template-columns:repeat(10,minmax(0,38px))}.kzd .kzy{min-height:34px}.kze{font-size:18px}.kzd .kzx{font-size:24px}}';
    document.head.appendChild(s);
  }
  var K = { e: false,   // e＝文から読んだ物の絵（りんご など）を使うか。今は使わず、中の物は いつもブロックで見せる（ちがう物の絵を出さないため。kz に mono を書いた問題は、その絵）
    of: of, html: html, fig: fig, miss: miss, open: open, color: color, css: css };
  if (typeof module !== 'undefined' && module.exports) module.exports = K; else root.Kakezu = K;
})(typeof window !== 'undefined' ? window : this);
