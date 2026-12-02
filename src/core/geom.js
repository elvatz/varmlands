/* Geometry helpers, shared materials and the painted ground (12 px per world unit). */
import {seasonize} from './season.js';
import * as THREE from 'three';
import {GS} from './state.js';
import {cv,hex} from '../art/chars.js';
import {RP,bay,brickTile,cobbleTile,fbm,hsh,plankTile,stoneTile,texFill,vnoise} from '../art/art.js';
import {COL,STD,TX} from './renderer.js';

   // grup peta yang sedang dibangun

/* ================= UTIL GEOMETRI ================= */
export function add(m,cast,recv){m.castShadow=cast!==false;m.receiveShadow=recv!==false;GS.ROOT.add(m);return m;}
export function box(w,h,d,mat,x,y,z,o){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);if(o&&o.ry)m.rotation.y=o.ry;return add(m,!(o&&o.nocast));}
export function triGeo(w,h){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-w/2,0,0,w/2,0,0,0,h,0],3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,.5,1],2));g.setIndex([0,1,2]);g.computeVertexNormals();return g;}
export function plane(w,h,mat,x,y,z,rx,ry){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);m.position.set(x,y,z);if(rx)m.rotation.x=rx;if(ry)m.rotation.y=ry;return add(m,false);}
function segD(px,pz,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz;let t=L?((px-a[0])*dx+(pz-a[1])*dz)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(px-a[0]-dx*t,pz-a[1]-dz*t);}
export function pathInfo(P,x,z){let best=9,cob=false;for(const Q of P.paths)for(let i=0;i<Q.p.length-1;i++){const d=segD(x,z,Q.p[i],Q.p[i+1]);const e=d-Q.w;if(e<best)best=e;if(Q.cob&&d<Q.cob)cob=true;}
  for(const pl of P.plazas||[]){const d=Math.hypot(x-pl.x,z-pl.z);if(d-pl.r<best)best=d-pl.r;if(pl.cob&&d<pl.cob)cob=true;}return{d:best,cob};}

export let MAT_STONE,MAT_BRICK,MAT_WOOD,MAT_DARKW,MAT_COB,SHADOW_TEX,TILE_C;
export function baseMaterials(){MAT_STONE=STD(TX(stoneTile(5),1,1));MAT_BRICK=STD(TX(brickTile(),1,2.4));MAT_WOOD=STD(TX(plankTile('#8a5a32'),1,1));MAT_DARKW=COL('#4a2e1c');MAT_COB=STD(TX(cobbleTile(),1,1));
  const sc=cv(32,16),sg=sc.getContext('2d'),gr=sg.createRadialGradient(16,8,0,16,8,16);gr.addColorStop(0,'rgba(10,14,30,.75)');gr.addColorStop(1,'rgba(10,14,30,0)');sg.setTransform(1,0,0,.5,0,4);sg.fillStyle=gr;sg.fillRect(0,-8,32,32);SHADOW_TEX=TX(sc,null,null,{smooth:1});
  TILE_C=cv(64,64);const tg=TILE_C.getContext('2d');texFill(tg,0,0,64,64,['#3e6a22','#4c7c28','#5a8c2e','#6a9c36','#7cae40'],3,14);const R2=RP(tg);for(let i=0;i<120;i++)R2(hsh(i,1,3)*64,hsh(i,2,3)*64,1,2,'#8cc24e');}
export function tile(x0,x1,z0,z1,y){if(x1<=x0||z1<=z0)return;const t=TX(TILE_C,(x1-x0)/4,(z1-z0)/4);plane(x1-x0,z1-z0,STD(t),(x0+x1)/2,y,(z0+z1)/2,-Math.PI/2);}

/* ================= LUKIS TANAH (kanvas besar per peta, 12 px/unit) ================= */
export function paintGround(G,P){const W=G.w*G.ppu,H=G.h*G.ppu,c=cv(W,H),g=c.getContext('2d'),im=g.createImageData(W,H),d=im.data;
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
  g.putImageData(im,0,0);return seasonize(c,'ground');}
export function groundPiece(G,mat,x0,x1,z0,z1,y){const g=new THREE.PlaneGeometry(x1-x0,z1-z0);g.rotateX(-Math.PI/2);g.translate((x0+x1)/2,y,(z0+z1)/2);
  const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)-G.x)/G.w,1-(p.getZ(i)-G.z)/G.h);add(new THREE.Mesh(g,mat),false);}
