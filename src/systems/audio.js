/* ================= AUDIO: musik pedesaan + suara alam + SFX (Web Audio, tanpa file) ================= */
export const AudioSys=(()=>{
  let ctx=null,master,music,wetM,natV,nat,sfxB,revIn,on=true,started=false;const vol={mus:1,sfx:1,amb:1};let musBase=.55,ducked=false;
  let waterG,water2G,windG,birdLevel=.5,waterLevel=0,animal={cow:0,chick:0};
  const KS={};let noiseBuf;
  const mtof=m=>440*Math.pow(2,(m-69)/12);
  function mkNoise(){const n=ctx.sampleRate*2,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;return b;}
  function mkIR(sec,decay){const n=Math.floor(ctx.sampleRate*sec),b=ctx.createBuffer(2,n,ctx.sampleRate);
    for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let lp=0;for(let i=0;i<n;i++){const t=i/n;lp=lp*.6+(Math.random()*2-1)*.4;d[i]=lp*Math.pow(1-t,decay)*(i<ctx.sampleRate*.012?i/(ctx.sampleRate*.012):1);}}return b;}
  /* gitar akustik: Karplus-Strong dirender sekali per nada */
  function ksBuf(m){if(KS[m])return KS[m];const sr=ctx.sampleRate,f=mtof(m),N=Math.max(2,Math.round(sr/f)),T60=m<50?3.4:2.6,len=Math.floor(sr*T60),out=new Float32Array(len),w=new Float32Array(N);
    for(let i=0;i<N;i++)w[i]=Math.random()*2-1;for(let p=0;p<2;p++)for(let i=1;i<N;i++)w[i]=(w[i]+w[i-1])*.5; // petikan lembut (nylon)
    const rho=Math.pow(.001,1/(f*T60));let idx=0,body=0;
    for(let t=0;t<len;t++){const a=w[idx],b=w[(idx+1)%N];w[idx]=(a+b)*.5*rho;idx=(idx+1)%N;body=body*.55+a*.45;out[t]=body*(t<40?t/40:1);}
    const b=ctx.createBuffer(1,len,sr);b.getChannelData(0).set(out);KS[m]=b;return b;}
  function pluck(m,t,v,pan){const s=ctx.createBufferSource();s.buffer=ksBuf(m);const g=ctx.createGain();g.gain.value=v;const p=ctx.createStereoPanner();p.pan.value=pan||0;
    s.connect(g);g.connect(p);p.connect(gtrBus);s.start(t);s.stop(t+3.5);}
  /* seruling: sinus + harmonik + desah napas + vibrato */
  function flute(m,t,dur,v){const f=mtof(m),g=ctx.createGain(),o1=ctx.createOscillator(),o2=ctx.createOscillator(),o3=ctx.createOscillator(),g2=ctx.createGain(),g3=ctx.createGain();
    o1.frequency.value=f;o2.frequency.value=f*2;o3.frequency.value=f*3;g2.gain.value=.22;g3.gain.value=.06;o2.type='sine';
    const lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=5.2;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(f*.007,t+Math.min(.5,dur*.6));lfo.connect(lg);
    for(const o of [o1,o2,o3])lg.connect(o.frequency);
    const nb=ctx.createBufferSource();nb.buffer=noiseBuf;nb.loop=true;const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=f*2;bp.Q.value=1.4;const ng=ctx.createGain();
    ng.gain.setValueAtTime(0,t);ng.gain.linearRampToValueAtTime(.09*v,t+.05);ng.gain.linearRampToValueAtTime(.025*v,t+.25);ng.gain.linearRampToValueAtTime(0,t+dur+.2);
    const a=Math.min(.14,dur*.3),r=.28;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16*v,t+a);g.gain.setValueAtTime(.16*v,t+Math.max(a,dur-.05));g.gain.linearRampToValueAtTime(.13*v,t+dur);g.gain.linearRampToValueAtTime(0,t+dur+r);
    o1.connect(g);o2.connect(g2);g2.connect(g);o3.connect(g3);g3.connect(g);nb.connect(bp);bp.connect(ng);ng.connect(fluteBus);g.connect(fluteBus);
    const end=t+dur+r+.05;for(const o of [o1,o2,o3,lfo]){o.start(t);o.stop(end);}nb.start(t,Math.random());nb.stop(end);}
  let gtrBus,fluteBus,padBus,tBus,epG,epW,revN;
  /* music level (dry + its reverb send) follows the mode/night base and the player's music volume */
  function musTo(b,at,tc){musBase=b;if(!ctx)return;const v=b*vol.mus;music.gain.setTargetAtTime(v,at,tc);wetM.gain.setTargetAtTime(v*1.6,at,tc);}
  /* Each music "epoch" (field / battle) has its own buses so notes scheduled ahead can be silenced when the mode changes. */
  function mkEpoch(){const old=[epG,epW],t=ctx.currentTime;old.forEach(o=>{if(o){o.gain.cancelScheduledValues(t);o.gain.setTargetAtTime(0,t,.03);setTimeout(()=>{try{o.disconnect();}catch(_){}} ,6000);}});
    epG=ctx.createGain();epG.connect(music);epW=ctx.createGain();epW.connect(wetM);
    gtrBus=ctx.createGain();const gl=ctx.createBiquadFilter();gl.type='lowpass';gl.frequency.value=3800;gtrBus.connect(gl);gl.connect(epG);const gs=ctx.createGain();gs.gain.value=.35;gl.connect(gs);gs.connect(epW);
    fluteBus=ctx.createGain();fluteBus.connect(epG);const fs=ctx.createGain();fs.gain.value=.7;fluteBus.connect(fs);fs.connect(epW);
    tBus=ctx.createGain();tBus.connect(epG);const tsn=ctx.createGain();tsn.gain.value=.6;tBus.connect(tsn);tsn.connect(epW);
    padBus=ctx.createGain();const pl=ctx.createBiquadFilter();pl.type='lowpass';pl.frequency.value=900;padBus.connect(pl);pl.connect(epG);pl.connect(epW);}
  /* ---------- komposisi: D mayor, 68 bpm ---------- */
  const BPM=68,BEAT=60/BPM;
  const CH={D:[50,57,62,66],Bm:[47,54,59,62],G:[43,50,55,59],A:[45,52,57,61],Fm:[42,49,54,57],Em:[40,47,52,55]};
  const INTRO=['D','Bm','G','A'],SONG=['D','Bm','G','A','D','Fm','G','A','Bm','G','D','A','G','A','D','D'],OUTRO=['G','A','Em','A'];
  const MEL=[[[66,1.5],[64,.5],[62,1],[66,1]],[[71,2],[69,1],[66,1]],[[67,1.5],[69,.5],[71,1],[74,1]],[[73,2],[69,2]],
    [[74,1.5],[73,.5],[69,1],[66,1]],[[69,1],[73,1],[69,2]],[[71,1.5],[69,.5],[67,1],[71,1]],[[69,3],[0,1]],
    [[78,1.5],[76,.5],[74,1],[71,1]],[[74,2],[71,1],[67,1]],[[69,1.5],[71,.5],[69,1],[66,1]],[[64,1],[69,1],[73,2]],
    [[71,1.5],[74,.5],[71,1],[67,1]],[[69,1.5],[71,.5],[73,1],[76,1]],[[74,4]],[[0,4]]];
  const PLAN=[];INTRO.forEach(c=>PLAN.push({c}));SONG.forEach((c,i)=>PLAN.push({c,m:MEL[i]}));OUTRO.forEach(c=>PLAN.push({c}));SONG.forEach((c,i)=>PLAN.push({c,m:MEL[i],v:1}));PLAN.push({c:'D',end:1},{c:'D',rest:1});
  const PAT=[0,1,2,3,2,1,3,2],ACC=[1,.55,.7,.6,.75,.5,.65,.55];
  let bar=0,nextBar=0;
  function schedBar(t){const P=PLAN[bar%PLAN.length],ch=CH[P.c];
    if(P.rest){}else if(P.end){[0,1,2,3].forEach((k,i)=>pluck(ch[k]+(k?12:0),t+i*.035,.5));}
    else for(let i=0;i<8;i++){const k=PAT[i],m=ch[k]+(k===0?0:12),tt=t+i*BEAT/2+(Math.random()-.5)*.012;pluck(m,tt,.34*ACC[i]*(i===0?1.25:1),k===0?-.15:.12);}
    if(P.m){let tt=t;for(const [n,b] of P.m){const d=b*BEAT;if(n){const orn=P.v&&b>=1.5&&Math.random()<.35;if(orn){flute(n+14,tt,.09,.7);flute(n+12,tt+.09,d-.12,.95);}else flute(n+12,tt,d-.06,.95);}tt+=d;}}
    // pad senar lembut
    const pg=ctx.createGain();pg.gain.setValueAtTime(0,t);pg.gain.linearRampToValueAtTime(.022,t+1.2);pg.gain.linearRampToValueAtTime(0,t+BEAT*4+.6);pg.connect(padBus);
    for(const k of [1,2,3]){const o=ctx.createOscillator();o.type='triangle';o.frequency.value=mtof(ch[k]);o.detune.value=(k-2)*6;o.connect(pg);o.start(t);o.stop(t+BEAT*4+.8);}
    bar++;}
  /* ---------- title theme: a gentle waltz in F major, 76 bpm – harp, strings, flute, cello, celesta ---------- */
  const TB=60/76;
  const TC={F:{b:41,n:[57,60,65]},CE:{b:40,n:[55,60,64]},Dm:{b:38,n:[57,62,65]},Am:{b:45,n:[57,60,64]},Bb:{b:46,n:[58,62,65]},FA:{b:45,n:[57,60,65]},Gm:{b:43,n:[58,62,67]},C:{b:36,n:[55,60,64]},C7:{b:36,n:[58,60,64]}};
  const MA=[[[81,2],[79,.5],[77,.5]],[[76,1.5],[77,.5],[79,1]],[[77,2],[74,1]],[[76,3]],[[74,1],[77,1],[82,1]],[[81,2],[77,1]],[[79,1.5],[77,.5],[74,1]],[[79,3]]],
    MA2=[[[81,2],[79,.5],[77,.5]],[[76,1.5],[77,.5],[79,1]],[[81,1],[84,1.5],[82,.5]],[[81,3]],[[82,1.5],[81,.5],[79,1]],[[79,1],[76,1],[72,1]],[[77,3]],[[0,3]]],
    MB=[[[86,2],[84,1]],[[82,1.5],[84,.5],[86,1]],[[84,2],[81,1]],[[79,3]],[[81,1],[84,1],[89,1]],[[86,2],[82,1]],[[84,1],[82,1],[79,1]],[[79,1.5],[76,.5],[79,1]]];
  const TPLAN=[];{const sec=(cs,s,mel)=>cs.forEach((c,i)=>TPLAN.push({c,s,m:mel&&mel[i]}));
    sec(['F','Dm','Bb','C'],'i');sec(['F','CE','Dm','Am','Bb','FA','Gm','C'],'a',MA);sec(['F','CE','Dm','Am','Bb','C','F','F'],'a2',MA2);
    sec(['Dm','Bb','F','C','Dm','Bb','Gm','C7'],'b',MB);sec(['F','CE','Dm','Am','Bb','C','F','F'],'a3',MA2);sec(['Bb','C','F','F'],'o');}
  let tbar=0;
  function harp(m,t,v,pan){const f=mtof(m),g=ctx.createGain(),p=ctx.createStereoPanner(),lp=ctx.createBiquadFilter(),dec=m<55?3.4:m<70?2.6:1.9;p.pan.value=pan||0;
    lp.type='lowpass';lp.frequency.setValueAtTime(Math.min(9000,f*9),t);lp.frequency.exponentialRampToValueAtTime(Math.max(500,f*2.4),t+1.1);
    for(const [r,ty,a] of [[1,'triangle',.55],[1.003,'sine',.45],[2,'sine',.16],[3,'sine',.05]]){const o=ctx.createOscillator(),og=ctx.createGain();o.type=ty;o.frequency.value=f*r;og.gain.value=a;o.connect(og);og.connect(g);o.start(t);o.stop(t+dec+.1);}
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(v*.35,t+.2);g.gain.exponentialRampToValueAtTime(.0004,t+dec);g.connect(lp);lp.connect(p);p.connect(tBus);}
  function strings(notes,t,dur,v,bright){const g=ctx.createGain(),lp=ctx.createBiquadFilter(),lfo=ctx.createOscillator(),lg=ctx.createGain(),a=Math.min(1.1,dur*.45),r=1.5,end=t+dur+r+.05;
    lp.type='lowpass';lp.frequency.value=bright?1900:1150;lp.Q.value=.4;lfo.frequency.value=4.6+Math.random()*.6;lg.gain.value=5;lfo.connect(lg);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,t+dur);g.gain.linearRampToValueAtTime(0,t+dur+r);
    notes.forEach((m,i)=>{for(const d of [-7,7]){const o=ctx.createOscillator(),p=ctx.createStereoPanner();o.type='sawtooth';o.frequency.value=mtof(m);o.detune.value=d+(Math.random()-.5)*4;lg.connect(o.detune);p.pan.value=(d<0?-1:1)*(.25+i*.15);o.connect(p);p.connect(lp);o.start(t);o.stop(end);}});
    lp.connect(g);g.connect(tBus);lfo.start(t);lfo.stop(end);}
  function cello(m,t,dur,v){const f=mtof(m),o=ctx.createOscillator(),o2=ctx.createOscillator(),og=ctx.createGain(),lp=ctx.createBiquadFilter(),g=ctx.createGain();o.type='sawtooth';o.frequency.value=f;o2.type='sine';o2.frequency.value=f;og.gain.value=1.4;
    lp.type='lowpass';lp.frequency.value=560;lp.Q.value=.7;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.3);g.gain.linearRampToValueAtTime(v*.8,t+dur);g.gain.linearRampToValueAtTime(0,t+dur+.7);
    o.connect(lp);o2.connect(og);og.connect(lp);lp.connect(g);g.connect(tBus);for(const x of [o,o2]){x.start(t);x.stop(t+dur+.8);}}
  function bell(m,t,v,pan){const f=mtof(m),p=ctx.createStereoPanner();p.pan.value=pan||0;p.connect(tBus);
    for(const [r,a,d] of [[1,1,1.7],[2,.3,.9],[3.01,.1,.5],[4.2,.05,.3]]){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f*r;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*a,t+.003);g.gain.exponentialRampToValueAtTime(.0003,t+d);o.connect(g);g.connect(p);o.start(t);o.stop(t+d+.05);}}
  function schedTitle(t){if(tbar>=TPLAN.length)tbar=4;const P=TPLAN[tbar],C=TC[P.c],s=P.s,BAR=TB*3,last=tbar===TPLAN.length-1,soft=s==='i'||s==='o';
    if(last)[C.b+12,C.n[0],C.n[1],C.n[2],C.n[0]+12,C.n[1]+12,C.n[2]+12].forEach((m,i)=>harp(m,t+i*.085,.15,-.35+i*.11));
    else[C.b+12,C.n[0],C.n[1],C.n[2],C.n[0]+12,C.n[1]].forEach((m,i)=>harp(m,t+i*TB/2+(Math.random()-.5)*.012,(i?.11:.16)*(soft?1.1:1),i%2?.28:-.22));
    strings(C.n,t,last?BAR*1.6:BAR,s==='b'?.017:s==='a3'?.016:s==='i'?.009:.012,s==='b'||s==='a3');
    if(s==='a3')strings([C.n[2]+12],t,BAR,.007,true);
    if(!(s==='i'&&tbar<2))cello(C.b,t,BAR*(last?1.5:.94),soft?.04:.055);
    if(P.m){let tt=t;for(const [n,b] of P.m){const d=b*TB;if(n){flute(n,tt,d-.05,s==='b'?1:.88);if(s==='b')strings([n-12],tt,d-.08,.005,true);}tt+=d;}}
    if(s==='b'||s==='a3')bell(C.n[2]+24,t,.045,.3);if(s==='a3')bell(C.n[1]+24,t+TB*2,.03,-.3);
    if(soft&&!last)[C.n[0]+24,C.n[1]+24,C.n[2]+24].forEach((m,i)=>bell(m,t+TB*1.5+i*TB/2,.026,(i-1)*.4));
    tbar++;}
  /* musik tempur: 138 bpm, Bm–G–A–F#m */
  let mode='field';const BB=60/138,BCH=['Bm','G','A','Fm'],BRIFF={Bm:[74,78,81,78,76,78,74,71],G:[74,79,83,79,78,79,74,71],A:[73,76,81,76,78,76,73,69],Fm:[73,78,81,78,76,78,73,69]};
  function drum(t,snare){const s=ctx.createBufferSource();s.buffer=noiseBuf;const f=ctx.createBiquadFilter(),g=ctx.createGain();f.type=snare?'bandpass':'lowpass';f.frequency.value=snare?1800:160;g.gain.setValueAtTime(snare?.1:.3,t);g.gain.exponentialRampToValueAtTime(.0005,t+(snare?.09:.14));s.connect(f);f.connect(g);g.connect(epG);s.start(t,Math.random());s.stop(t+.16);
    if(!snare){const o=ctx.createOscillator(),g2=ctx.createGain();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(48,t+.1);g2.gain.setValueAtTime(.3,t);g2.gain.exponentialRampToValueAtTime(.0005,t+.13);o.connect(g2);g2.connect(epG);o.start(t);o.stop(t+.14);}}
  function schedBattle(t){const c=BCH[bar%4],ch=CH[c],rf=BRIFF[c],second=(bar>>2)%2;
    for(let i=0;i<8;i++){const tt=t+i*BB/2;if(i%2===0){pluck(ch[0],tt,.42,-.1);drum(tt,i%4===2);}else{pluck(ch[2]+12,tt,.22,.15);pluck(ch[3]+12,tt+.012,.2,.15);}
      const n=rf[second?(7-i):i];if(!(second&&i===7))flute(n+12,tt,BB/2-.04,.75);}
    bar++;}
  function setMode(m){if(m===mode)return;mode=m;bar=0;tbar=0;if(!ctx)return;mkEpoch();const t=ctx.currentTime;for(const g of [music,wetM])g.gain.cancelScheduledValues(t);musTo(0,t,.05);musTo(m==='battle'?.5:.55,t+.45,.08);nextBar=t+.5;}
  function tick(){if(!ctx||!on)return;const now=ctx.currentTime;while(nextBar<now+1.6){if(nextBar<now)nextBar=now+.05;if(mode==='battle'){schedBattle(nextBar);nextBar+=BB*4;}else if(mode==='title'){schedTitle(nextBar);nextBar+=TB*3;}else{schedBar(nextBar);nextBar+=BEAT*4;}}}
  /* ---------- suara alam ---------- */
  function noiseLoop(dest,type,freq,q){const s=ctx.createBufferSource();s.buffer=noiseBuf;s.loop=true;const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;if(q)f.Q.value=q;s.connect(f);f.connect(dest);s.start();return f;}
  function chirp(){if(!ctx||!on||birdLevel<.02)return;const t=ctx.currentTime+.02,p=ctx.createStereoPanner();p.pan.value=Math.random()*1.6-.8;p.connect(nat);
    const type=Math.random(),base=2400+Math.random()*1800,n=type<.4?3+(Math.random()*5|0):type<.75?2:8;const vol=.05*birdLevel*(.5+Math.random()*.6);
    for(let i=0;i<n;i++){const st=t+i*(type<.75?.13+Math.random()*.05:.055),o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';
      const up=Math.random()<.5;o.frequency.setValueAtTime(base*(up?.85:1.15),st);o.frequency.exponentialRampToValueAtTime(base*(up?1.25:.8),st+.07);
      g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(vol,st+.012);g.gain.exponentialRampToValueAtTime(.0005,st+.09);o.connect(g);g.connect(p);o.start(st);o.stop(st+.1);}}
  function moo(){if(!ctx||!on)return;const t=ctx.currentTime+.02,o=ctx.createOscillator(),f=ctx.createBiquadFilter(),f2=ctx.createBiquadFilter(),g=ctx.createGain();o.type='sawtooth';
    o.frequency.setValueAtTime(118,t);o.frequency.linearRampToValueAtTime(128,t+.3);o.frequency.linearRampToValueAtTime(92,t+1.3);f.type='lowpass';f.frequency.value=700;f2.type='bandpass';f2.frequency.setValueAtTime(380,t);f2.frequency.linearRampToValueAtTime(620,t+.5);f2.Q.value=2;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.09*animal.cow,t+.15);g.gain.linearRampToValueAtTime(0,t+1.4);o.connect(f);f.connect(f2);f2.connect(g);g.connect(nat);o.start(t);o.stop(t+1.5);}
  function cluck(){if(!ctx||!on)return;const t=ctx.currentTime+.02,n=2+(Math.random()*4|0);for(let i=0;i<n;i++){const st=t+i*.11,o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();o.type='square';
      o.frequency.setValueAtTime(700+Math.random()*250,st);o.frequency.exponentialRampToValueAtTime(420,st+.06);f.type='bandpass';f.frequency.value=1100;f.Q.value=3;g.gain.setValueAtTime(.05*animal.chick,st);g.gain.exponentialRampToValueAtTime(.0005,st+.08);
      o.connect(f);f.connect(g);g.connect(nat);o.start(st);o.stop(st+.09);}}
  /* ---------- SFX ---------- */
  function sfx(k){if(!ctx||!on)return;const t=ctx.currentTime+.005;const env=(g,a,peak,d)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0005,t+d);};
    const nz=(type,f0,f1,dur,peak,q,dest)=>{const s=ctx.createBufferSource();s.buffer=noiseBuf;const f=ctx.createBiquadFilter();f.type=type;f.frequency.setValueAtTime(f0,t);if(f1)f.frequency.exponentialRampToValueAtTime(f1,t+dur);if(q)f.Q.value=q;const g=ctx.createGain();env(g,.004,peak,dur);s.connect(f);f.connect(g);g.connect(dest||sfxB);s.start(t,Math.random());s.stop(t+dur+.02);};
    const tone=(type,f0,f1,dur,peak,dt)=>{const o=ctx.createOscillator(),g=ctx.createGain(),st=t+(dt||0);o.type=type;o.frequency.setValueAtTime(f0,st);if(f1)o.frequency.exponentialRampToValueAtTime(f1,st+dur);g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(peak,st+.004);g.gain.exponentialRampToValueAtTime(.0005,st+dur);o.connect(g);g.connect(sfxB);o.start(st);o.stop(st+dur+.02);};
    if(k==='rumble'){const s=ctx.createBufferSource();s.buffer=noiseBuf;s.loop=true;const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=120;const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.7,t+.6);g.gain.linearRampToValueAtTime(0,t+3.2);s.connect(f);f.connect(g);g.connect(sfxB);s.start(t);s.stop(t+3.3);
      const o=ctx.createOscillator(),g2=ctx.createGain();o.frequency.setValueAtTime(48,t);o.frequency.linearRampToValueAtTime(34,t+3);g2.gain.setValueAtTime(0,t);g2.gain.linearRampToValueAtTime(.35,t+.8);g2.gain.linearRampToValueAtTime(0,t+3.2);o.connect(g2);g2.connect(sfxB);o.start(t);o.stop(t+3.3);return;}
    if(k==='swing'){nz('bandpass',600,2600,.16,.16,1.2);return;}
    // axe into wood: a hollow woody knock + splinters
    if(k==='chop'){tone('sine',210,95,.16,.45);tone('triangle',480,260,.06,.18);nz('bandpass',900,500,.12,.35,2.5);nz('highpass',3000,0,.05,.08);return;}
    if(k==='timber'){nz('lowpass',1200,200,.5,.35);tone('sine',90,40,.45,.5,.18);nz('bandpass',500,300,.3,.25,1,);return;}
    // pickaxe on stone: a bright metallic ping + gritty crack
    if(k==='clink'){tone('sine',2350,2200,.22,.22);tone('sine',3550,3400,.14,.12);tone('square',1180,900,.04,.05);nz('highpass',2500,0,.07,.22);nz('bandpass',700,400,.08,.18,1.5);return;}
    if(k==='crumble'){for(let i=0;i<5;i++){const o=ctx.createBufferSource();o.buffer=noiseBuf;const f=ctx.createBiquadFilter(),g=ctx.createGain(),st=t+i*.045;f.type='bandpass';f.frequency.value=500+Math.random()*900;f.Q.value=2;g.gain.setValueAtTime(.22,st);g.gain.exponentialRampToValueAtTime(.0005,st+.09);o.connect(f);f.connect(g);g.connect(sfxB);o.start(st,Math.random());o.stop(st+.1);}tone('sine',120,60,.25,.3);return;}
    if(k==='splash'){nz('bandpass',1800,500,.28,.28,1.3);tone('sine',700,1400,.06,.08);return;}
    if(k==='cast'){nz('bandpass',400,3200,.35,.16,1.4);for(let i=0;i<6;i++)tone('square',1900,0,.012,.03,.12+i*.035);return;}
    if(k==='reel'){tone('square',2400,0,.012,.035);nz('highpass',4000,0,.02,.04);return;}
    if(k==='hoe'){const s=ctx.createBufferSource();s.buffer=noiseBuf;const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=420;const g=ctx.createGain();env(g,.005,.5,.22);s.connect(f);f.connect(g);g.connect(sfxB);s.start(t,Math.random());s.stop(t+.25);
      const o=ctx.createOscillator(),g2=ctx.createGain();o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(55,t+.15);env(g2,.004,.35,.18);o.connect(g2);g2.connect(sfxB);o.start(t);o.stop(t+.2);}
    else if(k==='water'){const s=ctx.createBufferSource();s.buffer=noiseBuf;const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.setValueAtTime(2200,t);f.frequency.linearRampToValueAtTime(900,t+.5);f.Q.value=1.2;const g=ctx.createGain();env(g,.03,.28,.6);s.connect(f);f.connect(g);g.connect(sfxB);s.start(t,Math.random());s.stop(t+.65);}
    else if(k==='seed'){for(let i=0;i<3;i++){const o=ctx.createOscillator(),g=ctx.createGain(),st=t+i*.05;o.frequency.value=1800+i*300;g.gain.setValueAtTime(.06,st);g.gain.exponentialRampToValueAtTime(.0005,st+.04);o.connect(g);g.connect(sfxB);o.start(st);o.stop(st+.05);}}
    else if(k==='harvest'){const o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.setValueAtTime(420,t);o.frequency.exponentialRampToValueAtTime(980,t+.12);env(g,.01,.25,.25);o.connect(g);g.connect(sfxB);o.start(t);o.stop(t+.3);}
    else if(k==='coin'){[[1318,0],[1760,.07]].forEach(([f,d])=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='square';o.frequency.value=f;g.gain.setValueAtTime(.05,t+d);g.gain.exponentialRampToValueAtTime(.0005,t+d+.25);o.connect(g);g.connect(sfxB);o.start(t+d);o.stop(t+d+.3);});}
    else if(k==='ui'){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=880;env(g,.003,.06,.07);o.connect(g);g.connect(sfxB);o.start(t);o.stop(t+.08);}
    else if(k==='deny'){const o=ctx.createOscillator(),g=ctx.createGain();o.type='square';o.frequency.value=180;env(g,.003,.05,.15);o.connect(g);g.connect(sfxB);o.start(t);o.stop(t+.16);}
    else if(k==='whoosh'){const s=ctx.createBufferSource();s.buffer=noiseBuf;const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.setValueAtTime(300,t);f.frequency.exponentialRampToValueAtTime(2400,t+.6);const g=ctx.createGain();env(g,.25,.18,.8);s.connect(f);f.connect(g);g.connect(sfxB);s.start(t);s.stop(t+.85);}
    else if(k==='hit'){const s=ctx.createBufferSource();s.buffer=noiseBuf;const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.setValueAtTime(2600,t);f.frequency.exponentialRampToValueAtTime(500,t+.12);const g=ctx.createGain();env(g,.003,.45,.16);s.connect(f);f.connect(g);g.connect(sfxB);s.start(t,Math.random());s.stop(t+.18);}
    else if(k==='fire'){const s=ctx.createBufferSource();s.buffer=noiseBuf;const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(400,t);f.frequency.exponentialRampToValueAtTime(3000,t+.3);const g=ctx.createGain();env(g,.05,.4,.5);s.connect(f);f.connect(g);g.connect(sfxB);s.start(t,Math.random());s.stop(t+.55);}
    else if(k==='heal'){[76,81,85].forEach((m,i)=>{const o=ctx.createOscillator(),g=ctx.createGain(),st=t+i*.08;o.type='sine';o.frequency.value=mtof(m);g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(.12,st+.02);g.gain.exponentialRampToValueAtTime(.0005,st+.35);o.connect(g);g.connect(sfxB);o.start(st);o.stop(st+.4);});}
    else if(k==='catch'||k==='win'){(k==='win'?[74,74,74,78,76,78,81]:[74,78,81,86]).forEach((m,i)=>flute(m+(k==='win'?0:12),t+i*(k==='win'?.13:.1),k==='win'&&i===6?.6:.1,.9));}
    else if(k==='lose'){[69,66,62,57].forEach((m,i)=>flute(m,t+i*.3,.35,.8));}
    else if(k==='encounter'){for(let i=0;i<6;i++){const o=ctx.createOscillator(),g=ctx.createGain(),st=t+i*.06;o.type='square';o.frequency.value=300+i*140;g.gain.setValueAtTime(.06,st);g.gain.exponentialRampToValueAtTime(.0005,st+.07);o.connect(g);g.connect(sfxB);o.start(st);o.stop(st+.08);}}
    else if(k==='sleep'){[62,66,69,74].forEach((m,i)=>flute(m+12,t+i*.35,.5,.6));}}
  /* ---------- night ambience: crickets, owl, frogs, wind (no music at night) ---------- */
  let nightLv=0,amb='field',windBase=.025;
  function cricket(){if(!ctx||!on||nightLv<.1)return;const t=ctx.currentTime+.02,p=ctx.createStereoPanner();p.pan.value=Math.random()*1.8-.9;p.connect(nat);const f=4300+Math.random()*700,n=3+(Math.random()*3|0),v=.008*nightLv*(amb==='cave'?0:amb==='indoor'?.3:amb==='mountain'?.4:1);
    for(let i=0;i<n;i++){const st=t+i*.075,o=ctx.createOscillator(),g=ctx.createGain(),am=ctx.createOscillator(),ag=ctx.createGain();o.frequency.value=f;am.frequency.value=48;ag.gain.value=.5;am.connect(ag);ag.connect(g.gain);
      g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(v,st+.01);g.gain.linearRampToValueAtTime(0,st+.05);o.connect(g);g.connect(p);o.start(st);am.start(st);o.stop(st+.06);am.stop(st+.06);}}
  function owl(){if(!ctx||!on||nightLv<.5||amb==='cave'||amb==='water')return;const t=ctx.currentTime+.02,v=.07*nightLv*(amb==='forest'?1:.45),p=ctx.createStereoPanner();p.pan.value=Math.random()*1.4-.7;p.connect(nat);
    for(const [d,len,f] of [[0,.32,390],[.55,.18,370],[.8,.5,380]]){const o=ctx.createOscillator(),g=ctx.createGain(),st=t+d;o.type='sine';o.frequency.setValueAtTime(f*1.04,st);o.frequency.linearRampToValueAtTime(f*.93,st+len);
      g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(v,st+.06);g.gain.linearRampToValueAtTime(v*.8,st+len*.7);g.gain.linearRampToValueAtTime(0,st+len);o.connect(g);g.connect(p);o.start(st);o.stop(st+len+.02);}}
  function frog(){if(!ctx||!on||nightLv<.3||waterLevel<.15)return;const t=ctx.currentTime+.02,n=2+(Math.random()*3|0);for(let i=0;i<n;i++){const st=t+i*.16,o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();o.type='sawtooth';
      o.frequency.setValueAtTime(170,st);o.frequency.linearRampToValueAtTime(120,st+.1);f.type='bandpass';f.frequency.value=600;f.Q.value=4;g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(.05*nightLv*waterLevel,st+.02);g.gain.exponentialRampToValueAtTime(.0005,st+.13);o.connect(f);f.connect(g);g.connect(nat);o.start(st);o.stop(st+.14);}}
  function drip(){if(!ctx||!on||amb!=='cave')return;const t=ctx.currentTime+.02,o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(1300+Math.random()*900,t);o.frequency.exponentialRampToValueAtTime(600,t+.08);g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.0005,t+.12);o.connect(g);g.connect(revN);o.start(t);o.stop(t+.13);}
  function start(){if(started){if(ctx&&ctx.state!=='running')ctx.resume();return;}started=true;
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;const mob=matchMedia('(pointer:coarse)').matches;try{ctx=mob?new AC({latencyHint:'playback'}):new AC();}catch(_){ctx=new AC();}noiseBuf=mkNoise();
    master=ctx.createGain();master.gain.value=on?.9:0;const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=3;master.connect(comp);comp.connect(ctx.destination);
    const rev=ctx.createConvolver();rev.buffer=mkIR(mob?2:3.2,mob?3.2:2.6);const revG=ctx.createGain();revG.gain.value=.5;rev.connect(revG);revG.connect(master);
    music=ctx.createGain();music.gain.value=.55*vol.mus;music.connect(master);wetM=ctx.createGain();wetM.gain.value=.55*1.6*vol.mus;wetM.connect(rev);
    natV=ctx.createGain();natV.gain.value=vol.amb;natV.connect(master);natV.connect(rev);nat=ctx.createGain();nat.gain.value=.8;nat.connect(natV);sfxB=ctx.createGain();sfxB.gain.value=.8*vol.sfx;sfxB.connect(master);
    revN=rev;mkEpoch();
    // air sungai: gemuruh + gelembung
    waterG=ctx.createGain();waterG.gain.value=0;waterG.connect(nat);const w1=noiseLoop(waterG,'lowpass',900);
    water2G=ctx.createGain();water2G.gain.value=0;water2G.connect(nat);const w2=noiseLoop(water2G,'bandpass',1600,3);
    setInterval(()=>{if(!ctx)return;const t=ctx.currentTime;w2.frequency.setTargetAtTime(900+Math.random()*1600,t,.03);water2G.gain.setTargetAtTime(waterLevel*(.06+Math.random()*.18),t,.04);},90);
    windG=ctx.createGain();windG.gain.value=.025;windG.connect(nat);const wf=noiseLoop(windG,'lowpass',380);
    setInterval(()=>{if(!ctx)return;const t=ctx.currentTime;windG.gain.setTargetAtTime(windBase*(.5+Math.random()),t,1.5);wf.frequency.setTargetAtTime(250+Math.random()*350,t,2);},2500);
    (function birdLoop(){chirp();setTimeout(birdLoop,(600+Math.random()*3200)/Math.max(.35,birdLevel));})();
    (function nightLoop(){cricket();setTimeout(nightLoop,22000+Math.random()*16000);})();   /* about twice a minute */
    (function owlLoop(){owl();setTimeout(owlLoop,9000+Math.random()*14000);})();(function frogLoop(){frog();setTimeout(frogLoop,1800+Math.random()*3500);})();(function dripLoop(){drip();setTimeout(dripLoop,700+Math.random()*2200);})();
    (function animLoop(){if(animal.cow>.05&&Math.random()<.35)moo();if(animal.chick>.05&&Math.random()<.6)cluck();setTimeout(animLoop,2500+Math.random()*4000);})();
    nextBar=ctx.currentTime+.3;setInterval(tick,120);
    for(const ev of ['visibilitychange','fullscreenchange','pointerdown'])document.addEventListener(ev,()=>{if(ctx&&!document.hidden&&ctx.state!=='running')ctx.resume();});}
  /* night 0..1 and the kind of place ('field','forest','mountain','water','cave','indoor'): music fades out at night */
  function night(lv,kind){nightLv=lv;amb=kind||'field';if(!ctx)return;const t=ctx.currentTime;if(mode==='field'&&!ducked)musTo(.55*(1-Math.min(1,lv*1.4)),t,.8);
    windBase=(kind==='mountain'?.06:kind==='cave'||kind==='indoor'?.006:.022)+lv*(kind==='forest'?.03:.012);}
  return{start,sfx,mode:setMode,night,
    duck(on){ducked=on;if(ctx)musTo(on?0:.55*(1-Math.min(1,nightLv*1.4)),ctx.currentTime,on?.4:1.2);},
    setVol(k,v){vol[k]=v;if(!ctx)return;const t=ctx.currentTime;if(k==='mus')musTo(musBase,t,.05);else if(k==='sfx')sfxB.gain.setTargetAtTime(.8*v,t,.05);else if(k==='amb')natV.gain.setTargetAtTime(v,t,.05);},
    get on(){return on;},toggle(){on=!on;if(master)master.gain.setTargetAtTime(on?.9:0,ctx.currentTime,.1);if(on&&ctx&&ctx.state==='suspended')ctx.resume();return on;},
    env(w,b,cow,chick){waterLevel=w;birdLevel=b;animal.cow=cow||0;animal.chick=chick||0;if(waterG&&ctx)waterG.gain.setTargetAtTime(.11*w,ctx.currentTime,.3);}};
})();
