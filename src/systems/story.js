/* Main story, “The Silent Harbor”. Willowmere is fading: the Kraken cut Varmlands off from the world and no ship
   dares the crossing. QUEST.story:
     0 opening pending: the storm, the hero washed ashore, waking in old Corwin’s house (he sends you to the Chief)
     1 go to Chief Oswin (first sight of Willowmere plays when you reach the village: QUEST.sawVillage)
     2 the Chief gave you the abandoned farm (weeds everywhere, tools in the supply box) and asked you to be good
       to Corwin · 3 at three hearts Corwin told the Kraken tale (only now does the Kraken wait in the galleon hold)
     (Kraken slain = INV.bosses.kraken) · 5 Corwin heard the news (the harbor’s next chapter comes later).
   Also the cutscene camera (`cine`, read by main.js), letterbox bars, a black screen and a waking-up blur. */
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {hero} from '../core/hero.js';
import {HS,INV,QUEST} from './player.js';
import {AudioSys} from './audio.js';
import {say} from '../ui/dialog.js';
import {hud,toast} from '../ui/hud.js';
import {fr,hearts,setTaleHook} from './villagers.js';
import {MAPS} from '../maps/common.js';
import {dropMap,goMap} from '../maps/index.js';
import {saveGame} from './save.js';
import {FB,refreshToolIcons} from './farming.js';
import {mkChar} from '../core/sprites.js';
import {NPCK,charSet} from '../art/chars.js';

export const cine={on:false,x:0,z:0,k:1,shake:0};
const camTo=(x,z)=>{cine.x=x;cine.z=z;};
const bars=on=>document.body.classList.toggle('cine',on);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const talk=(n,l)=>new Promise(r=>say(n,l,r));
const me=()=>HS.name&&HS.name!=='Hero'?HS.name:'You';
const N='Captain Corwin',O='Chief Oswin';
/* a black screen over the game (below the dialog box), lightning flashes, and the blur of waking up */
function black(){let b=document.getElementById('cineblack');if(!b){b=document.createElement('div');b.id='cineblack';document.body.appendChild(b);}return b;}
const setBlack=(op,sec)=>{const b=black();b.style.transition='opacity '+(sec||0)+'s';b.style.opacity=op;};
/* new game: the screen stays dark from character creation straight into the story */
export const cineBlack=on=>setBlack(on?1:0,on?0:1.2);
const appFx=(f,sec)=>{const a=document.getElementById('app');a.style.transition='filter '+(sec||0)+'s';a.style.filter=f;};
function begin(k){cine.on=true;cine.k=k||1;bars(true);}
function end(){cine.on=false;cine.shake=0;bars(false);}

/* new game: everything the hero owned went down with the ship, so the starting things wait in the supply box */
export function storyInit(hadSave){setTaleHook(krakenTale);
  if(QUEST.story!=null)return;
  if(hadSave){QUEST.story=INV.bosses&&INV.bosses.kraken?3:QUEST.step>0?2:1;QUEST.sawVillage=1;return;}
  QUEST.story=0;INV.kit=false;INV.kitStash={gold:INV.gold,water:INV.water,seed:Object.assign({},INV.seed),crop:Object.assign({},INV.crop),items:Object.assign({},INV.items)};
  INV.gold=0;INV.water=0;for(const k in INV.seed)INV.seed[k]=0;for(const k in INV.crop)INV.crop[k]=0;INV.items={};
  const W=[];for(let i=0;i<FB.w*FB.h;i++){const x=i%FB.w,z=Math.floor(i/FB.w),n=Math.sin(x*12.9898+z*78.233)*43758.5453;if(n-Math.floor(n)<.58)W.push(i);}INV.weeds=W;}
export function openKit(){if(INV.kit!==false){say('Supply Box',['An old wooden box. It’s empty now.']);return;}const S=INV.kitStash||{};
  INV.gold+=S.gold||0;INV.water=S.water||30;for(const k in S.seed||{})INV.seed[k]=(INV.seed[k]||0)+S.seed[k];for(const k in S.crop||{})INV.crop[k]=(INV.crop[k]||0)+S.crop[k];for(const k in S.items||{})INV.items[k]=(INV.items[k]||0)+S.items[k];
  INV.kit=true;delete INV.kitStash;refreshToolIcons();AudioSys.sfx('catch');hud();
  const M=MAPS.farm,B=M&&M.kitBox;if(B){M.group.remove(B.g);M.coll.splice(M.coll.indexOf(B.coll),1);M.inter.splice(M.inter.indexOf(B.inter),1);M.kitBox=null;}   /* the empty box is taken away */
  say('Supply Box',['Inside: a hoe, a watering can, an axe, sacks of seeds, a few turnips, two potions and a loaf of honey bread.','At the bottom, a small purse and a note in a careful hand: “For a fresh start. – O.”'],()=>{toast('Received your tools, seeds and '+(S.gold||0)+' G');saveGame();});}

/* 1 · the storm, and waking up in Corwin’s house */
export async function playOpening(){if(QUEST.story||!GS.M)return;begin(1.4);setBlack(1,0);AudioSys.duck(true);await wait(700);
  await talk('…',['The storm came out of nowhere.','Waves as tall as houses. The mast split, and the sea swallowed everything.']);
  await talk('…',['Cold water. Darkness. Something to hold on to… a broken plank…','Then nothing at all.']);
  await wait(900);GS.tmin=Math.max(GS.tmin,8*60);await goMap('in:capt',[-1.25,.15],'right');
  const c=GS.M.npcs.find(n=>n.vid==='captain');if(c){c.x=-.05;c.z=.1;c.wander=0;c.dir='left';c.face='left';}hero.dir='right';
  camTo(-.65,.1);appFx('blur(9px) brightness(.45)',0);await wait(300);setBlack(0,2.6);appFx('blur(0px) brightness(1)',5);await wait(1400);
  await talk(N,['…Easy now. Easy. You’re safe.']);
  await talk(N,['Found you at dawn, tangled in driftwood on my beach. Half-drowned and cold as a fish.','Name’s Corwin. Old fisherman. Used to be a captain, a long time ago.']);
  await talk(me(),['Where… where am I?']);
  await talk(N,['Willowmere, on the isle of Varmlands. Not many ships come this way anymore… none, truth be told.','Can’t say how you made it this far. The sea must have wanted you alive.','You’ll want to see Chief Oswin. He looks after everyone on this island. His is the big house at the top of the village.','Follow the road north from the harbor and cross the bridge. Can’t miss it.','And… come by again sometime, if you like. It gets quiet out here.']);
  appFx('',0);if(c){c.wander=.7;c.face=null;}const F=fr('captain');F.p=Math.max(F.p,60);
  QUEST.story=1;end();AudioSys.duck(false);AudioSys.sfx('catch');toast('Main quest: The Silent Harbor (J: Quest Log)');hud();saveGame();}

/* 2 · the first sight of Willowmere, when the hero reaches the village */
export function storyTick(){if(QUEST.story===1&&!QUEST.sawVillage&&GS.M&&GS.M.id==='village'&&!GS.busy&&!cine.on&&!GS.talking){QUEST.sawVillage=1;firstSight();}}
async function firstSight(){begin(.8);camTo(hero.x,hero.z);await wait(700);
  camTo(0,-7);await wait(2800);
  await talk('Willowmere',['Willowmere. Once the busiest harbor town in the western sea.','Ships came every week: traders, pilgrims, adventurers with tall tales to tell.']);
  camTo(-9,-13);await wait(2600);
  await talk('Willowmere',['In those days the Willow Inn was never empty. Now most of its rooms stand cold.','Shutters stay closed. The market is half bare. Hardly anyone comes anymore.']);
  camTo(2,15);await wait(2600);
  await talk('Willowmere',['For years no ship has dared the crossing. Sailors whisper of something vast beneath the waves.','They call it the Kraken. And little by little, Willowmere is fading.']);
  camTo(hero.x,hero.z);await wait(2200);
  await talk(me(),['So this is Willowmere… It’s so quiet.','Empty streets, cold chimneys… This place is dying.','Corwin saved my life. The least I can do is help the people here.','I’ll help this village live again. Whatever it takes.']);
  await talk(me(),['Chief Oswin’s house is the big one at the top of the village. Let’s go.']);
  end();hud();saveGame();}

/* 3 · Chief Oswin takes the hero to the abandoned farm and gives it to them */
export async function chiefScene(){begin(1);
  await talk(O,['So you’re the one the sea gave back to us. Corwin sent word at first light.','Welcome to Willowmere. I am Oswin, chief of this village.','You’ve seen it yourself: closed shutters, empty streets. We were a harbor town once, busy and loud.','Since the Kraken came, no ship reaches Varmlands. We grow what we can, but it is never enough.','Come with me. There is something I want to show you.']);
  end();await goMap('farm',[-23.4,-11.4],'right');begin(1);
  const c=mkChar(charSet(NPCK.elder),-21.9,-11.2,{kind:'elder',name:O,lines:[],wander:0},GS.M.group);c.dir='left';GS.M.npcs.push(c);camTo(-22.6,-11.3);await wait(900);
  await talk(O,['This was the Hartley farm. The old couple passed on years ago, and nobody has worked the land since.']);
  camTo(3,3);await wait(2800);
  await talk(O,['Look at it. Weeds wherever you turn. But the soil here is the best on the whole island.']);
  camTo(-24,-14.5);await wait(2200);
  await talk(O,['The house is yours, and the land with it. Live here. Work it. Make it a home.','Every harvest you bring in is food on a table that has gone without for far too long.','The tools I could find are in the old supply box beside your door. It isn’t much, but it’s a start.']);
  camTo(-22.6,-11.3);await wait(1500);
  await talk(O,['And one more thing. Be good to old Corwin.','He pulled you out of the sea, and he has been alone for far too long. That old sailor carries a story he has never told a soul.','Treat him kindly, and perhaps one day he will tell it to you.','When your first turnips come up, bring me three. The village pantry is nearly bare.']);
  c.wander=0;c.moving=true;c.dir='right';const t0=performance.now();await new Promise(r=>{const step=()=>{const k=(performance.now()-t0)/1000;c.x=-21.9+k*2.2;if(k<2.4)requestAnimationFrame(step);else r();};step();});
  c.m.parent&&c.m.parent.remove(c.m);c.sh.parent&&c.sh.parent.remove(c.sh);GS.M.npcs.splice(GS.M.npcs.indexOf(c),1);
  camTo(hero.x,hero.z);await wait(700);
  await talk(me(),['A farm of my own… Alright. Time to get to work.']);
  QUEST.step=Math.max(QUEST.step,1);QUEST.story=Math.max(QUEST.story||0,2);end();AudioSys.sfx('catch');toast('Open the supply box beside your house');hud();saveGame();}

/* 4 · Corwin, at three hearts: the tale of the Kraken. Only after this does the beast appear in the galleon hold. */
async function krakenTale(n){begin(1.2);camTo(n.x,n.z);
  await talk(N,['…Sit down a while, friend. You’ve been good to an old man. You’ve earned the truth.','I was captain of the Gull’s Wing, the ship by the pier. Twenty years we sailed between Varmlands and the mainland.','Spices, letters, travellers, children coming home. This harbor was the heart of the village.']);
  const sh=GS.M&&GS.M.kshadow;if(sh){camTo(n.x-4,Math.min(n.z+4,(GS.M.cam||[0,0,0,99])[3]));sh.t=0;sh.on=true;}
  AudioSys.sfx('rumble');cine.shake=.18;await wait(900);
  await talk(N,['Then came the storm that never broke. Out of the black water rose arms as thick as towers…','…and an eye as big as the moon. The Kraken.','It took the Sea Maiden right in front of us. Dragged the whole galleon down, crew and all.','We turned back. I never sailed again. Word spread, and no captain alive will cross to Varmlands now.','…The same sea nearly took you too, friend. I don’t think that storm was any storm.']);
  cine.shake=0;if(sh)sh.on=false;camTo(n.x,n.z);
  await talk(N,['The current carried the wreck into the drowned cove beyond the old ruins, east past the gorge.','If the beast still lives… it’s there, in her hold.','I’m too old to fight it. But you… you’ve got that look. If the Kraken falls, the sea opens again. Ships will come. Willowmere will live.']);
  AudioSys.sfx('rumble');await talk('…',['Far beyond the ruins, deep in a drowned hold, something vast opens its eye.']);
  QUEST.story=Math.max(QUEST.story||0,3);if(MAPS.hold&&GS.M!==MAPS.hold)dropMap('hold');
  end();AudioSys.sfx('catch');toast('Main quest updated: hunt the Kraken (J: Quest Log)');hud();saveGame();}

/* talking to Corwin (when no heart present is waiting) */
export function captainAct(n){const h=hearts('captain'),d=GS.day,s=QUEST.story||0;
  if(INV.bosses&&INV.bosses.kraken&&s<5){say(N,['…The sea. Do you hear it? It’s different. Calm.','You did it. You actually did it! The Kraken is gone!','Ha! Forty years I’ve waited to say this: the Gull’s Wing will sail again!','I’ll need a crew, and the old harbor needs mending. But for the first time in years, I have hope.'],()=>{QUEST.story=5;AudioSys.sfx('win');toast('Main quest complete: The Silent Harbor. More to come…');hud();saveGame();});return;}
  const L=s>=5?['Every morning I check the rigging. Soon, friend. Soon she sails.','Gulls are back on the water. They know the sea is safe before we do.','When the first ship comes in, the drinks at Tomas’ inn are on me.']
    :s>=3?['The wreck lies past the Sunken Ruins, east beyond the gorge. Go carefully.','Mind its arms. They come from below, always from below.','Bring a strong team. Lightning bites deep into a creature of the sea.']
    :s<2?['Go on, see the Chief. Big house at the top of the village. North, across the bridge.']
    :h>=2?['You keep coming back. Most folk stopped bothering with old Corwin years ago.','That ship? She’s the Gull’s Wing. Best ship that ever sailed these waters.','Some nights I still hear the bell from the old trade route. Just the wind, I suppose.']
    :['How’s the farm? Hartley’s old place, isn’t it. Good soil, that.','Feeling stronger? You were blue as a mackerel when I found you.','Fish bite best at dawn and dusk out here. Not that anyone asked.'];
  say(N,[L[(d+h)%L.length]]);}

/* the harbor during the tale: a vast shadow passes under the water */
export function updKrakenShadow(Mp,dt){const s=Mp.kshadow;if(!s)return;const m=s.mesh;if(s.on){s.t+=dt;m.visible=true;m.material.opacity=Math.min(.62,s.t*.35);m.position.x=-18+s.t*3.2;m.rotation.y=Math.sin(s.t*.4)*.2;}
  else if(m.visible){m.material.opacity-=dt*.4;if(m.material.opacity<=0)m.visible=false;}}
