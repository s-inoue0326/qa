// node asobu/test/monster_house.js
// 看板の正解は本編の C.solved、立体は同梱の Three.js。描画先の WebGL だけ代用する。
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
function answer(s, k, extra) {
  const ticket = C.mhTicket(s);
  C.solved(s, Object.assign({ step: 1, k, right: true }, extra), day);
  let saved;
  const result = C.mhAnswer(s, ticket, used, () => {
    assert.equal(saved, undefined);
    saved = clone(s.tochi.mh);
  });
  if (result) assert.deepEqual(saved, s.tochi.mh);
  else assert.equal(saved, undefined);
  return result;
}
function reject(s, ticket) {
  const before = clone(s.tochi);
  assert.equal(C.mhAnswer(s, ticket, used, () => assert.fail('二重保存')), null);
  assert.deepEqual(s.tochi, before);
}
{
  let s = start(1800);
  const before = clone(s.tochi);
  reject(s, C.mhTicket(s));
  assert.equal(answer(s, 'miss', { right: false }), null);
  assert.equal(answer(s, 'quit', { quit: true }), null);
  assert.equal(answer(s, 'again', { same: true }), null);
  assert.equal(s.tochi.mh, undefined);
  for (let q = 1; q <= 125; q++) {
    const ticket = C.mhTicket(s);
    const result = answer(s, 'm' + q);
    assert.deepEqual(result, { take: 12, dan: Math.floor(q / 25), q });
    assert.equal(s.tochi.mh.use, 12 * q);
    assert.equal(C.bricks(s, used), used + 1800 - 12 * q);
    reject(s, ticket);
    if (q === 1) assert.equal(answer(s, 'm1'), null);
    if (q % 7 === 0 || q % 25 === 0) {
      s = clone(s);
      reject(s, ticket);
      reject(s, 1);
    }
  }
  assert.equal(C.mhTicket(s), null);
  assert.equal(answer(s, 'over'), null);
  reject(s, s.machiOk);
  assert.equal(C.bricks(s, used), used + 300);
  const { mh, ...rest } = s.tochi;
  assert.deepEqual([mh.q, mh.use, mh.dan], [125, 1500, 5]);
  assert.deepEqual(rest, before);
  assert.deepEqual(s.zai, { kin: 3 });
}
{
  let s = start(17);
  assert.equal(answer(s, 'a').take, 12);
  assert.equal(answer(s, 'b').take, 5);
  assert.equal(answer(s, 'c').take, 0);
  assert.equal(C.bricks(s, used), used);
  s = clone(s);
  C.hako(s, 15);
  assert.equal(C.bricks(s, used), used + 15);
  assert.equal(answer(s, 'd').take, 12);
  assert.equal(C.bricks(s, used), used + 3);
  assert.deepEqual([s.tochi.mh.use, s.tochi.mh.q], [29, 4]);
  // 別の看板・家での正解には温室の払いを付けない。
  const old = clone(s.tochi.mh);
  C.solved(s, { right: true, k: 'ie' }, day);
  reject(s, old.last);
  assert.equal(C.bricks(s, used), used + 3);
  C.ieNow = () => 'ie';
  C.solved(s, { right: true, k: 'ie' }, day);
  assert.equal(C.bricks(s, used), used + 3 + rules.zai.brick.per);
  assert.deepEqual(s.tochi.mh, old);
  C.ieNow = () => 'machi';
  assert.equal(answer(s, 'd', { small: true }).take, 11);
}
{
  const s = start(0);
  for (let q = 1; q <= 125; q++) assert.equal(answer(s, 'zero' + q).take, 0);
  assert.deepEqual([s.tochi.mh.dan, s.tochi.mh.use], [5, 0]);
  C.hako(s, 100);
  assert.equal(C.bricks(s, used), used + 100);
  const fresh = C.newSave(5);
  assert.equal(answer(fresh, 'first').take, 12);
  assert.equal(C.bricks(fresh, used), used + rules.zai.brick.start - 12);
  const old = start(150);
  delete old.tochi.br.v;
  assert.equal(C.bricks(old, used), used + rules.zai.brick.start);
  assert.equal(answer(old, 'old').take, 12);
  assert.equal(old.tochi.br.b, used + rules.zai.brick.start);
}
{
  // 旧版の家で保存し直す。m2 の更新や旧版の総数表示から mh に書き戻さない。
  const mod = { exports: {} };
  const source = require('node:child_process').execFileSync('git', ['show', '216844fa:asobu/js/core.js'], { cwd: __dirname, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  require('node:vm').runInNewContext(source, { module: mod, require: require('node:module').createRequire(require.resolve('../js/core.js')) });
  const prev = mod.exports.make(...args);
  let s = start(50);
  answer(s, 'old');
  const mh = clone(s.tochi.mh);
  s = clone(s);
  assert.equal(prev.bricks(s, used), used + 50);
  prev.hako(s, 3);
  s.tochi = Object.assign(s.tochi, { m2: M.make(s.tochi.m2, 0, 2).d });
  s = clone(s);
  assert.deepEqual(s.tochi.mh, mh);
  assert.equal(C.bricks(s, used), used + 41);
  assert.equal(C.bricks(s, used + 49), used + 49);
  reject(s, mh.last);
  // 245で遠隔の減算を済ませた記録に、新版で温室を建て始める場合。
  s = start(4000);
  s.friends = ['p1']; s.friend = 'p1';
  assert.equal(remote.apply(s, 'prior1', { friend: 'q325' }, { C: prev }).ok, 1);
  assert.equal(prev.bricks(s, used), used + 3250);
  s = clone(s);
  assert.equal(answer(s, 'first').take, 12);
  assert.equal(s.tochi.brq.n, 750);
  assert.equal(C.bricks(s, used), used + 3238);
  assert.equal(remote.apply(s, 'prior2', { undo: 'prior1' }, { C }).ok, 1);
  assert.equal(C.bricks(clone(s), used), used + 3988);
}
{
  // 4,000個のうち300個は温室に支払い済み。3,250個まで減らす依頼で引くのは450個だけ。
  let town = start(4000);
  town.friends = ['p1']; town.friend = 'p1';
  for (let i = 0; i < 25; i++) answer(town, 'pay' + i);
  assert.equal(C.bricks(town, used), used + 3700);
  assert.equal(remote.apply(town, 'house1', { friend: 'q325' }, { C }).ok, 1);
  for (let i = 0; i < 3; i++) {
    town = clone(town);
    assert.equal(C.bricks(town, used), used + 3250);
    assert.deepEqual(town.tochi.brq, { id: 'house1', to: 3250, b: used + 4000, n: 450 });
    assert.equal(town.tochi.br.b, used + 3550);
    assert.equal(town.tochi.mh.use, 300);
    reject(town, town.machiOk);
  }
  C.hako(town, 20);
  assert.equal(C.bricks(town, used), used + 3270);
  assert.equal(answer(town, 'next').take, 12);
  assert.equal(C.bricks(town, used), used + 3258);
  assert.equal(town.tochi.brq.n, 450);
  town = clone(town);
  assert.equal(remote.apply(town, 'house2', { undo: 'house1' }, { C }).ok, 1);
  town = clone(town);
  assert.equal(remote.apply(town, 'house2', { undo: 'house1' }, { C }).again, 1);
  assert.equal(town.tochi.brq, undefined);
  assert.equal(town.tochi.br.b, used + 4000);
  assert.equal(town.tochi.mh.use, 312);
  assert.equal(C.bricks(town, used), used + 3708);
  for (const left of [58, 18]) {
    let s = start(left);
    s.friends = ['p1']; s.friend = 'p1';
    answer(s, 'a');
    assert.equal(remote.apply(s, 'qqqqq1', { friend: 'q2' }, { C }).ok, 1);
    const cut = Math.max(0, left - 12 - 20);
    assert.equal(C.bricks(s, used), used + left - 12 - cut);
    assert.equal(s.tochi.brq.n, cut);
    assert.equal(s.tochi.brq.b, used + left);
    s = clone(s);
    assert.equal(remote.apply(s, 'qqqqq1', { friend: 'q2' }, { C }).again, 1);
    const take = answer(s, 'b').take;
    assert.equal(take, Math.min(12, left - 12));
    assert.equal(C.bricks(s, used), used + left - 12 - cut - take);
    C.hako(s, 13);
    assert.equal(remote.apply(s, 'qqqqq2', { undo: 'qqqqq1' }, { C }).ok, 1);
    assert.equal(C.bricks(s, used), used + left - 12 - take + 13);
    assert.equal(s.tochi.mh.use, 12 + take);
  }
}
for (const ids of [[], ['p1','k027'], ['p1','k013','k032','k027','k109','k152']]) {
  let s = start(1510);
  s.friends = ids.slice(); s.friend = ids[0];
  for (let i = 1; i <= 125; i++) {
    const r = answer(s, 'pal' + i);
    assert.equal(r.join, i % 25 ? undefined : ids[i / 25 - 1]);
    assert.equal(s.tochi.mh.stack, (i % 25) * 12);
    assert.deepEqual(s.tochi.mh.pal, ids.slice(0, Math.floor(i / 25)));
    if (!(i % 25)) s = clone(s);
  }
  assert.equal(s.friend, ids[0]);
  assert.deepEqual(s.friends, ids);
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
console.log('正解・不足・再開・重複・上限・旧版・brqと取り消し・仲間・お知らせ2日間 OK');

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
for (const n of [1, 2, 3, 4, 5]) {
  const g = view.monsterHouse(n), bounds = new T.Box3().setFromObject(g);
  assert.deepEqual(bounds.getSize(new T.Vector3()).toArray(), [2*plaza.radii[n], [0,8,9,10,10.5,14][n], 2*plaza.radii[n]]);
  scene.add(g);
  const ray = new T.Raycaster(new T.Vector3(10, 1.5, 25), new T.Vector3(0, 0, -1), 0, 14);
  assert.equal(ray.intersectObject(g).length, 0, '入口が通れる');
  const down = (x,z) => new T.Raycaster(new T.Vector3(x,20,z), new T.Vector3(0,-1,0));
  const roof = down(10.7,10.2).intersectObject(g)[0];
  assert.equal(roof.point.y, bounds.max.y, '天窓は先まで平ら');
  const bed = down(n <= 2 ? 9.5 : 8.5, n <= 2 ? 8.4 : 4.4).intersectObject(g.children[0])[0];
  assert.ok(bed && bed.point.y > 0.5 && bed.point.y < 0.7, '最初から寝床に枕がある');
  const half = n === 1 ? 2 : n === 5 ? 4 : 3;
  const frame = g.children[1].geometry.attributes.position;
  for (const side of [-1,1]) {
    let ear = 0;
    for (let i = 0; i < frame.count; i++) {
      if (frame.getZ(i) > bounds.max.z - 1 && (frame.getX(i)-10)*side > half*1.15) ear = Math.max(ear,frame.getY(i));
    }
    assert.ok(ear > (n === 5 ? 10 : 6.8), '入口の左右に耳がある');
  }
  if (n === 5) {
    for (const hit of [bed, down(5.5,6.5).intersectObject(g.children[0])[0], down(14.5,7.5).intersectObject(g.children[0])[0]]) {
      const light = hit.object.geometry.attributes.li;
      for (const key of ['a','b','c']) assert.ok(light.getY(hit.face[key]) > 0.65, '枕と左右の木の上まで夜の光が届く');
    }
  }
  const friends = TochiMonsterHouse.walkers(T, Array.from({length:n}, (_,i)=>i), () => ({}));
  scene.add(friends);
  friends.walk(1,cam,n,1);
  const from = friends.geometry.attributes.position.array.slice();
  friends.walk(1.6,cam,n,1);
  assert.notDeepEqual(friends.geometry.attributes.position.array, from);
  for (const day of [true, false]) {
    view.day(day);
    friends.walk(1.6,cam,n,1,!day);
    const colors = friends.geometry.attributes.color;
    assert.ok(friends.material.vertexColors);
    for (let i = 0; i < colors.count; i++) {
      if (!day && n === 5) assert.ok(colors.getX(i) > colors.getY(i) && colors.getY(i) > colors.getZ(i));
      else assert.deepEqual([colors.getX(i),colors.getY(i),colors.getZ(i)], [1,1,1]);
    }
    cam.position.set(12, 13, 39);
    cam.lookAt(10, 6, 10);
    calls = [];
    renderer.render(scene, cam);
    const info = renderer.info.render;
    assert.equal(info.calls, calls.length);
    assert.equal(info.triangles, calls.reduce((a, b) => a + b, 0));
    assert.equal(info.triangles, g.tris + 2*n);
    assert.ok(info.triangles <= 6000 && info.calls <= 6);
    console.log(n + '段目', day ? '昼' : '夜', info.triangles + '三角形', info.calls + '回', calls);
  }
  friends.walk(1.6,cam,n,1,false);
  assert.ok(friends.geometry.attributes.color.array.every(c => c === 1), '昼の色に戻る');
  if (n < 5) {
    const pile = view.monsterStack(n, 300);
    scene.add(pile);
    renderer.render(scene,cam);
    assert.ok(renderer.info.render.triangles <= 6000 && renderer.info.render.calls <= 6);
    scene.remove(pile); pile.geometry.dispose();
  }
  const garden = view.monsterGarden(n);
  scene.add(garden);
  renderer.render(scene,cam);
  console.log('広場込み', renderer.info.render.triangles, renderer.info.render.calls);
  assert.ok(renderer.info.render.triangles < 18000);
  scene.remove(garden, friends); garden.geometry.dispose(); friends.free();
  view.unlot(g);
}
// 1段目ができるまでの壁：1問ごとに必ず高く（広く）なり、面は全部 表を向く。手元が無くても葉のブロックで育つ。
{
  const size = m => { const b = new T.Box3().setFromObject(m); return b.max.y; };
  let before = 0;
  for (let q = 1; q <= 25; q++) {
    const wall = view.monsterStack(0, 12*q, 12*q), p = wall.geometry.attributes.position, ix = wall.geometry.index;
    assert.ok(ix.count/3 > before, '1問ごとに増える');
    before = ix.count/3;
    for (let k = 0; k < ix.count; k += 3) {
      const [a,b,c] = [0,1,2].map(j => new T.Vector3().fromBufferAttribute(p, ix.getX(k+j)));
      const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), at = a.clone().add(b).add(c).divideScalar(3);
      assert.ok(n.y > -0.01, '下向きの面は作らない');
      if (n.y > 0.5) continue;
      const near = new T.Vector3(10 + Math.max(-2, Math.min(2, at.x-10)), 0, 10 + Math.max(-2, Math.min(2, at.z-10)));
      const d = at.clone().setY(0).sub(near), out = n.dot(d.clone().normalize());
      if (Math.abs(out) > 0.5) assert.equal(out > 0, d.length() > 2.55, '外の面は外、内の面は内を向く');
    }
    const none = view.monsterStack(0, 0, 12*q);
    assert.equal(size(none), size(wall), '手元が無くても同じ高さまで育つ');
    if (q === 25) assert.ok(Math.abs(size(wall) - 4) < 0.01, 'ドームの壁と同じ高さ');
    scene.add(wall);
    const garden = view.monsterGarden(0);
    scene.add(garden);
    view.day(true);
    renderer.render(scene, cam);
    assert.ok(renderer.info.render.calls <= 2 && renderer.info.render.triangles < 4500);
    if (q === 24) console.log('1段目の24問目 広場込み', renderer.info.render.triangles, renderer.info.render.calls);
    scene.remove(wall, garden); [wall, none, garden].forEach(m => m.geometry.dispose());
  }
  for (let i = 0; i < 300; i++) {
    const [x,y,z] = view.monsterBlock(0, i);
    assert.ok(Math.max(Math.abs(x-10), Math.abs(z-10)) < 5 && y > 0.26 && y < 4, '飛ぶ先は壁の中');
  }
}
// JSDOM=… node asobu/test/monster_house.js で、連打・中断・演出・再入場も確かめる。
async function screen() {
  const { JSDOM } = require(process.env.JSDOM);
  const dom = new JSDOM('<div class="tc"></div>');
  global.document = dom.window.document;
  dom.window.HTMLCanvasElement.prototype.getContext = () => ({ drawImage() {} });
  view.day(true);
  global.Image = dom.window.Image;
  const el = document.querySelector('.tc'), voices = [], seen = {};
  global.Yomi = { ok: () => true, say: text => voices.push(text) };
  Object.defineProperties(el, { clientWidth: {value: 360}, clientHeight: {value: 640} });
  let s = start(1700), q, closed = 0, saved = 0, board;
  s.friends = ['k013','k027','k032','k109','k152'];
  function open() {
    board = TochiMonsterHouse.open({
      T, el, renderer, view, icons: new Proxy({}, { get: () => '<svg></svg>' }), rule: rules.machi.monster_house,
      model: { read: () => s.tochi.mh, ticket: () => C.mhTicket(s), art: () => ({idle:'pal',joy:'joy'}) },
      seen, learned: k => seen['dk_' + k] = 1, snd() {}, left: () => C.bricks(s, used) - used,
      block: () => document.createElement('canvas'), leave: () => closed++,
      credit: t => C.mhAnswer(s,t,used,() => saved++),
      toi: b => new Promise(done => { assert.ok(b.machi); q = { b, done }; })
    });
  }
  const button = k => el.querySelector('[data-mh=' + k + ']');
  function frame(n) { while (n-- > 0) board.step(0.05); }
  open();
  button('back').click(); open();
  assert.equal(voices.length,2);
  const skipped = button('solve').onclick();
  q.done(null); await skipped; q.b.credit();
  assert.equal(saved,0);
  for (let i = 1; i <= 125; i++) {
    const action = button('solve').onclick(), first = q;
    button('solve').click(); button('back').click();
    assert.equal(q,first); assert.equal(closed,1);
    C.solved(s,{right:true, k:'ui'+i},day);
    q.b.credit(); q.b.credit(); q.done({ok:true}); await action;
    assert.equal(saved,i);
    if (i === 3) {
      board.close(); s = clone(s); open(); q.b.credit();
      assert.equal(s.tochi.mh.stack,36);
      assert.equal(el.querySelectorAll('.tc-mh-bit').length,0);
      continue;
    }
    assert.equal(el.querySelectorAll('.tc-mh-bit').length,12);
    frame(33);
    assert.equal(el.querySelectorAll('.tc-mh-bit').length,0);
    if (!(i%25)) {
      assert.ok(el.querySelector('[data-arrival]'));
      frame(40);
      assert.equal(s.tochi.mh.pal.length,i/25);
    }
    assert.equal(button('solve').disabled,false);
  }
  assert.ok(button('solve').hidden);
  button('inside').click(); frame(30);
  assert.ok(el.querySelector('.tc-mh-sign').hidden);
  button('day').click(); assert.equal(view.isDay,false);
  button('back').click(); assert.equal(view.isDay,true);
  assert.equal(el.childElementCount,0);
  assert.equal(closed,2);
  dom.window.close();
  console.log('広場の操作・連打・中断と再入場・125問・引っ越し・中・夜 OK');
}
(async () => {
  if (process.env.JSDOM) await screen();
  view.free(); renderer.dispose();
  console.log('OK');
})().catch(e => { console.error(e); process.exitCode = 1; });
