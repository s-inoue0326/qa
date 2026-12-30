// 親の画面の名前（2026-12-28、本人依頼「学年というよりも名前で」「使っていないプレイヤーは消して」）
// ・お子さんの名前は、親の端末の中（localStorage）と、鍵の要る中継（リモコン.gs の enCfg）だけ。ファイルには書かない。iPad にも送らない。家族のスマホへは、QRコードの # の後ろで渡す（# の後ろは、サーバーに送られない）
// ・qa_mm_na＝{ '端末|記録': 名前 }（../seicho/ と同じ）、qa_rimo_na＝{ 端末: 名前 }（リモコンの名札。1台を1人が使う）、qa_rimo_pl＝記録から読んだ、ゲームの中の名前の写し
// ・お子さんの端末＝iPad。ほかの端末と、大人にした記録（oya）は「大人の記録」。始めただけの記録（レベル1・コイン0）は出さない。記録そのものは、どれも消さない
(function (root) {
  'use strict';
  var N = {}, PL = {}, DV = {}, busy = null;
  function get(k) { try { var o = JSON.parse(localStorage.getItem(k)); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  function put(k, o) { try { localStorage.setItem(k, JSON.stringify(o)); } catch (e) { } }
  N.clean = function (v) { return String(v || '').replace(/[<>&"'\n]/g, '').trim().slice(0, 12); };
  N.player = function (dev, who) { var p = PL[dev] && PL[dev].k[who]; return p ? p.n : ''; };
  N.child = function (dev) { return !(dev in DV) || DV[dev]; };                     // 端末の名前がまだ分からない間は、出しておく
  N.tama = function (dev, who) { var p = PL[dev] && PL[dev].k[who]; return p && p.t || null; };   // 今日のたまご（tama.js）
  // 記録の種類：'' お子さん・'oya' 大人・'non' 使っていない
  N.kind = function (dev, k) { var p = PL[dev] && PL[dev].k[k.id]; return k.lv <= 1 && !k.coin ? 'non' : p && p.o || !N.child(dev) ? 'oya' : ''; };
  N.has = function (dev) { return !!get('qa_rimo_na')[dev]; };
  N.dev = function (dev, who) { return get('qa_rimo_na')[dev] || get('qa_mm_na')[dev + '|' + who] || N.player(dev, who); };
  N.rec = function (dev, who, now) { return get('qa_mm_na')[dev + '|' + who] || now && get('qa_rimo_na')[dev] || ''; };
  // now＝その端末でいま使っている記録。リモコンの名札も一緒に替える
  N.set = function (dev, who, v, now) { var a = get('qa_mm_na'), b = get('qa_rimo_na'); v = N.clean(v); if (v) a[dev + '|' + who] = v; else delete a[dev + '|' + who]; put('qa_mm_na', a); if (now) { if (v) b[dev] = v; else delete b[dev]; put('qa_rimo_na', b); } };
  N.tag = function (dev, v) { var b = get('qa_rimo_na'); v = N.clean(v); if (v) b[dev] = v; else delete b[dev]; put('qa_rimo_na', b); };   // リモコンの名札だけ（家族のスマホから届いた時）
  // 家族のスマホへ渡す一覧：[[端末, 名札], …] ⇔ # の後ろに置ける字
  N.pack = function (l) { return btoa(String.fromCharCode.apply(null, new TextEncoder().encode(JSON.stringify(l)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  N.open = function (t) { try { var l = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), function (c) { return c.charCodeAt(0); }))), o = {}; l.forEach(function (x) { if (/^[0-9a-f]{12}$/.test(x[0]) && N.clean(x[1])) o[x[0]] = N.clean(x[1]); }); return Object.keys(o).length ? o : null; } catch (e) { return null; } };
  N.cfg = function (t) { var o = {}; try { JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), function (c) { return c.charCodeAt(0); }))).forEach(function (x) { if (/^[0-9a-f]{12}$/.test(x[0]) && x[2]) o[x[0]] = x[2]; }); } catch (e) { } return o; };   // 分数・言葉などの覚え書き
  N.take = function (o) { put('qa_rimo_na', o); put('qa_rimo_only', o); };
  N.only = function () { var o = get('qa_rimo_only'); return Object.keys(o).length ? o : null; };   // 渡された一覧だけを出す（家族のスマホ）
  // 端末の種類（enList）と、ゲームの中の名前（端末の控え）を読む。控えは、変わった物だけ読み直す
  N.load = function (H) {
    if (busy) return busy; return busy = (async function () {
      var l = await H.call('enList', []); l.forEach(function (d) { DV[d.dev] = /iPad/.test(d.name); }); put('qa_rimo_dv', DV);
      var b = await H.call('bkList', []), did = {}; for (var i = 0; i < b.length; i++) {
        var x = b[i], v = x.id + x.at; if (did[x.dev] || !(x.dev in DV)) continue; did[x.dev] = 1; if (PL[x.dev] && PL[x.dev].v === v && (!root.TamaOya || Object.keys(PL[x.dev].k).every(function (z) { return 't' in PL[x.dev].k[z]; }))) continue;
        try { var u = await H.unpack(await H.call('bkGet', [x.id])), k = {}; (u.kids || []).forEach(function (r) { if (r[1] && r[1].hero) k[r[0]] = { n: N.clean(r[1].hero.name), o: r[1].oya ? 1 : 0, t: root.TamaOya ? TamaOya.read(r[1], x.at) : null }; }); PL[x.dev] = { v: v, k: k }; } catch (e) { console.error(e); }
      } put('qa_rimo_pl', PL);
    })().finally(function () { busy = null; });
  };
  PL = get('qa_rimo_pl'); DV = get('qa_rimo_dv'); root.Na = N;
})(window);
