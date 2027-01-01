// PLAYWRIGHT=… node asobu/test/kurai_play.js <qaフォルダ> [写真の出力先] … 位の部屋の大きい絵（kurai.js）。本物の戦いで、まちがえた後に 一の位から自分で開く事、途中で とじると ヒントのボタンで続きから最後まで進める事、切れ・重なり・さわれる事、板＝棒10本の大きさ。SIZES、SIKI=102-58
process.env.IN = '1'; require('./wakaru.js');
var fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], bad = 0; if (OUT) fs.mkdirSync(OUT, { recursive: true });
var MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
var srv = http.createServer(function (q, r) { var f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } if (/js\/ui\.js$/.test(f)) b = String(b).replace('/*END*/', 'window.__t = { save: function () { return s; }, put: save };/*END*/'); r.writeHead(200, { 'Content-Type': MT[path.extname(f)] || 'text/plain' }); r.end(b); }); });
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
var SK = /(\d+)([-+])(\d+)/.exec(process.env.SIKI || '132-58').slice(1); SK = [+SK[0], SK[1], +SK[2]]; var Z = SK[1] === '-' ? SK[0] - SK[2] : SK[0] + SK[2];
var D = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10), PK = { v: 1, packs: [{ id: 'p261230z', d: D, g: 2, t: 'ひき算', q: [[SK[0] + (SK[1] === '-' ? ' − ' : ' ＋ ') + SK[2] + ' は？', String(Z), String(Z + 1), String(Z + 10), '一の位から 計算する。']] }] };
setTimeout(function () { console.log('時間切れ'); process.exit(2); }, 280000);
(async function () {
  await new Promise(function (ok) { srv.listen(0, ok); }); var br = await pw.chromium.launch();
  await Promise.all((process.env.SIZES || '1024x768,768x1024,1080x810,390x844,844x390,667x375').split(',').map(one)); console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); process.exit(bad ? 1 : 0);
  async function one(z) {
    var wh = z.split('x').map(Number), p = await br.newPage({ viewport: { width: wh[0], height: wh[1] }, hasTouch: true, deviceScaleFactor: +process.env.DSF || 1 }), n = 0; p.setDefaultTimeout(15000); p.on('pageerror', function (e) { bad++; console.log('ERR', z, e.message); });
    await p.route('https://raw.githubusercontent.com/**', function (r) { r.fulfill({ json: PK, headers: { 'Access-Control-Allow-Origin': '*' } }); }); await require('./play.js')(p, false); await p.addInitScript(function () { document.addEventListener('DOMContentLoaded', function () { if (window.Quiz) Quiz.kaite = function () { return null; }; }); });   // 「1つ分」を聞く絵のヒントを見るため、順に聞く形（kotaekaite.js）には替えない
     
    var url = 'http://127.0.0.1:' + srv.address().port + '/asobu/'; await p.goto(url); await p.waitForSelector('#go'); await p.waitForTimeout(800);
    await p.evaluate(function () { var s = __t.save(); s.friend = 'p1'; s.friends = ['p1']; s.hero.name = 'テスト'; s.hero.grade = 2; s.pack = { g: 2, st: {} }; s.clear = 4; s.ended = true; s.told = 0; s.pos = [21, 47]; s.warp = { w1: 1 }; s.seen = { intro: 1, cavein: 1, walk: 1, adv: 1, quiz: 1, def: 1, craft: 1 }; return __t.put(); }); await p.reload(); await p.waitForSelector('#pk'); await p.click('#go'); await p.click('#ag');
    var L = require('./tatakau.js')(p, function (q, l) { return l[0]; });
    var K = require('../js/kurai.js'), A = SK, look = async function (k) {
      await p.waitForTimeout(350); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_' + (++n < 10 ? '0' : '') + n + k + '.png' });
      is(z + ' ' + k, await p.evaluate(function () {
        var c = document.querySelector('.kri'), B = [], R = function (e) { return e.getBoundingClientRect(); }; if (!c) return ['絵が 無い'];
        c.querySelectorAll('button,.kwq,.krl,.kd,.ke,.kukt,.kg>*').forEach(function (e) { var r = R(e); if (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1 || r.top < -1) B.push('画面の外 ' + e.className + e.textContent.slice(0, 6)); if (e.matches('button,.kwq') && e.scrollWidth > e.clientWidth + 2) B.push('字が 切れる ' + e.textContent); });
        c.querySelectorAll('.krb').forEach(function (b) { var r = R(b); b.querySelectorAll('.kg>*').forEach(function (e) { var q = R(e), m = e.classList.contains('hik') ? 12 : 3; if (q.left < r.left - m || q.right > r.right + m || q.top < r.top - m || q.bottom > r.bottom + m) B.push('部屋から 出る ' + e.tagName); }); });
        var l = [].slice.call(c.querySelectorAll('button,.krm,.kwq')); l.forEach(function (e, i) { l.slice(i + 1).forEach(function (f) { if (e.contains(f) || f.contains(e)) return; var a = R(e), b = R(f); if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3 && !(e.closest('.krh') && innerHeight < 481)) B.push('重なり ' + e.className + '×' + f.className); }); });
        var em = c.querySelector('em'), u = c.querySelector('u'); if (em && u && Math.abs(em.offsetWidth - u.offsetWidth * 10) > 12) B.push('板が 棒10本で ない ' + em.offsetWidth + '/' + u.offsetWidth); return B;
      }), []); is(z + ' ' + k + ' さわれる', await require('./ataru.js')(p, '.kri'), []);
    }, susumu = async function (S, sawaru) {
      for (var i = 0; i < S.length; i++) { var s = S[i], v = s.t === 'ask' ? (s.a ? 1 : 0) : s.t === 'kazu' || s.t === 'noko' ? s.a : ''; await look(NM[s.i] + s.t); if (s.t === 'ask' && !i) { await p.locator('.kri [data-v="' + (1 - v) + '"]').tap(); await p.waitForTimeout(2300); await look('まちがえた');   // 光って ふくらむ動きが終わってから測る
      } // 絵をさわる：選ぶ番は進まずに ボタンがはずむ。する事が1つの番（とる・送る・借りる）は 進む
        var m0 = await p.evaluate(function () { return document.querySelector('.kwq').textContent; }), e0 = async function (q) { await p.evaluate(function (q) { document.querySelector(q).dispatchEvent(new MouseEvent('click', { bubbles: true })); }, q); };
        if (s.t === 'ask' || s.t === 'kazu' || s.t === 'noko') { await e0('.krr.hot .krn'); is(z + ' ' + NM[s.i] + s.t + ' 絵をさわると ボタンがはずむだけ', await p.evaluate(function (m) { return [!!document.querySelector('.krc.yobu'), document.querySelector('.kwq').textContent === m]; }, m0), [true, true]); }
        else if (sawaru) { await e0('.krr.hot .krb'); await p.waitForTimeout(1500); is(z + ' ' + NM[s.i] + s.t + ' 絵をさわると 進む', await p.evaluate(function (m) { return document.querySelector('.kwq').textContent !== m; }, m0), true); continue; }
        if (s.t === 'kazu' && !kzd[s.i + !!sawaru]) {   // 当てずっぽう：2回まちがえても ボタンは減らず、1つずつ数える形になる（本人 12-31）
          kzd[s.i + !!sawaru] = 1; var hz = async function () { var l = await p.$$eval('.krc [data-v]', function (l) { return l.map(function (e) { return e.dataset.v; }); }); await p.locator('.krc [data-v="' + l.filter(function (x) { return +x !== s.a; })[0] + '"]').tap(); await p.waitForTimeout(1500); return p.locator('.krc [data-v]:not([disabled])').count(); };
          is(z + ' ' + NM[s.i] + ' 1回まちがえても 4つのまま', await hz(), 4); await look('数えよう'); await hz(); if (s.a) { await look('1つずつ'); for (var j = 0; j < s.a; j++) await (j % 2 ? p.locator('.krr.hot .krl') : p.locator('.krc [data-1]')).tap(); is(z + ' 番号が 全部に付く', await p.locator('.hot .krb [data-n]').count(), s.a); await p.waitForTimeout(700); }
          is(z + ' ' + NM[s.i] + ' 0〜9から入れる', await hz(), 10); await look('数え終わり');
        }
        await p.locator('.krc [data-v="' + v + '"]').tap(); await p.waitForTimeout(1800); }
    }, kzd = {}, NM = ['一', '十', '百'], free = function () { return p.waitForFunction(function () { return !document.querySelector('.cmd.hold,.cmd.yom'); }); };
    await L.run(function (c) { return c.q && c.ky; }); await free(); await L.key(String(Z % 10 === 9 ? Z - 1 : Z + 1)); await p.waitForSelector('.kri', { timeout: 4000 }); var S = K.plan.apply(null, A);
    await susumu(S.filter(function (q) { return q.i === 0; })); await p.waitForTimeout(1500); await p.locator('.kri [data-x]').tap(); await p.waitForSelector('.kri', { state: 'detached' }); await free(); if (OUT) await p.screenshot({ path: OUT + '/' + z + '_もどった.png' });
    await p.locator('.cmd .kzbt').tap(); await susumu(S.filter(function (q) { return q.i > 0; }), true); await p.waitForTimeout(1500); await look('できた'); is(z + ' 動いた数字の写しが残らない', await p.locator('.kri .tobu').count(), 0); is(z + ' 濃く見える数字は 答えと同じ（頭の0は うすい）', await p.$$eval('.kans>span:not(.zz) b', function (l) { return l.map(function (e) { return e.textContent; }).join(''); }), String(Z)); is(z + ' 部屋の数が 1つの答えに ならぶ', await p.evaluate(function () { return +[].map.call(document.querySelectorAll('.kans b'), function (e) { return e.textContent; }).join(''); }), Z); await p.locator('.kri [data-e]').tap(); await p.waitForSelector('.kri', { state: 'detached' });
    await free(); await L.key(String(Z)); await p.waitForTimeout(600); is(z + ' 正解になる', await p.evaluate(function () { return !document.querySelector('.cmd .kyp [data-y]:not([disabled])'); }), true); await p.close();
  }
})().catch(function (e) { console.log('とまった', e.message.slice(0, 900)); process.exit(1); });
