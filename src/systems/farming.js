/* Field tiles, tools and crops. */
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
export const TOOLS=['hand','hoe','can','lobak','tomat','labu','axe','pick','rod'],TOOLN={hand:'Hand / Harvest',hoe:'Hoe',can:'Watering Can',lobak:'Turnip Seeds',tomat:'Tomato Seeds',labu:'Pumpkin Seeds',axe:'Axe'};
export const toolLabel=k=>k==='pick'?(INV.tools.pick?toolName('pick'):'Pickaxe (not yet)'):k==='rod'?(INV.items['Fishing Rod']?'Fishing Rod':'Fishing Rod (Item Shop)'):k==='hoe'||k==='axe'?toolName(k):TOOLN[k];
export function fieldIdx(x,z){const tx=Math.floor(x-FB.x0),tz=Math.floor(z-FB.z0);if(tx<0||tz<0||tx>=FB.w||tz>=FB.h)return -1;return tz*FB.w+tx;}
export function repaintTile(i){const g=GS.fieldCanvas.getContext('2d');paintFieldTile(g,i%FB.w,Math.floor(i/FB.w),{till:FIELD.till[i],wet:FIELD.wet[i],crop:FIELD.crop[i],stage:FIELD.stage[i]});GS.fieldTex.needsUpdate=true;}
const _m=new THREE.Matrix4(),_p=new THREE.Vector3(),_q=new THREE.Quaternion(),_s=new THREE.Vector3();
export function updCrop(i){const cr=FIELD.crop[i],st=FIELD.stage[i];for(const k in cropMeshes){const on=cr&&k===cr+st;const im=cropMeshes[k];_p.set(FB.x0+(i%FB.w)+.5,0,FB.z0+Math.floor(i/FB.w)+.62);const s=on?1:0;_s.set(s,s,s);_m.compose(_p,_q,_s);im.setMatrixAt(i,_m);im.instanceMatrix.needsUpdate=true;}}
export function facing(){const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[hero.dir];return[hero.x+d[0]*.8,hero.z+d[1]*.8];}
/* field tiles the hoe works from tile i: Stone 1, Copper 3 in a row, Iron 3×3 (forward from the hero) */
export function hoeArea(i){const T=HOE[INV.tools.hoe],d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[hero.dir],tx=i%FB.w,tz=Math.floor(i/FB.w),out=[],h=(T.wide-1)/2;
  for(let f=0;f<T.len;f++)for(let w=-h;w<=h;w++){const x=tx+d[0]*f-d[1]*w,z=tz+d[1]*f+d[0]*w;if(x>=0&&z>=0&&x<FB.w&&z<FB.h)out.push(z*FB.w+x);}return out;}
export function useTool(){if(!hero||GS.talking||shopOpen||bagOpen||monOpen||millOpen||GS.busy)return;const k=TOOLS[GS.tool];
  if(GS.fishing)return;
  if(k==='rod'){startFishing();hud();return;}
  if(k==='pick'){const r=nearRock();if(r)mineRock(r);else{toast(GS.M.mine?'Face a rock to mine it':'Rocks to mine are down in the Old Mine');AudioSys.sfx('deny');}hud();return;}
  if(k==='axe'){const t=nearTree();if(t)chop(t);else{toast('Face a tree with a red ribbon to chop it');AudioSys.sfx('deny');}hud();return;}
  if(GS.M.id!=='farm'){if(nearTree())toast('Select the Axe (7) to chop');return;}
  const [fx,fz]=facing(),i=fieldIdx(fx,fz);
  if(k==='can'&&GS.M.gh(fx,fz)<-5){INV.water=30;AudioSys.sfx('water');burst('drop',fx,-.6,fz,10);toast('Watering can refilled (30)');hud();return;}
  if(i<0){if(nearTree())toast('Select the Axe (7) to chop');else if(k!=='hand')toast('Use tools inside the field');AudioSys.sfx('deny');return;}
  const cx=FB.x0+(i%FB.w)+.5,cz=FB.z0+Math.floor(i/FB.w)+.5;
  if(k==='hoe'){const A=hoeArea(i).filter(j=>!FIELD.crop[j]);if(!A.length){toast('There is a crop here');AudioSys.sfx('deny');return;}
    for(const j of A){FIELD.till[j]=1;repaintTile(j);burst('dust',FB.x0+(j%FB.w)+.5,.1,FB.z0+Math.floor(j/FB.w)+.5,A.length>1?4:12);}AudioSys.sfx('hoe');tire(HOE[INV.tools.hoe].hunger);}
  else if(k==='can'){if(!INV.water){toast('Watering can is empty — refill at the river (east of the field)');AudioSys.sfx('deny');return;}if(!FIELD.till[i]){toast('Till the soil first');AudioSys.sfx('deny');return;}
    FIELD.wet[i]=1;INV.water--;repaintTile(i);AudioSys.sfx('water');burst('drop',cx,.6,cz,10);tire(.8);}
  else if(INV.seed[k]!=null){if(!FIELD.till[i]){toast('Till the soil first');AudioSys.sfx('deny');return;}if(FIELD.crop[i]){toast('Already planted');AudioSys.sfx('deny');return;}
    if(!INV.seed[k]){toast('Out of seeds — buy more at the Item Shop');AudioSys.sfx('deny');return;}INV.seed[k]--;FIELD.crop[i]=k;FIELD.stage[i]=0;repaintTile(i);updCrop(i);AudioSys.sfx('seed');tire(.5);}
  else if(k==='hand'){if(FIELD.crop[i]&&FIELD.stage[i]>=3){const c=FIELD.crop[i];INV.crop[c]++;FIELD.crop[i]='';FIELD.stage[i]=0;FIELD.till[i]=0;FIELD.wet[i]=0;repaintTile(i);updCrop(i);tire(.6);AudioSys.sfx('harvest');burst('leaf',cx,.6,cz,10);toast('+1 '+FOODN[c]+' (added to bag)');}
    else if(FIELD.crop[i]){toast('Not ready yet — water it and sleep to pass the day');}}
  hud();}
/* hotbar icons; hoe and axe show their tier colour, so call again after an upgrade */
export function refreshToolIcons(){document.querySelectorAll('#bar button').forEach((b,i)=>{const k=TOOLS[i];b.querySelector('img').src=toolIcon(k,INV.tools[k]||1).toDataURL();b.style.opacity=(k==='pick'&&!INV.tools.pick)||(k==='rod'&&!INV.items['Fishing Rod'])?.45:'';});}
refreshToolIcons();
document.querySelectorAll('#bar button').forEach((b,i)=>{b.onclick=()=>{GS.tool=i;hud();AudioSys.sfx('ui');};});
