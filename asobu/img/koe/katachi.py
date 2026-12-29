# 弱点の形（三角・丸・四角×赤・青・黄）と、くもった石の版。Blender(bpy)
import bpy,math,sys
C={'r':'#ef3b36','b':'#2b7cf0','y':'#ffc81f','g':'#9a9fae'}
def lin(h):
    h=h.lstrip('#');f=lambda v:((v+.055)/1.055)**2.4 if v>.04 else v/12.92
    return tuple(f(int(h[i:i+2],16)/255) for i in(0,2,4))+(1,)
def mat(c,r=.35,em=0):
    m=bpy.data.materials.new('m');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=lin(c);b.inputs['Roughness'].default_value=r
    if em:b.inputs['Emission Color'].default_value=lin(c);b.inputs['Emission Strength'].default_value=em
    return m
def poly(s,R):
    if s=='t':return [(R*1.12*math.sin(a),R*1.12*math.cos(a)-R*.2) for a in(0,2*math.pi/3,4*math.pi/3)]
    if s=='s':return [(-R*.86,R*.86),(R*.86,R*.86),(R*.86,-R*.86),(-R*.86,-R*.86)]
    return [(R*math.sin(2*math.pi*i/12+.26),R*math.cos(2*math.pi*i/12+.26)) for i in range(12)]
def slab(s,R,y0,y1,m,bv):
    p=poly(s,R);n=len(p);v=[(x,y0,z) for x,z in p]+[(x,y1,z) for x,z in p]
    f=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    me=bpy.data.meshes.new('x');me.from_pydata(v,[],f);me.validate();o=bpy.data.objects.new('x',me);bpy.context.collection.objects.link(o)
    import bmesh;b=bmesh.new();b.from_mesh(me);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(me)
    d=o.modifiers.new('b','BEVEL');d.width=bv;d.segments=4;d.limit_method='ANGLE';d.angle_limit=.3;me.materials.append(m);return o
def shade(h,k):
    h=h.lstrip('#');return '#'+''.join('%02x'%max(0,min(255,int(int(h[i:i+2],16)*k+(255*(k-1) if k>1 else 0)*.35))) for i in(0,2,4))
def go(s,c,out):
    bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
    h=C[c]
    slab(s,1.0,-.18,.3,mat(shade(h,.72)),.09)       # ふち
    slab(s,.80,-.38,.0,mat(h,.3,.12),.12)            # 色の面
    if c!='g':
        slab(s,.46,-.5,-.1,mat(shade(h,1.18),.25,.25),.1) # まん中のもり上がり
    for x,y,z,e,sz in((-3,-5,5,520,3),(4,-4,1,150,4),(0,3,4,200,3)):
        l=bpy.data.lights.new('l','AREA');l.energy=e;l.size=sz;o=bpy.data.objects.new('l',l);o.location=(x,y,z);sc.collection.objects.link(o)
        from mathutils import Vector
        o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.8,.88,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.55
    ca=bpy.data.cameras.new('c');ca.type='ORTHO';ca.ortho_scale=2.75;o=bpy.data.objects.new('c',ca);o.location=(-2.2,-8,2.2);o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o);sc.camera=o
    sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=48;sc.cycles.use_denoising=True;sc.render.film_transparent=True;sc.view_settings.view_transform='Standard'
    sc.render.resolution_x=sc.render.resolution_y=320;sc.render.filepath=out;bpy.ops.render.render(write_still=True)
for s in 'tms':
    for c in 'rbyg':go(s,c,'%s%s.png'%(s,c))
