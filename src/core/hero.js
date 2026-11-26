/* The hero character and the camera target, shared by maps and systems.
   main.js creates the hero once at boot via setHero(). */
import * as THREE from 'three';
export let hero=null;
export function setHero(h){hero=h;}
export const tgt=new THREE.Vector3(0,0,10);
