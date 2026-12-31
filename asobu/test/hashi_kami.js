// 橋の紙を PDF にして、板の長さを測る。node asobu/test/hashi_kami.js <repo> <写真の出力先>
const fs = require('fs'), path = require('path'), cp = require('child_process'), root = path.resolve(process.argv[2] || '.'), out = process.argv[3] || '/tmp', d = root + '/asobu/hashi/', H = require(d + 'hashi.js');
cp.execFileSync('google-chrome', ['--headless', '--no-sandbox', '--no-pdf-header-footer', '--allow-file-access-from-files', '--print-to-pdf=' + d + 'kami.pdf', 'file://' + d + 'kami.html'], { stdio: 'ignore' });
cp.execFileSync('pdftoppm', ['-r', '254', '-gray', '-png', d + 'kami.pdf', out + '/kami']);   // 254dpi＝1mm が10px
for (const p in H.PAPERS) { const P = H.PAPERS[p], s = P.n.reduce((a, _, i) => a + H.len(p, i), 0); if (s !== 450) { console.log('NG 合計', p, s); process.exitCode = 1; } }
console.log(fs.readdirSync(out).filter(f => /^kami.*png$/.test(f)).join(' '), cp.execSync('pdfinfo ' + d + 'kami.pdf | grep -E "Pages|Page size"').toString());
