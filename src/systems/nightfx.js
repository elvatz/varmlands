/* Night FX: lamp glow, fireflies and the three nearest point lights. */
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {cv} from '../art/chars.js';
import {TX} from '../core/renderer.js';
import {night} from './time.js';
import {hero} from '../core/hero.js';
import {INV} from './player.js';

let GLOWT=null;function glowTex(){if(GLOWT)return GLOWT;const c=cv(64,64),x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,236,170,1)');gr.addColorStop(.25,'rgba(255,190,90,.55)');gr.addColorStop(1,'rgba(255,160,60,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return GLOWT=TX(c,null,null,{smooth:1,nomip:1});}
export function glowPoints(Mp){const P=Mp.lampPos;if(!P||!P.length)return;const pos=new Float32Array(P.length*3);P.forEach((p,i)=>{pos[i*3]=p[0];pos[i*3+1]=p[1];pos[i*3+2]=p[2];});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  Mp.glow=new THREE.Points(g,new THREE.PointsMaterial({map:glowTex(),size:Mp.indoor?2.6:5.2,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));Mp.glow.frustumCulled=false;GS.ROOT.add(Mp.glow);
  if(!Mp.indoor){const im=new THREE.InstancedMesh(new THREE.PlaneGeometry(9,9),new THREE.MeshBasicMaterial({map:glowTex(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0,color:new THREE.Color(1,.72,.38)}),P.length),Mx=new THREE.Matrix4(),Q=new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2,0,0)),S=new THREE.Vector3(1,1,1),V=new THREE.Vector3();
    P.forEach((p,i)=>{V.set(p[0],p[3]!=null?p[3]:p[1]-1.4,p[2]);Mx.compose(V,Q,S);im.setMatrixAt(i,Mx);});im.frustumCulled=false;GS.ROOT.add(im);Mp.pool=im;}}
export function fireflies(Mp,n,x0,x1,z0,z1){const pos=new Float32Array(n*3),col=new Float32Array(n*3),base=[];for(let i=0;i<n;i++)base.push([x0+Math.random()*(x1-x0),.5+Math.random()*2.2,z0+Math.random()*(z1-z0),Math.random()*9]);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));
  const pts=new THREE.Points(g,new THREE.PointsMaterial({map:glowTex(),size:.85,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));pts.frustumCulled=false;pts.visible=false;GS.ROOT.add(pts);Mp.ff={pts,base};}
export function updNight(T){const k=GS.M.indoor?1:GS.M.moon?Math.max(night,.6):night;if(GS.M.glow)GS.M.glow.material.opacity=k*(GS.M.indoor?.8:.95)*(.92+.08*Math.sin(T*9));if(GS.M.pool)GS.M.pool.material.opacity=night*.5;
  const F=GS.M.ff;if(F){F.pts.visible=night>.03||!!GS.M.moon;if(F.pts.visible){const a=F.pts.geometry.attributes.position.array,c=F.pts.geometry.attributes.color.array;F.base.forEach((b,i)=>{const ph=b[3];a[i*3]=b[0]+Math.sin(T*.5+ph)*1.4+Math.sin(T*.23+ph*2)*.8;a[i*3+1]=b[1]+Math.sin(T*.8+ph*3)*.5;a[i*3+2]=b[2]+Math.cos(T*.4+ph*1.7)*1.4;
        const f=(GS.M.moon?Math.max(night,.7):night)*Math.pow(Math.max(0,Math.sin(T*1.8+ph*4)),2);c[i*3]=f*.75;c[i*3+1]=f;c[i*3+2]=f*.25;});F.pts.geometry.attributes.position.needsUpdate=true;F.pts.geometry.attributes.color.needsUpdate=true;}}
  // tiga lampu titik terdekat
  const L=GS.M.lampPos||[];const near=k>.02?L.map(p=>[Math.hypot(p[0]-hero.x,p[2]-hero.z),p]).sort((a,b)=>a[0]-b[0]):[];
  if(GS.M.dark&&INV.items.Lantern)near.unshift([0,[hero.x,hero.y+2.8,hero.z-1.4],1]);
  PLS.forEach((pl,i)=>{const e=near[i];if(e&&e[0]<26){pl.position.set(e[1][0],e[1][1]+(GS.M.indoor?0:.3),e[1][2]+.4);pl.intensity=(e[2]?11:GS.M.indoor?9:26)*k*(.94+.06*Math.sin(T*8+i));}else pl.intensity=0;});}
export const PLS=[];
