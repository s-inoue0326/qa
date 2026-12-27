# たまごから生まれる子の絵を、project-files の元の絵（1024px）から あそぶページ用（webp）に直す。
# 使い方：python3 asobu/test/kid_art.py <悪魔の実ヒントのモンスター のフォルダ> [kid|fuse|egg|new|foe|番号 …]（書かなければ全部。new＝あとから足した子だけ、foe＝敵の顔だけ）
import json, os, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
SRC = sys.argv[1]; DO = sys.argv[2:] or ['kid', 'fuse', 'egg']; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
KID = {'k001': 'gomumu', 'k137': 'merara', 'k138': 'gororo', 'k143': 'numama', 'k096': 'hitoto'}
LIST = f'{SRC}/アプリ用/仲間データ.json'   # あとから足した子（id と絵の名前）
NEW = {x['id']: x['file'] for x in json.load(open(LIST, encoding='utf8'))}; ONLY = [a for a in DO if a in NEW]   # 番号を書けば、その子だけ作る（例 k027 k013）
ART = {**KID, **NEW}
POSE = {'idle': 'smile_idle', 'joy': 'smile_joy', 'attack': 'wild_attack', 'hit': 'hurt', 'ko': 'ko', 'foe': 'wild_idle'}   # foe＝敵で出たときの顔
STAGE = {1: ('1_ワンブロック', 0.62), 2: ('2_1回目の進化', 0.86), 3: ('3_最後の姿', 0.98)}   # 姿ごとの大きさ
FOOT, WIDE = 0.953, 1.4   # 足もとの高さ。立つ姿のほかは 手足が はみ出すので、まわりを広く取り、画面で1.4倍にもどす（index.html の .u.wd）

def kid(job):
    k, st, p = job; folder, size = STAGE[st]; n = ART[k]
    mul = json.load(open(f'{SRC}/進化2回/絵_1024/倍率.json', encoding='utf8'))[folder][n][POSE[p]]
    im = Image.open(f'{SRC}/進化2回/絵_1024/{folder}/{n}_{POSE[p]}.png').convert('RGBA'); box = im.split()[3].point(lambda v: 255 if v > 60 else 0).getbbox()
    w = 320 if p in ('idle', 'foe') else round(320 * WIDE); z = round(320 * size * mul); im = im.resize((z, z), Image.LANCZOS); c = Image.new('RGBA', (w, w))
    x, y = round(w / 2 - z / 2), round(w * FOOT - box[3] / 1024 * z); c.paste(im, (x, y)); c.save(f'{OUT}/kid/{k}_{st}_{p}.webp', quality=86, method=4)
    cut = [x + box[0] / 1024 * z < -1, x + box[2] / 1024 * z > w + 1, y + box[1] / 1024 * z < -1]
    return f'切れている {k}_{st}_{p}' if any(cut) else ''

if __name__ == '__main__':
    for d in ('kid', 'fuse', 'egg'): os.makedirs(os.path.join(OUT, d), exist_ok=True)
    if 'kid' in DO or 'new' in DO or ONLY:
        with ProcessPoolExecutor() as ex:
            for m in ex.map(kid, [(k, st, p) for k in (ONLY or (NEW if 'new' in DO else ART)) for st in STAGE for p in POSE]): m and print(m)
    if 'foe' in DO:
        have = sorted({f[:4] for f in os.listdir(f'{OUT}/kid')})
        with ProcessPoolExecutor() as ex:
            for m in ex.map(kid, [(k, st, 'foe') for k in have for st in STAGE]): m and print(m)
    if 'fuse' in DO:
        for k, n in KID.items():
            for a, b in (('gattai', 'join'), ('waza', 'hit')):
                for g in ('', '_girl'): Image.open(f'{SRC}/アプリ用/動き/{n}_{a}{g}.webp').convert('RGBA').resize((1920, 1200), Image.LANCZOS).save(f'{OUT}/fuse/{k}{g}_{b}.webp', quality=84, method=4)   # 1コマ240px。元の大きさ（360px）だと、開いたときのメモリが1枚20MBになる
    if 'egg' in DO:
        for t in ('hi', 'mi', 'tu', 'ka', 'ku'):
            for i in range(7): Image.open(f'{SRC}/たまご_属性/絵_512/tamago_{t}_{i}.png').convert('RGBA').resize((256, 256), Image.LANCZOS).save(f'{OUT}/egg/{t}_{i}.webp', quality=86, method=6)
