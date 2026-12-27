// すいすい グライダーの問題の点検：node asobu/mini/test/sora.js
var C = require('../sora_core.js'), bad = 0; function ng(m) { bad++; if (bad < 20) console.log('NG', m); }
['k', 'a', 'b', 'c', 'd'].forEach(function (lv) {
  var one = 0, sum = 0; for (var i = 0; i < 4000; i++) {
    var q = C.rings(lv), n = q.seq.length; q.seq.forEach(function (v, j) { if (v <= 0) ng(lv + ' 0より小さい ' + q.seq); if (j && Math.abs(v - q.seq[j - 1] - q.by) > 1e-6) ng(lv + ' きまり ' + q.seq); }); if (lv === 'k' ? q.dec.length : q.dec.length < 1) ng(lv + ' ちがう輪の数 ' + JSON.stringify(q)); q.dec.forEach(function (v) { if (q.seq.indexOf(v) >= 0) ng(lv + ' 同じ数 ' + JSON.stringify(q)); }); if (lv === 'a' && q.seq.some(function (v) { return v > 100; })) ng('1年に100より大きい数');
    var p = 1; for (var j = q.show; j < n; j++) p /= n - j + q.dec.length; sum += p;   // でたらめに くぐって 1度も まちがえない割合
    var land = C.lands(), used = [], here = 4; if (land.filter(Boolean).length !== 5 || land[4]) ng('目印'); for (j = 0; j < 2; j++) { var t = C.trip(lv, land, used, here); if (t.to === 4 || t.to === here || used.indexOf(t.to) >= 0 || !(t.to >= 0 && t.to < 9)) ng(lv + ' 行き先 ' + JSON.stringify(t)); if (lv === 'k' && !land[t.to]) ng('絵が無い'); if (t.how === 'dir') { var d = C.DIR.filter(function (x) { return x[0] === t.dir; })[0]; if (C.step(t.from, d, t.n) !== t.to || !land[t.from]) ng(lv + ' 方角 ' + JSON.stringify(t)); if (lv === 'c' && d[1] && d[2]) ng('3年に 八方位'); } used.push(t.to); here = t.to; }
  }
  console.log(lv, '例', C.rings(lv).seq.join(' '), '｜でたらめで輪が全部1回目に合う割合', (sum / 4000 * 100).toFixed(2) + '%', '｜', C.trip(lv, C.lands(), [], 4).text || '');
});
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
