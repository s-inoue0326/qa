# やさしい助け手（js/tsurai.js）の絵を Blender で作る。python(bpy) tasuke_e.py [idle|sleep|joy…]　→ /tmp/ts/<名前>.png（640角）
import bpy,sys,math
from mathutils import Vector
NM=sys.argv[1:] or ['idle','sleep','joy','sara0','sara2','sara3']
def lin(h): return tuple(((int(h[i:i+2],16)/255)/12.92 if int(h[i:i+2],16)/255<=.04045 else ((int(h[i:i+2],16)/255+.055)/1.055)**2.4) for i in (0,2,4))
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=96; s.cycles.use_denoising=True
    s.render.film_transparent=True; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.render.resolution_x=s.render.resolution_y=900; s.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=(.90,.92,1,1); b.inputs[1].default_value=.60
    for loc,e,sz,c in (((-4,-5,7),430,4,(1,.96,.88)),((5,-4,3),110,4,(.8,.88,1)),((0,5,5),150,4,(1,.9,.8))):
        l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=sz; l.color=c; o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler(); s.collection.objects.link(o)
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=3.3; o=bpy.data.objects.new('c',c); e=math.radians(9); a=math.radians(17); d=Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e))); t=Vector((0,0,1.36)); o.location=t+d*12; o.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); s.collection.objects.link(o); s.camera=o
    return s
M={}
def mat(h,emit=0):
    if (h,emit) in M: return M[(h,emit)]
    m=bpy.data.materials.new(h); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*lin(h),1); b.inputs['Roughness'].default_value=.62; b.inputs['Specular IOR Level'].default_value=.22
    if emit: b.inputs['Emission Color'].default_value=(*lin(h),1); b.inputs['Emission Strength'].default_value=emit
    M[(h,emit)]=m; return m
def box(p,sz,h,bev=.028,rot=(0,0,0),emit=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p); o=bpy.context.object; o.data.materials.append(mat(h,emit)); o.scale=sz; o.rotation_euler=[math.radians(a) for a in rot]
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); b=o.modifiers.new('b','BEVEL'); b.width=min(bev,min(sz)*.42); b.segments=4
    for q in o.data.polygons: q.use_smooth=True
    b.harden_normals=True; return o
SK='F9CDA8'; HR='E9A94A'; HR2='F3BE62'; WH='FBF4E4'; W2='DCE3F2'; BL='4FA3DC'; GD='FFC230'; NV='27304F'; PK='F6A79C'
def ko(k):
    # くつ・足
    for x in (-.2,.2): box((x,-.05,.10),(.30,.42,.20),'C99A62',.05); box((x,-.05,.03),(.33,.46,.08),WH,.03)
    # 白い服：すそへ広がる3段
    box((0,0,.32),(.98,.76,.26),WH,.06); box((0,0,.56),(.86,.66,.26),WH,.06); box((0,0,.80),(.74,.58,.26),WH,.06)
    box((0,0,.205),(1.02,.80,.07),BL,.03); box((0,0,.955),(.60,.52,.08),BL,.03)
    # むねの 小さい星（四角を45度）
    if k=='joy': box((0,-.335,.70),(.13,.06,.13),GD,.02,(0,45,0))
    # うで：むねの前で、手を合わせる。joy は 少し広げる
    if k=='joy':
        for s in (-1,1): box((s*.50,-.14,.84),(.40,.22,.22),WH,.03,(0,s*-28,s*18)); box((s*.66,-.20,.93),(.07,.26,.26),BL,.02,(0,s*-28,s*18)); box((s*.76,-.23,.99),(.17,.17,.17),SK,.03)
    else:
        for s in (-1,1): box((s*.37,-.27,.72),(.22,.44,.23),WH,.03,(-10,0,s*30)); box((s*.265,-.455,.75),(.25,.07,.26),BL,.02,(-10,0,s*30))
        for s in (-1,1): box((s*.09,-.55,.765),(.18,.16,.18),SK,.03,(-6,0,s*20))
    # 頭
    zz=0; box((0,0,1.50),(1.06,.92,.92),SK,.08)
    # 目
    if k=='idle':
        for s in (-1,1): box((s*.24,-.455,1.50),(.17,.05,.28),WH,.03); box((s*.225,-.475,1.49),(.115,.05,.22),NV,.025); box((s*.225+.03,-.50,1.555),(.045,.02,.06),'FFFFFF',.01)
    else:
        q=1 if k=='joy' else -1   # joy は ∩、sleep は ∪
        for s in (-1,1):
            for d in (-1,0,1): box((s*.24+d*.062,-.468,1.49+(q*.028 if d==0 else 0)),(.075,.03,.036),NV,.012,(0,d*q*22,0))
    for s in (-1,1): box((s*.385,-.455,1.325),(.13,.03,.08),PK,.02)
    for d in (-1,0,1): box((d*.05,-.468,1.265+abs(d)*.02),(.06,.03,.032),'B5574E',.012,(0,d*-20,0))
    # かみ：小さい立方体の段。1段ごとに半分ずらす
    import random; random.seed(4); g=.235
    def hb(x,y,z,s=1): box((x,y,z),(g*s,g*s,g*s),HR if random.random()<.4 else HR2,.03,(random.uniform(-5,5),random.uniform(-5,5),random.uniform(-7,7)))
    for i in range(6): hb((i-2.5)*.215,-.47,1.86-(.05 if i in (0,5) else .035*(i%2)))                        # 前がみ
    for i in range(6):
        for j in range(5): hb((i-2.5)*.205,-.33+j*.2,2.02-.05*(abs(i-2.5)>2)-.04*(j==4)-.04*(j==0))          # 上
    for i in range(4):
        for j in range(3): hb((i-1.5)*.21,-.18+j*.2,2.15-.03*(abs(i-1.5)>1))                                  # 上の丸み
    for s in (-1,1):
        for r1 in range(4):
            for j in range(5-(r1>2)):
                if j==0 and r1>1: continue
                hb(s*.57,-.34+j*.2+.05*(r1%2),1.80-r1*.205)                                                    # よこ
    for i in range(5):
        for r1 in range(4): hb((i-2)*.22,.52,1.80-r1*.205)                                                    # うしろ
    # わ：小さい金のブロックを輪に
    n=14
    for i in range(n): a=i/n*2*math.pi; box((.38*math.cos(a),.02+.38*math.sin(a),2.46),(.13,.11,.10),GD,.02,(0,0,math.degrees(a)+90))
    # はね：背中の付け根から、上へ広がる3段。下の段ほど短い
    for s in (-1,1):
        for r1,(m,z,h) in enumerate(((5,1.22,.46),(4,.90,.32),(3,.66,.24))):
            for i in range(m): box((s*(.42+i*.215),.44+i*.03+r1*.04,z+i*(.085-.02*r1)),(.21,.16,h+(.07*min(i,2) if r1==0 else 0)-(.10 if i==m-1 else 0)),W2 if (i+r1)%2 else WH,.03,(0,s*(6+i*3),0))
# ブロックの おさらと いちご。n＝のせる数
def sara(n):
    for i in range(11):
        for j in range(11):
            x,y=(i-5)*.2,(j-5)*.2; d=math.hypot(x,y)
            if d<1.05: e=d>.78; box((x,y,.05+(.07 if e else 0)),(.2,.2,.14),('4FA3DC' if e else 'EDE4D2') if (i+j)%2 or not e else '6DB7E6',.02)
    for q in range(n):
        X=(q-(n-1)/2)*(.62 if n==2 else .52); Y=0 if n==2 else (-.22 if q==1 else .12); ST=((.30,.16),(.44,.18),(.52,.18),(.44,.12)); z=.14
        for w,h in ST: box((X,Y,z+h/2),(w,w,h),'E23A34' if w!=.44 else 'EC4C42',.035); z+=h
        for a in range(4): b=math.radians(45+a*90); box((X+.14*math.cos(b),Y+.14*math.sin(b),z+.02),(.20,.11,.06),'3FA34D',.02,(0,0,math.degrees(b)))
        box((X,Y,z+.09),(.07,.07,.14),'2F8A3E',.015)
        for x1,z1 in ((-.13,.42),(.10,.50),(-.02,.30)): box((X+x1,Y-.262,z1),(.045,.02,.06),'FFE08A',.008)
for k in NM:
    M.clear(); s=reset(); sara(int(k[4])) if k[:4]=='sara' else ko(k)
    if k[:4]=='sara': c=s.camera; c.data.ortho_scale=2.5; e=math.radians(34); a=math.radians(0); d=Vector((0,-math.cos(e),math.sin(e))); c.location=Vector((0,0,.32))+d*12; c.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
    s.render.filepath='/tmp/ts/'+k+'.png'; bpy.ops.render.render(write_still=True)
