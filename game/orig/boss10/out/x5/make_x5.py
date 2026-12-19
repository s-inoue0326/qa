"""Build the boss from primitives. Run with /tmp/rc311/bin/python. No .blend input."""
import json, math, struct, sys, os
sys.dont_write_bytecode=True
os.environ['TMPDIR']=os.path.dirname(os.path.abspath(__file__))
import bpy, bmesh
from pathlib import Path
from math import cos, sin, radians, pi
from mathutils import Vector, Euler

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
def disk(n,m,c,r,d,N=12,b=.10,rot=(0,0,0)):
    prism(n,m,c,[(r*sin((i+.5)*2*pi/N),r*cos((i+.5)*2*pi/N)) for i in range(N)],d,b,rot)

def patch(n,m,c,w,h,rot=(0,0,0)):
    box(n,m,c,(w,.16,h),0,rot)

def eyes(parent,x,y,z,unit,brow,iris=ink,base=None,arc=ink):
    # Both sets share the same face plane. The brow travels with the wild eyes.
    wild=part('eyes_wild',parent,(0,y,z))
    smile=part('eyes_smile',parent,(0,y,z))
    for s in (-1,1):
        def loc(dx,dy,dz): return (s*x+unit*dx,y+unit*dy,z+unit*dz)
        if base:
            box(smile,base,loc(.18*s,.08,0),(4.48*unit,.64*unit,5.22*unit),-.13,cut=.66*unit)
            prism(wild,base,loc(0,.08,0),[(s*u*unit,v*unit) for u,v in
                  [(-2.06,.67),(2.16,2.72),(2.16,-1.95),(1.50,-2.61),
                   (-1.40,-2.61),(-2.06,-1.95)]],.64*unit,0)
        # Cut the inner corner low and carry the slant through the brow.
        prism(wild,iris,loc(-.24*s,-.42,0),[(s*u*unit,v*unit) for u,v in
              [(-1.48,1.02),(1.49,2.26),(1.49,-.85),(.67,-1.68),(-.88,-1.68),(-1.48,-1.03)]],.72,.10)
        patch(wild,white,loc(-.28,-.8,.28),unit*.9,unit*.9)
        box(wild,brow,loc(.06*s,-.68,1.8),(5.46*unit,1*unit,1.38*unit),.128,(0,-s*27,0))
        prism(smile,arc,loc(0,-.48,0),[(unit*u,unit*v) for u,v in
               [(-1.74,-.91),(-1.58,.22),(-.69,1.16),(.69,1.16),(1.58,.22),(1.74,-.91),
                (.84,-.91),(.54,-.12),(.26,.13),(-.26,.13),(-.54,-.12),(-.84,-.91)]],.55,0)
    return wild,smile

ID='x5'
TITLE='大地震ナマズオウ'
REGION='構造'
ACCENT='#21589C'
RADIUS=18.9
ring(aura,rose,RADIUS,.55,.12,.09,44)
navy=pigment('indigo','242357')
blue=pigment('midnight','344694')
fin=pigment('current','178DAF')
foam=pigment('foam','56E4D9')
cream=pigment('pearl','FFEDBA')
carmine=pigment('coral','ED3350')
rock=pigment('basalt','60465C')
soil=pigment('ochre','AA6450')
ochre=pigment('clay','E89762')
fire=pigment('fault','FF5227',.78)
rubber=pigment('rubber','202038')
plate=pigment('shim','9DAACB')
land=part('fault',root,(0,0,0))
body=part('catfish',root,(0,0,12))
tail=part('caudal_fin',body,(0,9,12))
# Interlocking slabs have a recessed, glowing fault between them.
for s in (-1,1):
    seam=[(0,-11),(-3.6,-7.6),(3.36,-4),(-3.12,.44),(2.85,5),(-1,10)]
    outline=[(x+s*1.37,y) for x,y in seam]+[(10*s,10),(13*s,6),(13*s,-6),(10*s,-11)]
    prism(land,rock,(0,0,1.44),outline,2.88,.14,axis='z')
    prism(land,soil,(0,0,3.24-s*.09),[(u*.997,v*.997) for u,v in outline],1.49-s*.17,.12,axis='z')
    prism(land,ochre,(0,0,4.34-s*.17),outline,1.1,.12,axis='z')
    # Two raised ledges follow the same fracture and support the belly.
    prism(land,soil,(0,0,5.56),[(x*.75,y*.78) for x,y in outline],2.32,0,axis='z')
    for x,y,z,w,h in [(6,-11,1.5,4,1),(8.5,-11,3.5,1.62,.78),(13,-3,2.06,2.6,.94),(13,3,3.38,2,.78)]:
        patch(land,soil if z<3 else ochre,(s*x,y,z),w,h,(0,0,0 if x<13 else s*90))
    for x,y,rz in [(5,-11,0),(13,1,90)]:
        pts=[(-.45,2.24),(.43,2.24),(-.29,.86),(.84,.52),(-.36,-1.9),(-.08,-.12),(-1.08,.31)]
        prism(land,fire,(s*(x+.04),y-.035,2.52),[(s*u,z*(1-.04*s)) for u,z in pts],.15,0,(0,0,s*rz))
prism(land,fire,(0,.26,2.52),[(x-1.28,y) for x,y in seam]+[(x+1.28,y) for x,y in reversed(seam)],4.88,0,axis='z')
box(body,navy,(0,2,13.23),(20,18,15),.21,cut=4.48)
box(body,cream,(0,-1.92,9.84),(20.5,15.26,9.98),.19,cut=3.45)
box(body,blue,(0,-2.6,16.33),(24,15,14.37),.23,cut=3.56)
box(body,navy,(0,-3.85,16.34),(23.72,14.44,13.55),.19,cut=3.63)
box(body,cream,(0,-6.48,10.5),(21.36,10.29,8.3),.21,cut=2.78)
wild,smile=eyes(body,5.53,-11.17,17.87,1.16,ink,base=cream)
jaw=part('jaw',body,(0,-11.8,12.1))
# The articulated upper lip spans the whiskers in both expressions.
box(jaw,cream,(0,-11.31,14.12),(17.91,2.54,1.56),.18,cut=.67)
prism(smile,mouth,(0,-11.89,12.19),[(-7,1.97),(-4.4,1.5),(4.4,1.5),(7,1.97),(5,.02),(2.4,-1.79),(-2.4,-1.79),(-5,.02)],.93,.13)
box(smile,tongue,(0,-12.42,11.39),(5.84,.39,1.58),-.13,cut=.69)
prism(wild,mouth,(0,-11.89,12),[(-7,-2.21),(-5.97,.12),(-3.64,1.83),(3.64,1.83),
      (5.97,.12),(7,-2.21),(6.48,-2.51),(2.54,-1.25),(-2.54,-1.25),(-6.48,-2.51)],.98,-.10)
prism(wild,white,(0,-12.46,13.48),[(-4.79,-.86),(-3.42,0),(3.42,0),(4.79,-.86),
      (3.64,-3.27),(3.28,-3.27),(2.35,-.81),(1.38,-1.67),(0,-.81),
      (-1.38,-1.67),(-2.35,-.81),(-3.28,-3.27),(-3.64,-3.27)],.44,0)
for s,side in [(-1,'R'),(1,'L')]:
    box(smile,blush,(s*8.84,-11.22,15.33),(2.83,.62,1.04),-.14,cut=.38)
    # Each barbel traces a seismograph pulse in space.
    whisker=part('wave_'+side,body,(s*7.6,-12,13.7))
    pulse=[(7,14.47),(9.61,14.47),(11.3,17.32),(12.16,17.32),
           (13.86,12.97),(15.69,20.91),(16.83,20.91),(18.67,15.24),
           (19.72,17.2),(23.28,17.2),(23.28,15.8),(20.59,15.8),
           (18.96,12.46),(17.97,12.46),(16.39,17.08),(14.56,9.31),
           (13.52,9.31),(11.47,14.55),(10.38,13.13),(7,13.13)]
    prism(whisker,gold,(s*7,-12.52,0),[(s*(x-7)*.78,z) for x,z in pulse],1.42,.11,(0,0,s*11))
    disk(whisker,light,(s*19.48,-10.10,16.5),1.23,1.75,8,.12)
    # Ribbed fins hinged behind the cheeks.
    arm=part('fin_'+side,body,(s*9.8,0,13))
    poly=[(0,1.8),(3.66,1.35),(7.7,-1.25),(8.77,-4.18),(5.18,-4.16),(5.14,-5.3),(1.82,-4.61),(-.61,-2.41)]
    prism(arm,fin,(s*9.8,0,13),[(s*x,z) for x,z in poly],4.8,.17)
    for x,z in [(13,11.15),(15.92,11.29)]:
        box(arm,foam,(s*x,-2.47,z),(1,.42,3.94),-.12,(0,-s*36,0))
    # Laminated elastomeric bearings with alternating steel shims.
    for z,r,h,m in [(16.8,4.57,1.36,gold),(14.34,3.86,4.58,blue),(20.75,3.92,7.01,rubber),(18.94,3.98,.48,plate),(20.85,3.98,.48,plate),(22.76,3.98,.48,plate),(24.54,4.46,1.03,gold),(25.29,3.2,.72,plate)]:
        disk(body,m,(s*6.24,10.15,z-1.5),r*.86,h,10,.11 if 1<h<3 else 0,(90,0,0))
    disk(body,carmine,(s*6.24,10.15,24.34),1.42,.62,8,0,(90,0,0))
# Rake the blade aft so its tips clear the bearings through the 29° tail flick.
box(tail,blue,(0,11.78,12),(9.33,10.16,8.2),cut=2.2)
prism(tail,fin,(-.7,19.35,14.25),[(-1,-1.76),(-3.7,3.48),(-6.75,6.14),(-6.13,1.14),(-5.56,-3.94),(0,-4.19),(5.56,-3.94),(6.13,1.14),(8.75,7.14),(3.7,3.48),(1,-1.76)],3,.18,(-26,0,0))
# Side profile of a swept dorsal fin, between the two low bearings.
prism(body,fin,(0,0,0),[(.5,19),(.5,22.8),(4.8,28.65),(7.3,28.65),
      (7.3,26.3),(11.4,27.85),(10.9,24.6),(15.2,25.55),(12.3,19.6),(8,17)],
      3.3,.13,(0,0,90))
for s in (-1,1):
    for y,z in [(4.6,25.17),(8.9,24.28)]:
        box(body,foam,(1.65*s,y,z),(.36,1.14,5.36),0,(-31,0,0))
# Lift the fish by 1.8 blocks. Keep all animation channels and pivots intact.
for n,bm in geo.items():
    if n not in (root,aura,land):
        for v in bm.verts:
            v.co.z+=1.8*U
# A wave crest on the ceremonial crown. Shorten its points to hold 2 m.
box(body,gold,(0,-4,25.71),(13.95,8.28,2.17),.17,cut=.72)
box(body,light,(0,-4,25.13),(14.44,8.72,.84),.12,cut=.32)
prism(body,gold,(0,-6.74,26.72),[(-6,-1),(-7.23,3.23),(-5.49,3.23),(-3.71,1.04),(-.93,5.28),(.93,5.28),(3.71,1.04),(5.49,3.23),(7.23,3.23),(6,-1)],3.42,.16)
disk(body,light,(0,-8.37,27.43),2.83,1.21,10,.15)
disk(body,carmine,(0,-9.06,27.43),1.98,1.19,10,.14)
patch(body,white,(-.54,-9.69,28.13),.94,.72)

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
    scales[tag]=scale
    if intro:
        halo(camera,scale)
    else:
        glow(camera,False)
    size=768 if intro else 512
    if '--preview' in sys.argv:
        scene.cycles.samples=4
        size=360
    scene.render.resolution_x=scene.render.resolution_y=size
    folder=OUT.parent/'.bossB' if '--preview' in sys.argv else OUT
    folder.mkdir(exist_ok=True)
    scene.render.filepath=str(folder/(ID+'_'+tag+'.png'))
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


left,right='fin_L','fin_R'
def ripple(a):
    return {'wave_L':pose((0,-a,0)),'wave_R':pose((0,a,0))}
breathe={body:pose(t=(0,0,.26),s=size(1.037)),tail:pose((9,0,8)),**ripple(5),**spread(11,0)}
wind={body:pose((4,0,-6),(0,0,-.78),size(.86)),tail:pose((18,0,0)),**ripple(-8),**spread(-14,4)}
roar={body:pose((-10,0,6),(0,.3,2.5)),jaw:pose(t=(0,0,-.58),s=(1.1,1,1.43)),tail:pose((24,0,0)),**ripple(13),**spread(74,9,1)}
strike={body:pose((9,2,11),(0,-2.9,.06),size(.91)),land:pose((0,0,-6),s=size(.79)),jaw:pose(s=(1.16,1,1.36)),tail:pose((29,0,0)),**ripple(-9),**spread(28,32)}
flinch={body:pose((-12,6,-6),(0,1.8,2.7)),tail:pose((-8,0,-12)),**ripple(-14),**spread(43,-4)}
hop={body:pose((-4,-5,6),(0,0,4.22)),left:pose((0,-68,0),(1,0,0)),right:pose((0,32,0)),tail:pose((18,0,-7)),**ripple(9)}
wave={**hop,body:jump(3.18),left:pose((0,-36,0)),**ripple(-9)}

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
    r=radius if back else RADIUS*U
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
def verify():
    path=OUT/(ID+'.glb')
    data=path.read_bytes()
    g=json.loads(data[20:20+struct.unpack_from('<I',data,12)[0]])
    assert len(data)<=250000 and not g.get('textures')
    assert [a['name'] for a in g['animations']]==list(clips)
    needed={'eyes_wild','eyes_smile','aura'}
    assert needed<={m['name'] for m in g['meshes']}==set(parts)-{'root'}
    triangles=sum(g['accessors'][p['indices']]['count']//3 for m in g['meshes'] for p in m['primitives'])
    assert triangles<=4000 and all(p.get('mode',4)==4 for m in g['meshes'] for p in m['primitives'])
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
    sc.frame_set(0)
    for o in sc.objects:
        assert (o.location-rest[o.name]).length<1e-5,(o.name,o.location,rest[o.name])
        if o.animation_data:
            o.animation_data.action=None
            o.animation_data.use_nla=False
    sc.frame_set(0)
    for o in sc.objects:
        o.rotation_mode='QUATERNION'
        o.rotation_quaternion=(1,0,0,0)
        o.scale=(1,1,1)
        o.location=rest[o.name]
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
        for frame in range(0,round(a.frame_range.y)+1,1):
            sc.frame_set(frame)
            zs=[(o.matrix_world@v.co).z for o in meshes if o.name!='aura' for v in o.data.vertices]
            low,high=min(low,min(zs)),max(high,max(zs))
            if frame==0: print('rest (m)',min(zs),max(zs))
        print('CHECK',a.name,round(a.frame_range.y/100,2),'s',len(a.slots),'slots',round(low,4),round(high,4))
        assert low >= -.0001 and high>=1.59
scales={}
apply_pose({})
if '--preview' not in sys.argv and '--compare-only' not in sys.argv:
    export()
if "--check" in sys.argv:
    verify()
    sys.exit()
camera=setup_camera()
for tag,p in [('wild_idle',{}),('smile_idle',{}),('wild_attack',strike),('smile_joy',hop),('intro',roar)]:
    if '--preview' in sys.argv and tag not in sys.argv: continue
    apply_pose(p)
    if '--compare-only' in sys.argv:
        objects[aura].hide_render=tag=='intro'
        objects[wild].hide_render=tag.startswith('smile')
        objects[smile].hide_render=not tag.startswith('smile')
        scales[tag]=frame(camera,tag=='intro')
    else:
        render(tag)
if '--preview' in sys.argv: sys.exit()
if '--compare-only' not in sys.argv: verify()
GAME=Path(os.getenv('BOSS_REFS',OUT.parent.parent/'skills_design/qa/game'))
from functools import lru_cache
@lru_cache(maxsize=1)
def hero_render():
    global scene,objects
    from PIL import Image
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=str(GAME/'hero/hero.glb'))
    scene.frame_set(0)
    cam=setup_camera()
    dg=bpy.context.evaluated_depsgraph_get()
    objects={o.name:o.evaluated_get(dg) for o in scene.objects if o.type=='MESH' and o.name in {'Blocks','Mesh_1'}}
    scale=frame(cam,False)
    scene.render.resolution_x=scene.render.resolution_y=384
    tmp=OUT/('.hero_'+ID+'.png')
    scene.render.filepath=str(tmp)
    bpy.ops.render.render(write_still=True)
    with Image.open(tmp) as a: hero=a.convert('RGBA')
    tmp.unlink()
    return hero,scale

def compare():
    from PIL import Image,ImageFont,ImageDraw
    hero,hs=hero_render()
    jp=next(p for p in ['/mnt/c/Windows/Fonts/meiryob.ttc','/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf'] if Path(p).exists())
    old=GAME/'enemy'/(ID+'_wild_idle.webp')
    delta=464 if old.exists() else 0
    w=1356+delta
    im=Image.new('RGBA',(w,622),'#F6F7FB')
    pen=ImageDraw.Draw(im)
    dark,gray='#202439','#606779'
    def text(x,y,t,sz,c,anchor='mm'):
        pen.text((x,y),t,font=ImageFont.truetype(jp,sz),fill=c,anchor=anchor)
    pen.rounded_rectangle((42,25,130,78),radius=10,fill=ACCENT)
    text(86,52,ID.upper(),28,'white')
    text(154,53,TITLE,35,dark,'lm')
    text(w-47,53,REGION+'   /   ボス比較',21,gray,'rm')
    pen.line((42,103,w-42,103),fill='#D1D7E3',width=2)
    for x in {340,340+delta,848+delta}: pen.line((x,137,x,573),fill='#D9DEE9',width=2)
    def crop(a):
        return a.crop(a.getchannel('A').point(lambda x: 255 if x>4 else 0).getbbox())
    def place(a,x,f,lab,c):
        a=a.resize((round(a.width*f),round(a.height*f)),Image.Resampling.LANCZOS)
        im.alpha_composite(a,(x-a.width//2,499-a.height))
        text(x,552,lab,25,c)
    pair=[]
    ppm=199
    for tag in ('wild_idle','smile_joy'):
        a=crop(Image.open(OUT/(ID+'_'+tag+'.png')).convert('RGBA'))
        unit=scales[tag]/512
        ppm=min(ppm,373/(unit*a.height),476/(unit*a.width))
        pair.append((a,unit))
    print('SCALES',ID,hs,scales)
    place(crop(hero),182,ppm*hs/384,'主人公',dark)
    if delta:
        a=crop(Image.open(old).convert('RGBA'))
        place(a,572,min(339/a.height,434/a.width),'現在のボス',dark)
    for i,(a,unit) in enumerate(pair):
        place(a,594+delta+i*508,unit*ppm,'新しいボス　'+('怒り','笑顔')[i],ACCENT)
    im.convert('RGB').save(OUT/('compare_'+ID+'.png'))
compare()

def compare_group_v2():
    """Replace the two revised pairs at the original 158 pixels per metre."""
    from PIL import Image
    folder=OUT.parent
    with Image.open(folder/'compare_bossB.png') as original:
        page=original.convert('RGBA')
    assert page.size==(2388,1152)
    # b5 spans come from make_b5.py's frame() for these two poses.
    for id,x,y,spans in [('x5',1328,0,(scales['wild_idle'],scales['smile_joy'])),
                         ('b5',268,576,(2.37935072,2.43864180))]:
        page.paste('#F6F7FB',(x+5,y+82,x+1055,y+500))
        for i,tag in enumerate(('wild_idle','smile_joy')):
            with Image.open(folder/id/(id+'_'+tag+'.png')) as src:
                factor=158*spans[i]/src.width
                a=src.crop(src.getchannel('A').point(lambda v: 255 if v>4 else 0).getbbox())
            a=a.resize((round(a.width*factor),round(a.height*factor)),Image.Resampling.LANCZOS)
            page.alpha_composite(a,(x+270+516*i-a.width//2,y+486-a.height))
    page.convert('RGB').save(folder/'compare_bossB_v2.png')

if '--group' in sys.argv:
    compare_group_v2()



