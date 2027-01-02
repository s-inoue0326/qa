// 紙の問題（撮った宿題）に、すぐ「絵で ヒント」を付ける部品。AI は使わず、端末の中で その場で作る。画面・保存には触らない
// Zu.yomu(問題) → 型に合わない問題のための、式を作らないヒント（同じ形）
// Zu.of(問題) → hint.js と同じ形 { look, show, say, steps } に、show1（①に出す絵）・iro（文の数の色）・miss（まちがえた時の一言）・ask（式を まちがえた時の小さな問い）・y（数だけの問題）・zu（型の名前）を足した物。作れない時は null
// 作り方：①式だけの問題は、そのまま ②文章題は、式がはっきり決まる たし算・ひき算（kimaru の条件）だけ ③ほかの文章題は、撮った時に付いた材料 zu を、文の数と答えで確かめて使う
//   文の意味を当てに行かない（言葉から式を当てる形は、レビューで4回続けて まちがった式を教える文が見つかった）。迷う時は null（ちがう絵を出すより、出さない）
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
      { id: 'awase', q: new RegExp('(?:ぜんぶ|全部|あわせ|合わせ|みんな|合計)[^\\d]{0,14}' + NAN), look: 'Aと Bが あるね。「ぜんぶで」は、どこから どこまでかな？', al: 'ぜんぶで ？', l1: 'A', l2: 'B' },
      { id: 'tasu', look: 'Aと Bを つないだ テープだよ。聞《き》かれているのは「？」の 長《なが》さ 全部《ぜんぶ》だよ。', al: '？', l1: 'A', l2: 'B' }
    ],
    '*': [{ id: 'kakeru', look: '1つ分《ぶん》が A。それが B回《かい》 ならんでいるね。聞《き》かれているのは、全部《ぜんぶ》の 長《なが》さだよ。' }]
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
  // ひき算の文章題で、話と絵の向きを合わせる（本人 2027-01-02「1こから 4こに ふえました」に、4こから 1こ とった絵が出ていた）。
  // 'fue'＝ふえた分・ちがい・あといくつ・かくれている数（青＝分かっている数、オレンジ＝聞かれている数を 横に足す）、'heri'＝何こ へったか（点線＝へった分）、''＝とった残りなど、今までの絵
  function muki(id, t) {
    if (/から.*(?:に|へ)(?:へ[っり]|減)/.test(t) && /(?:なん|何|いく)[^。]{0,4}(?:へ[っり]|減)/.test(t)) return 'heri'; if (id === 'chigai') return 'fue'; if (id !== 'hiku' || /たべ|食べ|あげ|使|つか|帰|かえ|へ[っり]|減|わた|なくな|売|うれ/.test(t)) return '';
    return /ふえ|増え|あと(?:なん|何|いく)|かくれ|隠れ|見えて|たりな|足りな|ちが/.test(t) ? 'fue' : '';
  }
  function mukiE(mu, id, t, a, b) {
    var z = a - b, c, no = /かくれ|隠れ|見えて/.test(t) ? ['見《み》えている', 'ぜんぶ'] : /から/.test(t) ? ['はじめ', 'いま'] : /あと/.test(t) ? ['いま', 'ゴール'] : ['すくない', 'おおい'], h = mu === 'heri', w = h ? 'へった' : id === 'chigai' ? 'おおい' : /から/.test(t) ? 'ふえた' : '';
    // 15までは、上下に ならべて、聞かれている分だけ 色を変えて 1つずつ 光らせる（文を読まなくても分かる形。本人 2027-01-02「これもわかりにくいね」）
    if (a < 16) { c = id === 'chigai' && mono(t); if (c && c.length === 2) no = c[0][0] === b ? [c[0][1], c[1][1]] : [c[1][1], c[0][1]];
      return { show: Object.assign({ t: 'mono', l: h ? [[a, 'はじめ', b], [b, 'いま', 0]] : [[b, no[0], 0], [a, no[1], b]] }, id === 'chigai' ? futa(no) : katati(t)), say: '光《ひか》って いる ところが、' + (w ? w + ' 分《ぶん》' : '「？」') + 'だよ。いくつ あるかな？' }; }
    if (h) { c = a > 99 ? blocks(a, '-', z).show : { t: 'rods', n: [a], b: z, s: -1 }; return { show: c, say: '点線《てんせん》の 所《ところ》が、へった 分《ぶん》だよ。' }; }
    c = a > 99 ? blocks(b, '+', z).show : { t: 'rods', n: [b, z], b: 0, s: 1 };
    return { show: c, say: 'オレンジの 所《ところ》が、' + (w ? w + ' 分《ぶん》' : '「？」') + 'だよ。' };
  }
  // 1回まちがえた後：同じ絵を そのまま見せて、光っている数だけを聞く（式を選ばせない・文だけの案内にしない）
  function hikaru(f, z, a, b, mu) { var c = [z, a, b, z + 1, z + 2, z - 1].filter(function (v, i, l) { return v > 0 && l.indexOf(v) === i; }).slice(0, 4).map(String); var w = f.t === 'mono' ? '光《ひか》って いる ところ' : mu === 'heri' ? '点線《てんせん》の ところ' : 'オレンジの ところ'; return { q: w + 'は、いくつ？', a: String(z), c: c, n: w + 'は ' + z, m: '', fig: f }; }
  function futa(n) { var e = n.map(function (w) { return (e1(w) || [])[1]; }); return e[0] && e[1] && e[0] !== e[1] ? { e: e } : {}; }   // くらべる2つの物の絵（両方 一覧にある時だけ）
  function katati(t) { var m = /^([^、。\d]{1,8})が/.exec(t), e; if (!m) return {}; if (m[1] === '●' || m[1] === '○') return { maru: 1 }; if (/^[★☆▲◆]$/.test(m[1])) return { m: m[1] }; e = e1(m[1]); return e ? { e: e[1] } : {}; }   // 問題に出てくる印・物の形
  // ひき算の絵は「とった・のこり」で話す。くらべる問題と、どちらとも言えない問題では、言い方を替える
  function iikae(say, id, b) {
    if (id !== 'chigai' && id !== 'hiku') return say; var s = id === 'chigai' ? '点線《てんせん》は、すくない ほうと 同《おな》じ ' + b + '。青《あお》い 所《ところ》が ちがいだよ。' : '点線《てんせん》は、分《わ》かっている ' + b + '。青《あお》い 所《ところ》が「？」だよ。';
    return say.replace(TOTTA(b), s).replace(/点線は、とった分。(.*)$/, '$1' + s).replace(/^10のわくから .*$/, s).replace(/のこりは[^。？]*？/g, '');
  }

  // 端末だけで式を決めてよい文章題は、次の全部に合う たし算・ひき算だけ：①文の数は2つだけで、同じ単位（12まい と 5まい） ②「のこり・ちがい・ぜんぶ」の1つだけを はっきり聞く（KATA の q・hitotsu） ③かくれた計算（半分・ずつ・ふたり・同じ数・より4本少ない など）が無い ④答えが合う
  // ほかの文章題は、材料 zu（撮った時に AI が書いた式）がある時だけ。かけ算の1けたは kakezu.js。わり算の文章題は、いくつ分と1つ分の絵を取りちがえるので、材料があっても まだ絵を出さない
  var KAKURE = /半分|はんぶん|ダース|倍|ばい|より\d.*(?:同|おな)じ|(?:同|おな)じ.*より\d/, KAZU = /同じ|おなじ|より\d|ずつ|それぞれ|毎|まい日|まいにち|全員|ぜんいん|(?:^|[^\d])[一二三四五六七八九十](?:つ|人|こ|個|本|まい|枚|回|日)|ひと[つり]|ふた[つり]|みっつ|よっつ|いつつ/;
  // 聞く言葉は「のこり・ちがい・ぜんぶ」の どれか1種類だけ。2種類ある文（残りの数の ちがい など。くらべる言葉は、多かった・多ければ など 後ろの形を問わず、文のどこに出ても数える）は、端末では決めず、材料があっても どの文にも合う言い方にする
  var KOTOBA = [/のこ[りっる]|残/, /ちが[いう]|違|どちら|どっち|多|少|長|短|高|低|重|軽|大き|小さ|おおき|ちいさ|すくな|みじか|(?:おお|なが|たか|ひく|おも|かる)[いくかけさ]/, /ぜんぶ|全部|あわせ|合わせ|みんな|合計/];
  // 「赤が 12本、白が 5本 残りました」は、5が へった話でない。「のこり」の言葉は、聞いている文の中に1回だけ出る時に使う
  function nokoru(t) { return (t.match(/のこ|残/g) || []).length > 1 || KOTOBA[0].test(t.replace(kiku(t), '')); }
  function hitotsu(t) { return KOTOBA.filter(function (r) { return r.test(t); }).length < 2; }
  function tani(t) { var l = [], re = /\d+(cm|mm|km|kg|dL|mL|[a-zA-Zぁ-んァ-ヶ一-龥])/g, m; while ((m = re.exec(t))) l.push(/[ひびぴ]/.test(m[1]) ? 'ひ' : m[1]); return l; }
  function kimaru(t) { var u = tani(t); return nums(t).length === 2 && u.length === 2 && u[0] === u[1] && hitotsu(t) && !nokoru(t) && !KAZU.test(t); }
  // 学校の宿題から作った問題：子どもに見せる文（l）の中に、紙に出た式（と、その答え）が出てしまうなら true。F＝紙に出た数の組、kumi＝pack.js の組の書き方。□ は、うめた形でも見る（a＝□ に入る物）
  function deru(l, F, kumi) {
    return l.some(function (v) { var q = v && v.q !== undefined ? v.q : v, a = v && v.a, t, m, re = /(\d+)\s*([＋−×÷])\s*(?=(\d+))/g; if (!q) return false; t = String(q); if (a !== undefined) t = t.replace(/□/g, a) + '。' + a + '。' + (v.n || '') + '。' + (v.m || ''); t = t.replace(/《[^》]*》/g, ''); while ((m = re.exec(t))) if (F.indexOf(kumi(+m[1], m[2], +m[3])) >= 0) return true; return false; });
  }
  function moreru(h, F, kumi) {
    var s = h.show, l = [h.look, h.say].concat(h.steps, (s && s.l || []).filter(function (v) { return typeof v === 'string'; })); if (s && s.t === 'shikaku') s.a.forEach(function (a) { s.b.forEach(function (b) { l.push(a + ' × ' + b); }); }); return deru(l, F, kumi);
  }

  // ---- 文章題の「物の絵」（本人 2026-12-30：いちごの問題なのに水色のブロックは変） ----
  // 文の2つの数が 何の数かを、数のすぐ前の「〜が」から読む。絵は kakezu.js の物の絵（専用の絵か、色つきの玉・箱）。名前が表に無い・迷う文は null（ちがう物の絵を出すより、字だけの帯のまま）
  // 2つ目の数に名前が無い時（「5こ あげました」）は、1つ目と同じ物とする。人の名前（「弟が 5こ」）も同じ。かわりに、文のほかの所に 別の物の名前がある時は null
  var DARE = /^(?:お?(?:兄|姉|にい|ねえ|父|母|とう|かあ|じい|ばあ)(?:さん|ちゃん)|お[じば]さん|あに|あね|おとうと|いもうと|兄|姉|弟|妹|父|母|お?友だち|お?ともだち|わたし|私|ぼく|自分|先生)$/, IROWA = { '赤': 'aka', 'あか': 'aka', '青': 'ao', 'あお': 'ao', '黄色': 'ki', 'きいろ': 'ki', '白': 'shiro', 'しろ': 'shiro', '黒': 'kuro', 'くろ': 'kuro', '茶色': 'cha', 'みどり': 'midori', '緑': 'midori', 'ピンク': 'pink' };
  function e1(w) {   // 名前 → [見せる名前, 絵]。知らない名前は null
    var K = typeof module !== 'undefined' ? require('./kakezu.js') : root.Kakezu, m = /^(赤|あか|青|あお|黄色|きいろ|白|しろ|黒|くろ|茶色|みどり|緑|ピンク)(?:い|の)(.+)$/.exec(w), c = m && IROWA[m[1]], n = m ? m[2] : w, p; if (!K || !K.katachi) return null;
    if (/^(?:子ども|こども|人|ひと|男の子|女の子|おとな|大人)$/.test(n)) return m ? null : [w, 'hito']; p = K.katachi(n);
    if (p === 'tama_ki' && !/^(?:レモン|バナナ|なし|梨|くり|栗|たこやき|たこ焼き|ピンポン玉|玉|たま|きのみ|木の実)$/.test(n)) return null;   // 表に無い名前には、黄色い玉が返る
    if (!m) return [w, p]; return /^(tama|hako)_/.test(p) ? [w, p.replace(/_.*/, '_' + c)] : null;
  }
  // 読む形は、下の決まった形だけ（迷う文に合わせて形を足さない。外れた文は帯のまま）：
  //   1つ目＝（人は）（場所に）名前が・を 12こ　2つ目＝、名前が・を・も 5こ／あります。名前も 5こ／あります。（そのうち・弟に）5こ＝1つ目と同じ物
  //   人の絵は、単位が「人」の時だけ。「みかんは、3こ」「チョコの箱が」「5こと」などは null
  var DOKO = /(?:(?:はこ|箱|かご|ふくろ|袋|おさら|さら|お皿|皿|お?みせ|お?店|公園|こうえん|教室|きょうしつ|にわ|庭|バス|プール|テーブル|つくえ)(?:の中)?(?:に|には))?/.source, HITO = /(?:[^、。\d「」]{1,7}[はが]、?)/.source, SITA = /(?:(?:あり|い|もってい|持ってい|のってい|かい|買い|ひろい|拾い|もらい|とり|取り|つみ|つくり|作り|おり|あつめ|集め)ま(?:す|した)|ある|いる)/.source,
    M1 = ['()', '(' + HITO + ')'].map(function (h) { return new RegExp('^' + h + DOKO + '([^、。\\d「」]{1,10})[がを]$'); }), M2 = ['()', '(' + HITO + ')'].map(function (h) { return new RegExp('^(?:、|' + SITA + '。)' + h + DOKO + '([^、。\\d「」]{1,10})[がをも]$'); }), M0 = new RegExp('^' + SITA + '。(?:そのうち、?|その中で、?|(' + '[^、。\\d「」]{1,7})に)?$'), H1 = new RegExp('^' + DOKO + '$'),
    ATO = new RegExp('^(?:、|' + SITA + '。)'),
    USHIRO = (function () {   // 1つ目と同じ物とする時の、2つ目の数の後ろ。動詞の活用の形まで決める（「かい」＋「たした りんご」のように、続きに名前がまぎれない）。ここに名前が出る文は 帯のまま
      var A = /食べ|たべ|あげ|入れ|いれ|借り|かり|降り|おり|落ち|おち|すて|捨て|ふえ|増え|くれ|割れ|われ|売れ|うれ|出/.source, I = /もら|か|買|つか|使|ひろ|拾/.source, R = /くば|配|かえ|帰|へ|減|の|乗|と|取|つく|作|おく|送|う|売|しぼ/.source, S = /なく|わた|渡|おと|落と/.source, K = /(?:しまい|いき|行き|き|来|くれ)ま(?:した|す)/.source, T = '(?:て(?:' + K + ')?|た(?:ら)?)';
      return new RegExp('^[がを]?(?:(?:' + A + ')(?:ました|ます|ると|' + T + ')|(?:' + I + ')(?:いました|います|うと|っ' + T + ')|(?:' + R + ')(?:りました|ります|ると|っ' + T + ')|(?:' + S + ')(?:しました|します|すと|し' + T + ')|' + /(?:き|来)ま(?:した|す)|(?:くる|来る)と|(?:きた|来た)|とんで/.source + K + ')(?:。|、|$)');
    })();
  // 絵を出すのは、3つの文（1つ目・2つ目・問い）が どれも「決まった形の一覧」と まるごと合う時だけ。言葉を足して読むのではなく、合わなければ帯のまま
  // 問いの文の一覧：ぜんぶで 何こですか／のこりは 何こですか／ちがいは 何こですか／どちらが 何こ 多いですか／りんごは みかんより 何こ 多いですか
  function toi(v, p, q) {
    var W = '(?:' + [p[0], q[0]].map(function (w) { return w.replace(/[^ぁ-んァ-ヶー一-龠々]/g, ''); }).join('|') + ')', N = '(?:(?:なん|何)(?:こ|個|本|[ほぽぼ]ん|まい|枚|人|にん|さつ|冊)|いくつ)', E = '(?:ですか|でしょうか?|(?:あり|い|(?:に)?なり)ますか|になるでしょうか?)?', Z = '(?:ぜんぶで|全部で|みんなで|[あ合]わせて|[あ合]わせると)', O = '(?:おお|多|すくな|少な)い';
    return new RegExp('^(?:(?:いま|今)?、?(?:' + W + '(?:は|が))?、?' + Z + '、?' + N + E + '|' + W + 'と' + W + '(?:を|は)、?' + Z + '、?' + N + E + '|(?:いま|今)?、?(?:(?:' + W + 'の)?(?:のこり|残り)は、?)?' + N + E + '|(?:のこ|残)った' + W + 'は、?' + N + E + '|' + W + 'は、?(?:いま|今)?、?' + N + '(?:' + E + '|(?:のこ|残)って(?:い)?ますか)|' + N + '(?:のこ|残)(?:って(?:い)?|り)ますか|(?:' + W + 'と' + W + 'の)?ちがいは、?' + N + E + '|(?:どちら|どっち)(?:の(?:ほう|方))?が、?(?:どれだけ|' + N + ')' + O + E + '|' + W + '(?:は|の(?:ほう|方)が)、?(?:' + W + 'より、?)?' + N + O + E + ')[。？?]?$').test(v);
  }
  function dare(v) { return !v || DARE.test(v.replace(/[はが]、?$/, '')); }
  function mono2(t, a, b) {
    var m = /^(\D*)(\d+)(こ|個|つ|本|ほん|ぽん|ぼん|まい|枚|人|さつ|冊)(\D*?)(\d+)(こ|個|つ|本|ほん|ぽん|ぼん|まい|枚|人|さつ|冊)(\D*)$/.exec(t), x, y, p, q, hi, na, tn = function (v) { return v.replace(/^[ほぽぼ]ん$/, '本'); }; if (!m || tn(m[3]) !== tn(m[6]) || /^の/.test(m[7])) return null;   // 「3この 青い おはじき」は、名前が数の後ろ
    if (!(+m[2] === a && +m[5] === b || +m[2] === b && +m[5] === a)) return null; hi = m[3] === '人';
    na = function (M, v) { return M.map(function (r) { var g = r.exec(v), e = g && dare(g[1]) && e1(g[2]); return e && (e[1] === 'hito') === hi ? e : null; }).filter(Boolean)[0]; };
    p = na(M1, m[1]); if (!p && hi && H1.test(m[1])) p = ['人', 'hito']; if (!p) return null;
    x = m[4]; y = M0.exec(x); if (y) { if (y[1] && !dare(y[1]) || !USHIRO.test(m[7])) return null; q = p; } else q = na(M2, x); if (!q) return null;
    if (!toi(m[7].replace(y ? USHIRO : ATO, ''), p, q)) return null;
    if (p[0] !== q[0] && p[1] === q[1]) return null;   // 男の子と女の子・なしと くり のように、ちがう物が 同じ絵になる
    if (m[7].split(/[、。はがをにもでのと]/).some(function (w) { var e = w && e1(w.replace(/^(?:ほん|ぽん|ぼん)/, '')); return e && e[0] !== p[0] && e[0] !== q[0] && e[1] !== 'hito'; })) return null;   // 後ろに 別の物が出てくる
    return [{ n: +m[2], w: p[0], e: p[1] }, { n: +m[5], w: q[0], e: q[1] }];
  }
  // 物の絵が分かる文章題の、①の絵を作り直す。少ない数（合わせて20まで）は 物を その数だけ、大きい数は 帯の頭に 物の絵と名前。ならべる順は、文に出てくる順
  function monoE(s, id, t, a, b) {
    var l = mono2(t, a, b); if (!l) return s; var R = function (v, x, j) { return { n: v.n, w: v.w, e: v.e, x: x || 0, c: iro ? 0 : j !== undefined ? j + 1 : v.n === a ? 1 : 2 }; }, iro = /^(?:赤|あか|青|あお|黄色|きいろ|白|しろ|黒|くろ|茶色|みどり|緑|ピンク)(?:い|の)/.test(l[0].w + l[1].w) || /[、](?:赤|あか|青|あお|黄色|きいろ|白|しろ|黒|くろ|茶色|みどり|緑|ピンク)(?:い|の)/.test('、' + l[1].w), same = l[0].e === l[1].e && l[0].w === l[1].w;
    if (id === 'chigai') { if (a < 11) return { t: 'mo', k: 'chigai', l: l.map(function (v) { return R(v); }) }; return Object.assign({}, s, { p: l.map(function (v) { return [v.n, String(v.n), v.e, v.w]; }) }); }
    if (id === 'nokori' && same && l[0].n === a) return a < 21 ? { t: 'mo', k: 'nokori', l: [R(l[0], b)] } : Object.assign({}, s, { e: [l[0].e] });
    if (id === 'awase') return Object.assign({ jun: [l[0].n, l[1].n] }, a + b < 21 ? { t: 'mo', k: 'awase', l: l.map(function (v, j) { return R(v, 0, j); }) } : { t: 'tape', all: s.all, p: l.map(function (v) { return [v.n, String(v.n)]; }), e: l.map(function (v) { return v.e; }) });   // 絵も数も色も、文に出た順（材料の式の順ではない）
    return s;
  }
  // ②の「10のわく」も、①と同じ物の絵にする。わくの色は 文の数の色と同じ（文の1つ目＝青・2つ目＝オレンジ。sw＝わくに先に入れる方が 2つ目）。色の付いた名前（赤い花 など）の時は そのまま
  function monoW(f, s1, say) {
    if (s1.t !== 'mo' || f.t !== 'frame' || !s1.l[0].c) return null; var l = s1.l, i = f.n[0] + (f.cut ? f.n[1] || 0 : 0) === l[0].n ? 0 : 1, p = l[i], q = l[1 - i]; if (!p || !q && !f.cut) return null;
    if (f.cut) return { f: Object.assign({ e: [p.e, p.e] }, f), say: say.replace('青《あお》い 所《ところ》が', 'のこった ' + p.w + 'が') };
var d = p.e === q.e;   // 置きかえは1回だけ（物の名前が「オレンジ」でも 二重にならない）
    return { f: Object.assign({ e: [p.e, q.e], sw: i }, f), say: say.replace(/(青と)?オレンジを/, function (_, z) { return z ? (d ? '青《あお》と オレンジの わくの ' : p.w + 'と ') + q.w + 'を ' : (d ? (i ? '青《あお》' : 'オレンジ') + 'の わくの ' : '') + q.w + 'を '; }) };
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
    var U = l.map(function (p) { return p[0] * p[1]; }).sort(function (p, q) { return q - p; }), k = l.length > 1 && l.every(function (p) { return p[1] > 0 && p[1] < 10; }) ? U[0] + '+' + (s - U[0]) : '';   // 位の部屋（kurai.js）で、10の棒と 1の玉を 部屋ごとに数える
    return { zu: 'atsume', look: l.map(function (p) { return p[0] + 'が ' + p[1] + 'こ'; }).join('、') + '。それぞれで いくつに なるかな？', show: { t: 'blk', l: [{ n: n }] }, say: (n[2] ? '四角《しかく》い 板《いた》は 100、' : '') + 'ぼうは 10' + (n[0] ? '、つぶは 1' : '') + '。合《あ》わせて いくつかな？', steps: (l.length > 1 ? K.map(function (p) { return step(p[0] + 'が ' + p[1] + 'こで いくつ？', p[0] * p[1], [p[0], -p[0], 1]); }) : [step(K[0][0] + 'が 1こで いくつ？', K[0][0], [-9, 10, 1])]).concat({ q: l.length > 1 ? l.map(function (p) { return p[0] * p[1]; }).join('と ') + 'を 合《あ》わせると？' : K[0][0] + 'が ' + K[0][1] + 'こで いくつ？', a: x.a, c: x.c.slice(), n: '' }), y: { k: k, q: x.q, a: x.a, c: x.c }, miss: function () { return '10や 100が、何《なん》こ あるかを もう一度《いちど》 見《み》てみよう。'; } };
  }
  // 計算が1回の文章題。o＝計算（分かっている時だけ）
  function bun(x, t, o, a, b) {
    var z = kotae(x), l, i, W = kiku(t), k, c, big; if (o === '/' || z === null || KAKURE.test(t) || !/[ぁ-んァ-ヶ一-龥]/.test(t.replace(/は[？?]?$/, ''))) return null;
    // 「68より 4 大きい かずは？」は、文の全体が この形の時だけ
    if (!o && (i = /^(\d+)より(\d+)(大きい|おおきい|小さい|ちいさい)(?:かず|数)は[？?]?$/.exec(t))) { o = /大|おお/.test(i[3]) ? '+' : '-'; a = +i[1]; b = +i[2]; if (calc(o, a, b) !== z) return null; }
    if (!o) {
      if (!kimaru(t)) return null; l = nums(t); a = l[0]; b = l[1]; var p = Math.max(a, b), q = Math.min(a, b); c = ['+', '-', '*', '/'].filter(function (v) { return (v === '-' || v === '/' ? calc(v, p, q) : calc(v, a, b)) === z; });
      if (c.length !== 1 || !KATA[o = c[0]].some(function (r) { return r.q && r.q.test(W) && (r.id !== 'nokori' || a === p); }) || o === '*' || o === '/') return null; if (o === '-') { a = p; b = q; }
    }
    if (a < 1 || b < 1 || o === '-' && a <= b) return null;
    // 言葉の問題の中に、数え方の注意がいる物（番目・間の数・時こく）は、帯の絵と合わない
    if (/番目|ばんめ|番め|ばん目|目に|あいだ|間に|かん[にを]|両はし|りょうはし|午前|午後|ごぜん|ごご|\d+時(?!間)|\d+じ(?!か)|平均|へいきん|倍|ばい/.test(t)) return null;
    if (o === '*') { var zu = function (n) { return new RegExp('(?:^|\\D)' + n + '(?:円|えん|[^\\d。、]{1,3}ずつ)').test(t); }; if (a !== b && zu(a) === zu(b)) return null; if (zu(b) && !zu(a)) { i = a; a = b; b = i; } if (b > 12) return null; }
    k = KATA[o].filter(function (r) { return !r.q || r.q.test(W) && (o === '*' || hitotsu(t) && !(r.id === 'nokori' && nokoru(t))); })[0];
    var d = dai(a, o, b, x); if (!d) return null; big = d.steps.slice(); var end = big.pop().q, S = a + ' ' + OP[o] + ' ' + b, ng = o === '+' ? [Math.max(a, b) + ' − ' + Math.min(a, b)] : o === '-' ? [a + ' ＋ ' + b] : [a + ' ＋ ' + b]; if (o === '+' && a === b) ng = [a + ' ＋ ' + (a === 1 ? 2 : 1)];
    var s1 = k.kura ? { t: 'tape2', p: [[a, String(a)], [b, String(b)]], q: '？ ちがい' } : o === '*' ? { t: 'tape', all: 'ぜんぶで ？', p: Array.apply(null, Array(b)).map(function () { return [1, String(a), 'a']; }) } : { t: 'tape', all: put(k.al, a, b), c1: k.id === 'nokori' ? 1 : undefined, p: k.id === 'nokori' ? [[a - b, k.l2], [b, put(k.l1, a, b), 'b']] : o === '-' ? [[b, put(k.l1, a, b), 'b'], [a - b, k.l2]] : [[a, String(a)], [b, String(b)]] };
    // 帯（tape・tape2）は見せない（本人 12-31「わかりにくいので もういりません」）。物の絵が無い時は show1 なし＝ヒントは すぐ計算の絵から。s1 は、色を付ける数の順を決めるためだけに作る
    var mu = o === '-' ? muki(k.id, t) : '', e2 = mu && mukiE(mu, k.id, t, a, b); if (e2) d = Object.assign({}, d, { show: e2.show });
    s1 = monoE(s1, k.id, t, a, b); var sy = e2 ? e2.say : iikae(d.say, k.id, b), mw = monoW(d.show, s1, sy);
    var y = d.y, M = function (v) { var n = nums(plain(v)); if (n[0] === z) return k.kura ? '数《かず》は 合《あ》っているよ。どちらなのかを、もう一度《いちど》 くらべよう。' : '数《かず》の ほかの 所《ところ》を、見直《みなお》そう。'; return chigau(n[0]) ? '何《なに》を 聞《き》かれているか、絵《え》を 見《み》て たしかめよう。' : Hint.miss(d.st, y, String(n[0])); };
    function chigau(n) { return ['+', '-', '*', '/'].some(function (v) { return v !== o && calc(v, Math.max(a, b), Math.min(a, b)) === n; }); }   // ちがう計算をした答え
    var F = { q: 'どの 式《しき》で 計算《けいさん》する？', a: S, c: [S].concat(ng), n: '' };
    return { zu: k.id, mu: mu, look: s1.t === 'mo' ? (k.id === 'nokori' ? put(k.look, a, b) : k.kura ? s1.l[0].n + 'と ' + s1.l[1].n + 'を くらべるよ。ちがう 所《ところ》は どこかな？' : put(k.look, s1.l[0].n, s1.l[1].n)) : s1.t === 'tape2' ? put(k.look, s1.p[0][0], s1.p[1][0]) : s1.jun ? put(k.look, s1.jun[0], s1.jun[1]) : put(k.look, a, b), show1: s1.t === 'mo' ? s1 : undefined, show: mw ? mw.f : d.show, say: mw ? mw.say : sy, steps: [F].concat(big, { q: S === end.replace(/ は？$/, '') ? S + ' は？' : end, a: x.a, c: x.c.slice(), n: '' }), y: y, iro: s1.t === 'mo' && !s1.l[0].c ? [] : o === '*' ? [a] : s1.jun || [a, b], miss: M, ask: function (v) { return mu && a < 21 ? hikaru(d.show, a - b, a, b, mu) : chigau(nums(plain(v))[0]) ? { q: (s1.t === 'mo' ? '「？」' : '答《こた》え') + 'を 出《だ》す 式《しき》は、どちらかな？', a: S, c: [S].concat(ng), n: S, m: M(v), fig: s1.t === 'mo' ? s1 : d.show } : null; } };
  }
  // 文の全体が、下の形に ぴったり合う時だけ式を決める（単位がちがう文・聞く言葉が無い文のため。1か所でも外れたら null）
  // つなぐ：「ゼリーが 5こ、スプーンが 8本 あります。1こに 1本ずつ つけると、スプーンは なん本 あまる？」＝1つずつ線でつないで、つながらない物を光らせる
  var TUNAGU = /^([^、。\d]{1,8})が(\d+)([^\d、。が]{1,2})、([^、。\d]{1,8})が(\d+)([^\d、。が]{1,2})(?:あります|います|ある|いる)。([^、。\d]{0,8}?)(?:の|、)?1([^\d、。に]{1,2})に、?(?:([^、。\d]{1,8})を)?1([^\d、。ず]{1,2})ずつ(?:つける|付ける|入れる|いれる|くばる|配る|わたす|渡す|のせる|おく|置く|あげる|さす|かぶせる)と、?([^、。\d]{1,8})は(?:何|なん)([^\d、。]{1,2}?)(あまる|あまります|余る|余ります|のこる|のこります|残る|残ります|たりない|足りない|たりません|足りません)(?:か|でしょうか)?[。？?]?$/;
  // 分ける：「あねと いもうとで どんぐりを 160こ ひろいました。あねは 73こです。いもうとは なんこですか。」
  var WAKERU = /^([^、。\d]{1,8})と([^、。\d]{1,8})で、?[^、。\d]{1,10}を(?:ぜんぶで|全部で|あわせて|合わせて)?(\d+)([^\d、。]{1,2}?)(?:ひろい|拾い|あつめ|集め|つくり|作り|とり|取り|つみ|おり)ました。(?:([^、。\d]{1,8})は(\d+)([^\d、。]{1,2}?)です|(?:そのうち|その中で)、?(\d+)([^\d、。]{1,2}?)[はが]([^、。\d]{1,8})の(?:分|ぶん)です)。([^、。\d]{1,8}?)(?:の(?:分|ぶん))?は(?:何|なん)([^\d、。]{1,2}?)(?:ですか|でしょうか)?[。？?]?$/;
  function pita(x, t) {
    var m = TUNAGU.exec(t), z = kotae(x), h, a, b, big, sml, no; if (z === null) return null;
    if (m) {
      a = +m[2]; b = +m[5]; no = /たり|足り/.test(m[13]); big = a > b ? m[1] : m[4]; if (m[1] === m[4] || a === b || Math.abs(a - b) !== z || Math.max(a, b) > 20) return null;
      // 「1こに 1本」の単位・名前が、はじめの2つと同じ順か、逆の順に合う時だけ
      var ue = m[8] === m[3] && m[10] === m[6] && (!m[7] || m[7] === m[1]) && (!m[9] || m[9] === m[4]), si = m[8] === m[6] && m[10] === m[3] && (!m[7] || m[7] === m[4]) && (!m[9] || m[9] === m[1]); if (!ue && !si) return null;
      sml = a > b ? m[4] : m[1]; if (m[11] !== (no ? sml : big) || m[12] !== (m[11] === m[1] ? m[3] : m[6])) return null;
      h = bun(x, t, '-', Math.max(a, b), Math.min(a, b)); if (!h) return null; var f = { t: 'kumi', l: [[a, m[1]], [b, m[4]]] };
      h.zu = 'kumi'; h.show1 = f; h.look = '1つずつ 線《せん》で つないだよ。' + (no ? sml + 'が つながらない ' + big + 'の 数《かず》だけ、' + sml + 'が たりないね。' : '線《せん》が つながらない ' + big + 'は、いくつ あるかな？'); h.say = h.say.replace(/点線は、.*$/, '').replace(/点線《てんせん》は、.*$/, '点線《てんせん》は、つながった 分《ぶん》。青《あお》い 所《ところ》が「？」だよ。');
      var ask = h.ask; h.ask = function (v) { var q = ask(v); if (q) q.fig = f; return q; }; return h;
    }
    m = WAKERU.exec(t); if (!m) return null; a = +m[3]; b = +(m[6] || m[8]); var nm = m[5] || m[10], u = m[7] || m[9]; if (u !== m[4] || m[12] !== m[4] || m[1] === m[2] || !(nm === m[1] && m[11] === m[2] || nm === m[2] && m[11] === m[1]) || a - b !== z) return null; return bun(x, t, '-', a, b);
  }
  // 数のしくみ・数える・くらべる。どれも文の全体が形に合い、答えも合う時だけ。max＝進めるページ（1＝絵が1まい）
  function kazu(x, t) {
    var m, a, b, n, l, z = kotae(x), fin = { q: x.q, a: x.a, c: x.c.slice(), n: '' }, mk = function (id, o) { return Object.assign({ zu: id, steps: [fin], y: { k: '', q: x.q, a: x.a, c: x.c }, ask: function () { return null; }, miss: function () { return '絵《え》を 見《み》て、もう一度《いちど》 たしかめよう。'; }, show: o.show1 }, o); };
    // 「10こ入りの はこが 3つと、ばらが 6こ」
    if ((m = /^10(こ|個|まい|枚|本)(?:入りの|いりの|ずつの|の)(はこ|箱|たば|束|ふくろ|袋)が(\d)(?:つ|はこ|箱|たば|束|ふくろ|袋)(?:と、?ばらが(\d)\1)?(?:あります|ある)。(?:ばらは(?:ありません|ない)。)?(?:ぜんぶで|全部で|みんなで)(?:何|なん)\1(?:ありますか|ですか|あるかな)?[。？?]?$/.exec(t))) {
      a = +m[3]; b = +(m[4] || 0); if (!a || a * 10 + b !== z) return null; l = [{ n: [b, a, 0] }];
      return b ? mk('juu', { look: '10が ' + a + 'つと、ばらが ' + b + 'こ。', show: { t: 'blk', l: l }, say: 'ぼう 1本《ぽん》が 10、つぶ 1つが 1だよ。', steps: [step('10が ' + a + 'つで いくつ？', a * 10, [10, -10, 1]), fin] }) : mk('juu', { max: 1, look: 'ぼう 1本《ぽん》が 10だよ。10、20と 数《かぞ》えよう。', show1: { t: 'blk', l: l } });
    }
    // 「58は、10が なんこと 1が なんこ？」「90は、10が なんこ？」「100は、10を なんこ あつめた かず？」
    if ((m = /^(\d+)は、?10[をが](?:何|なん)(?:こ|個)(と、?1[をが](?:何|なん)(?:こ|個))?(?:(?:あつめた|集めた)(?:かず|数))?(?:ですか|ありますか)?[。？?]?$/.exec(t))) {
      n = +m[1]; a = Math.floor(n / 10); b = n % 10; l = nums(plain(x.a)); if (n < 10 || n > 120 || (m[2] ? l.length !== 2 || l[0] !== a || l[1] !== b : b || l.length !== 1 || l[0] !== a)) return null;
      return mk('juu', { max: 1, look: 'ぼう 1本《ぽん》が 10' + (b ? '、つぶ 1つが 1' : '') + 'だよ。いくつ あるかな？', show1: { t: 'blk', l: [{ n: [b, a, 0] }] } });
    }
    // 「○●○○● この 中に、●は なんこ？」
    if ((m = /^([●○★☆■▲△◆◇]{2,40})(?:この中に、?)?([●○★☆■▲△◆◇])は、?(?:ぜんぶで|全部で|みんなで)?(?:何|なん)(?:こ|個)(?:ありますか|ですか|ある)?[。？?]?$/.exec(t))) {
      if (m[1].split(m[2]).length - 1 !== z) return null; return mk('kazoeru', { max: 1, look: '色《いろ》の ついた ' + m[2] + 'を、5こずつ 数《かぞ》えよう。', show1: { t: 'ten', s: m[1], c: m[2] } });
    }
    // 「いちばん 大きい かずは どれ？」：選ぶ数を、棒の長さで くらべる
    if ((m = /^(?:いちばん|一番)(大きい|おおきい|小さい|ちいさい)(?:かず|数)は(?:どれ|何|なに)(?:ですか)?[。？?]?$/.exec(t) || /^(?:かず|数)が(?:いちばん|一番)(大きい|おおきい|小さい|ちいさい)のは(?:どれ|何|なに)(?:ですか)?[。？?]?$/.exec(t))) {
      l = x.c.map(plain); if (l.some(function (v) { return !/^\d{1,3}$/.test(v); })) return null; l = l.map(Number); if (z !== Math[/大|おお/.test(m[1]) ? 'max' : 'min'].apply(null, l)) return null; l.sort(function (p, q) { return String(p).split('').reverse().join('') < String(q).split('').reverse().join('') ? -1 : 1; });
      return mk('kurabe', { max: 1, look: 'ぼうの 長《なが》さで くらべよう。いちばん ' + (/大|おお/.test(m[1]) ? '長《なが》い' : '短《みじか》い') + 'のは どれかな？', show1: { t: 'bou', l: l } });
    }
    // 「ノートが 7さつ、ペンが 4本 あります。いちばん 多いのは？」：物を そのまま ならべる
    if ((m = /^((?:[^、。\d]{1,8}が\d+[^\d、。が]{1,2}、?){2,6})(?:あります|います|ある|いる)。(?:(?:かず|数)が)?(?:いちばん|一番)(おおい|多い|すくない|少ない)のは(?:どれ|何|なに|だれ)?(?:ですか)?[。？?]?$/.exec(t)) && (l = mono(m[1]))) {
      n = l.map(function (v) { return v[0]; }); b = Math[/おお|多/.test(m[2]) ? 'max' : 'min'].apply(null, n); if (n.filter(function (v) { return v === b; }).length !== 1 || l[n.indexOf(b)][1] !== plain(x.a)) return null;
      return mk('naraberu', { max: 1, look: '1つずつ ならべたよ。いちばん ' + (/おお|多/.test(m[2]) ? '長《なが》い' : '短《みじか》い') + 'のは どれかな？', show1: { t: 'mono', l: l } });
    }
    // 「1さらに 6こずつ、4さら分 … かけ算の しきは？」「1つの さらに きのみが 5こずつ、さらは 3さら … しきと 答えは？」：答えが「6×4＝24」の形の時だけ。同じ入れ物の名前が2回出る事まで見る
    var SH = /(?:(?:(?:ぜんぶ|全部|みんな)の(?:数|かず)を、?(?:もとめる|求める|出す|だす)|(?:ぜんぶ|全部|みんな)で、?(?:何|なん)[^、。\d]{1,2}(?:です|あります|います|になります)か[。？?])、?)?(?:かけ算|かけざん)の(?:しき|式)(?:と(?:答え|こたえ))?(?:は(?:何|なに|どれ)?(?:ですか)?|を(?:書|か)き(?:ましょう|なさい))?[。？?]?(?:[（(]1つ分の[^）)]*先に[^）)]*[）)])?$/.source;
    // 1つ目：[物, 入れ物, 数, 単位, いくつ]、2つ目：[1つの「つ」, 入れ物, 物, 数, 単位, いくつ, 数え方]。物・入れ物・数え方は、全部この形から取る（文を もう一度 探さない）
    var S1 = new RegExp(/^([^、。\d]{1,8})[がを]、?1([^\d、。に]{1,3})に(?:は、?)?(\d+)([^\d、。ず]{1,2})ずつ、?(\d+)\2(?:分|ぶん)?(?:あります|ある|います|いる)。/.source + SH).exec(t), S2 = S1 ? null : new RegExp(/^1(つ|こ|まい|さら|はこ|ふくろ|台|だい)の([^、。\d]{1,8}?)に(?:は、|、)?([^、。\d]{1,9})が(\d+)([^\d、。ず]{1,2})ずつ(?:あります|入っています|はいっています|のっています|います)?[、。]?\2[はが](\d+)([^\d、。]{1,3}?)(?:あります|ある|います|いる)?。/.source + SH).exec(t);
    if (S1 || S2) {
      // 「はこには みかんが」：名前の頭の「は」は、まず名前ごと一覧と照らし（はがき）、合わなければ外して照らす。どちらも一覧に無い時は、どこからが名前か分からないので出さない
      var IKI = /^(?:人|にん|ひき|びき|ぴき|匹|わ|羽|とう|頭)$/, wn = S2 && S2[3]; if (wn && /^は./.test(wn) && !e1(wn)) { if (!e1(wn.slice(1))) return null; S2[3] = wn.slice(1); }
      var v = S1 ? { w: S1[1], ire: '1' + S1[2], u: S1[4], ato: S1[5] + S1[2] + (IKI.test(S1[2]) ? ' いるね' : ' あるね') } : { w: S2[3], ire: '1' + S2[1] + 'の ' + S2[2], u: S2[5], ato: S2[2] + 'は ' + S2[6] + S2[7] };
      a = +(S1 ? S1[3] : S2[4]); b = +(S1 ? S1[5] : S2[6]); l = /^(\d+)×(\d+)(?:[＝=](\d+)[^\d]{0,3})?$/.exec(plain(x.a)); if (!l || +l[1] !== a || +l[2] !== b || l[3] && +l[3] !== a * b || a < 1 || b < 2 || b > 12) return null;
      // 絵は、入れ物ごとに 物を その数だけ。物の絵にするのは、名前と色が一覧（e1）で決まり、1つずつ数えられる単位の時だけ（5dL を5つの物にしない）。それ以外と 多い時は、入れ物の中に「5dL」と書く。帯は使わない（本人 12-31）
      var e2 = e1(v.w), ko = /^(?:こ|個|コ|ひき|びき|ぴき|匹|まい|枚|本|ほん|ぽん|ぼん|人|にん|台|だい|さつ|冊|わ|羽|とう|頭|つ)$/.test(v.u);
      return mk('shikie', { max: 1, look: v.ire + 'に ' + v.w + 'が ' + a + v.u + '。' + v.ato + '。しきは、「' + v.ire + 'に ' + (IKI.test(v.u) ? 'どれだけ いるか' : ko ? 'いくつ あるか' : 'どれだけ あるか') + '」を 先《さき》に 書《か》くよ。', show1: ko && e2 && a < 11 && b < 7 ? { t: 'sara', n: a, b: b, e: e2[1] } : { t: 'sara', n: a, b: b, s: a + v.u }, iro: a === b ? [] : [a, b] });
    }
    // 「あめが 8こ あります。同じ 数ずつ 2つの ふくろに 分けます。1つの ふくろの あめの 数は？」：同じ数ずつ 入れた後の絵。物の名前・入れ物・1つの「つ」が、前と後で同じ時だけ
    if ((m = new RegExp(/^([^、。\d]{1,9})が、?(\d+)([^\d、。]{1,2}?)(?:あります|います|ある|いる)。(?:同じ|おなじ)(?:数|かず)ずつ、?(\d)(つ|こ|まい|さら|はこ|ふくろ|人|台)の([^、。\d]{1,8})に(?:分け|わけ|くばり|配り|入れ|いれ)(?:ます|る|ました)。1\5の\6(?:の\1の(?:数|かず)は(?:(?:何|なん)\3(?:ですか)?)?|(?:に|は|の\1は)、?(?:何|なん)\3(?:ですか|になりますか|いますか|ありますか|はいりますか|入りますか)?)[。？?]?$/.source).exec(t))) {
      a = +m[2]; b = +m[4]; if (!KAZOE.test(m[3]) || b < 2 || b > 6 || a > 30 || a % b || a / b !== z) return null; var w1 = e1(m[1]);
      return mk('wakeru', { max: 1, look: '1つずつ じゅんばんに、' + b + m[5] + 'の ' + m[6] + 'に 分《わ》けたよ。1' + m[5] + 'の ' + m[6] + 'の ' + m[1] + 'を 数《かぞ》えよう。', show1: { t: 'sara', n: z, b: b, e: w1 ? w1[1] : '' }, iro: a === b ? [] : [a, b] });
    }
    // 「3、5、2を 小さい じゅんに ならべると？」：問題に出た順のまま、数だけ ます目を ならべる（大きい数は棒）。答えの順は書かない
    if ((m = /^(\d{1,3}(?:[、・,]\d{1,3}){2,4})を、?(小さい|ちいさい|大きい|おおきい)(?:じゅん|順)(?:ばん|番)?に、?(?:ならべると|並べると|ならべましょう|並べましょう|ならべかえると)[。？?]?$/.exec(t))) {
      l = nums(m[1]); n = /大|おお/.test(m[2]); a = l.slice().sort(function (p, q) { return n ? q - p : p - q; }); if (l.some(function (v, i) { return l.indexOf(v) !== i || !v; }) || nums(plain(x.a)).join() !== a.join()) return null;
      b = n ? '長《なが》い' : '短《みじか》い'; return mk('junjo', { kai: n ? 'dn' : 'up', max: 1, look: '光《ひか》って いる ' + a[0] + 'が、いちばん ' + (n ? '大《おお》きい' : '小《ちい》さい') + 'よ。つぎに ' + b + 'のは どれ？', show1: Math.max.apply(null, l) < 16 ? { t: 'mono', l: l.map(function (v) { return [v, String(v), 0, v === a[0]]; }) } : { t: 'bou', l: l, h: a[0] }, miss: function () { return '絵《え》で、' + (n ? '大《おお》きい' : '小《ちい》さい') + ' じゅんを たしかめよう。'; } });
    }
    // 「★が 3こから 5こに ふえました。なんこ ふえましたか。」：前と今を 上下に ならべ、ちがう分だけ光らせる
    if ((m = /^([^、。\d]{1,8})が、?(\d{1,2})([^\d、。]{1,2})から、?(\d{1,2})\3に、?(ふえ|増え|へり|減り)ました。(?:なん|何)\3、?(ふえ|増え|へり|減り)ましたか[。？?]?$/.exec(t))) {
      a = +m[2]; b = +m[4]; n = /ふ|増/.test(m[5]); if (n !== /ふ|増/.test(m[6]) || (n ? b - a : a - b) !== z || z < 1 || !KAZOE.test(m[3]) || Math.max(a, b) > 15) return null;
      l = Object.assign({ t: 'mono', l: [[a, 'はじめ', n ? 0 : b], [b, 'いま', n ? a : 0]] }, katati(t));
      return mk('fueta', { max: 1, look: '光《ひか》って いる ところが、' + (n ? 'ふえた' : 'へった') + ' 分《ぶん》だよ。いくつ あるかな？', mu: n ? 'fue' : 'heri', show1: l, ask: function () { return hikaru(l, z, Math.max(a, b), Math.min(a, b)); } });
    }
    // 「玉入れで 1かいめは 4てん、2かいめは 0てん 入りました。ぜんぶで なんてん？」：どちらかが0の時だけ
    if ((m = /^(?:[^、。\d]{1,8}で、?)?1(かいめ|回目|かい目)は、?(\d{1,2})(てん|点|こ|個|本|まい|枚)、2\1は、?(\d{1,2})\3(?:入りました|はいりました|でした|とりました)?。(?:ぜんぶで|全部で|あわせて)、?(?:なん|何)\3(?:ですか|ありますか)?[。？?]?$/.exec(t))) {
      a = +m[2]; b = +m[4]; if (a && b || !a && !b || a + b !== z || a + b > 15) return null;
      return mk('zero', { max: 1, look: '0は、なにも ない ことだよ。2つを あわせて 数《かぞ》えよう。', show1: { t: 'mono', l: [[a, '1かいめ'], [b, '2かいめ']] } });
    }
    if ((m = ryouho(t, plain(x.a).replace(/\s/g, '')))) return mk('ryouho', m);
    if ((m = junban(t, z, plain(x.a).replace(/\s/g, '')))) return mk('junban', m); if ((m = kurikaeshi(t, z))) return mk('kurikae', m);
    // 選ぶ物が全部、色の名前を つなげた言葉（赤青黄）：1つずつ 色の箱に して ならべる
    if ((l = iros(x.c))) return mk('irobako', { max: 1, look: '色《いろ》の とおりに ならべたよ。文《ぶん》と 1つずつ くらべよう。', show1: { t: 'irobako', l: l, n: x.c.slice() }, miss: function () { return '色《いろ》を 1つずつ たしかめよう。'; } });
    return null;
  }
  // 「切りかぶが 横に4つ。いちばん右は ○○。はしが いい △△は 左から何番目？」：場所を ならべ、文に書いてある子だけを すわらせる。答えの場所は「あいている 所」のまま
  // 文は、下の決まった形の時だけ（1文でも ちがえば null）。条件に合う場所が ちょうど1つで、それが答えと同じ時だけ出す
  // 名前：カタカナだけの言葉と 決まった動物だけ。カタカナは人とは限らない（クウセキ・カラッポ）が、外す言葉を並べると切りがないので並べない。すわっているかどうかは決めつけず（WAKARU で見分ける）、名前と はじめの1字だけの ふつうの枠にする。絵を出すのは、どちらに読んでも場所が変わらない時だけ（junban の終わり）
  // 比べる時は na() で さん・くん・ちゃんを外す。漢字の動物は doubutsu() で ひらがなにする（番号で書くのは ruby.js の表に無い字のため）
  var NAMAE = '(?:[ァ-ヶー]{2,8}|いぬ|ねこ|うさぎ|とり|くま|ぞう|さる)(?:さん|くん|ちゃん)?', HIRA = { 'イヌ': 'いぬ', 'ネコ': 'ねこ', 'ウサギ': 'うさぎ', 'トリ': 'とり', 'クマ': 'くま', 'ゾウ': 'ぞう', 'サル': 'さる' }, WAKARU = /^(?:友だち|いぬ|ねこ|うさぎ|とり|くま|ぞう|さる)$/, na = function (s) { s = String(s || '').replace(/(?:さん|くん|ちゃん)$/, ''); return HIRA[s] || s; }, doubutsu = function (t) { return t.replace(/\u72ac/g, 'いぬ').replace(/\u732b/g, 'ねこ').replace(/\u9ce5/g, 'とり'); };
  function junban(t, z, a) {
    var L = doubutsu(t).replace(/[。？?]$/, '').split('。'), h = /^([^、。\d]{1,8})が、?(?:横|よこ)に、?(\d)(?:つ|こ|台|本|人)(?:あります|ならんでいます|ある)?$/.exec(L[0]), m, n, P = {}, U = {}, end = '', q, d, w, i, C, ko, NM = '(' + NAMAE + ')', say, iru = function (s) { return Object.keys(P).some(function (k) { return na(P[k]) === na(s); }); };
    if (h) L.shift(); else { if (!(h = /^(\d)つの([^、。\d]{1,8})の、?(.+)$/.exec(L[0]))) return null; L[0] = h[3]; h = [0, h[2], h[1]]; } n = +h[2]; if (n < 3 || n > 6 || L.length < 1) return null; q = L.pop();
    function at(s, k) { return s === '左' ? k : n + 1 - k; } function put(k, v) { if (k < 1 || k > n || P[k] || v !== '友だち' && iru(v)) return false; P[k] = v; if (!WAKARU.test(na(v)) && na(v) === v) U[k] = 1; return true; }
    for (i = 0; i < L.length; i++) {
      if ((m = new RegExp('^(?:いちばん|一番)(右|左)(?:のはし)?は、?' + NM + '(?:です)?$').exec(L[i]))) { if (!put(at(m[1], 1), m[2])) return null; }
      else if ((m = new RegExp('^' + NM + 'は、?「(?:いちばん|一番)(右|左)がいい」(?:と言いました)?$').exec(L[i]))) { if (end) return null; say = m[1]; end = m[2]; }
      else if ((m = new RegExp('^' + NM + 'は、?(右|左)から(\\d)番目(?:です)?$').exec(L[i]))) { if (!put(at(m[2], +m[3]), m[1])) return null; }
      else if ((m = /^(右|左)から、?(\d(?:[・、とや]\d)+)番目に、?友だちが、?すわ(?:った|りました)$/.exec(L[i]))) { d = m[1]; if (!m[2].match(/\d/g).every(function (k) { return put(at(d, +k), '友だち'); })) return null; }
      else return null;
    }
    if ((m = new RegExp('^(?:(はし|となり)がいい、?)?(?:' + NM + 'は、?)?(右|左)から(?:何|なん)番目(?:ですか)?$').exec(q))) { w = m[1] || ''; d = m[3]; if (say && m[2] && na(m[2]) !== na(say) || w && !m[2] || iru(m[2] || say)) return null; ko = m[2] || say; } else if ((m = /^(?:のこり|残り)は、?(?:(右|左)から)?(?:何|なん)番目(?:ですか)?$/.exec(q))) { w = 'のこり'; d = m[1] || d; if (!d) return null; } else return null;
    if (end && w || !end && !w) return null;
    function aki(S) { for (var l = [], i = 1; i <= n; i++) if (!S(i) && (end ? i === at(end, 1) : w === 'はし' ? i === 1 || i === n : w === 'となり' ? S(i - 1) || S(i + 1) : true)) l.push(i); return l; }
    a = a.replace(/ひだり/g, '左').replace(/みぎ/g, '右'); if (/右|左/.test(a.split(d + 'から').join(''))) return null; if (/\d(?!(?:番|ばん)(?:目|め)|人目|人め|$)/.test(a) || w !== 'のこり' && (doubutsu(a).match(new RegExp(NAMAE, 'g')) || []).some(function (v) { return na(v) !== na(ko) && iru(v); })) return null;   // 答えに書いてある向きが、聞かれた向きと ちがう
    // U の1つずつを「すわっている」「空いている」の両方で読み、場所が1つに決まる読み方を全部集める。読み方で場所が変わる時は、ちがう所へ さそうので絵を出さない。答えと比べるのは その後
    var K = Object.keys(U), b; for (C = [], b = 0; b < 1 << K.length; b++) { var l = aki(function (k) { return !!P[k] && (!U[k] || !!(b >> K.indexOf(String(k)) & 1)); }); if (l.length === 1 && C.indexOf(l[0]) < 0) C.push(l[0]); }
    if (C.length !== 1 || at(d, C[0]) !== z) return null; var DK = d === '左' ? '左《ひだり》' : '右《みぎ》';
    return { max: 1, look: DK + 'から 1、2、3…と 数《かぞ》えるよ。' + (end ? 'いちばん ' + (end === '左' ? '左《ひだり》' : '右《みぎ》') + 'は どこかな？' : w === 'はし' ? 'あいている はしは どこかな？' : w === 'となり' ? 'となりで、あいて いるのは どこかな？' : 'あいて いるのは どこかな？'), show1: { t: 'narabi', n: n, p: P, u: U, d: d, nk: w === 'のこり' }, miss: function () { return '絵《え》で、場所《ばしょ》を たしかめよう。'; } };
  }
  // 「ほしは、ねこから 2つ目の ①か②、いぬから 3つ目の ①か④の しまに あるよ。どの しま？」：2つの手がかりを 2だんに ならべる。両方に出てくる物が ちょうど1つで、答えと同じ時だけ
  function ryouho(t, a) {
    var M = '[①②③④⑤⑥⑦⑧⑨]', N = '(' + NAMAE + 'から[1-9](?:つ|番)目)の(' + M + ')か(' + M + ')', m = new RegExp('^[^、。]{1,10}は、?' + N + '、' + N + 'の([^、。]{1,4})に(?:あるよ|いるよ|あります|います)。どの\\7(?:ですか|でしょう)?[。？?]?$').exec(doubutsu(t)), A, B, C; if (!m) return null;
    if (na(m[1].split('から')[0]) === na(m[4].split('から')[0])) return null; A = [m[2], m[3]]; B = [m[5], m[6]]; C = A.filter(function (v) { return B.indexOf(v) >= 0; }); if (A[0] === A[1] || B[0] === B[1] || C.length !== 1 || a !== C[0] + 'の' + m[7] && a !== C[0]) return null;
    return { max: 1, look: '上《うえ》の だんにも、下《した》の だんにも あるのは どれかな？', show1: { t: 'ryouho', l: [[m[1].replace('から', 'から '), A], [m[4].replace('から', 'から '), B]] }, miss: function () { return '2つの だんを くらべよう。'; } };
  }
  // 「下から、㋐は『もも・青・むらさき』、㋑は『青・もも』の くりかえし。7〜10番目で 同じ色に なるのは？」：1番目から じゅんに 色を ならべた 2つの列
  function kurikaeshi(t, z) {
    var m = /^(?:(?:下|上|左|右|はじめ)から、?)?([^、。「」\d]{1,4})は「([^」]+)」、?([^、。「」\d]{1,4})は「([^」]+)」の(?:くりかえし|繰り返し)(?:です)?。(\d+)[〜～~](\d+)番目で、?同じ色(?:になる)?のは(?:(?:何|なん)番目)?(?:ですか)?[？?]?$/.exec(t); if (!m || m[1] === m[3]) return null;
    var I = function (c) { var l = c.split(/[・、,]/).map(function (v) { return v === 'もも' ? IRO['もも色'] : Object.prototype.hasOwnProperty.call(IRO, v) ? IRO[v] : ''; }); return l.every(Boolean) ? l : null; }, a = I(m[2]), b = I(m[4]), s = +m[5], e = +m[6], C = [], i; if (!a || !b || a.length < 2 || b.length < 2 || a.length > 5 || b.length > 5 || s < 1 || e <= s || e > 12) return null;
    for (i = s; i <= e; i++) if (a[(i - 1) % a.length] === b[(i - 1) % b.length]) C.push(i); if (C.length !== 1 || C[0] !== z) return null; var R = function (l) { return Array.from({ length: e }, function (_, j) { return l[j % l.length]; }); };
    return { max: 1, look: '1番目《ばんめ》から じゅんに 色《いろ》を ならべたよ。わくの 中《なか》で、上《うえ》と 下《した》が 同《おな》じ色《いろ》の ところは どこかな？', show1: { t: 'kurikae', l: [R(a), R(b)], n: [m[1], m[3]], s: s, e: e }, miss: function () { return '1番目《ばんめ》から じゅんに 色《いろ》を たしかめよう。'; } };
  }
  // 「白茶黄みどり」→ 色の並び。色の名前だけで できていない時は null
  var IRO = { '白': '#fff', 'しろ': '#fff', '黄色': '#ffd83d', '黄': '#ffd83d', 'きいろ': '#ffd83d', '茶色': '#8a5a34', '茶': '#8a5a34', 'ちゃいろ': '#8a5a34', '緑': '#2fa24a', 'みどり': '#2fa24a', '紫': '#8b4fc4', 'むらさき': '#8b4fc4', '赤': '#e53935', 'あか': '#e53935', '青': '#2f7fe0', 'あお': '#2f7fe0', '黒': '#222', 'くろ': '#222', 'ピンク': '#ff8fc0', 'もも色': '#ff8fc0', 'オレンジ': '#ff8a1f', 'だいだい': '#ff8a1f', '水色': '#8fd8ff', 'みずいろ': '#8fd8ff' }, IROK = Object.keys(IRO).sort(function (p, q) { return q.length - p.length; });
  function iro1(c) { var t = plain(c).replace(/[・、,と]/g, ''), o = []; while (t) { var k = IROK.filter(function (v) { return t.indexOf(v) === 0; })[0]; if (!k) return null; o.push(IRO[k]); t = t.slice(k.length); } return o; }
  // 選ぶ物が全部 色の名前の つながりなら、色の並び。1つでも ちがえば null（戦いの箱の ボタンにも使う）
  function iros(c) { var l = c.map(iro1); return l.length > 1 && l.every(function (v) { return v && v.length > 1 && v.length < 9; }) ? l : null; }
  // 「ノートが 7さつ、ペンが 4本」から [[7,'ノート'],…]。1つの数は20まで
  // 1つを 1ますで ならべるので、数える物（こ・本・さつ…）か、単位が全部同じ時だけ（赤2m と 青15cm を ならべると、長い方が短く見える）
  var KAZOE = /^(?:[こ個コ本冊枚匹頭人台羽足]|ほん|ぽん|ぼん|さつ|まい|ひき|びき|ぴき|とう|にん|だい|わ|つ$)/;
  function mono(t) { var l = [], re = /([^、。\d]{1,8})が(\d+)([^\d、。が]{1,2})/g, m, tn = []; while ((m = re.exec(t))) { l.push([+m[2], m[1]]); tn.push(m[3]); } if (!tn.every(function (v) { return KAZOE.test(v); }) && !tn.every(function (v) { return v === tn[0]; })) return null; return l.length > 1 && l.length < 7 && l.length === nums(t).length && l.every(function (v) { return v[0] > 0 && v[0] < 21; }) ? l : null; }
  // どの型にも合わない問題：式は作らず、問題文を「わかっている こと」と「聞かれている こと」に分けて見せる。撮った時の考え方（see）は、答えの数を □ にして②に出す。答えが文の中にもある時・答えが言葉の時は出さず、絵を かいてみる すすめだけ
  function yomu(x, noHow) {
    try {
      if (!x || !x.q || !x.a || !x.c || x.kz || x.c.indexOf(x.a) < 0 || !(hoshii(x) || nums(plain(x.q)).length > 1 && !/漢字|かん字|読み|よみ/.test(plain(x.q)))) return null;
      var l = (String(x.q).match(/[^。？?]+[。？?]*\s*/g) || []).filter(function (v) { return v.trim(); }), k = l.map(function (v) { return new RegExp(NAN + '|□|どちら|どっち|どれ|いつ').test(plain(v)); }).lastIndexOf(true); if (k < 0) k = l.length - 1;
      var n = nums(plain(x.q)), an = nums(plain(x.a)), w = plain(x.a).replace(/\d+/g, ''), H = !noHow && x.see && x.see.t === 'how' && x.see.lines && String(x.see.lines[0] || ''), hl = null;
      if (H && an.length && w.length < 4 && !/[がはの、]/.test(w) && !an.some(function (v) { return n.indexOf(v) >= 0; })) { hl = H.replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); }).replace(/\d[\d,]*/g, function (d) { return an.indexOf(+d.replace(/,/g, '')) >= 0 ? '□' : d; }); if (hl.indexOf('□') < 0) hl = null; }
      var mn = mono(l.filter(function (v, i) { return i !== k; }).map(plain).join(''));
      return { zu: 'yomu', max: 2, look: '数《かず》に 色《いろ》を つけたよ。何《なに》を 聞《き》かれているのかな？', show1: { t: 'yomu', w: l.filter(function (v, i) { return i !== k; }), k: l[k], m: mn && mn.length === n.length ? mn : null }, show: { t: 'lines', l: [hl || '○や 線《せん》で、かんたんな 絵《え》を かいてみよう。'] }, say: hl ? '□に 入《はい》る 数《かず》は いくつかな？' : 'メモに 絵《え》を かくと、考《かんが》えやすく なるよ。',
        steps: [{ q: x.q, a: x.a, c: x.c.slice(), n: '' }], y: { k: '', q: x.q, a: x.a, c: x.c }, iro: n.filter(function (v, i) { return n.indexOf(v) === i; }).slice(0, 2), miss: function () { return '何《なに》を 聞《き》かれているか、もう一度《いちど》 たしかめよう。'; }, ask: function () { return null; } };
    } catch (e) { if (root.console) console.error('yomu', x && x.k, e); return null; }
  }
  // 計算が2回以上の問題。問題に付いた zu（撮った時に AI が作った材料）を、文の数と答えで確かめてから使う
  function kasane(x, t) {
    var L = String(x.zu).split(';'), N = nums(t), v = [], S, bad = L.length > 3 || KAKURE.test(t) || N.some(function (n) { return n !== 1 && (x.zu.match(/@?\d+/g) || []).indexOf(String(n)) < 0; }); if (!/^[\d@+\-*\/;]+$/.test(x.zu)) return null;
    S = L.map(function (s) { var m = /^(@?\d+)([-+*\/])(@?\d+)$/.exec(s), g = function (w) { if (w[0] === '@') return v[w.slice(1) - 1]; if (N.indexOf(+w) < 0) bad = true; return +w; }; if (!m) { bad = true; return {}; } var a = g(m[1]), b = g(m[3]), r = a === undefined || b === undefined ? NaN : calc(m[2], a, b); if (!(r > 0) || r > 9999) bad = true; v.push(r); var s0 = { o: m[2], a: a, b: b, z: r, A: m[1], B: m[3] }; if (m[2] === '*') { var zu = function (w) { return w[0] !== '@' && new RegExp('(?:^|\\D)' + w + '(?:円|えん|[^\\d。、]{1,3}ずつ)').test(t); }, za = zu(m[1]), zb = zu(m[3]); if (m[1][0] !== '@' && m[3][0] !== '@' && a !== b && za === zb) bad = true; if (zb && !za) bad = true; } if (m[2] === '/') bad = true; return s0; });
    var z = kotae(x); if (bad || z === null || v[v.length - 1] !== z) return null; if (S.length === 1) return bun(x, t, S[0].o, S[0].a, S[0].b);
    for (var i = 1; i <= S.length - 1; i++) if (x.zu.indexOf('@' + i) < 0) return null;   // 途中の答えを使わない材料は、つながっていない
    // 帯の図は使わない（本人 12-31）。1つずつの計算の絵を、1回目 → 2回目の順に出す。2回目の絵には途中の答えが入るので、1回目を解いてから見せる（steps の fig）
    var nm = function (w, n) { return w[0] === '@' ? '①②③'[w.slice(1) - 1] + 'の 答《こた》え' : String(n); }, E = S.map(function (s) { return dai(s.a, s.o, s.b) || { show: { t: 'lines', l: [s.a + ' ' + OP[s.o] + ' ' + s.b] }, say: '' }; });
    return { zu: 'kasane', look: '', show: E[0].show, say: '計算《けいさん》が ' + S.length + '回《かい》 いるよ。まず、' + S[0].a + ' ' + OP[S[0].o] + ' ' + S[0].b + '。' + E[0].say,
      steps: S.map(function (s, j) { var e = s.a + ' ' + OP[s.o] + ' ' + s.b, c; if (j + 1 < S.length) { c = step('①②③'[j] + 'は、' + e + '。いくつ？', s.z, [10, -10, 1]); c.fig = E[j].show; if (j && s.o === '-') c.say = E[j].say; return c; } return { q: nm(s.A, s.a) + 'と ' + nm(s.B, s.b) + 'を 使《つか》うよ。' + e + ' は？', a: x.a, c: x.c.slice(), n: '', fig: E[j].show, say: s.o === '-' ? E[j].say : '' }; }), y: { k: '', q: x.q, a: x.a, c: x.c }, iro: [],
      miss: function (w) { var n = nums(plain(w))[0]; return S.slice(0, -1).some(function (s) { return s.z === n; }) ? 'それは とちゅうの 答《こた》えだよ。聞《き》かれているのは 何《なに》かな？' : 'とちゅうの 計算《けいさん》を、1つずつ たしかめよう。'; } };
  }
  function of(x) {
    try { if (!x || !x.q || !x.a || !x.c || x.c.indexOf(x.a) < 0) return null; var t = plain(x.q), h = shiki(x, t) || mittsu(x, t) || atsume(x, t) || kazu(x, t) || (/[.．]\d|\d\/\d|分の/.test(t.replace(/\d+分の(?!\d|いくつ)/g, '')) ? null : pita(x, t) || (x.zu && kasane(x, t)) || bun(x, t)); return h || null; }
    catch (e) { if (root.console) console.error('zu', x && x.k, e); return null; }   // 読みとれない時は、絵なし（前からの「考え方」が出る）
  }
  // 絵を出したい問題か（算数で、数を答える物）。出せなかった物を数えるため
  function hoshii(x) { return !!x && /\d/.test(plain(x.q)) && /\d/.test(plain(x.a)) && !/漢字|かん字|読み|よみは/.test(plain(x.q)); }
  // 文の中の数に、帯と同じ色を付ける。KY（ふりがな）の前に印を入れ、後で色に替える
  function color(q, h, KY) { var n = [], s; if (!h.iro || !h.iro.length) return KY(q); s = String(q).replace(/[\d０-９,]+/g, function (d) { var v = nums(plain(d))[0], i = h.iro.indexOf(v); if (i >= 0 && n.indexOf(i) >= 0) i = h.iro.indexOf(v, i + 1); if (i < 0) return d; n.push(i); return (i ? '\uE002' : '\uE001') + d + '\uE003'; }); return KY(s).replace(/\uE001/g, '<b class="zu1">').replace(/\uE002/g, '<b class="zu2">').replace(/\uE003/g, '</b>'); }
  var Z = { of: of, yomu: yomu, hoshii: hoshii, color: color, plain: plain, KATA: KATA, moreru: moreru, deru: deru, iros: iros };
  if (typeof module !== 'undefined') module.exports = Z; else root.Zu = Z;
})(typeof window === 'undefined' ? globalThis : window);
