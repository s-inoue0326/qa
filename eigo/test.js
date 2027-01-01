"use strict";
// node test.js でページと同じ教材、同じ復習処理を実行する。
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = name => fs.readFileSync(path.join(__dirname, name), "utf8");
const context = vm.createContext({window:{}});
vm.runInContext(read("data.js"), context);
const html = read("index.html");
const rules = html.match(/<script id="rules">([\s\S]*?)<\/script>/)[1];
const R = vm.runInContext(rules + "\nRules",context);
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
const data = context.window.EIGO;
const ids = rows => Array.from(rows, x=>x.id);
const local = (n,h=12,m=0) => new Date(2026,11,31+n,h,m);
const base = R.day(local(0));
const json = JSON.stringify;
let passed = 0;
function test(label,fn) {
  fn();
  console.log("OK  "+label);
  passed++;
}

test("教材120件・4場面・各単語15件と熟語15件",()=>{
  assert.ok(Array.isArray(data));
  assert.equal(data.length,120);
  for (const ba of ["ie","machi","hito","soto"]) {
    const rows = data.filter(x=>x.ba===ba);
    assert.equal(rows.length,30);
    for (const k of ["tango","jukugo"]) assert.equal(rows.filter(x=>x.kind===k).length,15);
    rows.forEach((x,i)=>assert.equal(x.id,ba+String(i+1).padStart(2,"0")));
  }
});

test("項目の型・重複・強調箇所・例文3〜8語・メモ30字以内",()=>{
  for (const field of ["id","en","ex"]) {
    assert.equal(new Set(data.map(x=>x[field].trim().toLowerCase())).size,120,field);
  }
  for (const x of data) {
    const fields = ["id","ba","kind","en","ja","ex","exJa","hit","memo"];
    assert.deepEqual(Object.keys(x).sort(),fields.sort());
    for (const k of fields) {
      assert.equal(typeof x[k],"string",x.id);
      assert.equal(x[k],x[k].trim(),x.id);
      if (k!=="memo") assert.ok(x[k],x.id);
    }
    assert.equal(x.en.includes(" "),x.kind==="jukugo",x.id);
    assert.ok(x.ex.includes(x.hit),x.id);
    const n = x.ex.split(/\s+/).length;
    assert.ok(n>=3 && n<=8,x.id);
    assert.ok([...x.memo].length<=30,x.id);
  }
});

test("端末の朝4時・年越し・うるう日・今日の記録の切り替え",()=>{
  assert.equal(R.day(local(1,3,59)),base);
  assert.equal(R.day(local(1,4)),base+1);
  assert.equal(R.day(new Date(2028,2,1,3,59)),R.day(new Date(2028,1,29,23)));
  assert.equal(R.day(new Date(2028,2,1,4)),R.day(new Date(2028,1,28,12))+2);
  const s = R.empty();
  R.record(s,"ie01",true,false,local(0));
  s.ms = 60000;
  R.rollover(s,R.day(local(1,3,59)));
  assert.equal(s.ms,60000);
  R.rollover(s,R.day(local(1,4)));
  assert.equal(s.ms,0);
  assert.equal(s.today.length,0);
  assert.equal(s.items.ie01.lit,true);
});

test("翌日、3、7、14、30、60日後、以降も60日ごと",()=>{
  let r, n = 0;
  for (const [i,span] of [1,3,7,14,30,60,60,60].entries()) {
    r = R.review(r,true,true,false,local(n));
    n += span;
    assert.equal(r.stage,Math.min(i+1,6));
    assert.equal(r.due,base+n);
    assert.equal(r.lit,true);
  }
});

test("同日の再回答・声なし・翌朝4時からの進段",()=>{
  const a = R.review(null,true,false,false,local(0));
  assert.equal(a.lit,false);
  const b = R.review(a,true,true,false,local(1,3,59));
  assert.equal(b.lit,true);
  assert.equal(b.stage,1);
  assert.equal(b.due,a.due);
  const c = R.review(b,true,false,false,local(1,4));
  assert.equal(c.stage,2);
  assert.equal(c.due,base+4);
  assert.equal(c.lit,true);
  const d = R.review(c,true,true,false,local(1));
  assert.equal(d.stage,2);
  assert.equal(d.due,c.due);
});

test("長く休んでも段と窓を維持し、回答日から次を計算",()=>{
  const s = R.empty();
  R.record(s,"ie01",true,false,local(0));
  R.record(s,"ie01",true,false,local(1));
  R.rollover(s,base+400);
  assert.equal(s.items.ie01.stage,2);
  assert.equal(s.items.ie01.lit,true);
  assert.equal(R.plan(s.items,"soto",1,s.day).chosen[0].id,"ie01");
  R.record(s,"ie01",true,false,local(400));
  assert.equal(s.items.ie01.stage,3);
  assert.equal(s.items.ie01.due,base+407);
});

test("もう一度で一段だけ下げ、末尾で一回だけ再出題",()=>{
  for (const ok of [true,false]) {
    const s = R.empty();
    s.voice = false;
    for (const day of [0,1,4,11]) R.record(s,"ie01",true,false,local(day));
    const q = data.slice(0,2).map(item=>({item,retry:false}));
    R.answer(s,q,false,local(25));
    assert.equal(s.items.ie01.stage,3);
    assert.equal(s.items.ie01.due,base+26);
    assert.deepEqual(ids(q.map(t=>t.item)),["ie02","ie01"]);
    assert.equal(q[1].retry,true);
    R.answer(s,q,true,local(25));
    s.voice = true;
    R.answer(s,q,ok,local(25));
    assert.equal(q.length,0);
    assert.equal(s.items.ie01.lit,ok);
    assert.equal(s.items.ie01.stage,3);
    assert.equal(s.items.ie01.due,base+26);
    assert.equal(s.today.length,2);
    R.record(s,"ie01",true,false,local(25));
    assert.equal(s.items.ie01.due,base+26);
    R.record(s,"ie01",true,false,local(26));
    assert.equal(s.items.ie01.stage,4);
    assert.equal(s.items.ie01.due,base+40);
  }
});

test("初回のもう一度・日をまたぐ再出題・窓の保持",()=>{
  let r = R.review(null,false,true,false,local(0));
  assert.equal(r.stage,0);
  assert.equal(r.lit,false);
  r = R.review(r,true,true,true,local(1,4));
  assert.equal(r.due,base+1);
  assert.equal(r.stage,0);
  assert.equal(r.lit,true);
  r = R.review(r,false,false,false,local(1));
  assert.equal(r.lit,true);
  assert.equal(r.stage,0);
  assert.equal(r.due,base+2);
});

test("場面をまたぐ期限順・復習3件と新出2件・1文だけ",()=>{
  const items = {};
  ["soto03","machi02","ie05","machi01"].forEach((id,i)=>{
    items[id] = R.review(null,true,true,false,local(4-i));
  });
  const p = R.plan(items,"hito",5,base+6);
  assert.deepEqual(ids(p.chosen),["machi01","ie05","machi02","hito01","hito02"]);
  assert.deepEqual(ids(p.intro),["hito01","hito02"]);
  assert.deepEqual(ids(R.plan(items,"ie",1,base+6).chosen),["machi01"]);
  const one = R.plan(items,"ie",1,base);
  assert.deepEqual(ids(one.chosen),["ie01"]);
  assert.deepEqual(ids(one.intro),["ie01"]);
});

test("不足分の補充・最終学習順・新出直後の重複回避",()=>{
  const items = {};
  const fresh = R.plan(items,"ie",5,base);
  assert.deepEqual(ids(fresh.intro),["ie01","ie02","ie03","ie04","ie05"]);
  assert.notEqual(fresh.intro.at(-1),fresh.chosen[0]);
  for (let i=28;i>=0;i--) items[data[i].id] = R.review(null,true,true,false,new Date(+local(0)-i));
  const p = R.plan(items,"ie",5,base);
  assert.deepEqual(ids(p.intro),["ie30"]);
  assert.deepEqual(ids(p.chosen),["ie29","ie28","ie27","ie26","ie30"]);
  assert.deepEqual(ids(R.plan(items,"ie",5,base+1).chosen),["ie29","ie28","ie27","ie30","ie26"]);
  items.ie30 = R.review(null,true,true,false,local(0));
  for (const d of [base,base+1]) {
    const q = R.plan(items,"ie",5,d);
    assert.equal(q.intro.length,0);
    assert.deepEqual(ids(q.chosen),["ie29","ie28","ie27","ie26","ie25"]);
  }
});

test("控えの統合・段と窓を別々に保持・今日の重複防止",()=>{
  const a=R.empty(), b=R.empty();
  a.voice = false;
  R.record(a,"ie01",true,false,local(0));
  R.record(a,"ie01",true,false,local(1));
  R.record(a,"ie02",true,false,local(1));
  R.record(b,"ie01",true,false,local(1));
  R.record(b,"ie03",false,false,local(1));
  a.ms=5000;
  b.ms=3000;
  for (const [now,backup] of [[a,b],[b,a]]) {
    const s = R.restore(now,json(backup),base+1);
    assert.equal(s.items.ie01.stage,2);
    assert.equal(s.items.ie01.due,base+4);
    assert.equal(s.items.ie01.lit,true);
    assert.equal(s.items.ie03.stage,0);
    assert.equal(s.voice,now.voice);
    assert.equal(s.ms,5000);
    assert.equal(s.today.length,3);
    assert.equal(json(R.restore(s,json(backup),base+1)),json(s));
    assert.equal(json(R.decode(json(s))),json(s));
  }
  assert.equal(R.restore(a,json(b),base+2).today.length,0);
});

test("壊れた控え・異なる版・不正な項目を丸ごと拒否",()=>{
  const a = R.empty(), b = R.empty();
  R.record(a,"ie01",true,false,local(0));
  R.record(b,"ie02",true,false,local(0));
  const old = json(a);
  const bad = ["","{","null","[]","控え",json({...b,version:2}),json({...b,today:["unknown"]}),
    json({...b,items:{...b.items,unknown:b.items.ie02}})];
  for (const patch of [{stage:7},{due:-1},{last:null},{lit:"false"},{stage:2},{up:null}]) {
    bad.push(json({...b,items:{...b.items,ie03:{...b.items.ie02,...patch}}}));
  }
  for (const raw of bad) {
    assert.throws(()=>R.restore(a,raw,base));
    assert.equal(json(a),old);
  }
});

console.log(passed+"項目すべて成功");
