/* Shop tables and the buy/sell window. */
import {AudioSys} from './audio.js';
import {$} from '../core/dom.js';
import {INV,QUEST} from './player.js';
import {hud,toast} from '../ui/hud.js';
import {canForge,forge,forgeList,recipeDesc,recipeName} from './smithy.js';
import {refreshToolIcons} from './farming.js';

/* ================= TOKO ================= */
export const SHOPS={item:{title:'Item Shop',buy:[['seed:lobak','Turnip Seeds','Grows in 3 days. Sells for 45 G.',20],['seed:tomat','Tomato Seeds','Grows in 3 days. Sells for 70 G.',35],['seed:labu','Pumpkin Seeds','Grows in 3 days. Sells for 95 G.',45],['item:Healing Potion','Healing Potion','Restores 50 HP.',50],['item:Lantern','Lantern','For exploring caves.',80]],
    sell:[['crop:lobak','Turnip',45],['crop:tomat','Tomato',70],['crop:labu','Pumpkin',95]]},
  bakery:{title:'Bakery',buy:[['trade:Flour:Honey Bread:3','Trade Flour → 3 Honey Bread','Bring flour from the mill.',0],['item:Honey Bread','Honey Bread','Fullness +45, HP +20.',15]],sell:[]},
  weapon:{title:'Blacksmith',buy:[['item:Iron Sword','Iron Sword','ATK +12',320],['item:Hunter’s Bow','Hunter’s Bow','ATK +9, ranged',280],['item:Wooden Shield','Wooden Shield','DEF +6',160],['item:Iron Helm','Iron Helm','DEF +4',210],['item:Woodcutter’s Axe','Woodcutter’s Axe','ATK +10, a heavy battle axe',260]],sell:[],forge:true}};
export let shopOpen=null,shopTab='buy';
function invCount(key){const [t,n,o]=key.split(':');return t==='seed'?INV.seed[n]:t==='crop'?INV.crop[n]:t==='trade'?(INV.items[o]||0):(INV.items[n]||0);}
export function openShop(id){shopOpen=id;shopTab=SHOPS[id].forge?'forge':'buy';renderShop();$('shop').classList.add('show');AudioSys.sfx('ui');}
export function closeShop(){shopOpen=null;$('shop').classList.remove('show');}
function renderShop(){const S=SHOPS[shopOpen];$('shopT').textContent=S.title;$('shopG').textContent=INV.gold+' G';
  $('tabSell').style.display=S.sell.length?'':'none';$('tabForge').style.display=S.forge?'':'none';for(const t of ['Buy','Sell','Forge'])$('tab'+t).classList.toggle('on',shopTab===t.toLowerCase());
  const list=$('shopL');list.innerHTML='';if(shopTab==='forge'){renderForge(list);return;}const rows=shopTab==='buy'?S.buy:S.sell;
  for(const r of rows){const li=document.createElement('li'),b=document.createElement('button');const name=r[1],price=shopTab==='buy'?r[3]:r[2],desc=shopTab==='buy'?r[2]:'You have: '+invCount(r[0]);
    li.innerHTML='<div><b></b><small></small></div><span class="pr"></span>';li.querySelector('b').textContent=name;li.querySelector('small').textContent=desc+(shopTab==='buy'?' · owned '+invCount(r[0]):'');li.querySelector('.pr').textContent=r[0].startsWith('trade:')?'1 Flour':price+' G';
    b.textContent=shopTab==='buy'?'Buy':'Sell';b.onclick=()=>{trade(r);};li.appendChild(b);list.appendChild(li);}}
function trade(r){const key=r[0],[t,n,o,q]=key.split(':');
  if(t==='trade'){if(!INV.items[n]){AudioSys.sfx('deny');toast('You have no '+n);return;}INV.items[n]--;INV.items[o]=(INV.items[o]||0)+(+q);QUEST.bread=true;toast('Traded '+n+' for '+q+' '+o);AudioSys.sfx('coin');renderShop();hud();return;}
  if(shopTab==='buy'){const pr=r[3];if(INV.gold<pr){AudioSys.sfx('deny');toast('Not enough gold');return;}INV.gold-=pr;if(t==='seed')INV.seed[n]++;else INV.items[n]=(INV.items[n]||0)+1;toast('Bought '+r[1]);}
  else{if(!INV.crop[n]){AudioSys.sfx('deny');toast('You have no '+r[1]);return;}INV.crop[n]--;INV.gold+=r[2];toast('Sold '+r[1]+' +'+r[2]+' G');}
  AudioSys.sfx('coin');renderShop();hud();}
/* Forge tab: recipes from bag contents + gold (see smithy.js) */
function renderForge(list){const R=forgeList();
  if(!R.length){const li=document.createElement('li');li.innerHTML='<div><b>Nothing left to forge</b><small>Your tools are the best I can make until the mine opens.</small></div>';list.appendChild(li);return;}
  for(const r of R){const li=document.createElement('li'),b=document.createElement('button'),ok=canForge(r);
    li.innerHTML='<div><b></b><small></small><small class="need"></small></div><span class="pr"></span>';li.querySelector('b').textContent=recipeName(r);li.querySelector('small').textContent=recipeDesc(r);
    const nd=li.querySelector('.need');for(const [n,q] of Object.entries(r.need)){const have=INV.items[n]||0,sp=document.createElement('span');sp.className=have>=q?'ok':'no';sp.textContent=n+' '+have+'/'+q;nd.appendChild(sp);}
    const pr=li.querySelector('.pr');pr.textContent=r.gold+' G';if(INV.gold<r.gold)pr.classList.add('no');
    b.textContent=r.tool?'Upgrade':'Forge';b.disabled=!ok;b.onclick=()=>{if(!forge(r)){AudioSys.sfx('deny');toast('Not enough materials or gold');return;}AudioSys.sfx('catch');toast('Forged: '+recipeName(r));refreshToolIcons();renderShop();hud();};
    li.appendChild(b);list.appendChild(li);}}
$('tabForge').onclick=()=>{shopTab='forge';renderShop();};$('tabBuy').onclick=()=>{shopTab='buy';renderShop();};$('tabSell').onclick=()=>{shopTab='sell';renderShop();};$('shopX').onclick=closeShop;
