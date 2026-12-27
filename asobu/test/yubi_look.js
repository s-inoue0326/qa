// 指で線を引く遊び（yubi.js）を、本物の画面で指を動かして最後まで遊ぶ点検。PLAYWRIGHT=… node asobu/test/yubi_look.js <qaフォルダ> <出力先> [810x1010 など] [ten・musubi・meiro・hoka のどれか]
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_yubi', bad = 0;
var KIND = process.argv[5] || '', SIZE = process.argv[4] ? [process.argv[4]] : ['360x640', '810x1010', '1080x740', '667x331'], MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
fs.mkdirSync(OUT, { recursive: true });
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
function ng() { bad++; console.log.apply(console, ['NG'].concat([].slice.call(arguments))); }
async function run(br, size) {
  var w = +size.split('x')[0], h = +size.split('x')[1], cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await cx.newPage(), U = 'http://127.0.0.1:' + srv.address().port + '/asobu/'; p.setDefaultTimeout(9000); p.on('pageerror', function (e) { ng(size, e.message); });
  await p.addInitScript(function () { document.addEventListener('DOMContentLoaded', function () { var m = Yubi.level; Yubi.level = function (S, k) { return window.__lv == null ? m(S, k) : window.__lv; }; window.__said = []; var st = window.setTimeout; window.setTimeout = function (f, t) { return st(f, t > 300 ? t / 5 : t); }; Yomi.ok = function () { return true; }; Yomi.say = function (t) { __said.push(typeof t === 'string' ? t : 'l'); return Promise.resolve(true); }; }); });
  await require('./play.js')(p);
  var load = function () { return p.evaluate(function () { return GameSave.load(); }); }, shot = function (k) { return p.screenshot({ path: OUT + '/' + size + '_' + k + '.jpg', type: 'jpeg', quality: 80 }); };
  var fit = async function (k) { var r = await p.evaluate(function () { return [].filter.call(document.querySelectorAll('.chi button,.chq,.yb,.yb text:not(.ybp),.yb rect,.yb image,.yb circle'), function (b) { var q = b.getBoundingClientRect(); return q.right > innerWidth + 1 || q.left < -1 || q.bottom > innerHeight + 1 || q.top < -1; }).map(function (b) { return b.tagName + b.textContent; }); }); if (r.length) ng(size, k, '切れ', r.slice(0, 5).join('｜')); var b = await p.locator('.yb').boundingBox().catch(function () {}); if (b && b.height < p.viewportSize().height * 0.4) ng(size, k, 'せまい', b.height); };
  // 画面の点の並びを、指でなぞる。step＝何点ごとに動かすか
  async function drag(l, keep) { var b = await p.locator('.yb svg').last().boundingBox(); if (!b) throw new Error('絵が無い'); await p.mouse.move(b.x + l[0][0], b.y + l[0][1]); await p.mouse.down(); for (var q of l.slice(1)) await p.mouse.move(b.x + q[0], b.y + q[1], { steps: 3 }); if (!keep) await p.mouse.up(); }
  async function solve() {                        // 今の場面を1つ解く
    var o = await p.evaluate(function () {
      var g = window.__yubi, x = g.x; if (g.s) return { t: 'trace', l: g.s.map(function (s) { return s.filter(function (_, i) { return i % 3 === 0 || i === s.length - 1; }).map(function (q) { return [q[0] * g.z + g.ox, q[1] * g.z + g.oy]; }); }) };
      if (x.walk) return { t: 'ten', l: x.walk.map(function (v) { return v.map(function (i) { return g.P(i); }); }) }; if (x.food) { g.t = [x.s]; return { t: 'meiro', l: [(function () { var l = [x.s], c = x.s; while (c !== x.g) { c = x.near(c).filter(function (q) { return x.open[c < q ? c + '-' + q : q + '-' + c] && x.D[q] < x.D[c]; })[0]; l.push(c); } return l.map(g.P); })()] }; }
      return { t: 'musubi', l: x.a.map(function (n, i) { return i % 2 ? [g.B[x.b.indexOf(n)], g.A[i]] : [g.A[i], g.B[x.b.indexOf(n)]]; }) };
    });
    for (var l of o.l) await drag(l); return o.t;
  }
  var enter = async function (k, lv) { await p.evaluate(async function (a) { var s = await GameSave.load(); delete s.ow; await GameSave.put(s); location.hash = '#asobi=' + a[0] + '&lv=' + a[1]; }, [k, lv]); await p.reload(); };   // 撮った紙から来た時と同じ入り方
  var ready = function () { return p.waitForFunction(function () { return document.querySelector('.yb:not(.ok) svg *') && !(__yubi.done2); }); }, mark = function () { return p.evaluate(function () { __yubi.done2 = true; }); };
  await p.goto(U); await p.click('#go'); await p.waitForSelector('.story'); await p.waitForTimeout(300); await p.locator('.story .talk').click(); await p.click('.skip'); await p.click('#kok'); await p.waitForSelector('.osu'); await p.click('.osu [data-g=y3]'); await p.locator('[data-f]').first().click(); await p.click('#ok'); await p.waitForSelector('#fd');
  for (var k of ['ten', 'musubi', 'meiro']) { if (KIND && KIND !== k) continue;
    for (var lv = 0; lv < (k === 'meiro' ? 7 : 6); lv++) {
      await enter(k, lv); await p.waitForSelector('#ag'); if (!lv && k === 'ten') { await p.waitForTimeout(200); await shot('1紙'); await fit('紙'); } await p.click('#ag'); await ready(); await p.waitForTimeout(100); await shot('2' + k + lv); await fit(k + lv);
      if (lv === 0) {                              // 最後まで3問
        var end = false; for (var i = 0; i < 9 && !end; i++) { await ready(); await p.waitForTimeout(60); await mark(); var t = await solve(); if (!i || t === 'trace' && i < 2) { await p.waitForTimeout(150); await shot('3' + k + '_' + t); } if (await p.evaluate(function () { return !!__yubi.done2 && !document.querySelector('.yb.ok,.che'); })) { ng(size, k, t, '解けない'); await shot('NG' + k + t); break; } await p.waitForFunction(function () { return document.querySelector('.che') || document.querySelector('.yb:not(.ok)'); }); end = await p.locator('.che').count() > 0; }
        await shot('4' + k + 'おしまい'); await fit(k + 'おしまい'); await p.click('#ok'); await p.waitForSelector('#fd'); var s = await load(); if (s.small.lv[k] !== 1) ng(size, k, '段が上がらない', JSON.stringify(s.small));
      } else { if (lv >= 4 || size === '810x1010') { await solve(); if (!await p.locator('.yb.ok').count()) { ng(size, k + lv, '解けない'); await shot('NG' + k + lv); } } await p.click('#bk'); await p.waitForSelector('#fd'); }
    }
  }
  if (KIND && KIND !== 'hoka') return cx.close();
  // まちがえた時：線は消えて、責めない。数は、いっしょに数える
  await enter('musubi', 2); await p.click('#ag'); await ready(); await drag(await p.evaluate(function () { var g = __yubi; return [g.A[0], g.B[g.x.b.findIndex(function (n) { return n !== g.x.a[0]; })]]; })); await p.waitForTimeout(900); await shot('5数える'); await fit('数える'); await p.locator('.yb').click(); await p.waitForFunction(function () { return !__yubi.busy; }); if (await p.evaluate(function () { return Object.keys(__yubi.ok).length; })) ng(size, 'まちがいが残る'); await solve(); await p.waitForSelector('.yb.ok'); await p.click('#bk');
  await p.waitForSelector('#fd'); await enter('ten', 3); await p.click('#ag'); await ready();
  var wr = await p.evaluate(function () { var g = __yubi, n = g.x.n * g.x.n; for (var a = 0; a < n; a++) for (var b = 0; b < n; b++) { var u = Yubi.units(a, b, g.x.n); if (u && u.length === 1 && g.x.e.indexOf(u[0]) < 0) return [g.P(a), g.P(b)]; } }); for (var z = 0; z < 3; z++) { await drag(wr); await p.waitForTimeout(z ? 300 : 60); if (!z) await shot('6点のまちがい'); } await shot('7点のてがかり'); if (await p.evaluate(function () { return Object.keys(__yubi.got).length; })) ng(size, 'まちがった線が残る');
  await p.setViewportSize({ width: h, height: w }); await p.waitForTimeout(400); if (h >= 360) await fit('向きを変える'); await solve(); if (!await p.locator('.yb.ok').count()) ng(size, '向きを変えると解けない'); await p.setViewportSize({ width: w, height: h }); await p.click('#bk'); await p.waitForSelector('#fd');
  // 迷路：かべはこえない・足あと
  await enter('meiro', 2); await p.click('#ag'); await ready(); await drag(await p.evaluate(function () { var g = __yubi; return [g.P(g.x.s), g.P(g.x.g)]; })); if (await p.locator('.yb.ok').count() && await p.evaluate(function () { return __yubi.x.len; }) > 8) ng(size, 'かべをこえた'); await p.evaluate(function () { __yubi.when = 0; }); await p.waitForTimeout(1300); await shot('8足あと'); if (!await p.locator('.yb svg text').filter({ hasText: '👣' }).count()) ng(size, '足あとが出ない'); await p.click('#bk'); await p.waitForSelector('#fd');
  if (!await p.evaluate(function () { return __said.length; })) ng(size, '声が出ない');
  // 1問だけ（せまい箱）
  for (var ok1 of ['ten', 'musubi', 'meiro', 'suji']) for (var l1 of [0, 2, 5]) {
    await p.evaluate(function (a) { var b = document.getElementById('one') || document.createElement('div'); b.id = 'one'; b.style.cssText = 'position:fixed;left:8px;top:8px;width:320px;height:300px;display:flex;flex-direction:column;gap:6px;background:#cde;z-index:99'; document.body.appendChild(b); window.__one = 'まだ'; __yubi = null; Yubi.one({ box: b, kind: a[0], lv: a[1], speak: true, sound: function () {}, me: 'img/kid/k001_1_joy.webp' }).then(function (v) { __one = v; }); }, [ok1, l1]);
    await ready(); await p.waitForTimeout(60); await shot('9' + ok1 + l1); var ot = await p.evaluate(function () { var B = document.getElementById('one').getBoundingClientRect(); return [].filter.call(document.querySelectorAll('#one *:not(.ybp)'), function (e) { var r = e.getBoundingClientRect(); return r.right > B.right + 1 || r.bottom > B.bottom + 1 || r.left < B.left - 1; }).length; }); if (ot) ng(size, ok1 + l1, '1問の箱から出る', ot);
    await solve(); await p.waitForFunction(function () { return __one !== 'まだ'; }).catch(function () {}); if (await p.evaluate(function () { return __one; }) !== true) { ng(size, ok1 + l1, '1問が終わらない'); await shot('NG1' + ok1); }
  }
  await p.evaluate(function () { var b = document.getElementById('one'); __one = 'まだ'; var q = Yubi.one({ box: b, kind: 'ten', lv: 1, speak: true, sound: function () {} }); q.then(function (v) { __one = v; }); q.stop(); }); await p.waitForTimeout(100); if (await p.evaluate(function () { return __one; }) !== null) ng(size, '1問をやめても null にならない'); await p.evaluate(function () { document.getElementById('one').remove(); });
  // 取り込みページから
  await p.evaluate(async function () { var s = await GameSave.load(); delete s.ow; await GameSave.put(s); location.hash = '#asobi=ten&lv=4'; }); await p.reload(); await p.waitForSelector('#ag'); await p.click('#bk'); await p.waitForSelector('#fd'); if (await p.evaluate(function () { return location.hash; })) ng(size, 'アドレスに残る');
  await cx.close();
}
srv.listen(0, async function () { var br = await pw.chromium.launch(); try { for (var z of SIZE) await run(br, z); } catch (e) { ng(e.message.slice(0, 700)); } await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK ' + SIZE.join(' ')); process.exit(bad ? 1 : 0); });
