/* Small burst particles (dust, water drops, leaves). */
import * as THREE from 'three';
import {scene} from './renderer.js';

/* partikel kecil (debu, air, daun) */
const PART=[];let partPts;
export function initParticles(){const n=120,pos=new Float32Array(n*3),col=new Float32Array(n*3);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));
  partPts=new THREE.Points(g,new THREE.PointsMaterial({size:.12,vertexColors:true,transparent:true,depthWrite:false}));partPts.frustumCulled=false;scene.add(partPts);for(let i=0;i<n;i++)PART.push({life:0});}
export function burst(k,x,y,z,n){const C={dust:[.55,.38,.24],drop:[.55,.8,1],star:[1,.92,.55],leaf:[.5,.8,.3]}[k];let c=0;for(const p of PART){if(p.life>0)continue;p.life=.5+Math.random()*.3;p.x=x+(Math.random()-.5)*.6;p.y=y;p.z=z+(Math.random()-.5)*.6;
    p.vx=(Math.random()-.5)*1.6;p.vy=k==='drop'?-1.5-Math.random():1.2+Math.random()*1.6;p.vz=(Math.random()-.5)*1.6;p.c=C;if(++c>=n)break;}}
export function updParticles(dt){if(!partPts)return;const a=partPts.geometry.attributes.position.array,cl=partPts.geometry.attributes.color.array;
  PART.forEach((p,i)=>{if(p.life>0){p.life-=dt;p.vy-=6*dt;p.x+=p.vx*dt;p.y=Math.max(0,p.y+p.vy*dt);p.z+=p.vz*dt;a[i*3]=p.x;a[i*3+1]=p.y;a[i*3+2]=p.z;cl[i*3]=p.c[0];cl[i*3+1]=p.c[1];cl[i*3+2]=p.c[2];}else a[i*3+1]=-99;});
  partPts.geometry.attributes.position.needsUpdate=true;partPts.geometry.attributes.color.needsUpdate=true;}
