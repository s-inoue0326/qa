// PLAYWRIGHT=… node asobu/test/yame_look.js <qaフォルダ> … やめた時の記録（js/yame.js）を実際のブラウザで。閉じる→開く で、記録に1行だけ残るか
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), bad = 0, MT = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var br = await pw.chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), cx = await br.newContext({ viewport: { width: 1080, height: 810 }, hasTouch: true }), p = await cx.newPage(), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/';
  p.setDefaultTimeout(20000); p.on('pageerror', function (e) { bad++; console.log('ERR', e.message); });
  var db = function () { return p.evaluate(function () { return GameSave.load(); }); }, ago = function (ms) { return p.evaluate(function (ms) { var l = JSON.parse(localStorage.getItem('kids_yame') || '[]'); l.forEach(function (e) { e.t -= ms; }); localStorage.setItem('kids_yame', JSON.stringify(l)); return l; }, ms); };
  var hide = function (h) { return p.evaluate(function (h) { Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return h; } }); document.dispatchEvent(new Event('visibilitychange')); if (h) window.dispatchEvent(new Event('pagehide')); }, h); };
  await p.goto(url); await p.waitForSelector('#go');
  await p.evaluate(async function () { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5); s.hero.name = 'アオ'; s.hero.lv = 14; s.hero.grade = 1; s.friend = 'p1'; s.friends = ['p1']; C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); s.clear = 8; s.ended = true; await GameSave.put(s); });
  await p.reload(); await p.waitForSelector('#go'); await p.waitForTimeout(2000); await p.evaluate(function () { localStorage.removeItem('kids_yame'); });
  await hide(true); var l = await ago(0); is('閉じると1つだけ置く', [l.length, l[0] && l[0].i, l[0] && l[0].p, l[0] && l[0].w], [1, 'main', 'ttl', '']); is('閉じただけでは記録に入れない', (await db()).yame, undefined);
  await hide(false); await p.waitForTimeout(2500); is('すぐ戻った時は数えない', [(await db()).yame, (await ago(0)).length], [undefined, 0]);
  await p.evaluate(function () { localStorage.setItem('kids_rimo', JSON.stringify({ n: 1, end: 1, at: Date.now() - 20 * 36e5 })); });
  await hide(true); await ago(10 * 60000); await p.reload(); await p.waitForSelector('#go'); await p.waitForTimeout(3500); var y = (await db()).yame || []; is('開き直すと記録に1行', [y.length, y[0] && y[0].w, y[0] && y[0].b > 595 && y[0].b < 620, (await ago(0)).length], [1, '', true, 0]);
  await p.reload(); await p.waitForSelector('#go'); await p.waitForTimeout(3000); is('もう一度開いても増えない', (await db()).yame.length, 1);
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log('NG', e.stack); process.exit(1); });
