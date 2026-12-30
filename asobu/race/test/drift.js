// ドリフトを教える（drift.js）の点検。PLAYWRIGHT=… node asobu/race/test/drift.js <qaフォルダ> <写真の出力先> [820x1180] [small]
var fs = require('fs'), path = require('path'), http = require('http'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/race_drift', bad = 0, D = require('../drift.js');
function ck(t, v) { if (!v) bad++; console.log(v ? '○' : 'NG', t); }
ck('はじめは出す', D.due({}, '2026-12-30')); ck('2回できたら出さない', !D.due({ n: 2 }, '2026-12-30')); ck('休みの間は出さない', !D.due({ nx: '2027-01-02' }, '2026-12-30')); ck('休みの後は出す', D.due({ nx: '2027-01-02' }, '2027-01-02'));
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp' }, SZ = (process.argv[4] || '820x1180').split('x'), small = process.argv[5] === 'small', n = SZ.join('x') + (small ? '_5さい' : '_小学生'); fs.mkdirSync(OUT, { recursive: true });
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
srv.listen(0, async function () {
  var br = await require(process.env.PLAYWRIGHT || 'playwright').chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    var c = await br.newContext({ viewport: { width: +SZ[0], height: +SZ[1] }, hasTouch: true }), p = await c.newPage(); p.on('pageerror', function (e) { ck('画面のエラー ' + e.message, false); });
    await p.addInitScript(function () { var o = window.requestAnimationFrame; window.requestAnimationFrame = function (f) { return window.__hold ? 0 : o.call(window, f); }; try { localStorage.setItem('annai', JSON.stringify({})); } catch (e) {} window.__st = {}; });
    await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/race/index.html'); await p.waitForFunction(function () { return window.Race; });
    await p.evaluate(function (small) { if (Race.now) Race.now.close(); document.querySelectorAll('.rc').forEach(function (x) { x.remove(); }); Race.open({ who: 'boy_fudan', small: small, course: 'shima', store: { get: function (k) { return __st[k]; }, set: function (k, v) { __st[k] = v; } } }); }, small);
    var rdy = function () { return p.waitForFunction(function () { return Race.now && Race.now.g && Race.now.view.ok && !document.querySelector('.rc-load'); }, null, { timeout: 40000 }); }; await rdy();
    var T = function (k) { return p.evaluate(function (k) { for (var i = 0; i < k; i++) Race.now.tick(1 / 60); }, k); }, S = async function (k) { await p.screenshot({ path: OUT + '/' + n + '_' + k + '.jpg', type: 'jpeg', quality: 85 }); }, hud = function () { return p.evaluate(function () { var h = document.querySelector('.rc-hud'), d = document.querySelector('.rc-drt'), k = Race.now.g.me; return { c: h ? h.className : '', t: d ? d.textContent : '', mode: Race.now.mode, s: Math.round(k.s), v: Math.round(k.v), dr: k.drift, lv: k.lv, b: k.boost, st: JSON.stringify(__st._dr || {}) }; }); };
    await p.evaluate(function () { window.__hold = true; var b = document.querySelector('[data-go]'); if (b) b.click(); }); await p.waitForTimeout(400);
    for (var i = 0; i < 12 && (await hud()).mode !== 'race'; i++) { for (var j = 0; j < 8; j++) { var z = await p.evaluate(function () { var b = document.querySelector('.rc-ask .go,.rc-ov .go'), a = document.querySelector('.rc-ov [data-i]'); if (a) a.click(); else if (b) b.click(); return !!(a || b); }); if (!z) break; await p.waitForTimeout(500); } await T(60); await p.waitForTimeout(100); }
    var h = await hud(); ck('走りだした ' + h.mode, h.mode === 'race');
    var s = await c.newCDPSession(p), t = function (type, l) { return s.send('Input.dispatchTouchEvent', { type: type, touchPoints: l.map(function (q) { return { x: q[0], y: q[1], id: q[2] }; }) }); }, box = async function (q) { var r = await p.locator(q).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; }, R = await box('.rc-bR'), K = await box('.rc-ring');
    // 相手を遠くへ（当たって止まらないように）
    var lone = function () { return p.evaluate(function () { var g = Race.now.g; g.karts.slice(1).forEach(function (q, i) { q.s = g.me.s + 200 + i * 15; }); }); };
    for (var win = 0; win < 2; win++) {
      for (i = 0; i < 400 && !/dl1/.test((h = await hud()).c); i++) { await lone(); await T(6); } ck('①曲がり道の手前で出る s=' + h.s + ' ' + h.t, /dl1/.test(h.c)); if (!win) { await p.waitForTimeout(350); await S('1手前');
        var ov = await p.evaluate(function () { var d = document.querySelector('.rc-drt').getBoundingClientRect(), o = []; if (d.left < 0 || d.right > innerWidth) o.push('はみ出し'); ['.rc-rank', '.rc-map', '.rc-info', '.rc-ps', '.rc-bL', '.rc-bR', '.rc-ring'].forEach(function (q) { var x = document.querySelector(q); if (!x) return; var c = x.getBoundingClientRect(); if (c.width && d.left < c.right && c.left < d.right && d.top < c.bottom && c.top < d.bottom) o.push(q); }); return o.join(); }); ck('文が ほかに重ならない ' + ov, !ov); }
      var L = /dll/.test(h.c) ? -1 : 1; for (i = 0; i < 90; i++) { var near = await p.evaluate(function () { var g = Race.now.g; return Math.abs(g.T.at(g.me.s + 4).cur) > 0.016; }); if (near) break; await T(2); }
      await t('touchStart', [[R[0], R[1], 1], [K[0] + 2, K[1], 2]]); await t('touchMove', [[R[0], R[1], 1], [K[0] + L * 55, K[1], 2]]); await T(20); h = await hud(); ck('②すべっている間 ' + h.t, /dl2/.test(h.c)); if (!win) await S('2そのまま');
      for (i = 0; i < 30 && !(h = await hud()).lv; i++) await T(5); await T(1); h = await hud(); ck('③火花が出たら はなして ' + h.t, /dl3/.test(h.c)); if (!win) { await p.waitForTimeout(150); await S('3はなす'); }
      await t('touchEnd', []); await T(3); h = await hud(); ck('加速して、できたの知らせ ' + h.t + ' ' + h.st, h.b > 0 && /せいこう|成功/.test(h.t)); if (!win) await S('4できた'); await T(120);
    }
    var again = 0; for (i = 0; i < 200; i++) { await lone(); await T(6); h = await hud(); if (h.mode !== 'race') break; if (/dl\d/.test(h.c)) again++; } ck('2回できた後は出ない', !again); console.log(h.st);
  } catch (e) { ck(e.stack.slice(0, 400), false); }
  await br.close(); srv.close(); console.log(n, bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
});
