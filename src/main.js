import * as THREE from 'three';
import {GS} from './core/state.js';
import {HERO,cv} from './art/chars.js';
import {barrelTex,crateTex,itemIcon,monSpr} from './art/art.js';
import {AudioSys} from './systems/audio.js';
import {Battle,FOODN,MONS} from './systems/battle.js';
import {$,clampN,setLoad,tick} from './core/dom.js';
import {COL,STD,TX,U,camera,renderer,scene} from './core/renderer.js';
import {baseMaterials} from './core/geom.js';
import {mkChar,setFrame} from './core/sprites.js';
import {initParticles,updParticles} from './core/particles.js';
import {BGU,bloom,buildBG,buildPost,composer,grade,onResize,tiltH,tiltV} from './core/post.js';
import {ZD,keys,pad,postOn,runBtn,setZoom,tiltOn,zoomT} from './core/input.js';
import {MAPS,groundH,tryMove,updSmoke} from './maps/common.js';
import './maps/buildings.js';
import './maps/village.js';
import './maps/farm.js';
import './maps/forest.js';
import {INTS} from './maps/interiors.js';
import {BUILD,buildMap,goMap,showZone} from './maps/index.js';
import {SPOT} from './maps/spots.js';
import {HS,INV,QUEST,bonus} from './systems/player.js';
import {loadGame,saveGame} from './systems/save.js';
import {FB,TOOLN,TOOLS,facing,fieldIdx,useTool} from './systems/farming.js';
import {clockText,night,sleep,updTime} from './systems/time.js';
import {eat} from './systems/hunger.js';
import {PLS,updNight} from './systems/nightfx.js';
import {SHOPS,closeShop,openShop,shopOpen} from './systems/shops.js';
import {JOBS,WORK,setJob,startBattle,updWorkers} from './systems/monsters.js';
import {chiefTalk,questText} from './systems/quests.js';
import {closeMill,millOpen,openMill} from './systems/mill.js';

/* ================= TAS (BACKPACK) ================= */
export let bagOpen=false;const ICONS={};const icon=n=>ICONS[n]||(ICONS[n]=itemIcon(n).toDataURL());const MONICON={};
export function toggleBag(f){bagOpen=f==null?!bagOpen:f;$('bag').classList.toggle('show',bagOpen);if(bagOpen){renderBag();AudioSys.sfx('ui');}}
function renderBag(){const B=$('bagB');B.innerHTML='';const bn=bonus();
  const sec=t=>{const h=document.createElement('h3');h.textContent=t;B.appendChild(h);const d=document.createElement('div');d.className='grid';B.appendChild(d);return d;};
  const cell=(d,img,name,qty,sub,btn,fn)=>{const c=document.createElement('div');c.className='cell';const i=document.createElement('img');i.src=img;i.alt='';c.appendChild(i);const t=document.createElement('div');const b=document.createElement('b');b.textContent=name+(qty!=null?' ×'+qty:'');t.appendChild(b);
    if(sub){const s=document.createElement('small');s.textContent=sub;t.appendChild(s);}c.appendChild(t);if(btn){const x=document.createElement('button');x.textContent=btn;x.onclick=fn;c.appendChild(x);}d.appendChild(c);};
  const st=document.createElement('p');st.className='hs';st.textContent='Hero Lv'+HS.lv+' · HP '+HS.hp+'/'+HS.mhp+' · MP '+HS.mp+'/'+HS.mmp+' · ATK '+HS.atk+(bn.atk?'+'+bn.atk:'')+' · DEF '+HS.def+(bn.def?'+'+bn.def:'')+' · EXP '+HS.exp+'/'+20*HS.lv+' · '+INV.gold+' G';B.appendChild(st);
  let d=sec('Harvest');let any=false;for(const k of ['lobak','tomat','labu'])if(INV.crop[k]>0){any=true;const fav=Object.values(MONS).find(m=>m.food===k);cell(d,icon(FOODN[k]),FOODN[k],INV.crop[k],fav.name+"'s favorite. Fullness +"+(k==='labu'?20:15),'Eat',()=>{INV.crop[k]--;eat(k==='labu'?20:15,0);});}
  if(!any){const e=document.createElement('small');e.textContent='Nothing yet. Harvest in the field with the Hand tool.';d.appendChild(e);}
  d=sec('Items');const HEAL={'Healing Potion':50},EQ={'Wheat Sack':'Grind it at the mill (west of the village)','Flour':'Trade for bread at the Bakery','Iron Sword':'ATK +12 (equipped)','Hunter’s Bow':'ATK +9','Woodcutter’s Axe':'ATK +10','Wooden Shield':'DEF +6 (equipped)','Iron Helm':'DEF +4 (equipped)','Lantern':'Lights up caves'};any=false;
  for(const [n,v] of Object.entries(INV.items)){if(!v)continue;any=true;if(n==='Honey Bread')cell(d,icon(n),n,v,'Fullness +45 · HP +20','Eat',()=>{INV.items[n]--;eat(45,20);});else if(HEAL[n])cell(d,icon(n),n,v,'Restores '+HEAL[n]+' HP','Use',()=>{if(HS.hp>=HS.mhp){toast('HP is already full');AudioSys.sfx('deny');return;}INV.items[n]--;HS.hp=Math.min(HS.mhp,HS.hp+HEAL[n]);AudioSys.sfx('heal');hud();});else cell(d,icon(n),n,v,EQ[n]||'');}
  if(!any){const e=document.createElement('small');e.textContent='Empty. Buy at the Item Shop or the Blacksmith.';d.appendChild(e);}
  d=sec('Tools & seeds');cell(d,icon('Hoe'),'Hoe',null,'Tills the soil');cell(d,icon('Watering Can'),'Watering Can',null,'Water '+INV.water+'/30');for(const k of ['lobak','tomat','labu'])cell(d,icon(FOODN[k]+' Seeds'),FOODN[k]+' Seeds',INV.seed[k],'');
  d=sec('Monster friends ('+INV.mon.length+'/6)');{const e=document.createElement('small');e.textContent=INV.mon.length?'Open the Monster window (N) to pick a partner and assign farm work.':'None yet. In battle choose "Feed" and throw a monster its favorite food.';d.appendChild(e);}}
export let monOpen=false;
export function toggleMon(f){monOpen=f==null?!monOpen:f;$('mon').classList.toggle('show',monOpen);if(monOpen){renderMon();AudioSys.sfx('ui');}}
export function renderMon(){const B=$('monB');B.innerHTML='';if(!INV.mon.length){const p=document.createElement('p');p.textContent='No monster friends yet. Head to Ashenwood Glade (west of your home), then in battle choose "Feed" and throw their favorite food: Mochi loves Turnips, Jamoo loves Tomatoes, Bunhorn loves Pumpkins.';B.appendChild(p);return;}
  INV.mon.forEach((m,i)=>{const J=JOBS[m.type],on=INV.partner===i,w=WORK.get(m),c=document.createElement('div');c.className='mc'+(on||m.job?' on':'');
    const im=document.createElement('img');im.src=MONICON[m.type]||(MONICON[m.type]=monSpr(m.type,0).toDataURL());im.alt='';c.appendChild(im);const d=document.createElement('div');
    const h=document.createElement('h4');h.textContent=m.name;const sm=document.createElement('small');sm.textContent='Lv'+m.lv+' · HP '+m.hp+'/'+m.mhp+' · ATK '+m.atk+' · DEF '+m.def;h.appendChild(sm);d.appendChild(h);
    const xp=document.createElement('div');xp.className='xp';const xi=document.createElement('i');xi.style.width=Math.round(m.exp/(20*m.lv)*100)+'%';xp.appendChild(xi);d.appendChild(xp);
    const p1=document.createElement('p');p1.textContent='Battle skill: '+MONS[m.type].skill.n+' · Favorite food: '+FOODN[MONS[m.type].food];d.appendChild(p1);
    const p2=document.createElement('p');p2.textContent=J?'Farm skill: '+J.name+' — '+J.desc+'. The more it works, the faster it levels up.':'Farm skill: none. A born fighter.';d.appendChild(p2);
    const st=document.createElement('p');st.className='st';st.textContent=on?'Fighting at your side as partner.':m.job&&J?('Working on the farm: '+J.name+(w&&w.st==='idle'?' (waiting for work)':'')+' · done '+(m.done||0)+' tiles'):'Resting.';d.appendChild(st);
    const row=document.createElement('div');row.className='row';const b1=document.createElement('button');b1.textContent=on?'Dismiss partner':'Make partner';if(on)b1.className='on';b1.onclick=()=>{if(on)INV.partner=-1;else{INV.partner=i;setJob(m,false);}AudioSys.sfx('ui');hud();renderMon();};row.appendChild(b1);
    if(J){const b2=document.createElement('button');b2.textContent=m.job?'Stop working':'Assign: '+J.name;if(m.job)b2.className='on';b2.onclick=()=>{if(m.job)setJob(m,false);else{if(INV.partner===i)INV.partner=-1;setJob(m,true);toast(m.name+' heads to the field for '+J.name.toLowerCase()+'.');}AudioSys.sfx('ui');hud();renderMon();};row.appendChild(b2);}
    d.appendChild(row);c.appendChild(d);B.appendChild(c);});}
$('monb').onclick=()=>toggleMon();$('monX').onclick=()=>toggleMon(false);
$('bagb').onclick=()=>toggleBag();$('bagX').onclick=()=>toggleBag(false);

/* ================= HUD, DIALOG, TOAST ================= */
export function hud(){$('gold').textContent=INV.gold+' G';$('day').textContent=clockText();$('questT').textContent=questText();const hg=$('hung');hg.textContent=GS.hunger<=0?'Hungry!':'Fullness '+Math.round(GS.hunger)+'%';hg.classList.toggle('low',GS.hunger<20);
  const farm=GS.M&&GS.M.id==='farm';$('bar').classList.toggle('show',farm);$('btnUse').style.display=farm?'':'none';
  document.querySelectorAll('#bar button').forEach((b,i)=>{b.classList.toggle('on',i===GS.tool);const k=TOOLS[i],n=k==='can'?INV.water:INV.seed[k]!=null?INV.seed[k]:'';b.querySelector('em').textContent=n===''?'':n;});
  $('toolN').textContent=TOOLN[TOOLS[GS.tool]];
  const pt=INV.partner>=0?INV.mon[INV.partner]:null;$('invL').textContent='Lv'+HS.lv+' · HP '+HS.hp+'/'+HS.mhp+(pt?' · '+pt.name+' Lv'+pt.lv:'');if(bagOpen)renderBag();}
let toastT=0;export function toast(t){$('toast').textContent=t;$('toast').classList.add('show');toastT=2.2;}
let lineI=0;
export function say(name,lines,onEnd){GS.talking={name,lines,onEnd};lineI=0;$('dname').textContent=name;$('dtext').textContent=lines[0];$('dlg').classList.add('show');}
function nearNPC(){let b=null,bd=1.9;for(const n of GS.M.npcs){const d=Math.hypot(n.x-hero.x,n.z-hero.z);if(d<bd){bd=d;b=n;}}return b;}
function nearInter(){let b=null,bd=9;for(const o of GS.M.inter){const d=Math.hypot(o.x-hero.x,o.z-hero.z);if(d<o.r&&d<bd){bd=d;b=o;}}return b;}
export function talk(){if(!hero||GS.busy)return;if(millOpen){closeMill();return;}if(monOpen){toggleMon(false);return;}if(bagOpen){toggleBag(false);return;}if(shopOpen){closeShop();return;}
  if(GS.talking){lineI++;if(lineI>=GS.talking.lines.length){const cb=GS.talking.onEnd;GS.talking=null;$('dlg').classList.remove('show');if(cb)cb();return;}$('dtext').textContent=GS.talking.lines[lineI];return;}
  const n=nearNPC();if(n){n.moving=false;const dx=hero.x-n.x,dz=hero.z-n.z;n.dir=Math.abs(dx)>Math.abs(dz)?(dx>0?'right':'left'):(dz>0?'down':'up');n.talkT=4;
    AudioSys.sfx('ui');if(n.act){n.act();return;}say(n.name||'Villager',n.lines,n.shop?()=>openShop(n.shop):null);return;}
  const o=nearInter();if(o){AudioSys.sfx('ui');o.act();}}
export let hero,leaves;

/* ================= LOOP ================= */
export const tgt=new THREE.Vector3(0,0,10),tmpV=new THREE.Vector3();let bootT=performance.now(),fpsA=60,fpsT=0,envT=0,qT=0,qLow=0;GS.last=performance.now();
function update(dt){const T=U.time.value+=dt;
  let ix=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+pad.x,iz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+pad.z;
  if(GS.talking||shopOpen||GS.busy||bagOpen||monOpen||millOpen){ix=0;iz=0;}const run=(keys.ShiftLeft||keys.ShiftRight||runBtn)&&GS.hunger>0;const l=Math.hypot(ix,iz);hero.moving=l>0;hero.run=run;hero.t+=dt;
  if(l>0){ix/=l;iz/=l;const sp=(run?5.6:3.3)*dt;tryMove(hero,hero.x+ix*sp,hero.z+iz*sp,.32);hero.dir=Math.abs(ix)>Math.abs(iz)?(ix>0?'right':'left'):(iz>0?'down':'up');}
  hero.y+=(groundH(hero.x,hero.z)-hero.y)*Math.min(1,dt*18);setFrame(hero);
  for(const n of GS.M.npcs){n.t+=dt;if(n.talkT>0)n.talkT-=dt;
    if(GS.talking&&GS.talking.name===n.name){}else if(n.wander>0&&!(n.talkT>0)){if(n.moving){const dx=n.tx-n.x,dz=n.tz-n.z,d=Math.hypot(dx,dz),sp=(n.speed||1.4)*dt;
        if(d<.08){n.moving=false;n.wait=1.5+Math.random()*3.5;}else{const ok=tryMove(n,n.x+dx/d*Math.min(sp,d),n.z+dz/d*Math.min(sp,d),.3);if(!ok||Math.hypot(hero.x-n.x,hero.z-n.z)<.7){n.moving=false;n.wait=1;}
          n.dir=Math.abs(dx)>Math.abs(dz)?(dx>0?'right':'left'):(dz>0?'down':'up');}}
      else if((n.wait-=dt)<0){const a=Math.random()*6.283,r=Math.random()*n.wander;n.tx=n.home[0]+Math.cos(a)*r;n.tz=n.home[1]+Math.sin(a)*r;n.moving=true;}}
    else if(n.face&&!(n.talkT>0))n.dir=n.face;
    n.y=groundH(n.x,n.z);setFrame(n);}
  // petunjuk interaksi
  let hint='';if(!GS.talking&&!shopOpen&&!GS.busy){const n=nearNPC();if(n)hint=n.shop?'E · '+SHOPS[n.shop].title:'E · Talk';else{const o=nearInter();if(o)hint='E · '+o.label;}}
  $('hint').textContent=hint;$('hint').classList.toggle('show',!!hint);
  // kursor petak ladang
  if(GS.M.id==='farm'&&GS.cursor){const [fx,fz]=facing(),i=fieldIdx(fx,fz);if(i>=0&&!GS.talking){GS.cursor.visible=true;GS.cursor.position.set(FB.x0+(i%FB.w)+.5,.1,FB.z0+Math.floor(i/FB.w)+.5);GS.cursor.material.opacity=.7+.3*Math.sin(T*6);}else GS.cursor.visible=false;}
  // kamera
  GS.zoom+=(zoomT-GS.zoom)*Math.min(1,dt*5);const dist=GS.zoom>=1?ZD[1]+(ZD[2]-ZD[1])*(GS.zoom-1):ZD[.5]+(ZD[1]-ZD[.5])*(GS.zoom-.5)/.5;
  const C=GS.M.cam,want=tmpV.set(clampN(hero.x,C[0],C[1]),hero.y+.9,clampN(hero.z,C[2],C[3])-1.2);tgt.lerp(want,1-Math.exp(-dt*5));
  const pitch=THREE.MathUtils.degToRad(25.5);camera.position.set(tgt.x,tgt.y+Math.sin(pitch)*dist,tgt.z+Math.cos(pitch)*dist);camera.lookAt(tgt);camera.updateMatrixWorld();
  GS.sun.target.position.set(tgt.x,0,tgt.z-4);GS.sun.position.set(tgt.x-16,30,tgt.z+12);
  updTime(dt);updWorkers(dt);updNight(T);leaves.visible=!GS.M.indoor;
  GS.M.anim(dt,T);updSmoke(GS.M,T,dt);updParticles(dt);
  {const p=leaves.geometry.attributes.position,a=p.array;for(let i=0;i<p.count;i++){a[i*3]+=(.6+Math.sin(T+i)*.4)*dt;a[i*3+1]-=(.35+(i%5)*.06)*dt;a[i*3+2]+=Math.sin(T*.8+i*1.3)*.4*dt;
      if(a[i*3+1]<tgt.y-1||Math.abs(a[i*3]-tgt.x)>18){a[i*3]=tgt.x-16+Math.random()*28;a[i*3+1]=tgt.y+3+Math.random()*7;a[i*3+2]=tgt.z-12+Math.random()*20;}}p.needsUpdate=true;}
  // audio lingkungan
  if((envT-=dt)<0){envT=.35;const wd=GS.M.waterD(hero.x,hero.z),w=clampN(1-wd/11,0,1);let td=99;for(const t of GS.M.trees){const d=Math.hypot(t[0]-hero.x,t[1]-hero.z);if(d<td)td=d;}
    const b=GS.M.indoor?.03:(.3+.7*clampN(1-(td-3)/14,0,1))*(1-night*.7);let cow=0,ch=0;if(GS.M.id==='farm'){for(const c of GS.M.critters){const d=Math.hypot(c.x-hero.x,c.z-hero.z);if(c.kind==='cow')cow=Math.max(cow,clampN(1-d/18,0,1));else ch=Math.max(ch,clampN(1-d/14,0,1));}}
    AudioSys.env(w,b,cow,ch);}
  if(toastT>0&&(toastT-=dt)<=0)$('toast').classList.remove('show');
  // keluar peta
  if(!GS.busy&&GS.M.exit){const e=GS.M.exit();if(e)goMap(e[0],e[1],e[2]);}
  scene.fog.near=dist+14;scene.fog.far=dist+120;tmpV.set(tgt.x,1.6,GS.M.edgeZ).project(camera);BGU.uEdge.value=tmpV.y*.5+.5;BGU.uX.value=camera.position.x;BGU.uT.value=T;
  tmpV.set(hero.x,hero.y+.8,hero.z).project(camera);const fy=tmpV.y*.5+.5;
  const amt=tiltOn?(GS.zoom>=1?1.6+.8*(GS.zoom-1):1.2+.4*(GS.zoom-.5)/.5):0;for(const p of [tiltH,tiltV]){p.uniforms.focus.value=fy;p.uniforms.amount.value=amt;p.enabled=amt>0;}
  grade.uniforms.uT.value=T;grade.uniforms.uRay.value=GS.M.indoor?0:1-night;}
function frame(now){requestAnimationFrame(frame);if(Battle.active){GS.last=now;return;}let dt=(now-GS.last)/1000;GS.last=now;if(dt>.1)dt=.1;if(dt<=0)return;
  if((qT+=dt)>3&&performance.now()-bootT>7000){qT=0;if(fpsA<40&&qLow<4){qLow++;
      if(qLow===1){GS.DPR=Math.min(GS.DPR,.8);renderer.setPixelRatio(GS.DPR);composer.setPixelRatio(GS.DPR);onResize();}
      else if(qLow===2){bloom.enabled=false;}
      else if(qLow===3){GS.sun.shadow.mapSize.set(1024,1024);if(GS.sun.shadow.map){GS.sun.shadow.map.dispose();GS.sun.shadow.map=null;}}
      else if(qLow===4){GS.DPR=.62;renderer.setPixelRatio(GS.DPR);composer.setPixelRatio(GS.DPR);onResize();}}}
  update(dt);if(postOn)composer.render(dt);else renderer.render(scene,camera);
  fpsA=fpsA*.95+(1/dt)*.05;if((fpsT+=dt)>.5){fpsT=0;$('fps').textContent=Math.round(fpsA)+' fps · quality '+Math.max(0,4-qLow);}}

/* ================= MULAI ================= */
async function boot(){setLoad('Painting materials…',.04);await tick();baseMaterials();GS.BARREL_M=[STD(TX(barrelTex(),1,1)),COL('#5a3a1e'),COL('#6a4424')];GS.CRATE_M=STD(TX(crateTex(),1,1));
  buildBG();
  GS.hemi=new THREE.HemisphereLight('#c8d8f4','#5a4a30',.95);scene.add(GS.hemi);
  GS.sun=new THREE.DirectionalLight('#ffe2b8',2.6);GS.sun.castShadow=true;GS.sun.shadow.mapSize.set(2048,2048);const S=GS.sun.shadow.camera;S.left=-30;S.right=30;S.top=30;S.bottom=-30;S.near=1;S.far=140;
  GS.sun.shadow.bias=-.0004;GS.sun.shadow.normalBias=.035;scene.add(GS.sun);scene.add(GS.sun.target);
  {const n=70,pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=(Math.random()-.5)*30;pos[i*3+1]=Math.random()*9;pos[i*3+2]=(Math.random()-.5)*30;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));const lc=cv(8,8),lg=lc.getContext('2d');lg.fillStyle='#9ac850';lg.fillRect(1,3,5,3);lg.fillStyle='#c8e870';lg.fillRect(2,2,3,2);
    leaves=new THREE.Points(g,new THREE.PointsMaterial({map:TX(lc,null,null,{nomip:1}),size:.22,transparent:true,alphaTest:.4,depthWrite:false}));leaves.frustumCulled=false;scene.add(leaves);}
  initParticles();for(let i=0;i<3;i++){const pl=new THREE.PointLight('#ffb060',0,13,1.5);scene.add(pl);PLS.push(pl);}
  hero=mkChar(HERO,0,13.5,{},scene);hero.dir='up';
  let hk=location.hash.slice(1),ngt=false;if(hk.startsWith('night-')){hk=hk.slice(6);ngt=true;}
  const sv=loadGame();if(ngt)GS.tmin=1275;
  const s0=SPOT[hk]||(sv&&(BUILD[sv.map]||INTS[sv.map.slice(3)])?[sv.map,[sv.x,sv.z]]:null),id0=s0?s0[0]:'village';
  MAPS[id0]=await buildMap(id0);GS.M=MAPS[id0];buildPost();GS.ROOT=GS.M.group;
  if(s0){hero.x=s0[1][0];hero.z=s0[1][1];hero.y=GS.M.gh(hero.x,hero.z);hero.dir='down';tgt.set(hero.x,hero.y,hero.z);}
  addEventListener('hashchange',()=>{const sp=SPOT[location.hash.slice(1)];if(!sp)return;if(GS.M.id!==sp[0])goMap(sp[0],sp[1],'down');else{hero.x=sp[1][0];hero.z=sp[1][1];hero.y=GS.M.gh(hero.x,hero.z);tgt.set(hero.x,hero.y,hero.z);}});
  window.__ok=1;setLoad('Ready',1);$('loading').classList.add('done');setZoom(2);hud();setTimeout(showZone,400);setTimeout(()=>$('help').classList.add('hide'),16000);
  window.__vil={go:(x,z)=>{hero.x=x;hero.z=z;tgt.set(x,0,z);},map:()=>GS.M.id,goMap,zoom:setZoom,state:()=>({map:GS.M.id,x:hero.x,z:hero.z,y:hero.y,fps:Math.round(fpsA),inv:INV,day:GS.day,hs:HS}),battle:t=>startBattle({kind:t||'mochi',m:{},sh:{}}),bag:toggleBag,mon:toggleMon,save:saveGame,setJob,chief:chiefTalk,mill:openMill,time:v=>{if(v!=null)GS.tmin=v;return GS.tmin;},hunger:v=>{if(v!=null)GS.hunger=v;return GS.hunger;},quest:QUEST,dir:d=>{hero.dir=d;},use:useTool,tool:i=>{GS.tool=i;hud();},sleep,talk};
  bootT=GS.last=performance.now();requestAnimationFrame(frame);}
boot().catch(e=>{console.error(e);$('ltxt').textContent='Failed to load: '+e.message;});
