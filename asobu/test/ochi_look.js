// 「ひとやすみ」（はしの雲、js/ochi.js）：どの画面でも同じ所に出て、ほかのボタンと重ならず、押すと止まり、▶ で元の所へ戻るか。写真も残す
// PART=a（地図・戦い・問題・ダンジョン）か b（ゲームセンター・レース）か c（自分の家）で、分けて同時に動かせる。SIZES=810x1080,1080x810 PLAYWRIGHT=… node asobu/test/ochi_look.js <qaフォルダ> <出力先>
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_ochi', PART = process.env.PART || 'abc', bad = 0;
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
        var e = document.getElementById('och'), r = e.getBoundingClientRect(), o = []; if (!r.width) return { no: 1 };
        document.querySelectorAll('button,.me,.fl2,.bw-sc,.ry-top,.dg-top,.pt-s,.rc-rank,.rc-info,.ko-g,.ck-g,.mi-tip,.say,.plate').forEach(function (b) { if (b === e || !b.getClientRects().length || getComputedStyle(b).visibility === 'hidden') return; var t = document.querySelector('.ov,.mi,.rc'); if (t && !t.contains(b)) return; var q = b.getBoundingClientRect(); if (/me|fl2/.test(b.className) && b.tagName !== 'BUTTON') { var g = document.createRange(); g.selectNodeContents(b); q = g.getBoundingClientRect(); } var x = Math.min(q.right, r.right) - Math.max(q.left, r.left), y = Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top); if (x > (b.closest('.mi-games') || /No\.\d/.test(b.textContent) ? 40 : 2) && y > 2) o.push((b.id || b.className || b.tagName) + ':' + b.textContent.slice(0, 8)); });
        document.querySelectorAll('.top button').forEach(function (b) { var q = b.getBoundingClientRect(); if (q.right > innerWidth + 1) o.push('はみ出し:' + b.textContent); });
        return { p: Math.round(r.left) + ',' + Math.round(r.top) + ',' + Math.round(r.width) + 'x' + Math.round(r.height), o: o, hit: document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).closest('#och') === e };
      });
      await p.screenshot({ path: OUT + '/' + z + '_' + k + '.png' }); if (c.no) return ng(z, k, 'ボタンが無い'); if (at && at !== c.p && !(/^3/.test(k) && Math.min(w, h) <= 480) && k !== '8家を建てる') ng(z, k, '場所がちがう', c.p, at); at = at || c.p; if (c.o.length) ng(z, k, '重なり', c.o.join(' / ')); if (!c.hit) ng(z, k, '押せない');
    };
    var db = function () { return p.evaluate(function () { return GameSave.load(); }); };
    var go = async function (f, stay) { await p.evaluate(async function (f) { var s = await GameSave.load(); delete s.live; new Function('s', f)(s); await GameSave.put(s); }, f || ''); await p.reload(); await p.waitForSelector('#go'); if (stay) return; await p.click('#go'); await p.waitForTimeout(700); await clear(); };
    var clear = async function () { for (var i = 0; i < 12 && await p.locator('.talk').count(); i++) { await p.locator('.talk').click({ timeout: 900 }).catch(function () {}); await p.waitForTimeout(280); } };
    // 雲を押す → 止まる → 息が進む → ▶ で、していた所へ戻る
    var rest = async function (k, full) {
      var was = await p.evaluate(function () { return Clock.paused; }); await p.click('#och'); await p.waitForSelector('.oc .ocb'); if (!await p.evaluate(function () { return Clock.paused; })) ng(z, k, '止まっていない'); if (await p.locator('#och').isVisible()) ng(z, k, 'ひとやすみの上に、雲のボタンが出ている');
      if (full) {
        await p.waitForTimeout(3000); await p.screenshot({ path: OUT + '/' + z + '_' + k + '_息.png' }); await out('.oc button,.ocs i', k + '息'); await p.waitForSelector('.ocq [data-k]', { timeout: 40000 }); await p.waitForTimeout(200); await p.screenshot({ path: OUT + '/' + z + '_' + k + '_気持ち.png' }); await out('.oc button', k + '気持ち');
        await p.click('.ocq [data-k=oko]'); await p.waitForSelector('.ocq .w'); await p.waitForTimeout(1100); await p.screenshot({ path: OUT + '/' + z + '_' + k + '_人の所へ.png' }); await out('.oc button', k + '人'); await p.click('.ocq .w'); await p.waitForSelector('.ocq.h'); await p.waitForTimeout(200); await p.screenshot({ path: OUT + '/' + z + '_' + k + '_置いて.png' }); var s = await db(), e = (s.kimo || []).slice(-1)[0]; if (!e || e.k !== 'oko' || e.n < 3) ng(z, k, '記録がちがう', JSON.stringify(e)); else console.log(z, k, '記録', e.p, e.n, e.k);
      }
      await p.waitForTimeout(300); await p.click('.ocg button'); await p.waitForTimeout(400); if (await p.locator('.oc').count()) ng(z, k, '閉じない'); if (await p.evaluate(function () { return Clock.paused; }) !== was) ng(z, k, '元の動きに 戻らない');
    };
    var out = async function (q, k) { var l = await p.evaluate(function (q) { return [].filter.call(document.querySelectorAll(q), function (b) { var r = b.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1 || r.top < -1; }).map(function (b) { return b.className || b.tagName; }); }, q); var c = await p.evaluate(function () { var a = [].map.call(document.querySelectorAll('.oc button,.ocs i'), function (b) { return b.getBoundingClientRect(); }), n = 0; a.forEach(function (x, i) { a.slice(i + 1).forEach(function (y) { if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 2 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 2) n++; }); }); return n; }); if (l.length) ng(z, k, 'はみ出し', l.join()); if (c) ng(z, k, '重なり', c); };
    var ev = async function (kind) { await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; }); await p.waitForFunction(function () { return window.Walk && Walk.now; }); await p.evaluate(function (k) { return fetch('data/field.json').then(function (r) { return r.json(); }).then(function (F) { var e = F.ev.filter(function (x) { return x.kind === k; })[0]; Walk.now.go(e.at[0], e.at[1] + 1, e); Clock.boost = 6; }); }, kind); };
    await p.addInitScript(function () { if (window.DeviceOrientationEvent) DeviceOrientationEvent.requestPermission = function () { return Promise.resolve('granted'); }; });   // 動きの許可は、まねた物
    await p.goto(url); await p.waitForSelector('#go'); if (await p.locator('#och').isVisible().catch(function () { return false; })) ng(z, 'はじめの画面に 雲のボタンが出ている');
    await p.evaluate(async function () { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5); s.hero.name = 'アオ'; s.hero.lv = 14; s.hero.grade = 2; s.coin = 320; s.friend = 'p1'; s.friends = ['p1', 'k027']; C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); s.clear = 8; s.warp = { w1: 1, w2: 1 }; ['intro', 'walk', 'adv', 'craft', 'cave', 'cavein', 'def', 'fuse', 'move', 'mini', 'race'].forEach(function (k) { s.seen[k] = 1; }); await GameSave.put(s); });
    if (PART.indexOf('a') >= 0) {
    // 地図
    await go(); await p.waitForSelector('#fd'); await p.waitForTimeout(900); await clear(); await look('1地図'); await rest('1地図', true); if (!await p.locator('#fd').count()) ng(z, '地図へ戻らない');
    // 振った時：開く → すぐ戻す → しばらく出ない
    var shake = function () { return p.evaluate(async function () { for (var i = 0; i < 150; i++) { var e = new Event('devicemotion'), a = 28 * Math.abs(Math.sin(i / 60 * 16)); e.acceleration = { x: a, y: 0, z: 0 }; e.accelerationIncludingGravity = { x: a, y: 0, z: 9.8 }; dispatchEvent(e); await new Promise(function (ok) { setTimeout(ok, 14); }); } }); };
    await p.waitForTimeout(2100); await shake(); if (!await p.locator('.oc').count()) ng(z, '振っても 出ない'); else { await p.click('.ocg button'); await p.waitForTimeout(300); var sw = (await db()).kimo.slice(-1)[0]; if (sw.w !== 'swing' || sw.n) ng(z, '振った記録', JSON.stringify(sw)); await shake(); if (await p.locator('.oc').count()) ng(z, 'すぐ戻したのに、また出た'); }
    await p.evaluate(function () { document.querySelector('#och').classList.remove('gl'); }); if (await p.evaluate(function () { return !Ochi.html({ kimo: 'x' }) || !Ochi.html({ kimo: [null, { t: 'a' }] }); })) ng(z, 'こわれた記録');
    // おうちの方への見出し
    await p.evaluate(async function () { var d = document.createElement('div'); d.id = 'kt'; d.style.cssText = 'position:fixed;inset:0;z-index:999;background:#fff8e6;color:#222;padding:16px;overflow:auto'; d.innerHTML = Ochi.html(await GameSave.load()); document.body.appendChild(d); }); await p.screenshot({ path: OUT + '/' + z + '_記録.png' }); await p.evaluate(function () { document.querySelector('#kt').remove(); });
    await p.waitForTimeout(100); if (!await p.locator('#och.gl').count()) await p.evaluate(function () { var n = Date.now; Date.now = function () { return n() + 120000; }; }); await p.evaluate(function () { for (var i = 0; i < 11; i++) document.querySelector('.top,.me,body').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); if (!await p.locator('#och.gl').count()) ng(z, '連打で 光らない'); await p.waitForTimeout(900); await p.screenshot({ path: OUT + '/' + z + '_1光る.png' });
    for (var k of [['#stt', '2ステータス'], ['#isl', '2仲間'], ['#dic', '2図鑑'], ['#set', '2設定']]) { await p.click(k[0]); await p.waitForSelector('#bk'); await p.waitForTimeout(300); await look(k[1]); await p.click('#bk'); await p.waitForSelector('#fd'); await p.waitForTimeout(500); await clear(); }
    // おうちの方への見出しと、2つの設定
    await p.click('#set'); await p.click('#ad'); await require('./otona.js')(p).catch(function () {}); await p.waitForSelector('[data-kd=nofuri]', { state: 'attached' }); await p.evaluate(function () { var d = document.querySelector('[data-kd=nofuri]').closest('details'); if (d) d.open = true; document.querySelector('[data-kd=nohikari]').scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(300); await p.screenshot({ path: OUT + '/' + z + '_おうちの方へ.png' });
    await p.locator('[data-kd=nofuri][data-v="1"]').click(); await p.waitForTimeout(400); if (!await p.evaluate(async function () { return (await GameSave.load()).opt.nofuri; })) ng(z, '設定が残らない');
    // 戦いと問題
    await go('s.clear=2;s.run={2:{i:0,foes:["e11","e01"]}};s.seen.n2=1;s.seen.quiz=1;s.seen.type=1;delete s.pos;');
    await p.waitForFunction(function () { return window.Walk && Walk.now; }); await p.evaluate(function () { return fetch('data/field.json').then(function (r) { return r.json(); }).then(function (F) { var e = F.ev.filter(function (x) { return x.id === 'n3b'; })[0], q = e.after || e.at; Walk.now.go(q[0], q[1], e); Clock.boost = 6; }); });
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
        await p.waitForSelector('.mi-games'); await look('6ゲームセンター'); await p.waitForTimeout(350); var ids = await p.evaluate(function () { return Mini.list.map(function (x) { return x.id; }); }); if (process.env.GAMES) ids = process.env.GAMES.split(','); if (process.env.GAMES === '-') ids = []; if (process.env.IDS) console.log(ids.join());
        for (var id of ids) {
          await p.click('.mi-games [data-g=' + id + ']'); await p.waitForSelector('.mi-pn .go', { timeout: 40000 }); await p.waitForTimeout(400); await p.click('.mi-pn .go'); await p.waitForTimeout(700); if (await p.locator('.mi-men [data-m]').count()) { await p.locator('.mi-men [data-m]').first().click(); await p.waitForTimeout(700); } if (await p.locator('.an-c .go').count()) { await look('6' + id + '案内'); await p.evaluate(function () { var b = document.querySelector('.an-c .go'); if (b) b.click(); }); } await p.waitForSelector('.mi-ps').catch(function () { return p.screenshot({ path: OUT + '/' + z + '_止まった_' + id + '.png' }).then(function () { throw new Error(id + ' が始まらない'); }); }); await p.waitForTimeout(600); if (await p.locator('.mi-ov:not(.low) .go').count()) await p.locator('.mi-ov:not(.low) .go').click(); await p.waitForTimeout(1800); await look('6' + id);
          await p.click('#och'); await p.waitForSelector('.oc'); if (await p.locator('.mi-ps').count() && !await p.locator('.mi-ov').count()) ng(z, id, '止まっていない'); await p.waitForTimeout(300); await p.click('.ocg button'); await p.waitForTimeout(400); if (await p.locator('.oc').count()) ng(z, id, '閉じない'); if (await p.locator('.mi-pn h2').filter({ hasText: 'ひと' }).count()) ng(z, id, '続きに もどらない');
          await p.evaluate(function () { var b = document.querySelector('.mi-ps'); if (b && !document.querySelector('.mi-ov:not(.low)')) b.click(); }); await p.waitForTimeout(400); await p.locator('[data-end]').click(); await p.waitForSelector('.mi-games'); await p.waitForTimeout(350); 
        }
      } else { await p.waitForSelector('.rc-pn .go', { timeout: 40000 }); await p.waitForTimeout(600); await look('7レース選ぶ'); await p.click('.rc-pn .go'); await p.waitForTimeout(900); await look('7レース問題'); await rest('7レース問題'); }
    }
    }
    if (PART.indexOf('c') >= 0) {
      // 自分の家（歩く時・建てる時）
      await go(); await ev('tochi'); await clear(); await p.waitForFunction(function () { return window.Tochi && Tochi.now && document.querySelector('.tc-pal button') && !document.querySelector('.tc-load'); }, null, { timeout: 60000 }); await p.waitForTimeout(700); if (await p.locator('.tc-hi').count()) await p.click('.tc-ov .go');
      await p.evaluate(function () { Clock.boost = 1; }); await p.waitForTimeout(900); await look('8家を歩く'); await rest('8家を歩く'); await p.click('[data-x=walk]'); await p.waitForTimeout(1200); await look('8家を建てる'); await rest('8家を建てる');
    }
    await cx.close();
  }
  await Promise.all((process.env.SIZES || '412x780,1080x810').split(',').map(function (z) { return one(z).catch(function (e) { ng(z, (e.stack || '').split('\n').filter(function (l) { return /Error|waiting|ochi_look/.test(l); }).join(' ')); }); }));
  console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); process.exit(bad ? 1 : 0);
})();
