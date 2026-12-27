// 「おわる」：どの画面でも左上の同じ所に出て、押すと保存して終わりの画面へ行くか。続きから始められるか。いろいろな大きさで写す
// SIZES=412x780,1080x810 PLAYWRIGHT=… node asobu/test/end_look.js <qaフォルダ> <出力先>
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_end', bad = 0;
fs.mkdirSync(OUT, { recursive: true }); var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.css': 'text/css', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function ng() { bad++; console.log.apply(console, ['NG'].concat([].slice.call(arguments))); }
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', br = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  async function one(z) {
    var w = +z.split('x')[0], h = +z.split('x')[1], cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await cx.newPage(), at = null; p.setDefaultTimeout(15000); p.on('pageerror', function (e) { ng(z, e.message); }); await require('./play.js')(p);
    // ボタンの場所が同じか。ほかのボタンや文字と重なっていないか
    var look = async function (k) {
      var c = await p.evaluate(function () {
        var e = document.getElementById('end'), r = e.getBoundingClientRect(), o = []; if (!r.width) return { no: 1 };
        document.querySelectorAll('button,.me,.fl2,.bw-sc,.ry-top,.dg-top,.pt-s,.rc-rank,.rc-info,.ko-g,.ck-g,.mi-tip,.say,.plate').forEach(function (b) { if (b === e || !b.getClientRects().length || getComputedStyle(b).visibility === 'hidden') return; var t = document.querySelector('.ov,.mi,.rc'); if (t && !t.contains(b)) return; var q = b.getBoundingClientRect(); if (/me|fl2/.test(b.className) && b.tagName !== 'BUTTON') { var g = document.createRange(); g.selectNodeContents(b); q = g.getBoundingClientRect(); } var x = Math.min(q.right, r.right) - Math.max(q.left, r.left), y = Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top); if (x > 2 && y > 2) o.push((b.id || b.className || b.tagName) + ':' + b.textContent.slice(0, 8)); });
        document.querySelectorAll('.top button').forEach(function (b) { var q = b.getBoundingClientRect(); if (q.right > innerWidth + 1) o.push('はみ出し:' + b.textContent); });
        return { p: Math.round(r.left) + ',' + Math.round(r.top) + ',' + Math.round(r.width) + 'x' + Math.round(r.height), o: o, hit: document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).closest('#end') === e };
      });
      await p.screenshot({ path: OUT + '/' + z + '_' + k + '.png' }); if (c.no) return ng(z, k, 'ボタンが無い'); if (at && at !== c.p) ng(z, k, '場所がちがう', c.p, at); at = at || c.p; if (c.o.length) ng(z, k, '重なり', c.o.join(' / ')); if (!c.hit) ng(z, k, '押せない');
    };
    var db = function () { return p.evaluate(function () { return GameSave.load(); }); };
    var go = async function (f, stay) { await p.evaluate(async function (f) { var s = await GameSave.load(); delete s.live; new Function('s', f)(s); await GameSave.put(s); }, f || ''); await p.reload(); await p.waitForSelector('#go'); if (stay) return; await p.click('#go'); await p.waitForTimeout(700); await clear(); };
    var clear = async function () { for (var i = 0; i < 12 && await p.locator('.talk').count(); i++) { await p.locator('.talk').click({ timeout: 900 }).catch(function () {}); await p.waitForTimeout(280); } };
    var end = async function (k) { await p.click('#end'); await p.waitForSelector('.endp'); if (k) await p.screenshot({ path: OUT + '/' + z + '_' + k + '_確かめ.png' }); await p.click('.endp [data-i="1"]'); await p.waitForSelector('.fine'); await p.waitForTimeout(300); if (await p.locator('.mi,.rc,.ov').count()) ng(z, k, '前の画面が残っている'); if (await p.locator('#end').isVisible()) ng(z, k, '終わりの画面に ボタンが出ている'); };
    var ev = async function (kind) { await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; }); await p.evaluate(function (k) { return fetch('data/field.json').then(function (r) { return r.json(); }).then(function (F) { var e = F.ev.filter(function (x) { return x.kind === k; })[0]; Walk.now.go(e.at[0], e.at[1] + 1, e); Clock.boost = 6; }); }, kind); };
    await p.goto(url); await p.waitForSelector('#go'); if (await p.locator('#end').isVisible().catch(function () { return false; })) ng(z, 'はじめの画面に ボタンが出ている');
    await p.evaluate(async function () { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5); s.hero.name = 'アオ'; s.hero.lv = 14; s.hero.grade = 2; s.coin = 320; s.friend = 'p1'; s.friends = ['p1', 'k027']; C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); s.clear = 8; s.warp = { w1: 1, w2: 1 }; ['intro', 'walk', 'adv', 'craft', 'cave', 'cavein', 'def', 'fuse', 'move', 'mini', 'race'].forEach(function (k) { s.seen[k] = 1; }); await GameSave.put(s); });
    // 地図
    await go(); await p.waitForSelector('#fd'); await p.waitForTimeout(900); await clear(); await look('1地図'); var a = await db(); await end('1地図'); await p.waitForTimeout(1800); await p.screenshot({ path: OUT + '/' + z + '_1残した.png' });
    var out = await p.evaluate(function () { return [].filter.call(document.querySelectorAll('.fine h1,.fine .panel,.fine .svb,.fine button'), function (b) { var q = b.getBoundingClientRect(); return q.right > innerWidth + 1 || q.left < -1 || q.bottom > innerHeight + 1 || q.top < -1; }).map(function (b) { return b.className || b.tagName; }); }); if (out.length) ng(z, '残した はみ出し', out.join());
    await p.click('#hm'); await p.waitForSelector('#go'); await p.click('#go'); await p.waitForSelector('#fd'); var b = await db(); if (JSON.stringify(a.pos) !== JSON.stringify(b.pos) || b.coin !== a.coin) ng(z, '続きの場所がちがう'); await p.waitForTimeout(600); await clear();
    for (var k of [['#stt', '2ステータス'], ['#isl', '2仲間'], ['#dic', '2図鑑'], ['#set', '2設定']]) { await p.click(k[0]); await p.waitForSelector('#bk'); await p.waitForTimeout(300); await look(k[1]); await p.click('#bk'); await p.waitForSelector('#fd'); await p.waitForTimeout(500); await clear(); }
    // 戦い：技を選ぶ所で終わる。まだ遊ぶ → 続けられる
    await go('s.clear=2;s.run={2:{i:0,foes:["e11","e01"]}};s.seen.n2=1;s.seen.quiz=1;s.seen.type=1;delete s.pos;');
    await p.evaluate(function () { return fetch('data/field.json').then(function (r) { return r.json(); }).then(function (F) { var e = F.ev.filter(function (x) { return x.id === 'n3b'; })[0], q = e.after || e.at; Walk.now.go(q[0], q[1], e); Clock.boost = 6; }); }).catch(function (e) { ng(z, e.message); });
    for (var i = 0; i < 60 && !await p.locator('.arena').count(); i++) { await clear(); if (await p.locator('.ov .row button').count()) await p.locator('.ov .row button').last().click().catch(function () {}); await p.waitForTimeout(250); }
    await p.waitForSelector('.cmd [data-m]'); await look('3戦い'); await p.click('#end'); await p.waitForSelector('.endp'); await p.click('.endp [data-i="0"]'); await p.waitForTimeout(300); if (await p.evaluate(function () { return Clock.paused; })) ng(z, '止まったまま'); for (i = 0; i < 40 && !await p.locator('.cmd .qz').count(); i++) { await clear(); if (await p.locator('.cmd [data-m]:not([disabled])').count()) await p.locator('.cmd [data-m]:not([disabled])').first().click({ timeout: 800 }).catch(function () {}); await p.waitForTimeout(150); } await look('3問題'); await end('3問題'); await p.click('#bk'); await p.waitForSelector('.arena .plate'); await p.waitForSelector('.cmd [data-m]');
    // 3問だけ
    await go('delete s.live;s.clear=8;s.ended=true;s.told=s.hero.won;s.gate=s.hero.won;s.pos=[21,45];s.hero.grade=1;', true); if (await p.locator('#san').count()) { await p.click('#san'); await p.waitForSelector('.cmd .qz'); await look('4三問'); await end('4三問'); } else console.log(z, '3問だけは出ていない');
    // ダンジョン：途中で終わっても、同じ階の続きから
    await go(); await ev('cave'); for (i = 0; i < 60 && !await p.locator('.cvt').count(); i++) { await clear(); if (await p.locator('.ov .row button').count()) await p.locator('.ov .row button').first().click().catch(function () {}); await p.waitForTimeout(250); }
    await p.waitForSelector('.cvt'); await p.waitForTimeout(700); await clear(); await look('5洞くつ'); await p.click('#qa'); await p.waitForSelector('.qd .qz'); await look('5扉の問題'); await end('5扉の問題'); await p.click('#bk'); await p.waitForSelector('.cvt').catch(function () { ng(z, 'ダンジョンの続きに ならない'); }); await go('s.cave=null;');
    // ゲームセンターとレース
    for (var g of ['mini', 'race']) {
      await go(); await ev(g); for (i = 0; i < 80 && !await p.locator('.mi,.rc').count(); i++) { await clear(); if (await p.locator('.ov .row button').count()) await p.locator('.ov .row button').first().click().catch(function () {}); await p.waitForTimeout(250); }
      if (g === 'mini') {
        await p.waitForSelector('.mi-games'); await look('6ゲームセンター'); var ids = await p.evaluate(function () { return Mini.list.map(function (x) { return x.id; }); });
        for (var id of ids) { await p.click('.mi-games [data-g=' + id + ']'); await p.waitForSelector('.mi-pn .go', { timeout: 40000 }); await p.waitForTimeout(500); await look('6' + id + '選ぶ'); await p.click('.mi-pn .go'); await p.waitForSelector('.mi-ps'); await p.waitForTimeout(600); if (await p.locator('.mi-ov:not(.low) .go').count()) await p.locator('.mi-ov:not(.low) .go').click(); await p.waitForTimeout(2200); await look('6' + id); await p.click('#end'); await p.waitForSelector('.endp'); if (await p.locator('.mi-ps').count() && !await p.locator('.mi-ov').count()) ng(z, id, '止まっていない'); await p.click('.endp [data-i="0"]'); await p.waitForTimeout(400); if (await p.locator('.mi-pn h2').filter({ hasText: 'ひと' }).count()) ng(z, id, '続きに もどらない'); await p.evaluate(function () { var b = document.querySelector('.mi-ps'); if (b && !document.querySelector('.mi-ov:not(.low)')) b.click(); }); await p.waitForTimeout(400); await p.locator('[data-end]').click(); await p.waitForSelector('.mi-games'); await p.waitForTimeout(350); }
      } else { await p.waitForSelector('.rc-pn .go', { timeout: 40000 }); await p.waitForTimeout(600); await look('7レース選ぶ'); await p.click('.rc-pn .go'); await p.waitForTimeout(900); await look('7レース問題'); }
      await end('8' + g); await p.click('#bk'); await p.waitForSelector('#fd'); await p.waitForTimeout(300);
    }
    await cx.close();
  }
  await Promise.all((process.env.SIZES || '412x780,1080x810').split(',').map(function (z) { return one(z).catch(function (e) { ng(z, (e.stack || '').split('\n').filter(function (l) { return /Error|waiting|end_look/.test(l); }).join(' ')); }); }));
  console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); process.exit(bad ? 1 : 0);
})();
