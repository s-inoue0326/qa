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
- 中継（親のリモコンの Apps Script）：版130 の入れ替えは済み（今は版132）。「もっと小さい」は使える。
- **claude/asobu-kugiri b48330b**（本人の決定 1/2 10:52：小2・小3で、撮った紙を全部解き終えたら、まちがえた問題→類題を1回ずつ出し、「つぎの かみを とろう」で区切る）：main bda19edc から。**claude/asobu-2kai の中身も入っているので、こちらを出す時は 2kai を別に出さなくてよい**（cand248 と重なる所に注意）。Astra3 が作り、点検は全部合格。受け取り後も kugiri・karumi・gakkou が合格。残り：作った Astra3 とは別の目での確認、写真点検（`asobu/test/kugiri.js` が撮る）、iPad の実機。作りの説明＝レビュー/astra3_受け口/kugiri/r1_answer.md。
- **claude/asobu-mazekata**（本人 OK の案 1/2 10:47：新しい問題と復習の割合・進む順番）：途中・未点検。nigate の上に作ってある。案＝直近20問の1回目の正解（ヒントなし）が 85%以上なら新しい8：復習2、60〜84%は 7：3、60%未満は 5：5。進む順番は小学校学習指導要領（平成29年告示）が土台（dasu.js の PATH）。作りは core.js の mz で始まる所。残り：1日2回までの作りが 2kai・kugiri と重なるので片方にそろえる／README と点検を足す／oshi.js（「教えた」の印）との計算し直しの点検／Astra3。小2・小3は「食べさせた紙の問題だけ」、5歳は毎朝の調整のまま。
- nigate の補足：r2 の高4のうち、宝箱の2問目と「九九の文章題が漏れる」は bc6e6f8 で直した（Astra3 未確認）。「教えた」を付けてよけた件は、印の持ちこしだけ直した（ふりかえりには自分のまちがいとして残る）。残り：道場のまちがいの計算し直し、取りこみ前に続きから開いた時の二重（r2_answer.md の高2・高3）。
- **claude/asobu-hkn-0102 0245e507**（「！」報告 1/2 の2件から見つけた使いにくい所。main bda19edc ?v=247 の上に1コミット、版の数字は未変更）：①js/mise.js＝コインを1つも出さずに「これで払う」を押すと、押すコインが光る（今は何も起きない。まちがいに数えない）②index.html の CSS＝高さ481〜800の横向きタブレットで、いっしょに遊ぶ子の顔と👋が左上のたまごの表示に重なるのを、横へずらす ③点検 menu_look.js を今の始まり方に合わせた。mise・mise_look・ruby・menu_look 合格、実機・Astra3 は未。残り：390x664 では顔が🔊に少し重なる（低）。急がない。

## お子さんの「！」報告を読む（本人の決定 1/2 14:45：Duet が毎日 7:00・9:00・12:00・15:00・18:00 日本時間に読む）
- 前の読む予約と見回りは止めた。**読んだ所＝2027-01-02 12:55 まで**。次はその後に届いた物から。読むたびに、この時刻だけを書き直す。
- 置き場所：本人の Google ドライブのフォルダ「QA報告」（非公開）。報告1件＝JSON 1つ。本人のドライブを読める接続が要る。探す時はフォルダと作成日時（createdTime > 前の時刻、UTC）で絞る。日時を付けないと、新しい物が遅れて出ることがある。
- 名前に `_hkgf` が入る物は、ピアノの楽譜の写真。不具合ではないので、分けてピアノの担当へ。hkgfmyd61laa2l は送信テスト。
- 道具（この枝の houkoku/）：①`NODE_PATH=$(npm root -g) node houkoku/yomu.js 報告.json <その版の qa> <出力先>`＝画面の写真・様子（直前の操作とエラー）・声の wav（playwright と ffmpeg が要る）②`python3 houkoku/koe.py <モデルのフォルダ> x.wav`＝声を文字に（モデルの取り方はファイルの頭。外の音声サービスへは送らない）。
- 読み方：写真は必ず目で見る。iPad の録音は小さく、聞きまちがいが多いので、直前の操作と合わせて決める。強い言葉は、直前にうまくいかなかった事のいらだちと見る。写しの「絵が無い白い枠」は、写真を送らない作りで不具合ではない。意味が分からない時は、直す案を出さず「何のことか」だけ本人に聞く。
- 分け方：不具合＝同じ事を起こしてから直して進め、後でまとめて本人へ報告（できるだけすぐ）。内容への希望（卵が出ない・問題が多いなど、お子さんに有利な物）と、どちらか分からない物＝**変える前に本人に聞く**。同じ不具合の2回目からは Astra3 のレビュー必須。
- 声・写真・文字起こし・名前・家の事情は、GitHub（公開）・共有フォルダに置かない。コミットやコードにも声の言葉を書かない。手元の写しは読み終えたら消す。
- 返事待ち：①12-31の1件②1-2 12:55の1件（地図、聞き取りは弱い）。どちらも何のことか不明。催促しない。

- **claude/asobu-narabi-bango b3fb988d**（小2の「左から何番目」の空いている席の番号・「じゅん」の絵のはじめの1つを光らせる）：Astra3 r2 GO。明日の朝までに出したい（小2の子が2日続けて止まった）。?v= と ui.js の V を上げる。写真点検は JUN=4・6 の 1080x810・390x844 の「ヒント」。
- **claude/asobu-hkn-0102 0245e507**（店の「これで払う」の案内・横向きタブレットの顔の重なり）：Fable・Astra3 未。

## 残りの仕事
- **5歳の子（字が読めない）**：点つなぎ・かずつなぎなどで、1回でつなげた時と、まちがえてからつないだ時で差をつける。字を読まなくても分かる形（絵・色・音・星の数など）で見せる。本人 1/2 11:07「適当につないでいる感じ」。
- 360 幅で家の画面の「もどる」が隠れる（asobu/tochi/tochi.css:40）。
- 宝箱の絵は丸い絵柄のまま（角ばったブロックの作りではない）。
- 町の中2つ（5歳の遊ぶ前の問題で、合った直後の「もどる」で次へ進む／古い版との行き来でお礼が1回多い）。
- nakama_look の「石の数 6≠5」は点検が古い（main でも NG）。
