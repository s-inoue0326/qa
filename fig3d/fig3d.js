/* 問題の3D図（v3.32〜）。three.js は game/gm3d_lib.js（window.GM_THREE）を使う。
   FIG3D.has(id) で3D図がある問題か調べ、FIG3D.open(id, {reveal}) で全画面に出す。
   iPadで軽く：見えている間だけ描く・最大30fps・影なし・解像度は最大2倍。 */
(function(){
  var L=window.GM_THREE; if (!L) return; var T=L.THREE;
  function base(id){ var k=String(id||'').trim(); return SCENES[k]?k:k.replace(/-\d+$/,''); }   // R2-Ⅳ-3-0 → R2-Ⅳ-3（肢の番号を外す）
  var SCENES={};

  // ---------- 共通：舞台 ----------
  function stage(el){ var r; try{ r=new T.WebGLRenderer({antialias:true, powerPreference:'low-power'}); }catch(e){ return null; }
    r.setPixelRatio(Math.min(2, window.devicePixelRatio||1)); r.outputColorSpace=T.SRGBColorSpace; el.appendChild(r.domElement);
    var sc=new T.Scene(); sc.background=new T.Color(0xdce9f3);
    var cam=new T.PerspectiveCamera(38,1,0.1,300);
    sc.add(new T.HemisphereLight(0xffffff,0x9aa98a,1.7)); var d=new T.DirectionalLight(0xffffff,1.7); d.position.set(6,14,10); sc.add(d);
    var C=new L.OrbitControls(cam, r.domElement); C.enableDamping=true; C.enablePan=false; C.maxPolarAngle=Math.PI*0.49;
    var st={r:r, sc:sc, cam:cam, C:C, el:el, tick:null, last:0, dead:false, dirty:true};
    function size(){ var w=el.clientWidth, h=el.clientHeight; if(!w||!h) return; r.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); if (st.refit) st.refit(); st.dirty=true; }
    st.ro=new ResizeObserver(size); st.ro.observe(el); size();
    function loop(t){ if (st.dead) return; requestAnimationFrame(loop);
      if (document.hidden || !el.isConnected) return; if (t-st.last<33) return; var dt=Math.min(0.1,(t-(st.last||t))/1000); st.last=t;
      var ch=C.update(); if (st.tick && st.tick(dt, t/1000)) ch=true; if (ch || st.dirty){ st.dirty=false; r.render(sc,cam); } }
    requestAnimationFrame(loop);
    st.dispose=function(){ st.dead=true; try{ st.ro.disconnect(); C.dispose(); r.dispose(); r.forceContextLoss(); }catch(e){} if (r.domElement.parentNode) r.domElement.remove(); };
    return st; }
  function label(text, color, h){ h=h||0.5; var c=document.createElement('canvas'), x=c.getContext('2d'), f='bold 60px sans-serif';
    x.font=f; var w=Math.ceil(x.measureText(text).width)+44; c.width=w; c.height=96; x.font=f;
    x.fillStyle='rgba(255,255,255,.92)'; x.beginPath(); if (x.roundRect) x.roundRect(0,0,w,96,22); else x.rect(0,0,w,96); x.fill();
    x.fillStyle=color||'#18202a'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(text,w/2,50);
    var t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace;
    var s=new T.Sprite(new T.SpriteMaterial({map:t, depthTest:false})); s.scale.set(h*w/96,h,1); s.renderOrder=9; return s; }
  var mat=function(c){ return new T.MeshLambertMaterial({color:c}); };
  var M={conc:mat(0xbdbab3), beam:mat(0x9c9890), col:mat(0x8fb4e0), grnd:mat(0x9cc27a), sup:mat(0x6b6f76)};
  // 柱脚の記号：ピン＝三角（円すい）、固定＝地面に埋まった台
  function support(sc, x, z, fixed){
    if (fixed){ var b=new T.Mesh(new T.BoxGeometry(1.2,0.4,1.2), M.sup); b.position.set(x,-0.2,z); sc.add(b); }
    else { var c=new T.Mesh(new T.ConeGeometry(0.42,0.6,4), M.sup); c.rotation.y=Math.PI/4; c.position.set(x,-0.3,z); sc.add(c);
      var p=new T.Mesh(new T.BoxGeometry(1.0,0.08,1.0), M.sup); p.position.set(x,-0.64,z); sc.add(p); } }
  // 曲がる柱（細かく分けた箱の頂点を横にずらす）
  function column(sc, x, z, h, m){ var g=new T.BoxGeometry(0.4,h,0.4,1,20,1).translate(0,h/2,0), o=new T.Mesh(g,m); o.position.set(x,0,z);
    o.userData.y0=Float32Array.from(g.attributes.position.array); o.userData.h=h; sc.add(o); return o; }
  function bend(o, f){ var p=o.geometry.attributes.position, y0=o.userData.y0, h=o.userData.h;
    for (var i=0;i<p.count;i++) p.array[i*3]=y0[i*3]+f(y0[i*3+1]/h); p.needsUpdate=true; o.geometry.computeVertexNormals(); }
  function arrow(sc, color){ var a=new T.ArrowHelper(new T.Vector3(1,0,0), new T.Vector3(), 1, color, 0.45, 0.3); a.renderOrder=7;
    [a.line.material, a.cone.material].forEach(function(m){ m.depthTest=false; }); sc.add(a); return a; }

  // ---------- R2-Ⅳ-3：柱脚の条件が違う3つのラーメン（梁は剛体）に同じ P ----------
  // 柱の水平剛性：柱頭固定（剛梁）＋柱脚ピン＝3EI/h³、柱脚固定＝12EI/h³。せん断力は剛性の比で分ける。
  SCENES['R2-Ⅳ-3']={title:'柱脚の条件が違う3つのラーメン（梁は剛体、同じ P）', build:function(st, ui){
    var sc=st.sc, h=4, Lx=4, gap=7.5;
    var g=new T.Mesh(new T.BoxGeometry(32,0.2,9), M.grnd); g.position.y=-0.8; sc.add(g);
    var F=[{n:'A', base:[false,false]}, {n:'B', base:[false,true]}, {n:'C', base:[true,true]}];
    F.forEach(function(f,i){ var x0=(i-1)*gap, k=f.base.map(function(fx){ return fx?12:3; }), K=k[0]+k[1];
      f.x0=x0; f.k=k; f.K=K; f.q=k.map(function(v){ return v/K; });   // 柱ごとのせん断力 ÷ P
      f.cols=[column(sc,x0-Lx/2,0,h,M.col), column(sc,x0+Lx/2,0,h,M.conc)];
      support(sc,x0-Lx/2,0,f.base[0]); support(sc,x0+Lx/2,0,f.base[1]);
      f.beam=new T.Mesh(new T.BoxGeometry(Lx+0.9,0.7,0.9), M.beam); sc.add(f.beam);
      f.P=arrow(sc,0xe0401a); f.Q=[arrow(sc,0x1b5fc0), arrow(sc,0x1b5fc0)];
      f.lName=label('柱'+f.n,'#18202a',0.55); sc.add(f.lName);
      f.lQ=label('','#1b4fa0',0.5); sc.add(f.lQ); f.lK=label('','#555',0.42); sc.add(f.lK); });
    var lP=label('同じ P','#d2380e',0.5); sc.add(lP);
    var far=0; far=Math.max(22, 11.8/(Math.tan(19*Math.PI/180)*(st.cam.aspect||1))); st.cam.position.set(1,far*0.36,far); var ks=far/22; sc.traverse(function(o){ if (o.isSprite) o.scale.multiplyScalar(ks); }); st.C.target.set(0,1.8,0); st.C.minDistance=8; st.C.maxDistance=60;
    var s={quake:false, reveal:!!ui.reveal};
    function shapeFix(u){ return 3*u*u-2*u*u*u; } function shapePin(u){ return 1.5*u-0.5*u*u*u; }
    function upd(t){ var w=s.quake?Math.sin(t*4):1;
      F.forEach(function(f){ var d=1.1*(6/f.K)*w;   // 変位は剛性に反比例（A を 1.1 として見やすく拡大）
        f.cols.forEach(function(o,j){ var fx=f.base[j]; bend(o, function(u){ return d*(fx?shapeFix(u):shapePin(u)); }); });
        f.beam.position.set(f.x0+d, h-0.1, 0);
        f.P.position.set(f.x0-Lx/2-2.2+d, h-0.1, 0); f.P.setLength(1.8,0.45,0.3);
        f.Q.forEach(function(a,j){ var q=f.q[j]; a.visible=s.reveal; a.position.set(f.x0+(j?Lx/2:-Lx/2)+0.3, 0.35, 0.55); a.setDirection(new T.Vector3(-1,0,0)); a.setLength(Math.max(0.35,q*2.2),0.4,0.28); a.position.x+=Math.max(0.35,q*2.2); });
        f.lName.position.set(f.x0-Lx/2, h+1.0, 0.3);
        f.lQ.visible=f.lK.visible=s.reveal; f.lQ.position.set(f.x0, -1.6, 1.6); f.lK.position.set(f.x0, -2.4, 1.6); });
      lP.position.set(F[0].x0-Lx/2-1.4, h+0.9, 0); }
    F.forEach(function(f){ var frac=function(q){ return q===0.5?'P/2':q===0.2?'P/5':q===0.8?'4P/5':q.toFixed(2)+'P'; };
      var t1='Q'+f.n+'＝'+frac(f.q[0]), t2='剛性 '+f.k[0]+'＋'+f.k[1]+'＝'+f.K+'（×EI/h³）';
      var a=label(t1,'#1b4fa0',0.5), b=label(t2,'#555',0.42); f.lQ.material.map=a.material.map; f.lQ.scale.copy(a.scale).multiplyScalar(ks); f.lK.material.map=b.material.map; f.lK.scale.copy(b.scale).multiplyScalar(ks); });
    upd(0); st.tick=function(dt,t){ if (s.quake){ upd(t); return true; } };
    ui.buttons([{t:'地震で揺らす', on:false, f:function(on){ s.quake=on; upd(performance.now()/1000); }},
                {t:'せん断力を見る', on:s.reveal, f:function(on){ s.reveal=on; upd(performance.now()/1000); ui.note(on); }}]);
    ui.note=function(on){ ui.setNote(on?'剛梁なので柱頭は回転しない。柱の水平剛性は 柱脚ピン 3EI/h³・柱脚固定 12EI/h³。同じ P を剛性の比で分ける → QA＝QC＝P/2 ＞ QB＝P/5（答 2）':'柱脚の▲はピン、■は固定。指で回して、柱の曲がり方の違いを見てください。'); };
    ui.note(s.reveal);
  }};

  // =====================================================================
  // v3.72〜：構造計算（紙の問題集）の3D図。平面骨組を剛性法で本当に解いて、変形・曲げモーメント図・軸力を出す。
  // 1問＝KZ(id, spec)。spec.structs に骨組を並べる。答え前は「答えに当たる量」（数値・比・色）を隠す。
  // =====================================================================
  var KU=3;   // 図の l を 3 単位で描く
  var KC={mem:0xc9c4ba, memB:0x8fb4e0, rigid:0x7d7a74, sup:0x5d636b, grnd:0xc8d8b0, load:0xe0401a, ten:0x2d6fd6, comp:0xe0402a, md:0xff8a3d, hinge:0xffd23a, ghost:0x9aa3ad};
  var km=function(c,o){ var m=new T.MeshLambertMaterial({color:c}); if (o!=null){ m.transparent=true; m.opacity=o; m.depthWrite=false; } return m; };
  // ---- 剛性法（2次元骨組）。節点：自由度 x,y＋回転。部材端がピンなら、その端だけの回転自由度を持たせる ----
  function solveFrame(S){
    var nd={}, nn=0, dof=0; Object.keys(S.nodes).forEach(function(k){ nd[k]={k:k, x:S.nodes[k][0], y:S.nodes[k][1], d:[dof,dof+1,-1]}; dof+=2; nn++; });
    var mems=S.members.map(function(m){ var o=m[2]||{}, a=nd[m[0]], b=nd[m[1]], dx=b.x-a.x, dy=b.y-a.y, L=Math.hypot(dx,dy);
      return {a:a, b:b, L:L, c:dx/L, s:dy/L, EI:o.EI!=null?o.EI:(o.rigid?1e4:1), EA:o.EA!=null?o.EA:(o.truss?1:1e4), h1:!!(o.h1||o.truss), h2:!!(o.h2||o.truss), w:o.w||0, wg:o.wg||0, o:o, name:o.name}; });
    function rdof(n){ if (n.d[2]<0) n.d[2]=dof++; return n.d[2]; }
    mems.forEach(function(m){ m.r1=m.h1?dof++:rdof(m.a); m.r2=m.h2?dof++:rdof(m.b); });
    // 偶力や回転拘束がある節点は、回転を伝える部材が必要（全部ピンの節点への偶力は入力ミス）
    (S.loads||[]).forEach(function(l){ if (l.m && nd[l.n] && nd[l.n].d[2]<0) throw new Error('kozo: 回転を伝えない節点への偶力 '+l.n); });
    var N=dof, K=[], F=new Float64Array(N); for (var i=0;i<N;i++) K.push(new Float64Array(N));
    mems.forEach(function(m){ var L=m.L, EA=m.EA, EI=m.EI, c=m.c, s=m.s;
      var k=[[EA/L,0,0,-EA/L,0,0],[0,12*EI/L/L/L,6*EI/L/L,0,-12*EI/L/L/L,6*EI/L/L],[0,6*EI/L/L,4*EI/L,0,-6*EI/L/L,2*EI/L],
             [-EA/L,0,0,EA/L,0,0],[0,-12*EI/L/L/L,-6*EI/L/L,0,12*EI/L/L/L,-6*EI/L/L],[0,6*EI/L/L,2*EI/L,0,-6*EI/L/L,4*EI/L]];
      var Tm=[[c,s,0,0,0,0],[-s,c,0,0,0,0],[0,0,1,0,0,0],[0,0,0,c,s,0],[0,0,0,-s,c,0],[0,0,0,0,0,1]];
      // 分布荷重：w＝部材に直角（局所y）、wg＝鉛直下向き（全長あたり、水平投影でなく部材長あたり）
      var wy=m.w + (m.wg? -m.wg*c : 0), wx=(m.wg? -m.wg*s : 0); m.wy=wy; m.wx=wx;
      var fe=[wx*L/2, wy*L/2, wy*L*L/12, wx*L/2, wy*L/2, -wy*L*L/12];   // 等価節点力（局所）
      var ids=[m.a.d[0],m.a.d[1],m.r1,m.b.d[0],m.b.d[1],m.r2];
      var kg=[], i,j,p,q; for (i=0;i<6;i++){ kg.push([0,0,0,0,0,0]); for (j=0;j<6;j++){ var v=0; for (p=0;p<6;p++) for (q=0;q<6;q++) v+=Tm[p][i]*k[p][q]*Tm[q][j]; kg[i][j]=v; } }
      for (i=0;i<6;i++){ var g=0; for (p=0;p<6;p++) g+=Tm[p][i]*fe[p]; F[ids[i]]+=g; for (j=0;j<6;j++) K[ids[i]][ids[j]]+=kg[i][j]; }
      m.k=k; m.Tm=Tm; m.fe=fe; m.ids=ids; });
    (S.loads||[]).forEach(function(l){ var n=nd[l.n]; if (!n) return; if (l.fx) F[n.d[0]]+=l.fx; if (l.fy) F[n.d[1]]+=l.fy; if (l.m) F[rdof(n)]+=l.m; });
    var fixed=new Uint8Array(N);
    Object.keys(S.sup||{}).forEach(function(k){ var t=S.sup[k], n=nd[k]; if (!n) return;
      if (t==='pin'||t==='fix'||t==='rollerV') fixed[n.d[0]]=1; if (t==='pin'||t==='fix'||t==='roller') fixed[n.d[1]]=1; if ((t==='fix'||t==='slideV'||t==='slideH') && n.d[2]>=0){ fixed[n.d[2]]=1; }
      if (t==='slideV') fixed[n.d[0]]=1; if (t==='slideH') fixed[n.d[1]]=1; });
    // 使われない回転自由度（すべての部材がピンでつながる節点）は固定扱い
    var used=new Uint8Array(N); mems.forEach(function(m){ m.ids.forEach(function(d){ used[d]=1; }); });
    for (i=0;i<N;i++){ if (!used[i] && K[i][i]===0) fixed[i]=1; }
    if (S.kspring) S.kspring.forEach(function(sp){ var n=nd[sp.n]; K[n.d[sp.dir==='x'?0:1]][n.d[sp.dir==='x'?0:1]]+=sp.k; });
    var fr=[]; for (i=0;i<N;i++) if (!fixed[i]) fr.push(i);
    var n=fr.length, A=fr.map(function(r){ var row=new Float64Array(n+1); fr.forEach(function(c,j){ row[j]=K[r][c]; }); row[n]=F[r]; return row; });
    for (var c2=0;c2<n;c2++){ var piv=c2; for (var r2=c2+1;r2<n;r2++) if (Math.abs(A[r2][c2])>Math.abs(A[piv][c2])) piv=r2; var tmp=A[c2]; A[c2]=A[piv]; A[piv]=tmp;
      var dv=A[c2][c2]; if (Math.abs(dv)<1e-9*(1+Math.abs(A[c2][c2]))) throw new Error('kozo: 不安定な骨組（'+(S.name||'')+'）'); for (var r3=0;r3<n;r3++){ if (r3===c2) continue; var f=A[r3][c2]/dv; if (!f) continue; for (var c3=c2;c3<=n;c3++) A[r3][c3]-=f*A[c2][c3]; } }
    var U=new Float64Array(N); fr.forEach(function(d,j){ U[d]=Math.abs(A[j][j])<1e-12?0:A[j][n]/A[j][j]; });
    mems.forEach(function(m){ var ug=m.ids.map(function(d){ return U[d]; }), ul=[], i,p; for (i=0;i<6;i++){ var v=0; for (p=0;p<6;p++) v+=m.Tm[i][p]*ug[p]; ul.push(v); }
      var f=[]; for (i=0;i<6;i++){ var v2=-m.fe[i]; for (p=0;p<6;p++) v2+=m.k[i][p]*ul[p]; f.push(v2); }
      m.ul=ul; m.f=f; m.N=-f[0]; m.Nx=function(x){ return -f[0]-m.wx*x; };   // 軸力（引張＋）
      m.M=function(x){ return -f[2]+f[1]*x+m.wy*x*x/2; };   // 曲げモーメント（局所 −y 側が引張で＋）
      m.v=function(t){ var L=m.L, x=t*L, h1=1-3*t*t+2*t*t*t, h2=t-2*t*t+t*t*t, h3=3*t*t-2*t*t*t, h4=-t*t+t*t*t;
        return [ul[0]+(ul[3]-ul[0])*t + m.wx*x*(L-x)/(2*m.EA), h1*ul[1]+h2*L*ul[2]+h3*ul[4]+h4*L*ul[5] + m.wy*x*x*(L-x)*(L-x)/(24*m.EI)]; }; });
    var R={}; Object.keys(nd).forEach(function(k){ var n=nd[k], r=[0,0,0]; [0,1,2].forEach(function(a){ var d=n.d[a]; if (d<0 || !fixed[d]) return; var v=-F[d]; for (var j=0;j<N;j++) v+=K[d][j]*U[j]; r[a]=v; }); R[k]=r; });
    var sx=0, sy=0; Object.keys(R).forEach(function(k){ sx+=R[k][0]; sy+=R[k][1]; }); (S.loads||[]).forEach(function(l){ sx+=l.fx||0; sy+=l.fy||0; }); mems.forEach(function(m){ sx+=m.wx*m.L*m.c-m.wy*m.L*m.s; sy+=m.wx*m.L*m.s+m.wy*m.L*m.c; });
    if (Math.abs(sx)+Math.abs(sy)>1e-6) throw new Error('kozo: つり合わない（'+sx+','+sy+'）');
    return {nd:nd, mems:mems, U:U, R:R, disp:function(k){ var q=nd[k]; return [U[q.d[0]],U[q.d[1]]]; }}; }

  // ---- 3Dの部品 ----
  function kGround(sc, x0, x1, y, z){ var g=new T.Mesh(new T.BoxGeometry(x1-x0, 0.16, z||5), km(KC.grnd)); g.position.set((x0+x1)/2, y-0.08, 0); sc.add(g); return g; }
  function kSupport(sc, x, y, t, dirx){ var g=new T.Group(), m=km(KC.sup), D=1.3;
    if (t==='fix'||t==='slideV'||t==='slideH'){ var b=new T.Mesh(new T.BoxGeometry(dirx?0.45:1.0, dirx?1.0:0.45, D), m);
      if (dirx) b.position.set(dirx*0.225,0,0); else b.position.set(0,-0.225,0); g.add(b);
      if (t!=='fix'){ var rr=new T.Mesh(new T.CylinderGeometry(0.1,0.1,D,10), km(0xffffff)); rr.rotation.x=Math.PI/2; rr.position.set(dirx?dirx*0.55:0, dirx?0:-0.55, 0); g.add(rr); } }
    else { var tri=new T.Mesh(new T.CylinderGeometry(0.0001,0.42,0.55,3,1), m); tri.rotation.set(Math.PI/2,0,0); tri.rotation.z=0;
      // 三角柱（奥行き方向に伸びたピン）
      var sh=new T.Shape(); sh.moveTo(0,0); sh.lineTo(-0.36,-0.55); sh.lineTo(0.36,-0.55); sh.lineTo(0,0);
      var pr=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:D, bevelEnabled:false}), m); pr.position.z=-D/2; g.add(pr);
      var pinr=new T.Mesh(new T.CylinderGeometry(0.11,0.11,D+0.1,12), km(0xf1f1f1)); pinr.rotation.x=Math.PI/2; g.add(pinr);
      var base=new T.Mesh(new T.BoxGeometry(1.0,0.08,D), m); base.position.y=-0.59; g.add(base);
      if (t==='roller'||t==='rollerV'){ [-0.3,0,0.3].forEach(function(dx){ var c=new T.Mesh(new T.CylinderGeometry(0.08,0.08,D,10), km(0xf1f1f1)); c.rotation.x=Math.PI/2; c.position.set(dx,-0.71,0); g.add(c); });
        var b2=new T.Mesh(new T.BoxGeometry(1.0,0.06,D), m); b2.position.y=-0.82; g.add(b2); }
      if (t==='rollerV') g.rotation.z=-Math.PI/2*(dirx||1); }
    g.position.set(x,y,0); sc.add(g); return g; }
  function kHinge(sc){ var s=new T.Mesh(new T.CylinderGeometry(0.17,0.17,0.62,14), km(0xffffff)); s.rotation.x=Math.PI/2; sc.add(s); return s; }
  function kArrow(sc, color, len){ var a=new T.ArrowHelper(new T.Vector3(0,-1,0), new T.Vector3(), len||1.6, color||KC.load, 0.42, 0.28); a.renderOrder=7;
    [a.line.material, a.cone.material].forEach(function(m){ m.depthTest=false; }); a.line.material.linewidth=3; sc.add(a); return a; }
  // 太い矢印（線だと細く見えにくいので円柱＋円すい）
  function kFatArrow(sc, color, len){ var g=new T.Group(), m=new T.MeshBasicMaterial({color:color||KC.load, depthTest:false}); m.transparent=true;
    var sh=new T.Mesh(new T.CylinderGeometry(0.06,0.06,1,8), m), hd=new T.Mesh(new T.ConeGeometry(0.2,0.42,12), m); g.add(sh); g.add(hd); g.renderOrder=8; sh.renderOrder=hd.renderOrder=8;
    g.userData.set=function(len){ len=Math.max(0.5,len); sh.scale.y=len-0.42; sh.position.y=(len-0.42)/2+0.42; hd.position.y=0.21; hd.rotation.x=Math.PI; };
    g.userData.set(len||1.6); sc.add(g); return g; }
  function kPoint(g, tip, dir){ var d=new T.Vector3(dir[0],dir[1],0).normalize(); g.position.set(tip[0],tip[1],0.0); g.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0), d); }
  // 部材：中心線に沿って箱を細かく分け、変形に合わせて頂点を動かす
  function kMember(sc, m, opt){ opt=opt||{}; var segs=opt.segs||24, bw=opt.bw||0.32, bd=opt.bd||0.32, L=m.L;
    var g=new T.BoxGeometry(L, bd, bw, segs, 1, 1).translate(L/2,0,0), p=g.attributes.position, n=p.count, tt=new Float32Array(n), yy=new Float32Array(n), zz=new Float32Array(n);
    for (var i=0;i<n;i++){ tt[i]=p.getX(i)/L; yy[i]=p.getY(i); zz[i]=p.getZ(i); }
    var o=new T.Mesh(g, opt.mat || km(opt.color||KC.mem)); o.userData={tt:tt,yy:yy,zz:zz}; sc.add(o); return o; }
  // 変形後の中心線上の点（scale＝変位の拡大率）
  function kAt(m, t, sc_, ox){ var v=m.v(t), x=m.a.x+m.c*t*m.L, y=m.a.y+m.s*t*m.L;
    return [ox+ (x + (m.c*v[0]-m.s*v[1])*sc_)*KU, (y + (m.s*v[0]+m.c*v[1])*sc_)*KU]; }
  function kShape(o, m, sc_, ox){ var p=o.geometry.attributes.position, u=o.userData, cache={};
    for (var i=0;i<p.count;i++){ var t=u.tt[i], key=t.toFixed(4), q=cache[key];
      if (!q){ var A=kAt(m,Math.max(0,t-0.01),sc_,ox), B=kAt(m,Math.min(1,t+0.01),sc_,ox), P=kAt(m,t,sc_,ox), dx=B[0]-A[0], dy=B[1]-A[1], l=Math.hypot(dx,dy)||1; q=cache[key]=[P[0],P[1],-dy/l,dx/l]; }
      p.setXYZ(i, q[0]+q[2]*u.yy[i], q[1]+q[3]*u.yy[i], u.zz[i]); }
    p.needsUpdate=true; o.geometry.computeVertexNormals(); }
  // 曲げモーメント図（引張側に描く、半透明の板）
  function kMDiagram(sc, m, ox, scale, color){ var nS=24, pos=[], idx=[], i;
    for (i=0;i<=nS;i++){ var t=i/nS, x=m.a.x+m.c*t*m.L, y=m.a.y+m.s*t*m.L, M=m.M(t*m.L), px=ox+x*KU, py=y*KU;
      pos.push(px,py,0, px+m.s*M*scale, py-m.c*M*scale, 0); }   // M＞0 は局所 −y 側が引張 → そちらへ出す
    for (i=0;i<nS;i++){ var a=i*2, b=a+1, c=a+2, d=a+3; idx.push(a,c,b, b,c,d); }
    var g=new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos,3)); g.setIndex(idx);
    var mesh=new T.Mesh(g, new T.MeshBasicMaterial({color:color||KC.md, transparent:true, opacity:0.55, side:T.DoubleSide, depthWrite:false})); mesh.renderOrder=5;
    var lp=[]; for (i=0;i<=nS;i++) lp.push(new T.Vector3(pos[i*6+3],pos[i*6+4],0)); var line=new T.Line(new T.BufferGeometry().setFromPoints(lp), new T.LineBasicMaterial({color:0xc2410c}));
    var grp=new T.Group(); grp.add(mesh); grp.add(line); sc.add(grp); return grp; }
  function kFit(st, box, opt){ opt=opt||{}; if (st.cam.fov!==24){ st.cam.fov=24; st.cam.updateProjectionMatrix(); } var cx=(box[0]+box[2])/2, cy=(box[1]+box[3])/2, a=st.cam.aspect||1, w=box[2]-box[0]+(a<0.9?2.4:3.0), h=box[3]-box[1]+3.0;
    var vf=st.cam.fov*Math.PI/180, dH=h/2/Math.tan(vf/2), dW=w/2/Math.tan(vf/2)/a, d=Math.max(dH,dW)*1.04;
    st.cam.position.set(cx+d*(a<0.9?0.10:0.18), cy+d*0.20, d*0.97); st.C.target.set(cx, cy, 0); st.C.minDistance=d*0.35; st.C.maxDistance=d*2.4; st.C.update(); return d; }
  // 画面が遠いとき（スマホで全体を入れたとき）は文字を大きくする
  function kScaleLabels(st, d){ var vis=2*d*Math.tan(st.cam.fov*Math.PI/360), k=Math.max(1, vis/((st.cam.aspect||1)<0.9?14.5:11.7)); st.sc.traverse(function(o){ if (o.isSprite){ o.scale.multiplyScalar(k); o.userData.k=k; } }); st.lk=k; }
  function kFmtP(v){ var a=Math.abs(v), r2=a/Math.SQRT2; if (Math.abs(r2-Math.round(r2))<1e-4 && Math.abs(a-Math.round(a))>1e-4) return (Math.round(r2)===1?'':Math.round(r2))+'√2P'; return kFmt(a)==='1'?'P':kFmt(a)+'P'; }
  function kFmt(v){ var a=Math.abs(v); if (a<1e-6) return '0'; var r=Math.round(v*100)/100; return (Math.abs(r-Math.round(r))<1e-6?String(Math.round(r)):String(r)); }

  // ---- 骨組の問題（たわみ・水平力・トラス・曲げモーメント） ----
  // spec: {title, structs:[{name, nodes, members, sup, loads:[{n,fx,fy,label}], marks:[{n,label,dir}], hide:[部材名]}], note:[答え前, 答え後], mdiag:bool, truss:bool, ratio:'common'}
  function kFrameScene(spec){ return {title:spec.title, build:function(st, ui){
    var sc=st.sc, s={load:false, md:false, reveal:!!ui.reveal, lam:0}, all=[], box=[1e9,1e9,-1e9,-1e9], ox=0;
    var vert=(st.cam.aspect||1)<0.9 && spec.structs.length>1 && !spec.noStack, oy=0;   // 縦長の画面（スマホ）は上下に並べる
    spec.structs.forEach(function(S){ var R=solveFrame(S), xs=Object.keys(S.nodes).map(function(k){ return S.nodes[k][0]; }), ys=Object.keys(S.nodes).map(function(k){ return S.nodes[k][1]; });
      var x0=Math.min.apply(null,xs), x1=Math.max.apply(null,xs), y0=Math.min.apply(null,ys), y1=Math.max.apply(null,ys);
      var o={S:S, R:R, x0:x0, x1:x1, y0:y0, y1:y1}; all.push(o);
      if (vert){ o.ox=-(x0+x1)/2*KU; o.oy=oy-y1*KU; oy=o.oy+y0*KU-(spec.vgap||3.6); }
      else { o.ox=ox-x0*KU; o.oy=(S.dy||0)*KU; ox+=(x1-x0)*KU+(spec.gap||4.2); }
      box[0]=Math.min(box[0],o.ox+x0*KU); box[2]=Math.max(box[2],o.ox+x1*KU); box[1]=Math.min(box[1],o.oy+y0*KU-1.6); box[3]=Math.max(box[3],o.oy+y1*KU+2.0); });
    // 変位の拡大率：答え後は全部共通（比が見える）、答え前は1つずつ同じ大きさ（比は分からない）
    var tgt=spec.amp||0.32;
    all.forEach(function(o){ var mx=0; Object.keys(o.R.nd).forEach(function(k){ var d=o.R.disp(k); mx=Math.max(mx,Math.hypot(d[0],d[1])); }); o.R.mems.forEach(function(m){ for (var t=0;t<=1;t+=0.1){ var v=m.v(t); mx=Math.max(mx,Math.hypot(v[0],v[1])); } }); o.mx=mx||1; });
    var gmx=Math.max.apply(null, all.map(function(o){ return o.mx; }));
    var mmx=1e-9; all.forEach(function(o){ o.R.mems.forEach(function(m){ for (var i=0;i<=40;i++) mmx=Math.max(mmx,Math.abs(m.M(i/40*m.L))); }); });
    var nmx=1e-9; all.forEach(function(o){ o.R.mems.forEach(function(m){ nmx=Math.max(nmx,Math.abs(m.N)); }); });
    var flat=all.every(function(o){ return o.R.mems.every(function(m){ return Math.abs(m.s)<1e-6; }); });
    if (!spec.noGround && !flat && !spec.truss){ if (vert) all.forEach(function(o){ kGround(sc, o.ox+o.x0*KU-1.5, o.ox+o.x1*KU+1.5, o.oy+o.y0*KU-0.62, 3.2); });
      else { var gy=Math.min.apply(null, all.map(function(o){ return o.oy+o.y0*KU; })); kGround(sc, box[0]-2, box[2]+2, gy-0.62, 4.5); } }
    all.forEach(function(o){ var S=o.S;
      o.objs=o.R.mems.map(function(m){ var mo=m.o||{}, col=mo.rigid?KC.rigid:(mo.color||KC.mem); var ob=kMember(sc, m, {color:col, bw:mo.truss?0.22:0.34, bd:mo.rigid?0.5:(mo.truss?0.22:0.32), segs:mo.truss?2:24}); ob.userData.m=m; return ob; });
      o.ghost=o.R.mems.map(function(m){ var ob=kMember(sc, m, {mat:km(KC.ghost,0.22), bw:0.36, bd:0.36, segs:2}); kShape(ob,m,0,o.ox); ob.position.y=o.oy; return ob; });
      o.hinges=[]; o.R.mems.forEach(function(m){ if (m.h1) o.hinges.push([m,0]); if (m.h2) o.hinges.push([m,1]); });
      var seen={}; o.hinges=o.hinges.filter(function(h){ var n=h[1]?h[0].b:h[0].a; if (seen[n.k]||(S.sup&&S.sup[n.k]&&S.sup[n.k]!=='fix')) return false; return seen[n.k]=true; }).map(function(h){ return [h[0],h[1],kHinge(sc)]; });
      Object.keys(S.sup||{}).forEach(function(k){ var n=S.nodes[k], t=S.sup[k], dirx=(S.supDir&&S.supDir[k])||0;
        var horiz=o.R.mems.some(function(m){ return (m.a.k===k||m.b.k===k) && Math.abs(m.s)<0.3; });   // 梁の端なら、梁の下面に合わせる
        var g=kSupport(sc, o.ox+n[0]*KU, n[1]*KU+o.oy-((t!=='fix'&&!dirx&&horiz)?0.17:0), t, dirx); (o.sups=o.sups||[]).push({k:k, g:g, x:g.position.x, y:g.position.y, t:t}); });
      o.loads=(S.loads||[]).map(function(l){ var a=kFatArrow(sc, KC.load, l.len||1.7), lb=label(l.label||'P','#d2380e',0.5); sc.add(lb); return {l:l,a:a,lb:lb}; });
      o.wl=(S.members||[]).map(function(mm,i){ var w=(mm[2]||{}).wg; if (!w) return null; var m=o.R.mems[i], arr=[]; for (var j=0;j<=8;j++) arr.push(kFatArrow(sc, KC.load, 0.9));
        var lb=label((mm[2]||{}).wlabel||'w','#d2380e',0.5); sc.add(lb); return {m:m, arr:arr, lb:lb}; }).filter(Boolean);
      o.marks=(S.marks||[]).map(function(mk){ var lb=label(mk.label,'#1b4fa0',0.48); sc.add(lb); var lv=label('','#1b4fa0',0.48); sc.add(lv); return {mk:mk, lb:lb, lv:lv}; });
      o.names=(S.labels||[]).map(function(t){ var lb=label(t[1], t[2]||'#18202a', t[3]||0.5); sc.add(lb); return {t:t, lb:lb}; });
      if (S.name){ var nl=label(S.name,'#18202a',0.6); sc.add(nl); nl.position.set(o.ox+((S.namePos||[null])[0]!=null?S.namePos[0]*KU:0), (S.namePos?S.namePos[1]*KU:-1.5)+o.oy, 0.4); }
      o.md=o.R.mems.map(function(m){ var g=kMDiagram(sc, m, o.ox, 1.35/mmx); g.position.y=o.oy; g.visible=false; return g; });
      o.nl=o.R.mems.map(function(m){ if (!spec.truss) return null; var lb=label('','#18202a',0.42); sc.add(lb); lb.visible=false; return lb; }); });
    var dd=kFit(st, box); kScaleLabels(st, dd); st.refit=function(){ kFit(st, box); };
    function setLab(lb, t, h){ var n=label(t, lb.userData.col||'#1b4fa0', h||0.48); lb.material.map=n.material.map; lb.scale.copy(n.scale).multiplyScalar(st.lk||1); lb.material.needsUpdate=true; }
    all.forEach(function(o){ o.marks.forEach(function(k){ var v=o.R.disp(k.mk.n); setLab(k.lv, k.mk.val || (k.mk.label+'＝'+kFmt(Math.abs(v[k.mk.dir==='x'?0:1])))); }); });
    // 切断線（トラスの切断法）：spec.cut＝[x（l単位）]。答えの前から出す
    var cutG=null; if (spec.cut!=null){ var o0=all[0], cy0=o0.oy+o0.y0*KU-0.8, cy1=o0.oy+o0.y1*KU+0.8;
      cutG=new T.Mesh(new T.PlaneGeometry(0.06,1,1,1), new T.MeshBasicMaterial({color:0x7c3aed, transparent:true, opacity:0.9, depthTest:false}));
      cutG.scale.y=cy1-cy0; cutG.position.set(o0.ox+spec.cut*KU, (cy0+cy1)/2, 0.3); cutG.renderOrder=6; sc.add(cutG);
      var cutP=new T.Mesh(new T.PlaneGeometry(1,1), new T.MeshBasicMaterial({color:0x7c3aed, transparent:true, opacity:0.10, side:T.DoubleSide, depthWrite:false}));
      cutP.scale.set(2.2, cy1-cy0, 1); cutP.rotation.y=Math.PI/2; cutP.position.set(o0.ox+spec.cut*KU,(cy0+cy1)/2,0); sc.add(cutP);
      var cutL=label('切断','#6d28d9',0.5); sc.add(cutL); cutL.position.set(o0.ox+spec.cut*KU, cy1+0.4, 0.3); cutL.scale.multiplyScalar(st.lk||1); }
    function upd(){ var lam=(spec.truss && !s.reveal)?0:s.lam;   // トラスは答えの前に変形を見せない（伸び縮みで符号が分かるため）
      all.forEach(function(o){ var sc_=lam*(tgt/((s.reveal||spec.common)?gmx:o.mx));
        o.R.mems.forEach(function(m,i){ var ob=o.objs[i]; kShape(ob,m,sc_,o.ox); ob.position.y=o.oy;
          if (spec.truss){ var N=m.N, on=s.reveal && Math.abs(N)>1e-6*nmx; ob.material.color.setHex(!s.reveal?KC.mem: (Math.abs(N)<1e-6*nmx?0xe6e6e6:(N>0?KC.ten:KC.comp)));
            var lb=o.nl[i]; lb.visible=s.reveal && (s.allN || !!(m.o&&m.o.name)); if (s.reveal){ var P=kAt(m,0.5,sc_,o.ox), up=(m.o&&m.o.name&&Math.abs(m.s)<0.3)?0.5:0; lb.position.set(P[0],P[1]+o.oy+up,0.5); } }
          o.md[i].visible=s.md && (s.reveal || !spec.mdAns); });
        o.hinges.forEach(function(h){ var P=kAt(h[0],h[1],sc_,o.ox); h[2].position.set(P[0],P[1]+o.oy,0); });
        (o.sups||[]).forEach(function(q){ var d=o.R.disp(q.k); q.g.position.set(q.x+d[0]*sc_*KU, q.y+d[1]*sc_*KU, 0); });
        o.loads.forEach(function(L){ var l=L.l, d=o.R.disp(l.n), n=o.S.nodes[l.n], x=o.ox+(n[0]+d[0]*sc_)*KU, y=(n[1]+d[1]*sc_)*KU+o.oy, fx=l.fx||0, fy=l.fy||0, fl=Math.hypot(fx,fy)||1, ln=l.len||1.7;
          var dx=fx/fl, dy=fy/fl, off=0.22; kPoint(L.a,[x-dx*off,y-dy*off],[dx,dy]); L.lb.position.set(x-dx*(ln+0.55)+(l.lx||0), y-dy*(ln+0.5)+(l.ly||0), 0.3); });
        o.wl.forEach(function(W){ var m=W.m; W.arr.forEach(function(a,j){ var t=j/8, P=kAt(m,t,sc_,o.ox); kPoint(a,[P[0],P[1]+o.oy+0.2],[0,-1]); a.userData.set(0.9); });
          var P=kAt(m,0.5,sc_,o.ox); W.lb.position.set(P[0], P[1]+o.oy+1.55, 0.3); });
        o.marks.forEach(function(k){ var d=o.R.disp(k.mk.n), n=o.S.nodes[k.mk.n], x=o.ox+(n[0]+d[0]*sc_)*KU, y=(n[1]+d[1]*sc_)*KU+o.oy;
          k.lb.position.set(x+(k.mk.lx||0), y+(k.mk.ly||-1.0), 0.6); k.lb.visible=lam>0.05 && !s.reveal; k.lv.position.copy(k.lb.position); k.lv.visible=lam>0.05 && s.reveal; });
        o.names.forEach(function(N){ var n=N.t[0], p=typeof n==='string'?o.S.nodes[n]:n, d=typeof n==='string'?o.R.disp(n):[0,0];
          N.lb.visible=!N.t[6] || s.reveal; N.lb.position.set(o.ox+(p[0]+d[0]*sc_)*KU+(N.t[4]||0), (p[1]+d[1]*sc_)*KU+o.oy+(N.t[5]!=null?N.t[5]:0.6), 0.5); }); }); }
    all.forEach(function(o){ if (spec.truss) o.R.mems.forEach(function(m,i){ o.nl[i].userData.col='#18202a'; var nm=(m.o&&m.o.name)?m.o.name+' ':''; setLab(o.nl[i], nm+(Math.abs(m.N)<1e-6*nmx?'0':(m.N>0?'+':'−')+kFmtP(m.N)), 0.42); }); });
    var anim=null; function go(to){ anim={from:s.lam, to:to, t0:performance.now()}; }
    st.tick=function(){ if (anim){ var k=Math.min(1,(performance.now()-anim.t0)/900), e=k<0.5?2*k*k:1-Math.pow(-2*k+2,2)/2; s.lam=anim.from+(anim.to-anim.from)*e; upd(); if (k>=1) anim=null; return true; } };
    s.allN=!spec.truss || (st.cam.aspect||1)>=0.9;
    s.lam=(spec.startLoaded||s.reveal)?1:0; upd();
    var B=[{t:spec.truss?'荷重をかける（答えの後に変形）':'荷重をかける', on:s.lam>0, f:function(on){ go(on?1:0); }}];
    if (spec.mdiag) B.push({t:'曲げモーメント図', on:false, f:function(on){ s.md=on; upd(); }});
    if (spec.truss && !s.allN) B.push({t:'全部材の数値', on:false, f:function(on){ s.allN=on; upd(); }});
    B.push({t:spec.revealLabel||'答えを見る', on:s.reveal, f:function(on){ s.reveal=on; if (on && s.lam<0.99){ go(1); btn[0].set(true); } upd(); ui.note(on); }});
    var btn=ui.buttons(B) || [];
    ui.note=function(on){ ui.setNote(on?spec.note[1]:spec.note[0]); }; ui.note(s.reveal);
  }}; }

  // ---- 座屈（柱の座屈形と座屈長さ） ----
  // spec.cols:[{name, h(l単位), bc:'ff'|'pp'|'fc'(下固定・上自由)|'fp'(下固定・上ピン)|'fs'(下固定・上は回転拘束で横に動く)|'ps'(下ピン・上は回転拘束で横に動く), lk:'0.5l', P:'P'}]
  function kMode(bc){ var k=4.4934, tk=Math.tan(k);
    var f={pp:function(u){ return Math.sin(Math.PI*u); }, ff:function(u){ return (1-Math.cos(2*Math.PI*u))/2; }, fc:function(u){ return 1-Math.cos(Math.PI*u/2); },
      fs:function(u){ return (1-Math.cos(Math.PI*u))/2; }, ps:function(u){ return Math.sin(Math.PI*u/2); },
      fp:function(u){ return (Math.sin(k*u)-tk*Math.cos(k*u)-k*u+tk)/1.0; }}[bc];
    var mx=0; for (var i=0;i<=50;i++) mx=Math.max(mx,Math.abs(f(i/50))); return function(u){ return f(u)/mx; }; }
  // 座屈長さの区間（変曲点〜変曲点、または仮想の延長）。[開始,終了]（柱の長さ＝1 の割合。1を超えると延長）
  var KBAND={pp:[0,1], ff:[0.25,0.75], fc:[-1,1], fp:[0.3008,1], fs:[0,1], ps:[0,2]};
  // 曲げモーメントが0の点（変曲点・ピン・自由端。fc は固定端で下へ鏡映した仮想柱の端 −1、ps は上へ延ばした仮想柱の端 2）
  var KZERO={pp:[0,1], ff:[0.25,0.75], fc:[-1,1], fp:[0.3008,1], fs:[0.5], ps:[0,2]};
  function kBuckleScene(spec){ return {title:spec.title, build:function(st, ui){
    var sc=st.sc, s={lam:0, reveal:!!ui.reveal}, gap=spec.gap||((st.cam.aspect||1)<0.9?3.5:4.6), cs=spec.cols, n=cs.length, H=0;
    cs.forEach(function(c){ H=Math.max(H,(c.h||1)*KU); });
    var mir=cs.some(function(c){ return KBAND[c.bc][0]<0; }), gr=kGround(sc, -gap*n/2-1, gap*n/2+1, -0.62, 4.5);
    if (mir){ gr.material.transparent=true; gr.material.opacity=0.45; gr.material.depthWrite=false; }   // 地面の下の仮想柱が透けて見えるように
    cs.forEach(function(c,i){ var x=(i-(n-1)/2)*gap, h=(c.h||1)*KU, bc=c.bc; c.x=x; c.hh=h; c.f=kMode(bc);
      c.o=column(sc,x,0,h,km(0xc9c4ba)); c.o.geometry.dispose(); var g=new T.BoxGeometry(0.34,h,0.34,1,30,1).translate(0,h/2,0); c.o.geometry=g; c.o.userData.y0=Float32Array.from(g.attributes.position.array);
      // 下端
      if (bc[0]==='f') kSupport(sc,x,0,'fix'); else { kSupport(sc,x,-0.0,'pin'); }
      // 上端
      if (bc==='ff'||bc==='fs'||bc==='ps'){ var cap=new T.Mesh(new T.BoxGeometry(bc==='ff'?1.0:1.4,0.4,1.0), km(bc==='ff'?KC.sup:KC.rigid)); c.cap=cap; sc.add(cap); }
      if (bc==='pp'||bc==='fp'){ var pg=kSupport(sc,x,h,'pin'); pg.rotation.z=Math.PI; c.capg=pg; }
      c.arr=kFatArrow(sc, KC.load, 1.6); c.lP=label(c.P||'P','#d2380e',0.5); sc.add(c.lP);
      c.lN=label(c.name+(c.bcName?'：'+c.bcName:''),'#18202a',0.42); sc.add(c.lN); c.lN.position.set(x,-1.25-((st.cam.aspect||1)<0.9&&i%2?0.65:0),0.6);
      
      // 座屈長さの帯（答えの後）
      var b=KBAND[bc], bl=(b[1]-b[0])*h; c.band=new T.Mesh(new T.BoxGeometry(0.12,bl,0.12), new T.MeshBasicMaterial({color:0x1b5fc0, transparent:true, opacity:0.85, depthTest:false})); c.band.renderOrder=6; sc.add(c.band);
      c.lkL=label('lk＝'+c.lk,'#1b4fa0',0.5); sc.add(c.lkL);
      if (b[1]>1){ c.ext=column(sc,x,0,h,km(0x5b8fd6,0.55)); c.ext.position.y=h; c.extF=function(u){ return c.f(1+u); }; }   // 上へ延ばした仮想柱
      if (b[0]<0){ c.ext=column(sc,x,0,h,km(0x5b8fd6,0.55)); c.ext.position.y=-h; c.extF=function(u){ return c.f(1-u); }; }   // 固定端で下へ鏡映した仮想柱
      c.zs=KZERO[bc].map(function(){ var z=new T.Mesh(new T.SphereGeometry(0.17,14,10), new T.MeshBasicMaterial({color:0xffffff, depthTest:false})); z.renderOrder=7;
        var r=new T.Mesh(new T.TorusGeometry(0.2,0.05,8,20), new T.MeshBasicMaterial({color:0x1b5fc0, depthTest:false})); r.renderOrder=8; z.add(r); sc.add(z); return z; }); });
    var bx=[-gap*n/2+0.6, mir?-H-0.3:-2.6, gap*n/2-0.6, H+(cs.some(function(c){ return KBAND[c.bc][1]>1; })?H*0.9:1.6)];
    kScaleLabels(st, kFit(st,bx)); st.refit=function(){ kFit(st,bx); };
    function upd(){ var a=s.lam*0.55;
      cs.forEach(function(c){ var f=c.f, h=c.hh; bend(c.o, function(u){ return a*f(u); });
        var top=a*f(1);
        if (c.cap) c.cap.position.set(c.x+top, h+0.2, 0); if (c.capg) c.capg.position.set(c.x+top, h, 0);
        kPoint(c.arr,[c.x+top, h+(c.cap?0.42:(c.capg?0.75:0.05))],[0,-1]); c.lP.position.set(c.x+top+0.7, h+1.8, 0.3);
        var b=KBAND[c.bc]; c.band.visible=s.reveal; c.lkL.visible=s.reveal;
        c.band.position.set(c.x-0.85, h*(b[0]+b[1])/2, 0.3); c.lkL.position.set(c.x+0.35, c.lN.position.y-0.75, 0.6);
        if (c.ext){ c.ext.visible=s.reveal; bend(c.ext, function(u){ return a*c.extF(u); }); }
        KZERO[c.bc].forEach(function(u,j){ var z=c.zs[j]; z.visible=s.reveal; z.position.set(c.x+a*f(Math.abs(u)), u*h, 0.25); }); }); }
    var anim=null; function go(to){ anim={from:s.lam,to:to,t0:performance.now()}; }
    st.tick=function(){ if (anim){ var k=Math.min(1,(performance.now()-anim.t0)/1100), e=k<0.5?2*k*k:1-Math.pow(-2*k+2,2)/2; s.lam=anim.from+(anim.to-anim.from)*e; upd(); if (k>=1) anim=null; return true; } };
    if (s.reveal) s.lam=1; upd();
    var btn=ui.buttons([{t:'座屈の形を見る', on:s.lam>0, f:function(on){ go(on?1:0); }},
                {t:spec.revealLabel||'座屈長さを見る', on:s.reveal, f:function(on){ s.reveal=on; if (on&&s.lam<0.99){ go(1); btn[0].set(true); } upd(); ui.note(on); }}]) || [];
    ui.note=function(on){ ui.setNote(on?spec.note[1]:spec.note[0]); }; ui.note(s.reveal);
  }}; }

  // ---- 崩壊メカニズム（仮想仕事） ----
  // spec.st:{nodes, members:[[a,b,{mp:'3Mp'}]], sup, loads}, mech:{節点:[dx,dy]（θ＝1 のときの変位、l単位）}, hinges:[{n, to, label}]
  function kMechScene(spec){ return {title:spec.title, build:function(st, ui){
    var sc=st.sc, S=spec.st, s={lam:0, reveal:!!ui.reveal}, nd=S.nodes, ks=Object.keys(nd);
    var xs=ks.map(function(k){ return nd[k][0]; }), ys=ks.map(function(k){ return nd[k][1]; }), x0=Math.min.apply(null,xs), x1=Math.max.apply(null,xs), y0=Math.min.apply(null,ys), y1=Math.max.apply(null,ys);
    var ox=-(x0+x1)/2*KU;
    kGround(sc, ox+x0*KU-2, ox+x1*KU+2, y0*KU-0.62, 4.5);
    function P(k, th){ var d=(spec.mech[k]||[0,0]); return [ox+(nd[k][0]+d[0]*th)*KU, (nd[k][1]+d[1]*th)*KU]; }
    var mems=S.members.map(function(m){ var o=m[2]||{}, g=new T.BoxGeometry(1,0.34,0.34), ob=new T.Mesh(g, km(o.beam?0xc9c4ba:0x8fb4e0)); sc.add(ob);
      var lb=(o.mp&&spec.memLabels)?label(o.mp,'#555',0.44):null; if (lb) sc.add(lb); return {a:m[0], b:m[1], o:o, ob:ob, lb:lb}; });
    Object.keys(S.sup||{}).forEach(function(k){ var hy=nd[k][1]*KU, gy=y0*KU; kSupport(sc, ox+nd[k][0]*KU, hy, S.sup[k], 0);
      if (hy-gy>0.5){ var pd=new T.Mesh(new T.BoxGeometry(1.0,hy-gy-0.45,1.3), km(0xa8a39a)); pd.position.set(ox+nd[k][0]*KU,(gy+hy-0.45)/2-0.0,0); sc.add(pd); } });   // 高い位置の柱脚は台に載せる
    var hs=spec.hinges.map(function(h){ var m=new T.Mesh(new T.SphereGeometry(0.26,16,12), new T.MeshLambertMaterial({color:KC.hinge, emissive:0x553300})); sc.add(m); var lb=label(h.label,'#b45309',0.46); sc.add(lb); return {h:h, m:m, lb:lb}; });
    var loads=(S.loads||[]).map(function(l){ var a=kFatArrow(sc, KC.load, 1.8), lb=label(l.label||'P','#d2380e',0.55); sc.add(lb); return {l:l,a:a,lb:lb}; });
    var lth=(spec.angles||[]).map(function(a){ var lb=label(a[1],'#1b4fa0',0.46); sc.add(lb); return {a:a, lb:lb}; });
    var bx=[ox+x0*KU-(spec.padL||2.4), y0*KU-1.2, ox+x1*KU+(spec.padR||1.6), y1*KU+1.4];
    kScaleLabels(st, kFit(st,bx)); st.refit=function(){ kFit(st,bx); };
    function upd(){ var th=s.lam*0.16;
      mems.forEach(function(m){ var A=P(m.a,th), B=P(m.b,th), dx=B[0]-A[0], dy=B[1]-A[1], L=Math.hypot(dx,dy);
        m.ob.scale.set(L+0.34,1,1); m.ob.position.set((A[0]+B[0])/2,(A[1]+B[1])/2,0); m.ob.rotation.z=Math.atan2(dy,dx);
        if (m.lb){ var nx=-dy/L, ny=dx/L; if (ny<0||(Math.abs(ny)<1e-3&&nx<0)){ nx=-nx; ny=-ny; } m.lb.position.set((A[0]+B[0])/2+nx*0.55*(m.o.side||1)+(m.o.lx||0), (A[1]+B[1])/2+ny*0.55*(m.o.side||1)+(m.o.ly||0), 0.4); } });
      hs.forEach(function(H){ var A=P(H.h.n,th), B=P(H.h.to,th), dx=B[0]-A[0], dy=B[1]-A[1], L=Math.hypot(dx,dy), r=0.45/L;
        H.m.position.set(A[0]+dx*r, A[1]+dy*r, 0); H.m.visible=s.lam>0.02; var sc_=0.5+0.5*s.lam; H.m.scale.set(sc_,sc_,sc_);
        H.lb.visible=s.reveal && s.lam>0.02; H.lb.position.set(A[0]+dx*r+(H.h.lx||0), A[1]+dy*r+(H.h.ly!=null?H.h.ly:0.65), 0.7); });
      loads.forEach(function(L){ var l=L.l, Q=P(l.n,th), fx=l.fx||0, fy=l.fy||0, fl=Math.hypot(fx,fy)||1, dx=fx/fl, dy=fy/fl, off=0.22;
        kPoint(L.a,[Q[0]-dx*off,Q[1]-dy*off],[dx,dy]); L.lb.position.set(Q[0]-dx*2.4+(l.lx||0), Q[1]-dy*2.3+(l.ly!=null?l.ly:0.45), 0.3); });
      lth.forEach(function(T_){ var Q=P(T_.a[0],th); T_.lb.visible=s.lam>0.3; T_.lb.position.set(Q[0]+(T_.a[2]||0), Q[1]+(T_.a[3]||0), 0.6); }); }
    var anim=null; function go(to){ anim={from:s.lam,to:to,t0:performance.now()}; }
    st.tick=function(){ if (anim){ var k=Math.min(1,(performance.now()-anim.t0)/1200), e=k<0.5?2*k*k:1-Math.pow(-2*k+2,2)/2; s.lam=anim.from+(anim.to-anim.from)*e; upd(); if (k>=1) anim=null; return true; } };
    if (s.reveal) s.lam=1; upd();
    var btn=ui.buttons([{t:'崩壊させる', on:s.lam>0, f:function(on){ go(on?1:0); }},
                {t:spec.revealLabel||'答えを見る', on:s.reveal, f:function(on){ s.reveal=on; if (on&&s.lam<0.99){ go(1); btn[0].set(true); } upd(); ui.note(on); }}]) || [];
    ui.note=function(on){ ui.setNote(on?spec.note[1]:spec.note[0]); }; ui.note(s.reveal);
  }}; }

  // ---------- 構造計算（紙の問題集）：1問ずつの設定 ----------
  // できる1-1：単純梁（2l・中央8P）と片持ち梁（2l・先端P）のたわみの比
  SCENES['P-7-1-1']=kFrameScene({title:'できる1-1　梁AとBのたわみ', gap:4.5,
    structs:[{name:'梁A', nodes:{A:[0,0],C:[1,0],B:[2,0]}, members:[['A','C'],['C','B']], sup:{A:'pin',B:'roller'},
               loads:[{n:'C',fy:-8,label:'8P'}], marks:[{n:'C',label:'δA',val:'δA＝4Pℓ³/3EI'}], labels:[[[0.5,0],'ℓ','#555',0.5,0,-0.95],[[1.5,0],'ℓ','#555',0.5,0,-0.95]]},
             {name:'梁B', nodes:{W:[0,0],E:[2,0]}, members:[['W','E']], sup:{W:'fix'}, supDir:{W:-1},
               loads:[{n:'E',fy:-1,label:'P'}], marks:[{n:'E',label:'δB',val:'δB＝8Pℓ³/3EI'}], labels:[[[1,0],'2ℓ','#555',0.5,0,-0.95]]}],
    note:['Aは単純梁（スパン2l、中央に8P）、Bは片持ち梁（長さ2l、先端にP）。「荷重をかける」でたわみ方を見てください。答えの前は、比が分からないように2本とも同じ大きさにそろえて見せています。',
          '公式：単純梁の中央 WL³/48EI、片持ち梁の先端 WL³/3EI（今回はどちらも L＝2l）。δA＝8P×(2l)³÷48EI＝4Pl³/3EI、δB＝P×(2l)³÷3EI＝8Pl³/3EI → δA：δB＝1：2（答 1）。いまは2本を同じ倍率で拡大しているので、Bが2倍たわむのが見えます。']});

  // できる3-1：支持条件と座屈長さ
  SCENES['P-47-3-1']=kBuckleScene({title:'できる3-1　支持条件と座屈長さ',
    cols:[{name:'A', bc:'ff', bcName:'両端固定', lk:'0.5ℓ'}, {name:'B', bc:'pp', bcName:'両端ピン', lk:'ℓ'}, {name:'C', bc:'fc', bcName:'下固定・上自由', lk:'2ℓ'}],
    note:['3本とも長さは l。「座屈の形を見る」で、それぞれが座屈するときの曲がり方を、大きさをそろえて比べます（同時に座屈するわけではありません）。座屈長さ＝その柱と同じ荷重で座屈する「両端ピン柱」の長さ＝曲げモーメントが0の点（変曲点・ピン端・自由端）から次の0の点までの、半波1つ分の長さです。',
          '○印が曲げモーメント0の点、青い帯が半波1つ分＝座屈長さ。A 両端固定は l/4〜3l/4 の真ん中だけが半波 → 0.5l。B 両端ピンは全長が半波 → l。C は固定端で下に鏡映したうすい柱を足すと、自由端から自由端までで半波 → 2l（答 4）。座屈荷重 Pe＝π²EI/lk² なので、座屈しにくさは A：B：C＝4：1：1/4。']});

  // できる5-1：3本柱のラーメンの崩壊荷重（仮想仕事）
  SCENES['P-77-5-1']=kMechScene({title:'できる5-1　ラーメンの崩壊荷重',
    st:{nodes:{a:[0,0],b:[0,1],c:[1,0],d:[1,1],e:[2,0.5],f:[2,1]},
        members:[['a','b',{mp:'3Mp',side:-1}],['b','d',{mp:'2Mp',beam:1,side:-1}],['c','d',{mp:'3Mp',side:-1}],['d','f',{mp:'2Mp',beam:1,side:-1}],['e','f',{mp:'3Mp'}]],
        sup:{a:'fix',c:'fix',e:'fix'}, loads:[{n:'b',fx:1,label:'Pu'}]},
    mech:{b:[1,0],d:[1,0],f:[1,0]},
    hinges:[{n:'a',to:'b',label:'①',lx:-0.6,ly:0.1},{n:'b',to:'d',label:'②',lx:0.1,ly:0.65},{n:'c',to:'d',label:'③',lx:-0.6,ly:0.1},{n:'d',to:'c',label:'④',lx:-0.6,ly:-0.1},{n:'e',to:'f',label:'⑤',lx:0.65,ly:0.0},{n:'f',to:'d',label:'⑥',lx:-0.1,ly:0.65}],
    angles:[['a','θ',0.5,1.5],['e','2θ',-0.75,0.9]],
    note:['柱は全塑性モーメント 3Mp、梁は 2Mp（青＝柱、灰＝梁）。「崩壊させる」で、黄色い塑性ヒンジができて骨組が横に倒れる様子を見てください（小さな変形を大きく誇張しています）。梁は横に lθ 動きます。右の柱は長さ l/2 なので、同じ移動でも回転角は 2θ になります。',
          '内力の仕事＝Σ（ヒンジの Mp × 回転角）。左：①柱脚 3Mp·θ＋②梁端 2Mp·θ。中央：③柱脚 3Mp·θ＋④柱頭 3Mp·θ（中央の節点は左右の梁を合わせると 4Mp、柱頭は 3Mp なので柱頭が先に降伏）。右：⑤柱脚 3Mp·2θ＋⑥梁端 2Mp·2θ。合計 21Mpθ。外力の仕事 Pu×lθ と等しいとおいて Pu＝21Mp/l（答 3）。']});

  // できる8-1：トラスの上弦材ABの軸方向力
  SCENES['P-131-8-1']=kFrameScene({title:'できる8-1　トラスの上弦材AB', truss:true, amp:0.35, cut:1.5, revealLabel:'軸方向力を見る',
    structs:[{nodes:{n0:[0,0],n1:[1,0],n2:[2,0],n3:[3,0],n4:[4,0],A:[1,1],B:[2,1],n5:[3,1]},
      members:[['n0','n1',{truss:1}],['n1','n2',{truss:1}],['n2','n3',{truss:1}],['n3','n4',{truss:1}],['A','B',{truss:1,name:'AB'}],['B','n5',{truss:1}],
               ['n1','A',{truss:1}],['n2','B',{truss:1}],['n3','n5',{truss:1}],['n0','A',{truss:1}],['A','n2',{truss:1}],['n2','n5',{truss:1}],['n5','n4',{truss:1}]],
      sup:{n1:'pin',n3:'roller'},
      loads:[{n:'n0',fy:-3,label:'3P'},{n:'A',fy:-2,label:'2P'},{n:'B',fy:-2,label:'2P'},{n:'n5',fy:-1,label:'P'},{n:'n4',fy:-1,label:'P'}],
      labels:[['A','A','#18202a',0.5,-0.65,0.7],['B','B','#18202a',0.5,0.65,0.7],['n2','O','#6d28d9',0.48,0.45,-0.55],['n1','7P↑','#1b4fa0',0.42,-0.9,-1.25,1]]}],
    note:['紫の線で、AB・Aから右下へ下りる斜材・下弦材の3本を切ります（切断法）。左側だけを取り出して、つりあいを考えます。まず左の支点の反力を求め、次に「Bの真下の点O」まわりのモーメントを考えると、斜材と下弦材の力が消えて AB だけが残ります。答えの前は、変形・色・数字を隠しています。',
          '左の支点の反力は 7P（右の支点まわりのモーメントから）。Oまわり：3P×2l＋2P×l－7P×l－N_AB×l＝0 → N_AB＝＋P（引張、答 4）。青＝引張、赤＝圧縮、灰＝0。変形も見られます（大きく拡大）。']});

  // ---------- 全画面の枠 ----------
  var CUR=null;
  function close(){ if (!CUR) return; CUR.st.dispose(); CUR.box.remove(); CUR=null; }
  function open(id, opt){ opt=opt||{}; var S=SCENES[base(id)]; if (!S) return false; close();
    var box=document.createElement('div'); box.className='fig3d';
    box.innerHTML='<div class="f3h"><b></b><button type="button" class="f3x">閉じる</button></div><div class="f3v"></div><div class="f3b"></div><div class="f3n"></div>';
    box.querySelector('b').textContent=S.title; document.body.appendChild(box);
    box.querySelector('.f3x').onclick=close;
    var st=stage(box.querySelector('.f3v')); if (!st){ box.remove(); return false; }
    var ui={reveal:!!opt.reveal,
      buttons:function(list){ var w=box.querySelector('.f3b'); return list.map(function(b){ var e=document.createElement('button'); e.type='button'; e.textContent=b.t; var on=!!b.on; e.classList.toggle('on',on);
        e.onclick=function(){ on=!on; e.classList.toggle('on',on); b.f(on); st.dirty=true; }; w.appendChild(e); return {set:function(v){ on=!!v; e.classList.toggle('on',on); }}; }); },
      setNote:function(t){ box.querySelector('.f3n').textContent=t; } };
    S.build(st, ui); CUR={st:st, box:box}; return true; }
  // 見た目（index.html に足さなくて済むよう、ここで1回だけ入れる）
  var css=document.createElement('style'); css.textContent=
    '.fig3d{position:fixed;inset:0;z-index:9000;background:#f4f7fa;display:flex;flex-direction:column;color:#18202a}'+
    '.fig3d .f3h{display:flex;align-items:center;gap:8px;padding:10px 12px;padding-top:max(10px,env(safe-area-inset-top))}.fig3d .f3h b{flex:1;font-size:16px}'+
    '.fig3d .f3v{flex:1;min-height:0;position:relative}.fig3d canvas{display:block;width:100%!important;height:100%!important;touch-action:none}'+
    '.fig3d .f3b{display:flex;flex-wrap:wrap;gap:8px;padding:8px 12px}.fig3d button{font:inherit;font-weight:700;min-height:44px;padding:0 14px;border-radius:12px;border:2px solid #cfd6de;background:#fff;color:#18202a}'+
    '.fig3d button.on{background:#ff6a1a;border-color:#ff6a1a;color:#fff}.fig3d .f3n{padding:0 14px 14px;padding-bottom:max(14px,env(safe-area-inset-bottom));font-size:15px;line-height:1.6}';
  document.head.appendChild(css);
  window.FIG3D={has:function(id){ return !!SCENES[base(id)]; }, open:open, close:close, ids:Object.keys(SCENES)};
})();
