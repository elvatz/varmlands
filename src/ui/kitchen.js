/* W8 – Kitchen window: fill the pot, choose a method, play three timing steps, get a dish (or Mystery Mush). */
import {GS} from '../core/state.js';
import {AudioSys} from '../systems/audio.js';
import {INV} from '../systems/player.js';
import {CROPS,FOODN} from '../systems/battle.js';
import {FISH} from '../systems/fishing.js';
import {FORAGE} from '../systems/forage.js';
import {METHODS,QNAME,RECIPES,dishStars,isSpice,judgePot,label,learnRecipe,mealDesc,recipeKnown} from '../systems/cooking.js';
import {itemIcon} from '../art/art.js';
import {hud,toast} from './hud.js';

export let kitchenOpen=false;
const ICON={};const icon=n=>ICON[n]||(ICON[n]=itemIcon(n).toDataURL());
const POT_MAX=6;let pot={},method='boil',cook=null,el=null;
const nameOf=k=>CROPS.includes(k)?FOODN[k]:k;
const have=k=>CROPS.includes(k)?INV.crop[k]||0:INV.items[k]||0;
const potN=()=>Object.values(pot).reduce((a,b)=>a+b,0);
function mk(tag,cls,txt,parent){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(parent)parent.appendChild(e);return e;}
function root(){if(el)return el;el=mk('div',null,null,document.body);el.id='kitchen';el.innerHTML='<div class="box"><header><b>Kitchen</b><span class="meth"></span><button class="x">Close</button></header><div class="kb"></div></div>';
  el.querySelector('.x').onclick=()=>closeKitchen();return el;}
export function openKitchen(){kitchenOpen=true;pot={};cook=null;root().classList.add('show');AudioSys.sfx('ui');render();}
export function closeKitchen(){if(cook&&cook.st==='play')return;kitchenOpen=false;cook=null;if(el)el.classList.remove('show');hud();}

function ingredients(){const L=[];for(const k of CROPS)if(INV.crop[k]>0)L.push(['Vegetables',k]);
  for(const [n,q] of Object.entries(INV.items)){if(!(q>0))continue;if(FISH[n])L.push(['Fish',n]);else if(isSpice(n))L.push(['Spices & herbs',n]);else if(FORAGE[n])L.push(['Wild food',n]);else if(n==='Flour'||n==='Honey Bread'||/^(Large |Golden )?(Egg|Milk)$/.test(n))L.push(['Pantry',n]);}
  return L;}
function render(){const B=el.querySelector('.kb');B.innerHTML='';const M=el.querySelector('.meth');M.innerHTML='';
  if(cook)return renderCook(B);
  for(const [k,m] of Object.entries(METHODS)){const b=mk('button',method===k?'on':'',m.name+' · '+m.tool,M);b.onclick=()=>{method=k;AudioSys.sfx('ui');render();};}
  const cols=mk('div','cols',null,B),left=mk('div','col',null,cols),mid=mk('div','col pot',null,cols),right=mk('div','col book',null,cols);
  // bag ingredients
  mk('h3',null,'Ingredients',left);const groups={};for(const [g,k] of ingredients())(groups[g]||(groups[g]=[])).push(k);
  if(!Object.keys(groups).length)mk('small',null,'Nothing to cook with. Harvest crops, fish, or pick wild plants.',left);
  for(const [g,L] of Object.entries(groups)){mk('div','grp',g,left);const w=mk('div','ing',null,left);for(const k of L){const left_=have(k)-(pot[k]||0);const b=mk('button',null,null,w);b.disabled=left_<=0||potN()>=POT_MAX;
      const i=mk('img',null,null,b);i.src=icon(nameOf(k));mk('span',null,nameOf(k)+' ×'+left_,b);b.title=FORAGE[k]&&FORAGE[k].spice?'Spice':'';b.onclick=()=>{pot[k]=(pot[k]||0)+1;AudioSys.sfx('seed');render();};}}
  // pot
  mk('h3',null,METHODS[method].tool+' ('+potN()+'/'+POT_MAX+')',mid);const slots=mk('div','slots',null,mid);
  for(const [k,q] of Object.entries(pot))for(let i=0;i<q;i++){const s=mk('button','slot',null,slots);const im=mk('img',null,null,s);im.src=icon(nameOf(k));s.title='Take out '+nameOf(k);s.onclick=()=>{if(!--pot[k])delete pot[k];render();};}
  for(let i=potN();i<POT_MAX;i++)mk('span','slot empty',null,slots);
  mk('small',null,'Tap an ingredient to add it, tap the pot to take it out. Spices go in on top of a recipe.',mid);
  const go=mk('button','go','Start cooking ('+METHODS[method].name+')',mid);go.disabled=!potN();go.onclick=startCook;
  // recipe book
  mk('h3',null,'Recipe book',right);for(const r of RECIPES){const kn=recipeKnown(r),d=mk('div','rec'+(kn?'':' unk'),null,right);
    const h=mk('div','rh',null,d);const im=mk('img',null,null,h);im.src=icon(kn?r.out:'?');mk('b',null,kn?r.out:'???',h);mk('em',null,METHODS[r.m].name,h);
    if(kn){mk('small',null,Object.entries(r.need).map(([n,q])=>q+'× '+label(n)).join(', '),d);const sp=(INV.spiceLog||{})[r.out]||[];mk('small','sp','Spices: '+(sp.length?sp.join(', '):'???')+(sp.length<r.spice.length?' · try a herb or two':''),d);
      const f=mk('button',null,'Fill',d);f.onclick=()=>fill(r);}
    else mk('small',null,r.hint,d);}}
function fill(r){pot={};method=r.m;for(const [n,q] of Object.entries(r.need)){if(n==='fish'){let k=q;for(const f of Object.keys(FISH).filter(f=>FISH[f].rar<2&&INV.items[f]>0)){const t=Math.min(k,INV.items[f]);if(t>0){pot[f]=(pot[f]||0)+t;k-=t;}}}else{const t=Math.min(q,have(n));if(t>0)pot[n]=t;}}
  const miss=Object.entries(r.need).some(([n,q])=>n==='fish'?Object.keys(pot).filter(f=>FISH[f]).reduce((a,f)=>a+pot[f],0)<q:(pot[n]||0)<q);if(miss){toast('You are missing some ingredients for '+r.out);AudioSys.sfx('deny');}else AudioSys.sfx('ui');render();}

/* ---- cooking steps: a marker swings across the heat bar; hit inside the sweet zone ---- */
function startCook(){if(!potN())return;for(const [k,q] of Object.entries(pot)){if(CROPS.includes(k))INV.crop[k]-=q;else INV.items[k]-=q;}
  cook={st:'play',pot,m:method,step:0,res:[],miss:0,t:0,t0:performance.now(),zone:newZone(0),fb:'',fbT:0};pot={};AudioSys.sfx('fire');render();requestAnimationFrame(loop);}
const newZone=i=>({c:.22+Math.random()*.56,w:[.26,.21,.16][i],sp:[2.3,2.9,3.6][i]});
function loop(now){if(!cook||cook.st!=='play')return;if(!(cook.fbT>0)){cook.t=(performance.now()-cook.t0)/1000;if(cook.t>7)hit(true);}
  const p=cook.fbT>0?cook.p:(cook.p=posAt()),mk_=el.querySelector('.mark');if(mk_)mk_.style.left=(p*100)+'%';requestAnimationFrame(loop);}
const posAt=()=>(1-Math.cos((performance.now()-cook.t0)/1000*cook.zone.sp))/2;
function hit(timeout){if(!cook||cook.st!=='play'||cook.fbT>0)return;cook.p=posAt();const d=Math.abs(cook.p-cook.zone.c),w=cook.zone.w,r=timeout?0:d<w/4?2:d<w/2?1:0;cook.res.push(r);if(!r)cook.miss++;
  cook.fb=r===2?'Perfect!':r===1?'Good':timeout?'Too slow…':'Missed!';cook.fbT=1;const c0=cook;setTimeout(()=>{if(cook===c0){cook.fbT=0;nextStep();}},700);AudioSys.sfx(r===2?'catch':r?'water':'deny');render();}
function nextStep(){if(cook.miss>=2||cook.step>=2){finish();return;}cook.step++;cook.t=0;cook.t0=performance.now();cook.zone=newZone(cook.step);render();}
function finish(){const j=judgePot(cook.pot,cook.m);let out,msg=[];
  if(cook.miss>=2){out='Mystery Mush';msg.push('The heat got away from you. Burnt to a crisp.');}
  else if(j.fail){out='Mystery Mush';msg.push(j.fail==='poison'?'The Red Cap Mushroom turned everything a worrying colour…':j.fail==='method'?'Those ingredients feel right, but not with this method.':'These ingredients don’t make any dish you know.');}
  else{const s=dishStars(j,cook.res);out=QNAME[s]+j.r.out;if(learnRecipe(j.r.out))msg.push('New recipe learned: '+j.r.out+'!');
    const used=j.spices;const good=used.filter(n=>j.r.spice.includes(n)),bad=used.filter(n=>!j.r.spice.includes(n));
    if(good.length){const L=(INV.spiceLog=INV.spiceLog||{})[j.r.out]=INV.spiceLog[j.r.out]||[];for(const n of good)if(!L.includes(n))L.push(n);msg.push('The '+good.join(' and ')+' really bring'+(good.length>1?'':'s')+' it together!');}
    if(bad.length)msg.push('The '+bad.join(' and ')+' clash'+(bad.length>1?'':'es')+' with the dish.');if(s===3)msg.push('A gourmet dish!');}
  INV.items[out]=(INV.items[out]||0)+1;cook.st='done';cook.out=out;cook.msg=msg;AudioSys.sfx(out==='Mystery Mush'?'lose':'win');render();hud();}
function renderCook(B){const m=METHODS[cook.m];
  if(cook.st==='play'){mk('h3',null,m.tool+' · step '+(cook.step+1)+'/3 · '+m.steps[cook.step],B);const bar=mk('div','heat',null,B);const z=mk('div','zone',null,bar);z.style.left=((cook.zone.c-cook.zone.w/2)*100)+'%';z.style.width=(cook.zone.w*100)+'%';
    const zp=mk('div','zone p',null,bar);zp.style.left=((cook.zone.c-cook.zone.w/4)*100)+'%';zp.style.width=(cook.zone.w/2*100)+'%';mk('div','mark',null,bar).style.left=((cook.p||0)*100)+'%';
    mk('div','fb',cook.fb||'Press Space (or tap) when the marker is in the gold zone',B);mk('div','dots',cook.res.map(r=>r===2?'●':r?'◐':'○').join(' '),B);const b=mk('button','go','Now!',B);b.onclick=()=>hit(false);}
  else{const r=mk('div','result',null,B);const im=mk('img',null,null,r);im.src=icon(cook.out);mk('b',null,cook.out,r);mk('small',null,mealDesc(cook.out),r);for(const t of cook.msg)mk('p',null,t,B);
    const a=mk('button','go','Cook again',B);a.onclick=()=>{cook=null;render();};const c=mk('button',null,'Close',B);c.onclick=()=>closeKitchen();}}
export function kitchenKey(code){if(cook&&cook.st==='play'){if(code==='Space'||code==='KeyE'||code==='Enter'||code==='KeyF')hit(false);return;}if(code==='Escape'||code==='KeyE')closeKitchen();}
export const kitchenState=()=>cook;
