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
// 2026-12-29：宝箱の子（aida.js）の「.hkb」が、知らせるボタン（houkoku.js）の名前に当たって「！」が押せず、「もどる？」（tochu.js）と 家（tochi.js）の見た目の id が同じで、家では その札が見えなかった（本人「戻るが押せない」）
// ① 画面に固定する（position:fixed）同じ名前を、2つのファイルが別々に決めていないか  ② 見た目（style・link）の同じ id を、2つのファイルが使っていないか
function two(re, w) { var h = {}; T.forEach(function (t, i) { var m, r = new RegExp(re, 'g'); while ((m = r.exec(t))) { h[m[1]] = h[m[1]] || []; if (h[m[1]].indexOf(F[i]) < 0) h[m[1]].push(F[i]); } }); Object.keys(h).forEach(function (c) { if (h[c].length > 1 && c !== 'ov' && c !== 'yrd') { bad++; console.log('NG', w, c, h[c].join()); } }); }
two(/(?:^|[}'"\n,])\s*\.([a-zA-Z][\w-]*)\{[^}]*?position:fixed/.source, '固定'); two(/\.id = ['"]([\w-]*css)['"]/.source, 'id');
// ③ 枝を合わせた時の印（<<<<<<< など）の消しわすれ。見た目の決まりが、そこから先 効かなくなる
['index.html'].concat(require('fs').readdirSync(require('path').join(process.argv[2] || '.', 'asobu/js')).map(function (f) { return 'js/' + f; })).forEach(function (f) { if (/\.(js|html)$/.test(f) && /^(<{7}|>{7}|\|{7}|={7}$)/m.test(require('fs').readFileSync(require('path').join(process.argv[2] || '.', 'asobu', f), 'utf8'))) { bad++; console.log('NG 合流の印', f); } });
// ④ 位の部屋の絵（kurai.js）は、3Dの遊び・戦い・家の どこからでも開く。どこかのファイルが 同じ名前だけの決まり（.ar{position:absolute;inset:0} など）を持つと、絵が画面いっぱいに くずれる（2026-12-30）。名前1つだけの決まりを、全部のファイルから さがす
(function () {
  var fs = require('fs'), path = require('path'), A = path.join(process.argv[2] || '.', 'asobu'), K = {}, t = fs.readFileSync(A + '/js/kurai.js', 'utf8'), m, Y = 'k0 k1 k2 hot x b c m to k yoko hiku krz kita hika tobu ita dai ok ya'.split(' '), re = /class="([^"<>]*)|className = '([^']*)|\? ' ?([a-z][a-z ]*)' :|classList\.(?:add|toggle)\('([a-z]+)'/g;
  Y.forEach(function (c) { K[c] = 1; });   // その場で組み立てる名前
  while ((m = re.exec(t))) (m[1] || m[2] || m[3] || m[4] || '').replace(/'[^']*'/g, function (v) { return ' ' + v.slice(1, -1) + ' '; }).split(/[^\w-]+/).forEach(function (c) { if (/^[a-z][a-z0-9]*$/.test(c) && !/^(ov|go|nu|i|j|n|r|hid|ans|hot|length|undefined)$/.test(c)) K[c] = 1; });
  (function walk(d) { fs.readdirSync(d).forEach(function (f) { var p = path.join(d, f); if (fs.statSync(p).isDirectory()) { if (!/^(test|img|se|bgm|lib|toru|oya|enkaku)$/.test(f)) walk(p); return; } if (!/\.(js|css)$/.test(f) || /kurai\.js$/.test(f)) return; var s = fs.readFileSync(p, 'utf8'), r = /([^{}'"`;\n]+)\{[^{}]*:[^{}]*/g, q; while ((q = r.exec(s))) q[1].split(',').forEach(function (e) { e = /^\.([a-z][a-z0-9]*)$/.exec(e.trim()); if (e && K[e[1]]) { bad++; console.log('NG kurai と同じ名前', path.relative(A, p), '.' + e[1], q[0].slice(0, 90)); } }); }); })(A);
})();
// ⑤ かけ算の紙の形（kakekami.js）の .kk… と同じ名前を、ほかのファイルが使っていないか。たし算の字が切れ、番号が丸から はみ出した（.kks・.kkn が kazukae.js と同じ、2026-12-31）
(function () { var k = F.indexOf('js/kakekami.js'), S = {}; (T[k].match(/\.kk[a-z0-9]+/g) || []).forEach(function (c) { S[c] = 1; }); Object.keys(S).forEach(function (c) { T.forEach(function (t, i) { if (i !== k && new RegExp('\\' + c + '(?![\\w-])[^;{}\'"]*\\{').test(t)) { bad++; console.log('NG kakekami と同じ名前', c, F[i]); } }); }); })();
console.log(Object.keys(big).length + '個', bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
