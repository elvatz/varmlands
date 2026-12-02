/* Map 6 (W8): Cliffside Crossing — a rope bridge over a stepped gorge east of Willowmere (ported from maps-pack).
   The bridge is broken: Garrett the bridge guard asks for 100 Oak Wood, then Wendel the carpenter
   rebuilds it in 10 days (QUEST.bridge = {day}). East of the bridge lies the Sunken Ruins. */
import {GARRETT,G_T,inWin,rev} from '../systems/schedule.js';
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {K,NPCK,charSet,hex,mulberry} from '../art/chars.js';
import {glowPoints} from '../systems/nightfx.js';
import {bushTex,cliffTex,crateTex,barrelTex,crystalTex,grassAtlas,lampSpr,mushSpr,oakTex,pineTex,plankTile,signpostSpr,stoneTile,brickTile,waterTex,woodLogsTex} from '../art/art.js';
import {cv} from '../art/chars.js';
import {setLoad,tick} from '../core/dom.js';
import {TX,scene} from '../core/renderer.js';
import {mkChar} from '../core/sprites.js';
import {newMap} from './common.js';
import {GLOW,LAMB,Q,SS,addR,buildTerrain,clamp,fallTex,fb,groundCanvas,lerp,mistTex,mkSprites,motes,rockTex,rockTopTex,sm} from './hd2d.js';
import {plantMarkedTrees} from '../systems/trees.js';
import {INV,QUEST} from '../systems/player.js';
import {AudioSys} from '../systems/audio.js';
import {say} from '../ui/dialog.js';
import {hud,toast} from '../ui/hud.js';
import {hero} from '../core/hero.js';

export const BRIDGE_OAK=100,BRIDGE_DAYS=10;
export const bridgeDone=()=>!!(QUEST.bridge&&GS.day-QUEST.bridge.day>=BRIDGE_DAYS);
export const bridgeLeft=()=>QUEST.bridge?Math.max(0,BRIDGE_DAYS-(GS.day-QUEST.bridge.day)):BRIDGE_DAYS;

/* ---------------- world shape (unchanged from the prototype) ---------------- */
const ZB=1,XA=-4.6,XB=4.6,HALF=12,STEP=1.5,X0=-30,X1=30,Z0=-28,Z1=30;
const chasmC=z=>2.2*Math.sin(z*.2+.3)+.05*z-1.1;
const chasmW=z=>3.3+.8*Math.sin(z*.3+1);
function rimD(x,z){const k=sm(1.6,4.5,Math.abs(z-ZB));return Math.abs(x-chasmC(z))-chasmW(z)+(fb(x*.45,z*.45,3)-.5)*2.2*k;}
function cellH(x,z){const e=-Math.max(rimD(x,z),-15.5-z);
  if(e>0){const n=s=>(fb(x*.5,z*.5,s,2)-.5)*.5;return -7.5*SS(e,0)-3*SS(e,.85+n(21))-4.5*SS(e,1.5+n(22));}
  const r=Math.max(Math.abs(x),-z)+(fb(x*.2,z*.2,11,2)-.5)*3,M=1-sm(9,9.45,z-(fb(x*.3,1,2,2)-.5)*4);
  let h=(1.5*SS(r,15)+1.5*SS(r,18)+3*SS(r,21)+3*SS(r,24.5))*M;
  h=Math.max(h,1.5*SS(x,6.5)*(1-sm(-7.95,-7.5,z)),1.5*(1-sm(-8.95,-8.5,x))*(1-sm(-9.95,-9.5,z)));
  const wb=chasmW(-15.5)+1.8;h=Math.max(h,3*(1-sm(-16.05,-15.6,z))*(1-sm(wb,wb+.45,Math.abs(x-chasmC(-15.5)))));
  return h;}
function rimX(z,side){let x=chasmC(z);for(let i=0;i<300&&cellH(x,z)<-.01;i++)x+=side*.05;return x;}
const PATHS=[[[-36,5],[-13,3.4],[-9,2],[XA,ZB]],[[XB,ZB],[8,.4],[10.4,-2.6],[13,-3.4],[30,-4]]];
function segD(px,pz,a,b){const vx=b[0]-a[0],vz=b[1]-a[1],t=clamp(((px-a[0])*vx+(pz-a[1])*vz)/(vx*vx+vz*vz),0,1);return Math.hypot(px-a[0]-vx*t,pz-a[1]-vz*t);}
function pathD(x,z){let d=99;for(const P of PATHS)for(let i=0;i<P.length-1;i++)d=Math.min(d,segD(x,z,P[i],P[i+1]));return d;}
const deckY=x=>{const t=clamp((x-XA)/(XB-XA),0,1);return .1-.36*Math.sin(Math.PI*t);};
const onBridge=(x,z)=>x>XA-.1&&x<XB+.1&&Math.abs(z-ZB)<.8;
const GAP=[-1.5,1.7];   // the snapped middle of the broken bridge
const flat=(x,z,r)=>{const h=cellH(x,z);r=r||.6;return cellH(x+r,z)===h&&cellH(x-r,z)===h&&cellH(x,z+r)===h&&cellH(x,z-r)===h;};

let RR,rnd;const OBST=[],TICK=[],DIM=[];const dim=m=>{m.userData.c=[m.color.r,m.color.g,m.color.b];DIM.push(m);return m;};
const STD=(map,o)=>LAMB(Object.assign({map},o||{}));
const sprites=mkSprites(cellH);
const add=(geo,mat,x,y,z,rx,ry,rz)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);m.castShadow=true;m.receiveShadow=true;GS.ROOT.add(m);return m;};

function groundTex(){return groundCanvas(['#3a6020','#466e24','#527c2a','#628c30','#749e3a','#88b048'].map(hex),['#6e4a2a','#83583a','#946844','#a87a50','#bc9060'].map(hex),pathD,(x,z,pd,n2)=>pd-1.05+(n2-.5)*.45,.004);}

/* ---------------- plants ---------------- */
function buildPlants(){
  const pines=[[],[],[]];let k=0;
  for(let i=0;i<900;i++){const x=rnd(-29,29),z=rnd(-27,10);const h=cellH(x,z);if(h<1.5||!flat(x,z,.8))continue;if(fb(x*.2,z*.2,4,2)<.36)continue;pines[k++%3].push({x,z,s:rnd(.75,1.15),flip:RR()<.5});}
  for(const p of [[-10.5,-9],[-7.2,-10.8],[9.5,-8.6],[11.4,-10.6],[-11.3,-6.2],[4.2,-10.4],[11.6,-5.4]]){if(cellH(p[0],p[1])>=0&&flat(p[0],p[1],.6)){pines[k++%3].push({x:p[0],z:p[1],s:rnd(.7,.9)});OBST.push([p[0],p[1],.45]);}}
  pines.forEach((P,i)=>{if(P.length)sprites(pineTex(31+i*5,i),4.2,12.6,P,{cast:1,sway:.25,shape:'pine'});});
  const bushes=[[],[]];for(let i=0;i<260;i++){const x=rnd(-20,20),z=rnd(-16,20);if(cellH(x,z)<0||!flat(x,z,.5)||pathD(x,z)<1.6)continue;if(Math.abs(x)<12&&Math.abs(z)<12&&RR()<.72)continue;bushes[i%2].push({x,z,s:rnd(.7,1.3),flip:RR()<.5});}
  for(const side of [-1,1])for(let z=-12;z<14;z+=rnd(1.6,3)){if(Math.abs(z-ZB)<2.4)continue;let x=rimX(z,side)+side*.8;if(cellH(x,z)===0&&pathD(x,z)>1.5)bushes[(z|0)&1].push({x,z,s:rnd(.7,1.1),flip:RR()<.5});}
  bushes.forEach((B,i)=>sprites(bushTex(3+i),1.6,1.05,B,{sway:.04,cast:1}));
  const at=grassAtlas(),cells=[];for(let i=0;i<8;i++){const c=cv(16,16);c.getContext('2d').drawImage(at,i*16,0,16,16,0,0,16,16);cells.push(c);}
  const tufts=cells.map(()=>[]);for(let i=0;i<2600;i++){const x=rnd(-22,22),z=rnd(-18,22);if(cellH(x,z)<0||pathD(x,z)<1.25||!flat(x,z,.2))continue;const t=RR()<.8?(RR()*4|0):4+(RR()*4|0);tufts[t].push({x,z,s:rnd(.7,1.3),flip:RR()<.5});}
  tufts.forEach((Tt,i)=>{if(Tt.length)sprites(cells[i],.6,.6,Tt,{sway:.05});});
  const mush=[];for(let i=0;i<40;i++){const x=rnd(-12,12),z=rnd(-12,12);if(cellH(x,z)!==0||pathD(x,z)<1.4||!flat(x,z,.3))continue;mush.push({x,z,s:rnd(.7,1.1),flip:RR()<.5});}sprites(mushSpr(),.6,.52,mush,{});}

/* ---------------- rocks: far fewer along the gorge rim than in the prototype ---------------- */
function buildRocks(){const P=new THREE.IcosahedronGeometry(1,1).attributes.position.array,n=P.length/3,pos=[],uv=[];
  const put=(x,z,s,sy,solid,y)=>{const r=mulberry((x*91+z*57+s*13)|0),ry=r()*6.28,c=Math.cos(ry),sn=Math.sin(ry),y0=(y!=null?y:cellH(x,z))+s*sy*.35;
    for(let i=0;i<n;i++){let px=P[i*3],py=P[i*3+1],pz=P[i*3+2];const k=1+(fb(px*1.5+py*2+x,pz*1.5-py+z,7,2)-.5)*.7;px*=k*s;py*=k*s*sy;pz*=k*s;if(py<-s*sy*.45)py=-s*sy*.45;const X=px*c+pz*sn,Z=-px*sn+pz*c;pos.push(x+X,y0+py,z+Z);uv.push((X+Z)*.45,py*.45);}
    if(solid)OBST.push([x,z,s*.8]);};
  for(const c of [[-9.6,7.6,1.3],[9.6,6.8,1.4],[-10.8,9.8,.9],[10.4,10.2,1],[2.4,10.6,.9]]){if(cellH(c[0],c[1])!==0)continue;put(c[0],c[1],c[2],rnd(.6,.9),1);const a=RR()*6.28,d=c[2]*rnd(1,1.5);if(cellH(c[0]+Math.cos(a)*d,c[1]+Math.sin(a)*d)===0)put(c[0]+Math.cos(a)*d,c[1]+Math.sin(a)*d,c[2]*rnd(.3,.5),.7);}
  for(const s of [-1,1])put(s<0?XA+.75:XB-.75,ZB+1.6,.66,.8,1),put(s<0?XA+.75:XB-.75,ZB-1.6,.66,.8,1);
  // only a handful of small stones on the rim, well apart
  for(const side of [-1,1])for(let z=-12;z<20;z+=rnd(6,9)){if(Math.abs(z-ZB)<3.5)continue;const x=rimX(z,side),s=rnd(.35,.6);put(x+side*rnd(-.1,.2),z,s,rnd(.6,.8),0,-s*.15);}
  for(let i=0;i<60;i++){const x=rnd(-13,13),z=rnd(-13,13);const h=cellH(x,z);if(h>=-.1||h<-14||!flat(x,z,.3))continue;put(x,z,rnd(.5,1.1),rnd(.6,1));}
  for(let i=0;i<24;i++){const x=rnd(-14,14),z=rnd(-13,15);if(cellH(x,z)!==0||pathD(x,z)<1.3||!flat(x,z,.4))continue;put(x,z,rnd(.14,.3),.7);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  const m=new THREE.Mesh(g,STD(TX(stoneTile(5),1,1)));m.castShadow=true;m.receiveShadow=true;GS.ROOT.add(m);}

/* ---------------- the bridge: whole (repaired) or snapped in the middle ---------------- */
function buildBridge(broken){const dm=new THREE.Object3D(),col=new THREE.Color(),R0=GS.ROOT,G=new THREE.Group();R0.add(G);GS.ROOT=G;
  const wood=STD(TX(plankTile(broken?'#7a5030':'#9a6a3a'),1,1)),dark=LAMB({color:'#4a2e1c'});const np=30,pl=new THREE.InstancedMesh(new THREE.BoxGeometry(.28,.09,1.8),wood,np);let k=0;
  for(let i=0;i<np;i++){const x=lerp(XA+.05,XB-.05,i/(np-1));if(broken&&x>GAP[0]&&x<GAP[1])continue;if(broken&&(i===7||i===23))continue;const y=deckY(x),sl=(deckY(x+.1)-deckY(x-.1))/.2;
    // planks at the snapped ends droop down into the gorge
    let droop=0;if(broken){const e=Math.min(Math.abs(x-GAP[0]),Math.abs(x-GAP[1]));if(e<.7)droop=(.7-e)*.9;}
    dm.position.set(x,y-.045-droop,ZB+rnd(-.04,.04));dm.rotation.set(broken&&droop?rnd(-.3,.3):0,rnd(-.04,.04),Math.atan(sl)+(broken&&droop?(x<0?-.5:.5):0));dm.scale.set(1,1,1);dm.updateMatrix();pl.setMatrixAt(k,dm.matrix);const t=rnd(.78,1.06);col.setRGB(t,t,t);pl.setColorAt(k,col);k++;}
  pl.count=k;pl.castShadow=true;pl.receiveShadow=true;G.add(pl);
  const seg=(a,b,t,mat)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.hypot(dx,dy,dz),m=new THREE.Mesh(new THREE.BoxGeometry(L,t,t),mat);m.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);m.rotation.z=Math.atan2(dy,Math.hypot(dx,dz));m.rotation.y=-Math.atan2(dz,dx);m.castShadow=true;G.add(m);};
  const rope=LAMB({color:'#b89a66'});
  for(const s of [-1,1]){const zz=ZB+s*.86,N=10;for(let i=0;i<N;i++){const xa=lerp(XA-.2,XB+.2,i/N),xb=lerp(XA-.2,XB+.2,(i+1)/N),sag=t=>.95-.14*Math.sin(Math.PI*t);
      const cut=broken&&xb>GAP[0]&&xa<GAP[1];
      if(cut){// snapped rope ends dangling into the gorge
        if(xa<GAP[0]+.1||xa<0)seg([xa,deckY(xa)+sag(i/N),zz],[xa+.2,deckY(xa)-1.6-s*.2,zz+s*.15],.05,rope);
        else seg([xb,deckY(xb)+sag((i+1)/N),zz],[xb-.25,deckY(xb)-1.9,zz-s*.1],.05,rope);}
      else{seg([xa,deckY(xa)-.14,zz-s*.08],[xb,deckY(xb)-.14,zz-s*.08],.11,dark);seg([xa,deckY(xa)+sag(i/N),zz],[xb,deckY(xb)+sag((i+1)/N),zz],.06,rope);}
      const end=i===0,xp=xa,h=end?1.5:sag(i/N)+.06;if(!cut||end){const p=new THREE.Mesh(new THREE.BoxGeometry(end?.2:.1,h+.3,end?.2:.1),end?wood:dark);p.position.set(xp,deckY(xp)+h/2-.15,zz);p.castShadow=true;G.add(p);}}
    const xe=XB+.2,pe=new THREE.Mesh(new THREE.BoxGeometry(.2,1.8,.2),wood);pe.position.set(xe,deckY(xe)+.6,zz);pe.castShadow=true;G.add(pe);}
  GS.ROOT=R0;return G;}
function bridgePosts(){for(const s of [-1,1]){OBST.push([XA-.2,ZB+s*.86,.22]);OBST.push([XB+.2,ZB+s*.86,.22]);}}

/* repair site at the west bridge head: log piles, sawhorse, a rope barrier while the bridge is broken */
function buildSite(){const R0=GS.ROOT,G=new THREE.Group();R0.add(G);GS.ROOT=G;const logs=STD(TX(woodLogsTex(),1,1)),dark=LAMB({color:'#4a2e1c'}),plank=STD(TX(plankTile('#a8743c'),1,1));
  add(new THREE.BoxGeometry(.9,.8,2),logs,-7.4,.4,-1.2);add(new THREE.BoxGeometry(.9,.5,1.4),logs,-7.4,1.05,-1.2);
  for(const sx of [-1,1])for(const sz of [-1,1])add(new THREE.BoxGeometry(.08,.8,.08),dark,-8.9+sx*.5,.4,-1.3+sz*.25);add(new THREE.BoxGeometry(1.3,.1,.5),plank,-8.9,.8,-1.3);add(new THREE.BoxGeometry(.3,.1,1.8),plank,-8.9,.88,-1.3,0,.3,0);
  for(let i=0;i<4;i++)add(new THREE.BoxGeometry(1.8,.08,.3),plank,-6.9+i*.05,.04+i*.08,3.4,0,.1*i,0);
  GS.ROOT=R0;return G;}
function buildBarrier(){const R0=GS.ROOT,G=new THREE.Group();R0.add(G);GS.ROOT=G;const dark=LAMB({color:'#4a2e1c'}),rope=LAMB({color:'#c84a3a'});
  for(const z of [ZB-.7,ZB+.7])add(new THREE.BoxGeometry(.14,1.1,.14),dark,XA-.5,.55,z);add(new THREE.BoxGeometry(.06,.06,1.5),rope,XA-.5,.9,ZB);add(new THREE.BoxGeometry(.05,.05,1.5),rope,XA-.5,.55,ZB);
  GS.ROOT=R0;return G;}

/* ---------------- props ---------------- */
function buildProps(){const stone=STD(TX(stoneTile(5),1,1)),brick=STD(TX(brickTile(),1,1)),crate=STD(TX(crateTex(),1,1)),barrel=STD(TX(barrelTex(),1,1));
  const col=(x,z,h,cap)=>{add(new THREE.BoxGeometry(.7,h,.7),stone,x,h/2,z,0,rnd(-.1,.1));add(new THREE.BoxGeometry(.95,.25,.95),stone,x,.125,z);if(cap)add(new THREE.BoxGeometry(1,.25,1),stone,x,h+.12,z,0,rnd(-.2,.2));OBST.push([x,z,.6]);};
  col(-9.6,-.9,2.6,1);col(-7.8,4.3,1.5,0);col(-5.9,-.9-2,.7,0);
  for(let i=0;i<4;i++){const x=-11.4+i*1,h=[1.2,.9,.6,.3][i];add(new THREE.BoxGeometry(1,h,.6),brick,x,h/2,-3.4);OBST.push([x,-3.4,.55]);}
  for(const e of [[XA-.1,-1],[XB+.1,1]])for(let i=0;i<3;i++)for(let j=-1;j<=1;j++){const x=e[0]+e[1]*(i*.8+.4),z=ZB+j*.8;add(new THREE.BoxGeometry(.76,.1,.76),stone,x,.04+rnd(0,.02),z,0,rnd(-.06,.06)).castShadow=false;}
  const cr=(x,z,s,ry,y)=>{add(new THREE.BoxGeometry(s,s,s),crate,x,(y||0)+s/2,z,0,ry);if(!y)OBST.push([x,z,s*.7]);};cr(-7.2,5.9,.75,.3);cr(-8,5.7,.6,-.2);cr(-7.5,5.85,.45,.7,.68);cr(7.2,2.7,.7,.2);
  for(const b of [[-6.5,6.5],[6.5,3.1],[7.9,3.2]]){add(new THREE.CylinderGeometry(.3,.3,.8,10),barrel,b[0],.4,b[1]);OBST.push([b[0],b[1],.4]);}
  const gx=9.3,gz=1.6;add(new THREE.BoxGeometry(1.1,.4,1.1),stone,gx,.2,gz);add(new THREE.BoxGeometry(.7,1.5,.5),stone,gx,1.1,gz,0,.2,.04);OBST.push([gx,gz,.8]);
  const cry=new THREE.Mesh(new THREE.OctahedronGeometry(.36,0),new THREE.MeshBasicMaterial({map:TX(crystalTex(),1,1),color:new THREE.Color(1.6,1.9,2.2)}));GS.ROOT.add(cry);
  const gs=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW(),color:'#7fd8ff',transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending}));gs.scale.setScalar(2.4);GS.ROOT.add(gs);
  TICK.push(t=>{cry.position.set(gx,2.55+Math.sin(t*1.4)*.12,gz);cry.rotation.y=t*.8;gs.position.copy(cry.position);});
  const lamps=[{x:XA-.75,z:ZB+1.25,y:0},{x:XB+.75,z:ZB-1.25,y:0},{x:-9.6,z:3.6+2,y:0},{x:9.8,z:-1.3,y:0}];sprites(lampSpr(),.5,1.85,lamps,{cast:1});lamps.forEach(l=>OBST.push([l.x,l.z,.2]));
  return lamps;}

/* ---------------- chasm: river, waterfall, mist, crystals, motes ---------------- */
let WT=null,FT=null;const MT=[];
function buildChasm(){WT=TX(waterTex(),10,18);const w=new THREE.Mesh(new THREE.PlaneGeometry(40,72).rotateX(-Math.PI/2),STD(WT,{emissive:new THREE.Color('#0c3a48'),emissiveIntensity:.9,color:'#9fe0e6'}));w.position.set(0,-14.3,1);GS.ROOT.add(w);
  const wz=-15.2,wx=chasmC(-15.5)+.2;FT=TX(fallTex(),1.5,4);
  // the sheet leans forward over the terraces so its foot lands in the river (top on the ledge at z -15.6, foot at z -13.3, y -14.3)
  const fz0=-15.6,fz1=-13.3,fy0=3,fy1=-14.4,fl=Math.hypot(fy0-fy1,fz1-fz0);FT.repeat.set(1.5,4*fl/17.3);
  const f=new THREE.Mesh(new THREE.PlaneGeometry(3,fl),dim(new THREE.MeshBasicMaterial({map:FT,transparent:true,opacity:.92})));f.position.set(wx,(fy0+fy1)/2,(fz0+fz1)/2);f.rotation.x=-Math.atan2(fz1-fz0,fy0-fy1);GS.ROOT.add(f);
  const foam=new THREE.Mesh(new THREE.CircleGeometry(2.1,20).rotateX(-Math.PI/2),dim(new THREE.MeshBasicMaterial({map:GLOW(),color:'#f4fcff',transparent:true,opacity:.85,depthWrite:false})));foam.scale.set(1.3,1,.8);foam.position.set(wx,-14.2,fz1+.3);GS.ROOT.add(foam);
  TICK.push(t=>{foam.material.opacity=.7+Math.sin(t*5)*.15;});
  const sp=dim(new THREE.SpriteMaterial({map:GLOW(),color:'#e6f8ff',transparent:true,opacity:.6,depthWrite:false}));for(let i=0;i<5;i++){const s=new THREE.Sprite(sp);s.scale.set(rnd(3.5,5.5),rnd(2,3),1);s.position.set(wx+rnd(-1.4,1.4),-13.6+rnd(0,1.2),-13.2+rnd(0,1.2));GS.ROOT.add(s);}
  const mt=mistTex();for(const [y,op,c,rp] of [[-12,.5,'#a8dcea',3],[-8.6,.3,'#b6c2f2',2]]){const t=TX(mt,rp,rp*1.6,{smooth:1});const m=new THREE.Mesh(new THREE.PlaneGeometry(40,64).rotateX(-Math.PI/2),dim(new THREE.MeshBasicMaterial({map:t,color:c,transparent:true,opacity:op,depthWrite:false})));m.position.set(0,y,1);m.renderOrder=3;GS.ROOT.add(m);MT.push(t);}
  const cm=new THREE.MeshBasicMaterial({map:TX(crystalTex(),1,1),color:new THREE.Color(1.3,1.9,2)}),cg=new THREE.OctahedronGeometry(.3,0),L=[];
  for(let i=0;i<400&&L.length<34;i++){const x=rnd(-12,12),z=rnd(-13,14),h=cellH(x,z);if(h>=0||h<-14||!flat(x,z,.3))continue;L.push([x,h,z]);}
  const dm=new THREE.Object3D(),im=new THREE.InstancedMesh(cg,cm,Math.max(1,L.length*2));L.forEach((p,i)=>{for(let k=0;k<2;k++){dm.position.set(p[0]+k*.3,p[1]+.35+k*.1,p[2]+k*.15);dm.rotation.set(rnd(-.3,.3),rnd(0,3),rnd(-.3,.3));dm.scale.set(k?.6:1,k?1.4:2.2,k?.6:1);dm.updateMatrix();im.setMatrixAt(i*2+k,dm.matrix);}});GS.ROOT.add(im);
  const gp=new Float32Array(L.length*3);L.forEach((p,i)=>{gp[i*3]=p[0];gp[i*3+1]=p[1]+.6;gp[i*3+2]=p[2];});const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(gp,3));
  const pts=new THREE.Points(gg,new THREE.PointsMaterial({map:GLOW(),size:3.2,color:'#4fd6ff',transparent:true,opacity:.42,depthWrite:false,blending:THREE.AdditiveBlending}));pts.frustumCulled=false;GS.ROOT.add(pts);
  TICK.push(motes(70,()=>{const z=rnd(-13,15);return[chasmC(z)+rnd(-3,3),z,RR()*20,rnd(.5,1.1)];},-14,19,'#8ff0ff',.5,.045));}

/* ---------------- NPCs + quest ---------------- */
function guardTalk(Mp){const N='Garrett — Bridge Guard',oak=INV.items['Oak Wood']||0;
  if(bridgeDone())return say(N,['The bridge is as good as new, thanks to you and Wendel.','East lies the Sunken Ruins. The monsters there are fierce, around level 30. Be ready!']);
  if(QUEST.bridge)return say(N,['Wendel is hard at work. '+bridgeLeft()+(bridgeLeft()===1?' more day':' more days')+' and the bridge will be ready.']);
  QUEST.bridgeSeen=true;
  if(oak>=BRIDGE_OAK)return say(N,['Is that… '+BRIDGE_OAK+' Oak Wood? Splendid!','I’ll send word to Wendel the carpenter right away. He says a job like this takes '+BRIDGE_DAYS+' days.'],()=>{INV.items['Oak Wood']-=BRIDGE_OAK;QUEST.bridge={day:GS.day};AudioSys.sfx('catch');setStage(Mp);hud();toast('Wendel the carpenter has arrived! The bridge will be ready in '+BRIDGE_DAYS+' days.');});
  say(N,['Halt! A storm snapped the rope bridge. Nobody crosses until it’s rebuilt.','Wendel the carpenter says he needs '+BRIDGE_OAK+' Oak Wood for strong new planks. You have '+oak+'.','Oak trees with a red ribbon need a Copper Axe. You’ll find some on the farm, in Ashenwood and right here.'],()=>hud());}
function carpTalk(){say('Wendel — Carpenter',bridgeDone()?['Done! Tested it myself, twice.']:['Fine oak, this. Every plank is going in by hand.','Come back in '+bridgeLeft()+(bridgeLeft()===1?' day':' days')+' and you can walk across.']);}
/* show the right bridge for the current quest stage */
function setStage(Mp){const S=Mp.stage,done=bridgeDone(),work=!!QUEST.bridge&&!done;S.whole.visible=done;S.broken.visible=!done;S.barrier.visible=!done;S.site.visible=work;
  S.carp.m.visible=S.carp.sh.visible=work;
  const tog=(L,on)=>{for(const c of L){const j=Mp.coll.indexOf(c);if(on&&j<0)Mp.coll.push(c);if(!on&&j>=0)Mp.coll.splice(j,1);}};tog(S.siteColl,work);tog(S.barColl,!done);const i=Mp.npcs.indexOf(S.carp);if(work&&i<0)Mp.npcs.push(S.carp);if(!work&&i>=0)Mp.npcs.splice(i,1);Mp.fixed=done;}

export async function buildCliff(){RR=mulberry(20261130);rnd=(a,b)=>a+(b-a)*RR();OBST.length=0;TICK.length=0;DIM.length=0;MT.length=0;
  const Mp=newMap('cliff',{bounds:[-11.95,11.95,-11.7,11.7],cam:[-5,5,-6,7],edgeZ:-40,zone:['Eastern Cliffs','Cliffside Crossing']});
  Mp.gh=(x,z)=>{if(onBridge(x,z)){if(!Mp.fixed&&x>GAP[0]-.15&&x<GAP[1]+.15)return -9;return deckY(x);}
    for(const [a,b] of [[0,0],[.28,0],[-.28,0],[0,.28],[0,-.28]])if(Math.abs(cellH(x+a,z+b))>.02&&!onBridge(x+a,z+b))return -9;return 0;};
  Mp.waterD=(x,z)=>Math.max(0,Math.abs(x-chasmC(z))-chasmW(z))*1.2+4;
  GS.M=Mp;GS.ROOT=Mp.group;scene.add(Mp.group);
  setLoad('Carving the gorge…',.15);await tick();
  buildTerrain({cellH,G:groundTex(),STD,STEP,X0,X1,Z0,Z1,depthCol:y=>{const k=sm(-15,-.5,y);return[lerp(.2,1,k),lerp(.27,1,k),lerp(.56,1,k)];},rtop:rockTopTex(),lip:cliffTex(),wall:rockTex()});
  setLoad('Stringing the rope bridge…',.45);await tick();
  buildRocks();buildPlants();
  const lamps=buildProps();buildChasm();bridgePosts();
  Mp.stage={whole:buildBridge(false),broken:buildBridge(true),site:buildSite(),barrier:buildBarrier(),
    siteColl:[{x0:-7.9,x1:-6.9,z0:-2.3,z1:-.1},{x0:-9.5,x1:-8.3,z0:-1.6,z1:-1}],barColl:[{x0:XA-.65,x1:XA-.35,z0:ZB-.85,z1:ZB+.85}]};
  // marked oak trees (Oak Wood for the bridge)
  plantMarkedTrees(Mp,[['oak',-9.2,-6.4],['oak',-10.6,8.6],['oak',-3.4,9.6],['oak',-10.4,-1.8],['oak',8.4,8.6],['oak',10.4,3.8],['birch',-8.2,10.6]],(x,z)=>cellH(x,z)===0&&flat(x,z,.9)&&pathD(x,z)>1.6&&!OBST.some(o=>Math.hypot(o[0]-x,o[1]-z)<o[2]+1.2));
  for(const o of OBST)Mp.coll.push({cx:o[0],cz:o[1],r:o[2]});
  // NPCs
  setLoad('The guard takes his post…',.8);await tick();
  const guard=mkChar(charSet(NPCK.guard),XA-1.1,ZB-1.5,{kind:'guard',wander:0,face:'right',vid:'garrett',pet:'crab',name:'Garrett — Bridge Guard'});guard.dir='right';guard.act=()=>guardTalk(Mp);Mp.npcs.push(guard);
  guard.when=()=>inWin(G_T.post,20);for(const [r,st] of [[GARRETT.cliff,G_T.outCliff],[rev(GARRETT.cliff),G_T.inCliff]]){const w=mkChar(charSet(NPCK.guard),r[0][0],r[0][1],{kind:'guard',vid:'garrett',pet:'crab',name:'Garrett',lines:[],walk:{route:r,start:st}});Mp.npcs.push(w);}
  NPCK.carpenter=NPCK.carpenter||K({S:'#eab48a',S2:'#c68a62',H:'#9a6230',H2:'#6a3e1a',H3:'#c08848',T:'#4a6a3a',T2:'#344c28',T3:'#6a8a52',noCape:1,beard:1,BC:'#9a6230',BC2:'#6a3e1a',apron:'#a8743c',P:'#5a4a38',P2:'#40342a'});
  const carp=mkChar(charSet(NPCK.carpenter),-8.9,-.4,{kind:'carpenter',wander:0,face:'down',vid:'wendel',name:'Wendel — Carpenter'});carp.act=carpTalk;Mp.stage.carp=carp;
  Mp.lampPos=lamps.map(l=>[l.x,1.5,l.z]);
  glowPoints(Mp);
  setStage(Mp);
  Mp.light=(h,night)=>{const dk=1-night*.5;for(const m of DIM)m.color.setRGB(m.userData.c[0]*dk,m.userData.c[1]*dk,m.userData.c[2]*dk);};
  Mp.anim=(dt,T)=>{if(WT){WT.offset.y=T*.05;WT.offset.x=Math.sin(T*.2)*.02;}if(FT)FT.offset.y=T*.9;MT.forEach((t,i)=>{t.offset.x=T*(i?-.004:.006);t.offset.y=T*.003;});for(const fn of TICK)fn(T);
    if(Mp.fixed!==bridgeDone()||(QUEST.bridge&&!Mp.stage.site.visible&&!bridgeDone()))setStage(Mp);};
  Mp.exit=()=>hero.x<-11.6?['village',[38.6,13],'left']:hero.x>11.6?['ruins',[-11.9,1.9],'right']:null;
  return Mp;}
