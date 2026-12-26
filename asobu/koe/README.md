# 声を外へ出さない音読の試し版（/qa/asobu/koe/、2026-12-26〜）
- 録音（MediaRecorder）→ 端末の中で文字にする（Moonshine tiny 日本語、ONNX Runtime Web）→ 読めた所に色 → 自分の声を聞き直す。声はどこへも送らない。あそぶページからはつないでいない。
- 重い部品（約87MB）は main に入れず、枝 `claude/yomu-model` に置く。`worker.js` の `BASE` はそのコミット。端末では Cache Storage の `kids-koe-v1` に取っておく。
- 文と照らし合わせは `../yomu/match.js`。聞き取りは、そのままの声で1回、足りなければ、だまっている所をつめて（`oto.js`）もう1回。
- `ort/` は onnxruntime-web 1系の配布物そのまま（MIT）。画面に「Powered by Moonshine AI」を出すのは、使うための決まり。
- 点検：`PLAYWRIGHT=… MODEL=<部品のフォルダ> WAV=<48kHz の wav> node asobu/koe/test/shots.js . <出力先> [画面の名前]`
