/* Dialogue box and the E-key interaction. */
import {calOpen,closeCal} from './calendar.js';
import {GS} from '../core/state.js';
import {AudioSys} from '../systems/audio.js';
import {$} from '../core/dom.js';
import {closeShop,openShop,shopOpen} from '../systems/shops.js';
import {closeMill,millOpen} from '../systems/mill.js';
import {bagOpen,toggleBag} from './bag.js';
import {monOpen,toggleMon} from './monsters.js';
import {hero} from '../core/hero.js';
import {npcHere,villagerMenu} from '../systems/villagers.js';
import {closeKitchen,kitchenOpen} from './kitchen.js';

let lineI=0;
export function say(name,lines,onEnd){GS.talking={name,lines,onEnd};lineI=0;$('dname').textContent=name;$('dtext').textContent=lines[0];renderOpts();$('dlg').classList.add('show');}
/* W8: a line with choices. opts = [[label, fn|null], …]; arrows / 1–4 / E / click pick one */
export function ask(name,text,opts){GS.talking={name:name.split('  ')[0],lines:[text],menu:opts,sel:0};lineI=0;$('dname').textContent=name;$('dtext').textContent=text;renderOpts();$('dlg').classList.add('show');}
function renderOpts(){const o=$('dopt'),T=GS.talking;o.innerHTML='';$('dlg').classList.toggle('menu',!!(T&&T.menu));o.style.display=T&&T.menu?'':'none';if(!T||!T.menu)return;
  T.menu.forEach((m,i)=>{const b=document.createElement('button');b.textContent=(i+1)+'. '+m[0];if(i===T.sel)b.className='on';b.onclick=e=>{e.stopPropagation();pickOpt(i);};o.appendChild(b);});}
function pickOpt(i){const m=GS.talking&&GS.talking.menu&&GS.talking.menu[i];if(!m)return;GS.talking=null;$('dlg').classList.remove('show');$('dopt').style.display='none';AudioSys.sfx('ui');if(m[1])m[1]();}
export function menuKey(code){const T=GS.talking;if(!T||!T.menu)return false;const n=T.menu.length;
  if(code==='ArrowLeft'||code==='ArrowUp'||code==='KeyA'||code==='KeyW'){T.sel=(T.sel+n-1)%n;renderOpts();return true;}
  if(code==='ArrowRight'||code==='ArrowDown'||code==='KeyD'||code==='KeyS'){T.sel=(T.sel+1)%n;renderOpts();return true;}
  const d=/^Digit([1-9])$/.exec(code);if(d){pickOpt(+d[1]-1);return true;}if(code==='Escape'){pickOpt(n-1);return true;}return false;}
export function nearNPC(){let b=null,bd=1.9;for(const n of GS.M.npcs){if(!npcHere(n))continue;const d=Math.hypot(n.x-hero.x,n.z-hero.z);if(d<bd){bd=d;b=n;}}return b;}
export function nearInter(){let b=null,bd=9;for(const o of GS.M.inter){const d=Math.hypot(o.x-hero.x,o.z-hero.z);if(d<o.r&&d<bd){bd=d;b=o;}}return b;}
export function talk(){if(!hero||GS.busy)return;if(kitchenOpen){closeKitchen();return;}if(calOpen){closeCal();return;}if(GS.talking&&GS.talking.menu){pickOpt(GS.talking.sel);return;}if(millOpen){closeMill();return;}if(monOpen){toggleMon(false);return;}if(bagOpen){toggleBag(false);return;}if(shopOpen){closeShop();return;}
  if(GS.talking){lineI++;if(lineI>=GS.talking.lines.length){const cb=GS.talking.onEnd;GS.talking=null;$('dlg').classList.remove('show');if(cb)cb();return;}$('dtext').textContent=GS.talking.lines[lineI];return;}
  const n=nearNPC();if(n){n.moving=false;const dx=hero.x-n.x,dz=hero.z-n.z;n.dir=Math.abs(dx)>Math.abs(dz)?(dx>0?'right':'left'):(dz>0?'down':'up');n.talkT=4;
    AudioSys.sfx('ui');if(n.vid){villagerMenu(n);return;}if(n.act){n.act();return;}say(n.name||'Villager',n.lines,n.shop?()=>openShop(n.shop):null);return;}
  const o=nearInter();if(o){AudioSys.sfx('ui');o.act();}}
