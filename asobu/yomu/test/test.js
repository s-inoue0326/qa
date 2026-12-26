// node asobu/yomu/test/test.js … 聞こえた文の照らし合わせ
var Y = require('../match.js').Yomu, bad = 0;
function t(i, heard, want) { var g = Y.match(Y.TEXTS[i], heard).map(function (x) { return x ? 1 : 0; }).join(''); if (g !== want) { bad++; console.log('NG', heard, g, '期待', want); } }
t(0, '今日はとてもいい天気です', '1111'); t(0, 'きょうは とても 良い 天気です。', '1111'); t(0, '今日は', '1000'); t(0, '', '0000');
t(1, '大きな犬が公園でボールを追いかけています', '11111'); t(1, '大きな犬が公園でボールを追いかけてます', '11111'); t(1, '大きな犬が', '11000'); t(1, 'おおきなイヌが講演でぼーるをおいかけています', '11111');
t(1, 'ボールを追いかけています', '00011');                       // とばして読んだら、読んだ所だけ
t(1, '大きな大きな犬が大きな犬が公園で', '11100');               // 読みなおし・二重に返るブラウザ
t(1, '公園で大きな犬が', '11000');                               // 順番ちがいは、多く合う方だけ
t(2, '朝早く起きて庭の花に水をあげました', '1111111'); t(2, '朝早く起きて庭の鼻に水を上げました', '1111111'); t(2, '早く起きて水をあげました', '0110011');
[0, 1, 2].forEach(function (i) { t(i, 'こんにちは今何時ですかテレビを見ています', Y.TEXTS[i].s.map(function () { return 0; }).join('')); });
var T0 = Date.now(); for (var n = 0; n < 50; n++) Y.match(Y.TEXTS[2], '朝早く起きて庭の花に水をあげました'.repeat(20)); if (Date.now() - T0 > 5000) { bad++; console.log('NG 遅い', Date.now() - T0); }
console.log(bad ? 'NG ' + bad + '件' : 'OK 全部合格（50回 ' + (Date.now() - T0) + 'ms）'); process.exit(bad ? 1 : 0);
