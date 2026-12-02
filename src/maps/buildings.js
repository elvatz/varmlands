/* Timber / stone houses with gabled roofs. */
import {occludeBuilding} from '../core/occlude.js';
import {doorLocked} from '../systems/schedule.js';
import {say} from '../ui/dialog.js';
import {PAINT} from '../core/season.js';
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {ell} from '../art/chars.js';
import {PU,ROOFPAL,RP,barnFacade,facade,gableTex,roofTex,textPlate} from '../art/art.js';
import {COL,STD,TX} from '../core/renderer.js';
import {MAT_BRICK,MAT_STONE,triGeo} from '../core/geom.js';
import {INTS} from './interiors.js';
import {goMap} from './index.js';

/* ================= BANGUNAN ================= */
const ROOFT={};const roofMat=k0=>{const k=k0+(PAINT.on?PAINT.s:1);return ROOFT[k]||(ROOFT[k]=roofTex(k0,7));};
export function buildHouse(M,h,seed){const grp=new THREE.Group();grp.position.set(h.x,h.y||0,h.z);GS.ROOT.add(grp);
  const put=(m,cast)=>{m.castShadow=cast!==false;m.receiveShadow=true;grp.add(m);return m;};
  put(new THREE.Mesh(new THREE.BoxGeometry(h.w+.3,.32,h.d+.3),MAT_STONE)).position.y=.16;
  const frontC=h.barn?barnFacade(h.w,h.h,{door:h.barn.door,win:1}):facade(Object.assign({w:h.w,h:h.h,seed},h.front));
  if(h.plate){const p=textPlate(h.plate,{bg:h.plateBg}),g=frontC.getContext('2d'),s=h.plateS||1.3;g.imageSmoothingEnabled=false;const pw=p.width*s,ph=p.height*s;
    g.drawImage(p,Math.round(frontC.width*(h.plateU!=null?h.plateU/h.w:.5)-pw/2),Math.round(frontC.height-(h.plateY||2.5)*PU-ph/2),Math.round(pw),Math.round(ph));}
  const sideC=h.barn?barnFacade(h.d,h.h,{}):facade(Object.assign({w:h.d,h:h.h,seed:seed+5},h.side));
  const backC=h.barn?sideC:facade(Object.assign({w:h.w,h:h.h,seed:seed+9},h.side,{wins:[],doors:[],posts:h.side.posts?[0,h.w/2,h.w]:undefined}));
  const mf=STD(TX(frontC)),ms=STD(TX(sideC)),mb=STD(TX(backC));
  const walls=put(new THREE.Mesh(new THREE.BoxGeometry(h.w,h.h,h.d),[ms,ms,mb,mb,mf,mb]));walls.position.y=h.h/2+.32;
  const top=h.h+.32,oh=.42,th=.16;
  const gw=h.ridge==='x'?h.d:h.w;const gc=h.barn?barnFacade(gw,h.rh,{win:1}):gableTex(gw,h.rh,Object.assign({seed:seed+2},h.gable));const gm=STD(TX(gc),{side:THREE.DoubleSide});
  const tg=triGeo(gw,h.rh);
  if(h.ridge==='x'){for(const s of [1,-1]){const m=put(new THREE.Mesh(tg,gm));m.position.set(s*(h.w/2+.005),top,0);m.rotation.y=s*Math.PI/2;}}
  else{for(const s of [1,-1]){const m=put(new THREE.Mesh(tg,gm));m.position.set(0,top,s*(h.d/2+.005));if(s<0)m.rotation.y=Math.PI;}}
  const half=(h.ridge==='x'?h.d:h.w)/2,run=half+oh,drop=h.rh*oh/half,rise=h.rh+drop,L=Math.hypot(run,rise),a=Math.atan2(rise,run),len=(h.ridge==='x'?h.w:h.d)+oh*2;
  const rt=roofMat(h.roof),cy=top-drop+rise/2;
  for(const s of [1,-1]){const t=TX(rt,len/2,L/2);if(h.ridge==='z'){t.rotation=Math.PI/2;t.repeat.set(L/2,len/2);}
    const m=put(new THREE.Mesh(new THREE.BoxGeometry(h.ridge==='x'?len:L,th,h.ridge==='x'?L:len),STD(t)));
    if(h.ridge==='x'){m.position.set(0,cy,s*run/2);m.rotation.x=s*a;}else{m.position.set(s*run/2,cy,0);m.rotation.z=-s*a;}}
  const rp=ROOFPAL[h.roof],ridgeM=COL(rp[1]);
  const rc=put(new THREE.Mesh(new THREE.BoxGeometry(h.ridge==='x'?len+.05:.3,.22,h.ridge==='x'?.3:len+.05),ridgeM));rc.position.y=top+h.rh+.06;
  const fin=new THREE.SphereGeometry(.17,8,6),fm=COL('#c89a3a');
  for(const s of [1,-1]){const f=put(new THREE.Mesh(fin,fm));f.position.set(h.ridge==='x'?s*(len/2):0,top+h.rh+.26,h.ridge==='x'?0:s*(len/2));}
  if(h.chim){const c=put(new THREE.Mesh(new THREE.BoxGeometry(.62,1.5,.62),MAT_BRICK));c.position.set(h.chim[0],top+h.rh*.62,h.chim[1]);
    const cap=put(new THREE.Mesh(new THREE.BoxGeometry(.8,.14,.8),MAT_STONE));cap.position.set(h.chim[0],top+h.rh*.62+.78,h.chim[1]);
    M.smokers.push(new THREE.Vector3(h.x+h.chim[0],(h.y||0)+top+h.rh*.62+.9,h.z+h.chim[1]));}
  if(h.tower){const tz=h.d/2-1.4,tb=top+h.rh*.45,th2=4.2,tw=2;
    const bt=TX((()=>{const c=facade({w:tw,h:th2,stone:1,seed:seed+40});const g=c.getContext('2d'),R=RP(g),W=c.width,H=c.height;
      R(W*.25,H*.12,W*.5,H*.34,'#1a1612');ell(g,W*.5,H*.14,W*.25,H*.06,'#1a1612');ell(g,W*.5,H*.3,W*.14,H*.12,'#c89a3a');R(W*.36,H*.36,W*.28,H*.04,'#a87a2a');
      const cx=W/2,cy=H*.66,r=W*.22;for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){const dd=Math.hypot(x,y);if(dd<r)R(cx+x,cy+y,1,1,dd>r-2?'#3a342c':'#f2ecd8');}
      R(cx-1,cy-r*.7,2,r*.7,'#2a2420');R(cx,cy-1,r*.5,2,'#2a2420');return c;})());
    const tw_=put(new THREE.Mesh(new THREE.BoxGeometry(tw,th2,tw),STD(bt)));tw_.position.set(0,tb+th2/2,tz);
    const cone=new THREE.ConeGeometry(tw*.82,2.8,4);cone.rotateY(Math.PI/4);const sp=put(new THREE.Mesh(cone,STD(TX(roofMat('slate'),2,2))));sp.position.set(0,tb+th2+1.4,tz);
    const f=put(new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),fm));f.position.set(0,tb+th2+2.9,tz);
    const cr=put(new THREE.Mesh(new THREE.BoxGeometry(.08,.6,.08),fm));cr.position.set(0,tb+th2+3.3,tz);const cr2=put(new THREE.Mesh(new THREE.BoxGeometry(.36,.08,.08),fm));cr2.position.set(0,tb+th2+3.38,tz);}
  if(h.sign)M.signs.push({x:h.x+(h.signX!=null?h.signX:h.w/2-.3),z:h.z+h.d/2+.55,y:(h.y||0)+2.5,icon:h.sign,s:h.signS||1});
  M.coll.push({x0:h.x-h.w/2-.15,x1:h.x+h.w/2+.15,z0:h.z-h.d/2-.15,z1:h.z+h.d/2+.15});
  occludeBuilding(M,grp);
  if(h.in){const I=INTS[h.in],dx=I.out[1][0],dz=I.out[1][1];M.inter.push({x:dx,z:dz-.3,r:1.25,label:'Enter '+I.name,act:()=>{const L=doorLocked(h.in);if(L){say('Door',[L]);return;}goMap('in:'+h.in,[0,I.d/2-1.3],'up');}});}
  return grp;}
export const FRONT_LOG=(o)=>Object.assign({lower:'logs',lowerH:2.2,mid:2.25,braces:1},o);
