// ブロックの世界（ボクセル）を PixelCore の面（色・向き・奥行き）に描く共通の道具
import { rampFrom } from './engine/pixelcore.js';
export const R = {
  GRASS: rampFrom([0x1d3a22,0x3f7a35,0x74b04a,0xb4dc78],8), DIRT: rampFrom([0x2e1c14,0x6e4a30,0xa0744a,0xd0a878],8),
  STONE: rampFrom([0x23262e,0x5a626e,0x929aa2,0xd4d8d8],8), WOOD: rampFrom([0x2a1810,0x6a4226,0xa8743e,0xe0b070],8),
  LEAF: rampFrom([0x12301f,0x24603a,0x489050,0x8cc468],8), ROOF: rampFrom([0x3a1218,0x8a2e2a,0xc8523a,0xf09a68],8),
  WALL: rampFrom([0x5c4a42,0xa89880,0xdccfae,0xfaf4e0],8), WATER: rampFrom([0x0e3450,0x1c6c8c,0x3cb0bc,0xb0f0e4],8),
  SAND: rampFrom([0x5e4630,0xb08c58,0xdcc084,0xf8ecc0],8), SNOW: rampFrom([0x5a6c8c,0x9cb0c8,0xdce8f0,0xffffff],8),
  GOLD: rampFrom([0x5a3010,0xb87420,0xf0b838,0xfff0a0],8), AUT: rampFrom([0x4a2410,0xa85a1c,0xe09a30,0xf8d070],8),
  NAVY: rampFrom([0x141c34,0x2c3c62,0x4c6490,0x8ca4c4],8), PURP: rampFrom([0x221a34,0x4c4066,0x7c6e98,0xb8a8cc],8),
  LAVA: rampFrom([0x8a1404,0xd83c08,0xf88010,0xffe860],8), OBS: rampFrom([0x0e0814,0x2c1830,0x4c2a4c,0x8a4c70],8), NETH: rampFrom([0x24080c,0x5c1a1c,0x8c2e2a,0xc45a44],8),
  DARK: rampFrom([0x10121c,0x282c3c,0x444a5c,0x70788a],6),
};
const h3=(x,y,z,s=0)=>{let n=(x*374761393+y*668265263+z*2147483647+s*1274126177)|0;n=Math.imul(n^(n>>>13),1274126177);n^=n>>>16;return (n>>>0)/4294967296;};
export const hash=h3;
// 材料: top/side = [ramp, 明るさの段], tex: 'noise' | 'brick' | 'plank' | 'flat' | 'tile'
export const M = {
  grass:{top:['GRASS',4],side:['DIRT',3],lip:['GRASS',4],tex:'noise'}, dirt:{top:['DIRT',4],side:['DIRT',3],tex:'noise'},
  path:{top:['SAND',4],side:['DIRT',3],tex:'noise'}, sand:{top:['SAND',5],side:['SAND',4],tex:'noise'},
  stone:{top:['STONE',4],side:['STONE',4],tex:'noise'}, brick:{top:['STONE',5],side:['STONE',4],tex:'brick'}, rbrick:{top:['ROOF',3],side:['ROOF',3],tex:'brick'},
  pave:{top:['SAND',5],side:['STONE',4],tex:'tile'},
  log:{top:['WOOD',5],side:['WOOD',2],tex:'bark'}, plank:{top:['WOOD',4],side:['WOOD',4],tex:'plank'},
  leaf:{top:['LEAF',5],side:['LEAF',4],tex:'leaf'}, aut:{top:['AUT',5],side:['AUT',4],tex:'leaf'},
  roof:{top:['ROOF',5],side:['ROOF',4],tex:'plank'}, slate:{top:['WATER',3],side:['WATER',2],tex:'plank'}, wall:{top:['WALL',5],side:['WALL',4],tex:'flat'},
  win:{top:['GOLD',5],side:['GOLD',5],tex:'win',emis:20}, lamp:{top:['GOLD',7],side:['GOLD',6],tex:'flat',emis:24}, door:{top:['WOOD',2],side:['WOOD',2],tex:'plank'},
  navy:{top:['NAVY',5],side:['NAVY',4],tex:'brick'}, pbrick:{top:['PURP',5],side:['PURP',4],tex:'brick'}, pfloor:{top:['PURP',3],side:['PURP',2],tex:'noise'}, ppath:{top:['PURP',5],side:['PURP',3],tex:'noise'},
  cy:{top:['WATER',5],side:['WATER',4],tex:'flat'}, lava:{top:['LAVA',4],side:['LAVA',4],tex:'noise',emis:12}, fire:{top:['LAVA',7],side:['LAVA',6],tex:'flat',emis:40}, obs:{top:['OBS',5],side:['OBS',4],tex:'brick'}, neth:{top:['NETH',4],side:['NETH',3],tex:'noise'}, nethr:{top:['NETH',5],side:['NETH',4],tex:'brick'},
  lavaf:{top:['LAVA',6],side:['LAVA',4],tex:'fall',emis:12}, pwall:{top:['PURP',5],side:['PURP',4],tex:'flat'}, dslab:{top:['STONE',3],side:['STONE',2],tex:'noise'},
  slab:{top:['STONE',5],side:['STONE',3],tex:'tile'}, yel:{top:['GOLD',5],side:['GOLD',4],tex:'flat'}, cloth:{top:['ROOF',5],side:['ROOF',5],tex:'flat'}, dwin:{top:['DARK',1],side:['DARK',1],tex:'flat'},
  water:{top:['WATER',4],side:['WATER',3],tex:'water'}, snow:{top:['SNOW',5],side:['SNOW',4],tex:'noise'}, gold:{top:['GOLD',5],side:['GOLD',4],tex:'flat'},
  clock:{top:['WALL',5],side:['WALL',6],tex:'clock'}, white:{top:['SNOW',5],side:['SNOW',5],tex:'flat'}, red:{top:['ROOF',4],side:['ROOF',4],tex:'flat'},
  seat:{top:['SAND',5],side:['SAND',3],tex:'plank'}, rock:{top:['STONE',4],side:['STONE',3],tex:'noise'}, dark:{top:['DARK',2],side:['DARK',2],tex:'flat'},
};
export class Vox {
  constructor(){this.m=new Map();this.list=[];}
  k(x,y,z){return (x+200)*1e6+(y+200)*1e3+(z+200);}
  set(x,y,z,mat){if(mat==null){this.m.delete(this.k(x,y,z));return;}this.m.set(this.k(x,y,z),[x,y,z,mat]);}
  get(x,y,z){const v=this.m.get(this.k(x,y,z));return v?v[3]:null;}
  box(x,y,z,w,d,h,mat){for(let i=0;i<w;i++)for(let j=0;j<d;j++)for(let k=0;k<h;k++)this.set(x+i,y+j,z+k,typeof mat==='function'?mat(i,j,k):mat);}
  solid(x,y,z){const v=this.get(x,y,z);return v&&v!=='water';}
  // 太陽に向かって光線を進め、影になるか調べる（sun = 太陽への向き）
  shade(px,py,pz,sun){let x=px,y=py,z=pz;for(let i=0;i<60;i++){x+=sun[0]*.25;y+=sun[1]*.25;z+=sun[2]*.25;if(this.solid(Math.floor(x),Math.floor(y),Math.floor(z)))return true;}return false;}
}
function texel(mat,face,u,v,x,y,z,n){ // u,v: 0..n-1 のマス。段の増減を返す
  const a=u, b=v, r=h3(x*n+u,y*n+(face==='t'?v:0),z*n+(face==='t'?0:v),face==='l'?3:face==='r'?5:1);
  switch(mat.tex){
    case 'noise': return r<.10?-1:r>.92?1:0;
    case 'leaf': return r<.25?-1:r>.78?1:0;
    case 'bark': return (u%2===0?-1:0)+(r>.85?1:0);
    case 'plank': return b%Math.max(2,n>>1)===0?-1:(r>.9?1:0);
    case 'brick': {const row=Math.floor(b/Math.max(2,n/2));return b%Math.max(2,n/2)===0||(a+row*(n>>2))%Math.max(3,n>>1)===0?-1:(r>.88?1:0);}
    case 'tile': return a===0||b===0?-1:(r>.9?1:0);
    case 'water': return 0;
    case 'fall': {const q=h3(x*n+u,1,2),e=h3(x*n+u,Math.floor((z*n-v)/3),6);return (q<.3?-1:q>.65?2:0)+(e>.8?1:0);}
    default: return 0;
  }
}
// o: { mode:'iso'|'ob', bw(面の半分の幅 or 幅), th(上面の半分の高さ or 奥行きの高さ), bh(高さ), ox, oy, texel(1マスの大きさpx), z, tone, sun }
export function paintVox(P,V,o){
  const L=[...V.m.values()]; const iso=o.mode==='iso';
  // 奥から手前へ。iso: x+y 大きいほど手前。ob: y 小さいほど手前
  L.sort((a,b)=>iso?(a[0]+a[1]-b[0]-b[1])||(a[2]-b[2]):(b[1]-a[1])||(a[2]-b[2]));
  const t=o.texel, sun=o.sun, mul=o.dim||0;
  const put=(sx,sy,rampName,step,nx,ny,emis)=>{const r=o.ramps?o.ramps[rampName]:R[rampName];const s=Math.max(0,Math.min(r.length-1,Math.round(step)));P.brush({z:o.z,occ:0,nx,ny,emis:emis||0,ztest:false});P.put(sx,sy,r[s]);};
  for(const [x,y,z,name] of L){const mat=M[name];
    const topOpen=!V.get(x,y,z+1)||(V.get(x,y,z+1)==='water'&&name!=='water');
    const op=(a,b)=>{const q=V.get(a,b,z);return !q||(q==='water'&&name!=='water');};
    const drop=name==='water'?Math.round(o.bh*.25):0;
    const faces=iso?[['t',topOpen],['l',op(x,y+1)],['r',op(x+1,y)]]:[['t',topOpen],['f',op(x,y-1)]];
    for(const [f,open] of faces){ if(!open)continue;
      const W=iso?o.bw:o.bw, n=Math.max(2,Math.round((iso?o.bw:o.bw)/t));
      const paint=(sx,sy,fu,fv)=>{ // fu,fv 0..1 面の中の位置
        const u=Math.min(n-1,Math.floor(fu*n)), v=Math.min(n-1,Math.floor(fv*n));
        const cu=(u+.5)/n, cv=(v+.5)/n; let wx,wy,wz;
        if(f==='t'){wx=x+cu;wy=y+cv;wz=z+1.02;}
        else if(f==='l'){wx=x+cu;wy=y+1.02;wz=z+1-cv;}
        else if(f==='r'){wx=x+1.02;wy=y+1-cu;wz=z+1-cv;}
        else {wx=x+cu;wy=y-.02;wz=z+1-cv;}
        let [rn,body]=f==='t'?mat.top:mat.side; if(mat.lip&&f!=='t'&&(v===0||(v===1&&h3(x*n+u,y,z,9)>.5)))[rn,body]=mat.lip;
        let e=mat.emis||0, st=body+texel(mat,f,u,v,x,y,z,n);
        if(mat.tex==='win'&&f!=='t'){const ed=u===0||v===0||u===n-1||v===n-1;if(ed){rn='WOOD';st=2;e=0;}}
        if(mat.tex==='clock'&&f!=='t'){const c=Math.hypot(fu-.5,fv-.5);if(c>.5){rn='ROOF';st=3;}else if((Math.abs(fu-.5)<.09&&fv<.55&&fv>.15)||(Math.abs(fv-.5)<.09&&fu>.45&&fu<.8)){rn='DARK';st=1;}}
        if(mat.tex==='water'&&f==='t'){const dd=o.near?(o.near.get(x+','+y)??9):9;st=body+(dd<1.5?2:dd<2.4?1:dd<9?0:-1);const q=h3(x>>1,y,v,7);if(q>.975)st+=2;}
        if(!e){const nrm=f==='t'?[0,0,1]:f==='l'?[0,1,0]:f==='r'?[1,0,0]:[0,-1,0];const d=nrm[0]*sun[0]+nrm[1]*sun[1]+nrm[2]*sun[2];
          if(d>0&&V.shade(wx,wy,wz,sun))st-=name==='water'?1:(o.sh??2); else if(d<=0)st-=1;
          // すき間の陰（隣が立っている上面・足元の側面）
          if(f==='t'){const q=.28;if((cu<q&&V.solid(x-1,y,z+1))||(cu>1-q&&V.solid(x+1,y,z+1))||(cv<q&&V.solid(x,y-1,z+1))||(cv>1-q&&V.solid(x,y+1,z+1)))st-=1;}
        }
        const N=f==='t'?[0,-.8]:f==='l'?[-.55,.1]:f==='r'?[.6,.15]:[0,.05];
        put(sx,sy,rn,st-mul,N[0],N[1],e);
      };
      if(iso){const w=o.bw,hh=o.th,cx=o.ox+(x-y)*w,cy=o.oy+(x+y)*hh-z*o.bh; // cx,cy = 上面の奥の角（z+1 の面）
        const ty=cy-o.bh+drop;
        if(f==='t'){for(let j=0;j<2*hh;j++){const half=j<hh?(j+1)*(w/hh):(2*hh-j)*(w/hh);for(let i=-half;i<half;i++){const a=(i+.5)/w,b=(j+.5)/hh;const fu=(b+a)/2,fv=(b-a)/2;paint(cx+i,ty+j,Math.max(0,Math.min(.999,fu)),Math.max(0,Math.min(.999,fv)));}}}
        else for(let i=0;i<w;i++){const slope=Math.floor(i*hh/w);for(let j=drop?0:0;j<o.bh-drop;j++){
          if(f==='l')paint(cx-w+i,ty+hh+slope+j,(i+.5)/w,(j+.5)/o.bh);
          else paint(cx+i,ty+2*hh-1-slope+j,(i+.5)/w,(j+.5)/o.bh);}}
      } else {const w=o.bw,sx=o.ox+x*w,sy=o.oy-z*o.bh-y*o.th;
        if(f==='t')for(let j=0;j<o.th;j++)for(let i=0;i<w;i++)paint(sx+i,sy-o.bh-o.th+j+drop,(i+.5)/w,1-(j+.5)/o.th);
        else for(let j=drop;j<o.bh;j++)for(let i=0;i<w;i++)paint(sx+i,sy-o.bh+j,(i+.5)/w,(j+.5)/o.bh);
      }
    }
  }
}
export function tree(V,x,y,z,h=3,mat='leaf',big=1){for(let i=0;i<h;i++)V.set(x,y,z+i,'log');
  const t=z+h; for(let k=-1;k<=1+big;k++){const r=k>=big?1:big+(k===-1&&big>1?0:0);for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){if(r>0&&Math.abs(i)===r&&Math.abs(j)===r&&(k===1+big||h3(x+i,y+j,k)>.55))continue;if(k===1+big&&Math.abs(i)+Math.abs(j)>1)continue;if(!V.get(x+i,y+j,t+k))V.set(x+i,y+j,t+k,mat);}}}
