// 地図が暗くなったまま、戦いが始まらない事がないか（2027-01-01、中ボスの前で真っ黒のまま何もできなかった）
//   中ボスの全部で（3.1＝3章の2体目） ①戦いの絵が1枚 返事なし ②全部の戦いの絵が返事なし ③始まる前にプログラムが失敗、の3つを起こして、①②は戦いの画面が出る・③は地図へもどる かを見る
// [CH=4] [HOW=失敗] node asobu/test/kuro.js <qaフォルダ>
require('./tobasu.js');   // 始まりの物語は、全部とばす
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), bad = 0, CH = (process.env.CH || '1,2,3,3.1,3.2,4,4.1,4.2,5,5.1,5.2,6,7,8,9,10').split(',').map(Number);
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } if (/js\/ui\.js$/.test(f)) b = String(b).replace('/*END*/', 'window.__t = { save: function () { return s; }, map: function () { return FM; }, core: function () { return C; }, chu: function () { return EV.chu(FM.F.ev.filter(function (x) { return x.kind === "chu"; })[0]); } };/*END*/'); r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
async function one(br, c, how) {
  var k = Math.round(c % 1 * 10), T = c + '章 ' + how; c = Math.floor(c); var er = [], cx = await br.newContext({ viewport: { width: 1080, height: 710 }, hasTouch: true }), p = await cx.newPage(), A = JSON.parse(fs.readFileSync(ROOT + '/asobu/data/town.json', 'utf8')), M0 = (c === 1 ? A.tale.one : A.tale.list[c - 2]), M = k ? M0.mid2[k - 1] : M0.mid, held = 0; p.on('pageerror', function (e) { er.push(e.message); }); p.on('console', function (m) { if (m.type() === 'error') er.push(m.text().slice(0, 200)); });
  try {
    await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/'); await p.waitForSelector('#go');
    await p.evaluate(async function (a) {
      var g = function (f) { return fetch('data/' + f).then(function (r) { return r.json(); }); }, C = GameCore.make(await g('rules.json'), GameRules, await g('town.json'), QuizKyouka), s = C.newSave(77); C.setMath(s, 2, 1); C.setKanji(s, 2, 0); C.initSub(s, 2);
      Object.assign(s.hero, { name: 'アオ', grade: 2, lv: a.c > 1 ? (a.c - 1) * 10 + 2 : 5, won: a.c - 1 }); s.friend = 'p3'; s.friends = ['p3']; s.ten = { pal: 1 }; for (var i = 1; i < 11; i++) s.ten[i] = 1; if (a.c > 1) s.tale = { w: a.c - 1, i: a.after, on: false, n: 0 }; else s.clear = a.after;
      s.seen = { intro: 1, craft: 1, walk: 1, adv: 1, quiz: 1, type: 1, fuse: 1, def: 1, cave: 1, home: 1, shop: 1 }; s.seen['chu' + (a.c - 1) + (a.k ? '_' + a.k : '')] = 1; if (a.k) { s.chu = {}; s.chu[a.c - 1] = a.k; s.hero.lv = (a.c - 1) * 10 + a.lv; } await GameSave.put(s);
    }, { c: c, k: k, lv: M.lv, after: k ? 3 : M.after });
    await p.reload(); await p.click('#go'); await p.waitForSelector('#fd'); await p.waitForFunction(function () { return window.Walk && Walk.now && !document.querySelector('.iris') && __t.core().mid(__t.save()); }); await p.waitForTimeout(600);
    if (how !== '失敗') await p.route(function (u) { u = String(u); return how === '全部' ? /\/(enemy|boy|bg|kid|pet)[^?]*\.webp/.test(u) : u.indexOf(M.art || M.id) >= 0 && /attack|at\./.test(u); }, function () { held++; });
    else await p.evaluate(function () { __t.core().neHit = function () { throw new Error('点検のための失敗'); }; });
    await p.evaluate(function () { document.querySelectorAll('.ov').forEach(function (o) { o.remove(); }); window.__p = __t.chu(); }); var t0 = Date.now(), dark = 0, x;
    while (Date.now() - t0 < 16000) {
      x = await p.evaluate(function () { return { ar: !!document.querySelector('.arena'), ir: !!document.querySelector('.iris'), ov: !!document.querySelector('.ov') }; }); if (x.ir && !dark) dark = Date.now(); if (x.ar || dark && !x.ir) break;
      if (x.ov) { await p.evaluate(function () { var o = [].slice.call(document.querySelectorAll('.ov')).pop(), b = o && [].filter.call(o.querySelectorAll('button'), function (x) { return x.textContent.indexOf('🔊') < 0; })[0]; (b || o).click(); }).catch(function () {}); } await p.waitForTimeout(150);
    }
    var s = dark ? ((Date.now() - dark) / 1000).toFixed(1) + '秒' : '暗くならない';
    if (!dark || how === '失敗' ? !dark || x.ir || x.ar || !await p.waitForSelector('#fd', { timeout: 4000 }).catch(function () { return null; }) : !x.ar) { bad++; console.log('NG', T, '暗いまま', s, JSON.stringify(x), er.join(' | '), await p.evaluate(function () { return document.querySelector('#app, body').innerText.slice(0, 200); })); } else console.log('ok', T, s, '止めた絵', held);
    if (how !== '失敗' && x.ar && !held) { bad++; console.log('NG', T, '絵を止められていない（点検が働いていない）'); }
  } catch (e) { bad++; console.log('NG', T, String(e.stack).slice(0, 400)); } await cx.close();
}
srv.listen(0, async function () { var br = await pw.chromium.launch(), l = []; CH.forEach(function (c) { (process.env.HOW || '1枚,全部,失敗').split(',').forEach(function (h) { l.push([c, h]); }); }); await Promise.all([1, 2, 3, 4].map(async function () { while (l.length) { var x = l.shift(); await one(br, x[0], x[1]); } })); await br.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0); });
