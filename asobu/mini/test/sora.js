// すいすい グライダー（島の旗まで）の点検：node asobu/mini/test/sora.js
//   言葉と声が そろっているか・前の形（輪の数・手紙・燃料）の 残りが無いか
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), s = fs.readFileSync(path.join(R, 'sora.js'), 'utf8'); let bad = 0; const ng = m => { bad++; console.log('NG', m); };
const BUN = new Function('return ' + s.match(/var BUN = (\{.*?\});/)[1])(), ids = Object.keys(BUN);
ids.forEach(k => { const f = path.join(R, 'koe/sora_' + k + '.mp3'); if (!fs.existsSync(f)) return ng('声が無い ' + k); const sec = fs.statSync(f).size * 8 / 64000; if (sec > BUN[k][1] + 0.6 || sec < BUN[k][1] - 0.9) ng(k + ' 声の長さ ' + sec.toFixed(2) + ' と 書いた長さ ' + BUN[k][1]); if (/[一-龥]/.test(BUN[k][0])) ng(k + ' 漢字がある（5・6さいも 同じ字）'); });
(s.match(/koe\('(\w+)'\)/g) || []).forEach(m => { if (!ids.includes(m.slice(5, -2))) ng('無い言葉 ' + m); });
if (!s.includes('VOICEVOX:九州そら')) ng('声の名前の表記が無い');
['SoraCore', 'Hokyu', 'fusen', 'tegami'].forEach(k => { if (s.includes(k)) ng('前の形の残り ' + k); });
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
