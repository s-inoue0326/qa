// 敵が落とす たまごの点検（取り組んだ問題の数で必ず出る。本人 2026-12-30）。node asobu/test/tamago.js <asobuフォルダ>
var d=require('path').resolve(process.argv[2]||'.'),R=require(d+'/data/rules.json'),G=require(d+'/js/engine.js'),A=require(d+'/data/town.json'),n=0,ng=0;
function ok(t,v){n++;if(!v){ng++;console.log('NG',t)}}
var C=require(d+'/js/core.js').make(R,G,A),T=C.T,D=R.egg.drop,D1='2027-01-01',D2='2027-01-02',OK={right:true,sec:9};
function sv(sd,small){var s=C.newSave(sd||5);s.friend='p1';s.friends=['p1'];s.clear=8;if(small)s.small=small;return s}
function E(s){return s.hero.egg||{}}
// q 問ごとに1勝。出た物を順に返す。まっている たまごは、そのつど空ける
function play(s,q,per,day,r){var o=[];for(var i=1;i<=q;i++){T.eggAsk(s.hero,day,r||OK,!!s.small);if(i%per===0){var k=C.eggDrop(s,'e01',day);if(k)o.push([i,k])}E(s).wait=0}return o}
var o=play(sv(1),160,1,D1);ok('小学生：15・30・45、その後25問ごと '+JSON.stringify(o),o.map(function(x){return x[0]}).join()==='15,30,45,70,95,120,145');ok('4個に1個おたのしみ',o.map(function(x){return x[1]}).join('')==='kkktkkk');
o=play(sv(1,5),320,1,D1);ok('5さい：25・50・75、その後35問ごと '+JSON.stringify(o),o.map(function(x){return x[0]}).join()==='25,50,75,110,145,180,215,250,285,320');ok('5さい：k k t のあと 1つおき',o.map(function(x){return x[1]}).join('')==='kktktktktk');
// 数える・数えない
[[{right:false},1,0],[{right:false,hasty:true},0,0],[{right:true,hint:1},1,1],[{right:true,eased:1},1,1],[{right:true,quit:true},0,0],[{right:true,probe:1},0,0],[{right:true,same:1},0,0]].forEach(function(z){[0,5].forEach(function(sm,i){var s=sv(2,sm);T.eggAsk(s.hero,D1,z[0],!!sm);ok('数え方 '+JSON.stringify(z[0])+' '+sm,(E(s).q||0)===z[i+1])})});
// 次の日も続きから。1日の個数は数え直し。ためるのは2つ分まで
var s=sv(3);play(s,14,99,D1);T.eggAsk(s.hero,D2,OK,false);ok('次の日も続きから',C.eggDrop(s,'e01',D2)==='k');s=sv(3);for(var i=0;i<200;i++)T.eggAsk(s.hero,D1,OK,false);ok('ためるのは2つ分まで',E(s).q===30);ok('続けて2つ',C.eggDrop(s,'e01',D1)&&C.eggDrop(s,'e01',D1)&&!C.eggDrop(s,'e01',D1));
// まっている数が多い時は使わず残す・ボスと伝説は落とさない・会える子がいなければ おたのしみ
s=sv(4);T.eggAsk(s.hero,D1,OK,false);E(s).q=15;E(s).wait=D.hold;ok('いっぱいなら残す',C.eggDrop(s,'e01',D1)===''&&E(s).q===15);ok('その間も おさらいの分は入る',T.eggGet(s.hero,s.friends));E(s).wait=1;ok('空いたら落ちる',C.eggDrop(s,'e01',D1)==='k');
s=sv(6);s.clear=0;T.eggAsk(s.hero,D1,OK,false);E(s).q=15;ok('ボスは別',!C.eggDrop(s,C.bossId(s),D1));ok('伝説は別',!C.eggDrop(s,R.wild.legend.list[0].id,D1));
s=sv(7);s.friends=R.egg.list.map(function(x){return x.id});T.eggAsk(s.hero,D1,OK,false);E(s).q=15;ok('会える子がいなければ おたのしみ',C.eggDrop(s,'e01',D1)==='t');
// 勝てなくても出る（C.eggAsk。late 問で）
s=sv(8);s.news=[];for(i=1;i<=40&&!s.news.some(function(x){return x.k==='egg'});i++)C.eggAsk(s,{right:false},D1);ok('負け続けても 15＋'+D.late+'問で出る '+(i-1),i-1===15+D.late&&s.news[s.news.length-1].id==='');
// 前の版の記録・記録なし
s=sv(9);s.hero.egg={all:9,wait:0,rev:0,day:'',id:'',n:0,dw:3,dd:D1,dn:3};T.eggAsk(s.hero,D1,OK,false);ok('前の版の記録',E(s).q===10&&E(s).dw===undefined&&T.eggNeed(s.hero,D1,false)===25);
// おたのしみの中身：家具と ごはんが かわりばんこ、持てる数をこえない、必ず何か入る
s=sv(10);s.news=[];var seen={};for(i=0;i<60;i++){var c0=s.coin,g0=JSON.stringify([s.gohan,s.kagu]),x=C.tano(s);ok('中身が入る '+x,x[0]==='c'?s.coin>c0:JSON.stringify([s.gohan,s.kagu])!==g0);seen[x[0]]=(seen[x[0]]||0)+1;if(x[0]==='g')ok('ごはんの名前',C.food(x)&&C.food(x).art)}ok('3しゅるいとも '+JSON.stringify(seen),seen.k&&seen.g&&seen.c);ok('家具は max まで',Object.keys(s.kagu).every(function(k){return R.kagu.coin[k]&&s.kagu[k]<=R.kagu.max}));
// ほんとうの入口：算数・5さいの問題を1問解くと、1だけ進む
s=sv(11);var B=C.startBattle(s,2,'e01',true);C.quizDone(s,B,2,{step:1,k:'a',right:true,sec:9},true,D1);ok('算数1問で1 '+E(s).q,E(s).q===1);
s=sv(12);s.small={adv:1,lv:{},day:null,last:[]};B=C.startBattle(s,2,'e01',true);C.quizDone(s,B,2,{small:'count',k:'c',lv:0,right:true,sec:9},true,D1);ok('5さい1問で1 '+E(s).q,E(s).q===1);
// Astra3 1回目の指摘（12-30）
s=sv(13);s.hero.egg={all:9,wait:0,rev:0,day:'',id:'',n:0,dw:2};s.cq={n:7};C.upgrade(s);ok('前の版の洞窟の分を引きつぐ '+E(s).q,E(s).q===13&&!s.cq);
s=sv(14);C.eggAsk(s,{right:false,hasty:true},D1);C.eggAsk(s,{right:true,early:true},D1);ok('早いまちがいの次の まぐれは数えない',E(s).q===0);C.eggAsk(s,{right:true,early:true},D1);ok('その次の早い正解は数える',E(s).q===1);C.eggAsk(s,{right:false,hasty:true},D1);C.eggAsk(s,{right:true,early:true},D2);ok('次の日には持ちこさない',E(s).q===2);
s=sv(15);C.eggAsk(s,OK,D1);E(s).q=50;E(s).wait=9;E(s).dn=3;C.eggAsk(s,OK,D2);ok('多くためた分は次の日に減らない',E(s).q===50);
s=sv(16);s.pack={g:2,st:{}};s.ow={d:D1,k:'x',n:0,l:[]};var q0=function(){return E(s).q||0},pk=function(o){return Object.assign({sub:'pk',step:'t1',k:'t1:0',sec:9,right:false},o)};C.pend(s,pk({}),D1);C.settle(s);ok('まちがえて閉じただけでは0',q0()===0);C.subDone(s,pk({cnt:1}),D1);ok('開き直して解き終えると1',q0()===1);
// Astra3 2回目の指摘：紙の問題は、どの入口でも「終わった時に1回」
var P0=function(){s=sv(17);s.pack={g:2,st:{}};s.ow={d:D1,k:'x',n:0,l:[]}},cl=function(h){C.pend(s,pk({hasty:h}),D1);C.settle(s)};
P0();cl();C.subDone(s,pk({same:1,cnt:1}),D1);ok('家の外（same）で続きを終えても1',q0()===1);C.subDone(s,pk({cnt:1}),D1);ok('終わった後の つづきは足さない',q0()===1);C.subDone(s,pk({same:1,right:true}),D1);ok('すぐの やり直しは足さない',q0()===1);
P0();cl(true);C.subDone(s,pk({cnt:1}),D1);ok('早押しで閉じた続きは数えない',q0()===0);P0();C.pend(s,pk({hasty:true}),D1);C.subDone(s,pk({}),D1);ok('書きとめ中の早押しも引きつぐ',q0()===0);
P0();C.subDone(s,pk({right:true}),D1);ok('紙の正解で1',q0()===1);C.subDone(s,pk({right:true,quit:true}),D1);ok('やめた時は0',q0()===1);cl();C.subDone(s,pk({right:true}),D2);ok('次の日に解いても1',q0()===2);
// Astra3 3回目の指摘：数字を変えた問題は別に数える・次の日の続き・早押しの引きつぎ・表示中の二重
P0();C.pend(s,pk({like:'9−4'}),D1);C.settle(s);C.subDone(s,pk({right:true}),D1);ok('洞窟で元の問題',q0()===1);C.subDone(s,pk({cnt:1,like:'9−4'}),D1);ok('家の続きも1問',q0()===2);
P0();cl();C.subDone(s,pk({cnt:1}),D2);ok('次の日の続きでも1',q0()===1);
P0();cl(true);cl(false);C.subDone(s,pk({cnt:1}),D1);ok('早押し→戻る→まちがい→正解は0',q0()===0);P0();C.pend(s,pk({hasty:true}),D1);C.pend(s,pk({}),D1);C.subDone(s,pk({}),D1);ok('書きとめ中に重ねても0',q0()===0);
P0();C.subDone(s,pk({right:true}),D1);C.subDone(s,pk({right:true}),D1);ok('「できた」の表示中に開き直しても1',q0()===1);C.subDone(s,pk({k:'t1:1',right:true}),D1);C.subDone(s,pk({right:true}),D1);ok('間に別の問題があれば数える',q0()===3);
// 4回目：残りが同じ1問だけでも、「できた」まで終わって新しく出た分は、毎回数える
P0();for(i=0;i<5;i++){C.subDone(s,pk({right:true}),D1);C.eggFin(s)}ok('同じ1問が続けて出ても、出た数だけ数える',q0()===5);P0();cl();C.subDone(s,pk({same:1,cnt:1}),D1);C.eggFin(s);for(i=0;i<39;i++){C.subDone(s,pk({same:1,right:true}),D1);C.eggFin(s)}ok('宿題の後、今日まちがえた1問だけが家の外で出続けても数える（40問で2個と、残り10）',q0()===10&&s.news.filter(function(x){return x.k==='egg'||x.k==='tano'}).length===2);ok('かえるまでの数を、親のリモコンへ渡す',(s.news=[],C.upgrade(s),E(s).m===R.egg.hatch));
for(i=0;i<40;i++){C.pend(s,pk({k:'t1:'+i}),D1);C.settle(s)}ok('残す印は20まで',Object.keys(E(s).o).length===20);
// tamagomon r1（12-31、小2の子「6問が減らない」）：まちがえて閉じ、開き直して解けた1問でも、両方の数が1つ減る
var KO=C.kamiOn,EG=function(){P0();s.hero.egg={all:20,wait:0,rev:0,day:D1,id:'k001',n:0,q:0,dd:D1,dn:0}};C.kamiOn=function(){return true};EG();cl();var h0=E(s).n,q9=q0();C.subDone(s,pk({cnt:1}),D1);ok('閉じて続き：次のたまごも あたためているたまごも1つ '+[q0()-q9,E(s).n-h0],q0()-q9===1&&E(s).n-h0===1);C.subDone(s,pk({cnt:1}),D1);ok('2回は数えない',q0()-q9===1&&E(s).n-h0===1);
EG();C.pend(s,pk({like:'9−4'}),D1);C.settle(s);C.pend(s,pk({like:'8−3'}),D1);C.settle(s);C.subDone(s,pk({cnt:1,like:'9−4'}),D1);C.subDone(s,pk({cnt:1,like:'9−4'}),D1);ok('類題2つのうち片方を解いて「できた」の間に閉じても1問',q0()===1&&E(s).n===1);EG();cl(true);C.subDone(s,pk({cnt:1}),D1);ok('早押しで閉じた続きは、どちらも数えない',q0()===0&&E(s).n===0);EG();C.subDone(s,pk({right:true}),D1);ok('ふつうに解いても両方1つ',q0()===1&&E(s).n===1);C.kamiOn=KO;
P0();C.pend(s,pk({like:'9−4'}),D1);C.settle(s);C.subDone(s,pk({cnt:1}),D1);ok('数字を変えた形でやめ、元の形で解いても1問',q0()===1);C.subDone(s,pk({cnt:1,like:'9−4'}),D1);ok('その後の続きは足さない',q0()===1);
var UI=require('fs').readFileSync(d+'/js/ui.js','utf8').split('\n').filter(function(l){return /C\.eggSoon\(|eggAto\(\)|g\.soon/.test(l)&&!/function eggAto/.test(l)});ok('「あと○問」を出す所は、どれも eggShow() で決める（問題の出ない間は出さない）'+UI.length,UI.length>=4&&UI.every(function(l){return /eggShow\(\)/.test(l)||/\$\('\.lk', o\)|var e = C\.egg\(s\), n = eggAto/.test(l)}));
console.log(n+'件中 NG '+ng);process.exit(ng?1:0);
