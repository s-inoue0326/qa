// PLAYWRIGHT=… node asobu/test/cave_atk.js <qaフォルダ> <写真の出力先> … ダンジョンで、となりの敵への攻撃が、どの向き・どの押し方でも当たるか（2026-12-28「モンスターに攻撃できない」の点検）。
// 5歳の設定とふつうの設定で、攻撃ボタン・敵をさわる・スティックを敵の方へ倒したまま・ひとやすみの後・開き直した後を試す。「当たる」＝敵のHPが減る・倒れる・問題が出る、のどれか
require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_atk', bad = 0; fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.css': 'text/css' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', br = await pw.chromium.launch();
  await Promise.all([['5歳', 'y5', 768, 954], ['2年', 'g2', 768, 954], ['5歳スマホ', 'y5', 390, 780]].map(async function (K) {
    var cx = await br.newContext({ viewport: { width: K[2], height: K[3] }, hasTouch: true }), p = await cx.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', function (e) { bad++; console.log('ERR', K[0], e.message); }); await require('./play.js')(p);
    await p.goto(url); await p.waitForSelector('#go');
    await p.evaluate(async function (k) {
      var j = function (f) { return fetch('data/' + f).then(function (r) { return r.json(); }); }, R = await j('rules.json'), A = await j('town.json'), C = GameCore.make(R, GameRules, A, QuizKyouka), s = C.newSave(5), D = GameDungeon.make(R, GameRules, C.mon);
      s.hero.name = 'アオ'; s.friend = 'p4'; s.friends = ['p4']; s.clear = 2; s.hero.lv = 5; s.pos = [27, 46]; C.osusume(s, k, false, Chiisai); s.den = 1; Object.keys(A.story).forEach(function (k) { s.seen[k] = 1; }); s.seen.n1 = s.seen.intro = 1;
      s.cave = D.start({ seed: 11, foes: ['k001', 'k011', 'e01'], friend: 'tu', hp: 1, mode: 'easy', few: k[0] === 'y' }); s.cave.lv0 = 5; s.cave.at = 'cave'; await GameSave.put(s);
    }, K[1]);
    var open = async function () { await p.reload(); await p.waitForSelector('#go'); await p.click('#go'); await p.waitForFunction(function () { return window.Cave && Cave.now && document.querySelector('.cvt'); }); await p.waitForTimeout(900); }; await open();
    // 敵を1体だけにして、となりへ置く
    var set = function (c) { return p.evaluate(function (c) { var W = Cave.now, s = W.state(), f = s.foes[0] || window.__f || JSON.parse(sessionStorage.f), r = s.rooms[0], x = r.x + 2, y = r.y + 1; window.__f = f; sessionStorage.f = JSON.stringify(f); s.items = []; s.sign = null; s.next = 999; s.calm = 0; s.tome = 0; s.x = x; s.y = y; s.px = x; s.py = y + 1; s.foes = [f]; f.x = x + c[1]; f.y = y + c[2]; f.hp = f.max = 3; f.on = c[4] !== 0; delete f.ok; s.d = c[3]; s.hp = 1; W.floor(); }, c); };
    var see = async function (n) {
      await p.waitForTimeout(1000); var h = await p.evaluate(function () { var s = Cave.now.state(), f = s.foes[0]; return { q: !!document.querySelector('.qd'), hp: f ? f.hp : 0, idle: Cave.now.idle() }; }), ok = h.q || h.hp < 3; if (!ok) bad++; if (!ok || K[0] === '5歳') await p.screenshot({ path: OUT + '/' + K[0] + '_' + n + '.jpg', type: 'jpeg', quality: 80 }); console.log(ok ? 'ok' : 'NG', K[0], n, ok ? '' : JSON.stringify(h));
      if (h.q) { await p.evaluate(function () { document.querySelector('.qd [data-z]').click(); }); await p.waitForFunction(function () { return !document.querySelector('.qd'); }); await p.waitForTimeout(150); await p.waitForFunction(function () { return Cave.now.idle(); }); }
    };
    var A = async function () { var b = await p.locator('.abxy [data-k=a]').boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
    var on = async function (c) { var q = await p.evaluate(function () { var c = document.querySelector('#fd').getBoundingClientRect(); return [c.left, c.top, c.width, c.height]; }), k = Math.max(2, Math.round(Math.max(46, Math.min(84, Math.min(q[2], q[3] * 1.15) / 8.2)) / 16)); await p.touchscreen.tap(q[0] + q[2] / 2 + c[1] * 16 * k, q[1] + q[3] / 2 + c[2] * 13 * k); };
    var L = [['左を向いて左', -1, 0, 'left'], ['下を向いて左', -1, 0, 'down'], ['下を向いて上', 0, -1, 'down'], ['上を向いて右', 1, 0, 'up'], ['上を向いて下', 0, 1, 'up'], ['ねている敵', -1, 0, 'down', 0]];
    for (var i = 0; i < L.length; i++) { await set(L[i]); await A(); await see(L[i][0] + '_ボタン'); await set(L[i]); await on(L[i]); await see(L[i][0] + '_さわる'); }
    await set(L[1]); var b = await p.locator('.pad').boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + 18, b.y + b.height / 2, { steps: 4 }); await p.waitForTimeout(700); await p.mouse.up(); await p.waitForTimeout(500); var sl = await p.evaluate(function () { var s = Cave.now.state(), r = s.rooms[0]; return { d: r.x + 2 - s.x, q: !!document.querySelector('.qd'), hp: s.hp, n: s.foes.length }; });   // 敵の方へ倒したまま＝すりぬけて進む（12-30。問題は出ない・HPは減らない・敵は残る）
    if (!(sl.d > 0) || sl.q || sl.hp < 1 || sl.n !== 1) { bad++; console.log('NG', K[0], 'すりぬける', JSON.stringify(sl)); } else console.log('ok', K[0], 'スティックを倒したまま、すりぬける', JSON.stringify(sl)); await p.screenshot({ path: OUT + '/' + K[0] + '_surinuke.jpg', type: 'jpeg', quality: 80 });
    await set(L[0]); await A(); await p.waitForSelector('.qd'); await p.waitForTimeout(500); await p.evaluate(function () { document.querySelector('.qd [data-z]').click(); }); await p.waitForTimeout(700); await p.screenshot({ path: OUT + '/' + K[0] + '_oiharau.jpg', type: 'jpeg', quality: 80 }); await p.waitForTimeout(600);
    var ch = await p.evaluate(function () { var s = Cave.now.state(); return { n: s.foes.length, hp: s.hp, q: s.q, ov: !!document.querySelector('.ov') }; }); if (ch.n || ch.ov || ch.hp < 1) { bad++; console.log('NG', K[0], '「あとで」で追いはらう', JSON.stringify(ch)); } else console.log('ok', K[0], '「あとで」で追いはらう');
    await p.evaluate(function () { Ochi.open('swing'); }); await p.waitForSelector('.oc.ok'); await p.waitForSelector('.szrb', { state: 'visible' }); await p.waitForTimeout(400); await p.locator('.szrb').click({ force: true }); await p.waitForFunction(function () { return !document.querySelector('.oc'); }); await set(L[2]); await A(); await see('しずかに止めた後');
    await open(); await set(L[3]); await A(); await see('開き直した後'); await cx.close();
  })); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log('とまった', String(e.stack).slice(0, 600)); process.exit(1); });
