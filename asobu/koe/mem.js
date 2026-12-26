// iPhone・iPad の Safari は、「最大4GBまで広がる共有メモリ」を頼むと Out of memory で断る（WebKit bug 255103）。
// onnxruntime-web はいつも最大（65536ページ＝4GB）を頼むので、先に小さくしておく。この聞き取りで使うのは約180MB。worker.js のいちばん先に読む
const M = WebAssembly.Memory, STEPS = [8192, 6144, 4096];   // 512MB → 384MB → 256MB（1ページ＝64KB）
function Memory(d) {
  if (!d || !d.shared || !(d.maximum > STEPS[0])) return new M(d);
  let e; for (const maximum of STEPS) try { const m = new M({ ...d, maximum }); self.koeMax = maximum / 16; return m; } catch (x) { e = x; }
  throw e;
}
Memory.prototype = M.prototype;   // instanceof が前と同じに働くように
WebAssembly.Memory = Memory;
