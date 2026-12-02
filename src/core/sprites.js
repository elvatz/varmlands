/* Instanced billboard sprites, characters and wandering critters. */
import {occludeInstances} from './occlude.js';
import * as THREE from 'three';
import {GS} from './state.js';
import {TX,U,camera} from './renderer.js';
import {SHADOW_TEX} from './geom.js';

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
export function sprites(canvas,w,h,list,o){o=o||{};let tex=TEXCACHE.get(canvas);if(!tex){tex=TX(canvas);TEXCACHE.set(canvas,tex);}
  let geo;if(o.shape==='pine')geo=pineGeo(w,h);else{geo=new THREE.PlaneGeometry(w,h);geo.translate(0,h/2,0);}
  const mat=new THREE.MeshLambertMaterial({map:tex,alphaTest:.5,side:THREE.DoubleSide});
  if(o.sway)swayPatch(mat,h,o.sway,canvas.width+'x'+canvas.height+o.sway);
  const im=new THREE.InstancedMesh(geo,mat,Math.max(1,list.length));const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),P=new THREE.Vector3();
  list.forEach((it,i)=>{const s=it.s==null?1:it.s;S.set(it.flip?-s:s,s,s);P.set(it.x,it.y||0,it.z);M.compose(P,Q,S);im.setMatrixAt(i,M);});
  if(!list.length){M.makeScale(0,0,0);im.setMatrixAt(0,M);}
  im.instanceMatrix.needsUpdate=true;im.castShadow=!!o.cast;im.receiveShadow=true;
  if(o.cast){const dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:tex,alphaTest:.5,side:THREE.DoubleSide});if(o.sway)swayPatch(dm,h,o.sway,'d'+canvas.width+o.sway);im.customDepthMaterial=dm;}
  if(h>=3.2&&list.length&&!o.noOcc)occludeInstances(im,list,w,h);
  im.frustumCulled=false;GS.ROOT.add(im);return im;}

/* ================= KARAKTER & HEWAN ================= */
const CHW=1.12,CHH=1.75;const charGeo=new THREE.PlaneGeometry(CHW,CHH);charGeo.translate(0,CHH/2,0);
export function mkChar(set,x,z,o,parent){const frames={};for(const d of ['down','up','left','right'])frames[d]={idle:set[d].idle.map(c=>TX(c,null,null,{nomip:1})),walk:set[d].walk.map(c=>TX(c,null,null,{nomip:1}))};
  const mat=new THREE.MeshLambertMaterial({map:frames.down.idle[0],alphaTest:.5,side:THREE.DoubleSide});
  const m=new THREE.Mesh(charGeo,mat);m.castShadow=true;m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:mat.map,alphaTest:.5,side:THREE.DoubleSide});
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.55),new THREE.MeshBasicMaterial({map:SHADOW_TEX,transparent:true,depthWrite:false,opacity:.55}));sh.rotation.x=-Math.PI/2;
  (parent||GS.ROOT).add(m);(parent||GS.ROOT).add(sh);
  return Object.assign({frames,mat,m,sh,x,z,y:0,dir:'down',moving:false,t:Math.random()*9,home:[x,z],tx:x,tz:z,wait:1+Math.random()*3},o||{});}
export function setFrame(c){const set=c.frames[c.dir]||c.frames.down,run=c.moving&&c.run&&set.run,arr=run?set.run:c.moving?set.walk:set.idle,f=run?Math.floor(c.t*14)%8:c.moving?Math.floor(c.t*8)%4:Math.floor(c.t*1.6)%2;const tex=arr[f];
  if(c.mat.map!==tex){const was=c.mat.map;c.mat.map=tex;c.m.customDepthMaterial.map=tex;if(!was){c.mat.needsUpdate=true;c.m.customDepthMaterial.needsUpdate=true;}}   /* a material first drawn without a map must recompile */c.m.position.set(c.x,c.y+.02,c.z);c.m.quaternion.copy(camera.quaternion);c.sh.position.set(c.x,c.y+.03,c.z+.05);}
export function mkCritter(M,canv,w,h,x,z,b,o){const tex=canv.map(c=>TX(c,null,null,{nomip:1}));const geo=new THREE.PlaneGeometry(w,h);geo.translate(0,h/2,0);
  const mat=new THREE.MeshLambertMaterial({map:tex[0],alphaTest:.5,side:THREE.DoubleSide});const m=new THREE.Mesh(geo,mat);m.castShadow=true;
  m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:tex[0],alphaTest:.5,side:THREE.DoubleSide});GS.ROOT.add(m);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(w*.9,w*.4),new THREE.MeshBasicMaterial({map:SHADOW_TEX,transparent:true,depthWrite:false,opacity:.5}));sh.rotation.x=-Math.PI/2;GS.ROOT.add(sh);
  const c=Object.assign({m,sh,mat,tex,x,z,b,tx:x,tz:z,wait:Math.random()*3,face:1,t:Math.random()*5,moving:false,sp:o&&o.sp||.7,graze:0},o||{});M.critters.push(c);return c;}
export function updCritter(c,dt){c.t+=dt;if(c.moving){const dx=c.tx-c.x,dz=c.tz-c.z,d=Math.hypot(dx,dz);if(d<.05){c.moving=false;c.wait=1+Math.random()*4;}else{const s=Math.min(d,c.sp*dt),nx=c.x+dx/d*s,nz=c.z+dz/d*s;if(c.ok&&!c.ok(nx,nz)){c.moving=false;c.wait=.4+Math.random();}else{c.x=nx;c.z=nz;}if(Math.abs(dx)>.02)c.face=(dx>0?-1:1)*(c.faceR?-1:1);}}
  else if((c.wait-=dt)<0){c.tx=c.b[0]+Math.random()*(c.b[1]-c.b[0]);c.tz=c.b[2]+Math.random()*(c.b[3]-c.b[2]);c.moving=true;}
  const f=c.moving?(Math.floor(c.t*(c.hop?8:3))%2):(Math.sin(c.t*.7+c.x)>.2?1:0),tx=c.tex[f];if(c.mat.map!==tx){c.mat.map=tx;c.m.customDepthMaterial.map=tx;}
  const hop=c.hop&&c.moving?Math.abs(Math.sin(c.t*14))*.06:0;const gy=c.gy||0;c.m.position.set(c.x,gy+hop,c.z);c.m.quaternion.copy(camera.quaternion);c.m.scale.x=c.face;c.sh.position.set(c.x,gy+.03,c.z);}
