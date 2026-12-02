/* Map 5 (W6): Moonlit Hollow — a hidden glade west of Ashenwood, opened by beating Thornback.
   Home of the rare and legendary: Lumoth (night), Thornfox (dusk), Aurelion (dawn, one a day). */
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {mulberry,cv,ell} from '../art/chars.js';
import {RP,bushTex,crystalTex,hsh,stoneTile,waterTex} from '../art/art.js';
import {setLoad,tick} from '../core/dom.js';
import {COL,STD,TX,scene} from '../core/renderer.js';
import {MAT_STONE,add,groundPiece,paintGround,pathInfo,tile} from '../core/geom.js';
import {sprites} from '../core/sprites.js';
import {freeAt,grassScatter,newMap,plantForest} from './common.js';
import {fireflies,glowPoints} from '../systems/nightfx.js';
import {spawnWild,wildMonsters} from '../systems/wild.js';
import {say} from '../ui/dialog.js';
import {hero} from '../core/hero.js';

const POOL={x:8,z:-7,r:2.8},ALTAR={x:-6,z:-1};
function moonflower(){const c=cv(16,16),g=c.getContext('2d'),R=RP(g);R(7,8,2,8,'#3a6a3a');R(4,11,3,2,'#4e8a32');R(9,12,3,2,'#4e8a32');
  for(const [x,y] of [[8,3],[4,6],[12,6],[6,9],[10,9]])ell(g,x,y,2.4,2.4,'#d8e8ff');ell(g,8,6,2,2,'#fff8c0');return c;}
export async function buildHollow(){
  const Mp=newMap('hollow',{bounds:[-22,24,-14,12],cam:[-12,14,-10,6],edgeZ:-50,zone:['Ashenwood Woodlands','Moonlit Hollow'],fishSpot:'pond',waterY:.05,moon:1});
  Mp.gh=(x,z)=>Math.hypot(x-POOL.x,z-POOL.z)<POOL.r-.2?-9:0;Mp.waterD=(x,z)=>Math.max(0,Math.hypot(x-POOL.x,z-POOL.z)-POOL.r)*1.6;
  GS.M=Mp;GS.ROOT=Mp.group;scene.add(Mp.group);
  const P={paths:[{p:[[30,0],[14,1],[4,-1],[ALTAR.x+2.6,ALTAR.z]],w:.9}],plazas:[{x:ALTAR.x,z:ALTAR.z,r:3.4,cob:2.6}],tint:()=>-.85,
    shade:(x,z)=>{const d=Math.hypot(x-POOL.x,z-POOL.z)-POOL.r;return d<.8&&d>-1?.7+.3*Math.max(0,d)/.8:1;}};
  setLoad('Finding the hidden hollow…',.2);await tick();
  const G={x:-40,z:-36,w:80,h:60,ppu:12};groundPiece(G,STD(TX(paintGround(G,P))),G.x,G.x+G.w,G.z,G.z+G.h,0);
  tile(-140,G.x,-140,140,0);tile(G.x+G.w,140,-140,140,0);tile(G.x,G.x+G.w,G.z+G.h,140,0);tile(G.x,G.x+G.w,-140,G.z,0);
  // the pool
  {const w=new THREE.Mesh(new THREE.CircleGeometry(POOL.r,28),STD(TX(waterTex(),1.5,1.5),{transparent:true,opacity:.9,emissive:new THREE.Color('#1a3a5a'),emissiveIntensity:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));
    w.rotation.x=-Math.PI/2;w.position.set(POOL.x,.05,POOL.z);add(w,false);const rg=new THREE.DodecahedronGeometry(.35,0),rm=COL('#6a6a7a');
    for(let i=0;i<18;i++){const a=i/18*6.283,s=.5+hsh(i,3,6)*.5,m=new THREE.Mesh(rg,rm);m.position.set(POOL.x+Math.cos(a)*(POOL.r+.2),.05,POOL.z+Math.sin(a)*(POOL.r+.2));m.scale.set(s*1.2,s*.6,s);add(m);}}
  // standing stones around the moonstone altar
  const ss=STD(TX(stoneTile(57),.5,1.4));for(let i=0;i<7;i++){const a=i/7*6.283+.3,x=ALTAR.x+Math.cos(a)*4.4,z=ALTAR.z+Math.sin(a)*3.6,h=1.8+hsh(i,1,5)*1.2;
    const m=new THREE.Mesh(new THREE.BoxGeometry(.7,h,.5),ss);m.position.set(x,h/2,z);m.rotation.y=-a;add(m);Mp.coll.push({cx:x,cz:z,r:.5});}
  {const b=new THREE.Mesh(new THREE.CylinderGeometry(.9,1.1,.8,8),MAT_STONE);b.position.set(ALTAR.x,.4,ALTAR.z);add(b);Mp.coll.push({cx:ALTAR.x,cz:ALTAR.z,r:1.1});
    const m=new THREE.Mesh(new THREE.OctahedronGeometry(.45,0),new THREE.MeshBasicMaterial({map:TX(crystalTex(),1,1),color:new THREE.Color(1.6,1.7,2.3)}));m.position.set(ALTAR.x,1.6,ALTAR.z);Mp.group.add(m);Mp.moon=m;
    Mp.inter.push({x:ALTAR.x+1.6,z:ALTAR.z+.4,r:1.6,label:'Look at the moonstone',act:()=>say('Moonstone Altar',['The stone hums softly. Carved into the base:','“The moth dances at night, the fox at dusk, and the golden deer greets only the dawn.”'])});}
  setLoad('Moonflowers opening…',.5);await tick();
  const R=mulberry(613),free=(x,z,r)=>freeAt(x,z,r)&&pathInfo(P,x,z).d>r*.6&&Math.hypot(x-POOL.x,z-POOL.z)>POOL.r+1.2&&Math.hypot(x-ALTAR.x,z-ALTAR.z)>5.4;
  const fl=[];for(let i=0;i<70;i++){const x=-20+R()*42,z=-12+R()*22;if(!free(x,z,.3))continue;fl.push({x,z,s:.7+R()*.5,flip:R()<.5});}
  sprites(moonflower(),.6,.6,fl,{sway:.06});Mp.lampPos=fl.filter((_,i)=>i%6===0).map(f=>[f.x,.6,f.z]).concat([[ALTAR.x,1.6,ALTAR.z]]);
  const pines=[[],[],[]];for(let i=0;i<150;i++){const x=-44+R()*90,z=-34+R()*56,inner=x>-21&&x<24&&z>-13&&z<11;if(inner)continue;if(Math.abs(z)<2.5&&x>20)continue;pines[i%3].push({x,z,y:0,s:.9+R()*.5,flip:R()<.5});}
  for(let i=0;i<10;i++){const x=-18+R()*38,z=-11+R()*20;if(!free(x,z,1.6))continue;pines[i%3].push({x,z,y:0,s:.75+R()*.3,flip:R()<.5});Mp.coll.push({cx:x,cz:z,r:.45});}
  plantForest(Mp,pines,p=>Math.abs(p.x)<30&&p.z>-24&&p.z<16);
  const bushes=[[],[]];for(let i=0;i<50;i++){const x=-20+R()*42,z=-12+R()*22;if(!free(x,z,.6))continue;bushes[i%2].push({x,z,s:.7+R()*.5,flip:R()<.5});}Mp.shadeP=bushes.flat().map(b=>[b.x,b.z]);bushes.forEach((B,k)=>sprites(bushTex(3+k),1.6,1.05,B,{sway:.04}));
  grassScatter(Mp,-22,24,-14,12,1300,(x,z)=>pathInfo(P,x,z).d<.15||Math.hypot(x-POOL.x,z-POOL.z)<POOL.r+.5,R);
  // monsters
  const B=[-20,22,-12,10];
  for(const [t,x,z] of [['mochi',12,5],['jamoo',-14,6],['mochi',-12,-8]])spawnWild(Mp,t,x,z,B);
  for(const [x,z] of [[2,6],[-16,-2],[14,-9]])spawnWild(Mp,'lumoth',x,z,B,{when:h=>h>=19||h<5});
  for(const [x,z] of [[-2,-9],[16,6]])spawnWild(Mp,'thornfox',x,z,B,{when:h=>h>=17&&h<21});
  spawnWild(Mp,'aurelion',ALTAR.x+5.5,ALTAR.z-5,B,{when:h=>h>=5&&h<7,legend:1});
  glowPoints(Mp);fireflies(Mp,60,-20,22,-12,10);
  Mp.anim=(dt,T)=>{Mp.moon.rotation.y+=dt;Mp.moon.position.y=1.6+Math.sin(T*1.5)*.1;wildMonsters(Mp,dt,T,B);};
  Mp.exit=()=>hero.x>23.6?['forest',[-36.6,-1.4],'right']:null;
  return Mp;}
