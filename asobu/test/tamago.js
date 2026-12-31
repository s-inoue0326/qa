// 敵が落とす たまごの点検（取り組んだ問題の数で必ず出る。本人 2026-12-30）。node asobu/test/tamago.js <asobuフォルダ>
var d=require('path').resolve(process.argv[2]||'.'),R=require(d+'/data/rules.json'),G=require(d+'/js/engine.js'),A=require(d+'/data/town.json'),n=0,ng=0;
function ok(t,v){n++;if(!v){ng++;console.log('NG',t)}}
var C=require(d+'/js/core.js').make(R,G,A),T=C.T,D=R.egg.drop,D1='2027-01-01',D2='2027-01-02',OK={right:true,sec:9};
var AIDA=D.aida,FREE=D.free;D.yure=[0,0];D.gap=0;D.aida=null;D.free=0;   // はじめの点検は、ずれ・間・40分なしで見る（それぞれ 下で）
function sv(sd,small){var s=C.newSave(sd||5);s.friend='p1';s.friends=['p1'];s.clear=8;if(small)s.small=small;return s}
function E(s){return s.hero.egg||{}}
// q 問ごとに1勝。出た物を順に返す。まっている たまごは、そのつど空ける
function play(s,q,per,day,r){var o=[];for(var i=1;i<=q;i++){T.eggAsk(s.hero,day,r||OK,!!s.small);if(i%per===0){var k=C.eggDrop(s,'e01',day);if(k)o.push([i,k])}E(s).wait=0}return o}
var o=play(sv(1),160,1,D1);ok('小学生：15・30・45、その後40問ごと '+JSON.stringify(o),o.map(function(x){return x[0]}).join()==='15,30,45,85,125');ok('4個目から おたのしみと交互',o.map(function(x){return x[1]}).join('')==='kkktk');
o=play(sv(1,5),320,1,D1);ok('5さい：25・50・75、その後50問ごと '+JSON.stringify(o),o.map(function(x){return x[0]}).join()==='25,50,75,125,175,225,275');ok('5さい：4個目から 1つおき',o.map(function(x){return x[1]}).join('')==='kkktktk');
// 数える・数えない
[[{right:false},1,0],[{right:false,hasty:true},0,0],[{right:true,hint:1},1,1],[{right:true,eased:1},1,1],[{right:true,quit:true},0,0],[{right:true,probe:1},0,0],[{right:true,same:1},0,0]].forEach(function(z){[0,5].forEach(function(sm,i){var s=sv(2,sm);T.eggAsk(s.hero,D1,z[0],!!sm);ok('数え方 '+JSON.stringify(z[0])+' '+sm,(E(s).q||0)===z[i+1])})});
// 次の日も続きから。1日の個数は数え直し。ためるのは8つ分まで（紙で一度に解いた分が消えない。勝つたびに1つ）
var s=sv(3);play(s,14,99,D1);T.eggAsk(s.hero,D2,OK,false);ok('次の日も続きから',C.eggDrop(s,'e01',D2)==='k');s=sv(3);for(var i=0;i<300;i++)T.eggAsk(s.hero,D1,OK,false);ok('ためるのは8つ分まで',E(s).q===T.eggMax(s.hero,D1,false));s=sv(3);for(i=0;i<60;i++)T.eggAsk(s.hero,D1,OK,false);ok('60問を一度に解いたら、勝つたびに1つ・全部で3つ',['k','k','k',''].every(function(k){return C.eggMotsu(s,'e01',D1)===k&&C.eggDrop(s,'e01',D1)===k})&&E(s).q===15);
// まっている数が多い時は使わず残す・ボスと伝説は落とさない・会える子がいなければ おたのしみ
s=sv(4);T.eggAsk(s.hero,D1,OK,false);E(s).q=15;E(s).wait=D.hold;ok('いっぱいなら残す',C.eggDrop(s,'e01',D1)===''&&E(s).q===15);ok('その間も おさらいの分は入る',T.eggGet(s.hero,s.friends));E(s).wait=1;ok('空いたら落ちる',C.eggDrop(s,'e01',D1)==='k');
s=sv(6);s.clear=0;T.eggAsk(s.hero,D1,OK,false);E(s).q=15;ok('ボスは別',!C.eggDrop(s,C.bossId(s),D1));ok('伝説は別',!C.eggDrop(s,R.wild.legend.list[0].id,D1));
s=sv(7);s.friends=R.egg.list.map(function(x){return x.id});T.eggAsk(s.hero,D1,OK,false);E(s).q=15;ok('会える子がいなければ おたのしみ',C.eggDrop(s,'e01',D1)==='t');
// たまごは、戦いに勝った時だけ（本人 2026-12-31）。問題を解いただけ・負けただけでは出ない
s=sv(8);s.news=[];for(i=0;i<40;i++)C.eggAsk(s,{right:false},D1);ok('問題だけでは出ない・消えない',!s.news.length&&E(s).q===40);C.eggDrop(s,'e01',D1);ok('勝った時に出る',s.news.length===1&&s.news[0].id==='drop');
s=sv(9);s.news=[];T.eggYo(s.hero,s.friends,'review');ok('先に決まった分は、問題の数を使わず、その日の数に入る',(T.eggNeed(s.hero,D1),E(s).q=16,C.eggDrop(s,'e01',D1)==='k')&&E(s).q===16&&!E(s).yo&&E(s).wait===1&&E(s).dn===1);
// 問題なしの時間：勝った数で進む。早く勝っても 時間の分だけ
function kachi(small,sec,min,q0){D.yure=[4,6];D.gap=2;var s=sv(11,small),o=0;s.hero.egg={all:20,wait:0,rev:0,day:'',id:'',n:0,q:q0||0};for(var z=sec;z<=min*60;z+=sec){T.eggKachi(s.hero,D1,!!small,1000+z,2);if(C.eggDrop(s,'e01',D1))o++;E(s).wait=0}D.yure=[0,0];D.gap=0;return o}
ok('60分・1勝113秒（今朝の小2の速さ）で3〜4個',[3,4].indexOf(kachi(0,113,60))>=0);ok('60分・20秒ごとに勝っても4個まで',kachi(0,20,60)<=4);ok('10分は1個まで',kachi(0,60,10)<=1);ok('5さい 60分は3個まで',kachi(5,60,60)<=3);
D.gap=2;s=sv(12);T.eggYo(s.hero,s.friends,'review');ok('紙のすぐ後の1勝では出ない',C.eggDrop(s,'e01',D1)===''&&C.eggDrop(s,'e01',D1)==='k');s=sv(13);T.eggNeed(s.hero,D1);E(s).q=60;var Z=function(){return T.eggDrop(s.hero,s.friends,D1,false)};ok('たまっていても続けて落ちない',Z()&&!Z()&&Z());D.gap=0;
D.yure=[4,6];(function(){var a=[],d,e,m=0;for(d=1;d<29;d++){s=sv(14);e='2027-01-'+('0'+d).slice(-2);a.push(T.eggNeed(s.hero,e))}ok('ずれは前後4・平らで元の数 '+a.reduce(function(x,y){return x+y})/28,Math.min.apply(0,a)>=11&&Math.max.apply(0,a)<=19&&Math.abs(a.reduce(function(x,y){return x+y})/28-15)<1.2)})();D.yure=[0,0];
// 前の版の記録・記録なし
s=sv(9);s.hero.egg={all:9,wait:0,rev:0,day:'',id:'',n:0,dw:3,dd:D1,dn:3};T.eggAsk(s.hero,D1,OK,false);ok('前の版の記録',E(s).q===10&&E(s).dw===undefined&&T.eggNeed(s.hero,D1,false)===D.norm.b);
// おたのしみの中身：家具と ごはんが かわりばんこ、持てる数をこえない、必ず何か入る
s=sv(10);s.news=[];var seen={};for(i=0;i<60;i++){var c0=s.coin,g0=JSON.stringify([s.gohan,s.kagu]),x=C.tano(s);ok('中身が入る '+x,x[0]==='c'?s.coin>c0:JSON.stringify([s.gohan,s.kagu])!==g0);seen[x[0]]=(seen[x[0]]||0)+1;if(x[0]==='g')ok('ごはんの名前',C.food(x)&&C.food(x).art)}ok('3しゅるいとも '+JSON.stringify(seen),seen.k&&seen.g&&seen.c);ok('家具は max まで',Object.keys(s.kagu).every(function(k){return R.kagu.coin[k]&&s.kagu[k]<=R.kagu.max}));
// ほんとうの入口：算数・5さいの問題を1問解くと、1だけ進む
s=sv(11);var B=C.startBattle(s,2,'e01',true);C.quizDone(s,B,2,{step:1,k:'a',right:true,sec:9},true,D1);ok('算数1問で1 '+E(s).q,E(s).q===1);
s=sv(12);s.small={adv:1,lv:{},day:null,last:[]};B=C.startBattle(s,2,'e01',true);C.quizDone(s,B,2,{small:'count',k:'c',lv:0,right:true,sec:9},true,D1);ok('5さい1問で1 '+E(s).q,E(s).q===1);
// Astra3 1回目の指摘（12-30）
s=sv(13);s.hero.egg={all:9,wait:0,rev:0,day:'',id:'',n:0,dw:2};s.cq={n:7};C.upgrade(s);ok('前の版の洞窟の分を引きつぐ '+E(s).q,E(s).q===13&&!s.cq);
s=sv(14);C.eggAsk(s,{right:false,hasty:true},D1);C.eggAsk(s,{right:true,early:true},D1);ok('早いまちがいの次の まぐれは数えない',E(s).q===0);C.eggAsk(s,{right:true,early:true},D1);ok('その次の早い正解は数える',E(s).q===1);C.eggAsk(s,{right:false,hasty:true},D1);C.eggAsk(s,{right:true,early:true},D2);ok('次の日には持ちこさない',E(s).q===2);
s=sv(15);C.eggAsk(s,OK,D1);E(s).q=250;E(s).wait=9;E(s).dn=3;C.eggAsk(s,OK,D2);ok('多くためた分は次の日に減らない',E(s).q===250);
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
P0();for(i=0;i<5;i++){C.subDone(s,pk({right:true,mt:1}),D1);C.eggFin(s)}ok('先に解いた紙の丸つけは、たまごに数えない',q0()===0);P0();for(i=0;i<5;i++){C.subDone(s,pk({right:true}),D1);C.eggFin(s)}ok('同じ1問が続けて出ても、出た数だけ数える',q0()===5);P0();cl();C.subDone(s,pk({same:1,cnt:1}),D1);C.eggFin(s);for(i=0;i<39;i++){C.subDone(s,pk({same:1,right:true}),D1);C.eggFin(s)}ok('宿題の後、今日まちがえた1問だけが家の外で出続けても数える（40問。勝つまで たまる）',q0()===40&&C.eggMotsu(s,'e01',D1)==='k');ok('かえるまでの数を、親のリモコンへ渡す',(s.news=[],C.upgrade(s),E(s).m===R.egg.hatch));
for(i=0;i<40;i++){C.pend(s,pk({k:'t1:'+i}),D1);C.settle(s)}ok('残す印は20まで',Object.keys(E(s).o).length===20);
// tamago-kachi r1 の指摘：ためる上限は 次の8つ分の合計・時計を戻しても増えない・勝つ前は「出た数」に入れない
s=sv(20);for(i=0;i<400;i++)C.eggAsk(s,OK,D1);var c8=0;for(i=0;i<400;i++){if(C.eggDrop(s,'e01',D1))c8++;E(s).wait=0}ok('400問ためても ちょうど8つ分 '+c8,c8===8);
s=sv(21);C.eggAsk(s,OK,D1);var q1=E(s).q;T.eggKachi(s.hero,D1,false,1000,2);for(i=0;i<10;i++)T.eggKachi(s.hero,D1,false,900-i*50,2);ok('時計を戻しても足さない '+E(s).q,E(s).q===q1+2);T.eggKachi(s.hero,D1,false,480,2);ok('戻した後は、経った分だけ '+E(s).q,E(s).q===q1+2.5);
// tamagomon r1（12-31、小2の子「6問が減らない」）：まちがえて閉じ、開き直して解けた1問でも、両方の数が1つ減る
var KO=C.kamiOn,EG=function(){P0();s.hero.egg={all:20,wait:0,rev:0,day:D1,id:'k001',n:0,q:0,dd:D1,dn:0}};C.kamiOn=function(){return true};EG();cl();var h0=E(s).n,q9=q0();C.subDone(s,pk({cnt:1}),D1);ok('閉じて続き：次のたまごも あたためているたまごも1つ '+[q0()-q9,E(s).n-h0],q0()-q9===1&&E(s).n-h0===1);C.subDone(s,pk({cnt:1}),D1);ok('2回は数えない',q0()-q9===1&&E(s).n-h0===1);
EG();C.pend(s,pk({like:'9−4'}),D1);C.settle(s);C.pend(s,pk({like:'8−3'}),D1);C.settle(s);C.subDone(s,pk({cnt:1,like:'9−4'}),D1);C.subDone(s,pk({cnt:1,like:'9−4'}),D1);ok('類題2つのうち片方を解いて「できた」の間に閉じても1問',q0()===1&&E(s).n===1);EG();cl(true);C.subDone(s,pk({cnt:1}),D1);ok('早押しで閉じた続きは、どちらも数えない',q0()===0&&E(s).n===0);EG();C.subDone(s,pk({right:true}),D1);ok('ふつうに解いても両方1つ',q0()===1&&E(s).n===1);C.kamiOn=KO;
P0();C.pend(s,pk({like:'9−4'}),D1);C.settle(s);C.subDone(s,pk({cnt:1}),D1);ok('数字を変えた形でやめ、元の形で解いても1問',q0()===1);C.subDone(s,pk({cnt:1,like:'9−4'}),D1);ok('その後の続きは足さない',q0()===1);
var UI=require('fs').readFileSync(d+'/js/ui.js','utf8').split('\n').filter(function(l){return /C\.eggSoon\(|eggAto\(\)|g\.soon/.test(l)&&!/function eggAto/.test(l)});ok('「あと○問」を出す所は、どれも eggShow() で決める（問題の出ない間は出さない）'+UI.length,UI.length>=3&&UI.every(function(l){return /eggShow\(\)/.test(l)||/\$\('\.lk', o\)|var e = C\.egg\(s\), n = eggAto/.test(l)}));
// 案A（本人 2026-12-31）：前の たまごから遊んだ時間 40分、4個目から60分。勝たないまま20問で出る
D.aida=AIDA;D.free=FREE;D.yure=[4,6];D.gap=2;
function hi(min,qh,wh,small,hm){var s=sv(30,small),o='',Q=0,W=0,at=[];s.news=[];s.hero.egg={all:20,wait:0,rev:0,day:D1,id:'',n:0,q:0};for(var m=1;m<=min;m++){s.playSec+=60;Q+=qh/60;W+=wh/60;while(Q>=1){Q--;C.eggAsk(s,OK,D1)}while(W>=1){W--;if(hm)T.eggKachi(s.hero,D1,!!small,1000+m*60,2);C.eggDrop(s,'e01',D1)}E(s).wait=0;s.news.splice(0).forEach(function(x){o+=x.k==='egg'?'k':'t';at.push(m)})}return{o:o,at:at}}
var h1=hi(60,48,18),h5=hi(342,48,18),h9=hi(342,200,60),h3=hi(142,22,1),h0=hi(260,66,11,5);console.log('1時間',h1,'小2の今日',h5,'4倍速い',h9,'小3の今日',h3,'5さいの今日',h0);
ok('1時間で2個まで',h1.o.length<=2&&h1.o.length>=1);ok('5時間42分：仲間5＋おたのしみ2まで',h5.o.replace(/t/g,'').length<=5&&h5.o.length<=7&&h5.o.length>=5);ok('速く戦っても ほとんど増えない',h9.o.length-h5.o.length<=1);ok('間は40分・60分より短くならない',h9.at.every(function(x,i){return !i||x-h9.at[i-1]>=AIDA[i<3?0:1]}));ok('ほとんど戦わない子にも出る',h3.o.length>=2);ok('5さい',h0.o.length>=3&&h0.o.length<=6);
s=sv(31);s.news=[];for(i=0;i<FREE-1;i++)C.eggAsk(s,OK,D1);ok('あと1問では まだ',!s.news.length);C.eggAsk(s,OK,D1);ok('勝たないまま20問で出る（敵が落とした、とは言わない）',s.news.length===1&&s.news[0].id===''&&E(s).nw===0);
s=sv(32);s.news=[];for(i=0;i<60;i++){C.eggAsk(s,OK,D1);if(i%10===9)C.eggDrop(s,'e01',D1)}ok('戦っている子には、勝った時だけ',s.news.every(function(x){return x.id==='drop'}));
s=sv(33);s.playSec=9000;T.eggNeed(s.hero,D1);E(s).q=90;C.eggDrop(s,'e01',D1);s.playSec=100;ok('遊んだ時間が前の控えに戻っても止まらない',C.eggDrop(s,'e01',D1)==='k');
s=sv(34);T.eggNeed(s.hero,D1);E(s).q=90;C.eggDrop(s,'e01',D1);E(s).wait=0;ok('その日の2つ目は40分待つ',C.eggDrop(s,'e01',D1)==='');ok('次の日の1つ目は待たない',C.eggDrop(s,'e01',D2)==='k');
// Astra3 r3
s=sv(35,5);s.news=[];s.hero.egg={all:20,wait:0,rev:0,day:D1,id:'',n:0,q:0,dd:D1,dn:1,ps:0};s.playSec=9000;for(i=0;i<FREE;i++)C.eggAsk(s,OK,D1);ok('5さいの2個目も、勝たずに20問で出る。数は負にならない',s.news.length===1&&E(s).q===0);
s=sv(36);s.hero.egg={all:20,wait:0,rev:0,day:D1,id:'',n:0,q:99,dd:D1,dn:3,yo:['review']};ok('4個目は、予約があっても おたのしみ。予約は残る',C.eggDrop(s,'e01',D1)==='t'&&E(s).yo.length===1);s.playSec+=9000;ok('5個目で予約の分',C.eggDrop(s,'e01',D1)==='k'&&!E(s).yo);
s=sv(37);s.pack={g:2,st:{}};s.ow={d:D1,k:'x',n:0,l:[]};s.hero.egg={all:9,wait:0,rev:4,day:'',id:'k001',n:0,q:0};var K2=C.kamiOn;C.kamiOn=function(){return true};var e37=JSON.stringify(s.hero.egg);C.subDone(s,pk({right:true,mt:1}),D1);ok('紙の丸つけは、次の たまごを予約しない（あたためている分は進む）'+JSON.stringify(E(s)),!E(s).yo&&E(s).n===1);s.hero.egg=JSON.parse(e37);C.subDone(s,pk({right:true,k:'t1:1'}),D1);ok('ふつうに解けば予約する',!!E(s).yo);C.kamiOn=K2;
s=sv(38);s.clear=0;s.news=[];for(i=0;i<FREE-1;i++)C.eggAsk(s,OK,D1);C.eggDrop(s,C.bossId(s),D1);C.eggAsk(s,OK,D1);ok('ボスに勝った後の1問では出ない',!s.news.length);
console.log(n+'件中 NG '+ng);process.exit(ng?1:0);
