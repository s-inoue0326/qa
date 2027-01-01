// 家が東京だと分かる所の写真：駅の名前の板・空港の看板・家の地図・新幹線の出発前の地図（はじめての時）。ROOT=… node tokyo_look.js <出力の頭> <幅> <高さ>（30秒くらい）
const src=require('fs').readFileSync(__dirname+'/tabi_look.js','utf8').split('\n');const cut=src.findIndex(l=>l.startsWith('await p.click'));
const body=src.slice(1,cut).join('\n').replace("[,,KIND,O,W,H]=process.argv","[,,O,W,H]=process.argv,KIND='eki'").replace('MT={','MT={')+String.raw`
await J(()=>{Tochi.now.walk().player.put(24.5,1.03,-32.6,0);Tochi.now.walk().cam.snap(0)});await p.waitForTimeout(900);await shot('1eki');
await J(()=>{Tochi.now.walk().player.put(13.5,0.03,-27,0);Tochi.now.walk().cam.snap(0)});await p.waitForTimeout(900);await shot('2soto');
await J(()=>{Tochi.now.walk().player.put(57,0.03,-29.6,0);Tochi.now.walk().cam.snap(0)});await p.waitForTimeout(900);await shot('3kuko');
await p.click('[data-x="map"]',{force:true,timeout:4000});await p.waitForTimeout(700);await shot('4chizu');ck('地図に 東京と出る',/東京/.test(await J(()=>document.querySelector('.tc-ov').textContent)));await J(()=>[...document.querySelectorAll('.tc-ov button')].pop().click());await p.waitForTimeout(400);
await J(()=>{const a=TochiNoriba.AT.eki;Tochi.now.walk().player.put(a[0],1.03,a[1],0)});await p.waitForTimeout(700);await p.click('.tc-act',{force:true,timeout:4000});
await p.waitForFunction(()=>window.TochiTetsu&&TochiTetsu.ride.now,null,{timeout:9000});await J(()=>{const N=TochiTetsu.ride.now;N.hold=true;for(let i=0;i<8;i++)N.tick(1/30);N.draw(1/30)});await p.waitForTimeout(600);await shot('5mae');ck('出発の前に いまいる所を言う',/東京/.test(await J(()=>document.querySelector('.tb-t').textContent)),await J(()=>document.querySelector('.tb-t').textContent));
await J(()=>{const N=TochiTetsu.ride.now;for(let i=0;i<125;i++){N.tick(1/30);N.draw(1/30)}});await shot('6hen');
await J(()=>{const N=TochiTetsu.ride.now;for(let i=0;i<9000&&TochiTetsu.ride.now;i++)N.tick(1/30)});await p.waitForFunction(()=>Tochi.now.deep===3,null,{timeout:9000});ck('そのまま 栃木に着く',true);
console.log(ng?'NG '+ng:'すべて○');await b.close();s.close();process.exit(ng?1:0)})().catch(e=>{console.log('NG',e.message.slice(0,300));process.exit(1)});`;
new Function('require','process',body)(require,process);
