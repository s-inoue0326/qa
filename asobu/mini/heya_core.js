// 3Dの島の 家と洞窟（へや）・宝石と原石・かじ屋の道具の表。計算だけで three.js なしでも動く（test/heya.js）。見た目と動きは shima_heya.js
//  本人の依頼（2026-12-28）「家の中も入れるように」「宝箱とかアイテムとか敵とか」「お店がほしい」「宝石や原石を集めて 武器やアイテムづくりの材料に」
//  決まり：くじにしない（石は いつも同じ所にある）。へやの石は 1つにつき 1日1回、宝箱は ずっとで 1回だけ。コインとは 取りかえない（本編の店とは 別の物）
(function (root) {
  'use strict';
  // 宝石・原石。n 名前、t 豆知識（文部科学省「一家に1枚 鉱物」の説明と 照らした）、c 足あとの色、r＝めずらしい（強い敵の宝箱）
  var GEM = {
    suisyou: { n: 'すいしょう', t: '時計《とけい》の 中《なか》で、時間《じかん》を きざむのに つかわれる 石《いし》', c: '#dff4ff' },
    kokuyou: { n: 'こくようせき', t: '火山《かざん》の ようがんが、きゅうに ひえて できた ガラス。むかしの人《ひと》は 矢《や》の 先《さき》に つかった', c: '#5a4f8a' },
    kujaku: { n: 'くじゃくいし', t: 'すりつぶすと、みどりの 絵《え》の具《ぐ》に なる 石《いし》', c: '#38c98a' },
    hotaru: { n: 'ほたるいし', t: 'とくべつな 光《ひかり》（紫外線《しがいせん》）を あてると、ぼんやり ひかる 石《いし》', c: '#b18cff' },
    aqua: { n: 'アクアマリン', t: '名前《なまえ》は「海《うみ》の 水《みず》」。エメラルドと おなじ なかまの 石《いし》', c: '#6fe0f0' },
    kohaku: { n: 'こはく', t: '大《おお》むかしの 木《き》の しるが かたまった物《もの》。虫《むし》が 入《はい》っている ことも あるよ', c: '#ffa51f' },
    jitekko: { n: 'じてっこう', t: 'じしゃくに くっつく 石《いし》。砂場《すなば》の さてつは、これが こまかくなった物《もの》', c: '#7c7f96' },
    ootekko: { n: 'おうてっこう', t: '金《きん》に そっくりで、よく まちがえられる。さいころみたいな 形《かたち》で 見《み》つかるよ', c: '#f6da77' },
    sinju: { n: 'しんじゅ', t: 'アコヤガイという 貝《かい》が、体《からだ》の 中《なか》で 作《つく》る 宝石《ほうせき》', c: '#fff0fa' },
    sango: { n: 'さんご', t: '木《き》みたいだけど、海《うみ》の 小《ちい》さな 生《い》き物《もの》が 作《つく》った物《もの》', c: '#ff7f80' },
    ruby: { n: 'ルビー', t: 'サファイアと おなじ 石《いし》。赤《あか》いのだけを ルビーと よぶよ', c: '#ff4d6d', r: 1 },
    safa: { n: 'サファイア', t: 'ルビーと おなじ 石《いし》。赤《あか》くないのは サファイアと よぶよ', c: '#5a86ff', r: 1 },
    kin: { n: 'きん', t: 'やわらかくて、紙《かみ》より ずっと うすく のばせる。さびないよ', c: '#ffd23d', r: 1 },
    emerald: { n: 'エメラルド', t: 'アクアマリンと おなじ なかま。みどりの 宝石《ほうせき》', c: '#3be08a', r: 1 },
    daiya: { n: 'ダイヤモンド', t: 'いちばん かたい 鉱物《こうぶつ》。えんぴつの しんと おなじ「炭素《たんそ》」で できている', c: '#e6faff', r: 1 }
  };
  // かじ屋の道具。u＝作ると できる事、use＝{ 石: 数 }、at＝材料が そろう島。wip＝まだ使う所が無い（店に出さない）
  var TOOL = {
    hammer: { n: 'ハンマー', u: 'ひびの 入《はい》った 岩《いわ》を こわせる', use: { kokuyou: 2, kujaku: 2 }, at: 'ぼうけん アイランド' },
    lamp: { n: 'ランプ', u: 'まっくらな どうくつが 明《あか》るくなる', use: { suisyou: 2, hotaru: 2 }, at: 'ゆきの アイランド' },
    ken: { n: 'ひかりの けん', u: 'たたく 力《ちから》が 強《つよ》くなって、遠《とお》くまで とどく', use: { jitekko: 3, ootekko: 2 }, at: 'きょうりゅうの アイランド' },
    hire: { n: 'あしひれ', u: '海《うみ》の 中《なか》を はやく 泳《およ》げる', use: { sinju: 2, aqua: 2 }, at: 'うみの なかの ぼうけん' },
    daiya: { n: 'ダイヤの けん', u: 'いちばん 強《つよ》い けん。もっと 遠《とお》くまで とどく', use: { daiya: 1, safa: 1, kin: 1 }, at: 'うみの なかの ぼうけん' }
  };
  var SEA = { daiya: 'うみの なかの ぼうけん「うみの みやこ」に あるみたい' };   // 島の へやには無い石が ある所
  // へやの地図。上が おく（北）、下が 入口。1文字＝1ブロック
  //  # かべ、. ゆか、~ 水（落ちても もどるだけ）、3 4 5 高い ゆか、X ひびの岩（ハンマー）、S 立つ所、E 出口、C 宝箱（なぞを解くと 出る）、R めずらしい宝箱（強い敵を たおすと 出る）、* 石、P 色の床、T 火の台、O つぼ、f g h 敵、B 強い敵、b ベッド t つくえ s 本だな k 水晶の かざり
  //  key：iro＝床の絵の順に 色の床へ とびのる、hi＝火を ぜんぶ つける、tubo＝ゆれている つぼを こわす、teki＝敵を ぜんぶ たおす
  var ROOM = {
    shima_ie: { n: 'もりの いえ', k: 'ie', key: 'iro', gems: ['suisyou', 'kujaku'], box: { suisyou: 2, kokuyou: 1 }, map: ['###########', '#b...C...s#', '#.........#', '#........*#', '#.........#', '#.P.P.P.P.#', '#*.......t#', '#....S....#', '#####E#####'] },
    shima2_ie: { n: 'ゆきの いえ', k: 'ie', key: 'hi', gems: ['hotaru', 'suisyou'], box: { hotaru: 2 }, map: ['###########', '#*...C...b#', '#.........#', '#.........#', '#.T.T.T.T.#', '#.........#', '#s.......*#', '#t...S....#', '#####E#####'] },
    shima3_ie: { n: 'はかせの いえ', k: 'ie', key: 'tubo', gems: ['kohaku', 'jitekko'], box: { jitekko: 2 }, map: ['#############', '#s.s..C..s.*#', '#...........#', '#.O...O...O.#', '#...........#', '#...O...O...#', '#t.........b#', '#*....S.....#', '######E######'] },
    shima4_ie: { n: 'うみの いえ', k: 'ie', key: 'teki', gems: ['sinju', 'sango'], box: { aqua: 2 }, foe: { f: 'banene', g: 'togege' }, map: ['#############', '#*....C....b#', '#...........#', '#..f.....f..#', '#...........#', '#.....g.....#', '#s..........#', '#t....S....*#', '######E######'] },
    shima_ana: { n: 'いわの どうくつ', k: 'ana', gems: ['kokuyou', 'kujaku', 'kokuyou', 'kujaku'], rare: 'ruby', foe: { f: 'banene', g: 'togege', B: 'banene' }, pal: 'iwa', map: [
      '###################', '######k..R..k######', '######.......######', '######.......######', '######...B...######', '######.......######', '#########X#########', '#k...~~...~~....k.#', '#....~~...~~......#', '#.*..~~.f.~~..g.*.#', '#....~~...~~......#', '###..###.####..####', '#.................#', '#..*...........34*#', '#k.......S.....34.#', '#########E#########'] },
    shima2_ana: { n: 'こおりの どうくつ', k: 'ana', gems: ['hotaru', 'suisyou', 'suisyou', 'aqua'], rare: 'safa', foe: { f: 'yukiki', g: 'netutu', B: 'netutu' }, pal: 'koori', map: [
      '###################', '#k.....#####k..R.k#', '#..*...X.........##', '#......#####......#', '###..#######...B..#', '###..##k.*.#......#', '#......#..f########', '#.g....#...~~~..k##', '#......3...~~~...##', '#~~..~~#...~~~.*..#', '#~~..~~#####...f..#', '#~~..~~#####......#', '#......~~~~~......#', '#.*....~~~~~......#', '#k.....~~S.~......#', '#########E#########'] },
    shima3_ana: { n: 'まっくら どうくつ', k: 'ana', dark: true, gems: ['ootekko', 'jitekko', 'ootekko', 'kohaku'], rare: 'kin', foe: { f: 'togege', g: 'isisi', B: 'isisi' }, pal: 'yami', map: [
      '###################', '#k....R....k###k.*#', '#..........####...#', '#..........X..#...#', '#....B.....##.#.###', '#..........##.#...#', '#..........##.###.#', '#############...f.#', '#*..#.....###...###', '#...#.#.g.....#...#', '#.###.#...#####.#.#', '#...#.#####...#.#.#', '###.....#...#...#*#', '#k..###...*.#.#...#', '#.......S.....#k..#', '########E##########'] },
    shima4_ana: { n: 'しおの どうくつ', k: 'ana', gems: ['sinju', 'sango', 'aqua', 'sinju'], rare: 'emerald', foe: { f: 'banene', g: 'togege', B: 'togege' }, pal: 'umi', map: [
      '###################', '#*..~~.....~~#k.R.#', '#...~~..f..~~#....#', '#...~~.....~~#.B..#', '#~~~~~~...~~~#....#', '#~~~~~~~.~~~~#....#', '#..k~~~...~~~##X###', '#...~~.....~~..3..#', '#.*.~~..5..~~.33..#', '#...~~.345.~~.34*.#', '#..g~~.....~~.....#', '#...~~~...~~~..g..#', '#~~~~~~~.~~~~~..~~#', '#~~~.........~..~~#', '#*......S.......k.#', '########E##########'] }
  };
  function find(r, c) { var l = []; ROOM[r].map.forEach(function (s, z) { for (var x = 0; x < s.length; x++) if (c.indexOf(s[x]) >= 0) l.push([x, z, s[x]]); }); return l; }
  // ゆかの高さ（かべ・岩は null、水は 0）。立てる所は 2 から
  function floor(ch) { return ch === '#' || ch === ' ' ? null : ch === '~' ? 0 : ch >= '3' && ch <= '5' ? +ch : 2; }

  // ---- 持ち物。d＝{ n:{石:数}, z:{図鑑に のった石}, box:{あけた宝箱}, day:{ d:日づけ, t:{取った所} }, tool:{道具}, on:足あとの石 } ----
  function fix(d) { d = d || {}; ['n', 'z', 'box', 'tool'].forEach(function (k) { d[k] = d[k] || {}; }); if (!d.day || !d.day.t) d.day = { d: '', t: {} }; return d; }
  function today(t) { t = t || new Date(); return t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate(); }
  function roll(d, day) { if (d.day.d !== day) d.day = { d: day, t: {} }; return d; }
  function add(d, g, k) { var nw = !d.z[g]; d.n[g] = Math.min(999, (d.n[g] || 0) + (k || 1)); d.z[g] = 1; return nw; }
  // 石の場所：今日まだなら取って true
  function pick(d, day, spot, g) { roll(d, day); if (d.day.t[spot]) return false; d.day.t[spot] = 1; add(d, g, 1); return true; }
  // 宝箱：はじめてなら 中身を入れて true
  function open(d, id, box) { if (d.box[id]) return false; d.box[id] = 1; Object.keys(box).forEach(function (g) { add(d, g, box[g]); }); return true; }
  function can(d, k) { var t = TOOL[k]; return !d.tool[k] && Object.keys(t.use).every(function (g) { return (d.n[g] || 0) >= t.use[g]; }); }
  function make(d, k) { if (!can(d, k)) return false; var t = TOOL[k]; Object.keys(t.use).forEach(function (g) { d.n[g] -= t.use[g]; }); d.tool[k] = 1; return true; }
  function weapon(d) { return d.tool.daiya ? { k: 'w_daiya', r: 3.7, pw: 3, c: '#8ff2ff' } : d.tool.ken ? { k: 'w_ken', r: 3, pw: 2, c: '#bfe0ff' } : d.tool.hammer ? { k: 'w_hammer', r: 2.3, pw: 1, c: '#8ff0c4' } : { k: 'w_bou', r: 2.2, pw: 1, c: '#ffe9a8' }; }
  // ---- なぞ ----
  function r(n) { return Math.floor(Math.random() * n); }
  // 色の床の順（同じ色は つづかない）。5・6さいと 1年は 3つ、上は 4〜5つ
  function iro(lv) { var n = lv === 'k' || lv === 'a' ? 3 : lv === 'b' ? 4 : 5, l = []; while (l.length < n) { var c = r(4); if (l[l.length - 1] !== c) l.push(c); } return l; }
  // 火の台（4つ）：上の学年は、たたくと となりも 変わる。できる形だけ出す（ぜんぶ ついた所から さかのぼって作る）
  function tap(s, i, nb) { s = s.slice(); [i, nb ? i - 1 : -1, nb ? i + 1 : -1].forEach(function (k) { if (k >= 0 && k < s.length) s[k] = 1 - s[k]; }); return s; }
  function hi(lv) { var nb = lv === 'b' || lv === 'c' || lv === 'd'; if (!nb) return { nb: false, s: [0, 0, 0, 0] }; for (;;) { var s = [1, 1, 1, 1], a = [0, 1, 2, 3].filter(function () { return Math.random() < 0.5; }); if (a.length < (lv === 'b' ? 1 : 2)) continue; a.forEach(function (i) { s = tap(s, i, true); }); if (s.indexOf(0) >= 0) return { nb: true, s: s }; } }
  function gen(id, lv) { var k = ROOM[id].key; return k === 'iro' ? iro(lv) : k === 'hi' ? hi(lv) : k === 'tubo' ? r(find(id, 'O').length) : 0; }
  root.HeyaCore = { GEM: GEM, SEA: SEA, TOOL: TOOL, ROOM: ROOM, find: find, floor: floor, fix: fix, today: today, roll: roll, add: add, pick: pick, open: open, can: can, make: make, weapon: weapon, gen: gen, tap: tap };
})(typeof window === 'undefined' ? globalThis : window);
