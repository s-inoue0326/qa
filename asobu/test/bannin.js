// 宝の番人の点検。node test/bannin.js <qa の場所>  環境：SIZES・OUT・KIND=ok（続きから入って なかまになるまで）,ng（ぜんぶ まちがえる）,quit（会ってすぐ すすむ・わざの前で すすむ・とちゅうで やめる）
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || '.'), OUT = process.env.OUT || '/tmp/bn', KINDS = (process.env.KIND || 'ok,ng,quit,dbl').split(','), SZ = (process.env.SIZES || '810x1010,1080x740,390x664,844x390,360x640,667x375').split(',');
fs.mkdirSync(OUT, { recursive: true }); const T = { html: 'text/html', js: 'text/javascript', json: 'application/json', mp3: 'audio/mpeg', webp: 'image/webp' };
const sv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(d); }); }).listen(0);
(async () => {
  const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); let bad = 0; const ng = m => { bad++; console.log('NG', m); };
  for (const z of SZ) for (const kind of KINDS) {
    const [w, h] = z.split('x').map(Number), p = await br.newPage({ viewport: { width: w, height: h }, hasTouch: true }), id = z + '_' + kind; let n = 0; await p.addInitScript(() => { window.SGG = 0; });
    p.on('pageerror', e => ng(id + ' ' + e)); p.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) ng(id + ' ' + r.status() + ' ' + r.url()); });
    const shot = async t => { await p.screenshot({ path: OUT + '/' + id + '_' + String(++n).padStart(2, '0') + '_' + t + '.png' });
      const o = await p.evaluate(() => { const l = []; document.querySelectorAll('.sg:not([hidden]) button,.sg0 h2,.sg0 p').forEach(e => { const top = document.querySelector('.sg0'); if (top && !top.contains(e)) return; const r = e.getBoundingClientRect(); if (!r.width) return; if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) l.push('はみ出し ' + e.textContent); if (e.tagName === 'BUTTON' && (e.scrollWidth > e.clientWidth + 2 || e.disabled || r.height < 43)) l.push('ボタン ' + e.textContent + ' ' + r.height); }); return l; }); o.forEach(x => ng(id + ' ' + t + ' ' + x)); };
    const G = v => p.click('.sg:not([hidden]) .sgk [data-g="' + v + '"]', { timeout: 15000 }), C = v => p.click('.sg0 [data-g="' + v + '"]'), done = async () => { await p.waitForFunction(() => window.__r, null, { timeout: 15000 }); const r = await p.evaluate(() => { const r = window.__r; window.__r = null; return r; }); return r; };
    const ready = v => p.waitForSelector('.bn:not([hidden]) .sgk [data-g="' + (v || 'a') + '"]', { timeout: 20000 }), wall = async k => { const v = await p.evaluate(() => BN_.wall()); if (v !== k) ng(id + ' バリア ' + v + '≠' + k); };
    const ans = () => p.evaluate(() => { const t = document.querySelector('.sge').cloneNode(true); t.querySelectorAll('em').forEach(e => e.remove()); const m = t.textContent.match(/(\d\d) − (\d)/); return m[1] - m[2]; });
    const st = () => p.evaluate(() => { const s = window.SG_ && document.querySelector('.sgb') && SG_.st(); return s && { m: s.mode, op: s.op }; });
    const tap = async kind => { const c = await p.evaluate(k => { const l = [...document.querySelectorAll('.sgb>svg .c')].filter(e => e.style.display !== 'none' && e.g == null && !e.cn && e.kind === k), e = l[l.length - 1]; if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, kind); if (!c) return 0; await p.mouse.click(c[0], c[1]); await p.waitForTimeout(40); return 1; };
    const hands = async m => { for (let i = 0; i < 40; i++) { const s = await st(); if (!s || s.m !== m) { if (i) return; await p.waitForTimeout(150); continue; } if (m === 'give') { if (!(await tap('c'))) { await p.waitForTimeout(350); await tap('b'); await p.waitForTimeout(750); } } else if (!(await tap('b'))) await tap('c'); } };
    const stone = async (k, wrong) => {
      await p.waitForSelector('.sgb'); await p.waitForTimeout(350); if (k === 1) await hands('give');
      for (let i = 0; i < 5; i++) { await p.waitForFunction(() => !document.querySelector('.sgb') || document.querySelector('.sgk .a') || (document.querySelector('.sgp') && document.querySelector('.sge u').textContent.trim() === ''), null, { timeout: 15000 }); if (!(await p.$('.sgb'))) return; const z0 = await ans();
        if (k === 3) { for (const c of String(wrong ? z0 - 1 || 1 : z0)) await p.click('.sgp [data-n="' + c + '"]'); await p.click('.sgp [data-n=k]'); } else await p.click('.sgk .a' + (wrong ? ':not([data-n="' + z0 + '"])' : '[data-n="' + z0 + '"]'));
        await p.waitForTimeout(150); if (wrong) { if (k > 1) { await hands('give'); await p.waitForTimeout(600); } await hands('count'); } await p.waitForTimeout(300); } };
    const start = async () => { await p.click('#g'); await p.waitForTimeout(500); await shot('あらわれた'); };
    await p.goto('http://localhost:' + sv.address().port + '/asobu/jugyou/bannin.html'); await start(); await ready();
    if (kind === 'quit') {
      await G(0); let r = await done(); if (r.at) ng(id + ' すすむ'); await start(); await G('a'); await p.waitForTimeout(450); await shot('きかない'); await p.waitForSelector('.sg0.in'); await C(0); r = await done(); if (r.at) ng(id + ' すすむ2');
      await start(); await G('a'); await C(1); await p.waitForSelector('[data-x]'); await p.click('[data-x]'); await C(1); await p.waitForTimeout(500); await shot('やめた'); r = await done(); if (r.at) ng(id + ' やめる'); await p.close(); console.log(id, 'おわり'); continue;
    }
    if (kind === 'dbl') {   // 2度押し・連打が次の画面へ届かないか、うつ前に閉じても ごほうびが残るか、向きを変えても進むか
      await p.evaluate(() => { window.SGG = 500; }); const spam = async s => { const b = await p.locator(s).first().boundingBox(); for (let i = 0; i < 5; i++) { await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await p.waitForTimeout(90); } };
      await p.waitForTimeout(600); await G('a'); await p.waitForSelector('.sg0.in'); await p.waitForTimeout(600); await spam('.sg0 .go'); await stone(1); await ready(); await p.reload(); await start(); await ready(); await wall(3); await p.evaluate(() => { window.SGG = 500; }); await p.waitForTimeout(600); await spam('.sgk [data-g=a]'); await ready('0'); if (await p.$('.sgb')) ng(id + ' 連打で石2へ'); await wall(2);
      await p.setViewportSize({ width: h, height: w }); await p.waitForTimeout(700); await shot('向き'); await spam('.bn .sgk [data-g=a]'); await p.waitForTimeout(300); const s = await p.evaluate(() => [...document.querySelectorAll('.sgk .a')].length); if (s !== 4 || await p.evaluate(() => document.querySelector('.sge u').textContent.trim())) ng(id + ' 連打で答えた'); await p.close(); console.log(id, 'おわり'); continue;
    }
    const wrong = kind === 'ng'; await G('a'); await p.waitForTimeout(420); await shot('きかない'); await p.waitForSelector('.sg0.in'); await p.waitForTimeout(2300); await shot('わざ'); await C(1); await p.waitForTimeout(400); await shot('石1'); await stone(1, wrong);
    await ready(); await wall(3); await shot('うてる'); await G('a'); await p.waitForTimeout(1350); await shot('うつ'); await p.waitForTimeout(500); await shot('われる'); await ready(); await wall(2); await shot('1まい');
    if (!wrong) { await G(0); const r = await done(); if (r.at !== 1) ng(id + ' at1'); await start(); await ready(); await wall(2); await shot('つづきから'); }
    await G('a'); await stone(2, wrong); await ready(); await G('a'); await ready(); await wall(1); await shot('2まい'); await G('a'); await stone(3, wrong);
    if (wrong) { await p.waitForTimeout(500); await shot('ここまで'); const r = await done(); if (r.at !== 2 || r.clear) ng(id + ' 結果 ' + JSON.stringify(r)); await start(); await ready(); await wall(1); } else {
      await ready(); await G('a'); await p.waitForTimeout(2600); await shot('10れんぱつ'); await p.waitForTimeout(1300); await shot('ぜんぶ'); await ready('0'); await shot('なかま'); await G(0); const r = await done(); if (!r.clear || r.at !== 3) ng(id + ' 結果 ' + JSON.stringify(r)); }
    console.log(id, 'おわり'); await p.close();
  }
  await br.close(); sv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
