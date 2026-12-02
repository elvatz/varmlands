/* Keyboard, wheel, touch pad and camera-panel buttons. */
import {nameOpen} from '../systems/livestock.js';
import {calKey,calOpen} from '../ui/calendar.js';
import {lookOpen,openLookPick} from '../ui/lookpick.js';
import {GS} from './state.js';
import {nearTree} from '../systems/trees.js';
import {AudioSys} from '../systems/audio.js';
import {Battle} from '../systems/battle.js';
import {$} from './dom.js';
import {renderer,scene} from './renderer.js';
import {cycleLookMode} from './post.js';
import {useTool} from '../systems/farming.js';
import {closeShop,shopOpen} from '../systems/shops.js';
import {closeMill,millOpen} from '../systems/mill.js';
import {hud} from '../ui/hud.js';
import {menuKey,talk} from '../ui/dialog.js';
import {kitchenKey,kitchenOpen} from '../ui/kitchen.js';
import {bagOpen,bagTab,toggleBag} from '../ui/bag.js';
import {monOpen,toggleMon} from '../ui/monsters.js';
import {nearDecor,pickUp} from '../systems/house.js';
import {facingWater,fishKey} from '../systems/fishing.js';
import {nearRock} from '../systems/mining.js';
import {TOOLS} from '../systems/farming.js';
import {PREF,closeSettings,openSettings,setOpen,storePrefs} from '../ui/settings.js';
import {jOpen,toggleJournal} from '../ui/journal.js';
import {cine} from '../systems/story.js';

/* ================= INPUT ================= */
export const keys={};export let zoomT=2;export const ZD={2:21,1:31,.5:46};
const firstGesture=()=>AudioSys.start();addEventListener('pointerdown',firstGesture);addEventListener('keydown',firstGesture);
addEventListener('keydown',e=>{if(GS.title)return;if(setOpen){if(e.code==='Escape'){closeSettings();e.preventDefault();}return;}if(Battle.active)return;if(cine.on){if(GS.talking&&!e.repeat&&(e.code==='KeyE'||e.code==='Enter'||e.code==='Space'))talk();e.preventDefault();return;}if(jOpen){if(e.code==='Escape'||e.code==='KeyJ'){toggleJournal(false);e.preventDefault();}return;}if(GS.fishing){if(!e.repeat)fishKey(e.code,true);e.preventDefault();return;}
  if(lookOpen||nameOpen){return;}
  if(kitchenOpen){if(!e.repeat)kitchenKey(e.code);e.preventDefault();return;}if(calOpen){if(!e.repeat)calKey(e.code);e.preventDefault();return;}if(bagOpen&&(e.code==='ArrowLeft'||e.code==='ArrowRight'||e.code==='KeyQ')){bagTab(e.code==='ArrowLeft'||e.code==='KeyQ'?-1:1);e.preventDefault();return;}if(GS.talking&&GS.talking.menu&&!e.repeat&&menuKey(e.code)){e.preventDefault();return;}keys[e.code]=true;if(e.code==='KeyB'||e.code==='KeyI'){toggleMon(false);toggleBag();return;}if(e.code==='KeyN'){toggleBag(false);toggleMon();return;}if(e.code==='KeyJ'&&!GS.talking&&!shopOpen){toggleBag(false);toggleMon(false);toggleJournal(true);return;}if(e.code==='KeyH'){$('help').classList.toggle('hide');return;}if(e.code==='KeyZ')setZoom(zoomT===2?1:zoomT===1?.5:2);
  const dg=/^Digit([0-9])$/.exec(e.code);if(dg||e.code==='Minus'){GS.tool=e.code==='Minus'?10:dg[1]==='0'?9:+dg[1]-1;hud();AudioSys.sfx('ui');}
  if(e.code==='KeyE'||e.code==='Enter'){talk();e.preventDefault();}
  if(e.code==='Space'||e.code==='KeyF'){if(GS.talking||shopOpen)talk();else if(GS.M&&(GS.M.id==='farm'||nearTree()||nearRock()||(TOOLS[GS.tool]==='rod'&&facingWater())))useTool();else if(nearDecor())pickUp();else talk();e.preventDefault();}
  if(e.code==='Escape'){const any=shopOpen||bagOpen||monOpen||millOpen||GS.talking||GS.busy||GS.fishing;if(shopOpen)closeShop();if(bagOpen)toggleBag(false);if(monOpen)toggleMon(false);if(millOpen)closeMill();if(!any)openSettings(false);}
  if(e.code==='KeyM')toggleSound();if(e.code==='KeyT')toggleTilt();if(e.code==='KeyP')postOn=!postOn;
  if(e.code==='KeyK'){renderer.shadowMap.enabled=!renderer.shadowMap.enabled;scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true);});}});
addEventListener('keyup',e=>{keys[e.code]=false;if(GS.fishing)fishKey(e.code,false);});
addEventListener('wheel',e=>{if(shopOpen||GS.title||setOpen)return;setZoom(e.deltaY>0?(zoomT===2?1:.5):(zoomT===.5?1:2));},{passive:true});
export function setZoom(z){zoomT=z;}
export let tiltOn=true;export function setTilt(v){tiltOn=!!v;PREF.tilt=tiltOn;storePrefs();}function toggleTilt(){setTilt(!tiltOn);}
$('questb').onclick=()=>toggleJournal();$('quest').onclick=()=>toggleJournal(true);
function toggleSound(){AudioSys.start();AudioSys.toggle();}$('setb').onclick=()=>openSettings(false);
export const pad={x:0,z:0};export let runBtn=false;
/* Virtual joystick (touch): floating base in the left half of the screen, analog knob. */
const touchDev=matchMedia('(pointer:coarse)').matches,joy=$('joy'),jb=$('joyB'),jk=$('joyK'),JR=46;let jid=null,jcx=0,jcy=0;
function joyIdle(){jb.classList.remove('act');jcx=Math.max(80,innerWidth*.09);jcy=innerHeight-Math.max(80,innerHeight*.2);jb.style.left=jcx+'px';jb.style.top=jcy+'px';jk.style.transform='';pad.x=0;pad.z=0;runBtn=false;}
function joyMove(e){let dx=e.clientX-jcx,dy=e.clientY-jcy;const d=Math.hypot(dx,dy);if(d>JR){dx*=JR/d;dy*=JR/d;}jk.style.transform=`translate(${dx}px,${dy}px)`;if(Math.hypot(dx,dy)<JR*.2){pad.x=0;pad.z=0;}else{pad.x=dx/JR;pad.z=dy/JR;}runBtn=Math.hypot(dx,dy)>JR*.93;}
joy.addEventListener('pointerdown',e=>{if(jid!==null)return;e.preventDefault();jid=e.pointerId;joy.setPointerCapture(jid);const r=joy.getBoundingClientRect();jcx=Math.min(Math.max(e.clientX,r.left+JR+30),r.right-JR-30);jcy=Math.min(Math.max(e.clientY,r.top+JR+30),r.bottom-JR-30);jb.style.left=jcx+'px';jb.style.top=jcy+'px';jb.classList.add('act');joyMove(e);});
joy.addEventListener('pointermove',e=>{if(e.pointerId===jid){e.preventDefault();joyMove(e);}});
const joyEnd=e=>{if(e.pointerId!==jid)return;jid=null;joyIdle();};joy.addEventListener('pointerup',joyEnd);joy.addEventListener('pointercancel',joyEnd);joy.addEventListener('lostpointercapture',joyEnd);
addEventListener('resize',()=>{if(jid===null)joyIdle();});joyIdle();
/* Mobile browsers do not synthesize "click" for a second finger while another finger is down (the joystick), so while the
   joystick is held we fire the click ourselves on pointerdown and swallow the browser's own click if it still arrives. */
let sk=null,skT=0;
document.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||jid===null||e.pointerId===jid)return;const el=e.target.closest&&e.target.closest('button,li,#dlg');if(!el||joy.contains(el))return;sk=el;skT=performance.now();el.click();},true);
document.addEventListener('click',e=>{if(e.isTrusted&&sk&&performance.now()-skT<900&&sk.contains(e.target)){e.stopImmediatePropagation();e.preventDefault();sk=null;}},true);
/* Touch devices: a tap-to-start gate forces fullscreen + landscape lock (needs a user gesture); it returns whenever fullscreen is left.
   iOS Safari has no Fullscreen API for pages: there the rotate hint is used and "Add to Home Screen" gives a full-screen app. */
const de=document.documentElement,canFS=!!(de.requestFullscreen||de.webkitRequestFullscreen),inFS=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
let fsGo=null;export const goFS=()=>{if(fsGo&&!inFS())fsGo();};
function fsGate(){document.body.classList.toggle('needfs',touchDev&&canFS&&!inFS());}
if(touchDev){document.body.classList.add('touch');
  fsGo=()=>{let p;try{p=(de.requestFullscreen||de.webkitRequestFullscreen).call(de,{navigationUI:'hide'});}catch(_){}Promise.resolve(p).catch(()=>{}).then(()=>{try{return screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape');}catch(_){}}).catch(()=>{}).then(fsGate);};
  $('fs').addEventListener('click',fsGo);document.addEventListener('fullscreenchange',fsGate);document.addEventListener('webkitfullscreenchange',fsGate);fsGate();}
/* iPhone: no Fullscreen API. Offer "Add to Home Screen" (standalone app, no browser bars) once; also give it an icon. */
{const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),standalone=navigator.standalone===true||matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches;
  if(touchDev&&ios){const c=document.createElement('canvas');c.width=c.height=180;const g=c.getContext('2d');g.fillStyle='#0b0d14';g.fillRect(0,0,180,180);g.strokeStyle='#e9cc7a';g.lineWidth=6;g.strokeRect(14,14,152,152);g.fillStyle='#e9cc7a';g.font='700 110px Cinzel,Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText('A',90,98);
    const l=document.createElement('link');l.rel='apple-touch-icon';l.href=c.toDataURL();document.head.appendChild(l);
    if(!canFS&&!standalone&&!localStorage.getItem('iosHint'))document.body.classList.add('needios');$('iosX').onclick=()=>{localStorage.setItem('iosHint','1');document.body.classList.remove('needios');};}}
addEventListener('contextmenu',e=>{if(touchDev)e.preventDefault();});
$('btnE').onclick=()=>talk();$('btnUse').onclick=()=>{if(!GS.fishing)useTool();};$('btnUse').addEventListener('pointerdown',()=>{if(GS.fishing)fishKey('Space',true);});$('btnUse').addEventListener('pointerup',()=>{if(GS.fishing)fishKey('Space',false);});
$('dlg').addEventListener('click',()=>talk());
export let postOn=true;
