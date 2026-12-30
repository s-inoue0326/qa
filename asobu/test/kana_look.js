// ひらがな（KJ=1 なら漢字3文字の言葉）を書く画面の写真と、切れの点検。[KJ=1] node asobu/test/kana_look.js . <出力先>
const pw = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path');
const R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], SIZE = [[360, 640], [375, 667], [412, 915], [667, 375], [844, 390], [810, 1080], [810, 1010], [768, 1024], [768, 954], [800, 900], [700, 701], [820, 1106], [1024, 768], [1080, 810]];
const MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' };
(async () => {
  const s = http.createServer((q, r) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(k => s.listen(0, k)); fs.mkdirSync(OUT, { recursive: true });
  const b = await pw.chromium.launch(); let bad = 0; const ng = (...a) => { bad++; console.log('NG', ...a); };
  await Promise.all(SIZE.map(async ([w, h]) => {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => ng(w, e.message)); await p.goto('http://127.0.0.1:' + s.address().port + '/asobu/'); await p.waitForSelector('#go');
    await p.evaluate(async kj => {
      const W = Kanji.kana(await (await fetch('data/kana.json')).json()), F = [0, 1, 2, 0];   // 1＝はじめての字、2＝1画目をうすく見せる字
      window.__o = { list: [...'にわとり'].map((k, i) => ({ x: W.ch[k], first: F[i] === 1, cue: F[i] === 2 ? 1 : 0 })), pic: '🐔', say() {}, all: Object.values(W.ch).map(x => x.s), T: Clock, play() {}, unlock() {}, head: 'てきの ハッパナゲ！', aim: 'きれいに かいて ガード！', rule: [['きれい', '10%', 'a'], ['かけた', '25%', 'b'], ['ざつ', '50%', 'c'], ['ちがう', '100%', 'd']], alt: 'よける', after: () => ({ t: 'ガード せいこう！', s: 'ダメージ 0', c: 'a' }) };
      if (kj) { const J = Kanji.load(await (await fetch('data/kanji.json')).json()), w = Kanji.words(await (await fetch('data/words.json')).json(), J, W.ch).filter(x => x.w === '図書館')[0]; Object.assign(__o, { word: w, pic: null, say: null, all: Object.values(J).map(x => x.s), list: [...w.w].map((k, i) => ({ x: J[k], first: i === 1, cue: i === 2 ? 5 : 0 })) }); }
      Write.ask(__o).then(r => { window.__r = r; });
    }, !!process.env.KJ);
    const shot = async n => { const c = await p.evaluate(() => { const q = document.querySelector('.wp').getBoundingClientRect(); return [...document.querySelectorAll('.wr button,.wr .wb,.wr .bx b,.wr .em')].filter(e => { const r = e.getBoundingClientRect(); return r.width && !e.matches('.vb') && (r.bottom > innerHeight + 1 || r.top < 0 || r.right > q.right + 1 || r.left < q.left - 1); }).map(e => e.className + e.textContent); }); if (c.length) ng('切れ', w + 'x' + h, n, c); await p.screenshot({ path: path.join(OUT, w + 'x' + h + '_' + n + '.png') }); };
    const draw = async rev => { let S = await p.evaluate(() => __o.x.s); if (rev) S = S.slice().reverse(); const B = await p.locator('.wb').boundingBox(); for (const l of S) { for (let j = 0; j < l.length; j++) { await p.mouse.move(B.x + l[j][0] / 109 * B.width, B.y + l[j][1] / 109 * B.height); if (!j) await p.mouse.down(); } await p.mouse.up(); } await p.click('.wr [data-w=ok]'); };
    if (process.env.KJ) { await p.waitForTimeout(300); await shot(1); await draw(); await p.waitForTimeout(1500); await shot(2); await draw(); await p.waitForTimeout(900); await shot(3); await draw(); await p.waitForTimeout(700); await shot(4); await p.waitForFunction(() => window.__r, null, { timeout: 5000 }).catch(() => {}); const r = await p.evaluate(() => window.__r); if (!r || r.g !== 'rough' || r.list.length !== 3) ng(w, JSON.stringify(r)); return; }
    await p.waitForTimeout(300); await shot(1); await draw(); await p.waitForTimeout(1300); await shot(2); await draw(); await p.waitForTimeout(900); await shot(3); await draw(true); await p.waitForTimeout(900); await shot(4); await draw(); await p.waitForTimeout(900); await shot(5); await p.waitForSelector('.wr [data-j=n]', { state: 'visible' }); await p.waitForTimeout(1400); await shot(6); await p.click('.wr [data-j=n]'); await p.waitForFunction(() => window.__r, null, { timeout: 5000 }).catch(() => {});
    const r = await p.evaluate(() => window.__r); if (!r || r.g !== 'rough' || r.list[2].order) ng(w, JSON.stringify(r));   // 手がかりを見た字が1つあるので、言葉ぜんたいは「ヒント」
  }));
  await b.close(); console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})();
