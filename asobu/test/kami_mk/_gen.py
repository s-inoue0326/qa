import pyarrow.parquet as pq,io,random,json,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
T=pq.read_table('/tmp/sai/m.parquet').to_pydict(); by={}
for im,l in zip(T['image'],T['label']): by.setdefault(l,[]).append(im['bytes'])
F='/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf'; f=lambda n:ImageFont.truetype(F,n)
def dig(pg,x,y,t,R,h=52,bad=0):
    for ch in str(t):
        a=Image.open(io.BytesIO(R.choice(by[int(ch)]))).convert('L').resize((h,h),Image.LANCZOS).rotate(R.uniform(-9,9))
        a=a.point(lambda v:min(255,int(v*(0.75 if R.random()<.85 else .4))))
        pg.paste((70,70,78),(int(x),int(y+R.uniform(-5,5))),a); x+=h*.62
def sheet(k,seed):
    R=random.Random(seed); W,H=1240,1700; p=Image.new('RGB',(W,H),(250,249,244)); d=ImageDraw.Draw(p); truth=[]
    d.text((80,60),{'a':'たし算と ひき算','m':'かけ算九九','w':'あまりの ある わり算'}[k],font=f(48),fill=(30,30,30)); d.line((60,130,1180,130),fill=(90,90,90),width=3)
    for i in range(20):
        if k=='a':
            o=R.choice('＋−'); a,b=R.randint(21,89),R.randint(6,49)
            if o=='−' and b>=a: a,b=b+20,a
            c=a+b if o=='＋' else a-b; w=[c+10,c-10,c+1,c-1]
        elif k=='m': o='×';a,b=R.randint(2,9),R.randint(2,9);c=a*b;w=[c+a,c-a,c+1,a*(b-1)+1]
        else: o='÷';b=R.randint(3,9);a=b*R.randint(3,9)+R.randint(1,b-1);c=(a//b,a%b);w=[(c[0]-1,c[1]),(c[0],c[1]+1),(c[0]+1,c[1])]
        z=R.random(); st='ng' if z<.25 else 'no' if z<.35 else 'ok'; v=c if st=='ok' else R.choice(w)
        x=80+560*(i%2); y=180+145*(i//2); d.text((x,y),f'({i+1})',font=f(28),fill=(40,40,40)); d.text((x+62,y),f'{a} {o} {b} ＝',font=f(44),fill=(25,25,25)); X=x+62+d.textlength(f'{a} {o} {b} ＝',font=f(44))+14
        if k=='w': d.text((X+75,y+4),'あまり',font=f(34),fill=(25,25,25))
        if st!='no':
            if k=='w': dig(p,X,y-6,v[0],R); dig(p,X+185,y-6,v[1],R)
            else: dig(p,X,y-6,v,R)
        truth.append(dict(q=f'{a}{o}{b}',c='|'.join(map(str,c)) if k=='w' else str(c),k='' if st=='no' else '|'.join(map(str,v)) if k=='w' else str(v),st=st))
    A=np.asarray(p).astype(float); g=np.linspace(.72,1.02,W)[None,:,None]*np.linspace(1.0,.85,H)[:,None,None]; A=A*g+np.random.RandomState(seed).normal(0,5,A.shape)
    p=Image.fromarray(A.clip(0,255).astype('uint8')).rotate(R.uniform(-3,3),expand=True,fillcolor=(90,75,60)).filter(ImageFilter.GaussianBlur(.8)); p.save(f'/tmp/sai/s_{k}{seed}.jpg',quality=82); json.dump(truth,open(f'/tmp/sai/s_{k}{seed}.json','w'),ensure_ascii=False)
for k,s in (('a',11),('m',12),('w',13)): sheet(k,s)
