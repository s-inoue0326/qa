// 洞窟の入口のそば（2マス以内）では敵が出ず、はなれた所では出るか（12-30 入口のすぐ前で敵につかまった件）。node asobu/test/iriguchi_teki.js [qaフォルダ]
require('./wakaru.js');
const fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.');
const MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' }; let bad = 0;
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
(async () => {
  await new Promise(ok => srv.listen(0, ok)); const br = await pw.chromium.launch();
  for (const [n, pos, dirs, want] of [['入口のそば', [27, 45], ['right', 'left'], false], ['はなれた所', [25, 47], ['left', 'right'], true]]) {
    const cx = await br.newContext({ viewport: { width: 1024, height: 700 }, hasTouch: true }), p = await cx.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', e => { bad++; console.log('ERR', e.message); }); await require('./play.js')(p);
    await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/'); await p.waitForSelector('#go');
    await p.evaluate(async pos => {
      const j = f => fetch('data/' + f).then(r => r.json()), R = await j('rules.json'), A = await j('town.json'), C = GameCore.make(R, GameRules, A, QuizKyouka), s = C.newSave(5);
      s.hero.name = 'アオ'; s.friend = 'p4'; s.friends = ['p4']; s.clear = 3; s.hero.lv = 18; s.sk = 0, s.pos = pos; C.osusume(s, 'g3', false, Chiisai); s.den = 1; Object.keys(A.story).forEach(k => { s.seen[k] = 1; }); s.seen.n1 = s.seen.intro = 1; await GameSave.put(s);
    }, pos);
    await p.reload(); await p.waitForSelector('#go'); await p.click('#go'); await p.waitForFunction(() => window.Walk && Walk.now && document.querySelector('.fld')); await p.waitForTimeout(1200);
    const r = await p.evaluate(async d => { let i = 0, m = 0; const a = Walk.now.pos().join(), W = Walk.now; for (; i < 90 && !document.querySelector('.arena') && Walk.now === W; i++) { Clock.active += 5; const b = W.pos().join(); W.press(d[i % 2]); await new Promise(z => setTimeout(z, 60)); W.release(d[i % 2]); await new Promise(z => setTimeout(z, 200)); if (W.pos().join() !== b) m++; } await new Promise(z => setTimeout(z, 2500)); return { m, teki: !!document.querySelector('.arena') }; }, dirs);
    const ok = r.teki === want && (want || r.m > 60); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', n, JSON.stringify(r)); await cx.close();
  }
  console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('とまった', String(e.stack).slice(0, 500)); process.exit(1); });
