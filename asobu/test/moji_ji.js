// ひらがなの授業：1字ずつの授業を、全部の字で通しで試す。node asobu/test/moji_ji.js <qa の場所>
// 環境：JI=しのい・SIZES・OUT・KIND=shiru（始めの2問が 2つとも合う→すぐ書く）,shiranai（1問目でちがう→ふつうの授業）・REAL=1（本当の速さ）
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || '.'), OUT = process.env.OUT || '/tmp/mjj', KINDS = (process.env.KIND || 'shiru,shiranai').split(','), SZ = (process.env.SIZES || '810x1010,412x770').split(','), JI = [...(process.env.JI || 'くしのい')], REAL = !!process.env.REAL;
fs.mkdirSync(OUT, { recursive: true }); const T = { html: 'text/html', js: 'text/javascript', json: 'application/json', mp3: 'audio/mpeg', webp: 'image/webp' };
const K = require(ROOT + '/asobu/js/kanji.js'), B = K.kana(JSON.parse(fs.readFileSync(ROOT + '/asobu/data/kana.json'))).ch;
const sv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(d); }); }).listen(0);
// 画面を見て、する事を1つ返す（つぎへ は その場で押す）
const look = ({ P0, c }) => {
  const g = document.querySelector('.sgk [data-g=n]'), m = document.querySelector('.mj'), k = document.querySelector('.kt button'), txt = (document.querySelector('.sgt') || {}).textContent || '';
  if (k && k.offsetParent) return 'ki'; if (g) { g.click(); return 'つぎへ'; } if (document.querySelector('[data-w=k]')) return 'pad';
  if (!m || !m.onclick || m.querySelector('.on')) return ''; const b = [...m.querySelectorAll('.tl button')]; if (!b.length) return '';
  const ts = /はじめの じは/.test(txt), isJ = !!b[0].querySelector('svg.ji'), J = Moji.JI[c], ok = /なんて/.test(txt) ? [J.yo[0][1]] : J.oto.map(s => s[0][1]);
  return { ts, isJ, txt, i: isJ ? b.findIndex(x => x.querySelector('svg.ji path').getAttribute('d').startsWith(P0)) : b.findIndex(x => ok.includes(x.firstChild.textContent) || (x.querySelector('img') && ok.some(y => y[0] === '*'))) };
};
(async () => {
  const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); let bad = 0; const ng = m => { bad++; console.log('NG', m); };
  const one = async (c, z, kind) => {
    const [w, h] = z.split('x').map(Number), p = await br.newPage({ viewport: { width: w, height: h } }), id = c + '_' + z + '_' + kind, sho = {}, cnt = { ts: 0, pad: 0, nazo: 0 }, W = REAL ? 900 : 60, P0 = 'M' + B[c].s[0][0].join(' '); let n = 0; p.setDefaultTimeout(25000);
    if (!REAL) await p.addInitScript(() => { window.SGG = 0; window.SGT = 200; });
    await p.addInitScript(j => { if (!localStorage.nk_moji1) localStorage.nk_moji1 = JSON.stringify({ at: 0, sub: 0, k: 0, j }); }, 'くしのい'.indexOf(c));
    p.on('pageerror', e => ng(id + ' ' + e)); p.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) ng(id + ' ' + r.status() + ' ' + r.url()); });
    const shot = async t => { await p.screenshot({ path: OUT + '/' + id + '_' + String(++n).padStart(2, '0') + '_' + t + '.png' }); (await p.evaluate(() => [...document.querySelectorAll('.sg button,.mj')].filter(e => { const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).visibility !== 'hidden' && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1); }).map(e => e.textContent.slice(0, 12)))).forEach(x => ng(id + ' ' + t + ' はみ出し ' + x)); };
    const draw = async () => { const b = await p.evaluate(() => { const r = document.querySelector('.mj .ik').parentNode.querySelector('.pd').getBoundingClientRect(); return [r.left, r.top, r.width / 107]; }), Q = q => [b[0] + (q[0] - 1) * b[2], b[1] + (q[1] - 1) * b[2]]; for (const l of B[c].s) { await p.mouse.move(...Q(l[0])); await p.mouse.down(); for (const q of l.slice(1)) await p.mouse.move(...Q(q), { steps: 3 }); await p.mouse.up(); await p.waitForTimeout(30); } };
    await p.goto('http://localhost:' + sv.address().port + '/asobu/jugyou/moji.html'); if (kind === 'shiru') await shot('はじめ'); await p.click('#g'); await p.waitForSelector('[data-g="1"]'); await p.click('[data-g="1"]'); const t0 = Date.now();
    while (Date.now() - t0 < (REAL ? 170 : 50) * 1000) {
      const s = await p.evaluate(look, { P0, c }); if (s === 'ki') break; if (!s || s === 'つぎへ') { await p.waitForTimeout(REAL ? 150 : 40); continue; }
      if (s === 'pad') {
        const [tr, wd] = await p.evaluate(() => { const m = document.querySelector('.mj'); return [!!m.querySelector('.pd ~ .s.u'), m.textContent.replace(/\d/g, '') || '見本']; }); cnt.pad++; if (tr) cnt.nazo++; await p.waitForTimeout(W); await draw();
        const key = tr + wd; if (!sho[key]) { sho[key] = 1; await shot(tr ? 'なぞる' : 'かく'); } if (!await p.$('[data-w=k].lit')) ng(id + ' できたが光らない ' + key); await p.click('[data-w=k]', { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(500); if (sho[key] === 1 && !tr) { sho[key] = 2; await shot('かけた'); } continue; }
      if (s.i < 0) { ng(id + ' 正しい札が無い ' + s.txt); break; } const key = s.txt + s.isJ + (s.ts ? cnt.ts : ''); if (!sho[key]) { sho[key] = 1; await p.waitForTimeout(s.isJ && !s.ts ? 900 : 250); await shot(!s.isJ ? 'えらぶ' : s.ts ? 'ためし' : 'さがす'); }
      await p.waitForTimeout(W); let i = s.i; if (s.ts) { cnt.ts++; if (kind === 'shiranai') i = (i + 1) % 3; } await p.evaluate(i => { const b = document.querySelector('.mj [data-t="' + i + '"]'); if (b) b.click(); }, i); await p.waitForTimeout(80); if (s.ts && cnt.ts === 1 && kind === 'shiranai') await shot('ためし_ちがう');
    }
    const r = await p.evaluate(() => { const k = document.querySelector('.kt button'); return [!!(k && k.offsetParent), HD_.res && HD_.res.log.length]; }); if (!r[0]) { ng(id + ' 木まで行かない'); await shot('とまった'); } if (r[1]) ng(id + ' まちがいに数えた ' + r[1]);
    if (cnt.ts !== (kind === 'shiru' ? 2 : 1)) ng(id + ' ためしの数 ' + cnt.ts); if (kind === 'shiru' ? cnt.nazo : !cnt.nazo) ng(id + ' なぞりの数 ' + cnt.nazo);
    console.log(id, 'おわり', Math.round((Date.now() - t0) / 1000) + '秒', JSON.stringify(cnt)); await p.close();
  };
  await Promise.all(JI.flatMap(c => SZ.flatMap(z => KINDS.map(k => one(c, z, k).catch(e => ng(c + z + k + ' ' + String(e.stack).slice(0, 300)))))));
  await br.close(); sv.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})();
