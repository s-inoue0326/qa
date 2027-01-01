// 「決めない」（l0）を入れる直前に、中継へもう一度たずねる（enkaku.js の ask・put1 を、にせの中継で通す）。node asobu/test/kimenai.js
const vm=require('vm'),fs=require('fs');
let ng=0;async function run(name,want,relay){const iv=[];const ls={};const s={v:1,friend:'p1',friends:['p1'],hero:{lv:35,lim:35},opt:{},at:1};let fight=true,n=0,log=[];
const w={console,JSON,Date,Promise,Object,Array,Number,String,Math,parseInt,setTimeout:(f,ms)=>ms>=2900?0:setTimeout(f,0),setInterval:(f,ms)=>{iv.push([ms,f])},localStorage:{getItem:k=>ls[k]||'',setItem:(k,v)=>ls[k]=v},addEventListener(){},document:{hidden:false,addEventListener(){}},indexedDB:{open(){return {}}}};
w.setTimeout=(f,ms)=>setTimeout(f,ms===3000?5:ms>=2900?1e9>>1:0);w.window=w;w.Hikae={cred:async()=>true,me:async()=>({id:'d',name:'n'}),call:async(f,a)=>{n++;log.push(JSON.stringify(a[0].done));return relay(n,a[0],()=>{fight=false})}};
for(const k of ['Keikaku'])w[k]={can:()=>true};vm.createContext(w);vm.runInContext(fs.readFileSync(__dirname+'/../js/enkaku.js','utf8'),w);
const C={kyou:()=>'2027-01-01',matsu(){}};w.Enkaku.start({C,save:()=>s,id:()=>'main',all:async()=>[{id:'main',v:s}],put:async()=>true,ready:()=>!fight,shown(){},rest:()=>true});
await w.Enkaku.now();const p=iv.find(x=>x[0]===700)[1];for(let i=0;i<6;i++){p();await new Promise(r=>setTimeout(r,40));if(i===0)fight=false;}
const ok=s.hero.lim===want;if(!ok)ng++;console.log(ok?'ok':'NG',name,s.hero.lim);}
const l0=[{id:'oldl0aaa',who:'main',c:{friend:'l0'}}];
(async()=>{await run('受け取った後に選び直し→残る',35,k=>k===1?{lim:{},q:l0}:{lim:{main:35},q:[]});
await run('2台目の親が選び直し（l0は残る）→残る',35,k=>k===1?{lim:{},q:l0}:{lim:{main:35},q:l0});
await run('本当の解除→消える',undefined,(k,x)=>({lim:{},q:x.done.some(d=>d.id==='oldl0aaa')?[]:l0}));
await run('たずねて失敗→残る',35,k=>{if(k===1)return {lim:{},q:l0};throw new Error('net')});console.log(ng?'NG '+ng:'全部 ok');process.exit(ng?1:0)})();
