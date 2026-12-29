// 答えを選ぶボタンが出る所を ぜんぶ並べて、字がボタンからはみ出さないかを測る（4けた・5けた・長い言葉 × 画面の大きさ × 字の幅が広い端末）。test/kotae.js の広い版
//   PLAYWRIGHT=… node asobu/test/kotae_zenbu.js <qaフォルダ> <出力先>   SIZES=1080x810,… SHOT=1 で全部の写真
require('./wakaru.js');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), OUT = process.argv[3] || '/tmp/kotae_zenbu'; fs.mkdirSync(OUT, { recursive: true });
const sv = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(''); }).listen(0);
const A = { 'ことば6': ['4つの辺が 同じで 角が直角の 四角形は？', ['せいほうけい', 'ちょっかくだ', 'さんかっけい', 'へいこうしへ']], '4けた': ['497 × 7 は？', ['3479', '3437', '3467', '2879']], '5けた': ['4978 × 7 は？', ['34846', '34146', '34816', '28846']], '3択4けた': ['497 × 7 は？', ['3479', '3437', '3467']], '3択5けた': ['4978 × 7 は？', ['34846', '34146', '34816']], 'ことば7': ['4つの角が みんな直角の 四角形は？', ['ちょうほうけい', 'せいさんかくけい', 'へいこうしへん', 'だいけい']], 'ことば8': ['向かい合う辺が 平行な 四角形は？', ['へいこうしへんけい', 'にとうへんさんかく', 'ちょうほうけい', 'ひしがた']] };
const len = l => Math.max(...l.map(c => c.length)), g3 = l => 'g4 g3' + (l.length === 2 ? ' two' : '') + (len(l) > 4 ? ' sm' : l.some(c => c.length > 2 && !/^[\d.\/]+$/.test(c)) ? ' md' : '') + (len(l) > 9 ? ' xs' : ''), B = (l, f) => l.map((c, i) => `<button data-i="${i}">${f ? f(c) : c}</button>`).join('');
const rc = (sm) => (q, l) => { const m = len(l); return `<div class="rc${sm ? ' rc-sm' : ''}" style="position:fixed;inset:0"><div class="rc-ov mid ask"><div class="rc-pn rc-ask${q.length > 11 || m > 4 ? ' rc-long' : ''}${m > 5 ? ' rc-wide' : m > 3 ? ' rc-w4' : ''}${m > 9 ? ' rc-tall' : ''}"><p class="rc-no">1問目</p><b class="rc-big">${q}</b><div class="rc-ans">${B(l)}</div><p class="rc-say">ゆっくり考えていいよ</p></div></div></div>`; };
const box = {
  '戦い(.g4.g3)': (q, l) => `<div class="play" style="position:fixed;inset:0;display:flex;flex-direction:column"><div class="arena" style="flex:1"></div><div class="cmd"><div class="hd"><span class="grow">こたえを えらぼう</span><button>ヒント</button></div><div class="qz${q.length > 11 ? ' lg' : ''}">${q}</div><div class="${g3(l)}">${B(l, c => `<span>${c}</span>`)}</div></div></div>`,
  '遊ぶ前(.qd)': (q, l) => `<div class="ov qd"><div class="panel"><div class="cmd"><div class="hd"><span class="grow">1問目</span></div><div class="qz${q.length > 11 ? ' lg' : ''}">${q}</div><div class="${g3(l)}">${B(l, c => `<span>${c}</span>`)}</div></div></div></div>`,
  'ヒントの2問目(.sc)': (q, l) => `<div class="ov"><div class="panel hp"><div class="sq hq">${q}</div><div class="sc">${B(l)}</div></div></div>`,
  'お店(.pyo)': (q, l) => `<div class="ov"><div class="panel pay"><div class="pym">${q}</div><div class="pyo">${B(l)}</div></div></div>`,
  'ミニ(.mi-ans)': (q, l) => `<div class="mi" style="position:fixed;inset:0"><div class="mi-ov low"><div class="mi-pn mi-ask"><b class="mi-q">${q}</b><div class="mi-ans${len(l) > 3 && len(l) < 6 ? ' mi-w4' : len(l) >= 6 ? ' mi-wl' : ''}">${B(l)}</div><p class="mi-say">ゆっくり考えていいよ</p></div></div></div>`,
  'ミニ世界(.om)': (q, l) => `<div class="mi" style="position:fixed;inset:0"><div class="mi-ov low"><div class="mi-pn mi-ask om"><b class="mi-q">${q}</b><div class="mi-ans">${B(l)}</div><p class="mi-say">ゆっくり考えていいよ</p></div></div></div>`,
  'ダッシュ(.ds-o)': (q, l) => `<div class="mi" style="position:fixed;inset:0"><div class="mi-ov low"><div class="mi-pn ds-q"><h2>${q}</h2><div class="ds-o">${B(l)}</div></div></div></div>`,
  'レース(.rc-ans)': rc(0), 'レース小さい子(.rc-sm)': rc(1),
  '家(.tc-ov)': (q, l) => `<div class="tc" style="position:fixed;inset:0"><div class="tc-ov"><div><p>${q}</p><div class="c">${B(l)}</div></div></div></div>`
};
sv.once('listening', async () => {
  let ng = 0, n = 0; const tab = {}, br = await chromium.launch(), page = fs.readFileSync(R + '/asobu/index.html', 'utf8').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<body([^>]*)>[\s\S]*<\/body>/, '<body$1></body>');
  for (const z of (process.env.SIZES || '1080x810,810x1080,1024x768,390x844,844x390').split(',')) for (const wide of [0, 1]) {
    const [w, h] = z.split('x').map(Number), p = await (await br.newContext({ viewport: { width: w, height: h }, hasTouch: true })).newPage(); await p.goto('http://127.0.0.1:' + sv.address().port + '/'); await p.setContent(page); for (const c of ['race/race.css', 'mini/mini.css', 'tochi/tochi.css']) await p.addStyleTag({ path: R + '/asobu/' + c });
    if (wide) await p.addStyleTag({ content: '[data-i]{letter-spacing:.09em!important}' });   // 数字の幅が広い字（iPad の丸い字など）の代わり
    for (const k in box) for (const a in A) {
      if (/ことば/.test(a) && /pyo/.test(k)) continue;   /* お店の答えは値段だけ（言葉は出ない） */
      const o = A[a]; await p.evaluate(x => { document.querySelectorAll('.play,.ov,.mi,.rc,.tc').forEach(e => e.remove()); document.body.insertAdjacentHTML('beforeend', x); }, box[k](o[0], o[1])); await p.waitForTimeout(60); n++;
      const e = await p.evaluate(() => { const o = []; let cols = 0, y0 = null; [...document.querySelectorAll('[data-i]')].forEach(b => { const r = document.createRange(); r.selectNodeContents(b); const t = r.getBoundingClientRect(), q = b.getBoundingClientRect(), s = b.textContent, f = parseFloat(getComputedStyle(b).fontSize); if (y0 == null) y0 = q.top; if (Math.abs(q.top - y0) < 2) cols++; if (t.left < q.left + 1 || t.right > q.right - 1 || t.top < q.top - 1 || t.bottom > q.bottom + 1 || b.scrollWidth > b.clientWidth + 1) o.push('はみ出し ' + s + '(' + Math.round(t.width) + '>' + Math.round(q.width) + ')'); if (q.right > innerWidth + 1 || q.bottom > innerHeight + 1 || q.left < -1 || q.top < -1) o.push('画面の外 ' + s); if (q.height < 43.5) o.push('低い ' + Math.round(q.height)); if (f < 15) o.push('字が小さい ' + f); if (/^[\d\/]+$/.test(s) ? t.height > f * 1.9 : t.height > f * 2.9) o.push((/^[\d\/]+$/.test(s) ? '数が2行 ' : '言葉が3行 ') + s);   /* 数は1行、言葉は2行まで（ボタンの中で折り返すのはよい。はみ出し・3行は NG） */ }); return { o: [...new Set(o)], cols }; });
      (tab[k] = tab[k] || {})[z + (wide ? 'w' : '') + ' ' + a] = e.o.length ? 'NG' : 'ok' + e.cols; if (e.o.length) { ng++; console.log('NG', z, wide ? '字が広い' : '', k, a, e.o.join('、')); } if (e.o.length || process.env.SHOT || !wide && a === '4けた') await p.screenshot({ path: `${OUT}/${z}${wide ? 'w' : ''}_${k.replace(/[(.)]/g, '')}_${a}.png` });
    } await p.close();
  }
  fs.writeFileSync(OUT + '/table.json', JSON.stringify(tab, null, 1)); console.log(ng ? 'NG ' + ng + ' / ' + n : 'OK ' + n); await br.close(); sv.close(); process.exitCode = ng ? 1 : 0;
});
