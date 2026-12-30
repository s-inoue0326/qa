// 家を建てる画面：右のボタン（できた・1つ戻す・消す・見本を回す）が、動かさなくても全部見えるか（お子さんの報告 2026-12-30「文字が見切れてます」、iPad 横 1024x605）
// SIZES=1024x605 PLAYWRIGHT=… node asobu/test/build_button.js <qaフォルダ> <出力先>
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/build_button', bad = 0;
fs.mkdirSync(OUT, { recursive: true }); var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.css': 'text/css', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', br = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  var Z = (process.env.SIZES || '1024x605,1024x665,1024x698,1024x570,1180x740').split(','), z0 = Z[0].split('x'), cx = await br.newContext({ viewport: { width: +z0[0], height: +z0[1] }, hasTouch: true }), p = await cx.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', function (e) { bad++; console.log('ERR', e.message); });
  var T = function (f, a) { return p.evaluate(f, a); };
  try {
      await p.goto(url); await p.waitForSelector('#go');
      await T(async function () { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5); s.hero.name = 'アオ'; s.hero.lv = 14; s.hero.pv = 2; s.small = { age: 5, adv: 1, lv: { kazu: 2, onaji: 2, kotoba: 1 }, n: 7 }; s.hero.grade = 2; s.friend = 'p1'; s.friends = ['p1']; C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); s.clear = 8; s.warp = { w1: 1, w2: 1 }; s.pos = [20, 35]; s.ended = true; s.told = s.gate = s.hero.won = 1; ['intro', 'cave', 'mate'].forEach(function (k) { s.seen[k] = 1; }); for (var i = 0; i < 20; i++) s.seen['n' + i] = 1; s.tane = 60; s.seen.walk = s.seen.adv = s.seen.craft = 1; s.clear=8;s.ended=true;s.run={};s.pos=[21,45];s.homes={};s.friends=["p1"];s.friend="p1";s.beaten={e11:1,e25:1};s.bag={hi:40,ku:40,tu:40,ka:40,mi:40};s.coin=0;s.seen={intro:1,walk:1,adv:1,def:1,quiz:1,type:1,craft:1,home:1,shop:1,plan_see:1,plan_turn:1,plan_view:1};; await GameSave.put(s); });
      var open = async function (k) {   // k＝see・turn・view か free（自分で考える）
        await T(async function (l) { var s = await GameSave.load(); delete s.live; delete s.half; s.homes = {}; s.friends = ['p1']; s.bag = { hi: 40, ku: 40, tu: 40, ka: 40, mi: 40 }; s.plan = { lv: l, run: 1, all: 0, ok: 0, days: {} }; await GameSave.put(s); }, { see: 1, turn: 9, view: 10, free: 1 }[k]);
        await p.reload(); await p.waitForSelector('#go'); await p.click('#go'); await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; }, null, { timeout: 40000 }); await p.waitForTimeout(300);
        for (var i = 0; i < 12; i++) { if (await p.locator('.talk').count()) await p.locator('.talk').click({ timeout: 900 }).catch(function () {}); else if (await p.locator('.ov .row button').count()) await p.locator('.ov .row button').last().click({ timeout: 900 }).catch(function () {}); else break; await p.waitForTimeout(250); }
        await p.click('#isl'); await p.click('[data-tb=b]'); await p.click('[data-b=e11]'); await p.locator('.ov button').nth(k === 'free' ? 1 : 0).click(); await p.waitForSelector('.plot'); await p.waitForTimeout(250);
      };
      for (var k of (process.env.K || 'see,turn,view,free').split(',')) {
        await p.setViewportSize({ width: +z0[0], height: +z0[1] }); await open(k);
        for (var z of Z) {
          await p.setViewportSize({ width: +z.split('x')[0], height: +z.split('x')[1] }); await p.waitForTimeout(500);
          var r = await T(function () { var sc = document.querySelector('.bl').parentNode; sc.scrollTop = 0; var L = document.querySelector('.slots'); while (L.children.length < 20) L.insertAdjacentHTML('beforeend', '<span class="blk no"></span>'); var o = [], S = document.querySelector('.smp'), s = S && S.getBoundingClientRect(), f = document.querySelector('.slots').getBoundingClientRect(); document.querySelectorAll('.bl .sd button').forEach(function (b) { var q = b.getBoundingClientRect(), e = document.elementFromPoint(q.left + q.width / 2, q.bottom - 3); if (q.bottom + 5 > innerHeight || q.right > innerWidth || !e || !b.contains(e) || b.scrollWidth > b.clientWidth + 1) o.push(b.id + ':' + Math.round(q.bottom)); }); if (s && innerWidth > innerHeight && s.bottom > f.top + 1) o.push('見本が重なる'); return o; });
          if (r.length) bad++; console.log((r.length ? 'NG ' : 'ok ') + z + ' ' + k + ' ' + r.join(' ')); await p.screenshot({ path: OUT + '/' + z + '_' + k + '.png' });
        }
      }
  } catch (e) { bad++; console.log('ERR', e.message.split('\n')[0]); }
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})();
