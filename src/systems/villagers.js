/* W8 – Villager friendship. Talk once a day and give one gift a day. Every villager has secret
   favourites: nobody tells you, you learn them from how they react (and the Bag remembers what you found out).
   Hearts 0–10 (100 points each) unlock warmer talk and thank-you presents (some teach recipes). */
import {regWalk,walkerAt,walkingNow} from './schedule.js';
import {PROD_PRICE} from './livestock.js';
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {AudioSys} from './audio.js';
import {INV,give} from './player.js';
import {CROPS,FOODN} from './battle.js';
import {FISH} from './fishing.js';
import {ORE_PRICE} from './mining.js';
import {FORAGE} from './forage.js';
import {isMeal,learnRecipe,mealOf} from './cooking.js';
import {SHOPS,closeShop,openShop,registerTab,shopRow} from './shops.js';
import {emoteSpr} from '../art/forage.js';
import {TX,camera} from '../core/renderer.js';
import {hud,toast} from '../ui/hud.js';
import {ask,say} from '../ui/dialog.js';
import {MONS} from './battle.js';
import {petScale} from './monsters.js';
import {monSpr} from '../art/art.js';
import {SHADOW_TEX} from '../core/geom.js';

export const VILL={
  captain:{name:'Captain Corwin',kind:'captain',loves:['Sea Bass','Red Snapper','Grilled Fish','Fine Grilled Fish','Gourmet Grilled Fish'],likes:['Mackerel','River Trout','Silver Carp','Honey Bread','Wild Garlic','Wood'],hates:['Bluebell','Daisy','Moonpetal','Mystery Mush'],
    react:{love:'…Well now. Haven’t had one of these since the old days. Thank you, friend.',like:'Hmph. That’ll do nicely.',neu:'Hm. Thanks, I suppose.',bad:'What am I meant to do with this?',hate:'Flowers? For an old sea dog? Take them away.'},
    rewards:{3:{tale:1},6:{items:{'Healing Potion':3,'Red Snapper':1},line:'Take these. A sailor never leaves port without potions. And that snapper’s from my secret spot.'},9:{gold:1000,line:'My old captain’s purse. Spend it on something that floats.'}}},

  marta:{name:'Marta',kind:'woman',loves:['Bluebell','Fine Tomato Soup','Gourmet Tomato Soup'],likes:['Daisy','Watercress','Tomato Soup','Honey Bread','Wild Mint'],hates:['Red Cap Mushroom','Stone','Mystery Mush'],
    talk:[['This well has the freshest water in all of Ashenwood.','You can buy seeds at the Item Shop, east of the square.','Want a bigger house? Wendel the carpenter lives up on the hill, west of the Chief’s house.'],
      ['Pip keeps coming home with muddy knees. I wonder where he goes.','When the well water is this cold, it means a fine week ahead.','Tomas says you work harder than anyone on that old farm.'],
      ['You know, I set a place for you at our table without thinking last night.','If you ever feel lonely out on the farm, our door is open. Always.']],
    react:{love:'Oh! How did you know? This is exactly what I love!',like:'How thoughtful of you, thank you.',neu:'Thank you, dear.',bad:'Oh… well, I’ll find a use for it.',hate:'Ugh, please, keep that away from me.'},
    rewards:{2:{items:{'Healing Potion':2},line:'Here, take these potions. You’re always out in the wild.'},5:{items:{'Honey Bread':4},line:'I baked extra, take some home.'},8:{gold:500,line:'Tomas and I saved this for you. No arguing!'}}},
  tomas:{name:'Tomas',kind:'man',loves:['Porcini','Harvest Roast','Forest Mushroom Soup'],likes:['Pumpkin','River Trout','Turnip Stew','Wood'],hates:['Daisy','Bluebell','Mystery Mush'],
    talk:[['Welcome to the Willow Inn! Hungry? There’s stew on the fire.','A traveller or two still finds us, now and then. Since the Kraken, no ship dares the crossing.','Used to be every room was full. Now I air them out and hope.'],['I used to hunt mushrooms in the forest as a boy. The shade under the big trees is where the good ones hide.','A man needs a good stew after a long day.'],['You’re family to us now. Don’t forget that.']],
    react:{love:'Now THAT is a proper gift! You’ve got good taste.',like:'Ha, I can use this. Thanks.',neu:'Thanks, friend.',bad:'Hm. Not really my thing.',hate:'Flowers? Give those to Marta, not me.'},
    rewards:{3:{recipe:'Forest Mushroom Soup',line:'Let me teach you my mother’s mushroom soup. Two porcini, a pot, and patience.'},7:{items:{'Iron Ore':4},line:'Found these in the cellar. More use to you than to me.'}}},
  pip:{name:'Pip',kind:'kid',loves:['Wild Berries','Berry Tart','Sweet Turnip Bun'],likes:['Dandelion','Minnow','Glowcap','Honey Bread'],hates:['Turnip','Watercress','Turnip Stew','Wild Garlic'],
    talk:[['Don’t tell mom, I’m going to play on the bridge!','I can run faster than you. Probably.'],['I found a frog by the river this morning! It was THIS big!','Do you think monsters have birthdays?'],['You’re my best friend. Don’t tell the frog.','When I grow up I’m going to tame a dragon. You can ride it too.']],
    react:{love:'WOW! For me?! You’re the best!!',like:'Cool! Thanks!',neu:'Uh… thanks?',bad:'Eww. Why would you give me this?',hate:'Bleh! Mom makes me eat that already!'},
    rewards:{2:{items:{Minnow:2},line:'I caught these with my hands! You can have them.'},6:{items:{'Wild Berries':5},line:'I know a secret berry bush. Here, some of the best ones!'}}},
  elsa:{name:'Elsa',kind:'washer',loves:['Sea Lavender','Daisy','Sea Lavender Tea'],likes:['Wild Mint','Pumpkin Bread','Bluebell','Moonpetal'],hates:['Mud Catfish','Tide Moss','Mystery Mush'],
    talk:[['Lovely weather. The laundry will dry fast today.'],['I put a sprig of something fragrant in the linen chest. It keeps the sheets sweet.','The wind from the east smells of salt and flowers.'],['You always brighten my morning, you know that?']],
    react:{love:'Oh, how lovely! It smells wonderful!',like:'That’s sweet of you, thank you.',neu:'Thank you.',bad:'Hm, it smells a bit…',hate:'Oh no, that will make the whole house smell!'},
    rewards:{3:{items:{'Pumpkin Bread':2},line:'I traded Hilda for these. One for each of us! …Well, both for you.'},7:{gold:300,line:'Please take this. You’ve helped me more than you know.'}}},
  garrick:{name:'Garrick',kind:'guard',loves:['Grilled Fish','Fine Grilled Fish','Gourmet Grilled Fish','Iron Ore'],likes:['Turnip Stew','Mountain Thyme','Copper Ore','Honey Bread'],hates:['Daisy','Bluebell','Moonpetal'],
    talk:[['Hah! Hah! …Oh, an adventurer?','Need a good sword? Visit the Blacksmith over there.'],['Fifty swings before breakfast. Want to join?','A full stomach wins more fights than a sharp blade.'],['If anything ever threatens your farm, you call me. Understood?']],
    react:{love:'Ha! Now that’s fuel for a warrior!',like:'Good stuff. Thanks.',neu:'Hm. Thanks.',bad:'What am I supposed to do with this?',hate:'Flowers? Do I look like a flower person?'},
    rewards:{3:{items:{'Healing Potion':3},line:'Every fighter carries potions. Take these.'},7:{items:{'Copper Ore':6,'Iron Ore':3},line:'Spoils from my patrols. You’ll put them to better use.'}}},
  bram:{name:'Bram',kind:'merchant',loves:['Gold Ore','Lily Koi','Edelweiss'],likes:['Silver Carp','Silver Ore','Ruin Lily','Golden Eel'],hates:['Dandelion','Stone','Mystery Mush'],
    talk:[['Welcome! Care to see my wares?','I buy fish, ore and wild plants too.'],['A rare flower from the high pass fetches a fine price, you know.','Business is good since you came to town.'],['Between us: you’re my favourite customer.']],
    react:{love:'Now this… this is quality! Thank you!',like:'Oh, very nice. Thank you kindly.',neu:'Thank you, thank you.',bad:'Ah. Hm. I can’t sell this.',hate:'Weeds? You’re giving me weeds?'},
    rewards:{3:{items:{Lantern:1,'Healing Potion':2},line:'On the house! A good customer deserves a gift.'},7:{gold:800,line:'Your share of this season’s profits. You earned it.'}}},
  hilda:{name:'Hilda',kind:'baker',loves:['Wild Mint','Pumpkin','Berry Tart'],likes:['Flour','Watercress','Wild Berries','Pumpkin Pie','Edelweiss Honey Cake'],hates:['Mud Catfish','Stone','Red Cap Mushroom'],
    talk:[['Honey bread, fresh from the oven! Bring me flour and I’ll trade you bread.','Bring flour and vegetables too, and I’ll bake special breads that keep you going.'],['A pinch of the right herb turns good bread into great bread.','My oven has been in the family for four generations.'],['I’ve started a new loaf and named it after you. Don’t laugh!']],
    react:{love:'Oh my! This is going straight into tomorrow’s bake!',like:'Lovely, I can use that. Thank you!',neu:'Thank you, dear.',bad:'Hm, not for my kitchen, I’m afraid.',hate:'That doesn’t belong anywhere near a bakery!'},
    rewards:{3:{recipe:'Berry Tart',line:'Let me share a secret: two handfuls of wild berries and flour, baked. My Berry Tart!'},6:{items:{'Honey Bread':6,Flour:2},line:'A little something from the oven, on the house.'}}},
  dorn:{name:'Dorn',kind:'smith',loves:['Diamond','Gold Ore','Iron Ore'],likes:['Copper Ore','Silver Ore','Grilled Fish','Harvest Roast','Wood','Oak Wood'],hates:['Daisy','Bluebell','Sea Lavender','Moonpetal'],
    talk:[['Finest steel in Ashenwood.','Bring me Wood from the trees with a red ribbon, and I’ll forge you better axes and hoes.'],['The deeper you dig, the better the ore. And the angrier the rocks.','Fire and patience. That’s the whole secret of smithing.'],['I’d trust you with my best hammer. That’s not something I say lightly.']],
    react:{love:'Hah! Now THAT is worth a smith’s time!',like:'Useful. Thanks.',neu:'Mm.',bad:'Don’t know what you expect me to do with that.',hate:'Flowers. In a forge. Really.'},
    rewards:{3:{items:{'Copper Ore':5},line:'Spare ore from my last batch. Take it.'},7:{items:{'Silver Ore':4,'Gold Ore':2},line:'I’ve been holding these back for someone worthy.'}}},
  wendel:{name:'Wendel',kind:'carpenter',loves:['Fern Sprout','Pumpkin Pie','Oak Wood'],likes:['Wood','Tomato','Porcini','Mountain Herb Stew'],hates:['Red Cap Mushroom','Tide Moss'],
    talk:[['Hello there! I’m Wendel. I build houses, kitchens and furniture.','Bigger rooms, a kitchen, beds, shelves, rugs… Have a look at what I can build for you.'],['Good timber has a smell, you know. Like rain and honey.','Ferns grow where the forest is happy. That’s where the best trees stand.'],['Whatever you need built, it’s yours at cost. Friends’ rates.']],
    react:{love:'Oh, now that’s a gift a carpenter appreciates!',like:'Thank you, that’s kind.',neu:'Thanks!',bad:'Not my sort of thing, but thanks.',hate:'Mould and rot! Keep it away from my timber!'},
    rewards:{3:{items:{'Oak Wood':10},line:'Offcuts from the workshop. Good oak, too good to burn.'},7:{items:{Wood:30},line:'I had the lads cut extra. For your next project.'}}},
  oswin:{name:'Chief Oswin',kind:'elder',loves:['Edelweiss','Golden Eel Bowl','Mountain Herb Stew'],likes:['Tomato Soup','Mountain Thyme','Turnip','Ice Char'],hates:['Rye Roll','Mystery Mush'],
    react:{love:'My word… I haven’t had this since I was young. Thank you.',like:'Ah, that warms an old man’s heart.',neu:'Thank you, young one.',bad:'Hm. I appreciate the thought.',hate:'Rye rolls… they remind me of the hungry winter. Please, no.'},
    rewards:{3:{recipe:'Mountain Herb Stew',line:'Let me teach you the stew of Greywind Pass: turnip, pumpkin and mountain thyme in the pot.'},7:{gold:1000,line:'The village council voted. This is for all you’ve done.'}}},
  rosa:{name:'Rosa',kind:'rancher',loves:['Golden Milk','Golden Egg','Pumpkin Pie'],likes:['Corn','Milk','Egg','Large Egg','Large Milk','Daisy','Watercress'],hates:['Mystery Mush','Red Cap Mushroom','Stone'],
    react:{love:'Oh my stars, would you look at that! You’re a natural rancher.',like:'Now that’s a fine gift, thank you!',neu:'Thank you kindly.',bad:'Hmm, the cows wouldn’t eat this.',hate:'Not even the pigs back home would touch that!'},
    rewards:{3:{items:{'Chicken Feed':10,Fodder:10},line:'Have some feed on the house. Your animals will thank you.'},7:{items:{'Milk Bucket':1},gold:500,line:'Take this, and my old bucket. You’ve earned the ranch’s trust.'}}},
  garrett:{name:'Garrett',kind:'guard',loves:['Cliff Sage','Fisherman’s Stew','Herb-Crusted Trout'],likes:['Ice Char','Rye Roll','Grilled Fish','Sea Lavender'],hates:['Glowcap','Red Cap Mushroom'],
    react:{love:'For me? Out here on guard duty? You’re a true friend.',like:'Thanks. Gets lonely by the gorge.',neu:'Thank you.',bad:'Er… thanks, I suppose.',hate:'That glows. Food shouldn’t glow.'},
    rewards:{3:{recipe:'Herb-Crusted Trout',line:'Old soldier’s trick: river trout with mountain thyme, fried in a pan. Try it.'},7:{items:{'Healing Potion':4},line:'Supplies from the garrison. Stay safe out there.'}}},
};
/* what people say depends on the time of day (morning 5–11, noon 11–17, evening 17–21, night 21–5) */
const TOD={
  marta:{morning:['Morning! The well water is coldest at dawn. Best for tea.'],noon:['Hot one today. Half the village has been by for water already.'],evening:['Time to help Tomas with the supper crowd at the inn.'],night:['The inn’s still warm if you need a bite before bed.']},
  tomas:{morning:['Breakfast is porridge and honey bread. Sit anywhere!'],noon:['Quiet. It’s always quiet these days.'],evening:['Supper’s on! Stew, soup, grilled fish. Pick your poison.'],night:['Last orders soon. We close at midnight.']},
  pip:{morning:['I’m going to catch a frog before breakfast!'],noon:['Did you see the fish jump by the bridge? It was huge!'],evening:['Mom says I have to be home by six. Six is so early!'],night:['I’m supposed to be asleep… don’t tell!']},
  elsa:{morning:['Early start: the sheets dry best in the morning sun.'],noon:['Nothing beats the smell of clean laundry in the breeze.'],evening:['Time to fold everything before the dew comes.'],night:['Goodness, it’s late. Sleep well!']},
  garrick:{morning:['Morning drills! Fifty swings before breakfast.'],noon:['Hah! Hah! …Oh. Need something?'],evening:['Patrol starts at seven. Bunhorn’s always ready before I am.'],night:['Halt! Oh, it’s you. All quiet tonight. Stay safe.']},
  garrett:{morning:['Another day at the bridge. The gorge is beautiful at sunrise.'],noon:['No trouble today. Just the wind and the waterfall.'],evening:['Nearly time to head home. Father hates it when supper gets cold.'],night:['Evening. I’m off duty. Garrick has the night watch.']},
  bram:{morning:['Fresh stock this morning! Seeds, potions, the lot.'],noon:['Business is brisk. Need anything?'],evening:['Closing soon. Last chance for a bargain!'],night:['Shop’s closed, friend. Come back tomorrow.']},
  hilda:{morning:['The first loaves are just out of the oven. Smell that!'],noon:['Busy, busy! Everyone wants bread at lunchtime.'],evening:['Sweeping the flour off everything again.'],night:['Ovens are cold. I’ll be up before dawn to light them.']},
  dorn:{morning:['Forge is heating up. Give it an hour.'],noon:['Hot work. Hot day. Don’t touch anything.'],evening:['Banking the fire for the night.'],night:['…Hm? I was just resting my eyes.']},
  wendel:{morning:['Morning! Fresh timber smells best at sunrise.'],noon:['Measure twice, cut once. That’s the rule.'],evening:['Sawdust everywhere. Time for a wash.'],night:['Even carpenters need sleep. Goodnight!']},
  oswin:{morning:['Good morning, young one. The village wakes with you.'],noon:['A fine day for honest work.'],evening:['The lamps are lit. Willowmere is at peace.'],night:['Rest well. Tomorrow brings its own tasks.']},
  captain:{morning:['Dawn tide. Best hour for the nets.'],noon:['Sun’s high. The sea’s as empty as ever.'],evening:['Red sky tonight. Sailor’s delight… for all the good it does.'],night:['Can’t sleep. Never could, near the water.']},
  rosa:{morning:['Feeding time! The hens are always first to the trough.'],noon:['Cows like a nap after lunch. Don’t we all.'],evening:['Rounding everyone up for the night.'],night:['Shh, the chicks are sleeping.']}};
export const todKey=()=>{const h=GS.tmin/60%24;return h>=5&&h<11?'morning':h<17?'noon':h<21?'evening':'night';};
export const todLine=vid=>{const T=TOD[vid];if(!T)return null;const L=T[todKey()];return L[(GS.day+vid.length)%L.length];};
export const HEART=100,PTS={love:80,like:40,neu:15,bad:-20,hate:-40};
export const fr=vid=>{INV.friends=INV.friends||{};return INV.friends[vid]||(INV.friends[vid]={p:0,td:0,gd:0,known:{},got:[]});};
export const hearts=vid=>Math.min(10,Math.floor(fr(vid).p/HEART));
export const heartStr=vid=>{const h=hearts(vid);return'♥'.repeat(h)+'♡'.repeat(10-h);};
/* reaction tier of an item for a villager; better dishes bump neutral/like up one step */
export function taste(vid,n){const V=VILL[vid],M=mealOf(n),base=M?M.base:n;let t=V.loves.includes(n)||V.loves.includes(base)?'love':V.likes.includes(n)||V.likes.includes(base)?'like':V.hates.includes(n)||V.hates.includes(base)?'hate':
    base==='Red Cap Mushroom'||base==='Stone'||base==='Mystery Mush'?'bad':M?'like':'neu';
  if(M&&M.stars===3&&t==='like')t='love';else if(M&&M.stars>=2&&t==='neu')t='like';return t;}
export const giftable=n=>CROPS.includes(n)||!!(FORAGE[n]||FISH[n]||ORE_PRICE[n]||isMeal(n))||!!PROD_PRICE[n]||['Honey Bread','Flour','Wood','Oak Wood','Healing Potion'].includes(n);
const TNAME={love:'Loves',like:'Likes',neu:'Neutral',bad:'Dislikes',hate:'Hates'};
export {TNAME};

/* --- talking to a villager: E opens a small menu --- */
let cur=null;
export function villagerMenu(n){const vid=n.vid,V=VILL[vid],F=fr(vid),h=hearts(vid),hr=GS.tmin/60;cur=n;
  const greet=h>=6?['There you are! I was hoping you’d stop by.','My favourite person! What’s new?']:h>=3?['Oh, hello again!','Good to see you, friend.']:['Hello.','Oh, it’s you.'];
  const tod=hr<11?'Good morning! ':hr<17?'':hr<20?'Good evening. ':'It’s getting late… ';
  const opts=[];if(n.shop)opts.push([SHOPS[n.shop].title,()=>openShop(n.shop)]);opts.push([n.act?'Talk':'Chat',()=>chat(n)]);opts.push(['Give a gift',()=>giftMenu(n)]);opts.push(['Bye',null]);
  ask(V.name+'  '+heartStr(vid),todLine(vid)||tod+greet[(GS.day+vid.length)%greet.length],opts);}
function chat(n){const vid=n.vid,V=VILL[vid],F=fr(vid);let first=F.td!==GS.day;if(first){F.td=GS.day;addPts(n,10,false);}
  if(n.act&&!(n.vid==='garrett'&&n.walk)){if(!reward(n))n.act();return;}if(!V.talk){say(V.name,[todLine(vid)||'…'],()=>reward(n));return;}const h=hearts(vid),tier=h>=6&&V.talk[2]?2:h>=3&&V.talk[1]?1:0,L=V.talk[tier];
  const lines=tier===0?L.slice():[L[(GS.day+vid.length)%L.length]];if(tier>0&&L!==V.talk[0])lines.push(V.talk[0][(GS.day)%V.talk[0].length]);
  say(V.name,lines,()=>reward(n));}
function giftMenu(n){const vid=n.vid,F=fr(vid),V=VILL[vid];if(F.gd===GS.day){say(V.name,['You already gave me something today. Thank you, really!']);return;}
  cur=n;SHOPS.gift.title='Gift for '+V.name;openShop('gift');}
function giftRows(list){const n=cur;if(!n)return;const vid=n.vid,F=fr(vid),items=[];for(const k of CROPS)if(INV.crop[k]>0)items.push([k,FOODN[k],INV.crop[k]]);
  for(const [k,q] of Object.entries(INV.items))if(q>0&&giftable(k))items.push([k,k,q]);
  if(!items.length){shopRow(list,{title:'Nothing to give',desc:'Crops, fish, ore, meals and wild plants make good gifts.'});return;}
  for(const [k,nm,q] of items){const kn=F.known[nm];shopRow(list,{title:nm+' ×'+q,desc:kn?VILL[vid].name+' '+TNAME[kn].toLowerCase()+' this':'',tag:kn?{love:'♥♥',like:'♥',neu:'·',bad:'✕',hate:'✕✕'}[kn]:'?',btn:'Give',enabled:true,onClick:()=>giveGift(n,k,nm)});}}
function giveGift(n,key,nm){closeShop();const vid=n.vid,V=VILL[vid],F=fr(vid);if(F.gd===GS.day)return;
  if(CROPS.includes(key))INV.crop[key]--;else INV.items[key]--;F.gd=GS.day;const t=taste(vid,nm);F.known[nm]=t;
  addPts(n,PTS[t],true,t);AudioSys.sfx(t==='love'?'catch':t==='like'?'coin':t==='neu'?'ui':'deny');hud();
  say(V.name,[V.react[t]],()=>reward(n));}
function addPts(n,d,show,kind){const F=fr(n.vid),h0=hearts(n.vid);F.p=Math.max(0,Math.min(10*HEART,F.p+d));const h1=hearts(n.vid);
  if(show)pop(n,kind);if(h1>h0)setTimeout(()=>toast(VILL[n.vid].name+' ♥ '+h1+'/10'),400);}
/* thank-you presents at heart levels, handed over the next time you finish talking */
let taleHook=null;export const setTaleHook=f=>{taleHook=f;};
function reward(n){const vid=n.vid,V=VILL[vid],F=fr(vid),h=hearts(vid);const lv=Object.keys(V.rewards||{}).map(Number).find(l=>l<=h&&!F.got.includes(l));if(lv==null)return false;
  const R=V.rewards[lv];F.got.push(lv);if(R.tale){if(taleHook)setTimeout(()=>taleHook(n),60);return true;}const got=[];if(R.items)for(const [k,q] of Object.entries(R.items)){give(k,q);got.push(k+' ×'+q);}if(R.gold){INV.gold+=R.gold;got.push(R.gold+' G');}
  if(R.recipe){learnRecipe(R.recipe);got.push('Recipe: '+R.recipe);}
  setTimeout(()=>say(V.name,[R.line],()=>{toast('Received: '+got.join(', '));AudioSys.sfx('catch');hud();}),60);return true;}

/* --- schedules: villagers with `hours:[from,to]` are only around in those hours --- */
export function npcHere(n){if(n.atFest)return true;if(n.walk){if(!n.walk.vid&&n.vid)regWalk(n.vid,n.walk);if(n.when&&!n.when())return false;return !!walkerAt(n.walk);}
  if(n.vid&&walkingNow(n.vid))return false;if(n.when&&!n.when())return false;if(!n.hours)return true;const h=GS.tmin/60%24,[a,b]=n.hours;return a<b?h>=a&&h<b:h>=a||h<b;}

/* --- emote bubbles above a villager --- */
const POPS=[];const TEX={};
function pop(n,kind){const k=kind==='love'?'love':kind==='like'?'like':kind==='neu'?'neu':'bad';const tx=TEX[k]||(TEX[k]=TX(emoteSpr(k),null,null,{nomip:1}));
  const m=new THREE.Mesh(new THREE.PlaneGeometry(.5,.5),new THREE.MeshBasicMaterial({map:tx,transparent:true,depthTest:false}));m.renderOrder=20;GS.ROOT.add(m);POPS.push({m,n,t:0});}
/* --- villager pets: an NPC with `pet:'<monster type>'` gets a companion that trots after them --- */
const PETF={};const petFrames=t=>PETF[t]||(PETF[t]=[monSpr(t,0),monSpr(t,1)].map(c=>TX(c,null,null,{nomip:1})));
function mkPet(n){const s=1.3*petScale(n.pet),geo=new THREE.PlaneGeometry(s,s);geo.translate(0,s/2,0);const tex=petFrames(n.pet),mat=new THREE.MeshLambertMaterial({map:tex[0],alphaTest:.5,side:THREE.DoubleSide});
  const m=new THREE.Mesh(geo,mat);m.castShadow=true;m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:tex[0],alphaTest:.5,side:THREE.DoubleSide});
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(s*.8,s*.36),new THREE.MeshBasicMaterial({map:SHADOW_TEX,transparent:true,depthWrite:false,opacity:.5}));sh.rotation.x=-Math.PI/2;GS.M.group.add(m);GS.M.group.add(sh);
  return{m,sh,mat,tex,x:n.x+.8,z:n.z+.3,t:Math.random()*5,face:1,moving:false,idleT:1};}
function updPets(dt){for(const n of GS.M.npcs){if(!n.pet)continue;const P=n.petObj||(n.petObj=mkPet(n)),here=npcHere(n);P.m.visible=P.sh.visible=here;if(!here)continue;P.t+=dt;
    // stay a step behind the owner; idle pets wander a little around them
    // beside and a little behind, never straight behind the owner (the sprite would hide it)
    const back={down:[.8,-.6],up:[.8,.6],left:[1,.2],right:[-1,.2]}[n.dir]||[1,.3];if(!n.moving&&(P.idleT-=dt)<0){P.idleT=2+Math.random()*3;const sd=Math.random()<.5?-1:1;P.ox=sd*(1+Math.random()*.4);P.oz=.15+Math.random()*.45;}
    const tx=n.x+(n.moving?back[0]:(P.ox||1)),tz=n.z+(n.moving?back[1]:(P.oz||.3)),dx=tx-P.x,dz=tz-P.z,d=Math.hypot(dx,dz);P.moving=d>.12;
    if(P.moving){const sp=Math.min(d,(d>2?4.5:n.moving?(n.speed||1.4)*1.15:1.2)*dt);P.x+=dx/d*sp;P.z+=dz/d*sp;if(Math.abs(dx)>.03)P.face=dx>0?-1:1;}
    const f=P.moving?Math.floor(P.t*8)%2:Math.floor(P.t*1.6)%2,tx2=P.tex[f];if(P.mat.map!==tx2){P.mat.map=tx2;P.m.customDepthMaterial.map=tx2;}
    const y=GS.M.gh(P.x,P.z),hop=P.moving?Math.abs(Math.sin(P.t*12))*.08:0;P.m.position.set(P.x,y+hop,P.z);P.m.quaternion.copy(camera.quaternion);P.m.scale.x=P.face;P.sh.position.set(P.x,y+.03,P.z);}}
export function updVillagers(dt){if(GS.M)updPets(dt);for(let i=POPS.length-1;i>=0;i--){const p=POPS[i];p.t+=dt;p.m.position.set(p.n.x,p.n.y+2+p.t*.5,p.n.z);p.m.quaternion.copy(camera.quaternion);p.m.material.opacity=Math.min(1,2.2-p.t);
    if(p.t>2.2){p.m.parent&&p.m.parent.remove(p.m);p.m.geometry.dispose();p.m.material.dispose();POPS.splice(i,1);}}}
export function initVillagers(){SHOPS.gift={title:'Give a gift',tabs:['gift']};registerTab('gift','Your bag',giftRows);}
