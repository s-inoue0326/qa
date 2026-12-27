// 5・6さい と小学生で、今日の分が終わった後（冒険へもどる・はじめの画面へ・開き直し）を、本物の画面で確かめる点検。PLAYWRIGHT=… node asobu/test/owari_look.js <qaフォルダ> <出力先>
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_owari', bad = 0;
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
fs.mkdirSync(OUT, { recursive: true });
var srv = http.createServer(function (q, r) {
  var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); });
});
function ok(t, v) { if (!v) bad++; console.log(v ? 'ok' : 'NG', t); }

async function run(br, key) {
  var cx = await br.newContext({ viewport: { width: 1024, height: 698 }, hasTouch: true }), p = await cx.newPage(), shot = function (k) { return p.screenshot({ path: OUT + '/' + key + '_' + k + '.jpg', type: 'jpeg' }); };
  p.on('pageerror', function (e) { ok(key + ' エラー ' + e.message, false); });
  var start = async function () { await p.reload(); await p.waitForSelector('#go'); await p.click('#go'); };
  var fill = function () { return p.evaluate(async function () { var s = await GameSave.load(); s.ow.go = 0; s.ow.ok = s.ow.n = s.ow.N; s.ow.end = 0; await GameSave.put(s); }); };   // 今日の分を全部解いたことにする
  await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/'); await p.waitForSelector('#go');
  await p.evaluate(async function (k) {
    var g = async function (f) { return (await fetch('data/' + f)).json(); }, R = await g('rules.json'), C = GameCore.make(R, GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5); C.osusume(s, k, false, window.Chiisai);
    s.hero.name = 'アオ'; s.hero.lv = 6; s.hero.grade = 1; s.friend = 'p1'; s.friends = ['p1']; s.clear = 3; s.pos = [19, 37];
    ['intro', 'walk', 'adv', 'craft', 'cave', 'def', 'fuse', 'move', 'home', 'n1', 'n2', 'n3', 'quiz', 'type', 'shop'].forEach(function (x) { s.seen[x] = 1; }); await GameSave.put(s);
  }, key);
  await start(); await p.waitForSelector('#fd'); await p.waitForTimeout(800); await fill();
  await start(); await p.waitForSelector('#mo', { timeout: 15000 }); await shot('1終わり'); ok(key + ' 続けるボタンの文', /冒険へもどる/.test(await p.evaluate(function () { var c = document.querySelector('#mo').cloneNode(true); c.querySelectorAll('rt').forEach(function (e) { e.remove(); }); return c.textContent; })));
  await p.click('#mo'); await p.waitForTimeout(2500); await shot('2続ける'); ok(key + ' 押したら冒険にもどる', await p.locator('#fd').count() && !await p.locator('.chm').count());
  await fill(); await start(); await p.waitForSelector('#fin', { timeout: 15000 }); await p.click('#fin'); await p.waitForTimeout(1500); await shot('3はじめの画面へ'); ok(key + ' はじめの画面（小さい子の入口ではない）', await p.locator('.ttl').count() && !await p.locator('.chm').count());
  // 終わった日に開き直しても、行き止まりにならない。大きいボタン1つで冒険へ
  await p.reload(); await p.waitForSelector('.ttl'); await p.waitForTimeout(1500); await shot('4開き直し'); await p.locator('#mo,#go').first().click(); await p.waitForTimeout(2500); await shot('5冒険'); ok(key + ' 開き直しても、冒険へもどれる', await p.locator('#fd').count() && !await p.locator('.chm').count());
  await cx.close();
}
srv.listen(0, async function () {
  var br = await pw.chromium.launch(); try { for (var k of ['y5', 'g2']) await run(br, k); } catch (e) { ok(e.message.slice(0, 300), false); }
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
});
