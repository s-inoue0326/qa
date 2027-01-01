// node asobu/test/test.js … 文の決まり（1行の字数・行数。漢字のふりがなは ruby.js）と、最初からボスまでの通し遊びを自動で試す
var fs = require('fs'), P = __dirname + '/../', J = function (f) { return JSON.parse(fs.readFileSync(P + f, 'utf8')); };
var R = J('data/rules.json'), A = J('data/town.json'), art = J('data/art.json'), G = require('../js/engine.js'), C = require('../js/core.js').make(R, G, A, require('../js/kyouka.js')), bad = 0;
function ng(m) { bad++; console.log('NG', m); }
var Ruby = require('../js/ruby.js'), KAN = { test: function (t) { var m = []; Ruby.parse(t, m); return m.length > 0; } };   // ふりがなの表で読めない漢字があるか
A.story.intro.concat(A.story.intros).forEach(function (x) { if (!fs.existsSync(P + 'img/story/' + x.pic + '.webp')) ng('お話の絵 ' + x.pic); });
Object.keys(A.story).forEach(function (k) { A.story[k].map(function (p) { return p.say || p; }).forEach(function (p) { if (p.length > R.text.maxLines) ng('行数 ' + k + p); p.forEach(function (l) { if (l.length > R.text.maxChars || KAN.test(l)) ng('文 ' + k + ' ' + l); }); }); });
if (/localStorage|sessionStorage|qa_/.test(fs.readFileSync(P + 'js/ui.js', 'utf8'))) ng('localStorage');
var vs = fs.readFileSync(P + 'index.html', 'utf8').match(/"js\/\w+\.js\?v=\d+/g).concat(fs.readFileSync(P + 'js/ui.js', 'utf8').match(/ V = '\?v=\d+/)).map(function (x) { return x.match(/\d+$/)[0]; }); if (vs.some(function (v) { return v !== vs[0]; })) ng('版の数字が そろっていない ' + vs);
// ずかん：番号は62ひき分が1つずつ、絵のある子には説明、文の決まり、影と会った子の数、ひらがなでも さがせる
(function () {
  var D = J('data/dex.json'), ids = R.monsters.concat(A.starters).map(function (m) { return m.id; }), s = C.newSave(1);
  if (D.order.slice().sort().join() !== ids.sort().join()) ng('ずかんの番号'); Object.keys(D.ev).forEach(function (k) { if (ids.indexOf(k.slice(0, -2)) < 0 || D.ev[k].length > R.text.maxLines || D.ev[k].some(function (l) { return l.length > R.text.maxChars; })) ng('進化した後の説明 ' + k); }); Object.keys(D.txt).forEach(function (k) { if (ids.indexOf(k) < 0 || D.txt[k].length > R.text.maxLines) ng('ずかんの説明 ' + k); D.txt[k].forEach(function (l) { if (l.length > R.text.maxChars || KAN.test(l)) ng('文 ' + l); }); });
  C.dex(s, D).forEach(function (d) { if (d.art && !d.txt.length) ng('ずかんの説明がない ' + d.id); if (d.art) ['smile', 'wild'].forEach(function (k) { if (!d.pet && !d.egg && !fs.existsSync(P + art.monster[k].replace('{id}', d.id))) ng('絵がない ' + d.id); }); if (R.beats[d.weak] !== d.m.type) ng('よわい いろ ' + d.id); });
  var n = function () { return C.dex(s, D).filter(function (d) { return d.st; }).length; }; if (n() !== 4) ng('はじめのずかん'); s.met.e01 = 1; s.beaten.e02 = 1; if (n() !== 6) ng('会ったずかん');
  var f = function (q) { return C.dexFind(C.dex(s, D), q).map(function (d) { return d.id; }).join(); }; if (f('こう') !== 'e01' || f('ルーバ') !== '' || f('').split(',').length !== ids.length) ng('ずかんで さがす');
})();
// 設計図（見本をまねるだけ）：どの段も作れて、かくれたブロックが無い。順に置けば必ずできる。途中の家は、どんな形でも置いた分を残して続けられる。段の上がり下がり
(function () {
  var PL = require('../js/build.js'), rnd = G.rng(7), P0 = R.plan, L = P0.levels.map(function (l) { return [l.n, l.h]; }), K = function (l) { return l.map(String).sort().join(' '); }, uki = function (l) { return l.some(function (c) { return c[2] && K(l).indexOf([c[0], c[1], c[2] - 1].join()) < 0; }) || l.some(function (c) { return c[0] < 0 || c[0] > 3 || c[1] < 0 || c[1] > 3 || c[2] > 4; }) || new Set(l.map(String)).size !== l.length; };
  if (P0.coin.length !== P0.levels.length) ng('設計図のコイン'); if (P0.levels.some(function (l, i) { return i && (l.n <= P0.levels[i - 1].n || l.h < P0.levels[i - 1].h); })) ng('段が進むほど、見本が大きくなる');
  R.monsters.forEach(function (m) { P0.more.forEach(function (x) { [2, 3, 4].forEach(function (h) { var n = R.tiers[m.tier].home; n = n > P0.maxHome ? n : Math.min(P0.maxHome, n + x); if (!L.some(function (l) { return l[0] === n && l[1] === h; })) L.push([n, h]); }); }); });
  L.forEach(function (l) { for (var i = 0; i < 40; i++) { var p = PL.make(rnd, l[0], l[1]), o = [], c; if (!p) return ng('設計図が作れない ' + l); if (p.cells.length !== l[0] || !PL.clear(p.cells) || uki(p.cells)) ng('設計図の形 ' + l); if (l[0] < 14 && Math.max.apply(null, p.cells.map(function (c) { return c[2]; })) >= Math.max(l[1], Math.ceil(l[0] / 9) + 1)) ng('設計図の高さ ' + l);
    while ((c = PL.next(p, o)) && o.length < 99) { if (c[2] !== o.filter(function (d) { return d[0] === c[0] && d[1] === c[1]; }).length) ng('次の所が うく'); o.push(c); } if (K(o) !== K(p.cells)) ng('順に置いても できない');
    var half = o.slice(0, 1 + i % l[0]), q = PL.fit(rnd, p, half, 0); if (q !== p) ng('途中の見本が 替わった'); q = PL.fit(rnd, { kind: 'turn', n: p.n, cells: p.cells, fix: [] }, PL.rot(half, i % 4), 0); if (K(q.cells) !== K(PL.rot(p.cells, i % 4)) && !(q.cells.length === p.n && PL.rot(half, i % 4).every(function (c) { return PL.can(q, c); }))) ng('向きちがいの続き');
  } });
  for (var i = 0; i < 300; i++) { var l = [], n = 1 + i % 20, h = {}; while (l.length < n) { var x = Math.floor(rnd() * 4), y = Math.floor(rnd() * 4), k = x + ',' + y; if ((h[k] || 0) < 5) { l.push([x, y, h[k] || 0]); h[k] = (h[k] || 0) + 1; } } var N = Math.max(6 + i % 8, n), q = PL.fit(rnd, i % 3 ? null : PL.make(rnd, N, 4), l, N); if (q.kind !== 'see' || q.cells.length !== N || uki(q.cells) || !l.every(function (c) { return PL.can(q, c); })) ng('自由の家の続き ' + JSON.stringify(l)); }
  var s = C.newSave(1); C.planDone(s, 0, 4, 'a', true); C.planDone(s, 1, 4, 'a', true); if (s.plan.lv !== 2) ng('段が上がらない'); C.planDone(s, 2, 6, 'a', true); if (s.plan.lv !== 2 || s.plan.ok !== 2) ng('2回まちがえたら、数えない'); var c0 = s.coin, t0 = s.tane; C.planDone(s, 0, 6, 'a', true); if (s.coin !== c0 || s.tane !== t0) ng('仕事のコインとブロックは1日3回まで'); C.planDone(s, 4, 6, 'a', false); if (s.plan.lv !== 1 || s.coin === c0) ng('段が下がらない');
})();
// 絵のファイルが全部あるか
var files = []; ['idle', 'attack', 'joy', 'guard', 'dodge', 'hit', 'ko', 'dance'].forEach(function (k) { if (!art.hero[k]) ng('主人公の絵 ' + k); });
// ガードの段階・回復の技・回復の石・漢字の言葉
(function () {
  var g = R.guard; if (!(g.a < g.b && g.b < g.c && g.c < g.d && g.d === 1)) ng('ガードの段階');
  var s = C.newSave(3); s.friend = 'p1'; s.friends = ['p1']; s.hero.lv = 20; var n = { a: 0, b: 0, w: 0 }, N = 2000;
  [['a', 'a'], ['b', 'b'], ['b', 'w', true]].forEach(function (x) { for (var i = 0; i < N; i++) { var B = C.startBattle(s, 0, 'e01', true); B.next = 'normal'; B.ask = B.turn + 1; B.enemy.hp = B.enemy.s.hp = 9999; C.step(B, { hero: 'tap', friend: 'hi1', guard: x[0], word: x[2] }, C.nextSeed(s)); if (B.log[0].filter(function (e) { return e[0] === 'enemy'; })[0][2] === 0) n[x[1]]++; } });
  if (Math.abs(n.a / N - g.lucky.a) > 0.05 || Math.abs(n.b / N - g.lucky.b) > 0.04 || Math.abs(n.w / N - g.lucky.b * g.lucky.word) > 0.05) ng('運のガード ' + JSON.stringify(n));
  var B = C.startBattle(s, 0, 'e01', true); B.hero.hp = 50; B.friend.hp = 20; B.hero.mp = 99; B.next = 'charge'; B.ask = B.turn + 1; C.step(B, { hero: 'm08', friend: 'hi1' }, 1); if (B.hero.hp !== 50 || B.friend.hp <= 20) ng('回復は弱っている1人');
  s.hurt = { hero: 30 }; if (!C.stoneHeal(s) || C.weary(s)) ng('石の1回目'); s.hurt = { hero: 30 }; if (C.stoneHeal(s) || C.stoneLeft(s) !== R.stone.need) ng('石は休む'); for (var i = 0; i < R.stone.need; i++) C.solved(s); if (!C.stoneHeal(s)) ng('石がもどる');
  // オート：4歩で出会い始める、体力が低い仲間を治す、倒せるなら安い技
  var hit = 0, z = { nodes: [0] }; s.hero.won = 0; for (i = 0; i < 1000; i++) if (C.meet(s, ':', 4, z, true)) hit++; if (Math.abs(hit / 1000 - R.meet.auto.rate) > 0.06 || C.meet(s, ':', 3, z, true) || C.meet(s, '=', 99, z, true)) ng('オートで出会う割合 ' + hit);
  // 会話の場面（data/kaiwa.json）：形・字数・絵・1日1話・コイン
  var KW = JSON.parse(fs.readFileSync(P + 'data/kaiwa.json', 'utf8')), FA = ['smile', 'sad', 'joy', 'wow'], kl = function (l, w) { if (l.length > R.text.maxLines) ng('会話：行が多い ' + w); l.forEach(function (x) { if (x.length > R.text.maxChars) ng('会話：長い ' + x); }); };
  KW.list.forEach(function (e) { ['std', 'sad', 'joy'].map(function (b) { return 'body_' + b; }).concat(['smile', 'smile_t', 'smile_b', 'sad', 'sad_t', 'sad_b', 'joy', 'wow'].map(function (h) { return 'head_' + h; })).forEach(function (x) { if (!fs.existsSync(P + 'img/kaiwa/' + e.who + '_' + x + '.webp')) ng('会話の絵 ' + e.who + '_' + x); });
    if (e.pick.length !== 3 || !e.think.length || e.think.length > 2) ng('会話：数 ' + e.id); e.see.forEach(function (x) { if (x[0] && FA.indexOf(x[0]) < 0) ng('会話：顔 ' + x[0]); kl(x.slice(1), e.id); }); if (!e.see.some(function (x) { return x[0]; })) ng('会話：相手が話さない ' + e.id); e.pick.forEach(function (x) { if (FA.indexOf(x.face) < 0) ng('会話：顔 ' + x.face); kl(x.re, e.id); kl(x.note, e.id); }); e.think.forEach(function (x) { kl(x.q, e.id); if (x.a.length !== 3) ng('会話：答えの数 ' + e.id); x.a.forEach(function (y) { kl(y[1], e.id); }); }); kl(e.yes, e.id); });
  KW.list.forEach(function (e) { var t = e.s; if (!t) return ng('会話：小さい子用が無い ' + e.id); [t.name, t.phrase, t.yes].concat(t.see.map(function (x) { return x[2]; }), t.pick.map(function (x) { return x[1]; }), t.pick.map(function (x) { return x[3]; })).forEach(function (x) { if (!/^[ぁ-んー 、。！？…]+$/.test(x) || x.length > 22) ng('会話：小さい子用の文 ' + x); }); t.see.concat(t.pick.map(function (x) { return [x[2], x[0]]; })).forEach(function (x) { if (x[0] && FA.indexOf(x[0]) < 0 || !x[1]) ng('会話：小さい子用の顔・絵 ' + e.id); }); });
  var ks = C.newSave(1), kd = [], kc = ks.coin; for (i = 1; i <= KW.list.length + 1; i++) { var ke = C.kaiwaNext(ks, KW.list, '2027-02-0' + i); kd.push(ke.id); if (!!C.kaiwaAsk(ks, '2027-02-0' + i) !== i > 1) ng('会話：前のひとこと'); if (i > 1) C.kaiwaTry(ks, i % 2); if (C.kaiwaDone(ks, ke, '2027-02-0' + i, KW.coin) !== KW.coin || C.kaiwaDone(ks, ke, '2027-02-0' + i, KW.coin) || !C.kaiwaOver(ks, '2027-02-0' + i) || C.kaiwaNext(ks, KW.list, '2027-02-0' + i) !== ke) ng('会話：1日1回'); }
  if (new Set(kd).size !== KW.list.length || kd[KW.list.length] !== kd[0] || ks.coin - kc !== KW.coin * i - KW.coin) ng('会話：順番とコイン ' + kd);
  B = C.startBattle(s, 0, 'e01', true); B.enemy.hp = 1; if (C.autoPick(s, B, 'hero') !== 'tap') ng('オート：安い技'); B.enemy.hp = 9999; if (C.autoPick(s, B, 'hero') === 'tap') ng('オート：強い技'); B.friend.hp = 1; if (!G.find(R.moves, C.autoPick(s, B, 'hero')).heal) ng('オート：回復');
  C.paceAdd(s, '2027-01-05', true, true); C.paceSec(s, '2027-01-05', true, 60); if (JSON.stringify(C.pace(s, 7)[0]) !== '{"n":1,"ok":1,"sec":60}') ng('オートの記録');
  var K = require('../js/kanji.js'), J = K.load(JSON.parse(fs.readFileSync(P + 'data/kanji.json', 'utf8'))), L = JSON.parse(fs.readFileSync(P + 'data/words.json', 'utf8')).list, KC = K.kana(JSON.parse(fs.readFileSync(P + 'data/kana.json', 'utf8'))).ch, W = K.words({ list: L }, J, KC), day = '2027-01-04';
  if (W.length !== L.length) ng('言葉に kanji.json・kana.json に無い字'); var hs = {}; W.forEach(function (w) { w.h.forEach(function (k) { hs[k] = 1; }); if (hs['|' + w.w]) ng('言葉が2つある ' + w.w); hs['|' + w.w] = 1; }); Object.keys(J).forEach(function (k) { if (!hs[k]) ng('言葉が無い漢字 ' + k); }); L.forEach(function (w) { if (!/^[^\[一-龥]*\[[ぁ-ゖー]+\][^\[一-龥]*$/.test(w[1]) || w[0].length > 4) ng('言葉の文 ' + w); });
  C.setKanji(s, 2, 0); s.hero.kan = {}; for (i = 0; i < 40; i++) if (C.kanjiWord(s, W, J, day)) ng('書いたことのない字の言葉'); C.setWord(s, 2); var got = 0; for (i = 0; i < 60; i++) { var w = C.kanjiWord(s, W, J, day); if (w) { got++; if (w.w.g > 2 || w.list.filter(function (a) { return a.first; }).length > 2) ng('言葉 ' + w.w.w); } if (i % 2) { var x = C.kanjiPick(s, J, day); C.kanjiDone(s, { g: 'ok', k: x.k, peek: true, sec: 3 }, day); } } C.setKanji(s, 3, 0); if (C.wordMode(s) !== 2) ng('学年を変えたら言葉の設定が消えた'); console.log('漢字の言葉 ' + W.length + '語、多めで60回中 ' + got + '回');
  // 字の苦手：くずれたら1文字の練習、安定したら言葉。手がかりのある子（2年の設定）が40日続けた時の出方
  (function () {
    var s = C.newSave(1), rnd = G.rng(4), hard = {}, D = {}, single = 0, okSingle = 0, words = 0, wk = 0, all = 0, noWord = {}; C.setKanji(s, 1, 0);
    for (var d = 0; d < 40; d++) { var dy = new Date(Date.UTC(2027, 0, 5 + d)).toISOString().slice(0, 10), last = null; for (var n = 0; n < 20; n++) {
      var q = C.writeNext(s, W, J, dy, last), g = function (k) { if (hard[k] == null) hard[k] = rnd() < 0.3 ? 0.35 : 0.9; hard[k] = Math.min(0.95, hard[k] + 0.02); var v = rnd(); return v < hard[k] ? 'ok' : v < hard[k] + (1 - hard[k]) / 2 ? 'rough' : 'miss'; };
      all++; if (q.kw) { words++; q.kw.w.h.forEach(function (k) { if (C.jiZ(s, k) >= 2) ng('苦手な字が言葉に出た ' + k); }); C.kanjiWordDone(s, { g: 'ok', sec: 9, list: q.kw.list.map(function (a) { return { k: a.x.k, kn: a.x.kn, g: a.x.kn ? 'ok' : g(a.x.k), peek: false, cue: a.cue, first: a.first }; }) }, dy); last = null; }
      else { single++; if (C.jiOk(s, q.x.k)) { okSingle++; noWord[q.x.k] = 1; } if (C.jiZ(s, q.x.k) >= 2) wk++; var nw = C.kanjiNew(s, q.x.k); C.kanjiDone(s, { g: g(q.x.k), k: q.x.k, peek: nw, sec: 5, cue: 0 }, dy); last = q.x.k; }
    } }
    console.log('書く物 ' + all + '回：言葉 ' + words + '、1文字 ' + single + '（うち苦手な字 ' + wk + '、安定したのに1文字 ' + okSingle + ' ' + Object.keys(noWord).join('') + '）、書いた字 ' + Object.keys(s.hero.kan).length + '、いま苦手 ' + C.jiWeak(s, J).filter(function (x) { return x.z >= 2; }).length);
    if (okSingle > all * 0.05) ng('安定した字が1文字のまま'); C.setWord(s, 0); for (n = 0; n < 50; n++) if (C.writeNext(s, W, J, dy, null).kw) ng('言葉を出さない設定');
    var p = s.hero.kan['一']; p.z = 0; p.b = 3; C.kanjiDone(s, { g: 'miss', raw: 'miss', best: 'rough', f: { t: 'short', i: 0 }, k: '一', peek: false, sec: 3 }, dy); if (p.z !== 2 || p.f !== 'short' || C.jiOk(s, '一')) ng('苦手の記録'); if (C.kanjiDone(s, { g: 'rough', raw: 'miss', miss: true, k: '一', peek: true, sec: 3 }, dy).rank !== 'c' || p.z !== 3) ng('なぞって直した字が、苦手に数えられていない');
  })();
  s.hero.kan = {}; var e = C.kanjiWordDone(s, { g: 'ok', sec: 9, list: [{ k: '学', g: 'ok', peek: false, cue: 0, first: true }, { k: '校', g: 'good', peek: false, cue: 0, first: false }] }, day); if (e.rank !== 'b' || !(e.exp > 0) || !s.hero.kan['校']) ng('言葉の記録');
})();
Object.keys(art.starters).forEach(function (k) { ['idle', 'attack', 'joy', 'ko'].forEach(function (p) { files.push(art.starters[k][p]); }); });
R.monsters.filter(function (m) { return m.art === 'done'; }).forEach(function (m) { ['wild', 'attack', 'smile', 'joy', 'ko'].concat(C.isBoss(m.id) ? ['intro'] : []).forEach(function (p) { files.push(art.monster[p].replace('{id}', m.id)); }); });
R.items.forEach(function (i) { if (!i.wait && i.id !== 'w0') files.push(art.item[i.k].replace('{id}', i.id)); });
R.tools.list.forEach(function (t) { if (t.name.length > R.text.maxChars) ng('道具の名前 ' + t.name); files.push(art.tool.replace('{art}', t.art)); });
var DR = new Function(fs.readFileSync(P + 'js/dress.js', 'utf8') + ';return Dress;')();
DR.OUTFITS.concat(DR.HAIRS).forEach(function (x) { if (x.n.length > R.text.maxChars) ng('きせかえの名前 ' + x.n); });
DR.OUTFITS.concat({ id: DR.BOY, boy: 1 }).forEach(function (w) { if (!w.boy && !DR.LEG[w.id]) ng('足の割合 ' + w.id); Object.keys(art.hero).forEach(function (k) { if (k !== '_' && typeof art.hero[k] === 'string') R.items.forEach(function (i) { if (i.k === 'w' && !i.wait && (w.boy || !i.add)) files.push(art.hero[k].replace('{o}', w.id).replace('{w}', i.id)); }); }); if (w.boy) return; var lay = w.id === 'yoroi'; ['weapon2', 'weapon3', 'weapon4', 'weapon5', 'punch'].forEach(function (k) { DR.HAIRS.forEach(function (h) { files.push('img/girl/' + (lay ? 'yoroi_layer' : w.id + '_' + h.id) + '_' + k + '.webp'); }); }); DR.HAIRS.forEach(function (h) { [art.girl.stand, art.girl.dance.src, 'img/girl/{c}_body.webp', 'img/girl/{c}_weapon.webp'].forEach(function (f) { files.push(f.replace('{c}', lay ? 'yoroi_layer' : w.id + '_' + h.id)); }); }); });
art.map.skins.concat('mono', 'ana').forEach(function (k) { files.push('img/map/' + k + '.webp', 'img/map/' + k + '.json'); }); Object.keys(art.people).forEach(function (k) { if (k !== '_') files.push(art.people[k].idle, art.people[k].joy); }); files.push();
files.forEach(function (f) { if (!fs.existsSync(P + f)) ng('絵がない ' + f); });

// 歩くマップ：形・文・進む順番（手前の出来事を終えるまで先へ行けず、終えれば必ず行ける）
(function () {
  var F = J('data/field.json'), M = require('../js/field.js').make(F), n = 0, near = function (e, st) { return M.blocksOf(e, st).some(function (p) { return ok(p, st); }); };
  F.rows.forEach(function (r, i) { if (r.length !== M.w) ng('マップの幅 ' + i); });
  var talks = []; F.ev.forEach(function (e) { (e.talk || []).forEach(function (p) { talks.push(p); }); if (e.name) talks.push([e.name]); if (fs.readFileSync(P + 'js/ui.js', 'utf8').indexOf('\n    ' + e.kind + ':') < 0) ng('出来事の種類 ' + e.kind); });
  if (!art.map.guests.length) ng('お客さんがいない'); art.map.guests.map(function (g) { return { who: g }; }).concat(F.ev).forEach(function (e) { if (e.who && (!A.people[e.who] || A.people[e.who].says[0][0] !== 0 || !(e.who in art.people))) ng('町の人 ' + e.who); }); Object.keys(A.people).forEach(function (k) { if (k !== '_') { talks.push([A.people[k].name]); A.people[k].says.forEach(function (x) { talks = talks.concat(x[1]); }); } });
  talks.forEach(function (p) { if (p.length > R.text.maxLines) ng('行数 ' + p); p.forEach(function (l) { if (l.length > R.text.maxChars || KAN.test(l)) ng('文 ' + l); }); });
  A.nodes.forEach(function (nd, i) { var c = F.ev.filter(function (e) { return e.node === i; }).length; if (c !== (nd.foes ? nd.foes.length : 1)) ng('マス' + (i + 1) + 'の出来事の数'); });
  var plot = []; F.plots.forEach(function (p) { [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (d) { plot.push([p[0] + d[0], p[1] + d[1]]); if (!M.free(p[0] + d[0], p[1] + d[1], {})) ng('おうちの場所 ' + p); }); }); if (F.plots.length < C.pool().filter(function (m) { return !C.isKid(m.id); }).length) ng('おうちの場所が足りない');
  function ok(p, st) { var q = M.path(F.start, p, M.solids(st)), z = q.length ? q[q.length - 1] : F.start; return Math.abs(z[0] - p[0]) + Math.abs(z[1] - p[1]) <= 1; }
  // お店やあそぶ所：絵の正面（南。植えこみ1列ごしも）に立てる所があれば、必ずそこから話せる。家が全部建っても同じ
  [[], [].concat.apply([], F.plots.map(function (p) { return [[p[0], p[1]], [p[0] + 1, p[1]], [p[0], p[1] + 1], [p[0] + 1, p[1] + 1]]; }))].forEach(function (x) { var st = { done: function () { return true; }, extra: x }, sol = M.solids(st); F.ev.filter(function (e) { return ['shop', 'mini', 'race', 'rest', 'tochi'].indexOf(e.kind) >= 0; }).forEach(function (e) {
    var a = e.at, l = [[a[0], a[1] + 1], [a[0], a[1] + 2]].filter(function (p) { return M.free(p[0], p[1], sol); }), f = l[0]; if (!f || !M.touch(e, f[0], f[1], st)) ng('正面から話せない：' + e.id); (e.over || []).forEach(function (p) { if (!M.free(p[0], p[1], sol) || !ok(p, st)) ng('話せるはずのマスに行けない：' + e.id + p); });
  }); });
  [[], plot].forEach(function (x) {
    var end = {}, st = { done: function (e) { return !!end[e.id]; }, extra: x }, e, walk = 0;
    while ((e = M.goal(st))) { if (!near(e, st)) return ng('行けない ' + e.id); F.ev.forEach(function (f) { if (f.node != null && !end[f.id] && f !== e && (f.node > e.node || f.i > e.i) && near(f, st)) ng(e.id + ' の前に ' + f.id + ' へ行ける'); }); end[e.id] = 1; if (++n > 99) return ng('終わらない'); }
    F.ev.forEach(function (f) { if (!near(f, st)) ng('さいごに行けない ' + f.id); });
  });
  console.log('マップ', M.w + '×' + M.h, '出来事', F.ev.length);
})();

function pick(a, r) { return a[Math.floor(r() * a.length)]; }
[1, 2, 3, 4].forEach(function (g) { var s = C.newSave(1); C.T.setGrade(s.hero, g, 1); if (C.gradeNow(s) !== g) ng('ミニゲームの学年：' + g + '年のはじめ → ' + C.gradeNow(s)); for (var i = 0; i < 6; i++) C.T.answer(s.hero, { step: C.T.top(s.hero), k: 'x' + i, right: false, day: 'a' }); var sv = JSON.stringify(s), g0 = C.gradeNow(s); for (i = 0; i < 20; i++) if (C.gradeNow(s) !== g0) ng('ミニゲームの学年：きくたびに変わる ' + g); if (JSON.stringify(s) !== sv) ng('ミニゲームの学年：調べただけで記録か乱数が変わる ' + g); if (C.gradeNow(s) !== Math.max(1, g - 1)) ng('ミニゲームの学年：外れ続きで下がらない ' + g); });
var Q0 = require('../js/quiz.js'), DAY = 30;
// ちょうど1人分の問題：段ごとに、解くほど合いやすくなる（random は あてずっぽう）。1日30問で日付が進む
function asker(s, style, r, o) { var n = {}; return function (B, nn, wild) { var st = C.askStep(s, B), x = Q0.make(st, r), p = style === 'random' ? 0.33 : 0.95 - 0.35 * Math.exp(-(n[st] || 0) / 30); n[st] = (n[st] || 0) + 1; o.quiz++; var ok = r() < p; C.quizDone(s, B, nn, { step: st, k: x.k, right: ok, sec: 5 }, wild, 'd' + ('00' + Math.floor(o.quiz / DAY)).slice(-3)); return ok; }; }
function play(style, seed, starter, hard) {
  var s = C.newSave(seed), r = G.rng(seed + 7), o = { fight: 0, turn: 0, bossTurn: 0, lose: 0, bossTry: 0, home4: 0 }; s.friend = starter; s.friends = [starter]; s.opt.mode = hard; function shopAll() { ['w', 'a'].forEach(function (k) { var it = C.nextItem(s, k); if (it) C.buy(s, it); }); while (s.pot < 3 && s.coin >= R.heal.price * 3) C.buyPot(s); } o.wild = 0; o.quiz = 0; o.train = 0; var ask = asker(s, style, r, o);
  A.nodes.forEach(function (nd, n) {
    if (nd.kind === 'dig') { var w = C.wall(s), want = style === 'random' ? w.slice(0, 6) : w.slice().sort(function (a, b) { return (b === 'ku') - (a === 'ku'); }).slice(0, 6); want.forEach(function (t) { s.bag[t]++; }); }
    else if (nd.kind === 'build') {
      C.homeList(s).forEach(function (m) { if (C.canBuild(s, m.id) && (style !== 'random' || r() < 0.5)) { if (!C.build(s, m.id, C.sample(C.homeNeed(m.id)))) ng('build'); o.home4++; } });
    } else C.foesOf(s, n).forEach(function (id, i) {
      if (!i) C.heal(s);                                             // マスの手前に、休める石がある
      if (nd.kind === 'boss') { if (C.last !== n || id !== C.bossId(s)) ng('さいしょのボス'); for (var tg = 0; !C.door(s).open; tg++) { if (tg > 400) { if (style !== 'random') ng('扉が開かない'); break; } C.heal(s); one(6, C.meet(s, ',', 99, { nodes: [4, 6] }) || { n: 6, id: 'e19' }); } }
      function one(nn, w) { fight(w.n, w.id, true); o.wild++; }
      var list = [[id, false]], m = nd.kind !== 'boss' && r() < 0.2 && C.meet(s, ',', 99, { nodes: [n - 2, n].filter(function (x) { return x >= 0 && A.nodes[x].kind === 'battle'; }).concat(n === 7 ? 6 : []) }); if (m) { list.unshift([m.id, true, m.n]); o.wild++; }
      list.forEach(function (L) { for (var t = 0; t < 40; t++) { var B = fight(L[1] ? L[2] : n, L[0], L[1]); if (B.over === 'win' || L[1]) break; if (B.lamp) { for (var q = 0; q < R.boss.train.n; q++) ask(null, 0, true); C.T.trained(s.hero); o.train++; } }
        if (!L[1] && B.over !== 'win' && !(B.lamp && style === 'random')) ng('つまった ' + L[0]); /* あてずっぽうでは ボスに勝てないのが正しい */ });
      function fight(nn, id, wild) { var B, lv0 = s.hero.lv; if (C.hpOf(s, 'hero') < C.maxHp(s, 'hero') * 0.45) C.usePot(s); B = C.startBattle(s, nn, id, wild);
        while (!B.over && B.turn < 60) { var good = ask(B, nn, wild); if (B.lamp && C.askStep(s, B) > C.T.top(s.hero)) ng('ボスの段');
          var hm = C.movesOf(s, 'hero').filter(function (m) { return C.cost(s, 'hero', m) <= B.hero.mp; }), a = {};
          a.hero = style === 'random' ? pick(hm.map(function (m) { return m.id; }).concat([]), r) : hm.sort(function (x, y) { return y.pow - x.pow; })[0].id;
          var dt = C.dodgeTime(s, B); if (!(dt[2] >= 210 * 0.8 - 1 && dt[2] <= 450 * 1.4 + 1)) ng('よける幅 ' + dt); a.miss = !good; a.guard = r() < 0.3 ? 'dodge' : 'aabbbcd'[Math.floor(r() * 7)]; a.just = r() < 0.3;
          a.friend = style === 'random' ? pick(C.movesOf(s, 'friend').filter(function (m) { return C.cost(s, 'friend', m) <= B.friend.mp; }), r).id : C.autoFriend(s, B);
          var sd = C.nextSeed(s), pre = C.step(C.copy(B), { hero: a.hero, friend: a.friend, miss: a.miss }, sd), n0 = B.log.length; C.step(B, a, sd);
          var f = function (x) { return JSON.stringify(x.log[n0].filter(function (e) { return e[0] !== 'enemy'; })); }; if (f(pre) !== f(B)) ng('先読みと本番がちがう');
        }
        C.keepHp(s, B); if (C.hpOf(s, 'hero') < 1 || C.hpOf(s, 'hero') > C.maxHp(s, 'hero')) ng('体力'); o.fight++; if (B.lamp) { if (B.over === 'win' && B.lamp.ok < R.boss.need) ng('ランプ不足で勝った'); o.bossTurn += B.turn + 1; o.bossTry++; } else o.turn += B.turn + 1;
        if (B.over === 'win') { C.win(s, nn, id, wild, B); if (s.tire.hero !== B.hero.s.mp - B.hero.mp) ng('勝って回復したMPが残らない'); shopAll(); if (!(s.coin >= 0 && s.pot >= 0 && s.pot <= R.heal.max)) ng('コイン'); } else { o.lose++; C.heal(s); C.lose(s, nn, wild, B); } if (s.hero.lv < lv0 || s.hero.lv > C.door(s).cap) ng('レベル'); return B; }
    });
    C.clearNode(s, n);
  });
  if (s.clear !== 8) ng('clear'); TYPES(s); o.lv = s.hero.lv; o.w = C.items('w').map(function (x) { return x.id; }).indexOf(s.hero.w); o.coin = s.coin; return o;
}
function TYPES(s) { C.TYPES.forEach(function (t) { if (!(s.bag[t] >= 0)) ng('ブロックがマイナス'); }); }
function right(q) { var n = q.see.n, m = q.q.match(/\d+/g).map(Number), a = +q.a; return a > 0 && (/□/.test(q.q) ? m[0] * a === m[1] && n[0] * n[1] === m[1] : /いくつ/.test(q.q) ? m[0] + a === 10 && n[0] === m[0] && n[1] === a : /＋/.test(q.q) ? m[0] + m[1] === a && n[0] + n[1] === a : /−/.test(q.q) ? m[0] - m[1] === a && n[0] === a && n[1] === m[1] : m[0] * m[1] === a && n[0] * n[1] === a); }
(function () {   // もんだいを1問も とかずに、レベル・コイン・マスが進まないこと
  var s = C.newSave(9); s.friend = 'p1'; s.friends = ['p1']; var B = C.startBattle(s, 0, 'e01'), old = JSON.stringify(s), no = function (k, f) { var t = false; try { f(); } catch (e) { t = true; } if (!t || JSON.stringify(s) !== old) ng('もんだいなしで ' + k); }, act = { hero: 'tap', friend: 'tap', guard: 'b' };
  no('こうげき', function () { C.step(B, act, 1); }); B.over = 'win'; no('かち', function () { C.win(s, 0, 'e01', false, B); }); B.over = null;
  C.quizDone(s, B, 0, { step: 1, k: 'a', right: true, sec: 1 }, false, '2026-01-01'); C.step(B, act, 1); if (!B.over) { old = JSON.stringify(s); no('2かいめの こうげき', function () { C.step(B, act, 1); }); }
  C.quizDone(s, B, 0, { step: 1, k: 'a', right: true, sec: 1 }, false, '2026-01-02'); var d = s.quiz.days['2026-01-02']; if (d.re !== 1 || d.reOk !== 1 || s.quiz.days['2026-01-01'].re) ng('別の日の記録');
})();
var Z = require('../js/quiz.js'), zr = G.rng(5); for (var zi = 0; zi < 3000; zi++) { var zq = Z.make(1 + zi % Z.MAX, zr); if (zq.c.length !== 4 || zq.c.filter(function (c) { return c === zq.a; }).length !== 1 || (zi % Z.MAX < 10 && !right(zq)) || KAN.test(zq.q)) ng('もんだい ' + JSON.stringify(zq)); var za = Z.again(1 + zi % Z.MAX, zq.k, zr); if (!za || za.c.length !== 4 || (zi % Z.MAX < 10 && (za.q !== zq.q || za.a !== zq.a || za.k !== zq.k))) ng('とっくんの もんだい ' + zq.k); }
Object.keys(R.mode).forEach(function (hard) { ['random', 'normal'].forEach(function (st) { ['p1', 'p2'].forEach(function (p) {
  var N = st === 'random' ? 20 : 100, z = {}; for (var i = 0; i < N; i++) { var o = play(st, 100 + i, p, hard); Object.keys(o).forEach(function (k) { z[k] = (z[k] || 0) + o[k] / N; }); }
  console.log(R.mode[hard].name, st, p, Object.keys(z).map(function (k) { return k + '=' + z[k].toFixed(2); }).join(' '));
}); }); });
// レベル100まで：10体のボスに勝てて、章の相手・技・おうちが そろっている。前の記録を消さずに移せる
(function () {
  ['p1', 'p2'].forEach(function (p, pi) { var s = C.newSave(50 + pi), r = G.rng(9 + pi), o = { quiz: 0 }, ask = asker(s, 'normal', r, o), t = 0, met = {}; s.friend = p; s.friends = [p]; s.clear = 8; s.opt.mode = 'normal'; s.hero.won = 0;
    while (s.hero.won < 10 && t++ < 3000) { var boss = C.door(s).open, id = boss ? C.bossId(s) : (function () { var m = C.meet(s, ',', 99, { nodes: [0, 2] }); return m ? m.id : C.wilds(s)[0].id; })(), B = C.startBattle(s, boss ? 7 : 2, id, !boss), lv = B.enemy.s.lv; met[id] = 1; if (lv < s.hero.won * 10 + 1 || lv > s.hero.won * 10 + 10) ng('相手のレベル ' + lv);
      while (!B.over && B.turn < 60) { var good = ask(B, 7, !boss); var ms = C.movesOf(s, 'hero'); if (ms.length > 5 || ms.some(function (m) { return !m; })) ng('わざの数'); var h = ms.filter(function (m) { return m.pow && C.cost(s, 'hero', m) <= B.hero.mp; }).sort(function (a, b) { return b.pow - a.pow; })[0].id; C.step(B, { hero: h, friend: C.autoFriend(s, B), miss: !good, guard: r() < 0.5 ? 'dodge' : 'b', just: r() < 0.5 }, C.nextSeed(s)); }
      C.heal(s); if (B.over === 'win') { C.win(s, boss ? 7 : 2, id, !boss, B); ['w', 'a'].forEach(function (k) { var it = C.nextItem(s, k); if (it) C.buy(s, it); }); } else { C.lose(s, 7, !boss, B); if (boss) { for (var q = 0; q < 5; q++) ask(null, 0, true); C.T.trained(s.hero); } } JSON.parse(JSON.stringify(s)); }
    console.log('100まで', p, 'レベル' + s.hero.lv, '戦い' + t, '問題' + o.quiz, '会った子' + Object.keys(met).length); if (s.hero.won !== 10 || s.hero.lv < 100 || s.hero.lv > 103 || C.door(s).cap !== 200) ng('100まで行けない ' + s.hero.lv + ' ' + s.hero.won); if (C.homeList(s).some(function (m) { return C.sample(C.homeNeed(m.id)).length !== C.homeNeed(m.id); })) ng('おてほんの数');
  });
  // 前の大ボスに勝った記録：図鑑に残る・家を作れる・次の相手は今の2番目。大魔王は仲間にならない
  (function () {
    var s = C.newSave(3); s.beaten.b1 = 1; s.hero.won = 1; var p = C.pool(s).map(function (m) { return m.id; });
    if (p.indexOf('b1') < 0 || p.indexOf('b2') >= 0) ng('前のボスの図鑑'); if (C.bossId(s) !== R.boss.order[1]) ng('前のボスの次の相手');
    var h = C.homeList(s).map(function (m) { return m.id; }); if (h.indexOf('b1') < 0) ng('前のボスの家');
    var last = R.boss.order[9]; s.beaten[last] = 1; s.hero.won = 10; s.bag[C.mon(last).type] = 999; if (C.canBuild(s, last) || C.homeList(s).some(function (m) { return m.id === last; })) ng('大魔王が仲間になる');
    var q = []; for (s.hero.won = 10; s.hero.won < C.T.last; s.hero.won++) q.push(C.bossId(s)); if (q.join() !== R.boss.order.slice(1).join()) ng('おさらいの順番 ' + q);
  })();
  R.monsters.forEach(function (m) { if (m.art === 'done' && R.boss.order.concat(R.boss.old).indexOf(m.id) < 0 && C.isBoss(m.id)) ng('出ないボス ' + m.id); });
  var o = C.newSave(3), T0 = C.T; ['bank', 'won', 'now', 'bad', 'st', 'seen', 'miss', 'train', 'hot'].forEach(function (k) { delete o.hero[k]; }); delete o.set; delete o.boss; o.friend = 'p1'; o.friends = ['p1', 'e01']; o.clear = 8; o.hero.lv = 12; o.hero.exp = 300; o.coin = 77; o.quiz.lv = 7; o.quiz.all = 200; C.upgrade(o);
  if (o.hero.won !== 1 || o.hero.lv !== 12 || o.coin !== 77 || o.quiz.all !== 200 || o.friends.length !== 2 || !T0.mastered(o.hero, 7) || T0.mastered(o.hero, 8) || C.movesOf(o, 'friend').map(function (m) { return m.id; }).indexOf('hi3') < 0) ng('前の記録 ' + JSON.stringify(o.hero)); var again = JSON.stringify(o); C.upgrade(o); if (JSON.stringify(o) !== again) ng('2回目の移し');
  // レベルが下がる移し：いまの段が まだなら上の1つ手前まで（扉は閉じたまま）。こえた分は bank に残り、わけを1回だけ話す
  var o2 = C.newSave(4); ['bank', 'won', 'now', 'bad', 'st', 'seen', 'miss', 'train', 'hot'].forEach(function (k) { delete o2.hero[k]; }); o2.friend = 'p1'; o2.clear = 5; o2.hero.lv = 16; o2.hero.exp = 7; o2.quiz.lv = 1; C.upgrade(o2);
  var over = 7; for (var lv = 9; lv < 16; lv++) over += G.need(R, lv); if (o2.hero.lv !== 9 || C.door(o2).open || o2.hero.bank !== over || o2.fell !== 16) ng('下がる移し ' + JSON.stringify([o2.hero.lv, o2.hero.bank, over, o2.fell]));
  // まちがえたまま やめた問題も1回だけ残り、経験値は入らない。「やさしく」で合った分は 1回目で正解に数えない
  var o3 = C.newSave(5), wr = { step: 1, k: 'a', sec: 3, fast: false, eased: false, right: false }; C.pend(o3, wr, '2026-12-25'); C.settle(o3); C.settle(o3); if (o3.quiz.all !== 1 || o3.quiz.ok || o3.hero.st[1].last.join() !== '0' || o3.hero.exp || o3.hero.bank) ng('やめた問題');
  C.pend(o3, wr, '2026-12-25'); C.quizDone(o3, null, 0, wr, true, '2026-12-25'); C.settle(o3); if (o3.quiz.all !== 2) ng('二重に数えた'); C.quizDone(o3, null, 0, { step: 1, k: 'b', sec: 3, right: true, eased: true }, true, '2026-12-25'); if (o3.quiz.ok) ng('やさしく');
  C.pickMoves(o, 'hero', ['sumidashi']); if (C.movesOf(o, 'hero').length !== 2) ng('わざを えらぶ'); C.pickMoves(o, 'hero', ['a', 'b', 'c', 'd', 'e']); if (C.movesOf(o, 'hero').length !== 2) ng('5つは もてない'); C.pickMoves(o, 'hero', null); if (C.movesOf(o, 'hero').length < 3) ng('おまかせ');
})();
['logo', 'pets', 'kids'].forEach(function (k) { if (!require('fs').existsSync(__dirname + '/../' + art.top[k])) ng('はじめの画面の絵が無い ' + k); });
// たまご・しんか・がったい：絵がそろっているか、文の決まり、10問でたまご→えらぶ→5問でかえる→50問と2日で進化→ゲージ20で合体、の通し
(function () {
  var F = art.fuse, kids = R.egg.list || R.fuse.list.map(function (f) { return f.id; }), need = [];
  R.monsters.filter(function (m) { return m.art === 'egg'; }).forEach(function (m) {
    if (!C.isKid(m.id)) ng('たまごの子 ' + m.id); [1, 2, 3].forEach(function (st) { Object.keys(art.kid).forEach(function (k) { if (k !== '_') need.push(art.kid[k].replace('{id}', m.id).replace('{s}', st)); }); });
    if (G.find(R.own.list, m.id)) { if (G.find(R.fuse.list, m.id)) ng('合体と 自分だけの技の 両方がある ' + m.id); return; } ['', '_girl'].forEach(function (g) { need.push(F.join.replace('{id}', m.id).replace('{g}', g), F.hit.replace('{id}', m.id).replace('{g}', g)); }); var f = G.find(R.fuse.list, m.id); if (!f) return ng('合体がない ' + m.id); if (!(F.at[m.id] || []).length || F.at[m.id].some(function (x) { return x >= F.n[1]; })) ng('当たるコマ ' + m.id); if (!(Number.isInteger(F.from[m.id]) && F.from[m.id] >= 0 && F.from[m.id] < F.n[0])) ng('合体の始めるコマ ' + m.id); if (KAN.test(f.move.name)) ng('合体わざの名前 ' + f.move.name);
  });
  R.egg.list.map(function (x) { return x.type; }).forEach(function (t) { for (var n = 0; n < 7; n++) need.push(art.egg.src.replace('{t}', t).replace('{n}', n)); }); need.forEach(function (f) { if (!fs.existsSync(P + f)) ng('絵がない ' + f); });
  var s = C.newSave(9), k = 0, day = 1; s.friend = 'p1'; s.friends = ['p1', 'e01'];
  var ask = function (n) { for (var i = 0; i < n; i++) C.quizDone(s, null, 0, { step: 1, k: 't' + k++, sec: 24, right: true }, true, '2026-12-' + (10 + day)); }, news = function () { var l = s.news || []; s.news = []; return l.map(function (x) { return x.k; }).filter(function (k) { return k !== 'got'; }).join(); };
  ask(9); if (news()) ng('9問で たまご'); ask(1); if (news()) ng('10問だけで たまごが出る'); [0, 1, 2].forEach(function () { C.eggDrop(s, 'e02', '2026-12-11'); }); if (news() !== 'egg') ng('10問の後に勝っても たまごが出ない'); var ch = C.T.eggChoice(s.hero, s.friends); if (ch.length !== 2 || ch[0].type === ch[1].type) ng('えらぶ たまご'); C.T.eggWarm(s.hero, ch[0].id);
  if (!C.egg(s) || C.egg(s).left !== 5) ng('あと5もん'); ask(5); if (news() !== 'hatch' || s.friends.indexOf(ch[0].id) < 0) ng('かえらない'); s.friend = ch[0].id; if (C.stage(s, s.friend) !== 1 || C.fuseGauge(s) != null) ng('生まれてすぐ進化');
  ask(50); if (C.stage(s, s.friend) !== 1) ng('1日で進化'); day++; ask(1); if (news().split(',').indexOf('grow') < 0 || C.stage(s, s.friend) !== 2) ng('1回目の進化'); if (C.fuseGauge(s) != null || C.toEvolve(s, s.friend) !== 29) ng('2の姿で合体 ' + C.toEvolve(s, s.friend));
  day++; ask(28); if (C.stage(s, s.friend) !== 2) ng('79問で進化'); ask(1); if (news().split(',').indexOf('grow') < 0 || C.stage(s, s.friend) !== 3 || C.toEvolve(s, s.friend) !== null) ng('2回目の進化');
  // 属性が変わった子を何体もたおしていて、家がまだのとき：その全部の家が建つ数のブロックが入る
  var mv = C.newSave(9), by = {}; delete mv.ver; ['e02', 'e19', 'e21', 'e30', 'x2'].forEach(function (id) { mv.beaten[id] = 1; var y = R.monsters.filter(function (x) { return x.id === id; })[0].type; by[y] = (by[y] || 0) + C.homeNeed(id); }); mv.homes = {}; C.upgrade(mv); Object.keys(by).forEach(function (y) { if (mv.bag[y] !== by[y]) ng('属性が変わった子のブロック ' + y + ' ' + mv.bag[y] + '≠' + by[y]); });
  // その子だけの技：1の姿では無い→2で覚え、おまかせにも入る→3で強くなり、合体はしない。どのレベルでも、同じ属性のいちばん強い技の 1〜1.5倍
  R.own.list.forEach(function (x) {
    var z = C.newSave(9), lim = 0; z.friends.push(x.id); z.friend = x.id; z.hero.pal = {}; if (C.ownMove(z, x.id)) ng('1の姿で技 ' + x.id);
    [1, 9, 20, 50, 99].forEach(function (lv) {
      z.hero.lv = lv; z.hero.pal[x.id] = { n: 30, d: 2, last: 'x', st: 2 }; var m = C.ownMove(z, x.id), p2 = m.pow, c2 = C.cost(z, 'friend', m); if (C.movesOf(z, 'friend').indexOf(m) < 0 || C.movesOf(z, 'friend').length > R.slots + 1) ng('おまかせに その子だけの技 ' + x.id + lv);
      z.hero.pal[x.id].st = 3; m = C.ownMove(z, x.id); if (x.rel ? !(m.pow > p2) : m.pow) ng('3の姿の技の強さ ' + x.id + lv); if (C.cost(z, 'friend', m) > c2 || C.fuseKid(z, x.id) || C.fuseGauge(z) != null) ng('3の姿 ' + x.id + lv);
      var B = C.startBattle(z, 0, 'e01'); B.enemy.hp = B.enemy.s.hp = 9999; B.ask = 1; C.step(B, { hero: 'tap', friend: m.id, guard: 'b' }, 3); if (JSON.stringify(B.log).indexOf(m.id) < 0) ng('その子だけの技が使えない ' + x.id + lv);
    });
  });
  var o = C.newSave(8); delete o.hero.pv; o.friends = ['p1', 'k137', 'k143']; o.hero.pal = { k137: { n: 60, d: 3, last: 'x' } }; C.upgrade(o); C.upgrade(o); if (C.stage(o, 'k137') !== 3 || C.stage(o, 'k143') !== 2 || C.stage(o, 'k001') !== 1 || C.stage(o, 'p1') !== 1) ng('前の記録の進化');
  var B = C.startBattle(s, 0, 'e01'); if (C.fuseGauge(s) !== 1 || !C.canFuse(s, B) || !C.fuse(s, B) || C.canFuse(s, B) || C.fuseGauge(s) !== 0) ng('合体'); for (var i = 0; i < 3 && !B.over; i++) { B.enemy.hp = B.enemy.s.hp = 9999; B.ask = B.turn + 1; C.step(B, { hero: i ? 'tap' : 'fuse', friend: 'tap', guard: 'b' }, i + 1); } if (B.fuse && B.fuse.left > 0) ng('合体が3手番で終わらない');
})();
// おぼえた技の知らせ：おまかせなら組に入ったか、自分で選んだ組なら まだ入っていないことが分かる
(function () {
  var s = C.newSave(9), seen = { on: 0, off: 0 }; s.friend = 'p1'; s.friends = ['p1'];
  for (var lv = 1; lv < 100; lv++) { s.hero.lv = lv + 1; C.learned(s, lv).forEach(function (m) { var x = C.moveState(s, m); if (x.own) ng('おまかせなのに own ' + m.id); if (C.known(s, x.who).concat(C.basic(s, x.who)).every(function (k) { return k.id !== m.id; })) ng('持ち主ちがい ' + m.id); seen[x.on ? 'on' : 'off']++; }); }
  console.log('おぼえた技 組に入る' + seen.on + '・入らない' + seen.off); if (!seen.on) ng('おまかせで入る技が無い');
  s.hero.lv = 8; var h = C.known(s, 'hero').slice(-1)[0]; C.pickMoves(s, 'hero', [C.known(s, 'hero')[0].id]); var y = C.moveState(s, h); if (!y.own || y.on || y.who !== 'hero') ng('自分で選んだ組 ' + JSON.stringify(y));
})();
// ひらがな：単語の字がそろっている・新しい字は少しずつ・全部身についたら漢字へ・学年を変えても設定が残る
(function () {
  var W = require('../js/kanji.js').kana(J('data/kana.json')), day = function (n) { return new Date(Date.UTC(2026, 11, 1 + n)).toISOString().slice(0, 10); }, U = W.words.map(function (w) { return w[0]; });
  W.words.forEach(function (w) { if (w[0].length < 2 || w[0].length > 4 || !w[1] || w[0].split('').some(function (k) { return !W.ch[k]; })) ng('ひらがなの単語 ' + w); }); if (U.some(function (w, i) { return U.indexOf(w) !== i; })) ng('単語が2つある');
  var pics = W.words.map(function (w) { return w[1]; }); if (pics.some(function (w, i) { return pics.indexOf(w) !== i; })) ng('同じ絵の単語');
  [[0.95, 12], [0.7, 12], [0.7, 25]].forEach(function (z) {
    var s = C.newSave(7), r = G.rng(3), n = 0, d = 0, many = 0; C.setMath(s, 1, 1); C.setKanji(s, 1, 0); for (; d < 90; d++) { for (var i = 0; i < z[1]; i++) { var w = C.kanaWord(s, W, day(d)); if (!w) continue; n++; if (n > 6 && w.list.filter(function (x) { return x.first; }).length > 1) many++; C.kanaDone(s, { g: 'ok', sec: 9, list: w.list.map(function (x) { var good = r() < z[0]; return { k: x.x.k, g: 'ok', order: good, peek: false, first: x.first, cue: x.cue }; }) }, day(d)); } if (C.kanaStat(s).good >= 45) break; }
    var c = C.kanaStat(s); console.log('ひらがな 正しく書ける割合' + z[0] + '・1日' + z[1] + '語', (d + 1) + '日で全部', n + '語', c.good + '／' + c.all, '新しい字が2つ以上の単語 ' + many); if (c.good < 45) ng('ひらがなが終わらない'); var q = 0; for (i = 0; i < 200; i++) if (C.kanaWord(s, W, day(d + 40))) q++; if (q < 20 || q > 90) ng('復習の割合 ' + q);
  });
  // 覚えている途中も、漢字の番がある
  var m = C.newSave(9), kj = 0; C.setMath(m, 1, 1); C.setKanji(m, 1, 0); for (var i = 0; i < 300; i++) if (!C.kanaWord(m, W, day(0))) kj++; if (kj < 35 || kj > 90) ng('ひらがなの途中の漢字 ' + kj);
  var s = C.newSave(8); C.setMath(s, 4, 1); C.setKanji(s, 4, 0); if (C.kanaOn(s) || C.kanaWord(s, W, day(0))) ng('4年で ひらがなが出た'); C.setKana(s, 1); C.setKanji(s, 2, 0); if (!C.kanaOn(s)) ng('ひらがなの設定が消えた');
})();
// 漢字：はじめて→同じ日に穴埋め→書けたら日をあける。手がかりは 思い出せるまで。見ないで書けた割合が残る
(function () {
  var KJ = require('../js/kanji.js').load(J('data/kanji.json')), s = C.newSave(5), x = KJ['校'], day = '2026-12-26', due = function (d) { return Math.floor(Date.parse(d + 'T00:00:00Z') / 864e5); }, w = function (g, peek, cue, d) { return C.kanjiDone(s, { g: g, k: '校', peek: peek, cue: cue, sec: 5 }, d || day); };
  if (!C.kanjiNew(s, '校') || C.kanjiCue(s, x)) ng('はじめての漢字'); if (w('good', true, 0).rank !== 'a') ng('はじめては見ても損をしない'); var p = s.hero.kan['校']; if (p.due !== due(day) || p.t || C.kanjiCue(s, x)) ng('一度書いたら、読みだけを見て書く'); C.setAns(s, 'pick'); if (C.kanjiCue(s, x) !== 3) ng('いつも出す：同じ日に手がかり付き'); C.setAns(s, 'step');
  if (w('good', true, 3).rank !== 'c' || p.ct !== 1 || p.co || p.due !== due(day)) ng('見たら 雑・同じ日にもう一度'); if (C.kanjiCue(s, x)) ng('少しずつ：手がかりは はじめから出さない（10秒後の下書き）'); C.setAns(s, 'pick'); if (C.kanjiCue(s, x) !== 3) ng('書けなかった次は手がかり付き'); C.setAns(s, 'self'); if (C.kanjiCue(s, x)) ng('はじめから自分で：手がかりなし'); C.setAns(s, 'step'); p.k = 4; w('miss', false, 3); if (p.due !== due(day) + 1) ng('苦手な字は1日5回まで');
  if (w('ok', false, 3, '2026-12-27').rank !== 'b' || p.co !== 1 || p.ct !== 3 || C.kanjiCue(s, x)) ng('書けたら手がかりを消す'); w('good', false, 0, '2026-12-28'); if (p.t !== 1 || p.o !== 1 || p.due !== due('2026-12-28') + 3) ng('書けた字は日をあける');
  if (C.kanjiCue(s, KJ['一'])) ng('一画の字の手がかり'); s.kanR = [0, 0, 0, 0, 1, 0]; p.b = 0; delete p.cs; C.setAns(s, 'pick'); if (C.kanjiCue(s, x) !== 5) ng('書けない日が続いたら手がかりを増やす'); C.setAns(s, 'step'); var c = C.kanjiStat(s, KJ); if (c.t !== 1 || c.o !== 1 || c.ct !== 3 || c.co !== 1) ng('割合 ' + JSON.stringify(c));
  if (art.bg.at.length !== A.nodes.length) ng('背景の数'); art.map.skins.slice(1).reduce(function (a, k) { return a.concat(k + '_n', k + '_b'); }, art.bg.at.concat(art.bg.title, art.bg.end, 'machi_n', 'machi_d', 'machi_s')).forEach(function (b) { if (!fs.existsSync(P + 'img/bg/' + b + '.webp')) ng('背景 ' + b); });
})();
// 答え方：3問続けて合ったら入力→2問続けてまちがえたら5問だけ選ぶ→写真の問題は1回で入力。答えの形
(function () {
  var Q = require('../js/quiz.js'), s = C.newSave(3), i, N = R.ask;
  for (i = 0; i < N.need; i++) { if (C.askIn(s, 5)) ng('早すぎる入力 ' + i); C.askLog(s, 5, false, true); } if (!C.askIn(s, 5) || C.askIn(s, 6)) ng('できた段は入力');
  C.askLog(s, 5, true, false); if (C.askIn(s, 5)) ng('まちがえた段は選ぶ形から'); for (i = 0; i < N.need; i++) C.askLog(s, 7, false, true); C.askLog(s, 7, true, false); for (i = 0; i < 4; i++) C.askLog(s, 9, false, true); if (C.askIn(s, 9)) ng('続けてまちがえたら休む'); C.askLog(s, 9, false, true); if (!C.askIn(s, 9)) ng('休みの後は入力にもどる ' + JSON.stringify(s.ans));
  C.askLog(s, 'p1:0', false, true); if (!C.askIn(s, 'p1:0', true)) ng('写真の問題は1回で入力'); C.setAns(s, 'self'); if (!C.askIn(s, 99)) ng('はじめから入力'); C.setAns(s, 'pick'); if (C.askIn(s, 5)) ng('いつも選ぶ');
  var no = 0, all = 0, r = G.rng(5); for (var st = 1; st <= Q.MAX; st++) for (i = 0; i < 200; i++) { var x = Q.make(st, r), f = Q.form(x); all++; if (!f) { no++; continue; } var v = x.a.match(/\d+(\.\d+)?/g); if (v.length !== f.length - 1 || !Q.same(Q.typed(f, v), x.a)) ng('入力の形 ' + x.q + ' ' + x.a); x.c.forEach(function (c) { if (c !== x.a && Q.same(Q.typed(f, c.match(/\d+(\.\d+)?/g)), x.a) && !/\//.test(c)) ng('ちがう答えが合う ' + x.q + c); }); }
  if (no / all > 0.03) ng('入力にできない問題が多い ' + no + '/' + all); if (Q.form({ a: '古《》い', c: ['古《》い', '3こ', '4こ'] }) || Q.form({ a: '21個《こ》', c: ['21個《こ》', '24個《こ》', '18個《こ》'] })[1] !== '個') ng('写真の問題の形');
})();
// ---- つまずいた子が立て直せる決まり（Astra3 の指摘、2026-12-27） ----
(function () {
  var E = R.learn.easier, S = R.learn.steps.length, day = '2026-12-27', s = C.newSave(5), T = C.T, road = [1, 2, 3, 4].reduce(function (a, g) { return a.concat(R.learn.grades[g]); }, []), at = function (k) { var i = road.indexOf(k); return i >= 0 ? i : road.indexOf(R.learn.extra.filter(function (x) { return x.step === k; })[0].after) + 0.5; };
  for (var k = 1; k <= S; k++) { if (k > 1 && !E[k]) ng('やさしい段が無い ' + k); if (E[k] && at(E[k]) >= at(k)) ng('やさしい段が後にある ' + k); if (E[k] >= 30 && E[k] <= 32 && k !== 31 && k !== 32 && k !== 43) ng('計算から文章題へ下がる ' + k); }
  C.setMath(s, 3, 1); [1, 2].forEach(function (i) { T.answer(s.hero, { step: 9, k: 'x' + i, right: false, day: day }); }); var R1 = [].concat(R.learn.grades[1], R.learn.grades[2], R.learn.grades[3]); if (s.hero.now !== R1[R1.indexOf(9) - 1]) ng('2回まちがえた後の段 ' + s.hero.now);
  // ボス：5問まちがえたら そこで終わり。コインは減らない
  s = C.newSave(6); s.friend = 'p1'; s.friends = ['p1']; s.coin = 100; s.opt.mode = 'normal'; C.setMath(s, 2, 1); var B = C.startBattle(s, 7, R.boss.order[0]), n = 0; B.hero.hp = B.hero.s.hp = B.friend.hp = B.friend.s.hp = 1e6;
  while (!B.over && n < 20) { n++; C.quizDone(s, B, 7, { step: C.askStep(s, B), k: 'b' + n, right: false, sec: 3 }, false, day); C.step(B, { hero: 'tap', friend: 'tap', guard: 'b', miss: true }, n); }
  if (n !== 5 || B.over !== 'lose') ng('ボスは5問で終わる ' + n + B.over); if (C.lose(s, 7, false, B) || s.coin !== 100) ng('ボスに落ちてコインが減った');
  // 特訓で同じ問題をくり返しても「身についた」にはならない
  s = C.newSave(7); C.setMath(s, 2, 1); for (n = 0; n < 5; n++) T.answer(s.hero, { step: 5, k: 'q' + n, right: false, day: '2026-12-26' }); for (n = 0; n < 10; n++) T.answer(s.hero, { step: 5, k: 'q' + n % 5, right: true, same: true, day: n < 5 ? '2026-12-26' : day }); if (T.mastered(s.hero, 5)) ng('同じ5問で身についた');
  // よけるは2回まで。ほかの教科は5問に1問
  s = C.newSave(8); C.guarded(s, true); if (C.mustWrite(s)) ng('よける1回'); C.guarded(s, true); if (!C.mustWrite(s)) ng('よける2回'); s.opt.free = true; if (C.mustWrite(s)) ng('よける 何回でも'); s.opt.free = false; C.guarded(s, false); if (C.mustWrite(s)) ng('書いたら戻る');
  C.initSub(s, 3); var mx = {}; for (n = 0; n < 100; n++) { var z = C.mixSub(s); if (z) mx[z] = (mx[z] || 0) + 1; } console.log('戦いに出る ほかの教科（100問中）', JSON.stringify(mx)); if (Object.keys(mx).length !== C.subOn(s).length || Object.keys(mx).reduce(function (a, k) { return a + mx[k]; }, 0) !== 20) ng('ほかの教科');
  // 2章からの物語：文の長さ・場所（歩いて行ける・ほかの出来事と重ならない）・頼みごとの進み方
  var TL = A.tale, F = J('data/field.json'), M = require('../js/field.js').make(F), sol = M.solids({ done: function () { return true; } }), LN = function (pg, w, any) { pg.forEach(function (p) { if (!any && p.length > R.text.maxLines) ng('物語：行が多い ' + w + p); p.forEach(function (l) { if (l.length > R.text.maxChars || KAN.test(l)) ng('物語：文 ' + w + l); }); }); };
  // 7大天使：文の長さ・小さい子の文に漢字が無い・出す天使（on）の絵がある・会うのは1回
  var ten = TL.ten, TE = function (e, w, on) { e.forEach(function (x) { LN([x.say, x.ss], w); if (x.ss.some(function (l) { return /[一-龥]/.test(l); })) ng(w + '小さい子の文に漢字 ' + x.ss); (x.ac || []).forEach(function (a) { if (a.i && a.i[0] !== '{' && (on || !/^tasuke\//.test(a.i)) && !fs.existsSync(P + 'img/' + a.i + '.webp')) ng(w + '絵が無い ' + a.i); }); }); };
  if (ten.list.map(function (x) { return x.w; }).join() !== '1,3,4,5,6,7,8,9') ng('天使の章'); ten.list.forEach(function (x) { TE(x.e, '天使 ' + x.id + ' ', x.on); }); TE(ten.fin, '天使の終わり ', !!C.tenFin());
  (function () { var o = ten.list.map(function (x) { return x.on; }); s = C.newSave(5); s.hero.won = 3; ten.list.forEach(function (x) { x.on = 1; }); if (C.tenDue(s).length !== 1) ng('太陽神のはじまり：紙を食べさせる前に出る'); s.ate = ['t1']; if (C.tenDue(s).length !== 2 || C.tenDue(s)[0].w !== 1 || !C.tenFin()) ng('天使：3章の後'); s.ten = { 1: 1, 3: 1 }; if (C.tenDue(s).length) ng('天使：2回会う'); s.hero.won = 5; if (C.tenDue(s).length !== 2) ng('天使：後から出た分'); s.hero.won = 10; if (C.tenDue(s)[0].w !== 4) ng('天使：終わりの話は7人の後'); s.ten = { 1: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1 }; if (C.tenDue(s).length !== 1 || C.tenDue(s)[0].w !== 10) ng('天使：終わりの話'); s.hero.won = 9; if (C.tenDue(s).length) ng('天使：10章の前に終わりの話'); s.hero.won = 11; s.ten[10] = 1; if (C.tenDue(s).length) ng('天使：終わりの話が2回'); ten.list[6].on = 0; if (C.tenFin()) ng('天使：そろう前に終わりの話'); ten.list.forEach(function (x, i) { x.on = o[i]; }); })();
  // はじめの4体の話：4体ぶん（tale.ten.pal の p）がそろい、3章の後に、天使の話が終わってから1回だけ。まだの子は、終わりの話の前に見る
  TE(ten.pal.e.map(function (x) { return x.by === 'p' ? Object.assign({}, x, ten.pal.p.p1) : x; }), '4体の話 ', 1); A.starters.forEach(function (x) { if (!ten.pal.p[x.id]) ng('4体の話が無い ' + x.id); else TE([ten.pal.p[x.id]], '4体の話 ', 1); });
  (function () { s = C.newSave(5); s.friends = ['k084', 'p4']; s.hero.won = 2; s.ten = { 1: 1 }; if (C.tenDue(s).length) ng('4体の話：3章の前に出る'); s.hero.won = 3; if (C.tenDue(s)[0].k) ng('4体の話：天使より先に出る'); s.ten[3] = 1; if ((C.tenDue(s)[0] || {}).k !== 'pal' || C.hajime(s) !== 'p4') ng('4体の話：3章の後に出ない'); s.ten.pal = 1; if (C.tenDue(s).length) ng('4体の話：2回出る'); s.hero.won = 10; s.ten = { 1: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1 }; if (C.tenDue(s)[0].k !== 'pal') ng('4体の話：終わりの話の前に出ない'); })();
  if (TL.list.length !== R.boss.order.length - 1) ng('物語の章の数'); TL.first.forEach(function (x) { LN(x.say, '1章 '); });
  // 伝説の合言葉：文の長さ・選ぶ物が4つ・同じ物が無い・1章に1つ以上。言い伝えの中に、答えが書いてあるか（先頭が正しい答え）
  var KEY = function (k, den, w) { var d = den.concat.apply([], den).join('').replace(/[、。「」 ]/g, ''); if (!den.length || !k.length) ng(w + '言い伝えか合言葉が無い'); k.forEach(function (x) { LN([x.q], w); LN([x.o], w + '選ぶ物 ', 1); if (x.o.length !== 4 || x.o.filter(function (y, i, a) { return a.indexOf(y) === i; }).length !== 4) ng(w + '選ぶ物は4つ ' + x.q); if (d.indexOf(x.o[0].replace(/（.*/, '').replace(/、/g, '').slice(0, 2)) < 0) ng(w + '言い伝えに答えが無い ' + x.o[0]); }); };
  LN(TL.one.den, '1章 '); LN(TL.one.gate, '1章 '); KEY(TL.one.key, TL.one.den, '1章 ');
  TL.list.forEach(function (c, i) {
    var w = (i + 2) + '章 '; LN(c.open, w); LN(c.gate, w); KEY(c.key, c.asks.reduce(function (o, a) { return o.concat(a.den || [], a.hon || []); }, []), w); c.end.forEach(function (x) { LN(x.say, w); if (['boss', 'rec', 'sensei', 'pal', ''].indexOf(x.by) < 0) ng(w + x.by); }); if (c.end.filter(function (x) { return x.by === 'rec'; }).length !== 1) ng(w + '伝説の本は1つ'); if (c.asks.length * TL.step > R.learn.lvPerStep + TL.step) ng(w + '頼みの数');
    c.asks.forEach(function (a) { LN(a.say, w); LN(a.done, w); LN(a.den || [], w); LN(a.hon || [], w); LN([[a.goal]], w); if (a.found) LN(a.found, w); if (['calm', 'solve', 'kanji', 'find', 'cave'].indexOf(a.kind) < 0 || !(a.n > 0) || !!a.found !== (a.kind === 'find' || a.kind === 'cave')) ng(w + a.kind);
      if (a.at) { var p = M.path([12, 37], a.at, sol), z = p[p.length - 1]; if (!M.free(a.at[0], a.at[1], sol) || !z || z[0] !== a.at[0] || z[1] !== a.at[1] || F.ev.some(function (e) { return [e.at, e.after || e.at].some(function (q) { return q[0] === a.at[0] && q[1] === a.at[1]; }); })) ng(w + '箱の場所 ' + a.at); } });
    s = C.newSave(9); s.friend = 'p1'; s.friends = ['p1']; C.setMath(s, 2, 1); s.hero.won = i + 1; s.hero.lv = C.T.cap(s.hero) - R.learn.lvPerStep; var t = C.tale(s), k = 0, o = []; while (t.phase !== 'over' && k++ < 200) { o.push(t.phase); if (t.phase === 'wait') s.hero.lv++; else if (t.phase === 'hear') C.taleHear(s); else if (t.phase === 'do') { var n0 = s.tale.n; C.taleAdd(s, 'x'); if (s.tale.n !== n0) ng(w + 'ちがう種類で進んだ'); C.taleAdd(s, t.ask.kind); } else if (!(C.taleReport(s) > 0)) ng(w + 'お礼'); t = C.tale(s); }
    if (t.phase !== 'over' || C.door(s).open || o.filter(function (x) { return x === 'report'; }).length !== c.asks.length) ng(w + '頼みごとが終わらない ' + o.join());
  });
  s.hero.won = 0; if (C.tale(s) || C.records(s).length) ng('1章に頼みごと'); s.hero.won = R.boss.order.length; if (C.tale(s) || C.records(s).length !== R.boss.order.length) ng('全部の後'); s.hero.won = 3; s.tale = { w: 2, i: 2, on: true, n: 5 }; if (C.tale(s).phase !== 'hear') ng('次の章で頼みごとが始めにもどる');
})();
// 町の力・特別な材料：1回目の正解だけで1ふえ、同じ問題は1日1回。5問で1箱。まちがいでは減らない
(function () {
  var s = C.newSave(5), q = function (k, ok, o) { C.solved(s, Object.assign({ step: 1, k: k, right: ok }, o), 'd1'); }; q('a', false); if (C.machi(s) !== 0) ng('町の力：まちがいで増えた'); q('a', true); q('a', true); q('b', true, { same: true }); if (s.tane !== 1) ng('同じ問題を2回数えた ' + s.tane); C.solved(s, { step: 1, k: 'a', right: true }, 'd2'); if (s.tane !== 2) ng('次の日は数える'); s.clear = 2; s.kagu = { sofa: 2 }; if (C.machi(s) !== 0) ng('冒険で町の力が増えた ' + C.machi(s)); (function () { var o = C.newSave(5); o.tane = 2; o.clear = 2; o.kagu = { sofa: 2 }; if (C.machi(o) !== 18) ng('前の町の力が減った ' + C.machi(o)); o.clear = 9; C.ieNow = function () { return true; }; C.solved(o, { step: 1, k: 'm', right: true }, 'd1'); C.ieNow = function () { return false; }; if (C.machi(o) !== 19) ng('家の正解で町の力 ' + C.machi(o)); })();
  if (C.zaiBox(s) || Object.keys(C.zaiHave(s)).length || C.zaiNext(s).on !== 0) ng('材料：はじめ（冒険の正解では増えない）'); C.ieNow = function () { return true; }; for (var i = 0; i < 50; i++) q('c' + i, true); C.ieNow = function () { return false; }; if (C.zaiBox(s) !== 10 || C.zaiHave(s).tairu !== 12) ng('材料：箱 ' + JSON.stringify(C.zaiHave(s))); var g = C.zaiGift(s); if (C.zaiGift(s, true) !== g || C.zaiHave(s)[g.k] !== g.n || C.zaiGift(s) === g) ng('注文のお礼');
  var L = require('../tochi/core.js').LIST.filter(function (b) { return b.zai && b.id < 150; }).map(function (b) { return b.k; }).sort().join(), M = R.zai.list.concat(R.zai.gift, Object.keys(R.soto.gift).map(function (b) { return R.soto.gift[b]; }), Object.keys(R.soto.box).map(function (b) { return R.soto.box[b]; })).map(function (z) { if (!require('fs').existsSync(__dirname + '/../tochi/kagu/' + z.k + '.webp')) ng('材料の絵 ' + z.k); return z.k; }).sort().join(); if (L !== M) ng('材料の一覧 ' + L + ' / ' + M);
})();
// 数字を変えた問題：文が違えば1問に数える。同じ文は1日1回
(function () { var s = C.newSave(5), q = function (k, l) { C.solved(s, { sub: 'pk', right: true, k: k, like: l }, 'd1'); return s.tane || 0; }; if ([q('p:0'), q('p:0'), q('p:0', '12 ＋ 3'), q('p:0', '12 ＋ 3'), q('p:0', '15 ＋ 2')].join() !== '1,1,2,2,3') ng('数字を変えた問題の数え方 ' + s.tane); })();
// 自分の家のブロック：はじめは 置いてある分＋start、正解1つで per、当てた分は もらえる（同じ大きさは1日1回）。学年ごとの設計図の段と、家のブロックの数
(function () {
  var s = C.newSave(4), B = R.zai.brick, n = C.bricks(s, 226), i; if (n !== 226 + B.start || C.brickUp(s) !== 0 || C.bricks(s, 5) !== n) ng('はじめのブロック ' + n); C.solved(s, { right: true, k: 'x' }, 'd1'); if (C.bricks(s, 0) !== n || s.tane !== 1) ng('冒険の正解で ブロックが増えた'); C.ieNow = function () { return true; }; C.solved(s, { right: true, k: 'x' }, 'd1'); if (s.tane !== 1) ng('家で同じ問題：町の数は2回数えない'); C.solved(s, { right: true, k: 'x' }, 'd1'); if (C.bricks(s, 0) !== n + B.per || C.brickUp(s) !== B.per || C.brickUp(s) !== 0) ng('正解でふえるブロック');
  C.solved(s, { right: false, k: 'y' }, 'd1'); if (C.bricks(s, 0) !== n + B.per) ng('まちがいでは ふえも へりもしない'); C.ieNow = function () { return false; };
  // 前の版の記録（iet が無い）：今ある分は1つも減らず、その後の冒険の正解では増えない
  (function () { var o = C.newSave(4), m, h; o.tane = 300; o.tochi = { hako: 6, br: { b: 256, t: 10, s: 280, v: 2 } }; var w = C.newSave(4); w.tane = 300; w.tochi = JSON.parse(JSON.stringify(o.tochi)); C.solved(w, { right: true, k: 'z' }, 'd1'); m = C.bricks(w, 226); h = C.bricks(o, 226); if (h !== 256 + 6 + 290 * B.per || m !== h || C.zaiBox(w) !== 60 || C.brickUp(w) !== 20 * B.per) ng('前の記録の引きつぎ ' + [h, m, C.zaiBox(w)]); C.miniDone(w, 5, 'd1', {}); if (C.bricks(w, 226) !== m) ng('ミニゲームで ブロックが増えた'); })();
  s = C.newSave(4); C.setMath(s, 3, 1); C.planStart(s); if (s.plan.lv !== R.plan.start[3]) ng('設計図の はじまりの段 ' + s.plan.lv); s.plan.lv = 2; C.planStart(s); if (s.plan.lv !== 2) ng('下がった段を また上げた'); i = R.monsters.filter(function (m) { return R.tiers[m.tier].home === 4; })[0].id; if (C.homeSize(s, i) !== 4 + R.plan.more[3]) ng('家のブロックの数 ' + C.homeSize(s, i)); s.small = { age: 5 }; if (C.homeSize(s, i) !== 4) ng('5さいの家のブロック');
})();
// 外の世界：勝つと材料2こ、宝箱は はじめ2こ・同じ日は無し・次の日1こ。見えているモンスターを決めても、記録は変わらない
(function () {
  var s = C.newSave(9), a, b; s.friend = 'p1'; if (C.sotoWin(s, 'mori').n !== 2 || C.zaiHave(s).kinoko !== 2) ng('外の材料'); if (!C.sotoBox(s, 'umi', 'd1', true) || C.sotoBox(s, 'umi', 'd1').n !== 2 || C.sotoBox(s, 'umi', 'd1') || C.sotoBox(s, 'umi', 'd2').n !== 1 || C.zaiHave(s).yashi !== 3) ng('外の宝箱');
  s.wild = null; C.W.st(s); s.wild.got = ['k037']; a = JSON.stringify(s); ['mori', 'yama', 'umi', 'hana'].forEach(function (k) { b = C.sotoFoes(s, k); if (!b.length || b.some(function (id) { return !C.mon(id) || C.isBoss(id); })) ng('外のモンスター ' + k + ' ' + b); }); if (JSON.stringify(s) !== a) ng('見るだけで記録が変わった'); s.clear = 3; if (A.nodes[C.sotoNode(s)].kind !== 'battle') ng('外の戦いのマス ' + C.sotoNode(s));
})();
  // 岩：お話の1回は ただ。2回目からは 5問正解ごとに1回（問題なしで取り放題にしない）
  (function () { var s = C.newSave(5), i, D; s.clear = 1; if (C.digLeft(s, 1) || !(D = C.digStart(s, 1))) ng('お話の岩が ほれない'); if (C.digStart(s, 1) !== D) ng('とちゅうの岩が 新しくなる'); C.clearNode(s, 1); if (C.digLeft(s, 1) !== 5 || C.digStart(s, 1)) ng('岩が 問題なしで また ほれる'); for (i = 0; i < 4; i++) C.solved(s, { right: true }); C.solved(s, { right: false }); C.solved(s, { right: true, quit: true }); if (C.digLeft(s, 1) !== 1 || C.digStart(s, 1)) ng('まちがいも 数えている'); C.solved(s, { right: true }); if (!C.digStart(s, 1) || C.digLeft(s, 1)) ng('5問正解で ほれない'); C.clearNode(s, 1); if (C.digStart(s, 5) || !C.digLeft(s, 1)) ng('1回分で2つの岩が ほれる'); })();
  // はじめに150こ 渡していた記録：使っていない ただの分だけ 30こに。正解・当てた分・建てた物は へらさない。直すのは1回だけ
  [[0, 0, 30], [40, 0, 30], [130, 0, 20], [150, 2, 16], [10, 3, 54]].forEach(function (x) { var s = C.newSave(4), n; s.tane = x[1]; s.tochi = { br: { b: 226 + 150, t: 0, s: null } }; n = C.bricks(s, 226 + x[0]) - 226 - x[0]; if (n !== x[2] || C.bricks(s, 226 + x[0]) - 226 - x[0] !== n) ng('ブロックの減らし方 ' + x + ' → ' + n); if (!C.brickHi(s) || C.brickHi(s)) ng('知らせは1回だけ'); });
  (function () { var s = C.newSave(4), n; s.tochi = { eo: 1, e: { d: 'd1', l: ['heya5x4x3'] }, br: { b: 376 + 42, t: 0, s: null } }; n = C.bricks(s, 226 + 42) - 226 - 42; if (n !== 72) ng('当てた分を使った後 ' + n); s = C.newSave(4); s.tochi = { eo: 1, e: { d: 'd1', l: ['heya5x4x3'] }, br: { b: 376 + 42, t: 0, s: null } }; n = C.bricks(s, 226) - 226; if (n !== 72) ng('当てた分は残す ' + n); })();
  // 家：2けん目からは、材料のほかに 3問の正解がいる
  (function () { var s = C.newSave(5), l = R.monsters.filter(function (m) { return R.tiers[m.tier].home === 4 && !C.isKid(m.id); }), c = [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]], i; C.TYPES.forEach(function (t) { s.bag[t] = 99; }); s.beaten[l[0].id] = s.beaten[l[1].id] = 1; if (C.homeLeft(s) || !C.build(s, l[0].id, c)) ng('はじめの家が 建たない'); if (C.homeLeft(s) !== 3) ng('石だけで 2けん目が建つ'); for (i = 0; i < 3; i++) C.solved(s, { right: true }); if (C.homeLeft(s) || !C.build(s, l[1].id, c)) ng('3問正解で 建たない'); if (C.homeLeft(s) !== 3 || s.digok !== 3) ng('家の正解の数え方 ' + [s.ieok, s.digok]); })();
(function () {
  var day = '2027-01-01', old = C.ieNow;
  [false, 'ie', 'machi'].forEach(function (place) {
    var s = C.newSave(4), r = { sub: 'pk', k: 'p260101a:0', step: 'p260101a', right: true, sec: 4 };
    C.ieNow = function () { return place; }; C.owDay(s, day); s.coin = 100;
    var e = C.subDone(s, r, day);
    if (!e || s.coin !== (place ? 100 : 100 + R.pack.coin) || (r.coin || 0) !== (place ? 0 : R.pack.coin)) ng('紙とコイン ' + place);
    var before = s.coin, g = C.sotoKo(s, 'mori', 'k013', { n: 1 }, day);
    if (!g.mat || !g.n || (place ? g.coin || s.coin !== before : !g.coin || s.coin !== before + g.coin)) ng('外の戦い ' + place);
    s.hero.over = C.need(s); before = s.coin; C.gift(s);
    if (place ? s.coin !== before : s.coin <= before) ng('レベルを止めた時 ' + place);
  });
  var t = C.newSave(5), where = 'machi';
  C.ieNow = function () { return where; };
  var start = C.bricks(t, 0);
  function solve(k) { C.solved(t, { k: k, right: true, step: 1 }, day); }
  for (var i = 0; i < 5; i++) { solve('n' + i); solve('n' + i); }
  if (t.tane !== 5 || t.machiOk !== 5 || C.zaiBox(t) || C.bricks(t, 0) !== start) ng('看板の5問と重複');
  where = 'ie';
  for (i = 0; i < 5; i++) { solve('n' + i); solve('n' + i); }
  if (t.tane !== 5 || t.machiOk !== 5 || C.zaiBox(t) !== 1 || C.bricks(t, 0) !== start + R.zai.brick.per * 5) ng('土地は同じ5問を別に数える');
  C.ieNow = old;
})();
console.log(bad ? 'NG ' + bad + '件' : 'OK'); process.exit(bad ? 1 : 0);
