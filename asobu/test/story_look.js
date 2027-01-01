// 始まりの物語を大きさごとに全部写す。小さい子の組・前から遊んでいる子に1回だけ出ること・「1つ とばす」を連打しても1場面ずつな事も見る
// [SIZES=…] node asobu/test/story_look.js . <出力先>
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/story_look', bad = 0; fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { bad++; console.log('404', q.url); r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
var SZ = (process.env.SIZES || '810x1080,1080x810,412x780,360x640,844x390').split(',').map(function (x) { return x.split('x').map(Number); });
function is(k, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('NG', k, JSON.stringify(a), '≠', JSON.stringify(b)); } else console.log('ok', k); }
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', br = await pw.chromium.launch();
  await Promise.all(SZ.map(async function (z) {
    var cx = await br.newContext({ viewport: { width: z[0], height: z[1] }, hasTouch: true }), p = await cx.newPage(), T = z.join('x'); p.setDefaultTimeout(15000); p.on('pageerror', function (e) { bad++; console.log('ERR', T, e.message); });
    var over = function () { return p.evaluate(function () { var t = document.querySelector('.story .tx'), n = document.querySelector('.story .panel').getBoundingClientRect(), s = document.querySelector('.story .stage').getBoundingClientRect(), k = document.querySelector('.story .skip').getBoundingClientRect(), x = t.getBoundingClientRect(); return [n.bottom > innerHeight + 1, s.top < -1, s.left < -1 || s.right > innerWidth + 1, t.scrollWidth > t.clientWidth + 1, x.bottom > n.bottom, document.querySelector('.story .stage img').naturalWidth].join(); }); };
    await p.goto(url); await p.click('#go'); for (var i = 0; i < 6; i++) { await p.waitForTimeout(1300); is(T + ' ' + (i + 1), await over(), 'false,false,false,false,false,1000'); await p.screenshot({ path: OUT + '/' + T + '_' + (i + 1) + '.jpg', type: 'jpeg', quality: 85 }); await p.locator('.story .talk .tx').click(); }
    is(T + ' 終わる', await p.locator('.story').count(), 0);
    for (var sm of [0, 1]) {
      await p.evaluate(async function (sm) { var g = function (f) { return fetch('data/' + f).then(function (r) { return r.json(); }); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(7); s.hero.name = 'アオ'; s.friend = 'p1'; s.friends = ['p1']; s.hero.grade = 2; s.seen = { intro: 1, walk: 1, adv: 1 }; delete s.den; s.opt.nokami = 1; C.setMath(s, 1, 1); C.setKanji(s, 1, 0); if (sm) { C.osusume(s, 'y5', false, Chiisai); s.seen.intro = 1; } GameSave.use('main'); await GameSave.put(s); }, sm);
      await p.reload(); await p.click('#go'); await p.waitForSelector('.story'); await p.waitForTimeout(600); is(T + ' 前の子' + sm, await over(), 'false,false,false,false,false,1000'); await p.screenshot({ path: OUT + '/' + T + '_mae' + sm + '.jpg', type: 'jpeg', quality: 85 }); is(T + ' 字' + sm, (await p.textContent('.story .tx')).indexOf('そらの') >= 0, !!sm);
      // 「1つ とばす」の連打：1場面ずつ、どの場面も1.2秒は見える。声の出る前でも止まらず、最後は地図へ
      var se = await p.evaluate(function () { return new Promise(function (ok) { var o = [], t = Date.now(), last = -1, h = setInterval(function () { var w = document.querySelector('.story'); if (!w) { clearInterval(h); o.push(Date.now() - t); return ok(o); } var k = [].findIndex.call(w.querySelectorAll('.dots i'), function (d) { return d.className === 'on'; }); if (k !== last) { o.push(Date.now() - t); last = k; t = Date.now(); } w.querySelector('.skip').click(); }, 40); }); });
      se = se.slice(1); is(T + ' 連打 場面の数' + sm, se.length, 6); is(T + ' 連打 1場面が見える時間' + sm + ' ' + se.join(), se.slice(1).every(function (x) { return x > 1100 && x < 2500; }), true);
      await p.waitForSelector('#fd'); await p.waitForTimeout(300); await p.reload(); await p.click('#go'); await p.waitForSelector('#fd'); is(T + ' 2回目は出ない' + sm, await p.locator('.story').count(), 0);
    }
  }));
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log('NG', e.message); process.exit(1); });
