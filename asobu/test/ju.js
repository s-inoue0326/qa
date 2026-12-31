// node asobu/test/ju.js <qaフォルダ> [写真の出力先] … 10の どうじょうを本物の画面で最初から最後まで通す（SIZES=… KIND=home,ho1,ho2,ho3,ok,ng,ta,tang,ta95-18,ta80-37,ta13-9,ta218-9,ch,chng,yame）
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0; if (OUT) fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg' }, C = require('../dojo/ju.js');
function is(k, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('NG', k, JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); } }
for (var t = 0; t < 500; t++) [null, { lv: 3 }, { lv: 4 }].forEach(function (a) { var l = C.list(a); is('1日10問まで', l.length <= C.MAX, true); is('数だけは5問', l.filter(function (x) { return x[1] === 4; }).length, 5); });
is('助けが使える式', [[132, 58], [10, 8], [102, 58], [13, 8], [85, 23], [80, 37], [8, 9]].map(function (x) { return C.can(x[0], x[1]); }), [true, false, false, true, false, true, false]);
for (var a = 0; a < 9; a++) { ['b' + a].concat([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(function (b) { return b > a; }).reduce(function (l, b) { return l.concat(['a' + a + b, 'e' + a + b], a ? ['c' + a + b] : []); }, [])).forEach(function (n) { is('声がある ' + n, fs.existsSync(ROOT + '/asobu/dojo/koe_ju/' + n + '.mp3'), true); }); }
JSON.parse(fs.readFileSync(ROOT + '/asobu/dojo/ju.json')).say.forEach(function (x) { is('声がある ' + x[0], fs.existsSync(ROOT + '/asobu/dojo/koe_ju/' + x[0] + '.mp3'), true); });
for (t = 0; t < 500; t++) [[8], [8, 7, 6], [3, 4, 9, 2]].forEach(function (d) { [{ lv: 3 }, { lv: 4 }].forEach(function (a) { var l = C.list(a, null, d), k = l.filter(function (x) { return x[1] === 4; }).map(function (x) { return x[0]; }); is('続きは残りの分だけ', [k.length, k.filter(function (n) { return d.indexOf(n) >= 0; }).length, new Set(k).size, l.every(function (x) { return x[0] > 1; })], [5 - d.length, 0, 5 - d.length, true]); is('8は必ず', d.indexOf(8) >= 0 || k.indexOf(8) >= 0, true); }); });
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, function (e, b) { if (e) { bad++; console.log('404', q.url); r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MT[path.extname(f)] || 'text/plain' }); r.end(b); }); });
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var br = await pw.chromium.launch({ executablePath: process.env.CHROME || undefined }), url = 'http://127.0.0.1:' + srv.address().port + '/asobu/dojo/ju.html';
  async function one(z, kind) {
    var w = +z.split('x')[0], h = +z.split('x')[1], tag = z + ' ' + kind + ' ', cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await require('./chizu.js')(await cx.newPage()), no = 0; p.setDefaultTimeout(12000);
    p.on('pageerror', function (e) { bad++; console.log('ERR', tag, e.message); }); await p.addInitScript(function () { window.DJT = 60; });
    var look = async function (name) {
      await p.waitForTimeout(420); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_' + kind + '_' + ('0' + no++).slice(-2) + name + '.png' });
      is(tag + name + ' 切れ', await p.evaluate(function () { return [].filter.call((document.querySelector('.juj-pn') || document.querySelector('.juj')).querySelectorAll('button:not(.juj-te1),.juj-ps div,.juj-tk img,.juj-bb,.juj-bb span,.juj-fm,.juj-hn,.juj-cd,.juj-kd div,.juj-fu,.juj-hk,.juj-hs,h1,h2'), function (e) { var r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || !e.matches('.juj-bb,.juj-bb span') && e.scrollWidth > e.clientWidth + 3 || e.scrollHeight > e.clientHeight + 6 && !e.matches('img,h1,h2,.juj-fm,.juj-bb')); }).map(function (e) { return e.tagName + e.className + ':' + e.textContent.slice(0, 14); }); }), []);
      is(tag + name + ' 重なり', await p.evaluate(function () { if (document.querySelector('.juj-pn') || !document.querySelector('.juj-cl')) return []; var L = ['.juj-tp', '.juj-bb', '.juj-fm', '.juj-hr', '.juj-kp', '.juj-hk', '.juj-mk', '.juj-yo', '.juj-te'].map(function (q) { var e = document.querySelector(q); return [q, e && e.getBoundingClientRect()]; }), o = []; for (var i = 0; i < L.length; i++) for (var j = i + 1; j < L.length; j++) { var a = L[i][1], b = L[j][1]; if (a && b && a.width && b.width && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3) o.push(L[i][0] + L[j][0]); } return o; }), []);
    };
    var type = async function (v) { for (var c of String(v)) await p.dispatchEvent('.juj-kp [data-n="' + c + '"]', 'pointerdown'); await p.dispatchEvent('.juj-kp .juj-k:not([disabled])', 'pointerdown'); };
    // いまの画面：何を聞かれているか
    var now = async function () { var x = await p.waitForFunction(function () { if (document.querySelector('.juj-pn')) return { k: 'pn' }; var g = document.querySelector('.juj-ct [data-v=n]'); if (g) return { k: 'n' }; var s = document.querySelector('.juj-bb span'); if (!s) return document.querySelector('.juj-kd') ? { k: 'home' } : null; var f = document.querySelector('.juj-fm').dataset.q || '', m; if (/外へ/.test(s.textContent) && document.querySelector('.juj-st').onclick) return { k: 'dasu', n: +/から (\d)/.exec(s.textContent)[1] }; if (!document.querySelector('.juj-kp')) return null; if ((m = /^(\d)と/.exec(f))) return { k: 'q', z: 10 - m[1], t: 'awase', n: +m[1] }; m = /^(\d+)(.)(\d)/.exec(f); return { k: 'q', n: +m[3], z: m[2] === '＋' ? +m[1] + +m[3] : m[1] - m[3], t: m[2] === '＋' ? 'tasu' : document.querySelector('.juj-mk') ? 'kazu' : document.querySelector('.juj-f') ? 'futa' : document.querySelector('.juj-rd') ? 'miru' : 'nokori' }; }); return x.jsonValue(); };
    var dasu = async function (n, five) { if (five) await p.click('.juj-ct button'); for (var i = five ? 5 : 0; i < n; i++) { await p.waitForTimeout(five ? 30 : 5); await p.dispatchEvent('.juj-mo[data-i="' + i + '"]', 'click'); } };
    await p.goto(kind === 'home' ? url : url + (kind === 'tang' ? '#ta' : /^ta|^ho/.test(kind) ? '#' + kind : /^ch/.test(kind) ? '#ch' : kind === 'yame' ? '#ju4' : '#ju'));
    if (/^ho/.test(kind)) { await p.waitForSelector('.juj-kd'); await look('かいだん'); await cx.close(); return; }
    var seen = {}, x, q = 0, ng = /ng|yame/.test(kind);
    for (var g = 0; g < 90; g++) {
      x = await now(); if (x.k === 'pn' || x.k === 'home') break;
      if (x.k === 'n') { await look('つぎへ'); if (/^ta/.test(kind) && !seen.ka) { seen.ka = 1; await p.evaluate(function () { window.DJT = 1500; }); await p.click('.juj-ct [data-v=n]'); await look('10を もらう'); await p.evaluate(function () { window.DJT = 60; }); continue; } await p.click('.juj-ct [data-v=n]'); continue; }
      if (x.k === 'dasu') { if (!seen.d) await look('出す'); await dasu(x.n, !seen.d && x.n >= 5); if (!seen.d) { seen.d = 1; } await p.waitForSelector('.juj-kp'); continue; }
      is(tag + '答えが先に見えない', await p.textContent('.juj-z'), '？'); is(tag + 'のこりの数の札が残らない', await p.locator('.juj-mo b').count(), 0);
      if (x.t === 'kazu') is(tag + '数だけの時は絵が無い', await p.locator('.juj-mo:visible,.juj-hk').count(), 0);
      if (kind === 'yame') { await look('やめる前'); await type(99); await p.click('.juj-x'); await p.waitForSelector('.juj-kd'); is(tag + '記録が残る', await p.evaluate(function () { return window.__r.stop && window.__r.log.length === 1; }), true); break; }
      var key = x.t + (ng ? '_' + (seen['c' + x.t + x.n] || 0) : ''); if (!seen[key]) { seen[key] = 1; await look(key); }
      var c = seen['c' + x.t + x.n] = (seen['c' + x.t + x.n] || 0) + 1, wrong = kind === 'chng' && x.t === 'kazu' && x.n === 8 || kind === 'ng' && (x.t === 'kazu' && x.n === 8 || x.t === 'futa' && x.n === 8 || x.t === 'miru' && x.n === 8 || x.t === 'nokori' && x.n === 8 && c === 2 || x.t === 'awase' && c === 1) || kind === 'tang' && (x.t !== 'nokori');
      if (kind === 'tang' && x.t === 'tasu') wrong = c === 1;
      if (!wrong && !seen.ok && x.t !== 'awase') await p.evaluate(function () { window.DJT = 1300; });
      if (wrong && x.t === 'miru' && c === 1) { await p.click('.juj-h'); } else await type(wrong ? 12 : x.z);
      if (!wrong && !seen.ok && x.t !== 'awase') { seen.ok = 1; await p.waitForFunction(function () { return /せいかい/.test(document.querySelector('.juj-hn').textContent); }).catch(function () {}); await look('せいかい'); await p.evaluate(function () { window.DJT = 60; }); }
      await p.waitForSelector('.juj-kp', { state: 'detached' }).catch(function () {}); q++;
    }
    if (/^ch/.test(kind)) { await look('おわり'); is(tag + 'おぼえていたか', /おぼえて いたね/.test(await p.textContent('.juj-pn')), kind === 'ch'); await p.click('.juj-pn button'); await p.waitForSelector('.juj-kd'); is(tag + '3問だけ', await p.evaluate(function () { return [window.__r.clear, window.__r.solo + window.__r.help]; }), [kind === 'ch', 3]); }
    if (kind === 'ok' || kind === 'ng') { await look('おわり'); is(tag + '合格か', /できた！/.test(await p.textContent('.juj-pn')), kind === 'ok'); await p.click('.juj-pn button'); await p.waitForSelector('.juj-kd'); await look('かいだん'); is(tag + '1人でできた数', await p.evaluate(function () { return window.__r.log.filter(function (e) { return e.solo && e.lv === 4; }).length; }), kind === 'ok' ? 5 : 4); }
    if (/^ta/.test(kind)) is(tag + '筆算へもどる', await p.evaluate(function () { return window.__r.ok; }), true);
    await cx.close();
  }
  var job = []; (process.env.SIZES || '810x1010,1010x810,390x760,844x340').split(',').forEach(function (z) { (process.env.KIND || 'home,ho1,ho2,ho3,ok,ng,ta,tang,ta95-18,ta80-37,ta13-9,ta218-9,ch,chng,yame').split(',').forEach(function (k) { job.push([z, k]); }); });
  await Promise.all([0, 1, 2, 3, 4, 5].map(async function () { for (var j; (j = job.shift());) await one.apply(null, j).catch(function (e) { bad++; console.log('NG 止まった', j.join(' '), e.message.split('\n')[0]); }); }));
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : '10の どうじょう OK'); process.exit(bad ? 1 : 0);
})();
