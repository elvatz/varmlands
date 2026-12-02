import * as THREE from 'three';
/* Clock, day/night lighting and sleeping. */
import {WEEK,weekday} from './schedule.js';
import {applyRanchSizes,livestockNewDay} from './livestock.js';
import {INTS} from '../maps/interiors.js';
import {dropMap} from '../maps/index.js';
import {newDayMessages} from './seasons.js';
import {SEASONS,curSeason,dateOf,yearOf} from '../core/season.js';
import {GS} from '../core/state.js';
import {AudioSys} from './audio.js';
import {$,clampN} from '../core/dom.js';
import {FOGC,scene} from '../core/renderer.js';
import {BGU} from '../core/post.js';
import {goMap} from '../maps/index.js';
import {HS,INV,QUEST} from './player.js';
import {say} from '../ui/dialog.js';
import {saveGame} from './save.js';
import {FIELD,repaintTile,updCrop} from './farming.js';
import {closeShop,shopOpen} from './shops.js';
import {WORK} from './monsters.js';
import {regrowTrees} from './trees.js';
import {questText} from './quests.js';
import {hud,toast} from '../ui/hud.js';
import {toggleBag} from '../ui/bag.js';
import {toggleMon} from '../ui/monsters.js';
import {hero} from '../core/hero.js';
import {finishBuilding,homeWake} from './house.js';
import {buffLabel} from './cooking.js';
import {buffActive} from './player.js';
import {resetMine} from './mining.js';
import {returnExpeditions} from './expeditions.js';

export let night=0;
export async function sleep(force){if(GS.busy)return;GS.busy=true;GS.talking=null;$('dlg').classList.remove('show');if(shopOpen)closeShop();toggleBag(false);toggleMon(false);const f=$('fade');f.querySelector('span').textContent=force?'Midnight… you collapse into sleep':'Zzz…';f.classList.add('on');AudioSys.sfx('sleep');await new Promise(r=>setTimeout(r,1300));
  GS.day++;GS.tmin=360;GS.hunger=Math.max(20,GS.hunger-20);for(const w of WORK.values())w.count=0;HS.hp=HS.mhp;HS.mp=HS.mmp;for(const m of INV.mon){m.hp=m.mhp;m.mp=m.mmp;}let grown=0;for(let i=0;i<600;i++){if(FIELD.crop[i]&&FIELD.wet[i]&&FIELD.stage[i]<3){FIELD.stage[i]++;grown++;}FIELD.wet[i]=0;if(FIELD.till[i]&&!FIELD.crop[i])FIELD.till[i]=0;if(GS.fieldCanvas)repaintTile(i);updCrop(i);}const regrown=regrowTrees();const built=finishBuilding();resetMine();const back=returnExpeditions();const brM=QUEST.bridge&&GS.day-QUEST.bridge.day===10?'Wendel has finished the bridge at Cliffside Crossing!':'';const seaM=newDayMessages();const lvM=livestockNewDay({feed:INV.mon.some(m=>m.job==='feed'&&!m.away),collect:INV.mon.some(m=>m.job==='collect'&&!m.away)},()=>{for(const id of ['farm','in:coop','in:barn'])dropMap(id);applyRanchSizes(INTS);});
  f.querySelector('span').textContent='Day '+GS.day;await new Promise(r=>setTimeout(r,900));GS.busy=false;
  /* no house yet (the Chief has not given you the farm): you wake up in old Corwin’s house again */
  if((QUEST.story||0)<2){await goMap('in:capt',[-1.25,.15],'right');saveGame();hud();setTimeout(()=>say('Captain Corwin',['Morning. Found you dozing out by the road last night, so I carried you back here.','You really ought to go and see Chief Oswin. Big house at the top of the village, north across the bridge.']),900);return;}
  const wake=homeWake();if(GS.M.id!=='in:home'||built)await goMap('in:home',wake,'down');else{hero.x=wake[0];hero.z=wake[1];hero.dir='down';f.classList.remove('on');}
  saveGame();hud();toast((grown?grown+' crops grew overnight':'A bright morning. Don’t forget to water!')+(regrown?' · '+regrown+(regrown>1?' trees have':' tree has')+' grown back':''));if(built)setTimeout(()=>{toast(built);AudioSys.sfx('catch');},2400);if(back)setTimeout(()=>{toast(back);AudioSys.sfx('coin');},built?5200:2400);if(brM)setTimeout(()=>{toast(brM);AudioSys.sfx('catch');},(built||back)?8000:2400);if(seaM)setTimeout(()=>{toast(seaM);GS.toastT=5;AudioSys.sfx('catch');},(built||back||brM)?10600:5000);if(lvM)setTimeout(()=>{toast(lvM);GS.toastT=5;AudioSys.sfx('coin');},(seaM?13600:(built||back||brM)?10600:5000)+400);}
const LKEY=[[6,[1,.8,.6],1.9,.8,[1,.9,.8]],[9,[1,.886,.72],2.6,.95,[1,1,1]],[15.5,[1,.886,.72],2.6,.95,[1,1,1]],[18,[1,.6,.34],1.9,.76,[1.06,.78,.6]],[19.8,[.46,.56,.9],.95,.6,[.42,.5,.82]],[24,[.4,.5,.88],.8,.55,[.34,.42,.76]]];
function dayLight(){const h=GS.tmin/60;let i=0;while(i<LKEY.length-2&&h>LKEY[i+1][0])i++;const A=LKEY[i],B=LKEY[i+1],k=clampN((h-A[0])/(B[0]-A[0]),0,1),L=(a,b)=>a+(b-a)*k;
  GS.sun.color.setRGB(L(A[1][0],B[1][0]),L(A[1][1],B[1][1]),L(A[1][2],B[1][2]));GS.hemi.color.set(GS.M.hemiC||'#c8d8f4');GS.hemi.groundColor.set(GS.M.hemiG||'#5a4a30');GS.sun.intensity=L(A[2],B[2]);GS.hemi.intensity=L(A[3],B[3]);
  const t=[0,1,2].map(j=>L(A[4][j],B[4][j]));BGU.uDay.value.set(t[0],t[1],t[2]);scene.fog.color.setRGB(FOGC.r*t[0],FOGC.g*t[1],FOGC.b*t[2]);night=clampN((h-17.6)/2,0,1);BGU.uNight.value=night;
  if(GS.M.moon){GS.sun.intensity*=.5;GS.hemi.intensity*=.7;GS.sun.color.lerp(MOONC,.45);BGU.uDay.value.multiply(MOONV);BGU.uNight.value=Math.max(BGU.uNight.value,.45);scene.fog.color.multiplyScalar(.6);}
  if(GS.M.indoor){GS.sun.color.setRGB(1,.86,.68);GS.sun.intensity=1.5;GS.hemi.intensity=1.05;if(GS.M.mine){const lit=!GS.M.dark,lamp=!!INV.items.Lantern;GS.sun.intensity=lit?.7:.04;GS.hemi.intensity=lit?.62:lamp?.3:.12;}BGU.uDay.value.set(0,0,0);BGU.uNight.value=0;scene.fog.color.setRGB(.03,.025,.04);}
  if(GS.M.light)GS.M.light(h,night);}
const MOONC=new THREE.Color(.55,.65,1),MOONV=new THREE.Vector3(.62,.7,.95);
let lastMin=-1,lastBuff='';
export function clockText(){const h=Math.floor(GS.tmin/60)%24,m=Math.floor(GS.tmin%60/10)*10,ph=GS.tmin<660?'Morning':GS.tmin<900?'Noon':GS.tmin<1110?'Evening':'Night';return SEASONS[curSeason()]+' '+dateOf(GS.day)+' ('+WEEK[weekday()]+') · Y'+yearOf(GS.day)+' · '+String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+' '+ph;}
export function updTime(dt){GS.tmin+=dt*60/42;GS.hunger=Math.max(0,GS.hunger-dt*100/((hero.moving?(hero.run?22:36):96)*42)*(buffActive()?.slow?.5:1));const bl=buffLabel();if(bl!==lastBuff){lastBuff=bl;hud();}const mm=Math.floor(GS.tmin/10);if(mm!==lastMin){lastMin=mm;$('day').textContent=clockText();const hg=$('hung');hg.textContent=GS.hunger<=0?'Hungry!':'Fullness '+Math.round(GS.hunger)+'%';hg.classList.toggle('low',GS.hunger<20);$('questT').textContent=questText();}
  if(GS.hunger<=0&&!GS.wasHungry){GS.wasHungry=true;toast('You’re hungry! You can only walk. Eat bread or crops from your Bag (B).');AudioSys.sfx('deny');}else if(GS.hunger>0)GS.wasHungry=false;
  if(GS.tmin>=1440&&!GS.busy&&!GS.talking)sleep(true);dayLight();}
