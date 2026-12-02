/* W8: pixel painters for wild plants (world sprite and bag icon share one 16×16 canvas). */
import {cv,ell,outline} from './chars.js';
const RP=g=>(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};

const stem=(R,x,y0,y1,c)=>R(x,y0,1,y1-y0,c||'#3f7a2a');
const leaf=(R,x,y,d,c)=>{R(x,y,2,1,c||'#5a9a36');R(x+(d>0?2:-1),y-1,1,1,c||'#5a9a36');};
const P={
  'Daisy':(g,R)=>{for(const [x,y] of [[5,7],[11,5]]){stem(R,x,y,15);leaf(R,x-2,12,-1);for(const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2],[-1,-1],[1,1],[1,-1],[-1,1]])R(x+dx,y+dy,1,1,'#f8f6ee');R(x,y,1,1,'#f0c030');}stem(R,8,10,15);R(7,9,3,1,'#f8f6ee');R(8,9,1,1,'#f0c030');},
  'Dandelion':(g,R)=>{for(const [x,y,s] of [[5,6,2],[11,8,1.6]]){stem(R,x,y,15,'#4a8a30');ell(g,x,y,s+.5,s+.5,'#f0c020');ell(g,x,y-.5,s-.5,s-.5,'#ffe070');}for(let i=0;i<4;i++){R(2+i,14-i%2,2,1,'#4f8f2e');R(10+i,14-(i+1)%2,2,1,'#4f8f2e');}},
  'Wild Mint':(g,R)=>{for(const [x,y] of [[4,9],[7,6],[10,8],[12,11],[6,11],[9,12]]){ell(g,x,y,2,1.4,'#3f9a4a');R(x-1,y,2,1,'#7ad08a');}R(7,7,1,8,'#2f6a2a');R(10,9,1,6,'#2f6a2a');},
  'Watercress':(g,R)=>{for(const [x,y] of [[4,11],[6,9],[9,10],[11,12],[8,13],[5,13],[12,9]])ell(g,x,y,1.6,1.3,'#2f7a3a');for(const [x,y] of [[6,8],[11,8],[9,9]])R(x,y,1,1,'#ffffff');R(3,14,11,1,'#3a6a8a');},
  'Bluebell':(g,R)=>{R(7,4,1,11,'#3f7a2a');R(8,3,3,1,'#3f7a2a');R(10,4,1,2,'#3f7a2a');for(const [x,y] of [[5,6],[10,6],[5,10],[9,9]]){R(x,y,2,2,'#4a5ad8');R(x,y+2,2,1,'#7a8af0');R(x+(x<7?1:0),y-1,1,1,'#3f7a2a');}leaf(R,4,14,-1);leaf(R,9,14,1);},
  'Wild Berries':(g,R)=>{ell(g,8,11,6,4,'#2f5a22');ell(g,7,10,4,2.6,'#4a7a2e');for(const [x,y] of [[4,10],[7,8],[10,9],[12,12],[6,12],[9,12]]){R(x,y,2,2,'#c82a3a');R(x,y,1,1,'#ff8a9a');}},
  'Red Cap Mushroom':(g,R)=>{R(6,9,3,6,'#f2e6cc');ell(g,7,8,5,3,'#d8302a');R(4,7,1,1,'#fff');R(8,6,1,1,'#fff');R(10,8,1,1,'#fff');R(11,12,2,3,'#f2e6cc');ell(g,12,11,2.5,1.6,'#d8302a');R(12,10,1,1,'#fff');},
  'Porcini':(g,R)=>{R(5,9,5,6,'#ecdcb8');R(5,9,1,6,'#d0bc94');ell(g,7,8,5,3,'#8a5428');ell(g,6,7,3,1.4,'#b07440');R(11,12,3,3,'#ecdcb8');ell(g,12,11,2.4,1.6,'#7a4820');},
  'Fern Sprout':(g,R)=>{for(const [x,h] of [[5,8],[8,10],[11,7]]){R(x,15-h,1,h,'#4a8a30');ell(g,x+1,15-h,1.6,1.6,'#6ab040');R(x+1,15-h,1,1,'#2f6a22');}},
  'Wild Garlic':(g,R)=>{for(const [x,y] of [[4,6],[8,4],[12,7]]){stem(R,x,y+1,15,'#4a8a30');for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])R(x+dx,y+dy,1,1,'#ffffff');R(x,y,1,1,'#e8f0c0');}for(let i=0;i<5;i++)R(2+i*2,12+(i%2),3,1,'#3f8a3a');},
  'Moonpetal':(g,R)=>{ell(g,8,8,6,6,'rgba(190,170,255,.35)');stem(R,8,9,15,'#3a6a5a');for(const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2],[-1,-1],[1,-1],[-1,1],[1,1]])R(8+dx,7+dy,1,1,'#d8c8ff');R(8,7,1,1,'#ffffff');leaf(R,5,13,-1,'#4a8a7a');leaf(R,9,12,1,'#4a8a7a');},
  'Glowcap':(g,R)=>{ell(g,8,10,7,5,'rgba(120,240,255,.25)');for(const [x,y,s] of [[5,9,2.6],[10,8,3],[12,12,1.8]]){R(x-.5,y,2,15-y,'#d8f0f0');ell(g,x,y,s,s*.6,'#3ad8e8');R(x-1,y-1,1,1,'#c8ffff');}},
  'Mountain Thyme':(g,R)=>{ell(g,8,12,6,3,'#6a8a6a');ell(g,7,11,4,2,'#8aa88a');for(const [x,y] of [[4,9],[7,8],[10,9],[12,10],[6,10]])R(x,y,1,1,'#b88ad8');},
  'Edelweiss':(g,R)=>{stem(R,8,9,15,'#8a9a8a');for(const [dx,dy] of [[-3,0],[3,0],[0,-3],[0,3],[-2,-2],[2,-2],[-2,2],[2,2]])R(8+dx,8+dy,1,1,'#f4f4ec');ell(g,8,8,1.4,1.4,'#e8d890');leaf(R,5,13,-1,'#a8b8a8');leaf(R,9,12,1,'#a8b8a8');},
  'Cliff Sage':(g,R)=>{for(const [x,y] of [[4,11],[7,10],[10,11],[12,12]])ell(g,x,y,2,1.3,'#8aa08a');for(const x of [6,9]){R(x,4,1,7,'#6a7a6a');for(let y=4;y<9;y+=2)R(x-1,y,3,1,'#a88ad0');}},
  'Sea Lavender':(g,R)=>{for(const [x,h] of [[4,9],[7,11],[10,10],[12,8]]){R(x,15-h,1,h,'#5a7a5a');for(let k=0;k<3;k++)R(x-1+(k%2)*2,15-h+k,1,1,'#b8a0e8');R(x,15-h-1,1,1,'#d8c8ff');}},
  'Ruin Lily':(g,R)=>{stem(R,8,8,15,'#2f7a5a');ell(g,8,7,4,2.4,'#f0f4f0');R(6,4,1,3,'#f0f4f0');R(10,4,1,3,'#f0f4f0');R(8,3,1,4,'#ffffff');R(8,7,1,1,'#3ac8b8');ell(g,5,14,3,1,'#2f7a5a');ell(g,11,14,3,1,'#2f7a5a');},
  'Tide Moss':(g,R)=>{ell(g,8,12,6,3.4,'#1f5a4a');ell(g,7,11,4.5,2.2,'#2f8a6a');for(const [x,y] of [[4,11],[8,10],[11,12],[6,13]])R(x,y,1,1,'#7ae0c0');},
};
const CACHE={};
export const FORAGE_ART=P;
export function forageSpr(n){if(CACHE[n])return CACHE[n];const c=cv(16,16),g=c.getContext('2d'),R=RP(g);(P[n]||P['Daisy'])(g,R);return CACHE[n]=outline(c,'#1a1410');}
/* dish quality star for kitchen UI and the floating heart / grumble icons above villagers */
export function emoteSpr(kind){const c=cv(12,12),g=c.getContext('2d'),R=RP(g);
  if(kind==='heart'||kind==='love'){ell(g,4,4,2.6,2.6,'#ff4a6a');ell(g,8,4,2.6,2.6,'#ff4a6a');for(let y=0;y<5;y++)R(2+y,5+y,9-2*y,1,'#ff4a6a');R(3,3,1,1,'#ffc0cc');}
  else if(kind==='like'){ell(g,4,4,2.4,2.4,'#ff9aaa');ell(g,8,4,2.4,2.4,'#ff9aaa');for(let y=0;y<5;y++)R(2+y,5+y,9-2*y,1,'#ff9aaa');}
  else if(kind==='neu'){R(2,6,2,2,'#e8e0d0');R(5,6,2,2,'#e8e0d0');R(8,6,2,2,'#e8e0d0');}
  else{ell(g,6,5,4.6,3,'#6a6a7a');ell(g,4,4,2.4,2,'#8a8a9a');R(4,9,1,2,'#9ac8ff');R(7,9,1,2,'#9ac8ff');}
  return outline(c,'#1a1410');}
