# たまごから生まれる子の絵を、project-files の元の絵（1024px）から あそぶページ用（webp）に直す。
# 使い方：python3 asobu/test/kid_art.py <悪魔の実ヒントのモンスター のフォルダ>
import os, sys
from PIL import Image
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
KID = {'k001': 'gomumu', 'k137': 'merara', 'k138': 'gororo', 'k143': 'numama', 'k096': 'hitoto'}
POSE = {'idle': 'smile_idle', 'joy': 'smile_joy', 'attack': 'wild_attack', 'hit': 'hurt', 'ko': 'ko'}
for d in ('kid', 'fuse', 'egg'): os.makedirs(os.path.join(OUT, d), exist_ok=True)
for k, n in KID.items():
    small = n in ('merara', 'gororo')                      # この2体は 進化前の絵も大きいので、小さめに直して 育った感じを出す
    for st, folder in ((1, '絵_1024' if small else '進化/進化前_1024'), (2, '性質版/絵_1024')):
        for p, src in POSE.items():
            im = Image.open(f'{SRC}/{folder}/{n}_{src}.png').convert('RGBA').resize((320, 320), Image.LANCZOS)
            if st == 1 and small:
                z = 272; c = Image.new('RGBA', (320, 320)); s = im.resize((z, z), Image.LANCZOS); c.paste(s, ((320 - z) // 2, round(305 - 305 * z / 320))); im = c   # 足もと（縦305）をそろえる
            im.save(f'{OUT}/kid/{k}_{st}_{p}.webp', quality=86, method=6)
    for a, b in (('gattai', 'join'), ('waza', 'hit')):
        for g in ('', '_girl'): Image.open(f'{SRC}/アプリ用/動き/{n}_{a}{g}.webp').convert('RGBA').resize((1920, 1200), Image.LANCZOS).save(f'{OUT}/fuse/{k}{g}_{b}.webp', quality=84, method=4)   # 1コマ240px。元の大きさ（360px）だと、開いたときのメモリが1枚20MBになる
for t in ('hi', 'mi', 'tu', 'ka', 'ku'):
    for i in range(7): Image.open(f'{SRC}/たまご_属性/絵_512/tamago_{t}_{i}.png').convert('RGBA').resize((256, 256), Image.LANCZOS).save(f'{OUT}/egg/{t}_{i}.webp', quality=86, method=6)
