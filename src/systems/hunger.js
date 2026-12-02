/* Fullness. */
import {GS} from '../core/state.js';
import {AudioSys} from './audio.js';
import {HS,INV,buffActive} from './player.js';
import {hud,toast} from '../ui/hud.js';

/* at most 2 meals in any game hour, and not when already full; returns false (item kept) when refused */
export function canEat(){const now=GS.day*1440+GS.tmin;INV.meals=(INV.meals||[]).filter(t=>now-t<60&&t<=now);
  if(GS.hunger>=95){toast('You’re full. You can’t eat another bite.');AudioSys.sfx('deny');return false;}
  if(INV.meals.length>=2){toast('You just ate twice. Give your stomach a little time.');AudioSys.sfx('deny');return false;}return true;}
export function eat(h,hp){if(!canEat())return false;INV.meals.push(GS.day*1440+GS.tmin);GS.hunger=Math.min(100,GS.hunger+h);if(hp)HS.hp=Math.min(HS.mhp,HS.hp+hp);AudioSys.sfx('harvest');toast('Yum! Fullness +'+h);hud();return true;}
export function tire(v){GS.hunger=Math.max(0,GS.hunger-v*.6*(buffActive()?.slow?.5:1));}
