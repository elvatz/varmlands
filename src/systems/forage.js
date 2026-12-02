/* W8: wild plants. Every outdoor map scatters plants each morning, matched to the spot:
   'open' ground, 'shade' under trees, 'wet' near water. Press E next to one to pick it. */
import {curSeason} from '../core/season.js';
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {INV,give} from './player.js';
import {forageSpr} from '../art/forage.js';
import {mulberry} from '../art/chars.js';
import {sprites} from '../core/sprites.js';
import {MAPS,freeAt,tryMove} from '../maps/common.js';
import {pathInfo} from '../core/geom.js';
import {FB} from './farming.js';
import {burst} from '../core/particles.js';
import {AudioSys} from './audio.js';
import {hud,toast} from '../ui/hud.js';
import {hero} from '../core/hero.js';

/* h: habitats; maps: spawn weight per map; spice: seasons a dish in the kitchen; eat: fullness when eaten raw */
export const FORAGE={
  'Daisy':{kind:'flower',h:['open'],maps:{village:4,farm:4},price:8,where:'Open meadows in the village and on the farm'},
  'Dandelion':{kind:'flower',h:['open'],maps:{village:3,farm:4,forest:2},price:6,where:'Sunny grass almost anywhere'},
  'Bluebell':{kind:'flower',h:['shade'],maps:{hotspring:2,village:2,forest:4},price:18,where:'Under trees: village edges and the forest'},
  'Wild Mint':{kind:'herb',spice:1,h:['wet'],maps:{hotspring:3,village:3,farm:3,forest:2,mountain:2},price:14,where:'Damp ground beside rivers, ponds and lakes'},
  'Watercress':{kind:'herb',spice:1,eat:6,h:['wet'],maps:{hotspring:2,village:2,farm:2,forest:3},price:12,where:'Right at the water’s edge'},
  'Wild Berries':{kind:'fruit',eat:10,h:['shade','open'],maps:{farm:2,forest:3},price:10,where:'Bushes around the farm and the forest'},
  'Red Cap Mushroom':{kind:'mushroom',h:['shade'],maps:{forest:3,hollow:2},price:15,where:'Dark forest floor. Pretty, but best not eaten'},
  'Porcini':{kind:'mushroom',h:['shade'],maps:{hotspring:2,forest:3,mountain:2},price:30,where:'Shady roots of forest and mountain pines'},
  'Fern Sprout':{kind:'herb',h:['shade'],maps:{forest:3,hollow:2},price:16,where:'Shady forest corners'},
  'Wild Garlic':{kind:'herb',spice:1,h:['shade','open'],maps:{forest:3},price:20,where:'The Ashenwood glade'},
  'Moonpetal':{kind:'flower',spice:1,h:['open','shade','wet'],maps:{hollow:3},price:70,where:'Only in the Moonlit Hollow'},
  'Glowcap':{kind:'mushroom',h:['shade','open'],maps:{hollow:3},price:45,where:'Glowing in the Moonlit Hollow'},
  'Mountain Thyme':{kind:'herb',spice:1,h:['open'],maps:{hotspring:3,mountain:5},price:26,where:'Windy slopes of Greywind Pass'},
  'Edelweiss':{kind:'flower',h:['open'],maps:{hotspring:1,mountain:1},price:90,where:'Rare, high in Greywind Pass'},
  'Cliff Sage':{kind:'herb',spice:1,h:['any'],maps:{cliff:4,ruins:1},price:40,where:'The gorge rim at Cliffside Crossing'},
  'Sea Lavender':{kind:'flower',spice:1,h:['any'],maps:{cliff:3,ruins:2},price:45,where:'Salt winds near Cliffside and the ruins'},
  'Ruin Lily':{kind:'flower',h:['any'],maps:{ruins:3},price:110,where:'Between the stones of the Sunken Ruins'},
  'Tide Moss':{kind:'herb',h:['any'],maps:{ruins:3},price:60,where:'Damp stones of the Sunken Ruins'},
};
const COUNT={hotspring:12,village:14,farm:12,forest:22,hollow:12,mountain:16,cliff:8,ruins:9};
export const isForage=n=>!!FORAGE[n];

/* reachable walk grid (flood fill from where the hero stands), rebuilt with each day's spawn */
function reach(Mp){const S=.5,B=Mp.bounds,W=Math.ceil((B[1]-B[0])/S)+1,H=Math.ceil((B[3]-B[2])/S)+1,seen=new Uint8Array(W*H);
  const ix=x=>Math.round((x-B[0])/S),iz=z=>Math.round((z-B[2])/S),X=i=>B[0]+i*S,Z=j=>B[2]+j*S;
  const q=[[ix(hero.x),iz(hero.z)]];const s0=q[0];if(s0[0]<0||s0[1]<0||s0[0]>=W||s0[1]>=H)return[];seen[s0[1]*W+s0[0]]=1;const out=[];
  while(q.length){const [i,j]=q.pop();out.push([X(i),Z(j)]);for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a<0||b<0||a>=W||b>=H||seen[b*W+a])continue;
      const c={x:X(i),z:Z(j)};if(tryMove(c,X(a),Z(b),.32)&&c.x===X(a)&&c.z===Z(b)){seen[b*W+a]=1;q.push([a,b]);}}}
  return out;}
function habitat(Mp,x,z){if(Mp.waterD(x,z)<2.2)return'wet';for(const t of Mp.shadeP||[])if(Math.abs(t[0]-x)<2.2&&Math.abs(t[1]-z)<2.2)return'shade';for(const t of Mp.trees)if(Math.abs(t[0]-x)<4.5&&Math.abs(t[1]-z)<4.5&&Math.hypot(t[0]-x,t[1]-z)<4.5)return'shade';return'open';}
/* winter: no flowers or berries, except the hardy Edelweiss and the Hollow's Moonpetal */
const inSeason=(n,f)=>curSeason()!==3||!(f.kind==='flower'||f.kind==='fruit')||n==='Edelweiss'||n==='Moonpetal';
function pickType(id,hab,R){const pool=Object.entries(FORAGE).filter(([n,f])=>f.maps[id]&&inSeason(n,f)&&(f.h.includes(hab)||f.h.includes('any')));if(!pool.length)return null;
  let t=R()*pool.reduce((a,[,f])=>a+f.maps[id],0);for(const [n,f] of pool)if((t-=f.maps[id])<=0)return n;return pool[0][0];}

function clear(Mp){const F=Mp.forage;if(!F)return;Mp.group.remove(F.group);F.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});Mp.inter=Mp.inter.filter(o=>!o.forage);Mp.forage=null;}
function spawn(Mp){clear(Mp);if(!INV.forage||INV.forage.day!==GS.day)INV.forage={day:GS.day,got:{}};const got=INV.forage.got[Mp.id]||[];
  const B=Mp.bounds,all=reach(Mp),R=mulberry(GS.day*7919+Mp.id.length*131+Mp.id.charCodeAt(0)),cells=all.filter(([x,z])=>x>B[0]+1.6&&x<B[1]-1.6&&z>B[2]+1.6&&z<B[3]-1.6&&freeAt(x,z,.55)
    &&!(Mp.P&&pathInfo(Mp.P,x,z).d<.35)&&!(Mp.id==='farm'&&x>FB.x0-1.5&&x<FB.x0+FB.w+1.5&&z>FB.z0-1.5&&z<FB.z0+FB.h+1.5)
    &&!Mp.inter.some(o=>Math.hypot(o.x-x,o.z-z)<2)&&!Mp.npcs.some(n=>Math.hypot(n.home[0]-x,n.home[1]-z)<2.5));
  for(let i=cells.length-1;i>0;i--){const j=R()*(i+1)|0;[cells[i],cells[j]]=[cells[j],cells[i]];}
  // spread the day's plants over the habitats this map offers (shade and water edges get their share)
  const H={open:[],shade:[],wet:[]};for(const c of cells)H[habitat(Mp,c[0],c[1])].push(c);const N=COUNT[Mp.id],pts=[];
  const quota={wet:Math.round(N*.25),shade:Math.round(N*.4)};quota.open=N-quota.wet-quota.shade;
  const take=(hab,max)=>{let k=0;for(const [x,z] of H[hab]){if(k>=max||pts.length>=N)break;if(pts.some(p=>Math.hypot(p.x-x,p.z-z)<2.4))continue;const n=pickType(Mp.id,hab,R);if(!n)break;pts.push({x:x+(R()-.5)*.3,z:z+(R()-.5)*.3,n});k++;}};
  take('wet',quota.wet);take('shade',quota.shade);take('open',N);take('shade',N);take('wet',N);
  Mp.forageInfo={reach:all.length,cells:cells.length,open:H.open.length,shade:H.shade.length,wet:H.wet.length};
  const group=new THREE.Group();Mp.group.add(group);const r0=GS.ROOT;GS.ROOT=group;const byType={};
  pts.forEach((p,i)=>{if(got.includes(i))return;(byType[p.n]||(byType[p.n]=[])).push(Object.assign(p,{i}));});
  for(const [n,L] of Object.entries(byType)){const im=sprites(forageSpr(n),.7,.7,L.map(p=>({x:p.x,z:p.z,y:Mp.gh(p.x,p.z),flip:p.i&1})),{sway:.05});
    L.forEach((p,k)=>Mp.inter.push({x:p.x,z:p.z,r:1.05,label:'Pick '+n,forage:1,act:()=>pick(Mp,p,im,k)}));}
  GS.ROOT=r0;Mp.forage={day:GS.day,group};}
const ZERO=new THREE.Matrix4().makeScale(0,0,0);
function pick(Mp,p,im,k){const F=INV.forage;if(F.day!==GS.day)return;(F.got[Mp.id]||(F.got[Mp.id]=[])).push(p.i);im.setMatrixAt(k,ZERO);im.instanceMatrix.needsUpdate=true;
  const o=Mp.inter.find(e=>e.forage&&e.x===p.x&&e.z===p.z);if(o)Mp.inter.splice(Mp.inter.indexOf(o),1);
  give(p.n,1);INV.forageLog=INV.forageLog||{};const first=!INV.forageLog[p.n];INV.forageLog[p.n]=(INV.forageLog[p.n]||0)+1;
  burst('leaf',p.x,Mp.gh(p.x,p.z)+.3,p.z,8);AudioSys.sfx('harvest');toast((first?'New find! ':'Picked: ')+p.n+(first?' (added to your plant log)':''));hud();}
/* called every frame: (re)spawn this map's plants on a new day */
export function updForage(){const Mp=GS.M;if(!Mp||!COUNT[Mp.id]||!hero||GS.busy||MAPS[Mp.id]!==Mp)return;if(Mp.forage&&Mp.forage.day===GS.day)return;spawn(Mp);}
export function forageHint(n){const f=FORAGE[n];return f.where+(f.spice?' · a kitchen spice':'')+(f.eat?' · edible':'');}
