import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const $=id=>document.getElementById(id);
const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
const RR=mulberry(20261130),rnd=(a,b)=>a+(b-a)*RR();

/* ---------------- renderer (same setup as Willowmere) ---------------- */
let DPR=1;
const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(DPR);renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
try{$('app').appendChild(renderer.domElement);}catch(e){}
const scene=new THREE.Scene();scene.background=new THREE.Color('#aebbe6');scene.fog=new THREE.Fog('#aebbe6',40,110);
const camera=new THREE.PerspectiveCamera(30,innerWidth/innerHeight,.5,400);
const ANI=Math.min(4,renderer.capabilities.getMaxAnisotropy());
function TX(c,rx,ry,o){o=o||{};const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  t.magFilter=o.smooth?THREE.LinearFilter:THREE.NearestFilter;t.minFilter=o.nomip?(o.smooth?THREE.LinearFilter:THREE.NearestFilter):THREE.LinearMipmapLinearFilter;t.generateMipmaps=!o.nomip;t.anisotropy=ANI;
  if(rx!=null){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);}else{t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;}return t;}
const LAMB=o=>new THREE.MeshLambertMaterial(o),STD=(map,o)=>LAMB(Object.assign({map},o||{}));
const U={time:{value:0}};

/* ---------------- noise + world shape ---------------- */
function vn(x,z,s){const xi=Math.floor(x),zi=Math.floor(z),fx=x-xi,fz=z-zi,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz),K=4294967296;
  const a=hash(xi,zi,s)/K,b=hash(xi+1,zi,s)/K,c=hash(xi,zi+1,s)/K,d=hash(xi+1,zi+1,s)/K;return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function fb(x,z,s,o){o=o||3;let v=0,a=.5,f=1,t=0;for(let i=0;i<o;i++){v+=a*vn(x*f,z*f,s+i*17);t+=a;a*=.5;f*=2;}return v/t;}
const ZB=1,XA=-4.6,XB=4.6,HALF=12,STEP=1.5,X0=-30,X1=30,Z0=-28,Z1=30,NX=X1-X0,NZ=Z1-Z0;
const chasmC=z=>2.2*Math.sin(z*.2+.3)+.05*z-1.1;
const chasmW=z=>3.3+.8*Math.sin(z*.3+1);
function rimD(x,z){const k=sm(1.6,4.5,Math.abs(z-ZB));return Math.abs(x-chasmC(z))-chasmW(z)+(fb(x*.45,z*.45,3)-.5)*2.2*k;}
const SS=(e,a)=>sm(a,a+.45,e);
function cellH(x,z){const e=-Math.max(rimD(x,z),-15.5-z);
  if(e>0){const n=s=>(fb(x*.5,z*.5,s,2)-.5)*.5;return -7.5*SS(e,0)-3*SS(e,.85+n(21))-4.5*SS(e,1.5+n(22));}
  const r=Math.max(Math.abs(x),-z)+(fb(x*.2,z*.2,11,2)-.5)*3,M=1-sm(9,9.45,z-(fb(x*.3,1,2,2)-.5)*4);
  let h=(1.5*SS(r,15)+1.5*SS(r,18)+3*SS(r,21)+3*SS(r,24.5))*M;
  h=Math.max(h,1.5*SS(x,6.5)*(1-sm(-7.95,-7.5,z)),1.5*(1-sm(-8.95,-8.5,x))*(1-sm(-9.95,-9.5,z)));
  const wb=chasmW(-15.5)+1.8;h=Math.max(h,3*(1-sm(-16.05,-15.6,z))*(1-sm(wb,wb+.45,Math.abs(x-chasmC(-15.5)))));
  return h;}
function rimX(z,side){let x=chasmC(z);for(let i=0;i<300&&cellH(x,z)<-.01;i++)x+=side*.05;return x;}
const PATHS=[[[-36,5],[-13,3.4],[-9,2],[XA,ZB]],[[XB,ZB],[8,.4],[10.4,-2.6],[13,-3.4],[30,-4]]];
function segD(px,pz,a,b){const vx=b[0]-a[0],vz=b[1]-a[1],t=clamp(((px-a[0])*vx+(pz-a[1])*vz)/(vx*vx+vz*vz),0,1);return Math.hypot(px-a[0]-vx*t,pz-a[1]-vz*t);}
function pathD(x,z){let d=99;for(const P of PATHS)for(let i=0;i<P.length-1;i++)d=Math.min(d,segD(x,z,P[i],P[i+1]));return d;}
const deckY=x=>{const t=clamp((x-XA)/(XB-XA),0,1);return .1-.36*Math.sin(Math.PI*t);};
const onBridge=(x,z)=>x>XA-.1&&x<XB+.1&&Math.abs(z-ZB)<.8;

/* ---------------- pixel textures ---------------- */
function groundTex(){const PPU=12,GX=-32,GZ=-30,GW=64,GH=64,W=GW*PPU,H=GH*PPU,c=cv(W,H),g=c.getContext('2d'),im=g.createImageData(W,H),d=im.data;
  const GR=['#3a6020','#466e24','#527c2a','#628c30','#749e3a','#88b048'].map(hex),DI=['#6e4a2a','#83583a','#946844','#a87a50','#bc9060'].map(hex),FL=[[244,240,230],[240,170,190],[190,150,230],[250,220,90]];
  for(let py=0;py<H;py++){const z=GZ+py/PPU;let pd=9;for(let px=0;px<W;px++){const x=GX+px/PPU,i=(py*W+px)*4;if(!(px&1))pd=pathD(x,z);
    const n=fb(x*.35,z*.35,3),n2=vn(x*2.2,z*2.2,8),edge=pd-1.05+(n2-.5)*.45;let col;
    if(edge<0){let t=n*3.2+(n2-.5)*1.2+1;if(hsh(px>>1,py>>1,5)<.025)t+=1.5;col=DI[Math.max(0,Math.min(4,Math.floor(t+bay(px,py)-.5)))];}
    else{let t=n*4.4+(n2-.5)*1.4+.6;if(edge<.35)t-=1.2*(1-edge/.35);const bl=hsh(px,py>>1,2);if(bl<.08)t+=1.2;else if(bl>.94)t-=1;col=GR[Math.max(0,Math.min(5,Math.floor(t+bay(px,py)-.5)))];if(hsh(px>>1,py>>1,11)<.004)col=FL[hsh(px,py,3)*4|0];}
    d[i]=col[0];d[i+1]=col[1];d[i+2]=col[2];d[i+3]=255;}}
  g.putImageData(im,0,0);return{c,GX,GZ,GW,GH};}
function rockTex(){const W=64,H=32,c=cv(W,H),g=c.getContext('2d'),R=RP(g);texFill(g,0,0,W,H,['#3a3848','#4c4a5c','#605e74','#787690'],23,6,(x,y)=>Math.sin(y*.9+Math.sin(x*.2)*1.5)*.2);
  for(let i=0;i<46;i++){const x=hsh(i,1,7)*W,y=2+hsh(i,2,7)*(H-4);R(x,y,2+(hsh(i,3,7)*5|0),2,'#8c8aa2');R(x,y,2,1,'#b4b2c6');}
  for(let i=0;i<14;i++){const x=hsh(i,4,9)*W,y=hsh(i,5,9)*H;R(x,y,1,3+(hsh(i,6,9)*5|0),'#2a2836');}
  for(let i=0;i<10;i++){const x=hsh(i,7,3)*W,y=hsh(i,8,3)*H;R(x,y,3,2,'#4a6a3a');R(x+1,y,1,1,'#6a8e46');}return c;}
function rockTopTex(){const c=cv(32,32),g=c.getContext('2d'),R=RP(g);texFill(g,0,0,32,32,['#45435a','#56546a','#6a6880','#807e96'],41,7);for(let i=0;i<16;i++){const x=hsh(i,1,2)*32,y=hsh(i,2,2)*32;R(x,y,3,1,'#9a98ae');R(x,y+1,3,1,'#34323f');}
  for(let i=0;i<8;i++){R(hsh(i,5,6)*32,hsh(i,6,6)*32,2,2,'#4f7240');}return c;}
function fallTex(){const c=cv(32,64),g=c.getContext('2d'),R=RP(g);R(0,0,32,64,'#6fb4dc');for(let x=0;x<32;x++){const k=hsh(x,0,3);const col=k<.3?'#4f9ccc':k<.6?'#8fcbe8':k<.85?'#c6e8f6':'#ffffff';for(let y=0;y<64;){const l=4+(hsh(x,y,5)*14|0);if(hsh(x,y,6)<.72)R(x,y,1,l,col);y+=l+1+(hsh(x,y,7)*5|0);}}return c;}
function mistTex(){const S=64,c=cv(S,S),g=c.getContext('2d'),im=g.createImageData(S,S);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=(y*S+x)*4;let v=0,a=.5,f=4,t=0;for(let o=0;o<3;o++){const xi=x/S*f,yi=y/S*f,X=Math.floor(xi),Y=Math.floor(yi),fx=xi-X,fy=yi-Y,u=fx*fx*(3-2*fx),w=fy*fy*(3-2*fy),m=n=>((n%f)+f)%f,K=4294967296;
      const A=hash(m(X),m(Y),o)/K,B=hash(m(X+1),m(Y),o)/K,C=hash(m(X),m(Y+1),o)/K,D=hash(m(X+1),m(Y+1),o)/K;v+=a*(A+(B-A)*u+(C-A)*w+(A-B-C+D)*u*w);t+=a;a*=.5;f*=2;}
    im.data[i]=im.data[i+1]=im.data[i+2]=255;im.data[i+3]=255*sm(.38,.8,v/t);}g.putImageData(im,0,0);return c;}
function glowTex(){const c=cv(64,64),g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return c;}
const GLOW=TX(glowTex(),null,null,{smooth:1,nomip:1});
const SHADOW_TEX=(()=>{const sc=cv(32,16),sg=sc.getContext('2d'),gr=sg.createRadialGradient(16,8,0,16,8,16);gr.addColorStop(0,'rgba(10,14,30,.75)');gr.addColorStop(1,'rgba(10,14,30,0)');sg.setTransform(1,0,0,.5,0,4);sg.fillStyle=gr;sg.fillRect(0,-8,32,32);return TX(sc,null,null,{smooth:1,nomip:1});})();

/* ---------------- quad accumulator ---------------- */
class Q{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[];this.k=0;}
  quad(P,N,UV,C){const ax=P[1][0]-P[0][0],ay=P[1][1]-P[0][1],az=P[1][2]-P[0][2],bx=P[2][0]-P[0][0],by=P[2][1]-P[0][1],bz=P[2][2]-P[0][2];
    const f=(ay*bz-az*by)*N[0]+(az*bx-ax*bz)*N[1]+(ax*by-ay*bx)*N[2];const b=this.k;
    for(let v=0;v<4;v++){this.p.push(P[v][0],P[v][1],P[v][2]);this.n.push(N[0],N[1],N[2]);this.u.push(UV[v][0],UV[v][1]);const c=C[v];this.c.push(c[0],c[1],c[2]);}this.k+=4;
    if(f>=0)this.i.push(b,b+1,b+2,b,b+2,b+3);else this.i.push(b,b+2,b+1,b,b+3,b+2);}
  poly(P,N,UV,C){const ax=P[1][0]-P[0][0],ay=P[1][1]-P[0][1],az=P[1][2]-P[0][2],bx=P[2][0]-P[0][0],by=P[2][1]-P[0][1],bz=P[2][2]-P[0][2];
    const f=(ay*bz-az*by)*N[0]+(az*bx-ax*bz)*N[1]+(ax*by-ay*bx)*N[2],b=this.k,n=P.length;
    for(let v=0;v<n;v++){this.p.push(P[v][0],P[v][1],P[v][2]);this.n.push(N[0],N[1],N[2]);this.u.push(UV[v][0],UV[v][1]);const c=C[v];this.c.push(c[0],c[1],c[2]);}this.k+=n;
    for(let v=1;v<n-1;v++){if(f>=0)this.i.push(b,b+v,b+v+1);else this.i.push(b,b+v+1,b+v);}}
  mesh(mat,cast){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setIndex(this.i);
    const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.castShadow=!!cast;scene.add(m);return m;}}
const depthCol=y=>{const k=sm(-15,-.5,y);return[lerp(.2,1,k),lerp(.27,1,k),lerp(.56,1,k)];};

/* ---------------- terrain: flat tiers with curved rims and near-vertical pixel cliffs ---------------- */
function clipY(P,lo,hi){let out=P;for(const [lim,sgn] of [[lo,1],[hi,-1]]){const inp=out;out=[];for(let i=0;i<inp.length;i++){const a=inp[i],b=inp[(i+1)%inp.length],da=(a[1]-lim)*sgn,db=(b[1]-lim)*sgn;
      if(da>=0)out.push(a);if((da>0&&db<0)||(da<0&&db>0)){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,lim,a[2]+(b[2]-a[2])*t]);}}if(out.length<3)return null;}return out;}
function buildTerrain(){const G=groundTex(),CS=.4,nx=Math.round((X1-X0)/CS),nz=Math.round((Z1-Z0)/CS),W=nx+1,Hh=new Float32Array(W*(nz+1)),LM=new Float32Array(W*(nz+1)),AO=new Float32Array(W*(nz+1));
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++)Hh[j*W+i]=cellH(X0+i*CS,Z0+j*CS);
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){let m=-99;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const ii=clamp(i+a,0,nx),jj=clamp(j+b,0,nz),v=Hh[jj*W+ii];if(v>m)m=v;}LM[j*W+i]=m;AO[j*W+i]=m>Hh[j*W+i]+.7?.6:1;}
  const top=new Q(),rtop=new Q(),lip=new Q(),wall=new Q();
  const tri=(ia,ib,ic)=>{const V=[ia,ib,ic].map(k=>{const i=k%W,j=(k-i)/W;return[X0+i*CS,Hh[k],Z0+j*CS];});
    const ax=V[1][0]-V[0][0],ay=V[1][1]-V[0][1],az=V[1][2]-V[0][2],bx=V[2][0]-V[0][0],by=V[2][1]-V[0][1],bz=V[2][2]-V[0][2];let n=[ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx];const l=Math.hypot(n[0],n[1],n[2])||1;n=n.map(v=>v/l);if(n[1]<0)n=n.map(v=>-v);
    const ao=[AO[ia],AO[ib],AO[ic]],yA=(V[0][1]+V[1][1]+V[2][1])/3;
    if(n[1]>.62){if(yA>-.2)top.poly(V,[0,1,0],V.map(p=>[(p[0]-G.GX)/G.GW,1-(p[2]-G.GZ)/G.GH]),ao.map(a=>[a,a,a]));else rtop.poly(V,[0,1,0],V.map(p=>[p[0]/2,p[2]/2]),V.map((p,q)=>depthCol(p[1]).map(c=>c*ao[q])));return;}
    const maxY=Math.max(V[0][1],V[1][1],V[2][1]),minY=Math.min(V[0][1],V[1][1],V[2][1]),tierTop=Math.round(Math.max(LM[ia],LM[ib],LM[ic])/STEP)*STEP,ux=Math.abs(n[0])>Math.abs(n[2]);
    for(let st=Math.ceil(maxY/STEP-1e-4)*STEP;st>minY+1e-4;st-=STEP){const P=clipY(V,st-STEP,st);if(!P)continue;const useLip=tierTop>=0&&Math.abs(st-tierTop)<.01;
      (useLip?lip:wall).poly(P,n,P.map(p=>[(ux?p[2]:p[0])/4,(p[1]-(st-STEP))/STEP]),P.map(p=>{const c=depthCol(p[1]),k=p[1]<minY+.25?.8:1;return[c[0]*k,c[1]*k,c[2]*k];}));}};
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*W+i,b=a+1,c=a+W,d=c+1;if(Math.abs(Hh[a]-Hh[d])<=Math.abs(Hh[b]-Hh[c])){tri(a,c,d);tri(a,d,b);}else{tri(a,c,b);tri(b,c,d);}}
  top.mesh(STD(TX(G.c,null,null),{vertexColors:true}),true);rtop.mesh(STD(TX(rockTopTex(),1,1),{vertexColors:true}),true);
  lip.mesh(STD(TX(cliffTex(),1,1),{vertexColors:true}),true);wall.mesh(STD(TX(rockTex(),1,1),{vertexColors:true}),true);}

/* ---------------- instanced billboard sprites (from Willowmere) ---------------- */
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
function sprites(canvas,w,h,list,o){o=o||{};const tex=TX(canvas);let geo;if(o.shape==='pine')geo=pineGeo(w,h);else{geo=new THREE.PlaneGeometry(w,h);geo.translate(0,h/2,0);}
  const mat=new THREE.MeshLambertMaterial({map:tex,alphaTest:.5,side:THREE.DoubleSide});if(o.sway)swayPatch(mat,h,o.sway,canvas.width+'x'+canvas.height+o.sway);
  const im=new THREE.InstancedMesh(geo,mat,Math.max(1,list.length));const M=new THREE.Matrix4(),Qt=new THREE.Quaternion(),S=new THREE.Vector3(),P=new THREE.Vector3();
  list.forEach((it,i)=>{const s=it.s==null?1:it.s;S.set(it.flip?-s:s,s,s);P.set(it.x,it.y!=null?it.y:cellH(it.x,it.z),it.z);M.compose(P,Qt,S);im.setMatrixAt(i,M);});
  if(!list.length){M.makeScale(0,0,0);im.setMatrixAt(0,M);}im.instanceMatrix.needsUpdate=true;im.castShadow=!!o.cast;im.receiveShadow=true;
  if(o.cast){const dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:tex,alphaTest:.5,side:THREE.DoubleSide});if(o.sway)swayPatch(dm,h,o.sway,'d'+canvas.width+o.sway);im.customDepthMaterial=dm;}
  im.frustumCulled=false;scene.add(im);return im;}

const OBST=[];
const flat=(x,z,r)=>{const h=cellH(x,z);r=r||.6;return cellH(x+r,z)===h&&cellH(x-r,z)===h&&cellH(x,z+r)===h&&cellH(x,z-r)===h;};
function buildPlants(){
  const pines=[[],[],[]];let k=0;
  for(let i=0;i<900;i++){const x=rnd(-29,29),z=rnd(-27,10);const h=cellH(x,z);if(h<1.5||!flat(x,z,.8))continue;if(fb(x*.2,z*.2,4,2)<.36)continue;pines[k++%3].push({x,z,s:rnd(.75,1.15),flip:RR()<.5});}
  for(const p of [[-10.5,-9],[-7.2,-10.8],[9.5,-8.6],[11.4,-10.6],[-11.3,-6.2],[4.2,-10.4],[11.6,-5.4]]){if(cellH(p[0],p[1])>=0&&flat(p[0],p[1],.6)){pines[k++%3].push({x:p[0],z:p[1],s:rnd(.7,.9)});OBST.push([p[0],p[1],.45]);}}
  pines.forEach((P,i)=>{if(P.length)sprites(pineTex(31+i*5,i),4.2,12.6,P,{cast:1,sway:.25,shape:'pine'});});
  const oaks=[{x:-8.2,z:-4.6,s:.95},{x:7.4,z:-5.2,s:1},{x:-11.4,z:-2.2,s:.8},{x:10.8,z:-.6,s:.75}].filter(o=>cellH(o.x,o.z)===0&&flat(o.x,o.z,.6));oaks.forEach(o=>OBST.push([o.x,o.z,.45]));sprites(oakTex(4),5.6,6.35,oaks,{cast:1,sway:.18});
  const bushes=[[],[]];for(let i=0;i<260;i++){const x=rnd(-20,20),z=rnd(-16,20);if(cellH(x,z)<0||!flat(x,z,.5)||pathD(x,z)<1.6)continue;if(Math.abs(x)<12&&Math.abs(z)<12&&RR()<.72)continue;bushes[i%2].push({x,z,s:rnd(.7,1.3),flip:RR()<.5});}
  for(const side of [-1,1])for(let z=-12;z<14;z+=rnd(1.6,3)){if(Math.abs(z-ZB)<2.4)continue;let x=rimX(z,side)+side*.8;if(cellH(x,z)===0&&pathD(x,z)>1.5)bushes[(z|0)&1].push({x,z,s:rnd(.7,1.1),flip:RR()<.5});}
  bushes.forEach((B,i)=>sprites(bushTex(3+i),1.6,1.05,B,{sway:.04,cast:1}));
  const at=grassAtlas(),cells=[];for(let i=0;i<8;i++){const c=cv(16,16);c.getContext('2d').drawImage(at,i*16,0,16,16,0,0,16,16);cells.push(c);}
  const tufts=cells.map(()=>[]);for(let i=0;i<2600;i++){const x=rnd(-22,22),z=rnd(-18,22);if(cellH(x,z)<0||pathD(x,z)<1.25||!flat(x,z,.2))continue;const t=RR()<.8?(RR()*4|0):4+(RR()*4|0);tufts[t].push({x,z,s:rnd(.7,1.3),flip:RR()<.5});}
  tufts.forEach((Tt,i)=>{if(Tt.length)sprites(cells[i],.6,.6,Tt,{sway:.05});});
  const mush=[];for(let i=0;i<40;i++){const x=rnd(-12,12),z=rnd(-12,12);if(cellH(x,z)!==0||pathD(x,z)<1.4||!flat(x,z,.3))continue;mush.push({x,z,s:rnd(.7,1.1),flip:RR()<.5});}sprites(mushSpr(),.6,.52,mush,{});
}

/* ---------------- rocks ---------------- */
function buildRocks(){const P=new THREE.IcosahedronGeometry(1,1).attributes.position.array,n=P.length/3,pos=[],uv=[];if(!(n>0))return;
  const put=(x,z,s,sy,solid,y)=>{const r=mulberry((x*91+z*57+s*13)|0),ry=r()*6.28,c=Math.cos(ry),sn=Math.sin(ry),y0=(y!=null?y:cellH(x,z))+s*sy*.35;
    for(let i=0;i<n;i++){let px=P[i*3],py=P[i*3+1],pz=P[i*3+2];const k=1+(fb(px*1.5+py*2+x,pz*1.5-py+z,7,2)-.5)*.7;px*=k*s;py*=k*s*sy;pz*=k*s;if(py<-s*sy*.45)py=-s*sy*.45;const X=px*c+pz*sn,Z=-px*sn+pz*c;pos.push(x+X,y0+py,z+Z);uv.push((X+Z)*.45,py*.45);}
    if(solid)OBST.push([x,z,s*.8]);};
  for(const c of [[-9.6,7.6,1.3],[9.6,6.8,1.4],[-10.8,9.8,.9],[10.4,10.2,1],[-6.6,9.2,.7],[6.4,9.6,.8],[5.9,-2.6,.7],[-6.2,-2.4,.6],[2.4,10.6,.9],[-3.2,11,.6]]){if(cellH(c[0],c[1])!==0)continue;put(c[0],c[1],c[2],rnd(.6,.9),1);for(let i=0;i<2;i++){const a=RR()*6.28,d=c[2]*rnd(1,1.5);if(cellH(c[0]+Math.cos(a)*d,c[1]+Math.sin(a)*d)===0)put(c[0]+Math.cos(a)*d,c[1]+Math.sin(a)*d,c[2]*rnd(.3,.5),.7);}}
  for(const s of [-1,1])put(s<0?XA+.75:XB-.75,ZB+1.6,.66,.8,1),put(s<0?XA+.75:XB-.75,ZB-1.6,.66,.8,1);
  for(const side of [-1,1])for(let z=-14.5;z<24;z+=rnd(1.9,3.6)){if(Math.abs(z-ZB)<2.3)continue;const x=rimX(z,side),s=rnd(.5,1.15);put(x+side*rnd(-.25,.3),z,s,rnd(.65,.95),0,-s*.15);if(RR()<.45)put(x-side*rnd(.5,.9),z+rnd(-.4,.4),s*rnd(.5,.8),.8,0,cellH(x-side*.9,z)-.2);}
  for(let i=0;i<60;i++){const x=rnd(-13,13),z=rnd(-13,13);const h=cellH(x,z);if(h>=-.1||h<-14||!flat(x,z,.3))continue;put(x,z,rnd(.5,1.1),rnd(.6,1));}
  for(let i=0;i<40;i++){const x=rnd(-14,14),z=rnd(-13,15);if(cellH(x,z)!==0||pathD(x,z)<1.3||!flat(x,z,.4))continue;put(x,z,rnd(.14,.3),.7);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  const m=new THREE.Mesh(g,STD(TX(stoneTile(5),1,1)));m.castShadow=true;m.receiveShadow=true;scene.add(m);}

/* ---------------- bridge + props ---------------- */
const LAMPS=[];let POOL=null,GLOWP=null;
function buildBridge(){const dm=new THREE.Object3D(),col=new THREE.Color();
  const wood=STD(TX(plankTile('#8a5a32'),1,1)),dark=LAMB({color:'#4a2e1c'});const np=30,pl=new THREE.InstancedMesh(new THREE.BoxGeometry(.28,.09,1.8),wood,np);let k=0;
  for(let i=0;i<np;i++){const x=lerp(XA+.05,XB-.05,i/(np-1));if(i===11||i===19)continue;const y=deckY(x),sl=(deckY(x+.1)-deckY(x-.1))/.2;dm.position.set(x,y-.045,ZB+rnd(-.04,.04));dm.rotation.set(i===12?.14:0,rnd(-.04,.04),Math.atan(sl));dm.scale.set(1,1,i===12?.84:1);dm.updateMatrix();pl.setMatrixAt(k,dm.matrix);const t=rnd(.78,1.06);col.setRGB(t,t,t);pl.setColorAt(k,col);k++;}
  pl.count=k;pl.castShadow=true;pl.receiveShadow=true;scene.add(pl);
  const seg=(a,b,t,mat)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.hypot(dx,dy,dz),m=new THREE.Mesh(new THREE.BoxGeometry(L,t,t),mat);m.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);m.rotation.z=Math.atan2(dy,Math.hypot(dx,dz));m.rotation.y=-Math.atan2(dz,dx);m.castShadow=true;scene.add(m);};
  const rope=LAMB({color:'#b89a66'});
  for(const s of [-1,1]){const zz=ZB+s*.86,N=10;for(let i=0;i<N;i++){const xa=lerp(XA-.2,XB+.2,i/N),xb=lerp(XA-.2,XB+.2,(i+1)/N),sag=t=>.95-.14*Math.sin(Math.PI*t);
      seg([xa,deckY(xa)-.14,zz-s*.08],[xb,deckY(xb)-.14,zz-s*.08],.11,dark);seg([xa,deckY(xa)+sag(i/N),zz],[xb,deckY(xb)+sag((i+1)/N),zz],.06,rope);
      const end=i===0,xp=xa,h=end?1.5:sag(i/N)+.06;const p=new THREE.Mesh(new THREE.BoxGeometry(end?.2:.1,h+.3,end?.2:.1),end?wood:dark);p.position.set(xp,deckY(xp)+h/2-.15,zz);p.castShadow=true;scene.add(p);if(end)OBST.push([xp,zz,.22]);}
    const xe=XB+.2,pe=new THREE.Mesh(new THREE.BoxGeometry(.2,1.8,.2),wood);pe.position.set(xe,deckY(xe)+.6,zz);pe.castShadow=true;scene.add(pe);OBST.push([xe,zz,.22]);}
  const lamps=[{x:XA-.75,z:ZB+1.25},{x:XB+.75,z:ZB-1.25},{x:-9.6,z:3.6},{x:9.8,z:-1.3}];sprites(lampSpr(),.5,1.85,lamps,{cast:1});lamps.forEach(l=>OBST.push([l.x,l.z,.2]));
  const pos=new Float32Array(lamps.length*3);lamps.forEach((l,i)=>{pos[i*3]=l.x;pos[i*3+1]=1.5;pos[i*3+2]=l.z;});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  GLOWP=new THREE.Points(g,new THREE.PointsMaterial({map:GLOW,size:3.4,color:'#ffd9a0',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));GLOWP.frustumCulled=false;scene.add(GLOWP);
  POOL=new THREE.InstancedMesh(new THREE.PlaneGeometry(9,9).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:GLOW,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0,color:new THREE.Color(1,.72,.38),polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),lamps.length);
  lamps.forEach((l,i)=>{dm.position.set(l.x,.08,l.z);dm.rotation.set(0,0,0);dm.scale.set(1,1,1);dm.updateMatrix();POOL.setMatrixAt(i,dm.matrix);});POOL.frustumCulled=false;scene.add(POOL);}
function buildProps(){const add=(geo,mat,x,y,z,rx,ry,rz)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;};
  const stone=STD(TX(stoneTile(5),1,1)),brick=STD(TX(brickTile(),1,1)),crate=STD(TX(crateTex(),1,1)),barrel=STD(TX(barrelTex(),1,1));
  // ruined colonnade (west)
  const col=(x,z,h,cap)=>{add(new THREE.BoxGeometry(.7,h,.7),stone,x,h/2,z,0,rnd(-.1,.1));add(new THREE.BoxGeometry(.95,.25,.95),stone,x,.125,z);if(cap)add(new THREE.BoxGeometry(1,.25,1),stone,x,h+.12,z,0,rnd(-.2,.2));OBST.push([x,z,.6]);};
  col(-9.6,-.9,2.6,1);col(-7.4,-1.6,1.5,0);col(-5.9,-.9,.7,0);add(new THREE.BoxGeometry(.7,.7,1.4),stone,-8.4,.35,.2,0,.5,0);OBST.push([-8.4,.2,.75]);
  for(let i=0;i<4;i++){const x=-11.4+i*1,h=[1.2,.9,.6,.3][i];add(new THREE.BoxGeometry(1,h,.6),brick,x,h/2,-3.4);OBST.push([x,-3.4,.55]);}
  // stone slabs at the bridge heads
  for(const e of [[XA-.1,-1],[XB+.1,1]])for(let i=0;i<3;i++)for(let j=-1;j<=1;j++){const x=e[0]+e[1]*(i*.8+.4),z=ZB+j*.8;add(new THREE.BoxGeometry(.76,.1,.76),stone,x,.04+rnd(0,.02),z,0,rnd(-.06,.06)).castShadow=false;}
  // crates, barrels, signpost
  const cr=(x,z,s,ry,y)=>{add(new THREE.BoxGeometry(s,s,s),crate,x,(y||0)+s/2,z,0,ry);if(!y)OBST.push([x,z,s*.7]);};cr(-7.2,3.9,.75,.3);cr(-8,3.7,.6,-.2);cr(-7.5,3.85,.45,.7,.68);cr(7.2,2.7,.7,.2);
  for(const b of [[-6.5,4.5],[6.5,3.1],[7.9,3.2]]){add(new THREE.CylinderGeometry(.3,.3,.8,10),barrel,b[0],.4,b[1]);OBST.push([b[0],b[1],.4]);}
  const sg=signpostSpr('Eastern Cliffs','East →');sprites(sg,sg.width/26,sg.height/26,[{x:-6,z:-.35}],{cast:1});OBST.push([-6,-.35,.25]);
  // guardian stone with floating crystal (east)
  const gx=9.3,gz=1.6;add(new THREE.BoxGeometry(1.1,.4,1.1),stone,gx,.2,gz);add(new THREE.BoxGeometry(.7,1.5,.5),stone,gx,1.1,gz,0,.2,.04);OBST.push([gx,gz,.8]);
  const cry=new THREE.Mesh(new THREE.OctahedronGeometry(.36,0),new THREE.MeshBasicMaterial({map:TX(crystalTex(),1,1),color:new THREE.Color(1.6,1.9,2.2)}));scene.add(cry);
  const gs=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color:'#7fd8ff',transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending}));gs.scale.setScalar(2.4);scene.add(gs);
  TICK.push(t=>{cry.position.set(gx,2.55+Math.sin(t*1.4)*.12,gz);cry.rotation.y=t*.8;gs.position.copy(cry.position);});}
const TICK=[];

/* ---------------- chasm: river, waterfall, mist, crystals, motes ---------------- */
let WT=null,FT=null,MT=[];const DIM=[];const dim=m=>{m.userData.c=[m.color.r,m.color.g,m.color.b];DIM.push(m);return m;};
function buildChasm(){WT=TX(waterTex(),10,18);const w=new THREE.Mesh(new THREE.PlaneGeometry(40,72).rotateX(-Math.PI/2),STD(WT,{emissive:new THREE.Color('#0c3a48'),emissiveIntensity:.9,color:'#9fe0e6'}));w.position.set(0,-14.3,1);scene.add(w);
  // waterfall on the back wall of the gorge, facing the camera
  const wz=-15.2,wx=chasmC(-15.5)+.2;FT=TX(fallTex(),1.5,4);
  const f=new THREE.Mesh(new THREE.PlaneGeometry(3,17.3),dim(new THREE.MeshBasicMaterial({map:FT,transparent:true,opacity:.92})));f.position.set(wx,-5.65,wz);f.rotation.x=-.045;scene.add(f);
  const sp=dim(new THREE.SpriteMaterial({map:GLOW,color:'#e6f8ff',transparent:true,opacity:.6,depthWrite:false}));for(let i=0;i<5;i++){const s=new THREE.Sprite(sp);s.scale.set(rnd(3.5,5.5),rnd(2,3),1);s.position.set(wx+rnd(-1.4,1.4),-13.6+rnd(0,1.2),wz+rnd(.6,1.8));scene.add(s);}
  const mt=mistTex();for(const [y,op,c,rp] of [[-12,.5,'#a8dcea',3],[-8.6,.3,'#b6c2f2',2]]){const t=TX(mt,rp,rp*1.6,{smooth:1});const m=new THREE.Mesh(new THREE.PlaneGeometry(40,64).rotateX(-Math.PI/2),dim(new THREE.MeshBasicMaterial({map:t,color:c,transparent:true,opacity:op,depthWrite:false})));m.position.set(0,y,1);m.renderOrder=3;scene.add(m);MT.push(t);}
  // glowing crystals on the terraces
  const cm=new THREE.MeshBasicMaterial({map:TX(crystalTex(),1,1),color:new THREE.Color(1.3,1.9,2)}),cg=new THREE.OctahedronGeometry(.3,0),L=[];
  for(let i=0;i<400&&L.length<34;i++){const x=rnd(-12,12),z=rnd(-13,14),h=cellH(x,z);if(h>=0||h<-14||!flat(x,z,.3))continue;L.push([x,h,z]);}
  const im=new THREE.InstancedMesh(cg,cm,L.length*2),dm=new THREE.Object3D();L.forEach((p,i)=>{for(let k=0;k<2;k++){dm.position.set(p[0]+k*.3,p[1]+.35+k*.1,p[2]+k*.15);dm.rotation.set(rnd(-.3,.3),rnd(0,3),rnd(-.3,.3));dm.scale.set(k?.6:1,k?1.4:2.2,k?.6:1);dm.updateMatrix();im.setMatrixAt(i*2+k,dm.matrix);}});scene.add(im);
  const gp=new Float32Array(L.length*3);L.forEach((p,i)=>{gp[i*3]=p[0];gp[i*3+1]=p[1]+.6;gp[i*3+2]=p[2];});const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(gp,3));
  const pts=new THREE.Points(gg,new THREE.PointsMaterial({map:GLOW,size:3.2,color:'#4fd6ff',transparent:true,opacity:.42,depthWrite:false,blending:THREE.AdditiveBlending}));pts.frustumCulled=false;scene.add(pts);
  // rising motes
  const N=70,pp=new Float32Array(N*3),B=[];for(let i=0;i<N;i++){const z=rnd(-13,15);B.push([chasmC(z)+rnd(-3,3),z,RR()*20,rnd(.5,1.1)]);}const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(pp,3));
  const mo=new THREE.Points(mg,new THREE.PointsMaterial({map:GLOW,size:.5,color:'#8ff0ff',transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending}));mo.frustumCulled=false;scene.add(mo);
  TICK.push(t=>{for(let i=0;i<N;i++){const b=B[i],k=((t*.045*b[3]+b[2])%1);pp[i*3]=b[0]+Math.sin(t*.7+b[2]*9)*.6;pp[i*3+1]=-14+k*19;pp[i*3+2]=b[1]+Math.cos(t*.5+b[2]*7)*.6;}mg.attributes.position.needsUpdate=true;});}

/* ---------------- hero (same sprite as Willowmere) ---------------- */
const CHW=1.12,CHH=1.75;let hero=null;
function mkHero(x,z){const frames={};for(const d of ['down','up','left','right'])frames[d]={idle:HERO[d].idle.map(c=>TX(c,null,null,{nomip:1})),walk:HERO[d].walk.map(c=>TX(c,null,null,{nomip:1}))};
  const mat=new THREE.MeshLambertMaterial({map:frames.down.idle[0],alphaTest:.5,side:THREE.DoubleSide});const geo=new THREE.PlaneGeometry(CHW,CHH);geo.translate(0,CHH/2,0);
  const m=new THREE.Mesh(geo,mat);m.castShadow=true;m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:mat.map,alphaTest:.5,side:THREE.DoubleSide});
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.55),new THREE.MeshBasicMaterial({map:SHADOW_TEX,transparent:true,depthWrite:false,opacity:.55}));sh.rotation.x=-Math.PI/2;
  scene.add(m);scene.add(sh);return{frames,mat,m,sh,x,z,y:0,dir:'right',moving:false,run:false,t:0};}
const groundY=(x,z)=>onBridge(x,z)?deckY(x):0;
function canStand(x,z){if(onBridge(x,z))return true;if(Math.abs(x)>HALF-.3||Math.abs(z)>HALF-.3)return false;const r=.28;for(const [a,b] of [[r,0],[-r,0],[0,r],[0,-r]])if(Math.abs(cellH(x+a,z+b))>.02)return false;
  for(const o of OBST){const dx=x-o[0],dz=z-o[1],rr=o[2]+.26;if(dx*dx+dz*dz<rr*rr)return false;}return true;}

/* ---------------- lights ---------------- */
const SUN=[-.48,.74,.47];
const hemi=new THREE.HemisphereLight('#c8d8f4','#5a4a30',1.16);scene.add(hemi);
const sun=new THREE.DirectionalLight('#ffe2b8',2.1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);{const S=sun.shadow.camera;S.left=-30;S.right=30;S.top=30;S.bottom=-30;S.near=1;S.far=140;}sun.shadow.bias=-.0005;sun.shadow.normalBias=.04;sun.shadow.radius=3.5;scene.add(sun);scene.add(sun.target);
let DUSK=0,duskT=0;const cA=new THREE.Color(),cB=new THREE.Color();
function applyTime(){const k=DUSK;sun.color.copy(cA.set('#ffe2b8')).lerp(cB.set('#ff8a5a'),k);sun.intensity=lerp(2.1,1.05,k);hemi.color.copy(cA.set('#c8d8f4')).lerp(cB.set('#5a62b8'),k);hemi.groundColor.copy(cA.set('#5a4a30')).lerp(cB.set('#241e40'),k);hemi.intensity=lerp(1.16,.86,k);
  cA.set('#aebbe6').lerp(cB.set('#3a3c7c'),k);scene.fog.color.copy(cA);scene.background.copy(cA);if(GLOWP)GLOWP.material.opacity=k*.5;if(POOL)POOL.material.opacity=k*.42;const dk=lerp(1,.5,k);for(const m of DIM)m.color.setRGB(m.userData.c[0]*dk,m.userData.c[1]*dk,m.userData.c[2]*dk);}

/* ---------------- post (Willowmere "Soft" look) ---------------- */
const VQ='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const TiltShader={uniforms:{tDiffuse:{value:null},dir:{value:new THREE.Vector2(1,0)},focus:{value:.4},band:{value:.12},amount:{value:2.2},res:{value:new THREE.Vector2(1,1)}},vertexShader:VQ,
  fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 dir,res;uniform float focus,band,amount;varying vec2 vUv;
  void main(){float d=abs(vUv.y-focus);float k=smoothstep(band,band+.32,d)*amount;if(k<.05){gl_FragColor=texture2D(tDiffuse,vUv);return;}
    vec4 s=vec4(0.);float tot=0.;for(int i=-3;i<=3;i++){float w=exp(-float(i*i)/5.);s+=texture2D(tDiffuse,vUv+dir*float(i)*k*1.5/res)*w;tot+=w;}gl_FragColor=s/tot;}`};
const GradeShader={uniforms:{tDiffuse:{value:null},uT:{value:0},uAsp:{value:1},uRay:{value:1}},vertexShader:VQ,
  fragmentShader:`uniform sampler2D tDiffuse;uniform float uT,uAsp,uRay;varying vec2 vUv;
  void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;vec2 p=vec2(vUv.x*uAsp,vUv.y);float a=p.x*.82+p.y*.57;float ray=0.;
    for(int i=0;i<4;i++){float fi=float(i);float w=.035+.02*fi;float x=fract(a*.9+fi*.29+sin(uT*.07+fi)*.015);ray+=smoothstep(w,0.,abs(x-.5))*(.5+.5*sin(uT*.4+fi*2.));}
    float mask=smoothstep(.15,1.,vUv.y)*smoothstep(1.4,.2,vUv.x*uAsp*.6+(1.-vUv.y));c+=vec3(1.,.9,.7)*ray*mask*.05*uRay;
    c*=vec3(1.05,1.,.93);float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,.97);c=c*.9+vec3(.024,.021,.026);c*=vec3(1.03,1.,1.02);vec2 q=vUv-.5;q.x*=uAsp*.75;c*=clamp(1.-dot(q,q)*.35,0.,1.);gl_FragColor=vec4(c,1.);}`};
let composer,tiltH,tiltV,bloom,grade;
function buildPost(){composer=new EffectComposer(renderer);composer.setPixelRatio(DPR);composer.setSize(innerWidth,innerHeight);composer.addPass(new RenderPass(scene,camera));
  tiltH=new ShaderPass(TiltShader);tiltV=new ShaderPass(TiltShader);tiltV.uniforms.dir.value.set(0,1);composer.addPass(tiltH);composer.addPass(tiltV);
  bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.5,1,.72);composer.addPass(bloom);grade=new ShaderPass(GradeShader);composer.addPass(grade);composer.addPass(new OutputPass());onResize();}
function onResize(){const w=innerWidth,h=innerHeight;renderer.setPixelRatio(DPR);renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
  if(composer){composer.setPixelRatio(DPR);composer.setSize(w,h);for(const p of [tiltH,tiltV])p.uniforms.res.value.set(w*DPR,h*DPR);grade.uniforms.uAsp.value=w/h;}}
addEventListener('resize',onResize);

/* ---------------- input + UI ---------------- */
const keys={};let zoomT=2,zoom=2;const ZD={2:21,1:31,.5:46};
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();});addEventListener('keyup',e=>{keys[e.code]=false;});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
function setZoom(z){zoomT=z;document.querySelectorAll('#zoom button').forEach(b=>b.classList.toggle('on',+b.dataset.z===z));}
document.querySelectorAll('#zoom button').forEach(b=>b.onclick=()=>setZoom(+b.dataset.z));
addEventListener('wheel',e=>{setZoom(e.deltaY>0?(zoomT===2?1:.5):(zoomT===.5?1:2));},{passive:true});
document.querySelectorAll('#pad button').forEach(b=>{const k=b.dataset.k,d=e=>{e.preventDefault();keys[k]=true;},u=e=>{e.preventDefault();keys[k]=false;};b.addEventListener('pointerdown',d);b.addEventListener('pointerup',u);b.addEventListener('pointerleave',u);b.addEventListener('pointercancel',u);});
let tiltOn=true;$('tiltb').onclick=()=>{tiltOn=!tiltOn;$('tiltb').textContent='Tilt-shift: '+(tiltOn?'ON':'OFF');};
$('todb').onclick=()=>{duskT=duskT?0:1;$('todb').textContent='Time: '+(duskT?'Dusk':'Day');};

/* ---------------- loop ---------------- */
const tgt=new THREE.Vector3(),tmpV=new THREE.Vector3();let last=0,T0=0,fpsA=60,fpsT=0,qT=0,qLow=0;
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;T0+=dt;U.time.value=T0;
  let mx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),mz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
  hero.moving=!!(mx||mz);hero.run=!!(keys.ShiftLeft||keys.ShiftRight);hero.t+=dt;
  if(hero.moving){const l=Math.hypot(mx,mz),sp=(hero.run?5.2:3.1)*dt;mx=mx/l*sp;mz=mz/l*sp;if(Math.abs(mx)>Math.abs(mz))hero.dir=mx>0?'right':'left';else hero.dir=mz>0?'down':'up';
    if(canStand(hero.x+mx,hero.z))hero.x+=mx;if(canStand(hero.x,hero.z+mz))hero.z+=mz;}
  hero.y+=(groundY(hero.x,hero.z)-hero.y)*Math.min(1,dt*14);
  const set=hero.frames[hero.dir],arr=hero.moving?set.walk:set.idle,f=hero.moving?Math.floor(hero.t*(hero.run?11:8))%4:Math.floor(hero.t*1.6)%2,tex=arr[f];
  if(hero.mat.map!==tex){hero.mat.map=tex;hero.m.customDepthMaterial.map=tex;}
  zoom+=(zoomT-zoom)*Math.min(1,dt*5);const dist=zoom>=1?ZD[1]+(ZD[2]-ZD[1])*(zoom-1):ZD[.5]+(ZD[1]-ZD[.5])*(zoom-.5)/.5;
  tgt.x+=(hero.x-tgt.x)*Math.min(1,dt*6);tgt.z+=(hero.z-tgt.z)*Math.min(1,dt*6);tgt.y+=(hero.y+.9-tgt.y)*Math.min(1,dt*4);
  const pitch=THREE.MathUtils.degToRad(25.5);camera.position.set(tgt.x,tgt.y+Math.sin(pitch)*dist,tgt.z+Math.cos(pitch)*dist);camera.lookAt(tgt);camera.updateMatrixWorld();
  hero.m.position.set(hero.x,hero.y+.02,hero.z);hero.m.quaternion.copy(camera.quaternion);hero.sh.position.set(hero.x,hero.y+.03,hero.z+.05);
  sun.position.set(tgt.x+SUN[0]*70,SUN[1]*70,tgt.z+SUN[2]*70);sun.target.position.set(tgt.x,0,tgt.z);
  scene.fog.near=dist+10;scene.fog.far=dist+95;
  if(Math.abs(DUSK-duskT)>.001){DUSK+=(duskT-DUSK)*Math.min(1,dt*1.6);applyTime();}
  if(WT){WT.offset.y=T0*.05;WT.offset.x=Math.sin(T0*.2)*.02;}if(FT)FT.offset.y=T0*.9;MT.forEach((t,i)=>{t.offset.x=T0*(i?-.004:.006);t.offset.y=T0*.003;});
  for(const fn of TICK)fn(T0);
  tmpV.set(hero.x,hero.y+.8,hero.z).project(camera);const amt=tiltOn?(zoom>=1?1.6+.8*(zoom-1):1.2+.4*(zoom-.5)/.5):0;for(const p of [tiltH,tiltV]){p.uniforms.focus.value=tmpV.y*.5+.5;p.uniforms.amount.value=amt;p.enabled=amt>0;}
  grade.uniforms.uT.value=T0;grade.uniforms.uRay.value=1-DUSK;
  composer.render();
  fpsA=fpsA*.95+(1/Math.max(dt,.001))*.05;if((fpsT+=dt)>.5){fpsT=0;$('fps').textContent=Math.round(fpsA)+' fps · quality '+(4-qLow);}
  if(T0>7&&(qT+=dt)>3){qT=0;if(fpsA<40&&qLow<4){qLow++;if(qLow===1){DPR=.8;onResize();}else if(qLow===2){bloom.enabled=false;}else if(qLow===3){sun.shadow.mapSize.set(1024,1024);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}else{DPR=.62;onResize();}}}}

/* ---------------- boot ---------------- */
const tick=()=>new Promise(r=>setTimeout(r,20));
(async()=>{try{
  buildTerrain();await tick();buildRocks();buildPlants();await tick();buildBridge();buildProps();buildChasm();
  hero=mkHero(-6.4,1.2);hero.y=groundY(hero.x,hero.z);tgt.set(hero.x,hero.y+.9,hero.z);
  buildPost();applyTime();
  window.__cliff={state:()=>({x:hero.x,z:hero.z,fps:Math.round(fpsA)}),h:cellH,rimD,can:canStand};
  window.__ok=true;$('loading').classList.add('done');requestAnimationFrame(t=>{last=t;frame(t);});
}catch(e){console.error(e);$('ltxt').textContent='Error: '+e.message;}})();
