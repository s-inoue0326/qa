// node asobu/test/zu_katachi.js [qaフォルダ] … 文章題の物の絵（zu.js の mono2）の総当たり。2つの物の名前を あちこちに置いた文を作り、もう1つの物が文に出るのに 1種類の絵しか出ない時を NG にする
// 2つの物の名前を、あちこちに置いた文を総当たり。出た絵が、文に出た物の名前と合わない時を数える
var Z=require('../js/zu.js'),A=['あめ','いちご','りんご'],B=['ガム','みかん','もも','チョコ','赤い おはじき','石','どんぐり'];
var S1=['Aが 5こ あります。','Aを 5こ 買いました。','ぼくは Aを 5こ もって います。','はこに Aが 5こ あります。','AとBが 5こ あります。','BとAが 5こ あります。','Bの 中に Aが 5こ あります。','Aが 5こ、'];
var pre=['','Bを ','Bは ','Bも ','Bが ','Bと ','Bの ','Bを 友だちに ','Bは 姉さんに ','友だちに Bを ','友だちに ','弟が Bを ','そのうち Bを ','そのうち ','Bは はこに ','はこに ','Aは Bより ','今日は Bを ','B、','母は Bを ','ぼくは ','Bは ぼくが '];
var post=['もらいました。','たべました。','あります。','あげると、','もらった Bと、','の Bを もらいました。','Bを もらいました。','もらって、Bも ','もらいました。Bです。','かいました。Bと ','ふえました。もらったのは Bです。',''];
var q=['ぜんぶで 何こですか。','Aは 何こですか。','Bは 何こですか。','のこりは 何こですか。','AとBを あわせて 何こですか。','Bも あわせて 何こですか。','ちがいは 何こですか。','どちらが 何こ 多いですか。','のこった Bは 何こですか。','BはAより 何こ 多いですか。'];
var n=0,e=0,bad={},ok={};A.forEach(a=>B.forEach(b=>S1.forEach(s1=>pre.forEach(p=>post.forEach(o=>q.forEach(k=>{var t=s1+p+'3こ '+o+k;['8こ','2こ'].forEach(an=>{n++;var T=t.replace(/A/g,a).replace(/B/g,b),v=parseInt(an),z=Z.of({k:'t261230aaaaaa:1',q:T,a:an,c:[an,(v+1)+'こ',(v+2)+'こ',(v+10)+'こ']});if(!z)return;var s=JSON.stringify(z),w=(s.match(/"w":"[^"]*"/g)||[]).map(x=>x.slice(5,-1)),m=/"t":"mo"/.test(s);if(!m)return;e++;var hasB=/B/.test(t),same=w.every(x=>x===w[0]);if(hasB&&same&&w.length)bad[t+' '+an]=w.join();else ok[t+' '+an]=w.join()})}))))))
var K = Object.keys(bad); K.slice(0, 20).forEach(function (k) { console.log('NG', k, bad[k]); }); console.log(K.length || !e ? 'NG ' + K.length : 'OK', n + '文・絵 ' + e); process.exit(K.length || !e ? 1 : 0);
