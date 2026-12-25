# python3 asobu/test/ko.py … 負けて倒れた仮の絵（目がバッテン）を、もとの絵から asobu/img/ に作る。E＝もとの絵・左右の目の場所（割合）・大きさ
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
import os
Q=os.path.dirname(os.path.abspath(__file__))+'/../../';G=Q+'game/';O=Q+'asobu/img/'
E={'hero_1':('hero/v2/hero_1_hit',(.56,.395),(.66,.365),.045),'hero_2':('hero/v2/hero_2_hit',(.561,.412),(.658,.375),.045),'hero_3':('hero/v2/hero_3_hit',(.53,.403),(.636,.37),.045),
'p1':('pet_phoenix_1_sleep',(.583,.79),(.686,.785),.045),'p2':('pet_unicorn_1_sleep',(.603,.73),(.70,.713),.045),
'e01':('enemy/e01_wild_idle',(.214,.43),(.403,.468),.075),'e02':('enemy/e02_wild_idle',(.272,.49),(.447,.52),.075),'e11':('enemy/e11_wild_idle',(.22,.385),(.42,.42),.075),'e18':('enemy/e18_wild_idle',(.14,.50),(.33,.535),.075),'e19':('enemy/e19_wild_idle',(.155,.308),(.297,.328),.07),'e25':('enemy/e25_wild_idle',(.158,.45),(.347,.47),.075),'b1':('enemy/b1_wild_idle',(.172,.468),(.289,.484),.06)}
sh=Image.new('RGB',(6*330,2*330),'#9c9')
for i,(k,(f,a,b,r)) in enumerate(E.items()):
    im=Image.open(G+f+'.webp').convert('RGBA');w,h=im.size;S=4
    arr=np.asarray(im);yy,xx=np.mgrid[0:h,0:w]
    ov=Image.new('RGBA',(w*S,h*S),(0,0,0,0));AL=Image.new('L',(w*S,h*S),0);d=ImageDraw.Draw(ov);da=ImageDraw.Draw(AL);X=[]
    for (ex,ey) in (a,b):
        cx,cy,R=ex*w,ey*h,r*w;D=np.hypot((xx-cx),(yy-cy)/1.15)
        lum=arr[...,:3].astype(int).sum(2);m=(D<R*1.5)&(arr[...,3]>250)&(lum>420)&(lum<745)
        c=np.median(arr[m][:,:3],axis=0).astype(int) if m.any() else np.array([240,200,160])
        da.ellipse([(cx-R)*S,(cy-R*1.15)*S,(cx+R)*S,(cy+R*1.15)*S],fill=255);R2=R*1.4;mid=(X[0][0]+cx)/2*S if X else 0;d.rectangle([max(mid,(cx-R2)*S),(cy-R2*1.2)*S,(cx+R2)*S,(cy+R2*1.2)*S],fill=tuple(c)+(255,));X.append((cx,cy,R*.66))
    ov.putalpha(AL.filter(ImageFilter.GaussianBlur(S*1.2)));d=ImageDraw.Draw(ov)
    for cx,cy,q in X:
        for s in(1,-1):
            p=[(cx-q)*S,(cy-q*s)*S,(cx+q)*S,(cy+q*s)*S];d.line(p,fill='#2a1a2e',width=int(q*.55*S))
            for n in(0,2): e=q*.27*S;d.ellipse([p[n]-e,p[n+1]-e,p[n]+e,p[n+1]+e],fill='#2a1a2e')
    ov=ov.resize((w,h),Image.LANCZOS);A=im.getchannel('A');o=Image.alpha_composite(im,ov);o.putalpha(A);o.save(O+'ko_%s.webp'%k,quality=86,method=6)
    o=o.resize((320,320));sh.paste(o,(i%6*330,i//6*330),o)
sh.save(os.path.join(__import__('tempfile').gettempdir(),'ko.png'))
