// ひらがなの授業（moji.js）の点検。node asobu/test/moji.js <qa の場所>  環境：SIZES・OUT・KIND=ok（3まい→木→3日後→2週間後）,ng（1つずつ まちがえながら。「みる」を使った言葉は数えない）,push（でたらめに押す・ぐちゃぐちゃに書く。から は1まいも割れない）
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || '.'), OUT = process.env.OUT || '/tmp/mj', KINDS = (process.env.KIND || 'ok,ng,push').split(','), SZ = (process.env.SIZES || '810x1010,1080x740,412x770,844x390,360x640').split(',');
fs.mkdirSync(OUT, { recursive: true }); const T = { html: 'text/html', js: 'text/javascript', json: 'application/json', mp3: 'audio/mpeg', webp: 'image/webp' };
const sv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(d); }); }).listen(0);
const KU = [[61, 15], [50, 36], [38, 52], [50, 73], [62, 94]], HE = [[15, 50], [40, 34], [65, 53], [94, 76]];
(async () => {
  const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); let bad = 0; const ng = m => { bad++; console.log('NG', m); };
  await Promise.all(SZ.flatMap(z => KINDS.map(kind => (async () => {
    const [w, h] = z.split('x').map(Number), p = await br.newPage({ viewport: { width: w, height: h } }), id = z + '_' + kind; let n = 0; p.setDefaultTimeout(25000); await p.addInitScript(() => { window.SGG = 0; window.SGT = 200; });
    p.on('pageerror', e => ng(id + ' ' + e)); p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) ng(id + ' ' + m.text().slice(0, 200)); }); p.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) ng(id + ' ' + r.status() + ' ' + r.url()); });
    const shot = async t => { await p.screenshot({ path: OUT + '/' + id + '_' + String(++n).padStart(2, '0') + '_' + t + '.png' });
      (await p.evaluate(() => { const l = [], c = document.querySelector('.cl'), m = document.querySelector('.mj'); document.querySelectorAll('.sg button,.sgs span,.mj,.kt button,.kt p').forEach(e => { const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === 'hidden') return; if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) l.push('はみ出し ' + e.textContent.slice(0, 12)); if (e.tagName === 'BUTTON' && (r.height < 43 || r.width < 40)) l.push('小さい ' + e.textContent + Math.round(r.width) + 'x' + Math.round(r.height)); if (e.scrollWidth > e.clientWidth + 2 && e.tagName === 'BUTTON') l.push('字が切れる ' + e.textContent); });
        if (m && c && getComputedStyle(m).visibility !== 'hidden') { const a = m.getBoundingClientRect(), b = c.getBoundingClientRect(); if (a.bottom > b.top + 1 && a.right > b.left + 1) l.push('字の紙が下の箱に重なる'); } return l; })).forEach(x => ng(id + ' ' + t + ' ' + x)); };
    const go = async () => { await p.waitForSelector('#s', { state: 'visible' }); await p.click('#g'); }, wall = k => p.waitForFunction(k => HD_.wall() === k, k);
    const next = async t => { await p.waitForSelector('[data-g=n]'); await p.mouse.click(w * .08, h * .3); await p.waitForTimeout(80); if (!await p.$('[data-g=n]')) ng(id + ' さわると進む'); if (t) await shot(t); await p.click('[data-g=n]'); };
    const said = t => p.waitForFunction(t => document.querySelector('.sgt').textContent.includes(t), t);
    const tap = i => p.evaluate(i => document.querySelector('.mj [data-t="' + i + '"]').click(), i);
    // えらぶ画面で、正しい番号
    const right = (emo) => p.evaluate(emo => { const b = [...document.querySelectorAll('.mj .tl button')]; return b.findIndex(x => emo ? x.textContent === emo : x.querySelector('svg.ji path').getAttribute('d').startsWith('M61 15')); }, emo);
    const ready = () => p.waitForFunction(() => { const m = document.querySelector('.mj'); return m && m.onclick && m.querySelector('.tl') && !m.querySelector('.on'); });
    const draw = async l => { const b = await p.evaluate(() => { const r = document.querySelector('.mj .ik').parentNode.querySelector('.pd').getBoundingClientRect(); return [r.left, r.top, r.width / 107]; }), P = q => [b[0] + (q[0] - 1) * b[2], b[1] + (q[1] - 1) * b[2]]; await p.mouse.move(...P(l[0])); await p.mouse.down(); for (const q of l.slice(1)) await p.mouse.move(...P(q), { steps: 6 }); await p.mouse.up(); };
    const pad = () => p.waitForSelector('[data-w=k]');
    const put = async (l, t) => { await pad(); await draw(l); if (t) await shot(t); if (!await p.$('[data-w=k].lit')) ng(id + ' できたが光らない'); await p.click('[data-w=k]'); };
    const tree = async t => { await p.waitForSelector('.kt button', { state: 'visible' }); await p.waitForTimeout(250); await shot(t); await p.click('.kt button'); await p.waitForSelector('#s', { state: 'visible' }); };
    const oto = async e => { await p.waitForFunction(e => { const m = document.querySelector('.mj'); return m && m.onclick && m.textContent.includes(e) && !m.querySelector('.on'); }, e); await tap(await right(e)); };
    const miss = kind === 'ng';
    await p.goto('http://localhost:' + sv.address().port + '/asobu/jugyou/moji.html'); await go(); await p.click('[data-g="1"]');
    if (kind === 'push') {
      for (let i = 0; i < 220; i++) { const r = await p.evaluate(() => { if (document.querySelector('#s').style.display !== 'none') return 'end'; const g = document.querySelector('.sgk [data-g=n]'); if (g) { g.click(); return; } const m = document.querySelector('.mj'); if (m && m.onclick) { const b = [...m.querySelectorAll('.tl button:not(.no)')]; if (b.length) b[0].click(); return; } if (document.querySelector('[data-w=k]')) return 'pad'; }); if (r === 'end') break; if (r === 'pad') { await draw([[20, 20], [90, 30], [20, 60], [90, 90]]); await p.click('[data-w=k]'); } await p.waitForTimeout(90); }
      const r = await p.evaluate(() => [HD_.wall(), HD_.res.at, HD_.res.log.length, HD_.res.help]); console.log(id, 'かべ・回・まちがい・たすけ', r.join()); if (r[1] || r[0] < 2) ng(id + ' でたらめで進んだ'); return p.close(); }
    await next('くちばし');
    for (let i = 0; i < 2 + miss; i++) { await ready(); const k = await right(); if (!i) await shot('さがす'); if (miss && !i) { await tap((k + 1) % 3); await p.waitForTimeout(150); await shot('さがす_ちがう'); } await tap(k); await p.waitForTimeout(60); }
    await said('はじまるのは'); await ready(); if (miss) { await tap(await right('🐱')); await p.waitForTimeout(60); await shot('おと_ちがう'); await ready(); await tap(await right('🐻')); await oto('👟'); await oto('🌰'); } else { await shot('おと'); await tap(await right('🐻')); await oto('👟'); }
    await wall(2); await next('おてほん'); if (miss) { await put(HE, 'なぞる_ちがう'); await put([...KU].reverse(), 'なぞる_さかさ'); if (!/うすい せんの/.test(await p.textContent('.hn'))) ng(id + ' 逆向きの なぞりが通った'); await said('なぞってね'); } await put(KU, 'なぞる'); if (miss) { await said('ちいさい'); await put(HE); } await said('ちいさい'); await put(KU, 'みて書く'); await wall(1);
    const kotoba = async (e, t) => { await p.waitForFunction(e => document.querySelector('.mj').textContent.includes(e) && document.querySelector('[data-w=k]') && !document.querySelector('.mj .st'), e); if (t) await shot(t); };
    await kotoba('🐻', 'ことば'); if (miss) { await p.click('[data-w=m]'); await said('なぞってね'); await put(KU); await kotoba('🐻'); await put(KU); await kotoba('🚗'); await put(KU, 'くるま'); await kotoba('🌰'); await put(KU); } else { await put(KU, 'ことば_かけた'); await said('よめたね'); await shot('よめた'); await kotoba('🚗'); await put(KU, 'くるま'); }
    await said('かいて あるかな'); await ready(); await shot('よむ'); if (miss) { await tap(await right('🐱')); await p.waitForTimeout(60); } await tap(await right('👟')); await wall(0); await tree('木1'); await go(); await tree('木2');
    await go(); await p.click('.kt button'); await pad(); await shot('3日後'); await put(KU); await tree('木3'); await go(); await put(KU, '2週間後'); await tree('木4'); if (await p.evaluate(() => JSON.parse(localStorage.nk_moji1).at) !== 3) ng(id + ' おわらない');
    console.log(id, 'おわり'); await p.close();
  })().catch(e => ng(z + '_' + kind + ' ' + String(e.stack).slice(0, 420))))));
  await br.close(); sv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
