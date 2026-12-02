/* Title screen: loading bar over the painted title picture, then "Press any key"; the title film plays once (it holds
   its last frame, no loop) with drifting light motes and the title theme, and the menu slides in: Continue (only with a
   save), New Game, Settings. Settings → Return to title brings it back during play. */
import {GS} from '../core/state.js';
import {$} from '../core/dom.js';
import {AudioSys} from '../systems/audio.js';
import {HS} from '../systems/player.js';
import {dayText} from '../core/season.js';
import {eraseSave,hasSave} from '../systems/save.js';
import {openSettings,setOpen} from './settings.js';
import {lookOpen,openLookPick} from './lookpick.js';
import {goFS} from '../core/input.js';
import {cineBlack,playOpening} from '../systems/story.js';
import {QUEST} from '../systems/player.js';

let st='load',sel=0,items=[],raf=0,onStart=null,booted=false;
const touch=()=>document.body.classList.contains('touch');
GS.title=true;AudioSys.mode('title');

function setState(s){st=s;const el=$('title');for(const c of ['load','press','intro','menu','confirm'])el.classList.toggle(c,c===s||(s==='confirm'&&c==='menu'));}
function pick(i){if(!items.length)return;sel=(i+items.length)%items.length;[...$('tmenu').children].forEach((b,k)=>b.classList.toggle('sel',k===sel));}
function render(){const nav=$('tmenu');nav.innerHTML='';items=[];
  if(hasSave())items.push(['Continue',cont,dayText(GS.day)+(HS.name&&HS.name!=='Hero'?' · '+HS.name:'')]);
  items.push(['New Game',newGame],['Settings',()=>openSettings(true)]);
  items.forEach(([t,,sub],i)=>{const b=document.createElement('button');const sp=document.createElement('span');sp.textContent=t;b.appendChild(sp);
    if(sub){const sm=document.createElement('small');sm.textContent=sub;b.appendChild(sm);}
    b.onmouseenter=()=>{if(sel!==i){pick(i);AudioSys.sfx('ui');}};b.onclick=()=>{pick(i);act();};nav.appendChild(b);});pick(0);}
function act(){if(st!=='menu')return;AudioSys.sfx('ui');items[sel][1]();}
function playFilm(){const v=$('tvid');try{v.currentTime=0;}catch(e){}const p=v.play();if(p&&p.catch)p.catch(()=>{});}

/* boot finished: skip (debug spots, ?notitle, right after "New Game") or wait for a key */
export function titleReady({skip,sv,start}){onStart=start;booted=true;$('ltxt').textContent='Ready';$('lbar').style.width='100%';
  if(skip){closeTitle(!sv);return;}
  $('tpress').textContent=touch()?'Tap to begin':'Press any key';setTimeout(()=>{if(st==='load')setState('press');},350);}
function begin(){if(st!=='press')return;setState('intro');AudioSys.start();if(touch())goFS();playFilm();startMotes();render();setTimeout(()=>setState('menu'),1300);}
addEventListener('keydown',e=>{if(!GS.title||setOpen)return;
  if(st==='press'){begin();e.preventDefault();return;}
  if(st==='confirm'){if(e.code==='Escape'||e.code==='Backspace')back();else if(e.code==='Enter'||e.code==='KeyE'||e.code==='Space')confirmNew();e.preventDefault();return;}
  if(st!=='menu')return;
  if(e.code==='ArrowUp'||e.code==='KeyW'){pick(sel-1);AudioSys.sfx('ui');}else if(e.code==='ArrowDown'||e.code==='KeyS'){pick(sel+1);AudioSys.sfx('ui');}
  else if(e.code==='Enter'||e.code==='KeyE'||e.code==='Space')act();e.preventDefault();});
addEventListener('pointerdown',e=>{if(GS.title&&st==='press'&&!setOpen)begin();});

function cont(){closeTitle(false);}
function newGame(){if(hasSave()){setState('confirm');return;}closeTitle(true);}
function back(){setState('menu');AudioSys.sfx('ui');}
function confirmNew(){eraseSave();try{sessionStorage.setItem('aeth-new','1');}catch(e){}location.hash='';location.reload();}
$('tyes').onclick=confirmNew;$('tno').onclick=back;

/* leave the title: into the game, or into character creation (the title theme keeps playing until it closes) */
export function closeTitle(create){GS.title=false;GS.last=performance.now();document.body.classList.remove('titleon');const el=$('title');el.classList.add('hide');
  setTimeout(()=>{if(!GS.title){el.classList.add('off');$('tvid').pause();}},900);cancelAnimationFrame(raf);raf=0;
  if(create){cineBlack(true);openLookPick(true);const w=setInterval(()=>{if(!lookOpen){clearInterval(w);AudioSys.mode('field');setTimeout(playOpening,700);}},300);}else{AudioSys.mode('field');if(QUEST.story===0)setTimeout(playOpening,700);}
  if(onStart)onStart();}
/* back to the title from the game (Settings → Return to title); the game was saved first */
export function openTitle(){GS.title=true;document.body.classList.add('titleon');const el=$('title');el.classList.remove('off','hide');
  AudioSys.night(0,'field');AudioSys.env(0,.5,0,0);AudioSys.mode('title');render();setState('menu');playFilm();startMotes();}

/* drifting motes of light over the picture */
function startMotes(){if(raf)return;const c=$('tmotes'),g=c.getContext('2d'),P=[];let W=0,H=0,last=performance.now();
  const size=()=>{const k=Math.min(1,devicePixelRatio||1);W=c.width=Math.round(innerWidth*k);H=c.height=Math.round(innerHeight*k);};size();addEventListener('resize',size);
  for(let i=0;i<46;i++)P.push({x:Math.random(),y:Math.random(),r:.6+Math.random()*1.8,v:.006+Math.random()*.02,ph:Math.random()*6.28,w:.3+Math.random()*.7});
  const draw=now=>{raf=requestAnimationFrame(draw);const dt=Math.min(.05,(now-last)/1000);last=now;g.clearRect(0,0,W,H);g.globalCompositeOperation='lighter';
    for(const p of P){p.y-=p.v*dt;p.ph+=dt*p.w;if(p.y<-.03){p.y=1.03;p.x=Math.random();}const x=(p.x+Math.sin(p.ph)*.012)*W,y=p.y*H,a=.35+.35*Math.sin(p.ph*1.7),r=p.r*H/420;
      const gr=g.createRadialGradient(x,y,0,x,y,r*4);gr.addColorStop(0,`rgba(255,236,170,${a})`);gr.addColorStop(1,'rgba(255,220,140,0)');g.fillStyle=gr;g.fillRect(x-r*4,y-r*4,r*8,r*8);}};
  raf=requestAnimationFrame(draw);}
document.body.classList.add('titleon');
