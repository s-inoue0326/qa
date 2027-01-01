// 名前などを文字の表で入れる画面（ui.js の naming）。どの文字も押せて、下のボタンの列と重ならないか。 node asobu/test/moji_look.js ルート [絵の出力先]
// 2026-12-27 本人の写真「画面のバグ」：iPad の Safari で、下に貼り付ける（position:sticky）ボタンの列が表の真ん中に出た。貼り付けはやめ、表だけがスクロールする作りにした
require('./tobasu.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0;
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
srv.listen(0, async function () {
  var br = await pw.chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/';
  for (var z of (process.env.SIZES || '768x910,768x600,1024x660,412x780,360x560,667x330').split(',')) try {
    var p = await br.newPage({ viewport: { width: +z.split('x')[0], height: +z.split('x')[1] } }); p.setDefaultTimeout(12000); p.on('pageerror', function (e) { bad++; console.log('ERR', z, e.message); });
    var look = async function (k) {
      await p.waitForSelector('.kana'); await p.waitForTimeout(300); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_' + k + '.png' });
      is(z + ' ' + k, await p.evaluate(function () {
        var o = document.querySelector('.ov:has(.kana)'), l = [], K = o.querySelector('.kana').getBoundingClientRect(), B = o.querySelector('.kb').getBoundingClientRect(), hit = function (b, s) { var r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!e || e.closest('button') !== b) l.push(s + b.textContent); };
        o.querySelectorAll('.kb button').forEach(function (b) { var d = b.disabled; hit(b, ''); }); if (B.top < K.bottom - 1) l.push('表とボタンが重なる'); if (K.height < 90) l.push('表が低い' + Math.round(K.height));
        for (var e = o.querySelector('.kb'); e && e !== o; e = e.parentElement) if (getComputedStyle(e).position === 'sticky') l.push('貼り付け'); o.querySelectorAll('.kana button').forEach(function (b) { b.scrollIntoView({ block: 'nearest' }); hit(b, ''); }); o.querySelector('.kana').scrollTop = 0; return l;
      }), []);
    };
    await p.goto(url); await p.click('#go'); await p.click('.skip'); await p.click('#kok'); await p.click('.osu [data-g=g2]'); await look('主人公'); await p.click('[data-k=ア]'); await p.click('[data-k=ト]'); await p.click('[data-a=ok]'); await p.click('[data-f=p1]'); await p.click('#ok'); await require('./kamio.js')(p);
    await p.evaluate(async function () { var s = await GameSave.load(); s.met = { p1: 1, e01: 1 }; s.beaten = { e01: 2 }; s.told = s.hero.won; ['walk', 'adv', 'craft', 'quiz', 'type', 'home'].forEach(function (k) { s.seen[k] = 1; }); await GameSave.put(s); }); await p.reload(); await p.click('#go'); await p.waitForSelector('#dic');
    for (var i = 0; i < 20 && await p.locator('.talk').count(); i++) { await p.locator('.talk').click({ timeout: 700 }).catch(function () {}); await p.waitForTimeout(150); }
    await p.click('#dic'); await p.waitForTimeout(500); var fb = p.locator('button', { hasText: 'で' }).filter({ hasText: '名' }).first(); await fb.click(); await p.waitForTimeout(400); if (await p.locator('.kana').count()) await look('名前で探す'); else if (OUT) await p.screenshot({ path: OUT + '/' + z + '_探す.png' });
    await p.close();
  } catch (e) { bad++; console.log('NG', z, e.message.split('\n').slice(0, 8).join(' ')); }
  console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
});
