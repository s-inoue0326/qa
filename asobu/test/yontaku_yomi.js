// 取り込んだ紙の4択（本人 2026-12-28）。中継が4つめ（e）を付けて返せば4つで確かめ、まとまりに残す。前の中継（e 無し）なら3つで確かめる
//   PLAYWRIGHT=… node asobu/test/yontaku_yomi.js <qaフォルダ>
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(process.argv[2] || '.'), W = { e: true, chk: [] }; let ng = 0;
const is = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) ng++; console.log(ok ? 'ok' : 'NG', n, ok ? '' : JSON.stringify(a) + ' ← ' + JSON.stringify(b)); };
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' }, ANS = { あか: '赤い物', あお: '青い物', きいろ: '黄色い物' }; let no = 0;
function relay(m) {
  if (m.fn === 'toList') return []; if (m.fn === 'toCheck') { W.chk.push(m.args[0].map(x => x.length - 1)); return m.args[0].map(x => x.slice(1).indexOf(ANS[/「(.*?)」/.exec(x[0])[1]])); } if (m.fn === 'toSave') { W.save = m.args[0]; return {}; } if (m.fn !== 'toMake') return {};
  const q = k => ['「' + k + '」の なかまは？（' + ++no + '）', ANS[k], 'まる', 'しかく', '色で考える。'], r = { t: 'ことば', n: 2, q: [q('あか'), q('あお')], extra: [q('きいろ')], grade: 3, src: ['a' + no, 'b' + no], skip: 0, note: '', m: ['い', 'ろ', 'は'], kind: '', bk: '' }; if (W.e) r.e = ['さんかく', '<b>', 'ほし']; if (W.dup) { r.q[0] = r.q[0].slice(); r.q[0][1] = r.q[0][2]; r.extra = [[r.q[0][0], '赤い物', 'まる', 'しかく', '色で考える。'], q('きいろ')]; r.e = ['だめな方', 'さんかく', 'よい方', 'ほし']; } return r;
}
const sv = http.createServer((q, r) => { if (q.url === '/api') { let b = ''; q.on('data', c => b += c).on('end', () => r.end(JSON.stringify({ res: relay(JSON.parse(b)) }))); return; } let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TY[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
sv.once('listening', async () => {
  const base = 'http://127.0.0.1:' + sv.address().port, br = await chromium.launch(), p = await (await br.newContext()).newPage(); p.on('pageerror', e => { ng++; console.log('ERR', e.message); }); await p.goto(base + '/asobu/toru/'); await p.evaluate(api => localStorage.setItem('qa_ext', JSON.stringify({ api, key: 'x' })), base + '/api'); await p.reload(); await p.waitForTimeout(500);
  const go = () => p.evaluate(async () => { await Yomu.end(); await Yomu.start({ w: 'main', g: 3 }); await Yomu.add(new Blob([new Uint8Array(900)]), 10, 10); while (Yomu.left()) await Yomu.next(); const k = Yomu.list()[0], o = Pack.all().filter(x => x.id === k.id)[0]; return [k.st, k.why || '', o && o.q.length, o && o.e || null, o && o.q.map((x, i) => Pack.make(o, i, Math.random).c.length)]; });
  is('4つめが付く', await go(), ['ok', '', 2, ['さんかく', ''], [4, 3]]); is('付いた問題は4つで確かめる', W.chk[0], [4, 3, 4]); W.e = false; W.chk = []; is('前の中継でも通る', (await go()).slice(0, 4), ['ok', '', 2, null]); is('3つで確かめる', W.chk[0], [3, 3, 3]);
  W.e = W.dup = true; is('外した問題の4つめは使わない', (await go())[3], ['さんかく', 'よい方']); await br.close(); sv.close(); console.log(ng ? 'だめ ' + ng : 'だいじょうぶ'); process.exit(ng ? 1 : 0);
});
