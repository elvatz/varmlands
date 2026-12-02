/* HUD bar and toast. */
import {GS} from '../core/state.js';
import {$} from '../core/dom.js';
import {HS,INV} from '../systems/player.js';
import {TOOLS,toolLabel} from '../systems/farming.js';
import {clockText} from '../systems/time.js';
import {questText} from '../systems/quests.js';
import {bagOpen,renderBag} from './bag.js';
import {buffLabel} from '../systems/cooking.js';

/* ================= HUD, DIALOG, TOAST ================= */
export function hud(){$('gold').textContent=INV.gold+' G';$('day').textContent=clockText();$('questT').textContent=questText();const hg=$('hung');hg.textContent=GS.hunger<=0?'Hungry!':'Fullness '+Math.round(GS.hunger)+'%';hg.classList.toggle('low',GS.hunger<20);
  const farm=GS.M&&(!GS.M.indoor||!!GS.M.mine);$('bar').classList.toggle('show',farm);$('btnUse').style.display=farm?'':'none';
  document.querySelectorAll('#bar button').forEach((b,i)=>{b.classList.toggle('on',i===GS.tool);const k=TOOLS[i],n=k==='can'?INV.water:INV.seed[k]!=null?INV.seed[k]:'';b.querySelector('em').textContent=n===''?'':n;});
  $('toolN').textContent=toolLabel(TOOLS[GS.tool]);
  const pt=INV.partner>=0?INV.mon[INV.partner]:null;const bl=buffLabel();$('invL').textContent=(HS.name&&HS.name!=='Hero'?HS.name+' · ':'')+'Lv'+HS.lv+' · HP '+HS.hp+'/'+HS.mhp+(pt?' · '+pt.name+' Lv'+pt.lv:'')+(bl?' · '+bl:'');if(bagOpen)renderBag();}
export function toast(t){$('toast').textContent=t;$('toast').classList.add('show');GS.toastT=2.2;}
