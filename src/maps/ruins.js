/* Map 7 (W8): Sunken Ruins — a flooded temple pit with stone walkways (ported from maps-pack).
   Strong monsters (Lv ~30). Secret: light the four great urns in the order of the sun
   (east → south → west → the heart) and a hidden walkway rises to the portal ring,
   the way into the Drowned Galleon. Solved state: QUEST.seal. */
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {cv,hash,hex,mulberry} from '../art/chars.js';
import {RP,bushTex,crystalTex,grassAtlas,hsh,lampSpr,pineTex,roofTex,stoneTile,texFill} from '../art/art.js';
import {setLoad,tick} from '../core/dom.js';
import {TX,scene} from '../core/renderer.js';
import {newMap} from './common.js';
import {DK,GLOW,LAMB,Q,SHC,SS,WH,buildTerrain,fb,groundCanvas,lerp,lipTex,mistTex,mkSprites,mkTint,motes,rockTex,shaftTex,sm} from './hd2d.js';
import {glowPoints} from '../systems/nightfx.js';
import {spawnWild,wildMonsters} from '../systems/wild.js';
import {QUEST} from '../systems/player.js';
import {AudioSys} from '../systems/audio.js';
import {burst} from '../core/particles.js';
import {say} from '../ui/dialog.js';
import {hud,toast} from '../ui/hud.js';
import {goMap} from './index.js';
import {hero} from '../core/hero.js';

/* ---------------- world shape (ruin pit with raised stone walkways) ---------------- */
const HALF=12.6,PIT=10.2,FLOOR=-9,STEP=1.5,X0=-30,X1=30,Z0=-28,Z1=30,DT=.08;
function pitD(x,z){const zz=Math.min(z,0),q=Math.pow(Math.pow(Math.abs(x),4)+Math.pow(Math.abs(zz),4),.25);return PIT-q+(fb(x*.35,z*.35,3)-.5)*1.3;}
function cellH(x,z){const e=pitD(x,z);
  if(e>0){const n=s=>(fb(x*.5,z*.5,s,2)-.5)*.5;return -4.5*SS(e,0)-1.5*SS(e,.75+n(21))-3*SS(e,1.25+n(22));}
  const rr=-e+(fb(x*.12,z*.12,11,2)-.5)*1.6,M=1-sm(8.5,8.95,z-(fb(x*.3,1,2,2)-.5)*3);
  return(1.5*SS(rr,3.3)+1.5*SS(rr,5.2)+3*SS(rr,7.6)+3*SS(rr,10.5))*M;}
const DECKS=[[-11.7,-1.2,.4,3.4],[-1.2,3.6,-1.6,5.2],[3.6,11.7,-4.2,4.2],[.2,2.6,-11.7,-1.6],[6.2,8.6,4.2,9.6]];
const SECRET=[2.5,5.6,-9.3,-7.1];let secretOn=false;
const inDeck=(x,z)=>{for(const d of DECKS)if(x>=d[0]&&x<=d[1]&&z>=d[2]&&z<=d[3])return true;return secretOn&&x>=SECRET[0]&&x<=SECRET[1]&&z>=SECRET[2]&&z<=SECRET[3];};
const walkable=(x,z)=>inDeck(x,z)||Math.abs(cellH(x,z))<.02;
const flat=(x,z,r)=>{const h=cellH(x,z);r=r||.6;return cellH(x+r,z)===h&&cellH(x-r,z)===h&&cellH(x,z+r)===h&&cellH(x,z-r)===h;};
const onFloor=(x,z)=>cellH(x,z)===FLOOR&&!inDeck(x,z);
const URNS=[[-.4,-.8],[2.8,4.4],[-7.5,2.75],[10.9,3.4]],PORTAL=[5.6,-4.6,-8.2];
const ORDER=[3,1,2,0];   // east, south, west, the heart
const PALG=['#4a4c58','#656874','#80838e','#9a9da6','#b4b6bc'],PALD=['#34363f','#474a55','#5b5e6a','#70737e','#868892'];

let RR,rnd;const OBST=[],TICK=[],DIM=[],MT=[];const dim=m=>{m.userData.c=[m.color.r,m.color.g,m.color.b];DIM.push(m);return m;};
const tint=mkTint([.34,.5,.76],-9.6,-.3);
const STD=(map,o)=>tint(LAMB(Object.assign({map},o||{})));
const sprites=mkSprites(cellH,tint);

function groundTex(){return groundCanvas(['#4f6650','#587058','#62785e','#6f8a66','#7e9870','#90a87c'].map(hex),['#56545e','#63616b','#72707a','#84828a','#96949a'].map(hex),()=>99,(x,z,pd,n2)=>(fb(x*.22,z*.22,9,2)-.56)*6+(n2-.5)*.6,.0015);}
function cobTex(){const c=cv(48,48),g=c.getContext('2d'),R=RP(g);texFill(g,0,0,48,48,['#5a5c66','#6c6e78'],3,5);const P=['#8a8c94','#9c9ea6','#aeb0b6','#c2c3c8'];
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){const x=i*12+(j%2)*6,y=j*12,k=hsh(i,j,4),w=10+(hsh(i,j,6)*2|0);for(const ox of [0,-48]){R(x+ox+1,y+1,w,10,P[(k*3)|0]);R(x+ox+1,y+1,w,1,P[3]);R(x+ox+1,y+10,w,1,'#4a4c56');if(k>.7)R(x+ox+4,y+5,3,1,'#5a5c66');if(k<.15)R(x+ox+2,y+7,3,2,'#5f7a5c');}}return c;}

/* ---------------- stone structures (merged meshes) ---------------- */
function slab(top,side,x0,x1,y0,y1,z0,z1,nobot){
  top.quad([[x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0]],[0,1,0],[[x0/2,z0/2],[x0/2,z1/2],[x1/2,z1/2],[x1/2,z0/2]],WH);
  const S=(P,N,ua,ub)=>side.quad(P,N,[[ua/2,y0/1.5],[ub/2,y0/1.5],[ub/2,y1/1.5],[ua/2,y1/1.5]],SHC);
  S([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],x0,x1);S([[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],[0,0,-1],x1,x0);
  S([[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[1,0,0],z1,z0);S([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[-1,0,0],z0,z1);
  if(!nobot)side.quad([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0],[[x0/2,z0/2],[x1/2,z0/2],[x1/2,z1/2],[x0/2,z1/2]],DK);}
const boxc=(top,side,x,z,w,d,y0,y1)=>slab(top,side,x-w/2,x+w/2,y0,y1,z-d/2,z+d/2);
function cyl(side,x,z,r0,r1,y0,y1,n){n=n||8;for(let i=0;i<n;i++){const a0=i/n*6.2832,a1=(i+1)/n*6.2832,am=(a0+a1)/2;
  side.quad([[x+r0*Math.cos(a0),y0,z+r0*Math.sin(a0)],[x+r0*Math.cos(a1),y0,z+r0*Math.sin(a1)],[x+r1*Math.cos(a1),y1,z+r1*Math.sin(a1)],[x+r1*Math.cos(a0),y1,z+r1*Math.sin(a0)]],[Math.cos(am),0,Math.sin(am)],[[i*.5,y0/1.5],[i*.5+.5,y0/1.5],[i*.5+.5,y1/1.5],[i*.5,y1/1.5]],SHC);}}
let QS,QC,QD,QR;
function column(x,z,y0,y1,r,qs,qd){qs=qs||QS;qd=qd||QD;r=r||.5;boxc(qs,qd,x,z,r*3,r*3,y0,y0+.45);boxc(qs,qs,x,z,r*2.5,r*2.5,y0+.45,y0+.8);cyl(qs,x,z,r*1.08,r*.92,y0+.8,y1-.75,8);
  for(let k=1;k<4;k++){const yy=lerp(y0+.8,y1-.75,k/4);cyl(qd,x,z,r*1.12,r*1.12,yy-.07,yy+.07,8);}
  boxc(qs,qs,x,z,r*2.3,r*2.3,y1-.75,y1-.5);boxc(qs,qd,x,z,r*3,r*3,y1-.5,y1-.22);boxc(qs,qs,x,z,r*3.5,r*3.5,y1-.22,y1);
  for(const sx of [-1,1])for(const sz of [-1,1])boxc(qd,qd,x+sx*r*1.5,z+sz*r*1.5,r*.6,r*.6,y1-.62,y1-.3);}
function gable(x,z,w,d,y,h,one){const a=[x-w/2,x+w/2],N1=[0,d/2,h],l=Math.hypot(d/2,h),sl=l/1.2;
  QR.quad([[a[0],y,z+d/2+.25],[a[1],y,z+d/2+.25],[a[1],y+h,z],[a[0],y+h,z]],[0,N1[1]/l,N1[2]/l],[[a[0]/1.6,0],[a[1]/1.6,0],[a[1]/1.6,sl],[a[0]/1.6,sl]],WH);
  if(!one)QR.quad([[a[1],y,z-d/2-.25],[a[0],y,z-d/2-.25],[a[0],y+h,z],[a[1],y+h,z]],[0,N1[1]/l,-N1[2]/l],[[a[1]/1.6,0],[a[0]/1.6,0],[a[0]/1.6,sl],[a[1]/1.6,sl]],WH);
  for(const s of [0,1])QS.poly([[a[s],y,z-d/2],[a[s],y,z+d/2],[a[s],y+h,z]],[s?1:-1,0,0],[[-d/4,y/1.5],[d/4,y/1.5],[0,(y+h)/1.5]],[[.8,.8,.8],[.8,.8,.8],[1,1,1]]);}
function house(x,z,w,d,h,rh,pal,one){const y=FLOOR;slab(QS,QS,x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,true);boxc(QD,QD,x,z,w+.3,d+.3,y,y+.3);
  boxc(QD,QD,x-w*.2,z+d/2+.02,.7,.06,y+.3,y+1.6);for(const wx of [.22,-.42])boxc(QD,QD,x+w*wx*.9+.2,z+d/2+.02,.55,.06,y+h*.5,y+h*.5+.7);
  gable(x,z,w+.5,d,y+h,rh,one);}
let PORTALCRY=null,PORTALGS=null;
function buildStructures(){QS=new Q();QC=new Q();QD=new Q();QR=new Q();
  for(const d of DECKS){slab(QC,QS,d[0],d[1],-.3,DT,d[2],d[3]);slab(QS,QD,d[0]+.22,d[1]-.22,-.95,-.3,d[2]+.22,d[3]-.22);}
  const cols=[];const addCol=(x,z)=>{if(cellH(x,z)>-8.9)return;for(const c of cols)if(Math.hypot(c[0]-x,c[1]-z)<1.8)return;cols.push([x,z]);column(x,z,FLOOR,-.95,.5);};
  for(const d of DECKS){const lx=d[1]-d[0],lz=d[3]-d[2];if(lx>=lz){const n=Math.max(1,Math.round(lx/3.4));for(let i=0;i<=n;i++){const x=lerp(d[0]+.8,d[1]-.8,i/n);addCol(x,d[2]+.7);addCol(x,d[3]-.7);}}
    else{const n=Math.max(1,Math.round(lz/3.4));for(let i=0;i<=n;i++){const z=lerp(d[2]+.8,d[3]-.8,i/n);addCol(d[0]+.7,z);addCol(d[1]-.7,z);}}}
  const posts=[],rails=[];const edge=(ax,az,bx,bz,ox,oz)=>{const L=Math.hypot(bx-ax,bz-az),n=Math.round(L/.95);let prev=null;for(let i=0;i<=n;i++){const t=i/n,x=lerp(ax,bx,t),z=lerp(az,bz,t);
      const open=!walkable(x+ox*.45,z+oz*.45),gone=hash(Math.round(x*7),Math.round(z*7),5)/4294967296<.13;
      // leave the east edge of the north walkway open where the secret walkway will join it
      const sec=ox===1&&x>2&&x<3&&z>SECRET[2]-.1&&z<SECRET[3]+.1;
      if(open&&!gone&&!sec){posts.push([x-ox*.16,z-oz*.16]);if(prev)rails.push([prev[0],prev[1],x-ox*.16,z-oz*.16]);prev=[x-ox*.16,z-oz*.16];}else prev=null;}};
  for(const d of DECKS){edge(d[0],d[3],d[1],d[3],0,1);edge(d[0],d[2],d[1],d[2],0,-1);edge(d[0],d[2],d[0],d[3],-1,0);edge(d[1],d[2],d[1],d[3],1,0);}
  for(const p of posts){boxc(QS,QS,p[0],p[1],.3,.3,DT,DT+.78);boxc(QD,QD,p[0],p[1],.38,.38,DT+.78,DT+.9);}
  for(const r of rails){const x0=Math.min(r[0],r[2])-.08,x1=Math.max(r[0],r[2])+.08,z0=Math.min(r[1],r[3])-.08,z1=Math.max(r[1],r[3])+.08;slab(QS,QS,x0,x1,DT+.55,DT+.72,z0,z1);slab(QD,QD,x0,x1,DT+.12,DT+.22,z0,z1);}
  for(const p of posts)OBST.push([p[0],p[1],.2]);
  slab(QC,QS,-17,-3.4,2.6,3,-9.4,-7.2);slab(QS,QD,-16.8,-3.9,2.1,2.6,-9.2,-7.4);for(const x of [-12.4,-8.6,-4.8]){column(x,-9,cellH(x,-9),2.1,.45);column(x,-7.6,cellH(x,-7.6),2.1,.45);}
  for(let x=-16.6;x<-3.6;x+=.95){if(hash(Math.round(x*9),3,8)/4294967296<.2)continue;boxc(QS,QS,x,-7.35,.28,.28,3,3.75);boxc(QS,QS,x,-9.25,.28,.28,3,3.75);}slab(QS,QS,-16.8,-6.2,3.55,3.7,-7.45,-7.25);slab(QS,QS,-16.8,-4.2,3.55,3.7,-9.35,-9.15);
  house(-6.4,7.4,4,3,3.1,1.7,'slate');house(-2.2,13,3.6,3,2.8,1.6,'slate');house(4.6,14.5,3,2.6,2.6,1.4,'slate',true);house(-7.6,-3.6,3.2,2.8,2.7,1.5,'slate',true);house(2.4,8.4,3,2.6,2.6,1.4,'slate');house(7.6,-7.8,3.4,2.8,2.9,1.5,'slate');
  slab(QS,QS,8.6,11.2,DT,DT+2.3,-3.9,-3.5);slab(QS,QS,10.8,11.2,DT,DT+1.5,-3.5,-1.6);slab(QS,QS,8.6,9,DT,DT+.9,-3.5,-2.4);boxc(QD,QD,9.9,-3.48,1,.1,DT+.9,DT+1.9);OBST.push([9.9,-3.6,1.5],[11,-2.5,.9]);
  for(const u of URNS){boxc(QS,QD,u[0],u[1],1.5,1.5,DT,DT+.35);boxc(QS,QS,u[0],u[1],1.15,1.15,DT+.35,DT+.8);OBST.push([u[0],u[1],.95]);}
  boxc(QC,QD,PORTAL[0],PORTAL[2],5,2.6,FLOOR,FLOOR+.6);boxc(QS,QS,PORTAL[0],PORTAL[2],4,1.8,FLOOR+.6,FLOOR+1.2);
  // the hidden walkway (starts sunk in the pit; rises when the urn seal is solved)
  const sS=new Q(),sC=new Q(),sD=new Q();slab(sC,sS,SECRET[0],SECRET[1],-.3,DT,SECRET[2],SECRET[3]);slab(sS,sD,SECRET[0]+.22,SECRET[1]-.22,-.95,-.3,SECRET[2]+.22,SECRET[3]-.22);
  column(SECRET[1]-.7,SECRET[2]+.7,FLOOR,-.95,.45,sS,sD);column(SECRET[1]-.7,SECRET[3]-.7,FLOOR,-.95,.45,sS,sD);
  for(const z of [SECRET[2]+.16,SECRET[3]-.16])for(let x=SECRET[0]+1;x<=SECRET[1];x+=.95){boxc(sS,sS,x,z,.3,.3,DT,DT+.78);}
  const stone=STD(TX(stoneTile(5,PALG),1,1),{vertexColors:true}),cob=STD(TX(cobTex(),1,1),{vertexColors:true}),dark=STD(TX(stoneTile(8,PALD),1,1),{vertexColors:true});
  QS.mesh(stone,true);QC.mesh(cob,true);QD.mesh(dark,true);QR.mesh(STD(TX(roofTex('slate',7),1,1),{vertexColors:true,side:THREE.DoubleSide}),true);
  const SG=new THREE.Group();GS.ROOT.add(SG);for(const q of [[sS,stone],[sC,cob],[sD,dark]])q[0].mesh(q[1],true,SG);
  const fr=new THREE.Mesh(new THREE.BoxGeometry(2.6,.12,2),STD(TX(roofTex('red',7),1.6,1.3)));fr.position.set(9.6,DT+1,-2.5);fr.rotation.set(.75,.12,.05);fr.castShadow=true;fr.receiveShadow=true;GS.ROOT.add(fr);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(2.9,.5,6,18,Math.PI*1.72),STD(TX(stoneTile(5,PALG),7,1)));ring.position.set(PORTAL[0],PORTAL[1],PORTAL[2]);ring.rotation.z=Math.PI*.64;ring.castShadow=true;ring.receiveShadow=true;GS.ROOT.add(ring);
  PORTALCRY=new THREE.Mesh(new THREE.OctahedronGeometry(.6,0),new THREE.MeshBasicMaterial({map:TX(crystalTex(),1,1),color:new THREE.Color(1.5,1.9,2.2)}));GS.ROOT.add(PORTALCRY);
  PORTALGS=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW(),color:'#7fe0ff',transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));PORTALGS.scale.setScalar(6);GS.ROOT.add(PORTALGS);
  return SG;}

/* ---------------- props: pots, urns (with lightable incense), chains, lamps ---------------- */
function buildProps(){const dm=new THREE.Object3D(),col=new THREE.Color();
  const prof=[[0,0],[.16,0],[.26,.1],[.3,.26],[.25,.42],[.15,.5],[.14,.56],[.19,.6],[.17,.62],[.11,.58]].map(p=>new THREE.Vector2(p[0],p[1]));
  const pots=[];const cluster=(x,z,n,y,r)=>{for(let i=0;i<n;i++){const px=x+rnd(-r,r),pz=z+rnd(-r,r);pots.push([px,y,pz,rnd(.7,1.25),RR()<.1]);}};
  cluster(5.2,-3.4,6,DT,.7);cluster(6.8,3.4,5,DT,.6);cluster(10.6,.6,6,DT,.6);cluster(4.3,2.9,3,DT,.4);cluster(-.5,4.5,3,DT,.4);cluster(3,-1,2,DT,.3);cluster(-6,1,2,DT,.3);
  for(let i=0;i<120&&pots.length<110;i++){const x=rnd(-9,9),z=rnd(-9,17);if(onFloor(x,z)&&flat(x,z,.6))cluster(x,z,2+((RR()*4)|0),FLOOR,.7);}
  const pm=new THREE.InstancedMesh(new THREE.LatheGeometry(prof,10),tint(LAMB({map:TX(stoneTile(3,['#5a4a44','#7a6258','#96796a','#b0907c','#c8a892']),2,1),side:THREE.DoubleSide})),pots.length),PC=['#ffffff','#c9d4e6','#e6d8cc','#aebcd2','#d8c0b0'];
  pots.forEach((p,i)=>{dm.position.set(p[0],p[1]+(p[4]?.2:0),p[2]);dm.rotation.set(p[4]?1.4:0,rnd(0,6),0);dm.scale.setScalar(p[3]);dm.updateMatrix();pm.setMatrixAt(i,dm.matrix);col.set(PC[i%5]);pm.setColorAt(i,col);if(p[1]>-1)OBST.push([p[0],p[2],.26*p[3]]);});pm.castShadow=true;pm.receiveShadow=true;GS.ROOT.add(pm);
  // great urns: each has three incense sticks and its own ember glow (lit = part of the seal puzzle)
  const up=[[0,0],[.3,0],[.42,.12],[.62,.5],[.66,.86],[.52,1.16],[.36,1.26],[.4,1.36],[.34,1.38]].map(p=>new THREE.Vector2(p[0],p[1]));
  const um=new THREE.InstancedMesh(new THREE.LatheGeometry(up,10),tint(LAMB({map:TX(stoneTile(8,['#3a2c34','#55404a','#6e5560','#866c74','#a0868a']),3,2),side:THREE.DoubleSide})),URNS.length);const embers=[];
  URNS.forEach((u,i)=>{dm.position.set(u[0],DT+.8,u[1]);dm.rotation.set(0,i,0);dm.scale.setScalar(1);dm.updateMatrix();um.setMatrixAt(i,dm.matrix);const em=[];
    for(let k=0;k<3;k++){const s=new THREE.Mesh(new THREE.BoxGeometry(.05,.75,.05),LAMB({color:'#7a3a3a'}));s.position.set(u[0]+(k-1)*.12,DT+2.45,u[1]+(k%2)*.1-.05);s.rotation.z=(k-1)*.18;GS.ROOT.add(s);em.push([u[0]+(k-1)*.19,DT+2.84,u[1]+(k%2)*.1-.05]);}
    const ep=new Float32Array(9);em.forEach((e,j)=>{ep[j*3]=e[0];ep[j*3+1]=e[1];ep[j*3+2]=e[2];});const eg=new THREE.BufferGeometry();eg.setAttribute('position',new THREE.BufferAttribute(ep,3));
    const pts=new THREE.Points(eg,new THREE.PointsMaterial({map:GLOW(),size:.7,color:'#ffb060',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));pts.frustumCulled=false;GS.ROOT.add(pts);
    const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW(),color:'#ff9a40',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));halo.scale.setScalar(2.6);halo.position.set(u[0],DT+2.7,u[1]);GS.ROOT.add(halo);
    embers.push({pts,halo});});um.castShadow=true;um.receiveShadow=true;GS.ROOT.add(um);
  const links=[],beads=[];const chain=(a,b,sag)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=Math.round(L/.3);for(let i=0;i<=n;i++){const t=i/n,p=[lerp(a[0],b[0],t),lerp(a[1],b[1],t)-sag*Math.sin(Math.PI*t),lerp(a[2],b[2],t)];links.push([p,[b[0]-a[0],b[1]-a[1]-sag*Math.PI*Math.cos(Math.PI*t),b[2]-a[2]],i]);if(i%9===5)beads.push(p);}};
  chain([-3.6,3.2,-8.2],[-.4,DT+2.1,-.8],1.6);chain([4.5,7.5,-17],[2.8,DT+2.1,4.4],3.2);chain([-17,6.5,7],[-7.5,DT+2.1,2.75],1.6);chain([16.5,6.5,-6],[10.9,DT+2.1,3.4],1.4);
  const lm=new THREE.InstancedMesh(new THREE.BoxGeometry(.11,.11,.3),LAMB({color:'#2e2c34'}),links.length),zv=new THREE.Vector3(0,0,1),dv=new THREE.Vector3();
  links.forEach((l,i)=>{dm.position.set(l[0][0],l[0][1],l[0][2]);dv.set(l[1][0],l[1][1],l[1][2]).normalize();dm.quaternion.setFromUnitVectors(zv,dv);dm.rotateZ(l[2]%2?0:1.5708);dm.scale.set(1,1,1);dm.updateMatrix();lm.setMatrixAt(i,dm.matrix);});lm.castShadow=true;GS.ROOT.add(lm);
  const bm=new THREE.InstancedMesh(new THREE.BoxGeometry(.13,.18,.13),new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,.95,.4)}),beads.length);beads.forEach((b,i)=>{dm.position.set(b[0],b[1]-.26,b[2]);dm.quaternion.identity();dm.updateMatrix();bm.setMatrixAt(i,dm.matrix);});GS.ROOT.add(bm);
  const lamps=[{x:-5.6,z:.75,y:DT},{x:3.3,z:-1.3,y:DT},{x:7.3,z:-3.9,y:DT},{x:8.3,z:6.4,y:DT},{x:.5,z:-7,y:DT},{x:-8.5,z:9.2,y:FLOOR},{x:4.6,z:6.4,y:FLOOR}];sprites(lampSpr(),.5,1.85,lamps,{cast:1});lamps.forEach(l=>{if(l.y>-1)OBST.push([l.x,l.z,.2]);});
  const sm_=STD(TX(stoneTile(5,PALG),2,1));for(const d of [[-3.4,6.4,FLOOR+.45,.4],[5.2,3.2,FLOOR+.45,1.1],[-8.4,2.2,FLOOR+.45,.2],[9.6,-1.2,DT+.42,.7],[-3.2,-6.6,FLOOR+.45,2]]){const m=new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,rnd(1.2,2.2),8),sm_);m.rotation.z=Math.PI/2;m.rotation.y=d[3];m.position.set(d[0],d[2],d[1]);m.castShadow=true;m.receiveShadow=true;GS.ROOT.add(m);if(d[2]>-1)OBST.push([d[0],d[1],.8]);}
  // the seal tablet beside the west walkway
  const tb=new THREE.Mesh(new THREE.BoxGeometry(.9,1.2,.25),STD(TX(stoneTile(8,PALD),1,1)));tb.position.set(-9.4,DT+.6,.75);tb.rotation.y=.1;tb.castShadow=true;GS.ROOT.add(tb);OBST.push([-9.4,.75,.45]);
  return{embers,lamps};}
function buildRocks(){const P=new THREE.IcosahedronGeometry(1,1).attributes.position.array,n=P.length/3,pos=[],uv=[];
  const put=(x,z,s,sy,solid,y)=>{const r=mulberry((x*91+z*57+s*13)|0),ry=r()*6.28,c=Math.cos(ry),sn=Math.sin(ry),y0=(y!=null?y:cellH(x,z))+s*sy*.35;
    for(let i=0;i<n;i++){let px=P[i*3],py=P[i*3+1],pz=P[i*3+2];const k=1+(fb(px*1.5+py*2+x,pz*1.5-py+z,7,2)-.5)*.7;px*=k*s;py*=k*s*sy;pz*=k*s;if(py<-s*sy*.45)py=-s*sy*.45;const X=px*c+pz*sn,Z=-px*sn+pz*c;pos.push(x+X,y0+py,z+Z);uv.push((X+Z)*.45,py*.45);}
    if(solid)OBST.push([x,z,s*.8]);};
  for(let i=0;i<110;i++){const x=rnd(-9.6,9.6),z=rnd(-9.6,20);if(!onFloor(x,z)||!flat(x,z,.5))continue;put(x,z,rnd(.35,1),rnd(.6,.9),0,FLOOR);}
  for(let a=0;a<6.28;a+=rnd(.5,.8)){const q=PIT+rnd(.1,.9),x=Math.cos(a)*q*1.08,z=Math.sin(a)*q*1.08;if(inDeck(x,z)||Math.abs(cellH(x,z))>.02)continue;let near=false;for(const d of DECKS)if(x>d[0]-1.2&&x<d[1]+1.2&&z>d[2]-1.2&&z<d[3]+1.2)near=true;if(near)continue;put(x,z,rnd(.45,.9),rnd(.65,.95),1,0);}
  for(const c of [[5.2,1.4,.5],[-3.4,2.9,.35],[1.3,-5.4,.3],[9.2,2.6,.45],[7.4,8.6,.3]])put(c[0],c[1],c[2],.8,1,DT);
  for(let i=0;i<70;i++){const x=rnd(-22,22),z=rnd(-20,22);const h=cellH(x,z);if(h<0||inDeck(x,z)||!flat(x,z,.6)||(Math.abs(x)<12.6&&Math.abs(z)<12.6&&RR()<.6))continue;put(x,z,rnd(.3,1.2),rnd(.6,1));}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  const m=new THREE.Mesh(g,STD(TX(stoneTile(5,PALG),1,1)));m.castShadow=true;m.receiveShadow=true;GS.ROOT.add(m);}
function buildPlants(){
  const pines=[[],[],[]];let k=0;for(let i=0;i<700;i++){const x=rnd(-29,29),z=rnd(-27,8);const h=cellH(x,z);if(h<3||!flat(x,z,.8))continue;if(fb(x*.2,z*.2,4,2)<.5)continue;pines[k++%3].push({x,z,s:rnd(.75,1.15),flip:RR()<.5});}
  pines.forEach((P,i)=>{if(P.length)sprites(pineTex(31+i*5,i),4.2,12.6,P,{cast:1,sway:.25,shape:'pine'});});
  const bushes=[[],[]];for(let i=0;i<300;i++){const x=rnd(-20,20),z=rnd(-18,20);const h=cellH(x,z);if(inDeck(x,z)||!flat(x,z,.5))continue;if(h===FLOOR){if(RR()<.72)continue;}else if(h<0)continue;else if(RR()<.55)continue;bushes[i%2].push({x,z,y:h,s:rnd(.6,1.15),flip:RR()<.5});}
  for(const b of [[4,-3.7],[11.2,-.6],[-.8,2.4],[6.6,9.2],[1,-10.6],[-9,.8+1.4]])bushes[0].push({x:b[0],z:b[1],y:DT,s:.7});
  bushes.forEach((B,i)=>sprites(bushTex(3+i),1.6,1.05,B,{sway:.04,cast:1}));
  const at=grassAtlas(),cells=[];for(let i=0;i<8;i++){const c=cv(16,16);c.getContext('2d').drawImage(at,i*16,0,16,16,0,0,16,16);cells.push(c);}
  const tufts=cells.map(()=>[]);for(let i=0;i<1800;i++){const x=rnd(-22,22),z=rnd(-18,22);const h=cellH(x,z);if(inDeck(x,z)||!flat(x,z,.2)||(h<0&&h!==FLOOR))continue;if(fb(x*.4,z*.4,9,2)<.5)continue;const t=RR()<.85?(RR()*4|0):4+(RR()*4|0);tufts[t].push({x,z,y:h,s:rnd(.7,1.2),flip:RR()<.5});}
  tufts.forEach((Tt,i)=>{if(Tt.length)sprites(cells[i],.6,.6,Tt,{sway:.05});});
  const iv=cv(16,32),g=iv.getContext('2d'),R=RP(g);for(let s=0;s<4;s++){const x=2+s*4,L=10+(hsh(s,1,3)*20|0);for(let y=0;y<L;y++){R(x+((y>>2)&1),y,1,1,'#2c4a34');if(y%3===0)R(x+((y>>2)&1)+(y%2?1:-1),y,2,2,y%2?'#5a8a5a':'#3f6a4c');}}
  const ivy=[];for(const d of DECKS)for(let x=d[0]+.4;x<d[1]-.3;x+=rnd(.5,1.4)){if(!walkable(x,d[3]+.5)&&RR()<.6)ivy.push({x,z:d[3]+.03,y:-1.45+DT,s:rnd(.8,1.2)});}
  sprites(iv,.75,1.5,ivy,{});}
let SHAFTM=null;
function buildHaze(){const mt=mistTex();for(const [y,op,c,rp] of [[-8.1,.12,'#7fb4cc',2],[-5.6,.06,'#8a9cd6',1.5]]){const t=TX(mt,rp,rp,{smooth:1});const m=new THREE.Mesh(new THREE.PlaneGeometry(24,44).rotateX(-Math.PI/2),dim(new THREE.MeshBasicMaterial({map:t,color:c,transparent:true,opacity:op,depthWrite:false})));m.position.set(0,y,9);m.renderOrder=3;GS.ROOT.add(m);MT.push(t);}
  SHAFTM=new THREE.MeshBasicMaterial({map:shaftTex(.2,.3),color:new THREE.Color(1,.92,.72),transparent:true,opacity:.09,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  for(const s of [[-6,-4,2],[2.5,7.5,1.6],[7.5,-7,2.2],[-3.5,7,1.4]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(s[2],20),SHAFTM);m.position.set(s[0]-3,-1.5,s[1]);m.rotation.z=-.5;m.renderOrder=5;GS.ROOT.add(m);}
  TICK.push(motes(60,()=>[rnd(-9,9),rnd(-9,9),RR()*20,rnd(.5,1.1)],-9,13,'#9fe8ff',.45,.04));}

/* ---------------- the urn seal ---------------- */
function urnAct(Mp,i){if(QUEST.seal)return say('Great Urn',['The incense burns steadily. The seal is already broken.']);
  const S=Mp.seal;if(S.lit.includes(i))return say('Great Urn',['The incense here is already burning.']);
  S.lit.push(i);setEmber(Mp,i,true);AudioSys.sfx('fire');burst('star',URNS[i][0],DT+2.8,URNS[i][1],6);
  if(S.lit[S.lit.length-1]!==ORDER[S.lit.length-1]){S.wrong=1.4;toast('The flames flare… then gutter out. The order must be wrong.');AudioSys.sfx('deny');return;}
  if(S.lit.length===4){QUEST.seal=true;S.rise=0;AudioSys.sfx('whoosh');toast('A deep rumble… stone grinds against stone. A hidden walkway rises toward the portal!');hud();}
  else toast('The incense catches. The air hums faintly. ('+S.lit.length+'/4)');}
function setEmber(Mp,i,on){const e=Mp.seal.embers[i];e.pts.material.opacity=on?.95:0;e.halo.material.opacity=on?.55:0;}

export async function buildRuins(){RR=mulberry(20261130);rnd=(a,b)=>a+(b-a)*RR();OBST.length=0;TICK.length=0;DIM.length=0;MT.length=0;secretOn=false;
  const Mp=newMap('ruins',{bounds:[-12.5,12.5,-12.5,12.5],cam:[-4,4,-5,6],edgeZ:-40,pitch:32,zone:['Eastern Cliffs','Sunken Ruins'],bg:'ruins',
    monPool:['sentinel','tidecoil','wraith'],monLv:30,hemiC:'#c6d4f0',hemiG:'#565a6a'});
  Mp.gh=(x,z)=>{if(inDeck(x,z))return DT;for(const [a,b] of [[.34,0],[-.34,0],[0,.34],[0,-.34]])if(!walkable(x+a,z+b))return -9;return Math.abs(cellH(x,z))<.02?0:-9;};
  Mp.waterD=()=>14;
  GS.M=Mp;GS.ROOT=Mp.group;scene.add(Mp.group);
  setLoad('Sinking the ruins…',.15);await tick();
  buildTerrain({cellH,G:groundTex(),STD,STEP,X0,X1,Z0,Z1,rtop:cobTex(),lip:lipTex(),wall:rockTex()});
  setLoad('Raising the old temple…',.4);await tick();
  const SG=buildStructures();buildRocks();buildPlants();await tick();
  const {embers,lamps}=buildProps();buildHaze();
  for(const o of OBST)Mp.coll.push({cx:o[0],cz:o[1],r:o[2]});
  // the seal
  Mp.seal={lit:[],embers,wrong:0,rise:QUEST.seal?1:-1};
  const openSecret=()=>{secretOn=true;SG.position.y=0;if(!Mp.inter.includes(Mp.portalI))Mp.inter.push(Mp.portalI);};
  Mp.portalI={x:SECRET[1]-.5,z:(SECRET[2]+SECRET[3])/2,r:1.5,label:'Leap into the portal',act:()=>goMap('galleon',[-1.5,11.2],'up')};
  if(QUEST.seal){openSecret();embers.forEach((_,i)=>setEmber(Mp,i,true));}else SG.position.y=-9.6;
  URNS.forEach((u,i)=>Mp.inter.push({x:u[0],z:u[1]+1.2,r:1.6,label:'Light the incense',act:()=>urnAct(Mp,i)}));
  Mp.inter.push({x:-9.4,z:1.5,r:1.4,label:'Read the tablet',act:()=>say('Seal Tablet',['Worn letters cover the stone:','“Wake the four flames as the sun walks the sky: where it rises, where it rules at noon, where it sleeps…','…and last, the heart of the temple. Then the path below shall open.”'])});
  // monsters (strong, ~Lv 30); they only walk on solid stone
  setLoad('Something stirs in the ruins…',.8);await tick();
  const ok=(x,z)=>Mp.gh(x,z)>-1,B=[-12,12,-12,12],R2=mulberry(4242);
  const spot=far=>{for(let i=0;i<400;i++){const x=-11+R2()*22,z=-11+R2()*22;if(!ok(x,z)||!ok(x+.6,z)||!ok(x-.6,z)||!ok(x,z+.6)||!ok(x,z-.6))continue;if(Math.hypot(x+11.9,z-1.9)<far)continue;if(Mp.coll.some(c=>c.r!=null&&Math.hypot(c.cx-x,c.cz-z)<c.r+.6))continue;return[x,z];}return null;};
  for(const [t,when] of [['sentinel'],['sentinel'],['tidecoil'],['tidecoil'],['wraith',h=>h>=19||h<5],['wraith',h=>h>=19||h<5]]){const p=spot(6);if(p)spawnWild(Mp,t,p[0],p[1],B,{ok,when,gy:DT});}
  Mp.lampPos=lamps.map(l=>[l.x,l.y+1.5,l.z]);glowPoints(Mp);
  Mp.light=(h,night)=>{const dk=1-night*.5;for(const m of DIM)m.color.setRGB(m.userData.c[0]*dk,m.userData.c[1]*dk,m.userData.c[2]*dk);if(SHAFTM)SHAFTM.opacity=.09-.06*night;};
  Mp.anim=(dt,T)=>{MT.forEach((t,i)=>{t.offset.x=T*(i?-.004:.006);t.offset.y=T*.003;});for(const fn of TICK)fn(T);
    const S=Mp.seal,open=QUEST.seal;PORTALCRY.position.set(PORTAL[0],PORTAL[1]+Math.sin(T*1.2)*.2,PORTAL[2]);PORTALCRY.rotation.y=T*(open?2.2:.7);PORTALCRY.scale.setScalar(open?2:1.6);PORTALGS.position.copy(PORTALCRY.position);PORTALGS.material.opacity=(open?.8:.45)+.12*Math.sin(T*1.7);PORTALGS.scale.setScalar(open?8+Math.sin(T*3):6);
    if(S.wrong>0&&(S.wrong-=dt)<=0){S.lit.forEach(i=>setEmber(Mp,i,false));S.lit=[];}
    if(S.rise>=0&&S.rise<1){S.rise=Math.min(1,S.rise+dt/3.2);SG.position.y=-9.6*(1-sm(0,1,S.rise))+Math.sin(T*40)*.03*(1-S.rise);if(S.rise>=1)openSecret();}
    wildMonsters(Mp,dt,T,B);};
  Mp.exit=()=>hero.x<-12.3?['cliff',[11.1,-3.6],'left']:null;
  return Mp;}
