/* Shared pieces of the map-pack maps (Cliffside Crossing, Sunken Ruins, Drowned Galleon):
   value noise, the quad accumulator, the tiered terrain mesher, billboard sprites with an optional
   depth tint, and a few pixel textures. Everything is added to GS.ROOT (the map being built). */
import {seasonize} from '../core/season.js';
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {cv,hash} from '../art/chars.js';
import {RP,bay,hsh,texFill} from '../art/art.js';
import {TX,U} from '../core/renderer.js';

export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export const lerp=(a,b,t)=>a+(b-a)*t;
export const SS=(e,a)=>sm(a,a+.45,e);
export function vn(x,z,s){const xi=Math.floor(x),zi=Math.floor(z),fx=x-xi,fz=z-zi,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz),K=4294967296;
  const a=hash(xi,zi,s)/K,b=hash(xi+1,zi,s)/K,c=hash(xi,zi+1,s)/K,d=hash(xi+1,zi+1,s)/K;return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
export function fb(x,z,s,o){o=o||3;let v=0,a=.5,f=1,t=0;for(let i=0;i<o;i++){v+=a*vn(x*f,z*f,s+i*17);t+=a;a*=.5;f*=2;}return v/t;}
export const addR=m=>{GS.ROOT.add(m);return m;};

/* materials: Lambert, optionally with a cheap height tint (one varying, no extra texture lookups) */
export const LAMB=o=>new THREE.MeshLambertMaterial(o);
export function mkTint(lowCol,y0,y1){const key='tint'+lowCol.join(',')+y0+y1,col=`vec3(${lowCol.map(v=>v.toFixed(3)).join(',')})`;
  return m=>{const prev=m.onBeforeCompile,had=!!m.userData.patched,pk=had&&m.customProgramCacheKey?m.customProgramCacheKey():'plain';
    m.onBeforeCompile=(s,r)=>{if(had)prev(s,r);
      s.vertexShader='varying float vWY;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{vec4 wpT=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwpT=instanceMatrix*wpT;\n#endif\nvWY=(modelMatrix*wpT).y;}');
      s.fragmentShader='varying float vWY;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>\ndiffuseColor.rgb*=mix(${col},vec3(1.),smoothstep(${y0.toFixed(2)},${y1.toFixed(2)},vWY));`);};
    m.customProgramCacheKey=()=>pk+key;m.userData.patched=true;return m;};}
export const noTint=m=>m;

/* quad / polygon accumulator: merges many faces into one mesh */
export class Q{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[];this.k=0;}
  quad(P,N,UV,C){const ax=P[1][0]-P[0][0],ay=P[1][1]-P[0][1],az=P[1][2]-P[0][2],bx=P[2][0]-P[0][0],by=P[2][1]-P[0][1],bz=P[2][2]-P[0][2];
    const f=(ay*bz-az*by)*N[0]+(az*bx-ax*bz)*N[1]+(ax*by-ay*bx)*N[2];const b=this.k;
    for(let v=0;v<4;v++){this.p.push(P[v][0],P[v][1],P[v][2]);this.n.push(N[0],N[1],N[2]);this.u.push(UV[v][0],UV[v][1]);const c=C[v];this.c.push(c[0],c[1],c[2]);}this.k+=4;
    if(f>=0)this.i.push(b,b+1,b+2,b,b+2,b+3);else this.i.push(b,b+2,b+1,b,b+3,b+2);}
  poly(P,N,UV,C){const ax=P[1][0]-P[0][0],ay=P[1][1]-P[0][1],az=P[1][2]-P[0][2],bx=P[2][0]-P[0][0],by=P[2][1]-P[0][1],bz=P[2][2]-P[0][2];
    const f=(ay*bz-az*by)*N[0]+(az*bx-ax*bz)*N[1]+(ax*by-ay*bx)*N[2],b=this.k,n=P.length;
    for(let v=0;v<n;v++){this.p.push(P[v][0],P[v][1],P[v][2]);this.n.push(N[0],N[1],N[2]);this.u.push(UV[v][0],UV[v][1]);const c=C[v];this.c.push(c[0],c[1],c[2]);}this.k+=n;
    for(let v=1;v<n-1;v++){if(f>=0)this.i.push(b,b+v,b+v+1);else this.i.push(b,b+v+1,b+v);}}
  mesh(mat,cast,parent){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setIndex(this.i);
    const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.castShadow=!!cast;(parent||GS.ROOT).add(m);return m;}}
export const WH=[[1,1,1],[1,1,1],[1,1,1],[1,1,1]],SHC=[[.78,.78,.8],[.78,.78,.8],[1,1,1],[1,1,1]],DK=[[.5,.5,.55],[.5,.5,.55],[.5,.5,.55],[.5,.5,.55]];

/* terrain: flat tiers with curved rims and near-vertical pixel cliffs.
   cfg: {cellH, G:{c,GX,GZ,GW,GH}, STD, STEP, X0,X1,Z0,Z1, depthCol, rtop, lip, wall} */
function clipY(P,lo,hi){let out=P;for(const [lim,sgn] of [[lo,1],[hi,-1]]){const inp=out;out=[];for(let i=0;i<inp.length;i++){const a=inp[i],b=inp[(i+1)%inp.length],da=(a[1]-lim)*sgn,db=(b[1]-lim)*sgn;
      if(da>=0)out.push(a);if((da>0&&db<0)||(da<0&&db>0)){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,lim,a[2]+(b[2]-a[2])*t]);}}if(out.length<3)return null;}return out;}
export function buildTerrain(cfg){const {cellH,G,STD,STEP,X0,X1,Z0,Z1}=cfg,depthCol=cfg.depthCol||(()=>[1,1,1]),CS=.4,nx=Math.round((X1-X0)/CS),nz=Math.round((Z1-Z0)/CS),W=nx+1,
    Hh=new Float32Array(W*(nz+1)),LM=new Float32Array(W*(nz+1)),AO=new Float32Array(W*(nz+1));
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++)Hh[j*W+i]=cellH(X0+i*CS,Z0+j*CS);
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){let m=-99;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const ii=clamp(i+a,0,nx),jj=clamp(j+b,0,nz),v=Hh[jj*W+ii];if(v>m)m=v;}LM[j*W+i]=m;AO[j*W+i]=m>Hh[j*W+i]+.7?.6:1;}
  const top=new Q(),rtop=new Q(),lip=new Q(),wall=new Q();
  const tri=(ia,ib,ic)=>{const V=[ia,ib,ic].map(k=>{const i=k%W,j=(k-i)/W;return[X0+i*CS,Hh[k],Z0+j*CS];});
    const ax=V[1][0]-V[0][0],ay=V[1][1]-V[0][1],az=V[1][2]-V[0][2],bx=V[2][0]-V[0][0],by=V[2][1]-V[0][1],bz=V[2][2]-V[0][2];let n=[ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx];const l=Math.hypot(n[0],n[1],n[2])||1;n=n.map(v=>v/l);if(n[1]<0)n=n.map(v=>-v);
    const ao=[AO[ia],AO[ib],AO[ic]],yA=(V[0][1]+V[1][1]+V[2][1])/3;
    if(n[1]>.62){if(yA>(cfg.topMin??-.2))top.poly(V,[0,1,0],V.map(p=>[(p[0]-G.GX)/G.GW,1-(p[2]-G.GZ)/G.GH]),ao.map(a=>[a,a,a]));else rtop.poly(V,[0,1,0],V.map(p=>[p[0]/2,p[2]/2]),V.map((p,q)=>depthCol(p[1]).map(c=>c*ao[q])));return;}
    const maxY=Math.max(V[0][1],V[1][1],V[2][1]),minY=Math.min(V[0][1],V[1][1],V[2][1]),tierTop=Math.round(Math.max(LM[ia],LM[ib],LM[ic])/STEP)*STEP,ux=Math.abs(n[0])>Math.abs(n[2]);
    for(let st=Math.ceil(maxY/STEP-1e-4)*STEP;st>minY+1e-4;st-=STEP){const P=clipY(V,st-STEP,st);if(!P)continue;const useLip=tierTop>=(cfg.lipMin??0)&&Math.abs(st-tierTop)<.01;
      (useLip?lip:wall).poly(P,n,P.map(p=>[(ux?p[2]:p[0])/4,(p[1]-(st-STEP))/STEP]),P.map(p=>{const c=depthCol(p[1]),k=p[1]<minY+.25?.8:1;return[c[0]*k,c[1]*k,c[2]*k];}));}};
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*W+i,b=a+1,c=a+W,d=c+1;if(Math.abs(Hh[a]-Hh[d])<=Math.abs(Hh[b]-Hh[c])){tri(a,c,d);tri(a,d,b);}else{tri(a,c,b);tri(b,c,d);}}
  top.mesh(STD(TX(G.c,null,null),{vertexColors:true}),true);rtop.mesh(STD(TX(cfg.rtop,1,1),{vertexColors:true}),true);
  lip.mesh(STD(TX(cfg.lip,1,1),{vertexColors:true}),true);wall.mesh(STD(TX(cfg.wall,1,1),{vertexColors:true}),true);}

/* instanced billboard sprites (same as the game's), y defaults to cellH, optional tint */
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
export function mkSprites(cellH,tint){tint=tint||noTint;
  return function sprites(canvas,w,h,list,o){o=o||{};const tex=TX(canvas);let geo;if(o.shape==='pine')geo=pineGeo(w,h);else{geo=new THREE.PlaneGeometry(w,h);geo.translate(0,h/2,0);}
    const mat=new THREE.MeshLambertMaterial({map:tex,alphaTest:.5,side:THREE.DoubleSide});if(o.sway){swayPatch(mat,h,o.sway,canvas.width+'x'+canvas.height+o.sway);mat.userData.patched=true;}tint(mat);
    const im=new THREE.InstancedMesh(geo,mat,Math.max(1,list.length));const M=new THREE.Matrix4(),Qt=new THREE.Quaternion(),S=new THREE.Vector3(),P=new THREE.Vector3();
    list.forEach((it,i)=>{const s=it.s==null?1:it.s;S.set(it.flip?-s:s,s,s);P.set(it.x,it.y!=null?it.y:cellH(it.x,it.z),it.z);M.compose(P,Qt,S);im.setMatrixAt(i,M);});
    if(!list.length){M.makeScale(0,0,0);im.setMatrixAt(0,M);}im.instanceMatrix.needsUpdate=true;im.castShadow=!!o.cast;im.receiveShadow=true;
    if(o.cast){const dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:tex,alphaTest:.5,side:THREE.DoubleSide});if(o.sway)swayPatch(dm,h,o.sway,'d'+canvas.width+o.sway);im.customDepthMaterial=dm;}
    im.frustumCulled=false;GS.ROOT.add(im);return im;};}

/* pixel textures shared by the three maps */
export function rockTex(){const W=64,H=32,c=cv(W,H),g=c.getContext('2d'),R=RP(g);texFill(g,0,0,W,H,['#3a3848','#4c4a5c','#605e74','#787690'],23,6,(x,y)=>Math.sin(y*.9+Math.sin(x*.2)*1.5)*.2);
  for(let i=0;i<46;i++){const x=hsh(i,1,7)*W,y=2+hsh(i,2,7)*(H-4);R(x,y,2+(hsh(i,3,7)*5|0),2,'#8c8aa2');R(x,y,2,1,'#b4b2c6');}
  for(let i=0;i<14;i++){const x=hsh(i,4,9)*W,y=hsh(i,5,9)*H;R(x,y,1,3+(hsh(i,6,9)*5|0),'#2a2836');}
  for(let i=0;i<10;i++){const x=hsh(i,7,3)*W,y=hsh(i,8,3)*H;R(x,y,3,2,'#4a6a3a');R(x+1,y,1,1,'#6a8e46');}return c;}
export function rockTopTex(){const c=cv(32,32),g=c.getContext('2d'),R=RP(g);texFill(g,0,0,32,32,['#45435a','#56546a','#6a6880','#807e96'],41,7);for(let i=0;i<16;i++){const x=hsh(i,1,2)*32,y=hsh(i,2,2)*32;R(x,y,3,1,'#9a98ae');R(x,y+1,3,1,'#34323f');}
  for(let i=0;i<8;i++){R(hsh(i,5,6)*32,hsh(i,6,6)*32,2,2,'#4f7240');}return c;}
export function lipTex(){const c=rockTex(),g=c.getContext('2d'),R=RP(g),W=c.width;for(let x=0;x<W;x++){const d=2+((hsh(x,0,8)*4)|0)+(x%5===0?2:0);R(x,0,1,d,x%3?'#6f8a66':'#587058');R(x,d,1,1,'#3a4a40');if(hsh(x,9,2)<.14)R(x,d,1,3+(hsh(x,5,1)*6|0),'#4f6650');}return c;}
export function fallTex(){const c=cv(32,64),g=c.getContext('2d'),R=RP(g);R(0,0,32,64,'#6fb4dc');for(let x=0;x<32;x++){const k=hsh(x,0,3);const col=k<.3?'#4f9ccc':k<.6?'#8fcbe8':k<.85?'#c6e8f6':'#ffffff';for(let y=0;y<64;){const l=4+(hsh(x,y,5)*14|0);if(hsh(x,y,6)<.72)R(x,y,1,l,col);y+=l+1+(hsh(x,y,7)*5|0);}}return c;}
export function mistTex(){const S=64,c=cv(S,S),g=c.getContext('2d'),im=g.createImageData(S,S);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=(y*S+x)*4;let v=0,a=.5,f=4,t=0;for(let o=0;o<3;o++){const xi=x/S*f,yi=y/S*f,X=Math.floor(xi),Y=Math.floor(yi),fx=xi-X,fy=yi-Y,u=fx*fx*(3-2*fx),w=fy*fy*(3-2*fy),m=n=>((n%f)+f)%f,K=4294967296;
      const A=hash(m(X),m(Y),o)/K,B=hash(m(X+1),m(Y),o)/K,C=hash(m(X),m(Y+1),o)/K,D=hash(m(X+1),m(Y+1),o)/K;v+=a*(A+(B-A)*u+(C-A)*w+(A-B-C+D)*u*w);t+=a;a*=.5;f*=2;}
    im.data[i]=im.data[i+1]=im.data[i+2]=255;im.data[i+3]=255*sm(.38,.8,v/t);}g.putImageData(im,0,0);return c;}
let GLOW_=null;export function GLOW(){if(!GLOW_){const c=cv(64,64),g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);GLOW_=TX(c,null,null,{smooth:1,nomip:1});}return GLOW_;}
/* a soft vertical light shaft texture (roof holes / sun beams) */
export function shaftTex(a0,a1){const sc=cv(32,64),sg=sc.getContext('2d'),gr=sg.createLinearGradient(0,0,32,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,1)');gr.addColorStop(1,'rgba(255,255,255,0)');sg.fillStyle=gr;sg.fillRect(0,0,32,64);
  const g2=sg.createLinearGradient(0,0,0,64);g2.addColorStop(0,`rgba(0,0,0,${a0})`);g2.addColorStop(.35,'rgba(0,0,0,0)');g2.addColorStop(.78,`rgba(0,0,0,${a1})`);g2.addColorStop(1,'rgba(0,0,0,1)');sg.globalCompositeOperation='destination-out';sg.fillStyle=g2;sg.fillRect(0,0,32,64);return TX(sc,null,null,{smooth:1,nomip:1});}
/* rising glowing motes; returns a tick(t) */
export function motes(N,spawn,y0,span,color,size,speed){const pp=new Float32Array(N*3),B=[];for(let i=0;i<N;i++)B.push(spawn(i));const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(pp,3));
  const mo=new THREE.Points(mg,new THREE.PointsMaterial({map:GLOW(),size,color,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending}));mo.frustumCulled=false;GS.ROOT.add(mo);
  return t=>{for(let i=0;i<N;i++){const b=B[i],k=((t*speed*b[3]+b[2])%1);pp[i*3]=b[0]+Math.sin(t*.7+b[2]*9)*.6;pp[i*3+1]=y0+k*span;pp[i*3+2]=b[1]+Math.cos(t*.5+b[2]*7)*.6;}mg.attributes.position.needsUpdate=true;};}
/* per-map pixel ground canvas (64×64 units at 12 px/unit), pathD(x,z) gives dirt paths */
function groundCanvas0(GR,DI,pathD,edgeF,flowers){const PPU=12,GX=-32,GZ=-30,GW=64,GH=64,W=GW*PPU,H=GH*PPU,c=cv(W,H),g=c.getContext('2d'),im=g.createImageData(W,H),d=im.data;
  const FL=[[244,240,230],[240,170,190],[190,150,230],[250,220,90]];
  for(let py=0;py<H;py++){const z=GZ+py/PPU;let pd=9;for(let px=0;px<W;px++){const x=GX+px/PPU,i=(py*W+px)*4;if(!(px&1))pd=pathD(x,z);
    const n=fb(x*.35,z*.35,3),n2=vn(x*2.2,z*2.2,8),edge=edgeF(x,z,pd,n2);let col;
    if(edge<0){let t=n*3.2+(n2-.5)*1.2+1;if(hsh(px>>1,py>>1,5)<.025)t+=1.5;col=DI[Math.max(0,Math.min(4,Math.floor(t+bay(px,py)-.5)))];}
    else{let t=n*4.4+(n2-.5)*1.4+.6;if(edge<.35)t-=1.2*(1-edge/.35);const bl=hsh(px,py>>1,2);if(bl<.08)t+=1.2;else if(bl>.94)t-=1;col=GR[Math.max(0,Math.min(5,Math.floor(t+bay(px,py)-.5)))];if(hsh(px>>1,py>>1,11)<flowers)col=FL[hsh(px,py,3)*4|0];}
    d[i]=col[0];d[i+1]=col[1];d[i+2]=col[2];d[i+3]=255;}}
  g.putImageData(im,0,0);return{c,GX,GZ,GW,GH};}

export const groundCanvas=(...a)=>seasonize(groundCanvas0(...a),'ground');
