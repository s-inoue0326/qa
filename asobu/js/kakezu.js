// かけ算の文章題を、絵と指で分かるようにする部品（入れ物と、中の物）。保存・点数には触らない。戦いの問題の箱・道場・授業で同じ物を使う
// kz ＝ { ireru: 'さら'・'ふくろ'・'はこ' など, mono: 'いちご' など（分からなければ ''）, hitotsu: 1つ分 1〜9, ikutsu: いくつ分 1〜9, tani: 'こ', kazoe: 'まい', kiku: 'hitotsu'｜'ikutsu'｜'zenbu' }
// Kakezu.of(x)            … 問題 x から kz を作る（x.kz があればそれ。無ければ文から読む）。答えと合わない・読めない時は null
// Kakezu.html(kz, o)      … 動かない絵（文字列）。問題の文の下などに入れる。o.max＝1つの大きさの上限 px
// Kakezu.fig(箱, kz, o)   … 動かせる絵。o.max＝並べる場所の数（はじめに決め、数が増えても場所は動かない）, o.n＝はじめに出す数, o.tap(i)
//                            返す物：set(n) 出す数を変える／mark(i) その1つだけ目立たせる（-1 で消す）／num(i, 字) 青い番号／fill(i, 数) 中の数を変える／el(i)／fit()／off()
// Kakezu.miss(kz, 答え)   … まちがえた時の一言。何をするかまで言う。答えの数は言わない
// Kakezu.open({ x, kz, KY, tap(), ok(), say(文) }) … 指で動かすヒント。閉じたら { done: 最後まで動かした }
// 決まり（12-30 直し）：絵は、問題の文に出てくる順に作る（「おさらが 3まい」が先なら、おさらを3まい → 1まいに4こ）。式はいつも 1つ分×いくつ分
//   する所だけ、文の数と絵を同じ色で光らせ、矢印でつなぐ（1つ分＝だいだい、いくつ分＝青）。ほかの数はうすく。する事は1つで、置く所は点線の絵で先に見せる＝まちがえようがなく、「ちがう」と言わない
//   音が無くても分かる形にし、声は補助。答えの数は書かない・言わない
// 絵は img/kakezu/（作り方は test/kakezu_e.py）。点検は test/kakezu.js・kakezu_play.js
(function (root) {
  'use strict';
  var me = root.document && document.currentScript, BASE = me ? me.src.replace(/js\/kakezu\.js.*$/, 'img/kakezu/') : 'img/kakezu/', VER = me && (/\?.*$/.exec(me.src) || [''])[0] || '';
  // 入れ物 → [絵, 縦横の比（高さ÷幅）, 中の物を置く所 左・上・幅・高さ（1ますの %）, 数え方]
  var BOX = { sara: [0.63, 17, 37, 66, 54], hako: [0.74, 11, 32, 78, 54], fukuro: [1.05, 17, 39, 66, 54], kumi: [0.73, 14, 36, 72, 54] };
  var IRE = [[/ふくろ|袋/, 'fukuro', 'ふくろ', 'つ'], [/さら|皿/, 'sara', 'おさら', 'まい'], [/はこ|箱|ケース/, 'hako', 'はこ', 'つ']];
  var MONO = [['あめ玉?|\u98f4|キャンディ', 'ame'], ['いちご|\u82fa', 'ichigo'], ['みかん', 'mikan'], ['りんご', 'ringo'], ['ケーキ', 'cake'], ['クッキー|ビスケット', 'cookie'], ['どんぐり', 'donguri'], ['おにぎり', 'onigiri'], ['チョコ(?:レート)?', 'choco'], ['お?花|お?はな', 'hana'], ['えんぴつ|\u925b筆', 'enpitsu'], ['ボール|ビー玉', 'ball'], ['子ども|こども|人|ひと', 'hito']].map(function (r) { return [new RegExp('^(?:' + r[0] + ')$'), r[1]]; });   // 名前がぴったり同じ時だけ（「ボールペン」「花びん」に使わない）
  // 決まった絵が無い物は、玉（tama）とサイコロ形の箱（hako）を、色だけ替えて使う（本人 12-30）。[名前, 形_色]。絵は img/kakezu/ に 形_色.webp（10色ずつ）。水色・だいだいは 数の色と近いので、なるべく使わない
  var IRO = [['玉|たま', 'tama_ki'], ['ミニトマト|プチトマト|トマト|とまと|さくらんぼ|チェリー|うめぼし', 'tama_aka'], ['オレンジ|にんじん|かき|\u67ff|びわ', 'tama_daidai'], ['レモン|バナナ|なし|\u68a8|くり|\u6817|たこやき|たこ焼き|ピンポン玉', 'tama_ki'], ['メロン|すいか|スイカ|キャベツ|きゅうり|ピーマン|レタス|まめ|\u8c46|キウイ', 'tama_midori'], ['ぶどう|さつまいも|ブドウ|なす', 'tama_murasaki'], ['もも|\u6843|おはじき|ふうせん|風船', 'tama_pink'], ['パン|まつぼっくり|たまねぎ|じゃがいも|いも|コロッケ|だんご|ドーナツ', 'tama_cha'], ['たまご|\u5375|まんじゅう|おもち|もち|雪だま|シュークリーム|だいこん', 'tama_shiro'], ['ビーだま|シャボン玉', 'tama_mizu'], ['石|ごま', 'tama_kuro'],
    ['キャラメル|チョコケーキ|カステラ|まい木', 'hako_cha'], ['ガム|カード|色紙|おり紙|\u6298り紙|シール|リボン', 'hako_pink'], ['けしゴム|消しゴム|とうふ|さとう|はがき|かみ|紙', 'hako_shiro'], ['え本|絵本|本|ノート|ジュース|おかし|プリン|ゼリー', 'hako_ki'], ['つみ木|積み木|ブロック|おもちゃ|プレゼント', 'hako_aka'], ['せっけん|スプーン|フォーク', 'hako_mizu']];
  var IRN = []; IRO.forEach(function (r) { r[0].split('|').forEach(function (w) { IRN.push([w, r[1]]); }); }); IRN.sort(function (a, b) { return b[0].length - a[0].length; });   // 長い名前から見る（「ミニトマト」を「トマト」より先に）
  // 物の名前 → 絵の名前。表に無い物は黄色い玉。ほかのヒントからも使う（Kakezu.katachi('トマト') → 'tama_aka'、画像の場所は Kakezu.src('tama_aka')）
  function shiru0(w) { var m = find(MONO, w), k; if (m) return m[1]; for (k = 0; k < IRN.length; k++) if (w === IRN[k][0]) return IRN[k][1]; return ''; }
  function shiru(w) { return shiru0(w) || nuru(w, ''); }
  function e1(w) { return shiru(w) || nuru(w, 'tama') || 'tama_ki'; }
  // 文に色や形が書いてある物（青い 玉・赤い 花・四角い けしゴム）は、絵も必ず同じ色と形にする（本人 12-31「色が違うのは違和感」）。文の色の言葉 → 絵の色
  // かなの「くろの」「しろの」は「ふくろの」などと まぎれるので、「くろい」「くろいろの」の形だけ。hai＝部品に無い色
  var IW = [['\u8d64\u8272?|あか(?:いろ|色)|あか(?=い)|レッド', 'aka'], ['\u9752\u8272?|あお(?:いろ|色)|あお(?=い)|ブルー', 'ao'], ['\u9ec4\u8272?|きいろ|き色|イエロー', 'ki'], ['\u767d\u8272?|しろ(?:いろ|色)|しろ(?=い)|ホワイト', 'shiro'], ['\u9ed2\u8272?|くろ(?:いろ|色)|くろ(?=い)|ブラック', 'kuro'], ['\u8336\u8272?|ちゃいろ|ちゃ色|ブラウン', 'cha'], ['\u7dd1\u8272?|みどり(?:いろ|色)?|グリーン', 'midori'], ['ピンク(?:いろ|色)?|(?:もも|\u6843)(?:いろ|色)', 'pink'], ['\u7d2b\u8272?|むらさき(?:いろ|色)?|パープル', 'murasaki'], ['(?:オレンジ|だいだい)(?:いろ|色)', 'daidai'], ['\u6c34\u8272|みずいろ|みず色', 'mizu'], ['(?:\u91d1|\u9280|\u7070|きん|ぎん|はい)(?:いろ|色)|グレー', 'hai']];
  var IC = IW.map(function (r) { return r[0]; }).join('|'), KATA = '(?:(\u4e38い|まるい|まんまるい?の?)|(\u56db\u89d2い|しかくい|ましかくの))', NURU0 = new RegExp('^(?:(' + IC + ')(?:い|の))?(?:' + KATA + ')?(.+)$'), KATA1 = new RegExp('^(?:\u4e38い|まるい|\u56db\u89d2い|しかくい)(?=(?:' + IC + ')(?:い|の))');
  var NURU = { exec: function (w) { var k = KATA1.exec(w || ''); return NURU0.exec(k ? w.slice(k[0].length).replace(new RegExp('^(?:' + IC + ')(?:い|の)'), function (c) { return c + k[0]; }) : w || ''); } };   // 「まるい 青い 玉」は「青い まるい 玉」と読む
  // その物の、もとの色（同じ色なら、その物の絵のまま。ちがう色なら、色の玉・箱にする）
  var MOTO = { ringo: 'aka', ichigo: 'aka', mikan: 'daidai', donguri: 'cha', choco: 'cha', cookie: 'cha' };
  function irona(w) { var k = 0; for (; k < IW.length; k++) if (new RegExp('^(?:' + IW[k][0].replace(/\(\?=い\)/g, '') + ')$').test(w)) return IW[k][1]; return ''; }
  function nuru(w, moshi) {   // moshi＝物の名前が表に無い時の形（''なら、知らない物とする）
    var m = NURU.exec(w || ''), c, p, f; if (!m || !m[1] && !m[2] && !m[3]) return ''; c = m[1] ? irona(m[1]) : ''; p = shiru0(m[4]); if (p === 'hito' || !p && !moshi) return '';
    f = m[2] ? 'tama' : m[3] ? 'hako' : ''; if (!f && c && MOTO[p] === c) return p; f = f || (/^(tama|hako)_/.exec(p) || [])[1] || (/^(?:enpitsu|cake|choco)$/.test(p) ? 'hako' : p ? 'tama' : moshi); return f + '_' + (c || (/^(?:tama|hako)_(.+)$/.exec(p) || [])[1] || MOTO[p] || 'ki');
  }
  // 文の色を、絵に付けるかを決める（of の終わりで1回だけ）。付けるのは、色の言葉が 数える物の名前のすぐ前にある時だけ（青い 玉が 6こずつ）。ほかの物の色（赤い ぼうし・赤い はこ）では変えない
  // 色が2つ（赤い りんごと 青い りんご・赤と 青の 玉）など、はっきりしない時は、どの色でもない灰色にする（ちがう色を見せない）
  var KATA0 = '(?:\u4e38い|まるい|\u56db\u89d2い|しかくい)', IRX = '(?:お?さら|\u76bf|\u888b|はこ|箱|ケース|かご|わく|バケツ)', IRC = new RegExp('(' + IC + ')(?=[いのとや・、])', 'g');
  var NASHI = /^(?:\u7389|たま|ボール|ビー玉|ビーだま|おはじき|ふうせん|風船|お?花|お?はな|つみ木|積み木|ブロック|おもちゃ|カード|色紙|おり紙|\u6298り紙|シール|リボン|かみ|\u7d19|\u77f3|あめ玉?|\u98f4)$/;   // 名前だけでは色が決まらない物
  function iroduke(z, q) {
    // かなの「あおの 玉」「あかと あおの 玉」は、言葉の始まりの時だけ漢字と同じに読む（「ふくろの」の「くろの」と まぎれるため）
    var t = plain(String(q).replace(/《[^》]*》/g, '').replace(/ふくろ/g, '\u888b').replace(/(^|[\s、。とやにもはがを])(あか|あお|しろ|くろ)(?=[のとや])/g, function (_, a, c) { return a + { 'あか': '\u8d64', 'あお': '\u9752', 'しろ': '\u767d', 'くろ': '\u9ed2' }[c]; })).replace(/\u9762白|おもしろ|\u8d64ちゃん|\u9ed2\u677f/g, '/').replace(new RegExp('(?:' + IC + ')(?:い|の)(?=(?:' + KATA + ')?' + IRX + ')', 'g'), ''), C = {}, m, k, w = '', b, o, bad;
    IRC.lastIndex = 0; while ((m = IRC.exec(t))) C[irona(m[1])] = 1; k = Object.keys(C); if (!k.length) { m = !z.mono && z.siki && K.e && new RegExp('(?:^|[\\s、。])([^\\s、。\\d]{1,8})[がを]\\s*(?:1[^\\s、。\\d]{1,5}に\\s*)?' + z.hitotsu + '[^\\s、。\\d]{1,3}ずつ').exec(String(q).replace(/《[^》]*》/g, '')); if (m && shiru0(m[1]) && shiru0(m[1]) !== 'hito') { z.mono = m[1]; return z; }   // 「みかんが 1さらに 6こずつ」
      if (!z.mono && !/^\d[×x]\d/.test(t)) z.e = (/\u7389|ボール|\u4e38い|まるい/.test(t) ? 'tama_' : 'hako_') + 'hai'; return z; }   // 物の名前が決まらない文章題も灰色（りんごの文で黄色い箱にしない）。式だけの問題は、黄色い箱
    // 数える物のすぐ前：（形）（色）（形）（名前）が・を …6こずつ
    m = new RegExp('(' + KATA0 + '?(?:' + IC + ')(?:い|の)' + KATA0 + '?([^。、\\dとや]{1,10}))[がを][^。、\\d]{0,8}(?:1[^。、\\d]{1,6}に)?' + (new RegExp(z.hitotsu + '[^。、\\d]{1,3}ずつ').test(t) ? z.hitotsu + '[^。、\\d]{1,3}ずつ' : z.hitotsu + '(?!\\d)')).exec(t);   // 「赤い 紙が 3まい。1まいに 青い シールを 3まいずつ」の、紙の3を取らない
    if (m) { w = m[1]; b = m[2]; o = t.slice(0, m.index); var sg = new RegExp('^(.*?)(' + KATA0 + '?(?:' + IC + ')(?:い|の)' + KATA0 + '?(.+))$'), g; while ((g = sg.exec(b))) { o += w.slice(0, w.length - b.length) + g[1]; w = g[2]; b = g[3]; }   // 「赤い 紙に 青い シールを」は、後ろの方
      var ato = t.slice(m.index + m[0].length), iroB = new RegExp('(?:' + IC + ')(?:い|の)' + b); if (/[とや・、]$/.test(o) && (/[とや]$/.test(o) || new RegExp('(?:' + IC + ')[・、]$').test(o)) || !shiru0(b) && /[にのをがは]/.test(b) || k.length > 1 && (iroB.test(o) || iroB.test(ato) && ato.indexOf(w) < 0)) { w = ''; bad = 1; } }
    if (!w && !m && k.length === 1 && z.mono && !shiru0(z.mono) && nuru(z.mono, 'tama')) w = z.mono;   // 物が1種類だけの文で、名前に色が付いている
    if (w && (shiru(w) || z.mono)) { if (K.e) z.mono = w; else z.e = e1(w); return z; }
    if (z.mono && !bad && !NASHI.test(z.mono) && shiru0(z.mono)) return z;   // りんご・みかん など。ほかの物の色では変えない
    o = NASHI.test(z.mono || '') ? shiru0(z.mono) : ''; if (z.mono && (!o || bad)) z.mono = '';
    z.e = (/^hako/.test(o) || !o && !/\u7389|ボール|\u4e38い|まるい|おはじき|花|りんご|みかん/.test(t) ? 'hako_' : 'tama_') + 'hai'; return z;
  }
  // 文の中の、数える物の名前。文から「入れ物・数・決まった言葉」を全部のぞいて、残った言葉が1種類だけの時に、それを物の名前とする。
  // 2種類 残る時（みかんと りんご・えんぴつと 同じ数の けしゴム）や、知らない言葉がある時は ''（ちがう物の絵を出さない）
  // 表（MONO・IRO）にある言葉に ぴったり合う時だけ名前にする。無い言葉は名前なし（黄色い箱）：切りまちがえた名前（はがき→がき、くだもの→くだも）を見せないため。物を足す時は表へ
  function pick(q) {
    var t = plain(q).replace(/[「」『』]/g, '');
    if (/[ぁ-んァ-ヶー一-\u9fa5]の(?:お?さら|\u76bf|ふくろ|\u888b|はこ|箱|ケース)/.test(t.replace(/どの|\d(?:こ|個|つ|まい|枚|はこ|さら|ふくろ)の/g, '/'))) return '';   // 「チョコの はこ」は、チョコではない
    var P = /^(?:には|にも|では|に|は|が|を|も|で|の)(?=.{2}|[一-\u9fa5])/, S = {}, L;
    var s = t.replace(/お?さら|皿|ふくろ|袋|はこ|箱|ケース/g, '/').replace(/「?1つ分の数」?|「?いくつ分」?|何[こ個本つ枚]分/g, '/').replace(/\d+(?:こ|個|本|ほん|まい|枚|人|つ|つぶ)?(?:分|ぶん)?(?:入り|いり)?(?:ずつ)?/g, '/')
      .replace(/(?:(?:の|入)?(?:っ|せ|り|れ)て)?(?:あり|い|なり|いり)ま(?:す|した)か?|あると|ある|いる|(?:の[せり]|おき|なら(?:べ|び)|[入い](?:れ|り)|くばり|作り|つくり)ま(?:す|した)|(?:のせ|入れ|いれ|おく|ならべ|作|つく)(?:ると|る|た)|のった|入った|はいった|ですか|です|でしょうか?|ました/g, '/')
      .replace(/子どもがい?|ぜんぶで|全部で|みんなで|あわせて|どの|同じ|おなじ|の?数|なん(?:こ|まい|ぼん|つ)|何(?:こ|個|まい|枚|本|つ)|いくつ|ずつ|中/g, '/').replace(/[？?「」＋＝（）()×x]/g, '/').replace(/\/(?:こ|個|まい|枚|本)(?=\/)/g, '/');
    L = s.split(/[。、]/); L.forEach(function (c) { c.split('/').forEach(function (w, k) { if (k) { var g = [w.replace(P, ''), w.replace(/^[にはがをもでの]/, ''), w].map(function (z) { return z.replace(/(?:には|にも|では|[はがをにもでの])$/, ''); }).filter(shiru)[0]; w = g || w.replace(P, ''); } if (!shiru(w)) w = w.replace(/(?:には|にも|では|[はがをにもでの])$/, function (z) { return w.length > z.length ? '' : z; }); if (w && !/^(?:には|にも|では|[はがをにもでのとか])$/.test(w)) S[w] = 1; }); });
    var K1 = Object.keys(S); return K1.length === 1 && shiru(K1[0]) ? K1[0] : '';
  }
  function find(L, t) { return L.filter(function (r) { return r[0].test(t || ''); })[0]; }
  function ire(kz) { return (!kz.waku || /^(?:お?さら|お?\u76bf|ふくろ|\u888b|はこ|箱|ケース)$/.test(kz.ireru)) && find(IRE, kz.ireru) || [0, 'kumi', kz.ireru || '1つ分', '']; }
  function mono(kz) { return kz.e || (kz.mono ? e1(kz.mono) : 'hako_ki'); }   // 何の数か はっきりしない時は、黄色い箱。kz.e は iroduke が決めた絵
  function nm(kz) { return ire(kz)[1] === 'kumi' ? (kz.waku && kz.ireru || 'わ') : ire(kz)[2]; }                       // 声と文に使う、入れ物の名前。決まった絵が無い時は「わ」
  var YOMI = { '\u98f4': 'あめ', '\u82fa': 'いちご', '\u925b\u7b46': 'えんぴつ', '\u68a8': 'なし', '\u6817': 'くり', '\u8c46': 'まめ', '\u6843': 'もも', '\u5375': 'たまご', '\u67ff': 'かき', '\u82b1': 'はな', 'お\u82b1': 'おはな', '\u77f3': 'いし', '\u7d19': 'かみ', '\u672c': 'ほん', '\u7389': 'たま' }, KANA = { '\u8d64': 'あか', '\u9752': 'あお', '\u9ec4': 'き', '\u767d': 'しろ', '\u9ed2': 'くろ', '\u8336': 'ちゃ', '\u7dd1': 'みどり', '\u7d2b': 'むらさき', '\u6c34': 'みず', '\u8272': 'いろ', '\u4e38': 'まる', '\u56db\u89d2': 'しかく' };   // 漢字の名前は、かなで見せる
  function mn(kz) {
    var w = kz.mono, m = w && !YOMI[w] && !shiru0(w) && NURU.exec(w); if (!m || !m[1] && !m[2] && !m[3]) return YOMI[w] || w || (/^tama/.test(mono(kz)) ? 'たま' : 'ブロック');
    return w.slice(0, -m[4].length).replace(/\u56db\u89d2|[\u8d64\u9752\u9ec4\u767d\u9ed2\u8336\u7dd1\u7d2b\u6c34\u8272\u4e38]/g, function (c) { return KANA[c]; }) + ' ' + (YOMI[m[4]] || m[4]);   // 「あおい たま」
  }
  function per(kz) { return nm(kz) + ' 1' + kzo(kz); }
  function naka(kz) { return per(kz) + (ire(kz)[1] === 'sara' ? 'に のっている ' : 'に 入《はい》っている ') + (kz.mono ? mn(kz) : '物《もの》'); }   // 「1つ分」の言いかえ
  function cnt(kz, n) { return n + kzo(kz); }
  function src(n) { return BASE + n + '.webp' + VER; }
  function img(n, c, st) { return '<img class="' + c + '" src="' + src(n) + '" alt="" draggable="false"' + (st ? ' style="' + st + '"' : '') + '>'; }

  // ---- 文から読む ----
  function plain(t) { return String(t).replace(/《[^》]*》/g, '').replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); }).replace(/\s+/g, ''); }
  function good(k) { var i = function (n) { return n % 1 === 0 && n >= 1 && n <= 9; }; return k && i(k.hitotsu) && i(k.ikutsu) && /^(hitotsu|ikutsu|zenbu)$/.test(k.kiku) ? k : null; }
  function want(k) { return k.kiku === 'hitotsu' ? k.hitotsu : k.kiku === 'ikutsu' ? k.ikutsu : k.hitotsu * k.ikutsu; }
  function num(v) { var m = /\d+/.exec(plain(v)); return m ? +m[0] : NaN; }
  // 紙のかけ算の文は、「部品」の決まった組み合わせに 文ぜんぶが ぴったり合う時だけ読む（表に無い入れ物・キャラクターなどの名前でも読める）：
  //   A「1つの わくに ○○が 2ひきずつ」 B「わくは 4つ」 C「4つの わくに ○○が 2ひきずつ」 ＋ 聞き方「○○は ぜんぶで 何びき？」「ぜんぶの 数を もとめる かけ算の しきと 答えは？」
  //   入れ物は2回とも同じ言葉、物が2回出る時も同じ言葉。数は 1つ分と いくつ分の2つだけ。答えが式の時は、1つ分×いくつ分 の順で、計算も合う時だけ
  var TANI = { 'びき': 'ひき', 'ぴき': 'ひき', '\u5339': 'ひき', '\u500b': 'こ', '\u672c': 'ほん', 'ぼん': 'ほん', 'ぽん': 'ほん', '\u679a': 'まい', 'わ': 'わ', '\u7fbd': 'わ', 'ば': 'わ', '\u53f0': 'だい' };
  // 数で読みが変わる数え方（3びき・6ぴき）は、quiz.js の Quiz.tan で決める
  // kz.tani には もとの数え方だけを持つ。読みは、出す所（画面・声・記録）で、そのつど tan(kz.tani, 数) で決める
  var QZ = root.Quiz || (typeof module !== 'undefined' && module.exports ? require('./quiz.js') : null);
  function tan(u, n) { return QZ ? QZ.tan(u, n) : u; }
  var KT = '(?:こ|個|ひき|びき|ぴき|\u5339|わ|羽|人|ほん|ぼん|ぽん|本|まい|枚|だい|台|さつ|冊|つ)', NA = '([ぁ-んァ-ヶー一-\u9fa5]{1,12}?)', VB = '(?:(?:い|あり)ます|いて|あって|(?:入|はい|の|すわ|と)(?:って|まって)(?:います|いて|い)?|(?:のせ|入れ|いれ|くばり|おき)(?:ます|て))?';
  var IR = '([ぁ-んァ-ヶー一-\u9fa5]{1,8}?)', KA = '(つ|こ|個|まい|枚|はこ|さら|ふくろ|本|ほん|台|だい|れつ|列|くみ|組|人)', ED = '(?:あります|います|です|あって|あり)?', SP = '[。、]';
  function kzo(kz) { return ire(kz)[1] === 'sara' ? 'まい' : 'つ'; }   // 入れ物の数え方。紙・声・ヒントは全部これで言う
  var BU = {
    ab: new RegExp('^1(?:つの|この|まいの|枚の|)' + IR + 'に' + NA + '[がを](\\d)(' + KT + ')ずつ' + VB + SP + '(?:(?:同じ|おなじ|その)?\\1[はが])(\\d)' + KA + ED + SP + '(.+)$'),
    ba: new RegExp('^' + IR + '[はが](\\d)' + KA + ED + SP + '(?:(?:どの|1(?:つの|この|まいの|枚の|))\\1|1(?:まい|枚|つ|こ))に' + NA + '[がを](\\d)(' + KT + ')(?:ずつ)?' + VB + SP + '(.+)$'),
    c: new RegExp('^(\\d)' + KA + 'の' + IR + 'に(?:それぞれ)?' + NA + '[がを](\\d)(' + KT + ')ずつ' + VB + SP + '(.+)$')
  };
  var KAZU = '(?:ぜんぶ|全部|みんな)', OWA = '(?:[。？?]*)$', KIKU = [
    new RegExp('^(?:(.{1,12}?)は、?)?' + KAZU + 'で、?(?:何|なん)(' + KT + '|にん|ば)(?:(?:い|あり)ます|です|になります)?か?' + OWA),
    new RegExp('^(?:(.{1,12}?)は、?)?' + KAZU + 'で、?いくつ(?:(?:い|あり)ます|です|になります)?か?' + OWA),
    new RegExp('^(?:(.{1,12}?)の)?' + KAZU + 'の(?:数|かず)(?:を(?:もとめる|\u6c42める|出す|だす)、?(?:かけ算の|かけざんの)?(?:しき|式)(?:と、?(?:答え|こたえ))?)?は(?:どれ|何|なに|いくつ)?(?:です)?か?' + OWA),
    new RegExp('^(?:(.{1,12}?)の)?(?:' + KAZU + 'の(?:数|かず)を(?:もとめる|\u6c42める|出す|だす)、?)?(?:かけ算|かけざん)の(?:しき|式)(?:と、?(?:答え|こたえ))?(?:は|に(?:すると|あらわすと|表すと))(?:どれ|何|なに)?(?:です)?か?' + OWA)];
  // 答えが 1つ分×いくつ分 と合うか：「15こ」、「5×3＝15」「5×3」（順も同じ）
  function kotae(a, h, n) { var t = plain(a).replace(/[xX✕*]/g, '×').replace(/=/g, '＝'), m = /^(\d+)×(\d+)(?:＝(\d+)\D{0,3})?$/.exec(t); return m ? +m[1] === h && +m[2] === n && (!m[3] || +m[3] === h * n) : /^\d+\D{0,4}$/.test(t) && parseInt(t, 10) === h * n; }
  // 入れ物の名前は、表とぴったり同じか、分かち書きで はっきり切れている時だけ（「3つのおにぎりに」を「お」にしない）
  var IRL = /^(?:お?さら|\u76bf|はこ|箱|ふくろ|\u888b|わく|かご|ケース|すいそう|\u6c34\u69fd|ふうとう|びん|コップ|カップ|トレー|たな|ページ)$/;
  function kugiri(raw, w) { return raw.split(/[\s、。]+/).some(function (s) { s = s.replace(/^(?:どの|\d(?:つ|こ|まい|枚|はこ|さら|ふくろ|本|ほん|台|だい|れつ|列|くみ|組|人)?の?)/, ''); return s === w || s.slice(0, w.length) === w && /^(?:には|にも|に|は|が)$/.test(s.slice(w.length)); }); }
  function siki(a) { return /[×xX✕*]/.test(plain(a)); }
  function waku(x) {
    var t = plain(x.q).replace(/(\d?)お?(?:さら|\u76bf)(?=([にはがもの、。]))/g, function (_, d, w) { return d && !(d === '1' && w === 'に') ? d + 'さら' : d + 'おさら'; }), T = function (u) { return u === 'にん' ? '人' : TANI[u] || u; }, m, o, z, k;
    if ((m = BU.ab.exec(t))) o = [m[1], m[2], m[3], m[4], m[5], m[7], m[6]]; else if ((m = BU.ba.exec(t))) o = [m[1], m[4], m[5], m[6], m[2], m[7], m[3]]; else if ((m = BU.c.exec(t))) o = [m[3], m[4], m[5], m[6], m[1], m[7], m[2]]; else return null;
    if (/^[はも]./.test(o[1])) { var g = String(x.q).replace(/《[^》]*》/g, ''), b = o[1].slice(1); if (/に[はも]\s/.test(g) || shiru(b) && !shiru(o[1]) && !/に\s+[はも]/.test(g)) o[1] = b; else if (!/に\s+[はも]/.test(g) && !shiru(o[1])) return null; }   // 「おさらには なし」と「おさらに はなび」。分かち書きで決め、決まらない時は読まない
    k = KIKU.map(function (r) { return r.exec(o[5]); }).filter(Boolean)[0] || siki(x.a) && /^(?:しき|式)(?:と、?(?:答え|こたえ))?は(?:どれ|何|なに)?(?:です)?か?(?:[。？?]*)$/.exec(o[5]); if (!k || k[1] && k[1] !== o[1] || k[2] && T(k[2]) !== T(o[3])) return null;
    var raw = String(x.q).replace(/《[^》]*》/g, ''); if (/[とや]/.test(o[1]) && !shiru(o[1]) && !(/\s/.test(raw) && raw.indexOf(o[1]) >= 0) || /ずつ|それぞれ|さら|\u76bf|はこ|箱|ふくろ|\u888b/.test(o[1]) || /^(?:ほか|べつ|別)/.test(o[0])) return null;   // 「りんごと みかんが」＝物が2種類かもしれない
    z = { waku: 1, ireru: o[0], mono: K.e ? o[1] : '', hitotsu: +o[2], ikutsu: +o[4], tani: /^[\u4e00-\u9fff]$/.test(o[3]) ? o[3] : T(o[3]), kazoe: 'つ', kiku: 'zenbu' }; if (!IRL.test(o[0]) && !kugiri(raw, o[0])) return null; if (!(/^お?(?:さら|\u76bf)$/.test(o[0]) ? /^(?:まい|枚|さら|つ)$/ : /^(?:はこ|箱|ケース)$/.test(o[0]) ? /^(?:つ|こ|個|はこ)$/ : /^(?:ふくろ|\u888b)$/.test(o[0]) ? /^(?:つ|こ|個|ふくろ)$/ : /^(?:つ|こ|個)$/).test(o[6]) || /(?:人|\u53cb|とも|\u5b50|子ども|こども|男|女|さん|くん|ちゃん|チーム)/.test(o[0])) return null;   // 名前で言うのは「1つの」「1まいの おさら」と言える入れ物だけ。人・3台の車・3本の木 は、紙・声・ヒントの言い方がずれるので読まない（kami14・15）。答えが式なら、下の名前なしの絵になる
    return good(z) && kotae(x.a, z.hitotsu, z.ikutsu) ? z : null;
  }
  // どの形にも合わない かけ算で、答えが式（5×3＝15）の時だけ：正しい式の1つ目が「□こずつ」の数で、2つ目が文のもう1つの数なら、名前を付けずに「わ □つに、箱が□こずつ」の絵にする。答えが数だけの文では使わない（たまたま かけた数と合う文で、うその絵になる）
  function ippan(x) {
    var t = plain(x.q), m = /(\d)[^\d、。]{0,3}ずつ/.exec(t), l, n, z; if (!siki(x.a) || !m || (t.match(/ずつ/g) || []).length !== 1 || /のこり|残り|ちがい|おつり|わけ|分け|あまり|食べ|たべ|あげ|つか[いう]|使|÷|＋|−|倍|ばい|時|番|目|月|円/.test(t)) return null;
    l = (t.match(/\d+/g) || []).map(Number); n = l.slice(); n.splice(l.indexOf(+m[1]), 1); n = n.filter(function (v) { return v !== 1; }); if (n.length !== 1 || m[1] === '1') return null;
    var na = /(?:^|[\s、。])([^\s、。\d]{1,8})[がを]\s*$/.exec(String(x.q).replace(/《[^》]*》/g, '').split(/\d+\s*[^\d\s、。]{0,3}ずつ/)[0]); na = na && K.e && shiru0(na[1]) && shiru0(na[1]) !== 'hito' ? na[1] : '';   // 数の すぐ前の物の名前が、分かち書きで はっきり切れていて 表にあれば使う
    z = { waku: 1, ippan: 1, ireru: '', mono: na, hitotsu: +m[1], ikutsu: n[0], tani: 'こ', kazoe: 'つ', kiku: 'zenbu' }; return good(z) && kotae(x.a, z.hitotsu, z.ikutsu) ? z : null;
  }
  function of(x) { var z = of1(x); if (z && x && siki(x.a)) z.siki = 1; return z && x && x.q ? iroduke(z, x.q) : z; }   // siki＝答えが式の問題。ヒントの中で「5×3」を書かない
  function of1(x) {
    if (!x || !x.q || x.kz) return yomu(x); var k = siki(x.a) ? null : yomu(x), w; if (k && (k.mono || k.kiku !== 'zenbu' || !k.ireru)) return k; if ((w = waku(x)) || k) return w || k;
    if (siki(x.a) && !/^\d[×x]\d/.test(plain(x.q)) && (k = /＝(\d+)/.exec(plain(x.a).replace(/=/g, '＝')))) { k = yomu({ q: String(x.q).replace(/(?:しき|式)と\s*(?:答《こた》え|答え|こたえ)/, '数'), a: k[1] }); if (k && k.kiku === 'zenbu' && kotae(x.a, k.hitotsu, k.ikutsu)) return k; }
    return ippan(x);
  }
  function yomu(x) {
    if (!x || !x.q) return null; if (x.kz) return good(x.kz) && num(x.a) === want(x.kz) ? Object.assign({}, x.kz, { mono: x.kz.mono || (K.e ? pick(x.q) : '') }) : null;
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
    if (!katachi(t, h, U, C)) return null;
    var q = t.split(/[。]/).filter(function (s) { return /何|なん|いくつ/.test(s); }).pop() || '', kk = /ぜんぶ|全部|みんな|あわせて/.test(q) ? 'zenbu' : /1つ分|1まい分/.test(q) ? 'hitotsu' : /いくつ分/.test(q) ? 'ikutsu' : /ずつ/.test(q) ? 'hitotsu' : new RegExp('(?:何|なん)(?:' + C + '|つ分)|(?:' + C + ')[はが](?:何|なん|いくつ)').test(q) ? 'ikutsu' : '';
    return done({ ireru: c[0], mono: !K.e ? '' : u === '人' ? '人' : pick(x.q), hitotsu: h, ikutsu: n, tani: u, kazoe: '', kiku: kk });
    function done(z) { return good(z) && num(x.a) === want(z) ? z : null; }   // 答えと合わない時は、読みちがいなので出さない
  }
  // 決まった形の文だけ通す（Astra3 の指摘が続いたので、だめな文を足していく形をやめた）：入れ物1種類・物1種類・数2つ（1つ分と いくつ分が1回ずつ）
  // 数えない物：聞いている「2この いくつ分」（1つ分と同じ時だけ）、「1まいに」「1つ分」「1まいの おさらに」の1（後に「に・分・あたり」が続く時だけ）。「6こと 6こ」「3＋3＋3」は1回と数える。言い直しも、色ちがいの入れ物も、ほかの物も、数が3つになるので通らない
  function katachi(t, h, U, C) {
    var v = /(\d+)[^\d。、]{0,3}[のが]「?いくつ分/.exec(t); if (v && +v[1] !== h || /それぞれ|倍|ばい|半分|はんぶん|[二三四五六七八九十][つこ個枚本人]/.test(t)) return false;
    if ((t.match(new RegExp('(?:赤|青|黄|白|黒|緑|茶|あか|あお|きいろ|しろ|くろ|みどり|大き|小さ|おおき|ちいさ)[いなの色]{0,2}(?:' + C + ')', 'g')) || []).length > 1) return false;   // 「赤い おさら 2まいと 白い おさら 1まいに」＝入れ物が2種類
    var s = t.replace(/\d+[^\d。、]{0,3}[のが](?=「?いくつ分)/g, '').replace(new RegExp('(\\d+' + U + ')(?:と\\1)+', 'g'), '$1').replace(/(\d+)(?:＋\1)+/g, '$1')
      .replace(new RegExp('(^|\\D)1(?=(?:' + C + '|まい|枚|つ|組)(?:に|分|ぶん|あた|\\d))', 'g'), '$1').replace(new RegExp('(^|[^\\dをがはも])1(?=(?:まい|枚|つ)の(?:' + C + ')に)', 'g'), '$1'),
      T = '[^ひおるくすつうむにのはがをも。、\\d]と[^。、\\d]{1,8}[をが]', N = h + U;
    return (s.match(/\d+/g) || []).length === 2 && !new RegExp(T + '[^。、\\d]{0,8}' + N).test(s) && !new RegExp(N + '(?:ずつ)?[^。、\\d]{0,6}' + T).test(s);
  }
  // 文に、いくつ分（おさら 3まい）が先に出てくるか
  function saki(q, kz) { var s = color(q, kz, function (t) { return t; }), a = s.indexOf('"kz1"'), b = s.indexOf('"kz2"'); return b >= 0 && a >= 0 && b < a; }
  // 問題の文の数に色を付ける。KY（ふりがな）の前に印を入れ、後で色に替える
  // 1つ分と いくつ分が同じ数の時は、値では分からない。下の2つの形にぴったり合う文だけ、場所で決める。ほかは色を付けない（取りちがえた色を見せない）
  var KATA = [/^(お?さら|ふくろ|\u888b|はこ|箱)が\s*(\d)(?:まい|つ|こ|はこ|さら|ふくろ)\s*あります。\s*どの\s*(?:お?さら|ふくろ|\u888b|はこ|箱)にも\s*[^\d。、]{1,8}?が\s*(\d)[^\d。]*。[^\d]*$/, /^1(?:まいの\s*お?さら|つの\s*(?:ふくろ|はこ)|さら|ふくろ|はこ)に\s*[^\d。、]{1,8}?が\s*(\d)[^\d。]*。\s*(?:同じ\s*)?(?:お?さら|ふくろ|はこ)[がは]\s*(\d)[^\d。]*。[^\d]*$/];
  function color(q, kz, KY) {
    var W = 'まい|枚|つ|はこ|箱|さら|ふくろ|\u888b|れつ|列|組', s = String(q), n = 0, m0, T1 = kz.hitotsu === kz.ikutsu ? ((m0 = s.replace(/《[^》]*》/g, '')), KATA[0].test(m0) ? [2, 1] : KATA[1].test(m0) ? [0, 1, 2] : []) : null;
    s = s.replace(/(\d+)(?=(\s*(?:《[^》]*》)?)([^\d\s]{0,3}))/g, function (d, _, sp, a) {
      if (T1) { var v = T1[n++]; return v ? (v === 1 ? '\uE001' : '\uE002') + d + '\uE003' : d; }
      var h = +d === kz.hitotsu, i = +d === kz.ikutsu, w = new RegExp('^(' + W + ')').test(a) && !/^[^。、]*ずつ/.test(a); if (d === '1' && !/ずつ/.test(a)) return d;
      return h && !(i && w) && !(w && !/^まい|^枚/.test(a)) ? '\uE001' + d + '\uE003' : i ? '\uE002' + d + '\uE003' : h ? '\uE001' + d + '\uE003' : d;
    });
    return KY(s).replace(/\uE001/g, '<b class="kz1">').replace(/\uE002/g, '<b class="kz2">').replace(/\uE003/g, '</b>');
  }

  // ---- 文を そろえる（本人 12-30「計算の過程と結果が変わらなければ、文は調整してよい」） ----
  // dan 0＝1つ分が先・いちご、1＝いくつ分が先・もとの物、2＝もとの文。数・式・答えは同じ。作った文を もう一度読んで、同じ数にならなければ もとのまま
  function dan(n) { return n >= 8 ? 2 : n >= 4 ? 1 : 0; }
  function susumu(n, good) { n = Math.min(n || 0, 8); return good ? Math.min(n + 1, 8) : Math.max(0, n - 2); }   // ヒント無しで合えば1つ進み、まちがえたら2つもどる
  // 文に書いてある、入れ物の数。決まった形だけから取る：「おさらは 3まい」「3まいの おさら」「4はこ」（入れ物の言葉と、その入れ物の数え方が そろった所だけ。カードの「2まい」などは取らない）
  function irekazu(q, kz) {
    var t = ire(kz)[1], w = { sara: 'さら', hako: 'はこ', fukuro: 'ふくろ' }[t], s = q.replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); }).replace(/\s/g, '').replace(/箱/g, 'はこ').replace(/皿/g, 'さら').replace(/袋/g, 'ふくろ'), l = [], m, r; if (!w) return { s: s, w: '', l: l };
    var C = t === 'sara' ? '(?:まい|枚)' : '(?:つ|こ|個)'; r = new RegExp(w + '(?:が|は)(\\d+)' + C + '|(\\d+)' + C + 'の(?:同じ|おなじ)?お?' + w + '|(\\d+)' + w, 'g');
    while ((m = r.exec(s))) l.push(+(m[1] || m[2] || m[3])); return { s: s, w: w, l: l };
  }
  // 言葉を書き足すのは、入れ物の数が 文にあって、まとまりの数と同じ時だけ（「1つの はこに 2人が 6こと 6こ」は、箱の数が まとまりの数でない）
  function kazuAru(q, kz) { var l = irekazu(q, kz).l; return l.indexOf(kz.ikutsu) >= 0 && l.every(function (n) { return n === 1 || n === kz.ikutsu; }); }
  // はじめから絵を見せてよい決まった形：①入れ物の数が書いてあって、まとまりの数と同じ ②「おさらは 何まい？」のように、入れ物の数を聞く（「〜ずつ」があり、人は出てこない）。ほかは全部、絵はボタンの中
  function miseruka(q, kz) {
    if (kz.waku || kazuAru(q, kz)) return true; var k = irekazu(q, kz); return kz.kiku === 'ikutsu' && !!k.w && k.l.every(function (n) { return n === 1; }) && /ずつ/.test(k.s) && !/人|ひとり|ふたり/.test(k.s) && new RegExp(k.w + '(?:は|が)(?:何|なん|いくつ)').test(k.s);
  }
  function bun(x, kz, d) {
    var i = ire(kz), u = kz.tani, sr = i[1] === 'sara', M = kz.mono, q, z; if (d < 2 && kz.kiku !== 'zenbu' && kazuAru(plain(x.q || ''), kz) && /[つい枚]分/.test(plain(x.q || ''))) {   // 「いくつ分」「1つ分」を聞く文は、物の言い方をそばに足す
      q = String(x.q).replace(/[\s？?。]*$/, '？') + '（' + (kz.kiku === 'ikutsu' ? nm(kz) + 'は いくつ？' : per(kz) + 'に、' + mn(kz) + 'は いくつ？') + '）'; z = kz.kiku === 'hitotsu' && !M || i[1] === 'kumi' ? null : of({ q: q, a: x.a }); return z && z.hitotsu === kz.hitotsu && z.ikutsu === kz.ikutsu && z.kiku === kz.kiku ? q : '';
    }
    if (kz.waku) return d || kz.ippan ? '' : String(x.q);   // もとの文のままで、紙の形にできる
    if (!(d < 2) || kz.kiku !== 'zenbu' || i[1] === 'kumi' || !M || !shiru(M) || !/^[こ個]$/.test(u) || plain(x.a) !== kz.hitotsu * kz.ikutsu + u) return '';   // 替えるのは、数え方が「こ」で、物の名前が分かり、答えの札の単位も同じ時だけ
    if (!d && !(JSON.stringify(x.see || '').indexOf(M) >= 0)) M = 'いちご';   // 考え方の文に物の名前が出てくる時は、名前を替えない
    var iru = sr ? 'のっています' : '入《はい》っています', all = M + 'は ぜんぶで 何《なん》' + u + ' ありますか？', k = kz.ikutsu + (sr ? 'まい' : 'つ');
    q = d ? i[2] + 'が ' + k + ' あります。どの ' + i[2] + 'にも ' + M + 'が ' + kz.hitotsu + u + ' ' + iru + '。' + all : '1' + (sr ? 'まいの おさら' : i[2]) + 'に ' + M + 'が ' + kz.hitotsu + u + ' ' + iru + '。' + i[2] + 'は ' + k + ' あります。' + all;
    z = of({ q: q, a: x.a }); return z && z.hitotsu === kz.hitotsu && z.ikutsu === kz.ikutsu && z.kiku === 'zenbu' && z.mono === M ? q : '';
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
    css(); var n = kz.ikutsu, c = n <= (o && o.yoko || 5) ? n : Math.ceil(n / 2), s = ''; for (var i = 0; i < n; i++) s += '<span class="kzc">' + cell(kz, kz.hitotsu) + '</span>';
    return '<div class="kzh novb" role="img" aria-label="' + nm(kz) + 'が ' + cnt(kz, n) + '" style="grid-template-columns:repeat(' + c + ',minmax(0,' + (o && o.max || 92) + 'px))">' + s + '</div>';
  }
  function best(W, H, n) { var r = { s: 0, c: 1 }; for (var c = 1; c <= n; c++) { var g = 6, s = Math.min((W - (c - 1) * g) / c, (H - (Math.ceil(n / c) - 1) * g) / Math.ceil(n / c)); if (s > r.s) r = { s: s, c: c }; } return r; }
  function fig(box, kz, o) {
    css(); o = o || {}; var max = o.max || kz.ikutsu || 1, L = [], n = 0, d = document.createElement('div'), ro = null; d.className = 'kzf novb'; box.appendChild(d);
    function fit() { var W = d.clientWidth, H = d.clientHeight; if (!W || !H) return; var b = best(W, H, max), s = Math.min(b.s, o.big || 260), rn = Math.ceil(max / b.c), g = 6; L.forEach(function (e, i) { var y = Math.floor(i / b.c), x = i % b.c; e.style.width = e.style.height = s + 'px'; e.style.left = (W - b.c * s - (b.c - 1) * g) / 2 + x * (s + g) + 'px'; e.style.top = (H - rn * s - (rn - 1) * g) / 2 + y * (s + g) + 'px'; }); }
    function add(i) { var e = document.createElement(o.tap ? 'button' : 'div'); if (o.tap) { e.type = 'button'; e.setAttribute('aria-label', nm(kz) + ' ' + (i + 1)); e.addEventListener('click', function () { o.tap(i); }); } e.className = 'kzc'; e.dataset.t = ire(kz)[1]; e.innerHTML = cell(kz, o.fill == null ? kz.hitotsu : o.fill); d.appendChild(e); L[i] = e; }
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
    var n = siki(v) ? NaN : num(v), h = kz.hitotsu, i = kz.ikutsu, all = h * i, I = nm(kz), M = mn(kz), go = kz.kiku === 'hitotsu' ? naka(kz) + 'を、指《ゆび》で かぞえよう。' : kz.kiku === 'ikutsu' ? I + 'を、指《ゆび》で 1つずつ かぞえよう。' : I + 'に ' + M + 'を 入《い》れて、同《おな》じ ' + I + 'を ならべよう。';
    if (h !== i && kz.kiku === 'hitotsu' && n === i) return n + 'は、' + I + 'の 数《かず》だよ。' + go;
    if (h !== i && kz.kiku === 'ikutsu' && n === h) return n + 'は、' + naka(kz) + 'の 数《かず》だよ。' + go;
    if (kz.kiku !== 'zenbu' && n === all) return n + 'は、' + (kz.mono ? M + ' ' : '') + 'ぜんぶの 数《かず》だよ。' + go;
    if (kz.kiku === 'zenbu' && h !== i && n === i && n !== all) return n + 'は、' + I + 'の 数《かず》だよ。' + go;
    if (kz.kiku === 'zenbu' && h !== i && n === h && n !== all) return n + 'は、' + naka(kz) + 'の 数《かず》だよ。' + go;
    if (kz.kiku === 'zenbu' && n === h + i && n !== all) return h + 'と ' + i + 'を たすと、' + I + 'の 数《かず》も まざるよ。' + go;
    return go;
  }

  // ---- 指で動かすヒント ----
  function open(o) {
    css(); return new Promise(function (ok) {
      var kz = o.kz, KY = o.KY || function (t) { return t; }, I = nm(kz), M = mn(kz), h = kz.hitotsu, n = kz.ikutsu, u = tan(kz.mono && kz.tani || 'こ', h), ks = ire(kz)[1] === 'sara' ? 'まい' : 'つ', d = document.createElement('div'), F = null, at = 0, R = { done: false }, busy = 0, tm = [], hito = null, wo = '';
      var A = kz.kiku === 'zenbu' && saki(o.x.q, kz), ST = kz.kiku === 'hitotsu' ? [erabu, kazoeru, owari] : kz.kiku === 'ikutsu' ? [narabeta, owari] : A ? [oku, noseru, tasu, owari] : [noseru, fuyasu, tasu, owari];
      d.className = 'ov mid kzo'; d.innerHTML = '<div class="panel kzp"><svg class="kzv" aria-hidden="true"><path/><path/></svg><div class="kzt"><b class="grow"></b><button data-kz="end">' + (o.modo ? KY(o.modo) : 'もどる') + '</button></div><div class="kzq">' + color(o.x.q, kz, KY) + '</div><div class="kzg"></div><div class="kzw" aria-live="polite"></div><div class="kzd"></div></div>';
      document.body.appendChild(d); var G = q('.kzg'), W = q('.kzw'), D = q('.kzd'), V = q('.kzv'), ro = root.ResizeObserver && new ResizeObserver(function () { requestAnimationFrame(sasu); });
      // 数のすぐ後の「まい・こずつ」も、数といっしょに光らせる
      d.querySelectorAll('.kzq .kz1,.kzq .kz2').forEach(function (b) { var x = b.nextSibling, m = x && x.nodeType === 3 && /^\s*(?:まい|つ|さら|ふくろ|はこ|れつ|こ|本|ひき|人)(?:ずつ)?/.exec(x.data); if (m) { b.appendChild(document.createTextNode(m[0])); x.data = x.data.slice(m[0].length); } });
      if (kz.mono && /^(?:tama|hako)_/.test(mono(kz))) { var f = document.createElement('span'); f.className = 'kzna'; f.innerHTML = img(mono(kz), '') + '＝' + KY(M); q('.kzq').appendChild(f); }
      q('[data-kz=end]').addEventListener('click', end); G.addEventListener('click', function () { if (hito && Date.now() >= busy) hito(); }); if (ro) ro.observe(G); go(0);
      function q(s) { return d.querySelector(s); }
      function end() { if (o.tap) o.tap(); tm.forEach(clearTimeout); if (ro) ro.disconnect(); if (F) F.off(); d.remove(); ok(R); }
      function ato(f, ms) { tm.push(setTimeout(function () { if (d.isConnected) f(); }, ms)); }
      function iro(t) { return KY(t).replace(/\[1:(\d)([^\]]*)\]/g, '<b class="kz1">$1$2</b>').replace(/\[2:(\d)([^\]]*)\]/g, '<b class="kz2">$1$2</b>'); }   // [1:6こ] ＝1つ分の色、[2:4まい] ＝いくつ分の色（KY は < を字にするので、後から色を付ける）
      function say(t) { W.innerHTML = '<span>' + iro(t) + '</span>'; if (o.say) o.say(t.replace(/\[\d:([^\]]*)\]/g, '$1')); }
      function go(i) {
        at = i; hito = null; wo = ''; q('.kzt b').innerHTML = ST.map(function (_, k) { return '<i class="kzp1' + (k < i ? ' z' : k === i ? ' on' : '') + '"></i>'; }).join(''); q('.kzt b').setAttribute('aria-label', i < ST.length - 1 ? 'あと ' + (ST.length - 1 - i) + 'つ' : 'できた'); if (F) { F.off(); F = null; } G.innerHTML = D.innerHTML = ''; ST[i](); sasu();
      }
      function btn(t, f, c) { var b = document.createElement('button'); b.className = c || 'go'; b.innerHTML = iro(t); b.addEventListener('click', function () { if (Date.now() < busy) return; if (o.tap) o.tap(); f(b); }); D.appendChild(b); return b; }
      function next() { hito = null; busy = Date.now() + 400; go(at + 1); }
      function dekita() { hito = null; te(null); wo = ''; sasu(); if (o.ok) o.ok(); ato(next, 1000); }
      // いま する所：文の中の数（k＝1 か 2）を光らせ、絵の e へ矢印を引く。文の字の後ろを通す
      function hikaru(k, e) { d.querySelector('.kzp').dataset.on = k; wo = e; sasu(); }
      function sasu() {
        var b = wo && q('.kzq .kz' + d.querySelector('.kzp').dataset.on), P = V.childNodes; if (!b || !wo.isConnected) { V.style.display = 'none'; return; } V.style.display = '';
        var p = V.getBoundingClientRect(), a = b.getBoundingClientRect(), g = G.getBoundingClientRect(), c = wo.getBoundingClientRect(), yoko = g.right < a.left, x = a.left + a.width / 2 - p.left, y = a.bottom - p.top, X = (yoko ? Math.min(c.right, g.right - 6) : c.left + c.width / 2) - p.left, Y = (yoko ? c.top + c.height / 2 : Math.max(c.top + (wo.dataset.t === 'sara' ? c.height * .3 : 0), g.top) + 8) - p.top;
        var w = q('.kzq').getBoundingClientRect(); if (yoko) { x = w.left - p.left - 4; y = Y; X = Math.min(X, x - 22); } else y = Math.max(y, w.bottom - p.top);
        P[0].setAttribute('d', yoko ? 'M' + x + ' ' + y + 'Q' + (x + X) / 2 + ' ' + y + ' ' + (X + 14) + ' ' + Y : 'M' + x + ' ' + y + 'C' + x + ' ' + (y + Y) / 2 + ' ' + X + ' ' + (y + Y) / 2 + ' ' + X + ' ' + (Y - 14)); P[1].setAttribute('d', yoko ? 'M' + X + ' ' + Y + 'l18 -13v26z' : 'M' + X + ' ' + Y + 'l-13 -18h26z'); V.setAttribute('class', 'kzv k' + d.querySelector('.kzp').dataset.on);
      }
      // 次に さわる所を指す手。画面のどこを さわっても進む
      function te(e) { var t = q('.kzte'); if (!e) { if (t) t.remove(); return; } if (!t) { t = document.createElement('i'); t.className = 'kzte'; t.textContent = '👆'; } e.appendChild(t); }
      function mono1(i, k) { return F.el(i).querySelectorAll('.kzm')[k]; }
      function teM(m) { var t; te(m.parentNode); t = q('.kzte'); t.style.left = parseFloat(m.style.left) + parseFloat(m.style.width) * 0.35 + '%'; t.style.top = parseFloat(m.style.top) + parseFloat(m.style.width) * 0.55 + '%'; }

      // 入れ物を ならべる（文で「おさらが 3まい」が先の時）。点線の おさらを さわると、本物になる
      function oku() {
        var k = 0; F = fig(G, kz, { max: n, n: n, fill: 0 }); for (var i = 0; i < n; i++) F.el(i).classList.add('kzgh'); hikaru(2, F.el(0)); te(F.el(0)); say(I + 'を [2:' + n + ks + '] ならべよう。');
        hito = function () { F.el(k).classList.remove('kzgh'); F.el(k).classList.add('kzpop'); F.num(k, ++k); if (o.tap) o.tap(); if (k === n) dekita(); else { hikaru(2, F.el(k)); te(F.el(k)); } };
      }
      // 1つ目の入れ物に、点線の数だけ入れる。先に入れ物が ならんでいれば、残りにも同じ数が入る
      function noseru() {
        var k = 0, m = A ? n : 1; F = fig(G, kz, { max: m, n: m, fill: 0 }); if (A) for (var i = 0; i < n; i++) F.num(i, i + 1); F.fill(0, h); F.mark(0); for (i = 0; i < h; i++) mono1(0, i).classList.add('kzgh');
        hikaru(1, F.el(0)); teM(mono1(0, 0)); say(per(kz) + 'に、' + M + 'を [1:' + h + u + '] ' + (/^お?さら$/.test(I) ? 'のせよう。' : '入《い》れよう。'));
        hito = function () {
          var e = mono1(0, k++); e.classList.remove('kzgh'); e.classList.add('kzpop'); if (o.tap) o.tap(); if (k < h) return teM(mono1(0, k)); hito = null; te(null); if (!A || n === 1) return dekita();
          F.mark(-1); wo = ''; sasu(); say('どの ' + I + 'も、[1:' + h + u + ']ずつ。'); for (var i = 1; i < n; i++) (function (i) { ato(function () { F.fill(i, h); F.el(i).classList.add('kzpop'); if (o.tap) o.tap(); if (i === n - 1) dekita(); }, 500 * Math.min(i, 3) + Math.max(0, i - 3) * 250); })(i);
        };
      }
      // 同じ入れ物を ふやす（1つ分が先の文）
      function fuyasu() {
        var k = 1; F = fig(G, kz, { max: n, n: n }); F.num(0, 1); for (var i = 1; i < n; i++) F.el(i).classList.add('kzgh'); if (n === 1) return next(); hikaru(2, F.el(1)); te(F.el(1)); say('同《おな》じ ' + I + 'を [2:' + n + ks + ']に しよう。');
        hito = function () { F.el(k).classList.remove('kzgh'); F.el(k).classList.add('kzpop'); F.num(k, ++k); if (o.tap) o.tap(); if (k === n) dekita(); else { hikaru(2, F.el(k)); te(F.el(k)); } };
      }
      // 1つずつ 足していく（選ばせない）。入れ物を1つずつ光らせ、下に 4 → 4＋4 → 4＋4＋4 と のばす
      function tasu() {
        hikaru(3); F = fig(G, kz, {}); for (var i = 0; i < n; i++) F.num(i, i + 1); if (n === 1) return next(); var s = document.createElement('div'), w = Math.max(380, 800 - n * 60); s.className = 'kze'; D.appendChild(s); say(M + 'を [1:' + h + u + ']ずつ、' + I + ' [2:' + n + ks + ']分《ぶん》 たすよ。');
        for (i = 0; i < n; i++) (function (i) { ato(function () { F.mark(i); s.insertAdjacentHTML('beforeend', (i ? ' ＋ ' : '') + '<b class="kz1 kzpop">' + h + '</b>'); if (o.tap) o.tap(); if (i === n - 1) ato(next, 1000); }, 500 + w * i); })(i);
      }
      // 「1つ分」を聞かれた時：入れ物を1つ えらんで、その中だけを数える
      function erabu() { hikaru(3); F = fig(G, kz, { tap: function () { if (Date.now() < busy) return; if (o.tap) o.tap(); next(); } }); te(F.el(0)); say(I + 'を 1つ さわろう。'); }
      function kazoeru() {
        hikaru(3); var k = 0; F = fig(G, kz, { max: 1, n: 1 }); teM(mono1(0, 0)); say(naka(kz) + 'を、1つずつ さわって かぞえよう。');
        hito = function () { var m = mono1(0, k++), t = document.createElement('i'); m.classList.add('hit'); t.className = 'kzn n1'; t.textContent = k; t.style.left = parseFloat(m.style.left) + parseFloat(m.style.width) * 0.3 + '%'; t.style.top = parseFloat(m.style.top) + parseFloat(m.style.width) * 0.3 + '%'; F.el(0).appendChild(t); if (o.tap) o.tap(); if (k === h) dekita(); else teM(mono1(0, k)); };
      }
      function narabeta() {
        hikaru(3); var k = 0; F = fig(G, kz, {}); te(F.el(0)); say(I + 'を 1つずつ さわって かぞえよう。');
        hito = function () { F.num(k, ++k); if (o.tap) o.tap(); if (k === n) dekita(); else te(F.el(k)); };
      }
      function owari() {
        R.done = true; hikaru(3); var a = kz.kiku === 'zenbu'; F = fig(G, kz, kz.kiku === 'hitotsu' ? { max: 1, n: 1 } : {}); if (a) for (var i = 0; i < n; i++) F.num(i, i + 1);
        if (a && !kz.siki) { var s = document.createElement('div'); s.className = 'kze'; s.innerHTML = '<span class="nw">' + new Array(n + 1).join('x').split('').map(function () { return '<b class="kz1">' + h + '</b>'; }).join(' ＋ ') + '</span><span class="nw">＝ <b class="kz1">' + h + '</b> × <b class="kz2">' + n + '</b></span>'; D.appendChild(s); }
        btn('もんだいに 答《こた》える', end, 'go kzyo'); say(a && kz.siki ? 'しきは どれかな？' : a ? 'ぜんぶで いくつかな？' : kz.kiku === 'hitotsu' ? per(kz) + 'に、' + M + 'は いくつ？' : I + 'は いくつ？');
      }
    });
  }

  var put1 = false;
  function css() {
    if (put1 || !root.document) return; put1 = true; var s = document.createElement('style'); s.textContent =
      '.kz1{color:#c2410c}.kz2{color:#0b57b0}.kzh{display:grid;justify-content:center;gap:6px;margin:6px auto;max-width:100%}.kzc{position:relative;display:block;aspect-ratio:1;padding:0;margin:0;border:0;background:none;box-shadow:none;min-width:0;min-height:0;border-radius:14px}.kzb{position:absolute;left:0;bottom:0;pointer-events:none}.kzi{position:absolute;inset:0}.kzm{position:absolute;aspect-ratio:1;object-fit:contain;pointer-events:none}.kzr{z-index:1}'
      + '.kzf{position:absolute;inset:4px}.kzf .kzc{position:absolute;touch-action:manipulation}.kzf .kzon{outline:4px solid #1f7ae0;outline-offset:-1px;background:rgba(31,122,224,.10)}.kzn{position:absolute;right:0;top:0;z-index:2;min-width:1.5em;height:1.5em;border-radius:1em;background:#0b57b0;color:#fff;font:800 clamp(14px,2.2vw,20px)/1.5 inherit;font-style:normal;text-align:center;pointer-events:none}.kzn.n1{right:auto;background:#c2410c}'
      + '.kzo{background:rgba(20,16,40,.72)}.kzo .kzp{max-width:820px;height:min(92vh,820px);max-height:92vh;display:flex;flex-direction:column;gap:8px;overflow:hidden}.kzt{display:flex;align-items:center;gap:8px;font-size:clamp(17px,2.4vw,22px);color:var(--gob,#b85400)}.kzt .grow{flex:1}.kzt button{min-height:44px;font-size:17px;padding:4px 16px}.kzp:has(>.vb) .kzt{padding-right:56px}.kzq,.kzq rt{text-shadow:0 0 3px #fff8e8,0 0 3px #fff8e8,0 0 4px #fff8e8,0 0 5px #fff8e8}.kzq{font-size:clamp(18px,2.7vw,25px);line-height:1.7;text-align:center;font-weight:700}.kzq .kz1,.kzq .kz2{font-size:1.25em}'
      + '.kzs{display:flex;gap:6px}.kzs span{flex:1;position:relative;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:0 5px;border:3px solid #d9c9a6;border-radius:10px;padding:3px 4px;font-weight:800;font-size:clamp(15px,2.2vw,20px);line-height:1.35;color:#6b5d4c;background:#fff}.kzs i{font-style:normal}.kzs small{flex-basis:100%;text-align:center;font-size:.68em;line-height:1.25}.kzs .ask{border-style:dashed;border-color:#4a3a2a;color:#2b2340}.kzs .on{color:#fff;border-color:transparent}.kzs .s1.on{background:#c2410c}.kzs .s2.on{background:#0b57b0}.kzs .s3.on{background:#4a3a7a}'
      + '.kzg{flex:1 1 0;min-height:110px;position:relative;background:#e9f0d6;border-radius:12px}.kzk{position:absolute;left:10px;top:6px;z-index:3;font-size:clamp(34px,6vw,58px);font-weight:800;line-height:1;pointer-events:none}.kzk.c1{color:#c2410c}.kzk.c2{color:#0b57b0}.kzw{min-height:2.9em;display:grid;place-items:center;text-align:center;font-size:clamp(19px,2.8vw,26px);font-weight:700;line-height:1.45}.kzw.soft{color:#7a3a00}.kzd{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center}.kzd button{min-height:56px;font-size:clamp(18px,2.6vw,24px);padding:4px 22px}.kzd .kze{flex-basis:100%;display:flex;flex-wrap:wrap;justify-content:center;gap:0 10px;font-size:clamp(20px,3.4vw,30px);font-weight:800;line-height:1.3;min-height:1.3em}.kze .nw{white-space:nowrap}'
      + '.kzp{position:relative}.kzp>*{position:relative;z-index:1}.kzp>.kzg{z-index:0}.kzp>.kzv{position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;overflow:visible}.kzp>.kzq{z-index:2}.kzv path:first-child{fill:none;stroke-width:7;stroke-linecap:round;stroke-dasharray:1 13}.kzv.k1 path{stroke:#ff9d5c}.kzv.k2 path{stroke:#6db3ff}.kzv.k1 path+path{fill:#c2410c;stroke:none}.kzv.k2 path+path{fill:#0b57b0;stroke:none}'
      + '.kzq .kz1,.kzq .kz2{border-radius:10px;padding:0 6px;white-space:nowrap;transition:opacity .2s}.kzp[data-on="1"] .kzq .kz1{background:#c2410c;color:#fff;text-shadow:none}.kzp[data-on="2"] .kzq .kz2{background:#0b57b0;color:#fff;text-shadow:none}.kzp[data-on="1"] .kzq .kz2,.kzp[data-on="2"] .kzq .kz1{color:#6b5d4c;font-size:1em;font-weight:500;opacity:.85}.kzt b{display:flex;gap:9px;align-items:center}.kzp1{width:15px;height:15px;border-radius:50%;background:#e3d6b8}.kzp1.z{background:#ff8a1f}.kzp1.on{background:#fff;box-shadow:0 0 0 4px #ff8a1f}'
      + '.kzc.kzgh>*,.kzm.kzgh{opacity:.3;filter:grayscale(1)}.kzc.kzgh{outline:4px dashed #8a8f7a;outline-offset:-5px}.kzc.kzgh[data-t=sara]{outline:0}.kzc.kzgh[data-t=sara]::after{content:"";position:absolute;left:1%;right:1%;bottom:0;height:63%;box-sizing:border-box;border:4px dashed #6f745f;border-radius:50%}.kzc[data-t=sara]>.kzn:not(.n1){top:27%}.kzc.kzgh>.kzte{opacity:1;filter:none}.kzm.kzgh{outline:3px dashed #55594a;outline-offset:-2px;border-radius:50%;opacity:.38}.kzpop{animation:kzpop .28s ease-out}@keyframes kzpop{from{transform:scale(.6)}70%{transform:scale(1.12)}to{transform:none}}.kzte{position:absolute;left:44%;top:56%;z-index:4;font-style:normal;font-size:clamp(38px,6vw,60px);line-height:1;pointer-events:none;animation:kzte .6s ease-in-out infinite alternate;filter:drop-shadow(0 2px 2px rgba(0,0,0,.35))}@keyframes kzte{from{transform:translateY(10px)}to{transform:none}}'
      + '.kzna{display:inline-flex;align-items:center;gap:3px;margin-left:10px;padding:0 10px 0 5px;border-radius:9px;background:#e9f0d6;color:#2b2340;font-size:.82em;line-height:1.5;white-space:nowrap;vertical-align:middle}.kzna img{width:1.5em;height:1.5em}'
      + '.kzyo{box-shadow:0 0 0 5px #ffd84d}.kzm.hit{filter:brightness(.82)}'
      + '@media(max-width:560px){.kzl{grid-template-columns:repeat(5,minmax(0,58px))}.kzo{padding:6px}.kzo .kzp{padding:10px 8px}}'
      + '@media(max-width:560px) and (max-height:720px) and (orientation:portrait){.kzo .kzp{height:97vh;max-height:97vh;gap:5px;padding:6px 8px}.kzq{font-size:17px;line-height:1.55}.kzg{min-height:80px}.kzw{font-size:18px;line-height:1.4;min-height:0}.kzd{gap:5px}.kzd button{min-height:46px}.kzl{grid-template-columns:repeat(5,minmax(0,46px))}}'
      + '@media(max-height:480px) and (orientation:landscape){.kzo{padding:4px}.kzo .kzp{max-width:none;height:96vh;max-height:96vh;padding:6px 10px;display:grid;grid-template-columns:46% minmax(0,1fr);grid-template-rows:auto auto auto minmax(0,1fr) auto;gap:4px 10px}.kzt{grid-column:2;grid-row:1;font-size:15px;min-height:46px}.kzt button{min-height:36px}.kzq{grid-column:2;grid-row:2;font-size:18px;line-height:1.5}.kzs{grid-column:2;grid-row:3}.kzs span{font-size:13px;border-width:2px;padding:1px 2px}.kzg{grid-column:1;grid-row:1/6;min-height:0}.kzw{grid-column:2;grid-row:4;font-size:17px;min-height:0}.kzd{grid-column:2;grid-row:5;gap:4px}.kzd button{min-height:44px;font-size:17px;padding:2px 14px}.kzl{grid-template-columns:repeat(10,minmax(0,38px))}.kzd .kzy{min-height:34px}.kze{font-size:18px}.kzd }';
    document.head.appendChild(s);
  }
  var K = { e: true,   // e＝文から読んだ物の絵（いちご など）を使うか。はっきり1つに決まる文（pick）だけ。ほかはブロック
    of: of, html: html, fig: fig, miss: miss, open: open, color: color, css: css, katachi: e1, e1: mono, src: src, na: mn, tan: tan, kzo: kzo, miseruka: function (x, kz) { return miseruka(plain(x.q || ''), kz); }, bun: bun, dan: dan, susumu: susumu };
  if (typeof module !== 'undefined' && module.exports) module.exports = K; else root.Kakezu = K;
})(typeof window !== 'undefined' ? window : this);
