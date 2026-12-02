/* Field tiles, tools and crops. */
import {give} from './player.js';
import {acting,heroAct,metalOf} from '../core/heroact.js';
import {CROP,SEASON_CROPS} from '../core/crops.js';
import {SEASONS,curSeason} from '../core/season.js';
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {paintFieldTile,toolIcon} from '../art/art.js';
import {AudioSys} from './audio.js';
import {FOODN} from './battle.js';
import {burst} from '../core/particles.js';
import {INV} from './player.js';
import {tire} from './hunger.js';
import {shopOpen} from './shops.js';
import {millOpen} from './mill.js';
import {hud,toast} from '../ui/hud.js';
import {bagOpen} from '../ui/bag.js';
import {monOpen} from '../ui/monsters.js';
import {hero} from '../core/hero.js';
import {HOE,toolName} from './tools.js';
import {chop,nearTree} from './trees.js';
import {startFishing} from './fishing.js';
import {mineRock,nearRock} from './mining.js';

/* ================= PETA 2: RUMAH & LADANG ================= */
export const FB={x0:-12,z0:-6,w:30,h:20};
export const FIELD={till:new Uint8Array(600),wet:new Uint8Array(600),crop:new Array(600).fill(''),stage:new Uint8Array(600)};
export let cropMeshes={};
export const TOOLS=['hand','hoe','can','lobak','tomat','labu','rumput','axe','pick','rod','sickle'],TOOLN={hand:'Hand / Harvest',hoe:'Hoe',can:'Watering Can',lobak:'Turnip Seeds',tomat:'Tomato Seeds',labu:'Pumpkin Seeds',axe:'Axe'};
export const toolLabel=k=>k==='sickle'?(INV.items.Sickle?'Sickle':'Sickle (Rosa’s ranch)'):CROP[k]&&!TOOLN[k]?CROP[k].name+' Seeds':k==='pick'?(INV.tools.pick?toolName('pick'):'Pickaxe (not yet)'):k==='rod'?(INV.items['Fishing Rod']?'Fishing Rod':'Fishing Rod (Item Shop)'):k==='hoe'||k==='axe'?toolName(k):TOOLN[k];
export function fieldIdx(x,z){const tx=Math.floor(x-FB.x0),tz=Math.floor(z-FB.z0);if(tx<0||tz<0||tx>=FB.w||tz>=FB.h)return -1;return tz*FB.w+tx;}
export function repaintTile(i){const g=GS.fieldCanvas.getContext('2d');paintFieldTile(g,i%FB.w,Math.floor(i/FB.w),{till:FIELD.till[i],wet:FIELD.wet[i],crop:FIELD.crop[i],stage:FIELD.stage[i]});GS.fieldTex.needsUpdate=true;}
const _m=new THREE.Matrix4(),_p=new THREE.Vector3(),_q=new THREE.Quaternion(),_s=new THREE.Vector3();
export function updCrop(i){const cr=FIELD.crop[i],st=FIELD.stage[i];for(const k in cropMeshes){const on=cr&&k===cr+st;const im=cropMeshes[k];_p.set(FB.x0+(i%FB.w)+.5,0,FB.z0+Math.floor(i/FB.w)+.62);const s=on?1:0;_s.set(s,s,s);_m.compose(_p,_q,_s);im.setMatrixAt(i,_m);im.instanceMatrix.needsUpdate=true;}}
/* weeds on the abandoned farm (new game): INV.weeds holds tile indices; pull them by hand, hoe or sickle them away */
export const isWeed=i=>!!(INV.weeds&&INV.weeds.length&&INV.weeds.includes(i));
export function updWeed(i){const im=GS.weedMesh;if(!im)return;const on=isWeed(i);_p.set(FB.x0+(i%FB.w)+.5,0,FB.z0+Math.floor(i/FB.w)+.55);const s=on?.8+((i*37)%7)/20:0;_s.set((i%2?-1:1)*s,s,s);_m.compose(_p,_q,_s);im.setMatrixAt(i,_m);im.instanceMatrix.needsUpdate=true;}
function clearWeed(i){const k=INV.weeds.indexOf(i);if(k>=0)INV.weeds.splice(k,1);updWeed(i);burst('leaf',FB.x0+(i%FB.w)+.5,.4,FB.z0+Math.floor(i/FB.w)+.5,8);}
export function facing(){const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[hero.dir];return[hero.x+d[0]*.8,hero.z+d[1]*.8];}
/* field tiles the hoe works from tile i: Stone 1, Copper 3 in a row, Iron 3×3 (forward from the hero) */
export function hoeArea(i){const T=HOE[INV.tools.hoe],d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[hero.dir],tx=i%FB.w,tz=Math.floor(i/FB.w),out=[],h=(T.wide-1)/2;
  for(let f=0;f<T.len;f++)for(let w=-h;w<=h;w++){const x=tx+d[0]*f-d[1]*w,z=tz+d[1]*f+d[0]*w;if(x>=0&&z>=0&&x<FB.w&&z<FB.h)out.push(z*FB.w+x);}return out;}
export function useTool(){if(!hero||GS.talking||shopOpen||bagOpen||monOpen||millOpen||GS.busy||acting())return;const k=TOOLS[GS.tool];
  if(GS.fishing)return;
  if(INV.kit===false&&k!=='hand'){toast('Your hands are empty. Your tools are in the supply box beside your house.');AudioSys.sfx('deny');return;}
  if(k==='rod'){startFishing();hud();return;}
  if(k==='pick'){const r=nearRock();if(r)heroAct('pickaxe',metalOf('pick'),()=>{mineRock(r);});else{toast(GS.M.mine?'Face a rock to mine it':'Rocks to mine are down in the Old Mine');AudioSys.sfx('deny');}hud();return;}
  if(k==='axe'){const t=nearTree();if(t)heroAct('axe',metalOf('axe'),()=>{chop(t);});else{toast('Face a tree with a red ribbon to chop it');AudioSys.sfx('deny');}hud();return;}
  if(k==='sickle'&&!INV.items.Sickle){toast('You need a Sickle. Rosa at the ranch sells one.');AudioSys.sfx('deny');return;}
  if(GS.M.id!=='farm'){if(nearTree())toast('Select the Axe (7) to chop');return;}
  const [fx,fz]=facing(),i=fieldIdx(fx,fz);
  if(k==='can'&&GS.M.gh(fx,fz)<-5){heroAct('water','iron',()=>{INV.water=30;AudioSys.sfx('splash');burst('drop',fx,-.6,fz,10);toast('Watering can refilled (30)');hud();});return;}
  if(i<0){if(nearTree())toast('Select the Axe (7) to chop');else if(k!=='hand')toast('Use tools inside the field');AudioSys.sfx('deny');return;}
  const cx=FB.x0+(i%FB.w)+.5,cz=FB.z0+Math.floor(i/FB.w)+.5;
  if(isWeed(i)&&(k==='hand'||k==='sickle')){heroAct(k==='sickle'?'sickle':'harvest',k==='sickle'?metalOf('hoe'):null,()=>{if(!isWeed(i))return;clearWeed(i);AudioSys.sfx('swing');tire(.3);if(Math.random()<.2){give('Fodder',1);toast('+1 Fodder');}hud();});return;}
  if(isWeed(i)&&k!=='hoe'){toast('Weeds! Pull them by hand (1) or clear them with the hoe (2).');AudioSys.sfx('deny');return;}
  if(k==='hoe'){const A=hoeArea(i).filter(j=>!FIELD.crop[j]);if(!A.length){toast('There is a crop here');AudioSys.sfx('deny');return;}
    heroAct('hoe',metalOf('hoe'),()=>{for(const j of A){if(isWeed(j)){clearWeed(j);continue;}FIELD.till[j]=1;repaintTile(j);burst('dust',FB.x0+(j%FB.w)+.5,.1,FB.z0+Math.floor(j/FB.w)+.5,A.length>1?4:12);}AudioSys.sfx('hoe');tire(HOE[INV.tools.hoe].hunger);hud();});}
  else if(k==='can'){if(!INV.water){toast('Watering can is empty — refill at the river (east of the field)');AudioSys.sfx('deny');return;}if(!FIELD.till[i]){toast('Till the soil first');AudioSys.sfx('deny');return;}
    heroAct('water','iron',()=>{FIELD.wet[i]=1;INV.water--;repaintTile(i);AudioSys.sfx('water');burst('drop',cx,.6,cz,10);tire(.8);hud();});}
  else if(CROP[k]){if(!CROP[k].seasons.includes(curSeason())){toast(CROP[k].name+' won’t grow in '+SEASONS[curSeason()]);AudioSys.sfx('deny');return;}if(!FIELD.till[i]){toast('Till the soil first');AudioSys.sfx('deny');return;}if(FIELD.crop[i]){toast('Already planted');AudioSys.sfx('deny');return;}
    if(!(INV.seed[k]>0)){toast('Out of seeds — buy more at the Item Shop');AudioSys.sfx('deny');return;}heroAct('harvest',null,()=>{if(FIELD.crop[i]||!(INV.seed[k]>0))return;INV.seed[k]--;FIELD.crop[i]=k;FIELD.stage[i]=0;repaintTile(i);updCrop(i);AudioSys.sfx('seed');tire(.5);hud();});}
  else if(k==='sickle'){if(FIELD.crop[i]==='rumput'&&FIELD.stage[i]>=2){heroAct('sickle',metalOf('hoe'),()=>{if(FIELD.crop[i]!=='rumput')return;const q=FIELD.stage[i]>=3?2:1;give('Fodder',q);FIELD.stage[i]=1;repaintTile(i);updCrop(i);AudioSys.sfx('swing');burst('leaf',cx,.4,cz,10);toast('+'+q+' Fodder · the grass will grow back');tire(.4);hud();});}
    else{toast(FIELD.crop[i]==='rumput'?'The grass is still too short':'Cut grass with the sickle (plant Grass Seeds, slot 7)');AudioSys.sfx('deny');}}
  else if(k==='hand'){if(FIELD.crop[i]==='rumput'){toast('Cut grass with the sickle (key -)');return;}if(FIELD.crop[i]&&FIELD.stage[i]>=3){heroAct('harvest',null,()=>{const c=FIELD.crop[i];if(!c||FIELD.stage[i]<3)return;INV.crop[c]++;FIELD.crop[i]='';FIELD.stage[i]=0;FIELD.till[i]=0;FIELD.wet[i]=0;repaintTile(i);updCrop(i);tire(.6);AudioSys.sfx('harvest');burst('leaf',cx,.6,cz,10);toast('+1 '+FOODN[c]+' (added to bag)');hud();});}
    else if(FIELD.crop[i]){toast('Not ready yet — water it and sleep to pass the day');}}
  hud();}
/* hotbar icons; hoe and axe show their tier colour, so call again after an upgrade */
export function refreshToolIcons(){document.querySelectorAll('#bar button').forEach((b,i)=>{const k=TOOLS[i];b.querySelector('img').src=toolIcon(k,INV.tools[k]||1).toDataURL();b.style.opacity=(INV.kit===false&&k!=='hand')?.25:(k==='pick'&&!INV.tools.pick)||(k==='rod'&&!INV.items['Fishing Rod'])||(k==='sickle'&&!INV.items.Sickle)?.45:'';});}
/* W8: hotbar slots 4–6 hold this season's seeds */
export function setSeasonTools(){SEASON_CROPS[curSeason()].forEach((k,j)=>{TOOLS[3+j]=k;const b=document.querySelectorAll('#bar button')[3+j];if(b)b.querySelector('img').alt=CROP[k].name+' seeds';});refreshToolIcons();}
refreshToolIcons();
document.querySelectorAll('#bar button').forEach((b,i)=>{b.onclick=()=>{GS.tool=i;hud();AudioSys.sfx('ui');};});
