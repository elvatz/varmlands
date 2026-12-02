/* Monster Friends window. */
import {monSpr} from '../art/art.js';
import {AudioSys} from '../systems/audio.js';
import {ELN,FOODN,MONS,RARITY,STARS,weakTo} from '../systems/battle.js';
import {GS} from '../core/state.js';
import {$} from '../core/dom.js';
import {INV} from '../systems/player.js';
import {EVO_AFF,EVO_LV,WORK,canEvolve,evolve,feedFriend,foodCount,jobOf,setJob} from '../systems/monsters.js';
import {hud,toast} from './hud.js';
import {MONICON} from './bag.js';
import {DEST} from '../systems/expeditions.js';

export let monOpen=false;
export function toggleMon(f){monOpen=f==null?!monOpen:f;$('mon').classList.toggle('show',monOpen);if(monOpen){renderMon();AudioSys.sfx('ui');}}
let view='friends';
document.querySelectorAll('#monTabs button').forEach(b=>b.onclick=()=>{view=b.dataset.t;AudioSys.sfx('ui');renderMon();});
export function renderMon(){document.querySelectorAll('#monTabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===view));const B=$('monB');B.innerHTML='';if(view==='dex'){renderDex(B);return;}if(!INV.mon.length){const p=document.createElement('p');p.textContent='No monster friends yet. Head to Ashenwood Glade (west of your home), then in battle choose "Feed" and throw their favorite food: Mochi loves Turnips, Jamoo loves Tomatoes, Bunhorn loves Pumpkins.';B.appendChild(p);return;}
  INV.mon.forEach((m,i)=>{const J=jobOf(m),M=MONS[m.type],on=INV.partner===i,w=WORK.get(m),c=document.createElement('div');c.className='mc'+(on||m.job?' on':'');
    const im=document.createElement('img');im.src=MONICON[m.type]||(MONICON[m.type]=monSpr(m.type,0).toDataURL());im.alt='';c.appendChild(im);const d=document.createElement('div');
    const h=document.createElement('h4');h.textContent=m.name;const sm=document.createElement('small');sm.textContent='Lv'+m.lv+' · HP '+m.hp+'/'+m.mhp+' · ATK '+m.atk+' · DEF '+m.def;h.appendChild(sm);d.appendChild(h);
    const xp=document.createElement('div');xp.className='xp';const xi=document.createElement('i');xi.style.width=Math.round(m.exp/(20*m.lv)*100)+'%';xp.appendChild(xi);d.appendChild(xp);
    const tg=document.createElement('p');tg.className='tg r'+(M.rar||0);tg.textContent=RARITY[M.rar||0]+(M.rar?' '+STARS[M.rar]:'')+' · '+ELN[M.el]+' · weak to '+weakTo(M.el).map(e=>ELN[e]).join(', ');d.appendChild(tg);
    const af=document.createElement('p');af.className='aff';const n=Math.round((m.aff||0)/20);af.textContent='Affinity '+'♥'.repeat(n)+'♡'.repeat(5-n)+' '+(m.aff||0)+'/100';d.appendChild(af);
    const p1=document.createElement('p');p1.textContent='Battle skill: '+M.skill.n+' · Favorite food: '+FOODN[M.food];d.appendChild(p1);
    if(M.evo){const pe=document.createElement('p');pe.textContent=canEvolve(m)?'Ready to evolve into '+MONS[M.evo].name+'!':'Evolves into '+MONS[M.evo].name+' at Lv'+EVO_LV+' with '+EVO_AFF+' affinity.';d.appendChild(pe);}
    const p2=document.createElement('p');p2.textContent=J?'Farm skill: '+J.name+' — '+J.desc+'. The more it works, the faster it levels up.':'Farm skill: none. A born fighter.';d.appendChild(p2);
    const st=document.createElement('p');st.className='st';st.textContent=m.away?'On an expedition to '+DEST[m.away.dest].name+' · back on the morning of Day '+m.away.back:on?'Fighting at your side as partner.':m.job&&J?('Working on the farm: '+J.name+(w&&w.st==='idle'?' (waiting for work)':'')+' · done '+(m.done||0)+' tiles'):'Resting.';d.appendChild(st);
    const row=document.createElement('div');row.className='row';const b1=document.createElement('button');b1.textContent=on?'Dismiss partner':'Make partner';if(on)b1.className='on';b1.onclick=()=>{if(on)INV.partner=-1;else{INV.partner=i;setJob(m,false);}AudioSys.sfx('ui');hud();renderMon();};row.appendChild(b1);
    if(J){const b2=document.createElement('button');b2.textContent=m.job?'Stop working':'Assign: '+J.name;if(m.job)b2.className='on';b2.onclick=()=>{if(m.job)setJob(m,false);else{if(INV.partner===i)INV.partner=-1;setJob(m,true);toast(m.name+' heads to the field for '+J.name.toLowerCase()+'.');}AudioSys.sfx('ui');hud();renderMon();};row.appendChild(b2);}
    const b3=document.createElement('button');b3.textContent=m.fedDay===GS.day?'Full today':'Give '+FOODN[M.food]+' ('+foodCount(M.food)+')';b3.disabled=m.fedDay===GS.day||!foodCount(M.food);b3.onclick=()=>{feedFriend(m);renderMon();};row.appendChild(b3);
    if(canEvolve(m)){const b4=document.createElement('button');b4.textContent='Evolve!';b4.className='on';b4.onclick=()=>{evolve(m);MONICON[m.type]=null;renderMon();};row.appendChild(b4);}
    if(m.away)row.querySelectorAll('button').forEach(b=>b.disabled=true);
    d.appendChild(row);c.appendChild(d);B.appendChild(c);});}
/* bestiary: every species, seen / tamed, with rarity, element, weakness, habitat */
export const DEX=['mochi','jamoo','tanduk','lumoth','thornfox','aurelion','batto','pebble','crab','glimmer','magmole','mochi2','jamoo2','tanduk2','batto2','pebble2','crab2','sentinel','tidecoil','wraith','thornback','rockjaw','wyrm','kraken'];
const SIL={};
function silhouette(t){if(SIL[t])return SIL[t];const c=monSpr(t,0),g=c.getContext('2d');g.globalCompositeOperation='source-in';g.fillStyle='#2a2a3a';g.fillRect(0,0,c.width,c.height);return SIL[t]=c.toDataURL();}
function renderDex(B){const seen=DEX.filter(t=>INV.dex[t]&&INV.dex[t].seen).length,tamed=DEX.filter(t=>INV.dex[t]&&INV.dex[t].tamed).length;
  const h=document.createElement('p');h.className='dexh';h.textContent='Seen '+seen+'/'+DEX.length+' · Tamed '+tamed+'/'+(DEX.length-3)+' · Bosses beaten '+['thornback','rockjaw','wyrm'].filter(b=>INV.bosses[b]).length+'/3';B.appendChild(h);
  const grid=document.createElement('div');grid.className='dex';B.appendChild(grid);
  for(const t of DEX){const M=MONS[t],D=INV.dex[t]||{},known=D.seen||D.tamed,c=document.createElement('div');c.className='dc r'+(M.rar||0)+(known?'':' unk');
    const im=document.createElement('img');im.alt='';im.src=known?(MONICON[t]||(MONICON[t]=monSpr(t,0).toDataURL())):silhouette(t);c.appendChild(im);
    const d=document.createElement('div');const b=document.createElement('b');b.textContent=(known?M.name:'???')+(M.rar?' '+STARS[M.rar]:'');d.appendChild(b);
    const s1=document.createElement('small');s1.textContent=(M.boss?'Boss':RARITY[M.rar||0])+' · '+(known?ELN[M.el]+' · weak to '+weakTo(M.el).map(e=>ELN[e]).join(', '):'element ???');d.appendChild(s1);
    const s2=document.createElement('small');s2.textContent=M.hab;d.appendChild(s2);
    const s3=document.createElement('small');s3.textContent=M.boss?(INV.bosses[t]?'Defeated · dropped '+M.drop:'Cannot be tamed'):D.tamed?'Tamed ✓ · loves '+FOODN[M.food]:known?'Seen · not tamed yet':'Not seen yet';d.appendChild(s3);
    c.appendChild(d);grid.appendChild(c);}}
$('monb').onclick=()=>toggleMon();$('monX').onclick=()=>toggleMon(false);
