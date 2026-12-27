// 点検。node test_wild.js <asobu> 一覧.json
var d=require('path').resolve(process.argv[2]),R=require(d+'/data/rules.json'),G=require(d+'/js/engine.js'),A=require(d+'/data/town.json'),L=require(process.argv[3]),n=0,ng=0,copy=function(x){return JSON.parse(JSON.stringify(x))};
function ok(t,v){n++;if(!v){ng++;console.log('NG',t)}}
var C=require(d+'/js/core.js').make(R,G,A),W=C.W,D=R.wild,all=[];for(var c=1;c<=10;c++)all=all.concat(D.home[c]);all=all.concat(D.rare.list,D.special.list.map(function(x){return x.id}),D.legend.list.map(function(x){return x.id}));
ok(L.length+'体が1回ずつ',all.length===L.length&&all.filter(function(x,i){return all.indexOf(x)===i}).length===L.length&&L.every(function(x){return all.indexOf(x.id)>=0}));
var e=[];Object.keys(D.build).forEach(function(k){e=e.concat(D.build[k])});ok('建築系30体が残る',e.length===30);
function sv(won,lv){var s=C.newSave(5);s.friend='p1';s.friends=['p1'];s.clear=8;s.hero.won=won;s.hero.lv=lv;return s}
for(c=0;c<10;c++){var s=sv(c,c*10+8),r=G.rng(c+1),k=0,b=0,gap=0,mx=0,prev='',same=0;for(var i=0;i<2000;i++){var id=W.pick(s,{c:c,i:3,tile:','},r),kd=W.kind(id);ok('絵がある '+id,W.ready(id));if(kd==='legend')ok('伝説は くじで出ない',false);if(id===prev&&!kd)same++;prev=id;if(id[0]==='e')b++;if(kd==='rare'){k++;mx=Math.max(mx,gap);gap=0}else gap++}
 ok('章'+(c+1)+' 建築は2割以下 '+b,b<400);ok('続けて同じ子が出ない '+same,same===0);if(k)ok('レアは20回までに会える '+mx,mx<20)}
// 同じ子ばかりに ならない：まだ会っていない子が先、さいごの6体は出ない（建築系だけは、ほかに居なければ早くもどる）
for(c=0;c<10;c++){var s1=sv(c,c*10+1),rr=G.rng(c+50),hs=[],od={},near=0;s1.met={};for(i=0;i<20;i++){id=W.pick(s1,{c:c,i:0,tile:','},rr);if(hs.slice(-D.last).indexOf(id)>=0)near++;hs.push(id);s1.met[id]=1;od[id]=1}ok('章'+(c+1)+' はじめの20回で13種類より多い '+Object.keys(od).length,Object.keys(od).length>13);ok('章'+(c+1)+' さいごの6体は出ない '+near,near===0)}
s1=sv(3,31);delete s1.met;delete s1.wild;ok('met が無い前の記録でも出る',!!W.pick(s1,{c:3,i:0,tile:','},G.rng(3)));s1=sv(3,31);s1.wild={n:0,re:0,last:['e01','e02'],bad:{},fix:0,kan:0,dday:'',days:0,got:[]};ok('前の記録（last が2体）でも出る',!!W.pick(s1,{c:3,i:0,tile:','},G.rng(3)));
var p=[],Ra=copy(R);L.forEach(function(x){if(!G.find(Ra.monsters,x.id))Ra.monsters.push({id:x.id,type:x.type,role:x.role||'atk',tier:'zsml'.indexOf(x.tier)<0?'l':x.tier,art:'egg'});if(!G.find(Ra.egg.list,x.id))Ra.egg.list.push({id:x.id,type:x.type})});var W1=W;W=require(d+'/js/core.js').make(Ra,G,A).W;for(c=1;c<=10;c++){var q=D.home[c].map(function(x){return W.power(x)});p.push(Math.round(q.reduce(function(a,b){return a+b},0)/q.length))}console.log('章ごとの つよさの平均',p.join(' '));ok('あとの章ほど強い',p.every(function(x,i){return !i||x>p[i-1]}));W=W1;
// 伝説：ボスの数とおさらいがそろうまで出ない。勝つと1回だけ仲間、負けてもコインはへらない。たまごからは出ない
var R2=copy(R),x=D.legend.list[0];R2.monsters.push({id:x.id,name:'モリリ',type:'ku',role:'def',tier:'l',art:'egg'});R2.egg.list.unshift({id:x.id,type:'ku',legend:true});var C2=require(d+'/js/core.js').make(R2,G,A);
s=C2.newSave(7);s.friend='p1';s.friends=['p1'];s.clear=8;s.hero.won=0;s.coin=100;ok('ボスの前は まだ',!C2.legend(s).unlocked);var a={k:'z',right:true,day:'2027-01-02'};C2.W.quiz(s,a,true);ok('ボスの前は数えない',C2.legend(s).have===0);
s.hero.won=1;for(i=0;i<19;i++)C2.W.quiz(s,a,true);C2.W.quiz(s,a,false);ok('19問では まだ',!C2.legend(s).open);C2.W.quiz(s,Object.assign({},a,{right:false}),true);ok('まちがいは数えない',C2.legend(s).have===19);C2.W.quiz(s,a,true);ok('20問で開く',C2.legend(s).open);
var B=C2.startBattle(s,0,x.id,true);B.ask=1;ok('負けても100のまま',C2.lose(s,0,true,B,x.id)===0&&s.coin===100&&C2.legend(s).open);B.over='win';C2.win(s,0,x.id,true,B);ok('仲間になる',s.friends.indexOf(x.id)>0&&s.wild.re===0);ok('仲間の能力が出る',C2.friendStats(s,x.id).hp>0);
s=C2.newSave(8);s.friends=[];s.hero.egg={all:0,wait:1,rev:0,day:'',id:'',n:0};ok('たまごから伝説は出ない',C2.T.eggChoice(s.hero,[]).every(function(y){return y.id!==x.id}));
// 特別な子
var R3=copy(R);D.special.list.forEach(function(t){R3.monsters.push({id:t.id,name:t.id,type:'ku',role:'atk',tier:'m',art:'egg'});R3.egg.list.push({id:t.id,type:'ku'})});var C3=require(d+'/js/core.js').make(R3,G,A);s=C3.newSave(9);s.hero.won=2;
var id=function(by){return D.special.list.filter(function(t){return t.by===by})[0]};for(i=0;i<id('kanji').v;i++)C3.W.kanji(s,'b');ok('漢字の子',C3.W.pick(s,{c:2,i:1},G.rng(1))===id('kanji').id);
for(i=0;i<id('fix').v;i++){C3.W.quiz(s,{k:'q'+i,right:false,day:'2027-01-01'});C3.W.quiz(s,{k:'q'+i,right:true,day:'2027-01-01'})}ok('同じ日の直しは数えない',s.wild.got.length===0);for(i=0;i<id('fix').v;i++)C3.W.quiz(s,{k:'q'+i,right:true,day:'2027-01-02'});ok('直しの子',s.wild.got.indexOf(id('fix').id)>=0);
// 前の記録：wild が無くても動き、ほかは変わらない
s=sv(3,35);s.beaten={e01:2,e12:1};var o=JSON.stringify([s.beaten,s.friends,s.coin]);delete s.wild;C.meet(s,',',99,{nodes:[0,2]});ok('前の記録',JSON.stringify([s.beaten,s.friends,s.coin])===o&&!!C.startBattle(s,2,'e12',true));ok('たまごの子の家は求めない',(s.beaten.k001=1,C.homeList(s).every(function(m){return m.id!=='k001'})));
console.log(n+'件中 NG '+ng);
