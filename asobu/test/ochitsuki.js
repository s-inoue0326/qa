// 落ち着いて遊べる設定の点検：時間で終わらないこと、敵の出方「聞いてから」、よけ方「場所を選ぶ」、音の大きさ。
// PLAYWRIGHT=… node asobu/test/ochitsuki.js <qaフォルダ> <出力先> [360x640 など]
require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_ochitsuki', bad = 0;
var SIZE = process.argv[4] ? [process.argv[4]] : ['360x640', '810x1010', '1080x810', '667x375'], MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
fs.mkdirSync(OUT, { recursive: true });
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function ng() { bad++; console.log.apply(console, ['NG'].concat([].slice.call(arguments))); }
async function run(br, size) {
  var w = +size.split('x')[0], h = +size.split('x')[1], cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await cx.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', function (e) { ng(size, e.message); });
  await p.route('**/packs.json', function (r) { return r.fulfill({ json: { v: 1, packs: [] }, headers: { 'Access-Control-Allow-Origin': '*' } }); });
  await p.route('**/rules.json*', function (r) { var j = JSON.parse(fs.readFileSync(ROOT + '/asobu/data/rules.json', 'utf8')); j.meet.gap = 2; Object.keys(j.meet.rate).forEach(function (k) { j.meet.rate[k] = 1; }); return r.fulfill({ json: j }); });   // 必ず敵に会う
  var set = function (f) { return p.evaluate(async function (f) { var s = await GameSave.load(); new Function('s', f)(s); await GameSave.put(s); return s; }, f); }, D = 'var d=new Date(),k=d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2);';
  var talk = async function () { await p.waitForTimeout(300); while (await p.locator('.talk').count()) { await p.waitForTimeout(260); await p.locator('.talk').click({ timeout: 1500 }).catch(function () {}); } };
  var shot = function (k) { return p.screenshot({ path: OUT + '/' + size + '_' + k + '.jpg', type: 'jpeg', quality: 80 }); }, open = async function () { await p.reload(); await p.click('#go'); await p.waitForSelector('#fd'); await talk(); }, plain = function (q) { return p.evaluate(function (q) { var e = document.querySelector(q).cloneNode(true); e.querySelectorAll('rt').forEach(function (x) { x.remove(); }); return e.textContent; }, q); };
  var H = await require('./play.js')(p, false);
  await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/'); await p.click('#go'); await p.waitForSelector('.story'); await p.waitForTimeout(300); await p.locator('.story .talk').click(); await p.click('.skip'); await p.click('#kok'); await p.locator('.list button').nth(1).click(); await p.click('[data-k=ア]'); await p.locator('[data-a=ok]').dispatchEvent('click'); await p.click('[data-f=p1]'); await p.click('#ok'); await require('./kamio.js')(p);
  await set('s.seen={intro:1,walk:1,adv:1,craft:1,quiz:1,type:1};s.clear=2;s.hero.grade=2;s.pos=[13,37];s.warp={w1:1,w2:1};'); await open(); if (await p.locator('#lim').isVisible()) ng(size, '決めていないのに残りが出る');
  await p.click('#set'); await p.locator('[data-o=wait]').first().scrollIntoViewIfNeeded(); await shot('0よけ方'); if (await p.evaluate(function () { return [].some.call(document.querySelectorAll('.scr .kp'), function (e) { return e.getBoundingClientRect().width < 100; }); })) ng(size, '設定の名前の幅がせまい'); await p.locator('#cm').scrollIntoViewIfNeeded(); await p.waitForTimeout(200); await shot('1設定'); if (await p.evaluate(function () { return [].some.call(document.querySelectorAll('.scr button'), function (b) { var q = b.getBoundingClientRect(); return q.right > innerWidth + 1 || q.left < -1 || b.scrollWidth > b.clientWidth + 2; }); })) ng(size, '設定のボタンが切れる');
  await p.click('#cm'); await p.locator('.ov button').first().click(); await p.waitForTimeout(200); var o = (await set('')).opt; if (!(o.still && o.low && o.calm && o.slow && o.wait && o.free && !o.len)) ng(size, 'まとめて変える', JSON.stringify(o)); if (!await p.evaluate(function () { return Sound.low && Bgm.small && Clock.still; })) ng(size, '音・動きに効いていない');
  await p.click('#bk'); await p.waitForSelector('#fd'); await p.waitForTimeout(400); await shot('2地図');
  // 敵の出方：外を歩かせて、聞かれてから通りすぎる
  await set('s.pos=[4,48];'); await open(); await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; });
  for (var i = 0; i < 15 && !await p.locator('.ov .ah').count(); i++) { await p.evaluate(function (i) { if (!document.querySelector('.ov')) Walk.now.go(i % 2 ? 3 : 5, i % 2 ? 48 : 46); }, i); await p.waitForTimeout(700); if (await p.locator('.talk').count()) await talk(); }
  if (!await p.locator('.ov .ah').count()) ng(size, '敵に会わない'); else { if (!/見つけた/.test(await plain('.ov .ah'))) ng(size, '聞き方', await plain('.ov .ah')); await shot('3敵'); await p.locator('.ov button').nth(1).click(); await p.waitForTimeout(400); if (!await p.locator('#fd').count()) ng(size, '通りすぎたのに戦いになった'); }
  // よけ方：戦いに入り、相手の攻撃で「よける」を押す。赤い所を先に見せ、待っても終わらず、安全な所を選ぶとダメージが半分になる
  await p.evaluate(function () { Clock.boost = 8; }); for (i = 0; i < 15 && !await p.locator('.ov .ah').count(); i++) { await p.evaluate(function (i) { if (!document.querySelector('.ov')) Walk.now.go(i % 2 ? 3 : 5, i % 2 ? 48 : 46); }, i); await p.waitForTimeout(700); }
  await p.locator('.ov button').first().click(); await p.waitForSelector('.arena'); var got = 0;
  for (i = 0; i < 200 && !got; i++) {
    if (await p.locator('.wr [data-w=alt]').count()) { await p.locator('.wr [data-w=alt]').click(); got = 1; } else if (await p.locator('.talk').count()) await talk(); else if (await p.locator('.ov button').count()) await p.locator('.ov button').first().click().catch(function () {});
    else if (await p.locator('#nx').count()) break; else if (await p.locator('.cmd [data-n]').count()) await p.locator('.cmd [data-n]').click().catch(function () {}); else if (await p.locator('.cmd [data-m]:not([disabled])').count()) await p.locator('.cmd [data-m]:not([disabled])').first().click().catch(function () {}); else if (await p.locator('.cmd [data-q]:not([disabled])').count()) await H.quiz(true).catch(function () {}); await p.waitForTimeout(80);
  }
  if (!got) ng(size, '「よける」まで進まない'); else {
    await p.waitForSelector('.sfe'); await p.waitForTimeout(1500); if (await p.locator('.sfe button').count() !== 3 || await p.locator('.sfe .ng').count() !== 1) ng(size, 'よける所が3つ・赤い所が1つでない'); await shot('6よける'); if (await p.evaluate(function () { return [].some.call(document.querySelectorAll('.sfe button'), function (b) { var q = b.getBoundingClientRect(); return q.bottom > innerHeight + 1 || q.right > innerWidth + 1 || q.height < 44; }); })) ng(size, 'よけるボタンが切れる');
    await p.locator('.sfe button:not(.ng)').first().click(); await p.waitForFunction(function () { return !document.querySelector('.sfe'); }); await p.waitForSelector('.num', { timeout: 6000 }).catch(function () { ng(size, '結果が出ない'); }); await shot('7よけた');
  }
  // 前の版で「1日20分」に決めていた記録でも、時間では終わらない
  await set(D + 'delete s.live;s.pos=[13,37];s.opt.len=20;s.quiz.days[k]=s.quiz.days[k]||{n:0,ok:0,sec:0,play:0,re:0,reOk:0};s.quiz.days[k].play=1205;'); await open(); await p.waitForTimeout(1200); if (await p.locator('.ov').count() || await plain('#lim')) ng(size, '時間で終わらせていないか', await plain('#lim'));   // 前の版で20分に決めていた記録でも、時間では終わらない
}
srv.listen(0, async function () { var br = await pw.chromium.launch(); for (var x of SIZE) await run(br, x).catch(function (e) { ng(x, e.stack); }); await br.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0); });
