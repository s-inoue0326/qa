// ほしぞら アイランドの中身：星の地図の場所・お題・教える文・空の計算（いつ どの向きに 見えるか）。漢字《よみ》で書く。画面は hosi.js、点検は test/hosi.js
//  範囲：小4「月と星」＝星の明るさと色の ちがい、星座の ならび方は 変わらず 位置が 変わる。星の色と温度・2等星の数えかた などは「おまけ」
(function (root) {
  'use strict';
  var D = typeof require !== 'undefined' ? require('./hosi_data.js') : null, RD = Math.PI / 180;
  // 星の地図（床の丸）：c 空の まん中 [赤経, 赤緯]、o 床の まん中 [x, z]、r 大きさ、s 1度＝何ます、n 名前、t 空を見る日時 [月, 日, 時]
  //  向きは 空を見上げた時と同じ：北が 奥、東が 左。地図の間の きょりは 本物では ない
  var A = {
    sasori: { c: [253, -31], o: [-24, 36.5], r: 12, s: 0.72, n: 'さそり座《ざ》の 広場《ひろば》', t: [8, 7, 20] },
    natsu: { c: [297, 21], o: [-28, 2], r: 21, s: 0.72, n: '夏《なつ》の 星《ほし》の 広場《ひろば》', t: [8, 7, 20] },
    kita: { c: [215, 90], o: [0, -40], r: 25, s: 0.58, n: '北《きた》の 星《ほし》の 広場《ひろば》', t: [5, 20, 20] },
    fuyu: { c: [97, -9], o: [27, 2], r: 20, s: 0.74, n: '冬《ふゆ》の 星《ほし》の 広場《ひろば》', t: [2, 5, 20] },
    tokei: { c: null, o: [25, 35], r: 10, s: 1, n: '時間《じかん》の 広場《ひろば》', t: [2, 5, 20] }
  };
  var ZA = { hokuto: 'kita', kogu: 'kita', kasio: 'kita', koto: 'natsu', haku: 'natsu', washi: 'natsu', sasori: 'sasori', orion: 'fuyu', oinu: 'fuyu', koinu: 'fuyu' };   // 星座→地図
  var ZN = { hokuto: '北斗七星《ほくとしちせい》', kogu: 'こぐま座《ざ》', kasio: 'カシオペヤ座《ざ》', koto: 'こと座《ざ》', haku: 'はくちょう座《ざ》', washi: 'わし座《ざ》', sasori: 'さそり座《ざ》', orion: 'オリオン座《ざ》', oinu: 'おおいぬ座《ざ》', koinu: 'こいぬ座《ざ》' };
  // 名前のある星：[名前, 台に のった時に 教える文]
  var N = {
    antares: ['アンタレス', 'アンタレスは、さそり座《ざ》の 1等星《とうせい》。赤《あか》く 見《み》えるよ'],
    vega: ['ベガ', 'ベガは、こと座《ざ》の 1等星《とうせい》。白《しろ》く 光《ひか》る、七夕《たなばた》の おりひめ星《ぼし》だよ'],
    deneb: ['デネブ', 'デネブは、はくちょう座《ざ》の 1等星《とうせい》。はくちょうの しっぽの ところに あるよ'],
    altair: ['アルタイル', 'アルタイルは、わし座《ざ》の 1等星《とうせい》。七夕《たなばた》の ひこ星《ぼし》だよ'],
    polaris: ['北極星《ほっきょくせい》', '北極星《ほっきょくせい》は、いつも ほぼ 真北《まきた》に 見《み》える 2等星《とうせい》。時間《じかん》が たっても、ほとんど 動《うご》かないよ'],
    betel: ['ベテルギウス', 'ベテルギウスは、オリオン座《ざ》の 赤《あか》い 1等星《とうせい》。明《あか》るさが 少《すこ》しずつ かわる 星《ほし》だよ'],
    rigel: ['リゲル', 'リゲルは、オリオン座《ざ》の 青白《あおじろ》い 1等星《とうせい》。星《ほし》の 色《いろ》は、星《ほし》に よって ちがうよ'],
    sirius: ['シリウス', 'シリウスは、おおいぬ座《ざ》の 1等星《とうせい》。夜空《よぞら》の 星座《せいざ》の 星《ほし》で いちばん 明《あか》るいよ'],
    procyon: ['プロキオン', 'プロキオンは、こいぬ座《ざ》の 1等星《とうせい》。ベテルギウス・シリウスと 冬《ふゆ》の 大三角《だいさんかく》を 作《つく》るよ']
  };
  // お題：a 地図、w なぞる星（ぜんぶ ふむ）か、k えらぶ星。n 名前、q 手がかり（名前を言わない）、f 教える文、z 空で光らせる星座、kd 5・6さいの よび方
  var TRI = ['vega', 'deneb', 'altair'], Q = {
    antares: { a: 'sasori', k: 'antares', n: 'アンタレス', q: 'さそり座《ざ》で いちばん 明《あか》るい、<b>赤《あか》い 星《ほし》</b>は どれ？', h: 'さそり座《ざ》の 赤《あか》い 1等星《とうせい》', z: ['sasori'], kd: '赤い ほし' },
    tri: { a: 'natsu', w: TRI, n: '夏《なつ》の 大三角《だいさんかく》', q: '夏《なつ》の 広場《ひろば》で、とくに 明《あか》るい <b>3つの 星《ほし》</b>を 歩《ある》いて つなごう', h: 'ベガ・デネブ・アルタイルを 歩《ある》いて つなぐ', f: 'ベガ・デネブ・アルタイルを つなぐと、夏《なつ》の 大三角《だいさんかく》。3つとも 1等星《とうせい》だよ', z: ['koto', 'haku', 'washi'], kd: '大きな 3つの ほし' },
    vega: { a: 'natsu', k: 'vega', n: 'ベガ', q: '<b>こと座《ざ》</b>の 1等星《とうせい》は どれ？', h: 'こと座《ざ》の 1等星《とうせい》。おりひめ星《ぼし》', z: ['koto'], kd: 'おりひめぼし' },
    deneb: { a: 'natsu', k: 'deneb', n: 'デネブ', q: '<b>はくちょう座《ざ》</b>の 1等星《とうせい》は どれ？', h: 'はくちょう座《ざ》の 1等星《とうせい》。大《おお》きな 十字《じゅうじ》の はし', z: ['haku'], kd: 'はくちょうの ほし' },
    altair: { a: 'natsu', k: 'altair', n: 'アルタイル', q: '<b>わし座《ざ》</b>の 1等星《とうせい》は どれ？', h: 'わし座《ざ》の 1等星《とうせい》。ひこ星《ぼし》', z: ['washi'], kd: 'ひこぼし' },
    hokuto: { a: 'kita', w: ['alkaid', 'mizar', 'alioth', 'megrez', 'phecda', 'merak', 'dubhe'], n: '北斗七星《ほくとしちせい》', q: '<b>ひしゃくの 形《かたち》</b>に ならぶ 7つの 星《ほし》を 歩《ある》いて つなごう', h: 'ひしゃくの 形《かたち》の 7つの 星《ほし》を 歩《ある》いて つなぐ', f: '北斗七星《ほくとしちせい》は、ひしゃくの 形《かたち》に ならぶ 7つの 星《ほし》だよ', z: ['hokuto'], kd: '7つの ほし' },
    polaris: { a: 'kita', k: 'polaris', n: '北極星《ほっきょくせい》', q: '北斗七星《ほくとしちせい》の ひしゃくの 先《さき》の <b>2つの 星《ほし》の 間《あいだ》を、5つ分《ぶん》</b> のばした 所《ところ》に ある 星《ほし》は？', h: 'ひしゃくの 先《さき》の 2つの 星《ほし》の 間《あいだ》を、5つ分《ぶん》 のばした 所《ところ》', z: ['kogu', 'hokuto'], kd: '北の ほし' },
    kasio: { a: 'kita', w: ['cas_e', 'cas_d', 'cas_g', 'cas_a', 'cas_b'], n: 'カシオペヤ座《ざ》', q: '<b>Wの 形《かたち》</b>に ならぶ 5つの 星《ほし》を 歩《ある》いて つなごう', h: 'Wの 形《かたち》の 5つの 星《ほし》を 歩《ある》いて つなぐ', f: 'カシオペヤ座《ざ》は、Wの 形《かたち》。北極星《ほっきょくせい》を さがす 目《め》じるしにも なるよ', z: ['kasio'], kd: 'ギザギザの ほし' },
    betel: { a: 'fuyu', k: 'betel', n: 'ベテルギウス', q: 'オリオン座《ざ》の 2つの 1等星《とうせい》の うち、<b>赤《あか》い</b>のは どれ？', h: 'オリオン座《ざ》の 赤《あか》い 1等星《とうせい》', z: ['orion'], kd: '赤い ほし' },
    rigel: { a: 'fuyu', k: 'rigel', n: 'リゲル', q: 'オリオン座《ざ》の 2つの 1等星《とうせい》の うち、<b>青白《あおじろ》い</b>のは どれ？', h: 'オリオン座《ざ》の 青白《あおじろ》い 1等星《とうせい》', z: ['orion'], kd: '青い ほし' },
    sirius: { a: 'fuyu', k: 'sirius', n: 'シリウス', q: '冬《ふゆ》の 広場《ひろば》で、<b>いちばん 明《あか》るい 星《ほし》</b>は どれ？', h: 'おおいぬ座《ざ》の、いちばん 明《あか》るい 星《ほし》', z: ['oinu'], kd: 'いちばん 大きな ほし' },
    toki: { a: 'tokei', n: 'オリオン座《ざ》の 動《うご》き', q: '夜《よる》 8時《じ》の オリオン座《ざ》は、<b>3時間後《じかんご》</b>の 11時《じ》に どう 見《み》える？', h: '3時間後《じかんご》の 絵《え》は どれ？', f: '時間《じかん》が たつと、星座《せいざ》の 位置《いち》は 変《か》わるけれど、星《ほし》の ならび方《かた》は 変《か》わらないよ', z: ['orion'], kd: 'とけいの ボタン' }
  };
  var R = [['sasori', ['antares']], ['tri', ['tri']], ['natsu', TRI], ['hokuto', ['hokuto']], ['kyoku', ['polaris']], ['kasio', ['kasio']], ['fuyu', ['betel', 'rigel', 'sirius']], ['toki', ['toki']]];   // 時計回りに 歩く順
  function pick(l) { return l[Math.floor(Math.random() * l.length)]; }
  // mu＝時間の広場の 3まいの絵の ならび。0 正しい・1 ならび方が ちがう・2 動く向きが ちがう
  function make() { return { l: R.map(function (r) { return { r: r[0], k: pick(r[1]) }; }), mu: pick([[0, 1, 2], [0, 2, 1], [1, 0, 2], [2, 0, 1], [1, 2, 0], [2, 1, 0]]) }; }
  function kana(s) { return s.replace(/[一-龥々]+《([^》]+)》/g, '$1'); }

  // ---- 地図の上の場所：空の まん中から 同じ角度は 同じ長さ（正距方位図法）。戻り値 [x, z] ----
  function flat(c, ra, de) { var a = (ra - c[0]) * RD, d = de * RD, e = c[1] * RD, x = Math.cos(d) * Math.sin(a), y = Math.sin(d) * Math.cos(e) - Math.cos(d) * Math.sin(e) * Math.cos(a), k = Math.sin(d) * Math.sin(e) + Math.cos(d) * Math.cos(e) * Math.cos(a), g = Math.acos(Math.max(-1, Math.min(1, k))) / RD, l = Math.hypot(x, y) || 1; return [-x / l * g, y / l * g]; }   // [右＋（西）, 上＋（北）] 度
  function spot(a, ra, de) { var q = A[a], f = flat(q.c, ra, de); return [q.o[0] + f[0] * q.s, q.o[1] - f[1] * q.s]; }
  // 地図に のる 本物の星 ぜんぶ：[{ id, a, x, z, m 等級, b 色, w 台の半分のはば, big 名前のある星 }]
  function stars() {
    var l = []; D = D || root.HosiData;   // 読みこむ順番は 決まっていないので、使う時に つなぐ
    Object.keys(D.S).forEach(function (k) { var q = D.S[k], a = ZA[q[4]], p = spot(a, q[0], q[1]); l.push({ id: k, a: a, z1: q[4], x: p[0], z: p[1], m: q[2], b: q[3] }); });
    D.EX.forEach(function (q, i) { ['sasori', 'natsu', 'kita', 'fuyu'].forEach(function (a) { var p = spot(a, q[0], q[1]); if (Math.hypot(p[0] - A[a].o[0], p[1] - A[a].o[1]) < A[a].r - 1.4) l.push({ id: 'x' + i, a: a, x: p[0], z: p[1], m: q[2], b: q[3] }); }); });
    // 台の大きさ＝明るさ。1等星の中でも 明るいほど大きい（シリウス 1.6、ベガ 1.24、デネブ 0.95）。こみ合う所は 暗い方を小さくし、入らない「ほかの星」は のせない
    l.sort(function (p, q) { return p.m - q.m; }); l = l.filter(function (s, i) { var w = s.m < 1.5 ? 1.25 - 0.24 * s.m : s.m < 2.5 ? 0.7 : s.m < 3.5 ? 0.5 : 0.3; l.forEach(function (o, j) { if (o === s || o.a !== s.a || o.w === 0) return; var d = Math.hypot(o.x - s.x, o.z - s.z); if (Math.abs(o.m - s.m) < 1) w = Math.min(w, Math.max(d * 0.46, 0.18)); else if (j < i) w = Math.min(w, d - o.w - 0.04); }); s.w = s.z1 ? Math.max(0.18, w) : w < 0.2 ? 0 : w; return s.w > 0; });
    return l;
  }
  function cls(m) { return m < 1.5 ? 1 : m < 2.5 ? 2 : m < 3.5 ? 3 : m < 4.5 ? 4 : 5; }   // 何等星か
  function col(b, m) { return b < -0.02 ? ['青白《あおじろ》い', '#9cc4ff'] : b < 0.35 ? ['白《しろ》い', '#f4f8ff'] : b < 0.8 ? ['うすい 黄色《きいろ》の', '#fff0b8'] : b < (m > 1.5 ? 1.6 : 1.49) ? ['オレンジ色《いろ》の', '#ffc27a'] : ['赤《あか》い', '#ff7a5c']; }
  function about(s) { return N[s.id] ? N[s.id][1].replace(N[s.id][0], '<b>' + N[s.id][0] + '</b>') : 'これは ' + (s.z1 ? ZN[s.z1] + 'の ' : '') + col(s.b, s.m)[0] + ' ' + cls(s.m) + '等星《とうせい》'; }

  // ---- 本物の空：場所は 東経135度・北緯35度（日本の まん中あたり）。lst＝その日時に 真南に来る 赤経（度） ----
  function lst(t) { var d = Date.UTC(2026, t[0] - 1, t[1], t[2] - 9) / 86400000 - 10957.5; return ((280.46061837 + 360.98564736629 * d + 135) % 360 + 360) % 360; }
  // 空の向き [東＋, 上＋, 南＋]（遊びの x, y, z と 同じ）
  function dir(ra, de, l) { var h = (l - ra) * RD, d = de * RD, f = 35 * RD, c = Math.cos(d); return [-c * Math.sin(h), Math.sin(d) * Math.sin(f) + c * Math.cos(h) * Math.cos(f), -(Math.sin(d) * Math.cos(f) - c * Math.cos(h) * Math.sin(f))]; }
  function mid(ks) { var v = [0, 0, 0], n = 0; ks.forEach(function (z) { Object.keys(D.S).forEach(function (k) { var q = D.S[k]; if (q[4] !== z) return; var a = q[0] * RD, d = q[1] * RD; v[0] += Math.cos(d) * Math.cos(a); v[1] += Math.cos(d) * Math.sin(a); v[2] += Math.sin(d); n++; }); }); return [(Math.atan2(v[1], v[0]) / RD + 360) % 360, Math.atan2(v[2], Math.hypot(v[0], v[1])) / RD]; }
  var WAY = ['北《きた》', '北東《ほくとう》', '東《ひがし》', '南東《なんとう》', '南《みなみ》', '南西《なんせい》', '西《にし》', '北西《ほくせい》'];
  function way(v) { if (v[1] > 0.94) return '頭《あたま》の 真上《まうえ》'; var a = Math.atan2(v[0], -v[2]) / RD; return WAY[Math.round((a + 360) % 360 / 45) % 8] + (v[1] > 0.77 ? 'の 高《たか》い 空《そら》' : 'の 空《そら》'); }
  // お題ごとの 空を見る日時（見やすい高さに ある時）
  function when(k) { return k === 'kasio' ? [11, 15, 20] : k === 'tri' || Q[k].a === 'natsu' ? [8, 7, 20] : A[Q[k].a].t; }
  function date(t) { return t[0] + '月《がつ》' + ' よる ' + (t[2] - 12) + '時《じ》ごろ'; }

  // する事は 1度に1つ：広場の外では「広場へ 行こう」だけ（どの学年も）、着いたら お題。here＝今いる広場（どこでもなければ null）
  // 広場の中の 手がかり：k・a＝名前と 光の柱、b＝名前と 見分け方、c・d＝見分け方だけ。[はじめの強さ, 弱い手がかりまでの秒, 光の柱までの秒]（秒は その広場に いる間だけ 数える）
  var LEV = { k: [2, 0, 0], a: [2, 0, 0], b: [1, 0, 45], c: [1, 0, 60], d: [0, 30, 75] };
  function help(lv, t, n) { var l = LEV[lv]; return Math.max(l[0], t > l[2] || n > 1 ? 2 : t > l[1] || n > 0 ? 1 : 0); }
  function lead(lv, k, s, here) {
    var q = Q[k]; if (here !== q.a) return ['<b>' + A[q.a].n + '</b>へ 行《い》こう', here ? 'ここは ' + A[here].n + '。ピンクの 矢印《やじるし》の ほうへ' : 'ピンクの 矢印《やじるし》と 光《ひか》る 柱《はしら》が めじるし'];
    if (lv === 'k') return ['<b>' + kd(q.kd) + '</b>へ いこう', k === 'toki' ? '光《ひか》る はしらの ボタンの 上《うえ》で とまろう' : q.w ? '光《ひか》る ほしを ふんで つなごう' : '光《ひか》る はしらの ほしの 上《うえ》で とまろう'];
    if (k === 'toki') return [q.q, 'まず 時計《とけい》の ボタンの 上《うえ》で 止《と》まって、空《そら》を 見《み》よう'];
    if (lv === 'a' || lv === 'b') return ['<b>' + q.n + '</b>' + (q.w ? 'を つなごう' : 'を さがそう'), q.h + (q.w ? '' : '。星《ほし》の 上《うえ》で 止《と》まると 決《き》まるよ')];
    return [q.q, q.w ? '歩《ある》いて ふむと 光《ひか》るよ' : '答《こた》えの 星《ほし》の 上《うえ》で 止《と》まろう'];
  }
  function kd(s) { return s.replace('赤い', '赤《あか》い').replace('青い', '青《あお》い').replace('大きな', '大《おお》きな').replace('北の', '北《きた》の'); }
  root.HosiCore = { A: A, N: N, Q: Q, R: R, ZN: ZN, ZA: ZA, get D() { return D; }, TRI: TRI, make: make, kana: kana, flat: flat, spot: spot, stars: stars, cls: cls, col: col, about: about, lst: lst, dir: dir, mid: mid, way: way, when: when, date: date, help: help, lead: lead }; if (typeof module !== 'undefined') module.exports = root.HosiCore;
})(typeof window === 'undefined' ? globalThis : window);
