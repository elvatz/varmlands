/* W4 – Fishing. Rod from the Item Shop (hotbar 9). Face water and press Space:
   cast → wait → "!" press Space in time (tighter for rarer fish) → tug of war: hold Space to keep
   the line tension inside the green zone until the catch bar fills. Too much tension snaps the line.
   Spots: village + farm river ('river'), forest pond ('pond'), mountain lake ('lake'). Fish depend on spot and hour. */
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {bobberSpr} from '../art/art.js';
import {$} from '../core/dom.js';
import {TX,camera} from '../core/renderer.js';
import {burst} from '../core/particles.js';
import {AudioSys} from './audio.js';
import {INV} from './player.js';
import {tire} from './hunger.js';
import {hud,toast} from '../ui/hud.js';
import {hero} from '../core/hero.js';

const ANY=[[0,24]];
// rar: 0 common, 1 uncommon, 2 rare · h: hours [from,to) · price when sold
export const FISH={
  'Minnow':{spots:['river','pond','lake'],h:ANY,rar:0,price:12},
  'River Trout':{spots:['river'],h:[[5,19]],rar:0,price:35},
  'Silver Carp':{spots:['river'],h:[[6,11],[16,20]],rar:1,price:70},
  'Golden Eel':{spots:['river'],h:[[19,24],[0,5]],rar:2,price:220},
  'Pond Perch':{spots:['pond'],h:ANY,rar:0,price:30},
  'Mud Catfish':{spots:['pond'],h:[[17,24],[0,5]],rar:1,price:80},
  'Lily Koi':{spots:['pond'],h:[[6,10]],rar:2,price:260},
  'Ice Char':{spots:['lake'],h:ANY,rar:1,price:90},
  'Crystal Pike':{spots:['lake'],h:[[4,8],[20,24]],rar:2,price:320},
  // W6: the crystal spring at the bottom of the Old Mine (after the Prism Wyrm)
  'Glowfin':{spots:['spring'],h:ANY,rar:1,price:150},
  'Prism Koi':{spots:['spring'],h:ANY,rar:3,price:900},
};
export const RAR={0:{name:'Common',w:60,bite:.9,zone:.34,pull:.55,need:2.2},1:{name:'Uncommon',w:28,bite:.6,zone:.27,pull:.85,need:2.8},2:{name:'Rare',w:9,bite:.42,zone:.21,pull:1.15,need:3.4},3:{name:'Legendary',w:5,bite:.36,zone:.17,pull:1.35,need:4}};
const SPOTN={river:'rivers',pond:'the forest pond',lake:'the mountain lake',spring:'the crystal spring (Old Mine, floor 12)'};
const hourTxt=h=>h===ANY?'any time':h.map(([a,b])=>String(a).padStart(2,'0')+':00–'+String(b%24).padStart(2,'0')+':00').join(', ');
export const fishHint=n=>{const F=FISH[n];return RAR[F.rar].name+' · '+F.spots.map(s=>SPOTN[s]).join(', ')+' · '+hourTxt(F.h);};
export const isFish=n=>n in FISH;
const inHours=(F,hr)=>F.h.some(([a,b])=>hr>=a&&hr<b);
function pickFish(spot){if(spot==='spring')return Math.random()<.12?'Prism Koi':'Glowfin';const hr=(GS.tmin/60)%24,C=Object.entries(FISH).filter(([,F])=>F.spots.includes(spot)&&inHours(F,hr));
  let t=Math.random()*C.reduce((a,[,F])=>a+RAR[F.rar].w,0);for(const [n,F] of C){t-=RAR[F.rar].w;if(t<=0)return n;}return 'Minnow';}

/* water the hero is facing (cast point) or null */
export function facingWater(){const Mp=GS.M;if(!Mp||!Mp.fishSpot||!hero)return null;const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[hero.dir];
  for(const r of [2.4,1.8,1.2])if(Mp.gh(hero.x+d[0]*r,hero.z+d[1]*r)<-5)return[hero.x+d[0]*r,hero.z+d[1]*r];return null;}

let F=null,bob=null,line=null,BOBTX=null;
const panel=(title,help)=>{$('fishT').textContent=title;$('fishH').textContent=help||'';};
function showBar(on){$('fishBar').style.display=on?'':'none';$('fishProg').style.display=on?'':'none';}
export function startFishing(){
  if(!INV.items['Fishing Rod']){toast('You need a Fishing Rod. Bram’s Item Shop sells them.');AudioSys.sfx('deny');return false;}
  const w=facingWater();if(!w){toast('Face the water to cast your line');AudioSys.sfx('deny');return false;}
  const Mp=GS.M,y=Mp.waterY;BOBTX=BOBTX||TX(bobberSpr(),null,null,{nomip:1});
  bob=new THREE.Mesh(new THREE.PlaneGeometry(.32,.4),new THREE.MeshBasicMaterial({map:BOBTX,transparent:true,alphaTest:.4}));bob.position.set(w[0],y+.1,w[1]);Mp.group.add(bob);
  line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),new THREE.LineBasicMaterial({color:0xe8e0d0}));Mp.group.add(line);
  F={st:'wait',t:1.6+Math.random()*4,x:w[0],z:w[1],y,fish:null,T:.5,P:0,pull:0,pt:0,hold:false};GS.fishing=F;tire(.5);hero.moving=false;
  AudioSys.sfx('whoosh');burst('drop',w[0],y+.2,w[1],6);panel('Waiting for a bite…','Press Space when the bobber dips · Esc to reel in');showBar(false);$('fish').classList.add('show');return true;}
function end(msg,good){if(bob){bob.parent&&bob.parent.remove(bob);bob.geometry.dispose();}if(line){line.parent&&line.parent.remove(line);line.geometry.dispose();}bob=line=null;F=null;GS.fishing=null;
  $('fish').classList.remove('show');if(msg){toast(msg);AudioSys.sfx(good?'catch':'deny');}hud();}
export const stopFishing=()=>{if(F)end(null);};
/* Space / Use button while fishing (down = pressed, false = released) */
export function fishKey(code,down){if(!F)return;
  if(code==='Escape'||code==='KeyE'){if(down)end('You reel in your line.');return;}
  if(code!=='Space'&&code!=='KeyF')return;
  if(F.st==='wait'&&down)end('Too early! The fish swam off.');
  else if(F.st==='bite'&&down){F.st='tug';F.t=12;F.T=.55;F.P=.15;showBar(true);panel('Reel it in!','Hold Space to pull · keep the marker in the green zone');AudioSys.sfx('hit');}
  else if(F.st==='tug')F.hold=down;}
function catchIt(){const n=F.fish;INV.items[n]=(INV.items[n]||0)+1;INV.fishLog[n]=(INV.fishLog[n]||0)+1;burst('drop',F.x,F.y+.3,F.z,14);
  const first=INV.fishLog[n]===1;end('Caught: '+n+' ('+RAR[FISH[n].rar].name+')!'+(first?' New species for your log.':''),true);}
export function updFishing(dt,T){if(!F)return;F.t-=dt;
  const dip=F.st==='bite'?.12:F.st==='tug'?.08:0;if(bob){bob.position.y=F.y+.1+Math.sin(T*3)*.03-dip;bob.quaternion.copy(camera.quaternion);
    const p=line.geometry.attributes.position;p.setXYZ(0,hero.x+.25,hero.y+1.15,hero.z);p.setXYZ(1,bob.position.x,bob.position.y+.15,bob.position.z);p.needsUpdate=true;}
  if(F.st==='wait'){if(F.t<=0){F.fish=pickFish(GS.M.fishSpot);F.st='bite';F.t=RAR[FISH[F.fish].rar].bite;panel('!  A bite!  Press Space!','');AudioSys.sfx('encounter');burst('drop',F.x,F.y+.2,F.z,8);}}
  else if(F.st==='bite'){if(F.t<=0)end('Too slow… it got away.');}
  else if(F.st==='tug'){const R=RAR[FISH[F.fish].rar];
    if((F.pt-=dt)<=0){F.pt=.35+Math.random()*.6;F.pull=(Math.random()<.5?-1:1)*(.4+Math.random()*.6);}
    F.T+=((F.hold?.85:-.65)+F.pull*R.pull)*dt;const lo=.55-R.zone/2,hi=.55+R.zone/2,inZ=F.T>lo&&F.T<hi;
    F.P+=(inZ?1:-.45)*dt/R.need;
    $('fishZone').style.left=lo*100+'%';$('fishZone').style.width=R.zone*100+'%';$('fishMark').style.left=Math.max(0,Math.min(1,F.T))*100+'%';$('fishProg').firstChild.style.width=Math.max(0,Math.min(1,F.P))*100+'%';
    $('fishMark').classList.toggle('ok',inZ);
    if(F.T>=1)end('Snap! The line broke.');else if(F.T<=0||F.P<=0)end('It slipped off the hook…');else if(F.P>=1)catchIt();else if(F.t<=0)end('The fish wore you out and escaped.');}}
