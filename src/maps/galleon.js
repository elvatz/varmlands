/* Map 8 + 9 (W8): Drowned Galleon (ported from maps-pack) and its flooded hold.
   'galleon': a sea cave with a half-sunk ship; walk its decks (heights matter: decks join only via the stairs).
   'hold': inside the wreck. Everything is knee-deep in water but can be waded; dark, green glow, bones, and
   the legendary Abyssal Kraken (Lv 50) at the far end guarding the treasure chest. */
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {cv,hex,mulberry,sh} from '../art/chars.js';
import {RP,barrelTex,clothTex,crateTex,crystalTex,grassAtlas,hsh,mushSpr,stoneTile,texFill,waterTex} from '../art/art.js';
import {ell} from '../art/chars.js';
import {setLoad,tick} from '../core/dom.js';
import {TX,scene} from '../core/renderer.js';
import {newMap} from './common.js';
import {DK,GLOW,LAMB,Q,SHC,SS,WH,buildTerrain,clamp,fb,groundCanvas,lerp,lipTex,mistTex,mkSprites,mkTint,motes,rockTex,shaftTex,sm} from './hd2d.js';
import {spawnBoss,spawnWild,wildMonsters} from '../systems/wild.js';
import {INV,QUEST} from '../systems/player.js';
import {AudioSys} from '../systems/audio.js';
import {burst} from '../core/particles.js';
import {say} from '../ui/dialog.js';
import {hud,toast} from '../ui/hud.js';
import {goMap} from './index.js';
import {hero} from '../core/hero.js';

/* ================= THE CAVE AND THE SHIP ================= */
const HALF=12.6,SEA=-4.5,SHELF=1.5,STEP=1.5,X0=-30,X1=30,Z0=-28,Z1=30;
function cellH(x,z){const q=Math.pow(Math.pow(Math.abs(x),4)+Math.pow(Math.abs(Math.min(z,0)),4),.25),rr=q-11.6+(fb(x*.3,z*.3,3)-.5)*2.2,M=1-sm(9,9.45,z);
  const wall=6*SS(rr,0)+(1.5*SS(rr,.9)+3*SS(rr,2.1)+4.5*SS(rr,3.7)+6*SS(rr,5.6))*M,shelf=6*SS(z-9.3-(fb(x*.35,2,7)-.5)*1.6*sm(2,4.5,Math.abs(x+1.5)),0);
  return SEA+Math.max(wall,shelf);}
const hullW=x=>x<-4.4||x>9.8?0:(x<-2?lerp(2.8,3,(x+4.4)/2.4):x>7?3-.5*Math.pow((x-7)/2.8,2):3);
const deckAt=x=>x>3.5?3.3:x>-1.5?1.5:lerp(1.5,.75,(-1.5-x)/2.9);
function walkH(x,z){
  if(x>=1.9&&x<=3.5&&Math.abs(Math.abs(z)-1.75)<=.55)return lerp(1.5,3.3,(x-1.9)/1.6);
  if(x>-4.1&&x<9.45&&Math.abs(z)<hullW(x)-.4)return deckAt(x);
  if(x>=-2.25&&x<=-.75&&z>=2.4&&z<=10.2)return 1.5;
  if(z>8&&Math.abs(cellH(x,z)-SHELF)<.02)return 1.5;
  return null;}
const flat=(x,z,r)=>{const h=cellH(x,z);r=r||.6;return cellH(x+r,z)===h&&cellH(x-r,z)===h&&cellH(x,z+r)===h&&cellH(x,z-r)===h;};
const inShip=(x,z)=>(x>-4.9&&x<10.4&&Math.abs(z)<hullW(clamp(x,-4.4,9.8))+.8)||(x>-12.4&&x<=-4.9&&Math.abs(z-.4)<3.9);
const onSea=(x,z)=>cellH(x,z)===SEA&&!inShip(x,z);

let RR,rnd;const OBST=[],TICK=[],DIM=[],MT=[];const dim=m=>{m.userData.c=[m.color.r,m.color.g,m.color.b];DIM.push(m);return m;};
const tint=mkTint([.5,.86,.88],-5.4,-.05);
const STD=(map,o)=>tint(LAMB(Object.assign({map},o||{})));
const sprites=mkSprites(cellH,tint);
const obst=(x,z,r,y)=>OBST.push([x,z,r,y==null?1.5:y]);
const mulc=(a,b)=>[a[0]*b[0],a[1]*b[1],a[2]*b[2]];
const addM=(geo,mat,x,y,z,rx,ry,rz)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);m.castShadow=true;m.receiveShadow=true;GS.ROOT.add(m);return m;};

function groundTex(){return groundCanvas(['#3f5a50','#486658','#527260','#5e8068','#6c8e72','#7c9c7c'].map(hex),['#3e4048','#4a4c56','#585a64','#686a74','#7a7c84'].map(hex),()=>99,(x,z,pd,n2)=>(fb(x*.22,z*.22,9,2)-.56)*6+(n2-.5)*.6,.0015);}
function sandTex(){const c=cv(64,64),g=c.getContext('2d'),R=RP(g);texFill(g,0,0,64,64,['#a89e7a','#b9b08a','#c8c09a','#d6cfaa','#e2dcba'],5,9,(x,y)=>Math.sin(y*.5+Math.sin(x*.3)*2)*.25);for(let i=0;i<26;i++){const x=hsh(i,1,3)*64,y=hsh(i,2,3)*64;R(x,y,2,1,'#8f8a78');R(x,y-1,2,1,'#f0ead0');}for(let i=0;i<6;i++)R(hsh(i,5,7)*64,hsh(i,6,7)*64,2,2,'#e8b8a8');return c;}
function rotWood(base,moss){const S=48,c=cv(S,S),g=c.getContext('2d'),R=RP(g),P=[sh(base,.55),sh(base,.75),base,sh(base,1.18),sh(base,1.36)];
  for(let b=0;b<6;b++){const x=b*8,k=hsh(b,1,9);R(x,0,8,S,P[1+((k*3)|0)]);R(x,0,1,S,P[0]);if(k>.5)R(x+7,0,1,S,P[4]);
    for(let y=0;y<S;y++){const n=hsh(x>>1,y,b+3);if(n<.1)R(x+1+(hsh(b,y,5)*6|0),y,1,2+(n*30|0),P[0]);else if(n>.93)R(x+2+(hsh(y,b,6)*4|0),y,1,2,P[4]);}
    const j=(hsh(b,7,2)*S)|0;R(x,j,8,1,P[0]);R(x,(j+1)%S,8,1,P[3]);}
  for(let i=0;i<10;i++){const x=hsh(i,1,21)*S,y=hsh(i,2,21)*S;R(x,y,2+(hsh(i,3,21)*3|0),2,'#1c1612');R(x,y+2,2,1,P[3]);}
  for(let i=0;i<moss;i++){const x=hsh(i,1,31)*S|0,y=hsh(i,2,31)*S|0,w=2+(hsh(i,3,31)*5|0);for(const ox of [0,-S]){R(x+ox,y,w,2,'#4f7a48');R(x+ox+1,y-1,w-1,1,'#6f9a58');R(x+ox,y+2,w-1,1,'#35583a');}}
  for(let i=0;i<14;i++){const x=hsh(i,4,41)*S,y=hsh(i,5,41)*S;R(x,y,1,1,'#d8d2bc');if(i%3===0)R(x+1,y,1,1,'#b9b29a');}return c;}

/* ---- the ship (hull, decks, stairs: merged into four meshes) ---- */
function slab(top,side,x0,x1,y0,y1,z0,z1,nobot){
  top.quad([[x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0]],[0,1,0],[[z0/1.5,x0/1.5],[z1/1.5,x0/1.5],[z1/1.5,x1/1.5],[z0/1.5,x1/1.5]],WH);
  const S=(P,N,ua,ub)=>side.quad(P,N,[[y0/1.5,ua/1.5],[y0/1.5,ub/1.5],[y1/1.5,ub/1.5],[y1/1.5,ua/1.5]],SHC);
  S([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],x0,x1);S([[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],[0,0,-1],x1,x0);
  S([[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[1,0,0],z1,z0);S([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[-1,0,0],z0,z1);
  if(!nobot)side.quad([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0],[[z0/1.5,x0/1.5],[z0/1.5,x1/1.5],[z1/1.5,x1/1.5],[z1/1.5,x0/1.5]],DK);}
const boxc=(top,side,x,z,w,d,y0,y1)=>slab(top,side,x-w/2,x+w/2,y0,y1,z-d/2,z+d/2);
const BRK=[[[4.6,5.7],[7.9,8.7],[-3.9,-3.1],[.9,1.6]],[[-.4,.9],[5.8,7],[-3,-2],[8.4,9.2]]];
function yTop(x,s,d){if(s>0&&x>-2.45&&x<-.55)return d+.03;for(const r of BRK[s>0?0:1])if(x>=r[0]&&x<=r[1])return d+.1+.4*hsh(Math.round(x*4),s+3,7);return d+.85-.14*hsh(Math.round(x*2),s+5,3);}
const prof=(w,yg,d)=>[[w,yg],[w+.07,d-.25],[w*.96,-.8],[w*.72,-3.1],[w*.26,-4.6],[0,-4.9]];
function hullCol(x,y){const base=y<-2?[.5,.72,.7]:y<.3?[.58,.8,.68]:y<.9?[.78,.86,.76]:[1,1,1],m=fb(x*.7,y*1.1,31,2);return mulc(base,m>.57?[.62,.95,.62]:m<.37?[.62,.6,.6]:[1,1,1]);}
function deckCol(x,z){const m=fb(x*.6,z*.6,33,2);return m>.57?[.66,.95,.66]:m<.38?[.66,.64,.64]:m<.44?[.85,.82,.8]:[1,1,1];}
function loft(H,K,T,x0,x1,wF,dF,topF,hc){const n=Math.ceil((x1-x0)/.5);for(let i=0;i<n;i++){const xa=lerp(x0,x1,i/n),xb=lerp(x0,x1,(i+1)/n),dA=dF(xa),dB=dF(xb),wa0=wF(xa),wb0=wF(xb);
    for(const s of [-1,1]){const A=prof(wa0,topF(xa,s,dA),dA),B=prof(wb0,topF(xb,s,dB),dB);let cum=0;
      for(let k=0;k<A.length-1;k++){const P=[[xa,A[k+1][1],s*A[k+1][0]],[xb,B[k+1][1],s*B[k+1][0]],[xb,B[k][1],s*B[k][0]],[xa,A[k][1],s*A[k][0]]];const dz=A[k+1][0]-A[k][0],dy=A[k+1][1]-A[k][1],nl=Math.hypot(dz,dy)||1;
        H.quad(P,[0,dz/nl,s*-dy/nl],[[(cum+nl)/1.5,xa/1.5],[(cum+nl)/1.5,xb/1.5],[cum/1.5,xb/1.5],[cum/1.5,xa/1.5]],P.map(p=>hc(p[0],p[1])));cum+=nl;}
      const ya=A[0][1],yb=B[0][1],wa=wa0,wb=wb0;if(Math.max(ya-dA,yb-dB)>.08){T.quad([[xa,dA,s*(wa-.16)],[xb,dB,s*(wb-.16)],[xb,yb,s*(wb-.16)],[xa,ya,s*(wa-.16)]],[0,0,-s],[[0,xa/1.5],[0,xb/1.5],[.6,xb/1.5],[.6,xa/1.5]],[hc(xa,1),hc(xb,1),hc(xb,2),hc(xa,2)]);
        T.quad([[xa,ya,s*(wa-.2)],[xb,yb,s*(wb-.2)],[xb,yb,s*(wb+.06)],[xa,ya,s*(wa+.06)]],[0,1,0],[[0,xa/1.5],[0,xb/1.5],[.2,xb/1.5],[.2,xa/1.5]],WH);}}
    const wa=Math.max(.02,wa0-.16),wb=Math.max(.02,wb0-.16);K.quad([[xa,dA,-wa],[xa,dA,wa],[xb,dB,wb],[xb,dB,-wb]],[0,1,0],[[-wa/1.5,xa/1.5],[wa/1.5,xa/1.5],[wb/1.5,xb/1.5],[-wb/1.5,xb/1.5]],[deckCol(xa,-wa),deckCol(xa,wa),deckCol(xb,wb),deckCol(xb,-wb)]);}}
function capAt(Qm,x,N,w,yg,d,hc){const A=prof(w,yg,d),P=[];for(const p of A)P.push([x,p[1],p[0]]);for(let k=A.length-2;k>=0;k--)P.push([x,A[k][1],-A[k][0]]);Qm.poly(P,N,P.map(p=>[p[1]/1.5,p[2]/1.5]),P.map(p=>hc(p[0],p[1])));}
function buildShip(){const QH=new Q(),QK=new Q(),QT=new Q(),QI=new Q(),hF=x=>deckAt(Math.min(x,3.499));
  loft(QH,QK,QT,-4.4,3.5,hullW,hF,yTop,hullCol);loft(QH,QK,QT,3.5,9.8,hullW,()=>3.3,yTop,hullCol);
  capAt(QH,9.8,[1,0,0],hullW(9.8),3.3+.8,3.3,hullCol);capAt(QI,-4.4,[-1,0,0],hullW(-4.4),deckAt(-4.4)+.3,deckAt(-4.4),()=>[1,1,1]);
  slab(QT,QH,3.5,3.66,1.5,3.3,-1.2,1.2);slab(QT,QH,3.5,3.66,1.5,3.3,2.3,2.86);slab(QT,QH,3.5,3.66,1.5,3.3,-2.86,-2.3);slab(QI,QI,3.44,3.5,1.5,2.8,-.5,.42);slab(QI,QI,3.44,3.5,2.2,2.6,.62,1.02);slab(QI,QI,3.44,3.5,2.1,2.7,-1.05,-.7);
  for(const zs of [1,-1])for(let i=0;i<6;i++){if(zs>0&&i===2)continue;const xa=1.9+i*1.6/6;slab(QK,QT,xa,xa+1.6/6+.02,1.5,1.5+(i+1)*.3-(hsh(i,zs+2,4)<.3?.05:0),zs>0?1.2:-2.3,zs>0?2.3:-1.2,true);}
  for(const z of [-1.1,-.55,.55]){boxc(QT,QT,3.62,z,.14,.14,3.3,3.3+.4+.4*hsh(z*9,1,2));}slab(QT,QT,3.55,3.69,3.96,4.06,-1.2,-.4);
  // the hatch down into the hold (a dark square with splintered boards)
  slab(QI,QI,.2,1.6,1.5,1.53,-.7,.7,true);for(let k=0;k<3;k++)slab(QT,QT,.2,1.6-(k===1?.6:0),1.53,1.56,-.62+k*.5,-.5+k*.5,true);
  for(let zz=2.86;zz<10.2;zz+=.62){if(hsh(zz*10,1,6)<.12&&zz>3.4&&zz<9.4){slab(QK,QT,-2.15,-1.1,1.24,1.36,zz,zz+.5);continue;}const o=hsh(zz*10,2,6)*.14-.07;slab(QK,QT,-2.3+o,-.7+o,1.38,1.5-(hsh(zz*10,3,6)<.25?.04:0),zz,zz+.56);}
  for(const zz of [4.2,6.4,8.6])for(const xx of [-2.2,-.8])boxc(QT,QT,xx,zz,.22,.22,SEA,1.7+.5*hsh(zz*3,xx*3,1));
  for(const x of [-1.4,.8,5.2,7.2])for(const s of [-1,1]){const w=hullW(x);slab(QI,QI,x-.3,x+.3,.35,.85,s>0?w:-w-.09,s>0?w+.09:-w,true);}
  for(let k=0;k<16;k++){const x=rnd(-3.9,9.3),w=hullW(x),d=deckAt(x),y=rnd(.2,d-.5),l=rnd(.5,1.5),s=k%4===3?-1:1;slab(QI,QI,x-l/2,x+l/2,y,y+rnd(.16,.34),s>0?w-.03:-w-.11,s>0?w+.11:-w+.03,true);if(k%2)slab(QH,QH,x+l/2,x+l/2+rnd(.3,.8),y+.02,y+.13,s>0?w+.04:-w-.2,s>0?w+.2:-w-.04);}
  for(let k=0;k<12;k++){const y=rnd(.6,3.6),z=rnd(-2.4,2.4);slab(QI,QI,9.78,9.9,y,y+rnd(.15,.3),z,z+rnd(.4,1),true);}
  for(let k=0;k<22;k++){const z=rnd(-2.7,2.7),y=rnd(-4,deckAt(-4.4)+.2),l=rnd(.4,1.8);slab(QH,QH,-4.4-l,-4.35,y,y+.13,z,z+rnd(.22,.5));}
  for(let k=0;k<5;k++){const z=-2.4+k*1.2;slab(QT,QT,-4.5,-4.3,-4.6,deckAt(-4.4)-.1,z,z+.18);}
  for(const h of [[1.25,-1.45,.5,1.5],[5.5,-.9,.48,3.3],[8.25,1.05,.42,3.3],[-3,1.1,.5,deckAt(-3)]]){const x=h[0],z=h[1],r=h[2],y=h[3];slab(QI,QI,x-r,x+r,y,y+.03,z-r*.65,z+r*.65,true);slab(QI,QI,x-r*.6,x+r*.6,y,y+.03,z-r,z+r,true);
    slab(QT,QT,x-r-.3,x-r*.2,y+.03,y+.07,z+r*.2,z+r*.2+.17,true);slab(QT,QT,x+r*.1,x+r+.25,y+.03,y+.07,z-r*.5,z-r*.5+.17,true);obst(x,z,r,y);}
  const hull=STD(TX(rotWood('#4f4034',16),1,1),{vertexColors:true}),deck=STD(TX(rotWood('#786a58',9),1,1),{vertexColors:true}),trim=STD(TX(rotWood('#3c3028',12),1,1),{vertexColors:true}),inside=tint(LAMB({color:'#14110f',vertexColors:true}));
  QH.mesh(hull,true);QK.mesh(deck,true);QT.mesh(trim,true);QI.mesh(inside,false);
  {const BH=new Q(),BK=new Q(),BT=new Q(),BI=new Q(),bw=x=>3*Math.pow(clamp((x+5.4)/5.4,0,1),.55)+.02,bt=(x,s,d)=>d+(hsh(Math.round(x*3),s+7,5)<.45?.15:.8),bc=(x,y)=>mulc([.56,.8,.7],fb(x*.7,y,37,2)>.5?[.7,1,.7]:[1,1,1]);
    loft(BH,BK,BT,-5.4,0,bw,()=>1.5,bt,bc);capAt(BI,0,[1,0,0],bw(0),1.8,1.5,()=>[1,1,1]);for(let k=0;k<18;k++){const z=rnd(-2.7,2.7),y=rnd(-4.2,1.6),l=rnd(.4,1.6);slab(BH,BH,-.05,l,y,y+.13,z,z+rnd(.22,.5));}
    for(let k=0;k<5;k++){const z=-2.4+k*1.2;slab(BT,BT,-.1,.1,-4.6,1.4,z,z+.18);}slab(BI,BI,-3,-1.8,1.5,1.53,-.6,.5,true);
    const G=new THREE.Group();for(const m of [BH.mesh(hull,true,G),BK.mesh(deck,true,G),BT.mesh(trim,true,G),BI.mesh(inside,false,G)]);G.position.set(-6.5,-1.25,.5);G.rotation.set(.2,.2,.3);GS.ROOT.add(G);}
  const wood=STD(TX(rotWood('#57483a',10),1,3)),dark=tint(LAMB({color:'#2a2c30'})),rust=tint(LAMB({color:'#5a4638'})),brass=tint(LAMB({color:'#6f6a4a'}));
  addM(new THREE.CylinderGeometry(.3,.36,2.6,8),wood,-1.6,2.8,-.2);addM(new THREE.ConeGeometry(.3,.7,5),wood,-1.6,4.4,-.2,.1,0,.2);obst(-1.6,-.2,.5);
  addM(new THREE.CylinderGeometry(.22,.3,11,8),wood,-4.9,1.05,-4.4,Math.PI/2-.32,0,.62);addM(new THREE.CylinderGeometry(.1,.1,4.4,6),wood,-7.2,-.3,-7.4,.2,.7,Math.PI/2);
  addM(new THREE.CylinderGeometry(.2,.3,8.6,8),wood,6.3,7.55,-.25,-.06,0,.05);addM(new THREE.CylinderGeometry(.1,.12,5.6,6),wood,6.1,9.55,-.4,.12,0,Math.PI/2-.14);obst(6.3,0,.45,3.3);
  const sc=clothTex('#8a8674'),sg=sc.getContext('2d');sg.globalCompositeOperation='destination-out';for(let x=0;x<sc.width;x++){const dth=sc.height*(.25+.3*Math.abs(Math.sin(x*.37))+.3*hsh(x>>1,3,9));sg.fillRect(x,sc.height-dth,1,dth);}for(let k=0;k<14;k++)sg.fillRect(hsh(k,1,5)*sc.width,hsh(k,2,5)*sc.height*.6,2+hsh(k,3,5)*5,4+hsh(k,4,5)*12);
  const sail=new THREE.Mesh(new THREE.PlaneGeometry(5,3.6,6,1),tint(LAMB({map:TX(sc),alphaTest:.5,side:THREE.DoubleSide})));sail.position.set(6.1,7.75,-.3);sail.rotation.z=-.14;sail.castShadow=true;GS.ROOT.add(sail);
  for(const s of [-1,1]){const a=new THREE.Vector3(6.2,10,-.35),b=new THREE.Vector3(6.3+1.4*s,4.1,s*hullW(6.3)),m=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,a.distanceTo(b),4),dark);m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());GS.ROOT.add(m);}
  addM(new THREE.BoxGeometry(.18,1,.18),wood,7.6,3.8,0);addM(new THREE.TorusGeometry(.5,.07,5,12,Math.PI*1.25),wood,7.48,4.25,0,0,Math.PI/2);for(let k=0;k<3;k++)addM(new THREE.BoxGeometry(.06,k?1.24:.7,.06),wood,7.48,4.25,0,k*Math.PI/4,0,0);obst(7.6,0,.4,3.3);
  addM(new THREE.BoxGeometry(.9,.5,.6),wood,8.6,3.55,-1.5,0,.3);addM(new THREE.BoxGeometry(.94,.12,.64),brass,8.6,3.86,-1.5,.25,.3);obst(8.6,-1.5,.6,3.3);
  const cannon=(x,z,y,ry,tilt)=>{addM(new THREE.BoxGeometry(.9,.3,.6),wood,x,y+.2,z,0,ry,tilt||0);const c=addM(new THREE.CylinderGeometry(.16,.22,1.3,8),rust,x,y+.5,z,Math.PI/2,0,ry);c.rotation.set(Math.PI/2+(tilt||0),0,ry);obst(x,z,.55,y);};
  cannon(-1.2,-2.2,1.5,0);cannon(.9,-2.2,1.5,0,.25);cannon(5.2,2,3.3,0);
  const barrel=STD(TX(barrelTex(),1,1),{color:'#9a9488'}),crate=STD(TX(crateTex(),1,1),{color:'#9a9488'});
  for(const b of [[2.7,-2.2,1.5,0],[2.6,0,1.5,0],[8.9,1.6,3.3,0],[-3.6,-1.9,deckAt(-3.6),0],[-6.2,10.8,1.5,0],[-3.3,-2,deckAt(-3.3),1]]){addM(new THREE.CylinderGeometry(.3,.3,.8,10),barrel,b[0],b[2]+(b[3]?.3:.4),b[1],b[3]?Math.PI/2:0,b[3]?.5:0,0);obst(b[0],b[1],.4,b[2]);}
  for(const c of [[-.2,-2.2,.7,1.5,.2],[4.4,-2.2,.65,3.3,.1],[-3.6,1.9,.6,deckAt(-3.6),.4],[4.6,11,.75,1.5,.2]]){addM(new THREE.BoxGeometry(c[2],c[2]*.8,c[2]),crate,c[0],c[3]+c[2]*.4,c[1],0,c[4],.06);obst(c[0],c[1],c[2]*.7,c[3]);}
  addM(new THREE.TorusGeometry(.32,.09,5,10),tint(LAMB({color:'#6f6650'})),-1.7,1.6,-1.6,Math.PI/2);
  for(const z of [-1.9,1.9]){addM(new THREE.BoxGeometry(.3,.5,.3),dark,10.05,4.6,z,0,0,z>0?.3:0).castShadow=false;addM(new THREE.ConeGeometry(.28,.25,4),brass,10.05+(z>0?-.08:0),4.98,z,0,.78).castShadow=false;}
  const iv=cv(16,32),g=iv.getContext('2d'),R=RP(g);for(let s=0;s<4;s++){const x=2+s*4,L=10+(hsh(s,1,3)*20|0);for(let y=0;y<L;y++){R(x+((y>>2)&1),y,1,1,'#2c4a34');if(y%3===0)R(x+((y>>2)&1)+(y%2?1:-1),y,2,2,y%2?'#5a8a5a':'#3f6a4c');}}
  const ivy=[],mush=[],tf=[];for(let x=-4;x<9.6;x+=rnd(.5,1.3)){const w=hullW(x),d=deckAt(x);if(RR()<.75)ivy.push({x,z:w+.12,y:yTop(x,1,d)-1.5,s:rnd(.8,1.3)});}
  for(let i=0;i<260;i++){const x=rnd(-4,9.3),z=rnd(-2.5,2.5),y=walkH(x,z);if(y==null||Math.abs(y-deckAt(x))>.01||fb(x*.6,z*.6,33,2)<.55)continue;(RR()<.3?mush:tf).push({x,z,y,s:rnd(.6,1),flip:RR()<.5});}
  sprites(iv,.75,1.5,ivy,{});sprites(mushSpr(),.6,.52,mush,{});const at=grassAtlas(),c0=cv(16,16);c0.getContext('2d').drawImage(at,0,0,16,16,0,0,16,16);sprites(c0,.6,.6,tf,{sway:.05});
  for(const d of [[-5.3,.02,-1.2,.4],[-5.6,.02,1.6,1.2],[-10.6,.02,3.6,-.5],[3,.02,-5.2,.9],[-5.5,.02,5,.2],[-4.9,.02,2.6,-.9],[-6,.02,-3.4,.3]])addM(new THREE.BoxGeometry(1.5,.08,.3),wood,d[0],d[1],d[2],0,d[3],0).castShadow=false;
  addM(new THREE.BoxGeometry(.9,.5,.6),wood,-5,SEA+.3,6,0,.6,.15);addM(new THREE.BoxGeometry(.94,.12,.64),brass,-5,SEA+.6,6,0,.6,.15);addM(new THREE.CylinderGeometry(.3,.3,.8,10),barrel,3.5,SEA+.3,6.4,1.2,.3,0);addM(new THREE.CylinderGeometry(.3,.3,.8,10),barrel,6.8,SEA+.3,5.2,1.3,1.2,0);
  addM(new THREE.TorusGeometry(.7,.12,5,10,Math.PI),rust,-3,SEA+.5,-6,.3,.5,Math.PI);addM(new THREE.BoxGeometry(.16,1.9,.16),rust,-3,SEA+1.2,-6,.3,.5,0);}

/* ---- sea, shafts, fish, cave ---- */
let WT=null,SHAFTM=null;
function buildSea(){WT=TX(waterTex(),14,14);const w=new THREE.Mesh(new THREE.PlaneGeometry(60,60).rotateX(-Math.PI/2),dim(new THREE.MeshBasicMaterial({map:WT,color:'#8ff0e4',transparent:true,opacity:.24,depthWrite:false})));w.renderOrder=2;GS.ROOT.add(w);
  const ct=TX(waterTex(),9,9);MT.push(ct);const c=new THREE.Mesh(new THREE.PlaneGeometry(26,26).rotateX(-Math.PI/2),dim(new THREE.MeshBasicMaterial({map:ct,color:'#bff6ff',transparent:true,opacity:.16,depthWrite:false,blending:THREE.AdditiveBlending})));c.position.set(0,SEA+.08,-1);c.renderOrder=1;GS.ROOT.add(c);
  SHAFTM=new THREE.MeshBasicMaterial({map:shaftTex(.1,.4),color:new THREE.Color(.85,1,.95),transparent:true,opacity:.16,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  for(const s of [[-3,-1,3.4],[2.5,.5,2.6],[6.5,-1.5,2.2],[-7,1,1.8],[0,-6,2.4]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(s[2],26),SHAFTM);m.position.set(s[0]-2.2,6,s[1]);m.rotation.z=-.22;m.renderOrder=5;GS.ROOT.add(m);}
  TICK.push(motes(50,()=>[rnd(-10,10),rnd(-9,8),RR()*20,rnd(.5,1.1)],.2,9,'#b8fff0',.4,.03));
  const fc=cv(10,5),fg=fc.getContext('2d'),R=RP(fg);R(0,1,2,3,'#ffffff');R(2,2,1,1,'#ffffff');R(3,1,5,3,'#ffffff');R(8,2,2,1,'#ffffff');R(7,2,1,1,'#22303a');
  const F=22,fm=new THREE.InstancedMesh(new THREE.PlaneGeometry(.5,.25),new THREE.MeshBasicMaterial({map:TX(fc,null,null,{nomip:1}),transparent:true,alphaTest:.5,side:THREE.DoubleSide}),F),dm=new THREE.Object3D(),col=new THREE.Color(),FS=[];
  for(let i=0;i<F;i++){let cx,cz;do{cx=rnd(-10,10);cz=rnd(-8,8.2);}while(inShip(cx,cz)||(Math.abs(cx+1.5)<1.4&&cz>2));FS.push([cx,cz,rnd(.8,2.2),rnd(-3.4,-.9),RR()*6,rnd(.25,.6)*(RR()<.5?-1:1)]);col.set(['#ffb060','#ffe27a','#9fe8ff','#ff8a8a','#c8ffb0'][i%5]);fm.setColorAt(i,col);}GS.ROOT.add(fm);
  TICK.push(t=>{for(let i=0;i<F;i++){const f=FS[i],a=t*f[5]+f[4];dm.position.set(f[0]+Math.cos(a)*f[2],f[3]+Math.sin(t+f[4])*.15,f[1]+Math.sin(a)*f[2]);dm.rotation.set(0,-a+(f[5]>0?-Math.PI/2:Math.PI/2)+Math.PI/2,0);dm.updateMatrix();fm.setMatrixAt(i,dm.matrix);}fm.instanceMatrix.needsUpdate=true;});}
function buildCave(){const dm=new THREE.Object3D(),rock=STD(TX(stoneTile(5,['#33343e','#474853','#5b5c68','#72737e','#8a8b94']),1,2));
  const up=[],dn=[];for(let i=0;i<900&&up.length<70;i++){const x=rnd(-20,20),z=rnd(-18,14),h=cellH(x,z);if(!flat(x,z,.5)||inShip(x,z))continue;if(h===SEA){if(RR()<.9)continue;up.push([x,h,z,rnd(.5,.9),rnd(4.5,7)]);}else if(h>=SHELF){if(walkH(x,z)!=null&&(Math.abs(x+1.5)<2.2||RR()<.8))continue;up.push([x,h,z,rnd(.25,.6),rnd(.8,2.6)]);if(h===SHELF)obst(x,z,.4);}}
  for(let i=0;i<500&&dn.length<46;i++){const x=rnd(-22,22),z=rnd(-22,2),h=cellH(x,z);if(h<6)continue;dn.push([x,h+rnd(7,11),z,rnd(.4,.9),rnd(2,5)]);}
  for(const [L,flip] of [[up,0],[dn,1]]){const im=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,6).translate(0,.5,0),rock,Math.max(1,L.length));L.forEach((s,i)=>{dm.position.set(s[0],s[1],s[2]);dm.rotation.set(flip?Math.PI:0,rnd(0,6),rnd(-.06,.06));dm.scale.set(s[3],s[4],s[3]);dm.updateMatrix();im.setMatrixAt(i,dm.matrix);});im.castShadow=!flip;im.receiveShadow=true;im.frustumCulled=false;GS.ROOT.add(im);}
  const P=new THREE.IcosahedronGeometry(1,1).attributes.position.array,n=P.length/3,pos=[],uv=[];
  const put=(x,z,s,sy,y)=>{const r=mulberry((x*91+z*57+s*13)|0),ry=r()*6.28,c=Math.cos(ry),sn=Math.sin(ry),y0=y+s*sy*.35;for(let i=0;i<n;i++){let px=P[i*3],py=P[i*3+1],pz=P[i*3+2];const k=1+(fb(px*1.5+py*2+x,pz*1.5-py+z,7,2)-.5)*.7;px*=k*s;py*=k*s*sy;pz*=k*s;if(py<-s*sy*.45)py=-s*sy*.45;const X=px*c+pz*sn,Z=-px*sn+pz*c;pos.push(x+X,y0+py,z+Z);uv.push((X+Z)*.45,py*.45);}};
  for(let i=0;i<90;i++){const x=rnd(-11,11),z=rnd(-10,9);if(!onSea(x,z)||!flat(x,z,.5))continue;put(x,z,rnd(.4,1.3),rnd(.6,1),SEA);}
  for(const c of [[-8.6,11.4,1],[7.6,11.6,1.1],[10.8,10.8,.9],[-11.2,11.8,.8],[2.6,12.1,.6]]){if(walkH(c[0],c[1])==null)continue;put(c[0],c[1],c[2],.8,SHELF);obst(c[0],c[1],c[2]*.8);}
  for(let i=0;i<60;i++){const x=rnd(-24,24),z=rnd(-22,8),h=cellH(x,z);if(h<3||!flat(x,z,.6))continue;put(x,z,rnd(.4,1.4),rnd(.6,1.1),h);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();const m=new THREE.Mesh(g,rock);m.castShadow=true;m.receiveShadow=true;GS.ROOT.add(m);
  const cm=new THREE.MeshBasicMaterial({map:TX(crystalTex(),1,1),color:new THREE.Color(1.2,1.9,2)}),L=[];
  for(let i=0;i<700&&L.length<40;i++){const x=rnd(-20,20),z=rnd(-18,12),h=cellH(x,z);if(!flat(x,z,.4)||inShip(x,z))continue;if(h===SHELF&&(walkH(x,z)==null||Math.abs(x+1.5)<2.5||RR()<.7))continue;if(h===SEA&&RR()<.8)continue;L.push([x,h,z]);if(h===SHELF)obst(x,z,.4);}
  const im=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.3,0),cm,Math.max(1,L.length*2));L.forEach((p,i)=>{for(let k=0;k<2;k++){dm.position.set(p[0]+k*.3,p[1]+.35+k*.1,p[2]+k*.15);dm.rotation.set(rnd(-.3,.3),rnd(0,3),rnd(-.3,.3));dm.scale.set(k?.6:1,k?1.4:2.2,k?.6:1);dm.updateMatrix();im.setMatrixAt(i*2+k,dm.matrix);}});GS.ROOT.add(im);
  const gp=new Float32Array(L.length*3);L.forEach((p,i)=>{gp[i*3]=p[0];gp[i*3+1]=p[1]+.6;gp[i*3+2]=p[2];});const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(gp,3));
  const pts=new THREE.Points(gg,new THREE.PointsMaterial({map:GLOW(),size:3.4,color:'#4fe0ff',transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending}));pts.frustumCulled=false;GS.ROOT.add(pts);
  const kc=cv(16,32),g2=kc.getContext('2d'),R=RP(g2);for(let s=0;s<4;s++){const x=2+s*4,Lh=12+(hsh(s,1,3)*18|0);for(let y=0;y<Lh;y++){const yy=31-y;R(x+((y>>2)&1),yy,1,1,'#1f6a52');if(y%3===0)R(x+((y>>2)&1)+(y%2?1:-1),yy,2,2,y%2?'#4fb07a':'#2f8a64');}}
  const kelp=[];for(let i=0;i<700&&kelp.length<150;i++){const x=rnd(-11,11),z=rnd(-10,9);if(!onSea(x,z)||!flat(x,z,.3))continue;kelp.push({x,z,y:SEA,s:rnd(.8,1.8),flip:RR()<.5});}sprites(kc,.9,1.8,kelp,{sway:.3});
  const at=grassAtlas(),cells=[];for(let i=0;i<8;i++){const c=cv(16,16);c.getContext('2d').drawImage(at,i*16,0,16,16,0,0,16,16);cells.push(c);}
  const tufts=cells.map(()=>[]);for(let i=0;i<900;i++){const x=rnd(-22,22),z=rnd(-18,14),h=cellH(x,z);if(h<SHELF||!flat(x,z,.2)||fb(x*.4,z*.4,9,2)<.52)continue;tufts[RR()*4|0].push({x,z,y:h,s:rnd(.6,1.1),flip:RR()<.5});}tufts.forEach((Tt,i)=>{if(Tt.length)sprites(cells[i],.6,.6,Tt,{sway:.05});});
  const mush=[];for(let i=0;i<120;i++){const x=rnd(-13,13),z=rnd(-13,13),h=cellH(x,z);if(h<SHELF||!flat(x,z,.3))continue;mush.push({x,z,y:h,s:rnd(.7,1.2),flip:RR()<.5});}sprites(mushSpr(),.6,.52,mush,{});}

export async function buildGalleon(){RR=mulberry(20261130);rnd=(a,b)=>a+(b-a)*RR();OBST.length=0;TICK.length=0;DIM.length=0;MT.length=0;
  const Mp=newMap('galleon',{bounds:[-12.5,12.5,-12.5,12.5],cam:[-4,5,-4,6],edgeZ:-60,pitch:32,zone:['Drowned Coast','Drowned Galleon'],indoor:true,layered:true,bg:'wreck',
    monPool:['tidecoil','wraith','sentinel'],monLv:40,lampPos:[],waterD:()=>1});
  const gh=(x,z)=>{const h=walkH(x,z);if(h==null)return -9;const r=.24;for(const [a,b] of [[r,0],[-r,0],[0,r],[0,-r]])if(walkH(x+a,z+b)==null)return -9;return h;};
  Mp.gh=gh;Mp.waterD=()=>1;
  GS.M=Mp;GS.ROOT=Mp.group;scene.add(Mp.group);
  setLoad('Descending into the cave…',.15);await tick();
  buildTerrain({cellH,G:groundTex(),STD,STEP,X0,X1,Z0,Z1,rtop:sandTex(),lip:lipTex(),wall:rockTex()});
  setLoad('Raising the wreck…',.4);await tick();
  buildShip();await tick();buildCave();buildSea();
  for(const o of OBST)Mp.coll.push({cx:o[0],cz:o[1],r:o[2],y:o[3]});
  // the hatch into the hold + a sign of what lies below
  Mp.inter.push({x:.9,z:0,r:1.3,label:'Climb down into the hold',act:()=>goMap('hold',[-10.6,-3.4],'down')});
  Mp.inter.push({x:-1.1,z:6,r:1.6,label:'Look at the pier',act:()=>say('Old Pier',['Black water laps at the rotten planks. The wreck of a great galleon looms in the dark.','A cold voice seems to rise from the hatch on the main deck…','Something huge still lives in the hold.'])});
  // roaming monsters (strong) on the main deck
  const okD=(x,z)=>{const h=walkH(x,z);return h!=null&&Math.abs(h-1.5)<.2;},B=[-1,3,-2.2,2.2];
  for(const [t,x,z] of [['tidecoil',.4,1.6],['wraith',1.9,-1.6],['wraith',-.8,1.1]])spawnWild(Mp,t,x,z,B,{ok:okD,gy:1.5});
  Mp.light=()=>{GS.sun.color.setRGB(.82,1,.95);GS.sun.intensity=1.55;GS.hemi.color.set('#9cc6e0');GS.hemi.groundColor.set('#2a3646');GS.hemi.intensity=.85;};
  Mp.anim=(dt,T)=>{if(WT){WT.offset.x=T*.01;WT.offset.y=Math.sin(T*.4)*.03;}MT.forEach(t=>{t.offset.x=T*.006;t.offset.y=T*.004;});for(const fn of TICK)fn(T);wildMonsters(Mp,dt,T,B);};
  Mp.exit=()=>hero.z>12.2?['ruins',[3.4,-8.2],'left']:null;
  return Mp;}

/* ================= THE HOLD (interior) ================= */
const HX=13,HZ0=-6,HZ1=6;
export async function buildHold(){RR=mulberry(77701);rnd=(a,b)=>a+(b-a)*RR();
  const Mp=newMap('hold',{bounds:[-HX+.9,HX-.9,HZ0+.9,HZ1-.7],cam:[-8.5,8.5,-1.5,1.5],edgeZ:-80,pitch:32,zone:['Drowned Galleon','The Flooded Hold'],indoor:true,bg:'wreck',
    monPool:['wraith','tidecoil'],monLv:46,lampPos:[],waterD:()=>1});
  const HOLES=[[-1.4,2.4,1.3,1.1],[6.6,3,1.1,1.5],[-8,-.3,.8,.7]];   // [cx,cz,rx,rz] deep pits in the floor
  const inHole=(x,z)=>HOLES.some(h=>Math.pow((x-h[0])/h[2],2)+Math.pow((z-h[1])/h[3],2)<1);
  Mp.gh=(x,z)=>inHole(x,z)?-9:0;
  GS.M=Mp;GS.ROOT=Mp.group;scene.add(Mp.group);
  setLoad('Flooding the hold…',.3);await tick();
  const plank=STD(TX(rotWood('#4a3a2c',10),HX,3)),beam=STD(TX(rotWood('#3a2c22',14),1,1)),dark=LAMB({color:'#0a0c10'}),rib=STD(TX(rotWood('#34281e',8),1,1));
  const A=(m,cast)=>{m.castShadow=cast!==false;m.receiveShadow=true;GS.ROOT.add(m);return m;};
  const bx=(w,h,d,mat,x,y,z,ry)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);if(ry)m.rotation.y=ry;return A(m);};
  const col=(x,z,r)=>Mp.coll.push({cx:x,cz:z,r});const rect=(x0,x1,z0,z1)=>Mp.coll.push({x0,x1,z0,z1});
  // floor (planks) with real holes: built from strips so the pits show black water
  {const fl=new THREE.Shape();fl.moveTo(-HX,-HZ0);fl.lineTo(HX,-HZ0);fl.lineTo(HX,-HZ1);fl.lineTo(-HX,-HZ1);fl.lineTo(-HX,-HZ0);
    for(const h of HOLES){const p=new THREE.Path();for(let i=0;i<=20;i++){const a=i/20*Math.PI*2;(i?p.lineTo:p.moveTo).call(p,h[0]+Math.cos(a)*h[2],-(h[1]+Math.sin(a)*h[3]));}fl.holes.push(p);}
    const g=new THREE.ShapeGeometry(fl);g.rotateX(-Math.PI/2);const uv=g.attributes.uv,pp=g.attributes.position;for(let i=0;i<pp.count;i++)uv.setXY(i,pp.getX(i)/26,pp.getZ(i)/12);
    const m=new THREE.Mesh(g,plank);m.position.y=0;A(m,false);
    const pit=new THREE.Mesh(new THREE.PlaneGeometry(2*HX,HZ1-HZ0).rotateX(-Math.PI/2),dark);pit.position.set(0,-3,0);GS.ROOT.add(pit);}
  // knee-deep water over everything (wadeable) + dark water in the pits
  const wt=TX(waterTex(),7,3);const water=new THREE.Mesh(new THREE.PlaneGeometry(2*HX,HZ1-HZ0).rotateX(-Math.PI/2),LAMB({map:wt,transparent:true,opacity:.62,color:'#6fd0c8',emissive:new THREE.Color('#0c4a48'),emissiveIntensity:.8,depthWrite:false}));water.position.set(0,.16,0);water.renderOrder=2;GS.ROOT.add(water);
  // hull wall (north) with ribs, broken planks and gaps that show the black sea
  bx(2*HX,5.4,.5,plank,0,2.7,HZ0-.25);for(let x=-HX+1;x<HX;x+=2.6){bx(.5,5.6,.6,rib,x+rnd(-.15,.15),2.8,HZ0+.1);}
  for(let i=0;i<10;i++){const x=rnd(-HX+1.5,HX-1.5),y=rnd(.8,4.4),w=rnd(.9,1.8);bx(w,.5,.1,dark,x,y,HZ0+.32);bx(w*.8,.12,.5,beam,x+w*.3,y-.35,HZ0+.55,rnd(-.3,.3));}
  bx(.7,5.4,2*(HZ1-HZ0)/2,plank,-HX-.2,2.7,0);bx(.7,5.4,HZ1-HZ0,plank,HX+.2,2.7,0);
  // bulkheads dividing three rooms; each has a doorway near the middle
  for(const bxX of [-4.5,4.5]){bx(.4,5,2.2,beam,bxX,2.5,HZ0+1.1);bx(.4,1.5,2.4,beam,bxX,.75,HZ1-1.2);rect(bxX-.2,bxX+.2,HZ0,HZ0+2.2);rect(bxX-.2,bxX+.2,HZ1-2.4,HZ1);for(let i=0;i<4;i++)bx(.1,rnd(.8,1.5),.3,beam,bxX+(i%2?.25:-.25),rnd(.4,1),rnd(-1.2,1.2),rnd(-.3,.3));}
  rect(-HX-.6,-HX,HZ0,HZ1);rect(HX,HX+.6,HZ0,HZ1);
  // ceiling joists + hanging planks (no solid roof so the camera can see in)
  for(let x=-HX+1.2;x<HX;x+=2.2)bx(.35,.35,2.6,beam,x,5.0,HZ0+1.3).castShadow=false;
  for(let i=0;i<14;i++)bx(.2,rnd(1,2.2),.5,beam,rnd(-HX,HX),4.2,rnd(HZ0+.5,HZ0+2),rnd(-.4,.4));
  // masts piercing the room (blocking): one in each of the first two rooms
  for(const x of [-8.5,-0.6]){const m=new THREE.Mesh(new THREE.CylinderGeometry(.38,.5,3.4,10),beam);m.position.set(x,1.7,HZ0+2.2+(x>-5?1.8:0));A(m);col(m.position.x,m.position.z,.55);}
  // props: barrels, crates, rolled sails, cannons, chests
  const barrelM=[STD(TX(barrelTex(),1,1),{color:'#8a8478'})],crateM=STD(TX(crateTex(),1,1),{color:'#8a8478'});
  const barrel=(x,z,fall)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.34,.31,.85,10),barrelM[0]);m.position.set(x,fall?.34:.42,z);if(fall)m.rotation.set(Math.PI/2,0,rnd(0,3));A(m);col(x,z,fall?.5:.38);};
  const crate=(x,z,s,y)=>{bx(s,s,s,crateM,x,(y||0)+s/2,z,rnd(-.4,.4));if(!y)col(x,z,s*.75);};
  [[-11.4,-4.4],[-10.7,-4.9],[-12,-3.4],[-6.2,-4.7],[-5.5,3.8],[-11.5,4.2]].forEach(([x,z])=>barrel(x,z));barrel(-7.4,2.2,1);barrel(3.2,4.3,1);barrel(10.5,-2.6,1);
  crate(-11.6,2.6,.9);crate(-11.7,2.6,.7,.9);crate(-9.4,4.4,.8);crate(-3.3,-4.8,.8);crate(-3.9,-4.4,.6);crate(7.6,-4.6,.9);crate(11.9,4.4,.8);crate(2.5,-4.9,.7);
  const rust=LAMB({color:'#5a4638'});for(const [x,z,ry] of [[-2.2,-4.6,.3],[1.6,4.9,3.4],[7.4,4.4,2.9]]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.18,.25,1.5,8),rust);c.position.set(x,.45,z);c.rotation.set(Math.PI/2,0,ry);A(c);bx(1,.3,.7,beam,x,.15,z,ry);col(x,z,.7);}
  // a toppled column of crates in the crew room, a table, two hammocks of rotten cloth
  bx(2.4,.12,1.2,beam,1.4,.8,-3.6);for(const [x,z] of [[.4,-4.1],[2.4,-4.1],[.4,-3.1],[2.4,-3.1]])bx(.12,.8,.12,beam,x,.4,z);rect(.1,2.8,-4.3,-2.9);
  for(const z of [-.2,1.2]){const h=new THREE.Mesh(new THREE.PlaneGeometry(2.2,.8,5,1),STD(TX(clothTex('#6a6658')),{side:THREE.DoubleSide,transparent:true,opacity:.9}));h.position.set(-3.2,1.1-z*.1,z+.6);h.rotation.set(-Math.PI/2+.25,0,.1);GS.ROOT.add(h);}
  // treasure room: gold piles + the chest + a big anchor
  const goldC=cv(16,12),gg=goldC.getContext('2d'),GR=RP(gg);for(let i=0;i<40;i++){const x=Math.floor(hsh(i,1,5)*14)+1,y=Math.floor(3+hsh(i,2,5)*8),k=hsh(i,3,5);GR(x,y,2,1,k<.3?'#c8961e':k<.7?'#f6d66a':'#fff0a0');}
  const gold=[];for(let i=0;i<9;i++){const a=i*.7+rnd(0,1),r=1+rnd(0,2.2);gold.push({x:9.5+Math.cos(a)*(2.6+r*.4),z:-.3+Math.sin(a)*1.9,s:rnd(.9,1.5),flip:RR()<.5});}
  gold.push({x:11.8,z:-3.5,s:1.6},{x:12,z:3.4,s:1.4},{x:6.2,z:-3.9,s:1.3});
  const spr=mkSprites(()=>0.12);spr(goldC,.9,.7,gold,{});
  const chest=new THREE.Group();chest.position.set(12,0,-4.6);GS.ROOT.add(chest);{const br=LAMB({color:'#8a7a3a'}),wd=STD(TX(rotWood('#5a3a1e',2),1,1));const a=new THREE.Mesh(new THREE.BoxGeometry(1.5,.7,.9),wd),b=new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,1.5,8,1,false,0,Math.PI),wd),l=new THREE.Mesh(new THREE.BoxGeometry(.2,.3,.1),br);a.position.y=.35;b.rotation.z=Math.PI/2;b.position.y=.7;b.rotation.y=Math.PI/2;l.position.set(0,.65,.46);for(const o of [a,b,l]){o.castShadow=true;chest.add(o);}
    for(const x of [-.55,.55]){const s=new THREE.Mesh(new THREE.BoxGeometry(.1,.9,.95),br);s.position.set(x,.5,0);chest.add(s);}}
  rect(11.1,12.9,-5.2,-4);
  // bones, skeletons, and a captain's journal
  const boneC=cv(16,10),bg=boneC.getContext('2d'),BR=RP(bg);BR(2,6,12,2,'#d8d2bc');BR(4,4,2,2,'#e8e2cc');BR(10,5,3,2,'#e8e2cc');BR(6,2,4,4,'#e8e2cc');BR(7,3,1,1,'#14110f');BR(9,3,1,1,'#14110f');BR(3,8,3,1,'#b9b29a');BR(10,8,3,1,'#b9b29a');
  const bones=[];for(let i=0;i<16;i++)bones.push({x:rnd(-HX+1.5,HX-1.5),z:rnd(HZ0+1,HZ1-1),s:rnd(.7,1.3),flip:RR()<.5});spr(boneC,.7,.45,bones.filter(b=>!inHole(b.x,b.z)),{});
  // ladder + shaft of grey light where the hero came in
  const ladder=new THREE.Group();ladder.position.set(-10.6,0,-5.1);GS.ROOT.add(ladder);for(const x of [-.35,.35]){const r=new THREE.Mesh(new THREE.BoxGeometry(.12,6,.12),beam);r.position.set(x,3,0);ladder.add(r);}for(let y=.4;y<6;y+=.5){const r=new THREE.Mesh(new THREE.BoxGeometry(.7,.08,.1),beam);r.position.set(0,y,0);ladder.add(r);}
  const shaft=new THREE.Mesh(new THREE.PlaneGeometry(3,10),new THREE.MeshBasicMaterial({map:shaftTex(.1,.5),color:new THREE.Color(.7,.95,.9),transparent:true,opacity:.22,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));shaft.position.set(-10.2,4,-4.2);shaft.renderOrder=5;GS.ROOT.add(shaft);
  Mp.inter.push({x:-10.6,z:-3.8,r:1.4,label:'Climb back up to the deck',act:()=>goMap('galleon',[.9,-1.2],'down')});
  Mp.inter.push({x:-8.6,z:3.1,r:1.5,label:'Read the captain’s journal',act:()=>say('Captain’s Journal',['“Day 41. The storm did not break. Something took hold of the keel and pulled.”','“Day 42. The crew fled to the deck. I heard them stop screaming one by one.”','“It guards the gold now. We carried it down ourselves; it never let us leave. Do not wake the Kraken.”'])});
  Mp.inter.push({x:12,z:-3.5,r:1.6,label:'Open the chest',act:()=>chestAct(Mp,chest)});
  // lights: sickly green wisps, a few dim lanterns, cyan crystals
  setLoad('Lighting the dead lanterns…',.7);await tick();
  const lamps=[[-7.2,-4.8],[0.6,-4.9],[8.4,-4.8],[11.6,3]];Mp.lampPos=lamps.map(([x,z])=>[x,1.9,z]);
  const lan=[];for(const [x,z] of lamps){const l=new THREE.Group();l.position.set(x,2.8,z);GS.ROOT.add(l);const chn=new THREE.Mesh(new THREE.BoxGeometry(.04,1.2,.04),dark);chn.position.y=.6;l.add(chn);const body=new THREE.Mesh(new THREE.BoxGeometry(.3,.4,.3),new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,1,.4)}));body.position.y=-.1;l.add(body);lan.push(l);}
  const cm=new THREE.MeshBasicMaterial({map:TX(crystalTex(),1,1),color:new THREE.Color(1.1,1.9,1.6)}),cg=new THREE.OctahedronGeometry(.25,0),cp=[[-12,-5.2],[-5.2,5.3],[3.4,-5.3],[5.8,5.4],[12.2,-1.5],[-1,5.3]],dm=new THREE.Object3D(),ci=new THREE.InstancedMesh(cg,cm,cp.length*2);
  cp.forEach(([x,z],i)=>{for(let k=0;k<2;k++){dm.position.set(x+k*.3,.45+k*.1,z);dm.rotation.set(rnd(-.3,.3),rnd(0,3),rnd(-.3,.3));dm.scale.set(k?.6:1,k?1.4:2.2,k?.6:1);dm.updateMatrix();ci.setMatrixAt(i*2+k,dm.matrix);}});GS.ROOT.add(ci);
  const gp=new Float32Array(cp.length*3);cp.forEach(([x,z],i)=>{gp[i*3]=x;gp[i*3+1]=.9;gp[i*3+2]=z;});const gg2=new THREE.BufferGeometry();gg2.setAttribute('position',new THREE.BufferAttribute(gp,3));const pts=new THREE.Points(gg2,new THREE.PointsMaterial({map:GLOW(),size:3.4,color:'#5affc0',transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));pts.frustumCulled=false;GS.ROOT.add(pts);
  const wisp=motes(46,()=>[rnd(-HX+1,HX-1),rnd(HZ0+.5,HZ1-.5),RR()*20,rnd(.5,1.1)],.3,3.2,'#7affc8',.55,.05);
  // monsters + the Kraken
  const okH=(x,z)=>!inHole(x,z)&&Math.abs(x)<HX-1&&z>HZ0+1&&z<HZ1-1,B=[-HX+1.5,HX-1.5,HZ0+1.2,HZ1-1.2];
  for(const [t,x,z] of [['wraith',-9,1],['tidecoil',-6.4,-3],['wraith',-2,-.6],['tidecoil',1.6,3.4],['wraith',5.6,-1]])spawnWild(Mp,t,x,z,B,{ok:okH});
  const K=(QUEST.story||0)>=3?spawnBoss(Mp,'kraken',8.4,-.6,8.6):null;Mp.kraken=K;   /* the beast only rises after Corwin has told its tale */
  Mp.light=()=>{GS.sun.color.setRGB(.6,.9,.9);GS.sun.intensity=1.1;GS.hemi.color.set('#6a9aa8');GS.hemi.groundColor.set('#1a2630');GS.hemi.intensity=.95;};
  Mp.anim=(dt,T)=>{wt.offset.x=T*.012;wt.offset.y=Math.sin(T*.5)*.04;wisp(T);lan.forEach((l,i)=>{l.rotation.z=Math.sin(T*.9+i*2)*.08;l.rotation.x=Math.cos(T*.7+i)*.05;});
    wildMonsters(Mp,dt,T,B);if(K&&!INV.bosses.kraken){K.m.position.y=Math.sin(T*1.4)*.12;}};
  Mp.exit=()=>null;
  return Mp;}
function chestAct(Mp,chest){if(!INV.bosses.kraken&&!Mp.kraken)return say('Treasure Chest',['The lid is bound with iron and will not budge.','The hold is silent… too silent. The water ripples as if something vast once lay here.','Perhaps someone in Willowmere knows the story of this ship.']);
  if(!INV.bosses.kraken)return say('Treasure Chest',['The lid is bound with iron… and the Abyssal Kraken coils right beside it.','Beat the guardian first.']);
  if(INV.items['Tidebreaker Trident']||QUEST.chest)return say('Treasure Chest',['Only coins and cobwebs remain.']);
  QUEST.chest=true;INV.gold+=5000;INV.items['Tidebreaker Trident']=1;AudioSys.sfx('catch');burst('star',12,1.2,-4.5,12);toast('Received: 5000 G and the Tidebreaker Trident (ATK +34)!');hud();}
