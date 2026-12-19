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

ID='x4'
TITLE='斜線の番人シャセンガード'
REGION='法規'
ACCENT='#1C596A'
RADIUS=16.6
ring(aura,rose,RADIUS,.52,.12,.09,40)
slate=pigment('slate','254362')
steel=pigment('blued_steel','4685A2')
silver=pigment('silver','A6D8E9')
deep=pigment('visor','132339')
turquoise=pigment('enamel','08758C')
aqua=pigment('arc','47F2F3',.41)
red=pigment('mantle','CF2442')
wine=pigment('lining','861D46')
ruby=pigment('garnet','FA4142')
body=part('armor',root,(0,0,12))
head=part('helm',body,(0,-1,19))
cape=part('mantle',body,(0,5,18))
# Lamellar breastplate, flared sabatons and crimson cloak.
box(body,deep,(0,0,11),(14.57,11.4,12.34),cut=1.39)
box(body,slate,(0,-.25,9.07),(16.34,11.72,4.38),cut=1.14)
box(body,gold,(0,-.35,10.42),(16.68,12.03,1.15))
box(body,steel,(0,-.31,14.82),(18.5,12.41,8.65),cut=2)
prism(body,slate,(0,-6.35,14.21),[(-8,3.13),(8,3.13),(8,1.49),(2.3,-2.69),(-2.3,-2.69),(-8,1.49)],1.33,.15)
for s in (-1,1):
    box(body,silver,(s*4.42,-7.09,14.21),(7.65,.83,1.55),.12,(0,-s*31,0))
    box(body,slate,(s*4.47,0,5.12),(6.17,7.67,6.65),cut=.91)
    box(body,steel,(s*4.71,-1.09,2.71),(7.34,10.06,5.39),cut=.93)
    box(body,deep,(s*4.71,-1.13,.81),(7.47,10.22,1.59),cut=.41)
    box(body,silver,(s*4.71,-5.4,3.12),(6.72,3.07,3.18),cut=.78)
    for i in (-1,1):
        patch(body,slate,(s*4.71+1.5*i,-6.99,2.78),.41,2.36)
box(body,gold,(0,-7.54,13.07),(3.91,1.46,3.91),.12,(0,45,0))
box(body,ruby,(0,-8.32,13.07),(2.51,.86,2.51),.1,(0,45,0))
# The folded lower edge fans out behind the shield.
for i in range(-2,3):
    x=4.81*i
    y=7.83-.68*abs(i)
    box(cape,red if i%2==0 else wine,(x,y,11.42),(5.51,2.01,16.44),.12,(19,-i*6,0))
    box(cape,gold,(x+i*.73,y+2.45,4.51),(5.56,2.15,1.12),0,(19,-i*6,0))
# A sequence of roof setbacks on the helm and both pauldrons.
box(head,slate,(0,-1.26,21.66),(18.05,12.28,11.64),cut=1.82)
box(head,deep,(0,-7.46,21.55),(16,1.71,8.61),cut=1.71)
box(head,steel,(0,-.75,25.95),(18.78,14.83,2.36),cut=.55)
box(head,steel,(0,-.25,27.83),(15.43,12.16,2.01),cut=.44)
box(head,steel,(0,.37,29.34),(11.87,9.48,1.43),cut=.33)
for s in (-1,1):
    box(head,steel,(s*8.07,-5.55,20.53),(2.81,6.18,7.28),cut=.81)
    box(head,silver,(s*9.41,-4.47,21.22),(1.22,4.66,4.18),.12,cut=.48)
    box(head,gold,(s*9.99,-4.51,21.28),(.6,2.36,2.36),-.08,(45,0,0))
    patch(head,blush,(s*5.94,-8.38,19.93),1.75,.79)
wild,smile=eyes(head,3.63,-8.45,22.14,1.09,light,aqua,None,aqua)
jaw=grin(head,-8.57,18.89,.89)
box(head,silver,(0,-7.34,16.47),(9.52,3.09,2.56),cut=.84)
# Gold, stair-cut crest. The battlement repeats the profile of the shield.
box(head,gold,(0,-1,29.86),(10.03,8.19,1.29))
for i in (-1,0,1):
    box(head,gold,(i*4,-3.31,30.66),(2.01,3.11,2.68))
prism(head,gold,(0,-7.49,26.94),[(-6.34,1.87),(-3.14,1.87),(0,.26),(3.14,1.87),(6.34,1.87),(6.34,.39),(0,-2.41),(-6.34,.39)],2.18,.14)
box(head,ruby,(0,-8.68,26.27),(2.17,1,2.17),.12,(0,45,0))
left,right='arm_L','arm_R'
for s,n in [(1,left),(-1,right)]:
    part(n,body,(s*8.43,0,17.1))
    box(n,deep,(s*10.52,-.33,14.84),(5.61,7.82,8.16),cut=1.01)
    for j in range(3):
        box(n,(slate,steel,silver)[j],(s*(11.68-.77*j),-.17,16.65+j*1.68),
            (9.51-j*1.61,11.18-1.55*j,2.49),cut=.56)
    box(n,gold,(s*11.57,-.17,15.49),(9.68,11.35,1.04),-.12)
    box(n,slate,(s*11.84,-2.45,11.66),(6.89,9.54,5.96),cut=.84)
    box(n,steel,(s*11.84,-4.14,8.63),(6.19,7.48,5.16),cut=1.12)
    if s<0:
        for i in range(3):
            box(n,silver,(s*11.75+1.96*(i-1),-7.66,8.59),(1.87,2.87,4.22),-.23)
        box(n,steel,(-9.2,-7.46,9.89),(2.36,3.61,2.8),cut=.57)
# Cant the shield toward the street. A stepped skyline sits below the diagonal.
shield=part('slope_shield',left,(14.2,-4.8,9.3))
turn=(0,0,63)
shield_center=Vector((18.2,-5.9,10.05))
grip=shield_center+angle(turn)@Vector((0,2.45,-.4))
box(shield,deep,grip,(4.46,3.04,4.11),.11,turn,cut=.66)
def plate(m,d,poly,b=0):
    p=shield_center+angle(turn)@Vector((0,d,0))
    prism(shield,m,p,poly,.52 if d else 2,b,turn)
outline=[(-6.32,10.28),(6.32,2.43),(6.32,-5.72),(0,-9.13),(-6.32,-5.72)]
plate(gold,0,outline,.17)
plate(turquoise,-1,[(-5.31,8.43),(5.31,1.84),(5.31,-5.06),(0,-7.91),(-5.31,-5.06)],.09)
plate(deep,-1.3,[(-5.27,7.83),(5.27,1.28),(5.27,-.45),(-5.27,6.1)])
for i in range(-2,3):
    x=i*2.21
    z=3.69-.62*x
    plate(light,-1.51,[(x-.68,z+.67),(x+.68,z-.17),(x+.68,z-.67),(x-.68,z+.17)])
plate(silver,-1.38,[(-3.69,4),(-1.48,4),(-1.48,2.01),(.85,2.01),(.85,.09),(3.31,.09),(3.31,-2.57),(-3.69,-2.57)])
plate(gold,-1.48,[(-4.31,-2.44),(4.31,-2.44),(4.31,-3.34),(-4.31,-3.34)])
plate(light,-1.48,[(0,-4),(-1.41,-5.36),(0,-6.72),(1.41,-5.36)])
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

breathe={head:jump(.32),cape:pose((5,0,0)),**spread(4,1)}
wind={body:pose((4,0,-7),(0,.52,.48),size(.93)),head:pose((6,0,0)),right:pose((-15,8,0))}
roar={body:pose((-6,0,3),(0,0,1.25)),head:pose((-4,0,5)),jaw:pose(s=(1.14,1,1.32)),cape:pose((15,0,0)),**spread(63,7,1.89),shield:pose((0,45,0))}
strike={body:pose((9,-4,5),(0,-2,1.88)),head:pose((-4,0,10)),left:pose((-32,-15,-4),(1.7,-3,-1.3)),shield:pose((29,12,3)),right:pose((6,24,0)),cape:pose((16,0,0))}
flinch={body:pose((-12,5,0),(0,1.72,2.28)),head:pose((-7,6,2)),**spread(24,-4)}
hop={body:pose((-3,3,2),(0,0,3.44)),right:pose((-12,108,0),(-2,-2,1)),left:pose((-3,-11,0)),head:pose((-2,-8,6)),cape:pose((7,0,0))}
wave={**hop,body:jump(2.73),right:pose((-12,75,0),(-1.68,-1,0)),head:pose((0,4,0))}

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


# Optional set comparison. The spans are each Cycles camera's ortho_scale
# in metres for wild_idle and smile_joy, respectively.
def compare_group():
    from PIL import Image,ImageFont,ImageDraw
    lineup=[
        ('x2','日影の大入道ヒカゲダイダラ','#573395','計画',2.000,2.729443,2.954342),
        ('b2','雷鳴のデンキング','#126887','環境設備',1.635,2.552304,2.750785),
        ('x3','結露の女王ケツロクィーン','#A13477','環境設備',2.002,2.713538,2.772161),
        ('x4',TITLE,ACCENT,REGION,2.000,scales['wild_idle'],scales['smile_joy'])]
    jp=next(p for p in ['/mnt/c/Windows/Fonts/meiryob.ttc','/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf'] if Path(p).exists())
    im=Image.new('RGBA',(2120,1152),'#F6F7FB')
    pen=ImageDraw.Draw(im)
    dark,gray,line='#202439','#606779','#D1D7E3'
    def text(x,y,t,sz,c,anchor='mm'):
        pen.text((x,y),t,font=ImageFont.truetype(jp,sz),fill=c,anchor=anchor)
    def place(a,x,y,span):
        factor=164*span/a.width
        a=a.crop(a.getchannel('A').point(lambda x: 255 if x>4 else 0).getbbox())
        a=a.resize((round(a.width*factor),round(a.height*factor)),Image.Resampling.LANCZOS)
        im.alpha_composite(a,(x-a.width//2,y-a.height))
    pen.rectangle((0,0,267,1152),fill='#E9EDF6')
    text(134,59,'BOSS A',40,dark)
    text(134,110,'ボス比較',24,gray)
    hero,hs=hero_render()
    place(hero,134,622,hs)
    text(134,676,'主人公',26,dark)
    text(134,716,'1.00 m',22,gray)
    pen.line((1194,31,1194,1120),fill=line,width=2)
    pen.line((306,575,2082,575),fill=line,width=2)
    for i,(id,title,color,region,height,span1,span2) in enumerate(lineup):
        x,y=268+926*(i%2),576*(i//2)
        pen.rounded_rectangle((x+34,y+26,x+118,y+78),radius=10,fill=color)
        text(x+76,y+52,id.upper(),28,'white')
        text(x+136,y+53,title,30,dark,'lm')
        # Leave clearance above the jumping giant's sun rays at the common scale.
        info_y=y+(29 if id=='x2' else 53)
        text(x+889,info_y,region+'   /   '+format(height,'.3f')+' m',21,gray,'rm')
        for k,(tag,span,label) in enumerate([('wild_idle',span1,'怒り'),('smile_joy',span2,'笑顔')]):
            a=Image.open(OUT.parent/id/(id+'_'+tag+'.png')).convert('RGBA')
            pos=x+237+452*k
            place(a,pos,y+486,span)
            text(pos,y+528,label,24,color)
    im.convert('RGB').save(OUT.parent/'compare_bossA_v2.png')

if '--group' in sys.argv:
    compare_group()
