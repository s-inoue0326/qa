globalThis.__pal=(await fetch('pal.json').then(r=>r.json()));
import { run } from './common.js'; import { R, Vox, paintVox, tree, hash } from './vox.js'; import { rampFrom, Z } from './engine/pixelcore.js';
const W=480,H=160;
const SKY=rampFrom([0x3a86c8,0x6ab4e4,0xa8dcf4,0xe4f6fa],7);
const mix=(a,b,t)=>{let o=0;for(const s of [16,8,0]){const p=(a>>s)&255,q=(b>>s)&255;o|=Math.round(p+(q-p)*t)<<s;}return o;};
const toned=t=>Object.fromEntries(Object.entries(R).map(([k,r])=>[k,r.map(c=>mix(c,0x9ccbe8,t))]));
const FAR=toned(.5), MID=toned(.24);
const stages=stack=>{const [n1,n2]=stack.planes;return [
 {name:'sky',paint(c){const P=c.layers.sky;P.brush({z:1,occ:0});
   for(let y=0;y<H;y++)for(let x=0;x<W;x++)P.put(x,y,SKY[Math.min(6,Math.floor((y+ (Math.floor(x/8)%2))/ 17))]);
   // 四角い雲
   for(const [cx,cy,w] of [[52,58,8],[150,44,7],[262,14,11],[330,46,9],[424,60,7],[40,16,9]])for(let i=0;i<w;i++)for(let j=0;j<3;j++){if((j===0&&(i<2||i>w-3))||(j===2&&(i===0)))continue;const s=6;P.rect(cx+i*s-w*3,cy+j*4,s,4,j===2?0xc8e4f2:0xffffff);}
 }},
 {name:'far',paint(c){const P=c.layers[n2.name],V=new Vox();
   const hs=x=>Math.round(3+3.2*Math.sin(x*.21+1)+2.6*Math.sin(x*.47)+1.6*hash(x>>1,1,1));
   for(let x=0;x<60;x++)for(let y=0;y<3;y++){const h=Math.max(1,hs(x)-y*0+(y?-1:0)+y);for(let z=0;z<h;z++)V.set(x,y,z,z>=7?'snow':z>=h-1&&h<6?'grass':'rock');}
   paintVox(P,V,{mode:'ob',bw:8,th:2,bh:8,ox:0,oy:110,texel:4,z:n2.z,sun:[-.6,-.4,.7],ramps:FAR,sh:1});
 }},
 {name:'mid',paint(c){const P=c.layers[n1.name],V=new Vox();
   V.box(0,0,0,82,5,1,'grass');
   for(let x=0;x<82;x++){const h=Math.round(1.4+1.3*Math.sin(x*.16+.6));for(let z=1;z<=h;z++){V.set(x,4,z,'grass');}}
   const house=(x,w,h,roof='roof')=>{V.box(x,1,1,w,3,h,'wall');for(let i=0;i<w;i+=1)if(i%2===1)V.set(x+i,1,h>2?3:2,'win');V.set(x+(w>>1),1,1,'door');for(let k=0;k<=w>>1;k++)V.box(x-1+k,0+0,1+h+k,w+2-2*k,4,1,roof);};
   house(3,5,3);house(12,7,3);house(24,5,2);house(60,6,3);house(70,5,2);house(77,5,3);
   V.box(33,1,1,5,3,5,'rbrick');V.box(34,1,3,3,1,3,'wall');V.box(32,0,6,7,4,1,'roof');V.box(33,1,7,5,2,1,'roof');V.set(35,1,8,'gold');V.clock=1;
   for(const [x,h,m] of [[20,2,'leaf'],[30,2,'aut'],[42,2,'leaf'],[47,3,'leaf'],[52,2,'aut'],[56,2,'leaf'],[67,3,'leaf']])tree(V,x,1,1,h,m);
   paintVox(P,V,{mode:'ob',bw:6,th:2,bh:6,ox:-6,oy:110,texel:3,z:n1.z,sun:[-.6,-.5,.7],ramps:MID,sh:1});
   // 時計の文字盤（15×15 px）
   const cx=-6+35.5*6|0,cy=110-4.5*6-2|0;P.brush({z:n1.z,occ:0,nx:0,ny:0,emis:0,ztest:false});for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){const d=Math.max(Math.abs(i),Math.abs(j))+Math.min(Math.abs(i),Math.abs(j))*.45;if(d<8.4)P.put(cx+i,cy+j,d>7?MID.ROOF[2]:(i>=-1&&i<=0&&j<=0&&j>-5)||(j>=-1&&j<=0&&i>=0&&i<4)?0x30384c:MID.WALL[7]);}
 }},
 {name:'play',paint(c){const P=c.layers[stack.layers.find(l=>l.parallax===1||(l.parallax&&l.parallax[0]===1)).name],V=new Vox();
   for(let x=-1;x<31;x++)for(let y=0;y<7;y++){const p=Math.abs(y-3.2-1.1*Math.sin(x*.35))<1.3;V.set(x,y,0,p?'path':'grass');}
   paintVox(P,V,{mode:'ob',bw:16,th:7,bh:16,ox:0,oy:H+10,texel:4,z:.5,sun:[-.55,-.5,.75],dim:.6});
   // 小物は半分の大きさのブロック（8px）。まん中はキャラのために低くしておく
   const D=new Vox(), oy=113;
   const bush=(x,y,m)=>{D.box(x,y,0,3,2,1,m);D.set(x+1,y+1,1,m);D.set(x+1,y,1,m);};
   tree(D,3,1,0,3,'leaf',2);tree(D,55,1,0,3,'leaf',2);tree(D,49,2,0,2,'aut',1);
   for(let x=11;x<20;x++){if((x-11)%4===0)D.box(x,1,0,1,1,2,'log');else D.set(x,1,1,'plank');}
   for(let x=37;x<46;x++){if((x-37)%4===0)D.box(x,1,0,1,1,2,'log');else D.set(x,1,1,'plank');}
   
   bush(7,0,'leaf');bush(51,0,'leaf');D.box(57,-1,0,2,2,1,'rock');D.set(58,0,1,'rock');D.box(-1,-1,0,2,2,1,'rock');
   paintVox(P,D,{mode:'ob',bw:8,th:3,bh:8,ox:0,oy,texel:2,z:.49,sun:[-.55,-.5,.75]});
   // 花と草
   P.brush({z:.48,occ:0,nx:0,ny:-.5,emis:0,ztest:false});
   for(let i=0;i<46;i++){const x=Math.floor(hash(i,1,2)*W/2)*2,y=104+6+Math.floor(hash(i,2,2)*21)*2;const c0=P.colorAt(x,y);if(!c0||((c0>>16)&255)>((c0>>8)&255))continue;const f=hash(i,3,3);
     if(f<.4){P.rect(x,y-2,2,2,[0xf8d848,0xf07890,0xffffff][i%3]);P.rect(x,y,2,2,R.GRASS[2]);}else{P.rect(x,y-2,2,4,R.GRASS[2]);P.rect(x+4,y,2,2,R.GRASS[2]);}}
 }}];};
await run({W,H,stages,haze:0x9ccbe8,fogTo:.3,extra:[SKY,[0xffffff,0xc8e4f2,0xf8d848,0xf07890],...['GRASS','ROOF','WALL','LEAF'].map(k=>MID[k])],lights:[]});
