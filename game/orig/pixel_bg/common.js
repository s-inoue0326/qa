import { createApp, setFrame, withUrlEnv, bakeScene, layerStack, buildPalette, registerPalette, mixRamps, keyLight, mergeEnv, skyGradient } from './engine/pixelcore.js';
import { R } from './vox.js';
export async function run({W,H,stages,lights,keyAz=125,intensity=1.15,planes=2,haze=0x9cc8e8,extra=[],fogTo=.5,amb=[.30,.32,.36],sunCol=[1,.95,.84]}){
  setFrame(W,H);
  const stack=layerStack({planes,near:0,sky:true,haze:{color:haze,from:.18,to:fogTo}});
  const S=typeof stages==='function'?stages(stack):stages;
  const base=mergeEnv({palette:'s',ambient:{near:amb,far:amb},sun:{color:sunCol,intensity},bloom:{halo:0},lights:{dither:.02},gi:{sky:[.12,.14,.18]},litClamp:1},keyLight({azimuth:keyAz,elevation:55}));
  const ENV=withUrlEnv(stack.apply(base));
  const ramps=Object.values(R).map(r=>r.slice());
  const sun=ENV.sun.color.map(c=>c*intensity*1.5);
  const P0=globalThis.__pal;
  registerPalette('s',P0?P0:buildPalette({ramps:ramps.slice(0,12)}));   // 1回目は仮。2回目は1回目の絵から選んだ色
  const scene=app=>({camera:{x:0,y:0},enter(){const b=bakeScene({layers:stack.layers,stages:S,view:[W,H],size:[W,H],seed:5});app.renderer.setEnvironment(ENV);app.setLayers(b);},render(r){for(const l of lights||[])r.addLight(l);},boxes:()=>[]});
  const app=await createApp({canvas:document.getElementById('view'),width:W,height:H,seed:5,rendererOptions:{depth:stack.depth},scenes:{main:scene},initial:'main'});
  app.start();
}
