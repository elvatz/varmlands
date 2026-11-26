/* Persistent player data: inventory, hero stats, quest progress. */

/* ================= SISTEM LADANG ================= */
export const INV={gold:500,seed:{lobak:12,tomat:6,labu:4},crop:{lobak:3,tomat:3,labu:3},items:{'Healing Potion':2,'Honey Bread':1},water:30,mon:[],partner:-1,tools:{axe:1,hoe:1}};
export const QUEST={step:0,bread:false};
export const HS={name:'Hero',lv:1,exp:0,hp:60,mhp:60,mp:20,mmp:20,atk:10,def:4,spd:6};
export const bonus=()=>({atk:Math.max(0,INV.items['Iron Sword']?12:0,INV.items['Woodcutter’s Axe']?10:0,INV.items['Hunter’s Bow']?9:0),def:(INV.items['Wooden Shield']?6:0)+(INV.items['Iron Helm']?4:0)});
export function gainExp(o,exp,isHero){o.exp+=exp;let up=0;while(o.exp>=20*o.lv){o.exp-=20*o.lv;o.lv++;up++;if(isHero){o.mhp+=8;o.mmp+=3;o.atk+=2;o.def+=1;o.spd+=.5;}else{o.mhp+=6;o.atk+=2;o.def+=1;o.mmp+=1;}o.hp=o.mhp;o.mp=o.mmp;}return up;}

/* ================= QUEST, PENGGILINGAN, WAKTU ================= */
export function give(n,q){INV.items[n]=(INV.items[n]||0)+q;}
