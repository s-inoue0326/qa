// 一つながりの世界（見本 ?sekai=1）の点検：国ざかいを歩いて行き来する・閉じた門・前の記録・町へ帰る。 node asobu/test/sekai.js <qaフォルダ> <出力先>　PART=a|b|c で分けて、PART=v VIDEO=1 で動画
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/sekai', PART = process.env.PART || 'abc'; fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.css': 'text/css' }, ng = 0;
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function ok(n, v, x) { if (!v) ng++; console.log((v ? 'OK  ' : 'NG  ') + n + (v ? '' : ' ' + JSON.stringify(x))); }
var p, err = [];
(async function () {
  await new Promise(function (o) { srv.listen(0, o); }); var W = +process.env.VW || 1080, H = +process.env.VH || 810, br = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' }), opt = Object.assign({ viewport: { width: W, height: H }, hasTouch: true }, process.env.VIDEO ? { recordVideo: { dir: OUT, size: { width: W, height: H } } } : {}), cx, url = 'http://127.0.0.1:' + srv.address().port + '/asobu/';
  async function open() {   // 1つの場面ごとに、まっさらな端末から
    if (cx) await cx.close(); cx = await br.newContext(opt); p = await cx.newPage(); p.setDefaultTimeout(20000);
  p.on('pageerror', function (e) { err.push(e.message); }); p.on('response', function (r) { if (r.status() >= 400) err.push(r.url()); }); await require('./play.js')(p);
    // 急な戦いで止まらないように、点検の間は出会わない
    await p.addInitScript(function () { document.addEventListener('DOMContentLoaded', function () { if (!window.GameCore) return; var m = GameCore.make; GameCore.make = function () { var C = m.apply(this, arguments); C.meet = function () { return null; }; return C; }; }); });
  }
  var R = JSON.parse(fs.readFileSync(ROOT + '/asobu/data/rules.json')), A = JSON.parse(fs.readFileSync(ROOT + '/asobu/data/town.json')), C = require(ROOT + '/asobu/js/core.js').make(R, require(ROOT + '/asobu/js/engine.js'), A, require(ROOT + '/asobu/js/kyouka.js'));
  var HM = R.monsters.filter(function (m) { return !C.isKid(m.id) && !C.isBoss(m.id); })[0].id;
  function save(o) { var s = C.newSave(77), i; s.hero.name = 'アオ'; s.friend = 'p1'; s.friends = ['p1']; s.clear = 8; s.hero.lv = 12; s.hero.won = 1; C.setMath(s, 3, 1); C.setKanji(s, 3, 0); C.initSub(s, 3); Object.keys(A.story).forEach(function (k) { s.seen[k] = 1; }); for (i = 0; i < 9; i++) s.seen['n' + i] = 1; s.seen.intro = 1; Object.assign(s, o); s.hero = Object.assign(s.hero, o.hero || {}); if (o.won != null) s.hero.won = o.won; s.told = s.gate = s.hero.won; return s; }
  async function start(s, q) { await open(); await p.goto(url + (q == null ? '?sekai=1' : q)); await p.waitForSelector('#go'); await p.evaluate(function (s) { return GameSave.put(s); }, s); await p.reload(); await p.click('#go'); await ready(); }
  function ready() { return p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; }); }
  async function st() { return p.evaluate(async function () { var a = await GameSave.all(), v = a.filter(function (x) { return x.id === GameSave.id(); })[0].v; return { land: v.land || '', pos: v.pos, w: Walk.now && Walk.now.pos(), rest: v.rest, warp: v.warp, sk: v.sk, open: v.open, homes: v.homes }; }); }
  async function hold(k, f, ms) { await p.keyboard.down(k); try { await p.waitForFunction(f, null, { timeout: ms || 9000, polling: 30 }); } catch (e) {} await p.keyboard.up(k); }
  var OLD = { open: { box1: 1 }, homes: Object.fromEntries([[HM, Array(36).fill('fi')]]), warp: { w1: 1, w2: 1, w4: 1 }, rest: 'w2' }, a;
  function at(x, y) { return new Function('return Walk.now && Walk.now.pos()[0] === ' + x + (y == null ? '' : ' && Walk.now.pos()[1] === ' + y)); }
  async function go(x, y) { await p.evaluate(function (q) { Walk.now.run(true); Walk.now.go(q[0], q[1]); }, [x, y]); await p.waitForFunction(function (q) { var w = Walk.now.pos(); return Walk.now.idle() && Math.abs(w[0] - q[0]) + Math.abs(w[1] - q[1]) < 2; }, [x, y], { timeout: 25000 }); await p.waitForTimeout(500); }
  if (PART.indexOf('a') >= 0) {
    await start(save(Object.assign({ pos: [28, 7] }, OLD))); await p.waitForTimeout(700); a = await st(); ok('前の地図の城の前にいた記録は 新しい城の前で始まる', a.land === '' && a.w[0] === 35 && a.w[1] === 9, a); ok('宝箱・家・ワープ石の記録はそのまま', a.open.box1 === 1 && a.homes[HM].length === 36 && a.warp.w2 === 1, a);
    await start(save(Object.assign({ pos: [20, 36] }, OLD))); await p.waitForTimeout(700); a = await st(); ok('前の町にいた記録は 新しい町で始まる', a.w[0] === 33 && a.w[1] === 36, a); await p.screenshot({ path: OUT + '/a0.png' });
    await start(save(Object.assign({ pos: [56, 14], land: 'kusa', sk: 2 }, OLD))); await p.waitForTimeout(500); await hold('ArrowRight', function () { return Walk.now && Walk.now.pos()[1] === 16; }); await ready(); await p.waitForTimeout(900); a = await st(); ok('東の門を歩くと さばく', a.land === 'sabaku' && a.w[1] === 16 && a.w[0] < 6, a); ok('休む所が さばくの入り口になる', a.rest === 's1', a); await p.screenshot({ path: OUT + '/a1.png' });
    ok('写しの絵は残らない', await p.evaluate(function () { return document.querySelectorAll('.fld>canvas').length; }) === 1);
    await start(save({ pos: [4, 16], land: 'sabaku', rest: 's1', sk: 2 })); await p.waitForTimeout(500); await hold('ArrowLeft', function () { return Walk.now && Walk.now.pos()[1] === 14; }); await ready(); await p.waitForTimeout(900); a = await st(); ok('西へもどると 草原の東の門', a.land === 'kusa' && a.w[1] === 14 && a.w[0] > 50 && a.rest === 'w6', a); await p.screenshot({ path: OUT + '/a3.png' });
  }
  if (PART.indexOf('b') >= 0) {
    await start(save({ pos: [56, 14], land: 'kusa', sk: 2, won: 0, clear: 6 })); await p.waitForTimeout(500); await hold('ArrowRight', function () { return document.querySelector('.talk'); }); a = await st(); ok('ボスに勝つ前は 東の門が閉じている', a.land === 'kusa' && a.w[0] === 59 && await p.locator('.talk').count() > 0, a); await p.screenshot({ path: OUT + '/b1.png' });
    await start(save({ pos: [40, 20], land: 'kusa', sk: 2, won: 0, clear: 6 })); await p.waitForTimeout(500); await hold('ArrowUp', function () { return document.querySelector('.talk'); }); a = await st(); ok('ボスに勝つ前は 近道の門も閉じている', a.w[1] === 19 && await p.locator('.talk').count() > 0, a); await p.screenshot({ path: OUT + '/b4.png' });
    await start(save({ pos: [40, 20], land: 'kusa', sk: 2 })); await p.waitForTimeout(500); await hold('ArrowUp', at(40, 15)); a = await st(); ok('勝った後は 近道を通れる', a.w[1] <= 15, a);
    await start(save({ pos: [38, 24], land: 'sabaku', warp: { w1: 1, w2: 1, s2: 1 }, rest: 's2', sk: 2 })); await p.waitForTimeout(500); await p.click('#ov'); await p.waitForTimeout(400); await p.screenshot({ path: OUT + '/b2.png' }); await p.click('[data-t]'); await p.waitForTimeout(800); await p.locator('.flyq button').first().click(); await p.waitForTimeout(1500); await ready(); a = await st(); ok('地図の「町へ行く」で 港の町', a.land === 'kusa' && Math.abs(a.w[0] - 33) < 3 && Math.abs(a.w[1] - 36) < 3, a); await p.screenshot({ path: OUT + '/b3.png' });
  }
  if (PART.indexOf('c') >= 0) {
    await start(save({ pos: [57, 33], land: 'kusa', sk: 2 })); await p.waitForTimeout(500); await hold('ArrowRight', function () { return Walk.now && Walk.now.pos()[1] === 34; }); await ready(); await p.waitForTimeout(900); a = await st(); ok('町の東の道で 家族の街', a.land === 'machi' && a.w[1] === 34, a); await p.screenshot({ path: OUT + '/c1.png' });
    await hold('ArrowLeft', function () { return Walk.now && Walk.now.pos()[1] === 33; }); await ready(); await p.waitForTimeout(900); a = await st(); ok('家族の街から 町へもどる', a.land === 'kusa' && a.w[1] === 33, a);
    await start(save({ pos: [40, 34] })); await p.waitForTimeout(500); a = await st(); ok('前の家族の街にいた記録は 家族の街で始まる', a.land === 'machi', a);
    await start(save({ pos: null, won: 0, clear: 0, warp: {} })); await p.waitForTimeout(500); a = await st(); ok('はじめての子は 浜から', a.w[0] === 5 && a.w[1] === 43, a); await p.screenshot({ path: OUT + '/c2.png' });
    await start(save({ pos: [20, 36], won: 1 }), ''); await p.waitForTimeout(500); ok('?sekai が無ければ 今までの地図', await p.evaluate(function () { return !Sekai.on && FieldArt.now.n === 'sabaku' && Walk.now.pos()[0] === 20; }));
  }
  if (PART === 'v') {   // 動画：浜→大きな木→町→近道→東の門→さばく
    await start(save({ pos: [5, 43], land: 'kusa', sk: 2, warp: { w1: 1, w2: 1, w3: 1, w4: 1, w5: 1, w6: 1 }, rest: 'w1' })); await p.waitForTimeout(600); for (var q of [[16, 40], [24, 41], [33, 42], [38, 30], [52, 24], [40, 20], [45, 13], [58, 14]]) await go(q[0], q[1]);
    await hold('ArrowRight', function () { return Walk.now && Walk.now.pos()[1] === 16; }); await ready(); await p.waitForTimeout(1500); await go(33, 17); await go(52, 14); await p.waitForTimeout(800);
  }
  ok('エラーなし', !err.length, err); await cx.close(); await br.close(); console.log(ng ? 'NG ' + ng : 'ALL OK'); process.exit(ng ? 1 : 0);
})().catch(async function (e) { console.log('NG', e.stack, err); await p.screenshot({ path: OUT + '/ng.png' }).catch(function () {}); process.exit(1); });
