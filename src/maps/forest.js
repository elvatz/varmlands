/* Map 3: Ashenwood Glade (wild monsters). */
import {mkChar} from '../core/sprites.js';
import {NPCK,charSet} from '../art/chars.js';
import {HOLIDAY,inWin,weekday} from '../systems/schedule.js';
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {mulberry} from '../art/chars.js';
import {bushTex,crystalTex,hsh,lampSpr,monSpr,mushSpr,oakTex,signpostSpr,stoneTile,stumpTex,waterTex} from '../art/art.js';
import {AudioSys} from '../systems/audio.js';
import {MONS} from '../systems/battle.js';
import {clampN,setLoad,tick} from '../core/dom.js';
import {COL,STD,TX,scene} from '../core/renderer.js';
import {MAT_STONE,add,box,groundPiece,paintGround,pathInfo,tile} from '../core/geom.js';
import {mkCritter,sprites,updCritter} from '../core/sprites.js';
import {freeAt,grassScatter,newMap,plantForest,post1} from './common.js';
import {HS,INV} from '../systems/player.js';
import {fireflies,glowPoints} from '../systems/nightfx.js';
import {startBattle} from '../systems/monsters.js';
import {hud} from '../ui/hud.js';
import {say} from '../ui/dialog.js';
import {bagOpen} from '../ui/bag.js';
import {monOpen} from '../ui/monsters.js';
import {hero} from '../core/hero.js';
import {plantMarkedTrees} from '../systems/trees.js';
import {spawnBoss,spawnWild,wildMonsters} from '../systems/wild.js';

/* ================= PETA 3: PADANG HUTAN ASHENWOOD ================= */
const POND={x:-6,z:-12,r:3.4};
export async function buildForest(){
  const Mp=newMap('forest',{fishSpot:'pond',waterY:.05,bounds:[-38,41.5,-22,16],cam:[-26,28,-18,10],edgeZ:-50,zone:['Ashenwood Woodlands','Ashenwood Glade']});
  Mp.gh=(x,z)=>Math.hypot(x-POND.x,z-POND.z)<POND.r-.2?-9:0;Mp.waterD=(x,z)=>Math.max(0,Math.hypot(x-POND.x,z-POND.z)-POND.r)*1.6;
  GS.M=Mp;GS.ROOT=Mp.group;scene.add(Mp.group);
  const P={paths:[{p:[[52,0],[30,.5],[18,-3],[6,-2],[-6,2],[-18,0],[-30,-2],[-42,-1.4]],w:1.1},{p:[[6,-2],[0,-7],[-2.6,-9.6]],w:.7},{p:[[-6,2],[-10,8],[-16,11]],w:.6}],plazas:[{x:-31,z:-2,r:3.2,cob:2.3}],tint:()=>-.55,
    shade:(x,z)=>{const d=Math.hypot(x-POND.x,z-POND.z)-POND.r;return d<.8&&d>-1?.7+.3*Math.max(0,d)/.8:1;}};
  setLoad('Painting the forest floor…',.1);await tick();
  const G={x:-46,z:-50,w:92,h:76,ppu:12};const gm=STD(TX(paintGround(G,P)));groundPiece(G,gm,G.x,G.x+G.w,G.z,G.z+G.h,0);
  const ZB=G.z+G.h;tile(-140,G.x,-140,140,0);tile(G.x+G.w,140,-140,140,0);tile(G.x,G.x+G.w,ZB,140,0);tile(G.x,G.x+G.w,-56,G.z,0);
  // kolam
  const wt=TX(waterTex(),2,2);{const w=new THREE.Mesh(new THREE.CircleGeometry(POND.r,28),STD(wt,{transparent:true,opacity:.92,emissive:new THREE.Color('#0a2030'),emissiveIntensity:.4,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));w.rotation.x=-Math.PI/2;w.position.set(POND.x,.05,POND.z);add(w,false);
    const rockG=new THREE.DodecahedronGeometry(.4,0),rockM=COL('#7a7466');for(let i=0;i<22;i++){const a=i/22*6.283+hsh(i,1,2)*.2,r=POND.r+.1+hsh(i,2,2)*.3,s=.5+hsh(i,3,2)*.6;const m=new THREE.Mesh(rockG,rockM);m.position.set(POND.x+Math.cos(a)*r,.05,POND.z+Math.sin(a)*r);m.scale.set(s*1.2,s*.6,s);m.rotation.y=a*3;add(m);}}
  setLoad('Growing the forest…',.4);await tick();
  // batu penjaga (pulihkan HP/MP)
  const SX=-31,SZ=-3.4;{const b=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.7,.4,10),MAT_STONE);b.position.set(SX,.2,SZ);add(b);box(.9,2.6,.9,STD(TX(stoneTile(31),.5,1.3)),SX,1.7,SZ);
    const cap=new THREE.Mesh(new THREE.ConeGeometry(.8,.7,4),MAT_STONE);cap.rotation.y=Math.PI/4;cap.position.set(SX,3.35,SZ);add(cap);Mp.coll.push({cx:SX,cz:SZ,r:1.2});}
  const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.42,0),new THREE.MeshBasicMaterial({map:TX(crystalTex(),1,1),color:new THREE.Color(1.6,1.9,2.2)}));crystal.position.set(SX,4.5,SZ);GS.ROOT.add(crystal);
  Mp.inter.push({x:SX,z:SZ+1.6,r:1.9,label:'Touch the Guardian Stone',act:()=>{HS.hp=HS.mhp;HS.mp=HS.mmp;for(const m of INV.mon){m.hp=m.mhp;m.mp=m.mmp;}AudioSys.sfx('heal');hud();say('Guardian Stone',['A warm light surrounds you. HP and MP fully restored.'])}});
  // reruntuhan, batang tumbang, tunggul
  for(const [x,z,h] of [[-27,-5.4,2.2],[-35,-4.6,1.3],[-34,.6,2.8],[-27.4,.8,.9]]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.42,.46,h,10),MAT_STONE);c.position.set(x,h/2,z);add(c);Mp.coll.push({cx:x,cz:z,r:.6});}
  const logM=STD(TX(stumpTex(),2,1));for(const [x,z,r,l] of [[12,5,.4,3.2],[-14,-8,-.6,2.8],[24,-9,1.2,3]]){const m=new THREE.Mesh(new THREE.CylinderGeometry(.42,.46,l,10),logM);m.rotation.z=Math.PI/2;m.rotation.y=r;m.position.set(x,.42,z);add(m);Mp.coll.push({cx:x,cz:z,r:1});}
  for(const [x,z] of [[4,6],[-20,8],[18,9],[-10,-3.5],[30,-6]]){const m=new THREE.Mesh(new THREE.CylinderGeometry(.5,.6,.55,10),logM);m.position.set(x,.27,z);add(m);Mp.coll.push({cx:x,cz:z,r:.6});}
  post1(signpostSpr('Old Farm','East →'),36,-1.9);Mp.coll.push({cx:36,cz:-1.9,r:.25});
  Mp.inter.push({x:36,z:-1.6,r:1.4,label:'Read sign',act:()=>say('Warning Sign',['Ashenwood Glade — wild monsters roam here!','Mochi loves Turnips, Jamoo loves Tomatoes, Bunhorn loves Pumpkins.','In battle choose "Feed" to tame them. The Guardian Stone to the west restores your strength.','Beyond the ruins in the far west sleeps Thornback, the bramble boar. Rare monsters roam the hollow it guards.'])});
  const R=mulberry(123),pines=[[],[],[]],plant=(x,z,s,k)=>pines[k].push({x,z,y:0,s,flip:R()<.5});
  const free=(x,z,r)=>freeAt(x,z,r)&&pathInfo(P,x,z).d>r*.6&&Math.hypot(x-POND.x,z-POND.z)>POND.r+1.2;
  for(let i=0;i<110;i++){const x=-46+R()*92,z=-40+R()*62;const inner=x>-34&&x<40&&z>-19&&z<13;if(inner)continue;if(z>9&&x>-37&&x<43)continue;if(Math.abs(z)<3&&x>30)continue;if(!free(x,z,.8))continue;plant(x,z,.85+R()*.5,i%3);}
  for(let i=0;i<22;i++){const x=-70+R()*140,z=-44-R()*8;plant(x,z,.9+R()*.4,i%3);}
  for(let i=0;i<30;i++){const x=R()<.5?-70+R()*22:48+R()*24,z=-40+R()*66;if(Math.abs(z)<3&&x>40)continue;plant(x,z,.9+R()*.4,i%3);}
  for(let i=0;i<16;i++){const x=-30+R()*64,z=-17+R()*11;if(!free(x,z,2.2))continue;plant(x,z,.75+R()*.35,i%3);}
  for(const p of pines.flat())if(Math.abs(p.x)<44&&p.z>-24&&p.z<18)Mp.coll.push({cx:p.x,cz:p.z,r:.45});
  plantForest(Mp,pines,p=>Math.abs(p.x)<42&&p.z>-40&&p.z<22);
  const oaks=[];for(const [x,z,s] of [[22,7,1],[-22,-12,1.05],[8,-13,.9],[-12,12,.95],[32,10,.9]]){oaks.push({x,z,s});Mp.coll.push({cx:x,cz:z,r:.45});Mp.trees.push([x,z]);}sprites(oakTex(9),5.6,6.35,oaks,{cast:1,sway:.18});
  // W2: marked trees — Birch (Stone axe), Oak (Copper), Ironwood (Iron)
  plantMarkedTrees(Mp,[['birch',14,4.5],['birch',26,4],['birch',-2,7.5],['birch',20,-12],['oak',-16,6],['oak',4,-11],['oak',27,-12],['oak',-26,7.5],['ironwood',-22,-15],['ironwood',-30,-12],['ironwood',-14,-16],['ironwood',34,-14]],(x,z)=>free(x,z,1.3));
  const bushes=[[],[]];for(let i=0;i<110;i++){const x=-38+R()*80,z=-22+R()*38;if(!free(x,z,.6))continue;bushes[i%2].push({x,z,s:.7+R()*.6,flip:R()<.5});}Mp.shadeP=bushes.flat().map(b=>[b.x,b.z]);bushes.forEach((B,k)=>sprites(bushTex(3+k),1.6,1.05,B,{sway:.04}));
  const mush=[];for(let i=0;i<46;i++){const x=-36+R()*76,z=-20+R()*34;if(!free(x,z,.4))continue;mush.push({x,z,s:.7+R()*.5,flip:R()<.5});}sprites(mushSpr(),.6,.52,mush,{});for(const m of mush)Mp.shadeP.push([m.x,m.z]);
  grassScatter(Mp,-40,44,-24,18,2600,(x,z)=>pathInfo(P,x,z).d<.15||Math.hypot(x-POND.x,z-POND.z)<POND.r+.5,R);
  // monster liar
  const B=[-34,38,-19,13];
  for(const [t,x,z] of [['mochi',22,3],['mochi',9,6],['jamoo',2,-5],['tanduk',-10,5],['mochi',-15,-5],['jamoo',-22,7],['tanduk',-23,-9],['tanduk',14,-11],['jamoo',27,-7]])
    spawnWild(Mp,t,x,z,B,{base:t==='tanduk'?1.3:t==='mochi'?.9:.6,chase:t==='tanduk'?2.5:t==='mochi'?1.9:1.3});
  // W6: rare Lumoths come out at night; Thornback guards the west ruins (the way to Moonlit Hollow)
  for(const [x,z] of [[-4,8],[18,-4]])spawnWild(Mp,'lumoth',x,z,B,{when:h=>h>=19||h<5});
  spawnBoss(Mp,'thornback',-35.4,-1.4);
  Mp.anim=(dt,T)=>{wt.offset.x+=dt*.01;wt.offset.y=Math.sin(T*.5)*.03;crystal.rotation.y+=dt*1.2;crystal.position.y=4.5+Math.sin(T*2)*.12;
    wildMonsters(Mp,dt,T,B);};
  Mp.lampPos=[[SX,4.3,SZ,.5],[30,1.5,-2],[10,1.5,-4.6],[-12,1.5,3.6]];sprites(lampSpr(),.5,1.85,[{x:30,z:-2},{x:10,z:-4.6},{x:-12,z:3.6}],{cast:1});for(const q of [[30,-2],[10,-4.6],[-12,3.6]])Mp.coll.push({cx:q[0],cz:q[1],r:.18});glowPoints(Mp);fireflies(Mp,90,-36,40,-20,14);
  {const c=mkChar(charSet(NPCK.baker),26,-1.6,{kind:'baker',wander:2.2,vid:'hilda',pet:'jamoo2',name:'Hilda',lines:[],when:()=>weekday()===HOLIDAY.hilda&&inWin(9,17)});Mp.npcs.push(c);}
  Mp.exit=()=>hero.x>40.2?['farm',[-42.5,-9],'right']:hero.x<-37.7&&Math.abs(hero.z+1.4)<2.6&&INV.bosses.thornback?['hollow',[22.4,0],'left']:null;
  return Mp;}
