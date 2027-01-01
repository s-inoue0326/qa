// 大ボス10体と、実際の画面で最後まで戦う。途中で勝手に読み直しにならないか・開き直しても続きから戦えるか・勝って先へ進むか・章が1つ進むかを見る
// [CH=1,10] [VP=810x1010] node asobu/test/boss_play.js <qaフォルダ> [写真の出力先]
require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/boss_play', bad = 0; fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' }, R = JSON.parse(fs.readFileSync(ROOT + '/asobu/data/rules.json', 'utf8')), V = /V = '(\?v=\d+)'/.exec(fs.readFileSync(ROOT + '/asobu/js/ui.js', 'utf8'))[1];
var CH = (process.env.CH || '1,2,3,4,5,6,7,8,9,10').split(',').map(Number), VP = (process.env.VP || '810x1010').split('x').map(Number);
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
async function one(br, c) {
  var id = R.boss.order[c - 1], T = c + '章 ' + id, cx = await br.newContext({ viewport: { width: VP[0], height: VP[1] }, hasTouch: true }), p = await cx.newPage(), nav = 0, err = 0, mine = 0, t0 = Date.now(); p.setDefaultTimeout(15000);
  p.on('pageerror', function (e) { err++; console.log('NG', T, e.message); });
  try {
    var H = await require('./play.js')(p), L = require('./tatakau.js')(p, function () { return ''; });
    await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/'); await p.waitForSelector('#go');
    await p.evaluate(async function (a) {
      var g = function (f) { return fetch('data/' + f).then(function (r) { return r.json(); }); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(77);
      C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); Object.assign(s.hero, { name: 'アオ', grade: 2, lv: a.c * 10, won: a.c - 1 }); s.friend = 'p3'; s.friends = ['p3']; s.ten = [1, 3, 4, 5, 6, 7, 8, 9].reduce(function (m, w) { if (w <= s.hero.won) m[w] = 1; return m; }, { pal: 1 }); s.clear = a.c > 1 ? 8 : 7; s.told = a.c - 1; s.gate = a.c - 1; if (a.c > 1) s.tale = { w: a.c - 1, i: 3, on: false, n: 0 }; s.ended = a.c > 1; s.opt.nokami = 1; s.opt.mode = 'easy';
      s.seen = { intro: 1, craft: 1, walk: 1, adv: 1, quiz: 1, type: 1, fuse: 1, def: 1, cave: 1, home: 1, shop: 1 }; s.live = { k: 'battle', v: a.v, n: C.last, foes: [a.id], idx: 0, wild: false }; await GameSave.put(s);
    }, { id: id, v: V, c: c });
    await p.reload(); await p.click('#go'); await p.waitForSelector('.arena'); p.on('framenavigated', function (f) { if (f === p.mainFrame() && mine !== 1) nav++; });
    var won = function () { return p.evaluate(async function () { return (await GameSave.load()).hero.won; }); }, end = Date.now() + 300000, x, q = 0;
    while (true) {
      x = await L.run(function (c) { return c.wr || c.q && !c.hold || c.fd; }, 60000); if (x.fd || Date.now() > end) break;
      if (x.wr) await H.write(); else { q++; await H.quiz(); } await p.waitForTimeout(150);
      if (q === 4 && !mine) {   // 4問目の後に、わざと開き直す。続きから始まって、ついたランプが減らないこと
        await L.run(function (c) { return c.m || c.q || c.wr || c.fd; }, 60000); var lamp = function () { return p.evaluate(async function () { var l = (await GameSave.load()).live; return l && l.B && l.B.lamp ? l.B.lamp.ok : -1; }); }, a = await lamp();
        mine = 1; await p.reload(); await p.click('#go'); await p.waitForSelector('.arena'); var d = await lamp(); mine = 2; if (a < 1 || d < a) { bad++; console.log('NG', T, '開き直すとランプが減る', a, d); }
      }
    }
    var w = await won(), b = await p.evaluate(async function (id) { return !!(await GameSave.load()).beaten[id]; }, id); await p.screenshot({ path: OUT + '/' + id + '.jpg', type: 'jpeg', quality: 80 });
    if (nav) { bad++; console.log('NG', T, '途中で読み直し', nav); } if (w !== c || !b) { bad++; console.log('NG', T, '勝った数', w, b); } bad += err; console.log(T, '読み直し', nav, '問題', q, '勝った数', w, Math.round((Date.now() - t0) / 1000) + '秒');
  } catch (e) { bad++; console.log('NG', T, '読み直し', nav, String(e.message).slice(0, 700)); await p.screenshot({ path: OUT + '/' + id + '_NG.jpg', type: 'jpeg', quality: 80 }).catch(function () {}); } await cx.close();
}
srv.listen(0, async function () { var br = await pw.chromium.launch(), l = CH.slice(); await Promise.all([1, 2, 3].map(async function () { while (l.length) await one(br, l.shift()); })); await br.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0); });
