# 子供用のあそぶページ（/qa/asobu/、2026-12-25〜 試作）
- 勉強アプリとは別のページ。保存は IndexedDB の `kids_save` だけ。localStorage（qa_…）は読み書きしない。sw.js もこのページを保存しない。
- `data/rules.json` 名前と数字の全部／`data/town.json` 1地方の話・マス・敵の順／`data/art.json` 絵の場所（差し替えはここだけ）。
- `js/engine.js` 戦いの計算／`js/core.js` 進み方（この2つは画面に触らない。スイッチへ移すときに書き直す部分）。
- `js/ui.js` 画面／`js/clock.js` 時間・ポーズ・音／`js/pixel.js` ブロックと背景をその場で描く／`js/save.js` 保存。
- 点検：`node asobu/test/test.js`（文の決まり・絵の有無・1,200周の通し）、`PLAYWRIGHT=… node asobu/test/shots.js . <出力先> [iPad縦|iPad横|スマホ|スマホ横]`（本物のブラウザで最初からボスまで＋写真）。
- js や data を直したら、index.html の `?v=` と ui.js の `V` を1つ上げる。
- 主人公の絵：`python3 asobu/test/hero_v2.py <ゲーム/主人公v3_見本の絵> <ゲーム/主人公v2/武器の絵>`（`game/hero/v2/` に作る。もっている武器で絵が変わる）。
- `test/resume.js` 「つづきから」（連戦・ほる）と、保存・読み込みに失敗したときの動きを実際のブラウザで試す。とちゅうの所は `run`・`dig` にマスごとに持つ。
