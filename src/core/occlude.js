/* See-through buildings and tall trees: when the hero walks behind one, it fades with an ordered (Bayer) pixel
   dither, so the hero shows through without transparency sorting problems.
   Buildings: one fade uniform per building (its materials are cloned). Tall instanced sprites (pines, oaks, marked
   trees): a per-instance fade attribute. The test is analytic: the camera looks north (−z), tilted by the map's pitch,
   so something in front of the hero hides them when it stands taller than the camera ray at that distance. */
import * as THREE from 'three';
import {GS} from './state.js';
import {hero} from './hero.js';

const MAXF=.62;   // fraction of pixels removed at full fade
const BAYER=`const float BAY[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
bool ditherOut(float f){if(f<=.001)return false;vec2 q=mod(floor(gl_FragCoord.xy/2.),4.);return (BAY[int(q.x)+int(q.y)*4]+.5)/16.<f;}
`;
function chain(m,key,fn){const prev=m.onBeforeCompile,pk=m.customProgramCacheKey?m.customProgramCacheKey():'';
  m.onBeforeCompile=(s,r)=>{if(prev)prev(s,r);fn(s);};m.customProgramCacheKey=()=>pk+key;m.needsUpdate=true;}
const fragPatch=(s,expr)=>{s.fragmentShader=s.fragmentShader.replace('void main() {',BAYER+'void main() {\n  if(ditherOut('+expr+'))discard;');};
/* buildings */
export function occludeBuilding(Mp,grp){if(!Mp)return;const U={value:0},seen=new Map();grp.updateMatrixWorld(true);
  grp.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;const one=m=>{if(seen.has(m))return seen.get(m);const c=m.clone();chain(c,'occB',s=>{s.uniforms.uFade=U;s.fragmentShader='uniform float uFade;\n'+s.fragmentShader;fragPatch(s,'uFade');});seen.set(m,c);return c;};
    o.material=Array.isArray(o.material)?o.material.map(one):one(o.material);});
  const box=new THREE.Box3().setFromObject(grp);(Mp.occB||(Mp.occB=[])).push({U,box,f:0});}
/* tall instanced sprites: called by sprites() */
export function occludeInstances(im,list,w,h){const Mp=GS.M;if(!Mp||!list.length)return;const a=new THREE.InstancedBufferAttribute(new Float32Array(list.length),1);a.setUsage(THREE.DynamicDrawUsage);im.geometry.setAttribute('aFade',a);
  chain(im.material,'occT',s=>{s.vertexShader='attribute float aFade;\nvarying float vFade;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n  vFade=aFade;');
    s.fragmentShader='varying float vFade;\n'+s.fragmentShader;fragPatch(s,'vFade');});
  (Mp.occT||(Mp.occT=[])).push({a,list,w,h});}
/* every frame: how much each candidate hides the hero, eased in and out */
export function updOcclusion(dt){const Mp=GS.M;if(!Mp||!hero||Mp.indoor)return;const tp=Math.tan((Mp.pitch||25.5)*Math.PI/180),hx=hero.x,hz=hero.z,hy=(hero.y||0)+1.1,k=Math.min(1,dt*6);
  const want=(top,dz)=>top>hy+Math.max(0,dz)*tp?MAXF:0;
  if(Mp.occB)for(const b of Mp.occB){const B=b.box;let t=0;if(B.max.z>hz+.2&&hx>B.min.x-.4&&hx<B.max.x+.4)t=want(B.max.y,B.min.z-hz);b.f+=(t-b.f)*k;if(Math.abs(b.U.value-b.f)>.002)b.U.value=b.f<.01?0:b.f;}
  if(Mp.occT)for(const T of Mp.occT){let dirty=false;const arr=T.a.array;for(let i=0;i<T.list.length;i++){const p=T.list[i],s=p.s==null?1:p.s,dz=p.z-hz;let t=0;
      if(dz>.2&&dz<T.h*s*2.4&&Math.abs(p.x-hx)<T.w*s*.42)t=want((p.y||0)+T.h*s,dz);const v=arr[i]+(t-arr[i])*k,nv=v<.01?0:v;if(Math.abs(nv-arr[i])>.002){arr[i]=nv;dirty=true;}}
    if(dirty)T.a.needsUpdate=true;}}
