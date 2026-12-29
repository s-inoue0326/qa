// 5・6さいのミニゲームも、人数・遊び方・つづきからは小学生と同じ。問題だけは計算の無い段（本人 2026-12-29「かえる内容はあくまで学習内容のみ」）
//   node asobu/test/onaji5.js . [写真の置き場]   G=bowl,golf で選べる。N=4 で人数。VP=844x390
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], NN = process.env.N || '3', VP = (process.env.VP || '1024x670').split('x').map(Number);
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const sv = http.createServer((q, r) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TY[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : b); }); }).listen(0);
let ng = 0; const is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) ng++; console.log(ok ? 'ok' : 'NG', n, ok ? '' : JSON.stringify(a) + ' ← ' + JSON.stringify(b)); };
sv.once('listening', async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const G of (process.env.G || 'bowl,golf,beat,dash,cook,rail,koro,paint,dig,rhythm,picnic').split(',')) {
    const p = await br.newPage({ viewport: { width: VP[0], height: VP[1] }, hasTouch: true }), err = []; p.setDefaultTimeout(40000); p.on('pageerror', e => err.push(e.message));
    try {
      await p.goto('http://127.0.0.1:' + sv.address().port + '/asobu/mini/index.html?s=1'); await p.waitForSelector('.mi-hub'); await p.waitForTimeout(1800);
      await p.evaluate(() => { localStorage.setItem('mini-team', JSON.stringify({ n: 4, t: Date.now(), l: ['', 'b', 'c', 'd'] })); Mini.now.opt.grade = 0; const m = {};   /* 前の人の人数と段が残っていても 聞く・計算の段にならない */ Mini.now.opt.noko = { get: k => m[k], put: (k, f) => { m[k] = JSON.parse(JSON.stringify(f)); }, del: k => { delete m[k]; } }; });
      const see = () => p.evaluate(() => { const o = document.querySelector('.mi-ov'); return { n: !!(o && o.querySelector('[data-k=n]')), toi: !!(o && o.querySelector('[data-r=k]')), go: !!(o && o.querySelector('.go')), men: !!(o && o.querySelector('[data-m="0"]')), play: !!document.querySelector('.mi-ps') && !o && !!Mini.now.st, new: !!(o && o.querySelector('[data-new]')) }; });
      const enter = async stop => { await p.evaluate(g => Mini.now.tobira(g), G); await p.waitForTimeout(400); await p.click('[data-g=' + G + ']'); let had = false; for (let i = 0; i < 40; i++) { await p.waitForTimeout(600); const v = await see(); if (v.new) return 'つづき'; if (v.n && !had) { had = true; is(G + ' いくつとびは出ない', G === 'rhythm' && v.toi, false); await p.click('[data-k=n][data-v="' + NN + '"]'); if (OUT) await p.screenshot({ path: OUT + '/' + G + '_menu.png' }); await p.click('.mi-ov .go'); continue; } if (v.play) return had ? '人数を聞いた' : '聞かない'; await p.evaluate(() => { const w = document.querySelector('.mi-load'); if (w && w.style.display !== 'none') return; const b = document.querySelector('.dnst button') || document.querySelector('.an .go') || document.querySelector('.mi-ov [data-m="0"]') || document.querySelector('.mi-ov .go'); if (b) b.click(); }); } return 'だめ'; };
      is(G + ' 人数を聞く', await enter(), '人数を聞いた'); is(G + ' 人数と段', await p.evaluate(() => { const S = Mini.now.G.S; return [S.n, S.lv + S.l1 + S.l2 + S.l3]; }), [NN, 'kkkk']);
      await p.waitForTimeout(3500); if (OUT) await p.screenshot({ path: OUT + '/' + G + '_play.png' });
      const st0 = await p.evaluate(() => JSON.stringify(Mini.now.st)); await p.click('.mi-bk'); await p.waitForTimeout(500); await p.evaluate(() => { const b = document.querySelector('.mi-ov [data-end]'); if (b) b.click(); }); await p.waitForTimeout(900);
      const c = await enter(); is(G + ' つづきからが出る', c, 'つづき'); if (c === 'つづき') { await p.evaluate(() => document.querySelector('.mi-ov .go').click()); await p.waitForTimeout(3000); is(G + ' 続きも同じ人数', await p.evaluate(() => [Mini.now.G.S.n, !!document.querySelector('.mi-ps')]), [NN, true]); is(G + ' 続きの中身', G === 'beat' || G === 'rhythm' || (await p.evaluate(() => JSON.stringify(Mini.now.st))) === st0, true); }
    } catch (e) { is(G + ' ' + e.message.slice(0, 160), 0, 1); if (OUT) await p.screenshot({ path: OUT + '/x_' + G + '.png' }); }
    is(G + ' エラーなし', err, []); await p.close();
  }
  await br.close(); sv.close(); console.log(ng ? 'NG ' + ng : 'OK'); process.exitCode = ng ? 1 : 0;
});
