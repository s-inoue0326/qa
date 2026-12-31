// 始まりの案内の文の点検：node asobu/mini/test/annai.js（どの遊びにも文があるか・ふりがなの書き忘れ・声の長さ・手本の名前）
var fs = require('fs'), path = require('path'), D = path.join(__dirname, '..'), M = require('../bun.js'), A = require('../../js/annai.js'), ng = 0, max = 0;
function bad(s) { ng++; console.log('NG ' + s); }
var ids = (fs.readFileSync(path.join(D, 'mini.js'), 'utf8').match(/\{ id: '[a-z0-9]+', n:/g) || []).map(function (s) { return s.split("'")[1]; });
// 声の長さの見積もり：yomi.js の速さ 0.9 で 1秒に およそ6.5音。「、」0.25秒、「。」0.5秒。本物の声では測っていない
function sec(s) { s = s.replace(/([一-龥々]+)《([^》]+)》/g, '$2'); return s.replace(/[^ぁ-んァ-ヶー0-9]/g, '').replace(/[ゃゅょャュョ]/g, '').replace(/[0-9]/g, 'にん').length / 6.5 + (s.match(/、/g) || []).length * 0.25 + (s.match(/。/g) || []).length * 0.5; }
ids.forEach(function (id) {
  if (!M.all[id]) return bad(id + '：文が無い');
  (id === 'beat' ? [0, 1, 2, 3, 4] : [0, 1, 2, 3]).forEach(function (men) { [true, false].forEach(function (small) { [1, 2, 3, 4].forEach(function (n) {
    var b = M.of(id, small, n, { k: 5, men: men }), t = sec(b.goal) + sec(b.how) + sec(b.more), w = id + (small ? ' 5・6さい' : ' 小学生') + ' ' + n + '人 面' + men;
    if (n === 1) { max = Math.max(max, t); if (!men) console.log(w + '：目的 ' + sec(b.goal).toFixed(1) + '秒・全部 ' + t.toFixed(1) + '秒'); } if (t > (n > 1 ? 17 : 15)) bad(w + '：長い ' + t.toFixed(1) + '秒');
    [b.goal, b.how, b.more].forEach(function (s) { if (/undefined|NaN/.test(s)) bad(w + '：' + s); var r = s.replace(/[一-龥々]+《[ぁ-ん]+》/g, ''); if (/[一-龥々《》]/.test(r)) bad(w + '：ふりがなが無い ' + r); if (s && !/。$/.test(s)) bad(w + '：文の終わり ' + s); });
    /* グライダーは「旗まで」が 目的 */ if (id !== 'sora' && !/[0-9]/.test(b.goal)) bad(w + '：いくつ が無い'); if (!A.TE[b.te.k] || b.te.m.some(function (m) { return m && !A.MONO[m.replace('!', '')]; }) || /undefined/.test(A.demo(b.te))) bad(w + '：手本の名前');
  }); }); });
});
Object.keys(M.all).forEach(function (id) { if (ids.indexOf(id) < 0) console.log('（一覧に無い文：' + id + '）'); });
// 床の絵：絵が2〜3こ・12文字まで・漢字なし・絵の名前がある
global.Annai = A; var Y = require('../../js/yuka.js'); Object.keys(M.YUKA).forEach(function (id) { Object.keys(M.YUKA[id]).forEach(function (k) { var l = M.YUKA[id][k], t = l[l.length - 1], e = l.slice(0, -1), w = '床の絵 ' + id + ' ' + k + '：'; if (e.length < 2 || e.length > 3) bad(w + '絵の数'); e.forEach(function (n) { if (!Y.has(n)) bad(w + '無い絵 ' + n); }); if (t.replace(/ /g, '').length > 12 || /[^ぁ-んァ-ヶー0-9 ]/.test(t)) bad(w + t); }); });
// 動画：文の長さ・ふりがな・場面の数・ファイルがあるか
var DG = require('../douga/douga.js').all; Object.keys(DG).forEach(function (id) { var v = DG[id], w = '動画 ' + id + '：', t = v.s.reduce(function (a, s) { return a + sec(s); }, 0); if (v.at.length !== v.s.length + 1) bad(w + '場面と文の数'); if (!fs.existsSync(path.join(D, 'douga', id + '.mp4'))) bad(w + 'ファイルが無い'); if (t > 17) bad(w + '文が長い ' + t.toFixed(1) + '秒'); if (v.at[v.at.length - 1] > 20) bad(w + '動画が長い'); v.s.forEach(function (s) { var r = s.replace(/[一-龥々]+《[ぁ-ん]+》/g, ''); if (/[一-龥々《》]/.test(r)) bad(w + 'ふりがなが無い ' + r); }); console.log(w + '動画 ' + v.at[v.at.length - 1] + '秒・声 ' + t.toFixed(1) + '秒'); });
console.log(ng ? ng + 'こ NG' : 'ok：' + ids.length + '本、いちばん長い案内 ' + max.toFixed(1) + '秒'); process.exit(ng ? 1 : 0);
