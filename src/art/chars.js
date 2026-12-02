/* ---------------- util ---------------- */
const PPU=32;
export function cv(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c;}
export function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
export function hash(ix,iz,s){let h=Math.imul(ix|0,374761393)^Math.imul(iz|0,668265263)^Math.imul((s|0)+1,1442695041);
  h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;h=Math.imul(h,2246822519);h^=h>>>13;return h>>>0;}
export function hex(c){const n=parseInt(c.slice(1),16);return[n>>16&255,n>>8&255,n&255];}
const clamp=(v,a,b)=>v<a?a:v>b?b:v, mod=(a,n)=>((a%n)+n)%n;
function rgbs(a){return 'rgb('+(a[0]|0)+','+(a[1]|0)+','+(a[2]|0)+')';}
function mix(a,b,t){const A=typeof a==='string'?hex(a):a,B=typeof b==='string'?hex(b):b;return[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t];}
export function mixs(a,b,t){return rgbs(mix(a,b,t));}
export function sh(c,f){const A=hex(c);return rgbs([Math.min(255,A[0]*f),Math.min(255,A[1]*f),Math.min(255,A[2]*f)]);}
function pen(g){return(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};}
export function ell(g,cx,cy,rx,ry,col){g.fillStyle=col;const n=Math.ceil(ry);for(let y=-n;y<=n;y++){const q=1-(y*y)/(ry*ry);if(q<0)continue;const w=rx*Math.sqrt(q),a=Math.round(cx-w),b=Math.round(cx+w);if(b>a)g.fillRect(a,Math.round(cy+y),b-a,1);}}
export function outline(c,col){
  const g=c.getContext('2d'),w=c.width,h=c.height,im=g.getImageData(0,0,w,h),d=im.data,[r,gg,b]=hex(col);
  const op=new Uint8Array(w*h);for(let i=0;i<w*h;i++)op[i]=d[i*4+3]>100?1:0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(op[i])continue;
    if((x>0&&op[i-1])||(x<w-1&&op[i+1])||(y>0&&op[i-w])||(y<h-1&&op[i+w])){d[i*4]=r;d[i*4+1]=gg;d[i*4+2]=b;d[i*4+3]=255;}}
  g.putImageData(im,0,0);return c;
}
function grain(c,amt,seed){const g=c.getContext('2d'),im=g.getImageData(0,0,c.width,c.height),d=im.data,r=mulberry(seed);
  for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const n=(r()-.5)*amt;d[i]+=n;d[i+1]+=n;d[i+2]+=n;}g.putImageData(im,0,0);return c;}
export function mirror(c){const m=cv(c.width,c.height),g=m.getContext('2d');g.translate(c.width,0);g.scale(-1,1);g.drawImage(c,0,0);return m;}


/* ---------------- seni piksel: karakter ---------------- */
export function paintChar(dir,walk,p,K,raw){
  const c=cv(32,50),g=c.getContext('2d'),R=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
  const O='#1d1626',S=K.S,S2=K.S2,H=K.H,H2=K.H2,H3=K.H3,T=K.T,T2=K.T2,T3=K.T3,C=K.C,C2=K.C2,C3=K.C3,
    BELT=K.BELT||'#5a3a22',GOLD='#f2c84b',P=K.P,P2=K.P2,B=K.B||'#6b4526',B2=K.B2||'#432a17',IR=K.IR||'#2b4fa8',SK=K.SK||T,SK2=K.SK2||T2;
  const by=walk?((p&1)?-1:0):(p?1:0);
  const skirtFB=()=>{for(let i=0;i<10;i++){const w=13+Math.round(i*.8);R(Math.round(16.5-w/2),33+by+i,w,1,i>7?SK2:SK);R(Math.round(16.5+w/2)-3,33+by+i,3,1,SK2);}};
  if(dir==='down'||dir==='up'){
    const liftL=walk&&p===2?2:0,liftR=walk&&p===0?2:0,top=36+by;
    const leg=(x0,lift)=>{const bt=44-lift;R(x0,top,5,bt-top,P);R(x0+3,top,2,bt-top,P2);R(x0,bt,5,4,B);R(x0+3,bt,2,4,B2);};
    if(K.skirt){R(11,44-liftL,5,4,B);R(17,44-liftR,5,4,B);}else{leg(11,liftL);leg(17,liftR);R(16,top,1,2,P2);}
    const sL=walk?(p===0?1:p===2?-1:0):0;
    const arm=(x0,s,dk)=>{const len=8+s;R(x0,24+by,3,len-2,dk?T2:T);R(x0,24+by+len-2,3,2,dk?S2:S);};
    if(dir==='down'){
      R(10,23+by,13,14,T);R(19,23+by,4,14,T2);R(11,24+by,2,8,T3);
      if(K.skirt)skirtFB();else{R(10,33+by,13,2,BELT);R(15,33+by,3,2,GOLD);}
      if(K.apron){R(12,26+by,9,K.skirt?16:10,K.apron);R(12,26+by,9,1,'rgba(0,0,0,.15)');}
      arm(7,sL,false);arm(23,-sL,true);
      if(K.basket){R(4,31+by,7,5,'#a8763f');R(4,31+by,7,1,'#c99a5e');R(5,29+by,2,2,'#d0453f');R(8,29+by,2,2,'#e8b040');}
      if(!K.noCape){R(11,22+by,11,3,C);R(18,22+by,4,3,C2);R(12,22+by,3,1,C3);}
      R(9,9+by,15,13,S);g.clearRect(9,21+by,1,1);g.clearRect(23,21+by,1,1);R(22,13+by,2,7,S2);
      R(8,5+by,17,7,H);g.clearRect(8,5+by,1,1);g.clearRect(24,5+by,1,1);
      if(!K.bald){R(11,3+by,2,2,H);R(16,3+by,3,2,H);R(21,4+by,2,1,H2);}
      R(21,6+by,3,6,H2);R(11,6+by,6,1,H3);R(10,7+by,2,1,H3);
      R(8,12+by,3,3,H);R(8,15+by,1,3,H);R(13,12+by,3,2,H);R(15,14+by,1,1,H);R(19,12+by,5,2,H2);R(23,14+by,2,4,H2);
      if(K.longHair){R(7,12+by,3,15,H);R(23,12+by,3,15,H2);}
      const eye=x=>{R(x,15+by,3,1,O);R(x,16+by,3,2,IR);R(x,16+by,1,1,'#ffffff');R(x+1,17+by,2,1,'#152a66');};eye(11);eye(19);
      R(10,19+by,2,1,'#f0a58a');R(21,19+by,2,1,'#f0a58a');R(15,20+by,3,1,'#b0604e');
      if(K.beard){R(10,18+by,13,5,K.BC||H);R(12,23+by,9,2,K.BC2||H2);R(14,20+by,5,1,'#7a3a2e');}
      if(K.hood){R(7,4+by,19,8,C);R(7,8+by,3,14,C);R(23,8+by,3,14,C2);R(9,2+by,15,3,C);R(19,3+by,7,9,C2);R(9,4+by,6,1,C3);}
    }else{
      arm(7,sL,false);arm(23,-sL,true);
      const sway=walk&&(p&1)?1:0;
      if(K.noCape){R(10,23+by,13,14,T);R(19,23+by,4,14,T2);R(11,24+by,2,8,T3);if(!K.skirt){R(10,33+by,13,2,BELT);}}
      else{R(9,22+by,15,17+sway,C);R(10,24+by,2,10,C3);R(13,25+by,1,13,C2);R(19,24+by,1,14,C2);R(21,23+by,3,16+sway,C2);
        g.clearRect(11,38+by+sway,2,1);g.clearRect(16,38+by+sway,2,1);g.clearRect(22,38+by+sway,1,1);}
      if(K.skirt)skirtFB();
      if(K.apron)R(12,33+by,9,1,K.apron);
      R(8,5+by,17,16,H);g.clearRect(8,5+by,1,1);g.clearRect(24,5+by,1,1);
      if(!K.bald){R(11,3+by,2,2,H);R(16,3+by,3,2,H);R(21,4+by,2,1,H2);}
      R(20,7+by,5,14,H2);R(10,7+by,7,1,H3);R(10,9+by,1,5,H3);R(14,12+by,1,6,H2);
      R(9,21+by,3,2,H);R(14,21+by,4,1,H);R(20,21+by,3,2,H2);
      if(K.longHair){R(9,21+by,15,8,H);R(19,21+by,5,8,H2);}
      R(7,13+by,1,3,S);R(25,13+by,1,3,S2);
      if(K.hood){R(7,3+by,19,20,C);R(19,4+by,7,19,C2);R(9,4+by,5,1,C3);R(10,22+by,13,2,C2);}
    }
  }else{
    const top=36+by;let oN=0,oF=0,lN=0,lF=0;
    if(walk){if(p===0){oN=-3;oF=3;}else if(p===1){lF=2;}else if(p===2){oN=3;oF=-3;}else{lN=2;}}
    const leg=(x0,lift,dk)=>{const bt=44-lift;R(x0,top,5,bt-top,dk?P2:P);if(!dk)R(x0+3,top,2,bt-top,P2);R(x0-1,bt,6,4,dk?B2:B);};
    if(K.skirt){R(12+oF,44-lF,6,4,B2);}else leg(15+oF,lF,true);
    const fl=walk&&(p&1)?1:0;
    if(!K.noCape){R(19,23+by,5,15+fl,C);R(22,23+by,2,15+fl,C2);if(walk)R(24,29+by,2,8,C2);}
    if(K.skirt){R(12+oN,44-lN,6,4,B);for(let i=0;i<10;i++){const w=9+Math.round(i*.6);R(12,33+by+i,w,1,i>7?SK2:SK);R(12+w-2,33+by+i,2,1,SK2);}}
    else leg(13+oN,lN,false);
    R(12,23+by,9,14,T);R(18,23+by,3,14,T2);if(!K.skirt){R(12,33+by,9,2,BELT);R(12,33+by,2,2,GOLD);}
    if(K.apron)R(11,26+by,4,K.skirt?16:10,K.apron);
    if(!K.noCape){R(12,22+by,9,3,C);R(12,22+by,3,1,C3);}
    const a=walk?[2,0,-2,0][p]:0;
    R(15,24+by,3,5,T3);R(15+a,29+by,3,3,T3);R(15+a,32+by,3,2,S);R(18,24+by,1,5,T2);
    if(K.basket){R(12+a,31+by,7,5,'#a8763f');R(12+a,31+by,7,1,'#c99a5e');}
    R(9,9+by,13,13,S);g.clearRect(9,21+by,1,1);R(8,16+by,1,2,S);
    R(9,5+by,16,7,H);g.clearRect(9,5+by,1,1);g.clearRect(24,5+by,1,1);
    if(!K.bald){R(12,3+by,2,2,H);R(17,3+by,3,2,H);R(22,4+by,2,1,H2);}
    R(11,6+by,6,1,H3);R(17,12+by,8,8,H);R(21,8+by,4,12,H2);R(25,14+by,1,3,H2);R(19,20+by,4,1,H2);R(9,12+by,3,2,H);R(15,12+by,2,5,H);
    if(K.longHair){R(17,12+by,8,16,H);R(21,14+by,4,14,H2);}
    R(11,15+by,2,1,O);R(11,16+by,2,2,IR);R(11,16+by,1,1,'#ffffff');R(10,19+by,2,1,'#f0a58a');R(10,20+by,2,1,'#b0604e');
    if(K.beard){R(8,18+by,7,5,K.BC||H);R(10,23+by,4,2,K.BC2||H2);}
    if(K.hood){R(9,3+by,16,9,C);R(16,8+by,10,15,C);R(21,6+by,5,17,C2);R(10,3+by,5,1,C3);}
  }
  return raw?c:outline(c,O);
}
export function charSet(K){const S={};for(const d of ['down','up','left']){S[d]={idle:[0,1].map(p=>paintChar(d,false,p,K)),walk:[0,1,2,3].map(p=>paintChar(d,true,p,K))};}
  S.right={idle:S.left.idle.map(mirror),walk:S.left.walk.map(mirror)};return S;}
const HEROK={S:'#f6cfa4',S2:'#d99f78',H:'#b5442e',H2:'#7e2a22',H3:'#e8794c',T:'#3b6fd0',T2:'#27489a',T3:'#6c9af0',C:'#c23b3b',C2:'#8a2430',C3:'#de5a52',P:'#e9e0c8',P2:'#b9ad8e',IR:'#2b4fa8'};
export const HERO=charSet(HEROK);
export function K(o){return Object.assign({S:'#f6cfa4',S2:'#d99f78',IR:'#5a3a22',P:'#6a5a48',P2:'#4e4234'},o);}
export const NPCK={
  woman:K({H:'#6a3a22',H2:'#4a2614',H3:'#8a5434',T:'#5f9a5a',T2:'#3f7040',T3:'#8ac27a',C:'#f0e6cc',C2:'#c9bd9c',C3:'#fff',noCape:1,skirt:1,SK:'#5f9a5a',SK2:'#3f7040',longHair:1,apron:'#f0e8d4',basket:1,IR:'#3a6a3a'}),
  man:K({S:'#e2b088',S2:'#c08a62',H:'#2a2228',H2:'#18141a',H3:'#4a404a',T:'#9a6a3e',T2:'#74502c',T3:'#b88a58',C:'#6a7a3a',C2:'#4c5a26',C3:'#8a9a54',P:'#4a4a5a',P2:'#34343f'}),
  kid:K({H:'#f0c858',H2:'#c89a30',H3:'#fff0a0',T:'#d0453f',T2:'#9a2a2a',T3:'#f07a6a',C:'#d0453f',C2:'#9a2a2a',C3:'#f07a6a',noCape:1,P:'#4a5a8a',P2:'#34406a'}),
  elder:K({S:'#e8c09a',S2:'#c49a74',H:'#d8d4cc',H2:'#a8a49c',H3:'#f4f2ee',T:'#6a4a9a',T2:'#4a3070',T3:'#8a6abc',C:'#5a3a8a',C2:'#3c2464',C3:'#7a5aac',skirt:1,SK:'#6a4a9a',SK2:'#4a3070',beard:1,BC:'#e8e4dc',BC2:'#b8b4ac',hood:1}),
  guard:K({S:'#e2b088',S2:'#c08a62',H:'#3a2a20',H2:'#2a1c14',H3:'#5a4030',T:'#8a98aa',T2:'#66748a',T3:'#b8c4d4',C:'#9aa6b8',C2:'#6e7a8e',C3:'#d0d8e4',hood:1,P:'#3a4a6a',P2:'#2a3650',BELT:'#2a2a32'}),
  walker:K({H:'#e0782a',H2:'#a84e1a',H3:'#f8a458',T:'#2f8a8a',T2:'#1f6060',T3:'#5ab8b0',C:'#e8b040',C2:'#b8822a',C3:'#f8d070',P:'#e0d4b8',P2:'#b0a488'}),
  merchant:K({S:'#d8a07a',S2:'#b07a56',H:'#4a2a1a',H2:'#2e1a10',H3:'#6a4028',T:'#8a2a3a',T2:'#641c28',T3:'#b04a58',C:'#8a2a3a',C2:'#641c28',C3:'#b04a58',noCape:1,beard:1,apron:'#e8dcc0',P:'#3a3028',P2:'#2a221c'}),
  traveler:K({H:'#5a4a3a',H2:'#3a2e24',H3:'#7a6a58',T:'#c8a878',T2:'#a08458',T3:'#e0c898',C:'#4a7a4a',C2:'#2f5a32',C3:'#6a9a64',hood:1,P:'#5a4a3a',P2:'#40342a'}),
  washer:K({H:'#a8442a',H2:'#7a2e1c',H3:'#d06a44',T:'#f4f0e6',T2:'#c8c2b4',T3:'#ffffff',noCape:1,skirt:1,SK:'#4a6ab0',SK2:'#33508a',longHair:1,IR:'#3a5a8a'})};
function paintKeeper(p){const c=cv(40,56),g=c.getContext('2d'),R=pen(g),by=p===1?1:0;
  const S='#f0c39a',S2='#cf9a72',BE='#c8743c',BE2='#8e4a24',AP='#6b4a32',AP2='#4e3322',SH='#e8e0cc',SH2='#b9ae94';
  R(12,46,7,10,'#4a3a2e');R(21,46,7,10,'#3a2c22');
  R(7,24+by,26,22,SH);R(26,24+by,7,22,SH2);
  R(2,26+by,6,9,SH);R(32,26+by,6,9,SH2);R(2,35+by,6,8,S);R(32,35+by,6,8,S2);R(2,42+by,6,3,S2);R(32,42+by,6,3,S2);
  R(10,26+by,20,22,AP);R(24,26+by,6,22,AP2);R(10,26+by,20,1,'#8a6444');R(14,36+by,12,6,AP2);R(15,37+by,10,4,'#7a5a3e');R(17,33+by,2,6,'#9aa4b2');R(21,33+by,2,5,'#6a4224');
  R(12,24+by,2,4,AP);R(26,24+by,2,4,AP);
  R(12,6+by,16,16,S);R(24,8+by,4,13,S2);R(10,12+by,2,5,S2);R(28,12+by,2,5,S2);R(15,7+by,5,2,'#fff2e0');
  R(14,11+by,4,2,BE2);R(22,11+by,4,2,BE2);
  if(p===2){R(15,14+by,3,1,'#2a1a14');R(23,14+by,3,1,'#2a1a14');}else{R(15,13+by,2,2,'#2a1a14');R(23,13+by,2,2,'#2a1a14');R(15,13+by,1,1,'#fff');R(23,13+by,1,1,'#fff');}
  R(19,14+by,3,3,S2);
  R(11,17+by,18,9,BE);R(13,26+by,14,3,BE);R(15,29+by,10,2,BE2);R(23,17+by,6,10,BE2);R(15,18+by,10,2,BE2);R(18,20+by,4,1,'#5a2a1a');R(13,19+by,3,4,'#e08a4c');
  return outline(c,'#1d1626');}
const KEEPER=[paintKeeper(0),paintKeeper(1),paintKeeper(2)];

