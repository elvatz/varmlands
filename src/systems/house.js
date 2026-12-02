/* W3 – The hero's house: levels, the kitchen and furniture.
   Wendel the carpenter (north-west hill of the village) sells it all. House work happens overnight.
   Saved in INV.house, INV.furn (furniture in storage) and INV.decor (placed furniture: {id,map,x,z}). */
import {calendarTex,openCal} from '../ui/calendar.js';
import {openKitchen} from '../ui/kitchen.js';
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {clothTex,paintingTex,plankTile} from '../art/art.js';
import {COL,STD,TX,scene} from '../core/renderer.js';
import {MAT_BRICK,MAT_DARKW,MAT_WOOD,add} from '../core/geom.js';
import {MAPS} from '../maps/common.js';
import {INTS} from '../maps/interiors.js';
import {FRONT_LOG,buildHouse} from '../maps/buildings.js';
import {goMap} from '../maps/index.js';
import {glowPoints} from './nightfx.js';
import {sleep} from './time.js';
import {AudioSys} from './audio.js';
import {INV} from './player.js';
import {openShop,registerTab,renderShop,shopRow} from './shops.js';
import {hud,toast} from '../ui/hud.js';
import {toggleBag} from '../ui/bag.js';
import {hero} from '../core/hero.js';

/* ---------- levels ---------- */
export const HOUSE_LV={
  1:{name:'Cottage',w:9,d:7,wins:[2.4]},
  2:{name:'Farmhouse',w:11,d:8,wins:[-2.6],gold:1500,wood:40,desc:'A bigger room, with space for a kitchen.'},
  3:{name:'Family House',w:13,d:9,wins:[-2.8,2.2],gold:4000,wood:90,desc:'A wide main room with plenty of space for furniture.'},
  4:{name:'Two-Storey House',w:13,d:9,wins:[-2.8,2.2],gold:12000,wood:200,desc:'Adds a whole upstairs floor with a big bedroom.'}};
export const KITCHEN={gold:800,wood:20,lv:2,desc:'A stove, a counter and a pot. Cook meals that fill you up and give buffs.'};
const EXT={2:{w:6.4,d:5,h:3.4,rh:2.3},3:{w:7.6,d:5.6,h:3.6,rh:2.5},4:{w:7.6,d:5.6,h:5.8,rh:2.6}};
export const houseName=()=>HOUSE_LV[INV.house.lv].name;

/* ---------- furniture catalogue ---------- */
// layer: floor (blocks walking) · rug (walkable, other furniture may stand on it) · wall (back wall) · ceil (hangs, glows at night)
export const FURN={
  table:{name:'Dining Table',gold:180,wood:6,layer:'floor',w:1.6,d:1,build:(k,x,z)=>k.table(x,z,1.6,1,['Turnip','Honey Bread'])},
  stool:{name:'Stool',gold:40,wood:1,layer:'floor',w:.5,d:.5,build:(k,x,z)=>k.stool(x,z)},
  armchair:{name:'Armchair',gold:150,wood:3,layer:'floor',w:.9,d:.85,build:(k,x,z)=>armchair(k,x,z)},
  bed2:{name:'Guest Bed',gold:300,wood:8,layer:'floor',w:1.34,d:2.3,build:(k,x,z)=>k.bed(x,z,'#c84a4a')},
  wardrobe:{name:'Wardrobe',gold:260,wood:10,layer:'floor',w:1.4,d:.6,build:(k,x,z)=>wardrobe(k,x,z)},
  plant:{name:'Potted Plant',gold:50,wood:0,layer:'floor',w:.45,d:.45,build:(k,x,z)=>k.plant(x,z)},
  barrel:{name:'Barrel',gold:30,wood:2,layer:'floor',w:.76,d:.76,build:(k,x,z)=>k.barrel(x,z)},
  crate:{name:'Crate',gold:25,wood:2,layer:'floor',w:.8,d:.8,build:(k,x,z)=>k.crate(x,z,.8)},
  rugG:{name:'Green Rug',gold:90,wood:0,layer:'rug',w:3.6,d:2.4,build:(k,x,z)=>k.rug(x,z,3.6,2.4,'#3f7a4a')},
  rugR:{name:'Red Rug',gold:90,wood:0,layer:'rug',w:3.6,d:2.4,build:(k,x,z)=>k.rug(x,z,3.6,2.4,'#8a2a2a')},
  rugB:{name:'Small Blue Rug',gold:60,wood:0,layer:'rug',w:2.4,d:1.6,build:(k,x,z)=>k.rug(x,z,2.4,1.6,'#3a5a8a')},
  lantern:{name:'Hanging Lantern',gold:70,wood:0,layer:'ceil',w:.4,d:.4,build:(k,x,z)=>k.lantern(x,z)},
  pantry:{name:'Pantry Shelf',gold:160,wood:5,layer:'wall',w:1.7,build:(k,x)=>k.shelf(x,'pantry',1.7)},
  books:{name:'Bookshelf',gold:220,wood:6,layer:'wall',w:2,build:(k,x)=>k.shelf(x,'books',2)},
  painting:{name:'Landscape Painting',gold:120,wood:1,layer:'wall',w:1.3,build:(k,x,z,Mp)=>painting(x,Mp)},
};
export const LAYER_TXT={floor:'Stands on the floor',rug:'A rug: tables and chairs can stand on it',wall:'Hangs on the back wall',ceil:'Hangs from the ceiling and glows at night'};
function armchair(k,x,z){const c=STD(TX(clothTex('#7a3a5a'),1,1));k.box(.9,.42,.8,c,x,.21,z);k.box(.9,.62,.18,c,x,.72,z-.33,false);for(const s of [-1,1])k.box(.16,.3,.8,c,x+s*.4,.56,z,false);k.box(.92,.06,.82,MAT_DARKW,x,.03,z,false);}
function wardrobe(k,x,z){const f=STD(TX(plankTile('#7a4e2a'),1,2));k.box(1.4,2.1,.6,f,x,1.05,z);k.box(.04,1.7,.02,MAT_DARKW,x,1.05,z+.31,false);for(const s of [-1,1])k.box(.06,.2,.04,COL('#e9cc7a'),x+s*.12,1.1,z+.32,false);k.box(1.5,.1,.66,MAT_DARKW,x,2.15,z,false);}
function painting(x,Mp){const m=new THREE.Mesh(new THREE.PlaneGeometry(1.3,.98),STD(TX(paintingTex())));m.position.set(x,2.1,-Mp.L/2+.02);add(m,false);}

/* ---------- placing furniture ---------- */
export const isHome=Mp=>!!Mp&&(Mp.id==='in:home'||Mp.id==='in:home2');
const DIRV={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const snap=v=>Math.round(v*4)/4;
function rectOf(id,x,z,Mp){const F=FURN[id];if(F.layer==='wall'){const BW=-Mp.L/2;return{x0:x-F.w/2,x1:x+F.w/2,z0:BW,z1:BW+.45};}return{x0:x-F.w/2,x1:x+F.w/2,z0:z-F.d/2,z1:z+F.d/2};}
const overlap=(a,b)=>a.x0<b.x1&&a.x1>b.x0&&a.z0<b.z1&&a.z1>b.z0;
const hitColl=(r,c)=>c.r!=null?(Math.max(r.x0,Math.min(c.cx,r.x1))-c.cx)**2+(Math.max(r.z0,Math.min(c.cz,r.z1))-c.cz)**2<c.r*c.r:overlap(r,c);
function fits(id,x,z,Mp,noHero){const F=FURN[id],r=rectOf(id,x,z,Mp),W=Mp.W,L=Mp.L;
  if(r.x0<-W/2+.05||r.x1>W/2-.05||r.z0<-L/2-.01||r.z1>L/2-.25)return false;
  const same=Mp.decor.filter(o=>FURN[o.rec.id].layer===F.layer).map(o=>rectOf(o.rec.id,o.rec.x,o.rec.z,Mp));
  if(same.some(s=>overlap(s,r)))return false;
  if(F.layer==='rug'||F.layer==='ceil')return true;
  if(Mp.coll.some(c=>hitColl(r,c)))return false;
  if(F.layer==='wall')return id!=='painting'||!Mp.wins.some(u=>r.x0<u+.5&&r.x1>u-.5);   // a painting never covers a window
  if(!Mp.noDoor&&r.x1>-1.2&&r.x0<1.2&&r.z1>L/2-1.7)return false;   // keep the doorway clear
  return noHero||!hitColl(r,{cx:hero.x,cz:hero.z,r:.36});}
function spawn(Mp,rec){const g=new THREE.Group();Mp.group.add(g);const r0=GS.ROOT,c0=Mp.coll.length,l0=Mp.lampPos.length;GS.ROOT=g;
  try{FURN[rec.id].build(Mp.k,rec.x,rec.z,Mp);}finally{GS.ROOT=r0;}
  const o={rec,g,coll:Mp.coll.slice(c0),lamps:Mp.lampPos.slice(l0)};Mp.decor.push(o);return o;}
function unspawn(Mp,o){Mp.group.remove(o.g);o.g.traverse(m=>{if(m.geometry)m.geometry.dispose();});
  for(const c of o.coll)Mp.coll.splice(Mp.coll.indexOf(c),1);for(const l of o.lamps)Mp.lampPos.splice(Mp.lampPos.indexOf(l),1);Mp.decor.splice(Mp.decor.indexOf(o),1);}
function relight(Mp){if(Mp.glow){Mp.glow.parent.remove(Mp.glow);Mp.glow.geometry.dispose();Mp.glow=null;}const r0=GS.ROOT;GS.ROOT=Mp.group;glowPoints(Mp);GS.ROOT=r0;}
/* build the saved furniture of one floor; anything that no longer fits goes back to storage */
function addDecor(Mp){Mp.decor=[];const back=[];
  for(const rec of INV.decor.filter(d=>d.map===Mp.id)){if(FURN[rec.id]&&fits(rec.id,rec.x,rec.z,Mp,true))spawn(Mp,rec);else back.push(rec);}
  for(const rec of back){INV.decor.splice(INV.decor.indexOf(rec),1);if(FURN[rec.id])INV.furn[rec.id]=(INV.furn[rec.id]||0)+1;}
  if(back.length)setTimeout(()=>toast('Moved back to storage (no room): '+[...new Set(back.map(r=>FURN[r.id]?.name||r.id))].join(', ')),3400);}

export function placeFurn(id){const Mp=GS.M,F=FURN[id];
  if(!isHome(Mp)){toast('Furniture can only be placed inside your house');AudioSys.sfx('deny');return false;}
  if(!(INV.furn[id]>0))return false;
  let x,z;const d=DIRV[hero.dir];
  if(F.layer==='wall'){if(hero.dir!=='up'||hero.z>-Mp.L/2+2.4){toast('To hang the '+F.name+', stand by the back wall and face it');AudioSys.sfx('deny');return false;}x=snap(hero.x);z=-Mp.L/2+.22;}
  else{const reach=.45+(d[0]?F.w:F.d)/2;x=snap(hero.x+d[0]*reach);z=snap(hero.z+d[1]*reach);}
  if(!fits(id,x,z,Mp)){toast('No room for the '+F.name+' there. Face an empty spot.');AudioSys.sfx('deny');return false;}
  INV.furn[id]--;const rec={id,map:Mp.id,x,z};INV.decor.push(rec);spawn(Mp,rec);if(F.layer==='ceil')relight(Mp);
  AudioSys.sfx('seed');toast('Placed: '+F.name+'. Face it and press Space to pick it up again.');hud();return true;}
/* the placed furniture the hero is facing (floor first, rugs last) */
export function nearDecor(){const Mp=GS.M;if(!isHome(Mp)||!Mp.decor||!hero)return null;const d=DIRV[hero.dir],fx=hero.x+d[0]*.8,fz=hero.z+d[1]*.8,ORD={floor:0,wall:1,ceil:2,rug:3};let best=null;
  for(const o of Mp.decor){const F=FURN[o.rec.id],r=rectOf(o.rec.id,o.rec.x,o.rec.z,Mp);let hit;
    if(F.layer==='wall')hit=hero.dir==='up'&&fx>r.x0-.1&&fx<r.x1+.1&&fz<r.z1+.9;
    else if(F.layer==='rug')hit=fx>r.x0&&fx<r.x1&&fz>r.z0&&fz<r.z1&&!(hero.x>r.x0&&hero.x<r.x1&&hero.z>r.z0&&hero.z<r.z1);
    else hit=fx>r.x0-.25&&fx<r.x1+.25&&fz>r.z0-.25&&fz<r.z1+.25;
    if(hit&&(!best||ORD[F.layer]<ORD[FURN[best.rec.id].layer]))best=o;}
  return best;}
export const decorHint=o=>'Space · Pick up '+FURN[o.rec.id].name;
export function pickUp(o){o=o||nearDecor();if(!o)return false;const Mp=GS.M,F=FURN[o.rec.id];unspawn(Mp,o);INV.decor.splice(INV.decor.indexOf(o.rec),1);INV.furn[o.rec.id]=(INV.furn[o.rec.id]||0)+1;
  if(F.layer==='ceil')relight(Mp);AudioSys.sfx('ui');toast('Picked up: '+F.name+' (Bag → Furniture)');hud();return true;}

/* ---------- interiors ---------- */
export const homeWake=()=>{const D=INTS.home;return[-D.w/2+2.4,-D.d/2+2.1];};
export function applyHouseSize(){const H=HOUSE_LV[INV.house.lv];Object.assign(INTS.home,{w:H.w,d:H.d,wins:H.wins});}
function buildHome(k,Mp){const W=Mp.W,L=Mp.L,bx=-W/2+1,bz=-L/2+1.6;
  k.bed(bx,bz,'#3a6ad0');Mp.inter.push({x:bx+1,z:bz+.2,r:1.3,label:'Sleep (next day)',act:()=>sleep()});
  // W8: wall calendar right of the bed
  {const cxp=bx+1.75,m=new THREE.Mesh(new THREE.PlaneGeometry(.62,.74),new THREE.MeshLambertMaterial({map:TX(calendarTex(),null,null,{nomip:1})}));m.position.set(cxp,1.75,-L/2+.02);GS.ROOT.add(m);Mp.inter.push({x:cxp+.1,z:-L/2+.95,r:1.05,label:'Read the calendar',act:()=>openCal()});}
  k.fireplace(.2);
  const cx=W/2-.8,cz=L/2-1.6;k.chest(cx,cz);Mp.inter.push({x:cx,z:cz+.6,r:1.1,label:'Open chest',act:()=>toggleBag(true)});
  if(INV.house.lv>=2&&INV.house.kitchen)kitchen(k,Mp,W/2-1.7);
  if(INV.house.lv>=4)stairs(k,Mp);
  addDecor(Mp);}
function kitchen(k,Mp,x){const BW=-Mp.L/2;
  k.box(1.1,.95,.8,MAT_BRICK,x+.75,.475,BW+.42);k.box(1.16,.08,.86,COL('#3a3a44'),x+.75,.99,BW+.42,false);k.box(.8,1.7,.5,MAT_BRICK,x+.75,2.55,BW+.25,false);k.fire(x+.75,.42,BW+.84,.45);
  const pot=new THREE.Mesh(new THREE.CylinderGeometry(.24,.2,.3,12),COL('#2a2a32'));pot.position.set(x+.75,1.18,BW+.42);add(pot);
  k.box(1.5,.95,.8,MAT_WOOD,x-.6,.475,BW+.42);k.box(1.6,.08,.9,COL('#b8844a'),x-.6,.99,BW+.42,false);k.icons(['Turnip','Tomato','Pumpkin'],x-1.1,.5,1.06,BW+.5);
  Mp.inter.push({x,z:BW+1.4,r:1.5,label:'Cook',act:()=>openKitchen()});}
const STX=W=>-W/2+.75;
function stairs(k,Mp){const x=STX(Mp.W),z0=Mp.L/2-1.4;for(let i=0;i<8;i++){const h=.3*(i+1);k.box(.9,h,.4,MAT_WOOD,x,h/2,z0-i*.4,false);}
  Mp.coll.push({x0:x-.45,x1:x+.5,z0:z0-3,z1:z0+.2});
  Mp.inter.push({x:x+1.1,z:z0+.3,r:1.2,label:'Go upstairs',act:()=>goMap('in:home2',[-Mp.W/2+2,Mp.L/2-1.2],'right')});}
function buildUpstairs(k,Mp){Mp.noDoor=true;const W=Mp.W,L=Mp.L,x=STX(W),z0=L/2-1.4;
  k.bed(-.67,-L/2+1.6,'#3a6ad0');k.bed(.67,-L/2+1.6,'#3a6ad0');Mp.inter.push({x:2,z:-L/2+1.8,r:1.3,label:'Sleep (next day)',act:()=>sleep()});
  const hole=new THREE.Mesh(new THREE.PlaneGeometry(.9,3.2),new THREE.MeshBasicMaterial({color:0x0c0806}));hole.rotation.x=-Math.PI/2;hole.position.set(x,.015,z0-1.4);add(hole,false);
  for(let i=0;i<4;i++){const st=new THREE.Mesh(new THREE.PlaneGeometry(.86,.16),new THREE.MeshBasicMaterial({color:new THREE.Color(.22-i*.04,.14-i*.025,.08-i*.015)}));st.rotation.x=-Math.PI/2;st.position.set(x,.02,z0-.1-i*.42);add(st,false);}
  for(const zz of [z0-3,z0-1.9,z0-.8,z0+.2])k.box(.08,.92,.08,MAT_DARKW,x+.5,.46,zz,false);k.box(.08,.92,.08,MAT_DARKW,x-.45,.46,z0-3,false);
  k.box(.07,.07,3.3,MAT_WOOD,x+.5,.92,z0-1.4,false);k.box(1,.07,.07,MAT_WOOD,x,.92,z0-3,false);Mp.coll.push({x0:x-.45,x1:x+.55,z0:z0-3.05,z1:z0+.2});
  Mp.inter.push({x:x+1.1,z:z0+.3,r:1.2,label:'Go downstairs',act:()=>goMap('in:home',[-INTS.home.w/2+2,INTS.home.d/2-1],'right')});
  k.lantern(0,.6);addDecor(Mp);}

/* ---------- farmhouse exterior (rebuilt when the level changes) ---------- */
function homeSpec(lv){const E=EXT[lv],w=E.w,d=E.d,two=lv===4,lowH=two?2.9:E.h;
  const wins=[{u:w-1.3,y:.8,w:.9,h:.85,box:1,warm:1},{u:.9,y:.8,w:.8,h:.8,box:1}];
  if(two)wins.push({u:1.3,y:3.8,w:.9,h:.85,box:1},{u:w/2,y:3.8,w:.9,h:.85,box:1,warm:1},{u:w-1.3,y:3.8,w:.9,h:.85,box:1});
  return{in:'home',x:-24,z:-15-d/2,w,d,h:E.h,rh:E.rh,ridge:'z',roof:'gold',
    front:FRONT_LOG({lowerH:lowH,mid:two?lowH+.05:0,posts:two?[0,w/2,w]:[0,w],wins,doors:[{u:w/2-1,w:1.05,h:1.95,col:'#9c4a78'}]}),
    side:FRONT_LOG({lowerH:lowH,mid:two?lowH+.05:0,posts:two?[0,d/2,d]:[0,d],wins:[{u:d/2,y:.9,w:.8,h:.75}].concat(two?[{u:d/2,y:3.9,w:.8,h:.75}]:[])}),
    gable:{win:1},chim:[w/2-1.3,d/2-1]};}
/* base = the level-1 spec from farm.js (kept so a new game looks exactly as before) */
export function buildHomeExterior(Mp,base){if(base)Mp.homeBase=base;const lv=INV.house.lv,h=lv===1?Mp.homeBase:homeSpec(lv);
  const old=Mp.home,r0=GS.ROOT,c0=Mp.coll.length,i0=Mp.inter.length,s0=Mp.smokers.length;GS.ROOT=Mp.group;
  const grp=buildHouse(Mp,h,61);GS.ROOT=r0;
  const H={grp,coll:Mp.coll.slice(c0),inter:Mp.inter.slice(i0),smoke:Mp.smokers.slice(s0)};
  if(old){Mp.group.remove(old.grp);old.grp.traverse(m=>{if(m.geometry)m.geometry.dispose();});
    for(const c of old.coll)Mp.coll.splice(Mp.coll.indexOf(c),1);for(const o of old.inter)Mp.inter.splice(Mp.inter.indexOf(o),1);
    // the smoke particles keep their slot: move the old chimney point, drop the new one
    if(old.smoke[0]&&H.smoke[0]){old.smoke[0].copy(H.smoke[0]);Mp.smokers.splice(Mp.smokers.indexOf(H.smoke[0]),1);H.smoke=old.smoke;}}
  Mp.home=H;}
function disposeMap(id){const Mp=MAPS[id];if(!Mp)return;scene.remove(Mp.group);Mp.group.traverse(m=>{if(m.geometry)m.geometry.dispose();});delete MAPS[id];}

/* called by sleep() after the day changes: finish tonight's building work. Returns a message or null. */
export function finishBuilding(){const H=INV.house,done=[];
  if(H.build){H.lv=H.build;H.build=0;done.push('your '+HOUSE_LV[H.lv].name);}
  if(H.kitchenBuild){H.kitchenBuild=false;H.kitchen=true;done.push('your kitchen');}
  if(!done.length)return null;
  applyHouseSize();disposeMap('in:home');disposeMap('in:home2');if(MAPS.farm)buildHomeExterior(MAPS.farm);
  return 'Wendel finished '+done.join(' and ')+'!';}

/* ---------- Wendel's shop tabs ---------- */
const wood=()=>INV.items.Wood||0;
const afford=c=>INV.gold>=c.gold&&wood()>=c.wood;
function pay(c){INV.gold-=c.gold;INV.items.Wood-=c.wood;}
function orderHouse(lv){const L=HOUSE_LV[lv];if(INV.house.build||lv!==INV.house.lv+1||!afford(L)){AudioSys.sfx('deny');return;}
  pay(L);INV.house.build=lv;AudioSys.sfx('coin');toast('Wendel will build your '+L.name+' tonight. Sleep, and it’s ready in the morning!');renderShop();hud();}
function orderKitchen(){const H=INV.house;if(H.kitchen||H.kitchenBuild||H.lv<KITCHEN.lv||!afford(KITCHEN)){AudioSys.sfx('deny');return;}
  pay(KITCHEN);H.kitchenBuild=true;AudioSys.sfx('coin');toast('Wendel will fit your kitchen tonight.');renderShop();hud();}
function orderFurn(id){const F=FURN[id];if(!afford(F)){AudioSys.sfx('deny');return;}pay(F);INV.furn[id]=(INV.furn[id]||0)+1;AudioSys.sfx('coin');
  toast(F.name+' delivered to your house. At home: Bag (B) → Furniture → Place.');renderShop();hud();}
export const ownedFurn=id=>(INV.furn[id]||0)+INV.decor.filter(d=>d.id===id).length;
function houseTab(list){const H=INV.house;
  shopRow(list,{title:'Your house: '+houseName()+' (Lv '+H.lv+')',desc:H.build?'Under construction: '+HOUSE_LV[H.build].name+'. Ready tomorrow morning.':H.lv<4?'I can make it bigger. Each step is built overnight.':'The finest house in Willowmere!'});
  for(let lv=H.lv+1;lv<=4;lv++){const L=HOUSE_LV[lv],next=lv===H.lv+1,pending=H.build===lv;
    const note=pending?' Being built tonight.':!next?' Needs the '+HOUSE_LV[lv-1].name+' first.':H.build?' Wait until tonight’s work is done.':'';
    shopRow(list,{title:L.name+' (Lv '+lv+')',desc:L.desc+note,need:[['Wood',wood(),L.wood]],price:L.gold,btn:pending?'Ordered':next?'Build':'Locked',enabled:next&&!H.build&&afford(L),onClick:()=>orderHouse(lv)});}
  if(H.kitchen)shopRow(list,{title:'Kitchen',desc:'Installed. Cook at the stove in your house.',tag:'✓'});
  else{const note=H.kitchenBuild?' Being fitted tonight.':H.lv<KITCHEN.lv?' Needs the Farmhouse (Lv 2) first: the Cottage is too small.':'';
    shopRow(list,{title:'Kitchen',desc:KITCHEN.desc+note,need:[['Wood',wood(),KITCHEN.wood]],price:KITCHEN.gold,btn:H.kitchenBuild?'Ordered':H.lv<KITCHEN.lv?'Locked':'Order',enabled:!H.kitchenBuild&&H.lv>=KITCHEN.lv&&afford(KITCHEN),onClick:orderKitchen});}}
function furnTab(list){shopRow(list,{title:'Furniture is delivered to your house',desc:'At home, face an empty spot, open the Bag (B) → Furniture → Place. Press Space at a piece to pick it up again.'});
  for(const [id,F] of Object.entries(FURN))shopRow(list,{title:F.name,desc:LAYER_TXT[F.layer]+' · you own '+ownedFurn(id),need:F.wood?[['Wood',wood(),F.wood]]:[],price:F.gold,btn:'Order',enabled:afford(F),onClick:()=>orderFurn(id)});}

/* main.js calls this once at boot (not at import time, to keep the module cycle safe) */
export function initHouse(){
  INTS.home.build=buildHome;
  INTS.home2={name:'upstairs',title:'Upstairs Bedroom',w:13,d:9,wall:'timber',floor:'plank',noDoor:1,out:['in:home',[0,0]],wins:[-3.4,3.4],build:buildUpstairs};
  registerTab('house','House',houseTab);registerTab('furniture','Furniture',furnTab);
  applyHouseSize();}
