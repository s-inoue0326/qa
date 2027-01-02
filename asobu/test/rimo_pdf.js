// 親のリモコンの「宿題」→ お子さんを選ぶ → まとめたPDF → 全部のページが選ばれている → 届く。ページの順・途中で閉じた続き・多すぎるPDF・小さい子は出ない も見る。
// PLAYWRIGHT=… node asobu/test/rimo_pdf.js <qaフォルダ> [写真の出力先]　（中継は作り物。名前も作り物）
const fs = require('fs'), path = require('path'), http = require('http'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], TMP = fs.mkdtempSync('/tmp/rimopdf');
if (OUT) fs.mkdirSync(OUT, { recursive: true }); const MT = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', png: 'image/png' };
let bad = 0, made = 0, left = 40, save = [], rid = {}, slow = 150, small = null; const is = (k, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); };
function api(m) {
  if (m.fn === 'toInfo') return { res: { ready: 1, left } }; if (m.fn === 'toList') return { res: [] }; if (m.fn === 'toSave') { if (!/^chi5:(tano|uke)/.test(m.args[0].t)) save.push(m.args[0]);   /* 受け取りを頼むしるし（pack.js）は、紙に数えない */ return { res: 1 }; } if (m.fn === 'toCheck') return { res: m.args[0].map(() => 0) };
  if (m.fn === 'toMake' && small) { if (!rid[m.rid]) rid[m.rid] = { res: Object.assign({ t: 'x', q: [], extra: [], n: 0, grade: 1, src: [], skip: 0, note: '' }, small.shift()) }; return rid[m.rid]; }
  if (m.fn === 'toMake') { if (!rid[m.rid]) { const i = made++, a = 20 + 10 * (i % 7) + i; left--; rid[m.rid] = { res: { t: 'たし算' + i, q: [0, 1].map(j => [(a + j) + ' ＋ 9 は？', '' + (a + j + 9), '' + (a + j + 8), '' + (a + j + 10), '10を 作る。']), extra: [], n: 2, grade: 2, src: [a + '+9', (a + 1) + '+9', i + '+' + i], skip: 0, note: '' } }; } return rid[m.rid]; }
  return { err: '使えない操作' };
}
const srv = http.createServer((q, r) => {
  if (q.url === '/api') { let b = ''; q.on('data', c => b += c).on('end', () => { const m = JSON.parse(b), o = api(m); setTimeout(() => r.end(JSON.stringify(o)), m.fn === 'toMake' ? slow * (1 + made % 3) : 0); }); return; }
  let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f).slice(1)] || 'application/octet-stream' }); r.end(b); });
});
setTimeout(() => { console.log('時間切れ'); process.exit(2); }, 280000);
(async () => {
  await new Promise(k => srv.listen(0, k)); const base = 'http://127.0.0.1:' + srv.address().port, br = await pw.chromium.launch();
  const g = await br.newPage(), pdf = async n => { await g.setContent(Array.from({ length: n }, (_, i) => `<div style="page-break-after:${i < n - 1 ? 'always' : 'auto'};font:32px/2 sans-serif"><b>けいさん ${i + 1}</b>${[1, 2, 3, 4, 5, 6].map(k => `<div>(${k}) ${i + 1}${k} ＋ 9 ＝</div>`).join('')}</div>`).join('')); await g.pdf({ path: TMP + '/' + n + '.pdf', format: 'A4' }); return TMP + '/' + n + '.pdf'; }, P7 = await pdf(7), P45 = await pdf(45), P1 = await pdf(1); await g.close();
  for (const [w, h] of [[412, 800], [390, 664]]) {
    const tag = w + 'x' + h + ' ', cx = await br.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); let p = await cx.newPage(), k = 0; const wire = p => { p.setDefaultTimeout(30000); p.on('pageerror', e => { bad++; console.log('ERR', e.message); }); p.on('dialog', d => d.accept().catch(() => {})); }; wire(p);
    await cx.route('https://raw.githubusercontent.com/**', r => r.fulfill({ json: { v: 1, packs: [] } })); left = 40; save = [];
    const look = async t => { await p.waitForTimeout(400); if (OUT) await p.screenshot({ path: OUT + '/' + w + '_' + (++k) + t + '.png' }); is(tag + t + ' 横はみ出し', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0); }, tx = q => p.evaluate(q => { const e = document.querySelector(q).cloneNode(true); e.querySelectorAll('rt').forEach(x => x.remove()); return e.textContent; }, q), sel = () => p.locator('#pgl button[aria-pressed=true]').count();
    await p.goto(base + '/asobu/data/rules.json'); await p.evaluate(a => localStorage.setItem('qa_ext', JSON.stringify({ api: a, key: 'F' })), base + '/api');
    // リモコンの中の部品だけを動かす（端末の一覧は作り物）
    const rimo = async () => { await p.goto(base + '/enkaku/'); await p.waitForTimeout(600); await p.evaluate(() => { document.querySelector('#kmw').classList.remove('shut'); const el = document.createElement('div'); document.querySelector('#kd').replaceWith(el); el.id = 'kd'; PdfOya.start(el, { say: () => {}, kids: () => [{ key: 'a1', label: 'アオ', g: 3 }, { key: 'b2', label: 'ミドリ', g: 2 }, { key: 'c3', label: 'モモ', g: 0, y: 5 }] }); el.scrollIntoView(); }); };
    await rimo(); is(tag + 'ボタン', await p.locator('#kd [data-p] span').allTextContents(), ['アオ3年生', 'ミドリ2年生', 'モモ5歳']); await look('リモコン'); await p.locator('#kd button').nth(1).click(); await p.waitForURL('**/asobu/toru/#oya'); await p.waitForSelector('#s1:not([hidden])');
    is(tag + 'だれの宿題か', await tx('#wg'), 'ミドリの宿題を、iPadへ届けます'); is(tag + '名前がアドレスに無い', /ミドリ|%E3/.test(p.url()), false); await look('PDFを選ぶ');
    await p.setInputFiles('#pdf', P7); await p.waitForFunction(() => document.querySelectorAll('#pgl button').length === 7); is(tag + '全部えらばれている', [await sel(), await tx('#pgk')], [7, '7ページを iPadへ届ける']); await p.locator('#pgl button').nth(6).click(); is(tag + '1つ外す', [await sel(), await tx('#pgk')], [6, '6ページを iPadへ届ける']); await look('ページ');
    await p.click('#pgk'); await p.waitForSelector('#pr:not([hidden])'); await look('読む'); await p.waitForSelector('#ok:not([hidden])'); is(tag + '届いた', await tx('#okt'), 'ミドリの宿題を、iPadへ届けました。'); await look('届いた');
    is(tag + '6つ・2年生', [save.length, save.every(x => x.g === 2 && !x.w)], [6, true]);
    // 小2のiPadで出る順。toMake の番号は頼んだ順（3つ並べて読む）なので、番号の大きい順＝ページの順
    is(tag + 'ページの順の番号', save.slice().sort((a, b) => a.id < b.id ? 1 : -1).map(x => parseInt(x.id.slice(-2), 16)), [255, 254, 253, 252, 251, 250]); is(tag + '同じまとまり', new Set(save.map(x => x.id.slice(0, 11))).size, 1);
    is(tag + '名前を送っていない', /ミドリ|アオ/.test(JSON.stringify(save)), false);
    // 次の子のPDF：読んでいる途中で閉じて、リモコンから もう一度開く
    await rimo(); await p.locator('#kd button').nth(0).click(); await p.waitForSelector('#s1:not([hidden])'); is(tag + '次の子', await tx('#wg'), 'アオの宿題を、iPadへ届けます'); save = []; slow = 1500; await p.setInputFiles('#pdf', P7); await p.waitForFunction(() => document.querySelectorAll('#pgl button').length === 7); await p.click('#pgk'); await p.waitForSelector('#pr:not([hidden])'); await p.waitForTimeout(2500); const n0 = save.length; await p.close({ runBeforeUnload: false }); slow = 150;
    p = await cx.newPage(); wire(p); await p.goto(base + '/asobu/toru/'); await p.waitForSelector('#ok:not([hidden])'); is(tag + '閉じた続き', [n0, save.length, new Set(save.map(x => x.id)).size, save.every(x => x.g === 3), await tx('#okt')], [0, 7, 7, true, 'アオの宿題を、iPadへ届けました。']);
    // 続きが ほかの子の分でも、その後は いま選んだ子にもどる
    slow = 1500; await rimo(); await p.locator('#kd button').nth(1).click(); await p.waitForSelector('#s1:not([hidden])'); await p.setInputFiles('#pdf', P7); await p.waitForFunction(() => document.querySelectorAll('#pgl button').length === 7); for (let i = 6; i > 1; i--) await p.locator('#pgl button').nth(i).click(); save = []; await p.click('#pgk'); await p.waitForSelector('#pr:not([hidden])'); await p.waitForTimeout(700); await p.close({ runBeforeUnload: false }); slow = 150;
    p = await cx.newPage(); wire(p); await rimo(); await p.locator('#kd button').nth(0).click(); await p.waitForSelector('#ok:not([hidden])'); is(tag + '前の子の続き', [await tx('#okt'), save.length, save.every(x => x.g === 2), await tx('#wg')], ['ミドリの宿題を、iPadへ届けました。', 2, true, 'アオの宿題を、iPadへ届けます']);
    // 多すぎるPDF：今日の残りまでが選ばれる
    left = 27; await rimo(); await p.locator('#kd button').nth(0).click(); await p.waitForSelector('#s1:not([hidden])'); await p.waitForTimeout(500); await p.setInputFiles('#pdf', P45); await p.waitForSelector('#hb:not([hidden])'); await p.click('#hba'); await p.waitForFunction(() => document.querySelectorAll('#pgl button').length === 45, null, { timeout: 60000 }); is(tag + '残りまで', [await sel(), /あと27ページです（はじめの27ページ/.test(await tx('#pgt'))], [27, true]); await p.evaluate(() => scrollTo(0, 0)); await look('多いPDF');
    await p.click('#bk'); await p.waitForSelector('#s1:not([hidden])');
    // 5歳：字の問題は1つも送らず、種類と段だけ。小学生の紙・表紙は、わけを言って外す
    const Q = [['3と 2を あわせると？', '5', '4', '6', 'x']], Z = [{ kind: 'ten', lv: 3 }, { kind: 'meiro', lv: 5 }, { ka: 'sansu', q: Q, n: 1 }, { ka: 'kokugo', q: Q, n: 1 }, { ka: '', q: Q, n: 1 }, { ka: 'kokugo', q: Q, n: 1, grade: 3 }, { kind: 'cover', book: {} }]; small = Z.slice(); save = []; slow = 0; left = 40;
    await rimo(); await p.locator('#kd button').nth(2).click(); await p.waitForSelector('#s1:not([hidden])'); is(tag + '5歳', await tx('#wg'), 'モモの宿題を、iPadへ届けます'); await p.setInputFiles('#pdf', P7); await p.waitForFunction(() => document.querySelectorAll('#pgl button').length === 7); await p.click('#pgk'); await p.waitForSelector('#ok:not([hidden])'); await look('5歳に届いた');
    is(tag + '5歳へ送った物', save.map(x => x.t).sort(), ['chi5:kazu:0', 'chi5:kotoba:0', 'chi5:meiro:5', 'chi5:onaji:0', 'chi5:ten:3']); is(tag + '紙の文を送っていない', /あわせると|モモ/.test(JSON.stringify(save)), false); is(tag + '5歳の知らせ', [await tx('#oks'), /6ページ（小学生の紙のようです）、7ページ（表紙のページ）/.test(await tx('#ok'))], ['点つなぎ1ページ、めいろ1ページ、数える1ページ、仲間さがし1ページ、ことば1ページ。', true]); small = null; slow = 150;
    await rimo(); await p.locator('#kd button').nth(0).click(); await p.waitForSelector('#s1:not([hidden])'); await p.setInputFiles('#pdf', P1); await p.waitForFunction(() => document.querySelectorAll('#pgl button').length === 1); is(tag + '1ページのPDF', await tx('#pgk'), '1ページを iPadへ届ける'); await look('1ページ'); await p.click('#pgx'); await p.waitForSelector('#s1:not([hidden])'); await p.click('#bk'); await p.waitForURL('**/enkaku/'); is(tag + 'もどる＝リモコン', new URL(p.url()).pathname, '/enkaku/'); await cx.close();
  }
  await br.close(); srv.close(); console.log(bad ? 'NG ' + bad : '全部 ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log(e.message); process.exit(1); });
