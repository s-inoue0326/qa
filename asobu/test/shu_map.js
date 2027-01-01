// 歩いて行ける 家族の街（js/shu_map.js）の点検。計算（広がり方・階・人口・入口・戦いの道）は node asobu/test/shu_map.js だけで動く
// 画面：SIZES=1024x690 N=1,7,13 PLAYWRIGHT=… node asobu/test/shu_map.js <qaフォルダ> <出力先>
require('./tobasu.js');   // 始まりの物語は、全部とばす
var fs = require('fs'), path = require('path'), http = require('http'), M = require('../js/shu_map.js'), GF = require('../js/field.js'), bad = 0, F0 = JSON.parse(fs.readFileSync(__dirname + '/../data/field.json'));
var KIND = ['ie', 'mise', 'kouen', 'eki', 'pan', 'ike', 'gakko', 'ie2', 'hatake', 'tosho', 'mansion', 'fusha', 'byoin', 'tokei', 'shiro'], MON = ['k061', 'k200', 'k040', 'k102', 'k006', 'k185', 'k018'];
function ck(k, ok, v) { if (!ok) bad++; console.log((ok ? 'ok ' : 'NG ') + k + (v == null ? '' : ' ' + JSON.stringify(v))); }
// n 軒目まで進んだ家族の返事
function reply(n, e) { var l = []; for (var i = 0; i < n; i++) l.push([i, KIND[i % 15], i < n - 1 ? 7 : e, 0, i < n - 1 ? MON[i % 7] : '', i % 9 === 4 && i < n - 1 ? 'dad' : 'fam']); return { l: l, fam: { k: KIND[(n - 1) % 15], p: (e + 0.4) / 7, n: n - 1 }, row: [{ i: 'aa', me: 1, f: 'k061', h: '🛁', s: 'o', g: 3, a: 9, w: 2 }, { i: 'bb', f: 'k200', h: '🧹', s: 'm', g: 2, a: 8, w: 1 }, { i: 'cc', f: 'k040', h: '🪥', s: 't', g: 0, a: 5, w: 3 }, { i: 'dad', h: '📖', s: 'o', f: '', w: null, g: 0, a: 0 }], me: { h: ['おふろ', '🛁'], c: [], n: 5, w: 2 }, in: [], out: [], dad: null, t: 1 }; }
var t0 = null, pop = 0, okp = true, okm = true, okw = true, oke = true, okn = true, okr = true;
for (var n = 1; n <= 60; n++) for (var e = 0; e < 7; e += 3) {
  var t = M.town(reply(n, e)), F = M.extend(F0, t), G = GF.make(F), st = { done: function () { return false; }, extra: [] }, sol = G.solids(st); if (t.pop < pop) okp = false; pop = t.pop;
  if (t0 && n <= 49) t0.l.forEach(function (o) { var q = t.l.filter(function (a) { return a.q === o.q; })[0]; if (!q || q.x !== o.x || q.y !== o.y || q.f < o.f) okm = false; }); t0 = t;
  if (F.rows.some(function (r, y) { return r.length !== F.rows[0].length || r.slice(0, 31) !== F0.rows[y].slice(0, 31); })) okw = false;
  for (var y = 0; y < F.rows.length; y++) if (y !== 34 && y !== 35 && G.free(31, y, sol)) oke = false;   // 入口は y34・35 だけ（ほかから入れると、戦いの道 n5a を通らずに北へ行ける）
  if (t.x1 + 1 >= F.rows[0].length || t.y0 < 23 || t.y1 > 61) okr = false;
  if (n % 6 === 1) t.l.forEach(function (o) { var b = [o.x + 1, o.y + 3], p = G.path([29, 35], b, sol), z = p[p.length - 1]; if (!z || z[0] !== b[0] || z[1] !== b[1] || !G.safe(b[0], b[1])) okn = false; });
}
ck('人口は へらない', okp, pop); ck('前に建った建物は 動かない・低くならない', okm); ck('もとのマップ（左31列）は そのまま', okw); ck('街の入口は1か所だけ', oke); ck('街がマップの中に収まる', okr); ck('どの建物の前へも歩いて行けて、敵が出ない', okn); ck('街が無い時は、もとの表のまま', M.extend(F0, M.town(null)) === F0 && M.town({ l: [] }) === null);
// 車の向き：描く時に、車ごとの向きになっているか（2026-12-30 Astra3：全部の車が最後の車の向きになっていた）。絵の先読み：遠い建物・たてに離れた建物は読まない、まとめて読まない
async function kuruma() {
  var keepP = global.performance, got = [], now = 1000, pos = [40, 36], LS = {}; global.localStorage = { getItem: function (k) { return LS[k] || null; }, setItem: function (k, v) { LS[k] = v; } };
  Object.defineProperty(global, 'performance', { configurable: true, value: { now: function () { return now; } } }); global.fetch = function () { return Promise.resolve({ json: function () { return JSON.parse(fs.readFileSync(__dirname + '/../img/shumap/a.json')); } }); };
  global.Image = function () { var t = this; Object.defineProperty(t, 'src', { set: function (u) { t.u = u; got.push(u); setTimeout(function () { t.onload(); }, 0); } }); }; var wait = function () { return new Promise(function (ok) { setTimeout(ok, 5); }); };
  new Function('window', 'module', fs.readFileSync(__dirname + '/../js/shu_map.js', 'utf8'))(global, undefined);   // 画面用として読む
  var S = global.ShuMap.make({ hero: function () { return pos; }, still: function () { return false; }, face: function () { return null; }, faces: function () { return []; }, people: ['a.webp'], daiku: 'a.webp', tree: function () { } }), big = 0, far = 0, ng = 0, all = 0, two = 0, i; await wait(); S.set(reply(49, 3));
  var town = function () { return got.filter(function (u) { return /shumap/.test(u) && !/car|road|dash|akari/.test(u); }); };
  var G = new Proxy({}, { get: function (o, k) { return k in o ? o[k] : function () { }; }, set: function (o, k, v) { o[k] = v; return true; } }), koma = function () { return new Promise(function (ok) { setTimeout(ok, 16); }); };
  pos = [22, 8]; for (i = 0; i < 12; i++) { now += 200; S.extras(); await koma(); } far = town().length;
  // 街の中で再開した最初の1コマ：画面の建物・影・人・車・道をいっぺんに描いても、読み始めるのは少しずつ。待てば全部そろう
  var T9 = S.get(), W = [32, T9.y0, 53, T9.y0 + 19], see = T9.l.filter(function (o) { return o.x < W[2] && o.y < W[3]; }), a0 = got.length, t0 = Date.now(), t1 = 0; pos = [42, T9.y0 + 10];
  for (i = 0; i < 400; i++) {
    var g0 = got.length; now += 16; global.ShuMap.floor(T9, G, 40, W[0], W[1], W[2], W[3]); global.ShuMap.shade(T9, G, 40, W[0], W[1], W[2], W[3]); see.forEach(function (o) { S.look({ o: o }).draw(G, 400, 400, 40); }); S.extras().forEach(function (o) { if (o.draw) o.draw(G, 400, 400, 40); });
    if (got.length > g0) big = 99; await koma(); big = Math.max(big, got.length - g0); if (got.length > a0 + 20 && !t1) t1 = Date.now() - t0;
  }
  var miss = see.filter(function (o) { var k = o.ok ? o.k + (o.f > 1 ? 'u' + o.f : '') : o.k + '_' + o.e; return !got.some(function (u) { return u === 'img/shumap/' + k + '.webp'; }) || !got.some(function (u) { return u === 'img/shumap/' + k + '-k.webp'; }); }).length;
  ck('絵は1コマに2枚まで。たてに遠い時は読まない。待てば画面の分は全部そろう', far === 0 && big > 0 && big <= 2 && !miss && see.length > 8 && got.length > a0 + 20, { 遠い時: far, 一コマの最大: big, 足りない: miss, 画面の建物: see.length, 読んだ: got.length - a0, 二十枚までのミリ秒: t1 });
  pos = [40, 36]; for (i = 0; i < 6; i++) { now += 90; S.extras(); await wait(); }
  for (i = 0; i < 400; i++) {
    if (i < 200) await wait();   // 車の絵が届くのを待つ
    now += 90; var A = S.extras().filter(function (o) { return o.size === 2 && o.draw; }); now += 20; var B = S.extras().filter(function (o) { return o.size === 2 && o.draw; }), kinds = {};
    A.forEach(function (o, j) { var q = B[j], dx = q.x - o.x, dy = q.y - o.y, im = null, fl = false; if (Math.abs(dx) + Math.abs(dy) < 1e-6 || Math.abs(dx) > 1e-6 && Math.abs(dy) > 1e-6) return; o.draw({ save: function () { }, restore: function () { }, translate: function () { }, fillRect: function () { }, scale: function () { fl = true; }, drawImage: function (m) { im = m.u; } }, 0, 0, 40); if (!im) return;
      var w = Math.abs(dx) > 1e-6 ? (dx > 0 ? 'R' : 'L') : dy > 0 ? 'D' : 'U', v = /carv/.test(im) ? 'D' : /carb/.test(im) ? 'U' : fl ? 'R' : 'L'; kinds[w] = 1; all++; if (w !== v) ng++; }); if (Object.keys(kinds).length > 1) two++;
  }
  ck('車は 1台ずつ、進む向きを向く', !ng && all > 500 && two > 50, [ng, all, two]); Object.defineProperty(global, 'performance', { configurable: true, value: keepP }); delete global.Image; delete global.localStorage;
}
var K = kuruma();
if (!process.argv[2]) return K.then(function () { console.log(bad ? 'NG ' + bad : '全部 ok'); process.exit(bad ? 1 : 0); });
var pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2]), OUT = process.argv[3] || '/tmp/shu_map', MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.css': 'text/css', '.mp3': 'audio/mpeg' }; fs.mkdirSync(OUT, { recursive: true });
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
(async function () {
  await K; await new Promise(function (ok) { srv.listen(0, ok); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', br = await pw.chromium.launch();
  async function one(z, n) {
    var w = +z.split('x')[0], h = +z.split('x')[1], cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await cx.newPage(), id = z + '_' + n + '軒', T = function (f, a) { return p.evaluate(f, a); }, no = 0; p.setDefaultTimeout(20000); await require('./plan.js')(p).catch(function () { }); await require('./play.js')(p, null);
    p.on('pageerror', function (e) { bad++; console.log('ERR', id, e.message); }); p.on('response', function (r) { if (r.status() >= 400 && /shumap/.test(r.url())) { bad++; console.log('NG 絵が無い', r.url()); } });
    var shot = function (k) { return p.screenshot({ path: OUT + '/' + id + '_' + ++no + k + '.png' }); };
    async function idle() { for (var i = 0; i < 14; i++) { if (await p.locator('.talk').count()) await p.locator('.talk').click({ timeout: 900 }).catch(function () { }); else if (await p.locator('.ov .row button').count()) await p.locator('.ov .row button').last().click({ timeout: 900 }).catch(function () { }); else break; await p.waitForTimeout(280); } }
    try {
      await p.goto(url); await p.waitForSelector('#go');
      await T(async function (v) { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5); s.hero.name = 'アオ'; s.hero.lv = 14; s.hero.pv = 2; s.small = { age: 5, adv: 1, lv: { kazu: 2, onaji: 2, kotoba: 1 }, n: 7 }; s.hero.grade = 2; s.friend = 'p1'; s.friends = ['p1']; C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); s.clear = 8; s.warp = { w1: 1, w2: 1 }; s.pos = [29, 35]; s.ended = true; s.told = s.gate = s.hero.won = 1; ['intro', 'cave', 'mate', 'walk', 'adv', 'bk', 'craft'].forEach(function (k) { s.seen[k] = 1; }); for (var i = 0; i < 20; i++) s.seen['n' + i] = 1; s.tane = 60; await GameSave.put(s); localStorage.setItem('kids_shu', JSON.stringify({ v: v, sc: 1e9, ak: Math.floor((Date.now() + 324e5) / 864e5) })); localStorage.setItem('kids_machi', JSON.stringify({ n: Math.max(0, v.fam.n - 1), r: 0 })); }, reply(n, 3));
      await p.reload(); await p.waitForSelector('#go'); await p.click('#go'); await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd') === Walk.now.canvas; }, null, { timeout: 25000 }); await p.waitForTimeout(1500); await idle(); await T(function () { window.Aida = null; }); await p.waitForTimeout(600); await shot('入口'); ck(id + ' 街がある', await T(function () { return ShuMap.town(JSON.parse(localStorage.getItem('kids_shu')).v) && Walk.now.idle() ? 1 : 0; }), await T(function () { return (localStorage.getItem('kids_shu') + '').slice(0, 150); }));
      var go = async function (x, y, k) { await T(function (q) { Walk.now.go(q[0], q[1], null); Clock.boost = 8; }, [x, y]); await p.waitForFunction(function () { return Walk.now.idle(); }, null, { timeout: 15000 }); await T(function () { Clock.boost = 1; }); await p.waitForTimeout(300); if (k) await shot(k); var q = await T(function () { return Walk.now.pos(); }); ck(id + ' ' + (k || '') + ' まで歩ける', q[0] === x && q[1] === y, q); };
      await go(33, 34); await shot('お知らせ'); await p.waitForTimeout(4300);
      await go(35, 34, '建物の前'); await T(function () { Walk.now.press('up'); }); await p.waitForTimeout(700); await T(function () { Walk.now.release(); }); await idle(); await go(35, 34);
      var tk = T(function () { Walk.now.press('up'); Walk.now.release('up'); }); await tk; await p.waitForTimeout(500); await T(function () { Walk.now.act(); }); await p.waitForTimeout(700); ck(id + ' 建物で話せる', await p.locator('.talk').count() > 0); await shot('話'); await idle();
      await go(39, 39, '街の中'); await go(35, 35); await go(29, 35);
      await p.click('#ov'); await p.waitForTimeout(700); await shot('地図'); await p.click('.mpk'); await p.waitForTimeout(300); ck(id + ' 地図で街を押すと、一言が地図の上に見える', await T(function () { var t = document.querySelector('.toast'); if (!t) return false; var r = t.getBoundingClientRect(); t.style.pointerEvents = 'auto'; var e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t.contains(e) && r.left >= 0 && r.right <= innerWidth; })); await shot('地図の一言'); await p.click('.ov [data-x]');
      // 絵を描く重さ。SLOW=4 で、計算を4分の1の速さにして測る
      await go(37, 36); var cdp = await cx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: +process.env.SLOW || 1 }); await T(function () { Walk.now.press('right'); }); var ms = await T(function () { return new Promise(function (ok) { var a = [], l = performance.now(); requestAnimationFrame(function f(t) { a.push(performance.now() - l); l = performance.now(); a.length < 90 ? requestAnimationFrame(f) : ok(a.sort(function (x, y) { return x - y; })[80]); }); }); }); console.log('   ' + id + ' 歩いている間の1こま（遅い方から1割の所） ' + ms.toFixed(1) + 'ms');
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await T(function () { Walk.now.release(); }); var u = await T(async function () { var F = await (await fetch('data/field.json')).json(), t = ShuMap.town(JSON.parse(localStorage.getItem('kids_shu')).v); return t.g; }); console.log('   広さ', u);
    } catch (e) { bad++; console.log('ERR', id, e.message.split('\n')[0]); await shot('エラー').catch(function () { }); } await cx.close();
  }
  for (var z of (process.env.SIZES || '1024x690').split(',')) for (var n of (process.env.N || '1,7,13').split(',')) await one(z, +n);
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})();
