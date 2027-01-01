// PLAYWRIGHT=… node asobu/test/aruku_look.js <qaフォルダ> <出力先> … 歩く時に足が動くか。設定（ふつう・動きを止める・落ち着いて）×向き×歩く／走る×動かし方（十字ボタン・指・キー）。男の子・女の子・ダンジョンも。1コマずつの写真も残す
// 2026-12-27 本人の指摘が2回：「棒立ちのまま動いている」。2回目の原因は「落ち着いて遊べる設定」で足まで止めていたこと。点検は、必ず息子さんと同じ設定でも行う
require('./tobasu.js');   // 始まりの物語は、全部とばす
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_aruku', bad = 0; fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
// 足の絵（主人公の絵の下の方だけを写した時）の傾きを集める
function spy() {
  var P = CanvasRenderingContext2D.prototype, d = P.drawImage; window.__L = [];
  P.drawImage = function (im) { if (arguments.length === 9 && arguments[2] > 200 && this.canvas.id === 'fd') { var m = this.getTransform(); window.__L.push(Math.round(Math.atan2(m.b, Math.abs(m.a)) * 100) / 100); } return d.apply(this, arguments); };
}
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var br = await pw.chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/';
  var J = function (f) { return JSON.parse(fs.readFileSync(ROOT + '/asobu/data/' + f)); }, A = J('town.json'), R = J('rules.json'), C = require(ROOT + '/asobu/js/core.js').make(R, require(ROOT + '/asobu/js/engine.js'), A, require(ROOT + '/asobu/js/kyouka.js'));
  await Promise.all([['ふつう', 'boy', {}, 'w0'], ['動きを止める', 'boy', { still: true }, 'w1'], ['息子さんの設定', 'boy', { still: true, calm: true, low: true, slow: true, wait: true, free: true }, 'w14'], ['女の子', 'girl', { still: true, calm: true }, 'w0']].map(async function (z) {
    var cx = await br.newContext({ viewport: { width: 1024, height: 665 }, hasTouch: true }), p = await cx.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', function (e) { bad++; console.log('ERR', z[0], e.message); }); await p.addInitScript(spy);
    try {
      var s = C.newSave(77); C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2); s.hero.name = 'アオ'; s.hero.kind = z[1]; s.hero.lv = 10; s.hero.w = z[3]; s.friend = 'p3'; s.friends = ['p3']; s.clear = 4; s.pos = [18, 36]; Object.keys(A.story).forEach(function (k) { if (!/^plan_/.test(k)) s.seen[k] = 1; }); s.seen.intro = s.seen.n1 = 1; Object.assign(s.opt, z[2]);
      await p.goto(url); await p.waitForSelector('#go'); await p.evaluate(function (s) { return GameSave.put(s); }, s); await p.reload(); await p.click('#go'); await p.waitForFunction(function () { return window.Walk && Walk.now && document.querySelector('#fd'); }); await p.waitForTimeout(600);
      var got = async function (k, f, n) { await p.evaluate(function () { window.__L = []; }); await f(); var l = await p.evaluate(function () { return window.__L; }), w = l.length ? Math.max.apply(null, l) - Math.min.apply(null, l) : 0; is(z[0] + ' ' + k + '：足が前と後ろへ動く', w > 0.6, true); };
      var hold = function (sel, ms) { return async function () { var b = await p.locator(sel).first().boundingBox(), t = Date.now(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); while (Date.now() - t < ms) { await p.waitForTimeout(60); } await p.mouse.up(); await p.waitForTimeout(400); }; };
      var key = function (k, ms) { return async function () { await p.keyboard.down(k); await p.waitForTimeout(ms); await p.keyboard.up(k); await p.waitForTimeout(400); }; };
      await got('キー右', key('ArrowRight', 900)); await got('キー左', key('ArrowLeft', 900)); await got('キー上', key('ArrowUp', 700)); await got('キー下', key('ArrowDown', 700));
      await got('指', async function () { await p.touchscreen.tap(700, 330); await p.waitForTimeout(1300); }); await got('走る', async function () { await p.evaluate(function () { Walk.now.run(true); }); await key('ArrowLeft', 700)(); await p.evaluate(function () { Walk.now.run(false); }); });
await got('十字ボタン', hold('.pad [data-d=right], [data-d=right]', 900));
      await p.keyboard.down('ArrowRight'); for (var i = 0; i < 6; i++) { await p.screenshot({ path: OUT + '/' + z[0] + '_' + i + '.png', clip: { x: 332, y: 180, width: 360, height: 300 } }); } await p.keyboard.up('ArrowRight');
      await p.waitForTimeout(500); await p.evaluate(function () { window.__L = []; }); await p.waitForTimeout(300); is(z[0] + ' 止まると、足もそろう', await p.evaluate(function () { return window.__L.every(function (x) { return !x; }); }), true);
    } catch (e) { bad++; console.log('NG', z[0], String(e.message).slice(0, 200)); }
    await cx.close();
  }));
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})();
