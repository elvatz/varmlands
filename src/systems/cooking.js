/* W3 + W8 – Cooking (home kitchen) and Hilda’s special breads (bakery “Bake” tab).
   Kitchen: put ingredients and spices in the pot, pick a method, then play the cooking steps (ui/kitchen.js).
   A dish only works if the base ingredients match a recipe exactly; the recipe’s own spices raise quality
   (plain → Fine → Gourmet), clashing spices lower it, and a burnt pot or a wrong mix gives Mystery Mush.
   Meals give fullness, HP and some a buff that lasts 8 in-game hours (one buff at a time). */
import {GS} from '../core/state.js';
import {AudioSys} from './audio.js';
import {CROPS,FOODN} from './battle.js';
import {FISH} from './fishing.js';
import {INV,buffActive} from './player.js';
import {eat} from './hunger.js';
import {registerTab,renderShop,shopRow} from './shops.js';
import {FORAGE} from './forage.js';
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
  // W8: dishes from wild plants
  'Forest Mushroom Soup':{full:60,hp:35,buff:{def:3}},
  'Garlic Fried Porcini':{full:50,hp:25,buff:{atk:3}},
  'Herb-Crusted Trout':{full:60,hp:45,buff:{atk:5}},
  'Berry Tart':{full:45,hp:15,buff:{slow:1}},
  'Mountain Herb Stew':{full:90,hp:50,buff:{def:5}},
  'Glowcap Broth':{full:40,hp:70,buff:{atk:5}},
  'Sea Lavender Tea':{full:15,hp:25,buff:{slow:1}},
  'Edelweiss Honey Cake':{full:75,hp:45,buff:{atk:5,def:5}},
  'Omelette':{full:45,hp:30,buff:{atk:3}},
  'Milk Pudding':{full:50,hp:25,buff:{slow:1}},
  'Creamy Pumpkin Soup':{full:80,hp:45,buff:{def:4}},
  'Mystery Mush':{full:5,hp:0},
};
/* m: boil / fry / bake. need: crop keys (lobak/tomat/labu), 'fish' (any common/uncommon fish) or bag items.
   spice: the spices that suit the dish. known: in the recipe book from the start. */
export const METHODS={boil:{name:'Boil',tool:'Pot',steps:['Bring to the boil','Stir','Simmer']},fry:{name:'Fry',tool:'Pan',steps:['Heat the pan','Flip','Plate up']},bake:{name:'Bake',tool:'Oven',steps:['Knead','Into the oven','Take it out']}};
export const RECIPES=[
  {out:'Turnip Stew',m:'boil',need:{lobak:2},spice:['Wild Mint','Wild Garlic','Mountain Thyme'],known:1},
  {out:'Tomato Soup',m:'boil',need:{tomat:2,lobak:1},spice:['Wild Garlic','Wild Mint','Cliff Sage'],known:1},
  {out:'Pumpkin Pie',m:'bake',need:{labu:1,Flour:1},spice:['Sea Lavender','Wild Mint'],known:1},
  {out:'Harvest Roast',m:'bake',need:{lobak:1,tomat:1,labu:1},spice:['Mountain Thyme','Wild Garlic','Cliff Sage'],known:1},
  {out:'Grilled Fish',m:'fry',need:{fish:1},spice:['Cliff Sage','Mountain Thyme','Watercress'],known:1},
  {out:'Fisherman’s Stew',m:'boil',need:{fish:2,tomat:1},spice:['Wild Garlic','Watercress','Cliff Sage'],known:1},
  {out:'Golden Eel Bowl',m:'boil',need:{'Golden Eel':1,lobak:1},spice:['Moonpetal','Wild Mint'],known:1},
  {out:'Forest Mushroom Soup',m:'boil',need:{Porcini:2},spice:['Wild Garlic','Mountain Thyme'],hint:'Two prized mushrooms from shady roots, simmered.'},
  {out:'Garlic Fried Porcini',m:'fry',need:{Porcini:1,'Wild Garlic':1},spice:['Mountain Thyme','Cliff Sage'],hint:'A mushroom and its pungent forest friend, in the pan.'},
  {out:'Herb-Crusted Trout',m:'fry',need:{'River Trout':1,'Mountain Thyme':1},spice:['Cliff Sage','Wild Garlic'],hint:'A river fish dressed in a mountain herb.'},
  {out:'Berry Tart',m:'bake',need:{'Wild Berries':2,Flour:1},spice:['Wild Mint','Moonpetal'],hint:'Something sweet from the bushes, wrapped in dough.'},
  {out:'Mountain Herb Stew',m:'boil',need:{lobak:1,labu:1,'Mountain Thyme':1},spice:['Wild Garlic','Wild Mint'],hint:'Two field vegetables and the herb of the windy pass.'},
  {out:'Glowcap Broth',m:'boil',need:{Glowcap:1,'Fern Sprout':1},spice:['Moonpetal'],hint:'What glows in the Hollow, with a curled green shoot.'},
  {out:'Sea Lavender Tea',m:'boil',need:{'Sea Lavender':1},spice:['Wild Mint'],hint:'One salty purple flower, steeped.'},
  {out:'Omelette',m:'fry',need:{Egg:2},spice:['Wild Garlic','Wild Mint'],hint:'Two from the hen house, in a hot pan.'},
  {out:'Milk Pudding',m:'bake',need:{Milk:1,Egg:1},spice:['Moonpetal','Wild Mint'],hint:'Something from the cow and something from the hen, baked soft.'},
  {out:'Creamy Pumpkin Soup',m:'boil',need:{labu:1,Milk:1},spice:['Mountain Thyme','Wild Garlic'],hint:'An autumn vegetable simmered in milk.'},
  {out:'Edelweiss Honey Cake',m:'bake',need:{Edelweiss:1,Flour:1,'Honey Bread':1},spice:['Moonpetal','Sea Lavender'],hint:'The rarest mountain flower, flour and something already sweet.'},
];
export const BAKE=[{out:'Pumpkin Bread',qty:2,need:{labu:1,Flour:1},gold:20},{out:'Tomato Focaccia',qty:2,need:{tomat:2,Flour:1},gold:20},{out:'Sweet Turnip Bun',qty:3,need:{lobak:2,Flour:1},gold:15}];
const BUFF_MIN=480;
const isCrop=n=>CROPS.includes(n);
export const isSpice=n=>!!(FORAGE[n]&&FORAGE[n].spice);
export const cookFish=n=>!!(FISH[n]&&FISH[n].rar<2);
// 'fish' = any common or uncommon fish (the one you have most of is used)
const anyFish=()=>Object.keys(FISH).filter(n=>FISH[n].rar<2&&INV.items[n]>0).sort((a,b)=>INV.items[b]-INV.items[a]);
const have=n=>n==='fish'?anyFish().reduce((a,f)=>a+INV.items[f],0):isCrop(n)?INV.crop[n]||0:INV.items[n]||0;
export const label=n=>n==='fish'?'Any fish':isCrop(n)?FOODN[n]:n;

/* quality: 'Fine X' (2 stars) and 'Gourmet X' (3 stars) are better versions of meal X */
export const QNAME=['','','Fine ','Gourmet '];
export function mealOf(n){const q=/^(Fine|Gourmet) (.+)$/.exec(n),base=q?q[2]:n,M=MEALS[base];if(!M)return null;const s=q?(q[1]==='Fine'?2:3):1,mul=[1,1,1.3,1.6][s];
  const buff=M.buff?Object.fromEntries(Object.entries(M.buff).map(([k,v])=>[k,k==='slow'?v:v+s-1])):null;return{base,stars:s,full:Math.round(M.full*mul),hp:Math.round(M.hp*mul),buff,hours:s===3?12:8};}
export const isMeal=n=>!!mealOf(n);
export const buffText=b=>[b.atk?'ATK +'+b.atk:'',b.def?'DEF +'+b.def:'',b.slow?'hunger drains at half speed':''].filter(Boolean).join(', ');
export const mealDesc=n=>{const M=mealOf(n);return(M.stars>1?'★'.repeat(M.stars)+' · ':'')+'Fullness +'+M.full+' · HP +'+M.hp+(M.buff?' · '+buffText(M.buff)+' for '+M.hours+' hours':'')+(n==='Mystery Mush'?' · edible, barely':'');};
const canMake=r=>INV.gold>=(r.gold||0)&&Object.entries(r.need).every(([n,q])=>have(n)>=q);
export function make(r){if(!canMake(r))return false;INV.gold-=r.gold||0;for(const [n,q] of Object.entries(r.need)){if(n==='fish'){for(let i=0;i<q;i++)INV.items[anyFish()[0]]--;}else if(isCrop(n))INV.crop[n]-=q;else INV.items[n]-=q;}
  INV.items[r.out]=(INV.items[r.out]||0)+(r.qty||1);return true;}
export function eatMeal(n){const M=mealOf(n);if(!M||!(INV.items[n]>0))return;if(!eat(M.full,M.hp))return;INV.items[n]--;
  if(M.buff){INV.buff=Object.assign({},M.buff,{until:GS.day*1440+GS.tmin+M.hours*60});toast('Yum! Fullness +'+M.full+' · Well fed: '+buffText(M.buff));}else if(n==='Mystery Mush')toast('…It is technically food.');hud();}
export const buffLabel=()=>{const b=buffActive();return b?'Well fed: '+buffText(b).replace('hunger drains at half speed','slow hunger'):'';};
export const recipeKnown=r=>!!(r.known||(INV.recipes&&INV.recipes[r.out]));
export function learnRecipe(out){INV.recipes=INV.recipes||{};if(INV.recipes[out]||RECIPES.find(r=>r.out===out&&r.known))return false;INV.recipes[out]=1;return true;}

/* pot = {name:qty} with crop keys for crops. Returns {r, spiceUp, clash, bad} or {fail:reason} */
export function judgePot(pot0,m){const pot={};for(const [k,q] of Object.entries(pot0)){const b=/^(Large|Golden) (Egg|Milk)$/.exec(k);const kk=b?b[2]:k;pot[kk]=(pot[kk]||0)+q;}const cnt=Object.entries(pot).filter(([,q])=>q>0);if(!cnt.length)return{fail:'empty'};
  if(pot['Red Cap Mushroom'])return{fail:'poison'};
  let best=null;for(const r of RECIPES){if(r.m!==m)continue;const left=Object.assign({},pot);let ok=true;
    for(const [n,q] of Object.entries(r.need)){if(n==='fish'){let k=q;for(const f of Object.keys(left))if(cookFish(f)&&left[f]>0){const t=Math.min(k,left[f]);left[f]-=t;k-=t;}if(k>0)ok=false;}else{if((left[n]||0)<q)ok=false;else left[n]-=q;}}
    if(!ok)continue;const rest=Object.entries(left).filter(([,q])=>q>0);if(rest.some(([n])=>!isSpice(n)))continue;
    const sz=Object.values(r.need).reduce((a,b)=>a+b,0);if(!best||sz>best.sz)best={r,sz,rest};}
  if(!best){const sameOther=RECIPES.some(r=>r.m!==m&&judgeMethodless(pot,r));return{fail:sameOther?'method':'mix'};}
  let up=0,clash=0;for(const [n] of best.rest){if(best.r.spice.includes(n))up++;else clash++;}return{r:best.r,spiceUp:Math.min(2,up),clash,spices:best.rest.map(([n])=>n)};}
function judgeMethodless(pot,r){return Object.entries(r.need).every(([n,q])=>n==='fish'?Object.keys(pot).filter(cookFish).reduce((a,f)=>a+pot[f],0)>=q:(pot[n]||0)>=q);}
/* final stars from the judged pot and the step results (each 0 miss, 1 good, 2 perfect) */
export function dishStars(j,steps){const sc=steps.reduce((a,b)=>a+b,0);let s=1+(sc>=5?1:0)+j.spiceUp-j.clash-(sc<=2?1:0);return Math.max(1,Math.min(3,s));}

export function initCooking(){
  registerTab('bake','Bake',list=>{shopRow(list,{title:'Special breads',desc:'Bring flour and vegetables; Hilda bakes them for a small fee.'});
    for(const r of BAKE)shopRow(list,{title:r.out+(r.qty>1?' ×'+r.qty:''),desc:mealDesc(r.out)+' · you have '+(INV.items[r.out]||0),need:Object.entries(r.need).map(([n,q])=>[label(n),have(n),q]),price:r.gold||null,btn:'Bake',enabled:canMake(r),
      onClick:()=>{if(!make(r)){AudioSys.sfx('deny');toast('Missing ingredients');return;}AudioSys.sfx('harvest');toast('Hilda baked: '+r.out+(r.qty>1?' ×'+r.qty:'')+' (in your Bag)');renderShop();hud();}});});}
