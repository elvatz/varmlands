/* Quest Log (J, the Quests button or a click on the quest panel): the main quest with its finished steps and the
   current objective, then the side quests. */
import {AudioSys} from '../systems/audio.js';
import {mainQuest,sideQuests} from '../systems/quests.js';

export let jOpen=false;let el=null;
const mk=(t,c,x,p)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(p)p.appendChild(e);return e;};
function root(){if(el)return el;el=mk('div',null,null,document.body);el.id='journal';el.addEventListener('click',e=>{if(e.target===el)toggleJournal(false);});return el;}
export function toggleJournal(v){jOpen=v==null?!jOpen:!!v;root().classList.toggle('show',jOpen);if(jOpen)render();AudioSys.sfx('ui');}
function render(){el.innerHTML='';const box=mk('div','box',null,el),hd=mk('header',null,null,box);mk('b',null,'Quest Log',hd);mk('button',null,'Close',hd).onclick=()=>toggleJournal(false);
  const M=mainQuest();mk('h3',null,'Main Quest',box);const c=mk('div','q main',null,box);mk('b',null,M.title,c);mk('p','desc',M.desc,c);
  const ul=mk('ul',null,null,c);for(const [t,done] of M.steps){const li=mk('li',done?'done':'now',null,ul);mk('i',null,done?'✓':'◆',li);mk('span',null,done?t:M.obj,li);}
  const S=sideQuests();mk('h3',null,'Side Quests',box);if(!S.length)mk('p','none','No side quests right now. Talk to the villagers: some of them may need a hand.',box);
  for(const q of S){const d=mk('div','q',null,box);mk('b',null,q.title,d);mk('p',null,q.text,d);}}
