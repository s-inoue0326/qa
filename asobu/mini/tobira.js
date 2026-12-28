// せかいの とびら：ミニゲームの一覧（本人の依頼 2026-12-28「ゲームセンターではなく、その他の世界につながるような感じに」「共闘やバトルができるものは分かるように」）。
//   WAKE … とびら（似た遊びのまとまり）。遊びを足したら、どれか1つに id を入れる。入れ忘れた遊びは、さいごの とびらに出る（test/tobira.js が見る）
//             e＝とびらに付ける印（みんなで の3つの顔。ほかの とびらを開けていても、いっしょに遊べる所が分かるように）
//   ASOBI … 何人で・何を使って遊べるか。m: 'vs' 同時に 対戦 ｜ 'co' 同時に 協力 ｜ 'jun' 順番に。無い遊びは 1人用。u＝[使う物, 言葉] の並び。使う物: one 1台を みんなで ／ each 1人1台 ／ pad 1台と コントローラー
//   印が付くのは「いっしょに 同時に 遊べる物」だけ。順番に遊ぶ物は、説明の札にだけ書く
(function (root) {
  'use strict';
  var WAKE = [
    { k: 'minna', n: 'みんなで', e: 'nin', c: '#ff7fb0', d: '#8c1d4f', ids: ['picnic', 'race', 'rhythm'] },
    { k: 'sekai', n: '世界《せかい》りょこう', c: '#57c4ff', d: '#0f4c81', ids: ['nihon', 'sekai', 'umi', 'kusa', 'hosi', 'kazan'] },
    { k: 'shima', n: '島《しま》と 空《そら》', c: '#6fd06a', d: '#1f5f2a', ids: ['shima', 'shima2', 'shima3', 'shima4', 'sora', 'yuki'] },
    { k: 'waza', n: 'ねらって リズム', c: '#ffb13d', d: '#7a3d00', ids: ['bowl', 'golf', 'beat', 'dash'] },
    { k: 'machi', n: '町《まち》と パズル', c: '#b79bff', d: '#46268f', ids: ['cook', 'rail', 'koro', 'paint', 'dig', 'machi'] },
    { k: 'yubi', n: 'ゆびで なぞる', c: '#ffe066', d: '#6b5200', ids: ['ten', 'musubi', 'meiro'] }   // 5・6さいだけ（あそぶページの opt.more で来る）
  ];
  var JUN = { m: 'jun', u: [['one', '1〜4人《にん》で 順番《じゅんばん》に']] };
  var ASOBI = {
    picnic: { m: 'co', u: [['one', '1台《だい》を 2〜4人《にん》で'], ['each', '1人《ひとり》 1台《だい》ずつ']] },
    race: { m: 'vs', big: 1, u: [['pad', 'コントローラーで 2〜4人《にん》'], ['each', '1人《ひとり》 1台《だい》ずつで 2人《ふたり》']] },
    rhythm: { m: 'vs', u: [['one', '1台《だい》を 2〜4人《にん》で']] },
    bowl: JUN, golf: JUN, beat: JUN, dash: JUN, cook: JUN, rail: JUN, koro: JUN, paint: JUN, dig: JUN
  };
  // ---- 印の絵 ----
  function kao(x, y, c) { return '<g transform="translate(' + x + ' ' + y + ')"><rect width="17" height="17" rx="4" fill="' + c + '" stroke="#2b2340" stroke-width="2.4"/><rect x="4" y="6" width="2.8" height="4.6" rx="1.2" fill="#2b2340"/><rect x="10.2" y="6" width="2.8" height="4.6" rx="1.2" fill="#2b2340"/></g>'; }
  function ita(x, w, h, s) { return '<rect x="' + x + '" y="' + (30 - h) / 2 + '" width="' + w + '" height="' + h + '" rx="3.5" fill="#2b2340"/><rect x="' + (x + 3) + '" y="' + ((30 - h) / 2 + 3) + '" width="' + (w - 6) + '" height="' + (h - 6) + '" rx="1.5" fill="' + (s || '#8fe0ff') + '"/>'; }
  var E = {
    vs: ['0 0 58 30', kao(1, 7, '#ff6b57') + kao(40, 7, '#58a8ff') + '<path d="M31 1 21 17h7l-3 12 12-17h-7z" fill="#ffe14d" stroke="#2b2340" stroke-width="2.2" stroke-linejoin="round"/>'],
    co: ['0 0 58 30', kao(6, 11, '#ffb13d') + kao(35, 11, '#6fd06a') + '<path d="M23 21h12" stroke="#2b2340" stroke-width="7"/><path d="M24 21h10" stroke="#ffd9b3" stroke-width="3.4"/><path d="M29 14 22 7.500a4 4 0 0 1 7-4.500 4 4 0 0 1 7 4.500z" fill="#ff4f6d" stroke="#2b2340" stroke-width="2" stroke-linejoin="round"/>'],
    nin: ['0 0 58 30', kao(1, 11, '#ff6b57') + kao(40, 11, '#58a8ff') + kao(20.5, 5, '#ffe14d')],
    one: ['0 0 40 30', ita(1, 38, 28)],
    each: ['0 0 52 30', ita(1, 23, 27) + ita(28, 23, 27, '#ffc2dc')],
    pad: ['0 0 58 30', ita(1, 30, 24) + '<path d="M38 11h13c4 0 6 5 6 10 0 4-4 5-6 2l-2-3h-9l-2 3c-2 3-6 2-6-2 0-5 2-10 6-10z" fill="#ff8a1f" stroke="#2b2340" stroke-width="2.200"/><path d="M38 14v5M35.500 16.500h5" stroke="#fff" stroke-width="1.800"/><circle cx="51" cy="16.500" r="1.800" fill="#fff"/>']
  };
  function svg(k) { return '<svg viewBox="' + E[k][0] + '" aria-hidden="true">' + E[k][1] + '</svg>'; }
  var NA = { vs: '同時《どうじ》に 対戦《たいせん》', co: '同時《どうじ》に 協力《きょうりょく》' }, MI = { vs: '対戦《たいせん》', co: '協力《きょうりょく》' };
  // 5・6さいは、人数を選ぶ遊び（1台を みんなで）が出ない。big＝5・6さいでは 1人だけで始まる遊び（レース）
  function of(id, small) { var a = ASOBI[id]; if (!a || small && a.big) return null; var u = small ? a.u.filter(function (x) { return x[0] !== 'one'; }) : a.u; return u.length ? { m: a.m, u: u } : null; }
  function mark(id, small) { var a = of(id, small); return a && MI[a.m] ? '<i class="to-m ' + a.m + '">' + svg(a.m) + '<em>' + MI[a.m] + '</em></i>' : ''; }
  // 説明の札に出す行。1人用は 空
  function row(id, small) { var a = of(id, small); return a ? '<div class="to-a">' + (NA[a.m] ? '<i class="to-m ' + a.m + '">' + svg(a.m) + '<em>' + NA[a.m] + '</em></i>' : '') + a.u.map(function (x) { return '<i class="to-u">' + svg(x[0]) + '<em>' + x[1] + '</em></i>'; }).join('') + '</div>' : ''; }
  // 一覧 l（{ id, … }）を とびらに分ける。中身の無い とびらは出さない
  function wake(l) {
    var left = l.slice(), r = WAKE.map(function (w) { return { k: w.k, n: w.n, c: w.c, d: w.d, e: w.e ? svg(w.e) : '', l: w.ids.map(function (id) { var g = left.filter(function (x) { return x.id === id; })[0]; if (g) left.splice(left.indexOf(g), 1); return g; }).filter(Boolean) }; }).filter(function (w) { return w.l.length; });
    if (left.length) { if (r.length) r[r.length - 1].l = r[r.length - 1].l.concat(left); else r.push({ k: 'hoka', n: 'ほか', c: '#cfc8ee', d: '#3b2f77', l: left }); } return r;
  }
  root.Tobira = { WAKE: WAKE, ASOBI: ASOBI, of: of, mark: mark, row: row, wake: wake }; if (typeof module !== 'undefined') module.exports = root.Tobira;
})(typeof window === 'undefined' ? globalThis : window);
