/* W8 – Floor 12 of the Old Mine: the Crystal Lake. No monsters, no ore. A natural cave shore of stepped
   rock (HD-2D terrain like the Drowned Galleon) opens north onto a lake that runs to the horizon: layered
   parallax ridges, a glowing sky at the far end, light shafts, mist, a shimmering light path on the water,
   ripples, jumping fish, drifting petals and a terraced waterfall. Fishing spot 'spring' (legendary fish). */
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {cv,hex,mulberry} from '../art/chars.js';
import {RP,bay,hsh,ladderSpr,stoneTile,texFill,waterTex} from '../art/art.js';
import {forageSpr} from '../art/forage.js';
import {setLoad,tick} from '../core/dom.js';
import {TX,scene} from '../core/renderer.js';
import {newMap} from '../maps/common.js';
import {GLOW,LAMB,SS,buildTerrain,fallTex,fb,groundCanvas,mistTex,mkSprites,motes,rockTex,rockTopTex,shaftTex,sm} from '../maps/hd2d.js';
import {PLS} from './nightfx.js';
import {HS,INV} from './player.js';
import {saveGame} from './save.js';
import {AudioSys} from './audio.js';
import {hud,toast} from '../ui/hud.js';

const SEA=-1.5,BED=-4.5,STEP=1.5,X0=-22,X1=22,Z0=-16,Z1=30;
const shoreZ=x=>2.4+Math.sin(x*.42+1)*1.1+(fb(x*.3,1,5,2)-.5)*1.4;
const wallX=z=>12.6+Math.max(0,-z-3)*.4+(fb(z*.25,3,7,2)-.5)*2;
// far rock islands are plain meshes (no terrain out on the lake)
const ISLES=[[-14,-24,2.6,2.2],[16,-30,3.2,3],[-26,-42,4.5,4],[6,-52,2.6,2],[30,-55,5,4.5],[-8,-70,4,3]];
/* small wooden pier for fishing (walkable, drawn over the water) */
const PZ=shoreZ(0),PIER={x0:-.62,x1:.62,z0:PZ-3.4,z1:PZ+.6};const onPier=(x,z)=>x>PIER.x0&&x<PIER.x1&&z>PIER.z0&&z<PIER.z1;
/* the waterfall pours off the east cliff into a little pool; a brook runs from the pool to the lake */
const POOL={x:9.3,z:6,r:2.1};const brookX=z=>POOL.x-.7+Math.sin(z*1.4)*.35;
const inPool=(x,z)=>Math.hypot(x-POOL.x,(z-POOL.z)*1.15)<POOL.r+(fb(x*.8,z*.8,21,2)-.5)*.35;
const inBrook=(x,z)=>z<POOL.z&&z>shoreZ(x)-.6&&Math.abs(x-brookX(z))<.42;
const jetty=onPier;
function cellH(x,z){let h=z>shoreZ(x)?0:BED;
  const e0=Math.abs(x)-wallX(z),e=Math.min(e0,6.5-e0),k=sm(-14.5,-10.5,z);if(e0>0)h=Math.max(h,(1.5*SS(e,0)+1.5*SS(e,.9)+1.5*SS(e,1.9)+3*SS(e,3.1))*k);if(e0>6.5)h=BED;
  const s=z-11.4-(fb(x*.3,9,3,2)-.5)*1.2;void s;  // low rocks only: the camera looks over the south edge
  // one sheer face behind the pool so the fall has a straight cliff to pour from
  if(x>0&&Math.abs(z-POOL.z)<1.6&&e0>-.2&&e0<6.5)h=7.5;
  if(h===0&&(inPool(x,z)||inBrook(x,z)))h=-.3;
  return h;}
const flat=(x,z,r)=>{const h=cellH(x,z);return cellH(x+r,z)===h&&cellH(x-r,z)===h&&cellH(x,z+r)===h&&cellH(x,z-r)===h;};
const sprites=mkSprites(cellH);

/* ---- pixel paintings for the far layers ---- */
function skyCanvas(){const W=96,H=96,c=cv(W,H),g=c.getContext('2d'),R=RP(g),C=['#0a0c26','#141a42','#232a62','#3a3c86','#5a50a8','#8070c4','#a894dc','#cab8ee','#e8dcff','#fff4ff'].map(hex);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=Math.pow(y/H,1.35)*9+(Math.abs(x-W/2)<W*.3?.4*(1-Math.abs(x-W/2)/(W*.3))*(y/H):0),k=Math.max(0,Math.min(9,Math.floor(t+bay(x,y)-.5)));const p=C[k];R(x,y,1,1,`rgb(${p[0]},${p[1]},${p[2]})`);}
  for(let i=0;i<40;i++){const x=hsh(i,1,5)*W|0,y=hsh(i,2,5)*H*.4|0;R(x,y,1,1,i%5?'#9aa8ff':'#ffffff');}return c;}
function ridgeCanvas(seed,col,hi,base,amp,spire,glint){const W=192,H=64,c=cv(W,H),g=c.getContext('2d'),R=RP(g);
  for(let x=0;x<W;x++){let y=base-(fb(x*.035,seed,seed,3)-.3)*amp;const sp=fb(x*.11,seed*2,seed+5,1);if(sp>.62)y-=(sp-.62)*spire;y=Math.max(2,Math.round(y));
    R(x,y,1,H-y,col);R(x,y,1,1,hi);if(hsh(x,seed,3)<.25)R(x,y+1,1,1,hi);
    if(glint&&hsh(x,seed,7)<.05){const gy=y+3+(hsh(x,2,seed)*10|0);R(x,gy,1,2,glint);R(x,gy-1,1,1,'#ffffff');}}
  return c;}
function pathCanvas(){const W=32,H=128,c=cv(W,H),g=c.getContext('2d'),R=RP(g);for(let i=0;i<260;i++){const y=hsh(i,1,3)*H|0,w=1+(hsh(i,2,3)*(2+y/20))|0,x=W/2+(hsh(i,4,3)-.5)*W*(.25+.75*(y/H))|0,a=.35+.65*(1-y/H);R(x-(w>>1),y,w,1,`rgba(255,240,255,${a.toFixed(2)})`);}return c;}
function petalCanvas(){const c=cv(8,8),g=c.getContext('2d'),R=RP(g);R(2,3,4,2,'#ff7ac8');R(3,2,2,1,'#ffb0e0');R(1,4,1,1,'#c8408a');return c;}
function fishCanvas(){const c=cv(10,6),g=c.getContext('2d'),R=RP(g);R(1,2,6,2,'#cfe8ff');R(2,1,4,1,'#9ad0ff');R(7,1,2,4,'#9ad0ff');R(2,2,1,1,'#1a2a4a');return c;}
function caveLip(){const c=rockTex(),g=c.getContext('2d'),R=RP(g),W=c.width;for(let x=0;x<W;x++){const d=2+((hsh(x,0,8)*4)|0);R(x,0,1,d,x%3?'#3fb0a8':'#2a8a8a');R(x,d,1,1,'#1a4a5a');if(hsh(x,9,2)<.1)R(x,d,1,3+(hsh(x,5,1)*5|0),'#2a7a80');if(hsh(x,3,4)<.04)R(x,1,1,1,'#ff8ad8');}return c;}
function caveRock(){const W=64,H=32,c=cv(W,H),g=c.getContext('2d'),R=RP(g);texFill(g,0,0,W,H,['#1e2448','#2a3260','#384478','#4a5890'],23,6,(x,y)=>Math.sin(y*.9+Math.sin(x*.2)*1.5)*.2);
  for(let i=0;i<40;i++){const x=hsh(i,1,7)*W,y=2+hsh(i,2,7)*(H-4);R(x,y,2+(hsh(i,3,7)*5|0),2,'#5a6aa8');R(x,y,2,1,'#7a8ac8');}for(let i=0;i<8;i++){const x=hsh(i,7,3)*W,y=hsh(i,8,3)*H;R(x,y,2,2,'#2a8a8a');}return c;}

export async function buildLake(n,go){const RR=mulberry(1212),rnd=(a,b)=>a+(b-a)*RR(),TICK=[];
  const Mp=newMap('mine:'+n,{bounds:[-14.5,14.5,PIER.z0+.3,10.2],cam:[-7,7,-3.5,5],edgeZ:-300,pitch:10,zone:['The Old Mine','Floor '+n+' · The Crystal Lake'],
    indoor:true,mine:n,dark:false,tilt:.25,minZoom:1,lampPos:[],fires:[],rocks:[],fishSpot:'spring',waterY:SEA,hemiC:'#a8b8ff',hemiG:'#2a1c4a'});
  Mp.gh=(x,z)=>{if(onPier(x,z))return 0;const h=cellH(x,z);return h<-.01?-9:h;};Mp.waterD=(x,z)=>cellH(x,z)<-.01?0:2;
  const HAZE=new THREE.Color('#5c58a8');
  Mp.light=()=>{GS.sun.color.set('#d8c8ff');GS.sun.intensity=1.5;GS.hemi.intensity=1.25;scene.fog.color.copy(HAZE);PLS.forEach((p,i)=>p.color.set(i%2?'#ff7ad0':'#7af0ff'));};
  GS.M=Mp;GS.ROOT=Mp.group;scene.add(Mp.group);setLoad('Something glitters far below…',.3);await tick();
  // ---- terrain: stepped blue rock, mossy teal lips, the lake bed below the water ----
  const G=groundCanvas(['#2a5260','#326070','#3a6c7a','#447a86','#508a92','#5e9a9e'].map(hex),['#2a3050','#343a5e','#40466c','#4c527a','#5a6088'].map(hex),()=>99,(x,z,pd,n2)=>(fb(x*.22,z*.22,9,2)-.6)*6+(n2-.5)*.6,.004);
  buildTerrain({cellH,G,STD:(map,o)=>LAMB(Object.assign({map},o||{})),STEP,X0,X1,Z0,Z1,topMin:-.2,rtop:rockTopTex(),lip:caveLip(),wall:caveRock(),
    depthCol:y=>{const k=sm(BED,-.2,y);return[.35+.65*k,.7+.3*k,.85+.15*k];}});
  setLoad('Filling the lake…',.55);await tick();
  // ---- the endless lake: deep tint, bright shallows, surface, a far plane fading into haze ----
  const WT=TX(waterTex(),40,40),WT2=TX(waterTex(),22,22);
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(420,420).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:WT,color:'#b4fcff',transparent:true,opacity:.82,depthWrite:false}));sea.position.set(0,SEA,-180);sea.renderOrder=2;GS.ROOT.add(sea);
  const deep=new THREE.Mesh(new THREE.PlaneGeometry(420,420).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#0e3a5a'}));deep.position.set(0,BED-.05,-180);GS.ROOT.add(deep);
  const sheen=new THREE.Mesh(new THREE.PlaneGeometry(90,60).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:WT2,color:'#9ff8ff',transparent:true,opacity:.38,depthWrite:false,blending:THREE.AdditiveBlending}));sheen.position.set(0,SEA+.03,-12);sheen.renderOrder=3;GS.ROOT.add(sheen);
  // glowing shallows along the shore (like light under the water)
  const sh=[];for(let x=-13;x<=13;x+=1.2){const z=shoreZ(x)-.9;if(cellH(x,z)<-.01)sh.push([x,z]);}
  const shM=new THREE.MeshBasicMaterial({map:GLOW(),color:'#3af0e0',transparent:true,opacity:.6,depthWrite:false,blending:THREE.AdditiveBlending});
  for(const [x,z] of sh){const m=new THREE.Mesh(new THREE.PlaneGeometry(3.4,2.2).rotateX(-Math.PI/2),shM);m.position.set(x,SEA+.05,z);m.renderOrder=4;GS.ROOT.add(m);}
  // ---- far layers (parallax by real depth): sky, three ridges, horizon glow, light shafts, mist, light path ----
  const far=(c,w,h,x,y,z,o)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial(Object.assign({map:TX(c,null,null,{nomip:1}),fog:false},o||{})));m.position.set(x,y,z);GS.ROOT.add(m);return m;};
  far(skyCanvas(),700,240,0,SEA+110,-270);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW(),color:'#ffe8fa',transparent:true,opacity:1,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));glow.scale.set(260,70,1);glow.position.set(0,SEA+6,-255);GS.ROOT.add(glow);
  const L3=far(ridgeCanvas(3,'#8a7ec8','#b8a8e8',40,34,30),440,40,-20,SEA+19,-215,{transparent:true,alphaTest:.5});
  const L2=far(ridgeCanvas(7,'#4c4c96','#7a74c0',38,34,60,'#ff9ae0'),320,30,30,SEA+14,-155,{transparent:true,alphaTest:.5});
  const L1=far(ridgeCanvas(11,'#24306a','#3a5a9a',36,30,90,'#ff6ac8'),210,20,-10,SEA+9,-95,{transparent:true,alphaTest:.5});
  const shaftM=new THREE.MeshBasicMaterial({map:shaftTex(.05,.5),color:new THREE.Color(1,.9,1),transparent:true,opacity:.13,depthWrite:false,fog:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  const shafts=[];for(const [x,z,w] of [[-40,-120,22],[-10,-130,30],[25,-115,18],[-60,-150,26],[5,-70,14]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,150),shaftM);m.position.set(x,SEA+50,z);m.rotation.z=-.32;m.renderOrder=6;GS.ROOT.add(m);shafts.push(m);}
  const mt=mistTex(),mists=[];for(const [z,y,op,c] of [[-60,SEA+1.2,.35,'#c8b8ff'],[-35,SEA+.6,.25,'#a8e8ff'],[-18,SEA+.4,.16,'#c8f0ff']]){const t=TX(mt,4,1,{smooth:1});const m=new THREE.Mesh(new THREE.PlaneGeometry(260,30).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:t,color:c,transparent:true,opacity:op,depthWrite:false,fog:false}));m.position.set(0,y,z);m.renderOrder=5;GS.ROOT.add(m);mists.push(t);}
  const PT=TX(pathCanvas(),1,1,{nomip:1});PT.wrapS=THREE.ClampToEdgeWrapping;const path=new THREE.Mesh(new THREE.PlaneGeometry(26,240).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:PT,color:'#ffe8ff',transparent:true,opacity:.55,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));path.position.set(-8,SEA+.06,-130);path.renderOrder=4;GS.ROOT.add(path);
  // ---- the waterfall, its pool and the brook (east shore) ----
  const FT=TX(fallTex(),1,3),PW=TX(waterTex(),1,1),BW=TX(waterTex(),1,6);let wx=POOL.x;while(wx<20&&cellH(wx,POOL.z)<7)wx+=.05;
  const fallM=new THREE.MeshBasicMaterial({map:FT,color:'#d8f8ff',transparent:true,opacity:.92});
  const fall=new THREE.Mesh(new THREE.PlaneGeometry(1.7,7.9),fallM);fall.rotation.y=-Math.PI/2+.35;fall.position.set(wx-.25,3.6,POOL.z);GS.ROOT.add(fall);
  const lip=new THREE.Mesh(new THREE.PlaneGeometry(1.9,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:BW,color:'#a8f0ff',transparent:true,opacity:.85}));lip.position.set(wx+.3,7.52,POOL.z);GS.ROOT.add(lip);
  const pool=new THREE.Mesh(new THREE.CircleGeometry(1,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:PW,color:'#9ff4ff',transparent:true,opacity:.88}));pool.scale.set(POOL.r+.1,1,(POOL.r+.1)/1.15);pool.position.set(POOL.x,-.05,POOL.z);pool.renderOrder=3;GS.ROOT.add(pool);
  {const P=new THREE.DodecahedronGeometry(.3,0),rm=LAMB({color:'#5a6aa8'});for(let k=0;k<22;k++){const a2=k/22*6.283;if(Math.abs(Math.sin(a2))>.3&&Math.cos(a2)<-.2&&Math.sin(a2)<0)continue;const r2=POOL.r+.15+(k%3)*.08;
    const x=POOL.x+Math.cos(a2)*r2,z=POOL.z+Math.sin(a2)*r2/1.15;if(inBrook(x,z+.3)||inBrook(x,z))continue;const m=new THREE.Mesh(P,rm);m.position.set(x,.05,z);m.scale.set(1+(k%2)*.4,.6+(k%3)*.25,1);m.rotation.y=k;m.castShadow=true;GS.ROOT.add(m);}}
  const foamM=new THREE.MeshBasicMaterial({map:GLOW(),color:'#f0ffff',transparent:true,opacity:.85,depthWrite:false});const foam=new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.6).rotateX(-Math.PI/2),foamM);foam.position.set(wx-.7,-.02,POOL.z);foam.renderOrder=5;GS.ROOT.add(foam);
  const spray=[];for(let k=0;k<4;k++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW(),color:'#e8fcff',transparent:true,opacity:.35,depthWrite:false}));sp.position.set(wx-.6+rnd(-.5,.5),.3+k*.35,POOL.z+rnd(-.5,.5));sp.scale.setScalar(1.4+k*.3);GS.ROOT.add(sp);spray.push(sp);}
  // the brook: a strip of water following its bed down to the shore, then a little drop into the lake
  {const pts=[];for(let z=POOL.z-.9;z>shoreZ(brookX(z))-.2;z-=.3)pts.push([brookX(z),z]);const pos=[],uv=[],idx=[];pts.forEach(([x,z],i)=>{pos.push(x-.46,-.05,z,x+.46,-.05,z);uv.push(0,i*.25,1,i*.25);if(i){const b=i*2;idx.push(b-2,b,b-1,b-1,b,b+1);}});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    const bm=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:BW,color:'#a8f4ff',transparent:true,opacity:.9,side:THREE.DoubleSide}));bm.renderOrder=3;GS.ROOT.add(bm);
    const [ex2,ez2]=pts[pts.length-1];const drop=new THREE.Mesh(new THREE.PlaneGeometry(.9,1.4),fallM);drop.position.set(ex2,-.9,ez2-.15);GS.ROOT.add(drop);
    const df=new THREE.Mesh(new THREE.PlaneGeometry(1.6,1).rotateX(-Math.PI/2),foamM);df.position.set(ex2,SEA+.06,ez2-.6);df.renderOrder=5;GS.ROOT.add(df);}
  // ---- the little wooden pier ----
  {const pk=LAMB({map:TX(stoneTile(3,['#4a2e1a','#5e3a22','#74482a','#8a5a34','#a06c40']),1,4)}),post=LAMB({color:'#3a2414'});const pl=new THREE.Mesh(new THREE.BoxGeometry(PIER.x1-PIER.x0+.1,.14,PIER.z1-PIER.z0),pk);pl.position.set(0,.02,(PIER.z0+PIER.z1)/2);pl.castShadow=pl.receiveShadow=true;GS.ROOT.add(pl);
    for(let z=PIER.z0+.15;z<PIER.z1-.4;z+=.5){const b=new THREE.Mesh(new THREE.BoxGeometry(PIER.x1-PIER.x0+.16,.05,.06),post);b.position.set(0,.1,z);GS.ROOT.add(b);}
    for(const z of [PIER.z0+.15,PIER.z0+1.6,PZ-.3])for(const x of [PIER.x0+.02,PIER.x1-.02]){const p=new THREE.Mesh(new THREE.BoxGeometry(.16,1.8,.16),post);p.position.set(x,-.6,z);p.castShadow=true;GS.ROOT.add(p);}
    const lan=new THREE.Mesh(new THREE.BoxGeometry(.2,.26,.2),new THREE.MeshBasicMaterial({color:new THREE.Color(2,1.5,.7)}));lan.position.set(PIER.x1-.02,.55,PIER.z0+.15);GS.ROOT.add(lan);
    const lg=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW(),color:'#ffc070',transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));lg.scale.setScalar(2.2);lg.position.copy(lan.position);GS.ROOT.add(lg);}
  // ---- crystals (pink and cyan), stalagmites, glowcaps ----
  const pinkM=LAMB({color:'#ff78cc',emissive:new THREE.Color('#d0207a'),emissiveIntensity:.9}),cyanM=LAMB({color:'#78f0ff',emissive:new THREE.Color('#1a90b0'),emissiveIntensity:.9}),cg=new THREE.OctahedronGeometry(.3,0),dm=new THREE.Object3D();
  const spots=[];for(let i=0;i<3000&&spots.length<30;i++){const x=rnd(-21,21),z=rnd(-15,12),h=cellH(x,z);if(h<0||!flat(x,z,.35))continue;if(Math.abs(x)<8&&z<-4)continue;const walk=h===0&&Math.abs(x)<14.5&&z>-8&&z<10.4;if(walk&&RR()<.85)continue;if(walk&&(jetty(x,z)||(x<-5&&z>4)||Math.hypot(x+5.6,z-9.3)<1.6))continue;spots.push([x,h,z,walk]);}
  const glowPts=[];for(const [mat,col,part] of [[pinkM,'#ff7ad0',0],[cyanM,'#7af0ff',1]]){const L=spots.filter((_,i)=>i%2===part),im=new THREE.InstancedMesh(cg,mat,L.length*4);let j=0;
    for(const [x,y,z,walk] of L){const s=walk?.7:rnd(.8,1.5);for(let q=0;q<4;q++){dm.position.set(x+rnd(-.3,.3)*s,y+.25*s,z+rnd(-.3,.3)*s);dm.rotation.set(rnd(-.5,.5),rnd(0,3),rnd(-.5,.5));const k=q?rnd(.4,.8):1;dm.scale.set(k*s,k*s*rnd(2.4,3.6),k*s);dm.updateMatrix();im.setMatrixAt(j++,dm.matrix);}
      if(walk)Mp.coll.push({cx:x,cz:z,r:.45});glowPts.push([x,y+.8*s,z,col]);}
    im.count=j;im.castShadow=true;GS.ROOT.add(im);}
  for(const col of ['#ff7ad0','#7af0ff']){const L=glowPts.filter(p=>p[3]===col),gp=new Float32Array(L.length*3);L.forEach((p,i)=>{gp[i*3]=p[0];gp[i*3+1]=p[1];gp[i*3+2]=p[2];});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(gp,3));
    const pts=new THREE.Points(g,new THREE.PointsMaterial({map:GLOW(),size:3,color:col,transparent:true,opacity:.45,depthWrite:false,blending:THREE.AdditiveBlending}));pts.frustumCulled=false;GS.ROOT.add(pts);}
  const rock=LAMB({map:TX(stoneTile(5,['#2e3466','#3a447a','#4a5690','#5c6aa6','#7080bc']),1,2)}),ups=[];
  for(let i=0;i<900&&ups.length<14;i++){const x=rnd(-21,21),z=rnd(-15,10),h=cellH(x,z);if(!flat(x,z,.5))continue;const walk=h===0;if(walk||(h<0&&h>-1))continue;if(h<0&&(RR()<.85||Math.abs(x)<9))continue;ups.push([x,h<0?BED:h,z,rnd(.3,.6),h<0?rnd(3.6,5):rnd(.8,2)]);if(walk)Mp.coll.push({cx:x,cz:z,r:.45});}
  const um=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,6).translate(0,.5,0),rock,Math.max(1,ups.length));ups.forEach((s,i)=>{dm.position.set(s[0],s[1],s[2]);dm.rotation.set(0,rnd(0,6),rnd(-.06,.06));dm.scale.set(s[3],s[4],s[3]);dm.updateMatrix();um.setMatrixAt(i,dm.matrix);});um.castShadow=true;GS.ROOT.add(um);
  {const P=new THREE.IcosahedronGeometry(1,1).attributes.position.array,nv=P.length/3,pos=[],uv=[];
    for(const [ix,iz,r,top] of ISLES){const rr=mulberry((ix*31+iz*17)|0);for(let q=0;q<3;q++){const ox=q?(rr()-.5)*r*1.4:0,oz=q?(rr()-.5)*r:0,sc=q?r*.55:r,sy=q?top*.6:top;
      for(let i=0;i<nv;i++){let px=P[i*3],py=P[i*3+1],pz=P[i*3+2];const k=1+(fb(px*1.5+ix,pz*1.5+py+iz,7,2)-.5)*.6;px*=k*sc;py*=k*sy;pz*=k*sc*.8;if(py<-.2)py=-.2;pos.push(ix+ox+px,SEA+py,iz+oz+pz);uv.push((px+pz)*.4,py*.4);}}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();const m=new THREE.Mesh(g,rock);m.castShadow=true;GS.ROOT.add(m);
    const im=new THREE.InstancedMesh(cg,pinkM,ISLES.length*4);let j=0;for(const [ix,iz,r,top] of ISLES)for(let q=0;q<4;q++){dm.position.set(ix+rnd(-.5,.5)*r,SEA+top*.85,iz+rnd(-.3,.3)*r);dm.rotation.set(rnd(-.4,.4),rnd(0,3),rnd(-.4,.4));const k=rnd(1.2,2.4);dm.scale.set(k,k*3,k);dm.updateMatrix();im.setMatrixAt(j++,dm.matrix);}GS.ROOT.add(im);}
  const caps=[];for(let i=0;i<600&&caps.length<26;i++){const x=rnd(-14,14),z=rnd(-6,10.2),h=cellH(x,z);if(h!==0||!flat(x,z,.3)||jetty(x,z))continue;caps.push({x,z,y:0,s:rnd(.7,1.2),flip:RR()<.5});}sprites(forageSpr('Glowcap'),.7,.7,caps,{});
  // ---- moving life: motes, petals, ripples, jumping fish ----
  TICK.push(motes(70,()=>[rnd(-16,16),rnd(-30,6),RR()*20,rnd(.4,1)],SEA+.2,6,'#9af4ff',.45,.03));
  TICK.push(motes(30,()=>[rnd(-16,16),rnd(-20,8),RR()*20,rnd(.4,1)],SEA+.2,4,'#ff9ae0',.4,.025));
  {const N=60,pos=new Float32Array(N*3),B=[];for(let i=0;i<N;i++)B.push([rnd(-16,16),rnd(0,9),rnd(-20,10),rnd(.3,.7),rnd(0,6)]);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
    const p=new THREE.Points(g,new THREE.PointsMaterial({map:TX(petalCanvas(),null,null,{nomip:1}),size:.28,transparent:true,alphaTest:.4,depthWrite:false}));p.frustumCulled=false;GS.ROOT.add(p);
    TICK.push((t,dt)=>{for(let i=0;i<N;i++){const b=B[i];b[1]-=b[3]*dt;if(b[1]<SEA){b[1]=9;b[0]=rnd(-16,16);b[2]=rnd(-20,10);}pos[i*3]=b[0]+Math.sin(t*.8+b[4])*1.2;pos[i*3+1]=b[1];pos[i*3+2]=b[2]+Math.cos(t*.6+b[4])*.6;}g.attributes.position.needsUpdate=true;});}
  const ringM=()=>new THREE.MeshBasicMaterial({color:'#c8faff',transparent:true,opacity:0,depthWrite:false}),rings=[];for(let i=0;i<10;i++){const m=new THREE.Mesh(new THREE.RingGeometry(.86,1,24).rotateX(-Math.PI/2),ringM());m.renderOrder=6;m.visible=false;GS.ROOT.add(m);rings.push({m,t:9});}
  const ring=(x,z,big)=>{const r=rings.find(q=>q.t>2.2)||rings[0];r.t=0;r.big=big||1;r.m.position.set(x,SEA+.05,z);r.m.visible=true;};
  const lakeSpot=()=>{for(let i=0;i<30;i++){const x=rnd(-12,12),z=rnd(-24,1);if(cellH(x,z)<-.01)return[x,z];}return[0,-10];};
  const fishM=new THREE.Mesh(new THREE.PlaneGeometry(.7,.42),new THREE.MeshBasicMaterial({map:TX(fishCanvas(),null,null,{nomip:1}),transparent:true,alphaTest:.4,side:THREE.DoubleSide}));fishM.visible=false;GS.ROOT.add(fishM);
  // the shadow of something enormous circling under the surface: the legendary fish
  const big=(()=>{const c=cv(48,20),g=c.getContext('2d');g.fillStyle='#000';g.beginPath();g.ellipse(22,10,18,7,0,0,7);g.fill();g.beginPath();g.moveTo(38,10);g.lineTo(47,2);g.lineTo(47,18);g.fill();g.beginPath();g.moveTo(18,4);g.lineTo(26,0);g.lineTo(28,5);g.fill();return c;})();
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(6,2.5).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:TX(big,null,null,{smooth:1}),color:'#0a1a30',transparent:true,opacity:.42,depthWrite:false}));shadow.renderOrder=3;GS.ROOT.add(shadow);
  let bigT=8;TICK.push((t,dt)=>{const a=t*.09,x=Math.sin(a)*9,z=-12+Math.cos(a*1.3)*5;shadow.position.set(x,SEA+.02,z);shadow.rotation.y=Math.atan2(Math.cos(a)*9*.09,-Math.sin(a*1.3)*5*1.3*.09)+Math.PI/2;shadow.material.opacity=.32+Math.sin(t*.4)*.12;
    if((bigT-=dt)<0){bigT=rnd(14,26);ring(x,z,3.2);ring(x+.6,z+.3,2.2);AudioSys.sfx('water');}});
  let rT=1,jT=3,jump=null;
  TICK.push((t,dt)=>{if((rT-=dt)<0){rT=rnd(.5,1.6);const [x,z]=lakeSpot();ring(x,z);}
    if(!jump&&(jT-=dt)<0){const [x,z]=lakeSpot();jump={x,z,t:0,d:RR()<.5?-1:1};ring(x,z,1.4);}
    if(jump){jump.t+=dt;const k=jump.t/.9;if(k>=1){ring(jump.x+jump.d*1.4,jump.z,1.6);jump=null;jT=rnd(2.5,6);fishM.visible=false;}else{fishM.visible=true;fishM.position.set(jump.x+jump.d*1.4*k,SEA+Math.sin(k*Math.PI)*1.3,jump.z);fishM.rotation.set(0,0,jump.d*(.9-k*1.8));fishM.scale.x=jump.d;}}
    for(const r of rings){if(r.t>2.2){r.m.visible=false;continue;}r.t+=dt;const s=(.2+r.t)*r.big;r.m.scale.set(s,1,s*.8);r.m.material.opacity=.55*(1-r.t/2.2);}});
  // ---- ladder up and a save crystal on the south shore ----
  // ladder against the west cliff
  const ez=7.4;let ex=-9;while(ex>-20&&cellH(ex-.2,ez)===0)ex-=.2;Mp.entry=[ex+1.5,ez];Mp.downSpot=Mp.entry;sprites(ladderSpr(),.8,2.6,[{x:ex+.1,z:ez,y:0}],{cast:1});Mp.coll.push({cx:ex+.2,cz:ez,r:.35});
  Mp.inter.push({x:ex+1.2,z:ez,r:1.3,label:'Climb up to floor '+(n-1),act:()=>go('mine:'+(n-1),M2=>M2.downSpot,'down')});
  const scx=-5.6,scz=9.3,saveCr=new THREE.Mesh(new THREE.OctahedronGeometry(.36,0),new THREE.MeshBasicMaterial({color:new THREE.Color(1.2,1.7,2)}));saveCr.position.set(scx,1.1,scz);GS.ROOT.add(saveCr);
  {const b=new THREE.Mesh(new THREE.BoxGeometry(.7,.5,.7),rock);b.position.set(scx,.25,scz);b.castShadow=true;GS.ROOT.add(b);}Mp.coll.push({cx:scx,cz:scz,r:.5});
  Mp.inter.push({x:scx,z:scz-1,r:1.3,label:'Touch the save crystal',act:()=>{HS.hp=HS.mhp;HS.mp=HS.mmp;for(const m of INV.mon){m.hp=m.mhp;m.mp=m.mmp;}saveGame();AudioSys.sfx('heal');hud();toast('A cool light washes over you. HP/MP restored and game saved.');}});
  Mp.lampPos.push([scx,1.2,scz],[PIER.x1,.8,PIER.z0+.2],[POOL.x,1,POOL.z]);
  // ---- animation ----
  Mp.anim=(dt,T)=>{WT.offset.set(T*.012,T*.02);WT2.offset.set(-T*.018,T*.012);FT.offset.y=T*1.4;BW.offset.y=-T*.9;PW.offset.set(Math.sin(T*.5)*.1,T*.05);foam.material.opacity=.7+Math.sin(T*6)*.15;spray.forEach((sp,i)=>{sp.position.y=.3+((T*.6+i*.25)%1)*1.2;sp.material.opacity=.35*(1-((T*.6+i*.25)%1));});PT.offset.y=Math.sin(T*.7)*.02;path.material.opacity=.45+Math.sin(T*1.3)*.12;
    glow.material.opacity=.82+Math.sin(T*.5)*.08;shaftM.opacity=.11+Math.sin(T*.4)*.04;shM.opacity=.36+Math.sin(T*1.1)*.08;mists.forEach((m,i)=>{m.offset.x=T*(i%2?-.004:.006);});
    saveCr.rotation.y+=dt;for(const f of TICK)f(T,dt);};
  Mp.exit=null;INV.mine.deep=Math.max(INV.mine.deep,n);
  setTimeout(()=>toast('An endless lake glows beneath the mountain. It is utterly calm down here.'),900);
  return Mp;}
