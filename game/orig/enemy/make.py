import json, os, numpy as np
from PIL import Image
SRC='/home/user/qa/game'; OUT='/home/user/qa/game/enemy'; os.makedirs(OUT,exist_ok=True)
EN=json.load(open('/home/user/gm/en/enemies.json'))
POSES=['wild_idle','wild_attack','smile_idle','smile_joy']
def hue(im,deg,sat):
    a=np.array(im.convert('RGBA')); al=a[...,3]
    hsv=np.array(Image.fromarray(a[...,:3]).convert('HSV')).astype(np.int16)
    hsv[...,0]=(hsv[...,0]+int(deg/360*256))%256
    hsv[...,1]=np.clip(hsv[...,1]*sat,0,255)
    rgb=np.array(Image.fromarray(hsv.astype(np.uint8),'HSV').convert('RGB'))
    return Image.fromarray(np.dstack([rgb,al]),'RGBA')
def tint(im,hx):
    a=np.array(im.convert('RGBA')).astype(np.float32); c=np.array([int(hx[i:i+2],16) for i in (1,3,5)],np.float32)
    l=(a[...,0]*.3+a[...,1]*.59+a[...,2]*.11)[...,None]/255
    t=np.clip(l*c*1.5,0,255); a[...,:3]=a[...,:3]*.25+t*.75
    return Image.fromarray(a.astype(np.uint8),'RGBA')
for e in EN:
    for p in POSES:
        im=Image.open(f"{SRC}/monster_{e['base']}_{p}.webp")
        if e.get('tint'): im=tint(im,e['tint'])
        elif e.get('hue',0) or e.get('sat',1)!=1: im=hue(im,e.get('hue',0),e.get('sat',1))
        im.save(f"{OUT}/{e['id']}_{p}.webp",quality=82,method=4)
print(len(EN),'enemies')
