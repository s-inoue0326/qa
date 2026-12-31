# かけ算の絵のヒントの部品（入れ物と、中の物）を Blender で作る。python(bpy) kakezu_e.py [名前…]
import bpy,sys,math,os
from mathutils import Vector
O='/tmp/kz/out/'; NM=sys.argv[1:]
def reset(el,scale,z=0,res=256):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=48; s.cycles.use_denoising=True
    s.render.film_transparent=True; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.render.resolution_x=s.render.resolution_y=res; s.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=(.86,.92,1,1); b.inputs[1].default_value=.62
    for loc,e,sz,c in (((-4,-5,7),520,4,(1,.96,.88)),((5,-4,3),140,4,(.8,.88,1)),((0,5,5),160,4,(1,.9,.8))):
        l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=sz; l.color=c; o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler(); s.collection.objects.link(o)
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=scale; o=bpy.data.objects.new('c',c); e=math.radians(el); d=Vector((0,-math.cos(e),math.sin(e))); t=Vector((0,0,z)); o.location=t+d*12; o.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); s.collection.objects.link(o); s.camera=o
    return s
def mat(c,rough=.45,alpha=1,emit=.0):
    m=bpy.data.materials.new('m'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=rough; b.inputs['Alpha'].default_value=alpha
    if emit: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=emit
    return m
def fin(m,sc=None,rot=None,bev=0,smooth=True):
    o=bpy.context.object; o.data.materials.append(m)
    if sc: o.scale=sc
    if rot: o.rotation_euler=[math.radians(a) for a in rot]
    if bev:
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=4; b.limit_method='ANGLE'
    if smooth:
        for p in o.data.polygons: p.use_smooth=True
    return o
P=bpy.ops.mesh
def sph(p,r,m,sc=None,rot=None): P.primitive_uv_sphere_add(radius=r,location=p,segments=40,ring_count=24); return fin(m,sc,rot)
def cyl(p,r,h,m,rot=None,bev=0,v=40,sc=None): P.primitive_cylinder_add(radius=r,depth=h,location=p,vertices=v); return fin(m,sc,rot,bev,True)
def cone(p,r1,r2,h,m,rot=None,bev=0,v=40): P.primitive_cone_add(radius1=r1,radius2=r2,depth=h,location=p,vertices=v); return fin(m,None,rot,bev)
def box(p,sz,m,bev=.08,rot=None): P.primitive_cube_add(size=1,location=p); return fin(m,sz,rot,bev)
def tor(p,R,r,m,rot=None): P.primitive_torus_add(location=p,major_radius=R,minor_radius=r,major_segments=48,minor_segments=16); return fin(m,None,rot)
RED=(.86,.05,.06); GRN=(.10,.50,.10); WH=(.93,.91,.86); YE=(1,.66,.05); BR=(.33,.13,.04); OR=(1,.33,.02); PK=(1,.33,.45); BL=(.08,.36,.92)
def ame():
    m=mat(RED); w=mat(WH); sph((0,0,0),.62,m); tor((0,0,0),.60,.07,w,(0,28,0)); tor((0,0,0),.60,.07,w,(0,-28,0))
    for s in (-1,1): cone((s*.86,0,0),.12,.46,.46,m,(0,s*90,0),.03,12); 
def ichigo():
    m=mat(RED); o=sph((0,0,-.02),.72,m,(1,1,1.05))
    for v in o.data.vertices:
        if v.co.z<0: k=1-.55*(-v.co.z/.72)**1.5; v.co.x*=k; v.co.y*=k
        if v.co.z<0: v.co.z*=1.18
    y=mat(YE)
    for i,(a,z) in enumerate([(-50,.2),(0,.28),(50,.2),(-28,-.12),(28,-.12),(0,-.42)]):
        r=.70 if z>0 else .62-.32*(-z); sph((r*math.sin(math.radians(a)),-r*math.cos(math.radians(a)),z),.055,y,(1,.6,1.5))
    g=mat(GRN)
    for i in range(6): a=i/6*2*math.pi; o=cone((.27*math.cos(a),.27*math.sin(a),.68),.17,.02,.46,g,None,.02,4); o.rotation_euler=(0,math.radians(100),a)
    cyl((0,0,.84),.06,.26,g)
def mikan(): sph((0,0,0),.80,mat(OR),(1,1,.86)); cyl((0,-.12,.66),.10,.08,mat(GRN),(12,0,0),.02,6); sph((.26,-.12,.70),.22,mat(GRN),(1.2,.6,.25),(0,18,0))
def ringo():
    o=sph((0,0,0),.76,mat(RED),(1,1,.94))
    for v in o.data.vertices:
        d=math.hypot(v.co.x,v.co.y)
        if v.co.z>0: v.co.z-=.28*max(0,1-d/.42)
    cyl((0,0,.72),.05,.42,mat(BR),(0,10,0)); sph((.26,-.05,.80),.24,mat(GRN),(1.2,.55,.25),(0,-22,0))
def cake():
    s=mat((1,.72,.32)); c=mat(WH); P.primitive_cylinder_add(radius=1,depth=.1,vertices=3); bpy.ops.object.delete()
    def wedge(z,h,m,k=1):
        V=[(0,-.86*k),(.72*k,.56*k),(-.72*k,.56*k)]; v=[(x,y,z-h/2) for x,y in V]+[(x,y,z+h/2) for x,y in V]; me=bpy.data.meshes.new('w'); me.from_pydata(v,[],[(2,1,0),(3,4,5),(0,1,4,3),(1,2,5,4),(2,0,3,5)]); o=bpy.data.objects.new('w',me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active=o; bpy.context.view_layer.update(); fin(m,None,(0,0,38),.05)
    wedge(-.42,.34,s); wedge(-.18,.14,mat(PK),1.02); wedge(.06,.34,s); wedge(.32,.20,c,1.05)
    sph((.02,.12,.62),.25,mat(RED),(1,1,1.1)); 
def cookie():
    cyl((0,0,0),.80,.30,mat((.90,.50,.16)),(68,0,0),.12); b=mat(BR); R=math.radians(68)
    for x,y in ((-.36,.32),(.28,.42),(.02,0),(-.42,-.22),(.42,-.12),(.02,-.48)): v=Vector((x,y,.17)); sph((v.x,v.y*math.cos(R)-v.z*math.sin(R),v.y*math.sin(R)+v.z*math.cos(R)),.13,b,(1,.7,1))
def donguri(): sph((0,0,-.1),.58,mat((.72,.34,.08)),(1,1,1.25)); cone((0,0,-.86),.02,.14,.2,mat(BR),None,0,16); sph((0,0,.32),.66,mat(BR),(1,1,.55)); cyl((0,0,.78),.06,.26,mat(BR))
def onigiri():
    o=cyl((0,0,0),.88,.55,mat(WH),(90,0,0),.24,3); o.rotation_euler=(math.radians(90),0,0); box((0,-.02,-.30),(.52,.66,.46),mat((.02,.05,.04)),.04)
def choco():
    m=mat(BR); box((0,0,0),(1.3,.32,1.3),m,.08,(-8,0,0))
    for x in (-.32,.32):
        for z in (-.32,.32): box((x,-.18-z*.14,z),(.5,.2,.5),mat((.42,.18,.06)),.07,(-8,0,0))
def hana():
    for i in range(6): a=i/6*2*math.pi; sph((.46*math.cos(a),0,.46*math.sin(a)),.34,mat(PK),(1,.4,1))
    sph((0,-.10,0),.30,mat(YE),(1,.7,1))
def enpitsu():
    r=(0,32,0); q=lambda t:(t*math.sin(math.radians(32)),0,t*math.cos(math.radians(32)))
    cyl(q(.10),.20,1.25,mat(YE),r,.02,6); cone(q(-.71),.02,.20,.38,mat((1,.76,.48)),r,0,6); cone(q(-.86),.015,.09,.14,mat((.05,.05,.07)),r,0,6); cyl(q(.80),.21,.16,mat((.7,.75,.8)),r); cyl(q(.95),.20,.2,mat(PK),r,.05)
def ball(): sph((0,0,0),.78,mat(BL)); tor((0,0,0),.74,.085,mat(WH),(18,0,0)); tor((0,0,0),.74,.085,mat(WH),(90,0,25))
def blk():
    m=mat((.10,.62,.86)); box((0,0,-.08),(1.15,1.15,.9),m,.09,(0,0,32)); R=math.radians(32)
    for x,y in ((-.28,-.28),(.28,-.28),(-.28,.28),(.28,.28)): cyl((x*math.cos(R)-y*math.sin(R),x*math.sin(R)+y*math.cos(R),.44),.18,.18,m,None,.04)
def hito(): cone((0,0,-.38),.46,.26,.80,mat(BL),None,.08); sph((0,0,.36),.44,mat((1,.74,.54))); sph((0,.06,.46),.47,mat((.08,.05,.05)),(1,1,.86)); [sph((x,-.43,.34),.05,mat((.02,.02,.02))) for x in (-.15,.15)]
# 色だけ替えて使う部品：玉（tama_色）と、サイコロ形の箱（hako_色）。物の名前との対応は js/kakezu.js の IRO
IRO=dict(aka=(.80,.04,.05),daidai=(1,.27,.02),ki=(1,.60,.04),midori=(.16,.52,.08),mizu=(.22,.66,.90),murasaki=(.30,.08,.46),pink=(1,.30,.44),cha=(.36,.14,.045),shiro=(.93,.90,.84),kuro=(.06,.055,.06))
def tama(c): sph((0,0,0),.80,mat(c,.35))
def kaku(c): box((0,0,0),(1.16,1.16,1.16),mat(c,.4),.13,(0,0,34))
ITEM=dict(ame=ame,ichigo=ichigo,mikan=mikan,ringo=ringo,cake=cake,cookie=cookie,donguri=donguri,onigiri=onigiri,choco=choco,hana=hana,enpitsu=enpitsu,ball=ball,blk=blk,hito=hito)
for k,c in IRO.items(): ITEM['tama_'+k]=lambda c=c:tama(c); ITEM['hako_'+k]=lambda c=c:kaku(c)
def lathe(pts,m,seg=72):
    V=[];F=[];n=len(pts)
    for i in range(seg):
        a=i/seg*2*math.pi; V+=[(r*math.cos(a),r*math.sin(a),z) for r,z in pts]
    for i in range(seg):
        j=(i+1)%seg; F+=[(i*n+k,j*n+k,j*n+k+1,i*n+k+1) for k in range(n-1)]
    me=bpy.data.meshes.new('l'); me.from_pydata(V,[],F); o=bpy.data.objects.new('l',me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active=o; me.materials.append(m); s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=2
    for p in me.polygons: p.use_smooth=True
    return o
def sara(): lathe([(.0,.0),(.9,.0),(1.25,.05),(1.62,.24),(1.72,.30),(1.70,.22),(1.30,-.06),(.9,-.12),(0,-.12)],mat((.90,.93,.96),.3)); tor((0,0,.265),1.60,.035,mat((.10,.42,.86)))
def hako():
    m=mat((.80,.47,.20)); i=mat((.66,.36,.14)); W,D,H,t=1.62,1.28,.62,.12; box((0,0,-.06),(W*2,D*2,.12),i,.03)
    for x in (-W,W): box((x,0,H/2),(t,D*2+t,H),m,.0)
    for y in (-D,D): box((0,y,H/2-.004),(W*2+t-.01,t,H),m,.0)
def kumi(): cyl((0,0,0),1.7,.14,mat((.20,.66,.36)),None,.06,72); tor((0,0,.07),1.56,.045,mat((.86,.97,.80)))
def bag(front):
    # 平たい袋：後ろの面と、前のすきとおった面。首のリボンは前だけ
    def sheet(y,m):
        pts=[(-1.45,-1.5),(1.45,-1.5),(1.55,-1.2),(1.5,.7),(1.15,1.08),(.42,1.3),(-.42,1.3),(-1.15,1.08),(-1.5,.7),(-1.55,-1.2)]
        me=bpy.data.meshes.new('b'); n=len(pts); V=[(x,y,z) for x,z in pts]+[(x,y+.12,z) for x,z in pts]; F=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(k,(k+1)%n,(k+1)%n+n,k+n) for k in range(n)]; me.from_pydata(V,[],F); o=bpy.data.objects.new('b',me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active=o; fin(m,None,None,.05)
    if not front:
        sheet(.3,mat((.50,.78,.98),.35)); cone((0,.3,1.56),.34,.78,.5,mat((.50,.78,.98),.35),None,.03,14)
    else:
        r=mat((1,.70,.05)); cyl((0,.1,1.30),.44,.17,r,None,.05); sph((0,-.36,1.30),.15,r)
        for s in (-1,1): sph((s*.36,-.36,1.36),.27,r,(1.1,.5,.72),(0,-s*18,0)); box((s*.20,-.36,1.02),(.15,.08,.42),r,.03,(0,-s*24,0))
BOX=dict(sara=(sara,38,3.7,0),hako=(hako,52,3.9,.1),kumi=(kumi,46,3.7,0),fukuro=(lambda:bag(0),0,3.9,.15),fukuro_mae=(lambda:bag(1),0,3.9,.15))
for n in NM or list(ITEM)+list(BOX):
    if n in ITEM: s=reset(18,2.25 if n!='ame' else 2.35,0,192); ITEM[n]()
    else: f,el,sc,z=BOX[n]; s=reset(el,sc,z,512); f()
    s.render.filepath=O+n+'.png'; bpy.ops.render.render(write_still=True)
