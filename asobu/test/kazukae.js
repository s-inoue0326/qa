// やり直しの前に、数字が入れかわる所（js/kazukae.js）。 node asobu/test/kazukae.js . [写真の置き場]
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], K = require('../js/kazukae.js'), Pack = require('../js/pack.js');
let ng = 0; const is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) ng++; console.log(ok ? 'ok' : 'NG', n, ok ? '' : JSON.stringify(a) + ' ← ' + JSON.stringify(b)); };
const A = { q: '63 × 18 は？', a: '1134' }, B = { q: '42 × 19 は？', a: '798' };
is('数字が変わった時', K.pair(A, B), { op: '×', n: [['63', '42'], ['18', '19'], ['1134', '？']] });
is('見せない時：同じ問題・字の問題・計算の種類がちがう', [K.pair(A, A), K.pair({ q: '「山」の よみは？', a: 'やま' }, B), K.pair(A, { q: '4 ＋ 2 は？', a: '6' }), K.pair(null, B)], [null, null, null, null]);
{ const p = { id: 'x', q: [['63 × 18 は？', '1134', '1', '2', ''], ['84÷5は？', '16 あまり 4', '1 あまり 2', '2 あまり 3', ''], ['1204 ＋ 3987 ＝ □', '5191', '1', '2', '']] }; let bad = 0; for (let i = 0; i < 300; i++) { const j = i % 3, x = { k: 'x:' + j, q: p.q[j][0], a: p.q[j][1] }, y = Pack.like(p, j, Math.random), z = Pack.easy(x, Math.random, p); if (!y || !K.pair(x, y) || !z || !K.pair(x, z)) bad++; } is('本物の作り替え（数字を変えた・やさしい）で、いつも出る', bad, 0); }
// ---- 小さく分けた問題（pack.js の part）----
{ const f = (q, p) => { const y = Pack.part({ k: 'x:0', q }, p); return y ? y.q.replace(/ ?は？/, '') + '=' + y.a : null; };
  is('小さく分ける', ['66 × 17 は？', '40 × 21 は？', '35 × 11 は？', '123×45は？', '467 × 9 は？', '40 × 7 は？', '47 ＋ 38 は？', '72 − 38 は？', '523 − 187 ＝ □', '23 ＋ 4 は？'].map(q => f(q)), ['66 × 7=462', '40 × 2=80', '5 × 11=55', '123×5=615', '67 × 9=603', '4 × 7=28', '7 ＋ 8=15', '12 − 8=4', '123 − 87 ＝ □=36', '3 ＋ 4=7']);
  is('分けない', ['7 × 8 は？', '96 ÷ 12 は？', '12 − 8 は？', '10 × 11 は？', '「山」の よみは？', '30 ＋ 40 は？'].map(q => f(q)), Array(6).fill(null)); is('学校の宿題に出た組は使わない', f('66 × 17 は？', { id: 'z', fam: [Pack.kumi(66, '×', 7)], d: '2026-12-30' }), null);
  let bad = 0; for (let i = 0; i < 20000; i++) { const R = n => Math.floor(Math.random() * n), op = '＋−×'[i % 3]; let a = R([10, 100, 1000][R(3)]), b = R([10, 100, 1000][R(3)]); if (op === '−' && a < b) [a, b] = [b, a]; const y = Pack.part({ k: 'x:0', q: a + ' ' + op + ' ' + b + ' は？' }); if (y && (Pack.calc([y.q, y.a]) !== true || new Set(y.c).size !== y.c.length || y.c.length < 3 || !y.c.includes(y.a) || y.q === a + ' ' + op + ' ' + b + ' は？' || !y.bu)) bad++; } is('2万通りで、答えと選ぶ札が正しい', bad, 0); }
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const sv = http.createServer((q, r) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TY[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
sv.once('listening', async () => {
  const br = await chromium.launch();
  for (const [n, w, h, x, y, still] of [['iPad横', 1024, 665, A, B], ['iPad縦', 768, 954, A, B], ['スマホ', 390, 760, { q: '1204 ＋ 3987 は？', a: '5191' }, { q: '2315 ＋ 4896 は？', a: '7211' }], ['スマホ横', 844, 390, { q: '84 ÷ 5 は？', a: '16 あまり 4' }, { q: '93 ÷ 7 は？', a: '13 あまり 2' }], ['動きを止める', 1024, 665, A, B, 1]]) {
    const p = await br.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => { ng++; console.log('ERR', n, e.message); });
    await p.goto('http://127.0.0.1:' + sv.address().port + '/asobu/'); await p.waitForSelector('#go', { state: 'attached' }); await p.waitForTimeout(1200);
    const at = () => p.evaluate(() => { const v = e => +getComputedStyle(e).opacity > 0.5, k = [...document.querySelectorAll('.tkk .kkn')], b = document.querySelector('.tkk .kks').getBoundingClientRect(), q = document.querySelector('.tkk .panel').getBoundingClientRect(); return { t: k.map(e => [...e.children].filter(v).map(c => c.textContent).join('+')).join(' '), fit: b.left >= q.left && b.right <= q.right && b.top >= q.top && b.bottom <= q.bottom && k.every(e => [...e.children].every(c => c.scrollWidth <= e.clientWidth + 1)), w: Math.round(b.width) }; });
    await p.evaluate(([x, y, still]) => { const o = document.createElement('div'); o.className = 'ov mid qd tkk'; o.innerHTML = '<div class="panel"><div class="cmd"></div></div>'; document.body.appendChild(o); Clock.still = !!still; window.KD = 0; const t = performance.now(); Kazukae.play(o.querySelector('.cmd'), x, y, { T: Clock, KY: QuizKyouka.ruby }).then(() => { KD = performance.now() - t; }); }, [x, y, still]);
    await p.waitForTimeout(350); const a = await at(), P = K.pair(x, y); if (OUT) await p.screenshot({ path: path.join(OUT, n + '_1.png') });
    await p.waitForTimeout(700); if (OUT) await p.screenshot({ path: path.join(OUT, n + '_2.png') }); await p.waitForFunction(() => document.querySelectorAll('.tkk .on').length === 3); await p.waitForTimeout(450); const b = await at(); if (OUT) await p.screenshot({ path: path.join(OUT, n + '_3.png') });
    is(n + ' 前の式と答え → 新しい式と？', [a.t, b.t], [0, 1].map(i => P.n.map(v => v[i]).join(' '))); is(n + ' はみ出さない・式が動かない', [a.fit, b.fit, a.w === b.w], [true, true, true]);
    await p.waitForFunction(() => KD, null, { timeout: 9000 }); const d = await p.evaluate(() => KD); is(n + ' 長さ 2.5〜4.5秒', d > 2500 && d < 4500, true); await p.close();
  }
  await br.close(); sv.close(); console.log(ng ? 'NG ' + ng : '全部 ok'); process.exit(ng ? 1 : 0);
});
