# はかって直す橋の絵。python3 scene.py <bg|lit|ita> <出力png> [小]。真上でなく15度見下ろしの平行投影（横の長さが どこでも同じ＝1cmが25px）
import bpy,math,sys,random
K,OUT,SM=sys.argv[1],sys.argv[2],len(sys.argv)>3
src=open(''+__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../img/owari/make.py').read()
A=math.radians(15);random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
F=[];B=[];cur=B;M={}
s=src.index('def rgb(');e=src.index('def floor(');exec(src[s:e])
def tree(x,y,z,h=1.6,c=('#3f9a4a','#57b55c','#2f7f44')):
    box(x,y,z,.34,.34,h*.6,'#8a5a34')
    for i in range(3):
        w=1.35-.3*i;box(x+random.uniform(-.05,.05),y,z+h*.5+i*.42,w,w,.47,c[i%3],bv=.05)
def grass(x0,x1,y0,y1,z):
    st=.5;i=0
    x=x0+st/2
    while x<x1:
        y=y0+st/2
        while y<y1:
            box(x,y,z-.3,st*.985,st*.985,.3+random.choice([0,0,.02]),random.choice(['#79c768','#84cf70','#6fbe60']),bv=.02);y+=st
        x+=st
def flower(x,y,z,c):
    box(x,y,z,.05,.05,.2,'#4aa04a',bv=0);box(x,y,z+.18,.17,.17,.12,c,bv=.03)
if K=='ita':
    # 板だけ：16cm=3.2。左端 x=0
    L=3.2
    for j in range(3):box(L/2,-.62+j*.42,-.2,L,.405,.2,['#d9964f','#e3a35c','#d18d47'][j],bv=.025)
    for x,j,w in((.35,0,.4),(1.5,0,.3),(2.5,0,.4),(.8,1,.35),(2.0,1,.45),(.3,2,.3),(1.3,2,.45),(2.75,2,.25)):box(x+w/2,-.62+j*.42+.07*(1 if k_%2 else -1) if (k_:=int(x*10)) else 0,-.02,w,.03,.026,'#b87838',bv=0)
else:
    # 岸（土のだん＋草）
    for sx in(-1,1):
        x0,x1=(-9,-4.5) if sx<0 else (4.5,9)
        for r in range(5):
            x=x0+.45
            while x<x1:
                box(x,-1.0+random.uniform(-.03,.03),-.3-(r+1)*.5,.88,.5,.49,random.choice(['#a5714a','#b07c52','#976440']) if r%2 else random.choice(['#8f8f9a','#a5714a','#b58258']),bv=.05);x+=.9
        for r in range(5):box((x1 if sx<0 else x0)-sx*-.12,0.6,-.3-(r+1)*.5,.3,3.2,.49,['#976440','#a5714a'][r%2],bv=.05)
        box((x0+x1)/2,1.5,-2.8,4.5,5,2.5,'#976440',bv=0)
        grass(x0,x1,-1.2,4,0)
    # 川
    box(0,2,-2.85,9.2,8,.1,'#3aa9dc',bv=0)
    for i in range(26):box(random.uniform(-4.2,4.2),random.uniform(-1.4,4.5),-2.76,random.uniform(.4,.9),.09,.02,'#a9e4fa',bv=0,em=.2)
    for x,y,w in((-3.4,-.6,.8),(3.2,-.4,.9),(1.0,1.6,.6),(-1.2,2.4,.7)):box(x,y,-2.8,w,w*.8,.4,'#9a9aa6',bv=.09);box(x+.3,y-.3,-2.8,w*.5,w*.4,.22,'#b3b3bd',bv=.06)
    # 奥の土地と丘
    box(0,6.5,-2.8,20,3,2.75,'#6fb866',bv=0)
    for i in range(20):box(-9.5+i,5.1,-2.8,.98,.4,2.6+random.choice([0,.1]),random.choice(['#9c6b46','#a87650']),bv=.04)
    for i in range(20):box(-9.5+i,6,-.2,.98,1.9,.25,random.choice(['#79c768','#84cf70','#6fbe60']),bv=.03)
    for x in(-3.9,-2.6,-.9,.9,2.3,3.7):tree(x,5.6+random.uniform(-.2,.2),.05,.7+random.uniform(0,.35))
    # 橋の柱（両岸）と 奥のロープ手すりの柱
    for sx in(-1,1):
        for y in(-.95,.55):
            box(sx*4.72,y,0,.3,.3,1.0,'#8a5230',bv=.05);box(sx*4.72,y,1.0,.4,.4,.12,'#c98348',bv=.04)
        # 板をのせる石
        box(sx*4.66,-.2,-.32,.4,1.7,.3,'#b9b9c4',bv=.05)
    # 下の支え（柱3本）：板はこの上にのる
    for y in(-.7,.3):
        box(0,y,-.36,9.1,.12,.14,'#7a4a2c',bv=.02)
    for x in(-2.7,0,2.7):
        for y in(-.7,.3):box(x,y,-2.9,.2,.2,2.55,'#8a5230',bv=.03)
    # 左の岸
    tree(-7.3,2.4,0,1.5);tree(-5.7,3.2,0,1.0)
    # 右の岸：家
    hx,hy=6.4,1.6
    box(hx,hy,0,2.3,1.7,1.7,'#fff3dc',bv=.04)
    for i in range(5):box(hx,hy,1.65+i*.27,2.75-i*.46,2.1-i*.3,.3,['#d9534a','#e0635a'][i%2],bv=.05)
    box(hx+.62,hy-.88,0,.52,.1,1.0,'#8a5230',bv=.03);box(hx+.78,hy-.95,.45,.07,.05,.07,'#ffd34d',bv=.02)
    lit=K=='lit'
    for wx in(-.78,-.12):
        box(hx+wx,hy-.87,.62,.56,.08,.62,'#8a5230',bv=.02)
        box(hx+wx,hy-.92,.68,.44,.05,.5,'#ffc23a' if lit else '#48506e',bv=0,em=1.0 if lit else 0)
        box(hx+wx,hy-.95,.68,.04,.04,.5,'#8a5230',bv=0);box(hx+wx,hy-.95,.91,.44,.04,.04,'#8a5230',bv=0)
    box(hx-.75,hy+.3,2.0,.34,.34,1.0,'#9a9aa6',bv=.03)
    if lit:
        for wx in(-.78,-.12):
            l=bpy.data.lights.new('w','AREA');l.energy=7;l.size=.6;l.color=(1,.75,.35);o=bpy.data.objects.new('w',l);o.location=(hx+wx,hy-1.05,.9);o.rotation_euler=(math.radians(90),0,0);sc.collection.objects.link(o)
    tree(8.0,3.6,0,1.0)
    for x,y,c in((-8,-.4,'#ff8f7a'),(-6.6,-.9,'#ffd84d'),(-5.3,1.6,'#ffffff'),(5.4,.9,'#ff8fc0'),(7.9,-.3,'#ffd84d'),(5.6,-.8,'#ffffff'),(-7.7,1.2,'#ff8fc0'),(8.3,.9,'#ff8f7a')):flower(x,y,0,c)
# 光
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=rgb('#cfe9fb');w.node_tree.nodes['Background'].inputs[1].default_value=.75
l=bpy.data.lights.new('s','SUN');l.energy=2.6;l.angle=.25;l.color=(1,.95,.86);o=bpy.data.objects.new('s',l);o.rotation_euler=(math.radians(42),math.radians(-24),0);sc.collection.objects.link(o)
c=bpy.data.cameras.new('c');c.type='ORTHO';co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);sc.camera=co;co.rotation_euler=(math.radians(75),0,0)
R=sc.render;c.clip_end=200
def look(x,z,wd,W,H):
    c.ortho_scale=wd if W>=H else wd*H/W;d=40;co.location=(x,-d*math.cos(A),z+d*math.sin(A));R.resolution_x,R.resolution_y=W,H
if K=='ita':look(1.6,-.02,3.44,430,110);R.film_transparent=True
else:look(0,.55,16,2000,900);R.film_transparent=True
if SM and K!='ita':R.resolution_percentage=50
sc.view_settings.view_transform='Standard'
R.engine='CYCLES';sc.cycles.samples=24 if SM else 96;sc.cycles.use_denoising=True;R.image_settings.file_format='PNG';R.image_settings.color_mode='RGBA';R.filepath=OUT
bpy.ops.render.render(write_still=True)
