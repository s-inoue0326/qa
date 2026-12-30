// PLAYWRIGHT=… node asobu/test/ichigon.js <qaフォルダ> [写真の出力先] … まちがえた後の一言（おしい！…）が、どんなに長くても、ボタン・問題文・数字のボタンに重ならないか。本物の戦いの箱に、出うる一言を全部（数字ちがいは1つに）入れて調べる。MEMO=1 で、計算メモが開く問題（132 − 58）。SIZES で大きさ
process.env.IN = '1'; require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0, MEMO = process.env.MEMO; if (OUT) fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } if (/js\/ui\.js$/.test(f)) b = String(b).replace('/*END*/', 'window.__t = { save: function () { return s; }, put: save, ky: KY };/*END*/'); r.writeHead(200, { 'Content-Type': MT[path.extname(f)] || 'text/plain' }); r.end(b); }); });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
var D = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10), PK = { v: 1, packs: [{ id: 'p261230z', d: D, g: 2, t: '数の しくみ', q: [MEMO ? ['132 − 58 は？', '74', '86', '84', '一の位から 計算する。'] : ['10が 8こと 1が 3こで、いくつ？', '83', '38', '11', '10が 8こで 80。']] }] };
var NOTES = (function () {
  var Z = require('../js/zu.js'), N = require('../js/naoshi.js'), H = require('../js/hint.js'), K = {}, add = function (t) { if (!t) return; var k = t.replace(/\d+/g, '0'); if (!K[k] || K[k].length < t.length) K[k] = t; }, one = function (q, a) { var x = { k: 't1:0', q: q, a: String(a), c: [String(a), String(a + 1), String(a + 10), String(a + 2)] }, h = Z.of(x); if (!h) return; x.c.slice(1).concat(['7', '999']).forEach(function (v) { var m = h.miss(v), b; add(m); try { b = h.ask && h.ask(v) || N.blank(h.y, h, m); } catch (e) { b = null; } if (b) { add(b.m); add(b.n); } }); };
  for (var a = 11; a < 999; a += a < 140 ? 7 : 61) for (var b = 2; b < 990; b += b < 60 ? 9 : 83) { one(a + ' ＋ ' + b + ' は？', a + b); if (a > b) { one(a + ' − ' + b + ' は？', a - b); one('石が ' + a + 'こ あります。' + b + 'こ くばりました。のこりは 何こですか。', a - b); } if (b < 60) one(a + ' × ' + b + ' は？', a * b); }
  ['答えは「□□」。□に入る字は？', '「12345678」ではないよ。もう一度、問題をよく見てみよう。', '「あ□□」の □も 考えて、全部《ぜんぶ》 入れよう。', 'もう一度《いちど》、ゆっくり 計算《けいさん》してみよう。', 'ふくろ 1つに 入っている 物を、指で かぞえよう。'].forEach(add); return Object.keys(K).map(function (k) { return K[k]; });
})();
setTimeout(function () { console.log('時間切れ'); process.exit(2); }, 100000);
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var br = await pw.chromium.launch();
  await Promise.all((process.env.SIZES || '1024x768,768x1024,1080x810,390x844,844x390,667x375').split(',').map(one)); console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); process.exit(bad ? 1 : 0);
  async function one(z) {
    var wh = z.split('x').map(Number), p = await br.newPage({ viewport: { width: wh[0], height: wh[1] }, hasTouch: true }), n = 0; p.setDefaultTimeout(15000); p.on('pageerror', function (e) { bad++; console.log('ERR', z, e.message); });
    await p.route('https://raw.githubusercontent.com/**', function (r) { r.fulfill({ json: PK, headers: { 'Access-Control-Allow-Origin': '*' } }); }); await require('./play.js')(p, false); await p.addInitScript(function () { document.addEventListener('DOMContentLoaded', function () { if (window.Quiz) Quiz.kaite = function () { return null; }; }); });   // 「1つ分」を聞く絵のヒントを見るため、順に聞く形（kotaekaite.js）には替えない
     
    var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/'; await p.goto(url); await p.waitForSelector('#go'); await p.waitForTimeout(800);
    await p.evaluate(function () { var s = __t.save(); s.friend = 'p1'; s.friends = ['p1']; s.hero.name = 'テスト'; s.hero.grade = 2; s.pack = { g: 2, st: {} }; s.clear = 4; s.ended = true; s.told = 0; s.pos = [21, 47]; s.warp = { w1: 1 }; s.seen = { intro: 1, cavein: 1, walk: 1, adv: 1, quiz: 1, def: 1, craft: 1 }; return __t.put(); }); await p.reload(); await p.waitForSelector('#pk'); await p.click('#go'); await p.click('#ag');
    var L = require('./tatakau.js')(p, function (q, l) { return l[0]; });
    var look = async function (k) {
      await p.waitForTimeout(300); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_戦' + ++n + k + '.png' });
      is(z + ' ' + k + ' 切れ・重なりなし', await p.evaluate(function () {
        var c = document.querySelector('.kzp') || document.querySelector('.cmd'), v = [].filter.call(c.querySelectorAll('button,.qz,.qn'), function (e) { return e.getBoundingClientRect().width && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.kzg'); }), B = [];
        v.forEach(function (e, i) { var r = e.getBoundingClientRect(), nm = e.className + ':' + e.textContent.slice(0, 9); if (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1 || r.top < -1 || e.scrollWidth > e.clientWidth + 2) B.push('切れ ' + nm); v.slice(i + 1).forEach(function (f) { if (e.contains(f)) return; var s = f.getBoundingClientRect(); if (Math.min(r.right, s.right) - Math.max(r.left, s.left) > 3 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 3) B.push('重なり ' + nm + '×' + f.className + ':' + f.textContent.slice(0, 9)); }); }); return B;
      }), []);
    };
    var look0 = look; look = async function (k) { await look0(k); is(z + ' ' + k + ' ボタンが さわれる', await require('./ataru.js')(p, '.cmd'), []); };
    await L.run(function (c) { return c.q && c.ky; }); await look('問題');
    var free = function () { return p.waitForFunction(function () { return !document.querySelector('.cmd.hold,.cmd.yom'); }); };
    await free(); await L.key(MEMO ? '86' : '38'); await p.waitForSelector('.cmd [data-b]'); await free(); await notes('小さい問い'); await p.locator('.cmd [data-b="' + (MEMO ? await p.evaluate(function () { return [].map.call(document.querySelectorAll('.cmd [data-b]'), function (b) { return b.dataset.b; }).filter(function (v) { return v === '4' || v === '8'; })[0]; }) : 80) + '"]').tap(); await p.waitForSelector('.cmd [data-y]'); await notes('おしいの後'); if (MEMO) { await p.evaluate(function () { Memo.open(true); }); await p.waitForSelector('.mm.op'); await p.waitForTimeout(500); await notes('おしいの後・メモを開く'); } await p.close();
    async function notes(k) {
      var r = await p.evaluate(function (l) {
        var c = document.querySelector('.cmd'), B = {}, hit = function (a, b) { return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3; };
        var zb = c.querySelector('.zbk'); if (!zb) { zb = document.createElement('button'); zb.className = 'zbk'; zb.textContent = 'あとで'; c.querySelector('.hd').appendChild(zb); }   // ボタンが いちばん多い時（ヒント・教えた・声・あとで）
        l.forEach(function (t) {
          var q = c.querySelector('.qn'); q.className = 'qn'; q.innerHTML = '<span>' + __t.ky(t) + '</span>'; var g = document.createRange(); g.selectNodeContents(q); var R = [].slice.call(g.getClientRects()).filter(function (r) { return r.width; });
          c.querySelectorAll('.hd button,.qz,.q0,.kyp button,.g4 button').forEach(function (e) { var b = e.getBoundingClientRect(); if (!b.width || getComputedStyle(e).visibility === 'hidden') return; if (e.matches('.qz,.q0')) { var h = document.createRange(); h.selectNodeContents(e); if ([].some.call(h.getClientRects(), function (x) { return R.some(function (r) { return hit(r, x); }); })) B['一言×問題文'] = t; } else if (R.some(function (r) { return hit(r, b); })) B['一言×' + e.textContent.slice(0, 6)] = t; if (b.bottom > innerHeight + 1 || b.right > innerWidth + 1 || b.left < -1) B['画面の外 ' + e.textContent.slice(0, 6)] = t; });
          var mk = c.querySelector('.mmk'); if (mk && mk.offsetWidth && R.some(function (r) { return hit(r, mk.getBoundingClientRect()); })) B['一言×メモ'] = t;
          if (R.some(function (r) { return r.right > innerWidth + 1 || r.left < -1; })) B['一言が 画面の外'] = t;
        }); return B;
      }, NOTES); await p.waitForTimeout(300); r = Object.assign(r, await p.evaluate(function () { var m = document.querySelector('.mm.mbar.s:not(.op) [data-m=p]'), h = document.querySelector('.cmd .hd'), B = {}; if (!h.querySelector('.mmk') || !h.querySelector('.mmk').offsetWidth) return B; if (!m) return { 'メモのボタンが 無い': 1 }; m = m.getBoundingClientRect(); [].forEach.call(document.querySelectorAll('.cmd button,.cmd .qz,.cmd .qn'), function (e) { var b = e.getBoundingClientRect(); if (e.matches('.qn')) { var g = document.createRange(); g.selectNodeContents(e); b = g.getBoundingClientRect(); } if (b.width && Math.min(m.right, b.right) - Math.max(m.left, b.left) > 3 && Math.min(m.bottom, b.bottom) - Math.max(m.top, b.top) > 3) B['メモ×' + e.className + e.textContent.slice(0, 6)] = 1; }); return B; })); is(z + ' ' + k + '（一言' + NOTES.length + '通り）', r, {}); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_' + k + '.png' }); var LG = NOTES.slice().sort(function (a, b) { return b.length - a.length; }).slice(0, 4); for (var i = 0; i < LG.length; i++) {
        var yo = await p.evaluate(function (t) { var q = document.querySelector('.cmd .qn'); q.innerHTML = '<span>' + __t.ky(t) + '</span>'; var u = Yomi.units(document.querySelector('.cmd')).map(function (x) { return x.el && x.el.closest && x.el.closest('.qn') ? 'n' : x.el && x.el.closest && x.el.closest('.qz') ? 'q' : ''; }).join(''); return u; }, LG[i]);
        is(z + ' ' + k + ' 問題の次に 一言を読む', /q+n/.test(yo), true); await p.waitForTimeout(150); is(z + ' ' + k + ' さわれる（長い一言 ' + i + '）', await require('./ataru.js')(p, '.cmd'), []);
      }
    }
  }
})().catch(function (e) { console.log('とまった', e.message.slice(0, 900)); process.exit(1); });
