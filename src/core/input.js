/* Keyboard, wheel, touch pad and camera-panel buttons. */
import {GS} from './state.js';
import {nearTree} from '../systems/trees.js';
import {AudioSys} from '../systems/audio.js';
import {Battle} from '../systems/battle.js';
import {$} from './dom.js';
import {renderer,scene} from './renderer.js';
import {useTool} from '../systems/farming.js';
import {closeShop,shopOpen} from '../systems/shops.js';
import {closeMill,millOpen} from '../systems/mill.js';
import {hud} from '../ui/hud.js';
import {talk} from '../ui/dialog.js';
import {bagOpen,toggleBag} from '../ui/bag.js';
import {monOpen,toggleMon} from '../ui/monsters.js';
import {nearDecor,pickUp} from '../systems/house.js';
import {facingWater,fishKey} from '../systems/fishing.js';
import {nearRock} from '../systems/mining.js';
import {TOOLS} from '../systems/farming.js';

/* ================= INPUT ================= */
export const keys={};export let zoomT=2;export const ZD={2:21,1:31,.5:46};
const firstGesture=()=>AudioSys.start();addEventListener('pointerdown',firstGesture);addEventListener('keydown',firstGesture);
addEventListener('keydown',e=>{if(Battle.active)return;if(GS.fishing){if(!e.repeat)fishKey(e.code,true);e.preventDefault();return;}keys[e.code]=true;if(e.code==='KeyB'||e.code==='KeyI'){toggleMon(false);toggleBag();return;}if(e.code==='KeyN'){toggleBag(false);toggleMon();return;}if(e.code==='KeyH'){$('help').classList.toggle('hide');return;}if(e.code==='KeyZ')setZoom(zoomT===2?1:zoomT===1?.5:2);
  const dg=/^Digit([1-9])$/.exec(e.code);if(dg){GS.tool=+dg[1]-1;hud();AudioSys.sfx('ui');}
  if(e.code==='KeyE'||e.code==='Enter'){talk();e.preventDefault();}
  if(e.code==='Space'||e.code==='KeyF'){if(GS.talking||shopOpen)talk();else if(GS.M&&(GS.M.id==='farm'||nearTree()||nearRock()||(TOOLS[GS.tool]==='rod'&&facingWater())))useTool();else if(nearDecor())pickUp();else talk();e.preventDefault();}
  if(e.code==='Escape'){if(shopOpen)closeShop();if(bagOpen)toggleBag(false);if(monOpen)toggleMon(false);if(millOpen)closeMill();}
  if(e.code==='KeyM')toggleSound();if(e.code==='KeyT')toggleTilt();if(e.code==='KeyP')postOn=!postOn;
  if(e.code==='KeyK'){renderer.shadowMap.enabled=!renderer.shadowMap.enabled;scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true);});}});
addEventListener('keyup',e=>{keys[e.code]=false;if(GS.fishing)fishKey(e.code,false);});
addEventListener('wheel',e=>{if(shopOpen)return;setZoom(e.deltaY>0?(zoomT===2?1:.5):(zoomT===.5?1:2));},{passive:true});
export function setZoom(z){zoomT=z;document.querySelectorAll('#zoom button').forEach(b=>b.classList.toggle('on',+b.dataset.z===z));}
document.querySelectorAll('#zoom button').forEach(b=>b.onclick=()=>setZoom(+b.dataset.z));
export let tiltOn=true;function toggleTilt(){tiltOn=!tiltOn;$('tiltb').textContent='Tilt-shift: '+(tiltOn?'ON':'OFF');}$('tiltb').onclick=toggleTilt;
function toggleSound(){AudioSys.start();const on=AudioSys.toggle();$('sndb').textContent='Music & sound: '+(on?'ON':'OFF');}$('sndb').onclick=toggleSound;
export const pad={x:0,z:0};document.querySelectorAll('#pad button').forEach(b=>{const [x,z]=b.dataset.v.split(',').map(Number);
  const on=e=>{e.preventDefault();pad.x=x;pad.z=z;},off=e=>{e.preventDefault();if(pad.x===x&&pad.z===z){pad.x=0;pad.z=0;}};
  b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointerleave',off);b.addEventListener('pointercancel',off);});
$('btnE').onclick=()=>talk();$('btnUse').onclick=()=>{if(!GS.fishing)useTool();};$('btnUse').addEventListener('pointerdown',()=>{if(GS.fishing)fishKey('Space',true);});$('btnUse').addEventListener('pointerup',()=>{if(GS.fishing)fishKey('Space',false);});export let runBtn=false;$('btnRun').onclick=()=>{runBtn=!runBtn;$('btnRun').classList.toggle('on',runBtn);};
$('dlg').addEventListener('click',()=>talk());
export let postOn=true;
