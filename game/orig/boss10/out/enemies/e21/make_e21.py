"""Rebuild this enemy from scratch using bpy 4.5 and Pillow.
Run with /tmp/rc311/bin/python. Use --check for export and validation only.
Use --sheet to build the group after all five characters. Use --sheet-only to lay out existing PNGs.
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


def beam(n,m,start,end,w,d,b=.108):
    # Rectangular bar with its long axis along the two endpoints.
    a,v=Vector(start),Vector(end)-Vector(start)
    rot=tuple(math.degrees(t) for t in v.to_track_quat('Z','Y').to_euler())
    box(n,m,a+v*.5,(w,d,v.length),b,rot)

sides=[(-1,'R'),(1,'L')]
props=set()
ID,TITLE,REGION,ACCENT=('e21', 'ハンキョウガラス', '環境', '#5935A4')
HEIGHT=0.9
# Crow tengu. Each wing carries three expanding sound fronts.
night=pigment('raven','202044')
violet=pigment('flight','483784')
lilac=pigment('quill','8C76E8')
red=pigment('lacquer','F53C32')
wine=pigment('knot','A50D36')
amber=pigment('amber','FFAD2A')
mist=pigment('moon','FFF1CF')
blue=pigment('resonance','23DDED',.12)
body=part('breast',root,(0,0,2))
head=part('mask',body,(0,-.7,7.7))
bill=part('beak',head,(0,-5,8.95))
tail=part('tail',body,(0,2.7,4))
form(body,violet,[(1.72,5.4,4.8,1,0),(3.4,7.9,6.7,1.68,0),(6.6,8.9,7.8,1.75,0),(8.8,7.1,6.9,1.5,0)])
box(body,night,(0,-3.05,4.89),(5.7,1.8,4.5),.128,cut=1.45)
drum(body,red,6.7,9.1,8.6,1.24,1.9)
box(body,amber,(0,-4.36,5.97),(2,.63,2),.125,cut=.54)
box(body,wine,(0,-4.7,5.96),(.91,.27,.91),.08,(0,45,0))
box(head,night,(0,-.86,10.42),(9.82,7.76,6.96),.128,cut=1.55)
box(head,red,(0,-4.62,10.42),(8.72,.93,5.45),.128,cut=1.52)
for s,side in sides:
    box(head,violet,(s*1.36,1.17,13.88),(1.66,6.57,1.04),.128,(0,0,-s*8))
    box(head,red,(s*2.92,-5.14,8.56),(.76,.23,.28),0,(0,-s*16,0))
    box(head,violet,(s*4.71,-.2,10.05),(.94,5.87,2.25),.128,(13,0,0))
    box(head,lilac,(s*5.18,-.14,10.05),(.29,3.68,.58),0,(13,0,0))
    box(head,mist,(s*2.36,-5.06,10.81),(2.86,.5,2.73),.1,cut=.64)
    box(head,wine,(s*2.98,-5.1,9.03),(1.24,.24,.46),0,(0,-s*16,0))
    box(tail,night,(s*1.11,5.6,4.92),(2.1,6.9,1.25),.128,(21,0,-s*13))
    foot=part('foot_'+side,root,(2*s,0,2.1))
    box(foot,wine,(2*s,-.52,.55),(2.33,3.8,1.1),.128)
    box(foot,amber,(2*s,-.27,1.62),(1.83,2.24,1.51),.128)
    for j in [-1,1]: box(foot,amber,(2*s+.52*j,-1.48,1.37),(.96,2.06,.71),-.12)
    wing=part('echo_'+side,body,(s*3.76,.02,6.9))
    # Stepped primary feathers, with negative space at the tips.
    poly=[(3.3,7.1),(6.1,8.7),(9.9,10.1),(9.9,8),(10.9,8.3),(10.9,6.1),
          (10,5.2),(10,4.1),(8.9,4.1),(8.9,2.18),(6.5,2.25),(3.3,4.3)]
    prism(wing,night,(0,0,0),[(s*x,z) for x,z in poly],1.96,.128)
    for j,col in enumerate([mist,blue,lilac]):
        x,h=5.65+j*1.89,1.14+j*.80
        r=h*.50
        poly=[(-r,-h),(-r+.56,-h),(.4,-.38*h),(.4,.38*h),(-r+.56,h),(-r,h),(-.34,.32*h),(-.34,-.32*h)]
        prism(wing,col,(s*x,-1.08,6.12),[(s*u,v) for u,v in poly],.47,-.061)
    box(wing,violet,(s*4.36,-1.21,6.15),(1.35,.85,1.64),.1,cut=.42)
box(tail,violet,(0,5.96,5.28),(2,7.4,1.26),.128,(24,0,0))
wild,smile=eyes(head,2.34,-5.31,10.72,1.23,night)
form(head,night,[(8.94,2.27,4.56,.39,-6.85),(9.57,2.89,4.49,.6,-6.73),(10.35,1.97,2.22,.4,-5.68)])
box(bill,amber,(0,-6.43,8.69),(2.19,3.54,.59),.115,cut=.46,axis='z')
box(bill,tongue,(0,-6.48,8.99),(1.7,3.21,.18),0,cut=.51,axis='z')
objects=build()
rest={n:o.location.copy() for n,o in objects.items()}
print('TOTAL',sum(len(o.data.loop_triangles) for o in objects.values() if o.data))
def setup_camera():
    scene.render.engine='CYCLES'
    scene.render.threads_mode="FIXED"
    scene.render.threads=6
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
    path=(OUT.parent/'.enemy5' if preview else OUT)/(ID+'_'+tag+'.png')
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

def wings(a,sweep=0):
    return {'echo_'+side:pose((0,-s*a,-s*sweep)) for s,side in sides}
breathe={body:pose(s=size(.967)),tail:pose((8,0,0)),**wings(5)}
wind={body:pose(s=size(.88)),head:pose((-9,0,-9)),**wings(-14,-15)}
strike={root:jump(1.48,-2.7),body:pose((12,0,0)),head:pose((-11,0,13)),bill:pose((33,0,0)),**wings(14,14),tail:pose((12,0,0))}
flinch={root:jump(1,1.6),body:pose((-15,6,0)),bill:pose((18,0,0)),**wings(30)}
hop={root:pose((0,-6,0),(0,0,2)),head:pose((-7,11,11)),bill:pose((20,0,0)),**wings(53,-8),'foot_L':pose((-36,0,0)),'foot_R':pose((23,0,0))}
wave={root:jump(1.25),**wings(-9),bill:pose((6,0,0))}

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
    assert not bpy.context.scene.objects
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
    print('HEIGHT',ID,'body',max(body_z)-min(body_z),'overall',max(zs)-min(zs))
    assert abs(min(zs))<1e-5 and max(zs)-min(zs)<=HEIGHT*1.25+.00001
    assert abs(max(body_z)-min(body_z)-HEIGHT)<1e-5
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
        assert a.frame_range.y<=150
        assert len(a.slots)>0
        for f in range(round(a.frame_range.y)+1):
            sc.frame_set(f)
            zs=[(o.matrix_world@v.co).z for o in meshes for v in o.data.vertices]
            low,high=min(low,min(zs)),max(high,max(zs))
            # Compare imported local transformations at every keyed pose.
            for sec,values in clips[a.name]:
                if f != round(100*sec): continue
                for obj in sc.objects:
                    t,q,s=values.get(obj.name,pose())
                    target=Matrix.LocRotScale(rest[obj.name]+t,q,s)
                    assert max(abs(k) for row in (obj.matrix_basis-target) for k in row)<1e-5,(a.name,f,obj.name)
        print('CHECK',a.name,round(a.frame_range.y/100,2),'s',len(a.slots),'slots',round(low,5),round(high,5))
        assert low >= -.0001 and high>=HEIGHT-.0001
        for o in sc.objects:
            assert max(abs(k) for row in (o.matrix_basis-initial[o.name]) for k in row)<1e-5

if "--verify" in sys.argv:
    verify()
    sys.exit()
if "--sheet-only" not in sys.argv:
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
DARK,GRAY,LINE='#202439','#686A80','#D4DBE7'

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
    b=Board(2580,850,350)
    b.badge(88,57,ID,ACCENT)
    b.text(154,59,TITLE,37,DARK,'lm')
    tier='L' if HEIGHT>1 else 'M'
    b.text(2530,59,f'{REGION}     /     {tier} 段     /     体 {HEIGHT:.2f} m     /     全体 {HEIGHT:.2f} m',25,GRAY,'rm')
    b.pen.line((44,110,2536,110),fill=LINE,width=2)
    b.pen.line((410,146,410,786),fill=LINE,width=2)
    b.show(hero,212,658)
    b.text(212,763,'主人公   1.00 m',26)
    for i,(tag,label) in enumerate([('wild_idle','怒り・待機'),('wild_attack','怒り・攻撃'),
                                    ('smile_idle','笑顔・待機'),('smile_joy','笑顔・仲直り')]):
        x=680+i*535
        b.show(card(ID,tag),x,658)
        b.text(x,763,label,26,ACCENT)
    b.save(OUT/('compare_'+ID+'.png'))

hero=hero_render()
if '--sheet-only' not in sys.argv:
    compare()

def batch():
    columns=[('e21', 'ハンキョウガラス', '環境', '#5935A4'), ('e22', 'ナイショウボウ', '法規', '#185E8E'), ('e23', 'ハリウスタ', '構造', '#B03C77'), ('e24', 'カタワクガメ', '施工', '#006C50'), ('e25', 'ヒロバオオカミ', '計画', '#B24A21')]
    b=Board(3130,1470,348)
    b.text(48,57,'ENEMY 5',37,DARK,'lm')
    b.text(303,57,'ふつうの敵',30,GRAY,'lm')
    b.text(3084,57,'主人公と共通縮尺　 /　 M  0.90 m　・　L  1.10 m',25,GRAY,'rm')
    b.pen.line((44,109,3086,109),fill=LINE,width=2)
    b.show(hero,210,671)
    b.text(210,773,'主人公   1.00 m',25)
    b.pen.line((44,825,3086,825),fill=LINE,width=2)
    b.text(210,1080,'笑顔',31)
    b.text(210,1138,'仲直りのジャンプ',23,GRAY)
    b.text(210,171,'怒り',31)
    b.text(210,220,'待機',23,GRAY)
    for i,(id,title,region,c) in enumerate(columns):
        x=680+i*540
        b.pen.line((x-270,145,x-270,1416),fill=LINE,width=2)
        b.badge(x-172,174,id,c)
        b.text(x-110,174,title,27,DARK,'lm')
        b.text(x+210,174,region,21,GRAY,'rm')
        b.show(card(id,'wild_idle'),x,671)
        b.show(card(id,'smile_joy'),x,1354)
        b.text(x,773,'L     1.10 m' if id=='e25' else 'M     0.90 m',25,c)
    b.save(OUT.parent/'compare_enemy5.png')

if '--sheet' in sys.argv or '--sheet-only' in sys.argv:
    batch()
