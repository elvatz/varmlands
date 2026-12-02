/* Persistent player data: inventory, hero stats, quest progress. */
import {GS} from '../core/state.js';

/* ================= SISTEM LADANG ================= */
export const INV={gold:500,seed:{lobak:12,tomat:6,labu:4,straw:0,kubis:4,jagung:0,melon:0,terong:0,ubi:0,bayam:0,rumput:0},crop:{lobak:3,tomat:3,labu:3,straw:0,kubis:0,jagung:0,melon:0,terong:0,ubi:0,bayam:0,rumput:0},items:{'Healing Potion':2,'Honey Bread':1},water:30,mon:[],partner:-1,tools:{axe:1,hoe:1,pick:0},
  mine:{deep:0,lifts:[]},fishLog:{},
  dex:{},bosses:{},expLog:[],   // W7: expedition reports (newest first)
    // W6: bestiary {type:{seen,tamed}}, defeated bosses {type:true}
  // W3: house level + building work ordered for tonight, furniture in storage, placed furniture, meal buff
  house:{lv:1,build:0,kitchen:false,kitchenBuild:false},furn:{},decor:defaultDecor(),buff:null};
export function defaultDecor(){return[{id:'rugG',map:'in:home',x:.4,z:1.2},{id:'table',map:'in:home',x:.6,z:1.3},{id:'stool',map:'in:home',x:-.6,z:1.3},{id:'plant',map:'in:home',x:-3.9,z:2.7},{id:'lantern',map:'in:home',x:-1.4,z:.4},{id:'pantry',map:'in:home',x:3.3,z:0}];}
/* the active meal buff, or null once it has run out (buffs last 8 in-game hours) */
export function buffActive(){const b=INV.buff;return b&&b.until>GS.day*1440+GS.tmin?b:null;}
export const QUEST={step:0,bread:false};
export const HS={name:'Hero',lv:1,exp:0,hp:60,mhp:60,mp:20,mmp:20,atk:10,def:4,spd:6};
export const bonus=()=>{const b=buffActive()||{};return{atk:Math.max(0,INV.items['Iron Sword']?12:0,INV.items['Woodcutter’s Axe']?10:0,INV.items['Hunter’s Bow']?9:0,INV.items['Tusk Spear']?16:0,INV.items['Wyrmscale Blade']?26:0,INV.items['Tidebreaker Trident']?34:0)+(b.atk||0),def:(INV.items['Wooden Shield']?6:0)+(INV.items['Iron Helm']?4:0)+(INV.items['Golem Plate']?12:0)+(b.def||0)};};
export function gainExp(o,exp,isHero){o.exp+=exp;let up=0;while(o.exp>=20*o.lv){o.exp-=20*o.lv;o.lv++;up++;if(isHero){o.mhp+=8;o.mmp+=3;o.atk+=2;o.def+=1;o.spd+=.5;}else{o.mhp+=6;o.atk+=2;o.def+=1;o.mmp+=1;}o.hp=o.mhp;o.mp=o.mmp;}return up;}

/* ================= QUEST, PENGGILINGAN, WAKTU ================= */
export function give(n,q){INV.items[n]=(INV.items[n]||0)+q;}
