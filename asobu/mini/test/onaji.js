// ゲームの中身は 全員同じか（本人 12-29「かえる内容は 学習内容のみ。ゲームの内容は同じ」）と、だれにでも出る助け（Aruku3D.tasuke）の点検。node asobu/mini/test/onaji.js
const fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '..'); let bad = 0; const ng = (...a) => { bad++; console.log('だめ', ...a); };
// 3Dの歩く遊びで、年齢や学年で 数（大きさ・速さ・時間）を変えている所。問題と 読む時間だけ ここに書いて 残す
const NOKOSU = {
  'hosi.js': ['X.small ? 6.5 : 5.5'],                 // 空を見せて 説明を読む時間
  'shima2.js': ["lv === 'k' ? 0.95 : 0.72", 'X.small ? 3800 : 1800'],   // すずの お手本を聞く 問題の速さ、声で読み終わるまで待つ時間
  'shima4.js': ["lv === 'k' ? 5 : 2"],                // かがみの なぞで「一度で できた」と数える回数
  'shima_core.js': ["lv === 'k' ? 4 : 5"],            // なぞの 段
  'yuki.js': ["lv === 'k' ? 3 : 2.86"],               // 長さの絵の 目もり
  'omoi.js': ['X.small ? 2 : 3']                      // おもいだし クイズの 問題の数
};
const G = fs.readdirSync(R).filter(f => /^(shima.*|umi|kazan|sora|hosi.*|kusa|machi|nihon|sekai|chizu|yuki|omoi)\.js$/.test(f));
G.forEach(f => { const s = fs.readFileSync(path.join(R, f), 'utf8'), l = (s.match(/(X\.small|lv === 'k') \? -?[\d.]+ : -?[\d.]+/g) || []); l.forEach(m => { if (!(NOKOSU[f] || []).includes(m)) ng(f, m, '年齢で ゲームの数を 変えている。助けは A.tk（Aruku3D.tasuke）で だれにでも出す'); }); (NOKOSU[f] || []).forEach(m => { if (!l.includes(m)) ng(f, m, 'もう無い。表から はずす'); }); });
// 表から引く形・小学生だけの形も見る
G.filter(f => !/^(chizu|omoi|yuki)/.test(f)).forEach(f => { const s = fs.readFileSync(path.join(R, f), 'utf8'); (s.match(/= ?\{ k: -?[\d.]+, a: -?[\d.]+[^}]*\}/g) || []).forEach(m => { if (!(NOKOSU[f] || []).includes(m)) ng(f, m, '段ごとの 数の表'); }); });
if (/X\.small && !f\.big/.test(fs.readFileSync(path.join(R, 'shima_teki.js'), 'utf8'))) ng('shima_teki.js', '5・6さいだけ 敵が ちがう');
if (require('../umi_core.js') && globalThis.UmiCore.need(true) !== globalThis.UmiCore.need(false)) ng('umi_core.js', 'しんじゅの数が ちがう');
// 助けの動き
globalThis.window = globalThis; const src = fs.readFileSync(path.join(R, '../js/aruku3d.js'), 'utf8'), i = src.indexOf('function tasuke()'), j = src.indexOf('\n  }\n', i) + 4, mk = new Function(src.slice(i, j) + '; return tasuke;')();
const run = (T, s, idle) => { for (let k = 0; k < s * 30; k++) T.tick(1 / 30, idle || 0); }, ok = (n, v) => { if (!v) ng('助け', n); };
{ const T = mk(); T.hit(0, 0); run(T, 3); ok('1回では 出ない', T.v === 0 && T.r(5, 9) === 5); T.hit(2, 1); run(T, 0.5); ok('ゆっくり変わる', T.v > 0.2 && T.v < 0.8); run(T, 2); ok('2回で 出る', T.v === 1 && T.r(5, 9) === 9); T.ok(); run(T, 2); ok('進んだら もどる', T.v === 0); T.hit(50, 0); run(T, 2); ok('つぎは 1回で 出る', T.v === 1); }
{ const T = mk(); T.hit(0, 0); run(T, 2); T.hit(40, 0); run(T, 2); ok('遠い所の2回は 数えない', T.v === 0); }
{ const T = mk(); T.hit(0, 0); run(T, 95); T.hit(0, 0); run(T, 2); ok('90秒より前は 数えない', T.v === 0); run(T, 2, 61); ok('1分 進まない位では 出ない', T.v === 0); run(T, 2, 121); ok('2分 進まないと 出る', T.v === 1); }
{ const T = mk(); T.hit(0, 0); T.hit(0, 0); run(T, 80); ok('しばらくは 助けたまま', T.v === 1); run(T, 14); ok('90秒 落ちなければ もどる', T.v === 0); }
console.log(bad ? 'NG ' + bad : 'OK 全員 同じゲーム・助け'); process.exit(bad ? 1 : 0);
