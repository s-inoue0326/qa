# 音読の試し版（/qa/asobu/yomu/、2026-12-26〜）
- 1文を声に出して読み、聞き取れた所に色が付くかを、お子さんの iPad で確かめるだけのページ。あそぶページからはつないでいない。
- 声・聞き取った文・回数は保存しない。ページからはどこへも送らない。聞き取りはブラウザの音声認識（Web Speech API）。
- 声の行き先：Safari は、端末の中で聞き取れる言語なら端末内に限り、だめなら Apple へ送る（WebKit の `WebSpeechRecognizerTask.mm` の `supportsOnDeviceRecognition`）。ページからはどちらか分からないので、機内モードで読んで確かめる。
- `match.js` 文・かなへの直し・照らし合わせ（画面に触らない）。文を足すときは `TEXTS` と、出てくる漢字を `KANJI` に足す。
- 点検：`node asobu/yomu/test/test.js`、`PLAYWRIGHT=… node asobu/yomu/test/shots.js . <出力先>`（音声認識は模型。本物の声は実機でしか確かめられない）。
