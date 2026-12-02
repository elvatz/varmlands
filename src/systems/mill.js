/* Watermill window. */
import {GS} from '../core/state.js';
import {AudioSys} from './audio.js';
import {$} from '../core/dom.js';
import {INV,give} from './player.js';
import {hud,toast} from '../ui/hud.js';

export let millOpen=false,milling=false;
function millText(){$('millT').textContent='Wheat Sacks: '+(INV.items['Wheat Sack']||0)+' · Corn: '+(INV.crop.jagung||0)+' · Flour: '+(INV.items['Flour']||0)+' · Chicken Feed: '+(INV.items['Chicken Feed']||0);}
export async function openMill(){if(GS.busy)return;const f=$('fade');f.querySelector('span').textContent='';f.classList.add('on');AudioSys.sfx('whoosh');await new Promise(r=>setTimeout(r,350));millOpen=true;millText();$('millbar').firstChild.style.width='0';$('mill').classList.add('show');f.classList.remove('on');}
export function closeMill(){if(milling)return;millOpen=false;$('mill').classList.remove('show');}
$('millX').onclick=closeMill;$('millGo').onclick=async()=>{if(milling)return;if(!INV.items['Wheat Sack']){AudioSys.sfx('deny');toast('No wheat sacks. Ask Chief Oswin.');return;}milling=true;const bar=$('millbar').firstChild;
  for(let i=1;i<=10;i++){bar.style.width=i*10+'%';if(i%2)AudioSys.sfx('hoe');await new Promise(r=>setTimeout(r,180));}INV.items['Wheat Sack']--;give('Flour',1);AudioSys.sfx('harvest');toast('Wheat ground into Flour ×1');bar.style.width='0';milling=false;millText();hud();};

/* W9: grind feed for chickens */
async function grind(take,out,q,msg){if(milling)return;if(!take()){AudioSys.sfx('deny');toast(msg);return;}milling=true;const bar=$('millbar').firstChild;
  for(let i=1;i<=10;i++){bar.style.width=i*10+'%';if(i%2)AudioSys.sfx('hoe');await new Promise(r=>setTimeout(r,140));}give(out,q);AudioSys.sfx('harvest');toast('Ground '+out+' ×'+q);bar.style.width='0';milling=false;millText();hud();}
$('millFeed').onclick=()=>grind(()=>INV.items['Wheat Sack']>0&&INV.items['Wheat Sack']--+1,'Chicken Feed',1,'No wheat sacks.');
$('millCorn').onclick=()=>grind(()=>INV.crop.jagung>0&&INV.crop.jagung--+1,'Chicken Feed',2,'No corn. Corn grows in Summer.');
