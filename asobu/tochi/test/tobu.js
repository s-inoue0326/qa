// 飛行機が かならず着くか（計算だけ）。node tobu.js。手で いろいろ動かした後に放す・放さない、「はやく」あり／なしで、行きと帰りを飛ばす
const T=require('../tobu.js');let ng=0,max=0,n=0,rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(7);
function go(back,fast,inp){const M=T.MITI,way=(back?M.slice(0,-1).reverse().concat([T.IE]):M).map(p=>T.xz(p[0],p[1])),s=T.xz.apply(null,back?T.TAI:T.IE),q={x:s[0],z:s[1],y:3,h:T.head(s[0],s[1],way[0][0],way[0][1]),w:0,i:0},c={x:0,y:0,auto:false,fast,floor:()=>0};for(let t=0;t<400;t+=1/30){c.x=inp(t);if(T.step(q,1/30,c,way).left<13)return t}return Infinity}
const ck=(k,t,lim)=>{n++;max=Math.max(max,t);if(!(t<lim)){ng++;console.log('NG',k,t)}};
for(const b of [0,1])for(const f of [0,1]){ck('さわらない',go(b,f,()=>0),60);for(const x of [-1,1])for(let a=0;a<44;a+=2)for(const len of [3,7,11,12,20])ck([b,f,x,a,len].join(),go(b,f,t=>t>a&&t<a+len?x:0),200);for(let k=0;k<60;k++){const l=Array.from({length:40},()=>rnd()<0.4?0:rnd()*2-1);ck('でたらめ '+b+f+k,go(b,f,t=>l[Math.floor(t/1.5)]||0),300)}}
console.log(ng?'NG '+ng:'すべて○',n+'通り、いちばん長くて '+Math.round(max)+'秒');process.exit(ng?1:0);
