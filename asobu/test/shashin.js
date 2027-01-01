// 撮った写真の確認：2枚続けて撮る（iPad 第6世代に近い、800万画素の写真と 1080p のカメラ）。真っ白・真っ暗は送れない、ぼけは知らせる、絵が空になった時は作り直す
// PLAYWRIGHT=… node asobu/test/shashin.js <qaフォルダ> [写真の出力先]　（本物の iPad の Safari ではないので、メモリ不足そのものは調べられない）
require('./tobasu.js');   // 始まりの物語は、全部とばす
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process'), pw = require(process.env.PLAYWRIGHT || 'playwright'), ROOT = path.resolve(process.argv[2] || '.'), OUT = process.argv[3], TMP = fs.mkdtempSync('/tmp/shashin');
let bad = 0; const is = (k, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); };
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const srv = http.createServer((q, r) => {
  if (q.url === '/api') { let b = ''; q.on('data', c => b += c).on('end', () => { const m = JSON.parse(b); if (m.fn !== 'toMake') r.end(JSON.stringify({ res: m.fn === 'toInfo' ? { ready: 1, left: 30 } : [] })); }); return; }   // 読む仕事は返事をしない（ここでは撮る所だけを見る）
  let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); });
});
setTimeout(() => { console.log('時間切れ'); process.exit(2); }, 200000);
(async () => {
  await new Promise(ok => srv.listen(0, ok)); const base = 'http://127.0.0.1:' + srv.address().port;
  const paper = (n, c) => '<body style="margin:0;background:#4a3524"><div style="position:absolute;left:300px;top:50px;width:700px;height:860px;background:#f6f4ee;color:' + c + ';transform:rotate(' + (n * 3 - 5) + 'deg);font:34px/2.1 sans-serif;padding:30px;box-sizing:border-box"><b>さんすう ' + n + '</b>' + (c ? [1, 2, 3, 4, 5, 6, 7, 8].map(i => '<div>(' + i + ') ' + n + i + ' ＋ 9 ＝</div>').join('') : '') + '</div>';
  const b0 = await pw.chromium.launch(), g = await b0.newPage({ viewport: { width: 1306, height: 980 }, deviceScaleFactor: 2.5 }), F = {}, cap = async (k, h) => { await g.setContent(h); F[k] = TMP + '/' + k + '.jpg'; await g.screenshot({ path: F[k], type: 'jpeg', quality: 90 }); };
  await cap('p1', paper(1, '#222')); await cap('p2', paper(2, '#222')); await cap('shiro', '<body style="background:#f4f3ef">'); await cap('kami', paper(1, 'transparent'));
  await cap('te', '<body style="background:#4a3524"><div style="width:900px;height:900px;background:#caa184">'); await b0.close(); const ff = a => cp.execFileSync('ffmpeg', ['-v', 'error', '-y'].concat(a)); F.boke = TMP + '/boke.jpg'; ff(['-i', F.p1, '-vf', 'gblur=sigma=16', '-q:v', '3', F.boke]); F.kuro = TMP + '/kuro.jpg'; ff(['-i', F.p1, '-vf', 'eq=brightness=-0.42:contrast=0.35', '-q:v', '3', F.kuro]);
  // 映像：何も書いていない紙 → 1枚目 → 手でめくる → 2枚目
  const sc = ',scale=1440:1080,pad=1920:1080:240:0:color=0x4a3524'; ff(['-loop', '1', '-t', '4', '-i', F.kami, '-loop', '1', '-t', '6', '-i', F.p1, '-loop', '1', '-t', '1', '-i', F.te, '-loop', '1', '-t', '6', '-i', F.p2, '-filter_complex', '[0]null' + sc + '[a];[1]null' + sc + '[b];[2]null' + sc + '[t];[3]null' + sc + '[c];[a][b][t][c]concat=n=4:v=1,fps=8,format=yuvj420p', '-c:v', 'mjpeg', '-q:v', '4', TMP + '/v.mjpeg']);
  const br = await pw.chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + TMP + '/v.mjpeg'] });
  const cx = await br.newContext({ viewport: { width: 810, height: 1010 }, hasTouch: true, isMobile: true }), p = await cx.newPage(); await require('./_iri.js')(p); p.setDefaultTimeout(45000); p.on('pageerror', e => { bad++; console.log('ERR', e.message); });
  await p.goto(base + '/asobu/toru/'); await p.evaluate(api => localStorage.setItem('qa_ext', JSON.stringify({ api, key: 'x' })), base + '/api');
  await p.goto(base + '/asobu/'); await p.waitForSelector('#go'); await p.evaluate(async () => { const j = async f => (await fetch('data/' + f)).json(), C = GameCore.make(await j('rules.json'), GameRules, await j('town.json'), QuizKyouka), s = C.newSave(5); s.hero.name = 'アオ'; s.hero.grade = 2; s.friend = 'p1'; s.friends = ['p1']; s.seen = { intro: 1 }; s.pack = { g: 2, st: {} }; GameSave.use('main'); await GameSave.put(s); });
  const open = async () => { if (await p.evaluate(() => !!window.Yomu)) await p.evaluate(() => Yomu.end()); await p.goto(base + '/asobu/toru/?x=' + Math.random() + '#w=main'); await p.waitForSelector('#s1:not([hidden])'); };
  const st = () => p.evaluate(() => { const t = document.getElementById('rvt').cloneNode(true); t.querySelectorAll('rt').forEach(x => x.remove()); return [t.textContent.replace(/\s/g, ''), document.getElementById('rvy').hidden, Yomu.list().length]; });
  const shot = async (id, f, k) => { await p.setInputFiles(id, f); await p.waitForSelector('#rv:not([hidden])'); if (OUT) { await p.waitForTimeout(300); await p.screenshot({ path: OUT + '/' + k + '.png' }); } return st(); };
  // 出来た写真が、撮った紙と同じか（字のある所の割合）
  const inkOf = () => p.evaluate(async () => { const r = []; for (const x of await Yomu.shots()) { const m = await createImageBitmap(new Blob([x.b])); r.push([Scan.check(m, m.width, m.height).st, x.w > 900]); } return r; });
  await open(); let v = await shot('#cam', F.p1, '1_いい'); is('1枚目は「これでいい？」', [v[1], v[2]], [false, 0]); await p.click('#rvn'); is('撮り直すと、入らない', [await p.isVisible('#rv'), await p.isVisible('#s1'), (await st())[2]], [false, true, 0]);
  await shot('#cam', F.p1, 'x'); await p.click('#rvy'); await p.waitForSelector('#ty:not([hidden])'); v = await shot('#cam3', F.p2, '2_いい'); is('2枚目も「これでいい？」', [v[1], v[2]], [false, 1]); await p.click('#rvy'); await p.waitForFunction(() => Yomu.list().length === 2); is('2枚とも、字が写っている', await inkOf(), [['', true], ['', true]]);
  for (const [k, re, hide] of [['shiro', /字が見えない/, true], ['kami', /字が見えない/, true], ['kuro', /暗くて/, true], ['boke', /ぼけて/, false]]) { v = await shot('#cam3', F[k], '3_' + k); is(k, [re.test(v[0]), v[1], v[2]], [true, hide, 2]); await p.click('#rvn'); await p.waitForSelector('#rv', { state: 'hidden' }); await p.waitForTimeout(400); }
  is('だめな写真は1枚も入らない', (await st())[2], 2); if (OUT) await p.screenshot({ path: OUT + '/4_一覧.png' });
  // 大きい絵だけが空になる端末のまね：小さく作り直して、字が残る
  await open(); await p.evaluate(() => { const o = HTMLCanvasElement.prototype.toBlob; let n = 0; HTMLCanvasElement.prototype.toBlob = function (f, t, q) { if (n++ === 0) { const x = this.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, this.width, this.height); } return o.call(this, f, t, q); }; });
  v = await shot('#cam', F.p1, '5_作り直し'); is('絵が空になったら、作り直す', v[1], false); await p.click('#rvy'); await p.waitForFunction(() => Yomu.list().length); is('作り直した写真に字がある', (await inkOf())[0][0], '');
  // カメラ（1080p）：何も書いていない紙では撮らない。2枚続けて撮れる
  await open(); await p.locator('#bkl [data-b=pri]').click(); await p.waitForSelector('#cv:not([hidden])'); for (let i = 0; i < 2; i++) { await p.waitForSelector('#rv:not([hidden])'); v = await st(); is('カメラ ' + (i + 1) + '枚目：字のある紙だけ', [v[1], v[2]], [false, i]); if (OUT) await p.screenshot({ path: OUT + '/6_カメラ' + (i + 1) + '.png' }); await p.click('#rvy'); await p.waitForFunction(n => Yomu.list().length === n, i + 1); }
  is('カメラの2枚とも、字が写っている', (await inkOf()).map(x => x[0]), ['', '']); await p.click('#cvg'); await p.waitForSelector('#ty:not([hidden])'); is('カメラは止まっている', await p.evaluate(() => document.getElementById('cvv').srcObject), null);
  console.log(bad ? 'NG ' + bad : 'OK'); await br.close(); fs.rmSync(TMP, { recursive: true }); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('とまった', e.stack.slice(0, 900)); process.exit(1); });
