// PLAYWRIGHT=… node asobu/test/shisasa_look.js <qaフォルダ> <出力先> … はじめに選ぶ仲間の4体目「シササ」：選ぶ画面・選び直す画面・町で会って仲間になる・戦い・遠隔で相棒を替える
require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_sisasa', bad = 0; fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var br = await pw.chromium.launch();
  await Promise.all([[360, 640], [412, 780], [810, 1010], [1080, 810], [667, 375]].map(async function (z) {
    var n = z.join('x'), cx = await br.newContext({ viewport: { width: z[0], height: z[1] }, hasTouch: true }), p = await cx.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', function (e) { bad++; console.log('ERR', n, e.message); });
    try {
      var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', H = await require('./play.js')(p), shot = function (k) { return p.screenshot({ path: OUT + '/' + n + '_' + k + '.png' }); };
      var set = async function (js) { await p.goto(url); await p.waitForSelector('#go'); await p.evaluate(function (js) { return GameSave.load().then(function (s) { new Function('s', js)(s); return GameSave.put(s); }); }, js); await p.reload(); await p.waitForSelector('#go'); await p.click('#go'); await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd'); }); await p.waitForTimeout(500); };
      var talk = async function () { while (await p.locator('.talk').count()) { await p.waitForTimeout(270); await p.locator('.talk').click({ timeout: 1500 }).catch(function () {}); } };
      var A = JSON.parse(fs.readFileSync(ROOT + '/asobu/data/town.json')), R = JSON.parse(fs.readFileSync(ROOT + '/asobu/data/rules.json')), C = require(ROOT + '/asobu/js/core.js').make(R, require(ROOT + '/asobu/js/engine.js'), A, require(ROOT + '/asobu/js/kyouka.js')), s0 = C.newSave(77); C.setMath(s0, 3, 1); C.setKanji(s0, 3, 0); C.initSub(s0, 3); await p.goto(url); await p.waitForSelector('#go'); await p.evaluate(function (s) { return GameSave.put(s); }, s0);
      var base = 's.hero.name="アオ";s.friend="p1";s.friends=["p1"];s.hero.lv=3;s.coin=50;s.clear=3;s.pos=[13,39];' + Object.keys(A.story).filter(function (k) { return !/^plan_/.test(k); }).map(function (k) { return 's.seen["' + k + '"]=1;'; }).join('') + 's.seen.intro=1;s.seen.n1=1;';
      await set(base); await shot('1町で会う'); for (var i = 0; i < 8 && !await p.locator('.talk,.ov').count(); i++) { await p.keyboard.down('ArrowRight'); await p.waitForTimeout(150); await p.keyboard.up('ArrowRight'); await p.keyboard.press('Enter'); await p.waitForTimeout(700); }
      is(n + ' 話しかけると話す', /町を守っている|まもって/.test(await p.locator('.talk').textContent()), true); await shot('2話'); await talk(); await p.waitForSelector('.ov .go'); await shot('3さそう');
      await p.click('.ov button >> nth=-1').catch(function () {});
      await set(base); await p.click('#set'); await p.click('#sr'); await p.waitForSelector('[data-f=p4]'); await p.waitForTimeout(500); await shot('4選び直す'); is(n + ' 4体ならぶ', await p.evaluate(function () { return [document.querySelectorAll('.pick button').length, [].some.call(document.querySelectorAll('.pick button'), function (b) { var r = b.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth || b.scrollWidth > b.clientWidth + 2; }), [].every.call(document.querySelectorAll('.pick img'), function (i) { return i.naturalWidth > 0; })]; }), [4, false, true]);
      await p.click('[data-f=p4]'); await p.waitForFunction(function () { return Walk.now && document.querySelector('#fd'); }); await p.waitForTimeout(500); await shot('5いっしょに歩く'); var s = await p.evaluate(function () { return GameSave.load(); }); is(n + ' 相棒がシササ・前の仲間・レベル・コイン', [s.friend, s.friends, s.hero.lv, s.coin], ['p4', ['p4', 'p1'], 3, 50]);
      await set("s.clear=2;s.run={2:{i:0,foes:['e11','e01']}};delete s.pos;delete s.live;"); await p.evaluate(function () { return fetch('data/tochi_kusa.json').then(function (r) { return r.json(); }).then(function (F) { var e = F.ev.filter(function (x) { return x.id === 'n3b'; })[0], q = e.after || e.at; Walk.now.go(q[0], q[1], e); Clock.boost = 6; }); });
      for (i = 0; i < 120 && !await p.locator('.cmd [data-m]').count(); i++) { if (await p.locator('.talk').count()) await p.locator('.talk').click({ timeout: 700 }).catch(function () {}); else if (await p.locator('.ov .row button').count()) await p.locator('.ov .row button').first().click({ timeout: 700 }).catch(function () {}); await p.waitForTimeout(150); }
      await p.waitForSelector('.cmd [data-m]'); await p.waitForTimeout(1200); await shot('6戦い');
    } catch (e) { bad++; console.log('NG', n, String(e.message).slice(0, 200)); await p.screenshot({ path: OUT + '/' + n + '_NG.png' }).catch(function () {}); }
    await cx.close();
  }));
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})();
