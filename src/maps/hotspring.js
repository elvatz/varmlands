/* Map (W10): the Greywind Hot Spring, on a mountain top east of Greywind Pass. Kept by Grandpa Hal and Grandma Mae.
   Front: the path from the pass and the keepers' big lodge. Behind the lodge (only through it): a bamboo-walled bath
   terrace on the cliff edge, two steaming pools and a view over a misty valley to layered mountain ridges.
   Inside the lodge you change into a towel (30 G) and walk out of the back door; soaking for a few seconds restores
   HP/MP and gives a "Relaxed" buff once a day. Villagers on their day off soak here too, towel on the head. */
import {heroBathSet} from '../core/heroact.js';
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {K,NPCK,charSet,cv,hex,mulberry,outline} from '../art/chars.js';
import {RP,bay,bushTex,hsh,oakTex,rockFaceTex,signpostSpr,stoneTile,waterTex} from '../art/art.js';
import {setLoad,tick} from '../core/dom.js';
import {COL,STD,TX,scene} from '../core/renderer.js';
import {MAT_DARKW,MAT_STONE,add,box,groundPiece,paintGround,pathInfo,tile} from '../core/geom.js';
import {mkChar,sprites} from '../core/sprites.js';
import {freeAt,grassScatter,newMap,plantForest,post1} from './common.js';
import {FRONT_LOG,buildHouse} from './buildings.js';
import {GLOW,fallTex,mistTex} from './hd2d.js';
import {fireflies,glowPoints} from '../systems/nightfx.js';
import {HOLIDAY,inWin,weekday} from '../systems/schedule.js';
import {HS,INV} from '../systems/player.js';
import {AudioSys} from '../systems/audio.js';
import {say} from '../ui/dialog.js';
import {hud,toast} from '../ui/hud.js';
import {goMap} from './index.js';
import {hero} from '../core/hero.js';

export const POOLS=[{x:-2.6,z:-5.4,rx:5.2,rz:3},{x:7.4,z:-7.2,rx:2.4,rz:1.8}];
const pd=(x,z)=>Math.min(...POOLS.map(p=>Math.hypot((x-p.x)/p.rx,(z-p.z)/p.rz)));
const inPool=(x,z)=>pd(x,z)<1;
const poolD=(x,z)=>Math.min(...POOLS.map(p=>Math.max(0,Math.hypot((x-p.x)/p.rx,(z-p.z)/p.rz)-1)*Math.min(p.rx,p.rz)));
const EDGE=-11.4,WALLZ=1.3;   // cliff edge (north) and the bamboo wall / lodge line that closes the bath terrace
/* a folded towel on the head (drawn over any 32×50 character frame) */
export function towelize(c){const o=cv(c.width,c.height),g=o.getContext('2d');g.drawImage(c,0,0);g.fillStyle='#f8f6ee';g.beginPath();g.ellipse(16,6,7.5,3.2,0,0,7);g.fill();
  g.fillStyle='#ffffff';g.fillRect(11,3,9,2);g.fillStyle='#d8d4c8';g.fillRect(9,7,14,1);g.fillRect(14,4,1,3);return outline(o,'#1d1626');}
/* bathing: no clothes, a towel wrapped around the body (women from the chest, men from the waist) + the towel on the head */
export const bathK=K=>Object.assign({},K,{T:K.S,T2:K.S2,T3:K.S,C:K.S,C2:K.S2,C3:K.S,noCape:1,apron:null,P:K.S,P2:K.S2,B:K.S2,B2:K.S2,BELT:K.S2,cape:null});
export function wrap(c,female){const o=cv(c.width,c.height),g=o.getContext('2d');g.drawImage(c,0,0);const im=g.getImageData(0,0,o.width,o.height),d=im.data,W=o.width;
  const y0=female?23:31,y1=female?38:38;const out=[29,22,38];   // outline colour (#1d1626)
  for(let y=y0;y<=y1;y++){let a=-1,b=-1;for(let x=9;x<=23;x++){const i=(y*W+x)*4;if(d[i+3]>100){if(a<0)a=x;b=x;}}if(a<0)continue;
    for(let x=a;x<=b;x++){const i=(y*W+x)*4;if(d[i]===out[0]&&d[i+1]===out[1]&&d[i+2]===out[2])continue;const edge=x===a||x===b,fold=(x+y)%5===0||y===y0,shade=x>b-3;
      const col=y===y0?[200,196,184]:edge?[214,210,198]:fold?[226,222,212]:shade?[232,228,218]:[248,246,238];d[i]=col[0];d[i+1]=col[1];d[i+2]=col[2];d[i+3]=255;}}
  g.putImageData(im,0,0);return o;}
export const bathFrame=(c,female)=>towelize(wrap(c,female));
export const towelSet=(S,female)=>{const T={};for(const d of Object.keys(S))T[d]={idle:S[d].idle.map(c=>bathFrame(c,female)),walk:S[d].walk.map(c=>bathFrame(c,female))};return T;};
/* the hero in a towel on the bath terrace */
let keep=null;
export function towelOn(){if(keep||!hero)return;keep=hero.frames;const {S,female}=heroBathSet(),T={};for(const d of ['down','up','left','right'])T[d]={idle:S[d].idle.map(c=>TX(bathFrame(c,female),null,null,{nomip:1})),walk:S[d].walk.map(c=>TX(bathFrame(c,female),null,null,{nomip:1}))};hero.frames=T;}
export function towelOff(){if(!keep)return;hero.frames=keep;keep=null;}
NPCK.grandpa=NPCK.grandpa||K({S:'#e8c09a',S2:'#c49a74',H:'#e8e4dc',H2:'#b8b4ac',H3:'#ffffff',T:'#5a7a9a',T2:'#3e5a76',T3:'#7a9aba',noCape:1,beard:1,BC:'#f0ece4',BC2:'#c8c4bc',P:'#4a4a54',P2:'#34343c'});
NPCK.grandma=NPCK.grandma||K({S:'#ecc8a4',S2:'#c8a07c',H:'#d8d4cc',H2:'#a8a49c',H3:'#f4f0e8',T:'#a84a5a',T2:'#7a3040',T3:'#c86a7a',noCape:1,apron:'#f0e8d8',P:'#6a4a5a',P2:'#4e3442'});
/* pay at the lodge's back door, change, walk out to the pools */
export function goBath(){if(!inWin(7,20)){say('Grandma Mae',['The baths are closed for the night, dear. We open again at seven.']);return;}if(INV.bathPaid!==GS.day){if(INV.gold<30){say('Grandma Mae',['Thirty gold for the baths, dear. Come back when you have it.']);return;}INV.gold-=30;INV.bathPaid=GS.day;AudioSys.sfx('coin');hud();}
  towelOn();goMap('onsen',[0,6.6],'up');}
/* far scenery: pixel ridge silhouettes */
function ridge(seed,col,hi,base,amp,snow){const W=256,H=64,c=cv(W,H),g=c.getContext('2d'),R=RP(g);
  for(let x=0;x<W;x++){let y=base;let a=.5,f=.02,t=0;for(let o=0;o<4;o++){t+=a*(Math.sin(x*f*6.283+seed*o*1.7)*.5+.5);a*=.5;f*=2.1;}y=Math.round(base-t*amp);
    R(x,y,1,H-y,col);R(x,y,1,1,hi);if(snow&&t>.62){const s=Math.round((t-.62)*24);R(x,y,1,s,'#eef2f8');}}return c;}

/* front yard: the path from the pass, the lodge, Grandpa Hal, wild plants */
export async function buildHotspring(){
  const Mp=newMap('hotspring',{bounds:[-19.5,19.5,-1.2,11.4],cam:[-9,9,0,6],edgeZ:-40,zone:['Northern Mountains','Greywind Hot Spring']});
  Mp.gh=()=>0;Mp.waterD=()=>9;GS.M=Mp;GS.ROOT=Mp.group;scene.add(Mp.group);
  const P={paths:[{p:[[-30,6.4],[-12,6.4],[-4,7.6],[0,7.6]],w:.9}],plazas:[{x:0,z:8.2,r:2.2,cob:1.6}],tint:()=>-.2};
  setLoad('Climbing to the hot spring…',.2);await tick();
  const G={x:-40,z:-30,w:80,h:60,ppu:12};groundPiece(G,STD(TX(paintGround(G,P))),G.x,G.x+G.w,G.z,G.z+G.h,0);
  tile(-140,G.x,-140,140,0);tile(G.x+G.w,140,-140,140,0);tile(G.x,G.x+G.w,G.z+G.h,140,0);tile(G.x,G.x+G.w,-140,G.z,0);
  buildHouse(Mp,{in:'lodge',x:0,z:3.9,w:10,d:5,h:3.8,rh:2.6,ridge:'x',roof:'slate',front:FRONT_LOG({lowerH:2.2,mid:2.25,posts:[0,2.5,5,7.5,10],wins:[{u:1.6,y:.8,w:1.2,h:.9,warm:1},{u:8.4,y:.8,w:1.2,h:.9,warm:1},{u:2.5,y:2.9,w:.9,h:.7,box:1},{u:7.5,y:2.9,w:.9,h:.7,box:1}],doors:[{u:5,w:1.4,h:2,col:'#6a3a22'}]}),side:FRONT_LOG({lowerH:2.2,mid:2.25,posts:[0,2.5,5]}),gable:{win:1},chim:[3.2,-.8]},91);
  // steam rising over the roof from the baths behind
  {const N=26,pos=new Float32Array(N*3),B=[];for(let i=0;i<N;i++)B.push([(Math.random()-.5)*12,-1-Math.random()*4,Math.random()*3,.4+Math.random()*.5]);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
    const st=new THREE.Points(g,new THREE.PointsMaterial({map:GLOW(),size:3,color:'#f4fbff',transparent:true,opacity:.25,depthWrite:false}));st.frustumCulled=false;Mp.group.add(st);
    Mp.steam=t=>{for(let i=0;i<N;i++){const b=B[i],k=((t*.2*b[3]+b[2])%1);pos[i*3]=b[0]+Math.sin(t*.5+i)*.5;pos[i*3+1]=3+k*5;pos[i*3+2]=b[1];}g.attributes.position.needsUpdate=true;};}
  {const bam=COL('#8aa84a'),bam2=COL('#6a8a3a');for(const s of [-1,1])for(let x=5.2;x<=19.6;x+=.32){const h=2.1+hsh(x*10|0,s+3,3)*.4,m=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,h,6),(Math.round(x*10))%2?bam:bam2);m.position.set(s*x,h/2,1.3);m.castShadow=true;add(m);}
    Mp.coll.push({x0:-19.6,x1:-5,z0:1,z1:1.6},{x0:5,x1:19.6,z0:1,z1:1.6});}
  const toro=(x,z)=>{box(.5,.18,.5,MAT_STONE,x,.09,z);box(.22,.8,.22,MAT_STONE,x,.58,z);box(.56,.42,.56,COL('#8a857a'),x,1.18,z);box(.3,.24,.3,new THREE.MeshBasicMaterial({color:new THREE.Color(2,1.5,.7)}),x,1.18,z+.15,{nocast:1});const r=new THREE.Mesh(new THREE.ConeGeometry(.55,.4,4),MAT_STONE);r.rotation.y=Math.PI/4;r.position.set(x,1.6,z);add(r);Mp.coll.push({cx:x,cz:z,r:.35});return[x,1.2,z];};
  const lampPos=[toro(-4,8.6),toro(4,8.6),toro(-12,5)];
  post1(signpostSpr('Greywind Pass','← West'),-17,7.8);Mp.coll.push({cx:-17,cz:7.8,r:.25});
  const npc=(k,x,z,o)=>{const c=mkChar(charSet(NPCK[k]),x,z,Object.assign({kind:k},o));if(o.face)c.dir=o.face;Mp.npcs.push(c);return c;};
  npc('grandpa',2.6,9.4,{wander:1.2,name:'Grandpa Hal',lines:['Welcome, welcome! The spring’s been bubbling up here since before the village had a name.','The baths are behind the lodge, right on the cliff. Mae will give you a towel inside.','Mae and I came up for one bath forty years ago. We never left.'],when:()=>inWin(7,20)});
  setLoad('Planting maples and pines…',.6);await tick();
  const R=mulberry(808),free=(x,z,r)=>freeAt(x,z,r)&&pathInfo(P,x,z).d>r*.6;
  const pines=[[],[],[]];for(let i=0;i<120;i++){const x=-40+R()*80,z=-30+R()*44;if(Math.abs(x)<17&&z>-6)continue;if(z>11&&Math.abs(x)<26)continue;if(!free(x,z,1))continue;pines[i%3].push({x,z,y:0,s:.85+R()*.5,flip:R()<.5});}
  for(const p of pines.flat())if(Math.abs(p.x)<22&&p.z<14)Mp.coll.push({cx:p.x,cz:p.z,r:.45});plantForest(Mp,pines,p=>Math.abs(p.x)<24&&p.z<16);
  const maples=[];for(const [x,z] of [[-9,3],[9.6,3.4],[-14.6,9.6],[14,9]])if(freeAt(x,z,1)){maples.push({x,z,s:.8});Mp.coll.push({cx:x,cz:z,r:.45});Mp.trees.push([x,z]);}sprites(oakTex(17),5.6,6.35,maples,{cast:1,sway:.18});
  const bushes=[[],[]];for(let i=0;i<50;i++){const x=-19+R()*38,z=2+R()*10;if(!free(x,z,.6))continue;bushes[i%2].push({x,z,s:.6+R()*.5,flip:R()<.5});}Mp.shadeP=bushes.flat().map(b=>[b.x,b.z]);bushes.forEach((B,k)=>sprites(bushTex(3+k),1.6,1.05,B,{sway:.04}));
  grassScatter(Mp,-22,22,1.8,12,1100,(x,z)=>pathInfo(P,x,z).d<.15,R);
  Mp.lampPos=lampPos;glowPoints(Mp);fireflies(Mp,16,-18,18,2,10);
  Mp.anim=(dt,T)=>{Mp.steam(T);};
  Mp.exit=()=>hero.x<-19?['mountain',[32.6,4],'left']:null;
  return Mp;}

/* the bath terrace behind the lodge, on the cliff edge, with the view over the valley (camera tilted low) */
export async function buildOnsen(){
  const Mp=newMap('onsen',{bounds:[-13.4,13.4,EDGE+.5,7.6],cam:[-6,6,-6,4],edgeZ:-300,pitch:14,zone:['Greywind Hot Spring','The Bath Terrace'],waterY:.04,tilt:.35});
  Mp.gh=(x,z)=>{const d=pd(x,z);return d<1?-.58*Math.min(1,(1-d)*3.2):0;};   /* shoulder-deep: the towel wrap stays visible */
  Mp.waterD=(x,z)=>poolD(x,z);
  GS.M=Mp;GS.ROOT=Mp.group;scene.add(Mp.group);
  const P={paths:[{p:[[0,8],[-1.6,-1.6]],w:.6},{p:[[1.2,6],[6,-3.6]],w:.5}],plazas:[],tint:()=>-.2,shade:(x,z)=>{const d=poolD(x,z);return(d<.7?.72+.28*d/.7:1)*(z<EDGE+.8?.75+.25*(z-EDGE)/.8:1);}};
  setLoad('Stepping out to the baths…',.25);await tick();
  const G={x:-40,z:EDGE,w:80,h:40,ppu:12};groundPiece(G,STD(TX(paintGround(G,P))),G.x,G.x+G.w,G.z,G.z+G.h,0);
  tile(-140,G.x,EDGE,140,0);tile(G.x+G.w,140,EDGE,140,0);tile(G.x,G.x+G.w,G.z+G.h,140,0);
  // the cliff: a rock face dropping into the misty valley, a rough lip and a railing
  const rf=STD(TX(rockFaceTex(),30,3));box(220,40,1,rf,0,-20,EDGE-.5);
  for(let i=0;i<60;i++){const x=-60+i*2,s=.4+hsh(i,2,9)*.7,m=new THREE.Mesh(new THREE.DodecahedronGeometry(1,0),STD(TX(rockFaceTex(),1,1)));m.position.set(x,s*.2,EDGE+.1);m.scale.set(s*1.3,s*.5,s*.7);m.rotation.y=i;add(m);}
  for(let x=-13.6;x<=13.6;x+=1.7)box(.12,.9,.12,MAT_DARKW,x,.45,EDGE+.55);for(const y of [.45,.85])box(27.4,.07,.07,MAT_DARKW,0,y,EDGE+.55);Mp.coll.push({x0:-14,x1:14,z0:EDGE,z1:EDGE+.7});
  // far away: the valley mist and three ridge lines (parallax by real depth), unaffected by fog
  const far=(c,w,h,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:TX(c,null,null,{nomip:1}),transparent:true,alphaTest:.5,fog:false}));m.position.set(x,y,z);Mp.group.add(m);return m;};
  // looking down from the mountain top: a dark valley floor far below, mist in the valley, low ridges near, snowy peaks far away
  {const v=new THREE.Mesh(new THREE.PlaneGeometry(900,500).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#2e4848',fog:false}));v.position.set(0,-34,-220);Mp.group.add(v);}
  const R3=far(ridge(3,'#a8b4d4','#d8e2f4',62,52,1),900,110,0,-6,-300),R2=far(ridge(7,'#5e7098','#7e90b8',60,34,0),560,64,30,-26,-175),R1=far(ridge(11,'#2e4a50','#46666a',60,26,0),360,44,-20,-34,-85);
  // the sky: a gradient that follows the hour, stars at night, and two cloud layers drifting at different speeds
  const SKY={uTop:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uStar:{value:0},uT:{value:0}};
  {const m=new THREE.Mesh(new THREE.PlaneGeometry(1600,520),new THREE.ShaderMaterial({uniforms:SKY,fog:false,depthWrite:false,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 uTop,uHor;uniform float uStar,uT;varying vec2 vUv;void main(){float k=smoothstep(.18,.85,vUv.y);vec3 c=mix(uHor,uTop,k);vec2 g=floor(vUv*vec2(420.,140.));float h=fract(sin(dot(g,vec2(12.9898,78.233)))*43758.5453);c+=step(.996,h)*uStar*smoothstep(.3,.7,vUv.y)*(.6+.4*sin(uT*2.+h*50.));gl_FragColor=vec4(c,1.);}'}));
    m.position.set(0,90,-340);m.renderOrder=-2;Mp.group.add(m);}
  const cloudC=(seed,n)=>{const c=cv(256,64),g=c.getContext('2d'),R=RP(g);for(let i=0;i<n;i++){const cx=hsh(i,1,seed)*256,cy=14+hsh(i,2,seed)*36,w=18+hsh(i,3,seed)*40;for(let k=0;k<5;k++){const bx=cx+(k-2)*w*.22,bw=w*(.5+hsh(i,k,seed+1)*.4),bh=6+hsh(k,i,seed+2)*8;R(bx-bw/2,cy-bh,bw,bh,'#ffffff');R(bx-bw/2,cy-1,bw,2,'#dde6f2');}}return c;};
  const clouds=[[cloudC(21,9),520,70,-6,40,-280,.004],[cloudC(33,7),360,46,10,26,-200,.009]].map(([c,w,h,x,y,z,sp])=>{const t=TX(c,1,1,{nomip:1});t.wrapS=THREE.RepeatWrapping;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,transparent:true,alphaTest:.4,fog:false,depthWrite:false}));m.position.set(x,y,z);m.renderOrder=-1;Mp.group.add(m);return{t,m,sp};});
  const KEYS=[[0,'#0a1030','#1a2450',.12,1],[5,'#1a2050','#c87a8a',.4,.5],[6.5,'#4a78c8','#f0b890',.75,.1],[9,'#3a7ae0','#bfe0fa',1,0],[16,'#3a7ae0','#cfe6f8',1,0],[18,'#4a6ab8','#f8d080',.85,0],[19.3,'#3a3a80','#f08a50',.55,.2],[20.5,'#141c48','#3a3a6a',.2,.8],[24,'#0a1030','#1a2450',.12,1]].map(([h,t,b,l,s])=>({h,t:new THREE.Color(t),b:new THREE.Color(b),l,s}));
  const tint=new THREE.Color(),c1=new THREE.Color(),c2=new THREE.Color();
  Mp.sky=T=>{const h=GS.tmin/60%24;let i=0;while(i<KEYS.length-2&&h>KEYS[i+1].h)i++;const A=KEYS[i],B=KEYS[i+1],k=Math.max(0,Math.min(1,(h-A.h)/(B.h-A.h)));
    SKY.uTop.value.copy(c1.copy(A.t).lerp(B.t,k));SKY.uHor.value.copy(c2.copy(A.b).lerp(B.b,k));SKY.uStar.value=A.s+(B.s-A.s)*k;SKY.uT.value=T;const L=A.l+(B.l-A.l)*k;
    tint.copy(c2).lerp(new THREE.Color(1,1,1),.55).multiplyScalar(.35+.65*L);for(const r of [R3,R2,R1])r.material.color.copy(tint);
    for(const c of clouds){c.t.offset.x=T*c.sp;c.m.material.color.copy(c2).lerp(new THREE.Color(1,1,1),.5).multiplyScalar(.3+.75*L);}
    for(const m of mists)m.material.color.copy(c2).lerp(new THREE.Color(1,1,1),.6).multiplyScalar(.35+.65*L);};
  const mt=TX(mistTex(),3,1,{smooth:1}),mists=[];for(const [z,y,op] of [[-55,-24,.55],[-125,-18,.5],[-230,-12,.45]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(400,90).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:mt,color:'#f0f4fa',transparent:true,opacity:op,depthWrite:false,fog:false}));m.position.set(0,y,z);m.renderOrder=3;Mp.group.add(m);mists.push(m);}
  // the pools, rocks, a waterfall from the boulders, steam
  const W=TX(waterTex(),2,2),rock=STD(TX(stoneTile(71,['#4a4844','#5e5b54','#747066','#8a857a','#a29c8e']),1,1));
  for(const p of POOLS){const w=new THREE.Mesh(new THREE.CircleGeometry(1,36),STD(W,{color:new THREE.Color('#9ae8e0'),transparent:true,opacity:.88,emissive:new THREE.Color('#2a6a6a'),emissiveIntensity:.55,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));
    w.rotation.x=-Math.PI/2;w.scale.set(p.rx,p.rz,1);w.position.set(p.x,.04,p.z);w.renderOrder=2;add(w,false);
    const n=Math.round((p.rx+p.rz)*4);for(let i=0;i<n;i++){const a=i/n*6.283,s=.4+hsh(i,p.x|0,7)*.45;if(p===POOLS[0]&&Math.abs(a-1.7)<.35)continue;const m=new THREE.Mesh(new THREE.DodecahedronGeometry(1,0),rock);m.position.set(p.x+Math.cos(a)*(p.rx+.15),.04,p.z+Math.sin(a)*(p.rz+.15));m.scale.set(s*1.2,s*.5,s);m.rotation.y=a*3;add(m);}}
  {const fx=10.8,fz=-9.6;for(let i=0;i<7;i++){const s=.8+hsh(i,4,4)*.8,m=new THREE.Mesh(new THREE.DodecahedronGeometry(1,0),rock);m.position.set(fx-1.6+i*.55,s*.8,fz-.5-hsh(i,6,2)*.4);m.scale.set(s,s*1.5,s*.9);add(m);}
    const ft=TX(fallTex(),1,2),f=new THREE.Mesh(new THREE.PlaneGeometry(.8,2),new THREE.MeshBasicMaterial({map:ft,color:'#e8fcff',transparent:true,opacity:.9}));f.position.set(fx-.4,.95,fz);add(f,false);Mp.ft=ft;
    Mp.coll.push({x0:fx-2,x1:fx+2.4,z0:fz-1.4,z1:fz+.4});}
  {const N=70,pos=new Float32Array(N*3),B=[];for(let i=0;i<N;i++){const p=POOLS[i%4?0:1],a=Math.random()*6.283,r=Math.sqrt(Math.random())*.85;B.push([p.x+Math.cos(a)*r*p.rx,p.z+Math.sin(a)*r*p.rz,Math.random()*3,.4+Math.random()*.5]);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));const st=new THREE.Points(g,new THREE.PointsMaterial({map:GLOW(),size:2.2,color:'#f4fbff',transparent:true,opacity:.22,depthWrite:false}));st.frustumCulled=false;Mp.group.add(st);
    Mp.steam=t=>{for(let i=0;i<N;i++){const b=B[i],k=((t*.25*b[3]+b[2])%1);pos[i*3]=b[0]+Math.sin(t*.6+i)*.3*k;pos[i*3+1]=k*2.4;pos[i*3+2]=b[1]-k*.4;}g.attributes.position.needsUpdate=true;};}
  // bamboo walls on the sides, a deck by the lodge's back door, stone lanterns, a bench, maples
  {const bam=COL('#8aa84a'),bam2=COL('#6a8a3a');for(const s of [-1,1]){for(let z=EDGE+.6;z<=8;z+=.32){const h=2.1+hsh(z*10|0,s+7,3)*.4,m=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,h,6),(Math.round(z*10))%2?bam:bam2);m.position.set(s*14,h/2,z);m.castShadow=true;add(m);}Mp.coll.push({x0:s*14-.25,x1:s*14+.25,z0:EDGE,z1:8.4});}}
  {const deck=STD(TX(stoneTile(3,['#6a4426','#7e5432','#94683e','#a87a48','#bc8c54']),5,1));box(12,.1,1.6,deck,0,.05,7.4,{nocast:1});box(12,.25,.16,deck,0,.12,8.4,{nocast:1});for(const x of [-.8,.8])box(.1,2.2,.1,MAT_DARKW,x,1.1,8.3,{nocast:1});box(1.8,.1,.1,MAT_DARKW,0,2.2,8.3,{nocast:1});for(let i=0;i<3;i++)box(.5,.9,.04,COL(i===1?'#2a4a7a':'#3a5a8a'),-.52+i*.52,1.7,8.3,{nocast:1});}
  const toro=(x,z)=>{box(.5,.18,.5,MAT_STONE,x,.09,z);box(.22,.8,.22,MAT_STONE,x,.58,z);box(.56,.42,.56,COL('#8a857a'),x,1.18,z);box(.3,.24,.3,new THREE.MeshBasicMaterial({color:new THREE.Color(2,1.5,.7)}),x,1.18,z+.15,{nocast:1});const r=new THREE.Mesh(new THREE.ConeGeometry(.55,.4,4),MAT_STONE);r.rotation.y=Math.PI/4;r.position.set(x,1.6,z);add(r);Mp.coll.push({cx:x,cz:z,r:.35});return[x,1.2,z];};
  const lampPos=[toro(-8.8,-1.6),toro(4,-1.4),toro(12,-3.6),toro(-10.6,5.6),toro(10.6,5.6)];
  {const bench=STD(TX(stoneTile(3,['#6a4426','#7e5432','#94683e','#a87a48','#bc8c54']),2,1));box(3,.12,.6,bench,-9.6,.45,1.4);for(const x of [-10.8,-8.4])box(.12,.45,.5,MAT_DARKW,x,.22,1.4);Mp.coll.push({x0:-11.2,x1:-8,z0:1,z1:1.8});}
  sprites(oakTex(17),5.6,6.35,[{x:-12.2,z:-8.8,s:.8},{x:12.4,z:2.4,s:.75}],{cast:1,sway:.18});Mp.coll.push({cx:-12.2,cz:-8.8,r:.45},{cx:12.4,cz:2.4,r:.45});Mp.trees.push([-12.2,-8.8],[12.4,2.4]);
  const R=mulberry(909),bushes=[];for(let i=0;i<30;i++){const x=-13+R()*26,z=EDGE+1+R()*16;if(!freeAt(x,z,.6)||poolD(x,z)<1.2)continue;bushes.push({x,z,s:.6+R()*.4,flip:R()<.5});}sprites(bushTex(4),1.6,1.05,bushes,{sway:.04});
  grassScatter(Mp,-14,14,EDGE+.6,7,700,(x,z)=>poolD(x,z)<.5||z>6.6,R);
  Mp.inter.push({x:0,z:7.2,r:1.4,label:'Back inside the lodge (get dressed)',act:()=>{towelOff();goMap('in:lodge',[0,-1.6],'down');}});
  // bathers on their day off
  const soak=(k,x,z,name,vid,cond)=>{const c=mkChar(towelSet(charSet(bathK(NPCK[k])),k==='woman'||k==='washer'),x,z,{kind:k,wander:0,name,vid,lines:[],when:cond});c.dir='down';Mp.npcs.push(c);};
  soak('merchant',-4.6,-5.6,'Bram','bram',()=>weekday()===HOLIDAY.bram&&inWin(10,17));
  soak('woman',-1,-6.4,'Marta','marta',()=>weekday()===6&&inWin(10,16));soak('washer',.8,-5,'Elsa','elsa',()=>weekday()===6&&inWin(10,16));
  Mp.lampPos=lampPos;glowPoints(Mp);fireflies(Mp,24,-12,12,EDGE+1,6);
  // a soak (a few seconds chest-deep) restores you once a day
  let soakT=0;
  let closing=false;
  Mp.anim=(dt,T)=>{W.offset.x=T*.01;W.offset.y=Math.sin(T*.4)*.04;Mp.ft.offset.y=T*1.1;Mp.steam(T);mt.offset.x=T*.004;Mp.sky(T);
    if(GS.M===Mp&&!GS.busy&&!closing&&!inWin(7,20)){closing=true;toast('Grandma Mae: “Baths are closing for the night, dear!”');setTimeout(()=>{closing=false;if(GS.M===Mp){towelOff();goMap('in:lodge',[0,-1.6],'down');}},1600);}
    if(GS.M===Mp&&hero.y<-.4){soakT+=dt;if(soakT>4&&INV.bathDay!==GS.day){INV.bathDay=GS.day;HS.hp=HS.mhp;HS.mp=HS.mmp;GS.hunger=Math.min(100,GS.hunger+15);INV.buff={slow:1,def:2,until:GS.day*1440+GS.tmin+360};AudioSys.sfx('heal');toast('Aaah… HP and MP restored · Relaxed: DEF +2 and slow hunger for 6 hours');hud();}}else soakT=0;};
  Mp.exit=null;
  return Mp;}
