// 「町へ行く」と「冒険へ出る」の絵。 node asobu/test/machi.js ルート [絵の出力先]
// 2026-12-27 本人「街に戻りがない」＝町の手前の橋で、町のワープ石がまだの子の地図に、町へ行くボタンが無かった。／「冒険のボタンが分からないのでアイコンで」
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0;
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
srv.listen(0, async function () {
  var br = await pw.chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/';
  for (var z of (process.env.SIZES || '810x1010,412x780,360x640,667x375').split(',')) try {
    var cx = await br.newContext({ viewport: { width: +z.split('x')[0], height: +z.split('x')[1] } }), p = await cx.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', function (e) { bad++; console.log('ERR', z, e.message); });
    var put = async function (js) { await p.evaluate(async function (js) { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5); s.hero.name = 'アオ'; s.hero.lv = 6; s.hero.grade = 3; s.friend = 'p1'; s.friends = ['p1']; C.setMath(s, 2, 1); C.setKanji(s, 2, 0); s.clear = 2; s.run = { 2: { i: 2, foes: ((await g('town.json')).nodes[2].foes).slice() } }; s.pos = [9, 38]; s.warp = { w1: 1, w5: 1 }; s.rest = 'w5'; s.told = s.hero.won; ['intro', 'walk', 'adv', 'craft', 'quiz', 'type', 'home', 'n0', 'n1', 'n2'].forEach(function (k) { s.seen[k] = 1; }); var d = new Date(), D = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); new Function('s', 'C', 'D', js)(s, C, D); await GameSave.put(s); }, js); await p.reload(); await p.waitForSelector('.title'); await p.waitForTimeout(500); };
    var shot = async function (k) { await p.waitForTimeout(350); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_' + k + '.png' }); };
    var pic = function (q) { return p.evaluate(function (q) { var b = document.querySelector(q), i = b && b.querySelector('.bkn'), r = i && i.getBoundingClientRect(), s = b && b.getBoundingClientRect(); return !!r && r.width > 50 && r.height > 30 && r.top >= s.top && r.bottom <= s.bottom && r.left >= s.left && r.right <= s.right && s.right <= innerWidth && s.bottom <= document.documentElement.scrollHeight && [].every.call(i.querySelectorAll('img'), function (x) { return x.naturalWidth > 0; }); }, q); };
    var load = function () { return p.evaluate(async function () { return GameSave.load(); }); };
    await p.goto(url); await p.waitForSelector('#go'); await put('');
    is(z + ' はじめの画面：宿題がない日＝冒険の絵', await pic('#go'), true); await shot('1はじめ'); await p.click('#go'); await p.waitForSelector('#ov');
    for (var i = 0; i < 20 && await p.locator('.talk').count(); i++) { await p.locator('.talk').click({ timeout: 700 }).catch(function () {}); await p.waitForTimeout(150); }
    await p.click('#ov'); await p.waitForSelector('.mpb'); is(z + ' 石がまだでも、町へ行くが出る', await p.locator('.mpb [data-t]').count(), 1); await shot('2地図');
    is(z + ' 地図のボタンが切れない', await p.evaluate(function () { return [].every.call(document.querySelectorAll('.mpb button'), function (b) { var r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }); }), true);
    await p.click('.mpb [data-t]'); await p.waitForFunction(function () { return !document.querySelector('.ov') && window.Walk && Walk.now && Walk.now.canvas.isConnected && Walk.now.pos()[1] === 37; }); await shot('3町'); var s = await load(); is(z + ' 町に着く・石が光る・話の進みは同じ', [s.pos, s.warp.w2, s.clear, s.run[2].i], [[12, 37], 1, 2, 2]);
    for (i = 0; i < 20 && await p.locator('.talk').count(); i++) { await p.locator('.talk').click({ timeout: 700 }).catch(function () {}); await p.waitForTimeout(150); }
    await p.keyboard.down('ArrowDown'); await p.waitForTimeout(60); await p.keyboard.up('ArrowDown'); await p.waitForTimeout(400); await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(1500); await p.keyboard.up('ArrowLeft'); for (i = 0; i < 12 && !await p.locator('.arena').count(); i++) { if (await p.locator('.talk').count()) await p.locator('.talk').click({ timeout: 700 }).catch(function () {}); else if (await p.locator('.ov .go').count()) await p.locator('.ov .go').first().click(); await p.waitForTimeout(400); }
    is(z + ' 道をふさぐ敵とは、町の側からも戦える', await p.locator('.arena').count() > 0, true);
    // 地図の「ここ」。どこにいても、名札に隠れず、地図の中に全部見える（本人 12-27 18:45「どこにいるかわからない」）
    for (var q of [['町の石の前', [12, 37], 2, 1], ['町の中', [13, 38], 3, 0], ['森の石の前', [14, 47], 2, 0], ['北', [28, 23], 4, 1], ['城の前', [16, 6], 7, 0], ['始まり', [8, 60], 0, 0]]) {
      await put('s.pos = ' + JSON.stringify(q[1]) + '; s.clear = ' + q[2] + '; s.hero.kind = ' + (q[3] ? '"girl"' : '"boy"') + '; s.warp = { w1: 1, w2: 1, w3: 1, w4: 1, w5: 1 }; if (s.clear !== 2) s.run = {}; for (var i = 0; i < 9; i++) s.seen["n" + i] = 1;'); await p.click('#go'); await p.waitForSelector('#ov');
      for (i = 0; i < 20 && await p.locator('.talk').count(); i++) { await p.locator('.talk').click({ timeout: 700 }).catch(function () {}); await p.waitForTimeout(150); }
      await p.click('#ov'); await p.waitForSelector('.mpm i'); await shot('6ここ_' + q[0]);
      is(z + ' ここ：' + q[0], await p.evaluate(function () {
        var l = [], R = function (e) { return e.getBoundingClientRect(); }, cut = function (a, b) { return a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1; }, v = R(document.querySelector('.mapv')), i = R(document.querySelector('.mpm i')), b = R(document.querySelector('.mpm b')), n = document.querySelector('.mpg svg'), S = [].slice.call(document.querySelectorAll('.mpw span')).filter(function (x) { return x.style.visibility !== 'hidden'; });
        [i, b].forEach(function (r) { if (r.left < v.left - 1 || r.right > v.right + 1 || r.top < v.top - 7 || r.bottom > v.bottom + 1) l.push('地図からはみ出す'); }); if (n && cut(R(n), i)) l.push('次の印と重なる');
        S.forEach(function (t, k) { var r = R(t); if (cut(r, i) || cut(r, b)) l.push('名札と重なる ' + t.textContent); if (n && cut(r, R(n))) l.push('次の印と名札 ' + t.textContent); S.slice(k + 1).forEach(function (u) { if (cut(r, R(u))) l.push('名札どうし ' + t.textContent + u.textContent); }); }); return l;
      }), []);
    }
    await put('C.owDay(s, D); s.ow.left = 0; s.ow.end = 1;'); is(z + ' 今日はおしまい：冒険へもどるに絵', await pic('#mo'), true); await shot('4おしまい');
    await put('s.small = { age: 5, lv: {}, n: 0, adv: 1 };'); is(z + ' 5さい：あそぶに絵', await pic('#go'), true); await shot('5小さい子'); await cx.close();
  } catch (e) { bad++; console.log('NG', z, e.message.split('\n').slice(0, 8).join(' ')); }
  console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
});
