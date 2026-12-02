/* Hero look (chibi Varms / Mira) and tool actions.
   heroAct(name, metal, onImpact, onDone): plays a chibi action (hoe, axe, pickaxe, water, harvest, fish…),
   calls onImpact on the striking frame, blocks movement and tool use until it ends.
   heroPose(name, i): holds one action frame (fishing uses this); heroPose(null) returns to normal frames.
   rodTip(): world position of the rod tip in the current pose (for the real fishing line). */
import * as THREE from 'three';
import {GS} from './state.js';
import {TX,camera} from './renderer.js';
import {hero} from './hero.js';
import {HERO} from '../art/chars.js';
import {ACTIONS,CHIBI,FH,FW,chibiAction,chibiSet} from '../art/chibi.js';
import {INV} from '../systems/player.js';
import {AudioSys} from '../systems/audio.js';

export const LOOKS={varms:{name:'Varms',desc:'A sturdy farmer in a red bandana'},mira:{name:'Mira',desc:'A farm girl in a straw hat'}};
/* W9-B appearance: body (varms = male, mira = female) + colour choices. Index 0 of each list = the pack's own colours. */
export const PAL={
  skin:[null,['#f8dcc0','#dcae8a'],['#e8b088','#c4865e'],['#c88c5e','#a0683e'],['#9a6440','#74462a'],['#6e4228','#4e2c18']],
  hair:[null,['#6b4a2e','#4a321f','#8f6a44'],['#b5562c','#8a3c1c','#d97a44'],['#2a2228','#16121a','#4a404c'],['#e8c45a','#b8943a','#f8e48a'],['#d8d8e0','#a0a0b0','#ffffff'],['#e87aa8','#b04a78','#ffaacc'],['#4a7ad8','#2a4aa0','#7aa8f8'],['#4aa86a','#2a7848','#7ad898']],
  eyes:[null,'#3a2a20','#3a5a9a','#2f7a4a','#7a3a8a','#8a6a2a'],
  outfit:[null,['#e9dfc6','#bdb08e','#f7f1de'],['#3f8f86','#2c6a66','#62b3a6'],['#3b6fd0','#27489a','#6c9af0'],['#c23b3b','#8a2430','#de5a52'],['#6a4a8a','#4a2e66','#9a78c0'],['#d8a03a','#a8741e','#f0c868']],
  accent:[null,['#cf4630','#96281f','#e8705a'],['#e3c27a','#b8944e','#f3dc9c'],['#3a6ad0','#24448a','#6a9af0'],['#4a9a4a','#2a6a2a','#7ac87a'],['#7a4aa8','#4e2a78','#a87ad8'],['#2a2a32','#16161c','#4a4a56']]};
export const defaultApp=base=>({base:base==='mira'?'mira':'varms',skin:0,hair:0,eyes:0,outfit:0,accent:0});
export const curApp=()=>INV.app||defaultApp(INV.look);
const appKey=()=>JSON.stringify(curApp());
function registerHero(app){const B=CHIBI[app.base]||CHIBI.varms,K=Object.assign({},B.K),P=PAL;
  if(P.skin[app.skin])[K.S,K.S2]=P.skin[app.skin];if(P.hair[app.hair])[K.H,K.H2,K.H3]=P.hair[app.hair];if(P.eyes[app.eyes])K.IR=P.eyes[app.eyes];
  if(P.outfit[app.outfit])[K.T,K.T2,K.T3]=P.outfit[app.outfit];if(P.accent[app.accent])[K.A1,K.A2,K.A3]=P.accent[app.accent];CHIBI.hero=Object.assign({},B,{K});}
/* chibi frames for any appearance (used by the creation screen preview too) */
export function appSet(app){registerHero(app);const S=chibiSet('hero');registerHero(curApp());return S;}
export const lookId=()=>'hero';
/* fill HERO (used by the battle view and the face portrait) and the field hero's textures */
export function applyLook(){registerHero(curApp());const S=chibiSet('hero');for(const d of Object.keys(S))HERO[d]=S[d];CACHE.clear();if(!hero)return;
  for(const d of ['down','up','left','right'])hero.frames[d]={idle:S[d].idle.map(c=>TX(c,null,null,{nomip:1})),walk:S[d].walk.map(c=>TX(c,null,null,{nomip:1})),run:S[d].run.map(c=>TX(c,null,null,{nomip:1}))};
  hero.mat.map=null;}

/* action frames, cached per look + action + tool metal */
const CACHE=new Map();
const METAL=['stone','stone','copper','iron','silver','gold'];
export const metalOf=k=>METAL[Math.max(1,Math.min(5,(INV.tools&&INV.tools[k])||1))];
function frames(name,metal,noLine){const key=appKey()+name+metal+(noLine?1:0);let F=CACHE.get(key);if(F)return F;F={};
  for(const d of ['down','left','right','up'])F[d]=ACTIONS[name].f.map((_,i)=>{const r=chibiAction(lookId(),d,name,i,{metal,noLine});return{tex:TX(r.c,null,null,{nomip:1}),hand:r.hand,tip:r.tip};});
  CACHE.set(key,F);return F;}
/* build the common action frames in the background (one action+direction per idle slot) so the first swing doesn't hitch */
export function warmActions(){const jobs=[];for(const [n,k] of [['hoe','hoe'],['axe','axe'],['water',null],['harvest',null],['pickaxe','pick'],['fish','rod']])jobs.push([n,k]);
  const step=()=>{const j=jobs.shift();if(!j)return;frames(j[0],j[1]?metalOf(j[1]):'iron',j[0]==='fish');(window.requestIdleCallback||setTimeout)(step,{timeout:400});};setTimeout(step,1500);}
/* the 72×88 action plane: the 32×50 character box sits at (20,14), so the feet are 24 px above the bottom edge */
const AW=FW/32*1.12,AH=FH/50*1.75,FOOT=(FH-14-50)/50*1.75;
let am=null,cur=null;
function ensureMesh(){if(am)return am;const g=new THREE.PlaneGeometry(AW,AH);g.translate(0,AH/2-FOOT,0);const mat=new THREE.MeshLambertMaterial({alphaTest:.5,side:THREE.DoubleSide});
  am=new THREE.Mesh(g,mat);am.castShadow=true;am.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,alphaTest:.5,side:THREE.DoubleSide});am.visible=false;hero.m.parent.add(am);return am;}
/* impact frame and sounds per action */
const IMPACT={hoe:3,axe:3,pickaxe:3,water:2,harvest:2,sickle:2,sword:3,spear:2};
const SWING={hoe:1,axe:1,pickaxe:1,sickle:1,sword:1};
export const acting=()=>!!(cur&&!cur.pose);
export function heroAct(name,metal,onImpact,onDone){if(!hero||cur&&!cur.pose)return false;ensureMesh();
  cur={name,F:frames(name,metal||'iron',false)[hero.dir]||frames(name,metal||'iron',false).down,i:0,t:0,ms:ACTIONS[name].ms,onImpact,onDone,hit:false};show(0);hero.moving=false;return true;}
export function heroPose(name,i){if(!hero)return;if(!name){if(cur&&cur.pose){cur=null;hide();}return;}if(cur&&cur.pose&&cur.name===name&&cur.i===i&&cur.dir===hero.dir)return;ensureMesh();const F=frames(name,metalOf('rod'),true);cur={pose:true,name,F:F[hero.dir]||F.down,i,dir:hero.dir};show(i);}
function show(i){const f=cur.F[i];const first=!am.material.map;am.material.map=f.tex;am.customDepthMaterial.map=f.tex;if(first){am.material.needsUpdate=true;am.customDepthMaterial.needsUpdate=true;}am.visible=true;hero.m.visible=false;}
function hide(){if(am)am.visible=false;if(hero)hero.m.visible=true;}
export function updHeroAct(dt){if(!cur||!am)return;am.position.set(hero.x,hero.y+.02,hero.z);am.quaternion.copy(camera.quaternion);if(cur.pose)return;
  cur.t+=dt*1000;while(cur&&cur.t>=cur.ms[cur.i]){cur.t-=cur.ms[cur.i];cur.i++;
    if(cur.i===SWING[cur.name])AudioSys.sfx('swing');
    if(!cur.hit&&cur.i>=(IMPACT[cur.name]??cur.ms.length-1)){cur.hit=true;if(cur.onImpact)cur.onImpact();}
    if(cur.i>=cur.F.length){const done=cur.onDone;cur=null;hide();if(done)done();return;}show(cur.i);}}
/* world position of a pixel anchor of the current action frame */
const V=new THREE.Vector3();
export function anchorWorld(px){if(!am||!am.visible||!px)return null;V.set((px[0]-FW/2)/FW*AW,(FH-px[1])/FH*AH-FOOT,0).applyQuaternion(camera.quaternion);return V.add(am.position);}
export const rodTip=()=>cur&&cur.F[cur.i]?anchorWorld(cur.F[cur.i].tip):null;

/* the hero's body for the hot spring: same colours, no clothes or accessories (the bath towel is drawn on top) */
export function heroBathSet(){const app=curApp();registerHero(app);const H=CHIBI.hero,K=Object.assign({},H.K,{T:H.K.S,T2:H.K.S2,T3:H.K.S,P:H.K.S,P2:H.K.S2,B:H.K.S2,B2:H.K.S2,BELT:H.K.S2,apron:null});
  CHIBI.herobath=Object.assign({},H,{K,over:()=>{}});return{S:chibiSet('herobath'),female:app.base==='mira'};}
