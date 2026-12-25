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
  var cont = async function () { await p.reload(); await p.click('#go'); await p.waitForSelector('#fd'); await talk(); };
  var at = async function (id) { await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; }); await p.evaluate(function (id) { return fetch('data/field.json').then(function (r) { return r.json(); }).then(function (F) { var e = F.ev.filter(function (x) { return x.id === id; })[0], q = e.after || e.at; Walk.now.go(q[0], q[1], e); }); }, id); await p.evaluate(function () { Clock.boost = 12; }); };   // その出来事まで歩かせる
  var fight = async function (id) { await at(id); await p.waitForSelector('.talk'); await talk(); await p.locator('.ov button').nth(1).click(); await p.waitForSelector('.arena'); };
  var dig = async function (id) { await at(id); await p.waitForSelector('.wall'); };
  await p.goto(url); await p.click('#go'); await talk(); await p.click('[data-k=ア]'); await p.click('[data-a=ok]'); await p.waitForSelector('[data-f]');
  await p.reload(); await p.click('#go'); await talk(); is('名前を決めた直後の再読み込み', await p.textContent('.nm'), 'アオア'); await p.click('[data-a=ok]'); await p.click('[data-f=p1]'); await p.click('#ok'); await p.waitForSelector('#fd');
  // 歩くマップができる前の記録（場所の欄なし）で、マス3の連戦の2ひきめから
  await set('s.clear=2;s.seen={craft:1,walk:1,n2:1};s.hero.lv=6;s.run[2]={i:1,foes:["e11","e01","e18"]};delete s.pos;delete s.open;delete s.warp;'); await cont();
  await at('n3b'); await p.waitForSelector('.arena'); is('連戦は2ひきめから', /コウエンドリ/.test(await p.textContent('#pE')), true); await p.click('#ps'); await p.locator('.ov button').nth(1).click(); await p.waitForSelector('#fd');
  await fight('n1a'); await p.click('#ps'); await p.locator('.ov button').nth(1).click(); await p.waitForSelector('#fd'); is('別の戦いに入っても残る', (await data()).run[2].i, 1);
  // ほる：マス2で1個ほり、ひびを1つ入れて再読み込み → マス6を最後までほる → マス2の続き
  var tap = function (i) { return p.locator('.wall button').nth(i).dispatchEvent('pointerdown'); };
  await dig('n2'); await tap(0); await tap(0); await tap(1); await p.waitForTimeout(100); var w = (await data()).dig[1]; is('ひびも保存', [w.hp[0], w.hp[1], w.got.length], [0, 1, 1]);
  await cont(); await dig('n2'); is('開き直してもひびが見える', await p.locator('.wall .cr').count(), 1); await p.click('#bk'); await p.waitForSelector('#fd');
  await set('s.clear=6;s.run={}'); await cont(); await dig('n6'); for (var i = 0; i < 6; i++) { await tap(i); await tap(i); } await p.locator('.ov .go').click(); await p.waitForSelector('#fd'); await p.waitForTimeout(150); var d = await data();
  is('別のマスをほり終えても残る', [d.dig[1].w, d.dig[1].hp, d.dig[5] === undefined], [w.w, w.hp, true]);
  // 十字ボタンを おしているあいだ歩き、はなすと止まる。場所も保存される
  await p.evaluate(function () { Clock.boost = 1; }); await set('s.pos=[15,38]'); await cont(); var pos = function () { return p.evaluate(function () { return Walk.now.pos(); }); }, d0 = p.locator('[data-d=right]'); await d0.dispatchEvent('pointerdown'); await p.waitForTimeout(700); await d0.dispatchEvent('pointerup'); await p.waitForTimeout(300); var a = await pos(); await p.waitForTimeout(400); is('十字ボタンで歩いて止まる', [a[0] > 16, a[1], await pos()], [true, 38, a]);
  await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(500); await p.keyboard.up('ArrowLeft'); await p.waitForTimeout(300); is('矢印キーで もどる', (await pos())[0] < a[0], true);
  var q = await p.evaluate(function () { var w = Walk.now, x = w.pos(); return w.screen(x[0] + 1, x[1]).slice(0, 2).concat(w.screen(x[0] + 2, x[1] + 1).slice(0, 2)); }); a = await pos(); await p.mouse.move(q[0], q[1]); await p.mouse.down(); await p.waitForTimeout(250); for (var m = 0; m < 6; m++) { await p.mouse.move(q[2] + m, q[3]); await p.waitForTimeout(80); } await p.mouse.up(); await p.waitForTimeout(400); var b = await pos(); await p.waitForTimeout(300); is('指でなぞると歩き、はなすと止まる', [b[0] !== a[0] || b[1] !== a[1], await pos()], [true, b]); is('歩いた場所を保存', (await data()).pos.length, 2);
  await set('s.clear=1;s.run={};s.pos=[17,59]'); await cont(); await p.evaluate(function () { Clock.boost = 1; }); var ku = (await data()).bag.ku; await at('box1'); await p.waitForSelector('.ov .go'); await p.screenshot({ path: OUT + '/たからばこ.png' }); await p.locator('.ov .go').click(); await p.waitForTimeout(100); var d2 = await data(); is('たからばこは1回だけ', [d2.bag.ku - ku, d2.open.box1], [2, 1]); await at('box1'); await p.waitForSelector('.talk'); await talk(); is('2回目は からっぽ', (await data()).bag.ku - ku, 2);
  await set('s.clear=8;s.ended=true;s.warp={w1:1,w4:1};s.pos=[8,58]'); await cont(); await at('w1'); await p.waitForSelector('.list'); await p.screenshot({ path: OUT + '/ワープ.png' }); await p.locator('.list button').nth(1).click(); await p.waitForTimeout(400); is('ワープ', (await pos())[1] < 12, true); await set('s.pos=[21,45]');  await cont();
  // 保存できない
  var old = JSON.stringify(await data()); await p.evaluate(function () { window.name = 'putNG'; }); await dig('n2'); await tap(2); await p.waitForSelector('#warn'); await p.screenshot({ path: OUT + '/保存できない_ほる.png' });
  await p.click('#bk'); await p.waitForSelector('#fd'); await p.waitForTimeout(100); is('画面が変わっても帯が残る', await p.locator('#warn').count(), 1); await p.screenshot({ path: OUT + '/保存できない_ちず.png' }); is('前の記録はそのまま', JSON.stringify(await data()), old);
  await p.evaluate(function () { window.name = ''; }); await p.click('#warn button'); await p.waitForSelector('#warn', { state: 'detached' }); is('直ると帯が消えて保存される', (await data()).dig[1].hp[2], 1);
  // 読めない
  old = JSON.stringify(await data()); await p.evaluate(function () { window.name = 'getNG'; }); await p.reload(); await p.waitForSelector('#re'); await p.screenshot({ path: OUT + '/よめない.png' }); is('読めないとき始められない', await p.locator('#go').count(), 0);
  await p.evaluate(function () { window.name = ''; }); is('読めなくても上書きしない', JSON.stringify(await data()), old); await p.click('#re'); await p.waitForSelector('#go'); is('もういちどで続きから', await p.textContent('#go'), 'つづきから');
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log('とまった', e.stack.split('\n').slice(0, 6).join('\n')); process.exit(1); });
