/* Map registry, collision and the props every map shares. */
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {cv} from '../art/chars.js';
import {grassAtlas,pineTex} from '../art/art.js';
import {TX} from '../core/renderer.js';
import {MAT_DARKW,MAT_WOOD,add,box} from '../core/geom.js';
import {sprites} from '../core/sprites.js';
import {PAINT} from '../core/season.js';

/* ================= PETA: STATUS, KOLISI ================= */
export const MAPS={};
export const newMap=(id,o)=>Object.assign({id,group:new THREE.Group(),coll:[],npcs:[],inter:[],smokers:[],signs:[],critters:[],trees:[],anim:()=>{}},o);
export const groundH=(x,z)=>GS.M.gh(x,z);
function blocked(x,z,r){const B=GS.M.bounds;if(x<B[0]||x>B[1]||z<B[2]||z>B[3])return true;
  const fy=GS.M.layered?GS.M.gh(x,z):0;for(const c of GS.M.coll){if(c.y!=null&&Math.abs(c.y-fy)>.9)continue;if(c.r!=null){if(Math.hypot(x-c.cx,z-c.cz)<c.r+r)return true;}else if(x>c.x0-r&&x<c.x1+r&&z>c.z0-r&&z<c.z1+r)return true;}return false;}
export function tryMove(c,nx,nz,r){const h0=groundH(c.x,c.z),stuck=blocked(c.x,c.z,r);   /* placed inside something: let it walk out */
  const ok=(x,z)=>{const h=groundH(x,z);return h>-5&&Math.abs(h-h0)<.45&&(stuck||!blocked(x,z,r));};
  if(ok(nx,nz)){c.x=nx;c.z=nz;return true;}if(ok(nx,c.z)){c.x=nx;return true;}if(ok(c.x,nz)){c.z=nz;return true;}return false;}
export function freeAt(x,z,r){return !GS.M.coll.some(c=>c.r!=null?Math.hypot(x-c.cx,z-c.cz)<c.r+r:(x>c.x0-r&&x<c.x1+r&&z>c.z0-r&&z<c.z1+r));}
export function smokeSystem(Mp){const n=Mp.smokers.length*14;if(!n)return;const pos=new Float32Array(n*3);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const c=cv(32,32),x=c.getContext('2d'),gr=x.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(240,236,230,.55)');gr.addColorStop(1,'rgba(240,236,230,0)');x.fillStyle=gr;x.fillRect(0,0,32,32);
  const p=new THREE.Points(g,new THREE.PointsMaterial({map:TX(c,null,null,{smooth:1,nomip:1}),size:1.1,transparent:true,depthWrite:false,opacity:.55}));p.frustumCulled=false;p.userData.age=new Float32Array(n).map(()=>Math.random()*4);GS.ROOT.add(p);Mp.smokeP=p;}
export function updSmoke(Mp,T,dt){const sp=Mp.smokeP;if(!sp)return;const p=sp.geometry.attributes.position,a=p.array,age=sp.userData.age;for(let i=0;i<p.count;i++){age[i]+=dt;if(age[i]>4)age[i]-=4;const s=Mp.smokers[Math.floor(i/14)],f=age[i]/4;
    a[i*3]=s.x+f*1.6+Math.sin(T+i)*.15;a[i*3+1]=s.y+f*3.2;a[i*3+2]=s.z-f*.4;}p.needsUpdate=true;}
export function fence(Mp,POSTS,x0,z0,x1,z1,y){const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/1.2)),ang=Math.atan2(z1-z0,x1-x0);y=y||0;
  for(let i=0;i<=n;i++)POSTS.push([x0+(x1-x0)*i/n,y+.47,z0+(z1-z0)*i/n]);
  for(const hh of [.38,.75]){const r=new THREE.Mesh(new THREE.BoxGeometry(L,.09,.07),MAT_WOOD);r.position.set((x0+x1)/2,y+hh,(z0+z1)/2);r.rotation.y=-ang;add(r);}
  Mp.coll.push({x0:Math.min(x0,x1)-.1,x1:Math.max(x0,x1)+.1,z0:Math.min(z0,z1)-.1,z1:Math.max(z0,z1)+.1});}
export function postsMesh(POSTS){if(!POSTS.length)return;const im=new THREE.InstancedMesh(new THREE.BoxGeometry(.14,.95,.14),MAT_DARKW,POSTS.length),Mx=new THREE.Matrix4();POSTS.forEach((p,i)=>{Mx.makeTranslation(p[0],p[1],p[2]);im.setMatrixAt(i,Mx);});im.castShadow=im.receiveShadow=true;GS.ROOT.add(im);}
export function waterWheel(x,y,z,r){const w=new THREE.Group();w.position.set(x,y,z);GS.ROOT.add(w);const n=12;
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2,p=new THREE.Mesh(new THREE.BoxGeometry(.12,.7,.62),MAT_WOOD);p.position.set(Math.cos(a)*r,Math.sin(a)*r,0);p.rotation.z=a;p.castShadow=true;w.add(p);}
  for(let i=0;i<6;i++){const s=new THREE.Mesh(new THREE.BoxGeometry(r*2,.1,.1),MAT_DARKW);s.rotation.z=i/6*Math.PI;s.castShadow=true;w.add(s);}
  const rim=new THREE.Mesh(new THREE.TorusGeometry(r-.17,.07,6,24),MAT_DARKW);w.add(rim);const rim2=rim.clone();rim2.position.z=.3;w.add(rim2);
  const ax=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,1.2,8),MAT_DARKW);ax.rotation.x=Math.PI/2;ax.position.z=-.4;w.add(ax);return w;}
export function barrel(Mp,x,z,y){const b=new THREE.Mesh(new THREE.CylinderGeometry(.36,.33,.9,12),GS.BARREL_M);b.position.set(x,(y||0)+.45,z);add(b);Mp.coll.push({cx:x,cz:z,r:.38});}
export function crate(Mp,x,y,z,s,r){box(s,s,s,GS.CRATE_M,x,y+s/2,z,{ry:r||0});if(y<.1)Mp.coll.push({x0:x-s/2,x1:x+s/2,z0:z-s/2,z1:z+s/2});}
export function bench(Mp,x,z,r,y){const g=new THREE.Group();g.position.set(x,y||0,z);g.rotation.y=r||0;GS.ROOT.add(g);const s=new THREE.Mesh(new THREE.BoxGeometry(1.7,.1,.45),MAT_WOOD);s.position.y=.48;s.castShadow=s.receiveShadow=true;g.add(s);
  for(const k of [-.7,.7]){const l=new THREE.Mesh(new THREE.BoxGeometry(.1,.48,.4),MAT_DARKW);l.position.set(k,.24,0);l.castShadow=true;g.add(l);}Mp.coll.push({cx:x,cz:z,r:.6});}
export function post1(c,x,z){sprites(c,c.width/34,c.height/34,[{x,z}],{cast:1});}
const PINES={};function pineTexs(){const key=PAINT.on?PAINT.s:1;if(!PINES[key]){PINES[key]=[];for(let k=0;k<3;k++)PINES[key].push(pineTex(31+k*5,k));}return PINES[key];}
export function plantForest(Mp,pines,near){pines.forEach((P,k)=>{const tx=pineTexs()[k],nr=P.filter(near),fr=P.filter(p=>!near(p));
  if(nr.length)sprites(tx,4.2,12.6,nr,{cast:1,sway:.25,shape:'pine'});if(fr.length)sprites(tx,4.2,12.6,fr,{sway:.25,shape:'pine'});P.forEach(p=>Mp.trees.push([p.x,p.z]));});}
export function grassScatter(Mp,x0,x1,z0,z1,n,skip,R){const at=grassAtlas(),cells=[];for(let k=0;k<8;k++){const c=cv(16,16);c.getContext('2d').drawImage(at,k*16,0,16,16,0,0,16,16);cells.push(c);}
  const tufts=cells.map(()=>[]);for(let i=0;i<n;i++){const x=x0+R()*(x1-x0),z=z0+R()*(z1-z0);if(skip(x,z))continue;if(!freeAt(x,z,0))continue;const h=groundH(x,z);if(h<-1)continue;
    const k=R()<.82?(R()*4|0):4+(R()*4|0);tufts[k].push({x,z,y:h,s:.7+R()*.6,flip:R()<.5});}
  tufts.forEach((T,k)=>{if(T.length)sprites(cells[k],.6,.6,T,{sway:.05});});}
