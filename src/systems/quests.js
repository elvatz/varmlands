/* Chief Oswin quest line. */
import {ranchQuestText} from './livestock.js';
import {GS} from '../core/state.js';
import {AudioSys} from './audio.js';
import {INV,QUEST,give} from './player.js';
import {hud,toast} from '../ui/hud.js';
import {say} from '../ui/dialog.js';
import {FISH} from './fishing.js';
import {MAPS} from '../maps/common.js';
import {openGate} from '../maps/village.js';
import {refreshToolIcons} from './farming.js';
import {hearts} from './villagers.js';
import {chiefScene} from './story.js';

/* Main quest “The Silent Harbor” (systems/story.js) + side quests. The HUD shows the main objective; J opens the Quest Log. */
export function mainQuest(){const s=QUEST.story||0,k=!!(INV.bosses&&INV.bosses.kraken),h=hearts('captain');let obj;
  if(s<=1)obj='Corwin asked you to see Chief Oswin. Follow the road north from the harbor, cross the bridge, and climb to the big house at the top of the village.';
  else if(s===2)obj=INV.kit===false?'Open the supply box beside your new house on the farm.':'Make a life on the farm, and be good to old Corwin at the harbor. (Corwin ♥ '+Math.min(3,h)+'/3)';
  else if(!k)obj=!QUEST.bridgeSeen&&!QUEST.bridge?'Corwin’s tale: the Kraken lurks in a wreck beyond the Sunken Ruins. Take the south road east to Cliffside Crossing.':bridgeText()||'Find the Kraken in the hold of the Drowned Galleon.';
  else if(s<5)obj='The Kraken is slain! Tell Captain Corwin at the Old Harbor.';
  else obj='The sea is free again. Captain Corwin is looking for a crew… (to be continued)';
  const steps=[['Washed ashore, saved by Corwin',s>=1],['Meet Chief Oswin',s>=2],['Earn old Corwin’s trust',s>=3],['Slay the Kraken',k],['Bring Corwin the news',s>=5]];
  return{title:'The Silent Harbor',desc:'Willowmere is fading. Since the Kraken came, no ship reaches Varmlands.',obj,steps:steps.filter((x,i)=>x[1]||i===steps.findIndex(y=>!y[1]))};}
export function sideQuests(){const L=[],st=QUEST.step;
  if(st>=1&&st<6)L.push({title:'Chief Oswin’s Errands',text:questBase()});if(st===6)L.push({title:'The Old Mine',text:questBase()});
  const r=ranchQuestText();if(r)L.push({title:'Rosa’s Ranch',text:r});
  if((QUEST.story||0)<3){const b=bridgeText();if(b)L.push({title:'The Broken Bridge',text:b});}
  return L;}
export function questText(){const n=sideQuests().length;return mainQuest().obj+(n?'  ·  +'+n+' side quest'+(n>1?'s':'')+' (J)':'');}
function bridgeText(){if(QUEST.bridgeSeen&&!QUEST.bridge)return'Bridge: bring 100 Oak Wood to Garrett at Cliffside Crossing. ('+Math.min(100,INV.items['Oak Wood']||0)+'/100)';
  if(QUEST.bridge&&GS.day-QUEST.bridge.day<10)return'The bridge will be ready in '+(10-(GS.day-QUEST.bridge.day))+' days.';
  if(QUEST.bridge&&!QUEST.seal)return'Explore the Sunken Ruins, east of the bridge. Look for a way down.';
  if(QUEST.seal&&!INV.bosses.kraken)return'Through the ruins’ portal lies the Drowned Galleon. Find the Kraken in the hold.';return'';}
function questBase(){return['Meet Chief Oswin in the big house at the top of the village.','Bring 3 Turnips to Chief Oswin. ('+Math.min(3,INV.crop.lobak)+'/3)',
  INV.items['Wheat Sack']?'Grind the wheat sack at the Watermill (Home & Farm map).':INV.items['Flour']?'Trade the flour for bread at Hilda’s Bakery.':QUEST.bread?'Tell Chief Oswin the bread is done.':'Grind wheat, then trade the flour for bread at the Bakery.',
  'Bring 2 Tomatoes to Chief Oswin. ('+Math.min(2,INV.crop.tomat)+'/2)','Tame one monster in Ashenwood Forest, then see the Chief. ('+Math.min(1,INV.mon.length)+'/1)','Bring Chief Oswin a fish and 10 Wood to rebuild the mountain-pass gate. ('+(anyFish()?1:0)+'/1 fish, '+Math.min(10,INV.items.Wood||0)+'/10 Wood)',
  'The pass is open: explore the Old Mine in Greywind Pass, north of the Chief’s house. (Deepest floor: '+INV.mine.deep+'/12)'][QUEST.step];}
/* cheapest fish in the bag, or null */
function anyFish(){return Object.keys(FISH).filter(n=>INV.items[n]>0).sort((a,b)=>FISH[a].price-FISH[b].price)[0]||null;}
export function chiefTalk(){const N='Chief Oswin',q=QUEST,done=()=>{AudioSys.sfx('catch');hud();};
  if(q.step===0){chiefScene();return;}
  else if(q.step===1){if(INV.crop.lobak>=3)say(N,['My, what fresh turnips! Thank you.','Here is a sack of wheat. Grind it at the Watermill, then take the flour to Hilda at the Bakery and trade it for bread.','And don’t forget to eat. A hungry traveler cannot run!'],()=>{INV.crop.lobak-=3;give('Wheat Sack',1);q.step=2;toast('Received: Wheat Sack ×1');done();});
    else say(N,['I’m still waiting for 3 Turnips. Plant, water, then sleep so they grow.']);}
  else if(q.step===2){if(q.bread)say(N,['So you’ve tasted Hilda’s bread? Splendid!','Here is a little something for your hard work.','When you can, bring me 2 Tomatoes. I’d like to make soup.'],()=>{INV.gold+=100;q.step=3;toast('Received: 100 G');done();});
    else say(N,['Grind your wheat at the mill near your home, then trade the flour for bread at Hilda’s Bakery.']);}
  else if(q.step===3){if(INV.crop.tomat>=2)say(N,['Ripe red tomatoes! Tonight’s soup will be delicious.','Please accept 150 G and two sacks of wheat.','One more thing: in Ashenwood Forest there are monsters you can tame with their favorite food. Try to befriend one.'],()=>{INV.crop.tomat-=2;INV.gold+=150;give('Wheat Sack',2);q.step=4;toast('Received: 150 G and Wheat Sack ×2');done();});
    else say(N,['I’m waiting on 2 Tomatoes for my soup.']);}
  else if(q.step===4){if(INV.mon.length)say(N,['Oh! You’ve made a monster friend. Wonderful.','They are handy on the farm too. Open the Monster window and give them a job.','Here are some pumpkin seeds and supplies.','Come and see me again soon. I have one more task for you.'],()=>{INV.seed.labu+=5;INV.gold+=100;give('Wheat Sack',1);q.step=5;toast('Received: Pumpkin Seeds ×5, 100 G, Wheat Sack ×1');done();});
    else say(N,['Throw a monster its favorite food in battle: Mochi loves Turnips, Jamoo loves Tomatoes, Bunhorn loves Pumpkins.']);}
  else if(q.step===5){const fish=anyFish();
    if(fish&&(INV.items.Wood||0)>=10)say(N,['A fine catch, and good timber!','My builders will repair the pass gate right away. Take my old pickaxe too: the Old Mine lies beyond the pass, in Greywind Pass.','Mind the dark below the fourth floor. A Lantern from Bram’s shop will serve you well.'],
      ()=>{INV.items[fish]--;INV.items.Wood-=10;q.pass=true;q.step=6;INV.tools.pick=Math.max(1,INV.tools.pick||0);INV.gold+=200;if(MAPS.village)openGate(MAPS.village);refreshToolIcons();toast('The mountain pass is open! Received: Stone Pickaxe, 200 G');done();});
    else say(N,['North of my house, a rockslide wrecked the gate to the mountain pass.','Bring me 10 Wood to rebuild it, and a fish, so I know you can feed yourself in the wild.','Bram at the Item Shop sells fishing rods.']);}
  else{if(INV.crop.lobak>=3)say(N,['More turnips? Of course, here is a sack of wheat.'],()=>{INV.crop.lobak-=3;give('Wheat Sack',1);toast('Received: Wheat Sack ×1');done();});else say(N,['This village is lucky to have you. Bring 3 Turnips anytime and I’ll trade a sack of wheat.']);}}
