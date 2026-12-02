/* W9 – Rosa the rancher: intro quest (talk → build a coop → buy a chick → learn to feed it) and her talk. */
import {GS} from '../core/state.js';
import {INV,give} from './player.js';
import {AudioSys} from './audio.js';
import {ANIMALS,RANCH} from './livestock.js';
import {hud,toast} from '../ui/hud.js';
import {say} from '../ui/dialog.js';
import {openShop} from './shops.js';

const N='Rosa — Rancher';
export function rosaTalk(){const q=INV.ranchQ||0,R=RANCH(),hasChick=ANIMALS().some(a=>a.kind==='chicken');
  if(!q){say(N,['Well hello! I’m Rosa. I raise the cows and chickens down here by the river.','Fancy some animals of your own? You’ll need somewhere to keep them first.','Ask Wendel the carpenter for a Chicken Coop. Once it’s up, come back and I’ll sell you your first chick.'],()=>{INV.ranchQ=1;hud();});return;}
  if(q===1){if(hasChick){say(N,['There’s your first chick! Now listen closely, this part matters:','Put Chicken Feed in the trough inside your coop every day. A chick eats half a portion, a hen a whole one.','Only fed days count: after 4 of them your chick grows into a hen, and a fed hen lays an egg the next morning.','Pet your animals every day too. Happy animals lay large eggs, and the happiest ones lay golden eggs!','Here, some feed to get you started.'],
      ()=>{INV.ranchQ=3;give('Chicken Feed',6);AudioSys.sfx('catch');toast('Received: Chicken Feed ×6');hud();});return;}
    if(R.coop.lv){say(N,['Your coop is ready! Now you need a chick to live in it.'],()=>openShop('rancher'));return;}
    say(N,[R.coop.build?'Wendel’s building your coop tonight? Splendid, come back tomorrow.':'No coop yet? Wendel the carpenter, up on the north-west hill, builds them overnight.']);return;}
  const L=['Cows love fresh grass. Plant Grass Seeds, cut them with a sickle, and you’ve got Fodder for free.','Corn ground at the mill makes good chicken feed: one corn, two portions.','A calf needs 7 fed days to grow into a cow. Patience pays: cow’s milk sells well.','An unfed animal won’t produce, and it gets sad. It never starves, mind you. I’d never allow that.'];
  say(N,[L[(GS.day)%L.length]]);}
