// 世界の伝説の文の点検：node asobu/test/densetsu.js（ふりがな・声の長さ・名前の重なり・全部の遊びにあるか）
var fs = require('fs'), path = require('path'), D = require('../js/densetsu.js'), ng = 0, max = 0, name = {};
function bad(s) { ng++; console.log('NG ' + s); }
function sec(s) { s = s.replace(/([一-龥々]+)《([^》]+)》/g, '$2'); return s.replace(/[^ぁ-んァ-ヶー0-9]/g, '').replace(/[ゃゅょャュョ]/g, '').length / 6.5 + (s.match(/、/g) || []).length * 0.25 + (s.match(/[。！]/g) || []).length * 0.5; }   // mini/test/annai.js と同じ見積もり
var ids = Object.keys(D.all), mini = (fs.readFileSync(path.join(__dirname, '../mini/mini.js'), 'utf8').match(/\{ id: '[a-z0-9]+', n:/g) || []).map(function (s) { return s.split("'")[1]; });
mini.concat(['race', 'tochi', 'honster', 'kyo', 'cave', 'yubi']).forEach(function (id) { if (!D.has(id)) bad(id + '：伝説が無い'); });
ids.forEach(function (id) {
  var b = D.all[id]; ['w', 'a', 'e', 'l', 'm', 'z'].forEach(function (k) { if (!b[k]) return bad(id + '.' + k + ' が無い'); var r = b[k].replace(/[一-龥々]+《[ぁ-ん]+》/g, ''); if (/[一-龥々《》]/.test(r)) bad(id + '.' + k + '：ふりがな ' + r); });
  b.k.forEach(function (s) { if (/[一-龥々《》]/.test(s)) bad(id + '：5・6さいの文に漢字 ' + s); }); if (b.k.length !== 3) bad(id + '：k は3つ');
  [b.l + b.m, b.k[0] + b.k[1]].forEach(function (s, i) { var t = sec(s); max = Math.max(max, t); if (t > 11) bad(id + (i ? ' 5・6さい' : '') + '：長い ' + t.toFixed(1) + '秒'); });
  [b.l, b.m, b.z].concat(b.k).forEach(function (s) { if (!/[。！]$/.test(s)) bad(id + '：文の終わり ' + s); });
  [b.w, b.e].forEach(function (s) { if (name[s]) bad('名前の重なり ' + s); name[s] = 1; });
  if (b.pic && !fs.existsSync(path.join(__dirname, '../img/densetsu', id + '.webp'))) bad(id + '：絵が無い');
});
console.log(ng ? ng + 'こ NG' : 'ok：' + ids.length + 'の世界、いちばん長い声 ' + max.toFixed(1) + '秒'); process.exit(ng ? 1 : 0);
