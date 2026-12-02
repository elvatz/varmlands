/* Save / load (localStorage). Add every new persistent field to both functions. */
import {ALL_CROPS} from '../core/crops.js';
import {GS} from '../core/state.js';
import {Battle} from './battle.js';
import {$} from '../core/dom.js';
import {HS,INV,QUEST,defaultDecor} from './player.js';
import {applyHouseSize} from './house.js';
import {FIELD} from './farming.js';
import {TREES} from './trees.js';
import {hero} from '../core/hero.js';

/* ================= SAVE / LOAD (localStorage) ================= */
const SAVE_KEY='aetherion-willowmere-v1';
export const hasSave=()=>{try{return !!localStorage.getItem(SAVE_KEY);}catch(e){return false;}};
export function eraseSave(){GS.noSave=true;try{localStorage.removeItem(SAVE_KEY);}catch(e){}}
export function saveGame(){try{if(!hero||!GS.M||GS.noSave||GS.title)return;const d={v:1,day:GS.day,tmin:GS.tmin,hunger:GS.hunger,tool:GS.tool,INV,HS,QUEST,field:{till:Array.from(FIELD.till),wet:Array.from(FIELD.wet),crop:FIELD.crop,stage:Array.from(FIELD.stage)},map:GS.M.id,x:hero.x,z:hero.z,tools:INV.tools,trees:TREES,house:INV.house,furn:INV.furn,decor:INV.decor,buff:INV.buff,mine:INV.mine,fishLog:INV.fishLog,dex:INV.dex,bosses:INV.bosses,expLog:INV.expLog};localStorage.setItem(SAVE_KEY,JSON.stringify(d));}catch(e){}}
export function loadGame(){try{const d=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(!d||d.v!==1)return null;GS.day=d.day;GS.tmin=d.tmin;GS.hunger=d.hunger;GS.tool=d.tool||1;Object.assign(INV,d.INV);INV.tools=Object.assign({axe:1,hoe:1,pick:0},d.tools||d.INV.tools);INV.mine=Object.assign({deep:0,lifts:[]},d.mine||d.INV.mine);INV.fishLog=Object.assign({},d.fishLog||d.INV.fishLog);INV.dex=Object.assign({},d.dex||d.INV.dex);INV.bosses=Object.assign({},d.bosses||d.INV.bosses);INV.expLog=(d.expLog||d.INV.expLog||[]).slice();
  for(const m of INV.mon){if(m.aff==null)m.aff=10;(INV.dex[m.type]||(INV.dex[m.type]={})).tamed=1;INV.dex[m.type].seen=1;}for(const k in TREES)delete TREES[k];Object.assign(TREES,d.trees||{});
  INV.house=Object.assign({lv:1,build:0,kitchen:false,kitchenBuild:false},d.house||d.INV.house);INV.furn=Object.assign({},d.furn||d.INV.furn);INV.decor=(d.decor||d.INV.decor||defaultDecor()).slice();INV.buff=d.buff!==undefined?d.buff:(d.INV.buff||null);applyHouseSize();Object.assign(HS,d.HS);Object.assign(QUEST,d.QUEST);
  for(const k of ALL_CROPS){INV.seed[k]=INV.seed[k]||0;INV.crop[k]=INV.crop[k]||0;}
  FIELD.till.set(d.field.till);FIELD.wet.set(d.field.wet);FIELD.stage.set(d.field.stage);d.field.crop.forEach((c,i)=>FIELD.crop[i]=c||'');return d;}catch(e){return null;}}
setInterval(()=>{if(hero&&!GS.busy&&!Battle.active)saveGame();},20000);addEventListener('visibilitychange',()=>{if(document.hidden)saveGame();});
