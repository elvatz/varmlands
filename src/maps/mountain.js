/* Map 4 (W5): Greywind Pass — the mountains north of the village. Opened by Chief Oswin's pass quest.
   Mine mouth into the cliff (Old Mine, 12 floors), the mine lift, and a mountain lake for fishing (W4). */
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {mulberry} from '../art/chars.js';
import {bushTex,hsh,lampSpr,pineTex,rockFaceTex,signpostSpr,waterTex} from '../art/art.js';
import {setLoad,tick} from '../core/dom.js';
import {COL,STD,TX,scene} from '../core/renderer.js';
import {MAT_DARKW,MAT_WOOD,add,box,groundPiece,paintGround,pathInfo,plane,tile} from '../core/geom.js';
import {sprites} from '../core/sprites.js';
import {freeAt,grassScatter,newMap,plantForest,post1} from './common.js';
import {goMap} from './index.js';
import {fireflies,glowPoints} from '../systems/nightfx.js';
import {plantMarkedTrees} from '../systems/trees.js';
import {openShop} from '../systems/shops.js';
import {say} from '../ui/dialog.js';
import {hero} from '../core/hero.js';

const LAKE={x:16,z:-8,r:4.6},CLIFF=-24;
export async function buildMountain(){
  const Mp=newMap('mountain',{bounds:[-34,34,CLIFF+.8,15],cam:[-22,22,-19,10],edgeZ:-60,zone:['Northern Mountains','Greywind Pass'],fishSpot:'lake',waterY:.05});
  Mp.gh=(x,z)=>Math.hypot(x-LAKE.x,z-LAKE.z)<LAKE.r-.2?-9:0;Mp.waterD=(x,z)=>Math.max(0,Math.hypot(x-LAKE.x,z-LAKE.z)-LAKE.r)*1.4;
  GS.M=Mp;GS.ROOT=Mp.group;scene.add(Mp.group);
  const P={paths:[{p:[[0,17],[0,9],[-2,2],[-1,-6],[0,-14],[0,-21]],w:1.1},{p:[[-1,-4],[7,-6],[11,-7.4]],w:.7},{p:[[-1.6,3],[10,3.4],[22,4],[38,4]],w:.85}],plazas:[{x:0,z:-20.5,r:3,cob:2.2}],tint:()=>-.4,
    shade:(x,z)=>{let a=1;if(z<CLIFF+1.2)a*=.7+.3*Math.max(0,z-CLIFF)/1.2;const d=Math.hypot(x-LAKE.x,z-LAKE.z)-LAKE.r;if(d<.8&&d>-1)a*=.7+.3*Math.max(0,d)/.8;return a;}};
  setLoad('Painting the mountain slopes…',.15);await tick();
  const G={x:-46,z:-34,w:92,h:54,ppu:12};groundPiece(G,STD(TX(paintGround(G,P))),G.x,G.x+G.w,G.z,G.z+G.h,0);
  tile(-140,G.x,-140,140,0);tile(G.x+G.w,140,-140,140,0);tile(G.x,G.x+G.w,G.z+G.h,140,0);
  // the cliff with the mine mouth
  const rock=STD(TX(rockFaceTex(),24,2.2)),boulder=STD(TX(rockFaceTex(),1,1));
  box(160,12,3,rock,0,6,CLIFF-1.5);for(const s of [-1,1])box(3,10,40,rock,s*37.5,5,-4);
  for(let i=0;i<26;i++){const x=-60+i*4.8+hsh(i,1,7)*2,s=1.2+hsh(i,2,7)*1.6,m=new THREE.Mesh(new THREE.DodecahedronGeometry(1,0),boulder);m.position.set(x,12+s*.4,CLIFF-1.5+hsh(i,3,7));m.scale.set(s*1.6,s,s);add(m);}
  for(let i=0;i<34;i++){const x=-44+i*2.7+hsh(i,4,9)*1.2;if(Math.abs(x)<3.4||Math.abs(x+4.4)<1.6)continue;const s=.6+hsh(i,5,9)*1.1,m=new THREE.Mesh(new THREE.DodecahedronGeometry(1,0),boulder);m.position.set(x,s*.5,CLIFF+.1+hsh(i,6,9)*.5);m.scale.set(s*1.3,s,s*.8);m.rotation.y=i;add(m);}
  const mouth=new THREE.Mesh(new THREE.PlaneGeometry(3,3.2),new THREE.MeshBasicMaterial({color:0x050307}));mouth.position.set(0,1.6,CLIFF+.02);Mp.group.add(mouth);
  for(const s of [-1,1])box(.38,3.6,.4,MAT_DARKW,s*1.7,1.8,CLIFF+.2);box(4.2,.42,.5,MAT_DARKW,0,3.7,CLIFF+.22);
  for(const s of [-1,1])box(.08,.06,6,COL('#8a8f9a'),s*.45,.05,CLIFF+3,{nocast:1});for(let z=CLIFF+.5;z<CLIFF+6;z+=.7)box(1.3,.05,.16,MAT_WOOD,0,.03,z,{nocast:1});
  box(1.2,.7,1.6,MAT_WOOD,2.6,.55,CLIFF+3.6);box(1.3,.08,1.7,MAT_DARKW,2.6,.92,CLIFF+3.6);Mp.coll.push({x0:1.9,x1:3.3,z0:CLIFF+2.7,z1:CLIFF+4.5});
  sprites(stoneOre(),1,.8,[{x:2.3,y:.95,z:CLIFF+3.4},{x:2.9,y:.95,z:CLIFF+3.8,s:.8}],{});
  Mp.inter.push({x:0,z:CLIFF+1.6,r:1.6,label:'Enter the Old Mine',act:()=>goMap('mine:1',M2=>M2.entry,'down')});
  // the lift beside the mouth
  {const lx=-4.4,lz=CLIFF+1.2;for(const s of [-1,1])for(const t of [-1,1])box(.14,3,.14,MAT_DARKW,lx+s*.75,1.5,lz+t*.55);box(1.8,.14,1.4,MAT_DARKW,lx,3,lz);box(.06,3,1.1,COL('#8a8f9a'),lx,1.5,lz-.6,{nocast:1});
    Mp.coll.push({x0:lx-.8,x1:lx+.8,z0:lz-.6,z1:lz+.6});Mp.inter.push({x:lx,z:lz+1.3,r:1.3,label:'Use the mine lift',act:()=>openShop('lift')});}
  post1(signpostSpr('Hot Spring','East →'),28,6.2);Mp.coll.push({cx:28,cz:6.2,r:.25});Mp.inter.push({x:28,z:6.6,r:1.4,label:'Read sign',act:()=>say('Signpost',['East: the Greywind Hot Spring. Grandpa Hal and Grandma Mae keep the baths.'])});
  post1(signpostSpr('Old Mine','↑ North'),2.4,9.6);Mp.coll.push({cx:2.4,cz:9.6,r:.25});
  Mp.inter.push({x:2.4,z:9.9,r:1.4,label:'Read sign',act:()=>say('Signpost',['North: the Old Mine. Twelve floors: Stone, Copper, Iron, Silver, Gold, and Diamond at the very bottom.','Below the fourth floor it is dark. Carry a Lantern!','East: Greywind Lake. Ice Char and the rare Crystal Pike bite here.'])});
  // the lake
  setLoad('Filling the lake…',.4);await tick();
  const wt=TX(waterTex(),2,2);{const w=new THREE.Mesh(new THREE.CircleGeometry(LAKE.r,32),STD(wt,{transparent:true,opacity:.92,emissive:new THREE.Color('#0a2030'),emissiveIntensity:.45,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));
    w.rotation.x=-Math.PI/2;w.position.set(LAKE.x,.05,LAKE.z);add(w,false);
    const rg=new THREE.DodecahedronGeometry(.4,0),rm=COL('#7a7466');for(let i=0;i<26;i++){const a=i/26*6.283+hsh(i,1,4)*.2,r=LAKE.r+.1+hsh(i,2,4)*.3,s=.5+hsh(i,3,4)*.6;if(Math.abs(a-3.4)<.25)continue;
      const m=new THREE.Mesh(rg,rm);m.position.set(LAKE.x+Math.cos(a)*r,.05,LAKE.z+Math.sin(a)*r);m.scale.set(s*1.2,s*.6,s);m.rotation.y=a*3;add(m);}}
  // boulders, trees
  setLoad('Growing pines…',.6);await tick();
  const R=mulberry(311),free=(x,z,r)=>freeAt(x,z,r)&&pathInfo(P,x,z).d>r*.6&&Math.hypot(x-LAKE.x,z-LAKE.z)>LAKE.r+1.4&&z>CLIFF+2.5&&!(Math.abs(x)<6&&z<CLIFF+7);
  for(let i=0;i<18;i++){const x=-32+R()*64,z=CLIFF+3+R()*36;if(!free(x,z,1.4))continue;const s=.7+R()*.9,m=new THREE.Mesh(new THREE.DodecahedronGeometry(1,0),rock);m.material=boulder;m.position.set(x,s*.55,z);m.scale.set(s*1.3,s,s);m.rotation.y=R()*6;add(m);Mp.coll.push({cx:x,cz:z,r:s*1.1});}
  plantMarkedTrees(Mp,[['ironwood',-20,-6],['ironwood',-25,2],['oak',22,6],['ironwood',27,-15],['birch',-14,9]],(x,z)=>free(x,z,1.3));
  const pines=[[],[],[]],plant=(x,z,s,k)=>pines[k].push({x,z,y:0,s,flip:R()<.5});
  for(let i=0;i<120;i++){const x=-44+R()*88,z=CLIFF+1+R()*40;const inner=x>-30&&x<30&&z<12;if(inner&&R()<.8)continue;if(!free(x,z,.9))continue;plant(x,z,.85+R()*.5,i%3);}
  for(let i=0;i<30;i++){const x=-70+R()*140,z=CLIFF-4-R()*10;plant(x,z+12,.9+R()*.5,i%3);}
  for(const p of pines.flat())if(p.z>CLIFF&&Math.abs(p.x)<36)Mp.coll.push({cx:p.x,cz:p.z,r:.45});
  plantForest(Mp,pines,p=>Math.abs(p.x)<36&&p.z>CLIFF);
  const bushes=[[],[]];for(let i=0;i<60;i++){const x=-32+R()*64,z=CLIFF+2+R()*34;if(!free(x,z,.6))continue;bushes[i%2].push({x,z,s:.7+R()*.5,flip:R()<.5});}Mp.shadeP=bushes.flat().map(b=>[b.x,b.z]);bushes.forEach((B,k)=>sprites(bushTex(3+k),1.6,1.05,B,{sway:.04}));
  grassScatter(Mp,-34,34,CLIFF+1,16,1700,(x,z)=>pathInfo(P,x,z).d<.15||Math.hypot(x-LAKE.x,z-LAKE.z)<LAKE.r+.5||(Math.abs(x)<2.5&&z<CLIFF+6),R);
  const lamps=[[2.2,CLIFF+2],[-2.2,CLIFF+2],[1.6,-6],[11.4,-6.2]];sprites(lampSpr(),.5,1.85,lamps.map(([x,z])=>({x,z})),{cast:1});for(const [x,z] of lamps)Mp.coll.push({cx:x,cz:z,r:.18});
  Mp.lampPos=lamps.map(([x,z])=>[x,1.5,z]);glowPoints(Mp);fireflies(Mp,40,-30,30,CLIFF+3,12);
  Mp.anim=(dt,T)=>{wt.offset.x+=dt*.012;wt.offset.y=Math.sin(T*.5)*.03;};
  Mp.exit=()=>hero.z>14.5?['village',[-12,-38.6],'down']:hero.x>33.2&&Math.abs(hero.z-4)<2.6?['hotspring',[-18.6,6.4],'right']:null;
  return Mp;}
function stoneOre(){const c=document.createElement('canvas');c.width=16;c.height=12;const g=c.getContext('2d');g.fillStyle='#6e6a62';g.fillRect(2,4,12,8);g.fillStyle='#8e897e';g.fillRect(3,3,8,5);g.fillStyle='#e0904e';g.fillRect(5,5,2,2);g.fillRect(10,7,2,1);return c;}
