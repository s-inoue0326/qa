/* QA 記憶の宮殿（v3.44）。three.js は game/gm3d_lib.js（window.GM_THREE）を使う。
   部屋は palace.glb（Codex が Blender で作成：RCマンションのモデルルーム、locus_1〜8＝札の場所、path_0〜8＝人の立つ場所、mat_1〜8＝色の敷物）。
   iPadで軽く：動くとき（次の場所へ歩く約0.9秒）だけ描き、止まったら描かない。影なし・解像度は最大2倍。 */
(function(){
  var L=window.GM_THREE; if (!L) return; var T=L.THREE;
  var NAMES=['玄関ドア','下駄箱','分電盤','浴室','レンジフード','ソファ','窓・サッシ','バルコニーの手すり'];
  var COLS=['#e53935','#1e63d6','#f2b705','#2e9d57','#8e44c9','#20a8c8','#f07c1a','#e0559a'];
  var CNAME=['赤','青','黄','緑','紫','水色','橙','ピンク'];
  var P={el:null, r:null, sc:null, cam:null, glb:null, loc:[], pth:[], card:null, k:0, anim:0, raf:0};
  function load(url){ return new Promise(function(ok,ng){ new L.GLTFLoader().load(url,function(g){ ok(g.scene); },undefined,ng); }); }
  function cardTex(n,k){ var c=document.createElement('canvas'); c.width=256; c.height=176; var x=c.getContext('2d');
    x.fillStyle='#fff'; x.fillRect(0,0,256,176); x.fillStyle=COLS[k]; x.fillRect(0,0,256,30);
    x.fillStyle='#fff'; x.font='bold 22px sans-serif'; x.fillText((k+1)+' '+NAMES[k],10,23);
    x.fillStyle='#1b1f2a'; x.font='bold 96px sans-serif'; x.textAlign='center'; x.fillText('Q'+n,128,140);
    var t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; return t; }
  function size(){ if (!P.r) return; var W=P.el.clientWidth||300, H=P.el.clientHeight||200; P.r.setSize(W,H); P.cam.aspect=W/H; P.cam.updateProjectionMatrix(); draw(); }
  function draw(){ if (P.r && P.el && P.el.offsetParent!==null) P.r.render(P.sc,P.cam); }
  function eye(k){ var l=P.loc[k], p=P.pth[k+1]||P.pth[0]; var d=new T.Vector3(p.x-l.x,0,p.z-l.z); if (d.lengthSq()<1e-6) d.set(-1,0,0); d.normalize();
    return new T.Vector3(l.x+d.x*2.0, 2.15, l.z+d.z*2.0); }
  function look(k){ var l=P.loc[k]; return new T.Vector3(l.x,1.05,l.z); }
  function init(el){ P.el=el; var r; try{ r=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'}); }catch(e){ return Promise.reject('nogl'); }
    r.setPixelRatio(Math.min(2,window.devicePixelRatio||1)); r.outputColorSpace=T.SRGBColorSpace; el.appendChild(r.domElement); P.r=r;
    P.sc=new T.Scene(); P.sc.background=new T.Color('#e9edf4');
    P.sc.add(new T.HemisphereLight(0xffffff,0xb9c2d0,1.6)); var dl=new T.DirectionalLight(0xffffff,1.4); dl.position.set(4,8,3); P.sc.add(dl);
    P.cam=new T.PerspectiveCamera(55,1,0.05,60);
    var base=window.PALACE_BASE||'';
    return load(base+'palace/palace.glb?v='+(window.APP_VER_PAL||'1')).then(function(s){ P.glb=s; P.sc.add(s);
      s.traverse(function(n){ if (n.isMesh && n.material){ [].concat(n.material).forEach(function(m){ if ('metalness' in m){ m.metalness=0; m.roughness=0.8; } }); } });
      s.updateMatrixWorld(true);
      for (var i=1;i<=8;i++){ var o=s.getObjectByName('locus_'+i); P.loc.push(o?o.getWorldPosition(new T.Vector3()):new T.Vector3(i,1.2,0)); }
      for (var j=0;j<=8;j++){ var q=s.getObjectByName('path_'+j); P.pth.push(q?q.getWorldPosition(new T.Vector3()):new T.Vector3(j,1.5,1)); }
      P.card=new T.Mesh(new T.PlaneGeometry(0.62,0.43), new T.MeshBasicMaterial({side:T.DoubleSide})); P.sc.add(P.card);
      P.cam.position.copy(eye(0)); P.cam.lookAt(look(0)); size();
      window.addEventListener('resize',size); }); }
  function place(k,n){ var l=P.loc[k]; if (P.card.material.map) P.card.material.map.dispose(); P.card.material.map=cardTex(n,k); P.card.material.needsUpdate=true;
    P.card.position.set(l.x,1.25,l.z); P.card.lookAt(eye(k).setY(1.25)); }
  // k=0〜7 の場所へ歩く（n＝その場所に置く問題の番号）
  function go(k,n){ if (!P.r) return; k=((k%8)+8)%8; place(k,n);
    var from=P.cam.position.clone(), fl=new T.Vector3(); P.cam.getWorldDirection(fl); fl.multiplyScalar(2).add(from);
    var to=eye(k), tl=look(k), t0=performance.now(), dur=(k===P.k?1:900); P.k=k; cancelAnimationFrame(P.raf);
    var last=0;
    (function step(now){ var t=Math.min(1,(now-t0)/dur), e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
      if (now-last>=33 || t>=1){ last=now; P.cam.position.lerpVectors(from,to,e); var lk=fl.clone().lerp(tl,e); P.cam.lookAt(lk); draw(); }
      if (t<1) P.raf=requestAnimationFrame(step); })(t0); }
  window.PALACE={ NAMES:NAMES, COLS:COLS, CNAME:CNAME,
    open:function(el){ if (P.el===el && P.r) return Promise.resolve(); return init(el); },
    go:go, redraw:function(){ size(); } };
})();
