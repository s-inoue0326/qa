// 伝説のビートの「みんなで いっしょに」：本当の画面を 2〜4人の指で たたく。node asobu/test/beat_minna.js . [写真の置き場]   N=2,3,4 M=0〜4（場所） VP=1024x670 S=1（5・6さい）
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], VP = (process.env.VP || '1024x670').split('x').map(Number), SM = process.env.S ? '&s=1' : '';
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const sv = http.createServer((q, r) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TY[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : b); }); }).listen(0);
let ng = 0; const is = (n, ok, m) => { if (!ok) ng++; console.log(ok ? 'ok' : 'NG', n, m == null ? '' : m); };
sv.once('listening', async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const N of (process.env.N || '3').split(',').map(Number)) for (const M of (process.env.M || '0').split(',').map(Number)) {
    const t = N + '人 場所' + M, p = await br.newPage({ viewport: { width: VP[0], height: VP[1] }, hasTouch: true }), err = [], shot = n => OUT ? p.screenshot({ path: OUT + '/bm_' + VP[0] + '_' + N + '_' + M + '_' + n + '.png' }) : 0; p.setDefaultTimeout(60000); p.on('pageerror', e => err.push(e.message));
    try {
      await p.addInitScript(() => localStorage.setItem('densetsu', JSON.stringify({ beat: 1 }))); await p.goto('http://127.0.0.1:' + sv.address().port + '/asobu/mini/index.html?g=2' + SM); await p.waitForSelector('.mi-hub'); await p.waitForTimeout(1500);
      await p.evaluate(() => { Mini.now.opt.pay = null; Mini.now.tobira('beat'); }); await p.waitForTimeout(400); await p.click('[data-g=beat]');
      for (let i = 0; i < 60 && !(await p.$('.mi-ov [data-k=n]')); i++) { await p.waitForTimeout(500); await p.evaluate(() => { const b = document.querySelector('.mi-ov .an .go, .mi-ov [data-yaru], .mi-ov .go'); if (b && !document.querySelector('[data-k=n]')) b.click(); }); }
      await p.waitForTimeout(400); is(t + ' 1人なら あそびかたの行は無い', await p.evaluate(() => document.querySelector('[data-r=mo]').hidden)); await p.click('[data-k=n][data-v="' + N + '"]'); is(t + ' 2人からは 出る', await p.evaluate(() => !document.querySelector('[data-r=mo]').hidden && document.querySelector('[data-k=mo].on').dataset.v === 'kyo')); await shot('menu');
      await p.click('.mi-ov .go'); await p.waitForSelector('.mi-ov [data-m="' + M + '"]'); await p.waitForTimeout(400); await p.click('.mi-ov [data-m="' + M + '"]');
      for (let i = 0; i < 80 && await p.evaluate(() => Mini.now.G.mode() !== 'play'); i++) { await p.waitForTimeout(500); await p.evaluate(() => { const b = document.querySelector('.mi-ov .go'); if (b) b.click(); }); }
      const g = await p.evaluate(() => { const G = Mini.now.G; return { mi: G.mi, n: G.core.P && G.core.P.length }; }); is(t + ' 協力で始まる', g.mi && g.n === N);
      // 太鼓が 自分の縦のくぎりの中に 見えている
      const q = await p.evaluate(n => Array.from({ length: n }, (_, i) => Mini.now.G.padPx(i).map(Math.round)), N); is(t + ' 太鼓の場所', q.every((x, i) => Math.abs(x[0] - VP[0] * (i + 0.5) / N) < VP[0] * 0.05 && x[1] > VP[1] * 0.5 && x[1] < VP[1]), JSON.stringify(q));
      // 1つ目からは指で：当たる時こくに、全員が 自分の所をさわる（2人目は 半分だけ、さいごの人は さわらない）
      await p.evaluate(n => { const M = Mini.now, G = M.G, cv = document.querySelector('.mi canvas'), done = {}; window.BM = setInterval(() => { if (G.mode() !== 'play' || !G.core) return; G.core.hits.forEach((h, k) => { if (h.k === 'tomaru') return; for (let i = 0; i < n; i++) { if (done[k + '_' + i] || G.T < h.t - 0.02) continue; done[k + '_' + i] = 1; if (G.T > h.t + 0.15 || i === n - 1 && n > 2 || i === 1 && n > 2 && k % 2) continue; cv.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 10 + i, clientX: innerWidth * (i + 0.5) / n, clientY: innerHeight * 0.85 })); } }); }, 8); }, N);
      const until = (f, s) => p.waitForFunction(f, null, { timeout: (s || 90) * 1000, polling: 60 });
      await until(() => Mini.now.G.core.hits.filter(h => h.k !== 'tomaru')[2].t - Mini.now.G.T < 0.5); await shot('a'); await until(() => document.querySelector('.ry-j.p') || Mini.now.G.mode() !== 'play'); await shot('b');
      if (!M) { const T0 = await p.evaluate(() => Mini.now.G.T); await p.evaluate(() => { Mini.now.G.pause(true); Mini.now.G.pause(false); }); is(t + ' 止めたら 4拍もどる', await p.evaluate(() => Mini.now.G.T) < T0 - 0.8); }
      await until(() => Mini.now.G.mode() !== 'play'); const r = await p.evaluate(() => { const c = Mini.now.G.core, r = c.sum(); return { rate: r.rate, soro: r.soro, off: c.P.map(x => x.off), rest: c.hits.filter(h => h.by.some(v => !v)).length }; });
      is(t + ' さいごまで', r.rest === 0 && r.soro > 3, JSON.stringify(r)); is(t + ' さわらない人は 数から外れる', N < 3 || r.off[N - 1]); is(t + ' 1人ずつの点を 出さない', await p.evaluate(() => !document.querySelector('.pt-s')));
      await p.waitForSelector('.bw-res'); await p.waitForTimeout(500); await shot('fin'); is(t + ' 結果は 全員で1つ', await p.evaluate(() => document.querySelectorAll('.bw-res>div').length) === 1, await p.evaluate(() => document.querySelector('.mi-ov').innerText.replace(/\s+/g, ' ').slice(0, 120)));
    } catch (e) { is(t + ' ' + e.message.slice(0, 200), false); await shot('x'); }
    is(t + ' エラーなし', !err.length, err.join(' / ').slice(0, 300)); await p.close();
  }
  await br.close(); sv.close(); console.log(ng ? 'NG ' + ng : 'OK'); process.exitCode = ng ? 1 : 0;
});
