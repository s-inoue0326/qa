// 開いたままの画面が、新しい版に自動で替わるか（js/koushin.js）。サーバーの版の番号を途中で上げて、画面ごとに見る
// PLAYWRIGHT=… node asobu/test/koushin.js <qaフォルダ> <出力先>
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_koushin', bad = 0, F = require('../js/koushin.js');
fs.mkdirSync(OUT, { recursive: true }); var MT = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg' }, NOW = F.num(fs.readFileSync(ROOT + '/asobu/index.html', 'utf8'));
var ver = {}, down = {}, stale = {};               // 画面ごとに、番地の頭（/A/ など）を分ける
var srv = http.createServer(function (q, r) {
  var u = decodeURIComponent(q.url.split('?')[0]), z = u.split('/')[1], f = path.join(ROOT, u.replace(/^\/[^/]+/, '')), v = ver[z] || NOW; if (f.endsWith('/')) f += 'index.html'; if (down[z]) return q.socket.destroy();
  fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } if (/asobu\/(index\.html|js\/ui\.js)$/.test(f)) b = String(b).split('?v=' + NOW).join('?v=' + (stale[z] && !/\?t=/.test(q.url) && !stale[z]-- ? NOW : stale[z] === 'all' && !/\?[tu]=/.test(q.url) ? NOW : v)); r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); });
});
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
is('番号を読む', [F.num('<script src="js/ui.js?v=63">'), F.num(''), F.num('<html>404')], [63, 0, 0]);
is('古い・同じ・読めない番号では替えない', [F.may(62, 61, {}), F.may(62, 62, {}), F.may(62, 0, {}), F.may(62, 63, {})], [false, false, false, true]);
is('同じ番号は2回まで', [F.may(62, 63, { u: '63', n: '1' }), F.may(62, 63, { u: '63', n: '2' }), F.may(62, 64, { u: '63', n: '2' })], [true, false, true]);
is('番地', [F.next(63, {}, { c: 'f', k: 'p2' }), F.next(63, { u: '63', n: '1' }, null)], ['?u=63&n=1&c=f&k=p2', '?u=63&n=2']);
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var br = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), host = 'http://127.0.0.1:' + srv.address().port;
  async function part(z, set, f) {
    var cx = await br.newContext({ viewport: { width: 1080, height: 810 }, hasTouch: true }), p = await cx.newPage(), n = 0; p.setDefaultTimeout(20000); p.on('pageerror', function (e) { bad++; console.log('ERR', z, e.message); }); p.on('framenavigated', function (r) { if (r === p.mainFrame() && /\?u=\d+&n=\d+&c=/.test(r.url())) n++; });
    var X = { p: p, moved: function () { return n; }, look: function () { return p.evaluate(function () { Fresh.look(); }); }, up: function (d) { ver[z] = (ver[z] || NOW) + (d || 1); }, v: function () { return p.evaluate(function () { return Fresh.num(document.documentElement.innerHTML); }); }, db: function () { return p.evaluate(function () { return GameSave.load(); }); }, clear: async function () { for (var i = 0; i < 14 && await p.locator('.talk').count(); i++) { await p.locator('.talk').click({ timeout: 900 }).catch(function () {}); await p.waitForTimeout(280); } } };
    try {
      await p.goto(host + '/' + z + '/asobu/'); await p.waitForSelector('#go');
      await p.evaluate(async function (set) {
        var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka);
        for (var id of ['main', 'p2']) { var s = C.newSave(5); s.hero.name = id === 'main' ? 'アオ' : 'ミドリ'; s.hero.lv = 14; s.hero.grade = 1; s.coin = 320; s.friend = 'p1'; s.friends = ['p1']; C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); s.clear = 8; s.ended = true; s.pos = [21, 45]; s.told = s.hero.won; s.gate = s.hero.won; s.warp = { w1: 1, w2: 1 }; s.seen = { intro: 1, walk: 1, adv: 1, craft: 1 }; new Function('s', set)(s); GameSave.use(id); await GameSave.put(s); await new Promise(function (ok) { setTimeout(ok, 20); }); } await Namae.setOwn('p2'); GameSave.use('main');
      }, set || ''); await p.reload(); await p.waitForSelector(z === 'chiisai' ? '.chm' : '#go'); await f(X, p);
    } catch (e) { bad++; console.log('NG', z, (e.stack || '').split('\n').slice(0, 4).join(' ')); await p.screenshot({ path: OUT + '/_NG_' + z + '.png' }); }
    await cx.close();
  }
  var fld = async function (X, p) { await p.click('#go'); await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; }); await p.waitForTimeout(600); await X.clear(); };
  var got = function (p, v) { return p.waitForFunction(function (v) { return window.Fresh && Fresh.num(document.documentElement.innerHTML) === v; }, v); };
  await Promise.all([
    part('chizu', '', async function (X, p) {     // 地図：替わって、同じ子の同じ場所から
      await fld(X, p); var at0 = (await X.db()).pos; is('地図：いる子', (await X.db()).hero.name, 'ミドリ'); await X.look(); await p.waitForTimeout(3500); is('地図：同じ版では替わらない', X.moved(), 0);
      await p.click('#set'); X.up(); await X.look(); await p.waitForTimeout(4000); is('設定の画面では待つ', X.moved(), 0); await p.click('#bk');
      await p.waitForSelector('.nwv'); await p.screenshot({ path: OUT + '/替わる所.png' }); await got(p, NOW + 1); await p.waitForSelector('#fd'); await p.waitForTimeout(700); await p.screenshot({ path: OUT + '/替わった後.png' });
      var d = await X.db(); is('地図：同じ子・同じ場所・コイン', [d.hero.name, d.pos, d.coin, await p.locator('.ttl').count()], ['ミドリ', at0, 320, 0]); is('番地に残るのは番号だけ', p.url().split('?')[1], 'u=' + (NOW + 1) + '&n=1'); await X.look(); await p.waitForTimeout(4000); is('替わった後は くり返さない', X.moved() , 1);
      X.up(); await X.look(); await got(p, NOW + 2); is('その次の版にも替わる', await X.v(), NOW + 2);
    }),
    part('title', '', async function (X, p) { X.up(); await X.look(); await got(p, NOW + 1); await p.waitForSelector('.ttl .kid'); is('はじめの画面：替わった後も、同じ子', /ミドリ/.test(await p.textContent('.ttl .kid')), true); }),
    part('tatakai', 's.clear=2;s.hero.lv=4;s.run={2:{i:0,foes:["e11","e01"]}};delete s.pos;', async function (X, p) {   // 問題の途中では替えない
      await p.evaluate(async function () { var s = await GameSave.load(); s.san = null; await GameSave.put(s); }); await p.click('#go'); await p.click('#set'); await p.click('#san'); await p.waitForSelector('.cmd .qz'); X.up(); await X.look(); await p.waitForTimeout(5000); is('問題の途中では替えない', [X.moved(), await p.locator('.cmd .qz').count()], [0, 1]); await p.click('#bk'); await got(p, NOW + 1); is('やめたら替わる', await X.v(), NOW + 1);
    }),
    part('denpa', '', async function (X, p) {      // 電波が切れた・新しいページがまだ届かない
      await fld(X, p); down.denpa = 1; X.up(); await X.look(); await p.waitForTimeout(3000); is('電波が無い時は何もしない', [X.moved(), await p.locator('#fd').count()], [0, 1]); down.denpa = 0;
      await p.route('**/asobu/?u=*', function (r) { return r.abort(); }); await X.look(); await p.waitForTimeout(5000); is('途中で電波が切れても、画面は消えない', [X.moved(), await p.locator('#fd').count()], [0, 1]); await p.unroute('**/asobu/?u=*'); await X.look(); await got(p, NOW + 1); is('電波が戻ると替わる', await X.v(), NOW + 1);
    }),
    part('chiisai', 's.small={lv:{kazu:1,onaji:1,kotoba:1},n:0};', async function (X, p) { await p.waitForSelector('.chm'); X.up(); await X.look(); await got(p, NOW + 1); await p.waitForSelector('.chm'); is('小さい子の入口に戻る', await p.locator('.ttl').count(), 0); }),
    part('auto', '', async function (X, p) { await fld(X, p); X.up(); await X.look(); await p.click('#au'); await p.click('.ov [data-i="1"]'); var ok = await p.waitForFunction(function (v) { return window.Fresh && Fresh.num(document.documentElement.innerHTML) === v; }, NOW + 1, { timeout: 9000 }).then(function () { return true; }, function () { return false; }); is('オート中も替わる', ok, true); await p.waitForSelector('.fld.aut'); is('オートのまま続く', 1, 1); }),
    part('tsuzuki', 's.pack={g:2,st:{}};s.pos=[14,57];', async function (X, p) {   // 宿題のバトル：答えている途中では替えず、1体たおした所で替わって、続きから
      await p.evaluate(async function () { var d = new Date(), y = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); await Pack.add({ id: 't' + y.slice(2).replace(/-/g, '') + 'abcdef', d: y, g: 2, t: 'たし算', q: Array.from({ length: 8 }, function (_, i) { return [(i + 11) + ' ＋ 4 は？', String(i + 15), String(i + 14), String(i + 25), 'たす。']; }) }); }); await p.reload();
      var aruku = async function () { await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd'); }); await p.waitForTimeout(300); for (var i = 0; i < 60 && !await p.locator('.owb').count(); i++) { var k = i % 2 ? 'ArrowLeft' : 'ArrowRight'; await p.keyboard.down(k); await p.waitForTimeout(700); await p.keyboard.up(k); } await p.waitForSelector('.cmd .qz'); };
      await p.waitForSelector('#go.hw'); await p.click('#go'); await p.click('#ag'); await aruku(); X.up(); await X.look(); await p.waitForTimeout(3500); is('宿題：問題の途中では替えない', X.moved(), 0);
      var ans = async function () { await p.waitForFunction(function () { return document.querySelector('.cmd .qz') && document.querySelector('.cmd [data-q]:not([disabled]),.cmd .kyp button'); }); await p.evaluate(function () { var n = String(+/(\d+)\s*＋/.exec(document.querySelector('.cmd .qz').textContent)[1] + 4), b = [].filter.call(document.querySelectorAll('.cmd [data-q]'), function (x) { return x.textContent.trim() === n; })[0]; if (b) return b.click(); n.split('').forEach(function (c) { [].filter.call(document.querySelectorAll('.cmd .kyp button'), function (x) { return x.textContent.trim() === c; })[0].click(); }); document.querySelector('.cmd .kyp .go').click(); }); await p.waitForFunction(function () { return !document.querySelector('.cmd .qz'); }).catch(function () {}); };
      for (var i = 0; i < 3 && !X.moved(); i++) await ans(); await got(p, NOW + 1); await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd'); }); is('宿題：1体たおすと替わって、地図にもどる（紙をあげる は、もう出ない）', await p.locator('#ag').count(), 0); var d = await X.db(); is('宿題：同じ子・答えた数・たおした数', [d.hero.name, d.ow.n, d.ow.w], ['ミドリ', 3, 1]); is('宿題：残り', await p.evaluate(function () { return document.querySelector('.todo').textContent; }).then(function (x) { return /宿題|しゅくだい/.test(x); }), true);
      await p.screenshot({ path: OUT + '/宿題の続き.png' }); await p.touchscreen.tap(540, 300); await p.waitForFunction(function () { return Sound.ctx() && Sound.ctx().state === 'running' && Bgm.now(); }); is('宿題：さわると音がもどる', !!await p.evaluate(function () { return Bgm.now(); }), true); await aruku(); await ans(); await p.waitForFunction(function () { return document.querySelector('.cmd .qz'); }); is('宿題：続きを解ける', (await X.db()).ow.n, 4); is('宿題：替わるのは1回', X.moved(), 1);
    }),
    part('sentaa', 's.live={k:"mini",got:0};', async function (X, p) {   // ゲームセンター：一覧にいる時に替わる。遊んでいる間は替えない
      await p.click('#go'); await p.waitForSelector('.mi-games'); await p.waitForTimeout(400); var id = await p.evaluate(function () { return Mini.list[0].id; }); await p.click('.mi-games [data-g=' + id + ']'); await p.waitForSelector('.mi-pn .go'); X.up(); await X.look(); await p.waitForTimeout(4000); is('ミニゲームの中では替えない', X.moved(), 0);
      await p.waitForTimeout(400); await p.click('.mi-bk'); await p.waitForSelector('.mi-games'); await got(p, NOW + 1); await p.waitForSelector('.mi-games'); is('ゲームセンターの一覧にもどる', X.moved(), 1);
    }),
    part('erabu', 's.live={k:"race",got:0};', async function (X, p) {   // レース：選ぶ画面にいる時は替わる
      await p.click('#go'); await p.waitForSelector('.rc-pn [data-help]'); X.up(); await X.look(); await got(p, NOW + 1); await p.waitForSelector('.rc-pn [data-help]'); is('レースを選ぶ画面にもどる', X.moved(), 1);
    }),
    part('tomeru', 's.live={k:"race",got:0};', async function (X, p) {   // レース：一時停止の間は替えない
      await p.click('#go'); await p.waitForSelector('.rc-pn [data-help]'); await p.click('.rc-pn .go'); for (var i = 0; i < 80 && !await p.evaluate(function () { var o = document.querySelector('.rc .rc-ov'), b = document.querySelector('.rc-ps'); if (!o && b && b.getClientRects().length) return true; b = o && o.querySelector('.rc-pn button:not([disabled]):not(.rc-bk)'); if (b) b.click(); return false; }); i++) await p.waitForTimeout(400); await p.waitForTimeout(1000); await p.click('.rc-ps'); await p.waitForSelector('.rc [data-re]'); X.up(); await X.look(); await p.waitForTimeout(6000); is('レース：一時停止の間は替えない', X.moved(), 0);
    }),
    part('shukudai', 's.pack={g:2,st:{}};', async function (X, p) {   // 新しい宿題が、開き直さずに届く
      await fld(X, p); await p.evaluate(function () { var d = new Date(), y = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); return Pack.add({ id: 't' + y.slice(2).replace(/-/g, '') + 'abcdef', d: y, g: 2, t: 'たし算', q: [['3 ＋ 4 は？', '7', '6', '8', '3と4で7。']] }); }); await p.waitForSelector('.nwp', { timeout: 45000 }); await p.screenshot({ path: OUT + '/宿題.png' }); await p.click('.nwp [data-i="1"]'); await p.waitForTimeout(24000); is('宿題は1回だけ聞く', await p.locator('.ov').count(), 0);
    })
  ]);
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})();
