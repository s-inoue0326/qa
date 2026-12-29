# 「画面は ひみつ（×）」「声で 伝える（○）」の絵。タブレットとふきだしの立体。Blender(bpy)。python himitsu.py → ng.png ok.png
src=open('katachi.py').read().split("for s in 'tms':")[0]
exec(src)
_slab=slab;n=[0];K=['']
def box(x,y,z,a,b,c,m,bv=.06,ry=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z),rotation=(0,ry,0));o=bpy.context.object;o.scale=(a,b,c);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    d=o.modifiers.new('b','BEVEL');d.width=bv;d.segments=4;o.data.materials.append(m);return o
def ng():
    box(0,.1,0,1.9,.22,1.5,mat('#3b4666',.5),.1);box(0,-.03,0,1.62,.06,1.2,mat('#bfe6ff',.3,.15),.02)
    box(-.4,-.1,.0,.42,.14,.42,mat(C['b'],.35),.05);box(.42,-.1,0,.42,.14,.42,mat(C['y'],.35),.05)
    r=mat('#ff3b30',.35,.12)
    for a in(.785,-.785):box(0,-.45,0,2.35,.26,.36,r,.1,a)
def ok():
    w=mat('#fffdf5',.5)
    box(0,.1,.2,1.9,.3,1.3,w,.16);box(-.55,.1,-.55,.34,.3,.34,w,.05,.785)
    for i,h in enumerate((.35,.7,.95,.55,.3)):box(-.6+i*.3,-.12,.2,.17,.16,h,mat('#25b35a',.35,.1),.05)
def slab(s,*a):
    n[0]+=1
    if n[0]%2:globals()[K[0]]()
for k in('ng','ok'):K[0]=k;go('s','g',k+'.png')
