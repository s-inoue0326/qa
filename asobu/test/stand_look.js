// 道に立つ子の見た目と、話しかけた時の名前。node asobu/test/stand_look.js <qaフォルダ> [写真の出力先] [大きさ]
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/asobu_stand'; fs.mkdirSync(OUT, { recursive: true });
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }; let ng = 0;
// その子のそばで、立てるマス（置いた場所が通れないと、出発地点に戻されて同じ写真になる）
const FLD = require(R + '/asobu/data/tochi_kusa.json'), FMAP = require(R + '/asobu/js/field.js').make(FLD), near = id => { const e = FLD.ev.find(x => x.id === id), S = FMAP.solids({ done: () => true, extra: [], hide: () => false, wait: () => false, aim: () => null }), used = FLD.ev.map(x => (x.after || x.at).join()); for (let r = 2; r < 5; r++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const p = [e.after[0] + x, e.after[1] + y]; if (Math.abs(x) + Math.abs(y) === r && !used.includes(p.join()) && FMAP.free(p[0], p[1], S)) return p; } throw new Error('立てる所がない ' + id); };
const sv = http.createServer((q, r) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { if (!e && /js\/ui\.js$/.test(f)) b = String(b).replace('/*END*/', 'window.__t = { map: function () { return FM; }, battle: battle };/*END*/'); r.writeHead(e ? 404 : 200, { 'Content-Type': TY[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
sv.once('listening', async () => {
  const u = 'http://127.0.0.1:' + sv.address().port + '/asobu/', br = await chromium.launch();
  for (const z of (process.argv[4] || '810x1080,390x844').split(',')) for (const won of [0, 1, 2]) {
    const [w, h] = z.split('x').map(Number), cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true, timezoneId: 'Asia/Tokyo' }), p = await require('./chizu.js')(await cx.newPage()); p.setDefaultTimeout(15000); p.on('pageerror', e => { ng++; console.log('NG', z, e.message); });
    try {
      await p.goto(u); await p.waitForSelector('#go', { state: 'attached' }); await p.waitForTimeout(1000);
      for (const [nm, ev] of [['道', 'n1b'], ['森', 'n3c'], ['山', 'n7b']]) {
        const pos = near(ev);
        await p.evaluate(async ([won, pos]) => { if (window.Walk && Walk.now) Walk.now.stop(); const j = f => fetch(f).then(r => r.json()), C = GameCore.make(await j('data/rules.json'), GameRules, await j('data/town.json'), QuizKyouka), v = C.newSave(5); C.setMath(v, 2, 1); C.setKanji(v, 2, 0); C.initSub(v, 2); Object.assign(v.hero, { name: 'アオ', grade: 2, lv: won * 10 + 7, won }); v.friend = 'p1'; v.friends = ['p1']; v.clear = won ? 8 : 7; v.ended = won > 0; v.told = won; v.gate = 0; v.den = 1; v.seen = { intro: 1, walk: 1, adv: 1, craft: 1, quiz: 1, type: 1, def: 1 }; v.warp = { w1: 1, w2: 1, w3: 1, w4: 1 }; v.sk = 0, v.pos = pos; await GameSave.put(v); }, [won, pos]);
        await p.reload(); await p.waitForTimeout(1200); await p.click('#go'); await p.click('#ag', { timeout: 1500 }).catch(() => {}); await p.waitForSelector('.todo'); await p.waitForTimeout(1200); for (let i = 0; i < 8 && await p.locator('.ov').count(); i++) { await p.locator('.ov').last().click({ position: { x: 5, y: 5 }, timeout: 800 }).catch(() => {}); await p.waitForTimeout(250); }
        const at = await p.evaluate(async () => (await GameSave.load()).pos); if (Math.abs(at[0] - pos[0]) + Math.abs(at[1] - pos[1]) > 0) { ng++; console.log('NG', z, nm, '出発地点に戻された', at, pos); }
        await p.screenshot({ path: OUT + '/' + z + '_' + (won + 1) + '章_' + nm + '.jpg', type: 'jpeg', quality: 85 });
        if (nm === '道' && won) { await p.evaluate(ev => { Clock.boost = 12; const e = __t.map().F.ev.filter(x => x.id === ev)[0]; Walk.now.go(e.after[0], e.after[1], e); }, ev); await p.waitForSelector('.ov .talk'); await p.waitForTimeout(500); for (let i = 0; i < 12 && !/もう一度勝負/.test(await p.evaluate(() => { const o = [...document.querySelectorAll('.ov')].pop(); if (!o) return ''; const c = o.cloneNode(true); c.querySelectorAll('rt').forEach(x => x.remove()); return c.textContent; })); i++) { await p.locator('.ov').last().click({ position: { x: 5, y: 5 }, timeout: 800 }).catch(() => {}); await p.waitForTimeout(300); } await p.screenshot({ path: OUT + '/' + z + '_' + (won + 1) + '章_話す.jpg', type: 'jpeg', quality: 85 });
          await p.locator('.ov button', { hasText: '勝負' }).last().click(); await p.waitForSelector('.cmd'); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '/' + z + '_' + (won + 1) + '章_戦い.jpg', type: 'jpeg', quality: 85 }); }
      }
    } catch (e) { ng++; console.log('NG', z, won, String(e.message).slice(0, 300)); await p.screenshot({ path: OUT + '/' + z + '_' + won + '_NG.jpg', type: 'jpeg' }).catch(() => {}); } await cx.close();
  }
  await br.close(); console.log(ng ? 'NG ' + ng : 'OK'); process.exit(ng ? 1 : 0);
});
