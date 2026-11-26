/* Interiors table (in:<id>) and the furniture kit `k`. */
import * as THREE from 'three';
import {GS} from '../core/state.js';
import {K,NPCK,charSet,cv} from '../art/chars.js';
import {RP,woodLogsTex,bushTex,clothTex,cobbleTile,eggSpr,facade,fireTex,haySpr,hayTex,itemIcon,plankTile,rugTex,sackSpr,shelfTex,stoneTile} from '../art/art.js';
import {setLoad,tick} from '../core/dom.js';
import {COL,STD,TX,scene} from '../core/renderer.js';
import {MAT_BRICK,MAT_DARKW,MAT_STONE,MAT_WOOD,add,box,plane} from '../core/geom.js';
import {mkChar,sprites} from '../core/sprites.js';
import {barrel,crate,newMap} from './common.js';
import {sleep} from '../systems/time.js';
import {glowPoints} from '../systems/nightfx.js';
import {chiefTalk} from '../systems/quests.js';
import {openMill} from '../systems/mill.js';
import {say} from '../ui/dialog.js';
import {toggleBag} from '../ui/bag.js';
import {hero} from '../core/hero.js';

/* ================= INTERIORS (every building can be entered) ================= */
export const INTS={
  vhome1:{name:'Marta’s House',w:9,d:7,wall:'timber',floor:'plank',out:['village',[-16.3,-3]],wins:[2.2],build:k=>{k.bed(-3.5,-1.9,'#c84a4a');k.fireplace(.2);k.shelf(3.3,'pantry',1.7);k.table(.4,1.1,1.8,1,['Honey Bread','Tomato']);k.stool(-.9,1.1);k.stool(1.7,1.1);k.rug(.4,1.1,3.6,2.4,'#8a3a3a');k.chest(3.7,1.9);k.plant(-3.9,2.7);k.lantern(-1.6,.4);
    k.npc('man',-1.8,-.4,{wander:1.2,name:'Tomas',lines:['Make yourself at home, friend.','Marta is out by the well. She says its water is the freshest in Ashenwood.']});}},
  shop:{name:'the Item Shop',title:'Item Shop',w:10,d:7,wall:'timber',floor:'plank',out:['village',[12.65,-2.7]],build:k=>{k.shelf(-3.5,'potion',2.6);k.shelf(0,'tools',2.4);k.shelf(3.5,'potion',2.6);k.counter(0,-1.1,5.4,['Healing Potion','Lantern','Turnip Seeds','Tomato Seeds','Pumpkin Seeds']);
    k.npc('merchant',0,-2.05,{wander:0,face:'down',name:'Bram — Item Shop',lines:['Welcome! Care to see my wares?','I buy fish and ore too. Fishing rods are in stock, and a Lantern is a must for the deep mine.'],shop:'item'});k.barrel(4.2,1.9);k.barrel(4.25,1);k.crate(-4.2,1.8,.8);k.crate(-4.1,.9,.6);k.sacks([[-3.3,2.3],[3.4,2.4]]);k.rug(0,1.4,4.2,2,'#3a5a8a');k.lantern(-2.6,-.2);k.lantern(2.6,-.2);}},
  bakery:{name:'the Bakery',title:'Bakery',w:9,d:7,wall:'timber',floor:'plank',out:['village',[-8,-15.4]],build:k=>{k.oven(2.9);k.shelf(-2.9,'bread',2.6);k.counter(-1.2,-1.1,4.2,['Honey Bread','Honey Bread','Flour','Honey Bread']);
    k.npc('baker',-1.2,-2.05,{wander:0,face:'down',name:'Hilda — Bakery',lines:['Honey bread, fresh from the oven! Bring me flour and I’ll trade you bread.','Bring flour and vegetables too, and I’ll bake special breads that keep you going.'],shop:'bakery'});k.table(3,1.5,1.4,1,['Honey Bread','Flour']);k.sacks([[-3.8,2.2],[-3.1,2.5],[3.9,.2]]);k.barrel(-3.9,1);k.rug(-1,1.4,3.6,1.8,'#a8703a');k.lantern(-1.2,-.2);}},
  smith:{name:'the Blacksmith',title:'Blacksmith',w:10,d:7,wall:'stone',floor:'stone',out:['village',[28.1,-14.6]],build:k=>{k.forge(3.4);k.anvil(1.7,-.1);k.shelf(-3.2,'weapon',3);k.counter(-2,-1.1,4.2,['Iron Sword','Wooden Shield','Iron Helm','Hunter’s Bow']);
    k.npc('smith',-2,-2.05,{wander:0,face:'down',name:'Dorn — Blacksmith',lines:['Finest steel in Ashenwood.','Bring me Wood from the trees with a red ribbon, and I’ll forge you better axes and hoes.'],shop:'weapon'});k.barrel(4.2,2);k.crate(-4.2,2,.8);k.crate(3.2,2.3,.6);k.icons(['Iron Sword','Woodcutter’s Axe','Iron Sword'],.2,.9,2.05,-3.35);k.lantern(-2,-.2);}},
  vhome2:{name:'Elsa’s House',w:8,d:6,wall:'timber',floor:'plank',out:['village',[-28,-9.4]],wins:[-.4],build:k=>{k.bed(2.9,-1.4,'#4a6ab0');k.shelf(-2.6,'books',1.8);k.fireplace(.5);k.table(-1.4,1,1.4,1,['Honey Bread']);k.stool(-2.5,1);k.rug(.2,.9,3,2,'#3a6a8a');k.plant(3.4,2.2);k.chest(-3.2,2);k.lantern(1,.4);}},
  hut:{name:'the Storehouse',title:'Storehouse',w:7,d:6,wall:'timber',floor:'plank',out:['village',[23.7,1]],build:k=>{k.shelf(0,'tools',2.6);k.barrel(-2.6,-1.6);k.barrel(-2.7,-.7);k.barrel(-1.8,-1.7);k.crate(2.5,-1.7,.9);k.crate(2.6,-.8,.7);k.crate(1.6,-1.8,.7);k.sacks([[-2.5,1.6],[-1.8,2],[2.4,1.7],[.4,-1.4]]);k.lantern(0,.2);}},
  chief:{name:'the Chief’s House',title:'Chief’s House',w:12,d:8,wall:'stone',floor:'plank',out:['village',[0,-27.4]],wins:[-2.2,2.2],build:k=>{k.fireplace(0);k.shelf(-4.3,'books',2.8);k.shelf(4.3,'books',2.8);k.table(-3.6,.2,2,1,['Lantern','Flour']);k.stool(-3.6,1.1);
    k.table(3,1.2,3,1.2,['Honey Bread','Tomato','Pumpkin']);k.stool(1.9,2.2);k.stool(3,2.2);k.stool(4.1,2.2);k.rug(0,.6,5,3,'#8a2a2a');k.chest(5.2,-1.6);k.plant(-5.3,2.9);k.plant(5.3,2.9);k.lantern(-3,-.6);k.lantern(3,-.6);
    k.npc('elder',0,-1.3,{wander:.5,name:'Chief Oswin',lines:['…'],act:()=>chiefTalk()});}},
  home:{name:'your house',title:'Hero’s Home',w:9,d:7,wall:'timber',floor:'plank',out:['farm',[-25,-14.2]],wins:[2.4],build:(k,Mp)=>{k.bed(-3.5,-1.9,'#3a6ad0');k.fireplace(.2);k.shelf(3.3,'pantry',1.7);k.table(.6,1.3,1.6,1,['Turnip','Honey Bread']);k.stool(-.6,1.3);k.rug(.4,1.2,3.6,2.4,'#3f7a4a');k.chest(3.7,1.9);k.plant(-3.9,2.7);k.lantern(-1.4,.4);
    Mp.inter.push({x:-2.5,z:-1.7,r:1.3,label:'Sleep (next day)',act:()=>sleep()});Mp.inter.push({x:3.7,z:2.5,r:1.1,label:'Open chest',act:()=>toggleBag(true)});}},
  barn:{name:'the Barn',title:'Cow Barn',w:12,d:8,wall:'barn',floor:'straw',out:['farm',[-32,5.3]],build:(k,Mp)=>{for(const x of [-4.2,-1.4,1.4,4.2])k.box(.16,1.2,2.4,MAT_DARKW,x,.6,-2.7);k.box(11,.14,.14,MAT_WOOD,0,1.15,-1.5,false);
    k.hay([[-5,-2.6],[-2.8,-3],[0,-3.1],[2.8,-3],[5.1,2.6,1.1],[4.2,3,.9],[-5,2.8]]);k.box(2.6,.5,.7,MAT_WOOD,-2.6,.25,1.6);k.box(2.4,.06,.5,COL('#c8a850'),-2.6,.5,1.6,false);k.cans([[3.6,1.2],[4.2,1.5],[3.9,.7]]);k.shelf(5,'tools',1.6);k.barrel(-5.2,.6);k.lantern(-2.8,0);k.lantern(2.8,0);
    Mp.inter.push({x:3.9,z:1.9,r:1.3,label:'Check milk cans',act:()=>say('Cow Barn',['The cans are full of fresh milk. The cows are out grazing in the paddock.'])});}},
  coop:{name:'the Chicken Coop',title:'Chicken Coop',w:7,d:6,wall:'timber',floor:'straw',out:['farm',[-10,-16.3]],build:(k,Mp)=>{for(const x of [-2.4,-1.2,0,1.2,2.4])k.nest(x);k.box(5.6,.1,.1,MAT_DARKW,0,1.5,-.9,false);k.box(.1,1.5,.1,MAT_DARKW,-2.8,.75,-.9,false);k.box(.1,1.5,.1,MAT_DARKW,2.8,.75,-.9,false);
    k.hay([[-2.6,1.8,.8],[2.5,2,.9]]);k.sacks([[2.7,.6],[-2.8,.4]]);k.lantern(0,.6);Mp.inter.push({x:0,z:-1.3,r:1.6,label:'Look in the nests',act:()=>say('Chicken Coop',['Warm eggs rest in the straw. The hens cluck proudly outside.'])});}},
  carp:{name:'the Carpenter’s Workshop',title:'Carpenter',w:10,d:7,wall:'timber',floor:'plank',out:['village',[-25.3,-28.9]],wins:[2.6],build:k=>{k.shelf(-3.3,'tools',2.4);k.counter(-1.2,-1.1,3.6,['Wood','Wood']);
    k.npc('carpenter',-1.2,-2.05,{wander:0,face:'down',name:'Wendel — Carpenter',lines:['Hello there! I’m Wendel. I build houses, kitchens and furniture.','Bigger rooms, a kitchen, beds, shelves, rugs… Have a look at what I can build for you.'],shop:'carpenter'});
    k.table(2.6,-2.3,2.4,1,['Wood','Wood','Wood']);k.box(.9,.9,1.8,STD(TX(woodLogsTex(),1,1)),4.3,.45,.4);k.stool(1.6,1.6);k.stool(2.4,1.6);k.crate(-4.2,2,.8);k.crate(-4.1,1.1,.6);k.barrel(4.2,2.2);k.rug(0,1.5,3,1.6,'#a8703a');k.lantern(-1.2,-.2);k.lantern(2.6,.6);}},
  mill:{name:'the Watermill',title:'Watermill',w:10,d:7,wall:'stone',floor:'plank',out:['farm',[16.9,-13.7]],build:(k,Mp)=>{k.millstone(.4,-.5);k.shelf(-3.4,'tools',2.2);k.sacks([[-4,1.2],[-3.4,1.7],[-4.1,2.3],[3.9,2.2],[3.2,2.5]]);k.barrel(4.2,-1.8);k.barrel(4.25,-.9);k.crate(-4.2,-1.6,.8);k.gear(4.75,1.9,.4);k.lantern(-1.8,.6);k.lantern(2.4,.8);
    Mp.inter.push({x:.4,z:.9,r:1.5,label:'Use the millstone',act:()=>openMill()});}},
};
NPCK.smith=NPCK.smith||K({S:'#e2a878',S2:'#c08050',H:'#2a2228',H2:'#18141a',H3:'#4a404a',T:'#7a5a44',T2:'#5a4030',T3:'#9a7a5a',noCape:1,bald:1,beard:1,BC:'#3a2a20',BC2:'#2a1c14',apron:'#4a3424',P:'#3a3a44',P2:'#2a2a32'});
NPCK.carpenter=NPCK.carpenter||K({S:'#eab48a',S2:'#c68a62',H:'#9a6230',H2:'#6a3e1a',H3:'#c08848',T:'#4a6a3a',T2:'#344c28',T3:'#6a8a52',noCape:1,beard:1,BC:'#9a6230',BC2:'#6a3e1a',apron:'#a8743c',P:'#5a4a38',P2:'#40342a'});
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
    npc(kind,x,z,o){const c=mkChar(charSet(NPCK[kind]),x,z,Object.assign({kind},o));if(o.face)c.dir=o.face;Mp.npcs.push(c);},
  };
  Mp.k=k;Mp.W=W;Mp.L=L;Mp.wins=D.wins||[];D.build(k,Mp);glowPoints(Mp);
  Mp.anim=(dt,T)=>{for(const s of Mp.spin)s.o.rotation[s.ax]+=dt*s.v;const f=Math.floor(T*9)%3;for(const q of Mp.fires){if(q.m.material.map!==q.t[f])q.m.material.map=q.t[f];}};
  Mp.exit=()=>!D.noDoor&&hero.z>L/2-.62&&Math.abs(hero.x)<.85&&hero.moving&&hero.dir==='down'?[D.out[0],D.out[1],'down']:null;
  return Mp;}
