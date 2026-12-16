/* 問題の3D図（v3.32〜）。three.js は game/gm3d_lib.js（window.GM_THREE）を使う。
   FIG3D.has(id) で3D図がある問題か調べ、FIG3D.open(id, {reveal}) で全画面に出す。
   iPadで軽く：見えている間だけ描く・最大30fps・影なし・解像度は最大2倍。 */
(function(){
  var L=window.GM_THREE; if (!L) return; var T=L.THREE;
  function base(id){ return String(id||'').trim().replace(/-\d+$/,''); }   // R2-Ⅳ-3-0 → R2-Ⅳ-3（肢の番号を外す）
  var SCENES={};

  // ---------- 共通：舞台 ----------
  function stage(el){ var r; try{ r=new T.WebGLRenderer({antialias:true, powerPreference:'low-power'}); }catch(e){ return null; }
    r.setPixelRatio(Math.min(2, window.devicePixelRatio||1)); r.outputColorSpace=T.SRGBColorSpace; el.appendChild(r.domElement);
    var sc=new T.Scene(); sc.background=new T.Color(0xdce9f3);
    var cam=new T.PerspectiveCamera(38,1,0.1,300);
    sc.add(new T.HemisphereLight(0xffffff,0x9aa98a,1.7)); var d=new T.DirectionalLight(0xffffff,1.7); d.position.set(6,14,10); sc.add(d);
    var C=new L.OrbitControls(cam, r.domElement); C.enableDamping=true; C.enablePan=false; C.maxPolarAngle=Math.PI*0.49;
    var st={r:r, sc:sc, cam:cam, C:C, el:el, tick:null, last:0, dead:false};
    function size(){ var w=el.clientWidth, h=el.clientHeight; if(!w||!h) return; r.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); }
    st.ro=new ResizeObserver(size); st.ro.observe(el); size();
    function loop(t){ if (st.dead) return; requestAnimationFrame(loop);
      if (document.hidden || !el.isConnected) return; if (t-st.last<33) return; var dt=Math.min(0.1,(t-(st.last||t))/1000); st.last=t;
      C.update(); if (st.tick) st.tick(dt, t/1000); r.render(sc,cam); }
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
    upd(0); st.tick=function(dt,t){ if (s.quake) upd(t); };
    ui.buttons([{t:'地震で揺らす', on:false, f:function(on){ s.quake=on; upd(performance.now()/1000); }},
                {t:'せん断力を見る', on:s.reveal, f:function(on){ s.reveal=on; upd(performance.now()/1000); ui.note(on); }}]);
    ui.note=function(on){ ui.setNote(on?'剛梁なので柱頭は回転しない。柱の水平剛性は 柱脚ピン 3EI/h³・柱脚固定 12EI/h³。同じ P を剛性の比で分ける → QA＝QC＝P/2 ＞ QB＝P/5（答 2）':'柱脚の▲はピン、■は固定。指で回して、柱の曲がり方の違いを見てください。'); };
    ui.note(s.reveal);
  }};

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
      buttons:function(list){ var w=box.querySelector('.f3b'); list.forEach(function(b){ var e=document.createElement('button'); e.type='button'; e.textContent=b.t; var on=!!b.on; e.classList.toggle('on',on);
        e.onclick=function(){ on=!on; e.classList.toggle('on',on); b.f(on); }; w.appendChild(e); }); },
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
