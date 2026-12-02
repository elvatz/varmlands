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
import {heroPose,rodTip} from '../core/heroact.js';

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
  // the sea at the Old Harbor
  'Mackerel':{spots:['sea'],h:ANY,rar:0,price:40},
  'Sea Bass':{spots:['sea'],h:[[5,11],[16,21]],rar:1,price:95},
  'Red Snapper':{spots:['sea'],h:[[9,16]],rar:2,price:280},
  // W6: the crystal spring at the bottom of the Old Mine (after the Prism Wyrm)
  'Glowfin':{spots:['spring'],h:ANY,rar:1,price:150},
  'Prism Koi':{spots:['spring'],h:ANY,rar:3,price:900},
  // W8: legendary fish of the Crystal Lake (floor 12)
  'Abyss Lanternfish':{spots:['spring'],h:ANY,rar:2,price:420},
  'Moonscale Arowana':{spots:['spring'],h:[[18,24],[0,6]],rar:3,price:1600},
  'Ancient Sturgeon':{spots:['spring'],h:[[6,18]],rar:3,price:1800},
};
export const RAR={0:{name:'Common',w:60,bite:.9,zone:.34,pull:.55,need:2.2},1:{name:'Uncommon',w:28,bite:.6,zone:.27,pull:.85,need:2.8},2:{name:'Rare',w:9,bite:.42,zone:.21,pull:1.15,need:3.4},3:{name:'Legendary',w:5,bite:.36,zone:.17,pull:1.35,need:4}};
const SPOTN={sea:'the sea (Old Harbor)',river:'rivers',pond:'the forest pond',lake:'the mountain lake',spring:'the Crystal Lake (Old Mine, floor 12)'};
const hourTxt=h=>h===ANY?'any time':h.map(([a,b])=>String(a).padStart(2,'0')+':00–'+String(b%24).padStart(2,'0')+':00').join(', ');
export const fishHint=n=>{const F=FISH[n];return RAR[F.rar].name+' · '+F.spots.map(s=>SPOTN[s]).join(', ')+' · '+hourTxt(F.h);};
export const isFish=n=>n in FISH;
const inHours=(F,hr)=>F.h.some(([a,b])=>hr>=a&&hr<b);
function pickFish(spot){const hr=(GS.tmin/60)%24,C=Object.entries(FISH).filter(([,F])=>F.spots.includes(spot)&&inHours(F,hr));
  const w=F=>RAR[F.rar].w*(F.rar>=2?1+(fishLv()-1)*.12:1);let t=Math.random()*C.reduce((a,[,F])=>a+w(F),0);for(const [n,F] of C){t-=w(F);if(t<=0)return n;}return C.length?C[0][0]:'Minnow';}
/* W8: fishing level 1–10. Each catch gives EXP; higher levels widen the bite window and the green zone,
   weaken the fish's pull and fill the catch bar faster (and rare fish bite a little more often). */
export const FISH_MAX=10,fishXpNeed=lv=>12+lv*10;
export const fishLv=()=>(INV.fishing&&INV.fishing.lv)||1;
function diff(R){const k=fishLv()-1;return{bite:R.bite*(1+k*.09),zone:Math.min(.5,R.zone+k*.018),pull:R.pull*Math.max(.5,1-k*.055),need:R.need*Math.max(.6,1-k*.04)};}
function fishXp(x){const S=INV.fishing||(INV.fishing={lv:1,xp:0});if(S.lv>=FISH_MAX)return'';S.xp+=x;let up=false;while(S.lv<FISH_MAX&&S.xp>=fishXpNeed(S.lv)){S.xp-=fishXpNeed(S.lv);S.lv++;up=true;}
  return up?' Fishing Lv '+S.lv+'!':'';}
export const fishLvText=()=>{const S=INV.fishing||{lv:1,xp:0};return'Fishing Lv '+S.lv+(S.lv>=FISH_MAX?' (max)':' · EXP '+S.xp+'/'+fishXpNeed(S.lv));};

/* water the hero is facing (cast point) or null */
export function facingWater(){const Mp=GS.M;if(!Mp||!Mp.fishSpot||!hero)return null;const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[hero.dir];
  for(const r of hero.dir==='up'?[5.6,5,4.4,3.8,3.2,2.6,2,1.4]:[2.6,2,1.4])if(Mp.gh(hero.x+d[0]*r,hero.z+d[1]*r)<-5)return[hero.x+d[0]*r,hero.z+d[1]*r];return null;}

let F=null,bob=null,line=null,BOBTX=null;
const panel=(title,help)=>{$('fishT').textContent=title;$('fishH').textContent=help||'';};
function showBar(on){$('fishBar').style.display=on?'':'none';$('fishProg').style.display=on?'':'none';}
export function startFishing(){
  if(!INV.items['Fishing Rod']){toast('You need a Fishing Rod. Bram’s Item Shop sells them.');AudioSys.sfx('deny');return false;}
  const w=facingWater();if(!w){toast('Face the water to cast your line');AudioSys.sfx('deny');return false;}
  const Mp=GS.M,y=Mp.waterY;BOBTX=BOBTX||TX(bobberSpr(),null,null,{nomip:1});
  bob=new THREE.Mesh(new THREE.PlaneGeometry(.32,.4),new THREE.MeshBasicMaterial({map:BOBTX,transparent:true,alphaTest:.4}));bob.position.set(w[0],y+.1,w[1]);Mp.group.add(bob);
  {const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(LN*2*3),3));const idx=[];for(let k=0;k<LN-1;k++){const a=k*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}g.setIndex(idx);
    line=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xf8f4ea,side:THREE.DoubleSide}));line.frustumCulled=false;line.visible=false;line.renderOrder=6;Mp.group.add(line);}bob.visible=false;
  F={st:'wait',t:2.2+Math.random()*4,x:w[0],z:w[1],y,fish:null,T:.5,P:0,pull:0,pt:0,hold:false,a:0,landed:false,rt:0};GS.fishing=F;tire(.5);hero.moving=false;
  AudioSys.sfx('cast');heroPose('fish',0);panel('Waiting for a bite…  ·  '+fishLvText().split(' · ')[0],'Press Space when the bobber dips · Esc to reel in');showBar(false);$('fish').classList.add('show');return true;}
function end(msg,good){if(!good)heroPose(null);if(bob){bob.parent&&bob.parent.remove(bob);bob.geometry.dispose();}if(line){line.parent&&line.parent.remove(line);line.geometry.dispose();}bob=line=null;F=null;GS.fishing=null;
  $('fish').classList.remove('show');if(msg){toast(msg);AudioSys.sfx(good?'catch':'deny');}hud();}
export const stopFishing=()=>{if(F)end(null);};
/* Space / Use button while fishing (down = pressed, false = released) */
export function fishKey(code,down){if(!F)return;
  if(code==='Escape'||code==='KeyE'){if(down)end('You reel in your line.');return;}
  if(code!=='Space'&&code!=='KeyF')return;
  if(F.st==='wait'&&down)end('Too early! The fish swam off.');
  else if(F.st==='bite'&&down){F.st='tug';F.t=12;F.T=.55;F.P=.15;showBar(true);panel('Reel it in!','Hold Space to pull · keep the marker in the green zone');AudioSys.sfx('hit');}
  else if(F.st==='tug')F.hold=down;}
function catchIt(){heroPose('fish',7);setTimeout(()=>{if(!GS.fishing)heroPose(null);},800);const n=F.fish;INV.items[n]=(INV.items[n]||0)+1;INV.fishLog[n]=(INV.fishLog[n]||0)+1;burst('drop',F.x,F.y+.3,F.z,14);
  const first=INV.fishLog[n]===1,up=fishXp([4,8,15,30][FISH[n].rar]);end('Caught: '+n+' ('+RAR[FISH[n].rar].name+')!'+(first?' New species for your log.':'')+up,true);}
/* rod pose (chibi fish frames, line drawn here instead of in the sprite) and the sagging line */
const LN=18,CAST=[250,200,120],_a=new THREE.Vector3();
function rodPose(dt){F.a+=dt*1000;let i;if(F.st==='wait'){let t=F.a;i=0;for(const ms of CAST){if(t<ms)break;t-=ms;i++;}if(i>=3)i=3+(Math.floor(t/450)&1);}else i=F.st==='bite'?5:6;heroPose('fish',i);
  if(!F.landed&&i>=3){F.landed=true;bob.visible=line.visible=true;AudioSys.sfx('splash');burst('drop',F.x,F.y+.2,F.z,6);}return i;}
const _p=[],_d=new THREE.Vector3(),_s=new THREE.Vector3(),_v=new THREE.Vector3();for(let k=0;k<LN;k++)_p.push(new THREE.Vector3());
/* the line is a thin camera-facing ribbon (a 1-px GL line vanishes at this zoom) */
function drawLine(){const tip=rodTip()||_a.set(hero.x+.3,hero.y+1.3,hero.z),b=bob.position,sag=F.st==='tug'?(F.hold?.02:.12):F.st==='bite'?.08:.35,L=1+Math.hypot(b.x-tip.x,b.z-tip.z)*.15;
  for(let k=0;k<LN;k++){const t=k/(LN-1);_p[k].set(tip.x+(b.x-tip.x)*t,tip.y+(b.y+.12-tip.y)*t-Math.sin(t*Math.PI)*sag*L,tip.z+(b.z-tip.z)*t);}
  const p=line.geometry.attributes.position,W=.018;camera.getWorldDirection(_v);
  for(let k=0;k<LN;k++){_d.subVectors(_p[Math.min(LN-1,k+1)],_p[Math.max(0,k-1)]).normalize();_s.crossVectors(_d,_v).normalize().multiplyScalar(W);const q=_p[k];p.setXYZ(k*2,q.x+_s.x,q.y+_s.y,q.z+_s.z);p.setXYZ(k*2+1,q.x-_s.x,q.y-_s.y,q.z-_s.z);}p.needsUpdate=true;}
export function updFishing(dt,T){if(!F)return;F.t-=dt;rodPose(dt);
  const dip=F.st==='bite'?.12:F.st==='tug'?.08:0;if(bob){bob.position.y=F.y+.1+Math.sin(T*3)*.03-dip;bob.quaternion.copy(camera.quaternion);if(F.landed)drawLine();}
  if(F.st==='tug'&&F.hold&&(F.rt-=dt)<0){F.rt=.11;AudioSys.sfx('reel');}
  if(F.st==='wait'){if(F.t<=0&&F.landed){F.fish=pickFish(GS.M.fishSpot);F.st='bite';F.t=diff(RAR[FISH[F.fish].rar]).bite;panel('!  A bite!  Press Space!','');AudioSys.sfx('encounter');AudioSys.sfx('splash');burst('drop',F.x,F.y+.2,F.z,8);}}
  else if(F.st==='bite'){if(F.t<=0)end('Too slow… it got away.');}
  else if(F.st==='tug'){const R=diff(RAR[FISH[F.fish].rar]);
    if((F.pt-=dt)<=0){F.pt=.35+Math.random()*.6;F.pull=(Math.random()<.5?-1:1)*(.4+Math.random()*.6);}
    F.T+=((F.hold?.85:-.65)+F.pull*R.pull)*dt;const lo=.55-R.zone/2,hi=.55+R.zone/2,inZ=F.T>lo&&F.T<hi;
    F.P+=(inZ?1:-.45)*dt/R.need;
    $('fishZone').style.left=lo*100+'%';$('fishZone').style.width=R.zone*100+'%';$('fishMark').style.left=Math.max(0,Math.min(1,F.T))*100+'%';$('fishProg').firstChild.style.width=Math.max(0,Math.min(1,F.P))*100+'%';
    $('fishMark').classList.toggle('ok',inZ);
    if(F.T>=1)end('Snap! The line broke.'+fishXp(1));else if(F.T<=0||F.P<=0)end('It slipped off the hook…'+fishXp(1));else if(F.P>=1)catchIt();else if(F.t<=0)end('The fish wore you out and escaped.'+fishXp(1));}}
