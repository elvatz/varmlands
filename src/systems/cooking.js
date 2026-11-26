/* W3 – Cooking (home kitchen) and Hilda’s special breads (bakery “Bake” tab).
   Meals give big fullness, some HP, and some a buff that lasts 8 in-game hours (one buff at a time). */
import {GS} from '../core/state.js';
import {AudioSys} from './audio.js';
import {CROPS,FOODN} from './battle.js';
import {FISH} from './fishing.js';
import {INV,buffActive} from './player.js';
import {eat} from './hunger.js';
import {registerTab,renderShop,shopRow} from './shops.js';
import {hud,toast} from '../ui/hud.js';

export const MEALS={
  'Grilled Fish':{full:45,hp:35},
  'Fisherman’s Stew':{full:85,hp:45,buff:{def:3}},
  'Golden Eel Bowl':{full:100,hp:80,buff:{atk:6}},
  'Turnip Stew':{full:55,hp:25},
  'Tomato Soup':{full:65,hp:30,buff:{atk:4}},
  'Pumpkin Pie':{full:80,hp:20,buff:{def:4}},
  'Harvest Roast':{full:100,hp:40,buff:{slow:1}},
  'Rye Roll':{full:25,hp:5},
  'Pumpkin Bread':{full:40,hp:10,buff:{def:2}},
  'Tomato Focaccia':{full:40,hp:10,buff:{atk:2}},
  'Sweet Turnip Bun':{full:35,hp:10,buff:{slow:1}},
};
// need: crop keys (lobak/tomat/labu) come from the harvest, anything else from the bag items
export const COOK=[{out:'Turnip Stew',need:{lobak:2}},{out:'Tomato Soup',need:{tomat:2,lobak:1}},{out:'Pumpkin Pie',need:{labu:1,Flour:1}},{out:'Harvest Roast',need:{lobak:1,tomat:1,labu:1}},
  {out:'Grilled Fish',need:{fish:1}},{out:'Fisherman’s Stew',need:{fish:2,tomat:1}},{out:'Golden Eel Bowl',need:{'Golden Eel':1,lobak:1}}];
export const BAKE=[{out:'Pumpkin Bread',qty:2,need:{labu:1,Flour:1},gold:20},{out:'Tomato Focaccia',qty:2,need:{tomat:2,Flour:1},gold:20},{out:'Sweet Turnip Bun',qty:3,need:{lobak:2,Flour:1},gold:15}];
const BUFF_MIN=480;
const isCrop=n=>CROPS.includes(n);
// 'fish' = any common or uncommon fish (the one you have most of is used)
const anyFish=()=>Object.keys(FISH).filter(n=>FISH[n].rar<2&&INV.items[n]>0).sort((a,b)=>INV.items[b]-INV.items[a]);
const have=n=>n==='fish'?anyFish().reduce((a,f)=>a+INV.items[f],0):isCrop(n)?INV.crop[n]||0:INV.items[n]||0;
const label=n=>n==='fish'?'Any fish':isCrop(n)?FOODN[n]:n;
export const buffText=b=>[b.atk?'ATK +'+b.atk:'',b.def?'DEF +'+b.def:'',b.slow?'hunger drains at half speed':''].filter(Boolean).join(', ');
export const mealDesc=n=>{const M=MEALS[n];return'Fullness +'+M.full+' · HP +'+M.hp+(M.buff?' · '+buffText(M.buff)+' for 8 hours':'');};
const canMake=r=>INV.gold>=(r.gold||0)&&Object.entries(r.need).every(([n,q])=>have(n)>=q);
export function make(r){if(!canMake(r))return false;INV.gold-=r.gold||0;for(const [n,q] of Object.entries(r.need)){if(n==='fish'){for(let i=0;i<q;i++)INV.items[anyFish()[0]]--;}else if(isCrop(n))INV.crop[n]-=q;else INV.items[n]-=q;}
  INV.items[r.out]=(INV.items[r.out]||0)+(r.qty||1);return true;}
export function eatMeal(n){const M=MEALS[n];if(!(INV.items[n]>0))return;INV.items[n]--;eat(M.full,M.hp);
  if(M.buff){INV.buff=Object.assign({},M.buff,{until:GS.day*1440+GS.tmin+BUFF_MIN});toast('Yum! Fullness +'+M.full+' · Well fed: '+buffText(M.buff));}hud();}
export const buffLabel=()=>{const b=buffActive();return b?'Well fed: '+buffText(b).replace('hunger drains at half speed','slow hunger'):'';};

function rows(list,R,verb){for(const r of R)shopRow(list,{title:r.out+(r.qty>1?' ×'+r.qty:''),desc:mealDesc(r.out)+' · you have '+(INV.items[r.out]||0),
  need:Object.entries(r.need).map(([n,q])=>[label(n),have(n),q]),price:r.gold||null,btn:verb,enabled:canMake(r),
  onClick:()=>{if(!make(r)){AudioSys.sfx('deny');toast('Missing ingredients');return;}AudioSys.sfx('harvest');toast((verb==='Cook'?'Cooked: ':'Hilda baked: ')+r.out+(r.qty>1?' ×'+r.qty:'')+' (in your Bag)');renderShop();hud();}});}
export function initCooking(){
  registerTab('cook','Cook',list=>{shopRow(list,{title:'Your kitchen',desc:'Meals go to your Bag. Eat them from the Bag (B) for fullness and buffs.'});rows(list,COOK,'Cook');});
  registerTab('bake','Bake',list=>{shopRow(list,{title:'Special breads',desc:'Bring flour and vegetables; Hilda bakes them for a small fee.'});rows(list,BAKE,'Bake');});}
