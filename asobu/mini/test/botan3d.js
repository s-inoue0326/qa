// 3Dの歩く遊びの ボタンが そろっているかの点検（本人 12-28・12-29「3Dは 基本的に 同じようなボタンで そろえる」）。node asobu/mini/test/botan3d.js
//  決まり：オレンジ「とぶ」と 青「たたく」を、いつも 同じ場所・同じ見た目で出す。出さない遊びは、下の NASHI に 理由を書く。書かずに 消すと ここで止まる
const fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '../..'); let bad = 0; const ng = (...a) => { bad++; console.log('だめ', ...a); };
const NASHI = {
  'mini/sora.js': '空を飛ぶ遊び。敵も たたく物も 無く、押しても 何も起きないボタンになる',
  'aruku/index.html': '歩き方を ためす 大人用のページ',
  'mini/yuki.js': '両手で 雪玉を ころがす遊び。敵も たたく物も 無い'
};
// 見た目（css）で かくしてよい所
const KAKUSU = {
  '.hz-f .ar-j': '星の戦闘機で 飛んでいる間。とぶ物が無いので、青の「うつ」だけにする',
  '.hz-f .ar-a b': '同じ所。言葉を「うつ」に かえるため', '.hz-f .ar-a svg': '同じ所。絵を ねらいの印に かえるため',
  '.no-on .ar-j': '新幹線・飛行機に 乗っている間。歩けないので、乗り物の ボタンだけにする', '.no-on .ar-a': '同じ所',
  '.hz-v .ar': '星の地図を 上から見せている間。歩けないので 操作の盤ごと 出さない'
};
const list = d => fs.readdirSync(path.join(R, d)).filter(f => /\.(js|css|html)$/.test(f)).map(f => d + '/' + f), all = ['js', 'mini', 'tochi', 'aruku'].reduce((l, d) => l.concat(list(d)), []), used = {};
all.forEach(f => {
  const s = fs.readFileSync(path.join(R, f), 'utf8');
  if (!f.endsWith('.css') && /Aruku3D/.test(s) && f !== 'js/aruku3d.js') { if (/\bact['"]?:\s*(false|0|null|!1|undefined)\b/.test(s)) { if (NASHI[f]) used[f] = 1; else ng(f, '「たたく」を 消している。理由が あるなら NASHI に書く'); } }
  if (f.endsWith('.css')) for (const m of s.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (/(display:\s*none|visibility:\s*hidden|opacity:\s*0\s*(;|$)|font-size:\s*0|scale\(0\))/.test(m[2])) m[1].split(',').forEach(q => { q = q.trim(); if (/\.ar(-[ajb])?(:[^ ]+)?( b| svg)?$/.test(q)) { if (KAKUSU[q]) used[q] = 1; else ng(f, q, '見た目で かくしている。理由が あるなら KAKUSU に書く'); } });
});
Object.keys(NASHI).concat(Object.keys(KAKUSU)).forEach(k => { if (!used[k]) ng(k, 'もう 消していない。表から はずす'); });
const a = fs.readFileSync(path.join(R, 'js/aruku3d.js'), 'utf8'); if (!/o\.act !== false \?/.test(a)) ng('aruku3d.js', '「たたく」は 何も書かなければ 出る、のまま にする'); ['<b>たたく</b>', '<b>とぶ</b>', 'background:#2f86e8', 'background:#ff8a1f'].forEach(t => { if (!a.includes(t)) ng('aruku3d.js', t, 'が無い'); });
// どのボタンにも 絵と言葉の両方
['mini/sora.js', 'mini/yuki.js'].forEach(f => { if ((fs.readFileSync(path.join(R, f), 'utf8').match(/<\/svg><b>(はやく|できた)<\/b>/g) || []).length < 1) ng(f, 'ボタンの言葉が 無い'); });
// 場所・大きさを 遊びごとに変えない
const UGOKU = { '.tc .ar-a': '「自分の家」。棚のタブと 重ならないよう、8だけ 上へ' };
all.filter(f => f.endsWith('.css')).forEach(f => { for (const m of fs.readFileSync(path.join(R, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]*\.ar-[aj]\s*(?:,[^{}]*)?)\{([^{}]*)\}/g)) if (/(^|;)\s*(left|right|top|bottom|inset|margin|width|height|transform|scale):/.test(m[2]) && !UGOKU[m[1].trim()]) ng(f, m[1].trim(), '場所や大きさを 変えている'); });
console.log(bad ? 'NG ' + bad : 'OK 3Dの遊びの ボタン（なし ' + Object.keys(NASHI).length + 'つ・かくす ' + Object.keys(KAKUSU).length + 'か所は 理由つき）'); process.exit(bad ? 1 : 0);
