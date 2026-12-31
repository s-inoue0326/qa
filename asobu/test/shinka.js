// はじめの仲間（フェニ・ユニコ・ミナモ・シササ）の2回の進化。 node asobu/test/shinka.js ルート [絵の出力先]
// 2026-12-28 本人「ゲッコーガとシーサーは第一、第二、第三形態のルールが当てはまっていますか？」
var fs = require('fs'), path = require('path'), http = require('http'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0;
function J(f) { return JSON.parse(fs.readFileSync(ROOT + '/asobu/data/' + f)); }
function is(n, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('NG', n, JSON.stringify(a), '≠', JSON.stringify(b)); } else console.log('ok', n); }
var R = J('rules.json'), A = J('town.json'), C = require(ROOT + '/asobu/js/core.js').make(R, require(ROOT + '/asobu/js/engine.js'), A, require(ROOT + '/asobu/js/kyouka.js')), IDS = A.starters.map(function (x) { return x.id; });
is('はじめの仲間は4体', IDS, ['p1', 'p2', 'p3', 'p4']);
IDS.forEach(function (id) {
  var s = C.newSave(1), T = C.T, day = function (i) { return '2027-01-0' + i; }, i, up = [], st = [], own = []; s.friend = id; s.friends = [id]; s.hero.lv = 20;
  var look = function () { st.push(C.stage(s, id)); own.push((C.ownMove(s, id) || {}).pow || 0); var u = C.friendStats(s, id); up.push(u.hp); }; look();
  for (i = 0; i < 100; i++) if (T.palStep(s.hero, id, { day: day(1 + Math.floor(i / 20)) })) look();
  is(id + ' 姿は1→2→3', st, [1, 2, 3]); is(id + ' 進化すると強くなる', up[0] < up[1] && up[1] < up[2], true); is(id + ' 必殺技を覚えて、強くなる', !own[0] && own[1] > 0 && own[2] > own[1], true); is(id + ' 3の姿から先は進化しない', C.toEvolve(s, id), null);
  [2, 3].forEach(function (n) { ['idle', 'joy', 'attack', 'hit', 'ko'].forEach(function (p) { if (!fs.existsSync(ROOT + '/asobu/img/kid/' + id + '_' + n + '_' + p + '.webp')) is(id + ' 絵 ' + n + p, 0, 1); }); });
});
// 進化しなかった版の記録。レベル・仲間・名前・技は、そのまま。あと1問で1回目の進化
var o = C.newSave(1); delete o.hero.ps; o.friend = 'p4'; o.friends = ['p4', 'p1', 'k001']; o.hero.lv = 18; o.hero.exp = 7; o.hero.pal = { k001: { n: 30, d: 3, last: 'x', st: 2 } }; o.set.p4 = ['tu1']; var b4 = JSON.parse(JSON.stringify(o)); C.upgrade(o);
is('前の記録：あと1問', [C.toEvolve(o, 'p4'), C.toEvolve(o, 'p1'), C.stage(o, 'p4')], [1, 1, 1]); is('レベル・仲間・たまごの子は同じ', [o.hero.lv, o.hero.exp, o.friends, o.friend, o.hero.pal.k001, o.set.p4], [18, 7, b4.friends, 'p4', b4.hero.pal.k001, ['tu1']]);
is('1問で進化', [C.T.palStep(o.hero, 'p4', { day: '2027-01-01' }), C.stage(o, 'p4')], [true, 2]); var c1 = JSON.stringify(o.hero.pal); C.upgrade(o); is('2回目は直さない', JSON.stringify(o.hero.pal), c1);
var n = C.newSave(1); n.friend = 'p3'; n.friends = ['p3']; n.hero.lv = 6; C.upgrade(n); is('新しく始めた子は、はじめから数える', C.toEvolve(n, 'p3'), 25);
var l = C.newSave(1); delete l.hero.ps; l.friend = 'p3'; l.friends = ['p3']; l.hero.lv = 2; C.upgrade(l); is('始めたばかりの子も、はじめから', C.toEvolve(l, 'p3'), 25);
if (!OUT) { console.log(bad ? 'NG ' + bad : 'OK 進化'); process.exit(bad ? 1 : 0); }
var pw = require(process.env.PLAYWRIGHT || 'playwright'), MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { if (!/\.mp3|favicon/.test(f)) { bad++; console.log('NG 無い', f); } r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
srv.listen(0, async function () {
  var br = await pw.chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (var z of (process.env.SIZES || '810x1010,390x844,667x375').split(',').map(function (x) { return x.split('x').map(Number); })) for (var id of z[0] !== 667 ? IDS : ['p3', 'p4']) for (var st of [2, 3]) try {
    var cx = await br.newContext({ viewport: { width: z[0], height: z[1] }, hasTouch: true }), p = await require('./chizu.js')(await cx.newPage()), nm = z.join('x') + '_' + id + '_' + st + '_', shot = function (n) { return p.screenshot({ path: OUT + '/' + nm + n + '.png' }); }; p.on('pageerror', function (e) { bad++; console.log('NG', nm, e.message); });
    await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/'); await p.waitForSelector('#go');
    await p.evaluate(async function (a) { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5); s.hero.name = 'アオ'; s.hero.lv = 9; s.hero.grade = 3; s.friend = a[0]; s.friends = [a[0], 'p1', 'p2'].filter(function (x, i, l) { return l.indexOf(x) === i; }); s.hero.pal = {}; s.hero.pal[a[0]] = { n: a[1] > 2 ? 80 : 25, d: 3, last: '', st: a[1] }; s.news = [{ k: 'grow', id: a[0] }]; C.setMath(s, 2, 1); C.setKanji(s, 2, 0); s.clear = 2; s.sk = 0, s.pos = [9, 38]; s.warp = { w1: 1 }; s.told = s.hero.won; ['intro', 'walk', 'adv', 'craft', 'quiz', 'type', 'home', 'n0', 'n1', 'n2'].forEach(function (k) { s.seen[k] = 1; }); await GameSave.put(s); }, [id, st]);
    await p.reload(); await p.waitForSelector('#go'); await p.waitForTimeout(400); await p.click('#go'); await p.waitForSelector('#ov');
    var up = await p.waitForSelector('.stg2.op', { timeout: 15000 }).then(function () { return true; }, function () { return false; }); is(nm + '進化の場面', up, true); await p.waitForTimeout(1200); await shot('1進化');
    for (var i = 0; i < 25 && await p.locator('.ov button[data-i],.talk').count(); i++) { await p.locator('.ov button[data-i],.talk').first().click({ timeout: 900 }).catch(function () {}); await p.waitForTimeout(200); }
    await p.waitForTimeout(500); await shot('2地図'); await p.click('#isl'); await p.waitForSelector('.pal'); is(nm + '仲間の画面に今の姿', await p.locator('.plp img').getAttribute('src'), 'img/kid/' + id + '_' + st + '_idle.webp'); await shot('3仲間');
    await p.click('#bk'); await p.waitForSelector('#dic'); await p.click('#dic'); await p.locator('[data-n="' + id + '"]').click(); await p.waitForSelector('.dxp'); await shot('4図鑑'); await cx.close();
  } catch (e) { bad++; console.log('NG', nm, e.message.slice(0, 300)); await shot('NG').catch(function () {}); await cx.close(); }
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK 進化'); process.exit(bad ? 1 : 0);
});
