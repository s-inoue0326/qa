// 2・3けた×2けたと、2・3けた×1けたの筆算を、矢印で1手ずつ助ける箱（本人 2026-12-30「矢印などで助けるボタンを」「小3は計算の順番さえ分かれば できる。ヒントが分かりにくい」）
// Yajirushi.open({ a, b, lost: まちがえた直後の一言 }) → { done: 最後まで解いた, m: まちがえた回数 }
//   主役は筆算の上の矢印。1つの画面に、矢印1本・式1つ・光るます。言葉は1行だけ。答えの数は、入れるまで見せない（3回まちがえた時だけ教える）
//   段は学校の形（下の数字1つで1段）。43×26 なら 6→3、6→4（くり上がりの1をたす）、2→3、2→4、最後に たてに たす
//   お子さんのまちがいで多いのは、ななめ（6→4、2→3）を抜く形。だから「6は、4にも かけるよ」と言う。四角の図は「こんがらがる」との事で使わない
// 手順 steps(a, b) は画面に触らない（点検 test/yajirushi.js）。声・音・ふりがなは start で ui.js からもらう
// now＝いまの問題で助けを使ってよい時の関数（使った事を記録する）。null の間（ボス・テスト）は、メモのボタンも出さない
(function (root) {
  'use strict';
  function dg(n) { return String(n).split('').reverse().map(Number); }   // 右の位から
  function can(a, b) { return a > 9 && a < 1000 && b > 1 && b < 100; }   // 40×29・43×20 の形も（本人の写真 2026-12-30）。0に かける所も1手ずつ書く。2・3けた×1けた（344×6）は、段が1つで、その段が答え。たし算の手は無い
  // t＝k：かける、u：くり上がりをたす、s：たてにたす。r＝段（下の数字の番号）、c＝書く位（右から）、w＝書く数字（右から。[] なら まだ書かない）、up＝となりへ くり上げる数
  function steps(a, b, wa) {
    if (wa && b > 9) return wake(a, b);
    var A = dg(a), B = dg(b), L = [], R = [], up, c;
    B.forEach(function (q, j) { up = 0; A.forEach(function (p, i) {
      var end = i === A.length - 1, v = q * p, o = { t: 'k', r: j, i: i, q: q, p: p, c: i + j, v: v, end: end, w: [], up: 0 }; L.push(o);
      if (up) { o = { t: 'u', r: j, i: i, q: q, p: p, c: i + j, z: v, u: up, v: v + up, end: end, w: [], up: 0 }; L.push(o); }
      o.w = end ? dg(o.v) : [o.v % 10]; up = o.up = end ? 0 : Math.floor(o.v / 10);
    }); R.push([].concat(new Array(j + 1).join('0').split('').map(Number), dg(q * a))); });
    if (B.length < 2) return L;
    return tasu(L, R);
  }
  // 段を たてに たす手。R＝段ごとの数（右の位から。undefined は 書いていない所）
  function tasu(L, R) {
    var n = Math.max.apply(null, R.map(function (r) { return r.length; })), up = 0, c;
    for (c = 0; c < n; c++) { var l = R.map(function (r) { return r[c]; }).filter(function (d) { return d !== undefined; }); if (up) l.push(up); if (l.length < 2) l.push(0); var t = l.reduce(function (m, d) { return m + d; }, 0), e = c === n - 1; L.push({ t: 's', n: R.length, c: c, l: l, u: up, v: t, end: e, w: e ? dg(t) : [t % 10], up: e ? 0 : Math.floor(t / 10) }); up = Math.floor(t / 10); }
    return L;
  }
  // 分ける形：かけ算1つに1行（6×6＝36 → 360、6×7＝42 → 42000）。くり上がりを覚えておかなくてよい。0・1をかける段は くり上がらないので1行にまとめる。L.sp＝行の一覧
  function wake(a, b) {
    var A = dg(a), L = [], S = [], R = [], row = function (j, lo, n, k) { var o = []; dg(n).forEach(function (d, i) { o[lo + i] = d; }); R.push(o); S.push({ j: j, lo: lo, k: k }); };
    dg(b).forEach(function (q, j) {
      if (q < 2) row(j, j, q * a, q + ' × ' + a); A.forEach(function (p, i) { if (q > 1) row(j, i + j, q * p, q + ' × ' + p); L.push({ t: 'k', r: j, d: S.length - 1, sita: L.length && L[L.length - 1].d !== S.length - 1, i: i, q: q, p: p, c: i + j, v: q * p, end: true, w: dg(q * p), up: 0 }); });
    }); L.sp = S; return tasu(L, R);
  }
  // 式・そえる1行・入れた後の1行・まちがえた時の助け
  function bun(s) {
    return { q: s.t === 'k' ? s.q + ' × ' + s.p : s.t === 'u' ? s.z + ' ＋ ' + s.u : s.l.join(' ＋ '),
      sub: s.t === 'u' ? 'さっき くり上《あ》がった ' + s.u + 'を たそう。' : s.t === 's' ? s.c ? 'つぎの れつを、たてに たそう。' : (s.n > 2 ? 'ぜんぶの' : '2つの') + ' だんを、たてに たそう。' : s.i ? s.q + 'は、' + s.p + 'にも かけるよ。' + (s.sita ? '下《した》の 行《ぎょう》に 書《か》くよ。' : '') : s.r ? 'つぎは ' + s.q + '。1つ 左《ひだり》から 書《か》くよ。' : 'やじるしの 2つを かけよう。',
      did: !s.w.length ? '' : s.up ? s.w[0] + 'を 書《か》いて、' + s.up + 'は つぎの 位《くらい》へ くり上《あ》げるよ。' : s.v + 'を 書《か》いたよ。' };
  }
  function tasuke(s, m) {
    if (m > 2) return { t: '答《こた》えは ' + s.v + '。' + s.v + 'を 入《い》れてね。' }; var o = [], i, t;
    if (s.t === 'k') { if (!s.p || !s.q) return { t: '0に なにを かけても、0だよ。' }; if (s.p < 2 || s.q < 2) return { t: '1に かけると、もう1つの 数《かず》と 同《おな》じ。' }; for (i = 1; i < s.p; i++) o.push(s.q * i); return { t: s.q + 'を ' + s.p + '回《かい》 たすと？', l: o.join(' → ') + ' → ？' }; }
    if (s.t === 'u') { for (i = 0; i < s.u; i++) o.push(s.z + i); return { t: s.z + 'から ' + s.u + 'つ すすむと？', l: o.join(' → ') + ' → ？' }; }
    if (s.l.length < 3) return { t: 'ひかっている れつだけを たそう。' }; if (s.l.length > 3) { t = 0; return { t: '1つずつ たそう。', l: s.l.slice(0, -1).map(function (d) { return t += d; }).join(' → ') + ' → ？' }; } t = s.l[0] + s.l[1]; return { t: '1つずつ たそう。', l: s.l[0] + ' ＋ ' + s.l[1] + ' ＝ ' + t + '　' + t + ' ＋ ' + s.l[2] + ' は？' };
  }
  // 問題から：数だけの かけ算（「43 × 26 は？」「344 × 6 は？」）だけ。文章題では出さない（何算かを教えてしまうため）
  // 「計算 344×6 は？」「344×6を ひっ算で 計算しよう。」や、全角・「2,064」の書き方も同じに読む。飾りの言葉を取って、式だけが残る物だけ（「344×6に なる 文は どれ？」は残るので出さない）
  var KAZARI = /筆算|ひっ算|ひっさん|計算|けいさん|しましょう|しなさい|しよう|すると|する|して|答えは?|こたえは?|いくつですか|いくつ|ですか|つぎの|次の|[をでのは=?□、。:\s]/g;
  // 問題番号の ①・(1) は、NFKC で「1」になって後の数とつながる（①85×13 → 185×13）ので、先に消す
  function nk(t) { return String(t == null ? '' : t).replace(/《[^》]*》/g, '').replace(/[①-⒛㉑-㉟㊱-㊿❶-❿➀-➓]|^\s*[(（]?\s*[0-9０-９]{1,2}\s*[)）]|^\s*[0-9０-９]{1,2}[.．]\s+(?=[0-9０-９])/g, ' ').normalize('NFKC').replace(/(\d),(?=\d{3}(?!\d))/g, '$1'); }
  // 「85 × 13 は？」「85×13を 計算しよう。」のような、かけ算の式1つだけの文なら その2つの数。「12×□＝36」は読まない
  function shiki1(q) { var t = nk(q), m = (t.match(/\d+/g) || []).length === 2 && /\d\s*×\s*\d+(?!\d|\s*□)/.test(t) && !/□\s*[×\d]/.test(t) && /^(\d+)×(\d+)$/.exec(t.replace(KAZARI, '')); return m && can(+m[1], +m[2]) ? m : null; }
  function of(x) { var m = shiki1(x && x.q), v = m && /^\s*(\d+)\s*$/.exec(nk(x.a)); return v && +v[1] === m[1] * m[2] ? { a: +m[1], b: +m[2], k: String(x.k || '') } : null; }
  var X = { of: of, steps: steps, can: can, bun: bun, tasuke: tasuke };
  if (typeof module !== 'undefined') { module.exports = X; return; }

  var E = null, KEEP = {}, AKA = '#d11a2a', IRO = ['#1c6fd1', '#1e8a3c'], USU = ['#dbeafe', '#dcf5dd'], C = 60, GAP = 62, LX = 84, css = 0;
  var CSS = '.yjr .panel{max-width:1000px;width:100%;max-height:100%;height:min(100%,900px);display:flex;flex-direction:column;gap:8px;overflow:hidden;padding:10px 14px}.yjr-h{display:flex;align-items:center;gap:8px;font-size:18px}.yjr-h .grow{flex:1}.yjr .panel>.yjr-h{padding-left:64px;min-height:46px}.yjr-h button{white-space:nowrap;flex:none}.yjr-h .yjr-v{padding:2px 10px;font-size:22px}.yjr-h>b{white-space:nowrap}.yjr-h i{width:16px;height:16px;border-radius:50%;border:2px solid #b9a77f;box-sizing:border-box;flex:none}.yjr-h i.ok{background:#ffd84d;border-color:#b98500}.yjr-h i.on{background:var(--go);border-color:#7a3600;transform:scale(1.3)}.yjr-h i.s1{margin-left:12px}.yjr-h button{min-height:44px;font-size:17px;padding:4px 12px}'
    + '@media(max-width:900px){.yjr-h.mny.mny{gap:3px}.yjr-h.mny.mny i{width:10px;height:10px;border-width:1px}.yjr-h.mny.mny i.s1{margin-left:6px}}@media(max-width:480px){.yjr-h.mny.mny{gap:1px}.yjr-h.mny.mny i{width:7px;height:7px}.yjr-h.mny.mny i.s1{margin-left:3px}}.yjr-w{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:14px;align-items:center}.yjr-g{height:100%;min-height:0;display:grid;place-items:center;background:#fff;border:3px solid #d8c79c;border-radius:12px;padding:6px;box-sizing:border-box}.yjr-g svg{width:100%;height:100%;display:block}.yjr-r{display:flex;flex-direction:column;gap:10px;min-height:0;justify-content:center}'
    + '.yjr-lost{font-size:17px;font-weight:800;color:var(--gob);text-align:center}.yjr-q{display:flex;align-items:center;justify-content:center;gap:10px;font-weight:900;font-size:clamp(30px,5vw,46px);line-height:1.15;white-space:nowrap}.yjr-q.long{font-size:clamp(24px,4vw,36px)}.yjr-q b{color:var(--k)}.yjr-a{min-width:1.7em;height:1.3em;border:4px solid var(--k);border-radius:10px;background:#fffbe0;display:inline-grid;place-items:center;padding:0 .15em;box-sizing:border-box}.yjr-c.yjr-c{color:#d11a2a}.yjr-m{display:grid;grid-template-columns:auto auto auto auto auto;justify-content:center;justify-items:center;align-items:center;column-gap:5px;font-weight:900;font-size:clamp(28px,4vw,42px);line-height:1.15;white-space:nowrap}.yjr-m>b{color:var(--k)}.yjr-m u{text-decoration:none;color:var(--k)}.yjr-m u+.yjr-a{margin-left:2px}.yjr-e{font-size:clamp(16px,1.9vw,22px);line-height:1.3;padding:3px 7px;border-radius:10px;background:#fff;border:3px solid var(--k);color:#5b536b}.yjr-e b{color:var(--k);font-size:1.25em}.yjr-eu{border-color:#d11a2a}.yjr-m s{width:5px;height:20px;background:var(--k);text-decoration:none}.yjr-m s.yjr-su{background:#d11a2a}.yjr-q small{font-size:.6em}.yjr-s{font-size:clamp(18px,2.4vw,22px);line-height:1.6;text-align:center;font-weight:700;text-wrap:balance}.yjr-t{background:#fff0c2;border:3px solid #e0a100;border-radius:12px;padding:4px 10px;text-align:center;font-size:clamp(17px,2.3vw,21px);font-weight:800;line-height:1.5}.yjr-t p{margin:0;letter-spacing:.02em}'
    + '.cmd.hold .hd.hd:has(~.qs .yjk) .grow{white-space:normal}.yjk{display:flex;align-items:center;justify-content:center;gap:18px;background:#fffdf4;color:#2b2340;border-radius:14px;padding:8px 16px!important;cursor:pointer}.yjk-g svg{display:block;height:min(42vh,330px);width:auto;max-width:44vw}.yjk-l{min-width:8.6em;font-size:clamp(17px,2.3vw,23px);font-weight:800;line-height:1.35;text-align:left}.yjk-l p{margin:6px 0}.yjk-l p b{color:var(--k)}.yjk-l small{display:block;font-size:.72em}.yjk-l .mada{visibility:hidden}.yjk-n{height:1.7em;white-space:nowrap}.yjk-n span{background:#fff0c2;border-radius:8px;padding:2px 8px}.yjk-n b{color:var(--k)}'
    + '.yjk{box-sizing:border-box;max-width:100%}.yjk-l{flex:none}.yjk-g{flex:0 1 auto;min-width:0}@media(max-width:480px){.yjk .yjk-g svg{max-width:100%}.yjk .yjk-n b{font-size:18px}.yjk .yjk-n span{padding:2px 4px}}'   // 式が長い時は、式を切らずに 絵の方を少し小さくする（箱がせまいレースの前の問題で 右が切れた）
    + '.yjk[data-wa] .yjk-g svg{height:min(46vh,380px)}@media(orientation:portrait){.yjk[data-wa] .yjk-g svg{height:min(36vh,380px)}}@media(max-height:480px){.yjk[data-wa] .yjk-g svg{height:min(52vh,210px)}}'   // 行を分ける形は、行の左に式があるので、右の一覧は出さず 絵を大きく
    + '.arena:has(+.cmd .yjk) .ygi{visibility:hidden}@media(max-height:480px) and (orientation:landscape){.arena:has(+.cmd .yjk) .plate{visibility:hidden}}'   // 考え方を見ている間は箱が高く、太陽神の札が HP の札の後ろに半分かくれるので休ませる。横向きのスマホでは、HP の札も「ホーム」の下に入るので休ませる
    + '.qs:has(>.yjk)>div:not(.yjk){display:none}.cmd:has(.yjk) .row.rt.rt{position:static;margin:6px auto 0}.cmd:has(.yjk) .qs{flex:none}@media(orientation:portrait){.yjk-g svg{height:min(26vh,300px)}}@media(orientation:portrait) and (max-width:480px){.cmd:has(.yjk) .q0{display:none}.yjk.yjk{padding:6px 10px!important;gap:10px}.yjk-g svg{height:min(35vh,270px);max-width:50vw}.yjk-l{font-size:16px}.yjk-l p{margin:2px 0}}@media(max-height:480px){.cmd:has(.yjk) .q0{display:none}.yjk.yjk{padding:2px 14px!important}.yjk-g svg{height:min(51vh,210px)}.yjk-l{font-size:17px}.yjk-l p{margin:2px 0}.cmd:has(.yjk) .row.rt.rt{position:absolute;margin:0}.cmd.cmd:has(.yjk):has(.osb):not(:has(.zbk)) .row.rt.rt{right:128px}}'   // 答えは黄色いますに書くので、「答えは」の行は出さない
    + '.yjr-k{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}.yjr-k button{min-height:54px;padding:0;font-size:28px;font-weight:900}.yjr-k .w{grid-column:span 2;font-size:20px}.yjr-k .g{grid-column:span 3;font-size:22px}.yjr-b{display:flex;gap:10px;justify-content:center}.yjr-b button{min-height:58px;font-size:20px;padding:6px 18px}.yjr-b .go{flex:1;max-width:300px}'
    + '.yjr text{font-weight:900;text-anchor:middle;dominant-baseline:central;font-family:inherit}.yjr-hi{animation:yjrhi .7s ease-in-out infinite alternate}@keyframes yjrhi{from{fill:#fff6cc}to{fill:#ffd84d}}.yjr-ya{animation:yjrya .7s ease-in-out infinite alternate}@keyframes yjrya{to{transform:translateX(7px)}}.yjr-dr{stroke-dasharray:1;stroke-dashoffset:1;animation:yjrdr .5s .15s ease-out forwards}@keyframes yjrdr{to{stroke-dashoffset:0}}.yjr-in{animation:yjrin .45s ease-out}@keyframes yjrin{from{opacity:0;transform:translateY(-22px)}}.yjr.still *{animation-duration:.01s!important;animation-iteration-count:1!important}.yjr rt{font-size:.5em}'
    + '@media(orientation:portrait){.yjr-w{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;gap:8px}.yjr-r{gap:8px}}@media(max-height:480px){.yjr{padding:4px!important}.yjr .panel{padding:5px 10px;gap:4px}.yjr-h{font-size:15px}.yjr-h button{min-height:36px;font-size:15px}.yjr-r{gap:5px}.yjr-q{font-size:28px}.yjr-s{font-size:16px;line-height:1.4}.yjr-t{font-size:15px;line-height:1.35;padding:2px 8px}.yjr-k{grid-template-columns:repeat(6,1fr);gap:5px}.yjr-k button{min-height:42px;font-size:22px}.yjr-k .w,.yjr-k .g{grid-column:auto;font-size:15px;order:1}.yjr-b button{min-height:46px;font-size:17px}}@media(max-width:480px){.yjr{padding:4px!important}.yjr-b{flex-direction:column}.yjr-b .go{order:-1;flex:none;max-width:none}.yjr .panel>.yjr-h{padding-left:58px}.yjr-h>b{display:none}.yjr .panel{padding:8px}.yjr-h{font-size:15px;gap:3px}.yjr-h i{width:11px;height:11px}.yjr-h i.s1{margin-left:6px}.yjr-h button{font-size:15px;padding:4px 8px}.yjr-k{gap:5px}.yjr-k button{min-height:48px;font-size:25px}}@media(max-width:400px){.yjk.yjk{gap:6px}.yjk-g svg{max-width:47vw}.yjk-l{font-size:14px;min-width:0}}@media(max-width:480px),(max-height:480px){.yjr-m{font-size:27px;column-gap:3px}.yjr-e{font-size:14px;padding:1px 5px;border-width:2px}.yjr-m s{height:9px;width:4px}}@media(max-width:480px){.yjr-r:has(.yjr-t):has(.yjr-m) .yjr-s{display:none}}@media(max-height:340px){.yjk-g svg{height:41vh}.yjk-l p{margin:0;line-height:1.25}}@media(max-width:400px),(max-width:600px) and (max-height:340px){.yjr-h{gap:2px}.yjr-h i{width:8px;height:8px;border-width:1px}.yjr-h i.s1{margin-left:4px}.yjr-h button{padding:4px 6px}}';

  // 筆算の絵。n＝いまの手、did＝入れた後
  function hissan(a, b, L, n, did, fu) {   // fu＝「考え方」の小さい絵（札は出さず、数だけ）
    var A = dg(a), B = dg(b), one = B.length < 2, s = L[n], tasu = !one && !s || !!s && s.t === 's', hot = !!s && !tasu, col = hot ? IRO[s.r] : '#d9480f', cols = one ? 4 : A.length + 2, up = one ? 0 : 30, w = LX + C * cols + 8, ya = one ? 44 : 4, yb = ya + C + GAP, l1 = yb + C + 7, y0 = l1 + 6, sp = L.sp, M = sp || B.map(function (_, j) { return { j: j, lo: j }; }), G1 = sp ? 6 : up, H1 = C + G1, l2 = y0 + H1 * M.length + 5, yans = l2 + 6 + up, h = one ? y0 + H1 + 8 : yans + C + 6, o = '';
    var at = function (c) { return LX + C * (cols - 1 - c) + C / 2; }, tx = function (t, x, y, z, f, c) { return '<text x="' + x + '" y="' + y + '" font-size="' + z + '" fill="' + f + '"' + (c ? ' class="' + c + '"' : '') + '>' + t + '</text>'; }, box = function (c, y, f, k, cl, wd) { return '<rect x="' + (at(c) - C / 2 + 3) + '" y="' + (y + 3) + '" width="' + (C - 6) + '" height="' + (C - 6) + '" rx="8" fill="' + f + '" stroke="' + k + '" stroke-width="' + (wd || 2) + '"' + (cl ? ' class="' + cl + '"' : '') + '/>'; };
    // くり上がりの小さい数（本人 2026-12-31「赤い3が何の事か分からない」）。wk：'new'＝いま くり上げた・'on'＝いま たす（どちらも「くり上がり」と書いた札）、'old'＝たし終わった（灰色に線）、''＝まだ待っている
    var aka = function (u, c, y, wk) {
      var x = at(c), t = y - 12; if (wk === 'old') return tx(u, x, t, 19, '#b3adbf') + '<path d="M' + (x - 9) + ' ' + (t + 7) + 'L' + (x + 9) + ' ' + (t - 8) + '" stroke="#b3adbf" stroke-width="2.5" stroke-linecap="round"/>';
      if (!wk || fu) return tx(u, x, t, 25, AKA, 'yjr-up');
      return '<rect x="' + (x - 105) + '" y="' + (t - 14) + '" width="121" height="28" rx="8" fill="' + (wk === 'on' ? '#ffd84d' : '#fff') + '" stroke="' + AKA + '" stroke-width="2.5"/>' + tx('くり上がり', x - 58, t + 1, 17, AKA) + tx(u, x, t, 25, AKA, wk === 'new' ? 'yjr-up nw' : 'yjr-up');
    };
    var ry = function (r) { return y0 + H1 * r + G1; }, done = function (q) { var k = L.indexOf(q); return n > k || n === k && did; }, hiku = function (q) { return s === q && !did && !!q.w.length; };
    if (s && tasu && !did) o += '<rect x="' + (at(s.c) - C / 2 - 1) + '" y="' + (y0 + 4) + '" width="' + (C + 2) + '" height="' + (yans - y0 - 4) + '" rx="10" fill="#fff3c4" stroke="#e0a100" stroke-width="3"/>';
    [[A, ya, 'i'], [B, yb, 'r']].forEach(function (r) { r[0].forEach(function (d, c) { var on = hot && s.t === 'k' && s[r[2]] === c; if (on) o += '<circle cx="' + at(c) + '" cy="' + (r[1] + C / 2) + '" r="28" fill="' + USU[s.r] + '" stroke="' + col + '" stroke-width="5"/>'; o += tx(d, at(c), r[1] + C / 2 + 2, 44, on ? col : '#2b2340'); }); });
    o += tx('×', at(A.length), yb + C / 2, 36, '#2b2340') + '<path d="M' + LX + ' ' + l1 + 'H' + (w - 6) + '" stroke="#2b2340" stroke-width="4" stroke-linecap="round"/>';
    if (hot && s.t === 'k') {                      // 下の数字から 上の数字への矢印（1本だけ）。くり上がりを たす時は、かけ算の矢印を出さない（「6×0」のまま「0＋3」を聞くと、何をしているか分からなくなる）
      var x1 = at(s.r), x2 = at(s.i), dx = x2 - x1, q1 = yb + C / 2, q2 = ya + C / 2, ln = Math.sqrt(dx * dx + (q2 - q1) * (q2 - q1)), ux = dx / ln, uy = (q2 - q1) / ln, sx = x1 + ux * 32, sy = q1 + uy * 32, ex = x2 - ux * 33, ey = q2 - uy * 33;
      o += '<path class="yjr-dr" pathLength="1" d="M' + sx + ' ' + sy + 'L' + (ex - ux * 16) + ' ' + (ey - uy * 16) + '" stroke="' + col + '" stroke-width="11" fill="none"/><path d="M' + ex + ' ' + ey + 'L' + (ex - ux * 26 - uy * 18) + ' ' + (ey - uy * 26 + ux * 18) + 'L' + (ex - ux * 26 + uy * 18) + ' ' + (ey - uy * 26 - ux * 18) + 'Z" fill="' + col + '"/>';
    }
    M.forEach(function (m, w0) {
      var r = m.j, y = ry(w0), Q = L.filter(function (q) { return q.t !== 's' && (sp ? q.d === w0 : q.r === r); }), ima = hot && (sp ? s.d === w0 : s.r === r), sunda = tasu || hot && (sp ? s.d >= w0 : s.r >= r), D = {}, T = {}, U = {}, c;
      Q.forEach(function (q) { if (done(q)) q.w.forEach(function (d, k) { D[q.c + k] = [d, s === q]; }); if (done(q) && q.up) U[q.c + 1] = [q.up, s === q]; if (hiku(q)) q.w.forEach(function (d, k) { T[q.c + k] = 1; }); });
      for (c = 0; c < cols; c++) { var used = c >= m.lo && c < (sp ? m.lo + (m.k.length > 5 ? A.length : 2) : r + A.length + 1); o += T[c] ? box(c, y, '#fff6cc', col, 'yjr-hi', 5) : one ? box(c, y, '#fff8dc', '#d98a00', '', 3) : D[c] ? box(c, y, USU[r], IRO[r]) : box(c, y, '#fbf8ef', used ? '#d6caa8' : '#ece4cd'); if (D[c]) o += tx(D[c][0], at(c), y + C / 2 + 2, 42, IRO[r], D[c][1] ? s.up ? c === s.c ? 'yjr-tg' : '' : 'yjr-in' : ''); if (c < m.lo && sunda) o += tx(0, at(c), y + C / 2 + 2, 34, '#aaa2b6'); }
      if (sp && sunda && !(ima && !did)) o += tx(m.k.length > 5 ? m.k.replace(/ /g, '') : m.k, m.k.length > 5 ? 44 : 48, y + C / 2 + 1, 23, IRO[r]);   // 行の左に、どの かけ算の行か
      if (!sp && (one || ima)) Object.keys(U).forEach(function (c) { var k = +c - r, u = L.filter(function (q) { return q.t === 'u' && q.r === r && q.i === k; })[0]; o += aka(U[c][0], +c, one ? ya - 2 : y, u && done(u) ? 'old' : u === s ? 'on' : U[c][1] && did ? 'new' : ''); });   // くり上がりは、その段を書いている間だけ見せる（ほかの段・たし算の赤と まざらないように）。×1けたは、計算メモの筆算と同じく、上の数の上に書いて残す
      if (ima && hiku(s)) o += koko(y + C / 2, col);
    });
    if (one) return svg(o + (s && !did && s.w.length ? '' : kotae(ry(0))));
    o += '<path d="M' + LX + ' ' + l2 + 'H' + (w - 6) + '" stroke="#2b2340" stroke-width="5" stroke-linecap="round"/>';
    var W = {}, V = {}, G = {}; L.forEach(function (q) { if (q.t !== 's') return; if (done(q)) { q.w.forEach(function (d, k) { W[q.c + k] = [d, s === q]; }); if (q.up) V[q.c + 1] = [q.up, s === q]; } if (hiku(q)) q.w.forEach(function (d, k) { G[q.c + k] = 1; }); });
    for (var i = 0; i < cols; i++) { o += G[i] ? box(i, yans, '#fff6cc', '#d9480f', 'yjr-hi', 5) : box(i, yans, '#fff8dc', '#d98a00', '', 3); if (W[i]) o += tx(W[i][0], at(i), yans + C / 2 + 2, 44, '#2b2340', W[i][1] ? s.up ? i === s.c ? 'yjr-tg' : '' : 'yjr-in' : ''); if (V[i]) o += aka(V[i][0], i, yans, s && tasu ? s.c === i ? did ? 'old' : 'on' : s.c > i ? 'old' : V[i][1] && did ? 'new' : '' : 'old'); }
    o += s && tasu && !did ? koko(yans + C / 2, '#d9480f') : kotae(yans);
    return svg(o);
    function kotae(y) { return tx('答え', LX / 2 - 4, y + C / 2, 24, '#8a5200'); }
    function svg(o) { return '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="筆算">' + o + '</svg>'; }
    function koko(y, c) { return '<g class="yjr-ya"><rect x="0" y="' + (y - 17) + '" width="58" height="34" rx="9" fill="' + c + '"/><path d="M56 ' + (y - 15) + 'L78 ' + y + 'L56 ' + (y + 15) + 'Z" fill="' + c + '"/><text x="30" y="' + (y + 1) + '" font-size="21" fill="#fff">ここ</text></g>'; }
  }
  // 「考え方」の画面：書きこまれた筆算を、上から1手ずつ見せる（本人 2026-12-30「これ系は何ですか？よくわかんない」。前は「462と660をたす」だけで、どこから来たか無かった）
  // 返すのは HTML（使えない問題では ''）。置いた後、自分で動き出す。さわると つぎの手。動きを止める設定では、書き終わった形
  var KK = 0;
  // どちらの形で見せるか。はじめは かけ算1つに1行。助けなしの1回目で3回合ったら、学校と同じ2段へ（本人 2026-12-31「行を分ける→慣れたら2段」）。計算メモを自分で「学校の形」に替えた子（s.mdan）も2段
  var NARE = 3;
  function kata() { var s = E && E.s && E.s(); return s && (s.mdan === 2 || s.yj && s.yj.n >= NARE) ? 2 : 1; }
  // 1問の、はじめての答えの結果（ui.js の note1）。助けの箱を開いた問題は数えない。2段になった後に2回続けて外れたら、また行を分ける形から
  // z.q＝助けを開いた・まちがえた問題の印。もどって続きから解いても残るように控えに書き、その問題が解けた時に消す（Astra3 r1）
  function kagi(y) { return (y.k || '') + '|' + y.a + '×' + y.b; }   // 別のプリントの同じ式と まぜない
  function sirusi(y) { var s = E && E.s && E.s(), z, k = kagi(y), o; if (!s || y.b < 10) return null; z = s.yj = s.yj || { n: 0, x: 0 }; z.q = z.q || {}; o = z.q[k]; z.q[k] = 1; k = Object.keys(z.q); if (k.length > 20) delete z.q[k[0]]; return o; }
  function jibun(x, good, again) {
    var w = root.Yajirushi.now, y = w && w.k === x.q && of(x), s = E && E.s && E.s(), z, k; if (!y || y.b < 10 || !s) return; k = kagi(y);
    if (!good) { if (again || sirusi(y)) return; z = s.yj; if (z.n >= NARE && ++z.x > 1) { z.n = 1; z.x = 0; } return; }
    z = s.yj = s.yj || { n: 0, x: 0 }; if (z.q && z.q[k]) { delete z.q[k]; return; }
    if (again) return; z.x = 0; if (z.n < NARE) z.n++;
  }
  function sty() { if (!css) { css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css); } }
  function kaki(x) {
    var y = of(x), B, h; if (!y || !E) return ''; sty(); B = dg(y.b); var wa = B.length > 1 && root.Yajirushi.kata() < 2, sp = wa && steps(y.a, y.b, 1).sp; h = '<div class="yjr yjk' + (E.still() ? ' still' : '') + '" data-a="' + y.a + '" data-b="' + y.b + '" data-kk="' + ++KK + (wa ? '" data-wa="1' : '') + '"><div class="yjk-g"></div><div class="yjk-l"><div class="yjk-n"></div>'
      + (B.length < 2 ? steps(y.a, y.b).filter(function (q) { return q.w.length; }).map(function (q) { return '<p data-i="' + q.i + '" style="--k:' + IRO[0] + '">' + q.q + ' × ' + q.p + (q.t === 'u' ? ' ＋ ' + q.u : '') + ' ＝ <b>' + q.v + '</b></p>'; }).join('') + '</div></div>'
      : sp ? '<p data-d="1" style="--k:#d9480f">' + E.KY('たすと') + ' <b>' + y.a * y.b + '</b></p></div></div>'
      : B.map(function (q, j) { return '<p style="--k:' + IRO[j] + '"><b>' + q + '</b> × ' + y.a + ' ＝ <b>' + q * y.a + '</b>' + (j ? '<small>' + E.KY('1つ 左《ひだり》へ') + '</small>' : '') + '</p>'; }).join('') + '<p style="--k:#d9480f">' + E.KY('たすと') + ' <b>' + y.a * y.b + '</b></p></div></div>');
    setTimeout(function () { [].forEach.call(document.querySelectorAll('.yjk:not(.ugo)'), ugoku); }, 0); return h;
  }
  function ugoku(d) {
    d.classList.add('ugo'); var a = +d.dataset.a, b = +d.dataset.b, L = steps(a, b, +d.dataset.wa), n = E.still() ? L.length : 0, P = d.querySelectorAll('.yjk-l p'), G = d.querySelector('.yjk-g'), N = d.querySelector('.yjk-n'), tm = 0;
    function draw() {
      clearTimeout(tm); if (!d.isConnected) return; var s = L[n], f = function (t, r) { return L.some(function (q, i) { return (t ? q.t === 's' : q.t !== 's' && q.r === r) && i > n; }); };
      G.innerHTML = hissan(a, b, L, n, true, true); N.innerHTML = s ? '<span style="--k:' + (s.t === 's' ? '#d9480f' : IRO[s.r]) + '"><b>' + bun(s).q + '</b> ＝ <b>' + s.v + '</b></span>' : ''; [].forEach.call(P, function (p, r) { p.classList.toggle('mada', p.dataset.d ? n < L.length - 1 : p.dataset.i ? L.some(function (q, i) { return i > n && q.i === +p.dataset.i; }) : f(r > 1, r)); });
      if (s) tm = setTimeout(function () { n++; draw(); }, 1500);
    }
    d.addEventListener('click', function () { E.tap(); n = n < L.length ? n + 1 : 0; draw(); }); draw();
  }
  // 右の式。くり上がりの数は どの画面でも同じ赤。たす時は、2つの数の上に「どの計算の、どの数か」を残して、下の式と線でつなぐ
  function shiki(s, L, did, v) {
    var a = '<span class="yjr-a">' + (v || '？') + '</span>', red = function (t) { return '<b class="yjr-c">' + t + '</b>'; }, k;
    var uu = s.u ? '<b>' + (s.t === 'u' ? s.z : s.l.slice(0, -1).join(' ＋ ')) + ' ＋ </b>' + red(s.u) : '<b>' + bun(s).q + '</b>';   // くり上がりの数だけ赤
    if (did) k = uu + ' ＝ ' + (s.up ? '<b class="yjr-c yjr-fc">' + s.up + '</b>' + '<b class="yjr-fw">' + s.w[0] + '</b>' : '<b>' + s.v + '</b>');
    else if (s.t === 'u') {
      var n = L.indexOf(s), m = L[n - 2], z = L[n - 1];   // z＝いまの かけ算、m＝1つ右の計算（くり上がりが出た所）
      return '<div class="yjr-m"><div class="yjr-e">' + s.q + ' × ' + s.p + ' ＝ <b>' + z.v + '</b></div><i></i><div class="yjr-e yjr-eu">' + bun(m).q.replace(/ ＋ /, '＋') + ' ＝ ' + '<b class="yjr-c">' + m.up + '</b>' + m.w[0] + '</div><i></i><i></i><s></s><i></i><s class="yjr-su"></s><i></i><i></i><b>' + s.z + '</b><u>＋</u>' + red(s.u) + '<u>＝</u>' + a + '</div>';
    } else k = uu + ' ＝ ' + a;
    return '<div class="yjr-q' + (bun(s).q.length > 9 ? ' long' : '') + '">' + k + '</div>';
  }
  // 「36」の 6 は下のますへ、3 は となりの位の上へ、同じ色のまま飛んでいくのを見せる
  function tobu(d) {
    if (E.still() || !d.animate) return; [['.yjr-fw', '.yjr-tg'], ['.yjr-fc', '.yjr-up.nw']].forEach(function (z) {
      var f = d.querySelector(z[0]), t = d.querySelector(z[1]); if (!f || !t) return; var p = f.getBoundingClientRect(), q = t.getBoundingClientRect(), e = f.cloneNode(true), c = getComputedStyle(f); e.className = 'yjr-fly'; e.setAttribute('aria-hidden', 'true');
      e.style.cssText = 'position:fixed;z-index:9;pointer-events:none;margin:0;left:' + p.left + 'px;top:' + p.top + 'px;width:' + p.width + 'px;height:' + p.height + 'px;color:' + c.color + ';font-size:' + c.fontSize + ';line-height:' + p.height + 'px;font-weight:900;text-align:center'; d.appendChild(e); t.style.opacity = 0;
      var x = q.left + q.width / 2 - p.left - p.width / 2, y = q.top + q.height / 2 - p.top - p.height / 2, k = q.height / p.height, fin = function () { e.remove(); t.style.opacity = ''; };
      e.animate([{ transform: 'none' }, { transform: 'none', offset: .25 }, { transform: 'translate(' + x + 'px,' + y + 'px) scale(' + k + ')' }], { duration: 1100, easing: 'ease-in-out' }).onfinish = fin; setTimeout(fin, 1500);
    });
  }
  function open(o) {
    return new Promise(function (fin) {
      var a = o.a, b = o.b, wa = b > 9 && root.Yajirushi.kata() < 2, L = steps(a, b, wa), id = a + 'x' + b + (wa ? 'w' : ''), R = KEEP[id] && !(o.lost && KEEP[id].n >= L.length) ? KEEP[id] : (KEEP[id] = { n: 0, did: false, m: 0 }), v = '', ms = 0, sj = E.s && E.s() && E.s().yj, lost = o.lost || (b > 9 && !wa && sj && sj.n >= NARE && !sj.t ? (sj.t = 1, '1人《ひとり》で できるように なったね。学校《がっこう》と 同《おな》じ 2だんで 書《か》いてみよう。') : ''), t1 = 0, d = document.createElement('div'), KY = E.KY, said = '';
      sty(); sirusi(o); if (E.save) E.save();
      d.className = 'ov mid yjr novb' + (E.still() ? ' still' : ''); document.body.appendChild(d); document.dispatchEvent(new Event('tasuke'));   // くわしい記録の「たすけを出した」（osieta-matome）
      function koe(t) { if (t !== said) E.say(t); said = t; }
      function close() { E.tap(); d.remove(); E.quiet(); fin({ done: R.n >= L.length, m: R.m }); }
      function draw() {
        var s = L[R.n], end = !s, k = s && bun(s), did = R.did, h = !end && !did && ms ? tasuke(s, ms) : null, key = '', i, r; t1 = Date.now();
        if (end) r = '<div class="yjr-s">' + KY(a + ' × ' + b + ' が できたね！ 答《こた》えは、黄色《きいろ》い ますに あるよ。') + '</div><div class="yjr-b"><button data-w="re">' + KY('はじめから もう1回《かい》') + '</button><button class="go" data-w="out">' + KY('問題《もんだい》に 答《こた》える') + '</button></div>';
        else if (did) r = shiki(s, L, true) + '<div class="yjr-s">' + KY(k.did) + '</div><div class="yjr-b"><button class="go" data-w="nx">つぎへ</button></div>';
        else {
          for (i = 1; i < 11; i++) key += '<button data-c="' + i % 10 + '">' + i % 10 + '</button>';
          r = '<div class="yjr-s">' + KY(k.sub) + '</div>' + shiki(s, L, false, v)
            + (h ? '<div class="yjr-t">' + KY((ms < 3 ? 'おしい！ ' : '') + h.t) + (h.l ? '<p>' + h.l + '</p>' : '') + '</div>' : '')
            + '<div class="yjr-k">' + key + '<button class="w" data-c="x">' + KY('消《け》す') + '</button><button class="g go" data-c="ok"' + (v ? '' : ' disabled') + '>' + KY('決定《けってい》') + '</button></div>';
        }
        d.innerHTML = '<div class="panel" style="--k:' + (s && s.t !== 's' ? IRO[s.r] : '#d9480f') + '"><div class="yjr-h' + (L.length > 11 ? ' mny' : '') + '"><b>' + a + ' × ' + b + '</b>' + L.map(function (q, j) { return '<i class="' + (j && (q.t === 's' ? L[j - 1].t !== 's' : q.r !== L[j - 1].r) ? 's1 ' : '') + (j < R.n || j === R.n && did ? 'ok' : j === R.n ? 'on' : '') + '"></i>'; }).join('') + '<span class="grow"></span><button data-w="say" class="yjr-v" aria-label="もう1回 読む">🔊</button><button data-w="out">' + 'もどる</button></div>' + (lost ? '<div class="yjr-lost">' + KY(lost) + '</div>' : '') + '<div class="yjr-w"><div class="yjr-g">' + hissan(a, b, L, R.n, did) + '</div><div class="yjr-r">' + r + '</div></div></div>';
        if (did && s.up) tobu(d);
        [].forEach.call(d.querySelectorAll('[data-w]'), function (e) { e.addEventListener('click', function () { if (e.dataset.w === 'out') return close(); if (e.dataset.w === 'say') return E.say(said); if (Date.now() - t1 < 300) return; E.tap(); lost = ''; ms = 0; v = ''; said = ''; if (e.dataset.w === 'nx') { R.n++; R.did = false; } else { R.n = 0; R.did = false; } draw(); }); });
        var kb = d.querySelectorAll('[data-c]'); if (kb.length) Osu.on(kb, push, function (e) { return e.dataset.c === 'ok'; });
        koe(end ? 'できたね！' : did ? k.did : h ? (ms < 3 ? 'おしい！ ' : '') + h.t : k.sub + k.q.replace(/×/g, 'かける').replace(/＋/g, 'たす') + 'は？');
      }
      function push(e) {
        var c = e.dataset.c, s = L[R.n]; if (c !== 'ok') { E.tap(); v = c === 'x' ? '' : v.length < 2 ? (v === '0' ? '' : v) + c : v; d.querySelector('.yjr-a').textContent = v || '？'; d.querySelector('[data-c=ok]').disabled = !v; return; }
        if (!v || R.did) return; lost = ''; if (+v === s.v) { E.ok(); if (s.w.length) R.did = true; else R.n++; ms = 0; v = ''; } else { E.ng(); ms++; R.m++; v = ''; said = ''; } draw();
      }
      draw();
    });
  }
  // つぎの問題が出るたびに呼ぶ（ui.js の start）。前の回の続き・終わった形を残さない（残すと、同じ問題がまた出た時に答えが見える。Astra3 2026-12-30）
  root.Yajirushi = { start: function (e) { E = e; }, reset: function () { KEEP = {}; }, kata: kata, jibun: jibun, shiki1: shiki1, open: open, kaki: kaki, can: can, of: of, steps: steps, now: null };
})(typeof window === 'undefined' ? globalThis : window);
