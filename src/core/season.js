/* W8 – Calendar and seasons. A season is 30 days; Spring → Summer → Fall → Winter, then a new year.
   Outdoor maps are painted for the season they were built in (maps are rebuilt when the season turns). */
import {GS} from './state.js';

export const SEASONS=['Spring','Summer','Fall','Winter'];
export const seasonOf=d=>Math.floor((d-1)/30)%4,dateOf=d=>(d-1)%30+1,yearOf=d=>Math.floor((d-1)/120)+1;
export const curSeason=()=>seasonOf(GS.day);
export const dayText=d=>SEASONS[seasonOf(d)]+' '+dateOf(d)+', Year '+yearOf(d);
/* one festival a season, in the village square */
export const FESTIVALS=[
  {s:0,d:12,name:'Blossom Festival',desc:'Flower crowns and dancing in the square. Chief Oswin hands out seeds.',col:['#f4a6c8','#ffffff','#9ad870']},
  {s:1,d:20,name:'Lantern Night',desc:'Paper lanterns over the square from dusk. A gift of gold for every family.',col:['#ff9a3a','#ffd060','#e84a3a']},
  {s:2,d:16,name:'Harvest Fair',desc:'Bring your harvest! The more crops you carry, the bigger the prize.',col:['#e8862a','#d8b040','#a8521c']},
  {s:3,d:25,name:'Starlight Feast',desc:'A warm feast under the winter stars. The whole village shares a meal.',col:['#7ab0f0','#ffffff','#c8d8ff']},
];
export const festivalOn=d=>FESTIVALS.find(f=>f.s===seasonOf(d)&&f.d===dateOf(d))||null;
export const SEASONAL=new Set(['village','farm','forest','hollow','mountain','cliff','ruins','hotspring','onsen','harbor']);

/* ---- season painting: recolour canvases while an outdoor map is being built ---- */
export const PAINT={on:false,s:1};
const H=(x,y,s)=>{let h=(x*374761393+y*668265263+s*1442695041)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
const hexA=c=>{const n=parseInt(c.slice(1),16);return[n>>16&255,n>>8&255,n&255];};
const FALL=['#5a2a10','#8a3a14','#b8521c','#d8742a','#e8a040','#c8a030'].map(hexA),SNOW=hexA('#eef4fa'),SNOW2=hexA('#d4e0ec'),PINK=hexA('#f6b0cc'),PINK2=hexA('#fff0f4');
const mix=(d,i,c,t)=>{d[i]+=(c[0]-d[i])*t;d[i+1]+=(c[1]-d[i+1])*t;d[i+2]+=(c[2]-d[i+2])*t;};
/* mode: 'leaf' (deciduous: oaks, bushes, grass tufts), 'pine' (evergreen), 'ground' (painted ground: grass + paths), 'roof' */
export function seasonize(c,mode){const s=PAINT.s;if(!PAINT.on||s===1||!c||!c.getContext)return c;if(mode==='roof'&&s!==3)return c;
  const W=c.width,Ht=c.height,g=c.getContext('2d'),im=g.getImageData(0,0,W,Ht),d=im.data,src=new Uint8ClampedArray(d),seed=W*7+Ht;
  const green=i=>src[i+3]>20&&src[i+1]>src[i]*1.04&&src[i+1]>src[i+2]*1.04;
  for(let y=0;y<Ht;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(src[i+3]<20)continue;const n=H(x,y,seed),gr=green(i),lum=(src[i]+src[i+1]+src[i+2])/765;
    const topEdge=y===0||src[i-W*4+3]<20;
    if(mode==='roof'){mix(d,i,n<.75?SNOW:SNOW2,n<.75?.85:.45);continue;}
    if(s===0){ // spring: fresh yellow-green, blossoms on trees, flowers in the grass
      if(gr){d[i]=Math.min(255,src[i]*1.08+8);d[i+1]=Math.min(255,src[i+1]*1.06+6);if(mode==='leaf'&&n<.05)mix(d,i,n<.025?PINK:PINK2,1);if(mode==='ground'&&n<.006)mix(d,i,n<.003?PINK:PINK2,1);}}
    else if(s===2){ // fall: orange and red leaves, browning grass, leaves on the paths
      if(gr){if(mode==='pine'){d[i]*=.92;d[i+1]*=.9;}else if(mode==='ground'){mix(d,i,FALL[Math.min(5,(lum*6+n*1.5)|0)],.45+n*.1);mix(d,i,hexA('#8a7a3a'),.25);}
        else mix(d,i,FALL[Math.min(5,(lum*7+n*1.4)|0)],.88);}
      else if(mode==='ground'&&n<.05)mix(d,i,FALL[2+(n*60|0)%4],.9);}
    else{ // winter: snow over grass and on top of foliage, dusted paths
      if(mode==='ground'){if(gr)mix(d,i,n<.82?SNOW:SNOW2,.8+n*.15);else mix(d,i,n<.3?SNOW:SNOW2,n<.3?.8:.35);}
      else if(gr){const k=mode==='pine'?.55:.5;d[i]=src[i]*k+60*(1-k);d[i+1]=src[i+1]*k+70*(1-k);d[i+2]=src[i+2]*k+76*(1-k);
        if(topEdge||n<(mode==='pine'?.26:.2))mix(d,i,SNOW,.92);else if(n<.35)mix(d,i,SNOW2,.6);}}}
  g.putImageData(im,0,0);return c;}
