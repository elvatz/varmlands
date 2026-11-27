/* W7 – Monster expeditions. At the Expedition Board (farm, by the barn path) send a team of 1–3 monster
   friends to a destination for 1–3 days. They come back on a morning with materials, EXP, affinity and
   sometimes an egg. Team power vs. the recommended power decides how much they bring home; nobody gets hurt.
   Saved: each away monster carries m.away = {id, dest, back}; INV.expLog keeps the last reports. */
import {GS} from '../core/state.js';
import {AudioSys} from './audio.js';
import {ELN,FOODN,MONS,mkMon} from './battle.js';
import {INV,QUEST,gainExp} from './player.js';
import {addAff,dexMark,setJob} from './monsters.js';
import {registerTab,renderShop,shopRow} from './shops.js';
import {hud,toast} from '../ui/hud.js';

// loot: [item, min, max, chance] · 'seed:x' adds seeds · eggs: species that may hatch from found eggs
export const DEST={
  thicket:{name:'Ashenwood Thicket',days:1,rec:14,exp:25,egg:.18,eggs:['mochi','jamoo','tanduk'],req:()=>true,reqText:'',
    loot:[['Wood',3,7,1],['seed:lobak',1,3,.5],['seed:tomat',1,2,.35],['Pond Perch',1,1,.3],['Honey Bread',1,1,.2]]},
  ridge:{name:'Greywind Ridge',days:2,rec:32,exp:60,egg:.2,eggs:['batto','pebble'],req:()=>!!QUEST.pass,reqText:'Opens with the mountain pass.',
    loot:[['Stone',4,9,1],['Copper Ore',2,5,.8],['Iron Ore',1,4,.5],['Ice Char',1,1,.3],['Wood',2,5,.5]]},
  hollow:{name:'Moonlit Hollow',days:2,rec:44,exp:90,egg:.15,eggs:['lumoth','thornfox'],req:()=>!!INV.bosses.thornback,reqText:'Opens after Thornback is defeated.',
    loot:[['Wood',4,8,.8],['Mud Catfish',1,2,.45],['Lily Koi',1,1,.15],['Golden Eel',1,1,.12],['seed:labu',1,3,.5]]},
  depths:{name:'Old Mine Depths',days:3,rec:64,exp:150,egg:.15,eggs:['crab','glimmer'],req:()=>!!INV.bosses.rockjaw,reqText:'Opens after Rockjaw is defeated.',
    loot:[['Iron Ore',3,6,.8],['Silver Ore',2,5,.9],['Gold Ore',1,4,.6],['Diamond',1,1,.2]]},
};
export const EGGS={};for(const D of Object.values(DEST))for(const t of D.eggs)EGGS[MONS[t].name+' Egg']=t;
export const power=m=>Math.round(m.lv*2+(m.atk+m.def)/2);
export const teamPower=T=>T.reduce((a,m)=>a+power(m),0);
const label=k=>k.startsWith('seed:')?FOODN[k.slice(5)]+' Seeds':k;
const outlook=r=>r>=1.5?'Excellent: extra loot likely':r>=1?'Good':r>=.7?'Risky: they may come back with less':'Too weak: expect very little';
export const isAway=m=>!!m.away;

/* send a team (array of INV.mon indices) */
export function sendExpedition(key,idx){const D=DEST[key];if(!D.req()||!idx.length||idx.length>3)return false;const id=Date.now()%1e9,back=GS.day+D.days;
  for(const i of idx){const m=INV.mon[i];if(!m||m.away)return false;}
  for(const i of idx){const m=INV.mon[i];if(m.job)setJob(m,false);if(INV.partner===i)INV.partner=-1;m.away={id,dest:key,back};}
  AudioSys.sfx('whoosh');toast(idx.map(i=>INV.mon[i].name).join(', ')+' set off for '+D.name+'. Back on Day '+back+'.');hud();return true;}

/* called by sleep() after the day changes: bring home every team that is due. Returns a message or null. */
export function returnExpeditions(){const groups={};for(const m of INV.mon)if(m.away&&m.away.back<=GS.day)(groups[m.away.id]||(groups[m.away.id]=[])).push(m);
  const msgs=[];for(const team of Object.values(groups)){const D=DEST[team[0].away.dest],r=teamPower(team)/D.rec,got={};
    const k=Math.max(.5,Math.min(1.3,r));
    for(const [it,a,b,ch] of D.loot){const rolls=r>=1.5?2:1;for(let n=0;n<rolls;n++)if(Math.random()<ch*Math.min(1,r)){const q=Math.max(1,Math.round((a+Math.random()*(b-a))*k));got[it]=(got[it]||0)+q;}}
    let egg=null;if(Math.random()<D.egg*Math.min(1,r)){const t=D.eggs[Math.random()*D.eggs.length|0];egg=MONS[t].name+' Egg';got[egg]=1;}
    for(const [it,q] of Object.entries(got)){if(it.startsWith('seed:'))INV.seed[it.slice(5)]+=q;else INV.items[it]=(INV.items[it]||0)+q;}
    const ups=[];for(const m of team){if(gainExp(m,Math.round(D.exp*Math.min(1.2,r)),false))ups.push(m.name+' Lv'+m.lv);addAff(m,4);m.away=null;}
    const list=Object.entries(got).map(([it,q])=>label(it)+' ×'+q).join(', ')||'nothing this time';
    INV.expLog.unshift({day:GS.day,dest:D.name,team:team.map(m=>m.name),got:list,tired:r<.7});INV.expLog.length=Math.min(INV.expLog.length,8);
    msgs.push('Back from '+D.name+': '+list+(egg?' — they found an egg!':'')+(ups.length?' · Level up: '+ups.join(', '):''));}
  if(msgs.length)hud();return msgs.length?msgs.join('  |  '):null;}

/* eggs hatch from the Bag into a Lv1 friend that already likes you */
export function hatch(name){const t=EGGS[name];if(!t||!(INV.items[name]>0))return false;
  if(INV.mon.length>=6){toast('Your monster party is full (6). Make room first.');AudioSys.sfx('deny');return false;}
  INV.items[name]--;const m=mkMon(t,1);m.aff=30;INV.mon.push(m);dexMark(t,'tamed');AudioSys.sfx('catch');toast('The egg hatched: a baby '+m.name+'! It already loves you.');hud();return true;}

/* ---------- board UI (shop window tabs) ---------- */
let plan=null,team=[];
function sendTab(list){
  const out={};for(const m of INV.mon)if(m.away)(out[m.away.id]||(out[m.away.id]=[])).push(m);
  for(const T of Object.values(out))shopRow(list,{title:'Out: '+DEST[T[0].away.dest].name,desc:T.map(m=>m.name).join(', ')+' · back on the morning of Day '+T[0].away.back,tag:'⧗'});
  const free=INV.mon.map((m,i)=>[m,i]).filter(([m])=>!m.away);
  if(!plan){shopRow(list,{title:'Send your monsters out',desc:INV.mon.length?'Pick a destination, then a team of 1–3. They return on a morning with materials, EXP and sometimes an egg.':'You have no monster friends yet. Tame one first!'});
    for(const [k,D] of Object.entries(DEST)){const ok=D.req();shopRow(list,{title:D.name+' · '+D.days+(D.days>1?' days':' day'),
      desc:(ok?'':D.reqText+' ')+'Finds: '+D.loot.map(l=>label(l[0])).join(', ')+' · eggs: '+D.eggs.map(t=>MONS[t].name).join(', ')+' · recommended power '+D.rec,
      btn:ok?'Plan':'Locked',enabled:ok&&free.length>0,onClick:()=>{plan=k;team=[];renderShop();}});}
    return;}
  const D=DEST[plan],T=team.map(i=>INV.mon[i]),P=teamPower(T);
  shopRow(list,{title:D.name+' · team power '+P+' / '+D.rec,desc:T.length?outlook(P/D.rec)+'. '+T.map(m=>m.name).join(', '):'Add 1–3 monsters below.',btn:'Send',enabled:T.length>0,
    onClick:()=>{if(sendExpedition(plan,team)){plan=null;team=[];renderShop();}}});
  shopRow(list,{title:'← Other destinations',desc:'',btn:'Back',enabled:true,onClick:()=>{plan=null;team=[];renderShop();}});
  for(const [m,i] of free){const on=team.includes(i),M=MONS[m.type];
    shopRow(list,{title:m.name+' · Lv'+m.lv,desc:ELN[M.el]+' · power '+power(m)+(INV.partner===i?' · your partner':m.job?' · works the farm':''),btn:on?'Remove':'Add',enabled:on||team.length<3,
      onClick:()=>{if(on)team.splice(team.indexOf(i),1);else team.push(i);AudioSys.sfx('ui');renderShop();}});}}
function reportTab(list){if(!INV.expLog.length){shopRow(list,{title:'No reports yet',desc:'Reports from returning teams appear here.'});return;}
  for(const L of INV.expLog)shopRow(list,{title:'Day '+L.day+' · '+L.dest,desc:L.team.join(', ')+(L.tired?' (came back exhausted)':'')+' · brought: '+L.got});}
export function initExpeditions(){registerTab('exped','Expeditions',sendTab);registerTab('reports','Reports',reportTab);}
export function resetPlan(){plan=null;team=[];}
