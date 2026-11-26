/* Fullness. */
import {GS} from '../core/state.js';
import {AudioSys} from './audio.js';
import {HS,buffActive} from './player.js';
import {hud,toast} from '../ui/hud.js';

export function eat(h,hp){GS.hunger=Math.min(100,GS.hunger+h);if(hp)HS.hp=Math.min(HS.mhp,HS.hp+hp);AudioSys.sfx('harvest');toast('Yum! Fullness +'+h);hud();}
export function tire(v){GS.hunger=Math.max(0,GS.hunger-v*(buffActive()?.slow?.5:1));}
