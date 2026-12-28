// 始まりの案内の点検：node asobu/race/test/annai.js（ふりがなの書き忘れ・声の長さ・手本の絵）。長さの見積もりは ../../mini/test/annai.js と同じ
var M = require('../bun.js'), A = require('../../js/annai.js'), ng = 0, max = 0;
function bad(s) { ng++; console.log('NG ' + s); }
function sec(s) { s = s.replace(/([一-龥々]+)《([^》]+)》/g, '$2'); return s.replace(/[^ぁ-んァ-ヶー0-9A-Z]/g, '').replace(/[ゃゅょャュョ]/g, '').replace(/[0-9A-Z]/g, 'にん').length / 6.5 + (s.match(/、/g) || []).length * 0.25 + (s.match(/。/g) || []).length * 0.5; }
M.all.forEach(function (k) { [1, 2, 3, 4].forEach(function (n) { [0, 1].forEach(function (auto) { [false, true].forEach(function (pad) {
  if ((k === 'party') !== n > 1) return; var b = M.of(k, { n: n, auto: auto, pad: pad }), w = k + ' ' + n + '人 自動' + auto + (pad ? ' コントローラー' : ''), t = sec(b.goal) + sec(b.how) + sec(b.more); max = Math.max(max, t); if (auto && !pad) console.log(w + '：目的 ' + sec(b.goal).toFixed(1) + '秒・全部 ' + t.toFixed(1) + '秒');
  if (t > (n > 1 ? 17 : 15)) bad(w + '：長い ' + t.toFixed(1) + '秒'); [b.goal, b.how, b.more].forEach(function (s) { var r = s.replace(/[一-龥々]+《[ぁ-ん]+》/g, ''); if (/[一-龥々《》]/.test(r) || /undefined/.test(s)) bad(w + '：ふりがな ' + r); if (k === 'small' && /[一-龥]/.test(s)) bad(w + '：漢字'); if (s && !/。$/.test(s)) bad(w + '：文の終わり'); });
}); }); }); });
var D = require('../douga/douga.js'), fs = require('fs'), path = require('path'); ['solo', 'cup', 'small', 'vs'].forEach(function (k) {   // 動画の文：場面の数・声の長さ・ふりがな・ファイル
  var v = D.of(k, { auto: 1 }), w = '動画 ' + k, t; if (!v) return bad(w + '：場面の数が合わない'); t = v.s.reduce(function (n, s) { return n + sec(s); }, 0); console.log(w + '：声 ' + t.toFixed(1) + '秒・動画 ' + v.at[v.at.length - 1] + '秒'); if (t > 15) bad(w + '：長い'); if (!fs.existsSync(path.join(__dirname, '..', v.src.split('?')[0]))) bad(w + '：動画が無い');
  v.s.forEach(function (s) { if (/[一-龥々《》]/.test(s.replace(/[一-龥々]+《[ぁ-ん]+》/g, '')) || k === 'small' && /[一-龥]/.test(s) || !/。$/.test(s)) bad(w + '：' + s); });
}); if (D.of('party', { auto: 1 }) || D.of('solo', { auto: 1, pad: true }) || D.of('solo', { auto: 0 })) bad('操作がちがう時は動画を出さない');
M.put(A); if (!/rcd-car/.test(A.demo({ k: 'race', m: ['L'] })) || !/M17 34V9/.test(A.demo({ k: 'race', m: [''] }))) bad('手本の絵'); console.log(ng ? ng + 'こ NG' : 'ok：いちばん長い案内 ' + max.toFixed(1) + '秒'); process.exit(ng ? 1 : 0);
