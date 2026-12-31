# tenshi_e.py の3つの姿（/tmp/an/<名前>_<姿>.png）を、同じ枠で四角に切って img/tasuke/<名前>_<姿>.webp にする。python3 tenshi_webp.py
import os
from PIL import Image
K='sasaeru kazoeru oboeru kangaeru kotaeru tsutaeru totonoeru'.split(); OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../img/tasuke/')
for k in K:
    A=[Image.open('/tmp/an/%s_%s.png'%(k,p)).convert('RGBA') for p in ('idle','sleep','joy')]; B=[a.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox() for a in A]
    x0,y0,x1,y1=min(b[0] for b in B),min(b[1] for b in B),max(b[2] for b in B),max(b[3] for b in B); s=max(x1-x0,y1-y0)+8; cx=(x0+x1)//2
    for a,p in zip(A,('idle','sleep','joy')): a.crop((cx-s//2,y1+4-s,cx-s//2+s,y1+4)).resize((560,560),Image.LANCZOS).save(OUT+'%s_%s.webp'%(k,p),quality=84,method=6)
    print(k,s,[os.path.getsize(OUT+'%s_%s.webp'%(k,p)) for p in ('idle','sleep','joy')])
