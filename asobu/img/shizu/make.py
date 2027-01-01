# 立体の小物（玉・星・手・矢印・次にする事の絵）。js/shizu.js と js/owari.js で使う。Blender 5（bpy）で python make.py <絵> <出力.png>、そのあと webp に
import bpy,math,sys
K,OUT=sys.argv[1],sys.argv[2]
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;M={}
def rgb(h):
    h=h.lstrip('#');return tuple((lambda v:((v+.055)/1.055)**2.4 if v>.04 else v/12.92)(int(h[i:i+2],16)/255) for i in (0,2,4))+(1,)
def mat(c,em=0,r=.45):
    k=(c,em,r)
    if k not in M:
        m=bpy.data.materials.new(str(k));m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=rgb(c);b.inputs['Roughness'].default_value=r
        if em:b.inputs['Emission Color'].default_value=rgb(c);b.inputs['Emission Strength'].default_value=em
        M[k]=m
    return M[k]
def fin(o,c,em=0,bv=.04,r=.45):
    if bv:
        v=o.modifiers.new('b','BEVEL');v.width=bv;v.segments=3;v.limit_method='ANGLE';v.angle_limit=.2
    o.data.materials.append(mat(c,em,r));return o
def box(x,y,z,w,d,h,c,em=0,bv=.04,rz=0,ry=0,rx=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z),rotation=(rx,ry,rz));o=bpy.context.object;o.scale=(w,d,h);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return fin(o,c,em,min(bv,w*.3,d*.3,h*.3))
def ring(z,R,n,w,d,h,c,em=0,off=0):
    for i in range(n):
        a=2*math.pi*(i+off)/n;box(R*math.cos(a),R*math.sin(a),z,d,w,h,c,em,rz=a)
def half(up,full):
    # 玉の半分：四角い板をはり合わせた、丸いブロックの玉
    pal=(['#ffbe3a','#ffd467','#ff9f2e'] if full else ['#5f8fe0','#7fb0f2','#4c78cc']);em=.22 if full else .05
    core=bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,radius=.93);o=bpy.context.object
    import bmesh
    b=bmesh.new();b.from_mesh(o.data);g=bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],plane_co=(0,0,0),plane_no=(0,0,1),clear_inner=up,clear_outer=not up);b.to_mesh(o.data);o.modifiers.new('s','SOLIDIFY').thickness=.08;fin(o,pal[2],em,0)
    for j,(e,n) in enumerate([(14,14),(38,11),(62,6)]):
        e2=math.radians(e if up else -e);r=math.cos(e2);z=math.sin(e2);w=2*math.pi*r/n*.88
        for i in range(n):
            a=2*math.pi*(i+(j%2)*.5)/n-math.pi/2;q=box(r*.95*math.cos(a),r*.95*math.sin(a),z*.95,.16,w,.36,pal[(i*2+j)%3],em,.05);q.rotation_euler=(0,-e2,a)
    box(0,0,.95 if up else -.95,.42,.42,.16,pal[1],em,.05)
def wa(full):   # 玉のまわりを ななめに回る、小さい四角の輪
    from mathutils import Euler,Vector
    R=Euler((math.radians(14),math.radians(-20),0)).to_matrix()
    for i in range(22):
        a=2*math.pi*i/22;p=R@Vector((1.22*math.cos(a),1.22*math.sin(a),0));k=.17 if i%2 else .11
        box(p.x,p.y,p.z,k,k,k,['#fff1c0','#8ff0e0'][i%2],.5,.03,rz=a,ry=math.radians(-20))
def vox(rows,cols,s=.2,d=.42,em=.15):
    H=len(rows);W=len(rows[0])
    for y,r in enumerate(rows):
        for x,ch in enumerate(r):
            if ch in cols:c,dd=cols[ch];box((x-(W-1)/2)*s,-(dd-1)*.04,((H-1)/2-y)*s,s*.98,d*dd,s*.98,c,em,.03)
if K in('tama0','tama1'):half(True,K=='tama1');half(False,K=='tama1');wa(K=='tama1')
elif K=='ue':half(True,True)
elif K=='sita':half(False,True)
elif K=='hot':vox(['....r.....','...rr..r..','...rrr.rr.','.r.rorrrr.','.rrroorrr.','rrooooorrr','rrooyyoorr','rooyyyyoor','rroyyyyorr','.rroyyorr.'],{'r':('#f4452e',1),'o':('#ff9130',1.25),'y':('#ffe05a',1.5)},.2,.4,.12)
elif K=='doki':vox(['.rr...rr.','rppr.rrrr','rppprrrrr','rprrrrrrr','rrrrrrrrr','.rrrrrrr.','..rrrrr..','...rrr...','....r....'],{'r':('#ff4f7b',1),'p':('#ffc0d0',1.15)},.215,.6,.15)
elif K=='gyu':
    s='#ffc79c';t='#f5ae7c'
    box(0,.1,-.1,1.35,.9,1.05,s,bv=.14)
    for i in range(4):box(-.5+i*.335,-.35,.2,.31,.55,.62,s if i%2 else '#ffcfa8',bv=.09)
    box(-.12,-.66,-.27,.95,.34,.32,t,bv=.1);box(0,.15,-.86,.95,.8,.5,'#6f9fe8',bv=.08);box(0,.15,-.68,1.08,.9,.16,'#ffffff',bv=.04)
    for a in (-52,-20,20,52):
        q=math.radians(a);box(1.12*math.sin(q),0,.05+1.02*math.cos(q),.13,.13,.34,'#ffd23d',.5,.04,ry=q)
elif K in('hosi','hosi0'):
    import mathutils
    v=[];n=5
    for y in(-.22,.22):
        for i in range(10):
            a=math.pi/2+math.pi*i/5;r=1 if i%2==0 else .52;v.append((r*math.cos(a),y,r*math.sin(a)))
    f=[tuple(range(10)),tuple(range(19,9,-1))]+[(i,(i+1)%10+0 if 0 else i+10,((i+1)%10)+10,(i+1)%10) for i in range(10)]
    m=bpy.data.meshes.new('s');m.from_pydata(v,[],f);m.update();o=bpy.data.objects.new('s',m);sc.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent();bpy.ops.object.mode_set(mode='OBJECT');fin(o,'#ffd23d' if K=='hosi' else '#8496c4',.4 if K=='hosi' else .05,.09)
elif K=='te':
    c='#ffc79c';t='#f7b384'
    box(0,0,-.1,1.05,.42,.95,c,bv=.12)
    for i,(x,h) in enumerate([(-.41,.62),(-.14,.78),(.14,.74),(.41,.56)]):box(x,0,.36+h/2,.235,.36,h,c,bv=.08)
    box(-.68,0,-.02,.62,.36,.25,c,bv=.09,ry=math.radians(38));box(0,-.2,-.16,.62,.1,.5,t,bv=.05)
    box(0,0,-.68,.92,.5,.16,'#ffffff',bv=.05);box(0,0,-.98,.84,.44,.5,'#6f9fe8',bv=.08)
elif K=='yubi':
    c='#ffc79c'
    box(0,0,-.2,.98,.55,.8,c,bv=.13);box(-.3,0,.62,.3,.4,1.15,c,bv=.1)
    for i in range(3):box(.02+i*.27,-.12,.12,.25,.5,.42,['#ffcfa8',c,'#ffcfa8'][i],bv=.09)
    box(-.2,-.32,-.18,.62,.26,.26,'#f7b384',bv=.09,ry=math.radians(-18));box(0,0,-.68,.86,.56,.16,'#ffffff',bv=.05);box(0,0,-.98,.78,.5,.5,'#6f9fe8',bv=.08)
elif K in('maru0','maru1'):   # 指を置く丸いボタン。0＝まだ、1＝さわっている（しずんで光る）
    on=K=='maru1';dz=-.17 if on else 0
    def cy(z,r,h,c,em=0,n=12,bv=.06):
        bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h,location=(0,0,z),rotation=(0,0,math.pi/n));return fin(bpy.context.object,c,em,bv)
    cy(-.42,1.18,.34,'#4a3a6a');ring(-.2,1.1,16,.38,.24,.3,'#fff3dc',.12 if on else .02);cy(-.3,.98,.3,'#2a3570')
    pal=['#ffc94a','#ffdf85','#ffb02e'] if on else ['#6d95e6','#8bb4f4','#587fd2'];em=.45 if on else .06
    cy(-.08+dz,.9,.34,pal[2],em)
    for j,(r,n,w) in enumerate([(.7,12,.33),(.36,6,.33)]):
        for i in range(n):
            a=2*math.pi*(i+j*.5)/n;box(r*math.cos(a),r*math.sin(a),.14+dz,.31,w,.16,pal[(i+j)%3],em,.05,rz=a)
    box(0,0,.15+dz,.32,.32,.18,pal[1],em,.05)
elif K=='wa':ring(-.1,1.12,20,.3,.17,.17,'#ffb02e',.35);ring(-.02,1.12,20,.12,.2,.1,'#fff3c4',.5,.5)   # 足もとの輪
elif K=='ki':
    box(0,0,-1.12,1.7,1.1,.18,'#7cc35a',bv=.06)
    for z,x in((-.85,0),(-.5,0),(-.15,.05)):box(x,0,z,.36,.36,.38,'#a5673a',bv=.05)
    import random;random.seed(4);g=['#4fae4a','#6cc858','#3f9a48']
    for z,r in((.12,.86),(.48,.95),(.84,.7),(1.14,.34)):
        for x in range(-2,3):
            for y in range(-2,3):
                px,py=x*.4,y*.4
                if math.hypot(px,py)<=r:box(px,py*.8,z,.39,.35,.37,random.choice(g),bv=.05)
elif K=='gyu2':   # 主人公の にぎった手のまわりの「ぎゅっ」の印（左の手用。右は左右を返す）
    for i,a in enumerate((95,130,165,200,235)):
        q=math.radians(a);l=.44 if i%2 else .3
        for j,(r,c) in enumerate(((.86,'#ff8a2e'),(1.12,'#ffd23d'))):
            if j and not i%2:continue
            box(r*math.cos(q),0,r*math.sin(q),.25,.25,.25,c,.35,.05,ry=-q)
elif K=='zz':vox(['zzzzz','...zz','..zz.','.zz..','zzzzz'],{'z':('#cfe0ff',1)},.4,.6,.35)
elif K=='ya':vox(['...rrr...','...rrr...','...rrr...','...rrr...','.rrrrrrr.','..rrrrr..','...rrr...','....r....'],{'r':('#ff4a3a',1)},.27,.55,.2)
elif K in('pad','pad0'):   # 両手で持った iPad（pad0 は手なし）。画面の所は ぬけている（下に、ゲームの絵を敷く）
    W,H,B=2.5,1.9,.17
    for z in(-1,1):box(0,0,z*(H-B)/2,W,.2,B,'#2b2340',bv=.06)
    for x in(-1,1):box(x*(W-B)/2,0,0,B,.2,H-2*B+.04,'#3a3056',bv=.03)
    c='#ffc79c'
    for s in(-1,1) if K=='pad' else ():
        x=s*(W/2+.06)
        box(x+s*.1,.06,-.36,.34,.5,.78,c,bv=.12)
        box(x-s*.12,-.26,-.2,.56,.24,.26,'#ffcfa8',bv=.09,ry=s*math.radians(24))
        box(x+s*.2,.06,-.84,.44,.46,.16,'#ffffff',bv=.05,ry=-s*math.radians(24));box(x+s*.32,.06,-1.12,.42,.44,.48,'#6f9fe8',bv=.08,ry=-s*math.radians(24))
elif K=='yuka':   # 落ちた先の ゆか（木のブロック）
    for i in range(6):box((i-2.5)*.62,0,0,.6,.9,.42,['#a9713d','#bd8249','#9c6434'][i%3],bv=.06)
elif K=='furu':   # 「ふった」の印：左右に向いた、ブロックの まがった矢印
    R=1.75
    for i in range(7):
        a=math.radians(90+(i-3)*11.5);box(R*math.cos(a),0,R*math.sin(a)-1.3,.33,.34,.3,['#ff8a2e','#ffb04a'][i%2],.25,.05,ry=-(a-math.pi/2))
    for s in(-1,1):
        for j,h in enumerate((.92,.6,.28)):
            a=math.radians(90-s*(45+j*7.6));box(R*math.cos(a),0,R*math.sin(a)-1.3,.235,.34,h,'#ff8a2e',.25,.04,ry=-(a-math.pi/2))
elif K=='ic_gohan':
    def cy(z,r1,r2,h,c,n=20):
        bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r1,radius2=r2,depth=h,location=(0,0,z));fin(bpy.context.object,c,0,.04)
    cy(-.45,.55,1.0,.75,'#e84a3f');cy(-.9,.42,.42,.18,'#c93a32');cy(-.06,1.03,1.03,.1,'#ffffff')
    import random;random.seed(3)
    for i in range(46):
        a=random.uniform(0,6.28);r=random.uniform(0,.78);box(r*math.cos(a),r*math.sin(a),.05+(.8-r)*.62,.3,.3,.3,'#ffffff',.05,.06,rz=a)
    box(.0,-.62,.42,.42,.1,.34,'#26352c',bv=.02,rx=-.5)
    for x in(.72,.9):box(x,.0,.55,.07,.07,1.6,'#a5673a',bv=.02,ry=.5)
elif K=='ic_kaban':
    c='#ffc83a';box(0,0,-.1,1.7,.8,1.55,c,bv=.2);box(0,-.45,-.42,1.15,.22,.72,'#ffd96a',bv=.09);box(0,-.42,.28,1.74,.16,.2,'#fff3c4',bv=.04);box(0,-.55,.14,.28,.1,.38,'#fff3c4',bv=.04);box(0,0,.9,.8,.18,.14,'#8a5530',bv=.04);box(-.36,0,.78,.14,.18,.28,'#8a5530',bv=.04);box(.36,0,.78,.14,.18,.28,'#8a5530',bv=.04)
elif K=='ic_furo':
    box(0,0,-.5,2.2,1.1,.95,'#ffffff',bv=.18);box(0,0,.02,2.32,1.22,.14,'#e8f4ff',bv=.05);box(0,0,.06,2.0,.9,.12,'#66c4f0',.1,.03)
    for x,y,z,k in [(-.75,-.2,.25,.42),(-.45,.1,.32,.5),(-.85,.2,.5,.34),(-.2,-.25,.2,.3),(.9,.2,.24,.36)]:box(x,y,z,k,k,k,'#ffffff',.08,.1)
    box(.45,-.1,.32,.6,.46,.36,'#ffd23d',bv=.12);box(.34,-.12,.68,.4,.38,.4,'#ffd23d',bv=.12);box(.12,-.14,.62,.2,.22,.1,'#ff8a2e',bv=.03);box(.24,-.33,.76,.07,.05,.1,'#33241b',bv=.01)
elif K=='ic_neru':
    box(0,.1,-.75,2.2,1.3,.28,'#a5673a',bv=.06);box(0,.1,-.52,2.1,1.2,.26,'#ffffff',bv=.1);box(-.68,.1,-.28,.62,.85,.28,'#ffffff',bv=.13)
    for i in range(3):
        for j in range(2):box(-.08+i*.47,-.2+j*.58,-.28,.47,.58,.34,'#5f8fe0' if (i+j)%2 else '#fff0a8',bv=.1)
    vox(['.yyy.','..yyy','...yy','...yy','..yyy','.yyy.'],{'y':('#ffe05a',1)},.2,.3,.45)
    for o in list(sc.objects)[-28:]:
        if o.type=='MESH' and abs(o.dimensions.x-.196)<.01:o.location.x+=.45;o.location.z+=.68
elif K=='ic_ie':
    box(0,0,-.5,1.7,1.1,1.1,'#fff3dc',bv=.05)
    for j in range(4):box(0,0,.16+j*.24,2.1-j*.5,1.35,.24,'#e8645a',bv=.05)
    box(0,-.56,-.68,.42,.1,.74,'#a5673a',bv=.03);box(.13,-.63,-.66,.07,.05,.07,'#ffd23d',bv=.01)
    for x in(-.56,.56):box(x,-.56,-.42,.36,.08,.36,'#ffe58a',.6,.03)
    box(.6,.2,.75,.24,.24,.5,'#c98a5a',bv=.03)
cd=bpy.data.cameras.new('c');cam=bpy.data.objects.new('c',cd);sc.collection.objects.link(cam);el=math.radians(8 if K[:2]=='ta' or K in('ue','sita') else 14);az=0 if K[:2]=='ta' or K in('ue','sita') else math.radians(-16)
if K[:4]=='maru':el,az=math.radians(52),0
if K=='wa':el,az=math.radians(16),0
if K in('pad','pad0','furu','yuka'):el,az=(math.radians(18) if K=='yuka' else 0),0
cam.location=(9*math.sin(az)*math.cos(el),-9*math.cos(az)*math.cos(el),9*math.sin(el));cam.rotation_euler=(math.pi/2-el,0,az);cd.type='ORTHO';cd.ortho_scale=2.9 if K[:4]!='maru' else 2.6;cd.ortho_scale=3.9 if K in('pad','pad0','furu','yuka') else cd.ortho_scale;sc.camera=cam
def sun(e,rx,rz,c='#ffffff',an=.3):
    l=bpy.data.lights.new('l','SUN');l.energy=e;l.color=rgb(c)[:3];l.angle=an;o=bpy.data.objects.new('l',l);o.rotation_euler=(math.radians(rx),0,math.radians(rz));sc.collection.objects.link(o)
sun(2.6,42,-32,'#fff4e0');sun(1.1,70,50,'#cfe0ff');sun(1.6,-60,10,'#e8f0ff')
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.82,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.42
sc.render.engine='CYCLES';sc.cycles.samples=32;sc.cycles.use_denoising=True;sc.render.film_transparent=True;sc.render.resolution_x=sc.render.resolution_y=560;sc.view_settings.view_transform='Standard';sc.view_settings.exposure=-.35;sc.render.filepath=OUT;bpy.ops.render.render(write_still=True)
