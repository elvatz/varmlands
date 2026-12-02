/* Wild monsters on a map: chasing, time-of-day spawns, rare sparkles, legendaries and bosses (W6).
   A critter may carry: when(hour)->bool (only out at those hours), rar (sparkles if > 0),
   legend (one a day, gone for good once tamed), boss (stands still, E to challenge, never respawns). */
import {GS} from '../core/state.js';
import {monSpr} from '../art/art.js';
import {clampN} from '../core/dom.js';
import {mkCritter,updCritter} from '../core/sprites.js';
import {burst} from '../core/particles.js';
import {MONS} from './battle.js';
import {INV} from './player.js';
import {startBattle,startBoss} from './monsters.js';
import {bagOpen} from '../ui/bag.js';
import {monOpen} from '../ui/monsters.js';
import {hero} from '../core/hero.js';

const MONF={};
const frames=t=>MONF[t]||(MONF[t]=[monSpr(t,0),monSpr(t,1)]);
/* a roaming wild monster around (x,z); extra: {when, legend, chase, base} */
export function spawnWild(Mp,t,x,z,B,extra){const M=MONS[t];
  return mkCritter(Mp,frames(t),1.6,1.6,x,z,[Math.max(B[0],x-5),Math.min(B[1],x+5),Math.max(B[2],z-4),Math.min(B[3],z+4)],
    Object.assign({kind:t,hop:1,faceR:1,home:[x,z],base:.8,chase:1.3+(M.spd||5)*.09,cool:2,rar:M.rar||0,sparkT:0},extra||{}));}
/* a boss: big, still, blocks the way until beaten */
export function spawnBoss(Mp,t,x,z,size){if(INV.bosses[t])return null;size=size||3.2;const c=mkCritter(Mp,frames(t),size,size,x,z,[x,x,z,z],{kind:t,boss:1,faceR:1,sp:0});
  c.coll={cx:x,cz:z,r:size*.4};Mp.coll.push(c.coll);
  Mp.inter.push({x,z,r:size*.9,label:'Challenge '+MONS[t].name+' (boss)',boss:t,act:()=>startBoss(c)});return c;}
const hourNow=()=>(GS.tmin/60)%24;
export function wildMonsters(Mp,dt,T,B){const hr=hourNow();
  for(const c of Mp.critters){
    if(c.boss){if(INV.bosses[c.kind]){if(c.m.visible){c.m.visible=c.sh.visible=false;const i=Mp.inter.findIndex(o=>o.boss===c.kind);if(i>=0)Mp.inter.splice(i,1);}continue;}c.moving=false;updCritter(c,dt);continue;}
    const away=(c.when&&!c.when(hr))||(c.legend&&INV.dex[c.kind]&&INV.dex[c.kind].tamed);
    c.away=!!away;if(away){if(c.m.visible)c.m.visible=c.sh.visible=false;continue;}
    if(c.dead){const back=c.legend?GS.day>c.deadDay:(c.resp-=dt)<=0;if(back){c.dead=false;c.x=c.home[0];c.z=c.home[1];c.m.visible=c.sh.visible=true;c.cool=2;}continue;}
    c.sh.visible=true;
    const d=Math.hypot(hero.x-c.x,hero.z-c.z);if(c.cool>0){c.cool-=dt;c.sp=c.base;c.m.visible=Math.floor(T*10)%2===0;}
    else{c.m.visible=true;if(d<6.5&&!GS.talking&&!GS.fishing){c.tx=clampN(hero.x,B[0],B[1]);c.tz=clampN(hero.z,B[2],B[3]);c.moving=true;c.sp=c.chase;}else c.sp=c.base;
      if(d<1.05&&!GS.busy&&!GS.talking&&!bagOpen&&!monOpen){startBattle(c);return;}}
    if(c.rar&&(c.sparkT-=dt)<=0&&d<24){c.sparkT=c.rar>2?.2:.45;burst('star',c.x+(Math.random()-.5)*.8,.6+Math.random()*1.2,c.z,c.rar>1?3:2);}
    updCritter(c,dt);}}
