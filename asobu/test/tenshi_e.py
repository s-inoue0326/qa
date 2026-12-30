# 鎧の天使（7人の下書き／1人は細かく）を Blender で作る。python(bpy) tenshi_e.py <名前,…> [大きさ] [samples]　→ /tmp/an/<名前>.png。面のある板と刃の組み方は大魔王（トップ画_大魔王/作り方/king2.py）と同じ言葉でそろえる
import bpy,bmesh,sys,math,random
from mathutils import Vector as V
NM=sys.argv[1].split(','); SZ=int(sys.argv[2]) if len(sys.argv)>2 else 700; SP=int(sys.argv[3]) if len(sys.argv)>3 else 40; PO=sys.argv[4] if len(sys.argv)>4 else ''   # PO＝ゲームに入れる姿：idle・sleep・joy（羽を少したたむ。名前_姿.png）
W=dict(w='#f4efe2',W='#dfe3ec',s='#aab4c8',S='#7c88a4',g='#c98a1c',G='#f3bd3c',n='#2b355c',k='#1d2440',c='#f7f3ea')
T={ # 布, 光る石, 顔, 武器, たてがみ2色
 'lion1': dict(m='#2f6fc4',M='#1f4c94',v='#49c6ff',head='lion',wp='sasa',fur=('#f3e6cf','#f7ddb0'),mane=('#2f6fc4','#5a9ce6','#1f4c94')),   # ササエル：横に下ろした盾、背中の槍
 'f_ryu': dict(m='#2f6fc4',M='#1f4c94',v='#49c6ff',wp='sasa',mane=('#2f6fc4','#5a9ce6','#1f4c94'),head='ryu',fur=('#eef2fa','#5a9ce6')),
 'f_washi': dict(m='#2f6fc4',M='#1f4c94',v='#49c6ff',wp='sasa',mane=('#2f6fc4','#5a9ce6','#1f4c94'),head='washi',fur=('#f7f3ea','#3a78cc')),
 'f_ookami': dict(m='#2f6fc4',M='#1f4c94',v='#49c6ff',wp='sasa',mane=('#2f6fc4','#5a9ce6','#1f4c94'),head='ookami',fur=('#e9eef8','#ffffff')),
 'f_kishi': dict(m='#2f6fc4',M='#1f4c94',v='#49c6ff',wp='sasa',mane=('#2f6fc4','#5a9ce6','#1f4c94'),head='kishi',fur=('#dfe3ec','#aab4c8')),
 'f_hito': dict(m='#2f6fc4',M='#1f4c94',v='#49c6ff',wp='sasa',mane=('#2f6fc4','#5a9ce6','#1f4c94'),head='hito',fur=('#F9CDA8','#F3BE62')),
 'f_robo': dict(m='#2f6fc4',M='#1f4c94',v='#49c6ff',wp='sasa',mane=('#2f6fc4','#5a9ce6','#1f4c94'),head='robo',fur=('#dfe3ec','#2f6fc4')),
 'ken':  dict(m='#2f6fc4',M='#1f4c94',v='#49c6ff',head='lion',wp='sword'),
 'yari': dict(m='#5aa7d8',M='#3a7fb4',v='#aef0ff',head='eagle',wp='spear'),
 'tsue': dict(m='#3f9a5c',M='#2a7242',v='#8dff9e',head='deer',wp='staff'),
 'hono': dict(m='#c9402e',M='#962a20',v='#ff9a3a',head='dragon',wp='flame'),
 'yumi': dict(m='#7a56b8',M='#573a8c',v='#d9a6ff',head='owl',wp='bow'),
 'tate': dict(m='#c98a2c',M='#96631a',v='#ffe07a',head='bull',wp='shield'),
 'ono':  dict(m='#3c8f97',M='#28686f',v='#8ffff0',head='wolf',wp='axe')}
# 7人。c＝よろい4色（主・明るい主・関節・関節の影）、t＝ふち2色、fe＝羽3色、ft＝羽先、b＝体の倍率(横,奥,縦)、hs＝頭の倍率、low＝下半身、wg＝羽の形、ha＝後ろの輪、kb＝かぶと
S7={
 'sasaeru': dict(shippo=1,em='yama',m='#f4efe2',M='#cfdcf2',v='#7fd8ff',c=('#2468d6','#4b8df0','#7f9cc8','#4a628e'),t=('#a8741c','#f3bd3c'),fe=('#2f74dc','#4f94f2','#1f55b4'),ft='#f4f8ff',head='ookami',eye='#ffb52e',fur=('#5f86c4','#f2f6ff'),mane=('#2458b4','#5a9ce6','#1b4a9c'),wp='sasa',b=(1.14, 1.05, 1),hs=1.04,low='legs',wg='tsubasa',ha='maru',kb=0),
 'kazoeru': dict(em='honoo',m='#ffd9a0',M='#f7b45a',v='#ffcf3a',c=('#cf2f26','#ec5a40','#8a4a44','#5c2a2a'),t=('#a8641c','#ffc545'),fe=('#c92c22', '#e6503a', '#9c1f1a'),ft='#ffb347',head='ryu',fur=('#de4a38','#ffd9a0'),mane=('#f2843a','#ffb347','#a82420'),wp='ken1',b=(0.8, 0.92, 1.08),hs=1.0,low='legs',wg='honoo',ha='nashi',kb=0,tail=1),
 'oboeru': dict(em='happa',m='#f2e3b4',M='#d8c088',v='#ffd84a',c=('#2f8f4a','#55b868','#6d7f5a','#46583c'),t=('#7a4e22','#c98f4a'),fe=('#3a9c52','#67c474','#24733a'),ft='#d6ec8a',head='zou',fur=('#8fb89a','#dcebd6'),mane=('#2f8f4a','#67c474','#24733a'),wp='tsuchi',b=(1.52, 1.3, 0.9),hs=1.28,low='legs',wg='happa',ha='nashi',kb=2),
 'kangaeru': dict(em='hoshi',m='#5b6cc0',M='#3a478e',v='#7fc4ff',c=('#3644a8','#5668d0','#9fabd2','#6a76a4'),t=('#8492b8','#dfe6f6'),fe=('#3c4ab0','#5a6cd2','#2c3890'),ft='#dfe6f6',head='fukurou',fur=('#4a5ab0','#e4e9f8'),mane=('#26307c','#5b6cc0','#dfe6f6'),wp='tsue1',b=(.80,.9,1.16),hs=1.06,low='robe',wg='manto',ha='mikazuki',kb=0),
 'kotaeru': dict(em='hane',m='#fff0cf',M='#f7cf8a',v='#5fe0c8',c=('#e8741c','#ff9a3c','#8a5a3a','#5e3a26'),t=('#7a3f1c','#ffd35a'),fe=('#ea7a20','#ffa94a','#b85212'),ft='#5e3018',head='washi',fur=('#fff3dc','#e8741c'),mane=('#e8741c','#ffb050','#b85212'),wp='yumi1',b=(0.92, 0.95, 1.0),hs=1,low='tori',wg='taka',ha='nashi',kb=0),
 'tsutaeru': dict(em='hi',m='#ffffff',M='#e8eef6',v='#4fc4ff',c=('#f2c21c','#ffdc50','#b89a5a','#86703c'),t=('#c9a05a','#fff6dc'),fe=('#f4c628', '#ffdf63', '#dba414'),ft='#ffffff',head='lion',fur=('#ffe9a8','#fffaf0'),mane=('#c47a1c', '#e09a2c', '#9a5a14'),wp='hata',b=(.92,.95,.92),hs=1.02,low='yotsu',wg='tate',ha='hi',kb=0),
 'totonoeru': dict(em='akari',m='#f3d9f7',M='#d3aee4',v='#ff9ad0',c=('#7d3fb8','#a468dc','#a894c4','#74608f'),t=('#a86a86','#f7c6cf'),fe=('#8a4cc6','#b57ee6','#64309c'),ft='#f7d9f0',head='neko',fur=('#c9a2e6','#f7ecfb'),mane=('#7d3fb8','#b57ee6','#f3d9f7'),wp='akari',b=(1.16, 1.12, 0.92),hs=1.42,low='robe2',wg='hanabira',ha='tama',kb=2)}
def lin(h): h=h[1:]; return tuple((lambda c: c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4)(int(h[i:i+2],16)/255) for i in (0,2,4))
MM={}
def mat(h,e=0,met=0):
    if (h,e,met) in MM: return MM[(h,e,met)]
    m=bpy.data.materials.new('m'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; c=lin(h); b.inputs['Roughness'].default_value=.34 if met else .55; b.inputs['Metallic'].default_value=met; b.inputs['Specular IOR Level'].default_value=.3
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=.9; n.inputs['Detail'].default_value=6; r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.3; r.color_ramp.elements[1].position=.72
    r.color_ramp.elements[0].color=(*[x*.95 for x in c],1); r.color_ramp.elements[1].color=(*[min(1,x*1.02) for x in c],1); tc=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],n.inputs['Vector']); nt.links.new(n.outputs['Fac'],r.inputs['Fac']); nt.links.new(r.outputs['Color'],b.inputs['Base Color'])
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.10; nt.links.new(n.outputs['Fac'],bp.inputs['Height']); nt.links.new(bp.outputs['Normal'],b.inputs['Normal'])
    if e: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=e
    MM[(h,e,met)]=m; return m
P={}
def col(c): return P.get(c,W.get(c,c))
def H(pts,c,e=0,b=.13):
    bm=bmesh.new(); vs=[bm.verts.new(V(p)) for p in pts]; r=bmesh.ops.convex_hull(bm,input=vs); bmesh.ops.delete(bm,geom=[g for g in set(r['geom_interior']+r['geom_unused']) if isinstance(g,bmesh.types.BMVert)],context='VERTS'); bmesh.ops.dissolve_limit(bm,angle_limit=.06,verts=bm.verts[:],edges=bm.edges[:])
    if b: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=b,segments=2,profile=.6,affect='EDGES',clamp_overlap=True)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); me=bpy.data.meshes.new('k'); bm.to_mesh(me); bm.free(); me.materials.append(mat(col(c),e,.55 if c in 'gG' else .35 if c in 'sSW' and len(c)==1 else 0)); o=bpy.data.objects.new('k',me); bpy.context.scene.collection.objects.link(o); return o
def blade(a,b,w,t,c,e=0,belly=.32,w0=.55,tip=.04,bv=.10):
    a,b=V(a),V(b); d=b-a; n=V((-d.z,0,d.x)); n=n.normalized() if n.length>.01 else V((1,0,0)); Q=[]
    for f,k in ((0,w0),(belly,1),(1,tip)): m=a+d*f; Q+=[m+n*w*k/2,m-n*w*k/2,m+V((0,-t*k/2,0)),m+V((0,t*k/2,0))]
    return H(Q,c,e,bv)
def chain(pts,rs,c,gap=.06):
    for i in range(len(pts)-1):
        a,b=V(pts[i]),V(pts[i+1]); d=b-a; a2=a+d*gap; q=d.normalized(); u=q.cross(V((0,1,0))); u=u.normalized() if u.length>.01 else V((1,0,0)); w=q.cross(u); Q=[]
        for m,r in ((a2,rs[i]),(b,rs[i+1])): Q+=[m+(u*math.cos(j*math.pi/3+.52)+w*math.sin(j*math.pi/3+.52))*r for j in range(6)]
        H(Q,c[i%len(c)],0,.12)
def B(cx,cy,cz,sx,sy,sz,c,e=0,b=.16): return H([(cx+x*sx/2,cy+y*sy/2,cz+z*sz/2) for x in (-1,1) for y in (-1,1) for z in (-1,1)],c,e,b)
def M(f): [f(q) for q in (-1,1)]
def plate(poly,y,t,c,ridge=0,e=0,b=.13):
    Q=[(x,y-t/2,z) for x,z in poly]+[(x,y+t/2,z) for x,z in poly]
    if ridge: cx=sum(p[0] for p in poly)/len(poly); zs=[p[1] for p in poly]; Q+=[(cx,y-t/2-ridge,max(zs)*.72+min(zs)*.28),(cx,y-t/2-ridge,max(zs)*.3+min(zs)*.7)]
    return H(Q,c,e,b)
X=lambda q,l: [(q*a,b) for a,b in l]
def rim(poly,y,w,c='G'):   # 板のふちの金の線
    n=len(poly); cx=sum(p[0] for p in poly)/n; cz=sum(p[1] for p in poly)/n
    for i in range(n):
        a,b=poly[i],poly[(i+1)%n]; f=lambda p:(p[0]+(cx-p[0])*w,p[1]+(cz-p[1])*w); plate([a,b,f(b),f(a)],y,.7,c,0,0,.07)
def legs():
    def L(q):
        B(q*3.5,-.6,1.1,4.6,6.4,2.2,'S'); H([(q*3.5+x,y,z) for x in (-2.1,2.1) for y,z in ((-4.3,.2),(-4.3,1.3),(-2.6,2.9),(1.6,3.2),(1.6,.2))],'w'); plate(X(q,[(1.8,1.2),(5.2,1.2),(3.5,3.2)]),-4.1,.8,'G',.3)
        chain([(q*3.3,.2,2.4),(q*3.2,.2,7.4)],[2.0,2.3],'S')
        s=X(q,[(1.5,2.8),(5.2,2.8),(5.8,6.6),(3.5,8.4),(1.1,6.6)]); plate(s,-2.0,1.8,'w',.9); rim(s,-2.9,.16); EM or plate(X(q,[(2.9,4.0),(4.1,4.0),(4.1,6.0),(2.9,6.0)]),-3.7,.4,'v',0,1.6,.04)
        plate(X(q,[(1.6,8.6),(3.5,6.9),(5.4,8.6),(3.5,10.4)] if not EM else [(1.6,9.8),(1.6,7.8),(3.5,7.2),(5.4,7.8),(5.4,9.8)]),-2.6,1.8,'G' if not EM else 'W',.7)                      # ひざ
    M(L)
def skirt():
    for i in range(-5,6):                                                                             # 後ろの布
        x=i*1.5; blade((x*.8,2.6,13.0),(x*1.75,4.0,1.2+abs(i)*.5+(i%2)*.9),3.6,.9,('m','M')[i%2],0,.5,.75)
    c=[(-2.2,12.0),(2.2,12.0),(2.7,4.4),(0,2.2),(-2.7,4.4)]; plate(c,-2.8,.8,'m',.2); rim(c,-3.2,.13); EM or plate([(0,5.0),(1.0,6.6),(0,8.4),(-1.0,6.6)],-3.6,.6,'G',.2)
    def S(q):
        for i,(x0,x1,y,zz) in enumerate(((2.2,5.8,-2.4,6.6),(5.4,7.4,-.6,7.4))):
            for j in range(3):
                t=12.6-j*1.9; p=X(q,[(x0*.92+j*.2,t),(x1*.86+j*.45,t-.2),(x1*.90+j*.55,t-2.0),((x0+x1)/2+j*.5,t-2.9),(x0*.95+j*.25,t-2.0)]); plate(p,y-.5+j*.22,1.0,'wW'[(i+j)%2],.35); 
                rim(p,y-.62+j*.22,.14)
    M(S)
EM=None
def mon(k,x,y,z,s,c='v',e=.5):
    D=lambda *p:[(x+a*s,z+b*s) for a,b in p]; O=lambda a,b,r_,n=8:[(x+(a+r_*math.cos(2*math.pi*(i+.5)/n))*s,z+(b+r_*math.sin(2*math.pi*(i+.5)/n))*s) for i in range(n)]; L=lambda q:plate(q,y,.9,c,.15,e,.1)
    if k=='ashi': L(O(0,-.35,.62)); [L(O(a,b,.27)) for a,b in ((-.82,.25),(-.3,.72),(.3,.72),(.82,.25))]
    if k=='yama': L(D((-1.15,-.85),(.1,-.85),(-.15,.35),(-.45,1.0),(-.8,.3))); L(D((.28,-.85),(1.15,-.85),(.85,.1),(.6,.5),(.3,.05)))   # ふもとから ささえる山
    if k=='honoo': L(D((-.75,-.6),(0,-1.05),(.75,-.6),(.8,.1),(.35,1.15),(.05,.45),(-.3,.75),(-.8,.05)))
    if k=='happa': [L([(x+q*a*s,z+b*s) for a,b in ((.06,-1),(.75,-.35),(.8,.35),(.06,1.1))]) for q in (-1,1)]
    if k=='hoshi': [plate([(x+math.cos(a+d)*rr*s,z+math.sin(a+d)*rr*s) for d,rr in ((-.63,.46),(0,1.15),(.63,.46),(math.pi,.02))],y,.9,c,0,e,.06) for a in (math.radians(90+j*72) for j in range(5))]
    if k=='hane': [L([(x+q*a*s,z+(b-.75+i*.62)*s) for a,b in ((.02,-.35),(.95,.25),(.95,.72),(.02,.12))]) for i in range(3) for q in (-1,1)]
    if k=='hi': L(O(0,0,.6)); [blade((x+.8*s*math.cos(a),y,z+.8*s*math.sin(a)),(x+1.3*s*math.cos(a),y,z+1.3*s*math.sin(a)),.42*s,.8,c,e) for a in (math.pi*j/4 for j in range(8))]
    if k=='akari': L(D((-.62,-.7),(.62,-.7),(.75,0),(0,1.15),(-.75,0)))
def torso():
    chain([(0,.4,11.8),(0,.2,15.0),(0,0,20.0)],[4.4,4.0,4.8],'S')
    p=[(-5.2,12.0),(5.2,12.0),(5.0,13.8),(-5.0,13.8)]; plate(p,-1.4,5.2,'g',.3); B(0,-4.4,12.9,3.0,1.0,1.9,'G')
    for i in range(2): M(lambda q: plate(X(q,[(.15,14.0+i*1.6),(4.2,14.3+i*1.6),(4.6,15.9+i*1.6),(.15,15.4+i*1.6)]),-1.7,4.4,'Ww'[i],.4))
    def C(q):
        a=X(q,[(.12,16.0),(3.8,16.2),(6.4,18.6),(6.6,21.2),(3.4,22.6),(.12,22.2)]); plate(a,-1.6,5.2,'w',1.4); plate(X(q,[(1.5,21.0),(6.2,20.4),(6.0,21.6),(1.5,22.3)]),-4.7,1.0,'G',.3); plate(X(q,[(2.6,16.6),(4.2,16.8),(6.0,18.8),(5.2,18.9)]),-4.7,.8,'G',.2)
        plate(X(q,[(4.2,17.6),(5.6,19.2),(5.5,20.2),(4.0,20.0)]),-5.0,.5,'W',.2)
    M(C); hz=20.7                                                                                      # 胸の石：大魔王の胸の穴と同じ形。こちらは満ちている
    if EM: plate([(2.9*math.cos(math.pi*(i+.5)/4),hz+2.9*math.sin(math.pi*(i+.5)/4)) for i in range(8)],-4.9,1.2,'G',.3); plate([(2.35*math.cos(math.pi*(i+.5)/4),hz+2.35*math.sin(math.pi*(i+.5)/4)) for i in range(8)],-5.6,.8,'k'); mon(EM,0,-6.2,hz,1.75)
    for r,c,y,e in () if EM else ((3.0,'g',-4.6,0),(2.45,'G',-5.2,0),(1.75,'v',-5.8,2.2)): plate([(-r,hz),(0,hz-r),(r,hz),(0,hz+r)],y,1.2,c,.35 if c!='g' else 0,e,.1)
    plate([(-3.4,22.0),(3.4,22.0),(2.6,24.4),(-2.6,24.4)],-1.4,4.6,'g',.3)
def shoulder(q):
    for i in range(4):
        a=(q*(5.2+i*.5),-1.6+i*.4,22.4-i*1.9); b=(q*(14.6-i*.9),-.8+i*.5,(26.2,22.6,19.0,15.8)[i]); blade(a,b,4.9-i*.5,4.6-i*.4,'wW'[i%2],0,.36,.85); blade((a[0]+q*.3,a[1]-2.0,a[2]+1.0-i*.1),(b[0]*.97,b[1]-1.0,b[2]+.2),.9,1.0,'G',0,.3,.7)
    H([(q*x,y,z) for x in (5.6,9.4) for y in (-4.4,2.4) for z in (18.6,22.8)]+[(q*7.6,-5.6,20.8)],'w'); EM or (plate(X(q,[(7.6,19.0),(9.2,20.8),(7.6,22.6),(6.0,20.8)]),-5.3,.9,'G',.3), plate(X(q,[(7.6,20.0),(8.4,20.8),(7.6,21.6),(6.8,20.8)]),-5.95,.4,'v',0,2,.04))
def arm(q,el,ha):
    chain([(q*8.2,-.4,19.4),el],[2.1,1.9],'S'); chain([el,ha],[2.0,1.9],'S',.04); e,h=V(el),V(ha); d=h-e
    for i,(f0,f1,r0,r1) in enumerate(((.10,.48,2.7,2.5),(.50,.86,2.6,2.8))): chain([e+d*f0,e+d*f1],[r0,r1],'wW'[i],0)
    chain([e+d*.84,e+d*.94],[2.95,2.95],'G',0); B(e.x,e.y-.9,e.z+.2,3.0,3.4,2.6,'G'); H([h+V((x,y,z)) for x in (-1.5,1.5) for y in (-1.5,1.3) for z in (-1.4,1.4)],'n')
    for i in range(4): B(h.x+(-1.15+i*.77),h.y-1.5,h.z-.1,.66,.8,2.2,'s',0,.12)
def wing(q):
    R=(q*5.0,4.4,20.5); J=(q*11.5,5.4,31.0); E=(q*15.5,6.0,37.0); chain([R,J,E],[1.9,1.7,1.1],('W','G')); blade((q*11.2,4.6,30.4),(q*11.8,4.2,36.2),2.0,1.6,'G')
    for r,(n,L,y,w,cs) in enumerate(((12,1.0,7.4,3.7,('w','W','c')),(10,.66,6.5,3.2,('W','w','c')),(8,.38,5.7,2.7,('w','c','W')))):
        for i in range(n):
            f=i/(n-1); a=V(R).lerp(V(J),min(1,f*2.0)) if f<.5 else V(J).lerp(V(E),(f-.5)*2); an=math.radians(-100+f*158); ln=(15+10.5*math.sin(f*2.6))*L; b=a+V((q*math.cos(an)*ln,0,math.sin(an)*ln)); a=a.copy(); a.y=b.y=y+i*.07; blade(a,b,w,.8,cs[i%3],0,.70,.45,.52)
            if r==0: m=a.lerp(b,.80); blade(m+V((0,-.35,0)),b*1.0+V((0,-.35,0)),w*.80,.7,'m',0,.45,.7,.62)
            if r==1 and i%2: m=a.lerp(b,.62); blade(m+V((0,-.4,0)),b+V((0,-.4,0)),w*.42,.6,'G',0,.4,.5,.2)
def halo(z,r=8.6):
    N=20
    for i in range(N):
        a0,a1=2*math.pi*i/N,2*math.pi*(i+.86)/N; H([V((R*math.cos(a),y,z+R*math.sin(a))) for a in (a0,a1) for R in (r-.55,r+.55) for y in (4.6,5.5)],'gG'[i%2],.25)
        if i%5==0: a=math.pi*(i/10+.5); blade((r*1.05*math.cos(a),5,z+r*1.05*math.sin(a)),(r*1.42*math.cos(a),5,z+r*1.42*math.sin(a)),1.3,.8,'G',.25)
def toji(q,x,z,y,w=1.7,c='#22305c'):   # とじた目。よろこぶ＝上へ、やすむ＝下への弧
    s=1 if PO=='joy' else -1; Z_=[(-w,-.55*s),(-w*.45,.45*s),(w*.45,.45*s),(w,-.55*s)]
    [H([(q*(x+a[0]),yy,z+a[1]+d) for yy in (y-.5,y+.3) for d in (-.33,.33)]+[(q*(x+b[0]),yy,z+b[1]+d) for yy in (y-.5,y+.3) for d in (-.33,.33)],c,0,.05) for a,b in zip(Z_,Z_[1:])]
def eyes(z,x=2.35,w=1.75,h=1.75,y=-5.0,iris='v'):
    if EM and PO in ('sleep','joy'): return M(lambda q:toji(q,x,z,y-.3,w*1.05))
    if EM: iris=P['eye']; h*=1.08   # おだやかな目：まぶたを少し下ろす
    def E(q):
        plate(X(q,[(x-w,z-h*.85),(x+w*.8,z-h*.7),(x+w,z+h*.78),(x-w*.9,z+h*.80)]),y,.7,'c',0,0,.16); B(q*(x-.12),y-.45,z-.02,1.85,.5,2.5,'k',0,.14); B(q*(x-.12),y-.72,z-.32,1.35,.35,1.55,iris,.7,.12); B(q*(x-.12)-.32,y-.98,z+.62,.6,.25,.6,'#ffffff',.6,.05)
        plate(X(q,[(x-w*1.0,z+h*(1.02+(.10 if EM else 0))),(x+w*1.1,z+h*1.0),(x+w*1.15,z+h*1.34),(x-w*.9,z+h*(1.36+(.06 if EM else 0)))]),y-.5,1.2,P['fur'],.15)
    M(E)
def helm(z):   # ひたいの かぶと
    plate([(-5.6,z),(5.6,z),(5.0,z+2.6),(1.6,z+4.0),(-1.6,z+4.0),(-5.0,z+2.6)],-2.6,5.4,'w',.8); M(lambda q: plate(X(q,[(.6,z+.1),(5.9,z-.5),(6.3,z+1.1),(.9,z+1.5)]),-5.5,1.1,'G',.3)); plate([(-1.9,z+.8),(0,z-1.7),(1.9,z+.8),(0,z+4.6)],-6.2,1.3,'G',.4); plate([(-.95,z+.9),(0,z-.4),(.95,z+.9),(0,z+2.6)],-7.1,.5,'v',0,2.2,.04)
    M(lambda q: blade((q*4.6,-2.6,z+1.4),(q*8.6,-.6,z+6.6),2.3,1.6,'G')); blade((0,-4.2,z+3.4),(0,-1.4,z+8.6),2.2,2.4,'G',0,.3,.6)
def ookami2(Z,f,f2):   # おおかみ：細長い鼻づら、ひたいの こい色、目の上の白い点、下へ流れる白いほお毛
    dk=T_['mane'][2]; Mz=lambda w0,w1,z0,z1,y0,y1:[(x*w0,y0,z0) for x in (-1,1)]+[(x*w1,y1,z0-.5) for x in (-1,1)]
    H([(x*2.3,-4.3,Z-.2) for x in (-1,1)]+[(x*1.05,-11.4,Z-1.9) for x in (-1,1)]+[(x*1.25,-11.0,Z-3.3) for x in (-1,1)]+[(x*3.3,-4.3,Z-3.9) for x in (-1,1)],f2,0,.25)
    H([(x*1.25,-4.6,Z+.5) for x in (-1,1)]+[(x*.62,-11.3,Z-1.35) for x in (-1,1)]+[(x*.62,-11.0,Z-1.9) for x in (-1,1)]+[(x*1.4,-4.6,Z-.6) for x in (-1,1)],f,0,.12)      # 鼻すじ
    H([(x*1.5,-6.0,Z-3.6) for x in (-1,1)]+[(x*1.0,-8.8,Z-3.7) for x in (-1,1)]+[(x*.9,-8.2,Z-5.0) for x in (-1,1)]+[(x*1.8,-4.3,Z-5.6) for x in (-1,1)],f2,0,.2); B(0,-11.5,Z-1.75,1.75,1.0,1.15,'#1d2440',0,.28)
    M(lambda q:H([(q*a,y,z) for y in (-11.15,-6.0) for a,z in ((0,Z-3.0),(0,Z-3.22),(2.2,Z-2.55),(2.2,Z-2.78))],'#33456e',0,.03))
    plate([(-1.5,Z+4.3),(1.5,Z+4.3),(.9,Z+1.6),(0,Z+.5),(-.9,Z+1.6)],-5.0,1.0,dk,.4)
    for r_,(n,R0,R1,w_,y) in enumerate(((15,5.2,11.2,3.9,2.0),(11,4.9,8.9,3.4,.2))):
        for i in range(n):
            a=math.radians(-90+(i-(n-1)/2)*(250/(n-1))); u=1+.16*max(0,-math.sin(a))
            blade((R0*math.cos(a)*.95,y,Z+R0*math.sin(a)*.86),(R1*u*math.cos(a),y+1,Z-1.4+R1*u*math.sin(a)*.95),w_,2.2,T_['mane'][(i+r_)%3] if r_==0 else (f,T_['mane'][1])[i%2],0,.42,.85)
    M(lambda q:([blade((q*(3.6+i*.45),-3.4+i*.35,Z-.4-i*.7),(q*(8.0-i*1.35),-2.6+i*.2,Z-4.2-i*1.75),3.0-i*.2,1.6,(f2,'#dbe6f8')[i%2],0,.42,.9) for i in range(4)],   # ほお毛
        plate(X(q,[(2.0,Z+3.0),(3.6,Z+2.6),(3.6,Z+3.2),(2.2,Z+3.8)]),-6.0,.6,f2,0,0,.12),
        blade((q*3.7,-2.4,Z+3.0),(q*5.9,-2.0,Z+12.4),4.7,2.6,T_['mane'][0],0,.26,.95,.05), blade((q*3.95,-3.9,Z+4.2),(q*5.65,-3.4,Z+10.4),2.5,1.0,'#c9d8f2',0,.26,.95,.05), blade((q*2.6,-4.2,Z+3.8),(q*4.4,-3.8,Z+6.8),1.6,.9,f2,0,.4,.8))); eyes(Z+.75,2.75,1.5,1.3)
def head(k):
    Z=30.0; f=P['fur']; f2=P['fur2']
    H([(x*5.2,y,Z+z) for x in (-1,1) for y in (-4.6,3.8) for z in (-3.6,4.2)]+[(x*4.0,-4.4,Z-5.0) for x in (-1,1)]+[(x*4.0,2.4,Z-5.0) for x in (-1,1)],f,0,.5)
    if k=='lion':
        random.seed(3)
        for r,(n,R0,R1,w,y) in enumerate(((17,5.6,11.0,4.0,1.6),(15,5.0,9.1,3.6,-.6),(13,4.8,7.3,3.0,-2.4))):
            for i in range(n):
                a=math.radians(-62+i*(304/(n-1))+r*4); 
                if 62<math.degrees(a)<118 and r==2: continue
                R=R1*(1+random.uniform(-.06,.08))*(1.10 if math.sin(a)<0 else 1); blade((R0*math.cos(a)*.95,y,Z+.2+R0*math.sin(a)*.86),(R*math.cos(a),y+.9,Z+R*math.sin(a)*.94),w,2.6,T_['mane'][(i+r)%3],0,.42,.85)
        M(lambda q:(blade((q*4.2,-1.8,Z+3.8),(q*6.6,-1.2,Z+7.4),3.4,2.2,f,0,.45,.9,.5),blade((q*4.5,-2.7,Z+4.4),(q*6.1,-2.3,Z+6.7),1.8,1.2,'#e79a86',0,.45,.9,.5)))
        plate([(-1.2,Z+2.6),(1.2,Z+2.6),(1.5,Z-1.4),(-1.5,Z-1.4)],-5.3,1.6,f,.5); M(lambda q: plate(X(q,[(.05,Z-1.6),(2.9,Z-1.7),(3.4,Z-3.3),(2.0,Z-4.3),(.05,Z-3.9)]),-5.6,2.6,'c',.7)); plate([(-1.5,Z-1.0),(1.5,Z-1.0),(.9,Z-2.2),(0,Z-2.7),(-.9,Z-2.2)],-7.5,1.0,'#6b3b30',.25); plate([(-1.9,Z-4.0),(1.9,Z-4.0),(1.3,Z-5.7),(-1.3,Z-5.5)],-4.9,2.0,f2,.3)
        M(lambda q:[B(q*(1.7+j*.6),-7.35,Z-2.1-(j%2)*.4,.26,.2,.26,'#8a5a3c',0,.03) for j in range(3)]); eyes(Z+.6)
        M(lambda q: [H([(q*a,y,z) for y in (-8.1,-6.4) for a,z in l],'#5a3a34',0,.03) for l in (((.0,Z-3.05),(.0,Z-3.40),(1.3,Z-3.35),(1.3,Z-3.70)),((1.25,Z-3.35),(1.25,Z-3.70),(2.7,Z-2.55),(2.7,Z-2.85)))])   # 口：はしが上がる
    elif k in('eagle','owl'):
        eyes(Z+.4,2.5,2.0 if k=='owl' else 1.7,2.2 if k=='owl' else 1.6); H([(-1.7,-4.4,Z-.2),(1.7,-4.4,Z-.2),(-1.3,-4.4,Z-3),(1.3,-4.4,Z-3),(0,-8.0,Z-1.6),(0,-7.0,Z-4.2)],'G'); 
        for i in range(9): a=math.radians(-60+i*37.5); blade((4.6*math.cos(a),-.6,Z+4*math.sin(a)),(8.6*math.cos(a),.6,Z+7.6*math.sin(a)),3.6,2.2,(f,f2)[i%2],0,.45,.85,.2)
    elif k=='deer':
        eyes(Z+.6); H([(-2.2,-4.4,Z-.6),(2.2,-4.4,Z-.6),(-1.8,-7.2,Z-1.8),(1.8,-7.2,Z-1.8),(-1.7,-7.0,Z-4),(1.7,-7.0,Z-4),(-2,-4.4,Z-4.8),(2,-4.4,Z-4.8)],'c'); B(0,-7.5,Z-2.1,1.6,.7,.9,'#4a3028'); M(lambda q:(blade((q*4.8,-1,Z+2),(q*10,0,Z+3.4),2.8,1.6,f),chain([(q*3,0,Z+5),(q*5.6,0,Z+9.6),(q*5.2,0,Z+14.4)],[.8,.65,.2],'G'),chain([(q*5.4,0,Z+9.4),(q*8.8,0,Z+12.4)],[.6,.15],'G')))
    elif k=='dragon':
        eyes(Z+.6); H([(-2.6,-4.4,Z-.8),(2.6,-4.4,Z-.8),(-2.0,-7.8,Z-2.0),(2.0,-7.8,Z-2.0),(-2.0,-7.6,Z-4),(2.0,-7.6,Z-4),(-2.6,-4.4,Z-5),(2.6,-4.4,Z-5)],f2); M(lambda q:(B(q*1.0,-8.0,Z-2.2,.6,.5,.5,'k'),chain([(q*4,0,Z+4),(q*7.4,.6,Z+7.6),(q*8.2,1,Z+12.2)],[1.3,1.0,.1],'G'),blade((q*4.8,0,Z-.6),(q*9.8,1,Z+.8),3,1.4,f2),blade((q*4.6,0,Z-3),(q*8.4,1,Z-4.2),2.4,1.2,f2)))
    elif k=='bull':
        eyes(Z+.8); H([(-3.2,-4.4,Z-1),(3.2,-4.4,Z-1),(-2.8,-7.0,Z-1.8),(2.8,-7.0,Z-1.8),(-2.6,-6.9,Z-4.6),(2.6,-6.9,Z-4.6),(-3,-4.4,Z-5),(3,-4.4,Z-5)],f2); M(lambda q:(B(q*1.4,-7.2,Z-2.8,.8,.5,.7,'k'),chain([(q*4.6,0,Z+3.4),(q*9.4,0,Z+4.6),(q*11.4,-.4,Z+9.4)],[1.6,1.3,.1],('c',)),blade((q*4.8,-.6,Z+1),(q*9.4,0,Z-.6),2.6,1.6,f)))
    elif k=='wolf':
        eyes(Z+.6); H([(-2.0,-4.4,Z-.6),(2.0,-4.4,Z-.6),(-1.4,-8.0,Z-1.8),(1.4,-8.0,Z-1.8),(-1.4,-7.8,Z-3.8),(1.4,-7.8,Z-3.8),(-2.2,-4.4,Z-4.8),(2.2,-4.4,Z-4.8)],f2); B(0,-8.3,Z-2,1.7,.8,1.0,'k'); M(lambda q:(blade((q*3.6,-.8,Z+3.2),(q*6.2,0,Z+10.6),4.0,2.2,f,0,.3,.9),[blade((q*4.6,.2,Z-i*1.8),(q*(9-i*.8),1,Z-1.6-i*2.2),3,1.8,(f,f2)[i%2]) for i in range(3)]))
    elif k=='ryu':      # 竜：長い鼻づら、枝角、青いひれ
        H([(x*2.7,-4.3,Z-.7) for x in (-1,1)]+[(x*1.5,-9.6,Z-1.9) for x in (-1,1)]+[(x*1.9,-9.4,Z-3.5) for x in (-1,1)]+[(x*3.5,-4.3,Z-3.5) for x in (-1,1)]+[(0,-6.8,Z-.1)],f,0,.2); H([(x*2.8,-4.3,Z-3.7) for x in (-1,1)]+[(x*1.2,-8.4,Z-3.8) for x in (-1,1)]+[(x*.7,-7.8,Z-5.2) for x in (-1,1)]+[(x*2.4,-4.3,Z-5.6) for x in (-1,1)],f2 if EM else 'c',0,.2)
        plate([(-.8,Z+3),(.8,Z+3),(.55,Z-1),(-.55,Z-1)],-5.6,1.4,f2,.4); [blade((0,-5.4-i*1.2,Z+.6-i*.7),(0,-5.6-i*1.2,Z+2.2-i*.9),1.3,.9,'G') for i in range(3)]
        M(lambda q:(blade((q*.55,-9.5,Z-2.6),(q*1.15,-9.3,Z-2.2),.4,.3,'k'), blade((q*3.4,-5.4,Z-3.4),(q*7.4,-5.0,Z-5.2),1.0,.7,'G'), H([(q*a,y,z) for y in (-8.9,-6.0) for a,z in ((.1,Z-3.6),(.1,Z-3.85),(2.3,Z-3.1),(2.3,Z-3.35))],'#3a4a70',0,.03), chain([(q*3.4,-.4,Z+4.4),(q*6.4,.4,Z+7.6),(q*7.0,1,Z+12.0),(q*9.2,1,Z+15.0)],[1.25,1.05,.75,.1],'G'), chain([(q*6.8,.6,Z+9.4),(q*9.8,.6,Z+10.6)],[.7,.08],'G'), [blade((q*4.4,-.6+i*.5,Z+3.2-i*2.6),(q*(11.0-i*.9),1.2+i*.4,Z+5.2-i*3.6),3.8,1.6,T_['mane'][i%3],0,.45,.85,.2) for i in range(4)], [blade((q*3.2,-3.6,Z-3.9-i*.4),(q*(4.6+i),-3.2,Z-7.4-i*.6),1.6,1.1,T_['mane'][i],0,.4,.8) for i in range(2)]))
        eyes(Z+.9,3.0,1.6,1.6)
    elif k=='washi':    # わし：大きいくちばし、白い頭、青い冠羽
        eyes(Z+.7,2.9,1.7,1.6); H([(x*1.2,-4.3,Z+.3) for x in (-1,1)]+[(x*2.9,-4.3,Z-2.6) for x in (-1,1)]+[(0,-8.0,Z+.2),(-1.2,-9.6,Z-1.4),(1.2,-9.6,Z-1.4),(-.7,-9.6,Z-3.4),(.7,-9.6,Z-3.4),(0,-9.0,Z-5.4)],'#f2b233',0,.2); H([(x*2.5,-4.3,Z-2.8) for x in (-1,1)]+[(x*1.6,-4.3,Z-5.0) for x in (-1,1)]+[(0,-7.6,Z-4.0)],'#d8922a',0,.15); M(lambda q:B(q*.75,-9.35,Z-1.1,.38,.4,.38,'g',0,.08))
        for r_,(n,R0,R1,w_,y) in enumerate(((15,5.2,11.4,3.8,1.6),(13,4.8,8.6,3.4,-.6))):
            for i in range(n):
                a=math.radians(-66+i*(312/(n-1))); u=1.18 if math.sin(a)>.4 else 1; blade((R0*math.cos(a)*.95,y,Z+.2+R0*math.sin(a)*.86),(R1*u*math.cos(a),y+1,Z+R1*u*math.sin(a)*.95),w_,2.2,T_['mane'][(i+r_)%3] if r_==0 else ('w','W')[i%2],0,.5,.85,.3)
    elif k=='ookami' and EM: ookami2(Z,f,f2)
    elif k=='ookami':   # おおかみ：とがった耳、白い口もと、青いたてがみ
        H([(x*2.7,-4.3,Z-.4) for x in (-1,1)]+[(x*1.1,-11.0,Z-1.7) for x in (-1,1)]+[(x*1.4,-10.6,Z-3.3) for x in (-1,1)]+[(x*3.7,-4.3,Z-3.8) for x in (-1,1)],f2,0,.3); H([(x*1.6,-6.0,Z-3.5) for x in (-1,1)]+[(x*1.1,-8.4,Z-3.6) for x in (-1,1)]+[(x*1.0,-7.8,Z-4.9) for x in (-1,1)]+[(x*1.9,-4.3,Z-5.3) for x in (-1,1)],f,0,.2); B(0,-11.0,Z-1.7,2.0,1.1,1.3,'k',0,.3); M(lambda q: H([(q*a,y,z) for y in (-10.7,-6.0) for a,z in ((0,Z-3.05),(0,Z-3.3),(2.4,Z-2.5),(2.4,Z-2.75))],'#3a4a70',0,.03)); plate([(-1.1,Z+2.8),(1.1,Z+2.8),(1.3,Z-1),(-1.3,Z-1)],-5.0,1.2,f2,.5)
        for r_,(n,R0,R1,w_,y) in enumerate(((13,5.2,10.6,4.2,1.8),(11,4.9,8.6,3.6,-.4))):
            for i in range(n):
                a=math.radians(-75+i*(330/(n-1))); 
                if 35<math.degrees(a)<145: continue
                blade((R0*math.cos(a)*.95,y,Z+R0*math.sin(a)*.86),(R1*math.cos(a),y+1,Z-1.4+R1*math.sin(a)*.95),w_,2.4,T_['mane'][(i+r_)%3] if r_==0 else (f,'W')[i%2],0,.42,.85)
        M(lambda q:(blade((q*4.6,-3.4,Z+3.2),(q*(8.0 if EM else 9.4),-3.0,Z+(11.2 if EM else 13.6)),5.4,2.6,T_['mane'][0],0,.3,.95,.2),blade((q*5.1,-4.9,Z+4.4),(q*(7.5 if EM else 8.7),-4.5,Z+(9.6 if EM else 11.4)),2.8,1.0,'#ffd9cf',0,.3,.95,.12))); eyes(Z+.8,2.8,1.6,1.55)
    elif k in('kishi','robo'):
        g=k=='kishi'; H([(x*5.5,y,Z+z) for x in (-1,1) for y in (-4.2,3.8) for z in (-1.8,4.2)]+[(x*3.6,-5.2,Z-5.4) for x in (-1,1)]+[(x*4.6,2.6,Z-4.8) for x in (-1,1)],'w' if g else 'W',0,.4)
        if g:           # 騎士のかぶと：すき間から、やさしい目だけ見える
            plate([(-4.9,Z+2.9),(4.9,Z+2.9),(4.6,Z-1.4),(-4.6,Z-1.4)],-4.0,1.2,'#8fa3c4',0,0,.2); eyes(Z+.9,2.5,1.45,1.35,-5.0); M(lambda q:(None, plate(X(q,[(.12,Z-1.5),(4.7,Z-.9),(4.2,Z-4.2),(.12,Z-6.0)]),-5.2,1.6,'w',1.1), [B(q*(1.5+(i%2)*1.15),-6.55+(i%2)*.45,Z-2.6-(i//2)*1.15,.6,.5,.6,'#5a6a8c',0,.12) for i in range(4)], plate(X(q,[(.5,Z+2.4),(5.4,Z+2.2),(5.7,Z+3.5),(.5,Z+3.8)]),-5.3,1.0,'G',.3), [blade((q*5.0,-.6+i*.8,Z+2.8-i*2.0),(q*(10.6-i*1.2),1.6,Z+8.6-i*4.0),3.0,1.4,('w','W','G')[i],0,.35,.8) for i in range(3)])); plate([(-.5,Z+3),(.5,Z+3),(.35,Z-5.4),(-.35,Z-5.4)],-6.6,.8,'G',.3)
        else:           # 仮面：画面のような顔に、にっこりした目
            plate([(-4.6,Z+2.7),(4.6,Z+2.7),(5.0,Z),(3.6,Z-3.6),(-3.6,Z-3.6),(-5.0,Z)],-4.9,1.2,'G',.5,0,.3); plate([(-4.1,Z+2.3),(4.1,Z+2.3),(4.4,Z),(3.1,Z-3.1),(-3.1,Z-3.1),(-4.4,Z)],-5.6,.8,'#ffffff',.5,0,.2); blade((0,-6.4,Z+2.2),(0,-6.4,Z-1.0),1.0,.5,'G'); M(lambda q:[H([(q*x_,y,z_) for y in (-6.6,-6.0) for x_,z_ in l],'#22305c',0,.05) for l in (((1.0,Z-.1),(1.9,Z-.1),(2.0,Z+1.5),(2.7,Z+1.5)),((2.7,Z+1.5),(2.0,Z+1.5),(3.0,Z-.1),(3.9,Z-.1)),((0,Z-2.3),(0,Z-1.8),(1.3,Z-1.5),(1.3,Z-1.95)))]); M(lambda q:(blade((q*6.6,-.4,Z+1.2),(q*9.4,.6,Z+10.6),2.4,1.4,'w',0,.3,.9), blade((q*6.7,-1.3,Z+2.4),(q*8.9,-.2,Z+8.6),1.0,.8,'m')))
        for i in range(7): a=math.radians(90+(i-3)*17); blade((3.0*math.cos(a),2.4,Z+4),(13.4*math.cos(a)*(.95),4.0,Z+13.4*math.sin(a)),3.2,1.3,T_['mane'][i%3],0,.55,.7,.3)
    elif k=='hito':     # 人の顔：金の髪、やさしい目
        for i in range(12):
            for s_,(R1,y) in enumerate(((8.6,1.6),(7.0,-.8))): a=math.radians(-50+i*(280/11)); blade((4.4*math.cos(a),y,Z+.4+4.0*math.sin(a)),(R1*math.cos(a),y+.8,Z-.6+R1*math.sin(a)*(1.25 if math.sin(a)<0 else .95)),3.6,2.4,('#E9A94A','#F3BE62','#d9962e')[(i+s_)%3],0,.45,.85,.2)
        [blade((x,-4.2,Z+4.6),(x*1.12+(.5 if x>0 else -.5),-5.3,Z+1.9+abs(x)*-.12),2.5,1.2,('#E9A94A','#F3BE62')[i%2],0,.4,.9) for i,x in enumerate((-4.4,-2.7,2.7,4.4))]
        eyes(Z-.4,2.5,1.5,1.55); M(lambda q:(H([(q*a,y,z) for y in (-4.95,-4.4) for a,z in ((0,Z-3.6),(0,Z-3.95),(1.2,Z-3.2),(1.2,Z-3.5))],'#b4604c',0,.03),B(q*3.8,-4.7,Z-2.6,1.2,.2,.6,'#f0a08c',0,.05))); B(0,-4.9,Z-2.0,.7,.6,.7,f,0,.15)
    elif k=='zou':      # ぞう：大きい耳、長い鼻、短いきば
        eyes(Z+1.4,3.0,1.6,1.75); plate([(-2.4,Z+4.2),(2.4,Z+4.2),(1.9,Z-.6),(-1.9,Z-.6)],-5.0,1.6,f,.6); chain([(0,-5.2,Z-.2),(0,-7.4,Z-3.0),(0,-8.2,Z-6.4),(1.6,-8.8,Z-8.6),(4.0,-10.0,Z-9.0)],[2.1,1.75,1.45,1.2,1.0],(f,),0); [chain([(0,-7.6-i*.3,Z-3.6-i*1.7),(0,-7.7-i*.3,Z-4.0-i*1.7)],[1.95-i*.2,1.95-i*.2],(f2,),0) for i in range(3)]
        def EA(q):
            e=X(q,[(4.4,Z+4.2),(9.4,Z+6.6),(13.0,Z+3.4),(12.6,Z-2.6),(9.4,Z-7.0),(6.6,Z-5.4),(4.6,Z-1.4)]); plate(e,.4,1.4,f,.3); c_=(q*8.6,Z-.2); plate([(c_[0]+(a-c_[0])*.72,c_[1]+(b-c_[1])*.72) for a,b in e],-.5,.8,'M',.2); chain([(q*2.4,-5.0,Z-3.2),(q*3.4,-7.6,Z-4.6),(q*3.8,-9.0,Z-3.4)],[1.0,.8,.15],('#fff8e6',)); plate(X(q,[(10.4,Z-6.0),(11.6,Z-7.8),(10.4,Z-9.8),(9.2,Z-7.8)]),-.8,.8,'G',.3)
        M(EA); [blade(((i-2)*1.7,-1.5,Z+4.0),((i-2)*2.9,-.6,Z+(8.4 if i%2 else 10.2)),2.2,1.4,T_['mane'][i%3],0,.5,.8,.2) for i in range(5)]
    elif k=='fukurou':  # ふくろう：丸い顔の羽、大きい目、耳の羽
        for i in range(16): a=math.radians(-90+i*22.5+11); blade((3.6*math.cos(a),-3.2,Z+3.4*math.sin(a)),(8.0*math.cos(a),-1.6,Z+.2+7.0*math.sin(a)),3.0,1.4,(f2,f)[i%2],0,.55,.8,.35)
        M(lambda q:(plate([(q*2.7+2.75*math.cos(j*math.pi/4),Z+.9+2.75*math.sin(j*math.pi/4)) for j in range(8)],-5.2,1.0,f2,.2), *((toji(q,2.7,Z+.8,-6.3,1.7),) if PO in ('sleep','joy') else (plate([(q*2.7+2.0*math.cos(j*math.pi/4+.39),Z+.9+2.0*math.sin(j*math.pi/4+.39)) for j in range(8)],-5.9,.7,'k'), plate([(q*2.7+1.45*math.cos(j*math.pi/4+.39),Z+.7+1.45*math.sin(j*math.pi/4+.39)) for j in range(8)],-6.35,.5,'#ffd35a'), B(q*2.7,-6.7,Z+.75,1.2,.4,1.6,'k'), B(q*2.7-.4,-7.0,Z+1.3,.6,.25,.6,'#ffffff',.5,.05), plate([(q*2.7+2.3*math.cos(a),Z+.9+2.3*math.sin(a)) for a in (math.radians(d) for d in (28,60,90,120,152))],-6.9,.9,f,.1))), [blade((q*(3.4+j*.9),-1.8+j*.6,Z+4.0-j*.6),(q*(8.4+j*1.3),-.4,Z+11.6-j*2.6),2.8,1.6,T_['mane'][(j,2,1)[j]],0,.4,.9,.15) for j in range(3)]))
        H([(-1.1,-5.2,Z+.2),(1.1,-5.2,Z+.2),(-.9,-5.2,Z-2.0),(.9,-5.2,Z-2.0),(0,-7.6,Z-.8),(0,-7.0,Z-2.8)],'#f2b233',0,.12)
    elif k=='neko':     # ねこ：半分とじた、ねむそうで やさしい目
        M(lambda q:(blade((q*3.4,-1.6,Z+3.0),(q*6.4,-1.0,Z+9.6),4.8,2.4,f,0,.3,1.0,.2), blade((q*3.7,-2.9,Z+3.8),(q*6.0,-2.4,Z+8.2),2.6,1.0,'#f7b8d0',0,.3,1.0,.15), (toji(q,2.6,Z+.7,-5.0,1.5,'#3a2060') if PO=='joy' else [H([(q*x_,y,z_) for y in (-5.2,-4.5) for x_,z_ in l],'#3a2060',0,.05) for l in (((1.2,Z+.9),(1.5,Z+1.4),(2.6,Z+.1),(2.6,Z+.7)),((2.6,Z+.1),(2.6,Z+.7),(4.0,Z+.9),(3.7,Z+1.4)))]), [blade((q*3.6,-4.8,Z-1.6-i*.9),(q*8.0,-4.2,Z-1.2-i*1.5),.35,.3,'#ffffff') for i in range(2)], B(q*3.7,-4.75,Z-1.3,1.3,.25,.7,'#f7a8c8',0,.08), [blade((q*4.4,.2+i*.3,Z-1.0-i*1.6),(q*(8.2-i*.6),.8,Z-2.0-i*2.2),3.2,1.8,(f2,f)[i%2],0,.45,.85) for i in range(3)]))
        plate([(-2.2,Z-.6),(2.2,Z-.6),(2.6,Z-2.4),(1.4,Z-3.7),(-1.4,Z-3.7),(-2.6,Z-2.4)],-5.0,1.4,f2,.5); plate([(-.8,Z-.7),(.8,Z-.7),(0,Z-1.7)],-6.2,.7,'#d8609a',0,0,.08); M(lambda q:H([(q*a,y,z) for y in (-6.6,-5.6) for a,z in ((0,Z-2.1),(0,Z-2.45),(1.5,Z-1.9),(1.5,Z-2.25))],'#6a3a78',0,.03)); plate([(-1.4,Z+4.2),(0,Z+2.2),(1.4,Z+4.2),(0,Z+5.6)],-5.2,.8,f2,.2)
    if KB==1: helm(Z+3.6)
    elif KB==2: [blade((x*1.5,-4.6,Z+4.4),(x*3.4,-3.2,Z+7.4-abs(x)*.6),2.0,1.2,('G',P['ft'])[i%2],0,.5,.7,.2) for i,x in enumerate((-2,-1,0,1,2))]
    else:
        z=Z+3.4; M(lambda q: plate(X(q,[(.4,z+.6),(5.7,z+.9),(5.9,z+2.0),(.4,z+2.2)]),-5.0,1.2,'G',.2)); plate([(1.5*math.cos(math.pi*(i+.5)/4),z+1.6+1.5*math.sin(math.pi*(i+.5)/4)) for i in range(8)],-5.9,1.0,'G',.2); plate([(.95*math.cos(math.pi*(i+.5)/4),z+1.6+.95*math.sin(math.pi*(i+.5)/4)) for i in range(8)],-6.6,.5,'v',0,.6,.05)
KB=1
FUR=dict(lion=('#f0b553','#f7ddb0'),eagle=('#f4efe2','#c9b28a'),owl=('#d9d2e6','#a493c4'),deer=('#c08a58','#f0dcb8'),dragon=('#d8634a','#f0c890'),bull=('#8a5f42','#e2c4a0'),wolf=('#9fb4c4','#e6eef2'))
def sword(flame=False):   # 切っ先を下にして、両手を柄に
    y=-9.6; B(0,y,15.6,1.3,1.3,5.6,'n'); [B(0,y,13.6+i*1.3,1.55,1.55,.45,'G',0,.08) for i in range(4)]; H([(x,y+a,18.7+z*.8) for x,a,z in ((-1.5,0,0),(1.5,0,0),(0,-1.4,0),(0,1.4,0),(0,0,1.8),(0,0,-1.3))],'G')
    M(lambda q:(blade((q*.4,y,12.2),(q*6.6,y,13.6),2.0,1.7,'G',0,.3,.8,.35),blade((q*3.4,y-.3,12.4),(q*5.2,y-.3,10.4),1.2,1,'g'))); plate([(-1.5,12.3),(0,10.5),(1.5,12.3),(0,14.1)],y-1.0,1.0,'G',.3); plate([(-.8,12.3),(0,11.4),(.8,12.3),(0,13.2)],y-1.8,.4,'v',0,2.2,.03)
    def D(q):
        if flame: [blade((q*.2,y,12.6-i*2.6),(q*(3.4-i*.3),y,11.8-i*2.6+(2 if i%2 else 1)),2.6,1.2,('#ff9a3a','#ffc24a')[i%2],.8) for i in range(4)]
        H([(q*.1,y-.95,11.4),(q*.1,y+.7,11.4),(q*2.2,y,11.4),(q*2.4,y,9.4),(q*1.9,y,4.2),(q*.1,y-.8,.4),(q*.1,y+.4,.4),(q*.1,y,.1)],'W' if q<0 else 's',0,.07)
    M(D); H([(-.42,y-1.15,11),(.42,y-1.15,11),(0,y-.95,2.4),(0,y-.7,8)],'v',1.3,.03)
def pole(x,y,top,bot=.4): chain([(x,y,bot),(x,y,top)],[.55,.55],'n'); [chain([(x,y,z),(x,y,z+.7)],[.8,.8],'G',0) for z in (bot,bot+7,top-7,top-1)]
def tate(cx,y,z0,h,w):   # 大きい盾：地面に立てて、上に手をのせる
    p=[(cx-w,z0+h*.90),(cx,z0+h),(cx+w,z0+h*.90),(cx+w*.94,z0+h*.38),(cx,z0),(cx-w*.94,z0+h*.38)]; f=lambda a,k:[(cx+(x-cx)*k,z0+h*.55+(z-z0-h*.55)*k) for x,z in a]
    plate(p,y,1.6,'g',.3); plate(f(p,.88),y-.9,1.2,'w',0 if EM else .9)
    if EM: zc=z0+h*.55; plate(f(p,.70),y-1.9,.8,'m',.2); mon(EM,cx,y-2.9,zc,4.0,'w',0); return
    M(lambda q: (plate([(cx+q*a,b) for a,b in ((w*.16,z0+h*.84),(w*.70,z0+h*.80),(w*.66,z0+h*.42),(w*.16,z0+h*.17))],y-1.9,.8,'mM'[q>0],.3), blade((cx+q*w*.30,y-2.6,z0+h*.76),(cx+q*w*.74,y-2.2,z0+h*.86),1.3,.9,'G'), blade((cx+q*w*.24,y-2.6,z0+h*.30),(cx+q*w*.62,y-2.2,z0+h*.46),1.1,.8,'G')))
    for a,b in (((cx-w*1.02,z0+h*.92),(cx-w*.80,z0+h*.80)),((cx+w*1.02,z0+h*.92),(cx+w*.80,z0+h*.80))): plate([(a[0],a[1]),(b[0],a[1]),(b[0],b[1]),(a[0],b[1])],y-1.4,1.2,'G',.3)
    zc=z0+h*.55
    for r_,c,yy,e in ((3.1,'g',-2.3,0),(2.5,'G',-3.0,0),(1.7,'v',-3.7,1.8)): plate([(cx-r_,zc),(cx,zc-r_*1.2),(cx+r_,zc),(cx,zc+r_*1.2)],y+yy,1.1,c,.35 if e else 0,e,.1)
def senaka_yari():   # 背中の槍：左肩の後ろへ、ななめ
    a,b=V((9.5,3.6,4.0)),V((-10.5,3.2,36.5)); d=(b-a).normalized(); chain([a,b],[.62,.62],'n'); [chain([a.lerp(b,f),a.lerp(b,f+.02)],[.95,.95],'G',0) for f in (.02,.2,.78,.94)]
    n=V((-d.z,0,d.x)); blade(b-d*.4,b+d*11.5,3.8,1.6,'W',0,.3,.5); blade(b+V((0,-.8,0)),b+d*8+V((0,-.7,0)),.8,.6,'v',1.3); [blade(b+d*.4,b+d*4.0+n*q*3.4,1.6,1.1,'G') for q in (-1,1)]
def yari(x,y):   # 手に持つ槍：石づきを地面に、穂先は上
    chain([(x,y,-1.4),(x,y,33)],[.68,.68],'n'); [chain([(x,y,z),(x,y,z+.8)],[1.0,1.0],'G',0) for z in (.2,8,9.4,20,31.4)]; H([(x+a,y+b,33.6+c) for a,b,c in ((-1.7,0,0),(1.7,0,0),(0,-1.6,0),(0,1.6,0),(0,0,1.9),(0,0,-1.6))],'G'); plate([(x-.7,33.7),(x,32.8),(x+.7,33.7),(x,34.6)],y-1.5,.5,'v',0,2,.03)
    M(lambda q:(H([(x+q*.1,y-1.0,34.8),(x+q*.1,y+.7,34.8),(x+q*2.2,y,36.4),(x+q*1.7,y,41.0),(x+q*.05,y-.7,47.6),(x+q*.05,y+.4,47.6)],'W' if q<0 else 's',0,.07), blade((x+q*.9,y,34.0),(x+q*(3.2 if EM else 4.6),y,(35.0 if EM else 38.4)),1.9,1.3,'G'), blade((x+q*.9,y+.2,33.2),(x+q*(1.6 if EM else 3.6),y,31.4),1.4,1.0,'g'), blade((x+q*.4,y+.6,32.0),(x+q*2.0,y+1.0,25.0),1.9,.5,('m','M')[q>0],0,.5,.8,.4))); H([(x-.4,y-1.2,35.2),(x+.4,y-1.2,35.2),(x,y-.95,45.0),(x,y-.7,40)],'v',1.3,.03)
def weapon(k):
    if k=='sasa': arm(-1,(-11.8,-2.2,14.6),(-14.2,-7.2,14.0)); yari(-14.2,-7.9); arm(1,(12.2,-1.6,14.6),(12.6,-5.0,10.4)); tate(12.4,-7.6,2.4,19.6,6.6); EM and yubi(6.0,-9.4,13.2); return
    if k in('sword','flame'): arm(-1,(-11.0,-3.6,13.6),(-1.5,-9.4,16.9)); arm(1,(11.0,-3.6,13.6),(1.5,-9.8,14.5)); sword(k=='flame'); return
    arm(1,(11.4,-2.6,13.0),(12.6,-6.8,10.6)) if k!='shield' else arm(1,(10.6,-3.6,13.6),(7.2,-8.6,11.8)); arm(-1,(-11.6,-3.0,13.8),(-13.4,-7.0,15.4)) if k!='shield' else arm(-1,(-10.6,-3.6,13.6),(-7.2,-8.6,11.8)); x,y=-13.4,-7.2
    if k=='spear': pole(x,y,34); blade((x,y,33),(x,y,44),3.4,1.3,'W',0,.3,.5); [blade((x,y,34),(x+q*2.8,y,37.6),1.5,1,'G') for q in(-1,1)]; blade((x,y-.7,34),(x,y-.5,41),.7,.6,'v',1.4)
    if k=='staff': pole(x,y,32); [H([V((x+R*math.cos(a),y+d,35.6+R*math.sin(a))) for a in (math.radians(120+i*33),math.radians(120+i*33+28)) for R in (2.7,3.7) for d in(-.5,.5)],'G') for i in range(9)]; H([(x+a*1.5,y+b*1.5,35.6+c*2) for a,b,c in((1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1))],'v',1.8)
    if k=='axe': pole(x,y,33); [H([(x+q*.5,y+d,29) for d in(-.5,.5)]+[(x+q*.5,y+d,32) for d in(-.5,.5)]+[(x+q*5.6,y,26.6),(x+q*6.6,y,30.6),(x+q*5.6,y,34.6)],'W' if q<0 else 's') for q in(-1,1)]; blade((x,y,32),(x,y,38),2,1.2,'G'); B(x,y-.8,30.5,1.4,.8,1.4,'v',1.6)
    if k=='bow': [chain([(x,y,15.4),(x-1.4,y,15.4+q*5),(x+.4,y,15.4+q*10),(x+3.6,y,15.4+q*13.4)],[.8,.9,.7,.2],('G','w')) for q in(-1,1)]; chain([(x+3.4,y,2.2),(x+3.4,y,28.6)],[.13,.13],'v',0)
    if k=='shield':
        s=[(-6.6,15.6),(0,17.4),(6.6,15.6),(6.0,6.0),(0,.4),(-6.0,6.0)]; plate(s,-10.2,1.4,'w',1.0); rim(s,-11.0,.14); M(lambda q: plate(X(q,[(.8,14),(4.6,13.2),(4.2,7),(.8,3.6)]),-11.0,.9,'m',.3)); plate([(-2.2,10),(0,6.6),(2.2,10),(0,13.4)],-11.9,.9,'G',.3); plate([(-1.2,10),(0,8.2),(1.2,10),(0,11.8)],-12.6,.5,'v',0,2,.04)
# ---- 7人の、下半身・羽・輪・武器 ----
def robe(w0,w1,z0,n=9):   # すその長い衣：足は見えない
    for i in range(n):
        f=i/(n-1)*2-1; [blade((f*w0,y*(1-abs(f)*.6),13.6),(f*w1,y*1.5*(1-abs(f)*.6),z0+abs(f)*1.4+(i%2)*.8),w1*2.9/n,1.6,(('w','W') if y<0 else ('m','M'))[i%2],0,.72,.6,.62) for y in (3.0,-2.6)]
    c=[(-2.0,12.4),(2.0,12.4),(2.8,z0+3.4),(0,z0+1.2),(-2.8,z0+3.4)]; plate(c,-5.4,.8,'m',.2); rim(c,-5.9,.13)
def tori():     # 鳥の足
    skirt()
    def L(q):
        H([(q*3.2+x,y,z) for x in (-2.4,2.4) for y,z in ((-2.4,10.8),(2.4,10.8))]+[(q*3.4+x,y,6.4) for x in (-1.4,1.4) for y in (-1.6,1.4)],'w'); [blade((q*(2.0+i*1.3),-2.4,10.2),(q*(2.2+i*1.3),-2.6,5.2),1.8,1.0,('W','m')[i%2]) for i in range(3)]; chain([(q*3.4,0,7.0),(q*3.6,1.0,4.0),(q*3.6,-.4,1.2)],[1.6,1.25,1.4],('#f2b233',),0)
        [chain([(q*3.6,-.6,1.2),(q*(3.6+d*2.2),-3.8,.8),(q*(3.6+d*3.0),-5.4,.1)],[1.25,1.0,.15],('#f2b233','#4a2c1c'),0) for d in (-1,0,1)]
    M(L)
def yotsu():    # 4本足（上は人の形、下はけもの）。体は後ろへ
    H([(x*4.6,y,z) for x in (-1,1) for y in (-3.4,15) for z in (9,17)]+[(x*3.0,-5.0,13) for x in (-1,1)],'w',0,.6); s=[(-4.4,16.2),(4.4,16.2),(3.4,9.6),(0,7.6),(-3.4,9.6)]; plate(s,-5.0,1.4,'W',1.0); rim(s,-6.0,.14); plate([(-1.4,12.4),(0,10.4),(1.4,12.4),(0,14.4)],-7.0,.8,'v',0,1.4,.04)
    def L(q):
        for x,y,c in ((3.2,-2.2,'w'),(8.4,12.5,'W')):
            chain([(q*x,y,11.5),(q*(x+.5),y-.4,6.4),(q*(x+.3),y-.2,1.8)],[2.5,1.7,1.5],(c,'W' if c=='w' else 's'),0); B(q*(x+.3),y-1.0,1.1,3.8,4.6,2.2,'m'); chain([(q*(x+.35),y-.2,3.0),(q*(x+.35),y-.2,4.2)],[2.0,2.0],'G',0); [B(q*(x+.3)+j*1.1,y-3.3,.7,.8,.8,1.2,'G',0,.1) for j in (-1,0,1)]
        blade((q*4.2,2,15.6),(q*7.4,5,8.6),4.2,1.4,'m',0,.5,.8,.3)
    M(L); chain([(3,15,14),(9,17,15),(13,17,19)],[1.0,.8,.7],'w',0); [blade((13,16.6,18.6),(13+4*math.cos(a),16,18.6+5*math.sin(a)),2.6,1.4,T_['mane'][i%3]) for i,a in enumerate((.4,1.1,1.8))]
def yubi(x,y,z,d=1):   # たてのふちを つかむ指
    [B(x,y,z-1.3+i*.85,2.0,1.1,.72,'s',0,.12) for i in range(4)]
def shippo2():  # おおかみの ふさふさのしっぽ
    [blade((4+i*1.2,6+i*.2,9+i*.6),(15+4.6*math.cos(a),6.4,7+8*math.sin(a)),4.4,2.0,T_['mane'][i%3] if i<4 else P['ft'],0,.62,.5,.2) for i,a in enumerate((-.35,.0,.35,.7,.95))]
def shippo():   # 竜の長いしっぽ
    P_=[(1.5,4,9),(8,6,5),(14.5,6,4.4),(19,5.4,8),(20.4,5,12.6)]; chain(P_,[2.6,2.2,1.7,1.2,.7],'wW',0); [blade(V(P_[i]).lerp(V(P_[i+1]),.5)+V((0,-.6,.8)),V(P_[i]).lerp(V(P_[i+1]),.5)+V((1.0,0,4.2)),2.0,1.2,'G') for i in range(4)]; [blade((20.4,5,12.2),(20.4+3.6*math.cos(a),5,12.2+6*math.sin(a)),2.6,1.2,T_['mane'][i%3]) for i,a in enumerate((.6,1.57,2.5))]
def fan(q,R,n,a0,a1,ln,w,y,cs,w0=.5,belly=.6,tip=.3,tc=.76,spread=0,gold=0):   # 羽のたば。ln＝長さの式
    for i in range(n):
        f=i/(n-1) if n>1 else .5; an=math.radians(a0+(a1-a0)*f); L=ln(f); a=V((q*(R[0]+spread*f),y+i*.09,R[1]+spread*f*1.1)); b=a+V((q*math.cos(an)*L,0,math.sin(an)*L)); blade(a,b,w,.9,cs[i%len(cs)],0,belly,w0,tip)
        if tc: m=a.lerp(b,tc); u=(1-(tc-belly)/(1-belly)*(1-tip)); blade(m+V((0,-.35,0)),b+(b-a).normalized()*.2+V((0,-.35,0)),w*max(u,.3)*1.04,.8,P['ft'],0,.35,.95,tip/max(u,.3))
        if gold and i%2==0: m=a.lerp(b,.34); g=a.lerp(b,.60); blade(m+V((0,-.6,0)),g+V((0,-.6,0)),w*.4,.6,'G',0,.4,.4,.1)
def wing7(q,k):
    F=P['fe0'],P['fe1'],P['fe2']; S=math.sin
    if k=='tsubasa':   # 腕の骨組みに、はばの広い丸い羽を重ねる。上へ広げる
        J=[V((q*4,4.4,21)),V((q*11,5,30)),V((q*18,5.4,37))]; chain(J,[2.0,1.7,1.1],('W','w')); at=lambda f:(J[0].lerp(J[1],f*2) if f<.5 else J[1].lerp(J[2],f*2-1))
        for n,L0,w,y,cs,tc in ((9,17,5.0,7.0,F,.72),(7,9.6,4.6,6.2,(F[1],F[0]),0),(5,5.0,3.8,5.6,('m',F[1]),0)):
            for i in range(n):
                f=i/(n-1); a=at(.12+.88*f)+V((0,i*.08,0)); an=math.radians(-86+f*104); L=L0*(1+.35*S(f*2.6)); b=a+V((q*math.cos(an)*L,0,S(an)*L)); a.y=b.y=y+i*.08; blade(a,b,w,.9,cs[i%len(cs)],0,.62,.6,.5)
                if tc: blade(a.lerp(b,tc)+V((0,-.35,0)),b+(b-a).normalized()*.2+V((0,-.35,0)),w*.92,.8,P['ft'],0,.3,.98,.55)
    if k=='honoo':     # 炎の形に立つ羽
        J=[V((q*4,4.4,21)),V((q*9.5,5,28)),V((q*12.5,5.4,35))]; chain(J,[1.8,1.5,1.0],('W','G')); at=lambda f:(J[0].lerp(J[1],f*2) if f<.5 else J[1].lerp(J[2],f*2-1))
        for n,L0,w,y,cs in ((8,17,4.8,7.0,F),(6,9,4.2,6.2,(F[1],P['ft']))):
            for i in range(n):
                f=i/(n-1); a=at(.1+.9*f); an=math.radians(-58+f*130); L=L0*(.82+.4*S(f*2.8)); a.y=y+i*.08; m=a+V((q*math.cos(an)*L*.62,0,S(an)*L*.62)); c_=m+V((q*math.cos(an+.42)*L*.5,0,S(an+.42)*L*.5)); m.y=c_.y=a.y; blade(a,m+(m-a)*.12,w,.9,cs[i%len(cs)],0,.7,.55,.75); blade(m-(m-a)*.08+V((0,-.1,0)),c_+V((0,-.1,0)),w*.86,.8,cs[i%len(cs)] if n==6 or i%2 else P['ft'],0,.25,.9,.12)
    if k=='oogi':
        chain([(q*5,4.4,20.5),(q*11,5.2,30),(q*14.5,5.8,35.5)],[1.9,1.7,1.0],('W','G')); fan(q,(6,20),11,-80,62,lambda f:15+10*S(f*2.6),4.0,7,F,spread=8,gold=1); fan(q,(6,20.6),8,-60,60,lambda f:9+6*S(f*2.6),3.6,6,(F[1],F[0]),spread=8,tc=0)
    if k=='yaiba':     # 刃のような4枚ひと組が、上と下
        chain([(q*4,4.4,21),(q*10,5,27)],[1.7,1.0],('W','G')); fan(q,(7,24.5),5,28,74,lambda f:16+10*f,3.4,6.6,F,.7,.28,.03,.62,spread=2,gold=1); fan(q,(6,19),4,-42,4,lambda f:12+6*f,3.0,7,(F[1],F[2]),.7,.28,.03,.62)
    if k=='happa':     # 葉のような、はばの広い羽
        chain([(q*4,4.4,21),(q*11,5,28)],[1.8,1.1],('W','G')); fan(q,(7,20),7,-46,70,lambda f:15+4*S(f*3.0),5.6,7,F,.6,.6,.52,.74,spread=5); fan(q,(7,20.6),5,-36,62,lambda f:9.6+2*S(f*3.0),5.0,6.1,(F[1],F[0]),.6,.6,.5,0,spread=5); [blade(a,b,.7,.5,P['ft'],0,.4,.8,.2) for a,b in ((V((q*(9+f*4),5.4,20.6+f*5)),V((q*(9+f*4+math.cos(an)*6.6),5.4,20.6+f*5+S(an)*6.6))) for f,an in ((i/4,math.radians(-36+i*24.5)) for i in range(5)))]
    if k=='manto':     # 肩から足もとへ たれる、マントのような羽
        chain([(q*4,4.4,21),(q*10.5,5,26.5)],[1.6,1.0],('W','G')); fan(q,(4.6,21),9,-96,-26,lambda f:23-5*f,4.0,6.4,F,.6,.66,.34,.80,spread=6.6); fan(q,(4.8,21.6),7,-84,-10,lambda f:12-2*f,3.4,5.6,(F[1],F[0]),.6,.6,.3,0,spread=6.4,gold=1); [blade((q*(13+i*2.8),5.2,27.5-i*.6),(q*(16.5+i*3.0),5,34.5-i*3.4),2.4,1.0,F[i%3]) for i in range(3)]
    if k=='taka':      # 横へ大きく広げた、たかの羽
        chain([(q*4,4.4,21),(q*13,5,28.5),(q*22,5.4,29.5)],[1.9,1.6,1.0],('W','w'))
        for i in range(12): f=i/11; a=V((q*(6+16*f),6.8+i*.08,21.5+8*min(1,f*1.6))); an=math.radians(-84+f*92); L=14+7*S(f*2.4); b=a+V((q*math.cos(an)*L,0,S(an)*L)); blade(a,b,3.9,.9,F[i%2],0,.6,.6,.4); blade(a.lerp(b,.74)+V((0,-.35,0)),b+V((0,-.35,0)),3.4,.8,P['ft'],0,.3,.95,.42)
        for i in range(9): f=i/8; a=V((q*(6+14*f),6.0+i*.06,22+7.4*min(1,f*1.6))); an=math.radians(-82+f*84); b=a+V((q*math.cos(an)*8.4,0,S(an)*8.4)); blade(a,b,3.5,.9,('m',F[1])[i%2],0,.6,.6,.35)
    if k=='tate':      # 上へまっすぐ立つ、白い羽
        chain([(q*4,4.4,21),(q*13,5,29),(q*17,5.4,34)],[1.8,1.5,1.0],('w','G')); fan(q,(8,20),8,-34,72,lambda f:15+7*S(f*2.4+.3),4.8,6.8,F,.55,.64,.46,.70,spread=9); fan(q,(8,20.6),6,-24,66,lambda f:9+3*S(f*2.4+.3),4.2,6.0,('m','M'),.55,.64,.44,0,spread=9)
    if k=='hanabira':  # 花びらのような、丸い羽が3だん
        [(fan(q,(5.5,21-j*3.4),1,a,a,lambda f:L,w,6.6+j*.5,(F[j],),.35,.62,.42,0), fan(q,(5.5,21-j*3.4),1,a,a,lambda f:L*.86,w*.52,5.9+j*.5,(P['ft'],),.3,.62,.4,0)) for j,(a,L,w) in enumerate(((44,17,8.4),(4,15.5,7.6),(-36,12,6.4)))]
def wa7(k,z):
    if k=='wa': halo(z,10.8)
    if k=='maru':
        for i in range(12): a0,a1=2*math.pi*i/12,2*math.pi*(i+.8)/12; H([V((R*math.cos(a),y,z+1+R*math.sin(a))) for a in (a0,a1) for R in (10.6,12.4) for y in (4.6,5.6)],('w',P['ft'])[i%2],.08)
    if k=='tama': [plate([(13.6*math.cos(a)+rr*math.cos(j*math.pi/4+.39),z+1+13.6*math.sin(a)+rr*math.sin(j*math.pi/4+.39)) for j in range(8)],5,.9,('#ffe39a',P['ft'])[i%2],.2,.25,.1) for i,(a,rr) in enumerate((math.radians(30+j*20),1.0+.5*math.sin(math.pi*j/6)) for j in range(7))]
    if k=='toge': [blade((9.0*math.cos(a),5,z+9.0*math.sin(a)),(13.2*math.cos(a),5,z+13.2*math.sin(a)),1.9,1,'G',.2) for a in (math.pi*(i/9) for i in range(10))]; [B(7.8*math.cos(a),5,z+7.8*math.sin(a),1.0,.8,1.0,'v',1.0) for a in (math.pi*(i/9) for i in range(10))]
    if k=='happa': [blade((11.4*math.cos(a),5,z+11.4*math.sin(a)),(11.4*math.cos(a)+4.6*math.cos(a+q*.9),5,z+11.4*math.sin(a)+4.6*math.sin(a+q*.9)),2.0,.8,('G',P['ft'])[i%2],.1) for i,a in enumerate(math.radians(20+j*20) for j in range(8)) for q in (-1,1)]
    if k in('mikazuki','mikazuki2'):
        n=14; s0=math.radians(200 if k=='mikazuki' else 20); r0=13.4 if k=='mikazuki' else 14.6
        for i in range(n):
            q0,q1=[s0+math.radians(140 if k!='mikazuki' else -220)*j/n for j in (i,i+.94)]; w=[3.6*math.sin(math.pi*min(.98,max(.02,j/n)))+.12 for j in (i,i+.94)]; H([V(((r0-d*ww)*math.cos(a),y,z+1+(r0-d*ww)*math.sin(a))) for a,ww in ((q0,w[0]),(q1,w[1])) for d in (0,1) for y in (4.6,5.6)],'G',.2)
        if k=='mikazuki2': [plate([(x+rr*math.cos(math.radians(90+j*36)),zz+rr*math.sin(math.radians(90+j*36))) for j in range(10) for rr in [1.7 if j%2==0 else .75]],5,.8,'#ffe9a0',0,.3,.05) for x,zz in ((-11,z+15),(12,z+14))]
        else: [plate([(x+rr*math.cos(math.radians(90+j*45)),zz+rr*math.sin(math.radians(90+j*45))) for j in range(8) for rr in [s_ if j%2==0 else s_*.35]],5,.6,'#ffffff',0,.3,.03) for x,zz,s_ in ((-4,z+17.4,1.6),(5,z+18.4,1.1),(16,z+7,1.3))]
    if k=='hi': [blade((11.6*math.cos(a),5.4,z+11.6*math.sin(a)),((17.4 if i%2 else 15)*math.cos(a),5.4,z+(17.4 if i%2 else 15)*math.sin(a)),2.8,1,(P['ft'],'G')[i%2],.15) for i,a in enumerate(math.radians(j*20) for j in range(10))]
def buki(k):
    y=-7.9
    if k=='ken1':
        arm(-1,(-11.6,-2.4,14.4),(-13.6,-7.2,14.6)); arm(1,(12.6,-1.4,15.0),(8.4,-5.4,12.6)); x=-13.6; chain([(x,y,11.2),(x,y,18.4)],[.8,.8],'n'); H([(x+a,y+b,10.2+c) for a,b,c in ((-1.3,0,0),(1.3,0,0),(0,-1.3,0),(0,1.3,0),(0,0,1.5),(0,0,-1.5))],'G')
        M(lambda q:(blade((x,y,18.6),(x+q*6.0,y,20.6),2.4,1.8,'G',0,.3,.9,.2), H([(x+q*.1,y-1.0,19),(x+q*.1,y+.7,19),(x+q*2.5,y,19.4),(x+q*2.2,y,28),(x+q*3.0,y,38),(x+q*.1,y-.7,45.5),(x+q*.1,y+.4,45.5)],('#e4ebf8','#9fb0cc')[q>0],0,.08))); H([(x-.5,y-1.2,20.5),(x+.5,y-1.2,20.5),(x,y-1.0,41),(x,y-.7,32)],'v',.9,.03); plate([(x-1.3,19.4),(x,17.8),(x+1.3,19.4),(x,21)],y-1.4,.8,'v',0,1.4,.04)
    if k=='tsuchi':
        arm(-1,(-11.6,-2.6,14.2),(-14.0,-7.2,14.6)); arm(1,(10.6,-1.0,14.6),(10.8,-2.6,9.6)); x=-15.2; chain([(x,y,0),(x,y,31)],[.85,.85],('#7a4e22',)); [chain([(x,y,z),(x,y,z+1)],[1.2,1.2],'G',0) for z in (.4,9,18,28.6)]
        H([(x+a,y+b,z) for a in (-5.4,5.4) for b in (-3,3) for z in (31.4,38)],'#8a94a0',0,.7); M(lambda q:(H([(x+q*a,y+b,z) for a in (5.0,6.6) for b in (-3.4,3.4) for z in (31,38.4)],'G',0,.5))); plate([(x-2.4,34.7),(x,32.0),(x+2.4,34.7),(x,37.4)],y-3.4,1.0,'w',.4); plate([(x-1.2,34.7),(x,33.4),(x+1.2,34.7),(x,36)],y-4.2,.5,'v',0,1.4,.04)
    if k=='tsue1':
        arm(-1,(-11.8,-2.2,14.6),(-18.2,-7.0,15.4)); arm(1,(12.0,-2.6,14.4),(9.6,-6.8,14.2)); x=-18.2; chain([(x,y,-2.2),(x,y,31.6)],[.62,.62],'n'); [chain([(x,y,z),(x,y,z+.8)],[.95,.95],'G',0) for z in (.3,9,20,30)]
        for i in range(10): q0,q1=[math.radians(120+j*30) for j in (i,i+.92)]; w=[1.7*math.sin(math.pi*min(.97,max(.03,j/10)))+.15 for j in (i,i+.92)]; H([V((x+(4.6-d*ww)*math.cos(a),y+e_,36.6+(4.6-d*ww)*math.sin(a))) for a,ww in ((q0,w[0]),(q1,w[1])) for d in (0,1) for e_ in (-.6,.6)],'G')
        H([(x+a*1.8,y+b*1.8,36.8+c*2.4) for a,b,c in((1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1))],'v',.9)
        BX=9.6; M(lambda q:(plate([(BX,13.8),(BX+q*5.0,14.6),(BX+q*5.0,22.4),(BX,21.6)],-9.4,.8,'#b8433a',0), plate([(BX+q*.1,14.6),(BX+q*4.5,15.3),(BX+q*4.5,21.9),(BX+q*.1,21.2)],-10.3,1.0,'#fff6e0',0), [plate([(BX+q*1.0,20-i*1.5),(BX+q*3.7,20.4-i*1.5),(BX+q*3.7,20.0-i*1.5),(BX+q*1.0,19.6-i*1.5)],-10.95,.2,'#8f9cc4',0,0,.02) for i in range(3)])); [B(BX-1.4+i*.95,-10.9,14.2,.8,1.0,1.8,'s',0,.12) for i in range(4)]
    if k=='yumi1':
        arm(-1,(-11.6,-2.6,15.0),(-15.4,-7.2,17.6)); arm(1,(12.2,-1.8,14.4),(12.8,-6.0,13.4)); x=-15.4
        [(chain([(x,y,18.6),(x-1.6,y,18.6+q*6),(x-.2,y,18.6+q*11),(x+3.4,y,18.6+q*15),(x+3.2,y,18.6+q*17.4)],[1.0,1.15,.95,.6,.15],('w','G')), blade((x-1.6,y,18.6+q*7),(x-5.0,y,18.6+q*11.6),2.6,1.2,'W'), blade((x-.8,y,18.6+q*10.4),(x-3.4,y,18.6+q*14.6),2.0,1.0,'G')) for q in (-1,1)]; chain([(x+3.4,y,4),(x+3.4,y,33.2)],[.16,.16],('#fffaf0',),0)
        AX=12.8; chain([(AX,-7.6,6.0),(AX,-7.6,25)],[.5,.5],('#7a3f1c',),0); M(lambda q:H([(AX+q*.05,-8.3,24.6),(AX+q*.05,-6.9,24.6),(AX+q*2.4,-7.6,24.2),(AX+q*.05,-7.6,30.2)],('#e4ebf8','#9fb0cc')[q>0],0,.08)); M(lambda q:[blade((AX+q*.3,-7.6,9.2-i*1.5),(AX+q*2.6,-7.6,6.8-i*1.5),1.9,.5,('#fff0cf','W')[i%2]) for i in range(3)])
    if k=='hata':
        arm(-1,(-11.8,-2.2,14.6),(-14.6,-7.2,14.8)); arm(1,(12.4,-2.4,15.6),(9.6,-7.0,20.0)); x=-14.6; chain([(x,y,-9),(x,y,40)],[.66,.66],('#c9a05a',)); [chain([(x,y,z),(x,y,z+.8)],[1.0,1.0],'G',0) for z in (-5.8,9,20,38.6)]; blade((x,y,40),(x,y,47),2.8,1.4,'#eef2fa',0,.3,.5); [blade((x,y,39.8),(x+q*3,y,42.4),1.5,1,'G') for q in (-1,1)]
        FL=[(x-.8-i*2.0,y+1.1*math.sin(i*1.25),37.8+.9*math.sin(i*1.05)-i*.25,26.4+.9*math.sin(i*1.05)+i*.35) for i in range(7)]; [H([(a[0],a[1]+d,z_) for d in (-.25,.25) for z_ in a[2:]]+[(b[0],b[1]+d,z_) for d in (-.25,.25) for z_ in b[2:]],('#1f7f8f','#2a97a8')[i%2],0,.04) for i,(a,b) in enumerate(zip(FL,FL[1:]))]; [H([(a[0],a[1]+d,z_) for d in (-.35,.35) for z_ in (g[0](a),g[1](a))]+[(b[0],b[1]+d,z_) for d in (-.35,.35) for z_ in (g[0](b),g[1](b))],'#fff6dc',0,.03) for g in ((lambda v:v[2],lambda v:v[2]-1.1),(lambda v:v[3],lambda v:v[3]+1.1)) for a,b in zip(FL,FL[1:])]; mon('hi',x-6.8,y-1.6,32.0,2.3,'#fff6dc',.1)
        Q_=[(4.2,-9.6,21.4),(7.2,-9.4,19.8),(10.6,-9.0,19.8),(14.2,-8.6,22.2),(16.4,-8.2,26.4)]; chain(Q_,[.6,1.0,1.4,2.0,3.0],('#8a4a22','#a8602c'),0); chain([(16.2,-8.2,26.0),(16.7,-8.1,27.0)],[3.4,3.6],('#f3bd3c',),0)
    if k=='akari':
        arm(-1,(-11.8,-2.2,14.6),(-13.6,-7.0,15.4)); arm(1,(12.2,-1.6,14.6),(11.4,-5.4,13.0)); x=-13.6; chain([(x,y,0),(x,y,37),(x-2.2,y,41),(x-5.4,y,41.4),(x-6.6,y,39)],[.66,.66,.62,.55,.4],('#74608f',),0); [chain([(x,y,z),(x,y,z+.8)],[1.0,1.0],'G',0) for z in (.3,10,22,35)]
        X_=x-6.4; chain([(X_,y,39),(X_,y,37.4)],[.25,.25],'G',0); H([(X_+a*2.6,y+b*2.2,36.2) for a in (-1,1) for b in (-1,1)]+[(X_,y,38.4)],'G',0,.2); B(X_,y,33.6,3.6,3.2,4.6,'#ffe7a8',.9,.5); [B(X_+a*2.0,y+b*1.8,33.6,.5,.5,5.2,'G',0,.05) for a in (-1,1) for b in (-1,1)]; B(X_,y,30.8,5.0,4.4,.9,'G')
        N=[(11.6+5.6*math.cos(math.radians(i*45+22.5)),12.4+5.8*math.sin(math.radians(i*45+22.5))) for i in range(8)]; plate(N,-7.8,1.4,'g',.2); plate([(11.6+(a-11.6)*.84,12.4+(b-12.4)*.84) for a,b in N],-8.6,1.0,'w',.6)
        mon('akari',11.6,-9.6,12.4,3.0,'#ffe39a',.15); yubi(6.6,-9.2,12.6)
def part(f,sc,dz=0,z0=0,ry=0,rx=0):   # f が作った物を、z0 を中心に sc 倍して dz 上げる
    from mathutils import Matrix as MX
    o0=set(bpy.data.objects); f(); m=MX.Translation((0,0,dz+z0))@MX.Rotation(ry,4,'Y')@MX.Rotation(rx,4,'X')@MX.Diagonal((*sc,1))@MX.Translation((0,0,-z0))
    for o in set(bpy.data.objects)-o0: o.matrix_world=m@o.matrix_world
def nana(t):
    global KB,EM
    EM=t['em']
    KB=t['kb']; b=t['b']; up={'yotsu':6.5,'robe2':3.0}.get(t['low'],0); one=(b[0],b[1],b[2])
    part({'legs':lambda:(legs(),skirt()),'robe':lambda:robe(4.6,8.6,.3),'robe2':lambda:robe(5.0,10.4,2.0,11),'tori':tori,'yotsu':yotsu}[t['low']],one if t['low']!='yotsu' else (1,1,1))
    if t.get('tail'): part(shippo,(1,1,1))
    if t.get('shippo'): part(shippo2,(1,1,1))
    part(lambda:(torso(),M(shoulder),buki(t['wp']) if t['wp']!='sasa' else weapon('sasa')),one,up); [part(lambda:wing7(q,t['wg']),({'taka':.66,'tsubasa':.74}.get(t['wg'],.82) if PO else 1,1,1),up+21*(b[2]-1),21,-q*{'joy':.16,'sleep':-.30}.get(PO,0)) for q in (-1,1)]; hz=25*(b[2]-1)+up
    part(lambda:wa7(t['ha'],31.5),(1,1,1),hz); part(lambda:head(t['head']),(t['hs'],)*3,hz-(.7 if PO=='sleep' else 0),25,{'joy':.07,'sleep':-.09}.get(PO,0),.10 if PO=='sleep' else 0)
def light(t,loc,to,e,c,sz):
    l=bpy.data.lights.new('l',t); l.energy=e; l.color=lin(c); 
    if t=='AREA': l.size=sz
    o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(V(to)-V(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o)
for n in NM:
    bpy.ops.wm.read_factory_settings(use_empty=True); MM.clear(); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=SP; s.cycles.use_denoising=True; s.render.film_transparent=True; s.render.resolution_x=s.render.resolution_y=SZ; s.render.image_settings.color_mode='RGBA'; s.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=(.72,.80,1,1); b.inputs[1].default_value=.50
    if n in S7:
        t=S7[n]; P.clear(); P.update({k:t[k] for k in('m','M','v','ft')}); P.update(zip('wWsS',t['c'])); P.update(zip('gG',t['t'])); P.update(fe0=t['fe'][0],fe1=t['fe'][1],fe2=t['fe'][2]); P['eye']=t.get('eye','#4fc8ff'); P['fur'],P['fur2']=t['fur']; T_=dict(mane=t['mane']); nana(t)
    else:
     t=T[n]; P.clear(); P.update({k:t[k] for k in('m','M','v')}); P['fur'],P['fur2']=t.get('fur') or FUR[t['head']]; T_=dict(mane=t.get('mane') or ('#d9962e','#f0b84a','#b87420')); KB=1; EM=None
     legs(); skirt(); torso(); M(shoulder); weapon(t['wp']); M(wing); halo(31.5,12.6 if t['head']=='lion' else 10.6); head(t['head'])
    light('AREA',(-26,-46,58),(0,0,20),26000,'#fff1d8',16); light('AREA',(36,-34,22),(0,0,18),7000,'#cfe0ff',18); light('AREA',(0,30,54),(0,0,26),22000,'#ffe9b8',18); light('AREA',(0,-46,2),(0,0,18),2500,'#ffffff',20)
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=86 if n in S7 else 76; o=bpy.data.objects.new('c',c); e=math.radians(5); o.location=V((0,0,23.6))+V((0,-math.cos(e),math.sin(e)))*120; o.rotation_euler=V((0,math.cos(e),-math.sin(e))).to_track_quat('-Z','Y').to_euler(); c.clip_end=400; s.collection.objects.link(o); s.camera=o
    s.render.filepath='/tmp/an/%s.png'%(n+('_'+PO if PO else '')); bpy.ops.render.render(write_still=True)
