// 中ボスの点検（画面なし）：node asobu/test/chuboss.js　town.json の mid の中身・遊びの答え・勝ちやすさ・記録。画面で通すのは test/chu_play.js
var fs = require('fs'), path = require('path'), D = path.join(__dirname, '..'), J = function (f) { return JSON.parse(fs.readFileSync(path.join(D, 'data', f), 'utf8')); }, R = J('rules.json'), A = J('town.json'), F = J('field.json'), G = require('../js/engine.js'), Chu = require('../js/chuboss.js'), C = require('../js/core.js').make(R, G, A, require('../js/kyouka.js')), Q = require('../js/quiz.js'), bad = 0;
function ng() { bad++; console.log.apply(console, ['NG'].concat([].slice.call(arguments))); }
function pic(p, T) { if (!fs.existsSync(D + '/img/' + p + '.webp')) ng(T, '絵が無い', p); }
var CH = [A.tale.one].concat(A.tale.list), n = 0;
var put = function (s, w, k, m) { s.clear = w || k ? 8 : m.after; if (w) s.tale = { w: w, i: k ? 3 : m.after, on: false, n: 0 }; if (k) { s.chu = {}; s.chu[w] = k; } };   // k体目（0から）の中ボスに会える記録にする
[[1, 1], ['1', 1], [true, 1], [7, 1], [2, 2], [3, 3], [0, 0], [undefined, 0]].forEach(function (v) { if (C.chuN({ chu: { 2: v[0] } }, 2) !== v[1]) ng('勝った数の読み方', JSON.stringify(v)); });   // 古い形の記録
CH.forEach(function (c, w) { C.mids(w).forEach(function (m, k) {
  var T = (w + 1) + '章' + (k + 1); n++;
  if (R.boss.order.indexOf(m.id) >= 0) ng(T, '大ボスは使えない'); if (R.wild.legend.list.some(function (x) { return x.id === m.id; }) || R.egg.list.some(function (x) { return x.id === m.id && x.legend; })) ng(T, '伝説の子の id は使えない（絵だけなら art）', m.id); var ar = m.art || m.id; if (C.isBoss(m.id)) ng(T, 'もとの子は、ボスでない子にする', m.id); if (/^k|isonade/.test(ar)) pic('kid/' + ar + '_3_foe', T); else if (!fs.existsSync(path.join(D, '../game/enemy', ar + '_wild_idle.webp'))) ng(T, '絵が無い', m.id);
  if (F.ev.some(function (e) { return e.at[0] === m.at[0] && e.at[1] === m.at[1]; }) || /[T#~]/.test(F.rows[m.at[1]][m.at[0]])) ng(T, '立つ所', m.at.join());
  F.ev.forEach(function (e) { if (Math.abs(e.at[0] - m.at[0]) < 2 && e.at[1] <= m.at[1] && m.at[1] - e.at[1] < 3) ng(T, '絵が重なって、押しまちがえる', e.id, e.at.join()); });   // 中ボスの絵は 横3・たて3ますぶん
  CH.forEach(function (d, v) { if (v === w || v > w && w >= R.chu.lateFrom) (d.asks || []).forEach(function (q) { [q, q.small].forEach(function (z) { if (z && z.at && Math.abs(z.at[0] - m.at[0]) < 2 && z.at[1] <= m.at[1] && m.at[1] - z.at[1] < 3) ng(T, (v + 1) + '章の探し物と重なる', z.at.join()); }); }); });
  if (k ? !(m.lv > (k > 1 ? c.mid2[k - 2].lv : 3) && m.lv < 10) : w ? m.after < 0 || m.after > 3 : m.after < 1 || m.after > C.last) ng(T, 'after', m.after, m.lv); if (C.mids(w).some(function (o) { return o !== m && Math.abs(o.at[0] - m.at[0]) + Math.abs(o.at[1] - m.at[1]) < 3; })) ng(T, '立つ所が近い');
  if (Chu.kinds.indexOf(m.play.k) < 0 || m.play.l.length !== 2 || m.ok.length !== 2) ng(T, '遊び', m.play.k); pic(m.play.bg, T);
  m.say.concat(m.win).forEach(function (l) { l.forEach(function (x) { if (x.length > 16) ng(T, 'せりふが長い', x); }); }); m.e.forEach(function (e) { pic(e.bg, T); e.ac.forEach(function (a) { if (a.i) pic(a.i, T); }); e.say.forEach(function (x) { if (x.length > 16) ng(T, '話が長い', x); }); });
  m.play.l.forEach(function (r) {
    if (r.bg) pic(r.bg, T);
    if (m.play.k === 'jun') { var a = r.l.concat(r.x).map(function (x) { pic(x[0], T); return x[1]; }); if (a.length !== 6 || new Set(a).size !== 6) ng(T, '石は6つ', a.join()); }
    if (m.play.k === 'muki') { var o = Chu.road(r); if (!o) ng(T, '船が岩に当たる', r.go.join('')); else if (Math.abs(o[o.length - 1][0] - o[0][0]) !== 4) ng(T, '端まで行かない'); }
    if (m.play.k === 'hoshi') { if (r.li.some(function (l) { return !r.st[l[0]] || !r.st[l[1]]; })) ng(T, '線'); r.st.forEach(function (a, i) { r.st.slice(i + 1).forEach(function (b) { if (Math.abs(a[0] - b[0]) < 13 && Math.abs(a[1] - b[1]) < 20) ng(T, '星が近い', a, b); }); }); }
    if (m.play.k === 'kazu') [r, Object.assign({}, r, r.s || {})].forEach(function (z) { pic(z.it, T); if (z.o.length !== 4 || new Set(z.o).size !== 4 || !(z.on <= z.all)) ng(T, '数の4つ', z.q); });
    if (m.play.k === 'tokei') [r, Object.assign({}, r, r.s || {})].forEach(function (z) { if (z.to[1] % 30 || z.at[1] !== 0 && !z.to[1] || z.at.join() === z.to.join() || z.q.indexOf(z.to[0] + '時' + (z.to[1] ? '半' : 'に')) < 0) ng(T, '時刻', z.q); });
    if (m.play.k === 'ate') { pic(r.pic, T); r.l.forEach(function (q) { if (q.o.length !== 4 || new Set(q.o.map(function (x) { return x[1]; })).size !== 4) ng(T, '4つから選ぶ', q.q); q.o.forEach(function (x) { pic(x[0], T); }); if (q.h.indexOf(q.o[0][1]) >= 0) ng(T, 'ヒントに答え', q.h); }); }
  });
  // 勝ちやすさ：その章のはじめのころの強さで、ほんとうの戦い方で。p＝問題に正解する割合、z＝わざの遊びを1回もまちがえない割合
  var out = [0.5, 0.75, 0.95].map(function (p) {
    var win = 0, turn = 0, N = 200; for (var i = 0; i < N; i++) {
      var s = C.newSave(1000 + i), r = G.rng(i * 7 + 3), f = ['p1', 'p2', 'p3'][i % 3]; s.friend = f; s.friends = [f]; C.setMath(s, 2, 1); Object.assign(s.hero, { lv: (w ? w * R.learn.lvPerStep : 0) + (k ? m.lv : w ? 2 : 5), won: w }); put(s, w, k, m); for (var b = 0; b < 12; b++) s.beaten['x' + b] = 1; s.beaten.x0 = 9; C.heal(s);
      var B = C.midBattle(s); if (!B) { ng(T, '会えない'); break; }
      while (!B.over && B.turn < 60) {
        if (C.midDue(B)) { var h = B.enemy.hp; C.midHit(B, r() < p); if (B.enemy.hp < 1 || B.enemy.hp >= h && h > 1) ng(T, 'わざで へるHP'); }
        var st = C.askStep(s, B), x = Q.make(st, r), ok = r() < p; C.quizDone(s, B, 0, { step: st, k: x.k, right: ok, sec: 5 }, true, 'd1'); var hm = C.movesOf(s, 'hero').filter(function (v) { return C.cost(s, 'hero', v) <= B.hero.mp; }).sort(function (a, b) { return b.pow - a.pow; });
        C.step(B, { hero: hm[0].id, friend: C.autoFriend(s, B), miss: !ok, guard: r() < 0.3 ? 'dodge' : 'aabbbcd'[Math.floor(r() * 7)], just: r() < 0.3 }, C.nextSeed(s));
      }
      if (B.over === 'win') { win++; var c0 = s.coin, g = C.win(s, 0, m.id, true, B); if (!s.chu || s.chu[w] !== k + 1 || C.mid(s)) ng(T, '勝った記録'); if (s.coin - c0 !== g.coin) ng(T, 'コインの表示', s.coin - c0, g.coin); if (B.mid.g !== 2) ng(T, 'わざが2回出ない', B.mid.g); } turn += B.turn + 1;
    } return [p, win / N, turn / N];
  });
  [[19, 200], [w * 10 + 10, 999]].forEach(function (z) {   // 強すぎる時も、一撃で終わらず、わざが2回出る
    var s = C.newSave(5), h; s.friend = 'p1'; s.friends = ['p1']; C.setMath(s, 2, 1); Object.assign(s.hero, { lv: k ? Math.max(z[1], w * 10 + m.lv) : z[1], won: w }); put(s, w, k, m); var B = C.midBattle(s); B.hero.s.atk = B.hero.s.mag = 9999; C.midHit(B, true); C.quizDone(s, B, 0, { step: 1, k: 'x', right: true, sec: 5 }, true, 'd1'); C.step(B, { hero: 'tap', friend: 'tap', guard: 'b' }, 3); if (B.over || !C.midDue(B)) ng(T, '一撃で終わる', B.enemy.hp); h = B.enemy.hp; if (!C.midHit(B, false) || B.enemy.hp >= h) ng(T, '2回目で へらない');
  });
  (function () { var s = C.newSave(5); s.friend = 'p1'; s.friends = ['p1']; Object.assign(s.hero, { lv: w * 10 + 10, won: w }); put(s, w, k, m); var B = C.midBattle(s), h = Math.round(B.enemy.s.hp * R.chu.hold); if (G.foeLeft(R, B, B.enemy.hp, 99999) !== h || G.foeLeft(R, B, h - 1, 5) !== h - 1) ng(T, '止まるHP'); B.mid.g = 2; if (G.foeLeft(R, B, h, 99999) !== 0) ng(T, '2回すんだ後は倒せる'); })();
  console.log(T, m.n, out.map(function (o) { return '正解' + o[0] * 100 + '%→勝ち' + Math.round(o[1] * 100) + '%・' + o[2].toFixed(1) + '手番'; }).join('　')); if (out[2][1] < 0.95 || out[1][1] < 0.8) ng(T, '勝ちにくい');
}); });
// 順番：前からの記録（s.chu の 1）は1体目に勝った印。次はレベルが来てから。勝った後すぐは続けて出ない。3体で終わり
(function () { var w = 2, L = C.mids(w), s = C.newSave(9); Object.assign(s.hero, { lv: w * 10 + 9, won: w }); s.friend = 'p1'; s.friends = ['p1']; put(s, w, 0, L[0]); s.chu = {}; s.chu[w] = 1; if (C.mid(s) !== L[1]) ng('前からの記録で2体目が出ない'); s.hero.lv = w * 10 + L[1].lv - 1; if (C.mid(s)) ng('レベルの前に出る'); s.hero.lv = w * 10 + 9;
  var B = C.midBattle(s); B.over = 'win'; B.ask = B.turn + 1; C.win(s, 0, L[1].id, true, B); if (s.chu[w] !== 2 || C.mid(s)) ng('続けて出る'); var c0 = s.coin; C.win(s, 0, L[1].id, true, B); if (s.chu[w] !== 2) ng('2回数える'); s.solve = (s.solve || 0) + R.chu.rest; if (C.mid(s) !== L[2]) ng('3体目が出ない'); s.chu[w] = 3; if (C.mid(s)) ng('4体目'); var o = C.midBattle(s); if (o) ng('無いのに戦う'); if (C.midOf({ mid: { w: w, g: 0 } }) !== L[0]) ng('前からの途中の戦い'); })();
// 追って来る子：終わった章でまだ戦っていない中ボスが、いまの章に順に出る（1つの章に R.chu.late の数だけ）
(function () {
  var w = 5, L = C.mids(w), V = R.chu, s = C.newSave(9), set = function (lv) { s.hero.lv = w * 10 + lv; }, go = function () { s.solve = (s.solve || 0) + V.rest; }, kit = function () { return C.midKey(s); }, win = function (T) { var x = C.midX(s), B = x && C.midBattle(s); if (!B) return ng(T, '会えない'); if (C.midOf(B) !== x.m) ng(T, '戦いの中身'); var k0 = x.i, v = x.w; B.over = 'win'; B.ask = B.turn + 1; C.win(s, 0, x.m.id, true, B); if (s.chu[v] !== k0 + 1) ng(T, '勝った印'); if (C.mid(s)) ng(T, '続けて出る'); return x; };
  Object.assign(s.hero, { won: w }); s.friend = 'p1'; s.friends = ['p1']; s.clear = 8; s.tale = { w: w, i: 0, on: false, n: 0 }; s.chu = { 2: 1, 3: 3, 4: 2 };
  set(V.late[0] - 1); if (C.mid(s)) ng('追う子', 'レベルの前に出る'); set(V.late[0]); var x = C.midX(s); if (!x || x.w !== 2 || x.i !== 1 || !x.late) return ng('追う子', '3章の2体目が出ない', JSON.stringify(x && [x.w, x.i])); if (kit() !== '2_1o5') ng('追う子', '印', kit());
  win('追う1'); s.tale.i = 3; if (C.mid(s)) ng('追う子', 'すぐ後に この章の子が出る'); go(); if (C.mid(s) !== L[0]) ng('追う子', 'この章の子が先'); win('この章1'); go(); if (C.mid(s)) ng('追う子', '2体目がレベルの前'); set(5); win('この章2'); go(); if (C.mid(s)) ng('追う子', '3体目がレベルの前'); set(V.late[1]); x = win('追う2'); if (!x || x.w !== 2 || x.i !== 2) ng('追う子', '3章の3体目'); go(); if (C.mid(s)) ng('追う子', '1つの章に多すぎる'); set(9); win('この章3'); go(); if (C.mid(s)) ng('追う子', '終わらない');
  s.hero.won = w = 6; s.tale = { w: 6, i: 0, on: false, n: 0 }; set(2); x = C.midX(s); if (!x || x.w !== 4 || x.i !== 2) ng('追う子', '次の章で5章の3体目'); if (s.chu[3] !== 3) ng('追う子', '前の印が変わった');
  // 章が変わっても、前の勝ちから chu.rest 問は出ない
  s.hero.won = w = 7; s.hero.lv = 73; s.tale = { w: 7, i: 3, on: false, n: 0 }; s.solve = 500; [0, V.rest - 1, V.rest].forEach(function (d) { s.chuq = 500 - d; if (!!C.mid(s) !== (d === V.rest)) ng('追う子', '章をまたいだ間', d); });
  // 章ごとの記録を持てない形の s.chu でも、勝った印が付く。late の無い前のルールでも止まらない
  [1, true, '1', []].forEach(function (v) { s.chu = v; s.chuq = s.chul = null; s.tale.i = 0; var x = C.midX(s), B = C.midBattle(s); B.over = 'win'; B.ask = B.turn + 1; C.win(s, 0, x.m.id, true, B); if (!s.chu || s.chu[2] !== 1) ng('追う子', 'おかしな記録', JSON.stringify(v)); });
  s.chuq = s.chul = null; var V0 = V.late; delete V.late; if (C.mid(s)) ng('追う子', '前のルール'); V.late = V0;
  s = C.newSave(9); s.hero.won = 2; s.hero.lv = 29; s.tale = { w: 2, i: 0, on: false, n: 0 }; if (C.mid(s)) ng('追う子', '1・2章の子は追って来ない');
})();
var s = C.newSave(1); s.hero.won = 10; s.clear = 8; if (C.mid(s)) ng('最後の章の後に出る'); console.log('中ボス', n, bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
