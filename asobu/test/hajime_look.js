// はじめの画面の大きいボタン（lead()）。 node asobu/test/hajime_look.js ルート [絵の出力先]
// はじめて＝あそぶ、宿題なし＝宿題を食べさせる、届いた日＝宿題を始める、やりかけ＝宿題の続き、小さい子＝あそぶ
require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0;
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' }, d = new Date(), D = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2), ID = 'p' + D.slice(2).replace(/-/g, '') + 'k';
var PK = { v: 1, packs: [{ id: ID, d: D, g: 2, t: 'たし算', q: Array.from({ length: 9 }, function (_, i) { return [(i + 1) + ' ＋ 1 は？', String(i + 2), String(i + 4), String(i + 5), (i + 1) + ' ＋ 1 ＝ ' + (i + 2)]; }) }] };
var WANT = { hajimete: ['go', 'あそぶ'], nashi: ['tr', '📷 宿題を食べさせる'], todoita: ['go', '宿題を始めるあと9問'], tochu: ['go', '宿題の続きあと8問'], chiisai: ['go', 'あそぶ'] };
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
var srv = http.createServer(function (q, r) { var f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
srv.listen(0, async function () {
  var br = await pw.chromium.launch();
  for (var z of (process.env.SIZES || '412x780,360x640,810x1010,1080x650,667x375').split(',')) {
    var cx = await br.newContext({ viewport: { width: +z.split('x')[0], height: +z.split('x')[1] } }), p = await cx.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', function (e) { bad++; console.log('ERR', z, e.message); });
    await require('./play.js')(p, PK); await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/'); await p.waitForSelector('#go');
    for (var k of Object.keys(WANT)) {
      if (k !== 'hajimete') {
        await p.evaluate(async function (a) {
          var k = a[0], D = a[1], ID = a[2], g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5);
          s.hero.name = 'アオ'; s.clear = 4; s.friends = ['p1']; s.friend = 'p1'; s.seen.intro = 1; C.setMath(s, 1, 1); C.setKanji(s, 1, 0); s.pack = { g: k === 'todoita' || k === 'tochu' ? 2 : 0, st: {} }; if (k === 'nashi') { s.pack.g = 2; s.pack.st[ID] = {}; for (var i = 0; i < 9; i++) s.pack.st[ID][i] = { r: 9, d: D, n: 1, w: 0 }; }
          if (k === 'chiisai') s.small = { age: 5, lv: {}, n: 0 }; if (k === 'tochu') { C.packs = function () { return Pack.all(); }; C.owDay(s, D); C.packDone(s, { k: ID + ':0', right: true, sec: 3 }, D); } await GameSave.put(s);
        }, [k, D, ID]); await p.reload(); await p.waitForSelector('#go');
      }
      await p.waitForTimeout(600); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_' + k + '.png' });
      var r = await p.evaluate(function () { var tx = function (b) { var c = b.cloneNode(true); c.querySelectorAll('rt').forEach(function (x) { x.remove(); }); return c.textContent.trim(); }, b = document.querySelector('.gos>.go'); return { b: [b.id, tx(b)], n: document.querySelectorAll('.gos .go').length, sm: [].map.call(document.querySelectorAll('.sb1 button'), function (x) { return x.id; }), cut: [].filter.call(document.querySelectorAll('.gos button,.gos .tyg'), function (x) { var q = x.getBoundingClientRect(); return q.right > innerWidth + 1 || q.bottom > innerHeight + 1 || x.scrollWidth > x.clientWidth + 2; }).map(function (x) { return x.id; }) }; });
      is(z + ' ' + k + ' 大きいボタン', r.b, WANT[k]); is(z + ' ' + k + ' 大きいのは1つ', r.n, 1); is(z + ' ' + k + ' 小さいボタン', r.sm, [WANT[k][0] === 'go' ? 'tr' : 'go', 'ot']); is(z + ' ' + k + ' 切れない', r.cut, []);
      if (k === 'nashi' || k === 'tochu') { await p.click('#go'); await p.waitForSelector(k === 'nashi' ? '#fd' : '.arena,.cmd,.ov'); is(z + ' ' + k + ' 押すと始まる', await p.locator('.ttl').count(), 0); }
    } await cx.close();
  } console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
});
