import * as THREE from 'three';
import {updOcclusion} from './core/occlude.js';
import {addDelay,tickDelays,walkerAt} from './systems/schedule.js';
import {applyRanchSizes,initLivestock,nameOpen,setRefreshHook} from './systems/livestock.js';
import {calOpen,openCal} from './ui/calendar.js';
import {GS} from './core/state.js';
import {hero,setHero,tgt} from './core/hero.js';
import {HERO,cv} from './art/chars.js';
import {barrelTex,crateTex} from './art/art.js';
import {AudioSys} from './systems/audio.js';
import {Battle,mkMon} from './systems/battle.js';
import {$,clampN,setLoad,tick} from './core/dom.js';
import {COL,STD,TX,U,camera,renderer,scene} from './core/renderer.js';
import {baseMaterials} from './core/geom.js';
import {mkChar,setFrame} from './core/sprites.js';
import {initParticles,updParticles} from './core/particles.js';
import {BGU,LOOKS_PP,bloom,buildBG,buildPost,composer,grade,lookMode,onResize,tiltH,tiltV} from './core/post.js';
import {ZD,keys,pad,postOn,runBtn,setZoom,tiltOn,zoomT} from './core/input.js';
import {MAPS,groundH,tryMove,updSmoke} from './maps/common.js';
import './maps/buildings.js';
import './maps/village.js';
import './maps/farm.js';
import './maps/forest.js';
import {INTS} from './maps/interiors.js';
import {BUILD,buildMap,goMap,showZone} from './maps/index.js';
import {SPOT} from './maps/spots.js';
import {HS,INV,QUEST} from './systems/player.js';
import {loadGame,saveGame} from './systems/save.js';
import {FB,FIELD,TOOLS,facing,fieldIdx,hoeArea,refreshToolIcons,useTool} from './systems/farming.js';
import {TREES,nearTree,treeHint,updTrees} from './systems/trees.js';
import {canForge,forge,forgeList,recipeName} from './systems/smithy.js';
import {night,sleep,updTime} from './systems/time.js';
import {eat} from './systems/hunger.js';
import {PLS,updNight} from './systems/nightfx.js';
import {SHOPS,shopOpen} from './systems/shops.js';
import {setJob,startBattle,updWorkers} from './systems/monsters.js';
import {chiefTalk} from './systems/quests.js';
import {millOpen,openMill} from './systems/mill.js';
import {hud} from './ui/hud.js';
import {nearInter,nearNPC,talk} from './ui/dialog.js';
import {bagOpen,toggleBag} from './ui/bag.js';
import {monOpen,toggleMon} from './ui/monsters.js';
import {decorHint,initHouse,nearDecor,pickUp,placeFurn} from './systems/house.js';
import {initCooking} from './systems/cooking.js';
import {buffActive} from './systems/player.js';
import {fishKey,facingWater,updFishing} from './systems/fishing.js';
import {MTN_ENTRY,initMining,nearRock,rockHint} from './systems/mining.js';
import {initExpeditions} from './systems/expeditions.js';
import {updForage} from './systems/forage.js';
import {curSeason} from './core/season.js';
import {setSeasonTools} from './systems/farming.js';
import {VILL,fr,initVillagers,npcHere,updVillagers} from './systems/villagers.js';
import {kitchenOpen,kitchenState,openKitchen} from './ui/kitchen.js';
import {acting,applyLook,updHeroAct,warmActions} from './core/heroact.js';
import {lookOpen,openLookPick} from './ui/lookpick.js';
import {titleReady} from './ui/title.js';
import {jOpen} from './ui/journal.js';
import {cine,storyInit,storyTick} from './systems/story.js';
import {PREF,applyPrefs,setOpen} from './ui/settings.js';

let leaves,leafC,leafS=-1;
/* falling bits follow the season: petals, leaves, autumn leaves, snow */
function paintLeaves(s){leafS=s;const g=leafC.getContext('2d');g.clearRect(0,0,8,8);const C=[['#f6b0cc','#fff0f4'],['#9ac850','#c8e870'],['#d8742a','#f0b040'],['#ffffff','#e8f0f8']][s];
  if(s===3){g.fillStyle=C[0];g.fillRect(2,2,4,4);g.fillStyle=C[1];g.fillRect(3,1,2,6);g.fillRect(1,3,6,2);}else{g.fillStyle=C[0];g.fillRect(1,3,5,3);g.fillStyle=C[1];g.fillRect(2,2,3,2);}if(leaves)leaves.material.map.needsUpdate=true;}

/* ================= LOOP ================= */
const tmpV=new THREE.Vector3();let bootT=performance.now(),fpsA=60,fpsT=0,envT=0,qT=0,qLow=0;GS.last=performance.now();
function update(dt){const T=U.time.value+=dt;
  let ix=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+pad.x,iz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+pad.z;
  if(GS.talking||shopOpen||GS.busy||bagOpen||monOpen||millOpen||GS.fishing||kitchenOpen||calOpen||lookOpen||nameOpen||jOpen||cine.on||acting()){ix=0;iz=0;}const sh=keys.ShiftLeft||keys.ShiftRight,run=((PREF.run!==false?!sh&&!(pad.x||pad.z):sh)||runBtn)&&GS.hunger>0;   /* Always run (Settings): Shift walks; off: Shift runs. Touch: push the stick to the edge */const l=Math.hypot(ix,iz);hero.moving=l>0;hero.run=run;hero.t+=dt;
  if(l>0){ix/=l;iz/=l;const sp=(run?5.6:3.3)*dt;tryMove(hero,hero.x+ix*sp,hero.z+iz*sp,.32);hero.dir=Math.abs(ix)>Math.abs(iz)?(ix>0?'right':'left'):(iz>0?'down':'up');}
  hero.y+=(groundH(hero.x,hero.z)-hero.y)*Math.min(1,dt*18);setFrame(hero);updHeroAct(dt);
  for(const n of GS.M.npcs){const here=npcHere(n);n.m.visible=n.sh.visible=here;if(!here)continue;n.t+=dt;if(n.talkT>0)n.talkT-=dt;
    if(n.walk){const held=n.talkT>0||(GS.talking&&GS.talking.name&&n.name.startsWith(GS.talking.name));if(held){if(GS.talking){}else if(n.walk.vid)addDelay(n.walk.vid,dt/42);else n.walk.delay=(n.walk.delay||0)+dt/42;n.moving=false;}   // stop and look at the hero while talking
      else{const p=walkerAt(n.walk);if(p){n.x=p.x;n.z=p.z;n.dir=p.dir;n.moving=true;}else if(!n.walk.vid)n.walk.delay=0;}}
    else if(GS.talking&&GS.talking.name===n.name){}else if(n.wander>0&&!(n.talkT>0)){if(n.moving){const dx=n.tx-n.x,dz=n.tz-n.z,d=Math.hypot(dx,dz),sp=(n.speed||1.4)*dt;
        if(d<.08){n.moving=false;n.wait=1.5+Math.random()*3.5;}else{const ok=tryMove(n,n.x+dx/d*Math.min(sp,d),n.z+dz/d*Math.min(sp,d),.3);if(!ok||Math.hypot(hero.x-n.x,hero.z-n.z)<.7){n.moving=false;n.wait=1;}
          n.dir=Math.abs(dx)>Math.abs(dz)?(dx>0?'right':'left'):(dz>0?'down':'up');}}
      else if((n.wait-=dt)<0){const a=Math.random()*6.283,r=Math.random()*n.wander;n.tx=n.home[0]+Math.cos(a)*r;n.tz=n.home[1]+Math.sin(a)*r;n.moving=true;}}
    else if(n.face&&!(n.talkT>0))n.dir=n.face;
    n.y=groundH(n.x,n.z);setFrame(n);}
  // petunjuk interaksi
  let hint='';if(!GS.talking&&!shopOpen&&!GS.busy&&!GS.fishing&&!kitchenOpen&&!calOpen){const n=nearNPC();if(n)hint=n.shop?'E · '+SHOPS[n.shop].title:'E · Talk';else{const o=nearInter();if(o)hint='E · '+o.label;else{const t=nearTree(),r=!t&&nearRock();if(t)hint=treeHint(t);else if(r)hint=rockHint(r);else if(TOOLS[GS.tool]==='rod'&&facingWater())hint='Space · Cast your line';}}const dc=nearDecor();if(dc)hint=(hint?hint+'   ':'')+decorHint(dc);}
  if(hint&&document.body.classList.contains('touch'))hint=hint.replace(/\bE · /g,'Act · ').replace(/\bSpace · /g,'Use · ');$('hint').textContent=hint;$('hint').classList.toggle('show',!!hint);
  // kursor petak ladang
  if(GS.M.id==='farm'&&GS.cursor){const [fx,fz]=facing(),i=fieldIdx(fx,fz);if(i>=0&&!GS.talking){GS.cursor.visible=true;let x0=i%FB.w,x1=x0,z0=Math.floor(i/FB.w),z1=z0;if(TOOLS[GS.tool]==='hoe')for(const j of hoeArea(i)){const x=j%FB.w,z=Math.floor(j/FB.w);x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
    GS.cursor.scale.set(x1-x0+1,z1-z0+1,1);GS.cursor.position.set(FB.x0+(x0+x1)/2+.5,.1,FB.z0+(z0+z1)/2+.5);GS.cursor.material.opacity=.7+.3*Math.sin(T*6);}else GS.cursor.visible=false;}
  // kamera
  GS.zoom+=(zoomT-GS.zoom)*Math.min(1,dt*5);const zv=Math.max(GS.zoom,GS.M.minZoom||0),dist=zv>=1?ZD[1]+(ZD[2]-ZD[1])*(zv-1):ZD[.5]+(ZD[1]-ZD[.5])*(zv-.5)/.5;
  const C=GS.M.cam;if(cine.on){tmpV.set(clampN(cine.x,C[0],C[1]),groundH(cine.x,cine.z)+.9,clampN(cine.z,C[2],C[3])-1.2);tgt.lerp(tmpV,1-Math.exp(-dt*cine.k));}   /* cutscene camera */
  else{const want=tmpV.set(clampN(hero.x,C[0],C[1]),hero.y+.9,clampN(hero.z,C[2],C[3])-1.2);tgt.lerp(want,1-Math.exp(-dt*5));}
  const pitch=THREE.MathUtils.degToRad(GS.M.pitch||25.5);camera.position.set(tgt.x,tgt.y+Math.sin(pitch)*dist,tgt.z+Math.cos(pitch)*dist);if(cine.shake){camera.position.x+=(Math.random()-.5)*cine.shake;camera.position.y+=(Math.random()-.5)*cine.shake;}camera.lookAt(tgt);camera.updateMatrixWorld();
  GS.sun.target.position.set(tgt.x,0,tgt.z-4);GS.sun.position.set(tgt.x-16,30,tgt.z+12);
  if(curSeason()!==leafS)paintLeaves(curSeason());storyTick();tickDelays();updOcclusion(dt);if(!GS.talking&&!cine.on)updTime(dt);updWorkers(dt);updForage();updVillagers(dt);updTrees(dt);updFishing(dt,T);updNight(T);leaves.visible=!GS.M.indoor;
  GS.M.anim(dt,T);updSmoke(GS.M,T,dt);updParticles(dt);
  {const p=leaves.geometry.attributes.position,a=p.array;for(let i=0;i<p.count;i++){a[i*3]+=(.6+Math.sin(T+i)*.4)*dt;a[i*3+1]-=(.35+(i%5)*.06)*dt;a[i*3+2]+=Math.sin(T*.8+i*1.3)*.4*dt;
      if(a[i*3+1]<tgt.y-1||Math.abs(a[i*3]-tgt.x)>18){a[i*3]=tgt.x-16+Math.random()*28;a[i*3+1]=tgt.y+3+Math.random()*7;a[i*3+2]=tgt.z-12+Math.random()*20;}}p.needsUpdate=true;}
  // audio lingkungan
  if((envT-=dt)<0){envT=.35;const wd=GS.M.waterD(hero.x,hero.z),w=clampN(1-wd/11,0,1);let td=99;for(const t of GS.M.trees){const d=Math.hypot(t[0]-hero.x,t[1]-hero.z);if(d<td)td=d;}
    const b=GS.M.indoor?.03:(.3+.7*clampN(1-(td-3)/14,0,1))*(1-night*.7);let cow=0,ch=0;{for(const c of GS.M.critters){if(c.kind!=='cow'&&c.kind!=='chick')continue;const d=Math.hypot(c.x-hero.x,c.z-hero.z);if(c.kind==='cow')cow=Math.max(cow,clampN(1-d/18,0,1));else ch=Math.max(ch,clampN(1-d/14,0,1));}}
    AudioSys.env(w,b,cow,ch);const id=GS.M.id;AudioSys.night(GS.M.mine||GS.M.indoor&&!id.startsWith('in:')?0:night,GS.M.mine?'cave':id.startsWith('in:')?'indoor':id==='forest'||id==='hollow'?'forest':id==='mountain'?'mountain':'field');}
  if(GS.toastT>0&&(GS.toastT-=dt)<=0)$('toast').classList.remove('show');
  // keluar peta
  if(!GS.busy&&GS.M.exit){const e=GS.M.exit();if(e)goMap(e[0],e[1],e[2]);}
  scene.fog.near=dist+14;scene.fog.far=dist+120;tmpV.set(tgt.x,1.6,GS.M.edgeZ).project(camera);BGU.uEdge.value=tmpV.y*.5+.5;BGU.uX.value=camera.position.x;BGU.uT.value=T;
  tmpV.set(hero.x,hero.y+.8,hero.z).project(camera);const fy=tmpV.y*.5+.5;
  const amt=tiltOn?(GS.zoom>=1?1.6+.8*(GS.zoom-1):1.2+.4*(GS.zoom-.5)/.5)*(GS.M.tilt??1)*(GS.lookTilt??1):0;const ca=cine.on?amt*.25:amt;for(const p of [tiltH,tiltV]){p.uniforms.focus.value=cine.on?.5:fy;p.uniforms.amount.value=ca;p.enabled=ca>0;}   /* cutscenes: focus on the middle of the screen, barely any blur */
  grade.uniforms.uT.value=T;grade.uniforms.uRay.value=GS.M.indoor?0:1-night;}
let warm=0;
function frame(now){requestAnimationFrame(frame);if(Battle.active){GS.last=now;return;}
  if(GS.title){GS.last=now;bootT=now;if(warm<3){warm++;composer.render(.016);}return;}   /* title screen: nothing moves; a few frames warm the shaders */
  if(setOpen){GS.last=now;return;}   /* settings: the game is paused */
  let dt=(now-GS.last)/1000;GS.last=now;if(dt>.1)dt=.1;if(dt<=0)return;
  if((qT+=dt)>3&&performance.now()-bootT>7000){qT=0;if(fpsA<40&&qLow<4){qLow++;
      if(qLow===1){GS.DPR=Math.min(GS.DPR,.8);renderer.setPixelRatio(GS.DPR);composer.setPixelRatio(GS.DPR);onResize();}
      else if(qLow===2){bloom.enabled=false;}
      else if(qLow===3){GS.sun.shadow.mapSize.set(1024,1024);if(GS.sun.shadow.map){GS.sun.shadow.map.dispose();GS.sun.shadow.map=null;}}
      else if(qLow===4){GS.DPR=.62;renderer.setPixelRatio(GS.DPR);composer.setPixelRatio(GS.DPR);onResize();}}}
  update(dt);if(postOn)composer.render(dt);else renderer.render(scene,camera);
  fpsA=fpsA*.95+(1/dt)*.05;if((fpsT+=dt)>.5){fpsT=0;$('fps').textContent=Math.round(fpsA)+' fps · quality '+Math.max(0,4-qLow);}}

/* ================= MULAI ================= */
async function boot(){initHouse();initVillagers();initLivestock();setRefreshHook(refreshToolIcons);initCooking();initMining();initExpeditions();setLoad('Painting materials…',.04);await tick();baseMaterials();GS.BARREL_M=[STD(TX(barrelTex(),1,1)),COL('#5a3a1e'),COL('#6a4424')];GS.CRATE_M=STD(TX(crateTex(),1,1));
  buildBG();
  GS.hemi=new THREE.HemisphereLight('#c8d8f4','#5a4a30',.95);scene.add(GS.hemi);
  GS.sun=new THREE.DirectionalLight('#ffe2b8',2.6);GS.sun.castShadow=true;GS.sun.shadow.mapSize.set(2048,2048);const S=GS.sun.shadow.camera;S.left=-30;S.right=30;S.top=30;S.bottom=-30;S.near=1;S.far=140;
  GS.sun.shadow.bias=-.0004;GS.sun.shadow.normalBias=.035;scene.add(GS.sun);scene.add(GS.sun.target);
  {const n=70,pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=(Math.random()-.5)*30;pos[i*3+1]=Math.random()*9;pos[i*3+2]=(Math.random()-.5)*30;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));leafC=cv(8,8);const lc=leafC;paintLeaves(curSeason());
    leaves=new THREE.Points(g,new THREE.PointsMaterial({map:TX(lc,null,null,{nomip:1}),size:.22,transparent:true,alphaTest:.4,depthWrite:false}));leaves.frustumCulled=false;scene.add(leaves);}
  initParticles();for(let i=0;i<3;i++){const pl=new THREE.PointLight('#ffb060',0,13,1.5);scene.add(pl);PLS.push(pl);}
  setHero(mkChar(HERO,0,13.5,{},scene));hero.dir='up';
  let hk=location.hash.slice(1),ngt=false;if(hk.startsWith('night-')){hk=hk.slice(6);ngt=true;}
  const sv=loadGame();storyInit(!!sv);applyRanchSizes(INTS);setSeasonTools();applyLook();warmActions();applyPrefs();if(ngt)GS.tmin=1275;
  const s0=SPOT[hk]||(sv&&sv.map.startsWith('mine:')?['mountain',MTN_ENTRY]:sv&&(BUILD[sv.map]||INTS[sv.map.slice(3)])?[sv.map,[sv.x,sv.z]]:null),id0=s0?s0[0]:'village';
  MAPS[id0]=await buildMap(id0);GS.M=MAPS[id0];buildPost();GS.ROOT=GS.M.group;
  if(s0){if(typeof s0[1]==='function')s0[1]=s0[1](GS.M);hero.x=s0[1][0];hero.z=s0[1][1];hero.y=GS.M.gh(hero.x,hero.z);hero.dir='down';tgt.set(hero.x,hero.y,hero.z);}
  addEventListener('hashchange',()=>{const sp=SPOT[location.hash.slice(1)];if(!sp)return;if(GS.M.id!==sp[0])goMap(sp[0],sp[1],'down');else{hero.x=sp[1][0];hero.z=sp[1][1];hero.y=GS.M.gh(hero.x,hero.z);tgt.set(hero.x,hero.y,hero.z);}});
  window.__ok=1;setZoom(2);hud();
  let fresh=false;try{fresh=!!sessionStorage.getItem('aeth-new');sessionStorage.removeItem('aeth-new');}catch(e){}
  titleReady({sv:!!sv,skip:!!SPOT[hk]||/notitle/.test(location.search)||fresh,start:()=>{setTimeout(showZone,400);setTimeout(()=>$('help').classList.add('hide'),16000);}});
  window.__vil={perf:async()=>{renderer.info.autoReset=false;renderer.info.reset();await new Promise(r=>setTimeout(r,2500));const i=renderer.info,fr=Math.max(1,i.render.frame);let meshes=0,inst=0,shadowCasters=0;scene.traverse(o=>{if(o.isMesh){meshes++;if(o.isInstancedMesh)inst++;if(o.castShadow)shadowCasters++;}});const r={framesSampled:fr,callsPerFrame:Math.round(i.render.calls/fr),trisPerFrame:Math.round(i.render.triangles/fr),geometries:i.memory.geometries,textures:i.memory.textures,meshes,instancedMeshes:inst,shadowCasters,dpr:GS.DPR};renderer.info.autoReset=true;return r;},coll:()=>GS.M.coll.map(c=>c.r!=null?["c",+c.cx.toFixed(1),+c.cz.toFixed(1),c.r]:["b",c.x0,c.x1,c.z0,c.z1]),eat,occ:()=>(GS.M.occB||[]).map(b=>[b.box.min.x,b.box.max.x,b.box.min.z,b.box.max.z,b.box.max.y,+b.f.toFixed(2)]),occT:()=>(GS.M.occT||[]).map(T=>Array.from(T.a.array).filter(v=>v>.05).length),hunger:v=>{if(v!=null)GS.hunger=v;return GS.hunger;},go:(x,z)=>{hero.x=x;hero.z=z;tgt.set(x,0,z);},map:()=>GS.M.id,goMap,zoom:setZoom,state:()=>({map:GS.M.id,x:hero.x,z:hero.z,y:hero.y,fps:Math.round(fpsA),inv:INV,day:GS.day,hs:HS}),battle:t=>startBattle({kind:t||'mochi',m:{},sh:{}}),bag:toggleBag,mon:toggleMon,save:saveGame,setJob,chief:chiefTalk,mill:openMill,time:v=>{if(v!=null)GS.tmin=v;return GS.tmin;},day:v=>{if(v!=null){GS.day=v;setSeasonTools();}return GS.day;},hunger:v=>{if(v!=null)GS.hunger=v;return GS.hunger;},quest:QUEST,dir:d=>{hero.dir=d;},use:useTool,tool:i=>{GS.tool=i;hud();},sleep,talk,
    trees:()=>GS.M.chop?GS.M.chop.list.map(t=>({key:t.key,kind:t.kind,x:t.x,z:t.z,down:t.key in TREES})):[],felled:()=>TREES,tilled:()=>FIELD.till.reduce((a,b)=>a+b,0),plant:(i,c,s)=>{FIELD.till[i]=1;FIELD.crop[i]=c;FIELD.stage[i]=s||1;},crops:()=>FIELD.crop.map((c,i)=>c?i+':'+c:'').filter(Boolean),tools:()=>TOOLS.join(','),house:()=>INV.house,decor:()=>INV.decor,furn:()=>INV.furn,place:placeFurn,pickUp,near:()=>{const d=nearDecor();return d&&d.rec.id;},buff:()=>buffActive(),
    wild:()=>GS.M.critters.map(c=>({kind:c.kind,vis:!c.away&&!c.dead&&(c.boss?!INV.bosses[c.kind]:true),boss:!!c.boss,dead:!!c.dead,x:c.x,z:c.z})),fishSpot:()=>GS.M.fishSpot||null,mine:()=>INV.mine,maps:()=>Object.keys(MAPS),spots:()=>({entry:GS.M.entry,down:GS.M.downSpot}),rocks:()=>GS.M.rocks?GS.M.rocks.map(r=>({kind:r.kind,x:r.x,z:r.z})):[],fishing:()=>GS.fishing&&{st:GS.fishing.st,fish:GS.fishing.fish,T:GS.fishing.T,P:GS.fishing.P,landed:GS.fishing.landed,a:Math.round(GS.fishing.a)},fishKey,
    friends:()=>Object.fromEntries(Object.keys(VILL).map(k=>[k,fr(k)])),forage:()=>GS.M.inter.filter(o=>o.forage).map(o=>({x:o.x,z:o.z,label:o.label})),addMon:(t,lv)=>{const m=mkMon(t,lv||3);m.aff=20;INV.mon.push(m);return INV.mon.length;},acting:()=>acting(),kitchen:openKitchen,cal:openCal,kst:kitchenState,finfo:()=>GS.M.forageInfo,npcs:()=>GS.M.npcs.map(n=>({name:n.name,vid:n.vid,x:n.x,z:n.z,here:npcHere(n)})),
    calm:()=>{for(const c of GS.M.critters)if(c.cool!=null)c.cool=9999;},forge:i=>{const r=forgeList()[i];return r&&forge(r)?(refreshToolIcons(),hud(),recipeName(r)):null;},forgeList:()=>forgeList().map(r=>recipeName(r)+(canForge(r)?'':' (missing)'))};
  bootT=GS.last=performance.now();requestAnimationFrame(frame);}
boot().catch(e=>{console.error(e);$('ltxt').textContent='Failed to load: '+e.message;});
