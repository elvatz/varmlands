/* Parallax sky background and post-processing (tilt-shift, bloom, colour grade). */
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {GS} from './state.js';
import {bgClouds,bgForest,bgMountains} from '../art/art.js';
import {TX,camera,renderer,scene} from './renderer.js';

/* ================= LATAR & PASCA ================= */
const bgScene=new THREE.Scene(),bgCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);export let BGU;
export function buildBG(){const tc=TX(bgClouds(),1,1,{smooth:1}),tm=TX(bgMountains(),1,1,{smooth:1}),tf=TX(bgForest(),1,1,{smooth:1});
  BGU={tC:{value:tc},tM:{value:tm},tF:{value:tf},uEdge:{value:.6},uAsp:{value:innerWidth/innerHeight},uX:{value:0},uT:{value:0},uDay:{value:new THREE.Vector3(1,1,1)},uNight:{value:0}};
  const mat=new THREE.ShaderMaterial({uniforms:BGU,depthWrite:false,depthTest:false,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 vUv;uniform sampler2D tC,tM,tF;uniform float uEdge,uAsp,uX,uT,uNight;uniform vec3 uDay;
    vec4 L(sampler2D t,float ar,float bottom,float hgt,float px,float drift){float v=(vUv.y-bottom)/hgt;if(v<0.||v>1.)return vec4(0.);float u=vUv.x*uAsp/(hgt*ar)+uX*px+drift;return texture2D(t,vec2(u,v));}
    void main(){float e=uEdge;vec3 top=vec3(.10,.24,.52),mid=vec3(.36,.58,.82),hor=vec3(.78,.84,.84);
      float k=clamp((vUv.y-e)/max(.05,1.-e),0.,1.);vec3 c=mix(hor,mid,smoothstep(0.,.45,k));c=mix(c,top,smoothstep(.4,1.,k));
      vec4 cl=L(tC,3.2,e+.2,.36,.02,uT*.004);c=mix(c,cl.rgb,cl.a*.95);vec4 cl2=L(tC,3.2,e+.06,.22,.03,uT*.007+.37);c=mix(c,cl2.rgb*vec3(1.,.98,.95),cl2.a*.7);
      vec4 m=L(tM,4.,e-.06,.30,.04,0.);c=mix(c,m.rgb,m.a);c=mix(c,hor,smoothstep(e+.06,e-.06,vUv.y)*.35);vec4 f=L(tF,8.,e-.1,.13,.09,0.);c=mix(c,f.rgb,f.a);vec2 sg=floor(vec2(vUv.x*uAsp,vUv.y)*150.);float sh=fract(sin(dot(sg,vec2(12.9898,78.233)))*43758.5453);float st=step(.993,sh)*smoothstep(e+.06,e+.3,vUv.y)*(.6+.4*sin(uT*2.+sh*40.));
      float md=length(vec2((vUv.x-.8)*uAsp,vUv.y-.86));float moon=smoothstep(.05,.044,md)+.3*smoothstep(.24,0.,md);
      gl_FragColor=vec4(c*uDay+uNight*(st*vec3(.9,.95,1.)+moon*vec3(1.,.96,.82)),1.);}`});
  bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat));}
const TiltShader={uniforms:{tDiffuse:{value:null},dir:{value:new THREE.Vector2(1,0)},focus:{value:.4},band:{value:.12},amount:{value:2.2},res:{value:new THREE.Vector2(1,1)}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 dir,res;uniform float focus,band,amount;varying vec2 vUv;
  void main(){float d=abs(vUv.y-focus);float k=smoothstep(band,band+.32,d)*amount;if(k<.05){gl_FragColor=texture2D(tDiffuse,vUv);return;}
    vec4 s=vec4(0.);float tot=0.;for(int i=-3;i<=3;i++){float w=exp(-float(i*i)/5.);s+=texture2D(tDiffuse,vUv+dir*float(i)*k*1.5/res)*w;tot+=w;}gl_FragColor=s/tot;}`};
const GradeShader={uniforms:{tDiffuse:{value:null},uT:{value:0},uAsp:{value:1},uRay:{value:1},uSat:{value:1.12},uLift:{value:0}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D tDiffuse;uniform float uT,uAsp,uRay,uSat,uLift;varying vec2 vUv;
  void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;vec2 p=vec2(vUv.x*uAsp,vUv.y);float a=p.x*.82+p.y*.57;float ray=0.;
    for(int i=0;i<4;i++){float fi=float(i);float w=.035+.02*fi;float x=fract(a*.9+fi*.29+sin(uT*.07+fi)*.015);ray+=smoothstep(w,0.,abs(x-.5))*(.5+.5*sin(uT*.4+fi*2.));}
    float mask=smoothstep(.15,1.,vUv.y)*smoothstep(1.4,.2,vUv.x*uAsp*.6+(1.-vUv.y));c+=vec3(1.,.9,.7)*ray*mask*.05*uRay;
    c*=vec3(1.05,1.,.93);float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,uSat);c=c*(1.-uLift)+uLift*.5*(c+vec3(l));vec2 q=vUv-.5;q.x*=uAsp*.75;c*=clamp(1.-dot(q,q)*.75,0.,1.);gl_FragColor=vec4(c,1.);}`};
export let composer,tiltH,tiltV,grade,bloom;
export function buildPost(){composer=new EffectComposer(renderer);composer.setPixelRatio(GS.DPR);composer.setSize(innerWidth,innerHeight);
  composer.addPass(new RenderPass(bgScene,bgCam));const rp=new RenderPass(scene,camera);rp.clear=false;composer.addPass(rp);
  tiltH=new ShaderPass(TiltShader);tiltV=new ShaderPass(TiltShader);tiltV.uniforms.dir.value.set(0,1);composer.addPass(tiltH);composer.addPass(tiltV);
  bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.32,.55,.9);composer.addPass(bloom);grade=new ShaderPass(GradeShader);composer.addPass(grade);composer.addPass(new OutputPass());onResize();applyLookMode();}
export function onResize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
  if(composer){composer.setSize(w,h);for(const p of [tiltH,tiltV])p.uniforms.res.value.set(w*GS.DPR,h*GS.DPR);grade.uniforms.uAsp.value=w/h;}if(BGU)BGU.uAsp.value=w/h;}
addEventListener('resize',onResize);

/* W9-A: Look mode — Crisp / Soft / Softer (localStorage 'aetherion-look', default Soft) */
export const LOOKS_PP={crisp:{name:'Crisp',bloom:.12,radius:.35,thr:.96,sat:1.06,lift:0,tilt:.55},soft:{name:'Soft',bloom:.32,radius:.55,thr:.9,sat:1.12,lift:0,tilt:1},softer:{name:'Softer',bloom:.58,radius:.85,thr:.78,sat:1.05,lift:.12,tilt:1.35}};
export let lookMode=(()=>{try{return LOOKS_PP[localStorage.getItem('aetherion-look')]?localStorage.getItem('aetherion-look'):'soft';}catch(e){return'soft';}})();
export function applyLookMode(){const L=LOOKS_PP[lookMode];if(bloom){bloom.strength=L.bloom;bloom.radius=L.radius;bloom.threshold=L.thr;}if(grade){grade.uniforms.uSat.value=L.sat;grade.uniforms.uLift.value=L.lift;}GS.lookTilt=L.tilt;}
export function setLookMode(k){if(!LOOKS_PP[k])return;lookMode=k;try{localStorage.setItem('aetherion-look',k);}catch(e){}applyLookMode();}
export function cycleLookMode(){const K=Object.keys(LOOKS_PP);lookMode=K[(K.indexOf(lookMode)+1)%K.length];try{localStorage.setItem('aetherion-look',lookMode);}catch(e){}applyLookMode();return LOOKS_PP[lookMode].name;}
