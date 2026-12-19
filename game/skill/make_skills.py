"""Run /tmp/rc311/bin/python -B make_skills.py from skills_art.
Cycles renders in sixteenths of the hero's height. Pillow composites the
transparent passes, glow, graphic strokes and a separate comparison plate.
"""
import os
import sys
from pathlib import Path
from math import pi, sin, cos, radians
from contextlib import contextmanager
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parent
GAME = ROOT.parent / 'skills_design/qa/game'
os.environ.update(TMPDIR=str(ROOT), XDG_CACHE_HOME=str(ROOT))
sys.dont_write_bytecode = True
import bpy
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops, ImageEnhance

U = 1/16
TAU = pi*2
AA = 3
L = Image.Resampling.LANCZOS
SKILLS = ['sumidashi','shitsujun','menshin']
MENSHIN_SIZE = 320
ULTIMATE_BUDGET = 130_000  # Includes the 128px icon.
INK = '131B32'
STEEL = '627D99'
GOLD = 'FFB02F'
RED = 'D92321'
CREAM = 'FFF4D3'
MINT = '70FFDE'

def linear(c):
    return tuple(((n/255+.055)/1.055)**2.4 if n>10 else n/3294.6 for n in bytes.fromhex(c))+(1,)

def material(key):
    if not isinstance(key,str):
        return key
    if key in mats:
        return mats[key]
    color = linear(key[:6])
    m = bpy.data.materials.new(key)
    mats[key] = m
    m.use_nodes = True
    inputs = m.node_tree.nodes.get('Principled BSDF').inputs
    inputs['Base Color'].default_value = color
    inputs['Roughness'].default_value = .29
    inputs['Coat Weight'].default_value = .16
    if key.endswith('+'):
        inputs['Emission Color'].default_value = color
        inputs['Emission Strength'].default_value = .65
    if key.endswith('m'):
        inputs['Metallic'].default_value = .35
    return m

def start(span, elev=17, az=0, center=(0,0,0)):
    global sc, mats
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats = {}
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 12
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('Softbox')
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.58,.67,.88,1)
    e,a = radians(elev), radians(az)
    bpy.ops.object.camera_add()
    cam = sc.camera = bpy.context.object
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = span*U
    to = Vector(center)*U
    cam.location = to+Vector((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))*6
    cam.rotation_euler = (to-cam.location).to_track_quat('-Z','Y').to_euler()
    for pos,sz,power,c in [((-2,-3,4),3,310,(1,.9,.78)),((3,-2,1.5),3,145,(.7,.85,1)),((1,2,3),2,370,(.84,.95,1))]:
        bpy.ops.object.light_add(type='AREA',location=Vector(pos)+to)
        ob = bpy.context.object
        ob.rotation_euler = (to-ob.location).to_track_quat('-Z','Y').to_euler()
        ob.data.shape = 'DISK'
        ob.data.size,ob.data.energy,ob.data.color = sz,power,c

@contextmanager
def quiet():
    sys.stdout.flush()
    old = os.dup(1)
    with open(os.devnull,'w') as dev:
        try:
            os.dup2(dev.fileno(),1)
            yield
        finally:
            os.dup2(old,1)
            os.close(old)

def render(name, size):
    print('Cycles',name,flush=True)
    sc.render.resolution_x = sc.render.resolution_y = size
    sc.render.resolution_percentage = 100
    sc.render.filepath = str(work/(name+'.png'))
    with quiet():
        bpy.ops.render.render(write_still=True)
    return Image.open(sc.render.filepath).convert('RGBA')

def model(verts,faces,c,bevel=0,smooth=True):
    me = bpy.data.meshes.new('part')
    me.from_pydata([Vector(v)*U for v in verts],[],faces)
    ob = bpy.data.objects.new('part',me)
    sc.collection.objects.link(ob)
    me.materials.append(material(c))
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    if bevel:
        b = ob.modifiers.new('round','BEVEL')
        b.width = bevel*U
        b.segments = 4
        b.harden_normals = True
        ob.modifiers.new('normals','WEIGHTED_NORMAL')
    return ob

def stacks(rows,c,b=0,smooth=True):
    n = len(rows[0])
    v = [p for row in rows for p in row]
    f = [list(reversed(range(n))),list(range(len(v)-n,len(v)))]
    for j in range(len(rows)-1):
        for i in range(n):
            l,r = j*n+i,j*n+(i+1)%n
            f.append((l,r,r+n,l+n))
    return model(v,f,c,b,smooth)

def box(p,s,c,b=.128):
    x,y,z = p
    w,d,h = (a*.5 for a in s)
    return stacks([[(x+i*w,y+j*d,z+k*h) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]] for k in [-1,1]],c,b)

def cyl(p,r,h,c,b=.08,n=48,axis='z',shear=0):
    x,y,z = p
    def point(i,k):
        u,v,t = r*cos(i*TAU/n),r*sin(i*TAU/n),k*h*.5
        if axis=='y': return x+u,y-t,z+v
        if axis=='x': return x+t,y+u,z+v
        return x+u+shear*k*.5,y+v,z+t
    return stacks([[point(i,k) for i in range(n)] for k in [-1,1]],c,b)

def lathe(p,profile,c,n=48):
    x,y,z = p
    return stacks([[(x+r*cos(i*TAU/n), y+r*sin(i*TAU/n), z+h) for i in range(n)] for h,r in profile],c)

def pot():
    start(18,25,17)
    # Lacquered wooden body, brass guides, open ink well and winding reel.
    box((-.15,0,-1.57),(11.9,4.35,1.8),'99192A',.6)
    box((-.1,0,-1.89),(11.1,4.42,.35),'FF9820m',.15)
    box((0,0,-2.35),(10.4,3.9,.62),INK,.24)
    box((0,0,-.94),(11.75,4.63,.76),'EF3422',.3)
    for y in [-1.65,1.65]:
        cyl((-3.3,y,.44),3.31,.74,RED,.2,axis='y')
        cyl((-3.3,y*1.25,.44),2.93,.28,GOLD+'m',.12,axis='y')
    cyl((-3.3,0,.44),2.86,2.66,INK,.13,axis='y')
    for y in range(-4,5):
        cyl((-3.3,y*.3,.44),2.89,.13,'283045',.055,axis='y')
    for y,r,d,c in [(-2.25,2.55,.26,'202139'),(-2.4,2.10,.22,'C6261D'),(-2.55,1.22,.34,'FFBD41m'),(-2.8,.68,.35,INK),(-3.04,.35,.22,CREAM)]:
        cyl((-3.3,y,.44),r,d,c,.09,axis='y')
    for i in range(6):
        a = i*pi/3
        cyl((-3.3+1.67*cos(a),-2.54,.44+1.67*sin(a)),.26,.19,GOLD,.07,12,'y')
    box((-4.2,-3,.44),(2.34,.42,.64),GOLD+'m',.18)
    cyl((-5.16,-3.4,.44),.48,1.32,INK,.13,axis='y')
    cyl((-5.16,-4.1,.44),.35,.2,'FFBE37m',.08,axis='y')
    lathe((2.88,0,0),[(-1.2,1.82),(-.67,2.48),(.4,2.7),(.95,2.65),(1.12,2.54),(1.13,2.2),(.85,2.05),(.4,1.97)],'F13221')
    cyl((2.88,0,.97),2.65,.32,GOLD+'m',.14)
    cyl((2.88,0,1.15),2.19,.13,'080F20',.06)
    cyl((2.88,0,1.21),1.76,.1,'11172B',.04)
    for x,r,d,c in [(5.35,1.05,1.75,INK),(6.04,.9,.67,GOLD+'m'),(6.5,.56,.75,INK),(6.88,.59,.28,GOLD)]:
        cyl((x,0,-.25),r,d,c,.1,12,'x')
    box((2.9,-2.6,-.07),(1.69,.45,1.5),'FFBA38m',.18)
    box((2.9,-2.86,-.07),(.88,.13,.8),INK,.1)
    return render('pot',640)

def bearing(i,dx,compress):
    start(25,16,23)
    top=3.15
    bot=-3.15+compress
    for side,x,z in [(1,0,top),(-1,dx,bot)]:
        for off,w,h,c in [(.12,11.3,.5,STEEL+'m'),(.54,11.6,.4,'2C425E'),(.79,11.75,.22,'FFBC31m'),(1.56,12,1.38,'C6BEB0')]:
            box((x,0,z+off*side),(w,w,h),c,.17 if h>1 else .075)
        for a in [-1,1]:
            for b in [-1,1]:
                cyl((x+4.77*a,4.77*b,z+side*2.28),.65,.16,'516985m',.06)
                cyl((x+4.77*a,4.77*b,z+side*2.5),.45,.4,'94A9BAm',.065,6)
        for j in [-1,1]:
            for k in [-1,1]:
                box((x+j*4.52,k*6,z+1.54*side),(.87,.21,1.17),GOLD+'m',.08)
                box((x+k*6,j*4.52,z+1.54*side),(.21,.87,1.17),GOLD+'m',.08)
    # Rigid steel shims alternate with shearing layers of elastomer.
    for k in range(6):
        u = (k+.5)/6
        h = (top-bot)/6
        cyl((dx*(1-u),0,bot+u*(top-bot)),4.87,h-.14,'172439',.12,64,shear=-dx/6)
        if k<5:
            x = dx*(1-(k+1)/6)
            z = bot+(k+1)*h
            cyl((x,0,z),4.81,.23,'839BB3m',.055,64)
            if i>0:
                cyl((x,0,z),4.845,.125,'4CFFF9+',.035,64)
    return render('bearing'+str(i),640)

def hero():
    start(21,12,-23,(0,0,8))
    with quiet():
        bpy.ops.import_scene.gltf(filepath=str(GAME/'hero/hero.glb'))
    return render('hero',400)

def drop():
    start(15,6,-7)
    lathe((0,0,0),[(-6,.1),(-5.9,1.2),(-5.45,2.4),(-4.75,3.45),(-3.8,4.14),(-2.5,4.55),(-1.45,4.6),(-.3,4.37),(.8,3.86),(2,2.95),(3.4,1.83),(4.7,.98),(6,.35),(6.22,.15),(6.23,.02)],'00B5F6',64)
    # Cast-in toy highlights.
    for x,y,z,r in [(-2.74,-3.42,-.2,.61),(-3.47,-2.86,-1.55,.29)]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,radius=r*U,location=Vector((x,y,z))*U)
        ob = bpy.context.object
        ob.scale.z=1.42
        ob.data.materials.append(material('E8FFFF+'))
        for p in ob.data.polygons: p.use_smooth=True
    return render('drop',360)

def cross():
    start(11,10,12)
    for s,y,h,c in [(4,0,1.94,'049B75'),(3.97,-.5,1.54,'12E598'),(3.09,-1.06,1,'EDFFEB+')]:
        a=s*.37
        pts=[(-a,s),(a,s),(a,a),(s,a),(s,-a),(a,-a),(a,-s),(-a,-s),(-a,-a),(-s,-a),(-s,a),(-a,a)]
        stacks([[(x,y+t*h/2,z) for x,z in pts] for t in [-1,1]],c,.3)
    return render('plus',242)

def blanket(i):
    start(20,9,0)
    wave = [1.9,1.3,.26,.14][i]
    def point(u,v,offset):
        a=(u-.5)*2
        # A curved sheet with a raised leading corner and a rolled hem.
        x=a*(6.18+1.29*v)-.68*wave*sin(pi*v)
        y=2.3*a*a-1.65*sin(v*pi*.9)-offset+.28*cos(u*pi*6)*v
        z=3.36-7.8*v+.66*a*a+.27*cos(u*4*pi+v*2)+wave*(.68-a*.91)*cos(v*2.3+u*pi*1.1)
        return x,y,z
    def patch(u1,u2,v1,v2,c,depth,height,nu=8,nv=8):
        vs,fs=[],[]
        for j in range(nv+1):
            v=j/nv
            for k in range(nu+1):
                u=k/nu
                loft=(sin(pi*u)*sin(pi*v))**.54
                vs.append(point(u1+u*(u2-u1),v1+v*(v2-v1),depth+height*loft))
                if j and k:
                    p=j*(nu+1)+k
                    fs.append((p-nu-2,p-1,p,p-nu-1))
        ob=model(vs,fs,c)
        mod=ob.modifiers.new('loft','SOLIDIFY')
        mod.thickness=.22*U
        mod=ob.modifiers.new('rounded','BEVEL')
        mod.width=.095*U
        mod.segments=3
        mod.limit_method='ANGLE'
        mod.angle_limit=.9
    patch(0,1,0,1,'0087CB',0,0,54,32)
    for j in range(4):
        for k in range(7):
            c = ['1ACDEE','28EBE7','13B8F6','29DBED'][(k+2*j)%4]
            patch(k/7+.003,(k+1)/7-.003,.136+j*.202,.33+j*.202,c,.057,.39)
    for v,w,c,dep in [(0,.146,'90FFF0',.44),(.11,.036,'EFFFFE+',.5),(.94,.062,'70FFEE',.27)]:
        patch(0,1,v,v+w,c,dep,.15,56,6)
    return render('blanket'+str(i),490)

# Work at triple resolution and downsample premultiplied so saturated edges
# remain clean when the game switches from light to dark backgrounds.
def grade(im,k=1.36):
    curve = [round(255*(x/255)**1.18) for x in range(256)]
    rgb = ImageEnhance.Color(im.convert('RGB')).enhance(k).point(curve*3)
    rgb.putalpha(im.getchannel(3))
    return rgb

def blank(n):
    return Image.new('RGBA',(AA*n,AA*n))

def scale(im,size):
    return im.resize(size,L)
def fade(im,a):
    if a==1: return im
    im=im.copy()
    im.putalpha(im.getchannel(3).point(lambda x: round(x*a)))
    return im
def place(dst,src,x,y,w,angle=0,a=1):
    obj=scale(src,(round(w*AA),round(w*AA*src.height/src.width)))
    if angle:
        obj=obj.rotate(angle,Image.Resampling.BICUBIC,expand=True)
    dst.alpha_composite(fade(obj,a),(round(x*AA-obj.width/2),round(y*AA-obj.height/2)))
def glow(dst,src,c,r,strength=.7):
    layer=Image.new('RGBA',dst.size,'#'+c)
    layer.putalpha(src.getchannel(3).filter(ImageFilter.GaussianBlur(r*AA)).point(lambda x: min(255,int(x*strength))))
    dst.alpha_composite(layer)
def poly(im,points,c):
    ImageDraw.Draw(im).polygon([(round(x*AA),round(y*AA)) for x,y in points],'#'+c)
def line(im,points,c,w):
    ImageDraw.Draw(im).line([(round(x*AA),round(y*AA)) for x,y in points],'#'+c,round(w*AA),joint='curve')
def flare(im,x,y,r,c='FFF7C7',a=0,s=.7):
    pts=[]
    for j in range(8):
        t=a+j*pi/4
        d = r*(.195 if j%2 else (s if j%4==0 else 1))
        pts.append((x+d*cos(t),y+d*sin(t)))
    poly(im,pts,c)
def bead(im,x,y,r,c):
    ImageDraw.Draw(im).ellipse(tuple(round(v*AA) for v in [x-r,y-r,x+r,y+r]),'#'+c)
def spark(im,x,y,r,c,a=.13):
    t=Image.new('RGBA',im.size)
    flare(t,x,y,r,c,a)
    glow(im,t,c,r*.38,1.8)
    im.alpha_composite(t)
    flare(im,x,y,r*.69,'FFFFF2',a)

def slash(i):
    icon=i==0
    n=128 if icon else 256
    out=blank(n)
    x0,y0,w,reach=(48,82,122,82) if icon else (44,197,114,218)
    start=w*.375  # The brass eyelet on the rendered reel.
    ang=radians(39)
    def xy(s,t=0):
        return x0+s*cos(ang)+t*sin(ang),y0-s*sin(ang)+t*cos(ang)
    K=1 if i==1 else 2  # 2026-12-19 review: ink cord twice as thick (icon, frames 2-5); pale rim unchanged
    def thread(dst,pts,width,edge,ink):
        path=[xy(s,t) for s,t in pts]
        line(dst,path,edge,width*K+1.55)
        line(dst,path,ink,width*K)
    # Keep both ends pinned. Pull once, then show the decaying excursions
    # as short exposures either side of the straight ink impression.
    span=reach-start
    if i in (2,3):
        for lift in ([-14,8] if i==2 else [5,-3.5]):
            pts=[(start+span*j/32,lift*sin(pi*j/32)) for j in range(2,31)]
            thread(out,pts,1,'FFEEB85C','0B1022B0')
        for side in [-1,1]:
            for dist,length in [(0,12),(6,7)]:
                mid=start+span*(.43 if side==-1 else .57)
                t=side*((19 if i==2 else 10)+dist)
                pts=[xy(mid+length*j/8,t-side*3*(j/8)**2) for j in range(-8,9)]
                line(out,pts,'FFCC57' if not dist else 'FFF4CB',1.6)
    path=[(start,0),(reach,0)]
    if i==1:
        path.insert(1,(start+span*.41,-24))
    if i==5:
        place(out,assets['pot'],x0,y0,w,49,a=.28)  # keep the reel faintly so it does not vanish abruptly
        thread(out,path,2,'FFECCA79','070A16D0')
        for f,t,r in [(.26,3,.8),(.68,-4,1),(.71,-2,.65),(.93,2,.75)]:
            bead(out,*xy(start+span*f,t),r,'080C1F98')
        return out
    thread(out,path,2.65 if i!=4 else 2.25,'FFF1CADA','060917')
    place(out,assets['pot'],x0,y0,w,49,a=.55 if i==4 else 1)
    if i==1:
        # Small gold pin at the far end, glint at the pluck point.
        for r,c in [(5.6,'1C2032'),(4.6,'FFAA29'),(2.5,'FFEFAB')]:
            bead(out,*xy(reach),r,c)
        spark(out,*xy(*path[1]),9,'FFCA37')
        spark(out,*xy(start),6,'FFCE4A')
        return out

    # Only the contact point flashes. Scatter ink off the cord as it snaps.
    for j,(f,t,r) in enumerate([(.23,8,1.7),(.27,11,1),(.36,-7,1.4),
            (.65,10,2.4),(.69,16,1.1),(.78,-14,2.2),(.82,-10,1),(.86,8,1.3)]):
        s=start+span*f
        if i==4 and j<3: continue
        if icon: t,r=t*.78,r*.8
        x,y=xy(s,t*[1,0,.64,1,1.7][i])
        bead(out,x,y,r+.48,'FFE5A580')
        bead(out,x,y,r,'080C1F')
    burst=blank(n)
    size=[.46,0,.60,1,1.13][i]
    for j,r in enumerate([37,22,40,27,33,19,36,23,43,26,32,20]):
        a=j*pi/6+.18+.13*sin(j*4)
        if i==4:
            if j in (1,6,10): continue
            r+=6*sin(j*2)
        def ray(d,b=0):
            return xy(reach+size*(d*cos(a)-b*sin(a)), size*(d*sin(a)+b*cos(a)))
        d=r*(.67 if i==4 else .18)
        b=1.45 if i==4 else 2.2
        poly(burst,[ray(d,b),ray(r),ray(d,-b)],'FFAC1C' if j%2 else 'FFDE56')
        if j%3==0:
            bead(burst,*ray(r+6),size*1.8,'FFBC29')
    glow(out,burst,'FF8A15',5*size,1.6)
    out.alpha_composite(burst)
    spark(out,*xy(reach),[12,0,15,26,7][i],'FFDA39',.11)
    if icon:
        spark(out,19,36,9,'FFCA3A')
    elif i in (3,4):
        for s,t,r in [(-34,-21,7),(-12,36,6),(22,-16,5)]:
            spark(out,*xy(reach+s*size,t*size),r,'FFCA36')
    return out

def heal(i):
    out=blank(128 if not i else 256)
    magic=blank(out.width//AA)
    if not i:
        place(magic,assets['blanket2'],64,85,132,-6)
        place(magic,assets['drop'],55,59,119,8)
        place(magic,assets['plus'],91,87,78,-8)
        place(magic,assets['drop'],105,38,32,-19)
        spark(magic,23,36,9,'61FFEA')
        spark(magic,16,52,4,'61FFEA')
    else:
        # Unfold from the right-hand companion towards the hero's shoulders.
        blankets=[(154,159,95,-15),(129,168,162,4),(105,165,218,-3),(105,174,207,1)]
        if i<5:
            place(magic,assets['blanket'+str(i-1)],*blankets[i-1])
        else:
            place(magic,assets['blanket3'],105,170,201,1,.21)
        # Small blue beads travel with the hem.
        cx,cy,sz,twist=[(153,160,42,12),(128,168,53,7),(105,167,70,-6),(105,162,64,0),(176,82,44,7)][i-1]
        for j in (-1,1):
            place(magic,assets['drop'],cx+j*sz*.71,cy+sz*.06+j*twist*.9,sz*.48,-j*9)
        place(magic,assets['plus'],cx,cy,sz,twist)
        drops=[
            [(158,86,30),(195,59,26),(227,78,21),(112,138,18),(167,50,14)],
            [(63,40,31),(166,41,35),(215,55,27),(44,104,23),(236,93,15)],
            [(39,63,42),(145,32,29),(188,62,44),(236,91,22),(23,132,25)],
            [(31,99,36),(141,44,25),(160,86,30),(224,88,26),(24,201,18)],
            [(31,75,20),(82,30,15),(182,45,21),(218,100,14),(22,153,16)]][i-1]
        for j,(x,y,w) in enumerate(drops):
            place(magic,assets['drop'],x,y,w,(j-2)*10)
            if j%2==0: spark(magic,x+w*.5,y-w*.41,w*.23,'77FFF3')
        if 3<=i<=4:
            for j in (-1,1):
                x = cx+87*j
                y = (84 if i==3 else 106) if j==1 else (152 if i==3 else 137)
                place(magic,assets['plus'],x,y,29,j*13)
            for x,y,r in [(52,184,9),(150,150,7),(78,209,5),(173,205,9),(83,158,6)]:
                spark(magic,x,y-23*(i-3),r,'81FFED')
    glow(out,magic,'00F5DD',5,.48)
    out.alpha_composite(magic)
    return fade(out,.72 if i==5 else 1)

def shield(im,power):
    # Gold tracery is reserved for the ultimate. The two enclosing contours
    # follow the same curve down to the point below the base plate.
    linework=blank(384)
    def profile(w):
        side=[(0,-169),(156,-110),(152,-17)]
        for k in range(1,25):
            t=k/24
            side.append((152*(1-t*t),-17+188*t-8*t*t))
        xys=side+[(-x,y) for x,y in side[-2::-1]]
        return [(192+w*x,186+w*y) for x,y in xys]
    edge=profile(1)
    poly(linework,edge,'069DEB45')
    for offset,width,color in [(1,10,'0874C8'),(1,5,'55EEFF'),(1,2,'ECFFFF'),(.935,4,'FDA92C'),(.935,1.5,'FFFBC1')]:
        line(linework,profile(offset),color,width)
    for s in [-1,1]:
        for u,v in [(111,-30),(87,-54),(112,-78),(64,-110),(37,-94),(12,-122),(66,90),(42,114),(18,90)]:
            pts=[(192+s*(u+14*cos(t*pi/3)),186+v+14*sin(t*pi/3)) for t in range(7)]
            line(linework,pts,'4AD6FF95',1.6)
        for x,y in [(152,-108),(0,-165),(0,158)]:
            x,y=192+x*s,186+y
            poly(linework,[(x,y-13),(x+10,y),(x,y+13),(x-10,y)],'FFAE23')
            flare(linework,x,y,10,'FFFBC5')
    glow(im,linework,'07C9FF',10,power*1.4)
    im.alpha_composite(fade(linework,power))

def orbit(im,cy,rx,ry,angle,t0,t1,c,w):
    pts=[]
    for k in range(101):
        t=t0+(t1-t0)*k/100
        x=rx*cos(t)
        y=ry*sin(t)
        pts.append((192+x*cos(angle)-y*sin(angle),cy+x*sin(angle)+y*cos(angle)))
    line(im,pts,c,w)
    return pts[-1]

def guard(i):
    icon=i==0
    out=blank(384)
    if i!=1:
        shield(out,[1,0,.31,.75,1,1,.82][i])
    energy=blank(384)
    for j in [-1,1]:
        r=[168,125,161,172,167,159,129][i]
        a=.28*j
        pos=orbit(energy,193,r,53,a,-3.35,.22,'45EBFF',4)
        orbit(energy,193,r-9,49,a,-3.1,.04,'FFCE4A',2)
    glow(out,energy,'00D8FF',6,1.47)
    out.alpha_composite(energy)
    obj=assets['bearing'+str(max(0,i-1))]
    place(out,obj,192,189,409 if icon else 343,a=.58 if i==6 else 1)
    # The tremor travels through the bottom slab. Its amplitude falls to
    # zero as the shear damps out and the upper datum stays level.
    energy=blank(384)
    if not icon:
        phase=[0,0,-17,17,-10,6,0][i]
        amp=[0,13,27,32,17,5,0][i]
        for side in [-1,1]:
            pts=[(192+side*x+phase,276+amp*y) for x,y in [(135,0),(119,0),(104,-.7),(92,.81),(76,-1),(62,.28),(49,-.18),(37,0),(0,0)]]
            line(energy,pts,'FF7222' if i<5 else '08BDED',8)
            line(energy,pts,'FFEE8B' if i<5 else 'DDFFFF',3)
            for k in range(3 if i<5 else 0):
                x,y=192+side*(145+8*k),247+phase*(-1)**k-12*k
                poly(energy,[(x-6,y+3),(x+9*side,y-18),(x+5,y+7)],'FFC341')
    if i in [0,3,4,5,6]:
        for j in [-1,1]:
            a=.28*j
            x,y=orbit(energy,193,r,53,a,.09,.75+i*.13,'38DFFF',4)
            orbit(energy,193,r,53,a,.09,.69+i*.13,'DFFFFF',1.8)
            flare(energy,x,y,10,'FFED75',.12)
    glow(out,energy,'FFE13F' if i in (1,2,3) else '20ECFF',6,1.5)
    out.alpha_composite(energy)
    if i!=1:
        for j in [-1,1]:
            x,y=192+j*148,82+(i%3)*11
            spark(out,x,y,24 if icon else 14,'FFCD35')
            spark(out,192+j*109,282-(i%3)*8,13,'52F6FF')
        spark(out,192,30,16,'FFF66C')
    if i==6: return fade(out,.74)
    if icon: return scale(out,(128*AA,)*2)
    return out

def asset_path(name,i):
    return ROOT/(f'fx_{name}_{i:02d}.webp' if i else f'icon_{name}.webp')

def export():
    for name,fn,num in zip(SKILLS,[slash,heal,guard],[5,5,6]):
        total=0
        for i in range(num+1):
            path=asset_path(name,i)
            # Re-encoding an approved render can change even a few bytes.
            if name=='shitsujun' and path.exists():
                total+=path.stat().st_size
                continue
            m=fn(i)
            # Keep all six poses in the original 384-unit coordinate system.
            compact=name=='menshin' and i>0
            n=MENSHIN_SIZE if compact else m.width//AA
            m=scale(m,(n,n))
            # Give the last few pixels of the bloom a soft falloff.
            a=m.getchannel('A')
            mask=Image.new('L',m.size,255)
            for k in range(5):
                ImageDraw.Draw(mask).rectangle((k,k,n-k-1,n-k-1),outline=round((k/5)**1.5*255))
            # More tonal steps near transparency keep the bloom smooth.
            low,high=(6,15) if compact else (4,8)
            m.putalpha(ImageChops.multiply(a,mask).point(
                lambda x: min(255, round(x/low)*low if x<40 else round(x/high)*high)))
            m.save(path,quality=65 if compact else 84,alpha_quality=100,method=5 if compact else 4)
            size=path.stat().st_size
            total+=size
            print(path.name,n,size,flush=True)
        print(name,'total',total,flush=True)
        if name=='menshin' and total>ULTIMATE_BUDGET:
            raise ValueError(f'{name} exceeds {ULTIMATE_BUDGET} bytes including icon')

def comparison():
    W,H=2096,1360
    img=Image.new('RGB',(W,H),'#0A1B30')
    d=ImageDraw.Draw(img)
    fonts=Path('/mnt/c/Windows/Fonts')
    def label(x,y,s,px,col,face='jp',anchor='lm'):
        name={'jp':'meiryob.ttc','normal':'meiryo.ttc','num':'arialbd.ttf'}[face]
        path=fonts/name
        if not path.exists():
            path='/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf'
        f=ImageFont.truetype(str(path),px)
        d.text((x,y),s,font=f,anchor=anchor,fill=col)
    def stamp(im,x,y,w):
        sz=round(w*im.height/im.width)
        im=scale(im,(w,sz))
        img.paste(im,(round(x-w/2),round(y-sz/2)),im)
    def read(name):
        return Image.open(ROOT/(name+'.webp')).convert('RGBA')
    # A three-course block mark and drawing title.
    for k in range(3):
        x,y=39,65-13*k
        d.polygon([(x,y),(x+26,y-11),(x+52,y),(x+26,y+11)],['#3596D2','#62DEFF','#FFC257'][k])
    label(113,55,'建築奥義',44,'#F4FAFF')
    label(333,57,'必殺技  /  先行３技  /  改訂２',25,'#9BBBDC')
    label(W-40,55,'技アイコン   128 × 128     /     エフェクト   0.35 〜 0.60 秒',22,'#CDE3F5','jp','rm')
    cols=['#FFB956','#65F1D5','#FFD060']
    names=['墨出し一閃','しっとり湿潤養生','免震層・零']
    subtitles=['主人公   /   技 Lv.1','ジャブジャブン   /   技 Lv.1','主人公   /   技 Lv.8']
    modes=['攻撃','回復','防御']
    fxname=['共通  /  斬撃','共通  /  回復','奥義専用']
    count=[5,5,6]
    for row in range(4):
        demo=row==3
        y0=106+row*310
        cy=y0+146
        n=1 if demo else row
        key=SKILLS[n]
        tone=cols[n]
        title_color='#104365' if demo else '#F1F9FF'
        light='#638197' if demo else '#A6C9E2'
        x0=454
        d.rectangle((32,y0,2063,y0+294),fill='#E8F5F7' if demo else '#122D4A')
        d.rectangle((32,y0,x0-1,y0+294),fill='#CBE5ED' if demo else '#173D63')
        for x in range(x0,2064,23):
            d.line((x,y0,x,y0+294),'#DCEEF2' if demo else '#183551')
        for y in range(y0+9,y0+294,23):
            d.line((x0,y,2063,y),'#DCEEF2' if demo else '#183551')
        if demo:
            label(65,cy-62,'重ね合わせ例',31,title_color)
            label(65,cy-2,'しっとり湿潤養生',23,'#276881')
            label(65,cy+43,'主人公と水の仲間は別レイヤー',21,'#326380','normal')
            label(65,cy+77,'WebP にはエフェクトのみ収録',21,'#326380','normal')
        else:
            d.rectangle((32,y0,38,y0+294),tone)
            if n==2:
                d.rectangle((32,y0,x0-1,y0+294),outline=tone,width=3)
            stamp(read('icon_'+key),119,cy-4,128)
            tx=196
            d.rounded_rectangle((tx,cy-84,tx+67,cy-50),6,tone)
            label(tx+34,cy-66,modes[n],20,'#0D2A46','jp','mm')
            label(tx+82,cy-65,fxname[n],19,tone)
            label(tx,cy-8,names[n],28 if n==1 else 33,title_color)
            label(tx,cy+40,subtitles[n],17 if n==1 else 20,light)
            size=MENSHIN_SIZE if n==2 else 256
            label(tx,cy+80,f'{size} × {size}   /   {count[n]} コマ',18,light,'normal')
        cell=(2064-x0)/count[n]
        for k in range(count[n]):
            x=round(x0+(k+.5)*cell)
            if k>0:
                xx=round(x0+k*cell)
                d.line((xx,y0+16,xx,y0+279),'#B9D6E1' if demo else '#35536F',2)
            label(x-cell/2+15,y0+23,f'{k+1:02d}',18,light,'num')
            fx=read(f'fx_{key}_{k+1:02d}')
            if demo:
                # Hero and companion are only on this proof, never in WebP.
                demo_im=blank(256)
                place(demo_im,assets['hero'],105,126,238)
                action='idle' if k in [0,4] else 'joy'
                buddy=Image.open(GAME/f'monster_water_smile_{action}.webp').convert('RGBA')
                place(demo_im,buddy,207,[134,125,138,153,171][k],115,[-5,7,9,4,0][k])
                place(demo_im,fx,128,128,256)
                fx=demo_im
            stamp(fx,x,cy+6,245 if n==2 else 256)
    img.save(ROOT/'compare_skills_v3.png',compress_level=8)

def main():
    global work,assets
    with TemporaryDirectory(dir=ROOT) as tmp:
        work=Path(tmp)
        assets={'hero':hero(),'pot':pot()}
        # Restore missing approved frames from the read-only archive. Keep
        # the original renderer available for standalone builds without it.
        for i in range(6):
            path=asset_path('shitsujun',i)
            source=ROOT/'_v1'/path.name
            if not path.exists() and source.is_file():
                path.write_bytes(source.read_bytes())
        if any(not asset_path('shitsujun',i).exists() for i in range(6)):
            assets.update(drop=drop(),plus=cross())
            for i in range(4):
                assets[f'blanket{i}']=blanket(i)
        for i,(x,h) in enumerate([(0,0),(-3,.3),(3.5,0),(-2.25,.35),(1.05,.1),(0,0)]):
            assets[f'bearing{i}']=bearing(i,x,h)
        assets={k:grade(v) for k,v in assets.items()}
        export()
        comparison()

if __name__=='__main__':
    main()
