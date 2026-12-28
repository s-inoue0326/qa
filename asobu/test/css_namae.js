// 画面いっぱいに広がる class（position:fixed;inset:0）と同じ名前を、ほかのファイルが小さな部品に使っていないか。 node asobu/test/css_namae.js
// 2026-12-28：densetsu.js の「.dn」が、仲間の画面の「下がる」・店の「よわい」・手書きの合格の印に当たり、画面が青むらさき1色になった
var fs = require('fs'), path = require('path'), D = path.join(__dirname, '..'), F = [], bad = 0;
['js', 'mini', 'race', 'tochi'].forEach(function (d) { fs.readdirSync(path.join(D, d)).forEach(function (f) { if (/\.(js|css)$/.test(f)) F.push(d + '/' + f); }); }); F.push('index.html');
var T = F.map(function (f) { return fs.readFileSync(path.join(D, f), 'utf8'); }), big = {};
T.forEach(function (t, i) { var re = /(?:^|[}'"\n,])\s*\.([a-zA-Z][\w-]*)\{position:fixed;[^}]*?inset:0/g, m; while ((m = re.exec(t))) (big[m[1]] = big[m[1]] || []).push(F[i]); });
Object.keys(big).forEach(function (c) {
  if (c === 'ov' || c === 'yrd') return;         // ov＝みんなで使う、重ねる画面の台。yrd＝夜の画面と親の確認（kagi.js）が、わざと同じ見た目を使う
  T.forEach(function (t, i) { if (big[c].indexOf(F[i]) >= 0 || F[i] === 'index.html') return; if (new RegExp('class(?:Name)?\\s*=\\s*\\\\?["\'](?:[^"\'<>]* )?' + c + '[ "\']|classList\\.(?:add|toggle)\\([^)]*["\']' + c + '["\']').test(t) && big[c].indexOf('index.html') < 0) { bad++; console.log('NG', '.' + c, big[c].join(), '→', F[i]); } });
});
console.log(Object.keys(big).length + '個', bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
