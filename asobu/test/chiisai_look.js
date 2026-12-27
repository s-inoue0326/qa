// おすすめの設定と小さい子の入口の点検（はじめから・設定から）。PLAYWRIGHT=… node asobu/test/chiisai_look.js <qaフォルダ> <出力先> [360x640 など]
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_chiisai', bad = 0;
var SIZE = process.argv[4] ? [process.argv[4]] : ['360x640', '810x1010', '1080x810', '667x375'], MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
fs.mkdirSync(OUT, { recursive: true });
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function ng() { bad++; console.log.apply(console, ['NG'].concat([].slice.call(arguments))); }
async function run(br, size) {
  var w = +size.split('x')[0], h = +size.split('x')[1], cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await cx.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', function (e) { ng(size, e.message); });
  await p.addInitScript(function () { document.addEventListener('DOMContentLoaded', function () { var m = Chiisai.make; Chiisai.make = function (k, lv, r, was) { var x = m(k, window.__lv == null ? lv : window.__lv, r, was); window.__x = x; return x; }; }); });
  await require('./play.js')(p);
  var load = function () { return p.evaluate(function () { return GameSave.load(); }); }, shot = function (k) { return p.screenshot({ path: OUT + '/' + size + '_' + k + '.jpg', type: 'jpeg', quality: 80 }); };
  var fit = async function (k, sel) { var r = await p.evaluate(function (sel) { return [].filter.call(document.querySelectorAll(sel), function (b) { var q = b.getBoundingClientRect(), c = b.closest('.panel,.chi').getBoundingClientRect(); return q.right > innerWidth + 1 || q.left < -1 || q.bottom > innerHeight + 1 || q.top < -1 || b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 3; }).map(function (b) { return b.textContent; }); }, sel); if (r.length) ng(size, k, '切れ', r.join('｜')); };
  var begin = async function (g, calm) { await p.click('#go'); await p.waitForSelector('.story'); await p.waitForTimeout(300); await p.locator('.story .talk').click(); await p.click('.skip'); await p.click('#kok'); await p.waitForSelector('.osu'); await shot('1選ぶ'); if (calm) await p.click('.osu [data-c="1"]'); await p.click('.osu [data-g=' + g + ']'); await p.click('[data-k=ア]'); await p.locator('[data-a=ok]').dispatchEvent('click'); await p.locator('[data-f]').first().click(); await p.click('#ok'); };
  await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/'); await begin('y3', true); await p.waitForSelector('.chm'); await p.waitForTimeout(300); await shot('2入口'); await fit('入口', '.chi button');
  var s = await load(); if (!s.small || s.small.age !== 3 || s.opt.len !== 10 || !s.opt.low || !s.opt.still) ng(size, '3歳の設定', JSON.stringify([s.small, s.opt]));
  for (var k of ['kazu', 'onaji', 'kotoba']) for (var lv = 0; lv < (k === 'kazu' ? 5 : 4); lv++) {
    await p.evaluate(function (v) { window.__lv = v; }, lv); await p.click('[data-p=' + k + ']'); await p.waitForSelector('.cho'); await p.waitForTimeout(150); await shot('3' + k + lv); await fit(k + lv, '.chi button,.chs');
    if (lv === 0 && k === 'kazu') {                // 1問目をまちがえてから、3問とも解く
      await p.locator('.cho button').nth(await p.evaluate(function () { return __x.op.findIndex(function (o) { return !o.a; }); })).click(); await p.waitForFunction(function () { return document.querySelectorAll('.ck').length === __x.n; }); await shot('4数える'); await p.waitForFunction(function () { return /いくつ/.test(document.querySelector('.chq').textContent); });
      for (var i = 0; i < 3; i++) { await p.waitForFunction(function () { return document.querySelector('.cho') && !document.querySelector('.cho .ok'); }); await p.locator('.cho button').nth(await p.evaluate(function () { return __x.op.findIndex(function (o) { return o.a; }); })).click(); await p.waitForTimeout(1650); }
      await p.waitForSelector('.che #ok'); await shot('5おしまい'); await fit('おしまい', '.chi button,.chh'); await p.click('#ok'); s = await load(); if (s.small.n !== 1 || s.small.lv.kazu !== 0) ng(size, '記録', JSON.stringify(s.small));
    } else await p.click('#bk'); await p.waitForSelector('.chm');
  }
  // おはなし：5話とも、漢字・はみ出しなしで終わりまで進む
  for (var d = 0; d < 5; d++) {
    await p.evaluate(async function (d) { if (d) { var s = await GameSave.load(); s.kaiwa.d = '2000-01-0' + d; await GameSave.put(s); } }, d); if (d) { await p.reload(); if (await p.waitForSelector('#go,.chm').then(function (e) { return e.getAttribute('id'); }) === 'go') await p.click('#go'); await p.waitForSelector('.chm'); }
    await p.click('[data-p=hanashi]'); await p.waitForSelector('.kvq button'); for (var g = 0; g < 14; g++) {
      await p.waitForSelector('.kvq button,.chm'); if (await p.locator('.chm').count()) break; await p.waitForTimeout(420);
      var kb = await p.evaluate(function () { var P = document.querySelector('.kvp'), o = [], t = P.cloneNode(true); if (P.scrollHeight > P.clientHeight + 1) o.push('はみ出す' + (P.scrollHeight - P.clientHeight)); if (/[一-龠]/.test(t.textContent)) o.push('漢字'); P.querySelectorAll('button').forEach(function (b) { var r = b.getBoundingClientRect(); if (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || b.scrollWidth > b.clientWidth + 2) o.push('ボタン ' + b.textContent); }); return o; }); if (kb.length) { bad++; console.log('NG おはなし', d, g, kb.join('／')); }
      await p.screenshot({ path: OUT + '/' + p.viewportSize().width + '_hanashi' + d + '_' + g + '.jpg', type: 'jpeg', quality: 80 }); var nb = p.locator('.kvq button'); await nb.nth(await p.locator('.kvq.two,.kvq.list').count() ? 0 : await nb.count() - 1).click(); await p.waitForTimeout(100);
    } if (g < 5 || g > 7) { bad++; console.log('NG おはなしの長さ', d, g); }
  }
  await p.click('[data-p=hanashi]'); await p.waitForSelector('.kvq button'); await p.click('#bk'); await p.waitForSelector('.chm');   // 話をやめたら、入口に戻る
  await p.evaluate(async function () { var s = await GameSave.load(), d = new Date(), k = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); s.quiz.days[k].play = 700; await GameSave.put(s); }); await p.reload(); await p.click('#go'); await p.waitForSelector('.che'); if (await p.locator('.chm').count()) ng(size, '時間が来ても遊べる'); await shot('6きょうはおしまい');
  await p.click('#ad'); await p.waitForTimeout(200); await shot('7大人'); await p.locator('.ov button').nth(1).click(); await p.waitForSelector('.chm');
  // 2年生に変えると、ふつうのゲームになる
  await p.click('#ad'); await p.locator('.ov button').nth(3).click(); await p.click('.osu [data-g=g2]'); await p.locator('.ov button').first().click(); await p.waitForSelector('#os'); await p.waitForTimeout(200); await shot('8設定'); s = await load(); if (s.small || s.hero.grade !== 1 || s.pack.g !== 2 || s.san && s.san.on === 0) ng(size, '2年生', JSON.stringify([s.small, s.hero.grade, s.pack, s.san]));
  // もう始めている記録では、問題の始める所を変えない
  await p.evaluate(async function () { var s = await GameSave.load(); s.hero.grade = 3; s.hero.from = 2; s.grade.kanji = 2; await GameSave.put(s); }); await p.reload(); await p.click('#go'); await p.waitForSelector('#fd'); await p.waitForTimeout(400); while (await p.locator('.talk').count()) { await p.locator('.talk').click().catch(function () {}); await p.waitForTimeout(280); } await p.click('#set'); await p.click('#os'); await p.click('.osu [data-g=g3]'); await p.waitForTimeout(150); await shot('9変えた'); await p.locator('.ov button').first().click(); s = await load(); if (s.hero.grade !== 3 || s.hero.from !== 2 || s.grade.kanji !== 2 || s.ans.m !== 'self') ng(size, '始める所が変わった', s.hero.grade, s.hero.from, s.grade.kanji);
  await cx.close();
}
srv.listen(0, async function () { var br = await pw.chromium.launch(); try { for (var z of SIZE) await run(br, z); } catch (e) { ng(e.message.slice(0, 500)); } await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK ' + SIZE.join(' ')); process.exit(bad ? 1 : 0); });
