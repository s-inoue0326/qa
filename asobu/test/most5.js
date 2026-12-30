// 地図の敵との戦い：rules.json の meet.most 問に答えたら、次の攻撃で必ず倒せるか（12-30）。node asobu/test/most5.js [qaフォルダ] [写真の置き場]
require('./wakaru.js');
const fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3];
const MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp' }; let bad = 0;
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
(async () => {
  await new Promise(ok => srv.listen(0, ok)); const br = await pw.chromium.launch(), most = JSON.parse(fs.readFileSync(ROOT + '/asobu/data/rules.json', 'utf8')).meet.most;
  const cx = await br.newContext({ viewport: { width: 768, height: 954 }, hasTouch: true }), p = await cx.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', e => { bad++; console.log('ERR', e.message); }); await require('./play.js')(p);
  const is = (n, v) => { if (!v) bad++; console.log(v ? 'ok' : 'NG', n); }, go = async () => { await p.reload(); await p.waitForSelector('#go'); await p.click('#go'); await p.waitForFunction(() => window.Walk && Walk.now || document.querySelector('.arena')); await p.waitForTimeout(1200); };
  await p.goto('http://127.0.0.1:' + srv.address().port + '/asobu/'); await p.waitForSelector('#go');
  await p.evaluate(async () => {
    const j = f => fetch('data/' + f).then(r => r.json()), R = await j('rules.json'), A = await j('town.json'), C = GameCore.make(R, GameRules, A, QuizKyouka), s = C.newSave(5);
    s.hero.name = 'アオ'; s.friend = 'p4'; s.friends = ['p4']; s.clear = 3; s.hero.lv = 18; s.pos = [25, 47]; C.osusume(s, 'g3', false, Chiisai); s.den = 1; Object.keys(A.story).forEach(k => { s.seen[k] = 1; }); s.seen.n1 = s.seen.intro = 1; await GameSave.put(s);
  });
  await go(); await p.evaluate(async () => { const W = Walk.now; for (let i = 0; i < 90 && !document.querySelector('.arena'); i++) { Clock.active += 5; W.press(i % 2 ? 'right' : 'left'); await new Promise(z => setTimeout(z, 60)); W.release(); await new Promise(z => setTimeout(z, 200)); } }); await p.waitForSelector('.arena'); await p.waitForTimeout(4000);
  const live = f => p.evaluate(f), B = () => live(async () => { const s = await GameSave.load(); return s.live && s.live.B && { qs: s.live.B.qs || 0, hp: s.live.B.enemy.hp }; });
  console.log('はじめ', JSON.stringify(await B())); await p.evaluate(async m => { const s = await GameSave.load(); s.live.B.qs = m - 1; s.live.B.enemy.hp = s.live.B.enemy.s.hp = 9000; await GameSave.put(s); window.onbeforeunload = null; }, most);
  await go(); const pick = async () => { for (let i = 0; i < 40; i++) { const t = await p.evaluate(() => { const q = document.querySelector('.cmd [data-q]'); if (q) return 'q'; if (document.querySelector('.cmd .wz')) return 'w'; const b = [...document.querySelectorAll('.cmd button')].filter(b => b.offsetWidth && !b.disabled && /たたく|攻撃|こうげき|なぐる/.test(b.textContent))[0] || document.querySelector('.cmd [data-m]:not([disabled])'); if (b) { b.click(); return 'm'; } return '-' + document.querySelector('.cmd').textContent.slice(0, 40); }); if (t === 'q' || t === 'w') return t; await p.waitForTimeout(400); } return p.evaluate(() => document.querySelector('.cmd').innerHTML.slice(0, 600)); };
  const a = await pick(); is(most - 1 + '問の時は、まだ問題が出る ' + (a === 'q' ? '' : a), a === 'q');
  await p.evaluate(async m => { const s = await GameSave.load(); s.live.B.qs = m; await GameSave.put(s); }, most); await go(); const b = await pick(); is(most + '問に答えた後は「とどめだ！」 ' + (b === 'w' ? '' : b), b === 'w'); if (OUT) await p.screenshot({ path: OUT + '/most5.jpg', type: 'jpeg', quality: 80 });
  await p.waitForFunction(() => document.querySelector('.cmd #nx'), null, { timeout: 20000 }).then(() => is('HP9000でも、そこで勝てる', true), () => is('そこで勝てる', false)); if (OUT) await p.screenshot({ path: OUT + '/most5_kachi.jpg', type: 'jpeg', quality: 80 });
  console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('とまった', String(e.stack).slice(0, 500)); process.exit(1); });
