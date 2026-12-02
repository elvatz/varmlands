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
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
try{$('app').appendChild(renderer.domElement);}catch(e){}
const scene=new THREE.Scene();scene.background=new THREE.Color('#0d1624');scene.fog=new THREE.Fog('#0d1624',40,110);
const camera=new THREE.PerspectiveCamera(30,innerWidth/innerHeight,.5,400);
const ANI=Math.min(4,renderer.capabilities.getMaxAnisotropy());
function TX(c,rx,ry,o){o=o||{};const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  t.magFilter=o.smooth?THREE.LinearFilter:THREE.NearestFilter;t.minFilter=o.nomip?(o.smooth?THREE.LinearFilter:THREE.NearestFilter):THREE.LinearMipmapLinearFilter;t.generateMipmaps=!o.nomip;t.anisotropy=ANI;
  if(rx!=null){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);}else{t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;}return t;}
const LAMB=o=>new THREE.MeshLambertMaterial(o),STD=(map,o)=>tint(LAMB(Object.assign({map},o||{})));
// cheap depth tint: everything below the walkways fades toward cool blue (one varying, no texture lookups)
function tint(m){const prev=m.onBeforeCompile,had=!!m.userData.patched,pk=had&&m.customProgramCacheKey?m.customProgramCacheKey():'plain';
  m.onBeforeCompile=(s,r)=>{if(had)prev(s,r);
    s.vertexShader='varying float vWY;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{vec4 wpT=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwpT=instanceMatrix*wpT;\n#endif\nvWY=(modelMatrix*wpT).y;}');
    s.fragmentShader='varying float vWY;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=mix(vec3(.5,.86,.88),vec3(1.),smoothstep(-5.4,-.05,vWY));');};
  m.customProgramCacheKey=()=>pk+'tint';m.userData.patched=true;return m;}
const U={time:{value:0}};

/* ---------------- noise + world shape (sea cave basin, rock shelf, half-sunk ship) ---------------- */
function vn(x,z,s){const xi=Math.floor(x),zi=Math.floor(z),fx=x-xi,fz=z-zi,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz),K=4294967296;
  const a=hash(xi,zi,s)/K,b=hash(xi+1,zi,s)/K,c=hash(xi,zi+1,s)/K,d=hash(xi+1,zi+1,s)/K;return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function fb(x,z,s,o){o=o||3;let v=0,a=.5,f=1,t=0;for(let i=0;i<o;i++){v+=a*vn(x*f,z*f,s+i*17);t+=a;a*=.5;f*=2;}return v/t;}
const HALF=12.6,SEA=-4.5,SHELF=1.5,STEP=1.5,X0=-30,X1=30,Z0=-28,Z1=30;
const SS=(e,a)=>sm(a,a+.45,e);
function cellH(x,z){const q=Math.pow(Math.pow(Math.abs(x),4)+Math.pow(Math.abs(Math.min(z,0)),4),.25),rr=q-11.6+(fb(x*.3,z*.3,3)-.5)*2.2,M=1-sm(9,9.45,z);
  const wall=6*SS(rr,0)+(1.5*SS(rr,.9)+3*SS(rr,2.1)+4.5*SS(rr,3.7)+6*SS(rr,5.6))*M,shelf=6*SS(z-9.3-(fb(x*.35,2,7)-.5)*1.6*sm(2,4.5,Math.abs(x+1.5)),0);
  return SEA+Math.max(wall,shelf);}
// ship: long axis on x, bow (broken) to the west, stern castle to the east
const hullW=x=>x<-4.4||x>9.8?0:(x<-2?lerp(2.8,3,(x+4.4)/2.4):x>7?3-.5*Math.pow((x-7)/2.8,2):3);
const deckAt=x=>x>3.5?3.3:x>-1.5?1.5:lerp(1.5,.75,(-1.5-x)/2.9);
function walkH(x,z){
  if(x>=1.9&&x<=3.5&&Math.abs(Math.abs(z)-1.75)<=.55)return lerp(1.5,3.3,(x-1.9)/1.6);
  if(x>-4.1&&x<9.45&&Math.abs(z)<hullW(x)-.4)return deckAt(x);
  if(x>=-2.25&&x<=-.75&&z>=2.4&&z<=10.2)return 1.5;
  if(z>8&&Math.abs(cellH(x,z)-SHELF)<.02)return 1.5;
  return null;}
const pathD=()=>99;

/* ---------------- pixel textures ---------------- */
function groundTex(){const PPU=12,GX=-32,GZ=-30,GW=64,GH=64,W=GW*PPU,H=GH*PPU,c=cv(W,H),g=c.getContext('2d'),im=g.createImageData(W,H),d=im.data;
  const GR=['#3f5a50','#486658','#527260','#5e8068','#6c8e72','#7c9c7c'].map(hex),DI=['#3e4048','#4a4c56','#585a64','#686a74','#7a7c84'].map(hex),FL=[[244,240,230],[240,170,190],[190,150,230],[250,220,90]];
  for(let py=0;py<H;py++){const z=GZ+py/PPU;let pd=9;for(let px=0;px<W;px++){const x=GX+px/PPU,i=(py*W+px)*4;if(!(px&1))pd=pathD(x,z);
    const n=fb(x*.35,z*.35,3),n2=vn(x*2.2,z*2.2,8),edge=(fb(x*.22,z*.22,9,2)-.56)*6+(n2-.5)*.6;let col;
    if(edge<0){let t=n*3.2+(n2-.5)*1.2+1;if(hsh(px>>1,py>>1,5)<.025)t+=1.5;col=DI[Math.max(0,Math.min(4,Math.floor(t+bay(px,py)-.5)))];}
    else{let t=n*4.4+(n2-.5)*1.4+.6;if(edge<.35)t-=1.2*(1-edge/.35);const bl=hsh(px,py>>1,2);if(bl<.08)t+=1.2;else if(bl>.94)t-=1;col=GR[Math.max(0,Math.min(5,Math.floor(t+bay(px,py)-.5)))];if(hsh(px>>1,py>>1,11)<.0015)col=FL[hsh(px,py,3)*4|0];}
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

function lipTex(){const c=rockTex(),g=c.getContext('2d'),R=RP(g),W=c.width;for(let x=0;x<W;x++){const d=2+((hsh(x,0,8)*4)|0)+(x%5===0?2:0);R(x,0,1,d,x%3?'#6f8a66':'#587058');R(x,d,1,1,'#3a4a40');if(hsh(x,9,2)<.14)R(x,d,1,3+(hsh(x,5,1)*6|0),'#4f6650');}return c;}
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
const depthCol=y=>[1,1,1];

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
  top.mesh(STD(TX(G.c,null,null),{vertexColors:true}),true);rtop.mesh(STD(TX(sandTex(),1,1),{vertexColors:true}),true);
  lip.mesh(STD(TX(lipTex(),1,1),{vertexColors:true}),true);wall.mesh(STD(TX(rockTex(),1,1),{vertexColors:true}),true);}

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
  const mat=new THREE.MeshLambertMaterial({map:tex,alphaTest:.5,side:THREE.DoubleSide});if(o.sway){swayPatch(mat,h,o.sway,canvas.width+'x'+canvas.height+o.sway);mat.userData.patched=true;}tint(mat);
  const im=new THREE.InstancedMesh(geo,mat,Math.max(1,list.length));const M=new THREE.Matrix4(),Qt=new THREE.Quaternion(),S=new THREE.Vector3(),P=new THREE.Vector3();
  list.forEach((it,i)=>{const s=it.s==null?1:it.s;S.set(it.flip?-s:s,s,s);P.set(it.x,it.y!=null?it.y:cellH(it.x,it.z),it.z);M.compose(P,Qt,S);im.setMatrixAt(i,M);});
  if(!list.length){M.makeScale(0,0,0);im.setMatrixAt(0,M);}im.instanceMatrix.needsUpdate=true;im.castShadow=!!o.cast;im.receiveShadow=true;
  if(o.cast){const dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:tex,alphaTest:.5,side:THREE.DoubleSide});if(o.sway)swayPatch(dm,h,o.sway,'d'+canvas.width+o.sway);im.customDepthMaterial=dm;}
  im.frustumCulled=false;scene.add(im);return im;}

const OBST=[],TICK=[];
const flat=(x,z,r)=>{const h=cellH(x,z);r=r||.6;return cellH(x+r,z)===h&&cellH(x-r,z)===h&&cellH(x,z+r)===h&&cellH(x,z-r)===h;};
const inShip=(x,z)=>(x>-4.9&&x<10.4&&Math.abs(z)<hullW(clamp(x,-4.4,9.8))+.8)||(x>-12.4&&x<=-4.9&&Math.abs(z-.4)<3.9);
const onSea=(x,z)=>cellH(x,z)===SEA&&!inShip(x,z);
const obst=(x,z,r,y)=>OBST.push([x,z,r,y==null?1.5:y]);

/* ---------------- the ship (hull, decks, stairs: merged into four meshes) ---------------- */
const QH=new Q(),QK=new Q(),QT=new Q(),QI=new Q();
const WH=[[1,1,1],[1,1,1],[1,1,1],[1,1,1]],SH=[[.78,.78,.8],[.78,.78,.8],[1,1,1],[1,1,1]],DK=[[.5,.5,.55],[.5,.5,.55],[.5,.5,.55],[.5,.5,.55]];
function slab(top,side,x0,x1,y0,y1,z0,z1,nobot){
  top.quad([[x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0]],[0,1,0],[[z0/1.5,x0/1.5],[z1/1.5,x0/1.5],[z1/1.5,x1/1.5],[z0/1.5,x1/1.5]],WH);
  const S=(P,N,ua,ub)=>side.quad(P,N,[[y0/1.5,ua/1.5],[y0/1.5,ub/1.5],[y1/1.5,ub/1.5],[y1/1.5,ua/1.5]],SH);
  S([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],x0,x1);S([[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],[0,0,-1],x1,x0);
  S([[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[1,0,0],z1,z0);S([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[-1,0,0],z0,z1);
  if(!nobot)side.quad([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0],[[z0/1.5,x0/1.5],[z0/1.5,x1/1.5],[z1/1.5,x1/1.5],[z1/1.5,x0/1.5]],DK);}
const boxc=(top,side,x,z,w,d,y0,y1)=>slab(top,side,x-w/2,x+w/2,y0,y1,z-d/2,z+d/2);
const BRK=[[[4.6,5.7],[7.9,8.7],[-3.9,-3.1],[.9,1.6]],[[-.4,.9],[5.8,7],[-3,-2],[8.4,9.2]]];
function yTop(x,s,d){if(s>0&&x>-2.45&&x<-.55)return d+.03;for(const r of BRK[s>0?0:1])if(x>=r[0]&&x<=r[1])return d+.1+.4*hsh(Math.round(x*4),s+3,7);return d+.85-.14*hsh(Math.round(x*2),s+5,3);}
const prof=(w,yg,d)=>[[w,yg],[w+.07,d-.25],[w*.96,-.8],[w*.72,-3.1],[w*.26,-4.6],[0,-4.9]];
const mulc=(a,b)=>[a[0]*b[0],a[1]*b[1],a[2]*b[2]];
function hullCol(x,y){const base=y<-2?[.5,.72,.7]:y<.3?[.58,.8,.68]:y<.9?[.78,.86,.76]:[1,1,1],m=fb(x*.7,y*1.1,31,2);return mulc(base,m>.57?[.62,.95,.62]:m<.37?[.62,.6,.6]:[1,1,1]);}
function deckCol(x,z){const m=fb(x*.6,z*.6,33,2);return m>.57?[.66,.95,.66]:m<.38?[.66,.64,.64]:m<.44?[.85,.82,.8]:[1,1,1];}
function loft(H,K,T,x0,x1,wF,dF,topF,hc){const n=Math.ceil((x1-x0)/.5);for(let i=0;i<n;i++){const xa=lerp(x0,x1,i/n),xb=lerp(x0,x1,(i+1)/n),dA=dF(xa),dB=dF(xb),wa0=wF(xa),wb0=wF(xb);
    for(const s of [-1,1]){const A=prof(wa0,topF(xa,s,dA),dA),B=prof(wb0,topF(xb,s,dB),dB);let cum=0;
      for(let k=0;k<A.length-1;k++){const P=[[xa,A[k+1][1],s*A[k+1][0]],[xb,B[k+1][1],s*B[k+1][0]],[xb,B[k][1],s*B[k][0]],[xa,A[k][1],s*A[k][0]]];const dz=A[k+1][0]-A[k][0],dy=A[k+1][1]-A[k][1],nl=Math.hypot(dz,dy)||1;
        H.quad(P,[0,dz/nl,s*-dy/nl],[[(cum+nl)/1.5,xa/1.5],[(cum+nl)/1.5,xb/1.5],[cum/1.5,xb/1.5],[cum/1.5,xa/1.5]],P.map(p=>hc(p[0],p[1])));cum+=nl;}
      const ya=A[0][1],yb=B[0][1],wa=wa0,wb=wb0;if(Math.max(ya-dA,yb-dB)>.08){T.quad([[xa,dA,s*(wa-.16)],[xb,dB,s*(wb-.16)],[xb,yb,s*(wb-.16)],[xa,ya,s*(wa-.16)]],[0,0,-s],[[0,xa/1.5],[0,xb/1.5],[.6,xb/1.5],[.6,xa/1.5]],[hc(xa,1),hc(xb,1),hc(xb,2),hc(xa,2)]);
        T.quad([[xa,ya,s*(wa-.2)],[xb,yb,s*(wb-.2)],[xb,yb,s*(wb+.06)],[xa,ya,s*(wa+.06)]],[0,1,0],[[0,xa/1.5],[0,xb/1.5],[.2,xb/1.5],[.2,xa/1.5]],WH);}}
    const wa=Math.max(.02,wa0-.16),wb=Math.max(.02,wb0-.16);K.quad([[xa,dA,-wa],[xa,dA,wa],[xb,dB,wb],[xb,dB,-wb]],[0,1,0],[[-wa/1.5,xa/1.5],[wa/1.5,xa/1.5],[wb/1.5,xb/1.5],[-wb/1.5,xb/1.5]],[deckCol(xa,-wa),deckCol(xa,wa),deckCol(xb,wb),deckCol(xb,-wb)]);}}
function capAt(Qm,x,N,w,yg,d,hc){const A=prof(w,yg,d),P=[];for(const p of A)P.push([x,p[1],p[0]]);for(let k=A.length-2;k>=0;k--)P.push([x,A[k][1],-A[k][0]]);Qm.poly(P,N,P.map(p=>[p[1]/1.5,p[2]/1.5]),P.map(p=>hc(p[0],p[1])));}
function rotWood(base,moss){const S=48,c=cv(S,S),g=c.getContext('2d'),R=RP(g),P=[sh(base,.55),sh(base,.75),base,sh(base,1.18),sh(base,1.36)];
  for(let b=0;b<6;b++){const x=b*8,k=hsh(b,1,9);R(x,0,8,S,P[1+((k*3)|0)]);R(x,0,1,S,P[0]);if(k>.5)R(x+7,0,1,S,P[4]);
    for(let y=0;y<S;y++){const n=hsh(x>>1,y,b+3);if(n<.1)R(x+1+(hsh(b,y,5)*6|0),y,1,2+(n*30|0),P[0]);else if(n>.93)R(x+2+(hsh(y,b,6)*4|0),y,1,2,P[4]);}
    const j=(hsh(b,7,2)*S)|0;R(x,j,8,1,P[0]);R(x,(j+1)%S,8,1,P[3]);}
  for(let i=0;i<10;i++){const x=hsh(i,1,21)*S,y=hsh(i,2,21)*S;R(x,y,2+(hsh(i,3,21)*3|0),2,'#1c1612');R(x,y+2,2,1,P[3]);}
  for(let i=0;i<moss;i++){const x=hsh(i,1,31)*S|0,y=hsh(i,2,31)*S|0,w=2+(hsh(i,3,31)*5|0);for(const ox of [0,-S]){R(x+ox,y,w,2,'#4f7a48');R(x+ox+1,y-1,w-1,1,'#6f9a58');R(x+ox,y+2,w-1,1,'#35583a');}}
  for(let i=0;i<14;i++){const x=hsh(i,4,41)*S,y=hsh(i,5,41)*S;R(x,y,1,1,'#d8d2bc');if(i%3===0)R(x+1,y,1,1,'#b9b29a');}return c;}
function buildShip(){
  const hF=x=>deckAt(Math.min(x,3.499));
  loft(QH,QK,QT,-4.4,3.5,hullW,hF,yTop,hullCol);loft(QH,QK,QT,3.5,9.8,hullW,()=>3.3,yTop,hullCol);
  capAt(QH,9.8,[1,0,0],hullW(9.8),3.3+.8,3.3,hullCol);capAt(QI,-4.4,[-1,0,0],hullW(-4.4),deckAt(-4.4)+.3,deckAt(-4.4),()=>[1,1,1]);
  // bulkhead (cabin front with a gaping doorway)
  slab(QT,QH,3.5,3.66,1.5,3.3,-1.2,1.2);slab(QT,QH,3.5,3.66,1.5,3.3,2.3,2.86);slab(QT,QH,3.5,3.66,1.5,3.3,-2.86,-2.3);slab(QI,QI,3.44,3.5,1.5,2.8,-.5,.42);slab(QI,QI,3.44,3.5,2.2,2.6,.62,1.02);slab(QI,QI,3.44,3.5,2.1,2.7,-1.05,-.7);
  // stairs (one tread has rotted away)
  for(const zs of [1,-1])for(let i=0;i<6;i++){if(zs>0&&i===2)continue;const xa=1.9+i*1.6/6;slab(QK,QT,xa,xa+1.6/6+.02,1.5,1.5+(i+1)*.3-(hsh(i,zs+2,4)<.3?.05:0),zs>0?1.2:-2.3,zs>0?2.3:-1.2,true);}
  // what is left of the quarterdeck rail
  for(const z of [-1.1,-.55,.55]){boxc(QT,QT,3.62,z,.14,.14,3.3,3.3+.4+.4*hsh(z*9,1,2));}slab(QT,QT,3.55,3.69,3.96,4.06,-1.2,-.4);
  // hatch, pier, cannon ports
  slab(QI,QI,.2,1.6,1.5,1.53,-.7,.7,true);for(let k=0;k<3;k++)slab(QT,QT,.2,1.6-(k===1?.6:0),1.53,1.56,-.62+k*.5,-.5+k*.5,true);
  for(let zz=2.86;zz<10.2;zz+=.62){if(hsh(zz*10,1,6)<.12&&zz>3.4&&zz<9.4){slab(QK,QT,-2.15,-1.1,1.24,1.36,zz,zz+.5);continue;}const o=hsh(zz*10,2,6)*.14-.07;slab(QK,QT,-2.3+o,-.7+o,1.38,1.5-(hsh(zz*10,3,6)<.25?.04:0),zz,zz+.56);}
  for(const zz of [4.2,6.4,8.6])for(const xx of [-2.2,-.8])boxc(QT,QT,xx,zz,.22,.22,SEA,1.7+.5*hsh(zz*3,xx*3,1));
  for(const x of [-1.4,.8,5.2,7.2])for(const s of [-1,1]){const w=hullW(x);slab(QI,QI,x-.3,x+.3,.35,.85,s>0?w:-w-.09,s>0?w+.09:-w,true);}
  // rot: holes and sprung planks in the hull sides, jagged planks at the break
  for(let k=0;k<16;k++){const x=rnd(-3.9,9.3),w=hullW(x),d=deckAt(x),y=rnd(.2,d-.5),l=rnd(.5,1.5),s=k%4===3?-1:1;slab(QI,QI,x-l/2,x+l/2,y,y+rnd(.16,.34),s>0?w-.03:-w-.11,s>0?w+.11:-w+.03,true);if(k%2)slab(QH,QH,x+l/2,x+l/2+rnd(.3,.8),y+.02,y+.13,s>0?w+.04:-w-.2,s>0?w+.2:-w-.04);}
  for(let k=0;k<12;k++){const x=rnd(4,9.5),y=rnd(.6,3.6),z=rnd(-2.4,2.4);slab(QI,QI,9.78,9.9,y,y+rnd(.15,.3),z,z+rnd(.4,1),true);}
  for(let k=0;k<22;k++){const z=rnd(-2.7,2.7),y=rnd(-4,deckAt(-4.4)+.2),l=rnd(.4,1.8);slab(QH,QH,-4.4-l,-4.35,y,y+.13,z,z+rnd(.22,.5));}
  for(let k=0;k<5;k++){const z=-2.4+k*1.2;slab(QT,QT,-4.5,-4.3,-4.6,deckAt(-4.4)-.1,z,z+.18);}
  // holes in the decks: walk around them
  for(const h of [[1.25,-1.45,.5,1.5],[5.5,-.9,.48,3.3],[8.25,1.05,.42,3.3],[-3,1.1,.5,deckAt(-3)]]){const x=h[0],z=h[1],r=h[2],y=h[3];slab(QI,QI,x-r,x+r,y,y+.03,z-r*.65,z+r*.65,true);slab(QI,QI,x-r*.6,x+r*.6,y,y+.03,z-r,z+r,true);
    slab(QT,QT,x-r-.3,x-r*.2,y+.03,y+.07,z+r*.2,z+r*.2+.17,true);slab(QT,QT,x+r*.1,x+r+.25,y+.03,y+.07,z-r*.5,z-r*.5+.17,true);obst(x,z,r,y);}
  const hull=STD(TX(rotWood('#4f4034',16),1,1),{vertexColors:true}),deck=STD(TX(rotWood('#786a58',9),1,1),{vertexColors:true}),trim=STD(TX(rotWood('#3c3028',12),1,1),{vertexColors:true}),inside=tint(LAMB({color:'#14110f',vertexColors:true}));
  QH.mesh(hull,true);QK.mesh(deck,true);QT.mesh(trim,true);QI.mesh(inside,false);
  // the bow has broken away and lies tilted, mostly under water
  {const BH=new Q(),BK=new Q(),BT=new Q(),BI=new Q(),bw=x=>3*Math.pow(clamp((x+5.4)/5.4,0,1),.55)+.02,bt=(x,s,d)=>d+(hsh(Math.round(x*3),s+7,5)<.45?.15:.8),bc=(x,y)=>mulc([.56,.8,.7],fb(x*.7,y,37,2)>.5?[.7,1,.7]:[1,1,1]);
    loft(BH,BK,BT,-5.4,0,bw,()=>1.5,bt,bc);capAt(BI,0,[1,0,0],bw(0),1.8,1.5,()=>[1,1,1]);for(let k=0;k<18;k++){const z=rnd(-2.7,2.7),y=rnd(-4.2,1.6),l=rnd(.4,1.6);slab(BH,BH,-.05,l,y,y+.13,z,z+rnd(.22,.5));}
    for(let k=0;k<5;k++){const z=-2.4+k*1.2;slab(BT,BT,-.1,.1,-4.6,1.4,z,z+.18);}slab(BI,BI,-3,-1.8,1.5,1.53,-.6,.5,true);
    const G=new THREE.Group();for(const m of [BH.mesh(hull,true),BK.mesh(deck,true),BT.mesh(trim,true),BI.mesh(inside,false)])G.add(m);G.position.set(-6.5,-1.25,.5);G.rotation.set(.2,.2,.3);scene.add(G);}
  const add=(geo,mat,x,y,z,rx,ry,rz)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;};
  const wood=STD(TX(rotWood('#57483a',10),1,3)),dark=tint(LAMB({color:'#2a2c30'})),rust=tint(LAMB({color:'#5a4638'})),brass=tint(LAMB({color:'#6f6a4a'}));
  // broken main mast, its fallen top, and the leaning mizzen with rags of sail
  add(new THREE.CylinderGeometry(.3,.36,2.6,8),wood,-1.6,2.8,-.2);add(new THREE.ConeGeometry(.3,.7,5),wood,-1.6,4.4,-.2,.1,0,.2);obst(-1.6,-.2,.5);
  add(new THREE.CylinderGeometry(.22,.3,11,8),wood,-4.9,1.05,-4.4,Math.PI/2-.32,0,.62);add(new THREE.CylinderGeometry(.1,.1,4.4,6),wood,-7.2,-.3,-7.4,.2,.7,Math.PI/2);
  add(new THREE.CylinderGeometry(.2,.3,8.6,8),wood,6.3,7.55,-.25,-.06,0,.05);add(new THREE.CylinderGeometry(.1,.12,5.6,6),wood,6.1,9.55,-.4,.12,0,Math.PI/2-.14);obst(6.3,0,.45,3.3);
  const sc=clothTex('#8a8674'),sg=sc.getContext('2d');sg.globalCompositeOperation='destination-out';for(let x=0;x<sc.width;x++){const dth=sc.height*(.25+.3*Math.abs(Math.sin(x*.37))+.3*hsh(x>>1,3,9));sg.fillRect(x,sc.height-dth,1,dth);}for(let k=0;k<14;k++)sg.fillRect(hsh(k,1,5)*sc.width,hsh(k,2,5)*sc.height*.6,2+hsh(k,3,5)*5,4+hsh(k,4,5)*12);
  const sail=new THREE.Mesh(new THREE.PlaneGeometry(5,3.6,6,1),tint(LAMB({map:TX(sc),alphaTest:.5,side:THREE.DoubleSide})));sail.position.set(6.1,7.75,-.3);sail.rotation.z=-.14;sail.castShadow=true;scene.add(sail);
  for(const s of [-1,1])for(const dx of [1.4]){const a=new THREE.Vector3(6.2,10,-.35),b=new THREE.Vector3(6.3+dx*s,4.1,s*hullW(6.3)),m=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,a.distanceTo(b),4),dark);m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());scene.add(m);}
  // wheel (half gone), chest, cannons, barrels, crates, rope
  add(new THREE.BoxGeometry(.18,1,.18),wood,7.6,3.8,0);add(new THREE.TorusGeometry(.5,.07,5,12,Math.PI*1.25),wood,7.48,4.25,0,0,Math.PI/2);for(let k=0;k<3;k++)add(new THREE.BoxGeometry(.06,k?1.24:.7,.06),wood,7.48,4.25,0,k*Math.PI/4,0,0);obst(7.6,0,.4,3.3);
  add(new THREE.BoxGeometry(.9,.5,.6),wood,8.6,3.55,-1.5,0,.3);add(new THREE.BoxGeometry(.94,.12,.64),brass,8.6,3.86,-1.5,.25,.3);obst(8.6,-1.5,.6,3.3);
  const cannon=(x,z,y,ry,tilt)=>{add(new THREE.BoxGeometry(.9,.3,.6),wood,x,y+.2,z,0,ry,tilt||0);const c=add(new THREE.CylinderGeometry(.16,.22,1.3,8),rust,x,y+.5,z,Math.PI/2,0,ry);c.rotation.set(Math.PI/2+(tilt||0),0,ry);obst(x,z,.55,y);};
  cannon(-1.2,-2.2,1.5,0);cannon(.9,-2.2,1.5,0,.25);cannon(5.2,2,3.3,0);
  const barrel=STD(TX(barrelTex(),1,1),{color:'#9a9488'}),crate=STD(TX(crateTex(),1,1),{color:'#9a9488'});
  for(const b of [[2.7,-2.2,1.5,0],[2.6,0,1.5,0],[8.9,1.6,3.3,0],[-3.6,-1.9,deckAt(-3.6),0],[-6.2,10.8,1.5,0],[-3.3,-2,deckAt(-3.3),1]]){const m=add(new THREE.CylinderGeometry(.3,.3,.8,10),barrel,b[0],b[2]+(b[3]?.3:.4),b[1],b[3]?Math.PI/2:0,b[3]?.5:0,0);obst(b[0],b[1],.4,b[2]);}
  for(const c of [[-.2,-2.2,.7,1.5,.2],[4.4,-2.2,.65,3.3,.1],[-3.6,1.9,.6,deckAt(-3.6),.4],[4.6,11,.75,1.5,.2]]){add(new THREE.BoxGeometry(c[2],c[2]*.8,c[2]),crate,c[0],c[3]+c[2]*.4,c[1],0,c[4],.06);obst(c[0],c[1],c[2]*.7,c[3]);}
  add(new THREE.TorusGeometry(.32,.09,5,10),tint(LAMB({color:'#6f6650'})),-1.7,1.6,-1.6,Math.PI/2);
  // dead stern lanterns
  for(const z of [-1.9,0,1.9]){if(z===0)continue;add(new THREE.BoxGeometry(.3,.5,.3),dark,10.05,4.6,z,0,0,z>0?.3:0).castShadow=false;add(new THREE.ConeGeometry(.28,.25,4),brass,10.05+(z>0?-.08:0),4.98,z,0,.78).castShadow=false;}
  // moss, mushrooms and weeds that have taken over the wreck
  const iv=cv(16,32),g=iv.getContext('2d'),R=RP(g);for(let s=0;s<4;s++){const x=2+s*4,L=10+(hsh(s,1,3)*20|0);for(let y=0;y<L;y++){R(x+((y>>2)&1),y,1,1,'#2c4a34');if(y%3===0)R(x+((y>>2)&1)+(y%2?1:-1),y,2,2,y%2?'#5a8a5a':'#3f6a4c');}}
  const ivy=[],mush=[],tf=[];for(let x=-4;x<9.6;x+=rnd(.5,1.3)){const w=hullW(x),d=deckAt(x);if(RR()<.75)ivy.push({x,z:w+.12,y:yTop(x,1,d)-1.5,s:rnd(.8,1.3)});}
  for(let i=0;i<260;i++){const x=rnd(-4,9.3),z=rnd(-2.5,2.5),y=walkH(x,z);if(y==null||Math.abs(y-deckAt(x))>.01||fb(x*.6,z*.6,33,2)<.55)continue;(RR()<.3?mush:tf).push({x,z,y,s:rnd(.6,1),flip:RR()<.5});}
  sprites(iv,.75,1.5,ivy,{});sprites(mushSpr(),.6,.52,mush,{});const at=grassAtlas(),c0=cv(16,16);c0.getContext('2d').drawImage(at,0,0,16,16,0,0,16,16);sprites(c0,.6,.6,tf,{sway:.05});
  // floating and sunken debris
  for(const d of [[-5.3,.02,-1.2,.4],[-5.6,.02,1.6,1.2],[-10.6,.02,3.6,-.5],[3,.02,-5.2,.9],[-5.5,.02,5,.2],[-4.9,.02,2.6,-.9],[-6,.02,-3.4,.3]])add(new THREE.BoxGeometry(1.5,.08,.3),wood,d[0],d[1],d[2],0,d[3],0).castShadow=false;
  add(new THREE.BoxGeometry(.9,.5,.6),wood,-5,SEA+.3,6,0,.6,.15);add(new THREE.BoxGeometry(.94,.12,.64),brass,-5,SEA+.6,6,0,.6,.15);add(new THREE.CylinderGeometry(.3,.3,.8,10),barrel,3.5,SEA+.3,6.4,1.2,.3,0);add(new THREE.CylinderGeometry(.3,.3,.8,10),barrel,6.8,SEA+.3,5.2,1.3,1.2,0);
  add(new THREE.TorusGeometry(.7,.12,5,10,Math.PI),rust,-3,SEA+.5,-6,.3,.5,Math.PI);add(new THREE.BoxGeometry(.16,1.9,.16),rust,-3,SEA+1.2,-6,.3,.5,0);}
const LGLOW=[];

/* ---------------- cave, sea, light ---------------- */
let GLOWP=null,POOL=null,WT=null,SHAFTM=null;const MT=[],DIM=[];const dim=m=>{m.userData.c=[m.color.r,m.color.g,m.color.b];DIM.push(m);return m;};
function sandTex(){const c=cv(64,64),g=c.getContext('2d'),R=RP(g);texFill(g,0,0,64,64,['#a89e7a','#b9b08a','#c8c09a','#d6cfaa','#e2dcba'],5,9,(x,y)=>Math.sin(y*.5+Math.sin(x*.3)*2)*.25);for(let i=0;i<26;i++){const x=hsh(i,1,3)*64,y=hsh(i,2,3)*64;R(x,y,2,1,'#8f8a78');R(x,y-1,2,1,'#f0ead0');}for(let i=0;i<6;i++)R(hsh(i,5,7)*64,hsh(i,6,7)*64,2,2,'#e8b8a8');return c;}
function buildSea(){WT=TX(waterTex(),14,14);const w=new THREE.Mesh(new THREE.PlaneGeometry(60,60).rotateX(-Math.PI/2),dim(new THREE.MeshBasicMaterial({map:WT,color:'#8ff0e4',transparent:true,opacity:.24,depthWrite:false})));w.position.set(0,0,0);w.renderOrder=2;scene.add(w);
  // caustic shimmer on the sea floor
  const ct=TX(waterTex(),9,9);MT.push(ct);const c=new THREE.Mesh(new THREE.PlaneGeometry(26,26).rotateX(-Math.PI/2),dim(new THREE.MeshBasicMaterial({map:ct,color:'#bff6ff',transparent:true,opacity:.16,depthWrite:false,blending:THREE.AdditiveBlending})));c.position.set(0,SEA+.08,-1);c.renderOrder=1;scene.add(c);
  // light shafts from the hole in the cave roof
  const sc=cv(32,64),sg=sc.getContext('2d'),gr=sg.createLinearGradient(0,0,32,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,1)');gr.addColorStop(1,'rgba(255,255,255,0)');sg.fillStyle=gr;sg.fillRect(0,0,32,64);
  const g2=sg.createLinearGradient(0,0,0,64);g2.addColorStop(0,'rgba(0,0,0,.1)');g2.addColorStop(.4,'rgba(0,0,0,0)');g2.addColorStop(.8,'rgba(0,0,0,.4)');g2.addColorStop(1,'rgba(0,0,0,1)');sg.globalCompositeOperation='destination-out';sg.fillStyle=g2;sg.fillRect(0,0,32,64);
  SHAFTM=new THREE.MeshBasicMaterial({map:TX(sc,null,null,{smooth:1,nomip:1}),color:new THREE.Color(.85,1,.95),transparent:true,opacity:.16,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  for(const s of [[-3,-1,3.4],[2.5,.5,2.6],[6.5,-1.5,2.2],[-7,1,1.8],[0,-6,2.4]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(s[2],26),SHAFTM);m.position.set(s[0]-2.2,6,s[1]);m.rotation.z=-.22;m.renderOrder=5;scene.add(m);}
  // motes and fish
  const N=50,pp=new Float32Array(N*3),B=[];for(let i=0;i<N;i++)B.push([rnd(-10,10),rnd(-9,8),RR()*20,rnd(.5,1.1)]);const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(pp,3));
  const mo=new THREE.Points(mg,new THREE.PointsMaterial({map:GLOW,size:.4,color:'#b8fff0',transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending}));mo.frustumCulled=false;scene.add(mo);
  const fc=cv(10,5),fg=fc.getContext('2d'),R=RP(fg);R(0,1,2,3,'#ffffff');R(2,2,1,1,'#ffffff');R(3,1,5,3,'#ffffff');R(8,2,2,1,'#ffffff');R(7,2,1,1,'#22303a');
  const F=22,fm=new THREE.InstancedMesh(new THREE.PlaneGeometry(.5,.25),new THREE.MeshBasicMaterial({map:TX(fc,null,null,{nomip:1}),transparent:true,alphaTest:.5,side:THREE.DoubleSide}),F),dm=new THREE.Object3D(),col=new THREE.Color(),FS=[];
  for(let i=0;i<F;i++){let cx,cz;do{cx=rnd(-10,10);cz=rnd(-8,8.2);}while(inShip(cx,cz)||(Math.abs(cx+1.5)<1.4&&cz>2));FS.push([cx,cz,rnd(.8,2.2),rnd(-3.4,-.9),RR()*6,rnd(.25,.6)*(RR()<.5?-1:1)]);col.set(['#ffb060','#ffe27a','#9fe8ff','#ff8a8a','#c8ffb0'][i%5]);fm.setColorAt(i,col);}scene.add(fm);
  TICK.push(t=>{for(let i=0;i<N;i++){const b=B[i],k=((t*.03*b[3]+b[2])%1);pp[i*3]=b[0]+Math.sin(t*.7+b[2]*9)*.6;pp[i*3+1]=.2+k*9;pp[i*3+2]=b[1]+Math.cos(t*.5+b[2]*7)*.6;}mg.attributes.position.needsUpdate=true;
    for(let i=0;i<F;i++){const f=FS[i],a=t*f[5]+f[4];dm.position.set(f[0]+Math.cos(a)*f[2],f[3]+Math.sin(t+f[4])*.15,f[1]+Math.sin(a)*f[2]);dm.rotation.set(0,-a+(f[5]>0?-Math.PI/2:Math.PI/2)+Math.PI/2,0);dm.updateMatrix();fm.setMatrixAt(i,dm.matrix);}fm.instanceMatrix.needsUpdate=true;});}
function buildCave(){const dm=new THREE.Object3D(),rock=STD(TX(stoneTile(5,['#33343e','#474853','#5b5c68','#72737e','#8a8b94']),1,2));
  // stalagmites (shelf, tiers, rising out of the sea) and stalactites hanging near the walls
  const up=[],dn=[];for(let i=0;i<900&&up.length<70;i++){const x=rnd(-20,20),z=rnd(-18,14),h=cellH(x,z);if(!flat(x,z,.5)||inShip(x,z))continue;if(h===SEA){if(RR()<.9)continue;up.push([x,h,z,rnd(.5,.9),rnd(4.5,7)]);}else if(h>=SHELF){if(walkH(x,z)!=null&&(Math.abs(x+1.5)<2.2||RR()<.8))continue;up.push([x,h,z,rnd(.25,.6),rnd(.8,2.6)]);if(h===SHELF)obst(x,z,.4);}}
  for(let i=0;i<500&&dn.length<46;i++){const x=rnd(-22,22),z=rnd(-22,2),h=cellH(x,z);if(h<6)continue;dn.push([x,h+rnd(7,11),z,rnd(.4,.9),rnd(2,5)]);}
  for(const [L,flip] of [[up,0],[dn,1]]){const im=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,6).translate(0,.5,0),rock,L.length);L.forEach((s,i)=>{dm.position.set(s[0],s[1],s[2]);dm.rotation.set(flip?Math.PI:0,rnd(0,6),rnd(-.06,.06));dm.scale.set(s[3],s[4],s[3]);dm.updateMatrix();im.setMatrixAt(i,dm.matrix);});im.castShadow=!flip;im.receiveShadow=true;im.frustumCulled=false;scene.add(im);}
  // boulders
  const P=new THREE.IcosahedronGeometry(1,1).attributes.position.array,n=P.length/3,pos=[],uv=[];if(n>0){
    const put=(x,z,s,sy,y)=>{const r=mulberry((x*91+z*57+s*13)|0),ry=r()*6.28,c=Math.cos(ry),sn=Math.sin(ry),y0=y+s*sy*.35;for(let i=0;i<n;i++){let px=P[i*3],py=P[i*3+1],pz=P[i*3+2];const k=1+(fb(px*1.5+py*2+x,pz*1.5-py+z,7,2)-.5)*.7;px*=k*s;py*=k*s*sy;pz*=k*s;if(py<-s*sy*.45)py=-s*sy*.45;const X=px*c+pz*sn,Z=-px*sn+pz*c;pos.push(x+X,y0+py,z+Z);uv.push((X+Z)*.45,py*.45);}};
    for(let i=0;i<90;i++){const x=rnd(-11,11),z=rnd(-10,9);if(!onSea(x,z)||!flat(x,z,.5))continue;put(x,z,rnd(.4,1.3),rnd(.6,1),SEA);}
    for(const c of [[-8.6,11.4,1],[7.6,11.6,1.1],[10.8,10.8,.9],[-11.2,11.8,.8],[2.6,12.1,.6]]){if(walkH(c[0],c[1])==null)continue;put(c[0],c[1],c[2],.8,SHELF);obst(c[0],c[1],c[2]*.8);}
    for(let i=0;i<60;i++){const x=rnd(-24,24),z=rnd(-22,8),h=cellH(x,z);if(h<3||!flat(x,z,.6))continue;put(x,z,rnd(.4,1.4),rnd(.6,1.1),h);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();const m=new THREE.Mesh(g,rock);m.castShadow=true;m.receiveShadow=true;scene.add(m);}
  // glowing crystals on tiers, shelf and sea floor
  const cm=new THREE.MeshBasicMaterial({map:TX(crystalTex(),1,1),color:new THREE.Color(1.2,1.9,2)}),L=[];
  for(let i=0;i<700&&L.length<40;i++){const x=rnd(-20,20),z=rnd(-18,12),h=cellH(x,z);if(!flat(x,z,.4)||inShip(x,z))continue;if(h===SHELF&&(walkH(x,z)==null||Math.abs(x+1.5)<2.5||RR()<.7))continue;if(h===SEA&&RR()<.8)continue;L.push([x,h,z]);if(h===SHELF)obst(x,z,.4);}
  const im=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.3,0),cm,L.length*2);L.forEach((p,i)=>{for(let k=0;k<2;k++){dm.position.set(p[0]+k*.3,p[1]+.35+k*.1,p[2]+k*.15);dm.rotation.set(rnd(-.3,.3),rnd(0,3),rnd(-.3,.3));dm.scale.set(k?.6:1,k?1.4:2.2,k?.6:1);dm.updateMatrix();im.setMatrixAt(i*2+k,dm.matrix);}});scene.add(im);
  const gp=new Float32Array(L.length*3);L.forEach((p,i)=>{gp[i*3]=p[0];gp[i*3+1]=p[1]+.6;gp[i*3+2]=p[2];});const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(gp,3));
  const pts=new THREE.Points(gg,new THREE.PointsMaterial({map:GLOW,size:3.4,color:'#4fe0ff',transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending}));pts.frustumCulled=false;scene.add(pts);
  // kelp, shore grass, mushrooms
  const kc=cv(16,32),g=kc.getContext('2d'),R=RP(g);for(let s=0;s<4;s++){const x=2+s*4,Lh=12+(hsh(s,1,3)*18|0);for(let y=0;y<Lh;y++){const yy=31-y;R(x+((y>>2)&1),yy,1,1,'#1f6a52');if(y%3===0)R(x+((y>>2)&1)+(y%2?1:-1),yy,2,2,y%2?'#4fb07a':'#2f8a64');}}
  const kelp=[];for(let i=0;i<700&&kelp.length<150;i++){const x=rnd(-11,11),z=rnd(-10,9);if(!onSea(x,z)||!flat(x,z,.3))continue;kelp.push({x,z,y:SEA,s:rnd(.8,1.8),flip:RR()<.5});}sprites(kc,.9,1.8,kelp,{sway:.3});
  const at=grassAtlas(),cells=[];for(let i=0;i<8;i++){const c=cv(16,16);c.getContext('2d').drawImage(at,i*16,0,16,16,0,0,16,16);cells.push(c);}
  const tufts=cells.map(()=>[]);for(let i=0;i<900;i++){const x=rnd(-22,22),z=rnd(-18,14),h=cellH(x,z);if(h<SHELF||!flat(x,z,.2)||fb(x*.4,z*.4,9,2)<.52)continue;tufts[RR()*4|0].push({x,z,y:h,s:rnd(.6,1.1),flip:RR()<.5});}tufts.forEach((Tt,i)=>{if(Tt.length)sprites(cells[i],.6,.6,Tt,{sway:.05});});
  const mush=[];for(let i=0;i<120;i++){const x=rnd(-13,13),z=rnd(-13,13),h=cellH(x,z);if(h<SHELF||!flat(x,z,.3))continue;mush.push({x,z,y:h,s:rnd(.7,1.2),flip:RR()<.5});}sprites(mushSpr(),.6,.52,mush,{});
}

/* ---------------- hero (same sprite as Willowmere) ---------------- */
const CHW=1.12,CHH=1.75;let hero=null;
function mkHero(x,z){const frames={};for(const d of ['down','up','left','right'])frames[d]={idle:HERO[d].idle.map(c=>TX(c,null,null,{nomip:1})),walk:HERO[d].walk.map(c=>TX(c,null,null,{nomip:1}))};
  const mat=new THREE.MeshLambertMaterial({map:frames.down.idle[0],alphaTest:.5,side:THREE.DoubleSide});const geo=new THREE.PlaneGeometry(CHW,CHH);geo.translate(0,CHH/2,0);
  const m=new THREE.Mesh(geo,mat);m.castShadow=true;m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:mat.map,alphaTest:.5,side:THREE.DoubleSide});
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.55),new THREE.MeshBasicMaterial({map:SHADOW_TEX,transparent:true,depthWrite:false,opacity:.55}));sh.rotation.x=-Math.PI/2;
  scene.add(m);scene.add(sh);return{frames,mat,m,sh,x,z,y:0,dir:'right',moving:false,run:false,t:0};}
function canStand(x,z,y){if(Math.abs(x)>HALF||Math.abs(z)>HALF)return false;const h=walkH(x,z);if(h==null||Math.abs(h-y)>.5)return false;const r=.24;for(const [a,b] of [[r,0],[-r,0],[0,r],[0,-r]]){const k=walkH(x+a,z+b);if(k==null)return false;}
  for(const o of OBST){if(Math.abs(o[3]-h)>.9)continue;const dx=x-o[0],dz=z-o[1],rr=o[2]+.24;if(dx*dx+dz*dz<rr*rr)return false;}return true;}

/* ---------------- lights ---------------- */
const SUN=[-.22,.93,.3];
const hemi=new THREE.HemisphereLight('#9cc6e0','#2a3646',1.05);scene.add(hemi);
const sun=new THREE.DirectionalLight('#ffe2b8',2.1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);{const S=sun.shadow.camera;S.left=-30;S.right=30;S.top=30;S.bottom=-30;S.near=1;S.far=140;}sun.shadow.bias=-.0005;sun.shadow.normalBias=.04;sun.shadow.radius=3.5;scene.add(sun);scene.add(sun.target);
let DUSK=0,duskT=0;const cA=new THREE.Color(),cB=new THREE.Color();
function applyTime(){const k=DUSK;sun.color.copy(cA.set('#f4fff0')).lerp(cB.set('#7fa8ff'),k);sun.intensity=lerp(2.0,.95,k);hemi.color.copy(cA.set('#9cc6e0')).lerp(cB.set('#4a5aa8'),k);hemi.groundColor.copy(cA.set('#2a3646')).lerp(cB.set('#141a30'),k);hemi.intensity=lerp(1.05,.88,k);
  cA.set('#0d1624').lerp(cB.set('#070a16'),k);scene.fog.color.copy(cA);scene.background.copy(cA);if(SHAFTM)SHAFTM.opacity=lerp(.16,.04,k);const dk=lerp(1,.5,k);for(const m of DIM)m.color.setRGB(m.userData.c[0]*dk,m.userData.c[1]*dk,m.userData.c[2]*dk);}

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
    float mask=smoothstep(.15,1.,vUv.y)*smoothstep(1.4,.2,vUv.x*uAsp*.6+(1.-vUv.y));c+=vec3(.8,1.,.95)*ray*mask*.03*uRay;
    c*=vec3(1.05,1.,.93);float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,1.02);c=c*.93+vec3(.012,.016,.022);c*=vec3(1.03,1.,1.02);vec2 q=vUv-.5;q.x*=uAsp*.75;c*=clamp(1.-dot(q,q)*.95,0.,1.);gl_FragColor=vec4(c,1.);}`};
let composer,tiltH,tiltV,bloom,grade;
function buildPost(){composer=new EffectComposer(renderer);composer.setPixelRatio(DPR);composer.setSize(innerWidth,innerHeight);composer.addPass(new RenderPass(scene,camera));
  tiltH=new ShaderPass(TiltShader);tiltV=new ShaderPass(TiltShader);tiltV.uniforms.dir.value.set(0,1);composer.addPass(tiltH);composer.addPass(tiltV);
  bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.5,1,.72);composer.addPass(bloom);grade=new ShaderPass(GradeShader);composer.addPass(grade);composer.addPass(new OutputPass());onResize();}
function onResize(){const w=innerWidth,h=innerHeight;renderer.setPixelRatio(DPR);renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
  if(composer){composer.setPixelRatio(DPR);composer.setSize(w,h);for(const p of [tiltH,tiltV])p.uniforms.res.value.set(w*DPR,h*DPR);grade.uniforms.uAsp.value=w/h;}}
addEventListener('resize',onResize);

/* ---------------- input + UI ---------------- */
const keys={};let zoomT=1,zoom=1;const ZD={2:21,1:31,.5:46};
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();});addEventListener('keyup',e=>{keys[e.code]=false;});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
function setZoom(z){zoomT=z;document.querySelectorAll('#zoom button').forEach(b=>b.classList.toggle('on',+b.dataset.z===z));}
document.querySelectorAll('#zoom button').forEach(b=>b.onclick=()=>setZoom(+b.dataset.z));
addEventListener('wheel',e=>{setZoom(e.deltaY>0?(zoomT===2?1:.5):(zoomT===.5?1:2));},{passive:true});
document.querySelectorAll('#pad button').forEach(b=>{const k=b.dataset.k,d=e=>{e.preventDefault();keys[k]=true;},u=e=>{e.preventDefault();keys[k]=false;};b.addEventListener('pointerdown',d);b.addEventListener('pointerup',u);b.addEventListener('pointerleave',u);b.addEventListener('pointercancel',u);});
let tiltOn=true;$('tiltb').onclick=()=>{tiltOn=!tiltOn;$('tiltb').textContent='Tilt-shift: '+(tiltOn?'ON':'OFF');};
$('todb').onclick=()=>{duskT=duskT?0:1;$('todb').textContent='Light: '+(duskT?'Dim':'Bright');};

/* ---------------- loop ---------------- */
const tgt=new THREE.Vector3(),tmpV=new THREE.Vector3();let last=0,T0=0,fpsA=60,fpsT=0,qT=0,qLow=0;
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;T0+=dt;U.time.value=T0;
  let mx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),mz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
  hero.moving=!!(mx||mz);hero.run=!!(keys.ShiftLeft||keys.ShiftRight);hero.t+=dt;
  if(hero.moving){const l=Math.hypot(mx,mz),sp=(hero.run?5.2:3.1)*dt;mx=mx/l*sp;mz=mz/l*sp;if(Math.abs(mx)>Math.abs(mz))hero.dir=mx>0?'right':'left';else hero.dir=mz>0?'down':'up';
    const gy=walkH(hero.x,hero.z);if(canStand(hero.x+mx,hero.z,gy))hero.x+=mx;if(canStand(hero.x,hero.z+mz,walkH(hero.x,hero.z)))hero.z+=mz;}
  {const gy=walkH(hero.x,hero.z);if(gy!=null)hero.y+=(gy-hero.y)*Math.min(1,dt*14);}
  const set=hero.frames[hero.dir],arr=hero.moving?set.walk:set.idle,f=hero.moving?Math.floor(hero.t*(hero.run?11:8))%4:Math.floor(hero.t*1.6)%2,tex=arr[f];
  if(hero.mat.map!==tex){hero.mat.map=tex;hero.m.customDepthMaterial.map=tex;}
  zoom+=(zoomT-zoom)*Math.min(1,dt*5);const dist=zoom>=1?ZD[1]+(ZD[2]-ZD[1])*(zoom-1):ZD[.5]+(ZD[1]-ZD[.5])*(zoom-.5)/.5;
  tgt.x+=(hero.x-tgt.x)*Math.min(1,dt*6);tgt.z+=(hero.z-tgt.z)*Math.min(1,dt*6);tgt.y+=(hero.y+.9-tgt.y)*Math.min(1,dt*4);
  const pitch=THREE.MathUtils.degToRad(32);camera.position.set(tgt.x,tgt.y+Math.sin(pitch)*dist,tgt.z+Math.cos(pitch)*dist);camera.lookAt(tgt);camera.updateMatrixWorld();
  hero.m.position.set(hero.x,hero.y+.02,hero.z);hero.m.quaternion.copy(camera.quaternion);hero.sh.position.set(hero.x,hero.y+.03,hero.z+.05);
  sun.position.set(tgt.x+SUN[0]*70,SUN[1]*70,tgt.z+SUN[2]*70);sun.target.position.set(tgt.x,0,tgt.z);
  scene.fog.near=dist+6;scene.fog.far=dist+48;
  if(Math.abs(DUSK-duskT)>.001){DUSK+=(duskT-DUSK)*Math.min(1,dt*1.6);applyTime();}
  if(WT){WT.offset.x=T0*.012;WT.offset.y=T0*.02;}MT.forEach(t=>{t.offset.x=-T0*.02;t.offset.y=T0*.015;});
  for(const fn of TICK)fn(T0);
  tmpV.set(hero.x,hero.y+.8,hero.z).project(camera);const amt=tiltOn?(zoom>=1?1.6+.8*(zoom-1):1.2+.4*(zoom-.5)/.5):0;for(const p of [tiltH,tiltV]){p.uniforms.focus.value=tmpV.y*.5+.5;p.uniforms.amount.value=amt;p.enabled=amt>0;}
  grade.uniforms.uT.value=T0;grade.uniforms.uRay.value=1-DUSK;
  composer.render();
  fpsA=fpsA*.95+(1/Math.max(dt,.001))*.05;if((fpsT+=dt)>.5){fpsT=0;$('fps').textContent=Math.round(fpsA)+' fps · quality '+(4-qLow);}
  if(T0>7&&(qT+=dt)>3){qT=0;if(fpsA<40&&qLow<4){qLow++;if(qLow===1){DPR=.8;onResize();}else if(qLow===2){bloom.enabled=false;}else if(qLow===3){sun.shadow.mapSize.set(1024,1024);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}else{DPR=.62;onResize();}}}}

/* ---------------- boot ---------------- */
const tick=()=>new Promise(r=>setTimeout(r,20));
(async()=>{try{
  buildTerrain();await tick();buildShip();await tick();buildCave();await tick();buildSea();
  hero=mkHero(-1.5,11.2);hero.y=walkH(hero.x,hero.z);tgt.set(hero.x,hero.y+.9,hero.z);
  buildPost();applyTime();
  window.__ship={state:()=>({x:hero.x,z:hero.z,y:hero.y,fps:Math.round(fpsA)}),h:cellH,w:walkH,can:canStand};
  window.__ok=true;$('loading').classList.add('done');requestAnimationFrame(t=>{last=t;frame(t);});
}catch(e){console.error(e);$('ltxt').textContent='Error: '+e.message;}})();
