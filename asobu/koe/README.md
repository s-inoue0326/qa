# 声を外へ出さない音読の試し版（/qa/asobu/koe/、2026-12-26〜）
- 録音（MediaRecorder）→ 端末の中で文字にする（Moonshine tiny 日本語、ONNX Runtime Web）→ 読めた所に色 → 自分の声を聞き直す。声はどこへも送らない。あそぶページからはつないでいない。
- 重い部品（約87MB）は main に入れず、枝 `claude/yomu-model` に置く。`worker.js` の `BASE` はそのコミット。端末では Cache Storage の `kids-koe-v1` に取っておく。
- 文と照らし合わせは `../yomu/match.js`。聞き取りは、そのままの声で1回、足りなければ、だまっている所をつめて（`oto.js`）もう1回。
- `ort/` は onnxruntime-web 1系の配布物そのまま（MIT）。画面に「Powered by Moonshine AI」を出すのは、使うための決まり。
- 点検：`PLAYWRIGHT=… MODEL=<部品のフォルダ> WAV=<48kHz の wav> node asobu/koe/test/shots.js . <出力先> [画面の名前]`
- iPad の Safari は大きな共有メモリを断るので、`mem.js` で最大を512MBに下げてから読む（WebKit bug 255103）。`ort/` の中身は変えていない。
- 聞き取りが動かないとき（メモリ・通信・途中で止まる・返事がない・前回ページが閉じた）は、自動で「録音して、自分で聞き直して○」に切り替わる（`selfMode`）。端末に残すのは、途中で閉じた印（`koe_step`）と、最後に動かなかった理由1つ（`koe_why`、日時と理由だけ）。
- iPad は 2026-12-26 の実機（第6世代）で安定しなかったので、重い部品を読まずに録音の形で始める（`LITE`）。色は「⭕ よめた」で付く。聞き取りを試すときだけ `?kikitori=1`。
- 点検の `MODE`：なし／ipad／oom／net／hang／lite。6つとも通すこと。
