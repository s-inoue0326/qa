// 大人の「お試し」（2027-01-01、本人「ピアノを私のスマホで試したいので、親のリモコンから入れるように」）。tameshi.html の枠の中（index.html?tameshi=1）だけで働く
// ・いちばん先に読む。このページの localStorage を、このタブだけの控え（sessionStorage の oya_piano）へ付けかえる。だから、育ち・弾いた記録・設定は、どの端末で開いても本物に1つも書かない・読まない。控え（hikae）にも入らない。タブを閉じると消える
// ・夜の終わり（yoru.js）・親のリモコンの合図と様子の知らせ（uketori.html）・しせいの声かけ（neka.js）は働かない
(function (root) {
  'use strict';
  if (!/[?&]tameshi=1(&|$)/.test(root.location.search)) return;
  root.PianoTameshi = true; if (root.parent === root) { root.location.replace('tameshi.html'); return; }
  var K = 'oya_piano', ses = root.sessionStorage, M = {}, P = Storage.prototype, real = root.localStorage, g = P.getItem, s = P.setItem, r = P.removeItem;
  try { M = JSON.parse(g.call(ses, K)) || {}; } catch (e) {}
  M.kids_neka = '{"off":1}';
  function keep() { try { s.call(ses, K, JSON.stringify(M)); } catch (e) {} }
  function has(k) { return Object.prototype.hasOwnProperty.call(M, k); }
  P.getItem = function (k) { return this === real ? (has(k) ? M[k] : null) : g.call(this, k); };
  P.setItem = function (k, v) { if (this !== real) return s.call(this, k, v); M[k] = String(v); keep(); };
  P.removeItem = function (k) { if (this !== real) return r.call(this, k); delete M[k]; keep(); };
  P.clear = (function (c) { return function () { if (this !== real) return c.call(this); M = {}; keep(); }; })(P.clear);
})(window);
