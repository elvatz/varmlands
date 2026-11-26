/* Monster Friends window. */
import {monSpr} from '../art/art.js';
import {AudioSys} from '../systems/audio.js';
import {FOODN,MONS} from '../systems/battle.js';
import {$} from '../core/dom.js';
import {INV} from '../systems/player.js';
import {JOBS,WORK,setJob} from '../systems/monsters.js';
import {hud,toast} from './hud.js';
import {MONICON} from './bag.js';

export let monOpen=false;
export function toggleMon(f){monOpen=f==null?!monOpen:f;$('mon').classList.toggle('show',monOpen);if(monOpen){renderMon();AudioSys.sfx('ui');}}
export function renderMon(){const B=$('monB');B.innerHTML='';if(!INV.mon.length){const p=document.createElement('p');p.textContent='No monster friends yet. Head to Ashenwood Glade (west of your home), then in battle choose "Feed" and throw their favorite food: Mochi loves Turnips, Jamoo loves Tomatoes, Bunhorn loves Pumpkins.';B.appendChild(p);return;}
  INV.mon.forEach((m,i)=>{const J=JOBS[m.type],on=INV.partner===i,w=WORK.get(m),c=document.createElement('div');c.className='mc'+(on||m.job?' on':'');
    const im=document.createElement('img');im.src=MONICON[m.type]||(MONICON[m.type]=monSpr(m.type,0).toDataURL());im.alt='';c.appendChild(im);const d=document.createElement('div');
    const h=document.createElement('h4');h.textContent=m.name;const sm=document.createElement('small');sm.textContent='Lv'+m.lv+' · HP '+m.hp+'/'+m.mhp+' · ATK '+m.atk+' · DEF '+m.def;h.appendChild(sm);d.appendChild(h);
    const xp=document.createElement('div');xp.className='xp';const xi=document.createElement('i');xi.style.width=Math.round(m.exp/(20*m.lv)*100)+'%';xp.appendChild(xi);d.appendChild(xp);
    const p1=document.createElement('p');p1.textContent='Battle skill: '+MONS[m.type].skill.n+' · Favorite food: '+FOODN[MONS[m.type].food];d.appendChild(p1);
    const p2=document.createElement('p');p2.textContent=J?'Farm skill: '+J.name+' — '+J.desc+'. The more it works, the faster it levels up.':'Farm skill: none. A born fighter.';d.appendChild(p2);
    const st=document.createElement('p');st.className='st';st.textContent=on?'Fighting at your side as partner.':m.job&&J?('Working on the farm: '+J.name+(w&&w.st==='idle'?' (waiting for work)':'')+' · done '+(m.done||0)+' tiles'):'Resting.';d.appendChild(st);
    const row=document.createElement('div');row.className='row';const b1=document.createElement('button');b1.textContent=on?'Dismiss partner':'Make partner';if(on)b1.className='on';b1.onclick=()=>{if(on)INV.partner=-1;else{INV.partner=i;setJob(m,false);}AudioSys.sfx('ui');hud();renderMon();};row.appendChild(b1);
    if(J){const b2=document.createElement('button');b2.textContent=m.job?'Stop working':'Assign: '+J.name;if(m.job)b2.className='on';b2.onclick=()=>{if(m.job)setJob(m,false);else{if(INV.partner===i)INV.partner=-1;setJob(m,true);toast(m.name+' heads to the field for '+J.name.toLowerCase()+'.');}AudioSys.sfx('ui');hud();renderMon();};row.appendChild(b2);}
    d.appendChild(row);c.appendChild(d);B.appendChild(c);});}
$('monb').onclick=()=>toggleMon();$('monX').onclick=()=>toggleMon(false);
