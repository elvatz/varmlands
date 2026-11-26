/* Dialogue box and the E-key interaction. */
import {GS} from '../core/state.js';
import {AudioSys} from '../systems/audio.js';
import {$} from '../core/dom.js';
import {closeShop,openShop,shopOpen} from '../systems/shops.js';
import {closeMill,millOpen} from '../systems/mill.js';
import {bagOpen,toggleBag} from './bag.js';
import {monOpen,toggleMon} from './monsters.js';
import {hero} from '../core/hero.js';

let lineI=0;
export function say(name,lines,onEnd){GS.talking={name,lines,onEnd};lineI=0;$('dname').textContent=name;$('dtext').textContent=lines[0];$('dlg').classList.add('show');}
export function nearNPC(){let b=null,bd=1.9;for(const n of GS.M.npcs){const d=Math.hypot(n.x-hero.x,n.z-hero.z);if(d<bd){bd=d;b=n;}}return b;}
export function nearInter(){let b=null,bd=9;for(const o of GS.M.inter){const d=Math.hypot(o.x-hero.x,o.z-hero.z);if(d<o.r&&d<bd){bd=d;b=o;}}return b;}
export function talk(){if(!hero||GS.busy)return;if(millOpen){closeMill();return;}if(monOpen){toggleMon(false);return;}if(bagOpen){toggleBag(false);return;}if(shopOpen){closeShop();return;}
  if(GS.talking){lineI++;if(lineI>=GS.talking.lines.length){const cb=GS.talking.onEnd;GS.talking=null;$('dlg').classList.remove('show');if(cb)cb();return;}$('dtext').textContent=GS.talking.lines[lineI];return;}
  const n=nearNPC();if(n){n.moving=false;const dx=hero.x-n.x,dz=hero.z-n.z;n.dir=Math.abs(dx)>Math.abs(dz)?(dx>0?'right':'left'):(dz>0?'down':'up');n.talkT=4;
    AudioSys.sfx('ui');if(n.act){n.act();return;}say(n.name||'Villager',n.lines,n.shop?()=>openShop(n.shop):null);return;}
  const o=nearInter();if(o){AudioSys.sfx('ui');o.act();}}
