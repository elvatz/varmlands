/* Bag window. */
import {TOOLTAB,toolName} from '../systems/tools.js';
import {itemIcon} from '../art/art.js';
import {AudioSys} from '../systems/audio.js';
import {FOODN,MONS} from '../systems/battle.js';
import {$} from '../core/dom.js';
import {HS,INV,bonus} from '../systems/player.js';
import {eat} from '../systems/hunger.js';
import {hud,toast} from './hud.js';
import {GS} from '../core/state.js';
import {furnIcon} from '../art/art.js';
import {FURN,houseName,isHome,placeFurn} from '../systems/house.js';
import {MEALS,eatMeal,mealDesc} from '../systems/cooking.js';
import {FISH,RAR,fishHint} from '../systems/fishing.js';
import {ORE_PRICE} from '../systems/mining.js';
import {EGGS,hatch} from '../systems/expeditions.js';
import {eggIcon} from '../art/art.js';
const EICONS={};
let UNK=null;const UNKNOWN=()=>UNK||(UNK=(()=>{const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');g.fillStyle='#3a3a48';g.beginPath();g.ellipse(8,8,6,3.5,0,0,7);g.fill();g.fillStyle='#8a8aa0';g.font='bold 9px monospace';g.fillText('?',5,11);return c.toDataURL();})());
const FICONS={};

/* ================= TAS (BACKPACK) ================= */
export let bagOpen=false;const ICONS={};const icon=n=>ICONS[n]||(ICONS[n]=itemIcon(n).toDataURL());export const MONICON={};
export function toggleBag(f){bagOpen=f==null?!bagOpen:f;$('bag').classList.toggle('show',bagOpen);if(bagOpen){renderBag();AudioSys.sfx('ui');}}
export function renderBag(){const B=$('bagB');B.innerHTML='';const bn=bonus();
  const sec=t=>{const h=document.createElement('h3');h.textContent=t;B.appendChild(h);const d=document.createElement('div');d.className='grid';B.appendChild(d);return d;};
  const cell=(d,img,name,qty,sub,btn,fn)=>{const c=document.createElement('div');c.className='cell';const i=document.createElement('img');i.src=img;i.alt='';c.appendChild(i);const t=document.createElement('div');const b=document.createElement('b');b.textContent=name+(qty!=null?' ×'+qty:'');t.appendChild(b);
    if(sub){const s=document.createElement('small');s.textContent=sub;t.appendChild(s);}c.appendChild(t);if(btn){const x=document.createElement('button');x.textContent=btn;x.onclick=fn;c.appendChild(x);}d.appendChild(c);};
  const st=document.createElement('p');st.className='hs';st.textContent='Hero Lv'+HS.lv+' · HP '+HS.hp+'/'+HS.mhp+' · MP '+HS.mp+'/'+HS.mmp+' · ATK '+HS.atk+(bn.atk?'+'+bn.atk:'')+' · DEF '+HS.def+(bn.def?'+'+bn.def:'')+' · EXP '+HS.exp+'/'+20*HS.lv+' · '+INV.gold+' G';B.appendChild(st);
  let d=sec('Harvest');let any=false;for(const k of ['lobak','tomat','labu'])if(INV.crop[k]>0){any=true;const fav=Object.values(MONS).find(m=>m.food===k);cell(d,icon(FOODN[k]),FOODN[k],INV.crop[k],fav.name+"'s favorite. Fullness +"+(k==='labu'?20:15),'Eat',()=>{INV.crop[k]--;eat(k==='labu'?20:15,0);});}
  if(!any){const e=document.createElement('small');e.textContent='Nothing yet. Harvest in the field with the Hand tool.';d.appendChild(e);}
  d=sec('Items');const HEAL={'Healing Potion':50},EQ={'Wheat Sack':'Grind it at the mill (west of the village)','Flour':'Trade for bread at the Bakery','Iron Sword':'ATK +12 (equipped)','Hunter’s Bow':'ATK +9','Woodcutter’s Axe':'ATK +10','Wood':'From trees with a red ribbon. The Blacksmith forges tools with it','Wooden Shield':'DEF +6 (equipped)','Iron Helm':'DEF +4 (equipped)','Lantern':'Lights your way on the dark mine floors','Fishing Rod':'Hotbar 9 · face water and press Space','Thornback Tusk':'Boss material · the Blacksmith can make a Tusk Spear','Golem Core':'Boss material · the Blacksmith can make Golem Plate','Wyrm Scale':'Boss material · the Blacksmith can make a Wyrmscale Blade','Tusk Spear':'ATK +16 (equipped)','Golem Plate':'DEF +12 (equipped)','Wyrmscale Blade':'ATK +26 (equipped)'};any=false;
  for(const [n,v] of Object.entries(INV.items)){if(!v)continue;any=true;if(EGGS[n])cell(d,EICONS[n]||(EICONS[n]=eggIcon(MONS[EGGS[n]].el).toDataURL()),n,v,'Found on an expedition · hatches into a Lv1 '+MONS[EGGS[n]].name,'Hatch',()=>hatch(n));else if(MEALS[n])cell(d,icon(n),n,v,mealDesc(n),'Eat',()=>eatMeal(n));else if(n==='Honey Bread')cell(d,icon(n),n,v,'Fullness +45 · HP +20','Eat',()=>{INV.items[n]--;eat(45,20);});else if(HEAL[n])cell(d,icon(n),n,v,'Restores '+HEAL[n]+' HP','Use',()=>{if(HS.hp>=HS.mhp){toast('HP is already full');AudioSys.sfx('deny');return;}INV.items[n]--;HS.hp=Math.min(HS.mhp,HS.hp+HEAL[n]);AudioSys.sfx('heal');hud();});else cell(d,icon(n),n,v,EQ[n]||(FISH[n]?RAR[FISH[n].rar].name+' fish · sells for '+FISH[n].price+' G · cook it at home':ORE_PRICE[n]?'From the Old Mine · the Blacksmith uses it · sells for '+ORE_PRICE[n]+' G':''));}
  if(!any){const e=document.createElement('small');e.textContent='Empty. Buy at the Item Shop or the Blacksmith.';d.appendChild(e);}
  d=sec('Tools & seeds');for(const k of ['hoe','axe','pick'])if(INV.tools[k])cell(d,icon(toolName(k)),toolName(k),null,TOOLTAB[k][INV.tools[k]].desc);cell(d,icon('Watering Can'),'Watering Can',null,'Water '+INV.water+'/30');for(const k of ['lobak','tomat','labu'])cell(d,icon(FOODN[k]+' Seeds'),FOODN[k]+' Seeds',INV.seed[k],'');
  d=sec('Fishing log ('+Object.keys(INV.fishLog).length+'/'+Object.keys(FISH).length+')');for(const n of Object.keys(FISH)){const c=INV.fishLog[n];cell(d,c?icon(n):UNKNOWN(),c?n:'???',c||null,fishHint(n));}
  d=sec('Furniture · '+houseName());{const home=isHome(GS.M),L=Object.entries(INV.furn).filter(([,v])=>v>0);
    for(const [id,v] of L)cell(d,FICONS[id]||(FICONS[id]=furnIcon(id).toDataURL()),FURN[id].name,v,home?(FURN[id].layer==='wall'?'Face the back wall, then Place':'Face an empty spot, then Place'):'Place it inside your house',home?'Place':null,()=>{toggleBag(false);placeFurn(id);});
    const e=document.createElement('small');e.textContent=L.length?'Pick placed furniture up again with Space.':'Order furniture, a kitchen and house upgrades from Wendel the carpenter (north-west hill of the village).';d.appendChild(e);}
  d=sec('Monster friends ('+INV.mon.length+'/6)');{const e=document.createElement('small');e.textContent=INV.mon.length?'Open the Monster window (N) to pick a partner and assign farm work.':'None yet. In battle choose "Feed" and throw a monster its favorite food.';d.appendChild(e);}}
$('bagb').onclick=()=>toggleBag();$('bagX').onclick=()=>toggleBag(false);
