# 敵30体（最終版）を1枚に並べる。6段×5体、段ごとに主人公を1体。各体は wild_idle。
# 大きさ：画像の不透明部分の高さを、全体の高さ（m）に合わせてそろえる（主人公=1.00m）。
import re, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
B = Path(__file__).resolve().parent.parent
HERO = Path('/mnt/c/Users/sinou/Documents/blender_compare/skills_design/qa/game/hero/hero_idle.webp')
NAMES = {}
for line in (B/'enemies30.md').read_text().splitlines():
    m = re.match(r'\| (e\d\d) \| (\w) \| [^|]+\| ([^|]+) \|', line)
    if m: NAMES[m.group(1)] = (m.group(3).strip(), m.group(2))
# 全体の高さ（m）：各組の報告の最終値
H = dict(e01=.7475,e02=.6,e03=.7225,e04=.6,e05=.6,e06=.6,e07=.6,e08=.6,e09=.6,e10=.6,
         e11=.75,e12=.75,e13=.875,e14=.75,e15=.75,e16=.7875,e17=.7989,e18=.75,e19=.9,e20=1.0391,
         e21=.9,e22=.9,e23=float(sys.argv[1]) if len(sys.argv)>1 else .9,e24=.9,e25=1.1,
         e26=1.1,e27=1.1,e28=1.1,e29=1.1,e30=1.140625)
PX = 190            # 1 m の画素数
CW, CH = 300, 330   # 1 マスの大きさ
TOP, LEFT = 90, 0
font = lambda s: ImageFont.truetype('/mnt/c/Windows/Fonts/meiryob.ttc', s)
def fit(path, hm):
    im = Image.open(path).convert('RGBA'); im = im.crop(im.getchannel('A').getbbox())
    h = round(hm*PX); w = round(im.width*h/im.height)
    if w > CW-16: h, w = round(h*(CW-16)/w), CW-16   # 横に広い体はマスに収める（高さも同じ比で縮む）
    return im.resize((w, h), Image.LANCZOS)
W = CW*6; Ht = TOP + CH*6 + 20
out = Image.new('RGBA', (W, Ht), '#F6F7FA'); d = ImageDraw.Draw(out)
d.text((30, 28), 'ENEMIES 30  ふつうの敵（最終版）  怒り・待機  /  主人公と共通縮尺', fill='#1D2433', font=font(34))
hero = fit(HERO, 1.0)
for r in range(6):
    y0 = TOP + r*CH
    d.line((20, y0, W-20, y0), fill='#D5DAE3', width=2)
    for c in range(6):
        x0 = c*CW
        if c == 0:
            im, label = hero, '主人公 1.00 m'
        else:
            eid = f'e{r*5+c:02d}'; im = fit(B/eid/f'{eid}_wild_idle.png', H[eid])
            nm, tier = NAMES.get(eid, ('', ''))
            label = f'{eid.upper()} {nm}'
        base = y0 + CH - 60
        out.alpha_composite(im, (x0 + (CW-im.width)//2, base - im.height))
        d.text((x0 + CW//2, base + 28), label, fill='#1D2433', font=font(22), anchor='mm')
out.convert('RGB').save(B/'compare_enemies30.png', optimize=True)
print('ok', out.size)
