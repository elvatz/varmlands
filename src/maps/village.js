/* Map 1: Willowmere Village. */
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {K,NPCK,charSet,mulberry} from '../art/chars.js';
import {stumpSpr,stumpTex,bushTex,cliffTex,clothTex,dummySpr,lampSpr,mossPx,oakTex,roofTex,sackSpr,signSpr,signpostSpr,stoneTile,waterTex,woodLogsTex} from '../art/art.js';
import {setLoad,tick} from '../core/dom.js';
import {COL,STD,TX,scene} from '../core/renderer.js';
import {MAT_COB,MAT_DARKW,MAT_STONE,MAT_WOOD,add,box,groundPiece,paintGround,pathInfo,plane,tile} from '../core/geom.js';
import {mkChar,sprites} from '../core/sprites.js';
import {barrel,bench,crate,fence,freeAt,grassScatter,newMap,plantForest,post1,postsMesh,smokeSystem,waterWheel} from './common.js';
import {FRONT_LOG,buildHouse} from './buildings.js';
import {fireflies,glowPoints} from '../systems/nightfx.js';
import {say} from '../ui/dialog.js';
import {hero} from '../core/hero.js';
import {QUEST} from '../systems/player.js';

/* ================= PETA 1: DESA WILLOWMERE ================= */
const RZ0=1.5,RZ1=7.2,TERR=-24,TERH=1.6,STZ=-21.4,BR={x:1.25,z0:.9,z1:7.8,peak:.75};
const deckY=z=>BR.peak*Math.sin(Math.PI*(z-BR.z0)/(BR.z1-BR.z0));
export async function buildVillage(){
  const Mp=newMap('village',{fishSpot:'river',waterY:-.72,bounds:[-39,40,-40,19.5],cam:[-26,26,-36,15],edgeZ:-56,zone:['Ashenwood Woodlands','Willowmere Village']});
  Mp.gh=(x,z)=>{if(Math.abs(x)<1.02&&z>BR.z0&&z<BR.z1)return deckY(z);if(z<TERR)return TERH;
    if(z<STZ&&Math.abs(x)<1.42)return Math.min(TERH,Math.ceil((STZ-z)/((STZ-TERR)/8)-.001)*TERH/8);if(z>RZ0-.05&&z<RZ1+.05)return -9;return 0;};
  Mp.waterD=(x,z)=>Math.max(0,z<RZ0?RZ0-z:z>RZ1?z-RZ1:0);
  GS.M=Mp;GS.ROOT=Mp.group;scene.add(Mp.group);
  const HOUSES=[
    {in:'vhome1',x:-15,z:-6,w:6,d:4.4,h:3.9,rh:2.2,ridge:'x',roof:'gold',front:FRONT_LOG({lowerH:2.3,mid:2.35,posts:[0,1.55,3,4.45,6],wins:[{u:1.5,y:2.75,w:.9,h:.85,box:1},{u:4.5,y:2.75,w:.9,h:.85,box:1},{u:4.4,y:.75,w:1,h:.9}],doors:[{u:1.7,w:1.05,h:1.95}]}),
      side:FRONT_LOG({lowerH:2.3,mid:2.35,posts:[0,2.2,4.4],wins:[{u:2.2,y:.8,w:.8,h:.8}]}),gable:{win:1},chim:[-1.6,-.6]},
    {in:'shop',x:14,z:-6,w:5.6,d:5,h:3.9,rh:2.6,ridge:'z',roof:'red',
      front:FRONT_LOG({posts:[0,1.4,4.2,5.6],wins:[{u:4.1,y:.55,w:1.5,h:1.1,warm:1}],doors:[{u:1.45,w:1.1,h:2,col:'#8a3e62'}]}),
      side:FRONT_LOG({posts:[0,1.7,3.3,5],wins:[{u:2.5,y:.8,w:.8,h:.8},{u:2.5,y:2.7,w:.8,h:.7,box:1}]}),gable:{win:1,shut:1,warm:1},chim:[1.2,1.2],sign:'potion',signX:-1.35,signS:1.7},
    {in:'bakery',x:-7,z:-18,w:4.4,d:3.6,h:3.4,rh:2.3,ridge:'z',roof:'gold',front:FRONT_LOG({lowerH:2.1,mid:2.15,posts:[0,2.2,4.4],wins:[{u:3.3,y:.6,w:1,h:.95,warm:1},{u:1.1,y:2.5,w:.8,h:.7,box:1}],doors:[{u:1.2,w:1,h:1.9,col:'#9c4a78'}]}),
      side:FRONT_LOG({lowerH:2.1,mid:2.15,posts:[0,1.8,3.6]}),gable:{win:1},chim:[-1,0],sign:'bread',signX:-1,signS:1.7},
    {in:'smith',x:27,z:-17.5,w:6,d:4.2,h:3.9,rh:2.1,ridge:'x',roof:'slate',
      front:{lower:'stone',lowerH:2.2,mid:2.25,posts:[0,1.5,4.5,6],braces:1,wins:[{u:1.5,y:.55,w:1.4,h:1.05,warm:1}],doors:[{u:4.1,w:1.2,h:2.05,col:'#5a6a7a',arch:1}]},
      side:{lower:'stone',lowerH:2.2,mid:2.25,posts:[0,2.1,4.2],braces:1},gable:{win:0},chim:[1.9,-.6],sign:'anvil',signX:1.1,signS:1.7},
    {in:'vhome2',x:-27,z:-12,w:4.4,d:3.6,h:3.4,rh:2.3,ridge:'z',roof:'red',front:FRONT_LOG({lowerH:2.1,mid:2.15,posts:[0,2.2,4.4],wins:[{u:3.3,y:.7,w:.85,h:.85},{u:1.1,y:2.5,w:.8,h:.7,box:1}],doors:[{u:1.2,w:1,h:1.9,col:'#6a5a9c'}]}),
      side:FRONT_LOG({lowerH:2.1,mid:2.15,posts:[0,1.8,3.6]}),gable:{win:1}},
    {in:'hut',x:24.5,z:-.9,w:3.8,d:3,h:2.9,rh:1.6,ridge:'x',roof:'moss',front:{lower:'logs',lowerH:2.9,posts:[0,3.8],wins:[{u:2.8,y:.9,w:.8,h:.75}],doors:[{u:1.1,w:.95,h:1.85,col:'#6a4426'}]},side:{lower:'logs',lowerH:2.9,posts:[0,3]},gable:{}},
    {in:'chief',x:0,z:-31,y:TERH,w:9,d:5.6,h:4.4,rh:2.8,ridge:'x',roof:'red',front:{lower:'stone',lowerH:2.4,mid:2.45,posts:[0,1.5,3,6,7.5,9],braces:1,wins:[{u:1.5,y:.8,w:1,h:1,warm:1},{u:7.5,y:.8,w:1,h:1,warm:1},{u:1.5,y:3,w:.9,h:.85,box:1},{u:4.5,y:3,w:1,h:.9,box:1},{u:7.5,y:3,w:.9,h:.85,box:1}],doors:[{u:4.5,w:1.4,h:2.3,col:'#7a3e24',arch:1}]},
      side:{lower:'stone',lowerH:2.4,mid:2.45,posts:[0,2.8,5.6],braces:1,wins:[{u:2.8,y:.9,w:.8,h:.8}]},gable:{win:1,shut:1},chim:[-3,-.6]},
    {in:'carp',x:-24,z:-31.5,y:TERH,w:5.4,d:4,h:3.6,rh:2.3,ridge:'x',roof:'moss',front:FRONT_LOG({lowerH:2.1,mid:2.15,posts:[0,2.7,5.4],wins:[{u:4.1,y:.6,w:1.1,h:.9,warm:1}],doors:[{u:1.4,w:1.1,h:1.95,col:'#7a5030'}]}),
      side:FRONT_LOG({lowerH:2.1,mid:2.15,posts:[0,2,4],wins:[{u:2,y:.8,w:.8,h:.75}]}),gable:{win:1},chim:[1.6,-.8],sign:'saw',signX:0,signS:1.7},
  ];
  const P={paths:[
    {p:[[0,7.4],[.5,10],[1.4,13],[2,17],[2.4,21]],w:1.05},{p:[[1,11.5],[-8,12.2],[-20,12.6],[-32,12.3],[-48,12]],w:1},
    {p:[[0,1.2],[0,-21.6]],w:1.3,cob:.8},{p:[[-1,-5.5],[-8,-4.4],[-16.3,-3.6]],w:.75},{p:[[1,-5.5],[7,-4],[12.6,-3.3]],w:.85,cob:.45},
    {p:[[-1,-14],[-5,-15.2],[-8,-15.5]],w:.7},{p:[[1,-14],[10,-14.2],[20,-13.7],[28.1,-14.5]],w:.85,cob:.45},{p:[[-8,-4.4],[-20,-6.5],[-28,-10]],w:.65},
    {p:[[.6,-.4],[10,.2],[23.4,.6]],w:.6},{p:[[0,-24],[0,-28]],w:1.2,cob:1.2},{p:[[-1.2,-25.4],[-12,-25.6],[-20,-26.6],[-25.3,-29.2]],w:.7},{p:[[-2.6,-25.4],[-6,-28.6],[-6,-41]],w:.9},{p:[[17,-10.4],[23.5,-10.6]],w:1.5}],
    plazas:[{x:0,z:-9,r:3.8,cob:2.4}],tint:(x,z)=>z<TERR?.3:0,
    ao:HOUSES.map(h=>[h.x-h.w/2,h.x+h.w/2,h.z-h.d/2,h.z+h.d/2,0,(h.y||0)>0?(z=>z<TERR):(z=>z>TERR)]),
    shade:(x,z)=>{let a=1;if(z<TERR&&z>TERR-.6)a*=.8+.2*(TERR-z)/.6;if(z>TERR&&z<TERR+.7&&Math.abs(x)>1.5)a*=.65+.35*(z-TERR)/.7;if(z<RZ0&&z>RZ0-.4)a*=.85;return a;}};
  Mp.P=P;
  setLoad('Painting the village ground…',.12);await tick();
  const G={x:-46,z:-54,w:92,h:76,ppu:12};const gm=STD(TX(paintGround(G,P)));
  groundPiece(G,gm,G.x,G.x+G.w,TERR,RZ0,0);groundPiece(G,gm,G.x,G.x+G.w,RZ1,G.z+G.h,0);groundPiece(G,gm,G.x,G.x+G.w,G.z,TERR,TERH);
  const XL=G.x,XR=G.x+G.w,ZB=G.z+G.h;tile(-140,140,ZB,140,0);tile(-140,XL,RZ1,ZB,0);tile(XR,140,RZ1,ZB,0);tile(-140,XL,TERR,RZ0,0);tile(XR,140,TERR,RZ0,0);
  tile(-140,XL,-56,TERR,TERH);tile(XR,140,-56,TERR,TERH);tile(XL,XR,-56,G.z,TERH);
  // dinding teras & tangga
  const wallC=stoneTile(12,['#4a463e','#6a6458','#86806e','#a29a86','#bab29c']);mossPx(wallC.getContext('2d'),0,0,48,48,3,.09);
  for(const [a,b] of [[-140,-1.45],[1.45,140]]){const w=b-a;plane(w,TERH,STD(TX(wallC,w/2,.8)),(a+b)/2,TERH/2,TERR);}
  for(let i=0;i<8;i++){const z0=STZ-i*(STZ-TERR)/8,hgt=(i+1)*TERH/8;box(2.84,hgt,z0-TERR,MAT_COB,0,hgt/2,(z0+TERR)/2,{nocast:1});}
  for(const s of [1,-1]){for(let i=0;i<8;i++){const z0=STZ-i*(STZ-TERR)/8,z1=STZ-(i+1)*(STZ-TERR)/8,hgt=(i+1)*TERH/8+.3;box(.3,hgt,z0-z1+.01,MAT_STONE,s*1.57,hgt/2,(z0+z1)/2);}
    Mp.coll.push({x0:s>0?1.42:-1.72,x1:s>0?1.72:-1.42,z0:TERR,z1:STZ});}
  // sungai
  const RW=280,ct=TX(cliffTex(),RW/4,1);plane(RW,1.5,STD(ct),0,-.75,RZ0);plane(RW,1.5,STD(ct.clone()),0,-.75,RZ1,0,Math.PI);
  plane(RW,RZ1-RZ0,COL('#2a3a3a'),0,-1.45,(RZ0+RZ1)/2,-Math.PI/2);
  const wt=TX(waterTex(),RW/4,(RZ1-RZ0)/4);plane(RW,RZ1-RZ0,STD(wt,{transparent:true,opacity:.88,emissive:new THREE.Color('#0a2030'),emissiveIntensity:.4}),0,-.72,(RZ0+RZ1)/2,-Math.PI/2);
  const rockG=new THREE.DodecahedronGeometry(.4,0),rockM=COL('#7a7466');
  [[-6,2.4,.9],[-9,5.8,1.1],[5,6.3,.8],[9.5,4.6,.7],[-14,3.6,1.2],[16,2.6,1],[-24,5.4,1]].forEach(([x,z,s])=>{const r=new THREE.Mesh(rockG,rockM);r.position.set(x,-.75,z);r.scale.set(s*1.3,s*.7,s);r.rotation.y=x;add(r);});
  // jembatan batu
  {const sh=new THREE.Shape();sh.moveTo(BR.z0,-1.45);for(let i=0;i<=24;i++){const z=BR.z0+(BR.z1-BR.z0)*i/24;sh.lineTo(z,deckY(z));}sh.lineTo(BR.z1,-1.45);sh.lineTo(BR.z0,-1.45);
    const hole=new THREE.Path(),mz=(BR.z0+BR.z1)/2;hole.moveTo(mz+1.6,-1.45);hole.absarc(mz,-1.45,1.6,0,Math.PI,false);hole.lineTo(mz+1.6,-1.45);sh.holes.push(hole);
    const bm=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:2*BR.x,bevelEnabled:false,curveSegments:20}),STD(TX(stoneTile(8),.5,.5)));bm.rotation.y=-Math.PI/2;bm.position.x=BR.x;add(bm);
    const N=16;for(let i=0;i<N;i++){const za=BR.z0+(BR.z1-BR.z0)*i/N,zb=BR.z0+(BR.z1-BR.z0)*(i+1)/N,ya=deckY(za),yb=deckY(zb),L=Math.hypot(zb-za,yb-ya),ang=-Math.atan2(yb-ya,zb-za);
      const dk=new THREE.Mesh(new THREE.BoxGeometry(2*BR.x-.36,.08,L+.02),MAT_COB);dk.position.set(0,(ya+yb)/2+.03,(za+zb)/2);dk.rotation.x=ang;add(dk,false);
      for(const s of [1,-1]){const pa=new THREE.Mesh(new THREE.BoxGeometry(.26,.55,L+.02),MAT_STONE);pa.position.set(s*(BR.x-.13),(ya+yb)/2+.27,(za+zb)/2);pa.rotation.x=ang;add(pa);}}
    for(const z of [BR.z0+.1,BR.z1-.1])for(const s of [1,-1]){box(.38,.85,.38,MAT_STONE,s*(BR.x-.1),.42,z);box(.46,.1,.46,MAT_STONE,s*(BR.x-.1),.88,z);}}

  setLoad('Raising houses & shops…',.35);await tick();
  HOUSES.forEach((h,i)=>buildHouse(Mp,h,11+i*17));
  // W3: Wendel's yard on the north-west hill: stumps of the trees he felled, log piles, a sawhorse
  {const y=TERH,st=[[-28.6,-29.4,'oak'],[-29.6,-32.4,'birch'],[-28,-35,'oak'],[-21,-35,'birch'],[-19.4,-31.2,'oak'],[-20.2,-29,'birch'],[-31,-27.6,'birch'],[-17.6,-33.6,'oak'],[-25,-36,'oak'],[-31.4,-34.2,'birch']];
    for(const k of ['oak','birch']){const L=st.filter(s=>s[2]===k).map(([x,z])=>({x,z,y,s:1.2}));sprites(stumpSpr(k),1.1,.73,L,{cast:1});}
    for(const [x,z] of st)Mp.coll.push({cx:x,cz:z,r:.45});
    const logs=STD(TX(woodLogsTex(),1,1));box(.9,.9,2.4,logs,-27.7,y+.45,-31.6);box(.9,.6,1.6,logs,-27.7,y+1.2,-31.6);Mp.coll.push({x0:-28.2,x1:-27.2,z0:-32.8,z1:-30.4});
    const lm=STD(TX(stumpTex(),2,1));for(const [x,z,r,l] of [[-22,-34.8,.3,2.6],[-30.4,-30.6,1.4,2.2]]){const m=new THREE.Mesh(new THREE.CylinderGeometry(.36,.4,l,10),lm);m.rotation.z=Math.PI/2;m.rotation.y=r;m.position.set(x,y+.38,z);add(m);Mp.coll.push({cx:x,cz:z,r:.9});}
    for(const s of [-1,1])for(const t of [-1,1])box(.08,.8,.08,MAT_DARKW,-19.4+s*.5,y+.4,-28.6+t*.25);box(1.3,.1,.5,MAT_WOOD,-19.4,y+.8,-28.6);box(.5,.36,1.7,lm,-19.4,y+1.03,-28.6);Mp.coll.push({x0:-20.1,x1:-18.7,z0:-29.5,z1:-27.7});}
  // W5: the mountain-pass gate north of the Chief's house (wrecked until the pass quest is done)
  {const y=TERH,rk=STD(TX(stoneTile(33),1,1));for(const x of [-9,-3]){const m=new THREE.Mesh(new THREE.DodecahedronGeometry(1,0),rk);m.position.set(x,y+.6,-39);m.scale.set(1.2,1.1,1);add(m);Mp.coll.push({cx:x,cz:-39,r:1.15});}
    const g=new THREE.Group();Mp.group.add(g);const r0=GS.ROOT;GS.ROOT=g;
    for(const x of [-7.6,-4.4])box(.22,1.5,.22,MAT_DARKW,x,y+.75,-38.9);box(3.6,.14,.12,MAT_WOOD,-6,y+1.1,-38.9,{ry:.12});box(3.4,.14,.12,MAT_WOOD,-6.1,y+.55,-38.9,{ry:-.18});
    for(const [x,s] of [[-6.6,.5],[-5.2,.7],[-6,.45]]){const m=new THREE.Mesh(new THREE.DodecahedronGeometry(s,0),rk);m.position.set(x,y+s*.6,-38.5);add(m);}
    GS.ROOT=r0;const coll={x0:-8,x1:-4,z0:-40.2,z1:-38.2},inter={x:-6,z:-37.4,r:1.6,label:'Read the notice',act:()=>say('Mountain Pass',['A rockslide has wrecked the gate. A notice reads: “Closed by order of Chief Oswin.”'])};
    Mp.coll.push(coll);Mp.inter.push(inter);Mp.gate={g,coll,inter};if(QUEST.pass)openGate(Mp);}
  post1(signpostSpr('Carpenter','← Hill path'),-3.1,-22.6);Mp.coll.push({cx:-3.1,cz:-22.6,r:.25});
  Mp.inter.push({x:-3.1,z:-22.3,r:1.4,label:'Read sign',act:()=>say('Signpost',['Up the steps, then west along the hill: Wendel’s Carpenter Workshop.','Bigger houses, kitchens and furniture, made to order.'])});
  const wheel=waterWheel(24.5,-.15,2.25,1.45);
  // sumur
  {const wx=-2.6,wz=-10.8;const well=new THREE.Mesh(new THREE.CylinderGeometry(.8,.85,.85,14,1,true),STD(TX(stoneTile(21),2,.5),{side:THREE.DoubleSide}));well.position.set(wx,.42,wz);add(well);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(.8,.09,6,16),MAT_STONE);rim.rotation.x=Math.PI/2;rim.position.set(wx,.86,wz);add(rim);
    const wat=new THREE.Mesh(new THREE.CircleGeometry(.72,14),COL('#1a3848'));wat.rotation.x=-Math.PI/2;wat.position.set(wx,.5,wz);add(wat,false);
    for(const s of [1,-1])box(.14,2,.14,MAT_DARKW,wx+s*.85,1,wz);box(1.9,.12,.12,MAT_DARKW,wx,1.95,wz);
    const rt=STD(TX(roofTex('gold',3),1,1));for(const s of [1,-1]){const r=box(2.3,.08,.9,rt,wx,2.15,wz+s*.38);r.rotation.x=s*.55;}
    Mp.coll.push({cx:wx,cz:wz,r:.95});}
  [[10.4,-3.2],[11,-2.6],[17.2,-3.1],[25.9,.9],[-4.2,-16.1],[-25,-9.6]].forEach(([x,z])=>barrel(Mp,x,z));
  crate(Mp,23.2,0,-15.9,.8,.1);crate(Mp,23.15,.8,-15.85,.66,-.2);crate(Mp,22.3,0,-16.1,.7,.3);crate(Mp,-11.2,0,-3.4,.75,0);crate(Mp,22.4,0,.9,.7,.4);crate(Mp,17.6,0,-3.3,.7,.2);
  box(.9,.9,2.4,STD(TX(woodLogsTex(),1,1)),-18.6,.45,-6.6);
  // landasan tempa di depan pandai besi
  {const a=new THREE.Group();a.position.set(31.2,0,-14.6);GS.ROOT.add(a);const base=new THREE.Mesh(new THREE.BoxGeometry(.5,.55,.5),MAT_WOOD);base.position.y=.27;const top=new THREE.Mesh(new THREE.BoxGeometry(1,.28,.42),COL('#4a4e58'));top.position.y=.68;
    const horn=new THREE.Mesh(new THREE.ConeGeometry(.16,.5,6),COL('#4a4e58'));horn.rotation.z=Math.PI/2;horn.position.set(.7,.7,0);for(const o of [base,top,horn]){o.castShadow=true;a.add(o);}Mp.coll.push({cx:31.2,cz:-14.6,r:.6});}
  bench(Mp,4,-10.6,-.2);bench(Mp,-2.6,-26.6,0,TERH);bench(Mp,-4.4,10.2,.3);
  const POSTS=[];fence(Mp,POSTS,-30,TERR-.35,-2,TERR-.35,TERH);fence(Mp,POSTS,2,TERR-.35,30,TERR-.35,TERH);
  fence(Mp,POSTS,-12,8.1,-2.2,8.1);fence(Mp,POSTS,2.2,8.1,10,8.1);fence(Mp,POSTS,-30,RZ0-.35,-1.6,RZ0-.35);fence(Mp,POSTS,1.6,RZ0-.35,21.5,RZ0-.35);postsMesh(POSTS);
  const cloths=[];{const lx0=-25.4,lx1=-22.6,lz=-2.4;box(.1,2,.1,MAT_DARKW,lx0,1,lz);box(.1,2,.1,MAT_DARKW,lx1,1,lz);
    const line=new THREE.Mesh(new THREE.BoxGeometry(lx1-lx0,.025,.025),COL('#e8e0cc'));line.position.set((lx0+lx1)/2,1.88,lz);add(line,false);
    ['#c84a4a','#f0ece0','#4a6ab0'].forEach((col,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(.55,.75),STD(TX(clothTex(col)),{side:THREE.DoubleSide}));m.geometry.translate(0,-.375,0);m.position.set(lx0+.6+i*.8,1.86,lz);add(m);cloths.push(m);});
    Mp.coll.push({x0:lx0-.1,x1:lx1+.1,z0:lz-.1,z1:lz+.1});}
  const lamps=[[1.75,.3],[-1.75,-21],[1.75,-21],[-1.9,9],[4.6,-4.6],[-3.2,-12.6],[-10,10.9],[9.6,-15.6],[24.6,-14.9]].map(([x,z])=>{Mp.coll.push({cx:x,cz:z,r:.18});return{x,z,y:Mp.gh(x,z)};});
  sprites(lampSpr(),.5,1.85,lamps,{cast:1});
  for(const s of Mp.signs)sprites(signSpr(s.icon),.85*s.s,.85*s.s,[{x:s.x,y:s.y,z:s.z}],{cast:1});
  sprites(dummySpr(),.9,1.5,[{x:21,z:-9.6},{x:22.6,z:-9.2,flip:1}],{cast:1});Mp.coll.push({cx:21,cz:-9.6,r:.3},{cx:22.6,cz:-9.2,r:.3});
  sprites(sackSpr(),.75,.75,[{x:16.6,z:-2.6},{x:9.8,z:-2.5,s:.9},{x:24.4,z:-15.2,s:.85},{x:23.4,z:.9}],{cast:1});
  post1(signpostSpr('Hero’s Home','← West'),-31,10.6);Mp.coll.push({cx:-31,cz:10.6,r:.25});
  Mp.inter.push({x:-31,z:10.9,r:1.4,label:'Read sign',act:()=>say('Signpost',['West: Home & Farm. Follow the footpath to the left.'])});

  setLoad('Planting tall trees…',.6);await tick();
  const R=mulberry(77),pines=[[],[],[]],plant=(x,z,s,k)=>pines[k].push({x,z,y:Math.max(0,Mp.gh(x,z)),s,flip:R()<.5});
  const free=(x,z,r)=>freeAt(x,z,r)&&pathInfo(P,x,z).d>r*.6&&!(z>RZ0-.6&&z<RZ1+.6)&&!(z<STZ+.6&&z>TERR-1.2&&Math.abs(x)<3);
  for(let i=0;i<40;i++){const x=-34+R()*68,z=-38-R()*10;if(Math.abs(x)<8)continue;plant(x,z,.85+R()*.4,i%3);}
  for(let i=0;i<14;i++){const x=-70+R()*140,z=-50-R()*4;if(Math.abs(x)<16)continue;plant(x,z,.9+R()*.3,i%3);}
  for(let i=0;i<80;i++){const side=R()<.5?-1:1,x=side*(30+R()*16),z=-30+R()*48;if(!free(x,z,.8))continue;if(x<-28&&z>9&&z<15)continue;plant(x,z,.8+R()*.45,i%3);}
  for(let i=0;i<30;i++){const side=R()<.5?-1:1,x=side*(46+R()*30),z=-30+R()*70;if(z>RZ0-1&&z<RZ1+1)continue;plant(x,z,.9+R()*.5,i%3);}
  for(const [x,z] of [[-8,-28],[-10.5,-32],[8,-28.5],[10.8,-32],[-16,-30],[16.5,-29]])plant(x,z,.9+R()*.25,(x*7|0)&1?1:2);
  for(const [x,z] of [[-12,16.5],[11,17.5],[-20,15.8],[18,15],[6.5,19.5],[-26,17]])plant(x,z,.85+R()*.3,0);
  for(const p of pines.flat())if(p.z>-25&&Math.abs(p.x)<40)Mp.coll.push({cx:p.x,cz:p.z,r:.45});
  plantForest(Mp,pines,p=>Math.abs(p.x)<34&&p.z>-46&&p.z<22);
  const oaks=[{x:-6,z:14.6,s:1.05},{x:-21,z:-17.6,s:.95},{x:5,z:-27.6,y:TERH,s:.8},{x:8,z:-24.8+3,s:.85}];oaks.forEach(o=>{Mp.coll.push({cx:o.x,cz:o.z,r:.45});Mp.trees.push([o.x,o.z]);});
  sprites(oakTex(4),5.6,6.35,oaks,{cast:1,sway:.18});
  const bushes=[[],[]];for(let i=0;i<90;i++){const x=-30+R()*60,z=-36+R()*52;if(!free(x,z,.5))continue;bushes[i%2].push({x,z,y:Mp.gh(x,z),s:.7+R()*.5,flip:R()<.5});}
  for(let x=-30;x<30;x+=1.6+R()*1.4){if(Math.abs(x)<2.6)continue;bushes[0].push({x,z:TERR+.35,s:.7+R()*.4,flip:R()<.5});}
  for(let x=-30;x<30;x+=2.2+R()*2.5){if(Math.abs(x)<2.4)continue;bushes[1].push({x,z:RZ1+.5,s:.6+R()*.4});}
  bushes.forEach((B,k)=>sprites(bushTex(3+k),1.6,1.05,B,{sway:.04}));
  grassScatter(Mp,-36,36,-46,20,2400,(x,z)=>(z>RZ0-.2&&z<RZ1+.3)||pathInfo(P,x,z).d<.15||(z<STZ+.3&&z>TERR-.3&&Math.abs(x)<1.8),R);
  smokeSystem(Mp);

  setLoad('Calling the villagers…',.85);await tick();
  // (shopkeepers live inside their shops)
  NPCK.smith=NPCK.smith||K({S:'#e2a878',S2:'#c08050',H:'#2a2228',H2:'#18141a',H3:'#4a404a',T:'#7a5a44',T2:'#5a4030',T3:'#9a7a5a',noCape:1,bald:1,beard:1,BC:'#3a2a20',BC2:'#2a1c14',apron:'#4a3424',P:'#3a3a44',P2:'#2a2a32'});
  NPCK.baker=K({H:'#f0e6d0',H2:'#c8bca4',H3:'#ffffff',T:'#e8dcc4',T2:'#c4b498',T3:'#fff6e4',noCape:1,apron:'#ffffff',P:'#6a5a48',P2:'#4e4234',IR:'#5a3a22'});
  const npc=(k,x,z,o)=>{const c=mkChar(charSet(NPCK[k]),x,z,Object.assign({kind:k},o));Mp.npcs.push(c);return c;};
  npc('woman',-1.4,-7.4,{wander:2.4,name:'Marta',lines:['This well has the freshest water in all of Ashenwood.','You can buy seeds at the Item Shop, east of the square.','Want a bigger house? Wendel the carpenter lives up on the hill, west of the Chief’s house.']});
  npc('guard',20.3,-10.2,{wander:0,face:'right',name:'Garrick',lines:['Hah! Hah! …Oh, an adventurer?','Need a good sword? Visit the Blacksmith over there.']});
  npc('kid',3.5,10.5,{wander:3.2,speed:2.6,name:'Pip',lines:['Don’t tell mom, I’m going to play on the bridge!']});
  npc('washer',-24,-3.6,{wander:1,name:'Elsa',lines:['Lovely weather. The laundry will dry fast today.']});
  Mp.lampPos=lamps.map(l=>[l.x,l.y+1.5,l.z]);glowPoints(Mp);fireflies(Mp,26,-30,30,-22,16);
  Mp.anim=(dt,T)=>{wt.offset.x-=dt*.07;wt.offset.y=Math.sin(T*.6)*.02;wheel.rotation.z-=dt*.55;cloths.forEach((c,i)=>{c.rotation.x=Math.sin(T*2.2+i)*.18+.1;c.rotation.y=Math.sin(T*1.3+i*2)*.12;});};
  Mp.exit=()=>hero.x<-37.6?['farm',[39.5,-9],'left']:QUEST.pass&&hero.z<-39.5&&Math.abs(hero.x+6)<2.2?['mountain',[0,13.8],'up']:null;
  return Mp;}
/* W5: clear the pass gate (called on build and when the Chief's pass quest completes) */
export function openGate(Mp){const G=Mp&&Mp.gate;if(!G||G.open)return;G.open=true;Mp.group.remove(G.g);Mp.coll.splice(Mp.coll.indexOf(G.coll),1);Mp.inter.splice(Mp.inter.indexOf(G.inter),1);}
