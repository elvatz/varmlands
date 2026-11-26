/* Chief Oswin quest line. */
import {AudioSys} from './audio.js';
import {INV,QUEST,give} from './player.js';
import {hud,toast} from '../ui/hud.js';
import {say} from '../ui/dialog.js';

export function questText(){return['Meet Chief Oswin in the big house at the top of the village.','Bring 3 Turnips to Chief Oswin. ('+Math.min(3,INV.crop.lobak)+'/3)',
  INV.items['Wheat Sack']?'Grind the wheat sack at the Watermill (Home & Farm map).':INV.items['Flour']?'Trade the flour for bread at Hilda’s Bakery.':QUEST.bread?'Tell Chief Oswin the bread is done.':'Grind wheat, then trade the flour for bread at the Bakery.',
  'Bring 2 Tomatoes to Chief Oswin. ('+Math.min(2,INV.crop.tomat)+'/2)','Tame one monster in Ashenwood Forest, then see the Chief. ('+Math.min(1,INV.mon.length)+'/1)','Done! The Chief will still trade 3 Turnips for 1 Wheat Sack.'][QUEST.step];}
export function chiefTalk(){const N='Chief Oswin',q=QUEST,done=()=>{AudioSys.sfx('catch');hud();};
  if(q.step===0)say(N,['Welcome to Willowmere, young one. I am Oswin, chief of this village.','The village pantry is running low. Could you bring me 3 Turnips from your field?','In return I’ll give you a sack of wheat. You can grind it into flour at the mill near your home.'],()=>{q.step=1;done();});
  else if(q.step===1){if(INV.crop.lobak>=3)say(N,['My, what fresh turnips! Thank you.','Here is a sack of wheat. Grind it at the Watermill, then take the flour to Hilda at the Bakery and trade it for bread.','And don’t forget to eat. A hungry traveler cannot run!'],()=>{INV.crop.lobak-=3;give('Wheat Sack',1);q.step=2;toast('Received: Wheat Sack ×1');done();});
    else say(N,['I’m still waiting for 3 Turnips. Plant, water, then sleep so they grow.']);}
  else if(q.step===2){if(q.bread)say(N,['So you’ve tasted Hilda’s bread? Splendid!','Here is a little something for your hard work.','When you can, bring me 2 Tomatoes. I’d like to make soup.'],()=>{INV.gold+=100;q.step=3;toast('Received: 100 G');done();});
    else say(N,['Grind your wheat at the mill near your home, then trade the flour for bread at Hilda’s Bakery.']);}
  else if(q.step===3){if(INV.crop.tomat>=2)say(N,['Ripe red tomatoes! Tonight’s soup will be delicious.','Please accept 150 G and two sacks of wheat.','One more thing: in Ashenwood Forest there are monsters you can tame with their favorite food. Try to befriend one.'],()=>{INV.crop.tomat-=2;INV.gold+=150;give('Wheat Sack',2);q.step=4;toast('Received: 150 G and Wheat Sack ×2');done();});
    else say(N,['I’m waiting on 2 Tomatoes for my soup.']);}
  else if(q.step===4){if(INV.mon.length)say(N,['Oh! You’ve made a monster friend. Wonderful.','They are handy on the farm too. Open the Monster window and give them a job.','Here are some pumpkin seeds and supplies.'],()=>{INV.seed.labu+=5;INV.gold+=100;give('Wheat Sack',1);q.step=5;toast('Received: Pumpkin Seeds ×5, 100 G, Wheat Sack ×1');done();});
    else say(N,['Throw a monster its favorite food in battle: Mochi loves Turnips, Jamoo loves Tomatoes, Bunhorn loves Pumpkins.']);}
  else{if(INV.crop.lobak>=3)say(N,['More turnips? Of course, here is a sack of wheat.'],()=>{INV.crop.lobak-=3;give('Wheat Sack',1);toast('Received: Wheat Sack ×1');done();});else say(N,['This village is lucky to have you. Bring 3 Turnips anytime and I’ll trade a sack of wheat.']);}}
