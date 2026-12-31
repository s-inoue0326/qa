// しずかに止める（js/ochi.js）：強く振ると、どの場面でも止まって「ひとやすみ」になり、「つづきから」を押すと、していた所の続きへ戻るか。写真も残す
// PART=a（地図・戦い・問題・ダンジョン）か b（ゲームセンター・レース）か c（自分の家）か s（戦いの間、何度も止める）で、分けて同時に動かせる。SIZES=810x1080,1080x810 PLAYWRIGHT=… node asobu/test/ochi_look.js <qaフォルダ> <出力先>
require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_ochi', PART = process.env.PART || 'abc', bad = 0;
fs.mkdirSync(OUT, { recursive: true }); var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.css': 'text/css', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function ng() { bad++; console.log.apply(console, ['NG'].concat([].slice.call(arguments))); }
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', br = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  async function one(z) {
    var w = +z.split('x')[0], h = +z.split('x')[1], cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await cx.newPage(), at = null; p.setDefaultTimeout(15000); p.on('pageerror', function (e) { ng(z, e.message); }); await require('./play.js')(p);
    var look = async function (k) { await p.screenshot({ path: OUT + '/' + z + '_' + k + '.png' }); if (await p.locator('#och').count()) ng(z, k, '雲のボタンが 残っている'); };
    var paused = function () { return p.evaluate(function () { return Clock.paused; }); }, hit = function () { return p.touchscreen.tap(w * 0.5, h * 0.3); }, tap = async function () { await p.waitForSelector('.szrb', { state: 'visible' }); await p.waitForTimeout(350); var b = await p.locator('.szrb').boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
    var db = function () { return p.evaluate(function () { return GameSave.load(); }); };
    var go = async function (f, stay) { await p.evaluate(async function (f) { var s = await GameSave.load(); delete s.live; new Function('s', f)(s); await GameSave.put(s); }, f || ''); await p.reload(); await p.waitForSelector('#go'); if (stay) return; await p.click('#go'); await p.waitForTimeout(700); await clear(); };
    var clear = async function () { for (var i = 0; i < 12 && await p.locator('.talk').count(); i++) { await p.locator('.talk').click({ timeout: 900 }).catch(function () {}); await p.waitForTimeout(280); } };
    // 暗くなる → 止まる → 月の前と、たたいている間は開かない → 1回さわると、していた所へ戻る
    var rest = async function (k, full) {
      var was = await paused(); await p.evaluate(function () { Ochi.open('swing'); }); await p.waitForSelector('.oc'); if (!await paused()) ng(z, k, '止まっていない');
      if (full) { await p.waitForTimeout(1000); if (await p.locator('.szrb').isVisible()) ng(z, k, 'ボタンが 早すぎる'); await hit(); await p.waitForTimeout(200); if (!await p.locator('.oc').count()) ng(z, k, '月の前に 開いた'); }
      if (full) for (var i = 0; i < 14; i++) { await hit(); await p.waitForTimeout(200); } await p.waitForSelector('.oc.ok'); if (full) { if (!await p.locator('.oc').count()) ng(z, k, 'たたいている間に 開いた'); await p.waitForTimeout(1900); await p.screenshot({ path: OUT + '/' + z + '_' + k + '_月.png' }); await hit(); await hit(); await p.waitForTimeout(300); if (!await p.locator('.oc').count()) ng(z, k, 'ボタンの外で 開いた'); await p.waitForTimeout(400); await p.tap('.szrh'); await p.screenshot({ path: OUT + '/' + z + '_' + k + '_大人.png' }); if (!await p.locator('.szrp').isVisible()) ng(z, k, '大人の説明が 出ない'); }
      await tap(); await p.waitForTimeout(400); if (await p.locator('.oc').count()) ng(z, k, '閉じない'); if (await paused() !== was) ng(z, k, '元の動きに 戻らない');
    };
    var ev = async function (kind) { await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; }); await p.waitForFunction(function () { return window.Walk && Walk.now; }); await p.evaluate(function (k) { return fetch('data/tochi_kusa.json').then(function (r) { return r.json(); }).then(function (F) { var e = F.ev.filter(function (x) { return x.kind === k; })[0]; Walk.now.go(e.at[0], e.at[1] + 1, e); Clock.boost = 6; }); }, kind); };
    await p.addInitScript(function () { if (window.DeviceOrientationEvent) DeviceOrientationEvent.requestPermission = function () { return Promise.resolve('granted'); }; });   // 動きの許可は、まねた物
    await p.goto(url); await p.waitForSelector('#go'); 
    await p.evaluate(async function () { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5); s.hero.name = 'アオ'; s.hero.lv = 14; s.hero.grade = 2; s.coin = 320; s.friend = 'p1'; s.friends = ['p1', 'k027']; C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); s.clear = 8; s.warp = { w1: 1, w2: 1 }; ['intro', 'walk', 'adv', 'craft', 'cave', 'cavein', 'def', 'fuse', 'move', 'mini', 'race'].forEach(function (k) { s.seen[k] = 1; }); await GameSave.put(s); });
    if (PART.indexOf('a') >= 0) {
    // 地図
    await go(); await p.waitForSelector('#fd'); await p.waitForTimeout(900); await clear(); await look('1地図'); await rest('1地図', true); if (!await p.locator('#fd').count()) ng(z, '地図へ戻らない');
    // 振った時：開く → 振っている間は月が出ない → すぐ戻す → しばらく出ない
    var shake = function () { return p.evaluate(async function () { for (var i = 0; i < 150; i++) { var e = new Event('devicemotion'), a = 28 * Math.abs(Math.sin(i / 60 * 16)); e.acceleration = { x: a, y: 0, z: 0 }; e.accelerationIncludingGravity = { x: a, y: 0, z: 9.8 }; dispatchEvent(e); await new Promise(function (ok) { setTimeout(ok, 14); }); } }); };
    var later = function (m) { return p.evaluate(function (m) { var n = Date.now; Date.now = function () { return n() + m * 60000; }; }, m); };
    await p.waitForTimeout(2100); await shake(); if (await p.locator('.oc').count()) ng(z, '前に出てから3分たたないのに 出た'); await later(11); await shake(); if (!await p.locator('.oc').count()) ng(z, '振っても 出ない'); else { await shake(); await shake(); if (await p.locator('.oc.ok').count()) ng(z, '振っているのに 月が出た'); await p.waitForSelector('.oc.ok'); await tap(); await p.waitForTimeout(300); var sw = (await db()).kimo.slice(-1)[0]; if (!(sw.d >= 3)) ng(z, '止まっていた秒が 残らない', JSON.stringify(sw)); if (sw.w !== 'swing' || sw.p !== 'f') ng(z, '振った記録', JSON.stringify(sw)); }
    if (await p.evaluate(function () { return !Ochi.html({ kimo: 'x' }) || !Ochi.html({ kimo: [null, { t: 'a' }] }); })) ng(z, 'こわれた記録');
    // おうちの方への見出し
    await p.evaluate(async function () { var d = document.createElement('div'); d.id = 'kt'; d.style.cssText = 'position:fixed;inset:0;z-index:999;background:#fff8e6;color:#222;padding:16px;overflow:auto'; d.innerHTML = Ochi.html(await GameSave.load()); document.body.appendChild(d); }); await p.screenshot({ path: OUT + '/' + z + '_記録.png' }); await p.evaluate(function () { document.querySelector('#kt').remove(); });
    for (var k of [['#stt', '2ステータス'], ['#isl', '2仲間'], ['#dic', '2図鑑'], ['#set', '2設定']]) { if (!await p.locator(k[0]).count()) { console.log(z, k[1], 'は地図に出ていない（とばす）'); continue; } await p.evaluate(function (q) { document.querySelector(q).click(); }, k[0]); await p.waitForSelector('#bk').catch(function () { return p.screenshot({ path: OUT + '/' + z + '_止まった.png' }).then(function () { throw new Error(k[1] + ' が開かない'); }); }); await p.waitForTimeout(300); await look(k[1]); await p.click('#bk'); await p.waitForSelector('#fd'); await p.waitForTimeout(500); await clear(); }
    // おうちの方への見出しと、設定
    await p.evaluate(function () { document.querySelector('#set').click(); }); await p.click('#ad'); await require('./otona.js')(p); await require('./otona.js')(p).catch(function () {}); await p.waitForSelector('[data-kd=nofuri]', { state: 'attached' }); await p.evaluate(function () { var d = document.querySelector('[data-kd=nofuri]').closest('details'); if (d) d.open = true; document.querySelector('[data-kd=nofuri]').scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(300); await p.screenshot({ path: OUT + '/' + z + '_おうちの方へ.png' });
    await p.locator('[data-kd=nofuri][data-v="1"]').click(); await p.waitForTimeout(400); if (!await p.evaluate(async function () { return (await GameSave.load()).opt.nofuri; })) ng(z, '設定が残らない');
    // 戦いと問題
    await go('s.clear=2;s.run={2:{i:0,foes:["e11","e01"]}};s.seen.n2=1;s.seen.quiz=1;s.seen.type=1;delete s.pos;');
    await p.waitForFunction(function () { return window.Walk && Walk.now; }); await p.evaluate(function () { return fetch('data/tochi_kusa.json').then(function (r) { return r.json(); }).then(function (F) { var e = F.ev.filter(function (x) { return x.id === 'n3b'; })[0], q = e.after || e.at; Walk.now.go(q[0], q[1], e); Clock.boost = 6; }); });
    for (var i = 0; i < 60 && !await p.locator('.arena').count(); i++) { await clear(); if (await p.locator('.ov .row button').count()) await p.locator('.ov .row button').last().click().catch(function () {}); await p.waitForTimeout(250); }
    await p.waitForSelector('.cmd [data-m]'); await look('3戦い'); await rest('3戦い'); for (i = 0; i < 40 && !await p.locator('.cmd .qz').count(); i++) { await clear(); if (await p.locator('.cmd [data-m]:not([disabled])').count()) await p.locator('.cmd [data-m]:not([disabled])').first().click({ timeout: 800 }).catch(function () {}); await p.waitForTimeout(150); }
    var q1 = await p.locator('.cmd .qz').first().textContent(); await look('3問題'); await rest('3問題'); if (await p.locator('.cmd .qz').first().textContent() !== q1) ng(z, '問題が かわった');
    // 字を書く画面。書きかけの線が残るか
    await p.evaluate(function () { Write.ask({ x: { k: '二', yomi: 'に', pre: '', post: 'つ', s: [[[25, 35], [84, 35]], [[12, 88], [97, 88]]] }, all: [], head: 'てきの こうげき！', cue: 0, T: Clock, alt: 'よける', play: function () {}, unlock: function () {}, after: function () {} }); }); await p.waitForTimeout(500); var wb = await p.locator('.wb').boundingBox(); await p.mouse.move(wb.x + 40, wb.y + 60); await p.mouse.down(); await p.mouse.move(wb.x + 120, wb.y + 62, { steps: 5 }); await p.mouse.up();
    var ik = await p.locator('.wr .ik').innerHTML(); await look('4字を書く'); await rest('4字を書く'); if (!ik || await p.locator('.wr .ik').innerHTML() !== ik) ng(z, '書きかけの線が 消えた');
    // ダンジョン
    await go('delete s.live;s.clear=8;s.ended=true;s.told=s.hero.won;s.gate=s.hero.won;s.pos=[21,45];'); await ev('cave'); for (i = 0; i < 60 && !await p.locator('.cvt').count(); i++) { await clear(); if (await p.locator('.ov .row button').count()) await p.locator('.ov .row button').first().click().catch(function () {}); await p.waitForTimeout(250); }
    await p.waitForSelector('.cvt'); await p.waitForTimeout(700); await clear(); await look('5洞くつ'); await rest('5洞くつ'); await go('s.cave=null;');
    }
    if (PART.indexOf('b') >= 0) {
    // ゲームセンターとレース
    for (var g of process.env.GAMES && process.env.GAMES !== '-' ? ['mini'] : ['mini', 'race']) {
      await go(); await ev(g); for (i = 0; i < 80 && !await p.locator('.mi,.rc').count(); i++) { await clear(); if (await p.locator('.ov .row button').count()) await p.locator('.ov .row button').first().click().catch(function () {}); await p.waitForTimeout(250); }
      if (g === 'mini') {
        await p.waitForSelector('.mi-hub'); await look('6ゲームセンター'); await p.waitForTimeout(350); var ids = await p.evaluate(function () { return Mini.list.map(function (x) { return x.id; }); }); if (process.env.GAMES) ids = process.env.GAMES.split(','); if (process.env.GAMES === '-') ids = []; if (process.env.IDS) console.log(ids.join());
        for (var id of ids) {
          await p.evaluate(x => Mini.now.tobira(x), id); await p.click('.mi-games [data-g=' + id + ']'); await p.waitForSelector('.mi-pn .go', { timeout: 40000 }); await p.waitForTimeout(400); await p.click('.mi-pn .go'); await p.waitForTimeout(700); if (await p.locator('.mi-men [data-m]').count()) { await p.locator('.mi-men [data-m]').first().click(); await p.waitForTimeout(700); } if (await p.locator('.um-m [data-c]').count()) { await p.locator('.um-m [data-c]:not([disabled])').first().click(); await p.waitForTimeout(700); }   /* 海は、どこまで もぐるかの地図で コースを選んでから始まる */ if (await p.locator('.an-c .go').count()) { await look('6' + id + '案内'); await p.evaluate(function () { var b = document.querySelector('.an-c .go'); if (b) b.click(); }); } await p.waitForSelector('.mi-ps').catch(function () { return p.screenshot({ path: OUT + '/' + z + '_止まった_' + id + '.png' }).then(function () { throw new Error(id + ' が始まらない'); }); }); await p.waitForTimeout(600); if (await p.locator('.mi-ov:not(.low) .go').count()) await p.locator('.mi-ov:not(.low) .go').click(); await p.waitForTimeout(1800); await look('6' + id);
          await p.evaluate(function () { Ochi.open('swing'); }); await p.waitForSelector('.oc.ok'); if (await p.locator('.mi-ps').count() && !await p.locator('.mi-ov').count()) ng(z, id, '止まっていない'); await tap(); await p.waitForTimeout(400); if (await p.locator('.oc').count()) ng(z, id, '閉じない'); if (await p.locator('.mi-pn h2').filter({ hasText: 'ひと' }).count()) ng(z, id, '続きに もどらない');
          await p.evaluate(function () { var b = document.querySelector('.mi-ps'); if (b && !document.querySelector('.mi-ov:not(.low)')) b.click(); }); await p.waitForTimeout(400); await p.locator('[data-end]').click(); await p.waitForSelector('.mi-hub'); await p.waitForTimeout(350); 
        }
      } else { await p.waitForSelector('.rc-pn .go', { timeout: 40000 }); await p.waitForTimeout(600); await look('7レース選ぶ'); await p.click('.rc-pn .go'); await p.waitForTimeout(900); await look('7レース問題'); await rest('7レース問題'); }
    }
    }
    if (PART.indexOf('c') >= 0) {
      // 自分の家（歩く時・建てる時）
      await go(); await ev('tochi'); await clear(); await p.waitForFunction(function () { return window.Tochi && Tochi.now && document.querySelector('.tc-pal button') && !document.querySelector('.tc-load'); }, null, { timeout: 60000 }); await p.waitForTimeout(700); if (await p.locator('.tc-hi').count()) await p.click('.tc-ov .go');
      await p.evaluate(function () { Clock.boost = 1; }); await p.waitForTimeout(900); await look('8家を歩く'); await rest('8家を歩く'); await p.click('[data-x=walk]'); await p.waitForTimeout(1200); await look('8家を建てる'); await rest('8家を建てる');
    }
    if (PART.indexOf('s') >= 0) {
      // 戦いの始めから終わりまで、演出の途中でも かまわず止めて戻る。最後まで進むか・からっぽの画面にならないか
      await p.evaluate(async function () { var s = await GameSave.load(); s.clear = 2; s.run = { 2: { i: 0, foes: ['e11'] } }; s.seen.n2 = s.seen.quiz = s.seen.type = 1; delete s.pos; delete s.live; s.hero.lv = 40; await GameSave.put(s); }); await p.reload(); await p.click('#go'); await p.waitForTimeout(700); await clear();
      await p.waitForFunction(function () { return window.Walk && Walk.now; }); await p.evaluate(function () { return fetch('data/tochi_kusa.json').then(function (r) { return r.json(); }).then(function (F) { var e = F.ev.filter(function (x) { return x.id === 'n3b'; })[0], q = e.after || e.at; Walk.now.go(q[0], q[1], e); Clock.boost = 2; }); });
      var n = 0, H = await require('./play.js')(p), fin = false, seen = {}, t0 = Date.now();
      for (var i2 = 0; i2 < 60 && !await p.locator('.arena').count(); i2++) { await clear(); if (await p.locator('.ov .row button').count()) await p.locator('.ov .row button').last().click().catch(function () {}); await p.waitForTimeout(250); }
      t0 = Date.now(); var tail = '', left = 0;
      while (Date.now() - t0 < 120000 && !fin) {
        if (await p.evaluate(function () { return document.documentElement.classList.contains('eb') && !document.querySelector('.oc,.endp,.adx'); })) {
          var at0 = await p.evaluate(function () { return document.querySelector('.arena') ? (document.querySelector('.cmd .qz') ? '問題' : document.querySelector('.cmd [data-m]') ? '技' : document.querySelector('.wr') ? '手書き' : '演出') : 'ほか'; }); seen[at0] = (seen[at0] || 0) + 1;
          n++; await p.evaluate(function () { Ochi.open('swing'); }); await p.waitForTimeout(60 + n * 37 % 200); await p.evaluate(function () { var d = window.__d = window.__d || Date.now; window.__o = (window.__o || 0) + 5000; Date.now = function () { return d() + window.__o; }; }); await tap(); await p.waitForFunction(function () { return !document.querySelector('.oc'); }); if (await paused()) ng(z, n, at0, '止まったまま');
        }
        if (await p.locator('.talk').count()) await p.locator('.talk').click({ timeout: 400 }).catch(function () {});
        else if (await p.locator('.cmd #nx,.cmd [data-n]').count()) { if (await p.locator('.cmd #nx').count()) fin = true; else await p.locator('.cmd [data-n]').first().click({ timeout: 400 }).catch(function () {}); }
        else if (await p.locator('.sfe button:not(.ng)').count()) await p.locator('.sfe button:not(.ng)').first().click({ timeout: 400 }).catch(function () {});
        else if (await p.locator('.wr [data-w=alt]').count()) await p.locator('.wr [data-w=alt]').click({ timeout: 400 }).catch(function () {});
        else if (await p.locator('.ov .row button').count()) await p.locator('.ov .row button').last().click({ timeout: 400 }).catch(function () {});
        else if (await p.locator('.cmd [data-m]:not([disabled])').count()) await p.locator('.cmd [data-m]:not([disabled])').first().click({ timeout: 400 }).catch(function () {});
        else if (await p.locator('.cmd [data-q]:not([disabled])').count()) { var a = await p.evaluate(async function () { var s = await GameSave.load(), q = s.live && s.live.q; return q ? q.x.a : window.__ans; }); await p.locator('.cmd [data-q="' + a + '"]:not([disabled])').click({ timeout: 500 }).catch(function () {}); }
        if (n > 5 && !await p.locator('.arena').count()) { if (++left > 20) fin = true; } else left = 0;   // 地図へもどった＝戦いは終わった
        await p.waitForTimeout(40);
      }
      await p.screenshot({ path: OUT + '/' + z + '_9最後.png' }); if (!fin) ng(z, '戦いが 最後まで進まない'); console.log(z, '止めた回数', n, JSON.stringify(seen));
    }
    await cx.close();
  }
  await Promise.all((process.env.SIZES || '412x780,1080x810').split(',').map(function (z) { return one(z).catch(function (e) { ng(z, (e.stack || '').split('\n').filter(function (l) { return /Error|waiting|ochi_look/.test(l); }).join(' ')); }); }));
  console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); process.exit(bad ? 1 : 0);
})();
