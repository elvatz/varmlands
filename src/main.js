import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {HERO,K,NPCK,charSet,cv,ell,hex,mulberry} from './art/chars.js';
import {PU,ROOFPAL,RP,barnFacade,barrelTex,bay,bgClouds,bgForest,bgMountains,brickTile,bushTex,chickenSpr,cliffTex,clothTex,cobbleTile,cowSpr,crateTex,cropSpr,crystalTex,dummySpr,eggSpr,facade,fbm,fireTex,gableTex,grassAtlas,haySpr,hayTex,hsh,itemIcon,lampSpr,mailboxSpr,monSpr,mossPx,mushSpr,oakTex,paintFieldTile,pineTex,plankTile,roofTex,rugTex,sackSpr,shelfTex,signSpr,signpostSpr,stoneTile,stumpTex,texFill,textPlate,toolIcon,vnoise,waterTex,woodLogsTex} from './art/art.js';
import {AudioSys} from './systems/audio.js';
import {Battle,FOODN,MONS,mkMon} from './systems/battle.js';

const $=id=>document.getElementById(id);
const setLoad=(t,p)=>{$('ltxt').textContent=t;$('lbar').style.width=(p*100|0)+'%';};
const tick=()=>new Promise(r=>requestAnimationFrame(()=>r()));
const clampN=(v,a,b)=>v<a?a:v>b?b:v;

/* ================= RENDERER ================= */
const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
let DPR=Math.min(window.devicePixelRatio||1,1);
renderer.setPixelRatio(DPR);renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.96;
renderer.outputColorSpace=THREE.SRGBColorSpace;
$('app').appendChild(renderer.domElement);
const ANI=Math.min(8,renderer.capabilities.getMaxAnisotropy());
function TX(c,rx,ry,o){o=o||{};const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  t.magFilter=o.smooth?THREE.LinearFilter:THREE.NearestFilter;t.minFilter=o.nomip?(o.smooth?THREE.LinearFilter:THREE.NearestFilter):THREE.LinearMipmapLinearFilter;t.generateMipmaps=!o.nomip;t.anisotropy=ANI;
  if(rx!=null){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);}else{t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;}return t;}
const LAMB=o=>{o=Object.assign({},o);delete o.roughness;delete o.metalness;delete o.flatShading;return new THREE.MeshLambertMaterial(o);};
const STD=(map,o)=>LAMB(Object.assign({map},o||{}));
const COL=(c,o)=>LAMB(Object.assign({color:c},o||{}));

const scene=new THREE.Scene();
const FOGC=new THREE.Color('#c9d8de');scene.fog=new THREE.Fog(FOGC,40,130);
const camera=new THREE.PerspectiveCamera(30,innerWidth/innerHeight,.5,600);
const U={time:{value:0}};
let ROOT=scene;   // grup peta yang sedang dibangun

/* ================= UTIL GEOMETRI ================= */
function add(m,cast,recv){m.castShadow=cast!==false;m.receiveShadow=recv!==false;ROOT.add(m);return m;}
function box(w,h,d,mat,x,y,z,o){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);if(o&&o.ry)m.rotation.y=o.ry;return add(m,!(o&&o.nocast));}
function triGeo(w,h){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-w/2,0,0,w/2,0,0,0,h,0],3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,.5,1],2));g.setIndex([0,1,2]);g.computeVertexNormals();return g;}
function plane(w,h,mat,x,y,z,rx,ry){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);m.position.set(x,y,z);if(rx)m.rotation.x=rx;if(ry)m.rotation.y=ry;return add(m,false);}
function segD(px,pz,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz;let t=L?((px-a[0])*dx+(pz-a[1])*dz)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(px-a[0]-dx*t,pz-a[1]-dz*t);}
function pathInfo(P,x,z){let best=9,cob=false;for(const Q of P.paths)for(let i=0;i<Q.p.length-1;i++){const d=segD(x,z,Q.p[i],Q.p[i+1]);const e=d-Q.w;if(e<best)best=e;if(Q.cob&&d<Q.cob)cob=true;}
  for(const pl of P.plazas||[]){const d=Math.hypot(x-pl.x,z-pl.z);if(d-pl.r<best)best=d-pl.r;if(pl.cob&&d<pl.cob)cob=true;}return{d:best,cob};}

let MAT_STONE,MAT_BRICK,MAT_WOOD,MAT_DARKW,MAT_COB,SHADOW_TEX,TILE_C;
function baseMaterials(){MAT_STONE=STD(TX(stoneTile(5),1,1));MAT_BRICK=STD(TX(brickTile(),1,2.4));MAT_WOOD=STD(TX(plankTile('#8a5a32'),1,1));MAT_DARKW=COL('#4a2e1c');MAT_COB=STD(TX(cobbleTile(),1,1));
  const sc=cv(32,16),sg=sc.getContext('2d'),gr=sg.createRadialGradient(16,8,0,16,8,16);gr.addColorStop(0,'rgba(10,14,30,.75)');gr.addColorStop(1,'rgba(10,14,30,0)');sg.setTransform(1,0,0,.5,0,4);sg.fillStyle=gr;sg.fillRect(0,-8,32,32);SHADOW_TEX=TX(sc,null,null,{smooth:1});
  TILE_C=cv(64,64);const tg=TILE_C.getContext('2d');texFill(tg,0,0,64,64,['#3e6a22','#4c7c28','#5a8c2e','#6a9c36','#7cae40'],3,14);const R2=RP(tg);for(let i=0;i<120;i++)R2(hsh(i,1,3)*64,hsh(i,2,3)*64,1,2,'#8cc24e');}
function tile(x0,x1,z0,z1,y){if(x1<=x0||z1<=z0)return;const t=TX(TILE_C,(x1-x0)/4,(z1-z0)/4);plane(x1-x0,z1-z0,STD(t),(x0+x1)/2,y,(z0+z1)/2,-Math.PI/2);}

/* ================= LUKIS TANAH (kanvas besar per peta, 12 px/unit) ================= */
function paintGround(G,P){const W=G.w*G.ppu,H=G.h*G.ppu,c=cv(W,H),g=c.getContext('2d'),im=g.createImageData(W,H),d=im.data;
  const GR=['#3a6020','#466e24','#527c2a','#628c30','#749e3a','#88b048'].map(hex),DI=['#6e4a2a','#83583a','#946844','#a87a50','#bc9060'].map(hex),CO=['#5a5650','#77736a','#8e8a7e','#a6a294','#bebaa8'].map(hex);
  const AO=P.ao||[];let pi={d:9,cob:false};const rowC=new Array((W>>1)+1);
  for(let py=0;py<H;py++){const z=G.z+py/G.ppu;for(let px=0;px<W;px++){const x=G.x+px/G.ppu,i=(py*W+px)*4;
      if(!(py&1)&&!(px&1))rowC[px>>1]=pathInfo(P,x,z);pi=rowC[px>>1];
      const n=fbm(x*.35,z*.35,3),n2=vnoise(x*2.2,z*2.2,8);let col;const edge=pi.d+(n2-.5)*.35;
      if(edge<0){if(pi.cob){const gx=x*2.6,gz=z*2.6+(Math.floor(x*2.6)%2)*.5,cx=Math.floor(gx),cz=Math.floor(gz),fx=gx-cx-.5,fz=gz-cz-.5,r=Math.max(Math.abs(fx),Math.abs(fz));
          if(r>.40)col=CO[0];else{const k=hsh(cx,cz,4);let t=1+k*2.4+(-fx-fz)*1.4;col=CO[Math.max(1,Math.min(4,Math.floor(t+bay(px,py)-.5)))];}}
        else{let t=n*3.2+(n2-.5)*1.2+1;if(hsh(px>>1,py>>1,5)<.025)t+=1.5;col=DI[Math.max(0,Math.min(4,Math.floor(t+bay(px,py)-.5)))];}}
      else{let t=n*4.4+(n2-.5)*1.4+.6+(P.tint?P.tint(x,z):0);if(edge<.35)t-=1.2*(1-edge/.35);const bl=hsh(px,py>>1,2);if(bl<.08)t+=1.2;else if(bl>.94)t-=1;
        col=GR[Math.max(0,Math.min(5,Math.floor(t+bay(px,py)-.5)))];if(hsh(px>>1,py>>1,11)<.004)col=[[244,240,230],[240,170,190],[190,150,230],[250,220,90]][hsh(px,py,3)*4|0];}
      let ao=1;for(const a of AO){const dx=Math.max(a[0]-x,0,x-a[1]),dz=Math.max(a[2]-z,0,z-a[3]);if(dx>.5||dz>.5)continue;const dd=Math.hypot(dx,dz);if(dd<.5&&(!a[5]||a[5](z)))ao=Math.min(ao,.6+.4*dd/.5);}
      if(P.shade)ao*=P.shade(x,z);
      d[i]=col[0]*ao;d[i+1]=col[1]*ao;d[i+2]=col[2]*ao;d[i+3]=255;}}
  g.putImageData(im,0,0);return c;}
function groundPiece(G,mat,x0,x1,z0,z1,y){const g=new THREE.PlaneGeometry(x1-x0,z1-z0);g.rotateX(-Math.PI/2);g.translate((x0+x1)/2,y,(z0+z1)/2);
  const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)-G.x)/G.w,1-(p.getZ(i)-G.z)/G.h);add(new THREE.Mesh(g,mat),false);}

/* ================= BANGUNAN ================= */
const ROOFT={};const roofMat=k=>ROOFT[k]||(ROOFT[k]=roofTex(k,7));
function buildHouse(M,h,seed){const grp=new THREE.Group();grp.position.set(h.x,h.y||0,h.z);ROOT.add(grp);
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
  if(h.in){const I=INTS[h.in],dx=I.out[1][0],dz=I.out[1][1];M.inter.push({x:dx,z:dz-.3,r:1.25,label:'Enter '+I.name,act:()=>goMap('in:'+h.in,[0,I.d/2-1.3],'up')});}
  return grp;}

/* ================= SPRITE BERINSTANS ================= */
function swayPatch(mat,h,amp,key){mat.onBeforeCompile=s=>{s.uniforms.uTime=U.time;
  s.vertexShader='uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  float ph=0.;
  #ifdef USE_INSTANCING
  ph=instanceMatrix[3].x*.37+instanceMatrix[3].z*.23;
  #endif
  float hh=max(position.y/${h.toFixed(2)}-.2,0.);
  transformed.x+=(sin(uTime*1.25+ph)*.7+sin(uTime*2.1+ph*1.7)*.3)*${amp.toFixed(3)}*hh*hh;`);};mat.customProgramCacheKey=()=>'sway'+key;}
function pineGeo(w,h){const pts=[[.5,0],[.62,.04],[.62,.12],[.98,.14],[.78,.6],[.56,.98],[.5,1],[.44,.98],[.22,.6],[.02,.14],[.38,.12],[.38,.04]];
  const pos=[],uv=[],idx=[];pos.push(0,h*.45,0);uv.push(.5,.55);for(const [u,v] of pts){pos.push((u-.5)*w,v*h,0);uv.push(u,v);}
  for(let i=0;i<pts.length;i++)idx.push(0,1+i,1+(i+1)%pts.length);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_,i)=>i%3===2?1:0),3));g.setIndex(idx);return g;}
const TEXCACHE=new Map();
function sprites(canvas,w,h,list,o){o=o||{};let tex=TEXCACHE.get(canvas);if(!tex){tex=TX(canvas);TEXCACHE.set(canvas,tex);}
  let geo;if(o.shape==='pine')geo=pineGeo(w,h);else{geo=new THREE.PlaneGeometry(w,h);geo.translate(0,h/2,0);}
  const mat=new THREE.MeshLambertMaterial({map:tex,alphaTest:.5,side:THREE.DoubleSide});
  if(o.sway)swayPatch(mat,h,o.sway,canvas.width+'x'+canvas.height+o.sway);
  const im=new THREE.InstancedMesh(geo,mat,Math.max(1,list.length));const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),P=new THREE.Vector3();
  list.forEach((it,i)=>{const s=it.s==null?1:it.s;S.set(it.flip?-s:s,s,s);P.set(it.x,it.y||0,it.z);M.compose(P,Q,S);im.setMatrixAt(i,M);});
  if(!list.length){M.makeScale(0,0,0);im.setMatrixAt(0,M);}
  im.instanceMatrix.needsUpdate=true;im.castShadow=!!o.cast;im.receiveShadow=true;
  if(o.cast){const dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:tex,alphaTest:.5,side:THREE.DoubleSide});if(o.sway)swayPatch(dm,h,o.sway,'d'+canvas.width+o.sway);im.customDepthMaterial=dm;}
  im.frustumCulled=false;ROOT.add(im);return im;}

/* ================= KARAKTER & HEWAN ================= */
const CHW=1.12,CHH=1.75;const charGeo=new THREE.PlaneGeometry(CHW,CHH);charGeo.translate(0,CHH/2,0);
function mkChar(set,x,z,o,parent){const frames={};for(const d of ['down','up','left','right'])frames[d]={idle:set[d].idle.map(c=>TX(c,null,null,{nomip:1})),walk:set[d].walk.map(c=>TX(c,null,null,{nomip:1}))};
  const mat=new THREE.MeshLambertMaterial({map:frames.down.idle[0],alphaTest:.5,side:THREE.DoubleSide});
  const m=new THREE.Mesh(charGeo,mat);m.castShadow=true;m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:mat.map,alphaTest:.5,side:THREE.DoubleSide});
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.55),new THREE.MeshBasicMaterial({map:SHADOW_TEX,transparent:true,depthWrite:false,opacity:.55}));sh.rotation.x=-Math.PI/2;
  (parent||ROOT).add(m);(parent||ROOT).add(sh);
  return Object.assign({frames,mat,m,sh,x,z,y:0,dir:'down',moving:false,t:Math.random()*9,home:[x,z],tx:x,tz:z,wait:1+Math.random()*3},o||{});}
function setFrame(c){const set=c.frames[c.dir]||c.frames.down,arr=c.moving?set.walk:set.idle,f=c.moving?Math.floor(c.t*(c.run?11:8))%4:Math.floor(c.t*1.6)%2;const tex=arr[f];
  if(c.mat.map!==tex){c.mat.map=tex;c.m.customDepthMaterial.map=tex;}c.m.position.set(c.x,c.y+.02,c.z);c.m.quaternion.copy(camera.quaternion);c.sh.position.set(c.x,c.y+.03,c.z+.05);}
function mkCritter(M,canv,w,h,x,z,b,o){const tex=canv.map(c=>TX(c,null,null,{nomip:1}));const geo=new THREE.PlaneGeometry(w,h);geo.translate(0,h/2,0);
  const mat=new THREE.MeshLambertMaterial({map:tex[0],alphaTest:.5,side:THREE.DoubleSide});const m=new THREE.Mesh(geo,mat);m.castShadow=true;
  m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:tex[0],alphaTest:.5,side:THREE.DoubleSide});ROOT.add(m);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(w*.9,w*.4),new THREE.MeshBasicMaterial({map:SHADOW_TEX,transparent:true,depthWrite:false,opacity:.5}));sh.rotation.x=-Math.PI/2;ROOT.add(sh);
  const c=Object.assign({m,sh,mat,tex,x,z,b,tx:x,tz:z,wait:Math.random()*3,face:1,t:Math.random()*5,moving:false,sp:o&&o.sp||.7,graze:0},o||{});M.critters.push(c);return c;}
function updCritter(c,dt){c.t+=dt;if(c.moving){const dx=c.tx-c.x,dz=c.tz-c.z,d=Math.hypot(dx,dz);if(d<.05){c.moving=false;c.wait=1+Math.random()*4;}else{const s=Math.min(d,c.sp*dt);c.x+=dx/d*s;c.z+=dz/d*s;if(Math.abs(dx)>.02)c.face=(dx>0?-1:1)*(c.faceR?-1:1);}}
  else if((c.wait-=dt)<0){c.tx=c.b[0]+Math.random()*(c.b[1]-c.b[0]);c.tz=c.b[2]+Math.random()*(c.b[3]-c.b[2]);c.moving=true;}
  const f=c.moving?(Math.floor(c.t*(c.hop?8:3))%2):(Math.sin(c.t*.7+c.x)>.2?1:0),tx=c.tex[f];if(c.mat.map!==tx){c.mat.map=tx;c.m.customDepthMaterial.map=tx;}
  const hop=c.hop&&c.moving?Math.abs(Math.sin(c.t*14))*.06:0;c.m.position.set(c.x,hop,c.z);c.m.quaternion.copy(camera.quaternion);c.m.scale.x=c.face;c.sh.position.set(c.x,.03,c.z);}

/* ================= PETA: STATUS, KOLISI ================= */
const MAPS={};let M=null;
const newMap=(id,o)=>Object.assign({id,group:new THREE.Group(),coll:[],npcs:[],inter:[],smokers:[],signs:[],critters:[],trees:[],anim:()=>{}},o);
const groundH=(x,z)=>M.gh(x,z);
function blocked(x,z,r){const B=M.bounds;if(x<B[0]||x>B[1]||z<B[2]||z>B[3])return true;
  for(const c of M.coll){if(c.r!=null){if(Math.hypot(x-c.cx,z-c.cz)<c.r+r)return true;}else if(x>c.x0-r&&x<c.x1+r&&z>c.z0-r&&z<c.z1+r)return true;}return false;}
function tryMove(c,nx,nz,r){const h0=groundH(c.x,c.z);const ok=(x,z)=>{const h=groundH(x,z);return h>-5&&Math.abs(h-h0)<.45&&!blocked(x,z,r);};
  if(ok(nx,nz)){c.x=nx;c.z=nz;return true;}if(ok(nx,c.z)){c.x=nx;return true;}if(ok(c.x,nz)){c.z=nz;return true;}return false;}
function freeAt(x,z,r){return !M.coll.some(c=>c.r!=null?Math.hypot(x-c.cx,z-c.cz)<c.r+r:(x>c.x0-r&&x<c.x1+r&&z>c.z0-r&&z<c.z1+r));}
function smokeSystem(Mp){const n=Mp.smokers.length*14;if(!n)return;const pos=new Float32Array(n*3);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const c=cv(32,32),x=c.getContext('2d'),gr=x.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(240,236,230,.55)');gr.addColorStop(1,'rgba(240,236,230,0)');x.fillStyle=gr;x.fillRect(0,0,32,32);
  const p=new THREE.Points(g,new THREE.PointsMaterial({map:TX(c,null,null,{smooth:1,nomip:1}),size:1.1,transparent:true,depthWrite:false,opacity:.55}));p.frustumCulled=false;p.userData.age=new Float32Array(n).map(()=>Math.random()*4);ROOT.add(p);Mp.smokeP=p;}
function updSmoke(Mp,T,dt){const sp=Mp.smokeP;if(!sp)return;const p=sp.geometry.attributes.position,a=p.array,age=sp.userData.age;for(let i=0;i<p.count;i++){age[i]+=dt;if(age[i]>4)age[i]-=4;const s=Mp.smokers[Math.floor(i/14)],f=age[i]/4;
    a[i*3]=s.x+f*1.6+Math.sin(T+i)*.15;a[i*3+1]=s.y+f*3.2;a[i*3+2]=s.z-f*.4;}p.needsUpdate=true;}
function fence(Mp,POSTS,x0,z0,x1,z1,y){const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/1.2)),ang=Math.atan2(z1-z0,x1-x0);y=y||0;
  for(let i=0;i<=n;i++)POSTS.push([x0+(x1-x0)*i/n,y+.47,z0+(z1-z0)*i/n]);
  for(const hh of [.38,.75]){const r=new THREE.Mesh(new THREE.BoxGeometry(L,.09,.07),MAT_WOOD);r.position.set((x0+x1)/2,y+hh,(z0+z1)/2);r.rotation.y=-ang;add(r);}
  Mp.coll.push({x0:Math.min(x0,x1)-.1,x1:Math.max(x0,x1)+.1,z0:Math.min(z0,z1)-.1,z1:Math.max(z0,z1)+.1});}
function postsMesh(POSTS){if(!POSTS.length)return;const im=new THREE.InstancedMesh(new THREE.BoxGeometry(.14,.95,.14),MAT_DARKW,POSTS.length),Mx=new THREE.Matrix4();POSTS.forEach((p,i)=>{Mx.makeTranslation(p[0],p[1],p[2]);im.setMatrixAt(i,Mx);});im.castShadow=im.receiveShadow=true;ROOT.add(im);}
function waterWheel(x,y,z,r){const w=new THREE.Group();w.position.set(x,y,z);ROOT.add(w);const n=12;
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2,p=new THREE.Mesh(new THREE.BoxGeometry(.12,.7,.62),MAT_WOOD);p.position.set(Math.cos(a)*r,Math.sin(a)*r,0);p.rotation.z=a;p.castShadow=true;w.add(p);}
  for(let i=0;i<6;i++){const s=new THREE.Mesh(new THREE.BoxGeometry(r*2,.1,.1),MAT_DARKW);s.rotation.z=i/6*Math.PI;s.castShadow=true;w.add(s);}
  const rim=new THREE.Mesh(new THREE.TorusGeometry(r-.17,.07,6,24),MAT_DARKW);w.add(rim);const rim2=rim.clone();rim2.position.z=.3;w.add(rim2);
  const ax=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,1.2,8),MAT_DARKW);ax.rotation.x=Math.PI/2;ax.position.z=-.4;w.add(ax);return w;}
function barrel(Mp,x,z,y){const b=new THREE.Mesh(new THREE.CylinderGeometry(.36,.33,.9,12),BARREL_M);b.position.set(x,(y||0)+.45,z);add(b);Mp.coll.push({cx:x,cz:z,r:.38});}
function crate(Mp,x,y,z,s,r){box(s,s,s,CRATE_M,x,y+s/2,z,{ry:r||0});if(y<.1)Mp.coll.push({x0:x-s/2,x1:x+s/2,z0:z-s/2,z1:z+s/2});}
function bench(Mp,x,z,r,y){const g=new THREE.Group();g.position.set(x,y||0,z);g.rotation.y=r||0;ROOT.add(g);const s=new THREE.Mesh(new THREE.BoxGeometry(1.7,.1,.45),MAT_WOOD);s.position.y=.48;s.castShadow=s.receiveShadow=true;g.add(s);
  for(const k of [-.7,.7]){const l=new THREE.Mesh(new THREE.BoxGeometry(.1,.48,.4),MAT_DARKW);l.position.set(k,.24,0);l.castShadow=true;g.add(l);}Mp.coll.push({cx:x,cz:z,r:.6});}
let BARREL_M,CRATE_M;
function post1(c,x,z){sprites(c,c.width/34,c.height/34,[{x,z}],{cast:1});}
const PINES=[];function pineTexs(){if(!PINES.length)for(let k=0;k<3;k++)PINES.push(pineTex(31+k*5,k));return PINES;}
function plantForest(Mp,pines,near){pines.forEach((P,k)=>{const tx=pineTexs()[k],nr=P.filter(near),fr=P.filter(p=>!near(p));
  if(nr.length)sprites(tx,4.2,12.6,nr,{cast:1,sway:.25,shape:'pine'});if(fr.length)sprites(tx,4.2,12.6,fr,{sway:.25,shape:'pine'});P.forEach(p=>Mp.trees.push([p.x,p.z]));});}
function grassScatter(Mp,x0,x1,z0,z1,n,skip,R){const at=grassAtlas(),cells=[];for(let k=0;k<8;k++){const c=cv(16,16);c.getContext('2d').drawImage(at,k*16,0,16,16,0,0,16,16);cells.push(c);}
  const tufts=cells.map(()=>[]);for(let i=0;i<n;i++){const x=x0+R()*(x1-x0),z=z0+R()*(z1-z0);if(skip(x,z))continue;if(!freeAt(x,z,0))continue;const h=groundH(x,z);if(h<-1)continue;
    const k=R()<.82?(R()*4|0):4+(R()*4|0);tufts[k].push({x,z,y:h,s:.7+R()*.6,flip:R()<.5});}
  tufts.forEach((T,k)=>{if(T.length)sprites(cells[k],.6,.6,T,{sway:.05});});}

/* ================= PETA 1: DESA WILLOWMERE ================= */
const RZ0=1.5,RZ1=7.2,TERR=-24,TERH=1.6,STZ=-21.4,BR={x:1.25,z0:.9,z1:7.8,peak:.75};
const deckY=z=>BR.peak*Math.sin(Math.PI*(z-BR.z0)/(BR.z1-BR.z0));
const FRONT_LOG=(o)=>Object.assign({lower:'logs',lowerH:2.2,mid:2.25,braces:1},o);
async function buildVillage(){
  const Mp=newMap('village',{bounds:[-39,40,-40,19.5],cam:[-26,26,-36,15],edgeZ:-56,zone:['Ashenwood Woodlands','Willowmere Village']});
  Mp.gh=(x,z)=>{if(Math.abs(x)<1.02&&z>BR.z0&&z<BR.z1)return deckY(z);if(z<TERR)return TERH;
    if(z<STZ&&Math.abs(x)<1.42)return Math.min(TERH,Math.ceil((STZ-z)/((STZ-TERR)/8)-.001)*TERH/8);if(z>RZ0-.05&&z<RZ1+.05)return -9;return 0;};
  Mp.waterD=(x,z)=>Math.max(0,z<RZ0?RZ0-z:z>RZ1?z-RZ1:0);
  M=Mp;ROOT=Mp.group;scene.add(Mp.group);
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
  ];
  const P={paths:[
    {p:[[0,7.4],[.5,10],[1.4,13],[2,17],[2.4,21]],w:1.05},{p:[[1,11.5],[-8,12.2],[-20,12.6],[-32,12.3],[-48,12]],w:1},
    {p:[[0,1.2],[0,-21.6]],w:1.3,cob:.8},{p:[[-1,-5.5],[-8,-4.4],[-16.3,-3.6]],w:.75},{p:[[1,-5.5],[7,-4],[12.6,-3.3]],w:.85,cob:.45},
    {p:[[-1,-14],[-5,-15.2],[-8,-15.5]],w:.7},{p:[[1,-14],[10,-14.2],[20,-13.7],[28.1,-14.5]],w:.85,cob:.45},{p:[[-8,-4.4],[-20,-6.5],[-28,-10]],w:.65},
    {p:[[.6,-.4],[10,.2],[23.4,.6]],w:.6},{p:[[0,-24],[0,-28]],w:1.2,cob:1.2},{p:[[17,-10.4],[23.5,-10.6]],w:1.5}],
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
  {const a=new THREE.Group();a.position.set(31.2,0,-14.6);ROOT.add(a);const base=new THREE.Mesh(new THREE.BoxGeometry(.5,.55,.5),MAT_WOOD);base.position.y=.27;const top=new THREE.Mesh(new THREE.BoxGeometry(1,.28,.42),COL('#4a4e58'));top.position.y=.68;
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
  npc('woman',-1.4,-7.4,{wander:2.4,name:'Marta',lines:['This well has the freshest water in all of Ashenwood.','You can buy seeds at the Item Shop, east of the square.']});
  npc('guard',20.3,-10.2,{wander:0,face:'right',name:'Garrick',lines:['Hah! Hah! …Oh, an adventurer?','Need a good sword? Visit the Blacksmith over there.']});
  npc('kid',3.5,10.5,{wander:3.2,speed:2.6,name:'Pip',lines:['Don’t tell mom, I’m going to play on the bridge!']});
  npc('washer',-24,-3.6,{wander:1,name:'Elsa',lines:['Lovely weather. The laundry will dry fast today.']});
  Mp.lampPos=lamps.map(l=>[l.x,l.y+1.5,l.z]);glowPoints(Mp);fireflies(Mp,26,-30,30,-22,16);
  Mp.anim=(dt,T)=>{wt.offset.x-=dt*.07;wt.offset.y=Math.sin(T*.6)*.02;wheel.rotation.z-=dt*.55;cloths.forEach((c,i)=>{c.rotation.x=Math.sin(T*2.2+i)*.18+.1;c.rotation.y=Math.sin(T*1.3+i*2)*.12;});};
  Mp.exit=()=>hero.x<-37.6?['farm',[39.5,-9],'left']:null;
  return Mp;}

/* ================= PETA 2: RUMAH & LADANG ================= */
const RX0=22,RX1=27,HZ0=-20,HZ1=-14.5,FB={x0:-12,z0:-6,w:30,h:20};
const FIELD={till:new Uint8Array(600),wet:new Uint8Array(600),crop:new Array(600).fill(''),stage:new Uint8Array(600)};
let fieldCanvas,fieldTex,cropMeshes={},cursor;
async function buildFarm(){
  const Mp=newMap('farm',{bounds:[-45,43,-27,21],cam:[-28,30,-22,14],edgeZ:-50,zone:['Willowmere Outskirts','Home & Farm']});
  const BZ=-9;
  Mp.gh=(x,z)=>{if(x>RX0-.05&&x<RX1+.05){if(Math.abs(z-BZ)<1.05)return .08;return -9;}if(x>RX1-.05&&z>HZ0-.05&&z<HZ1+.05)return -9;return 0;};
  Mp.waterD=(x,z)=>Math.min(Math.max(0,x<RX0?RX0-x:x>RX1?x-RX1:0),x>RX1?Math.max(0,z<HZ0?HZ0-z:z>HZ1?z-HZ1:0):99);
  M=Mp;ROOT=Mp.group;scene.add(Mp.group);
  const HOUSES=[
    {in:'home',x:-24,z:-17,w:5,d:4,h:3.1,rh:2,ridge:'z',roof:'gold',front:FRONT_LOG({lowerH:3.1,mid:0,posts:[0,5],wins:[{u:3.7,y:.8,w:.9,h:.85,box:1,warm:1}],doors:[{u:1.5,w:1,h:1.9,col:'#9c4a78'}]}),
      side:FRONT_LOG({lowerH:3.1,mid:0,posts:[0,4],wins:[{u:2,y:.9,w:.8,h:.75}]}),gable:{win:1},chim:[1.2,1.1]},
    {in:'barn',x:-32,z:1.5,w:7.4,d:6,h:3.6,rh:2.6,ridge:'z',roof:'slate',barn:{door:2.6}},
    {in:'coop',x:-10,z:-18.5,w:3.4,d:2.6,h:2.1,rh:1.3,ridge:'x',roof:'red',front:FRONT_LOG({lowerH:2.1,mid:0,posts:[0,3.4],wins:[],doors:[{u:1.7,w:.7,h:1.1,col:'#7a5030'}]}),side:FRONT_LOG({lowerH:2.1,mid:0,posts:[0,2.6]}),gable:{}},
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
  HOUSES.forEach((h,i)=>buildHouse(Mp,h,61+i*13));
  const wheel=waterWheel(0,0,0,1.6);{const hold=new THREE.Group();hold.position.set(RX0+1.1,.1,-17);hold.rotation.y=Math.PI/2;ROOT.add(hold);hold.add(wheel);}box(1.5,.3,.3,MAT_DARKW,21.9,.25,-17);
  // kandang sapi & ayam
  const POSTS=[];const PAD=[-40,-23,6,17];
  fence(Mp,POSTS,PAD[0],PAD[2],PAD[0],PAD[3]);fence(Mp,POSTS,PAD[0],PAD[3],PAD[1],PAD[3]);fence(Mp,POSTS,PAD[1],PAD[3],PAD[1],PAD[2]);fence(Mp,POSTS,PAD[0],PAD[2],-35.8,PAD[2]);fence(Mp,POSTS,-28.2,PAD[2],PAD[1],PAD[2]);
  const YARD=[-13,-6.8,-16.6,-12.6];fence(Mp,POSTS,YARD[0],YARD[3],YARD[1],YARD[3]);fence(Mp,POSTS,YARD[0],YARD[2],YARD[0],YARD[3]);fence(Mp,POSTS,YARD[1],YARD[2],YARD[1],YARD[3]);
  fence(Mp,POSTS,FB.x0-1,FB.z0+FB.h+.6,FB.x0+FB.w+1,FB.z0+FB.h+.6);fence(Mp,POSTS,FB.x0-1,FB.z0+2,FB.x0-1,FB.z0+FB.h+.6);
  fence(Mp,POSTS,-20,-14.4,-20,-12);fence(Mp,POSTS,-28.6,-14.4,-28.6,-12);postsMesh(POSTS);
  const trough=new THREE.Mesh(new THREE.BoxGeometry(2.2,.5,.7),MAT_WOOD);trough.position.set(-26,.25,14.6);add(trough);const tw2=new THREE.Mesh(new THREE.BoxGeometry(2,.05,.5),COL('#3a6a8a'));tw2.position.set(-26,.48,14.6);add(tw2,false);Mp.coll.push({x0:-27.1,x1:-24.9,z0:14.2,z1:15});
  const hay=sprites(haySpr(),1.6,1.1,[{x:-36.6,z:7.6},{x:-35.4,z:8.4,s:.9},{x:-27.6,z:5.4,s:.95},{x:-20.6,z:3.2},{x:-21.8,z:2.6,s:.85}],{cast:1});
  [[-36.6,7.6],[-35.4,8.4],[-27.6,5.4],[-20.6,3.2],[-21.8,2.6]].forEach(([x,z])=>Mp.coll.push({cx:x,cz:z,r:.55}));
  [[-20.4,-.2],[-19.8,.5],[19,-13.8],[20.2,-13.5]].forEach(([x,z])=>barrel(Mp,x,z));crate(Mp,13.8,0,-13.9,.8,.2);crate(Mp,13.85,.8,-13.85,.62,-.1);
  sprites(sackSpr(),.75,.75,[{x:12.9,z:-13.4},{x:14.9,z:-13.4,s:.9},{x:18.2,z:-13.2}],{cast:1});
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
  fieldCanvas=cv(FB.w*16,FB.h*16);const fg=fieldCanvas.getContext('2d');for(let i=0;i<600;i++)paintFieldTile(fg,i%FB.w,Math.floor(i/FB.w),{till:FIELD.till[i],wet:FIELD.wet[i],crop:FIELD.crop[i],stage:FIELD.stage[i]});
  fieldTex=TX(fieldCanvas);const fp=new THREE.Mesh(new THREE.PlaneGeometry(FB.w,FB.h),STD(fieldTex));fp.rotation.x=-Math.PI/2;fp.position.set(FB.x0+FB.w/2,.06,FB.z0+FB.h/2);fp.material.polygonOffset=true;fp.material.polygonOffsetFactor=-2;fp.material.polygonOffsetUnits=-4;add(fp,false);
  const bord=new THREE.Mesh(new THREE.BoxGeometry(FB.w+.3,.1,FB.h+.3),COL('#5a3a22'));bord.position.set(FB.x0+FB.w/2,-.035,FB.z0+FB.h/2);add(bord,false);
  const holder=[];for(let i=0;i<600;i++)holder.push({x:FB.x0+(i%FB.w)+.5,z:FB.z0+Math.floor(i/FB.w)+.62,s:0});
  for(const t of ['lobak','tomat','labu'])for(const st of [1,2,3]){const key=t+st,h=st===3&&t==='tomat'?1.25:st===3?1.05:st===2?.85:.6;cropMeshes[key]=sprites(cropSpr(t,st),h*.8,h,holder,{sway:.06});}
  {const c=cv(16,16),g=c.getContext('2d');g.fillStyle='#fff6c0';g.fillRect(0,0,16,1);g.fillRect(0,15,16,1);g.fillRect(0,0,1,16);g.fillRect(15,0,1,16);g.fillStyle='rgba(255,246,192,.25)';g.fillRect(1,1,14,14);
    cursor=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:TX(c,null,null,{nomip:1}),transparent:true,depthWrite:false}));cursor.rotation.x=-Math.PI/2;cursor.visible=false;ROOT.add(cursor);}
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
  const bushes=[[],[]];for(let i=0;i<70;i++){const x=-40+R()*84,z=-24+R()*44;if(!free(x,z,.6))continue;bushes[i%2].push({x,z,s:.7+R()*.5,flip:R()<.5});}
  for(let z=-24;z<20;z+=2+R()*2.4){if(Math.abs(z-BZ)<2.4)continue;if(!(z>HZ0-1&&z<HZ1+1))bushes[1].push({x:RX1+.6,z,s:.6+R()*.4});bushes[0].push({x:RX0-.6,z:z+1,s:.55+R()*.3});}
  bushes.forEach((B,k)=>sprites(bushTex(3+k),1.6,1.05,B,{sway:.04}));
  grassScatter(Mp,-44,44,-26,20,2000,(x,z)=>(x>RX0-.3&&x<RX1+.3)||inBr(x,z,.3)||pathInfo(P,x,z).d<.15||fieldArea(x,z,.2),R);
  smokeSystem(Mp);
  // hewan
  const cowF=[cowSpr(0),cowSpr(1)],chF=[chickenSpr(0),chickenSpr(1)];
  for(const [x,z] of [[-36,10],[-30,13.5],[-26,9]])mkCritter(Mp,cowF,2.3,1.63,x,z,[PAD[0]+1.6,PAD[1]-1.6,PAD[2]+1.2,PAD[3]-1],{sp:.45,kind:'cow'});
  for(let i=0;i<6;i++)mkCritter(Mp,chF,.62,.62,YARD[0]+1+Math.random()*4,YARD[2]+1+Math.random()*2,[YARD[0]+.5,YARD[1]-.5,YARD[2]+.4,YARD[3]-.4],{sp:1.1,hop:1,kind:'chick'});
  // interaksi
  Mp.inter.push({x:-20.4,z:-12.6,r:1.2,label:'Check mailbox',act:()=>say('Mailbox',['"Welcome to your new home! The 30×20 field out front is ready to be worked. — Chief Oswin"','Tip: 1 hand · 2 hoe · 3 watering can · 4–6 seeds. Space/F to use a tool.'])});
  Mp.inter.push({x:35,z:-10.6,r:1.4,label:'Read sign',act:()=>say('Signpost',['East: Willowmere Village — Item Shop & Blacksmith.'])});
  Mp.anim=(dt,T)=>{wt.offset.y+=dt*.07;wtB.offset.x-=dt*.07;wheel.rotation.z-=dt*.6;for(const c of Mp.critters)updCritter(c,dt);};
  Mp.monF={};for(const t in MONS)Mp.monF[t]=[monSpr(t,0),monSpr(t,1)].map(c=>TX(c,null,null,{nomip:1}));
  Mp.exit=()=>hero.x>41.5?['village',[-36,12.2],'right']:hero.x<-43.8?['forest',[39,0],'left']:null;
  for(let i=0;i<600;i++)updCrop(i);
  return Mp;}

/* ================= PETA 3: PADANG HUTAN ASHENWOOD ================= */
const POND={x:-6,z:-12,r:3.4};
async function buildForest(){
  const Mp=newMap('forest',{bounds:[-38,41.5,-22,16],cam:[-26,28,-18,10],edgeZ:-50,zone:['Ashenwood Woodlands','Ashenwood Glade']});
  Mp.gh=(x,z)=>Math.hypot(x-POND.x,z-POND.z)<POND.r-.2?-9:0;Mp.waterD=(x,z)=>Math.max(0,Math.hypot(x-POND.x,z-POND.z)-POND.r)*1.6;
  M=Mp;ROOT=Mp.group;scene.add(Mp.group);
  const P={paths:[{p:[[52,0],[30,.5],[18,-3],[6,-2],[-6,2],[-18,0],[-30,-2]],w:1.1},{p:[[6,-2],[0,-7],[-2.6,-9.6]],w:.7},{p:[[-6,2],[-10,8],[-16,11]],w:.6}],plazas:[{x:-31,z:-2,r:3.2,cob:2.3}],tint:()=>-.55,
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
  const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.42,0),new THREE.MeshBasicMaterial({map:TX(crystalTex(),1,1),color:new THREE.Color(1.6,1.9,2.2)}));crystal.position.set(SX,4.5,SZ);ROOT.add(crystal);
  Mp.inter.push({x:SX,z:SZ+1.6,r:1.9,label:'Touch the Guardian Stone',act:()=>{HS.hp=HS.mhp;HS.mp=HS.mmp;for(const m of INV.mon){m.hp=m.mhp;m.mp=m.mmp;}AudioSys.sfx('heal');hud();say('Guardian Stone',['A warm light surrounds you. HP and MP fully restored.'])}});
  // reruntuhan, batang tumbang, tunggul
  for(const [x,z,h] of [[-27,-5.4,2.2],[-35,-4.6,1.3],[-34,.6,2.8],[-27.4,.8,.9]]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.42,.46,h,10),MAT_STONE);c.position.set(x,h/2,z);add(c);Mp.coll.push({cx:x,cz:z,r:.6});}
  const logM=STD(TX(stumpTex(),2,1));for(const [x,z,r,l] of [[12,5,.4,3.2],[-14,-8,-.6,2.8],[24,-9,1.2,3]]){const m=new THREE.Mesh(new THREE.CylinderGeometry(.42,.46,l,10),logM);m.rotation.z=Math.PI/2;m.rotation.y=r;m.position.set(x,.42,z);add(m);Mp.coll.push({cx:x,cz:z,r:1});}
  for(const [x,z] of [[4,6],[-20,8],[18,9],[-10,-3.5],[30,-6]]){const m=new THREE.Mesh(new THREE.CylinderGeometry(.5,.6,.55,10),logM);m.position.set(x,.27,z);add(m);Mp.coll.push({cx:x,cz:z,r:.6});}
  post1(signpostSpr('Hero’s Home','East →'),36,-1.9);Mp.coll.push({cx:36,cz:-1.9,r:.25});
  Mp.inter.push({x:36,z:-1.6,r:1.4,label:'Read sign',act:()=>say('Warning Sign',['Ashenwood Glade — wild monsters roam here!','Mochi loves Turnips, Jamoo loves Tomatoes, Bunhorn loves Pumpkins.','In battle choose "Feed" to tame them. The Guardian Stone to the west restores your strength.'])});
  const R=mulberry(123),pines=[[],[],[]],plant=(x,z,s,k)=>pines[k].push({x,z,y:0,s,flip:R()<.5});
  const free=(x,z,r)=>freeAt(x,z,r)&&pathInfo(P,x,z).d>r*.6&&Math.hypot(x-POND.x,z-POND.z)>POND.r+1.2;
  for(let i=0;i<110;i++){const x=-46+R()*92,z=-40+R()*62;const inner=x>-34&&x<40&&z>-19&&z<13;if(inner)continue;if(z>9&&x>-37&&x<43)continue;if(Math.abs(z)<3&&x>30)continue;if(!free(x,z,.8))continue;plant(x,z,.85+R()*.5,i%3);}
  for(let i=0;i<22;i++){const x=-70+R()*140,z=-44-R()*8;plant(x,z,.9+R()*.4,i%3);}
  for(let i=0;i<30;i++){const x=R()<.5?-70+R()*22:48+R()*24,z=-40+R()*66;if(Math.abs(z)<3&&x>40)continue;plant(x,z,.9+R()*.4,i%3);}
  for(let i=0;i<16;i++){const x=-30+R()*64,z=-17+R()*11;if(!free(x,z,2.2))continue;plant(x,z,.75+R()*.35,i%3);}
  for(const p of pines.flat())if(Math.abs(p.x)<44&&p.z>-24&&p.z<18)Mp.coll.push({cx:p.x,cz:p.z,r:.45});
  plantForest(Mp,pines,p=>Math.abs(p.x)<42&&p.z>-40&&p.z<22);
  const oaks=[];for(const [x,z,s] of [[22,7,1],[-22,-12,1.05],[8,-13,.9],[-12,12,.95],[32,10,.9]]){oaks.push({x,z,s});Mp.coll.push({cx:x,cz:z,r:.45});Mp.trees.push([x,z]);}sprites(oakTex(9),5.6,6.35,oaks,{cast:1,sway:.18});
  const bushes=[[],[]];for(let i=0;i<110;i++){const x=-38+R()*80,z=-22+R()*38;if(!free(x,z,.6))continue;bushes[i%2].push({x,z,s:.7+R()*.6,flip:R()<.5});}bushes.forEach((B,k)=>sprites(bushTex(3+k),1.6,1.05,B,{sway:.04}));
  const mush=[];for(let i=0;i<46;i++){const x=-36+R()*76,z=-20+R()*34;if(!free(x,z,.4))continue;mush.push({x,z,s:.7+R()*.5,flip:R()<.5});}sprites(mushSpr(),.6,.52,mush,{});
  grassScatter(Mp,-40,44,-24,18,2600,(x,z)=>pathInfo(P,x,z).d<.15||Math.hypot(x-POND.x,z-POND.z)<POND.r+.5,R);
  // monster liar
  const MF={};for(const t in MONS)MF[t]=[monSpr(t,0),monSpr(t,1)];const B=[-34,38,-19,13];
  for(const [t,x,z] of [['mochi',22,3],['mochi',9,6],['jamoo',2,-5],['tanduk',-10,5],['mochi',-15,-5],['jamoo',-22,7],['tanduk',-23,-9],['tanduk',14,-11],['jamoo',27,-7]]){
    mkCritter(Mp,MF[t],1.6,1.6,x,z,[Math.max(B[0],x-5),Math.min(B[1],x+5),Math.max(B[2],z-4),Math.min(B[3],z+4)],{kind:t,hop:1,faceR:1,home:[x,z],base:t==='tanduk'?1.3:t==='mochi'?.9:.6,chase:t==='tanduk'?2.5:t==='mochi'?1.9:1.3,cool:0});}
  Mp.anim=(dt,T)=>{wt.offset.x+=dt*.01;wt.offset.y=Math.sin(T*.5)*.03;crystal.rotation.y+=dt*1.2;crystal.position.y=4.5+Math.sin(T*2)*.12;
    for(const c of Mp.critters){if(c.dead){if((c.resp-=dt)<=0){c.dead=false;c.x=c.home[0];c.z=c.home[1];c.m.visible=c.sh.visible=true;c.cool=2;}continue;}
      const d=Math.hypot(hero.x-c.x,hero.z-c.z);if(c.cool>0){c.cool-=dt;c.sp=c.base;c.m.visible=Math.floor(T*10)%2===0;}else{c.m.visible=true;if(d<6.5&&!talking){c.tx=clampN(hero.x,B[0],B[1]);c.tz=clampN(hero.z,B[2],B[3]);c.moving=true;c.sp=c.chase;}else c.sp=c.base;
        if(d<1.05&&!busy&&!talking&&!bagOpen&&!monOpen){startBattle(c);return;}}
      updCritter(c,dt);}};
  Mp.lampPos=[[SX,4.3,SZ,.5],[30,1.5,-2],[10,1.5,-4.6],[-12,1.5,3.6]];sprites(lampSpr(),.5,1.85,[{x:30,z:-2},{x:10,z:-4.6},{x:-12,z:3.6}],{cast:1});for(const q of [[30,-2],[10,-4.6],[-12,3.6]])Mp.coll.push({cx:q[0],cz:q[1],r:.18});glowPoints(Mp);fireflies(Mp,90,-36,40,-20,14);
  Mp.exit=()=>hero.x>40.2?['farm',[-42.5,-9],'right']:null;
  return Mp;}
/* ================= INTERIORS (every building can be entered) ================= */
const INTS={
  vhome1:{name:'Marta’s House',w:9,d:7,wall:'timber',floor:'plank',out:['village',[-16.3,-3]],wins:[2.2],build:k=>{k.bed(-3.5,-1.9,'#c84a4a');k.fireplace(.2);k.shelf(3.3,'pantry',1.7);k.table(.4,1.1,1.8,1,['Honey Bread','Tomato']);k.stool(-.9,1.1);k.stool(1.7,1.1);k.rug(.4,1.1,3.6,2.4,'#8a3a3a');k.chest(3.7,1.9);k.plant(-3.9,2.7);k.lantern(-1.6,.4);
    k.npc('man',-1.8,-.4,{wander:1.2,name:'Tomas',lines:['Make yourself at home, friend.','Marta is out by the well. She says its water is the freshest in Ashenwood.']});}},
  shop:{name:'the Item Shop',title:'Item Shop',w:10,d:7,wall:'timber',floor:'plank',out:['village',[12.65,-2.7]],build:k=>{k.shelf(-3.5,'potion',2.6);k.shelf(0,'tools',2.4);k.shelf(3.5,'potion',2.6);k.counter(0,-1.1,5.4,['Healing Potion','Lantern','Turnip Seeds','Tomato Seeds','Pumpkin Seeds']);
    k.npc('merchant',0,-2.05,{wander:0,face:'down',name:'Bram — Item Shop',lines:['Welcome! Care to see my wares?'],shop:'item'});k.barrel(4.2,1.9);k.barrel(4.25,1);k.crate(-4.2,1.8,.8);k.crate(-4.1,.9,.6);k.sacks([[-3.3,2.3],[3.4,2.4]]);k.rug(0,1.4,4.2,2,'#3a5a8a');k.lantern(-2.6,-.2);k.lantern(2.6,-.2);}},
  bakery:{name:'the Bakery',title:'Bakery',w:9,d:7,wall:'timber',floor:'plank',out:['village',[-8,-15.4]],build:k=>{k.oven(2.9);k.shelf(-2.9,'bread',2.6);k.counter(-1.2,-1.1,4.2,['Honey Bread','Honey Bread','Flour','Honey Bread']);
    k.npc('baker',-1.2,-2.05,{wander:0,face:'down',name:'Hilda — Bakery',lines:['Honey bread, fresh from the oven! Bring me flour and I’ll trade you bread.'],shop:'bakery'});k.table(3,1.5,1.4,1,['Honey Bread','Flour']);k.sacks([[-3.8,2.2],[-3.1,2.5],[3.9,.2]]);k.barrel(-3.9,1);k.rug(-1,1.4,3.6,1.8,'#a8703a');k.lantern(-1.2,-.2);}},
  smith:{name:'the Blacksmith',title:'Blacksmith',w:10,d:7,wall:'stone',floor:'stone',out:['village',[28.1,-14.6]],build:k=>{k.forge(3.4);k.anvil(1.7,-.1);k.shelf(-3.2,'weapon',3);k.counter(-2,-1.1,4.2,['Iron Sword','Wooden Shield','Iron Helm','Hunter’s Bow']);
    k.npc('smith',-2,-2.05,{wander:0,face:'down',name:'Dorn — Blacksmith',lines:['Finest steel in Ashenwood. Take your pick.'],shop:'weapon'});k.barrel(4.2,2);k.crate(-4.2,2,.8);k.crate(3.2,2.3,.6);k.icons(['Iron Sword','Woodcutter’s Axe','Iron Sword'],.2,.9,2.05,-3.35);k.lantern(-2,-.2);}},
  vhome2:{name:'Elsa’s House',w:8,d:6,wall:'timber',floor:'plank',out:['village',[-28,-9.4]],wins:[-.4],build:k=>{k.bed(2.9,-1.4,'#4a6ab0');k.shelf(-2.6,'books',1.8);k.fireplace(.5);k.table(-1.4,1,1.4,1,['Honey Bread']);k.stool(-2.5,1);k.rug(.2,.9,3,2,'#3a6a8a');k.plant(3.4,2.2);k.chest(-3.2,2);k.lantern(1,.4);}},
  hut:{name:'the Storehouse',title:'Storehouse',w:7,d:6,wall:'timber',floor:'plank',out:['village',[23.7,1]],build:k=>{k.shelf(0,'tools',2.6);k.barrel(-2.6,-1.6);k.barrel(-2.7,-.7);k.barrel(-1.8,-1.7);k.crate(2.5,-1.7,.9);k.crate(2.6,-.8,.7);k.crate(1.6,-1.8,.7);k.sacks([[-2.5,1.6],[-1.8,2],[2.4,1.7],[.4,-1.4]]);k.lantern(0,.2);}},
  chief:{name:'the Chief’s House',title:'Chief’s House',w:12,d:8,wall:'stone',floor:'plank',out:['village',[0,-27.4]],wins:[-2.2,2.2],build:k=>{k.fireplace(0);k.shelf(-4.3,'books',2.8);k.shelf(4.3,'books',2.8);k.table(-3.6,.2,2,1,['Lantern','Flour']);k.stool(-3.6,1.1);
    k.table(3,1.2,3,1.2,['Honey Bread','Tomato','Pumpkin']);k.stool(1.9,2.2);k.stool(3,2.2);k.stool(4.1,2.2);k.rug(0,.6,5,3,'#8a2a2a');k.chest(5.2,-1.6);k.plant(-5.3,2.9);k.plant(5.3,2.9);k.lantern(-3,-.6);k.lantern(3,-.6);
    k.npc('elder',0,-1.3,{wander:.5,name:'Chief Oswin',lines:['…'],act:()=>chiefTalk()});}},
  home:{name:'your house',title:'Hero’s Home',w:9,d:7,wall:'timber',floor:'plank',out:['farm',[-25,-14.2]],wins:[2.4],build:(k,Mp)=>{k.bed(-3.5,-1.9,'#3a6ad0');k.fireplace(.2);k.shelf(3.3,'pantry',1.7);k.table(.6,1.3,1.6,1,['Turnip','Honey Bread']);k.stool(-.6,1.3);k.rug(.4,1.2,3.6,2.4,'#3f7a4a');k.chest(3.7,1.9);k.plant(-3.9,2.7);k.lantern(-1.4,.4);
    Mp.inter.push({x:-2.5,z:-1.7,r:1.3,label:'Sleep (next day)',act:()=>sleep()});Mp.inter.push({x:3.7,z:2.5,r:1.1,label:'Open chest',act:()=>toggleBag(true)});}},
  barn:{name:'the Barn',title:'Cow Barn',w:12,d:8,wall:'barn',floor:'straw',out:['farm',[-32,5.3]],build:(k,Mp)=>{for(const x of [-4.2,-1.4,1.4,4.2])k.box(.16,1.2,2.4,MAT_DARKW,x,.6,-2.7);k.box(11,.14,.14,MAT_WOOD,0,1.15,-1.5,false);
    k.hay([[-5,-2.6],[-2.8,-3],[0,-3.1],[2.8,-3],[5.1,2.6,1.1],[4.2,3,.9],[-5,2.8]]);k.box(2.6,.5,.7,MAT_WOOD,-2.6,.25,1.6);k.box(2.4,.06,.5,COL('#c8a850'),-2.6,.5,1.6,false);k.cans([[3.6,1.2],[4.2,1.5],[3.9,.7]]);k.shelf(5,'tools',1.6);k.barrel(-5.2,.6);k.lantern(-2.8,0);k.lantern(2.8,0);
    Mp.inter.push({x:3.9,z:1.9,r:1.3,label:'Check milk cans',act:()=>say('Cow Barn',['The cans are full of fresh milk. The cows are out grazing in the paddock.'])});}},
  coop:{name:'the Chicken Coop',title:'Chicken Coop',w:7,d:6,wall:'timber',floor:'straw',out:['farm',[-10,-16.3]],build:(k,Mp)=>{for(const x of [-2.4,-1.2,0,1.2,2.4])k.nest(x);k.box(5.6,.1,.1,MAT_DARKW,0,1.5,-.9,false);k.box(.1,1.5,.1,MAT_DARKW,-2.8,.75,-.9,false);k.box(.1,1.5,.1,MAT_DARKW,2.8,.75,-.9,false);
    k.hay([[-2.6,1.8,.8],[2.5,2,.9]]);k.sacks([[2.7,.6],[-2.8,.4]]);k.lantern(0,.6);Mp.inter.push({x:0,z:-1.3,r:1.6,label:'Look in the nests',act:()=>say('Chicken Coop',['Warm eggs rest in the straw. The hens cluck proudly outside.'])});}},
  mill:{name:'the Watermill',title:'Watermill',w:10,d:7,wall:'stone',floor:'plank',out:['farm',[16.9,-13.7]],build:(k,Mp)=>{k.millstone(.4,-.5);k.shelf(-3.4,'tools',2.2);k.sacks([[-4,1.2],[-3.4,1.7],[-4.1,2.3],[3.9,2.2],[3.2,2.5]]);k.barrel(4.2,-1.8);k.barrel(4.25,-.9);k.crate(-4.2,-1.6,.8);k.gear(4.75,1.9,.4);k.lantern(-1.8,.6);k.lantern(2.4,.8);
    Mp.inter.push({x:.4,z:.9,r:1.5,label:'Use the millstone',act:()=>openMill()});}},
};
NPCK.smith=NPCK.smith||K({S:'#e2a878',S2:'#c08050',H:'#2a2228',H2:'#18141a',H3:'#4a404a',T:'#7a5a44',T2:'#5a4030',T3:'#9a7a5a',noCape:1,bald:1,beard:1,BC:'#3a2a20',BC2:'#2a1c14',apron:'#4a3424',P:'#3a3a44',P2:'#2a2a32'});
NPCK.baker=NPCK.baker||K({H:'#f0e6d0',H2:'#c8bca4',H3:'#ffffff',T:'#e8dcc4',T2:'#c4b498',T3:'#fff6e4',noCape:1,apron:'#ffffff',P:'#6a5a48',P2:'#4e4234',IR:'#5a3a22'});
async function buildInterior(id){const D=INTS[id],W=D.w,L=D.d,H=3.4;
  const Mp=newMap('in:'+id,{bounds:[-W/2+.42,W/2-.42,-L/2+.5,L/2-.3],cam:[-Math.max(0,W/2-5.2),Math.max(0,W/2-5.2),-L/2+3.4,L/2-1.6],edgeZ:-80,zone:['Indoors',D.title||D.name],indoor:true,lampPos:[],spin:[],fires:[]});
  Mp.gh=()=>0;Mp.waterD=()=>99;M=Mp;ROOT=Mp.group;scene.add(Mp.group);setLoad('Stepping inside…',.5);await tick();
  // lantai & dinding
  const fl=D.floor==='stone'?TX(cobbleTile(),W/2,L/2):D.floor==='straw'?TX(hayTex(),W/1.4,L/1.4):TX(plankTile('#9a6a3e'),W,L);plane(W,L,STD(fl),0,0,0,-Math.PI/2);plane(60,60,new THREE.MeshBasicMaterial({color:0x06060a}),0,-.05,0,-Math.PI/2);
  const wallC=(w,wins)=>D.wall==='barn'?(()=>{const c=cv(w*24,H*24),g=c.getContext('2d'),t=plankTile('#8a3a2a');for(let x=0;x<c.width;x+=24)for(let y=0;y<c.height;y+=24)g.drawImage(t,x,y);const R=RP(g);R(0,c.height-8,c.width,8,'#3a1c14');R(0,0,c.width,5,'#e8e0d0');for(let x=0;x<c.width;x+=72)R(x,0,4,c.height,'#5a2218');return c;})()
    :D.wall==='stone'?facade({w,h:H,stone:1,seed:id.length*7+w,wins:(wins||[]).map(u=>({u:w/2+u,y:1.5,w:.9,h:1.2,noShut:1}))})
    :facade({w,h:H,lower:'logs',lowerH:.9,mid:.95,posts:[0,w/3,2*w/3,w],seed:id.length*5+w,wins:(wins||[]).map(u=>({u:w/2+u,y:1.5,w:1,h:1,noShut:1}))});
  const dk=COL('#2a1a12'),bw=new THREE.Mesh(new THREE.BoxGeometry(W+.6,H,.3),[dk,dk,dk,dk,STD(TX(wallC(W,D.wins))),dk]);bw.position.set(0,H/2,-L/2-.15);add(bw);
  const sideT=TX(wallC(L,[]));for(const s of [1,-1]){const m=new THREE.Mesh(new THREE.BoxGeometry(.3,H,L),[s>0?dk:STD(sideT),s>0?STD(sideT):dk,dk,dk,dk,dk]);m.position.set(s*(W/2+.15),H/2,0);add(m);}
  for(const s of [1,-1])box((W-1.8)/2+.3,.4,.3,dk,s*((W-1.8)/4+.9+.15),.2,L/2+.15);for(const s of [1,-1])box(.22,.7,.3,MAT_DARKW,s*.95,.35,L/2+.15);
  {const r=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.8),STD(TX(rugTex('#6a5030')),{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));r.rotation.x=-Math.PI/2;r.position.set(0,.02,L/2-.5);add(r,false);}
  const BW=-L/2,solid=(x,z,w,d)=>Mp.coll.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2});
  const k={
    box(w,h,d,mat,x,y,z,col){box(w,h,d,mat,x,y,z);if(col!==false)solid(x,z,w,d);},
    icons(names,x0,dx,y,z){names.forEach((n,i)=>sprites(itemIcon(n),.55,.55,[{x:x0+i*dx,y,z}],{}));},
    bed(x,z,col){box(1.34,.4,2.3,MAT_WOOD,x,.2,z);box(1.22,.2,2.2,COL('#f0ece0'),x,.5,z);box(1.26,.22,1.4,STD(TX(clothTex(col),2,2)),x,.52,z+.42);box(.8,.16,.45,COL('#ffffff'),x,.66,z-.8);box(1.34,1,.12,MAT_DARKW,x,.5,z-1.18);solid(x,z,1.34,2.3);},
    table(x,z,w,d,items){box(w,.1,d,MAT_WOOD,x,.78,z);for(const sx of [-1,1])for(const sz of [-1,1])box(.1,.74,.1,MAT_DARKW,x+sx*(w/2-.1),.37,z+sz*(d/2-.1));solid(x,z,w,d);if(items)k.icons(items,x-(items.length-1)*.3,.6,.83,z);},
    stool(x,z){box(.45,.44,.45,MAT_WOOD,x,.22,z);Mp.coll.push({cx:x,cz:z,r:.28});},
    shelf(x,kind,w){const f=STD(TX(shelfTex(kind,w))),m=new THREE.Mesh(new THREE.BoxGeometry(w,2.25,.42),[MAT_DARKW,MAT_DARKW,MAT_DARKW,MAT_DARKW,f,MAT_DARKW]);m.position.set(x,1.13,BW+.22);add(m);solid(x,BW+.22,w,.42);},
    counter(x,z,w,items){box(w,1,.8,MAT_WOOD,x,.5,z);box(w+.14,.08,.94,COL('#b8844a'),x,1.04,z);box(w,.12,.06,COL('#e9cc7a'),x,.86,z+.41);solid(x,z,w,.8);if(items)k.icons(items,x-(items.length-1)*(w-1)/(2*Math.max(1,items.length-1)),(w-1)/Math.max(1,items.length-1),1.09,z+.12);},
    fire(x,y,z,w){const t=[0,1,2].map(i=>TX(fireTex(i),null,null,{nomip:1})),m=new THREE.Mesh(new THREE.PlaneGeometry(w,w),new THREE.MeshBasicMaterial({map:t[0],transparent:true,alphaTest:.3}));m.position.set(x,y,z);ROOT.add(m);Mp.fires.push({m,t});Mp.lampPos.push([x,y+.2,z+.5]);},
    fireplace(x){box(2,1.7,.7,MAT_STONE,x,.85,BW+.35);box(1.1,.95,.1,COL('#16100e'),x,.5,BW+.71);box(2.3,.14,.86,MAT_DARKW,x,1.76,BW+.4);box(1.2,H-1.8,.5,MAT_STONE,x,1.8+(H-1.8)/2,BW+.25);k.fire(x,.42,BW+.78,.8);solid(x,BW+.35,2,.7);},
    oven(x){box(2,1.7,1.1,MAT_BRICK,x,.85,BW+.55);box(1,.6,.1,COL('#16100e'),x,.75,BW+1.11);box(2.2,.14,1.3,MAT_STONE,x,1.76,BW+.6);box(.8,H-1.8,.6,MAT_BRICK,x,1.8+(H-1.8)/2,BW+.3);k.fire(x,.72,BW+1.18,.6);solid(x,BW+.55,2,1.1);k.icons(['Honey Bread','Honey Bread'],x-.4,.8,1.85,BW+.9);},
    forge(x){box(2,.9,1.3,MAT_STONE,x,.45,BW+.65);box(1.5,.08,.9,new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,.8,.2)}),x,.92,BW+.65);box(2.2,.9,1.5,MAT_BRICK,x,2.6,BW+.75);k.fire(x,1.25,BW+.7,.9);solid(x,BW+.65,2,1.3);},
    anvil(x,z){box(.5,.55,.5,MAT_WOOD,x,.27,z);box(1,.28,.42,COL('#4a4e58'),x,.68,z);const h=new THREE.Mesh(new THREE.ConeGeometry(.16,.5,6),COL('#4a4e58'));h.rotation.z=Math.PI/2;h.position.set(x+.7,.7,z);add(h);Mp.coll.push({cx:x,cz:z,r:.55});},
    rug(x,z,w,d,col){const r=new THREE.Mesh(new THREE.PlaneGeometry(w,d),STD(TX(rugTex(col)),{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));r.rotation.x=-Math.PI/2;r.position.set(x,.02,z);add(r,false);},
    chest(x,z){box(.9,.5,.6,MAT_WOOD,x,.25,z);box(.94,.16,.64,MAT_DARKW,x,.58,z);box(.14,.2,.06,COL('#e9cc7a'),x,.44,z+.32);solid(x,z,.9,.6);},
    plant(x,z){box(.42,.36,.42,COL('#a85a34'),x,.18,z);sprites(bushTex(4),.95,.62,[{x,y:.34,z}],{});Mp.coll.push({cx:x,cz:z,r:.3});},
    barrel(x,z){barrel(Mp,x,z);},crate(x,z,s){crate(Mp,x,0,z,s,(x*7%1)*.4);},
    sacks(list){sprites(sackSpr(),.8,.8,list.map(p=>({x:p[0],z:p[1]})),{cast:1});for(const p of list)Mp.coll.push({cx:p[0],cz:p[1],r:.3});},
    hay(list){sprites(haySpr(),1.7,1.17,list.map(p=>({x:p[0],z:p[1],s:p[2]||1})),{cast:1});for(const p of list)Mp.coll.push({cx:p[0],cz:p[1],r:.5});},
    cans(list){for(const p of list){const c=new THREE.Mesh(new THREE.CylinderGeometry(.2,.24,.6,10),COL('#aab2c0'));c.position.set(p[0],.3,p[1]);add(c);const t=new THREE.Mesh(new THREE.CylinderGeometry(.12,.2,.16,10),COL('#8890a0'));t.position.set(p[0],.68,p[1]);add(t);Mp.coll.push({cx:p[0],cz:p[1],r:.26});}},
    nest(x){box(.9,.45,.7,MAT_WOOD,x,.5,BW+.45);box(.8,.1,.6,STD(TX(hayTex(),1,1)),x,.76,BW+.45);box(.9,.5,.1,MAT_DARKW,x,.25,BW+.45,false);sprites(eggSpr(),.6,.38,[{x,y:.78,z:BW+.55}],{});solid(x,BW+.45,.9,.7);},
    lantern(x,z){box(.05,H-2.5,.05,MAT_DARKW,x,2.5+(H-2.5)/2,z);const m=new THREE.Mesh(new THREE.BoxGeometry(.24,.3,.24),new THREE.MeshBasicMaterial({color:new THREE.Color(2,1.5,.6)}));m.position.set(x,2.36,z);ROOT.add(m);Mp.lampPos.push([x,2.3,z]);},
    millstone(x,z){const st=STD(TX(stoneTile(44),2,.5)),b=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.2,.55,18),st);b.position.set(x,.28,z);add(b);const r=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.36,18),st);r.position.set(x,.74,z);add(r);
      const hd=new THREE.Mesh(new THREE.BoxGeometry(1.6,.1,.12),MAT_DARKW);hd.position.set(.2,.24,0);r.add(hd);Mp.spin.push({o:r,ax:'y',v:.9});for(const s of [1,-1])box(.16,2.4,.16,MAT_DARKW,x+s*1.45,1.2,z);box(3.1,.16,.16,MAT_DARKW,x,2.4,z);
      const hp=new THREE.Mesh(new THREE.ConeGeometry(.55,.8,4),MAT_WOOD);hp.rotation.x=Math.PI;hp.rotation.y=Math.PI/4;hp.position.set(x,1.9,z);add(hp);box(.1,.7,.1,MAT_DARKW,x,1.25,z,false);Mp.coll.push({cx:x,cz:z,r:1.35});},
    gear(x,z,y){const gp=new THREE.Group();gp.position.set(x,1.5+y,z);gp.rotation.y=Math.PI/2;ROOT.add(gp);const rim=new THREE.Mesh(new THREE.TorusGeometry(.9,.1,6,20),MAT_DARKW);gp.add(rim);for(let i=0;i<4;i++){const sp=new THREE.Mesh(new THREE.BoxGeometry(1.8,.1,.1),MAT_WOOD);sp.rotation.z=i*Math.PI/4;gp.add(sp);}Mp.spin.push({o:gp,ax:'x',v:.6});},
    npc(kind,x,z,o){const c=mkChar(charSet(NPCK[kind]),x,z,Object.assign({kind},o));if(o.face)c.dir=o.face;Mp.npcs.push(c);},
  };
  D.build(k,Mp);glowPoints(Mp);
  Mp.anim=(dt,T)=>{for(const s of Mp.spin)s.o.rotation[s.ax]+=dt*s.v;const f=Math.floor(T*9)%3;for(const q of Mp.fires){if(q.m.material.map!==q.t[f])q.m.material.map=q.t[f];}};
  Mp.exit=()=>hero.z>L/2-.62&&Math.abs(hero.x)<.85&&hero.moving&&hero.dir==='down'?[D.out[0],D.out[1],'down']:null;
  return Mp;}
const BUILD={village:buildVillage,farm:buildFarm,forest:buildForest};
const buildMap=id=>BUILD[id]?BUILD[id]():buildInterior(id.slice(3));
const SPOT={bridge:['village',[0,9]],square:['village',[0,-4]],chief:['village',[0,-26.4]],bakery:['village',[-8,-14.6]],shop:['village',[12.6,-1.8]],smith:['village',[28,-13.2]],west:['village',[-30,12.2]],
  home:['farm',[-25,-12.5]],field:['farm',[3,-4.5]],barn:['farm',[-31,6]],mill:['farm',[18,-12]],forest:['forest',[30,.4]],stone:['forest',[-30,-.6]]};
for(const k of ['vhome1','shop','bakery','smith','vhome2','hut','chief','home','barn','coop','mill'])SPOT['in-'+k]=['in:'+k,[0,INTS[k].d/2-1.3]];
for(const [a2,b2] of [['jembatan','bridge'],['alun','square'],['ketua','chief'],['roti','bakery'],['toko','shop'],['pandai','smith'],['barat','west'],['rumah','home'],['ladang','field'],['kandang','barn'],['kincir','mill'],['hutan','forest'],['batu','stone']])SPOT[a2]=SPOT[b2];

/* ================= SAVE / LOAD (localStorage) ================= */
const SAVE_KEY='aetherion-willowmere-v1';
function saveGame(){try{if(!hero||!M)return;const d={v:1,day,tmin,hunger,tool,INV,HS,QUEST,field:{till:Array.from(FIELD.till),wet:Array.from(FIELD.wet),crop:FIELD.crop,stage:Array.from(FIELD.stage)},map:M.id,x:hero.x,z:hero.z};localStorage.setItem(SAVE_KEY,JSON.stringify(d));}catch(e){}}
function loadGame(){try{const d=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(!d||d.v!==1)return null;day=d.day;tmin=d.tmin;hunger=d.hunger;tool=d.tool||1;Object.assign(INV,d.INV);Object.assign(HS,d.HS);Object.assign(QUEST,d.QUEST);
  FIELD.till.set(d.field.till);FIELD.wet.set(d.field.wet);FIELD.stage.set(d.field.stage);d.field.crop.forEach((c,i)=>FIELD.crop[i]=c||'');return d;}catch(e){return null;}}
setInterval(()=>{if(hero&&!busy&&!Battle.active)saveGame();},20000);addEventListener('visibilitychange',()=>{if(document.hidden)saveGame();});
{let armed=0;$('resetb').onclick=()=>{if(!armed){armed=1;$('resetb').textContent='Click again to erase save';setTimeout(()=>{armed=0;$('resetb').textContent='New game';},4000);}else{try{localStorage.removeItem(SAVE_KEY);}catch(e){}location.hash='';location.reload();}};}

/* ================= SISTEM LADANG ================= */
const INV={gold:500,seed:{lobak:12,tomat:6,labu:4},crop:{lobak:3,tomat:3,labu:3},items:{'Healing Potion':2,'Honey Bread':1},water:30,mon:[],partner:-1};
const QUEST={step:0,bread:false};let tmin=360,hunger=70,night=0,hemi=null;
const HS={name:'Hero',lv:1,exp:0,hp:60,mhp:60,mp:20,mmp:20,atk:10,def:4,spd:6};
const bonus=()=>({atk:Math.max(0,INV.items['Iron Sword']?12:0,INV.items['Woodcutter’s Axe']?10:0,INV.items['Hunter’s Bow']?9:0),def:(INV.items['Wooden Shield']?6:0)+(INV.items['Iron Helm']?4:0)});
let day=1,tool=1;const TOOLS=['hand','hoe','can','lobak','tomat','labu'],TOOLN={hand:'Hand / Harvest',hoe:'Hoe',can:'Watering Can',lobak:'Turnip Seeds',tomat:'Tomato Seeds',labu:'Pumpkin Seeds'};
function fieldIdx(x,z){const tx=Math.floor(x-FB.x0),tz=Math.floor(z-FB.z0);if(tx<0||tz<0||tx>=FB.w||tz>=FB.h)return -1;return tz*FB.w+tx;}
function repaintTile(i){const g=fieldCanvas.getContext('2d');paintFieldTile(g,i%FB.w,Math.floor(i/FB.w),{till:FIELD.till[i],wet:FIELD.wet[i],crop:FIELD.crop[i],stage:FIELD.stage[i]});fieldTex.needsUpdate=true;}
const _m=new THREE.Matrix4(),_p=new THREE.Vector3(),_q=new THREE.Quaternion(),_s=new THREE.Vector3();
function updCrop(i){const cr=FIELD.crop[i],st=FIELD.stage[i];for(const k in cropMeshes){const on=cr&&k===cr+st;const im=cropMeshes[k];_p.set(FB.x0+(i%FB.w)+.5,0,FB.z0+Math.floor(i/FB.w)+.62);const s=on?1:0;_s.set(s,s,s);_m.compose(_p,_q,_s);im.setMatrixAt(i,_m);im.instanceMatrix.needsUpdate=true;}}
function facing(){const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[hero.dir];return[hero.x+d[0]*.8,hero.z+d[1]*.8];}
function useTool(){if(!hero||M.id!=='farm'||talking||shopOpen||bagOpen||monOpen||millOpen||busy)return;const [fx,fz]=facing(),k=TOOLS[tool],i=fieldIdx(fx,fz);
  if(k==='can'&&M.gh(fx,fz)<-5){INV.water=30;AudioSys.sfx('water');burst('drop',fx,-.6,fz,10);toast('Watering can refilled (30)');hud();return;}
  if(i<0){if(k!=='hand')toast('Use tools inside the field');AudioSys.sfx('deny');return;}
  const cx=FB.x0+(i%FB.w)+.5,cz=FB.z0+Math.floor(i/FB.w)+.5;
  if(k==='hoe'){if(FIELD.crop[i]){toast('There is a crop here');AudioSys.sfx('deny');return;}FIELD.till[i]=1;repaintTile(i);AudioSys.sfx('hoe');burst('dust',cx,.1,cz,12);tire(1.5);}
  else if(k==='can'){if(!INV.water){toast('Watering can is empty — refill at the river (east of the field)');AudioSys.sfx('deny');return;}if(!FIELD.till[i]){toast('Till the soil first');AudioSys.sfx('deny');return;}
    FIELD.wet[i]=1;INV.water--;repaintTile(i);AudioSys.sfx('water');burst('drop',cx,.6,cz,10);tire(.8);}
  else if(INV.seed[k]!=null){if(!FIELD.till[i]){toast('Till the soil first');AudioSys.sfx('deny');return;}if(FIELD.crop[i]){toast('Already planted');AudioSys.sfx('deny');return;}
    if(!INV.seed[k]){toast('Out of seeds — buy more at the Item Shop');AudioSys.sfx('deny');return;}INV.seed[k]--;FIELD.crop[i]=k;FIELD.stage[i]=0;repaintTile(i);updCrop(i);AudioSys.sfx('seed');tire(.5);}
  else if(k==='hand'){if(FIELD.crop[i]&&FIELD.stage[i]>=3){const c=FIELD.crop[i];INV.crop[c]++;FIELD.crop[i]='';FIELD.stage[i]=0;FIELD.till[i]=0;FIELD.wet[i]=0;repaintTile(i);updCrop(i);tire(.6);AudioSys.sfx('harvest');burst('leaf',cx,.6,cz,10);toast('+1 '+FOODN[c]+' (added to bag)');}
    else if(FIELD.crop[i]){toast('Not ready yet — water it and sleep to pass the day');}}
  hud();}
async function sleep(force){if(busy)return;busy=true;talking=null;$('dlg').classList.remove('show');if(shopOpen)closeShop();toggleBag(false);toggleMon(false);const f=$('fade');f.querySelector('span').textContent=force?'Midnight… you collapse into sleep':'Zzz…';f.classList.add('on');AudioSys.sfx('sleep');await new Promise(r=>setTimeout(r,1300));
  day++;tmin=360;hunger=Math.max(20,hunger-20);for(const w of WORK.values())w.count=0;HS.hp=HS.mhp;HS.mp=HS.mmp;for(const m of INV.mon){m.hp=m.mhp;m.mp=m.mmp;}let grown=0;for(let i=0;i<600;i++){if(FIELD.crop[i]&&FIELD.wet[i]&&FIELD.stage[i]<3){FIELD.stage[i]++;grown++;}FIELD.wet[i]=0;if(FIELD.till[i]&&!FIELD.crop[i])FIELD.till[i]=0;if(fieldCanvas)repaintTile(i);updCrop(i);}
  f.querySelector('span').textContent='Day '+day;await new Promise(r=>setTimeout(r,900));busy=false;
  if(M.id!=='in:home')await goMap('in:home',[-2.1,-1.4],'down');else{hero.x=-2.1;hero.z=-1.4;hero.dir='down';f.classList.remove('on');}
  saveGame();hud();toast(grown?grown+' crops grew overnight':'A bright morning. Don’t forget to water!');}

/* partikel kecil (debu, air, daun) */
const PART=[];let partPts;
function initParticles(){const n=120,pos=new Float32Array(n*3),col=new Float32Array(n*3);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));
  partPts=new THREE.Points(g,new THREE.PointsMaterial({size:.12,vertexColors:true,transparent:true,depthWrite:false}));partPts.frustumCulled=false;scene.add(partPts);for(let i=0;i<n;i++)PART.push({life:0});}
function burst(k,x,y,z,n){const C={dust:[.55,.38,.24],drop:[.55,.8,1],leaf:[.5,.8,.3]}[k];let c=0;for(const p of PART){if(p.life>0)continue;p.life=.5+Math.random()*.3;p.x=x+(Math.random()-.5)*.6;p.y=y;p.z=z+(Math.random()-.5)*.6;
    p.vx=(Math.random()-.5)*1.6;p.vy=k==='drop'?-1.5-Math.random():1.2+Math.random()*1.6;p.vz=(Math.random()-.5)*1.6;p.c=C;if(++c>=n)break;}}
function updParticles(dt){if(!partPts)return;const a=partPts.geometry.attributes.position.array,cl=partPts.geometry.attributes.color.array;
  PART.forEach((p,i)=>{if(p.life>0){p.life-=dt;p.vy-=6*dt;p.x+=p.vx*dt;p.y=Math.max(0,p.y+p.vy*dt);p.z+=p.vz*dt;a[i*3]=p.x;a[i*3+1]=p.y;a[i*3+2]=p.z;cl[i*3]=p.c[0];cl[i*3+1]=p.c[1];cl[i*3+2]=p.c[2];}else a[i*3+1]=-99;});
  partPts.geometry.attributes.position.needsUpdate=true;partPts.geometry.attributes.color.needsUpdate=true;}

/* ================= TOKO ================= */
const SHOPS={item:{title:'Item Shop',buy:[['seed:lobak','Turnip Seeds','Grows in 3 days. Sells for 45 G.',20],['seed:tomat','Tomato Seeds','Grows in 3 days. Sells for 70 G.',35],['seed:labu','Pumpkin Seeds','Grows in 3 days. Sells for 95 G.',45],['item:Healing Potion','Healing Potion','Restores 50 HP.',50],['item:Lantern','Lantern','For exploring caves.',80]],
    sell:[['crop:lobak','Turnip',45],['crop:tomat','Tomato',70],['crop:labu','Pumpkin',95]]},
  bakery:{title:'Bakery',buy:[['trade:Flour:Honey Bread:3','Trade Flour → 3 Honey Bread','Bring flour from the mill.',0],['item:Honey Bread','Honey Bread','Fullness +45, HP +20.',15]],sell:[]},
  weapon:{title:'Blacksmith',buy:[['item:Iron Sword','Iron Sword','ATK +12',320],['item:Hunter’s Bow','Hunter’s Bow','ATK +9, ranged',280],['item:Wooden Shield','Wooden Shield','DEF +6',160],['item:Iron Helm','Iron Helm','DEF +4',210],['item:Woodcutter’s Axe','Woodcutter’s Axe','ATK +10, can chop wood',260]],sell:[]}};
let shopOpen=null,shopTab='buy';
function invCount(key){const [t,n,o]=key.split(':');return t==='seed'?INV.seed[n]:t==='crop'?INV.crop[n]:t==='trade'?(INV.items[o]||0):(INV.items[n]||0);}
function openShop(id){shopOpen=id;shopTab='buy';renderShop();$('shop').classList.add('show');AudioSys.sfx('ui');}
function closeShop(){shopOpen=null;$('shop').classList.remove('show');}
function renderShop(){const S=SHOPS[shopOpen];$('shopT').textContent=S.title;$('shopG').textContent=INV.gold+' G';
  $('tabSell').style.display=S.sell.length?'':'none';$('tabBuy').classList.toggle('on',shopTab==='buy');$('tabSell').classList.toggle('on',shopTab==='sell');
  const list=$('shopL');list.innerHTML='';const rows=shopTab==='buy'?S.buy:S.sell;
  for(const r of rows){const li=document.createElement('li'),b=document.createElement('button');const name=r[1],price=shopTab==='buy'?r[3]:r[2],desc=shopTab==='buy'?r[2]:'You have: '+invCount(r[0]);
    li.innerHTML='<div><b></b><small></small></div><span class="pr"></span>';li.querySelector('b').textContent=name;li.querySelector('small').textContent=desc+(shopTab==='buy'?' · owned '+invCount(r[0]):'');li.querySelector('.pr').textContent=r[0].startsWith('trade:')?'1 Flour':price+' G';
    b.textContent=shopTab==='buy'?'Buy':'Sell';b.onclick=()=>{trade(r);};li.appendChild(b);list.appendChild(li);}}
function trade(r){const key=r[0],[t,n,o,q]=key.split(':');
  if(t==='trade'){if(!INV.items[n]){AudioSys.sfx('deny');toast('You have no '+n);return;}INV.items[n]--;INV.items[o]=(INV.items[o]||0)+(+q);QUEST.bread=true;toast('Traded '+n+' for '+q+' '+o);AudioSys.sfx('coin');renderShop();hud();return;}
  if(shopTab==='buy'){const pr=r[3];if(INV.gold<pr){AudioSys.sfx('deny');toast('Not enough gold');return;}INV.gold-=pr;if(t==='seed')INV.seed[n]++;else INV.items[n]=(INV.items[n]||0)+1;toast('Bought '+r[1]);}
  else{if(!INV.crop[n]){AudioSys.sfx('deny');toast('You have no '+r[1]);return;}INV.crop[n]--;INV.gold+=r[2];toast('Sold '+r[1]+' +'+r[2]+' G');}
  AudioSys.sfx('coin');renderShop();hud();}
$('tabBuy').onclick=()=>{shopTab='buy';renderShop();};$('tabSell').onclick=()=>{shopTab='sell';renderShop();};$('shopX').onclick=closeShop;

/* ================= TAS (BACKPACK) ================= */
let bagOpen=false;const ICONS={};const icon=n=>ICONS[n]||(ICONS[n]=itemIcon(n).toDataURL());const MONICON={};
function toggleBag(f){bagOpen=f==null?!bagOpen:f;$('bag').classList.toggle('show',bagOpen);if(bagOpen){renderBag();AudioSys.sfx('ui');}}
function gainExp(o,exp,isHero){o.exp+=exp;let up=0;while(o.exp>=20*o.lv){o.exp-=20*o.lv;o.lv++;up++;if(isHero){o.mhp+=8;o.mmp+=3;o.atk+=2;o.def+=1;o.spd+=.5;}else{o.mhp+=6;o.atk+=2;o.def+=1;o.mmp+=1;}o.hp=o.mhp;o.mp=o.mmp;}return up;}
function renderBag(){const B=$('bagB');B.innerHTML='';const bn=bonus();
  const sec=t=>{const h=document.createElement('h3');h.textContent=t;B.appendChild(h);const d=document.createElement('div');d.className='grid';B.appendChild(d);return d;};
  const cell=(d,img,name,qty,sub,btn,fn)=>{const c=document.createElement('div');c.className='cell';const i=document.createElement('img');i.src=img;i.alt='';c.appendChild(i);const t=document.createElement('div');const b=document.createElement('b');b.textContent=name+(qty!=null?' ×'+qty:'');t.appendChild(b);
    if(sub){const s=document.createElement('small');s.textContent=sub;t.appendChild(s);}c.appendChild(t);if(btn){const x=document.createElement('button');x.textContent=btn;x.onclick=fn;c.appendChild(x);}d.appendChild(c);};
  const st=document.createElement('p');st.className='hs';st.textContent='Hero Lv'+HS.lv+' · HP '+HS.hp+'/'+HS.mhp+' · MP '+HS.mp+'/'+HS.mmp+' · ATK '+HS.atk+(bn.atk?'+'+bn.atk:'')+' · DEF '+HS.def+(bn.def?'+'+bn.def:'')+' · EXP '+HS.exp+'/'+20*HS.lv+' · '+INV.gold+' G';B.appendChild(st);
  let d=sec('Harvest');let any=false;for(const k of ['lobak','tomat','labu'])if(INV.crop[k]>0){any=true;const fav=Object.values(MONS).find(m=>m.food===k);cell(d,icon(FOODN[k]),FOODN[k],INV.crop[k],fav.name+"'s favorite. Fullness +"+(k==='labu'?20:15),'Eat',()=>{INV.crop[k]--;eat(k==='labu'?20:15,0);});}
  if(!any){const e=document.createElement('small');e.textContent='Nothing yet. Harvest in the field with the Hand tool.';d.appendChild(e);}
  d=sec('Items');const HEAL={'Healing Potion':50},EQ={'Wheat Sack':'Grind it at the mill (west of the village)','Flour':'Trade for bread at the Bakery','Iron Sword':'ATK +12 (equipped)','Hunter’s Bow':'ATK +9','Woodcutter’s Axe':'ATK +10','Wooden Shield':'DEF +6 (equipped)','Iron Helm':'DEF +4 (equipped)','Lantern':'Lights up caves'};any=false;
  for(const [n,v] of Object.entries(INV.items)){if(!v)continue;any=true;if(n==='Honey Bread')cell(d,icon(n),n,v,'Fullness +45 · HP +20','Eat',()=>{INV.items[n]--;eat(45,20);});else if(HEAL[n])cell(d,icon(n),n,v,'Restores '+HEAL[n]+' HP','Use',()=>{if(HS.hp>=HS.mhp){toast('HP is already full');AudioSys.sfx('deny');return;}INV.items[n]--;HS.hp=Math.min(HS.mhp,HS.hp+HEAL[n]);AudioSys.sfx('heal');hud();});else cell(d,icon(n),n,v,EQ[n]||'');}
  if(!any){const e=document.createElement('small');e.textContent='Empty. Buy at the Item Shop or the Blacksmith.';d.appendChild(e);}
  d=sec('Tools & seeds');cell(d,icon('Hoe'),'Hoe',null,'Tills the soil');cell(d,icon('Watering Can'),'Watering Can',null,'Water '+INV.water+'/30');for(const k of ['lobak','tomat','labu'])cell(d,icon(FOODN[k]+' Seeds'),FOODN[k]+' Seeds',INV.seed[k],'');
  d=sec('Monster friends ('+INV.mon.length+'/6)');{const e=document.createElement('small');e.textContent=INV.mon.length?'Open the Monster window (N) to pick a partner and assign farm work.':'None yet. In battle choose "Feed" and throw a monster its favorite food.';d.appendChild(e);}}
function eat(h,hp){hunger=Math.min(100,hunger+h);if(hp)HS.hp=Math.min(HS.mhp,HS.hp+hp);AudioSys.sfx('harvest');toast('Yum! Fullness +'+h);hud();}

/* ================= JENDELA MONSTER & TUGAS LADANG ================= */
const JOBS={mochi:{id:'water',name:'Watering',desc:'Waters dry tiles that have seeds or crops'},jamoo:{id:'harvest',name:'Harvesting',desc:'Picks ripe crops into your bag'}};
const WORK=new Map();let monOpen=false;
function toggleMon(f){monOpen=f==null?!monOpen:f;$('mon').classList.toggle('show',monOpen);if(monOpen){renderMon();AudioSys.sfx('ui');}}
function renderMon(){const B=$('monB');B.innerHTML='';if(!INV.mon.length){const p=document.createElement('p');p.textContent='No monster friends yet. Head to Ashenwood Glade (west of your home), then in battle choose "Feed" and throw their favorite food: Mochi loves Turnips, Jamoo loves Tomatoes, Bunhorn loves Pumpkins.';B.appendChild(p);return;}
  INV.mon.forEach((m,i)=>{const J=JOBS[m.type],on=INV.partner===i,w=WORK.get(m),c=document.createElement('div');c.className='mc'+(on||m.job?' on':'');
    const im=document.createElement('img');im.src=MONICON[m.type]||(MONICON[m.type]=monSpr(m.type,0).toDataURL());im.alt='';c.appendChild(im);const d=document.createElement('div');
    const h=document.createElement('h4');h.textContent=m.name;const sm=document.createElement('small');sm.textContent='Lv'+m.lv+' · HP '+m.hp+'/'+m.mhp+' · ATK '+m.atk+' · DEF '+m.def;h.appendChild(sm);d.appendChild(h);
    const xp=document.createElement('div');xp.className='xp';const xi=document.createElement('i');xi.style.width=Math.round(m.exp/(20*m.lv)*100)+'%';xp.appendChild(xi);d.appendChild(xp);
    const p1=document.createElement('p');p1.textContent='Battle skill: '+MONS[m.type].skill.n+' · Favorite food: '+FOODN[MONS[m.type].food];d.appendChild(p1);
    const p2=document.createElement('p');p2.textContent=J?'Farm skill: '+J.name+' — '+J.desc+'. The more it works, the faster it levels up.':'Farm skill: none. A born fighter.';d.appendChild(p2);
    const st=document.createElement('p');st.className='st';st.textContent=on?'Fighting at your side as partner.':m.job&&J?('Working on the farm: '+J.name+(w&&w.st==='idle'?' (waiting for work)':'')+' · done '+(m.done||0)+' tiles'):'Resting.';d.appendChild(st);
    const row=document.createElement('div');row.className='row';const b1=document.createElement('button');b1.textContent=on?'Dismiss partner':'Make partner';if(on)b1.className='on';b1.onclick=()=>{if(on)INV.partner=-1;else{INV.partner=i;setJob(m,false);}AudioSys.sfx('ui');hud();renderMon();};row.appendChild(b1);
    if(J){const b2=document.createElement('button');b2.textContent=m.job?'Stop working':'Assign: '+J.name;if(m.job)b2.className='on';b2.onclick=()=>{if(m.job)setJob(m,false);else{if(INV.partner===i)INV.partner=-1;setJob(m,true);toast(m.name+' heads to the field for '+J.name.toLowerCase()+'.');}AudioSys.sfx('ui');hud();renderMon();};row.appendChild(b2);}
    d.appendChild(row);c.appendChild(d);B.appendChild(c);});}
function setJob(m,on){m.job=on&&JOBS[m.type]?JOBS[m.type].id:null;const w=WORK.get(m);if(!on&&w){if(w.m&&w.m.parent){w.m.parent.remove(w.m);w.sh.parent.remove(w.sh);}WORK.delete(m);}}
function jobTile(m,w){const id=m.job,taken=new Set();for(const [o,x] of WORK)if(o!==m&&x.tile>=0)taken.add(x.tile);let best=-1,bd=1e9,pri=0;
  const anyT=FIELD.till.some(v=>v);if(id==='till'&&(w.count||0)>=14+m.lv*4)return -1;
  for(let i=0;i<600;i++){if(taken.has(i))continue;let ok=0;const tx=i%FB.w,tz=Math.floor(i/FB.w);
    if(id==='water')ok=FIELD.till[i]&&!FIELD.wet[i]&&FIELD.crop[i]?1:0;else if(id==='harvest')ok=FIELD.crop[i]&&FIELD.stage[i]>=3?1:0;
    else if(!FIELD.till[i])ok=!anyT?(i===0?1:0):((tx>0&&FIELD.till[i-1])||(tx<FB.w-1&&FIELD.till[i+1])||(tz>0&&FIELD.till[i-FB.w])||(tz<FB.h-1&&FIELD.till[i+FB.w]))?1:0;
    if(!ok)continue;const d=Math.hypot(FB.x0+tx+.5-w.x,FB.z0+tz+.5-w.z);if(ok>pri||(ok===pri&&d<bd)){pri=ok;bd=d;best=i;}}
  return best;}
function updWorkers(dt){const farm=MAPS.farm,vis=M&&M.id==='farm';
  for(const m of INV.mon){if(!m.job)continue;let w=WORK.get(m);if(!w){w={x:FB.x0-2+Math.random()*3,z:FB.z0-1.6,tile:-1,st:'idle',t:.5,count:0,face:1,a:Math.random()*9};WORK.set(m,w);}
    if(farm&&!w.m){const geo=new THREE.PlaneGeometry(1.5,1.5);geo.translate(0,.75,0);w.tex=farm.monF[m.type];w.mat=new THREE.MeshLambertMaterial({map:w.tex[0],alphaTest:.5,side:THREE.DoubleSide});w.m=new THREE.Mesh(geo,w.mat);w.m.castShadow=true;
      w.m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:w.tex[0],alphaTest:.5,side:THREE.DoubleSide});w.sh=new THREE.Mesh(new THREE.PlaneGeometry(1.3,.6),new THREE.MeshBasicMaterial({map:SHADOW_TEX,transparent:true,depthWrite:false,opacity:.5}));w.sh.rotation.x=-Math.PI/2;farm.group.add(w.m);farm.group.add(w.sh);}
    w.a+=dt;
    if(w.st==='idle'){if((w.t-=dt)<=0){const i=jobTile(m,w);if(i>=0){w.tile=i;w.st='go';}else w.t=2.5;}}
    else if(w.st==='go'){const tx=FB.x0+(w.tile%FB.w)+.5,tz=FB.z0+Math.floor(w.tile/FB.w)+.35,dx=tx-w.x,dz=tz-w.z,d=Math.hypot(dx,dz),sp=(1.3+m.lv*.12)*dt;if(Math.abs(dx)>.05)w.face=dx>0?1:-1;
      if(d<=sp){w.x=tx;w.z=tz;w.st='work';w.t=Math.max(1,3.4-m.lv*.25);}else{w.x+=dx/d*sp;w.z+=dz/d*sp;}}
    else if((w.t-=dt)<=0){const i=w.tile,cx=FB.x0+(i%FB.w)+.5,cz=FB.z0+Math.floor(i/FB.w)+.5;let did=false;
      if(m.job==='water'&&FIELD.till[i]&&!FIELD.wet[i]&&FIELD.crop[i]){FIELD.wet[i]=1;did=true;if(vis){AudioSys.sfx('water');burst('drop',cx,.6,cz,8);}}
      else if(m.job==='harvest'&&FIELD.crop[i]&&FIELD.stage[i]>=3){INV.crop[FIELD.crop[i]]++;FIELD.crop[i]='';FIELD.stage[i]=0;FIELD.till[i]=0;FIELD.wet[i]=0;did=true;if(vis){AudioSys.sfx('harvest');burst('leaf',cx,.6,cz,8);}}
      else if(m.job==='till'&&!FIELD.till[i]){FIELD.till[i]=1;did=true;if(vis){AudioSys.sfx('hoe');burst('dust',cx,.1,cz,8);}}
      if(did){if(fieldCanvas)repaintTile(i);updCrop(i);w.count++;m.done=(m.done||0)+1;if(gainExp(m,2,false))toast(m.name+' reached Lv'+m.lv+' through hard work!');if(monOpen)renderMon();}
      w.tile=-1;w.st='idle';w.t=.5;}
    if(w.m&&vis){const f=w.st==='work'?Math.floor(w.a*6)%2:w.st==='go'?Math.floor(w.a*4)%2:Math.floor(w.a*1.5)%2,tx=w.tex[f];if(w.mat.map!==tx){w.mat.map=tx;w.m.customDepthMaterial.map=tx;}
      const hop=w.st==='go'?Math.abs(Math.sin(w.a*9))*.12:w.st==='work'?Math.abs(Math.sin(w.a*7))*.2:0;w.m.position.set(w.x,hop,w.z);w.m.quaternion.copy(camera.quaternion);w.m.scale.x=w.face;w.sh.position.set(w.x,.08,w.z);}}}

/* ================= QUEST, PENGGILINGAN, WAKTU ================= */
function give(n,q){INV.items[n]=(INV.items[n]||0)+q;}
function questText(){return['Meet Chief Oswin in the big house at the top of the village.','Bring 3 Turnips to Chief Oswin. ('+Math.min(3,INV.crop.lobak)+'/3)',
  INV.items['Wheat Sack']?'Grind the wheat sack at the Watermill (Home & Farm map).':INV.items['Flour']?'Trade the flour for bread at Hilda’s Bakery.':QUEST.bread?'Tell Chief Oswin the bread is done.':'Grind wheat, then trade the flour for bread at the Bakery.',
  'Bring 2 Tomatoes to Chief Oswin. ('+Math.min(2,INV.crop.tomat)+'/2)','Tame one monster in Ashenwood Forest, then see the Chief. ('+Math.min(1,INV.mon.length)+'/1)','Done! The Chief will still trade 3 Turnips for 1 Wheat Sack.'][QUEST.step];}
function chiefTalk(){const N='Chief Oswin',q=QUEST,done=()=>{AudioSys.sfx('catch');hud();};
  if(q.step===0)say(N,['Welcome to Willowmere, young one. I am Oswin, chief of this village.','The village pantry is running low. Could you bring me 3 Turnips from your field?','In return I’ll give you a sack of wheat. You can grind it into flour at the mill near your home.'],()=>{q.step=1;done();});
  else if(q.step===1){if(INV.crop.lobak>=3)say(N,['My, what fresh turnips! Thank you.','Here is a sack of wheat. Grind it at the Watermill, then take the flour to Hilda at the Bakery and trade it for bread.','And don’t forget to eat. A hungry traveler cannot run!'],()=>{INV.crop.lobak-=3;give('Wheat Sack',1);q.step=2;toast('Received: Wheat Sack ×1');done();});
    else say(N,['I’m still waiting for 3 Turnips. Plant, water, then sleep so they grow.']);}
  else if(q.step===2){if(q.bread)say(N,['So you’ve tasted Hilda’s bread? Splendid!','Here is a little something for your hard work.','When you can, bring me 2 Tomatoes. I’d like to make soup.'],()=>{INV.gold+=100;q.step=3;toast('Received: 100 G');done();});
    else say(N,['Grind your wheat at the mill near your home, then trade the flour for bread at Hilda’s Bakery.']);}
  else if(q.step===3){if(INV.crop.tomat>=2)say(N,['Ripe red tomatoes! Tonight’s soup will be delicious.','Please accept 150 G and two sacks of wheat.','One more thing: in Ashenwood Forest there are monsters you can tame with their favorite food. Try to befriend one.'],()=>{INV.crop.tomat-=2;INV.gold+=150;give('Wheat Sack',2);q.step=4;toast('Received: 150 G and Wheat Sack ×2');done();});
    else say(N,['I’m waiting on 2 Tomatoes for my soup.']);}
  else if(q.step===4){if(INV.mon.length)say(N,['Oh! You’ve made a monster friend. Wonderful.','They are handy on the farm too. Open the Monster window and give them a job.','Here are some pumpkin seeds and supplies.'],()=>{INV.seed.labu+=5;INV.gold+=100;give('Wheat Sack',1);q.step=5;toast('Received: Pumpkin Seeds ×5, 100 G, Wheat Sack ×1');done();});
    else say(N,['Throw a monster its favorite food in battle: Mochi loves Turnips, Jamoo loves Tomatoes, Bunhorn loves Pumpkins.']);}
  else{if(INV.crop.lobak>=3)say(N,['More turnips? Of course, here is a sack of wheat.'],()=>{INV.crop.lobak-=3;give('Wheat Sack',1);toast('Received: Wheat Sack ×1');done();});else say(N,['This village is lucky to have you. Bring 3 Turnips anytime and I’ll trade a sack of wheat.']);}}
let millOpen=false,milling=false;
function millText(){$('millT').textContent='Wheat Sacks: '+(INV.items['Wheat Sack']||0)+' · Flour: '+(INV.items['Flour']||0);}
async function openMill(){if(busy)return;const f=$('fade');f.querySelector('span').textContent='';f.classList.add('on');AudioSys.sfx('whoosh');await new Promise(r=>setTimeout(r,350));millOpen=true;millText();$('millbar').firstChild.style.width='0';$('mill').classList.add('show');f.classList.remove('on');}
function closeMill(){if(milling)return;millOpen=false;$('mill').classList.remove('show');}
$('millX').onclick=closeMill;$('millGo').onclick=async()=>{if(milling)return;if(!INV.items['Wheat Sack']){AudioSys.sfx('deny');toast('No wheat sacks. Ask Chief Oswin.');return;}milling=true;const bar=$('millbar').firstChild;
  for(let i=1;i<=10;i++){bar.style.width=i*10+'%';if(i%2)AudioSys.sfx('hoe');await new Promise(r=>setTimeout(r,180));}INV.items['Wheat Sack']--;give('Flour',1);AudioSys.sfx('harvest');toast('Wheat ground into Flour ×1');bar.style.width='0';milling=false;millText();hud();};
const LKEY=[[6,[1,.8,.6],1.9,.8,[1,.9,.8]],[9,[1,.886,.72],2.6,.95,[1,1,1]],[15.5,[1,.886,.72],2.6,.95,[1,1,1]],[18,[1,.6,.34],1.9,.76,[1.06,.78,.6]],[19.8,[.46,.56,.9],.95,.6,[.42,.5,.82]],[24,[.4,.5,.88],.8,.55,[.34,.42,.76]]];
function dayLight(){const h=tmin/60;let i=0;while(i<LKEY.length-2&&h>LKEY[i+1][0])i++;const A=LKEY[i],B=LKEY[i+1],k=clampN((h-A[0])/(B[0]-A[0]),0,1),L=(a,b)=>a+(b-a)*k;
  sun.color.setRGB(L(A[1][0],B[1][0]),L(A[1][1],B[1][1]),L(A[1][2],B[1][2]));sun.intensity=L(A[2],B[2]);hemi.intensity=L(A[3],B[3]);
  const t=[0,1,2].map(j=>L(A[4][j],B[4][j]));BGU.uDay.value.set(t[0],t[1],t[2]);scene.fog.color.setRGB(FOGC.r*t[0],FOGC.g*t[1],FOGC.b*t[2]);night=clampN((h-17.6)/2,0,1);BGU.uNight.value=night;
  if(M.indoor){sun.color.setRGB(1,.86,.68);sun.intensity=1.5;hemi.intensity=1.05;BGU.uDay.value.set(0,0,0);BGU.uNight.value=0;scene.fog.color.setRGB(.03,.025,.04);}}
let lastMin=-1,wasHungry=false;
function clockText(){const h=Math.floor(tmin/60)%24,m=Math.floor(tmin%60/10)*10,ph=tmin<660?'Morning':tmin<900?'Noon':tmin<1110?'Evening':'Night';return'Day '+day+' · '+String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+' '+ph;}
function tire(v){hunger=Math.max(0,hunger-v);}
function updTime(dt){tmin+=dt*60/42;hunger=Math.max(0,hunger-dt*100/((hero.moving?(hero.run?9:15):40)*42));const mm=Math.floor(tmin/10);if(mm!==lastMin){lastMin=mm;$('day').textContent=clockText();const hg=$('hung');hg.textContent=hunger<=0?'Hungry!':'Fullness '+Math.round(hunger)+'%';hg.classList.toggle('low',hunger<20);$('questT').textContent=questText();}
  if(hunger<=0&&!wasHungry){wasHungry=true;toast('You’re hungry! You can only walk. Eat bread or crops from your Bag (B).');AudioSys.sfx('deny');}else if(hunger>0)wasHungry=false;
  if(tmin>=1440&&!busy&&!talking)sleep(true);dayLight();}
let GLOWT=null;function glowTex(){if(GLOWT)return GLOWT;const c=cv(64,64),x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,236,170,1)');gr.addColorStop(.25,'rgba(255,190,90,.55)');gr.addColorStop(1,'rgba(255,160,60,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return GLOWT=TX(c,null,null,{smooth:1,nomip:1});}
function glowPoints(Mp){const P=Mp.lampPos;if(!P||!P.length)return;const pos=new Float32Array(P.length*3);P.forEach((p,i)=>{pos[i*3]=p[0];pos[i*3+1]=p[1];pos[i*3+2]=p[2];});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  Mp.glow=new THREE.Points(g,new THREE.PointsMaterial({map:glowTex(),size:Mp.indoor?2.6:5.2,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));Mp.glow.frustumCulled=false;ROOT.add(Mp.glow);
  if(!Mp.indoor){const im=new THREE.InstancedMesh(new THREE.PlaneGeometry(9,9),new THREE.MeshBasicMaterial({map:glowTex(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0,color:new THREE.Color(1,.72,.38)}),P.length),Mx=new THREE.Matrix4(),Q=new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2,0,0)),S=new THREE.Vector3(1,1,1),V=new THREE.Vector3();
    P.forEach((p,i)=>{V.set(p[0],p[3]!=null?p[3]:p[1]-1.4,p[2]);Mx.compose(V,Q,S);im.setMatrixAt(i,Mx);});im.frustumCulled=false;ROOT.add(im);Mp.pool=im;}}
function fireflies(Mp,n,x0,x1,z0,z1){const pos=new Float32Array(n*3),col=new Float32Array(n*3),base=[];for(let i=0;i<n;i++)base.push([x0+Math.random()*(x1-x0),.5+Math.random()*2.2,z0+Math.random()*(z1-z0),Math.random()*9]);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));
  const pts=new THREE.Points(g,new THREE.PointsMaterial({map:glowTex(),size:.85,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));pts.frustumCulled=false;pts.visible=false;ROOT.add(pts);Mp.ff={pts,base};}
function updNight(T){const k=M.indoor?1:night;if(M.glow)M.glow.material.opacity=k*(M.indoor?.8:.95)*(.92+.08*Math.sin(T*9));if(M.pool)M.pool.material.opacity=night*.5;
  const F=M.ff;if(F){F.pts.visible=night>.03;if(F.pts.visible){const a=F.pts.geometry.attributes.position.array,c=F.pts.geometry.attributes.color.array;F.base.forEach((b,i)=>{const ph=b[3];a[i*3]=b[0]+Math.sin(T*.5+ph)*1.4+Math.sin(T*.23+ph*2)*.8;a[i*3+1]=b[1]+Math.sin(T*.8+ph*3)*.5;a[i*3+2]=b[2]+Math.cos(T*.4+ph*1.7)*1.4;
        const f=night*Math.pow(Math.max(0,Math.sin(T*1.8+ph*4)),2);c[i*3]=f*.75;c[i*3+1]=f;c[i*3+2]=f*.25;});F.pts.geometry.attributes.position.needsUpdate=true;F.pts.geometry.attributes.color.needsUpdate=true;}}
  // tiga lampu titik terdekat
  const L=M.lampPos||[];const near=k>.02?L.map(p=>[Math.hypot(p[0]-hero.x,p[2]-hero.z),p]).sort((a,b)=>a[0]-b[0]):[];
  PLS.forEach((pl,i)=>{const e=near[i];if(e&&e[0]<26){pl.position.set(e[1][0],e[1][1]+(M.indoor?0:.3),e[1][2]+.4);pl.intensity=(M.indoor?9:26)*k*(.94+.06*Math.sin(T*8+i));}else pl.intensity=0;});}
const PLS=[];
$('monb').onclick=()=>toggleMon();$('monX').onclick=()=>toggleMon(false);
$('bagb').onclick=()=>toggleBag();$('bagX').onclick=()=>toggleBag(false);

/* ================= PERTEMUAN MONSTER ================= */
async function startBattle(c){if(busy||Battle.active)return;busy=true;hero.moving=false;const f=$('fade');f.querySelector('span').textContent='!';f.classList.add('on');AudioSys.sfx('encounter');await new Promise(r=>setTimeout(r,420));
  const T=['mochi','jamoo','tanduk'],types=[c.kind];if(Math.random()<.5)types.push(T[Math.random()*3|0]);if(HS.lv>=3&&Math.random()<.45)types.push(T[Math.random()*3|0]);
  const enemies=types.map(t=>mkMon(t,Math.max(1,Math.min(9,HS.lv-1+(Math.random()*2|0)))));const partner=INV.partner>=0?INV.mon[INV.partner]:null;
  AudioSys.mode('battle');const pr=Battle.start({hero:HS,partner,enemies,items:INV.items,crops:INV.crop,bonus:bonus(),canCatch:n=>INV.mon.length+n<6});f.classList.remove('on');
  const r=await pr;AudioSys.mode('field');const msg=[];
  if(r.win){INV.gold+=r.gold;if(gainExp(HS,r.exp,true))msg.push('Hero reached Lv'+HS.lv+'!');if(partner&&partner.hp>0&&gainExp(partner,r.exp,false))msg.push(partner.name+' reached Lv'+partner.lv+'!');}
  for(const m of r.captured){INV.mon.push(m);if(INV.partner<0){INV.partner=INV.mon.length-1;msg.push(m.name+' is now your partner!');}else msg.push(m.name+' joined your monster friends.');}
  if(HS.hp<=0)HS.hp=1;if(partner&&partner.hp<=0)partner.hp=1;
  if(r.captured.length&&monOpen)renderMon();
  if(r.fled){c.cool=5;}else if(!r.lose){c.dead=true;c.resp=45;c.m.visible=false;c.sh.visible=false;}
  keys.KeyW=keys.KeyA=keys.KeyS=keys.KeyD=keys.ArrowUp=keys.ArrowDown=keys.ArrowLeft=keys.ArrowRight=false;busy=false;last=performance.now();hud();
  if(r.lose){HS.hp=HS.mhp;HS.mp=HS.mmp;for(const m of INV.mon){m.hp=m.mhp;m.mp=m.mmp;}await goMap('in:home',[-2.1,-1.4],'down');toast('You were carried home to rest…');}
  else if(msg.length)toast(msg.join(' '));}

/* ================= HUD, DIALOG, TOAST ================= */
function hud(){$('gold').textContent=INV.gold+' G';$('day').textContent=clockText();$('questT').textContent=questText();const hg=$('hung');hg.textContent=hunger<=0?'Hungry!':'Fullness '+Math.round(hunger)+'%';hg.classList.toggle('low',hunger<20);
  const farm=M&&M.id==='farm';$('bar').classList.toggle('show',farm);$('btnUse').style.display=farm?'':'none';
  document.querySelectorAll('#bar button').forEach((b,i)=>{b.classList.toggle('on',i===tool);const k=TOOLS[i],n=k==='can'?INV.water:INV.seed[k]!=null?INV.seed[k]:'';b.querySelector('em').textContent=n===''?'':n;});
  $('toolN').textContent=TOOLN[TOOLS[tool]];
  const pt=INV.partner>=0?INV.mon[INV.partner]:null;$('invL').textContent='Lv'+HS.lv+' · HP '+HS.hp+'/'+HS.mhp+(pt?' · '+pt.name+' Lv'+pt.lv:'');if(bagOpen)renderBag();}
let toastT=0;function toast(t){$('toast').textContent=t;$('toast').classList.add('show');toastT=2.2;}
let talking=null,lineI=0;
function say(name,lines,onEnd){talking={name,lines,onEnd};lineI=0;$('dname').textContent=name;$('dtext').textContent=lines[0];$('dlg').classList.add('show');}
function nearNPC(){let b=null,bd=1.9;for(const n of M.npcs){const d=Math.hypot(n.x-hero.x,n.z-hero.z);if(d<bd){bd=d;b=n;}}return b;}
function nearInter(){let b=null,bd=9;for(const o of M.inter){const d=Math.hypot(o.x-hero.x,o.z-hero.z);if(d<o.r&&d<bd){bd=d;b=o;}}return b;}
function talk(){if(!hero||busy)return;if(millOpen){closeMill();return;}if(monOpen){toggleMon(false);return;}if(bagOpen){toggleBag(false);return;}if(shopOpen){closeShop();return;}
  if(talking){lineI++;if(lineI>=talking.lines.length){const cb=talking.onEnd;talking=null;$('dlg').classList.remove('show');if(cb)cb();return;}$('dtext').textContent=talking.lines[lineI];return;}
  const n=nearNPC();if(n){n.moving=false;const dx=hero.x-n.x,dz=hero.z-n.z;n.dir=Math.abs(dx)>Math.abs(dz)?(dx>0?'right':'left'):(dz>0?'down':'up');n.talkT=4;
    AudioSys.sfx('ui');if(n.act){n.act();return;}say(n.name||'Villager',n.lines,n.shop?()=>openShop(n.shop):null);return;}
  const o=nearInter();if(o){AudioSys.sfx('ui');o.act();}}

/* ================= LATAR & PASCA ================= */
const bgScene=new THREE.Scene(),bgCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);let BGU;
function buildBG(){const tc=TX(bgClouds(),1,1,{smooth:1}),tm=TX(bgMountains(),1,1,{smooth:1}),tf=TX(bgForest(),1,1,{smooth:1});
  BGU={tC:{value:tc},tM:{value:tm},tF:{value:tf},uEdge:{value:.6},uAsp:{value:innerWidth/innerHeight},uX:{value:0},uT:{value:0},uDay:{value:new THREE.Vector3(1,1,1)},uNight:{value:0}};
  const mat=new THREE.ShaderMaterial({uniforms:BGU,depthWrite:false,depthTest:false,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 vUv;uniform sampler2D tC,tM,tF;uniform float uEdge,uAsp,uX,uT,uNight;uniform vec3 uDay;
    vec4 L(sampler2D t,float ar,float bottom,float hgt,float px,float drift){float v=(vUv.y-bottom)/hgt;if(v<0.||v>1.)return vec4(0.);float u=vUv.x*uAsp/(hgt*ar)+uX*px+drift;return texture2D(t,vec2(u,v));}
    void main(){float e=uEdge;vec3 top=vec3(.10,.24,.52),mid=vec3(.36,.58,.82),hor=vec3(.78,.84,.84);
      float k=clamp((vUv.y-e)/max(.05,1.-e),0.,1.);vec3 c=mix(hor,mid,smoothstep(0.,.45,k));c=mix(c,top,smoothstep(.4,1.,k));
      vec4 cl=L(tC,3.2,e+.2,.36,.02,uT*.004);c=mix(c,cl.rgb,cl.a*.95);vec4 cl2=L(tC,3.2,e+.06,.22,.03,uT*.007+.37);c=mix(c,cl2.rgb*vec3(1.,.98,.95),cl2.a*.7);
      vec4 m=L(tM,4.,e-.06,.30,.04,0.);c=mix(c,m.rgb,m.a);c=mix(c,hor,smoothstep(e+.06,e-.06,vUv.y)*.35);vec4 f=L(tF,8.,e-.1,.13,.09,0.);c=mix(c,f.rgb,f.a);vec2 sg=floor(vec2(vUv.x*uAsp,vUv.y)*150.);float sh=fract(sin(dot(sg,vec2(12.9898,78.233)))*43758.5453);float st=step(.993,sh)*smoothstep(e+.06,e+.3,vUv.y)*(.6+.4*sin(uT*2.+sh*40.));
      float md=length(vec2((vUv.x-.8)*uAsp,vUv.y-.86));float moon=smoothstep(.05,.044,md)+.3*smoothstep(.24,0.,md);
      gl_FragColor=vec4(c*uDay+uNight*(st*vec3(.9,.95,1.)+moon*vec3(1.,.96,.82)),1.);}`});
  bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat));}
const TiltShader={uniforms:{tDiffuse:{value:null},dir:{value:new THREE.Vector2(1,0)},focus:{value:.4},band:{value:.12},amount:{value:2.2},res:{value:new THREE.Vector2(1,1)}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 dir,res;uniform float focus,band,amount;varying vec2 vUv;
  void main(){float d=abs(vUv.y-focus);float k=smoothstep(band,band+.32,d)*amount;if(k<.05){gl_FragColor=texture2D(tDiffuse,vUv);return;}
    vec4 s=vec4(0.);float tot=0.;for(int i=-3;i<=3;i++){float w=exp(-float(i*i)/5.);s+=texture2D(tDiffuse,vUv+dir*float(i)*k*1.5/res)*w;tot+=w;}gl_FragColor=s/tot;}`};
const GradeShader={uniforms:{tDiffuse:{value:null},uT:{value:0},uAsp:{value:1},uRay:{value:1}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D tDiffuse;uniform float uT,uAsp,uRay;varying vec2 vUv;
  void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;vec2 p=vec2(vUv.x*uAsp,vUv.y);float a=p.x*.82+p.y*.57;float ray=0.;
    for(int i=0;i<4;i++){float fi=float(i);float w=.035+.02*fi;float x=fract(a*.9+fi*.29+sin(uT*.07+fi)*.015);ray+=smoothstep(w,0.,abs(x-.5))*(.5+.5*sin(uT*.4+fi*2.));}
    float mask=smoothstep(.15,1.,vUv.y)*smoothstep(1.4,.2,vUv.x*uAsp*.6+(1.-vUv.y));c+=vec3(1.,.9,.7)*ray*mask*.05*uRay;
    c*=vec3(1.05,1.,.93);float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,1.12);vec2 q=vUv-.5;q.x*=uAsp*.75;c*=clamp(1.-dot(q,q)*.75,0.,1.);gl_FragColor=vec4(c,1.);}`};
let composer,tiltH,tiltV,grade,bloom,sun,hero,leaves;
function buildPost(){composer=new EffectComposer(renderer);composer.setPixelRatio(DPR);composer.setSize(innerWidth,innerHeight);
  composer.addPass(new RenderPass(bgScene,bgCam));const rp=new RenderPass(scene,camera);rp.clear=false;composer.addPass(rp);
  tiltH=new ShaderPass(TiltShader);tiltV=new ShaderPass(TiltShader);tiltV.uniforms.dir.value.set(0,1);composer.addPass(tiltH);composer.addPass(tiltV);
  bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.32,.55,.9);composer.addPass(bloom);grade=new ShaderPass(GradeShader);composer.addPass(grade);composer.addPass(new OutputPass());onResize();}

/* ================= PINDAH PETA ================= */
let busy=false;
async function goMap(id,pos,dir){if(busy)return;busy=true;const f=$('fade');f.querySelector('span').textContent='';f.classList.add('on');AudioSys.sfx('whoosh');await new Promise(r=>setTimeout(r,450));
  if(M)M.group.visible=false;
  if(!MAPS[id]){f.querySelector('span').textContent='Loading…';$('loading').classList.remove('done');await tick();MAPS[id]=await buildMap(id);$('loading').classList.add('done');}
  M=MAPS[id];ROOT=M.group;M.group.visible=true;hero.x=pos[0];hero.z=pos[1];hero.y=M.gh(pos[0],pos[1]);hero.dir=dir||hero.dir;tgt.set(hero.x,hero.y+.9,hero.z-1.2);
  if(cursor)cursor.visible=false;hud();showZone();saveGame();await new Promise(r=>setTimeout(r,150));f.classList.remove('on');busy=false;}
function showZone(){$('zs').textContent=M.zone[0];$('zb').textContent=M.zone[1];const z=$('zone');z.classList.remove('show');void z.offsetWidth;z.classList.add('show');clearTimeout(showZone.t);showZone.t=setTimeout(()=>z.classList.remove('show'),3800);}

/* ================= INPUT ================= */
const keys={};let zoom=2,zoomT=2;const ZD={2:21,1:31,.5:46};
const firstGesture=()=>AudioSys.start();addEventListener('pointerdown',firstGesture);addEventListener('keydown',firstGesture);
addEventListener('keydown',e=>{if(Battle.active)return;keys[e.code]=true;if(e.code==='KeyB'||e.code==='KeyI'){toggleMon(false);toggleBag();return;}if(e.code==='KeyN'){toggleBag(false);toggleMon();return;}if(e.code==='KeyH'){$('help').classList.toggle('hide');return;}if(e.code==='KeyZ')setZoom(zoomT===2?1:zoomT===1?.5:2);
  const dg=/^Digit([1-6])$/.exec(e.code);if(dg){tool=+dg[1]-1;hud();AudioSys.sfx('ui');}
  if(e.code==='KeyE'||e.code==='Enter'){talk();e.preventDefault();}
  if(e.code==='Space'||e.code==='KeyF'){if(talking||shopOpen)talk();else if(M&&M.id==='farm')useTool();else talk();e.preventDefault();}
  if(e.code==='Escape'){if(shopOpen)closeShop();if(bagOpen)toggleBag(false);if(monOpen)toggleMon(false);if(millOpen)closeMill();}
  if(e.code==='KeyM')toggleSound();if(e.code==='KeyT')toggleTilt();if(e.code==='KeyP')postOn=!postOn;
  if(e.code==='KeyK'){renderer.shadowMap.enabled=!renderer.shadowMap.enabled;scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true);});}});
addEventListener('keyup',e=>{keys[e.code]=false;});
addEventListener('wheel',e=>{if(shopOpen)return;setZoom(e.deltaY>0?(zoomT===2?1:.5):(zoomT===.5?1:2));},{passive:true});
function setZoom(z){zoomT=z;document.querySelectorAll('#zoom button').forEach(b=>b.classList.toggle('on',+b.dataset.z===z));}
document.querySelectorAll('#zoom button').forEach(b=>b.onclick=()=>setZoom(+b.dataset.z));
let tiltOn=true;function toggleTilt(){tiltOn=!tiltOn;$('tiltb').textContent='Tilt-shift: '+(tiltOn?'ON':'OFF');}$('tiltb').onclick=toggleTilt;
function toggleSound(){AudioSys.start();const on=AudioSys.toggle();$('sndb').textContent='Music & sound: '+(on?'ON':'OFF');}$('sndb').onclick=toggleSound;
const pad={x:0,z:0};document.querySelectorAll('#pad button').forEach(b=>{const [x,z]=b.dataset.v.split(',').map(Number);
  const on=e=>{e.preventDefault();pad.x=x;pad.z=z;},off=e=>{e.preventDefault();if(pad.x===x&&pad.z===z){pad.x=0;pad.z=0;}};
  b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointerleave',off);b.addEventListener('pointercancel',off);});
$('btnE').onclick=()=>talk();$('btnUse').onclick=()=>useTool();let runBtn=false;$('btnRun').onclick=()=>{runBtn=!runBtn;$('btnRun').classList.toggle('on',runBtn);};
document.querySelectorAll('#bar button').forEach((b,i)=>{b.querySelector('img').src=toolIcon(TOOLS[i]).toDataURL();b.onclick=()=>{tool=i;hud();AudioSys.sfx('ui');};});
$('dlg').addEventListener('click',()=>talk());

/* ================= LOOP ================= */
const tgt=new THREE.Vector3(0,0,10),tmpV=new THREE.Vector3();let bootT=performance.now(),last=performance.now(),fpsA=60,fpsT=0,envT=0,qT=0,qLow=0,postOn=true;
function update(dt){const T=U.time.value+=dt;
  let ix=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+pad.x,iz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+pad.z;
  if(talking||shopOpen||busy||bagOpen||monOpen||millOpen){ix=0;iz=0;}const run=(keys.ShiftLeft||keys.ShiftRight||runBtn)&&hunger>0;const l=Math.hypot(ix,iz);hero.moving=l>0;hero.run=run;hero.t+=dt;
  if(l>0){ix/=l;iz/=l;const sp=(run?5.6:3.3)*dt;tryMove(hero,hero.x+ix*sp,hero.z+iz*sp,.32);hero.dir=Math.abs(ix)>Math.abs(iz)?(ix>0?'right':'left'):(iz>0?'down':'up');}
  hero.y+=(groundH(hero.x,hero.z)-hero.y)*Math.min(1,dt*18);setFrame(hero);
  for(const n of M.npcs){n.t+=dt;if(n.talkT>0)n.talkT-=dt;
    if(talking&&talking.name===n.name){}else if(n.wander>0&&!(n.talkT>0)){if(n.moving){const dx=n.tx-n.x,dz=n.tz-n.z,d=Math.hypot(dx,dz),sp=(n.speed||1.4)*dt;
        if(d<.08){n.moving=false;n.wait=1.5+Math.random()*3.5;}else{const ok=tryMove(n,n.x+dx/d*Math.min(sp,d),n.z+dz/d*Math.min(sp,d),.3);if(!ok||Math.hypot(hero.x-n.x,hero.z-n.z)<.7){n.moving=false;n.wait=1;}
          n.dir=Math.abs(dx)>Math.abs(dz)?(dx>0?'right':'left'):(dz>0?'down':'up');}}
      else if((n.wait-=dt)<0){const a=Math.random()*6.283,r=Math.random()*n.wander;n.tx=n.home[0]+Math.cos(a)*r;n.tz=n.home[1]+Math.sin(a)*r;n.moving=true;}}
    else if(n.face&&!(n.talkT>0))n.dir=n.face;
    n.y=groundH(n.x,n.z);setFrame(n);}
  // petunjuk interaksi
  let hint='';if(!talking&&!shopOpen&&!busy){const n=nearNPC();if(n)hint=n.shop?'E · '+SHOPS[n.shop].title:'E · Talk';else{const o=nearInter();if(o)hint='E · '+o.label;}}
  $('hint').textContent=hint;$('hint').classList.toggle('show',!!hint);
  // kursor petak ladang
  if(M.id==='farm'&&cursor){const [fx,fz]=facing(),i=fieldIdx(fx,fz);if(i>=0&&!talking){cursor.visible=true;cursor.position.set(FB.x0+(i%FB.w)+.5,.1,FB.z0+Math.floor(i/FB.w)+.5);cursor.material.opacity=.7+.3*Math.sin(T*6);}else cursor.visible=false;}
  // kamera
  zoom+=(zoomT-zoom)*Math.min(1,dt*5);const dist=zoom>=1?ZD[1]+(ZD[2]-ZD[1])*(zoom-1):ZD[.5]+(ZD[1]-ZD[.5])*(zoom-.5)/.5;
  const C=M.cam,want=tmpV.set(clampN(hero.x,C[0],C[1]),hero.y+.9,clampN(hero.z,C[2],C[3])-1.2);tgt.lerp(want,1-Math.exp(-dt*5));
  const pitch=THREE.MathUtils.degToRad(25.5);camera.position.set(tgt.x,tgt.y+Math.sin(pitch)*dist,tgt.z+Math.cos(pitch)*dist);camera.lookAt(tgt);camera.updateMatrixWorld();
  sun.target.position.set(tgt.x,0,tgt.z-4);sun.position.set(tgt.x-16,30,tgt.z+12);
  updTime(dt);updWorkers(dt);updNight(T);leaves.visible=!M.indoor;
  M.anim(dt,T);updSmoke(M,T,dt);updParticles(dt);
  {const p=leaves.geometry.attributes.position,a=p.array;for(let i=0;i<p.count;i++){a[i*3]+=(.6+Math.sin(T+i)*.4)*dt;a[i*3+1]-=(.35+(i%5)*.06)*dt;a[i*3+2]+=Math.sin(T*.8+i*1.3)*.4*dt;
      if(a[i*3+1]<tgt.y-1||Math.abs(a[i*3]-tgt.x)>18){a[i*3]=tgt.x-16+Math.random()*28;a[i*3+1]=tgt.y+3+Math.random()*7;a[i*3+2]=tgt.z-12+Math.random()*20;}}p.needsUpdate=true;}
  // audio lingkungan
  if((envT-=dt)<0){envT=.35;const wd=M.waterD(hero.x,hero.z),w=clampN(1-wd/11,0,1);let td=99;for(const t of M.trees){const d=Math.hypot(t[0]-hero.x,t[1]-hero.z);if(d<td)td=d;}
    const b=M.indoor?.03:(.3+.7*clampN(1-(td-3)/14,0,1))*(1-night*.7);let cow=0,ch=0;if(M.id==='farm'){for(const c of M.critters){const d=Math.hypot(c.x-hero.x,c.z-hero.z);if(c.kind==='cow')cow=Math.max(cow,clampN(1-d/18,0,1));else ch=Math.max(ch,clampN(1-d/14,0,1));}}
    AudioSys.env(w,b,cow,ch);}
  if(toastT>0&&(toastT-=dt)<=0)$('toast').classList.remove('show');
  // keluar peta
  if(!busy&&M.exit){const e=M.exit();if(e)goMap(e[0],e[1],e[2]);}
  scene.fog.near=dist+14;scene.fog.far=dist+120;tmpV.set(tgt.x,1.6,M.edgeZ).project(camera);BGU.uEdge.value=tmpV.y*.5+.5;BGU.uX.value=camera.position.x;BGU.uT.value=T;
  tmpV.set(hero.x,hero.y+.8,hero.z).project(camera);const fy=tmpV.y*.5+.5;
  const amt=tiltOn?(zoom>=1?1.6+.8*(zoom-1):1.2+.4*(zoom-.5)/.5):0;for(const p of [tiltH,tiltV]){p.uniforms.focus.value=fy;p.uniforms.amount.value=amt;p.enabled=amt>0;}
  grade.uniforms.uT.value=T;grade.uniforms.uRay.value=M.indoor?0:1-night;}
function frame(now){requestAnimationFrame(frame);if(Battle.active){last=now;return;}let dt=(now-last)/1000;last=now;if(dt>.1)dt=.1;if(dt<=0)return;
  if((qT+=dt)>3&&performance.now()-bootT>7000){qT=0;if(fpsA<40&&qLow<4){qLow++;
      if(qLow===1){DPR=Math.min(DPR,.8);renderer.setPixelRatio(DPR);composer.setPixelRatio(DPR);onResize();}
      else if(qLow===2){bloom.enabled=false;}
      else if(qLow===3){sun.shadow.mapSize.set(1024,1024);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
      else if(qLow===4){DPR=.62;renderer.setPixelRatio(DPR);composer.setPixelRatio(DPR);onResize();}}}
  update(dt);if(postOn)composer.render(dt);else renderer.render(scene,camera);
  fpsA=fpsA*.95+(1/dt)*.05;if((fpsT+=dt)>.5){fpsT=0;$('fps').textContent=Math.round(fpsA)+' fps · quality '+Math.max(0,4-qLow);}}
function onResize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
  if(composer){composer.setSize(w,h);for(const p of [tiltH,tiltV])p.uniforms.res.value.set(w*DPR,h*DPR);grade.uniforms.uAsp.value=w/h;}if(BGU)BGU.uAsp.value=w/h;}
addEventListener('resize',onResize);

/* ================= MULAI ================= */
async function boot(){setLoad('Painting materials…',.04);await tick();baseMaterials();BARREL_M=[STD(TX(barrelTex(),1,1)),COL('#5a3a1e'),COL('#6a4424')];CRATE_M=STD(TX(crateTex(),1,1));
  buildBG();
  hemi=new THREE.HemisphereLight('#c8d8f4','#5a4a30',.95);scene.add(hemi);
  sun=new THREE.DirectionalLight('#ffe2b8',2.6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const S=sun.shadow.camera;S.left=-30;S.right=30;S.top=30;S.bottom=-30;S.near=1;S.far=140;
  sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;scene.add(sun);scene.add(sun.target);
  {const n=70,pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=(Math.random()-.5)*30;pos[i*3+1]=Math.random()*9;pos[i*3+2]=(Math.random()-.5)*30;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));const lc=cv(8,8),lg=lc.getContext('2d');lg.fillStyle='#9ac850';lg.fillRect(1,3,5,3);lg.fillStyle='#c8e870';lg.fillRect(2,2,3,2);
    leaves=new THREE.Points(g,new THREE.PointsMaterial({map:TX(lc,null,null,{nomip:1}),size:.22,transparent:true,alphaTest:.4,depthWrite:false}));leaves.frustumCulled=false;scene.add(leaves);}
  initParticles();for(let i=0;i<3;i++){const pl=new THREE.PointLight('#ffb060',0,13,1.5);scene.add(pl);PLS.push(pl);}
  hero=mkChar(HERO,0,13.5,{},scene);hero.dir='up';
  let hk=location.hash.slice(1),ngt=false;if(hk.startsWith('night-')){hk=hk.slice(6);ngt=true;}
  const sv=loadGame();if(ngt)tmin=1275;
  const s0=SPOT[hk]||(sv&&(BUILD[sv.map]||INTS[sv.map.slice(3)])?[sv.map,[sv.x,sv.z]]:null),id0=s0?s0[0]:'village';
  MAPS[id0]=await buildMap(id0);M=MAPS[id0];buildPost();ROOT=M.group;
  if(s0){hero.x=s0[1][0];hero.z=s0[1][1];hero.y=M.gh(hero.x,hero.z);hero.dir='down';tgt.set(hero.x,hero.y,hero.z);}
  addEventListener('hashchange',()=>{const sp=SPOT[location.hash.slice(1)];if(!sp)return;if(M.id!==sp[0])goMap(sp[0],sp[1],'down');else{hero.x=sp[1][0];hero.z=sp[1][1];hero.y=M.gh(hero.x,hero.z);tgt.set(hero.x,hero.y,hero.z);}});
  window.__ok=1;setLoad('Ready',1);$('loading').classList.add('done');setZoom(2);hud();setTimeout(showZone,400);setTimeout(()=>$('help').classList.add('hide'),16000);
  window.__vil={go:(x,z)=>{hero.x=x;hero.z=z;tgt.set(x,0,z);},map:()=>M.id,goMap,zoom:setZoom,state:()=>({map:M.id,x:hero.x,z:hero.z,y:hero.y,fps:Math.round(fpsA),inv:INV,day,hs:HS}),battle:t=>startBattle({kind:t||'mochi',m:{},sh:{}}),bag:toggleBag,mon:toggleMon,save:saveGame,setJob,chief:chiefTalk,mill:openMill,time:v=>{if(v!=null)tmin=v;return tmin;},hunger:v=>{if(v!=null)hunger=v;return hunger;},quest:QUEST,dir:d=>{hero.dir=d;},use:useTool,tool:i=>{tool=i;hud();},sleep,talk};
  bootT=last=performance.now();requestAnimationFrame(frame);}
boot().catch(e=>{console.error(e);$('ltxt').textContent='Failed to load: '+e.message;});
