/* W8 – Season turns (crops wither, seed slots change) and the four village festivals. */
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {FESTIVALS,SEASONS,curSeason,dateOf,festivalOn,seasonOf,yearOf} from '../core/season.js';
import {ALL_CROPS,CROP,SEASON_CROPS} from '../core/crops.js';
import {FIELD,repaintTile,setSeasonTools,updCrop} from './farming.js';
import {INV,give} from './player.js';
import {AudioSys} from './audio.js';
import {VILL,fr} from './villagers.js';
import {hud,toast} from '../ui/hud.js';
import {say} from '../ui/dialog.js';

/* called from sleep() after the day counter moved on; returns a message for the morning (or '') */
export function newDayMessages(){const msg=[];const s=curSeason();
  if(dateOf(GS.day)===1&&GS.day>1){let dead=0;for(let i=0;i<FIELD.crop.length;i++){const c=FIELD.crop[i];if(c&&!CROP[c].seasons.includes(s)){FIELD.crop[i]='';FIELD.stage[i]=0;dead++;if(GS.fieldCanvas)repaintTile(i);updCrop(i);}}
    setSeasonTools();msg.push((s===0?'Happy New Year! Year '+yearOf(GS.day)+' begins. ':'')+SEASONS[s]+' has come!'+(dead?' '+dead+' out-of-season crop'+(dead>1?'s':'')+' withered.':'')+' New seeds at the Item Shop.');}
  const f=festivalOn(GS.day);if(f)msg.push('Today is the '+f.name+' in the village square (09:00–22:00)!');
  const t=FESTIVALS.find(x=>x.s===s&&x.d===dateOf(GS.day)+1);if(t)msg.push('Tomorrow: the '+t.name+'.');
  return msg.join(' ');}
export const festivalNow=()=>{const f=festivalOn(GS.day),h=GS.tmin/60;return f&&h>=9&&h<22?f:null;};

/* Chief Oswin in the square on festival days */
export function festivalTalk(){const f=festivalNow(),N='Chief Oswin';if(!f){say(N,['…']);return;}INV.fest=INV.fest||{};const key=yearOf(GS.day)+':'+f.s;
  if(INV.fest[key]){say(N,['Enjoy the '+f.name+', young one. See you next year!']);return;}
  const all=()=>{for(const v of Object.keys(VILL)){const F=fr(v);F.p=Math.min(1000,F.p+30);}};const got=[];let lines;
  if(f.s===0){INV.seed.straw=(INV.seed.straw||0)+5;INV.seed.kubis=(INV.seed.kubis||0)+5;got.push('Strawberry Seeds ×5','Cabbage Seeds ×5');lines=['Welcome to the Blossom Festival! The whole village is in bloom.','Here, seeds for the new season. May your fields be generous!'];}
  else if(f.s===1){INV.gold+=300;give('Lantern',1);got.push('300 G','Lantern');lines=['Lantern Night! Every lantern carries a wish into the summer sky.','A little gold for every family, and a lantern of your own.'];}
  else if(f.s===2){const n=ALL_CROPS.reduce((a,k)=>a+(INV.crop[k]||0),0),prize=n>=30?1500:n>=15?800:n>=5?300:100;INV.gold+=prize;got.push(prize+' G');
    lines=['The Harvest Fair! Let’s see what you brought…',n+' crops! '+(n>=30?'First prize, without a doubt!':n>=15?'A fine second place!':n>=5?'A respectable showing.':'Next year, bring a bigger basket!')];}
  else{give('Gourmet Harvest Roast',1);give('Fine Tomato Soup',2);got.push('Gourmet Harvest Roast','Fine Tomato Soup ×2');lines=['Welcome to the Starlight Feast. Sit, eat, warm yourself.','Take some food home with you. Nobody goes hungry tonight.'];}
  all();INV.fest[key]=1;say(N,lines.concat(['(Everyone in the village is a little fonder of you after the festival.)']),()=>{toast('Received: '+got.join(', '));AudioSys.sfx('catch');hud();});}

/* bunting (or lanterns) round the village square, visible on festival days */
export function buildFestival(Mp,cx,cz,r){const G=new THREE.Group();Mp.group.add(G);G.visible=false;const s=curSeason(),F=FESTIVALS[s],pole=new THREE.MeshLambertMaterial({color:'#5a3a20'}),line=new THREE.MeshLambertMaterial({color:'#e8e0cc'});
  const N=8,P=[],colls=[];for(let i=0;i<N;i++){const a=i/N*Math.PI*2+.2,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;if(Math.abs(x-cx)<1.4&&z>cz)continue;P.push([x,z]);const m=new THREE.Mesh(new THREE.BoxGeometry(.12,2.6,.12),pole);m.position.set(x,1.3,z);m.castShadow=true;G.add(m);colls.push({cx:x,cz:z,r:.15});}
  const flagG=new THREE.ConeGeometry(.16,.34,3);flagG.rotateX(Math.PI);const mats=F.col.map(c=>s===1?new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(1.6)}):new THREE.MeshLambertMaterial({color:c}));
  for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L>r*1.6)continue;const n=Math.max(3,Math.round(L/.5));
    for(let k=0;k<=n;k++){const t=k/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,y=2.45-Math.sin(t*Math.PI)*.45;
      if(k<n){const seg=new THREE.Mesh(new THREE.BoxGeometry(.02,.02,L/n),line);const t2=(k+1)/n,y2=2.45-Math.sin(t2*Math.PI)*.45;seg.position.set((x+a[0]+(b[0]-a[0])*t2)/2,(y+y2)/2,(z+a[1]+(b[1]-a[1])*t2)/2);seg.lookAt(a[0]+(b[0]-a[0])*t2,y2,a[1]+(b[1]-a[1])*t2);G.add(seg);}
      if(k&&k<n){const f=s===1?new THREE.Mesh(new THREE.SphereGeometry(.14,8,6),mats[k%mats.length]):new THREE.Mesh(flagG,mats[k%mats.length]);f.position.set(x,y-.2,z);f.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1]);G.add(f);}}}
  Mp.festival={G,colls,on:false,lamps:P.map(([x,z])=>[x,2.6,z])};return G;}   /* the poles only block you while they are standing (festival days) */
/* each frame on the village map: show decorations, gather the villagers in the square */
export function updFestival(Mp){const f=festivalNow();if(Mp.festival){const on=!!festivalOn(GS.day);Mp.festival.G.visible=on;if(on!==Mp.festival.on){Mp.festival.on=on;for(const c of Mp.festival.colls){const i=Mp.coll.indexOf(c);if(on&&i<0)Mp.coll.push(c);else if(!on&&i>=0)Mp.coll.splice(i,1);}}}if(Mp.lanternStrings)Mp.lanternStrings.visible=!!festivalOn(GS.day)&&GS.tmin/60>=19;
  for(const n of Mp.npcs){if(!n.fest)continue;if(f&&!n.atFest){n.atFest=1;n.home0=n.home;n.home=n.fest;n.x=n.fest[0];n.z=n.fest[1];n.wait=1;}else if(!f&&n.atFest){n.atFest=0;n.home=n.home0;n.x=n.home[0];n.z=n.home[1];}}}

/* festival nights (from 19:00): strings of paper lanterns in many colours hang from house to house */
const LCOL=['#ff4a3a','#ff9a2a','#ffd84a','#ff7ac0','#6ab0ff','#7ae070','#b07aff'];
export function buildLanternStrings(Mp,pairs){const G=new THREE.Group();Mp.group.add(G);G.visible=false;const line=new THREE.MeshBasicMaterial({color:'#3a2a20'}),mats=LCOL.map(c=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(1.5)}));
  const lg=new THREE.CylinderGeometry(.13,.13,.26,8),glowPts=[];let k=0;
  for(const [a,b] of pairs){const L=Math.hypot(b[0]-a[0],b[2]-a[2]),n=Math.max(4,Math.round(L/1.1)),pt=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-Math.sin(t*Math.PI)*Math.min(1.1,L*.06),a[2]+(b[2]-a[2])*t];
    for(let i=0;i<n;i++){const p=pt(i/n),q=pt((i+1)/n),s=new THREE.Mesh(new THREE.BoxGeometry(.02,.02,Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])),line);s.position.set((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2);s.lookAt(q[0],q[1],q[2]);G.add(s);
      if(i){const m=new THREE.Mesh(lg,mats[k++%mats.length]);m.position.set(p[0],p[1]-.2,p[2]);G.add(m);glowPts.push(p[0],p[1]-.2,p[2]);}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(glowPts,3));const glow=new THREE.Points(g,new THREE.PointsMaterial({map:GLOW_TEX(),size:1.6,color:'#ffd8a0',transparent:true,opacity:.6,depthWrite:false,blending:THREE.AdditiveBlending}));glow.frustumCulled=false;G.add(glow);
  Mp.lanternStrings=G;return G;}
let GT=null;function GLOW_TEX(){if(GT)return GT;const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d'),gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,32,32);GT=new THREE.CanvasTexture(c);return GT;}
