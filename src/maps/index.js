/* Lazy map building and map transitions. */
import {GS} from '../core/state.js';
import {AudioSys} from '../systems/audio.js';
import {$,tick} from '../core/dom.js';
import {MAPS} from './common.js';
import {buildVillage} from './village.js';
import {buildFarm} from './farm.js';
import {buildForest} from './forest.js';
import {buildInterior} from './interiors.js';
import {saveGame} from '../systems/save.js';
import {hud} from '../ui/hud.js';
import {hero,tgt} from '../core/hero.js';
import {buildMountain} from './mountain.js';
import {buildHollow} from './hollow.js';
import {buildMine} from '../systems/mining.js';
import {stopFishing} from '../systems/fishing.js';

export const BUILD={village:buildVillage,farm:buildFarm,forest:buildForest,mountain:buildMountain,hollow:buildHollow};
export const buildMap=id=>BUILD[id]?BUILD[id]():id.startsWith('mine:')?buildMine(+id.slice(5)):buildInterior(id.slice(3));
export async function goMap(id,pos,dir){if(GS.busy)return;GS.busy=true;const f=$('fade');f.querySelector('span').textContent='';f.classList.add('on');AudioSys.sfx('whoosh');await new Promise(r=>setTimeout(r,450));
  stopFishing();if(GS.M)GS.M.group.visible=false;
  if(!MAPS[id]){f.querySelector('span').textContent='Loading…';$('loading').classList.remove('done');await tick();MAPS[id]=await buildMap(id);$('loading').classList.add('done');}
  GS.M=MAPS[id];GS.ROOT=GS.M.group;GS.M.group.visible=true;if(typeof pos==='function')pos=pos(GS.M);hero.x=pos[0];hero.z=pos[1];hero.y=GS.M.gh(pos[0],pos[1]);hero.dir=dir||hero.dir;tgt.set(hero.x,hero.y+.9,hero.z-1.2);
  if(GS.cursor)GS.cursor.visible=false;hud();showZone();saveGame();await new Promise(r=>setTimeout(r,150));f.classList.remove('on');GS.busy=false;}
export function showZone(){$('zs').textContent=GS.M.zone[0];$('zb').textContent=GS.M.zone[1];const z=$('zone');z.classList.remove('show');void z.offsetWidth;z.classList.add('show');clearTimeout(showZone.t);showZone.t=setTimeout(()=>z.classList.remove('show'),3800);}
