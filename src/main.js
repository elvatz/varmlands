import * as THREE from 'three';
import {GS} from './core/state.js';
import {HERO,cv} from './art/chars.js';
import {barrelTex,crateTex,itemIcon,monSpr,paintFieldTile,toolIcon} from './art/art.js';
import {AudioSys} from './systems/audio.js';
import {Battle,FOODN,MONS,mkMon} from './systems/battle.js';
import {$,clampN,setLoad,tick} from './core/dom.js';
import {COL,FOGC,STD,TX,U,camera,renderer,scene} from './core/renderer.js';
import {SHADOW_TEX,baseMaterials} from './core/geom.js';
import {mkChar,setFrame} from './core/sprites.js';
import {burst,initParticles,updParticles} from './core/particles.js';
import {BGU,bloom,buildBG,buildPost,composer,grade,onResize,tiltH,tiltV} from './core/post.js';
import {ZD,keys,pad,postOn,runBtn,setZoom,tiltOn,zoomT} from './core/input.js';
import {MAPS,groundH,tryMove,updSmoke} from './maps/common.js';
import './maps/buildings.js';
import './maps/village.js';
import './maps/farm.js';
import './maps/forest.js';
import {INTS} from './maps/interiors.js';
import {BUILD,buildMap,goMap,showZone} from './maps/index.js';
import {SPOT} from './maps/spots.js';

/* ================= PETA 2: RUMAH & LADANG ================= */
export const FB={x0:-12,z0:-6,w:30,h:20};
export const FIELD={till:new Uint8Array(600),wet:new Uint8Array(600),crop:new Array(600).fill(''),stage:new Uint8Array(600)};
export let cropMeshes={};

/* ================= SAVE / LOAD (localStorage) ================= */
const SAVE_KEY='aetherion-willowmere-v1';
export function saveGame(){try{if(!hero||!GS.M)return;const d={v:1,day,tmin,hunger,tool:GS.tool,INV,HS,QUEST,field:{till:Array.from(FIELD.till),wet:Array.from(FIELD.wet),crop:FIELD.crop,stage:Array.from(FIELD.stage)},map:GS.M.id,x:hero.x,z:hero.z};localStorage.setItem(SAVE_KEY,JSON.stringify(d));}catch(e){}}
function loadGame(){try{const d=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(!d||d.v!==1)return null;day=d.day;tmin=d.tmin;hunger=d.hunger;GS.tool=d.tool||1;Object.assign(INV,d.INV);Object.assign(HS,d.HS);Object.assign(QUEST,d.QUEST);
  FIELD.till.set(d.field.till);FIELD.wet.set(d.field.wet);FIELD.stage.set(d.field.stage);d.field.crop.forEach((c,i)=>FIELD.crop[i]=c||'');return d;}catch(e){return null;}}
setInterval(()=>{if(hero&&!GS.busy&&!Battle.active)saveGame();},20000);addEventListener('visibilitychange',()=>{if(document.hidden)saveGame();});
{let armed=0;$('resetb').onclick=()=>{if(!armed){armed=1;$('resetb').textContent='Click again to erase save';setTimeout(()=>{armed=0;$('resetb').textContent='New game';},4000);}else{try{localStorage.removeItem(SAVE_KEY);}catch(e){}location.hash='';location.reload();}};}

/* ================= SISTEM LADANG ================= */
export const INV={gold:500,seed:{lobak:12,tomat:6,labu:4},crop:{lobak:3,tomat:3,labu:3},items:{'Healing Potion':2,'Honey Bread':1},water:30,mon:[],partner:-1};
const QUEST={step:0,bread:false};let tmin=360,hunger=70,night=0,hemi=null;
export const HS={name:'Hero',lv:1,exp:0,hp:60,mhp:60,mp:20,mmp:20,atk:10,def:4,spd:6};
const bonus=()=>({atk:Math.max(0,INV.items['Iron Sword']?12:0,INV.items['Woodcutter’s Axe']?10:0,INV.items['Hunter’s Bow']?9:0),def:(INV.items['Wooden Shield']?6:0)+(INV.items['Iron Helm']?4:0)});
let day=1;const TOOLS=['hand','hoe','can','lobak','tomat','labu'],TOOLN={hand:'Hand / Harvest',hoe:'Hoe',can:'Watering Can',lobak:'Turnip Seeds',tomat:'Tomato Seeds',labu:'Pumpkin Seeds'};
function fieldIdx(x,z){const tx=Math.floor(x-FB.x0),tz=Math.floor(z-FB.z0);if(tx<0||tz<0||tx>=FB.w||tz>=FB.h)return -1;return tz*FB.w+tx;}
function repaintTile(i){const g=GS.fieldCanvas.getContext('2d');paintFieldTile(g,i%FB.w,Math.floor(i/FB.w),{till:FIELD.till[i],wet:FIELD.wet[i],crop:FIELD.crop[i],stage:FIELD.stage[i]});GS.fieldTex.needsUpdate=true;}
const _m=new THREE.Matrix4(),_p=new THREE.Vector3(),_q=new THREE.Quaternion(),_s=new THREE.Vector3();
export function updCrop(i){const cr=FIELD.crop[i],st=FIELD.stage[i];for(const k in cropMeshes){const on=cr&&k===cr+st;const im=cropMeshes[k];_p.set(FB.x0+(i%FB.w)+.5,0,FB.z0+Math.floor(i/FB.w)+.62);const s=on?1:0;_s.set(s,s,s);_m.compose(_p,_q,_s);im.setMatrixAt(i,_m);im.instanceMatrix.needsUpdate=true;}}
function facing(){const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[hero.dir];return[hero.x+d[0]*.8,hero.z+d[1]*.8];}
export function useTool(){if(!hero||GS.M.id!=='farm'||talking||shopOpen||bagOpen||monOpen||millOpen||GS.busy)return;const [fx,fz]=facing(),k=TOOLS[GS.tool],i=fieldIdx(fx,fz);
  if(k==='can'&&GS.M.gh(fx,fz)<-5){INV.water=30;AudioSys.sfx('water');burst('drop',fx,-.6,fz,10);toast('Watering can refilled (30)');hud();return;}
  if(i<0){if(k!=='hand')toast('Use tools inside the field');AudioSys.sfx('deny');return;}
  const cx=FB.x0+(i%FB.w)+.5,cz=FB.z0+Math.floor(i/FB.w)+.5;
  if(k==='hoe'){if(FIELD.crop[i]){toast('There is a crop here');AudioSys.sfx('deny');return;}FIELD.till[i]=1;repaintTile(i);AudioSys.sfx('hoe');burst('dust',cx,.1,cz,12);tire(1.5);}
  else if(k==='can'){if(!INV.water){toast('Watering can is empty — refill at the river (east of the field)');AudioSys.sfx('deny');return;}if(!FIELD.till[i]){toast('Till the soil first');AudioSys.sfx('deny');return;}
    FIELD.wet[i]=1;INV.water--;repaintTile(i);AudioSys.sfx('water');burst('drop',cx,.6,cz,10);tire(.8);}
  else if(INV.seed[k]!=null){if(!FIELD.till[i]){toast('Till the soil first');AudioSys.sfx('deny');return;}if(FIELD.crop[i]){toast('Already planted');AudioSys.sfx('deny');return;}
    if(!INV.seed[k]){toast('Out of seeds — buy more at the Item Shop');AudioSys.sfx('deny');return;}INV.seed[k]--;FIELD.crop[i]=k;FIELD.stage[i]=0;repaintTile(i);updCrop(i);AudioSys.sfx('seed');tire(.5);}
  else if(k==='hand'){if(FIELD.crop[i]&&FIELD.stage[i]>=3){const c=FIELD.crop[i];INV.crop[c]++;FIELD.crop[i]='';FIELD.stage[i]=0;FIELD.till[i]=0;FIELD.wet[i]=0;repaintTile(i);updCrop(i);tire(.6);AudioSys.sfx('harvest');burst('leaf',cx,.6,cz,10);toast('+1 '+FOODN[c]+' (added to bag)');}
    else if(FIELD.crop[i]){toast('Not ready yet — water it and sleep to pass the day');}}
  hud();}
export async function sleep(force){if(GS.busy)return;GS.busy=true;talking=null;$('dlg').classList.remove('show');if(shopOpen)closeShop();toggleBag(false);toggleMon(false);const f=$('fade');f.querySelector('span').textContent=force?'Midnight… you collapse into sleep':'Zzz…';f.classList.add('on');AudioSys.sfx('sleep');await new Promise(r=>setTimeout(r,1300));
  day++;tmin=360;hunger=Math.max(20,hunger-20);for(const w of WORK.values())w.count=0;HS.hp=HS.mhp;HS.mp=HS.mmp;for(const m of INV.mon){m.hp=m.mhp;m.mp=m.mmp;}let grown=0;for(let i=0;i<600;i++){if(FIELD.crop[i]&&FIELD.wet[i]&&FIELD.stage[i]<3){FIELD.stage[i]++;grown++;}FIELD.wet[i]=0;if(FIELD.till[i]&&!FIELD.crop[i])FIELD.till[i]=0;if(GS.fieldCanvas)repaintTile(i);updCrop(i);}
  f.querySelector('span').textContent='Day '+day;await new Promise(r=>setTimeout(r,900));GS.busy=false;
  if(GS.M.id!=='in:home')await goMap('in:home',[-2.1,-1.4],'down');else{hero.x=-2.1;hero.z=-1.4;hero.dir='down';f.classList.remove('on');}
  saveGame();hud();toast(grown?grown+' crops grew overnight':'A bright morning. Don’t forget to water!');}

/* ================= TOKO ================= */
const SHOPS={item:{title:'Item Shop',buy:[['seed:lobak','Turnip Seeds','Grows in 3 days. Sells for 45 G.',20],['seed:tomat','Tomato Seeds','Grows in 3 days. Sells for 70 G.',35],['seed:labu','Pumpkin Seeds','Grows in 3 days. Sells for 95 G.',45],['item:Healing Potion','Healing Potion','Restores 50 HP.',50],['item:Lantern','Lantern','For exploring caves.',80]],
    sell:[['crop:lobak','Turnip',45],['crop:tomat','Tomato',70],['crop:labu','Pumpkin',95]]},
  bakery:{title:'Bakery',buy:[['trade:Flour:Honey Bread:3','Trade Flour → 3 Honey Bread','Bring flour from the mill.',0],['item:Honey Bread','Honey Bread','Fullness +45, HP +20.',15]],sell:[]},
  weapon:{title:'Blacksmith',buy:[['item:Iron Sword','Iron Sword','ATK +12',320],['item:Hunter’s Bow','Hunter’s Bow','ATK +9, ranged',280],['item:Wooden Shield','Wooden Shield','DEF +6',160],['item:Iron Helm','Iron Helm','DEF +4',210],['item:Woodcutter’s Axe','Woodcutter’s Axe','ATK +10, can chop wood',260]],sell:[]}};
export let shopOpen=null,shopTab='buy';
function invCount(key){const [t,n,o]=key.split(':');return t==='seed'?INV.seed[n]:t==='crop'?INV.crop[n]:t==='trade'?(INV.items[o]||0):(INV.items[n]||0);}
function openShop(id){shopOpen=id;shopTab='buy';renderShop();$('shop').classList.add('show');AudioSys.sfx('ui');}
export function closeShop(){shopOpen=null;$('shop').classList.remove('show');}
function renderShop(){const S=SHOPS[shopOpen];$('shopT').textContent=S.title;$('shopG').textContent=INV.gold+' G';
  $('tabSell').style.display=S.sell.length?'':'none';$('tabBuy').classList.toggle('on',shopTab==='buy');$('tabSell').classList.toggle('on',shopTab==='sell');
  const list=$('shopL');list.innerHTML='';const rows=shopTab==='buy'?S.buy:S.sell;
  for(const r of rows){const li=document.createElement('li'),b=document.createElement('button');const name=r[1],price=shopTab==='buy'?r[3]:r[2],desc=shopTab==='buy'?r[2]:'You have: '+invCount(r[0]);
    li.innerHTML='<div><b></b><small></small></div><span class="pr"></span>';li.querySelector('b').textContent=name;li.querySelector('small').textContent=desc+(shopTab==='buy'?' · owned '+invCount(r[0]):'');li.querySelector('.pr').textContent=r[0].startsWith('trade:')?'1 Flour':price+' G';
    b.textContent=shopTab==='buy'?'Buy':'Sell';b.onclick=()=>{trade(r);};li.appendChild(b);list.appendChild(li);}}
function trade(r){const key=r[0],[t,n,o,q]=key.split(':');
  if(t==='trade'){if(!INV.items[n]){AudioSys.sfx('deny');toast('You have no '+n);return;}INV.items[n]--;INV.items[o]=(INV.items[o]||0)+(+q);QUEST.bread=true;toast('Traded '+n+' for '+q+' '+o);AudioSys.sfx('coin');renderShop();hud();return;}
  if(shopTab==='buy'){const pr=r[3];if(INV.gold<pr){AudioSys.sfx('deny');toast('Not enough gold');return;}INV.gold-=pr;if(t==='seed')INV.seed[n]++;else INV.items[n]=(INV.items[n]||0)+1;toast('Bought '+r[1]);}
  else{if(!INV.crop[n]){AudioSys.sfx('deny');toast('You have no '+r[1]);return;}INV.crop[n]--;INV.gold+=r[2];toast('Sold '+r[1]+' +'+r[2]+' G');}
  AudioSys.sfx('coin');renderShop();hud();}
$('tabBuy').onclick=()=>{shopTab='buy';renderShop();};$('tabSell').onclick=()=>{shopTab='sell';renderShop();};$('shopX').onclick=closeShop;

/* ================= TAS (BACKPACK) ================= */
export let bagOpen=false;const ICONS={};const icon=n=>ICONS[n]||(ICONS[n]=itemIcon(n).toDataURL());const MONICON={};
export function toggleBag(f){bagOpen=f==null?!bagOpen:f;$('bag').classList.toggle('show',bagOpen);if(bagOpen){renderBag();AudioSys.sfx('ui');}}
function gainExp(o,exp,isHero){o.exp+=exp;let up=0;while(o.exp>=20*o.lv){o.exp-=20*o.lv;o.lv++;up++;if(isHero){o.mhp+=8;o.mmp+=3;o.atk+=2;o.def+=1;o.spd+=.5;}else{o.mhp+=6;o.atk+=2;o.def+=1;o.mmp+=1;}o.hp=o.mhp;o.mp=o.mmp;}return up;}
function renderBag(){const B=$('bagB');B.innerHTML='';const bn=bonus();
  const sec=t=>{const h=document.createElement('h3');h.textContent=t;B.appendChild(h);const d=document.createElement('div');d.className='grid';B.appendChild(d);return d;};
  const cell=(d,img,name,qty,sub,btn,fn)=>{const c=document.createElement('div');c.className='cell';const i=document.createElement('img');i.src=img;i.alt='';c.appendChild(i);const t=document.createElement('div');const b=document.createElement('b');b.textContent=name+(qty!=null?' ×'+qty:'');t.appendChild(b);
    if(sub){const s=document.createElement('small');s.textContent=sub;t.appendChild(s);}c.appendChild(t);if(btn){const x=document.createElement('button');x.textContent=btn;x.onclick=fn;c.appendChild(x);}d.appendChild(c);};
  const st=document.createElement('p');st.className='hs';st.textContent='Hero Lv'+HS.lv+' · HP '+HS.hp+'/'+HS.mhp+' · MP '+HS.mp+'/'+HS.mmp+' · ATK '+HS.atk+(bn.atk?'+'+bn.atk:'')+' · DEF '+HS.def+(bn.def?'+'+bn.def:'')+' · EXP '+HS.exp+'/'+20*HS.lv+' · '+INV.gold+' G';B.appendChild(st);
  let d=sec('Harvest');let any=false;for(const k of ['lobak','tomat','labu'])if(INV.crop[k]>0){any=true;const fav=Object.values(MONS).find(m=>m.food===k);cell(d,icon(FOODN[k]),FOODN[k],INV.crop[k],fav.name+"'s favorite. Fullness +"+(k==='labu'?20:15),'Eat',()=>{INV.crop[k]--;eat(k==='labu'?20:15,0);});}
  if(!any){const e=document.createElement('small');e.textContent='Nothing yet. Harvest in the field with the Hand tool.';d.appendChild(e);}
  d=sec('Items');const HEAL={'Healing Potion':50},EQ={'Wheat Sack':'Grind it at the mill (west of the village)','Flour':'Trade for bread at the Bakery','Iron Sword':'ATK +12 (equipped)','Hunter’s Bow':'ATK +9','Woodcutter’s Axe':'ATK +10','Wooden Shield':'DEF +6 (equipped)','Iron Helm':'DEF +4 (equipped)','Lantern':'Lights up caves'};any=false;
  for(const [n,v] of Object.entries(INV.items)){if(!v)continue;any=true;if(n==='Honey Bread')cell(d,icon(n),n,v,'Fullness +45 · HP +20','Eat',()=>{INV.items[n]--;eat(45,20);});else if(HEAL[n])cell(d,icon(n),n,v,'Restores '+HEAL[n]+' HP','Use',()=>{if(HS.hp>=HS.mhp){toast('HP is already full');AudioSys.sfx('deny');return;}INV.items[n]--;HS.hp=Math.min(HS.mhp,HS.hp+HEAL[n]);AudioSys.sfx('heal');hud();});else cell(d,icon(n),n,v,EQ[n]||'');}
  if(!any){const e=document.createElement('small');e.textContent='Empty. Buy at the Item Shop or the Blacksmith.';d.appendChild(e);}
  d=sec('Tools & seeds');cell(d,icon('Hoe'),'Hoe',null,'Tills the soil');cell(d,icon('Watering Can'),'Watering Can',null,'Water '+INV.water+'/30');for(const k of ['lobak','tomat','labu'])cell(d,icon(FOODN[k]+' Seeds'),FOODN[k]+' Seeds',INV.seed[k],'');
  d=sec('Monster friends ('+INV.mon.length+'/6)');{const e=document.createElement('small');e.textContent=INV.mon.length?'Open the Monster window (N) to pick a partner and assign farm work.':'None yet. In battle choose "Feed" and throw a monster its favorite food.';d.appendChild(e);}}
function eat(h,hp){hunger=Math.min(100,hunger+h);if(hp)HS.hp=Math.min(HS.mhp,HS.hp+hp);AudioSys.sfx('harvest');toast('Yum! Fullness +'+h);hud();}

/* ================= JENDELA MONSTER & TUGAS LADANG ================= */
const JOBS={mochi:{id:'water',name:'Watering',desc:'Waters dry tiles that have seeds or crops'},jamoo:{id:'harvest',name:'Harvesting',desc:'Picks ripe crops into your bag'}};
const WORK=new Map();export let monOpen=false;
export function toggleMon(f){monOpen=f==null?!monOpen:f;$('mon').classList.toggle('show',monOpen);if(monOpen){renderMon();AudioSys.sfx('ui');}}
function renderMon(){const B=$('monB');B.innerHTML='';if(!INV.mon.length){const p=document.createElement('p');p.textContent='No monster friends yet. Head to Ashenwood Glade (west of your home), then in battle choose "Feed" and throw their favorite food: Mochi loves Turnips, Jamoo loves Tomatoes, Bunhorn loves Pumpkins.';B.appendChild(p);return;}
  INV.mon.forEach((m,i)=>{const J=JOBS[m.type],on=INV.partner===i,w=WORK.get(m),c=document.createElement('div');c.className='mc'+(on||m.job?' on':'');
    const im=document.createElement('img');im.src=MONICON[m.type]||(MONICON[m.type]=monSpr(m.type,0).toDataURL());im.alt='';c.appendChild(im);const d=document.createElement('div');
    const h=document.createElement('h4');h.textContent=m.name;const sm=document.createElement('small');sm.textContent='Lv'+m.lv+' · HP '+m.hp+'/'+m.mhp+' · ATK '+m.atk+' · DEF '+m.def;h.appendChild(sm);d.appendChild(h);
    const xp=document.createElement('div');xp.className='xp';const xi=document.createElement('i');xi.style.width=Math.round(m.exp/(20*m.lv)*100)+'%';xp.appendChild(xi);d.appendChild(xp);
    const p1=document.createElement('p');p1.textContent='Battle skill: '+MONS[m.type].skill.n+' · Favorite food: '+FOODN[MONS[m.type].food];d.appendChild(p1);
    const p2=document.createElement('p');p2.textContent=J?'Farm skill: '+J.name+' — '+J.desc+'. The more it works, the faster it levels up.':'Farm skill: none. A born fighter.';d.appendChild(p2);
    const st=document.createElement('p');st.className='st';st.textContent=on?'Fighting at your side as partner.':m.job&&J?('Working on the farm: '+J.name+(w&&w.st==='idle'?' (waiting for work)':'')+' · done '+(m.done||0)+' tiles'):'Resting.';d.appendChild(st);
    const row=document.createElement('div');row.className='row';const b1=document.createElement('button');b1.textContent=on?'Dismiss partner':'Make partner';if(on)b1.className='on';b1.onclick=()=>{if(on)INV.partner=-1;else{INV.partner=i;setJob(m,false);}AudioSys.sfx('ui');hud();renderMon();};row.appendChild(b1);
    if(J){const b2=document.createElement('button');b2.textContent=m.job?'Stop working':'Assign: '+J.name;if(m.job)b2.className='on';b2.onclick=()=>{if(m.job)setJob(m,false);else{if(INV.partner===i)INV.partner=-1;setJob(m,true);toast(m.name+' heads to the field for '+J.name.toLowerCase()+'.');}AudioSys.sfx('ui');hud();renderMon();};row.appendChild(b2);}
    d.appendChild(row);c.appendChild(d);B.appendChild(c);});}
function setJob(m,on){m.job=on&&JOBS[m.type]?JOBS[m.type].id:null;const w=WORK.get(m);if(!on&&w){if(w.m&&w.m.parent){w.m.parent.remove(w.m);w.sh.parent.remove(w.sh);}WORK.delete(m);}}
function jobTile(m,w){const id=m.job,taken=new Set();for(const [o,x] of WORK)if(o!==m&&x.tile>=0)taken.add(x.tile);let best=-1,bd=1e9,pri=0;
  const anyT=FIELD.till.some(v=>v);if(id==='till'&&(w.count||0)>=14+m.lv*4)return -1;
  for(let i=0;i<600;i++){if(taken.has(i))continue;let ok=0;const tx=i%FB.w,tz=Math.floor(i/FB.w);
    if(id==='water')ok=FIELD.till[i]&&!FIELD.wet[i]&&FIELD.crop[i]?1:0;else if(id==='harvest')ok=FIELD.crop[i]&&FIELD.stage[i]>=3?1:0;
    else if(!FIELD.till[i])ok=!anyT?(i===0?1:0):((tx>0&&FIELD.till[i-1])||(tx<FB.w-1&&FIELD.till[i+1])||(tz>0&&FIELD.till[i-FB.w])||(tz<FB.h-1&&FIELD.till[i+FB.w]))?1:0;
    if(!ok)continue;const d=Math.hypot(FB.x0+tx+.5-w.x,FB.z0+tz+.5-w.z);if(ok>pri||(ok===pri&&d<bd)){pri=ok;bd=d;best=i;}}
  return best;}
function updWorkers(dt){const farm=MAPS.farm,vis=GS.M&&GS.M.id==='farm';
  for(const m of INV.mon){if(!m.job)continue;let w=WORK.get(m);if(!w){w={x:FB.x0-2+Math.random()*3,z:FB.z0-1.6,tile:-1,st:'idle',t:.5,count:0,face:1,a:Math.random()*9};WORK.set(m,w);}
    if(farm&&!w.m){const geo=new THREE.PlaneGeometry(1.5,1.5);geo.translate(0,.75,0);w.tex=farm.monF[m.type];w.mat=new THREE.MeshLambertMaterial({map:w.tex[0],alphaTest:.5,side:THREE.DoubleSide});w.m=new THREE.Mesh(geo,w.mat);w.m.castShadow=true;
      w.m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:w.tex[0],alphaTest:.5,side:THREE.DoubleSide});w.sh=new THREE.Mesh(new THREE.PlaneGeometry(1.3,.6),new THREE.MeshBasicMaterial({map:SHADOW_TEX,transparent:true,depthWrite:false,opacity:.5}));w.sh.rotation.x=-Math.PI/2;farm.group.add(w.m);farm.group.add(w.sh);}
    w.a+=dt;
    if(w.st==='idle'){if((w.t-=dt)<=0){const i=jobTile(m,w);if(i>=0){w.tile=i;w.st='go';}else w.t=2.5;}}
    else if(w.st==='go'){const tx=FB.x0+(w.tile%FB.w)+.5,tz=FB.z0+Math.floor(w.tile/FB.w)+.35,dx=tx-w.x,dz=tz-w.z,d=Math.hypot(dx,dz),sp=(1.3+m.lv*.12)*dt;if(Math.abs(dx)>.05)w.face=dx>0?1:-1;
      if(d<=sp){w.x=tx;w.z=tz;w.st='work';w.t=Math.max(1,3.4-m.lv*.25);}else{w.x+=dx/d*sp;w.z+=dz/d*sp;}}
    else if((w.t-=dt)<=0){const i=w.tile,cx=FB.x0+(i%FB.w)+.5,cz=FB.z0+Math.floor(i/FB.w)+.5;let did=false;
      if(m.job==='water'&&FIELD.till[i]&&!FIELD.wet[i]&&FIELD.crop[i]){FIELD.wet[i]=1;did=true;if(vis){AudioSys.sfx('water');burst('drop',cx,.6,cz,8);}}
      else if(m.job==='harvest'&&FIELD.crop[i]&&FIELD.stage[i]>=3){INV.crop[FIELD.crop[i]]++;FIELD.crop[i]='';FIELD.stage[i]=0;FIELD.till[i]=0;FIELD.wet[i]=0;did=true;if(vis){AudioSys.sfx('harvest');burst('leaf',cx,.6,cz,8);}}
      else if(m.job==='till'&&!FIELD.till[i]){FIELD.till[i]=1;did=true;if(vis){AudioSys.sfx('hoe');burst('dust',cx,.1,cz,8);}}
      if(did){if(GS.fieldCanvas)repaintTile(i);updCrop(i);w.count++;m.done=(m.done||0)+1;if(gainExp(m,2,false))toast(m.name+' reached Lv'+m.lv+' through hard work!');if(monOpen)renderMon();}
      w.tile=-1;w.st='idle';w.t=.5;}
    if(w.m&&vis){const f=w.st==='work'?Math.floor(w.a*6)%2:w.st==='go'?Math.floor(w.a*4)%2:Math.floor(w.a*1.5)%2,tx=w.tex[f];if(w.mat.map!==tx){w.mat.map=tx;w.m.customDepthMaterial.map=tx;}
      const hop=w.st==='go'?Math.abs(Math.sin(w.a*9))*.12:w.st==='work'?Math.abs(Math.sin(w.a*7))*.2:0;w.m.position.set(w.x,hop,w.z);w.m.quaternion.copy(camera.quaternion);w.m.scale.x=w.face;w.sh.position.set(w.x,.08,w.z);}}}

/* ================= QUEST, PENGGILINGAN, WAKTU ================= */
function give(n,q){INV.items[n]=(INV.items[n]||0)+q;}
function questText(){return['Meet Chief Oswin in the big house at the top of the village.','Bring 3 Turnips to Chief Oswin. ('+Math.min(3,INV.crop.lobak)+'/3)',
  INV.items['Wheat Sack']?'Grind the wheat sack at the Watermill (Home & Farm map).':INV.items['Flour']?'Trade the flour for bread at Hilda’s Bakery.':QUEST.bread?'Tell Chief Oswin the bread is done.':'Grind wheat, then trade the flour for bread at the Bakery.',
  'Bring 2 Tomatoes to Chief Oswin. ('+Math.min(2,INV.crop.tomat)+'/2)','Tame one monster in Ashenwood Forest, then see the Chief. ('+Math.min(1,INV.mon.length)+'/1)','Done! The Chief will still trade 3 Turnips for 1 Wheat Sack.'][QUEST.step];}
export function chiefTalk(){const N='Chief Oswin',q=QUEST,done=()=>{AudioSys.sfx('catch');hud();};
  if(q.step===0)say(N,['Welcome to Willowmere, young one. I am Oswin, chief of this village.','The village pantry is running low. Could you bring me 3 Turnips from your field?','In return I’ll give you a sack of wheat. You can grind it into flour at the mill near your home.'],()=>{q.step=1;done();});
  else if(q.step===1){if(INV.crop.lobak>=3)say(N,['My, what fresh turnips! Thank you.','Here is a sack of wheat. Grind it at the Watermill, then take the flour to Hilda at the Bakery and trade it for bread.','And don’t forget to eat. A hungry traveler cannot run!'],()=>{INV.crop.lobak-=3;give('Wheat Sack',1);q.step=2;toast('Received: Wheat Sack ×1');done();});
    else say(N,['I’m still waiting for 3 Turnips. Plant, water, then sleep so they grow.']);}
  else if(q.step===2){if(q.bread)say(N,['So you’ve tasted Hilda’s bread? Splendid!','Here is a little something for your hard work.','When you can, bring me 2 Tomatoes. I’d like to make soup.'],()=>{INV.gold+=100;q.step=3;toast('Received: 100 G');done();});
    else say(N,['Grind your wheat at the mill near your home, then trade the flour for bread at Hilda’s Bakery.']);}
  else if(q.step===3){if(INV.crop.tomat>=2)say(N,['Ripe red tomatoes! Tonight’s soup will be delicious.','Please accept 150 G and two sacks of wheat.','One more thing: in Ashenwood Forest there are monsters you can tame with their favorite food. Try to befriend one.'],()=>{INV.crop.tomat-=2;INV.gold+=150;give('Wheat Sack',2);q.step=4;toast('Received: 150 G and Wheat Sack ×2');done();});
    else say(N,['I’m waiting on 2 Tomatoes for my soup.']);}
  else if(q.step===4){if(INV.mon.length)say(N,['Oh! You’ve made a monster friend. Wonderful.','They are handy on the farm too. Open the Monster window and give them a job.','Here are some pumpkin seeds and supplies.'],()=>{INV.seed.labu+=5;INV.gold+=100;give('Wheat Sack',1);q.step=5;toast('Received: Pumpkin Seeds ×5, 100 G, Wheat Sack ×1');done();});
    else say(N,['Throw a monster its favorite food in battle: Mochi loves Turnips, Jamoo loves Tomatoes, Bunhorn loves Pumpkins.']);}
  else{if(INV.crop.lobak>=3)say(N,['More turnips? Of course, here is a sack of wheat.'],()=>{INV.crop.lobak-=3;give('Wheat Sack',1);toast('Received: Wheat Sack ×1');done();});else say(N,['This village is lucky to have you. Bring 3 Turnips anytime and I’ll trade a sack of wheat.']);}}
export let millOpen=false,milling=false;
function millText(){$('millT').textContent='Wheat Sacks: '+(INV.items['Wheat Sack']||0)+' · Flour: '+(INV.items['Flour']||0);}
export async function openMill(){if(GS.busy)return;const f=$('fade');f.querySelector('span').textContent='';f.classList.add('on');AudioSys.sfx('whoosh');await new Promise(r=>setTimeout(r,350));millOpen=true;millText();$('millbar').firstChild.style.width='0';$('mill').classList.add('show');f.classList.remove('on');}
export function closeMill(){if(milling)return;millOpen=false;$('mill').classList.remove('show');}
$('millX').onclick=closeMill;$('millGo').onclick=async()=>{if(milling)return;if(!INV.items['Wheat Sack']){AudioSys.sfx('deny');toast('No wheat sacks. Ask Chief Oswin.');return;}milling=true;const bar=$('millbar').firstChild;
  for(let i=1;i<=10;i++){bar.style.width=i*10+'%';if(i%2)AudioSys.sfx('hoe');await new Promise(r=>setTimeout(r,180));}INV.items['Wheat Sack']--;give('Flour',1);AudioSys.sfx('harvest');toast('Wheat ground into Flour ×1');bar.style.width='0';milling=false;millText();hud();};
const LKEY=[[6,[1,.8,.6],1.9,.8,[1,.9,.8]],[9,[1,.886,.72],2.6,.95,[1,1,1]],[15.5,[1,.886,.72],2.6,.95,[1,1,1]],[18,[1,.6,.34],1.9,.76,[1.06,.78,.6]],[19.8,[.46,.56,.9],.95,.6,[.42,.5,.82]],[24,[.4,.5,.88],.8,.55,[.34,.42,.76]]];
function dayLight(){const h=tmin/60;let i=0;while(i<LKEY.length-2&&h>LKEY[i+1][0])i++;const A=LKEY[i],B=LKEY[i+1],k=clampN((h-A[0])/(B[0]-A[0]),0,1),L=(a,b)=>a+(b-a)*k;
  sun.color.setRGB(L(A[1][0],B[1][0]),L(A[1][1],B[1][1]),L(A[1][2],B[1][2]));sun.intensity=L(A[2],B[2]);hemi.intensity=L(A[3],B[3]);
  const t=[0,1,2].map(j=>L(A[4][j],B[4][j]));BGU.uDay.value.set(t[0],t[1],t[2]);scene.fog.color.setRGB(FOGC.r*t[0],FOGC.g*t[1],FOGC.b*t[2]);night=clampN((h-17.6)/2,0,1);BGU.uNight.value=night;
  if(GS.M.indoor){sun.color.setRGB(1,.86,.68);sun.intensity=1.5;hemi.intensity=1.05;BGU.uDay.value.set(0,0,0);BGU.uNight.value=0;scene.fog.color.setRGB(.03,.025,.04);}}
let lastMin=-1,wasHungry=false;
function clockText(){const h=Math.floor(tmin/60)%24,m=Math.floor(tmin%60/10)*10,ph=tmin<660?'Morning':tmin<900?'Noon':tmin<1110?'Evening':'Night';return'Day '+day+' · '+String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+' '+ph;}
function tire(v){hunger=Math.max(0,hunger-v);}
function updTime(dt){tmin+=dt*60/42;hunger=Math.max(0,hunger-dt*100/((hero.moving?(hero.run?9:15):40)*42));const mm=Math.floor(tmin/10);if(mm!==lastMin){lastMin=mm;$('day').textContent=clockText();const hg=$('hung');hg.textContent=hunger<=0?'Hungry!':'Fullness '+Math.round(hunger)+'%';hg.classList.toggle('low',hunger<20);$('questT').textContent=questText();}
  if(hunger<=0&&!wasHungry){wasHungry=true;toast('You’re hungry! You can only walk. Eat bread or crops from your Bag (B).');AudioSys.sfx('deny');}else if(hunger>0)wasHungry=false;
  if(tmin>=1440&&!GS.busy&&!talking)sleep(true);dayLight();}
let GLOWT=null;function glowTex(){if(GLOWT)return GLOWT;const c=cv(64,64),x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,236,170,1)');gr.addColorStop(.25,'rgba(255,190,90,.55)');gr.addColorStop(1,'rgba(255,160,60,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return GLOWT=TX(c,null,null,{smooth:1,nomip:1});}
export function glowPoints(Mp){const P=Mp.lampPos;if(!P||!P.length)return;const pos=new Float32Array(P.length*3);P.forEach((p,i)=>{pos[i*3]=p[0];pos[i*3+1]=p[1];pos[i*3+2]=p[2];});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  Mp.glow=new THREE.Points(g,new THREE.PointsMaterial({map:glowTex(),size:Mp.indoor?2.6:5.2,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));Mp.glow.frustumCulled=false;GS.ROOT.add(Mp.glow);
  if(!Mp.indoor){const im=new THREE.InstancedMesh(new THREE.PlaneGeometry(9,9),new THREE.MeshBasicMaterial({map:glowTex(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0,color:new THREE.Color(1,.72,.38)}),P.length),Mx=new THREE.Matrix4(),Q=new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2,0,0)),S=new THREE.Vector3(1,1,1),V=new THREE.Vector3();
    P.forEach((p,i)=>{V.set(p[0],p[3]!=null?p[3]:p[1]-1.4,p[2]);Mx.compose(V,Q,S);im.setMatrixAt(i,Mx);});im.frustumCulled=false;GS.ROOT.add(im);Mp.pool=im;}}
export function fireflies(Mp,n,x0,x1,z0,z1){const pos=new Float32Array(n*3),col=new Float32Array(n*3),base=[];for(let i=0;i<n;i++)base.push([x0+Math.random()*(x1-x0),.5+Math.random()*2.2,z0+Math.random()*(z1-z0),Math.random()*9]);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));
  const pts=new THREE.Points(g,new THREE.PointsMaterial({map:glowTex(),size:.85,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));pts.frustumCulled=false;pts.visible=false;GS.ROOT.add(pts);Mp.ff={pts,base};}
function updNight(T){const k=GS.M.indoor?1:night;if(GS.M.glow)GS.M.glow.material.opacity=k*(GS.M.indoor?.8:.95)*(.92+.08*Math.sin(T*9));if(GS.M.pool)GS.M.pool.material.opacity=night*.5;
  const F=GS.M.ff;if(F){F.pts.visible=night>.03;if(F.pts.visible){const a=F.pts.geometry.attributes.position.array,c=F.pts.geometry.attributes.color.array;F.base.forEach((b,i)=>{const ph=b[3];a[i*3]=b[0]+Math.sin(T*.5+ph)*1.4+Math.sin(T*.23+ph*2)*.8;a[i*3+1]=b[1]+Math.sin(T*.8+ph*3)*.5;a[i*3+2]=b[2]+Math.cos(T*.4+ph*1.7)*1.4;
        const f=night*Math.pow(Math.max(0,Math.sin(T*1.8+ph*4)),2);c[i*3]=f*.75;c[i*3+1]=f;c[i*3+2]=f*.25;});F.pts.geometry.attributes.position.needsUpdate=true;F.pts.geometry.attributes.color.needsUpdate=true;}}
  // tiga lampu titik terdekat
  const L=GS.M.lampPos||[];const near=k>.02?L.map(p=>[Math.hypot(p[0]-hero.x,p[2]-hero.z),p]).sort((a,b)=>a[0]-b[0]):[];
  PLS.forEach((pl,i)=>{const e=near[i];if(e&&e[0]<26){pl.position.set(e[1][0],e[1][1]+(GS.M.indoor?0:.3),e[1][2]+.4);pl.intensity=(GS.M.indoor?9:26)*k*(.94+.06*Math.sin(T*8+i));}else pl.intensity=0;});}
const PLS=[];
$('monb').onclick=()=>toggleMon();$('monX').onclick=()=>toggleMon(false);
$('bagb').onclick=()=>toggleBag();$('bagX').onclick=()=>toggleBag(false);

/* ================= PERTEMUAN MONSTER ================= */
export async function startBattle(c){if(GS.busy||Battle.active)return;GS.busy=true;hero.moving=false;const f=$('fade');f.querySelector('span').textContent='!';f.classList.add('on');AudioSys.sfx('encounter');await new Promise(r=>setTimeout(r,420));
  const T=['mochi','jamoo','tanduk'],types=[c.kind];if(Math.random()<.5)types.push(T[Math.random()*3|0]);if(HS.lv>=3&&Math.random()<.45)types.push(T[Math.random()*3|0]);
  const enemies=types.map(t=>mkMon(t,Math.max(1,Math.min(9,HS.lv-1+(Math.random()*2|0)))));const partner=INV.partner>=0?INV.mon[INV.partner]:null;
  AudioSys.mode('battle');const pr=Battle.start({hero:HS,partner,enemies,items:INV.items,crops:INV.crop,bonus:bonus(),canCatch:n=>INV.mon.length+n<6});f.classList.remove('on');
  const r=await pr;AudioSys.mode('field');const msg=[];
  if(r.win){INV.gold+=r.gold;if(gainExp(HS,r.exp,true))msg.push('Hero reached Lv'+HS.lv+'!');if(partner&&partner.hp>0&&gainExp(partner,r.exp,false))msg.push(partner.name+' reached Lv'+partner.lv+'!');}
  for(const m of r.captured){INV.mon.push(m);if(INV.partner<0){INV.partner=INV.mon.length-1;msg.push(m.name+' is now your partner!');}else msg.push(m.name+' joined your monster friends.');}
  if(HS.hp<=0)HS.hp=1;if(partner&&partner.hp<=0)partner.hp=1;
  if(r.captured.length&&monOpen)renderMon();
  if(r.fled){c.cool=5;}else if(!r.lose){c.dead=true;c.resp=45;c.m.visible=false;c.sh.visible=false;}
  keys.KeyW=keys.KeyA=keys.KeyS=keys.KeyD=keys.ArrowUp=keys.ArrowDown=keys.ArrowLeft=keys.ArrowRight=false;GS.busy=false;last=performance.now();hud();
  if(r.lose){HS.hp=HS.mhp;HS.mp=HS.mmp;for(const m of INV.mon){m.hp=m.mhp;m.mp=m.mmp;}await goMap('in:home',[-2.1,-1.4],'down');toast('You were carried home to rest…');}
  else if(msg.length)toast(msg.join(' '));}

/* ================= HUD, DIALOG, TOAST ================= */
export function hud(){$('gold').textContent=INV.gold+' G';$('day').textContent=clockText();$('questT').textContent=questText();const hg=$('hung');hg.textContent=hunger<=0?'Hungry!':'Fullness '+Math.round(hunger)+'%';hg.classList.toggle('low',hunger<20);
  const farm=GS.M&&GS.M.id==='farm';$('bar').classList.toggle('show',farm);$('btnUse').style.display=farm?'':'none';
  document.querySelectorAll('#bar button').forEach((b,i)=>{b.classList.toggle('on',i===GS.tool);const k=TOOLS[i],n=k==='can'?INV.water:INV.seed[k]!=null?INV.seed[k]:'';b.querySelector('em').textContent=n===''?'':n;});
  $('toolN').textContent=TOOLN[TOOLS[GS.tool]];
  const pt=INV.partner>=0?INV.mon[INV.partner]:null;$('invL').textContent='Lv'+HS.lv+' · HP '+HS.hp+'/'+HS.mhp+(pt?' · '+pt.name+' Lv'+pt.lv:'');if(bagOpen)renderBag();}
let toastT=0;function toast(t){$('toast').textContent=t;$('toast').classList.add('show');toastT=2.2;}
export let talking=null,lineI=0;
export function say(name,lines,onEnd){talking={name,lines,onEnd};lineI=0;$('dname').textContent=name;$('dtext').textContent=lines[0];$('dlg').classList.add('show');}
function nearNPC(){let b=null,bd=1.9;for(const n of GS.M.npcs){const d=Math.hypot(n.x-hero.x,n.z-hero.z);if(d<bd){bd=d;b=n;}}return b;}
function nearInter(){let b=null,bd=9;for(const o of GS.M.inter){const d=Math.hypot(o.x-hero.x,o.z-hero.z);if(d<o.r&&d<bd){bd=d;b=o;}}return b;}
export function talk(){if(!hero||GS.busy)return;if(millOpen){closeMill();return;}if(monOpen){toggleMon(false);return;}if(bagOpen){toggleBag(false);return;}if(shopOpen){closeShop();return;}
  if(talking){lineI++;if(lineI>=talking.lines.length){const cb=talking.onEnd;talking=null;$('dlg').classList.remove('show');if(cb)cb();return;}$('dtext').textContent=talking.lines[lineI];return;}
  const n=nearNPC();if(n){n.moving=false;const dx=hero.x-n.x,dz=hero.z-n.z;n.dir=Math.abs(dx)>Math.abs(dz)?(dx>0?'right':'left'):(dz>0?'down':'up');n.talkT=4;
    AudioSys.sfx('ui');if(n.act){n.act();return;}say(n.name||'Villager',n.lines,n.shop?()=>openShop(n.shop):null);return;}
  const o=nearInter();if(o){AudioSys.sfx('ui');o.act();}}
export let sun,hero,leaves;
document.querySelectorAll('#bar button').forEach((b,i)=>{b.querySelector('img').src=toolIcon(TOOLS[i]).toDataURL();b.onclick=()=>{GS.tool=i;hud();AudioSys.sfx('ui');};});

/* ================= LOOP ================= */
export const tgt=new THREE.Vector3(0,0,10),tmpV=new THREE.Vector3();let bootT=performance.now(),last=performance.now(),fpsA=60,fpsT=0,envT=0,qT=0,qLow=0;
function update(dt){const T=U.time.value+=dt;
  let ix=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+pad.x,iz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+pad.z;
  if(talking||shopOpen||GS.busy||bagOpen||monOpen||millOpen){ix=0;iz=0;}const run=(keys.ShiftLeft||keys.ShiftRight||runBtn)&&hunger>0;const l=Math.hypot(ix,iz);hero.moving=l>0;hero.run=run;hero.t+=dt;
  if(l>0){ix/=l;iz/=l;const sp=(run?5.6:3.3)*dt;tryMove(hero,hero.x+ix*sp,hero.z+iz*sp,.32);hero.dir=Math.abs(ix)>Math.abs(iz)?(ix>0?'right':'left'):(iz>0?'down':'up');}
  hero.y+=(groundH(hero.x,hero.z)-hero.y)*Math.min(1,dt*18);setFrame(hero);
  for(const n of GS.M.npcs){n.t+=dt;if(n.talkT>0)n.talkT-=dt;
    if(talking&&talking.name===n.name){}else if(n.wander>0&&!(n.talkT>0)){if(n.moving){const dx=n.tx-n.x,dz=n.tz-n.z,d=Math.hypot(dx,dz),sp=(n.speed||1.4)*dt;
        if(d<.08){n.moving=false;n.wait=1.5+Math.random()*3.5;}else{const ok=tryMove(n,n.x+dx/d*Math.min(sp,d),n.z+dz/d*Math.min(sp,d),.3);if(!ok||Math.hypot(hero.x-n.x,hero.z-n.z)<.7){n.moving=false;n.wait=1;}
          n.dir=Math.abs(dx)>Math.abs(dz)?(dx>0?'right':'left'):(dz>0?'down':'up');}}
      else if((n.wait-=dt)<0){const a=Math.random()*6.283,r=Math.random()*n.wander;n.tx=n.home[0]+Math.cos(a)*r;n.tz=n.home[1]+Math.sin(a)*r;n.moving=true;}}
    else if(n.face&&!(n.talkT>0))n.dir=n.face;
    n.y=groundH(n.x,n.z);setFrame(n);}
  // petunjuk interaksi
  let hint='';if(!talking&&!shopOpen&&!GS.busy){const n=nearNPC();if(n)hint=n.shop?'E · '+SHOPS[n.shop].title:'E · Talk';else{const o=nearInter();if(o)hint='E · '+o.label;}}
  $('hint').textContent=hint;$('hint').classList.toggle('show',!!hint);
  // kursor petak ladang
  if(GS.M.id==='farm'&&GS.cursor){const [fx,fz]=facing(),i=fieldIdx(fx,fz);if(i>=0&&!talking){GS.cursor.visible=true;GS.cursor.position.set(FB.x0+(i%FB.w)+.5,.1,FB.z0+Math.floor(i/FB.w)+.5);GS.cursor.material.opacity=.7+.3*Math.sin(T*6);}else GS.cursor.visible=false;}
  // kamera
  GS.zoom+=(zoomT-GS.zoom)*Math.min(1,dt*5);const dist=GS.zoom>=1?ZD[1]+(ZD[2]-ZD[1])*(GS.zoom-1):ZD[.5]+(ZD[1]-ZD[.5])*(GS.zoom-.5)/.5;
  const C=GS.M.cam,want=tmpV.set(clampN(hero.x,C[0],C[1]),hero.y+.9,clampN(hero.z,C[2],C[3])-1.2);tgt.lerp(want,1-Math.exp(-dt*5));
  const pitch=THREE.MathUtils.degToRad(25.5);camera.position.set(tgt.x,tgt.y+Math.sin(pitch)*dist,tgt.z+Math.cos(pitch)*dist);camera.lookAt(tgt);camera.updateMatrixWorld();
  sun.target.position.set(tgt.x,0,tgt.z-4);sun.position.set(tgt.x-16,30,tgt.z+12);
  updTime(dt);updWorkers(dt);updNight(T);leaves.visible=!GS.M.indoor;
  GS.M.anim(dt,T);updSmoke(GS.M,T,dt);updParticles(dt);
  {const p=leaves.geometry.attributes.position,a=p.array;for(let i=0;i<p.count;i++){a[i*3]+=(.6+Math.sin(T+i)*.4)*dt;a[i*3+1]-=(.35+(i%5)*.06)*dt;a[i*3+2]+=Math.sin(T*.8+i*1.3)*.4*dt;
      if(a[i*3+1]<tgt.y-1||Math.abs(a[i*3]-tgt.x)>18){a[i*3]=tgt.x-16+Math.random()*28;a[i*3+1]=tgt.y+3+Math.random()*7;a[i*3+2]=tgt.z-12+Math.random()*20;}}p.needsUpdate=true;}
  // audio lingkungan
  if((envT-=dt)<0){envT=.35;const wd=GS.M.waterD(hero.x,hero.z),w=clampN(1-wd/11,0,1);let td=99;for(const t of GS.M.trees){const d=Math.hypot(t[0]-hero.x,t[1]-hero.z);if(d<td)td=d;}
    const b=GS.M.indoor?.03:(.3+.7*clampN(1-(td-3)/14,0,1))*(1-night*.7);let cow=0,ch=0;if(GS.M.id==='farm'){for(const c of GS.M.critters){const d=Math.hypot(c.x-hero.x,c.z-hero.z);if(c.kind==='cow')cow=Math.max(cow,clampN(1-d/18,0,1));else ch=Math.max(ch,clampN(1-d/14,0,1));}}
    AudioSys.env(w,b,cow,ch);}
  if(toastT>0&&(toastT-=dt)<=0)$('toast').classList.remove('show');
  // keluar peta
  if(!GS.busy&&GS.M.exit){const e=GS.M.exit();if(e)goMap(e[0],e[1],e[2]);}
  scene.fog.near=dist+14;scene.fog.far=dist+120;tmpV.set(tgt.x,1.6,GS.M.edgeZ).project(camera);BGU.uEdge.value=tmpV.y*.5+.5;BGU.uX.value=camera.position.x;BGU.uT.value=T;
  tmpV.set(hero.x,hero.y+.8,hero.z).project(camera);const fy=tmpV.y*.5+.5;
  const amt=tiltOn?(GS.zoom>=1?1.6+.8*(GS.zoom-1):1.2+.4*(GS.zoom-.5)/.5):0;for(const p of [tiltH,tiltV]){p.uniforms.focus.value=fy;p.uniforms.amount.value=amt;p.enabled=amt>0;}
  grade.uniforms.uT.value=T;grade.uniforms.uRay.value=GS.M.indoor?0:1-night;}
function frame(now){requestAnimationFrame(frame);if(Battle.active){last=now;return;}let dt=(now-last)/1000;last=now;if(dt>.1)dt=.1;if(dt<=0)return;
  if((qT+=dt)>3&&performance.now()-bootT>7000){qT=0;if(fpsA<40&&qLow<4){qLow++;
      if(qLow===1){GS.DPR=Math.min(GS.DPR,.8);renderer.setPixelRatio(GS.DPR);composer.setPixelRatio(GS.DPR);onResize();}
      else if(qLow===2){bloom.enabled=false;}
      else if(qLow===3){sun.shadow.mapSize.set(1024,1024);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
      else if(qLow===4){GS.DPR=.62;renderer.setPixelRatio(GS.DPR);composer.setPixelRatio(GS.DPR);onResize();}}}
  update(dt);if(postOn)composer.render(dt);else renderer.render(scene,camera);
  fpsA=fpsA*.95+(1/dt)*.05;if((fpsT+=dt)>.5){fpsT=0;$('fps').textContent=Math.round(fpsA)+' fps · quality '+Math.max(0,4-qLow);}}

/* ================= MULAI ================= */
async function boot(){setLoad('Painting materials…',.04);await tick();baseMaterials();GS.BARREL_M=[STD(TX(barrelTex(),1,1)),COL('#5a3a1e'),COL('#6a4424')];GS.CRATE_M=STD(TX(crateTex(),1,1));
  buildBG();
  hemi=new THREE.HemisphereLight('#c8d8f4','#5a4a30',.95);scene.add(hemi);
  sun=new THREE.DirectionalLight('#ffe2b8',2.6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const S=sun.shadow.camera;S.left=-30;S.right=30;S.top=30;S.bottom=-30;S.near=1;S.far=140;
  sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;scene.add(sun);scene.add(sun.target);
  {const n=70,pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=(Math.random()-.5)*30;pos[i*3+1]=Math.random()*9;pos[i*3+2]=(Math.random()-.5)*30;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));const lc=cv(8,8),lg=lc.getContext('2d');lg.fillStyle='#9ac850';lg.fillRect(1,3,5,3);lg.fillStyle='#c8e870';lg.fillRect(2,2,3,2);
    leaves=new THREE.Points(g,new THREE.PointsMaterial({map:TX(lc,null,null,{nomip:1}),size:.22,transparent:true,alphaTest:.4,depthWrite:false}));leaves.frustumCulled=false;scene.add(leaves);}
  initParticles();for(let i=0;i<3;i++){const pl=new THREE.PointLight('#ffb060',0,13,1.5);scene.add(pl);PLS.push(pl);}
  hero=mkChar(HERO,0,13.5,{},scene);hero.dir='up';
  let hk=location.hash.slice(1),ngt=false;if(hk.startsWith('night-')){hk=hk.slice(6);ngt=true;}
  const sv=loadGame();if(ngt)tmin=1275;
  const s0=SPOT[hk]||(sv&&(BUILD[sv.map]||INTS[sv.map.slice(3)])?[sv.map,[sv.x,sv.z]]:null),id0=s0?s0[0]:'village';
  MAPS[id0]=await buildMap(id0);GS.M=MAPS[id0];buildPost();GS.ROOT=GS.M.group;
  if(s0){hero.x=s0[1][0];hero.z=s0[1][1];hero.y=GS.M.gh(hero.x,hero.z);hero.dir='down';tgt.set(hero.x,hero.y,hero.z);}
  addEventListener('hashchange',()=>{const sp=SPOT[location.hash.slice(1)];if(!sp)return;if(GS.M.id!==sp[0])goMap(sp[0],sp[1],'down');else{hero.x=sp[1][0];hero.z=sp[1][1];hero.y=GS.M.gh(hero.x,hero.z);tgt.set(hero.x,hero.y,hero.z);}});
  window.__ok=1;setLoad('Ready',1);$('loading').classList.add('done');setZoom(2);hud();setTimeout(showZone,400);setTimeout(()=>$('help').classList.add('hide'),16000);
  window.__vil={go:(x,z)=>{hero.x=x;hero.z=z;tgt.set(x,0,z);},map:()=>GS.M.id,goMap,zoom:setZoom,state:()=>({map:GS.M.id,x:hero.x,z:hero.z,y:hero.y,fps:Math.round(fpsA),inv:INV,day,hs:HS}),battle:t=>startBattle({kind:t||'mochi',m:{},sh:{}}),bag:toggleBag,mon:toggleMon,save:saveGame,setJob,chief:chiefTalk,mill:openMill,time:v=>{if(v!=null)tmin=v;return tmin;},hunger:v=>{if(v!=null)hunger=v;return hunger;},quest:QUEST,dir:d=>{hero.dir=d;},use:useTool,tool:i=>{GS.tool=i;hud();},sleep,talk};
  bootT=last=performance.now();requestAnimationFrame(frame);}
boot().catch(e=>{console.error(e);$('ltxt').textContent='Failed to load: '+e.message;});
