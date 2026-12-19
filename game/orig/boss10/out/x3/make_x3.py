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
        box(wild,brow,loc(.34*s,-.61,2.17),(4.78*unit,1*unit,1.15*unit),.128,(0,-s*19,0))
        prism(smile,arc,loc(0,-.48,0),[(unit*u,unit*v) for u,v in
               [(-1.74,-.91),(-1.58,.22),(-.69,1.16),(.69,1.16),(1.58,.22),(1.74,-.91),
                (.84,-.91),(.54,-.12),(.26,.13),(-.26,.13),(-.54,-.12),(-.84,-.91)]],.55,0)
    return wild,smile

def grin(parent,y,z,u=1,teeth=False):
    jaw=part('jaw',parent,(0,y,z))
    box(jaw,mouth,(0,y-.14,z),(4.3*u,.54,2.82*u),-.12,cut=.81*u)
    box(jaw,tongue,(0,y-.43,z-.67*u),(2.89*u,.22,1.16*u),-.07,cut=.39*u)
    if teeth:
        for s in (-1,1):
            prism(jaw,white,(1.21*s*u,y-.45,z+.85*u),[(-.46,.55),(.46,.55),(.29,-.41),(0,-.69),(-.29,-.41)],.42,-.07)
    return jaw

ID='x3'
TITLE='結露の女王ケツロクィーン'
REGION='環境設備'
ACCENT='#A13477'
RADIUS=14
ring(aura,rose,RADIUS,.48,.12,.09,40)
cloud=pigment('sky','93E4FF')
snow=pigment('frost','EEFCFF')
pink=pigment('petal','FFB5DA')
rosebud=pigment('ribbon','F466AB')
ice=pigment('ice','52BFE8')
water=pigment('dew','13BCEE',.07,.22)
mist=pigment('fog','B6EDEB')
frameblue=pigment('sash','4375AF')
sapphire=pigment('lashes','353371')
body=part('cloud_gown',root,(0,0,13))
head=part('cloud_head',body,(0,-1,17))
cape=part('window_cape',body,(0,4,17))
rain=part('raindrops',body,(0,0,15))

def drop(n,x,y,z,u,m=water,shine=True):
    p=[(0,2.28),(.68,1.02),(1.29,.18),(1.29,-.94),(.58,-1.65),(-.58,-1.65),(-1.29,-.94),(-1.29,.18),(-.68,1.02)]
    prism(n,m,(x,y,z),[(a*u,b*u) for a,b in p],1.46*u,.11 if shine else 0)
    if shine:
        patch(n,white,(x-.52*u,y-.74*u,z-.27*u),.46*u,.84*u,(0,12,0))

# A flared triptych of frosted panes hangs from the shoulders.
box(cape,frameblue,(0,6.34,11.62),(13.41,1.46,13.62),cut=.6)
for s in (-1,1):
    turn=(0,-s*12,s*17)
    def pane(m,x,y,z,w,d,h,b=0):
        p=Vector((s*10.48,7.81,11.65))+angle(turn)@Vector((s*x,y,z))
        box(cape,m,p,(w,d,h),b,turn)
    pane(frameblue,0,0,0,10.54,1.12,14.9,.13)
    pane(mist,0,-.59,0,9.12,.22,13.46)
    pane(snow,0,-.78,0,9.27,.34,.61)
    pane(snow,0,-.78,0,.61,.34,13.6)
    pane(gold,0,-.21,-7.21,10.88,1.52,.82,.1)
    for j in [-1,1]:
        p=Vector((s*10.48,7.81,11.65))+angle(turn)@Vector((s*2.47,-.76,j*3.48))
        prism(cape,snow,p,[(-1.54,-1.2),(-1.54,-.12),(.83,2.25),(1.54,2.25),(1.54,1.86)],.1,0,turn)
# Scalloped cloud skirt, bow and hanging sapphire.
box(body,ice,(0,0,12),(12.68,10.4,9.66),cut=2.56)
box(body,cloud,(0,-.14,9.33),(15.84,12,6.6),cut=2.09)
for i in range(8):
    a=i*pi/4
    box(body,snow if i%2==0 else pink,(7.13*sin(a),-4.92*cos(a),6.53+.74*(i%2)),
        (6.89,5.79,5.4),.19,(0,0,45*i),cut=1.66)
for s in (-1,1):
    box(body,pink,(s*3.2,-5.69,12.65),(5.32,3.42,4.04),.16,(0,-s*15,0),cut=.93)
    box(body,rosebud,(s*2.19,-6.04,10.59),(2.31,1.53,5.07),.1,(0,-s*23,0))
box(body,gold,(0,-7.25,12.22),(4.03,2.1,4.03),cut=1.13)
drop(body,0,-8.2,12.14,.78)
# A large soft face framed by cotton-candy curls.
box(head,cloud,(0,-1.9,20.16),(16.74,11.7,11.61),.23,cut=2.28)
box(head,snow,(0,-1.4,24.91),(11.37,10.88,6.57),.18,cut=2.14)
for s in (-1,1):
    box(head,pink,(s*6.55,-1.57,24.47),(7.77,10.23,6.42),.18,cut=2.08)
    box(head,snow,(s*9.23,-1.63,20.86),(6.36,9.66,7.33),.19,cut=2.03)
    box(head,pink,(s*8.32,-1.93,17.37),(5.6,8.32,5.11),.2,cut=1.49)
    drop(head,s*9.78,-6.75,18.85,.86)
    box(head,rosebud,(s*6.12,-7.91,18.24),(2.59,.64,1.29),-.14,cut=.45)
wild,smile=eyes(head,3.78,-7.89,20.71,1.08,sapphire,sapphire,None,sapphire)
for s in (-1,1):
    patch(wild,white,(s*3.78+.44,-8.72,20.14),.51,.51)
    box(wild,sapphire,(s*5.12,-8.32,21.18),(1.52,.81,.59),-.11,(0,-s*26,0))
jaw=grin(head,-7.87,17.49,.82)
# The center drop is set into a raised gold tiara.
box(head,gold,(0,-2.61,27.1),(12.23,7.59,1.4),cut=.46)
for s in (-1,1):
    box(head,gold,(s*4.68,-5.36,28.23),(1.52,2.12,4.1),.12,(0,s*33,0))
    box(head,light,(s*5.78,-5.36,29.91),(1.94,2.1,1.94),.11,(0,45,0))
    box(head,light,(s*2.96,-6.44,27.91),(1.41,1.32,1.41),cut=.39)
drop(head,0,-6.21,28.63,1.49,gold,False)
drop(head,0,-7.09,28.67,1.04)
left,right='mitten_L','mitten_R'
for s,n in [(1,left),(-1,right)]:
    part(n,body,(s*8,-1.23,14.12))
    box(n,cloud,(s*9.24,-2.3,13.82),(5.95,6.19,6.3),cut=1.43)
    box(n,gold,(s*10.58,-3.56,11.69),(4.83,5.84,1.24),cut=.55)
    box(n,snow,(s*10.93,-4.51,10.17),(4.73,5.36,4.32),cut=1.26)
    box(n,snow,(s*9.49,-6.73,10.44),(2.01,2.33,2.32),cut=.54)
for x,y,z,u in [(-16.8,-7,19.2,1.12),(-15.92,-4,5.9,.69),(16.21,1.31,24.5,.93),(15.61,-2.7,6.4,1.03),(2.24,-10.38,4.1,.72)]:
    drop(rain,x,y,z,u)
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

breathe={body:jump(.65),rain:jump(-1.23),cape:pose((5,0,0)),head:pose((-2,0,0)),**spread(8,6)}
wind={body:pose((7,0,-5),(0,.5,-.67),size(.92)),head:pose((6,0,0)),rain:jump(1.42),**spread(-9,9)}
roar={body:pose((-7,0,5),(0,0,1.2)),jaw:pose(s=(1.18,1,1.39)),cape:pose((13,0,0)),rain:jump(2),**spread(52,8,2.85)}
strike={body:pose((9,-6,7),(0,-2,1.75)),left:pose((-61,-32,0),(1,-3,1)),right:pose((-64,14,0),(-1,-4,1)),cape:pose((17,0,0)),rain:pose((0,0,8),(0,-9.03,1.24))}
flinch={body:pose((-16,6,0),(0,1.89,1.52)),head:pose((-9,4,0)),rain:jump(-.72),**spread(31,-4)}
hop={body:pose((-4,4,4),(0,0,3.69)),head:pose((-3,5,0)),left:pose((-14,-86,0),(3.25,-2.35,0)),right:pose((-14,29,0)),rain:pose((0,-5,0),(0,0,-1.14)),cape:pose((11,0,0))}
wave={**hop,body:jump(2.69),left:pose((-12,-66,0),(3,-2,0)),head:pose((0,-6,0)),rain:jump(.52)}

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
        assert low >= -.0001 and high>=1.59
        print('CHECK',a.name,round(a.frame_range.y/100,2),'s',len(a.slots),'slots',round(low,4),round(high,4))
scales={}
apply_pose({})
if '--preview' not in sys.argv:
    export()
if "--check" in sys.argv:
    verify()
    sys.exit()
camera=setup_camera()
for tag,p in [('wild_idle',{}),('smile_idle',{}),('wild_attack',strike),('smile_joy',hop),('intro',roar)]:
    if '--preview' in sys.argv and tag not in sys.argv: continue
    apply_pose(p)
    render(tag)
if '--preview' in sys.argv: sys.exit()
verify()
GAME=Path(os.getenv('BOSS_REFS',OUT.parent.parent/'skills_design/qa/game'))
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

