// てきとうに答える子が どれだけ勝てるか。本物の core.js で たたかう。node asobu/test/kangae.js 人数 分数。終わりに決まりの点検もする
var d=require('path').join(__dirname,'..'),R=require(d+'/data/rules.json'),G=require(d+'/js/engine.js'),A=require(d+'/data/town.json'),N=+process.argv[2]||30,MIN=+process.argv[3]||60;
var C=require(d+'/js/core.js').make(R,G,A),Q=require(d+'/js/quiz.js'),NEW=!!C.hitOf;
// p＝選ぶ形で合う割合、t＝入力で合う割合、s＝答えるまでの秒（中心）、k＝漢字の出来、dodge＝よける割合、h＝ヒントを使う割合、b＝空欄つきの2回目に合う割合
var W={},V={};   // W＝勝つ割合、V＝1時間に勝った数。倒れない戦い（B.kabau）なので、ゆっくりの子は数で見る
var P={'でたらめに早押し':{p:1/3,t:.02,s:1,k:'dddddddc',b:.02},'半分わかるが早押し':{p:.55,t:.3,s:1.2,k:'bccdd',b:.3},'でたらめだが ゆっくり':{p:1/3,t:.02,s:3.5,k:'dddcc',b:.05},'まじめだが半分まちがう':{p:.55,t:.45,s:7,k:'bbccd',b:.7},'まじめで7割':{p:.72,t:.65,s:6,k:'abbbccd',b:.8},'よくわかって早い':{p:.93,t:.9,s:2.2,k:'aabbbbc',b:.9}};
Object.keys(P).forEach(function(nm){var o={f:0,w:0,l:0,fl:0,coin:0,exp:0,q:0,ty:0,boss:0,bw:0,lv:0,fast:0};
 for(var i=0;i<N;i++){var u=P[nm],s=C.newSave(500+i),r=G.rng(31+i),sec=0;s.friend='p1';s.friends=['p1'];s.clear=8;s.hero.won=1;s.hero.lv=15;s.hero.w='w1';s.coin=0;s.hero.grade=2;C.T.setGrade&&C.T.setGrade(s.hero,2,1);s.hero.won=1;s.hero.lv=15;
  var day=function(){return new Date(Date.UTC(2027,0,1)+Math.floor(sec/1200)*864e5).toISOString().slice(0,10)};   // 1日20分
  var one=function(B){var F=NEW?C.nextForm(s,B):{},must=F.type,st=C.askStep(s,B),x=Q.make(st,r),z=0;while(must&&!Q.form(x)&&z++<40)x=Q.make(st,r);
   var ty=!!Q.form(x)&&(must||C.askIn(s,st)),t=u.s*(.6+.8*r())*(ty?1.5:1),ok=r()<(F.help?u.b:ty?u.t:u.p),lim=NEW?C.fastSec(s,x.q.length,ty):2,R1={step:st,k:x.k,right:ok,sec:t,hasty:!ok&&t<lim,early:ok&&t<lim,help:F.help,hint:F.help?1:0};o.q++;if(ty)o.ty++;if(R1.hasty)o.fast++;sec+=t+1.5;
   if(!ok){if(NEW){sec+=C.waitSec(s,R1);if(!R1.hasty&&Q.form(x)&&r()<u.b)R1.again=1}sec+=u.s*1.5}
   C.askLog(s,st,ty,ok);o.exp+=C.quizDone(s,B,7,R1,true,day());return R1};
  while(sec<MIN*60){var boss=C.door(s).open,id=boss?C.bossId(s):null;if(!id){var m=C.meet(s,',',99,{nodes:[0,2,4,6]});if(!m)continue;id=m.id}sec+=8;var c0=s.coin,B=C.startBattle(s,boss?7:2,id,!boss);B.kabau=1;
   while(!B.over&&B.turn<60){var a={hero:C.movesOf(s,'hero').filter(function(m){return m.pow&&C.cost(s,'hero',m)<=B.hero.mp}).sort(function(a,b){return b.pow-a.pow})[0].id,friend:C.autoFriend(s,B)},free=C.restQ(s,B,'atk');
    if(free)B.ask=(B.ask||0)+1;else{var x=one(B);if(NEW)Object.assign(a,C.hitOf(s,B,x));else a.miss=!x.right;if(B.flee){C.flee(s,B);break}}
    a.guard=u.k[Math.floor(r()*u.k.length)];sec+=u.s*.8+4;C.step(B,a,C.nextSeed(s))}
   C.heal(s);if(boss){o.boss++;if(B.over==='win')o.bw++}else{o.f++;if(B.over==='win')o.w++;else if(B.over==='flee')o.fl++;else o.l++}
   if(B.over==='win')C.win(s,boss?7:2,id,!boss,B);else if(B.over!=='flee')C.lose(s,7,!boss,B,id);if(boss&&B.over!=='win'){for(var j=0;j<5;j++){var f={};one(f)}C.T.trained(s.hero)}
   if(!boss)o.coin+=s.coin-c0}
  o.lv+=s.hero.lv-15}
 var h=N*MIN/60;W[nm]=o.w/o.f;V[nm]=o.w/h;console.log(nm+'｜勝ち'+(100*o.w/o.f).toFixed(0)+'% 負け'+(100*o.l/o.f).toFixed(0)+'% にげる'+(100*o.fl/o.f).toFixed(0)+'%｜1時間：勝った数'+(o.w/h).toFixed(0)+' コイン'+(o.coin/h).toFixed(0)+' 経験値'+(o.exp/h).toFixed(0)+' レベル+'+(o.lv/N).toFixed(1)+'｜問題'+(o.q/h).toFixed(0)+' 入力'+(100*o.ty/o.q).toFixed(0)+'% 早いまちがい'+(100*o.fast/o.q).toFixed(0)+'%｜ボス '+o.bw+'／'+o.boss)});
// ---- 点検 ----
var bad=0;function ok(t,v){if(!v){bad++;console.log('NG',t)}}
ok('早押しは ほとんど勝てない',W['でたらめに早押し']<.05);ok('ゆっくりの当てずっぽうも 勝ちにくい',V['でたらめだが ゆっくり']<V['まじめだが半分まちがう']*.45);ok('まじめな子は 前と同じくらい勝てる',W['まじめだが半分まちがう']>.95&&W['まじめで7割']>.95);
(function(){var s=C.newSave(3),D='2027-01-01',B;s.friend='p1';s.friends=['p1'];B=C.startBattle(s,0,'e01',true);var q=function(o){return C.quizDone(s,B,0,Object.assign({step:1,k:'k'+Math.random(),right:false,sec:1},o),true,D)},T0=C.T;
 ok('早さの線',C.fastSec(s,9)>=1.5&&C.fastSec(s,9)<1.8&&C.fastSec(s,31)<=3&&C.fastSec(s,9,true)>C.fastSec(s,9));
 var e=q({hasty:1});ok('1回目は印だけ',e>0&&!C.nextForm(s,B).type);var now=s.hero.now;e=q({hasty:1});ok('2回目から経験値なし',e===0&&C.nextForm(s,B).type);ok('段は下がらない',s.hero.now===now&&!s.hero.bad);
 q({right:true,early:1});ok('早い正解では もどらない',C.rush(s)===2);q({hasty:1});q({hasty:1});ok('4回で にげる',B.flee);s.coin=100;B.lamp=null;C.flee(s,B);ok('にげても コインは減らない',B.over==='flee'&&s.coin===100);
 q({right:true});ok('考えて合えば もどる',C.rush(s)===0&&!C.nextForm(s,{}).type);
 for(var i=0;i<6;i++)q({sec:9});ok('考えたまちがいでは にげない・経験値あり',C.rush(s)===0&&q({sec:9})>0);ok('続けてまちがえたら 助けつき',C.nextForm(s,{}).help);ok('ボスでは助けなし',!C.nextForm(s,{lamp:{}}).help);
 s.think='young';ok('小さい子は 今までどおり',!C.nextForm(s,{}).type&&C.fastSec(s,9)<1);B={};for(i=0;i<9;i++)C.thinkLog(s,B,{hasty:1,right:false},D);ok('小さい子は にげない',!B.flee);delete s.think;
 s.rush={n:3,m:0,d:'2026-12-31'};C.thinkLog(s,{},{right:false,sec:9},D);ok('次の日は 0から',C.rush(s)===0);
 var h=function(r,l){return JSON.stringify(C.hitOf(s,{lamp:l},r))},H=R.think.hit;ok('当たり方',h({right:true})==='{}'&&h({right:false})==='{"miss":true}'&&h({right:false,again:1})==='{"weak":'+H.again+'}'&&h({right:false,again:1,hasty:1})==='{"miss":true}'&&h({right:true,hint:1})==='{"weak":'+H.hint+'}');ok('ボスは 今までどおり',h({right:true,hint:1},{})==='{}'&&h({right:false,again:1},{})==='{"miss":true}');
 s.think='young';ok('小さい子は 待たない・弱めない',C.waitSec(s,{hasty:1})===0&&h({right:true,hint:1})==='{}');delete s.think;s.rush={n:0,m:0,d:D};C.pend(s,{step:1,k:'z',sec:1,hasty:1,fight:true},D);C.settle(s);ok('読み直しても 早いまちがいは残る',C.rush(s)===1);s.rush={n:2,m:3,d:'2026-12-31'};ok('次の日の1問目は ふつう',!C.nextForm(s,{},D).type);s.rush={n:2,m:0,d:D};for(i=0;i<3;i++)q({right:true,early:1});ok('早い正解が続けば 1つ減る',C.rush(s)===1);
 delete s.rush;ok('前の記録でも動く',!C.nextForm(s,B).type&&C.rush(s)===0)})();
console.log(bad?'NG '+bad:'OK');process.exit(bad?1:0);
