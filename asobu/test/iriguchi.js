// 小さい子の別の入口（「なにして あそぶ？」。12-27 本人の指示でやめた）が、どこからも出ないことの点検：前の記録の引っこし・今日の分が終わった後・おはなし・ゲームセンター・自動の更新。PLAYWRIGHT=… node asobu/test/iriguchi.js <qaフォルダ> <出力先> [360x640 など]
require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_iriguchi', bad = 0;
var SIZE = process.argv[4] ? [process.argv[4]] : ['360x640', '810x1010'], MT = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
fs.mkdirSync(OUT, { recursive: true });
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
var DAY = "var d=new Date(),day=d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);";
async function run(br, size) {
  var w = +size.split('x')[0], h = +size.split('x')[1], cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await cx.newPage(), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/'; p.setDefaultTimeout(12000); p.on('pageerror', function (e) { is(size + ' ' + e.message, 1, 0); });
  // 前の入口が一度でも出たら、おぼえておく
  await p.addInitScript(function () { new MutationObserver(function () { if (/なにして\s*あそぶ/.test(document.body && document.body.textContent || '') || document.querySelector('.chm')) sessionStorage.old = 1; }).observe(document, { childList: true, subtree: true }); });
  await require('./play.js')(p); var load = function () { return p.evaluate(function () { return GameSave.load(); }); }, shot = function (k) { return p.screenshot({ path: OUT + '/' + size + '_' + k + '.jpg', type: 'jpeg', quality: 80 }); };
  var set = function (f) { return p.evaluate(async function (f) { var s = await GameSave.load(); new Function('s', f)(s); await GameSave.put(s); }, DAY + f); }, old = function () { return p.evaluate(function () { return sessionStorage.old || 0; }); };
  var talk = async function () { await p.waitForTimeout(400); while (await p.locator('.talk').count()) { await p.waitForTimeout(270); await p.locator('.talk').click({ timeout: 1500 }).catch(function () {}); } }, map = async function () { await p.waitForSelector('#fd'); await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; }); await talk(); };
  var go = function (id) { return p.evaluate(function (id) { return fetch('data/tochi_kusa.json').then(function (r) { return r.json(); }).then(function (F) { var e = F.ev.filter(function (x) { return x.id === id; })[0], q = e.after || e.at; Clock.boost = 12; Walk.now.go(q[0], q[1], e); }); }, id); };
  await p.goto(url); await p.waitForSelector('#go');
  for (var age of [3, 5]) {
    var N = size + ' ' + age + 'さい ', KEEP = 's.hero.lv=5;s.hero.exp=3;s.clear=2;s.coin=88;s.hero.w="w13";s.friend="p1";s.friends=["p1","e02","p3"];s.seen=Object.assign(s.seen,{intro:1,craft:1,walk:1,adv:1,n2:1,type:1,fuse:1});s.pos=[13,37];delete s.ow;delete s.live;delete s.kaiwa;';
    // 前の入口の記録（しるし adv が無い）。はじめの画面から、そのまま冒険へ。大人の入口も残っている
    await p.evaluate(async function (age) { var J = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await J('rules.json'), GameRules, await J('town.json'), QuizKyouka), s = C.newSave(5); s.friend = 'p1'; s.friends = ['p1']; C.osusume(s, age < 5 ? 'y3' : 'y5', false, Chiisai); await GameSave.put(s); }, age);
    await set(KEEP + 's.small={age:' + age + ',lv:{kazu:4,onaji:2,kotoba:3,ten:2},n:7};'); await p.reload(); await p.waitForSelector('#go'); await p.waitForTimeout(300); await shot(age + 'a題名'); is(N + '大人の入口がある', await p.locator('#ot').count(), 1); await p.click('#go'); await map(); await shot(age + 'b冒険');
    var s = await load(); is(N + '記録が残る', [s.hero.lv, s.clear, s.coin, s.hero.w, s.friends, s.small.age, s.small.n, s.small.lv, s.small.mv || 0], [5, 2, 88, 'w13', ['p1', 'e02', 'p3'], age, 7, { kazu: 2, onaji: 2, kotoba: age < 5 ? 1 : 2, ten: 2 }, 0]);
    // 町の人の「おはなし」。終わったら、地図へもどる
    await go('h_kodomo'); for (var i = 0, t = Date.now(), kv = 0; Date.now() - t < 60000; i++) { if (await p.locator('.kvw').count()) { if (!kv) { kv = 1; await p.evaluate(function () { Clock.boost = 1; }); await p.waitForTimeout(500); await shot(age + 'cおはなし'); } var b = p.locator('.kvq button'); if (await b.count()) await b.nth(await p.locator('.kvq.two,.kvq.list').count() ? 0 : await b.count() - 1).click({ timeout: 800 }).catch(function () {}); } else if (kv) break; else if (await p.locator('.talk').count()) await p.locator('.talk').click({ timeout: 800 }).catch(function () {}); await p.waitForTimeout(300); }
    is(N + 'おはなしができる', kv, 1); await map(); is(N + 'おはなしの後は地図', await p.locator('#fd').count(), 1);
    // 世界の とびら：「ゆびで なぞる」（てんつなぎ・かずつなぎ・めいろ）は出ない（本人 2026-12-30）。前に その とびらを開けていた子も、ほかの とびらが開く
    await go('mini'); await p.waitForSelector('.mi-hub'); await p.evaluate(function () { Clock.boost = 1; }); await p.waitForTimeout(700); await shot(age + 'c2一枚目'); await p.evaluate(function () { Mini.now.tobira('race'); }); await p.waitForTimeout(500); await shot(age + 'd一覧');
    is(N + 'とびらは5つ・指の遊びは無い', await p.evaluate(function () { return [[].map.call(document.querySelectorAll('[data-to]'), function (b) { return b.dataset.to; }).join(), /てんつなぎ|かずつなぎ|めいろ|なぞる/.test(document.querySelector('.mi-hub').textContent), document.querySelectorAll('[data-w]:not([hidden])').length]; }), ['minna,sekai,shima,waza,machi', false, 1]);
    await p.evaluate(function () { Mini.now.close(); }); await map();
    // 今日の分が終わった後：はじめの画面へもどる。「まだやる」は冒険へ
    for (var btn of ['#fin', '#mo']) { await set("s.ow={d:day,k:'free',p:'',N:6,ok:6,dr:0,ms:{},rt:[],n:6,x:0,c:0,rd:0};delete s.live;s.pos=[13,37];"); await p.reload(); await p.click('#go'); await p.waitForSelector(btn); await p.waitForTimeout(200); if (btn === '#fin') await shot(age + 'f終わり'); await p.click(btn); await p.waitForSelector(btn === '#fin' ? '#go' : '#fd'); await p.waitForTimeout(500); is(N + '終わりの ' + btn, await p.locator(btn === '#fin' ? '.ttl #go' : '#fd').count(), 1); if (btn === '#fin') { await shot(age + 'g終わった後の題名'); await p.click('#go'); await map(); } }
    is(N + '前の入口は一度も出ない', await old(), 0);
  }
  await cx.close();
}
srv.listen(0, async function () { var br = await pw.chromium.launch(); try { for (var z of SIZE) await run(br, z); } catch (e) { bad++; console.log('NG', e.message.slice(0, 500)); var pg = br.contexts()[0] && br.contexts()[0].pages()[0]; if (pg) await pg.screenshot({ path: OUT + '/_NG.png' }); } await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK ' + SIZE.join(' ')); process.exit(bad ? 1 : 0); });
