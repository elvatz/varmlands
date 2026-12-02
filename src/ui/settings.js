/* Settings window – from the title screen and in game (Esc or the gear button): sound volumes, look, tilt-shift,
   camera; in game also Character, Save now and Return to title. Saved in localStorage 'aetherion-settings'
   (the look mode keeps its own key 'aetherion-look'). The game is paused while it is open. */
import {GS} from '../core/state.js';
import {AudioSys} from '../systems/audio.js';
import {LOOKS_PP,lookMode,setLookMode} from '../core/post.js';
import {setTilt,setZoom,tiltOn,zoomT} from '../core/input.js';
import {openLookPick} from './lookpick.js';
import {saveGame} from '../systems/save.js';
import {openTitle} from './title.js';
import {toast} from './hud.js';

const KEY='aetherion-settings';
export const PREF=(()=>{const d={mus:.8,sfx:.8,amb:.8,tilt:true,run:true};try{return Object.assign(d,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(e){return d;}})();
export const storePrefs=()=>{try{localStorage.setItem(KEY,JSON.stringify(PREF));}catch(e){}};
export function applyPrefs(){for(const k of ['mus','sfx','amb'])AudioSys.setVol(k,PREF[k]);setTilt(PREF.tilt!==false);}

export let setOpen=false;let el=null,fromTitle=false;
const mk=(t,c,x,p)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(p)p.appendChild(e);return e;};
function root(){if(el)return el;el=mk('div',null,null,document.body);el.id='settings';el.addEventListener('click',e=>{if(e.target===el)closeSettings();});return el;}
export function openSettings(title){fromTitle=!!title;setOpen=true;root().classList.add('show');render();AudioSys.sfx('ui');}
export function closeSettings(){setOpen=false;if(el)el.classList.remove('show');GS.last=performance.now();}

function slider(box,label,k){const r=mk('div','row',null,box);mk('b',null,label,r);const i=mk('input',null,null,r);i.type='range';i.min=0;i.max=100;i.value=Math.round(PREF[k]*100);const v=mk('em',null,i.value+'%',r);
  i.oninput=()=>{PREF[k]=i.value/100;v.textContent=i.value+'%';AudioSys.setVol(k,PREF[k]);storePrefs();};i.onchange=()=>AudioSys.sfx('ui');}
function seg(box,label,opts,cur,set){const r=mk('div','row',null,box);mk('b',null,label,r);const w=mk('div','seg',null,r);
  const paint=()=>[...w.children].forEach((b,i)=>b.classList.toggle('on',opts[i][1]===cur()));
  for(const [t,v] of opts){const b=mk('button',null,t,w);b.onclick=()=>{set(v);paint();AudioSys.sfx('ui');};}paint();}
function render(){el.innerHTML='';const box=mk('div','box',null,el),hd=mk('header',null,null,box);mk('b',null,'Settings',hd);mk('button',null,'Close',hd).onclick=closeSettings;
  mk('h3',null,'Sound',box);slider(box,'Music','mus');slider(box,'Sound effects','sfx');slider(box,'Nature','amb');
  mk('h3',null,'Picture',box);seg(box,'Look',Object.keys(LOOKS_PP).map(k=>[LOOKS_PP[k].name,k]),()=>lookMode,setLookMode);
  seg(box,'Tilt-shift',[['On',true],['Off',false]],()=>tiltOn,setTilt);seg(box,'Camera',[['0.5x',.5],['1x',1],['2x',2]],()=>zoomT,setZoom);
  if(!fromTitle){mk('h3',null,'Game',box);const r=mk('div','btns',null,box);
    mk('button',null,'Character',r).onclick=()=>{closeSettings();openLookPick(false);};
    mk('button',null,'Save now',r).onclick=()=>{saveGame();toast('Game saved.');AudioSys.sfx('coin');};
    mk('button',null,'Return to title',r).onclick=()=>{saveGame();closeSettings();openTitle();};}
  mk('h3',null,'Controls',box);seg(box,'Always run',[['On',true],['Off',false]],()=>PREF.run!==false,v=>{PREF.run=v;storePrefs();render();});
  mk('p','keys',document.body.classList.contains('touch')?'Left side of the screen: move (push the stick all the way to run). Use: the tool in your hand. Act: talk, enter, pick, open.'
    :(PREF.run!==false?'WASD / arrows move (running) · Shift walk':'WASD / arrows move · Shift run')+' · E act (talk, enter, pick, open) · Space use tool · 1–0 and - choose a tool · B bag · N monsters · Z / wheel camera · M mute · Esc settings',box);}
