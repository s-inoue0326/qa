// いっしょの せかい（js/issho.js）の点検。1章と5章の子を2台ならべ、姿だけが重なって、進み具合は混ざらない事を見る。中継は 遊び部屋.gs をそのまま動かす
//   node asobu/test/issho.js . 出力先 [core|rtc|relay]   GS=遊び部屋.gs の場所 PLAYWRIGHT=… SIZES=820x1180,820x1180   VIDEO=1 で動画（見本用）
// これは3台版：3人が見える・矢印・「ほかの子の姿：出さない」。引数は issho.js と同じ（rtc|relay）
require('./tobasu.js');   // 始まりの物語は、全部とばす
var C0 = require('../js/issho.js'), F0 = require('../js/field.js'), fs = require('fs'), path = require('path'), http = require('http'), vm = require('vm'), A = process.argv, ROOT = path.resolve(A[2] || '.'), OUT = A[3] || '/tmp/issho', MODE = A[4] || 'rtc', bad = 0;
fs.mkdirSync(OUT, { recursive: true }); function ng() { bad++; console.log.apply(console, ['NG'].concat([].slice.call(arguments))); } function wait(ms) { return new Promise(function (k) { setTimeout(k, ms); }); }
// ---- 計算 ----
(function () {
  // 中継だけ（2秒ごと・0.5〜1.4秒おくれ）で届いても、歩く姿が とぶ・もどる・止まる をしない
  [['direct', 230, 40, 60], ['relay', 2000, 500, 1400]].forEach(function (z) {
    var tr = C0.trail(), g = C0.ghost(); g.fast = z[0] === 'direct'; var now = 1e6, off = 5e5, next = 0, box = [], x = 0, lastX = 0, big = 0, back = 0, stop = 0, seen = 0, rnd = 7; function r() { rnd = rnd * 16807 % 2147483647; return rnd / 2147483647; }
    for (var t = 0; t < 60000; t += 16) { if (t % 240 < 16 && t < 50000) { x++; tr.add(t + off, x % 150, 5); } if (t >= next) { next = t + z[1]; box.push([t + z[2] + r() * (z[3] - z[2]), t + off, tr.cut(t + off, 6500)]); } while (box.length && box[0][0] <= t) { var m = box.shift(); g.hear(m[1], m[2], now + t); }
      var q = g.at(now + t); if (q) { if (seen > 600 && t < 50000 && lastX < 140 && q.x > 5) { var d = q.x - lastX; big = Math.max(big, d); if (d < -0.001) back++; if (Math.abs(d) < 0.0005) stop++; } lastX = q.x; seen++; } }
    var D = Math.round(g.D); console.log(z[0], '1コマで進む量の最大', big.toFixed(3), 'もどり', back, '止まり', stop, 'おくれ', D + 'ms'); if (big > 0.5 || back || stop > 60 || D > 5000) ng(z[0], 'なめらかでない');
  });
  var g = C0.ghost(); [null, 'x', [[1, 2]], [[1, 2.5, 3]], [[1, -4, 3]], [[1e99, 2, 3]], [{}]].forEach(function (p, i) { g.hear(i + 1, p, i); }); if (g.at(100)) ng('形のちがう物で 姿が出る');
  if (JSON.stringify(C0.look({ h: 1, o: 'fudan', f: 'p1', s: 2, lv: 99, name: 'x', clear: 8, w: 'w'.repeat(40) })) !== '{"h":1,"o":"fudan","f":"p1","s":2}') ng('送らないはずの物が混ざる');
  var M = F0.make(JSON.parse(fs.readFileSync(path.join(__dirname, '../data/field.json')))), at = { hide: function () { return false; }, done: function () { return false; }, extra: [] }, see = C0.reach(M, at, [6, 57]); if (!see(9, 57)) ng('行ける所が見えない'); if (see(26, 47)) ng('まだ行けない所の子が見える'); if (see(20, 36)) ng('まだ行けない町の子が見える'); var c = see(18, 59); if (c && c[0] === 18 && c[1] === 59) ng('宝箱に重なる');
})();
if (MODE === 'core') { console.log('core', bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0); }
var pw = require(process.env.PLAYWRIGHT || 'playwright'), SZ = (process.env.SIZES || '820x1180,820x1180').split(','), MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.css': 'text/css', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, '..', decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(path.join(ROOT, '../asobu'))) f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(b); }); });
var store = {}, ctx = { API_FNS: [], str_: function (x) { return x == null ? '' : String(x); }, JSON: JSON, Date: Date, Math: Math, CacheService: { getScriptCache: function () { return { getAll: function (k) { var o = {}; k.forEach(function (q) { if (store[q]) o[q] = store[q]; }); return o; }, put: function (k, v) { store[k] = v; }, remove: function (k) { delete store[k]; } }; } } }, calls = {}, leak = '', down = false, bytes = 0;
vm.createContext(ctx); vm.runInContext(fs.readFileSync(process.env.GS, 'utf8') + ';this.go=hyGo', ctx);
var rs = http.createServer(function (q, r) { var b = ''; q.on('data', function (d) { b += d; }); q.on('end', function () { if (down) { r.writeHead(500); return r.end(); } if (/アオ|モモ|name|lv|clear/.test(b)) leak = b.slice(0, 300); try { var a = JSON.parse(b).args[0]; calls[a.id] = (calls[a.id] || 0) + 1; bytes = Math.max(bytes, b.length); } catch (e) {} setTimeout(function () { var o; try { var j = JSON.parse(b); o = { res: ctx.go(j.args[0]) }; } catch (e) { o = { err: e.message }; } r.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'text/plain' }); r.end(JSON.stringify(o)); }, 500 + Math.random() * 700); }); });
(async function () {
  await new Promise(function (k) { srv.listen(0, k); }); await new Promise(function (k) { rs.listen(0, k); }); var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/', api = 'http://127.0.0.1:' + rs.address().port + '/', br = await pw.chromium.launch();
  async function clear(p) { for (var i = 0; i < 14 && await p.locator('.talk').count(); i++) { await p.locator('.talk').click({ timeout: 900 }).catch(function () {}); await p.waitForTimeout(200); } }
  async function dev(i) {
    var z = SZ[i % SZ.length].split('x').map(Number), cx = await br.newContext(Object.assign({ viewport: { width: z[0], height: z[1] }, hasTouch: true }, process.env.VIDEO ? { recordVideo: { dir: OUT, size: { width: z[0], height: z[1] } } } : {})), p = await cx.newPage(), d = { p: p, z: z.join('x'), i: i }; p.setDefaultTimeout(30000); p.on('pageerror', function (e) { if (bad < 5) ng(i, e.stack.split('\n').slice(0, 3).join(' ')); }); d.t0 = Date.now();
    await p.addInitScript(function (o) { Object.defineProperty(window, 'Hikae', { get: function () { return { cred: function () { return Promise.resolve(window.nocred ? null : { api: o.api, key: 'K' }); } }; }, set: function () {} }); if (o.m === 'relay') delete window.RTCPeerConnection; document.addEventListener('DOMContentLoaded', function () { var m = GameCore.make; GameCore.make = function () { var C = m.apply(this, arguments), f = C.meet; C.meet = function () { return window.TEKI ? f.apply(this, arguments) : null; }; return C; }; }); }, { api: api, m: MODE }); await require('./play.js')(p);
    await p.goto(url); await p.waitForSelector('#go');
    await p.evaluate(async function (i) { var g = async function (f) { return (await fetch('data/' + f)).json(); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(5); s.hero.name = i ? 'モモ' : 'アオ'; if (i) s.hero.kind = 'girl'; s.hero.lv = i ? 60 : 4; s.hero.grade = i ? 3 : 2; s.friend = i ? 'k027' : 'p1'; s.friends = i ? ['p2', 'k027'] : ['p1']; C.setMath(s, i ? 3 : 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); s.warp = { w1: 1 };
      if (i) { s.clear = 8; s.hero.won = 4; s.told = 4; s.gate = 4; s.ended = true; s.warp = { w1: 1, w2: 1, w3: 1, w4: 1, w5: 1 }; s.open = { box1: 1, box2: 1, box3: 1 }; s.coin = 900; } s.pos = i ? [7, 58] : [6, 57]; ['intro', 'walk', 'adv', 'craft', 'cave', 'cavein', 'def', 'fuse', 'move', 'mini', 'race', 'quiz', 'type'].forEach(function (k) { s.seen[k] = 1; }); await GameSave.put(s); }, i);
    await p.reload(); await p.waitForSelector('#go'); await p.click('#go'); await p.waitForSelector('#fd'); await clear(p); await p.waitForFunction(function () { return window.Walk && Walk.now; }); d.cut = Date.now() - d.t0; return d;
  }

  var D = await Promise.all([dev(0), dev(1), dev(2)]); for (var d of D) await clear(d.p);
  var n = function (k) { return function (k) { return Issho.live().filter(function (q) { return q.show && q.a === 1; }).length === k; }; };
  for (d of D) await d.p.waitForFunction(n(), 2, { timeout: 40000 }).catch(function () { ng('2人 見えない'); });
  var go = function (p, x, y) { return p.evaluate(function (q) { Walk.now.go(q[0], q[1]); }, [x, y]); };
  await go(D[0].p, 9, 57); await go(D[1].p, 7, 57); await go(D[2].p, 14, 58); await wait(6000);
  for (d of D) { console.log(JSON.stringify(await d.p.evaluate(function () { var r = function (q) { var e = document.querySelector(q); if (!e) return 0; e = e.getBoundingClientRect(); return [e.left, e.top, e.right, e.bottom].map(Math.round); }; return { faces: document.querySelectorAll('.iss-f').length, colors: [].map.call(document.querySelectorAll('.iss-f'), function (f) { return f.style.getPropertyValue('--c'); }), iss: r('#iss'), kyb: r('#kyb'), arrows: document.querySelectorAll('.iss-f.to').length, ng: Issho.ng || 0 }; }))); }
  await D[0].p.click('#iss [data-s="0"]'); await wait(MODE === 'relay' ? 3500 : 500); for (var i = 0; i < 3; i++) await D[i].p.screenshot({ path: OUT + '/san_' + MODE + i + '.png' });
  // 遠くへ：矢印
  await go(D[1].p, 20, 58); await wait(6000); await D[2].p.screenshot({ path: OUT + '/san_' + MODE + '_ya.png' });
  // 「出さない」：設定の画面と同じ s.opt.nohoka を入れて開き直す
  var q = D[0].p; await q.evaluate(async function () { var s = await GameSave.load(); s.opt.nohoka = 1; await GameSave.put(s); }); await q.reload(); await q.waitForSelector('#go'); await q.click('#go'); await q.waitForSelector('#fd'); await clear(q); await wait(MODE === 'relay' ? 15000 : 9000);
  console.log('出さない', JSON.stringify(await q.evaluate(function () { return { live: Issho.live().length, room: !!Issho.room(), hidden: document.querySelector('#iss').hidden }; })));
  if (await q.evaluate(function () { return Issho.live().length || Issho.room() || !document.querySelector('#iss').hidden; })) ng('出さない のに 見える');
  for (d of [D[1], D[2]]) if (await d.p.evaluate(function () { return Issho.live().filter(function (q) { return q.show; }).length; }) > 1) ng('出さない子が ほかの画面に残る');
  console.log(MODE, bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log('NG', e.stack); process.exit(1); });
