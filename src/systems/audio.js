/* ================= AUDIO: musik pedesaan + suara alam + SFX (Web Audio, tanpa file) ================= */
export const AudioSys=(()=>{
  let ctx=null,master,music,nat,sfxB,revIn,on=true,started=false;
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
  let gtrBus,fluteBus,padBus;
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
  /* musik tempur: 138 bpm, Bm–G–A–F#m */
  let mode='field';const BB=60/138,BCH=['Bm','G','A','Fm'],BRIFF={Bm:[74,78,81,78,76,78,74,71],G:[74,79,83,79,78,79,74,71],A:[73,76,81,76,78,76,73,69],Fm:[73,78,81,78,76,78,73,69]};
  function drum(t,snare){const s=ctx.createBufferSource();s.buffer=noiseBuf;const f=ctx.createBiquadFilter(),g=ctx.createGain();f.type=snare?'bandpass':'lowpass';f.frequency.value=snare?1800:160;g.gain.setValueAtTime(snare?.1:.3,t);g.gain.exponentialRampToValueAtTime(.0005,t+(snare?.09:.14));s.connect(f);f.connect(g);g.connect(music);s.start(t,Math.random());s.stop(t+.16);
    if(!snare){const o=ctx.createOscillator(),g2=ctx.createGain();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(48,t+.1);g2.gain.setValueAtTime(.3,t);g2.gain.exponentialRampToValueAtTime(.0005,t+.13);o.connect(g2);g2.connect(music);o.start(t);o.stop(t+.14);}}
  function schedBattle(t){const c=BCH[bar%4],ch=CH[c],rf=BRIFF[c],second=(bar>>2)%2;
    for(let i=0;i<8;i++){const tt=t+i*BB/2;if(i%2===0){pluck(ch[0],tt,.42,-.1);drum(tt,i%4===2);}else{pluck(ch[2]+12,tt,.22,.15);pluck(ch[3]+12,tt+.012,.2,.15);}
      const n=rf[second?(7-i):i];if(!(second&&i===7))flute(n+12,tt,BB/2-.04,.75);}
    bar++;}
  function setMode(m){if(m===mode)return;mode=m;if(!ctx)return;const t=ctx.currentTime;music.gain.cancelScheduledValues(t);music.gain.setTargetAtTime(0,t,.05);music.gain.setTargetAtTime(m==='battle'?.5:.55,t+.45,.08);bar=0;nextBar=t+.5;}
  function tick(){if(!ctx||!on)return;const now=ctx.currentTime;while(nextBar<now+.6){if(nextBar<now)nextBar=now+.05;if(mode==='battle'){schedBattle(nextBar);nextBar+=BB*4;}else{schedBar(nextBar);nextBar+=BEAT*4;}}}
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
  function start(){if(started){if(ctx.state==='suspended')ctx.resume();return;}started=true;
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ctx=new AC();noiseBuf=mkNoise();
    master=ctx.createGain();master.gain.value=on?.9:0;const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=3;master.connect(comp);comp.connect(ctx.destination);
    const rev=ctx.createConvolver();rev.buffer=mkIR(3.2,2.6);const revG=ctx.createGain();revG.gain.value=.5;rev.connect(revG);revG.connect(master);
    music=ctx.createGain();music.gain.value=.55;music.connect(master);nat=ctx.createGain();nat.gain.value=.8;nat.connect(master);sfxB=ctx.createGain();sfxB.gain.value=.8;sfxB.connect(master);
    gtrBus=ctx.createGain();const gl=ctx.createBiquadFilter();gl.type='lowpass';gl.frequency.value=3800;gtrBus.connect(gl);gl.connect(music);const gs=ctx.createGain();gs.gain.value=.35;gl.connect(gs);gs.connect(rev);
    fluteBus=ctx.createGain();fluteBus.connect(music);const fs=ctx.createGain();fs.gain.value=.7;fluteBus.connect(fs);fs.connect(rev);
    padBus=ctx.createGain();const pl=ctx.createBiquadFilter();pl.type='lowpass';pl.frequency.value=900;padBus.connect(pl);pl.connect(music);pl.connect(rev);
    nat.connect(rev);
    // air sungai: gemuruh + gelembung
    waterG=ctx.createGain();waterG.gain.value=0;waterG.connect(nat);const w1=noiseLoop(waterG,'lowpass',900);
    water2G=ctx.createGain();water2G.gain.value=0;water2G.connect(nat);const w2=noiseLoop(water2G,'bandpass',1600,3);
    setInterval(()=>{if(!ctx)return;const t=ctx.currentTime;w2.frequency.setTargetAtTime(900+Math.random()*1600,t,.03);water2G.gain.setTargetAtTime(waterLevel*(.06+Math.random()*.18),t,.04);},90);
    windG=ctx.createGain();windG.gain.value=.025;windG.connect(nat);const wf=noiseLoop(windG,'lowpass',380);
    setInterval(()=>{if(!ctx)return;const t=ctx.currentTime;windG.gain.setTargetAtTime(.012+Math.random()*.03,t,1.5);wf.frequency.setTargetAtTime(250+Math.random()*350,t,2);},2500);
    (function birdLoop(){chirp();setTimeout(birdLoop,(600+Math.random()*3200)/Math.max(.35,birdLevel));})();
    (function animLoop(){if(animal.cow>.05&&Math.random()<.35)moo();if(animal.chick>.05&&Math.random()<.6)cluck();setTimeout(animLoop,2500+Math.random()*4000);})();
    nextBar=ctx.currentTime+.3;setInterval(tick,120);}
  return{start,sfx,mode:setMode,
    get on(){return on;},toggle(){on=!on;if(master)master.gain.setTargetAtTime(on?.9:0,ctx.currentTime,.1);if(on&&ctx&&ctx.state==='suspended')ctx.resume();return on;},
    env(w,b,cow,chick){waterLevel=w;birdLevel=b;animal.cow=cow||0;animal.chick=chick||0;if(waterG&&ctx)waterG.gain.setTargetAtTime(.11*w,ctx.currentTime,.3);}};
})();
