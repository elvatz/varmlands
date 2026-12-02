/* W8 – Wall calendar (next to the bed at home): 30 days a season, festivals, what grows. */
import {WEEK} from '../systems/schedule.js';
import {GS} from '../core/state.js';
import {AudioSys} from '../systems/audio.js';
import {FESTIVALS,SEASONS,curSeason,dateOf,yearOf} from '../core/season.js';
import {CROP,SEASON_CROPS} from '../core/crops.js';
import {itemIcon} from '../art/art.js';

export let calOpen=false;let el=null,view=0;
const ICON={};const icon=n=>ICON[n]||(ICON[n]=itemIcon(n).toDataURL());
const mk=(t,c,x,p)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(p)p.appendChild(e);return e;};
function root(){if(el)return el;el=mk('div',null,null,document.body);el.id='cal';el.innerHTML='<div class="box"><header><button class="pv">◀</button><b></b><button class="nx">▶</button><button class="x">Close</button></header><div class="cb"></div></div>';
  el.querySelector('.x').onclick=()=>closeCal();el.querySelector('.pv').onclick=()=>{view=(view+3)%4;AudioSys.sfx('ui');render();};el.querySelector('.nx').onclick=()=>{view=(view+1)%4;AudioSys.sfx('ui');render();};
  el.addEventListener('click',e=>{if(e.target===el)closeCal();});return el;}
export function openCal(){calOpen=true;view=curSeason();root().classList.add('show');AudioSys.sfx('ui');render();}
export function closeCal(){calOpen=false;if(el)el.classList.remove('show');}
export function calKey(code){if(code==='ArrowLeft'||code==='KeyA'){view=(view+3)%4;render();}else if(code==='ArrowRight'||code==='KeyD'){view=(view+1)%4;render();}else if(code==='Escape'||code==='KeyE'||code==='Enter'||code==='Space')closeCal();}
function render(){const s=view,now=curSeason(),today=dateOf(GS.day),F=FESTIVALS[s];el.dataset.s=s;
  el.querySelector('header b').textContent=SEASONS[s]+' · Year '+(yearOf(GS.day)+(s<now?1:0));
  const B=el.querySelector('.cb');B.innerHTML='';const grid=mk('div','grid',null,B);
  for(let d=1;d<=30;d++){const c=mk('div','day',null,grid);mk('i',null,String(d),c);
    mk('em',null,WEEK[(d-1)%7],c);if(s===now&&d===today)c.classList.add('today');if(s===now&&d<today)c.classList.add('past');if(d===F.d){c.classList.add('fest');mk('small',null,F.name,c);}}
  const side=mk('div','side',null,B);mk('h3',null,'Festival · '+SEASONS[s]+' '+F.d,side);mk('b',null,F.name,side);mk('p',null,F.desc,side);
  const left=s===now?F.d-today:null;if(left!=null)mk('p','when',left>0?'In '+left+' day'+(left>1?'s':''):left===0?'Today!':'Already passed this year',side);
  mk('h3',null,'Crops that grow in '+SEASONS[s],side);const cr=mk('div','crops',null,side);for(const k of SEASON_CROPS[s]){const r=mk('div',null,null,cr);const i=mk('img',null,null,r);i.src=icon(CROP[k].name);mk('span',null,CROP[k].name+' · sells '+CROP[k].sell+' G',r);}
  mk('small',null,'Crops out of season wither on the first day of the next season. Seeds are sold at Bram’s Item Shop.',side);
  mk('h3',null,'Shops closed each week',side);mk('p',null,'Mon: Item Shop (Bram at the hot spring) · Tue: Bakery (Hilda in the forest) · Wed: Blacksmith (Dorn at the graveyard) · Thu: Carpenter (Wendel fishing). Doors lock at 22:00; the inn stays open until midnight.',side);}
/* little wall calendar picture */
export function calendarTex(){const c=document.createElement('canvas');c.width=20;c.height=24;const g=c.getContext('2d'),R=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
  R(0,0,20,24,'#3a2414');R(1,1,18,22,'#f4ecd8');R(1,1,18,6,'#b83a2a');R(4,0,2,3,'#2a2a32');R(14,0,2,3,'#2a2a32');R(7,2,6,3,'#ffe8c0');
  for(let r=0;r<5;r++)for(let k=0;k<6;k++)R(2+k*3,9+r*3,2,2,r===2&&k===3?'#d83a2a':'#8a7a64');return c;}
