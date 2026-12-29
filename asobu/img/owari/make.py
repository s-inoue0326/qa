# 終わりの画面の部屋（back＝奥、front＝手前。間に仲間の絵を入れる）。/tmp/bl/bin/python s.py <場面> <出力> [小]
import bpy,math,sys,random
K,OUT,SM=sys.argv[1],sys.argv[2],len(sys.argv)>3
A=math.radians(20);random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
F=[];B=[];cur=B;M={}
def rgb(h):
    h=h.lstrip('#');return tuple((((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/3294) for i in (0,2,4))+(1,)
def mat(c,em=0,r=.6):
    k=(c,em,r)
    if k in M:return M[k]
    m=bpy.data.materials.new(str(k));m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=rgb(c);b.inputs['Roughness'].default_value=r
    if em:b.inputs['Emission Color'].default_value=rgb(c);b.inputs['Emission Strength'].default_value=em
    M[k]=m;return m
def box(x,y,z,w,d,h,c,em=0,bv=.04,rz=0,rx=0,ry=0):  # x,y まん中、z 下
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z+h/2),rotation=(rx,ry,rz));o=bpy.context.object;o.scale=(w,d,h);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bv:
        v=o.modifiers.new('b','BEVEL');v.width=min(bv,w*.3,d*.3,h*.3);v.segments=3
        for p in o.data.polygons:p.use_smooth=True
        w2=o.modifiers.new('n','WEIGHTED_NORMAL')
    o.data.materials.append(mat(c,em));cur.append(o);return o
def cyl(x,y,z,r,h,c,n=8,r2=None,em=0):
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2 is None else r2,depth=h,location=(x,y,z+h/2));o=bpy.context.object;v=o.modifiers.new('b','BEVEL');v.width=.025;v.segments=2;o.data.materials.append(mat(c,em));cur.append(o);return o
def floor(c1,c2,plank=True):
    box(0,0,-.3,14,12,.2,c1,bv=0)
    if plank:
        for i in range(-9,10):
            for j in range(-4,5):box(i*.8+(.4 if j%2 else 0),j*.62,-.1,.78,.6,.1,random.choice([c1,c2,c1]),bv=.015)
    else:
        for i in range(-9,10):
            for j in range(-7,8):box(i*.7,j*.7,-.1,.68,.68,.1,c1 if (i+j)%2 else c2,bv=.02)
def wall(c,base='#ffffff'):
    box(0,2.4,-.1,16,.2,12,c,bv=0);box(0,2.27,0,16,.1,.22,base)
def window(x,z,w,h,sky,sun=None,cloud=True):
    box(x,2.3,z,w+.26,.12,h+.26,'#fffdf5');box(x,2.23,z+.13,w,.04,h,sky,em=.9,bv=0)
    if sun:cyl(x+w*.2,2.19,z+.13+h*.45,.26,.03,sun,n=16,em=1.5).rotation_euler[0]=math.pi/2
    if cloud:box(x-w*.18,2.19,z+h*.62,.5,.02,.13,'#ffffff',em=.8,bv=.01);box(x-w*.12,2.18,z+h*.7,.26,.02,.13,'#ffffff',em=.8,bv=.01)
    box(x,2.17,z+.13,.08,.04,h,'#fffdf5');box(x,2.14,z+.13+h/2-.04,w,.04,.08,'#fffdf5');box(x,2.12,z-.06,w+.5,.24,.1,'#fffdf5')
    for s in (-1,1):box(x+s*(w/2+.2),2.12,z+.0,.3,.08,h+.36,'#ff9f7a');
    box(x,2.04,z+h+.24,w+1.0,.08,.12,'#a5673a')
def plant(x,y,z=0,k=1):
    box(x,y,z,.42*k,.42*k,.36*k,'#e2745a')
    for i in range(9):a=i*.7;box(x+.2*k*math.cos(a)*(i%3),y+.14*k*math.sin(a),z+.36*k+i*.075*k,.24*k,.24*k,.24*k,['#6cc26a','#4fae5c','#8ad67a'][i%3])
SX=[-3.0,-1.55,0,1.55,3.0]
def bag(x,y,c,k=1):
    box(x,y,0,.8*k,.42*k,.8*k,c,bv=.1);box(x,y-.24*k,.1*k,.56*k,.1*k,.34*k,c,bv=.05);box(x,y-.24*k,.44*k,.8*k,.1*k,.1*k,'#fff3c4',bv=.02);box(x,y-.31*k,.36*k,.14*k,.05*k,.18*k,'#fff3c4',bv=.02)
    box(x,y,.8*k,.36*k,.1*k,.07*k,'#7a4a2a');box(x-.17*k,y,.76*k,.07*k,.1*k,.1*k,'#7a4a2a');box(x+.17*k,y,.76*k,.07*k,.1*k,.1*k,'#7a4a2a')
WARM=1;NIGHT=False
if K=='gohan':
    floor('#d99a5e','#cf8c50');wall('#ffe7bd');window(-2.35,2.05,1.7,1.35,'#ffb072','#fff0a8');
    # 食器だな
    box(2.45,2.05,1.9,2.2,.45,.1,'#a5673a');box(2.45,2.05,2.75,2.2,.45,.1,'#a5673a')
    for i,c in enumerate(['#ff8f7a','#7cc4ee','#ffd84d','#8ad67a']):cyl(1.7+i*.5,2.0,2.0,.17,.28,c,n=8,r2=.2)
    for i,c in enumerate(['#ffd84d','#ffffff','#ff8f7a']):cyl(1.8+i*.62,2.1,2.85,.27,.06,c,n=12).rotation_euler[0]=1.2
    box(0,.4,4.35,.05,.05,3,'#7a4a2a');cyl(0,.4,3.75,.62,.42,'#ff7f66',n=8,r2=.24);cyl(0,.4,3.66,.3,.1,'#fff6c8',n=8,em=5)
    box(0,.2,0,8,3.4,.03,'#fff3dc',bv=.01)
    for i,x in enumerate(SX):
        c=['#e8785a','#5fb0e0','#ffc83a','#7cc96e','#b48ae0'][i];w=1.12
        box(x,.95,.1,w,.7,.75,c);box(x,1.24,.8,w,.14,1.25,c,bv=.08);box(x,1.16,1.15,w*.62,.05,.1,'#ffffff');box(x,1.16,1.45,w*.62,.05,.1,'#ffffff')
        if i==2:
            for j in (-1,1):box(x+j*w*.42,1.2,2.0,.16,.18,.18,'#ff7f66',bv=.05)
    cur=F
    box(0,-.45,1.0,8.1,1.5,.16,'#c98348',bv=.06);box(0,-.45,1.15,7.7,1.3,.03,'#fff8ea',bv=.01)
    for x in (-3.7,3.7):
        for y in (-1.0,.1):box(x,y,0,.26,.26,1.0,'#a5673a')
    box(0,-1.1,.72,7.6,.08,.3,'#b87640')
    for i,x in enumerate(SX):
        cyl(x-.24,-.55,1.18,.17,.2,'#d9534a',n=10,r2=.27);
        for q in range(7):box(x-.24+.13*math.cos(q),-.55+.13*math.sin(q),1.34,.16,.16,.12,'#ffffff')
        box(x-.24,-.55,1.42,.18,.18,.1,'#ffffff')
        cyl(x+.3,-.68,1.18,.15,.16,'#4a5a8a',n=10,r2=.22);cyl(x+.3,-.68,1.32,.19,.03,'#e0a24a',n=10);box(x+.27,-.7,1.34,.09,.09,.05,'#fff8ea');box(x+.37,-.62,1.34,.08,.05,.03,'#59b35a')
        box(x+.0,-1.0,1.18,.62,.04,.04,'#7a3a2a',bv=.01)
    for x,c in ((-.78,0),(.78,1),(-2.28,1),(2.28,0)):
        cyl(x,-.1,1.18,.36,.05,'#ffffff',n=14)
        if c==0:
            for q in range(3):box(x-.17+q*.17,-.1,1.23,.15,.26,.17,'#ffd34d',bv=.05)
            box(x+.02,-.28,1.23,.14,.1,.12,'#59b35a')
        else:
            for q in range(4):box(x-.15+.3*(q%2),-.18+.2*(q//2),1.23,.18,.16,.15,'#e0673a',bv=.06)
            box(x,-.08,1.36,.2,.18,.12,'#59b35a',bv=.05)
elif K=='kaban':
    floor('#e9d3ae','#dfc59a',False);wall('#cfeafc')
    # あいた玄関：朝の外
    box(0,2.32,0,2.9,.1,3.35,'#a5673a',bv=.05);box(0,2.26,.05,2.5,.05,3.1,'#8fd8ff',em=.95,bv=0);box(0,2.22,.05,2.5,.05,.95,'#8ad67a',em=.7,bv=0)
    cyl(.72,2.18,2.45,.3,.03,'#fff0a0',n=16,em=2.4).rotation_euler[0]=math.pi/2
    box(-.6,2.17,2.25,.62,.02,.16,'#ffffff',em=.9,bv=.01);box(-.5,2.16,2.36,.32,.02,.16,'#ffffff',em=.9,bv=.01)
    box(-.35,2.16,.9,.75,.03,.55,'#fff3dc',em=.6,bv=0);box(-.35,2.13,1.42,.95,.03,.14,'#ff7f66',em=.6);box(-.35,2.12,1.55,.6,.03,.14,'#ff7f66',em=.6);box(-.35,2.12,.9,.2,.03,.32,'#a5673a',em=.4,bv=0)
    box(-.35,2.12,.05,.34,.03,.86,'#e9d3ae',em=.4,bv=0)
    box(-1.72,1.75,0,.12,1.1,3.2,'#ffc83a',rz=-.35);box(-1.6,1.35,1.5,.14,.12,.12,'#ffffff')
    box(3.0,2.15,2.35,1.9,.2,.16,'#a5673a')
    for i,c in enumerate(['#ff8f7a','#ffd84d','#7cc4ee']):
        box(2.4+i*.6,2.02,2.18,.08,.14,.2,'#ffffff');cyl(2.4+i*.6,1.95,1.86,.27,.1,c,n=12);cyl(2.4+i*.6,1.95,1.94,.18,.18,c,n=10)
    box(-3.1,2.0,0,1.3,.6,1.5,'#d9a066');
    for j in range(3):box(-3.1,1.8,.12+j*.46,1.1,.3,.34,'#8a5a34');box(-3.3,1.7,.14+j*.46,.24,.3,.16,['#ff7f66','#7cc4ee','#8ad67a'][j]);box(-3.0,1.7,.14+j*.46,.24,.3,.16,['#ff7f66','#7cc4ee','#8ad67a'][j])
    plant(-3.1,2.0,1.5,.9)
    box(0,.4,0,7.6,1.7,.03,'#ff9f7a',bv=.01);box(0,.4,.02,7.2,1.35,.03,'#ffd2b0',bv=.01)
    cur=F
    for i,x in enumerate(SX):
        if i!=2:bag(x+.42*(1 if x<0 else -1),-.75,['#ff7f66','#5fb0e0','','#7cc96e','#b48ae0'][i],.72)
    bag(0,-.35,'#ffc83a',1.5)
    for s in (-1,1):box(s*.24,-1.35,0,.34,.6,.2,'#ff5a4a',bv=.08);box(s*.24,-1.2,.16,.32,.3,.14,'#ffffff',bv=.05)
elif K=='furo':
    floor('#bfe6ee','#a9dbe6',False);wall('#dff6f7')
    for i in range(-9,10):
        for j in range(0,9):box(i*.8,2.28,.25+j*.66,.76,.06,.62,['#cdeff2','#e8fafa','#bfe8ee'][(i*3+j)%3],bv=.02)
    window(2.4,2.35,1.6,1.1,'#7a86d8','#fff3b0')
    box(-2.6,2.1,2.45,1.9,.4,.1,'#ffffff')
    for i,c in enumerate(['#ff8f7a','#ffd84d','#8ad67a']):cyl(-3.2+i*.55,2.0,2.55,.17,.42,c,n=8);cyl(-3.2+i*.55,2.0,2.97,.07,.12,'#ffffff',n=8)
    box(0,.75,.0,8.0,1.6,1.25,'#7cc4ee',bv=.02);box(0,.75,1.22,8.0,1.6,.06,'#8fdcff',em=.25,bv=.02)
    for i in range(46):
        x=random.uniform(-3.8,3.8);r=random.uniform(.1,.24);box(x,random.uniform(.9,1.45),1.25,r*2,r*2,r*1.5,'#ffffff',bv=.08)
    cur=F
    for i in range(27):box(-3.9+i*.3,-.12,0,.285,.2,1.45+(.03 if i%2 else 0),['#dba066','#d0945a','#e2ab74'][i%3],bv=.04)
    box(0,-.18,.95,8.1,.18,.14,'#a5673a');box(0,-.18,.28,8.1,.18,.14,'#a5673a')
    for i in range(40):
        x=random.uniform(-3.8,3.8);r=random.uniform(.09,.2)
        if abs(x)<1.15:continue
        box(x,.12,1.38,r*2,r*1.6,r*1.6,'#ffffff',bv=.07)
    # まん中：あひると おけ
    box(.78,.16,1.4,.62,.5,.36,'#ffd84d',bv=.1);box(.76,.1,1.72,.42,.4,.4,'#ffd84d',bv=.1);box(.76,-.14,1.8,.2,.14,.09,'#ff8a3a',bv=.03)
    for s in (-1,1):box(.76+s*.12,-.1,1.93,.07,.03,.1,'#3a2a18',bv=.01)
    cyl(2.6,-1.1,0,.36,.42,'#e2ab74',n=12,r2=.44);box(-2.6,-1.15,0,1.0,.5,.14,'#ff9f7a',bv=.06);box(-2.6,-1.15,.14,.94,.46,.13,'#ffffff',bv=.06);box(-2.6,-1.15,.27,.9,.44,.13,'#7cc4ee',bv=.06)
elif K=='neru':
    NIGHT=True
    floor('#a9794f','#9d6d45');wall('#4a5aa8','#6a7ac8');window(-2.35,2.15,1.7,1.35,'#1c2a6e',None,False)
    for i in range(9):box(-2.35+random.uniform(-.7,.7),2.19,2.4+random.uniform(0,1.1),.05,.02,.05,'#fff3b0',em=3,bv=0)
    cyl(-2.05,2.18,2.95,.27,.03,'#ffe58a',n=16,em=2).rotation_euler[0]=math.pi/2
    for i in range(7):
        x=.4+i*.55;box(x,2.2,3.0-.25*math.sin(i*.52+.0)+.1,.2,.05,.2,['#ffe58a','#ffb3a0','#a9e0ff'][i%3],em=2.2,ry=.78)
    box(3.3,1.9,0,.8,.6,1.0,'#a5673a');cyl(3.3,1.8,1.0,.12,.35,'#ffffff',n=8);cyl(3.3,1.8,1.3,.36,.42,'#ffd98a',n=8,r2=.22,em=3)
    box(0,.4,0,8.4,2.6,.35,'#8a5a34',bv=.06);box(0,1.65,.3,8.4,.2,1.35,'#a5673a',bv=.08);box(0,.35,.35,8.0,2.3,.3,'#ffffff',bv=.1)
    for i,x in enumerate(SX):box(x,1.12,.62,1.24,.62,.34,['#ffd2c4','#cfe6ff','#fff0a8','#d2f0c8','#e4d4ff'][i],bv=.14)
    cur=F
    cs=['#ff8f7a','#5fb0e0','#ffc83a','#7cc96e','#b48ae0']
    for i,x in enumerate(SX):
        for r in range(1 if i==2 else 0,3):
            for q in range(3):box(x-.48+q*.48,.02-r*.5,.62-(.1*r if r else 0),.47,.49,.42 if i!=2 else .3,cs[i] if (q+r)%2 else '#fff6e6',bv=.09)
        for q in range(3):box(x-.48+q*.48,-1.28,.05,.47,.16,.8 if i!=2 else .7,cs[i] if q%2==0 else '#fff6e6',bv=.06)
else:
    floor('#8ad67a','#7cc96e',False);box(0,2.4,-.1,16,.2,12,'#ffc48a',em=.35,bv=0)
    for i in range(14):h=random.uniform(.3,1.0);box(-6+i*.95,2.2,0,1.0,.3,h,'#e08a6a',em=.2,bv=.02)
    cyl(-2.6,2.2,1.5,.62,.04,'#fff0a0',n=20,em=2).rotation_euler[0]=math.pi/2
    box(1.0,1.6,0,4.0,1.0,2.3,'#fff3dc');
    for j in range(4):box(1.0,1.5,2.3+j*.3,4.7-j*.95,1.5,.3,'#e8645a',bv=.05)
    box(1.0,1.05,0,1.0,.1,1.6,'#a5673a');box(1.32,.98,.75,.1,.06,.1,'#ffd84d');box(-.35,1.07,.9,.8,.08,.8,'#ffe58a',em=2.0);box(2.35,1.07,.9,.8,.08,.8,'#ffe58a',em=2.0)
    for x in (-.35,2.35):box(x,1.0,.88,.07,.04,.84,'#a5673a',bv=.01);box(x,.97,1.26,.84,.04,.07,'#a5673a',bv=.01)
    for i in range(5):box(1.0-.08*i,.5-i*.55,-.02,1.0,.45,.06,'#e9d3ae')
    for i in range(12):x=random.uniform(-4,4);y=random.uniform(-1.6,-.9);box(x,y,0,.05,.05,.22,'#59b35a',bv=0);box(x,y,.2,.18,.18,.12,['#ff8f7a','#ffffff','#ffd84d'][i%3],bv=.04)
    cur=F;box(-5,-1.5,0,.1,.1,.1,'#59b35a')
# 光とカメラ
def area(loc,size,en,c,tgt=(0,0,1)):
    d=bpy.data.lights.new('a','AREA');d.size=size;d.energy=en;d.color=rgb(c)[:3];o=bpy.data.objects.new('a',d);sc.collection.objects.link(o);o.location=loc
    from mathutils import Vector
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
if NIGHT:area((-4,-7,8),6,520,'#a9b8ff');area((3.3,.6,2.6),.8,70,'#ffc06a');area((0,-6,5),5,170,'#ffd8a8')
else:area((-4,-7,8),5,900,'#fff1da');area((5,-5,5),6,300,'#e6f0ff')
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=rgb('#8f9be0' if NIGHT else '#fff6ea');w.node_tree.nodes['Background'].inputs[1].default_value=.35 if NIGHT else .62
c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=8;o=bpy.data.objects.new('c',c);sc.collection.objects.link(o);sc.camera=o
v0=1.85;D=20;o.location=(0,-D*math.cos(A)+0*math.sin(A),v0/math.cos(A)+D*math.sin(A));o.rotation_euler=(math.pi/2-A,0,0)
r=sc.render;r.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=24 if SM else 40;sc.cycles.use_denoising=True;r.resolution_x,r.resolution_y=(720,540) if SM else (1280,960);sc.view_settings.view_transform='Standard';sc.view_settings.exposure=-.12 if NIGHT else -.42;r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA'
for q in F:q.visible_camera=False
r.filepath=OUT+'_back.png';bpy.ops.render.render(write_still=True)
r.film_transparent=True
for q in F:q.visible_camera=True
for q in B:q.visible_camera=False
r.filepath=OUT+'_front.png';bpy.ops.render.render(write_still=True)
