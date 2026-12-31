// 自分の家の読みこみ：通信が おそい・返事が来ない時も「読みこみ中」のまま 止まらない
// ①歩く人の立体が来ない → 人なしで歩ける。あとから来たら 人が出る ②部品の返事が来ない → 8秒で「もどる」が出て、押すと とじる ③ふつうの時は「もどる」を出さない
// （試すページは とじると また開くので、前の画面が 消えたかを見る）
// node osoi.js <asobuの親フォルダ> [写真の出力先] [幅x高さ,…]
const {chromium}=require(process.env.PLAYWRIGHT||'playwright'),http=require('http'),fs=require('fs'),path=require('path'),R=process.argv[2],O=process.argv[3],Z=(process.argv[4]||'768x954,1024x698,390x780,844x390').split(','),MT={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.glb':'model/gltf-binary','.webp':'image/webp'};if(O)fs.mkdirSync(O,{recursive:true});
(async()=>{let ng=0;const ck=(k,ok,v)=>{if(!ok)ng++;console.log((ok?'○ ':'NG ')+k+(ok||v==null?'':' '+JSON.stringify(v)))},s=http.createServer((q,r)=>{const f=R+decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html');fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':MT[path.extname(f)]||'application/octet-stream'});r.end(d||'')})}).listen(0);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const z of Z){const [w,h]=z.split('x').map(Number);
const open=async hold=>{const p=await b.newPage({viewport:{width:w,height:h},hasTouch:true}),q=[];p.on('pageerror',e=>{ng++;console.log('ERR',z,e.message)});if(hold)await p.route(hold,r=>{q.push(r)});await p.goto('http://127.0.0.1:'+s.address().port+'/asobu/tochi/index.html',{waitUntil:'commit'});return {p,q}};
{const {p,q}=await open(/aruku\/w_.*glb/);await p.waitForFunction(()=>window.Tochi&&Tochi.now&&Tochi.now.walk()&&!document.querySelector('.tc-load'),null,{timeout:45000}).catch(()=>{});
const v=()=>p.evaluate(()=>{const A=window.Tochi&&Tochi.now&&Tochi.now.walk();return {load:!!document.querySelector('.tc-load'),walk:!!A,hito:!!(A&&A.hito&&A.hito.q.body)}});let a=await v();ck(z+' 人の立体が来なくても 歩ける',!a.load&&a.walk&&!a.hito,a);
if(a.walk){const x=()=>p.evaluate(()=>{const P=Tochi.now.walk().player;return [P.x,P.z]}),x0=await x();await p.keyboard.down('ArrowUp');await p.waitForTimeout(1500);await p.keyboard.up('ArrowUp');const x1=await x();ck(z+' 動く',Math.hypot(x1[0]-x0[0],x1[1]-x0[1])>.3,[x0,x1]);
for(const r of q.splice(0))await r.continue();await p.waitForFunction(()=>Tochi.now.walk()&&Tochi.now.walk().hito.q.body,null,{timeout:15000}).catch(()=>{});a=await v();ck(z+' あとから 人が出る',a.hito,a);await p.waitForTimeout(500);if(O)await p.screenshot({path:O+'/hito_'+z+'.png'})}await p.close()}
{const {p}=await open(/tochi\/soto\.js/);await p.waitForSelector('.tc-load',{timeout:20000});ck(z+' はじめは もどるを出さない',!await p.$('.tc-load button'));const k=await p.waitForSelector('.tc-load button',{timeout:15000}).catch(()=>null);ck(z+' 8秒で もどる',!!k);
if(k){const r=await k.boundingBox();ck(z+' もどるの場所',r.x>=0&&r.y>=0&&r.x+r.width<=w&&r.y+r.height<=h&&r.height>=48,r);if(O)await p.screenshot({path:O+'/modoru_'+z+'.png'});await p.evaluate(()=>{window.OLD_EL=Tochi.now.el});await k.tap();await p.waitForTimeout(500);ck(z+' とじる',await p.evaluate(()=>!OLD_EL.isConnected))}await p.close()}
}
console.log(ng?'NG '+ng:'すべて○');await b.close();s.close();process.exit(ng?1:0)})().catch(e=>{console.log('NG',e.message.slice(0,300));process.exit(1)});
