// 指を のせる所の絵（本人 2027-01-01「どの指でどれを押すとかの参考の絵や文字」「ピアノに詳しくないので わかりやすいように」）。Y＝{ r: {音: 指}, l: {…} }（Kyoku.yubi）、W＝[[左はしのド, 'r'|'l'], …]（出ている大きい鍵盤）
// 指の番号＝親指1・人さし指2・中指3・薬指4・小指5（左手も右手も同じ）。どの指で弾いたかは音では分からないので、合否には使わない
(function (g) {
  'use strict';
  var COL = { r: '#e0660a', l: '#2f7fd0' }, INK = '#4a3a28', NO = [[43, 163], [97, 66], [158, 61], [217, 68], [269, 118]];
  function T(x, y, z, t, c) { return '<text x="' + x + '" y="' + y + '" font-size="' + z + '" font-weight="800" text-anchor="middle" fill="' + (c || '#33291c') + '">' + t + '</text>'; }
  // 上から見た手の甲の絵（te.webp＝右手。左手は裏返す）。絵の中の指先は左から 38・98・158・218・278＝幅60の白い鍵5つの まん中。NO＝番号を置く所（つめの すぐ下）。x＝親指（右手）か小指（左手）の鍵の左はし、手は動かさない
  function hand(h, x, y) {
    return '<image href="te.webp" width="292" height="382" preserveAspectRatio="none" transform="translate(' + (h === 'r' ? x - 8 : x + 308) + ' ' + y + ')' + (h === 'l' ? ' scale(-1 1)' : '') + '"/>' + NO.map(function (p, i) { return '<g transform="translate(' + (h === 'r' ? x - 8 + p[0] : x + 308 - p[0]) + ' ' + (y + p[1]) + ')"><circle r="19" fill="#fff" stroke="' + COL[h] + '" stroke-width="4"/>' + T(0, 10, 29, i + 1, COL[h]) + '</g>'; }).join('');
  }
  function one(q, Y, x) { var h = q[1], K = g.Kyoku, x0 = K.white(q[0]), o = '', m, low = Math.min.apply(null, Object.keys(Y[h]).map(Number));
    for (m = q[0]; m <= q[0] + 12; m++) if (!K.kuro(m)) o += '<rect x="' + (x + (K.white(m) - x0) * 60) + '" y="44" width="60" height="312" rx="6" fill="' + (Y[h][m] ? h === 'r' ? '#fff0dd' : '#e2eefb' : '#fff') + '" stroke="' + INK + '" stroke-width="4"/>' + T(x + (K.white(m) - x0) * 60 + 30, 32, 26, K.name(m));
    for (m = q[0]; m <= q[0] + 12; m++) if (K.kuro(m)) o += '<rect x="' + (x + (K.white(m) - x0) * 60 + 42) + '" y="44" width="36" height="118" rx="4" fill="#33291c"/>';
    return '<g data-te1="' + h + '">' + o + hand(h, x + (K.white(low) - x0) * 60, 168) + T(x + 420, 430, 46, h === 'r' ? 'みぎて' : 'ひだりて', COL[h]) + '</g>'; }
  // はじめに見せる絵
  function oku(W, Y) { var L = W.filter(function (q) { return Y[q[1]]; }), w = L.length * 560 + 250; if (!L.length) return '';
    return '<svg viewBox="0 0 ' + w + ' 540" preserveAspectRatio="xMidYMax meet" aria-hidden="true">' + L.map(function (q, i) { return one(q, Y, 20 + i * 560); }).join('') + ['おやゆび', 'ひとさしゆび', 'なかゆび', 'くすりゆび', 'こゆび'].map(function (t, i) { return '<circle cx="' + (w - 222) + '" cy="' + (84 + i * 84) + '" r="25" fill="' + INK + '"/>' + T(w - 222, 95 + i * 84, 31, i + 1, '#fff') + '<text x="' + (w - 186) + '" y="' + (94 + i * 84) + '" font-size="27" font-weight="700" fill="#33291c">' + t + '</text>'; }).join('') + '</svg>'; }
  // 大きい鍵盤の上の番号。on＝光らせる音（index.html の mark1 が、光る鍵と いっしょに変える）
  function ban(lo, h, Y) { var K = g.Kyoku; return Object.keys(Y[h] || {}).map(Number).filter(function (m) { return m >= lo && m <= lo + 12; }).map(function (m) { var x = (K.white(m) - K.white(lo)) * 60 + 33; return '<g class="yb" data-y="' + m + '" data-f="' + Y[h][m] + '" transform="translate(' + x + ' 122)"><circle r="17" fill="#fff" stroke="' + COL[h] + '" stroke-width="3"' + (Y.sui[h + m] ? ' stroke-dasharray="6 4"' : '') + '/><text y="8" font-size="23" font-weight="800" text-anchor="middle" fill="' + COL[h] + '">' + Y[h][m] + '</text></g>'; }).join(''); }
  function hikaru(e, on, h) { if (e.dataset.on === String(on)) return; e.dataset.on = on; e.firstChild.setAttribute('fill', on ? COL[h] : '#fff'); e.firstChild.setAttribute('stroke', on ? '#fff' : COL[h]); e.lastChild.setAttribute('fill', on ? '#fff' : COL[h]); }
  g.Yubi = { oku: oku, ban: ban, hikaru: hikaru };
})(window);
