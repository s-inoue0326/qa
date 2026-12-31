// てきとうに答えた時・まちがえた時の画面（core.js の「てきとうに答えても勝てないようにする」）を、いろいろな大きさで動かして写す
// PLAYWRIGHT=… node asobu/test/kangae_look.js <qaフォルダ> <出力先>。SIZES=412x780,… で大きさを選べる
require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_kangae', bad = 0;
fs.mkdirSync(OUT, { recursive: true }); var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
var SIZE = (process.env.SIZES || '412x780,360x640,844x390,1080x810,810x1010').split(',');
function ng() { bad++; console.log.apply(console, ['NG'].concat([].slice.call(arguments))); }
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', br = await pw.chromium.launch();
  // kind：hayai＝読まずに押し続ける（入力→敵が逃げる）、yukkuri＝考えてまちがえる（空欄→弱い攻撃→次は助けつき）、chiisai＝小さい子の決まり（逃げない）
  async function one(z, kind) {
    var w = +z.split('x')[0], h = +z.split('x')[1], cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await cx.newPage(); p.setDefaultTimeout(15000); var H = await require('./play.js')(p), nm = z + '_' + kind; p.on('pageerror', function (e) { ng(nm, e.message); });
    var shot = async function (k) {
      // 問題が替わった直後の一瞬は、下の箱がのびきっていない。少し待っても切れたままの時だけ NG にする
      for (var c, j = 0; j < 6; j++) { if (j) await p.waitForTimeout(150); c = await p.evaluate(function () { return [].slice.call(document.querySelectorAll('.cmd button,.cmd .qz,.cmd .qn,.cmd .q0,.cmd .hd,.talk')).filter(function (b) { var q = b.getBoundingClientRect(); return q.width && (q.right > innerWidth + 1 || q.left < -1 || q.bottom > innerHeight + 1); }).map(function (b) { return b.textContent.slice(0, 12); }); }); if (!c.length) break; }
      if (c.length) ng(nm, k, '切れ', c.join('/')); await p.screenshot({ path: OUT + '/' + nm + '_' + k + '.png' });
    };
    await p.goto(url); await p.waitForSelector('#go');
    await p.evaluate(async function (kind) { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5); s.hero.name = 'アオ'; s.hero.kind = 'girl'; s.hero.lv = 6; s.hero.w = 'w3'; s.friends = ['p1', 'k027', 'k138', 'e01']; s.friend = 'k138'; s.hero.pv = 2; s.coin = 100; s.seen = { craft: 1, walk: 1, n2: 1, quiz: 1, type: 1, fuse: 1, def: 1 }; C.setMath(s, 1, 5); C.setKanji(s, 2, 0); C.setAns(s, kind === 'yukkuri' && innerWidth > 1000 ? 'pick' : 'step'); s.opt.auto = 1; if (kind === 'chiisai') s.think = 'young'; s.restQ = { m: 'many' }; s.grade.word = 0; s.beaten = { e18: 1, e25: 1 }; s.bag.ku = 30; s.clear = 2; s.run[2] = { i: 1, foes: ['e11', 'e18', 'e18'] }; delete s.pos; await GameSave.put(s); }, kind);
    await p.reload(); await p.click('#go'); await p.waitForTimeout(400); if (await p.locator('.ov .list').count()) await p.locator('.list button').nth(1).click(); await p.waitForSelector('#fd,.skip'); if (await p.locator('.skip').count()) await p.click('.skip'); await p.waitForSelector('#fd'); await p.waitForTimeout(500); for (var i = 0; i < 8 && await p.locator('.talk').count(); i++) { await p.locator('.talk').click({ timeout: 900 }).catch(function () {}); await p.waitForTimeout(250); }
    await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; });
    // 敵の所まで歩く。始まってすぐの、まだ動けない間（walk.js の busy）に出した行き先は消えるので、戦いに入るまで出し直す（PCが混んでいる時だけ、始まりの場所で止まっていた）
    await p.evaluate(async function () { var F = await (await fetch('data/tochi_kusa.json')).json(); window.__go = F.ev.filter(function (x) { return x.id === 'n3b'; })[0]; Clock.boost = 3; });
    for (var w0 = Date.now(); !await p.locator('.arena').count(); await p.waitForTimeout(200)) {
      if (Date.now() - w0 > 60000) { await shot('0歩けない'); throw new Error('戦いに入れない'); }
      if (await p.locator('.talk').count()) await p.locator('.talk').click({ timeout: 500 }).catch(function () {});
      else await p.evaluate(function () { var e = window.__go, q = e.after || e.at; if (Walk.now && document.querySelector('#fd') === Walk.now.canvas && Walk.now.idle()) Walk.now.go(q[0], q[1], e); });
    }
    var n = 0, typed = 0, fled = 0, weak = 0, help = 0, blank = 0, won = 0, log = [], hd = '', first = function () { return p.locator('.cmd .flw').count(); };
    for (var i = 0; i < 400 && !fled && !won && n < 9; i++) {
      hd = await H.text('.cmd .hd .grow'); if (/にげて/.test(hd)) { fled = 1; await shot('9逃げた'); await p.waitForSelector('.talk'); await shot('9話'); break; }
      if (/弱い攻撃/.test(hd)) { if (!weak++) await shot('5弱い攻撃'); }
      if (await p.locator('.cmd [data-b]').count() && !await p.locator('.cmd.hold').count()) { blank++; if (n && kind === 'yukkuri' && !help && await p.evaluate(async function () { var s = await GameSave.load(); return s.rush && s.rush.m > 1; })) { help = 1; await shot('6助けの空欄'); } await H.fill(); await p.waitForTimeout(60); continue; }
      if (await p.locator('.wr').count()) await H.write();
      else if (await p.locator('.cmd [data-y="1"]:not([disabled])').count() || await p.locator('.cmd [data-q]:not([disabled])').count()) {
        var ty = await p.locator('.cmd .kyp').count() > 0, f1 = await first() || hd === '考えよう', a = await p.evaluate(async function () { var s = await GameSave.load(), q = s.live && s.live.q; return q ? q.x.a : window.__ans; }), qz = await H.text('.cmd .qz');
        if (f1) { n++; if (ty) typed++; log.push((ty ? '入力' : '選ぶ') + '「' + hd + '」' + qz); if (ty && typed === 1) await shot('4入力'); else if (n === 1) await shot('1はじめ'); }
        if (f1) {      // 1回目は、わざとまちがえる
          if (kind === 'yukkuri') await p.waitForTimeout(3600); if (ty) await H.type(a, true); else await p.locator('.cmd [data-q]:not([data-q="' + a + '"])').first().click();
          if (n < 3 && kind !== 'chiisai') { await p.waitForSelector('.cmd.hold', { timeout: 3000 }).catch(function () { ng(nm, '待つ時間が無い', n); }); await shot('2まちがえた' + n); }
        } else { if (ty && n < 3) await shot('3二回目' + n); await H.ready(); if (await p.locator('.cmd .kyp').count()) await H.type(a); else await p.locator('.cmd [data-q="' + a + '"]').first().click({ timeout: 3000 }).catch(function () {}); }
        await p.waitForTimeout(60); continue;
      } else if (await p.locator('.hbx').count()) await p.locator('.hbx [data-n]').click({ timeout: 500 }).catch(function () {}); else if (await p.locator('.cmd [data-n]').count()) { await H.ready(); await p.locator('.cmd [data-n]').click({ timeout: 500 }).catch(function () {}); } else if (await p.locator('#nx').count()) { won = 1; } else if (await p.locator('.talk').count()) await p.locator('.talk').click({ timeout: 500 }).catch(function () {}); else if (await p.locator('.cmd [data-m]:not([disabled])').count()) await p.locator('.cmd [data-m]:not([disabled])').first().click({ timeout: 500 }).catch(function () {}); else if (await p.locator('.ov .go').count()) await p.locator('.ov .go').first().click({ timeout: 500 }).catch(function () {});
      await p.waitForTimeout(70);
    }
    if (!n) await shot('0止まった'); var s = await p.evaluate(function () { return GameSave.load(); }); console.log(nm, '問', n, '入力', typed, '空欄', blank, '弱い', weak, '助け', help, '逃げた', fled, '勝ち', won, JSON.stringify(s.rush), 'コイン', s.coin, '\n   ' + log.join(' ／ '));
    if (kind === 'hayai' && !(fled && typed && s.coin === 100 && !s.live)) ng(nm, '逃げない'); if (kind === 'yukkuri' && !(weak && help && !fled)) ng(nm, '助けが出ない'); if (kind === 'chiisai' && (fled || typed || await p.locator('.cmd.hold').count())) ng(nm, '小さい子がきびしい');
    if (fled) { for (i = 0; i < 40 && !await p.locator('#fd').count(); i++) { if (await p.locator('.talk').count()) await p.locator('.talk').click({ timeout: 500 }).catch(function () {}); else if (await p.locator('.ov .go').count()) await p.locator('.ov .go').first().click({ timeout: 500 }).catch(function () {}); await p.waitForTimeout(150); } if (!await p.locator('#fd').count()) ng(nm, '地図にもどらない'); else await shot('9地図'); }
    await cx.close();
  }
  var J = []; SIZE.forEach(function (z, i) { J.push([z, 'hayai'], [z, 'yukkuri']); if (!i) J.push([z, 'chiisai']); });
  for (var i = 0; i < J.length; i += 3) await Promise.all(J.slice(i, i + 3).map(function (j) { return one(j[0], j[1]).catch(function (e) { ng(j.join(), (e.stack || '').split('\n').filter(function (l) { return /Error|waiting|kangae_look/.test(l); }).join(' ')); }); }));
  console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); process.exit(bad ? 1 : 0);
})();
