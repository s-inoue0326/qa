// 1日 day 個の後の たまご（自分で解けた more 問ごとに1つ）の点検。node asobu/test/tamago_more.js <asobuフォルダ>
var d=require('path').resolve(process.argv[2]||'.'),R=require(d+'/data/rules.json'),G=require(d+'/js/engine.js'),A=require(d+'/data/town.json'),n=0,ng=0;
function ok(t,v){n++;if(!v){ng++;console.log('NG',t)}}
var C=require(d+'/js/core.js').make(R,G,A),D=R.egg.drop,D1='2027-01-01',D2='2027-01-02',GOOD={eg:{g:3,h:0}},i;
function sv(){var s=C.newSave(5);s.friend='p1';s.friends=['p1'];s.clear=8;s.hero.egg={all:20,wait:0,rev:0,day:'',id:'',n:0,dw:0,dd:D1,dn:D.day};return s}
function q(s,k,o,day){for(var i=0;i<k;i++)C.solved(s,Object.assign({step:1,k:'t'+i,right:true},o),day||D1)}
function win(s,day){return C.eggDrop(s,GOOD,'e01',day||D1)}
var s=sv();q(s,D.more-1);ok('more 問の手前では落ちない',!win(s)&&C.eggSoon(s,D1)===0);q(s,1);ok('次の勝ちで必ずと知らせる',C.eggSoon(s,D1)===1);ok('more 問で必ず落ちる',win(s)&&s.hero.egg.wait===1&&s.hero.egg.mo===0);ok('続けては落ちない',!win(s));
s=sv();for(var got=0,k=0;k<300;k++){q(s,1);if(win(s)){got++;s.hero.egg.wait=0}}ok('300問で10個 '+got,got===10);
[{right:false},{hint:1},{eased:1},{quit:1},{same:1},{probe:1}].forEach(function(o){var s=sv();q(s,D.more*2,o);ok('数えない '+JSON.stringify(o),!s.hero.egg.mo&&!win(s))});
s=sv();s.hero.egg.dn=0;q(s,50);ok('3個より前は数えない',!s.hero.egg.mo);
s=sv();q(s,20);q(s,5,{},D2);ok('次の日へ残り、次の日の3個までは増えない',s.hero.egg.mo===20);s.hero.egg.dd=D2;q(s,10,{},D2);ok('次の日の続きから',win(s,D2));
s=sv();q(s,500);ok('たまるのは2つ分まで',s.hero.egg.mo===D.more*2);s.hero.egg.wait=D.hold;ok('まっている数が多い間は使わない',!win(s)&&s.hero.egg.mo===D.more*2&&C.eggSoon(s,D1)===0);
ok('ボスは落とさない',!C.eggDrop(s,GOOD,R.boss.order[0],D1));
s=sv();q(s,D.more);s.cq={n:D.cave,eg:{g:3,f:0,h:0}};ok('洞窟でも落ちる',C.caveEgg(s,'e01',D1));s=sv();q(s,3);s.cq={n:D.cave,eg:{g:3,f:0,h:0}};ok('足りない時、洞窟の分は使わず残す',!C.caveEgg(s,'e01',D1)&&s.cq.n===D.cave);
s=sv();s.small={y:5};q(s,D.more,{small:'kazu'});ok('5さいの問題も数える',win(s));
console.log(n+'項目 NG '+ng);process.exit(ng?1:0);
