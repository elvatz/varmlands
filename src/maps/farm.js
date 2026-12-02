/* Map 2: Hero home & farm. */
import {farmBuildings} from '../systems/livestock.js';
import {ALL_CROPS} from '../core/crops.js';
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {cv,mulberry} from '../art/chars.js';
import {bushTex,chickenSpr,cliffTex,cowSpr,cropSpr,dummySpr,grassAtlas,haySpr,lampSpr,mailboxSpr,monSpr,oakTex,paintFieldTile,sackSpr,signpostSpr,waterTex} from '../art/art.js';
import {MONS} from '../systems/battle.js';
import {setLoad,tick} from '../core/dom.js';
import {COL,STD,TX,scene} from '../core/renderer.js';
import {MAT_DARKW,MAT_STONE,MAT_WOOD,add,box,groundPiece,paintGround,pathInfo,plane,tile} from '../core/geom.js';
import {mkCritter,sprites,updCritter} from '../core/sprites.js';
import {barrel,bench,crate,fence,freeAt,grassScatter,newMap,plantForest,post1,postsMesh,smokeSystem,waterWheel} from './common.js';
import {FRONT_LOG,buildHouse} from './buildings.js';
import {FB,FIELD,cropMeshes,updCrop,updWeed} from '../systems/farming.js';
import {openKit} from '../systems/story.js';
import {INV as INV_} from '../systems/player.js';
import {fireflies,glowPoints} from '../systems/nightfx.js';
import {say} from '../ui/dialog.js';
import {hero} from '../core/hero.js';
import {plantMarkedTrees} from '../systems/trees.js';
import {buildHomeExterior} from '../systems/house.js';
import {boardSpr} from '../art/art.js';
import {resetPlan} from '../systems/expeditions.js';
import {openShop} from '../systems/shops.js';

/* ================= PETA 2: RUMAH & LADANG ================= */
const RX0=22,RX1=27,HZ0=-20,HZ1=-14.5;
export async function buildFarm(){
  const Mp=newMap('farm',{fishSpot:'river',waterY:-.72,bounds:[-45,43,-27,21],cam:[-28,30,-22,14],edgeZ:-50,zone:['Willowmere Outskirts','Old Farm']});
  const BZ=-9;
  Mp.gh=(x,z)=>{if(x>RX0-.05&&x<RX1+.05){if(Math.abs(z-BZ)<1.05)return .08;return -9;}if(x>RX1-.05&&z>HZ0-.05&&z<HZ1+.05)return -9;return 0;};
  Mp.waterD=(x,z)=>Math.min(Math.max(0,x<RX0?RX0-x:x>RX1?x-RX1:0),x>RX1?Math.max(0,z<HZ0?HZ0-z:z>HZ1?z-HZ1:0):99);
  GS.M=Mp;GS.ROOT=Mp.group;scene.add(Mp.group);
  const HOUSES=[
    {in:'home',x:-24,z:-17,w:5,d:4,h:3.1,rh:2,ridge:'z',roof:'gold',front:FRONT_LOG({lowerH:3.1,mid:0,posts:[0,5],wins:[{u:3.7,y:.8,w:.9,h:.85,box:1,warm:1}],doors:[{u:1.5,w:1,h:1.9,col:'#9c4a78'}]}),
      side:FRONT_LOG({lowerH:3.1,mid:0,posts:[0,4],wins:[{u:2,y:.9,w:.8,h:.75}]}),gable:{win:1},chim:[1.2,1.1]},
    {in:'mill',x:18.2,z:-17,w:6.2,d:5,h:4.2,rh:2.4,ridge:'x',roof:'gold',front:{lower:'stone',lowerH:2.3,mid:2.35,posts:[0,3.1,4.65,6.2],braces:1,wins:[{u:4.6,y:2.8,w:.9,h:.85},{u:4.6,y:.7,w:.9,h:.9}],doors:[{u:1.8,w:1.3,h:2.05,col:'#6a4426',arch:1}]},
      side:{lower:'stone',lowerH:2.3,mid:2.35,posts:[0,2.5,5],braces:1,wins:[{u:2.5,y:.8,w:.8,h:.8}]},gable:{win:1},chim:[-2,-.8]},
  ];
  const P={paths:[{p:[[-52,BZ],[-30,BZ]],w:1},{p:[[-30,BZ],[RX0-.4,BZ]],w:1.1},{p:[[RX1+.4,BZ],[48,BZ]],w:1.1},{p:[[-25.5,-14.8],[-25,BZ]],w:.75},{p:[[-10,-17],[-10,BZ]],w:.6},
    {p:[[16.9,-14.4],[16,BZ]],w:.7},{p:[[-32,BZ],[-32,-2]],w:1},{p:[[3,BZ],[3,FB.z0-.2]],w:.8},{p:[[-12.6,FB.z0-.6],[18.6,FB.z0-.6]],w:.55},{p:[[-12.6,FB.z0-.6],[-12.6,FB.z0+FB.h]],w:.5}],
    ao:HOUSES.map(h=>[h.x-h.w/2,h.x+h.w/2,h.z-h.d/2,h.z+h.d/2,0]),shade:(x,z)=>x>RX0-.4&&x<RX0?.85:1};
  setLoad('Painting the farmland…',.1);await tick();
  const G={x:-46,z:-50,w:92,h:76,ppu:12};const gm=STD(TX(paintGround(G,P)));
  groundPiece(G,gm,G.x,RX0,G.z,G.z+G.h,0);groundPiece(G,gm,RX1,G.x+G.w,G.z,HZ0,0);groundPiece(G,gm,RX1,G.x+G.w,HZ1,G.z+G.h,0);
  const ZB=G.z+G.h;tile(-140,G.x,-140,140,0);tile(G.x+G.w,140,-140,HZ0,0);tile(G.x+G.w,140,HZ1,140,0);tile(G.x,RX0,ZB,140,0);tile(RX1,G.x+G.w,ZB,140,0);tile(G.x,RX0,-56,G.z,0);tile(RX1,G.x+G.w,-56,G.z,0);
  // sungai vertikal + cabang ke timur (menyambung sungai desa)
  let wtB;
  const RL=300,ct=TX(cliffTex(),RL/4,1);plane(RL,1.5,STD(ct),RX0,-.75,0,0,Math.PI/2);
  {const cl=cliffTex(),XE=150,bk=(len)=>STD(TX(cl,len/4,1));const l1=HZ0+150,l2=150-HZ1;
    plane(l1,1.5,bk(l1),RX1,-.75,(HZ0-150)/2,0,-Math.PI/2);plane(l2,1.5,bk(l2),RX1,-.75,(HZ1+150)/2,0,-Math.PI/2);
    const bl=XE-RX1;plane(bl,1.5,bk(bl),(RX1+XE)/2,-.75,HZ0);plane(bl,1.5,bk(bl),(RX1+XE)/2,-.75,HZ1,0,Math.PI);
    plane(bl,HZ1-HZ0,COL('#2a3a3a'),(RX1+XE)/2,-1.45,(HZ0+HZ1)/2,-Math.PI/2);
    wtB=TX(waterTex(),bl/4,(HZ1-HZ0)/4);plane(bl,HZ1-HZ0,STD(wtB,{transparent:true,opacity:.88,emissive:new THREE.Color('#0a2030'),emissiveIntensity:.4}),(RX1+XE)/2,-.72,(HZ0+HZ1)/2,-Math.PI/2);}
  plane(RX1-RX0,RL,COL('#2a3a3a'),(RX0+RX1)/2,-1.45,0,-Math.PI/2);
  const wt=TX(waterTex(),(RX1-RX0)/4,RL/4);const wm=plane(RX1-RX0,RL,STD(wt,{transparent:true,opacity:.88,emissive:new THREE.Color('#0a2030'),emissiveIntensity:.4}),(RX0+RX1)/2,-.72,0,-Math.PI/2);
  const rockG=new THREE.DodecahedronGeometry(.4,0),rockM=COL('#7a7466');[[23,-2,.8],[26,6,1],[24.5,14,.9],[23.4,-24,1.1],[31,-18.6,.9],[38,-16,1]].forEach(([x,z,s])=>{const r=new THREE.Mesh(rockG,rockM);r.position.set(x,-.75,z);r.scale.set(s,s*.7,s*1.3);add(r);});
  // jembatan kayu
  {const bw=2.1;for(let i=0;i<8;i++){const x=RX0-.6+i*(RX1-RX0+1.2)/8;box((RX1-RX0+1.2)/8-.04,.12,bw,MAT_WOOD,x+.39,.02,BZ,{nocast:1});}
    for(const s of [1,-1]){box(RX1-RX0+1.2,.08,.08,MAT_DARKW,(RX0+RX1)/2,.75,BZ+s*(bw/2-.05));for(let i=0;i<=4;i++)box(.1,.8,.1,MAT_DARKW,RX0-.6+i*(RX1-RX0+1.2)/4,.4,BZ+s*(bw/2-.05));}
    for(const x of [RX0+1.2,RX1-1.2])box(.3,1.6,.3,MAT_DARKW,x,-.75,BZ);}
  setLoad('Raising the house, barn & mill…',.35);await tick();
  HOUSES.forEach((h,i)=>h.in==='home'?buildHomeExterior(Mp,h):buildHouse(Mp,h,61+i*13));
  const wheel=waterWheel(0,0,0,1.6);{const hold=new THREE.Group();hold.position.set(RX0+1.1,.1,-17);hold.rotation.y=Math.PI/2;GS.ROOT.add(hold);hold.add(wheel);}box(1.5,.3,.3,MAT_DARKW,21.9,.25,-17);
  // kandang sapi & ayam
  const POSTS=[];const PAD=[-40,-23,6,17];
  fence(Mp,POSTS,PAD[0],PAD[2],PAD[0],PAD[3]);fence(Mp,POSTS,PAD[0],PAD[3],PAD[1],PAD[3]);fence(Mp,POSTS,PAD[1],PAD[3],PAD[1],PAD[2]);fence(Mp,POSTS,PAD[0],PAD[2],-35.8,PAD[2]);fence(Mp,POSTS,-28.2,PAD[2],PAD[1],PAD[2]);
  const YARD=[-13,-6.8,-16.6,-12.6];fence(Mp,POSTS,YARD[0],YARD[3],YARD[1],YARD[3]);fence(Mp,POSTS,YARD[0],YARD[2],YARD[0],YARD[3]);fence(Mp,POSTS,YARD[1],YARD[2],YARD[1],YARD[3]);
  fence(Mp,POSTS,FB.x0-1,FB.z0+FB.h+.6,FB.x0+FB.w+1,FB.z0+FB.h+.6);fence(Mp,POSTS,FB.x0-1,FB.z0+2,FB.x0-1,FB.z0+FB.h+.6);
  fence(Mp,POSTS,-20,-14.4,-20,-12);fence(Mp,POSTS,-28.6,-14.4,-28.6,-12);farmBuildings(Mp,buildHouse,fence,POSTS,FRONT_LOG);postsMesh(POSTS);
  const trough=new THREE.Mesh(new THREE.BoxGeometry(2.2,.5,.7),MAT_WOOD);trough.position.set(-26,.25,14.6);add(trough);const tw2=new THREE.Mesh(new THREE.BoxGeometry(2,.05,.5),COL('#3a6a8a'));tw2.position.set(-26,.48,14.6);add(tw2,false);Mp.coll.push({x0:-27.1,x1:-24.9,z0:14.2,z1:15});
  const hay=sprites(haySpr(),1.6,1.1,[{x:-36.6,z:7.6},{x:-35.4,z:8.4,s:.9},{x:-27.6,z:5.4,s:.95},{x:-20.6,z:3.2},{x:-21.8,z:2.6,s:.85}],{cast:1});
  [[-36.6,7.6],[-35.4,8.4],[-27.6,5.4],[-20.6,3.2],[-21.8,2.6]].forEach(([x,z])=>Mp.coll.push({cx:x,cz:z,r:.55}));
  [[-20.4,-.2],[-19.8,.5],[19,-13.8],[20.2,-13.5]].forEach(([x,z])=>barrel(Mp,x,z));crate(Mp,13.8,0,-13.9,.8,.2);crate(Mp,13.85,.8,-13.85,.62,-.1);
  sprites(sackSpr(),.75,.75,[{x:12.9,z:-13.4},{x:14.9,z:-13.4,s:.9},{x:18.2,z:-13.2}],{cast:1});
  // W7: Expedition Board beside the main path, between the house and the chicken coop
  sprites(boardSpr(),1.4,1.6,[{x:-17.2,z:-11.3}],{cast:1});Mp.coll.push({x0:-17.9,x1:-16.5,z0:-11.5,z1:-11.1});Mp.inter.push({x:-17.2,z:-10.3,r:1.5,label:'Expedition Board',act:()=>{resetPlan();openShop('board');}});
  sprites(mailboxSpr(),.6,1.1,[{x:-20.4,z:-13.1}],{cast:1});Mp.coll.push({cx:-20.4,cz:-13.1,r:.25});
  sprites(dummySpr(),.95,1.6,[{x:FB.x0+FB.w+1.2,z:FB.z0+4}],{cast:1});
  post1(signpostSpr('Willowmere Village','East →'),35,-10.9);post1(signpostSpr('Ashenwood Forest','← West'),-38,-10.9);Mp.coll.push({cx:-38,cz:-10.9,r:.25});
  Mp.inter.push({x:-38,z:-10.6,r:1.4,label:'Read sign',act:()=>say('Signpost',['West: Ashenwood Glade. Beware of wild monsters!','Monsters can be tamed with their favorite food.'])});Mp.coll.push({cx:35,cz:-10.9,r:.25});
  sprites(lampSpr(),.5,1.85,[{x:-22.6,z:-13.6},{x:20.6,z:-10.6},{x:28.8,z:-10.6},{x:-30.6,z:-7.6}],{cast:1});Mp.lampPos=[[-22.6,1.5,-13.6],[20.6,1.5,-10.6],[28.8,1.5,-10.6],[-30.6,1.5,-7.6]];glowPoints(Mp);fireflies(Mp,34,-38,40,-22,18);
  bench(Mp,-27.4,-13.6,0);
  // bunga kebun rumah
  {const fb=new THREE.Mesh(new THREE.BoxGeometry(3.4,.3,.6),MAT_STONE);fb.position.set(-22.6,.15,-14.55);add(fb);const R=mulberry(5);const fl=[];for(let i=0;i<14;i++)fl.push({x:-24.1+R()*3,z:-14.55,y:.3,s:.6+R()*.3});
    const at=grassAtlas();const c=cv(16,16);c.getContext('2d').drawImage(at,5*16,0,16,16,0,0,16,16);sprites(c,.6,.6,fl,{sway:.05});}
  // ladang
  setLoad('Preparing the field…',.55);await tick();
  GS.fieldCanvas=cv(FB.w*16,FB.h*16);const fg=GS.fieldCanvas.getContext('2d');for(let i=0;i<600;i++)paintFieldTile(fg,i%FB.w,Math.floor(i/FB.w),{till:FIELD.till[i],wet:FIELD.wet[i],crop:FIELD.crop[i],stage:FIELD.stage[i]});
  GS.fieldTex=TX(GS.fieldCanvas);const fp=new THREE.Mesh(new THREE.PlaneGeometry(FB.w,FB.h),STD(GS.fieldTex));fp.rotation.x=-Math.PI/2;fp.position.set(FB.x0+FB.w/2,.06,FB.z0+FB.h/2);fp.material.polygonOffset=true;fp.material.polygonOffsetFactor=-2;fp.material.polygonOffsetUnits=-4;add(fp,false);
  const bord=new THREE.Mesh(new THREE.BoxGeometry(FB.w+.3,.1,FB.h+.3),COL('#5a3a22'));bord.position.set(FB.x0+FB.w/2,-.035,FB.z0+FB.h/2);add(bord,false);
  const holder=[];for(let i=0;i<600;i++)holder.push({x:FB.x0+(i%FB.w)+.5,z:FB.z0+Math.floor(i/FB.w)+.62,s:0});
  for(const t of ALL_CROPS)for(const st of [1,2,3]){const key=t+st,h=st===3&&(t==='tomat'||t==='jagung')?1.25:st===3?1.05:st===2?.85:.6;cropMeshes[key]=sprites(cropSpr(t,st),h*.8,h,holder,{sway:.06});}
  /* weeds of the long-abandoned farm (new game) */
  {const c=cv(16,16),g=c.getContext('2d'),P=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
    for(const [x,h,col] of [[2,9,'#3e6a22'],[4,12,'#4e7e2a'],[6,8,'#5a8c30'],[7,14,'#3e6a22'],[9,10,'#6a9c38'],[11,13,'#4e7e2a'],[13,9,'#5a8c30'],[5,6,'#7aac44'],[10,7,'#7aac44']]){P(x,16-h,1,h,col);P(x+1,16-h+2,1,h-2,'#2e5418');}
    P(3,5,2,2,'#f0d040');P(12,4,2,2,'#f4f0e0');P(8,1,1,2,'#8a7a40');P(1,14,14,2,'#2e4a18');
    GS.weedMesh=sprites(c,.95,.95,holder,{sway:.1});for(const i of INV_.weeds||[])updWeed(i);}
  /* the supply box beside the front door: the hero arrived with nothing */
  /* (only until it has been emptied: the house has its own storage chest) */
  if(INV_.kit===false){const x=-27.4,z=-12.3,g=new THREE.Group(),r0=GS.ROOT;Mp.group.add(g);GS.ROOT=g;box(1.1,.6,.7,GS.CRATE_M,x,.3,z);box(1.16,.1,.76,MAT_DARKW,x,.63,z);GS.ROOT=r0;
    const coll={cx:x,cz:z,r:.55},inter={x,z:z+.9,r:1.3,label:'Open the supply box',act:openKit};Mp.coll.push(coll);Mp.inter.push(inter);Mp.kitBox={g,coll,inter};}
  {const c=cv(16,16),g=c.getContext('2d');g.fillStyle='#fff6c0';g.fillRect(0,0,16,1);g.fillRect(0,15,16,1);g.fillRect(0,0,1,16);g.fillRect(15,0,1,16);g.fillStyle='rgba(255,246,192,.25)';g.fillRect(1,1,14,14);
    GS.cursor=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:TX(c,null,null,{nomip:1}),transparent:true,depthWrite:false}));GS.cursor.rotation.x=-Math.PI/2;GS.cursor.visible=false;GS.ROOT.add(GS.cursor);}
  // pohon
  setLoad('Planting trees…',.7);await tick();
  const R=mulberry(91),pines=[[],[],[]],plant=(x,z,s,k)=>pines[k].push({x,z,y:0,s,flip:R()<.5});
  const fieldArea=(x,z,m)=>x>FB.x0-m&&x<FB.x0+FB.w+m&&z>FB.z0-m&&z<FB.z0+FB.h+m;
  const inBr=(x,z,m)=>x>RX1-m&&z>HZ0-m&&z<HZ1+m;
  const free=(x,z,r)=>freeAt(x,z,r)&&pathInfo(P,x,z).d>r*.6&&!(x>RX0-1.5&&x<RX1+1.5)&&!inBr(x,z,1.6)&&!fieldArea(x,z,1.5)&&!(x>PAD[0]-1&&x<PAD[1]+1&&z>PAD[2]-1&&z<PAD[3]+1);
  for(let i=0;i<50;i++){const x=-40+R()*86,z=-25-R()*16;if(x>RX0-2&&x<RX1+2)continue;plant(x,z,.85+R()*.45,i%3);}
  for(let i=0;i<14;i++){const x=-70+R()*140,z=-46-R()*4;plant(x,z,.9+R()*.3,i%3);}
  for(let i=0;i<70;i++){const x=R()<.6?-44+R()*8:30+R()*14,z=-24+R()*46;if(!free(x,z,.8))continue;plant(x,z,.8+R()*.45,i%3);}
  for(let i=0;i<20;i++){const x=-66+R()*20,z=-30+R()*70;if(Math.abs(z-BZ)<3)continue;plant(x,z,.9+R()*.4,i%3);}
  for(let i=0;i<16;i++){const x=46+R()*30,z=-34+R()*60;if(inBr(x,z,2))continue;plant(x,z,.9+R()*.4,i%3);}
  for(const [x,z] of [[-16,18],[8,19.5],[-30,20],[33,18],[-4,21]])plant(x,z,.85+R()*.3,0);
  for(const p of pines.flat())if(Math.abs(p.x)<44&&p.z>-25)Mp.coll.push({cx:p.x,cz:p.z,r:.45});
  plantForest(Mp,pines,p=>Math.abs(p.x)<40&&p.z>-42&&p.z<24);
  const oaks=[{x:-18,z:-19.6,s:.95},{x:6,z:-20,s:1.05},{x:-4,z:17.8,s:.9}];oaks.forEach(o=>{Mp.coll.push({cx:o.x,cz:o.z,r:.45});Mp.trees.push([o.x,o.z]);});sprites(oakTex(6),5.6,6.35,oaks,{cast:1,sway:.18});
  // W2: marked trees (choppable) near the house and south of the field
  plantMarkedTrees(Mp,[['birch',-33,-19],['birch',-35.5,-15.5],['birch',-31,-22.5],['birch',-9,17.4],['birch',2,17.8],['oak',-35,-23],['oak',13,17.6],['birch',-2,-22.5],['oak',10,-22.6]],(x,z)=>free(x,z,1.3));
  const bushes=[[],[]];for(let i=0;i<70;i++){const x=-40+R()*84,z=-24+R()*44;if(!free(x,z,.6))continue;bushes[i%2].push({x,z,s:.7+R()*.5,flip:R()<.5});}
  for(let z=-24;z<20;z+=2+R()*2.4){if(Math.abs(z-BZ)<2.4)continue;if(!(z>HZ0-1&&z<HZ1+1))bushes[1].push({x:RX1+.6,z,s:.6+R()*.4});bushes[0].push({x:RX0-.6,z:z+1,s:.55+R()*.3});}
  bushes.forEach((B,k)=>sprites(bushTex(3+k),1.6,1.05,B,{sway:.04}));
  grassScatter(Mp,-44,44,-26,20,2000,(x,z)=>(x>RX0-.3&&x<RX1+.3)||inBr(x,z,.3)||pathInfo(P,x,z).d<.15||fieldArea(x,z,.2),R);
  smokeSystem(Mp);
  // hewan
  // W9: no animals outside; they live in the coop and barn you build
  // interaksi
  Mp.inter.push({x:-20.4,z:-12.6,r:1.2,label:'Check mailbox',act:()=>say('Mailbox',['"Welcome to your new home! The 30×20 field out front is ready to be worked. — Chief Oswin"','Tip: 1 hand · 2 hoe · 3 watering can · 4–7 seeds · 8 axe · 9 pickaxe · 0 rod · - sickle. Space/F to use a tool.'])});
  Mp.inter.push({x:35,z:-10.6,r:1.4,label:'Read sign',act:()=>say('Signpost',['East: Willowmere Village — Item Shop & Blacksmith.'])});
  Mp.anim=(dt,T)=>{wt.offset.y+=dt*.07;wtB.offset.x-=dt*.07;wheel.rotation.z-=dt*.6;for(const c of Mp.critters)updCritter(c,dt);};
  Mp.monF={};for(const t in MONS)Mp.monF[t]=[monSpr(t,0),monSpr(t,1)].map(c=>TX(c,null,null,{nomip:1}));
  Mp.exit=()=>hero.x>41.5?['village',[-36,12.2],'right']:hero.x<-43.8?['forest',[39,0],'left']:null;
  for(let i=0;i<600;i++)updCrop(i);
  return Mp;}
