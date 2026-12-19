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

def grin(parent,y,z,u=1,teeth=False):
    jaw=part('jaw',parent,(0,y,z))
    box(jaw,mouth,(0,y-.14,z),(4.3*u,.54,2.82*u),-.12,cut=.81*u)
    box(jaw,tongue,(0,y-.43,z-.67*u),(2.89*u,.22,1.16*u),-.07,cut=.39*u)
    if teeth:
        for s in (-1,1):
            prism(jaw,white,(1.21*s*u,y-.45,z+.85*u),[(-.46,.55),(.46,.55),(.29,-.41),(0,-.69),(-.29,-.41)],.42,-.07)
    return jaw

ID='b4'
TITLE='鉄骨魔人テッコツマジン'
REGION='構造'
ACCENT='#B3292B'
RADIUS=14.75
ring(aura,rose,RADIUS,.48,.12,.09,40)
red=pigment('vermilion','EC3A29')
brick=pigment('lacquer','AA1931')
navy=pigment('iron','293255')
steel=pigment('steel','506691')
edge=pigment('mill_edge','9FBADA')
ivory=pigment('ivory','FFF2BB')
aqua=pigment('jade','11CCB2')
jade=pigment('haori','087D82')
body=part('frame',root,(0,0,8))
head=part('oni',body,(0,-2,13))
cape=part('haori',body,(0,4,15))
# A folded festival coat behind the girders.
prism(cape,jade,(0,6,9),[(-8,7),(8,7),(12,-5),(8,-5),(8,-6),(-8,-6),(-8,-5),(-12,-5)],1.55,.12,(19,0,0))
box(cape,aqua,(0,7.8,3.8),(16.1,1.8,1.12),.1,(19,0,0))
box(body,navy,(0,.1,8.7),(13,8.2,10.5),cut=1.45)
box(body,red,(0,-1,10.6),(13.8,8.3,6.5),cut=1.1)
box(body,gold,(0,-.24,6.8),(13.74,8.95,2.74),cut=.37)
for s in (-1,1):
    for x in (3.35,5.56):
        prism(body,ink,(s*x,-4.78,6.9),[(-.83,1.26),(.78,1.26),(.57*s,-.97)],.18,0)
disk(body,navy,(0,-4.97,6.85),2.14,.99,6)
disk(body,light,(0,-5.47,6.85),1.49,.53,6)
# Wide head, bolt heads over warm porcelain washers.
box(head,brick,(0,-.52,15.9),(15.68,9.75,10.24),.18,cut=1.75)
box(head,red,(0,-3.64,15.3),(15.56,8.85,10.68),.19,cut=1.68)
wild=part('eyes_wild',head,(0,-8,15.85))
smile=part('eyes_smile',head,(0,-8,15.85))
jaw=grin(head,-8.05,12.02,1.24)
for s,side in [(-1,'R'),(1,'L')]:
    x=s*3.74
    disk(head,navy,(x,-8.11,15.89),3.04,.8,6,.12)
    disk(head,ivory,(x,-8.56,15.89),2.57,.46,6,-.09)
    disk(wild,ink,(x-s*.18,-8.94,15.88),1.81,.56,6,.13)
    patch(wild,white,(x-s*.18-.44,-9.27,16.24),1,1)
    box(wild,ink,(x+s*.02,-8.82,18.05),(6.14,1.49,1.38),.15,(0,-s*19,0))
    prism(smile,ink,(x,-8.96,15.86),[(-1.86,-.97),(-1.62,.38),(-.72,1.21),(.72,1.21),(1.62,.38),(1.86,-.97),(.82,-.97),(.54,-.06),(0,.27),(-.54,-.06),(-.82,-.97)],.5,0)
    box(head,blush,(s*5.92,-8.19,12.77),(2.21,.41,.81),-.1)
    prism(head,ivory,(s*2.94,-8.68,11.54),[(-.69,-1),(.69,-1),(.48,1.24),(s*.18,1.68),(-.48,1.24)],1.12,.11)
    # Open triangular truss horns with diagonal braces and a through bolt.
    def brace(a,b,w,m):
        dx,dz=b[0]-a[0],b[1]-a[1]
        box(head,m,(s*(a[0]+b[0])/2,-2,(a[1]+b[1])/2),(w,2.13 if m==navy else 1.94,math.hypot(dx,dz)+.38),-.085,(0,s*math.degrees(math.atan2(dx,dz)),0))
    for a,b in [((3.85,20),(10.53,25.28)),((8.32,19.33),(10.53,25.28)),((4,20),(8.32,19.54))]:
        brace(a,b,1.06,gold)
    brace((5.06,19.9),(9.48,22.61),.72,navy)
    brace((7.16,22.6),(8.08,19.75),.72,navy)
    disk(head,navy,(s*8.1,-3.15,19.75),1.08,.68,6)
    disk(head,edge,(s*8.1,-3.54,19.75),.62,.29,6,0)
    # Extruded H-section flanges, web and exposed fasteners.
    h=[(-3.2,-2.8),(-1.91,-2.8),(-1.91,-.62),(1.91,-.62),(1.91,-2.8),(3.2,-2.8),(3.2,2.8),(1.91,2.8),(1.91,.62),(-1.91,.62),(-1.91,2.8),(-3.2,2.8)]
    prism(body,steel,(s*10.59,.42,14.29),h,10.9,.128)
    prism(body,edge,(s*10.59,-5.04,14.29),h,.32,-.06)
    for y in (-3,2.86):
        disk(body,navy,(s*13.89,y,14.29),1.11,.56,6,-.09,(0,0,s*90))
    box(body,red,(s*4.06,0,3.47),(5.12,6.04,5.28),cut=.74)
    box(body,steel,(s*4.06,-1.2,1.56),(5.7,8,3.12),cut=.53)
    for i in (-1,0,1):
        box(body,edge,(s*4.06+1.64*i,-5.12,1.07),(1.52,1.29,2.06),-.12)
    arm=part('fist_'+side,body,(s*10.29,-.66,11.9))
    box(arm,red,(s*10.29,-.66,9.69),(4.58,5.12,6.26),cut=.75)
    box(arm,navy,(s*10.29,-1.64,8.26),(5.87,6.26,2.3),cut=.61,axis='z')
    box(arm,gold,(s*10.29,-1.64,7.43),(6,6.45,.82),-.09,cut=.6,axis='z')
    disk(arm,steel,(s*13.21,-1.61,8.43),.88,.43,6,.08,(0,0,s*90))
    disk(arm,edge,(s*13.45,-1.61,8.43),.51,.21,6,0,(0,0,s*90))
    box(arm,brick,(s*10.29,-2.45,5.55),(5.02,5.4,4.67),cut=.63)
    for i in (-1,0,1):
        box(arm,red,(s*10.29+1.75*i,-4.99,5.75),(1.74,2.44,3.56),-.14,cut=.32)
    box(arm,red,(s*8,-4.4,6.16),(2,2.62,2.76),-.13,cut=.43)
box(head,gold,(0,-4.5,20.62),(8.14,5.47,1.44),cut=.34)
prism(head,gold,(0,-6.26,21.4),[(-3.81,-.68),(-4.1,2.45),(-1.9,1.1),(0,3.62),(1.9,1.1),(4.1,2.45),(3.81,-.68)],2.39,.128)
box(head,aqua,(0,-7.55,22.13),(1.8,.67,1.8),.1,(0,45,0))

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


left,right='fist_L','fist_R'
breathe={head:jump(.38),cape:pose((5,0,0)),**spread(7,3)}
wind={body:pose((5,0,-8),(0,.6,.28),size(.91)),head:pose((5,0,0)),left:pose((29,-9,0))}
roar={body:pose((-6,0,3),(0,0,1)),head:pose((-6,0,4)),jaw:pose(s=(1.11,1,1.31)),cape:pose((18,0,0)),**spread(73,9,1.2)}
strike={body:pose((7,0,-12),(0,-2,1.14)),head:pose((-4,0,18)),left:pose((-69,-5,7),(1.6,-2,-.64)),right:pose((12,23,0)),cape:pose((23,0,0))}
flinch={body:pose((-13,5,0),(0,1.72,2.28)),head:pose((-7,6,2)),**spread(24,-4)}
hop={body:pose((-3,3,3),(0,0,3.44)),left:pose((-23,-111,-4),(2,-2,.23)),right:pose((-8,32,0)),head:pose((-2,-8,6)),cape:pose((10,0,0))}
wave={**hop,body:jump(2.73),left:pose((-15,-74,0),(1.65,-1,0)),head:pose((0,4,0))}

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



