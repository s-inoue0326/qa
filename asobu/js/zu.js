// 紙の問題（撮った宿題）に、すぐ「絵で ヒント」を付ける部品。AI は使わず、端末の中で その場で作る。画面・保存には触らない
// Zu.of(問題) → hint.js と同じ形 { look, show, say, steps } に、show1（①に出す絵）・iro（文の数の色）・miss（まちがえた時の一言）・ask（式を まちがえた時の小さな問い）・y（数だけの問題）・zu（型の名前）を足した物。作れない時は null
// 作り方：①問いの文から 数を2つ だけ取り出す ②答えと合う計算を さがす（たす・ひく・かける・わる）③1つに決まれば、その計算の絵を出す
//   文の意味を当てに行かない。数が3つ以上・答えと合わない・2通りに読める時は null（ちがう絵を出すより、出さない）。言葉（のこり・ちがい など）は、絵にそえる文を選ぶためだけに使い、分からなければ、どの文にも合う言い方にする
// 新しい型を足す時：計算が1回なら 下の KATA に1行。計算が2回以上なら、問題に zu（「135*6;1000-@1」の形。@1＝1つ目の答え）を付ける。どちらも、答えと合うかを ここで必ず確かめる。足した後は node asobu/test/zu.js
// 出せなかった問題は s.zun に番号が残る（ui.js）。多い形から KATA に足す。どの問題に出て、どの問題に出ないかは node asobu/test/zu_wariai.js <まとまりの JSON…>
(function (root) {
  'use strict';
  var Hint = typeof module !== 'undefined' ? require('./hint.js') : root.Hint;
  // 言葉の型。q＝聞いている文の形（数は入れない）。look＝①の文、al・l1・l2＝帯の字（l1 は引く数・1つ目の数、l2 は聞かれている所・2つ目の数）。上から順に見て、最後の行は どの文にも合う言い方
  var NAN = '(?:何|なん|いくつ|どれだけ|どれくらい)';
  var KATA = {
    '-': [
      { id: 'nokori', q: new RegExp('(?:のこり|残り|のこっ|残っ)[^、をに\\d]{0,9}' + NAN), look: 'はじめは Aだね。そこから Bが へった。「のこり」は どこかな？', al: 'はじめ A', l1: 'へった B', l2: '？ のこり' },
      { id: 'chigai', q: new RegExp('(?:ちがい|違い)[^、\\d]{0,9}' + NAN + '|(?:どちら|どっち)[^\\d]*' + NAN + '|' + NAN + '[^、\\d]{0,6}(?:(?:多|おお|少な|すくな|長|なが|短|みじか|高|たか|低|ひく|重|おも|軽|かる)[いく]|大き|おおき|小さ|ちいさ)'), look: 'Aと Bを くらべるよ。長《なが》さが ちがう 所《ところ》は どこかな？', kura: 1 },
      { id: 'hiku', look: '長《なが》い テープが A。その中《なか》の Bは 分《わ》かっているね。聞《き》かれているのは「？」の 所《ところ》だよ。', al: 'A', l1: 'B', l2: '？' }
    ],
    '+': [
      { id: 'awase', q: new RegExp('(?:ぜんぶ|全部|あわせ|合わせ|みんな|合計)[^\\d]{0,14}' + NAN), look: 'Aと Bが あるね。「ぜんぶ」は、どこから どこまでかな？', al: '？ ぜんぶ', l1: 'A', l2: 'B' },
      { id: 'tasu', look: 'Aと Bを つないだ テープだよ。聞《き》かれているのは「？」の 長《なが》さ 全部《ぜんぶ》だよ。', al: '？', l1: 'A', l2: 'B' }
    ],
    '*': [{ id: 'kakeru', look: '1つ分《ぶん》が A。それが B回《かい》 ならんでいるね。聞《き》かれているのは、全部《ぜんぶ》の 長《なが》さだよ。' }],
    '/': [
      { id: 'ikutsubun', ko: 1, look: '全部《ぜんぶ》で A。Bずつ 分《わ》けていくよ。Bが いくつ分《ぶん》 あるかな？' },
      { id: 'hitotsubun', look: '全部《ぜんぶ》で A。同《おな》じ 長《なが》さで、Bつに 分《わ》けたよ。1つ分《ぶん》は どこかな？' }
    ]
  };
  var OP = { '+': '＋', '-': '−', '*': '×', '/': '÷' }, KETA = ['一', '十', '百'];

  // ---- 文から取り出す ----
  function plain(t) { return String(t).replace(/《[^》]*》/g, '').replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); }).replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/[\s　]+/g, ''); }
  function nums(t) { return (t.match(/\d+/g) || []).map(Number); }
  function kotae(x) { var t = plain(x.a), n = nums(t); return n.length === 1 && !/[\/.．:：]/.test(t) && !/\d[^\d]*[＋−×÷]/.test(t) ? n[0] : null; }
  function calc(o, a, b) { return o === '+' ? a + b : o === '-' ? a - b : o === '*' ? a * b : b && a % b === 0 ? a / b : NaN; }
  function kiku(t) { var l = t.split(/[。？?]/).filter(Boolean); return l.filter(function (s) { return new RegExp(NAN + '|□').test(s); }).pop() || l[l.length - 1] || ''; }
  function put(t, a, b) { return t.replace(/A/g, a).replace(/B/g, b); }
  function step(q, a, d) { var c = [a]; (d || [1, -1, 10, -10, 2]).concat([1, 2, 3]).forEach(function (v) { if (c.length < 4 && a + v >= 0 && c.indexOf(a + v) < 0) c.push(a + v); }); return { q: q, a: String(a), c: c.map(String), n: '' }; }

  // ---- 計算の中身（数だけ）。hint.js の部品を そのまま使い、大きい数の絵だけ、位のブロックと 四角に替える ----
  function dai(a, o, b, x) {
    var z = calc(o, a, b), y, st, h, t; if (o === '+' || o === '-') { if (a < 1 || b < 1 || a > 999 || b > 999 || o === '-' && a <= b) return null; st = 3; y = { k: a + o + b }; }
    else if (o === '*') {
      if (a < 2 || b < 2) return null; if (a < 10 && b < 10) { st = 7; y = { k: a + 'x' + b }; } else if (a < 10 && b < 1000 || a < 100 && b > 99 && b < 1000) { t = a; a = b; b = t; } if (!y) { if (a > 999 || b > 99) return null; st = b < 10 ? 25 : 27; y = { k: a + '×' + b }; }
    } else {
      if (a < 1 || b < 2 || a > 9999) return null; t = Math.floor(a / b); if (isNaN(z)) { if (b > 9 || t < 1 || t > 9) return null; st = 22; z = t + ' あまり ' + a % b; } else if (b < 10) st = t < 2 ? 0 : t < 10 ? 21 : a < 1000 ? 33 : 0; else st = b < 100 && b % 10 && t > 1 && t < 10 ? 38 : 0; if (!st) return null; y = { k: a + '÷' + b };
    }
    y.q = a + ' ' + OP[o] + ' ' + b + ' は？'; y.a = String(z); y.c = [y.a].concat(typeof z === 'number' ? step('', z).c.slice(1) : []); h = Hint.make(st, x ? { k: y.k, q: y.q, a: x.a, c: x.c } : y); if (!h || !h.steps || !h.steps.length) return null;
    var show = h.show, say = h.say, c;
    if ((o === '+' || o === '-') && (a > 99 || b > 99)) { c = blocks(a, o, b); show = c.show; say = c.say; }
    else if (st === 25 || st === 27) { show = { t: 'shikaku', a: ichi(a), b: ichi(b).reverse() }; say = b > 9 && b % 10 ? '四角《しかく》を 分《わ》けて 考《かんが》えるよ。上《うえ》の だんと 下《した》の だんを べつべつに 計算《けいさん》して、最後《さいご》に たそう。' : ichi(a).length > 1 ? '四角《しかく》を 分《わ》けて 考《かんが》えるよ。1つずつ かけて、最後《さいご》に 全部《ぜんぶ》 たそう。' : 'この 四角《しかく》の 大《おお》きさが、答《こた》えだよ。0を 取《と》って 計算《けいさん》して、最後《さいご》に もどそう。'; }
    return { st: st, y: y, look: h.look, show: show, say: say, steps: h.steps, a: a, b: b };
  }
  function ichi(n) { return String(n).split('').map(function (d, i, l) { return d * Math.pow(10, l.length - 1 - i); }).filter(Boolean); }
  // 位のブロック：百の板・十のぼう・一のつぶ。引く時は、足りない位だけ 上の位を 10こに かえ、とる分を点線にする
  function blocks(a, o, b) {
    var A = [a % 10, Math.floor(a / 10) % 10, Math.floor(a / 100)], B = [b % 10, Math.floor(b / 10) % 10, Math.floor(b / 100)], T = [], K = [0, 0];
    if (o === '+') return { show: { t: 'blk', l: [{ n: A }, { n: B, b: 1 }] }, say: '四角《しかく》い 板《いた》は 100、ぼうは 10、つぶは 1。' + (A[0] + B[0] > 9 && A[1] + B[1] > 8 ? 'つぶが 10こで ぼう 1本《ぽん》、ぼうが 10本《ぽん》で 板《いた》 1まいに なるよ。' : A[0] + B[0] > 9 ? 'つぶが 10こ そろったら、ぼう 1本《ぽん》に なるよ。' : A[1] + B[1] > 9 ? 'ぼうが 10本《ぽん》 そろったら、板《いた》 1まいに なるよ。' : '同《おな》じ 形《かたち》どうしを 合《あ》わせよう。') };
    if (A[0] < B[0]) { if (!A[1]) { A[2]--; A[1] = 10; K[1] = 9; T.push('100を ぼう 10本《ぽん》に、その 1本《ぽん》を つぶ 10こに'); } else T.push('ぼう 1本《ぽん》を つぶ 10こに'); A[1]--; K[0] = 10; A[0] += 10; }
    if (A[1] < B[1]) { A[2]--; K[1] = 10; A[1] += 10; T.unshift('100を ぼう 10本《ぽん》に'); }
    return { show: { t: 'blk', l: [{ n: A, x: B, k: K }] }, say: (T.length ? '黄色《きいろ》い わくは、' + T.join('、') + ' かえた 所《ところ》。' : '四角《しかく》い 板《いた》は 100、ぼうは 10、つぶは 1。') + TOTTA(b) };
  }
  function TOTTA(b) { return '点線《てんせん》は、とった ' + b + '。のこりは どれだけかな？'; }
  // ひき算の絵は「とった・のこり」で話す。くらべる問題と、どちらとも言えない問題では、言い方を替える
  function iikae(say, id, b) {
    if (id !== 'chigai' && id !== 'hiku') return say; var s = id === 'chigai' ? '点線《てんせん》は、すくない ほうと 同《おな》じ ' + b + '。青《あお》い 所《ところ》が ちがいだよ。' : '点線《てんせん》は、分《わ》かっている ' + b + '。青《あお》い 所《ところ》が「？」だよ。';
    return say.replace(TOTTA(b), s).replace(/点線は、とった分。(.*)$/, '$1' + s).replace(/^10のわくから .*$/, s);
  }

  // わり算の絵は2つ：Bずつ 分ける（いくつ分）と、Bつに 同じに 分ける（1つ分）。ちがう方を出すと、ちがう考え方を教えてしまう。
  // 言葉を拾って当てるのでなく、下の「決まった文の形」に合う時だけ選ぶ。合わない・両方に合う文は ''（絵なし）。絵を出したい文が出たら、形を1行足す（語をゆるめない）
  var KO = '(?:人|つ|こ|個|まい|枚|本|さつ|冊|ひき|わ|だい|台|円|cm|mm|m|km|L|dL|kg|g|ページ|分|日|時間)', IRE = '(?:人|つ|はこ|箱|ふくろ|袋|さら|皿|本|まい|枚|日|れつ|列|くみ|組|班|はん|チーム|グループ|だい|台)', HAN = '(?:グループ|チーム|班|はん|組|くみ)', KIKU = '(?:何|なん|いくつ)';
  var ITSU = ['B' + KO + '(?:ずつ|の長さに|のながさに)[^\\d]{0,24}?' + KIKU + '[^\\d]{0,14}$', '(?:^|\\D)1' + IRE + 'に(?:つき)?B' + KO + '[^\\d]{0,20}?' + KIKU + '[^\\d]{0,14}$', 'B人の' + HAN + '(?:に(?:分け|わけ)|を(?:作|つく))[^\\d]{0,12}?(?:何' + HAN + '|' + HAN + 'は' + KIKU + ')[^\\d]{0,14}$'];
  var TOU = ['B' + IRE + '(?:で|に|の[^\\d]{1,6}に)[^\\d]{0,24}?1' + IRE + '(?:分|ぶん|の長さ|のながさ)?(?:は|に)?' + KIKU + '[^\\d]{0,14}$', 'B' + IRE + '(?:で|に|の[^\\d]{1,6}に)[^\\d]{0,24}?' + KIKU + '[^\\d]{0,4}ずつ[^\\d]{0,14}$'];
  function warikata(t, b) {
    t = t.replace(/、/g, '').replace(/ひとり|一人/g, '1人').replace(/ひとつ|一つ/g, '1つ').replace(/にん/g, '人'); if (/全員|ぜんいん|みんな|あま|\d人(?:乗|の)り|まで/.test(t)) return '';
    var R = function (s) { return new RegExp(s.replace(/B/g, '(?:^|\\D)' + b)).test(t); };
    var tou = TOU.some(R) && !R('B' + KO + '(?:ずつ|の長さ|のながさ)') && !R('B人の' + HAN), itsu = ITSU.some(function (s) { return new RegExp(s.replace(/^B/, '(?:^|\\D)' + b).replace(/B/, b)).test(t); }) && !new RegExp('1' + IRE + '(?:分|ぶん|の長さ|のながさ)?(?:は|に)?' + KIKU + '|' + KIKU + '[^\\d]{0,4}ずつ').test(t);
    return itsu === tou ? '' : itsu ? 'itsu' : 'tou';
  }
  // 学校の宿題から作った問題：子どもに見せる文（l）の中に、紙に出た式（と、その答え）が出てしまうなら true。F＝紙に出た数の組、kumi＝pack.js の組の書き方。□ は、うめた形でも見る（a＝□ に入る物）
  function deru(l, F, kumi) {
    return l.some(function (v) { var q = v && v.q !== undefined ? v.q : v, a = v && v.a, t, m, re = /(\d+)\s*([＋−×÷])\s*(?=(\d+))/g; if (!q) return false; t = String(q); if (a !== undefined) t = t.replace(/□/g, a) + '。' + a + '。' + (v.n || '') + '。' + (v.m || ''); t = t.replace(/《[^》]*》/g, ''); while ((m = re.exec(t))) if (F.indexOf(kumi(+m[1], m[2], +m[3])) >= 0) return true; return false; });
  }
  function moreru(h, F, kumi) {
    var s = h.show, l = [h.look, h.say].concat(h.steps, (s && s.l || []).filter(function (v) { return typeof v === 'string'; })); if (s && s.t === 'shikaku') s.a.forEach(function (a) { s.b.forEach(function (b) { l.push(a + ' × ' + b); }); }); return deru(l, F, kumi);
  }

  // ---- 型ごと ----
  // 式だけの問題：「37 ＋ 48 は？」
  function shiki(x, t) {
    var m = /^(?:計算|けいさん)?(\d+)([＋+−－\-×÷])(\d+)(?:は[？?]?|[＝=][□？?]?)?$/.exec(t), o, r, d, n; if (!m) return null; o = { '＋': '+', '−': '-', '－': '-', '×': '*', '÷': '/' }[m[2]] || m[2]; d = dai(+m[1], o, +m[3], x); if (!d) return null;
    r = plain(x.a); n = d.y.a.replace(/\s/g, ''); if (r !== n) return null;   // 単位の付いた答えは、式だけの問題でない
    return { zu: 'shiki' + o, look: +m[1] !== d.a ? m[1] + ' × ' + m[3] + 'は、' + d.a + ' × ' + d.b + 'と 同《おな》じ 答《こた》え。' + d.look : d.look, show: d.show, say: d.say, steps: d.steps, y: d.y, miss: function (v) { return Hint.miss(d.st, d.y, d.st === 22 ? plain(v).replace(/あまり/, ' あまり ') : plain(v)); } };
  }
  // 3つの数の たし算・ひき算：左から順に
  function mittsu(x, t) {
    var m = /^(\d+)([＋+−－\-])(\d+)([＋+−－\-])(\d+)(?:は[？?]?|[＝=][□？?]?)?$/.exec(t); if (!m) return null; var o = [m[2], m[4]].map(function (c) { return /[＋+]/.test(c) ? '+' : '-'; }), a = +m[1], b = +m[3], c = +m[5], p = calc(o[0], a, b); if (p < 0 || calc(o[1], p, c) !== kotae(x) || plain(x.a) !== String(kotae(x))) return null;
    var q1 = a + ' ' + OP[o[0]] + ' ' + b, q2 = p + ' ' + OP[o[1]] + ' ' + c;
    return { zu: 'mittsu', look: '数《かず》が 3つ あるね。左《ひだり》から 順《じゅん》に、2つずつ 計算《けいさん》しよう。', show: { t: 'mark', hot: q1, post: ' ' + OP[o[1]] + ' ' + c }, say: '色《いろ》の ついた 所《ところ》を 先《さき》に 計算《けいさん》するよ。', steps: [step(q1 + ' は？', p), { q: 'だから、' + q2 + ' は？', a: x.a, c: x.c.slice(), n: '' }], y: { k: '', q: x.q, a: x.a, c: x.c }, miss: function () { return '左《ひだり》から 順《じゅん》に、もう一度《いちど》 計算《けいさん》してみよう。'; } };
  }
  // 「100を 1こ、10を 2こ あつめた かずは？」：文の数を全部使って、答えと合う時だけ
  function atsume(x, t) {
    var l = [], r = t.replace(/(1000|100|10|1)[をがの](\d+)(?:こ|個|つ|まい|枚)/g, function (_, u, n) { l.push([+u, +n]); return ''; }), s = l.reduce(function (o, p) { return o + p[0] * p[1]; }, 0); if (!l.length || nums(r).length || s !== kotae(x) || s > 999 || l.some(function (p) { return p[1] > 12 || p[0] > 100; }) || !/(かず|数|いくつ|ぜんぶ|なん|何)/.test(r)) return null;
    if (l.some(function (p, i) { return l.some(function (q, j) { return i !== j && p[0] === q[0]; }); })) return null; var n = [0, 0, 0]; l.forEach(function (p) { n[String(p[0]).length - 1] = p[1]; }); var K = l.filter(function (p) { return p[0] > 1; }); if (!K.length) return null;
    return { zu: 'atsume', look: l.map(function (p) { return p[0] + 'が ' + p[1] + 'こ'; }).join('、') + '。それぞれで いくつに なるかな？', show: { t: 'blk', l: [{ n: n }] }, say: (n[2] ? '四角《しかく》い 板《いた》は 100、' : '') + 'ぼうは 10' + (n[0] ? '、つぶは 1' : '') + '。合《あ》わせて いくつかな？', steps: (l.length > 1 ? K.map(function (p) { return step(p[0] + 'が ' + p[1] + 'こで いくつ？', p[0] * p[1], [p[0], -p[0], 1]); }) : [step(K[0][0] + 'が 1こで いくつ？', K[0][0], [-9, 10, 1])]).concat({ q: l.length > 1 ? l.map(function (p) { return p[0] * p[1]; }).join('と ') + 'を 合《あ》わせると？' : K[0][0] + 'が ' + K[0][1] + 'こで いくつ？', a: x.a, c: x.c.slice(), n: '' }), y: { k: '', q: x.q, a: x.a, c: x.c }, miss: function () { return '10や 100が、何《なん》こ あるかを もう一度《いちど》 見《み》てみよう。'; } };
  }
  // 計算が1回の文章題。o＝計算（分かっている時だけ）
  function bun(x, t, o, a, b) {
    var z = kotae(x), l, i, W = kiku(t), k, c, big, hako, jibun = !o; if (z === null || !/[ぁ-んァ-ヶ一-龥]/.test(t.replace(/は[？?]?$/, ''))) return null;
    if (!o) {
      l = nums(t); if (l.length > 2) l = l.filter(function (n) { return n !== 1; }); if (l.length !== 2) return null; a = l[0]; b = l[1]; var p = Math.max(a, b), q = Math.min(a, b); c = ['+', '-', '*', '/'].filter(function (v) { return (v === '-' || v === '/' ? calc(v, p, q) : calc(v, a, b)) === z; });
      if (nums(t).length > 2) c = c.filter(function (v) { return v === '*' || v === '/'; });   // 「1まいに」の 1 を外してよいのは、かけ算・わり算だけ
      if (c.length !== 1) return null; o = c[0]; if (o === '-' || o === '/') { a = p; b = q; }
    }
    if (a < 1 || b < 1 || o === '-' && a <= b) return null;
    // 言葉の問題の中に、数え方の注意がいる物（番目・間の数・時こく）は、帯の絵と合わない
    if (/番目|ばんめ|番め|ばん目|目に|あいだ|間に|かん[にを]|両はし|りょうはし|午前|午後|ごぜん|ごご|\d+時(?!間)|\d+じ(?!か)|平均|へいきん|倍|ばい/.test(t)) return null;
    if (o === '*') { var zu = function (n) { return new RegExp('(?:^|\\D)' + n + '(?:円|えん|[^\\d。、]{1,3}ずつ)').test(t); }; if (a !== b && zu(a) === zu(b)) return null; if (zu(b) && !zu(a)) { i = a; a = b; b = i; } if (b > 12) return null; }
    if (jibun && o === '-' && (Math.ceil(a / b) === z || Math.floor(a / b) === z) && !KATA['-'].some(function (r) { return r.q && r.q.test(W); })) return null;   // 「6人が 4人乗りに 乗ると 何そう」（2そう）は、6−4 と たまたま同じ
    var wk = o === '/' ? warikata(t, b) : ''; if (o === '/' && !wk) return null;
    k = KATA[o].filter(function (r) { return o === '/' ? !!r.ko === (wk === 'itsu') : !r.q || r.q.test(W); })[0]; if (o === '/' && !k.ko && b > 12) return null; if (o === '/' && (a > 999 || b > 99)) return null;
    var d = dai(a, o, b, x); if (!d) return null; big = d.steps.slice(); var end = big.pop().q, S = a + ' ' + OP[o] + ' ' + b, ng = o === '+' ? [Math.max(a, b) + ' − ' + Math.min(a, b)] : o === '-' ? [a + ' ＋ ' + b] : o === '*' ? [a + ' ＋ ' + b] : [a + ' − ' + b, a + ' × ' + b]; if (o === '+' && a === b) ng = [a + ' ＋ ' + (a === 1 ? 2 : 1)];
    var s1 = k.kura ? { t: 'tape2', p: [[a, String(a)], [b, String(b)]], q: '？ ちがい' } : o === '*' ? { t: 'tape', all: '？ ぜんぶ', p: Array.apply(null, Array(b)).map(function () { return [1, String(a), 'a']; }) } : o === '/' ? (k.ko ? { t: 'tape', all: 'ぜんぶ ' + a, p: [[b, String(b), 'b'], [b, String(b), 'b'], [Math.max(b, a - 2 * b), '… いくつ分？']].slice(a / b < 3 ? 1 : 0) } : { t: 'tape', all: 'ぜんぶ ' + a, p: Array.apply(null, Array(b)).map(function (_, j) { return [1, j ? '' : '？', j ? 'a' : 'q']; }) }) : { t: 'tape', all: put(k.al, a, b), p: o === '-' ? [[b, put(k.l1, a, b), 'b'], [a - b, k.l2]] : [[a, String(a)], [b, String(b)]] };
    var y = d.y, M = function (v) { var n = nums(plain(v)); if (n[0] === z) return k.kura ? '数《かず》は 合《あ》っているよ。どちらなのかを、もう一度《いちど》 くらべよう。' : '数《かず》の ほかの 所《ところ》を、見直《みなお》そう。'; return chigau(n[0]) ? '何《なに》を 聞《き》かれているか、絵《え》を 見《み》て たしかめよう。' : Hint.miss(d.st, y, String(n[0])); };
    function chigau(n) { return ['+', '-', '*', '/'].some(function (v) { return v !== o && calc(v, Math.max(a, b), Math.min(a, b)) === n; }); }   // ちがう計算をした答え
    var F = { q: 'どの 式《しき》で 計算《けいさん》する？', a: S, c: [S].concat(ng), n: '' };
    return { zu: k.id, look: put(k.look, a, b), show1: s1, show: d.show, say: o === '/' && !k.ko && d.show.t === 'rows' ? b + ' つに 1こずつ くばると、よこ 1列《れつ》。何列《なんれつ》 できるかな？' : iikae(d.say, k.id, b), steps: [F].concat(big, { q: S === end.replace(/ は？$/, '') ? S + ' は？' : end, a: x.a, c: x.c.slice(), n: '' }), y: y, iro: o === '*' || o === '/' && !k.ko ? [a] : [a, b], miss: M, ask: function (v) { return chigau(nums(plain(v))[0]) ? { q: '「？」を 出《だ》す 式《しき》は、どちらかな？', a: S, c: [S].concat(ng), n: S, m: M(v), fig: s1 } : null; } };
  }
  // 計算が2回以上の問題。問題に付いた zu（撮った時に AI が作った材料）を、文の数と答えで確かめてから使う
  function kasane(x, t) {
    var L = String(x.zu).split(';'), N = nums(t), v = [], S, bad = L.length > 3; if (!/^[\d@+\-*\/;]+$/.test(x.zu)) return null;
    S = L.map(function (s) { var m = /^(@?\d+)([-+*\/])(@?\d+)$/.exec(s), g = function (w) { if (w[0] === '@') return v[w.slice(1) - 1]; if (N.indexOf(+w) < 0) bad = true; return +w; }; if (!m) { bad = true; return {}; } var a = g(m[1]), b = g(m[3]), r = a === undefined || b === undefined ? NaN : calc(m[2], a, b); if (!(r > 0) || r > 9999) bad = true; v.push(r); var s0 = { o: m[2], a: a, b: b, z: r, A: m[1], B: m[3] }; if (m[2] === '*') { var zu = function (w) { return w[0] !== '@' && new RegExp('(?:^|\\D)' + w + '(?:円|えん|[^\\d。、]{1,3}ずつ)').test(t); }, za = zu(m[1]), zb = zu(m[3]); if (m[1][0] !== '@' && m[3][0] !== '@' && a !== b && za === zb) bad = true; if (zb && !za) bad = true; } if (m[2] === '/' && !(s0.w = m[3][0] === '@' ? '' : warikata(t, b))) bad = true; return s0; });
    var z = kotae(x); if (bad || z === null || v[v.length - 1] !== z) return null; if (S.length === 1) return bun(x, t, S[0].o, S[0].a, S[0].b);
    for (var i = 1; i <= S.length - 1; i++) if (x.zu.indexOf('@' + i) < 0) return null;   // 途中の答えを使わない材料は、つながっていない
    var nm = function (w, n) { return w[0] === '@' ? '①②③'[w.slice(1) - 1] + 'の 答《こた》え' : String(n); }, fig = function (s, i) {
      var q = i + 1 < S.length ? '①②③'[i] : '？', A = s.A[0] === '@' ? '①②③'[s.A.slice(1) - 1] : String(s.a), B = s.B[0] === '@' ? '①②③'[s.B.slice(1) - 1] : String(s.b);
      return s.o === '+' ? { t: 'tape', all: q, p: [[s.a, A], [s.b, B]] } : s.o === '-' ? { t: 'tape', all: A, p: [[s.b, B, 'b'], [s.z, q, 'q']] } : s.o === '*' && s.b < 13 ? { t: 'tape', all: q, p: Array.apply(null, Array(s.b)).map(function () { return [1, A, 'a']; }) } : s.o === '/' && s.w === 'itsu' ? { t: 'tape', all: A, p: [[s.b, B, 'b'], [s.b, B, 'b'], [Math.max(s.b, s.a - 2 * s.b), i + 1 < S.length ? '… ' + q : '… いくつ分？', 'q']].slice(s.z < 3 ? 1 : 0) } : s.o === '/' && s.b < 13 ? { t: 'tape', all: A, p: Array.apply(null, Array(s.b)).map(function (_, j) { return [1, j ? '' : q, j ? 'a' : 'q']; }) } : null;
    }, G = S.map(fig); if (G.some(function (g) { return !g; })) return null;
    return { zu: 'kasane', look: '計算《けいさん》が ' + S.length + '回《かい》 いるよ。まず、「①」の 数《かず》を 出《だ》そう。', show1: G[0], show: { t: 'narabi', l: G }, say: S.slice(1).every(function (s, i) { return s.A === '@' + (i + 1) || s.B === '@' + (i + 1); }) ? '上《うえ》から 順《じゅん》に 考《かんが》えよう。①の 答《こた》えを、次《つぎ》の テープで 使《つか》うよ。' : '上《うえ》から 順《じゅん》に 考《かんが》えよう。①と ②の 答《こた》えを、最後《さいご》の テープで 使《つか》うよ。',
      steps: S.map(function (s, j) { var e = s.a + ' ' + OP[s.o] + ' ' + s.b, c; if (j + 1 < S.length) { c = step('①②③'[j] + 'は、' + e + '。いくつ？', s.z, [10, -10, 1]); return c; } return { q: nm(s.A, s.a) + 'と ' + nm(s.B, s.b) + 'を 使《つか》うよ。' + e + ' は？', a: x.a, c: x.c.slice(), n: '' }; }), y: { k: '', q: x.q, a: x.a, c: x.c }, iro: [],
      miss: function (w) { var n = nums(plain(w))[0]; return S.slice(0, -1).some(function (s) { return s.z === n; }) ? 'それは とちゅうの 答《こた》えだよ。聞《き》かれているのは 何《なに》かな？' : 'とちゅうの 計算《けいさん》を、1つずつ たしかめよう。'; } };
  }
  function of(x) {
    try { if (!x || !x.q || !x.a || !x.c || x.c.indexOf(x.a) < 0) return null; var t = plain(x.q), h = shiki(x, t) || mittsu(x, t) || atsume(x, t) || (/[.．]\d|\d\/\d|分の/.test(t.replace(/\d+分の(?!\d|いくつ)/g, '')) ? null : (x.zu && kasane(x, t)) || bun(x, t)); return h || null; }
    catch (e) { if (root.console) console.error('zu', x && x.k, e); return null; }   // 読みとれない時は、絵なし（前からの「考え方」が出る）
  }
  // 絵を出したい問題か（算数で、数を答える物）。出せなかった物を数えるため
  function hoshii(x) { return !!x && /\d/.test(plain(x.q)) && /\d/.test(plain(x.a)) && !/漢字|かん字|読み|よみは/.test(plain(x.q)); }
  // 文の中の数に、帯と同じ色を付ける。KY（ふりがな）の前に印を入れ、後で色に替える
  function color(q, h, KY) { var n = [], s; if (!h.iro || !h.iro.length) return KY(q); s = String(q).replace(/[\d０-９,]+/g, function (d) { var v = nums(plain(d))[0], i = h.iro.indexOf(v); if (i >= 0 && n.indexOf(i) >= 0) i = h.iro.indexOf(v, i + 1); if (i < 0) return d; n.push(i); return (i ? '\uE002' : '\uE001') + d + '\uE003'; }); return KY(s).replace(/\uE001/g, '<b class="zu1">').replace(/\uE002/g, '<b class="zu2">').replace(/\uE003/g, '</b>'); }
  var Z = { of: of, hoshii: hoshii, color: color, plain: plain, KATA: KATA, warikata: warikata, moreru: moreru, deru: deru };
  if (typeof module !== 'undefined') module.exports = Z; else root.Zu = Z;
})(typeof window === 'undefined' ? globalThis : window);
