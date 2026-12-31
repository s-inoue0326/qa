// コースの海（mini の umi）の「海の 家を 建てる」→ 海の中の家から始まる → 出口で海 → もどるで地図、を通しで試す。「石の 図鑑」が押せるかも見る
// SIZES=1024x650 PLAYWRIGHT=… node asobu/test/umiie_mini.js <qaフォルダ> <出力先>
require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_umiie', bad = 0;
fs.mkdirSync(OUT, { recursive: true }); var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.css': 'text/css', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', br = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  async function one(z) {
    var w = +z.split('x')[0], h = +z.split('x')[1], cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await cx.newPage(), n = 0; p.setDefaultTimeout(20000); await require('./plan.js')(p).catch(function () {}); await require('./play.js')(p, null); p.on('pageerror', function (e) { bad++; console.log('ERR', z, e.message); });
    var ck = function (k, ok, v) { if (!ok) bad++; console.log((ok ? 'ok ' : 'NG ') + z + ' ' + k + (v == null ? '' : ' ' + JSON.stringify(v))); }, shot = function (k) { return p.screenshot({ path: OUT + '/' + z + '_' + ('0' + ++n).slice(-2) + k + '.png' }); }, T = function (f, a) { return p.evaluate(f, a); };
    try {
      await p.goto(url); await p.waitForSelector('#go');
      await T(async function () { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5); s.hero.name = 'アオ'; s.hero.lv = 14; s.hero.pv = 2; s.small = { age: 5, adv: 1, lv: { kazu: 2, onaji: 2, kotoba: 1 }, n: 7 }; s.hero.grade = 2; s.friend = 'p1'; s.friends = ['p1']; C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); s.clear = 8; s.warp = { w1: 1, w2: 1 }; s.sk = 0, s.pos = [19, 37]; s.ended = true; s.told = s.gate = s.hero.won = 1; ['intro', 'cave', 'mate'].forEach(function (k) { s.seen[k] = 1; }); for (var i = 0; i < 20; i++) s.seen['n' + i] = 1; s.tochi = Object.assign(s.tochi || {}, { m: { v: 1, p0: 0, b: { 0: ['ie', 0], 1: ['pan', 1], 2: ['tosho', 0], 3: ['tokei', 0], 4: ['ie2', 0], 5: ['fusha', 0] }, w: [], q: null } }); await GameSave.put(s); });
      await p.reload(); await p.waitForSelector('#go'); await p.click('#go'); await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; }, null, { timeout: 40000 }); await p.waitForTimeout(900);
      for (var i = 0; i < 14; i++) { if (await p.locator('.talk').count()) await p.locator('.talk').click({ timeout: 900 }).catch(function () {}); else if (await p.locator('.ov .row button').count()) await p.locator('.ov .row button').last().click({ timeout: 900 }).catch(function () {}); else break; await p.waitForTimeout(280); }
      await T(async function () { var dm = JSON.parse(localStorage.densetsu || '{}'); dm.umi = 1; localStorage.densetsu = JSON.stringify(dm);
        await new Promise(function (ok) { var x = document.createElement('script'); x.src = 'mini/mini.js'; x.onload = ok; document.head.appendChild(x); });
        var o0 = Mini.open; window.IE = null; Mini.open = function (o) { window.IE = o.umiIe; o.only = 'umi'; o.from = null; o.pay = null; return o0.call(Mini, o); };
        var F = await (await fetch('data/tochi_kusa.json')).json(), e = F.ev.filter(function (x) { return x.kind === 'mini'; })[0]; Walk.now.go(e.at[0], e.at[1] + 1, e); Clock.boost = 6;
      });
      for (i = 0; i < 40 && !await p.locator('.um-m').count(); i++) { await T(function () { var b = [].filter.call(document.querySelectorAll('.mi button, .ov .row button, button'), function (b) { return b.offsetParent && /^(スタート|やる|はい|とばす)$/.test(b.textContent.trim()); }).pop(); if (b) b.click(); }); await p.waitForTimeout(600); }
      await p.waitForTimeout(500); await shot('コースを選ぶ'); ck('ボタンが出る', await p.locator('[data-ie]').count() === 1, await T(function () { return window.IE; }));
      await p.click('[data-zu]'); await p.waitForTimeout(500); ck('「石の 図鑑」が開く', !await p.locator('.um-m').count()); await shot('図鑑'); await T(function () { var b = [].filter.call(document.querySelectorAll('.mi button'), function (b) { return b.offsetParent && /もどる|とじる|わかった/.test(b.textContent); }).pop(); if (b) b.click(); }); await p.waitForSelector('[data-ie]'); await p.waitForTimeout(900);
      await p.click('[data-ie]'); await p.waitForFunction(function () { return window.Tochi && Tochi.now && Tochi.now.walk() && Tochi.now.deep === 2 && !Tochi.now.busy; }, null, { timeout: 40000 }); await p.waitForTimeout(1500); await shot('海の中の家');
      if (await p.locator('.tc-ov').count()) { await shot('はじめの お知らせ'); await p.locator('.tc-ov button').last().click(); await p.waitForTimeout(500); }   // はじめて来た子への ブロックの説明（1回だけ）
      ck('コースの画面は残らない', !await p.locator('.mi').count()); ck('立っている・問題は出ていない', await T(function () { return !Tochi.now.umi.on && !document.querySelector('.tc-ov') && !document.querySelector('.ov'); }));
      await T(function () { Tochi.now.walk().player.put(5.5, 0.02, -8.2, 0); Tochi.now.walk().cam.snap(0); }); await p.waitForTimeout(400); await p.keyboard.down('ArrowUp'); await p.waitForTimeout(1500); await p.keyboard.up('ArrowUp'); await p.waitForTimeout(1200); ck('出口で 海へ', await T(function () { return !Tochi.now.deep && Tochi.now.umi.on; })); await shot('海へ出た');
      await p.click('[data-x=back]'); await p.waitForFunction(function () { return !window.Tochi.now && document.querySelector('#fd') && !document.querySelector('.tc'); }, null, { timeout: 15000 }); ck('「もどる」で 地図へ', true); await p.waitForTimeout(700); await shot('地図');
    } catch (e) { bad++; console.log('ERR', z, e.message.split('\n')[0]); await shot('エラー').catch(function () {}); } await cx.close();
  }
  for (var z of (process.env.SIZES || '1024x650').split(',')) await one(z);
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})();
