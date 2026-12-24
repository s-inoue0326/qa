/* QA バトルの3D表示（v2.93）。three.js は gm3d_lib.js（window.GM_THREE）から使う。
   iPadで軽く：画面に出ているあいだだけ描く・最大30fps・影なし・解像度は最大2倍。 */
(function(){
  var L=window.GM_THREE; if (!L) return; var T=L.THREE;
  var cache={};   // GLB は1回だけ読む
  function loadGlb(url){ if (!cache[url]) cache[url]=new Promise(function(ok,ng){ new L.GLTFLoader().load(url, function(g){ ok(g.scene); }, undefined, ng); }).catch(function(e){ delete cache[url]; throw e; });   // 失敗は覚えない（次に読み直せる）
    return cache[url].then(function(s){ return s.clone(true); }); }
  function matFix(o){ o.traverse(function(n){ if (n.isMesh && n.material){ [].concat(n.material).forEach(function(m){ if ('metalness' in m){ m.metalness=0; m.roughness=0.75; } m.needsUpdate=true; }); } }); return o; }
  function fit(obj, h){ matFix(obj); var b=new T.Box3().setFromObject(obj), s=b.getSize(new T.Vector3()), c=b.getCenter(new T.Vector3()), k=h/(s.y||1);
    obj.scale.multiplyScalar(k); obj.position.set(-c.x*k, -b.min.y*k, -c.z*k); var p=new T.Group(); p.add(obj); return p; }
  function base(el, opt){ var W=el.clientWidth||300, H=el.clientHeight||200;
    var r; try{ r=new T.WebGLRenderer({antialias:true, alpha:true, powerPreference:'low-power'}); }catch(e){ return null; }
    r.setPixelRatio(Math.min(2, window.devicePixelRatio||1)); r.setSize(W,H); r.outputColorSpace=T.SRGBColorSpace; el.appendChild(r.domElement);
    var sc=new T.Scene(), cam=new T.PerspectiveCamera(opt.fov||35, W/H, 0.1, 200);
    sc.add(new T.HemisphereLight(0xffffff, 0x88aa66, 1.6)); var d=new T.DirectionalLight(0xffffff, 1.6); d.position.set(4,8,6); sc.add(d);
    var st={r:r, sc:sc, cam:cam, el:el, on:true, last:0, tick:null, dead:false};
    function loop(t){ if (st.dead) return; requestAnimationFrame(loop);
      if (!st.on || document.hidden || !el.isConnected || el.offsetParent===null) return;
      if (t-st.last<((st.busy&&st.busy())?33:66)) return;   /* 動いている間は30fps、待機中（ゆらゆら）は15fpsで電池を節約 */ var dt=Math.min(0.1,(t-(st.last||t))/1000); st.last=t;   // 30fps まで
      if (st.tick) st.tick(dt, t/1000); r.render(sc, cam); }
    requestAnimationFrame(loop);
    st.resize=function(){ var w=el.clientWidth, h=el.clientHeight; if (!w||!h) return; r.setSize(w,h); cam.aspect=w/h; cam.updateProjectionMatrix(); };
    st.dispose=function(){ st.dead=true; try{ r.dispose(); r.forceContextLoss(); }catch(e){} if (r.domElement.parentNode) r.domElement.remove(); };
    return st; }

  // ---- バトル欄のキャラ：その場でふわふわ、○で前へ突進＋1回転、×でのけぞる、撃破で跳ねる ----
  function pet(el, url, opt){ opt=opt||{}; var st=base(el,{fov:30}); if (!st) return Promise.reject('webgl');
    st.cam.position.set(0,1.1,4.2); st.cam.lookAt(0,0.8,0);
    return loadGlb(url).catch(function(e){ st.dispose(); throw e; }).then(function(m){ var g=fit(m, 1.7); g.rotation.y=(window.GM3D.ROT||0)+(opt.face||0); st.sc.add(g);
      var act=null, t0=0, baseRy=g.rotation.y, dir=opt.dir||1, amp=(opt.amp==null?0.35:opt.amp), spin=(opt.spin!==false), trav=spin?0.9:0;   // dir=-1 は左向き（敵）
      // 待機でいちばん横を向いた姿（左右とも）が枠に入るところまでカメラを引く（今まで入っていたモデルは 4.2 のまま）
      st.frame=function(){ var th=Math.tan(st.cam.fov*Math.PI/360), A=st.cam.aspect, d=4.2, v=new T.Vector3(), ry=g.rotation.y, px=g.position.x, py=g.position.y; g.position.set(0,0,0);
        [baseRy-amp, baseRy+amp].forEach(function(a){ g.rotation.y=a; g.updateMatrixWorld(true);
          g.traverse(function(n){ if (!n.isMesh) return; var P=n.geometry.attributes.position; for (var i=0;i<P.count;i++){ v.fromBufferAttribute(P,i).applyMatrix4(n.matrixWorld); d=Math.max(d, Math.abs(v.x)*1.06/(th*A)+v.z); } }); });
        g.rotation.y=ry; g.position.set(px,py,0); st.cam.position.set(0, 0.8+0.3*d/4.2, d); st.cam.lookAt(0,0.8,0); st.dbg={d:+d.toFixed(2)}; };
      st.frame(); var rs=st.resize, sw=el.clientWidth, sh=el.clientHeight;
      st.resize=function(){ var w=el.clientWidth, h=el.clientHeight; if (!w || !h || (w===sw && h===sh)) return; sw=w; sh=h; rs(); st.frame(); st.r.render(st.sc, st.cam); };   // 大きさが変わったときだけ（setSize は絵を消すので、すぐ描き直す）
      st.tick=function(dt, t){ var k=act?(t-t0):0;
        if (act==='attack'){ var p=Math.min(1,k/0.7); g.position.x=dir*Math.sin(p*Math.PI)*trav; g.position.y=Math.sin(p*Math.PI)*0.25;
          if (spin) g.rotation.y=baseRy+dir*p*Math.PI*2; else { g.rotation.y=baseRy; g.rotation.z=Math.sin(p*Math.PI*4)*0.12; }
          if (p>=1){ act=null; g.rotation.z=0; } }
        else if (act==='hit'){ var q=Math.min(1,k/0.5); g.position.x=-dir*Math.sin(q*Math.PI)*(spin?0.35:0.15); g.rotation.z=Math.sin(q*Math.PI*4)*0.15*(1-q); if (q>=1){ act=null; g.rotation.z=0; } }
        else if (act==='joy'){ var j=Math.min(1,k/1.0); g.position.y=Math.abs(Math.sin(j*Math.PI*3))*0.35; g.rotation.y=baseRy+Math.sin(j*Math.PI*2)*Math.min(0.6,amp*1.7); if (j>=1) act=null; }
        else if (window.GM3D_STILL){ g.position.set(0,0,0); g.rotation.y=baseRy; g.rotation.z=0; }   // ⏸：待機のゆれだけ止める（攻撃・喜びは動く）
        else { g.position.set(0, Math.sin(t*2)*0.05, 0); g.rotation.y=baseRy+Math.sin(t*0.7)*amp; g.rotation.z=0; } };
      st.play=function(a){ act=a; t0=performance.now()/1000; }; st.busy=function(){ return !!act; };
      return st; }); }

  // ---- 自分の建物：ブロックを3Dで、指で回せる。前回見た所から増えた分は上から落ちてくる ----
  function town(el, o){ var st=base(el,{fov:35}); if (!st) return Promise.reject('webgl');
    var C=new L.OrbitControls(st.cam, st.r.domElement); C.enableDamping=true; C.enablePan=false; C.autoRotate=true; C.autoRotateSpeed=1.2;
    C.minDistance=5; C.maxPolarAngle=Math.PI*0.48;
    var W=o.W, D=o.D, v=o.vox, fl=Math.max(1, Math.ceil(v.length/(W*D))), cx=W/2, cy=D/2, top=fl;
    var dist=Math.max(top*1.9, 15); C.maxDistance=dist*2.2; C.target.set(0, top/2, 0); st.cam.position.set(dist*0.62, top/2+dist*0.38, dist*0.7); C.update();
    C.addEventListener('start', function(){ C.autoRotate=false; });
    // 芝の台座
    var gm=new T.Mesh(new T.BoxGeometry(W+4, 0.5, D+4), new T.MeshLambertMaterial({color:0x84c65f})); gm.position.y=-0.25; st.sc.add(gm);
    var box=new T.BoxGeometry(0.96,0.96,0.96);
    var mW=new T.MeshLambertMaterial({color:0xeeeae0}), mG=new T.MeshLambertMaterial({color:0x8fbfee}), mF=new T.MeshLambertMaterial({color:0xc9c2b1});
    var groups=[[],[],[]]; v.forEach(function(p,i){ var x=p[0], y=p[1], z=p[2], edge=(x===0||y===0||x===W-1||y===D-1); var k=z===0?2:(edge&&(x+y)%2===1)?1:0; groups[k].push([p,i]); });
    var m4=new T.Matrix4(), drops=[];
    [mW,mG,mF].forEach(function(mat,k){ var a=groups[k]; if (!a.length) return; var im=new T.InstancedMesh(box, mat, a.length);
      a.forEach(function(e,j){ var p=e[0]; m4.makeTranslation(p[0]-cx+0.5, p[2]+0.5, p[1]-cy+0.5); im.setMatrixAt(j,m4); if (e[1]>=o.prev) drops.push({im:im, j:j, p:p, d:(e[1]-o.prev)*0.12}); });
      st.sc.add(im); });
    var pg=null; if (o.petGlb) loadGlb(o.petGlb).then(function(m){ pg=fit(m, 2.6); pg.position.set(W/2+1.6, 0, D/2+0.6); pg.rotation.y=(window.GM3D.ROT||0)-0.6; st.sc.add(pg); }).catch(function(){});
    var t0=null; st.tick=function(dt, t){ C.update(); if (t0===null) t0=t; var k=t-t0;
      drops.forEach(function(e){ var q=Math.max(0, Math.min(1,(k-e.d)/0.45)), yy=e.p[2]+0.5+(1-q)*(1-q)*8; m4.makeTranslation(e.p[0]-cx+0.5, yy, e.p[1]-cy+0.5); e.im.setMatrixAt(e.j,m4); e.im.instanceMatrix.needsUpdate=true; });
      if (pg) pg.position.y=Math.abs(Math.sin(t*2.2))*0.15; };
    st.busy=function(){ return true; }; st.controls=C; var od=st.dispose; st.dispose=function(){ C.dispose(); od(); };
    return Promise.resolve(st); }
  // ---- 主人公（v3.37）：骨組み入りの hero.glb。動き idle/attack/joy/hit は Blender で作ったものを再生。
  //   装備は取り付け点（attach_hand_R / attach_hand_L / attach_head / attach_body）の子に置くだけ（決まりは game/hero/SPEC.md）
  function hero(el, url, opt){ opt=opt||{}; var st=base(el,{fov:30}); if (!st) return Promise.reject('webgl');
    st.cam.position.set(0,1.0,4.6); st.cam.lookAt(0,0.8,0);
    return new Promise(function(ok,ng){ new L.GLTFLoader().load(url, ok, undefined, ng); }).catch(function(e){ st.dispose(); throw e; }).then(function(gl){
      var m=gl.scene; matFix(m); var g=fit(m, 1.6); g.rotation.y=(opt.face||0); st.sc.add(g);
      var mx=new T.AnimationMixer(m), acts={}; (gl.animations||[]).forEach(function(c){ acts[c.name]=mx.clipAction(c); });
      var cur=null; function go(n, once){ var a=acts[n]; if (!a) return false; a.reset(); a.setLoop(once?T.LoopOnce:T.LoopRepeat, once?1:Infinity); a.clampWhenFinished=!!once; if (cur && cur!==a) a.crossFadeFrom(cur, 0.12, false); a.play(); cur=a; return true; }
      mx.addEventListener('finished', function(){ go('idle'); });
      if (!go('idle')) { /* 動きが無いモデルでも表示はする */ }
      // 装備ごとに、武器の先まで入るようにカメラを合わせる（大きい剣ほど少し引く）
      var hb=new T.Box3().setFromObject(g), hc=hb.getCenter(new T.Vector3()), hs=hb.getSize(new T.Vector3());   // 体だけの大きさ（装備の前）
      st.frame=function(){ var b=new T.Box3().setFromObject(g), c=b.getCenter(new T.Vector3()), vh=2*Math.tan(st.cam.fov*Math.PI/360);
        var d=hs.y*1.3/vh+hs.z/2, y=hb.min.y+hs.y*0.56, x=Math.max(hc.x-hs.y*0.15, Math.min(hc.x+hs.y*0.15, c.x));   // 体の高さで合わせ、長い武器の側へ少しだけ寄せる
        st.cam.position.set(x, y+d*0.04, hc.z+d); st.cam.lookAt(x, y, hc.z); };
      st.frame(); if (acts.idle) mx.update(0);   // 止める設定で開いても、idle の最初の姿勢を当てておく
      var t0=null; st.tick=function(dt, t){ if (window.GM3D_STILL && (!cur || cur===acts.idle)){ if (!acts.idle) g.position.y=0; return; } mx.update(dt); if (!acts.idle){ g.position.y=Math.sin(t*2)*0.04; } };   // ⏸ の間は待機の動きを止める
      st.busy=function(){ return !!cur && cur!==acts.idle; };
      st.play=function(a){ if (!go(a, true)){ /* 動きが無ければ少し跳ねるだけ */ } };
      var slots={}; st.equip=function(key, node, glb){ var at=m.getObjectByName(node); if (slots[key]){ if (slots[key].parent) slots[key].parent.remove(slots[key]); slots[key]=null; } if (!at || !glb){ st.frame(); return Promise.resolve(false); }
        return loadGlb(glb).then(function(o){ matFix(o); o.userData.equip=key; at.add(o); slots[key]=o; st.frame(); return true; }).catch(function(){ return false; }); };
      st.hasNode=function(n){ return !!m.getObjectByName(n); }; st.slots=slots; st.T=T; st.m=m;   // テスト用（gm3HeroDbg）
      return st; }); }
  window.GM3D={pet:pet, town:town, hero:hero, ok:true, ROT:0};
})();
