/* Interiors table (in:<id>) and the furniture kit `k`. */
import {goBath} from './hotspring.js';
import {G_T,HOLIDAY,RH,holiday,inWin} from '../systems/schedule.js';
import {goMap} from './index.js';
import {chickSpr} from '../systems/livestock.js';
import {rosaTalk} from '../systems/ranch.js';
import {chickenSpr,cowSpr} from '../art/art.js';
import {livestockInterior} from '../systems/livestock.js';
import {festivalNow} from '../systems/seasons.js';
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {K,NPCK,charSet,cv} from '../art/chars.js';
import {RP,woodLogsTex,bushTex,clothTex,cobbleTile,eggSpr,facade,fireTex,haySpr,hayTex,itemIcon,plankTile,rugTex,sackSpr,shelfTex,stoneTile} from '../art/art.js';
import {setLoad,tick} from '../core/dom.js';
import {COL,STD,TX,scene} from '../core/renderer.js';
import {MAT_BRICK,MAT_DARKW,MAT_STONE,MAT_WOOD,add,box,plane} from '../core/geom.js';
import {mkChar,mkCritter,sprites,updCritter} from '../core/sprites.js';
import {barrel,crate,newMap} from './common.js';
import {sleep} from '../systems/time.js';
import {glowPoints} from '../systems/nightfx.js';
import {chiefTalk} from '../systems/quests.js';
import {openMill} from '../systems/mill.js';
import {say} from '../ui/dialog.js';
import {toggleBag} from '../ui/bag.js';
import {hero} from '../core/hero.js';
import {INV,QUEST} from '../systems/player.js';
import {captainAct} from '../systems/story.js';

/* ================= INTERIORS (every building can be entered) ================= */
/* shop hours; on their day off the owners are out (hot spring, forest, graveyard, river) */
const DUTY={bram:[9,18],hilda:[7,17],dorn:[9,18],wendel:[8,17]},AWAY={bram:[10,17],hilda:[9,17],dorn:[10,17],wendel:[8,16]};
const onDuty=v=>!holiday(v)&&inWin(...DUTY[v]);const offDuty=v=>!onDuty(v)&&!(holiday(v)&&inWin(...AWAY[v]));
/* travelling adventurers staying at the inn (no friendship: just stories) */
const TRAVELLERS=[{kind:'swordsman',name:'Kael — Wandering Swordsman',lines:['The Sunken Ruins east of the gorge… the guardians there hit like falling stone. Bring a good blade.','I heard four urns in the ruins must be lit in the right order. East first, they say, then south.','Some fool told me a kraken sleeps in a wrecked galleon past the ruins. I’d pay to see it. From far away.']},
  {kind:'mage',name:'Lyra — Travelling Mage',lines:['Deep under Greywind Pass there’s a lake that glows like the night sky. The fish there are older than this village.','Light fades below the fourth floor of the old mine. Even my spells feel cold down there.','The Moonlit Hollow west of the forest hums with old magic. A golden deer is said to appear at dawn.']},
  {kind:'archer',name:'Fenn — Ranger',lines:['I tracked a monster through Ashenwood for three days. It turned out to be a very large mushroom.','Ever seen the waterfall at Cliffside? Pours right into the gorge. Best view in Ashenwood.','A rope bridge out east was broken for ages. Someone finally paid the guard in oak, I hear.']},
  {kind:'cleric',name:'Bryn — Pilgrim',lines:['I came to see the statue of Aurelia in the square. She is lovelier than the songs say.','The hot spring up past the mountain pass cured my aching knees. Worth every coin.','They say the drowned ship’s hold is full of gold, and something with far too many arms.']}];
/* while the Kraken rules the sea, adventurers are rare: one now and then; after it falls, more of them come */
const travellerToday=i=>INV.bosses&&INV.bosses.kraken?((GS.day*7+i*13)%5)<2:((GS.day*3+i*5)%11)===0;
export const INTS={
  vhome1:{name:'the Willow Inn',title:'Willow Inn',w:16,d:9,wall:'timber',floor:'plank',out:['village',[-9,-15.3]],wins:[-6.2,0,6.2],build:(k,Mp)=>{const W=8,BW=-4.5;
    // bar and kitchen along the back wall, dining room in the middle, a bedroom on each side
    k.shelf(-2.6,'pantry',1.6);k.shelf(2.6,'bread',1.6);k.counter(0,-2.6,3.4,['Honey Bread','Tomato','Honey Bread']);k.icons(['Turnip Stew','Tomato Soup'],-.35,.7,2.05,BW+.35);
    k.npc('man',0,-3.55,{wander:0,face:'down',vid:'tomas',name:'Tomas — Innkeeper',shop:'inn',lines:[],when:()=>inWin(6,24)});
    for(const [x,z] of [[-2.3,.4],[2.3,.4],[0,2.3]]){k.table(x,z,1.6,1,['Honey Bread']);k.stool(x-1.1,z);k.stool(x+1.1,z);}
    k.rug(0,1.3,6.4,4.4,'#7a3a2a');k.lantern(-2.4,-1);k.lantern(2.4,-1);k.lantern(0,1.6);k.barrel(-4,-3.6);k.barrel(4,-3.6);
    for(const s of [-1,1]){k.box(.22,2.8,6.9,MAT_DARKW,s*4.6,1.4,BW+3.45);k.box(.22,2.8,.5,MAT_DARKW,s*4.6,1.4,4.25);k.box(.22,.5,1.2,MAT_DARKW,s*4.6,2.55,3.4,false);}
    k.bed(-7,-3.1,'#c84a4a');k.bed(-5.5,-3.1,'#c84a4a');k.chest(-7.2,0);k.rug(-6.3,-.6,2.6,2,'#5a3a6a');k.lantern(-6.3,-1.4);   // guest room (left)
    k.bed(6.4,-3.1,'#4a6ab0');k.bed(5.1,-3.1,'#e8c060');k.plant(7.4,1.4);k.rug(6.3,-.6,2.6,2,'#3a6a8a');k.lantern(6.3,-1.4);   // family room (right): Marta, Tomas, Pip
    k.npc('woman',6.2,.4,{wander:.8,vid:'marta',name:'Marta',lines:[],when:()=>inWin(20+RH.marta,7)});k.npc('kid',5.4,1.6,{wander:.6,vid:'pip',pet:'mochi',name:'Pip',lines:[],when:()=>inWin(18+RH.pip,8)});
    // travelling adventurers: a different few each day, at breakfast and in the evening
    TRAVELLERS.forEach((t,i)=>{const seat=[[-3.1,1.2],[1.5,-.2],[-.8,3.1],[3.2,1.2]][i];k.npc(t.kind,seat[0],seat[1],{wander:.3,name:t.name,lines:[],act:()=>say(t.name,[t.lines[(GS.day+i)%t.lines.length]]),when:()=>travellerToday(i)&&(inWin(7,10)||inWin(17,24))});});}},
  shop:{name:'the Item Shop',title:'Item Shop',w:10,d:7,wall:'timber',floor:'plank',out:['village',[12.65,-2.7]],build:k=>{k.shelf(-3.5,'potion',2.6);k.shelf(0,'tools',2.4);k.shelf(3.5,'potion',2.6);k.counter(0,-1.1,5.4,['Healing Potion','Lantern','Turnip Seeds','Tomato Seeds','Pumpkin Seeds']);
    k.npc('merchant',0,-2.05,{wander:0,face:'down',vid:'bram',name:'Bram — Item Shop',lines:[],shop:'item',when:()=>onDuty('bram')});k.roomDoor(1,-.4,'shopr','Bram’s room');k.barrel(4.2,1.9);k.barrel(4.25,1);k.crate(-4.2,1.8,.8);k.crate(-4.1,.9,.6);k.sacks([[-3.3,2.3],[3.4,2.4]]);k.rug(0,1.4,4.2,2,'#3a5a8a');k.lantern(-2.6,-.2);k.lantern(2.6,-.2);}},
  bakery:{name:'the Bakery',title:'Bakery',w:9,d:7,wall:'timber',floor:'plank',out:['village',[-14.4,-3.4]],build:k=>{k.oven(2.9);k.shelf(-2.9,'bread',2.6);k.counter(-1.2,-1.1,4.2,['Honey Bread','Honey Bread','Flour','Honey Bread']);
    k.npc('baker',-1.2,-2.05,{wander:0,face:'down',vid:'hilda',name:'Hilda — Bakery',lines:[],shop:'bakery',when:()=>onDuty('hilda')});k.roomDoor(1,-1.3,'bakeryr','Hilda’s room');k.table(3,1.5,1.4,1,['Honey Bread','Flour']);k.sacks([[-3.8,2.2],[-3.1,2.5],[3.9,.2]]);k.barrel(-3.9,1);k.rug(-1,1.4,3.6,1.8,'#a8703a');k.lantern(-1.2,-.2);}},
  smith:{name:'the Blacksmith',title:'Blacksmith',w:10,d:7,wall:'stone',floor:'stone',out:['village',[8.9,-14.6]],build:k=>{k.forge(3.4);k.anvil(1.7,-.1);k.shelf(-3.2,'weapon',3);k.counter(-2,-1.1,4.2,['Iron Sword','Wooden Shield','Iron Helm','Hunter’s Bow']);
    k.npc('smith',-2,-2.05,{wander:0,face:'down',vid:'dorn',name:'Dorn — Blacksmith',lines:[],shop:'weapon',when:()=>onDuty('dorn')});k.roomDoor(1,-.2,'smithr','Dorn’s room');k.barrel(4.2,2);k.crate(-4.2,2,.8);k.crate(3.2,2.3,.6);k.icons(['Iron Sword','Woodcutter’s Axe','Iron Sword'],.2,.9,2.05,-3.35);k.lantern(-2,-.2);}},
  vhome2:{name:'Elsa’s House',w:8,d:6,wall:'timber',floor:'plank',out:['village',[-28,-9.4]],wins:[-.4],build:k=>{k.bed(2.9,-1.4,'#4a6ab0');k.shelf(-2.6,'books',1.8);k.fireplace(.5);k.table(-1.4,1,1.4,1,['Honey Bread']);k.stool(-2.5,1);k.rug(.2,.9,3,2,'#3a6a8a');k.plant(3.4,2.2);k.chest(-3.2,2);k.lantern(1,.4);k.npc('washer',.6,-.6,{wander:.8,vid:'elsa',pet:'jamoo',name:'Elsa',lines:[],when:()=>inWin(17+RH.elsa,7)});}},
  hut:{name:'the Storehouse',title:'Storehouse',w:7,d:6,wall:'timber',floor:'plank',out:['village',[23.7,1]],build:k=>{k.shelf(0,'tools',2.6);k.barrel(-2.6,-1.6);k.barrel(-2.7,-.7);k.barrel(-1.8,-1.7);k.crate(2.5,-1.7,.9);k.crate(2.6,-.8,.7);k.crate(1.6,-1.8,.7);k.sacks([[-2.5,1.6],[-1.8,2],[2.4,1.7],[.4,-1.4]]);k.lantern(0,.2);}},
  chief:{name:'the Chief’s House',title:'Chief’s House',w:12,d:8,wall:'stone',floor:'plank',out:['village',[0,-29]],wins:[-2.2,2.2],build:k=>{k.fireplace(0);k.shelf(-4.3,'books',2.8);k.shelf(4.3,'books',2.8);k.table(-3.6,.2,2,1,['Lantern','Flour']);k.stool(-3.6,1.1);
    k.table(3,1.2,3,1.2,['Honey Bread','Tomato','Pumpkin']);k.stool(1.9,2.2);k.stool(3,2.2);k.stool(4.1,2.2);k.rug(0,.6,5,3,'#8a2a2a');k.chest(5.2,-1.6);k.plant(-5.3,2.9);k.plant(5.3,2.9);k.lantern(-3,-.6);k.lantern(3,-.6);
    k.npc('elder',0,-1.3,{wander:.5,vid:'oswin',pet:'lumoth',when:()=>!festivalNow(),name:'Chief Oswin',lines:['…'],act:()=>chiefTalk()});
    k.npc('guard',-3.6,1.6,{wander:.6,vid:'garrett',pet:'crab',name:'Garrett',lines:[],when:()=>inWin(G_T.home,6)});k.npc('guard',3.2,-.4,{wander:.6,vid:'garrick',pet:'tanduk2',name:'Garrick',lines:[],when:()=>inWin(5+RH.garrick,7)});}},
  home:{name:'your house',title:'Hero’s Home',w:9,d:7,wall:'timber',floor:'plank',out:['farm',[-25,-14.2]],wins:[2.4],build:(k,Mp)=>{k.bed(-3.5,-1.9,'#3a6ad0');k.fireplace(.2);k.shelf(3.3,'pantry',1.7);k.table(.6,1.3,1.6,1,['Turnip','Honey Bread']);k.stool(-.6,1.3);k.rug(.4,1.2,3.6,2.4,'#3f7a4a');k.chest(3.7,1.9);k.plant(-3.9,2.7);k.lantern(-1.4,.4);
    Mp.inter.push({x:-2.5,z:-1.7,r:1.3,label:'Sleep (next day)',act:()=>sleep()});Mp.inter.push({x:3.7,z:2.5,r:1.1,label:'Open chest',act:()=>toggleBag(true)});}},
  barn:{name:'the Barn',title:'Cow Barn',w:12,d:8,wall:'barn',floor:'straw',out:['farm',[-32,5.3]],build:(k,Mp)=>{livestockInterior(k,Mp,'barn');k.shelf(Mp.W/2-1,'tools',1.6);k.lantern(-2.8,0);k.lantern(2.8,0);}},
  coop:{name:'the Chicken Coop',title:'Chicken Coop',w:7,d:6,wall:'timber',floor:'straw',out:['farm',[-10,-16.3]],build:(k,Mp)=>{livestockInterior(k,Mp,'coop');k.sacks([[-Mp.W/2+.8,.6]]);k.lantern(0,.6);}},
  rbarn:{name:'Rosa’s Barn',title:'Rosa’s Barn',w:12,d:8,wall:'barn',floor:'straw',out:['village',[25,-17.1]],build:(k,Mp)=>{for(const x of [-4.2,-1.4,1.4,4.2])k.box(.16,1.2,2.4,MAT_DARKW,x,.6,-2.7);k.box(11,.14,.14,MAT_WOOD,0,1.15,-1.5,false);
    k.hay([[-5,-2.6],[-2.8,-3],[0,-3.1],[2.8,-3],[5.1,2.6,1.1],[-5,2.8]]);k.box(3,.5,.7,MAT_WOOD,0,.25,-.6);k.cans([[3.6,1.2],[4.2,1.5]]);k.lantern(-2.8,0);k.lantern(2.8,0);
    const cf=[cowSpr(0),cowSpr(1)];for(const [x,z,s] of [[-2.8,-2.4,1],[0,-2.5,1],[2.8,-2.4,.62]])mkCritter(Mp,cf,2.1*s,1.5*s,x,z,[x-.5,x+.5,z-.2,z+.2],{sp:.2,kind:'cow'});
    k.npc('rancher',-3.6,1.6,{wander:.8,vid:'rosa',name:'Rosa — Rancher',shop:'rancher',lines:[],hours:[19,7],act:()=>rosaTalk()});}},
  rcoop:{name:'Rosa’s Coop',title:'Rosa’s Coop',w:7,d:6,wall:'timber',floor:'straw',out:['village',[17.5,-18.3]],build:(k,Mp)=>{for(const x of [-2.4,-1.2,0,1.2,2.4])k.nest(x);k.hay([[-2.6,1.8,.8],[2.5,2,.9]]);k.lantern(0,.6);
    const ch=[chickenSpr(0),chickenSpr(1)],ck=[chickSpr(0),chickSpr(1)];for(let i=0;i<4;i++)mkCritter(Mp,ch,.62,.62,-2+i,.6,[-2.8,2.8,-.6,2.2],{sp:1,hop:1,kind:'chick'});for(let i=0;i<3;i++)mkCritter(Mp,ck,.42,.42,-1+i,1.4,[-2.8,2.8,-.6,2.2],{sp:1.2,hop:1,kind:'chick'});}},
  shopr:{name:'Bram’s room',title:'Bram’s Room',w:7,d:5.6,wall:'timber',floor:'plank',out:['in:shop',[4.2,-.4]],noDoorOut:1,build:k=>{k.bed(-2.3,-1,'#3a5a8a');k.shelf(1.6,'books',1.6);k.table(1.4,1,1.2,.9,['Honey Bread']);k.stool(.5,1);k.rug(-.6,.8,2.6,1.6,'#3a5a8a');k.lantern(0,.2);k.chest(2.8,1.6);
    k.npc('merchant',.4,-.2,{wander:.8,vid:'bram',name:'Bram',lines:[],when:()=>offDuty('bram')});}},
  bakeryr:{name:'Hilda’s room',title:'Hilda’s Room',w:7,d:5.6,wall:'timber',floor:'plank',out:['in:bakery',[3.7,-.4]],noDoorOut:1,build:k=>{k.bed(-2.3,-1,'#a8703a');k.shelf(1.6,'books',1.6);k.table(1.4,1,1.2,.9,['Honey Bread']);k.stool(.5,1);k.rug(-.6,.8,2.6,1.6,'#a8703a');k.lantern(0,.2);k.plant(2.8,1.8);
    k.npc('baker',.4,-.2,{wander:.8,vid:'hilda',name:'Hilda',lines:[],when:()=>offDuty('hilda')});}},
  smithr:{name:'Dorn’s room',title:'Dorn’s Room',w:7,d:5.6,wall:'timber',floor:'plank',out:['in:smith',[4.2,-.4]],noDoorOut:1,build:k=>{k.bed(-2.3,-1,'#5a5a6a');k.shelf(1.6,'books',1.6);k.table(1.4,1,1.2,.9,['Honey Bread']);k.stool(.5,1);k.rug(-.6,.8,2.6,1.6,'#5a5a6a');k.lantern(0,.2);k.icons(['Iron Sword'],-1,.9,1.9,-2.4);
    k.npc('smith',.4,-.2,{wander:.8,vid:'dorn',name:'Dorn',lines:[],when:()=>offDuty('dorn')});}},
  carpr:{name:'Wendel’s room',title:'Wendel’s Room',w:7,d:5.6,wall:'timber',floor:'plank',out:['in:carp',[-4.2,-.4]],noDoorOut:1,build:k=>{k.bed(-2.3,-1,'#6a8a4a');k.shelf(1.6,'books',1.6);k.table(1.4,1,1.2,.9,['Honey Bread']);k.stool(.5,1);k.rug(-.6,.8,2.6,1.6,'#6a8a4a');k.lantern(0,.2);k.crate(2.8,1.8,.6);
    k.npc('carpenter',.4,-.2,{wander:.8,vid:'wendel',name:'Wendel',lines:[],when:()=>offDuty('wendel')});}},
  lodge:{name:'the Hot Spring Lodge',title:'Hot Spring Lodge',w:12,d:7,wall:'timber',floor:'plank',out:['hotspring',[0,7.2]],wins:[-4,4],build:(k,Mp)=>{const BW=-3.5;
    k.counter(-3.2,-1.6,3,['Honey Bread','Healing Potion']);k.shelf(-4.4,'books',1.4);k.fireplace(3.8);k.table(3.4,1.2,1.8,1,['Tomato Soup']);k.stool(2.4,1.2);k.stool(4.4,1.2);k.rug(0,1,4,2,'#6a8a5a');k.plant(-5.4,2.6);k.lantern(-2,0);k.lantern(2,0);
    // the changing room door at the back, out to the baths
    k.box(1.4,2.3,.12,COL('#7a5030'),0,1.15,BW+.08,false);k.box(1.7,.2,.14,MAT_DARKW,0,2.35,BW+.08,false);k.box(1.8,.06,.4,COL('#f4f0e6'),1.6,.9,BW+.3);
    Mp.inter.push({x:0,z:BW+1,r:1.3,label:'Change into a towel and go to the baths (30 G)',act:()=>goBath()});
    k.npc('grandma',-3.2,-2.5,{wander:0,face:'down',name:'Grandma Mae',lines:['Towels are by the back door, dear. Thirty gold for the day: come and go as you like.','Bram comes up every Monday. Marta and Elsa on Sundays. Gossip and steam, that’s what they come for.','In winter the snow falls right into the water. Prettiest sight you ever saw.'],when:()=>inWin(7,20)});
    k.npc('grandpa',2.6,1.8,{wander:.6,name:'Grandpa Hal',lines:['Evening, traveller. The baths are closed till morning: even water needs its rest.'],when:()=>inWin(20,7)});k.npc('grandma',3.8,2.2,{wander:.6,name:'Grandma Mae',lines:['Tea? No? Off to bed with you, then. Come back for a soak at sunrise.'],when:()=>inWin(20,7)});}},
  capt:{name:'Corwin’s House',title:'Corwin’s House',w:7,d:5.6,wall:'timber',floor:'plank',out:['harbor',[-10.1,-1.4]],build:k=>{k.bed(-2.4,-1,'#2a3a5e');k.fireplace(1.2);k.table(1.8,1,1.2,.9,['Lantern']);k.stool(.9,1);k.chest(-2.8,1.4);k.barrel(2.9,-1.7);k.lantern(0,.4);
    k.npc('captain',.2,.3,{wander:.7,vid:'captain',name:'Captain Corwin',lines:[],when:()=>!inWin(6,19)||!QUEST.sawVillage||((QUEST.story||0)<2&&GS.tmin<9*60),act(){captainAct(this);}});}},
  gravehut:{name:'the Gravekeeper’s Hut',title:'Gravekeeper’s Hut',w:7,d:5.6,wall:'timber',floor:'plank',out:['village',[24.7,-29.3]],build:k=>{k.bed(-2.4,-1,'#4a4a5a');k.fireplace(1.2);k.table(1.8,1,1.2,.9,['Lantern']);k.stool(.9,1);k.plant(-2.8,1.8);k.lantern(0,.4);
    k.npc('keeper',.2,.2,{wander:.8,name:'Hollis — Gravekeeper',lines:['Evening. The dead sleep sound, and so should you.','Lock your door at night, friend. Old habits.'],when:()=>inWin(19,7)});}},
  carp:{name:'the Carpenter’s Workshop',title:'Carpenter',w:10,d:7,wall:'timber',floor:'plank',out:['village',[-25.3,-28.9]],wins:[2.6],build:k=>{k.shelf(-3.3,'tools',2.4);k.counter(-1.2,-1.1,3.6,['Wood','Wood']);
    k.npc('carpenter',-1.2,-2.05,{wander:0,face:'down',vid:'wendel',name:'Wendel — Carpenter',lines:[],shop:'carpenter',when:()=>onDuty('wendel')});k.roomDoor(-1,-.6,'carpr','Wendel’s room');
    k.table(2.6,-2.3,2.4,1,['Wood','Wood','Wood']);k.box(.9,.9,1.8,STD(TX(woodLogsTex(),1,1)),4.3,.45,.4);k.stool(1.6,1.6);k.stool(2.4,1.6);k.crate(-4.2,2,.8);k.crate(-4.1,1.1,.6);k.barrel(4.2,2.2);k.rug(0,1.5,3,1.6,'#a8703a');k.lantern(-1.2,-.2);k.lantern(2.6,.6);}},
  mill:{name:'the Watermill',title:'Watermill',w:10,d:7,wall:'stone',floor:'plank',out:['farm',[16.9,-13.7]],build:(k,Mp)=>{k.millstone(.4,-.5);k.shelf(-3.4,'tools',2.2);k.sacks([[-4,1.2],[-3.4,1.7],[-4.1,2.3],[3.9,2.2],[3.2,2.5]]);k.barrel(4.2,-1.8);k.barrel(4.25,-.9);k.crate(-4.2,-1.6,.8);k.gear(4.75,1.9,.4);k.lantern(-1.8,.6);k.lantern(2.4,.8);
    Mp.inter.push({x:.4,z:.9,r:1.5,label:'Use the millstone',act:()=>openMill()});}},
};
NPCK.swordsman=NPCK.swordsman||K({H:'#3a2a20',H2:'#24180f',H3:'#5a4030',T:'#5a7ab0',T2:'#3a5488',T3:'#8aa4d0',C:'#b83a3a',C2:'#7a2424',C3:'#d85a5a',P:'#4a4a54',P2:'#34343c'});
NPCK.mage=NPCK.mage||K({H:'#e8e0f0',H2:'#b0a8c0',H3:'#ffffff',T:'#6a3a9a',T2:'#4a2a6e',T3:'#9a6ac8',C:'#3a2a6a',C2:'#241a44',C3:'#5a4a9a',P:'#4a2a5e',P2:'#341e44',IR:'#7a3ab0'});
NPCK.archer=NPCK.archer||K({H:'#a8742a',H2:'#7a5018',H3:'#d09a4a',T:'#3a7a3a',T2:'#285a28',T3:'#5aa05a',C:'#5a4a2a',C2:'#3e321c',C3:'#7a6a44',P:'#5a4a38',P2:'#40342a'});
NPCK.cleric=NPCK.cleric||K({H:'#d8b060',H2:'#a8843a',H3:'#f0d088',T:'#f0ece0',T2:'#c8c0a8',T3:'#ffffff',C:'#c8a040',C2:'#9a7a28',C3:'#e8c060',P:'#d8d0b8',P2:'#b0a890'});
NPCK.keeper=NPCK.keeper||K({S:'#d8b898',S2:'#b89878',H:'#c8c4bc',H2:'#9a968e',H3:'#e8e4dc',T:'#4a4a5a',T2:'#34343e',T3:'#6a6a7a',noCape:1,beard:1,BC:'#c8c4bc',BC2:'#9a968e',P:'#3a3a44',P2:'#2a2a32'});
NPCK.smith=NPCK.smith||K({S:'#e2a878',S2:'#c08050',H:'#2a2228',H2:'#18141a',H3:'#4a404a',T:'#7a5a44',T2:'#5a4030',T3:'#9a7a5a',noCape:1,bald:1,beard:1,BC:'#3a2a20',BC2:'#2a1c14',apron:'#4a3424',P:'#3a3a44',P2:'#2a2a32'});
NPCK.carpenter=NPCK.carpenter||K({S:'#eab48a',S2:'#c68a62',H:'#9a6230',H2:'#6a3e1a',H3:'#c08848',T:'#4a6a3a',T2:'#344c28',T3:'#6a8a52',noCape:1,beard:1,BC:'#9a6230',BC2:'#6a3e1a',apron:'#a8743c',P:'#5a4a38',P2:'#40342a'});
NPCK.captain=NPCK.captain||K({S:'#d8a882',S2:'#b48460',H:'#e4e0d8',H2:'#b4b0a8',H3:'#ffffff',T:'#2a3a5e',T2:'#1c2842',T3:'#465a82',C:'#2a3a5e',C2:'#1c2842',C3:'#465a82',beard:1,BC:'#ece8e0',BC2:'#bcb8b0',P:'#3a3a44',P2:'#2a2a32',BELT:'#6a4a2a'});
NPCK.baker=NPCK.baker||K({H:'#f0e6d0',H2:'#c8bca4',H3:'#ffffff',T:'#e8dcc4',T2:'#c4b498',T3:'#fff6e4',noCape:1,apron:'#ffffff',P:'#6a5a48',P2:'#4e4234',IR:'#5a3a22'});
export async function buildInterior(id){const D=INTS[id],W=D.w,L=D.d,H=3.4;
  const Mp=newMap('in:'+id,{bounds:[-W/2+.42,W/2-.42,-L/2+.5,L/2-.3],cam:[-Math.max(0,W/2-5.2),Math.max(0,W/2-5.2),-L/2+3.4,L/2-1.6],edgeZ:-80,zone:['Indoors',D.title||D.name],indoor:true,lampPos:[],spin:[],fires:[]});
  Mp.gh=()=>0;Mp.waterD=()=>99;GS.M=Mp;GS.ROOT=Mp.group;scene.add(Mp.group);setLoad('Stepping inside…',.5);await tick();
  // lantai & dinding
  const fl=D.floor==='stone'?TX(cobbleTile(),W/2,L/2):D.floor==='straw'?TX(hayTex(),W/1.4,L/1.4):TX(plankTile('#9a6a3e'),W,L);plane(W,L,STD(fl),0,0,0,-Math.PI/2);plane(60,60,new THREE.MeshBasicMaterial({color:0x06060a}),0,-.05,0,-Math.PI/2);
  const wallC=(w,wins)=>D.wall==='barn'?(()=>{const c=cv(w*24,H*24),g=c.getContext('2d'),t=plankTile('#8a3a2a');for(let x=0;x<c.width;x+=24)for(let y=0;y<c.height;y+=24)g.drawImage(t,x,y);const R=RP(g);R(0,c.height-8,c.width,8,'#3a1c14');R(0,0,c.width,5,'#e8e0d0');for(let x=0;x<c.width;x+=72)R(x,0,4,c.height,'#5a2218');return c;})()
    :D.wall==='stone'?facade({w,h:H,stone:1,seed:id.length*7+w,wins:(wins||[]).map(u=>({u:w/2+u,y:1.5,w:.9,h:1.2,noShut:1}))})
    :facade({w,h:H,lower:'logs',lowerH:.9,mid:.95,posts:[0,w/3,2*w/3,w],seed:id.length*5+w,wins:(wins||[]).map(u=>({u:w/2+u,y:1.5,w:1,h:1,noShut:1}))});
  const dk=COL('#2a1a12'),bw=new THREE.Mesh(new THREE.BoxGeometry(W+.6,H,.3),[dk,dk,dk,dk,STD(TX(wallC(W,D.wins))),dk]);bw.position.set(0,H/2,-L/2-.15);add(bw);
  const sideT=TX(wallC(L,[]));for(const s of [1,-1]){const m=new THREE.Mesh(new THREE.BoxGeometry(.3,H,L),[s>0?dk:STD(sideT),s>0?STD(sideT):dk,dk,dk,dk,dk]);m.position.set(s*(W/2+.15),H/2,0);add(m);}
  if(D.noDoor)box(W+.6,.4,.3,dk,0,.2,L/2+.15);else{for(const s of [1,-1])box((W-1.8)/2+.3,.4,.3,dk,s*((W-1.8)/4+.9+.15),.2,L/2+.15);for(const s of [1,-1])box(.22,.7,.3,MAT_DARKW,s*.95,.35,L/2+.15);}
  if(!D.noDoor){const r=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.8),STD(TX(rugTex('#6a5030')),{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));r.rotation.x=-Math.PI/2;r.position.set(0,.02,L/2-.5);add(r,false);}
  const BW=-L/2,solid=(x,z,w,d)=>Mp.coll.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2});
  const k={
    box(w,h,d,mat,x,y,z,col){box(w,h,d,mat,x,y,z);if(col!==false)solid(x,z,w,d);},
    icons(names,x0,dx,y,z){names.forEach((n,i)=>sprites(itemIcon(n),.55,.55,[{x:x0+i*dx,y,z}],{}));},
    bed(x,z,col){box(1.34,.4,2.3,MAT_WOOD,x,.2,z);box(1.22,.2,2.2,COL('#f0ece0'),x,.5,z);box(1.26,.22,1.4,STD(TX(clothTex(col),2,2)),x,.52,z+.42);box(.8,.16,.45,COL('#ffffff'),x,.66,z-.8);box(1.34,1,.12,MAT_DARKW,x,.5,z-1.18);solid(x,z,1.34,2.3);},
    table(x,z,w,d,items){box(w,.1,d,MAT_WOOD,x,.78,z);for(const sx of [-1,1])for(const sz of [-1,1])box(.1,.74,.1,MAT_DARKW,x+sx*(w/2-.1),.37,z+sz*(d/2-.1));solid(x,z,w,d);if(items)k.icons(items,x-(items.length-1)*.3,.6,.83,z);},
    stool(x,z){box(.45,.44,.45,MAT_WOOD,x,.22,z);Mp.coll.push({cx:x,cz:z,r:.28});},
    shelf(x,kind,w){const f=STD(TX(shelfTex(kind,w))),m=new THREE.Mesh(new THREE.BoxGeometry(w,2.25,.42),[MAT_DARKW,MAT_DARKW,MAT_DARKW,MAT_DARKW,f,MAT_DARKW]);m.position.set(x,1.13,BW+.22);add(m);solid(x,BW+.22,w,.42);},
    counter(x,z,w,items){box(w,1,.8,MAT_WOOD,x,.5,z);box(w+.14,.08,.94,COL('#b8844a'),x,1.04,z);box(w,.12,.06,COL('#e9cc7a'),x,.86,z+.41);solid(x,z,w,.8);if(items)k.icons(items,x-(items.length-1)*(w-1)/(2*Math.max(1,items.length-1)),(w-1)/Math.max(1,items.length-1),1.09,z+.12);},
    fire(x,y,z,w){const t=[0,1,2].map(i=>TX(fireTex(i),null,null,{nomip:1})),m=new THREE.Mesh(new THREE.PlaneGeometry(w,w),new THREE.MeshBasicMaterial({map:t[0],transparent:true,alphaTest:.3}));m.position.set(x,y,z);GS.ROOT.add(m);Mp.fires.push({m,t});Mp.lampPos.push([x,y+.2,z+.5]);},
    fireplace(x){box(2,1.7,.7,MAT_STONE,x,.85,BW+.35);box(1.1,.95,.1,COL('#16100e'),x,.5,BW+.71);box(2.3,.14,.86,MAT_DARKW,x,1.76,BW+.4);box(1.2,H-1.8,.5,MAT_STONE,x,1.8+(H-1.8)/2,BW+.25);k.fire(x,.42,BW+.78,.8);solid(x,BW+.35,2,.7);},
    oven(x){box(2,1.7,1.1,MAT_BRICK,x,.85,BW+.55);box(1,.6,.1,COL('#16100e'),x,.75,BW+1.11);box(2.2,.14,1.3,MAT_STONE,x,1.76,BW+.6);box(.8,H-1.8,.6,MAT_BRICK,x,1.8+(H-1.8)/2,BW+.3);k.fire(x,.72,BW+1.18,.6);solid(x,BW+.55,2,1.1);k.icons(['Honey Bread','Honey Bread'],x-.4,.8,1.85,BW+.9);},
    forge(x){box(2,.9,1.3,MAT_STONE,x,.45,BW+.65);box(1.5,.08,.9,new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,.8,.2)}),x,.92,BW+.65);box(2.2,.9,1.5,MAT_BRICK,x,2.6,BW+.75);k.fire(x,1.25,BW+.7,.9);solid(x,BW+.65,2,1.3);},
    anvil(x,z){box(.5,.55,.5,MAT_WOOD,x,.27,z);box(1,.28,.42,COL('#4a4e58'),x,.68,z);const h=new THREE.Mesh(new THREE.ConeGeometry(.16,.5,6),COL('#4a4e58'));h.rotation.z=Math.PI/2;h.position.set(x+.7,.7,z);add(h);Mp.coll.push({cx:x,cz:z,r:.55});},
    rug(x,z,w,d,col){const r=new THREE.Mesh(new THREE.PlaneGeometry(w,d),STD(TX(rugTex(col)),{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));r.rotation.x=-Math.PI/2;r.position.set(x,.02,z);add(r,false);},
    chest(x,z){box(.9,.5,.6,MAT_WOOD,x,.25,z);box(.94,.16,.64,MAT_DARKW,x,.58,z);box(.14,.2,.06,COL('#e9cc7a'),x,.44,z+.32);solid(x,z,.9,.6);},
    plant(x,z){box(.42,.36,.42,COL('#a85a34'),x,.18,z);sprites(bushTex(4),.95,.62,[{x,y:.34,z}],{});Mp.coll.push({cx:x,cz:z,r:.3});},
    barrel(x,z){barrel(Mp,x,z);},crate(x,z,s){crate(Mp,x,0,z,s,(x*7%1)*.4);},
    sacks(list){sprites(sackSpr(),.8,.8,list.map(p=>({x:p[0],z:p[1]})),{cast:1});for(const p of list)Mp.coll.push({cx:p[0],cz:p[1],r:.3});},
    hay(list){sprites(haySpr(),1.7,1.17,list.map(p=>({x:p[0],z:p[1],s:p[2]||1})),{cast:1});for(const p of list)Mp.coll.push({cx:p[0],cz:p[1],r:.5});},
    cans(list){for(const p of list){const c=new THREE.Mesh(new THREE.CylinderGeometry(.2,.24,.6,10),COL('#aab2c0'));c.position.set(p[0],.3,p[1]);add(c);const t=new THREE.Mesh(new THREE.CylinderGeometry(.12,.2,.16,10),COL('#8890a0'));t.position.set(p[0],.68,p[1]);add(t);Mp.coll.push({cx:p[0],cz:p[1],r:.26});}},
    nest(x){box(.9,.45,.7,MAT_WOOD,x,.5,BW+.45);box(.8,.1,.6,STD(TX(hayTex(),1,1)),x,.76,BW+.45);box(.9,.5,.1,MAT_DARKW,x,.25,BW+.45,false);sprites(eggSpr(),.6,.38,[{x,y:.78,z:BW+.55}],{});solid(x,BW+.45,.9,.7);},
    lantern(x,z){box(.05,H-2.5,.05,MAT_DARKW,x,2.5+(H-2.5)/2,z);const m=new THREE.Mesh(new THREE.BoxGeometry(.24,.3,.24),new THREE.MeshBasicMaterial({color:new THREE.Color(2,1.5,.6)}));m.position.set(x,2.36,z);GS.ROOT.add(m);Mp.lampPos.push([x,2.3,z]);},
    millstone(x,z){const st=STD(TX(stoneTile(44),2,.5)),b=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.2,.55,18),st);b.position.set(x,.28,z);add(b);const r=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.36,18),st);r.position.set(x,.74,z);add(r);
      const hd=new THREE.Mesh(new THREE.BoxGeometry(1.6,.1,.12),MAT_DARKW);hd.position.set(.2,.24,0);r.add(hd);Mp.spin.push({o:r,ax:'y',v:.9});for(const s of [1,-1])box(.16,2.4,.16,MAT_DARKW,x+s*1.45,1.2,z);box(3.1,.16,.16,MAT_DARKW,x,2.4,z);
      const hp=new THREE.Mesh(new THREE.ConeGeometry(.55,.8,4),MAT_WOOD);hp.rotation.x=Math.PI;hp.rotation.y=Math.PI/4;hp.position.set(x,1.9,z);add(hp);box(.1,.7,.1,MAT_DARKW,x,1.25,z,false);Mp.coll.push({cx:x,cz:z,r:1.35});},
    gear(x,z,y){const gp=new THREE.Group();gp.position.set(x,1.5+y,z);gp.rotation.y=Math.PI/2;GS.ROOT.add(gp);const rim=new THREE.Mesh(new THREE.TorusGeometry(.9,.1,6,20),MAT_DARKW);gp.add(rim);for(let i=0;i<4;i++){const sp=new THREE.Mesh(new THREE.BoxGeometry(1.8,.1,.1),MAT_WOOD);sp.rotation.z=i*Math.PI/4;gp.add(sp);}Mp.spin.push({o:gp,ax:'x',v:.6});},
    roomDoor(side,z,id,label){const x=side*(W/2-.05);box(.1,2.1,1.1,COL('#5a3a22'),x,1.05,z);box(.12,.2,1.3,MAT_DARKW,x,2.15,z);Mp.inter.push({x:x-side*.9,z,r:1.1,label:'Go to '+label,act:()=>goMap('in:'+id,[0,INTS[id].d/2-1.2],'up')});},
    npc(kind,x,z,o){const c=mkChar(charSet(NPCK[kind]),x,z,Object.assign({kind},o));if(o.face)c.dir=o.face;Mp.npcs.push(c);},
  };
  Mp.k=k;Mp.W=W;Mp.L=L;Mp.wins=D.wins||[];D.build(k,Mp);glowPoints(Mp);
  Mp.anim=(dt,T)=>{if(Mp.tick)Mp.tick(dt,T);for(const c of Mp.critters)updCritter(c,dt);for(const s of Mp.spin)s.o.rotation[s.ax]+=dt*s.v;const f=Math.floor(T*9)%3;for(const q of Mp.fires){if(q.m.material.map!==q.t[f])q.m.material.map=q.t[f];}};
  Mp.exit=()=>!D.noDoor&&hero.z>L/2-.62&&Math.abs(hero.x)<.85&&hero.moving&&hero.dir==='down'?[D.out[0],D.out[1],'down']:null;
  return Mp;}
