/* Monster farm jobs and wild encounters. */
import {CROP} from '../core/crops.js';
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {AudioSys} from './audio.js';
import {Battle,FOODN,MONS,baseOf,mkBoss,mkMon} from './battle.js';
import {$} from '../core/dom.js';
import {camera} from '../core/renderer.js';
import {SHADOW_TEX} from '../core/geom.js';
import {burst} from '../core/particles.js';
import {keys} from '../core/input.js';
import {MAPS} from '../maps/common.js';
import {goMap} from '../maps/index.js';
import {HS,INV,bonus,gainExp} from './player.js';
import {FB,FIELD,repaintTile,updCrop} from './farming.js';
import {hud,toast} from '../ui/hud.js';
import {monOpen,renderMon} from '../ui/monsters.js';
import {hero} from '../core/hero.js';
import {homeWake} from './house.js';
import {FISH,stopFishing} from './fishing.js';

/* ================= JENDELA MONSTER & TUGAS LADANG ================= */
export const JOBS={mochi:{id:'water',name:'Watering',desc:'Waters dry tiles that have seeds or crops'},jamoo:{id:'harvest',name:'Harvesting',desc:'Picks ripe crops into your bag'},
  pebble:{id:'feed',name:'Feeding',desc:'Fills the coop and barn troughs from your bag every night'},batto:{id:'collect',name:'Collecting',desc:'Gathers the coop’s eggs into your bag every morning'}};
export const WORK=new Map();
export const jobOf=m=>JOBS[baseOf(m.type)];
export function setJob(m,on){m.job=on&&jobOf(m)?jobOf(m).id:null;const w=WORK.get(m);if(w){w.st='idle';w.t=.3;w.tile=-1;}}
function jobTile(m,w){const id=m.job,taken=new Set();for(const [o,x] of WORK)if(o!==m&&x.tile>=0)taken.add(x.tile);let best=-1,bd=1e9,pri=0;
  const anyT=FIELD.till.some(v=>v);if(id==='till'&&(w.count||0)>=14+m.lv*4)return -1;
  for(let i=0;i<600;i++){if(taken.has(i))continue;let ok=0;const tx=i%FB.w,tz=Math.floor(i/FB.w);
    if(id==='water')ok=FIELD.till[i]&&!FIELD.wet[i]&&FIELD.crop[i]?1:0;else if(id==='harvest')ok=FIELD.crop[i]&&FIELD.crop[i]!=='rumput'&&FIELD.stage[i]>=3?1:0;else if(id==='feed'||id==='collect')ok=0;
    else if(!FIELD.till[i])ok=!anyT?(i===0?1:0):((tx>0&&FIELD.till[i-1])||(tx<FB.w-1&&FIELD.till[i+1])||(tz>0&&FIELD.till[i-FB.w])||(tz<FB.h-1&&FIELD.till[i+FB.w]))?1:0;
    if(!ok)continue;const d=Math.hypot(FB.x0+tx+.5-w.x,FB.z0+tz+.5-w.z);if(ok>pri||(ok===pri&&d<bd)){pri=ok;bd=d;best=i;}}
  return best;}
/* Every tamed monster that is not the partner and not away lives on the farm: workers do their job and
   wander between tasks; the others stroll, stop, look around and hop now and then. */
const roamBox=()=>[FB.x0-2.5,FB.x0+FB.w+2.5,FB.z0-1.8,FB.z0+FB.h+1.8];
function pickSpot(w,near){const B=roamBox();if(near){w.tx=Math.max(B[0],Math.min(B[1],w.x+(Math.random()-.5)*7));w.tz=Math.max(B[2],Math.min(B[3],w.z+(Math.random()-.5)*5));}else{w.tx=B[0]+Math.random()*(B[1]-B[0]);w.tz=B[2]+Math.random()*(B[3]-B[2]);}}
function dropMesh(w){if(w.m&&w.m.parent){w.m.parent.remove(w.m);w.sh.parent.remove(w.sh);}w.m=null;w.sh=null;}
export function updWorkers(dt){const farm=MAPS.farm,vis=GS.M&&GS.M.id==='farm';
  const here=new Set(INV.mon.filter((m,i)=>!m.away&&i!==INV.partner));
  for(const [m,w] of WORK)if(!here.has(m)){dropMesh(w);WORK.delete(m);}
  for(const m of here){let w=WORK.get(m);if(!w){const B=roamBox();w={x:B[0]+Math.random()*(B[1]-B[0]),z:B[2]+Math.random()*(B[3]-B[2]),tile:-1,st:'idle',t:.5+Math.random()*2,count:0,face:1,a:Math.random()*9,hopT:0};WORK.set(m,w);}
    if(farm&&!w.m&&farm.monF&&farm.monF[m.type]){const geo=new THREE.PlaneGeometry(1.5,1.5);geo.translate(0,.75,0);w.tex=farm.monF[m.type];w.mat=new THREE.MeshLambertMaterial({map:w.tex[0],alphaTest:.5,side:THREE.DoubleSide});w.m=new THREE.Mesh(geo,w.mat);w.m.castShadow=true;
      w.m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:w.tex[0],alphaTest:.5,side:THREE.DoubleSide});w.sh=new THREE.Mesh(new THREE.PlaneGeometry(1.3,.6),new THREE.MeshBasicMaterial({map:SHADOW_TEX,transparent:true,depthWrite:false,opacity:.5}));w.sh.rotation.x=-Math.PI/2;farm.group.add(w.m);farm.group.add(w.sh);}
    w.a+=dt;const sp0=(1.1+m.lv*.08)*dt;
    const walkTo=(tx,tz,sp)=>{const dx=tx-w.x,dz=tz-w.z,d=Math.hypot(dx,dz);if(Math.abs(dx)>.05)w.face=dx>0?1:-1;if(d<=sp){w.x=tx;w.z=tz;return true;}w.x+=dx/d*sp;w.z+=dz/d*sp;return false;};
    if(w.st==='idle'){if((w.t-=dt)<=0){const i=m.job?jobTile(m,w):-1;if(i>=0){w.tile=i;w.st='go';}else{pickSpot(w,true);w.st='stroll';}}
      else if(w.hopT<=0&&Math.random()<dt*.25){w.hopT=.5;}else if(Math.random()<dt*.3)w.face=-w.face;}   // look around, hop now and then
    else if(w.st==='stroll'){if(walkTo(w.tx,w.tz,sp0*.55)){w.st='idle';w.t=1.5+Math.random()*4;}}
    else if(w.st==='go'){const tx=FB.x0+(w.tile%FB.w)+.5,tz=FB.z0+Math.floor(w.tile/FB.w)+.35;if(walkTo(tx,tz,sp0*1.2)){w.st='work';w.t=Math.max(1,3.4-m.lv*.25);}}
    else if((w.t-=dt)<=0){const i=w.tile,cx=FB.x0+(i%FB.w)+.5,cz=FB.z0+Math.floor(i/FB.w)+.5;let did=false;
      if(m.job==='water'&&FIELD.till[i]&&!FIELD.wet[i]&&FIELD.crop[i]){FIELD.wet[i]=1;did=true;if(vis){AudioSys.sfx('water');burst('drop',cx,.6,cz,8);}}
      else if(m.job==='harvest'&&FIELD.crop[i]&&FIELD.stage[i]>=3){INV.crop[FIELD.crop[i]]++;FIELD.crop[i]='';FIELD.stage[i]=0;FIELD.till[i]=0;FIELD.wet[i]=0;did=true;if(vis){AudioSys.sfx('harvest');burst('leaf',cx,.6,cz,8);}}
      else if(m.job==='till'&&!FIELD.till[i]){FIELD.till[i]=1;did=true;if(vis){AudioSys.sfx('hoe');burst('dust',cx,.1,cz,8);}}
      if(did){if(GS.fieldCanvas)repaintTile(i);updCrop(i);w.count++;m.done=(m.done||0)+1;if(m.done%5===0)addAff(m,1);if(gainExp(m,2,false))toast(m.name+' reached Lv'+m.lv+' through hard work!');if(monOpen)renderMon();}
      w.tile=-1;w.st='idle';w.t=.4+Math.random()*1.2;}
    if(w.hopT>0)w.hopT-=dt;
    if(w.m&&vis){const mv=w.st==='go'||w.st==='stroll',f=w.st==='work'?Math.floor(w.a*6)%2:mv?Math.floor(w.a*4)%2:Math.floor(w.a*1.5)%2,tx=w.tex[f];if(w.mat.map!==tx){w.mat.map=tx;w.m.customDepthMaterial.map=tx;}
      const hop=mv?Math.abs(Math.sin(w.a*9))*.12:w.st==='work'?Math.abs(Math.sin(w.a*7))*.2:w.hopT>0?Math.sin((.5-w.hopT)/.5*Math.PI)*.35:0;w.m.position.set(w.x,hop,w.z);w.m.quaternion.copy(camera.quaternion);const k=petScale(m.type);w.m.scale.set(w.face*k,k,k);w.sh.scale.setScalar(k);w.sh.position.set(w.x,.08,w.z);}}}

/* drop worker meshes when the farm map is rebuilt (new season) */
export function resetWorkerMeshes(){for(const w of WORK.values()){w.m=null;w.sh=null;}}
/* tamed monsters that can still evolve walk around at 70% size */
export const petScale=t=>MONS[t]&&MONS[t].evo?.7:1;
/* ================= PERTEMUAN MONSTER ================= */
export async function startBattle(c){if(GS.busy||Battle.active)return;GS.busy=true;hero.moving=false;const f=$('fade');f.querySelector('span').textContent='!';f.classList.add('on');AudioSys.sfx('encounter');await new Promise(r=>setTimeout(r,420));
  stopFishing();const T=GS.M.monPool||['mochi','jamoo','tanduk'],types=[c.kind];if(Math.random()<.5)types.push(T[Math.random()*T.length|0]);if((HS.lv>=3||GS.M.mine)&&Math.random()<.45)types.push(T[Math.random()*T.length|0]);
  if(c.boss)types.length=1;
  const enemies=c.boss?[mkBoss(c.kind)]:types.map(t=>mkMon(t,GS.M.monLv?Math.max(1,GS.M.monLv-1+(Math.random()*3|0)):Math.max(1,Math.min(9,HS.lv-1+(Math.random()*2|0)))));const partner=INV.partner>=0&&!INV.mon[INV.partner].away?INV.mon[INV.partner]:null;
  for(const m of enemies)dexMark(m.type,'seen');
  AudioSys.mode('battle');const pr=Battle.start({hero:HS,partner,enemies,items:INV.items,crops:INV.crop,fish:Object.keys(FISH),bg:GS.M.bg||(GS.M.mine?'cave':'forest'),bonus:bonus(),canCatch:n=>INV.mon.length+n<6});f.classList.remove('on');
  const r=await pr;AudioSys.mode('field');const msg=[];
  if(r.win){INV.gold+=r.gold;if(gainExp(HS,r.exp,true))msg.push('Hero reached Lv'+HS.lv+'!');if(partner&&partner.hp>0&&gainExp(partner,r.exp,false))msg.push(partner.name+' reached Lv'+partner.lv+'!');if(partner)addAff(partner,3);}
  if(c.boss&&r.win)msg.push(bossDefeated(c));
  for(const m of r.captured){m.aff=m.aff||10;dexMark(m.type,'tamed');INV.mon.push(m);if(INV.partner<0){INV.partner=INV.mon.length-1;msg.push(m.name+' is now your partner!');}else msg.push(m.name+' joined your monster friends.');}
  if(HS.hp<=0)HS.hp=1;if(partner&&partner.hp<=0)partner.hp=1;
  if(r.captured.length&&monOpen)renderMon();
  if(r.fled){c.cool=5;}else if(!r.lose){c.dead=true;c.resp=45;c.deadDay=GS.day;c.m.visible=false;c.sh.visible=false;}
  keys.KeyW=keys.KeyA=keys.KeyS=keys.KeyD=keys.ArrowUp=keys.ArrowDown=keys.ArrowLeft=keys.ArrowRight=false;GS.busy=false;GS.last=performance.now();hud();
  if(r.lose){HS.hp=HS.mhp;HS.mp=HS.mmp;for(const m of INV.mon){m.hp=m.mhp;m.mp=m.mmp;}await goMap('in:home',homeWake(),'down');toast('You were carried home to rest…');}
  else if(msg.length)toast(msg.join(' '));}

/* ================= W6: bestiary, affinity, evolution, bosses ================= */
export function dexMark(t,k){const d=INV.dex[t]||(INV.dex[t]={});d[k]=1;if(k==='tamed')d.seen=1;}
export function addAff(m,v){m.aff=Math.min(100,(m.aff||0)+v);}
export const EVO_LV=10,EVO_AFF=60;
export const canEvolve=m=>!!MONS[m.type].evo&&m.lv>=EVO_LV&&(m.aff||0)>=EVO_AFF;
export function evolve(m){const A=MONS[m.type],nt=A.evo,B=MONS[nt];if(!canEvolve(m))return false;
  const wasJob=m.job;if(wasJob)setJob(m,false);const old=m.name;
  m.type=nt;if(m.name===A.name)m.name=B.name;m.mhp=Math.round(m.mhp*1.35);m.hp=m.mhp;m.atk=Math.round(m.atk*1.35);m.def=Math.round(m.def*1.35);m.spd=B.spd;m.mmp+=3;m.mp=m.mmp;
  if(wasJob)setJob(m,true);dexMark(nt,'tamed');AudioSys.sfx('catch');toast(old+' evolved into '+B.name+'!');hud();return true;}
/* give a monster friend its favourite food: +8 affinity once a day, heals 30% */
export const foodCount=f=>CROP[f]?INV.crop[f]||0:INV.items[f]||0;
export function feedFriend(m){const f=MONS[m.type].food;if(m.fedDay===GS.day){toast(m.name+' is full for today.');AudioSys.sfx('deny');return false;}
  if(!foodCount(f)){toast('You have no '+FOODN[f]+'.');AudioSys.sfx('deny');return false;}
  if(CROP[f])INV.crop[f]--;else INV.items[f]--;m.fedDay=GS.day;addAff(m,8);m.hp=Math.min(m.mhp,m.hp+Math.round(m.mhp*.3));
  AudioSys.sfx('heal');toast(m.name+' happily eats the '+FOODN[f]+'! Affinity +8');hud();return true;}
/* bosses: unique drop + unlock (called after a won boss battle) */
export const BOSS_UNLOCK={thornback:'The path west to Moonlit Hollow is open!',rockjaw:'The way down to floor 7 is open!',wyrm:'The ladder down to the Crystal Lake on floor 12 is free!',kraken:'The galleon’s treasure hold is open!'};
export const bossHooks={};   // filled by maps: {wyrm:Mp=>…}
function bossDefeated(c){const k=c.kind,B=MONS[k];INV.bosses[k]=true;INV.items[B.drop]=(INV.items[B.drop]||0)+1;
  if(c.coll){const i=GS.M.coll.indexOf(c.coll);if(i>=0)GS.M.coll.splice(i,1);}if(bossHooks[k])bossHooks[k](GS.M);
  return B.name+' is defeated! Got: '+B.drop+'. '+BOSS_UNLOCK[k];}
export function startBoss(c){if(INV.bosses[c.kind])return;startBattle(c);}
