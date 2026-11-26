/* W5 – The Old Mine under Greywind Pass. 12 floors in 6 ore zones (2 floors each):
   Stone Halls → Copper Vein → Iron Deeps → Silver Grotto → Gold Caverns → Diamond Depths.
   Floors are generated from (floor, day): rocks come back every morning. The pickaxe tier gates the ore.
   Floors 5+ are dark (bring a Lantern). The first floor of every zone has a lift and a save crystal.
   Saved: INV.mine = {deep: deepest floor reached, lifts: [lift floors reached]}. */
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {mulberry} from '../art/chars.js';
import {cobbleTile,fireTex,ladderSpr,monSpr,oreRockSpr,stoneTile} from '../art/art.js';
import {setLoad,tick} from '../core/dom.js';
import {COL,STD,TX,scene} from '../core/renderer.js';
import {MAT_DARKW,MAT_WOOD,add,box,plane} from '../core/geom.js';
import {sprites} from '../core/sprites.js';
import {spawnBoss,spawnWild,wildMonsters} from './wild.js';
import {bossHooks} from './monsters.js';
import {waterTex} from '../art/art.js';
import {burst} from '../core/particles.js';
import {MAPS,barrel,crate,newMap} from '../maps/common.js';
import {goMap} from '../maps/index.js';
import {glowPoints} from './nightfx.js';
import {AudioSys} from './audio.js';
import {HS,INV} from './player.js';
import {tire} from './hunger.js';
import {PICK,toolName} from './tools.js';
import {saveGame} from './save.js';
import {closeShop,openShop,registerTab,shopRow} from './shops.js';
import {hud,toast} from '../ui/hud.js';
import {hero} from '../core/hero.js';

export const FLOORS=12,DARK_FROM=5;
export const MTN_ENTRY=[0,-20.6];   // where the mine mouth puts you on the mountain
export const ZONES=[null,
  {ore:'stone',name:'Stone Halls',tint:'#8a8378'},{ore:'copper',name:'Copper Vein',tint:'#9a7a64'},{ore:'iron',name:'Iron Deeps',tint:'#7a7a86'},
  {ore:'silver',name:'Silver Grotto',tint:'#8a92a6'},{ore:'gold',name:'Gold Caverns',tint:'#a08a5a'},{ore:'diamond',name:'Diamond Depths',tint:'#6a8aa8'}];
export const zoneOf=n=>Math.ceil(n/2);
export const isLift=n=>n%2===1;
// tier = pickaxe tier needed · hits with exactly that tier · drop item
export const ROCKS={stone:{name:'Stone',tier:1,hits:2,drop:'Stone'},copper:{name:'Copper Ore',tier:1,hits:3,drop:'Copper Ore'},iron:{name:'Iron Ore',tier:2,hits:3,drop:'Iron Ore'},
  silver:{name:'Silver Ore',tier:3,hits:3,drop:'Silver Ore'},gold:{name:'Gold Ore',tier:4,hits:3,drop:'Gold Ore'},diamond:{name:'Diamond',tier:5,hits:4,drop:'Diamond'}};
export const ORE_PRICE={'Stone':2,'Copper Ore':15,'Iron Ore':30,'Silver Ore':60,'Gold Ore':120,'Diamond':400};
const ORDER=['stone','copper','iron','silver','gold','diamond'];
const POOL={1:['batto'],2:['batto','pebble'],3:['batto','pebble','crab'],4:['batto','pebble','crab'],5:['pebble','crab','batto'],6:['crab','pebble','batto']};
const an=w=>(/^[AEIOU]/.test(w)?'an ':'a ')+w;

const ROCKTX={};
const _m=new THREE.Matrix4(),_p=new THREE.Vector3(),_q=new THREE.Quaternion(),_s=new THREE.Vector3();
function setInst(im,i,x,z,s){_p.set(x,0,z);_s.set(s,s,s);_m.compose(_p,_q,_s);im.setMatrixAt(i,_m);im.instanceMatrix.needsUpdate=true;}

export async function buildMine(n){const W=26,L=18,H=3.6,Z=ZONES[zoneOf(n)],R=mulberry(n*977+GS.day*131),dark=n>=DARK_FROM;
  const Mp=newMap('mine:'+n,{bounds:[-W/2+.5,W/2-.5,-L/2+.6,L/2-.5],cam:[-(W/2-5.5),W/2-5.5,-L/2+3.4,L/2-1.8],edgeZ:-80,zone:['The Old Mine','Floor '+n+' · '+Z.name],
    indoor:true,mine:n,dark,lampPos:[],fires:[],rocks:[],monPool:POOL[zoneOf(n)],monLv:Math.round(1+n*1.15)});
  Mp.gh=()=>0;Mp.waterD=()=>99;GS.M=Mp;GS.ROOT=Mp.group;scene.add(Mp.group);setLoad('Climbing down…',.5);await tick();
  const tint=new THREE.Color(Z.tint);
  plane(W,L,STD(TX(cobbleTile(),W/2,L/2),{color:tint}),0,0,0,-Math.PI/2);plane(80,80,new THREE.MeshBasicMaterial({color:0x040306}),0,-.05,0,-Math.PI/2);
  const wm=STD(TX(stoneTile(40+n,['#2a2622','#3a3530','#4a443c','#5a5348','#6a6254']),W/3,1.2),{color:tint}),sm=STD(TX(stoneTile(60+n,['#2a2622','#3a3530','#4a443c','#5a5348','#6a6254']),L/3,1.2),{color:tint});
  box(W+2,H,1,wm,0,H/2,-L/2-.5);for(const s of [1,-1])box(1,H,L+1,sm,s*(W/2+.5),H/2,0);box(W+2,.6,1,wm,0,.3,L/2+.5);
  for(const x of [-8,0,8]){for(const s of [-1,1])box(.28,H,.28,MAT_DARKW,x+s*1.3,H/2,-L/2+.18,{nocast:1});box(3,.3,.34,MAT_DARKW,x,H-.4,-L/2+.2,{nocast:1});}
  const used=[];const free=(x,z,r)=>Math.abs(x)<W/2-1&&Math.abs(z)<L/2-1&&used.every(u=>Math.hypot(u[0]-x,u[1]-z)>u[2]+r);
  const spot=(r,f)=>{for(let i=0;i<200;i++){const x=(R()-.5)*(W-2),z=(R()-.5)*(L-2);if((!f||f(x,z))&&free(x,z,r)){used.push([x,z,r]);return[x,z];}}return null;};
  if(n===FLOORS)used.push([SPRING.x,SPRING.z,SPRING.r+1.2]);
  // entrance: ladder up against the left wall
  const ex=-W/2+.5,ez=L/2-2.4;Mp.entry=[ex+2,ez];used.push([ex+2,ez,3]);
  sprites(ladderSpr(),.8,2.6,[{x:ex+.25,z:ez}],{cast:1});Mp.coll.push({cx:ex+.3,cz:ez,r:.35});
  Mp.inter.push({x:ex+1.4,z:ez,r:1.4,label:n===1?'Climb up to Greywind Pass':'Climb up to floor '+(n-1),act:()=>n===1?goMap('mountain',MTN_ENTRY,'down'):goMap('mine:'+(n-1),M2=>M2.downSpot,'down')});
  if(isLift(n)){const lx=ex+4.6,lz=L/2-1.4;used.push([lx,lz,1.6]);for(const s of [-1,1])for(const t of [-1,1])box(.12,2.6,.12,MAT_DARKW,lx+s*.7,1.3,lz+t*.5);box(1.6,.12,1.2,MAT_DARKW,lx,2.6,lz);box(1.5,.08,1.1,MAT_WOOD,lx,.04,lz);
    Mp.coll.push({x0:lx-.75,x1:lx+.75,z0:lz-.55,z1:lz+.55});Mp.inter.push({x:lx,z:lz-1.1,r:1.3,label:'Use the lift',act:()=>openShop('lift')});
    const cx=ex+7.2,cz=L/2-1.6;used.push([cx,cz,1.2]);const cr=new THREE.Mesh(new THREE.OctahedronGeometry(.36,0),new THREE.MeshBasicMaterial({color:new THREE.Color(1.4,1.9,2.2)}));cr.position.set(cx,1.1,cz);Mp.group.add(cr);Mp.crystal=cr;
    box(.7,.5,.7,STD(TX(stoneTile(9),1,1)),cx,.25,cz);Mp.coll.push({cx,cz,r:.5});Mp.lampPos.push([cx,1.1,cz]);
    Mp.inter.push({x:cx,z:cz-1,r:1.3,label:'Touch the save crystal',act:()=>{HS.hp=HS.mhp;HS.mp=HS.mmp;for(const m of INV.mon){m.hp=m.mhp;m.mp=m.mmp;}saveGame();AudioSys.sfx('heal');hud();toast('A cool light washes over you. HP/MP restored and game saved.');}});}
  // ladder down (none on the bottom floor)
  if(n<FLOORS){const p=spot(2.2,(x,z)=>x>-2&&z<1)||[W/2-3,-L/2+2.5];const [hx,hz]=p;
    const hole=new THREE.Mesh(new THREE.CircleGeometry(.75,16),new THREE.MeshBasicMaterial({color:0x020104}));hole.rotation.x=-Math.PI/2;hole.position.set(hx,.02,hz);add(hole,false);
    for(const s of [-1,1])box(.08,.7,.08,MAT_WOOD,hx+s*.3,.35,hz-.5);box(.7,.06,.06,MAT_WOOD,hx,.5,hz-.5);
    Mp.coll.push({cx:hx,cz:hz,r:.6});Mp.downSpot=[hx,hz+1.3];
    Mp.inter.push({x:hx,z:hz+.9,r:1.4,label:'Climb down to floor '+(n+1),act:()=>{if(n===6&&!INV.bosses.rockjaw){toast('Rockjaw blocks the ladder. Defeat it first!');AudioSys.sfx('deny');return;}goMap('mine:'+(n+1),M2=>M2.entry,'down');}});
    if(n===6){Mp.bossAt=[hx,hz+2.4];used.push([hx,hz+2.4,1.6]);}}
  else Mp.downSpot=Mp.entry;
  // rock pillars (a little self-lit so they never turn into black blocks)
  const pm=STD(TX(stoneTile(80+n,['#4a443c','#5a5348','#6a6254','#7a7262','#8a8270']),1,1),{color:tint,emissive:new THREE.Color('#1e1b16'),emissiveIntensity:dark?.15:.6});
  for(let i=0,c=3+R()*3|0;i<c;i++){const p=spot(1.6);if(!p)break;const s=.9+R()*.7,m=new THREE.Mesh(new THREE.DodecahedronGeometry(1,0),pm);m.position.set(p[0],s*.7,p[1]);m.scale.set(s,s*1.5,s);m.rotation.y=R()*6;add(m);Mp.coll.push({cx:p[0],cz:p[1],r:s*.95});}
  // props
  for(let i=0;i<3;i++){const p=spot(.8);if(p)(i%2?barrel(Mp,p[0],p[1]):crate(Mp,p[0],0,p[1],.8,R()));}
  // torches on lit floors
  if(!dark)for(const x of [-10,-4,4,10]){const t=[0,1,2].map(i=>TX(fireTex(i),null,null,{nomip:1})),f=new THREE.Mesh(new THREE.PlaneGeometry(.5,.5),new THREE.MeshBasicMaterial({map:t[0],transparent:true,alphaTest:.3}));
    f.position.set(x,2.1,-L/2+.25);Mp.group.add(f);Mp.fires.push({m:f,t});box(.1,.4,.25,MAT_DARKW,x,1.75,-L/2+.12,{nocast:1});Mp.lampPos.push([x,2.2,-L/2+.6]);}
  // ore rocks: mostly stone, then this zone's ore, a few of the previous zone's
  const zi=zoneOf(n)-1,mix=[['stone',.5],[ORDER[Math.max(1,zi)],zi?.38:.15],[ORDER[Math.max(1,zi-1)],.12]],cnt=n===FLOORS?26:16+(R()*6|0);
  for(let i=0;i<cnt;i++){const p=spot(.6);if(!p)break;let t=R(),kind='stone';for(const [k,w] of mix){if((t-=w)<=0){kind=k;break;}}if(n===FLOORS&&R()<.3)kind='diamond';
    Mp.rocks.push({kind,x:p[0],z:p[1],hits:0,shake:0});}
  Mp.rockMesh={};for(const k of ORDER){const L2=Mp.rocks.filter(r=>r.kind===k);if(!L2.length)continue;L2.forEach((r,i)=>r.i=i);ROCKTX[k]=ROCKTX[k]||oreRockSpr(k);
    Mp.rockMesh[k]=sprites(ROCKTX[k],1.25,1.02,L2,{cast:1});}
  for(const r of Mp.rocks){r.coll={cx:r.x,cz:r.z,r:.42};Mp.coll.push(r.coll);}
  // cave monsters (+ rare Glimmerite from floor 7, epic Magmole from floor 9)
  const B=[-W/2+1,W/2-1,-L/2+1,L/2-1],far=(x,z)=>Math.hypot(x-Mp.entry[0],z-Mp.entry[1])>7;
  for(let i=0,c=Math.min(6,2+zoneOf(n));i<c;i++){const p=spot(1,far);if(!p)break;spawnWild(Mp,Mp.monPool[i%Mp.monPool.length],p[0],p[1],B);}
  for(const [t,from,ch] of [['glimmer',7,.5],['magmole',9,.35]])if(n>=from&&R()<ch){const p=spot(1,far);if(p)spawnWild(Mp,t,p[0],p[1],B);}
  // bosses: Rockjaw in front of floor 6's ladder, the Prism Wyrm on the spring spot of floor 12
  if(n===6&&Mp.bossAt)spawnBoss(Mp,'rockjaw',Mp.bossAt[0],Mp.bossAt[1]);
  if(n===FLOORS){if(INV.bosses.wyrm)addSpring(Mp);else spawnBoss(Mp,'wyrm',SPRING.x,SPRING.z);}
  glowPoints(Mp);
  Mp.anim=(dt,T)=>{const f=Math.floor(T*9)%3;for(const q of Mp.fires)if(q.m.material.map!==q.t[f])q.m.material.map=q.t[f];if(Mp.crystal){Mp.crystal.rotation.y+=dt;Mp.crystal.position.y=1.1+Math.sin(T*2)*.08;}
    for(const r of Mp.rocks)if(r.shake>0){r.shake=Math.max(0,r.shake-dt);setInst(Mp.rockMesh[r.kind],r.i,r.x+Math.sin(r.shake*80)*.05,r.z,1);}
    wildMonsters(Mp,dt,T,B);};
  Mp.exit=null;
  INV.mine.deep=Math.max(INV.mine.deep,n);if(isLift(n)&&!INV.mine.lifts.includes(n))INV.mine.lifts.push(n);
  if(dark&&!INV.items.Lantern)setTimeout(()=>toast('It’s pitch dark down here. A Lantern from the Item Shop would light the way.'),1200);
  return Mp;}

/* ---------- mining ---------- */
export function nearRock(){const Mp=GS.M;if(!Mp||!Mp.rocks||!hero)return null;const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[hero.dir],fx=hero.x+d[0]*.8,fz=hero.z+d[1]*.8;
  let b=null,bd=.9;for(const r of Mp.rocks){const e=Math.hypot(r.x-fx,r.z-fz);if(e<bd){bd=e;b=r;}}return b;}
const swings=K=>Math.max(1,K.hits-(INV.tools.pick-K.tier));
export function rockHint(r){const K=ROCKS[r.kind];if(!INV.tools.pick)return K.name+' · you need a pickaxe';
  return INV.tools.pick>=K.tier?'Space · Mine '+K.name+(r.hits?' ('+r.hits+'/'+swings(K)+')':''):K.name+' · needs '+an(toolName('pick',K.tier));}
export function mineRock(r){const K=ROCKS[r.kind],tier=INV.tools.pick,Mp=GS.M;
  if(!tier){toast('You need a pickaxe. Chief Oswin gives you one when the mountain pass opens.');AudioSys.sfx('deny');return;}
  if(tier<K.tier){toast('This '+K.name+' needs '+an(toolName('pick',K.tier))+'. Upgrade at the Blacksmith.');AudioSys.sfx('deny');return;}
  r.hits++;r.shake=.25;tire(PICK[tier].hunger);AudioSys.sfx('hit');burst('dust',r.x,.5,r.z+.3,6);
  if(r.hits<swings(K))return;
  setInst(Mp.rockMesh[r.kind],r.i,r.x,r.z,0);Mp.coll.splice(Mp.coll.indexOf(r.coll),1);Mp.rocks.splice(Mp.rocks.indexOf(r),1);
  const q=K.drop==='Stone'||K.drop==='Diamond'?1:1+(Math.random()<.35?1:0);INV.items[K.drop]=(INV.items[K.drop]||0)+q;
  AudioSys.sfx('harvest');burst('dust',r.x,.6,r.z,14);toast('+'+q+' '+K.drop);hud();}

export function initMining(){
  registerTab('lift','Lift',list=>{shopRow(list,{title:'The mine lift',desc:'It stops at the first floor of every ore zone you have reached.'});
    shopRow(list,{title:'Greywind Pass (surface)',desc:'Back to the mine entrance.',btn:'Go',enabled:GS.M.id!=='mountain',onClick:()=>{closeShop();goMap('mountain',MTN_ENTRY,'down');}});
    for(const f of [...INV.mine.lifts].sort((a,b)=>a-b))shopRow(list,{title:'Floor '+f+' · '+ZONES[zoneOf(f)].name,desc:f>=DARK_FROM?'A dark floor: bring a Lantern.':'Lit by torches.',btn:'Go',enabled:GS.M.id!=='mine:'+f,
      onClick:()=>{closeShop();goMap('mine:'+f,M2=>M2.entry,'down');}});
    if(!INV.mine.lifts.length)shopRow(list,{title:'No stops yet',desc:'Climb down into the mine first. Floor 1 is the first stop.'});});}
/* new rocks every morning: forget built floors (called by sleep) */
export function resetMine(){for(const id of Object.keys(MAPS))if(id.startsWith('mine:')){const Mp=MAPS[id];scene.remove(Mp.group);Mp.group.traverse(m=>{if(m.geometry)m.geometry.dispose();});delete MAPS[id];}}

/* ---------- W6: the crystal spring on floor 12 (after the Prism Wyrm) ---------- */
export const SPRING={x:0,z:-3,r:2.6};
export function addSpring(Mp){if(Mp.spring)return;const r0=GS.ROOT;GS.ROOT=Mp.group;
  const w=new THREE.Mesh(new THREE.CircleGeometry(SPRING.r,28),STD(TX(waterTex(),1,1),{color:new THREE.Color('#9ae8ff'),transparent:true,opacity:.9,emissive:new THREE.Color('#2a6a8a'),emissiveIntensity:.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));
  w.rotation.x=-Math.PI/2;w.position.set(SPRING.x,.04,SPRING.z);add(w,false);
  for(let i=0;i<10;i++){const a=i/10*6.283,m=new THREE.Mesh(new THREE.OctahedronGeometry(.25,0),new THREE.MeshBasicMaterial({color:new THREE.Color(1.2,1.6,2)}));m.position.set(SPRING.x+Math.cos(a)*(SPRING.r+.3),.3,SPRING.z+Math.sin(a)*(SPRING.r+.3));m.scale.y=2;add(m,false);}
  GS.ROOT=r0;Mp.spring=w;Mp.fishSpot='spring';Mp.waterY=.04;Mp.gh=(x,z)=>Math.hypot(x-SPRING.x,z-SPRING.z)<SPRING.r-.2?-9:0;Mp.lampPos.push([SPRING.x,.8,SPRING.z]);}
bossHooks.wyrm=Mp=>addSpring(Mp);
