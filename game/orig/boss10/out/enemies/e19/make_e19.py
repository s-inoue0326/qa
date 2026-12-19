"""Rebuild this enemy from scratch using bpy 4.5 and Pillow.
Run with /tmp/rc311/bin/python. Use --check for export and validation only.
Add --sheet to build compare_enemy4_v2.png from the five sets of PNGs.
"""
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
ink=pigment('ink','2A1932')
white=pigment('glint','FFFEFA',.22)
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
            for poly in data.polygons: poly.use_smooth=True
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
# Positions, pivots and dimensions in 1/16 m blocks. Rotation angles in degrees.
def octagon(x,y,w,d,c,z):
    a,b=w/2,d/2
    return [(x+i,y+j,z) for i,j in [(-a+c,-b),(a-c,-b),(a,-b+c),(a,b-c),
                                    (a-c,b),(-a+c,b),(-a,b-c),(-a,-b+c)]]

def form(n,m,rows):
    """Stack horizontal octagons (height, width, depth, corner cut, center Y, center X)."""
    loops=[]
    for z,w,d,k,y,*x in rows:
        loops.append(octagon(x[0] if x else 0,y,w,d,k,z))
    sweep(n,m,loops)

def drum(n,m,z,w,d,h,k,b=.128,y=0):
    box(n,m,(0,y,z),(w,d,h),b,cut=k,axis='z')

def eyes(parent):
    # Wide octagonal eyes, two highlights, short tilted brows and low smile arcs.
    y=-7.84
    z=11.93
    wild=part('eyes_wild',parent,(0,y,z))
    smile=part('eyes_smile',parent,(0,y,z))
    for sign in (-1,1):
        x=sign*2.03
        box(wild,ink,(x,y-.12,z),(2.12,.43,2.25),.085,cut=.61)
        box(wild,white,(x-.31,y-.36,z+.37),(.64,.09,.64),0,cut=.14)
        box(wild,honey,(x+.36,y-.36,z-.53),(.46,.09,.31),0)
        box(wild,cocoa,(x-.12*sign,y-.17,z+1.35),(1.64,.40,.39),.074,(0,-sign*15,0))
        arc=[(-1.1,-.33),(-.98,.17),(-.49,.58),(.49,.58),(.98,.17),(1.1,-.33),
             (.61,-.33),(.48,-.10),(.26,.08),(-.26,.08),(-.48,-.10),(-.61,-.33)]
        prism(smile,ink,(x,y-.12,z-.09),arc,.36,-.045)
    return wild,smile

def mouth_pair(y,z):
    box(wild,mouth,(0,y,z),(1.38,.25,1.04),-.05,cut=.38)
    box(wild,tongue,(0,y-.13,z-.22),(.83,.09,.36),0,cut=.11)
    # A wide, upturned smile without teeth.
    prism(smile,mouth,(0,y,z),[(-1.38,.53),(1.38,.53),(1.19,-.18),
                              (.64,-.72),(-.64,-.72),(-1.19,-.18)],.25,-.05)
    box(smile,tongue,(0,y-.13,z-.29),(1.59,.09,.52),0,cut=.18)

def cheeks(parent,x,y,z,u=1,mat=blush):
    for s in [-1,1]:
        box(parent,mat,(s*x,y-.025,z),(u,.17,.46*u),-.042,cut=.11*u)

ID,TITLE,REGION,ACCENT='e19','アトリウムドン','計画','#B45225'
H,floor_z,props=.9,0,{'skylight'}
clay=pigment('terracotta','D76338')
sand=pigment('sandstone','F59955')
buff=pigment('sand','FFCC87')
sun=pigment('dorsal','AC452A')
cream=pigment('vanilla','FFE6B4')
cocoa=pigment('brows','833127')
honey=pigment('honey','FFB558',.10)
sill=pigment('mullions','1B4867')
glass=pigment('glass','1AC4F9',.07,.18)
pale=pigment('skylight_blue','73ECFF',.06,.18)
trim=pigment('silver','C4E9F2')
body=part('dino',root,(0,0,2.53))
neck=part('neck',body,(0,-3.26,5.23))
head=part('head',neck,(0,-4.31,9.26))
tail=part('tail',body,(0,4.1,4.14))
roof=part('skylight',body,(0,1.77,7.16))
box(body,clay,(0,.42,4.95),(9.41,11.42,5.41),.128,cut=1.95,axis='z')
box(body,cream,(0,.04,2.8),(7.34,10.3,1.74),.128,cut=1.39,axis='z')
for s,side in [(-1,'R'),(1,'L')]:
    for end,y in [('fore',-3.06),('hind',3.53)]:
        x=3.48*s
        leg=part(end+'_'+side,root,(x,y,3.62))
        box(leg,sand,(x,y,2.26),(3.23,3.46,4.52),.128,cut=.64,axis='z')
        for k in [-1,1]:
            box(leg,cream,(x+k*.71,y-1.64,.54),(1.14,.75,1.08),0,cut=.26)
    for j in range(3):
        box(body,buff,(s*4.67,-1.54+1.97*j,5.74),(.24,1.07,1.07),0,(45,0,0))
# Tapered upturned tail and two russet scutes.
def section(y,z,r):
    return [(x+max(0,y-5)*.48,y,z+b) for x,b,_ in octagon(0,0,2*r,1.84*r,.51*r,0)]
sweep(tail,clay,[section(y,z,r) for y,z,r in [(4.12,4.21,2.2),(6.84,4.22,1.74),
       (8.86,4.78,1.38),(10.61,5.84,1.09),(12.14,8.35,.79),(12.6,9.5,.37)]])
for y,z in [(7.4,6.22),(9.57,6.88)]:
    box(tail,sun,(max(0,y-5)*.48,y,z),(1.22,1.52,1.88),.09,(32,0,0),cut=.35)
form(neck,sand,[(3,5.74,4.53,.93,-3.24),(6.5,5.5,4.18,1,-3.81),(9.68,5.88,4.7,1.09,-4.43)])
for j in range(3):
    box(neck,cream,(0,-5.61-.21*j,4.48+1.42*j),(3.68,.67,1.49),.112,(8,0,0),cut=.36)
box(head,sand,(0,-4.96,11.27),(8.54,5.74,6.26),.128,cut=1.36)
box(head,buff,(0,-7.78,9.27),(7.91,2.99,2.71),.128,cut=.94)
box(head,cream,(0,-7.55,8.18),(7.31,3.29,1.33),.11,cut=.53)
wild,smile=eyes(head)
cheeks(head,2.61,-9.28,9.66,1.49)
mouth_pair(-9.33,9.21)
for s in [-1,1]:
    for j in range(2):
        box(head,clay,(s*4.25,-5.45+1.64*j,11.98-j*.5),(.27,1.06,1.06),0,(45,0,0))
# Blue panes on a gable, pale reflection strokes, continuous ridge and eaves.
prism(roof,glass,(0,1.97,7.31),[(-4.67,0),(4.67,0),(4.67,1.87),(0,4.58),(-4.67,1.87)],8.42,.1)
for z,w in [(7.47,9.79),(9.13,9.73),(11.93,.68)]:
    box(roof,sill,(0,1.97,z),(w,8.89,.44),0)
for s in [-1,1]:
    for j in range(3):
        y=-.85+j*2.82
        box(roof,pale if j%2==0 else glass,(s*2.35,y,10.54),(5.41,2.74,.18),0,(0,30*s,0))
        for k in [0,1]:
            box(roof,white,(s*(2.08+.78*k),y+.24,10.86-.45*k),(.31-.16*k,1.86,.043),0,(0,30*s,0))
    for j in range(4):
        y=-2.26+j*2.82
        box(roof,trim,(s*2.36,y,10.61),(5.6,.27,.36),0,(0,30*s,0))
        box(roof,sill,(s*4.67,y,8.34),(.38,.32,1.67),0)
objects=build()
rest={n:o.location.copy() for n,o in objects.items()}
print('TOTAL',sum(len(o.data.loop_triangles) for o in objects.values() if o.data))
def setup_camera():
    scene.render.engine='CYCLES'
    scene.render.threads_mode="FIXED"
    scene.render.threads=8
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

def frame(cam):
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
    cam.location=rot@center+axis*6
    cam.data.type='ORTHO'
    cam.data.ortho_scale=scale
    return scale
def photo(tag,p):
    from PIL import Image, PngImagePlugin
    apply_pose(p)
    objects[wild].hide_render=tag.startswith('smile')
    objects[smile].hide_render=not tag.startswith('smile')
    scale=frame(camera)
    preview='--preview' in sys.argv
    size=320 if preview else 512
    if preview: scene.cycles.samples=4
    scene.render.resolution_x=scene.render.resolution_y=size
    path=(OUT/'.preview' if preview else OUT)/(ID+'_'+tag+'.png')
    path.parent.mkdir(exist_ok=True)
    scene.render.filepath=str(path)
    bpy.ops.render.render(write_still=True)
    # Store the orthographic field width and projected floor to lay out the scale comparison.
    floor=0.5+(camera.rotation_euler.to_matrix().transposed()@camera.location).y/scale
    info=PngImagePlugin.PngInfo()
    info.add_text('field_m',str(scale))
    info.add_text('ground_y',str(floor))
    with Image.open(path) as src:
        image=src.convert('RGBA')
    assert image.getchannel('A').getextrema()==(0,255)
    assert all(0<v<size for v in image.getchannel('A').getbbox())
    image.save(path,pnginfo=info)

# Each timeline holds sparse poses in blocks/degrees. Unspecified parts are at rest.
I=(0,0,0)
S=(1,1,1)
def pose(r=I,t=I,s=S):
    return (Vector(t)*U,angle(r).to_quaternion(),Vector(s))
def size(x):
    return (1,1,x)
def jump(z,y=0):
    return pose(t=(0,y,z))
# Animation

def trot(a):
    return {'fore_L':pose((a,0,0)),'fore_R':pose((-a,0,0)),
            'hind_L':pose((-a,0,0)),'hind_R':pose((a,0,0))}
breathe={neck:pose((-3,0,0)),tail:pose((4,0,8)),body:pose(s=size(1.025))}
wind={neck:pose((-10,0,-5),s=size(.91)),tail:pose((-14,0,-18)),head:pose((-7,0,0))}
strike={root:jump(.9,-2.31),neck:pose((34,0,9),s=size(1.17)),head:pose((-18,0,0)),
        tail:pose((12,0,-11)),**trot(23)}
flinch={neck:pose((-14,8,0)),head:pose((-6,0,-11)),body:pose(t=(0,.39,0),s=size(.92)),tail:pose((-17,0,-11))}
hop={root:pose((-5,0,4),(0,0,2.18)),neck:pose((-3,-6,4)),head:pose((4,-6,8)),
     tail:pose((17,0,-9)),**trot(-36)}
wave={root:jump(.78),tail:pose((1,0,11)),neck:pose((7,4,0)),**trot(17)}
clips={
    'idle':[(0,{}),(.75,breathe),(1.5,{})],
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

# Attach exactly four clips to the rigid part hierarchy without baking 30 keys/s.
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
def verify():
    path=OUT/(ID+'.glb')
    data=path.read_bytes()
    g=json.loads(data[20:20+struct.unpack_from('<I',data,12)[0]])
    assert len(data)<=150000 and not g.get('textures')
    assert [a['name'] for a in g['animations']]==['idle','attack','hit','joy']
    assert {'eyes_wild','eyes_smile'}<={m['name'] for m in g['meshes']}==set(parts)-{'root'}
    triangles=sum(g['accessors'][p['indices']]['count']//3 for m in g['meshes'] for p in m['primitives'])
    assert triangles<=2500,triangles
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.render.fps=100
    bpy.ops.import_scene.gltf(filepath=str(path))
    meshes=[o for o in sc.objects if o.type=='MESH']
    assert set(bpy.data.actions.keys())==set(clips)
    assert {o.data.name for o in meshes}=={o.name for o in meshes}==set(parts)-{'root'}
    assert sum(len(o.data.loop_triangles) for o in meshes)==triangles
    for item in [*sc.objects,*bpy.data.meshes,*bpy.data.materials]:
        assert not any(w in item.name.lower() for w in ('aura','mantle','cape','crown','cloak'))
    sc.frame_set(0)
    zs=[(o.matrix_world@v.co).z for o in meshes for v in o.data.vertices]
    print('REIMPORT',ID,len(data),'bytes',triangles,'triangles',min(zs),max(zs),sorted(o.name for o in meshes))
    body_z=[(o.matrix_world@v.co).z for o in meshes if o.name not in props for v in o.data.vertices]
    print('HEIGHT body / overall / ground',max(body_z)-min(body_z),max(zs)-min(zs),min(zs))
    assert abs(max(body_z)-min(body_z)-H)<1e-5
    assert abs(min(zs)-floor_z*U)<1e-5 and max(zs)-min(zs)<=1.25*H+1e-5
    assert all(0<a.frame_range.y<=150.001 for a in bpy.data.actions)
    initial={o.name:o.matrix_basis.copy() for o in sc.objects}
    for o in sc.objects:
        if o.animation_data:
            o.animation_data.action=None
            o.animation_data.use_nla=False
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
        for f in range(round(a.frame_range.y)+1):
            sc.frame_set(f)
            zs=[(o.matrix_world@v.co).z for o in meshes for v in o.data.vertices]
            low,high=min(low,min(zs)),max(high,max(zs))
        print('CHECK',a.name,round(a.frame_range.y/100,2),'s',len(a.slots),'slots',round(low,5),round(high,5))
        assert low >= -.0001 and high<=1.25*H+.0001

apply_pose({})
if '--preview' not in sys.argv: export()
if '--check' in sys.argv:
    verify()
    sys.exit()
camera=setup_camera()
for tag,p in [('wild_idle',{}),('wild_attack',strike),('smile_idle',{}),('smile_joy',hop)]:
    if '--preview' in sys.argv and tag not in sys.argv:continue
    photo(tag,p)
if '--preview' in sys.argv: sys.exit()
verify()

# Use the actual orthographic width for every picture, including mid-jump frames.
from PIL import Image,ImageDraw,ImageFont
GAME=Path(os.getenv('BOSS_REFS',OUT.parent.parent/'skills_design/qa/game'))
FONT=next(p for p in ['/mnt/c/Windows/Fonts/meiryob.ttc','/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf'] if Path(p).exists())
DARK,GRAY,LINE='#202439','#626A80','#D4DBE7'

def hero_render():
    global scene,objects
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=str(GAME/'hero/hero.glb'))
    scene.frame_set(0)
    cam=setup_camera()
    dg=bpy.context.evaluated_depsgraph_get()
    for o in scene.objects:
        if o.type=='MESH': o.hide_render=o.name not in {'Blocks','Mesh_1'}
    objects={o.name:o.evaluated_get(dg) for o in scene.objects if o.type=='MESH' and not o.hide_render}
    scale=frame(cam)
    ground=0.5+(cam.rotation_euler.to_matrix().transposed()@cam.location).y/scale
    scene.render.resolution_x=scene.render.resolution_y=512
    tmp=OUT/('.hero_'+ID+'.png')
    scene.render.filepath=str(tmp)
    bpy.ops.render.render(write_still=True)
    with Image.open(tmp) as a: hero=a.convert('RGBA')
    tmp.unlink()
    return hero,scale,ground

def card(id,tag):
    with Image.open(OUT.parent/id/(id+'_'+tag+'.png')) as src:
        return src.convert('RGBA'),float(src.info['field_m']),float(src.info['ground_y'])

class Board:
    def __init__(self,w,h,ppm):
        self.ppm=ppm
        self.im=Image.new('RGBA',(w,h),'#F6F8FC')
        self.pen=ImageDraw.Draw(self.im)

    def text(self,x,y,t,sz,c=DARK,anchor='mm'):
        self.pen.text((x,y),t,font=ImageFont.truetype(FONT,sz),fill=c,anchor=anchor)

    def badge(self,x,y,id,c):
        self.pen.rounded_rectangle((x-42,y-23,x+42,y+23),radius=10,fill=c)
        self.text(x,y,id.upper(),24,'white')

    def show(self,photo,x,y):
        a,w,floor=photo
        size=round(w*self.ppm)
        a=a.resize((size,size),Image.Resampling.LANCZOS)
        self.im.alpha_composite(a,(x-size//2,y-round(size*floor)))

    def save(self,path):
        self.im.convert('RGB').save(path)

def compare():
    b=Board(2770,835,430)
    b.badge(88,57,ID,ACCENT)
    b.text(154,59,TITLE,37,DARK,'lm')
    b.text(2724,59,REGION+'     /     '+('S' if H==.75 else 'M')+f' 段     /     体高 {H:.2f} m',25,GRAY,'rm')
    b.pen.line((44,110,2726,110),fill=LINE,width=2)
    b.pen.line((418,146,418,790),fill=LINE,width=2)
    b.show(hero,212,682)
    b.text(212,785,'主人公   1.00 m',26)
    for i,(tag,label) in enumerate([('wild_idle','怒り・待機'),('wild_attack','怒り・攻撃'),
                                    ('smile_idle','笑顔・待機'),('smile_joy','笑顔・仲直り')]):
        x=710+i*585
        b.show(card(ID,tag),x,682)
        b.text(x,785,label,26,ACCENT)
    b.save(OUT/('compare_'+ID+'.png'))

def batch():
    columns=[('e16','アシバザル','施工','#AC491C'),
             ('e17','ミキサッコ','施工','#5645A8'),
             ('e18','シャッケイ','計画','#B33E78'),
             ('e19','アトリウムドン','計画','#B45225'),
             ('e20','ボイラーグマ','環境','#964325')]
    b=Board(3200,1500,403)
    b.text(48,57,'ENEMY 4',37,DARK,'lm')
    b.text(303,57,'ふつうの敵',30,GRAY,'lm')
    b.text(3154,57,'体高　 S 段  0.75 m　 /　 M 段  0.90 m　 /　 共通縮尺',25,GRAY,'rm')
    b.pen.line((44,109,3156,109),fill=LINE,width=2)
    b.show(hero,204,967)
    b.text(204,1050,'主人公',30)
    b.text(204,1098,'1.00 m',25,GRAY)
    b.pen.line((399,818,3156,818),fill=LINE,width=2)
    for i,(id,title,region,c) in enumerate(columns):
        x=675+i*552
        b.pen.line((x-276,145,x-276,1454),fill=LINE,width=2)
        b.badge(x-193,176,id,c)
        b.text(x-130,176,title,28,DARK,'lm')
        b.text(x+233,176,region+('   S' if i<3 else '   M'),21,GRAY,'rm')
        b.show(card(id,'wild_idle'),x,668)
        b.show(card(id,'smile_joy'),x,1320)
        b.text(x,773,'怒り・待機',24,c)
        b.text(x,1430,'笑顔・仲直り',24,c)
    b.save(OUT.parent/'compare_enemy4_v2.png')

hero=hero_render()
compare()
if '--sheet' in sys.argv:
    batch()
