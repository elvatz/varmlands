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
const scene=new THREE.Scene();scene.background=new THREE.Color('#a9b6cc');scene.fog=new THREE.Fog('#a9b6cc',40,110);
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
    s.fragmentShader='varying float vWY;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=mix(vec3(.34,.5,.76),vec3(1.),smoothstep(-9.6,-.3,vWY));');};
  m.customProgramCacheKey=()=>pk+'tint';m.userData.patched=true;return m;}
const U={time:{value:0}};

/* ---------------- noise + world shape (ruin pit with raised stone walkways) ---------------- */
function vn(x,z,s){const xi=Math.floor(x),zi=Math.floor(z),fx=x-xi,fz=z-zi,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz),K=4294967296;
  const a=hash(xi,zi,s)/K,b=hash(xi+1,zi,s)/K,c=hash(xi,zi+1,s)/K,d=hash(xi+1,zi+1,s)/K;return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function fb(x,z,s,o){o=o||3;let v=0,a=.5,f=1,t=0;for(let i=0;i<o;i++){v+=a*vn(x*f,z*f,s+i*17);t+=a;a*=.5;f*=2;}return v/t;}
const HALF=12.6,PIT=10.2,FLOOR=-9,STEP=1.5,X0=-30,X1=30,Z0=-28,Z1=30,DT=.08;
const SS=(e,a)=>sm(a,a+.45,e);
function pitD(x,z){const zz=Math.min(z,0),q=Math.pow(Math.pow(Math.abs(x),4)+Math.pow(Math.abs(zz),4),.25);return PIT-q+(fb(x*.35,z*.35,3)-.5)*1.3;}
function cellH(x,z){const e=pitD(x,z);
  if(e>0){const n=s=>(fb(x*.5,z*.5,s,2)-.5)*.5;return -4.5*SS(e,0)-1.5*SS(e,.75+n(21))-3*SS(e,1.25+n(22));}
  const rr=-e+(fb(x*.12,z*.12,11,2)-.5)*1.6,M=1-sm(8.5,8.95,z-(fb(x*.3,1,2,2)-.5)*3);
  return(1.5*SS(rr,3.3)+1.5*SS(rr,5.2)+3*SS(rr,7.6)+3*SS(rr,10.5))*M;}
const DECKS=[[-11.7,-1.2,.4,3.4],[-1.2,3.6,-1.6,5.2],[3.6,11.7,-4.2,4.2],[.2,2.6,-11.7,-1.6],[6.2,8.6,4.2,9.6]];
const inDeck=(x,z)=>{for(const d of DECKS)if(x>=d[0]&&x<=d[1]&&z>=d[2]&&z<=d[3])return true;return false;};
const walkable=(x,z)=>inDeck(x,z)||Math.abs(cellH(x,z))<.02;
const pathD=()=>99;

/* ---------------- pixel textures ---------------- */
function groundTex(){const PPU=12,GX=-32,GZ=-30,GW=64,GH=64,W=GW*PPU,H=GH*PPU,c=cv(W,H),g=c.getContext('2d'),im=g.createImageData(W,H),d=im.data;
  const GR=['#4f6650','#587058','#62785e','#6f8a66','#7e9870','#90a87c'].map(hex),DI=['#56545e','#63616b','#72707a','#84828a','#96949a'].map(hex),FL=[[244,240,230],[240,170,190],[190,150,230],[250,220,90]];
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
  top.mesh(STD(TX(G.c,null,null),{vertexColors:true}),true);rtop.mesh(STD(TX(cobTex(),1,1),{vertexColors:true}),true);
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
const onFloor=(x,z)=>cellH(x,z)===FLOOR&&!inDeck(x,z);

/* ---------------- stone structures (all merged into four meshes) ---------------- */
const QS=new Q(),QC=new Q(),QD=new Q(),QR=new Q();
const WH=[[1,1,1],[1,1,1],[1,1,1],[1,1,1]],SH=[[.78,.78,.8],[.78,.78,.8],[1,1,1],[1,1,1]],DK=[[.5,.5,.55],[.5,.5,.55],[.5,.5,.55],[.5,.5,.55]];
function slab(top,side,x0,x1,y0,y1,z0,z1,nobot){
  top.quad([[x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0]],[0,1,0],[[x0/2,z0/2],[x0/2,z1/2],[x1/2,z1/2],[x1/2,z0/2]],WH);
  const S=(P,N,ua,ub)=>side.quad(P,N,[[ua/2,y0/1.5],[ub/2,y0/1.5],[ub/2,y1/1.5],[ua/2,y1/1.5]],SH);
  S([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],x0,x1);S([[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],[0,0,-1],x1,x0);
  S([[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[1,0,0],z1,z0);S([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[-1,0,0],z0,z1);
  if(!nobot)side.quad([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0],[[x0/2,z0/2],[x1/2,z0/2],[x1/2,z1/2],[x0/2,z1/2]],DK);}
const boxc=(top,side,x,z,w,d,y0,y1)=>slab(top,side,x-w/2,x+w/2,y0,y1,z-d/2,z+d/2);
function cyl(side,x,z,r0,r1,y0,y1,n){n=n||8;for(let i=0;i<n;i++){const a0=i/n*6.2832,a1=(i+1)/n*6.2832,am=(a0+a1)/2;
  side.quad([[x+r0*Math.cos(a0),y0,z+r0*Math.sin(a0)],[x+r0*Math.cos(a1),y0,z+r0*Math.sin(a1)],[x+r1*Math.cos(a1),y1,z+r1*Math.sin(a1)],[x+r1*Math.cos(a0),y1,z+r1*Math.sin(a0)]],[Math.cos(am),0,Math.sin(am)],[[i*.5,y0/1.5],[i*.5+.5,y0/1.5],[i*.5+.5,y1/1.5],[i*.5,y1/1.5]],SH);}}
function column(x,z,y0,y1,r){r=r||.5;boxc(QS,QD,x,z,r*3,r*3,y0,y0+.45);boxc(QS,QS,x,z,r*2.5,r*2.5,y0+.45,y0+.8);cyl(QS,x,z,r*1.08,r*.92,y0+.8,y1-.75,8);
  for(let k=1;k<4;k++){const yy=lerp(y0+.8,y1-.75,k/4);cyl(QD,x,z,r*1.12,r*1.12,yy-.07,yy+.07,8);}
  boxc(QS,QS,x,z,r*2.3,r*2.3,y1-.75,y1-.5);boxc(QS,QD,x,z,r*3,r*3,y1-.5,y1-.22);boxc(QS,QS,x,z,r*3.5,r*3.5,y1-.22,y1);
  for(const sx of [-1,1])for(const sz of [-1,1])boxc(QD,QD,x+sx*r*1.5,z+sz*r*1.5,r*.6,r*.6,y1-.62,y1-.3);}
function gable(x,z,w,d,y,h,one){const a=[x-w/2,x+w/2],N1=[0,d/2,h],l=Math.hypot(d/2,h),sl=l/1.2;
  QR.quad([[a[0],y,z+d/2+.25],[a[1],y,z+d/2+.25],[a[1],y+h,z],[a[0],y+h,z]],[0,N1[1]/l,N1[2]/l],[[a[0]/1.6,0],[a[1]/1.6,0],[a[1]/1.6,sl],[a[0]/1.6,sl]],WH);
  if(!one)QR.quad([[a[1],y,z-d/2-.25],[a[0],y,z-d/2-.25],[a[0],y+h,z],[a[1],y+h,z]],[0,N1[1]/l,-N1[2]/l],[[a[1]/1.6,0],[a[0]/1.6,0],[a[0]/1.6,sl],[a[1]/1.6,sl]],WH);
  for(const s of [0,1])QS.poly([[a[s],y,z-d/2],[a[s],y,z+d/2],[a[s],y+h,z]],[s?1:-1,0,0],[[-d/4,y/1.5],[d/4,y/1.5],[0,(y+h)/1.5]],[[.8,.8,.8],[.8,.8,.8],[1,1,1]]);}
function house(x,z,w,d,h,rh,pal,one){const y=FLOOR;slab(QS,QS,x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,true);boxc(QD,QD,x,z,w+.3,d+.3,y,y+.3);
  boxc(QD,QD,x-w*.2,z+d/2+.02,.7,.06,y+.3,y+1.6);for(const wx of [.22,-.42])boxc(QD,QD,x+w*wx*.9+.2,z+d/2+.02,.55,.06,y+h*.5,y+h*.5+.7);
  gable(x,z,w+.5,d,y+h,rh,one);OBST.push([x,z,1]);}

function buildStructures(){
  // walkway decks: cobble top, stepped stone body
  for(const d of DECKS){slab(QC,QS,d[0],d[1],-.3,DT,d[2],d[3]);slab(QS,QD,d[0]+.22,d[1]-.22,-.95,-.3,d[2]+.22,d[3]-.22);}
  // columns under the decks wherever the pit floor is below
  const cols=[];const addCol=(x,z)=>{if(cellH(x,z)>-8.9)return;for(const c of cols)if(Math.hypot(c[0]-x,c[1]-z)<1.8)return;cols.push([x,z]);column(x,z,FLOOR,-.95,.5);};
  for(const d of DECKS){const lx=d[1]-d[0],lz=d[3]-d[2];if(lx>=lz){const n=Math.max(1,Math.round(lx/3.4));for(let i=0;i<=n;i++){const x=lerp(d[0]+.8,d[1]-.8,i/n);addCol(x,d[2]+.7);addCol(x,d[3]-.7);}}
    else{const n=Math.max(1,Math.round(lz/3.4));for(let i=0;i<=n;i++){const z=lerp(d[2]+.8,d[3]-.8,i/n);addCol(d[0]+.7,z);addCol(d[1]-.7,z);}}}
  // balustrades on every open deck edge (with broken gaps)
  const posts=[],rails=[];const edge=(ax,az,bx,bz,ox,oz)=>{const L=Math.hypot(bx-ax,bz-az),n=Math.round(L/.95);let prev=null;for(let i=0;i<=n;i++){const t=i/n,x=lerp(ax,bx,t),z=lerp(az,bz,t);
      const open=!walkable(x+ox*.45,z+oz*.45),gone=hash(Math.round(x*7),Math.round(z*7),5)/4294967296<.13;if(open&&!gone){posts.push([x-ox*.16,z-oz*.16]);if(prev)rails.push([prev[0],prev[1],x-ox*.16,z-oz*.16]);prev=[x-ox*.16,z-oz*.16];}else prev=null;}};
  for(const d of DECKS){edge(d[0],d[3],d[1],d[3],0,1);edge(d[0],d[2],d[1],d[2],0,-1);edge(d[0],d[2],d[0],d[3],-1,0);edge(d[1],d[2],d[1],d[3],1,0);}
  for(const p of posts){boxc(QS,QS,p[0],p[1],.3,.3,DT,DT+.78);boxc(QD,QD,p[0],p[1],.38,.38,DT+.78,DT+.9);}
  for(const r of rails){const x0=Math.min(r[0],r[2])-.08,x1=Math.max(r[0],r[2])+.08,z0=Math.min(r[1],r[3])-.08,z1=Math.max(r[1],r[3])+.08;slab(QS,QS,x0,x1,DT+.55,DT+.72,z0,z1);slab(QD,QD,x0,x1,DT+.12,DT+.22,z0,z1);}
  for(const p of posts)OBST.push([p[0],p[1],.2]);
  // broken upper bridge in the back (scenery)
  slab(QC,QS,-17,-3.4,2.6,3,-9.4,-7.2);slab(QS,QD,-16.8,-3.9,2.1,2.6,-9.2,-7.4);for(const x of [-12.4,-8.6,-4.8]){column(x,-9,cellH(x,-9),2.1,.45);column(x,-7.6,cellH(x,-7.6),2.1,.45);}
  for(let x=-16.6;x<-3.6;x+=.95){if(hash(Math.round(x*9),3,8)/4294967296<.2)continue;boxc(QS,QS,x,-7.35,.28,.28,3,3.75);boxc(QS,QS,x,-9.25,.28,.28,3,3.75);}slab(QS,QS,-16.8,-6.2,3.55,3.7,-7.45,-7.25);slab(QS,QS,-16.8,-4.2,3.55,3.7,-9.35,-9.15);
  // lower-town houses on the pit floor
  house(-6.4,7.4,4,3,3.1,1.7,'slate');house(-2.2,13,3.6,3,2.8,1.6,'slate');house(4.6,14.5,3,2.6,2.6,1.4,'slate',true);house(-7.6,-3.6,3.2,2.8,2.7,1.5,'slate',true);house(2.4,8.4,3,2.6,2.6,1.4,'slate');house(7.6,-7.8,3.4,2.8,2.9,1.5,'slate');
  // shrine ruin on the east terrace: broken walls and a fallen roof
  slab(QS,QS,8.6,11.2,DT,DT+2.3,-3.9,-3.5);slab(QS,QS,10.8,11.2,DT,DT+1.5,-3.5,-1.6);slab(QS,QS,8.6,9,DT,DT+.9,-3.5,-2.4);boxc(QD,QD,9.9,-3.48,1,.1,DT+.9,DT+1.9);OBST.push([9.9,-3.6,1.5],[11,-2.5,.9]);
  // pedestals for the great urns
  for(const u of URNS){boxc(QS,QD,u[0],u[1],1.5,1.5,DT,DT+.35);boxc(QS,QS,u[0],u[1],1.15,1.15,DT+.35,DT+.8);OBST.push([u[0],u[1],.95]);}
  // portal ring plinth on the pit floor
  boxc(QC,QD,PORTAL[0],PORTAL[2],5,2.6,FLOOR,FLOOR+.6);boxc(QS,QS,PORTAL[0],PORTAL[2],4,1.8,FLOOR+.6,FLOOR+1.2);
  const stone=STD(TX(stoneTile(5,PALG),1,1),{vertexColors:true});
  QS.mesh(stone,true);QC.mesh(STD(TX(cobTex(),1,1),{vertexColors:true}),true);QD.mesh(STD(TX(stoneTile(8,PALD),1,1),{vertexColors:true}),true);QR.mesh(STD(TX(roofTex('slate',7),1,1),{vertexColors:true,side:THREE.DoubleSide}),true);
  // fallen roof slab leaning on the shrine wall
  const fr=new THREE.Mesh(new THREE.BoxGeometry(2.6,.12,2),STD(TX(roofTex('red',7),1.6,1.3)));fr.position.set(9.6,DT+1,-2.5);fr.rotation.set(.75,.12,.05);fr.castShadow=true;fr.receiveShadow=true;scene.add(fr);
  // portal ring with a floating crystal
  const ring=new THREE.Mesh(new THREE.TorusGeometry(2.9,.5,6,18,Math.PI*1.72),STD(TX(stoneTile(5,PALG),7,1)));ring.position.set(PORTAL[0],PORTAL[1],PORTAL[2]);ring.rotation.z=Math.PI*.64;ring.castShadow=true;ring.receiveShadow=true;scene.add(ring);
  const cry=new THREE.Mesh(new THREE.OctahedronGeometry(.6,0),new THREE.MeshBasicMaterial({map:TX(crystalTex(),1,1),color:new THREE.Color(1.5,1.9,2.2)}));scene.add(cry);
  const gs=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color:'#7fe0ff',transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));gs.scale.setScalar(6);scene.add(gs);
  TICK.push(t=>{cry.position.set(PORTAL[0],PORTAL[1]+Math.sin(t*1.2)*.2,PORTAL[2]);cry.rotation.y=t*.7;cry.scale.setScalar(1.6);gs.position.copy(cry.position);gs.material.opacity=.45+.12*Math.sin(t*1.7);});}
const URNS=[[-.4,-.8],[2.8,4.4],[-7.5,2.75],[10.9,3.4]],PORTAL=[5.6,-4.6,-8.2];
const PALG=['#4a4c58','#656874','#80838e','#9a9da6','#b4b6bc'],PALD=['#34363f','#474a55','#5b5e6a','#70737e','#868892'];
function cobTex(){const c=cv(48,48),g=c.getContext('2d'),R=RP(g);texFill(g,0,0,48,48,['#5a5c66','#6c6e78'],3,5);const P=['#8a8c94','#9c9ea6','#aeb0b6','#c2c3c8'];
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){const x=i*12+(j%2)*6,y=j*12,k=hsh(i,j,4),w=10+(hsh(i,j,6)*2|0);for(const ox of [0,-48]){R(x+ox+1,y+1,w,10,P[(k*3)|0]);R(x+ox+1,y+1,w,1,P[3]);R(x+ox+1,y+10,w,1,'#4a4c56');if(k>.7)R(x+ox+4,y+5,3,1,'#5a5c66');if(k<.15)R(x+ox+2,y+7,3,2,'#5f7a5c');}}return c;}

/* ---------------- props: pots, urns, chains, rubble, plants, haze ---------------- */
let GLOWP=null,POOL=null;const DIM=[];const dim=m=>{m.userData.c=[m.color.r,m.color.g,m.color.b];DIM.push(m);return m;};
function buildProps(){const dm=new THREE.Object3D(),col=new THREE.Color();
  const prof=[[0,0],[.16,0],[.26,.1],[.3,.26],[.25,.42],[.15,.5],[.14,.56],[.19,.6],[.17,.62],[.11,.58]].map(p=>new THREE.Vector2(p[0],p[1]));
  const pots=[];const cluster=(x,z,n,y,r)=>{for(let i=0;i<n;i++){const px=x+rnd(-r,r),pz=z+rnd(-r,r);pots.push([px,y,pz,rnd(.7,1.25),RR()<.1]);}};
  cluster(5.2,-3.4,6,DT,.7);cluster(6.8,3.4,5,DT,.6);cluster(10.6,.6,6,DT,.6);cluster(4.3,2.9,3,DT,.4);cluster(-.5,4.5,3,DT,.4);cluster(3,-1,2,DT,.3);cluster(-6,1,2,DT,.3);
  for(let i=0;i<120&&pots.length<110;i++){const x=rnd(-9,9),z=rnd(-9,17);if(onFloor(x,z)&&flat(x,z,.6))cluster(x,z,2+((RR()*4)|0),FLOOR,.7);}
  const pm=new THREE.InstancedMesh(new THREE.LatheGeometry(prof,10),tint(LAMB({map:TX(stoneTile(3,['#5a4a44','#7a6258','#96796a','#b0907c','#c8a892']),2,1),side:THREE.DoubleSide})),pots.length),PC=['#ffffff','#c9d4e6','#e6d8cc','#aebcd2','#d8c0b0'];
  pots.forEach((p,i)=>{dm.position.set(p[0],p[1]+(p[4]?.2:0),p[2]);dm.rotation.set(p[4]?1.4:0,rnd(0,6),0);dm.scale.setScalar(p[3]);dm.updateMatrix();pm.setMatrixAt(i,dm.matrix);col.set(PC[i%5]);pm.setColorAt(i,col);if(p[1]>-1)OBST.push([p[0],p[2],.26*p[3]]);});pm.castShadow=true;pm.receiveShadow=true;scene.add(pm);
  // great urns with incense embers
  const up=[[0,0],[.3,0],[.42,.12],[.62,.5],[.66,.86],[.52,1.16],[.36,1.26],[.4,1.36],[.34,1.38]].map(p=>new THREE.Vector2(p[0],p[1]));
  const um=new THREE.InstancedMesh(new THREE.LatheGeometry(up,10),tint(LAMB({map:TX(stoneTile(8,['#3a2c34','#55404a','#6e5560','#866c74','#a0868a']),3,2),side:THREE.DoubleSide})),URNS.length);const em=[];
  URNS.forEach((u,i)=>{dm.position.set(u[0],DT+.8,u[1]);dm.rotation.set(0,i,0);dm.scale.setScalar(1);dm.updateMatrix();um.setMatrixAt(i,dm.matrix);for(let k=0;k<3;k++){const s=new THREE.Mesh(new THREE.BoxGeometry(.05,.75,.05),LAMB({color:'#7a3a3a'}));s.position.set(u[0]+(k-1)*.12,DT+2.45,u[1]+(k%2)*.1-.05);s.rotation.z=(k-1)*.18;scene.add(s);em.push([u[0]+(k-1)*.19,DT+2.84,u[1]+(k%2)*.1-.05]);}});um.castShadow=true;um.receiveShadow=true;scene.add(um);
  const ep=new Float32Array(em.length*3);em.forEach((e,i)=>{ep[i*3]=e[0];ep[i*3+1]=e[1];ep[i*3+2]=e[2];});const eg=new THREE.BufferGeometry();eg.setAttribute('position',new THREE.BufferAttribute(ep,3));
  const epts=new THREE.Points(eg,new THREE.PointsMaterial({map:GLOW,size:.7,color:'#ffb060',transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending}));epts.frustumCulled=false;scene.add(epts);
  // hanging chains with small lanterns
  const links=[],beads=[];const chain=(a,b,sag)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=Math.round(L/.3);for(let i=0;i<=n;i++){const t=i/n,p=[lerp(a[0],b[0],t),lerp(a[1],b[1],t)-sag*Math.sin(Math.PI*t),lerp(a[2],b[2],t)];links.push([p,[b[0]-a[0],b[1]-a[1]-sag*Math.PI*Math.cos(Math.PI*t),b[2]-a[2]],i]);if(i%9===5)beads.push(p);}};
  chain([-3.6,3.2,-8.2],[-.4,DT+2.1,-.8],1.6);chain([4.5,7.5,-17],[2.8,DT+2.1,4.4],3.2);chain([-17,6.5,7],[-7.5,DT+2.1,2.75],1.6);chain([16.5,6.5,-6],[10.9,DT+2.1,3.4],1.4);
  const lm=new THREE.InstancedMesh(new THREE.BoxGeometry(.11,.11,.3),LAMB({color:'#2e2c34'}),links.length),zv=new THREE.Vector3(0,0,1),dv=new THREE.Vector3();
  links.forEach((l,i)=>{dm.position.set(l[0][0],l[0][1],l[0][2]);dv.set(l[1][0],l[1][1],l[1][2]).normalize();dm.quaternion.setFromUnitVectors(zv,dv);dm.rotateZ(l[2]%2?0:1.5708);dm.scale.set(1,1,1);dm.updateMatrix();lm.setMatrixAt(i,dm.matrix);});lm.castShadow=true;scene.add(lm);
  const bm=new THREE.InstancedMesh(new THREE.BoxGeometry(.13,.18,.13),new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,.95,.4)}),beads.length);beads.forEach((b,i)=>{dm.position.set(b[0],b[1]-.26,b[2]);dm.quaternion.identity();dm.updateMatrix();bm.setMatrixAt(i,dm.matrix);});scene.add(bm);
  // lamps on the terraces
  const lamps=[{x:-5.6,z:.75,y:DT},{x:3.3,z:-1.3,y:DT},{x:7.3,z:-3.9,y:DT},{x:8.3,z:6.4,y:DT},{x:.5,z:-7,y:DT},{x:-8.5,z:9.2,y:FLOOR},{x:4.6,z:6.4,y:FLOOR}];sprites(lampSpr(),.5,1.85,lamps,{cast:1});lamps.forEach(l=>{if(l.y>-1)OBST.push([l.x,l.z,.2]);});
  const pos=new Float32Array(lamps.length*3);lamps.forEach((l,i)=>{pos[i*3]=l.x;pos[i*3+1]=l.y+1.5;pos[i*3+2]=l.z;});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  GLOWP=new THREE.Points(g,new THREE.PointsMaterial({map:GLOW,size:3.4,color:'#ffd9a0',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.25}));GLOWP.frustumCulled=false;scene.add(GLOWP);
  POOL=new THREE.InstancedMesh(new THREE.PlaneGeometry(8,8).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:GLOW,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0,color:new THREE.Color(1,.72,.38),polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),lamps.length);
  lamps.forEach((l,i)=>{dm.position.set(l.x,l.y+.06,l.z);dm.rotation.set(0,0,0);dm.scale.set(1,1,1);dm.updateMatrix();POOL.setMatrixAt(i,dm.matrix);});POOL.frustumCulled=false;scene.add(POOL);
  // fallen column drums
  const sm_=STD(TX(stoneTile(5,PALG),2,1));for(const d of [[-3.4,6.4,FLOOR+.45,.4],[5.2,3.2,FLOOR+.45,1.1],[-8.4,2.2,FLOOR+.45,.2],[9.6,-1.2,DT+.42,.7],[-3.2,-6.6,FLOOR+.45,2]]){const m=new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,rnd(1.2,2.2),8),sm_);m.rotation.z=Math.PI/2;m.rotation.y=d[3];m.position.set(d[0],d[2],d[1]);m.castShadow=true;m.receiveShadow=true;scene.add(m);if(d[2]>-1)OBST.push([d[0],d[1],.8]);}}
function buildRocks(){const P=new THREE.IcosahedronGeometry(1,1).attributes.position.array,n=P.length/3,pos=[],uv=[];if(!(n>0))return;
  const put=(x,z,s,sy,solid,y)=>{const r=mulberry((x*91+z*57+s*13)|0),ry=r()*6.28,c=Math.cos(ry),sn=Math.sin(ry),y0=(y!=null?y:cellH(x,z))+s*sy*.35;
    for(let i=0;i<n;i++){let px=P[i*3],py=P[i*3+1],pz=P[i*3+2];const k=1+(fb(px*1.5+py*2+x,pz*1.5-py+z,7,2)-.5)*.7;px*=k*s;py*=k*s*sy;pz*=k*s;if(py<-s*sy*.45)py=-s*sy*.45;const X=px*c+pz*sn,Z=-px*sn+pz*c;pos.push(x+X,y0+py,z+Z);uv.push((X+Z)*.45,py*.45);}
    if(solid)OBST.push([x,z,s*.8]);};
  for(let i=0;i<110;i++){const x=rnd(-9.6,9.6),z=rnd(-9.6,20);if(!onFloor(x,z)||!flat(x,z,.5))continue;put(x,z,rnd(.35,1),rnd(.6,.9),0,FLOOR);}
  for(let a=0;a<6.28;a+=rnd(.22,.4)){const q=PIT+rnd(.1,.9),x=Math.cos(a)*q*1.08,z=Math.sin(a)*q*1.08;if(inDeck(x,z)||Math.abs(cellH(x,z))>.02)continue;let near=false;for(const d of DECKS)if(x>d[0]-1.2&&x<d[1]+1.2&&z>d[2]-1.2&&z<d[3]+1.2)near=true;if(near)continue;put(x,z,rnd(.45,1),rnd(.65,.95),1,0);}
  for(const c of [[5.2,1.4,.5],[-3.4,2.9,.35],[1.3,-5.4,.3],[9.2,2.6,.45],[7.4,8.6,.3]])put(c[0],c[1],c[2],.8,1,DT);
  for(let i=0;i<70;i++){const x=rnd(-22,22),z=rnd(-20,22);const h=cellH(x,z);if(h<0||inDeck(x,z)||!flat(x,z,.6)||(Math.abs(x)<12.6&&Math.abs(z)<12.6&&RR()<.6))continue;put(x,z,rnd(.3,1.2),rnd(.6,1));}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  const m=new THREE.Mesh(g,STD(TX(stoneTile(5,PALG),1,1)));m.castShadow=true;m.receiveShadow=true;scene.add(m);}
function buildPlants(){
  const pines=[[],[],[]];let k=0;for(let i=0;i<700;i++){const x=rnd(-29,29),z=rnd(-27,8);const h=cellH(x,z);if(h<3||!flat(x,z,.8))continue;if(fb(x*.2,z*.2,4,2)<.5)continue;pines[k++%3].push({x,z,s:rnd(.75,1.15),flip:RR()<.5});}
  pines.forEach((P,i)=>{if(P.length)sprites(pineTex(31+i*5,i),4.2,12.6,P,{cast:1,sway:.25,shape:'pine'});});
  const bushes=[[],[]];for(let i=0;i<300;i++){const x=rnd(-20,20),z=rnd(-18,20);const h=cellH(x,z);if(inDeck(x,z)||!flat(x,z,.5))continue;if(h===FLOOR){if(RR()<.72)continue;}else if(h<0)continue;else if(RR()<.55)continue;bushes[i%2].push({x,z,y:h,s:rnd(.6,1.15),flip:RR()<.5});}
  for(const b of [[4,-3.7],[11.2,-.6],[-.8,2.4],[6.6,9.2],[1,-10.6],[-9,.8]])bushes[0].push({x:b[0],z:b[1],y:DT,s:.7});
  bushes.forEach((B,i)=>sprites(bushTex(3+i),1.6,1.05,B,{sway:.04,cast:1}));
  const at=grassAtlas(),cells=[];for(let i=0;i<8;i++){const c=cv(16,16);c.getContext('2d').drawImage(at,i*16,0,16,16,0,0,16,16);cells.push(c);}
  const tufts=cells.map(()=>[]);for(let i=0;i<1800;i++){const x=rnd(-22,22),z=rnd(-18,22);const h=cellH(x,z);if(inDeck(x,z)||!flat(x,z,.2)||(h<0&&h!==FLOOR))continue;if(fb(x*.4,z*.4,9,2)<.5)continue;const t=RR()<.85?(RR()*4|0):4+(RR()*4|0);tufts[t].push({x,z,y:h,s:rnd(.7,1.2),flip:RR()<.5});}
  tufts.forEach((Tt,i)=>{if(Tt.length)sprites(cells[i],.6,.6,Tt,{sway:.05});});
  // ivy hanging from deck edges
  const iv=cv(16,32),g=iv.getContext('2d'),R=RP(g);for(let s=0;s<4;s++){const x=2+s*4,L=10+(hsh(s,1,3)*20|0);for(let y=0;y<L;y++){R(x+((y>>2)&1),y,1,1,'#2c4a34');if(y%3===0)R(x+((y>>2)&1)+(y%2?1:-1),y,2,2,y%2?'#5a8a5a':'#3f6a4c');}}
  const ivy=[];for(const d of DECKS)for(let x=d[0]+.4;x<d[1]-.3;x+=rnd(.5,1.4)){if(!walkable(x,d[3]+.5)&&RR()<.6)ivy.push({x,z:d[3]+.03,y:-1.45+DT,s:rnd(.8,1.2)});}
  sprites(iv,.75,1.5,ivy,{});}
function buildHaze(){const mt=mistTex();for(const [y,op,c,rp] of [[-8.1,.12,'#7fb4cc',2],[-5.6,.06,'#8a9cd6',1.5]]){const t=TX(mt,rp,rp,{smooth:1});const m=new THREE.Mesh(new THREE.PlaneGeometry(24,44).rotateX(-Math.PI/2),dim(new THREE.MeshBasicMaterial({map:t,color:c,transparent:true,opacity:op,depthWrite:false})));m.position.set(0,y,9);m.renderOrder=3;scene.add(m);MT.push(t);}
  // soft light shafts
  const sc=cv(32,64),sg=sc.getContext('2d'),gr=sg.createLinearGradient(0,0,32,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,1)');gr.addColorStop(1,'rgba(255,255,255,0)');sg.fillStyle=gr;sg.fillRect(0,0,32,64);
  const g2=sg.createLinearGradient(0,0,0,64);g2.addColorStop(0,'rgba(0,0,0,.2)');g2.addColorStop(.3,'rgba(0,0,0,0)');g2.addColorStop(.75,'rgba(0,0,0,.3)');g2.addColorStop(1,'rgba(0,0,0,1)');sg.globalCompositeOperation='destination-out';sg.fillStyle=g2;sg.fillRect(0,0,32,64);
  SHAFTM=new THREE.MeshBasicMaterial({map:TX(sc,null,null,{smooth:1,nomip:1}),color:new THREE.Color(1,.92,.72),transparent:true,opacity:.09,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  for(const s of [[-6,-4,2],[2.5,7.5,1.6],[7.5,-7,2.2],[-3.5,7,1.4]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(s[2],20),SHAFTM);m.position.set(s[0]-3,-1.5,s[1]);m.rotation.z=-.5;m.renderOrder=5;scene.add(m);}
  // rising motes
  const N=60,pp=new Float32Array(N*3),B=[];for(let i=0;i<N;i++)B.push([rnd(-9,9),rnd(-9,9),RR()*20,rnd(.5,1.1)]);const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(pp,3));
  const mo=new THREE.Points(mg,new THREE.PointsMaterial({map:GLOW,size:.45,color:'#9fe8ff',transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending}));mo.frustumCulled=false;scene.add(mo);
  TICK.push(t=>{for(let i=0;i<N;i++){const b=B[i],k=((t*.04*b[3]+b[2])%1);pp[i*3]=b[0]+Math.sin(t*.7+b[2]*9)*.6;pp[i*3+1]=-9+k*13;pp[i*3+2]=b[1]+Math.cos(t*.5+b[2]*7)*.6;}mg.attributes.position.needsUpdate=true;});}
let MT=[],SHAFTM=null;

/* ---------------- hero (same sprite as Willowmere) ---------------- */
const CHW=1.12,CHH=1.75;let hero=null;
function mkHero(x,z){const frames={};for(const d of ['down','up','left','right'])frames[d]={idle:HERO[d].idle.map(c=>TX(c,null,null,{nomip:1})),walk:HERO[d].walk.map(c=>TX(c,null,null,{nomip:1}))};
  const mat=new THREE.MeshLambertMaterial({map:frames.down.idle[0],alphaTest:.5,side:THREE.DoubleSide});const geo=new THREE.PlaneGeometry(CHW,CHH);geo.translate(0,CHH/2,0);
  const m=new THREE.Mesh(geo,mat);m.castShadow=true;m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:mat.map,alphaTest:.5,side:THREE.DoubleSide});
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.55),new THREE.MeshBasicMaterial({map:SHADOW_TEX,transparent:true,depthWrite:false,opacity:.55}));sh.rotation.x=-Math.PI/2;
  scene.add(m);scene.add(sh);return{frames,mat,m,sh,x,z,y:0,dir:'right',moving:false,run:false,t:0};}
const groundY=(x,z)=>inDeck(x,z)?DT:0;
function canStand(x,z){if(Math.abs(x)>HALF||Math.abs(z)>HALF)return false;const r=.34;for(const [a,b] of [[r,0],[-r,0],[0,r],[0,-r]])if(!walkable(x+a,z+b))return false;
  for(const o of OBST){const dx=x-o[0],dz=z-o[1],rr=o[2]+.24;if(dx*dx+dz*dz<rr*rr)return false;}return true;}

/* ---------------- lights ---------------- */
const SUN=[-.48,.74,.47];
const hemi=new THREE.HemisphereLight('#c6d4f0','#565a6a',1.2);scene.add(hemi);
const sun=new THREE.DirectionalLight('#ffe2b8',2.1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);{const S=sun.shadow.camera;S.left=-30;S.right=30;S.top=30;S.bottom=-30;S.near=1;S.far=140;}sun.shadow.bias=-.0005;sun.shadow.normalBias=.04;sun.shadow.radius=3.5;scene.add(sun);scene.add(sun.target);
let DUSK=0,duskT=0;const cA=new THREE.Color(),cB=new THREE.Color();
function applyTime(){const k=DUSK;sun.color.copy(cA.set('#ffe6c4')).lerp(cB.set('#ff8a5a'),k);sun.intensity=lerp(1.95,1.0,k);hemi.color.copy(cA.set('#c6d4f0')).lerp(cB.set('#5a62b8'),k);hemi.groundColor.copy(cA.set('#565a6a')).lerp(cB.set('#241e40'),k);hemi.intensity=lerp(1.2,.86,k);
  cA.set('#a9b6cc').lerp(cB.set('#3a3c7c'),k);scene.fog.color.copy(cA);scene.background.copy(cA);if(GLOWP)GLOWP.material.opacity=lerp(.25,.55,k);if(POOL)POOL.material.opacity=k*.42;if(SHAFTM)SHAFTM.opacity=lerp(.09,.03,k);const dk=lerp(1,.5,k);for(const m of DIM)m.color.setRGB(m.userData.c[0]*dk,m.userData.c[1]*dk,m.userData.c[2]*dk);}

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
    c*=vec3(1.05,1.,.93);float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,.88);c=c*.9+vec3(.026,.026,.032);c*=vec3(1.03,1.,1.02);vec2 q=vUv-.5;q.x*=uAsp*.75;c*=clamp(1.-dot(q,q)*.35,0.,1.);gl_FragColor=vec4(c,1.);}`};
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
  const pitch=THREE.MathUtils.degToRad(32);camera.position.set(tgt.x,tgt.y+Math.sin(pitch)*dist,tgt.z+Math.cos(pitch)*dist);camera.lookAt(tgt);camera.updateMatrixWorld();
  hero.m.position.set(hero.x,hero.y+.02,hero.z);hero.m.quaternion.copy(camera.quaternion);hero.sh.position.set(hero.x,hero.y+.03,hero.z+.05);
  sun.position.set(tgt.x+SUN[0]*70,SUN[1]*70,tgt.z+SUN[2]*70);sun.target.position.set(tgt.x,0,tgt.z);
  scene.fog.near=dist+10;scene.fog.far=dist+95;
  if(Math.abs(DUSK-duskT)>.001){DUSK+=(duskT-DUSK)*Math.min(1,dt*1.6);applyTime();}
  MT.forEach((t,i)=>{t.offset.x=T0*(i?-.004:.006);t.offset.y=T0*.003;});
  for(const fn of TICK)fn(T0);
  tmpV.set(hero.x,hero.y+.8,hero.z).project(camera);const amt=tiltOn?(zoom>=1?1.6+.8*(zoom-1):1.2+.4*(zoom-.5)/.5):0;for(const p of [tiltH,tiltV]){p.uniforms.focus.value=tmpV.y*.5+.5;p.uniforms.amount.value=amt;p.enabled=amt>0;}
  grade.uniforms.uT.value=T0;grade.uniforms.uRay.value=1-DUSK;
  composer.render();
  fpsA=fpsA*.95+(1/Math.max(dt,.001))*.05;if((fpsT+=dt)>.5){fpsT=0;$('fps').textContent=Math.round(fpsA)+' fps · quality '+(4-qLow);}
  if(T0>7&&(qT+=dt)>3){qT=0;if(fpsA<40&&qLow<4){qLow++;if(qLow===1){DPR=.8;onResize();}else if(qLow===2){bloom.enabled=false;}else if(qLow===3){sun.shadow.mapSize.set(1024,1024);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}else{DPR=.62;onResize();}}}}

/* ---------------- boot ---------------- */
const tick=()=>new Promise(r=>setTimeout(r,20));
(async()=>{try{
  buildTerrain();await tick();buildStructures();await tick();buildRocks();buildPlants();await tick();buildProps();buildHaze();
  hero=mkHero(1.2,2.6);hero.y=groundY(hero.x,hero.z);tgt.set(hero.x,hero.y+.9,hero.z);
  buildPost();applyTime();
  window.__ruin={state:()=>({x:hero.x,z:hero.z,fps:Math.round(fpsA)}),h:cellH,can:canStand};
  window.__ok=true;$('loading').classList.add('done');requestAnimationFrame(t=>{last=t;frame(t);});
}catch(e){console.error(e);$('ltxt').textContent='Error: '+e.message;}})();
