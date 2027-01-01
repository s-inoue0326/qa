// 仲間の画面と、地図から飛ぶワープ。 node asobu/test/nakama_look.js ルート [絵の出力先]
require('./tobasu.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0;
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
srv.listen(0, async function () {
  var br = await pw.chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/';
  await Promise.all((process.env.SIZES || '390x844,360x640,810x1010,1080x650').split(',').map(async function (z) {
    try {
      var p = await br.newPage({ viewport: { width: +z.split('x')[0], height: +z.split('x')[1] } }); p.setDefaultTimeout(12000); p.on('pageerror', function (e) { bad++; console.log('ERR', z, e.message); });
      var shot = async function (k) { await p.waitForTimeout(350); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_' + k + '.png' }); is(z + ' ' + k + ' 横に切れない', await p.evaluate(function () { return [].filter.call(document.querySelectorAll('.pal *,.tabs button,.plg button,.top button,.mpb button'), function (b) { var r = b.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map(function (b) { return b.className || b.tagName; }); }), []); };
      await p.goto(url); await p.click('#go'); await p.click('.skip'); await p.click('#kok'); await p.click('.osu [data-g=g2]'); await p.click('[data-k=ア]'); await p.click('[data-a=ok]'); await p.click('[data-f=p1]'); await p.click('#ok'); await require('./kamio.js')(p);
      await p.evaluate(async function () { var s = await GameSave.load(); s.clear = 4; s.pos = [9, 57]; s.told = s.hero.won; s.hero.lv = 9; s.friends = ['p1', 'p2', 'p3', 'k137', 'k143', 'k001']; s.bag = { hi: 9, ku: 9, tu: 9, ka: 9, mi: 9, li: 9, ya: 9 }; s.hero.pal = { k137: { n: 9, d: 1, st: 1 } }; s.warp = { w1: 1, w2: 1, w5: 1 }; ['walk', 'adv', 'craft', 'quiz', 'type', 'home'].forEach(function (k) { s.seen[k] = 1; }); s.live = null; await GameSave.put(s); }); await p.reload(); await p.click('#go'); await p.waitForSelector('#isl'); await p.waitForTimeout(500);
      while (await p.locator('.talk').count()) { await p.locator('.talk').click({ timeout: 700 }).catch(function () {}); await p.waitForTimeout(150); }
      await p.click('#isl'); await p.waitForSelector('.pal'); await shot('1今の子'); is(z + ' 今の子には、行くボタンが無い', await p.locator('#gt').count(), 0);
      await p.click('[data-f=k137]'); await p.waitForSelector('#gt'); await shot('2くらべる'); is(z + ' 見ただけでは替わらない', await p.evaluate(async function () { return (await GameSave.load()).friend; }), 'p1'); is(z + ' 進化まで', /進化まで 考えると のびるよ/.test(await p.evaluate(function () { var b = document.querySelector('.ple').cloneNode(true); b.querySelectorAll('rt').forEach(function (r) { r.remove(); }); return b.textContent; })), true);
      await p.click('#gt'); await p.waitForSelector('.pln'); is(z + ' いっしょに行く', await p.evaluate(async function () { return (await GameSave.load()).friend; }), 'k137');
      await p.click('[data-tb=b]'); await p.waitForSelector('[data-tb=b].on'); await shot('3家'); await p.click('#bk'); await p.waitForSelector('#ov'); await p.click('#ov'); await p.waitForSelector('.mpw'); await shot('4地図');
      is(z + ' 石の数', [await p.locator('.mpw').count(), await p.locator('.mpw.no').count()], [5, 2]); await p.locator('.mpw.no').first().click(); await p.waitForTimeout(150); is(z + ' まだの所へは飛べない', await p.locator('.mpw').count(), 5);
      await p.locator('.mpw', { hasText: '森' }).click(); await p.click('.flyq [data-i="0"]'); await p.waitForFunction(function () { return !document.querySelector('.ov') && window.Walk && Walk.now && Walk.now.canvas.isConnected && Walk.now.pos()[1] === 47; }); is(z + ' 押すと飛ぶ', await p.evaluate(function () { return Walk.now.pos(); }), [14, 47]);
    } catch (e) { bad++; console.log('NG', z, e.message.split('\n').slice(0, 12).join(' ')); }
  })); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
});
