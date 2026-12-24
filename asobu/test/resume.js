// PLAYWRIGHT=… node asobu/test/resume.js <qaフォルダ> <写真の出力先> … 「つづきから」と、保存・読み込みに失敗したときの動きを実際のブラウザで試す
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_resume', bad = 0;
fs.mkdirSync(OUT, { recursive: true }); var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', br = await pw.chromium.launch(), cx = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await cx.addInitScript(function () {   // 失敗のまね：window.name に putNG / getNG が入っている間だけ失敗させる
    var P = IDBObjectStore.prototype, put = P.put, get = P.get; P.put = function () { if (/putNG/.test(window.name)) throw new DOMException('full', 'QuotaExceededError'); return put.apply(this, arguments); }; P.get = function () { if (/getNG/.test(window.name)) throw new DOMException('broken', 'UnknownError'); return get.apply(this, arguments); };
  });
  var p = await cx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', function (e) { bad++; console.log('ERR', e.message); });
  var data = function () { return p.evaluate(function () { return new Promise(function (ok) { var q = indexedDB.open('kids_save', 1); q.onsuccess = function () { var g = q.result.transaction('save').objectStore('save').getAll(); g.onsuccess = function () { q.result.close(); ok(g.result[0]); }; }; }); }); };
  var set = function (f) { return p.evaluate(async function (f) { var s = await GameSave.load(); new Function('s', f)(s); await GameSave.put(s); }, f); };
  var talk = async function () { await p.waitForTimeout(250); while (await p.locator('.talk').count()) { await p.waitForTimeout(270); await p.locator('.talk').click({ timeout: 1500 }).catch(function () {}); } };
  var cont = async function () { await p.reload(); await p.click('#go'); await p.waitForSelector('.map'); await talk(); }, go = async function (n) { await p.click('[data-n="' + n + '"]'); await p.click('#go'); await talk(); };
  await p.goto(url); await p.click('#go'); await talk(); await p.click('[data-k=ア]'); await p.click('[data-a=ok]'); await p.waitForSelector('[data-f]');
  await p.reload(); await p.click('#go'); await talk(); is('名前を決めた直後の再読み込み', await p.textContent('.nm'), 'アオア'); await p.click('[data-a=ok]'); await p.click('[data-f=p1]'); await p.click('#ok'); await p.waitForSelector('.map');
  // どのマスもクリア済みにして、マス3の連戦を2ひきめから
  await set('s.clear=8;s.ended=true;s.seen={craft:1};s.hero.lv=6;s.run[2]={i:1,foes:["e11","e01","e18"]};'); await cont();
  await go(2); await p.waitForSelector('.arena'); is('連戦は2ひきめから', /2ひきめ/.test(await p.textContent('.cmd')), true); await p.click('#ps'); await p.locator('.ov button').nth(1).click(); await p.waitForSelector('.map');
  await go(0); await p.waitForSelector('.arena'); await p.click('#ps'); await p.locator('.ov button').nth(1).click(); await p.waitForSelector('.map'); is('別の戦いに入っても残る', (await data()).run[2].i, 1);
  // ほる：マス2で1個ほり、ひびを1つ入れて再読み込み → マス6を最後までほる → マス2の続き
  var tap = function (i) { return p.locator('.wall button').nth(i).dispatchEvent('pointerdown'); };
  await go(1); await p.waitForSelector('.wall'); await tap(0); await tap(0); await tap(1); await p.waitForTimeout(100); var w = (await data()).dig[1]; is('ひびも保存', [w.hp[0], w.hp[1], w.got.length], [0, 1, 1]);
  await cont(); await go(1); await p.waitForSelector('.wall'); is('開き直してもひびが見える', await p.locator('.wall .cr').count(), 1); await p.click('#bk'); await p.waitForSelector('.map');
  await go(5); await p.waitForSelector('.wall'); for (var i = 0; i < 6; i++) { await tap(i); await tap(i); } await p.locator('.ov .go').click(); await p.waitForSelector('.map'); await p.waitForTimeout(150); var d = await data();
  is('別のマスをほり終えても残る', [d.dig[1].w, d.dig[1].hp, d.dig[5] === undefined, d.run[2].i], [w.w, w.hp, true, 1]);
  await go(2); await p.waitForSelector('.arena'); is('ほったあとも連戦は2ひきめから', /2ひきめ/.test(await p.textContent('.cmd')), true); await p.click('#ps'); await p.locator('.ov button').nth(1).click(); await p.waitForSelector('.map');
  // 保存できない
  var old = JSON.stringify(await data()); await p.evaluate(function () { window.name = 'putNG'; }); await go(1); await p.waitForSelector('.wall'); await tap(2); await p.waitForSelector('#warn'); await p.screenshot({ path: OUT + '/保存できない_ほる.png' });
  await p.click('#bk'); await p.waitForSelector('.map'); await p.waitForTimeout(100); is('画面が変わっても帯が残る', await p.locator('#warn').count(), 1); await p.screenshot({ path: OUT + '/保存できない_ちず.png' }); is('前の記録はそのまま', JSON.stringify(await data()), old);
  await p.evaluate(function () { window.name = ''; }); await p.click('#warn button'); await p.waitForSelector('#warn', { state: 'detached' }); is('直ると帯が消えて保存される', (await data()).dig[1].hp[2], 1);
  // 読めない
  old = JSON.stringify(await data()); await p.evaluate(function () { window.name = 'getNG'; }); await p.reload(); await p.waitForSelector('#re'); await p.screenshot({ path: OUT + '/よめない.png' }); is('読めないとき始められない', await p.locator('#go').count(), 0);
  await p.evaluate(function () { window.name = ''; }); is('読めなくても上書きしない', JSON.stringify(await data()), old); await p.click('#re'); await p.waitForSelector('#go'); is('もういちどで続きから', await p.textContent('#go'), 'つづきから');
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log('とまった', e.stack.split('\n').slice(0, 6).join('\n')); process.exit(1); });
