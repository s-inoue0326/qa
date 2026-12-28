// 学年の設定は、大人の確認をしないと変えられない（12-28）。 node asobu/test/gakunen_look.js ルート [絵の出力先]
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0;
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.css': 'text/css' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
srv.listen(0, async function () {
  var br = await pw.chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/';
  await Promise.all((process.env.SIZES || '768x954,360x640').split(',').map(async function (z) {
    try {
      var p = await br.newPage({ viewport: { width: +z.split('x')[0], height: +z.split('x')[1] }, hasTouch: true, deviceScaleFactor: 2 }); p.setDefaultTimeout(20000); p.on('pageerror', function (e) { bad++; console.log('ERR', z, e.message); });
      await p.goto(url); await p.waitForSelector('#go');
      await p.evaluate(async function () { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka); for (var id of ['main', 'p2']) { var s = C.newSave(5); s.hero.name = id === 'main' ? 'アオ' : 'ミドリ'; s.hero.grade = 2; s.hero.lv = 14; s.friend = 'p1'; s.friends = ['p1']; C.setMath(s, 2, 1); C.setKanji(s, 2, 0); s.told = s.hero.won; s.pack = { g: 2, st: {} }; ['intro', 'walk', 'adv', 'craft', 'quiz'].forEach(function (k) { s.seen[k] = 1; }); GameSave.use(id); await GameSave.put(s); } GameSave.use('main'); });
      await p.reload(); await p.waitForSelector('#go'); await p.click('#go'); await p.waitForSelector('#set');
      for (var i = 0; i < 14; i++) { if (await p.locator('.talk').count()) await p.locator('.talk').click({ timeout: 900 }).catch(function () {}); else if (await p.locator('.ov .row button').count()) await p.locator('.ov .row button').last().click({ timeout: 900 }).catch(function () {}); else break; await p.waitForTimeout(250); }
      var A = require('./otona.js'), G = function () { return p.evaluate(async function () { var v = await GameSave.load(); return [!!v.small, v.pack.g]; }); }; await p.click('#set'); await p.waitForSelector('#os'); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_設定.png' });
      await p.click('#os'); is(z + ' おすすめの設定の前に、大人の確認', await p.locator('.osu').count(), 0); await A(p, true); await p.click('.otn [data-a="no"]').catch(function () {}); await p.waitForTimeout(300); is(z + ' まちがえると変えられない', [await p.locator('.osu').count(), await G()], [0, [false, 2]]);
      await p.click('#ad'); await A(p, true); await p.click('.otn [data-a="no"]').catch(function () {}); await p.waitForTimeout(300); is(z + ' 「おうちの方へ」も開かない', await p.locator('.adp').count(), 0);
      await p.click('#os'); await A(p); await p.click('.osu [data-g=y5]'); await p.waitForTimeout(500); is(z + ' 大人は変えられる', (await G())[0], true);
      await p.close();
    } catch (e) { bad++; console.log('NG', z, e.message.split('\n').slice(0, 6).join(' ')); }
  }));
  console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
});
