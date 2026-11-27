/* Shop tables and the buy/sell window. */
import {AudioSys} from './audio.js';
import {$} from '../core/dom.js';
import {INV,QUEST} from './player.js';
import {hud,toast} from '../ui/hud.js';
import {canForge,forge,forgeList,recipeDesc,recipeName} from './smithy.js';
import {refreshToolIcons} from './farming.js';
import {FISH} from './fishing.js';
import {ORE_PRICE} from './mining.js';

/* ================= TOKO ================= */
export const SHOPS={item:{title:'Item Shop',buy:[['seed:lobak','Turnip Seeds','Grows in 3 days. Sells for 45 G.',20],['seed:tomat','Tomato Seeds','Grows in 3 days. Sells for 70 G.',35],['seed:labu','Pumpkin Seeds','Grows in 3 days. Sells for 95 G.',45],['item:Healing Potion','Healing Potion','Restores 50 HP.',50],['item:Lantern','Lantern','Lights your way on the dark floors of the Old Mine.',80],['item:Fishing Rod','Fishing Rod','Fish in rivers, the forest pond and mountain lakes. Hotbar 9.',150]],
    sell:[['crop:lobak','Turnip',45],['crop:tomat','Tomato',70],['crop:labu','Pumpkin',95]]},
  bakery:{title:'Bakery',buy:[['trade:Flour:Honey Bread:3','Trade Flour → 3 Honey Bread','Bring flour from the mill.',0],['item:Honey Bread','Honey Bread','Fullness +45, HP +20.',15],['item:Rye Roll','Rye Roll','Fullness +25, HP +5. A cheap snack.',8]],sell:[],tabs:['buy','bake']},
  weapon:{title:'Blacksmith',buy:[['item:Iron Sword','Iron Sword','ATK +12',320],['item:Hunter’s Bow','Hunter’s Bow','ATK +9, ranged',280],['item:Wooden Shield','Wooden Shield','DEF +6',160],['item:Iron Helm','Iron Helm','DEF +4',210],['item:Woodcutter’s Axe','Woodcutter’s Axe','ATK +10, a heavy battle axe',260]],sell:[],tabs:['forge','buy']},
  carpenter:{title:'Carpenter',tabs:['house','furniture']},kitchen:{title:'Kitchen',tabs:['cook']},lift:{title:'Mine Lift',tabs:['lift']},board:{title:'Expedition Board',tabs:['exped','reports']}};
export let shopOpen=null,shopTab='buy';
function invCount(key){const [t,n,o]=key.split(':');return t==='seed'?INV.seed[n]:t==='crop'?INV.crop[n]:t==='trade'?(INV.items[o]||0):(INV.items[n]||0);}
/* Tabs: a shop lists its tab keys in `tabs` (default: buy, plus sell if it has a sell list).
   Other systems add tab renderers with registerTab(key,label,render). */
const TABS={buy:{label:'Buy',render:list=>tradeRows(list)},sell:{label:'Sell',render:list=>tradeRows(list)},forge:{label:'Forge',render:list=>renderForge(list)}};
export function registerTab(key,label,render){TABS[key]={label,render};}
const tabsOf=S=>S.tabs||['buy'].concat(S.sell&&S.sell.length?['sell']:[]);
export function openShop(id){shopOpen=id;shopTab=tabsOf(SHOPS[id])[0];renderShop();$('shop').classList.add('show');AudioSys.sfx('ui');}
export function closeShop(){shopOpen=null;$('shop').classList.remove('show');}
export function renderShop(){if(!shopOpen)return;const S=SHOPS[shopOpen];$('shopT').textContent=S.title;$('shopG').textContent=INV.gold+' G';
  const T=$('shopTabs');T.innerHTML='';for(const key of tabsOf(S)){const b=document.createElement('button');b.textContent=TABS[key].label;b.className=shopTab===key?'on':'';b.onclick=()=>{shopTab=key;renderShop();};T.appendChild(b);}
  const list=$('shopL');list.innerHTML='';TABS[shopTab].render(list);}
/* one list row: {title, desc, need:[[name,have,need]], price, btn, enabled, onClick} */
export function shopRow(list,o){const li=document.createElement('li');li.innerHTML='<div><b></b><small></small><small class="need"></small></div><span class="pr"></span>';
  li.querySelector('b').textContent=o.title;li.querySelector('small').textContent=o.desc||'';
  const nd=li.querySelector('.need');for(const [n,have,q] of o.need||[]){const sp=document.createElement('span');sp.className=have>=q?'ok':'no';sp.textContent=n+' '+have+'/'+q;nd.appendChild(sp);}
  const pr=li.querySelector('.pr');if(o.price!=null){pr.textContent=o.price+' G';if(INV.gold<o.price)pr.classList.add('no');}else if(o.tag)pr.textContent=o.tag;
  if(o.btn){const b=document.createElement('button');b.textContent=o.btn;b.disabled=!o.enabled;b.onclick=o.onClick;li.appendChild(b);}else li.appendChild(document.createElement('span'));
  list.appendChild(li);return li;}
/* the Item Shop also buys fish and ore, listing only what you carry */
const sellExtra=()=>Object.entries(FISH).map(([n,F])=>['item:'+n,n,F.price]).concat(Object.entries(ORE_PRICE).map(([n,p])=>['item:'+n,n,p])).filter(r=>INV.items[r[1]]>0);
function tradeRows(list){const S=SHOPS[shopOpen],rows=shopTab==='buy'?S.buy:S.sell.concat(shopOpen==='item'?sellExtra():[]);
  for(const r of rows){const li=document.createElement('li'),b=document.createElement('button');const name=r[1],price=shopTab==='buy'?r[3]:r[2],desc=shopTab==='buy'?r[2]:'You have: '+invCount(r[0]);
    li.innerHTML='<div><b></b><small></small></div><span class="pr"></span>';li.querySelector('b').textContent=name;li.querySelector('small').textContent=desc+(shopTab==='buy'?' · owned '+invCount(r[0]):'');li.querySelector('.pr').textContent=r[0].startsWith('trade:')?'1 Flour':price+' G';
    b.textContent=shopTab==='buy'?'Buy':'Sell';b.onclick=()=>{trade(r);};li.appendChild(b);list.appendChild(li);}}
function trade(r){const key=r[0],[t,n,o,q]=key.split(':');
  if(t==='trade'){if(!INV.items[n]){AudioSys.sfx('deny');toast('You have no '+n);return;}INV.items[n]--;INV.items[o]=(INV.items[o]||0)+(+q);QUEST.bread=true;toast('Traded '+n+' for '+q+' '+o);AudioSys.sfx('coin');renderShop();hud();return;}
  if(shopTab==='buy'){const pr=r[3];if(INV.gold<pr){AudioSys.sfx('deny');toast('Not enough gold');return;}INV.gold-=pr;if(t==='seed')INV.seed[n]++;else INV.items[n]=(INV.items[n]||0)+1;toast('Bought '+r[1]);}
  else{const B=t==='item'?INV.items:INV.crop;if(!B[n]){AudioSys.sfx('deny');toast('You have no '+r[1]);return;}B[n]--;INV.gold+=r[2];toast('Sold '+r[1]+' +'+r[2]+' G');}
  AudioSys.sfx('coin');renderShop();hud();}
/* Forge tab: recipes from bag contents + gold (see smithy.js) */
function renderForge(list){const R=forgeList();
  if(!R.length){shopRow(list,{title:'Nothing left to forge',desc:'Your tools are the best I can make until the mine opens.'});return;}
  for(const r of R)shopRow(list,{title:recipeName(r),desc:recipeDesc(r),need:Object.entries(r.need).map(([n,q])=>[n,INV.items[n]||0,q]),price:r.gold,btn:r.tool?'Upgrade':'Forge',enabled:canForge(r),
    onClick:()=>{if(!forge(r)){AudioSys.sfx('deny');toast('Not enough materials or gold');return;}AudioSys.sfx('catch');toast('Forged: '+recipeName(r));refreshToolIcons();renderShop();hud();}});}
$('shopX').onclick=closeShop;
