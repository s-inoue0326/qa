# 石にかくれた形：灰色のブロックを形に積む（細かくして、丸の角を落とす）
src=open('katachi.py').read().split("for s in 'tms':")[0]
exec(src)
import random
def inside(s,x,z):
    if s=='s':return abs(x)<.9 and abs(z)<.9
    if s=='m':return x*x+z*z<.98
    return z>-.85 and abs(x)<(1.05-z)*.56
_slab=slab
def rock(s):
    random.seed(7);n=.135;ms=[mat(c,.9) for c in('#8b8f9c','#a1a5b1','#767a88','#b4b7c0')]
    k=int(1.2/n)+1
    for i in range(-k,k+1):
        for j in range(-k,k+1):
            x,z=i*n,j*n
            if inside(s,x,z):
                d=random.uniform(.35,.75);bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-d/2+.2,z));o=bpy.context.object;o.scale=(n*.98,d,n*.98);bpy.ops.object.transform_apply(location=False,scale=True)
                v=o.modifiers.new('b','BEVEL');v.width=.02;v.segments=2;o.data.materials.append(random.choice(ms))
cnt=0
def slab(s,*a):
    global cnt
    cnt+=1
    if cnt%2:rock(s)
for s in 'tms':go(s,'g','%sg.png'%s)
