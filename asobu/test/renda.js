// お話が閉じた後も同じ所を連打し続けた時、次の画面のボタンまで押さないか（始まりの話 → 主人公選びの「もどる」）。手を止めたら、すぐ押せるか
// [SIZES=…] node asobu/test/renda.js . [写真の出力先]
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0; if (OUT) fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : b); }); });
function is(k, ok, x) { if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, x == null ? '' : x); }
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var br = await pw.chromium.launch();
  await Promise.all((process.env.SIZES || '810x1080,1080x810,412x780').split(',').map(async function (T) {
    var z = T.split('x').map(Number), p = await (await br.newContext({ viewport: { width: z[0], height: z[1] }, hasTouch: true })).newPage(); p.setDefaultTimeout(15000); p.on('pageerror', function (e) { is(T + ' ERR', false, e.message); });
    await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/'); await p.click('#go'); await p.waitForSelector('.story .skip');
    await p.evaluate(function () { window.HIT = []; var on = 1, at = 0; document.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!document.querySelector('.story') && b) HIT.push((b.id || b.className) + ' ' + b.textContent.trim().slice(0, 8)); }); });   // とめた分は、ここまで届かない
    var b = await p.locator('.story .skip').boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2, t = Date.now(), n = 0, end = 0;
    while (Date.now() - t < 20000) { await p.touchscreen.tap(x, y); await p.waitForTimeout(130); if (!await p.locator('.story').count()) { end = end || Date.now(); n++; if (Date.now() - end > 1100) break; } }   // 閉じてから約1.1秒 押し続ける
    is(T + ' 話は閉じた', !!end); var h = await p.evaluate(function () { return HIT; }); is(T + ' 閉じた後の連打 ' + n + '回で、次の画面を押さない', !h.length, h.join(' / ') || null);
    if (OUT) await p.screenshot({ path: OUT + '/' + T + '.jpg', type: 'jpeg', quality: 85 });
    if (!h.length) { await p.waitForTimeout(600); await p.touchscreen.tap(x, y); await p.waitForTimeout(200); var bk = await p.evaluate(function (q) { var e = document.elementFromPoint(q[0], q[1]); return [HIT.join(), e && (e.id || e.className)]; }, [x, y]); console.log('  手を止めた後', JSON.stringify(bk)); await p.evaluate(function () { HIT.length = 0; }); var q = await p.locator('button:visible').last(); await q.tap(); is(T + ' 手を止めた後は押せる', (await p.evaluate(function () { return HIT.length; })) > 0); }
  }));
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log('NG', e.message); process.exit(1); });
