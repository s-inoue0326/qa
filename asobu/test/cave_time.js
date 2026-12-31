// PLAYWRIGHT=… node asobu/test/cave_time.js <qaフォルダ> <写真の出力先> … 洞窟で、問題の無い時間が続いた時（rules.json の meet.hw.sec 秒）に、敵が来て1問出るか（2026-12-28「撮影した問題に対してゲーム時間が長い」）。
// 時計（Clock.active）を進めて、手が止まっている時・歩いている時・大きい地図を開いている時・宿題が終わった後・1問の後にすぐは来ないこと、を試す
require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_time', bad = 0; fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.css': 'text/css' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', br = await pw.chromium.launch();
  await Promise.all([['5歳', 'y5', 768, 954], ['2年', 'g2', 1024, 700]].map(async function (K) {
    var cx = await br.newContext({ viewport: { width: K[2], height: K[3] }, hasTouch: true }), p = await cx.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', function (e) { bad++; console.log('ERR', K[0], e.message); }); await require('./play.js')(p);
    var is = function (n, ok) { if (!ok) bad++; console.log(ok ? 'ok' : 'NG', K[0], n); };
    await p.goto(url); await p.waitForSelector('#go');
    await p.evaluate(async function (k) {
      var j = function (f) { return fetch('data/' + f).then(function (r) { return r.json(); }); }, R = await j('rules.json'), A = await j('town.json'), C = GameCore.make(R, GameRules, A, QuizKyouka), s = C.newSave(5), D = GameDungeon.make(R, GameRules, C.mon);
      s.hero.name = 'アオ'; s.friend = 'p4'; s.friends = ['p4']; s.clear = 2; s.hero.lv = 5; s.sk = 0, s.pos = [27, 46]; C.osusume(s, k, false, Chiisai); s.den = 1; Object.keys(A.story).forEach(function (k) { s.seen[k] = 1; }); s.seen.n1 = s.seen.intro = 1;
      s.cave = D.start({ seed: 11, foes: ['k001', 'k011', 'e01'], friend: 'tu', hp: 1, mode: 'easy', few: k[0] === 'y' }); s.cave.foes = []; s.cave.next = 9999; s.cave.lv0 = 5; s.cave.at = 'cave'; await GameSave.put(s);
    }, K[1]);
    await p.reload(); await p.waitForSelector('#go'); await p.click('#go'); await p.waitForFunction(function () { return window.Cave && Cave.now && document.querySelector('.cvt'); }); await p.waitForTimeout(900);
    var q = function () { return p.evaluate(function () { return !!document.querySelector('.qd'); }); }, go = function (n) { return p.evaluate(function (n) { Clock.active += n; }, n); }, close = async function () { await p.evaluate(function () { document.querySelector('.qd [data-z]').click(); }); await p.waitForFunction(function () { return !document.querySelector('.qd'); }); await p.waitForTimeout(500); }, calm = function () { return p.evaluate(function () { var s = Cave.now.state(); s.calm = s.tome = s.came = 0; }); };
    await go(30); await p.waitForTimeout(1200); is('30秒では来ない', !await q());
    await go(31); await p.waitForTimeout(1800); is('60秒で、手が止まっていれば来る', await q()); await p.screenshot({ path: OUT + '/' + K[0] + '.jpg', type: 'jpeg', quality: 80 });
    var n = await p.evaluate(function () { var s = Cave.now.state(); return s.foes.filter(function (f) { return Math.abs(f.x - s.x) + Math.abs(f.y - s.y) === 1; }).length; }); is('となりに1体だけ', n === 1);
    await close(); await p.waitForTimeout(1500); is('閉じた後、すぐには来ない', !await q()); is('「あとで」で敵がいなくなる', await p.evaluate(function () { return Cave.now.state().foes.length; }) === 0); await go(61); await p.waitForTimeout(1500); is('「あとで」の後、少し歩くまでは来ない', !await q()); await calm();
    await go(61); await p.waitForTimeout(1500); is('歩いた後は、また来る（1体だけ）', await q() && await p.evaluate(function () { return Cave.now.state().foes.length; }) === 1); await close();
    await p.evaluate(function () { Cave.now.state().foes = []; Cave.now.state().calm = Cave.now.state().tome = Cave.now.state().came = 0; Cave.now.floor(); Cave.now.map(true); }); await go(61); await p.waitForTimeout(1500); is('大きい地図の間は待つ', !await q()); await p.evaluate(function () { Cave.now.map(false); }); await p.waitForTimeout(1500); is('地図を閉じたら来る', await q()); await close();
    await p.evaluate(function () { Cave.now.state().foes = []; Cave.now.state().calm = Cave.now.state().tome = Cave.now.state().came = 0; Cave.now.floor(); }); await go(56); await p.evaluate(function () { var s = Cave.now.state(), D = GameDungeon, r = s.rooms.filter(function (r) { return s.x >= r.x && s.x < r.x + r.w && s.y >= r.y && s.y < r.y + r.h; })[0], i = 0; window.__w = setInterval(function () { Cave.now.press(['left', 'right'][(i++ >> 1) % 2]); }, 200); }); await p.waitForTimeout(6500); is('歩いている途中でも来る', await q()); await p.evaluate(function () { clearInterval(window.__w); Cave.now.release(); }); await close();
    await p.evaluate(async function () { Cave.now.state().foes = []; Cave.now.state().calm = Cave.now.state().tome = Cave.now.state().came = 0; Cave.now.floor(); Clock.paused = true; }); await go(61); await p.waitForTimeout(900); is('ポーズ中は来ない', !await q());
    await cx.close();
  })); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log('とまった', String(e.stack).slice(0, 600)); process.exit(1); });
