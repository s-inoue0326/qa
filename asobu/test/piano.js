// ピアノの試し（asobu/piano/）の点検。node asobu/test/piano.js . <出力先>
// 計算だけ（作った音）は、いつでも動く。画面も見る時は、環境変数 PIANO_WAV に本物のピアノの録音（はじめ2秒は無音、さいごに10秒の無音）、TALK_WAV に話し声の wav を渡す（この置き場には入れない）
const fs = require('fs'), path = require('path'), http = require('http'), root = path.resolve(process.argv[2] || '.'), out = process.argv[3] || '/tmp/piano', { Kiku } = require(root + '/asobu/piano/kiku.js');
let bad = 0; const ok = (n, v, x) => { if (!v) bad++; console.log((v ? 'ok ' : 'NG ') + n + (x === undefined ? '' : ' ' + x)); }, SR = 48000;
let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647 * 2 - 1;
const run = x => { const f = Kiku.make(SR); let on = 0, n = 0, hit = [], c = 0; for (let e = Kiku.N; e <= x.length; e += Math.round(Kiku.STEP * SR)) { const r = f(x.subarray(e - Kiku.N, e), e / SR); c++; if (r.on) on++; if (r.hit) hit.push([e / SR, r.hz]); } return { on: on / c, hit }; };
const mk = (s, f) => { const x = new Float32Array(s * SR); for (let i = 0; i < x.length; i++) x[i] = f(i / SR) + rnd() * 0.001; return x; };
const tone = (f, t) => t < 0 ? 0 : [1, .5, .3, .15].reduce((a, v, k) => a + v * Math.sin(2 * Math.PI * f * (k + 1) * t) * Math.exp(-t * (1.5 + k)), 0) * 0.2;
const M = [262, 262, 392, 392, 440, 440, 392], mel = run(mk(8, t => { const i = Math.floor(t - 1); return i >= 0 && i < 7 ? tone(M[i], t - 1 - i) : 0; }));
ok('消えていく まっすぐな音＝弾いている', mel.on > 0.6, mel.on.toFixed(2)); ok('はじめの音に0.4秒以内に気づく', mel.hit[0][0] - 1 < 0.4, (mel.hit[0][0] - 1).toFixed(2)); ok('高さが合う', Math.abs(mel.hit[0][1] - 262) < 4, mel.hit[0][1].toFixed(1));
let ph = 0; const talk = run(mk(8, t => { const f = 220 * (1 + 0.12 * Math.sin(2 * Math.PI * 1.7 * t) + 0.05 * Math.sin(2 * Math.PI * 4.3 * t)); ph += 2 * Math.PI * f / SR; return (Math.sin(ph) + .6 * Math.sin(2 * ph) + .5 * Math.sin(3 * ph)) * 0.1 * Math.max(0, Math.sin(2 * Math.PI * 1.1 * t)); })); ok('高さが動く声は、弾いていない', talk.on < 0.05, talk.on.toFixed(2));
ok('静か・ざーっという音は、弾いていない', run(mk(6, () => 0)).on === 0 && run(mk(6, () => rnd() * 0.1)).on === 0);
const knock = run(mk(6, t => rnd() * Math.exp(-(t % 0.6) * 80) * 0.5)); ok('つくえをたたく音は、弾いていない', knock.on === 0);
(async () => {
  const P = process.env.PIANO_WAV; if (!P) { console.log(bad ? 'NG ' + bad : 'piano 計算だけ OK'); process.exit(bad ? 1 : 0); }
  const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), MT = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp' }; fs.mkdirSync(out, { recursive: true });
  const sv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); }); await new Promise(r => sv.listen(0, r)); const U = 'http://localhost:' + sv.address().port + '/asobu/piano/';
  const go = async (z, wav, f, deny) => {
    const br = await chromium.launch({ args: ['--use-fake-device-for-media-stream', ...(deny ? [] : ['--use-fake-ui-for-media-stream']), '--use-file-for-fake-audio-capture=' + wav + '%noloop'] }), [w, h] = z.split('x').map(Number), x = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await x.newPage(), err = [], ask = []; p.setDefaultTimeout(25000);
    p.on('pageerror', e => err.push(e.message)); p.on('console', m => { if (m.type() === 'error') err.push(m.text()); }); p.on('request', q => ask.push(q.url()));
    const S = async n => { await p.screenshot({ path: `${out}/${z}_${n}.png` }); ok(`${z} ${n} 横にはみ出さない`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); }, T = () => p.textContent('#v'), fit = async (n, q) => ok(`${z} ${n} ボタンが画面に入っている`, await p.evaluate(q => [...document.querySelectorAll(q)].every(b => b.getBoundingClientRect().bottom <= innerHeight), q));
    try { await p.goto(U); await f(p, S, T, fit); } catch (e) { ok(z + ' とちゅうで止まった', false, e.message.split('\n')[0]); await p.screenshot({ path: `${out}/${z}_NG.png` }); }
    ok(z + ' エラーなし', !err.length, err.join('|')); ok(z + ' ほかの場所へ通信しない', ask.every(u => u.startsWith('http://localhost') || u.startsWith('data:'))); await br.close();
  };
  for (const z of (process.env.SIZES || '810x1080,1080x810,390x844,844x390').split(',')) await go(z, P, async (p, S, T, fit) => {
    await S('0えらぶ'); await p.click('[data-k=p][data-i="3"]'); await p.click('#g'); await S('1はじめ'); await fit('はじめ', '#g'); await p.click('#g');
    await p.waitForSelector('.dance'); await p.waitForTimeout(3500); await S('2ひいている'); await fit('ひいている', '#x'); ok(z + ' 弾いている間は、聞かない', !(await p.locator('.ask').count()));
    await p.waitForSelector('.ask'); await p.waitForTimeout(400); await S('3どうだった'); await fit('どうだった', '.ask button'); await p.click('[data-h="1"]'); await S('4むずかしい'); await fit('むずかしい', '#e'); await p.click('#e');
    await S('5もよう'); await p.click('[data-m="1"]'); await S('6なぜ'); await p.click('[data-w="0"]'); await S('7おしまい'); await p.click('#g'); await p.click('#o'); await S('8おうちの方へ');
    const D = JSON.parse(await p.evaluate(() => localStorage.qa_piano)), o = D.days[0]; ok(z + ' 記録', D.days.length === 1 && o.r.length === 1 && o.r[0].n > 5 && o.r[0].sec > 4 && o.r[0].sec < 14 && o.mood === 1 && D.why.i === 0, JSON.stringify(D));
    await p.click('[data-c="0"]'); ok(z + ' 声かけを入れられる', JSON.parse(await p.evaluate(() => localStorage.qa_piano)).days[0].call === 1); await p.click('#b'); await p.click('#g'); await p.waitForSelector('#st'); await p.click('#x'); ok(z + ' 弾かずにやめたら、記録しない', JSON.parse(await p.evaluate(() => localStorage.qa_piano)).days.length === 1);
  });
  await go('810x1080', P, async (p, S) => { const L = () => p.evaluate(() => JSON.parse(localStorage.qa_piano || '{"days":[]}').days);
    await p.addInitScript(() => { const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.__s = []; navigator.mediaDevices.getUserMedia = async o => { const s = await g(o); window.__s.push(s); return s; }; }); await p.reload(); await p.click('#g'); await p.click('#g'); await p.waitForSelector('.dance'); await p.waitForTimeout(3500);
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); const d = await L(); ok('答える前に離れても、記録が残る', d.length === 1 && d[0].r[0].n > 2 && d[0].r[0].hard === null, JSON.stringify(d)); ok('離れたら、マイクが止まる', await p.evaluate(() => window.__s.length === 1 && window.__s[0].getTracks().every(t => t.readyState === 'ended'))); await p.evaluate(() => dispatchEvent(new Event('pagehide'))); ok('二重に残らない', (await L()).length === 1);
    await p.click('#g'); await p.waitForSelector('#st'); await p.evaluate(() => { Yoru.on = () => true; }); await p.waitForSelector('#g'); ok('夜の画面になったら、マイクが止まる', await p.evaluate(() => window.__s[1].getTracks().every(t => t.readyState === 'ended'))); await p.evaluate(() => { Yoru.late = () => true; }); await p.click('#g'); ok('夜の前は、始めない', /よる/.test(await p.textContent('#v'))); });
  if (process.env.TALK_WAV) await go('810x1080', process.env.TALK_WAV, async (p, S) => { await p.click('#g'); await p.click('#g'); await p.waitForSelector('#st'); let n = 0; for (let i = 0; i < 100; i++) { n += await p.locator('.dance').count(); await p.waitForTimeout(100); } ok('話し声では、おどらない', n === 0, n); await S('話し声'); });
  await go('810x1080', P, async (p, S, T) => { await p.click('#g'); await p.click('#g'); await p.waitForSelector('#er:not([hidden])'); ok('断られた時の案内', /マイク/.test(await T())); await S('マイクなし'); }, true);
  sv.close(); console.log(bad ? 'NG ' + bad : '全部 OK'); process.exit(bad ? 1 : 0);
})();
