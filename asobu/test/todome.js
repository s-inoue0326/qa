// PLAYWRIGHT=… node asobu/test/todome.js <qaフォルダ> <写真の出力先> … 宿題を全部解き終わった（太陽神が「からっぽ！」）後も、戦いが「いけー！」で止まらないか（2026-12-28「バグでしょうか」の点検）。
// 紙の問題が1〜2問だけの日に、わざと外し続けて解き終える。前の版は、次の「とどめだ！」の番で止まっていた。もう1つは、戦いの途中でプログラムが失敗しても地図へもどるか
require('./tobasu.js');   // 始まりの物語は、全部とばす
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_todome'; fs.mkdirSync(OUT, { recursive: true });
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }, D = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), N = D.slice(2).replace(/-/g, '');
let ng = 0; const is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) ng++; console.log(ok ? 'ok' : 'NG', n, ok ? '' : JSON.stringify(a) + ' ← ' + JSON.stringify(b)); };
const sv = http.createServer((q, r) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TY[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
sv.once('listening', async () => {
  const u = 'http://127.0.0.1:' + sv.address().port + '/asobu/', br = await chromium.launch();
  const part = async (n, cnt, vp, brk) => {
    const PK = { id: 't' + N + '0000aa', d: D, g: 2, t: 'たし算', q: [...Array(cnt)].map((_, i) => [i + 11 + ' ＋ 4 は？', String(i + 15), String(i + 14), String(i + 25), 'たす。']) };
    const cx = await br.newContext({ viewport: vp, hasTouch: true, timezoneId: 'Asia/Tokyo' }), p = await cx.newPage(); p.setDefaultTimeout(15000); if (!brk) p.on('console', m => { if (m.type() === 'error' && /といていない|もんだい/.test(m.text())) { ng++; console.log('NG', n, m.text().slice(0, 120)); } });
    await cx.route('https://raw.githubusercontent.com/**', r => r.fulfill({ json: { v: 1, packs: [PK] }, headers: { 'Access-Control-Allow-Origin': '*' } }));
    try {
      await p.goto(u); await p.waitForSelector('#go', { state: 'attached' }); await p.waitForTimeout(1500);
      await p.evaluate(async () => { const j = f => fetch(f).then(r => r.json()), C = GameCore.make(await j('data/rules.json'), GameRules, await j('data/town.json'), QuizKyouka), v = C.newSave(5); v.hero.name = 'アオ'; v.hero.grade = 2; v.hero.lv = 13; v.friend = 'e25'; v.friends = ['p1', 'e25']; v.clear = 9; v.den = 1; if (C.setAns) C.setAns(v, 'pick'); v.seen = { intro: 1, walk: 1, adv: 1, craft: 1, quiz: 1, type: 1, def: 1 }; v.pack = { g: 2, st: {} }; v.pos = [21, 47]; v.km = { d: '2020-01-01' }; await GameSave.put(v); });
      await p.reload(); await p.waitForTimeout(1500); await p.click('#go'); await p.click('#ag', { timeout: 4000 }).catch(() => {});
      if (brk) await p.evaluate(() => { const f = GameRules.step; let k = 0; GameRules.step = function () { if (++k === 1) throw new Error('わざと失敗'); return f.apply(this, arguments); }; });
      let seen = 0; const L = require('./tatakau.js')(p, (q, l, c) => { const m = /(\d+)\s*＋\s*4/.exec(q), a = m && String(+m[1] + 4), w = l.filter(x => x !== a); return !brk && /もう一度|考えよう|空いて/.test(c.hd) === false && w.length ? w[0] : l.includes(a) ? a : l[0]; });
      const t0 = Date.now(); await L.run(c => { if (/とどめ/.test(c.ot || '') ) seen = 1; return c.end || brk && L.foes && c.fd; }, 100000); is(n + '：最後まで進む', 1, 1); if (!brk) { await p.waitForTimeout(3500); await p.screenshot({ path: path.join(OUT, n + '.png') }); }
    } catch (e) { ng++; console.log('NG', n, String(e.message).slice(0, 420)); await p.screenshot({ path: path.join(OUT, n + '_NG.png') }).catch(() => {}); } await cx.close();
  };
  await Promise.all([part('1問を外し続ける', 1, { width: 1024, height: 650 }), part('2問を外し続ける', 2, { width: 768, height: 954 }), part('スマホ', 1, { width: 390, height: 780 }), part('途中で失敗しても地図へ', 3, { width: 1024, height: 650 }, true)]);
  console.log(ng ? 'NG ' + ng : 'OK'); process.exit(ng ? 1 : 0);
});
