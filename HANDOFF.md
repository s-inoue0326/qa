# Duet への引き継ぎ（公開係、2027-01-02 11:10 JST ごろ）

## 今の公開
- GitHub s-inoue0326/qa の main = **bda19edc**（あそぶ ?v=247）。GitHub Pages で /qa/ に出る。
- 戻し方：main を1つ前の公開の sha へ戻す（247 bda19edc → 246 59b62a67 → 245 216844fa → 244 51a5a6a9）。`git push origin <sha>:refs/heads/main --force-with-lease` は本人の OK を取ってから。

## 公開の手順（毎回）
1. 作業用に main から切り離した作業ツリーで、渡された枝を `git merge --no-edit <sha>`。ぶつかったら、?v= などの版の番号だけの違いか確かめ、中身が違えば両方を残す。ui.js・core.js の大きいぶつかりは担当に main へ合わせ直してもらう。
2. 手で合わせた後は、枝ごとに変えた全ファイルで行が落ちていないか確かめる。
3. 版の番号を上げる：
   `FILES=$(grep -rlE '\?v=2[0-9][0-9]|hikae\.js\?v=' asobu seicho enkaku hikae --include=*.html --include=ui.js --include=page.js --include=README.md); sed -i -E 's/\?v=2[0-9][0-9]/?v=N/g; s/hikae\.js\?v=[0-9]+/hikae.js?v=N/g' $FILES`
   asobu/tochi/tochi.js を変えた枝は tochi/index.html の `tochi.js?t=` も上げる（今 61）。
4. 点検（変えた所＋毎回の必須）：asobu から `node test/test.js`・`ruby.js`・`css_namae.js`、根から `node asobu/test/zu_tatakai.js .`（NG なら出さない）、`node asobu/test/hint_michi.js`（引数なし）、`PART=14 node test/yomanai.js`（「3Dの宝箱」は重い時に揺れる、単独で回し直す）。ピアノの枝は `node asobu/test/piano_ryote.js .`（NG なら出さない）。お知らせを足した枝は根から `ONLY=1 node asobu/test/kawatta.js .`。
   環境：`CHROME=/opt/pw-browsers/chromium PLAYWRIGHT=/opt/node-tools/node_modules/playwright`。
5. 写真点検（iPad 幅とスマホ幅で、重なり・はみ出し・字の切れ・向き）。高があれば出さない。
6. 大きい変更・同じ不具合の2回目以降は、Astra3 の答え（/mnt/project-files/レビュー/astra3_受け口/<名前>/rN_answer.md）の1行目が GO の時だけ出す。
7. `git push origin HEAD:refs/heads/main`。出したら担当へ版と sha を知らせる。本番の照合と本人への報告は担当。

## 決まり
- 問題バンクの W・X 列に書かない。お子さんの名前・親の暗証番号を、コード・公開ページ・共有ファイルに書かない。確認していない曲の名前・音符・歌詞を書かない。
- 優先：小2の子 → 小3の子 → 5歳の子 → ほか。
- お知らせ（asobu/data/kawatta.js）：新しい行は mae・wa・te のどれか、d は日本時間の公開日、fin:1 の行は消さない。一覧が30を越えると kawatta の点検が NG になる。
- ui.js は記録（localStorage）を直接さわらない。
- /tmp の写真が溜まると作業の場所が満杯になり、点検が ENOSPC で落ちる。毎版の後に消す。

## 未公開の枝
- **claude/asobu-2kai 07f5f0b**（同じ紙の問題は1日2回まで、core.js・rules.json）。main に合わせて ?v=248 にした物を **claude/cand248 1a5082a5** に置いた。点検 hint_michi・karumi・gakkou・oshi・fuku・test・ruby・zu_tatakai は合格、yomanai PART=14 は宝箱の揺れで NG1（単独の回し直しは途中）。写真点検はまだ。
- **claude/asobu-nigate bc6e6f8**（小2の苦手の復習）：Astra3 r1・r2 とも1行目 NO-GO → 出さない。r3 の GO 待ち。
- **claude/piano-gakufu-2 5e90da25**（楽譜の口の低3件の直し・お知らせ idol に fin）：Astra3 未、急がない。
- **中継（親のリモコンの Apps Script）版130**：/mnt/project-files/ゲーム/遠隔/リモコン_版130.gs。版129 から1行（vt に 2 を足す＝音の「もっと小さい」を受け付ける）。本人 OK 済み（1/2 10:47）。入れ替え待ち（戻す先は版129）。入れ替えるまで「もっと小さい」を押すと「いま送れません」になる。
- **claude/asobu-kugiri b48330b**（本人の決定 1/2 10:52：小2・小3で、撮った紙を全部解き終えたら、まちがえた問題→類題を1回ずつ出し、「つぎの かみを とろう」で区切る）：main bda19edc から。**claude/asobu-2kai の中身も入っているので、こちらを出す時は 2kai を別に出さなくてよい**（cand248 と重なる所に注意）。Astra3 が作り、点検は全部合格。受け取り後も kugiri・karumi・gakkou が合格。残り：作った Astra3 とは別の目での確認、写真点検（`asobu/test/kugiri.js` が撮る）、iPad の実機。作りの説明＝レビュー/astra3_受け口/kugiri/r1_answer.md。
- **claude/asobu-mazekata**（本人 OK の案 1/2 10:47：新しい問題と復習の割合・進む順番）：途中・未点検。nigate の上に作ってある。案＝直近20問の1回目の正解（ヒントなし）が 85%以上なら新しい8：復習2、60〜84%は 7：3、60%未満は 5：5。進む順番は小学校学習指導要領（平成29年告示）が土台（dasu.js の PATH）。作りは core.js の mz で始まる所。残り：1日2回までの作りが 2kai・kugiri と重なるので片方にそろえる／README と点検を足す／oshi.js（「教えた」の印）との計算し直しの点検／Astra3。小2・小3は「食べさせた紙の問題だけ」、5歳は毎朝の調整のまま。
- nigate の補足：r2 の高4のうち、宝箱の2問目と「九九の文章題が漏れる」は bc6e6f8 で直した（Astra3 未確認）。「教えた」を付けてよけた件は、印の持ちこしだけ直した（ふりかえりには自分のまちがいとして残る）。残り：道場のまちがいの計算し直し、取りこみ前に続きから開いた時の二重（r2_answer.md の高2・高3）。
- **claude/asobu-hkn-0102 0245e507**（「！」報告 1/2 の2件から見つけた使いにくい所。main bda19edc ?v=247 の上に1コミット、版の数字は未変更）：①js/mise.js＝コインを1つも出さずに「これで払う」を押すと、押すコインが光る（今は何も起きない。まちがいに数えない）②index.html の CSS＝高さ481〜800の横向きタブレットで、いっしょに遊ぶ子の顔と👋が左上のたまごの表示に重なるのを、横へずらす ③点検 menu_look.js を今の始まり方に合わせた。mise・mise_look・ruby・menu_look 合格、実機・Astra3 は未。残り：390x664 では顔が🔊に少し重なる（低）。急がない。

## 残りの仕事
- **5歳の子（字が読めない）**：点つなぎ・かずつなぎなどで、1回でつなげた時と、まちがえてからつないだ時で差をつける。字を読まなくても分かる形（絵・色・音・星の数など）で見せる。本人 1/2 11:07「適当につないでいる感じ」。
- 360 幅で家の画面の「もどる」が隠れる（asobu/tochi/tochi.css:40）。
- 宝箱の絵は丸い絵柄のまま（角ばったブロックの作りではない）。
- 町の中2つ（5歳の遊ぶ前の問題で、合った直後の「もどる」で次へ進む／古い版との行き来でお礼が1回多い）。
- nakama_look の「石の数 6≠5」は点検が古い（main でも NG）。
