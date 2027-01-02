// node asobu/test/monster_house.js
// 払いと引っ越しの計算は本編の core.js、立体は同梱の Three.js。描画先の WebGL だけ代用する。
'use strict';
const assert = require('node:assert/strict');
const rules = require('../data/rules.json'), args = [rules, require('../js/engine.js'), require('../data/town.json'), require('../js/kyouka.js')];
const C = require('../js/core.js').make(...args), land = require('../tochi/core.js'), M = require('../tochi/machi.js');
const remote = require('../js/enkaku.js');
const clone = o => JSON.parse(JSON.stringify(o)), day = '2027-01-02';
const W = land.make();
W.stamp(land.start());
const used = W.used();
C.ieNow = () => 'machi';
function start(left) {
  const s = C.newSave(5);
  s.tochi = { d: W.pack(), m: { v: 1, b: { 0: ['ie', 2] } }, m2: M.make(null, 0, 2).d,
    br: { b: used + left, t: 0, v: 2, s: null } };
  s.zai = { kin: 3 };
  return s;
}
const price = rules.machi.monster_house.price, pals = rules.machi.monster_house.pals;
assert.deepEqual([price, pals], [1500, 5]);
// 払う。中身が全部そろって1回で決まる（保存は別。下の mhKeep）
function buy(s, placed) {
  const result = C.mhBuy(s, placed === undefined ? used : placed);
  if (result) assert.deepEqual(s.tochi.mh, { use: price, pal: [] });
  return result;
}
function reject(s, placed) {
  C.bricks(s, used);
  const before = clone(s);
  assert.equal(buy(s, placed), null);
  assert.deepEqual(s, before);
}
async function money() {
{
  // 足りない間は、何回押しても何も引かない。ちょうどで建つ。2回目は引かない。
  let s = start(price - 1);
  for (let i = 0; i < 3; i++) reject(s);
  assert.equal(C.bricks(s, used), used + price - 1);
  C.hako(s, 1);
  const before = clone(s.tochi);
  assert.deepEqual(buy(s), { take: price });
  assert.equal(C.bricks(s, used), used);
  const { mh, ...rest } = s.tochi;
  assert.deepEqual(rest, before, '置いたブロック・町・総数の基準は変えない');
  assert.deepEqual(s.zai, { kin: 3 });
  reject(s);
  // 払った直後に閉じて開き直しても、建ったまま。また貯まっても二重に引かない。
  s = clone(s);
  C.hako(s, 4000);
  for (let i = 0; i < 3; i++) { reject(s); s = clone(s); }
  assert.equal(C.bricks(s, used), used + 4000);
  for (const bad of [-1, NaN, 1.5, undefined, null]) assert.equal(C.mhBuy(start(4000), bad), null);
  // 問題の正解では何も引かない。家で解くと今までどおり増える。
  const old = clone(s.tochi.mh);
  C.solved(s, { right: true, k: 'kanban' }, day);
  assert.equal(C.bricks(s, used), used + 4000);
  C.ieNow = () => 'ie';
  C.solved(s, { right: true, k: 'ie' }, day);
  C.ieNow = () => 'machi';
  assert.equal(C.bricks(s, used), used + 4000 + rules.zai.brick.per);
  assert.deepEqual(s.tochi.mh, old);
}
{
  // 家にたくさん置いていても、置いた分は数に入れず、払った後も減らない。
  const s = start(1600), many = used + 700;
  reject(s, many);
  assert.equal(C.bricks(s, many), many + 900);
  C.hako(s, 600);
  assert.ok(buy(s, many));
  assert.equal(C.bricks(s, many), many);
  // 始めたばかりの子、前の数え方の子
  const fresh = C.newSave(5);
  assert.equal(C.mhBuy(fresh, used), null);
  assert.equal(C.bricks(fresh, used), used + rules.zai.brick.start);
  const old = start(150);
  delete old.tochi.br.v;
  reject(old);
  C.hako(old, price);
  assert.ok(buy(old));
  assert.equal(old.tochi.br.b, used + rules.zai.brick.start);
}
{
  // 旧版の家で保存し直しても mh は残る。旧版は、引く前の数を見せるだけ。
  const mod = { exports: {} };
  const source = require('node:child_process').execFileSync('git', ['show', '216844fa:asobu/js/core.js'], { cwd: __dirname, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  require('node:vm').runInNewContext(source, { module: mod, require: require('node:module').createRequire(require.resolve('../js/core.js')) });
  const prev = mod.exports.make(...args);
  let s = start(1550);
  s.friends = ['p1']; s.friend = 'p1';
  buy(s); C.mhJoin(s, () => {});
  const mh = clone(s.tochi.mh);
  s = clone(s);
  assert.equal(prev.bricks(s, used), used + 1550);
  prev.hako(s, 3);
  s.tochi = Object.assign(s.tochi, { m2: M.make(s.tochi.m2, 0, 2).d });
  s = clone(s);
  assert.deepEqual(s.tochi.mh, mh);
  assert.equal(C.bricks(s, used), used + 53);
  // 旧版で払った後の分まで置いた時も、置いた数より下げない
  assert.equal(C.bricks(s, used + 600), used + 600);
  // 旧版で遠隔の減算を済ませた記録で建てる。取り消しで戻るのは遠隔の分だけ。
  s = start(4000);
  s.friends = ['p1']; s.friend = 'p1';
  assert.equal(remote.apply(s, 'prior1', { friend: 'q325' }, { C: prev }).ok, 1);
  assert.equal(prev.bricks(s, used), used + 3250);
  s = clone(s);
  assert.ok(buy(s));
  assert.equal(s.tochi.brq.n, 750);
  assert.equal(C.bricks(s, used), used + 1750);
  assert.equal(remote.apply(s, 'prior2', { undo: 'prior1' }, { C }).ok, 1);
  assert.equal(C.bricks(clone(s), used), used + 2500);
}
{
  // 建てた後に、遠隔で「手元を1,000個まで」。4,000 − 1,500 ＝ 2,500 から 1,500 だけを引く。
  let town = start(4000);
  town.friends = ['p1']; town.friend = 'p1';
  buy(town);
  assert.equal(remote.apply(town, 'house1', { friend: 'q100' }, { C }).ok, 1);
  for (let i = 0; i < 3; i++) {
    town = clone(town);
    assert.equal(C.bricks(town, used), used + 1000);
    assert.deepEqual(town.tochi.brq, { id: 'house1', to: 1000, b: used + 4000, n: 1500 });
    assert.equal(town.tochi.mh.use, price);
    reject(town);
  }
  C.hako(town, 20);
  assert.equal(C.bricks(town, used), used + 1020);
  assert.equal(remote.apply(town, 'house2', { undo: 'house1' }, { C }).ok, 1);
  town = clone(town);
  assert.equal(remote.apply(town, 'house2', { undo: 'house1' }, { C }).again, 1);
  assert.deepEqual([town.tochi.brq, town.tochi.br.b, town.tochi.mh.use], [undefined, used + 4000, price]);
  assert.equal(C.bricks(town, used), used + 2520);
  // 遠隔で減らされて足りなくなった子は、建てられない。何も引かれない。
  const s = start(2000);
  s.friends = ['p1']; s.friend = 'p1';
  assert.equal(remote.apply(s, 'house3', { friend: 'q100' }, { C }).ok, 1);
  reject(s);
  assert.equal(C.bricks(s, used), used + 1000);
}
for (const ids of [[], ['p1','k027'], ['p1','k013','k032','k027','k109','k152']]) {
  let s = start(price), saved = 0;
  s.friends = ids.slice(); s.friend = ids[0];
  const join = () => C.mhJoin(s, () => saved++), come = ids.slice(0, pals);
  assert.equal(C.mhNext(s), null); assert.equal(join(), null);   // 建つ前は来ない
  buy(s);
  come.forEach((id, i) => { assert.equal(C.mhNext(s), id); assert.equal(join(), id); assert.equal(saved, i + 1); s = clone(s); });
  assert.equal(join(), null); assert.equal(saved, come.length);
  assert.deepEqual(s.tochi.mh.pal, come);
  assert.equal(s.friend, ids[0]); assert.deepEqual(s.friends, ids);
  // 仲間が後から増えると、空いている分だけ来る
  s.friends.push('k200');
  assert.equal(join(), come.length < pals ? 'k200' : null);
}
{
  // 保存できたと分かるまで true を返さない。失敗の返事なら、また保存する。遅い返事は待つ。その間の2回目は引かない
  const quiet = console.error; console.error = () => {};
  const s = start(4000), list = [async () => false, () => Promise.reject(new Error('いっぱい')), () => { throw new Error('こわれた'); }, async () => undefined, () => new Promise(f => setTimeout(() => f(true), 60))];
  let n = 0, end = false; const disk = [];
  buy(s);
  const wait = C.mhKeep(() => { disk.push(clone(s.tochi.mh)); return list[n++](); }, () => true, 5).then(r => { end = true; return r; });
  for (let i = 0; i < 5; i++) { reject(s); await new Promise(f => setTimeout(f, 8)); }
  assert.equal(end, false); assert.equal(await wait, true); assert.equal(n, 5);
  disk.forEach(mh => assert.deepEqual(mh, { use: price, pal: [] }, 'どの保存も「払った、家がある」を一緒に書く'));
  assert.equal(C.bricks(s, used), used + 2500);
  // ほかの子の記録に替わったら、やめる
  let here = true, count = 0; const stop = C.mhKeep(async () => { count++; return false; }, () => here, 5);
  await new Promise(f => setTimeout(f, 12)); here = false; assert.equal(await stop, false); const last = count; await new Promise(f => setTimeout(f, 20)); assert.equal(count, last);
  console.error = quiet;
}
console.log('不足・ちょうど・二重・保存を待つ・再開・置いた分・旧版・brqと取り消し・仲間 OK');
}
{
  const K = require('../js/kawatta.js'), L = require('../data/kawatta.js');
  const last = L.reduce((a,b) => a > b.d ? a : b.d, '');
  for (const small of [true,false]) {
    const s = { small }, shown = [];
    L.forEach(x => { if (x.need) K.can[x.need] = () => true; });
    for (let i = 0; i < 22; i++) {
      const d = new Date(Date.parse(last) + i * 86400000).toISOString().slice(0, 10);
      K.due(L, s, d).forEach(x => { K.saw(s, x, d); if (x.id === 'monhouse') shown.push(i); });
    }
    assert.deepEqual(shown, [0,1]);
  }
}
console.log('お知らせ2日間 OK');

global.window = global;
require('../../game/gm3d_lib.js');
require('../tochi/view.js');
require('../tochi/monster_house.js');
global.Image = class {};
global.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {} }) }) };
const T = GM_THREE.THREE, scene = new T.Scene(), view = TochiView.make(T, new T.Scene(), true);
const canvas = { width: 720, height: 540, style: {}, addEventListener() {}, removeEventListener() {} };
// 描画回数はメッシュ数から推定せず、レンダラーが発行した drawElements を数える。
let id = 10, calls = [];
const gl = new Proxy({
  canvas, getExtension: () => null,
  getParameter(p) {
    if (p === gl.VERSION) return 'WebGL 2.0';
    if (p === gl.SCISSOR_BOX || p === gl.VIEWPORT) return [0, 0, 720, 540];
    return 16;
  },
  getContextAttributes: () => ({ alpha: true }), getShaderPrecisionFormat: () => ({ precision: 23 }),
  getProgramParameter: (o, p) => p === gl.LINK_STATUS, getShaderParameter: () => true,
  getShaderInfoLog: () => '', getProgramInfoLog: () => '', drawElements: (mode, count) => calls.push(count / 3)
}, { get: (o, k) => k in o ? o[k] : (o[k] = /^[A-Z_0-9]+$/.test(k) ? id++ : () => ({})) });
const renderer = new T.WebGLRenderer({ context: gl, canvas });
const cam = new T.PerspectiveCamera(55, 4/3, 0.1, 150), plaza = M.MONSTER_HOUSE;
assert.equal(M.BY[plaza.k], undefined);
assert.ok(plaza.x + plaza.size <= plaza.width && plaza.z + plaza.size <= plaza.depth);
const count = (house, ...more) => {
  const all = [house, ...more].filter(Boolean);
  scene.add(...all); calls = []; renderer.render(scene, cam); scene.remove(...all);
  const info = renderer.info.render;
  assert.equal(info.calls, calls.length);
  assert.equal(info.triangles, calls.reduce((a, b) => a + b, 0));
  return [info.triangles, info.calls];
};
cam.position.set(12, 13, 39); cam.lookAt(10, 6, 10);
{
  const g = view.monsterHouse(), bounds = new T.Box3().setFromObject(g), glass = g.children[2] || g.children[1];
  assert.deepEqual([bounds.min.x, bounds.max.x, bounds.min.y, bounds.max.y], [0, plaza.size, 0, plaza.height]);
  assert.ok(bounds.min.z >= 0 && bounds.max.z > 20 && bounds.max.z < 24, '正面の顔だけが手前へ出る');
  // 門は、顔の下を通って奥まで歩ける
  for (const [x, y] of [[9, 1.5], [11, 1.5], [10, 3]]) assert.equal(new T.Raycaster(new T.Vector3(x, y, 27), new T.Vector3(0, 0, -1), 0, 14).intersectObject(g).length, 0, '入口が通れる');
  // 顔は門の上。正面から見て一番手前にある
  for (const y of [5, 7, 9, 11]) { const hit = new T.Raycaster(new T.Vector3(10.1, y, 30), new T.Vector3(0, 0, -1)).intersectObject(g)[0]; assert.ok(hit && hit.point.z > 20 && hit.object !== glass, '顔が見える ' + y); }
  const down = (x, z) => new T.Raycaster(new T.Vector3(x, 20, z), new T.Vector3(0, -1, 0));
  const hits = [[8.5,4.4],[5.5,6.5],[14.5,7.5]].map(a => down(...a).intersectObject(g.children[0])[0]);
  assert.ok(hits[0].point.y > 0.5 && hits[0].point.y < 0.7, '寝床に枕がある');
  for (const hit of hits) for (const key of ['a','b','c']) assert.ok(hit.object.geometry.attributes.li.getY(hit.face[key]) > 0.65, '枕と左右の木の上まで夜の光が届く');
  for (const n of [0, 2, 5]) for (const day of [true, false]) {
    view.day(day);
    const friends = n ? TochiMonsterHouse.walkers(T, Array.from({length:n}, (_,i)=>i), () => ({})) : null;
    if (n) {
      friends.walk(1, cam, 1);
      const from = friends.geometry.attributes.position.array.slice();
      friends.walk(1.6, cam, 1, !day);
      assert.notDeepEqual(friends.geometry.attributes.position.array, from);
      const c = friends.geometry.attributes.color;
      for (let i = 0; i < c.count; i++) assert.ok(day ? c.getX(i) === 1 && c.getZ(i) === 1 : c.getX(i) > c.getY(i) && c.getY(i) > c.getZ(i));
      // 引っ越しは手前から歩いて来て、いつもの場所に着く
      const z = a => { friends.walk(1.6, cam, a); return friends.geometry.attributes.position.getZ(4*(n-1)); };
      assert.ok(z(0) > z(0.5) && z(0.5) > z(0.99) && Math.abs(z(0.999) - z(1)) < 0.1);
    }
    const [tri, draw] = count(g, friends);
    assert.equal(tri, g.tris + 2*n);
    assert.ok(tri <= 9000 && draw <= 6);
    const garden = view.monsterGarden(true), all = count(g, friends, garden);
    if (!n || n === 5) console.log('仲間' + n + '体', day ? '昼' : '夜', tri + '三角形', draw + '回', '広場込み', ...all);
    assert.ok(all[0] < 20000 && all[1] <= 8);
    garden.geometry.dispose(); if (friends) friends.free();
  }
  view.day(true);
  // 下から伸びる：0では何も無く、必ず増え、切り口より上は出ず、最後は全部そろう
  const show = view.monsterRise(g), ring = view.monsterRing();
  let before = -1;
  for (let y = 0; y <= plaza.height; y += 0.5) {
    show(y); ring.rise(y);
    const [tri, draw] = count(g, ring);
    assert.ok(tri >= before && draw <= 6); before = tri;
    g.children.forEach(m => { const p = m.geometry.attributes.position, ix = m.geometry.index, n = m.geometry.drawRange.count; for (let k = 0; k < n; k += 97) assert.ok(p.getY(ix.getX(k)) <= y + 0.02); });
  }
  assert.equal(count(g)[0], g.tris);
  ring.geometry.dispose(); view.unlot(g);
  const ghost = view.monsterGhost(), garden = view.monsterGarden(false), faint = count(ghost, garden);
  console.log('うすい完成図 広場込み', ...faint);
  assert.ok(faint[0] < 30000 && faint[1] <= 8);
  garden.geometry.dispose(); view.unlot(ghost);
}
// JSDOM=… node asobu/test/monster_house.js で、払う前の確かめ・連打・中断・とばす・動かさない設定も確かめる。
async function screen() {
  const { JSDOM } = require(process.env.JSDOM);
  const dom = new JSDOM('<div class="tc"></div>');
  global.document = dom.window.document;
  dom.window.HTMLCanvasElement.prototype.getContext = () => ({ drawImage() {} });
  view.day(true);
  global.Image = dom.window.Image;
  const el = document.querySelector('.tc'), voices = [], seen = {}, snd = [];
  global.Yomi = { ok: () => true, say: text => voices.push(text) };
  Object.defineProperties(el, { clientWidth: {value: 360}, clientHeight: {value: 640} });
  let s, closed = 0, saved = 0, board, still = false, gathered = 0, disk = async () => true, held = null;
  const friends = ['k013','k027','k032','k109','k152'], save = () => saved++;
  function open() {
    board = TochiMonsterHouse.open({
      T, el, renderer, view, still, icons: new Proxy({}, { get: () => '<svg></svg>' }), rule: rules.machi.monster_house,
      model: { read: () => s.tochi.mh, next: () => C.mhNext(s), join: () => C.mhJoin(s, save), wait: () => held, art: () => ({idle:'pal',joy:'joy'}) },
      seen, learned: k => seen['dk_' + k] = 1, snd: k => snd.push(k), left: () => C.bricks(s, used) - used,
      block: () => document.createElement('canvas'), leave: () => closed++,
      buy: () => { if (!C.mhBuy(s, used)) return null; return held = C.mhKeep(() => { save(); return disk(); }, () => true, 30).then(ok => { held = null; return ok; }); }, gather: async () => { gathered++; C.hako(s, 8); }
    });
  }
  const button = k => el.querySelector('[data-mh=' + k + ']'), root = () => el.querySelector('.tc-mh');
  const frame = n => { while (n-- > 0) board.step(0.05); }, wait = ms => new Promise(f => setTimeout(f, ms));
  const left = () => C.bricks(s, used) - used, tick = () => wait(5);
  function child(n, ids) { s = start(n); s.friends = (ids || friends).slice(); saved = 0; if (root()) board.close(); open(); }
  // 足りない子
  child(1490);
  assert.equal(root().dataset.state, 'short');
  assert.ok(button('build').hidden && !button('gather').hidden);
  assert.match(voices.at(-1), /あと 10こ/);
  await button('gather').onclick();
  assert.equal(root().dataset.state, 'short'); assert.match(el.querySelector('.tc-mh-left').textContent, /あと 2こ/);
  button('build').click();
  assert.ok(el.querySelector('.tc-mh-pay').hidden);
  await button('gather').onclick();
  assert.equal(root().dataset.state, 'ready'); assert.equal(gathered, 2); assert.equal(saved, 0);
  // たしかめの窓：出てすぐは押せない。「まだ」と「まち」では何も引かない
  button('build').click();
  assert.match(el.querySelector('.tc-mh-pay').textContent, /1500こ.*1506 → 6こ/);
  assert.ok(button('yes').disabled);
  button('yes').click(); button('yes').onclick();
  assert.equal(saved, 0);
  button('no').click(); assert.ok(el.querySelector('.tc-mh-pay').hidden);
  button('build').click(); button('back').click();
  assert.ok(root() && closed === 0 && el.querySelector('.tc-mh-pay').hidden); assert.equal(left(), 1506);
  // 「まだ」で閉じて すぐ開き直しても、毎回0.9秒 待つ（前の待ちが残らない）
  button('build').click(); await wait(600); button('no').click(); button('build').click(); await wait(450);
  assert.ok(button('yes').disabled, '開き直して0.45秒では払えない');
  button('yes').click(); button('yes').onclick(); await tick(); assert.deepEqual([saved, left()], [0, 1506]);
  await wait(550); assert.equal(button('yes').disabled, false); button('no').click();
  // 保存の返事が遅い：0.6秒で待つ画面。何も決めつけず、押しても何も起きず、町へは戻れて、また来ても続く。返事が来たら建て始める
  let reply; const quiet = console.error; console.error = () => {};
  const unsure = () => {
    assert.equal(root().dataset.state, 'wait'); assert.equal(el.querySelector('.tc-mh-stock strong').textContent, '…');
    assert.ok(!/へって|もういちど|たてられる|かんせい/.test(el.querySelector('.tc-mh-foot').textContent)); assert.match(voices.at(-1), /じゅんび/);
    assert.ok(button('build').hidden && button('gather').hidden && button('inside').hidden && el.querySelector('.tc-mh-pay').hidden);
  };
  disk = () => new Promise(f => reply = f);
  button('build').click(); await wait(950); button('yes').click(); await tick();
  assert.ok(button('no').disabled && button('yes').disabled); button('back').click(); button('no').click(); button('yes').onclick(); assert.equal(closed, 0);
  await wait(650); unsure(); frame(40); unsure();
  for (let i = 0; i < 5; i++) ['yes','build','gather','no'].forEach(k => button(k).onclick());
  await tick(); unsure(); assert.deepEqual([saved, gathered], [1, 2]);
  button('back').click(); assert.equal(closed, 1); assert.equal(el.childElementCount, 0); open(); unsure();
  reply(true); await tick(); assert.equal(root().dataset.state, 'grow'); frame(140);
  assert.deepEqual([root().dataset.state, left()], ['done', 6]); closed = 0;
  // 失敗の返事が続いても待つ画面のまま。保存できたら建つ
  child(1506); disk = () => Promise.reject(new Error('だめ')); button('build').click(); await wait(950); button('yes').click(); await wait(700); unsure();
  assert.ok(saved > 3); disk = async () => true; await wait(50); assert.equal(root().dataset.state, 'grow');
  console.error = quiet; child(1506);
  // 払う。連打しても1回だけ
  button('build').click(); await wait(950);
  button('yes').click(); button('yes').click(); button('yes').onclick(); button('build').click(); await tick();
  assert.deepEqual([saved, left(), root().dataset.state], [1, 6, 'grow']);
  frame(20);
  assert.ok(el.querySelectorAll('.tc-mh-bit').length > 2);
  assert.ok(+el.querySelector('.tc-mh-stock strong').textContent > 6);
  // 途中で閉じる → 開くと建っている → 仲間が1体ずつ
  board.close(); assert.equal(el.childElementCount, 0);
  s = clone(s); open();
  assert.deepEqual([root().dataset.state, root().dataset.pals, left(), saved], ['done', '0', 6, 1]);
  let most = 0;
  for (let i = 0; i < 500; i++) { frame(1); const n = +root().dataset.pals; assert.ok(n === most || n === most + 1); most = n; }
  assert.deepEqual([most, saved], [5, 6]); assert.deepEqual(s.tochi.mh.pal, friends);
  assert.ok(button('build').hidden && button('gather').hidden);
  button('inside').click(); frame(30);
  assert.ok(el.querySelector('.tc-mh-sign').hidden);
  button('day').click(); assert.equal(view.isDay, false);
  button('back').click(); assert.equal(view.isDay, true);
  assert.equal(el.childElementCount, 0); assert.equal(closed, 1);
  // 引っ越しの途中で閉じても、残りは次に開いた時に来る
  child(1500, friends.slice(0, 3)); button('build').click(); await wait(950); button('yes').click(); await tick();
  button('skip').click(); button('skip').click();
  assert.equal(root().dataset.state, 'done'); assert.equal(el.querySelectorAll('.tc-mh-bit').length, 0);
  frame(50); assert.equal(s.tochi.mh.pal.length, 1);
  board.close(); s = clone(s); open(); frame(300);
  assert.deepEqual([s.tochi.mh.pal.length, left(), saved], [3, 0, 4]);
  // 動かさない設定：すぐ完成し、仲間も はじめからいる。案内の字と音は同じに出る
  still = true; snd.length = 0;
  child(1700); assert.ok(root().classList.contains('still')); button('build').click(); await wait(950); button('yes').click(); await tick();
  assert.deepEqual([root().dataset.state, root().dataset.pals, left()], ['done', '5', 200]);
  assert.match(el.querySelector('.tc-mh-tip').textContent, /かんせい/); assert.ok(snd.includes('win'));
  assert.equal(el.querySelectorAll('.tc-mh-bit').length, 0);
  board.close(); still = false;
  // 仲間がまだ いない子
  child(1500, []); button('build').click(); await wait(950); button('yes').click(); await tick(); button('skip').click(); frame(120);
  assert.deepEqual([root().dataset.state, root().dataset.pals], ['done', '0']);
  board.close();
  dom.window.close();
  console.log('足りない・確かめの窓・連打・途中で閉じる・とばす・引っ越し・動かさない設定・中・夜 OK');
}
(async () => {
  await money();
  if (process.env.JSDOM) await screen();
  view.free(); renderer.dispose();
  console.log('OK');
})().catch(e => { console.error(e); process.exitCode = 1; });
