/* Bag window. */
import {PROD_PRICE} from '../systems/livestock.js';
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
import {eatMeal,isMeal,mealDesc} from '../systems/cooking.js';
import {FORAGE,forageHint} from '../systems/forage.js';
import {TNAME,VILL,fr,heartStr,hearts} from '../systems/villagers.js';
import {NPCK,charSet} from '../art/chars.js';
import {FISH,RAR,fishHint,fishLvText} from '../systems/fishing.js';
import {ALL_CROPS,CROP,SEASON_CROPS} from '../core/crops.js';
import {SEASONS,curSeason} from '../core/season.js';
import {ORE_PRICE} from '../systems/mining.js';
import {EGGS,hatch} from '../systems/expeditions.js';
import {eggIcon} from '../art/art.js';
const EICONS={};
let UNK=null;const UNKNOWN=()=>UNK||(UNK=(()=>{const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');g.fillStyle='#3a3a48';g.beginPath();g.ellipse(8,8,6,3.5,0,0,7);g.fill();g.fillStyle='#8a8aa0';g.font='bold 9px monospace';g.fillText('?',5,11);return c.toDataURL();})());
const FICONS={};
const PORT={};function portrait(kind){const K=NPCK[kind];if(!K)return UNKNOWN();const f=charSet(K).down.idle[0],c=document.createElement('canvas');c.width=c.height=18;c.getContext('2d').drawImage(f,Math.max(0,(f.width-18)/2),2,18,18,0,0,18,18);return c.toDataURL();}

/* ================= TAS (BACKPACK) ================= */
export let bagOpen=false;const ICONS={};const icon=n=>ICONS[n]||(ICONS[n]=itemIcon(n).toDataURL());export const MONICON={};
export function toggleBag(f){bagOpen=f==null?!bagOpen:f;$('bag').classList.toggle('show',bagOpen);if(bagOpen){renderBag();AudioSys.sfx('ui');}}
/* W8: the Bag is split into tabs (remembered between openings); each tab shows small sections */
const GEAR=['Iron Sword','Hunter’s Bow','Woodcutter’s Axe','Wooden Shield','Iron Helm','Tusk Spear','Golem Plate','Wyrmscale Blade','Tidebreaker Trident','Lantern','Fishing Rod'];
const DESC={'Egg':'From your hens · cook with it or sell it (50 G)','Large Egg':'A big egg from a happy hen (85 G)','Golden Egg':'A golden egg from your happiest hen (160 G)','Milk':'Fresh milk (110 G) · cook with it','Large Milk':'Rich milk from a happy cow (180 G)','Golden Milk':'The best milk there is (340 G)','Chicken Feed':'One portion for a chicken (chicks eat half) · put it in the coop trough','Fodder':'One portion for a cow (calves eat half) · put it in the barn trough','Milk Bucket':'Milk a cow once a day (talk to it)','Sickle':'Hotbar “-”: cuts grass into Fodder','Wheat Sack':'Grind it at the mill (west of the village)','Flour':'Trade for bread at the Bakery · used in baking','Iron Sword':'ATK +12','Hunter’s Bow':'ATK +9','Woodcutter’s Axe':'ATK +10','Wood':'From trees with a red ribbon. The Blacksmith forges tools with it','Oak Wood':'Hard timber from Oak trees · the guard at Cliffside Crossing needs 100 to rebuild the bridge','Kraken Heart':'Legendary boss material, still faintly beating','Tidebreaker Trident':'ATK +34','Wooden Shield':'DEF +6','Iron Helm':'DEF +4','Lantern':'Lights your way on the dark mine floors','Fishing Rod':'Hotbar 9 · face water and press Space','Thornback Tusk':'Boss material · the Blacksmith can make a Tusk Spear','Golem Core':'Boss material · the Blacksmith can make Golem Plate','Wyrm Scale':'Boss material · the Blacksmith can make a Wyrmscale Blade','Tusk Spear':'ATK +16','Golem Plate':'DEF +12','Wyrmscale Blade':'ATK +26'};
const HEAL={'Healing Potion':50};
const TABS=[['food','Food'],['catch','Fish & Plants'],['mat','Materials'],['gear','Gear & Seeds'],['logs','Logs'],['friends','Villagers'],['furn','Furniture']];
let tab='food';
export function bagTab(d){const i=TABS.findIndex(t=>t[0]===tab);tab=TABS[(i+d+TABS.length)%TABS.length][0];AudioSys.sfx('ui');renderBag();}
function kindOf(n){if(n==='Chicken Feed'||n==='Fodder')return'mat';if(PROD_PRICE[n])return'food';if(n==='Milk Bucket'||n==='Sickle')return'gear';if(isMeal(n)||n==='Honey Bread'||HEAL[n]||(FORAGE[n]&&FORAGE[n].eat))return'food';if(FISH[n]||FORAGE[n])return'catch';if(GEAR.includes(n))return'gear';return'mat';}
export function renderBag(){const B=$('bagB');B.innerHTML='';const bn=bonus();
  const st=document.createElement('p');st.className='hs';st.textContent='Hero Lv'+HS.lv+' · HP '+HS.hp+'/'+HS.mhp+' · MP '+HS.mp+'/'+HS.mmp+' · ATK '+HS.atk+(bn.atk?'+'+bn.atk:'')+' · DEF '+HS.def+(bn.def?'+'+bn.def:'')+' · EXP '+HS.exp+'/'+20*HS.lv+' · '+INV.gold+' G';B.appendChild(st);
  const items=Object.entries(INV.items).filter(([,v])=>v>0),cnt={food:ALL_CROPS.filter(k=>INV.crop[k]>0).length,catch:0,mat:0,gear:0};for(const [n] of items)if(!EGGS[n])cnt[kindOf(n)]++;else cnt.mat++;
  const tb=document.createElement('div');tb.className='btabs';B.appendChild(tb);
  for(const [k,l] of TABS){const b=document.createElement('button');b.className=tab===k?'on':'';b.textContent=l+(cnt[k]?' '+cnt[k]:'');b.onclick=()=>{tab=k;AudioSys.sfx('ui');renderBag();};tb.appendChild(b);}
  const body=document.createElement('div');body.className='bbody';B.appendChild(body);
  const sec=t=>{if(t){const h=document.createElement('h3');h.textContent=t;body.appendChild(h);}const d=document.createElement('div');d.className='grid';body.appendChild(d);return d;};
  const note=(d,t)=>{const e=document.createElement('small');e.textContent=t;d.appendChild(e);};
  const cell=(d,img,name,qty,sub,btn,fn)=>{const c=document.createElement('div');c.className='cell';const i=document.createElement('img');i.src=img;i.alt='';c.appendChild(i);const t=document.createElement('div');const b=document.createElement('b');b.textContent=name+(qty!=null?' ×'+qty:'');t.appendChild(b);
    if(sub){const s=document.createElement('small');s.textContent=sub;t.appendChild(s);}c.appendChild(t);if(btn){const x=document.createElement('button');x.textContent=btn;x.onclick=fn;c.appendChild(x);}d.appendChild(c);};
  const itemCell=(d,n,v)=>{if(EGGS[n])cell(d,EICONS[n]||(EICONS[n]=eggIcon(MONS[EGGS[n]].el).toDataURL()),n,v,'Found on an expedition · hatches into a Lv1 '+MONS[EGGS[n]].name,'Hatch',()=>hatch(n));
    else if(isMeal(n))cell(d,icon(n),n,v,mealDesc(n),'Eat',()=>eatMeal(n));
    else if(FORAGE[n])cell(d,icon(n),n,v,'Wild '+FORAGE[n].kind+(FORAGE[n].spice?' · kitchen spice':'')+' · sells for '+FORAGE[n].price+' G'+(FORAGE[n].eat?' · Fullness +'+FORAGE[n].eat:''),FORAGE[n].eat?'Eat':null,()=>{if(eat(FORAGE[n].eat,0))INV.items[n]--;});
    else if(n==='Honey Bread')cell(d,icon(n),n,v,'Fullness +45 · HP +20','Eat',()=>{if(eat(45,20))INV.items[n]--;});
    else if(HEAL[n])cell(d,icon(n),n,v,'Restores '+HEAL[n]+' HP','Use',()=>{if(HS.hp>=HS.mhp){toast('HP is already full');AudioSys.sfx('deny');return;}INV.items[n]--;HS.hp=Math.min(HS.mhp,HS.hp+HEAL[n]);AudioSys.sfx('heal');hud();});
    else cell(d,icon(n),n,v,DESC[n]||(FISH[n]?RAR[FISH[n].rar].name+' fish · sells for '+FISH[n].price+' G · cook it at home':ORE_PRICE[n]?'From the Old Mine · the Blacksmith uses it · sells for '+ORE_PRICE[n]+' G':''));};
  const list=(title,arr,empty)=>{const d=sec(title);if(!arr.length){note(d,empty);return;}for(const [n,v] of arr)itemCell(d,n,v);};
  if(tab==='food'){let d=sec('Harvest');const cr=ALL_CROPS.filter(k=>INV.crop[k]>0);if(!cr.length)note(d,'Nothing yet. Harvest in the field with the Hand tool.');
      for(const k of cr){const fav=Object.values(MONS).find(m=>m.food===k);cell(d,icon(FOODN[k]),FOODN[k],INV.crop[k],(fav?fav.name+'’s favourite · ':'')+'sells for '+CROP[k].sell+' G · Fullness +15','Eat',()=>{if(eat(15,0))INV.crop[k]--;});}
    list('Meals & snacks',items.filter(([n])=>kindOf(n)==='food'&&!HEAL[n]),'Cook at home (kitchen) or buy bread at Hilda’s Bakery.');
    const po=items.filter(([n])=>HEAL[n]);if(po.length)list('Potions',po,'');}
  else if(tab==='catch'){list('Fish',items.filter(([n])=>FISH[n]),'Catch fish with a rod (hotbar 9).');list('Wild plants',items.filter(([n])=>FORAGE[n]&&!FORAGE[n].eat),'Pick wild plants with E. Each map grows its own.');}
  else if(tab==='mat'){const m=items.filter(([n])=>kindOf(n)==='mat');list('Ores & stone',m.filter(([n])=>ORE_PRICE[n]),'Mine rocks in the Old Mine.');list('Wood & crafting',m.filter(([n])=>!ORE_PRICE[n]&&!EGGS[n]),'Chop marked trees; boss materials appear here too.');
    const eg=m.filter(([n])=>EGGS[n]);if(eg.length)list('Eggs',eg,'');}
  else if(tab==='gear'){let d=sec('Equipment');const g=items.filter(([n])=>GEAR.includes(n));if(!g.length)note(d,'Buy weapons at the Blacksmith.');for(const [n,v] of g)itemCell(d,n,v);
    d=sec('Tools');for(const k of ['hoe','axe','pick'])if(INV.tools[k])cell(d,icon(toolName(k)),toolName(k),null,TOOLTAB[k][INV.tools[k]].desc);cell(d,icon('Watering Can'),'Watering Can',null,'Water '+INV.water+'/30');
    const s=curSeason();d=sec('Seeds · '+SEASONS[s]+' (hotbar 4–6)');for(const k of SEASON_CROPS[s])cell(d,icon(CROP[k].name+' Seeds'),CROP[k].name+' Seeds',INV.seed[k]||0,'Grows in '+CROP[k].seasons.map(i=>SEASONS[i]).join(', '));
    const off=ALL_CROPS.filter(k=>!SEASON_CROPS[s].includes(k)&&INV.seed[k]>0);if(off.length){d=sec('Seeds for other seasons');for(const k of off)cell(d,icon(CROP[k].name+' Seeds'),CROP[k].name+' Seeds',INV.seed[k],'Plant in '+CROP[k].seasons.map(i=>SEASONS[i]).join(', '));}}
  else if(tab==='logs'){let d=sec('Fishing · '+fishLvText());note(d,'Every catch gives fishing EXP. Higher levels make bites easier to hit and fish easier to reel in.');
    d=sec('Fishing log ('+Object.keys(INV.fishLog).length+'/'+Object.keys(FISH).length+')');for(const n of Object.keys(FISH)){const c=INV.fishLog[n];cell(d,c?icon(n):UNKNOWN(),c?n:'???',c||null,fishHint(n));}
    const L=INV.forageLog||{};d=sec('Plant log ('+Object.keys(L).length+'/'+Object.keys(FORAGE).length+')');for(const n of Object.keys(FORAGE)){const c=L[n];cell(d,c?icon(n):UNKNOWN(),c?n:'???',c||null,c?forageHint(n):FORAGE[n].where.split('.')[0]);}}
  else if(tab==='friends'){const d=sec('');for(const [vid,V] of Object.entries(VILL)){const F=fr(vid),K={love:[],like:[],bad:[],hate:[]};for(const [it,t] of Object.entries(F.known))if(K[t])K[t].push(it);
      const known=['love','like','bad','hate'].filter(t=>K[t].length).map(t=>TNAME[t]+': '+K[t].join(', ')).join(' · ');
      cell(d,PORT[vid]||(PORT[vid]=portrait(V.kind)),V.name+'  '+heartStr(vid),null,(F.gd===GS.day?'Gift given today ✓ · ':'')+(known||'Favourite gifts: not discovered yet'));}
    note(d,'Talk once a day and give one gift a day. Nobody tells you their favourites: watch how they react.');}
  else if(tab==='furn'){const d=sec(houseName());const home=isHome(GS.M),L=Object.entries(INV.furn).filter(([,v])=>v>0);
    for(const [id,v] of L)cell(d,FICONS[id]||(FICONS[id]=furnIcon(id).toDataURL()),FURN[id].name,v,home?(FURN[id].layer==='wall'?'Face the back wall, then Place':'Face an empty spot, then Place'):'Place it inside your house',home?'Place':null,()=>{toggleBag(false);placeFurn(id);});
    note(d,L.length?'Pick placed furniture up again with Space.':'Order furniture, a kitchen and house upgrades from Wendel the carpenter (north-west hill of the village).');}}
$('bagb').onclick=()=>toggleBag();$('bagX').onclick=()=>toggleBag(false);
