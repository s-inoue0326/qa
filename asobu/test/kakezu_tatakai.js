// PLAYWRIGHT=… node asobu/test/kakezu_tatakai.js <qaフォルダ> [写真の出力先] … 本物の戦いの中で出た かけ算の文章題に、絵のヒントのボタンが出て、まちがえた後も切れずに答えられるか。SIZES で大きさ
process.env.IN = '1'; require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0; if (OUT) fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } if (/js\/ui\.js$/.test(f)) b = String(b).replace('/*END*/', 'window.__t = { save: function () { return s; }, put: save };/*END*/'); r.writeHead(200, { 'Content-Type': MT[path.extname(f)] || 'text/plain' }); r.end(b); }); });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
var D = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10), PK = { v: 1, packs: [{ id: 'p261230z', d: D, g: 2, t: 'かけ算の いみ', q: [['ふくろが 2つ あります。中の あめは、6こと 6こです。あめは 1ふくろに 何《なん》こずつ ありますか？', '6こずつ', '2こずつ', '12こずつ', 'どの ふくろにも 6こ 入っているね。']] }] };
setTimeout(function () { console.log('時間切れ'); process.exit(2); }, 100000);
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var br = await pw.chromium.launch();
  await Promise.all((process.env.SIZES || '810x1080,1080x810,390x844,844x390,667x375').split(',').map(one)); console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); process.exit(bad ? 1 : 0);
  async function one(z) {
    var wh = z.split('x').map(Number), p = await br.newPage({ viewport: { width: wh[0], height: wh[1] } }), n = 0; p.setDefaultTimeout(15000); p.on('pageerror', function (e) { bad++; console.log('ERR', z, e.message); });
    await p.route('https://raw.githubusercontent.com/**', function (r) { r.fulfill({ json: PK, headers: { 'Access-Control-Allow-Origin': '*' } }); }); await require('./play.js')(p, false); await p.addInitScript(function () { document.addEventListener('DOMContentLoaded', function () { if (window.Quiz) Quiz.kaite = function () { return null; }; }); });   // 「1つ分」を聞く絵のヒントを見るため、順に聞く形（kotaekaite.js）には替えない
     
    var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/'; await p.goto(url); await p.waitForSelector('#go'); await p.waitForTimeout(800);
    await p.evaluate(function () { var s = __t.save(); s.friend = 'p1'; s.friends = ['p1']; s.hero.name = 'テスト'; s.hero.grade = 2; s.pack = { g: 2, st: {} }; s.clear = 4; s.ended = true; s.told = 0; s.sk = 0, s.pos = [21, 47]; s.warp = { w1: 1 }; s.seen = { intro: 1, cavein: 1, walk: 1, adv: 1, quiz: 1, def: 1, craft: 1 }; return __t.put(); }); await p.reload(); await p.waitForSelector('#pk'); await p.click('#go'); await p.click('#ag');
    var L = require('./tatakau.js')(p, function (q, l) { return l[0]; });
    var look = async function (k) {
      await p.waitForTimeout(300); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_戦' + ++n + k + '.png' });
      is(z + ' ' + k + ' 切れ・重なりなし', await p.evaluate(function () {
        var c = document.querySelector('.kzp') || document.querySelector('.cmd'), v = [].filter.call(c.querySelectorAll('button,.qz,.qn'), function (e) { return e.getBoundingClientRect().width && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.kzg'); }), B = [];
        v.forEach(function (e, i) { var r = e.getBoundingClientRect(), nm = e.className + ':' + e.textContent.slice(0, 9); if (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1 || r.top < -1 || e.scrollWidth > e.clientWidth + 2) B.push('切れ ' + nm); v.slice(i + 1).forEach(function (f) { if (e.contains(f)) return; var s = f.getBoundingClientRect(); if (Math.min(r.right, s.right) - Math.max(r.left, s.left) > 3 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 3) B.push('重なり ' + nm + '×' + f.className + ':' + f.textContent.slice(0, 9)); }); }); return B;
      }), []);
    };
    var look0 = look; look = async function (k) { await look0(k); is(z + ' ' + k + ' ボタンが さわれる', await require('./ataru.js')(p, '.cmd'), []); };
    await L.run(function (c) { return c.q && c.ky; }); await look('問題'); is(z + ' ヒントのボタン', await p.locator('.cmd .hd [data-kz]:visible').count(), 1);
    await L.key('14'); await p.waitForSelector('.cmd .kzin', { state: 'attached' }); await p.waitForFunction(function () { return !document.querySelector('.cmd.hold'); }); await look('まちがい'); await L.key('2'); await p.waitForSelector('.kzo'); await look('絵');
    await p.locator('.kzo .kzc').first().click(); await p.waitForTimeout(550); for (var i = 0; i < 6; i++) await p.click('.kzg', { position: { x: 60, y: 60 } }); await p.waitForSelector('.kzd .go'); await p.waitForTimeout(550); await p.click('.kzd .go'); await p.waitForSelector('.kzo', { state: 'detached' }); await look('もどった後'); await L.key('6'); await p.waitForTimeout(600);
    is(z + ' 正解になる', await p.evaluate(function () { return !document.querySelector('.cmd .kyp [data-y]:not([disabled])'); }), true); await p.close();
  }
})().catch(function (e) { console.log('とまった', e.message.slice(0, 900)); process.exit(1); });
