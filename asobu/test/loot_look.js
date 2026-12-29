// もらった物が飛び出す演出（js/loot.js）：戦いに勝った後を、大きさごとに少しずつ写し、終わりの数が本当の数と合うか・箱がはみ出さないか・さわると飛ばせるかを見る
// [SIZES=412x780,…] [CALM=1 落ち着いた設定] node asobu/test/loot_look.js . <出力先>
require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/loot_look', bad = 0; fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' }, V = /V = '(\?v=\d+)'/.exec(fs.readFileSync(ROOT + '/asobu/js/ui.js', 'utf8'))[1];
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { console.log('404', q.url); r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
var SZ = (process.env.SIZES || '810x1080,1080x810,412x780,360x640,844x390').split(',').map(function (x) { return x.split('x').map(Number); });
function is(k, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('NG', k, JSON.stringify(a), '≠', JSON.stringify(b)); } else console.log('ok', k); }
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', br = await pw.chromium.launch();
  await Promise.all(SZ.map(async function (z) {
    var cx = await br.newContext({ viewport: { width: z[0], height: z[1] }, hasTouch: true }), p = await cx.newPage(), T = z.join('x'); p.setDefaultTimeout(20000); p.on('pageerror', function (e) { bad++; console.log('ERR', T, e.message); }); var H = await require('./play.js')(p);
    await p.goto(url); await p.waitForSelector('#go');
    await p.evaluate(async function (a) {
      var g = function (f) { return fetch('data/' + f).then(function (r) { return r.json(); }); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(77);
      s.hero.name = 'アオ'; s.hero.lv = 40; s.hero.w = 'w4'; s.friend = 'p3'; s.friends = ['p3']; s.hero.grade = 2; s.grade.kanji = 2; s.seen = { den: 1, intro: 1, craft: 1, walk: 1, adv: 1, quiz: 1, type: 1, fuse: 1, def: 1 }; s.opt.nokami = 1; s.opt.still = a.calm; C.setMath(s, 2, 1); C.setKanji(s, 2, 0); s.pot = 1;
      s.live = { k: 'battle', v: a.v, n: 2, foes: ['e01'], idx: 0, wild: true }; GameSave.use('main'); await GameSave.put(s);
    }, { v: V, calm: !!process.env.CALM });
    var data = function () { return p.evaluate(function () { return GameSave.load(); }); }, b0 = await data(); await p.reload(); await p.click('#go'); await p.waitForSelector('.cmd [data-m]'); await p.evaluate(function () { Clock.boost = 8; });
    for (var i = 0; i < 200 && !await p.locator('.lt').count(); i++) { if (await p.locator('.wr').count()) await H.write(); else if (await p.locator('.cmd [data-m]:not([disabled])').count()) await p.locator('.cmd [data-m]:not([disabled])').first().click({ timeout: 800 }).catch(function () {}); else if (await p.locator('.cmd [data-q]:not([disabled])').count()) { await p.evaluate(function () { Clock.boost = 1; }); await H.quiz().catch(function () {}); } await p.waitForTimeout(25); }
    for (i = 0; i < 6; i++) { await p.screenshot({ path: OUT + '/' + T + '_' + i + '.jpg', type: 'jpeg', quality: 80 }); await p.waitForTimeout(130); }
    await p.waitForFunction(function () { return !document.querySelector('.lt-p'); }); await p.waitForTimeout(200); await p.screenshot({ path: OUT + '/' + T + '_9.jpg', type: 'jpeg', quality: 85 });
    var r = await p.evaluate(function () { return [].map.call(document.querySelectorAll('.lt-c'), function (c) { var q = c.getBoundingClientRect(); return { n: +c.querySelector('b').textContent.slice(1), out: q.left < 0 || q.right > innerWidth || q.top < 0 }; }); }), b1 = await data(), bag = function (s) { return Object.keys(s.bag).reduce(function (n, k) { return n + s.bag[k]; }, 0); };
    is(T + ' 石の数', r[0].n, bag(b1) - bag(b0)); is(T + ' コインの数', r[1].n >= 0 && b1.coin - b0.coin >= r[1].n, true); is(T + ' はみ出し', r.some(function (x) { return x.out; }), false); is(T + ' 次へ', await p.locator('#nx').isVisible(), true);
    await p.click('#nx'); await p.waitForTimeout(300); is(T + ' 残らない', await p.locator('.lt').count(), 0);
    await p.evaluate(function () { Clock.boost = 1; Loot.play([{ img: '../game/items/coin.webp', n: 12, name: 'コイン' }], { big: 1 }); }); await p.waitForTimeout(250); await p.screenshot({ path: OUT + '/' + T + '_b.jpg', type: 'jpeg', quality: 80 }); await p.mouse.click(5, z[1] - 5); await p.waitForTimeout(60); is(T + ' さわると飛ばせる', await p.evaluate(function () { return [document.querySelectorAll('.lt-p').length, document.querySelector('.lt-c b').textContent]; }), [0, '＋12']);
  }));
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log('NG', e.message); process.exit(1); });
