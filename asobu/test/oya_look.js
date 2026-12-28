// はじめの画面の「おうちの方へ」。リモコンが一番上・ふりがな無し・はみ出し・入／切・お子さんの端末ではリモコンを開かない。 node asobu/test/oya_look.js ルート [絵の出力先]
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0;
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.css': 'text/css' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
srv.listen(0, async function () {
  var br = await pw.chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/';
  await Promise.all((process.env.SIZES || '768x954,1024x690,412x780,360x640,844x390').split(',').map(async function (z) {
    try {
      var p = await br.newPage({ viewport: { width: +z.split('x')[0], height: +z.split('x')[1] }, hasTouch: true, deviceScaleFactor: 2 }); p.setDefaultTimeout(20000); p.on('pageerror', function (e) { bad++; console.log('ERR', z, e.message); });
      await p.goto(url); await p.waitForSelector('#go');
      await p.evaluate(async function () { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka); for (var id of ['main', 'p2']) { var s = C.newSave(5); s.hero.name = id === 'main' ? 'アオ' : 'ミドリ'; s.hero.grade = 2; s.hero.lv = 14; s.friend = 'p1'; s.friends = ['p1']; C.setMath(s, 2, 1); C.setKanji(s, 2, 0); s.told = s.hero.won; s.pack = { g: 2, st: {} }; ['intro', 'walk', 'adv', 'craft', 'quiz'].forEach(function (k) { s.seen[k] = 1; }); GameSave.use(id); await GameSave.put(s); } GameSave.use('main'); });
      var open = async function () { await p.click('#ot'); await require('./otona.js')(p); await p.waitForSelector('.oya'); await p.waitForTimeout(250); }, shot = async function (k) { if (OUT) await p.screenshot({ path: OUT + '/' + z + '_' + k + '.png' }); };
      await p.reload(); await p.waitForSelector('#ot'); await p.waitForFunction(function () { return window.Hikae; }); await open(); await shot('お子さんの端末');
      is(z + ' 一番上はリモコン、もどるは小さい', await p.evaluate(function () { var b = [].slice.call(document.querySelectorAll('.oya button')), h = b[0].getBoundingClientRect(), r = b[1].getBoundingClientRect(); return [b[1].dataset.go, h.width < 110 && h.height >= 44, r.height > h.height]; }), ['rimo', true, true]);
      is(z + ' ふりがな無し・はみ出し無し', await p.evaluate(function () { var o = document.querySelector('.oya'), l = []; if (o.querySelector('rt')) l.push('ふりがな'); var R = o.getBoundingClientRect(); if (R.left < 0 || R.right > innerWidth) l.push('箱'); o.querySelectorAll('button').forEach(function (b) { if (b.offsetWidth && b.scrollWidth > b.clientWidth + 1) l.push(b.textContent + b.scrollWidth + '>' + b.clientWidth); }); return l; }), []);
      await p.click('.oyr'); await p.waitForSelector('.ov .ah'); is(z + ' お子さんの端末では開かない', [/この端末では/.test(await p.locator('.ah').last().innerText()), /\/asobu\/$/.test(p.url())], [true, true]); await shot('リモコンは開かない'); await p.locator('.ov button.go').last().click(); await p.waitForTimeout(150); is(z + ' 元の窓にもどる', await p.locator('.oya').count(), 1);
      var S = function () { return p.evaluate(async function () { return !!(await GameSave.load()).opt.nokami; }); }; await p.click('#oysw'); await p.waitForTimeout(250); is(z + ' 切にする', [await p.getAttribute('#oysw', 'aria-checked'), await S()], ['false', true]); await shot('切'); await p.click('#oysw'); await p.waitForTimeout(250); is(z + ' 入にもどる', [await p.getAttribute('#oysw', 'aria-checked'), await S()], ['true', false]); await p.click('.oyh button'); await p.waitForTimeout(150); is(z + ' とじる', await p.locator('.ov').count(), 0);
      await p.evaluate(function () { Hikae.full = function () { return { key: 'x' }; }; }); await open(); await shot('親のスマホ'); await Promise.all([p.waitForURL(/\/enkaku\//), p.click('.oyr')]); is(z + ' 親のスマホでは開く', /\/enkaku\//.test(p.url()), true);
      await p.close();
    } catch (e) { bad++; console.log('NG', z, e.message.split('\n').slice(0, 6).join(' ')); }
  }));
  console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
});
