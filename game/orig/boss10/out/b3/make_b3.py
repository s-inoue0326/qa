"""Build the boss from primitives. Run with /tmp/rc311/bin/python. No .blend input."""
import bpy, bmesh, json, math, struct, sys, os
from pathlib import Path
from math import cos, sin, radians, pi
from mathutils import Vector, Euler, Matrix

OUT = Path(__file__).resolve().parent
U = 1 / 16
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
parts, mats, geo = {}, {}, {}
def linear(h):
    def f(x):
        return x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4
    return tuple(f(int(h[i:i+2],16)/255) for i in (0,2,4)) + (1,)
def pigment(name, h, glow=0, rough=.30):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    m.diffuse_color=bs.inputs['Base Color'].default_value=linear(h)
    bs.inputs['Roughness'].default_value=rough
    if glow:
        bs.inputs['Emission Color'].default_value=linear(h)
        bs.inputs['Emission Strength'].default_value=glow
    mats[name]=m
    return name
gold=pigment('gold','E8B838',rough=.24)
light=pigment('gold_edge','FFDC64')
ink=pigment('ink','2A1932')
white=pigment('glint','FFFEFA',.22)
rose=pigment('boss_aura','FF3B6B',1.6)
blush=pigment('cheeks','FF7164')
mouth=pigment('mouth','5B172C')
tongue=pigment('tongue','FF596C')
def part(n,p,xyz):
    parts[n]=(p,Vector(xyz))
    geo[n]=bmesh.new()
    return n
def angle(a):
    return Euler(tuple(map(radians,a)),'XYZ').to_matrix()
def solid(n,m,v,f,b=.128,seg=1,rot=(0,0,0),c=(0,0,0)):
    bm=geo[n]
    center=Vector(c)
    vs=[bm.verts.new((center+angle(rot)@Vector(x)-parts[n][1])*U) for x in v]
    faces=[bm.faces.new([vs[i] for i in face]) for face in f]
    for face in faces: face.material_index=list(mats).index(m)
    bmesh.ops.recalc_face_normals(bm,faces=faces)
    if b:
        bm.normal_update()
        edges=set(e for face in faces for e in face.edges)
        # On clipped silhouettes only bevel the two outline loops.
        if len(v)>8:
            edges=set(faces[0].edges)|set(faces[1].edges)
        if b<0:
            edges=set(faces[0].edges)
            b=-b
        bmesh.ops.bevel(bm,geom=list(edges)+vs,offset=b*U,segments=seg,material=list(mats).index(m),affect='EDGES',clamp_overlap=True)
    return faces
def prism(n,m,c,poly,depth,b=.128,rot=(0,0,0),seg=1,axis='y'):
    L=len(poly)
    v=[(x,d,z) if axis=='y' else (x,z,d) for d in [-depth/2,depth/2] for x,z in poly]
    f=[tuple(range(L)),tuple(range(L,L*2))]+[(i,(i+1)%L,(i+1)%L+L,i+L) for i in range(L)]
    solid(n,m,v,f,b,seg,rot,c)
def box(n,m,c,size,b=.128,rot=(0,0,0),cut=0,seg=1,axis='y'):
    x,y,z=[i*.5 for i in size]
    if axis=='z': y,z=z,y
    k=cut
    poly=[(-x,-z),(x,-z),(x,z),(-x,z)] if not k else [(-x+k,-z),(x-k,-z),(x,-z+k),(x,z-k),(x-k,z),(-x+k,z),(-x,z-k),(-x,-z+k)]
    prism(n,m,c,poly,2*y,b,rot,seg,axis)
def ring(n,m,r,w,h,z,count=48):
    v=[];f=[]
    for k in range(count):
        a=k*2*pi/count
        for rad,d in [(r-w/2,0),(r+w/2,0),(r+w/2,h),(r-w/2,h)]:
            v.append((rad*cos(a),rad*sin(a),z+d))
        for j in range(4):
            i=4*k+j;l=4*k+(j+1)%4
            f.append((i,l,(l+4)%(4*count),(i+4)%(4*count)))
    # A double-sided strip, with no hidden bottom or walls.
    solid(n,m,v,[f[k][::-1] for k in range(2,len(f),4)],0)

def sweep(n,material,rows):
    """Join matching perimeter loops. Allow the finish to vary along the sweep."""
    width=len(rows[0])
    end=width*(len(rows)-1)
    faces=[tuple(range(width)),tuple(range(end,end+width))]
    for k in range(0,end,width):
        for j in range(width):
            a=k+j
            b=k+(j+1)%width
            faces.append((a,b,b+width,a+width))
    return solid(n,material,[p for row in rows for p in row],faces,0)

def build():
    objs={}
    for n,(parent,pivot) in parts.items():
        bm=geo[n]
        data=None
        if bm.faces:
            data=bpy.data.meshes.new(n)
            bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_edges],context="VERTS")
            bm.to_mesh(data)
            for mat in mats.values(): data.materials.append(mat)
            for poly in data.polygons: poly.use_smooth=n!='aura'
        bm.free()
        obj=objs[n]=bpy.data.objects.new(n,data)
        scene.collection.objects.link(obj)
        if parent: obj.parent=objs[parent]
        obj.location=(pivot-(parts[parent][1] if parent else Vector()))*U
        if data:
            bpy.context.view_layer.objects.active=obj
            mod=obj.modifiers.new('Toy highlights','WEIGHTED_NORMAL')
            mod.weight=50
            bpy.ops.object.modifier_apply(modifier=mod.name)
            data.calc_loop_triangles()
            print(n,len(data.loop_triangles))
    return objs

root=part('root',None,(0,0,0))
aura=part('aura',root,(0,0,0))
# Sizes and pivots below are in blocks, angles in degrees.
ID='b3'
TITLE='条文の亡霊ジョウブン'
paper=pigment('washi','FFF0C6')
edge=pigment('fold','EBC070')
vermilion=pigment('lacquer','E33B30')
iris=pigment('sunset','FF8925')
aubergine=pigment('night','342052')
indigo=pigment('brocade','593492')
violet=pigment('lining','9166DD')
seal=pigment('seal','C72439')
wood=pigment('walnut','91401E')
wood_lit=pigment('cedar','BE6431')
ring(aura,rose,12.65,.42,.13,.06,40)
body=part('scroll',root,(0,0,12))
wild=part('eyes_wild',body,(0,-3,15))
smile=part('eyes_smile',body,(0,-3,15))
jaw=part('voice',body,(0,-3,10.45))
tail=part('paper_tail',body,(0,-1.5,8))
# The sheet leaves the lower spindle, twists towards the viewer and curls up.
# Station data: centre, half-width across the paper, half-thickness.
folds=[
    ((-1,-1.4,8.6),(5.9,0,0),(0,-.29,0)),
    ((-1.7,-1.5,6.6),(5.25,-.2,0),(0,-.29,0)),
    ((-2.3,-1.8,5.55),(4.35,-.7,.05),(-.04,-.29,0)),
    ((-2.4,-2.2,4.58),(3.6,-1.25,-.17),(-.1,-.28,.02)),
    ((-1.75,-2.85,3.77),(2.8,-1.85,-.58),(-.17,-.24,-.06)),
    ((-.38,-3.35,3.24),(1.86,-2.53,-.98),(-.17,-.15,-.2)),
    ((1.45,-3.54,2.79),(1.31,-2.98,-1.21),(-.06,.06,-.26)),
    ((3.5,-3.32,2.56),(.98,-3.06,-1.27),(0,.1,-.26)),
    ((6.1,-2.58,2.48),(.94,-2.93,-1.26),(.05,.1,-.26)),
    ((8.25,-1.66,2.59),(1.02,-2.61,-1.17),(.1,.12,-.23)),
    ((9.96,-.67,2.92),(1.16,-2.32,-1.1),(.14,.13,-.21)),
    ((11.2,.36,3.54),(1.24,-2.05,-.92),(.2,.15,-.16)),
    ((11.86,1.12,4.45),(1.22,-1.81,-.66),(.24,.16,-.1)),
    ((11.93,1.36,5.56),(1.15,-1.62,-.38),(.24,.18,0))]
# The borders and clause marks share vertices with the twisting paper.
# Use the same pattern on both faces since the curl exposes the reverse.
columns=(-1,-.91,-.84,-.52,.22,.54,.84,.91,1)
rows=[]
marks={}
for k,(a,b) in enumerate(zip(folds,folds[1:])):
    rows.append(a)
    if k in (1,2,6,7,8,9):
        marks[len(rows)]=k in (2,8)
        for u in (.29,.29+(.33 if k<3 else .18)):
            rows.append(tuple(Vector(p).lerp(Vector(q),u) for p,q in zip(a,b)))
rows.append(folds[-1])
def sheet(p,w,t):
    return [Vector(p)+Vector(w)*x+Vector(t)*y for y in (1,-1)
            for x in (columns if y==1 else reversed(columns))]
faces=sweep(tail,paper,[sheet(*row) for row in rows])
faces[1].material_index=list(mats).index(vermilion)
for i,f in enumerate(faces[2:]):
    k,j=divmod(i,2*len(columns))
    j=min(j,2*len(columns)-2-j)
    if k==len(rows)-2:
        f.material_index=list(mats).index(vermilion)
    elif j in (-1,1,6,8) or (k in marks and (j==3 or (j==4 and not marks[k]))):
        f.material_index=list(mats).index(edge)
# Purple court mantle with a deep, flared silhouette and folded collar.
mantle=part('mantle',body,(0,2.6,18))
prism(mantle,indigo,(0,3.1,15),[(-6.8,5.2),(6.8,5.2),(8.6,3.7),(9,1.3),
    (10.6,-5.2),(7.6,-5.2),(7.6,-6.5),(3.6,-6.5),(3.6,-7.45),
    (-3.6,-7.45),(-3.6,-6.5),(-7.6,-6.5),(-7.6,-5.2),(-10.6,-5.2),
    (-9,1.3),(-8.6,3.7)],2.35,.145,(-11,0,0))
for s,side in [(-1,'R'),(1,'L')]:
    box(mantle,violet,(s*8.22,3.25,14.4),(2.35,2.6,9.82),.13,(-11,-s*14,0))
    box(mantle,gold,(s*9.34,4.14,10.22),(2.6,2.78,.73),.092,(-11,-s*14,0))
    arm=part('sleeve_'+side,body,(s*8,0,15.5))
    box(arm,indigo,(s*10.32,.7,14.45),(3.95,4,5.3),.15,(10,-s*35,0),.52)
    box(arm,aubergine,(s*12.05,-.45,12.55),(4.68,4.68,3.25),.15,(17,-s*29,0),.52)
    box(arm,gold,(s*12.47,-.86,11.7),(4.85,4.84,.85),.12,(17,-s*29,0))
    box(arm,paper,(s*12.98,-1.65,10.62),(3.55,3.88,2.88),.14,(24,-s*19,0),.53)
    box(arm,paper,(s*11.48,-3.16,10.86),(1.79,1.8,1.69),.14,(20,0,0))

# Turn a continuous wooden roller and two stepped metal finials on the X axis.
def roller(z):
    profile=[(0,1.24,wood),(8.64,1.24,wood_lit),(8.83,1.31,gold),
             (9.26,1.31,wood),(9.42,.91,wood),(10.08,.91,gold),
             (10.21,1.14,gold),(11.04,1.14,light),(11.24,.93,light)]
    count=12
    rows=[]
    for x,r,_ in [(-x,r,m) for x,r,m in profile[:0:-1]]+profile:
        rows.append([(x,-2.22+r*cos(i*2*pi/count),z+r*sin(i*2*pi/count)) for i in range(count)])
    faces=sweep(body,gold,rows)
    colors=[m for x,r,m in profile[:-1]]
    for i,f in enumerate(faces[2:]):
        k,j=divmod(i,count)
        finish=(colors[::-1]+colors)[k]
        if finish==wood and j in (3,7,11): finish=wood_lit
        f.material_index=list(mats).index(finish)
for z in (7.72,21.45):
    roller(z)
# A thin hanging sheet with vermilion selvedges and ink-like clauses.
box(body,paper,(0,-2.24,14.58),(16.95,1.32,13.64),.132)
for s in [-1,1]:
    box(body,vermilion,(s*8.32,-2.24,14.58),(.45,1.42,13.56),.1)
    box(body,edge,(s*7.82,-2.93,14.58),(.24,.12,12.03),0)
    for i,w in enumerate([1.48,.94,1.48,1.48,1.02]):
        box(body,aubergine,(s*(7.34-w/2),-2.96,18.12-i*1.26),(w,.16,.5),0)
    box(body,seal,(s*6.64,-2.97,10.9),(1.42,.23,1.4),-.08)
    box(body,blush,(s*4.54,-2.99,12.23),(1.94,.43,1.03),.098)
# A single inset eye with a fiery iris. Closed eyelid fits under the pupil.
box(body,aubergine,(0,-2.94,15.5),(10.37,.87,8.69),.15,cut=2.32)
box(body,white,(0,-3.46,15.5),(9.2,.72,7.46),.128,cut=2)
box(wild,vermilion,(0,-3.88,15.51),(6.52,.81,6.62),.128,cut=1.6)
box(wild,iris,(0,-4.32,15.35),(5.71,.51,5.78),.128,cut=1.5)
box(wild,ink,(0,-4.64,15.47),(4.29,.58,5.35),.125,cut=.96)
box(wild,white,(-.93,-5,16.43),(1.62,.19,1.61),-.08)
box(wild,white,(1.01,-5,14.35),(.76,.19,.79),-.07)
for s in [-1,1]:
    box(wild,aubergine,(s*2.67,-4.53,18.61),(5.95,1.27,1.34),.14,(0,-s*19,0))
prism(smile,ink,(0,-3.93,15.35),[(-2.72,-1.1),(-2.72,.46),(-1.48,1.68),(1.48,1.68),(2.72,.46),(2.72,-1.1),(1.65,-1.1),(1.44,.01),(.88,.58),(-.88,.58),(-1.44,.01),(-1.65,-1.1)],.36,-.09)
box(jaw,mouth,(0,-3.07,10.44),(3.72,.64,2.44),.14,cut=.69)
box(jaw,tongue,(0,-3.41,9.96),(2.35,.29,1.23),.11,cut=.42)
for s in [-1,1]:
    prism(jaw,white,(s*1.13,-3.53,11.12),[(-.46,.48),(.46,.48),(.2,-.43),(-.17,-.43)],.39,.068)
# Golden crest and cinnabar sun mounted directly on the top roller.
for s in [-1,1]:
    prism(body,gold,(0,-2.4,21.6),[(s*x,z) for x,z in [(0,-1.5),(3.95,-.53),(5.47,1.2),(5.47,4.44),(4.27,4.44),(3.4,2.22),(0,1.33)]],1.76,.136)
box(body,light,(0,-3.34,22.17),(4.94,2.64,4.98),.13,cut=1.35)
box(body,vermilion,(0,-4.72,22.17),(3.38,.89,3.42),.128,cut=.9)
objects=build()
rest={n:o.location.copy() for n,o in objects.items()}
print('TOTAL',sum(len(o.data.loop_triangles) for o in objects.values() if o.data))
def setup_camera():
    scene.render.engine='CYCLES'
    scene.cycles.samples=24
    scene.cycles.max_bounces=5
    scene.cycles.use_denoising=True
    scene.cycles.use_adaptive_sampling=True
    scene.cycles.adaptive_threshold=.025
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.resolution_percentage=100
    scene.view_settings.view_transform='Khronos PBR Neutral'
    scene.world=bpy.data.worlds.new('studio')
    scene.world.use_nodes=True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.66,.70,.85,1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value=.65
    def softbox(name,xyz,power,size,color):
        light=bpy.data.lights.new(name,'AREA')
        light.energy=power
        light.shape='DISK'
        light.size=size
        light.color=color
        o=bpy.data.objects.new(name,light)
        scene.collection.objects.link(o)
        o.location=xyz
        o.rotation_euler=(Vector((0,0,.82))-o.location).to_track_quat('-Z','Y').to_euler()
    softbox('key',(-3,-4,5),360,3.5,(1,.91,.83))
    softbox('fill',(4,-3,2.8),230,3.3,(.8,.88,1))
    softbox('rim',(1,3,4),400,2.6,(1,.92,.78))
    cam=bpy.data.objects.new('camera',bpy.data.cameras.new('camera'))
    scene.collection.objects.link(cam)
    scene.camera=cam
    return cam

def frame(cam,intro):
    # Match the three-quarter view of monster_metal_wild_idle in every pose.
    az,el=map(radians,(39,13))
    axis=Vector((sin(az)*cos(el),-cos(az)*cos(el),sin(el)))
    rot=axis.to_track_quat('Z','Y')
    cam.rotation_euler=rot.to_euler()
    bpy.context.view_layer.update()
    inv=rot.inverted()
    pts=[inv@(o.matrix_world@v.co) for o in objects.values()
         if o.data and not o.hide_render for v in o.data.vertices]
    x,y,_=zip(*pts)
    center=Vector(((max(x)+min(x))/2,(max(y)+min(y))/2,0))
    scale=max(max(x)-min(x),max(y)-min(y))/.89
    if intro:
        # Fit the entire silhouette within the inner rim, even at the diagonals.
        radius=max(math.hypot(p.x-center.x,p.y-center.y) for p in pts)
        scale=max(scale,radius/.365)
    cam.location=rot@center+axis*6
    cam.data.type='ORTHO'
    cam.data.ortho_scale=scale
    return scale
def render(tag):
    intro=tag=='intro'
    objects[aura].hide_render=intro
    objects[wild].hide_render=tag.startswith('smile')
    objects[smile].hide_render=not tag.startswith('smile')
    scale=frame(camera,intro)
    if intro:
        halo(camera,scale)
    else:
        glow(camera,False)
    size=768 if intro else 512
    if '--preview' in sys.argv:
        scene.cycles.samples=6
        size=420
    scene.render.resolution_x=scene.render.resolution_y=size
    scene.render.filepath=str(OUT/(ID+'_'+tag+'.png'))
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(scene.objects['bloom'],do_unlink=True)
# Each timeline holds sparse poses in blocks/degrees. Unspecified parts are at rest.
I=(0,0,0)
S=(1,1,1)
def pose(r=I,t=I,s=S):
    return (Vector(t)*U,angle(r).to_quaternion(),Vector(s))
def size(x):
    return (1,1,x)
def jump(z,y=0):
    return pose(t=(0,y,z))
def spread(a,reach,shift=0):
    return {left:pose((-reach,-a,0),(shift,0,0)),right:pose((-reach,a,0),(-shift,0,0))}
if ID=='b1':
    left,right='paw_L','paw_R'
    breathe={head:pose((-2,0,0),(0,0,.36)),tail:pose((6,0,4)),jaw:pose((3,0,0))}
    wind={body:pose((3,0,0),(0,.35,.11),size(.93)),head:pose((9,0,0),(0,0,-.39)),tail:pose((12,0,0))}
    roar={body:pose((-8,0,0),(0,.5,1.5)),head:pose((-7,0,5),(0,0,.4)),jaw:pose((12,0,0),(0,0,-.36),size(1.34)),tail:pose((-12,0,6)),**spread(72,20,3.3)}
    strike={body:pose((7,0,-7),(0,-2.5,1.19)),head:pose((0,-6,15)),jaw:pose((9,0,0)),left:pose((-75,-39,22),(3.6,-3.16,1.3)),right:pose((-24,0,0)),tail:pose((-16,0,-12))}
    flinch={body:pose((-10,3,0),(0,1.8,1.72)),head:pose((-13,8,-6)),tail:pose((19,0,0)),**spread(25,25)}
    hop={body:jump(3.35),head:pose((-5,6,3)),left:pose((-20,-125,-4),(3.0,-1.15,1.28)),right:pose((-22,22,0)),tail:pose((-10,0,4))}
    wave={**hop,body:jump(2.62),left:pose((-22,-88,-4),(3,-1,1.08)),head:pose((-3,-4,-1))}
else:
    left,right='sleeve_L','sleeve_R'
    breathe={body:jump(.58),tail:pose((6,-4,0)),mantle:pose((4,0,0)),**spread(6,4)}
    wind={body:pose((10,0,-5),(0,.5,-.24)),tail:pose((-6,-3,-8)),**spread(-6,22)}
    roar={body:pose((-9,0,4),(0,0,1.25)),jaw:pose(t=(0,-.12,0),s=(1.18,1,1.23)),tail:pose((12,6,-4)),mantle:pose((17,0,0)),**spread(61,12)}
    strike={body:pose((13,-5,10),(0,-3,1.35)),tail:pose((23,0,8)),mantle:pose((21,0,0)),left:pose((-99,4,-12),(1.2,-2.25,1.5)),right:pose((-76,-13,6),(0,-1,0))}
    flinch={body:pose((-21,9,-10),(0,2,1.63)),tail:pose((-10,1,0)),**spread(38,-14)}
    hop={body:pose((-4,8,3),(0,0,2.72)),tail:pose((9,5,0)),left:pose((0,-107,12),(1.25,0,0)),right:pose((-24,30,0)),mantle:pose((9,0,0))}
    wave={**hop,body:pose((-3,0,3),(0,0,2.12)),left:pose((-6,-73,0),(1,0,0)),tail:pose((9,-4,0))}
clips={
    'idle':[(0,{}),(.75,breathe),(1.5,{})],
    'intro':[(0,{}),(.22,wind),(.55,roar),(.94,roar),(1.36,{})],
    'attack':[(0,{}),(.2,wind),(.39,strike),(.48,strike),(.86,{})],
    'hit':[(0,{}),(.13,flinch),(.31,wind),(.58,{})],
    'joy':[(0,{}),(.18,wind),(.42,hop),(.59,wave),(.72,hop),(.96,wind),(1.24,{})],
}
def apply_pose(p):
    for n,o in objects.items():
        t,q,s=p.get(n,pose())
        o.location=rest[n]+t
        o.rotation_mode='QUATERNION'
        o.rotation_quaternion=q
        o.scale=s

# Attach exactly five clips to the rigid part hierarchy without baking 30 keys/s.
def export():
    path=OUT/(ID+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_yup=True,
        export_animations=False,export_texcoords=False,export_normals=True,export_extras=False)
    data=path.read_bytes()
    jl=struct.unpack_from('<I',data,12)[0]
    g=json.loads(data[20:20+jl])
    buf=bytearray(data[28+jl:])
    nodes={node['name']:i for i,node in enumerate(g['nodes'])}
    def floats(rows,k,is_time=False):
        raw=struct.pack('<'+'f'*len(rows)*k,*(x for row in rows for x in row))
        g['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=len(raw)))
        buf.extend(raw)
        a=dict(bufferView=len(g['bufferViews'])-1,componentType=5126,count=len(rows),type={1:'SCALAR',3:'VEC3',4:'VEC4'}[k])
        if is_time: a.update(min=rows[0],max=rows[-1])
        g['accessors'].append(a)
        return len(g['accessors'])-1
    g['animations']=[]
    for name,frames in clips.items():
        anim={'name':name,'channels':[],'samplers':[]}
        times=floats([(t,) for t,p in frames],1,True)
        for n in objects:
            values={'translation':[],'rotation':[],'scale':[]}
            for time,p in frames:
                t,q,s=p.get(n,pose())
                loc=rest[n]+t
                values['translation'].append((loc.x,loc.z,-loc.y))
                values['rotation'].append((q.x,q.z,-q.y,q.w))
                values['scale'].append((s.x,s.z,s.y))
            for channel,rows in values.items():
                if len(set(rows))==1: continue
                index=floats(rows,len(rows[0]))
                anim['channels'].append(dict(sampler=len(anim['samplers']),target=dict(node=nodes[n],path=channel)))
                anim['samplers'].append(dict(input=times,output=index,interpolation='LINEAR'))
        g['animations'].append(anim)
    g['buffers'][0]['byteLength']=len(buf)
    js=json.dumps(g,ensure_ascii=False,separators=(',',':')).encode()
    js+=b' '*(-len(js)%4)
    path.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(js)+len(buf),len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
    print('GLB',path.stat().st_size)
def glow(cam,back,center=None,radius=0):
    # Transparent radial falloff for a small halo even on displays without bloom.
    r=radius if back else (13.35 if ID=='b1' else 12.65)*U
    d=r*1.18
    m=bpy.data.materials.new('bloom')
    m.use_nodes=True
    tree=m.node_tree
    tree.nodes.clear()
    new=tree.nodes.new
    link=tree.links.new
    tc=new('ShaderNodeTexCoord')
    dist=new('ShaderNodeVectorMath')
    dist.operation='DISTANCE'
    dist.inputs[1].default_value=(0,0,0)
    link(tc.outputs['Object'],dist.inputs[0])
    ramp=new('ShaderNodeValToRGB')
    ratio=new('ShaderNodeMath')
    ratio.operation='DIVIDE'
    ratio.inputs[1].default_value=2*d
    link(dist.outputs['Value'],ratio.inputs[0])
    link(ratio.outputs[0],ramp.inputs[0])
    ramp.color_ramp.interpolation='EASE'
    cr=ramp.color_ramp
    cr.elements[0].position=.361 if back else .378
    cr.elements[0].color=(0,0,0,1)
    cr.elements[1].position=.492 if back else .47
    cr.elements[1].color=(0,0,0,1)
    cr.elements.new(.424).color=(.46,.46,.46,1) if back else (.24,.24,.24,1)
    mix=new('ShaderNodeMixShader')
    link(ramp.outputs[0],mix.inputs[0])
    emission=new('ShaderNodeEmission')
    emission.inputs[0].default_value=linear('FF1244')
    link(new('ShaderNodeBsdfTransparent').outputs[0],mix.inputs[1])
    link(emission.outputs[0],mix.inputs[2])
    link(mix.outputs[0],new('ShaderNodeOutputMaterial').inputs[0])
    mesh=bpy.data.meshes.new('bloom')
    mesh.from_pydata([(-d,-d,0),(d,-d,0),(d,d,0),(-d,d,0)],[],[(0,1,2,3)])
    mesh.materials.append(m)
    o=bpy.data.objects.new('bloom',mesh)
    scene.collection.objects.link(o)
    o.visible_shadow=False
    if back:
        o.rotation_euler=cam.rotation_euler
        o.location=center+cam.rotation_euler.to_matrix()@Vector((0,0,-.004))
    else: o.location.z=.001
def halo(cam,scale):
    # Render-only luminous sign behind the actor in the entrance shot.
    pink=pigment('halo','FF2454',2.35)
    sun=pigment('halo_core','FFB652',3)
    focus=cam.location+cam.rotation_euler.to_matrix()@Vector((0,0,-8))
    def arc(radius,thick,material,start=0,end=2*pi):
        count=128
        vs=[];fs=[]
        for i in range(count+1):
            a=start+(end-start)*i/count
            for r in (radius-thick/2,radius+thick/2):
                vs.append((r*cos(a),r*sin(a),0))
            if i: fs.append((2*i-2,2*i-1,2*i+1,2*i))
        data=bpy.data.meshes.new('rim')
        data.from_pydata(vs,[],fs)
        data.materials.append(mats[material])
        o=bpy.data.objects.new('halo',data)
        scene.collection.objects.link(o)
        o.rotation_euler=cam.rotation_euler
        o.location=focus
    r=scale*.422
    arc(r,.042,pink)
    arc(r*.952,.012,sun)
    for i in range(8):
        a=i*pi/4
        arc(1.061*r,.028,pink,a-.145,a+.145)
        arc(1.061*r,.068,sun,a-.026,a+.026)
    glow(cam,True,focus,r)
    objects[aura].hide_render=True
    o=bpy.data.objects.new('corona',bpy.data.lights.new('corona','AREA'))
    scene.collection.objects.link(o)
    o.location=(0,2,1.25)
    o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
    o.data.color=(1,.06,.13)
    o.data.energy=230
    o.data.size=2
apply_pose({})
export()
camera=setup_camera()
for tag,p in [('wild_idle',{}),('smile_idle',{}),('wild_attack',strike),('smile_joy',hop),('intro',roar)]:
    apply_pose(p)
    render(tag)
def verify():
    path=OUT/(ID+'.glb')
    data=path.read_bytes()
    g=json.loads(data[20:20+struct.unpack_from('<I',data,12)[0]])
    assert len(data)<=250000 and not g.get('textures')
    assert [a['name'] for a in g['animations']]==list(clips)
    needed={'eyes_wild','eyes_smile','aura'}
    assert needed<={m['name'] for m in g['meshes']}==set(parts)-{'root'}
    triangles=sum(g['accessors'][p['indices']]['count']//3 for m in g['meshes'] for p in m['primitives'])
    assert triangles<=4000
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps=100
    bpy.ops.import_scene.gltf(filepath=str(path))
    sc=bpy.context.scene
    meshes=[o for o in sc.objects if o.type=='MESH']
    assert set(bpy.data.actions.keys())==set(clips)
    assert {o.data.name for o in meshes}=={o.name for o in meshes}==set(parts)-{'root'}
    assert sum(len(o.data.loop_triangles) for o in meshes)==triangles
    assert sc.objects['aura'].data.materials[0].name=='boss_aura'
    print('VERIFIED',ID,len(data),'bytes',triangles,'triangles',sorted(o.name for o in meshes))
    for o in sc.objects:
        if o.animation_data:
            o.animation_data.action=None
            o.animation_data.use_nla=False
    sc.frame_set(0)
    initial={o.name:o.matrix_basis.copy() for o in sc.objects}
    for a in bpy.data.actions:
        assert abs(a.frame_range.y/100-clips[a.name][-1][0])<.001
        for o in sc.objects:
            ad=o.animation_data
            if ad: ad.action=None
            o.matrix_basis=initial[o.name]
            if ad and a.name in ad.nla_tracks:
                ad.action=a
                ad.action_slot=ad.nla_tracks[a.name].strips[0].action_slot
        low,high=99,-99
        for frame in range(0,round(a.frame_range.y)+1,2):
            sc.frame_set(frame)
            zs=[(o.matrix_world@v.co).z for o in meshes if o.name!='aura' for v in o.data.vertices]
            low,high=min(low,min(zs)),max(high,max(zs))
            if frame==0: print('rest (m)',min(zs),max(zs))
        assert low >= -.0001 and high>1.6
        print('CHECK',a.name,round(a.frame_range.y/100,2),'s',len(a.slots),'slots',round(low,4),round(high,4))
verify()

def compare():
    """Lay out the two supplied WebP references beside the Cycles render."""
    import io, urllib.request
    from PIL import Image, ImageDraw, ImageFont
    def reference(name):
        local=Path(os.getenv('BOSS_REFS','/tmp/astra_boss'))/Path(name).name
        if local.is_file(): return Image.open(local).convert('RGBA')
        with urllib.request.urlopen('https://s-inoue0326.github.io/qa/game/'+name,timeout=30) as f:
            return Image.open(io.BytesIO(f.read())).convert('RGBA')
    hero=reference('hero/hero_idle.webp')
    old=reference('enemy/'+ID+'_wild_idle.webp')
    new=Image.open(OUT/(ID+'_wild_idle.png')).convert('RGBA')
    joy=Image.open(OUT/(ID+'_smile_joy.png')).convert('RGBA')
    jp=next(p for p in ['/mnt/c/Windows/Fonts/meiryob.ttc','/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf'] if Path(p).exists())
    accent='#A74D14' if ID=='b1' else '#623BA0'
    label='計画' if ID=='b1' else '法規'
    ink='#202439'
    gray='#606779'
    im=Image.new('RGBA',(1820,622),'#F6F7FB')
    pen=ImageDraw.Draw(im)
    def text(x,y,t,sz,c,anchor='mm'):
        pen.text((x,y),t,font=ImageFont.truetype(jp,sz),fill=c,anchor=anchor)
    pen.rounded_rectangle((42,25,130,78),radius=10,fill=accent)
    text(86,52,ID.upper(),28,'white')
    text(154,53,TITLE,35,ink,'lm')
    text(1773,53,label+'   /   ボス比較',21,gray,'rm')
    pen.line((42,103,1778,103),fill='#D1D7E3',width=2)
    for x in (340,804,1312): pen.line((x,137,x,573),fill='#D9DEE9',width=2)
    # Keep the two new poses at the same magnification (the floor ring is fixed).
    def crop(a):
        return a.crop(a.getchannel('A').point(lambda x: 255 if x>4 else 0).getbbox())
    hero,old,new,joy=map(crop,(hero,old,new,joy))
    factor=min(339/new.height,383/joy.height,474/max(new.width,joy.width))
    for x,a,f,lab,c in [(182,hero,212/hero.height,'主人公',ink),
                        (572,old,min(339/old.height,434/old.width),'現在のボス',ink),
                        (1058,new,factor,'新しいボス　怒り',accent),
                        (1566,joy,factor,'新しいボス　笑顔',accent)]:
        a=a.resize((round(a.width*f),round(a.height*f)),Image.Resampling.LANCZOS)
        im.alpha_composite(a,(x-a.width//2,499-a.height))
        text(x,552,lab,25,c)
    im.convert('RGB').save(OUT/('compare_'+ID+'.png'))
compare()
