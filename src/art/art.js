import {HERO,cv,ell,hash,hex,mixs,outline,sh} from './chars.js';
/* ================= PIXEL ART PAINTERS (tekstur HD-2D) ================= */
import {FORAGE_ART,forageSpr} from './forage.js';
import {CROP} from '../core/crops.js';
const EGGS_HATCH=n=>!['Egg','Large Egg','Golden Egg'].includes(n);
import {seasonize} from '../core/season.js';
export const PU=24; // px per unit untuk fasad
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
export const bay=(x,y)=>(BAY[(y&3)*4+(x&3)]+.5)/16;
export function RP(g){return(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};}
export function hsh(x,y,s){return hash(x|0,y|0,s|0)/4294967296;}
export function vnoise(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  const a=hsh(xi,yi,s),b=hsh(xi+1,yi,s),c=hsh(xi,yi+1,s),d=hsh(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
export function fbm(x,y,s){return vnoise(x,y,s)*.55+vnoise(x*2.1,y*2.1,s+7)*.3+vnoise(x*4.3,y*4.3,s+13)*.15;}
function pick(pal,t){return pal[Math.max(0,Math.min(pal.length-1,Math.floor(t*pal.length)))];}
/* isi area dengan palet + noise + dither (gaya pixel art) */
export function texFill(g,x0,y0,w,h,pal,seed,sc,bias){const im=g.getImageData(x0,y0,w,h),d=im.data,P=pal.map(hex);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let t=fbm((x0+x)/sc,(y0+y)/sc,seed)+(bias?bias(x,y,w,h):0);t=t*(P.length-.01)+bay(x,y)-.5;const c=P[Math.max(0,Math.min(P.length-1,Math.floor(t)))],i=(y*w+x)*4;
    d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255;}g.putImageData(im,x0,y0);}

/* ---------- material dasar ---------- */
const PLASTER=['#cdbb94','#dccba3','#e8d9b4','#f1e5c4'];
const TIMB=['#2e1d12','#4a2f1c','#62402a','#7a5436'];
const LOGP=['#3a2516','#5a3a22','#76502f','#94693f'];
function beamPx(g,x,y,w,h){const R=RP(g);R(x,y,w,h,TIMB[1]);
  if(w>=h){R(x,y,w,1,TIMB[3]);R(x,y+h-1,w,1,TIMB[0]);for(let i=x+3;i<x+w;i+=7)R(i,y+1+(i%3===0?1:0),2,1,TIMB[2]);}
  else{R(x,y,1,h,TIMB[3]);R(x+w-1,y,1,h,TIMB[0]);for(let i=y+3;i<y+h;i+=6)R(x+1+(i%2),i,1,2,TIMB[2]);}}
function bracePx(g,x0,y0,x1,y1,t){const R=RP(g),n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));
  for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;R(x-t/2,y-t/2,t,t,TIMB[1]);R(x-t/2,y-t/2,1,1,TIMB[3]);}}
function logsPx(g,x,y,w,h,seed){const R=RP(g),lh=6;for(let yy=y;yy<y+h;yy+=lh){const H=Math.min(lh,y+h-yy);R(x,yy,w,H,LOGP[1]);R(x,yy,w,1,LOGP[3]);R(x,yy+1,w,1,LOGP[2]);R(x,yy+H-1,w,1,LOGP[0]);
  for(let i=0;i<w;i+=3){const r=hsh(i+x,yy,seed);if(r<.3)R(x+i,yy+2+(r*3|0),2+(r*9|0)%3,1,LOGP[0]);else if(r>.85)R(x+i,yy+2,1,1,LOGP[3]);}}}
function stonePx(g,x,y,w,h,seed,pal){pal=pal||['#5c564c','#7c7466','#9a9282','#b4ac9a','#c8c0ac'];const R=RP(g);R(x,y,w,h,pal[0]);
  let row=0;for(let yy=y;yy<y+h;row++){const rh=7+(hsh(row,0,seed)*3|0);let xx=x-(row%2?6:0);
    while(xx<x+w){const bw=10+(hsh(xx,row,seed)*8|0),c=1+(hsh(xx,row,seed+1)*3|0);const x0=Math.max(xx+1,x),x1=Math.min(xx+bw,x+w),y1=Math.min(yy+rh-1,y+h);
      if(x1>x0){R(x0,yy+1,x1-x0,y1-yy-1,pal[c]);R(x0,yy+1,x1-x0,1,pal[Math.min(4,c+1)]);R(x0,yy+1,1,y1-yy-1,pal[Math.min(4,c+1)]);R(x0,y1-1,x1-x0,1,pal[c-1]);
        for(let k=0;k<3;k++){const sx=x0+hsh(xx,k,seed+row)*(x1-x0),sy=yy+2+hsh(k,xx,seed)*(rh-3);R(sx,sy,1,1,pal[Math.max(1,c-1)]);}}
      xx+=bw;}yy+=rh;}}
export function mossPx(g,x,y,w,h,seed,amt){const R=RP(g),M=['#3f5a22','#55782c','#6f9636'];for(let i=0;i<w*h*amt;i++){const xx=x+hsh(i,1,seed)*w,yy=y+Math.pow(hsh(i,2,seed),1.6)*h;R(xx,yy,1+(hsh(i,3,seed)*2|0),1,M[hsh(i,4,seed)*3|0]);}}

/* ---------- jendela & pintu ---------- */
const SHUT=['#1d4a4a','#2c6a66','#3f8a82'];
function windowPx(g,cx,yt,ww,wh,o){o=o||{};const R=RP(g),x=Math.round(cx-ww/2),sw=Math.max(5,Math.round(ww*.42));
  if(!o.noShut){for(const sx of [x-sw-1,x+ww+1]){R(sx,yt,sw,wh,SHUT[1]);R(sx,yt,sw,1,SHUT[2]);R(sx,yt,1,wh,SHUT[2]);R(sx+sw-1,yt,1,wh,SHUT[0]);
      for(let yy=yt+3;yy<yt+wh-1;yy+=3)R(sx+1,yy,sw-2,1,SHUT[0]);R(sx+1,yt+wh-1,sw-2,1,SHUT[0]);}}
  R(x-2,yt-2,ww+4,wh+4,TIMB[0]);R(x-1,yt-1,ww+2,wh+2,TIMB[2]);
  R(x,yt,ww,wh,'#1c2a3a');R(x,yt,ww,Math.round(wh*.45),'#2a4258');
  for(let i=0;i<4;i++)R(x+1+i,yt+1+i*2,2,1,'#6a8aa8');
  R(x+(ww>>1),yt,1,wh,TIMB[2]);R(x,yt+(wh>>1),ww,1,TIMB[2]);
  if(o.warm){R(x+1,yt+(wh>>1)+1,ww-2,(wh>>1)-2,'#e8b45a');R(x+1,yt+(wh>>1)+1,ww-2,1,'#f6d88a');}
  R(x-3,yt+wh+1,ww+6,2,TIMB[3]);R(x-3,yt+wh+3,ww+6,1,TIMB[0]);
  if(o.box){R(x-2,yt+wh+3,ww+4,4,'#6a4026');R(x-2,yt+wh+3,ww+4,1,'#8a5a36');const F=['#e8505b','#f7a1b8','#f2c84b','#ffffff','#b07bd8'];
    for(let i=0;i<ww+4;i+=2){R(x-2+i,yt+wh-(i%4?0:1),2,3,i%3?'#4f8a2e':'#3a6a22');if(hsh(i,cx,7)<.55)R(x-2+i,yt+wh-1-(i%3),1+(i%2),1+(i%2),F[hsh(cx,i,3)*F.length|0]);}}}
function doorPx(g,cx,yb,dw,dh,col,arch){const R=RP(g),x=Math.round(cx-dw/2),yt=yb-dh;col=col||'#9c4a78';const D=[sh(col,.55),sh(col,.78),col,sh(col,1.25)];
  R(x-3,yt-3,dw+6,dh+3,TIMB[0]);R(x-2,yt-2,dw+4,dh+2,TIMB[2]);R(x-2,yt-2,dw+4,1,TIMB[3]);
  R(x,yt,dw,dh,D[2]);for(let xx=x+3;xx<x+dw;xx+=4){R(xx,yt,1,dh,D[0]);R(xx-2,yt,1,dh,D[3]);}
  for(let yy=yt+4;yy<yb;yy+=6)for(let xx=x;xx<x+dw;xx+=2)if(hsh(xx,yy,2)<.4)R(xx,yy,1,2,D[1]);
  R(x,yt+Math.round(dh*.25),dw,2,D[0]);R(x,yt+Math.round(dh*.7),dw,2,D[0]);
  R(x+dw-5,yt+Math.round(dh*.5),2,3,'#e8c25a');R(x+dw-5,yt+Math.round(dh*.5),1,1,'#fff3b0');
  if(arch){for(let i=0;i<5;i++){const w=Math.round(dw*(1-Math.sqrt(1-((5-i)/5)**2))/2);R(x,yt+i,w,1,TIMB[2]);R(x+dw-w,yt+i,w,1,TIMB[2]);}}
  R(x-4,yb-1,dw+8,1,'#3a342c');}

/* ---------- fasad ---------- */
/* spec: {w,h,lower:'logs'|'stone'|null,lowerH,mid,posts:[u],braces:true,wins:[{u,y,w,h,box,warm}],doors:[{u,w,h,col,arch}],seed,stone:true} */
export function facade(s){const W=Math.round(s.w*PU),H=Math.round(s.h*PU),c=cv(W,H),g=c.getContext('2d'),R=RP(g),seed=s.seed||1,U=u=>Math.round(u*PU),Y=y=>H-Math.round(y*PU);
  if(s.stone){stonePx(g,0,0,W,H,seed);mossPx(g,0,H*.7,W,H*.3,seed,.05);}
  else texFill(g,0,0,W,H,PLASTER,seed,9,(x,y,w,h)=>y/h*.22-.05);
  const lh=s.lowerH||0;
  if(s.lower==='logs')logsPx(g,0,Y(lh),W,U(lh),seed);
  else if(s.lower==='stone'){stonePx(g,0,Y(lh),W,U(lh),seed+3);}
  if(!s.stone){
    const t=Math.max(4,Math.round(PU*.2));
    beamPx(g,0,H-t,W,t);beamPx(g,0,0,W,t);
    if(lh)beamPx(g,0,Y(lh)-t,W,t);
    if(s.mid)beamPx(g,0,Y(s.mid)-t,W,t);
    const posts=s.posts||[0,s.w];
    for(const u of posts){const px=Math.min(W-t,Math.max(0,U(u)-(u===0?0:u===s.w?t:t/2)));beamPx(g,px,0,t,H-U(lh));}
    if(s.braces&&s.mid){const yt=t,yb=Y(s.mid)-t;for(let i=0;i<posts.length-1;i++){const a=U(posts[i])+t,b=U(posts[i+1])-t,mid=(posts[i]+posts[i+1])/2;
      if((s.wins||[]).some(w=>Math.abs(w.u-mid)<(posts[i+1]-posts[i])/2&&w.y>s.mid-.2))continue;if(b-a<10)continue;
      bracePx(g,a,yt,b,yb,3);bracePx(g,a,yb,b,yt,3);}}
    if(s.lowband){const yb=Y(lh)-t,yt=Y(s.mid||s.h)+t;for(let i=0;i<posts.length-1;i++){const a=U(posts[i])+t,b=U(posts[i+1])-t;if(b-a<10)continue;
      const mid=(posts[i]+posts[i+1])/2;if((s.wins||[]).concat(s.doors||[]).some(w=>Math.abs(w.u-mid)<(posts[i+1]-posts[i])/2&&(w.y||0)<(s.mid||s.h)))continue;bracePx(g,a,yb,(a+b)/2,yt,3);bracePx(g,b,yb,(a+b)/2,yt,3);}}
  }
  for(const w of s.wins||[])windowPx(g,U(w.u),Y(w.y+w.h),U(w.w),U(w.h),w);
  for(const d of s.doors||[])doorPx(g,U(d.u),H,U(d.w||1),U(d.h||2),d.col,d.arch);
  // kotoran & AO bawah
  for(let y=H-8;y<H;y++)for(let x=0;x<W;x++)if(bay(x,y)<(y-(H-8))/10){g.fillStyle='rgba(30,20,10,.35)';g.fillRect(x,y,1,1);}
  return c;}
export function gableTex(w,h,s){s=s||{};const W=Math.round(w*PU),H=Math.round(h*PU),c=cv(W,H),g=c.getContext('2d'),R=RP(g),t=4;
  if(s.stone){stonePx(g,0,0,W,H,s.seed||5);}
  else{texFill(g,0,0,W,H,PLASTER,s.seed||3,9);
    beamPx(g,0,H-t,W,t);beamPx(g,W/2-t/2,0,t,H);const ty=Math.round(H*.48);beamPx(g,W*.16,ty,W*.68,t);
    bracePx(g,W/2,ty+4,W*.2,H-4,3);bracePx(g,W/2,ty+4,W*.8,H-4,3);bracePx(g,W*.3,ty,W/2-2,6,3);bracePx(g,W*.7,ty,W/2+2,6,3);}
  if(s.win)windowPx(g,W/2,Math.round(H*.55),14,14,{noShut:!s.shut,warm:s.warm});
  if(s.rose){const cx=W/2,cy=H*.55,r=Math.round(PU*.55);for(let y=-r-2;y<=r+2;y++)for(let x=-r-2;x<=r+2;x++){const d=Math.hypot(x,y);
      if(d<r+2&&d>=r){R(cx+x,cy+y,1,1,'#3a342c');}else if(d<r){const a=Math.atan2(y,x),seg=Math.floor((a+Math.PI)/(Math.PI/4));R(cx+x,cy+y,1,1,d<3?'#f2c84b':(seg%2?'#c8d8ea':'#a8bcd4'));if(Math.abs(Math.sin(a*4))<.12)R(cx+x,cy+y,1,1,'#3a342c');}}}
  return c;}
/* ---------- atap sirap (berulang 2u) ---------- */
export const ROOFPAL={gold:['#3a2410','#6e4a1e','#9a6c2a','#c0904a','#e0b468'],red:['#3a1a12','#6a2e1e','#94442a','#b8603a','#d8845a'],slate:['#1e2430','#384252','#56627a','#76849c','#98a8c0'],moss:['#22301a','#3e4e24','#5a6a30','#7a8a44','#9aaa5a']};
export function roofTex(pal,seed){const S=48,c=cv(S,S),g=c.getContext('2d'),R=RP(g),P=ROOFPAL[pal];R(0,0,S,S,P[0]);
  for(let row=0;row<6;row++){const y=row*8,off=(row%2)*5;let x=-off;while(x<S){const w=8+(hsh(x+off,row,seed)*5|0),k=hsh(x,row,seed+2);const c1=P[k<.2?1:k<.75?2:3];
      for(const ox of [0,S,-S]){const X=x+ox;R(X+1,y,w-1,7,c1);R(X+1,y,w-1,1,P[Math.min(4,(k<.2?2:k<.75?3:4))]);R(X+1,y,1,6,P[Math.min(4,(k<.2?2:k<.75?3:4))]);R(X+1,y+6,w-1,1,P[1]);R(X+w-1,y+1,1,6,P[1]);
        if(k>.6)R(X+3+(k*4|0),y+2,1,3,P[1]);if(k>.9)R(X+2,y+3,2,1,'#5a7a2e');}
      x+=w;}R(0,y+7,S,1,P[0]);}return c;}
export function stoneTile(seed,pal){const c=cv(48,48);stonePx(c.getContext('2d'),0,0,48,48,seed,pal);return c;}
export function brickTile(){const c=cv(24,24),g=c.getContext('2d'),R=RP(g);R(0,0,24,24,'#5a2e22');for(let r=0;r<4;r++)for(let k=-1;k<3;k++){const x=k*12+(r%2)*6,y=r*6;R(x+1,y+1,11,5,'#a2503a');R(x+1,y+1,11,1,'#c06a4a');R(x+1,y+5,11,1,'#7a3a2a');}return c;}
export function plankTile(col){const c=cv(24,24),g=c.getContext('2d'),R=RP(g),P=[sh(col,.6),sh(col,.8),col,sh(col,1.2)];for(let x=0;x<24;x+=6){R(x,0,6,24,P[2]);R(x,0,1,24,P[3]);R(x+5,0,1,24,P[0]);
    for(let y=0;y<24;y+=4)if(hsh(x,y,4)<.4)R(x+2,y,1,3,P[1]);}return c;}
export function cobbleTile(){const c=cv(48,48);texFill(c.getContext('2d'),0,0,48,48,['#6a665c','#86827a'],3,5);const g=c.getContext('2d'),R=RP(g),P=['#8e8a7e','#a4a092','#bab6a6','#cfcab8'];
  for(let y=0;y<48;y+=8)for(let x=-(y%16?4:0);x<48;x+=8){const k=hsh(x,y,9);R(x+1,y+1,6,6,P[k*3|0]);R(x+1,y+1,5,1,P[3]);R(x+1,y+6,6,1,'#6e6a60');}return c;}
export function cliffTex(){const W=64,H=32,c=cv(W,H),g=c.getContext('2d'),R=RP(g);texFill(g,0,0,W,H,['#4a3020','#5e3e28','#765034','#8e6440'],21,6,(x,y)=>Math.sin(y*.9+Math.sin(x*.2)*1.5)*.18);
  for(let i=0;i<40;i++){const x=hsh(i,1,4)*W,y=4+hsh(i,2,4)*(H-6);R(x,y,2+(hsh(i,3,4)*4|0),2,'#8a8476');R(x,y,2,1,'#aaa496');}
  for(let x=0;x<W;x++){const d=2+((hsh(x,0,8)*4)|0)+(x%5===0?3:0);R(x,0,1,d,x%3?'#5f8f2e':'#4c7a28');R(x,d,1,1,'#3a5a20');if(hsh(x,9,2)<.12)R(x,d,1,4+(hsh(x,5,1)*5|0),'#4a6a2a');}
  return c;}
export function waterTex(){const S=64,c=cv(S,S),g=c.getContext('2d'),R=RP(g);texFill(g,0,0,S,S,['#2a5a7a','#346c8c','#3f7e9c','#4a8eaa'],31,10);
  for(let i=0;i<46;i++){const x=hsh(i,1,5)*S|0,y=hsh(i,2,5)*S|0,w=4+(hsh(i,3,5)*10|0);R(x,y,w,1,'#7ab8cf');if(i%3===0)R(x+2,y,w-4,1,'#c4e8f2');if(x+w>S)R(x-S,y,w,1,'#7ab8cf');}return c;}
export function barrelTex(){const c=cv(48,32),g=c.getContext('2d'),R=RP(g);for(let x=0;x<48;x+=4){const k=hsh(x,0,6);R(x,0,4,32,k<.3?'#7a4e28':k<.7?'#94622f':'#a8743c');R(x,0,1,32,'#5a361c');}
  for(const y of [4,26]){R(0,y,48,3,'#3a3a40');R(0,y,48,1,'#8a8a92');}return c;}
export function crateTex(){const c=cv(24,24),g=c.getContext('2d'),R=RP(g);R(0,0,24,24,'#9a6a36');for(let y=0;y<24;y+=6){R(0,y,24,1,'#6a4220');R(0,y+1,24,1,'#b8864a');}
  R(0,0,24,3,'#6a4220');R(0,21,24,3,'#6a4220');R(0,0,3,24,'#6a4220');R(21,0,3,24,'#6a4220');for(let i=0;i<18;i++){R(3+i,3+i,2,2,'#6a4220');}return c;}

/* ---------- pohon (sprite tinggi) ---------- */
const PINEP=[['#0b1f1a','#143226','#1f4a30','#2f6438','#4a8040','#6e9e52'],['#0a1c1c','#12302a','#1c4434','#2a5a3c','#427444','#62904e'],['#0e2018','#183822','#26502a','#386a30','#548a3a','#7aa84e']];
export function pineTex(seed,v){const W=72,H=216,c=cv(W,H),g=c.getContext('2d'),R=RP(g),P=PINEP[v%3],cx=W/2,top=4,bot=H-26;
  // batang
  for(let y=bot-60;y<H;y++){const w=y>H-8?9+(H-y>3?0:2):7;for(let x=-w/2;x<w/2;x++){const t=(x+w/2)/w;R(cx+x,y,1,1,t<.25?'#8a5a34':t<.7?'#5e3a20':'#3a2414');}}
  const tiers=7;for(let y=top;y<bot;y++){const f=(y-top)/(bot-top),tp=(f*tiers)%1,ti=Math.floor(f*tiers);
    const base=4+f*(W*.46),hw=base*(.5+.5*tp)+(vnoise(y*.4,ti,seed)-.5)*5;
    for(let x=Math.floor(-hw);x<=hw;x++){const ex=Math.abs(x)/Math.max(1,hw);if(ex>.82&&hsh(x+cx,y,seed)<(ex-.82)*4.5)continue;
      const lit=.62-(x/hw)*.32+(1-tp)*.38-ex*.18+(fbm((x+cx)*.35,y*.35,seed)-.5)*.75;let k=lit*P.length;k+=bay(x+64,y)-.5;
      if(tp>.86)k-=1.2;R(cx+x,y,1,1,P[Math.max(0,Math.min(P.length-1,Math.floor(k)))]);}}
  // jarum mencuat
  for(let i=0;i<260;i++){const f=hsh(i,1,seed),y=top+f*(bot-top),hw=(4+f*W*.46)*.95,x=cx+(hsh(i,2,seed)*2-1)*hw;R(x,y,1,2,P[hsh(i,3,seed)<.6?4:5]);}
  return c;}
export function oakTex(seed){const W=120,H=136,c=cv(W,H),g=c.getContext('2d'),R=RP(g),P=['#1a3016','#2a4a1e','#3c6424','#52802c','#6e9e36','#96c050'];
  for(let y=70;y<H;y++){const w=10+Math.max(0,(y-118))*1.2;for(let x=-w/2;x<w/2;x++){const t=(x+w/2)/w;R(W/2+x+(y<90?(90-y)*.15:0),y,1,1,t<.3?'#8a6a44':t<.75?'#5e4428':'#3a2a18');}}
  const B=[];for(let i=0;i<14;i++){const a=hsh(i,1,seed)*6.283,d=hsh(i,2,seed)*30;B.push([W/2+Math.cos(a)*d*1.3,52+Math.sin(a)*d*.8,18+hsh(i,3,seed)*14]);}B.push([W/2,48,34]);
  for(let y=0;y<H-30;y++)for(let x=0;x<W;x++){let best=-1;for(const b of B){const q=1-Math.hypot((x-b[0])/b[2],(y-b[1])/b[2]);if(q>best)best=q;}
    if(best<0||(best<.12&&hsh(x,y,seed)<(.12-best)*7))continue;const l=.55-(x-W/2)/W*.6-(y-50)/90+(fbm(x*.25,y*.25,seed)-.5)*.9+best*.2;R(x,y,1,1,P[Math.max(0,Math.min(5,Math.floor(l*6+bay(x,y)-.5)))]);}
  return c;}
export function bushTex(seed){const W=48,H=32,c=cv(W,H),g=c.getContext('2d'),R=RP(g),P=['#1c3a18','#2c5220','#3f6e28','#5a8e32','#7cb046'];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const q=1-Math.hypot((x-W/2)/(W/2),(y-H)/(H*.95));if(q<0||(q<.1&&hsh(x,y,seed)<(.1-q)*10))continue;
    const l=.5-(x-W/2)/W*.5-(y-H/2)/H*.6+(fbm(x*.3,y*.3,seed)-.5)*.9;R(x,y,1,1,P[Math.max(0,Math.min(4,Math.floor(l*5+bay(x,y)-.5)))]);}
  if(seed%2)for(let i=0;i<10;i++){const x=6+hsh(i,1,seed)*36,y=6+hsh(i,2,seed)*20;R(x,y,2,2,'#c83a3a');R(x,y,1,1,'#f07070');}return c;}
/* atlas rumput / bunga: 8 sel 16x16 */
export function grassAtlas(){const c=cv(128,16),g=c.getContext('2d'),R=RP(g),G=['#3a6a22','#4f8a2e','#6aa83a','#8cc650','#b0dc6a'];
  for(let k=0;k<8;k++){const ox=k*16;
    if(k<4){for(let b=0;b<9;b++){const x=2+hsh(b,k,1)*12,h=6+hsh(b,k,2)*9,lean=(hsh(b,k,3)-.5)*.5;for(let y=0;y<h;y++)R(ox+x+lean*y,15-y,1,1,G[Math.min(4,Math.floor(y/h*4+hsh(b,k,4)))]);}}
    else{const F=[['#b07bd8','#d8b0f0'],['#f7a1b8','#ffd0dc'],['#ffffff','#fff6c0'],['#e8505b','#ff9aa0']][k-4];
      for(let b=0;b<5;b++){const x=3+hsh(b,k,1)*10,h=7+hsh(b,k,2)*6;R(ox+x,16-h,1,h,'#4f8a2e');R(ox+x+1,12-(b%3),2,1,'#6aa83a');R(ox+x-1,16-h-1,3,3,F[0]);R(ox+x,16-h,1,1,F[1]);}}}
  return c;}
/* ---------- sprite kecil ---------- */
export function sackSpr(){const c=cv(24,24),g=c.getContext('2d'),R=RP(g);ell(g,12,15,10,8,'#c8a86a');ell(g,11,13,7,5,'#dcc08a');R(9,4,6,5,'#b8985a');R(8,7,8,2,'#7a5a30');
  ell(g,12,6,4,2,'#e0a040');R(10,5,2,1,'#f0c060');R(13,5,2,1,'#c87a2a');return outline(c,'#2a1e10');}
export function dummySpr(){const c=cv(24,40),g=c.getContext('2d'),R=RP(g);R(11,12,3,28,'#6a4424');R(11,12,1,28,'#8a5e34');R(2,16,20,3,'#7a5030');ell(g,12,8,6,6,'#d8b060');ell(g,11,7,4,4,'#ecd080');
  R(6,18,12,12,'#c89a48');R(6,18,12,1,'#e0b868');R(8,21,8,1,'#8a6428');R(8,25,8,1,'#8a6428');R(6,22,12,2,'#7a3a2a');return outline(c,'#2a1e10');}
export function lampSpr(){const c=cv(12,44),g=c.getContext('2d'),R=RP(g);R(5,12,2,32,'#2a2a32');R(3,41,6,3,'#2a2a32');R(1,4,10,2,'#2a2a32');R(2,6,8,7,'#ffd65a');R(3,7,3,5,'#fff4c0');R(5,6,1,7,'#2a2a32');R(2,13,8,1,'#2a2a32');R(4,2,4,2,'#2a2a32');return outline(c,'#141418');}
export function signSpr(icon){const c=cv(28,28),g=c.getContext('2d'),R=RP(g);R(0,2,24,2,'#2a2a32');R(4,4,1,4,'#2a2a32');R(19,4,1,4,'#2a2a32');R(2,8,20,16,'#7a4e28');R(3,9,18,14,'#9a6a3a');R(3,9,18,1,'#b8864a');
  if(icon==='bread'){ell(g,12,16,6,4,'#e0a050');R(9,14,1,3,'#8a4a20');R(12,14,1,3,'#8a4a20');R(15,14,1,3,'#8a4a20');}
  else if(icon==='sword'){for(let i=0;i<10;i++)R(7+i,20-i,2,1,'#e6eef6');R(6,19,4,1,'#d9b14a');R(7,18,1,4,'#d9b14a');}
  else if(icon==='potion'){ell(g,12,17,5,5,'#d8453a');ell(g,10,16,2,2,'#ff9a8a');R(10,10,4,4,'#e8e0d0');R(9,9,6,2,'#8a5a30');}
  else if(icon==='saw'){R(4,12,14,6,'#c8ced8');R(4,12,14,1,'#eef2f6');for(let i=0;i<7;i++)R(4+i*2,18,1,1,'#8890a0');R(17,10,4,9,'#8a5a30');R(18,11,2,7,'#b8844a');}
  else if(icon==='inn'){R(7,11,8,10,'#e8c860');R(7,11,8,2,'#fff6e0');R(8,13,6,7,'#d8a030');R(15,13,3,1,'#c8a040');R(17,13,1,5,'#c8a040');R(15,17,3,1,'#c8a040');R(7,21,8,1,'#a87a20');R(9,14,1,5,'#f0d880');}
  else if(icon==='cow'){ell(g,12,16,6,5,'#f2eee4');ell(g,12,19,4,2.6,'#e8a0a0');R(10,18,1,1,'#7a3a3a');R(13,18,1,1,'#7a3a3a');R(9,13,2,2,'#1d1626');R(13,13,2,2,'#1d1626');ell(g,15,12,2,1.6,'#2a2224');R(5,11,3,2,'#f2eee4');R(16,11,3,2,'#f2eee4');R(7,9,2,2,'#e8d8b0');R(15,9,2,2,'#e8d8b0');}
  else if(icon==='anvil'){R(6,13,13,3,'#c8ced8');R(4,13,3,2,'#c8ced8');R(6,13,13,1,'#eef2f6');R(9,16,7,2,'#8890a0');R(8,18,9,3,'#6a7280');R(7,20,11,1,'#4a505c');R(13,10,5,2,'#8a5a30');R(17,8,3,4,'#a8b0bc');}
  else{ell(g,12,16,6,5,'#4a8a5a');ell(g,12,16,3,3,'#e8e0c8');}
  return outline(c,'#1a1410');}
export function woodLogsTex(){const c=cv(48,24),g=c.getContext('2d'),R=RP(g);R(0,0,48,24,'#3a2414');for(let r=0;r<3;r++)for(let k=0;k<6;k++){const x=k*8+(r%2)*4,y=r*8;ell(g,x+4,y+4,3.6,3.6,'#b8864a');ell(g,x+4,y+4,2,2,'#d8a868');R(x+4,y+4,1,1,'#8a5a30');}return c;}
export function clothTex(col){const c=cv(16,20),g=c.getContext('2d'),R=RP(g);R(0,0,16,20,col);R(0,0,16,2,sh(col,.75));for(let y=4;y<20;y+=5)R(0,y,16,1,sh(col,1.18));R(14,0,2,20,sh(col,.8));return c;}

/* ---------- latar belakang (layar penuh, berlapis) ---------- */
export function bgClouds(){const W=512,H=160,c=cv(W,H),g=c.getContext('2d');const im=g.createImageData(W,H),d=im.data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const n=fbm(x/70,y/28,5)*1.0+fbm(x/24,y/12,9)*.35-(Math.abs(y-H*.55)/H)*1.1;let a=(n-.42)*3.2;if(a<=0)continue;a=Math.min(1,a);
    const sh2=fbm(x/24,(y-6)/12,9);let l=.78+(1-y/H)*.2-(sh2-.5)*.25;l=Math.floor(l*4+bay(x,y)-.5)/4;const i=(y*W+x)*4;
    d[i]=210+l*45;d[i+1]=215+l*38;d[i+2]=228+l*27;d[i+3]=Math.min(255,a*255);}
  g.putImageData(im,0,0);return c;}
export function bgMountains(){const W=1024,H=256,c=cv(W,H),g=c.getContext('2d'),R=RP(g),k=6.283/W;
  const ridge=(x,a,b,cc,d)=>H*a+Math.sin(x*k*2+b)*H*.12+Math.sin(x*k*5+cc)*H*.07+Math.sin(x*k*13+d)*H*.025+(vnoise(x/9,0,b*9)-.5)*H*.03;
  for(let x=0;x<W;x++){const y1=ridge(x,.30,1,2,0);for(let y=Math.floor(y1);y<H;y++){const t=(y-y1)/(H-y1);const snow=y-y1<6+vnoise(x/6,3,2)*10&&y1<H*.3;
      R(x,y,1,1,snow?(x%7<3?'#e8eef6':'#cfd8e6'):t+bay(x,y)*.15<.25?'#93a6c4':t<.5?'#8aa0bc':'#86a0b6');}}
  // kastil di atas bukit
  const cx=Math.round(W*.27),base=Math.round(ridge(cx,.5,4,1,3))-2;
  for(let x=0;x<W;x++){const y2=ridge(x,.5,4,1,3)-Math.max(0,24-Math.abs(x-cx)*.35);for(let y=Math.floor(y2);y<H;y++)R(x,y,1,1,(y-y2)<3?'#8aa49a':y+bay(x,y)*4<H*.72?'#71907e':'#6a8a7a');}
  const CW='#b6c4d6',CS='#98a8be',CR='#6a7e9e';const tower=(x,y,w,h)=>{R(x,y,w,h,CW);R(x+w-3,y,3,h,CS);for(let i=0;i<w/2+3;i++)R(x+w/2-(w/2+2)*(1-i/(w/2+3)),y-i,(w+4)*(1-i/(w/2+3)),1,CR);
    for(let yy=y+6;yy<y+h-6;yy+=10)R(x+w/2-1,yy,2,3,'#f6e6b0');};
  const by=base-6;R(cx-46,by-26,92,26,CW);for(let x=cx-46;x<cx+46;x+=6)R(x,by-30,4,4,CW);tower(cx-52,by-58,14,58);tower(cx+38,by-58,14,58);tower(cx-24,by-70,12,44);tower(cx+12,by-70,12,44);tower(cx-9,by-96,18,70);
  R(cx-3,by-12,6,12,'#5a6478');R(cx-46,by-6,92,6,CS);
  // pohon jauh di bukit
  for(let x=0;x<W;x+=3){const yy=ridge(x,.5,4,1,3)-Math.max(0,24-Math.abs(x-cx)*.35);if(Math.abs(x-cx)<60)continue;if(hsh(x,1,3)<.5){const h=6+hsh(x,2,3)*8;for(let i=0;i<h;i++)R(x-(h-i)/4,yy-i+2,(h-i)/2+1,1,'#5a7e6c');}}
  return c;}
export function bgForest(){const W=1024,H=128,c=cv(W,H),g=c.getContext('2d'),R=RP(g),P=['#2e4a3e','#38584a','#446656'];
  for(let k=0;k<3;k++)for(let x=-10;x<W+10;x+=5+(hsh(x,k,7)*6|0)){const h=40+hsh(x,k,8)*50-k*8,top=H-h-k*6;const col=P[2-k];
    for(let y=top;y<H;y++){const w=(y-top)*.32*(.7+.3*(((y-top)/7)%1));R(x-w,y,w*2+1,1,col);if(hsh(x,y,k)<.15)R(x-w,y,1,1,P[Math.max(0,1-k)]);}}
  return c;}

/* ================= ASET PETA 2: RUMAH HERO & LADANG ================= */
/* papan nama teks (piksel) */
export function textPlate(text,o){o=o||{};const pad=4,c0=cv(4,4).getContext('2d');c0.font='bold 9px Georgia, serif';const tw=Math.ceil(c0.measureText(text).width);
  const W=Math.max(o.minW||0,tw+pad*2+4),H=15,c=cv(W,H),g=c.getContext('2d'),R=RP(g);R(0,0,W,H,'#3a2414');R(1,1,W-2,H-2,o.bg||'#7a4e28');R(1,1,W-2,1,'#a8784a');R(1,H-2,W-2,1,'#4a2e18');
  R(2,2,1,1,'#d9b14a');R(W-3,2,1,1,'#d9b14a');R(2,H-3,1,1,'#d9b14a');R(W-3,H-3,1,1,'#d9b14a');
  g.font='bold 9px Georgia, serif';g.textBaseline='middle';g.textAlign='center';g.fillStyle='#2a1608';g.fillText(text,W/2+.5,H/2+1.5);g.fillStyle=o.ink||'#f6e2a8';g.fillText(text,W/2,H/2+1);
  // ambang alfa agar piksel tegas
  const im=g.getImageData(0,0,W,H),d=im.data;for(let i=3;i<d.length;i+=4)d[i]=255;g.putImageData(im,0,0);return c;}
export function signpostSpr(t1,t2){const a=textPlate(t1,{minW:52}),b=t2?textPlate(t2,{minW:52}):null,W=Math.max(a.width,b?b.width:0)+6,H=48,c=cv(W,H),g=c.getContext('2d'),R=RP(g);
  R(W/2-2,10,4,38,'#5a3a20');R(W/2-2,10,1,38,'#7a5430');g.drawImage(a,3,6);if(b)g.drawImage(b,3,24);return outline(c,'#1a1008');}
/* sapi */
export function cowSpr(f){const c=cv(48,34),g=c.getContext('2d'),R=RP(g),W='#f2eee4',W2='#cfc8b8',B='#2a2224',P='#e8a0a0';
  const hy=f?6:0;// kepala turun saat makan rumput
  for(const [x,o] of [[10,0],[16,1],[30,0],[36,1]]){R(x,22,4,10,o?W2:W);R(x,30,4,3,'#4a3a30');}
  ell(g,24,17,16,9,W);ell(g,22,14,12,5,'#fffaf0');R(9,10,30,4,W);
  ell(g,18,15,5,4,B);ell(g,31,19,4,3,B);ell(g,26,11,3,2,B);ell(g,13,20,3,3,B);
  ell(g,24,25,6,2,P);R(40,12,4,2,W2);R(43,13,2,6,W2);R(42,18,4,3,B);
  const hx=4,hyy=8+hy;ell(g,hx+4,hyy+5,5,5,W);ell(g,hx+2,hyy+9,4,3,P);R(hx+1,hyy+8,1,1,'#7a3a3a');R(hx+4,hyy+8,1,1,'#7a3a3a');R(hx+3,hyy+3,2,2,B);R(hx+6,hyy+2,3,2,B);
  R(hx+2,hyy,2,2,'#e8d8b0');R(hx+8,hyy+1,3,1,W2);R(hx+4,hyy+4,1,1,'#1a1418');
  if(f)for(let i=0;i<4;i++)R(hx-1+i*2,hyy+12,1,2,'#5aa83a');
  return outline(c,'#1d1626');}
export function chickenSpr(f){const c=cv(18,18),g=c.getContext('2d'),R=RP(g);const by=f?2:0;
  ell(g,9,11,6,5,'#fbf6ea');ell(g,11,10,4,3,'#ffffff');R(13,7,3,3,'#e8e0d0');R(2,6+by,5,5,'#fbf6ea');R(3,4+by,3,2,'#e04040');R(0,8+by,2,1,'#e8a020');R(3,7+by,1,1,'#1d1626');R(3,10+by,2,2,'#e04040');
  R(7,16,1,2,'#e8a020');R(10,16,1,2,'#e8a020');R(6,9,4,1,'#ddd4c2');return outline(c,'#3a2e28');}
/* tanaman: 0 benih (di tile), 1 tunas, 2 muda, 3 siap panen */
export function cropSpr(type,st){const c=cv(16,20),g=c.getContext('2d'),R=RP(g),L=['#2f6a26','#4a8a30','#6aac3e','#8cc850'];
  if(st===1){R(7,14,1,6,L[1]);R(5,13,2,2,L[2]);R(8,12,3,2,L[3]);R(4,12,1,1,L[1]);}
  else if(st===2){R(7,10,2,10,L[1]);for(const [x,y,w] of [[3,10,4],[9,8,5],[2,13,5],[9,12,5],[6,7,3]]){R(x,y,w,2,L[2]);R(x,y,w,1,L[3]);}}
  else if(type==='lobak'){ell(g,8,15,4,4,'#f4f0ea');ell(g,7,14,2,2,'#ffffff');R(7,18,2,2,'#e8dcd0');ell(g,8,12,3,1.5,'#d070a0');
    for(const [x,y,h] of [[5,2,10],[8,0,12],[11,3,9],[3,5,7],[13,6,6]]){R(x,y,2,h,L[1]);R(x,y,1,h,L[3]);R(x-1,y+1,4,2,L[2]);}}
  else if(type==='labu'){for(const [x,y,w] of [[0,9,5],[11,7,5],[1,5,4],[10,11,5]]){R(x,y,w,2,L[2]);R(x,y,w,1,L[3]);}R(3,8,1,6,L[1]);R(12,8,1,5,L[1]);
    ell(g,8,15,6,4.6,'#e07a22');ell(g,7,14,4,3,'#f29a3a');R(8,11,1,9,'#b85a14');R(5,12,1,7,'#c86a1a');R(11,12,1,7,'#c86a1a');R(5,12,2,1,'#ffc878');R(7,8,2,3,'#3f7a2c');}
  else if(type==='straw'){for(const [x,y,w] of [[2,10,5],[9,9,5],[4,13,8],[6,7,4]]){R(x,y,w,2,L[2]);R(x,y,w,1,L[3]);}for(const [x,y] of [[3,14],[8,15],[12,13],[6,11]]){ell(g,x+1,y+1,1.6,2,'#e02a3a');R(x,y,1,1,'#ffd0d0');R(x+1,y-1,1,1,'#3f7a2c');}}
  else if(type==='kubis'){ell(g,8,14,6,5,'#5a9a3a');ell(g,8,13,4.6,3.8,'#8ac860');ell(g,8,12,3,2.6,'#b8e890');R(8,9,1,7,'#6aa840');R(5,12,1,4,'#6aa840');R(11,12,1,4,'#6aa840');}
  else if(type==='jagung'){R(7,1,2,19,'#4a8a30');for(const [x,y,w] of [[2,5,5],[9,3,6],[1,11,6],[9,10,6]]){R(x,y,w,2,L[2]);R(x,y,w,1,L[3]);}for(const x of [4,11]){R(x,7,3,7,'#e8c030');R(x,7,1,7,'#ffe070');R(x,6,3,1,'#c8a8a0');R(x-1,10,1,5,'#6aac3e');}}
  else if(type==='melon'){for(const [x,y,w] of [[0,8,5],[11,7,5],[2,5,4]]){R(x,y,w,2,L[2]);R(x,y,w,1,L[3]);}ell(g,8,15,6,4.5,'#5a9a3a');for(let x=3;x<14;x+=2)R(x,12,1,7,'#3a6a28');ell(g,6,13,2,1.4,'#b8e890');R(8,9,1,3,'#3f7a2c');}
  else if(type==='terong'){R(7,3,2,10,'#3f7a2c');for(const [x,y,w] of [[2,5,5],[9,4,6],[2,9,5],[10,9,5]]){R(x,y,w,2,L[2]);R(x,y,w,1,L[3]);}for(const x of [5,10]){ell(g,x,15,2.2,4,'#5a2a7a');R(x-1,12,1,4,'#9a6ac8');R(x-1,10,3,2,'#3f7a2c');}}
  else if(type==='ubi'){for(const [x,y,w] of [[1,7,6],[9,6,6],[3,10,10],[5,4,5]]){R(x,y,w,2,L[2]);R(x,y,w,1,L[3]);}ell(g,6,16,3.4,2.4,'#c85a6a');ell(g,11,17,3,2,'#b04a5a');R(5,15,2,1,'#f09aa8');}
  else if(type==='rumput'){for(let i=0;i<9;i++){const x=1+i*1.7,h=9+(i*7%5);R(x,20-h,1,h,L[1+(i%3)]);R(x+1,22-h,1,h-3,L[i%2?3:2]);R(x-1,19-h+3,1,2,L[3]);}}
  else if(type==='bayam'){for(const [x,y] of [[5,10],[10,9],[8,13],[4,14],[12,14],[7,7]]){ell(g,x,y,2.6,3.4,'#2f7a2f');R(x,y-2,1,5,'#6ab05a');}}
  else{R(7,4,2,16,'#3f7a2c');R(4,4,1,14,'#6a5030');R(12,4,1,14,'#6a5030');for(const [x,y,w] of [[2,6,5],[9,4,6],[1,11,6],[9,10,6],[3,15,4]]){R(x,y,w,2,L[2]);R(x,y,w,1,L[3]);}
    for(const [x,y] of [[3,8],[10,6],[5,13],[11,12],[8,16]]){ell(g,x+1,y+1,2,2,'#d83a2a');R(x,y,1,1,'#ff8a70');R(x+1,y-1,1,1,'#3f7a2c');}}
  return outline(c,'#13200e');}
/* ladang: lukis satu petak 16x16 */
export function paintFieldTile(g,tx,ty,s){const R=RP(g),x0=tx*16,y0=ty*16,h=(a,b)=>hsh(tx*16+a,ty*16+b,s.seed||5);
  if(!s.till){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const k=h(x,y);R(x0+x,y0+y,1,1,k<.12?'#7e5434':k<.6?'#946644':k<.93?'#a47450':'#b88a62');}
    for(let i=0;i<3;i++){const px=h(i,40)*14|0,py=h(i,41)*14|0;R(x0+px,y0+py,2,1,'#c8b49a');R(x0+px,y0+py+1,2,1,'#7a6450');}
    R(x0,y0,16,1,'rgba(0,0,0,.06)');}
  else{const wet=s.wet,B=wet?['#2e1c12','#3e2618','#4c3020','#5a3a26']:['#4a2e1a','#5e3a22','#70462a','#82542f'];
    R(x0,y0,16,16,B[1]);for(let r=0;r<4;r++){const y=y0+r*4;R(x0+1,y,14,1,B[3]);R(x0+1,y+1,14,1,B[2]);R(x0+1,y+3,14,1,B[0]);for(let x=1;x<15;x+=3)if(h(x,r)<.4)R(x0+x,y+2,1,1,B[3]);}
    R(x0,y0,16,1,B[0]);R(x0,y0,1,16,B[0]);R(x0+15,y0,1,16,B[2]);R(x0,y0+15,16,1,B[3]);
    if(wet)for(let i=0;i<4;i++)R(x0+2+h(i,50)*12,y0+2+h(i,51)*12,2,1,'#6a8aa8');
    if(s.crop&&s.stage===0){for(let i=0;i<5;i++)R(x0+3+(i%3)*4+(i>2?2:0),y0+4+(i>2?6:0),2,2,s.crop==='lobak'?'#e8d8a0':s.crop==='labu'?'#f0e0b0':s.crop==='tomat'?'#c8a060':'#d8c890');}}}
/* fasad lumbung merah */
export function barnFacade(w,h,o){o=o||{};const W=Math.round(w*PU),H=Math.round(h*PU),c=cv(W,H),g=c.getContext('2d'),R=RP(g),P=['#5a1a16','#7a2620','#9a3428','#b4463a'];
  for(let x=0;x<W;x+=6){const k=hsh(x,0,8);R(x,0,6,H,P[k<.3?1:2]);R(x,0,1,H,P[3]);R(x+5,0,1,H,P[0]);for(let y=4;y<H;y+=9)if(hsh(x,y,3)<.3)R(x+2,y,1,3,P[1]);}
  R(0,0,W,4,'#e8e0d0');R(0,H-6,W,6,'#4a3a30');R(0,0,4,H,'#e8e0d0');R(W-4,0,4,H,'#e8e0d0');
  if(o.door){const dw=Math.round(o.door*PU),dh=Math.round(h*.62*PU),x=Math.round(W/2-dw/2),y=H-dh;R(x-3,y-3,dw+6,dh+3,'#e8e0d0');R(x,y,dw,dh,P[1]);
    for(let i=0;i<dw;i+=6)R(x+i,y,1,dh,P[0]);bracePx(g,x,y,x+dw/2,y+dh,3);bracePx(g,x+dw,y,x+dw/2,y+dh,3);bracePx(g,x+dw/2,y,x,y+dh,3);bracePx(g,x+dw/2,y,x+dw,y+dh,3);
    const p=g.getImageData(x,y,dw,dh);// warnai ulang brace jadi putih
    for(let i=0;i<p.data.length;i+=4)if(p.data[i]===TIMB.map(hex)[1][0]&&p.data[i+1]===hex(TIMB[1])[1]){p.data[i]=232;p.data[i+1]=224;p.data[i+2]=208;}g.putImageData(p,x,y);
    R(x+dw/2-1,y,2,dh,'#e8e0d0');}
  if(o.win)windowPx(g,W*.5,Math.round(H*.12),14,12,{noShut:1});
  return c;}
export function hayTex(){const c=cv(32,32),g=c.getContext('2d');texFill(g,0,0,32,32,['#a8823a','#c89c48','#dcb45a','#f0cc72'],9,3,(x,y)=>Math.sin(x*1.3+y*.4)*.15);return c;}
export function haySpr(){const c=cv(32,22),g=c.getContext('2d'),R=RP(g);ell(g,16,13,15,9,'#c89c48');ell(g,14,11,10,6,'#e0b85a');for(let i=0;i<30;i++)R(2+hsh(i,1,4)*28,6+hsh(i,2,4)*14,1,2,hsh(i,3,4)<.5?'#f0d078':'#9a7430');return outline(c,'#4a3418');}
export function mailboxSpr(){const c=cv(14,26),g=c.getContext('2d'),R=RP(g);R(6,10,2,16,'#5a3a20');R(1,3,12,8,'#3a5aa8');R(1,3,12,2,'#5a7ac8');R(2,5,10,1,'#2a4080');R(11,1,2,5,'#d83a2a');return outline(c,'#141418');}
/* tool heads by tier: 1 Stone, 2 Copper, 3 Iron */
export const TIERCOL={1:['#7e7a70','#b0ab9e'],2:['#9a4e22','#e0904e'],3:['#7a8494','#cfd6e0'],4:['#8a94a8','#eef2f8'],5:['#a8801e','#f6d66a']};
export function toolIcon(k,tier){const c=cv(16,16),g=c.getContext('2d'),R=RP(g),tc=TIERCOL[tier||3];
  if(k==='hand'){ell(g,8,9,5,5,'#f6cfa4');R(4,3,2,6,'#f6cfa4');R(7,2,2,6,'#f6cfa4');R(10,3,2,6,'#f6cfa4');R(12,7,2,4,'#f6cfa4');R(6,9,4,1,'#d99f78');}
  else if(k==='hoe'){for(let i=0;i<11;i++)R(3+i,13-i,2,2,'#8a5a30');R(10,2,5,3,tc[1]);R(13,2,2,6,tc[0]);}
  else if(k==='pick'){for(let i=0;i<11;i++)R(3+i,13-i,2,2,'#8a5a30');for(let i=0;i<6;i++){R(6+i*1.6|0,4-Math.round(Math.sin(i/5*Math.PI)*2),2,2,tc[0]);}R(5,4,2,3,tc[1]);R(14,7,2,3,tc[1]);R(8,1,5,2,tc[1]);}
  else if(k==='rod'){for(let i=0;i<13;i++)R(2+i,14-i,1,2,i<4?'#5a3a20':'#c8a060');R(4,11,2,2,'#4a4e58');R(14,1,1,9,'#e8e0d0');R(13,10,3,2,'#d83a2a');R(13,10,3,1,'#ffffff');}
  else if(k==='axe'){for(let i=0;i<10;i++)R(3+i,13-i,2,2,'#8a5a30');R(8,2,4,3,tc[0]);R(11,0,4,8,tc[0]);R(12,1,2,6,tc[1]);R(14,0,1,8,tc[1]);}
  else if(k==='sickle'){R(3,12,2,4,'#8a5a30');R(4,11,2,2,'#8a5a30');for(let t=0;t<=1;t+=.06){const a=t*2.7;R(5+Math.sin(a)*6,10-(1-Math.cos(a))*4.2,2,1,t>.8?'#eef2f6':tc[1]);}}
  else if(k==='can'){R(3,6,8,7,'#4a8ac8');R(3,6,8,2,'#7ab0e8');R(11,7,4,2,'#3a6aa8');R(14,5,2,2,'#3a6aa8');R(5,3,4,3,'#2a5a98');R(6,4,2,1,'#0f1f3a');}
  else{R(3,4,10,10,k==='lobak'?'#e8dcc0':k==='labu'?'#f0d8a8':'#e8c0a0');R(3,4,10,2,'#c8b490');R(6,2,4,2,'#a08460');ell(g,8,10,3,3,CROP[k]?CROP[k].col:'#d83a2a');if(k==='lobak'){R(7,6,1,2,'#4a8a30');R(9,6,1,2,'#4a8a30');}else R(7,7,2,1,'#3f7a2c');}
  return outline(c,'#1a1410');}

/* ================= MONSTER, LATAR TEMPUR, IKON BARANG ================= */
export function monSpr(type,f){if(NEW_ART[type])return NEW_ART[type](f);if(EVO[type])return evoSpr(type,f);if(BOSS_ART[type])return BOSS_ART[type](f);const c=cv(48,48),g=c.getContext('2d'),R=RP(g),q=f?1:0,O='#1b1426';
  const eye=(x,y,w,h)=>{R(x,y,w,h,O);R(x,y,Math.max(1,w-1),2,'#3a2c58');R(x,y,2,2,'#fff');R(x+w-1,y+h-2,1,1,'#b8c8ff');};
  if(type==='mochi'){// slime kenyal dengan pucuk daun
    ell(g,24,43,17,3,'#17705f');ell(g,24,34+q,19+q,12-q,'#1f8a78');ell(g,24,32+q,18+q,11-q,'#3cc4a6');ell(g,24,27+q,14+q,10-q,'#4fd6b6');
    ell(g,24,18+q*2,6,6,'#4fd6b6');ell(g,26,13+q*2,3,4,'#4fd6b6');ell(g,27,37+q,10,5,'#86eed4');ell(g,15,24+q,4,3,'#c8fff0');R(11,30+q,2,2,'#e8fff8');ell(g,20,19+q*2,2,1.6,'#a8f6e0');
    R(24,5+q*2,2,7,'#2f7a2a');ell(g,30,5+q*2,5,3,'#5ab83a');ell(g,31,4+q*2,3,1.6,'#8cdc56');ell(g,19,7+q*2,4,2.4,'#4aa634');R(27,5+q*2,6,1,'#2f7a2a');
    eye(26,27+q,4,6);eye(35,27+q,4,6);ell(g,23,36+q,2.6,1.5,'#f79ab4');ell(g,41,35+q,2,1.4,'#f79ab4');R(30,36+q,1,1,'#16584c');R(31,37+q,2,1,'#16584c');R(33,36+q,1,1,'#16584c');
    for(let i=0;i<5;i++)R(8+i*7+(i%2),40+q-(i%2),2,1,'#17705f');}
  else if(type==='jamoo'){// jamur berjalan bertopi merah
    ell(g,18,45,5.5,2.6,'#8a744e');ell(g,31,45,5.5,2.6,'#8a744e');ell(g,18,44,4.5,2,'#b8a076');ell(g,31,44,4.5,2,'#b8a076');
    ell(g,24,36,10.5,9,'#d8c49c');ell(g,25,35,9,8,'#f0e2c2');ell(g,26,33,6,5,'#fbf4e0');R(12,35,3,5,'#e6d4ae');R(34,36,3,5,'#d8c49c');R(11,39,3,2,'#c8b488');R(35,40,3,2,'#c8b488');
    ell(g,24,20+q,21.5,13-q,'#8a1e1a');ell(g,24,19+q,20.5,12.5-q,'#b83028');ell(g,23,17+q,18,10-q,'#d4483c');ell(g,19,13+q,12,6-q,'#e8685c');ell(g,15,11+q,5,2.4,'#f69a8c');
    ell(g,24,27+q,19,3.6,'#7a1a18');ell(g,24,28+q,16,2.4,'#ead8b4');for(let x=10;x<39;x+=3)R(x,27+q,1,3,'#c8b088');
    for(const [x,y,rx,ry] of [[11,17,3.6,3],[24,9,5,3.6],[36,15,3.6,2.8],[17,22,2.2,1.6],[31,21,2.4,1.8],[38,22,1.6,1.2]]){ell(g,x,y+q,rx,ry,'#e8d8c4');ell(g,x-.6,y+q-.6,rx-.8,ry-.8,'#fffaf0');}
    R(23,3+q,2,4,'#2f7a2a');ell(g,27,3+q,3,1.8,'#5ab83a');
    eye(22,32,3,5);eye(30,32,3,5);R(21,30,4,1,'#8a6a48');R(30,30,4,1,'#8a6a48');ell(g,19,39,2.2,1.3,'#f79ab4');ell(g,35,39,2,1.3,'#f79ab4');R(25,39,1,1,'#7a4a3a');R(26,40,3,1,'#7a4a3a');R(29,39,1,1,'#7a4a3a');}
  else if(type==='batto'){// cave bat
    const w=q?6:0;for(let i=0;i<14;i++){R(10-i*.6|0,18+i*.5-w*(1-i/14)|0,8,2,'#4a2a6a');R(30+i*.6|0,18+i*.5-w*(1-i/14)|0,8,2,'#4a2a6a');}
    for(const s2 of [-1,1]){for(let i=0;i<3;i++)R(24+s2*(10+i*4)-1,26-w/2+i,2,6,'#2a1a3e');}
    ell(g,24,26,9,9,'#5a3a7e');ell(g,23,24,7,6,'#7a52a8');R(17,13,4,6,'#5a3a7e');R(27,13,4,6,'#5a3a7e');R(18,14,2,3,'#c88ab8');R(28,14,2,3,'#c88ab8');
    eye(19,22,4,5);eye(26,22,4,5);R(21,30,1,2,'#fff');R(26,30,1,2,'#fff');R(22,30,4,1,'#2a1a3e');ell(g,24,36,3,2,'#4a2a6a');}
  else if(type==='pebble'){// little rock golem
    ell(g,15,45,6,2.4,'#5a5650');ell(g,33,45,6,2.4,'#5a5650');R(11,38,8,7,'#6a665e');R(29,38,8,7,'#6a665e');
    ell(g,24,30,15,13,'#6e6a62');ell(g,22,28,13,11,'#8e897e');ell(g,19,24,7,5,'#a8a294');R(16,34,6,3,'#5a5650');R(28,22,5,3,'#5a5650');
    ell(g,9,32+q,4,6,'#7a766c');ell(g,39,32-q,4,6,'#7a766c');ell(g,24,17,8,3,'#4e8a32');ell(g,22,16,4,2,'#7cb046');
    R(18,26,4,3,'#ffb030');R(27,26,4,3,'#ffb030');R(19,26,2,1,'#fff0a0');R(28,26,2,1,'#fff0a0');R(21,33,6,1,'#3a3630');}
  else if(type==='lumoth'){// glowing moon moth (rare, night)
    const w=q?3:0;ell(g,12,20-w,11,9,'#c8d8ff');ell(g,36,20-w,11,9,'#c8d8ff');ell(g,12,20-w,8,6,'#e8f0ff');ell(g,36,20-w,8,6,'#e8f0ff');ell(g,13,33+w,8,6,'#a8b8f0');ell(g,35,33+w,8,6,'#a8b8f0');
    for(const [x,y] of [[10,18],[38,18],[12,32],[36,32]])ell(g,x,y-(y<30?w:-w),2.5,2.5,'#7ac8ff');
    ell(g,24,27,5,12,'#f0e8c8');ell(g,24,24,4,8,'#fffbe8');R(21,12,1,5,'#f0e8c8');R(27,12,1,5,'#f0e8c8');ell(g,20,11,2,1.5,'#fff0a0');ell(g,28,11,2,1.5,'#fff0a0');
    eye(21,19,3,4);eye(25,19,3,4);for(let i=0;i<3;i++)R(22,31+i*3,5,1,'#d8c8a0');}
  else if(type==='thornfox'){// ember fox (epic, dusk)
    ell(g,9,32,7,4,'#e8662a');ell(g,6,29,4,3,'#ffb050');R(3,26,3,3,'#fff0c0');
    ell(g,24,35,12,8,'#d8541e');ell(g,25,34,10,6,'#f07a34');ell(g,26,38,6,4,'#fff0dc');for(const x of [16,21,28,33])R(x,40,4,6,'#a83a14');
    ell(g,33,22,9,8,'#e8662a');ell(g,34,21,7,6,'#f07a34');ell(g,39,26,4,3,'#fff0dc');R(42,25,2,2,'#2a1410');
    R(27,8,4,8,'#d8541e');R(36,8,4,8,'#d8541e');R(28,10,2,5,'#ffb050');R(37,10,2,5,'#ffb050');
    for(const [x,y] of [[18,26],[23,25],[28,27]]){R(x,y,2,4,'#3a6a22');R(x+1,y-2,1,2,'#6a9e36');}
    eye(31,19,3,4);eye(36,19,3,4);for(let i=0;i<4;i++)R(8+i*2,22-i*2,2,2,i%2?'#ffd060':'#ff9a3a');}
  else if(type==='glimmer'){// crystal slime (rare, deep mine)
    ell(g,24,43,16,3,'#4a6a8a');ell(g,24,34+q,18,11-q,'#5a9ac8');ell(g,24,32+q,16,10-q,'#8ad0f0');ell(g,22,28+q,10,6,'#c8f4ff');
    for(const [x,y,h] of [[14,22,8],[24,14,12],[33,20,9],[19,17,7],[30,15,8]]){for(let i=0;i<h;i++)R(x-Math.round((h-i)/4),y+q+i,Math.max(1,Math.round((h-i)/2)),1,i<2?'#ffffff':'#9ae8ff');}
    eye(19,30+q,3,5);eye(28,30+q,3,5);R(22,37+q,4,1,'#2a4a6a');}
  else if(type==='magmole'){// lava mole (epic, deep mine)
    ell(g,24,40,18,6,'#3a2a24');ell(g,24,32,16,13,'#5a3a2e');ell(g,24,30,14,11,'#7a4a38');ell(g,20,25,6,4,'#9a6248');
    for(const [x,y] of [[14,26],[33,24],[24,19],[30,33],[17,35]]){ell(g,x,y,2.6,1.8,'#ff7a1e');R(x-1,y-1,2,1,'#ffe080');}
    ell(g,24,36,6,4,'#e8a0a0');R(23,35,2,1,'#3a1410');ell(g,8,40,5,3,'#5a3a2e');ell(g,40,40,5,3,'#5a3a2e');for(let i=0;i<3;i++){R(4+i*2,41,1,3,'#f0e0c0');R(40+i*2,41,1,3,'#f0e0c0');}
    R(17,27,4,1,'#1b1426');R(27,27,4,1,'#1b1426');}
  else if(type==='aurelion'){// golden dawn deer (legendary)
    for(const x of [14,19,29,34])R(x,34,3,12,'#c89a3a');ell(g,24,30,13,8,'#e8b84a');ell(g,24,29,11,6,'#f6d66a');ell(g,22,32,6,3,'#fff4c8');
    ell(g,36,18,6,6,'#e8b84a');ell(g,38,20,4,3,'#fff4c8');R(33,22,4,8,'#e8b84a');
    for(let i=0;i<8;i++){R(33-i,10-i*.6|0,1,2,'#fff8d8');R(38+i*.6|0,9-i,1,2,'#fff8d8');}R(30,6,2,1,'#fff8d8');R(41,3,2,1,'#fff8d8');R(27,5,2,1,'#fff8d8');R(43,6,1,2,'#fff8d8');
    eye(35,16,3,4);R(41,20,2,1,'#7a4a2a');for(let i=0;i<6;i++){const a=i*1.05;R(24+Math.cos(a)*17|0,29+Math.sin(a)*12|0,2,2,'#fff0a0');}ell(g,10,28,3,2,'#fff4c8');}
  else if(type==='crab'){// cave crab (water monster)
    for(let i=0;i<3;i++){R(8+i*3,36+i*2,6,2,'#a8361e');R(34-i*3,36+i*2,6,2,'#a8361e');}
    ell(g,24,33,14,9,'#c8462a');ell(g,23,31,12,7,'#e0603a');ell(g,20,29,5,3,'#f4906a');
    ell(g,8,24-q*2,6,5,'#c8462a');ell(g,40,24-q*2,6,5,'#c8462a');R(5,18-q*2,5,4,'#e0603a');R(38,18-q*2,5,4,'#e0603a');R(8,20-q*2,2,3,'#1b1426');R(39,20-q*2,2,3,'#1b1426');
    R(19,18,2,8,'#c8462a');R(27,18,2,8,'#c8462a');ell(g,20,17,3,3,'#f0ece0');ell(g,28,17,3,3,'#f0ece0');R(20,16,2,2,'#1b1426');R(28,16,2,2,'#1b1426');
    R(21,36,6,1,'#7a1e10');ell(g,15,35,2,1.2,'#f79ab4');ell(g,33,35,2,1.2,'#f79ab4');}
  else{// kelinci bertanduk berbulu lebat
    ell(g,8,36,4.5,4.5,'#e6d8c0');ell(g,7,35,3,3,'#fffaf0');ell(g,15,45,7,2.6,'#b8a888');ell(g,31,45,6,2.6,'#b8a888');ell(g,15,44,6,2,'#ddd0b6');ell(g,31,44,5,2,'#ddd0b6');
    ell(g,22,35,15,11,'#d8c8ac');ell(g,23,34,14,10,'#eadcc4');ell(g,24,32,12,8,'#f6ecd8');ell(g,15,30,4.5,3,'#d2b488');ell(g,32,39,7,6,'#fffaf0');
    for(let i=0;i<6;i++)R(27+i*2,43-(i%2),2,2,'#fffaf0');
    ell(g,23,11+q,3.8,9.5,'#d8c8ac');ell(g,23,12+q,1.8,6.5,'#f4a0b4');ell(g,31,9+q,4,10,'#f6ecd8');ell(g,31,10+q,2,7,'#f8b4c4');R(30,4+q,2,3,'#fffaf0');
    ell(g,32,25,11.5,9.5,'#eadcc4');ell(g,32,24,10.5,8.5,'#f6ecd8');ell(g,37,29,5.5,4.2,'#fffaf0');ell(g,27,20,4,2.6,'#fffaf0');
    R(38,13,4,6,'#c8962a');R(38,13,2,6,'#e8c25a');R(39,9,3,4,'#f0d070');R(40,6,2,3,'#fff0b0');R(41,4,1,2,'#fffbe0');R(38,16,4,1,'#9a7420');R(39,12,3,1,'#b8902a');
    eye(32,22,3,5);eye(39,22,3,5);R(42,27,2,2,'#e87a8e');R(42,27,1,1,'#ffb0c0');R(41,30,1,1,'#7a4a3a');R(42,31,2,1,'#7a4a3a');ell(g,35,30,2.4,1.4,'#f79ab4');
    R(44,28,3,1,'#c8b89c');R(44,30,3,1,'#c8b89c');}
  return outline(c,O);}
export function heroFace(){const c=cv(18,18),g=c.getContext('2d');g.drawImage(HERO.down.idle[0],7,3,18,18,0,0,18,18);return c;}
export function cmdIcon(k){const c=cv(12,12),g=c.getContext('2d'),R=RP(g);
  if(k==='atk'){for(let i=0;i<7;i++)R(4+i,7-i,2,2,'#eef3f8');R(2,8,4,1,'#e8c25a');R(4,6,1,5,'#e8c25a');R(1,10,2,2,'#8a5a30');}
  else if(k==='skill'){R(5,0,2,12,'#ffe36a');R(0,5,12,2,'#ffe36a');R(2,2,8,8,'rgba(255,227,106,.35)');R(4,4,4,4,'#fff8d0');}
  else if(k==='item'){R(2,4,8,7,'#b8784a');R(2,4,8,2,'#d89a68');R(4,1,4,3,'#8a5a30');R(5,2,2,2,'#1b1426');R(5,7,2,2,'#e8c25a');}
  else if(k==='food'){ell(g,6,7,4,4,'#e84a3a');R(4,5,2,2,'#ff9a8a');R(5,1,2,3,'#3f8a30');R(7,2,3,1,'#5ab83a');}
  else if(k==='def'){R(2,1,8,6,'#8aa8d8');R(3,7,6,2,'#8aa8d8');R(4,9,4,1,'#8aa8d8');R(5,10,2,1,'#8aa8d8');R(2,1,4,6,'#b8d0f0');R(5,3,2,4,'#e8c25a');}
  else if(k==='run'){R(2,7,7,3,'#c8a070');R(7,5,3,5,'#c8a070');R(2,10,9,1,'#6a4424');R(0,3,3,1,'#fff');R(0,6,2,1,'#fff');R(1,9,1,1,'#fff');}
  else if(k==='back'){R(1,5,10,2,'#e8e0d0');R(2,4,1,4,'#e8e0d0');R(3,3,1,6,'#e8e0d0');R(4,2,1,8,'#e8e0d0');}
  else{ell(g,6,6,4,4,'#e9cc7a');R(5,5,2,2,'#fff8d0');}
  return outline(c,'#1b1426');}
/* battle backgrounds, painted at the battle canvas size (456×256 since the 70% battle view) */
export function battleBG(kind,W=456,H=256){const c=cv(W,H),g=c.getContext('2d'),R=RP(g),hz=Math.round(H*.322),cy=Math.round(H*.61),rx=W*.47,ry=H*.167;
  if(kind==='wreck'){const top=Math.round(H*.4);for(let y=0;y<top;y++){g.fillStyle=mixs('#05080c','#14262a',y/top);g.fillRect(0,y,W,1);}
    for(let i=0;i<9;i++){const x=Math.round(i*W/8+hsh(i,1,3)*20-10);R(x,0,10,top+4,'#1c1814');R(x+1,0,2,top+4,'#2e261e');R(x+8,0,2,top+4,'#100c0a');}
    for(let i=0;i<5;i++){const y=Math.round(10+i*14+hsh(i,2,3)*6);R(0,y,W,5,'#241e18');R(0,y,W,1,'#3a3026');}
    for(let i=0;i<4;i++){const x=Math.round(40+i*120+hsh(i,4,3)*30);for(let k=0;k<top;k++)R(x+Math.round(Math.sin(k*.15)*3),k,2,1,'rgba(150,230,220,.35)');}
    for(let i=0;i<14;i++){const x=hsh(i,5,3)*W,y=hsh(i,6,3)*top*.8;R(x,y,2,2,'#5af0c0');}
    const fl=Math.round(H*.37);texFill(g,0,fl,W,H-fl,['#1e1a16','#2a241e','#362e26','#423830'],5,18,(x,y,w,h)=>y/h*.3-.1);
    for(let y=fl;y<H;y+=7){R(0,y,W,1,'#14100c');}for(let i=0;i<40;i++){const x=hsh(i,7,3)*W,y=fl+hsh(i,8,3)*(H-fl);R(x,y,1,7,'#14100c');}
    for(let i=0;i<9;i++){const x=hsh(i,9,3)*W,y=fl+12+hsh(i,10,3)*(H-fl-20);if(Math.hypot((x-W/2)/rx,(y-cy)/ry)<.8)continue;ell(g,x,y,12+hsh(i,11,3)*16,3+hsh(i,12,3)*3,'rgba(70,150,150,.55)');ell(g,x-3,y-1,5,1,'rgba(190,255,250,.5)');}
    for(let y=fl;y<fl+6;y++)for(let x=0;x<W;x++)if(bay(x,y)<(fl+6-y)/7){g.fillStyle='rgba(0,0,0,.55)';g.fillRect(x,y,1,1);}
    return c;}
  if(kind==='ruins'){for(let y=0;y<hz;y++){g.fillStyle=mixs('#6a86b0','#c4cede',y/hz);g.fillRect(0,y,W,1);}
    for(let i=0;i<7;i++){const x=Math.round(10+i*70+hsh(i,1,5)*20),h=40+hsh(i,2,5)*50,w=16;R(x,hz-h,w,h+6,'#656874');R(x+2,hz-h,4,h+6,'#80838e');R(x-3,hz-h-6,w+6,6,'#4a4c58');if(i%2)R(x+3,hz-h+12,10,3,'#4e8a32');}
    texFill(g,0,hz,W,H-hz,['#4a4c58','#5b5e6a','#70737e','#868892'],11,20,(x,y,w,h)=>y/h*.3-.1);
    for(let y=hz+6;y<H;y+=12)for(let x=((y/12)%2)*14;x<W;x+=28){R(x,y,27,1,'#3a3c46');R(x,y,1,12,'#3a3c46');}
    for(let i=0;i<30;i++){const x=hsh(i,3,5)*W,y=hz+4+hsh(i,4,5)*(H-hz-8);R(x,y,3,2,'#5f7a5c');}
    for(let y=hz;y<hz+6;y++)for(let x=0;x<W;x++)if(bay(x,y)<(hz+6-y)/8){g.fillStyle='rgba(20,24,40,.45)';g.fillRect(x,y,1,1);}
    return c;}
  if(kind==='cave'){const top=Math.round(H*.39);for(let y=0;y<top;y++){g.fillStyle=mixs('#14121a','#3a3630',y/top);g.fillRect(0,y,W,1);}
    texFill(g,0,0,W,top,['#1a1820','#24222a','#2e2a30','#3a3632'],9,14,(x,y)=>y/top*.6);
    for(let i=0;i<32;i++){const x=hsh(i,1,5)*W,h=6+hsh(i,2,5)*26;for(let y=0;y<h;y++)R(Math.round(x+y*.15),y,Math.max(1,Math.round(4-y/h*4)),1,'#2a2630');}
    for(let i=0;i<13;i++){const x=Math.round(hsh(i,3,5)*W),y=Math.round(top*.43+hsh(i,4,5)*top*.43);R(x,y,2,4,'#7ad8f0');R(x+1,y-2,1,2,'#c8f4ff');}
    const fl=Math.round(H*.355);texFill(g,0,fl,W,H-fl,['#3a3630','#4a453c','#5a5448','#6a6456','#7a7464'],7,22,(x,y,w,h)=>y/h*.3-.1);
    for(let y=fl;y<fl+6;y++)for(let x=0;x<W;x++)if(bay(x,y)<(fl+6-y)/7){g.fillStyle='rgba(10,8,14,.5)';g.fillRect(x,y,1,1);}
    for(let i=0;i<20;i++){const x=hsh(i,6,5)*W,y=fl+8+hsh(i,7,5)*(H-fl-14);if(Math.hypot((x-W/2)/rx,(y-cy)/ry)<.9)continue;ell(g,x,y,5+hsh(i,8,5)*6,3,'#5a5448');ell(g,x-1,y-1,3,1.6,'#7a7464');}
    return c;}
  for(let y=0;y<hz-2;y++){g.fillStyle=mixs('#5a9ad8','#cfe6ee',y/(hz-2));g.fillRect(0,y,W,1);}
  const f=bgForest();g.drawImage(f,0,0,640,128,0,hz-36,W,40);
  const P=pineTex(31,0);for(let i=0;i<12;i++){const x=-10+i*41+hsh(i,1,7)*10,s=.36+hsh(i,2,7)*.14;g.drawImage(P,Math.round(x),Math.round(hz+4-P.height*s),Math.round(P.width*s),Math.round(P.height*s));}
  texFill(g,0,hz,W,H-hz,['#3a6020','#466e24','#527c2a','#628c30','#749e3a','#88b048'],7,26,(x,y,w,h)=>y/h*.25-.1);
  const im=g.getImageData(0,hz,W,H-hz),d=im.data,DI=['#83583a','#946844','#a87a50'].map(hex);
  for(let y=0;y<H-hz;y++)for(let x=0;x<W;x++){const e=Math.hypot((x-W/2)/rx,(y+hz-cy)/ry)+(vnoise(x*.12,y*.2,4)-.5)*.4;if(e<.72){const k=DI[Math.min(2,Math.floor(fbm(x*.1,y*.1,2)*3+bay(x,y)*.6))],i=(y*W+x)*4;d[i]=k[0];d[i+1]=k[1];d[i+2]=k[2];}}
  g.putImageData(im,0,hz);
  for(let i=0;i<100;i++){const x=Math.round(hsh(i,1,9)*W),y=Math.round(hz+4+hsh(i,2,9)*(H-hz-8));if(Math.hypot((x-W/2)/rx,(y-cy)/ry)<.8)continue;R(x,y,1,3,'#3a6a22');R(x+1,y+1,1,2,'#8cc650');R(x+2,y,1,3,'#4f8a2e');}
  for(let y=hz;y<hz+6;y++)for(let x=0;x<W;x++)if(bay(x,y)<(hz+6-y)/8){g.fillStyle='rgba(20,40,20,.45)';g.fillRect(x,y,1,1);}
  return c;}
const MEALIC={'Grilled Fish':['plate'],'Fisherman’s Stew':['bowl','#c87a4a'],'Golden Eel Bowl':['bowl','#e8b84a'],'Turnip Stew':['bowl','#e8dcc0'],'Tomato Soup':['bowl','#d8453a'],'Pumpkin Pie':['pie','#e8862a'],'Harvest Roast':['plate'],
  'Rye Roll':['bun','#8a5a30',3.5],'Pumpkin Bread':['bun','#d88a3a',4],'Tomato Focaccia':['bun','#e0b060',3,'#d83a2a'],'Sweet Turnip Bun':['bun','#f0d8a0',4,'#ffffff'],
  'Forest Mushroom Soup':['bowl','#a8743c'],'Garlic Fried Porcini':['plate'],'Herb-Crusted Trout':['plate'],'Berry Tart':['pie','#b82a4a'],'Mountain Herb Stew':['bowl','#7a9a4a'],'Glowcap Broth':['bowl','#5ad8e8'],'Sea Lavender Tea':['bowl','#b8a0e8'],'Edelweiss Honey Cake':['pie','#f4ecd8'],'Mystery Mush':['bowl','#6a6a3a']};
export const FISHIC={'Mackerel':['#3a6a8a','#c8dce8',.95],'Sea Bass':['#6a7a8a','#e0e4e8',1.15],'Red Snapper':['#c8483a','#f8c0a8',1.15],'Abyss Lanternfish':['#1a2a4a','#7af0ff',1],'Moonscale Arowana':['#c8d0f0','#ffffff',1.35],'Ancient Sturgeon':['#5a5048','#b8a890',1.45],'Minnow':['#a8b8c0','#e0e8ec',.7],'River Trout':['#8a9a6a','#d8b0a0',1],'Silver Carp':['#b8c4d4','#f0f4f8',1.1],'Golden Eel':['#c8961e','#f6d66a',1.2,1],
  'Pond Perch':['#6a8a3a','#c8d070',.9],'Mud Catfish':['#6a5a44','#a89070',1.1],'Lily Koi':['#f0f0e8','#e8662a',1.05],'Ice Char':['#7a9ab8','#e8a0a0',1],'Crystal Pike':['#8ad0e8','#f0fcff',1.2],'Glowfin':['#5ac8e8','#e8fcff',.9],'Prism Koi':['#e8c8ff','#7ad8f0',1.15]};
export const OREIC={'Stone':['#8a8478','#b0aa9c'],'Copper Ore':['#7a6a5a','#e0904e'],'Iron Ore':['#6a6a72','#cfd6e0'],'Silver Ore':['#70788a','#f4f8ff'],'Gold Ore':['#7a6a4a','#f6d66a'],'Diamond':['#5a6a7a','#9ae8ff']};
function fishPx(g,R,n){const [a,b,len,eel]=FISHIC[n],L=Math.round(5*len);if(eel){for(let x=1;x<15;x++)R(x,8+Math.round(Math.sin(x*.8)*1.2),1,3,x%2?a:b);R(13,7,1,1,'#1a1410');return;}
  ell(g,7,8,L,3.4,a);ell(g,7,9,L-1,1.8,b);R(7+L,6,3,5,a);R(8+L,5,2,1,a);R(8+L,11,2,1,a);R(7-L+2,7,1,1,'#1a1410');R(6,5,3,1,b);}
export function itemIcon(n){const ck=Object.keys(CROP).find(k=>CROP[k].name===n||CROP[k].name+' Seeds'===n);if(ck&&!['lobak','tomat','labu'].includes(ck)){if(n.endsWith(' Seeds'))return toolIcon(ck);const c=cv(16,16);c.getContext('2d').drawImage(cropSpr(ck,3),0,-3);return outline(c,'#1a1410');}const qm=/^(Fine|Gourmet) (.+)$/.exec(n);if(qm)return itemIcon(qm[2]);if(FORAGE_ART[n])return forageSpr(n);const k={'Turnip':['crop','lobak'],'Tomato':['crop','tomat'],'Turnip Seeds':['tool','lobak'],'Tomato Seeds':['tool','tomat'],'Pumpkin':['crop','labu'],'Pumpkin Seeds':['tool','labu'],'Hoe':['tool','hoe'],'Watering Can':['tool','can']}[n];
  const tt=/^(Stone|Copper|Iron|Silver|Gold) (Axe|Hoe|Pickaxe)$/.exec(n);if(tt)return toolIcon(tt[2]==='Pickaxe'?'pick':tt[2].toLowerCase(),['','Stone','Copper','Iron','Silver','Gold'].indexOf(tt[1]));
  if(k&&k[0]==='tool')return toolIcon(k[1]);const c=cv(16,16),g=c.getContext('2d'),R=RP(g);
  if(k){const s=cropSpr(k[1],3);g.drawImage(s,0,-2);return c;}
  if(n==='Healing Potion'){ell(g,8,10,5,5,'#d8453a');ell(g,7,9,2,2,'#ff9a8a');R(6,2,4,4,'#e8e0d0');R(5,1,6,2,'#8a5a30');}
  else if(n==='Honey Bread'){ell(g,8,9,6,4,'#e0a050');ell(g,7,8,4,2,'#f0c070');R(5,7,1,3,'#8a4a20');R(8,7,1,3,'#8a4a20');R(11,7,1,3,'#8a4a20');}
  else if(n==='Lantern'){R(5,5,6,8,'#ffd65a');R(6,6,2,5,'#fff4c0');R(4,4,8,1,'#2a2a32');R(4,13,8,1,'#2a2a32');R(7,1,2,3,'#2a2a32');R(7,5,1,8,'#2a2a32');}
  else if(n==='Iron Sword'){for(let i=0;i<9;i++)R(5+i,10-i,2,2,'#e6eef6');R(3,11,5,1,'#d9b14a');R(5,9,1,5,'#d9b14a');R(2,13,2,2,'#7a4a2a');}
  else if(n==='Hunter’s Bow'){for(let i=0;i<12;i++)R(4+Math.round(Math.sin(i/11*Math.PI)*5),2+i,2,1,'#8a5a30');R(4,2,1,12,'#e8e0d0');R(2,8,11,1,'#c8c0b0');R(12,7,2,3,'#a8b0bc');}
  else if(n==='Wooden Shield'){ell(g,8,8,6,6,'#8a5a30');ell(g,8,8,4,4,'#a8743c');ell(g,8,8,1.5,1.5,'#a8b0bc');}
  else if(n==='Iron Helm'){ell(g,8,8,5,5,'#a8b0bc');R(3,8,10,5,'#8890a0');R(5,9,6,2,'#16181e');R(7,2,2,3,'#c84a4a');}
  else if(n==='Wheat Sack'){ell(g,8,10,6,5,'#c8a86a');ell(g,7,9,4,3,'#dcc08a');R(6,2,4,4,'#b8985a');R(5,5,6,1,'#7a5a30');R(6,9,1,3,'#e8c25a');R(8,8,1,4,'#e8c25a');R(10,9,1,3,'#e8c25a');}
  else if(n==='Flour'){R(3,4,10,10,'#f4f0e6');R(3,4,10,2,'#d8d2c2');R(5,2,6,2,'#c8c0ae');R(5,8,6,3,'#8ab0d8');R(6,9,4,1,'#fff');}
  else if(n==='Woodcutter’s Axe'){for(let i=0;i<10;i++)R(4+i,12-i,2,2,'#8a5a30');R(9,2,5,5,'#a8b0bc');R(9,2,2,5,'#d8e0ea');}
  else if(FISHIC[n])fishPx(g,R,n);
  else if(OREIC[n]){const [a,b]=OREIC[n];ell(g,8,9,6,5,a);ell(g,7,8,4,3,mixs(a,'#ffffff',.2));for(const [x,y] of [[5,7],[9,6],[10,10],[6,11],[8,9]])R(x,y,n==='Diamond'?2:1,n==='Diamond'?2:1,b);}
  else if(n==='Fishing Rod')return toolIcon('rod');
  else if(n==='Kraken Heart'){ell(g,8,9,5,5,'#7a1a3a');ell(g,7,8,3,3,'#c83a5a');R(6,6,2,2,'#ff9ab0');for(let i=0;i<3;i++)R(4+i*3,13,1,2+i%2,'#5a1a4a');}
  else if(n==='Tidebreaker Trident'){for(let i=0;i<12;i++)R(3+i,13-i,2,1,'#8a6a3a');R(11,2,1,5,'#7ad8f0');R(13,1,1,5,'#c8f4ff');R(15,3,1,4,'#7ad8f0');R(11,6,5,1,'#5ab0d0');}
  else if(n==='Thornback Tusk'){for(let i=0;i<10;i++)R(3+i,12-Math.round(Math.sin(i/9*2.6)*7),3,2,i<2?'#c8b48a':'#f4ecd8');}
  else if(n==='Golem Core'){ell(g,8,8,6,6,'#5e5e66');ell(g,8,8,4,4,'#ff7a1e');ell(g,8,8,2,2,'#ffe080');}
  else if(n==='Wyrm Scale'){ell(g,8,8,6,7,'#8ad0f0');ell(g,7,7,4,5,'#c8f4ff');R(8,3,1,10,'#b89af0');}
  else if(n==='Tusk Spear'){for(let i=0;i<11;i++)R(3+i,13-i,2,2,'#8a5a30');R(11,1,4,4,'#f4ecd8');R(13,1,2,6,'#f4ecd8');}
  else if(n==='Golem Plate'){R(3,3,10,11,'#7a7a84');R(4,4,8,9,'#9aa0ac');ell(g,8,8,2,2,'#ff7a1e');R(3,3,10,1,'#c8ced8');}
  else if(n==='Wyrmscale Blade'){for(let i=0;i<9;i++)R(5+i,10-i,2,2,'#9ae8ff');R(3,11,5,1,'#b89af0');R(5,9,1,5,'#b89af0');R(2,13,2,2,'#5a3a7a');}
  else if(MEALIC[n]){const M=MEALIC[n];if(M[0]==='bowl'){ell(g,8,11,6,3,'#d8d0c0');R(2,10,12,3,'#b0a690');ell(g,8,10,5,2,M[1]);R(6,3,1,3,'#e8ecf4');R(9,2,1,4,'#e8ecf4');}
    else if(M[0]==='pie'){ell(g,8,10,7,4,'#b8783a');ell(g,8,9,6,3,M[1]);R(5,8,1,1,'#f0c070');R(9,9,1,1,'#f0c070');R(11,7,1,1,'#f0c070');}
    else if(M[0]==='plate'){ell(g,8,11,7,3,'#e8e4dc');if(n==='Grilled Fish'||n==='Herb-Crusted Trout'){ell(g,8,9,5,2,'#a8743c');R(12,8,2,3,'#8a5a30');for(let i=0;i<3;i++)R(5+i*2,8,1,2,'#5a3a1a');}else{ell(g,5,9,2.5,2,'#f4f0ea');ell(g,10,9,2.5,2,'#d83a2a');ell(g,8,7,2.5,2,'#e8862a');}}
    else{ell(g,8,10,6,M[2]||4,M[1]);ell(g,7,8,3,1.5,'rgba(255,255,255,.35)');if(M[3])for(let i=0;i<4;i++)R(4+i*2,9+(i%2),1,1,M[3]);}}
  else if(/Egg$/.test(n)&&!EGGS_HATCH(n)){const gold=n.startsWith('Golden'),big=n.startsWith('Large');ell(g,8,9,big?5.4:4.6,big?6.4:5.6,gold?'#f0c840':'#f6eedc');ell(g,7,7,2,2.4,gold?'#fff2a0':'#ffffff');if(gold)R(10,5,1,1,'#ffffff');}
  else if(/Milk$/.test(n)&&n!=='Milk Bucket'){const gold=n.startsWith('Golden'),big=n.startsWith('Large');R(5,big?3:4,6,big?11:10,'#f4f4f0');R(5,big?3:4,6,2,gold?'#e8c040':'#8ab0d8');R(6,7,2,5,'#ffffff');R(6,big?1:2,4,2,'#c8ccd4');if(gold)R(9,9,1,1,'#f0c840');}
  else if(n==='Milk Bucket'){R(3,6,10,8,'#a8b0bc');R(3,6,10,2,'#d8dce2');R(4,8,8,1,'#eef2f6');R(2,4,1,4,'#6a7280');R(13,4,1,4,'#6a7280');R(3,3,10,1,'#6a7280');}
  else if(n==='Chicken Feed'||n==='Fodder'){ell(g,8,10,6,5,n==='Fodder'?'#8ab04a':'#c8a86a');ell(g,7,9,4,3,n==='Fodder'?'#a8d060':'#dcc08a');R(6,2,4,4,n==='Fodder'?'#6a8a3a':'#b8985a');if(n==='Chicken Feed')for(const [x,y] of [[6,10],[9,9],[10,12],[7,12]])R(x,y,1,1,'#e8c030');else for(let i=0;i<5;i++)R(4+i*2,5,1,4,'#5a8a30');}
  else if(n==='Sickle')return toolIcon('sickle',3);
  else if(n==='Oak Wood'){R(2,4,11,4,'#5a3618');R(2,4,11,1,'#8a5a2c');ell(g,13,6,2,2,'#c89a5a');R(13,6,1,1,'#7a4a24');R(4,9,11,4,'#6a4220');R(4,9,11,1,'#9a6a34');ell(g,14,11,2,2,'#d0a464');R(14,11,1,1,'#7a4a24');R(7,5,2,1,'#3a2410');R(8,10,3,1,'#3a2410');}
  else if(n==='Wood'){R(2,4,11,4,'#7a4a24');R(2,4,11,1,'#a8743c');ell(g,13,6,2,2,'#d8b078');R(13,6,1,1,'#a87a48');R(4,9,11,4,'#8a5a30');R(4,9,11,1,'#b8844a');ell(g,14,11,2,2,'#e0bc84');R(14,11,1,1,'#a87a48');}
  else{ell(g,8,9,5,5,'#c8a86a');}
  return outline(c,'#1a1410');}
export function crystalTex(){const c=cv(16,16),g=c.getContext('2d');texFill(g,0,0,16,16,['#3a8ac8','#5ab8e8','#9ae0ff','#e0f8ff'],4,4);return c;}
export function mushSpr(){const c=cv(16,14),g=c.getContext('2d'),R=RP(g);R(4,8,3,6,'#f2e6cc');ell(g,5,7,5,3.4,'#d8453a');R(3,5,1,1,'#fff');R(7,6,1,1,'#fff');R(11,10,2,4,'#f2e6cc');ell(g,12,9,3,2.2,'#e8a040');return outline(c,'#2a1a14');}
export function stumpTex(){const c=cv(24,24),g=c.getContext('2d');texFill(g,0,0,24,24,['#3a2414','#5a3a20','#76502f'],6,3,(x,y)=>Math.sin(x*1.5)*.2);return c;}

/* ================= INTERIOR ART ================= */
const SHELF_KIND={potion:['Healing Potion','Lantern','Turnip Seeds','Healing Potion','Tomato Seeds','Pumpkin Seeds','Healing Potion','Lantern'],bread:['Honey Bread','Honey Bread','Flour','Honey Bread','Wheat Sack','Honey Bread','Flour'],
  weapon:['Iron Sword','Wooden Shield','Hunter’s Bow','Iron Helm','Woodcutter’s Axe','Iron Sword','Wooden Shield'],pantry:['Turnip','Honey Bread','Tomato','Flour','Pumpkin','Wheat Sack','Healing Potion'],tools:['Hoe','Watering Can','Lantern','Wheat Sack','Woodcutter’s Axe','Flour']};
export function shelfTex(kind,w){const W=Math.round(w*24),H=54,c=cv(W,H),g=c.getContext('2d'),R=RP(g);R(0,0,W,H,'#3a2414');R(2,2,W-4,H-4,'#2a1a10');R(0,0,2,H,'#6a4424');R(W-2,0,2,H,'#4a2e18');R(0,0,W,2,'#7a5430');
  const L=SHELF_KIND[kind];let k=(w*7)|0;
  for(let r=0;r<3;r++){const by=17+r*18;R(2,by,W-4,2,'#8a5e34');R(2,by+2,W-4,1,'#4a2e18');
    if(kind==='books'){let x=4;while(x<W-8){const bw=3+(hsh(x,r,5)*3|0),bh=9+(hsh(x,r,6)*5|0),col=['#a83a3a','#3a5aa8','#3a8a4a','#c89a3a','#6a3a8a','#8a5a30','#d8d0c0'][hsh(x,r,7)*7|0];if(hsh(x,r,8)<.12){x+=5;continue;}R(x,by-bh,bw,bh,col);R(x,by-bh,1,bh,sh(col,1.3));R(x,by-bh+2,bw,1,'#e8c25a');x+=bw+1;}}
    else for(let x=4;x+16<W-2;x+=17){if(hsh(x,r,k)<.14)continue;g.drawImage(itemIcon(L[(k++)%L.length]),x,by-16);}}
  return c;}
export function rugTex(col){const c=cv(48,32),g=c.getContext('2d'),R=RP(g),D=sh(col,.7),Lc=sh(col,1.35);R(0,0,48,32,D);R(2,2,44,28,col);R(4,4,40,24,D);R(5,5,38,22,col);
  for(let x=8;x<40;x+=8){R(x,14,4,4,'#e8c25a');R(x+1,15,2,2,Lc);}for(let x=6;x<42;x+=4){R(x,7,2,1,Lc);R(x,24,2,1,Lc);}for(let x=0;x<48;x+=3){R(x,0,1,2,'#e8dcc0');R(x,30,1,2,'#e8dcc0');}return c;}
export function fireTex(f){const c=cv(16,16),g=c.getContext('2d'),R=RP(g);for(let x=1;x<15;x++){const h=4+Math.abs(Math.sin(x*1.3+f*2.1))*9*(1-Math.abs(x-8)/9);R(x,16-h,1,h,'#e8501a');R(x,16-h*.7,1,h*.7,'#ffa030');if(h>5)R(x,16-h*.4,1,h*.4,'#ffe890');}return c;}
export function eggSpr(){const c=cv(16,10),g=c.getContext('2d');ell(g,8,7,7,3,'#c8a050');ell(g,5,5,2,2.6,'#fff8ea');ell(g,10,5,2,2.6,'#f4e8d4');return outline(c,'#3a2a14');}

/* ---- W2: marked (choppable) trees and their stumps. The red ribbon round the trunk is the mark. ---- */
const MTP={birch:{L:['#24401c','#365c22','#4e7e2c','#6a9e36','#8cbe4a','#b4da6a'],T:['#f2eee2','#cfcabc','#8e897c'],w:6,cy:30,rx:24,ry:30,n:12},
  oak:{L:['#1a3016','#2a4a1e','#3c6424','#52802c','#6e9e36','#96c050'],T:['#8a6a44','#5e4428','#3a2a18'],w:9,cy:34,rx:32,ry:26,n:14},
  ironwood:{L:['#0c1a1e','#14303a','#1e4448','#2a5a56','#3a7466','#56907c'],T:['#7a7e88','#52565f','#30323a'],w:10,cy:32,rx:30,ry:30,n:14}};
export function markedTreeTex(kind){const P=MTP[kind],W=80,H=110,c=cv(W,H),g=c.getContext('2d'),R=RP(g),seed=kind.length*7+3;
  for(let y=50;y<H;y++){const w=P.w+Math.max(0,y-(H-10))*1.1;for(let x=-w/2;x<w/2;x++){const t=(x+w/2)/w;R(Math.round(W/2+x),y,1,1,t<.3?P.T[0]:t<.75?P.T[1]:P.T[2]);}}
  if(kind==='birch')for(let i=0;i<14;i++){const y=54+hsh(i,4,seed)*48|0,x=W/2-P.w/2+(hsh(i,5,seed)*(P.w-2)|0);R(x,y,2+(hsh(i,6,seed)*2|0),1,'#2a2622');}
  const B=[];for(let i=0;i<P.n;i++){const a=hsh(i,1,seed)*6.283,d=hsh(i,2,seed);B.push([W/2+Math.cos(a)*d*P.rx*.7,P.cy+Math.sin(a)*d*P.ry*.6,10+hsh(i,3,seed)*10]);}B.push([W/2,P.cy,Math.min(P.rx,P.ry)*.8]);
  const k=P.rx/P.ry;
  for(let y=0;y<H-36;y++)for(let x=0;x<W;x++){let best=-1;for(const b of B){const q=1-Math.hypot((x-b[0])/b[2],(y-b[1])/b[2]*k);if(q>best)best=q;}
    if(best<0||(best<.12&&hsh(x,y,seed)<(.12-best)*7))continue;const l=.55-(x-W/2)/W*.6-(y-P.cy)/70+(fbm(x*.25,y*.25,seed)-.5)*.9+best*.2;R(x,y,1,1,P.L[Math.max(0,Math.min(5,Math.floor(l*6+bay(x,y)-.5)))]);}
  const ry=H-26,tw=P.w+2,tx=Math.round(W/2-tw/2);R(tx,ry,tw,3,'#c8302a');R(tx,ry,tw,1,'#f06a4a');R(tx+tw-2,ry+3,2,5,'#c8302a');R(tx+tw,ry+4,1,4,'#9a2020');
  return c;}
export function stumpSpr(kind){const P=MTP[kind],c=cv(24,16),g=c.getContext('2d'),R=RP(g);
  R(5,5,14,10,P.T[1]);R(5,5,4,10,P.T[0]);R(15,5,4,10,P.T[2]);R(3,13,18,3,P.T[2]);
  ell(g,12,5,7,2.5,'#d8b47a');ell(g,12,5,4,1.4,'#b88a54');ell(g,12,5,1.5,.8,'#d8b47a');R(5,10,14,2,'#c8302a');R(5,10,14,1,'#f06a4a');
  return outline(c,'#1a1410');}

/* ---- W3: furniture icons (bag + carpenter) and the landscape painting ---- */
export function furnIcon(id){const c=cv(16,16),g=c.getContext('2d'),R=RP(g),W='#8a5a30',D='#4a2e1c';
  if(id==='table'){R(1,6,14,2,'#b8844a');R(2,8,2,6,D);R(12,8,2,6,D);}
  else if(id==='stool'){R(4,7,8,2,'#b8844a');R(5,9,2,5,D);R(9,9,2,5,D);}
  else if(id==='armchair'){R(3,3,10,6,'#7a3a5a');R(2,7,12,5,'#9a4a72');R(2,7,2,5,'#7a3a5a');R(12,7,2,5,'#7a3a5a');R(3,12,2,2,D);R(11,12,2,2,D);}
  else if(id==='bed2'){R(1,6,14,6,'#f0ece0');R(6,6,9,6,'#c84a4a');R(1,4,2,10,D);R(2,7,3,3,'#ffffff');}
  else if(id==='wardrobe'){R(3,1,10,14,'#7a4e2a');R(3,1,10,1,'#9a6a3a');R(8,2,1,12,D);R(6,7,1,2,'#e9cc7a');R(9,7,1,2,'#e9cc7a');}
  else if(id==='plant'){R(5,10,6,5,'#a85a34');ell(g,8,7,5,4,'#4e8a32');ell(g,7,6,2,2,'#7cb046');}
  else if(id==='barrel'){ell(g,8,8,5,6,W);R(3,5,10,1,'#4a4e58');R(3,11,10,1,'#4a4e58');}
  else if(id==='crate'){R(2,3,12,11,'#a8743c');R(2,3,12,1,'#c8945a');R(2,8,12,1,'#7a4a24');R(7,3,1,11,'#7a4a24');}
  else if(id.startsWith('rug')){const col={rugG:'#3f7a4a',rugR:'#8a2a2a',rugB:'#3a5a8a'}[id];R(1,5,14,7,col);R(2,6,12,5,'#e8d8a8');R(3,7,10,3,col);}
  else if(id==='lantern'){R(7,0,2,4,D);R(5,4,6,8,'#ffd65a');R(6,5,2,5,'#fff4c0');R(4,4,8,1,'#2a2a32');R(4,12,8,1,'#2a2a32');}
  else if(id==='pantry'||id==='books'){R(2,1,12,14,D);for(let r=0;r<3;r++){R(3,2+r*4,10,3,'#2a1a12');for(let i=0;i<4;i++)R(4+i*2,3+r*4,1,2,id==='books'?['#c84a4a','#3a6ab0','#4e8a32','#e9cc7a'][(i+r)%4]:['#e8862a','#d83a2a','#f4f0ea','#c8a86a'][(i+r)%4]);}}
  else if(id==='painting'){R(1,2,14,12,'#c8943a');R(2,3,12,10,'#8ac0e8');R(2,9,12,4,'#4e8a32');ell(g,6,9,3,2,'#6a9e36');R(11,4,2,2,'#fff0a0');}
  else if(id==='kitchen'){R(1,6,7,9,'#a8483a');R(9,6,6,9,'#b8844a');ell(g,4,5,2.5,1.5,'#2a2a32');R(2,9,5,3,'#ff9a3a');}
  else ell(g,8,9,5,5,'#c8a86a');
  return outline(c,'#1a1410');}
export function paintingTex(){const c=cv(40,30),g=c.getContext('2d'),R=RP(g);R(0,0,40,30,'#8a5a20');R(1,1,38,28,'#c8943a');R(3,3,34,24,'#2a1a10');
  for(let y=0;y<22;y++)R(4,4+y,32,1,mixs('#9ac8ec','#e8e0c0',y/22));
  ell(g,13,20,12,5,'#5a7a8a');ell(g,28,21,10,4,'#6a8a9a');R(4,20,32,6,'#4e8a32');ell(g,10,21,5,3,'#3c6424');ell(g,31,22,4,2,'#3c6424');
  R(29,7,4,4,'#fff0a0');for(let i=0;i<5;i++)R(6+i*6,24,2,2,['#f0a0b0','#f4f0ea','#fff0a0'][i%3]);return c;}

/* ---- W4/W5: fishing bobber, mine rocks, ladder ---- */
export function bobberSpr(){const c=cv(8,10),g=c.getContext('2d'),R=RP(g);R(3,0,1,3,'#e8e0d0');ell(g,4,5,3,3,'#d83a2a');R(1,5,7,1,'#ffffff');ell(g,4,7,2,1.5,'#ffffff');return outline(c,'#1a1410');}
const ROCKC={stone:['#6e6a62','#8e897e','#a8a294',null],copper:['#6a5e52','#8a7c6c','#a09080','#e0904e'],iron:['#5e5e66','#7a7a84','#96969e','#d8dee8'],silver:['#5e6676','#7a8496','#98a2b4','#ffffff'],gold:['#6a5e44','#8a7a58','#a8966e','#f6d66a'],diamond:['#4e5a6a','#6a7a8e','#8898ac','#9ae8ff']};
export function oreRockSpr(kind){const P=ROCKC[kind],c=cv(32,26),g=c.getContext('2d'),R=RP(g),sd=kind.length*3;
  ell(g,16,17,14,9,P[0]);ell(g,15,15,12,8,P[1]);ell(g,12,12,7,5,P[2]);R(20,18,5,2,P[0]);R(6,16,3,1,P[0]);
  if(P[3])for(let i=0;i<9;i++){const x=5+hsh(i,1,sd)*21|0,y=9+hsh(i,2,sd)*12|0,s=kind==='diamond'?2:hsh(i,3,sd)<.4?2:1;R(x,y,s,s,P[3]);if(s>1)R(x,y,1,1,'#ffffff');}
  return outline(c,'#141218');}
export function ladderSpr(){const c=cv(16,40),g=c.getContext('2d'),R=RP(g);R(2,0,2,40,'#7a4e2a');R(12,0,2,40,'#7a4e2a');R(3,0,1,40,'#a8743c');R(13,0,1,40,'#a8743c');for(let y=3;y<40;y+=6)R(2,y,12,2,'#8a5a30');return outline(c,'#1a1410');}
/* W5: natural rock face for the mountain cliff (no masonry) */
export function rockFaceTex(){const c=cv(96,96),g=c.getContext('2d'),R=RP(g);texFill(g,0,0,96,96,['#3e3a34','#4e4940','#5e584d','#6e675a','#807868','#958c7a'],5,9,(x,y)=>Math.sin(x*.09+y*.03)*.25);
  for(let i=0;i<16;i++){let x=hsh(i,1,8)*96,y=hsh(i,2,8)*96;for(let k=0;k<14;k++){R(x|0,y|0,1,2,'#2a2622');x+=(hsh(i,k,3)-.5)*3;y+=1.6;}}
  for(let i=0;i<10;i++){const x=hsh(i,4,8)*96,y=hsh(i,5,8)*96;ell(g,x,y,3+hsh(i,6,8)*5,2,'#4e6a32');ell(g,x-1,y-1,2,1,'#6a8a3e');}
  for(let i=0;i<40;i++)R(hsh(i,7,8)*96,hsh(i,8,8)*96,2,1,'#a89e88');return c;}

/* ---- W6: evolved forms (base sprite recoloured + a feature) and area bosses (96 px) ---- */
const EVO={mochi2:['mochi','#f6d66a','crown'],jamoo2:['jamoo','#9a5ae8','crown'],tanduk2:['tanduk','#5a8ae8','bolt'],batto2:['batto','#d8304a','eyes'],pebble2:['pebble','#7ad8f0','shards'],crab2:['crab','#3a6ad8','claws']};
function evoSpr(type,f){const [base,col,acc]=EVO[type],src=monSpr(base,f),c=cv(48,48),g=c.getContext('2d'),R=RP(g);g.drawImage(src,0,0);
  const im=g.getImageData(0,0,48,48),d=im.data,[tr,tg,tb]=hex(col);for(let i=0;i<d.length;i+=4){if(d[i+3]<100)continue;if(d[i]===0x1b&&d[i+1]===0x14&&d[i+2]===0x26)continue;
    const l=(d[i]*.3+d[i+1]*.59+d[i+2]*.11)/255;d[i]=d[i]*.45+tr*l*.75;d[i+1]=d[i+1]*.45+tg*l*.75;d[i+2]=d[i+2]*.45+tb*l*.75;}g.putImageData(im,0,0);
  if(acc==='crown'){R(17,2,14,5,'#e8b830');R(17,0,2,3,'#e8b830');R(23,-1,2,4,'#f6d66a');R(29,0,2,3,'#e8b830');R(19,3,2,2,'#d83a5a');R(27,3,2,2,'#3a8ad8');R(17,6,14,1,'#a87a1a');}
  else if(acc==='bolt'){for(const [x,y] of [[6,8],[40,30]])for(let i=0;i<5;i++)R(x+(i%2?2:0),y+i*2,3,2,'#fff060');}
  else if(acc==='eyes'){R(19,22,4,3,'#ff3030');R(26,22,4,3,'#ff3030');R(20,22,1,1,'#fff');R(27,22,1,1,'#fff');for(let i=0;i<5;i++){R(2+i*2,14-i,2,2,'#8a1a2a');R(44-i*2,14-i,2,2,'#8a1a2a');}}
  else if(acc==='shards'){for(const [x,y,h] of [[14,16,7],[22,10,9],[31,14,7]])for(let i=0;i<h;i++)R(x-((h-i)>>2),y+i,Math.max(1,(h-i)>>1),1,i<2?'#ffffff':'#9ae8ff');}
  else if(acc==='claws'){for(const x of [3,37]){R(x,14,8,3,'#f6d66a');R(x+1,13,6,1,'#fff4c8');}}
  return outline(c,'#1b1426');}
function bossCanvas(){const c=cv(96,96);return[c,c.getContext('2d'),RP(c.getContext('2d'))];}
const BOSS_ART={
  thornback(f){const [c,g,R]=bossCanvas(),q=f?1:0;// giant bramble boar
    for(const x of [24,36,60,72])R(x,70,9,18,'#4a2e1c');for(const x of [24,36,60,72])R(x,84,9,4,'#2a1a10');
    ell(g,48,56,36,22,'#5a3a24');ell(g,46,52,32,18,'#7a5034');ell(g,40,46,18,8,'#946444');
    for(let i=0;i<9;i++){const x=22+i*7,h=10+(i%3)*5;for(let k=0;k<h;k++)R(x+(k>>2),36-k+q,3,1,k<3?'#a8d070':k%2?'#3a6a22':'#4e8a32');R(x+1,36-h+q,1,2,'#f0e0a0');}
    ell(g,78,58,15,13,'#6a4430');ell(g,82,60,10,9,'#8a5a3c');ell(g,90,64,5,4,'#c88a6a');R(88,63,2,2,'#2a1410');R(91,63,2,2,'#2a1410');
    for(let i=0;i<10;i++){R(84-i,70-i*1.4|0,3,2,'#f4ecd8');R(94-i*.4|0,72-i*1.6|0,2,2,'#f4ecd8');}
    R(74,50,6,4,'#ff3a1e');R(75,50,2,2,'#ffd080');R(70,44,6,6,'#5a3a24');R(71,45,3,3,'#c88a6a');
    for(let i=0;i<6;i++)R(10+i*2,60+Math.round(Math.sin(i)*2),2,6,'#3a2414');return outline(c,'#1b1426');},
  rockjaw(f){const [c,g,R]=bossCanvas(),q=f?1:0;// iron golem king
    R(26,74,14,18,'#4a4a52');R(56,74,14,18,'#4a4a52');R(24,88,18,6,'#3a3a40');R(54,88,18,6,'#3a3a40');
    R(20,30,56,46,'#5e5e66');R(22,32,52,42,'#7a7a84');R(24,34,20,16,'#8e8e98');for(const [x,y] of [[30,56],[52,44],[60,62],[36,40]])R(x,y,6,2,'#5a5a62');
    ell(g,48,58,7,7,'#ff7a1e');ell(g,48,58,4,4,'#ffe080');
    R(4,36+q*2,16,30,'#6a6a74');R(76,36-q*2,16,30,'#6a6a74');R(2,62+q*2,20,12,'#5a5a62');R(74,58-q*2,20,12,'#5a5a62');
    R(30,8,36,24,'#6a6a74');R(32,10,32,20,'#84848e');R(26,26,44,10,'#9aa0ac');for(let x=28;x<68;x+=5)R(x,34,3,4,'#e8eef4');
    R(36,16,8,5,'#ff9a2a');R(52,16,8,5,'#ff9a2a');R(37,16,3,2,'#fff0a0');R(53,16,3,2,'#fff0a0');
    ell(g,34,12,6,3,'#4e8a32');ell(g,62,30,5,2,'#4e8a32');R(44,2,8,8,'#c8962a');R(46,0,4,3,'#f6d66a');return outline(c,'#1b1426');},
  wyrm(f){const [c,g,R]=bossCanvas(),q=f?2:0;// prism wyrm
    for(let i=0;i<40;i++){const t=i/40,x=14+t*60,y=78-Math.sin(t*Math.PI*1.6)*16;ell(g,x,y,9-t*3,7-t*2,i%4?'#6ab8e0':'#8ad0f0');ell(g,x-1,y-2,5-t*2,3,'#c8f0ff');}
    ell(g,22,64,14,12,'#5aa8d8');ell(g,20,62,10,8,'#9ae0ff');
    for(const [x,y] of [[10,30],[30,22]]){for(let i=0;i<14;i++){R(x+i,y+i*.7-q|0,16-i,2,i%3?'#b89af0':'#d8c8ff');}}
    ell(g,24,40,12,10,'#6ab8e0');ell(g,22,38,9,7,'#c8f0ff');R(10,42,10,6,'#6ab8e0');R(6,44,6,3,'#c8f0ff');
    for(let i=0;i<6;i++){R(26+i,30-i*2,2,2,'#ffffff');R(18+i*.5|0,30-i*2,2,2,'#e8e0ff');}
    R(16,38,4,3,'#ff3ad8');R(17,38,2,1,'#ffffff');for(let i=0;i<4;i++)R(4-i,46+i,2,1,'#e8fcff');
    for(let i=0;i<7;i++){const x=34+i*7,y=58-Math.sin((i/7)*Math.PI*1.6)*16;for(let k=0;k<6;k++)R(x-(k>>1),y-6-k,Math.max(1,3-(k>>1)),1,k<2?'#ffffff':'#d8c8ff');}
    return outline(c,'#1b1426');},
  kraken(f){const [c,g,R]=bossCanvas(),q=f?2:0;// abyssal kraken rising from the water
    const T=(x0,y0,dx,len,ph)=>{for(let i=0;i<len;i++){const t=i/len,x=x0+dx*i+Math.sin(t*5+ph+q*.4)*6*t,y=y0+i*1.1-Math.cos(t*3+ph)*4*t,r=Math.max(1.5,6-t*5);ell(g,x,y,r,r,i%4?'#7a2a5a':'#94356e');if(i%5===2)ell(g,x+r*.3,y+1,1.4,1.4,'#e8a0c0');}};
    T(30,58,-.9,26,0);T(66,58,.9,26,2);T(38,64,-.4,24,4);T(58,64,.4,24,1);T(48,66,0,22,3);T(26,50,-1.1,20,5);T(70,50,1.1,20,6);
    ell(g,48,38,24,26,'#6a2450');ell(g,46,34,20,20,'#8a3066');ell(g,40,24,9,8,'#a8487e');for(const [x,y] of [[34,40],[58,30],[52,46],[42,32]])ell(g,x,y,2.5,2,'#5a1a44');
    for(const s of [-1,1]){ell(g,48+s*10,46,6,5,'#f6d66a');ell(g,48+s*10,46,5,3+q*.3,'#1b1426');R(48+s*10-1,44,2,2,'#ffffff');}
    R(40,58,16,4,'#3a0e2a');for(let x=41;x<56;x+=3)R(x,57,2,3,'#f4ecd8');
    for(let i=0;i<30;i++){const x=hsh(i,1,4)*96,y=84+hsh(i,2,4)*10;R(x,y,3+(hsh(i,3,4)*6|0),1,i%2?'#7ad8f0':'#c8f4ff');}
    return outline(c,'#1b1426');}};
/* W7: expedition notice board (no text: pinned notes + a paw print) and egg icons */
export function boardSpr(){const c=cv(30,34),g=c.getContext('2d'),R=RP(g);R(4,14,3,20,'#5a3a20');R(23,14,3,20,'#5a3a20');R(1,2,28,16,'#7a4e2a');R(2,3,26,14,'#9a6a3a');R(1,2,28,2,'#5a3a20');
  R(4,5,7,8,'#f0e8d4');R(13,6,6,6,'#e8dcc0');R(21,5,5,7,'#f4ecd8');R(5,6,5,1,'#b8ac94');R(5,8,4,1,'#b8ac94');R(22,7,3,1,'#b8ac94');R(7,4,1,2,'#d83a2a');R(15,5,1,2,'#3a6ab0');R(23,4,1,2,'#4e8a32');
  ell(g,16,10,1.6,1.4,'#7a4e2a');R(14,7,1,1,'#7a4e2a');R(16,6,1,1,'#7a4e2a');R(18,7,1,1,'#7a4e2a');return outline(c,'#1a1410');}
const EGGC={water:'#7ab8e8',nature:'#7cb046',wind:'#c8e0f0',dark:'#6a4a8a',earth:'#a8906a',light:'#fff0a0',fire:'#e8662a'};
export function eggIcon(el){const c=cv(16,16),g=c.getContext('2d'),R=RP(g);ell(g,8,9,5,6,'#f4ecd8');ell(g,7,7,2,2,'#ffffff');for(const [x,y] of [[6,11],[10,8],[9,13]])ell(g,x,y,1.4,1.1,EGGC[el]||'#c8a86a');return outline(c,'#1a1410');}

/* W8: Sunken Ruins monsters (48×48) */
const NEW_ART={
  sentinel(f){const c=cv(48,48),g=c.getContext('2d'),R=RP(g),q=f?1:0;// mossy stone guardian with a rune eye
    R(14,38,8,8,'#4a4c58');R(27,38,8,8,'#4a4c58');R(12,44,11,3,'#34363f');R(25,44,11,3,'#34363f');
    R(10,16,28,24,'#656874');R(12,18,24,20,'#80838e');R(13,19,10,8,'#9a9da6');for(const [x,y] of [[16,32],[28,24],[22,36]])R(x,y,5,1,'#4a4c58');
    R(2,20+q,9,16,'#656874');R(37,20-q,9,16,'#656874');R(1,33+q,10,6,'#4a4c58');R(37,31-q,10,6,'#4a4c58');
    R(15,4,18,13,'#656874');R(17,6,14,9,'#80838e');ell(g,24,10,3,3,'#1b1426');ell(g,24,10,2,2,f?'#9affd8':'#5af0c0');R(23,9,1,1,'#ffffff');
    for(const [x,y,w] of [[12,16,8],[30,17,6],[15,4,6],[38,21,4],[3,21,4]]){R(x,y,w,2,'#4e8a32');R(x+1,y+2,w-2,1,'#3a6a22');}
    R(19,25,10,1,'#5af0c0');R(23,21,2,9,'#5af0c0');return outline(c,'#1b1426');},
  tidecoil(f){const c=cv(48,48),g=c.getContext('2d'),R=RP(g),q=f?1:0;// coiled sea serpent
    for(let i=0;i<26;i++){const a=i/26*Math.PI*2.2,x=24+Math.cos(a)*(14-i*.3),y=36+Math.sin(a)*(6-i*.1);ell(g,x,y,4.2,3.6,i%3?'#2a7ab0':'#3a9ad0');ell(g,x,y-1.5,2.4,1.4,'#8ad8f0');}
    for(let i=0;i<12;i++)ell(g,30-i*.6,30-i*1.6-q,3.6,3.2,i%3?'#2a7ab0':'#3a9ad0');
    ell(g,22,9-q,8,6,'#2a7ab0');ell(g,21,8-q,6,4,'#4ab0e0');R(13,10-q,6,3,'#2a7ab0');R(12,11-q,3,1,'#f4ecd8');
    ell(g,20,7-q,2,2,'#1b1426');R(19,6-q,1,1,'#ffe080');for(let i=0;i<5;i++)R(24+i*2,3-q-(i%2),2,3,'#f6d66a');
    for(let i=0;i<6;i++)R(30-i,22+i*2,2,1,'#f6d66a');return outline(c,'#1b1426');},
  wraith(f){const c=cv(48,48),g=c.getContext('2d'),R=RP(g),q=f?1:0;// drowned spirit with a lantern
    ell(g,22,22+q,13,15,'#3a4a6a');ell(g,22,20+q,11,12,'#5a6a8e');for(let i=0;i<7;i++)R(10+i*3,34+q+(i%2)*2,3,6-(i%3),'#3a4a6a');
    R(13,12+q,18,6,'#2a3250');ell(g,17,20+q,2.2,2.6,'#0e1220');ell(g,27,20+q,2.2,2.6,'#0e1220');R(16,19+q,1,1,'#9affff');R(26,19+q,1,1,'#9affff');
    R(9,26+q,4,2,'#5a6a8e');R(34,22-q,3,10,'#2a2c30');R(31,32-q,9,8,'#4a3a24');R(32,33-q,7,6,f?'#ffd070':'#ffb040');R(34,34-q,3,3,'#fff4c0');R(33,31-q,7,1,'#6f6a4a');
    for(let i=0;i<4;i++)R(6+i*9,8+q+(i%2)*3,1,1,'#9affff');return outline(c,'#1b1426');}};

/* W8: outdoor painters take the season's colours while an outdoor map is built (see core/season.js) */
{const W=(fn,mode)=>(...a)=>seasonize(fn(...a),mode);roofTex=W(roofTex,'roof');oakTex=W(oakTex,'leaf');pineTex=W(pineTex,'pine');bushTex=W(bushTex,'leaf');grassAtlas=W(grassAtlas,'leaf');markedTreeTex=W(markedTreeTex,'leaf');}

/* W9: statue of the fertility goddess (village square): pale stone, wheat sheaf, flower crown, moss */
export function goddessSpr(){const W=32,H=64,c=cv(W,H),g=c.getContext('2d'),R=RP(g),S=['#6e6a62','#8a857a','#a8a294','#c4bead','#dcd6c4'];
  for(let y=24;y<64;y++){const t=(y-24)/40,w=Math.round(5+t*9);for(let x=-w;x<=w;x++){const k=x<-w+2?0:x>w-3?1:x>w*.4?2:x<-w*.3?3:4-((x+y)%7===0?1:0);R(16+x,y,1,1,S[Math.max(0,Math.min(4,k))]);}}
  for(let i=0;i<5;i++)R(10+i*3,34+i*2,1,28-i*2,S[1]);                       // robe folds
  ell(g,16,15,6,7,S[3]);ell(g,15,13,4,4,S[4]);R(14,15,1,1,S[1]);R(18,15,1,1,S[1]);   // head
  for(let i=0;i<12;i++)R(10+(i%2)*12-(i>>1)%2,12+i*2.4,2,3,S[2]);             // long hair
  for(const [x,col] of [[11,'#e88aa8'],[14,'#f4f0e0'],[17,'#e8c040'],[20,'#e88aa8'],[22,'#f4f0e0']])R(x,7,2,2,col);   // flower crown
  R(9,24,5,3,S[3]);R(19,24,5,3,S[3]);R(6,26,4,9,S[2]);R(22,26,4,9,S[2]);     // shoulders, arms
  for(let i=0;i<7;i++){R(4+i,22-i*2,1,14,'#c8a84a');R(4+i,20-i*2,2,3,'#e8c860');}   // wheat sheaf held high
  ell(g,24,36,4,3,'#7a5a34');for(const [x,col] of [[22,'#d83a2a'],[25,'#e8a020'],[27,'#9ac850']])ell(g,x,34,1.6,1.4,col);  // basket of produce
  for(let i=0;i<26;i++){const x=6+((i*37)%20),y=40+((i*13)%22);R(x,y,2,1,'#5a7a3a');}  // moss
  return outline(c,'#2a2620');}

/* W10: a weathered headstone */
export function graveSpr(v){const c=cv(16,20),g=c.getContext('2d'),R=RP(g),S=['#6a6a72','#84848c','#9c9ca4','#b4b4bc'];
  ell(g,8,7,6,5,S[1]);R(2,7,12,11,S[1]);R(3,7,9,10,S[2]);ell(g,7,6,4,3,S[3]);R(1,17,14,3,'#5a5a62');
  if(v%2){R(7,8,2,7,S[0]);R(5,10,6,2,S[0]);}else for(let y=9;y<15;y+=2)R(4,y,8,1,S[0]);for(let i=0;i<4;i++)R(2+i*3,15+(i%2),2,2,'#5a7a3a');return outline(c,'#2a2a30');}
