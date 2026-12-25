globalThis.__pal=(await fetch('pal.json').then(r=>r.json()));
import { run } from './common.js'; import { R, Vox, paintVox, tree, hash } from './vox.js'; import { rampFrom } from './engine/pixelcore.js';
const SC='__SCENE__', W=480, H=160;
const mix=(a,b,t)=>{let o=0;for(const s of [16,8,0]){const p=(a>>s)&255,q=(b>>s)&255;o|=Math.round(p+(q-p)*t)<<s;}return o;};
// 場所ごとの設定：空の色、かすみの色、光、遠くの山、中くらいの建物、手前の地面と小物
const crenel=(V,x,y,z,w,m)=>{for(let i=0;i<w;i+=2)V.set(x+i,y,z,m);};
const C={
 tower:{sky:[0x1c2258,0x3a3f8c,0x7466b4,0xd89cc0],haze:0x6a64b0,far:.5,mid:.2,near:.30,nearCol:0x2c3a80,sun:[.80,.84,1],amb:[.34,.34,.44],stars:1,clouds:0x8f86c8,cloud2:0x7268b0,
  hills:x=>3.2+2.6*Math.sin(x*.24+2)+1.8*Math.sin(x*.5),cap:'snow',body:'rock',low:'rock',g:'grass',
  build(V){V.box(0,0,0,82,5,1,'grass');for(let x=0;x<82;x++)if(Math.sin(x*.2)>.1)V.set(x,4,1,'grass');
   // 環境設備の塔
   V.box(38,1,1,5,3,5,'white');V.box(39,1,1,3,1,5,'cy');for(const z of [3,5])V.set(40,0,z,'win');V.box(37,0,6,7,4,1,'slate');V.box(39,1,7,3,2,1,'cy');V.set(40,1,8,'lamp');
   // 風車
   V.box(19,2,1,3,2,5,'rbrick');V.box(18,1,6,5,3,1,'slate');V.set(20,1,1,'door');for(const k of [1,2,3])for(const [i,j] of [[k,k],[-k,k],[k,-k],[-k,-k]])V.set(20+i,0,6+j,'white');V.set(20,0,6,'gold');
   // 灯台
   for(let z=1;z<6;z++)V.box(62,1,z,3,2,1,z%2?'white':'cy');V.box(62,1,6,3,2,1,'lamp');V.box(61,0,7,5,3,1,'slate');
   // 天文台の丸い屋根
   V.box(27,1,1,6,3,2,'white');V.box(27,1,3,6,3,1,'cy');V.box(28,1,4,4,3,1,'cy');V.set(28,1,2,'win');V.set(31,1,2,'win');
   for(const [x,h] of [[8,3],[25,2],[35,2],[46,2],[51,1],[57,2],[76,3]])tree(V,x,1,1,h,'leaf');V.box(69,1,1,3,2,3,'white');V.box(68,0,4,5,3,1,'slate');V.set(70,1,2,'win');},
  ground:(x,y,p)=>p?'water':'grass',
  prop(D){tree(D,3,1,0,3,'leaf',2);tree(D,55,1,0,3,'leaf',2);for(const x of [10,47]){D.box(x,1,0,1,1,2,'brick');D.set(x,1,2,'lamp');}for(const x of [41,42,43,44,45,46])D.set(x,1,0,'brick');D.box(50,0,0,3,2,1,'leaf');D.box(7,0,0,2,2,1,'leaf');},flowers:[0xa8e8ff,0xffffff,0xd0a8f0]},
 maze:{sky:[0x1a1430,0x2e2450,0x4c3c78,0x7a5ea0],haze:0x241a48,far:.55,mid:0,near:.05,nearCol:0x2a2048,sun:[1,.92,.95],amb:[.34,.31,.40],stars:1,clouds:0x5c4a88,cloud2:0x4a3a72,
  hills:x=>4+(Math.floor(x/7)%2?2:0)+(Math.floor(x/11)%3),cap:'pwall',body:'pwall',low:'pwall',g:'pbrick',
  build(V){V.box(0,0,0,82,5,1,'pfloor');for(let x=0;x<82;x++){const h=[3,3,5,4,3,5,4,3,4][Math.floor(x/9)%9];V.box(x,3,1,1,1,h,'pbrick');if(x%2)V.set(x,3,h+1,'pbrick');}
   // 金の門
   V.box(31,1,1,2,2,6,'pbrick');V.box(38,1,1,2,2,6,'pbrick');V.box(31,1,6,9,2,2,'yel');V.box(33,2,1,5,1,5,'dwin');V.set(35,0,7,'fire');V.set(31,1,8,'gold');V.set(39,1,8,'gold');
   // 手前の迷路の壁とたいまつ
   for(const [x,w,h] of [[4,8,3],[16,9,2],[43,6,2],[52,9,3],[66,8,2]]){V.box(x,1,1,w,1,h,'pbrick');crenel(V,x,1,h+1,w,'pbrick');}
   for(const x of [7,20,28,42,46,56,63,70]){V.set(x,0,2,'log');V.set(x,0,3,'fire');}
   V.box(24,1,1,2,1,4,'navy');
   // 奥へ続く通路の口（暗いアーチ）と、段々に重なる壁
   for(const [x,z] of [[8,1],[19,1],[46,1],[55,1],[69,1]]){V.box(x,1,z,2,1,2,'dwin');}
   for(const x of [2,14,26,43,50,62,74]){V.box(x,2,1,1,1,4,'pbrick');V.box(x+3,3,3,2,1,2,'dwin');}},
  ground:(x,y,p)=>p?'ppath':'pfloor',
  prop(D){for(const x of [2,54]){D.box(x,1,0,4,2,4,'pbrick');D.box(x-1,0,4,6,3,1,'pfloor');D.set(x+1,0,2,'fire');D.set(x+2,0,2,'fire');}for(const [x,y,w] of [[8,2,5],[8,0,1],[8,1,1],[15,2,6],[15,1,1],[40,2,5],[40,1,1],[47,2,6],[52,1,1],[52,0,1]])D.box(x,y,0,w,1,1,'pbrick');D.box(8,0,0,1,1,1,'leaf');D.box(50,0,0,2,1,1,'leaf');},flowers:null},
 fort:{sky:[0x7a3458,0xc85a50,0xf09858,0xfcd890],haze:0x7a3c58,far:.55,mid:.04,near:.04,nearCol:0xe0906c,sun:[1,.86,.70],amb:[.34,.29,.32],clouds:0xf8c090,cloud2:0xe09a78,
  hills:x=>4+3.4*Math.sin(x*.19+.4)+2.2*Math.sin(x*.55),cap:'rock',body:'rock',low:'rock',g:'rock',
  build(V){V.box(0,0,0,82,5,1,'rock');for(let x=0;x<82;x++)if(Math.sin(x*.27)>0)V.set(x,4,1,'rock');
   // 城
   V.box(28,2,1,15,3,4,'navy');crenel(V,28,2,5,15,'navy');for(const x of [26,41]){V.box(x,1,1,4,3,6,'navy');crenel(V,x,1,7,4,'navy');V.set(x+1,0,4,'win');V.set(x+2,0,4,'win');}
   V.box(33,1,1,5,1,3,'yel');V.box(34,1,1,3,1,2,'dwin');for(const z of [6,7,8])V.set(35,2,z,'log');V.box(36,2,8,3,1,1,'cy');V.box(36,2,7,2,1,1,'cy');V.set(31,1,3,'win');V.set(39,1,3,'win');
   // つり橋
   for(const x of [58,64,70])V.box(x,1,1,2,2,2,'slab');V.box(56,1,3,18,2,1,'slab');for(let x=56;x<74;x+=2)V.set(x,1,4,'slab');
   V.box(8,1,1,7,3,3,'navy');crenel(V,8,1,4,7,'navy');V.set(10,0,2,'win');V.set(12,0,2,'win');for(const [x,h] of [[4,2],[18,3],[22,2],[47,2],[74,3],[79,2]])tree(V,x,1,1,h,'leaf');},
  ground:(x,y,p)=>p?'dslab':'dirt',
  prop(D){for(const [x,w] of [[1,5],[54,5]]){D.box(x,1,0,w,2,2,'rock');D.box(x+1,1,2,w-2,1,1,'rock');}for(const x of [9,17,40,48]){D.box(x,1,0,1,1,2,'navy');D.set(x,1,2,'gold');}for(let x=10;x<17;x++)D.set(x,1,0,'navy');D.box(50,0,0,2,1,1,'rock');},flowers:null},
 work:{sky:[0x4a9cc0,0x86c8d4,0xc8e6d4,0xfbf0cc],haze:0xb8dcd0,far:.5,mid:.14,near:0,nearCol:0xffffff,sun:[1,.93,.80],amb:[.31,.31,.32],clouds:0xffffff,cloud2:0xd8e8e0,
  hills:x=>2.4+2*Math.sin(x*.18+1)+1.4*Math.sin(x*.41),cap:'grass',body:'dirt',low:'grass',g:'grass',
  build(V){V.box(0,0,0,82,5,1,'dirt');for(let x=0;x<82;x++)if(Math.sin(x*.23+1)>0)V.set(x,4,1,'grass');
   // 大きな工房
   V.box(36,1,1,8,3,2,'plank');for(let k=0;k<4;k++)V.box(35+k,0,3+k,10-2*k,4,1,'roof');V.box(39,1,1,2,1,2,'dwin');V.set(37,1,2,'win');V.set(42,1,2,'win');
   // れんがの窯
   V.box(13,1,1,5,3,3,'rbrick');V.box(14,1,4,3,2,1,'rbrick');V.box(15,1,5,1,1,3,'rbrick');V.set(15,0,1,'fire');V.set(14,0,1,'dwin');V.set(16,0,1,'dwin');
   // 組みかけの家
   for(const x of [61,65,69])for(let z=1;z<6;z++)V.set(x,1,z,'log');for(const z of [3,6])V.box(61,1,z,9,1,1,'plank');
   V.box(26,1,1,1,1,7,'yel');V.box(25,1,1,3,2,1,'slab');V.box(21,1,7,14,1,1,'yel');V.set(26,1,8,'yel');V.box(21,1,6,2,1,1,'slab');V.set(33,1,6,'log');V.box(32,1,5,3,1,1,'slab');
   V.box(4,1,1,5,2,2,'plank');for(const [x,h,m] of [[10,2,'leaf'],[30,1,'leaf'],[48,1,'leaf'],[57,2,'leaf'],[73,2,'aut'],[78,3,'leaf']])tree(V,x,1,1,h,m);},
  ground:(x,y,p)=>p?'path':(hash(x>>1,y>>1,3)>.45?'dirt':'grass'),
  prop(D){tree(D,2,1,0,3,'leaf',2);tree(D,56,1,0,3,'aut',2);D.box(10,1,0,7,1,1,'log');D.box(11,1,1,5,1,1,'log');D.box(45,1,0,3,1,1,'rbrick');D.box(45,1,1,2,1,1,'rbrick');D.box(50,1,0,3,2,2,'plank');D.box(6,0,0,2,2,1,'plank');},flowers:[0xf8d848,0xffffff,0xf0a040]},
 boss:{sky:[0x12040c,0x34081a,0x6a1424,0xb83a2c],haze:0x1c0a22,far:.68,mid:0,near:.30,nearCol:0x1c0812,sun:[1,.74,.62],amb:[.36,.27,.30],clouds:0x4a1020,cloud2:0x36081a,
  hills:x=>4+3*Math.abs(Math.sin(x*.21))+2.5*Math.sin(x*.6),cap:'neth',body:'neth',low:'neth',g:'neth',
  build(V){V.box(0,0,0,82,5,1,'neth');for(let x=0;x<82;x++)if(Math.sin(x*.3)>.2)V.set(x,4,1,'neth');
   // 魔王の城
   V.box(37,2,1,13,3,3,'obs');crenel(V,37,2,4,13,'obs');for(const x of [34,49]){V.box(x,1,1,4,3,6,'obs');V.set(x,1,7,'obs');V.set(x+3,1,7,'obs');V.set(x+1,0,5,'fire');V.set(x+2,0,5,'fire');}
   V.box(41,1,1,5,1,3,'dwin');V.set(41,1,3,'fire');V.set(45,1,3,'fire');V.set(42,1,1,'gold');V.set(44,1,1,'gold');
   // 溶岩の滝（主人公の後ろを明るくする）
   for(const [x,w,h] of [[24,7,7],[63,4,6],[10,3,5]]){V.box(x-1,2,1,w+2,2,h,'neth');V.box(x,1,1,w,1,h,'lavaf');for(let i=-1;i<=w;i+=2)V.set(x+i,0,1,'fire');}
   for(const [x,h] of [[6,4],[19,4],[58,5],[70,4],[76,6]]){V.box(x,1,1,2,2,h,'obs');V.set(x,1,h+1,'obs');}},
  ground:(x,y,p)=>p?'lava':'neth',
  prop(D){for(const [x,h] of [[2,4],[56,4]]){D.box(x,1,0,2,2,h,'obs');D.box(x+2,1,0,1,1,h-2,'obs');D.set(x,1,h,'fire');}for(const [x,w] of [[10,5],[42,6]]){D.box(x,1,0,w,1,1,'nethr');D.set(x,1,1,'nethr');D.set(x+w-1,1,1,'nethr');}D.box(50,0,0,2,1,1,'obs');D.box(7,0,0,2,1,1,'obs');},flowers:null},
}[SC];
const tone=(col,t)=>Object.fromEntries(Object.entries(R).map(([k,r])=>[k,r.map(c=>mix(c,col,t))]));
// 光るもの（火・溶岩・窓）は、かすませない
const keep=(o,keys)=>{for(const k of keys)o[k]=R[k];return o;};
const FAR=tone(C.haze,C.far),MID=keep(tone(C.haze,C.mid),['LAVA','GOLD','DARK']),NEAR=keep(tone(C.nearCol,C.near),['LAVA','GOLD']);
const SKY=rampFrom(C.sky,7);
const stages=stack=>{const [n1,n2]=stack.planes;return [
 {name:'sky',paint(c){const P=c.layers.sky;P.brush({z:1,occ:0});
   for(let y=0;y<H;y++)for(let x=0;x<W;x++)P.put(x,y,SKY[Math.min(6,Math.floor((y+(Math.floor(x/8)%2))/17))]);
   if(C.stars)for(let i=0;i<46;i++)P.rect(Math.floor(hash(i,4,4)*240)*2,Math.floor(hash(i,5,4)*36)*2,2,2,i%3?0xb8b4e8:0xfff4d0);
   for(const [cx,cy,w] of [[52,58,8],[150,44,7],[262,14,11],[330,46,9],[424,60,7],[40,16,9]])for(let i=0;i<w;i++)for(let j=0;j<3;j++){if((j===0&&(i<2||i>w-3))||(j===2&&(i===0)))continue;P.rect(cx+i*6-w*3,cy+j*4,6,4,j===2?C.cloud2:C.clouds);}
 }},
 {name:'far',paint(c){const P=c.layers[n2.name],V=new Vox();
   for(let x=0;x<60;x++)for(let y=0;y<3;y++){const h=Math.min(9,Math.max(1,Math.round(C.hills(x)+(SC==='maze'?0:1.4*hash(x>>1,1,1)))+(y?-1:0)+y));for(let z=0;z<h;z++)V.set(x,y,z,z>=6?C.cap:z===h-1?C.low:C.body);}
   paintVox(P,V,{mode:'ob',bw:8,th:2,bh:8,ox:0,oy:110,texel:4,z:n2.z,sun:[-.6,-.4,.7],ramps:FAR,sh:1});
 }},
 {name:'mid',paint(c){const P=c.layers[n1.name],V=new Vox();C.build(V);
   paintVox(P,V,{mode:'ob',bw:6,th:2,bh:6,ox:-6,oy:110,texel:3,z:n1.z,sun:[-.6,-.5,.7],ramps:MID,sh:1});
 }},
 {name:'play',paint(c){const P=c.layers[stack.layers.find(l=>l.parallax===1||(l.parallax&&l.parallax[0]===1)).name],V=new Vox();
   for(let x=-1;x<31;x++)for(let y=0;y<7;y++){const p=Math.abs(y-3.2-1.1*Math.sin(x*.35))<(SC==='boss'||SC==='tower'?.9:1.3);V.set(x,y,0,C.ground(x,y,p));}
   paintVox(P,V,{mode:'ob',bw:16,th:7,bh:16,ox:0,oy:H+10,texel:4,z:.5,sun:[-.55,-.5,.75],dim:.6,ramps:NEAR});
   const D=new Vox();C.prop(D);
   paintVox(P,D,{mode:'ob',bw:8,th:3,bh:8,ox:0,oy:113,texel:2,z:.49,sun:[-.55,-.5,.75],ramps:NEAR});
   if(C.flowers){P.brush({z:.48,occ:0,nx:0,ny:-.5,emis:0,ztest:false});
    for(let i=0;i<46;i++){const x=Math.floor(hash(i,1,2)*W/2)*2,y=110+Math.floor(hash(i,2,2)*21)*2,c0=P.colorAt(x,y);if(!c0||((c0>>16)&255)>((c0>>8)&255)||(c0&255)>((c0>>8)&255))continue;
     if(hash(i,3,3)<.4){P.rect(x,y-2,2,2,C.flowers[i%3]);P.rect(x,y,2,2,NEAR.GRASS[2]);}else{P.rect(x,y-2,2,4,NEAR.GRASS[2]);P.rect(x+4,y,2,2,NEAR.GRASS[2]);}}}
 }}];};
await run({W,H,stages,haze:C.haze,fogTo:.3,sunCol:C.sun,amb:C.amb,lights:[]});
