"""Rebuild this enemy from scratch using bpy 4.5 and Pillow.
Run with /tmp/rc311/bin/python. Use --check for export and validation only,
or --sheet to also regenerate compare_enemy2_v2.png.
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

ID,TITLE,REGION,ACCENT='e08','テッキンヘビ','構造','#10716D'
iron=pigment('tempered','21526E')
rib=pigment('rolled_rib','98CDE2',rough=.26)
jade=pigment('patina','10A68C')
mint=pigment('mint','50E5B6')
butter=pigment('belly','FFDC76')
dark=pigment('line','173753')
pink=pigment('fork','FB2D58')
coil=part('coil',root,(0,0,0))
tail=part('tail',coil,(3.85,.02,1.42))
neck=part('neck',coil,(0,-.53,1.63))
head=part('snake_head',neck,(0,-1.0,6.23))
# Octagonal bar with a pair of continuous longitudinal seams. Oblique cross
# ribs follow the local tangent of the coil, including the turn into the tail.
def bar(n,stations,indices):
    pts=[Vector(r[:3]) for r in stations]
    rows=[]
    profile=[(1,.45),(.45,1),(-.45,1),(-1,.45),(-1,-.45),(-.45,-1),(.45,-1),(1,-.45)]
    for i,(x,y,z,r) in enumerate(stations):
        d=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        h=Vector((-d.y,d.x,0)).normalized()
        up=d.cross(h)
        def ring(u,radius,skew):
            return [pts[i]+(h*a+up*b)*radius+d*(u+skew*b) for a,b in profile]
        rows.append(ring(0,r,0))
        if i in indices:
            sweep(n,rib,[ring(-.22*r,r*1.09,.31*r),ring(.08*r,r*1.09,.31*r)])
    faces=sweep(n,iron,rows)
    for i,f in enumerate(faces[2:]):
        if i%8 in (1,5): f.material_index=list(mats).index(jade)
bar(coil,[(3.9,.27,1.41,1.15),(3.8,-1.09,1.4,1.22),(2.94,-2.48,1.4,1.24),
    (1.47,-3.06,1.4,1.27),(0,-3.06,1.4,1.28),(-1.6,-3,1.4,1.28),
    (-3.06,-2.36,1.4,1.28),(-3.84,-.95,1.4,1.28),(-3.86,.83,1.4,1.28),
    (-3.26,2.27,1.4,1.28),(-1.77,3.16,1.4,1.28),(0,3.29,1.4,1.28),
    (1.59,2.98,1.4,1.28),(2.11,1.68,1.4,1.28),(1.41,.36,1.4,1.28),
    (.03,-.37,1.57,1.36),(-1,-.52,1.62,1.19)],range(1,15))
bar(tail,[(3.91,-.58,1.41,1.11),(4.12,.82,1.56,1.06),(4.33,2.04,2.05,.97),
    (4.29,2.85,3.03,.85),(4.04,3.25,4.23,.75),(3.73,3.52,5.10,.55),
    (3.47,3.69,5.60,.3)],range(1,6))
form(neck,jade,[(1.18,3.88,3.34,.81,-.26),(2.94,3.75,3.29,.73,-.48),
 (4.42,3.26,3.23,.71,-.64),(6.23,3.75,3.82,.91,-1.21)])
for j in range(3):
    box(neck,butter,(0,-2.04-.24*j,3.13+.81*j),(2.43,.57,.76),.09,cut=.19)
    for s in [-1,1]:
        box(neck,iron,(s*(1.67-.061*j),-.69,3.05+.85*j),(.34,1.99,.39),0,(-16,0,0))
form(head,jade,[(5.64,5.02,4.31,.93,-1.93),(6.27,6.75,5.15,1.13,-1.93),
 (6.57,7.03,5.21,1.14,-1.93),(8.59,7.03,5.21,1.14,-1.93),
 (9.41,5.65,4.35,1,-1.9),(9.5,5.09,3.71,.91,-1.9)])
box(head,butter,(0,-2.26,5.98),(6.31,4.79,1.29),.12,cut=1.04,axis='z')
wild,smile=eyes(head,1.56,-4.55,7.77,.99,dark)
box(wild,mouth,(0,-4.67,6.02),(3.56,.39,.95),.093,cut=.34)
for s in (-1,1):
    prism(wild,white,(s*1.19,-4.91,6.12),[(-.29,.44),(.29,.44),(.1,-.51),(-.12,-.51)],.35,.05)
    for j in range(2):
        box(head,mint,(s*3.47,-2.43+j*1.32,7.72),(.31,.59,1.58),.08,(-28,0,0))
cheeks(head,2.01,-4.57,6.73,.78)
# Single closed smile with a shallow flat bottom and lifted, clipped corners.
grin=[(-1.41,.25),(-1.25,.37),(-.93,.10),(-.48,-.06),(.48,-.06),
      (.93,.10),(1.25,.37),(1.41,.25),(1.41,.14),(1.07,-.17),
      (.54,-.36),(-.54,-.36),(-1.07,-.17),(-1.41,.14)]
prism(smile,ink,(0,-4.66,6.03),grin,.15,-.032)
prism(wild,pink,(0,-4.76,5.88),[(-.31,.32),(.31,.32),(.31,-1.12),(.77,-2.04),(.1,-1.69),(0,-1.55),(-.1,-1.69),(-.77,-2.04),(-.31,-1.12)],.22,.048,(15,0,0),axis='z')
# Rest the underside of the coil on the ground plane.
bottom=min(v.co.z for v in geo[coil].verts)
for v in geo[coil].verts: v.co.z-=bottom
box(head,mint,(0,-2.1,9.49),(1.82,1.82,.15),.045,(0,0,45))
box(head,iron,(0,-2.1,9.56),(.95,.95,.08),0,(0,0,45))
objects=build()
# Keep the moving tongue inside eyes_wild so even a mesh-only visibility
# switch hides the entire open mouth. Use its original pivot and key poses.
face=objects[wild]
basis=face.shape_key_add(name='Basis')
tip={v for f in face.data.polygons if f.material_index==list(mats).index(pink) for v in f.vertices}
pivot=(Vector((0,-4.53,5.63))-parts[wild][1])*U
fork='tongue_pose'
keys={}
def tongue_key(label,rx,length):
    key=keys[label]=face.shape_key_add(name=label,from_mix=False)
    transform=angle((rx,0,0)) @ Matrix.Diagonal(Vector((1,length,1)))
    for i in tip:
        key.data[i].co=pivot+transform@(basis.data[i].co-pivot)
for label,rx,length in [('breathe',0,.72),('wind',0,.4),('strike',-15,1.52),('hop',15,1)]:
    tongue_key(label,rx,length)
# Sample the original rotation and extension together, so the tip follows
# the arc of the strike instead of taking a straight shortcut between poses.
for i in (1,2):
    tongue_key('extend'+str(i),-15*i/3,.4+(1.52-.4)*i/3)
tongue_key('retract',-7.5,(1.52+1)/2)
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
    dg=bpy.context.evaluated_depsgraph_get()
    pts=[inv@(o.matrix_world@v.co) for o in objects.values()
         if o.data and not o.hide_render for v in o.evaluated_get(dg).data.vertices]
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
breathe={neck:pose((0,4,0),s=size(1.04)),tail:pose((8,3,0)),fork:'breathe'}
wind={neck:pose((-14,-6,0),s=size(.86)),head:pose((9,0,-9)),tail:pose((-17,-5,0)),fork:'wind'}
strike={neck:pose((32,6,0),s=size(1.30)),head:pose((-19,0,14)),tail:pose((18,4,0)),fork:'strike'}
flinch={neck:pose((-22,9,0)),head:pose((-4,0,0)),tail:pose((26,0,0))}
hop={root:jump(.95),neck:pose((0,-9,0),s=size(1.18)),head:pose((-7,-5,12)),tail:pose((-16,9,0)),fork:'hop'}
wave={root:jump(.45),neck:pose((0,12,0),s=size(1.06)),head:pose((-4,3,8)),tail:pose((13,-7,0))}
clips={
    'idle':[(0,{}),(.75,breathe),(1.5,{})],
    'attack':[(0,{}),(.2,wind),(.39,strike),(.48,strike),(.86,{})],
    'hit':[(0,{}),(.13,flinch),(.31,wind),(.58,{})],
    'joy':[(0,{}),(.18,wind),(.42,hop),(.59,wave),(.72,hop),(.96,wind),(1.24,{})],
}
def tongue_frames(name):
    frames=[(t,p.get(fork)) for t,p in clips[name]]
    if name=='attack':
        frames.extend([(.2+.19/3,'extend1'),(.2+2*.19/3,'extend2'),(.67,'retract')])
    return sorted(frames)

def apply_pose(p):
    for label,key in keys.items():
        key.value=float(label==p.get(fork))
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
        labels=g['meshes'][g['nodes'][nodes[wild]]['mesh']]['extras']['targetNames']
        poses=tongue_frames(name)
        if len(poses)!=len(frames):
            times=floats([(t,) for t,_ in poses],1,True)
        weights=[(float(label==target),) for time,target in poses for label in labels]
        anim['channels'].append(dict(sampler=len(anim['samplers']),target=dict(node=nodes[wild],path='weights')))
        anim['samplers'].append(dict(input=times,output=floats(weights,1),interpolation='LINEAR'))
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
    # Only the wild face may carry the open mouth, fangs or moving tongue.
    used={o.name:{o.data.materials[f.material_index].name for f in o.data.polygons} for o in meshes}
    assert used[smile]=={ink}
    for mat in (mouth,white,pink):
        assert {name for name,ms in used.items() if mat in ms}=={wild}
    morphs=sc.objects[wild].data.shape_keys
    assert set(morphs.key_blocks.keys())=={'Basis',*keys}
    for item in [*sc.objects,*bpy.data.meshes,*bpy.data.materials]:
        assert not any(w in item.name.lower() for w in ('aura','mantle','cape','crown','cloak'))
    sc.frame_set(0)
    zs=[(o.matrix_world@v.co).z for o in meshes for v in o.data.vertices]
    print('REIMPORT',ID,len(data),'bytes',triangles,'triangles',min(zs),max(zs),sorted(o.name for o in meshes))
    assert abs(min(zs))<1e-5 and abs(max(zs)-.60)<1e-5
    initial={o.name:o.matrix_basis.copy() for o in sc.objects}
    animated=[*sc.objects,morphs]
    for o in animated:
        if o.animation_data:
            o.animation_data.action=None
            o.animation_data.use_nla=False
    for a in bpy.data.actions:
        assert abs(a.frame_range.y/100-clips[a.name][-1][0])<.001
        for o in animated:
            ad=o.animation_data
            if ad: ad.action=None
            if o!=morphs: o.matrix_basis=initial[o.name]
            if ad and a.name in ad.nla_tracks:
                ad.action=a
                ad.action_slot=ad.nla_tracks[a.name].strips[0].action_slot
        low,high=99,-99
        for t,target in tongue_frames(a.name):
            frame=t*100
            sc.frame_set(int(frame),subframe=frame-int(frame))
            for label in keys:
                assert abs(morphs.key_blocks[label].value-float(target==label))<1e-4,(a.name,t,label)
        for f in range(round(a.frame_range.y)+1):
            sc.frame_set(f)
            dg=bpy.context.evaluated_depsgraph_get()
            zs=[(o.matrix_world@v.co).z for o in meshes for v in o.evaluated_get(dg).data.vertices]
            low,high=min(low,min(zs)),max(high,max(zs))
        print('CHECK',a.name,round(a.frame_range.y/100,2),'s',len(a.slots),'slots',round(low,5),round(high,5))
        assert low >= -.0001 and high>=.5999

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
    b=Board(2130,710,433)
    b.badge(88,57,ID,ACCENT)
    b.text(154,59,TITLE,37,DARK,'lm')
    b.text(2083,59,REGION+'     /     Z 段     /     0.60 m',25,GRAY,'rm')
    b.pen.line((44,110,2086,110),fill=LINE,width=2)
    b.pen.line((410,146,410,665),fill=LINE,width=2)
    b.show(hero,212,580)
    b.text(212,661,'主人公   1.00 m',26)
    for i,(tag,label) in enumerate([('wild_idle','怒り・待機'),('wild_attack','怒り・攻撃'),
                                    ('smile_idle','笑顔・待機'),('smile_joy','笑顔・仲直り')]):
        x=625+i*425
        b.show(card(ID,tag),x,580)
        b.text(x,661,label,26,ACCENT)
    b.save(OUT/('compare_'+ID+'.png'))

hero=hero_render()
compare()

def batch():
    columns=[('e06','トビラガミ','法規','#AC3832'),
             ('e07','ボルトッコ','構造','#255799'),
             ('e08','テッキンヘビ','構造','#10716D'),
             ('e09','スコップン','施工','#8D4F37'),
             ('e10','コーンちゃん','施工','#BF3C63')]
    b=Board(2590,1110,435)
    b.text(48,57,'ENEMY 2',37,DARK,'lm')
    b.text(303,57,'ふつうの敵',30,GRAY,'lm')
    b.text(2544,57,'Z 段　 /　 全高 0.60 m　 /　 共通縮尺',25,GRAY,'rm')
    b.pen.line((44,109,2546,109),fill=LINE,width=2)
    b.show(hero,204,786)
    b.text(204,868,'主人公',30)
    b.text(204,916,'1.00 m',25,GRAY)
    b.pen.line((399,626,2546,626),fill=LINE,width=2)
    for i,(id,title,region,c) in enumerate(columns):
        x=617+i*434
        b.pen.line((x-217,145,x-217,1062),fill=LINE,width=2)
        b.badge(x-131,176,id,c)
        b.text(x-72,176,title,27,DARK,'lm')
        b.text(x+170,176,region,20,GRAY,'rm')
        b.show(card(id,'wild_idle'),x,510)
        b.show(card(id,'smile_joy'),x,991)
        b.text(x,585,'怒り・待機',24,c)
        b.text(x,1060,'笑顔・仲直り',24,c)
    b.save(OUT.parent/'compare_enemy2_v2.png')

if '--sheet' in sys.argv:
    batch()
