// 大人の「お試し」（2027-01-01、本人「子供のアカウントでテストフライト出来る様に、親のリモコンから入って保存されないように」）。asobu/tameshi.html の枠の中で開いた時だけ働く。ふだんは何もしない
// ・asobu/ の、記録を使うページ全部で、いちばん先に読む（外すと本物の記録に書いてしまう。test/tameshi.js が、読んでいないページを見つける）
// ・記録の入れ物を、お試し用に付けかえる：indexedDB は名前の頭に oyatm_ を付けた別の物、localStorage・sessionStorage は このタブだけの控え。始めの中身は tameshi.html が入れる
// ・外へは何も送らない：中継への送信（控え・様子・たまご・写真・「！」の報告）も、合図の受け取りも、2台をつなぐ対戦も、共有も止める。同じ場所のファイルを読むだけ
// ・夜の終わり（yoru.js）は働かない（PianoTameshi）
(function (root) {
  'use strict';
  var PRE = 'oyatm_', w = root, hit = false;
  try { while (w !== w.parent) { w = w.parent; if (/\/asobu\/tameshi\.html$/.test(w.location.pathname)) { hit = true; break; } } } catch (e) {}
  if (!hit) return;
  function stop(t) { try { root.stop(); } catch (e) {} root.location.replace('about:blank'); throw new Error('お試しを始められません ' + t); }   // 付けかえられない時は、開かない（本物に書かないため）
  // 開けるのは asobu/ の中だけ。控え・成長・リモコンなど、本物の記録を使うページは、始まる前に止める（そのページも、このファイルをいちばん先に読む）
  if (!/\/asobu\//.test(root.location.pathname)) stop('ここは開けません');
  var real = root.sessionStorage;
  function box(pre) {
    function keys() { var l = [], i, k; for (i = 0; i < real.length; i++) { k = real.key(i); if (k.indexOf(pre) === 0) l.push(k.slice(pre.length)); } return l; }
    var api = {
      getItem: function (k) { return real.getItem(pre + k); }, setItem: function (k, v) { real.setItem(pre + k, String(v)); }, removeItem: function (k) { real.removeItem(pre + k); },
      clear: function () { keys().forEach(api.removeItem); }, key: function (i) { var l = keys(); return i < l.length ? l[i] : null; }
    };
    return new Proxy({}, {
      get: function (_, k) { if (typeof k !== 'string') return undefined; if (k === 'length') return keys().length; if (Object.prototype.hasOwnProperty.call(api, k)) return api[k]; var v = api.getItem(k); return v === null ? undefined : v; },
      set: function (_, k, v) { api.setItem(k, v); return true; }, deleteProperty: function (_, k) { api.removeItem(k); return true; },
      has: function (_, k) { return k in api || api.getItem(k) !== null; }, ownKeys: keys,
      getOwnPropertyDescriptor: function (_, k) { var v = typeof k === 'string' ? api.getItem(k) : null; return v === null ? undefined : { value: v, writable: true, enumerable: true, configurable: true }; }
    });
  }
  var L = box(PRE + 'L_'), S = box(PRE + 'S_');
  try {
    Object.defineProperty(root, 'localStorage', { configurable: true, get: function () { return L; } }); Object.defineProperty(root, 'sessionStorage', { configurable: true, get: function () { return S; } });
    var F = root.IDBFactory.prototype, op = F.open, del = F.deleteDatabase;
    F.open = function (n, v) { return v === undefined ? op.call(this, PRE + n) : op.call(this, PRE + n, v); }; F.deleteDatabase = function (n) { return del.call(this, PRE + n); };
  } catch (e) { stop(e); }
  if (root.localStorage !== L || root.sessionStorage !== S || root.indexedDB.open === op) stop('記録');
  function own(u) { try { return new URL(u, root.location.href).origin === root.location.origin; } catch (e) { return false; } }
  var ft = root.fetch; root.fetch = function (u, o) {
    var r = typeof u === 'object' && u && 'url' in u ? u : null, m = String(o && o.method || r && r.method || 'GET').toUpperCase();
    return (m === 'GET' || m === 'HEAD') && own(r ? r.url : u) ? ft.call(root, u, o) : Promise.reject(new TypeError('Failed to fetch（お試し中は送りません）'));
  };
  var xo = root.XMLHttpRequest.prototype.open; root.XMLHttpRequest.prototype.open = function (m, u) { if (!/^(GET|HEAD)$/i.test(m) || !own(u)) throw new TypeError('お試し中は送りません'); return xo.apply(this, arguments); };
  // 止める道は、無いことにする：2台をつなぐ対戦（WebRTC）・Worker（中の fetch は差し替えられない）・共有
  ['EventSource', 'WebSocket', 'WebTransport', 'RTCPeerConnection', 'webkitRTCPeerConnection', 'Worker', 'SharedWorker', 'BroadcastChannel'].forEach(function (k) { if (k in root) Object.defineProperty(root, k, { configurable: true, writable: true, value: undefined }); if (root[k]) stop(k); });
  ['share', 'canShare'].forEach(function (k) { if (k in root.navigator) Object.defineProperty(root.navigator, k, { configurable: true, value: undefined }); }); if (root.navigator.sendBeacon) root.navigator.sendBeacon = function () { return false; };
  // asobu/ の外へのリンクと、2台対戦の入口は、出さない。押せても、移らない
  var st = root.document.createElement('style'); st.textContent = 'a[href*="seicho/"],a[href*="hikae/"],a[href*="enkaku/"],[data-vs]{display:none!important}'; root.document.documentElement.appendChild(st);
  root.addEventListener('click', function (e) { var a = e.target && e.target.closest && e.target.closest('a[href]'); if (!a || a.hasAttribute('download')) return; var u = new URL(a.href, root.location.href); if (/^https?:$/.test(u.protocol) && (u.origin !== root.location.origin || !/\/asobu\//.test(u.pathname)) || a.target && a.target !== '_self') { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  root.PianoTameshi = root.OyaTameshi = true;
  // 紙を撮るページは、読み取りを送れないので、つなぐ案内の代わりに もどるボタンだけを出す
  if (/\/asobu\/toru\//.test(root.location.pathname)) root.document.addEventListener('DOMContentLoaded', function () {
    var b = root.document.createElement('div'); b.id = 'tmo'; b.style.cssText = 'position:fixed;inset:0;z-index:2147483600;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:20px;background:#14285e;color:#fff;text-align:center;font:700 19px/1.6 sans-serif';
    b.innerHTML = '<div class="noruby">お試しでは、紙の写真は読み取りません。<br>写真はどこにも送られません。</div><button style="font:inherit;color:#14285e;background:#ffd84d;border:0;border-radius:14px;min-height:54px;padding:0 24px">ゲームへもどる</button>';
    b.lastChild.addEventListener('click', function () { root.location.href = '../'; }); root.document.body.appendChild(b);
  });
})(window);
