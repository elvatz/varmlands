/* Marked trees (red ribbon on the trunk): chop them with a good enough axe for Wood.
   A felled tree leaves a stump and regrows after a few days. TREES is saved: key -> {d: day felled, k: kind}. */
import {PAINT} from '../core/season.js';
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {markedTreeTex,stumpSpr} from '../art/art.js';
import {AudioSys} from './audio.js';
import {sprites} from '../core/sprites.js';
import {burst} from '../core/particles.js';
import {MAPS} from '../maps/common.js';
import {INV} from './player.js';
import {tire} from './hunger.js';
import {AXE,toolName} from './tools.js';
import {hud,toast} from '../ui/hud.js';
import {hero} from '../core/hero.js';

// tier = axe tier needed · hits = swings with exactly that tier · regrow in days
export const TREE_KINDS={
  birch:{name:'Birch',tier:1,hits:3,wood:2,regrow:2,s:.9},
  oak:{name:'Oak',tier:2,hits:4,wood:3,item:'Oak Wood',regrow:3,s:1.05},
  ironwood:{name:'Ironwood',tier:3,hits:5,wood:5,regrow:4,s:1.12}};
const TW=3.7,TH=5.1;  // world size of the 80×110 tree canvas
export const TREES={};
const TEX={},STUMP={};
const _m=new THREE.Matrix4(),_p=new THREE.Vector3(),_q=new THREE.Quaternion(),_s=new THREE.Vector3();
function setInst(im,i,x,z,s,flip){_p.set(x,0,z);_s.set(flip?-s:s,s,s);_m.compose(_p,_q,_s);im.setMatrixAt(i,_m);im.instanceMatrix.needsUpdate=true;}
function place(Mp,t,dx){const up=!(t.key in TREES),m=Mp.chop.meshes[t.kind];setInst(m.tree,t.i,t.x+(dx||0),t.z,up?t.s:0,t.flip);setInst(m.stump,t.i,t.x,t.z,up?0:1,t.flip);}

/* Called by a map builder. cands = [[kind,x,z],…]; free(x,z) rejects spots that are taken.
   Keys are map id + candidate index, so they stay stable between sessions. */
export function plantMarkedTrees(Mp,cands,free){const list=[];
  cands.forEach(([kind,x,z],n)=>{if(!free(x,z))return;list.push({key:Mp.id+':'+n,kind,x,z,flip:n%3===0,s:TREE_KINDS[kind].s*(.95+(n*13%7)*.015),hits:0,shake:0});});
  const meshes={};
  for(const k in TREE_KINDS){const L=list.filter(t=>t.kind===k);if(!L.length)continue;L.forEach((t,i)=>t.i=i);
    const sk=k+(PAINT.on?PAINT.s:1);TEX[sk]=TEX[sk]||markedTreeTex(k);STUMP[k]=STUMP[k]||stumpSpr(k);
    meshes[k]={tree:sprites(TEX[sk],TW,TH,L,{cast:1,sway:.14}),stump:sprites(STUMP[k],1.1,.73,L.map(t=>({x:t.x,z:t.z})),{cast:1})};}
  for(const t of list){Mp.coll.push({cx:t.x,cz:t.z,r:.45});Mp.trees.push([t.x,t.z]);}
  Mp.chop={list,meshes};for(const t of list)place(Mp,t);}

/* the standing marked tree the hero is facing, if any */
export function nearTree(){const C=GS.M&&GS.M.chop;if(!C||!hero)return null;const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[hero.dir],fx=hero.x+d[0]*.8,fz=hero.z+d[1]*.8;
  let b=null,bd=1.05;for(const t of C.list){if(t.key in TREES)continue;const e=Math.hypot(t.x-fx,t.z-fz);if(e<bd){bd=e;b=t;}}return b;}
export function treeHint(t){const K=TREE_KINDS[t.kind];return INV.tools.axe>=K.tier?'Space · Chop '+K.name+(t.hits?' ('+t.hits+'/'+swings(K)+')':''):K.name+' · needs '+an(toolName('axe',K.tier));}
const an=w=>(/^[AEIOU]/.test(w)?'an ':'a ')+w;
const swings=K=>Math.max(1,K.hits-(INV.tools.axe-K.tier));

export function chop(t){const K=TREE_KINDS[t.kind],tier=INV.tools.axe;
  if(tier<K.tier){toast('This '+K.name+' needs '+an(toolName('axe',K.tier))+'. Upgrade your axe at the Blacksmith.');AudioSys.sfx('deny');return;}
  t.hits++;t.shake=.3;tire(AXE[tier].hunger);AudioSys.sfx('chop');burst('leaf',t.x,1.8+Math.random(),t.z+.3,6);burst('dust',t.x,.4,t.z+.5,5);
  if(t.hits<swings(K))return;
  t.hits=0;t.shake=0;TREES[t.key]={d:GS.day,k:t.kind};place(GS.M,t);const it=K.item||'Wood';INV.items[it]=(INV.items[it]||0)+K.wood;
  AudioSys.sfx('timber');burst('leaf',t.x,2.2,t.z,14);toast('+'+K.wood+' '+it+' · this '+K.name+' regrows in '+K.regrow+' days');hud();}

/* shake the tree that was just hit */
export function updTrees(dt){const C=GS.M.chop;if(!C)return;for(const t of C.list){if(t.shake<=0)continue;t.shake=Math.max(0,t.shake-dt);place(GS.M,t,t.shake?Math.sin(t.shake*70)*.07*t.shake/.3:0);}}

/* at day change: felled trees whose time is up grow back */
export function regrowTrees(){let n=0;for(const [key,v] of Object.entries(TREES)){if(GS.day-v.d<TREE_KINDS[v.k].regrow)continue;delete TREES[key];n++;
    const Mp=MAPS[key.split(':')[0]],t=Mp&&Mp.chop&&Mp.chop.list.find(x=>x.key===key);if(t){t.hits=0;place(Mp,t);}}return n;}
