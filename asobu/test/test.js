// node asobu/test/test.js … 文の決まり（漢字なし・20字・2行）と、最初からボスまでの通し遊びを自動で試す
var fs = require('fs'), P = __dirname + '/../', J = function (f) { return JSON.parse(fs.readFileSync(P + f, 'utf8')); };
var R = J('data/rules.json'), A = J('data/town.json'), art = J('data/art.json'), G = require('../js/engine.js'), C = require('../js/core.js').make(R, G, A), bad = 0;
function ng(m) { bad++; console.log('NG', m); }
var KAN = /[\u4e00-\u9fff]/;
Object.keys(A.story).forEach(function (k) { A.story[k].forEach(function (p) { if (p.length > R.text.maxLines) ng('行数 ' + k + p); p.forEach(function (l) { if (l.length > R.text.maxChars || KAN.test(l)) ng('文 ' + k + ' ' + l); }); }); });
// 画面のコードに漢字が残っていないか（説明の行 // と、おとな向けの ADULT の部分は除く）
['js/ui.js'].forEach(function (f) { fs.readFileSync(P + f, 'utf8').replace(/\/\*ADULT\*\/[\s\S]*?\/\*END\*\//g, '').split('\n').forEach(function (l, i) { l = l.replace(/(^|\s)\/\/.*$/, ''); if (KAN.test(l)) ng(f + ':' + (i + 1) + ' ' + l.trim().slice(0, 80)); }); });
if (/localStorage|sessionStorage|qa_/.test(fs.readFileSync(P + 'js/ui.js', 'utf8'))) ng('localStorage');
// 絵のファイルが全部あるか
var files = [art.map.src]; art.hero.forms.forEach(function (f) { ['idle', 'attack', 'joy'].forEach(function (k) { if (!f[k]) ng('主人公の絵 ' + k); }); Object.keys(f).forEach(function (k) { if (k !== 'lv') R.items.forEach(function (i) { if (i.k === 'w') files.push(f[k].replace('{w}', i.id)); }); }); });
Object.keys(art.starters).forEach(function (k) { ['idle', 'attack', 'joy', 'sleep'].forEach(function (p) { files.push(art.starters[k][p]); }); });
C.pool().forEach(function (m) { ['wild', 'attack', 'smile', 'joy'].concat(m.tier === 'B' ? ['intro'] : []).forEach(function (p) { files.push(art.monster[p].replace('{id}', m.id)); }); });
R.items.forEach(function (i) { files.push(art.item[i.k].replace('{id}', i.id)); });
files.forEach(function (f) { if (!fs.existsSync(P + f)) ng('絵がない ' + f); });

function pick(a, r) { return a[Math.floor(r() * a.length)]; }
function play(style, seed, starter) {
  var s = C.newSave(seed), r = G.rng(seed + 7), o = { fight: 0, turn: 0, bossTurn: 0, lose: 0, bossTry: 0, home4: 0 }; s.friend = starter; s.friends = [starter];
  A.nodes.forEach(function (nd, n) {
    if (nd.kind === 'dig') { var w = C.wall(s), want = style === 'random' ? w.slice(0, 6) : w.slice().sort(function (a, b) { return (b === 'ku') - (a === 'ku'); }).slice(0, 6); want.forEach(function (t) { s.bag[t]++; }); }
    else if (nd.kind === 'build') {
      C.homeList(s).forEach(function (m) { if (C.canBuild(s, m.id) && (style !== 'random' || r() < 0.5)) { if (!C.build(s, m.id, C.sample(C.homeNeed(m.id)))) ng('build'); o.home4++; } });
      ['w', 'a'].forEach(function (k) { var it = C.nextItem(s, k); if (C.canCraft(s, it)) C.craft(s, it); });
    } else C.foesOf(s, n).forEach(function (id) {
      for (var t = 0; t < 12; t++) {
        var B = C.startBattle(s, n, id);
        while (!B.over && B.turn < 60) {
          var hm = C.movesOf(s, 'hero').filter(function (m) { return (m.cost || 0) <= B.kira; }), a = {};
          a.hero = style === 'random' ? pick(hm.map(function (m) { return m.id; }).concat('guard', 'dodge'), r) : B.next === 'big' ? 'guard' : hm.sort(function (x, y) { return y.pow - x.pow; })[0].id;
          a.just = r() < 0.3; var k = C.kiraAfter(B, a.hero);
          a.friend = style === 'random' ? pick(C.movesOf(s, 'friend').filter(function (m) { return (m.cost || 0) <= k; }), r).id : C.autoFriend(s, B, k);
          var sd = C.nextSeed(s), pre = C.step(C.copy(B), Object.assign({}, a, { just: false }), sd), n0 = B.log.length; C.step(B, a, sd);
          var f = function (x) { return JSON.stringify(x.log[n0].filter(function (e) { return e[0] !== 'enemy'; })); }; if (f(pre) !== f(B)) ng('先読みと本番がちがう');
        }
        o.fight++; if (nd.kind === 'boss') { o.bossTurn += B.turn + 1; o.bossTry++; } else o.turn += B.turn + 1;
        if (B.over === 'win') { C.win(s, n, id); break; } o.lose++; C.lose(s, n);
      }
      if (B.over !== 'win') ng('つまった ' + id);
    });
    C.clearNode(s, n);
  });
  if (s.clear !== 8) ng('clear'); TYPES(s); o.lv = s.hero.lv; return o;
}
function TYPES(s) { C.TYPES.forEach(function (t) { if (!(s.bag[t] >= 0)) ng('ブロックがマイナス'); }); }
['random', 'normal'].forEach(function (st) { ['p1', 'p2'].forEach(function (p) {
  var N = 300, z = {}; for (var i = 0; i < N; i++) { var o = play(st, 100 + i, p); Object.keys(o).forEach(function (k) { z[k] = (z[k] || 0) + o[k] / N; }); }
  console.log(st, p, Object.keys(z).map(function (k) { return k + '=' + z[k].toFixed(2); }).join(' '));
}); });
console.log(bad ? 'NG ' + bad + '件' : 'OK'); process.exit(bad ? 1 : 0);
