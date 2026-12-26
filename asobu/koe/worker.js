// 声を文字にする係。画面が固まらないよう別の流れで動く。部品（約87MB）は BASE から読むだけで、声はどこへも送らない
import './mem.js?v=3';
import * as ort from './ort/ort.wasm.bundle.min.mjs';
const BASE = 'https://raw.githubusercontent.com/s-inoue0326/qa/22672e151d4a47d3be5dce779cdd201d5748ddeb/';   // 枝 claude/yomu-model のコミット。中身が変わらないよう固定
const FILES = [['ort-wasm-simd-threaded.wasm', 14848852], ['encoder_model.ort', 13238184], ['decoder_model_merged.ort', 58327272], ['tokens.txt', 549350]];
const TOTAL = FILES.reduce((a, f) => a + f[1], 0), CACHE = 'kids-koe-v1';
let enc, dec, tok, got = 0;

// 1つ読む。端末に取ってあればそれを使う。とちゅうで切れた物は使わない
async function get(name, size) {
  const url = BASE + name; let c = null; try { c = await caches.open(CACHE); const h = await c.match(url); if (h) { const b = await h.arrayBuffer(); if (b.byteLength === size) { got += size; tell(); return b; } await c.delete(url); } } catch (e) {}
  const r = await fetch(url).catch(() => { throw new Error('通信できませんでした'); }); if (!r.ok) throw new Error('読み込み ' + r.status);
  const out = new Uint8Array(size), rd = r.body.getReader(); let p = 0;
  for (;;) { const { done, value } = await rd.read().catch(() => { throw new Error('通信がとちゅうで切れました'); }); if (done) break; if (p + value.length > size) throw new Error('大きさが違う ' + name); out.set(value, p); p += value.length; got += value.length; tell(); }
  if (p !== size) throw new Error('とちゅうで切れた ' + name);
  try { if (c) await c.put(url, new Response(out)); } catch (e) {}   // 取っておけなくても、今回は動く
  return out.buffer;
}
let last = -1; function tell() { const v = Math.floor(got / TOTAL * 100); if (v !== last) { last = v; postMessage({ t: 'load', v }); } }

async function load() {
  const t0 = performance.now(); ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = await get(...FILES[0]);
  const o = { executionProviders: ['wasm'] };
  enc = await ort.InferenceSession.create(new Uint8Array(await get(...FILES[1])), o);
  dec = await ort.InferenceSession.create(new Uint8Array(await get(...FILES[2])), o);
  tok = new TextDecoder().decode(await get(...FILES[3])).split('\n').map(l => l.split('\t')[0].split(' ')[0]);
  await hear(new Float32Array(16000));   // 1回から動かして、本番の1回目を遅くしない
  postMessage({ t: 'ready', ms: Math.round(performance.now() - t0) });
}
const ints = (a, s) => new ort.Tensor('int64', BigInt64Array.from(a, BigInt), s);
function text(ids) {   // 語のかけらは base64 の UTF-8
  const b = []; ids.forEach(i => { try { for (const c of atob(tok[i])) b.push(c.charCodeAt(0)); } catch (e) {} });
  return new TextDecoder().decode(new Uint8Array(b)).replace(/▁/g, '').trim();
}
async function hear(x) {
  const n = x.length, h = (await enc.run({ input_values: new ort.Tensor('float32', x, [1, n]), attention_mask: ints(new Array(n).fill(1), [1, n]) })).last_hidden_state, mask = ints(new Array(n).fill(1), [1, n]);   // 音の長さのまま渡す（中で384こに1つへ間引かれる。短くして渡すと、約9秒より長い声で止まる）
  const past = {}; dec.inputMetadata.forEach(m => { if (m.name.startsWith('past')) past[m.name] = new ort.Tensor('float32', new Float32Array(0), [1, m.shape[1], 0, m.shape[3]]); });
  const max = Math.min(160, Math.ceil(n / 16000 * 13) + 10), out = []; let id = 1;
  for (let k = 0; k < max; k++) {
    const r = await dec.run({ encoder_attention_mask: mask, encoder_hidden_states: h, input_ids: ints([id], [1, 1]), use_cache_branch: new ort.Tensor('bool', [k > 0], [1]), ...past });
    const l = r.logits.data; id = 0; for (let i = 1; i < l.length; i++) if (l[i] > l[id]) id = i;
    if (id === 2) break; out.push(id); for (const q in past) if (k === 0 || q.includes('.decoder.')) past[q] = r[q.replace('past_key_values', 'present')];
  }
  return text(out);
}
onmessage = async e => {
  try { if (e.data.t === 'load') await load(); else postMessage({ t: 'text', id: e.data.id, text: await hear(e.data.x) }); }
  catch (x) { postMessage({ t: 'err', at: e.data.t, m: String(x && x.message || x).slice(0, 160) }); }
};
