// 敵が落とす たまごの点検。node asobu/test/tamago.js <asobuフォルダ>
var d=require('path').resolve(process.argv[2]||'.'),R=require(d+'/data/rules.json'),G=require(d+'/js/engine.js'),A=require(d+'/data/town.json'),n=0,ng=0;
function ok(t,v){n++;if(!v){ng++;console.log('NG',t)}}
var C=require(d+'/js/core.js').make(R,G,A),T=C.T,D=R.egg.drop,D1='2027-01-01',D2='2027-01-02',GOOD={eg:{g:3,h:0}};
function sv(sd){var s=C.newSave(sd||5);s.friend='p1';s.friends=['p1'];s.clear=8;return s}
function eggs(s){return (s.hero.egg||{}).wait||0}
// 必ず落ちる回数と、1日の上限
for(var sd=1;sd<=300;sd++){var s=sv(sd),k=0,got=0;while(!got&&k<50){k++;got=C.eggDrop(s,GOOD,'e01',D1)}ok('cap 回までに必ず落ちる',k<=D.cap);var more=0;for(var i=0;i<60;i++){s.hero.egg.wait=0;if(C.eggDrop(s,GOOD,'e01',D1))more++}ok('1日の上限',more===D.day-1)}
s=sv(9);k=0;for(i=0;i<4000;i++){var r=sv(i+1);if(C.eggDrop(r,GOOD,'e01',D1))k++}ok('1回の割合は rate に近い '+k/4000,Math.abs(k/4000-D.rate)<.02);
// 上限の日の次の日は、また落ちる
s=sv(3);s.hero.egg={all:0,wait:0,rev:0,day:'',id:'',n:0,dw:D.cap-1};ok('cap 回目で落ちる',C.eggDrop(s,GOOD,'e01',D1)&&eggs(s)===1&&s.news[s.news.length-1].id==='drop');s.hero.egg.dw=D.cap-1;s.hero.egg.dn=D.day;ok('1日の上限の後は落ちない',!C.eggDrop(s,GOOD,'e01',D1));ok('次の日は落ちる',C.eggDrop(s,GOOD,'e01',D2));
// まっている数が多い時は落とさず、次に回す。おさらい・ボスの場所は残る
s=sv(4);s.hero.egg={all:0,wait:D.hold,rev:0,day:'',id:'',n:0,dw:D.cap};ok('いっぱいの時は落ちない',!C.eggDrop(s,GOOD,'e01',D1)&&eggs(s)===D.hold&&s.hero.egg.dw===D.cap);ok('それでも おさらいとボスの分は もらえる',T.eggGet(s.hero,s.friends)&&T.eggGet(s.hero,s.friends)&&T.eggGet(s.hero,s.friends)&&!T.eggGet(s.hero,s.friends));
s.hero.egg.wait=1;ok('空いたら すぐ落ちる',C.eggDrop(s,GOOD,'e01',D1));
// でたらめ・ボス・伝説は数えない
[[{},'1問も合っていない'],[{eg:{g:0,h:0}},'合った数0'],[{eg:{g:1,f:0,h:2}},'早いまちがいの方が多い'],[{eg:{g:0,f:2,h:1}},'早い正解と早いまちがいだけ']].forEach(function(z){s=sv(6);s.hero.egg={all:0,wait:0,rev:0,day:'',id:'',n:0,dw:D.cap};ok(z[1],!C.eggDrop(s,z[0],'e01',D1)&&s.hero.egg.dw===D.cap)});
s=sv(6);s.clear=0;s.hero.egg={all:0,wait:0,rev:0,day:'',id:'',n:0,dw:D.cap};ok('ボスは別',!C.eggDrop(s,GOOD,C.bossId(s),D1));ok('伝説は別',!C.eggDrop(s,GOOD,R.wild.legend.list[0].id,D1));
var B={};C.eggMark(B,{right:true});C.eggMark(B,{right:true,early:true});C.eggMark(B,{right:true,hint:1});C.eggMark(B,{right:false,hasty:true});C.eggMark(B,{right:false});C.eggMark(B,{right:true,quit:true});ok('数え方 '+JSON.stringify(B.eg),B.eg.g===1&&B.eg.h===1);C.eggMark(null,{right:true});ok('早い正解だけの子も数える',B.eg.f===1);s=sv(6);s.hero.egg={all:0,wait:0,rev:0,day:'',id:'',n:0,dw:D.cap};ok('速くて正しい子',C.eggDrop(s,{eg:{g:0,f:3,h:0}},'e01',D1));s.rush={n:1,m:0,d:D1};s.hero.egg.dw=D.cap;ok('早いまちがいが たまっている子の まぐれ',!C.eggDrop(s,{eg:{g:0,f:3,h:0}},'e01',D2));B={};C.eggMark(B,{right:false,small:'kazu'});ok('5さいは まちがいを全部数える',B.eg.h===1);
// 残りの子がいない時・前の記録
s=sv(7);s.friends=R.egg.list.map(function(x){return x.id});s.hero.egg={all:0,wait:0,rev:0,day:'',id:'',n:0,dw:D.cap};ok('残りの子がいなければ落ちない',!C.eggDrop(s,GOOD,'e01',D1));
s=sv(8);delete s.hero.egg;delete s.news;C.eggDrop(s,GOOD,'e01',D1);ok('たまごの記録が無い前の記録でも動く',s.hero.egg.dw===1||eggs(s)===1);
// 戦いの中の1問：ふつうの問題・5さいの問題のどちらも、B.eg に数える
s=sv(10);B=C.startBattle(s,2,'e01',true);C.quizDone(s,B,2,{step:1,k:'a',right:true,sec:9},true,D1);ok('算数',B.eg&&B.eg.g===1);
if(C.Small){s=sv(11);C.setSmall&&C.setSmall(s,'y5');s.small=s.small||{adv:1,lv:{},day:null,last:[]};B=C.startBattle(s,2,'e01',true);try{C.quizDone(s,B,2,{small:'count',k:'c',lv:0,right:true,sec:9},true,D1);ok('5さい',B.eg&&B.eg.g===1)}catch(x){ok('5さい '+x.message,false)}}
console.log(n+'件中 NG '+ng);process.exit(ng?1:0);
