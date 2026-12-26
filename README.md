# 音読の聞き取りに使う部品の置き場（main とはつながらない枝）
- 使うページ：main の asobu/koe/。重いので main には入れない。中身を変えたら、asobu/koe/worker.js の BASE を新しいコミットに変える。
- encoder_model.ort・decoder_model_merged.ort・tokens.txt：Moonshine tiny（日本語、量子化版）。sherpa-onnx の配布物 sherpa-onnx-moonshine-tiny-ja-quantized-2026-02-27 をそのまま置いた。Powered by Moonshine AI。決まりは LICENSE-moonshine（非商用は無料）と Notice。
- ort-wasm-simd-threaded.wasm：onnxruntime-web 1.31.1（MIT）。
