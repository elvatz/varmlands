/* Lazy map building and map transitions. */
import {buildHarbor} from './harbor.js';
import {towelOff} from './hotspring.js';
import {buildHotspring,buildOnsen} from './hotspring.js';
import {scene} from '../core/renderer.js';
import {resetWorkerMeshes} from '../systems/monsters.js';
import {GS} from '../core/state.js';
import {AudioSys} from '../systems/audio.js';
import {$,tick} from '../core/dom.js';
import {MAPS} from './common.js';
import {PAINT,SEASONAL,curSeason} from '../core/season.js';
import {buildVillage} from './village.js';
import {buildFarm} from './farm.js';
import {buildForest} from './forest.js';
import {buildInterior} from './interiors.js';
import {saveGame} from '../systems/save.js';
import {hud} from '../ui/hud.js';
import {hero,tgt} from '../core/hero.js';
import {buildMountain} from './mountain.js';
import {buildHollow} from './hollow.js';
import {buildCliff} from './cliffside.js';
import {buildRuins} from './ruins.js';
import {buildGalleon,buildHold} from './galleon.js';
import {buildMine} from '../systems/mining.js';
import {stopFishing} from '../systems/fishing.js';

export const BUILD={harbor:buildHarbor,onsen:buildOnsen,hotspring:buildHotspring,village:buildVillage,farm:buildFarm,forest:buildForest,mountain:buildMountain,hollow:buildHollow,cliff:buildCliff,ruins:buildRuins,galleon:buildGalleon,hold:buildHold};
const build0=id=>BUILD[id]?BUILD[id]():id.startsWith('mine:')?buildMine(+id.slice(5)):buildInterior(id.slice(3));
/* outdoor maps are painted for the current season (PAINT is read by the canvas painters) */
export async function buildMap(id){PAINT.on=SEASONAL.has(id);PAINT.s=curSeason();try{const Mp=await build0(id);Mp.season=PAINT.on?PAINT.s:null;return Mp;}finally{PAINT.on=false;}}
export async function goMap(id,pos,dir){if(GS.busy)return;GS.busy=true;const f=$('fade');f.querySelector('span').textContent='';f.classList.add('on');AudioSys.sfx('whoosh');await new Promise(r=>setTimeout(r,450));
  stopFishing();if(id!=='onsen')towelOff();if(GS.M)GS.M.group.visible=false;const old=GS.M;
  // outdoor maps painted for an earlier season are dropped and rebuilt
  if(old&&old.season!=null&&old.season!==curSeason()&&old.id!==id)dropMap(old.id);if(MAPS[id]&&MAPS[id].season!=null&&MAPS[id].season!==curSeason())dropMap(id);
  if(!MAPS[id]){f.querySelector('span').textContent='Loading…';$('loading').classList.remove('done');await tick();MAPS[id]=await buildMap(id);$('loading').classList.add('done');}
  GS.M=MAPS[id];GS.ROOT=GS.M.group;GS.M.group.visible=true;if(typeof pos==='function')pos=pos(GS.M);hero.x=pos[0];hero.z=pos[1];hero.y=GS.M.gh(pos[0],pos[1]);hero.dir=dir||hero.dir;tgt.set(hero.x,hero.y+.9,hero.z-1.2);
  if(GS.cursor)GS.cursor.visible=false;hud();showZone();saveGame();await new Promise(r=>setTimeout(r,150));f.classList.remove('on');GS.busy=false;}
export function dropMap(id){const M=MAPS[id];if(!M)return;scene.remove(M.group);M.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)[].concat(o.material).forEach(m=>m.dispose());});delete MAPS[id];if(id==='farm'){resetWorkerMeshes();GS.cursor=null;}}
export function showZone(){$('zs').textContent=GS.M.zone[0];$('zb').textContent=GS.M.zone[1];const z=$('zone');z.classList.remove('show');void z.offsetWidth;z.classList.add('show');clearTimeout(showZone.t);showZone.t=setTimeout(()=>z.classList.remove('show'),3800);}
