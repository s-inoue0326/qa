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
            box(parent,base,loc(.18*s,.08,0),(4.48*unit,.64*unit,5.22*unit),-.13,cut=.66*unit)
        box(wild,iris,loc(0,-.42,0),(2.51*unit,.58*unit,3.65*unit),.14,cut=.42*unit)
        patch(wild,white,loc(-.41,-.74,.73),unit,unit)
        box(wild,brow,loc(.06*s,-.65,2.10),(5.08*unit,1*unit,1.58*unit),.128,(0,-s*27,0))
        prism(smile,arc,loc(0,-.48,0),[(unit*u,unit*v) for u,v in
               [(-1.74,-.91),(-1.58,.22),(-.69,1.16),(.69,1.16),(1.58,.22),(1.74,-.91),
                (.84,-.91),(.54,-.12),(.26,.13),(-.26,.13),(-.54,-.12),(-.84,-.91)]],.55,0)
    return wild,smile

ID='b5'
TITLE='寒中コンクリン'
REGION='施工'
ACCENT='#32708D'
RADIUS=13.7
ring(aura,rose,RADIUS,.43,.12,.09,40)
milk=pigment('snow','FFF5DD')
frost=pigment('frost','E2F7FF')
blue=pigment('glacier','659BEA')
aqua=pigment('ice','70DAFF')
cyan=pigment('steel_blue','3273C1')
mint=pigment('turquoise','1EC5BE')
lilac=pigment('lilac','9D8AEC')
berry=pigment('berry','DF3566')
pink=pigment('wool','FF7290')
cocoa=pigment('cocoa','512C49')
concrete=pigment('concrete','747E9F')
body=part('snow_bear',root,(0,0,7))
head=part('hood',body,(0,-4,11))
scarf=part('scarf',body,(0,3,7))
drum=part('mixer',body,(0,3,11))
# Flared steel mixing drum, wound with four turquoise spirals. The axis
# rises behind the bear. The lip turns back into a recessed outlet.
slope=angle((19,0,0))
def section(y,r,count=16,lead=0):
    return [Vector((0,3,11))+slope@Vector((r*cos(t+lead),y,r*sin(t+lead)))
            for t in [(j+.5)*pi*2/count for j in range(count)]]
profile=[(-6,6.2),(-3,8.56),(-2.55,8.8),(4.22,8.8),(5,8.49),(9.64,5.36),(10.11,4.46),(11.21,4.46),(11.21,5.28),(12.71,5.28),(12.71,3.92),(10.22,3.92)]
faces=sweep(drum,frost,[section(y,r) for y,r in profile])
faces[1].material_index=list(mats).index(concrete)
for i,f in enumerate(faces[2:]):
    l,j=divmod(i,16)
    m={0:cyan,1:blue,3:aqua,5:cyan,6:blue,7:mint,8:mint,9:aqua,10:concrete}.get(l,frost)
    f.material_index=list(mats).index(m)
# Match the facets on the white drum to avoid floating decals.
for phase in (0,4,8,12):
    for k in range(4):
        row=section(-2.55+k*6.77/4,8.84)
        nxt=section(-2.55+(k+1)*6.77/4,8.84)
        stripe=[row[(phase+k+i)%16] for i in (0,1,2)]
        stripe.extend(nxt[(phase+k+i)%16] for i in (1,2,3))
        solid(drum,mint,stripe,[(0,1,3),(1,2,4,3),(2,5,4)],0)
box(body,blue,(0,.25,5.01),(14.15,14.2,5.46),cut=1.36)
# Scarf tucked into the chassis, flowing under the rear outlet.
box(body,berry,(0,-3.42,6.17),(16.31,11.43,3.15),.18,cut=1.33,axis='z')
for s in (-1,1):
    box(scarf,pink,(s*3.86,9,6.24),(7.83,15.9,1.46),.14,(7,s*4,-s*9),cut=.65,axis='z')
    box(scarf,milk,(s*4.92,14.6,6.95),(7.89,1.36,1.62),-.1,(7,s*4,-s*9))
    for i in (-1,0,1):
        box(scarf,berry,(s*5.17+i*2.26,17.28,7.26),(1.48,2.58,1.33),0,(7,0,-s*9))
box(head,aqua,(0,-4.79,12.01),(17.63,9.18,14.29),.21,cut=3.61)
box(head,milk,(0,-7.29,12.12),(15.72,6.64,12.88),.23,cut=3.03)
wild,smile=eyes(head,3.67,-10.51,12.15,.93,cocoa,iris=cocoa,arc=cocoa)
# Keep the animated muzzle common to both faces. Only the smile has rosy cheeks.
jaw=part('jaw',head,(0,-10.64,8.81))
box(smile,mouth,(0,-10.78,8.81),(4.3*.78,.54,2.82*.78),-.12,cut=.81*.78)
box(smile,tongue,(0,-11.07,8.81-.67*.78),(2.89*.78,.22,1.16*.78),-.07,cut=.39*.78)
prism(wild,cocoa,(0,-10.95,8.55),
      [(-2.18,-.54),(-.52,.86),(.52,.86),(2.18,-.54),(1.76,-1.12),
       (.27,-.01),(-.27,-.01),(-1.76,-1.12)],.96,-.08)
for s,side in [(-1,'R'),(1,'L')]:
    box(smile,pink,(s*5.44,-10.73,9.79),(2.52,.46,1.36),-.14,cut=.48)
    box(jaw,milk,(s*1.04,-10.68,10),(2.43,1.44,1.65),.13,cut=.62)
    # Round ears poke out of the ribbed winter hat.
    disk(head,frost,(s*8.25,-7.35,18.7),2.47,3.32,8,.18)
    disk(head,pink,(s*8.25,-9.02,18.7),1.52,.68,8,0)
    box(body,berry,(s*4.74,-3.4,2.09),(5.89,7.05,4.18),.19,cut=1.19)
    box(body,pink,(s*4.74,-5.17,1.61),(6.08,5.27,3.22),.18,cut=.88)
    box(body,frost,(s*4.74,-3.46,3.69),(6.11,5.36,1.45),0,cut=.63)
    # Paired wheels under the mixing drum.
    for y in (3.11,8.3):
        disk(body,cocoa,(s*6.19,y,2.56),2.56,2.28,12,-.11,(0,0,s*90))
        disk(body,aqua,(s*7.38,y,2.56),1.5,.41,8,0,(0,0,s*90))
    arm=part('mitten_'+side,body,(s*7.42,-3.75,10.13))
    box(arm,aqua,(s*8.59,-4.42,8.56),(4.38,4.52,5.91),.18,(0,-s*18,0),cut=1.18)
    box(arm,frost,(s*9.22,-5.95,7.68),(5.28,3.91,2.41),.18,(-18,-s*14,0),cut=.8)
    box(arm,berry,(s*9.63,-7.12,6.02),(5.51,5.53,5.14),.19,cut=1.39)
    box(arm,pink,(s*7.49,-8.71,6.94),(2.19,2.75,2.65),.16,cut=.75)
    for a in (0,90,45,-45):
        box(arm,milk,(s*9.81,-9.93+a*.00055,6.05),(.41,.19,2.74 if a in (0,90) else 2.22),0,(0,a,0))
prism(head,cocoa,(0,-11.44,10.55),[(-1,.53),(1,.53),(.87,-.12),(.26,-.68),(-.26,-.68),(-.87,-.12)],.72,.1)
box(head,blue,(0,-4.68,18.89),(15.29,10.25,7.29),.21,cut=3.11)
box(head,lilac,(0,-5.58,18.59),(16.69,10.69,2.86),.21,cut=.8)
box(head,frost,(0,-5.66,17.72),(17.04,10.77,1.77),.19,cut=.67)
for i in range(-3,4):
    h=[1.31,2.12,1.27,3.46][abs(i)]
    x=i*2.36
    prism(head,aqua,(x,-10.68,17.53),[(-.92,.37),(.92,.37),(.74,-.45),(.17,-h),(-.17,-h),(-.74,-.45)],1.49,-.096)
    box(head,frost,(x-.29,-11.48,17.16),(.29,.12,.82),0)
box(head,gold,(0,-5.54,22.46),(8.26,6.71,1.92),.13,cut=.56)
box(head,light,(0,-5.54,21.85),(8.68,7.11,.78),0,cut=.32)
for i in (-1,0,1):
    box(head,gold,(i*3.28,-7.89,23.61),(1.76,2.14,3.06 if i else 4.28),.13,cut=.38)
box(head,aqua,(0,-9.13,23.32),(1.87,.8,1.87),.12,(0,45,0))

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


left,right='mitten_L','mitten_R'
def turn(a):
    return (Vector(),(slope@angle((0,a,0))@slope.transposed()).to_quaternion(),Vector(S))
tremor={head:pose((0,2,0),(.26,0,.07)),**spread(6,4),drum:turn(4)}
shiver={head:pose((0,-2,0),(-.26,0,-.13)),**spread(-5,-3),drum:turn(8)}
breathe={head:jump(.46),scarf:pose((7,0,0)),drum:turn(16),**spread(2,8)}
wind={body:pose((4,0,-6),(0,.46,.51),size(.92)),head:pose((6,0,0)),**spread(-9,12),drum:turn(-18)}
roar={body:pose((-5,0,4),(0,0,1.14)),head:pose((-4,0,4)),jaw:pose(s=(1.15,1,1.37)),scarf:pose((13,0,0)),**spread(78,6,1.24),drum:turn(38)}
strike={body:pose((7,0,-6),(0,-2.74,1.21)),head:pose((-4,0,16)),left:pose((-62,-15,18),(1.84,-.92,-1.08)),right:pose((-54,12,-2)),drum:turn(72),scarf:pose((13,0,0))}
flinch={body:pose((-10,4,0),(0,1.69,2.48)),head:pose((-9,6,2)),drum:turn(-22),**spread(24,-4)}
hop={body:pose((-3,2,5),(0,0,3.42)),left:pose((-17,-119,0),(1.45,-1.3,.91)),right:pose((-8,47,0)),head:pose((0,-8,3)),scarf:pose((11,0,0)),drum:turn(36)}
wave={**hop,body:jump(2.83),left:pose((-18,-83,0),(1.26,-1,.63)),head:pose((0,5,0)),drum:turn(50)}

clips={
    'idle':[(0,{}),(.23,tremor),(.38,shiver),(.51,tremor),(.75,breathe),(1.04,shiver),(1.18,tremor),(1.30,shiver),(1.5,{})],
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



