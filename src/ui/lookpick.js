/* W9-B – Character creation (same window style as the rest of the UI): name, body, hair, skin, eyes,
   outfit and headwear colours, live preview walking in 4 directions, Randomize, Confirm.
   Opens on a new game and from the Camera panel's Character button. Stores INV.app and HS.name. */
import {INV,HS} from '../systems/player.js';
import {AudioSys} from '../systems/audio.js';
import {PAL,appSet,applyLook,curApp,warmActions} from '../core/heroact.js';
import {saveGame} from '../systems/save.js';
import {hud} from './hud.js';

export let lookOpen=false;let el=null,raf=0,app=null,name='',S=null;
const ROWS=[['hair','Hair'],['skin','Skin'],['eyes','Eyes'],['outfit','Outfit'],['accent','Headwear']];
const swCol=(k,i)=>{const v=PAL[k][i];if(!v)return null;return Array.isArray(v)?v[0]:v;};
const BASECOL={varms:{hair:'#6b4a2e',skin:'#eebd92',eyes:'#3a2a20',outfit:'#e9dfc6',accent:'#cf4630'},mira:{hair:'#b5562c',skin:'#f3c9a4',eyes:'#3a5a9a',outfit:'#3f8f86',accent:'#e3c27a'}};
export function openLookPick(first){lookOpen=true;app=Object.assign({},curApp());name=HS.name&&HS.name!=='Hero'?HS.name:'';
  if(!el){el=document.createElement('div');el.id='look';document.body.appendChild(el);}
  el.innerHTML=`<div class="box"><b class="t">${first?'Create your farmer':'Your farmer'}</b><div class="cc"><div class="pv"><canvas width="32" height="50"></canvas><small>Preview</small></div><div class="opts"></div></div>
    <footer><button class="rnd">Randomize</button><span class="err"></span><button class="ok">Confirm</button>${first?'':'<button class="x">Cancel</button>'}</footer></div>`;
  el.querySelector('.rnd').onclick=()=>{app={base:Math.random()<.5?'varms':'mira'};for(const [k] of ROWS)app[k]=Math.random()*PAL[k].length|0;AudioSys.sfx('ui');render();};
  el.querySelector('.ok').onclick=confirm;const x=el.querySelector('.x');if(x)x.onclick=()=>close();
  el.classList.add('show');render();let t=0,last=performance.now();cancelAnimationFrame(raf);const g=el.querySelector('canvas').getContext('2d');
  const loop=now=>{if(!lookOpen)return;t+=Math.max(0,(now-last)/1000);last=now;const d=['down','left','up','right'][Math.floor(t/2)%4];if(S){g.clearRect(0,0,32,50);g.drawImage(S[d].walk[Math.floor(t*8)%4],0,0);}raf=requestAnimationFrame(loop);};raf=requestAnimationFrame(loop);}
function render(){S=appSet(app);const O=el.querySelector('.opts');O.innerHTML='';
  const row=(label)=>{const r=document.createElement('div');r.className='row';const b=document.createElement('b');b.textContent=label;r.appendChild(b);const w=document.createElement('div');w.className='sw';r.appendChild(w);O.appendChild(r);return w;};
  {const w=row('Name'),inp=document.createElement('input');inp.maxLength=14;inp.value=name;inp.placeholder='3–14 letters';inp.oninput=()=>{name=inp.value;check();};w.appendChild(inp);}
  {const w=row('Body');for(const [id,l] of [['varms','Male'],['mira','Female']]){const b=document.createElement('button');b.textContent=l;b.className=app.base===id?'on':'';b.onclick=()=>{app.base=id;AudioSys.sfx('ui');render();};w.appendChild(b);}}
  for(const [k,l] of ROWS){const w=row(k==='accent'?(app.base==='mira'?'Hat':'Bandana'):l);PAL[k].forEach((_,i)=>{const b=document.createElement('button');b.className='dot'+(app[k]===i?' on':'');b.style.background=swCol(k,i)||BASECOL[app.base][k];b.title=i?'':'Default';b.onclick=()=>{app[k]=i;AudioSys.sfx('ui');render();};w.appendChild(b);});}
  check();}
function check(){const n=name.trim(),ok=n.length>=3&&n.length<=14;el.querySelector('.ok').disabled=!ok;el.querySelector('.err').textContent=ok?'':'Name: 3–14 characters';return ok;}
function confirm(){if(!check())return;INV.app=app;INV.look=app.base;HS.name=name.trim();applyLook();warmActions();close();AudioSys.sfx('catch');saveGame();hud();}
function close(){lookOpen=false;el.classList.remove('show');}
