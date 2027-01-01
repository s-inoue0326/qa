// はじめの画面の「ピアノ」の入口：ピアノを使った端末にだけ出る・はみ出さない・行って戻れる。 node asobu/test/piano_iri.js ルート [絵の出力先]
require('./tobasu.js');   // 始まりの物語は、全部とばす
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0;
var MT = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
function look() {   // ボタンどうしの重なり・画面の外・字のはみ出し
  var l = [], E = [].filter.call(document.querySelectorAll('.ttl button'), function (e) { return e.offsetWidth; }), n = function (e) { return e.id || e.textContent; };
  if (document.documentElement.scrollWidth > innerWidth) l.push('横にはみ出す');
  E.forEach(function (e, i) { var a = e.getBoundingClientRect(); if (a.left < -1 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1 || a.top < -1) l.push(n(e) + ' 画面の外'); if (e.scrollWidth > e.clientWidth + 2) l.push(n(e) + ' 字がはみ出す'); E.slice(i + 1).forEach(function (f) { var b = f.getBoundingClientRect(); if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) l.push(n(e) + '×' + n(f)); }); });
  return l;
}
srv.listen(0, async function () {
  var br = await pw.chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/';
  await Promise.all((process.env.SIZES || '768x954,954x768,1024x690,412x780,390x780,360x640,844x390').split(',').map(async function (z) {
    try {
      var x = await br.newContext({ viewport: { width: +z.split('x')[0], height: +z.split('x')[1] }, hasTouch: true }), p = await x.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', function (e) { bad++; console.log('ERR', z, e.message); });
      await p.clock.install({ time: new Date('2026-12-28T10:00:00') }); await p.goto(url); await p.waitForSelector('#go');
      var put = function (small) { return p.evaluate(async function (small) { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5); s.hero.name = 'ハヤテマル'; s.hero.grade = 3; s.hero.lv = 20; s.friend = 'p1'; s.friends = ['p1']; s.seen.intro = 1; if (small) s.small = { age: 5, lv: {}, n: 0 }; await GameSave.put(s); }, small); };
      var re = async function () { await p.reload(); await p.waitForSelector('#go', { state: 'attached' }); await p.waitForTimeout(700); };
      await put(false); await re(); is(z + ' ピアノを使っていない端末には出ない', await p.locator('#pn').count(), 0); var before = await p.evaluate(look);
      await p.evaluate(function () { localStorage.setItem('qa_piano', JSON.stringify({ set: { p: 0, k: 1, d: 0 }, days: [] })); }); await re();
      if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await p.screenshot({ path: OUT + '/' + z + '.png' }); }
      is(z + ' ピアノを使った端末には出る', await p.locator('#pn').isVisible(), true); is(z + ' 重なり・はみ出しが増えない', (await p.evaluate(look)).filter(function (q) { return before.indexOf(q) < 0; }), []);
      await p.click('#pn'); await p.waitForSelector('#ma #g'); is(z + ' さわる前から もどれる', await p.locator('#ad').isVisible(), true); if (!await p.locator('#lv').isVisible()) await p.click('#g'); await p.waitForSelector('#ad'); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_ピアノ.png' }); is(z + ' ピアノの画面：横にはみ出さない', await p.evaluate(function () { return document.documentElement.scrollWidth <= innerWidth; }), true);
      await p.click('#lv'); await p.waitForSelector('.stage.zz + .say ~ .foot #ad'); await p.click('#id'); await p.click('#ad'); await p.waitForSelector('#pn'); is(z + ' もどれる', new URL(p.url()).pathname, '/asobu/');
      await p.goto(url + 'piano/'); await p.waitForSelector('#ma #g'); if (!await p.locator('#lv').isVisible()) await p.click('#g'); await p.waitForSelector('#lv'); is(z + ' 直接ひらいた時は、もどるボタンなし', await p.locator('#ad').count(), 0);
      x = await br.newContext({ viewport: { width: +z.split('x')[0], height: +z.split('x')[1] } }); p = await x.newPage(); await p.clock.install({ time: new Date('2026-12-28T10:00:00') }); await p.goto(url); await p.waitForSelector('#go'); await put(true); await p.evaluate(function () { localStorage.setItem('qa_piano', '{}'); }); await re(); is(z + ' 小さい子の画面には出ない', await p.locator('#pn').count(), 0);
    } catch (e) { bad++; console.log('NG', z, e.message.split('\n')[0]); }
  }));
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : '全部 OK'); process.exit(bad ? 1 : 0);
});
