# python3 asobu/test/ko.py … 負けて倒れた仮の絵（目がバッテン）を、もとの絵から asobu/img/ に作る。E＝もとの絵・左右の目の場所（割合）・大きさ
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
import os
Q=os.path.dirname(os.path.abspath(__file__))+'/../../';G=Q+'game/';O=Q+'asobu/img/'
E={
'p1':('pet_phoenix_1_sleep',(.583,.79),(.686,.785),.045),'p2':('pet_unicorn_1_sleep',(.603,.73),(.70,.713),.045),
'e01':('enemy/e01_wild_idle',(.214,.43),(.403,.468),.075),'e02':('enemy/e02_wild_idle',(.272,.49),(.447,.52),.075),'e11':('enemy/e11_wild_idle',(.22,.385),(.42,.42),.075),'e18':('enemy/e18_wild_idle',(.14,.50),(.33,.535),.075),'e19':('enemy/e19_wild_idle',(.155,.308),(.297,.328),.07),'e25':('enemy/e25_wild_idle',(.158,.45),(.347,.47),.075),'b1':('enemy/b1_wild_idle',(.172,.468),(.289,.484),.06)}

# 2つ目からの章の敵とボス（12-25）。左の目だけの子は、右を None にする
def e(k,ax,ay,bx=None,by=None,r=.07): E[k]=('enemy/%s_wild_idle'%k,(ax,ay),(bx,by) if bx else None,r)
for v in ['e03 .265 .517 .446 .55','e04 .245 .452 .42 .474','e05 .267 .48 .45 .517','e07 .212 .489 .357 .517 .06','e08 .133 .30 .335 .327','e09 .23 .364 .466 .40','e10 .245 .561 .409 .60 .06','e12 .142 .386 .352 .419','e13 .35 .55 .547 .594 .06','e14 .265 .37 .416 .40 .055','e15 .343 .338 .50 .36 .06','e16 .322 .546 .44 .568 .05','e17 .153 .607 .348 .642','e20 .258 .357 .464 .40','e21 .243 .364 .435 .382 .06','e22 .352 .419 .562 .452','e23 .125 .436 .304 .47 .06','e24 .12 .517 .287 .546 .06','e26 .177 .375 .383 .412 .075','e27 .188 .37 .40 .40 .065','e28 .184 .382 .411 .423','e29 .158 .25 .333 .288 .06','e30 .26 .419 .44 .456 .06','b2 .175 .404 .309 .434 .055','b4 .254 .412 .411 .44 .065','b5 .221 .502 .363 .54 .055','x1 .201 .38 .328 .406 .05','x2 .337 .371 .486 .40 .055','x3 .304 .375 .44 .40 .055','x4 .284 .342 .427 .364 .055','x5 .282 .415 .446 .437 .055']:
    v=v.split();e(v[0],*map(float,v[1:]))
e('e06',.45,.42,r=.1);e('b3',.438,.412,r=.095)
sh=Image.new('RGB',(9*330,5*330),'#9c9')
import sys
for i,(k,(f,a,b,r)) in enumerate((x for x in E.items() if x[0] in sys.argv[1:] or len(sys.argv)<2)):
    im=Image.open(G+f+'.webp').convert('RGBA');w,h=im.size;S=4
    arr=np.asarray(im);yy,xx=np.mgrid[0:h,0:w]
    ov=Image.new('RGBA',(w*S,h*S),(0,0,0,0));AL=Image.new('L',(w*S,h*S),0);d=ImageDraw.Draw(ov);da=ImageDraw.Draw(AL);X=[]
    for (ex,ey) in [q for q in (a,b) if q]:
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
    o=o.resize((320,320));sh.paste(o,(i%9*330,i//9*330),o)
sh.save(os.path.join(__import__('tempfile').gettempdir(),'ko.png'))
