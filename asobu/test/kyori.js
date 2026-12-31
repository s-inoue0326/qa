// 顔との近さの試し（asobu/kyori/）の点検。node asobu/test/kyori.js . <出力先>
// 顔の写真は、この置き場に入れない。環境変数 KAO_PHOTO に、正面の顔の写真（目の真ん中 x,y と 目の間 e を KAO_AT="x,y,e" で）を渡す。無ければ、計算だけ点検する。
const fs = require('fs'), path = require('path'), http = require('http'), root = path.resolve(process.argv[2] || '.'), out = process.argv[3] || '/tmp/kyori', D = path.join(root, 'asobu/kyori');
const Kao = require(D + '/kao.js'), H = require(D + '/hakaru.js'); let bad = 0; const ok = (n, v, x) => { if (!v) bad++; console.log((v ? 'ok ' : 'NG ') + n + (x === undefined ? '' : ' ' + x)); };
const b = fs.readFileSync(D + '/kao.bin'), W = Kao.load(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); ok('重みを読める', W.l.length === 16);
ok('何も無い絵では顔を出さない', Kao.find(W, new Uint8ClampedArray(128 * 128 * 4).fill(120)) === null);
const face = (k, r, t) => { const c = Math.cos(r * Math.PI / 180), s = Math.sin(r * Math.PI / 180); return H.shape([[-1, 0], [1, 0], [t || 0, 1.1], [0, 2.2]].map(p => [0.5 + k * (p[0] * c - p[1] * s), 0.5 + k * (p[0] * s + p[1] * c)])); }, z = face(0.05, 0);
ok('2倍に写れば半分の近さ', Math.abs(H.cm(face(0.1, 0), z) - 15) < 1e-6); ok('かしげても近さは同じ', Math.abs(H.cm(face(0.05, 30), z) - 30) < 1e-6); ok('傾きの向き', Math.abs(face(0.05, 30).roll - 30) < 1e-6 && Math.abs(face(0.05, -30).roll + 30) < 1e-6);
const q = H.shape([[0.46, 0.5], [0.54, 0.5], [0.53, 0.555], [0.5, 0.61]]); ok('横を向いた時は、目と口の間で出す', Math.abs(H.cm(q, z) - 30) < 0.1, H.cm(q, z).toFixed(1));
(async () => {
  const P = process.env.KAO_PHOTO; if (!P) { console.log(bad ? 'NG ' + bad : 'kyori 計算だけ OK（写真なし）'); process.exit(bad ? 1 : 0); }
  const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.bin': 'application/octet-stream' }; fs.mkdirSync(out, { recursive: true });
  const sv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); }); await new Promise(r => sv.listen(0, r));
  const U = 'http://localhost:' + sv.address().port + '/', br = await chromium.launch(), img = 'data:image/png;base64,' + fs.readFileSync(P).toString('base64'), at = process.env.KAO_AT.split(',').map(Number);
  const one = async (w, h, deny) => {
    const x = await br.newContext({ viewport: { width: w, height: h } }), p = await require('./chizu.js')(await x.newPage()), ask = [], err = []; p.on('request', r => ask.push(r.url())); p.on('pageerror', e => err.push(e.message)); p.on('console', m => { if (m.type() === 'error') err.push(m.text()); }); await p.clock.install();
    await p.addInitScript(([img, at, deny]) => {   // カメラのまね：写真を、決めた近さと傾きで写す
      const c = document.createElement('canvas'), g = c.getContext('2d'), im = new Image(), wide = innerWidth > innerHeight; c.width = wide ? 640 : 480; c.height = wide ? 480 : 640; im.src = img; window.__f = { cm: 30, r: 0, on: 0, n: 0, face: true };
      const draw = () => { const f = window.__f, k = 640 * 0.95 * 5.8 / f.cm / at[2]; g.fillStyle = '#7a7366'; g.fillRect(0, 0, c.width, c.height); if (!f.face) return; g.save(); g.translate(c.width / 2, c.height * 0.45); g.rotate(f.r * Math.PI / 180); g.scale(k, k); g.drawImage(im, -at[0], -at[1]); g.restore(); }; setInterval(draw, 60);
      navigator.mediaDevices.getUserMedia = async o => { if (deny) throw new DOMException('x', 'NotAllowedError'); if (o.audio) throw new Error('音は使わない'); draw(); const f = window.__f; f.on++; f.n++; const s = c.captureStream(15); s.getTracks().forEach(t => { const e = t.stop.bind(t); t.stop = () => { if (!t.__s) { t.__s = 1; f.on--; } e(); }; }); return s; };
    }, [img, at, deny]);
    const S = n => p.screenshot({ path: `${out}/${w}x${h}_${n}.png`, fullPage: true }), txt = () => p.textContent('#v'), set = o => p.evaluate(o => Object.assign(window.__f, o), o), wide = async n => ok(`${w}x${h} ${n} 横にはみ出さない`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const until = async (f, n) => { for (let i = 0; i < 900; i++) { if (await f()) return true; await p.clock.runFor(250); await new Promise(r => setTimeout(r, 15)); } ok(n, false, (await txt()).slice(0, 120)); return false; }, has = t => async () => (await txt()).includes(t);
    await p.goto(U + 'asobu/kyori/'); await S('0'); await wide('はじめ'); ok('開いただけではカメラは動かない', (await p.evaluate(() => window.__f.n)) === 0); await p.click('#g');
    if (deny) { await until(has('許可されませんでした'), '断った時の案内'); await S('ng'); await x.close(); return; }
    await until(has('長い方'), '1へ'); await new Promise(r => setTimeout(r, 300)); await S('1'); await wide('1');
    await set({ face: false }); await p.click('#g'); await until(has('顔が見つかりません'), '顔が無い時の案内'); await S('1ng'); if (w > 700) ok(`${w}x${h} 案内が出ても「はかる」が見える`, await p.evaluate(() => document.querySelector('#g').getBoundingClientRect().bottom <= innerHeight)); await set({ face: true });
    await p.click('#g'); await until(has('短い方'), '2へ'); await set({ cm: 21 }); await S('2'); await p.click('#g'); await until(has('かしげます'), '3へ');
    const d = +(await txt()).match(/([\d.]+)cmとはかり/)[1]; ok('21cmのずれが2cm以内', Math.abs(d - 21) < 2, d); await set({ cm: 40, r: 25 }); await S('3'); await wide('3'); await p.click('#g'); await until(has('近さを見守ります'), '4へ');
    const r = +(await txt()).match(/(\d+)度とはかり/)[1]; ok('25度のずれが5度以内', Math.abs(r - 25) <= 5, r); ok('はかり終わるとカメラが止まる', (await p.evaluate(() => window.__f.on)) === 0); await S('4');
    await set({ r: 0, cm: 42 }); await p.click('#g'); await until(async () => /約\d+cm/.test(await txt()), '1回目'); ok('はなれていれば言わない', await p.isHidden('#nr'), (await txt()).match(/約\d+cm/)); await S('5'); await set({ cm: 22 }); await until(async () => p.isVisible('#nr'), '近い時に言う'); await S('5near'); await wide('5');
    let stop = 0, n = 0; await until(async () => { n++; if ((await p.evaluate(() => window.__f.on)) === 0) stop++; return (await txt()).includes('また出ましたか'); }, '3分で終わる'); ok('見守りの間、カメラは大半止まっている', stop / n > 0.6, (stop / n).toFixed(2)); await S('6'); await p.click('[data-n="0"]'); await S('7'); await wide('おわり');
    const L = JSON.parse(await p.evaluate(() => localStorage.getItem('qa_kyori'))); ok('数字だけが残る', L.length === 1 && L[0].looks.length >= 8 && !/data:|base64/.test(JSON.stringify(L)) && JSON.stringify(L).length < 3000, JSON.stringify(L).length + '字 ' + L[0].looks.length + '回'); ok('カメラは止まっている', (await p.evaluate(() => window.__f.on)) === 0);
    ok('通信は、部品4つだけ', ask.filter(u => !u.startsWith('data:')).every(u => u.startsWith(U + 'asobu/kyori/')) && ask.filter(u => !u.startsWith('data:')).length === 4, ask.filter(u => !u.startsWith('data:')).map(u => u.replace(U, '')).join(' '));
    const leak = await p.evaluate(() => fetch('https://example.com/').then(() => 'out', () => 'stop')); ok('外へは送れない（CSP）', leak === 'stop'); ok('エラーなし', err.filter(e => !/example\.com|Content Security/.test(e)).length === 0, err.filter(e => !/example\.com|Content Security/.test(e)).join('|')); await x.close();
  };
  await Promise.all([one(768, 950), one(1024, 690), one(390, 750), one(768, 950, true)   /* 家の iPad 第6世代は 768×1024 */]); await br.close(); sv.close(); console.log(bad ? 'NG ' + bad : 'kyori 全部 ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
