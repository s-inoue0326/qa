// 動く絵のお話（town.json の tale の e）を、1枚ずつ、動き終わった形と途中の形で写す。
// [CH=2] node asobu/test/ehon_look.js <qaフォルダ> <出力先> [1080x810,390x844 など]
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/ehon', bad = 0;
var SIZE = (process.argv[4] || '1080x810').split(','), CH = +(process.env.CH || 2), A = JSON.parse(fs.readFileSync(ROOT + '/asobu/data/town.json', 'utf8')), MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
fs.mkdirSync(OUT, { recursive: true });
var srv = http.createServer(function (q, r) { fs.readFile(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])).replace(/\/$/, '/index.html'), function (e, b) { if (e && /img\//.test(q.url)) { bad++; console.log('NG 絵が無い', q.url); } r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(q.url.split('?')[0]) || '.html'] || 'application/octet-stream' }); r.end(b); }); });
srv.listen(0, async function () {
  var br = await pw.chromium.launch(), T = CH === 1 ? Object.assign({ asks: [] }, A.tale.one) : A.tale.list[CH - 2], L = CH === 1 ? [['着いた時', T.start, ''], ['1昔話', T.e, 'den']] : [['着いた時', T.e, '']], hero = { '{hero}': 'boy/'+fs.readdirSync(ROOT+'/asobu/img/boy').filter(function(f){return /w0_idle/.test(f)})[0].replace('.webp',''), '{pal}': 'kid/k001_2_idle' };
  T.asks.forEach(function (a, i) { if (a.e) L.push([(i + 1) + (a.den ? '昔話' : '本当'), a.e, a.den ? 'den' : 'hon']); if (a.eh) L.push([(i + 1) + '本当', a.eh, 'hon']); });
  for (var z of SIZE) { var jobs = []; L.forEach(function (g) { (g[1] || []).forEach(function (x, n) { jobs.push([g[0] + n, x, g[2]]); }); });
    await Promise.all(jobs.map(async function (j) {
      var p = await br.newPage({ viewport: { width: +z.split('x')[0], height: +z.split('x')[1] } }); p.on('pageerror', function (e) { bad++; console.log('NG', j[0], e.message); });
      await p.goto('http://localhost:' + srv.address().port + '/asobu/'); await p.waitForFunction(function () { return window.Story && window.Clock; });
      await p.evaluate(function (a) { a[0].ac = (a[0].ac || []).map(function (c) { return Object.assign({}, c, { i: a[2][c.i] || c.i }); }); if (!a[0].ac.length) delete a[0].ac; window.Yomi = null; Story.play([a[0]], { tag: a[1], land: a[3] }); }, [j[1], j[2], hero, T.land]);
      await p.waitForTimeout(900); await p.screenshot({ path: OUT + '/' + z + '_' + j[0] + '_a.jpg', type: 'jpeg', quality: 82 }); await p.waitForTimeout(4800); await p.screenshot({ path: OUT + '/' + z + '_' + j[0] + '_b.jpg', type: 'jpeg', quality: 82 }); await p.close();
    })); }
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK');
});
