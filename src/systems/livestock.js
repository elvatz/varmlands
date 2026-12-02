/* W9-C – Livestock. The farm starts with empty lots; Wendel builds a coop / barn (3 levels: 2 / 4 / 8 animals,
   one night each). Rosa the rancher sells babies (Chick, Calf) and feed. Animals eat one portion a day from the
   trough (babies half); fed babies grow (Chick → Hen in 4 fed days, Calf → Cow in 7); fed adults produce the
   next morning (Egg in the nest, Milk with the Milk Bucket). Affection (feeding + petting) sets the quality:
   normal / Large / Golden. Unfed animals lose affection but never die. Saved in INV.ranch and INV.animals. */
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {INV,give} from './player.js';
import {AudioSys} from './audio.js';
import {MAT_DARKW,MAT_WOOD} from '../core/geom.js';
import {COL,STD,TX,camera} from '../core/renderer.js';
import {chickenSpr,cowSpr,eggSpr,hayTex,signpostSpr,woodLogsTex} from '../art/art.js';
import {cv,ell,outline} from '../art/chars.js';
import {SHADOW_TEX} from '../core/geom.js';
import {sprites} from '../core/sprites.js';
import {registerTab,renderShop,shopRow,SHOPS} from './shops.js';
import {hud,toast} from '../ui/hud.js';
import {ask,say} from '../ui/dialog.js';
import {hero} from '../core/hero.js';

export const ANIM={chicken:{baby:'Chick',adult:'Hen',grow:4,feed:'Chicken Feed',bld:'coop',prod:['Egg','Large Egg','Golden Egg'],price:800},
  cow:{baby:'Calf',adult:'Cow',grow:7,feed:'Fodder',bld:'barn',prod:['Milk','Large Milk','Golden Milk'],price:3000}};
export const PROD_PRICE={'Egg':50,'Large Egg':85,'Golden Egg':160,'Milk':110,'Large Milk':180,'Golden Milk':340,'Chicken Feed':12,'Fodder':15};
export const CAP=[0,2,4,8];
export const BNAME={coop:'Chicken Coop',barn:'Cow Barn'};
export const BCOST={coop:[null,{gold:1200,need:{Wood:30}},{gold:2500,need:{Wood:60}},{gold:5000,need:{'Oak Wood':40}}],
  barn:[null,{gold:2500,need:{Wood:60}},{gold:5000,need:{Wood:100}},{gold:9000,need:{'Oak Wood':60}}]};
const BSIZE={coop:[null,{w:3.4,d:2.6,h:2.1,rh:1.3},{w:4.6,d:3.2,h:2.5,rh:1.5},{w:6,d:3.8,h:2.9,rh:1.8}],barn:[null,{w:6,d:5,h:3.2,rh:2.2},{w:7.4,d:6,h:3.6,rh:2.6},{w:9,d:7,h:4.2,rh:3}]};
const ISIZE={coop:[null,[7,6],[9,6.5],[11,7]],barn:[null,[10,7],[12,8],[15,9]]};
/* where the buildings stand on the farm: x and the z of the front wall */
const SPOT={coop:{x:-10,front:-17.2},barn:{x:-32,front:4.5}};
export const RANCH=()=>INV.ranch||(INV.ranch={coop:{lv:0,build:0},barn:{lv:0,build:0},trough:{coop:0,barn:0},eggs:[],seq:1});
export const ANIMALS=()=>INV.animals||(INV.animals=[]);
const inB=b=>ANIMALS().filter(a=>ANIM[a.kind].bld===b);
const portion=a=>a.adult?1:.5;
export const stageName=a=>a.adult?ANIM[a.kind].adult:ANIM[a.kind].baby;
const hearts=a=>'♥'.repeat(Math.round(a.aff/20))+'♡'.repeat(5-Math.round(a.aff/20));

/* interior sizes and door positions follow the building level (called on load and after a build) */
export function applyRanchSizes(INTS){const R=RANCH();for(const b of ['coop','barn']){const lv=Math.max(1,R[b].lv),[w,d]=ISIZE[b][lv],S=BSIZE[b][lv];
  Object.assign(INTS[b],{w,d,out:['farm',[SPOT[b].x,SPOT[b].front+.8]]});void S;}}
/* the farm map: building, construction site or an empty fenced lot with a signpost */
export function farmBuildings(Mp,buildHouse,fence,POSTS,FRONT_LOG){const R=RANCH();
  for(const b of ['coop','barn']){const st=R[b],P=SPOT[b];
    if(st.lv>=1){const S=BSIZE[b][st.lv],h=b==='barn'?{in:'barn',x:P.x,z:P.front-S.d/2,w:S.w,d:S.d,h:S.h,rh:S.rh,ridge:'z',roof:'slate',barn:{door:Math.min(2.6,S.w*.36)}}
        :{in:'coop',x:P.x,z:P.front-S.d/2,w:S.w,d:S.d,h:S.h,rh:S.rh,ridge:'x',roof:'red',front:FRONT_LOG({lowerH:S.h,mid:0,posts:[0,S.w],wins:st.lv>1?[{u:S.w*.78,y:.7,w:.6,h:.5}]:[],doors:[{u:S.w/2,w:.75,h:Math.min(1.3,S.h*.55),col:'#7a5030'}]}),side:FRONT_LOG({lowerH:S.h,mid:0,posts:[0,S.d]}),gable:{}};
      buildHouse(Mp,h,b==='barn'?74:87);continue;}
    const S=BSIZE[b][1],x0=P.x-S.w/2-.4,x1=P.x+S.w/2+.4,z0=P.front-S.d-.4,z1=P.front+.4;
    if(st.build){// construction site: posts, beams, log piles
      const g=new THREE.Group();GS.ROOT.add(g);const logs=STD(TX(woodLogsTex(),1,1));
      for(const [x,z] of [[x0+.3,z0+.3],[x1-.3,z0+.3],[x0+.3,z1-.3],[x1-.3,z1-.3]]){const p=new THREE.Mesh(new THREE.BoxGeometry(.18,S.h,.18),MAT_DARKW);p.position.set(x,S.h/2,z);p.castShadow=true;g.add(p);}
      for(const z of [z0+.3,z1-.3]){const bm=new THREE.Mesh(new THREE.BoxGeometry(x1-x0-.4,.14,.14),MAT_WOOD);bm.position.set(P.x,S.h,z);g.add(bm);}
      const l=new THREE.Mesh(new THREE.BoxGeometry(1.6,.6,.8),logs);l.position.set(P.x,.3,z1+.6);l.castShadow=true;g.add(l);
      Mp.coll.push({x0,x1,z0,z1});Mp.inter.push({x:P.x,z:z1+1.2,r:1.4,label:'Building site',act:()=>say('Building site',['Wendel’s crew is busy here. Your '+BNAME[b].toLowerCase()+' will be ready tomorrow morning.'])});continue;}
    fence(Mp,POSTS,x0,z0,x1,z0);fence(Mp,POSTS,x0,z0,x0,z1);fence(Mp,POSTS,x1,z0,x1,z1);
    const sg=signpostSpr(b==='coop'?'Coop lot':'Barn lot','Build here');sprites(sg,sg.width/34,sg.height/34,[{x:P.x,z:z1+.2}],{cast:1});Mp.coll.push({cx:P.x,cz:z1+.2,r:.25});
    const c=BCOST[b][1];Mp.inter.push({x:P.x,z:z1+.8,r:1.4,label:'Read sign',act:()=>say(BNAME[b]+' lot',['An empty lot for a '+BNAME[b].toLowerCase()+'.','Wendel the carpenter can build it overnight for '+c.gold+' G and '+Object.entries(c.need).map(([n,q])=>q+' '+n).join(', ')+'.'])});}}

/* ---- carpenter tab ---- */
const afford=c=>INV.gold>=c.gold&&Object.entries(c.need).every(([n,q])=>(INV.items[n]||0)>=q);
function order(b){const st=RANCH()[b],lv=st.lv+1,c=BCOST[b][lv];if(!c||st.build||!afford(c)){AudioSys.sfx('deny');return;}INV.gold-=c.gold;for(const [n,q] of Object.entries(c.need))INV.items[n]-=q;st.build=lv;AudioSys.sfx('coin');toast('Wendel will build your '+BNAME[b].toLowerCase()+(lv>1?' (Lv'+lv+')':'')+' tonight.');renderShop();hud();}
export function initLivestock(){
  registerTab('ranchb','Animal buildings',list=>{const R=RANCH();shopRow(list,{title:'Animal buildings',desc:'Coop: chickens · Barn: cows. Each level holds more animals (2 → 4 → 8). Built overnight.'});
    for(const b of ['coop','barn']){const st=R[b],lv=st.lv+1,c=BCOST[b][lv];
      if(!c){shopRow(list,{title:BNAME[b]+' · Lv3',desc:'Fully upgraded: room for 8 animals.',tag:'✓'});continue;}
      shopRow(list,{title:(st.lv?'Upgrade ':'Build ')+BNAME[b]+' → Lv'+lv,desc:'Room for '+CAP[lv]+' animals'+(st.build?' · being built tonight':''),need:Object.entries(c.need).map(([n,q])=>[n,INV.items[n]||0,q]),price:c.gold,btn:st.build?'Ordered':'Order',enabled:!st.build&&afford(c),onClick:()=>order(b)});}});
  registerTab('ranchshop','Ranch shop',list=>rancherRows(list));
  SHOPS.rancher={title:'Rosa’s Ranch',tabs:['ranchshop']};
  if(SHOPS.carpenter.tabs&&!SHOPS.carpenter.tabs.includes('ranchb'))SHOPS.carpenter.tabs.push('ranchb');}

/* ---- the rancher's shop: babies, feed, tools ---- */
const ITEMS=[['Chicken Feed',25,'One portion for a chicken (a chick eats half).'],['Fodder',30,'One portion for a cow (a calf eats half). Cut grass with a sickle to make your own.'],['Grass Seeds',15,'Plant in the field (seed slot 7). Regrows after you cut it.'],['Milk Bucket',250,'Milk a cow once a day.'],['Sickle',200,'Hotbar “-”: cuts grass into Fodder.']];
function rancherRows(list){for(const k of ['chicken','cow']){const A=ANIM[k],b=A.bld,st=RANCH()[b],room=CAP[st.lv]-inB(b).length;
    shopRow(list,{title:A.baby,desc:st.lv?(room>0?'Room for '+room+' more in your '+BNAME[b].toLowerCase()+'. Grows up in '+A.grow+' fed days.':'Your '+BNAME[b].toLowerCase()+' is full. Ask Wendel to upgrade it.'):'You need a '+BNAME[b].toLowerCase()+' first (Wendel builds it).',price:A.price,btn:'Buy',enabled:st.lv>0&&room>0&&INV.gold>=A.price,onClick:()=>buyAnimal(k)});}
  for(const [n,p,d] of ITEMS){if((n==='Milk Bucket'||n==='Sickle')&&INV.items[n])continue;shopRow(list,{title:n,desc:d+' · you have '+(n==='Grass Seeds'?INV.seed.rumput||0:INV.items[n]||0),price:p,btn:'Buy',enabled:INV.gold>=p,onClick:()=>{if(INV.gold<p){AudioSys.sfx('deny');return;}INV.gold-=p;if(n==='Grass Seeds')INV.seed.rumput=(INV.seed.rumput||0)+1;else give(n,1);AudioSys.sfx('coin');toast('Bought '+n);if(n==='Sickle')refreshToolIconsHook&&refreshToolIconsHook();renderShop();hud();}});}}
export let refreshToolIconsHook=null;export const setRefreshHook=f=>{refreshToolIconsHook=f;};
export function buyAnimal(kind){const A=ANIM[kind],b=A.bld,st=RANCH()[b];
  if(!st.lv){say('Rosa — Rancher',['You’ll need a '+BNAME[b].toLowerCase()+' before I can sell you a '+A.baby.toLowerCase()+'.','Wendel the carpenter builds them overnight.']);return;}
  if(inB(b).length>=CAP[st.lv]){say('Rosa — Rancher',['Your '+BNAME[b].toLowerCase()+' is full! Ask Wendel to make it bigger first.']);return;}
  if(INV.gold<A.price){AudioSys.sfx('deny');toast('Not enough gold');return;}
  askName('Name your '+A.baby.toLowerCase(),A.baby,name=>{INV.gold-=A.price;const R=RANCH();ANIMALS().push({id:R.seq++,kind,name,adult:false,grow:0,aff:15,fed:0,pet:0,milk:null,born:GS.day});
    AudioSys.sfx('catch');toast(name+' the '+A.baby.toLowerCase()+' is waiting in your '+BNAME[b].toLowerCase()+'!');renderShop();hud();});}

/* ---- naming dialog ---- */
let nameEl=null;export let nameOpen=false;
export function askName(title,def,cb){if(!nameEl){nameEl=document.createElement('div');nameEl.id='namebox';document.body.appendChild(nameEl);}nameOpen=true;
  nameEl.innerHTML='<div class="box"><b></b><input maxlength="12"><footer><button class="x">Cancel</button><button class="ok">OK</button></footer></div>';nameEl.querySelector('b').textContent=title;
  const inp=nameEl.querySelector('input');inp.value=def||'';nameEl.classList.add('show');setTimeout(()=>{inp.focus();inp.select();},50);
  const done=ok=>{nameOpen=false;nameEl.classList.remove('show');const v=inp.value.trim().slice(0,12);if(ok&&v)cb(v);};
  nameEl.querySelector('.ok').onclick=()=>done(true);nameEl.querySelector('.x').onclick=()=>done(false);inp.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')done(true);if(e.key==='Escape')done(false);};}

/* ---- feeding ---- */
export function feedFromTrough(b){const R=RANCH();for(const a of inB(b)){if(a.fed===GS.day)continue;const p=portion(a);if(R.trough[b]+1e-6>=p){R.trough[b]-=p;a.fed=GS.day;}}}
export function fillTrough(b,quiet){const R=RANCH(),feed=b==='coop'?'Chicken Feed':'Fodder',need=Math.ceil(inB(b).filter(a=>a.fed!==GS.day).reduce((s,a)=>s+portion(a),0)-R.trough[b]-1e-6);
  if(need<=0){if(!quiet)toast('The trough already has enough for today.');feedFromTrough(b);return 0;}const n=Math.min(need,INV.items[feed]||0);
  if(!n){if(!quiet){toast('You have no '+feed+'.');AudioSys.sfx('deny');}return 0;}INV.items[feed]-=n;R.trough[b]+=n;feedFromTrough(b);if(!quiet){AudioSys.sfx('harvest');toast('Put '+n+' '+feed+' in the trough.');hud();}return n;}
/* called by sleep(): finish building work, monster helpers, eat, grow, produce. Returns morning messages. */
export function livestockNewDay(jobs,dropMaps){const R=RANCH(),msg=[];let rebuilt=false;
  for(const b of ['coop','barn'])if(R[b].build){R[b].lv=R[b].build;R[b].build=0;rebuilt=true;msg.push('Wendel finished your '+BNAME[b].toLowerCase()+(R[b].lv>1?' (Lv'+R[b].lv+')':'')+'!');}
  if(rebuilt&&dropMaps)dropMaps();
  const prev=GS.day-1;  // the day that just ended
  if(jobs.feed)for(const b of ['coop','barn']){const keep=GS.day;GS.day=prev;fillTrough(b,true);GS.day=keep;}
  let grew=[],eggs=0,milk=0;
  for(const a of ANIMALS()){const keep=GS.day;GS.day=prev;if(a.fed!==prev){const b=ANIM[a.kind].bld,p=portion(a);if(R.trough[b]+1e-6>=p){R.trough[b]-=p;a.fed=prev;}}GS.day=keep;
    if(a.fed===prev){a.aff=Math.min(100,a.aff+3);
      if(!a.adult){a.grow++;if(a.grow>=ANIM[a.kind].grow){a.adult=true;grew.push(a.name+' grew into a '+ANIM[a.kind].adult.toLowerCase()+'!');}}
      else{const r=a.aff+Math.random()*20,q=r<45?0:r<88?1:2,P=ANIM[a.kind].prod[q];if(a.kind==='chicken'){R.eggs.push(P);eggs++;}else{a.milk=P;milk++;}}}
    else a.aff=Math.max(0,a.aff-6);}
  if(jobs.collect&&R.eggs.length){for(const e of R.eggs)give(e,1);msg.push('Your monster helper collected '+R.eggs.length+' egg'+(R.eggs.length>1?'s':'')+'.');R.eggs=[];}
  else if(eggs)msg.push(eggs+' egg'+(eggs>1?'s are':' is')+' waiting in the coop.');
  if(milk)msg.push(milk+' cow'+(milk>1?'s are':' is')+' ready to milk.');msg.push(...grew);
  const hungry=ANIMALS().filter(a=>a.fed!==prev).length;if(hungry)msg.push(hungry+' animal'+(hungry>1?'s were':' was')+' not fed yesterday.');
  return msg.join(' ');}

/* ---- the animal panel (E next to an animal) ---- */
function animalMenu(a){const A=ANIM[a.kind],left=A.grow-a.grow;
  const info=stageName(a)+' · '+hearts(a)+' · fed today: '+(a.fed===GS.day?'yes':'no')+(a.adult?(a.kind==='cow'?(a.milk?' · '+a.milk+' ready':' · no milk today'):''):' · '+left+' fed day'+(left>1?'s':'')+' until grown');
  const opts=[['Pet',()=>{if(a.pet===GS.day){say(a.name,['('+a.name+' is already happy from your petting today.)']);return;}a.pet=GS.day;a.aff=Math.min(100,a.aff+5);AudioSys.sfx('heal');toast(a.name+' looks happy! ♥');}]];
  if(a.kind==='cow'&&a.adult&&a.milk)opts.push(['Milk',()=>{if(!INV.items['Milk Bucket']){say(a.name,['You need a Milk Bucket. Rosa at the ranch sells them.']);return;}give(a.milk,1);toast('+1 '+a.milk);a.milk=null;a.aff=Math.min(100,a.aff+1);AudioSys.sfx('water');hud();}]);
  opts.push(['Rename',()=>askName('Rename '+a.name,a.name,n=>{a.name=n;toast('Now called '+n);})],['Bye',null]);
  ask(a.name+' the '+stageName(a),info,opts);}

/* ---- interiors: nests / stalls, the trough, and the animals walking around ---- */
const TEXS={};const tx=k=>TEXS[k]||(TEXS[k]={cow:[cowSpr(0),cowSpr(1)],chicken:[chickenSpr(0),chickenSpr(1)],chick:[chickSpr(0),chickSpr(1)],calf:[cowSpr(0),cowSpr(1)]}[k].map(c=>TX(c,null,null,{nomip:1})));
export function chickSpr(f){const c=cv(12,12),g=c.getContext('2d'),R=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h);},by=f?1:0;
  ell(g,6,7,4,3.4,'#f8d84a');ell(g,7,6,2.5,2,'#fff0a0');R(1,4+by,4,4,'#f8d84a');R(0,6+by,1,1,'#e8a020');R(2,5+by,1,1,'#1d1626');R(5,10,1,2,'#e8a020');R(7,10,1,2,'#e8a020');return outline(c,'#5a4a20');}
export function livestockInterior(k,Mp,b){const R=RANCH(),lv=Math.max(1,R[b].lv),W=Mp.W,L=Mp.L,BW=-L/2,n=CAP[lv];Mp.ranchB=b;
  const hay=STD(TX(hayTex(),1,1));
  if(b==='coop'){const sp=Math.min(1.2,(W-1.6)/n);for(let i=0;i<n;i++){const x=-((n-1)*sp)/2+i*sp;k.box(.9*sp/1.2,.45,.7,MAT_WOOD,x,.5,BW+.45);k.box(.8*sp/1.2,.1,.6,hay,x,.76,BW+.45,false);}
    Mp.eggS=sprites(eggSpr(),.6,.38,Array.from({length:8},(_,i)=>({x:-((n-1)*sp)/2+Math.min(i,n-1)*sp,y:.78,z:BW+.55,s:0})),{});Mp.eggSp=sp;Mp.eggN=n;
    Mp.inter.push({x:0,z:BW+1.4,r:1.8,get label(){return R.eggs.length?'Collect eggs ('+R.eggs.length+')':'Look in the nests';},act:()=>{if(!R.eggs.length){say('Nests',['No eggs yet. Fed hens lay an egg the next morning.']);return;}for(const e of R.eggs)give(e,1);toast('Collected '+R.eggs.length+' egg'+(R.eggs.length>1?'s':''));R.eggs=[];AudioSys.sfx('harvest');hud();}});}
  else{const sw=(W-2)/Math.max(2,n/2);for(let i=0;i<=Math.max(2,n/2);i++)k.box(.16,1.2,2.4,MAT_DARKW,-W/2+1+i*sw,.6,BW+1.4);k.box(W-2,.14,.14,MAT_WOOD,0,1.15,BW+2.6,false);
    k.hay([[-W/2+.8,L/2-1.2,1],[W/2-.8,L/2-1.4,.9]]);}
  // the trough: longer with each level
  const tw=Math.min(W-3,1.4+lv*1.2),tz=b==='coop'?.6:BW+3.2;k.box(tw,.5,.6,MAT_WOOD,b==='coop'?W/2-tw/2-.6:0,.25,tz);
  Mp.troughFill=new THREE.Mesh(new THREE.BoxGeometry(tw-.2,.06,.42),COL(b==='coop'?'#e0c060':'#7ab050'));Mp.troughFill.position.set(b==='coop'?W/2-tw/2-.6:0,.48,tz);Mp.group.add(Mp.troughFill);
  Mp.inter.push({x:b==='coop'?W/2-tw/2-.6:0,z:tz+.9,r:1.5,get label(){return'Fill trough ('+(Math.round(R.trough[b]*10)/10)+' in it)';},act:()=>fillTrough(b)});
  Mp.animals=new Map();Mp.tick=(dt,T)=>tickInterior(Mp,dt,T);}
function tickInterior(Mp,dt,T){const b=Mp.ranchB,R=RANCH(),list=inB(b),W=Mp.W,L=Mp.L;
  if(Mp.eggS){const M=new THREE.Matrix4(),n=Mp.eggN,sp=Mp.eggSp;for(let i=0;i<8;i++){const s=i<Math.min(R.eggs.length,n)?1:0;M.compose(new THREE.Vector3(-((n-1)*sp)/2+Math.min(i,n-1)*sp,.78,-L/2+.55),new THREE.Quaternion(),new THREE.Vector3(s,s,s));Mp.eggS.setMatrixAt(i,M);}Mp.eggS.instanceMatrix.needsUpdate=true;}
  if(Mp.troughFill)Mp.troughFill.visible=R.trough[b]>.01;
  const want=new Set(list.map(a=>a.id+(a.adult?'A':'B')));
  for(const [key,c] of Mp.animals)if(!want.has(key)){Mp.group.remove(c.m);Mp.group.remove(c.sh);const i=Mp.inter.indexOf(c.it);if(i>=0)Mp.inter.splice(i,1);Mp.animals.delete(key);}
  for(const a of list){const key=a.id+(a.adult?'A':'B');let c=Mp.animals.get(key);
    if(!c){const big=a.kind==='cow',w=big?(a.adult?2.1:1.3):(a.adult?.62:.42),h=big?(a.adult?1.5:.93):(a.adult?.62:.42),t=tx(big?(a.adult?'cow':'calf'):(a.adult?'chicken':'chick')),geo=new THREE.PlaneGeometry(w,h);geo.translate(0,h/2,0);
      const mat=new THREE.MeshLambertMaterial({map:t[0],alphaTest:.5,side:THREE.DoubleSide}),m=new THREE.Mesh(geo,mat);m.castShadow=true;const sh=new THREE.Mesh(new THREE.PlaneGeometry(w*.9,w*.4),new THREE.MeshBasicMaterial({map:SHADOW_TEX,transparent:true,depthWrite:false,opacity:.5}));sh.rotation.x=-Math.PI/2;
      Mp.group.add(m);Mp.group.add(sh);c={m,sh,mat,t,x:(Math.random()-.5)*(W-3),z:(Math.random()*.6-.1)*(L/2),tx:0,tz:0,wait:Math.random()*2,face:1,a:Math.random()*9,moving:false,hop:a.kind==='chicken'};
      c.it={get x(){return c.x;},get z(){return c.z;},r:big?1.6:1.1,get label(){return a.name+' the '+stageName(a);},act:()=>animalMenu(a)};Mp.inter.push(c.it);Mp.animals.set(key,c);}
    c.a+=dt;if(c.moving){const dx=c.tx-c.x,dz=c.tz-c.z,d=Math.hypot(dx,dz),sp=(c.hop?.9:.45)*dt;if(d<.05||Math.hypot(hero.x-c.x,hero.z-c.z)<.8){c.moving=false;c.wait=1+Math.random()*4;}else{c.x+=dx/d*Math.min(sp,d);c.z+=dz/d*Math.min(sp,d);if(Math.abs(dx)>.02)c.face=dx>0?-1:1;}}
    else if((c.wait-=dt)<0){c.tx=(Math.random()-.5)*(W-3.2);c.tz=-L/2+(b==='barn'?3.8:1.6)+Math.random()*(L-(b==='barn'?5.4:3));c.moving=true;}
    const f=c.moving?Math.floor(c.a*(c.hop?8:3))%2:(Math.sin(c.a*.7+c.x)>.3?1:0);if(c.mat.map!==c.t[f])c.mat.map=c.t[f];
    c.m.position.set(c.x,c.hop&&c.moving?Math.abs(Math.sin(c.a*14))*.05:0,c.z);c.m.quaternion.copy(camera.quaternion);c.m.scale.x=c.face;c.sh.position.set(c.x,.03,c.z);}}
export function ranchQuestText(){const q=INV.ranchQ||0,R=RANCH();if(!q)return'';if(q===1)return ANIMALS().some(a=>a.kind==='chicken')?'Tell Rosa at the ranch about your new chick.':R.coop.lv?'Buy your first chick from Rosa at her ranch (north-east of the village, below the hill).':R.coop.build?'Wendel is building your coop tonight.':'Order a Chicken Coop from Wendel the carpenter, then visit Rosa again.';
  if(q===2)return'Feed your chick every day: put Chicken Feed in the coop trough.';return'';}
