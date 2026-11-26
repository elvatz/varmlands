import {AudioSys} from './audio.js';
import {battleBG,cmdIcon,cropSpr,heroFace,hsh,itemIcon,monSpr} from '../art/art.js';
import {HERO,mirror} from '../art/chars.js';
/* ================= PERTARUNGAN TURN-BASED (gaya FFV, ATB mode tunggu) ================= */
export const MONS={
  mochi:{name:'Mochi',hp:26,atk:7,def:2,spd:5,exp:8,gold:12,food:'lobak',skill:{n:'Healing Jelly',mp:3,type:'heal',pow:18},desc:'A bouncy slime. Loves Turnips.'},
  jamoo:{name:'Jamoo',hp:34,atk:8,def:4,spd:3,exp:11,gold:16,food:'tomat',skill:{n:'Sleep Spores',mp:3,type:'sleep'},desc:'A walking mushroom. Loves Tomatoes.'},
  tanduk:{name:'Bunhorn',hp:30,atk:11,def:3,spd:8,exp:14,gold:20,food:'labu',skill:{n:'Headbutt',mp:3,type:'atk',pow:1.7},desc:'A horned rabbit. Loves Pumpkins.'},
  // W5 cave monsters (Old Mine)
  batto:{name:'Cave Bat',hp:24,atk:9,def:2,spd:10,exp:12,gold:18,food:'tomat',skill:{n:'Sonic Screech',mp:3,type:'sleep'},desc:'A fluttering cave bat. Loves Tomatoes.'},
  pebble:{name:'Pebblet',hp:42,atk:10,def:8,spd:3,exp:16,gold:26,food:'labu',skill:{n:'Rock Slam',mp:3,type:'atk',pow:1.8},desc:'A little rock golem. Loves Pumpkins.'},
  crab:{name:'Snapclaw',hp:34,atk:12,def:6,spd:6,exp:18,gold:30,food:'Minnow',skill:{n:'Bubble Shield',mp:3,type:'heal',pow:20},desc:'A crab from the underground pools. Loves Minnows.'}};
export const FOODN={lobak:'Turnip',tomat:'Tomato',labu:'Pumpkin',Minnow:'Minnow'};
export const CROPS=['lobak','tomat','labu'];
export function mkMon(type,lv){const B=MONS[type],k=1+.18*(lv-1);return{type,name:B.name,lv,exp:0,hp:Math.round(B.hp*k),mhp:Math.round(B.hp*k),mp:9,mmp:9,atk:Math.round(B.atk*k),def:Math.round(B.def*k),spd:B.spd};}
export const Battle=(()=>{
  let active=false,S=null,g,raf,done,last=0,O=null,panelC='';
  const el=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms)),sfx=k=>{try{AudioSys.sfx(k);}catch(e){}};
  const EPOS=[[92,84],[44,99],[136,106]],PPOS=[[236,86],[274,104]];const IC={};const ic=k=>IC[k]||(IC[k]=cmdIcon(k).toDataURL());let FACE=null;const MFACE={};
  const face=u=>u.kind==='hero'?(FACE||(FACE=heroFace().toDataURL())):(MFACE[u.type]||(MFACE[u.type]=monSpr(u.type,0).toDataURL()));
  let BG=null;const MS={},BGS={};
  function prep(){const bk=O.bg||'forest';BG=BGS[bk]||(BGS[bk]=battleBG(bk));for(const t in MONS)if(!MS[t])MS[t]={r:[monSpr(t,0),monSpr(t,1)],l:[mirror(monSpr(t,0)),mirror(monSpr(t,1))]};}
  const alive=u=>!u.gone&&u.ref.hp>0,foes=()=>S.U.filter(u=>u.side==='E'&&alive(u)),pals=()=>S.U.filter(u=>u.side==='P'&&alive(u));
  const eff=(u,k)=>u.ref[k]+(u.kind==='hero'?(O.bonus[k]||0):0);
  function fit(){const st=el('bstage'),w=Math.min(innerWidth,innerHeight*16/9);st.style.width=w+'px';st.style.height=w*9/16+'px';st.style.fontSize=Math.max(9,w/46)+'px';}
  function start(o){return new Promise(res=>{done=res;O=o;prep();active=true;g=el('bcv').getContext('2d');g.imageSmoothingEnabled=false;
    const U=[{side:'P',kind:'hero',ref:o.hero,pos:PPOS[0],atb:.45+Math.random()*.3}];
    if(o.partner&&o.partner.hp>0)U.push({side:'P',kind:'mon',type:o.partner.type,ref:o.partner,pos:PPOS[1],atb:.3+Math.random()*.3});
    o.enemies.forEach((m,i)=>U.push({side:'E',kind:'mon',type:m.type,ref:m,pos:EPOS[i],atb:Math.random()*.35}));
    for(const u of U){u.dx=0;u.blink=0;u.fade=0;u.sleep=0;u.defend=false;u.gone=false;u.hide=false;}
    S={U,t:0,busy:true,menu:null,over:false,fx:[],cap:[],exp:0,gold:0,cursor:null,orb:null};
    el('battle').classList.add('show');fit();addEventListener('resize',fit);addEventListener('keydown',onKey,true);
    const names=o.enemies.map(m=>m.name);say((names.length>1?names.length+' wild monsters appear!':'A wild '+names[0]+' appears!'));sfx('encounter');
    setTimeout(()=>{S.busy=false;say('');},1100);last=performance.now();raf=requestAnimationFrame(loop);});}
  function finish(r){active=false;cancelAnimationFrame(raf);removeEventListener('keydown',onKey,true);removeEventListener('resize',fit);el('battle').classList.remove('show');el('bmenu').classList.remove('show');el('bnums').innerHTML='';done(r);}
  function say(t){el('bmsg').textContent=t;el('bmsg').classList.toggle('show',!!t);}
  function num(u,txt,cls){const d=document.createElement('span');d.textContent=txt;d.className='n '+(cls||'');d.style.left=(u.pos[0]/320*100)+'%';d.style.top=((u.pos[1]-(u.kind==='hero'?54:50))/180*100)+'%';el('bnums').appendChild(d);setTimeout(()=>d.remove(),900);}
  function fx(u,type){S.fx.push({type,x:u.pos[0],y:u.pos[1]-(u.kind==='hero'?26:22),t:0});}
  function dmg(a,t,pow){let d=Math.round(eff(a,'atk')*(pow||1)*(.9+Math.random()*.25)-eff(t,'def')*.6);d=Math.max(1,d);if(t.defend)d=Math.max(1,Math.round(d/2));return d;}
  /* ---------- aksi ---------- */
  async function hit(a,t,pow,kind){a.dx=a.side==='P'?-16:16;a.act=.3;await wait(170);if(!alive(t)){a.dx=0;return;}
    const d=dmg(a,t,pow);t.ref.hp=Math.max(0,t.ref.hp-d);t.blink=.4;fx(t,kind||'slash');sfx(kind==='fire'?'fire':'hit');num(t,d);if(t.sleep&&Math.random()<.6)t.sleep=0;
    await wait(420);a.dx=0;if(t.ref.hp<=0){if(t.side==='E'){t.fade=.001;S.exp+=MONS[t.type].exp*t.ref.lv;S.gold+=MONS[t.type].gold;await wait(450);t.gone=true;}else{say(t.ref.name+' is down!');await wait(700);say('');}}}
  async function heal(a,t,amt){a.act=.3;fx(t,'heal');sfx('heal');const v=Math.min(amt,t.ref.mhp-t.ref.hp);t.ref.hp+=v;num(t,'+'+v,'g');await wait(600);}
  async function sleepSpell(a,t){a.act=.3;fx(t,'spore');sfx('fire');await wait(400);if(Math.random()<.75){t.sleep=2;num(t,'Zzz','b');}else num(t,'Miss','b');await wait(450);}
  async function throwFood(a,t,food){if(CROPS.includes(food))O.crops[food]--;else O.items[food]--;a.act=.3;S.orb={x0:a.pos[0]-8,y0:a.pos[1]-34,x1:t.pos[0],y1:t.pos[1]-20,t:0,food};sfx('whoosh');await wait(520);S.orb=null;
    const B=MONS[t.type];if(B.food!==food){fx(t,'heal');const v=Math.min(6,t.ref.mhp-t.ref.hp);t.ref.hp+=v;say(t.ref.name+' eats it… but is not impressed. (Loves '+FOODN[B.food]+')');await wait(1300);say('');return;}
    say(t.ref.name+' devours its favorite '+(FOODN[food]||food)+'!');fx(t,'heart');sfx('heal');await wait(700);
    if(!O.canCatch(S.cap.length)){say('Your monster party is full! (max 6)');await wait(1200);say('');return;}
    const p=Math.min(.97,.45+.5*(1-t.ref.hp/t.ref.mhp)+(t.sleep?.15:0));
    for(let i=0;i<3;i++){t.wig=.3;sfx('seed');await wait(430);}
    if(Math.random()<p){fx(t,'star');sfx('catch');say(t.ref.name+' became your friend!');t.fade=.001;await wait(900);t.gone=true;t.ref.hp=Math.max(t.ref.hp,Math.round(t.ref.mhp*.5));S.cap.push(t.ref);S.exp+=Math.round(MONS[t.type].exp*t.ref.lv*.6);say('');}
    else{say(t.ref.name+' is still wary… weaken it first, then try again.');sfx('deny');await wait(1200);say('');}}
  async function run(u,fn){closeMenu();S.busy=true;u.defend=false;await fn();u.atb=0;await check();S.busy=false;}
  async function check(){if(S.over)return;
    if(!foes().length){S.over=true;await wait(250);sfx('win');let t='Victory! EXP +'+S.exp+' · '+S.gold+' G';if(S.cap.length)t+=' · New friend: '+S.cap.map(m=>m.name).join(', ');say(t);
      menu('Victory',[{l:'Continue',fn:()=>finish({win:true,exp:S.exp,gold:S.gold,captured:S.cap})}],true);return;}
    if(!pals().length){S.over=true;sfx('lose');say('You fainted…');menu('Defeat',[{l:'Continue',fn:()=>finish({lose:true,exp:0,gold:0,captured:S.cap})}],true);}}
  async function enemyAct(u){S.busy=true;const B=MONS[u.type],P=pals();if(!P.length){S.busy=false;return;}const t=P[Math.random()*P.length|0];
    if(Math.random()<.28){const sk=B.skill;say(u.ref.name+': '+sk.n+'!');await wait(450);
      if(sk.type==='heal'){const w=foes().sort((a,b)=>a.ref.hp/a.ref.mhp-b.ref.hp/b.ref.mhp)[0];if(w.ref.hp<w.ref.mhp)await heal(u,w,sk.pow);else await hit(u,t,1);}
      else if(sk.type==='sleep')await sleepSpell(u,t);else await hit(u,t,sk.pow);say('');}
    else await hit(u,t,1);
    u.atb=0;await check();S.busy=false;}
  /* ---------- menu ---------- */
  function menu(title,items,root){S.menu=S.menu||{u:null};S.menu.items=items;S.menu.sel=Math.max(0,items.findIndex(i=>!i.dis));S.menu.root=!!root;S.menu.title=title;drawMenu();el('bmenu').classList.add('show');}
  function closeMenu(){S.menu=null;S.cursor=null;el('bmenu').classList.remove('show');}
  function drawMenu(){const M=S.menu,ul=el('bcmd');el('bttl').textContent=M.title;const pf=el('bface');if(M.u){pf.src=face(M.u);pf.style.display='';}else pf.style.display='none';ul.innerHTML='';ul.className=M.items.length>4?'two':'';M.items.forEach((it,i)=>{const li=document.createElement('li');li.className=(i===M.sel?'on ':'')+(it.dis?'dis':'');
      const im=document.createElement('img');im.src=ic(it.i||(it.l[0]==='\u2190'?'back':'dot'));im.alt='';li.appendChild(im);
      const a=document.createElement('span');a.textContent=it.l.replace('\u2190 ','');li.appendChild(a);if(it.r){const b=document.createElement('em');b.textContent=it.r;li.appendChild(b);}
      li.onclick=()=>{M.sel=i;pick();};li.onmouseenter=()=>{if(M.sel!==i){M.sel=i;drawMenu();}};ul.appendChild(li);});
    const it=M.items[M.sel];S.cursor=it&&it.t||null;}
  function pick(){const it=S.menu.items[S.menu.sel];if(!it||it.dis){sfx('deny');return;}sfx('ui');it.fn();}
  function back(){if(!S.menu||S.menu.root||!S.menu.u)return;sfx('ui');rootMenu(S.menu.u);}
  function targets(u,list,fn){menu('Choose target',list.map(t=>({l:t.ref.name+(t.side==='E'?' Lv'+t.ref.lv:''),i:t.side==='E'?'atk':'dot',r:t.side==='E'?Math.ceil(t.ref.hp/t.ref.mhp*100)+'%':t.ref.hp+'/'+t.ref.mhp,t,fn:()=>fn(t)})).concat([{l:'← Back',fn:()=>rootMenu(u)}]));}
  function rootMenu(u){S.menu={u};const hero=u.kind==='hero',it=[];
    it.push({l:'Attack',i:'atk',fn:()=>targets(u,foes(),t=>run(u,()=>hit(u,t,1)))});
    if(hero){it.push({l:'Skill',i:'skill',fn:()=>menu('Skill',[
        {l:'Flame Slash',i:'skill',r:'5 MP',dis:u.ref.mp<5,fn:()=>targets(u,foes(),t=>run(u,async()=>{u.ref.mp-=5;say('Flame Slash!');await hit(u,t,1.8,'fire');say('');}))},
        {l:'Heal',i:'skill',r:'4 MP',dis:u.ref.mp<4,fn:()=>targets(u,pals(),t=>run(u,async()=>{u.ref.mp-=4;say('Heal!');await heal(u,t,28);say('');}))},
        {l:'← Back',fn:()=>rootMenu(u)}])});
      it.push({l:'Item',i:'item',fn:()=>{const L=[];for(const [n,v] of [['Healing Potion',50],['Honey Bread',20]])L.push({l:n,i:'item',r:'×'+(O.items[n]||0),dis:!(O.items[n]>0),fn:()=>targets(u,pals(),t=>run(u,async()=>{O.items[n]--;say(n+'!');await heal(u,t,v);say('');}))});
        L.push({l:'← Back',fn:()=>rootMenu(u)});menu('Item',L);}});
      it.push({l:'Feed',i:'food',fn:()=>{const L=[];for(const k of CROPS)L.push({l:'Throw '+FOODN[k],i:'food',r:'×'+(O.crops[k]||0),dis:!(O.crops[k]>0),fn:()=>targets(u,foes(),t=>run(u,()=>throwFood(u,t,k)))});
        for(const k of O.fish||[])if(O.items[k]>0)L.push({l:'Throw '+k,i:'food',r:'×'+O.items[k],fn:()=>targets(u,foes(),t=>run(u,()=>throwFood(u,t,k)))});
        L.push({l:'← Back',fn:()=>rootMenu(u)});menu('Throw its favorite food',L);}});}
    else{const sk=MONS[u.type].skill;it.push({l:sk.n,i:'skill',r:sk.mp+' MP',dis:u.ref.mp<sk.mp,fn:()=>{const go=t=>run(u,async()=>{u.ref.mp-=sk.mp;say(sk.n+'!');if(sk.type==='heal')await heal(u,t,sk.pow);else if(sk.type==='sleep')await sleepSpell(u,t);else await hit(u,t,sk.pow);say('');});
        targets(u,sk.type==='heal'?pals():foes(),go);}});}
    it.push({l:'Defend',i:'def',fn:()=>run(u,async()=>{u.defend=true;num(u,'Defend','b');await wait(350);})});
    if(hero)it.push({l:'Flee',i:'run',fn:()=>run(u,async()=>{say('Trying to flee…');await wait(600);if(Math.random()<.75){S.over=true;sfx('whoosh');say('Got away!');await wait(700);finish({fled:true,exp:0,gold:0,captured:S.cap});}else{say('Couldn’t escape!');await wait(700);say('');}})});
    S.menu.u=u;menu(u.ref.name+"'s turn",it);S.menu.u=u;}
  function onKey(e){if(!active)return;e.stopImmediatePropagation();const M=S&&S.menu;if(['ArrowUp','ArrowDown','Space','Enter'].includes(e.code))e.preventDefault();if(!M)return;const n=M.items.length;
    if(n>4&&(e.code==='ArrowRight'||e.code==='KeyD')){M.sel=Math.min(n-1,M.sel+3);drawMenu();}else if(n>4&&(e.code==='ArrowLeft'||e.code==='KeyA')){M.sel=Math.max(0,M.sel-3);drawMenu();}else if(e.code==='ArrowUp'||e.code==='KeyW'){M.sel=(M.sel+n-1)%n;drawMenu();}else if(e.code==='ArrowDown'||e.code==='KeyS'){M.sel=(M.sel+1)%n;drawMenu();}
    else if(['Enter','Space','KeyE','KeyF'].includes(e.code))pick();else if(['Escape','Backspace','KeyQ','KeyX'].includes(e.code))back();}
  /* ---------- gambar ---------- */
  function unitDraw(u,i){if(u.gone||u.hide)return;if(u.blink>0&&Math.floor(u.blink*16)%2)return;let x=u.pos[0]+u.dx+(u.wig>0?Math.sin(u.wig*40)*2:0),y=u.pos[1];g.globalAlpha=u.fade>0?Math.max(0,1-u.fade/.45):1;
    g.fillStyle='rgba(10,20,30,.3)';g.beginPath();g.ellipse(x,y,u.kind==='hero'?11:17,u.kind==='hero'?3.5:4.5,0,0,6.283);g.fill();
    if(u.kind==='hero'){const dead=u.ref.hp<=0,fr=u.act>0||u.dx?HERO.left.walk[Math.floor(S.t*10)%4]:HERO.left.idle[Math.floor(S.t*1.6)%2];
      if(dead){g.save();g.translate(x,y-6);g.rotate(-Math.PI/2);g.drawImage(HERO.left.idle[0],-25,-16);g.restore();}else g.drawImage(fr,Math.round(x-16),Math.round(y-50));}
    else{const dead=u.ref.hp<=0&&u.side==='P',fr=MS[u.type][u.side==='E'?'r':'l'][u.sleep?0:Math.floor(S.t*3+i)%2];
      if(dead){g.globalAlpha=.45;g.drawImage(fr,Math.round(x-24),Math.round(y-30),48,30);}else g.drawImage(fr,Math.round(x-24),Math.round(y-47));}
    g.globalAlpha=1;if(u.sleep&&alive(u)){g.fillStyle='#fff';g.font='bold 9px monospace';g.fillText('z',x+10,y-42-Math.sin(S.t*3)*2);g.fillText('Z',x+16,y-50-Math.sin(S.t*3+1)*2);}
    if(u.defend&&alive(u)){g.strokeStyle='rgba(160,220,255,.8)';g.lineWidth=1;g.beginPath();g.arc(x+(u.side==='P'?-12:12),y-18,10,u.side==='P'?2:-1.14,u.side==='P'?4.28:1.14);g.stroke();}}
  function draw(dt){g.drawImage(BG,0,0);const L=S.U.map((u,i)=>[u,i]).sort((a,b)=>a[0].pos[1]-b[0].pos[1]);for(const [u,i] of L){if(u.blink>0)u.blink-=dt;if(u.fade>0)u.fade+=dt;if(u.act>0)u.act-=dt;if(u.wig>0)u.wig-=dt;unitDraw(u,i);}
    if(S.cursor&&alive(S.cursor)){const u=S.cursor,b=Math.sin(S.t*8)*2,x=u.pos[0]+(u.side==='E'?30+b:(u.kind==='hero'?-22:-30)-b),y=u.pos[1]-22;g.fillStyle='#fff';g.strokeStyle='#1d1626';g.beginPath();
      if(u.side==='E'){g.moveTo(x-7,y);g.lineTo(x,y-5);g.lineTo(x,y+5);}else{g.moveTo(x+7,y);g.lineTo(x,y-5);g.lineTo(x,y+5);}g.closePath();g.fill();g.stroke();}
    if(S.orb){const o=S.orb;o.t=Math.min(1,o.t+dt/.5);const x=o.x0+(o.x1-o.x0)*o.t,y=o.y0+(o.y1-o.y0)*o.t-Math.sin(o.t*Math.PI)*34;g.save();g.translate(x,y);g.rotate(o.t*9);g.drawImage(CROPS.includes(o.food)?cropSpr(o.food,3):itemIcon(o.food),-8,-12);g.restore();}
    S.fx=S.fx.filter(f=>(f.t+=dt)<.55);for(const f of S.fx){const k=f.t/.55;
      if(f.type==='slash'){g.strokeStyle='#fff';g.lineWidth=2;for(let i=0;i<3;i++){const o=(i-1)*6;g.globalAlpha=1-k;g.beginPath();g.moveTo(f.x-12+k*8+o,f.y-12+k*8);g.lineTo(f.x-2+k*14+o,f.y-2+k*14);g.stroke();}}
      else if(f.type==='fire'){for(let i=0;i<8;i++){const a=i*.8+k*3,r=4+k*14;g.globalAlpha=1-k;g.fillStyle=i%2?'#ffb040':'#ff5a2a';g.fillRect(f.x+Math.cos(a)*r-2,f.y+Math.sin(a)*r*.7-2-k*8,4,4);}}
      else if(f.type==='heal'||f.type==='heart'){g.fillStyle=f.type==='heart'?'#ff7a9a':'#8cf0a0';for(let i=0;i<6;i++){const x=f.x-12+i*5,y=f.y+8-k*26-(i%3)*5;g.globalAlpha=1-k;g.fillRect(x,y-2,1,5);g.fillRect(x-2,y,5,1);}}
      else if(f.type==='spore'){g.fillStyle='#c8a0e8';for(let i=0;i<10;i++){g.globalAlpha=1-k;g.fillRect(f.x-14+hsh(i,1,3)*28,f.y-16+hsh(i,2,3)*26+k*8,2,2);}}
      else if(f.type==='star'){g.fillStyle='#fff3a0';for(let i=0;i<8;i++){const a=i*.785,r=6+k*22;g.globalAlpha=1-k;g.fillRect(f.x+Math.cos(a)*r-1,f.y+Math.sin(a)*r-1,3,3);}}}
    g.globalAlpha=1;}
  function panel(){let h='';
    for(const u of S.U){if(u.side!=='E'||u.gone||u.fade>0)continue;const r=u.ref,p=Math.max(0,r.hp/r.mhp);h+='<div class="tag" style="left:'+(u.pos[0]/320*100)+'%;top:'+((u.pos[1]-58)/180*100)+'%"><b>'+r.name+'</b><i>Lv'+r.lv+'</i><u><s style="width:'+Math.round(p*100)+'%"></s></u></div>';}
    h+='<div id="bpa">';
    for(const u of S.U.filter(u=>u.side==='P')){const r=u.ref,act=S.menu&&S.menu.u===u,hp=Math.max(0,r.hp/r.mhp);
      h+='<div class="card'+(act?' act':'')+(r.hp<=0?' ko':'')+'"><img src="'+face(u)+'" alt=""><div><p><b>'+r.name+'</b><i>Lv'+r.lv+'</i>'+(u.sleep?'<em>asleep</em>':u.defend?'<em>defending</em>':'')+'</p>'+
        '<u class="hp'+(hp<.3?' low':'')+'"><s style="width:'+Math.round(hp*100)+'%"></s><span>HP '+r.hp+'/'+r.mhp+'</span></u><u class="mp"><s style="width:'+Math.round(r.mp/r.mmp*100)+'%"></s><span>MP '+r.mp+'</span></u>'+
        '<u class="atb'+(u.atb>=1?' f':'')+'"><s style="width:'+Math.round(u.atb*100)+'%"></s></u></div></div>';}
    h+='</div>';if(h!==panelC){panelC=h;el('bwin').innerHTML=h;}}
  function loop(t){if(!active)return;raf=requestAnimationFrame(loop);const dt=Math.max(0,Math.min(.05,(t-last)/1000));last=t;S.t+=dt;
    if(!S.busy&&!S.menu&&!S.over){for(const u of S.U)if(alive(u))u.atb=Math.min(1,u.atb+(u.ref.spd+4)/24*dt);
      const r=S.U.filter(u=>alive(u)&&u.atb>=1).sort((a,b)=>b.ref.spd-a.ref.spd)[0];
      if(r){if(r.sleep>0){r.sleep--;r.atb=0;num(r,'Zzz','b');S.busy=true;setTimeout(()=>{if(S)S.busy=false;},500);}else if(r.side==='P'){sfx('ui');rootMenu(r);}else enemyAct(r);}}
    draw(dt);panel();}
  return{start,get active(){return active;}};
})();
