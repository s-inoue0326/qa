// まちがえて更新しても（再読み込み）、していた所の続きから始められるか。画面ごとに途中で読み直して「つづきから」を押す。ガードの円も写す
// VP=412x780 PLAYWRIGHT=… node asobu/test/tsuzuki.js <qaフォルダ> <出力先> [battle,learn,make,race,mini]
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_tsuzuki', only = (process.argv[4] || 'battle,learn,make,race,mini').split(','), bad = 0, VP = (process.env.VP || '412x780').split('x').map(Number);
fs.mkdirSync(OUT, { recursive: true }); var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.css': 'text/css', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', br = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  async function part(name, f) {
    if (only.indexOf(name) < 0) return; var cx = await br.newContext({ viewport: { width: VP[0], height: VP[1] }, hasTouch: true }), p = await cx.newPage(); p.setDefaultTimeout(20000); var H = await require('./play.js')(p); p.on('pageerror', function (e) { bad++; console.log('ERR', name, e.message); });
    var X = { p: p, H: H, shot: function (k) { return p.screenshot({ path: OUT + '/' + k + '.png' }); }, db: function () { return p.evaluate(function () { return GameSave.load(); }); } };
    X.clear = async function () { for (var i = 0; i < 12 && await p.locator('.talk').count(); i++) { await p.locator('.talk').click({ timeout: 900 }).catch(function () {}); await p.waitForTimeout(280); } };
    X.go = async function (f) { if (f) await p.evaluate(async function (f) { var s = await GameSave.load(); new Function('s', f)(s); await GameSave.put(s); }, f); await p.reload(); await p.waitForSelector('#go'); X.label = await p.getAttribute('#go', 'aria-label'); await p.click('#go'); };
    X.field = async function (f) { await X.go('delete s.live;' + (f || '')); await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; }); await p.waitForTimeout(500); await X.clear(); };
    X.ev = function (k) { return p.evaluate(function (k) { return fetch('data/field.json').then(function (r) { return r.json(); }).then(function (F) { var e = F.ev.filter(function (x) { return x.id === k || x.kind === k; })[0], q = e.after || e.at; Walk.now.go(q[0], q[1], e); Clock.boost = 6; }); }, k); };
    X.until = async function (sel, btn) { for (var i = 0; i < 120 && !await p.locator(sel).count(); i++) { await X.clear(); if (await p.locator('.ov .row button').count()) await p.locator('.ov .row button')[btn || 'first']().click({ timeout: 800 }).catch(function () {}); await p.waitForTimeout(150); } await p.waitForSelector(sel); };
    try {
      await p.goto(url); await p.waitForSelector('#go');
      await p.evaluate(async function () { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5); s.hero.name = 'アオ'; s.hero.lv = 14; s.hero.grade = 1; s.coin = 320; s.friend = 'p1'; s.friends = ['p1', 'k027']; C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); s.clear = 8; s.ended = true; s.pos = [21, 45]; s.told = s.hero.won; s.gate = s.hero.won; s.warp = { w1: 1, w2: 1 }; ['intro', 'walk', 'adv', 'craft', 'cave', 'cavein', 'def', 'fuse', 'move', 'home', 'n2', 'quiz', 'type', 'plan_same', 'plan_view', 'plan_fill'].forEach(function (k) { s.seen[k] = 1; }); await GameSave.put(s); });
      await f(X, p, H);
    } catch (e) { bad++; console.log('NG', name, (e.stack || '').split('\n').filter(function (l) { return /Error|waiting|tsuzuki/.test(l); }).join(' ')); await X.shot('_NG_' + name); }
    await cx.close();
  }
  await Promise.all([
    part('battle', async function (X, p, H) {
      await X.field('s.clear=2;s.hero.lv=4;s.hurt={};s.tire={};s.run={2:{i:0,foes:["e11","e01"]}};delete s.pos;'); await X.ev('n3b'); await X.until('.arena', 'last'); await p.waitForSelector('.cmd [data-m]');
      var turn = async function (shot) {
        for (var i = 0; i < 40 && !await p.locator('.cmd .qz').count(); i++) { if (await p.locator('.cmd [data-m]:not([disabled])').count()) await p.locator('.cmd [data-m]:not([disabled])').first().click({ timeout: 800 }).catch(function () {}); await p.waitForTimeout(120); }
        if (shot === 'half') return; await H.quiz(); await p.waitForSelector('.wr,.wnr'); if (await p.locator('.wnr').count()) return; await p.evaluate(function () { window.__g = 0; new MutationObserver(function (l, o) { var d = document.querySelectorAll('.grg'); if (!d.length) return; o.disconnect(); Clock.pause(true); d.forEach(function (x) { x.getAnimations().forEach(function (a) { a.currentTime = a.effect.getTiming().duration * 0.3; }); }); window.__g = 1; }).observe(document.querySelector('.arena'), { childList: true }); }); await H.write(); await p.waitForFunction(function () { return window.__g || document.querySelector('.wnr'); }); await X.shot(shot || 'ガード'); await p.evaluate(function () { Clock.pause(false); }); await p.waitForTimeout(1500); is('円は すぐ消える', await p.locator('.grg,.shield').count(), 0); await p.evaluate(function () { Clock.boost = 6; }); await p.waitForSelector('.cmd [data-m]:not([disabled]),.wnr');
      };
      await turn(); var hp = function () { return p.evaluate(function () { return ['#pE', '#pH', '#pF'].map(function (q) { return document.querySelector(q + ' .bar i').style.width; }); }); }, a = await hp(), nm = await p.textContent('#pE b'); await turn('half'); await X.go(); is('はじめの画面に出る言葉', /戦いの途中から/.test(X.label), true); await p.waitForSelector('.cmd [data-m]'); is('戦い：HPも相手も同じ', [await hp(), await p.textContent('#pE b')], [a, nm]); await X.shot('戦いの続き');
      // 勝つまで進める → 地図へ → 読み直しても、もう戦いには戻らない（ごほうびが二重にならない）
      await p.evaluate(function () { Clock.boost = 6; }); for (var i = 0; i < 25 && !await p.locator('.wnr').count(); i++) await turn('ガード' + (i + 2)); await p.waitForSelector('#nx'); var c = (await X.db()).coin; await p.reload(); await p.waitForSelector('#go'); is('勝ったあとは戦いに戻らない', (await X.db()).live === undefined, true); is('コインはそのまま', (await X.db()).coin, c);
      await p.click('#go'); await p.waitForFunction(function () { return document.querySelector('#fd'); });
      // 落ち着いて遊べる設定：円は うすい
      await X.field('s.opt.calm=true;s.clear=2;s.hero.lv=4;s.hurt={};s.tire={};s.run={2:{i:0,foes:["e11","e01"]}};'); await X.ev('n3b'); await X.until('.arena', 'last'); await p.waitForSelector('.cmd [data-m]'); await turn('ガード_落ち着いて');
    }),
    part('learn', async function (X, p, H) {
      await p.reload(); await p.click('#go'); await p.click('#set'); await p.waitForSelector('#sr'); if (!await p.locator('#san').count()) { bad++; console.log('NG 3問だけが出ていない'); } else {
        await p.evaluate(function () { var f = San.make; San.make = function () { var x = f.apply(this, arguments); window.__ans = x.a; return x; }; }); await p.click('#san'); await H.quiz(); await p.waitForFunction(function () { return document.querySelectorAll('.snp .y').length === 1 && document.querySelector('.cmd .qz') && document.querySelector('.cmd button:not([disabled])'); }); await p.waitForTimeout(300); await X.go(); is('3問だけの途中から', /3問だけ/.test(X.label), true); await p.waitForSelector('.snp .y'); is('2問目から', await p.locator('.snp .y').count(), 1); await p.click('#bk'); await p.waitForSelector('#go'); is('やめたら ふつうの続き', /途中/.test(await p.getAttribute('#go', 'aria-label')), false);
      }
      await X.go('s.live={v:"x",k:"train",i:2,l:[]};'); await p.waitForSelector('.dj'); is('特訓は3問目から', /^3問目/.test(await H.text('.dj')), true); await p.waitForTimeout(200); await X.go(); is('もう一度読み直しても3問目', /^3問目/.test(await H.text('.dj')), true); await p.click('#bk');
    }),
    part('make', async function (X, p, H) {
      await X.field('s.clear=1;s.pos=null;delete s.pos;'); await X.ev('n2'); await X.until('.wall'); for (var i = 0; i < 2; i++) await p.locator('.wall button').first().dispatchEvent('pointerdown'); await p.waitForTimeout(200); await X.go(); await p.waitForSelector('.wall'); is('ほりの途中から', [/ほり/.test(X.label), await p.locator('.wall .gone').count()], [true, 1]);
      await X.go('s.clear=8;s.live={v:"x",k:"build",id:null,n:null,plan:{kind:"same",n:4,fix:[],cells:[[0,0,0],[1,0,0],[1,0,1],[2,0,0]]},cells:[[0,0,0],[1,0,0]]};'); await p.waitForSelector('.plot'); await p.waitForTimeout(400); is('家作りの続き', await p.locator('.slots .blk:not(.no)').count(), 2); await X.shot('家作りの続き'); await p.click('#bk');
      await X.field('s.pos=[21,45];'); await X.ev('cave'); await X.until('.cvt'); await p.waitForTimeout(400); var a = (await X.db()).cave; await X.go(); await p.waitForSelector('.cvt'); is('ダンジョンの続き', [/ダンジョン/.test(X.label), (await X.db()).cave.f, (await X.db()).cave.at], [true, a.f, a.at]);
    }),
    part('race', async function (X, p, H) {
      await X.field(); await X.ev('race'); await X.until('.rc-pn .go'); await p.waitForTimeout(600); await p.click('.rc-pn .go'); await p.waitForSelector('.rc-no'); await p.waitForTimeout(600); var q = await p.evaluate(function () { return Race.now.snap(); }); var ok = await p.evaluate(function () { var s = Race.now.snap(), b = [].slice.call(document.querySelectorAll('.rc-ans button')).filter(function (b) { return b.textContent.replace(/《.*?》/g, '').indexOf(s.q.a) >= 0; })[0]; if (b) b.click(); return !!b; }); is('1問目に答える', ok, true); await p.waitForTimeout(2600); var b = await p.evaluate(function () { return Race.now.snap(); }); await p.waitForTimeout(2200); await X.go(); is('レースから', /レース/.test(X.label), true); await p.waitForSelector('.rc-no', { timeout: 40000 }); await p.waitForTimeout(500); var c = await p.evaluate(function () { return Race.now.snap(); }); is('同じ問題の続き', [c.at, c.q && c.q.q, c.log.length], [b.at, b.q && b.q.q, b.log.length]); await X.shot('レースの続き');
      var c0 = (await X.db()).coin; await p.click('#end'); await p.click('.endp [data-i="1"]'); await p.waitForSelector('.ttl #go'); await p.waitForTimeout(300); var d = await X.db(); is('終わると、答えた分のコイン', d.coin - c0, 6); is('続きは消える', d.live === undefined, true); await p.waitForTimeout(2500); is('二重にならない', (await X.db()).coin - c0, 6);
    }),
    part('mini', async function (X, p, H) {
      await X.field(); await X.ev('mini'); await X.until('.mi-games'); await p.waitForTimeout(600); await p.click('.mi-games button'); await p.waitForSelector('.mi-pn .go', { timeout: 40000 }); await p.waitForTimeout(500); await p.click('.mi-pn .go'); await p.waitForSelector('.mi-ps'); await p.waitForTimeout(4500); await X.go(); is('ゲームセンターから', /ゲームセンター/.test(X.label), true); await p.waitForSelector('.mi', { timeout: 40000 }); await p.waitForTimeout(3000); await X.shot('ミニゲームの続き');
    })
  ]);
  console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); process.exit(bad ? 1 : 0);
})();
