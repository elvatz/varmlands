/* WebGL renderer, scene, camera and the texture/material factories (Lambert only, NearestFilter). */
import * as THREE from 'three';
import {GS} from './state.js';
import {$} from './dom.js';

/* ================= RENDERER ================= */
export const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
GS.DPR=Math.min(window.devicePixelRatio||1,1);
renderer.setPixelRatio(GS.DPR);renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.96;
renderer.outputColorSpace=THREE.SRGBColorSpace;
$('app').appendChild(renderer.domElement);
const ANI=Math.min(8,renderer.capabilities.getMaxAnisotropy());
export function TX(c,rx,ry,o){o=o||{};const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  t.magFilter=o.smooth?THREE.LinearFilter:THREE.NearestFilter;t.minFilter=o.nomip?(o.smooth?THREE.LinearFilter:THREE.NearestFilter):THREE.LinearMipmapLinearFilter;t.generateMipmaps=!o.nomip;t.anisotropy=ANI;
  if(rx!=null){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);}else{t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;}return t;}
const LAMB=o=>{o=Object.assign({},o);delete o.roughness;delete o.metalness;delete o.flatShading;return new THREE.MeshLambertMaterial(o);};
export const STD=(map,o)=>LAMB(Object.assign({map},o||{}));
export const COL=(c,o)=>LAMB(Object.assign({color:c},o||{}));

export const scene=new THREE.Scene();
export const FOGC=new THREE.Color('#c9d8de');scene.fog=new THREE.Fog(FOGC,40,130);
export const camera=new THREE.PerspectiveCamera(30,innerWidth/innerHeight,.5,600);
export const U={time:{value:0}};
GS.ROOT=scene;
