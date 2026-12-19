"""Rebuild this enemy from scratch using bpy 4.5 and Pillow.
Run with /tmp/rc311/bin/python. Use --check for export and validation only.
Add --sheet after building all five characters for the group comparison.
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

def eyes(parent,x,y,z,u,brow=ink,iris=ink,arc=ink):
    wild=part('eyes_wild',parent,(0,y,z))
    smile=part('eyes_smile',parent,(0,y,z))
    for sign in (-1,1):
        def loc(dx,dy,dz):return (sign*x+dx*u,y+dy*u,z+dz*u)
        box(wild,iris,loc(0,-.10,0),(1.02*u,.34*u,1.48*u),.065,cut=.17*u)
        box(wild,white,loc(-.15,-.28,.28),(.40*u,.075,.41*u),0)
        box(wild,brow,loc(.12*sign,-.21,.87),(1.82*u,.43*u,.47*u),.068,(0,-sign*20,0))
        path=[(-.73,-.39),(-.65,.11),(-.29,.50),(.29,.50),(.65,.11),(.73,-.39),
              (.36,-.39),(.22,-.04),(.10,.06),(-.10,.06),(-.22,-.04),(-.36,-.39)]
        prism(smile,arc,loc(0,-.12,0),[(i*u,j*u) for i,j in path],.32*u,-.036)
    return wild,smile

def mouth_pair(y,z,u,fang=False):
    for n,w,h in [(wild,1.17,.82),(smile,1.56,1.05)]:
        box(n,mouth,(0,y-.075,z),(w*u,.25,h*u),-.05,cut=.26*u)
        box(n,tongue,(0,y-.208,z-.20*h*u),(.71*w*u,.09,.42*h*u),0,cut=.12*u)
    if fang:
        for s in [-1,1]:
            prism(wild,white,(s*.35*u,y-.245,z+.24*u),[(-.15,.15),(.15,.15),(0,-.20)],.11,0)

def cheeks(parent,x,y,z,u=1,mat=blush):
    for s in [-1,1]:
        box(parent,mat,(s*x,y-.025,z),(u,.17,.46*u),-.042,cut=.11*u)

ID,TITLE,REGION,ACCENT='e20','ボイラーグマ','環境','#964325'
H,floor_z,props=.9,0,{'boiler','flame','gauge','chimney','steam'}
fur=pigment('honey','DD8032')
brown=pigment('cocoa','853B25')
cream=pigment('biscuit','FFE1A1')
pink=pigment('rose','FA8876')
copper=pigment('copper','F68A39')
brass=pigment('brass','FFCA55')
iron=pigment('enamel','126376')
dark=pigment('hearth','142E43')
fire=pigment('fire','FF3530',.32)
gold=pigment('flame','FFCB2C',.67)
vapor=pigment('steam_white','DAFAFF',.13)
body=part('bear',root,(0,0,1.41))
head=part('head',body,(0,-.57,8.21))
box(body,fur,(0,.23,5.32),(9.27,6.87,8.13),.128,cut=1.92)
box(head,fur,(0,-.66,10.27),(10.68,6.47,6.58),.128,cut=1.67)
for s,side in [(-1,'R'),(1,'L')]:
    box(head,brown,(s*4.37,-.28,12.59),(3.79,2.45,3.62),.128,cut=1.05)
    box(head,pink,(s*4.51,-1.48,12.64),(2.56,.45,2.48),.09,cut=.72)
    foot=part('paw_'+side,root,(s*2.62,.13,1.94))
    box(foot,brown,(s*2.66,-.3,1.29),(3.63,4.43,2.58),.128,cut=.78)
    box(foot,cream,(s*2.66,-2.51,1.18),(2.46,.37,1.41),.1,cut=.47)
    arm=part('arm_'+side,body,(s*4.22,-.3,6.74))
    box(arm,fur,(s*5.13,-.66,5.1),(2.71,3.74,4.68),.128,(0,-24*s,0),cut=.86)
    box(arm,brown,(s*5.72,-1,3.85),(2.87,3.34,2.69),.128,(0,-24*s,0),cut=.85)
box(head,cream,(0,-3.93,9.02),(5.14,1.52,3.04),.128,cut=.85)
box(head,ink,(0,-4.74,9.76),(1.69,.66,.97),.09,cut=.32)
wild,smile=eyes(head,2.53,-3.91,10.83,1.52,brown)
cheeks(head,3.78,-3.92,9.18,1.33,pink)
mouth_pair(-4.71,8.55,1.34)
# Enamel boiler with a brass firebox and working pressure needle.
boiler=part('boiler',body,(0,-2.97,4.68))
flame=part('flame',boiler,(0,-4.45,2.56))
needle=part('gauge',boiler,(0,-4.51,6.11))
pipe=part('chimney',body,(3,2.44,6.19))
steam=part('steam',pipe,(5.22,2.63,12.15))
def plaque(m,y,z,w,h,d,b,k):
    box(boiler,m,(0,y,z),(w,d,h),b,cut=k)
plaque(iron,-3.04,4.49,7.55,6.17,1.87,.128,1.3)
plaque(brass,-4,3.73,5.3,3.44,.55,-.08,.72)
plaque(dark,-4.23,3.73,4.69,2.86,.41,-.06,.58)
plaque(copper,-3.94,6.32,2.51,2.51,.62,.08,.73)
plaque(cream,-4.27,6.32,2.03,2.03,.29,0,.59)
box(needle,fire,(.21,-4.48,6.36),(.23,.17,1.29),0,(0,39,0))
box(needle,dark,(0,-4.58,6.11),(.43,.13,.43),0,cut=.12)
for s in [-1,1]:
    for z in (3.45,5.64):
        box(boiler,brass,(s*3.12,-3.98,z),(.42,.27,.42),0,(0,45,0))
prism(flame,fire,(0,-4.49,2.48),[(-1.33,.64),(-1.41,1.57),(-.64,1.14),(-.26,2.47),(.42,1.94),(.72,1.09),(1.28,1.76),(1.39,.6),(.79,0),(-.75,0)],.19,0)
prism(flame,gold,(0,-4.63,2.49),[(-.68,.41),(-.51,1.13),(-.18,.85),(.17,1.52),(.76,.49),(.42,0),(-.38,0)],.16,0)
# Side-mounted copper return and stepped puffs.
box(pipe,iron,(4.06,2.63,6.96),(3.61,1.63,1.67),.11)
for z,w,h,m in [(9.33,1.57,5.41,copper),(7.17,1.94,.68,brass),(11.82,2.16,.97,iron),(12.25,2.29,.43,brass),(12.51,1.42,.1,dark)]:
    box(pipe,m,(5.22,2.63,z),(w,w,h),0,cut=w*.27,axis='z')
for x,y,z,w in [(5.22,2.63,13.27,1.06),(5.9,2.71,14.57,1.75),(5.16,2.68,15.6,2.05),(4.04,2.69,15.3,1.48)]:
    box(steam,vapor,(x,y,z),(w,.92*w,w),.11,cut=.26*w)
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
    path=(OUT.parent/'.enemy4' if preview else OUT)/(ID+'_'+tag+'.png')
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

def pressure(a,h):
    return {needle:pose((0,a,0)),flame:pose(s=size(h))}
breathe={body:pose(s=size(1.023)),steam:jump(.64),**pressure(-16,.84)}
wind={body:pose(s=size(.89)),head:pose((4,0,-12)),steam:pose(s=size(.83)),**pressure(17,.64),
      'arm_L':pose((24,-28,0)),'arm_R':pose((-25,0,0))}
strike={root:jump(.42,-1.26),head:pose((8,0,7)),steam:pose((0,15,0),s=size(1.12)),
        'arm_L':pose((-79,0,-12),(.4,-1.31,0),size(1.42)),'arm_R':pose((7,44,0)),**pressure(39,1.06)}
flinch={body:pose(s=size(.9)),head:pose((-11,7,-6)),steam:pose((0,-20,0)),
        'arm_L':pose((-48,-21,0)),'arm_R':pose((-48,21,0)),**pressure(-58,.56)}
hop={root:pose((-4,-4,5),(0,0,2.17)),head:pose((0,-5,8)),steam:pose((0,12,0),s=size(.7)),
     'arm_L':pose((-12,-88,0),(.45,0,0)),'arm_R':pose((-22,59,0)),
     'paw_L':pose((-38,-17,0)),'paw_R':pose((21,12,0)),**pressure(-24,.87)}
wave={root:jump(.74),head:pose((0,7,0)),steam:pose(s=size(.93)),
      'arm_L':pose((-20,-65,0)),'arm_R':pose((-12,105,0)),**pressure(13,.94)}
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
             ('e19','アトリウムドン','計画','#08735A'),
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
    b.save(OUT.parent/'compare_enemy4.png')

hero=hero_render()
compare()
if '--sheet' in sys.argv:
    batch()
