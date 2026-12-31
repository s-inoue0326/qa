// 会話の場面の点検：町の子に話しかけて5話を終わりまで進め、切れ・ふりがな・記録・コインを見て写真を撮る。
// PLAYWRIGHT=… node asobu/test/kaiwa_look.js <qaフォルダ> <出力先> [360x640 など。無ければ全部]
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_kaiwa', bad = 0;
var D = JSON.parse(fs.readFileSync(ROOT + '/asobu/data/kaiwa.json', 'utf8')), SIZE = process.argv[4] ? [process.argv[4]] : ['360x640', '412x915', '810x1010', '1080x810', '844x390', '667x375'];
fs.mkdirSync(OUT, { recursive: true }); var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function ng() { bad++; console.log.apply(console, ['NG'].concat([].slice.call(arguments))); }
async function run(br, size, z) {
  var w = +size.split('x')[0], h = +size.split('x')[1], cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await require('./chizu.js')(await cx.newPage()), n = 0; p.setDefaultTimeout(9000); p.on('pageerror', function (e) { ng(size, e.message); }); p.on('response', function (r) { if (r.status() >= 400) ng(size, r.status(), r.url()); });
  await p.route('**/packs.json', function (r) { return r.fulfill({ json: { v: 1, packs: [] }, headers: { 'Access-Control-Allow-Origin': '*' } }); });
  var set = function (f) { return p.evaluate(async function (f) { var s = await GameSave.load(); new Function('s', f)(s); await GameSave.put(s); return s; }, f); };
  var talk = async function () { await p.waitForTimeout(200); while (await p.locator('.talk').count()) { await p.waitForTimeout(260); await p.locator('.talk').click({ timeout: 1500 }).catch(function () {}); } };
  var shot = async function (k) {
    var c = await p.evaluate(function () { var o = [], P = document.querySelector('.kvp'), r = P.getBoundingClientRect(); if (P.scrollHeight > P.clientHeight + 1) o.push('文がはみ出す' + (P.scrollHeight - P.clientHeight)); if (r.bottom > innerHeight + 1 || r.right > innerWidth + 1) o.push('箱が画面の外'); document.querySelectorAll('.kvw button').forEach(function (b) { var q = b.getBoundingClientRect(); if (q.bottom > innerHeight + 1 || q.right > innerWidth + 1 || q.height < 43.5 || b.scrollWidth > b.clientWidth + 2) o.push('ボタン:' + b.textContent); }); var t = document.createTreeWalker(document.querySelector('.kvw'), 4), x; while ((x = t.nextNode())) if (Ruby.HAN.test(x.nodeValue) && !x.parentElement.closest('ruby,.noruby')) o.push('ふりがな無し:' + x.nodeValue); if (document.querySelectorAll('.kva .kvb>.on').length !== 1 || document.querySelectorAll('.kva .kvh .on').length !== 1) o.push('絵が重なる・無い'); return o; });
    if (c.length) ng(size, k, c.join(' / ')); await p.screenshot({ path: OUT + '/' + size + '_' + ('0' + ++n).slice(-2) + k + '.jpg', type: 'jpeg', quality: 80 });
  };
  await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/'); await p.click('#go'); await p.waitForSelector('.story'); await p.waitForTimeout(300); await p.locator('.story .talk').click(); await p.click('.skip'); if (z % 2) await p.click('[data-w=girl]'); await p.click('#kok'); await p.locator('.list button').nth(1).click(); await p.click('[data-k=ア]'); await p.locator('[data-a=ok]').dispatchEvent('click'); await p.click('[data-f=p1]'); await p.click('#ok'); await require('./kamio.js')(p);
  await set('s.seen={intro:1,walk:1,adv:1,craft:1,quiz:1,type:1};s.clear=2;s.hero.grade=2;s.pos=[13,37];s.warp={w1:1,w2:1};'); var coin = 0;
  var open = async function () { await p.reload(); await p.click('#go'); await p.waitForSelector('#fd'); await talk(); await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; }); for (var g = 0; g < 5 && !await p.locator('.ov .ah').count(); g++) { await p.evaluate(function () { return fetch('data/tochi_kusa.json').then(function (r) { return r.json(); }).then(function (F) { var e = F.ev.filter(function (x) { return x.id === 'h_kodomo'; })[0]; Walk.now.go(e.at[0], e.at[1], e); }); }); await p.waitForSelector('.talk', { timeout: 4000 }).catch(function () {}); await talk(); await p.waitForTimeout(200); } await p.waitForSelector('.ov .ah'); };
  var press = async function (i) { await p.locator('.kvq button').nth(i).click(); await p.waitForTimeout(420); };
  for (var d = 0; d < D.list.length; d++) {
    if (d) await set('s.kaiwa.d="2000-01-0' + d + '"'); await open(); if (!d) await p.screenshot({ path: OUT + '/' + size + '_00さそう.jpg', type: 'jpeg' }); await p.locator('.ov button').first().click(); await p.waitForSelector('.kvq button'); await p.waitForTimeout(420); var E = D.list[d];
    if (d) { await shot('前のひとこと'); await press(d % 2); await press(0); }
    for (var i = 0; i < E.see.length; i++) { await shot(E.id + '見る'); await press(0); }
    for (var c = 0; c < 3; c++) { await shot(E.id + '選ぶ'); await press(0); await shot(E.id + '顔'); await press(0); await shot(E.id + '気づき'); await press(0); }
    for (i = 0; i < E.think.length; i++) { await shot(E.id + '問い'); await press((d + i) % 3); await shot(E.id + '返事'); await press(0); }
    await shot(E.id + '声'); await press(0); await p.waitForTimeout(200); await shot(E.id + 'うれしい'); await press(0); await shot(E.id + 'ひとこと'); await press(0); await p.waitForSelector('#fd'); await p.waitForTimeout(200);
    var s = await set(''); if (s.kaiwa.id !== E.id) ng(size, '次の話の順', s.kaiwa.id, E.id); if (d && s.coin - coin !== D.coin) ng(size, 'コイン', s.coin - coin); coin = s.coin;
  }
  if (s.kaiwa.y + s.kaiwa.no !== D.list.length - 1) ng(size, 'やってみた／まだ の数', JSON.stringify(s.kaiwa));
  // 家の人といっしょに：考える問いが出ない・大人への一言が出る・2回続けて押しても読みとばさない
  await set('s.kaiwa.d="2000-01-09"'); await open(); await p.locator('.ov button').nth(1).click(); await p.waitForSelector('.kvq button'); await p.waitForTimeout(420); if (await p.locator('.kvg li').count() !== 4 || !await p.locator('.kvv').count()) ng(size, 'いっしょに：進み方の絵か読み上げが無い');
  var t1 = await p.locator('.kvt').innerText(); await p.evaluate(function () { document.querySelector('.kvq button').click(); document.querySelector('.kvq button').click(); }); await p.waitForTimeout(420); if (await p.locator('.kvt').innerText() === t1) ng(size, '進まない'); var k0 = 0, seen = {};
  for (var z1 = 0; z1 < 14 && await p.locator('.kvw').count(); z1++) { var st = await p.locator('.kvg .on').count() ? await p.locator('.kvg .on').getAttribute('data-s') : 'back'; if (!seen[st]) { seen[st] = 1; await shot('いっしょに' + st); if (st !== 'back' && st !== 'home' && !(await p.locator('.kvd').innerText()).trim()) ng(size, '大人への一言が無い ' + st); } await press(await p.locator('.kvq button').count() - 1); }
  if (!seen.see || !seen.home || seen.think) ng(size, 'いっしょにの流れ', JSON.stringify(seen)); await p.waitForSelector('#fd'); coin = (await set('')).coin;
  await open(); await p.locator('.ov button').nth(1).click(); await p.waitForSelector('.kvq button'); await p.click('#bk'); await p.waitForSelector('#fd'); if ((await set('')).coin !== coin) ng(size, '同じ日の2回目でコインが増えた');   // 途中でやめる
  await cx.close();
}
srv.listen(0, async function () { var br = await pw.chromium.launch(); await Promise.all(SIZE.map(function (x, i) { return run(br, x, i).catch(function (e) { ng(x, e.stack); }); })); await br.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0); });
