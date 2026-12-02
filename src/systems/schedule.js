/* Village life: weekdays, shop holidays, walking villagers and locked doors.
   A "walker" NPC follows a route of waypoints; its position comes from the clock (1 game hour = 42 s,
   walking 1.4 units/s), so it never gets stuck and is in the right place whenever you look.
   Walkers are visible only while walking (they "enter" a door or leave the map at the end of the route). */
import {GS} from '../core/state.js';

export const WEEK=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
export const weekday=()=>(GS.day-1)%7;
export const hourNow=()=>GS.tmin/60%24;
/* one closed day a week per shop */
export const HOLIDAY={bram:0,hilda:1,dorn:2,wendel:3};
export const holiday=vid=>HOLIDAY[vid]===weekday();
export const inWin=(a,b,h=hourNow())=>a<b?h>=a&&h<b:h>=a||h<b;
const SPEED=1.4,UNITS_PER_HOUR=42*SPEED;
export function routeLen(R){let L=0;for(let i=1;i<R.length;i++)L+=Math.hypot(R[i][0]-R[i-1][0],R[i][1]-R[i-1][1]);return L;}
export const walkHours=R=>routeLen(R)/UNITS_PER_HOUR;
/* walker state at the current hour: null when not walking, else {x,z,dir} */
/* one delay per villager: talking to someone on the road pauses their whole routine (all their walks and posts),
   so a stopped walker never leaves a second copy of them standing at the destination */
const DELAY={},WALKS={};
export const regWalk=(vid,w)=>{if(!vid)return;w.vid=vid;(WALKS[vid]||(WALKS[vid]=[])).push(w);};
export const delayOf=vid=>DELAY[vid]||0;
export const addDelay=(vid,dh)=>{DELAY[vid]=(DELAY[vid]||0)+dh;};
export function walkingNow(vid,d){const L=WALKS[vid];if(!L)return false;const h=hourNow();for(const w of L)if(walkerAt(w,h,d))return true;return false;}
/* forget a delay once that villager is neither walking with it nor without it (between routines) */
export function tickDelays(){for(const vid in DELAY)if(DELAY[vid]>0&&!walkingNow(vid,DELAY[vid])&&!walkingNow(vid,0))DELAY[vid]=0;}
export function walkerAt(w,h=hourNow(),dl){const L=w.len??(w.len=routeLen(w.route));let t=h-w.start-(dl??(w.vid?DELAY[w.vid]||0:w.delay||0));if(t<0)t+=24;
  const end=w.loop?((w.end-w.start+24)%24||24):L/UNITS_PER_HOUR;if(t>=end)return null;
  let d=t*UNITS_PER_HOUR;if(w.loop)d%=L;const R=w.route;
  for(let i=1;i<R.length;i++){const a=R[i-1],b=R[i],s=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<=s||i===R.length-1){const k=s?Math.min(1,d/s):1,dx=b[0]-a[0],dz=b[1]-a[1];
      return{x:a[0]+dx*k,z:a[1]+dz*k,dir:Math.abs(dx)>Math.abs(dz)?(dx>0?'right':'left'):(dz>0?'down':'up')};}d-=s;}
  return null;}
export const rev=R=>R.slice().reverse();
/* doors: the hero's own buildings never lock; the inn locks 00–06; everything else 22–06 */
const OWN=new Set(['home','barn','coop','mill']);
export function doorLocked(id){if(OWN.has(id))return null;const h=hourNow();
  if(id==='vhome1')return inWin(0,6,h)?'The Willow Inn is closed. It opens again at 6:00.':null;
  return inWin(22,6,h)?'The door is locked. Everyone inside is asleep.':null;}

/* Garrett, the Chief's elder son, guards the Cliffside bridge by day and walks home to his father's house at 20:00:
   first across the Cliffside map to its west edge, then along the village's south road, over the bridge, up to the Chief's door. */
export const CHIEF_DOOR=[0,-29.2];
export const GARRETT={cliff:[[-5.7,-.5],[-9,2],[-11.9,3.2]],
  village:[[39.6,13],[24,13],[8,12.6],[1.4,11.6],[.4,9],[0,7.6],[0,1],[0,-4.6],[2.2,-6.6],[2.6,-11.4],[0,-13.2],[0,-21.6],[0,-24.6],CHIEF_DOOR]};
export const G_T=(()=>{const c=walkHours(GARRETT.cliff),v=walkHours(GARRETT.village);return{outCliff:20,outVillage:20+c,home:20+c+v,inVillage:6,inCliff:6+v,post:6+v+c};})();

/* village routes shared by the street walkers and the people waiting indoors */
const WELL=[-17.6,-1.9],INN=[-9,-15.3],VH2=[-28,-9.4],DUMMY=[20.3,-10.2];
export const ROUTES={marta:[WELL,[-17.4,-9.6],[-12.4,-12.8],INN],pip:[[3.5,10.5],[.6,9],[0,7.6],[0,1],[0,-4.6],[-2.2,-6.6],[-2.6,-11.4],[-5,-14.4],INN],elsa:[[-24,-3.6],[-26,-6.4],VH2],
  garrick:[CHIEF_DOOR,[0,-24.6],[0,-21.6],[0,-13.2],[2.4,-12.6],[9,-12.6],[17,-11.2],DUMMY],
  patrol:[DUMMY,[17,-12.4],[9,-12.8],[2.4,-12.4],[-2.6,-12],[-9,-13.2],[-17,-11],[-21,-6],[-21,-1],[-8,-.4],[2,-.6],[12,-1.4],[19,-2.6],[20.6,-8],DUMMY]};
export const RH=Object.fromEntries(Object.entries(ROUTES).map(([k,r])=>[k,walkHours(r)]));
