/* The Old Harbor, at the end of the road south from the village bridge. A curved beach, a long wooden pier running
   straight out to sea (south, toward the camera), the Gull’s Wing moored right beside it – tied up for years, since
   no ship dares the crossing while the Kraken rules the sea – and the house of old Captain Corwin, who lives here
   alone. During his Kraken tale a vast shadow passes under the water (story.js). */
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {K,NPCK,charSet,cv,mulberry} from '../art/chars.js';
import {RP,bushTex,hsh,oakTex,plankTile,signpostSpr,stoneTile,waterTex} from '../art/art.js';
import {setLoad,tick} from '../core/dom.js';
import {COL,STD,TX,scene} from '../core/renderer.js';
import {MAT_DARKW,MAT_STONE,MAT_WOOD,add,box,groundPiece,paintGround,pathInfo,tile} from '../core/geom.js';
import {mkChar,sprites} from '../core/sprites.js';
import {barrel,freeAt,grassScatter,newMap,plantForest,post1} from './common.js';
import {buildHouse} from './buildings.js';
import {glowPoints} from '../systems/nightfx.js';
import {inWin} from '../systems/schedule.js';
import {captainAct,updKrakenShadow} from '../systems/story.js';
import {say} from '../ui/dialog.js';
import {hero} from '../core/hero.js';
import {QUEST} from '../systems/player.js';

NPCK.captain=NPCK.captain||K({S:'#d8a882',S2:'#b48460',H:'#e4e0d8',H2:'#b4b0a8',H3:'#ffffff',T:'#2a3a5e',T2:'#1c2842',T3:'#465a82',C:'#2a3a5e',C2:'#1c2842',C3:'#465a82',beard:1,BC:'#ece8e0',BC2:'#bcb8b0',P:'#3a3a44',P2:'#2a2a32',BELT:'#6a4a2a'});

/* shoreline (land north of it, sea south), the pier and the ship */
export const SH=x=>2.4+.9*Math.sin(x*.21+.4)+.45*Math.sin(x*.55+1.3);
const PX=3.6,PW=2.2,PZ1=15.6,DY=.36,PZ0=SH(PX)-1.4;
const SX=7.35,SB=1.75,SZ0=4.6,SZ1=15.8,SC=(SZ0+SZ1)/2,SL=SZ1-SZ0;

function sandPaint(c,G){const g=c.getContext('2d'),W=c.width,H=c.height,im=g.getImageData(0,0,W,H),d=im.data;
  const SA=[[214,196,150],[224,208,162],[232,218,176],[200,182,138]],WET=[[168,150,112],[156,140,104],[178,160,120]];
  for(let py=0;py<H;py++){const z=G.z+py/G.ppu;for(let px=0;px<W;px++){const x=G.x+px/G.ppu,s=SH(x),e=z-(s-2.3)+(hsh(px>>2,py>>2,7)-.5)*.5;if(e<0)continue;const i=(py*W+px)*4,n=hsh(px,py,13);
      const col=z>s-.15?WET[(n*3)|0]:SA[(n*4)|0];const t=Math.min(1,e/.5);d[i]=d[i]*(1-t)+col[0]*t;d[i+1]=d[i+1]*(1-t)+col[1]*t;d[i+2]=d[i+2]*(1-t)+col[2]*t;
      if(n<.012&&z<s-.3){d[i]=246;d[i+1]=240;d[i+2]=226;}}}   /* little shells */
  g.putImageData(im,0,0);return c;}
function foamTex(){const c=cv(64,8),g=c.getContext('2d'),R=RP(g);for(let x=0;x<64;x++){const h=2+((hsh(x,1,3)*5)|0);R(x,0,1,h,'rgba(255,255,255,.95)');if(hsh(x,2,4)<.5)R(x,h,1,1,'rgba(220,240,250,.6)');}return c;}
function netTex(){const c=cv(32,24),g=c.getContext('2d'),R=RP(g);for(let y=0;y<24;y+=3)R(0,y,32,1,'#8a7a5a');for(let x=0;x<32;x+=3)R(x,0,1,24,'#7a6a4a');R(0,0,32,1,'#5a4a30');return c;}
function hullTex(){const c=cv(32,32),g=c.getContext('2d'),R=RP(g);for(let y=0;y<32;y+=4){R(0,y,32,4,y%8?'#5a3a22':'#4e321e');R(0,y,32,1,'#3a2414');for(let x=(y*5)%11;x<32;x+=11)R(x,y+1,1,3,'#3a2414');}
  R(0,2,32,3,'#c8a860');R(0,5,32,1,'#8a6a30');return c;}
function gullTex(){const c=cv(12,6),g=c.getContext('2d'),R=RP(g);R(0,1,2,1,'#3a3a40');R(2,2,3,1,'#f4f4f0');R(5,3,2,2,'#ffffff');R(7,2,3,1,'#f4f4f0');R(10,1,2,1,'#3a3a40');R(6,3,1,1,'#e8a030');return c;}
function shadowTex(){const S=128,c=cv(S,S),g=c.getContext('2d');g.fillStyle='#000';g.beginPath();g.ellipse(64,52,30,22,0,0,7);g.fill();
  for(let k=0;k<8;k++){const a=Math.PI*.15+k/7*Math.PI*.7;g.lineWidth=9-k%3*2;g.strokeStyle='#000';g.lineCap='round';g.beginPath();g.moveTo(64+Math.cos(a)*18,52+Math.sin(a)*14);
    g.bezierCurveTo(64+Math.cos(a)*40,60+Math.sin(a)*40,64+Math.cos(a+.6)*50,70+Math.sin(a)*50,64+Math.cos(a+.2)*60,64+Math.sin(a)*62);g.stroke();}
  const o=cv(S,S),og=o.getContext('2d');og.filter='blur(4px)';og.drawImage(c,0,0);return o;}

/* the Gull’s Wing: tapered hull, deck, bulwark, stern cabin, two masts with furled sails, rigging */
function buildShip(){const G=new THREE.Group(),B=SB,L=SL,HY0=-1.1,HH=2.3,top=HY0+HH;
  const outline=(b,l,inset)=>{const s=new THREE.Shape(),hb=b-inset,hl=l/2-inset;s.moveTo(-hb,hl*-1);s.lineTo(hb,-hl);s.lineTo(hb,hl-3.4);s.quadraticCurveTo(hb,hl-.6,0,hl+.2);s.quadraticCurveTo(-hb,hl-.6,-hb,hl-3.4);return s;};
  /* shapes are drawn in (x, z) and stood up: shape y → world −z after rotateX(−π/2), extrusion → world +y */
  const flip=s=>{const p=s.getPoints(24).map(v=>new THREE.Vector2(v.x,-v.y)).filter((v,i,A)=>i===0||v.distanceTo(A[i-1])>1e-4);if(p.length>2&&p[0].distanceTo(p[p.length-1])<1e-4)p.pop();return new THREE.Shape(p);};
  const hullG=new THREE.ExtrudeGeometry(flip(outline(B,L,0)),{depth:HH,bevelEnabled:false,curveSegments:24});hullG.rotateX(-Math.PI/2);hullG.translate(0,HY0,0);
  {const p=hullG.attributes.position;for(let i=0;i<p.count;i++){const t=Math.min(1,Math.max(0,(p.getY(i)-HY0)/HH)),k=.42+.58*Math.pow(t,.6);p.setX(i,p.getX(i)*k);if(p.getZ(i)>L/2-3)p.setZ(i,p.getZ(i)-(1-t)*.9);}hullG.computeVertexNormals();}
  const ht=TX(hullTex(),.5,.5);const hull=new THREE.Mesh(hullG,STD(ht));hull.castShadow=true;hull.receiveShadow=true;G.add(hull);
  const deckT=TX(plankTile('#a8885a'),1,1);deckT.repeat.set(.6,.6);const deckG=new THREE.ShapeGeometry(flip(outline(B*.98,L,.05)),24);deckG.rotateX(-Math.PI/2);deckG.translate(0,top-.02,0);
  const deck=new THREE.Mesh(deckG,STD(deckT));deck.receiveShadow=true;G.add(deck);
  {const ring=flip(outline(B*1.0,L,0)),hole=flip(outline(B,L,.14));ring.holes.push(new THREE.Path(hole.getPoints(24)));const bg=new THREE.ExtrudeGeometry(ring,{depth:.42,bevelEnabled:false,curveSegments:24});bg.rotateX(-Math.PI/2);bg.translate(0,top,0);
    const bw=new THREE.Mesh(bg,COL('#4a2e1a'));bw.castShadow=true;G.add(bw);}
  const dk=COL('#3a2414'),sail=COL('#e6dcc4'),rope=new THREE.LineBasicMaterial({color:'#2a2018'});
  const bx=(w,h,d,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;G.add(o);return o;};
  /* stern cabin with a door and two windows, a lantern on the stern */
  const cz=-L/2+1.5;bx(2.5,1.3,2.2,COL('#6a4428'),0,top+.65,cz);bx(2.8,.14,2.5,dk,0,top+1.36,cz);bx(.7,1,.06,COL('#3a2a1c'),0,top+.5,cz+1.11);
  for(const s of [-1,1])bx(.4,.32,.06,new THREE.MeshBasicMaterial({color:'#ffcf7a'}),s*.85,top+.85,cz+1.11);
  bx(.22,.3,.22,new THREE.MeshBasicMaterial({color:new THREE.Color(2,1.4,.6)}),0,top+1.7,-L/2+.15);
  /* masts, yards and furled sails */
  const tops=[];for(const [mz,mh] of [[.6,7.6],[3.6,6.4]]){const m=new THREE.Mesh(new THREE.CylinderGeometry(.1,.15,mh,8),COL('#5a3a20'));m.position.set(0,top+mh/2,mz);m.castShadow=true;G.add(m);
    for(const [y,w] of [[mh*.55,3.4],[mh*.85,2.4]]){const yd=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,w,6),dk);yd.rotation.z=Math.PI/2;yd.position.set(0,top+y,mz);G.add(yd);
      const sl=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,w*.92,8),sail);sl.rotation.z=Math.PI/2;sl.position.set(0,top+y-.2,mz);sl.castShadow=true;G.add(sl);}
    tops.push(new THREE.Vector3(0,top+mh,mz));}
  const bs=new THREE.Mesh(new THREE.CylinderGeometry(.06,.09,3,6),COL('#5a3a20'));bs.rotation.x=Math.PI/2-.35;bs.position.set(0,top+.6,L/2+.9);G.add(bs);
  const lines=[tops[0],new THREE.Vector3(0,top+.3,-L/2+.2),tops[0],tops[1],tops[1],new THREE.Vector3(0,top+1.1,L/2+2.2)];
  for(const s of [-1,1])for(const t of tops)lines.push(t,new THREE.Vector3(s*B*.95,top+.35,t.z-.4));
  G.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lines),rope));
  for(const z of [-2,1,4])bx(.5,.5,.5,COL('#8a6a3a'),.5,top+.25,z);
  G.position.set(SX,0,SC);return G;}

export async function buildHarbor(){
  const Mp=newMap('harbor',{fishSpot:'sea',waterY:.04,bounds:[-21,21,-12,16.2],cam:[-11,11,-5,10.5],edgeZ:-60,zone:['Willowmere Village','The Old Harbor']});
  Mp.gh=(x,z)=>{if(x>PX-PW/2&&x<PX+PW/2&&z>PZ0&&z<PZ1)return DY;return z<SH(x)+.15?0:-9;};
  Mp.waterD=(x,z)=>Math.max(0,SH(x)-z);GS.M=Mp;GS.ROOT=Mp.group;scene.add(Mp.group);
  const P={paths:[{p:[[0,-40],[0,-12.5],[.4,-6],[1.8,-2],[PX,PZ0+.2]],w:1},{p:[[.5,-4.6],[-4,-2.8],[-10.1,-1.4]],w:.7}],plazas:[],tint:()=>-.1};
  setLoad('Walking down to the sea…',.2);await tick();
  const G={x:-46,z:-40,w:92,h:48,ppu:12};groundPiece(G,STD(TX(sandPaint(paintGround(G,P),G))),G.x,G.x+G.w,G.z,G.z+G.h,0);
  tile(-140,G.x,-140,8,0);tile(G.x+G.w,140,-140,8,0);tile(G.x,G.x+G.w,-140,G.z,0);
  /* the sea: a dark floor, then the water surface cut along the shore, with foam on the beach */
  {const fl=new THREE.Mesh(new THREE.PlaneGeometry(400,240),COL('#123a4c'));fl.rotation.x=-Math.PI/2;fl.position.set(0,-.9,120);add(fl,false);
    const sh=new THREE.Shape();sh.moveTo(-200,-(SH(-200)));for(let x=-199;x<=200;x+=1)sh.lineTo(x,-SH(x));sh.lineTo(200,-240);sh.lineTo(-200,-240);
    const wg=new THREE.ShapeGeometry(sh,1);wg.rotateX(-Math.PI/2);wg.translate(0,.04,0);const wt=TX(waterTex(),1,1);wt.repeat.set(.25,.25);
    const wm=new THREE.Mesh(wg,STD(wt,{transparent:true,opacity:.84,emissive:new THREE.Color('#0a2838'),emissiveIntensity:.45,depthWrite:false}));wm.renderOrder=2;add(wm,false);
    const N=240,pos=[],uv=[],idx=[];for(let i=0;i<=N;i++){const x=-60+i*.5,s=SH(x);pos.push(x,.07,s-.08,x,.07,s+.4);uv.push(i/8,0,i/8,1);if(i<N){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}
    const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));fg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));fg.setIndex(idx);
    const ft=TX(foamTex(),1,1);const foam=new THREE.Mesh(fg,new THREE.MeshBasicMaterial({map:ft,transparent:true,opacity:.6,depthWrite:false}));foam.renderOrder=3;add(foam,false);
    Mp.sea={wt,foam,ft};}
  setLoad('Mending the old pier…',.4);await tick();
  /* the pier: planks across, posts down into the water, a rail of bollards on the ship side, two lamps */
  const lampPos=[];
  {const L=PZ1-PZ0,pt=TX(plankTile('#9a7a52'),1,1);pt.rotation=Math.PI/2;pt.repeat.set(L/2,PW/2);box(PW,.12,L,STD(pt),PX,DY-.06,(PZ0+PZ1)/2,{nocast:0});
    for(const s of [-1,1])box(.14,.2,L,MAT_DARKW,PX+s*(PW/2-.05),DY-.18,(PZ0+PZ1)/2);
    const postG=new THREE.CylinderGeometry(.12,.12,2.2,8);for(let z=PZ0+.4;z<PZ1;z+=1.8)for(const s of [-1,1]){const p=new THREE.Mesh(postG,MAT_DARKW);p.position.set(PX+s*(PW/2-.1),DY-1.1,z);add(p);}
    for(const z of [SZ0+1.5,SZ1-1.6,(SZ0+SZ1)/2]){box(.24,.42,.24,MAT_DARKW,PX+PW/2-.2,DY+.21,z);Mp.coll.push({cx:PX+PW/2-.2,cz:z,r:.18});}
    for(const z of [PZ0+3,PZ1-2.2]){const x=PX-PW/2+.2;box(.12,2.2,.12,MAT_DARKW,x,DY+1.1,z);box(.4,.1,.12,MAT_DARKW,x+.15,DY+2.15,z);box(.24,.3,.24,new THREE.MeshBasicMaterial({color:new THREE.Color(2,1.5,.7)}),x+.32,DY+1.95,z,{nocast:1});lampPos.push([x+.32,DY+1.9,z]);Mp.coll.push({cx:x,cz:z,r:.14});}
    Mp.coll.push({x0:PX-PW/2-.4,x1:PX-PW/2,z0:PZ0+.3,z1:PZ1},{x0:PX+PW/2,x1:PX+PW/2+.4,z0:PZ0+.3,z1:PZ1},{x0:PX-PW/2,x1:PX+PW/2,z0:PZ1,z1:PZ1+.4});
    barrel(Mp,PX-.6,PZ0+.9,DY);box(.6,.6,.6,GS.CRATE_M,PX+.55,DY+.3,PZ0+1.1);Mp.coll.push({cx:PX+.55,cz:PZ0+1.1,r:.4});
    const coil=new THREE.Mesh(new THREE.TorusGeometry(.22,.07,6,14),COL('#c8b080'));coil.rotation.x=Math.PI/2;coil.position.set(PX+.6,DY+.08,PZ1-1);add(coil);}
  /* the ship and its mooring lines */
  const ship=buildShip();Mp.group.add(ship);Mp.coll.push({x0:SX-SB-.1,x1:SX+SB+.1,z0:SZ0-.2,z1:SZ1+.6});
  {const rope=new THREE.LineBasicMaterial({color:'#c8b080'}),pts=[];for(const z of [SZ0+1.5,SZ1-1.6])pts.push(new THREE.Vector3(PX+PW/2-.2,DY+.4,z),new THREE.Vector3(SX-SB*.95,1.5,z+(z<SC?-.6:.6)));Mp.group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),rope));}
  Mp.inter.push({x:PX+PW/2-.3,z:SC,r:1.6,label:'Look at the ship',act:()=>say('The Gull’s Wing',['A fine two-masted ship, her sails furled and grey with salt.','Barnacles crust her waterline. She hasn’t left this pier in years.'])});
  setLoad('Captain Corwin’s house…',.55);await tick();
  buildHouse(Mp,{in:'capt',x:-9,z:-3.9,w:4.6,d:3.6,h:3,rh:1.8,ridge:'x',roof:'slate',front:{lower:'logs',lowerH:3,posts:[0,4.6],wins:[{u:3.4,y:.9,w:.8,h:.75}],doors:[{u:1.2,w:.95,h:1.85,col:'#3a4a5e'}]},side:{lower:'logs',lowerH:3,posts:[0,3.6]},gable:{},chim:[1.2,-.5]},77);
  /* fishing gear: drying nets, an upturned rowboat, lobster pots, barrels */
  {const nt=TX(netTex(),1,1);for(const [x,z] of [[-5.6,-1.6],[-13.6,-.8]]){for(const s of [-1,1])box(.1,1.6,.1,MAT_DARKW,x+s*.9,.8,z);box(2,.08,.08,MAT_DARKW,x,1.6,z);
      const n=new THREE.Mesh(new THREE.PlaneGeometry(1.8,1.2),new THREE.MeshLambertMaterial({map:nt,transparent:true,alphaTest:.3,side:THREE.DoubleSide}));n.position.set(x,1,z);add(n);Mp.coll.push({x0:x-1,x1:x+1,z0:z-.15,z1:z+.15});}
    const bt=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,2.6,10,1,false,0,Math.PI),COL('#6a4a30'));bt.rotation.set(0,.3,Math.PI/2);bt.rotation.order='YZX';bt.position.set(-5.4,.02,SH(-5.4)-1.4);add(bt);Mp.coll.push({cx:-5.4,cz:SH(-5.4)-1.4,r:1});
    for(const [x,z] of [[-7.4,-1.2],[-6.8,-.6],[-12.4,-1.6]]){box(.5,.4,.5,COL('#8a6a3a'),x,.2,z);Mp.coll.push({cx:x,cz:z,r:.3});}
    barrel(Mp,-11.9,-2.6);barrel(Mp,-6.2,-3.2);}
  post1(signpostSpr('Willowmere','↑ North'),1.6,-10.2);Mp.coll.push({cx:1.6,cz:-10.2,r:.25});
  Mp.inter.push({x:1.6,z:-9.9,r:1.4,label:'Read sign',act:()=>say('Signpost',['North: Willowmere Village.','South: the Old Harbor. The ferry to the mainland is suspended until further notice.'])});
  /* the captain: on the pier end by day, looking out to sea; at home at night */
  const cap=mkChar(charSet(NPCK.captain),PX-.3,PZ1-1.3,{kind:'captain',vid:'captain',name:'Captain Corwin',lines:[],face:'down',hours:[6,19],when:()=>!!QUEST.sawVillage,act(){captainAct(this);}});cap.dir='down';Mp.npcs.push(cap);
  setLoad('Pines along the coast…',.7);await tick();
  const R=mulberry(4242),free=(x,z,r)=>freeAt(x,z,r)&&pathInfo(P,x,z).d>r*.6&&z<SH(x)-3;
  const pines=[[],[],[]];for(let i=0;i<110;i++){const x=-44+R()*88,z=-40+R()*36;if(Math.abs(x)<16&&z>-9)continue;if(!free(x,z,1))continue;pines[i%3].push({x,z,y:0,s:.85+R()*.5,flip:R()<.5});}
  for(const p of pines.flat())if(Math.abs(p.x)<24&&p.z>-14)Mp.coll.push({cx:p.x,cz:p.z,r:.45});plantForest(Mp,pines,p=>Math.abs(p.x)<24&&p.z>-16);
  const oaks=[];for(const [x,z] of [[-16,-7],[13,-6.4],[-3.6,-8.6]])if(freeAt(x,z,1)){oaks.push({x,z,s:.75});Mp.coll.push({cx:x,cz:z,r:.45});Mp.trees.push([x,z]);}sprites(oakTex(23),5.6,6.35,oaks,{cast:1,sway:.18});
  const bushes=[[],[]];for(let i=0;i<40;i++){const x=-20+R()*40,z=-11+R()*10;if(!free(x,z,.6))continue;bushes[i%2].push({x,z,s:.6+R()*.5,flip:R()<.5});}Mp.shadeP=bushes.flat().map(b=>[b.x,b.z]);bushes.forEach((B,k)=>sprites(bushTex(5+k),1.6,1.05,B,{sway:.04}));
  {const rk=STD(TX(stoneTile(57),1,1)),rg=new THREE.DodecahedronGeometry(.45,0);for(const [x,s] of [[-17,1.3],[-15.4,.8],[15.6,1.2],[17.4,.9],[-1.6,.6]]){const z=SH(x)-.2,m=new THREE.Mesh(rg,rk);m.position.set(x,.1,z);m.scale.set(s*1.4,s*.8,s);m.rotation.y=x;add(m);Mp.coll.push({cx:x,cz:z,r:.5*s});}}
  grassScatter(Mp,-24,24,-12,4,800,(x,z)=>pathInfo(P,x,z).d<.15||z>SH(x)-2.6,R);
  /* gulls wheeling over the water, and the vast shadow used by the Kraken tale */
  const gt=TX(gullTex(),null,null,{nomip:1}),gulls=[];for(let i=0;i<5;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:gt}));s.scale.set(.9,.45,1);Mp.group.add(s);gulls.push({s,r:3+i*1.3,c:[-4+i*3,5+i*1.6],h:4+i*.6,v:.25+i*.06,p:i*1.7});}
  {const m=new THREE.Mesh(new THREE.PlaneGeometry(16,16),new THREE.MeshBasicMaterial({map:TX(shadowTex(),1,1),transparent:true,opacity:0,depthWrite:false,color:'#04141c'}));m.rotation.x=-Math.PI/2;m.position.set(-18,.03,11);m.visible=false;m.renderOrder=1;Mp.group.add(m);Mp.kshadow={mesh:m,on:false,t:0};}
  Mp.lampPos=lampPos;glowPoints(Mp);
  Mp.anim=(dt,T)=>{const S=Mp.sea;S.wt.offset.x=T*.01;S.wt.offset.y=Math.sin(T*.4)*.05;S.ft.offset.x=T*.03;S.foam.material.opacity=.45+.25*Math.sin(T*1.3);
    ship.position.y=Math.sin(T*.8)*.05;ship.rotation.z=Math.sin(T*.6)*.012;ship.rotation.x=Math.sin(T*.5+1)*.006;
    for(const g of gulls){const a=T*g.v+g.p;g.s.position.set(g.c[0]+Math.cos(a)*g.r,g.h+Math.sin(T*1.3+g.p)*.3,g.c[1]+Math.sin(a)*g.r*.6);g.s.material.rotation=Math.sin(T*6+g.p)*.15;}
    updKrakenShadow(Mp,dt);};
  Mp.exit=()=>hero.z<-11.6?['village',[2.3,18.6],'up']:null;
  return Mp;}
