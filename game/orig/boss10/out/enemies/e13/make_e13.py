"""Rebuild this enemy from scratch using bpy 4.5 and Pillow.
Run with /tmp/rc311/bin/python. Use --check for export and validation only.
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
def sweep(n,material,rows,drips=()):
    """Join matching perimeter loops. Allow the finish to vary along the sweep."""
    width=len(rows[0])
    end=width*(len(rows)-1)
    # Split off each bent drip so the back stays flush against the glass.
    back=list(range(width))
    faces=[tuple(range(end,end+width))]
    for first,last in reversed(drips):
        faces.append(tuple(back[first:last+1]))
        del back[first+1:last]
    faces.append(tuple(back))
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
            if n in (body,beads,'flipper_L','flipper_R'):
                colors=data.color_attributes.new(name='Mist',type='FLOAT_COLOR',domain='POINT')
                for v in data.vertices:
                    colors.data[v.index].color=tints.get((n,v.index),(1,1,1,1))
                if n==body:
                    # Keep a flat field behind the expressions across glTF triangulation.
                    normals=[v.normal.copy() for v in data.vertices]
                    for i in range(4*len(outline),5*len(outline)):
                        normals[i]=(0,-1,0)
                    data.normals_split_custom_set_from_vertices(normals)
                data.calc_loop_triangles()
                print(n,len(data.loop_triangles))
                continue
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
ID,TITLE,REGION,ACCENT="e13","ケツロスライム","環境","#2467AF"
# Keep the original pane, reflection strips and lilac frame.
glass=pigment('glass','B4EFEA',rough=.25)
glint=pigment('reflection','EFFFFF',.1)
sash=pigment('sash','8276C9')
rim=pigment('lilac','C6B8F9')
rubber=pigment('seal','5472AC')
def tinted(name,rough):
    key=pigment(name,'FFFFFF',rough=rough)
    tree=mats[key].node_tree
    color=tree.nodes.new('ShaderNodeVertexColor')
    color.layer_name='Mist'
    tree.links.new(color.outputs['Color'],tree.nodes['Principled BSDF'].inputs['Base Color'])
    return key
frost=tinted('frost',.29)
dew=tinted('dew',.17)
tints={}
blue=pigment('blueberry','404083')
rose=pigment('rose','FF82A3')
window=part('window',root,(0,2.95,0))
props={window}
box(window,glass,(0,3.25,7),(12.9,.72,12.63))
for s,side in sides:
    box(window,sash,(s*6.55,3.23,7),(1.02,1.23,13))
    box(window,rim,(s*6.58,2.61,7),(.81,.35,12.71),.076)
    box(window,rubber,(s*5.96,2.78,7),(.23,.42,12.49),0)
box(window,rim,(0,3.17,13.49),(14.14,1.58,1.02))
box(window,sash,(0,2.77,.50),(15.06,2.8,1))
box(window,rim,(0,2.64,.81),(15.31,3.36,.38),.091)
box(window,rubber,(0,2.86,12.89),(12.16,.42,.2),0)
box(window,sash,(2.4,2.89,7),(.49,.4,12.05),.06)
box(window,rim,(2.4,2.61,7),(.35,.26,12.05),.06)
box(window,rim,(0,2.76,8.57),(12.49,.44,.42),.065)
for x,z,l,w in [(4.31,10.78,3.76,.53),(4.96,10.1,2.41,.26),(-3.86,10.55,4.2,.59),(4.46,3.19,2.49,.34)]:
    box(window,glint,(x,2.87,z),(w,.12,l),0,(0,36,0))
body=part('slime',root,(0,2.7,1))
beads=part('condensation',body,(0,0,0))

def skin(n,m,loops,colors,drips=()):
    bm=geo[n]
    start=len(bm.verts)
    sweep(n,m,loops,drips)
    bm.verts.index_update()
    for v in list(bm.verts)[start:]:
        i,j=divmod(v.index-start,len(loops[0]))
        col=colors[i]
        tints[n,v.index]=linear(col if isinstance(col,str) else col[j])

# Continuous dome with a long central run and shorter rounded drips.
# Traverse clockwise in the XZ plane. The low drips fold over the sill.
outline=[
    (-8.6,4.5),(-8.27,5.9),(-7.52,7.5),(-6.38,9.06),(-4.84,10.46),
    (-3.04,11.55),(-1.22,12.12),(.48,12.18),(2.28,11.82),(3.97,11.02),
    (5.39,9.8),(6.64,8.34),(7.73,6.85),(8.57,5.57),(8.76,4.25),
    (8.55,3.38),(8.02,2.94),(7.25,2.84),(6.52,3.04),
    (5.97,2.94),(5.66,2.45),(5.52,1.54),(5.14,.97),(4.51,.75),
    (3.85,.83),(3.35,1.27),(3.19,2.05),(2.92,2.62),(2.36,2.86),
    (1.77,2.78),(1.38,2.36),(1.22,1.25),(.91,.59),(.38,.25),
    (-.32,.18),(-.94,.4),(-1.34,.94),(-1.47,1.82),(-1.65,2.86),
    (-2.07,3.28),(-2.63,3.33),(-3.09,3.05),(-3.36,2.37),(-3.9,1.91),
    (-4.56,1.79),(-5.23,1.98),(-5.65,2.56),(-6.02,3.01),
    (-6.5,3.13),(-7.23,2.93),(-7.94,3.03),(-8.48,3.56)]
def layer(inset,depth):
    ring=[]
    for i,point in enumerate(outline):
        tangent=(Vector(outline[(i+1)%len(outline)])-Vector(outline[i-1])).normalized()
        x,z=Vector(point)+Vector((tangent.y,-tangent.x))*inset
        back=min(2.90,max(.74,.74+1.46*(z-1.35)))
        y=back-depth*(back+.58)
        ring.append((x,y,z))
    return ring
skin(body,frost,[layer(.32,0),layer(0,.23),layer(.04,.65),layer(.38,.91),layer(.85,1)],
     ['90D5EB','74C6E8','99DFF7',
      ['C4F1FF' if z>4 else 'A8E1F9' for x,z in outline],'E0F8FF'],
     drips=[(19,28),(29,38),(41,47)])

def oval(x,y,z,w,h,count=8):
    return [(x+w*cos(2*pi*i/count),y,z+h*sin(2*pi*i/count)) for i in range(count)]
for s,side in sides:
    hand=part('flipper_'+side,body,(s*7.3,.94,4.19))
    skin(hand,frost,[oval(s*8.2,y,4.1,2.2*k,1.45*k,10)
                     for y,k in [(2.1,.62),(1.53,.94),(.6,1),(-.3,.87),(-.72,.54)]],
         ['7BCDDF','93D9F1','A3E4F7','C2EDFF','E5FAFF'])
    box(hand,white,(s*8.45,-.72,4.43),(.68,.085,.29),0,cut=.12)

# Domed beads sit on the near surface, with bright, offset reflections.
def pearl(x,z,r,y=-.58):
    skin(beads,dew,[oval(x,y+d*r,z,r*k,r*k,8 if r>.4 else 6)
                    for d,k in [(.12,1),(-.47,.89),(-.76,.48)]],
         ['54B7E3','86E4FC','D3F8FF'])
    box(beads,white,(x-.19*r,y-.76*r,z+.31*r),(.52*r,.16*r,.46*r),0)
for x,z,r in [(-4.51,8.71,.62),(-5.44,7.92,.3),
              (3.24,9.14,.57),(4.13,8.43,.25),(5.78,6.64,.66),
              (6.48,5.37,.28),(-4.61,3.7,.29),(.04,1.7,.42)]:
    pearl(x,z,r)
# Reflected light interrupted by a small gap along the curved top.
prism(body,white,(0,-.58,0),[(-3.49,10.12),(-3.26,10.47),(-2.4,10.87),
      (-1.55,11.08),(-1.34,10.95),(-1.35,10.68),(-2.48,10.31),(-3.31,9.98)],.09,0)
box(body,white,(-.69,-.58,10.98),(.48,.09,.37),0,cut=.11)
box(body,white,(4.29,-.58,2.04),(.32,.1,.77),0,cut=.12)
wild,smile=eyes(body,2.53,-.59,6.17,1.24,blue,blue,blue)
cheeks(body,3.38,-.61,4.95,1.36,rose)
mouth_pair(-.62,4.71,1.22)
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
def photo(tag):
    from PIL import Image, PngImagePlugin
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
def splash(a):
    return {'flipper_'+side:pose((0,-s*a,0)) for s,side in sides}
breathe={body:pose(s=(1.021,1.022,.968)),**splash(9)}
wind={body:pose(s=(1.11,1.02,.84)),**splash(-12)}
strike={body:pose((8,0,0),(0,-2.4,1.23),(1.02,1.62,.93)),**splash(28)}
flinch={body:pose((0,-6,0),(0,0,.71),(1.08,.9,.9)),**splash(35)}
hop={body:pose((0,6,0),(0,-.54,1.39),(.95,1,1.01)),**splash(57)}
wave={body:pose((0,-4,0),(0,0,.6)),**splash(18)}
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
    global scene,objects
    path=OUT/(ID+'.glb')
    data=path.read_bytes()
    g=json.loads(data[20:20+struct.unpack_from('<I',data,12)[0]])
    assert len(data)<=150000 and not g.get('textures')
    assert [a['name'] for a in g['animations']]==['idle','attack','hit','joy']
    assert {'eyes_wild','eyes_smile'}<={m['name'] for m in g['meshes']}==set(parts)-{'root'}
    triangles=sum(g['accessors'][p['indices']]['count']//3 for m in g['meshes'] for p in m['primitives'])
    assert triangles<=2500,triangles
    for m in g['meshes']:
        for p in m['primitives']:
            if g['materials'][p['material']]['name'] in ('dew','frost'):
                assert 'COLOR_0' in p['attributes']
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.render.fps=100
    assert not sc.objects
    bpy.ops.import_scene.gltf(filepath=str(path))
    scene=sc
    objects={o.name:o for o in sc.objects}
    meshes=[o for o in sc.objects if o.type=='MESH']
    assert set(bpy.data.actions.keys())==set(clips)
    assert {o.data.name for o in meshes}=={o.name for o in meshes}==set(parts)-{'root'}
    assert sum(len(o.data.loop_triangles) for o in meshes)==triangles
    for n in (wild,smile):
        assert objects[n].parent==objects[body] and objects[n].data.polygons
    for item in [*sc.objects,*bpy.data.meshes,*bpy.data.materials]:
        assert not any(w in item.name.lower() for w in ('aura','mantle','cape','crown','cloak'))
    sc.frame_set(0)
    zs=[(o.matrix_world@v.co).z for o in meshes for v in o.data.vertices]
    print('REIMPORT',ID,len(data),'bytes',triangles,'triangles',min(zs),max(zs),sorted(o.name for o in meshes))
    body_z=[(o.matrix_world@v.co).z for o in meshes if o.name not in props for v in o.data.vertices]
    print('HEIGHT',ID,'body',max(body_z)-min(body_z),'overall',max(zs)-min(zs))
    assert abs(min(zs))<1e-5 and max(zs)-min(zs)<=.9375
    if props: assert abs(max(zs)-min(zs)-.875)<1e-5
    assert abs(max(body_z)-min(body_z)-.75)<1e-5
    initial={o.name:o.matrix_basis.copy() for o in sc.objects}
    for o in sc.objects:
        if o.animation_data:
            o.animation_data.action=None
            o.animation_data.use_nla=False
    def play(name,f):
        a=bpy.data.actions[name]
        for o in objects.values():
            ad=o.animation_data
            if ad: ad.action=None
            o.matrix_basis=initial[o.name]
            if ad and a.name in ad.nla_tracks:
                ad.action=a
                ad.action_slot=ad.nla_tracks[a.name].strips[0].action_slot
        sc.frame_set(f)
    for a in bpy.data.actions:
        assert abs(a.frame_range.y/100-clips[a.name][-1][0])<.001
        play(a.name,0)
        low,high=99,-99
        for f in range(round(a.frame_range.y)+1):
            sc.frame_set(f)
            zs=[(o.matrix_world@v.co).z for o in meshes for v in o.data.vertices]
            low,high=min(low,min(zs)),max(high,max(zs))
            assert (objects[window].matrix_basis==initial[window])
        print('CHECK',a.name,round(a.frame_range.y/100,2),'s',len(a.slots),'slots',round(low,5),round(high,5))
        assert low >= -.0001 and high<=.9375
        for o in sc.objects:
            assert max(abs(k) for row in (o.matrix_basis-initial[o.name]) for k in row)<1e-5
        for time,p in clips[a.name]:
            sc.frame_set(round(time*100))
            for name,(t,q,s) in p.items():
                expected=Matrix.LocRotScale(rest[name]+t,q,s)
                assert max(abs(k) for row in objects[name].matrix_basis-expected for k in row)<1e-5
    return play

apply_pose({})
if '--preview' not in sys.argv:
    export()
    # Render the imported GLB itself at the exact animation keys.
    play=verify()
    if '--check' in sys.argv: sys.exit()
camera=setup_camera()
for tag,clip,key in [('wild_idle','idle',0),('wild_attack','attack',2),
                     ('smile_idle','idle',0),('smile_joy','joy',2)]:
    time,p=clips[clip][key]
    if '--preview' in sys.argv:
        if tag not in sys.argv: continue
        apply_pose(p)
    else:
        play(clip,round(time*100))
    photo(tag)
if '--preview' in sys.argv: sys.exit()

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
    b=Board(2470,740,380)
    b.badge(88,57,ID,ACCENT)
    b.text(154,59,TITLE,37,DARK,'lm')
    b.text(2423,59,REGION+'     /     S 段     /     体 0.750 m     /     全体 0.875 m',25,GRAY,'rm')
    b.pen.line((44,110,2426,110),fill=LINE,width=2)
    b.pen.line((410,146,410,665),fill=LINE,width=2)
    b.show(hero,212,570)
    b.text(212,661,'主人公   1.00 m',26)
    for i,(tag,label) in enumerate([('wild_idle','怒り・待機'),('wild_attack','怒り・攻撃'),
                                    ('smile_idle','笑顔・待機'),('smile_joy','笑顔・仲直り')]):
        x=667+i*510
        b.show(card(ID,tag),x,570)
        b.text(x,661,label,26,ACCENT)
    b.save(OUT/('compare_'+ID+'.png'))

hero=hero_render()
compare()



# Use the existing renders for the four approved enemies.
def batch():
    columns=[["e11","ルーバード","計画","#006A77"],["e12","ダクトン","環境","#21724B"],["e13","ケツロスライム","環境","#2467AF"],["e14","ヨウトチズ","法規","#7B407D"],["e15","ブレースン","構造","#BC3428"]]
    b=Board(2990,1230,372)
    b.text(48,57,'ENEMY 3',37,DARK,'lm')
    b.text(303,57,'ふつうの敵',30,GRAY,'lm')
    b.text(2944,57,'S 段　 /　 体 0.750 m　 /　 共通縮尺',25,GRAY,'rm')
    b.pen.line((44,109,2946,109),fill=LINE,width=2)
    b.show(hero,204,786)
    b.text(204,868,'主人公',30)
    b.text(204,916,'1.00 m',25,GRAY)
    b.pen.line((399,686,2946,686),fill=LINE,width=2)
    for i,(id,title,region,c) in enumerate(columns):
        x=655+i*510
        b.pen.line((x-255,145,x-255,1175),fill=LINE,width=2)
        b.badge(x-142,176,id,c)
        b.text(x-83,176,title,27,DARK,'lm')
        b.text(x+191,176,region,20,GRAY,'rm')
        b.show(card(id,'wild_idle'),x,582)
        b.show(card(id,'smile_joy'),x,1092)
        b.text(x,647,'怒り・待機',24,c)
        b.text(x,1168,'笑顔・仲直り',24,c)
    b.save(OUT.parent/'compare_enemy3_v2.png')

batch()
