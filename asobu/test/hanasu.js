// 話しかけるまで話さない：人に当たっても始まらず、すり抜けられる。A か直接さわると始まる。 node asobu/test/hanasu.js ルート [絵の出力先]
require('./tobasu.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0;
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
srv.listen(0, async function () {
  var br = await pw.chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', EV = JSON.parse(fs.readFileSync(ROOT + '/asobu/data/field.json')).ev, at = function (id) { return EV.filter(function (e) { return e.id === id; })[0].at; };
  await Promise.all(['390x844', '1080x650'].map(async function (z) {
    try {
      var p = await br.newPage({ viewport: { width: +z.split('x')[0], height: +z.split('x')[1] } }); p.setDefaultTimeout(9000); p.on('pageerror', function (e) { bad++; console.log('ERR', z, e.message); });
      await p.goto(url); await p.click('#go'); await p.click('.skip'); await p.click('#kok'); await p.click('.osu [data-g=g2]'); await p.click('[data-k=ア]'); await p.click('[data-a=ok]'); await p.click('[data-f=p1]'); await p.click('#ok'); await require('./kamio.js')(p);
      var put = async function (pos) { await p.evaluate(async function (q) { var s = await GameSave.load(); s.clear = 4; s.pos = q; s.live = null; s.told = s.hero.won; s.warp = { w1: 1, w2: 1 }; ['walk', 'adv', 'craft', 'quiz', 'type', 'home'].forEach(function (k) { s.seen[k] = 1; }); await GameSave.put(s); }, pos); await p.reload(); await p.click('#go'); await p.waitForFunction(function () { return window.Walk && Walk.now && Walk.now.canvas.isConnected; }); await p.waitForTimeout(400); while (await p.locator('.talk').count()) { await p.locator('.talk').click({ timeout: 700 }).catch(function () {}); await p.waitForTimeout(150); } };
      var step = async function (d, n) { for (var i = 0; i < n; i++) { await p.keyboard.press(d, { delay: 80 }); await p.waitForTimeout(420); } }, talks = function () { return p.locator('.talk,.ov,.shop').count(); }, pos = function () { return p.evaluate(function () { return Walk.now.pos(); }); };
      var a = at('h_kodomo'); await put([a[0] - 1, a[1]]); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_印.png' });
      await step('ArrowRight', 1); is(z + ' 人の所を通れる', [await pos(), await talks()], [a, 0]); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_重なり.png' });
      await p.evaluate(function () { Walk.now.act(); }); await p.waitForSelector('.talk'); is(z + ' Aで話す', 1, 1);
      a = at('h_osa'); await put([a[0], a[1] + 1]); var q = await p.evaluate(function (a) { return Walk.now.screen(a[0], a[1]); }, a); await p.mouse.click(q[0], q[1] - 6); await p.waitForSelector('.talk'); is(z + ' さわって話す', 1, 1);
      a = at('race'); await put([a[0], a[1] + 1]); await step('ArrowUp', 2); is(z + ' 建物に当たっても始まらない', [await pos(), await talks()], [[a[0], a[1] + 1], 0]); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_入口.png' });
      await p.evaluate(function () { Walk.now.act(); }); await p.waitForSelector('.ov,.talk'); is(z + ' Aで入る', 1, 1);
      a = at('n5a'); await put([a[0], a[1] + 1]); await step('ArrowUp', 1); await p.waitForSelector('.talk,.arena,.ov'); is(z + ' 次の敵は、当たれば始まる', 1, 1);
    } catch (e) { bad++; console.log('NG', z, e.message.split('\n')[0]); }
  })); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
});
