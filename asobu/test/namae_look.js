// 名前のボタンの点検：リンクで作る→今ある記録と結ぶ→押して始める。PLAYWRIGHT=… node asobu/test/namae_look.js <qaフォルダ> <出力先> [360x640 など]　名前は、点検用の作り物だけを使う
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), N = require('../js/namae.js'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_namae', bad = 0, seen = [];
var SIZE = process.argv[4] ? [process.argv[4]] : ['360x640', '810x1010', '1080x810', '667x375'], MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
fs.mkdirSync(OUT, { recursive: true });
var srv = http.createServer(function (q, r) { seen.push(q.url + (q.headers.referer || '')); var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function ng() { bad++; console.log.apply(console, ['NG'].concat([].slice.call(arguments))); }
async function run(br, size) {
  var w = +size.split('x')[0], h = +size.split('x')[1], cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await cx.newPage(), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/'; p.setDefaultTimeout(9000); p.on('pageerror', function (e) { ng(size, e.message); });
  await require('./play.js')(p);
  var shot = function (k) { return p.screenshot({ path: OUT + '/' + size + '_' + k + '.jpg', type: 'jpeg', quality: 80 }); }, all = function () { return p.evaluate(function () { return GameSave.all(); }); }, is = function (k, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) ng(size, k, JSON.stringify(a), JSON.stringify(b)); };
  var fit = async function (k) { var r = await p.evaluate(function () { return [].filter.call(document.querySelectorAll('.scr button,.scr h1 img,.scr select,.scr input'), function (b) { var q = b.getBoundingClientRect(), s = b.closest('.nst'); return q.right > innerWidth + 1 || q.left < -1 || !s && (q.bottom > innerHeight + 1 || q.top < -1) || b.tagName === 'BUTTON' && (b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 3); }).map(function (b) { return b.textContent || b.tagName; }); }); if (r.length) ng(size, k, '切れ', r.join('｜')); };
  // 前から遊んでいる記録を1つ作っておく
  await p.goto(url); await p.waitForSelector('#go'); await shot('0はじめて'); await fit('はじめて'); await p.click('#go'); await p.waitForSelector('.story'); await p.waitForTimeout(300); await p.locator('.story .talk').click(); await p.click('.skip'); await p.click('#kok'); await p.click('.osu [data-g=g1]'); await p.click('[data-k=ア]'); await p.locator('[data-a=ok]').dispatchEvent('click'); await p.locator('[data-f]').first().click(); await p.click('#ok'); await p.waitForSelector('#fd');
  await p.evaluate(async function () { var s = await GameSave.load(); s.hero.lv = 7; s.coin = 123; await GameSave.put(s); }); var was = (await all())[0].v;
  var link = N.make([{ n: 'てんけんいち', k: 'g3' }, { n: '点検二', k: 'g2', c: true }, { n: 'てんけんさん', k: 'y5', c: true }, { n: 'よん', k: 'y3' }]);
  await p.goto(url + link); await p.waitForSelector('.nst'); is('アドレスに残らない', await p.evaluate(function () { return location.hash; }), ''); await p.waitForTimeout(200); await shot('1作る'); await fit('作る');
  is('4人入っている', await p.locator('.nsn').evaluateAll(function (l) { return l.map(function (e) { return e.value; }); }), ['てんけんいち', '点検二', 'てんけんさん', 'よん']);
  await p.click('#ok'); await p.waitForSelector('.ov'); await p.waitForTimeout(100); await shot('2決めていない'); await p.locator('.ov button[data-i="0"]').click();   // 結び忘れを知らせる
  await p.locator('[data-r="0"] [data-s=id]').selectOption('main'); await p.locator('[data-r="1"] [data-s=id]').selectOption('main'); await p.click('#ok'); if (!/同じデータ/.test((await p.textContent('.ov')).replace(/おな/, ''))) ng(size, '二重', await p.textContent('.ov')); await p.locator('.ov button[data-i="0"]').click();
  await p.locator('[data-r="1"] [data-s=id]').selectOption(''); await p.locator('[data-r="1"] .nsn').fill('てんけんに'); await p.click('#ok'); await p.waitForSelector('.nms'); await p.waitForTimeout(300); await shot('3名前'); await fit('名前');
  var a = await all(); is('記録は消えない・増えない', a.map(function (k) { return [k.id, k.v.hero.lv, k.v.coin, k.v.hero.grade, k.v.ans.m]; }), [['main', 7, 123, was.hero.grade, 'self']]);
  if (JSON.stringify(a).indexOf('てんけん') >= 0) ng(size, '控えに入る記録に、名前が入っている');
  // いちばん小さい子：押すとすぐ遊べる
  await p.click('[data-n="3"]'); await p.waitForSelector('.chm'); a = (await all()).filter(function (k) { return k.id === 'p4'; })[0].v; is('小さい子の設定', [a.small.age, a.opt.len, a.opt.low], [3, 10, false]); await p.waitForTimeout(200); await shot('4小さい子');
  await p.click('#ad'); await p.locator('.ov button[data-i="4"]').click(); await p.waitForSelector('.nms');
  // 今ある記録の子：3問だけが無いので、すぐ続きから
  await p.click('[data-n="0"]'); await p.waitForTimeout(500); if (await p.locator('.ttl #san,.ttl #pk').count()) { await shot('5続き'); await p.click('#go'); } await p.waitForSelector('#fd'); is('続きの記録', await p.evaluate(function () { return GameSave.id(); }), 'main');
  // 新しい子：設定は聞かない
  await p.reload(); await p.waitForSelector('.nms'); await p.click('[data-n="1"]'); await p.waitForSelector('.story'); await p.waitForTimeout(300); await p.locator('.story .talk').click(); await p.click('.skip'); await p.click('#kok'); await p.waitForSelector('.nm'); is('設定は聞かない', await p.locator('.osu').count(), 0); await shot('6ゲームの名前'); await p.locator('[data-a=ok]').dispatchEvent('click'); await p.locator('[data-f]').first().click(); await p.click('#ok'); await p.waitForSelector('#fd');
  a = (await all()).filter(function (k) { return k.id === 'p2'; })[0].v; is('2年生の設定', [a.pack.g, a.opt.low, a.opt.calm, a.opt.len], [2, true, true, 20]);
  await p.reload(); await p.click('[data-n="1"]'); await p.waitForSelector('#san'); await p.waitForTimeout(200); await shot('7始め方'); await fit('始め方'); is('名前へもどるボタン', (await p.locator('#who').evaluate(function (b) { b = b.cloneNode(true); b.querySelectorAll('rt').forEach(function (x) { x.remove(); }); return b.textContent; })), '名前を選ぶ'); await p.click('#who'); await p.waitForSelector('.nms');
  // 直す：同じ設定なら、中身を触らない。もう一度リンクを開いても、勝手に作り直さない
  await p.evaluate(async function () { GameSave.use('p2'); var s = await GameSave.load(); s.opt.low = false; await GameSave.put(s); }); await p.click('#ot'); await p.waitForTimeout(100); await shot('8大人'); await p.locator('.ov button[data-i="1"]').click(); await p.waitForSelector('.nst'); is('だれの記録か、覚えている', await p.locator('[data-s=id]').evaluateAll(function (l) { return l.map(function (e) { return e.value; }); }), ['main', 'p2', '', 'p4']);
  await p.locator('[data-r="2"] .nsn').fill('さん'); await p.click('#ok'); await p.waitForSelector('.nms'); is('直しても、設定はそのまま', (await all()).filter(function (k) { return k.id === 'p2'; })[0].v.opt.low, false);
  await p.evaluate(function (l) { location.hash = l; }, link); await p.waitForSelector('.ov'); await p.locator('.ov button[data-i="0"]').click(); await p.waitForSelector('.nms'); if (!/さん/.test(await p.textContent('[data-n="2"]')) || /てんけん/.test(await p.textContent('[data-n="2"]'))) ng(size, '勝手に作り直した');
  // 貼り付け
  await p.click('#ot'); await p.locator('.ov button[data-i="1"]').click(); await p.locator('#pa').fill('https://example.com/' + link); is('貼り付け', await p.locator('.nsn').nth(2).inputValue(), 'てんけんさん');
  await cx.close();
}
srv.listen(0, async function () { var br = await pw.chromium.launch(); await Promise.all(SIZE.map(function (z) { return run(br, z).catch(function (e) { ng(z, e.message.slice(0, 500)); }); })); if (seen.some(function (u) { return /namae=/.test(u); })) ng('名前がサーバーへ送られた'); await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0); });
