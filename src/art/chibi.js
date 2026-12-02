/* Aetherion chibi characters (from aetherion_chibi_pack/chibi.js, as an ES module).
   Varms (male farmer) and Mira (female farmer): base frames 32×50 (idle ×2, walk ×4, run ×8) and
   action frames 72×88 with the 32×50 character box at (FOX,FOY). opt.noLine draws the fishing rod without
   its painted line/bobber (the game draws a real line). */
import {cv,mirror,outline,paintChar} from './chars.js';
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
/* Aetherion chibi characters — built on Willowmere's paintChar (chars.js).
   Needs from chars.js: cv, paintChar, outline, mirror.
   Base frames 32×50 (idle ×2, walk ×4, run ×4). Action frames 72×88, character origin at (20,14).
   Hands are EMPTY in base frames; tools and weapons are drawn only inside action frames.
   Harvest and the last fishing frame hold nothing: the game draws the real item at the exported "hand" anchor. */
const FW=72,FH=88,FOX=20,FOY=14,OUT='#1d1626';
const FC={WD:'#7a5230',WD2:'#5a3a22',WD3:'#946a40',GR:'#6aa84a',GR2:'#8fc65e'};
const TIERS={stone:['#9a9a94','#6a6a66','#c4c4bc'],copper:['#c8824a','#8a5230','#eeb07a'],iron:['#aab0ba','#70767f','#d8dce2'],silver:['#d4dae4','#8e96a4','#ffffff'],gold:['#e8c24a','#a8842a','#fff0a0'],diamond:['#8fe6f0','#4aa8c0','#e6ffff']};
const CHIBI={};
/* ---------------- Varms: farmer, red bandana, leather apron, round shield on the back ---------------- */
CHIBI.varms={skirtY:41,K:{S:'#eebd92',S2:'#c98f68',H:'#6b4a2e',H2:'#4a321f',H3:'#8f6a44',T:'#e9dfc6',T2:'#bdb08e',T3:'#f7f1de',C:'#000',C2:'#000',C3:'#000',P:'#42587c',P2:'#2e3f5e',B:'#6b4526',B2:'#432a17',IR:'#3a2a20',BELT:'#4a3020',noCape:true,apron:'#a0633a'},
 over(g,R,dir,by,K){const RED=K.A1||'#cf4630',RED2=K.A2||'#96281f',RED3=K.A3||'#e8705a',AP='#a0633a',AP2='#7d4a26',AP3='#b97a4a',WD='#7a5230',WD2='#5a3a22',MT='#aab0ba',MT2='#70767f',MT3='#d8dce2',PO='#b89a6a',GR='#6aa84a',GR2='#8fc65e';
  if(dir==='down'){
    R(12,23+by,2,3,WD2);R(19,23+by,2,3,WD2);R(11,26+by,11,10,AP);R(11,36+by,11,5,AP);R(19,26+by,3,15,AP2);R(11,26+by,11,1,AP3);R(12,27+by,1,8,AP3);
    R(14,30+by,5,3,AP2);R(14,30+by,5,1,WD2);R(10,34+by,13,1,WD2);R(15,34+by,3,2,'#2e2018');R(11,40+by,2,1,AP2);R(16,40+by,2,1,AP2);
    R(8,33+by,4,4,PO);R(8,36+by,4,1,'#8f744c');R(8,32+by,4,1,GR);R(9,31+by,2,1,GR2);
    R(23,29+by,2,9,WD);R(25,30+by,1,7,MT);R(23,29+by,2,1,MT2);R(23,37+by,2,1,MT2);
    R(9,11+by,15,4,K.S);R(22,13+by,2,2,K.S2);R(8,11+by,2,5,K.H);R(23,11+by,2,5,K.H2);
    R(8,8+by,17,3,RED);R(9,8+by,8,1,RED3);R(20,8+by,5,3,RED2);R(8,10+by,17,1,RED2);R(25,9+by,2,2,RED);R(26,11+by,2,3,RED2);R(25,12+by,1,3,RED);
    R(11,14+by,3,1,K.H2);R(19,14+by,3,1,K.H2);R(13,21+by,7,1,'#d9a57e');
  }else if(dir==='up'){
    for(let i=0;i<8;i++){R(12+i,24+by+i,2,1,WD2);R(20-i,24+by+i,2,1,WD2);}R(10,33+by,13,1,WD2);
    const cx=16,cy=30+by;for(let y=-6;y<=6;y++)for(let x=-6;x<=6;x++){const d=Math.hypot(x+.5,y+.5);if(d>6.2)continue;R(cx+x,cy+y,1,1,d>5?MT2:(x+6)%3===0?WD2:(x>1?WD2:WD));}
    for(let y=-6;y<=6;y++)for(let x=-6;x<=6;x++){const d=Math.hypot(x+.5,y+.5);if(d<=6.2&&d>5&&x+y<-2)R(cx+x,cy+y,1,1,MT);}R(15,cy-1,3,3,MT);R(15,cy-1,1,1,MT3);
    R(8,8+by,17,3,RED);R(20,8+by,5,3,RED2);R(9,8+by,7,1,RED3);R(15,10+by,3,3,RED2);R(13,12+by,2,5,RED);R(18,12+by,2,4,RED2);
  }else{
    R(11,26+by,5,10,AP);R(11,36+by,5,5,AP);R(11,26+by,1,15,AP3);R(15,27+by,1,14,AP2);R(13,23+by,2,3,WD2);R(12,34+by,9,1,WD2);
    R(21,24+by,2,12,WD);R(23,25+by,1,10,MT);R(21,24+by,2,1,MT2);R(21,35+by,2,1,MT2);R(21,29+by,2,2,MT2);
    R(17,33+by,4,4,PO);R(17,32+by,4,1,GR);R(18,31+by,2,1,GR2);
    R(9,8+by,16,3,RED);R(9,8+by,7,1,RED3);R(19,8+by,6,3,RED2);R(25,9+by,2,2,RED);R(25,11+by,2,4,RED2);R(27,12+by,1,3,RED);
    R(10,14+by,3,1,K.H2);}}};
/* ---------------- Mira: farm girl, straw hat, auburn braid, teal jacket, satchel ---------------- */
CHIBI.mira={skirtY:36,longSleeve:true,K:{S:'#f3c9a4',S2:'#d19c78',H:'#b5562c',H2:'#8a3c1c',H3:'#d97a44',T:'#3f8f86',T2:'#2c6a66',T3:'#62b3a6',C:'#000',C2:'#000',C3:'#000',P:'#8c8a4c',P2:'#66663a',B:'#6b4526',B2:'#432a17',IR:'#3a5a9a',BELT:'#6b4526',noCape:true},
 over(g,R,dir,by,K){const ST=K.A1||'#e3c27a',ST2=K.A2||'#b8944e',ST3=K.A3||'#f3dc9c',BD='#8a5a34',LE='#6b4526',CR='#f1e7d2',CR2='#cfc2a6',BOW='#2f8f86',GR='#6aa84a',GR2='#8fc65e',H=K.H,H2=K.H2,H3=K.H3;
  const hat=(x0,w,bx,bw)=>{R(x0,1+by,w,6,ST);R(x0,1+by,w,1,ST3);R(x0+w-4,2+by,4,5,ST2);R(x0,6+by,w,1,BD);g.clearRect(x0,1+by,1,1);g.clearRect(x0+w-1,1+by,1,1);
    R(bx,7+by,bw,3,ST);R(bx,9+by,bw,1,ST2);R(bx+1,7+by,Math.floor(bw*.45),1,ST3);R(bx+bw-5,7+by,5,2,ST2);g.clearRect(bx,7+by,1,1);g.clearRect(bx+bw-1,7+by,1,1);g.clearRect(bx,9+by,1,1);g.clearRect(bx+bw-1,9+by,1,1);};
  const braid=(x,y0)=>{for(let k=0;k<4;k++){R(x,y0+by+k*4,3,3,k%2?H:H3);R(x,y0+by+k*4+3,3,1,H2);}R(x-1,y0+by+15,5,2,BOW);R(x,y0+by+17,3,2,H);R(x+1,y0+by+19,1,1,H2);};
  if(dir==='down'){
    R(13,23+by,7,5,CR);R(18,24+by,2,4,CR2);R(15,23+by,3,1,K.S);R(10,33+by,13,2,LE);R(15,33+by,3,2,'#d9b24a');
    for(let i=0;i<10;i++)R(21-i,23+by+i,2,1,LE);R(7,33+by,5,5,BD);R(7,33+by,5,2,LE);R(9,35+by,1,1,'#d9b24a');R(8,31+by,3,2,GR);R(9,30+by,1,1,GR2);
    R(22,12+by,3,3,H);braid(23,15);
    hat(10,13,4,25);
  }else if(dir==='up'){
    for(let i=0;i<10;i++)R(11+i,23+by+i,2,1,LE);R(21,33+by,5,5,BD);R(21,33+by,5,2,LE);R(10,33+by,11,2,LE);
    R(9,10+by,15,4,H);R(20,10+by,4,4,H2);braid(15,13);
    hat(10,13,4,25);
  }else{
    R(11,23+by,3,4,CR);R(12,33+by,9,2,LE);for(let i=0;i<9;i++)R(13+Math.round(i*.4),23+by+i,2,1,LE);R(14,33+by,5,5,BD);R(14,33+by,5,2,LE);R(15,31+by,3,2,GR);
    R(20,11+by,4,4,H2);braid(21,14);
    hat(11,12,4,25);}}};

function chibiBody(id,dir,walk,p){const CH=CHIBI[id],K=CH.K;
  const c=paintChar(dir,walk,p,K,true);
  const g=c.getContext('2d'),R=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h);},by=walk?((p&1)?-1:0):(p?1:0);
  if(dir==='left'){R(13,24+by,8,10,K.T);R(18,24+by,3,10,K.T2);}else{g.clearRect(4,23+by,6,13);g.clearRect(23,23+by,6,13);}
  CH.over(g,R,dir,by,K);return c;}
function cArm(g,K,x0,y0,x1,y1,dk,stub){x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1),m=stub?Math.min(n,stub):n;
  for(let i=0;i<=m;i++){const x=Math.round(x0+(x1-x0)*i/n),y=Math.round(y0+(y1-y0)*i/n),skin=!stub&&i>n*.5;g.fillStyle=skin?(dk?K.S2:K.S):(dk?K.T2:K.T);g.fillRect(x-1,y,3,2);}
  if(!stub){g.fillStyle=dk?K.S2:K.S;g.fillRect(x1-1,y1,3,2);}}
function cLine(g,x0,y0,x1,y1,col){x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);g.fillStyle=col;for(let i=0;i<=n;i++)g.fillRect(Math.round(x0+(x1-x0)*i/n),Math.round(y0+(y1-y0)*i/n),1,1);}

/* ---------------- base frames: idle, walk, run ---------------- */
function chibiFrame(id,dir,walk,p){const K=CHIBI[id].K,c=chibiBody(id,dir,walk,p),g=c.getContext('2d'),by=walk?((p&1)?-1:0):(p?1:0);
  if(dir==='left'){const a=walk?[2,0,-2,0][p]:0;cArm(g,K,16,25+by,16+a,32+by,false);}
  else{const s=walk?(p===0?1:p===2?-1:0):0,bk=dir==='up';cArm(g,K,7,25+by,7,32+by+s,bk);cArm(g,K,24,25+by,24,32+by-s,!bk);}
  return outline(c,OUT);}
function chibiRunOld(id,dir,p){const K=CHIBI[id].K,c=cv(32,50),g=c.getContext('2d'),R=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h);},bob=[1,2,1,0][p];
  if(dir==='left'){const b=chibiBody(id,'left',false,0);g.drawImage(b,0,0,32,41,-1,bob,32,41);
    const P=K.P,P2=K.P2,B=K.B,B2=K.B2;
    if(p===0){R(18,41,4,2,P2);R(20,42,4,2,P2);R(22,43,4,4,B2);R(12,41,4,3,P);R(10,43,4,3,P);R(7,46,7,3,B);}
    else if(p===1){R(17,42,4,3,P2);R(17,45,5,3,B2);R(13,42,4,4,P);R(11,46,6,3,B);}
    else if(p===2){R(12,41,4,3,P2);R(10,43,4,3,P2);R(7,46,7,3,B2);R(18,41,4,2,P);R(20,42,4,2,P);R(22,43,4,4,B);}
    else{R(18,40,4,3,P2);R(19,43,5,3,B2);R(13,40,4,3,P);R(11,43,5,3,B);}
    const hN=[[11,27],[15,30],[20,29],[16,30]][p],hF=[[20,29],[16,30],[11,27],[15,30]][p];cArm(g,K,15,25+bob,hF[0],hF[1]+bob,true);cArm(g,K,15,25+bob,hN[0],hN[1]+bob,false);}
  else{const b=chibiBody(id,dir,true,p);const ex=p%2?0:1;g.drawImage(b,0,ex);const s=[2,0,-2,0][p],bk=dir==='up',y=25+ex+(p%2?-1:0);cArm(g,K,7,y,6,y+5-s,bk);cArm(g,K,24,y,25,y+5+s,!bk);}
  return outline(c,OUT);}
/* ---------- 8-frame run cycle ----------
   Frames: 0 contact A, 1 down, 2 passing, 3 up, 4 contact B, 5 down, 6 passing, 7 up. The far leg is the near leg 4 frames later, and each arm
   swings with the opposite leg. Legs are solved with two-bone IK (hip → knee → ankle) from ankle targets, so the planted foot really travels
   backwards under the body and the recovering leg folds at the knee. */
const RUN={GY:46,L1:6,L2:6,
  ank:[[-7,0],[-3,0],[1,0],[6,1],[9,5],[6,9],[-1,8],[-6,4]],      // ankle target per leg phase: [x from hip (negative = forward), height above ground]
  toe:[18,0,0,-38,-80,-72,-35,8],                                   // foot pitch in degrees (0 flat, negative = toes down)
  arm:[-48,-34,-8,26,50,38,12,-22],                                 // upper-arm angle for the arm on the SAME side as a leg in that phase (so it is opposite the other leg)
  bob:[0,1,0,-1,0,1,0,-1]};
function runLeg(ph,hx,hy){const R=RUN,t=R.ank[ph],ax=hx+t[0],ay=R.GY-t[1],dx=ax-hx,dy=ay-hy,d=Math.min(Math.hypot(dx,dy),R.L1+R.L2-.1),b=Math.atan2(dy,dx),a=Math.acos(clamp((R.L1*R.L1+d*d-R.L2*R.L2)/(2*R.L1*d),-1,1));
  const k1=[hx+R.L1*Math.cos(b+a),hy+R.L1*Math.sin(b+a)],k2=[hx+R.L1*Math.cos(b-a),hy+R.L1*Math.sin(b-a)],k=k1[0]<k2[0]?k1:k2,tp=R.toe[ph]*Math.PI/180;
  return{hip:[hx,hy],knee:k,ank:[hx+Math.cos(b)*d,hy+Math.sin(b)*d],toe:[-Math.cos(tp),-Math.sin(tp)],lift:t[1],fwd:-t[0]};}
function cLimb(g,a,b,w,col){const x0=Math.round(a[0]),y0=Math.round(a[1]),x1=Math.round(b[0]),y1=Math.round(b[1]),n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1),o=w>>1;g.fillStyle=col;for(let i=0;i<=n;i++)g.fillRect(Math.round(x0+(x1-x0)*i/n)-o,Math.round(y0+(y1-y0)*i/n)-o,w,w);}
function chibiRun(id,dir,p){const CH=CHIBI[id],K=CH.K,c=cv(32,50),g=c.getContext('2d'),b=RUN.bob[p],sk=CH.skirtY||36,body=chibiBody(id,dir,false,0);
  const pn=p,pf=(p+4)%8;
  if(dir==='left'){const hx=16,hy=36+b,N=runLeg(pn,hx,hy),F=runLeg(pf,hx,hy);
    const leg=(L,pc,bc,sc)=>{cLimb(g,L.hip,L.knee,4,pc);cLimb(g,L.knee,L.ank,4,pc);
      const a0=[L.ank[0]-L.toe[0]*1,L.ank[1]-L.toe[1]*1],a1=[L.ank[0]+L.toe[0]*3,L.ank[1]+L.toe[1]*3];cLimb(g,a0,a1,3,bc);g.fillStyle=sc;if(Math.abs(L.toe[1])<.4)g.fillRect(Math.round(Math.min(a0[0],a1[0]))-1,Math.round(L.ank[1])+1,5,1);};
    const SHD='rgba(29,22,38,.6)',arm=(ph,dk)=>{const A0=RUN.arm[ph],al=A0*Math.PI/180,bend=(35+clamp((A0+48)/98,0,1)*60)*Math.PI/180,sx=15,sy=25+b,e=[sx-Math.sin(al)*4.5,sy+Math.cos(al)*4.5],h=[e[0]-Math.sin(al+bend)*4.5,e[1]+Math.cos(al+bend)*4.5];
      cLimb(g,[sx,sy],e,3,dk?K.T2:K.T);cLimb(g,e,h,3,CH.longSleeve?(dk?K.T2:K.T):(dk?K.S2:K.S));g.fillStyle=dk?K.S2:K.S;g.fillRect(Math.round(h[0])-1,Math.round(h[1])-1,3,3);};
    arm(pf,true);leg(F,K.P2,K.B2,'#2a1a10');leg(N,K.P,K.B,K.B2);
    // upper body: torso leans one pixel into the run, head another pixel; torso and head bounce together with the hips
    g.drawImage(body,0,22,32,sk-22,-1,22+b,32,sk-22);g.drawImage(body,0,0,32,22,-2,b,32,22);
    arm(pn,false);}
  else{const dn=dir==='down',N=runLeg(pn,16,36+b),F=runLeg(pf,16,36+b);
    const leg=(L,x,nearer)=>{const z=(dn?1:-1)*L.fwd,fy=Math.min(47,Math.round(46-L.lift*.85+z*.22)),w=5,x0=x,dk=z<-1;
      g.fillStyle=dk?K.P2:K.P;g.fillRect(x0,37+b,w,Math.max(1,fy-3-(37+b)));g.fillStyle=dk?K.B2:K.B;g.fillRect(x0,fy-3,w,4);g.fillStyle=dk?'#2a1a10':K.B2;g.fillRect(x0,fy,w,1);
      if(L.lift>5&&z>0){g.fillStyle=K.P2;g.fillRect(x0,fy-5,w,1);}};
    const arm=(ph,left)=>{const al=RUN.arm[ph]*(dn?1:-1),sx=left?7:24,sy=25+b,ex=left?6:25,ey=sy+4,hx=ex+(left?1:-1)*(al>0?3:0),hy=ey+3-Math.round(al/40*3),dk=left?!dn:dn;
      cLimb(g,[sx,sy],[ex,ey],3,dk?K.T2:K.T);cLimb(g,[ex,ey],[hx,hy],3,CH.longSleeve?(dk?K.T2:K.T):(dk?K.S2:K.S));g.fillStyle=dk?K.S2:K.S;g.fillRect(hx-1,hy-1,3,3);};
    // screen-left leg is the "near" leg of the cycle, screen-right is half a cycle later; the arm above each leg swings with the other leg
    const zl=(dn?1:-1)*N.fwd;if(zl<0){leg(N,11,0);leg(F,17,1);}else{leg(F,17,1);leg(N,11,0);}
    const armsBehind=!dn;if(armsBehind){arm(pf,true);arm(pn,false);}
    g.drawImage(body,0,22,32,sk-22,0,22+b,32,sk-22);g.drawImage(body,0,0,32,22,0,b,32,22);
    if(!armsBehind){arm(pf,true);arm(pn,false);}}
  return outline(c,OUT);}
function chibiSet(id){const S={};for(const d of ['down','up','left'])S[d]={idle:[0,1].map(p=>chibiFrame(id,d,false,p)),walk:[0,1,2,3].map(p=>chibiFrame(id,d,true,p)),run:[0,1,2,3,4,5,6,7].map(p=>chibiRun(id,d,p)),runOld:[0,1,2,3].map(p=>chibiRunOld(id,d,p))};
  S.right={idle:S.left.idle.map(mirror),walk:S.left.walk.map(mirror),run:S.left.run.map(mirror),runOld:S.left.runOld.map(mirror)};return S;}

/* ---------------- actions ----------------
   Poses are in "side space": x = forward, y = up, relative to the shoulder; a = tool angle in degrees (0 forward, 90 up, 180 back).
   proj() maps side space to pixels for each facing, so one pose list gives all four directions. */
const ACTIONS={
  hoe:{tool:'hoe',L:13,ms:[160,140,70,150,200],f:[{h:[7,-5],a:78},{h:[1,9],a:150,lean:1},{h:[6,3],a:60},{h:[7,-6],a:-20,lean:-2,cr:2,fx:'dirt'},{h:[5,-6],a:-35,lean:-1,cr:2,fx:'dirt2'}]},
  axe:{tool:'axe',L:11,ms:[160,160,70,160,180],f:[{h:[6,-4],a:70},{h:[-3,-1],a:160,lean:1},{h:[5,-3],a:60},{h:[8,-4],a:5,lean:-2,fx:'chips'},{h:[6,-3],a:25,lean:-1}]},
  pickaxe:{tool:'pick',L:13,ms:[160,150,70,170,200],f:[{h:[7,-5],a:75},{h:[0,10],a:160,lean:1},{h:[6,4],a:65},{h:[8,-6],a:-30,lean:-2,cr:2,fx:'spark'},{h:[7,-5],a:10,lean:-1,cr:1,fx:'rock'}]},
  sickle:{tool:'sickle',L:5,ms:[150,150,90,220],f:[{h:[2,-6],a:120,cr:2},{h:[-2,-5],a:170,cr:2,lean:1},{h:[6,-8],a:20,cr:3,lean:-2,fx:'grass'},{h:[7,-7],a:-10,cr:3,lean:-2}]},
  water:{tool:'can',ms:[220,160,170,170],f:[{h:[6,-5],tilt:0},{h:[7,-5],tilt:20,lean:-1},{h:[7,-5],tilt:42,lean:-1,fx:'water1'},{h:[7,-5],tilt:42,lean:-1,fx:'water2'}]},
  harvest:{tool:null,ms:[180,220,160,300,300],f:[{h:[6,-9],cr:3,lean:-2},{h:[6,-11],cr:4,lean:-2},{h:[5,-4],cr:1,lean:-1},{h:[1,15],bob:-1,wide:7},{h:[1,15],fx:'sparkle',wide:7}]},
  fish:{tool:'rod',L:22,ms:[250,200,120,450,450,300,220,600],f:[{h:[6,-5],a:80},{h:[0,-3],a:150,lean:1},{h:[5,-3],a:35,lean:-1,line:'fly'},{h:[4,-4],a:40,line:'wait0'},{h:[4,-4],a:38,line:'wait1'},{h:[4,-4],a:26,line:'bite',fx:'bang'},{h:[1,-2],a:100,lean:2,line:'pull'},{h:[1,15],fx:'sparkle',wide:7,noTool:1}]},
  sword:{tool:'sword',L:13,ms:[140,120,60,90,160],f:[{h:[5,-4],a:75},{h:[-2,3],a:155,lean:1},{h:[5,4],a:70,fx:'slash',arc:[160,70]},{h:[8,-3],a:-25,lean:-2,fx:'slash',arc:[110,-25]},{h:[6,-4],a:-40,lean:-1}]},
  spear:{tool:'spear',L:17,back:-8,ms:[140,140,60,110,170],f:[{h:[2,-4],a:8},{h:[-3,-4],a:4,lean:1},{h:[7,-4],a:0,lean:-2,fx:'thrust'},{h:[10,-4],a:0,lean:-3,fx:'thrust'},{h:[4,-4],a:6}]},
  bow:{tool:'bow',ms:[140,140,160,260,70,150],f:[{h:[7,-2],h2:[5,-2]},{h:[8,-1],h2:[4,-1],arrow:1},{h:[8,-1],h2:[-1,-1],arrow:1,lean:1},{h:[8,-1],h2:[-3,-1],arrow:1,lean:1},{h:[8,-1],h2:[3,-1],fly:6},{h:[8,-1],h2:[3,-2],fly:14}]},
};
function chibiAction(id,dir,name,i,opt){opt=opt||{};
  if(dir==='right'){const r=chibiAction(id,'left',name,i,opt),mx=p=>p?[FW-1-p[0],p[1]]:null;return{c:mirror(r.c),hand:mx(r.hand),tip:mx(r.tip)};}
  const CH=CHIBI[id],K=CH.K,A=ACTIONS[name],P=A.f[i],c=cv(FW,FH),g=c.getContext('2d'),C=FC,M=TIERS[opt.metal||'iron'],MT=M[0],MT2=M[1],MT3=M[2];
  const lean=(P.lean||0),cr=P.cr||0,bob=P.bob||0,lat0=(A.tool&&!P.wide)?-8:0;
  const proj=dir==='left'?(x,y,l)=>[-x,-y]:dir==='down'?(x,y,l)=>[(l||0)+x*.1,-y*.9+x*.8]:(x,y,l)=>[-(l||0)-x*.1,-y*.9-x*.8];
  const ldx=dir==='left'?-lean:0,ldy=cr+bob+(dir==='down'?-lean*.5:dir==='up'?lean*.5:0);
  const SX=FOX+16+ldx,SY=FOY+25+Math.round(ldy);const px=(x,y,l)=>{const q=proj(x,y,l);return[SX+q[0],SY+q[1]];};
  const SP=dir!=='left',dn=dir==='down',T0=A.tool,spTool=SP&&T0&&T0!=='can'&&!P.wide;
  // front/back views: the tool swings in the screen plane beside the body (readable from above), instead of toward/away from the camera
  const spH=h=>[SX+(dn?-7:10),SY-h[1]*.9+(dn?h[0]*.5:-h[0]*.5)];
  let hand=spTool?spH(P.h):px(P.h[0],P.h[1],lat0),hand2=P.h2?(spTool?null:px(P.h2[0],P.h2[1],lat0)):null;
  const tool=cv(FW,FH),tg=tool.getContext('2d'),dot=(x,y,col)=>{tg.fillStyle=col;tg.fillRect(Math.round(x),Math.round(y),1,1);};let tip=null,behind=false,arcPts=null,fwd=null;
  const T=A.tool,shaft=T&&T!=='can'&&T!=='bow'&&!P.noTool;
  if(shaft){const ar=P.a*Math.PI/180,dx=Math.cos(ar),dy=Math.sin(ar),L=A.L;
    const phi=a=>(dn?-90+Math.max(0,a)*.75:90-Math.max(0,a)*.5)*Math.PI/180,sdir=a=>{const f=phi(a);return dn?[-Math.cos(f),-Math.sin(f)]:[Math.cos(f),-Math.sin(f)];},dv=SP?sdir(P.a):null;
    const pt=SP?(s,q,l)=>[hand[0]+dv[0]*s+dv[1]*(q||0)+(l||0)*dv[0]*.3,hand[1]+dv[1]*s-dv[0]*(q||0)+(l||0)*dv[1]*.3]:(s,q,l)=>px(P.h[0]+dx*s+dy*q,P.h[1]+dy*s-dx*q,0);
    behind=dir==='up';const thick=(q,col)=>{dot(q[0]+(dir==='left'?0:1),q[1]+(dir==='left'?1:0),col);};
    if(T==='sword'){for(let s=-3;s<=1;s+=.5){const q=pt(s,0);dot(q[0],q[1],C.WD2);thick(q,C.WD);}for(let q2=-2.5;q2<=2.5;q2+=.5){const q=pt(1.5,q2);dot(q[0],q[1],'#e8c24a');const r=pt(2,q2);dot(r[0],r[1],'#a8842a');}
      for(let s=2.5;s<=L;s+=.5){const w=s>L-2?.5:1;for(let q2=-w;q2<=w;q2+=.5){const q=pt(s,q2);dot(q[0],q[1],q2>0?MT3:q2<0?MT2:MT);}if(dir!=='left'){const q=pt(s,0);dot(q[0]+1,q[1],MT);}}}
    else if(T==='spear'){for(let s=A.back;s<=L-4;s+=.5){const q=pt(s,0);dot(q[0],q[1],C.WD);thick(q,C.WD3);}for(let s=L-4;s<=L;s+=.5){const w=(L-s)*.45;for(let q2=-w;q2<=w;q2+=.5){const q=pt(s,q2);dot(q[0],q[1],q2>0?MT3:MT);if(dir!=='left')dot(q[0]+1,q[1],MT);}}
      const q=pt(L-4.5,0);dot(q[0],q[1],'#cf4630');dot(q[0],q[1]+1,'#cf4630');}
    else{for(let s=-3;s<=L;s+=.5){const q=pt(s,0);dot(q[0],q[1],T==='rod'?(s>L*.6?'#c9a36a':C.WD):s<2?C.WD2:C.WD);if(T!=='rod')thick(q,s<2?C.WD2:C.WD3);}}
    tip=pt(L,0);fwd=SP?dv:[-dx,-dy];
    if(T==='hoe')for(let q=0;q<=5;q+=.5)for(let l=-2;l<=2;l+=.5)for(let s=L-1;s<=L;s+=.5){const o=pt(s,q,l);dot(o[0],o[1],q>4?MT3:s<L-.4?MT2:MT);}
    if(T==='pick')for(let q=-6;q<=6;q+=.5)for(let l=-.5;l<=.5;l+=.5)for(let s=0;s<=1.5;s+=.5){const o=pt(L-s-q*q*.07,q,l);dot(o[0],o[1],Math.abs(q)>4.5?MT3:s>1?MT2:MT);}
    if(T==='axe')for(let q=-1;q<=5;q+=.5)for(let s=0;s<=4+Math.max(0,q)*.5;s+=.5){const o=pt(L-4+s-Math.max(0,q)*.25,q,0);dot(o[0],o[1],q>4?MT3:q<0?MT2:MT);if(dir!=='left')dot(o[0]+1,o[1],q>4?MT3:MT);}
    if(T==='sickle')for(let t=0;t<=1;t+=.04){const an=t*2.6,rr=4,o=pt(L+Math.sin(an)*rr,(1-Math.cos(an))*rr,0);dot(o[0],o[1],t>.8?MT3:MT);dot(o[0],o[1]+1,MT2);}
    if(P.arc){arcPts=[];for(let t=0;t<=1.001;t+=.04){const an=(P.arc[0]+(P.arc[1]-P.arc[0])*t)*Math.PI/180;for(let r=L-2;r<=L+2.5;r+=.5){const w=Math.sin(t*3.14);if(r>L+2.5-(1-w)*3.5)continue;let o;if(SP){const d2=sdir(an*180/Math.PI);o=[hand[0]+d2[0]*r,hand[1]+d2[1]*r];}else o=px(P.h[0]+Math.cos(an)*r,P.h[1]+Math.sin(an)*r,0);arcPts.push([o[0],o[1],r>L+.5]);}}}
    if(P.line&&SP&&!opt.noLine){const LN='#e8f4ff',tp=pt(L,0),sg=dn?1:-1,ln=(a,b)=>cLine(tg,a[0],a[1],b[0],b[1],LN);
      if(P.line==='fly'){const e=[tp[0]+dv[0]*8,tp[1]+dv[1]*8+sg*3];ln(tp,e);tg.fillStyle='#e04a3a';tg.fillRect(Math.round(e[0])-1,Math.round(e[1])-1,2,2);}
      else if(P.line==='pull'){const e=[tp[0],tp[1]+9];ln(tp,e);tip=e;tg.fillStyle='#bfe6ff';tg.fillRect(Math.round(e[0])-1,Math.round(e[1]),3,2);}
      else{const dip=P.line==='wait1'?1:P.line==='bite'?3:0,e=[tp[0]+dv[0]*3,(dn?FOY+64:6)+dip],bx=Math.round(e[0]),byy=Math.round(e[1]);ln(tp,e);
        tg.fillStyle='#bfe6ff';tg.fillRect(bx-3,byy+1,7,1);if(P.line==='bite'){tg.fillRect(bx-5,byy+2,11,1);tg.fillRect(bx-2,byy-1,1,1);tg.fillRect(bx+3,byy-2,1,1);}
        if(P.line!=='bite'){tg.fillStyle='#e04a3a';tg.fillRect(bx-1,byy-1,2,2);tg.fillStyle='#ffffff';tg.fillRect(bx-1,byy-2,2,1);}}}
    else if(P.line&&!opt.noLine){const tS=[P.h[0]+dx*L,P.h[1]+dy*L],WY=-24,LN='#e8f4ff',lt=p=>px(p[0],p[1],lat0-(p===tS?(dy*L)*.32:0));const seg=(a,b)=>{const A2=lt(a),B2=lt(b);cLine(tg,A2[0],A2[1],B2[0],B2[1],LN);};
      if(P.line==='fly'){let pv=tS;for(let t=.1;t<=1.001;t+=.1){const q=[tS[0]+12*t,tS[1]+5*Math.sin(t*3.14)-8*t*t];seg(pv,q);pv=q;}const b=px(pv[0],pv[1],lat0);tg.fillStyle='#e04a3a';tg.fillRect(Math.round(b[0])-1,Math.round(b[1])-1,2,2);}
      else if(P.line==='pull'){const e=[tS[0]+1,tS[1]-12];seg(tS,e);const b=px(e[0],e[1],lat0);tip=[b[0],b[1]];tg.fillStyle='#bfe6ff';tg.fillRect(Math.round(b[0])-1,Math.round(b[1]),3,2);}
      else{const dip=P.line==='wait1'?1:P.line==='bite'?3:0,e=[tS[0]+(dir==='left'?9:2),WY-dip*.6];seg(tS,e);const b=px(e[0],e[1],lat0),bx=Math.round(b[0]),byy=Math.round(b[1]);
        tg.fillStyle='#bfe6ff';tg.fillRect(bx-3,byy+1,7,1);if(P.line==='bite'){tg.fillRect(bx-5,byy+2,11,1);tg.fillRect(bx-2,byy-1,1,1);tg.fillRect(bx+3,byy-2,1,1);}
        if(P.line!=='bite'){tg.fillStyle='#e04a3a';tg.fillRect(bx-1,byy-1,2,2);tg.fillStyle='#ffffff';tg.fillRect(bx-1,byy-2,2,1);}}}}
  if(T==='can'){const t=-P.tilt*Math.PI/180,ct=Math.cos(t),st=Math.sin(t),pt=(x,y,l)=>px(P.h[0]+x*ct-y*st,P.h[1]+x*st+y*ct,lat0+(l||0));behind=dir==='up';
    for(let x=-1;x<=6;x+=.5)for(let y=-7;y<=-1;y+=.5)for(let l=-2.5;l<=2.5;l+=.5){const o=pt(x,y,l);dot(o[0],o[1],y>-2?'#9fc0d6':x>4.5?'#4f7088':'#6f93ad');}
    for(let s=0;s<=5;s+=.5){const o=pt(6+s,-4+s*.55,0);dot(o[0],o[1],'#6f93ad');dot(o[0],o[1]+1,'#4f7088');}for(let l=-1.5;l<=1.5;l+=.5){const o=pt(11.5,-1,l);dot(o[0],o[1],'#9fc0d6');dot(o[0],o[1]-1,'#9fc0d6');}
    for(let an=0;an<=3.2;an+=.2){const o=pt(-1-Math.sin(an)*2.5,-4+Math.cos(an)*2.5,0);dot(o[0],o[1],'#4f7088');}tip=pt(12,-1,0);}
  if(T==='bow'){behind=dir==='up';const bcx=SX,bcy=dn?SY+4:SY-23,bp=SP?(x,y)=>[bcx+y,bcy+(dn?1:-1)*(P.h[0]+x-4)*.8]:(x,y)=>px(P.h[0]+x,P.h[1]+y,0);
    const ap=SP?(x)=>[bcx,bcy+(dn?1:-1)*(x-4)*.8]:(x)=>px(x,P.h[1],0);if(SP){hand=bp(-1.5,0);hand2=P.h2?ap(P.h2[0]):null;}
    for(let t=-1;t<=1.001;t+=.04){const o=bp(3*(1-t*t)-1.5,t*9);dot(o[0],o[1],Math.abs(t)>.85?'#e8c24a':C.WD);const o2=bp(3*(1-t*t)-.9,t*9);dot(o2[0],o2[1],C.WD3);}
    const top=bp(-1.5,9),bot=bp(-1.5,-9),drawn=P.arrow&&P.h2,pull=drawn?ap(P.h2[0]):bp(-1.5,0);cLine(tg,top[0],top[1],pull[0],pull[1],'#f0f0e8');cLine(tg,pull[0],pull[1],bot[0],bot[1],'#f0f0e8');
    const arrow=(x0)=>{for(let s=0;s<=12;s+=.5){const o=ap(x0+s);dot(o[0],o[1],s>10?MT:s<1.5?'#e8e8e0':'#c9a36a');if(s>10.5){if(SP)dot(o[0]+(s>11.5?0:1),o[1],MT3);else dot(o[0],o[1]-1+(s>11.5?1:0),MT3);}}tip=ap(x0+12);};
    if(P.arrow)arrow(P.h2[0]);if(P.fly!=null)arrow(P.h[0]+P.fly);}
  // --- body layers ---
  const body=chibiBody(id,dir,false,0),lay=cv(FW,FH),lg=lay.getContext('2d'),arms=cv(FW,FH),ag=arms.getContext('2d');
  lg.drawImage(body,0,36,32,14,FOX,FOY+36,32,14);lg.drawImage(body,0,0,32,36,FOX+ldx,FOY+Math.round(ldy),32,36);
  const hA=hand2||hand,w=P.wide||2,hc=P.wide?SX:hand[0];
  if(dir==='left'){cArm(ag,K,SX-1,SY+1,hand[0]+1,hand[1]+1,true);cArm(ag,K,SX,SY,hA[0],hA[1],false);g.drawImage(lay,0,0);if(behind)g.drawImage(tool,0,0);g.drawImage(arms,0,0);if(!behind)g.drawImage(tool,0,0);
    if(T&&!behind&&T!=='bow'&&shaft){g.fillStyle=K.S;g.fillRect(Math.round(hand[0])-1,Math.round(hand[1]),3,2);}}
  else if(dir==='down'){const xa=hand2?hand2[0]:hc+w;cArm(ag,K,SX-9,SY,hc-w,hand[1],false);cArm(ag,K,SX+8,SY,xa,hA[1],true);
    if(behind)g.drawImage(tool,0,0);g.drawImage(lay,0,0);g.drawImage(arms,0,0);if(!behind)g.drawImage(tool,0,0);}
  else{ // back view: arms reach away from the camera, so they are hidden by the body; only what sticks out past the silhouette shows, plus the shoulders
    const xa=hand2?hand2[0]:hc-w;cArm(ag,K,SX-9,SY,xa,hA[1],true);cArm(ag,K,SX+8,SY,hc+w,hand[1],false);
    g.drawImage(arms,0,0);if(behind)g.drawImage(tool,0,0);g.drawImage(lay,0,0);
    cArm(g,K,SX-9,SY,xa,hA[1],true,3);cArm(g,K,SX+8,SY,hc+w,hand[1],false,3);if(!behind)g.drawImage(tool,0,0);}
  outline(c,OUT);
  // --- effects (after the outline) ---
  const R=(x,y,w2,h,col)=>{g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),w2,h);},fx=P.fx,TP=tip||hand;
  if(arcPts)for(const a of arcPts)R(a[0],a[1],1,1,a[2]?'#ffffff':'#bfe6ff');
  if(fx==='thrust'&&fwd){const f=fwd,n=Math.hypot(f[0],f[1])||1,ux=f[0]/n,uy=f[1]/n;for(const k of [-3,0,3])for(let s=2;s<7+(k?0:3);s++)R(TP[0]+ux*s-uy*k,TP[1]+uy*s+ux*k,1,1,k?'#bfe6ff':'#ffffff');}
  if(fx==='dirt'||fx==='dirt2'){const k=fx==='dirt'?1:2;for(const d of [[-3,-2],[1,-4],[4,-1],[-5,1],[3,2]])R(TP[0]+d[0]*k,TP[1]+d[1]*k+2,2,2,d[0]%2?'#7a5230':'#a07848');}
  if(fx==='chips')for(const d of [[-3,-3],[-5,0],[-2,3],[-6,-5],[1,-5]])R(TP[0]+d[0],TP[1]+d[1],2,1,'#e0c08a');
  if(fx==='spark'){for(const d of [[-4,0],[4,0],[0,-4],[-3,-3],[3,-3]])R(TP[0]+d[0],TP[1]+d[1]+2,1,1,'#fff2a0');R(TP[0]-1,TP[1]+1,3,3,'#ffffff');}
  if(fx==='rock')for(const d of [[-5,-3],[4,-4],[-2,-6],[6,0]])R(TP[0]+d[0],TP[1]+d[1]+2,2,2,'#8a8c96');
  if(fx==='grass')for(const d of [[-3,-2],[-6,1],[1,-4],[-1,3]])R(TP[0]+d[0],TP[1]+d[1],1,2,'#7ab860');
  if(fx==='water1'||fx==='water2'){const o=fx==='water1'?0:2;for(let k=0;k<5;k++){const q=dir==='left'?[-1-k*.6,2+k*3+o]:[(k%2)-.5,2+k*3+o];R(TP[0]+q[0],TP[1]+q[1],1,2,'#7fd0ff');if(k>1)R(TP[0]+q[0]+(k%2?2:-2),TP[1]+q[1]+1,1,1,'#bfe6ff');}}
  if(fx==='sparkle')for(const d of [[-9,-6],[8,-9],[11,-1],[-11,-1]]){R(SX+d[0],hand[1]+d[1]-4,1,3,'#fff6b0');R(SX+d[0]-1,hand[1]+d[1]-3,3,1,'#fff6b0');}
  if(fx==='bang'){const hx=FOX+16+ldx,hy=FOY-8;R(hx-1,hy-1,4,10,OUT);R(hx,hy,2,5,'#ffe14a');R(hx,hy+6,2,2,'#ffe14a');}
  const rd=p=>p?[Math.round(p[0]),Math.round(p[1])]:null;
  return{c,hand:rd(P.wide?[SX,hand[1]-6]:hand),tip:rd(tip)};}
function chibiActions(id,opt){const S={};for(const n in ACTIONS){S[n]={};for(const d of ['down','left','right','up'])S[n][d]=ACTIONS[n].f.map((_,i)=>chibiAction(id,d,n,i,opt));}return S;}

export {CHIBI,ACTIONS,FW,FH,FOX,FOY,chibiSet,chibiAction,chibiActions};
