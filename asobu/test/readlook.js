// 「わかった！」を出す問題（文だけで考えられる）と、はじめから札を出す問題（札を見ないと考えられない）の見分けの点検。node asobu/test/readlook.js [asobuフォルダ]
var d = require('path').resolve(process.argv[2] || 'asobu'), R = require(d + '/data/rules.json'), C = require(d + '/js/core.js').make(R, require(d + '/js/engine.js'), require(d + '/data/town.json')), ng = 0;
['どれだけ 長いですか', 'テープは どれくらい のこりますか', 'ただし、1人 2こまでです。何人に くばれますか', '9人のうち、2人 帰った。のこりは？', 'まちがえて 5を たしたら 12に なりました。はじめの 数は？', 'まちがって 5を たしたら 12に なりました。', '男の子は 女の子より どれだけ 多いですか', '使わない 紙は 何まい？', '7 × 8 は？'].forEach(function (t) { if (C.readLook(t)) { ng++; console.log('NG 札が先に出る', t); } });
['まちがっている ものは？', 'つぎの うち、大きいのは？', '次の中で いちばん 大きい数は？', '合っている しきは？', '当てはまる 数は？', 'ふさわしい ことばは？', '生き物でない ものは？', '「歌う」「走る」「□」。することを あらわす なかまは？', '正しいのは どれ？', '国語辞典で、いちばん前のページにある言葉は？', '反対の意味の漢字が、2つならんでいる言葉は？', '虫めがねで見てはいけない物は？'].forEach(function (t) { if (!C.readLook(t)) { ng++; console.log('NG 札がかくれる', t); } });
console.log(ng ? 'NG ' + ng : 'readlook: OK'); process.exit(ng ? 1 : 0);
