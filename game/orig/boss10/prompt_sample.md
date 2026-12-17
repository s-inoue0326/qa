# Astra3 への依頼：ボス専用キャラの見本2体（b1 区画王ゾーニング、b3 条文の亡霊ジョウブン）

同じフォルダの spec.md の「共通の決まり」と表のとおりに、b1 と b3 の2体だけを Blender（bpy）で作ってください。残り8体はまだ作らないでください。

参考（今のキャラ。一体感をそろえる）：
- 主人公 https://s-inoue0326.github.io/qa/game/hero/hero.glb と hero_idle.webp（同じ場所）
- 今の色違いボス https://s-inoue0326.github.io/qa/game/enemy/b1_wild_idle.webp・b3_wild_idle.webp
- 今のモンスター https://s-inoue0326.github.io/qa/game/monster_metal_wild_idle.webp（ブロックの大きさ・つや・目の作りの見本）

出力（このフォルダの下）：
- b1/ と b3/ に：<id>.glb、<id>_wild_idle.png・<id>_wild_attack.png・<id>_smile_idle.png・<id>_smile_joy.png（512px）、<id>_intro.png（768px）、compare_<id>.png、make_<id>.py
- report.md：三角形数・KB・メッシュ名（eyes_wild / eyes_smile / aura）・アクション名・作りの工夫・迷った点

確認：GLB を読み直して三角形数・サイズ・アクション5つ（idle intro attack hit joy）・eyes_wild/eyes_smile/aura のメッシュがあることを確かめ、report.md に書いてください。
